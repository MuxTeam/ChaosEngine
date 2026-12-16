import type { Edge, Graph, Issue } from '../domain/types.ts';
import { DomainError, record } from '../domain/validation.ts';
export type Search = (jql:string,fields:string[],nextPageToken?:string)=>Promise<unknown>;
export const JIRA_ISSUE_FIELDS=['summary','status','assignee','issuelinks','parent','issuetype','priority','created','updated','duedate'];
export function jqlProject(key:string):string {
  if(!/^[A-Z][A-Z0-9_]{0,39}$/.test(key))throw new DomainError('INVALID_INPUT','Unsupported project key');
  return `project = "${key}"`;
}
export function scopeJql(key:string,userJql?:string):string {
 const project=jqlProject(key);
 if(userJql===undefined||!userJql.trim())return project;
 const q=userJql.trim();
 if(q.length>2000||/[\x00-\x1f]/.test(q)||/\border\s+by\b/i.test(q))throw new DomainError('INVALID_INPUT','JQL must be 2,000 characters or fewer and omit ORDER BY');
 return `(${q}) AND ${project}`;
}
export async function withRetries<T>(operation:()=>Promise<T>,attempts=3,wait: (ms:number)=>Promise<void>=ms=>new Promise(resolve=>setTimeout(resolve,ms))):Promise<T>{
 for(let attempt=0;;attempt++)try{return await operation()}catch(error){
  const status=(error as {status?:number})?.status;
  const retryable=status===429||status===502||status===503||status===504;
  if(!retryable||attempt+1>=attempts)throw error;
  await wait(250*2**attempt);
 }
}
export async function searchAll(search:Search,jql:string,fields=JIRA_ISSUE_FIELDS,cap=200):Promise<Record<string,unknown>[]>{
  let token:string|undefined;const pages=new Set<string>(),issues=new Map<string,Record<string,unknown>>();
  for(let i=0;i<20;i++){
    const result=record(await search(jql,fields,token));
    if(!Array.isArray(result.issues))throw new DomainError('UPSTREAM','Jira search response malformed');
    for(const raw of result.issues){
      const item=record(raw);
      if(typeof item.id!=='string')throw new DomainError('UPSTREAM','Invalid issue identifier');
      issues.set(item.id,item);
      if(issues.size>cap)throw new DomainError('LIMIT_EXCEEDED',`Project exceeds supported ${cap}-issue scope; no partial import saved.`);
    }
    if(result.isLast===true)return [...issues.values()];
    if(typeof result.nextPageToken!=='string'||!result.nextPageToken)throw new DomainError('UPSTREAM','Missing continuation token');
    token=result.nextPageToken;
    if(pages.has(token))throw new DomainError('UPSTREAM','Repeated pagination token');
    pages.add(token);
  }
  throw new DomainError('LIMIT_EXCEEDED','Pagination bound reached; no partial import saved.');
}
function object(v:unknown):Record<string,unknown>{return v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};}
export function normalize(raw:Record<string,unknown>[]):Graph {
  const issues:Issue[]=raw.map(x=>{
    const f=object(x.fields), status=object(object(f.status).statusCategory), owner=object(f.assignee);
    if(typeof x.id!=='string'||typeof x.key!=='string'||typeof f.summary!=='string'||typeof status.key!=='string')throw new DomainError('UPSTREAM','Incomplete Jira issue data');
    const statusValue=object(f.status),type=object(f.issuetype),priority=object(f.priority);
    const category=status.key==='done'?'done':status.key==='new'?'new':'indeterminate';
    const text=(v:unknown)=>typeof v==='string'&&v.trim()?v:null;
    return {
      id:x.id,key:x.key,summary:f.summary,active:category!=='done',
      ownerRef:text(owner.accountId),durationDays:null,
      status:text(statusValue.name)??'Unknown',statusCategory:category,
      issueType:text(type.name),priority:text(priority.name),
      createdAt:text(f.created),updatedAt:text(f.updated),dueDate:text(f.duedate),
      parentRef:text(object(f.parent).id),
    };
  });
  const allowed=new Set(issues.map(x=>x.id)), edges=new Map<string,Edge>();let boundary=0;
  const add=(from:string,to:unknown,kind:Edge['kind'],reverse=false)=>{
    if(typeof to!=='string'||!allowed.has(to)){boundary++;return;}
    const e={from:reverse?to:from,to:reverse?from:to,kind};
    edges.set(JSON.stringify(e),e);
  };
  for(const x of raw){
    const id=x.id as string,f=object(x.fields), links=Array.isArray(f.issuelinks)?f.issuelinks:[];
    const p=object(f.parent);
    if(p.id!==undefined)add(id,p.id,'hierarchy',true);
    for(const row of links){
      const l=object(row),type=object(l.type);
      const recognized=typeof type.outward==='string'&&type.outward.trim().toLowerCase()==='blocks'&&typeof type.inward==='string'&&type.inward.trim().toLowerCase()==='is blocked by';
      const kind=recognized?'blocks':'other';
      if(l.outwardIssue)add(id,object(l.outwardIssue).id,kind);
      if(l.inwardIssue)add(id,object(l.inwardIssue).id,kind,true);
    }
  }
  const warnings=['Only explicit recognized blocking links propagate; Jira estimates are not automatically converted to durations.'];
  const unknownCategories=issues.filter(i=>i.statusCategory==='indeterminate').length;
  if(unknownCategories)warnings.push(`${unknownCategories} issues have an indeterminate workflow category; treated as active.`);
  const unassigned=issues.filter(i=>i.active&&!i.ownerRef).length;
  if(unassigned)warnings.push(`${unassigned} active issues have no visible assignee.`);
  const normalizedEdges=[...edges.values()];
  const unknownLinks=normalizedEdges.filter(e=>e.kind==='other').length;
  if(unknownLinks)warnings.push(`${unknownLinks} relationship links are not recognized as blockers and do not propagate.`);
  if(boundary)warnings.push(`${boundary} link endpoints outside the accessible scope (references omitted).`);
  return {issues,edges:normalizedEdges,warnings};
}
export async function importProject(search:Search,key:string,userJql?:string):Promise<Graph>{
 const rows=await searchAll(search,scopeJql(key,userJql));
 if(rows.some(issue=>typeof issue.key!=='string'||!issue.key.startsWith(`${key}-`)))throw new DomainError('ACCESS_DENIED','Jira returned an issue outside the requested project scope');
 return normalize(rows);
}
export async function verifyCurrentAccess(search:Search,key:string,ids:string[]):Promise<boolean>{
  if(ids.some(id=>!/^\d{1,24}$/.test(id)))return false;
  const unique=[...new Set(ids)];
  for(let i=0;i<unique.length;i+=50){
    const group=unique.slice(i,i+50);
    const rows=await searchAll(search,`${jqlProject(key)} AND id in (${group.join(',')})`,['issuetype'],50);
    const returned=new Set(rows.map(x=>x.id));
    if(group.some(id=>!returned.has(id)))return false;
  }
  return true;
}

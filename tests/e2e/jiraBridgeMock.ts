// Synthetic Jira HTTP API boundary used ONLY in the e2e-judge build, never production.
import fixture from '../../fixtures/golden-project.json';
const ids = new Map(fixture.issues.map((issue,index)=>[issue.id,String(index+1)]));
const rows=fixture.issues.map(issue=>({id:ids.get(issue.id)!,key:`DEMO-${issue.id}`,fields:{
  summary:`Synthetic work item ${issue.id}`,status:{name:'To Do',statusCategory:{key:'new'}},assignee:{accountId:issue.ownerRef},
  issuelinks:fixture.edges.filter(edge=>edge.from===issue.id).map(edge=>({type:{outward:'blocks',inward:'is blocked by'},outwardIssue:{id:ids.get(edge.to)!}})),
}}));
export const view={getContext:async()=>({accountId:'test-person',cloudId:'test-cloud',environmentId:'test-environment',extension:{project:{key:'DEMO'}}})};
export async function requestJira(path:string,opts?:RequestInit):Promise<Response>{
  const method=opts?.method??'GET';
  const calls=JSON.parse(sessionStorage.getItem('judgeApiCalls')??'[]') as string[];
  sessionStorage.setItem('judgeApiCalls',JSON.stringify([...calls,`${method} ${path}`]));
  if(path==='/rest/api/3/project/DEMO'&&method==='GET')return Response.json({key:'DEMO'});
  if(path!=='/rest/api/3/search/jql'||method!=='POST')throw new Error('Unexpected Jira path or mutation');
  const body=JSON.parse(String(opts?.body)) as {jql:string};
  if(!body.jql.includes('project = "DEMO"'))throw new Error('Missing project restriction');
  const filter=body.jql.match(/id in \(([^)]+)\)/);
  const visible=rows.filter(row=>!filter||filter[1]!.split(',').includes(row.id)).filter(row=>sessionStorage.getItem('judgeDeny')!==row.id);
  return Response.json({issues:visible,isLast:true});
}

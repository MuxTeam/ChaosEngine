import {test} from 'node:test';
import assert from 'node:assert/strict';
import {searchAll, normalize, importProject, verifyCurrentAccess, jqlProject, scopeJql, withRetries, JIRA_ISSUE_FIELDS} from '../src/jira/adapter.ts';
import {createSnapshot,historicalSnapshotKey,snapshotKey,loadSnapshot,saveSnapshot,type SnapshotStore,type StorageOperation} from '../src/storage/snapshot.ts';
function memoryStore(map=new Map<string,unknown>()):SnapshotStore{
 return {
  get:async<T>(key:string)=>map.get(key) as T|undefined,
  acquireLease:async(key:string,token:string,leaseUntil:number)=>{if(map.has(key))return false;map.set(key,{token,leaseUntil});return true;},
  releaseLease:async(key:string,token:string)=>{if((map.get(key) as {token?:string}|undefined)?.token===token)map.delete(key);},
  transact:async(operations:StorageOperation[])=>{const staged=new Map(map);for(const op of operations){if(op.kind==='delete')staged.delete(op.key);else staged.set(op.key,op.value);}map.clear();for(const [key,value]of staged)map.set(key,value);},
 };
}
const linkType={outward:'blocks',inward:'is blocked by'};
const issue=(id:string,links:unknown[]=[])=>({id,key:'TEST-'+id,fields:{summary:id,status:{statusCategory:{key:'new'}},assignee:{accountId:'owner'},issuelinks:links}});
test('pagination retrieves all and deduplicates',async()=>{
 const rows=await searchAll(async(_q,_f,t)=>t?{issues:[issue('2')],isLast:true}:{issues:[issue('1')],nextPageToken:'next',isLast:false},'q');
 assert.equal(rows.length,2);
});
test('valid direction, deduplication and hidden boundary',()=>{
 const g=normalize([issue('1',[{type:linkType,outwardIssue:{id:'2'}},{type:linkType,outwardIssue:{id:'999',key:'PRIVATE-999'}}]),issue('2',[{type:linkType,inwardIssue:{id:'1'}}])]);
 assert.deepEqual(g.edges,[{from:'1',to:'2',kind:'blocks'}]);
 assert.ok(!JSON.stringify(g).includes('999'));
});
test('invalid project key and malformed pagination fail',async()=>{
 assert.throws(()=>jqlProject('TEST" OR 1=1'));
 await assert.rejects(searchAll(async()=>({issues:[issue('1')],isLast:false}),'q'));
});
test('JQL is grouped within mandatory project scope',()=>{
 assert.equal(scopeJql('TEST','assignee = currentUser() OR statusCategory != Done'),'(assignee = currentUser() OR statusCategory != Done) AND project = "TEST"');
 assert.equal(scopeJql('TEST'),'project = "TEST"');
 assert.throws(()=>scopeJql('TEST','x'.repeat(2001)));
 assert.throws(()=>scopeJql('TEST','project = OTHER ORDER BY key'));
 assert.throws(()=>scopeJql('TEST','status = Open\nOR project = OTHER'));
});
test('project import rejects cross-project API results',async()=>{
 await assert.rejects(importProject(async()=>({issues:[{...issue('1'),key:'OTHER-1'}],isLast:true}),'TEST'),/outside the requested project scope/);
});
test('bounded retry retries only transient Jira status codes',async()=>{
 let calls=0;const waits:number[]=[];
 const value=await withRetries(async()=>{calls++;if(calls<3)throw Object.assign(new Error('temporary'),{status:429});return 'ok';},3,async ms=>{waits.push(ms)});
 assert.equal(value,'ok');assert.equal(calls,3);assert.deepEqual(waits,[250,500]);
 calls=0;await assert.rejects(withRetries(async()=>{calls++;throw Object.assign(new Error('denied'),{status:403});},3,async()=>{}));assert.equal(calls,1);
});
test('bounded import refuses partial snapshot',async()=>{
 await assert.rejects(searchAll(async()=>({issues:[issue('1'),issue('2')],isLast:true}),'q',[],1));
});
test('import restricts project scope',async()=>{
 await importProject(async(jql,fields)=>{assert.equal(jql,'project = "TEST"');assert.deepEqual(fields,JIRA_ISSUE_FIELDS);return {issues:[issue('1')],isLast:true};},'TEST');
});
test('normalizes Jira metadata and maps all workflow categories safely',()=>{
 const rows=[
  {...issue('1'),fields:{...issue('1').fields,status:{name:'In Progress',statusCategory:{key:'indeterminate'}},issuetype:{name:'Task'},priority:{name:'High'},created:'2026-01-02T03:04:05.000Z',updated:'2026-01-03T03:04:05.000Z',duedate:'2026-02-01',parent:{id:'99'}}},
  {...issue('2'),fields:{...issue('2').fields,status:{name:'To Do',statusCategory:{key:'new'}}}},
  {...issue('3'),fields:{...issue('3').fields,status:{name:'Closed',statusCategory:{key:'done'}}}},
 ];
 const g=normalize(rows);
 assert.deepEqual(g.issues.map(i=>[i.status,i.statusCategory,i.active]),[['In Progress','indeterminate',true],['To Do','new',true],['Closed','done',false]]);
 assert.equal(g.issues[0].issueType,'Task');assert.equal(g.issues[0].priority,'High');
 assert.equal(g.issues[0].createdAt,'2026-01-02T03:04:05.000Z');assert.equal(g.issues[0].updatedAt,'2026-01-03T03:04:05.000Z');assert.equal(g.issues[0].dueDate,'2026-02-01');
 assert.equal(g.issues[0].parentRef,'99');assert.equal(g.issues[0].durationDays,null);
 assert.ok(!g.edges.some(e=>e.from==='99'||e.to==='99'));
 assert.ok(g.warnings.some(w=>w.includes('endpoints outside')));
});
test('saved access revalidation denies missing or invalid IDs',async()=>{
 assert.equal(await verifyCurrentAccess(async()=>({issues:[issue('1')],isLast:true}),'TEST',['1','2']),false);
 assert.equal(await verifyCurrentAccess(async()=>({issues:[issue('1')],isLast:true}),'TEST',['1']),true);
 assert.equal(await verifyCurrentAccess(async()=>{throw Error('not called');},'TEST',['1 OR 1=1']),false);
 await assert.rejects(verifyCurrentAccess(async()=>{throw new Error('permission revoked');},'TEST',['1']),/permission revoked/);
});
test('snapshot private key differs by user and project and wrong ID fails',async()=>{
 assert.notEqual(snapshotKey('a','TEST'),snapshotKey('b','TEST'));
 assert.notEqual(snapshotKey('a','TEST'),snapshotKey('a','OTHER'));
 const store=memoryStore(new Map<string,unknown>());
 const snap=createSnapshot('TEST',normalize([issue('1')]),'s','t');
 const saved=await saveSnapshot(store,'a','TEST',snap);assert.deepEqual(await loadSnapshot(store,historicalSnapshotKey('a','TEST','s'),'s','TEST'),saved);
 await assert.rejects(loadSnapshot(store,snapshotKey('b','TEST'),'s','TEST'));
 await assert.rejects(loadSnapshot(store,historicalSnapshotKey('a','TEST','other'),'other','TEST'));
});
test('snapshot content hash is canonical and historical versions coexist',async()=>{
 const a=normalize([issue('1')]),b=normalize([issue('2')]);
 const one=createSnapshot('TEST',a,'one','t1'),same=createSnapshot('TEST',{...a,issues:[...a.issues].reverse()},'two','t2'),two=createSnapshot('TEST',b,'three','t3');
 assert.equal(one.contentHash,same.contentHash);assert.notEqual(one.contentHash,two.contentHash);
 assert.equal(one.schemaVersion,1);assert.equal(one.issueCount,1);assert.equal(one.complete,true);
 const map=new Map<string,unknown>(),store=memoryStore(map);
 await saveSnapshot(store,'user','TEST',one);await saveSnapshot(store,'user','TEST',two);
 assert.equal((await loadSnapshot(store,historicalSnapshotKey('user','TEST','one'),'one','TEST')).contentHash,one.contentHash);
 assert.equal((await loadSnapshot(store,historicalSnapshotKey('user','TEST','three'),'three','TEST')).contentHash,two.contentHash);
 assert.ok(!JSON.stringify([...map.keys()]).includes('user'));
});

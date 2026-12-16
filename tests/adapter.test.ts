import {test} from 'node:test';
import assert from 'node:assert/strict';
import {searchAll, normalize, importProject, verifyCurrentAccess, jqlProject} from '../src/jira/adapter.ts';
import {snapshotKey,loadSnapshot,saveSnapshot,type SnapshotStore} from '../src/storage/snapshot.ts';
import type {Snapshot} from '../src/domain/types.ts';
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
test('bounded import refuses partial snapshot',async()=>{
 await assert.rejects(searchAll(async()=>({issues:[issue('1'),issue('2')],isLast:true}),'q',[],1));
});
test('import restricts project scope',async()=>{
 await importProject(async(jql)=>{assert.equal(jql,'project = "TEST"');return {issues:[issue('1')],isLast:true};},'TEST');
});
test('saved access revalidation denies missing or invalid IDs',async()=>{
 assert.equal(await verifyCurrentAccess(async()=>({issues:[issue('1')],isLast:true}),'TEST',['1','2']),false);
 assert.equal(await verifyCurrentAccess(async()=>({issues:[issue('1')],isLast:true}),'TEST',['1']),true);
 assert.equal(await verifyCurrentAccess(async()=>{throw Error('not called');},'TEST',['1 OR 1=1']),false);
});
test('snapshot private key differs by user and project and wrong ID fails',async()=>{
 assert.notEqual(snapshotKey('a','TEST'),snapshotKey('b','TEST'));
 assert.notEqual(snapshotKey('a','TEST'),snapshotKey('a','OTHER'));
 const map=new Map<string,Snapshot>();const store:SnapshotStore={get:async k=>map.get(k),set:async(k,v)=>{map.set(k,v);},delete:async k=>{map.delete(k);}};
 const snap={id:'s',projectKey:'TEST',createdAt:'t',graph:normalize([issue('1')])};const key=snapshotKey('a','TEST');
 await saveSnapshot(store,key,snap);assert.deepEqual(await loadSnapshot(store,key,'s','TEST'),snap);
 await assert.rejects(loadSnapshot(store,snapshotKey('b','TEST'),'s','TEST'));
 await assert.rejects(loadSnapshot(store,key,'other','TEST'));
});

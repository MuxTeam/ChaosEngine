import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {Graph, Scenario} from '../src/domain/types.ts';
import {simulate} from '../src/engine/simulation.ts';
import {compareRecovery} from '../src/engine/risk.ts';
import {
  cleanupExpired, createComparisonRecord, createRunRecord, createScenarioRecord, createSnapshot, historicalSnapshotKey,
  deleteRecord, deleteSnapshot, getComparisonRecord, getRunRecord, getScenarioRecord, listRecords,
  listSnapshots, persistComparison, persistRun, persistScenario, saveSnapshot, installationScopedAccountId, type SnapshotStore, type StorageOperation,
} from '../src/storage/snapshot.ts';

class MemoryStore implements SnapshotStore {
  readonly values=new Map<string,unknown>();
  failNext:'before'|'after'|null=null;
  readonly reads:string[]=[];
  async get<T>(key:string):Promise<T|undefined>{this.reads.push(key);return this.values.get(key) as T|undefined;}
  async acquireLease(key:string,token:string,leaseUntil:number):Promise<boolean>{if(this.values.has(key))return false;this.values.set(key,{token,leaseUntil});return true;}
  async releaseLease(key:string,token:string):Promise<void>{if((this.values.get(key) as {token?:string}|undefined)?.token===token)this.values.delete(key);}
  async transact(operations:StorageOperation[]):Promise<void>{
    const fail=this.failNext;this.failNext=null;if(fail==='before')throw new Error('simulated interruption');
    const staged=new Map(this.values);
    for(const operation of operations){if(operation.kind==='delete')staged.delete(operation.key);else staged.set(operation.key,operation.value);}
    this.values.clear();for(const [key,value] of staged)this.values.set(key,value);
    if(fail==='after')throw new Error('simulated lost response after commit');
  }
}

const graph:Graph={issues:[
  {id:'A',key:'TEST-1',summary:'A',active:true,ownerRef:'owner-a',durationDays:1},
  {id:'B',key:'TEST-2',summary:'B',active:true,ownerRef:'owner-b',durationDays:1},
],edges:[{from:'A',to:'B',kind:'blocks'}],warnings:[]};
const scenario:Scenario={disruption:{kind:'owner-unavailable',ownerRef:'owner-a',durationDays:2},overlays:[],mode:'reachability'};
const recovery:Scenario={...scenario,overlays:[{issueId:'A',alternativeOwnerRef:null,useAbstractFallback:true}]};
async function seed(store:MemoryStore,id='snapshot-one'){
  const snapshot=await saveSnapshot(store,'user-a','TEST',createSnapshot('TEST',graph,id,'2026-12-16T00:00:00.000Z'));
  return snapshot;
}
const createScenario=(snapshot:Awaited<ReturnType<typeof seed>>,requestId='save-original',value=scenario)=>createScenarioRecord('user-a','TEST',snapshot,{name:'Baseline',scenario:value,requestId});

test('snapshot writes are immutable, versioned, scoped and retain their content integrity',async()=>{
  const store=new MemoryStore(),first=await seed(store,'one'),second=await saveSnapshot(store,'user-a','TEST',createSnapshot('TEST',{...graph,issues:[...graph.issues].reverse()},'two','2026-12-17T00:00:00.000Z'));
  assert.equal(first.contentHash,second.contentHash);
  assert.equal((await listSnapshots(store,'user-a','TEST')).items.length,2);
  assert.equal((await listSnapshots(store,'user-b','TEST')).items.length,0);
  assert.equal((await listSnapshots(store,'user-a','OTHER')).items.length,0);
  await assert.rejects(saveSnapshot(store,'user-a','TEST',{...first,graph:{...first.graph,warnings:['altered']}}),/incomplete or invalid/);
  const source=createSnapshot('TEST',graph,'three','2026-12-18T00:00:00.000Z');await saveSnapshot(store,'user-a','TEST',source);source.graph.issues[0]!.summary='mutated after save';
  assert.equal((await listSnapshots(store,'user-a','TEST')).items.find(item=>item.id==='three')?.contentHash,source.contentHash);
  const persisted=await store.get<typeof first>('snapshot:bad');assert.equal(persisted,undefined);
});
test('storage scopes include trusted installation, site, and user identity',async()=>{
  const store=new MemoryStore();
  const principal=installationScopedAccountId('ari:cloud:jira::site/install-a','cloud-a','user-a');
  await saveSnapshot(store,principal,'TEST',createSnapshot('TEST',graph,'isolated','2026-12-16T00:00:00.000Z'));
  for(const other of [
    installationScopedAccountId('ari:cloud:jira::site/install-b','cloud-a','user-a'),
    installationScopedAccountId('ari:cloud:jira::site/install-a','cloud-b','user-a'),
    installationScopedAccountId('ari:cloud:jira::site/install-a','cloud-a','user-b'),
  ]) assert.equal((await listSnapshots(store,other,'TEST')).items.length,0);
});

test('scenarios, runs, recovery variants and comparisons persist as immutable history',async()=>{
  const store=new MemoryStore(),snapshot=await seed(store),base=createScenario(snapshot),baseSaved=await persistScenario(store,'user-a','TEST',snapshot,base);
  const recoverySaved=await persistScenario(store,'user-a','TEST',snapshot,createScenarioRecord('user-a','TEST',snapshot,{name:'Fallback',scenario:recovery,requestId:'save-recovery',kind:'recovery',baseScenarioId:baseSaved.id}));
  const result=simulate(snapshot.graph,baseSaved.scenario),run=await persistRun(store,'user-a','TEST',snapshot,createRunRecord('user-a','TEST',snapshot,baseSaved,result,'run-request'));
  const outcomes=compareRecovery(snapshot.graph,baseSaved.scenario,recoverySaved.scenario);
  const draft=createComparisonRecord('user-a','TEST',snapshot,baseSaved,recoverySaved,outcomes,'compare-request');assert.deepEqual(draft.comparison,outcomes.comparison);
  const comparison=await persistComparison(store,'user-a','TEST',snapshot,draft);
  assert.deepEqual(comparison.comparison,outcomes.comparison);
  assert.equal((await getScenarioRecord(store,'user-a','TEST',snapshot.id,recoverySaved.id)).kind,'recovery');
  assert.equal((await getRunRecord(store,'user-a','TEST',snapshot.id,run.id)).result.metrics.blastRadiusPct,100);
  assert.equal((await getComparisonRecord(store,'user-a','TEST',snapshot.id,comparison.id)).comparison.reductionPercentagePoints,100);
  assert.equal((await listRecords(store,'user-a','TEST',snapshot.id,'scenarios')).items.length,2);
  assert.equal((await listRecords(store,'user-a','TEST',snapshot.id,'runs')).items.length,1);
  assert.equal((await listRecords(store,'user-a','TEST',snapshot.id,'comparisons')).items.length,1);
  assert.equal((await getRunRecord(store,'user-b','TEST',snapshot.id,run.id).catch(()=>undefined)),undefined);
});

test('idempotency returns the original run and rejects request ID reuse with different input',async()=>{
  const store=new MemoryStore(),snapshot=await seed(store),saved=await persistScenario(store,'user-a','TEST',snapshot,createScenario(snapshot));
  const first=await persistRun(store,'user-a','TEST',snapshot,createRunRecord('user-a','TEST',snapshot,saved,simulate(snapshot.graph,saved.scenario),'same-request'));
  const retry=await persistRun(store,'user-a','TEST',snapshot,createRunRecord('user-a','TEST',snapshot,saved,simulate(snapshot.graph,saved.scenario),'same-request'));
  assert.equal(retry.id,first.id);assert.equal(retry.createdAt,first.createdAt);
  const other=await persistScenario(store,'user-a','TEST',snapshot,createScenarioRecord('user-a','TEST',snapshot,{name:'Other',scenario:{...scenario,disruption:{kind:'issue-blocked',issueId:'A',durationDays:2}},requestId:'other-scenario'}));
  await assert.rejects(persistRun(store,'user-a','TEST',snapshot,createRunRecord('user-a','TEST',snapshot,other,simulate(snapshot.graph,other.scenario),'same-request')),/different input/);
  assert.equal((await listRecords(store,'user-a','TEST',snapshot.id,'runs')).items.length,1);
});

test('interrupted transactions leave no partial record and retry after a committed lost response is idempotent',async()=>{
  const store=new MemoryStore(),snapshot=await seed(store),record=createScenario(snapshot,'interrupted');
  store.failNext='before';await assert.rejects(persistScenario(store,'user-a','TEST',snapshot,record),/Storage operation failed/);
  assert.equal((await listRecords(store,'user-a','TEST',snapshot.id,'scenarios')).items.length,0);
  const saved=await persistScenario(store,'user-a','TEST',snapshot,record);
  const lostResponse=createScenarioRecord('user-a','TEST',snapshot,{name:'Lost response',scenario:scenario,requestId:'lost-response'});
  store.failNext='after';await assert.rejects(persistScenario(store,'user-a','TEST',snapshot,lostResponse),/Storage operation failed/);
  assert.equal((await persistScenario(store,'user-a','TEST',snapshot,lostResponse)).id,lostResponse.id);
  assert.equal((await listRecords(store,'user-a','TEST',snapshot.id,'scenarios')).items.length,2);
  assert.ok(saved.recordHash);
});

test('explicit deletion preserves referenced snapshots; cleanup removes expired records in bounded retries',async()=>{
  const store=new MemoryStore(),snapshot=await seed(store),saved=await persistScenario(store,'user-a','TEST',snapshot,createScenario(snapshot));
  await assert.rejects(deleteSnapshot(store,'user-a','TEST',snapshot.id),/Delete saved scenarios/);
  await deleteRecord(store,'user-a','TEST',snapshot.id,'scenarios',saved.id);
  await deleteSnapshot(store,'user-a','TEST',snapshot.id);
  assert.deepEqual((await listSnapshots(store,'user-a','TEST')).items,[]);

  const expiring=await seed(store,'expiring'),oldRecord=await persistScenario(store,'user-a','TEST',expiring,createScenario(expiring,'expires'));
  const future=Date.parse(expiring.expiresAt!)+1;
  const cleaned=await cleanupExpired(store,'user-a','TEST',future);
  assert.equal(cleaned.deletedRecords,2);assert.equal(cleaned.hasMore,false);
  assert.equal(await store.get(historicalSnapshotKey('user-a','TEST',expiring.id)),undefined);
  await assert.rejects(getScenarioRecord(store,'user-a','TEST',expiring.id,oldRecord.id),/Saved record unavailable/);
});

test('snapshot value, scope history and saved record caps fail closed',async()=>{
  const store=new MemoryStore();
  await assert.rejects(saveSnapshot(store,'user-a','TEST',createSnapshot('TEST',{...graph,issues:[{...graph.issues[0]!,summary:'x'.repeat(180_000)}]},'oversized')),/180 KB/);
  for(let i=0;i<10;i++)await seed(store,`snapshot-${i}`);
  await assert.rejects(seed(store,'snapshot-11'),/history is full/);
});

test('snapshot history authorizes the exact paged records without another storage read', async () => {
  const store = new MemoryStore();
  await seed(store, 'first');
  await saveSnapshot(store,'user-a','TEST',createSnapshot('TEST',graph,'second','2026-12-17T00:00:00Z'));
  store.reads.length = 0;
  const authorized:string[]=[];
  const page = await listSnapshots(store,'user-a','TEST',undefined,1,async snapshot => {
    authorized.push(snapshot.id);
    assert.equal(snapshot.graph.issues.length,2);
  });
  assert.deepEqual(authorized,['second']);
  assert.deepEqual(page.items.map(item=>item.id),['second']);
  assert.equal(page.nextCursor,'1');
  assert.equal('graph' in page.items[0]!,false);
  assert.equal(store.reads.filter(key=>key===historicalSnapshotKey('user-a','TEST','second')).length,1);
  assert.equal(store.reads.filter(key=>key===historicalSnapshotKey('user-a','TEST','first')).length,1);
  await assert.rejects(listSnapshots(store,'user-a','TEST',undefined,1,async()=>{throw new Error('access denied');}),/access denied/);
});

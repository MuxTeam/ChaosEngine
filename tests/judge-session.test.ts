import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createJudgeSession } from '../src/platform/judgeSession.ts';
import type { Envelope, HistoryPage, PersistedComparison, PersistedRun, SavedScenario, Snapshot, SnapshotSummary } from '../src/domain/types.ts';

const getData = <T>(r: Envelope<T>): T => { if (!r.ok) assert.fail(`${r.error.code}: ${r.error.message}`); return r.data; };
const code = (r: Envelope<unknown>) => r.ok ? 'OK' : r.error.code;
const source = [
  {id:'1',key:'PLAT-1', fields:{summary:'Upstream',status:{statusCategory:{key:'new'}},assignee:{accountId:'alpha'},issuelinks:[{type:{outward:'blocks',inward:'is blocked by'},outwardIssue:{id:'2'}}]}},
  {id:'2',key:'PLAT-2', fields:{summary:'Downstream',status:{statusCategory:{key:'new'}},assignee:{accountId:'beta'}}},
];
function mock() {
  let accountId='user-a', visible = source.map(s=>s.id), denyProject=false, current=Date.parse('2026-12-20T12:00:00Z');
  const calls: {path:string;method:string;body?:Record<string,unknown>}[] = [];
  const bridge = {
    getContext:async () => ({accountId,cloudId:'cloud',environmentId:'dev',extension:{project:{key:'PLAT'}}}),
    requestJira:async (path:string,options?:RequestInit) => {
      const body=options?.body ? JSON.parse(String(options.body)) as Record<string,unknown> : undefined;
      calls.push({path,method:options?.method ?? 'GET',body});
      if(path === '/rest/api/3/project/PLAT') return new Response('{}',{status:denyProject?403:200});
      assert.equal(path,'/rest/api/3/search/jql'); assert.equal(options?.method,'POST');
      assert.match(String(body?.jql),/project = "PLAT"/);
      return Response.json({isLast:true,issues:source.filter(x=>visible.includes(x.id))});
    },
  };
  return {calls, session:createJudgeSession(bridge,()=>current), newSession:()=>createJudgeSession(bridge,()=>current),setAccount:(x:string)=>{accountId=x},hide:(x:string)=>{visible=visible.filter(s=>s!==x)},deny:()=>{denyProject=true},advance:(ms:number)=>{current+=ms}};
}
const scenario = {disruption:{kind:'owner-unavailable',ownerRef:'alpha',durationDays:5},overlays:[],mode:'reachability'};

test('judge manifest and production transport have no callable Forge function or hosted storage usage',async()=>{
  const manifest=await readFile(new URL('../manifest.yml',import.meta.url),'utf8');
  const transport=await readFile(new URL('../static/app/transport.ts',import.meta.url),'utf8');
  const implementation=await readFile(new URL('../src/platform/judgeSession.ts',import.meta.url),'utf8');
  assert.doesNotMatch(manifest,/^\s*(resolver|function|trigger|scheduledTrigger|webtrigger|consumer|endpoint|remotes):/m);
  assert.match(manifest,/jira:projectPage:/); assert.match(manifest,/read:jira-work/);
  assert.doesNotMatch(transport,/import\s*\{[^}]*\binvoke\b[^}]*\}\s*from\s*['"]@forge\/bridge/);
  assert.doesNotMatch(implementation,/@forge\/(api|kvs|resolver)|localStorage|sessionStorage|indexedDB/);
});

test('direct Jira session imports, runs, compares, reopens, exports and bounds history without resolver calls',async()=>{
  const m=mock(), s=m.session;
  assert.equal(getData(await s.invoke<{projectKey:string}>('getContext')).projectKey,'PLAT');
  const snapshot=getData(await s.invoke<Snapshot>('importProject',{jql:'assignee is not EMPTY'}));
  assert.equal(snapshot.graph.issues.length,2); assert.equal(snapshot.graph.edges.length,1);
  assert.match(String(m.calls.find(c=>c.body)?.body?.jql),/\(assignee is not EMPTY\) AND project = "PLAT"/);
  const payload={snapshotId:snapshot.id,scenario,name:'Owner outage',requestId:'scenario-a'};
  const original=getData(await s.invoke<SavedScenario>('saveScenario',payload));
  assert.equal(getData(await s.invoke<SavedScenario>('saveScenario',payload)).id,original.id);
  assert.equal(code(await s.invoke('saveScenario',{...payload,name:'changed'})),'IDEMPOTENCY_CONFLICT');
  const run=getData(await s.invoke<PersistedRun>('createRun',{snapshotId:snapshot.id,scenarioId:original.id,requestId:'run-a'}));
  assert.equal(run.result.metrics.uniqueImpacted,2);
  const recovery=getData(await s.invoke<SavedScenario>('createRecoveryScenario',{snapshotId:snapshot.id,baseScenarioId:original.id,name:'Fallback',requestId:'recovery-a',overlays:[{issueId:'1',alternativeOwnerRef:'beta',useAbstractFallback:false}]}));
  const compared=getData(await s.invoke<PersistedComparison>('createComparison',{snapshotId:snapshot.id,originalScenarioId:original.id,recoveryScenarioId:recovery.id,requestId:'compare-a'}));
  assert.equal(compared.comparison.reductionCount,2);
  assert.equal(getData(await s.invoke<PersistedRun>('getRun',{snapshotId:snapshot.id,runId:run.id})).id,run.id);
  const p=getData(await s.invoke<HistoryPage<SavedScenario>>('listScenarios',{snapshotId:snapshot.id,limit:1})); assert.equal(p.items.length,1); assert.equal(p.nextCursor,'1');
  assert.equal(getData(await s.invoke<HistoryPage<SavedScenario>>('listScenarios',{snapshotId:snapshot.id,limit:1,cursor:p.nextCursor})).items.length,1);
  assert.match(getData(await s.invoke<{csv:string}>('exportSavedRun',{snapshotId:snapshot.id,runId:run.id})).csv,/PLAT-1/);
  assert.equal(code(await s.invoke('deleteSnapshot',{snapshotId:snapshot.id})),'RECORDS_EXIST');
  assert.equal(code(await s.invoke('deleteComparison',{snapshotId:snapshot.id,comparisonId:compared.id})),'OK');
  assert.equal(code(await s.invoke('deleteRun',{snapshotId:snapshot.id,runId:run.id})),'OK');
  for(const x of [original,recovery]) assert.equal(code(await s.invoke('deleteScenario',{snapshotId:snapshot.id,scenarioId:x.id})),'OK');
  assert.equal(code(await s.invoke('deleteSnapshot',{snapshotId:snapshot.id})),'OK');
  assert.deepEqual(getData(await s.invoke<HistoryPage<SnapshotSummary>>('listSnapshots')).items,[]);
  assert.ok(m.calls.every(c=>c.path==='/rest/api/3/project/PLAT'&&c.method==='GET'||c.path==='/rest/api/3/search/jql'&&c.method==='POST'));
});

test('changed issue permission clears session and prevents history/export leaks',async()=>{
  const m=mock(), s=m.session, snapshot=getData(await s.invoke<Snapshot>('importProject'));
  m.hide('2');
  const denied=await s.invoke('listSnapshots'); assert.equal(code(denied),'ACCESS_DENIED'); assert.equal(JSON.stringify(denied).includes('Downstream'),false);
  assert.deepEqual(getData(await s.invoke<HistoryPage<SnapshotSummary>>('listSnapshots')).items,[]);
  assert.equal(code(await s.invoke('getSnapshot',{snapshotId:snapshot.id})),'NOT_FOUND');
});

test('new view, changed account, expired view and denied project never reuse session records',async()=>{
  const m=mock(), s=m.session;
  const snap=getData(await s.invoke<Snapshot>('importProject'));
  assert.deepEqual(getData(await m.newSession().invoke<HistoryPage<SnapshotSummary>>('listSnapshots')).items,[]);
  m.setAccount('user-b'); assert.equal(code(await s.invoke('getSnapshot',{snapshotId:snap.id})),'ACCESS_DENIED');
  assert.deepEqual(getData(await s.invoke<HistoryPage<SnapshotSummary>>('listSnapshots')).items,[]);
  const next=getData(await s.invoke<Snapshot>('importProject')); m.advance(8*60*60*1000);
  assert.equal(code(await s.invoke('getSnapshot',{snapshotId:next.id})),'ACCESS_DENIED');
  m.deny(); assert.equal(code(await s.invoke('getContext')),'ACCESS_DENIED');
});

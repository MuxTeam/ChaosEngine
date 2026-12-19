import { makeResolver, type ResolverFunction } from '@forge/resolver';
import api,{ route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { randomUUID } from 'node:crypto';
import { DomainError, record, safeId, parseScenario } from '../domain/validation.ts';
import type { Envelope, SavedScenario, PersistedRun, PersistedComparison } from '../domain/types.ts';
import { importProject, verifyCurrentAccess, jqlProject, withRetries, type Search } from '../jira/adapter.ts';
import { createSnapshot, historicalSnapshotKey, loadSnapshot, saveSnapshot, snapshotKey, installationScopedAccountId, type SnapshotStore, type StorageOperation, listSnapshots, getSnapshot, createScenarioRecord, persistScenario, getScenarioRecord, listRecords, createRunRecord, persistRun, getRunRecord, createComparisonRecord, persistComparison, getComparisonRecord, deleteRecord, deleteSnapshot as removeSnapshot, cleanupExpired } from '../storage/snapshot.ts';
import { simulate } from '../engine/simulation.ts';
import { analyzeStructuralRisk, compareRecovery as compareRecoveryOnGraph, createRecoveryVariant, generateRecommendations, identifyBottlenecks } from '../engine/risk.ts';
import { exportCsv } from '../reporting/report.ts';
import { parseUsageMonitor, reservePhase5BSmokeUsage, reserveResolverUsage } from '../platform/usageBudget.ts';

const definitions: Parameters<typeof makeResolver>[0] = {};
const resolver={define:(name:string,callback:ResolverFunction<never,unknown>)=>{definitions[name]=callback;}};
const store:SnapshotStore={
  get:key=>kvs.get(key),
  setIfAbsent:async(key,value,ttlSeconds)=>{
    try{await kvs.set(key,value,{keyPolicy:'FAIL_IF_EXISTS',ttl:{value:ttlSeconds,unit:'SECONDS'}});return true;}
    catch(error){try{if(await kvs.get(key)!==undefined)return false;}catch{/* preserve safe storage error below */}throw error;}
  },
  transact:async(operations:StorageOperation[])=>{
    const transaction=kvs.transact();
    for(const operation of operations){
      if(operation.kind==='delete')transaction.delete(operation.key);
      else transaction.set(operation.key,operation.value,undefined,operation.ttlSeconds?{ttl:{value:operation.ttlSeconds,unit:'SECONDS'}}:undefined);
    }
    await transaction.execute();
  },
};
const search:Search=async(jql,fields,nextPageToken)=>{
  return withRetries(async()=>{
  const res=await api.asUser().requestJira(route`/rest/api/3/search/jql`,{
    method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
    body:JSON.stringify({jql,fields,maxResults:50,...(nextPageToken?{nextPageToken}:{})})});
  if(!res.ok){const e=new DomainError(res.status===401||res.status===403?'ACCESS_DENIED':res.status===429?'RATE_LIMITED':'UPSTREAM','Jira search unavailable; try again or check project access');Object.assign(e,{status:res.status});throw e;}
  return res.json();
  });
};
function scope(context:unknown){
  const c=record(context),ext=record(c.extension),project=record(ext.project);
  const accountId=installationScopedAccountId(safeId(c.installContext,'installation context'),safeId(c.cloudId,'site'),safeId(c.accountId,'account')),projectKey=safeId(project.key,'project');
  jqlProject(projectKey);
  return {accountId,projectKey,key:snapshotKey(accountId,projectKey)};
}
async function authorizeProject(projectKey:string) {
  const r=await api.asUser().requestJira(route`/rest/api/3/project/${projectKey}`);
  if(!r.ok)throw new DomainError('ACCESS_DENIED','Project access unavailable');
}
async function guard<T>(resolverName:string,job:()=>Promise<T>):Promise<Envelope<T>>{
  try{
    const rawMonitor=process.env.CHAOS_ENGINE_USAGE_SNAPSHOT;
    if(rawMonitor!==undefined){
      const usage=parseUsageMonitor(rawMonitor);
      await reserveResolverUsage(store,usage);
    }else{
      await reservePhase5BSmokeUsage(store,resolverName,process.env.CHAOS_ENGINE_PHASE5B_SMOKE_AUTHORIZATION);
    }
    return {ok:true,data:await job()};
  }
  catch(err){return {ok:false,error:{code:err instanceof DomainError?err.code:'OPERATION_FAILED',message:err instanceof DomainError?err.message:'Operation failed; retry or inspect app setup'}};}
}
async function authorizedSnapshot(context:unknown,payload:unknown){
  const s=scope(context),p=record(payload);
  await authorizeProject(s.projectKey);
  const snapshotId=safeId(p.snapshotId);
  const snapshot=await loadSnapshot(store,historicalSnapshotKey(s.accountId,s.projectKey,snapshotId),snapshotId,s.projectKey);
  if(!await verifyCurrentAccess(search,s.projectKey,snapshot.graph.issues.map(x=>x.id)))throw new DomainError('ACCESS_DENIED','Snapshot access changed; import again');
  return {snapshot,p,s};
}
resolver.define('getContext',({context})=>guard('getContext',async()=>{
  const s=scope(context);await authorizeProject(s.projectKey);return {projectKey:s.projectKey};
}));
resolver.define('importProject',({context,payload})=>guard('importProject',async()=>{
  const s=scope(context);await authorizeProject(s.projectKey);
  const p=payload===undefined?{}:record(payload);
  if(p.jql!==undefined&&typeof p.jql!=='string')throw new DomainError('INVALID_INPUT','JQL must be text');
  const graph=await importProject(search,s.projectKey,p.jql as string|undefined);
  const snapshot=createSnapshot(s.projectKey,graph,randomUUID(),new Date().toISOString());
  return saveSnapshot(store,s.accountId,s.projectKey,snapshot);
}));
resolver.define('runScenario',({context,payload})=>guard('runScenario',async()=>{
  const {snapshot,p}=await authorizedSnapshot(context,payload);
  return simulate(snapshot.graph,p.scenario);
}));
resolver.define('compareRecovery',({context,payload})=>guard('compareRecovery',async()=>{
  const {snapshot,p}=await authorizedSnapshot(context,payload);
  const scenario=parseScenario(p.scenario,snapshot.graph);
  const recoveryScenario=p.recoveryScenario===undefined?scenario:parseScenario(p.recoveryScenario,snapshot.graph);
  return compareRecoveryOnGraph(snapshot.graph,scenario,recoveryScenario);
}));
resolver.define('analyzeStructuralRisk',({context,payload})=>guard('analyzeStructuralRisk',async()=>{
  const {snapshot,p}=await authorizedSnapshot(context,payload);
  return analyzeStructuralRisk(snapshot.graph,p.scenario);
}));
resolver.define('identifyBottlenecks',({context,payload})=>guard('identifyBottlenecks',async()=>{
  const {snapshot,p}=await authorizedSnapshot(context,payload);
  return identifyBottlenecks(snapshot.graph,p.scenario);
}));
resolver.define('createRecoveryVariant',({context,payload})=>guard('createRecoveryVariant',async()=>{
  const {snapshot,p}=await authorizedSnapshot(context,payload);
  return createRecoveryVariant(snapshot.graph,p.scenario,p.overlays);
}));
resolver.define('getRecoveryRecommendations',({context,payload})=>guard('getRecoveryRecommendations',async()=>{
  const {snapshot,p}=await authorizedSnapshot(context,payload);
  return generateRecommendations(snapshot.graph,p.scenario);
}));
resolver.define('listSnapshots',({context,payload})=>guard('listSnapshots',async()=>{
  if(process.env.CHAOS_ENGINE_USAGE_SNAPSHOT===undefined&&process.env.CHAOS_ENGINE_PHASE5B_SMOKE_AUTHORIZATION){
    const s=scope(context);await authorizeProject(s.projectKey);
    return {items:[],nextCursor:null};
  }
  const s=scope(context),p=payload===undefined?{}:record(payload);await authorizeProject(s.projectKey);
  const page=await listSnapshots(store,s.accountId,s.projectKey,p.cursor,p.limit);
  for(const summary of page.items){
    const snapshot=await getSnapshot(store,s.accountId,s.projectKey,summary.id);
    if(!await verifyCurrentAccess(search,s.projectKey,snapshot.graph.issues.map(i=>i.id)))throw new DomainError('ACCESS_DENIED','Snapshot access changed; reimport the project');
  }
  return page;
}));
resolver.define('getSnapshot',({context,payload})=>guard('getSnapshot',async()=>{
  const {snapshot}=await authorizedSnapshot(context,payload);return snapshot;
}));
resolver.define('saveScenario',({context,payload})=>guard('saveScenario',async()=>{
  const {snapshot,p,s}=await authorizedSnapshot(context,payload);
  if(typeof p.name!=='string')throw new DomainError('INVALID_INPUT','Scenario name must be text');
  const scenario=parseScenario(p.scenario,snapshot.graph),requestId=safeId(p.requestId,'request ID');
  return persistScenario(store,s.accountId,s.projectKey,snapshot,createScenarioRecord(s.accountId,s.projectKey,snapshot,{name:p.name,scenario,requestId}));
}));
resolver.define('createRecoveryScenario',({context,payload})=>guard('createRecoveryScenario',async()=>{
  const {snapshot,p,s}=await authorizedSnapshot(context,payload);
  const baseId=safeId(p.baseScenarioId,'base scenario'),base=await getScenarioRecord(store,s.accountId,s.projectKey,snapshot.id,baseId);
  const baseScenario=parseScenario(base.scenario,snapshot.graph),variant=createRecoveryVariant(snapshot.graph,baseScenario,p.overlays);
  if(typeof p.name!=='string')throw new DomainError('INVALID_INPUT','Scenario name must be text');
  const requestId=safeId(p.requestId,'request ID'),scenario=parseScenario(variant.scenario,snapshot.graph);
  const saved=createScenarioRecord(s.accountId,s.projectKey,snapshot,{name:p.name,scenario,requestId,kind:'recovery',baseScenarioId:base.id});
  return persistScenario(store,s.accountId,s.projectKey,snapshot,saved);
}));
resolver.define('listScenarios',({context,payload})=>guard('listScenarios',async()=>{
  const {snapshot,p,s}=await authorizedSnapshot(context,payload);
  return listRecords<SavedScenario>(store,s.accountId,s.projectKey,snapshot.id,'scenarios',p.cursor,p.limit);
}));
resolver.define('getScenario',({context,payload})=>guard('getScenario',async()=>{
  const {snapshot,p,s}=await authorizedSnapshot(context,payload),saved=await getScenarioRecord(store,s.accountId,s.projectKey,snapshot.id,safeId(p.scenarioId));
  parseScenario(saved.scenario,snapshot.graph);return saved;
}));
resolver.define('deleteScenario',({context,payload})=>guard('deleteScenario',async()=>{
  const s=scope(context),p=record(payload);await authorizeProject(s.projectKey);
  await deleteRecord(store,s.accountId,s.projectKey,safeId(p.snapshotId), 'scenarios',safeId(p.scenarioId));return {deleted:true};
}));
resolver.define('createRun',({context,payload})=>guard('createRun',async()=>{
  const {snapshot,p,s}=await authorizedSnapshot(context,payload),scenario=await getScenarioRecord(store,s.accountId,s.projectKey,snapshot.id,safeId(p.scenarioId));
  parseScenario(scenario.scenario,snapshot.graph);
  const requestId=safeId(p.requestId,'request ID'),result=simulate(snapshot.graph,scenario.scenario);
  return persistRun(store,s.accountId,s.projectKey,snapshot,createRunRecord(s.accountId,s.projectKey,snapshot,scenario,result,requestId));
}));
resolver.define('listRuns',({context,payload})=>guard('listRuns',async()=>{
  const {snapshot,p,s}=await authorizedSnapshot(context,payload);
  return listRecords<PersistedRun>(store,s.accountId,s.projectKey,snapshot.id,'runs',p.cursor,p.limit);
}));
resolver.define('getRun',({context,payload})=>guard('getRun',async()=>{
  const {snapshot,p,s}=await authorizedSnapshot(context,payload),run=await getRunRecord(store,s.accountId,s.projectKey,snapshot.id,safeId(p.runId));
  parseScenario(run.scenario,snapshot.graph);return run;
}));
resolver.define('deleteRun',({context,payload})=>guard('deleteRun',async()=>{
  const s=scope(context),p=record(payload);await authorizeProject(s.projectKey);
  await deleteRecord(store,s.accountId,s.projectKey,safeId(p.snapshotId),'runs',safeId(p.runId));return {deleted:true};
}));
resolver.define('createComparison',({context,payload})=>guard('createComparison',async()=>{
  const {snapshot,p,s}=await authorizedSnapshot(context,payload);
  const original=await getScenarioRecord(store,s.accountId,s.projectKey,snapshot.id,safeId(p.originalScenarioId));
  const recovery=await getScenarioRecord(store,s.accountId,s.projectKey,snapshot.id,safeId(p.recoveryScenarioId));
  parseScenario(original.scenario,snapshot.graph);parseScenario(recovery.scenario,snapshot.graph);
  const outcome=compareRecoveryOnGraph(snapshot.graph,original.scenario,recovery.scenario);
  return persistComparison(store,s.accountId,s.projectKey,snapshot,createComparisonRecord(s.accountId,s.projectKey,snapshot,original,recovery,outcome,safeId(p.requestId,'request ID')));
}));
resolver.define('listComparisons',({context,payload})=>guard('listComparisons',async()=>{
  const {snapshot,p,s}=await authorizedSnapshot(context,payload);
  return listRecords<PersistedComparison>(store,s.accountId,s.projectKey,snapshot.id,'comparisons',p.cursor,p.limit);
}));
resolver.define('getComparison',({context,payload})=>guard('getComparison',async()=>{
  const {snapshot,p,s}=await authorizedSnapshot(context,payload);
  return getComparisonRecord(store,s.accountId,s.projectKey,snapshot.id,safeId(p.comparisonId));
}));
resolver.define('deleteComparison',({context,payload})=>guard('deleteComparison',async()=>{
  const s=scope(context),p=record(payload);await authorizeProject(s.projectKey);
  await deleteRecord(store,s.accountId,s.projectKey,safeId(p.snapshotId),'comparisons',safeId(p.comparisonId));return {deleted:true};
}));
resolver.define('exportSavedRun',({context,payload})=>guard('exportSavedRun',async()=>{
  const {snapshot,p,s}=await authorizedSnapshot(context,payload),run=await getRunRecord(store,s.accountId,s.projectKey,snapshot.id,safeId(p.runId));
  return {csv:exportCsv(snapshot.graph,run.result,run.scenario)};
}));
resolver.define('cleanupExpiredStorage',({context})=>guard('cleanupExpiredStorage',async()=>{
  const s=scope(context);await authorizeProject(s.projectKey);return cleanupExpired(store,s.accountId,s.projectKey);
}));
resolver.define('exportScenario',({context,payload})=>guard('exportScenario',async()=>{
  const {snapshot,p}=await authorizedSnapshot(context,payload),scenario=parseScenario(p.scenario,snapshot.graph);
  return {csv:exportCsv(snapshot.graph,simulate(snapshot.graph,scenario),scenario)};
}));
resolver.define('deleteSnapshot',({context,payload})=>guard('deleteSnapshot',async()=>{
  const s=scope(context);const p=record(payload);await authorizeProject(s.projectKey);
  await removeSnapshot(store,s.accountId,s.projectKey,safeId(p.snapshotId));return {deleted:true};
}));
export const handler=makeResolver(definitions);

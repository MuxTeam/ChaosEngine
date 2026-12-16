import Resolver from '@forge/resolver';
import api,{ route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { randomUUID } from 'node:crypto';
import { DomainError, record, safeId, parseScenario } from '../domain/validation.ts';
import type { Envelope, Snapshot } from '../domain/types.ts';
import { importProject, verifyCurrentAccess, jqlProject, withRetries, type Search } from '../jira/adapter.ts';
import { createSnapshot, historicalSnapshotKey, loadSnapshot, saveSnapshot, snapshotKey, type SnapshotStore } from '../storage/snapshot.ts';
import { simulate } from '../engine/simulation.ts';
import { analyzeStructuralRisk, compareRecovery as compareRecoveryOnGraph, createRecoveryVariant, generateRecommendations, identifyBottlenecks } from '../engine/risk.ts';
import { exportCsv } from '../reporting/report.ts';

const resolver=new Resolver();
const store:SnapshotStore={get:key=>kvs.get<Snapshot>(key),set:(key,v)=>kvs.set(key,v),delete:key=>kvs.delete(key)};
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
  const accountId=safeId(c.accountId,'account'),projectKey=safeId(project.key,'project');
  jqlProject(projectKey);
  return {accountId,projectKey,key:snapshotKey(accountId,projectKey)};
}
async function authorizeProject(projectKey:string) {
  const r=await api.asUser().requestJira(route`/rest/api/3/project/${projectKey}`);
  if(!r.ok)throw new DomainError('ACCESS_DENIED','Project access unavailable');
}
async function guard<T>(job:()=>Promise<T>):Promise<Envelope<T>>{
  try{return {ok:true,data:await job()};}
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
resolver.define('getContext',({context})=>guard(async()=>{
  const s=scope(context);await authorizeProject(s.projectKey);return {projectKey:s.projectKey};
}));
resolver.define('importProject',({context,payload})=>guard(async()=>{
  const s=scope(context);await authorizeProject(s.projectKey);
  const p=payload===undefined?{}:record(payload);
  if(p.jql!==undefined&&typeof p.jql!=='string')throw new DomainError('INVALID_INPUT','JQL must be text');
  const graph=await importProject(search,s.projectKey,p.jql as string|undefined);
  const snapshot=createSnapshot(s.projectKey,graph,randomUUID(),new Date().toISOString());
  await saveSnapshot(store,historicalSnapshotKey(s.accountId,s.projectKey,snapshot.id),snapshot);
  return snapshot;
}));
resolver.define('runScenario',({context,payload})=>guard(async()=>{
  const {snapshot,p}=await authorizedSnapshot(context,payload);
  return simulate(snapshot.graph,p.scenario);
}));
resolver.define('compareRecovery',({context,payload})=>guard(async()=>{
  const {snapshot,p}=await authorizedSnapshot(context,payload);
  const scenario=parseScenario(p.scenario,snapshot.graph);
  const recoveryScenario=p.recoveryScenario===undefined?scenario:parseScenario(p.recoveryScenario,snapshot.graph);
  return compareRecoveryOnGraph(snapshot.graph,scenario,recoveryScenario);
}));
resolver.define('analyzeStructuralRisk',({context,payload})=>guard(async()=>{
  const {snapshot,p}=await authorizedSnapshot(context,payload);
  return analyzeStructuralRisk(snapshot.graph,p.scenario);
}));
resolver.define('identifyBottlenecks',({context,payload})=>guard(async()=>{
  const {snapshot,p}=await authorizedSnapshot(context,payload);
  return identifyBottlenecks(snapshot.graph,p.scenario);
}));
resolver.define('createRecoveryVariant',({context,payload})=>guard(async()=>{
  const {snapshot,p}=await authorizedSnapshot(context,payload);
  return createRecoveryVariant(snapshot.graph,p.scenario,p.overlays);
}));
resolver.define('getRecoveryRecommendations',({context,payload})=>guard(async()=>{
  const {snapshot,p}=await authorizedSnapshot(context,payload);
  return generateRecommendations(snapshot.graph,p.scenario);
}));
resolver.define('exportScenario',({context,payload})=>guard(async()=>{
  const {snapshot,p}=await authorizedSnapshot(context,payload);
  return {csv:exportCsv(snapshot.graph,simulate(snapshot.graph,p.scenario))};
}));
resolver.define('deleteSnapshot',({context,payload})=>guard(async()=>{
  const s=scope(context);const p=record(payload);
  const id=safeId(p.snapshotId),key=historicalSnapshotKey(s.accountId,s.projectKey,id);
  await loadSnapshot(store,key,id,s.projectKey);
  await store.delete(key);return {deleted:true};
}));
export const handler=resolver.getDefinitions();

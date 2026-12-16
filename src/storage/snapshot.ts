import { createHash, randomUUID } from 'node:crypto';
import { DomainError } from '../domain/validation.ts';
import type { Snapshot } from '../domain/types.ts';
export interface SnapshotStore { get(key:string):Promise<Snapshot|undefined>; set(key:string,v:Snapshot):Promise<void>; delete(key:string):Promise<void> }
export function snapshotKey(accountId:string,projectKey:string):string {
  return 'snapshot:'+createHash('sha256').update(JSON.stringify([accountId,projectKey])).digest('hex');
}
export function historicalSnapshotKey(accountId:string,projectKey:string,snapshotId:string):string {
  return `${snapshotKey(accountId,projectKey)}:${snapshotId}`;
}
export function createSnapshot(projectKey:string,graph:Snapshot['graph'],id:string=randomUUID(),createdAt=new Date().toISOString()):Snapshot {
  const canonical=JSON.stringify({projectKey,graph:{issues:[...graph.issues].sort((a,b)=>a.id.localeCompare(b.id)),edges:[...graph.edges].sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),warnings:[...graph.warnings].sort()}});
  return {id,projectKey,createdAt,schemaVersion:1,contentHash:createHash('sha256').update(canonical).digest('hex'),issueCount:graph.issues.length,edgeCount:graph.edges.length,complete:true,graph};
}
export async function saveSnapshot(store:SnapshotStore,key:string,snapshot:Snapshot):Promise<void>{
  if(Buffer.byteLength(JSON.stringify(snapshot),'utf8')>180_000)throw new DomainError('LIMIT_EXCEEDED','Snapshot too large for starter storage cap');
  await store.set(key,snapshot);
}
export async function loadSnapshot(store:SnapshotStore,key:string,id:string,projectKey:string):Promise<Snapshot>{
  const snap=await store.get(key);
  if(!snap||snap.id!==id||snap.projectKey!==projectKey)throw new DomainError('NOT_FOUND','Snapshot unavailable; reimport the project');
  return snap;
}

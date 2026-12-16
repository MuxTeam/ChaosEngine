import { createHash } from 'node:crypto';
import { DomainError } from '../domain/validation.ts';
import type { Snapshot } from '../domain/types.ts';
export interface SnapshotStore { get(key:string):Promise<Snapshot|undefined>; set(key:string,v:Snapshot):Promise<void>; delete(key:string):Promise<void> }
export function snapshotKey(accountId:string,projectKey:string):string {
  return 'snapshot:'+createHash('sha256').update(JSON.stringify([accountId,projectKey])).digest('hex');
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

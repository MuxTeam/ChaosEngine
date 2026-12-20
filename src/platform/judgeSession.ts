import type { Envelope, HistoryPage, PersistedComparison, PersistedRun, SavedScenario, Snapshot } from '../domain/types.ts';
import { DomainError, parseScenario, record, safeId } from '../domain/validation.ts';
import { importProject, jqlProject, verifyCurrentAccess, withRetries, type Search } from '../jira/adapter.ts';
import { simulate } from '../engine/simulation.ts';
import { analyzeStructuralRisk, compareRecovery, createRecoveryVariant, generateRecommendations, identifyBottlenecks } from '../engine/risk.ts';
import { exportCsv } from '../reporting/report.ts';

/** No Forge function, hosted storage, browser persistent storage, or privileged Jira API.
 * A session owns only the current authenticated view's memory. Forge enforces Jira permissions
 * on each requestJira call; context is used for routing and discarding isolated local state. */
export type JudgeBridge = { getContext: () => Promise<unknown>; requestJira: (path: string, options?: RequestInit) => Promise<Response> };
type Child = SavedScenario | PersistedRun | PersistedComparison;
type SessionSnapshot = { snapshot: Snapshot; scenarios: Map<string, SavedScenario>; runs: Map<string, PersistedRun>; comparisons: Map<string, PersistedComparison> };
const MAX_SNAPSHOTS = 10;
const MAX_VALUE_BYTES = 180_000;
const MAX_HISTORY_BYTES = 2_000_000;
const MAX_SESSION_MS = 8 * 60 * 60 * 1000;
const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).byteLength;
const hash = async (value: unknown) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(value)))), x => x.toString(16).padStart(2, '0')).join('');
const fail = (code: string, message: string): never => { throw new DomainError(code, message); };
function lid(value: unknown, name: string): string { return safeId(value, name); }
function page<T extends { id: string; createdAt: string }>(items: Iterable<T>, cursor: unknown, limit: unknown): HistoryPage<T> {
  if (cursor !== undefined && cursor !== null && (typeof cursor !== 'string' || !/^\d{1,4}$/.test(cursor))) fail('INVALID_INPUT', 'Invalid history cursor');
  if (limit !== undefined && (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > 50)) fail('INVALID_INPUT', 'History page size must be between 1 and 50');
  const sorted = Array.from(items).sort((a,b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
  const offset = Number(cursor ?? 0), selected = sorted.slice(offset, offset + Number(limit ?? 25));
  return { items: selected, nextCursor: offset + selected.length < sorted.length ? String(offset + selected.length) : null };
}
function find<T>(map: Map<string, T>, id: unknown): T {
  const value = map.get(lid(id, 'record ID'));
  if (!value) return fail('NOT_FOUND', 'Saved session record unavailable');
  return value;
}

export function createJudgeSession(bridge: JudgeBridge, now = () => Date.now()) {
  // Never share this Map across browser views, reloads, users, or projects.
  const snapshots = new Map<string, SessionSnapshot>();
  let activeScope: string | undefined, expiresAt = 0, busy = false;
  const clear = () => { snapshots.clear(); activeScope = undefined; expiresAt = 0; };
  const search: Search = async (jql, fields, nextPageToken) => withRetries(async () => {
    const response = await bridge.requestJira('/rest/api/3/search/jql', {
      method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'},
      body: JSON.stringify({jql, fields, maxResults:50, ...(nextPageToken ? {nextPageToken} : {})}),
    });
    if (!response.ok) {
      const error = new DomainError(response.status === 401 || response.status === 403 ? 'ACCESS_DENIED' : response.status === 429 ? 'RATE_LIMITED' : 'UPSTREAM', 'Jira search unavailable; retry or check permissions');
      throw Object.assign(error, {status:response.status});
    }
    return response.json();
  });
  async function context() {
    let projectKey: string, scope: string;
    try {
      const c = record(await bridge.getContext()), project = record(record(c.extension).project);
      projectKey = lid(project.key, 'project'); jqlProject(projectKey);
      scope = JSON.stringify([lid(c.accountId,'account'),lid(c.cloudId,'site'),lid(c.environmentId,'environment'),projectKey]);
    } catch { return fail('ACCESS_DENIED', 'Current authenticated project context is unavailable; reload the app'); }
    if (activeScope !== undefined && (activeScope !== scope || now() >= expiresAt)) { clear(); fail('ACCESS_DENIED', 'Session changed or expired; reload the app to import again'); }
    if (activeScope === undefined) { activeScope = scope; expiresAt = now() + MAX_SESSION_MS; }
    const r = await bridge.requestJira(`/rest/api/3/project/${encodeURIComponent(projectKey)}`, {method:'GET', headers:{Accept:'application/json'}});
    if (!r.ok) fail(r.status === 401 || r.status === 403 || r.status === 404 ? 'ACCESS_DENIED' : 'UPSTREAM', 'Project access unavailable');
    // No identity claim from the frontend is used to elevate privileges.
    return projectKey;
  }
  async function authorize(item: SessionSnapshot, projectKey: string) {
    if (item.snapshot.projectKey !== projectKey || !await verifyCurrentAccess(search, projectKey, item.snapshot.graph.issues.map(i => i.id))) fail('ACCESS_DENIED', 'Snapshot access changed; import the project again');
  }
  async function save<T extends Child>(item: SessionSnapshot, map: Map<string,T>, operation: string, p: Record<string,unknown>, payload: Omit<T, 'id'|'snapshotId'|'projectKey'|'createdAt'|'expiresAt'|'schemaVersion'|'recordHash'>, cap: number): Promise<T> {
    const id = await hash([item.snapshot.id, operation, lid(p.requestId,'request ID')]);
    const existing = map.get(id);
    if (existing) {
      const existingFields = Object.fromEntries(Object.keys(payload).map(key => [key, existing[key as keyof T]]));
      if (JSON.stringify(existingFields) !== JSON.stringify(payload)) fail('IDEMPOTENCY_CONFLICT', 'Request ID already used with different input');
      return existing;
    }
    const value = { ...structuredClone(payload), id, snapshotId:item.snapshot.id, projectKey:item.snapshot.projectKey, createdAt:new Date(now()).toISOString(), expiresAt:item.snapshot.expiresAt!, schemaVersion:1 as const };
    const child = {...value, recordHash:await hash(value)} as unknown as T;
    const total = [...item.scenarios.values(), ...item.runs.values(), ...item.comparisons.values()].reduce((sum,entry) => sum + bytes(entry),0);
    if (map.size >= cap || bytes(child) > MAX_VALUE_BYTES || total + bytes(child) > MAX_HISTORY_BYTES) fail('LIMIT_EXCEEDED','Session history limit reached; delete records before saving');
    map.set(id, child); return child;
  }
  function scenarioName(value: unknown) {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > 80 || /[\x00-\x1f]/.test(value)) return fail('INVALID_INPUT','Scenario name must contain 1–80 printable characters');
    return value.trim();
  }
  async function dispatch(name: string, p: Record<string,unknown>): Promise<unknown> {
    const projectKey = await context();
    if (name === 'getContext') return {projectKey};
    if (name === 'importProject') {
      if (p.jql !== undefined && typeof p.jql !== 'string') fail('INVALID_INPUT','JQL must be text');
      if (snapshots.size >= MAX_SNAPSHOTS) fail('LIMIT_EXCEEDED','Session snapshot limit reached; delete a snapshot');
      const graph = await importProject(search,projectKey,p.jql as string | undefined);
      const snapshot: Snapshot = {id:crypto.randomUUID(),projectKey,createdAt:new Date(now()).toISOString(),expiresAt:new Date(expiresAt).toISOString(),schemaVersion:1,contentHash:await hash({projectKey,graph}),issueCount:graph.issues.length,edgeCount:graph.edges.length,complete:true,graph};
      if (bytes(snapshot) > MAX_VALUE_BYTES) fail('LIMIT_EXCEEDED','Snapshot exceeds supported 180 KB size');
      snapshots.set(snapshot.id,{snapshot,scenarios:new Map(),runs:new Map(),comparisons:new Map()}); return snapshot;
    }
    if (name === 'listSnapshots') {
      const selected = page(Array.from(snapshots.values(), s => s.snapshot),p.cursor,p.limit);
      for (const s of selected.items) await authorize(find(snapshots,s.id),projectKey);
      return {...selected, items:selected.items.map(s => Object.fromEntries(Object.entries(s).filter(([key]) => key !== 'graph')))};
    }
    const item = find(snapshots,p.snapshotId), {snapshot,scenarios,runs,comparisons} = item, {graph}=snapshot;
    await authorize(item,projectKey);
    switch(name) {
      case 'getSnapshot': return snapshot;
      case 'runScenario': return simulate(graph,p.scenario);
      case 'compareRecovery': return compareRecovery(graph,p.scenario,p.recoveryScenario ?? p.scenario);
      case 'analyzeStructuralRisk': return analyzeStructuralRisk(graph,p.scenario);
      case 'getRecoveryRecommendations': return generateRecommendations(graph,p.scenario);
      case 'identifyBottlenecks': return identifyBottlenecks(graph,p.scenario);
      case 'createRecoveryVariant': return createRecoveryVariant(graph,p.scenario,p.overlays);
      case 'listScenarios': return page(scenarios.values(),p.cursor,p.limit);
      case 'listRuns': return page(runs.values(),p.cursor,p.limit);
      case 'listComparisons': return page(comparisons.values(),p.cursor,p.limit);
      case 'getScenario': return find(scenarios,p.scenarioId);
      case 'getRun': return find(runs,p.runId);
      case 'getComparison': return find(comparisons,p.comparisonId);
      case 'saveScenario':
      case 'createRecoveryScenario': {
        const recovery = name === 'createRecoveryScenario', base = recovery ? find(scenarios,p.baseScenarioId) : null;
        const scenario = parseScenario(base ? createRecoveryVariant(graph,base.scenario,p.overlays).scenario : p.scenario,graph);
        const payload = {name:scenarioName(p.name),kind:recovery ? 'recovery' as const : 'scenario' as const, baseScenarioId:base?.id ?? null,scenario,complete:true as const};
        return save(item,scenarios,name,p,{...payload,contentHash:await hash({snapshot:snapshot.contentHash,...payload})},100);
      }
      case 'createRun': {
        const base = find(scenarios,p.scenarioId), result = simulate(graph,base.scenario);
        return save(item,runs,name,p,{scenarioId:base.id,scenario:base.scenario,result,inputHash:await hash([snapshot.contentHash,base.contentHash,result.engineVersion]),status:'complete'},100);
      }
      case 'createComparison': {
        const original = find(scenarios,p.originalScenarioId), recovery = find(scenarios,p.recoveryScenarioId);
        const outcomes = compareRecovery(graph,original.scenario,recovery.scenario);
        return save(item,comparisons,name,p,{originalScenarioId:original.id,recoveryScenarioId:recovery.id,...outcomes,inputHash:await hash([snapshot.contentHash,original.contentHash,recovery.contentHash,outcomes.original.engineVersion]),status:'complete'},50);
      }
      case 'exportSavedRun': { const run = find(runs,p.runId); return {csv:exportCsv(graph,run.result,run.scenario)}; }
      case 'exportScenario': { const scenario = parseScenario(p.scenario,graph); return {csv:exportCsv(graph,simulate(graph,scenario),scenario)}; }
      case 'deleteScenario': scenarios.delete(find(scenarios,p.scenarioId).id); return {deleted:true};
      case 'deleteRun': runs.delete(find(runs,p.runId).id); return {deleted:true};
      case 'deleteComparison': comparisons.delete(find(comparisons,p.comparisonId).id); return {deleted:true};
      case 'deleteSnapshot':
        if (scenarios.size || runs.size || comparisons.size) fail('RECORDS_EXIST','Delete session records before deleting the snapshot');
        snapshots.delete(snapshot.id); return {deleted:true};
      default: return fail('INVALID_INPUT','Unsupported session operation');
    }
  }
  return { async invoke<T>(name: string, payload: Record<string,unknown> = {}): Promise<Envelope<T>> {
    if (busy) return {ok:false,error:{code:'OPERATION_IN_PROGRESS',message:'Wait for the current operation to finish'}};
    busy = true;
    try { return {ok:true,data:structuredClone(await dispatch(name,payload)) as T}; }
    catch (error) {
      if (!(error instanceof DomainError) || error.code === 'ACCESS_DENIED') clear();
      return {ok:false,error:{code:error instanceof DomainError ? error.code : 'OPERATION_FAILED',message:error instanceof DomainError ? error.message : 'Session operation failed; import again'}};
    } finally { busy = false; }
  }};
}

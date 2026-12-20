import { createHash, randomUUID } from 'node:crypto';
import { DomainError, safeId } from '../domain/validation.ts';
import type { Comparison, Graph, HistoryPage, PersistedComparison, PersistedRun, SavedScenario, Scenario, Snapshot, SnapshotSummary, Simulation } from '../domain/types.ts';

export type StorageOperation = { kind: 'set'; key: string; value: unknown; ttlSeconds?: number } | { kind: 'delete'; key: string };
export type LeaseCondition = { key: string; token: string };
export interface SnapshotStore {
  get<T>(key: string): Promise<T | undefined>;
  acquireLease(key: string, token: string, leaseUntil: number, ttlSeconds: number): Promise<boolean>;
  releaseLease(key: string, token: string): Promise<void>;
  transact(operations: StorageOperation[], leaseCondition?: LeaseCondition): Promise<void>;
}

type Ref = { id: string; createdAt: string; bytes: number };
type Refs = { schemaVersion: 1; scenarios: Ref[]; runs: Ref[]; comparisons: Ref[] };
type CatalogEntry = { id: string; createdAt: string; expiresAt: string };
type Catalog = { schemaVersion: 1; entries: CatalogEntry[] };
const RETENTION_DAYS = 365;
const LOCK_TTL_SECONDS = 120;
const MAX_SNAPSHOTS_PER_SCOPE = 10;
const MAX_RECORDS = { scenarios: 100, runs: 100, comparisons: 50 } as const;
const MAX_HISTORY_BYTES_PER_SNAPSHOT = 2_000_000;
const MAX_VALUE_BYTES = 180_000;
const DEFAULT_PAGE_SIZE = 25;

function digest(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}
export function installationScopedAccountId(installContext: string, cloudId: string, accountId: string): string {
  if (![installContext, cloudId].every(value => typeof value === 'string' && value.length > 0 && value.length <= 512 && !/[\x00-\x1f]/.test(value))) {
    throw safeError('INVALID_INPUT', 'Installation context is invalid');
  }
  return digest([installContext, cloudId, safeId(accountId, 'account')]);
}
function scopeHash(accountId: string, projectKey: string): string {
  return digest([safeId(accountId, 'account'), safeId(projectKey, 'project')]);
}
export function snapshotKey(accountId: string, projectKey: string): string {
  return `snapshot:${scopeHash(accountId, projectKey)}`;
}
export function historicalSnapshotKey(accountId: string, projectKey: string, snapshotId: string): string {
  return `${snapshotKey(accountId, projectKey)}:${safeId(snapshotId)}`;
}
function catalogKey(accountId: string, projectKey: string): string { return `${snapshotKey(accountId, projectKey)}:catalog`; }
function refsKey(accountId: string, projectKey: string, snapshotId: string): string { return `${snapshotKey(accountId, projectKey)}:refs:${safeId(snapshotId)}`; }
function scenarioKey(accountId: string, projectKey: string, snapshotId: string, id: string): string { return `${snapshotKey(accountId, projectKey)}:scenario:${safeId(snapshotId)}:${safeId(id)}`; }
function runKey(accountId: string, projectKey: string, snapshotId: string, id: string): string { return `${snapshotKey(accountId, projectKey)}:run:${safeId(snapshotId)}:${safeId(id)}`; }
function comparisonKey(accountId: string, projectKey: string, snapshotId: string, id: string): string { return `${snapshotKey(accountId, projectKey)}:comparison:${safeId(snapshotId)}:${safeId(id)}`; }
function lockKey(accountId: string, projectKey: string): string { return `scope-lock:${scopeHash(accountId, projectKey)}`; }
function catalogEmpty(): Catalog { return { schemaVersion: 1, entries: [] }; }
function refsEmpty(): Refs { return { schemaVersion: 1, scenarios: [], runs: [], comparisons: [] }; }
function expiresAt(date = new Date()): string { return new Date(date.getTime() + RETENTION_DAYS * 86_400_000).toISOString(); }
function remainingTtl(endsAt: string): number { return Math.max(1, Math.ceil((Date.parse(endsAt) - Date.now()) / 1000)); }
function isExpired(value: { expiresAt?: string }, now: number): boolean { return typeof value.expiresAt === 'string' && Date.parse(value.expiresAt) <= now; }
function safeError(code: string, message: string): DomainError { return new DomainError(code, message); }
function storageFailure(): DomainError { return safeError('STORAGE_FAILED', 'Storage operation failed; retry safely'); }

async function transact(store: SnapshotStore, operations: StorageOperation[]): Promise<void> {
  try { await store.transact(operations); }
  catch { throw storageFailure(); }
}

async function withScopeLock<T>(store: SnapshotStore, accountId: string, projectKey: string, job: () => Promise<T>): Promise<T> {
  const key = lockKey(accountId, projectKey), token = randomUUID();
  const leaseUntil = Date.now() + LOCK_TTL_SECONDS * 1000;
  let acquired = false;
  try { acquired = await store.acquireLease(key, token, leaseUntil, LOCK_TTL_SECONDS); }
  catch { throw storageFailure(); }
  if (!acquired) throw safeError('OPERATION_IN_PROGRESS', 'Another storage operation is in progress; retry');
  try { return await job(); }
  finally {
    try { await store.releaseLease(key, token); }
    catch { /* Lease expiry permits recovery after an interrupted invocation. */ }
  }
}

function canonicalGraph(projectKey: string, graph: Graph): string {
  return JSON.stringify({ projectKey, graph: {
    issues: [...graph.issues].sort((a, b) => a.id.localeCompare(b.id)),
    edges: [...graph.edges].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
    warnings: [...graph.warnings].sort(),
  } });
}

export function createSnapshot(projectKey: string, graph: Graph, id: string = randomUUID(), createdAt = new Date().toISOString()): Snapshot {
  const copy = structuredClone(graph);
  return { id, projectKey, createdAt, schemaVersion: 1, contentHash: digest(canonicalGraph(projectKey, copy)), issueCount: copy.issues.length, edgeCount: copy.edges.length, complete: true, graph: copy };
}

function validateSnapshot(snapshot: Snapshot, id: string, projectKey: string): Snapshot {
  if (!snapshot || snapshot.id !== id || snapshot.projectKey !== projectKey) throw safeError('NOT_FOUND', 'Snapshot unavailable; reimport the project');
  if (snapshot.schemaVersion !== 1 || snapshot.complete !== true || !snapshot.contentHash
    || snapshot.issueCount !== snapshot.graph?.issues?.length || snapshot.edgeCount !== snapshot.graph?.edges?.length
    || digest(canonicalGraph(snapshot.projectKey, snapshot.graph)) !== snapshot.contentHash) {
    throw safeError('CORRUPT_RECORD', 'Saved snapshot is incomplete or invalid; reimport the project');
  }
  if (isExpired(snapshot, Date.now())) throw safeError('NOT_FOUND', 'Snapshot retention has expired; import the project again');
  return snapshot;
}

export async function saveSnapshot(store: SnapshotStore, accountId: string, projectKey: string, input: Snapshot): Promise<Snapshot> {
  const snapshot = structuredClone({ ...input, expiresAt: input.expiresAt ?? expiresAt() });
  validateSnapshot(snapshot, snapshot.id, projectKey);
  if (Buffer.byteLength(JSON.stringify(snapshot), 'utf8') > MAX_VALUE_BYTES) throw safeError('LIMIT_EXCEEDED', 'Snapshot exceeds the 180 KB storage limit');
  return withScopeLock(store, accountId, projectKey, async () => {
    const existing = await store.get<Snapshot>(historicalSnapshotKey(accountId, projectKey, snapshot.id));
    if (existing) {
      const valid = validateSnapshot(existing, snapshot.id, projectKey);
      if (valid.contentHash === snapshot.contentHash) return valid;
      throw safeError('IDEMPOTENCY_CONFLICT', 'Snapshot ID already contains different data');
    }
    const catalog = await store.get<Catalog>(catalogKey(accountId, projectKey)) ?? catalogEmpty();
    if (catalog.entries.length >= MAX_SNAPSHOTS_PER_SCOPE) throw safeError('LIMIT_EXCEEDED', 'Snapshot history is full; explicitly delete or clean expired snapshots');
    const next: Catalog = { schemaVersion: 1, entries: [...catalog.entries, { id: snapshot.id, createdAt: snapshot.createdAt, expiresAt: snapshot.expiresAt! }] };
    await transact(store, [
      { kind: 'set', key: historicalSnapshotKey(accountId, projectKey, snapshot.id), value: snapshot, ttlSeconds: remainingTtl(snapshot.expiresAt!) },
      { kind: 'set', key: catalogKey(accountId, projectKey), value: next },
      { kind: 'set', key: refsKey(accountId, projectKey, snapshot.id), value: refsEmpty() },
    ]);
    return snapshot;
  });
}

export async function loadSnapshot(store: SnapshotStore, key: string, id: string, projectKey: string): Promise<Snapshot> {
  const snapshot = await store.get<Snapshot>(key);
  return validateSnapshot(snapshot as Snapshot, id, projectKey);
}

export async function getSnapshot(store: SnapshotStore, accountId: string, projectKey: string, id: string): Promise<Snapshot> {
  return loadSnapshot(store, historicalSnapshotKey(accountId, projectKey, id), id, projectKey);
}

function pageCursor(cursor: unknown): number {
  if (cursor === undefined || cursor === null || cursor === '') return 0;
  if (typeof cursor !== 'string' || !/^\d{1,4}$/.test(cursor)) throw safeError('INVALID_INPUT', 'Invalid history cursor');
  return Number(cursor);
}
function paged<T extends { id: string; createdAt: string }>(values: T[], cursor: unknown, requestedLimit?: unknown): HistoryPage<T> {
  const offset = pageCursor(cursor);
  if (requestedLimit !== undefined && (typeof requestedLimit !== 'number' || !Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > 50)) throw safeError('INVALID_INPUT', 'History page size must be between 1 and 50');
  const limit = requestedLimit === undefined ? DEFAULT_PAGE_SIZE : requestedLimit as number;
  const sorted = [...values].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
  const items = sorted.slice(offset, offset + limit);
  const next = offset + items.length;
  return { items, nextCursor: next < sorted.length ? String(next) : null };
}

export async function listSnapshots(store: SnapshotStore, accountId: string, projectKey: string, cursor?: unknown, limit?: unknown,
  authorize?: (snapshot: Snapshot) => Promise<void>): Promise<HistoryPage<SnapshotSummary>> {
  const catalog = await store.get<Catalog>(catalogKey(accountId, projectKey)) ?? catalogEmpty();
  if (catalog.schemaVersion !== 1 || !Array.isArray(catalog.entries) || catalog.entries.length > MAX_SNAPSHOTS_PER_SCOPE) {
    throw safeError('CORRUPT_RECORD', 'Snapshot history catalog is invalid');
  }
  const now = Date.now(), snapshots: Snapshot[] = [];
  for (const entry of catalog.entries) {
    if (Date.parse(entry.expiresAt) <= now) continue;
    const value = await store.get<Snapshot>(historicalSnapshotKey(accountId, projectKey, entry.id));
    if (value) {
      snapshots.push(validateSnapshot(value, entry.id, projectKey));
    }
  }
  const page = paged(snapshots, cursor, limit);
  const items: SnapshotSummary[] = [];
  for (const snapshot of page.items) {
    // Verify current Jira access against the already-read immutable snapshot, not a second KVS read.
    await authorize?.(snapshot);
    items.push(Object.fromEntries(Object.entries(snapshot).filter(([key]) => key !== 'graph')) as SnapshotSummary);
  }
  return { items, nextCursor: page.nextCursor };
}

function hash(value: unknown): string { return digest(value); }
function operationId(accountId: string, projectKey: string, snapshotId: string, operation: string, requestId: string): string {
  safeId(requestId, 'request ID');
  return digest([scopeHash(accountId, projectKey), safeId(snapshotId), operation, requestId]);
}
function byteLength(value: unknown): number { return Buffer.byteLength(JSON.stringify(value), 'utf8'); }
function refsBytes(refs: Refs): number { return [...refs.scenarios, ...refs.runs, ...refs.comparisons].reduce((sum, item) => sum + item.bytes, 0); }
function addRef(refs: Refs, category: keyof Omit<Refs, 'schemaVersion'>, ref: Ref): Refs {
  const list = refs[category];
  const cap = MAX_RECORDS[category];
  if (list.length >= cap) throw safeError('LIMIT_EXCEEDED', `Saved ${category} history reached its limit`);
  if (refsBytes(refs) + ref.bytes > MAX_HISTORY_BYTES_PER_SNAPSHOT) throw safeError('LIMIT_EXCEEDED', 'Saved history reached the 2 MB per-snapshot limit');
  return { ...refs, [category]: [...list, ref] };
}
function removeRef(refs: Refs, category: keyof Omit<Refs, 'schemaVersion'>, id: string): Refs {
  return { ...refs, [category]: refs[category].filter(ref => ref.id !== id) };
}
function ensureRefIndex(value: Refs | undefined): Refs {
  if (!value) return refsEmpty();
  if (value.schemaVersion !== 1 || !Array.isArray(value.scenarios) || !Array.isArray(value.runs) || !Array.isArray(value.comparisons)) throw safeError('CORRUPT_RECORD', 'Saved history index is invalid');
  return value;
}
function getContentHash(record: { contentHash?: string; inputHash?: string }): string | undefined { return record.contentHash ?? record.inputHash; }
function withRecordHash<T extends object>(record: T): T & { recordHash: string } { return { ...record, recordHash: hash(record) }; }

async function saveChild<T extends { id: string; snapshotId: string; projectKey: string; createdAt: string; expiresAt: string; contentHash?: string; inputHash?: string }>(
  store: SnapshotStore, accountId: string, projectKey: string, snapshotId: string, category: keyof Omit<Refs, 'schemaVersion'>,
  record: T,
): Promise<T> {
  record = structuredClone(record);
  return withScopeLock(store, accountId, projectKey, async () => {
    const snapshot = await getSnapshot(store, accountId, projectKey, snapshotId);
    if (record.expiresAt !== snapshot.expiresAt) throw safeError('INVALID_INPUT', 'Record retention must match its source snapshot');
    const key = category === 'scenarios' ? scenarioKey(accountId, projectKey, snapshotId, record.id) : category === 'runs' ? runKey(accountId, projectKey, snapshotId, record.id) : comparisonKey(accountId, projectKey, snapshotId, record.id);
    const existing = await store.get<T>(key);
    if (existing) {
      if (getContentHash(existing) === getContentHash(record)) return existing;
      throw safeError('IDEMPOTENCY_CONFLICT', 'Request ID was already used with different input');
    }
    const bytes = byteLength(record);
    if (bytes > MAX_VALUE_BYTES) throw safeError('LIMIT_EXCEEDED', 'Saved record exceeds the 180 KB storage limit');
    const refs = ensureRefIndex(await store.get<Refs>(refsKey(accountId, projectKey, snapshotId)));
    const next = addRef(refs, category, { id: record.id, createdAt: record.createdAt, bytes });
    await transact(store, [
      { kind: 'set', key, value: record, ttlSeconds: remainingTtl(record.expiresAt) },
      { kind: 'set', key: refsKey(accountId, projectKey, snapshotId), value: next, ttlSeconds: remainingTtl(record.expiresAt) },
    ]);
    return record;
  });
}

async function readRecord<T>(store: SnapshotStore, accountId: string, projectKey: string, snapshotId: string, category: keyof Omit<Refs, 'schemaVersion'>, id: string): Promise<T> {
  const safe = safeId(id), key = category === 'scenarios' ? scenarioKey(accountId, projectKey, snapshotId, safe) : category === 'runs' ? runKey(accountId, projectKey, snapshotId, safe) : comparisonKey(accountId, projectKey, snapshotId, safe);
  const value = await store.get<T & { id?: string; snapshotId?: string; projectKey?: string; expiresAt?: string; recordHash?: string; schemaVersion?: number; status?: string; complete?: boolean }>(key);
  if (!value || value.id !== safe || value.snapshotId !== snapshotId || value.projectKey !== projectKey) throw safeError('NOT_FOUND', 'Saved record unavailable');
  const { recordHash, ...unhashed } = value;
  if (value.schemaVersion !== 1 || (value.status !== undefined && value.status !== 'complete') || (value.complete !== undefined && value.complete !== true) || !recordHash || hash(unhashed) !== recordHash) throw safeError('CORRUPT_RECORD', 'Saved record is incomplete or invalid');
  if (isExpired(value, Date.now())) throw safeError('NOT_FOUND', 'Saved record retention has expired');
  return value;
}
export const getScenarioRecord = (store: SnapshotStore, accountId: string, projectKey: string, snapshotId: string, id: string) => readRecord<SavedScenario>(store, accountId, projectKey, snapshotId, 'scenarios', id);
export const getRunRecord = (store: SnapshotStore, accountId: string, projectKey: string, snapshotId: string, id: string) => readRecord<PersistedRun>(store, accountId, projectKey, snapshotId, 'runs', id);
export const getComparisonRecord = (store: SnapshotStore, accountId: string, projectKey: string, snapshotId: string, id: string) => readRecord<PersistedComparison>(store, accountId, projectKey, snapshotId, 'comparisons', id);

export async function listRecords<T extends { id: string; createdAt: string; expiresAt: string }>(store: SnapshotStore, accountId: string, projectKey: string, snapshotId: string, category: keyof Omit<Refs, 'schemaVersion'>, cursor?: unknown, limit?: unknown): Promise<HistoryPage<T>> {
  const refs = ensureRefIndex(await store.get<Refs>(refsKey(accountId, projectKey, snapshotId)));
  const active = refs[category].filter(ref => {
    // All child retention is bounded by the source snapshot expiry.
    return ref.createdAt.length > 0;
  });
  const ordered = [...active].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
  const offset = pageCursor(cursor);
  if (limit !== undefined && (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > 50)) throw safeError('INVALID_INPUT', 'History page size must be between 1 and 50');
  const pageSize = limit === undefined ? DEFAULT_PAGE_SIZE : limit as number;
  const selected = ordered.slice(offset, offset + pageSize), items: T[] = [];
  for (const ref of selected) {
    try { items.push(await readRecord<T>(store, accountId, projectKey, snapshotId, category, ref.id)); }
    catch (error) { if (error instanceof DomainError && error.code === 'NOT_FOUND') continue; throw error; }
  }
  const next = offset + selected.length;
  return { items, nextCursor: next < ordered.length ? String(next) : null };
}

export async function deleteRecord(store: SnapshotStore, accountId: string, projectKey: string, snapshotId: string, category: keyof Omit<Refs, 'schemaVersion'>, id: string): Promise<void> {
  await withScopeLock(store, accountId, projectKey, async () => {
    const record = await readRecord<{ id: string; createdAt: string; expiresAt: string }>(store, accountId, projectKey, snapshotId, category, id);
    const refs = ensureRefIndex(await store.get<Refs>(refsKey(accountId, projectKey, snapshotId)));
    const ref = refs[category].find(item => item.id === record.id);
    if (!ref) throw safeError('CORRUPT_RECORD', 'Saved history index is incomplete');
    const next = removeRef(refs, category, record.id);
    const key = category === 'scenarios' ? scenarioKey(accountId, projectKey, snapshotId, id) : category === 'runs' ? runKey(accountId, projectKey, snapshotId, id) : comparisonKey(accountId, projectKey, snapshotId, id);
    await transact(store, [
      { kind: 'delete', key },
      { kind: 'set', key: refsKey(accountId, projectKey, snapshotId), value: next, ttlSeconds: remainingTtl(record.expiresAt) },
    ]);
  });
}

export async function deleteSnapshot(store: SnapshotStore, accountId: string, projectKey: string, id: string): Promise<void> {
  await withScopeLock(store, accountId, projectKey, async () => {
    const snapshot = await getSnapshot(store, accountId, projectKey, id);
    const refs = ensureRefIndex(await store.get<Refs>(refsKey(accountId, projectKey, id)));
    if (refs.scenarios.length || refs.runs.length || refs.comparisons.length) throw safeError('RECORDS_EXIST', 'Delete saved scenarios, runs and comparisons before deleting this snapshot');
    const catalog = await store.get<Catalog>(catalogKey(accountId, projectKey)) ?? catalogEmpty();
    const next: Catalog = { schemaVersion: 1, entries: catalog.entries.filter(entry => entry.id !== snapshot.id) };
    await transact(store, [
      { kind: 'delete', key: historicalSnapshotKey(accountId, projectKey, id) },
      { kind: 'delete', key: refsKey(accountId, projectKey, id) },
      { kind: 'set', key: catalogKey(accountId, projectKey), value: next },
    ]);
  });
}

export async function cleanupExpired(store: SnapshotStore, accountId: string, projectKey: string, now = Date.now()): Promise<{ deletedRecords: number; hasMore: boolean }> {
  return withScopeLock(store, accountId, projectKey, async () => {
    const catalog = await store.get<Catalog>(catalogKey(accountId, projectKey)) ?? catalogEmpty();
    const expired = catalog.entries.find(entry => Date.parse(entry.expiresAt) <= now);
    if (!expired) return { deletedRecords: 0, hasMore: false };
    let refs = ensureRefIndex(await store.get<Refs>(refsKey(accountId, projectKey, expired.id))), deleted = 0;
    for (const category of ['scenarios', 'runs', 'comparisons'] as const) {
      for (const ref of [...refs[category]].slice(0, 10 - deleted)) {
        refs = removeRef(refs, category, ref.id);
        const key = category === 'scenarios' ? scenarioKey(accountId, projectKey, expired.id, ref.id) : category === 'runs' ? runKey(accountId, projectKey, expired.id, ref.id) : comparisonKey(accountId, projectKey, expired.id, ref.id);
        await transact(store, [
          { kind: 'delete', key },
          { kind: 'set', key: refsKey(accountId, projectKey, expired.id), value: refs },
        ]);
        deleted++;
      }
      if (deleted >= 10) break;
    }
    const remaining = refs.scenarios.length + refs.runs.length + refs.comparisons.length;
    if (remaining === 0) {
      const next: Catalog = { schemaVersion: 1, entries: catalog.entries.filter(entry => entry.id !== expired.id) };
      await transact(store, [
        { kind: 'delete', key: historicalSnapshotKey(accountId, projectKey, expired.id) },
        { kind: 'delete', key: refsKey(accountId, projectKey, expired.id) },
        { kind: 'set', key: catalogKey(accountId, projectKey), value: next },
      ]);
      deleted++;
    }
    const latest = await store.get<Catalog>(catalogKey(accountId, projectKey)) ?? catalogEmpty();
    return { deletedRecords: deleted, hasMore: latest.entries.some(entry => Date.parse(entry.expiresAt) <= now) };
  });
}

export function createScenarioRecord(accountId: string, projectKey: string, snapshot: Snapshot, input: { name: string; scenario: Scenario; requestId: string; kind?: 'scenario' | 'recovery'; baseScenarioId?: string | null }): SavedScenario {
  const name = input.name.trim();
  if (!name || name.length > 80 || /[\x00-\x1f]/.test(name)) throw safeError('INVALID_INPUT', 'Scenario name must contain 1–80 printable characters');
  const kind = input.kind ?? 'scenario', baseScenarioId = input.baseScenarioId ?? null;
  if (kind === 'recovery' && baseScenarioId === null) throw safeError('INVALID_INPUT', 'Recovery scenarios require a base scenario');
  const scenario = structuredClone(input.scenario);
  const contentHash = hash({ snapshot: snapshot.contentHash, name, kind, baseScenarioId, scenario });
  const id = operationId(accountId, projectKey, snapshot.id, kind === 'recovery' ? 'recovery-scenario' : 'scenario', input.requestId);
  return withRecordHash({ id, snapshotId: snapshot.id, projectKey, name, kind, baseScenarioId, scenario, contentHash, createdAt: new Date().toISOString(), expiresAt: snapshot.expiresAt!, schemaVersion: 1 as const, complete: true as const });
}

export async function persistScenario(store: SnapshotStore, accountId: string, projectKey: string, snapshot: Snapshot, record: SavedScenario): Promise<SavedScenario> {
  return saveChild(store, accountId, projectKey, snapshot.id, 'scenarios', record);
}
export function createRunRecord(accountId: string, projectKey: string, snapshot: Snapshot, scenario: SavedScenario, result: Simulation, requestId: string): PersistedRun {
  const inputHash = hash({ snapshot: snapshot.contentHash, scenario: scenario.contentHash, engineVersion: result.engineVersion });
  const id = operationId(accountId, projectKey, snapshot.id, 'run', requestId);
  return withRecordHash({ id, snapshotId: snapshot.id, projectKey, scenarioId: scenario.id, scenario: structuredClone(scenario.scenario), result: structuredClone(result), inputHash, createdAt: new Date().toISOString(), expiresAt: snapshot.expiresAt!, schemaVersion: 1 as const, status: 'complete' as const });
}
export function createComparisonRecord(accountId: string, projectKey: string, snapshot: Snapshot, originalScenario: SavedScenario, recoveryScenario: SavedScenario, outcomes: { original: Simulation; recovery: Simulation; comparison: Comparison }, requestId: string): PersistedComparison {
  const inputHash = hash({ snapshot: snapshot.contentHash, original: originalScenario.contentHash, recovery: recoveryScenario.contentHash, engineVersion: outcomes.original.engineVersion });
  const id = operationId(accountId, projectKey, snapshot.id, 'comparison', requestId);
  return withRecordHash({ id, snapshotId: snapshot.id, projectKey, originalScenarioId: originalScenario.id, recoveryScenarioId: recoveryScenario.id, original: structuredClone(outcomes.original), recovery: structuredClone(outcomes.recovery), comparison: structuredClone(outcomes.comparison), inputHash, createdAt: new Date().toISOString(), expiresAt: snapshot.expiresAt!, schemaVersion: 1 as const, status: 'complete' as const });
}
export const persistRun = (store: SnapshotStore, accountId: string, projectKey: string, snapshot: Snapshot, record: PersistedRun) => saveChild(store, accountId, projectKey, snapshot.id, 'runs', record);
export const persistComparison = (store: SnapshotStore, accountId: string, projectKey: string, snapshot: Snapshot, record: PersistedComparison) => saveChild(store, accountId, projectKey, snapshot.id, 'comparisons', record);

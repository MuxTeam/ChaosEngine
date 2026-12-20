import { randomUUID } from 'node:crypto';
import { DomainError } from '../domain/validation.ts';
import type { SnapshotStore } from '../storage/snapshot.ts';

export const RESOURCE_ALLOWANCES = {
  functionGbSeconds: 200_000,
  kvsReadGb: 0.1,
  kvsWriteGb: 0.1,
  logWriteGb: 1,
} as const;

const STOP_FRACTION = 0.8;
const MAX_MONITOR_AGE_MS = 26 * 60 * 60 * 1000;
const LOCK_TTL_SECONDS = 30;
const LEDGER_TTL_SECONDS = 40 * 24 * 60 * 60;
const OPERATION_UPPER_BOUND = {
  functionGbSeconds: 13,
  // Includes up to 2 MB resolver history/snapshot work and the small budget-ledger transaction.
  kvsReadGb: 0.00225,
  kvsWriteGb: 0.00225,
  logWriteGb: 0.000005,
} satisfies ResourceTotals;
const SMOKE_AUTHORIZATION = 'owner-approved-phase5b-initial-page-2-call';
const SMOKE_CALL_ORDER = ['getContext', 'listSnapshots'] as const;
const SMOKE_LOCK_KEY = 'resource-budget:v1:smoke-lock';
const SMOKE_LEDGER_KEY = 'resource-budget:v1:smoke-ledger';
const SMOKE_LOCK_TTL_SECONDS = 30;

type SmokeCallName = typeof SMOKE_CALL_ORDER[number];
type SmokeLedger = { schemaVersion: 1; callsReserved: number; reserved: ResourceTotals; completed: boolean };

export type ResourceTotals = {
  functionGbSeconds: number;
  kvsReadGb: number;
  kvsWriteGb: number;
  logWriteGb: number;
};

type UsageMonitorFields = {
  observedAt: string;
  /** Latest timestamp the Developer Console metrics include; distinct from the viewing time. */
  dataThrough: string;
  period: string;
  allAppsReviewed: true;
  currentChargesUsd: 0;
  forecastChargesUsd: 0;
  paidSubscriptions: 0;
  paymentMethodAdded: false;
  currentAppUsage: ResourceTotals;
};

/** The owner supplies the configuration. API-derived figures must retain their evidence/provenance. */
export type UsageMonitorSnapshot = UsageMonitorFields & (
  | { schemaVersion: 1; source: 'owner-reported-developer-console' }
  | { schemaVersion: 2; source: 'atlassian-app-resource-usage-api'; evidence: AppResourceUsageEvidence }
);

/** Evidence returned by a usage provider. A reported number and a no-record response are distinct. */
export type UsageEvidenceValue =
  | { kind: 'measured'; value: number }
  | { kind: 'derived-upper-bound'; value: number; basis: string }
  | { kind: 'no-records' };

export type AppResourceUsageEvidence = {
  source: 'atlassian-app-resource-usage-api';
  observedAt: string;
  queryStart: string;
  queryEnd: string;
  period: string;
  values: Record<keyof ResourceTotals, UsageEvidenceValue>;
  /** The API response currently has no completeness watermark. Only separately verified cutoffs qualify. */
  coverage:
    | { kind: 'verified-data-through'; dataThrough: string; verification: string }
    | { kind: 'derived-lower-bound'; dataThroughLowerBound: string; basis: string }
    | { kind: 'unknown' };
};

export type UsageEvidenceAssessment =
  | { status: 'resource-evidence-complete'; measured: Partial<ResourceTotals>; derivedUpperBounds: Partial<ResourceTotals>; dataThrough: string }
  | { status: 'blocked'; reasons: string[]; measured: Partial<ResourceTotals>; derivedUpperBounds: Partial<ResourceTotals> };

type UsageLedger = {
  schemaVersion: 1;
  period: string;
  baseline: ResourceTotals;
  reserved: ResourceTotals;
};

const ZERO = (): ResourceTotals => ({ functionGbSeconds: 0, kvsReadGb: 0, kvsWriteGb: 0, logWriteGb: 0 });
const resourceKeys = Object.keys(RESOURCE_ALLOWANCES) as (keyof ResourceTotals)[];
// Static categories only: never expose the monitor JSON, counters, tokens or KVS error details.
const budgetBlocked = (reason = 'SMOKE_RESERVATION_BLOCKED') =>
  new DomainError('RESOURCE_BUDGET_BLOCKED', `Resource budget unavailable (${reason}); pause and verify current usage`);

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function validTotals(value: unknown): value is ResourceTotals {
  return isObject(value) && resourceKeys.every(key => Number.isFinite(value[key]) && (value[key] as number) >= 0);
}

function parseUtcTimestamp(value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined;
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,3}))?Z$/.exec(value);
  if (!match) return undefined;
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return undefined;
  const canonical = `${match[1]}.${(match[2] ?? '').padEnd(3, '0')}Z`;
  return new Date(timestamp).toISOString() === canonical ? timestamp : undefined;
}

/**
 * Assess API evidence without promoting derived bounds or empty result arrays to measurements.
 * Only a separately verified completeness cutoff can satisfy freshness. Atlassian's API response
 * does not currently provide one; its query end is a requested range, not a completeness claim.
 */
export function assessAppResourceUsageEvidence(evidence: unknown, now = Date.now()): UsageEvidenceAssessment {
  const measured: Partial<ResourceTotals> = {};
  const derivedUpperBounds: Partial<ResourceTotals> = {};
  const reasons: string[] = [];
  if (!isObject(evidence)) return { status: 'blocked', reasons: ['evidence-missing'], measured, derivedUpperBounds };
  const observedAt = parseUtcTimestamp(evidence.observedAt);
  const queryStart = parseUtcTimestamp(evidence.queryStart);
  const queryEnd = parseUtcTimestamp(evidence.queryEnd);
  const period = new Date(now).toISOString().slice(0, 7);
  const monthStart = Date.parse(`${period}-01T00:00:00.000Z`);
  if (evidence.source !== 'atlassian-app-resource-usage-api' || observedAt === undefined || observedAt > now ||
      queryStart === undefined || queryEnd === undefined || queryEnd > observedAt || queryStart > queryEnd ||
      queryStart !== monthStart ||
      evidence.period !== period) reasons.push('invalid-or-out-of-period-scope');
  if (observedAt !== undefined && now - observedAt > MAX_MONITOR_AGE_MS) reasons.push('evidence-observation-stale');
  if (!isObject(evidence.values)) reasons.push('resource-values-missing');
  else for (const key of resourceKeys) {
    const value = evidence.values[key];
    if (!isObject(value)) { reasons.push(`resource-${key}-missing`); continue; }
    if (value.kind === 'measured' && typeof value.value === 'number' && Number.isFinite(value.value) && value.value >= 0) measured[key] = value.value;
    else if (value.kind === 'derived-upper-bound' && typeof value.value === 'number' && Number.isFinite(value.value) && value.value >= 0 &&
        typeof value.basis === 'string' && value.basis.trim().length > 0) derivedUpperBounds[key] = value.value;
    else if (value.kind === 'no-records') reasons.push(`resource-${key}-unquantified`);
    else reasons.push(`resource-${key}-invalid`);
  }
  let dataThrough: string | undefined;
  const coverage = evidence.coverage;
  if (!isObject(coverage)) reasons.push('freshness-completeness-unknown');
  else if (coverage.kind === 'verified-data-through') {
    const through = parseUtcTimestamp(coverage.dataThrough);
    if (through === undefined || observedAt === undefined || through > observedAt || queryStart === undefined || queryEnd === undefined ||
        through < queryStart || through > queryEnd || now - through > MAX_MONITOR_AGE_MS ||
        typeof coverage.verification !== 'string' || !coverage.verification.trim()) reasons.push('verified-freshness-cutoff-unavailable');
    else dataThrough = coverage.dataThrough as string;
  } else if (coverage.kind === 'derived-lower-bound') {
    // A lower bound is retained as derived evidence, but cannot prove that the provider has caught up.
    reasons.push('derived-freshness-bound-does-not-prove-completeness');
  } else reasons.push('freshness-completeness-unknown');
  if (isObject(coverage) && coverage.kind === 'verified-data-through' && observedAt !== undefined && dataThrough !== undefined &&
      now - observedAt <= MAX_MONITOR_AGE_MS && reasons.length === 0) {
    return { status: 'resource-evidence-complete', measured, derivedUpperBounds, dataThrough };
  }
  return { status: 'blocked', reasons, measured, derivedUpperBounds };
}

export function parseUsageMonitor(raw: string | undefined, now = Date.now()): UsageMonitorSnapshot {
  if (!raw) throw budgetBlocked('MONITOR_MISSING');
  if (raw.length > 2_000) throw budgetBlocked('MONITOR_INVALID');
  let input: unknown;
  try { input = JSON.parse(raw); } catch { throw budgetBlocked('MONITOR_INVALID'); }
  if (!isObject(input) ||
      !((input.schemaVersion === 1 && input.source === 'owner-reported-developer-console') ||
        (input.schemaVersion === 2 && input.source === 'atlassian-app-resource-usage-api')) ||
      input.allAppsReviewed !== true || input.currentChargesUsd !== 0 || input.forecastChargesUsd !== 0 ||
      input.paidSubscriptions !== 0 || input.paymentMethodAdded !== false || !validTotals(input.currentAppUsage) ||
      typeof input.period !== 'string' || !/^\d{4}-\d{2}$/.test(input.period) ||
      typeof input.observedAt !== 'string' ||
      typeof input.dataThrough !== 'string') throw budgetBlocked('MONITOR_INVALID');
  const period = new Date(now).toISOString().slice(0, 7);
  if (input.period !== period) throw budgetBlocked('MONITOR_PERIOD_MISMATCH');
  const monthStart = Date.parse(`${period}-01T00:00:00.000Z`);
  const observedAt = parseUtcTimestamp(input.observedAt);
  const dataThrough = parseUtcTimestamp(input.dataThrough);
  if (observedAt === undefined || dataThrough === undefined || observedAt > now || dataThrough > observedAt) {
    throw budgetBlocked('MONITOR_TIMESTAMP_INVALID');
  }
  if (dataThrough < monthStart) throw budgetBlocked('MONITOR_PERIOD_MISMATCH');
  if (now - observedAt > MAX_MONITOR_AGE_MS || now - dataThrough > MAX_MONITOR_AGE_MS) throw budgetBlocked('MONITOR_STALE');
  if (input.schemaVersion === 2) {
    const evidence = input.evidence;
    const assessment = assessAppResourceUsageEvidence(evidence, now);
    if (assessment.status !== 'resource-evidence-complete' || !isObject(evidence) ||
        evidence.period !== input.period || parseUtcTimestamp(evidence.observedAt) !== observedAt ||
        parseUtcTimestamp(assessment.dataThrough) !== dataThrough) throw budgetBlocked('API_EVIDENCE_INCOMPLETE');
    // A derived bound may be larger than a measurement, but neither may be understated.
    const claimedUsage = input.currentAppUsage;
    if (resourceKeys.some(key => claimedUsage[key] < (assessment.measured[key] ?? assessment.derivedUpperBounds[key] ?? Infinity))) {
      throw budgetBlocked('API_EVIDENCE_UNDERSTATED');
    }
  }
  return input as unknown as UsageMonitorSnapshot;
}

function add(left: ResourceTotals, right: ResourceTotals): ResourceTotals {
  return Object.fromEntries(resourceKeys.map(key => [key, left[key] + right[key]])) as ResourceTotals;
}

function max(left: ResourceTotals, right: ResourceTotals): ResourceTotals {
  return Object.fromEntries(resourceKeys.map(key => [key, Math.max(left[key], right[key])])) as ResourceTotals;
}

export function withinStopCeilings(used: ResourceTotals, projected: ResourceTotals): boolean {
  // Integer scaling avoids IEEE-754 rounding accidentally allowing a value at 80%.
  const precision = 1_000_000_000_000;
  return resourceKeys.every(key =>
    Math.ceil((used[key] + projected[key]) * precision) < Math.floor(RESOURCE_ALLOWANCES[key] * STOP_FRACTION * precision),
  );
}

function validLedger(value: unknown): value is UsageLedger {
  return isObject(value) && value.schemaVersion === 1 && typeof value.period === 'string' && /^\d{4}-\d{2}$/.test(value.period) &&
    validTotals(value.baseline) && validTotals(value.reserved);
}

/** Reserve a conservative per-resolver upper bound before any Jira or app-storage work. */
export async function reserveResolverUsage(
  store: SnapshotStore,
  monitor: UsageMonitorSnapshot,
  now = Date.now(),
): Promise<void> {
  // Recheck freshness at the boundary even when a caller supplies a previously parsed object.
  parseUsageMonitor(JSON.stringify(monitor), now);
  const month = monitor.period;
  // One expiring ledger avoids accumulating one KVS key per month. KVS is scoped to this installation.
  const lockKey = 'resource-budget:v1:lock';
  const ledgerKey = 'resource-budget:v1:ledger';
  const token = randomUUID();
  const leaseUntil = now + LOCK_TTL_SECONDS * 1000;
  let acquired = false;
  let failureStage = 'LEASE_ACQUISITION_FAILED';
  try {
    acquired = await store.acquireLease(lockKey, token, leaseUntil, LOCK_TTL_SECONDS);
    if (!acquired) throw budgetBlocked('LEASE_UNAVAILABLE');
    failureStage = 'LEDGER_READ_FAILED';
    const existing = await store.get<unknown>(ledgerKey);
    let ledger: UsageLedger;
    if (existing === undefined) ledger = { schemaVersion: 1, period: month, baseline: monitor.currentAppUsage, reserved: ZERO() };
    else {
      if (!validLedger(existing) || existing.period > month) throw budgetBlocked('LEDGER_INVALID');
      if (existing.period < month) ledger = { schemaVersion: 1, period: month, baseline: monitor.currentAppUsage, reserved: ZERO() };
      else {
        ledger = { ...existing, baseline: max(existing.baseline, monitor.currentAppUsage) };
      }
    }
    const projected = add(ledger.reserved, OPERATION_UPPER_BOUND);
    if (!withinStopCeilings(ledger.baseline, projected)) throw budgetBlocked('STOP_CEILING_REACHED');
    failureStage = 'LEDGER_RESERVATION_FAILED';
    await store.transact([{ kind: 'set', key: ledgerKey, value: { ...ledger, reserved: projected }, ttlSeconds: LEDGER_TTL_SECONDS }], { key: lockKey, token });
  } catch (error) {
    if (error instanceof DomainError && error.code === 'RESOURCE_BUDGET_BLOCKED') throw error;
    throw budgetBlocked(failureStage);
  } finally {
    if (acquired) {
      try { await store.releaseLease(lockKey, token); }
      catch { /* Lease expiry permits recovery after an interrupted invocation. */ }
    }
  }
}

/** Reserve one of two ordered operations under the explicit owner-approved, unmeasured smoke budget. */
export async function reservePhase5BSmokeUsage(
  store: SnapshotStore,
  resolverName: string,
  authorization: string | undefined,
): Promise<void> {
  if (authorization !== SMOKE_AUTHORIZATION || !SMOKE_CALL_ORDER.includes(resolverName as SmokeCallName)) throw budgetBlocked();
  const callName = resolverName as SmokeCallName;
  const token = randomUUID();
  const leaseUntil = Date.now() + SMOKE_LOCK_TTL_SECONDS * 1000;
  let acquired = false;
  try {
    acquired = await store.acquireLease(SMOKE_LOCK_KEY, token, leaseUntil, SMOKE_LOCK_TTL_SECONDS);
    if (!acquired) throw budgetBlocked();
    const existing = await store.get<unknown>(SMOKE_LEDGER_KEY);
    let ledger: SmokeLedger;
    if (existing === undefined) ledger = { schemaVersion: 1, callsReserved: 0, reserved: ZERO(), completed: false };
    else if (isObject(existing) && existing.schemaVersion === 1 && Number.isInteger(existing.callsReserved) &&
      (existing.callsReserved as number) >= 0 && (existing.callsReserved as number) <= SMOKE_CALL_ORDER.length &&
      validTotals(existing.reserved) && typeof existing.completed === 'boolean') ledger = existing as unknown as SmokeLedger;
    else throw budgetBlocked();

    if (ledger.completed || SMOKE_CALL_ORDER[ledger.callsReserved] !== callName) throw budgetBlocked();
    const projected = add(ledger.reserved, OPERATION_UPPER_BOUND);
    // The approved zero-counter baseline is an owner-reported assumption, not observed usage.
    if (!withinStopCeilings(ZERO(), projected) || resourceKeys.some(key => projected[key] >= RESOURCE_ALLOWANCES[key] * 0.1)) throw budgetBlocked();
    const callsReserved = ledger.callsReserved + 1;
    // No TTL: a retry, later invocation, or month rollover cannot replay the one-time authorization.
    await store.transact([{ kind: 'set', key: SMOKE_LEDGER_KEY, value: {
      schemaVersion: 1, callsReserved, reserved: projected, completed: callsReserved === SMOKE_CALL_ORDER.length,
    } }]);
  } catch (error) {
    if (error instanceof DomainError && error.code === 'RESOURCE_BUDGET_BLOCKED') throw error;
    throw budgetBlocked();
  } finally {
    if (acquired) {
      try { await store.releaseLease(SMOKE_LOCK_KEY, token); }
      catch { /* Lease expiry permits recovery after an interrupted invocation. */ }
    }
  }
}

export const resolverUsageUpperBound = OPERATION_UPPER_BOUND;
export const phase5BSmokeAuthorization = SMOKE_AUTHORIZATION;

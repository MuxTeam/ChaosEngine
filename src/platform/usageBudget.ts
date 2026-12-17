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

export type ResourceTotals = {
  functionGbSeconds: number;
  kvsReadGb: number;
  kvsWriteGb: number;
  logWriteGb: number;
};

export type UsageMonitorSnapshot = {
  schemaVersion: 1;
  source: 'owner-reported-developer-console';
  observedAt: string;
  period: string;
  allAppsReviewed: true;
  currentChargesUsd: 0;
  forecastChargesUsd: 0;
  paidSubscriptions: 0;
  paymentMethodAdded: false;
  currentAppUsage: ResourceTotals;
};

type UsageLedger = {
  schemaVersion: 1;
  period: string;
  baseline: ResourceTotals;
  reserved: ResourceTotals;
};

const ZERO = (): ResourceTotals => ({ functionGbSeconds: 0, kvsReadGb: 0, kvsWriteGb: 0, logWriteGb: 0 });
const resourceKeys = Object.keys(RESOURCE_ALLOWANCES) as (keyof ResourceTotals)[];
const budgetBlocked = () => new DomainError('RESOURCE_BUDGET_BLOCKED', 'Resource budget unavailable; pause and verify current usage');

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function validTotals(value: unknown): value is ResourceTotals {
  return isObject(value) && resourceKeys.every(key => Number.isFinite(value[key]) && (value[key] as number) >= 0);
}

export function parseUsageMonitor(raw: string | undefined, now = Date.now()): UsageMonitorSnapshot {
  if (!raw || raw.length > 2_000) throw budgetBlocked();
  let input: unknown;
  try { input = JSON.parse(raw); } catch { throw budgetBlocked(); }
  if (!isObject(input) || input.schemaVersion !== 1 || input.source !== 'owner-reported-developer-console' ||
      input.allAppsReviewed !== true || input.currentChargesUsd !== 0 || input.forecastChargesUsd !== 0 ||
      input.paidSubscriptions !== 0 || input.paymentMethodAdded !== false || !validTotals(input.currentAppUsage) ||
      typeof input.period !== 'string' || !/^\d{4}-\d{2}$/.test(input.period) ||
      input.period !== new Date(now).toISOString().slice(0, 7) || typeof input.observedAt !== 'string') throw budgetBlocked();
  const observedAt = Date.parse(input.observedAt);
  if (!Number.isFinite(observedAt) || observedAt > now || now - observedAt > MAX_MONITOR_AGE_MS) throw budgetBlocked();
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
  let acquired = false;
  try {
    acquired = await store.setIfAbsent(lockKey, { token }, LOCK_TTL_SECONDS);
    if (!acquired) throw budgetBlocked();
    const existing = await store.get<unknown>(ledgerKey);
    let ledger: UsageLedger;
    if (existing === undefined) ledger = { schemaVersion: 1, period: month, baseline: monitor.currentAppUsage, reserved: ZERO() };
    else {
      if (!validLedger(existing) || existing.period > month) throw budgetBlocked();
      if (existing.period < month) ledger = { schemaVersion: 1, period: month, baseline: monitor.currentAppUsage, reserved: ZERO() };
      else {
        ledger = { ...existing, baseline: max(existing.baseline, monitor.currentAppUsage) };
      }
    }
    const projected = add(ledger.reserved, OPERATION_UPPER_BOUND);
    if (!withinStopCeilings(ledger.baseline, projected)) throw budgetBlocked();
    await store.transact([{ kind: 'set', key: ledgerKey, value: { ...ledger, reserved: projected }, ttlSeconds: LEDGER_TTL_SECONDS }]);
  } catch (error) {
    if (error instanceof DomainError && error.code === 'RESOURCE_BUDGET_BLOCKED') throw error;
    throw budgetBlocked();
  } finally {
    if (acquired) {
      try {
        const lock = await store.get<{ token?: string }>(lockKey);
        if (lock?.token === token) await store.transact([{ kind: 'delete', key: lockKey }]);
      } catch { /* The short lock TTL releases the budget gate after interruption. */ }
    }
  }
}

export const resolverUsageUpperBound = OPERATION_UPPER_BOUND;

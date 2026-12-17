import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseUsageMonitor, reserveResolverUsage, resolverUsageUpperBound, withinStopCeilings } from '../src/platform/usageBudget.ts';
import type { SnapshotStore, StorageOperation } from '../src/storage/snapshot.ts';

const now = Date.parse('2026-12-17T10:00:00.000Z');
const totals = { functionGbSeconds: 0, kvsReadGb: 0, kvsWriteGb: 0, logWriteGb: 0 };
function monitor(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    schemaVersion: 1,
    source: 'owner-reported-developer-console',
    observedAt: new Date(now).toISOString(),
    period: '2026-12',
    allAppsReviewed: true,
    currentChargesUsd: 0,
    forecastChargesUsd: 0,
    paidSubscriptions: 0,
    paymentMethodAdded: false,
    currentAppUsage: totals,
    ...overrides,
  });
}
function memoryStore(seed = new Map<string, unknown>()): SnapshotStore {
  return {
    get: async <T>(key: string) => seed.get(key) as T | undefined,
    setIfAbsent: async (key, value) => {
      if (seed.has(key)) return false;
      seed.set(key, value);
      return true;
    },
    transact: async (operations: StorageOperation[]) => {
      for (const operation of operations) {
        if (operation.kind === 'delete') seed.delete(operation.key);
        else seed.set(operation.key, operation.value);
      }
    },
  };
}

test('missing, malformed, stale, incomplete or nonzero-cost monitoring fails closed', () => {
  assert.throws(() => parseUsageMonitor(undefined, now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.throws(() => parseUsageMonitor('{', now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.throws(() => parseUsageMonitor(monitor({ observedAt: '2026-12-15T00:00:00Z' }), now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.throws(() => parseUsageMonitor(monitor({ allAppsReviewed: false }), now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.throws(() => parseUsageMonitor(monitor({ forecastChargesUsd: 0.01 }), now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.throws(() => parseUsageMonitor(monitor({ paymentMethodAdded: true }), now), { code: 'RESOURCE_BUDGET_BLOCKED' });
});

test('the hard stop denies projections at or above 80 percent and permits strictly below', () => {
  const one = { ...totals, functionGbSeconds: 1 };
  assert.equal(withinStopCeilings({ ...totals, functionGbSeconds: 159_999 }, one), false);
  assert.equal(withinStopCeilings({ ...totals, functionGbSeconds: 159_998 }, one), true);
  assert.equal(withinStopCeilings({ ...totals, kvsReadGb: 0.0799 }, { ...totals, kvsReadGb: 0.0001 }), false);
  assert.equal(withinStopCeilings({ ...totals, kvsWriteGb: 0.0798 }, { ...totals, kvsWriteGb: 0.0001 }), true);
  assert.equal(withinStopCeilings({ ...totals, logWriteGb: 0.7999 }, { ...totals, logWriteGb: 0.0001 }), false);
});

test('each accepted resolver operation reserves a conservative multi-resource bound', async () => {
  const data = new Map<string, unknown>();
  const store = memoryStore(data);
  const parsed = parseUsageMonitor(monitor(), now);
  await reserveResolverUsage(store, parsed, now);
  const ledger = data.get('resource-budget:v1:ledger') as { reserved: typeof totals };
  assert.deepEqual(ledger.reserved, resolverUsageUpperBound);
  await reserveResolverUsage(store, parsed, now);
  const next = data.get('resource-budget:v1:ledger') as { reserved: typeof totals };
  assert.deepEqual(next.reserved, Object.fromEntries(Object.keys(totals).map(key => [key, 2 * resolverUsageUpperBound[key as keyof typeof totals]])));
  assert.equal(data.has('resource-budget:v1:lock'), false);
});

test('repeated operations stop before the first resource allowance reaches 80 percent', async () => {
  const data = new Map<string, unknown>();
  const store = memoryStore(data);
  const parsed = parseUsageMonitor(monitor(), now);
  for (let i = 0; i < 35; i++) await reserveResolverUsage(store, parsed, now);
  await assert.rejects(reserveResolverUsage(store, parsed, now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  const ledger = data.get('resource-budget:v1:ledger') as { reserved: typeof totals };
  assert.ok(Math.abs(ledger.reserved.kvsReadGb - 35 * resolverUsageUpperBound.kvsReadGb) < 1e-12);
});

test('a new month resets the fixed-size ledger instead of retaining monthly keys', async () => {
  const data = new Map<string, unknown>();
  const store = memoryStore(data);
  const parsed = parseUsageMonitor(monitor(), now);
  await reserveResolverUsage(store, parsed, now);
  const nextMonthNow = Date.parse('2027-01-02T10:00:00.000Z');
  const nextMonth = JSON.stringify({
    schemaVersion: 1, source: 'owner-reported-developer-console', observedAt: new Date(nextMonthNow).toISOString(),
    period: '2027-01', allAppsReviewed: true, currentChargesUsd: 0, forecastChargesUsd: 0,
    paidSubscriptions: 0, paymentMethodAdded: false, currentAppUsage: totals,
  });
  await reserveResolverUsage(store, parseUsageMonitor(nextMonth, nextMonthNow), nextMonthNow);
  assert.deepEqual([...data.keys()].filter(key => key.startsWith('resource-budget:')), [
    'resource-budget:v1:ledger',
  ]);
  assert.deepEqual((data.get('resource-budget:v1:ledger') as { reserved: typeof totals }).reserved, resolverUsageUpperBound);
});

test('budget ledger preserves the higher observed baseline and rejects malformed state', async () => {
  const data = new Map<string, unknown>();
  const store = memoryStore(data);
  const parsed = parseUsageMonitor(monitor(), now);
  await reserveResolverUsage(store, parsed, now);
  const increased = parseUsageMonitor(monitor({ currentAppUsage: { ...totals, functionGbSeconds: 159_990 } }), now);
  await assert.rejects(reserveResolverUsage(store, increased, now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  data.set('resource-budget:v1:ledger', { invalid: true });
  await assert.rejects(reserveResolverUsage(store, parsed, now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  data.set('resource-budget:v1:ledger', { schemaVersion: 1, period: '2026-11' });
  await assert.rejects(reserveResolverUsage(store, parsed, now), { code: 'RESOURCE_BUDGET_BLOCKED' });
});

test('the budget lock rejects concurrent reservations instead of racing the ledger', async () => {
  const data = new Map<string, unknown>();
  const store = memoryStore(data);
  const parsed = parseUsageMonitor(monitor(), now);
  data.set('resource-budget:v1:lock', { token: 'held' });
  await assert.rejects(reserveResolverUsage(store, parsed, now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.equal(data.has('resource-budget:v1:ledger'), false);
});

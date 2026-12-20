import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { assessAppResourceUsageEvidence, parseUsageMonitor, phase5BSmokeAuthorization, reservePhase5BSmokeUsage, reserveResolverUsage, resolverUsageUpperBound, withinStopCeilings } from '../src/platform/usageBudget.ts';
import type { SnapshotStore, StorageOperation } from '../src/storage/snapshot.ts';

const now = Date.parse('2026-12-17T10:00:00.000Z');
const totals = { functionGbSeconds: 0, kvsReadGb: 0, kvsWriteGb: 0, logWriteGb: 0 };
function monitor(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    schemaVersion: 1,
    source: 'owner-reported-developer-console',
    observedAt: new Date(now).toISOString(),
    dataThrough: new Date(now).toISOString(),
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
function memoryStore(seed = new Map<string, unknown>(), afterGet?: (key: string) => void): SnapshotStore {
  return {
    get: async <T>(key: string) => { const value = seed.get(key) as T | undefined; afterGet?.(key); return value; },
    acquireLease: async (key, token, leaseUntil) => {
      if (seed.has(key)) return false;
      seed.set(key, { token, leaseUntil });
      return true;
    },
    releaseLease: async (key, token) => {
      if ((seed.get(key) as { token?: string } | undefined)?.token === token) seed.delete(key);
    },
    transact: async (operations: StorageOperation[], leaseCondition) => {
      if (leaseCondition && (seed.get(leaseCondition.key) as { token?: string } | undefined)?.token !== leaseCondition.token) {
        throw new Error('lease condition no longer matches');
      }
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
  assert.throws(() => parseUsageMonitor(monitor({ dataThrough: undefined }), now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.throws(() => parseUsageMonitor(monitor({ dataThrough: '2026-12-16T06:00:00Z' }), now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.throws(() => parseUsageMonitor(monitor({ dataThrough: '2026-12-17T10:00:01Z' }), now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.throws(() => parseUsageMonitor(monitor({ dataThrough: '2026-12-17T10:00:00' }), now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.throws(() => parseUsageMonitor(monitor({ dataThrough: '2026-02-30T10:00:00Z' }), now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.throws(() => parseUsageMonitor(monitor({ allAppsReviewed: false }), now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.throws(() => parseUsageMonitor(monitor({ forecastChargesUsd: 0.01 }), now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.throws(() => parseUsageMonitor(monitor({ paymentMethodAdded: true }), now), { code: 'RESOURCE_BUDGET_BLOCKED' });
});

test('API usage evidence keeps measurements, derived bounds and no-records distinct', () => {
  const evidence = {
    source: 'atlassian-app-resource-usage-api',
    observedAt: new Date(now).toISOString(),
    queryStart: '2026-12-01T00:00:00.000Z',
    queryEnd: new Date(now).toISOString(),
    period: '2026-12',
    values: {
      functionGbSeconds: { kind: 'measured', value: 4.5325 },
      kvsReadGb: { kind: 'no-records' },
      kvsWriteGb: { kind: 'no-records' },
      logWriteGb: { kind: 'measured', value: 0.000005 },
    },
    coverage: { kind: 'unknown' },
  } as const;
  const assessment = assessAppResourceUsageEvidence(evidence, now);
  assert.equal(assessment.status, 'blocked');
  if (assessment.status === 'blocked') {
    assert.ok(assessment.reasons.includes('freshness-completeness-unknown'));
    assert.ok(assessment.reasons.includes('resource-kvsReadGb-unquantified'));
    assert.ok(assessment.reasons.includes('resource-kvsWriteGb-unquantified'));
    assert.deepEqual(assessment.measured, { functionGbSeconds: 4.5325, logWriteGb: 0.000005 });
  }
});

test('only a fresh verified cutoff can satisfy API evidence freshness; derived bounds remain labeled', () => {
  const evidence = {
    source: 'atlassian-app-resource-usage-api',
    observedAt: new Date(now).toISOString(),
    queryStart: '2026-12-01T00:00:00.000Z',
    queryEnd: new Date(now).toISOString(),
    period: '2026-12',
    values: {
      functionGbSeconds: { kind: 'measured', value: 4.5325 },
      kvsReadGb: { kind: 'derived-upper-bound', value: 0.001, basis: 'synthetic test bound' },
      kvsWriteGb: { kind: 'measured', value: 0 },
      logWriteGb: { kind: 'measured', value: 0.000005 },
    },
    coverage: { kind: 'verified-data-through', dataThrough: new Date(now).toISOString(), verification: 'synthetic test evidence' },
  } as const;
  const accepted = assessAppResourceUsageEvidence(evidence, now);
  assert.equal(accepted.status, 'resource-evidence-complete');
  if (accepted.status === 'resource-evidence-complete') {
    assert.equal(accepted.measured.functionGbSeconds, 4.5325);
    assert.equal(accepted.derivedUpperBounds.kvsReadGb, 0.001);
    assert.equal('kvsReadGb' in accepted.measured, false);
  }

  const derivedFreshness = assessAppResourceUsageEvidence({
    ...evidence,
    coverage: { kind: 'derived-lower-bound', dataThroughLowerBound: new Date(now).toISOString(), basis: 'synthetic test bound' },
  }, now);
  assert.equal(derivedFreshness.status, 'blocked');
  if (derivedFreshness.status === 'blocked') assert.ok(derivedFreshness.reasons.includes('derived-freshness-bound-does-not-prove-completeness'));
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
    schemaVersion: 1, source: 'owner-reported-developer-console', observedAt: new Date(nextMonthNow).toISOString(), dataThrough: new Date(nextMonthNow).toISOString(),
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

test('a stale lease owner cannot overwrite a successor budget reservation', async () => {
  const data = new Map<string, unknown>();
  let successorInstalled = false;
  const store = memoryStore(data, key => {
    if (key === 'resource-budget:v1:ledger' && !successorInstalled) {
      successorInstalled = true;
      data.set('resource-budget:v1:lock', { token: 'successor-owner' });
    }
  });
  await assert.rejects(reserveResolverUsage(store, parseUsageMonitor(monitor(), now), now), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.equal(data.has('resource-budget:v1:ledger'), false);
  assert.deepEqual(data.get('resource-budget:v1:lock'), { token: 'successor-owner' });
});

test('owner-approved smoke authorization reserves only getContext then listSnapshots once', async () => {
  const data = new Map<string, unknown>();
  const store = memoryStore(data);
  await reservePhase5BSmokeUsage(store, 'getContext', phase5BSmokeAuthorization);
  const first = data.get('resource-budget:v1:smoke-ledger') as { callsReserved: number; completed: boolean; reserved: typeof totals };
  assert.equal(first.callsReserved, 1);
  assert.equal(first.completed, false);
  assert.deepEqual(first.reserved, resolverUsageUpperBound);
  await reservePhase5BSmokeUsage(store, 'listSnapshots', phase5BSmokeAuthorization);
  const complete = data.get('resource-budget:v1:smoke-ledger') as { callsReserved: number; completed: boolean; reserved: typeof totals };
  assert.equal(complete.callsReserved, 2);
  assert.equal(complete.completed, true);
  assert.deepEqual(complete.reserved, Object.fromEntries(Object.keys(totals).map(key => [key, 2 * resolverUsageUpperBound[key as keyof typeof totals]])));
  await assert.rejects(reservePhase5BSmokeUsage(store, 'getContext', phase5BSmokeAuthorization), { code: 'RESOURCE_BUDGET_BLOCKED' });
  await assert.rejects(reservePhase5BSmokeUsage(store, 'listSnapshots', phase5BSmokeAuthorization), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.equal(data.has('resource-budget:v1:smoke-lock'), false);
});

test('smoke authorization rejects missing approval, wrong order, and every other resolver', async () => {
  const store = memoryStore();
  await assert.rejects(reservePhase5BSmokeUsage(store, 'getContext', undefined), { code: 'RESOURCE_BUDGET_BLOCKED' });
  await assert.rejects(reservePhase5BSmokeUsage(store, 'importProject', phase5BSmokeAuthorization), { code: 'RESOURCE_BUDGET_BLOCKED' });
  await assert.rejects(reservePhase5BSmokeUsage(store, 'listSnapshots', phase5BSmokeAuthorization), { code: 'RESOURCE_BUDGET_BLOCKED' });
  await reservePhase5BSmokeUsage(store, 'getContext', phase5BSmokeAuthorization);
  await assert.rejects(reservePhase5BSmokeUsage(store, 'getContext', phase5BSmokeAuthorization), { code: 'RESOURCE_BUDGET_BLOCKED' });
});

test('smoke authorization fails closed on malformed ledger or contended lock', async () => {
  const corrupt = new Map<string, unknown>([['resource-budget:v1:smoke-ledger', { callsReserved: 0 }]]);
  await assert.rejects(reservePhase5BSmokeUsage(memoryStore(corrupt), 'getContext', phase5BSmokeAuthorization), { code: 'RESOURCE_BUDGET_BLOCKED' });
  const contended = new Map<string, unknown>([['resource-budget:v1:smoke-lock', { token: 'held' }]]);
  await assert.rejects(reservePhase5BSmokeUsage(memoryStore(contended), 'getContext', phase5BSmokeAuthorization), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.equal(contended.has('resource-budget:v1:smoke-ledger'), false);
});

test('usage evidence covers the full billing month and the verified cutoff stays inside the query', () => {
  const evidence = {
    source: 'atlassian-app-resource-usage-api',
    observedAt: new Date(now).toISOString(),
    queryStart: '2026-12-01T00:00:00Z',
    queryEnd: '2026-12-17T09:00:00Z',
    period: '2026-12',
    values: Object.fromEntries(Object.keys(totals).map(key => [key, { kind: 'measured', value: 0 }])),
    coverage: { kind: 'verified-data-through', dataThrough: '2026-12-17T09:00:00Z', verification: 'synthetic test evidence' },
  };
  assert.equal(assessAppResourceUsageEvidence(evidence, now).status, 'resource-evidence-complete');
  for (const invalid of [
    { ...evidence, queryStart: '2026-12-16T00:00:00Z' },
    { ...evidence, coverage: { ...evidence.coverage, dataThrough: '2026-12-17T09:00:01Z' } },
    { ...evidence, coverage: { ...evidence.coverage, dataThrough: '2026-11-30T23:59:59Z' } },
  ]) {
    const assessment = assessAppResourceUsageEvidence(invalid, now);
    assert.equal(assessment.status, 'blocked');
    if (assessment.status === 'blocked') assert.ok(assessment.reasons.length > 0);
  }
});

test('a previous month cutoff cannot unlock a fresh ledger after UTC rollover', async () => {
  const january = Date.parse('2027-01-01T00:01:00Z');
  const raw = monitor({ period: '2027-01', observedAt: '2027-01-01T00:00:30Z', dataThrough: '2026-12-31T23:59:00Z' });
  assert.throws(() => parseUsageMonitor(raw, january), { code: 'RESOURCE_BUDGET_BLOCKED' });
  const data = new Map<string, unknown>();
  await assert.rejects(reserveResolverUsage(memoryStore(data), JSON.parse(raw), january), { code: 'RESOURCE_BUDGET_BLOCKED' });
  assert.equal(data.size, 0);
});

test('budget rejection categories distinguish parser, lease, ledger and reservation failures safely', async () => {
  assert.throws(() => parseUsageMonitor(undefined, now), { code: 'RESOURCE_BUDGET_BLOCKED', message: /MONITOR_MISSING/ });
  assert.throws(() => parseUsageMonitor('{secret-example', now), { code: 'RESOURCE_BUDGET_BLOCKED', message: /MONITOR_INVALID/ });
  assert.throws(() => parseUsageMonitor(monitor({ observedAt: '2026-12-15T00:00:00Z', dataThrough: '2026-12-15T00:00:00Z' }), now), { message: /MONITOR_STALE/ });
  const parsed = parseUsageMonitor(monitor(), now);
  const failedLease = { ...memoryStore(), acquireLease: async () => { throw new Error('private storage detail'); } };
  const failedRead = { ...memoryStore(), get: async () => { throw new Error('private storage detail'); } };
  const failedWrite = { ...memoryStore(), transact: async () => { throw new Error('private storage detail'); } };
  for (const [store, category] of [
    [failedLease, 'LEASE_ACQUISITION_FAILED'],
    [failedRead, 'LEDGER_READ_FAILED'],
    [failedWrite, 'LEDGER_RESERVATION_FAILED'],
  ] as const) {
    await assert.rejects(reserveResolverUsage(store, parsed, now), error => {
      assert.match(String(error), new RegExp(category));
      assert.doesNotMatch(String(error), /private storage detail/);
      return true;
    });
  }
  await assert.rejects(reserveResolverUsage(memoryStore(), parseUsageMonitor(monitor({ currentAppUsage: { ...totals, kvsReadGb: 0.079 } }), now), now), { message: /STOP_CEILING_REACHED/ });
});

test('offline monitor validator never echoes candidate JSON and checks two-call baseline headroom', () => {
  const observedAt = new Date().toISOString();
  const run = (input: string) => spawnSync(process.execPath, ['scripts/validate-usage-monitor.ts'], { input, encoding: 'utf8' });
  const candidate = { observedAt, dataThrough: observedAt, period: observedAt.slice(0, 7), privateMarker: 'do-not-echo-monitor' };
  const valid = run(monitor(candidate));
  assert.equal(valid.status, 0, valid.stderr);
  assert.match(valid.stdout, /candidate parser and two-call baseline projection only/);
  const blocked = run(monitor({ ...candidate, currentAppUsage: { ...totals, kvsReadGb: 0.077 } }));
  assert.equal(blocked.status, 1);
  assert.match(blocked.stderr, /STOP_CEILING_REACHED/);
  assert.doesNotMatch(valid.stdout + valid.stderr + blocked.stdout + blocked.stderr, /do-not-echo-monitor/);
});

test('API monitor configuration enforces evidence in the runtime parser and reservation path', async () => {
  const observedAt = new Date(now).toISOString();
  const evidence = {
    source: 'atlassian-app-resource-usage-api',
    period: '2026-12',
    observedAt,
    queryStart: '2026-12-01T00:00:00Z',
    queryEnd: observedAt,
    values: {
      functionGbSeconds: { kind: 'measured', value: 4.5325 },
      kvsReadGb: { kind: 'derived-upper-bound', value: 0.001, basis: 'synthetic test bound' },
      kvsWriteGb: { kind: 'measured', value: 0 },
      logWriteGb: { kind: 'measured', value: 0.000005 },
    },
    coverage: { kind: 'verified-data-through', dataThrough: observedAt, verification: 'synthetic test evidence' },
  } as const;
  const configuration = {
    schemaVersion: 2, source: evidence.source, evidence,
    currentAppUsage: { functionGbSeconds: 4.5325, kvsReadGb: 0.001, kvsWriteGb: 0, logWriteGb: 0.000005 },
  };
  const valid = parseUsageMonitor(monitor(configuration), now);
  await reserveResolverUsage(memoryStore(), valid, now);
  const invalidConfigurations = [
    { ...configuration, evidence: { ...evidence, values: { ...evidence.values, kvsReadGb: { kind: 'no-records' } } } },
    { ...configuration, evidence: { ...evidence, coverage: { kind: 'unknown' } } },
    { ...configuration, evidence: { ...evidence, queryStart: '2026-12-02T00:00:00Z' } },
    { ...configuration, currentAppUsage: { ...configuration.currentAppUsage, kvsReadGb: 0 } },
    { ...configuration, dataThrough: '2026-12-17T09:59:59Z' },
  ];
  for (const invalid of invalidConfigurations) {
    const data = new Map<string, unknown>();
    const raw = monitor(invalid);
    assert.throws(() => parseUsageMonitor(raw, now), { code: 'RESOURCE_BUDGET_BLOCKED' });
    await assert.rejects(reserveResolverUsage(memoryStore(data), JSON.parse(raw), now), { code: 'RESOURCE_BUDGET_BLOCKED' });
    assert.equal(data.size, 0);
  }
});

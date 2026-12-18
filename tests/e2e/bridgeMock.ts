import fixture from '../../fixtures/golden-project.json';
import type { Envelope, Graph, PersistedComparison, PersistedRun, SavedScenario, Scenario, Snapshot, SnapshotSummary } from '../../src/domain/types.ts';
import { compareRecovery, createRecoveryVariant, generateRecommendations, analyzeStructuralRisk } from '../../src/engine/risk.ts';
import { compare, simulate } from '../../src/engine/simulation.ts';
import { exportCsv } from '../../src/reporting/report.ts';

const graph: Graph = {
  issues: fixture.issues.map(issue => ({
    id: issue.id, key: `DEMO-${issue.id}`, summary: `Synthetic work item ${issue.id}`,
    active: issue.active, ownerRef: issue.ownerRef, durationDays: null, status: 'To Do', statusCategory: 'new', issueType: 'Task',
  })),
  edges: fixture.edges.map(edge => ({ ...edge, kind: 'blocks' as const })),
  warnings: ['Synthetic fixture; Jira API responses are mocked for browser testing.'],
};
let snapshot: Snapshot | null = null;
const scenarios = new Map<string, SavedScenario>();
const runs = new Map<string, PersistedRun>();
const comparisons = new Map<string, PersistedComparison>();
const idempotency = new Map<string, unknown>();

function createSnapshot(): Snapshot {
  const now = new Date().toISOString();
  return { id: 'e2e-snapshot', projectKey: 'DEMO', createdAt: now, expiresAt: now, schemaVersion: 1, contentHash: 'synthetic-fixture-hash', issueCount: graph.issues.length, edgeCount: graph.edges.length, complete: true, graph: structuredClone(graph) };
}
function page<T extends { id: string }>(items: T[], cursor: unknown, limit: unknown): { items: T[]; nextCursor: string | null } {
  const start = typeof cursor === 'string' ? Number(cursor) : 0;
  const take = typeof limit === 'number' ? limit : 25;
  const selected = items.slice(start, start + take);
  const next = start + selected.length;
  return { items: selected, nextCursor: next < items.length ? String(next) : null };
}
function complete<T>(data: T): Envelope<T> { return { ok: true, data }; }
function fail(code: string, message: string): Envelope<never> { return { ok: false, error: { code, message } }; }
function remembered<T>(key: string, create: () => T): T {
  const value = idempotency.get(key) as T | undefined;
  if (value) return value;
  const next = create(); idempotency.set(key, next); return next;
}
function summaries(): SnapshotSummary[] {
  return snapshot ? [{ id: snapshot.id, projectKey: snapshot.projectKey, createdAt: snapshot.createdAt, expiresAt: snapshot.expiresAt, schemaVersion: snapshot.schemaVersion, contentHash: snapshot.contentHash, issueCount: snapshot.issueCount, edgeCount: snapshot.edgeCount, complete: true }] : [];
}

let inFlight = 0;

export async function invoke<T>(name: string, payload: Record<string, unknown> = {}): Promise<Envelope<T>> {
  const calls = JSON.parse(sessionStorage.getItem('mockCalls') ?? '[]') as string[];
  sessionStorage.setItem('mockCalls', JSON.stringify([...calls, name]));
  inFlight++;
  try {
    if (inFlight > Number(sessionStorage.getItem('mockPeak'))) {
      sessionStorage.setItem('mockPeak', String(inFlight));
    }
    // Keep the mock pending across a task boundary so parallel requests overlap.
    await new Promise(resolve => setTimeout(resolve, 0));
    return respond<T>(name, payload);
  } finally {
    inFlight--;
  }
}

function respond<T>(name: string, payload: Record<string, unknown>): Envelope<T> {
  const url = new URL(window.location.href);
  if (url.searchParams.has('budgetBlocked')) {
    return fail('RESOURCE_BUDGET_BLOCKED', 'Synthetic demonstration only. Live Jira unverified.') as Envelope<T>;
  }
  if (url.searchParams.get('fail') === name) return fail('ACCESS_DENIED', 'Mocked permission denial for browser test.') as Envelope<T>;
  if (name === 'getContext') return complete({ projectKey: 'DEMO' }) as Envelope<T>;
  if (name === 'importProject') { snapshot = createSnapshot(); return complete(snapshot) as Envelope<T>; }
  if (name === 'listSnapshots') return complete({ items: summaries(), nextCursor: null }) as Envelope<T>;
  if (name === 'getSnapshot') return snapshot?.id === payload.snapshotId ? complete(snapshot) as Envelope<T> : fail('NOT_FOUND', 'Snapshot unavailable') as Envelope<T>;
  const source = snapshot?.id === payload.snapshotId ? snapshot : null;
  if (!source) return fail('NOT_FOUND', 'Snapshot unavailable') as Envelope<T>;
  if (name === 'runScenario') return complete(simulate(source.graph, payload.scenario)) as Envelope<T>;
  if (name === 'compareRecovery') {
    const scenario = payload.scenario as Scenario;
    const recovery = payload.recoveryScenario as Scenario | undefined;
    if (recovery) return complete(compareRecovery(source.graph, scenario, recovery)) as Envelope<T>;
    const result = simulate(source.graph, scenario);
    const original = simulate(source.graph, { ...scenario, overlays: [] });
    return complete({ original, recovery: result, comparison: compare(original, result) }) as Envelope<T>;
  }
  if (name === 'analyzeStructuralRisk') return complete(analyzeStructuralRisk(source.graph, payload.scenario)) as Envelope<T>;
  if (name === 'getRecoveryRecommendations') return complete(generateRecommendations(source.graph, payload.scenario)) as Envelope<T>;
  if (name === 'saveScenario') {
    const requestId = String(payload.requestId), key = `scenario:${requestId}`;
    const saved = remembered(key, () => ({ id: requestId, snapshotId: source.id, projectKey: source.projectKey, name: String(payload.name), kind: 'scenario' as const, baseScenarioId: null, scenario: structuredClone(payload.scenario as Scenario), contentHash: `synthetic-${requestId}`, recordHash: `synthetic-${requestId}`, createdAt: new Date().toISOString(), expiresAt: source.expiresAt!, schemaVersion: 1 as const, complete: true as const }));
    scenarios.set(saved.id, saved); return complete(saved) as Envelope<T>;
  }
  if (name === 'createRecoveryScenario') {
    const base = scenarios.get(String(payload.baseScenarioId));
    if (!base) return fail('NOT_FOUND', 'Scenario unavailable') as Envelope<T>;
    const requestId = String(payload.requestId), key = `recovery:${requestId}`;
    const saved = remembered(key, () => {
      const variant = createRecoveryVariant(source.graph, base.scenario, payload.overlays);
      return { id: requestId, snapshotId: source.id, projectKey: source.projectKey, name: String(payload.name), kind: 'recovery' as const, baseScenarioId: base.id, scenario: structuredClone(variant.scenario) as Scenario, contentHash: `synthetic-${requestId}`, recordHash: `synthetic-${requestId}`, createdAt: new Date().toISOString(), expiresAt: source.expiresAt!, schemaVersion: 1 as const, complete: true as const };
    });
    scenarios.set(saved.id, saved); return complete(saved) as Envelope<T>;
  }
  if (name === 'createRun') {
    const scenario = scenarios.get(String(payload.scenarioId));
    if (!scenario) return fail('NOT_FOUND', 'Scenario unavailable') as Envelope<T>;
    const requestId = String(payload.requestId);
    const saved = remembered(`run:${requestId}`, () => ({ id: requestId, snapshotId: source.id, projectKey: source.projectKey, scenarioId: scenario.id, scenario: structuredClone(scenario.scenario), result: simulate(source.graph, scenario.scenario), inputHash: `synthetic-${requestId}`, recordHash: `synthetic-${requestId}`, createdAt: new Date().toISOString(), expiresAt: source.expiresAt!, schemaVersion: 1 as const, status: 'complete' as const }));
    runs.set(saved.id, saved); return complete(saved) as Envelope<T>;
  }
  if (name === 'createComparison') {
    const original = scenarios.get(String(payload.originalScenarioId)), recovery = scenarios.get(String(payload.recoveryScenarioId));
    if (!original || !recovery) return fail('NOT_FOUND', 'Scenario unavailable') as Envelope<T>;
    const requestId = String(payload.requestId);
    const saved = remembered(`comparison:${requestId}`, () => {
      const result = compareRecovery(source.graph, original.scenario, recovery.scenario);
      return { id: requestId, snapshotId: source.id, projectKey: source.projectKey, originalScenarioId: original.id, recoveryScenarioId: recovery.id, ...result, inputHash: `synthetic-${requestId}`, recordHash: `synthetic-${requestId}`, createdAt: new Date().toISOString(), expiresAt: source.expiresAt!, schemaVersion: 1 as const, status: 'complete' as const };
    });
    comparisons.set(saved.id, saved); return complete(saved) as Envelope<T>;
  }
  if (name === 'listScenarios') return complete(page([...scenarios.values()].filter(item => item.snapshotId === source.id), payload.cursor, payload.limit)) as Envelope<T>;
  if (name === 'listRuns') return complete(page([...runs.values()].filter(item => item.snapshotId === source.id), payload.cursor, payload.limit)) as Envelope<T>;
  if (name === 'listComparisons') return complete(page([...comparisons.values()].filter(item => item.snapshotId === source.id), payload.cursor, payload.limit)) as Envelope<T>;
  if (name === 'getScenario') return complete(scenarios.get(String(payload.scenarioId))!) as Envelope<T>;
  if (name === 'getRun') return complete(runs.get(String(payload.runId))!) as Envelope<T>;
  if (name === 'getComparison') return complete(comparisons.get(String(payload.comparisonId))!) as Envelope<T>;
  if (name === 'exportSavedRun') {
    const run = runs.get(String(payload.runId));
    return run ? complete({ csv: exportCsv(source.graph, run.result, run.scenario) }) as Envelope<T> : fail('NOT_FOUND', 'Saved run unavailable') as Envelope<T>;
  }
  if (name === 'exportScenario') return complete({ csv: exportCsv(source.graph, simulate(source.graph, payload.scenario), payload.scenario as Scenario) }) as Envelope<T>;
  if (name === 'deleteScenario') { scenarios.delete(String(payload.scenarioId)); return complete({ deleted: true }) as Envelope<T>; }
  if (name === 'deleteRun') { runs.delete(String(payload.runId)); return complete({ deleted: true }) as Envelope<T>; }
  if (name === 'deleteComparison') { comparisons.delete(String(payload.comparisonId)); return complete({ deleted: true }) as Envelope<T>; }
  if (name === 'deleteSnapshot') { snapshot = null; return complete({ deleted: true }) as Envelope<T>; }
  return fail('INVALID_INPUT', `Unknown mocked resolver operation: ${name}`) as Envelope<T>;
}

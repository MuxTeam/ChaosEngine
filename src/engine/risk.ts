import type { DeepReadonly, Graph, RecoveryRecommendation, RecoveryVariant, RecommendationSet, RiskAnalysis, Scenario, StructuralRisk } from '../domain/types.ts';
import { DomainError, parseScenario, record } from '../domain/validation.ts';
import { buildGraph } from './graph.ts';
import { compare, ENGINE_VERSION, simulate } from './simulation.ts';

function assertScenario(graph: Graph, input: unknown): Scenario {
  return parseScenario(input, graph);
}

function riskFor(graph: Graph, kind: StructuralRisk['kind'], subjectRef: string, assignedIssueCount: number | null, scenario: Scenario): StructuralRisk {
  const result = simulate(graph, scenario);
  const directExposure = result.impacts.filter(x => x.classification === 'direct').map(x => x.issueId);
  const downstreamExposure = result.impacts.filter(x => x.classification === 'downstream').map(x => x.issueId);
  const impacted = new Set(result.impacts.map(x => x.issueId));
  const model = buildGraph(graph);
  const sharedDependencyIds = downstreamExposure.filter(id =>
    [...(model.incoming.get(id) ?? [])].filter(parent => impacted.has(parent)).length > 1,
  );
  const conditionalSchedulingImpact = result.timing.mode === 'unavailable'
    ? { unavailableReason: result.timing.reason }
    : { issueIds: result.timing.shifts.filter(x => x.shiftDays > 0).map(x => x.issueId).sort() };
  return {
    kind, subjectRef, assignedIssueCount, directExposure, downstreamExposure,
    blastRadiusPct: result.metrics.blastRadiusPct,
    evidencePaths: result.impacts.map(({ issueId, path }) => ({ issueId, path })),
    sharedDependencyIds, conditionalSchedulingImpact,
  };
}

/** Counterfactual owner outages and single-issue blocks over the existing deterministic engine. */
export function analyzeStructuralRisk(graph: Graph, input: unknown): RiskAnalysis {
  const selected = assertScenario(graph, input);
  const risks: StructuralRisk[] = [];
  const owners = [...new Set(graph.issues.filter(x => x.active && x.ownerRef).map(x => x.ownerRef!))].sort();
  for (const ownerRef of owners) {
    const assigned = graph.issues.filter(x => x.active && x.ownerRef === ownerRef);
    const disruption = selected.disruption.kind === 'owner-unavailable'
      ? { kind: 'owner-unavailable' as const, ownerRef, durationDays: selected.disruption.durationDays }
      : { kind: 'owner-unavailable' as const, ownerRef, durationDays: 1 };
    risks.push(riskFor(graph, 'ownership-concentration', ownerRef, assigned.length, {
      disruption, overlays: [], mode: selected.mode, ...(selected.calendar ? { calendar: selected.calendar } : {}),
    }));
  }
  const active = graph.issues.filter(x => x.active).map(x => x.id).sort();
  for (const issueId of active) {
    const risk = riskFor(graph, 'dependency-bottleneck', issueId, null, {
      disruption: { kind: 'issue-blocked', issueId, durationDays: 1 }, overlays: [], mode: selected.mode,
      ...(selected.calendar ? { calendar: selected.calendar } : {}),
    });
    if (risk.downstreamExposure.length) risks.push(risk);
  }
  risks.sort((a, b) => (b.blastRadiusPct ?? -1) - (a.blastRadiusPct ?? -1) || a.kind.localeCompare(b.kind) || a.subjectRef.localeCompare(b.subjectRef));
  return { engineVersion: ENGINE_VERSION, risks, warnings: [...new Set([...graph.warnings, ...risks.flatMap(r => 'unavailableReason' in r.conditionalSchedulingImpact ? [r.conditionalSchedulingImpact.unavailableReason] : [])])] };
}

export function identifyBottlenecks(graph: Graph, input: unknown): StructuralRisk[] {
  return analyzeStructuralRisk(graph, input).risks.filter(x => x.kind === 'dependency-bottleneck');
}

/** Returns a fresh validated variant. Existing assignments are replaced by issue ID; source data stays untouched. */
export function createRecoveryVariant(graph: Graph, input: unknown, overlayInput: unknown): RecoveryVariant {
  const base = assertScenario(graph, input), items = Array.isArray(overlayInput) ? overlayInput : [overlayInput];
  if (items.length === 0) throw new DomainError('INVALID_INPUT', 'At least one recovery overlay is required');
  const replacements = items.map(item => {
    const value = record(item);
    return { issueId: value.issueId, alternativeOwnerRef: value.alternativeOwnerRef, useAbstractFallback: value.useAbstractFallback };
  });
  const replacementIds = new Set(replacements.map(item => item.issueId));
  const scenario = assertScenario(graph, { ...base, overlays: [...base.overlays.filter(x => !replacementIds.has(x.issueId)), ...replacements] });
  const variant = {
    scenario,
    changedIssueIds: replacements.map(x => String(x.issueId)).sort(),
    assumptions: ['Reassignment is hypothetical and does not change Jira.', 'Alternative owner availability and capacity are not verified; abstract fallback capacity is assumed.'],
  };
  return Object.freeze({ ...variant, scenario: Object.freeze({ ...scenario, disruption: Object.freeze({ ...scenario.disruption }), overlays: Object.freeze(scenario.overlays.map(x => Object.freeze({ ...x }))), ...(scenario.calendar ? { calendar: Object.freeze({ ...scenario.calendar, workingWeek: Object.freeze([...scenario.calendar.workingWeek]), holidays: Object.freeze([...scenario.calendar.holidays]) }) } : {}) }) as DeepReadonly<Scenario> });
}

export function compareRecovery(graph: Graph, input: unknown, recoveryInput: unknown) {
  const originalScenario = assertScenario(graph, input), recoveryScenario = assertScenario(graph, recoveryInput);
  if (JSON.stringify(originalScenario.disruption) !== JSON.stringify(recoveryScenario.disruption)
    || originalScenario.mode !== recoveryScenario.mode
    || JSON.stringify(originalScenario.calendar ?? null) !== JSON.stringify(recoveryScenario.calendar ?? null)) {
    throw new DomainError('INCOMPATIBLE_MODEL', 'Recovery must preserve the disruption and scheduling assumptions');
  }
  const original = simulate(graph, { ...originalScenario, overlays: [] });
  const recovery = simulate(graph, recoveryScenario);
  return { original, recovery, comparison: compare(original, recovery) };
}

export function generateRecommendations(graph: Graph, input: unknown): RecommendationSet {
  const scenario = assertScenario(graph, input);
  const currentScenario = scenario;
  const currentResult = simulate(graph, currentScenario);
  const recommendations: RecoveryRecommendation[] = [];
  if (scenario.disruption.kind === 'owner-unavailable') {
    const direct = currentResult.impacts.filter(x => x.classification === 'direct').map(x => x.issueId).sort();
    if (direct.length) {
      const selected: string[] = [];
      let current = currentResult;
      while (true) {
        const choices = direct.filter(id => !selected.includes(id)).map(issueId => {
          const variant = createRecoveryVariant(graph, { ...currentScenario, overlays: [...currentScenario.overlays, ...selected.map(id => ({ issueId: id, alternativeOwnerRef: null, useAbstractFallback: true }))] }, { issueId, alternativeOwnerRef: null, useAbstractFallback: true });
          const result = simulate(graph, variant.scenario);
          return { issueId, result, reduction: current.metrics.blastRadiusPct === null || result.metrics.blastRadiusPct === null ? 0 : current.metrics.blastRadiusPct - result.metrics.blastRadiusPct };
        }).filter(x => x.reduction > 0).sort((a, b) => b.reduction - a.reduction || a.issueId.localeCompare(b.issueId));
        if (!choices.length) break;
        selected.push(choices[0]!.issueId);
        current = choices[0]!.result;
      }
      const variant = createRecoveryVariant(graph, currentScenario, selected.map(issueId => ({ issueId, alternativeOwnerRef: null, useAbstractFallback: true })));
      const recovery = simulate(graph, variant.scenario);
      if (selected.length) recommendations.push({
        kind: 'fallback-ownership', issueIds: selected.sort(),
        explanation: 'Removing direct owner exposure reduces modeled direct risk and any resulting downstream cascade under the stated fallback-capacity assumption.',
        evidencePaths: currentResult.impacts.map(({ issueId, path }) => ({ issueId, path })),
        riskReductionPercentagePoints: currentResult.metrics.blastRadiusPct === null || recovery.metrics.blastRadiusPct === null ? null : currentResult.metrics.blastRadiusPct - recovery.metrics.blastRadiusPct,
        assumptions: [...variant.assumptions],
      });
    }
  }
  const analysis = analyzeStructuralRisk(graph, scenario);
  const bottlenecks = analysis.risks.filter(x => x.kind === 'dependency-bottleneck');
  for (const risk of bottlenecks) {
    recommendations.push({
      kind: 'dependency-review', issueIds: [risk.subjectRef],
      explanation: `Review the blocking links from ${risk.subjectRef}; this item has ${risk.downstreamExposure.length} downstream exposed issue(s). A reduction is conditional on confirming and correcting an invalid or avoidable dependency.`,
      evidencePaths: risk.evidencePaths,
      riskReductionPercentagePoints: null,
      assumptions: ['No Jira link is changed by this recommendation.', 'No quantified reduction is claimed until a dependency change is explicitly modeled.'],
    });
  }
  recommendations.sort((a, b) => a.kind.localeCompare(b.kind) || a.issueIds[0]!.localeCompare(b.issueIds[0]!));
  return { engineVersion: ENGINE_VERSION, recommendations, warnings: analysis.warnings };
}

import type { Graph, Scenario, Simulation } from '../domain/types.ts';

export function exportCsv(graph: Graph, result: Simulation, scenario?: Scenario): string {
  const map = new Map(graph.issues.map(issue => [issue.id, issue]));
  const cell = (value: string) => '"' + (/^[\s]*[=+@-]|^[\t\r\n]/.test(value) ? `'${value}` : value).replaceAll('"', '""') + '"';
  const disruption = scenario?.disruption;
  const disruptionText = !disruption ? 'Not supplied'
    : disruption.kind === 'owner-unavailable' ? `Owner unavailable: ${disruption.ownerRef} for ${disruption.durationDays} working days`
      : disruption.kind === 'issue-delay' ? `Issue delay: ${map.get(disruption.issueId)?.key ?? 'authorized issue'} by ${disruption.extraDays} working days`
        : `Issue blocked: ${map.get(disruption.issueId)?.key ?? 'authorized issue'} for ${disruption.durationDays} working days`;
  const rows: string[][] = [
    ['Chaos Engine simulation report'],
    ['Engine version', result.engineVersion],
    ['Analysis mode', scenario?.mode ?? 'Not supplied'],
    ['Disruption', disruptionText],
    ['Eligible active issues', String(result.metrics.activeCount)],
    ['Direct impact count', String(result.metrics.directCount)],
    ['Downstream impact count', String(result.metrics.downstreamCount)],
    ['Unique impacted issues', String(result.metrics.uniqueImpacted)],
    ['Blast radius', result.metrics.blastRadiusPct === null ? 'N/A' : `${result.metrics.blastRadiusPct}%`],
    ['Scenario resilience', result.metrics.resilienceScore === null ? 'N/A' : `${result.metrics.resilienceScore}/100`],
    ['Timing result', result.timing.mode === 'unavailable' ? `Unavailable: ${result.timing.reason}` : 'Conditional on modeled assumptions'],
  ];
  if (scenario?.calendar) {
    rows.push(['Working week', scenario.calendar.workingWeek.join(',')]);
    rows.push(['Calendar start date', scenario.calendar.startDate]);
    rows.push(['Holidays', scenario.calendar.holidays.join(',') || 'None']);
  }
  if (scenario?.overlays.length) {
    rows.push(['Recovery overlays', scenario.overlays.map(overlay => {
      const issueKey = map.get(overlay.issueId)?.key ?? 'authorized issue';
      const resource = overlay.useAbstractFallback ? 'abstract fallback' : `alternative owner ${overlay.alternativeOwnerRef}`;
      return `${issueKey} to ${resource}`;
    }).join('; ')]);
    rows.push(['Capacity and availability assumption', 'Alternative-owner capacity/availability are not verified; abstract fallback capacity is assumed.']);
  }
  rows.push(['Warnings', result.warnings.join(' | ') || 'None']);
  rows.push([]);
  rows.push(['Issue', 'Summary', 'Impact', 'Dependency path']);
  rows.push(...result.impacts.map(impact => [
    map.get(impact.issueId)?.key ?? '',
    map.get(impact.issueId)?.summary ?? '',
    impact.classification,
    impact.path.map(id => map.get(id)?.key ?? '?').join(' > '),
  ]));
  return rows.map(row => row.map(cell).join(',')).join('\r\n');
}

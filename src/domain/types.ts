export type Issue = {
  id: string;
  key: string;
  summary: string;
  active: boolean;
  ownerRef: string | null;
  durationDays: number | null;
  /** Optional metadata preserves compatibility with existing synthetic graphs. */
  status?: string;
  statusCategory?: 'new' | 'indeterminate' | 'done';
  issueType?: string | null;
  priority?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  dueDate?: string | null;
  parentRef?: string | null;
};
export type Edge = { from: string; to: string; kind: 'blocks' | 'hierarchy' | 'other' };
export type Graph = { issues: Issue[]; edges: Edge[]; warnings: string[] };
export type Disruption =
  | { kind: 'owner-unavailable'; ownerRef: string; durationDays: number }
  | { kind: 'issue-delay'; issueId: string; extraDays: number }
  | { kind: 'issue-blocked'; issueId: string; durationDays: number };
export type Overlay = { issueId: string; alternativeOwnerRef: string | null; useAbstractFallback: boolean };
export type WorkingCalendar = { startDate: string; workingWeek: number[]; holidays: string[] };
export type Scenario = { disruption: Disruption; overlays: Overlay[]; mode: 'reachability' | 'conditional-timing'; calendar?: WorkingCalendar };
export type Impact = { issueId: string; classification: 'direct' | 'downstream'; path: string[] };
export type Metrics = { activeCount: number; directCount: number; downstreamCount: number; uniqueImpacted: number; blastRadiusPct: number | null; resilienceScore: number | null };
export type Timing = { mode: 'available'; shifts: { issueId: string; baselineFinish: number; scenarioFinish: number; shiftDays: number; baselineFinishDate?: string; scenarioFinishDate?: string }[] } | { mode: 'unavailable'; reason: string };
export type ScenarioPreview = { directSeeds: string[]; eligibleActiveCount: number; warnings: string[] };
export type Simulation = { engineVersion: string; metrics: Metrics; impacts: Impact[]; timing: Timing; warnings: string[] };
export type Snapshot = { id: string; projectKey: string; createdAt: string; schemaVersion?: number; contentHash?: string; issueCount?: number; edgeCount?: number; complete?: true; graph: Graph };
export type Run = { id: string; snapshotId: string; projectKey: string; scenario: Scenario; result: Simulation; createdAt: string };
export type Comparison = { original: Metrics; recovery: Metrics; reductionCount: number; reductionPercentagePoints: number | null };
export type Envelope<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } };

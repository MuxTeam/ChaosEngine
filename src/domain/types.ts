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
export type Snapshot = { id: string; projectKey: string; createdAt: string; schemaVersion?: number; contentHash?: string; issueCount?: number; edgeCount?: number; complete?: true; expiresAt?: string; graph: Graph };
export type Run = { id: string; snapshotId: string; projectKey: string; scenario: Scenario; result: Simulation; createdAt: string };
export type SnapshotSummary = Omit<Snapshot, 'graph'>;
export type SavedScenario = { id: string; snapshotId: string; projectKey: string; name: string; kind: 'scenario' | 'recovery'; baseScenarioId: string | null; scenario: Scenario; contentHash: string; recordHash: string; createdAt: string; expiresAt: string; schemaVersion: 1; complete: true };
export type PersistedRun = { id: string; snapshotId: string; projectKey: string; scenarioId: string; scenario: Scenario; result: Simulation; inputHash: string; recordHash: string; createdAt: string; expiresAt: string; schemaVersion: 1; status: 'complete' };
export type PersistedComparison = { id: string; snapshotId: string; projectKey: string; originalScenarioId: string; recoveryScenarioId: string; original: Simulation; recovery: Simulation; comparison: Comparison; inputHash: string; recordHash: string; createdAt: string; expiresAt: string; schemaVersion: 1; status: 'complete' };
export type HistoryPage<T> = { items: T[]; nextCursor: string | null };
export type Comparison = { original: Metrics; recovery: Metrics; reductionCount: number; reductionPercentagePoints: number | null };
export type DeepReadonly<T> = T extends readonly (infer Item)[] ? readonly DeepReadonly<Item>[] : T extends object ? { readonly [Key in keyof T]: DeepReadonly<T[Key]> } : T;
export type StructuralRisk = {
  kind: 'ownership-concentration' | 'dependency-bottleneck';
  subjectRef: string;
  assignedIssueCount: number | null;
  directExposure: string[];
  downstreamExposure: string[];
  blastRadiusPct: number | null;
  evidencePaths: { issueId: string; path: string[] }[];
  sharedDependencyIds: string[];
  conditionalSchedulingImpact: { issueIds: string[] } | { unavailableReason: string };
};
export type RiskAnalysis = { engineVersion: string; risks: StructuralRisk[]; warnings: string[] };
export type RecoveryVariant = { scenario: DeepReadonly<Scenario>; changedIssueIds: readonly string[]; assumptions: readonly string[] };
export type RecoveryRecommendation = {
  kind: 'fallback-ownership' | 'dependency-review';
  issueIds: string[];
  explanation: string;
  evidencePaths: { issueId: string; path: string[] }[];
  riskReductionPercentagePoints: number | null;
  assumptions: string[];
};
export type RecommendationSet = { engineVersion: string; recommendations: RecoveryRecommendation[]; warnings: string[] };
export type Envelope<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } };

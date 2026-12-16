# Resolver and domain contracts
Version 0.1.0 — implemented handoff through simulation engine 0.3.0; proposed target

## Phase 0 handoff — implemented interface

Source baseline: `12da5e6`, inspected on 16 December 2026. This checkpoint preserves the source, domain types and manifest. Developer 1 owns this handoff; Developer 2 compatibility review is pending. Import types from `src/domain/types.ts`; do not implement the target operations below as if they already exist.

Use `@forge/bridge.invoke(name, payload)` from the installed project page. The resolver definitions are in `src/resolvers/index.ts`. The existing UI consumes the following six operations:

| Operation | Payload | `data` on success |
|---|---|---|
| `getContext` | omitted / `{}` | `{ projectKey: string }` |
| `importProject` | `{ jql?: string }` | `Snapshot` |
| `runScenario` | `{ snapshotId: string, scenario: Scenario }` | `Simulation` |
| `compareRecovery` | `{ snapshotId: string, scenario: Scenario }` | `{ original: Simulation, recovery: Simulation, comparison: Comparison }` |
| `exportScenario` | `{ snapshotId: string, scenario: Scenario }` | `{ csv: string }` |
| `deleteSnapshot` | `{ snapshotId: string }` | `{ deleted: true }` |

The actual envelope is `Envelope<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } }`. There is no top-level warnings array, correlation ID or retryable field. Graph and simulation warnings are inside their respective data objects. Forge invocation/consent failures may reject the bridge promise before an envelope is available; callers must handle rejection too.

## Phase 3 handoff — implemented additive contracts

All operations below use the existing `invoke`/`Envelope<T>` bridge contract. Each resolver calls the same project authorization and per-issue access revalidation as `runScenario`; request payloads cannot select another project or caller. Outputs contain only data from that authorized immutable snapshot. These operations recalculate in memory and do not persist additional snapshots or mutate Jira. Developer 2 should confirm UI wiring against these contracts before use.

| Operation | Request | `data` on success |
|---|---|---|
| `analyzeStructuralRisk` | `{ snapshotId: string, scenario: Scenario }` | `RiskAnalysis` |
| `identifyBottlenecks` | `{ snapshotId: string, scenario: Scenario }` | `StructuralRisk[]` (dependency bottlenecks only) |
| `createRecoveryVariant` | `{ snapshotId: string, scenario: Scenario, overlays: Overlay \| Overlay[] }` | `RecoveryVariant` |
| `compareRecovery` | `{ snapshotId: string, scenario: Scenario, recoveryScenario?: Scenario }` | `{ original: Simulation, recovery: Simulation, comparison: Comparison }`; omitting `recoveryScenario` retains the prior behavior, using `scenario` as recovery and its overlay-free form as original |
| `getRecoveryRecommendations` | `{ snapshotId: string, scenario: Scenario }` | `RecommendationSet` |

`RiskAnalysis` includes engine version, deterministic sorted risks and warnings. Each `StructuralRisk` identifies ownership concentration or a blocking dependency bottleneck; provides direct and downstream IDs, impact paths, shared downstream merge IDs, blast radius, and positive conditional schedule shifts or an explicit unavailable reason. `assignedIssueCount` is populated only for ownership rows and is `null` for dependency bottlenecks. Ownership counts and modeled consequences are structural information, not employee scores.

`RecoveryVariant` is a fresh validated/frozen scenario copy with sorted changed issue IDs and capacity/availability assumptions. Reassignment only affects hypothetical owner-unavailability seeds; it does not remove an independent `issue-blocked` or delay seed. `compareRecovery` requires matching disruption and schedule assumptions and evaluates both results on the one authorized snapshot, reporting absolute issue count and percentage-point blast-radius reductions. The golden fixture yields 80% original, 10% recovery and 70 percentage points when A and B are assigned to the abstract fallback.

`RecommendationSet` is deterministically ordered. Fallback ownership suggestions use a deterministic marginal-reduction rule and state that fallback capacity/availability is assumed. Dependency-review suggestions include propagation paths and quantify no reduction unless a dependency is explicitly modeled. No recommendation infers employee productivity, competence or suitability. Live Forge/Jira behavior and UI integration are still DEFERRED/pending.

Actual DTOs and validation:

- `Snapshot`: `{ id, projectKey, createdAt, schemaVersion, contentHash, issueCount, edgeCount, complete: true, graph }`; graph contains normalized issues, typed edges and data-quality warnings. Metadata fields are optional in the shared type for compatibility with existing synthetic/UI snapshot producers; the resolver's imports always populate them. `contentHash` is SHA-256 over project and canonical sorted graph content, excluding generated ID/time. Import versions are immutable and stored at a caller/project/snapshot-ID scoped key; refresh creates a new ID and preserves earlier snapshots. There is not yet a history-list resolver or snapshot garbage collection.
- `Issue`: core `{ id, key, summary, active, ownerRef, durationDays }` plus optional `status`, `statusCategory`, `issueType`, `priority`, `createdAt`, `updatedAt`, `dueDate` and `parentRef`. Jira normalization populates these fields; optionality preserves compatibility with existing synthetic graphs. Owner references may be null; imported durations are always null. `Edge` is `{ from, to, kind: 'blocks' | 'hierarchy' | 'other' }`; only recognized blocking links propagate. Unavailable endpoints become a warning count, without their IDs or titles.
- `Scenario`: `{ disruption, overlays, mode, calendar? }`; mode is `reachability` or `conditional-timing`. Existing payloads remain valid; `overlays` may be omitted and defaults to `[]`. Optional calendar is `{ startDate: 'YYYY-MM-DD', workingWeek: number[], holidays: string[] }` with UTC weekday values Sunday 0 through Saturday 6. Dates and weekdays are validated and copied before use. Disruption duration/extraDays must be integers from 1 through 365. Issue targets must be active in the snapshot; an unavailable owner must own active work there. Jira import has no trusted duration mapping, so scheduling remains unavailable for its snapshots unless explicit duration assumptions are present.
- `Overlay`: `{ issueId, alternativeOwnerRef, useAbstractFallback }`, with no `kind` field. Target issues must be active and unique. An abstract fallback requires `useAbstractFallback: true` and `alternativeOwnerRef: null`; otherwise use `false` and an owner reference present in the snapshot. Availability/capacity is an explicit hypothetical assumption, not a personnel recommendation.
- `Simulation`: `{ engineVersion, metrics, impacts, timing, warnings }`. Metrics contain `activeCount`, `directCount`, `downstreamCount`, `uniqueImpacted`, `blastRadiusPct`, `resilienceScore`; percentages are null for an empty active universe. Each impact has `issueId`, `classification: 'direct' | 'downstream'`, and one canonical shortest evidence `path` of issue IDs (lexicographically tie-broken BFS). Timing is either `{ mode: 'unavailable', reason }` or `{ mode: 'available', shifts: [{ issueId, baselineFinish, scenarioFinish, shiftDays, baselineFinishDate?, scenarioFinishDate? }] }`. Numeric finishes are working-day offsets. Calendar dates are returned only when a calendar is explicit. Cycles or missing/invalid active-task durations withhold the whole-graph schedule while retaining valid impact metrics. Jira imports currently lack durations, so they cannot produce timing forecasts.
- Pure engine helpers `previewScenario(graph, scenario)` and `addBusinessDays(startDate, offset, calendar)` are exported from `src/engine/simulation.ts`. Preview validates the same scenario and returns sorted direct seed IDs, eligible active count and warnings without running impact propagation. They are engine APIs, not additional Forge resolver operations; current resolver and UI contracts remain unchanged.
- `Comparison`: `{ original: Metrics, recovery: Metrics, reductionCount, reductionPercentagePoints }`. The resolver uses one authorized snapshot and the same scenario; it clears overlays for the original and applies submitted overlays to the recovery. Runs are computed on demand and are not saved. CSV is recomputed after reauthorization; the UI supplies the download filename.

Authorization and limits:

- Caller account and project come from resolver context, never payload fields. `getContext` validates project access but returns only its key, not the caller identity or capability flags. Live identity behavior is BLOCKED pending installation.
- Project lookup is a user-scoped GET; searches and access revalidation use user-scoped `POST /rest/api/3/search/jql`. There is no `asApp()` fallback or Jira mutation. KVS provides app/installation isolation; the app additionally hashes caller/project into a private storage key.
- Import accepts optional validated JQL, capped at 2,000 characters and rejects control characters and ORDER BY. The adapter groups it as `(<user JQL>) AND project = "<trusted resolver project>"`; it does not interpolate the project key from the payload. Returned issue keys are checked against the active project and any mismatch fails closed. Search requests use 50 results per page, a 20-page bound and a 200-unique-issue cap. Missing/repeated continuation tokens and incomplete/oversized imports fail before saving. Snapshots exceeding 180,000 UTF-8 JSON bytes are rejected. HTTP 429/502/503/504 receive at most three attempts with 250/500 ms backoff; authorization and other errors are not retried.
- Historical snapshots coexist under caller/project/snapshot-ID keys. Run, compare and export recheck project access and every stored issue before returning details or aggregates. Failed revalidation hides the entire result. Deletion checks the caller-scoped record and snapshot ID, then deletes only that record; it does not return Jira content or require continued Jira access. There is not yet history listing or retention cleanup.
- Domain errors currently include `INVALID_INPUT`, `ACCESS_DENIED`, `NOT_FOUND`, `RATE_LIMITED`, `UPSTREAM`, `LIMIT_EXCEEDED` and `INCOMPATIBLE_MODEL` for recovery assumption mismatches. Unexpected errors become `OPERATION_FAILED` with a generic message. There is no automatic retry or run idempotency contract yet.

Local engine/adapter tests and a synthetic browser flow are evidence for this subset only; they do not verify Forge invocation, KVS tenant isolation or Jira permissions. Live Forge work is DEFERRED by user until the final integration milestone. Phases 2 and 3 extend the pure engine and keep the resolver operation envelope backward-compatible.

## Proposed target — not the current bridge contract

This is the target logical Forge resolver interface, not an external REST API. The current implementation provides the six original operations plus the five Phase 3 additions above; other proposed operations below are not yet implemented. Runtime validation currently uses the existing domain validators without adding a schema dependency. Trusted installation, user and project context come from Forge and server-side authorization, not request bodies. Use opaque IDs; every lookup enforces record access.

## Resolver operations

| Operation | Request | Authorized response |
|---|---|---|
| getContext | none | permitted project identity, capability flags |
| beginImport | JQL or project scope, requestId | importId, progress, warnings |
| continueImport | importId | progress, done indicator, warnings |
| finalizeImport | importId | snapshotId, completeness, counts |
| getSnapshot | snapshotId, cursor | authorized graph page + safe metadata |
| createScenario | snapshotId, name, disruption, assumptions, requestId | scenarioId |
| previewScenario | scenarioId | direct seed IDs, assumptions/warnings |
| runScenario | scenarioId, requestId | runId, status, authorized metrics |
| getRun | runId, cursor | status, metrics, authorized impact page |
| createRecovery | baseRunId, overlays, requestId | new scenarioId |
| compareRuns | baselineRunId, recoveryRunId | comparable flag, metrics/delta |
| listRuns | cursor, limit | only authorized run summaries |
| deleteRun | runId | deletion outcome, no other data |
| exportRun | runId, format | bounded authorized export content |

The UI may combine small operations after validating limits. No operation may return restricted raw Jira data. P0 stores runs privately to the creator by default; no sharing until permissions and access model are explicitly implemented.

## Proposed model types

```ts
type Id = string;
type Scope =
  | { kind: 'project'; projectKey: string }
  | { kind: 'jql'; projectKey: string; query: string };

type WorkItem = {
  id: Id;
  key: string;
  summary: string;
  status: string;
  active: boolean;
  ownerRef: Id | null;
  priority: string | null;
  durationDays: number | null;
  durationSource: 'verified-time-estimate' | 'manual-assumption' | 'unknown';
};

type Edge = {
  from: Id;
  to: Id;
  kind: 'blocks' | 'hierarchy' | 'other';
};

type Disruption =
  | { kind: 'owner-unavailable'; ownerRef: Id; durationDays: number }
  | { kind: 'issue-delay'; issueId: Id; extraDays: number }
  | { kind: 'issue-blocked'; issueId: Id; durationDays: number };

type Assumptions = {
  mode: 'reachability' | 'conditional-timing';
  modelStartDate: string | null;
  timeZone: string;
  workingWeek: number[];
  durationOverrides: Record<Id, number>;
  fallbackCapacityAssumption: 'unlimited-explicit' | null;
};

type RecoveryOverlay = {
  kind: 'hypothetical-reassign';
  issueId: Id;
  alternativeOwnerRef: Id | null;
  useAbstractFallback: boolean;
};
```

P0 limits: one disruption per scenario, one or more validated recovery reassignments. Under P0 single-project scopes, enforce authorized project constraint even for custom JQL; parse/construct safely rather than concatenating arbitrary strings. Validate reasonable JQL length, page counts, mutually exclusive overlay target options and finite integer business-day parameters. Explicitly define accepted numeric range during implementation.

## Result envelope

```ts
type ResolverResult<T> =
  | { ok: true; data: T; warnings: string[]; correlationId: string }
  | { ok: false; error: { code: string; message: string; retryable: boolean }; correlationId: string };
```

Suggested safe error codes: INVALID_INPUT, AUTH_REQUIRED, ACCESS_DENIED, NOT_FOUND, RATE_LIMITED, IMPORT_INCOMPLETE, LIMIT_EXCEEDED, INCOMPATIBLE_BASELINE, STORAGE_FAILED, ENGINE_FAILED. Avoid distinction between absent and unauthorized object when it would reveal existence; normalize the public response accordingly.

Run lifecycle: CREATED → RUNNING → COMPLETED or FAILED; a failed run is never marked completed and a retry is explicit/idempotent. Import lifecycle: STAGING → READY → COMMITTED, or FAILED. Incomplete snapshots must be clearly flagged or denied; no hidden partial commit.

## Authoritative validation

- All returned nodes have the caller's current permission.
- Previously stored runs are inaccessible unless all their source items are currently authorized; fail closed and request refresh if uncertain.
- All edge endpoints are known allowed nodes or suppressed boundary markers.
- Exact issue link direction and complete-status rules are tested on Jira fixture.
- A run result is produced by engine, never supplied as truth by browser.
- Comparison uses same snapshot contentHash, engine version, disruption and scheduling assumptions, except declared overlays.
- CSV export quotes text and neutralizes active spreadsheet formulas.

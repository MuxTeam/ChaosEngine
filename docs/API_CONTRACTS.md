# Resolver and domain contracts
Version 0.1.0 — proposed internal contract

This is the target logical Forge resolver interface, not an external REST API. The current starter implements getContext, importProject, runScenario, compareRecovery, exportScenario and deleteSnapshot as a smaller subset; proposed operations below are not all implemented. Validate input at runtime with a schema library. Trusted installation, user and project context come from Forge and server-side authorization, not request bodies. Use opaque IDs; every lookup enforces record access.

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

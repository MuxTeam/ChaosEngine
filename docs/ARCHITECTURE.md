# Chaos Engine — System Architecture
Version 0.1.0 | Proposed architecture | 16 December 2026

## 1. Architecture decision

Use a Forge-hosted modular monolith: Jira project Custom UI + resolver/service layer + pure TypeScript engine + Forge-managed storage. Do not introduce a remote service, secondary database or external AI in P0.

The architecture is a design target; the source starter implements a bounded subset. Validate actual CLI, manifest/runtime, scopes, quotas and module behavior against official documentation in Phase 0.

## 2. System context

```mermaid
flowchart LR
  U[Authorized Jira project member] --> J[Jira Cloud project]
  J --> UI[Chaos Engine project page]
  subgraph Forge[Atlassian Forge installation]
    UI --> R[Hosted resolver]
    R --> A[Authorization service]
    R --> S[Snapshot service]
    R --> E[Deterministic simulation engine]
    R --> M[Mitigation and comparison]
    R --> P[Report service]
    S --> K[(Forge KVS)]
    M --> K
    E --> S
  end
  A --> API[Jira Cloud REST API]
  S --> API
```

Jira is the authoritative source for work items; Forge storage is the authority for hypothetical scenario data. The app does not mutate Jira work items. The browser is not an authorization boundary.

## 3. Components and responsibilities

| Component | Responsibility | Forbidden dependency |
|---|---|---|
| Project page / React | Input forms, accessible graph, data-quality indicators, history & result display | Direct storage / authorization bypass |
| Resolver | Typed input validation, contextual identity, action routing, sanitized output | Simulation math duplicated in resolvers |
| Authorization service | Establish installation and user context, confirm allowed scope and read access before returning derived data | Trusting browser-provided user IDs/projects |
| Jira adapter | JQL search, pagination, minimal fields, status/permission handling, retries | Engine policy or UI state |
| Snapshot service | Normalize issues, links and owners; canonical ordering; immutable snapshot commit | Silent creation of dependencies |
| Domain layer | Values, schemas, validated DTOs, graph entities, scenario/result contracts | Forge SDK/React imports |
| Engine | Graph traversal, seed impact, paths, conditional DAG schedule, explainable metric calculation | Network, storage, UI, randomness in P0 |
| Mitigation service | Clone scenario overlay; verify same baseline and rerun same engine | Changing real Jira assignments |
| Repository | Installation-scoped keys, versioning, bounded chunks, run idempotency, deletion, authorization metadata | Exposing raw storage keys to browser |
| Report service | Sanitized export based on freshly authorized data and result assumptions | External egress or unrestricted sharing |

## 4. Forge integration

- Module: `jira:projectPage` with Custom UI resource and hosted resolver. Use the CLI-generated manifest and actual current runtime; do not manually invent an app ID.
- Custom UI uses `@forge/bridge` for resolver calls; the server enforces authorization and validates every payload.
- Jira adapter should make user-scoped requests from a compatible authenticated resolver, using `@forge/api` and safe route construction. Verify this context via the installed module. If unavailable, redesign around an officially supported user-scoped path or deny access; do not substitute unchecked `asApp()`.
- Use the enhanced Jira Cloud JQL endpoint `POST /rest/api/3/search/jql` with explicit fields and pagination tokens. It is a read operation.
- Minimal scopes must be derived from actual API usage and verified with Forge lint and live least-privilege tests; no Jira write scope in P0.
- Prefer Forge KVS via the supported SDK. Bound keys and values. Verify current storage limits; do not store entire unlimited snapshots in one object.
- P0 import is caller-bound and bounded. If limits preclude a one-invocation import, fetch pages through resumable caller-authorized requests and commit only when complete (or explicitly marked partial). Background execution must not bypass user permission checks, and deferred scans are P2.

## 5. Request and data flow

```mermaid
sequenceDiagram
  actor User
  participant UI as Custom UI
  participant R as Forge resolver
  participant J as Jira API
  participant K as Forge KVS
  participant E as Pure engine
  User->>UI: Select project / JQL
  UI->>R: beginImport(scope)
  R->>J: User-scoped query
  J-->>R: Page + continuation token
  R->>K: Bounded temporary chunks
  R-->>UI: Progress / continue token
  loop More accessible pages
    UI->>R: continueImport(importId)
    R->>J: User-scoped next page
    R->>K: Save validated chunk
    R-->>UI: Progress
  end
  UI->>R: finalizeImport
  R->>K: Commit immutable snapshot
  R-->>UI: Snapshot metadata (authorized)
  User->>UI: Configure disruption
  UI->>R: runScenario
  R->>J: Revalidate current access
  R->>K: Read snapshot
  R->>E: Graph + scenario
  E-->>R: Deterministic impacts
  R->>K: Persist result if authorized
  R-->>UI: Results with limitations
```

At every entry point: validate installation, caller, object ownership, relevant project and issue access. A saved result referencing now-inaccessible source material is hidden as a whole in P0 (including aggregate counts), with generic reimport instruction. No stale disclosure. If access revalidation cannot complete, fail closed rather than falsely stating that data is private.

Jira changes over time. A snapshot is a timestamped observed projection, not guaranteed transactional view of all pages. Record capture start/end and completeness, preserve source scope, and never modify historical snapshots silently.

## 6. Domain data model

```mermaid
erDiagram
  SNAPSHOT ||--o{ WORK_ITEM : contains
  SNAPSHOT ||--o{ DEPENDENCY : contains
  SNAPSHOT ||--o{ SCENARIO : supports
  SCENARIO ||--o{ DISRUPTION : contains
  SCENARIO ||--o{ OVERLAY : includes
  SCENARIO ||--o{ RUN : produces
  RUN ||--o{ IMPACT : contains
  WORK_ITEM ||--o{ IMPACT : referenced
  RUN ||--o{ REPORT : exports
```

| Entity | Key fields |
|---|---|
| Snapshot | snapshotId, installation context, creator, scope, startedAt, endedAt, schemaVersion, contentHash, completeness, unknown boundary count |
| WorkItem | issueId, key, summary, status category/configuration, ownerRef, priority, duration inputs (nullable), parentRef |
| Dependency | fromIssueId, toIssueId, relationship type, direction, recognizedBlocking flag |
| Scenario | scenarioId, snapshotId, scenarioName, immutable configuration, disruptions, assumptions, overlays, inputHash |
| Run | runId, scenarioId, engineVersion, result schema, status, inputHash, metric summary, createdAt |
| Impact | issueId, direct/indirect category, evidence path, optional timing output, uncertainty flags |
| Report | derived artifact from authorized run; no dangling external access URL |

Internal identifiers use project/site-scoped relation keys, not mutable display names. Store owner account references only where required and permitted. Store no comments, attachments or private profile attributes. External endpoints become a non-identifying boundary count; do not retain or display restricted IDs or titles.

## 7. Persistence and consistency

- Current conceptual keys: one immutable snapshot value, per-snapshot immutable scenario/run/comparison values, and bounded caller/scope catalogs and reference indexes. Keys are derived from trusted installation ARI, Jira cloud ID, account ID, project and opaque record IDs; payloads cannot choose caller or project scope.
- Snapshot and child record/index updates use Forge KVS transactions with no more than three operations per commit. Per-scope locks prevent concurrent catalog/index lost updates and expire after interrupted invocations. Persisted records have schema/status/completion and content/input/integrity hashes; retries with the same operation-scoped request ID return the committed record, while changed-input reuse fails.
- Snapshots and their saved children are immutable and expire after 365 days. Child retention follows the source snapshot. Explicit child deletion updates its reference index atomically; a referenced snapshot cannot be deleted. Expiry cleanup removes at most ten records per call and removes a snapshot only after its index is empty.
- Current local caps are 180,000 UTF-8 JSON bytes per value, ten snapshots per caller/site/project, 100 scenarios, 100 runs and 50 comparisons per snapshot, 2 MB total child record bytes per snapshot, and 50 rows per history page. These are app limits; actual Forge KVS transaction, isolation, quota and TTL behavior remain deferred for live verification.
- Store hashes of canonicalized data. Do not log raw issue content. Reauthorize project and all source issues before any stored graph, result, aggregate or export is returned. Do not reuse an old permission decision.

## 8. Resource and failure policy

Starter implementation caps import at 200 issues and current snapshot at 180,000 bytes; a later P0 target of 500 items/2,500 edges requires real Forge benchmarks. The NFR target of 1,000 nodes/5,000 edges is a local engine performance benchmark, not a promise of supported imported data size. If truncation is allowed, label the results partial; otherwise stop the import before computing. Verify actual payload and storage limits and choose safe response/page sizes.

| Failure | Required behavior |
|---|---|
| JQL invalid / unsupported | Show a safe validation error |
| Jira 401/403 | Prompt authorization or deny; no privilege escalation |
| Jira 429 / transient 5xx | Bounded retries based on retry guidance, otherwise resumable error |
| Missing estimate | Reachability mode; no fabricated delay |
| Missing edge endpoint | Anonymous boundary warning; no unauthorized reference |
| Cycle | Mark cyclic component; do not run invalid DAG schedule |
| Storage write interruption | Preserve previous committed state; recover or clean stage |
| Duplicate run submission | Return matching authorized idempotent result; reject differing input |
| Source permission changed | Hide stored run/details until authorized reimport |
| Browser reload | Resume authorized operation/state only; no duplicate computation |

## 9. Security and privacy

- Threats: cross-tenant/object ID guessing, stale access, oversized JQL/inputs, link leakage, path injection, XSS in Jira content, export formula injection, accidental writes.
- Defenses: trusted resolver context, schemas, per-record authorization, user-scoped REST, explicit fields, safely escaped text, CSV injection-safe export, no untrusted HTML, request ceilings, sanitized errors, manifest audit.
- No user-level performance ratings or personnel recommendations. Bottlenecks are structural work dependencies and not measurements of personal value or actual skills.
- No app credentials in repo, no external egress in P0, log correlation IDs and safe summaries only.

## 10. UI information architecture

Project Overview → Import & Graph → Scenario Builder → Results → Recovery Comparison → Saved Runs.

Use a consistent graph legend: direct impact, propagated risk, unaffected, unknown boundary, completed. Provide textual labels/table, not just colors. Show scenario assumptions adjacent to metrics and link paths back to authorized Jira work items. The first view should support a real project's empty/loading/error states, not a hardcoded demo.

## 11. Verified documentation and deferred decisions

- Project page: https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-project-page/
- Jira REST search: https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/
- Forge Jira request auth: https://developer.atlassian.com/platform/forge/apis-reference/fetch-api-product.requestjira/
- Invocation and KVS limits: https://developer.atlassian.com/platform/forge/limits-invocation/ and https://developer.atlassian.com/platform/forge/limits-kvs-ce/
- Async event limits (future use): https://developer.atlassian.com/platform/forge/limits-async-events/

Open in Phase 0: exact Forge runtime, generated scaffold, final scopes, package versions, graph library, data cap, supported issue-link mappings and contest eligibility/deadline. These are deliberately not locked to speculative versions.

## Implemented subset

The implementation extends the Forge-native modular app with installation/site/account/project-keyed immutable snapshots and per-snapshot atomic indexes for scenario, recovery scenario, run and comparison history. KVS transactions make each value/index pair visible together; scoped locks serialize bounded catalog changes and expire to recover interrupted invocations. Every record carries schema/status/completion and content/input/integrity hashes with a 365-day TTL. Current local limits and resolver names are documented in API_CONTRACTS.md. Storage uses no KVS eventual-consistency query for history. Revalidation uses the current caller's Jira project and every issue in the snapshot before any stored detail, aggregate or export is returned. Explicit deletion removes child/index records transactionally; snapshot deletion requires no remaining references; expiry cleanup deletes at most ten children per call.

This is local source and mocked-storage evidence only. The `installContext`/`cloudId` resolver values, KVS transaction limits and TTL behavior, current Jira permission revalidation and tenant isolation have not been exercised in a live Forge installation; these gates remain DEFERRED to Phase 5. The engine remains one pure deterministic implementation, and the Jira adapter remains read-only.

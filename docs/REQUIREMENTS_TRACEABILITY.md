# Requirements Traceability

**Approved judging profile (20 December 2026):** the owner-approved session-only Codegeist scope is listed separately in [`JUDGING_RELEASE_SCOPE.md`](submission/JUDGING_RELEASE_SCOPE.md). It defers, but does not complete or change, FR-002 and FR-067/068. T-036 is live development evidence; CSV file and live denial tests remain pending. The original P0 rows below retain their full-product statuses.

**Judge-session candidate T-036 (20 December 2026):** local checks and existing-app development 2.4.0 deployment PASS; authorized live PLAT import, scenario and session reopen evidence recorded. FR-002 server-side context validation and FR-067/068 durable persistence remain PARTIAL in this session-only candidate. Live permission-denial isolation and actual CSV download remain unverified. The candidate has no function mapping or hosted storage calls; `storage:app` remains declared, and removal requires Forge `MAJOR_VERSION_RULE` approval. T-036's release-gate review keeps production blocked; see VERIFICATION and COST_CONTROL.

**Latest evidence validation (20 December 2026; base `d4526f6`):** owner-supplied official API response for Dec 1–19 reports 4.532500 GB-sec compute and 0.000005 GB logs; KVS arrays are empty. Numeric entries are retained as measured for query range; KVS is unquantified, and no exact capture/completeness cutoff exists. Added evidence classification and focused regression coverage. NFR-013 remains PARTIAL/BLOCKED for live preflight; no development deployment occurred. See T-034 in `docs/VERIFICATION.md` and `docs/COST_CONTROL.md`.

**Latest live preflight (19 December 2026; merged base `1ffc1b1`, hosted CI `50531671303` PASS):** owner-reported Console compute 4.0955/200000 GB-seconds (0.00204775%); other resources display zero but precise KVS/log counts are unavailable. Owner-stated one-hour lag produces only a derived 18:47:26.232Z lower bound; official docs describe a daily 12:00 UTC refresh and no API completeness watermark. Encrypted runtime monitor exists but cannot be validated offline against the parser. Preflight BLOCKED; authorized deployment held; no resolver/deploy/reinstall or ledger operation. NFR-013 PARTIAL and live page opening BLOCKED.

**Latest investigation checkpoint (19 December 2026; branch `dev/platform-engine/budget-guard-root-cause`, based on merged PR #14 `34ac1bc`):** owner reports development 2.3.0 `getContext` returned RESOURCE_BUDGET_BLOCKED; listSnapshots was not reached. No new live call/deploy/reinstall occurred. The configured usage snapshot is encrypted; its plaintext cannot be checked offline, and the runtime response does not distinguish parser from KVS reservation rejection. Local fixes address asynchronous stale TTL locks, missing manifest declaration for the lock entity, and stale-owner budget writes via an atomic lease-token check. Follow-up Forge lint passes, focused tests pass 16/16 and strict typecheck passes; prior full verification and 60/60 test result remain recorded. Fix is not deployed/live-verified, so the historical rejection is unresolved. NFR-013 remains PARTIAL; T-030 FAIL and T-031 local PASS. $0 policy and 80% stop remain mandatory.



Previous live acceptance checkpoint (19 December 2026; branch `dev/platform-engine/live-smoke-acceptance`, based on merged `origin/main` `48054fe`): existing application deployed once to development 2.3.0 and existing PLAT install is current. Owner-verified Console baseline provides one-app inventory and current usage values, but exact cutoff is absent. Official App Resource Usage API docs have no freshness watermark; Console reports up to one-hour delay, used as a conservative derived lower bound for preflight. The approved two-resolver smoke awaits one user page open; no post-deployment resolver call or usage reconciliation has occurred. The previous smoke ledger remains untouched.

Locally implemented subset remains PARTIAL where full product or live acceptance is pending; P1/P2 requirements outside completed local scope remain DEFERRED. Mocked browser evidence does not establish live Jira integration.

Phase 5A final local integration checkpoint (17 December 2026, based on merged `main` `6c32fde`): frontend and backend contracts are integrated locally; Jira/Forge/KVS live acceptance remains DEFERRED. Requirement IDs and priorities are unchanged.

Phase 5B bounded bootstrap (17 December 2026, branch `dev/platform-engine/phase-5b-cost-controls`): Forge development 2.0.0 is deployed and installed on the authorized Jira site; the app page was not opened and no resolver/Jira/KVS operation ran. The one-time exception is consumed. Owner reports zero post-install app counters and $0 current/forecast charges, but precise capture/data-through times and whole-space coverage are missing. The proposed two-call smoke budget and its scope assumption await explicit approval; normal live acceptance remains BLOCKED. The 80% limit remains mandatory; 10% is an operational target.

| ID | Priority | Status | Planned evidence | Actual evidence |
|---|---|---|---|---|
| FR-001 | P0 | PARTIAL | T-001, T-027, T-028, T-036 | Existing development 2.4.0 project page and authorized live PLAT context/import verified; broader external install remains untested |
| FR-002 | P0 | PARTIAL | T-001, T-036 | Direct bridge verifies current-user Jira project access, but candidate project context is not server-validated |
| FR-003 | P0 | DEFERRED | T-001 | Live authentication/consent deferred to final integration milestone |
| FR-004 | P0 | DEFERRED | T-001 | Live project permission acceptance deferred to final integration milestone |
| FR-005 | P0 | PARTIAL | T-002 | Parenthesized user JQL under mandatory trusted project scope; injection/scope mocks pass; live check deferred |
| FR-006 | P0 | PARTIAL | T-002 | Token pagination, repeated/missing token and 20-page/200-issue bounds covered; live throttling deferred |
| FR-007 | P0 | PARTIAL | T-002 | Jira field selection and mocked normalization test cover status/category, owner, type, priority, dates, parent and links; estimates/live Jira pending |
| FR-008 | P0 | PARTIAL | T-002 | Snapshot count, schema, hash and completeness metadata; live scope/time evidence deferred |
| FR-009 | P0 | PARTIAL | T-002 | Refresh creates immutable ID/hash and retains old versions; live Jira refresh deferred |
| FR-010 | P1 | DEFERRED | Define when prioritized | — |
| FR-011 | P0 | PARTIAL | T-003 | Stable issue IDs and deduplicated typed edges; mocked mappings pass |
| FR-012 | P0 | PARTIAL | T-003 | Outward/inward blocker direction normalized; adapter fixture passes |
| FR-013 | P0 | PARTIAL | T-003 | Parent hierarchy separate; external parent suppressed with boundary warning |
| FR-014 | P0 | PARTIAL | T-003 | Assignee reference or null; unassigned-active warning |
| FR-015 | P0 | PARTIAL | T-003 | Unknown links retained as non-propagating `other` with warning |
| FR-016 | P0 | PARTIAL | T-003, T-004 | External endpoint references omitted; count-only warning test passes |
| FR-017 | P0 | PARTIAL | T-003 | Local source/tests; live/full gate pending |
| FR-018 | P0 | PARTIAL | T-003 | `done` inactive; `new`/`indeterminate` active; mocked category test passes |
| FR-019 | P0 | PARTIAL | T-005 | React dependency graph renders authorized nodes, blocking arrows, impact states, legend and text details; T-023 browser mock PASS, live Jira pending |
| FR-020 | P0 | PARTIAL | T-005, T-023 | Search, status/impact filters, zoom, keyboard navigation, selection and issue evidence detail covered by mocked browser verification; pan/large live graph acceptance pending |
| FR-021 | P1 | DEFERRED | Define when prioritized | — |
| FR-022 | P1 | DEFERRED | Define when prioritized | — |
| FR-023 | P0 | PARTIAL | T-006 | Three-step snapshot/scenario review/run wizard calls existing resolvers; T-023 mocked workflow PASS; live project acceptance pending |
| FR-024 | P0 | PARTIAL | T-006 | Local source/tests; live/full gate pending |
| FR-025 | P0 | PARTIAL | T-006 | Local source/tests; live/full gate pending |
| FR-026 | P0 | PARTIAL | T-006 | Local source/tests; live/full gate pending |
| FR-027 | P1 | DEFERRED | Define when prioritized | — |
| FR-028 | P1 | DEFERRED | Define when prioritized | — |
| FR-029 | P1 | DEFERRED | Define when prioritized | — |
| FR-030 | P1 | DEFERRED | Define when prioritized | — |
| FR-031 | P0 | PARTIAL | T-006 | Form bounds and required targets are enforced; engine validates full scenario/calendar inputs; T-023 browser workflow plus engine regressions pass; live acceptance pending |
| FR-032 | P0 | PARTIAL | T-006 | Preview shows seeds, eligible count, warnings, structural risks and recommendations before save/run; T-023 mocked browser PASS |
| FR-033 | P0 | PARTIAL | T-006, T-023 | Optional working week/holidays and business-day arithmetic; scenario wizard exposes calendar assumptions and browser regression passes; live acceptance pending |
| FR-034 | P1 | DEFERRED | Define when prioritized | — |
| FR-035 | P0 | PARTIAL | T-007 | Pure engine consumes caller-supplied graph/scenario only; snapshot immutability regression passes |
| FR-036 | P0 | PARTIAL | T-007 | Baseline and scenario DAG schedules share durations/calendar; parallel merge and offsets tested |
| FR-037 | P0 | PARTIAL | T-007 | Owner/issue disruption seeds validated and classified once |
| FR-038 | P0 | PARTIAL | T-007 | Deterministic BFS follows explicit blockers and unique visited set |
| FR-039 | P0 | PARTIAL | T-007 | Diamond merge count and canonical shortest path tested |
| FR-040 | P0 | PARTIAL | T-008 | Conditional business-day schedule available only with complete active durations and DAG |
| FR-041 | P0 | PARTIAL | T-008 | Missing durations preserve exposure but withhold schedule; no fabricated values |
| FR-042 | P0 | PARTIAL | T-008 | Reachability retained for reachable/disconnected cycles; schedule withheld |
| FR-043 | P0 | PARTIAL | T-009 | Reordered graph and repeated runs produce stable outputs; full scenario acceptance pending |
| FR-044 | P0 | PARTIAL | T-009 | Sorted BFS tie-break yields traceable shortest path; more UI evidence pending |
| FR-045 | P0 | PARTIAL | T-009 | Direct and downstream sets/counts remain separate in engine results |
| FR-046 | P1 | DEFERRED | Define when prioritized | — |
| FR-047 | P1 | DEFERRED | Define when prioritized | — |
| FR-048 | P2 | DEFERRED | Define when prioritized | — |
| FR-049 | P0 | PARTIAL | T-010 | Results panel formats engine direct/downstream/unique metrics; T-023 golden browser flow PASS using existing engine through mock |
| FR-050 | P0 | PARTIAL | T-010 | Blast-radius denominator and percentage shown from engine metrics; T-023 golden browser flow PASS; live project data pending |
| FR-051 | P0 | PARTIAL | T-010, T-023 | Impact table exposes type, status, priority, direct/downstream filters and evidence path; browser regression passes; live data acceptance pending |
| FR-052 | P0 | PARTIAL | T-010 | Scenario results display reachability/timing caveat and limitations from engine output; T-023 browser PASS for golden scenario; broader cases pending |
| FR-053 | P0 | PARTIAL | T-010, T-021 | Deterministic owner-concentration and single-issue counterfactuals with path evidence; live/data-quality acceptance pending |
| FR-054 | P0 | PARTIAL | T-010, T-023 | Risk findings and scenario resilience score/formula caveat are displayed; mocked browser regression passes; live data acceptance pending |
| FR-055 | P0 | PARTIAL | T-010 | Deterministic recommendations and explicit capacity assumption shown; browser workflow uses existing recommendation resolver via test mock |
| FR-056 | P1 | DEFERRED | Define when prioritized | — |
| FR-057 | P1 | PARTIAL | T-021 | Bottlenecks sorted by modeled blast radius and lexicographic tie-break; broader UI and live acceptance pending |
| FR-058 | P1 | DEFERRED | Define when prioritized | — |
| FR-059 | P0 | PARTIAL | T-011, T-021 | Fresh frozen recovery variant and regression that source scenario remains unchanged; UI/persisted acceptance pending |
| FR-060 | P0 | PARTIAL | T-011, T-021, T-023 | Recovery UI selects a snapshot-visible alternative owner or abstract fallback per issue; mocked 80% to 10% workflow passes; capacity/availability and live authorization remain unverified |
| FR-061 | P0 | PARTIAL | T-011, T-021 | Persisted recovery and comparison use existing resolver contracts; T-023 golden browser result 80% to 10%, 70 pp; live acceptance pending |
| FR-062 | P0 | PARTIAL | T-021, T-023 | Deterministic fallback/dependency-review recommendations show evidence and assumptions; mocked browser integration passes; live acceptance pending |
| FR-063 | P1 | DEFERRED | Define when prioritized | — |
| FR-064 | P1 | DEFERRED | Define when prioritized | — |
| FR-065 | P1 | DEFERRED | Define when prioritized | — |
| FR-066 | P2 | DEFERRED | Define when prioritized | — |
| FR-067 | P0 | PARTIAL | T-012, T-022, T-036 | Legacy immutable persistence tests pass, but candidate stores scenarios/runs in view memory and cannot provide durable saved results |
| FR-068 | P0 | PARTIAL | T-012, T-022, T-036 | Legacy history contract is tested; candidate session reopen passes live while durable history and cross-session paging are absent |
| FR-069 | P0 | PARTIAL | T-012, T-013, T-022, T-036 | Candidate rechecks project/issue access as current user; live permission-denial and revocation isolation remain untested |
| FR-070 | P0 | PARTIAL | T-012, T-022 | Recovery variants and immutable comparisons persist on the same snapshot; full product acceptance pending |
| FR-071 | P0 | PARTIAL | T-012, T-022 | Child deletion, referenced-snapshot guard and bounded expiry cleanup tested locally; live KVS cleanup pending |
| FR-072 | P0 | PARTIAL | T-012, T-022, T-023, T-036 | CSV metadata is covered locally/mock; live UI reported export success but downloaded file contents and authorization are unverified |
| FR-073 | P1 | DEFERRED | Define when prioritized | — |
| FR-074 | P2 | DEFERRED | Define when prioritized | — |
| FR-075 | P2 | DEFERRED | Define when prioritized | — |
| FR-076 | P0 | PARTIAL | T-014, T-023 | Loading, empty, safe error and permission-denied views. Synthetic browser checks pass for denial without snapshot disclosure and the dedicated budget alert. Live Jira BLOCKED. |
| FR-077 | P0 | PARTIAL | T-014, T-020, T-023 | Same-payload retries retain create requestId. Idempotency regressions and synthetic workflow pass. Blocked startup makes one mock call with no automatic retry or polling over 60 simulated seconds. Live Jira BLOCKED. |
| FR-078 | P0 | PARTIAL | T-014 | Snapshot completeness/data warnings and scope helper displayed; synthetic browser fixture is clearly labeled; real Jira demonstration acceptance DEFERRED |
| FR-079 | P1 | DEFERRED | Define when prioritized | — |
| FR-080 | P2 | DEFERRED | Define when prioritized | — |
| NFR-001 | P0 | PARTIAL | T-004, T-013, T-022 | Scoped install/site/user/project tests and fail-closed saved reads pass locally; `npm audit --omit=optional` reports zero findings after compatible ProseMirror override; live isolation deferred |
| NFR-002 | P0 | PARTIAL | T-015, T-036 | Candidate does not use `storage:app`, but the scope remains. Forge lint requests `MAJOR_VERSION_RULE` approval to remove it; no approval/bypass or deploy was attempted. Live permission/consent acceptance remains partial |
| NFR-003 | P0 | PARTIAL | T-007, T-015, T-022 | Immutable snapshots/results, hypothetical-only overlays and read-only Jira source review pass; transport-spy/live acceptance pending |
| NFR-004 | P0 | PARTIAL | T-009, T-021 | Stable sorted risk/recommendation output and repeated-run regression pass |
| NFR-005 | P0 | PARTIAL | T-016 | Local source/tests; live/full gate pending |
| NFR-006 | P0 | PARTIAL | T-002, T-014 | Pagination bounds and transient 429/502/503/504 retry tests pass; live behavior deferred |
| NFR-007 | P0 | PARTIAL | T-016 | Node 24.24.0 + CLI 16.2.0 locally verified; runtime/KVS docs reviewed; deployment/Forge benchmark blocked |
| NFR-008 | P0 | PARTIAL | T-009, T-010, T-021 | Canonical risk paths, direct/downstream split, shared joins, conditional schedule limitation and assumptions are explicit |
| NFR-009 | P0 | PARTIAL | T-017 | Responsive layout, named controls, selected states, graph keyboard navigation/focus and reduced-motion support; T-023 browser PASS, assistive-technology review pending |
| NFR-010 | P0 | PARTIAL | T-018, T-021 | Recommendations state capacity assumptions and contain no personal suitability/performance scoring; broader product review pending |
| NFR-011 | P0 | PARTIAL | T-019, T-021, T-022, T-023, T-026, T-031, T-032 | Full check passed 59 unit/integration and 6 Playwright tests with lint, strict typecheck, audit, build and Forge compile; after adding one KVS concurrency case, `npm.cmd test` passes 60/60 and lint/typecheck pass again. Prior follow-up Forge lint, 16 focused tests and typecheck pass. Hosted CI for merged main run 50531671303 passed. Live Jira acceptance remains BLOCKED |
| NFR-012 | P0 | PARTIAL | T-019, T-021, T-022 | UI consumes existing resolver/domain contracts and pure preview helper; no duplicate simulation or backend; production build/typecheck pass |
| NFR-013 | P0 | PARTIAL | T-024-T-036 | T-036 Console observation reports low compute and USD 0 current/forecast but has delay and no completeness cutoff; displayed zeros are not exact totals. Candidate has no function/KVS/log path (source projection, not measurement), yet whole-space usage freshness is not certified. Production remains blocked; $0 and 80% stop unchanged. |

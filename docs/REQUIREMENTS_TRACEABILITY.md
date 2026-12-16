# Requirements Traceability

Locally implemented subset remains PARTIAL pending full acceptance/live integration; P1/P2 requirements outside completed local scope remain DEFERRED. No product-level VERIFIED claim.

Developer 1 Phase 4 local checkpoint (16 December 2026, successor of `2a23b46`): persistence/security regressions and existing connector/engine suite pass locally; live Forge/Jira authorization and storage acceptance remain DEFERRED. Requirements remain PARTIAL where product acceptance/UI/live evidence is incomplete. Five high-severity dependency audit findings remain open and block release; see VERIFICATION.

| ID | Priority | Status | Planned evidence | Actual evidence |
|---|---|---|---|---|
| FR-001 | P0 | DEFERRED | T-001 | Live registration/deployment/install deferred to final integration milestone |
| FR-002 | P0 | DEFERRED | T-001 | Live project context deferred to final integration milestone |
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
| FR-019 | P0 | PARTIAL | T-005 | Local source/tests; live/full gate pending |
| FR-020 | P0 | MISSING | T-005 | — |
| FR-021 | P1 | DEFERRED | Define when prioritized | — |
| FR-022 | P1 | DEFERRED | Define when prioritized | — |
| FR-023 | P0 | PARTIAL | T-006 | Local source/tests; live/full gate pending |
| FR-024 | P0 | PARTIAL | T-006 | Local source/tests; live/full gate pending |
| FR-025 | P0 | PARTIAL | T-006 | Local source/tests; live/full gate pending |
| FR-026 | P0 | PARTIAL | T-006 | Local source/tests; live/full gate pending |
| FR-027 | P1 | DEFERRED | Define when prioritized | — |
| FR-028 | P1 | DEFERRED | Define when prioritized | — |
| FR-029 | P1 | DEFERRED | Define when prioritized | — |
| FR-030 | P1 | DEFERRED | Define when prioritized | — |
| FR-031 | P0 | PARTIAL | T-006 | Validated disruption IDs/durations and optional calendar; edge-case tests pass; full acceptance pending |
| FR-032 | P0 | PARTIAL | T-006 | Local source/tests; live/full gate pending |
| FR-033 | P0 | PARTIAL | T-006 | Optional explicit working week/holidays and business-day arithmetic; UI configuration pending |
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
| FR-049 | P0 | PARTIAL | T-010 | Local source/tests; live/full gate pending |
| FR-050 | P0 | PARTIAL | T-010 | Local source/tests; live/full gate pending |
| FR-051 | P0 | PARTIAL | T-010 | Local source/tests; live/full gate pending |
| FR-052 | P0 | PARTIAL | T-010 | Local source/tests; live/full gate pending |
| FR-053 | P0 | PARTIAL | T-010, T-021 | Deterministic owner-concentration and single-issue counterfactuals with path evidence; live/data-quality acceptance pending |
| FR-054 | P0 | PARTIAL | T-010 | Local source/tests; live/full gate pending |
| FR-055 | P0 | PARTIAL | T-010 | Local source/tests; live/full gate pending |
| FR-056 | P1 | DEFERRED | Define when prioritized | — |
| FR-057 | P1 | PARTIAL | T-021 | Bottlenecks sorted by modeled blast radius and lexicographic tie-break; broader UI and live acceptance pending |
| FR-058 | P1 | DEFERRED | Define when prioritized | — |
| FR-059 | P0 | PARTIAL | T-011, T-021 | Fresh frozen recovery variant and regression that source scenario remains unchanged; UI/persisted acceptance pending |
| FR-060 | P0 | PARTIAL | T-011, T-021 | Snapshot-authorized alternative owner/fallback validated; hypothetical only; actual capacity/availability unverified |
| FR-061 | P0 | PARTIAL | T-011, T-021 | Same graph/disruption/calendar compared; absolute issue and percentage-point reduction; golden 80%→10%→70pp |
| FR-062 | P0 | PARTIAL | T-021 | Deterministic fallback and dependency-review suggestions with evidence paths and assumptions; UI acceptance pending |
| FR-063 | P1 | DEFERRED | Define when prioritized | — |
| FR-064 | P1 | DEFERRED | Define when prioritized | — |
| FR-065 | P1 | DEFERRED | Define when prioritized | — |
| FR-066 | P2 | DEFERRED | Define when prioritized | — |
| FR-067 | P0 | PARTIAL | T-012, T-022 | Immutable saved scenario/run/result persistence and idempotency regressions pass; Forge storage acceptance pending |
| FR-068 | P0 | PARTIAL | T-012, T-022 | Scoped snapshot/scenario/run/comparison history and retrieval implemented; UI reopen/history acceptance pending |
| FR-069 | P0 | PARTIAL | T-012, T-013, T-022 | Every resolver disclosure revalidates project and snapshot issue access; scoped install/site/user tests pass; live revocation/isolation pending |
| FR-070 | P0 | PARTIAL | T-012, T-022 | Recovery variants and immutable comparisons persist on the same snapshot; full product acceptance pending |
| FR-071 | P0 | PARTIAL | T-012, T-022 | Child deletion, referenced-snapshot guard and bounded expiry cleanup tested locally; live KVS cleanup pending |
| FR-072 | P0 | PARTIAL | T-012, T-022 | Saved run export is recomputed after authorization; UI and live Jira export acceptance pending |
| FR-073 | P1 | DEFERRED | Define when prioritized | — |
| FR-074 | P2 | DEFERRED | Define when prioritized | — |
| FR-075 | P2 | DEFERRED | Define when prioritized | — |
| FR-076 | P0 | PARTIAL | T-014 | Local source/tests; live/full gate pending |
| FR-077 | P0 | PARTIAL | T-014, T-020 | Local source/tests; live/full gate pending |
| FR-078 | P0 | PARTIAL | T-014 | Local source/tests; live/full gate pending |
| FR-079 | P1 | DEFERRED | Define when prioritized | — |
| FR-080 | P2 | DEFERRED | Define when prioritized | — |
| NFR-001 | P0 | PARTIAL | T-004, T-013, T-022 | Scoped install/site/user/project storage tests, current-access denial and fail-closed saved reads pass locally; live isolation deferred; dependency audit FAIL |
| NFR-002 | P0 | PARTIAL | T-015 + scope audit | Manifest read:jira-work + storage:app reviewed; Forge lint blocked by missing app ID; live least privilege pending |
| NFR-003 | P0 | PARTIAL | T-007, T-015, T-022 | Immutable snapshots/results, hypothetical-only overlays and read-only Jira source review pass; transport-spy/live acceptance pending |
| NFR-004 | P0 | PARTIAL | T-009, T-021 | Stable sorted risk/recommendation output and repeated-run regression pass |
| NFR-005 | P0 | PARTIAL | T-016 | Local source/tests; live/full gate pending |
| NFR-006 | P0 | PARTIAL | T-002, T-014 | Pagination bounds and transient 429/502/503/504 retry tests pass; live behavior deferred |
| NFR-007 | P0 | PARTIAL | T-016 | Node 24.24.0 + CLI 16.2.0 locally verified; runtime/KVS docs reviewed; deployment/Forge benchmark blocked |
| NFR-008 | P0 | PARTIAL | T-009, T-010, T-021 | Canonical risk paths, direct/downstream split, shared joins, conditional schedule limitation and assumptions are explicit |
| NFR-009 | P0 | PARTIAL | T-017 | Local source/tests; live/full gate pending |
| NFR-010 | P0 | PARTIAL | T-018, T-021 | Recommendations state capacity assumptions and contain no personal suitability/performance scoring; broader product review pending |
| NFR-011 | P0 | PARTIAL | T-019, T-021, T-022 | 46/46 tests plus lint, strict typecheck and production build pass locally; live Jira E2E deferred |
| NFR-012 | P0 | PARTIAL | T-019, T-021, T-022 | Strict TypeScript, additive persistence resolver contracts and single existing engine; live/full acceptance pending |

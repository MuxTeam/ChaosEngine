# Requirements Traceability

Locally implemented subset is PARTIAL pending full acceptance/live integration; P1/P2 are DEFERRED. No product-level VERIFIED claim. Update each row with evidence.

Developer 1 Phase 0 checkpoint (16 December 2026, unchanged source baseline `12da5e6`): local lint, 19 tests, strict typecheck/build and synthetic browser smoke pass. See VERIFICATION for commands. Live integration is DEFERRED by user until the final milestone. API_CONTRACTS records the six existing resolvers for Developer 2; counterpart review is pending. No requirement is promoted to VERIFIED by documentation or synthetic checks. Five high-severity dependency audit findings remain open; no Phase 1 work is included.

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
| FR-053 | P0 | MISSING | T-010 | — |
| FR-054 | P0 | PARTIAL | T-010 | Local source/tests; live/full gate pending |
| FR-055 | P0 | PARTIAL | T-010 | Local source/tests; live/full gate pending |
| FR-056 | P1 | DEFERRED | Define when prioritized | — |
| FR-057 | P1 | DEFERRED | Define when prioritized | — |
| FR-058 | P1 | DEFERRED | Define when prioritized | — |
| FR-059 | P0 | PARTIAL | T-011 | Local source/tests; live/full gate pending |
| FR-060 | P0 | PARTIAL | T-011 | Local source/tests; live/full gate pending |
| FR-061 | P0 | PARTIAL | T-011 | Local source/tests; live/full gate pending |
| FR-062 | P0 | MISSING | T-011 | — |
| FR-063 | P1 | DEFERRED | Define when prioritized | — |
| FR-064 | P1 | DEFERRED | Define when prioritized | — |
| FR-065 | P1 | DEFERRED | Define when prioritized | — |
| FR-066 | P2 | DEFERRED | Define when prioritized | — |
| FR-067 | P0 | MISSING | T-012 | — |
| FR-068 | P0 | MISSING | T-012 | — |
| FR-069 | P0 | PARTIAL | T-012, T-013 | Existing access-revalidation denial tests pass; saved-run/live revocation acceptance pending |
| FR-070 | P0 | PARTIAL | T-012 | Local source/tests; live/full gate pending |
| FR-071 | P0 | PARTIAL | T-012 | Local source/tests; live/full gate pending |
| FR-072 | P0 | PARTIAL | T-012 | Local source/tests; live/full gate pending |
| FR-073 | P1 | DEFERRED | Define when prioritized | — |
| FR-074 | P2 | DEFERRED | Define when prioritized | — |
| FR-075 | P2 | DEFERRED | Define when prioritized | — |
| FR-076 | P0 | PARTIAL | T-014 | Local source/tests; live/full gate pending |
| FR-077 | P0 | PARTIAL | T-014, T-020 | Local source/tests; live/full gate pending |
| FR-078 | P0 | PARTIAL | T-014 | Local source/tests; live/full gate pending |
| FR-079 | P1 | DEFERRED | Define when prioritized | — |
| FR-080 | P2 | DEFERRED | Define when prioritized | — |
| NFR-001 | P0 | PARTIAL | T-004, T-013 | Local hidden-boundary/scoped-key/access-denial tests pass; live isolation blocked; dependency audit FAIL |
| NFR-002 | P0 | PARTIAL | T-015 + scope audit | Manifest read:jira-work + storage:app reviewed; Forge lint blocked by missing app ID; live least privilege pending |
| NFR-003 | P0 | PARTIAL | T-007, T-015 | Existing immutability tests and user-scoped GET/read-only search review pass; transport-spy/live acceptance pending |
| NFR-004 | P0 | PARTIAL | T-009 | Stable sorted traversal and repeat/reordered-input regression pass |
| NFR-005 | P0 | PARTIAL | T-016 | Local source/tests; live/full gate pending |
| NFR-006 | P0 | PARTIAL | T-002, T-014 | Pagination bounds and transient 429/502/503/504 retry tests pass; live behavior deferred |
| NFR-007 | P0 | PARTIAL | T-016 | Node 24.24.0 + CLI 16.2.0 locally verified; runtime/KVS docs reviewed; deployment/Forge benchmark blocked |
| NFR-008 | P0 | PARTIAL | T-009, T-010 | Canonical paths, metric split, calendar assumptions and missing-data warnings in engine outputs |
| NFR-009 | P0 | PARTIAL | T-017 | Local source/tests; live/full gate pending |
| NFR-010 | P0 | PARTIAL | T-018 | Local source/tests; live/full gate pending |
| NFR-011 | P0 | PARTIAL | T-019 | 24/24 tests, lint/typecheck/build and synthetic Chrome smoke pass; real Jira E2E blocked |
| NFR-012 | P0 | PARTIAL | T-019 | Existing strict TypeScript/single-engine boundaries preserved; implemented API documented; live/full gate pending |

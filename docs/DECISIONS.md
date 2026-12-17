# Architecture decisions

| ID | Status | Decision | Rationale |
|---|---|---|---|
| ADR-001 | Proposed | Forge-native modular monolith with React/TypeScript | Jira-native integration; minimal infrastructure |
| ADR-002 | Proposed | Pure deterministic TypeScript simulation | Reproducibility and explainability; unit-testable independently |
| ADR-003 | Proposed | Immutable authorized snapshots, isolated overlays | No real Jira mutation and stable comparisons |
| ADR-004 | Proposed | User-scoped authorization and fail-closed saved-run access | Prevent unauthorized data exposure |
| ADR-005 | Proposed | Typed explicit blocker graph; no inferred delay without usable inputs | Avoid fabricated dependencies and timing |
| ADR-006 | Proposed | Bounded Forge-managed storage, no external service in P0 | Control costs, quota and complexity |
| ADR-007 | Adopted as planning rule | Feature branches, acceptance-gated PR merge and versioned release evidence | Preserve work and truthful delivery |
| ADR-008 | Deferred | Exact runtime, scopes, storage caps, graph library | Validate in Phase 0 rather than inventing versions |
| ADR-009 | VERIFIED locally; live BLOCKED | Preserve `nodejs24.x`, existing source and dependency graph during Phase 0; use isolated Node 24.24.0 and CLI 16.2.0 | Official manifest reference supports Node 24; local checks pass. Registration/site provisioning are explicitly deferred to the user; manifest lint cannot pass without a real app ID. |
| ADR-010 | VERIFIED source handoff; counterpart review pending | Document the six current resolver operations separately from target contracts | UI must consume actual `Envelope`, `Scenario`, `Snapshot` and result types without assuming run history, custom JQL or target error metadata exists. No API behavior changed. |
| ADR-011 | VERIFIED locally; Forge/UI acceptance pending | Compute structural counterfactuals and recommendations by reusing the deterministic simulation engine on the same authorized graph; return frozen, non-persisted recovery variants | Preserves one engine and immutable snapshot assumptions, bounds storage growth, makes every risk traceable, and avoids Jira writes or personnel suitability claims. |
| ADR-012 | Implemented locally; Forge acceptance DEFERRED | Use Forge KVS transactions for atomic immutable record/index commits, and installation-context + cloud + account + project hashed storage scope; expire data after 365 days with explicit bounded cleanup | Prevent partial records and cross-scope key collisions without external storage or dependence on eventually consistent queries. Live KVS isolation/limits remain unverified. |
| ADR-013 | Verified by local and hosted CI | Do not accept npm's proposed `@forge/bridge` 7.5.1 to 5.8.0 major downgrade; pin vulnerable transitive `prosemirror-view` to patched 1.42.3 using npm overrides | A clean install confirms both Atlaskit paths use 1.42.3; full audit reports zero findings, and hosted run 49994375852 passes. No forced bridge downgrade or security-check weakening. Live product/release gates remain separate. |
| ADR-014 | VERIFIED locally; live acceptance pending | Keep the Phase 5A frontend on existing resolver/domain contracts and exercise the workflow in Playwright through a Vite e2e-mode-only bridge mock | Preserves one backend and engine; browser evidence is explicit about its synthetic/mock boundary and production build contains no mock alias |

Update a decision only when new evidence or approved scope changes justify it; record the reason and impact.

Phase 0 platform references checked on 16 December 2026: [manifest/runtime](https://developer.atlassian.com/platform/forge/manifest-reference/), [project-page context](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-project-page/), [resolver context security](https://developer.atlassian.com/platform/forge/app-context-security/), [user-scoped Jira requests](https://developer.atlassian.com/platform/forge/apis-reference/fetch-api-product.requestjira/), and [KVS limits/isolation](https://developer.atlassian.com/platform/forge/limits-kvs-ce/). The documented 240 KiB KVS value ceiling exceeds the starter's 180,000-byte cap; this is a documentation review, not a live storage benchmark. ADR-008 remains open for actual installed scopes/limits and later graph-library selection.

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

Update a decision only when new evidence or approved scope changes justify it; record the reason and impact.

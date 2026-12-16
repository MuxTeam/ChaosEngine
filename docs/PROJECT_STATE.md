# Project State

- Target product version: v0.1.0 starter; no verified product release.
- Current checkpoint: Developer 1 Phase 2 local engine complete; live Forge registration, authentication, deployment, installation and Jira acceptance remain DEFERRED until final integration. Stop before Phase 3.
- Current local evidence (16 December 2026): Windows x64, isolated Node 24.24.0 / npm 11.20.0; lint, 33/33 tests (zero failed/skipped), strict typecheck and Vite production build PASS.
- Source: domain, pure engine, Jira adapter, scoped current snapshot storage, resolver wiring, React UI, export, CI configuration.
- Demo: 10 synthetic issues, 8→1 affected; blast radius 80%→10%, reduction 70 percentage points.
- Local performance: 1,000 nodes / 4,985 edges, 43.4 ms in the Node 24 checkpoint run (local Windows environment, not a Forge benchmark).
- Import: current project only, 200 issue cap, 180,000 byte snapshot cap, no partial import saved. One active snapshot per caller/project; full immutable history not yet implemented.
- Browser smoke: VERIFIED for the existing synthetic flow in headless Chrome 159.0.8154.58 against production Vite preview: load sample, 3 direct / 5 downstream / 80%, recovery 10% / 70-point reduction, CSV download, zero page errors. This does not establish installed Jira UI acceptance.
- Forge tooling: CLI 16.2.0 installed outside the repository; Node 24.24.0 matches preserved `nodejs24.x`. Official manifest reference confirms this runtime remains supported. Forge lint exits 1 because the manifest has no registered app ID; registration is DEFERRED to final integration.
- Live Jira integration: user-directed deferment. Registration, authentication, deployment, installation, authenticated caller/project context, consent, permission denials and cross-user/installation checks are DEFERRED to final integration. No Jira work items were accessed or mutated.
- Dependency audit: FAIL, five high-severity package findings from one ProseMirror paste-handling XSS advisory through `@forge/bridge`. Existing package/lockfile preserved; remediation needs a coordinated compatibility review. See VERIFICATION.
- Developer 2 handoff: API_CONTRACTS now distinguishes the six implemented resolver operations and actual DTO/envelope/validation from proposed APIs. Counterpart compatibility review is pending; no frontend edits or contract behavior changes.
- Team plan: two developers, platform/engine (Developer 1, proposed Mustafa) and product UI/quality (Developer 2); 8 business-day planning estimate. See ROADMAP revision 2. No FR status changed by planning.
- Phase 1 local complete: project-scoped optional JQL, response project-key verification, bounded pagination/retries, status/metadata/link/hierarchy normalization, data-quality warnings, and immutable schema-versioned content-hashed snapshot versions stored per caller/project/snapshot ID. Refresh preserves history; history-list and garbage collection remain future work.
- Phase 2 local complete: optional validated working calendar, UTC business-day calculations, baseline/disruption scheduling for all three disruption kinds, deterministic traceable preview, and conservative cycle/missing-duration schedule limits. Existing graph input remains supported; graph/snapshot input is not mutated.
- Next checkpoint: Phase 3 per ROADMAP. Live Forge/Jira checks remain DEFERRED until final integration. Resolve dependency advisory before release; it remains a release blocker.
- Git: existing `MuxTeam/ChaosEngine` repository fetched; clean starting `main` matched `origin/main` at `12da5e6a062e389d41ab9b11055dac14e266cdf9`. Documentation checkpoint uses `dev/platform-engine/phase-0`; final commit/push/PR status is recorded in its delivery report. Baseline hosted CI run 49771336583 completed successfully. No merge, tag or release is part of this checkpoint.
- Release: none. Source ZIP is a development package, not a deployed product.

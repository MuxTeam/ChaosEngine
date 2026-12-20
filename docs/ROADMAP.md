# Chaos Engine — Development Roadmap

## Production judge deployment — 20 December 2026

PR #19 merged at `05f42b1`; hosted CI 50641535717 passes. The existing app was deployed once to production as version 2.0.0 at `2026-12-20T15:07:58.445Z`; production is not installed or shared. Actual CSV file and separate-user permission-denial checks remain required in the private production stage before any public sharing. Preserve the $0 budget and 80% hard stop; see T-038 and `docs/submission/JUDGING_RELEASE_SCOPE.md`.

## Judge-session candidate — 20 December 2026

PR #18 merged at main `8963e83`; hosted CI 50638329496 passes. The candidate removes resolver mapping and implements direct user-scoped Jira access with in-view session history. Owner-approved Codegeist scope defers original FR-002 and FR-067/068 until after the hackathon without marking them complete. T-036 records authorized live PLAT workflows; actual CSV file and separate-user permission-denial checks are moved to the owner-authorized private production test stage before public sharing. The candidate manifest removes unused `storage:app`, reducing scopes to `read:jira-work`; Forge `MAJOR_VERSION_RULE` approval is required for deployment. Verify the source-based meter review and release gates in `docs/submission/JUDGING_RELEASE_SCOPE.md`.

## Phase 5B usage preflight update — 20 December 2026

The App Resource Usage API evidence validator distinguishes direct measurements, derived bounds, empty resource arrays and verified freshness. Existing app development 2.4.0 has since been deployed. No live Jira call or post-deploy usage reconciliation has occurred. The supplied evidence still lacks an exact completeness cutoff and KVS bounds; the attached patch Console observation is not independently verified. Live PLAT, production and sharing gates remain blocked. The 80% stop and $0 budget remain mandatory.
**Version:** 0.1.0 | **Roadmap revision:** 2 — Two developers | **Date:** 16 December 2026 | **Status:** Proposed allocation

## 1. Goal

Ship a working Forge-native Jira application demonstrating organizational chaos simulation, deterministic impact analysis and measurable hypothetical recovery. Prioritize depth and correct results over breadth or generic AI features.

The MVP will not change live Jira data. No standalone demo should be passed off as a real integration.

## 2. Suggested stack and boundaries

- TypeScript with strict typing; React Custom UI hosted within Forge; use a Jira project page module, subject to current module support.
- Forge resolver/service layer for Jira Cloud REST API access, authorization and storage; use the user's permitted context for imports.
- Pure TypeScript simulation library; no Forge/React dependencies in simulation math.
- Graph viewer: lightweight graph library (select after a small performance/compatibility test) plus table fallback.
- Forge-managed storage for scenarios and snapshots, subject to verified quota, size and access constraints.
- GitHub Actions: lint, typecheck, unit tests and build. Manual or configured deployment to authorized Jira development site.
- No Express, separate backend, external DB, vector store or external AI requirement in P0.

### Architecture

```
Jira Cloud project
  └─ Forge project page / React
       ├─ Scenario builder + graph + results
       └─ Forge resolver (authorization boundary)
            ├─ Jira adapter → Jira REST API / JQL
            ├─ Snapshot & scenario repository → Forge storage
            └─ Pure resilience engine
                 ├─ Normalize + validate graph
                 ├─ Baseline & disruption
                 ├─ Blast radius + conditional schedule
                 └─ Mitigation + explainable result
```

### Suggested initial repository structure

```
chaos-engine/
  manifest.yml
  src/
    resolvers/
    jira/
    domain/
    engine/
    storage/
    reporting/
  static/
    app/
  tests/
    fixtures/
    unit/
    integration/
    e2e/
  docs/
    FR.md
    ROADMAP.md
    ARCHITECTURE.md
    SIMULATION_MODEL.md
    VERIFICATION.md
  README.md
```

Adapt to actual Forge scaffold; avoid a second app, fake production data source or duplicated logic.

## 3. Two-developer execution plan

**Planning assumption:** two developers available in parallel; 8 business days from the existing source starter (16 person-days, not an official hackathon deadline). This is a working estimate; competition rules, permissions, team availability and live integration may change the schedule. No new requirement or MVP reduction is implied.

### Starting point

Developer 1 Phases 1–4 are complete locally. Developer 2's Phase 5A UI has been integrated on the final closure branch from merged `main` `6c32fde`: the existing React app uses the existing resolver contracts for JQL import, graph exploration, scenario preview/run, risk/recommendations, recovery comparisons, saved history and report export. Four Playwright browser tests cover the synthetic workflow, permission denial, calendar scenarios and mobile/keyboard behavior. Local and hosted CI pass; these checks are not Jira acceptance. Live Forge registration, authentication, deployment, installation, Jira permissions and KVS acceptance remain DEFERRED to Phase 5B.

The repository retains one Forge app, Jira adapter, domain model and simulation engine. The backend regression suite contains 46 tests; the final Phase 5A suite contains 4 browser tests. The ProseMirror advisory is remediated and hosted CI passes. Mock-only or locally integrated behavior is not live acceptance; live authorization/integration gates remain in VERIFICATION.
### Developer allocation

| | Developer 1 — Platform & Engine | Developer 2 — Product UI & Quality |
|---|---|---|
| Primary responsibility | Jira/Forge integration, permission checks, snapshot/run persistence, deterministic simulation and recovery algorithms | React UI, visual dependency explorer, scenario UX, results/mitigation visualization, reporting UX and integration acceptance |
| Exclusive primary ownership | `src/domain/`, `src/jira/`, `src/engine/`, `src/storage/`, `src/resolvers/`, `src/index.ts`, `manifest.yml`, `tests/engine.test.ts`, `tests/adapter.test.ts` | `static/app/` (except generated dist), `src/reporting/`, `tests/ui/` or existing equivalent, `tests/e2e/`, `docs/DEMO.md` |
| Final responsibility | Verified installed app, secure and accurate mathematical outcomes, no real mutations | User-facing acceptance, executable demo, documentation of limitations and usable submission presentation |

**Proposed assignment:** Developer 1 = Mustafa; Developer 2 = teammate (names/availability to confirm). Swap people if appropriate, but keep file ownership and interfaces distinct.

Shared files: `package.json`, `package-lock.json`, `tsconfig.json`, CI workflow, README, FR, ROADMAP, PROJECT_STATE, TRACEABILITY and VERIFICATION. Developer 1 coordinates shared-file edits and package/manifest changes; Developer 2 submits suggested changes through their PR or a coordinated exclusive edit. Both review affected contract changes. Do not independently edit a common lockfile on both branches; regenerate once after integration. Developer 2 owns CSV generation; Developer 1 owns resolver-side authorization and uses the reporting function.

### P0 ownership and requirements handoff

The primary owner delivers the acceptance evidence, while the counterpart supports needed API/UI integration. Every P0 FR has one named primary owner. FR definitions and priorities are unchanged; P1/P2 are deferred until all P0 gates are satisfied.

| Area | Developer 1 primary FRs | Developer 2 primary FRs | Joint boundary |
|---|---|---|---|
| Platform | 001–007, 009 | 008 | context, scope, import status and snapshot metadata |
| Graph | 011–018 | 019–020 | typed graph contract, blocker direction and coverage warning |
| Scenario | 024–026, 031, 033 | 023, 032 | typed scenario/validation, form and preview |
| Core | 035–045 | — | deterministic results, explanations and timing caveats |
| Risk | 053 | 049–052, 054–055 | metrics/SPOF backend and accurate display |
| Recovery | 059–060, 062 | 061 | recovery overlay, evidence recommendations and comparison UX |
| Storage/report | 067, 069–071 | 068, 072 | frozen authorized runs; history and safe export UI |
| Operational UX | — | 076–078 | resolver error envelope, retry behavior and real demo fixture |
| NFR | 001–007, 012 | 008–011 | test/security/accessibility reviews are joint duties |

Developer 1: 40 P0 FRs; Developer 2: 17 P0 FRs. Count alone is not effort: most core/adapter FRs have a locally tested starting implementation; Developer 2 must deliver graph, wizard, comparison, history, accessibility, E2E and submission UX. Rebalance only at checkpoint with explicit ownership transfer.

### Parallel schedule

| Day / phase | Developer 1 — Platform & Engine | Developer 2 — Product UI & Quality | Integration gate |
|---|---|---|---|
| Day 1 / v0.1.0 | Verify repository and baseline, register Forge only if needed, lint/deploy/install into authorized Jira dev site, validate project context/read scopes | Verify current sample and build, review existing UI and missing FRs, establish browser verification, prepare Jira fixture and initial UX plan; do not scaffold again | G1: actual project page opens, scope/identity validated; record blockers |
| Day 2 / v0.2.0 | Real project import, safely validated JQL, pagination, minimum fields, status/link/owner normalization, coverage & limits | Build graph explorer, legend, filters and issue detail/table from shared graph DTO; support missing boundary and loading/error states | Real imported graph renders through same adapter contract |
| Day 3 / v0.3.0 | Freeze snapshot/version semantics, complete seed/validation/baseline logic, deterministic reachability, conditional timing and calendar semantics | Scenario wizard, snapshot selection, disruption inputs, preflight/preview, explicit assumptions and invalid-input feedback | Golden fixture outputs match; wizard passes validated scenario to actual resolver |
| Day 4 / v0.4.0 | Verify exact impact paths, missing/cyclic timing, bottleneck/SPOF counterfactual analysis, mitigation overlay and deterministic recommendations | Results dashboard, direct/downstream indicators, traceable blast radius, timing caveats and before/after recovery UI | Engine and dashboard agree on original 80% and recovery 10%; do not mutate Jira |
| Day 5 / v0.5.0 | Implement immutable snapshot/run repository, idempotency, reauthorization, deletion, bounded persistence and report API | Saved run history, reopen/compare UI, safe export formatting and download; improve loading/retry/empty UX | Saved run survives refresh; revoked access denied; export matches authorized result |
| Day 6 / v0.5.0 RC | Integration security regression, permission isolation, read-only scope audit, Forge storage/invocation benchmark and limit handling | E2E browser tests against actual Jira fixture, graph usability, keyboard/accessibility, responsive layout, regression and error states | G2–G7 acceptance matrix; failed checks remain blocked, not silently waived |
| Day 7 / v1.0.0 RC | Fix open P0 backend defects; clean installation check; review UI PR and verify CI/release evidence | Fix P0 UI defects; perform complete real Jira rehearsal, write demo script, screenshots/video and submission draft | Cross-review both PRs, confirm P0 completeness and competition requirements |
| Day 8 / v1.0.0 candidate | Verify merged main, repeat live smoke and release gates; record actual version/commit/deployment | Final rehearsal and submission assets, limitations, installation steps and product presentation | G8: release/submission only if all mandatory checks pass and destination is authorized |

Day 8 is a buffer and submission-readiness milestone, not a promise that all work will be finished. If the platform cannot be installed on Day 1, Developer 1 prioritizes resolving the blocker; Developer 2 may write bounded UI/fixture tests against the agreed contracts but may not describe mock behavior as Jira integration.

### Contract and handoff workflow

- Before parallel feature work, both developers agree on current `src/domain/types.ts`, graph DTO, typed scenario/overlay, error envelope and implemented resolver subset. Record changes to API_CONTRACTS.md/DECISIONS.md.
- Developer 1 produces backend contracts and synthetic authorized fixtures; Developer 2 uses those contracts with one existing adapter/resolver path, not a fake parallel backend.
- Milestone handoff: exact commit hash, FR IDs, changed contract shape, fixture, real test output and blockers. Receiver confirms compatibility before extending work.
- No duplicate implementation of metrics in React. Results calculated by engine; UI only formats and visualizes them. No direct browser KVS/Jira authorization shortcut.
- Developer 1 verifies backend changes and Developer 2 verifies UX; each reviews the other's PR, then rerun combined local checks and live smoke when possible.
- New contract versions must land before dependent UI, preferably small backward-compatible PRs; do not rewrite the other person's work.
- Both developers update assigned requirement statuses, but one integration owner (Developer 1) merges shared docs and records the authoritative project state after gates.

### Git workflow for two developers

1. Both clone the same GitHub repository and sync the latest verified main; preserve user-owned changes and follow AGENTS.md.
2. Developer 1 works on `dev/platform-engine/<milestone>`; Developer 2 on `dev/product-ui/<milestone>`; no direct sprint commits to main.
3. Commit meaningful verified checkpoints, push feature branches and open PRs. Share contract PRs before dependent work. No force push/destructive rewrite.
4. Cross-review PRs and merge only through permitted branch protection after passing CI and required live checks. If relevant integration remains blocked, keep the PR open or explicitly label a non-release checkpoint as incomplete; never call it verified.
5. Synchronize both branches after each integration merge; resolve conflicts together, then rerun combined checks. No teammate file overwrite or duplicate dependencies.
6. Release owner: Developer 1 performs authorized version/Forge release steps once G1–G8 and mandatory requirements pass. Developer 2 verifies demo/video, user-facing docs and release evidence. Do not publish an unverified release.

### Stretch and post-hackathon

- Phase 6 (P1): only after all P0 gates. D1 group/multiple disruptions, capacity and multi-project backend; D2 richer scenario presets/comparisons/risk dashboards and visualizations.
- Phase 7 (P2): after hackathon; advanced probability, opt-in automation, Confluence and optional Rovo, subject to explicit scope and security review.

## 4. Golden end-to-end demo

**Fixture**: one Jira project with 10 active issues. Three directly owned by unavailable owner (A, B, C). Explicit blockers A→D→F, B→E→F, F→G→H. C is isolated; X/Y are unaffected. All 10 visible to the test user.

1. Import the project and display its dependency network.
2. Simulate the owner being unavailable for 5 working days.
3. Direct impact: A/B/C = 3; downstream D/E/F/G/H = 5; total 8/10; blast radius 80%; resilience 20/100.
4. Hypothetically reassign A and B to an available fallback with explicitly assumed sufficient capacity and keep C disrupted.
5. Under the reachability-only fixture model, direct impact C = 1; downstream = 0; total 1/10; blast radius 10%; resilience 90/100.
6. Show 70 percentage-point reduction in blast radius. Show exact paths and why F was counted once.
7. Save and export the comparison, then show that no actual Jira assignments changed.

This fixture uses risk/exposure, not measured productivity or a proven delivery-date forecast. For a delay demonstration, add a separate known-duration DAG with a hand-computed schedule and parallel merge.

## 5. Testing and release gates

| Gate | Required evidence |
|---|---|
| G1 — Platform | Forge deploy/install, project page opens, identity + scope checks |
| G2 — Data | Pagination, JQL validation, graph direction, missing data and tenant/user separation |
| G3 — Math | Golden chain/diamond outputs, stable reruns, cycle and empty handling, no double counting |
| G4 — Recovery | Original/recovery use same snapshot and assumptions, no live mutations |
| G5 — Storage | Saved result freeze, authorization recheck, deletion and idempotency |
| G6 — UX | Keyboard access, graph/table readability, export, loading/errors and demo run |
| G7 — Performance | Local engine and real Forge staging benchmark, documented limits and incomplete-snapshot behavior |
| G8 — Submission | Verified competition checklist, reproducible deploy, video and truthful limitations |

## 6. Prioritization rules

- Do not build P1/P2 until P0 integration, math and permission gates are closed.
- P1 order: group unavailability → multiple disruptions → capacity-aware recovery → cross-scenario comparison → multi-project support → other enhancements.
- Rovo is optional unless competition rules explicitly require it; use it for narrative summaries, never as a replacement for deterministic simulation.
- No automated Jira writes, AI-driven employee judgments, user-level productivity ranking or external infrastructure in the MVP.
- Scope changes must update FR IDs and acceptance criteria; do not silently mark partial work complete.

## 7. Risks and mitigation

| Risk | Mitigation |
|---|---|
| Jira links are incomplete | Show coverage and reachability only; do not invent dependencies. |
| Estimates/availability missing | Mark forecast unavailable or conditional; accept explicit scenario assumptions. |
| Permissions differ between runs/users | Validate current permissions, hide restricted identities and avoid sharing unrestricted snapshots. |
| Forge runtime/storage constraints | Test in Phase 0, cap imports, chunk or process asynchronously when needed. |
| Graph becomes unreadable | Focus/filter affected subgraph, use issue table and progressive detail. |
| Too much hackathon scope | Freeze P0 and eliminate unrelated infrastructure. |
| Demo depends on internet or deployment | Record actual working demo and use a prepared Jira development project; clearly label fixtures. |

## 8. First development assignment — parallel kickoff

**Developer 1:** inspect existing source and Git, obtain authorized Forge development access, confirm contest rules, run baseline checks and register/deploy existing manifest once if required. Verify actual project context, user-scoped data and permission failures. Update PROJECT_STATE/VERIFICATION and share contract/commit evidence.

**Developer 2:** inspect and run the existing UI/fixture without recreating it, identify missing P0 UI, prepare browser acceptance and real demo fixture. Coordinate any package/shared DTO change with Developer 1. Once the backend contract is agreed, begin the graph/data-state work; no claims of live integration until G1 passes.

Both: read AGENTS.md first, use the separate branches, stop at the milestone gate, and never mark existing partial FR as verified without evidence.

Technical reference: https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/

## Phase 5A final integration and security closure — 17 December 2026

The latest verified base is merged `main` `6c32fde`, including Developer 2 commits `9d2a504` and `b2b6adf`. The dedicated closure branch preserves one Forge app, one adapter, one domain model and one simulation engine. Final local gates and hosted CI run `49994375852` pass after a clean install: 46 unit/integration tests, 4 Playwright tests, lint, strict typecheck, production build and npm audit. The ProseMirror advisory is remediated with a compatible 1.42.3 override.

The synthetic Jira demonstration mapping and Phase 5B acceptance checklist are prepared in `docs/DEMO.md`. The site, project and app are not provisioned. Forge lint requires an app ID; no registration, deployment, installation or live Jira validation was performed. P0 requirements requiring live context or permissions remain PARTIAL/DEFERRED. PR creation is blocked by GitHub integration HTTP 403; use the manual link in VERIFICATION. Stop here until authorized Phase 5B access is available.

## Permanent $0 gate — effective 17 December 2026

The project owner set a strict $0 budget and explicitly accepted the registration checkbox, without authorizing paid use, overage, a subscription, or a payment method. The owner authorized and the team completed one bounded first development deployment (Forge 2.0.0) and installation at the Jira site before historical app metrics. The page was not opened and no app function/Jira/KVS operation ran. The bootstrap exception is consumed. The owner subsequently reported zero app resource counters and $0 current/forecast charges, but supplied no capture/data-through time or complete space-wide coverage; these observations are not independently verified and may reflect daily metric delay. A finite two-call project-page smoke budget is documented and awaits explicit approval of the budget and owner-reported scope assumption, or a timestamped whole-space snapshot; do not invoke the app before then. The <10% target is operational, not a hard gate; 80% remains mandatory. App-to-space association and consent transaction are not independently confirmed. A local resolver guard is implemented and tested, but no usage snapshot is configured; G1 is PARTIAL for deployment/install, and its project-page check plus G2–G8 remain pending their live gates. Synthetic and mocked checks do not satisfy live acceptance. See `docs/COST_CONTROL.md`; the $0 and 80% rules override the Phase 5B timeline and v1.0.0/hackathon milestones.

## Production readiness checkpoint — 19 December 2026

Forge CLI confirms the existing app's development 2.2.0 install and no production/staging installs; user-reported current console totals are not independently verified because the CLI cannot read Developer Space usage and no timestamped export was supplied. A local guard correction now validates the metrics cutoff separately from capture time. Live development smoke and production remain blocked because current usage cannot be reconciled and the installation-scoped ledger cannot enforce the aggregate 80% ceiling for multiple installs. Production deployment is withheld until monitoring and a bounded deployment/audience plan are verified.

Local gates for the guard correction pass: 56 unit/integration tests, 6 Playwright tests, lint, typecheck, audit, production build, Forge compile and Forge lint. Hosted CI runs `50502694625` and `50502970786` pass on the source and documentation checkpoints. The authorized two-call development smoke remains pending a single authenticated browser open; no production release or deploy. PR creation is blocked by HTTP 403 `Resource not accessible by integration`; see `docs/VERIFICATION.md` for the manual link.

## Final development acceptance preflight — 19 December 2026

PR #12 merged the resolver interop fix to `main` (`f2ff4b4`). The owner authorized one further development deploy and a two-resolver smoke, but the preflight did not find sufficiently fresh and complete usage evidence. PR #12 records 0.8005 GB-seconds compute, zero displayed KVS read/write usage and $0 charges/forecast without a metric cutoff or full MuxTeam app/resource inventory. Forge usage data refreshes daily; current headroom cannot be established from that report. Development remains at 2.2.0, no variables were changed, and no deploy/page open/resolver request occurred. Keep the gate closed pending a fresh sanitized whole-space snapshot; do not reset or reuse the prior smoke ledger. Production and release gates remain blocked.

## Previous Phase 5B bounded development checkpoint — 19 December 2026

Owner-provided Developer Console evidence at 17:31:34Z lists one MuxTeam app and reports 2.3225/200000 GB-seconds compute, zero other displayed counters, USD 0 current/forecast, no payment method, and an active hosting subscription with January 1 estimated bill USD 0. The exact metrics cutoff is absent. Official App Resource Usage API documentation exposes no freshness watermark or documented lag; the Console's stated maximum one-hour delay is used only as a conservative derived coverage lower bound (`16:31:34Z`), not an actual cutoff. The existing app was deployed once to development 2.3.0; the existing PLAT install is current. The already-authorized two-resolver page open is pending; no post-deployment app operation or production deploy has occurred. See VERIFICATION and COST_CONTROL. Phase 5B remains incomplete; production/release remain blocked.

## Budget guard defect investigation — 19 December 2026

Development 2.3.0 returned `RESOURCE_BUDGET_BLOCKED` from `getContext`; `listSnapshots` was not reached. The configured usage snapshot is encrypted and unavailable for offline parsing. Forge KVS TTL cleanup is asynchronous, so a stale `FAIL_IF_EXISTS` lock can outlive its logical lease; local fix and T-031 regression now use conditional custom-entity lock transactions. The full local suite passes, but the fix is not deployed and the exact historical runtime branch remains unverified. No additional live call, deployment, reinstall, smoke-ledger operation, or Jira mutation occurred. Phase 5B and production remain blocked.

## Post-PR #15 usage preflight — 19 December 2026

PR #15 is merged to `main` at `1ffc1b1`; hosted CI run `50531671303` passes. The owner-reported 19:47:26.232Z Console snapshot has 4.0955/200000 GB-seconds compute, but exact KVS/log amounts and `dataThrough` are unavailable. The owner's one-hour delay note conflicts with Forge's published daily 12:00 UTC refresh guidance. The development usage monitor is encrypted and cannot be checked against the parser without plaintext; no live resolver invocation is authorized in this step. T-033 is BLOCKED, so the authorized development deployment was held; do not open PLAT until a fresh complete usage snapshot and private parser validation satisfy the guard. Production remains undeployed.

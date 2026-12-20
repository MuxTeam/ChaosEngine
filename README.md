# Chaos Engine

> **Judge-session candidate (20 December 2026): development deployed, live acceptance pending.** Development 2.4.0 of the existing app is deployed. This build removes the function entry point and uses Forge bridge `requestJira` as the current user. The existing deterministic engine is unchanged; snapshots, scenarios, runs and comparisons are held only in the open browser view and can be exported to CSV. No hosted storage or Forge function is called by this build. The previously tested backend and its strict guard remain in the repository, but are not reachable from the candidate manifest. Production/sharing/live Jira acceptance and whole-space usage evidence remain pending.

> **Current release gate (20 December 2026): BLOCKED.** Main includes PR #17 usage evidence validation. This branch passes `npm.cmd run check` (75 unit/integration, 8 Playwright), Forge lint, and base hosted CI `50611059711`. Existing app development 2.4.0 is deployed. No live Jira call has been performed on this candidate. The supplied Console numbers remain patch-reported rather than independently verified; source has no Forge function/KVS/log path, but that is not usage evidence. Durable history/server-side context requirements remain partial. Do not production-deploy or enable sharing before live acceptance and all mandatory release gates. See `docs/VERIFICATION.md` and `docs/COST_CONTROL.md`.

**Atlassian Forge hackathon project — organizational resilience simulation for Jira Cloud**

Chaos Engine simulates hypothetical disruption to work, identifies cascades across dependencies, and measures the improvement of recovery options. It uses real Jira project data, not a generic chatbot or real fault injection.

> Status: v0.1.0 **Production readiness blocked**. Forge development 2.3.0 is installed on the authorized Jira site; production and staging are not deployed or installed. The configured usage monitor is encrypted and Forge CLI hides its value, so it cannot be independently parsed offline. The deployed 2.3.0 runtime result does not distinguish monitor validation from reservation errors; the PR #17 local changes add safe diagnostics. The stale-lock defect is fixed locally but not deployed. Live acceptance and aggregate multi-installation enforcement remain unresolved; see `docs/COST_CONTROL.md`.

## What the MVP does

1. Open Chaos Engine inside a Jira project.
2. Import permitted work items via validated JQL into an immutable snapshot.
3. Build a typed dependency and ownership graph.
4. Simulate an unavailable owner, delayed task or blocked task.
5. Calculate the direct and downstream blast radius, explain propagation and optionally model delays when inputs are adequate.
6. Compare a hypothetical recovery plan against the same disruption and snapshot.
7. Save and export authorized results.

Live Jira work items are read-only in the MVP. A hypothetical reassignment never becomes a real assignment.

## Documentation

| File | Purpose |
|---|---|
| [AGENTS.md](AGENTS.md) | Implementation instructions for developers and coding agents |
| [docs/FR.md](docs/FR.md) | 80 functional and 13 non-functional requirements |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Milestones, priorities, release gates and delivery plan |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture, components, data/security boundaries, error handling |
| [docs/SIMULATION_MODEL.md](docs/SIMULATION_MODEL.md) | Formal graph, disruption, recovery and conditional timing rules |
| [docs/API_CONTRACTS.md](docs/API_CONTRACTS.md) | Proposed resolver contract and domain types |
| [docs/VERIFICATION.md](docs/VERIFICATION.md) | Test cases and Phase 0–5 acceptance checks |
| [docs/PROJECT_STATE.md](docs/PROJECT_STATE.md) | Actual project state and next checkpoint |
| [docs/REQUIREMENTS_TRACEABILITY.md](docs/REQUIREMENTS_TRACEABILITY.md) | Requirement status and evidence tracking |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Verified changes and documentation revisions |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Architecture decisions and open choices |
| [docs/RELEASE_MANAGEMENT_POLICY.md](docs/RELEASE_MANAGEMENT_POLICY.md) | Git and release gates |
| [docs/DEMO.md](docs/DEMO.md) | Hackathon demo script and reproducible sample |
| [docs/COST_CONTROL.md](docs/COST_CONTROL.md) | Permanent $0 policy, Forge resource budgets, monitoring and stop gates |
| [fixtures/golden-project.json](fixtures/golden-project.json) | Synthetic graph and expected reachability results |

## Stack

- **Frontend:** React, TypeScript, Forge Custom UI
- **Backend:** Forge hosted resolvers, Jira Cloud REST API
- **Simulation:** framework-independent TypeScript graph engine
- **Storage:** Forge-managed KVS (bounded chunks, explicit authorization)
- **Testing:** TypeScript unit/integration suite, UI tests and real Jira development site smoke checks
- **CI:** npm lockfile, lint, typecheck, test, build

Do not add a dedicated external web server, DB, LLM service or second graph engine for the MVP.

## Local development (Node.js 24)

Extract the ZIP and open the folder containing package.json and manifest.yml.

```sh
npm ci
npm run check
npm run demo
npm run dev
```

Open the URL Vite prints (usually http://127.0.0.1:5173). Click **Load sample**, run owner alpha unavailable, select DEMO-A and DEMO-B, then compare recovery. The synthetic sample is explicit and works without a Jira account; the real import requires Forge. CLI and headless Chrome smoke checks verify the same engine's 80% → 10% blast radius and CSV download locally; they do not verify live Jira integration.

The `check` script runs lint, node:test tests, Playwright browser tests, `npm audit --omit=optional`, strict TypeScript checking and Vite production build. The committed lockfile is the canonical npm graph.

On Windows with script execution disabled, use `npm.cmd` and `forge.cmd`; no execution-policy change is needed. The final checkpoint used Node 24.24.0 and Forge CLI 16.2.0 outside the repository, preserving `nodejs24.x` runtime compatibility. The five high-severity transitive findings are remediated by a pinned `prosemirror-view` 1.42.3 override; the full npm audit and hosted CI pass. See [verification evidence](docs/VERIFICATION.md).

## Register and install in an authorized Jira development site

**Current gate:** development 2.4.0 has been deployed once; the existing Jira installation remains current. No browser acceptance call has run. The owner authorizes the $0 and 80% rules; actual resource counters for this deployment have not been reconciled. Do not repeat deployment or installation. Live PLAT acceptance needs an authenticated page open and current safe usage evidence. Production and sharing remain blocked.

1. Confirm official contest rules and current Forge runtime/quotas.
2. Use Node.js 24 and an Atlassian account with an authorized development site.
3. Install the Forge CLI and authenticate. Register the existing manifest only if it has no app ID and the registration agreement is explicitly authorized. Chaos Engine already has an ID; preserve it and do not register again.

```sh
npm install -g @forge/cli
forge login
npm ci
npm run build:forge
npm run build
forge lint
forge deploy
forge install
```

If an unregistered app needs registration, it writes the assigned app ID to manifest.yml; preserve that identity thereafter. Select Jira and the development site at install. If a repository already exists, preserve its history and existing valid app ID. Do not run forge create over these source files.

Forge CLI 16.2.0 is locally verified. `forge whoami` and `forge context` succeeded; context recognizes the app ID and confirms development deployment/installation. The CLI cannot independently read the app's Developer Space association with the current token. The attached patch's reported zero usage snapshot is not independently verified and predates this deployment; dashboard freshness and whole-space coverage are unknown. Live Jira acceptance remains **BLOCKED** because no authenticated browser operation occurred. Never substitute synthetic fixtures for successful live verification.

## Implemented source structure

```
src/domain/       TypeScript graph, disruption and result DTOs; validation
src/engine/       graph normalization, DAG detection, reachability, conditional timing
src/jira/         project JQL, bounded pagination, typed link mapping, access checks
src/storage/      scoped snapshot store and safe size cap
src/resolvers/    Forge resolver wiring, user-scoped Jira requests, scenario/compare/export
src/reporting/    formula-safe CSV export
static/app/       React project page and explicit sample mode
tests/            53 unit/integration and 4 mocked browser tests, including synthetic benchmark and cost guard
scripts/          CLI demonstration
.github/workflows CI check workflow (not run on GitHub yet)
```

## Starter limits and next step

- Current Jira project only, up to 200 visible issues; import refuses partial snapshots. Custom JQL/multi-project and resumable import remain future phases.
- One current snapshot per user/project, overwritten only on a successful new import. Immutable historical snapshots/run history and comprehensive storage lifecycle remain unimplemented.
- Reachability UI; conditional duration logic is testable in engine but real Jira estimate mapping/timing configuration remains pending.
- Dependency links shown as cards and table; advanced graph exploration and full accessibility acceptance remain pending.
- No actual Jira work-item mutations. Recovery overlays and counts are modeled only.
- Complete Phase 0 live deployment/auth checks, reconcile architecture contracts with implemented subset, then close FR in roadmap order.

## Two-developer roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md) revision 2 for eight-day parallel schedule, FR ownership, handoff gates and separate feature branches. Developer 1 owns platform/engine; Developer 2 owns product UI/quality. Start from the existing source rather than a second scaffold.

## First implementation prompt

> Read AGENTS.md and all docs. Inspect the existing source and run npm ci / npm run check before modifying anything. Preserve the verified local core. Register/install in the authorized Forge development site, verify project permission and Jira import, fix only Phase 0 integration blockers, update Project State, requirement traceability and verification, then follow the standard Git checkpoint workflow. Do not claim remaining P0 work is done or generate a duplicate engine.

## Official developer references

- [Forge getting started](https://developer.atlassian.com/platform/forge/getting-started/)
- [Jira project page module](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-project-page/)
- [Jira Cloud issue search](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/)
- [Jira request authentication](https://developer.atlassian.com/platform/forge/apis-reference/fetch-api-product.requestjira/)
- [Forge invocation limits](https://developer.atlassian.com/platform/forge/limits-invocation/)
- [Forge KVS limits](https://developer.atlassian.com/platform/forge/limits-kvs-ce/)

Check live platform and contest rules in Phase 0; quotas and templates may change.

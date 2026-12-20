# Chaos Engine

> **Judge-session candidate (20 December 2026): development acceptance recorded; production blocked.** Existing app development 2.4.0 completed authorized PLAT import, issue-delay and owner-outage workflows with saved in-session comparison/reopen. The manifest has no function entry point or hosted-storage path and the UI uses Forge bridge `requestJira` as the current user. History exists only in the open browser view. The unused `storage:app` scope remains because removal triggers a major-version approval. Actual CSV download, permission-denial isolation, external installation, durable history and server-side context validation remain unverified or out of scope; FR-002 and FR-067/068 remain PARTIAL.

> **Current release gate (20 December 2026): BLOCKED.** PR #18 hosted CI runs `50635404833` and `50636868086` PASS; live development workflows are recorded. The open-view architecture still fails explicit P0 FR-002 and FR-067/068 durability/server validation criteria; live permission-denial and downloaded CSV checks are also pending. Console usage reports a delayed display without completeness cutoff, although this manifest has no function, KVS, or log operation path. Do not merge as a completed P0 release or deploy production until those gates are resolved through the authorized workflow. See `docs/VERIFICATION.md` and `docs/COST_CONTROL.md`.

**Atlassian Forge hackathon project — organizational resilience simulation for Jira Cloud**

Chaos Engine simulates hypothetical disruption to work, identifies cascades across dependencies, and measures the improvement of recovery options. It uses real Jira project data, not a generic chatbot or real fault injection.

> Status: v0.1.0 **Production readiness blocked**. Existing Forge app development 2.4.0 is installed on the authorized Jira site; PR #18 records limited live PLAT acceptance. This direct-bridge candidate has no function/KVS/log route and requests only `read:jira-work`. It does not meet durable history or server-side project-context P0 requirements; live permission-denial and actual CSV-download checks remain outstanding. Usage metrics have no exact completeness cutoff. See `docs/VERIFICATION.md` and `docs/COST_CONTROL.md`.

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

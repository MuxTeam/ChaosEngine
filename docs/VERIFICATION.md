# Verification and acceptance plan

**Status:** Phase 5A local gates and hosted CI pass. Phase 5B remains BLOCKED: owner authorized the registration checkbox, and the manifest app ID is recognized by Forge CLI, but app-to-space/consent verification and current whole-space/per-resource usage monitoring are incomplete. No deployment, installation or live Jira test has run. See dated evidence below.

| Test ID | Coverage | Expected result | State |
|---|---|---|---|
| T-001 | FR-001–004 | Installed app opens inside permitted Jira project; server validates user/project context | DEFERRED by user to final integration milestone |
| T-002 | FR-005–009 | Valid JQL and pagination; malformed query rejected; immutable refresh | Pending |
| T-003 | FR-011–018 | Correct link direction; no propagation via hierarchy/unrelated links; completed excluded | Pending |
| T-004 | FR-016, NFR-001 | Restricted endpoint creates anonymous boundary; no identifier leaks | Pending |
| T-005 | FR-019-020 | Graph search/zoom/selection; keyboard graph navigation | PARTIAL - Playwright confirms graph rendering, search/filter, issue detail/evidence and keyboard navigation using mocked resolver data; no live Jira |
| T-006 | FR-023-026, 031-033 | Valid disruption and calendar inputs; invalid IDs/durations rejected | PARTIAL - local engine regressions pass; wizard exposes disruption/calendar inputs; T-023 browser workflow covers issue delay, issue block and calendar assumptions |
| T-007 | FR-035–039 | Chain, diamond, disconnected nodes; unique blast radius, no mutations | PARTIAL — synthetic engine regression passes |
| T-008 | FR-040–042 | Correct simple DAG dates; missing duration and cycles prevent unsupported forecast | PARTIAL — synthetic calendar/DAG regression passes |
| T-009 | FR-043–045 | Stable result across repeated runs; evidence paths, distinct direct/indirect | PARTIAL — deterministic regression passes |
| T-010 | FR-049-055 | Golden fixture 3 direct, 5 downstream, 8 total, 80%, resilience 20; risk evidence | PARTIAL - local engine fixture/regressions and mocked browser risk/recommendation display pass; live Jira pending |
| T-011 | FR-059-062 | Recovery fixture 1 direct, 0 downstream, 1 total, 10%, resilience 90; immutable variant and recommendations | PARTIAL - local golden comparison/regressions and mocked browser 80% to 10%, 70 pp comparison pass; live Jira pending |
| T-012 | FR-067-072 | Save/reopen immutable run, scope revalidation, delete, authorized export | PARTIAL - local persistence tests and mocked browser save/reopen/recovery/export pass; live Forge authorization/KVS acceptance DEFERRED |
| T-013 | FR-069, NFR-001 | Cross-user/tenant object access denied, revoked read access hides saved metrics too | PARTIAL — caller/site/install/project scope and permission-denial unit coverage pass; live revocation/isolation DEFERRED |
| T-014 | FR-076-078 | Empty scope, invalid links, 401/403/429, import limit, retry and fixture | PARTIAL - permission denial, empty state and synthetic fixture shown in T-023; Jira API rejection/retry/limits covered by adapter regressions; live Jira acceptance pending |
| T-015 | NFR-003 | Manifest no Jira write scopes; transport spy detects no issue-mutating endpoints | Pending |
| T-016 | NFR-005/007 | Benchmark 1,000 nodes / 5,000 edges; validate actual Forge cap separately | Pending |
| T-017 | NFR-009 | Keyboard controls, text graph alternative, contrast, screen-reader labels | PARTIAL - Playwright verifies keyboard graph navigation, selected-state labels, labeled controls and responsive view; assistive-technology review pending |
| T-018 | NFR-010 | No employee performance/skill inference, no sensitive enrichment | Pending |
| T-019 | NFR-011/012 | Unit, integration, UI smoke, lint, typecheck, build; single engine | PARTIAL - 46 unit/integration tests, 4 mocked browser tests, lint/typecheck/build pass; live Jira acceptance DEFERRED |
| T-020 | FR-077 | Interrupted staging, reload, repeated request ID; no duplicate completed runs | Pending |
| T-021 | FR-053, FR-057, FR-059–062, NFR-004/008/010/011/012 | Owner concentration, bottlenecks, shared paths, recovery validation/immutability, independent disruptions, deterministic recommendations | PASS locally; full product/live acceptance pending |
| T-022 | FR-008/009, FR-067–072, NFR-001/003/007/011/012 | Immutable versioned snapshots; scenario/run/recovery/comparison persistence; idempotency; atomic interruption recovery; scoped access; permission revocation; cleanup/deletion and bounds | Phase 4 local tests PASS; live Forge/KVS acceptance DEFERRED |
| T-023 | FR-019/020/023/032/049-055/061/068/072/076-078, NFR-009/011/012 | Mocked browser workflow: import, graph, scenario preview/run, recovery, saved history, report download, denial, mobile/keyboard | PARTIAL - Playwright 4/4 PASS in local Chrome; bridge responses are mocked and do not verify Jira, Forge storage or live permissions |
| T-024 | NFR-013 | Verify official current monthly allowances; capture fresh MuxTeam Developer Space aggregate usage and all-app resource usage; conservatively project live tests below 10% of every applicable allowance and reconcile immediately afterward | BLOCKED - owner-reported $0 extra/forecast charges, no paid subscriptions/payment method, and first-app status; no independent evidence, exact check time, or per-resource usage counters. |
| T-025 | NFR-013 | Verify usage alerts and demonstrate stop gates at 50%, 70%, 80%; test projected-operation ceiling and fail-closed behavior when monitoring is stale/unavailable | BLOCKED - Forge native alerts are fixed at 50/75/90/100%; custom 70%/80% thresholds are not supported in current docs. Alert delivery requires app assignment and consent. No project-specific alert delivery or live monitor is verified. |
| T-026 | NFR-013 | Local resource guard rejects missing/stale/incomplete monitor, any projected resource at 80%, malformed ledger and concurrent reservation; repeats and higher observed baseline remain conservative | PASS locally: 7 targeted Node tests. Does not verify Forge KVS isolation, dashboard counters, usage alerts or no-overage behavior in a live site. |
| T-027 | NFR-013 | Preserve and verify the single registered app identity; validate manifest; inspect development deployment/install state without running app code | PARTIAL: `forge context` recognizes app ID `ari:cloud:ecosystem::app/f89eb61b-1333-49c1-a8ab-9a5f8a5f5ec9`; `forge lint` PASS; `forge deploy list --environment development --json --non-interactive` returned `[]`; context reports not deployed/not installed. MuxTeam is listed, but the app's Developer Space association and remote consent event could not be read with this token. |
| T-028 | NFR-013 | One-time owner-authorized bootstrap deploy/install is limited to development and the confirmed Jira site; no app function, resolver, Jira, KVS, or log-producing code is invoked; then request actual usage monitoring | AUTHORIZED / PENDING: Forge context showed no development deployment/install; owner explicitly authorized one deployment and installation before historical metrics. Bootstrap estimate is zero app-function, KVS, Jira and log activity because no module executes during deploy/install and no automatic triggers exist. Actual operations and post-install usage review remain pending. |

## Negative and edge cases

- Directed link inversion, duplicate work item links, diamond join, cycle + disconnected cycle, self-loop, empty graph, completed seed and inaccessible node.
- Missing estimates, story points mistakenly considered days, invalid day duration, nonfinite values, unknown time zone.
- JQL scope escape, manipulated caller ID, guessed snapshot/run ID, revoked permission, cross-installation record access.
- Interrupted paginated import, rate limits, corrupted chunk/hash, oversized result, stale snapshot, retry with identical/different payload.
- Reassignment cannot clear an unrelated issue-specific block, and never writes to Jira.
- HTML/CSV malicious work item value, incomplete export and inaccessible links.

## Evidence template

```
Milestone:
Commit / branch:
Environment / Jira site (safe alias):
CLI/package versions:
Commands:
Test summary:
Live app installation and scope results:
Observed measurements:
Failures / not tested:
Known limitations:
Next action:
```

Link verification output to FR IDs and never record real secrets, raw private work data or authorization tokens. The fixture is synthetic; it does not establish real Jira compatibility.

## Imported starter verification — 16 December 2026

Historical evidence supplied with the starter; the Phase 0 rerun below supersedes its environment and Git/browser/tooling status.

Node 24.24.0 / npm 11.21.3; npm dependency installation completed with lockfile.

| Check | Result | Evidence |
|---|---|---|
| npm run lint | PASS | ESLint exited 0 |
| npm test | PASS | 19/19 tests; zero skipped or failed |
| npm run build | PASS | strict TypeScript check plus Vite production build |
| npm run demo | PASS | Original 8/10 impacted and 80%; recovery 1/10 and 10% |
| local benchmark | PASS | 1,000 nodes / 4,985 edges, 11.5 ms on this run |
| Browser smoke | BLOCKED | Chromium launcher exists but binary missing; no visual/runtime claim |
| Forge lint/register/install/deploy & actual Jira tests | BLOCKED | no registered Forge app/site credentials or installed CLI in this environment |
| Git / hosted CI | NOT RUN | no repository remote specified |

Tests cover actual local engine and adapter functions with synthetic data: chain/diamond, cycle, missing duration, parallel timing, unknown links, completed issues, invalid values, independent block, CSV, pagination, project scope, scoped storage and reauthorization logic. The Jira API adapter uses injected test responses; live access, cross-user and cross-installation effects must be confirmed on Jira. No live work items were mutated.

Storage: pre-source document package 36,956 bytes; dependency installation and build are temporary and excluded from archive/Git. Source package ships lockfile but no node_modules, dist, private data or credentials.

## Developer 1 Phase 0 local checkpoint — 16 December 2026

**Phase 0 local checks VERIFIED; live G1 DEFERRED by user to final integration milestone.** User confirmed that the app has never been registered and no development site exists. User will authenticate Forge and provision the site manually and explicitly requested preservation of source and manifest. No registration, deployment, installation or live Jira claim is made. Developer 1 Phase 1 is active.

Environment: Windows 10 x64 / PowerShell. Starting clean `main` matched fetched `origin/main` at `12da5e6a062e389d41ab9b11055dac14e266cdf9`; branch `dev/platform-engine/phase-0` starts there. Application source, manifest, package/lockfile, tests and frontend remain unchanged. Initial host Node 26.13.1 / npm 11.20.0 also passed `npm.cmd run check`; final gate used isolated Node 24.24.0 matching `nodejs24.x`. No execution-policy change was needed; Windows `.cmd` shims avoid blocked `.ps1` wrappers.

Tooling setup outside Git:

- `npm.cmd install -g @forge/cli@latest`: exit 0, installed CLI 16.2.0; no repository dependency change. `forge.cmd --version`: exit 0 on Node 24.
- Downloaded the official Node 24.24.0 Windows x64 ZIP and compared SHA-256 with `https://nodejs.org/dist/v24.24.0/SHASUMS256.txt`: `97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc`, matched. Extracted under `%LOCALAPPDATA%/ChaosEngineTools/node-v24.24.0-win-x64`; did not replace system Node. Prepend that directory to the current process PATH to reproduce the final gate.
- Forge's first non-interactive invocation requested a usage-analytics setting; `forge.cmd settings set usage-analytics false` completed successfully. Retried lint without changing the manifest.

| Command / check | Exit | Result / evidence |
|---|---|---|
| `npm.cmd ci` | 0 | 226 packages installed from the unchanged canonical lockfile; five high-severity audit findings; iframe-resizer postinstall approval warning retained, no blanket approval |
| `npm.cmd run check` under Node 24.24.0 / npm 11.20.0 | 0 | Existing lint PASS; 19/19 tests PASS, zero failed/cancelled/skipped/todo; `build` runs strict `tsc --noEmit` then Vite 8.4.4 production build, 155 modules |
| Existing synthetic benchmark in `npm test` | 0 | 1,000 nodes / 4,985 edges / 43.4 ms, under the 2 s local target; not a Forge invocation benchmark |
| `npm.cmd run demo` under Node 24 | 0 | Synthetic original: 3 direct, 5 downstream, 8/10 impacted, 80%; recovery: 1/10, 10%; reduction 7 issues / 70 percentage points |
| `forge.cmd --version` under Node 24 | 0 | 16.2.0 |
| `forge.cmd lint --non-interactive` under Node 24 | 1 | BLOCKED: `Invalid app details in the manifest.yml file. Register your app by running forge register.` No fabricated ID or successful manifest-validation claim |
| Registration / development deploy / install / real Jira auth and permissions | — | DEFERRED by user until final integration; no live site, app ID, deployment version or installation evidence exists |
| `npm.cmd audit --json` | 1 | FAIL: 5 high package findings, 0 critical, from ProseMirror paste-handling XSS below; graph preserved |
| Synthetic browser smoke against production preview | 0 | Headless Chrome 159.0.8154.58; sample → 3 direct / 5 downstream / 80% → fallback on DEMO-A/B → 10% recovery / 70-point reduction → CSV containing DEMO-C; zero page errors |
| `git diff --exit-code -- src static tests manifest.yml package.json package-lock.json` | 0 | No application, frontend, test, manifest or dependency changes |

Browser reproduction: `node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort`, then run `%LOCALAPPDATA%/ChaosEngineTools/browser-smoke/smoke.cjs` with Node 24. The temporary harness uses `playwright-core` installed outside the repository and existing `C:/Program Files/Google/Chrome/Application/chrome.exe`; it clicks Load sample, Run simulation, DEMO-A/B checkboxes, Compare recovery and Export impact CSV, asserting the values in the table. The browser harness/downloads are local generated verification artifacts, not app dependencies or Jira evidence. No installed-project browser, visual/accessibility acceptance or consent flow was tested.

Security/source review: both Jira call sites use `api.asUser().requestJira` with safe routes. Project GET and enhanced JQL search POST are read-only; manifest scopes are exactly `read:jira-work` and `storage:app`. No `asApp()` fallback or Jira issue mutation is present. Run/compare/export recheck project access and every snapshot issue before disclosing results/aggregates. Caller/project storage keys and missing-access denial have existing injected tests. KVS installation isolation and authenticated context require live verification; a source review is not T-001/T-013/T-015 completion.

Dependency risk: npm identifies [GHSA-c8x8-7fp4-3x9w](https://github.com/advisories/GHSA-c8x8-7fp4-3x9w), paste-handling XSS in `prosemirror-view <1.42.3`, through `@atlaskit/editor-prosemirror`, `@atlaskit/adf-schema-generator`, `@atlaskit/adf-schema` and direct dependency `@forge/bridge`. The five findings represent the affected chain, not five independent advisories. npm proposes a major downgrade to bridge 5.8.0; no force fix/downgrade was applied. Applicability and a compatible remediation remain unresolved and require shared dependency/UI review before release acceptance.

Platform review: official [manifest/runtime](https://developer.atlassian.com/platform/forge/manifest-reference/) supports the preserved Node 24 runtime; [project page](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-project-page/) documents project key/id context; [context security](https://developer.atlassian.com/platform/forge/app-context-security/) distinguishes resolver context from mutable browser context; [Jira requests](https://developer.atlassian.com/platform/forge/apis-reference/fetch-api-product.requestjira/) document user-scoped behavior; [KVS limits](https://developer.atlassian.com/platform/forge/limits-kvs-ce/) document installation isolation and a 240 KiB raw value cap. The starter keeps its lower 180,000-byte cap and 200-issue import cap. Documentation review does not verify actual installed permission scopes, payload sizes, invocation duration or storage behavior. Contest identity/rules/deadline were not supplied and remain unverified; no eligibility claim.

Git/CI: canonical baseline push workflow [49771336583](https://github.com/MuxTeam/ChaosEngine/actions/runs/49771336583) was queried and completed successfully. This is baseline evidence, not evidence for a future checkpoint commit. Checkpoint delivery uses a normal feature-branch push and draft PR; G1 and counterpart review remain outstanding, so no merge/release. Final delivery records actual commit/PR/CI results. `git diff --check` is required again on the staged checkpoint.

Storage baseline: 38 tracked files / 264,136 bytes; total workspace including `.git` 395,726 bytes before installation. First post-verification measurement: 38 tracked files / 276,252 bytes (before this final evidence/traceability text); workspace 152,861,926 bytes, including ignored `node_modules` 152,203,349 bytes and production dist 250,243 bytes. Dependency/build growth is local generated output; it is excluded from Git. Final staged source size and large-file review are recorded with delivery. Toolchain/browser harness are outside the workspace. No user files, releases or private Jira records were deleted or generated.

Next action: after the user authenticates and supplies the development site/project, register this existing app once, preserve the issued ID, rerun Forge lint, deploy/install explicitly into development, record app/environment/version and test project context, caller identity/consent, permitted reads, forbidden project/issue access, revoked saved-data access and cross-user/installation isolation. Resolve the dependency risk and obtain Developer 2 compatibility review. Remain at Phase 0 until G1 has real evidence.

## Developer 1 Phase 1 local acceptance

Node 24.24.0 / npm 11.20.0, Windows x64.
pm.cmd run check: PASS (ESLint, 24/24 tests with zero skipped/failed, strict TypeScript, Vite production build). Tests include grouped project-scoped JQL, malicious/oversized/control/order clauses, cross-project result rejection, transient retry/backoff vs non-retryable authorization, Jira metadata/status normalization, pagination/import caps, and canonical snapshot hashes/version retention. git diff --check: PASS. Live Jira integration remains DEFERRED.
pm audit remains FAIL with five high findings under @forge/bridge; no dependency changes made. This is a release blocker pending compatible remediation/security review.

## Developer 1 Phase 2 local simulation checkpoint

Environment: Windows x64, isolated Node 24.24.0 / npm 11.20.0. Run `npm.cmd run check` with Node 24 on PATH. Phase 2 adds calendar and preview to the existing pure TypeScript engine only; no dependency, lockfile, manifest, resolver operation or frontend file changed. Existing graph/scenario calls remain valid because calendar is optional.

Coverage: linear owner-unavailability and issue-blocked propagation; diamond branching/merge unique counts and deterministic path tie-break; disconnected cycles preserve reachability but withhold scheduling; existing cycle, completed, unassigned, missing-duration, independent recovery, reordered-input and 1,000-node/4,985-edge benchmark assertions remain active. New tests cover weekend plus holiday arithmetic, calendar-aware issue delay, owner-unavailable and blocked releases, scenario preview/validation, malformed calendar input and non-mutating versioned snapshot graph input.

Final `npm.cmd run check` on Node 24.24.0 / npm 11.20.0: PASS; ESLint PASS; 33/33 tests PASS, zero failed/cancelled/skipped/todo; strict TypeScript PASS; Vite production build PASS (155 modules); `git diff --check` PASS. Existing 1,000-node / 4,985-edge test benchmark measured 20.4 ms in this run. Live Jira/Forge acceptance remains DEFERRED. UI calendar controls and an additional resolver preview operation are outside this Developer 1 engine checkpoint. No live Jira verification or release readiness is claimed.

## Developer 1 Phase 3 local risk and recovery checkpoint

Environment: Windows x64, isolated Node 24.24.0 / npm 11.20.0. Implementation extends the existing deterministic engine; no dependency, lockfile, manifest or frontend file changed. Five additive resolver operations are documented; all use the existing authorized-snapshot helper and `Envelope<T>`. Resolver behavior is source-reviewed and strict-typechecked, but Forge invocation/live authorization remains deferred.

Phase 3 regressions: counterfactual owner concentration and per-issue bottlenecks; shared diamond merge exposure without double counting; direct/downstream evidence paths; conditional schedule unavailability on missing estimates; frozen recovery variant and source-scenario immutability; same-disruption/calendar comparison; independent blocked disruption preservation; invalid overlay rejection; stable recommendations and visible capacity assumptions. Golden fixture: original 8/10 (80%), A/B fallback recovery 1/10 (10%), 7 fewer issues and 70 percentage points reduction. Recommendation output is deterministic and contains fallback ownership and conditional dependency-review evidence.

Final gate on Node 24.24.0 / npm 11.20.0: `npm.cmd run check` PASS (ESLint, 39/39 tests, strict TypeScript via build, Vite production build with 155 modules); separate `npm.cmd run typecheck` PASS; `npm.cmd run demo` PASS (synthetic 80%→10%, reduction 7 issues / 70 points); `git diff --check` PASS. Local 1,000-node / 4,985-edge simulation benchmark: 12.8 ms. No skipped or failed tests. No Forge login, registration, deployment, installation or live Jira operation was run; these remain DEFERRED. Existing five high dependency advisories remain unresolved and are a release blocker; package graph was not changed.

Checkpoint delivery/storage: the Phase 2 `f36a334` baseline contained 38 tracked files / 310,026 bytes; the Phase 3 checkpoint contains 39 tracked files / 334,738 bytes (+24,712 bytes; 12 changed files including the new risk engine). No dependencies were added; node_modules and production build output are excluded. Normal push of `15e73025ade04e495c0d597be9f8eef23af46379` to `dev/platform-engine/phase-0` succeeded. GitHub reported no status checks for that commit. No open PR existed; draft PR creation returned HTTP 403, `Resource not accessible by integration`. No repository protection was bypassed.

## Developer 1 Phase 4 local persistence/backend productization checkpoint

Environment: Windows x64, isolated Node 24.24.0 / npm 11.20.0. Existing Forge-native architecture retained; no dependency, lockfile, manifest, simulation engine or Developer 2 frontend file changed. Phase 4 adds KVS transactions to the existing storage adapter and resolver contracts described in API_CONTRACTS.md. Live Forge context/KVS calls, Jira permission checks, deployment and installation remain DEFERRED to Phase 5.

Regression coverage: historical immutable snapshots and content integrity; installation ARI + cloud + user + project scope separation; persistent scenario, recovery scenario, run and comparison; duplicate request reuse/conflict; transaction interrupted before commit and response lost after commit; no incomplete record; referenced snapshot deletion guard; explicit child deletion; bounded expiry cleanup; 180,000-byte snapshot, ten-snapshot, per-snapshot child-count and aggregate storage limits; access denial and fail-closed reads. The existing deterministic engine, adapter and golden recovery tests remain unchanged and pass.

Security advisory review (`npm.cmd audit --json`): five high-severity advisories are reported (one underlying `prosemirror-view` GHSA-c8x8-7fp4-3x9w affecting versions below 1.42.3, surfaced through `@atlaskit/editor-prosemirror`, `@atlaskit/adf-schema-generator`, `@atlaskit/adf-schema` and direct dependency `@forge/bridge`). `@forge/bridge` 7.5.1 is in the package graph; app source uses Forge bridge invocation but has no Atlaskit editor/ADF import. The affected paste-handling code path is not exercised by this app's current features, but dependency presence remains an unresolved high-severity release blocker. npm proposes a major downgrade to `@forge/bridge` 5.8.0; no automatic/forced change was made because this risks Forge API compatibility and requires coordinated review. No dependencies changed.

Final gate on Windows x64, Node 24.24.0 / npm 11.20.0: `npm run check` PASS (ESLint; 46/46 tests, zero failed/cancelled/skipped/todo; strict TypeScript; Vite production build, 155 modules); separate `npm run typecheck` PASS; `npm run demo` PASS (synthetic 80%→10%, 70 percentage points); `git diff --check` PASS. Local 1,000-node / 4,985-edge performance regression PASS. `npm audit --json` exits 1 with the five findings above. No live Jira verification or production readiness is claimed.

Storage review: starting tracked baseline was 39 files / 334,738 bytes (successor of pushed Phase 3 checkpoint); final tree is 40 tracked files / 388,676 bytes (+53,938 bytes), including one 9,946-byte synthetic regression test. Workspace source size excluding `.git`, `node_modules` and `static/app/dist` is 388,676 bytes. No new dependencies or generated/tracked assets were added. No user files, releases or private Jira records were deleted or generated.

Delivery: source commit `8dc755da99a3e9804b36002ab64900351ea56f16` and documentation follow-ups `69f847ad9241f325f0f6e6c37b47e0d3fe3978a9`, `2f19ba47fe7dec4955fa68b6ce6aad500f291c07` were pushed normally to `origin/dev/platform-engine/phase-4`; base `dev/platform-engine/phase-0` was `2a23b46a60c519bf3858d138a8a8190af610346b`. Draft PR creation through the authorized GitHub integration returned HTTP 403 `Resource not accessible by integration`; no open Phase 4 PR existed at the check and protections were not bypassed. GitHub push workflow runs 49875790379 and 49876028724 both completed with conclusion `success`; no push workflow run was associated with the final docs-only commit when queried. No merge or release occurred.

## Developer 2 Phase 5A local frontend integration - 16 December 2026

- Base: fetched `origin/main` at `4b708e2ae7eccddc1422764e787695f29a93666d`; feature branch `dev/product-ui/phase-5a`. No remote Developer 2 branch was present at start.
- Environment: Windows x64, Node v24.24.0, npm 11.20.0, Chrome 159.0.8154.58. The Vite `e2e` mode aliases `@forge/bridge` to a test-only mock; production mode has no mock alias.
- Command: `npm run check` (lint, `node --test tests/*.test.ts`, Playwright, strict TypeScript/production build) - PASS, exit 0. Unit/integration: 46 passed, 0 failed, 0 skipped. Browser: 3 passed, 0 failed, 0 skipped. Production Vite build: 154 modules transformed, exit 0. The browser golden flow verified 80% original blast radius, 10% recovery and 70 percentage-point reduction using the existing engine through the test mock.
- Storage: baseline 40 tracked files / 390,127 bytes; final source tree 44 files / 457,259 bytes (+4 files / 67,132 bytes), excluding `.git`, `node_modules`, build output and Playwright artifacts. Added one graph component, Playwright configuration and two small synthetic browser tests; added `@playwright/test` as a dev dependency.
- Browser coverage: scenario import and preview, graph query/filter/select/path, structural risk/recommendations, saved scenario/run/recovery/comparison, CSV download, history reopen, denied-access state without snapshot disclosure, mobile viewport and keyboard issue navigation. No real Jira or Forge calls occurred.
- `npm audit --omit=optional` - FAIL, 5 high-severity findings in the transitive ProseMirror paste-handling path under `@forge/bridge`. npm recommends `npm audit fix --force`, which would downgrade `@forge/bridge` from 7.5.1 to 5.8.0 (breaking); not applied. Release blocker remains ADR-013.
- Live Atlassian registration/authentication/deployment/installation/Jira permission checks and Forge KVS behavior: DEFERRED by user to Phase 5B. This checkpoint is not live acceptance or release readiness.
- Hosted GitHub CI for source commit `9d2a504b236dc1b05c67311130b5b59cafe8ae1b` completed PASS: run 49887505550 / CI #16. PR creation was attempted through the authorized GitHub integration and rejected HTTP 403 `Resource not accessible by integration`; no PR was created and branch protections were not bypassed. Create link: https://github.com/MuxTeam/ChaosEngine/pull/new/dev/product-ui/phase-5a.

## Phase 5A final local integration and security closure - 17 December 2026

- Base: fetched and synchronized the latest `origin/main` at `6c32fde` (merge PR #3, including Developer 2 commits `9d2a504` and `b2b6adf`). Work branch: `dev/platform-engine/phase-5a-closure`; no pre-existing local changes were present. Frontend and backend contracts were reviewed together; no resolver payload shape changed.
- Environment: Windows x64, Node v24.24.0, npm 11.20.0, Forge CLI 16.2.0. Clean `npm ci` PASS from canonical package lock (229 packages added, 0 vulnerabilities). npm reported an install-script permission warning for `iframe-resizer`; no install-script approval policy was weakened.
- Full gate: `npm run check` PASS, exit 0: ESLint PASS; 46/46 unit/integration tests PASS (zero failed/cancelled/skipped); Playwright 4/4 PASS in local Chrome; `npm audit --omit=optional` PASS (zero vulnerabilities); strict TypeScript PASS; Vite production build PASS (154 modules). Browser regressions cover filters, alternative-owner recovery, assumption-bearing reports and delay/block/calendar workflow. Golden result remains 80% original, 10% recovered, 70 percentage points.
- Dependency finding: npm's five high-severity reports were one GHSA-c8x8-7fp4-3x9w affecting `prosemirror-view` below 1.42.3 on two Atlaskit dependency paths. An npm override pins 1.42.3 without downgrading `@forge/bridge` 7.5.1; clean install and audit pass. Hosted CI confirmation remains pending.
- Manifest/prerequisites: `manifest.yml` retains the Jira project page, `nodejs24.x`, `read:jira-work` and `storage:app`; package engine is Node >=24. Forge CLI is 16.2.0. `forge lint --non-interactive` exits 1: “Register your app by running forge register” because there is no app ID. This prerequisite is BLOCKED; registration, deployment and installation were not attempted. `docs/DEMO.md` contains the synthetic mapping and live acceptance checklist.
- Functional audit: every P0 FR and NFR is mapped in REQUIREMENTS_TRACEABILITY. Local gaps in result filters, resilience display, alternative-owner selection, snapshot metadata and report assumptions are closed. Requirements dependent on real Jira identity, permissions, Forge storage/runtime or installed project context remain PARTIAL/DEFERRED; mock evidence is not live VERIFIED.
- Boundary: browser tests use synthetic fixture data and a test-only Forge bridge mock. No authorized Jira site/project is provisioned; no live data, installation, permission revocation/isolation or deployment evidence exists. Phase 5B remains BLOCKED pending an authorized site/project and explicit integration authorization. No production release/readiness claim.
- Hosted CI: GitHub Actions CI run `49994375852` for source commit `69fcbfad6fcfa1000eeb274e73b7f00f72ea5d01` completed SUCCESS. Jobs ran `npm ci`, Playwright Chromium setup, `npm run check` and `git diff --check`.
- Git delivery: commit `69fcbfad6fcfa1000eeb274e73b7f00f72ea5d01` was pushed normally to `origin/dev/platform-engine/phase-5a-closure`, based on `origin/main` `6c32fde`. PR creation returned HTTP 403 `Resource not accessible by integration`; no protection was bypassed. Manual create link: https://github.com/MuxTeam/ChaosEngine/pull/new/dev/platform-engine/phase-5a-closure. No merge or release occurred.
- Storage control: baseline latest-main tree was 44 tracked files / 458,668 bytes; final closure tree is 44 tracked files / about 479 KB (about +20.4 KB, 4.4%). No new tracked artifacts, private Jira records, credentials or generated build/browser output. The only package graph change is the patched transitive dependency; `git diff --check` passes.

## Phase 5B registration preparation and local resource guard — 17 December 2026

- Git base: fetched latest `origin/main` at `bff8d8e` (merge of the zero-cost policy checkpoint); work branch `dev/platform-engine/phase-5b-cost-controls`. No pre-existing worktree changes. No Developer 2 frontend files or package dependencies changed.
- Owner-reported console observations: $0 current extra usage charges, $0 forecast, no active paid subscriptions visible, no payment method added, and Chaos Engine is first app to register. Check time, console export, resource counters and independent access were not supplied. These are **owner-reported only**, not verified billing evidence; T-024 remains BLOCKED.
- `forge.cmd whoami` PASS (authenticated CLI). `forge.cmd register --developer-space-id 65b972ef-9478-4ed4-a5d4-5ff0fa053c5e chaos-engine` exited 1 with `MISSING_INPUT` after selecting MuxTeam and displaying the Developer Terms/Privacy/overage checkbox; this shell is noninteractive. No `--accept-terms` was passed, manifest remains without an app ID. No deploy, install, alert configuration or Jira call occurred; no live acceptance is claimed.

## Phase 5B final integration preparation — 17 December 2026

- Owner explicitly authorized acceptance of the Developer Terms/Privacy/conditional overage registration checkbox, while retaining the $0 budget and explicitly withholding authorization for paid usage, overage, subscriptions and payment methods. No CLI `--accept-terms` operation was run in this checkpoint.
- Start-of-checkpoint working tree already had an uncommitted `manifest.yml` change assigning app ID `ari:cloud:ecosystem::app/f89eb61b-1333-49c1-a8ab-9a5f8a5f5ec9`; it was preserved. `forge context` recognizes this app ID, runtime `nodejs24.x`, and authorized demo site `https://one-atlas-argz.atlassian.net`, and reports no deployment/installation. `forge deploy list --environment development --json --non-interactive` returned `[]`. `forge developer-spaces list` returned MuxTeam and its supplied ID. Context could not read the app-to-space association due to a modern API token field restriction; registration/consent provenance is not independently verified.
- `forge.cmd lint` PASS, “No issues found.” No deploy, install, resolver, Jira API, KVS app operation, payment setup, alert setup, or live Jira acceptance was performed.
- Current Forge documentation rechecked 17 December 2026: per-app monthly free allowances remain 200,000 GB-seconds function duration, 0.1 GB KVS reads, 0.1 GB KVS writes, 1 GB logs, 1 SQL compute hour, 100,000 SQL requests, 730 GB-hours SQL storage, and 5,000 Object Store requests; Forge LLM and Containers have zero free allowance. Native email thresholds are 50/75/90/100%, not configurable 70/80%. Official docs state usage metrics refresh daily at 12:00 UTC and charges are consolidated across apps in a Developer Space. Sources: [pricing](https://developer.atlassian.com/platform/forge/forge-platform-pricing/), [alerts](https://developer.atlassian.com/platform/forge/usage-alerts/), [monitoring](https://developer.atlassian.com/platform/forge/monitor-usage-metrics/), [Developer Space billing](https://developer.atlassian.com/platform/forge/developer-space/billing-for-developer-spaces/).
- User-reported baseline remains $0 extra charges/forecast, no visible paid subscription, no payment method; it is not independently verified and contains no current per-resource counters or freshness. The owner later explicitly authorized one bounded first development deployment/installation before historic metrics. The 10% target is operational, while 80% remains the hard stop. T-024/T-025 remain BLOCKED; T-026 PASS locally; T-027 PARTIAL.
- Local environment on this turn is Node `v26.13.1`, npm `11.20.0`; package engine is `>=24`, while Forge manifest runtime is `nodejs24.x`. `npm.cmd run check` PASS on Node 26: ESLint, 53/53 unit/integration tests, 4/4 Playwright tests, audit 0 vulnerabilities, strict TypeScript check and Vite production build (154 modules). This validates the current source/docs/manifest locally; current local Node is not the exact Forge runtime. Prior Node 24.24.0 verification is recorded above and hosted CI run `50012772978` passed for the resource-guard source checkpoint.
- Git delivery: commit `cb4697a3f1ea890fe894fddea2dda6825393b818` was pushed normally to `origin/dev/platform-engine/phase-5b-cost-controls`. Hosted CI run `50020271813` completed SUCCESS for this commit. Pull request creation through the GitHub integration returned HTTP 403 `Resource not accessible by integration`; no PR exists and protections were not bypassed. Manual PR link: https://github.com/MuxTeam/ChaosEngine/pull/new/dev/platform-engine/phase-5b-cost-controls.
- Storage: task-start baseline 47 tracked files / 520,074 bytes. The checkpoint changed 10 tracked files, with no dependency, source module, Jira data or tracked build output added. End size and full non-generated workspace size are recorded in the final delivery report; workspace start size was not captured. Forge build output is ignored and excluded.
- Implemented `src/platform/usageBudget.ts` and called it before every resolver job. The guard requires a current-month complete operator snapshot no older than 26 hours, zero charges/forecast, no payment method/subscriptions, and finite per-resource usage. It conservatively reserves 13 GB-seconds, 0.00225 GB KVS read/write, and 0.000005 GB logs per resolver in a bounded single-key KVS ledger; exact 80% projections are rejected. Missing/invalid monitor state fails closed with `RESOURCE_BUDGET_BLOCKED`. The variable is unset, so live resolver operations are currently blocked. Ledger behavior and resource estimates are not verified on hosted Forge; per-installation isolation means this milestone allows one development installation only.
- `node --test tests/cost-control.test.ts` — PASS, 7/7 tests for invalid/stale/incomplete monitor, charge/payment gates, four resource ceilings, repeated reservations, monthly ledger rollover, high observed baseline, corrupt ledger and lock contention.
- `npm.cmd run check` — PASS: ESLint; unit/integration 53/53 (zero failed/cancelled/skipped); Playwright 4/4; npm audit reports zero vulnerabilities; strict TypeScript and Vite production build (154 modules). `npm.cmd run typecheck` — PASS. `git diff --check` — PASS.
- Hosted CI run `50012772978` for commit `6533314a706610f9150ab14ada2952f42329a137` — SUCCESS. Branch push succeeded. PR creation failed with HTTP 403 `Resource not accessible by integration`; no branch protection was bypassed; manual PR link: https://github.com/MuxTeam/ChaosEngine/pull/new/dev/platform-engine/phase-5b-cost-controls.
- Storage: baseline `origin/main` at `bff8d8e`: 45 tracked files / 495,663 bytes. Checkpoint tree: 47 tracked files / 518,333 bytes (+2 files / 22,670 bytes). New files are the small guard module and synthetic regression test; no generated or private data is tracked.
- Actual Forge resource consumption, Developer Console metric freshness, alert email delivery, app-level usage reconciliation, Jira identity/permissions, Forge KVS persistence/isolation and live workflow remain BLOCKED pending the bounded bootstrap and monitoring. Registration agreement required an explicit owner decision, which has since been provided; no paid use or payment method is authorized.

## Phase 5B bootstrap authorization — 17 December 2026

- Owner authorized exactly one Forge `development` deployment and one Jira installation on `https://one-atlas-argz.atlassian.net` before historical app metrics are available. This supersedes the prior metrics blocker only for the bounded bootstrap, not any paid use, overage, subscription or payment method.
- Planned operations are one `forge deploy --environment development` followed by one `forge install --environment development --site one-atlas-argz.atlassian.net --product Jira`. No `--no-verify`, production/staging, upgrade, extra site, demo data creation, Jira import, page open, or resolver invocation. Manifest has a Jira project-page module and resolver function only, with no install handler, triggers or schedules. Deploy/install are expected to produce zero app-function, Jira, KVS or log usage; this is a bounded estimate, not a measured result.
- Immediately after install, inspect development installation/deployment state and obtain actual Developer Console usage for the app and all MuxTeam apps (resource counters, cutoff/freshness, charges/forecast and billing status). If metrics are not available, stop before opening the page or running live functional tests. The resolver guard remains fail-closed without its ordinary usage snapshot.
- The 10% target applies to normal live tests but is not a hard gate. The 80% ceiling and $0/no-payment-method policy remain mandatory for all work.
- Two bootstrap deploy attempts failed during local packaging before upload: first `ts-loader` emitted no output because root `tsconfig.json` had `noEmit: true`; second root-level `rewriteRelativeImportExtensions` made the bundler look for nonexistent `.js` source siblings. Final fix compiles the same backend TypeScript into ignored `src/forge-build` via `tsconfig.forge.json` and points the existing manifest function handler to that generated output. `npm.cmd run build:forge`, full `npm.cmd run check` (53/53 unit/integration, 4/4 browser, lint, audit zero vulnerabilities, strict typecheck/build), standalone typecheck and Forge lint pass. No dependency changed and no deployment was created by these failed attempts. Retry of the same authorized bootstrap is pending.

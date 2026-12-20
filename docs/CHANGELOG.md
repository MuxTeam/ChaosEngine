# Changelog

## Unreleased — private production installation (20 December 2026)

- Installed the existing production app privately on the authorized Jira site. Forge lists production version 2 as up to date; the existing development install remains up to date and untouched.
- Recorded the PLAT project-page URL for browser acceptance. No page was opened, sharing remains disabled, and CSV-content and separate-user permission-isolation checks remain pending.

## Unreleased — private production judge deployment (20 December 2026)

- Deployed the existing app to Forge production once after PR #19 merged and CI passed. Forge reported version 2.0.0; deployment list records success at `2026-12-20T15:07:58.445Z`.
- No production installation or sharing was enabled. CSV file integrity and separate-user permission denial remain pending private acceptance; no production functionality is claimed. FR-002 and FR-067/068 remain PARTIAL under the approved session-only judging scope.

## Unreleased — approved Codegeist judging profile (20 December 2026)

- Documented the owner-approved session-only judging scope separately from original full-product P0 requirements. Durable history and server-side project-context validation are deferred, not marked complete.
- Reviewed official Forge free allowances and the direct-bridge call graph. The active profile has no Forge billable-operation path; recorded Console values remain displayed observations with freshness limits. CSV file verification and live permission-denial isolation remain pending. No new live operation or release was performed.
- PR #18 merge checkpoint `8963e83` passed hosted CI run `50638329496`. No production deployment is claimed.
- This checkpoint removes the unused `storage:app` permission from the judging release manifest. Production deployment requires `MAJOR_VERSION_RULE` approval; the owner-authorized private production test stage is conditional on release CI/build, read-only security and resource gates. CSV file and separate-user denial checks remain pending there and before public sharing.
- Pushed checkpoint `97b1547` from `dev/platform-engine/judging-release`. GitHub PR creation was rejected with HTTP 403 `Resource not accessible by integration`; no CI run exists for this branch and production deployment remains withheld pending normal review/merge/CI.

## Unreleased — direct Jira judge-session candidate (20 December 2026)

- Reused Jira adapter and engine from the existing app; removed deployed function mapping from the candidate manifest and connected the Forge UI bridge directly to user-scoped Jira.
- Added isolated, bounded, in-view session history with reauthorization, idempotency and CSV. Explicitly disclose no durable cloud history; existing backend code/guard and legacy custom entity remain unchanged.
- Added four focused tests and two browser tests at the Jira REST boundary. `npm.cmd run check` passes 75/75 unit/integration and 8/8 Playwright tests, audit and builds; Forge lint and base hosted CI `50611059711` pass. Deployed existing app version 2.4.0 to development once; later limited live PLAT acceptance is recorded in T-036. No reinstall or billing change.
- Recorded live development T-036 evidence, including scoped PLAT import and issue-delay/owner-outage scenarios. A least-privilege audit found `storage:app` unused by the candidate; Forge lint requests `MAJOR_VERSION_RULE` approval to remove it, so the manifest was left unchanged. Production remains blocked by explicit P0 durability/server-context requirements and unverified live denial/export cases.
- PR #18 production-gate review checkpoint `0c78efe` passed hosted CI run `50636868086`; the PR remains draft and no production deploy or merge was performed.

## Unreleased — PR #17 runtime usage guard and history-read corrections (20 December 2026)

- Tightened full-month API evidence scope, cutoff bounds and UTC rollover; integrated API evidence in the runtime monitor parser with non-understatement enforcement.
- Distinguished safe monitor/reservation failure categories, displayed them in the blocked UI, and added a private offline candidate validator. No new authorization, provider claim or live operation.
- Removed duplicate snapshot reads, preserving access control and pagination. Added six regression tests; `npm.cmd run check`, Forge lint and hosted CI runs 50608424312 and 50608606346 pass. Live release remains blocked. Updating the existing PR body was denied by GitHub integration HTTP 403; no new PR was created.

## Unreleased — usage evidence validation (20 December 2026)

- Added typed App Resource Usage evidence assessment preserving measured values, derived upper bounds, no-record results and freshness provenance. Empty KVS arrays and derived freshness lower bounds fail closed; verified, fresh cutoffs are required.
- Added regressions for API evidence classification and freshness. Focused test command passed (65/65 repository tests discovered), typecheck and lint passed. Live deployment remains blocked by missing completeness cutoff, unquantified KVS values and unavailable private parser validation.
- Pushed checkpoint `deb5000`; PR creation was blocked by GitHub integration HTTP 403. No hosted CI result is available.

## Unreleased — post-PR #15 usage preflight (19 December 2026)

- Recorded owner-reported current Forge usage and confirmed merged-main hosted CI run 50531671303 through read-only GitHub evidence.
- Held the authorized development deployment because KVS/log precision, a reliable metrics cutoff, and private parser validation of the encrypted monitor could not be established. No deployment, resolver call, Jira operation, or old smoke-ledger change occurred.

## Unreleased — budget-guard lease recovery (19 December 2026)

- Declared the Forge lease-lock custom entity with strictly compatible `token: string` and `leaseUntil: float` attributes; guarded each budget-ledger write with an atomic current-lease token check so a stale owner cannot overwrite a successor reservation.
- Added regressions for manifest entity schema and stale-owner reservation rejection. Forge lint, focused tests (16/16), and strict typecheck pass. Historical live rejection remains unverified; no live operation or deployment was performed.
- Fixed stale Forge KVS lock leases: logical expiry is now checked and expired leases are reclaimed atomically by owner-token condition; release cannot delete a successor's lease.
- Added focused regression coverage for expired-but-unswept lock reclamation and owner-conditional release. Ledger reservation values, 80% ceiling, manifest, app ID and frontend contracts are unchanged.
- Investigated the live `RESOURCE_BUDGET_BLOCKED` report. Forge CLI hides encrypted environment variable plaintext, and the resolver deliberately merges monitor and KVS errors; the exact historical branch and KVS record are therefore unverified. No live call/deploy/reinstall or ledger reset occurred.
- Full local `npm.cmd run check` passed 59 unit/integration tests, 6 Playwright tests, lint, strict typecheck, npm audit, production build and Forge compile. After adding the concurrent-reclaim regression, `npm.cmd test` passes 60/60 and typecheck/lint pass again; production source was unchanged. The local fix remains undeployed and live acceptance blocked.

## Unreleased — bounded development deployment (19 December 2026)

- Deployed the existing Chaos Engine application once to development as 2.3.0 and verified the existing PLAT installation is current; no reinstall, new registration, staging/production deployment or Jira mutation occurred.
- Reviewed the official App Resource Usage API: the documented response has no completeness watermark or freshness guarantee. Recorded the owner-verified Console baseline and a one-hour-delay-derived coverage lower bound without representing it as an exact data-through timestamp.
- The approved one-page-open/two-resolver smoke is still pending; no functional success or post-run measured usage is claimed. The prior smoke ledger was not reset or reused. See `docs/VERIFICATION.md` and `docs/COST_CONTROL.md`.

## Unreleased — Development acceptance preflight (19 December 2026)

- Confirmed PR #12 and the resolver initialization fix are merged to `main` at `f2ff4b4`; Forge development still runs 2.2.0.
- Recorded the merged PR's reported usage observation (0.8005 GB-seconds, zero displayed KVS reads/writes, $0 current/forecast) and its missing freshness and full-space/resource scope.
- Held the authorized development deployment and two-resolver smoke before execution because current usage headroom could not be verified. No variable changes, deployment, browser open, Jira/KVS calls, or old smoke-ledger operations occurred.
- No previous local test suites were repeated. See verification and cost-control records.

## Unreleased — Resolver initialization hotfix (19 December 2026)

- Replaced the backend's `@forge/resolver` default-class construction with the named `makeResolver` export to avoid the reported Webpack CommonJS interop failure during function initialization.
- Added a regression test that compiles and imports the emitted Forge backend handler without invoking resolver functions.
- Recorded the failed one-time PLAT smoke, unreachable `listSnapshots`, unverified authorization-ledger consumption, and verified removal of the temporary development variable. No live retry, redeploy, reinstall or registration occurred.
- Verification, hosted CI and delivery status are recorded in `docs/VERIFICATION.md`; the $0 budget and 80% hard stop remain in force.
- Commit `33a317d` is pushed and hosted CI run `50506429898` passes. Pull request creation is blocked by GitHub integration HTTP 403; no protection was bypassed.

## Unreleased — Production readiness review (19 December 2026)

- Synchronized a new platform-engine branch to latest `origin/main` and recorded Forge CLI identity/context, current deployment/installation state, sanitized environment-variable names, and the owner's unverified usage report.
- Strengthened the normal usage monitor to require a distinct, current metrics `dataThrough` timestamp in addition to its capture time; stale, future or inconsistent cutoffs fail closed. Existing 80% stop and resource reservations are unchanged.
- Kept development live smoke and production deployment blocked pending trustworthy usage freshness/scope and resolution of the installation-local ledger's inability to enforce aggregate limits across multiple sites.
- Verification: `npm.cmd run check` PASS (56/56 unit/integration, 6/6 Playwright, lint, zero audit findings, strict TypeScript, production build and Forge backend compile); `forge.cmd lint --non-interactive` and `git diff --check` PASS. Development 2.2.0 was not redeployed and production was not deployed.
- Hosted CI run `50502694625` passes on source commit `78f7b470cd4fa397767178f693b2ff6aa5fd1c6c`. Pull request creation returned HTTP 403 `Resource not accessible by integration`; the branch is pushed and no protection was bypassed.
- Documentation checkpoint commit `6e37cb2570d8f86741ddbd281b03cbd370a9451f` passed hosted CI run `50502970786`.

## Unreleased — Phase 5B final integration gate (17 December 2026)

- Recorded explicit owner authorization of the Forge registration checkbox while preserving the strict $0 policy and no-paid-use/no-overage/no-payment-method constraints.
- Added a narrow owner-authorized bootstrap exception for one first development deployment and installation before historical metrics; it prohibits app invocation during bootstrap and requires immediate monitoring afterward. The 10% target is operational; 80% remains the hard stop.
- Fixed Forge packaging by compiling the existing backend TypeScript into an ignored `src/forge-build` directory before deploy and pointing the existing resolver handler to that output. This preserves `.ts` source imports for Node tests, emits `.js` for Forge, and adds no duplicate engine or dependency. Full local regression gates pass.
- Preserved the app identity already present in `manifest.yml`; Forge CLI context recognizes it. Forge development 2.0.0 is now deployed and installed at the authorized site. The exact consent event and app-to-MuxTeam association could not be independently confirmed with the current CLI token.
- Updated NFR-013 to require live-test projections below 10% of each applicable monthly free allowance and immediate pre/post usage checks, while retaining the existing 80% hard stop.
- Recorded the owner's post-install report that the Chaos Engine dashboard displayed zero resource counters and $0 charges/forecast, with no payment method added. Missing capture/data-through timestamps and whole-space coverage mean this remains owner-reported and potentially delayed, not verified usage.
- Documented a proposed two-resolver-call initial-page smoke-test budget (26 GB-s, 0.0045 GB KVS reads, 0.0045 GB KVS writes, 0.00001 GB logs maximum). Explicit approval of the budget and scope assumption remains pending; no page/resolver or Jira/KVS live acceptance ran.
- Local regression gates pass (53 unit/integration, 4 browser, lint, typecheck, audit, production build and Forge backend compile); hosted CI run `50023120665` passed for `8266581`. Bootstrap deploy/install completed, but no Jira issue/API, resolver, snapshot, persistence or security acceptance ran. Cost-control acceptance and v1.0.0 preparation remain blocked. PR creation remains blocked by GitHub integration HTTP 403.

## Unreleased — Phase 5B registration preparation and local cost guard (17 December 2026)

- Recorded owner-reported MuxTeam observations ($0 extra charges/forecast, no paid subscriptions or payment method, Chaos Engine first app) as unverified baseline; live cost gate remains blocked pending per-resource usage/freshness evidence.
- Added a resolver-wide fail-closed usage guard with freshness and whole-space checks, conservative per-operation reservations, an expiring installation-local KVS ledger and an 80% inclusive stop. Added five targeted local regression tests.
- In the earlier registration-preparation checkpoint, no Forge registration/agreement acceptance, deployment, installation, alert configuration or Jira request occurred; the manifest had no app ID and the live usage variable was unset.

## Unreleased — Permanent zero-cost policy (17 December 2026)

- Added binding $0 project rules to AGENTS.md and added P0 NFR-013 for whole-MuxTeam usage monitoring, 80% resource stop gates, supported alerts and fail-closed monitoring.
- Documented official Forge allowances, currently supported 50/75/90/100% native alerts, dashboard freshness and cost-control acceptance cases in `docs/COST_CONTROL.md` and VERIFICATION.
- At that earlier checkpoint Phase 5B remained BLOCKED pending authorization and monitoring. Later owner authorization and recognized app ID are recorded in the Phase 5B final integration entry above; whole-space monitoring and live Forge/Jira acceptance remain blocked. No product code or dependency changed.

## Unreleased — Developer 1 Phase 4 local persistence and backend productization

- Added installation/site/user/project-scoped immutable snapshot catalog and persistent scenario, recovery, run and comparison history using the existing Forge KVS adapter.
- Added atomic record/index commits, integrity hashes, 365-day retention, request idempotency, explicit safe deletion, bounded expiry cleanup, history pagination, authorization revalidation and freshly authorized saved-run CSV export.
- Added regression coverage for scope isolation, immutability, idempotency conflicts, interrupted/committed-lost-response writes, deletion guards, cleanup and storage caps. No dependency or frontend files changed.
- Local Node 24 verification and live/deferred state are recorded in VERIFICATION; live Forge/KVS/Jira acceptance remains deferred, and five high-severity dependency findings remain release blockers.

## Unreleased — Developer 1 Phase 3 local risk and recovery engine

- Extended the existing deterministic engine with owner-concentration and dependency-bottleneck counterfactuals, shared dependency evidence, direct/downstream exposure and conditional scheduling impacts.
- Added frozen recovery variants, same-snapshot outcome comparison and deterministic fallback/dependency-review recommendations. Recommendations state capacity and availability assumptions and do not score people or modify Jira.
- Added five additive, authorized resolver contracts and typed DTOs for risk, bottlenecks, recovery creation, comparison and recommendations; prior calls and the `Envelope<T>` contract remain compatible. Engine version is 0.3.0.
- Added Phase 3 regression tests. Local Node 24 gate: lint, strict typecheck, production build and 39/39 tests pass; golden recovery is 80%→10%, a 70-point reduction. Live Forge/Jira and UI acceptance remain deferred/pending; dependency advisories remain a release blocker.

## Unreleased — Developer 1 Phase 2 local simulation engine

- Extended the existing engine with optional validated working calendars, deterministic business-day/date calculation, explicit baseline and disruption schedules, and scenario preview.
- Preserved read-only graph propagation and canonical BFS paths; cycle and missing-duration cases withhold unsupported schedules while retaining exposure results. Existing resolver/UI payloads remain valid.
- Added regression coverage for linear/diamond/disconnected-cycle scenarios, all disruption kinds, holidays/weekends, preview/validation, snapshot graph immutability and the existing large-graph performance gate.
- Local Node 24 gate: lint, strict typecheck, production build and 33/33 tests pass. Live Jira remains deferred; no release claim.

## Unreleased — Developer 1 Phase 0 local checkpoint, 16 December 2026

- Preserved all application source, frontend, manifest and package/lockfile content. Inspected/fetched the existing GitHub baseline and used `dev/platform-engine/phase-0`.
- Reconfirmed lint, 19/19 tests (zero skipped), strict TypeScript, production build and synthetic CLI demo on Node 24.24.0. Verified the existing sample/recovery/CSV browser flow in headless Chrome against production preview.
- Installed Forge CLI 16.2.0 and an isolated Node 24 toolchain outside the repository. Forge lint is BLOCKED by the unregistered manifest. User will authenticate and provision the site; no app registration, deployment, installation or live Jira validation occurred.
- Documented the current resolver/DTO handoff and refreshed state, traceability and verification. Developer 2 contract review remains pending.
- Recorded five high-severity baseline dependency audit findings through `@forge/bridge`; no automatic downgrade/force fix. Phase 0/G1 remains BLOCKED; no product release/version bump or Phase 1 changes.

## Unreleased — planning baseline

- Defined 80 functional and 12 non-functional requirements and a seven-phase roadmap.
- Prepared proposed Forge architecture, deterministic simulation model, resolver contracts, verification plan and synthetic demo fixture.
- Documentation revision 2: hardened permanent AGENTS standards, project state, requirements traceability, architecture decisions and release management policy.
- No application implementation, Git delivery, Forge installation, deployment or release has been verified.

## Unreleased — source foundation

- Implemented deterministic exposure/conditional schedule engine, Jira adapter, scoped snapshot repository, Forge project page/resolvers, React sample UI, CSV and CI.
- Local lint, 19 tests, strict typecheck and build passed. CLI synthetic demo passed. Browser runtime and live Forge verification remain blocked/not executed.
- Original requirements and roadmap remain authoritative; only partial feature coverage.

## Unreleased — Developer 1 Phase 1 local connector

- Added project-scoped caller JQL, cross-project result rejection, bounded retry/pagination, richer Jira normalization and warnings, and immutable content-hashed snapshot versions preserving history.
- Added deterministic tests; final local gate 24/24 tests, lint, typecheck and production build pass. Live integration remains deferred; five high-severity dependency audit findings remain a release blocker.

## Unreleased — Developer 2 Phase 5A frontend integration

- Completed the existing React workflow with project-scoped JQL input, immutable snapshot selection, disruption/calendar wizard, preview, structural risk and recommendations, interactive dependency graph, persistent scenario/run/recovery/comparison history, reopen/delete, and authorized saved-run CSV download.
- Added responsive accessible graph controls and loading, empty, resolver-error and permission-denied states. The UI consumes existing resolver contracts and the pure preview helper; backend and simulation implementations were not duplicated or changed.
- Added Playwright browser verification using an `e2e`-mode-only bridge mock over deterministic synthetic fixture data. Live Forge/Jira integration remains deferred; five high-severity dependency audit findings remain release blockers.
## Unreleased — Phase 5A final integration and security closure (17 December 2026)

- Integrated the merged Developer 2 workflow with existing backend contracts; added issue type/status/priority/impact filtering, snapshot source metadata, scenario resilience disclosure, snapshot-visible alternative-owner recovery and explicit assumptions in exported CSV reports.
- Added browser/regression coverage for the complete mocked import-to-export workflow, calendar and disruption inputs, permission denial, recovery and report assumptions. Preserved all 46 existing unit/integration tests and all prior 3 browser tests; final browser suite is 4/4.
- Remediated GHSA-c8x8-7fp4-3x9w without a breaking `@forge/bridge` downgrade by pinning transitive `prosemirror-view` to 1.42.3. Clean install and local audit report zero vulnerabilities; hosted CI confirmation pending.
- Updated requirements, project state, roadmap, contracts, demo checklist, decisions and verification. Forge registration/deployment and live Jira acceptance remain deferred; this checkpoint is not release readiness.

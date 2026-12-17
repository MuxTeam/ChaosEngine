# Hackathon demo

## Narrative: "What if your critical dependency disappears?"

**Problem:** Teams can see tickets and assignments, but it is difficult to understand how an unexpected loss of capacity cascades through dependent work.

**Solution:** Chaos Engine uses Jira's visible task ownership and blockers to simulate potential impact and compare recovery options without disrupting production.

## 3–4 minute suggested demo

1. **0:00–0:25 — Jira-native entry.** Open the actual installed project page and import the prepared sample Jira project. Explain that the data source is Jira, while the scenarios are isolated.
2. **0:25–0:55 — Dependency map.** Show A/B parallel branches with shared successor F. Highlight visible ownership and graph coverage.
3. **0:55–1:40 — Simulate disruption.** Select owner alpha unavailable for 5 working days. Show 3 direct, 5 propagated and 8 unique affected active issues (80% of 10). Inspect F's evidence trace: merged paths do not double-count F.
4. **1:40–2:30 — Recover.** Hypothetically assign A and B to a fallback owner with explicitly assumed availability/capacity, leaving C exposed. Rerun: 1 direct, 0 propagated; 10% blast radius. Compare 70 percentage-point reduction and scenario resilience 20→90.
5. **2:30–3:00 — Auditability.** Save run and export, display assumptions and model restrictions. Show unchanged Jira assignments.
6. **3:00–3:30 — Value.** Explain actionable dependency visibility, fallback planning and future team/portfolio-wide prevention. Avoid claiming actual delay or financial savings.

## Reproduction

The synthetic fixture in ../fixtures/golden-project.json includes the exact expected counts. Developers must map it into a dedicated Jira demo project with equivalent blocking direction and authorized users, then run the actual integration. The standalone fixture is useful for tests; it is not proof of integration.

The names alpha/beta and A–Y are synthetic. Do not expose real employee data in recording. Reachability-only metrics are distinct from calendar delay estimates.

## Phase 5A browser verification boundary

The local Playwright workflow exercises the existing UI with synthetic `golden-project.json` data and mocked `@forge/bridge` resolver responses. It verifies UI behavior and the existing engine's golden 80% to 10% recovery result. It does not establish an installed app, real JQL compatibility, Jira permissions, Forge KVS behavior or live Jira acceptance. Those checks remain deferred to Phase 5B.

## Final integration checkpoint: dataset and live acceptance preparation

**Installed, not live-tested:** Forge CLI confirms development version 2.0.0 of app `ari:cloud:ecosystem::app/f89eb61b-1333-49c1-a8ab-9a5f8a5f5ec9` is installed on `https://one-atlas-argz.atlassian.net`. The app page has not been opened; no Jira project was inspected and no issue was created or read. Owner reports the post-install app dashboard displayed zero counters, but freshness and whole-space coverage are unknown. The two-call initial-page smoke budget is documented and awaits explicit approval of the budget and scope assumption. The 10% target is operational; 80% is the hard stop.

The synthetic demonstration dataset is `fixtures/golden-project.json` (10 issues; 6 directed blocking links). Its mapping is A/B/C→alpha, D/E/F→beta, G/H/X/Y→gamma; the critical paths are A→D→F→G→H and B→E→F, while C/X/Y are disconnected. With alpha unavailable for five working days, expected exposure is 3 direct + 5 downstream = 8/10 (80%). Assigning A and B hypothetically to beta or an abstract fallback leaves C exposed: 1/10 (10%), a 70 percentage-point reduction. This fixture and its browser mock are not live Jira evidence.

### Phase 5B live acceptance checklist

- [ ] Record authorized Forge app ID, development site, Jira project key, installer and permitted test accounts.
- [ ] Pass the $0 cost preflight in `docs/COST_CONTROL.md`: no payment method, current whole-MuxTeam usage and billing baseline, verified freshness, alert delivery, and projected usage below each 80% stop ceiling. Target below 10%. Stop if mandatory monitoring evidence is unavailable.
- [ ] Verify manifest module, `nodejs24.x` runtime, declared Jira/storage scopes, and Forge lint after registration; deploy/install only after explicit authorization.
- [ ] Confirm the project page receives the expected cloud/project context and the caller identity is trusted from Forge context.
- [ ] Import a small, owner-approved synthetic Jira dataset with equivalent issue statuses, assignees and blocking links; verify project-scoped JQL cannot escape the project.
- [ ] Reconcile imported issue/link counts and warnings with Jira; test pagination, throttling/retry bounds and incomplete-import behavior.
- [ ] Verify allowed and denied project/issue permissions, revoked access, cross-user and cross-installation saved-data isolation, exports and deletion.
- [ ] Re-run the golden disruption/recovery locally against the live imported snapshot and compare expected 80%→10% (70 pp); record any data-model differences without mutating Jira.
- [ ] Verify Forge storage limits, idempotency and interrupted-write behavior in the installed environment; retain historical snapshots across refresh.
- [ ] Capture sanitized commands, timestamps, app/site versions and results in `docs/VERIFICATION.md`; do not record private issue contents or credentials.

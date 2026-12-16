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

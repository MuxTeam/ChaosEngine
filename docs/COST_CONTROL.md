# Zero-cost and Forge resource control

**Policy:** Chaos Engine's budget is $0. This document applies to both developers and every phase. It overrides feature, deployment, release and hackathon deadlines. No payment method, paid service, subscription, Rovo/LLM usage, container usage, overage, or new financial obligation is allowed without explicit project-owner authorization.

## Current status

- **BLOCKED for live Forge work.** `forge register --developer-space-id … chaos-engine` selected MuxTeam and displayed its agreement prompt, then exited with `MISSING_INPUT` because this CLI session cannot answer interactive prompts. No acceptance flag was passed; no app ID was assigned. No deployment/install or Jira operation occurred.
- Owner-reported console observations (17 December 2026; exact check time and console export not supplied): current extra usage charges $0, forecasted charges $0, no active paid subscriptions visible, no payment method added, and Chaos Engine would be the first app registered. These are owner-reported baseline observations, **not independently verified billing evidence**. No per-resource counters, measurement-through time, or export were supplied; the usage gate is still blocked.
- No Forge usage alert has been verified or configured for this app. Native alerts require an app assignment and any applicable consent steps.
- Current local tests use synthetic data and a mocked Forge bridge; they do not incur Forge platform usage or prove live cost controls.

Do not resume registration/deployment or any Forge resource-consuming operation unless the owner has explicitly authorized the exact registration agreement and the whole-space monitoring gate below is met. Never infer that free quotas or a missing payment method remove billing liability.

## Registration agreement gate

The CLI checkbox displayed on 17 December 2026 says that continuing accepts the Atlassian Developer Terms and Privacy Policy, and that **if any Forge app added to this Developer Space exceeds its free usage allowance, the developer agrees to pay excess usage at the then-current price**. This scope is not limited to Chaos Engine. The full checkbox also links the [Developer Terms](https://developer.atlassian.com/platform/marketplace/atlassian-developer-terms/), [Privacy Policy](https://www.atlassian.com/legal/privacy-policy) and [Forge pricing](https://developer.atlassian.com/platform/forge/forge-platform-pricing/).

The Developer Terms §10.1 permits invoices for usage above each app's free allowance at then-current prices and allows pricing/allowance changes on notice. §10.2 makes fees non-refundable, assigns applicable taxes to the developer, and allows suspension/degradation/termination for overdue payment. §10.3 authorizes recurring charges to a payment method later added to the billing profile. The current [Forge Terms](https://developer.atlassian.com/platform/forge/developer-terms/) separately state that clicking their agreement enters the Forge Terms, Forge DPA and Standard Contractual Clauses. Forge billing documentation says that without a payment method, a failed invoice can trigger a 14-day pre-dunning period and eventual enforcement across the Developer Space. No payment method may be added. The owner must explicitly approve the exact CLI checkbox before `--accept-terms` may be used; approval to accept terms does not authorize paid usage or overage.

## Current official allowance and alert review

Reviewed 17 December 2026 against Atlassian's [Forge platform pricing](https://developer.atlassian.com/platform/forge/forge-platform-pricing/), [usage alerts](https://developer.atlassian.com/platform/forge/usage-alerts/), [Developer Space billing](https://developer.atlassian.com/platform/forge/developer-space/billing-for-developer-spaces/), [usage metrics](https://developer.atlassian.com/platform/forge/monitor-usage-metrics/) and [Developer Space insights](https://developer.atlassian.com/platform/forge/developer-space/developer-space-insights/) documentation. Recheck current official sources immediately before any authorized live operation; allowances and prices can change.

| Billable resource | Published free monthly allowance | Project stop ceiling (80%) | Project use policy |
|---|---:|---:|---|
| Forge Function duration | 200,000 GB-seconds | 160,000 GB-seconds | Used by resolver functions; do not start an operation if its projected use can cross the ceiling. |
| KVS reads | 0.1 GB | 0.08 GB | Used by persistence; minimize reads and stop before ceiling. |
| KVS writes | 0.1 GB | 0.08 GB | Used by persistence; minimize writes and stop before ceiling. |
| Logs written | 1 GB | 0.8 GB | Keep logs sparse and sanitized; stop before ceiling. |
| SQL compute duration | 1 hour | 0.8 hour | Not used; do not add SQL under this policy. |
| SQL compute requests | 100,000 requests | 80,000 requests | Not used; do not add SQL under this policy. |
| SQL data stored | 730 GB-hours | 584 GB-hours | Not used; do not add SQL under this policy. |
| Object Store requests | 5,000 requests | 4,000 requests | Not used; do not add Object Store under this policy. |
| Forge LLM input/output | 0 credits | 0 | Prohibited; no free allowance. |
| Forge Containers compute/memory | 0 vCPU-hours / 0 GiB-hours | 0 | Prohibited; no free allowance. |

The published free allowance is per app/month for the listed Forge capabilities, while Developer Space billing consolidates app usage into a shared billing account. The operational budget is therefore **$0 across the whole MuxTeam Developer Space**, not merely below one app's quota. Every app and any existing usage/charges must be included in the preflight. Any known or projected nonzero amount, charge, or liability blocks this project.

## Monitoring and stop procedure

Before and during any future authorized live work, the Developer Space billing admin/project owner must provide a current, reviewable whole-space usage baseline and confirm no payment method or paid subscription is being added. Record the UTC check time, dashboard/export source, date range, data refresh time, all apps/resources covered, current usage, current charges, and projected operation usage in `docs/VERIFICATION.md`. Do not commit private billing records or account data; keep only sanitized totals and evidence references.

1. Inspect the MuxTeam Developer Space Insights view and its top-app resource view, then inspect the Developer Space billing/usage view for consolidated current charges and resource usage across apps. The Insights resource ranking is limited to its documented top three apps and 30-day window; it alone is not a complete whole-space ledger. Use the billing admin's complete usage view/export to reconcile all apps/resources. If that access/export is unavailable, stop.
2. Inspect Chaos Engine's per-app usage and all installation sites/environments. Current usage metrics documentation states the usage dashboard refreshes daily at 12:00 UTC. Record freshness; if stale or unable to bound the upcoming usage, stop rather than relying on a stale percentage.
3. Platform email alerts are automatic at **50%, 75%, 90% and 100%** of resource allocation. Current documentation does not offer configurable 70% or 80% thresholds. Do not claim those alerts are configured. Use the 50% warning and 75% alert as earlier stop warnings; a reliable monitor must still enforce a hard project stop at or before 80% of every allowance. Alerts go to app contributors and Developer Space billing admins after app assignment and required consent.
4. Before starting a resource-consuming operation, calculate a conservative upper bound for its expected function, KVS read/write and log usage, add it to already observed usage, and verify the projection remains below each stop ceiling. Recheck immediately after. If the estimate, data, or whole-space totals are uncertain, stop.
5. Stop all live resource-consuming work at or before 80% of any applicable allowance, on any projected overage, or upon any nonzero cost/liability. Do not resume until the owner reviews the evidence and explicitly authorizes an allowed action under the $0 policy.

The app resource usage API is per app and requires separate Atlassian Gateway authentication; do not create API tokens or build an external monitoring service for this project without explicit owner authorization. Local bounds such as the 200-issue import and storage caps are not proof of a Forge billing ceiling.

## Application-level resource controls

- P0 uses explicit user actions only: no schedules, background jobs, polling loops, automatic rescans, or unnecessary browser-triggered invocations.
- Keep existing pagination, 200-issue import cap, payload/storage caps, history limits, bounded cleanup, retries and sparse safe logging. Do not raise these limits without reviewing the $0 budget and monitoring evidence.
- Reuse authorized snapshots and cached in-memory data for a single user operation where correct; avoid redundant Jira/KVS reads and writes. Never trade authorization or correctness for reduced usage.
- Do not add SQL, Object Store, external telemetry, Rovo/LLM, containers, or new paid/consumption-based services.
- Every resolver now checks `CHAOS_ENGINE_USAGE_SNAPSHOT` before Jira or product-storage work. Missing, malformed, stale (>26 hours), incomplete, nonzero-charge/forecast, paid-subscription, or payment-method state fails closed with `RESOURCE_BUDGET_BLOCKED`.
- The trusted operator-supplied JSON must cover all MuxTeam apps and include current-month per-resource usage for this app installation. The backend reserves a conservative 13 GB-seconds, 0.00225 GB KVS read, 0.00225 GB KVS write, and 0.000005 GB log-write bound before each resolver operation. A single expiring ledger and short KVS lock serialize reservations; baseline counters only move upward within a month. Boundary comparison rounds conservatively so an exact 80% projection is denied. The monitor variable is not configured yet, so all live resolver operations currently fail closed.
- The ledger is installation-scoped because Forge storage is isolated per installation. This milestone permits only the one authorized Jira development installation; any additional site/installation/environment requires a fresh space-wide and app-wide review and a verified shared budget strategy. Forge CLI registration, build, deployment, installation, and alert delivery are outside the resolver guard and require a separate owner-reviewed preflight.
- Native usage data refreshes daily, so this guard is a conservative reservation mechanism, not a live Forge meter. It cannot independently prove actual resource consumption or account for unobserved platform activity. Reconcile against Developer Console usage after any permitted run; if the snapshot is missing, stale, incomplete, or cannot safely bound the next operation, stop. NFR-013 remains BLOCKED until live monitoring, alert delivery, resource reconciliation, and the no-overage gates pass.

## Cost-control acceptance tests

These are required acceptance cases; local guard tests are identified separately from live acceptance:

1. **Whole-space preflight:** billing owner produces a sanitized current usage snapshot covering every MuxTeam app, environment, chargeable resource, current invoice/amount, and freshness. Missing apps, resource classes, or stale data fail closed.
2. **Allowance and thresholds:** verify the official allowance values and stop ceilings above; confirm actual platform alerts at 50/75/90/100 and document that custom 70/80 alerts are unavailable. Verify that 50/75 notifications reach the responsible owner. Do not accept billing consent solely to enable alerts.
3. **80% hard stop:** using synthetic meter values, prove every cost-bearing operation is rejected before projected usage reaches 80% of any allowance; at 80% and above it remains stopped. Check boundary values immediately below, at, and above 80%.
4. **Unknown/stale monitor:** simulate missing, stale, partial, or inconsistent usage values and prove the operation stops with a safe `MONITORING_UNAVAILABLE`/blocked state, without Jira or Forge writes.
5. **No-cost operation profile:** verify zero calls to paid/no-free-allowance services, no schedules/background activity, bounded resolver/Jira/KVS/log volume, no payment method/subscription changes, and no financial agreement acceptance.
6. **Space-wide reconciliation:** after a permitted, explicitly authorized test, reconcile before/after whole-space and app-level counters and confirm projected and actual usage stayed below stop ceilings with no charge. If platform data cannot be reliably reconciled, do not run the test.
7. **Local fail-closed regression (T-026):** test absent/invalid/stale/incomplete snapshots, charge/payment fields, all four 80% resource boundaries, repeated reservations, higher observed baselines, malformed ledger state and lock contention. These tests prove the pure guard logic only, not Forge KVS or billing behavior.

Current result: T-024 and T-025 **BLOCKED**; T-026 **PASS locally**. Owner-reported charges and forecast are $0, but resource counters/freshness, alert delivery, live Forge KVS ledger behavior and after-run reconciliation remain unverified. This is a Phase 5B blocker.

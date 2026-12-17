# Zero-cost and Forge resource control

**Policy:** Chaos Engine's budget is $0. This document applies to both developers and every phase. It overrides feature, deployment, release and hackathon deadlines. No payment method, paid service, subscription, Rovo/LLM usage, container usage, overage, or new financial obligation is allowed without explicit project-owner authorization.

## Current status

- **BLOCKED for live Forge work.** The Forge registration prompt requires acceptance of Developer Terms and Privacy Policy and includes agreement to be billed for usage above free allowances. It was cancelled. No app ID was assigned, and no Forge deployment/install or Jira operation occurred.
- No MuxTeam Developer Space resource/billing data was inspected in this checkpoint. There is no verified usage baseline for the space, its other apps, or Chaos Engine. Payment-method status is not verified; this workflow has not registered one.
- No Forge usage alert has been verified or configured for this app. Native alerts require an app assignment and any applicable consent steps.
- Current local tests use synthetic data and a mocked Forge bridge; they do not incur Forge platform usage or prove live cost controls.

Do not resume registration/deployment or any Forge resource-consuming operation unless the owner has explicitly authorized the exact registration agreement and the whole-space monitoring gate below is met. Never infer that free quotas or a missing payment method remove billing liability.

## Current official allowance and alert review

Reviewed 17 December 2026 against Atlassian's [Forge platform pricing](https://developer.atlassian.com/platform/forge/forge-platform-pricing/), [usage alerts](https://developer.atlassian.com/platform/forge/usage-alerts/), [Developer Space billing](https://developer.atlassian.com/platform/forge/developer-space/billing-for-developer-spaces/), [usage metrics](https://developer.atlassian.com/platform/forge/monitor-usage-metrics/) and [Developer Space insights](https://developer.atlassian.com/platform/forge/developer-space/developer-space-insights/) documentation. Recheck current official sources immediately before any authorized live operation; allowances and prices can change.

| Billable resource | Published free monthly allowance | Project stop ceiling (80%) | Project use policy |
|---|---:|---:|---|
| Forge Function duration | 200,000 GB-seconds | 160,000 GB-seconds | Used by resolver functions; do not start an operation if its projected use can cross the ceiling. |
| KVS reads | 0.1 GB | 0.08 GB | Used by persistence; minimize reads and stop before ceiling. |
| KVS writes | 0.1 GB | 0.08 GB | Used by persistence; minimize writes and stop before ceiling. |
| Logs written | 1 GB | 0.8 GB | Keep logs sparse and sanitized; stop before ceiling. |
| SQL, Object Store | Allowances exist in current pricing | 80% of current official allowance | Not used by this app; do not add or enable these services under this policy. |
| Forge LLM, Containers | No free monthly allowance | 0 | Prohibited. No Rovo/LLM calls or container service. |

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
- Current resolver code has no live usage meter or automatic 80% circuit breaker. Do not treat application caps or mock tests as such a guard. NFR-013 remains BLOCKED until preventive ceilings and reliable whole-space monitoring are demonstrated.

## Cost-control acceptance tests

These are required acceptance cases, not yet passed:

1. **Whole-space preflight:** billing owner produces a sanitized current usage snapshot covering every MuxTeam app, environment, chargeable resource, current invoice/amount, and freshness. Missing apps, resource classes, or stale data fail closed.
2. **Allowance and thresholds:** verify the official allowance values and stop ceilings above; confirm actual platform alerts at 50/75/90/100 and document that custom 70/80 alerts are unavailable. Verify that 50/75 notifications reach the responsible owner. Do not accept billing consent solely to enable alerts.
3. **80% hard stop:** using synthetic meter values, prove every cost-bearing operation is rejected before projected usage reaches 80% of any allowance; at 80% and above it remains stopped. Check boundary values immediately below, at, and above 80%.
4. **Unknown/stale monitor:** simulate missing, stale, partial, or inconsistent usage values and prove the operation stops with a safe `MONITORING_UNAVAILABLE`/blocked state, without Jira or Forge writes.
5. **No-cost operation profile:** verify zero calls to paid/no-free-allowance services, no schedules/background activity, bounded resolver/Jira/KVS/log volume, no payment method/subscription changes, and no financial agreement acceptance.
6. **Space-wide reconciliation:** after a permitted, explicitly authorized test, reconcile before/after whole-space and app-level counters and confirm projected and actual usage stayed below stop ceilings with no charge. If platform data cannot be reliably reconciled, do not run the test.

Current result for T-024/T-025: **BLOCKED**. No whole-space usage baseline, app alert delivery, billing dashboard access, or actual 80% guard has been verified. This is a Phase 5B blocker.

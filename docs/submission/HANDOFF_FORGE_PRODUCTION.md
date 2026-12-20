# Production handoff for the authorized Forge teammate

## Current status — 20 December 2026

PR #18 merged at `8963e83`; hosted CI 50638329496 passes. The owner approved a session-only Codegeist profile while deferring (not completing) original FR-002 and FR-067/068. T-036 records live PLAT acceptance. The owner moved actual CSV-file and separate-user permission-denial checks to a private production test stage before public sharing. Official pricing/source review finds no billable Forge operation in the active bridge/UI path; Console usage is delayed and has no exact cutoff. One production deployment is authorized only after release CI/build, read-only security, and source-based $0/80% metered-exposure gates pass. Do not enable sharing. Do not run legacy resolvers, reset the old ledger, reinstall development, register, add payment, or submit to Devpost.

## Current guard status — 19 December 2026

The existing development 2.3.0 PLAT app returned `RESOURCE_BUDGET_BLOCKED` from `getContext`; `listSnapshots` was not reached. The encrypted usage variable cannot be inspected through Forge CLI, and the public error does not distinguish parser rejection from reservation failure. A confirmed stale-lock defect is fixed locally: KVS TTL cleanup is asynchronous, so `FAIL_IF_EXISTS` may reject expired leases until cleanup; locks now use owner-conditional custom-entity transactions. Full local check passed 59 unit/integration and 6 browser tests plus lint/typecheck/audit/build/Forge compile. After adding the concurrency regression, unit tests pass 60/60 and lint/typecheck pass again; production source was unchanged. No redeploy/retry/reinstall or production deploy occurred; live cause verification and release gates remain blocked.

## Latest development status — 19 December 2026

Existing app development deployment 2.3.0 succeeded and the pre-existing PLAT installation is current. The live two-resolver smoke remains pending the already-authorized one-time page open. Owner-provided Developer Console baseline observed at 2026-12-19T17:31:34Z: one app, 2.3225/200000 GB-seconds, other displayed counters zero, current/forecast USD 0, no payment method; active Forge hosting subscription with January 1 estimated bill USD 0. Exact metric cutoff unavailable. Official App Resource Usage API docs have no freshness watermark or documented lag; the console-reported one-hour maximum is recorded only as a derived conservative lower bound, not an actual cutoff. No production deployment or release authorization is implied. See `docs/VERIFICATION.md` and `docs/COST_CONTROL.md`.

**HOLD — Live Jira functionality is UNVERIFIED.** No Forge CLI command, Developer Console operation, deployment, installation, smoke test or Jira/KVS call was performed for this documentation stage. Melis has no Forge or Developer Console access. Every command below is for a teammate with the appropriate access and separate authorization. This handoff grants no permission to run it.

## Historical authorized operator preflight — 19 December 2026

- This status supersedes the historic preflight note above. Forge CLI 16.2.0 is authenticated; `forge context` confirms the existing app ID and development 2.2.0 installation on `one-atlas-argz.atlassian.net`, `nodejs24.x`, and scopes `read:jira-work` / `storage:app`. The CLI cannot read the app's Developer Space association or usage metrics with the current modern token.
- Production and staging deployment/install lists are empty. Development has the previously approved one-time smoke authorization configured and the sentinel was verified without printing it. `CHAOS_ENGINE_USAGE_SNAPSHOT` is absent; staging and production have no environment variables. Do not register or reinstall.
- The owner reports that the 19 December Developer Console showed zero resource counters, $0 MuxTeam charges/forecast, and no payment method. This is owner-reported only: no exact capture/data-through time, sanitized export or independently complete all-app inventory is available. Official Forge usage CLI is unavailable (`forge usage` is not a command).
- The owner previously approved exactly two ordered development resolver calls (`getContext`, then `listSnapshots`) against that reported zero baseline, within the finite reservations documented in `docs/COST_CONTROL.md`. This narrow smoke remains authorized, but requires one authenticated browser open; no smoke call ran during this preflight. The normal usage snapshot remains unset and normal operations fail closed.
- Local guard validation now requires separate `observedAt` and `dataThrough` times and rejects stale/inconsistent measurements. This change is not deployed. The per-installation KVS ledger cannot enforce an aggregate app-wide ceiling across multiple production installations; production and sharing remain on HOLD until an enforceable bound and live acceptance exist.

App ID — `f89eb61b-1333-49c1-a8ab-9a5f8a5f5ec9`. Main at `8787594` records development 2.0.0. The unmerged cost-controls branch records development 2.2.0 and a blocked page launch. Neither record establishes the current deployment or production readiness. The development page URL is unsuitable for judges.

## Access check

- [ ] [PENDING] Confirm Forge CLI login under the correct Atlassian identity. If needed, run `forge login` privately and follow its prompts. Never post credentials, tokens or CLI logs.
- [ ] [PENDING] In [Developer Console](https://developer.atlassian.com/console/myapps/), confirm the existing app ID, MuxTeam Developer Space and contributor access.
- [ ] [PENDING] Verify permission to deploy production, manage production variables and edit Distribution controls. Confirm the app has no Marketplace submission or licensing restriction on link sharing.
- [ ] [PENDING] Verify read access to Usage, Billing and charges for the entire space and application details for every app.
- [ ] [PENDING] Confirm an authorized site administrator for the development site and a separate approved external test site. Confirm Jira project and issue visibility with the tester.

From the reviewed checkout, the authorized operator can inspect identity and installations without opening the app.

```sh
forge --version
forge whoami
forge context
forge environments list
forge install list
```

Stop on an identity mismatch. Do not register another app, accept new financial obligations or add a payment method. A previous bootstrap exception has been consumed. The development smoke exception is outside this plan.

## Why production is on hold

These are static findings from [the guard](../../src/platform/usageBudget.ts), [resolvers](../../src/resolvers/index.ts) and [UI](../../static/app/main.tsx) at `8787594`. Synthetic demonstration results use a local mock bridge. All counts below are projections for the equivalent successful live path, not metered usage.

1. **Expiry.** Normal calls require a valid `CHAOS_ENGINE_USAGE_SNAPSHOT` with zero charges and forecast, no paid subscription or payment method, all apps reviewed and complete valid resource totals. An observation older than 26 hours or outside the current UTC month is rejected. A December snapshot expires before [judging, January 5–February 3, 2027](https://codegeist2026.devpost.com/rules). January 1 and February 1 each require new period evidence. The monthly ledger starts again only with a valid new baseline. [Variable updates require redeployment](https://developer.atlassian.com/platform/forge/cli-reference/variables-set/).
2. **Contention.** History requests run three at once. Preview and reopening scenarios or runs request risk and recommendations in pairs. The installation has one exclusive reservation lock with a 30-second expiry. Overlap can cause rejection before business logic. The lock normally releases after reservation. Serializing one UI would still leave other tabs and users to consider.
3. **Uniform cost.** Each resolver reserves 13 GB-seconds, 0.00225 GB each for KVS reads and writes, and 0.000005 GB of logs. From an empty baseline, 35 successful reservations consume 78.75% of each KVS allowance. The 36th projects 81% and is refused. The 10% operational target is exceeded on call five. A higher reported baseline can overlap earlier reservations because the monthly ledger retains them.
4. **Aggregate exposure.** [Forge storage is isolated by installation](https://developer.atlassian.com/platform/forge/storage-reference/kvs/). [Monthly free allowances apply per app](https://developer.atlassian.com/platform/forge/forge-platform-pricing/). Three separate sites could each reserve 45% locally, totaling 135% in projections. A local ledger cannot prove a global ceiling. Rejected calls can still consume platform resources.

| Successful path | Resolver count | Reservation against each KVS allowance |
|---|---:|---:|
| Judge guide with CSV | 2 launch + 5 import + 2 preview + 5 run + 5 comparison + 1 export = 20 | 0.045 GB or 45% |
| Full synthetic golden workflow reproduced live | 20 + 3 reopen scenario + 1 reopen comparison = 24 | 0.054 GB or 54% |

Assume a new snapshot, single-page histories and no refreshes, retries or failures. Nine operations are automatic history reads. The numbers exclude setup and extra judge actions. Actual app and whole-space use, freshness, alert coverage and remaining headroom are [UNKNOWN]. Recount on the release commit.

## Choose an operating plan

| Option | Benefit | Cost, risk and scope |
|---|---|---|
| A. Manual monitoring and updates | Minimal engineering for a controlled test | High operator burden, frequent authorized redeployments and availability gaps. Does not bound unknown installations. |
| B. Bounded judge operation | Reduce contention and derive enforceable per-operation limits | Medium to high engineering effort across UI, resolvers and guard. Requires measured freshness, safe reconciliation and an aggregate bound including failures. Unproven until reviewed and tested. |
| C. Organizer coordination | Clarify permitted judging sites, windows and maintenance | Low engineering effort. Depends on written approval and an enforceable test plan. Does not itself solve cost or installation requirements. |

**Recommendation — B plus C.** Review B separately and request guidance now. Keep production on hold until the complete bound and monitoring plan are proven. Do not disable the guard, extend expiry to span judging, invent readings, discard reservations, automatically retry, copy smoke authorization to production, assume each installation gets a free allowance, or ship the simulated bridge. No payment method is not evidence of zero liability.

### Draft for Devpost or the community forum — unsent

> Hello Codegeist organizers,
>
> MuxTeam is preparing Chaos Engine, a Forge app for Jira. We want judges to install and test it reliably while respecting a strict zero-cost limit. Would you accept a controlled installation on designated judge sites or a time-boxed testing window during January 5–February 3? If so, could you confirm the number of sites, expected sessions and how to arrange access without excluding reviewers?
>
> Our usage safeguards require fresh monitoring evidence. Forge requires redeployment for environment variable updates. Is operational maintenance limited to refreshing usage evidence on the same reviewed code permitted after the deadline? How should we document it, and what availability do you require outside a scheduled test window? We will keep the submission materials unchanged after the deadline and wait for your guidance before relying on any exception.
>
> Thank you, MuxTeam

## Decisions before deployment or sharing

- [ ] [PENDING] Record organizer guidance, required availability, authorized sites, maximum sessions, maintenance responsibility and fallback if the monitor expires.
- [ ] [PENDING] Review [cost controls](../COST_CONTROL.md) and current official pricing immediately before any consumption. Record capture and data-through timestamps, source, every app, actual usage, pending usage, charges, forecast and thresholds. Verify alerts at 50%, 70% and 80% where supported. Document unavailable thresholds and tested alternatives. Stop on incomplete, stale or uncertain evidence.
- [ ] [PENDING] Prove worst-case aggregate headroom including simultaneous sites, repeat activity, failed calls, monitoring and deployments. Target below 10%. Stop before 80% of any allowance. No overage, paid features or new obligations.
- [ ] [PENDING] Confirm separate authorized development acceptance for import, permissions, revoked access, isolation, storage, recovery and export. The prior two-call smoke is the only current live resolver authorization. Preserve the read-only Jira boundary.
- [ ] [PENDING] Select the reviewed merged release commit, passing CI, approved environment, verified production configuration and rollback plan under [release policy](../RELEASE_MANAGEMENT_POLICY.md). Confirm production excludes the development smoke marker and test bridge.
- [ ] [PENDING] Decide who monitors throughout judging and who responds at the published support address. If any gate fails, withhold the link.

## Production procedure after all gates and explicit approval

1. From the approved commit check the source hash, build both bundles and lint the manifest. Use Node 24 and npm. The local Playwright suite requires Chrome or provisioned CI Chromium. Stop on any failure.

```sh
git rev-parse HEAD
npm ci
npm run check
git diff --check
forge lint
```

2. In Developer Console, select the existing app and verify the production environment. Only after approval, configure the validated current monitor using the [Forge variables command](https://developer.atlassian.com/platform/forge/cli-reference/variables-set/). Replace the placeholder privately with the complete reviewed single-line JSON matching the guard schema. Never run the literal placeholder. Do not commit monitoring data. If an approved configuration already exists, verify it before deploying.

```sh
forge variables set --environment production CHAOS_ENGINE_USAGE_SNAPSHOT '<REVIEWED_CURRENT_USAGE_JSON>'
forge deploy --environment production
forge install list --environment production
```

3. Confirm the [production deployment](https://developer.atlassian.com/platform/forge/cli-reference/deploy/) succeeded in Console → app → Deployments. Record environment, version, timestamp and source commit. An empty installation list before sharing is possible. Deployment alone does not produce judge acceptance.
4. Follow [Start sharing your app](https://developer.atlassian.com/platform/forge/distribute-your-apps/#start-sharing-your-app). In Console → Chaos Engine → Distribution → Distribution controls → Edit, choose **Sharing** for external admins. Organization-only sharing can exclude judges. Complete the app details, save changes, select **Jira** only and copy the installation link. Do not enable sharing if the resulting audience exceeds the approved bound.
5. [PENDING separately authorized external acceptance] Have an approved external site admin use that link, select their Jira site, review permissions and install. Confirm production version and run the [judge guide](JUDGE_INSTRUCTIONS.md) only within the approved budget. Record observed results, reconcile usage after reporting refresh and stop on unexpected behavior. Do not publish an untested link.

## Before the Devpost representative submits

- [ ] Update [Judge instructions](JUDGE_INSTRUCTIONS.md) with the verified external URL, actual admin navigation and consent, tested build/date, availability, monitored contact, video and verified scope. Retain warnings for outstanding limitations.
- [ ] Update [Devpost description](DEVPOST_DESCRIPTION.md) with that link, public setup URL, public video and dated live evidence only for checks that passed. Keep synthetic figures labeled. Convert relative repository links into public URLs in Devpost.
- [ ] Recheck the [submission checklist](SUBMISSION_CHECKLIST.md). A generated URL does not verify live operation. Remove unresolved claims or hold submission where required evidence is missing.

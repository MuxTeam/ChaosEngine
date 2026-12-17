# Chaos Engine — Permanent Engineering Standards

Applies to every agent, developer, task, sprint and release in this repository. Follow stronger user instructions and branch protection. No exceptions merely to finish a task or make tests appear green.

## 1. Start and scope

- Read AGENTS.md, README.md, docs/PROJECT_STATE.md, docs/ROADMAP.md, docs/FR.md and relevant architecture/model/verification sections. Inspect Git status, branch, remotes, recent commits, and fetch the canonical remote when available. Establish actual current progress and latest verified baseline; never repeat completed work or assume from a prior report.
- Respect user changes, existing architecture and contributor ownership. Do not silently discard, stash/pop or overwrite someone else's uncommitted work. Do not reset, clean, delete, force push or rewrite history destructively. If changes conflict with the task, isolate or report the conflict.
- Implement the requested milestone only, close relevant requirements and stop at the checkpoint. No unrelated rewrites, speculative features, parallel application implementations or unnecessary layers/dependencies.
- Keep the Forge-native TypeScript architecture. Reuse one Jira adapter, one domain model, one simulation engine and one app; no external infrastructure unless explicitly approved.

## 2. Code quality, resource and storage control

- Strict TypeScript, clear modules, stable public boundaries, validated input, deterministic math and readable code. Prefer the smallest maintainable solution; use existing utilities instead of copying logic. Do not create diagnostic workarounds as production functionality.
- Manage token/time use deliberately: targeted file reads and diffs, narrow searches, bounded logs; avoid repeatedly ingesting large files, repeated polling, repeated builds without changes or redundant agent work. Run focused tests while developing and the full required gate once at checkpoint. Do not skip required verification to save quota.
- Use one canonical npm lockfile. No unused libraries, redundant test suites, huge source dumps or unneeded generated assets. Preserve meaningful assertions and coverage; never disable tests, weaken them or suppress errors to get green.
- Permanent Storage Control: baseline workspace and tracked size at milestone start and end; inspect large-file growth. Exclude node_modules, .env, caches, logs, build outputs, temporary exports, raw private Jira data, credentials and generated artifacts from Git. Keep necessary versioned fixtures small and synthetic. Clean only clearly generated artifacts of the current task, never user files or unclassified assets. Report size before/after, material growth, and any justified exception. No silent deletion of releases or user data.
- Do not generate redundant documentation. Update canonical files in place, keeping entries accurate and concise.

### Strict zero-cost and resource policy

- Project budget is **$0**. Never register a payment method, activate a paid service/subscription, enable billable capabilities, or knowingly incur Forge overage.
- Never accept Forge, Developer Space, or hackathon terms that create a financial obligation without explicit project-owner authorization. A free allowance or absent payment method does not remove liability; never assume otherwise.
- Before normal Forge tests or other resource-consuming operations, verify current official pricing/free allowances and inspect actual MuxTeam Developer Space usage across all apps plus this app's metered resources. Record the date, data freshness, source and thresholds. If monitoring is unavailable, stale, incomplete or cannot cover the whole Developer Space, stop and report the blocker.
- **One-time bootstrap exception:** a project owner may explicitly authorize the first development deployment and installation before historical app metrics exist. This exception is limited to one deployment and one installation on the confirmed development site when Forge CLI evidence shows no earlier deployment/installation. Beforehand, bound the operation and verify the app has no install lifecycle function, trigger, schedule, or automatic resolver call. Do not open the app or invoke resolvers/Jira/KVS during bootstrap. Immediately inspect actual app and whole-space usage afterward; if data is not yet available, stop all normal operations until a fresh complete monitor is established. This exception does not waive the $0 budget or the 80% hard stop, and it cannot be used for repeated deployment, installation or live functional tests.
- Stop resource-consuming work before any billable capability reaches 80% of its applicable monthly free allowance, including projected usage of the operation about to run. The 10% live-test objective is an operational target; 80% is the mandatory ceiling. Use a lower stop point when data freshness or uncertainty requires it. Do not perform an operation if its worst-case usage cannot be bounded below the stop point.
- Configure platform usage alerts at 50%, 70% and 80% where the platform supports configurable alerts. Record unsupported thresholds and use an available, reliable monitor. Do not claim alerts are configured unless tested.
- Prevent avoidable consumption: no polling/background jobs/scheduled scans in P0, no unnecessary Forge invocations, Jira calls, storage reads/writes or logs, no Rovo/LLM, containers, SQL or Object Store unless free, monitored and explicitly authorized. Keep existing import, payload, retention, execution and storage bounds; add app-level usage guards where feasible without creating greater metered overhead.
- Apply these constraints to both developers and all phases. They take precedence over feature completion, integration, deployment, release, contest deadlines and other milestones. Report actual usage, alert/monitor limitations, and remaining risk at every live checkpoint.

## 3. Product and security invariants

- Requirements IDs are stable. Read-only Jira P0: no issue creation, reassignment, transition, deletion or other mutation. Write hypothetical data only to app-owned storage. Jira issue search can use POST because it is read-only.
- User-scoped Jira data and trusted resolver authorization. Never replace a blocked user-scoped call with unchecked app privileges. Never expose inaccessible issue/owner information via graph, saved runs, aggregate metrics, logs or exports.
- No secrets, credentials, private records, user database dumps or sensitive trace output in Git. Synthetic fixture data is labeled as such.
- AI must not invent estimates, dependencies, or personal suitability/performance. Pure engine is deterministic and explainable; missing inputs produce a limitation, not fabricated values.
- No mock-only success: required Jira integration must be validated in a real authorized development site. If unavailable, record BLOCKED rather than concealing the limitation.

## 4. Permanent project management files

- docs/FR.md: canonical FR/NFR IDs, acceptance criteria and scope.
- docs/ROADMAP.md: milestone and sequencing; do not expand P0 without a documented reason.
- docs/PROJECT_STATE.md: actual verified state, version, checkpoint, known blockers and next step.
- docs/REQUIREMENTS_TRACEABILITY.md: status per FR/NFR, test/evidence reference and exceptions. Preserve IDs; new requirements receive new unique IDs.
- docs/VERIFICATION.md: real commands, test totals, pass/fail/blocked, environment and live results. No fabricated evidence.
- docs/COST_CONTROL.md: strict $0 policy, current official Forge allowances, whole-space monitoring, resource ceilings and cost-control acceptance evidence.
- docs/CHANGELOG.md: only actual completed changes and known limitations; documents may have a revision independent of product version.
- docs/DECISIONS.md: short durable architecture/security decisions; mark proposals vs verified.
- docs/RELEASE_MANAGEMENT_POLICY.md: SemVer, tagged verified releases, release evidence and rollback.

Update affected documents and traceability at each checkpoint. Status vocabulary: VERIFIED (evidence), PARTIAL, MISSING, BLOCKED, DEFERRED. Do not mark a requirement VERIFIED solely because a spec, screenshot, stub, generated fixture or mock exists.

## 5. Verification and acceptance

- Run required lint, strict typecheck, unit/integration tests, build, git diff --check and relevant UI or end-to-end verification. Use exact repo scripts rather than assuming a script exists.
- At delivery, require tests for the milestone's acceptance criteria, preservation of applicable regression tests, real Jira integration where possible and review of auth/non-destructive guarantees.
- Keep test outputs concise and track command, environment, counts, exit code, evidence and actual blockers. Report skipped tests separately from passed tests. A failed or missing gate must not be merged/released as verified.
- Assess baseline failures honestly; do not change unrelated failed tests merely to clear the gate. Record reproducible limitations and their effect.

## 6. Mandatory Git checkpoint and PR lifecycle

Once the repository/remote and normal Git workflow are authorized, routine safe commit/push/PR/merge operations do not require repeated confirmation. Follow repository rules and actual permission limits; never bypass them.

1. Inspect status, remotes and current branch; fetch and synchronize the intended base without discarding local work. If no repo exists, establish intended GitHub destination with user before pushing.
2. Use a dedicated feature/sprint branch based on the latest verified canonical branch. Never commit sprint changes directly to main. With multiple developers, use distinct branches, agree interfaces, preserve ownership and review potential conflicts.
3. Make meaningful, bounded checkpoints; run verification and inspect diff. Inspect staged files for secrets, private records, databases, binaries, caches, oversized generated artifacts, unrelated changes and user files.
4. Commit only intended verified changes. Commit summary and body describe what changed, the reason, test results, remaining limitations and report/FR references.
5. Push the feature branch normally; no force-push, history rewrite, destructive reset or unreviewed main overwrite. Create or update the PR. Summarize FR coverage, tests, file changes and limitations.
6. When the task includes delivery/merge and all required checks, reviews and branch protections pass, merge through the permitted PR flow; do not bypass protections. Wait/poll efficiently, not continuously. If CI or required review is blocked/failing, keep the branch/PR open and report the exact blocker.
7. After a permitted merge, synchronize local main, verify resulting commit/CI and working tree. If merge/push is not authorized or remote credentials unavailable, preserve branch and report what remains.
8. Report branch, base/ancestry, commit hash, changed-file count, staged-content review, push/PR/merge status, CI and final working-tree state. User-owned pre-existing changes may remain and must be reported, not deleted.

No release or production deployment without the correct acceptance gates and authorized destination. Release management follows the policy; staging verification is not production release.

## 7. Two-developer ownership

Follow the active ROADMAP ownership table: platform/engine versus product UI/quality. Never overwrite the other lane; coordinate common package/lockfile, contract and documentation changes through the shared-file integration owner. Each developer uses a separate feature branch and cross-reviews the other developer’s PR.

## 8. Final delivery report

- Scope implemented, FR/NFR IDs and states.
- Actual test/build/CI/live Jira results, PASS/FAIL/BLOCKED and remaining risks.
- Storage and dependency changes.
- Git branch, commit, push, PR and merge status (if applicable).
- Docs/checkpoint updates, version and next milestone.
- Never claim deployment, merge, release or verified results that did not occur.

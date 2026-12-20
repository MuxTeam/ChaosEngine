# Release management policy

## Production deployment checkpoint — 20 December 2026

The existing app is deployed to Forge production as version `2.0.0` at `2026-12-20T15:07:58.445Z`; production is not installed or shared. PR #19 merge CI 50641535717 passes. The approved judging scope defers FR-002 and FR-067/068, which remain PARTIAL. Private production checks for downloaded CSV contents and separate-user permission isolation must pass before enabling sharing. Preserve the $0 budget and 80% hard stop.

## Versioning and gates

Use Semantic Versioning. Each release is tied to one immutable verified source commit, release tag and versioned package/build identity. Never reuse a tag or silently overwrite an existing release. Distinguish planning document revisions, local builds, development deployments, staging, release candidates and production releases.

Follow the mandatory feature-branch/PR workflow in AGENTS.md. No direct sprint commits to main. Merge only when required validation, review and CI pass; production deploy requires an authorized site/environment. For Forge, validate manifest, permission scopes, installed app version and actual target environment. Do not manufacture Windows/Android installers for a Jira-only application.

## Release record

- Release/version and tag, timestamp, source commit hash, canonical branch and merged PR.
- FR/NFR changes and traceability, changelog and known issues/limitations.
- Actual lint/typecheck/test/build/CI and authorized real Jira verification results.
- Forge deployment/install environment and verifiable app/version evidence, compatible runtime/configuration and required scopes.
- Versioned distributable files if applicable: file names, bytes, SHA-256 and manifest. Avoid publishing private snapshots, credentials, raw fixtures containing user data or unnecessary large artifacts.
- Setup and upgrade instructions, compatibility and storage/schema migration notes.
- Rollback plan: previous verified commit/deployment version, compatibility review; never imply rollback can be automatic when Forge platform behavior has not been checked.

If any acceptance gate is failing or blocked, retain the branch or development deployment as such and explicitly withhold release. Keep release records immutable; publish corrections as distinct versions. Clean obsolete local generated artifacts under Permanent Storage Control, but never silently remove published release artifacts.

## Current status

No app release has occurred. The existing Forge app ID is registered and development 2.4.0 is installed. PR #18 is merged at main `8963e83`; merge CI 50638329496 passes. The owner-approved Codegeist judging scope defers original FR-002 and FR-067/068, which remain PARTIAL. The owner authorizes one production deployment as a private test stage after release-commit CI, production build, read-only security and $0/80% metered-exposure gates pass. Actual CSV-download and separate-user permission-isolation checks must pass in that private stage before any public sharing. Do not enable sharing during this task. Preserve the $0 budget and 80% hard stop; never add payment or accept overage liability. See `docs/submission/JUDGING_RELEASE_SCOPE.md`.

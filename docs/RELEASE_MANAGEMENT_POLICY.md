# Release management policy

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

No app release has occurred. The existing Forge app ID is registered and development 2.4.0 is installed. PR #18 remains draft at review checkpoint `0c78efe`; hosted CI 50635404833 and 50636868086 pass, and limited live development acceptance is recorded. Production is blocked because P0 FR-002 and FR-067/068 are not satisfied by session-only history/server validation; live permission-denial and actual CSV download checks are outstanding; and usage freshness/completeness is not independently proven. The unused storage scope remains because Forge lint requires explicit major-upgrade approval to remove it. Do not merge or production-deploy until the P0 gates pass under normal PR protections. Preserve the $0 budget and 80% hard stop; never add payment or accept overage liability.

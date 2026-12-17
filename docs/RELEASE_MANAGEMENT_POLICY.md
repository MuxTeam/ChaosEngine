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

No app release has occurred. The v0.1.0 source and Phase 5A local verification are not a verified release. Phase 5B is BLOCKED by NFR-013: strict $0 policy, no accepted Forge registration agreement, no app ID, and no verified current MuxTeam whole-space usage monitor. Never add a payment method or accept overage liability without explicit owner authorization. No release tag, production deployment or merge is authorized by local checks alone.

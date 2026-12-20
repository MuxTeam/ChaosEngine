# Codegeist judging release scope

**Owner approval:** The project owner explicitly approved a session-only Codegeist judging release on 20 December 2026. This approval defers durable Forge history and server-side project-context validation until after the hackathon. It does not change or complete the original P0 requirements FR-002, FR-067, or FR-068; they remain PARTIAL in `REQUIREMENTS_TRACEABILITY.md`.

## Approved judging profile

| Area | Judging-release acceptance | Full product P0 status |
|---|---|---|
| Project entry and Jira reads | Open the existing Forge project page; use the signed-in user's `requestJira` access; refuse an oversized/incomplete import and show the scoped snapshot. | Live T-036 development evidence PASS for the approved project and user. No claim of server-side context validation. |
| Simulations and recovery | Run a delay and owner-outage scenario, compare the hypothetical fallback, and keep all Jira issue data read-only. | T-036 live scenarios PASS; no Jira mutation occurred. |
| History | Save and reopen results only within the same open page session. State the reload/close limitation and export before leaving. | Judging scope approved; durable FR-067/068 remain PARTIAL and explicitly deferred. |
| CSV | Verify the actual browser download opens and contains the expected header and saved-result rows. | Pending live file validation; the prior UI success message alone is not acceptance evidence. |
| Permission isolation | From a separate existing user without access to the test project, open the app and verify it shows denial without exposing the first user's snapshot/history. Do not modify Jira permissions for this check. | Pending live denial evidence; automated tests are supporting evidence only. |
| Resource cost | Use only the direct bridge and in-browser engine/session path. No function, KVS, log, SQL, Object Store, LLM, or container operation is allowed in this profile. Preserve zero-dollar budget and 80% hard stop. | Source analysis in `COST_CONTROL.md`; latest Console evidence remains delayed and is not an exact meter cutoff. |

The profile is a bounded hackathon exception. It does not establish complete P0 acceptance, cloud persistence, multi-user shared history, production-scale permissions, or a general release. The release manifest requests only `read:jira-work`; there is no `storage:app` permission or backend resource path.

## Release gate

The owner authorizes one private production test deployment after the release commit's CI passes and build, read-only security, and $0/80%-metered exposure gates pass. Run the CSV and separate-user denial checks in production before enabling public sharing. Preserve the existing development installation. Do not reset the historical ledger, add payment, register another app, or submit to Devpost.

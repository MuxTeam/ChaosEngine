# Chaos Engine — Privacy notice

**Effective 20 December 2026 · MuxTeam · Codegeist judging release (Forge production 2.0.0)**

Chaos Engine is a read-only Jira Cloud project-page app for hypothetical dependency and resilience analysis. This notice applies to the session-only judging release, not future versions or the historical development backend.

## Data and purpose

The app uses the signed-in Jira user's access through the Atlassian Forge bridge and requests the `read:jira-work` scope. It reads the selected project context, authorized issue keys, summaries, status, assignee references, and dependency links as needed to construct a graph and simulate hypothetical disruptions and recovery. These calculations are for planning; the app does not change Jira work items, assignments, or permissions, and does not rank employees. Jira access is governed by the user's Jira permissions and the site administrator.

## Storage and sharing

The judging release processes and retains imported snapshots, scenario settings, and results in the open browser page's session memory. It has no reachable Forge function or hosted storage path and does not transmit issue data to an external service operated by MuxTeam. Session history is bounded to eight hours and is cleared on reload or close, context change, denial, or expiry when next used. A user-initiated CSV export creates a local file under the user's control; users should protect or delete copies according to their organization's data policies. Atlassian provides Jira and Forge and processes data under its own [privacy policy](https://www.atlassian.com/legal/privacy-policy) and applicable customer arrangements.

## Choices and support

Use only an authorized Jira project. Closing or reloading the app clears its session history. A site administrator can remove the app from the site. For privacy questions or help, contact MuxTeam via the [GitHub support channel](https://github.com/MuxTeam/ChaosEngine/issues). Do not post private Jira content, account identifiers, credentials, or exported files to public issues; request a private contact channel if needed.

This notice describes the current judging release's data handling. If later releases introduce durable history or additional processing, the notice must be reviewed and updated before those features are shared.

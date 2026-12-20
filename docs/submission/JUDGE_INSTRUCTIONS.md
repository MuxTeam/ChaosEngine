# Test Chaos Engine in Jira Cloud


**Development 2.4.0 live acceptance: partial PASS (20 December 2026).** On the existing authorized PLAT site, project import, issue-delay and owner-outage runs, a hypothetical recovery comparison and saved-run reopening were verified. CSV export success was displayed; the downloaded file was not independently verified. Production and external installation are not yet verified. These instructions describe the intended judge test. The reference numbers come from a synthetic demonstration. Candidate judge mode retains history only in the open app page (maximum 8 hours); reload/close clears it. Export CSV before leaving. Please wait for a validated installation link and confirmed test availability before attempting installation.

The owner-approved session-only Codegeist judging scope is documented in [JUDGING_RELEASE_SCOPE.md](JUDGING_RELEASE_SCOPE.md); it does not represent full P0 acceptance.


| Item | Details |
|---|---|
| Production installation | [PENDING external Forge installation URL] |
| Tested version and date | [PENDING production acceptance] |
| Available testing window | [PENDING confirmation, include time zone] |
| Help | [PENDING monitored MuxTeam email or Devpost contact URL] |
| Video | https://youtu.be/jDe2005FhBg |


## Setup


1. Use an authorized Jira Cloud test site. A site administrator must install the app. The tester needs access to the project and all ten test tasks. No developer CLI or API token is required for the judge.
2. Have the administrator open the installation link above, choose the test site and Jira, and review the requested Jira read and app storage permissions. Install only if authorized. If installation is unavailable, contact MuxTeam.
3. Have an authorized project administrator prepare the [ten synthetic tasks and six links](JIRA_DEMO_DATASET.md) or confirm an existing equivalent dataset. Keep the issue-key and test-account mapping handy. The app does not create the dataset.
4. Open the test project, find **Chaos Engine** in the project navigation under Apps and complete any prompted user authorization. Check the project badge before importing. [PENDING confirmation of navigation and consent on an external site.]


## Run one comparison


| Step | Action | Synthetic expectation |
|---|---|---|
| 1 | Paste the dataset’s key filter into **Optional project-scoped JQL**. Select **Import / refresh project** once. | Ten active issues and six blocking links. Check warnings before continuing. |
| 2 | Name the scenario “Release rehearsal”. Choose **Owner unavailable**, the owner of A/B/C, **5** working days and **Reachability and exposure**. | Three directly exposed tasks. |
| 3 | Choose **Validate and preview**. Review the risk explanation and recovery assumptions. | Two dependency branches converge at F. |
| 4 | Choose **Save scenario and run simulation**. Find H by its actual key in the graph and inspect its path. | Three direct plus five downstream issues. Eight unique issues, 80% blast radius and 20/100 resilience. |
| 5 | Select only A and B in the recovery controls. Leave C unchecked. Choose **Abstract fallback resource** for both and select **Save recovery and comparison**. | C alone remains exposed. Blast radius falls to 10%, a 70 percentage point improvement. Resilience is 90/100. |
| 6 | In **Saved history**, open **Runs** and select **Export report** for the baseline run. | A CSV for the saved baseline. Check that Jira assignees and statuses are unchanged. |


Keep downloaded data private. There is no need to refresh or repeat the run. The comparison represents a hypothetical intervention with assumed coverage.


## Known limitations


- The historic development backend can show **Resource budget blocked**. The candidate session version calls Jira directly without a Forge resolver. An error or denied permission can still interrupt a session. Stop there. Do not refresh or repeatedly retry. Contact MuxTeam at [PENDING monitored contact] with the step, time and time zone, and sanitized error heading. Never send credentials, account identifiers, private issue text or raw logs.
- If permission is denied, ask the test administrator to verify access. Do not broaden access to confidential projects. If the test data differs, use the dataset checklist before interpreting the numbers.
- Reachability shows possible exposure. It cannot establish a delivery date or confirm a backup person’s capacity. Session history depends on continued authorization and the page remaining open; it is never saved to hosted storage.
- External installation, separate live permission-denial testing and actual CSV file content remain unverified. Live Jira reads, in-session history and numerical comparison were verified on the existing development site; durable history and server-side context validation remain outside the candidate scope. See [T-036](../VERIFICATION.md).


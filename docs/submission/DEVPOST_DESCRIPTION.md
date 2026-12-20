# Chaos Engine


**Apps for Software Teams · MuxTeam · No bonus prizes**


See which release tasks depend on an unavailable teammate, then test a recovery plan before changing anyone’s assignments.


## The problem


Three days before release, the person responsible for three tasks becomes unavailable. The release lead can find the assigned tickets quickly. The harder question is which other teams will have to wait, and which two tasks would be worth covering first.


## What we built


Chaos Engine is a Forge project page for Jira. A release lead can choose a project-scoped set of issues, explore blocking links and model an unavailable owner, a delayed issue or a blocked issue. The dependency graph shows how disruption travels. The results separate direct impact from downstream exposure and count a task only once when paths converge.


The team can try hypothetical coverage, compare the affected tasks before and after, revisit a scenario saved in the open app session and export a CSV for a planning discussion. The model makes its assumptions visible. It does not rank employees or change Jira assignments.


## Synthetic demonstration results


**Synthetic demonstration (local mode).** In our ten-task example, three tasks lose their owner for five working days. Five more depend on them. Two branches meet at the integration build, so protecting just the two upstream tasks changes the outcome for the entire release chain.


With assumed backup capacity for A and B, modeled exposure falls from **8 of 10 to 1 of 10**, a drop from **80% to 10%** or **70 percentage points**. C remains exposed. That gives the team a concrete question to take to planning. Can someone actually cover A and B?


## How we use Forge and Jira


The Forge manifest registers a `jira:projectPage` module. In the judge-session candidate, React Custom UI uses the Forge bridge `requestJira` directly under the current user’s identity to check project access and read issues and links. Snapshots and hypothetical results are held in the open page session; no hosted storage calls or registered resolver are used. The manifest requests `read:jira-work` and retains an unused `storage:app` scope from the prior backend; removal requires a Forge major-upgrade approval. A deterministic TypeScript engine follows directed dependencies and explains the paths behind each result.


The local demonstration uses the same engine with a simulated bridge and synthetic data. The judge-session candidate uses the same Jira adapter and checks access again when retrieving session data. Closing/reloading the page clears its history; use CSV export to retain results.


## Evidence and limitations


**Limited live Jira verification (development 2.4.0, 20 December 2026).** On the authorized development site, a scoped import of nine real issues and one relationship, issue-delay and owner-outage simulations, a hypothetical recovery comparison, and reopening an in-session run passed. Separate live permission-denial isolation and actual CSV file content remain unverified. Production is not deployed or shared. Missing links or restricted visibility limit the model. Exposure does not predict days late, and assumed backup capacity does not establish availability.


- Judge installation link — [PENDING verified production sharing URL]
- Setup and testing — [Judge instructions](JUDGE_INSTRUCTIONS.md)
- Video — https://youtu.be/jDe2005FhBg
- Live evidence — [T-036 development evidence and remaining limitations](../VERIFICATION.md)
- Source — [MuxTeam/ChaosEngine](https://github.com/MuxTeam/ChaosEngine)


**Team** — Mustafa Özkürkcü, Melis Çolak, Davut Özcan, Ahmet Talha Yüksel. Melis Çolak is MuxTeam’s Devpost representative.


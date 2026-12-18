# Chaos Engine

**Apps for Software Teams · MuxTeam · No bonus prizes**

See which release tasks depend on an unavailable teammate, then test a recovery plan before changing anyone’s assignments.

## The problem

Three days before release, the person responsible for three tasks becomes unavailable. The release lead can find the assigned tickets quickly. The harder question is which other teams will have to wait, and which two tasks would be worth covering first.

## What we built

Chaos Engine is a Forge project page for Jira. A release lead can choose a project-scoped set of issues, explore blocking links and model an unavailable owner, a delayed issue or a blocked issue. The dependency graph shows how disruption travels. The results separate direct impact from downstream exposure and count a task only once when paths converge.

The team can try hypothetical coverage, compare the affected tasks before and after, revisit a saved scenario and export a CSV for a planning discussion. The model makes its assumptions visible. It does not rank employees or change Jira assignments.

## Synthetic demonstration results

**Synthetic demonstration (local mode).** In our ten-task example, three tasks lose their owner for five working days. Five more depend on them. Two branches meet at the integration build, so protecting just the two upstream tasks changes the outcome for the entire release chain.

With assumed backup capacity for A and B, modeled exposure falls from **8 of 10 to 1 of 10**, a drop from **80% to 10%** or **70 percentage points**. C remains exposed. That gives the team a concrete question to take to planning. Can someone actually cover A and B?

## How we use Forge and Jira

The Forge manifest registers a `jira:projectPage` module. React Custom UI invokes Forge resolvers through the Forge bridge. The adapter uses Jira REST under the current user’s identity to check project access and read issues and links. Forge app storage holds snapshots and hypothetical results. The scopes are `read:jira-work` and `storage:app`. A deterministic TypeScript engine follows directed dependencies and explains the paths behind each result.

The local demonstration uses the same engine with a simulated bridge and synthetic data. The production design uses the Jira adapter and checks access again when retrieving saved data.

## Evidence and limitations

**Live Jira functionality is UNVERIFIED.** External installation, Jira import, permission enforcement and persistence still require live acceptance. Resource controls can block operations. Missing links or restricted visibility limit the model. Exposure does not predict days late, and assumed backup capacity does not establish availability.

- Judge installation link — [PENDING verified production sharing URL]
- Setup and testing — [Judge instructions](JUDGE_INSTRUCTIONS.md)
- Video — [PENDING public YouTube URL]
- Live evidence — [PENDING tested build, date, scope and remaining limitations]
- Source — [MuxTeam/ChaosEngine](https://github.com/MuxTeam/ChaosEngine)

**Team** — Mustafa Özkürkcü, Melis Çolak, Davut Özcan, Ahmet Talha Yüksel. Melis Çolak is MuxTeam’s Devpost representative.

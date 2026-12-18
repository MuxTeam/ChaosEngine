# Ten tasks for a release rehearsal

**Synthetic demonstration (local mode). Live Jira functionality is UNVERIFIED.** Authorized Jira dataset — [UNCONFIRMED]. This is a manual recipe for an authorized human in a disposable test project. No Jira records were created for this guide.

The [golden fixture](../../fixtures/golden-project.json) defines issue IDs, owners, active flags and blocking links. The summaries, example keys and To Do status below are illustrative. They give the fixture a release story.

## Prepare the test project

1. Use a dedicated Jira Cloud project with issue linking enabled. Arrange three distinct, already authorized, assignable test accounts. Map them privately to alpha, beta and gamma. Do not purchase seats or publish account IDs. If these prerequisites are missing, stop and contact MuxTeam.
2. Create ten tasks with no parents, subtasks or additional links. Keep all active in a status outside the Done category. Record the actual Jira keys next to A through Y. The example assumes a project called DEMO with consecutive keys.
3. For each outgoing link below, open the source task and add **blocks** pointing to the destination. Verify the destination shows **is blocked by**. Add each relationship once. The adapter recognizes these English link descriptions. A differently configured link type can change the result.

| ID | Example key | Suggested summary | Assignee role | Status | Outgoing blocks | Blocked by |
|---|---|---|---|---|---|---|
| A | DEMO-1 | Freeze API contract | alpha | To Do | D | — |
| B | DEMO-2 | Confirm migration plan | alpha | To Do | E | — |
| C | DEMO-3 | Draft release notes | alpha | To Do | — | — |
| D | DEMO-4 | Implement API client | beta | To Do | F | A |
| E | DEMO-5 | Build migration script | beta | To Do | F | B |
| F | DEMO-6 | Assemble integration build | beta | To Do | G | D, E |
| G | DEMO-7 | Run release checks | gamma | To Do | H | F |
| H | DEMO-8 | Approve rollout | gamma | To Do | — | G |
| X | DEMO-9 | Update support FAQ | gamma | To Do | — | — |
| Y | DEMO-10 | Archive test evidence | gamma | To Do | — | — |

Check six directed links. A → D → F → G → H and B → E → F converge at F. C, X and Y have no links. All ten issues and their links must be visible to the tester.

## Import filter

Replace the sample keys with the ten actual Jira keys. Paste the following single line into **Optional project-scoped JQL** in the same project. Chaos Engine adds the project constraint. Omit ORDER BY.

```jql
key in (DEMO-1, DEMO-2, DEMO-3, DEMO-4, DEMO-5, DEMO-6, DEMO-7, DEMO-8, DEMO-9, DEMO-10)
```

The app uses account references for owners. Identify the account assigned to A, B and C from the private mapping. Do not assume the first dropdown entry is alpha. Local labels such as DEMO-A are fixture labels, not Jira keys.

## Synthetic expected results until live verification

Choose **Owner unavailable**, alpha’s account, **5** working days and **Reachability and exposure**. Cover only A and B with **Abstract fallback resource** for the fixture’s explicit unlimited capacity assumption. The local browser regression instead selects beta for both under assumed capacity. Neither choice modifies Jira.

| Measure | Original | Recovery |
|---|---|---|
| Direct | A, B, C | C |
| Downstream | D, E, F, G, H | None |
| Unique affected | 8 of 10 | 1 of 10 |
| Blast radius | 80% | 10% |
| Resilience score | 20/100 | 90/100 |

The synthetic difference is seven tasks and 70 percentage points. F counts once. If the imported graph differs, check actual keys, status categories, visibility, link directions and owner mapping before interpreting results. Do not change expected values to match an incomplete import.

Live comparison — [PENDING authorized test date, build, observed counts and discrepancies].

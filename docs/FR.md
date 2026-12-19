# Chaos Engine — Functional Requirements
**Version:** 0.1.0 | **Date:** 16 December 2026 | **Status:** Proposed specification

## 1. Product vision

Chaos Engine is a Jira-native organizational resilience simulator: it builds a graph of actual work items, ownership and dependencies, then models hypothetical disruptions in an isolated scenario. Teams can identify single points of failure, quantify downstream exposure, compare recovery strategies and decide what to change before a disruption occurs.

**Not a chatbot, employee scoring system or real fault injector.** A simulation must never change live Jira issues, remove workers, or interrupt actual services.

Primary users: project leads, engineering managers, delivery managers, Scrum masters and authorized Jira project members.

### MVP user journey

1. Open Chaos Engine inside a Jira project.
2. Select a permitted project or JQL scope; import work items.
3. Review dependency graph and baseline risk.
4. Select a disruption and its duration or magnitude.
5. Run a deterministic simulation.
6. Inspect affected work, blocker paths and assumptions.
7. Compare a proposed mitigation to the original scenario.
8. Save/share a permitted report.

### Scope and terminology

- **Snapshot:** immutable, timestamped and permission-scoped projection of Jira data.
- **Baseline:** unmodified snapshot under explicit planning assumptions.
- **Scenario:** non-destructive transformation of the baseline.
- **Impact:** model-derived exposure, not an observed outage or certain future delay.
- **P0:** mandatory for hackathon MVP; **P1:** differentiating additions after P0; **P2:** post-hackathon roadmap.
- All requirements below are proposed, not implemented.

## 2. Functional requirements (80)

### A. Jira / Forge foundation

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| FR-001 | P0 | Native project entry | Chaos Engine opens from a Jira Cloud project page hosted on Forge. |
| FR-002 | P0 | Project context | Active project identity is displayed and validated server-side. |
| FR-003 | P0 | Jira identity | App identifies the authenticated caller without a separate user account. |
| FR-004 | P0 | Authorized scope | Caller can choose an accessible project and cannot import unauthorized issues. |
| FR-005 | P0 | JQL import | Valid JQL restricts the imported issue set; invalid JQL produces actionable errors. |
| FR-006 | P0 | Paginated collection | Import follows Jira pagination until completed or an explicit documented limit is reached. |
| FR-007 | P0 | Minimum fields | Import issue ID, key, summary, status, assignee, priority, type, relevant dates, estimate where available, parent and issue links. |
| FR-008 | P0 | Snapshot metadata | Show source scope, import time, issue count, completeness and assumptions. |
| FR-009 | P0 | Refresh | Reimport creates a new snapshot without modifying past scenario results. |
| FR-010 | P1 | Multi-project scope | Authorized users include multiple accessible projects with cross-project dependencies. |

### B. Dependency graph and data quality

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| FR-011 | P0 | Typed graph | Work items become stable graph nodes and recognized relationships become typed edges. |
| FR-012 | P0 | Directed blockers | Explicit blocking links are normalized to predecessor → blocked successor direction. |
| FR-013 | P0 | Hierarchy | Parent-child relationships are represented separately from scheduling dependencies. |
| FR-014 | P0 | Ownership mapping | Assigned and unassigned work is distinguished; an owner can be linked to multiple issues. |
| FR-015 | P0 | Unknown relationships | Unsupported link types are shown or excluded with explanation, never silently treated as blockers. |
| FR-016 | P0 | Missing endpoints | Out-of-scope/unavailable links produce a non-identifying boundary marker and coverage warning. |
| FR-017 | P0 | Cycle detection | Cyclic blocking relationships are flagged; no infinite traversal or fabricated critical path occurs. |
| FR-018 | P0 | Completed work | Configured completed statuses are excluded from active delay propagation unless explicitly modeled. |
| FR-019 | P0 | Graph visualization | Users can distinguish issue nodes, blocking edges, impacted nodes and unknown boundaries visually. |
| FR-020 | P0 | Graph navigation | Search/select issue, zoom/pan, inspect node details and filter by status or impact. |
| FR-021 | P1 | Graph editing overlay | Users may propose hypothetical dependencies without modifying Jira. |
| FR-022 | P1 | Data-quality panel | Show estimate, ownership, link and date coverage; identify assumptions affecting results. |

### C. Scenario creation

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| FR-023 | P0 | Scenario wizard | Configure name, snapshot, disruption, parameters and simulation assumptions before execution. |
| FR-024 | P0 | Owner unavailable | Simulate temporary unavailability of a selected owner for N working days. |
| FR-025 | P0 | Issue delay | Simulate a selected work item becoming delayed by N working days. |
| FR-026 | P0 | Issue blocked | Simulate a work item being unavailable during a hypothetical disruption window. |
| FR-027 | P1 | Group unavailable | Select multiple owners or a user-defined group and simulate simultaneous unavailability. |
| FR-028 | P1 | Capacity reduction | Model a user-defined reduction in available work capacity without inferring individual productivity. |
| FR-029 | P1 | Multiple disruptions | Combine owner unavailability and issue delays in one scenario. |
| FR-030 | P1 | Permanent ownership loss | Model owner removal until manual reassignment in the scenario only. |
| FR-031 | P0 | Parameter validation | Reject invalid dates/durations, nonexistent nodes, and incompatible values. |
| FR-032 | P0 | Scenario preview | Show initial seed issues and affected source assumptions before simulation. |
| FR-033 | P0 | Business-day baseline | Use explicitly configured workweek/calendar with visible default Monday–Friday. |
| FR-034 | P1 | Custom templates | Save reusable disruption presets; no edits to underlying Jira records. |

### D. Simulation engine

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| FR-035 | P0 | Isolated execution | A simulation reads only its immutable snapshot and scenario configuration. |
| FR-036 | P0 | Baseline calculation | Calculate baseline exposure or schedule before comparing a scenario. |
| FR-037 | P0 | Seed impact | Identify incomplete issues directly affected by the selected event. |
| FR-038 | P0 | Transitive propagation | Traverse explicit blocking edges and mark downstream affected issues exactly once. |
| FR-039 | P0 | Branching and merging | Multiple paths to one issue do not double-count its exposure or blindly add parallel delays. |
| FR-040 | P0 | Delay model | When inputs are adequate, compute earliest-start/finish shifts using explicit dependency and availability assumptions. |
| FR-041 | P0 | Missing-data mode | If scheduling inputs are inadequate, report exposure/reachability without invented day-level forecasts. |
| FR-042 | P0 | Cycle handling | Cyclic components use reachability-only results or are excluded from scheduling with explanation. |
| FR-043 | P0 | Deterministic outputs | Same snapshot, scenario and engine version yield identical normalized results. |
| FR-044 | P0 | Explanation trace | Each indirectly affected item exposes the dependency path(s) explaining its impact. |
| FR-045 | P0 | Separate impact types | Directly affected issues, downstream exposed issues and scheduling delays are separate metrics. |
| FR-046 | P1 | Deadline sensitivity | If dates are known, identify possible deadline breaches and report missing dates separately. |
| FR-047 | P1 | Critical path | Calculate a dependency-based critical path only for acyclic models with known task durations. |
| FR-048 | P2 | Probabilistic simulation | Optional seeded Monte Carlo using explicit user-supplied distributions and documented uncertainty. |

### E. Risk analysis and results

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| FR-049 | P0 | Impact summary | Show direct, downstream, total unique impacted and active issue counts. |
| FR-050 | P0 | Impact proportion | Display unique impacted / eligible active issues, denominator included. |
| FR-051 | P0 | Impacted issue table | Filter impacted issues by type, status, priority and direct/indirect classification. |
| FR-052 | P0 | Visual blast radius | Show the original seeds, downstream cascade and unaffected graph regions. |
| FR-053 | P0 | Single points of failure | Identify ownership/dependency concentration through counterfactual tests, not employee performance scores. |
| FR-054 | P0 | Resilience indicator | Show an explainable scenario-level resilience metric with inputs and formula. |
| FR-055 | P0 | Evidence and limitations | Display data quality, modeled scope, timestamps, exclusions and estimate caveats beside results. |
| FR-056 | P1 | Risk distribution | Summarize affected work by projects, components or work-item categories where available. |
| FR-057 | P1 | Ranked failure points | Rank structural bottlenecks by unique downstream exposure, distinguishing shared and personal ownership. |
| FR-058 | P1 | Cross-scenario comparison | Compare two scenarios from the same compatible baseline with normalized metrics. |

### F. Mitigation and recovery

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| FR-059 | P0 | Mitigation overlay | Duplicate a scenario into a recovery variant without touching the original. |
| FR-060 | P0 | Hypothetical reassignment | Authorized user selects alternative permitted owner or an abstract fallback resource; assignment exists only in simulation. |
| FR-061 | P0 | Before/after analysis | Compare original and recovery results using same snapshot and assumptions; show absolute/percentage change. |
| FR-062 | P0 | Evidence-based recommendations | Suggest fallback ownership or dependency review using deterministic rules and affected issue links. |
| FR-063 | P1 | Capacity constraints | Apply explicitly entered fallback capacity; flag a recovery plan that exceeds it. |
| FR-064 | P1 | Dependency alternative | Compare a hypothetical blocker removal/replacement with the original, labeling assumptions. |
| FR-065 | P1 | Recovery prioritization | Order proposed actions by estimated reduction in impact and clearly display ties. |
| FR-066 | P2 | Optional Rovo summary | Produce a textual summary from computed results; AI never calculates or overrides numerical outcomes. |

### G. Persistence, governance and reporting

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| FR-067 | P0 | Save runs | Persist scenario parameters, compatible snapshot reference, engine version and result summary. |
| FR-068 | P0 | Scenario history | List authorized saved runs and reopen their frozen results. |
| FR-069 | P0 | Authorization at retrieval | Revalidate caller permissions before exposing saved Jira-derived details. |
| FR-070 | P0 | Data minimization | Store only necessary Jira fields; no comments, attachments or unrelated personal data by default. |
| FR-071 | P0 | Explicit deletion | Owner/authorized administrator can delete saved simulation data subject to authorization. |
| FR-072 | P0 | Report export | Download a human-readable summary (HTML/CSV or JSON) with model assumptions and authorized issue references. |
| FR-073 | P1 | Access-controlled sharing | Share saved scenarios only with users authorized for the scope and underlying data. |
| FR-074 | P2 | Jira action creation | Create follow-up risk issues only after explicit user confirmation, permissions and preview. |
| FR-075 | P2 | Confluence reporting | Publish a permitted resilience report only on explicit user action. |

### H. Operational UX and demonstration

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| FR-076 | P0 | Empty/error states | Handle empty project, missing links, auth failure, network error and import limits without misleading results. |
| FR-077 | P0 | Execution status | Show loading/running/success/failure states and permit retry without duplicate saved runs. |
| FR-078 | P0 | Demo Jira project | Reproducible fixture with owners, parallel branches, shared dependencies and a known cascade; clearly labeled sample data. |
| FR-079 | P1 | Historical dashboard | Display comparable run metrics over time; show snapshot/coverage changes explicitly. |
| FR-080 | P2 | Scheduled scans | Authorized opt-in read-only resilience scans with controlled frequency and actionable alerts. |

## 3. Non-functional requirements (13)

| ID | Requirement | Proposed acceptance target |
|---|---|---|
| NFR-001 | Security and permission isolation | No unauthorized issue/person details across users, projects or tenants; automated denial tests. |
| NFR-002 | Least privilege | Read-only scopes in MVP; review manifest against every actual API call. |
| NFR-003 | Non-destructive | Zero Jira issue mutations in P0; use app storage for all hypothetical changes. |
| NFR-004 | Determinism | Golden-fixture runs produce identical normalized output with the same inputs. |
| NFR-005 | Engine efficiency | Graph traversal O(V+E); benchmark target 1,000 nodes / 5,000 edges in ≤2 s excluding network/render, then measure in staging. |
| NFR-006 | Import reliability | Respect pagination, rate limits, bounded retries and incomplete-snapshot warnings. |
| NFR-007 | Forge constraints | Validate actual runtime/storage/payload limits early; bound P0 scope and use chunking/asynchronous processing if required. |
| NFR-008 | Explainability | Every metric has a visible definition; users can trace cascades and identify missing data. |
| NFR-009 | Accessibility | Keyboard-accessible controls, contrast, non-color-only impact markings and table alternative to graph. |
| NFR-010 | Privacy and fairness | No individual productivity/layoff recommendations, sensitive enrichment or unexplained employee scores. |
| NFR-011 | Testing | Unit tests for graph math, integration fixtures for Jira import/auth, end-to-end demo flow and regression suite. |
| NFR-012 | Maintainability | TypeScript strict mode; separate pure engine, Jira adapter, Forge persistence and UI; no duplicate engines. |
| NFR-013 | Strict zero-cost operation and resource control | Project spending is $0: no payment method, paid service/subscription, paid usage/overage, or unauthorized financial terms. Verify current official allowances and actual MuxTeam Developer Space usage across apps before normal resource-consuming Forge operations. A one-time owner-authorized first development deployment/installation may precede historical metrics only when prior absence is verified, the operation is bounded, and it invokes no app functions, Jira, KVS or logs; immediately establish usage monitoring afterward and stop normal operations if unavailable. The <10% Phase 5B test budget is an operational target, not a gate; the mandatory stop is at or before 80% of any applicable monthly allowance. Check usage immediately before and after every live test. Use supported alerts, document unsupported thresholds, fail closed on stale/incomplete monitoring, minimize calls/logs/storage, and never add a payment method. The bootstrap exception is consumed after its one deployment and one installation.

NFR-013 measurement records must store separate capture (`observedAt`) and data cutoff (`dataThrough`) times. Both must be valid UTC timestamps no older than 26 hours, and the cutoff cannot be later than capture time. A per-installation reservation ledger is not evidence of an aggregate ceiling across production installations.

## 4. Metric and model specification (MVP)

Let A = eligible active issues in the snapshot; D = unique directly affected; I = unique reachable downstream issues, excluding D; U = D ∪ I.

- Blast radius = |U| / |A| × 100; if A is empty, report N/A.
- Resilience indicator = 100 − blast radius. It is **scenario-specific**, not an objective organizational rating.
- Delay is available only where usable duration and dependency assumptions exist. For a DAG, earliest finish = earliest start + duration, earliest start is the maximum finish of predecessors plus applicable availability constraint. Parallel branches converge by maximum, not sum.
- No implicit duration from missing estimates; manual assumptions must be marked. Baseline and recovery must reuse same assumptions and scope.
- Initial owner unavailability marks their active work exposed; a duration-based forecast is conditional on modeled scheduling and availability. Reassignment is a hypothetical model operation, not proof that a replacement is qualified.
- If an issue is complete, out of scope or restricted, respect declared graph policies. Do not reveal restricted issue keys or titles.
- Recommendation ranking measures work dependency concentration only; it must not be treated as employee performance.

## 5. Definition of done

A requirement is done only when implemented, tested, demonstrated in a Jira Cloud development site where applicable, and traceable to a test or manual verification record. P0 acceptance is a working Forge app, not a standalone static dashboard. NFR-013 requires reliable whole-space monitoring for normal Phase 5B tests and operations; its narrowly bounded, explicitly authorized first development deploy/install bootstrap is documented in AGENTS.md and COST_CONTROL.md. The 80% stop remains mandatory.

## 6. Technical references

- Jira Cloud issue search: https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/
- Atlassian Forge: https://developer.atlassian.com/platform/forge/
- Jira Events (optional later synchronization): https://developer.atlassian.com/platform/forge/events-reference/jira/

Exact competition rules, deadline, required categories and final Forge quotas must be validated in Phase 0 before commitment.

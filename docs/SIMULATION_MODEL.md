# Simulation Model — deterministic domain contract

## 1. Input

An immutable snapshot, a validated scenario and the engine version. Normalize stable IDs to lexicographic order. Keep timestamps outside deterministic result content; model dates/timezone/calendar are explicit inputs. The engine does not fetch Jira data or write state.

Let active work items be V and recognized directed blocking edges E. Edge u → v means v depends on u. The graph includes only authorized in-scope active nodes for propagation. Completed work is excluded by declared status mapping; parent links and unrelated links never propagate by default.

Scope warnings include missing link endpoints, cycle detection, unknown link kinds and absent estimates. The snapshot can be marked incomplete. Results describe only its observed scope.

## 2. Reachability model

- Owner unavailable: seed every active item assigned to that owner, except items covered by validated hypothetical reassignment overlays.
- Issue delay/blocked: seed the explicitly selected active item. Duration is recorded but does not change reachability when timing data is inadequate.
- Direct seed set D contains each unique issue at most once.
- Traverse directed edges starting from D. Use a visited set. Downstream set I = reached nodes not in D; U = D union I.
- Blast radius = 100 × |U| / |V|; if |V|=0, return null.
- Resilience indicator = 100 minus blast radius; this is a scenario-specific model metric, not an independent organizational or personal score.
- Store one canonical shortest-path evidence trace per indirectly exposed item, using ordered BFS and deterministic tie-breaks. Optionally compute more paths lazily, capped and labeled. Do not enumerate all paths in cyclic or dense graphs.
- Use a multi-source BFS to achieve O(V+E) traversal. Graph canonicalization has its own sorting cost. Count graph changes separately from traversal performance.

Cycles do not prevent reachability analysis. A strongly connected component cannot be validly scheduled using a simple DAG model, so withhold unsupported timing estimates and retain the exposure result.

## 3. Conditional timing model (not a forecast guarantee)

A separate schedule model may be evaluated when durations, calendar, dependencies, model start and availability are adequate. Use a DAG (otherwise timing is unavailable for the graph), working-day offsets and a clearly declared unlimited independent-resource assumption in P0. It is not full resource scheduling. A scenario may supply `calendar: { startDate: 'YYYY-MM-DD', workingWeek: number[], holidays: string[] }`; weekday values use UTC convention Sunday=0 through Saturday=6. Without a calendar, existing offset-only behavior is retained. Calendar dates are reported only when explicitly supplied.

For each task in topological order, with nonnegative known duration d[v]:

```
ES_base[v] = max(0, baseline release[v], max(EF_base[p] for p in predecessors[v]))
EF_base[v] = ES_base[v] + d[v]
ES_scenario[v] = max(0, scenario release[v], max(EF_scenario[p] for p in predecessors[v]))
EF_scenario[v] = ES_scenario[v] + d[v] + explicit extra processing delay[v]
finish_shift[v] = EF_scenario[v] - EF_base[v]
```

A temporary owner unavailability from model start is a scenario earliest-start release constraint for their active work; it does not prove that already-started tasks stop. Explicit issue-delay processing is an additive duration adjustment. A blocked task is released at the configured business-day offset. The baseline and scenario schedules use the same immutable graph, durations and calendar. Missing/invalid duration anywhere in the active graph makes the graph schedule unavailable; exposure/reachability remains valid. More detailed intermittent availability and finite capacity are deferred; do not silently approximate them.

`addBusinessDays(startDate, offset, calendar)` advances over non-working weekdays and listed holidays. Offset zero represents the model start date; positive duration offsets advance by working days. It is deterministic UTC date arithmetic without a timezone or daylight-saving adjustment.

Merge parallel dependencies with maximum, not sum. Use explicit manual durations if permitted and tag them as assumed. Jira estimates must be mapped to time units only when the fields and interpretation support it. Story points are not automatically days. Unknown input means unavailable timing for dependent tasks, not zero. Report eligible counts alongside timing coverage.

### Worked timing fixture

Start at working-day offset 0; durations A=2, B=3, C=1, blockers A→C and B→C.
- Baseline: A finishes 2, B finishes 3, C starts 3 and finishes 4.
- Add 4 working days processing delay to A: A finishes 6, B finishes 3, C starts 6 and finishes 7.
- C shifts 3 working days, not 4+3 or 7. Distinguish direct seed (A) from exposed successor (C).

## 4. Recovery comparison

Keep snapshot, active universe, scenario disruption and timing inputs fixed. Apply only recovery overlays; rerun the same engine. For MVP, user selects a permitted alternate owner or an abstract fallback with a visible assumption of available capacity. Reassigning an item originally unavailable due to owner disruption removes it from that specific direct seed set; an independently blocked task remains a seed. Edges are unchanged in P0.

Recovery under alternative ownership is hypothetical; it is not a claim that an alternate person has the experience or time. Capacity-aware overlays and explicit dependency changes are P1.

Compare original vs. variant:
- Difference in unique impacted count = original minus recovery.
- Difference in blast radius in percentage points = original minus recovery.
- Relative reduction = (original count − recovery count)/original count only when original > 0, otherwise N/A.
- Never compare unlike snapshots without prominently stating incompatibility.

## 5. Deterministic engine interfaces (proposed)

```ts
type ImpactClass = 'direct' | 'downstream';
type TimingMode = 'available' | 'partial' | 'unavailable';
type Metrics = {
  activeCount: number;
  directCount: number;
  downstreamCount: number;
  uniqueImpacted: number;
  blastRadiusPct: number | null;
  resilienceScore: number | null;
};
```

Input and output contracts must be versioned. Reject unknown node references, nonfinite values, negative duration and invalid overlay/calendar values. `previewScenario` performs the same scenario validation and returns sorted direct seed IDs, eligible active count and limitations before execution. Simulations and previews do not mutate their input graph/snapshot. The test fixture in ../fixtures/golden-project.json defines expected integer counts and percentage scores. Use stable canonical ordering and a declared rounding policy for display only.

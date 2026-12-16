# Verification and acceptance plan

**Status:** Local source implemented and checked. Full acceptance matrix remains pending; see actual results below.

| Test ID | Coverage | Expected result | State |
|---|---|---|---|
| T-001 | FR-001–004 | Installed app opens inside permitted Jira project; server validates user/project context | Pending |
| T-002 | FR-005–009 | Valid JQL and pagination; malformed query rejected; immutable refresh | Pending |
| T-003 | FR-011–018 | Correct link direction; no propagation via hierarchy/unrelated links; completed excluded | Pending |
| T-004 | FR-016, NFR-001 | Restricted endpoint creates anonymous boundary; no identifier leaks | Pending |
| T-005 | FR-019–020 | Graph search/zoom/selection; keyboard-accessible table fallback | Pending |
| T-006 | FR-023–026, 031–033 | Valid disruption and calendar inputs; invalid IDs/durations rejected | Pending |
| T-007 | FR-035–039 | Chain, diamond, disconnected nodes; unique blast radius, no mutations | Pending |
| T-008 | FR-040–042 | Correct simple DAG dates; missing duration and cycles prevent unsupported forecast | Pending |
| T-009 | FR-043–045 | Stable result across repeated runs; evidence paths, distinct direct/indirect | Pending |
| T-010 | FR-049–055 | Golden fixture 3 direct, 5 downstream, 8 total, 80%, resilience 20 | Pending |
| T-011 | FR-059–062 | Recovery fixture 1 direct, 0 downstream, 1 total, 10%, resilience 90 | Pending |
| T-012 | FR-067–072 | Save/reopen immutable run, scope revalidation, delete, authorized export | Pending |
| T-013 | FR-069, NFR-001 | Cross-user/tenant object access denied, revoked read access hides saved metrics too | Pending |
| T-014 | FR-076–078 | Empty scope, invalid links, 401/403/429, import limit, retry and fixture | Pending |
| T-015 | NFR-003 | Manifest no Jira write scopes; transport spy detects no issue-mutating endpoints | Pending |
| T-016 | NFR-005/007 | Benchmark 1,000 nodes / 5,000 edges; validate actual Forge cap separately | Pending |
| T-017 | NFR-009 | Keyboard controls, text graph alternative, contrast, screen-reader labels | Pending |
| T-018 | NFR-010 | No employee performance/skill inference, no sensitive enrichment | Pending |
| T-019 | NFR-011/012 | Unit, integration, UI smoke, lint, typecheck, build; single engine | Pending |
| T-020 | FR-077 | Interrupted staging, reload, repeated request ID; no duplicate completed runs | Pending |

## Negative and edge cases

- Directed link inversion, duplicate work item links, diamond join, cycle + disconnected cycle, self-loop, empty graph, completed seed and inaccessible node.
- Missing estimates, story points mistakenly considered days, invalid day duration, nonfinite values, unknown time zone.
- JQL scope escape, manipulated caller ID, guessed snapshot/run ID, revoked permission, cross-installation record access.
- Interrupted paginated import, rate limits, corrupted chunk/hash, oversized result, stale snapshot, retry with identical/different payload.
- Reassignment cannot clear an unrelated issue-specific block, and never writes to Jira.
- HTML/CSV malicious work item value, incomplete export and inaccessible links.

## Evidence template

```
Milestone:
Commit / branch:
Environment / Jira site (safe alias):
CLI/package versions:
Commands:
Test summary:
Live app installation and scope results:
Observed measurements:
Failures / not tested:
Known limitations:
Next action:
```

Link verification output to FR IDs and never record real secrets, raw private work data or authorization tokens. The fixture is synthetic; it does not establish real Jira compatibility.

## Actual source verification — 16 December 2026

Node 24.24.0 / npm 11.21.3; npm dependency installation completed with lockfile.

| Check | Result | Evidence |
|---|---|---|
| npm run lint | PASS | ESLint exited 0 |
| npm test | PASS | 19/19 tests; zero skipped or failed |
| npm run build | PASS | strict TypeScript check plus Vite production build |
| npm run demo | PASS | Original 8/10 impacted and 80%; recovery 1/10 and 10% |
| local benchmark | PASS | 1,000 nodes / 4,985 edges, 11.5 ms on this run |
| Browser smoke | BLOCKED | Chromium launcher exists but binary missing; no visual/runtime claim |
| Forge lint/register/install/deploy & actual Jira tests | BLOCKED | no registered Forge app/site credentials or installed CLI in this environment |
| Git / hosted CI | NOT RUN | no repository remote specified |

Tests cover actual local engine and adapter functions with synthetic data: chain/diamond, cycle, missing duration, parallel timing, unknown links, completed issues, invalid values, independent block, CSV, pagination, project scope, scoped storage and reauthorization logic. The Jira API adapter uses injected test responses; live access, cross-user and cross-installation effects must be confirmed on Jira. No live work items were mutated.

Storage: pre-source document package 36,956 bytes; dependency installation and build are temporary and excluded from archive/Git. Source package ships lockfile but no node_modules, dist, private data or credentials.

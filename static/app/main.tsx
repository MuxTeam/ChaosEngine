import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type {
  Envelope, Graph, HistoryPage, Issue, Overlay, PersistedComparison, PersistedRun,
  RecommendationSet, RiskAnalysis, SavedScenario, Scenario, ScenarioPreview, Snapshot,
  SnapshotSummary,
} from '../../src/domain/types.ts';
import { previewScenario } from '../../src/engine/simulation.ts';
import { DependencyGraph } from './DependencyGraph.tsx';
import './style.css';

type IssueOption = { id: string; key: string; summary: string; active: boolean; ownerRef: string | null };
type ResolverFailure = Error & { code?: string };
type HistoryTab = 'scenarios' | 'runs' | 'comparisons';

async function request<T>(name: string, payload: Record<string, unknown> = {}): Promise<T> {
  const { invoke } = await import('./transport.ts');
  const envelope: Envelope<T> = await invoke<T>(name, payload);
  if (!envelope.ok) {
    const error = new Error(envelope.error.message) as ResolverFailure;
    error.code = envelope.error.code;
    throw error;
  }
  return envelope.data;
}

// Serialize user operations and their access checks; never poll.
async function loadScenarioAnalysis(snapshotId: string, scenario: Scenario) {
  const payload = { snapshotId, scenario };
  const analysis = await request<RiskAnalysis>('analyzeStructuralRisk', payload);
  const advice = await request<RecommendationSet>('getRecoveryRecommendations', payload);
  return { analysis, advice };
}

const issueOptions = (graph: Graph): IssueOption[] => graph.issues.filter(issue => issue.active).map(issue => ({ id: issue.id, key: issue.key, summary: issue.summary, active: issue.active, ownerRef: issue.ownerRef }));
const formatPercent = (value: number | null) => value === null ? 'N/A' : `${Number(value.toFixed(1))}%`;
const newRequestId = () => globalThis.crypto.randomUUID();

function App() {
  const [projectKey, setProjectKey] = useState('');
  const [snapshots, setSnapshots] = useState<SnapshotSummary[]>([]);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [jql, setJql] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState('');
  const [error, setError] = useState<ResolverFailure | null>(null);
  const [notice, setNotice] = useState('');
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [historyTab, setHistoryTab] = useState<HistoryTab>('scenarios');
  const [scenarios, setScenarios] = useState<SavedScenario[]>([]);
  const [runs, setRuns] = useState<PersistedRun[]>([]);
  const [comparisons, setComparisons] = useState<PersistedComparison[]>([]);
  const [scenarioName, setScenarioName] = useState('Owner outage scenario');
  const [disruptionKind, setDisruptionKind] = useState<Scenario['disruption']['kind']>('owner-unavailable');
  const [target, setTarget] = useState('');
  const [duration, setDuration] = useState(5);
  const [mode, setMode] = useState<Scenario['mode']>('reachability');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [workingWeek, setWorkingWeek] = useState([1, 2, 3, 4, 5]);
  const [holidaysText, setHolidaysText] = useState('');
  const [preview, setPreview] = useState<ScenarioPreview | null>(null);
  const [risk, setRisk] = useState<RiskAnalysis | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationSet | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<string | null>(null);
  const [savedScenario, setSavedScenario] = useState<SavedScenario | null>(null);
  const [savedRun, setSavedRun] = useState<PersistedRun | null>(null);
  const [selectedRecoveryIds, setSelectedRecoveryIds] = useState<string[]>([]);
  const [recoveryOwnerByIssue, setRecoveryOwnerByIssue] = useState<Record<string, string>>({});
  const [, setRecoveryScenario] = useState<SavedScenario | null>(null);
  const [recoveryComparison, setRecoveryComparison] = useState<PersistedComparison | null>(null);
  const [openedComparison, setOpenedComparison] = useState<PersistedComparison | null>(null);
  const pendingRequests = useRef(new Map<string, string>());

  const activeIssues = useMemo(() => snapshot ? issueOptions(snapshot.graph) : [], [snapshot]);
  const owners = useMemo(() => [...new Set(activeIssues.flatMap(issue => issue.ownerRef ? [issue.ownerRef] : []))].sort(), [activeIssues]);
  const runResult = savedRun?.result ?? null;
  const selectedTarget = disruptionKind === 'owner-unavailable'
    ? owners.includes(target) ? target : owners[0] ?? ''
    : activeIssues.some(issue => issue.id === target) ? target : activeIssues[0]?.id ?? '';

  async function idempotent<T>(name: string, payload: Record<string, unknown>): Promise<T> {
    const signature = `${name}:${JSON.stringify(payload)}`;
    const requestId = pendingRequests.current.get(signature) ?? newRequestId();
    pendingRequests.current.set(signature, requestId);
    const response = await request<T>(name, { ...payload, requestId });
    pendingRequests.current.delete(signature);
    return response;
  }

  async function guarded(label: string, job: () => Promise<void>) {
    setBusy(true); setBusyLabel(label); setError(null); setNotice('');
    try { await job(); }
    catch (reason) {
      const failure = reason instanceof Error ? reason as ResolverFailure : new Error('Operation failed') as ResolverFailure;
      if (failure.code === 'ACCESS_DENIED' || failure.code === 'OPERATION_FAILED') {
        setProjectKey(''); setSnapshot(null); setSnapshots([]); setScenarios([]); setRuns([]); setComparisons([]); setSavedScenario(null);
        setPreview(null); setRisk(null); setRecommendations(null); setSelectedIssue(null); setTarget(''); clearResult(); setStep(1);
      }
      setError(failure);
    } finally { setBusy(false); setBusyLabel(''); }
  }

  async function reloadSnapshots() {
    const page = await request<HistoryPage<SnapshotSummary>>('listSnapshots', { limit: 25 });
    setSnapshots(page.items);
  }

  async function loadHistoryPages<T>(resolver: string, snapshotId: string): Promise<T[]> {
    const items: T[] = [];
    let cursor: string | undefined;
    for (let pageNumber = 0; pageNumber < 2; pageNumber++) {
      const page = await request<HistoryPage<T>>(resolver, { snapshotId, limit: 50, ...(cursor ? { cursor } : {}) });
      items.push(...page.items);
      if (!page.nextCursor) break;
      cursor = page.nextCursor;
    }
    return items;
  }

  async function reloadHistory(snapshotId: string) {
    const scenarioPage = await loadHistoryPages<SavedScenario>('listScenarios', snapshotId);
    const runPage = await loadHistoryPages<PersistedRun>('listRuns', snapshotId);
    const comparisonPage = await loadHistoryPages<PersistedComparison>('listComparisons', snapshotId);
    setScenarios(scenarioPage); setRuns(runPage); setComparisons(comparisonPage);
  }

  useEffect(() => {
    void guarded('Loading project context', async () => {
      const context = await request<{ projectKey: string }>('getContext');
      setProjectKey(context.projectKey);
      await reloadSnapshots();
    });
  }, []);

  async function importProject() {
    await guarded('Importing authorized Jira project', async () => {
      const imported = await request<Snapshot>('importProject', jql.trim() ? { jql: jql.trim() } : {});
      setSnapshot(imported); setProjectKey(imported.projectKey); setSelectedIssue(imported.graph.issues[0]?.id ?? null);
      setTarget(imported.graph.issues.find(issue => issue.active && issue.ownerRef)?.ownerRef ?? imported.graph.issues.find(issue => issue.active)?.id ?? '');
      setStep(1); setSavedScenario(null); setSavedRun(null); setRecoveryScenario(null); setRecoveryComparison(null); setOpenedComparison(null);
      setPreview(null); setRisk(null); setRecommendations(null); setSelectedRecoveryIds([]); setRecoveryOwnerByIssue({});
      await reloadSnapshots(); await reloadHistory(imported.id);
      setNotice(`Imported ${imported.issueCount ?? imported.graph.issues.length} authorized issues into immutable snapshot ${imported.id}.`);
    });
  }

  async function openSnapshot(snapshotId: string) {
    await guarded('Opening authorized snapshot', async () => {
      const opened = await request<Snapshot>('getSnapshot', { snapshotId });
      setSnapshot(opened); setSelectedIssue(opened.graph.issues[0]?.id ?? null); setSavedScenario(null); setSavedRun(null);
      setTarget(opened.graph.issues.find(issue => issue.active && issue.ownerRef)?.ownerRef ?? opened.graph.issues.find(issue => issue.active)?.id ?? '');
      setRecoveryScenario(null); setRecoveryComparison(null); setOpenedComparison(null); setPreview(null); setRisk(null); setRecommendations(null); setStep(1);
      await reloadHistory(opened.id);
    });
  }

  function clearResult() {
    setSavedRun(null); setRecoveryScenario(null); setRecoveryComparison(null); setOpenedComparison(null); setSelectedRecoveryIds([]); setRecoveryOwnerByIssue({});
  }

  function scenarioDraft(): Scenario {
    const disruption: Scenario['disruption'] = disruptionKind === 'owner-unavailable'
      ? { kind: disruptionKind, ownerRef: selectedTarget, durationDays: duration }
      : disruptionKind === 'issue-delay'
        ? { kind: disruptionKind, issueId: selectedTarget, extraDays: duration }
        : { kind: disruptionKind, issueId: selectedTarget, durationDays: duration };
    return {
      disruption,
      overlays: [],
      mode,
      ...(mode === 'conditional-timing' ? { calendar: { startDate, workingWeek, holidays: holidaysText.split(',').map(day => day.trim()).filter(Boolean) } } : {}),
    };
  }

  async function previewScenarioDraft() {
    if (!snapshot) return;
    await guarded('Validating scenario and analyzing structural risk', async () => {
      const draft = scenarioDraft();
      const checked = previewScenario(snapshot.graph, draft);
      const { analysis, advice } = await loadScenarioAnalysis(snapshot.id, draft);
      setSavedScenario(null); clearResult(); setPreview(checked); setRisk(analysis); setRecommendations(advice); setStep(2);
      setNotice(`Preview ready: ${checked.directSeeds.length} direct seed issue${checked.directSeeds.length === 1 ? '' : 's'} across ${checked.eligibleActiveCount} active issues.`);
    });
  }

  async function saveAndRun() {
    if (!snapshot) return;
    await guarded('Saving scenario and simulation', async () => {
      const draft = scenarioDraft();
      let base = savedScenario;
      if (!base || JSON.stringify(base.scenario) !== JSON.stringify(draft) || base.name !== scenarioName.trim()) {
        base = await idempotent<SavedScenario>('saveScenario', { snapshotId: snapshot.id, name: scenarioName, scenario: draft });
        setSavedScenario(base);
      }
      const run = await idempotent<PersistedRun>('createRun', { snapshotId: snapshot.id, scenarioId: base.id });
      setSavedRun(run); setRecoveryScenario(null); setRecoveryComparison(null); setOpenedComparison(null);
      await reloadHistory(snapshot.id);
      setStep(3);
      setNotice(`Saved run completed with ${run.result.metrics.uniqueImpacted} unique impacted issues.`);
    });
  }

  async function openSavedScenario(scenarioId: string) {
    if (!snapshot) return;
    await guarded('Reopening saved scenario', async () => {
      const saved = await request<SavedScenario>('getScenario', { snapshotId: snapshot.id, scenarioId });
      setSavedScenario(saved); setScenarioName(saved.name); setDisruptionKind(saved.scenario.disruption.kind);
      setTarget(saved.scenario.disruption.kind === 'owner-unavailable' ? saved.scenario.disruption.ownerRef : saved.scenario.disruption.issueId);
      setDuration(saved.scenario.disruption.kind === 'issue-delay' ? saved.scenario.disruption.extraDays : saved.scenario.disruption.durationDays);
      setMode(saved.scenario.mode); setStartDate(saved.scenario.calendar?.startDate ?? new Date().toISOString().slice(0, 10));
      setWorkingWeek(saved.scenario.calendar?.workingWeek ?? [1, 2, 3, 4, 5]); setHolidaysText(saved.scenario.calendar?.holidays.join(', ') ?? '');
      const checked = previewScenario(snapshot.graph, saved.scenario);
      const { analysis, advice } = await loadScenarioAnalysis(snapshot.id, saved.scenario);
      setPreview(checked); setRisk(analysis); setRecommendations(advice); setStep(2); clearResult();
      setNotice('Preview ready for the saved scenario.');
    });
  }

  async function openSavedRun(runId: string) {
    if (!snapshot) return;
    await guarded('Reopening saved run', async () => {
      const run = await request<PersistedRun>('getRun', { snapshotId: snapshot.id, runId });
      const base = scenarios.find(item => item.id === run.scenarioId) ?? null;
      const { analysis, advice } = await loadScenarioAnalysis(snapshot.id, run.scenario);
      setSavedScenario(base); setSavedRun(run); setRecoveryScenario(null); setRecoveryComparison(null); setOpenedComparison(null);
      setPreview(previewScenario(snapshot.graph, run.scenario)); setRisk(analysis); setRecommendations(advice); setStep(3);
    });
  }

  async function createRecoveryAndCompare() {
    if (!snapshot || !savedScenario || selectedRecoveryIds.length === 0) return;
    await guarded('Saving recovery variant and comparison', async () => {
      const overlays: Overlay[] = selectedRecoveryIds.map(issueId => {
        const ownerRef = recoveryOwnerByIssue[issueId] ?? 'fallback';
        return ownerRef === 'fallback'
          ? { issueId, alternativeOwnerRef: null, useAbstractFallback: true }
          : { issueId, alternativeOwnerRef: ownerRef, useAbstractFallback: false };
      });
      const recovery = await idempotent<SavedScenario>('createRecoveryScenario', {
        snapshotId: snapshot.id, baseScenarioId: savedScenario!.id, name: `${savedScenario!.name} recovery`, overlays,
      });
      const comparison = await idempotent<PersistedComparison>('createComparison', {
        snapshotId: snapshot.id, originalScenarioId: savedScenario!.id, recoveryScenarioId: recovery.id,
      });
      setRecoveryScenario(recovery); setRecoveryComparison(comparison); setOpenedComparison(null);
      await reloadHistory(snapshot.id);
      setNotice(`Saved recovery reduces modeled blast radius by ${comparison.comparison.reductionPercentagePoints ?? 'N/A'} percentage points.`);
    });
  }

  async function openSavedComparison(comparisonId: string) {
    if (!snapshot) return;
    await guarded('Opening saved recovery comparison', async () => {
      const comparison = await request<PersistedComparison>('getComparison', { snapshotId: snapshot.id, comparisonId });
      setOpenedComparison(comparison); setRecoveryComparison(comparison); setSavedRun(null); setRecoveryScenario(null);
      setSelectedRecoveryIds([]); setStep(3); setNotice('Recovery comparison opened from saved history.');
    });
  }

  async function exportSavedReport(runId: string) {
    if (!snapshot) return;
    await guarded('Exporting authorized saved report', async () => {
      const { csv } = await request<{ csv: string }>('exportSavedRun', { snapshotId: snapshot.id, runId });
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = `chaos-engine-${runId}.csv`; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice('Authorized saved-run report exported as CSV.');
    });
  }

  async function deleteHistoryRecord(kind: HistoryTab, id: string) {
    if (!snapshot || !window.confirm(`Delete this saved ${kind.slice(0, -1)}?`)) return;
    await guarded('Deleting saved record', async () => {
      const operation = kind === 'scenarios' ? 'deleteScenario' : kind === 'runs' ? 'deleteRun' : 'deleteComparison';
      const idName = kind === 'scenarios' ? 'scenarioId' : kind === 'runs' ? 'runId' : 'comparisonId';
      await request<{ deleted: true }>(operation, { snapshotId: snapshot.id, [idName]: id });
      if (kind === 'scenarios' && savedScenario?.id === id) setSavedScenario(null);
      if (kind === 'runs' && savedRun?.id === id) setSavedRun(null);
      if (kind === 'comparisons' && recoveryComparison?.id === id) setRecoveryComparison(null);
      await reloadHistory(snapshot.id); setNotice('Saved record deleted.');
    });
  }

  async function deleteCurrentSnapshot() {
    if (!snapshot || !window.confirm('Delete this snapshot? Delete its saved scenarios, runs and comparisons first.')) return;
    await guarded('Deleting snapshot', async () => {
      await request<{ deleted: true }>('deleteSnapshot', { snapshotId: snapshot!.id });
      setSnapshot(null); setSavedScenario(null); clearResult(); await reloadSnapshots(); setNotice('Snapshot deleted.');
    });
  }

  function useRecommendation(issueIds: string[]) {
    const directlyImpacted = new Set(savedRun?.result.impacts.filter(item => item.classification === 'direct').map(item => item.issueId) ?? preview?.directSeeds ?? []);
    setSelectedRecoveryIds(previous => [...new Set([...previous, ...issueIds.filter(id => directlyImpacted.has(id))])]);
  }

  function updateDraft(change: () => void) {
    setSavedScenario(null); clearResult(); setPreview(null); setRisk(null); setRecommendations(null); change(); setStep(1);
  }

  const displayedResult = openedComparison ? openedComparison.original : runResult;
  const displayedImpact = displayedResult?.impacts ?? [];
  const scenarioLabel = savedScenario?.name ?? scenarioName;
  const budgetBlocked = error?.code === 'RESOURCE_BUDGET_BLOCKED';

  return <main>
    <header className="app-header"><div><h1>Chaos Engine</h1><p>Read-only Jira resilience analysis · session-only history</p></div><div className="context-badge">{projectKey ? `Project ${projectKey}` : 'Project context unavailable'}{snapshot ? ` · ${snapshot.graph.issues.length} snapshot issues` : ''}</div></header>
    {error && <div className="error-banner" role="alert">
      <strong>{budgetBlocked ? 'Resource budget blocked' : error.code === 'ACCESS_DENIED' ? 'Permission denied' : 'Could not complete this operation'}</strong>
      <span>{budgetBlocked ? 'Pause until the project owner verifies resource usage. This operation will not retry automatically.' : error.message}</span>
      {budgetBlocked && <span>{error.message}</span>}
      {error.code === 'ACCESS_DENIED' && <span>Ask a Jira project administrator to confirm your current issue access, then import a fresh snapshot.</span>}
    </div>}
    {notice && <p className="notice" role="status">{notice}</p>}
    {busy && <p className="busy" role="status" aria-live="polite">{busyLabel}…</p>}

    <section className="source-panel" aria-labelledby="source-title">
      <div className="section-heading"><div><h2 id="source-title">1. Choose a Jira snapshot</h2><p>Each import creates an immutable session snapshot. History is held only in this open page and cleared on reload or close; export CSV to keep results.</p></div>{snapshot && <button className="danger-outline" type="button" disabled={busy} onClick={() => void deleteCurrentSnapshot()}>Delete snapshot</button>}</div>
      <div className="source-grid">
        <label htmlFor="jql-input">Optional project-scoped JQL<input id="jql-input" value={jql} onChange={event => setJql(event.target.value)} maxLength={2000} placeholder="statusCategory != Done" aria-describedby="jql-help" /></label>
        <button type="button" disabled={busy} onClick={() => void importProject()}>Import / refresh project</button>
        <label htmlFor="snapshot-history">Snapshot history<select id="snapshot-history" value={snapshot?.id ?? ''} onChange={event => { if (event.target.value) void openSnapshot(event.target.value); }} disabled={busy || snapshots.length === 0}>
          <option value="">{snapshots.length ? 'Select saved snapshot' : 'No snapshots saved'}</option>
          {snapshots.map(item => <option value={item.id} key={item.id}>{item.projectKey} · {item.issueCount ?? '?'} issues · {new Date(item.createdAt).toLocaleString()}</option>)}
        </select></label>
        <button className="secondary" type="button" disabled={busy} onClick={() => void guarded('Refreshing snapshot history', reloadSnapshots)}>Refresh history</button>
      </div>
      <p id="jql-help" className="help-text">The server validates JQL and always enforces the current Jira project boundary. Empty JQL imports the visible project scope.</p>
      {snapshot && <div className="snapshot-summary" aria-label="Snapshot source and coverage"><strong>Snapshot source and coverage</strong><span>Jira project {snapshot.projectKey} · imported {new Date(snapshot.createdAt).toLocaleString()}</span><span>{snapshot.issueCount ?? snapshot.graph.issues.length} issues · {snapshot.edgeCount ?? snapshot.graph.edges.length} relationships · {snapshot.complete === true ? 'complete snapshot' : 'completeness not recorded'}</span>{snapshot.graph.warnings.length > 0 && <WarningList title="Import data-quality warnings" warnings={snapshot.graph.warnings} />}</div>}
      {!snapshot && <div className="empty-state"><h3>Import a project snapshot to begin</h3><p>Only work items available to your Jira account are included. No Jira data is changed.</p></div>}
    </section>

    {snapshot && <>
      <nav className="wizard-steps" aria-label="Scenario wizard steps">
        {[['1', 'Configure'], ['2', 'Review'], ['3', 'Run and recover']].map(([number, label], index) => <button type="button" key={number} aria-current={step === index + 1 ? 'step' : undefined} className={step === index + 1 ? 'step-current' : 'step-button'} disabled={busy || (index > 0 && !preview)} onClick={() => setStep((index + 1) as 1 | 2 | 3)}>{number}. {label}</button>)}
      </nav>

      {step === 1 && <section className="wizard-panel" aria-labelledby="configure-title">
        <h2 id="configure-title">2. Configure a disruption</h2>
        <div className="form-grid">
          <label>Scenario name<input maxLength={80} value={scenarioName} onChange={event => updateDraft(() => setScenarioName(event.target.value))} /></label>
          <label>Disruption type<select value={disruptionKind} onChange={event => updateDraft(() => { setDisruptionKind(event.target.value as Scenario['disruption']['kind']); setTarget(''); })}><option value="owner-unavailable">Owner unavailable</option><option value="issue-delay">Issue delayed</option><option value="issue-blocked">Issue blocked</option></select></label>
          <label>{disruptionKind === 'owner-unavailable' ? 'Owner' : 'Issue'}<select aria-label={disruptionKind === 'owner-unavailable' ? 'Disruption owner' : 'Disruption issue'} value={selectedTarget} onChange={event => updateDraft(() => setTarget(event.target.value))}>
            {disruptionKind === 'owner-unavailable' ? owners.map(owner => <option key={owner} value={owner}>{owner}</option>) : activeIssues.map(issue => <option key={issue.id} value={issue.id}>{issue.key} — {issue.summary}</option>)}
          </select></label>
          <label>Duration in working days<input type="number" min="1" max="365" step="1" value={duration} onChange={event => updateDraft(() => setDuration(Number(event.target.value)))} /></label>
          <label>Analysis mode<select value={mode} onChange={event => updateDraft(() => setMode(event.target.value as Scenario['mode']))}><option value="reachability">Reachability and exposure</option><option value="conditional-timing">Conditional timing</option></select></label>
        </div>
        {mode === 'conditional-timing' && <fieldset className="calendar-fields"><legend>Working calendar assumptions</legend>
          <label>Calendar start date<input type="date" value={startDate} onChange={event => updateDraft(() => setStartDate(event.target.value))} /></label>
          <div className="weekday-list" role="group" aria-label="Working days of the week">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, weekday) => <label className="inline-check" key={day}><input type="checkbox" checked={workingWeek.includes(weekday)} onChange={event => updateDraft(() => setWorkingWeek(previous => event.target.checked ? [...previous, weekday].sort() : previous.filter(item => item !== weekday)))} />{day}</label>)}</div>
          <label>Holidays<input value={holidaysText} onChange={event => updateDraft(() => setHolidaysText(event.target.value))} placeholder="YYYY-MM-DD, YYYY-MM-DD" /></label>
          <p className="help-text">Jira imports do not supply trusted task durations, so timing may be unavailable. No schedule is invented when estimates are missing.</p>
        </fieldset>}
        <button type="button" disabled={busy || !selectedTarget || !Number.isInteger(duration) || duration < 1 || duration > 365 || !scenarioName.trim()} onClick={() => void previewScenarioDraft()}>Validate and preview</button>
      </section>}

      {step === 2 && preview && <section className="wizard-panel review-panel" aria-labelledby="review-title">
        <div className="section-heading"><div><h2 id="review-title">3. Review scenario and structural risk</h2><p>{scenarioLabel} · {disruptionKind.replaceAll('-', ' ')} · {duration} working days · {mode}</p></div><button className="secondary" type="button" onClick={() => setStep(1)}>Edit scenario</button></div>
        <div className="metrics-row"><Metric label="Direct seeds" value={preview.directSeeds.length} /><Metric label="Active issues" value={preview.eligibleActiveCount} /><Metric label="Data warnings" value={preview.warnings.length} /></div>
        <p><strong>Seed issues:</strong> {preview.directSeeds.map(id => snapshot.graph.issues.find(issue => issue.id === id)?.key ?? id).join(', ') || 'None'}</p>
        {preview.warnings.length > 0 && <WarningList title="Preview limitations" warnings={preview.warnings} />}
        {risk && <RiskPanel risk={risk} />}
        {recommendations && <RecommendationsPanel data={recommendations} onUse={useRecommendation} />}
        <button type="button" disabled={busy} onClick={() => void saveAndRun()}>Save scenario and run simulation</button>
      </section>}

      <div className="workspace-grid">
        <section className="history-panel" aria-labelledby="history-title">
          <div className="section-heading"><div><h2 id="history-title">Saved history</h2><p>Session records are private to this view and snapshot; they are not saved to Forge or Jira.</p></div></div>
          <div className="history-tabs" role="tablist" aria-label="Saved history types">
            {(['scenarios', 'runs', 'comparisons'] as const).map(tab => <button role="tab" type="button" id={`tab-${tab}`} aria-selected={historyTab === tab} aria-controls="history-content" key={tab} className={historyTab === tab ? 'tab-active' : 'tab'} onClick={() => setHistoryTab(tab)}>{tab[0]!.toUpperCase() + tab.slice(1)} ({tab === 'scenarios' ? scenarios.length : tab === 'runs' ? runs.length : comparisons.length})</button>)}
          </div>
          <div id="history-content" role="tabpanel" aria-labelledby={`tab-${historyTab}`}>
            {historyTab === 'scenarios' && <HistoryList empty="No saved scenarios for this snapshot." items={scenarios} getLabel={item => `${item.name} · ${item.kind}`} onOpen={item => void openSavedScenario(item.id)} onDelete={item => void deleteHistoryRecord('scenarios', item.id)} openLabel="Reopen scenario" />}
            {historyTab === 'runs' && <HistoryList empty="No saved simulation runs for this snapshot." items={runs} getLabel={item => `${item.scenarioId.slice(0, 8)} · ${item.result.metrics.uniqueImpacted} affected · ${new Date(item.createdAt).toLocaleString()}`} onOpen={item => void openSavedRun(item.id)} onDelete={item => void deleteHistoryRecord('runs', item.id)} openLabel="Reopen run" onExport={item => void exportSavedReport(item.id)} />}
            {historyTab === 'comparisons' && <HistoryList empty="No saved recovery comparisons for this snapshot." items={comparisons} getLabel={item => `${formatPercent(item.original.metrics.blastRadiusPct)} → ${formatPercent(item.recovery.metrics.blastRadiusPct)} · ${new Date(item.createdAt).toLocaleString()}`} onOpen={item => void openSavedComparison(item.id)} onDelete={item => void deleteHistoryRecord('comparisons', item.id)} openLabel="Open comparison" />}
          </div>
        </section>

        <section className="results-panel" aria-labelledby="results-title">
          <div className="section-heading"><div><h2 id="results-title">Results and recovery</h2><p>{runResult ? `Saved result for ${scenarioLabel}` : 'Run a saved scenario to view its results.'}</p></div></div>
          {displayedResult ? <>
            <div className="metrics-row"><Metric label="Direct impact" value={displayedResult.metrics.directCount} /><Metric label="Downstream impact" value={displayedResult.metrics.downstreamCount} /><Metric label="Blast radius" value={formatPercent(displayedResult.metrics.blastRadiusPct)} /><Metric label="Scenario resilience" value={displayedResult.metrics.resilienceScore === null ? 'N/A' : `${displayedResult.metrics.resilienceScore}/100`} /></div>
            <p className="caveat">Scenario resilience = 100 minus this run's blast-radius percentage. It describes this modeled scenario, not organizational performance.</p>
            {displayedResult.timing.mode === 'unavailable' ? <p className="caveat">Schedule unavailable: {displayedResult.timing.reason}. Reachability results remain available.</p> : <p className="caveat">Timing is conditional on stated assumptions; it is not a delivery guarantee.</p>}
            {displayedResult.warnings.length > 0 && <WarningList title="Result limitations" warnings={displayedResult.warnings} />}
            {recoveryComparison && <div className="comparison-card"><h3>Saved recovery comparison</h3><div className="metrics-row"><Metric label="Before" value={formatPercent(recoveryComparison.original.metrics.blastRadiusPct)} /><Metric label="After" value={formatPercent(recoveryComparison.recovery.metrics.blastRadiusPct)} /><Metric label="Reduction" value={recoveryComparison.comparison.reductionPercentagePoints === null ? 'N/A' : `${recoveryComparison.comparison.reductionPercentagePoints} pp`} /></div><p>Absolute affected issue reduction: {recoveryComparison.comparison.reductionCount}. Alternative-owner availability/capacity are unverified; fallback capacity is assumed when selected.</p></div>}
            {displayedResult.impacts.length > 0 && <ImpactTable graph={snapshot.graph} impacts={displayedImpact} />}
          </> : <div className="empty-state"><h3>No results selected</h3><p>Save and run a scenario, or reopen an item from history.</p></div>}
          {runResult && !recoveryComparison && savedScenario?.scenario.disruption.kind === 'owner-unavailable' && <RecoveryBuilder
            graph={snapshot.graph} owners={owners} result={runResult} selected={selectedRecoveryIds} ownerByIssue={recoveryOwnerByIssue} recommendations={recommendations}
            setSelected={setSelectedRecoveryIds} setOwnerByIssue={setRecoveryOwnerByIssue} onUseRecommendation={useRecommendation} onCompare={() => void createRecoveryAndCompare()}
            disabled={busy || selectedRecoveryIds.length === 0}
          />}
        </section>
      </div>

      <DependencyGraph graph={snapshot.graph} impacts={displayedImpact} selectedId={selectedIssue} onSelect={setSelectedIssue} />
    </>}
  </main>;
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return <div className="metric-card"><span>{label}</span><strong>{value}</strong></div>;
}

function WarningList({ title, warnings }: { title: string; warnings: string[] }) {
  return <div className="warning-list"><h3>{title}</h3><ul>{warnings.map((warning, index) => <li key={`${index}-${warning}`}>{warning}</li>)}</ul></div>;
}

function RiskPanel({ risk }: { risk: RiskAnalysis }) {
  return <section className="analysis-card" aria-labelledby="risk-title"><h3 id="risk-title">Structural risk analysis</h3>
    {risk.risks.length === 0 ? <p>No single-item dependency bottlenecks or ownership concentrations were identified for this snapshot.</p> : <ul className="evidence-list">{risk.risks.slice(0, 8).map(item => <li key={`${item.kind}-${item.subjectRef}`}><strong>{item.kind === 'ownership-concentration' ? `Owner ${item.subjectRef}` : `Issue ${item.subjectRef}`}</strong><span>{item.assignedIssueCount === null ? `${item.downstreamExposure.length} downstream items` : `${item.assignedIssueCount} active issues assigned`}</span><span>Blast radius {formatPercent(item.blastRadiusPct)}</span>{item.evidencePaths[0] && <small>Evidence: {item.evidencePaths[0].path.join(' → ')}</small>}</li>)}</ul>}
    {risk.warnings.length > 0 && <WarningList title="Risk caveats" warnings={risk.warnings} />}
  </section>;
}

function RecommendationsPanel({ data, onUse }: { data: RecommendationSet; onUse: (ids: string[]) => void }) {
  return <section className="analysis-card" aria-labelledby="recommendation-title"><h3 id="recommendation-title">Recovery recommendations</h3>
    {data.recommendations.length === 0 ? <p>No fallback or dependency-review recommendations were produced for this scenario.</p> : <ul className="recommendation-list">{data.recommendations.map((item, index) => <li key={`${item.kind}-${index}`}><strong>{item.kind === 'fallback-ownership' ? 'Consider fallback ownership' : 'Review dependency'}</strong><p>{item.explanation}</p><p>Potential modeled risk reduction: {item.riskReductionPercentagePoints === null ? 'not quantified' : `${item.riskReductionPercentagePoints} percentage points`}</p><p>Assumptions: {item.assumptions.join(' ')}</p>{item.kind === 'fallback-ownership' && <button className="secondary" type="button" onClick={() => onUse(item.issueIds)}>Select recommended work</button>}</li>)}</ul>}
    {data.warnings.length > 0 && <WarningList title="Recommendation caveats" warnings={data.warnings} />}
  </section>;
}

function RecoveryBuilder({ graph, owners, result, selected, ownerByIssue, recommendations, setSelected, setOwnerByIssue, onUseRecommendation, onCompare, disabled }: {
  graph: Graph; owners: string[]; result: PersistedRun['result']; selected: string[]; ownerByIssue: Record<string, string>; recommendations: RecommendationSet | null; setSelected: (ids: string[]) => void; setOwnerByIssue: (owners: Record<string, string>) => void;
  onUseRecommendation: (ids: string[]) => void; onCompare: () => void; disabled: boolean;
}) {
  const direct = result.impacts.filter(item => item.classification === 'direct');
  if (direct.length === 0) return null;
  return <section className="recovery-builder" aria-labelledby="recovery-title"><h3 id="recovery-title">Create a hypothetical recovery</h3><p>Select directly exposed work and choose an alternative snapshot owner or abstract fallback. Alternative owner availability and capacity are unverified. No Jira assignment is changed.</p>
    {recommendations?.recommendations.filter(item => item.kind === 'fallback-ownership').map((item, index) => <button key={index} className="secondary recommendation-shortcut" type="button" onClick={() => onUseRecommendation(item.issueIds)}>Use recommendation: {item.issueIds.map(id => graph.issues.find(issue => issue.id === id)?.key ?? id).join(', ')}</button>)}
    <div className="recovery-choices">{direct.map(item => {
      const issue = graph.issues.find(node => node.id === item.issueId)!;
      const alternatives = owners.filter(owner => owner !== issue.ownerRef);
      return <div className="recovery-choice" key={item.issueId}>
        <label className="inline-check"><input type="checkbox" checked={selected.includes(item.issueId)} onChange={event => setSelected(event.target.checked ? [...selected, item.issueId] : selected.filter(id => id !== item.issueId))} />{issue.key} — {issue.summary}</label>
        <label>Recovery resource for {issue.key}<select value={ownerByIssue[item.issueId] ?? 'fallback'} onChange={event => setOwnerByIssue({ ...ownerByIssue, [item.issueId]: event.target.value })}><option value="fallback">Abstract fallback resource</option>{alternatives.map(owner => <option key={owner} value={owner}>{owner}</option>)}</select></label>
      </div>;
    })}</div>
    <button type="button" disabled={disabled} onClick={onCompare}>Save recovery and comparison</button>
  </section>;
}

function HistoryList<T extends { id: string }>({ items, empty, getLabel, onOpen, onDelete, openLabel, onExport }: {
  items: T[]; empty: string; getLabel: (item: T) => string; onOpen: (item: T) => void; onDelete: (item: T) => void; openLabel: string; onExport?: (item: T) => void;
}) {
  if (items.length === 0) return <p className="empty-history">{empty}</p>;
  return <ul className="history-list">{items.map(item => <li key={item.id}><span>{getLabel(item)}</span><div><button className="secondary compact" type="button" onClick={() => onOpen(item)}>{openLabel}</button>{onExport && <button className="secondary compact" type="button" onClick={() => onExport(item)}>Export report</button>}<button className="danger-outline compact" type="button" onClick={() => onDelete(item)}>Delete</button></div></li>)}</ul>;
}

function ImpactTable({ graph, impacts }: { graph: Graph; impacts: PersistedRun['result']['impacts'] }) {
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [impactFilter, setImpactFilter] = useState('all');
  const issues = new Map(graph.issues.map(issue => [issue.id, issue]));
  const values = (select: (issue: Issue) => string) => [...new Set(impacts.flatMap(item => {
    const issue = issues.get(item.issueId);
    return issue ? [select(issue)] : [];
  }))].sort();
  const filtered = impacts.filter(item => {
    const issue = issues.get(item.issueId);
    if (!issue) return false;
    return (typeFilter === 'all' || (issue.issueType ?? 'Unknown') === typeFilter)
      && (statusFilter === 'all' || (issue.status ?? (issue.active ? 'Active' : 'Complete')) === statusFilter)
      && (priorityFilter === 'all' || (issue.priority ?? 'Unspecified') === priorityFilter)
      && (impactFilter === 'all' || item.classification === impactFilter);
  });
  const types = values(issue => issue.issueType ?? 'Unknown');
  const statuses = values(issue => issue.status ?? (issue.active ? 'Active' : 'Complete'));
  const priorities = values(issue => issue.priority ?? 'Unspecified');
  return <div className="impact-table-wrap">
    <div className="impact-table-filters" aria-label="Impacted issue filters">
      <label>Type<select aria-label="Filter impact table by type" value={typeFilter} onChange={event => setTypeFilter(event.target.value)}><option value="all">All types</option>{types.map(value => <option key={value}>{value}</option>)}</select></label>
      <label>Status<select aria-label="Filter impact table by status" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{statuses.map(value => <option key={value}>{value}</option>)}</select></label>
      <label>Priority<select aria-label="Filter impact table by priority" value={priorityFilter} onChange={event => setPriorityFilter(event.target.value)}><option value="all">All priorities</option>{priorities.map(value => <option key={value}>{value}</option>)}</select></label>
      <label>Impact<select aria-label="Filter impact table by classification" value={impactFilter} onChange={event => setImpactFilter(event.target.value)}><option value="all">Direct and downstream</option><option value="direct">Direct</option><option value="downstream">Downstream</option></select></label>
    </div>
    <p className="help-text" aria-live="polite">Showing {filtered.length} of {impacts.length} impacted issues.</p>
    <table><caption>Impacted authorized issues and evidence</caption><thead><tr><th scope="col">Issue</th><th scope="col">Summary</th><th scope="col">Type</th><th scope="col">Status</th><th scope="col">Priority</th><th scope="col">Impact</th><th scope="col">Evidence path</th></tr></thead><tbody>{filtered.map(item => { const issue = issues.get(item.issueId)!; return <tr key={item.issueId}><th scope="row">{issue.key}</th><td>{issue.summary}</td><td>{issue.issueType ?? 'Unknown'}</td><td>{issue.status ?? (issue.active ? 'Active' : 'Complete')}</td><td>{issue.priority ?? 'Unspecified'}</td><td>{item.classification === 'direct' ? 'Direct impact' : 'Downstream impact'}</td><td>{item.path.map(id => issues.get(id)?.key ?? 'Unavailable').join(' → ')}</td></tr>; })}</tbody></table>
  </div>;
}

createRoot(document.getElementById('root')!).render(<App />);

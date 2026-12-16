import { useMemo, useState } from 'react';
import type { Graph, Impact } from '../../src/domain/types.ts';

type Props = { graph: Graph; impacts: Impact[]; selectedId: string | null; onSelect: (id: string) => void };
type Position = { x: number; y: number };

function layout(graph: Graph): { positions: Map<string, Position>; width: number; height: number } {
  const nodes = [...graph.issues].sort((a, b) => a.key.localeCompare(b.key));
  const ids = new Set(nodes.map(node => node.id));
  const edges = graph.edges.filter(edge => edge.kind === 'blocks' && ids.has(edge.from) && ids.has(edge.to));
  const incoming = new Map(nodes.map(node => [node.id, 0]));
  const outgoing = new Map(nodes.map(node => [node.id, [] as string[]]));
  for (const edge of edges) {
    incoming.set(edge.to, (incoming.get(edge.to) ?? 0) + 1);
    outgoing.get(edge.from)?.push(edge.to);
  }
  const queue = nodes.filter(node => incoming.get(node.id) === 0).map(node => node.id);
  const layer = new Map(nodes.map(node => [node.id, 0]));
  for (let index = 0; index < queue.length; index++) {
    const id = queue[index]!;
    for (const next of outgoing.get(id) ?? []) {
      layer.set(next, Math.max(layer.get(next) ?? 0, (layer.get(id) ?? 0) + 1));
      incoming.set(next, (incoming.get(next) ?? 1) - 1);
      if (incoming.get(next) === 0) queue.push(next);
    }
  }
  const cyclic = nodes.filter(node => !queue.includes(node.id));
  const maxLayer = Math.max(0, ...layer.values());
  cyclic.forEach((node, index) => layer.set(node.id, maxLayer + 1 + Math.floor(index / Math.max(1, nodes.length))));
  const columns = new Map<number, string[]>();
  for (const node of nodes) {
    const key = layer.get(node.id) ?? 0;
    columns.set(key, [...(columns.get(key) ?? []), node.id]);
  }
  const positions = new Map<string, Position>();
  for (const [column, values] of columns) values.sort().forEach((id, row) => positions.set(id, { x: 100 + column * 205, y: 65 + row * 100 }));
  const maxRows = Math.max(1, ...[...columns.values()].map(items => items.length));
  return { positions, width: Math.max(680, (Math.max(0, ...columns.keys()) + 1) * 205 + 80), height: Math.max(300, maxRows * 100 + 30) };
}

export function DependencyGraph({ graph, impacts, selectedId, onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [impactFilter, setImpactFilter] = useState('all');
  const [zoom, setZoom] = useState(1);
  const { positions, width, height } = useMemo(() => layout(graph), [graph]);
  const impactById = useMemo(() => new Map(impacts.map(impact => [impact.issueId, impact])), [impacts]);
  const filtered = (id: string) => {
    const issue = graph.issues.find(item => item.id === id)!;
    const impact = impactById.get(id);
    const text = `${issue.key} ${issue.summary} ${issue.ownerRef ?? ''}`.toLowerCase();
    return (!query || text.includes(query.toLowerCase()))
      && (status === 'all' || (status === 'active' ? issue.active : !issue.active))
      && (impactFilter === 'all' || (impactFilter === 'unaffected' ? !impact : impact?.classification === impactFilter));
  };
  const edges = graph.edges.filter(edge => edge.kind === 'blocks' && positions.has(edge.from) && positions.has(edge.to));
  const visible = graph.issues.filter(issue => filtered(issue.id));
  const selected = graph.issues.find(issue => issue.id === selectedId) ?? null;
  const ordered = [...visible].sort((a, b) => a.key.localeCompare(b.key));

  function navigate(id: string, direction: -1 | 1) {
    if (!ordered.length) return;
    const current = ordered.findIndex(item => item.id === id);
    const target = ordered[(current + direction + ordered.length) % ordered.length]!.id;
    onSelect(target);
    document.getElementById(`graph-node-${CSS.escape(target)}`)?.focus();
  }

  function focusBoundary(index: number) {
    const target = ordered[index]?.id;
    if (target) {
      onSelect(target);
      document.getElementById(`graph-node-${CSS.escape(target)}`)?.focus();
    }
  }

  return <section className="graph-panel" aria-labelledby="graph-title">
    <div className="section-heading"><div><h2 id="graph-title">Dependency graph</h2><p>Blocking direction flows from prerequisite to dependent work. Use arrows to move between visible issues.</p></div>
      <div className="zoom-controls" aria-label="Graph zoom controls"><button className="secondary" type="button" aria-label="Zoom out" onClick={() => setZoom(value => Math.max(.65, value - .15))}>−</button><span aria-live="polite">{Math.round(zoom * 100)}%</span><button className="secondary" type="button" aria-label="Zoom in" onClick={() => setZoom(value => Math.min(1.8, value + .15))}>+</button><button className="secondary" type="button" onClick={() => setZoom(1)}>Reset</button></div>
    </div>
    <div className="graph-filters">
      <label>Search issues<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Key, summary or owner" /></label>
      <label>Status<select value={status} onChange={event => setStatus(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="done">Complete</option></select></label>
      <label htmlFor="graph-impact-filter">Impact filter<select id="graph-impact-filter" value={impactFilter} onChange={event => setImpactFilter(event.target.value)}><option value="all">All impact levels</option><option value="direct">Direct</option><option value="downstream">Downstream</option><option value="unaffected">Unaffected</option></select></label>
      <span className="filter-count" aria-live="polite">{visible.length} of {graph.issues.length} issues</span>
    </div>
    {graph.issues.length === 0 ? <p role="status">This snapshot has no issues to display.</p> : <div className="graph-scroll" tabIndex={0} aria-label="Scrollable dependency graph">
      <svg role="group" aria-label="Issue dependency graph" width={Math.round(width * zoom)} height={Math.round(height * zoom)} viewBox={`0 0 ${width} ${height}`}>
        <defs><marker id="block-arrow" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto"><path d="M 0 0 L 10 4 L 0 8 z" fill="#6f7f95" /></marker></defs>
        {edges.map(edge => {
          const from = positions.get(edge.from)!, to = positions.get(edge.to)!;
          const active = filtered(edge.from) && filtered(edge.to);
          return <path key={`${edge.from}-${edge.to}`} d={`M ${from.x + 70} ${from.y} C ${from.x + 120} ${from.y}, ${to.x - 120} ${to.y}, ${to.x - 70} ${to.y}`} fill="none" stroke={active ? '#68798f' : '#cbd2dc'} strokeWidth="2" markerEnd="url(#block-arrow)" aria-label={`${graph.issues.find(item => item.id === edge.from)?.key} blocks ${graph.issues.find(item => item.id === edge.to)?.key}`} />;
        })}
        {graph.issues.map(issue => {
          const point = positions.get(issue.id)!;
          const impact = impactById.get(issue.id);
          const matches = filtered(issue.id);
          const fill = impact?.classification === 'direct' ? '#fff0ed' : impact?.classification === 'downstream' ? '#fff8df' : issue.active ? '#eaf3ff' : '#edf0f3';
          const stroke = impact?.classification === 'direct' ? '#b93824' : impact?.classification === 'downstream' ? '#9b6b00' : selectedId === issue.id ? '#0756c6' : '#75849a';
          return <g id={`graph-node-${issue.id}`} key={issue.id} className="graph-node" transform={`translate(${point.x - 70} ${point.y - 30})`} role="button" tabIndex={matches ? 0 : -1} aria-label={`Select ${issue.key}: ${issue.summary}${impact ? `, ${impact.classification} impact` : ', unaffected'}`} aria-pressed={selectedId === issue.id} onClick={() => onSelect(issue.id)} onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(issue.id); }
            if (event.key === 'ArrowRight' || event.key === 'ArrowDown') { event.preventDefault(); navigate(issue.id, 1); }
            if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') { event.preventDefault(); navigate(issue.id, -1); }
            if (event.key === 'Home') { event.preventDefault(); focusBoundary(0); }
            if (event.key === 'End') { event.preventDefault(); focusBoundary(ordered.length - 1); }
          }} style={{ opacity: matches ? 1 : .14 }}>
            <rect width="140" height="60" rx="9" fill={fill} stroke={stroke} strokeWidth={selectedId === issue.id ? 3 : 1.5} />
            <text x="12" y="23" className="graph-node-key">{issue.key}</text>
            <text x="12" y="43" className="graph-node-summary">{issue.summary.length > 19 ? `${issue.summary.slice(0, 18)}…` : issue.summary}</text>
            {impact && <text x="131" y="13" textAnchor="end" className="graph-node-impact">{impact.classification === 'direct' ? 'DIRECT' : 'DOWNSTREAM'}</text>}
          </g>;
        })}
      </svg>
    </div>}
    <aside className="issue-detail" aria-label="Selected issue details" aria-live="polite">
      {selected ? <><div><strong>{selected.key}</strong><span className="impact-tag">{impactById.get(selected.id)?.classification ?? (selected.active ? 'unaffected' : 'complete')}</span></div><p>{selected.summary}</p><dl><dt>Status</dt><dd>{selected.status ?? (selected.active ? 'Active' : 'Complete')}</dd><dt>Owner</dt><dd>{selected.ownerRef ?? 'Unassigned'}</dd><dt>Issue type</dt><dd>{selected.issueType ?? 'Unknown'}</dd></dl>
        {impactById.has(selected.id) && <><h3>Evidence path</h3><p className="path-evidence">{impactById.get(selected.id)!.path.map(id => graph.issues.find(item => item.id === id)?.key ?? id).join(' → ')}</p></>}
      </> : <p>Select an issue to inspect its details.</p>}
    </aside>
    <p className="graph-legend"><span>Direct impact</span><span>Downstream impact</span><span>Unaffected</span><span>Completed</span></p>
  </section>;
}

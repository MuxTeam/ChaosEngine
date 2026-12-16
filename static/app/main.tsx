import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import type {Graph, Snapshot, Scenario, Simulation, Comparison, Envelope, Disruption, Overlay} from '../../src/domain/types.ts';
import {simulate, compare} from '../../src/engine/simulation.ts';
import {exportCsv} from '../../src/reporting/report.ts';
import fixture from '../../fixtures/golden-project.json';
import './style.css';

const demoGraph:Graph={issues:fixture.issues.map(i=>({...i,key:'DEMO-'+i.id,summary:'Synthetic work item '+i.id,durationDays:null})),edges:fixture.edges.map(e=>({...e,kind:'blocks'})),warnings:['Synthetic fixture; not connected to Jira.']};
async function request<T>(name:string,body:Record<string,unknown>={}):Promise<T>{
  const {invoke}=await import('@forge/bridge');
  const response=await invoke<Envelope<T>>(name,body);
  const r='ok' in response?response:response.body;
  if(!r.ok)throw new Error(r.error.message);return r.data;
}
const fmt=(n:number|null)=>n===null?'N/A':Number(n.toFixed(1))+'%';
function App(){
  const [snap,setSnap]=useState<Snapshot|null>(null),[demo,setDemo]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [kind,setKind]=useState<Disruption['kind']>('owner-unavailable'),[target,setTarget]=useState(''),[days,setDays]=useState(5);
  const [res,setRes]=useState<Simulation|null>(null),[last,setLast]=useState<Scenario|null>(null),[selected,setSelected]=useState<string[]>([]),[recovery,setRecovery]=useState<Simulation|null>(null),[delta,setDelta]=useState<Comparison|null>(null);
  const graph=snap?.graph, active=graph?.issues.filter(i=>i.active)??[],owners=[...new Set(active.flatMap(i=>i.ownerRef?[i.ownerRef]:[]))];
  const labels=new Map(graph?.issues.map(i=>[i.id,i.key])??[]);
  const impact=new Map((recovery??res)?.impacts.map(i=>[i.issueId,i])??[]);
  function clear(){setRes(null);setLast(null);setSelected([]);setRecovery(null);setDelta(null);}
  function setup(s:Snapshot,isDemo:boolean){setSnap(s);setDemo(isDemo);setKind('owner-unavailable');setTarget(s.graph.issues.find(i=>i.active&&i.ownerRef)?.ownerRef??'');clear();}
  async function execute(job:()=>Promise<void>){setBusy(true);setError('');try{await job();}catch(e){setError(e instanceof Error?e.message:'Operation failed');}finally{setBusy(false);}}
  const changeKind=(k:Disruption['kind'])=>{setKind(k);setTarget(k==='owner-unavailable'?owners[0]??'':active[0]?.id??'');clear();};
  function scenario():Scenario{
    const disruption:Disruption=kind==='owner-unavailable'?{kind,ownerRef:target,durationDays:days}:kind==='issue-delay'?{kind,issueId:target,extraDays:days}:{kind,issueId:target,durationDays:days};
    return {disruption,mode:'reachability',overlays:[]};
  }
  async function run(){if(!snap)return;clear();const sc=scenario();const next=demo?simulate(snap.graph,sc):await request<Simulation>('runScenario',{snapshotId:snap.id,scenario:sc});setLast(sc);setRes(next);}
  async function recover(){if(!snap||!last)return;const overlays:Overlay[]=selected.map(issueId=>({issueId,alternativeOwnerRef:null,useAbstractFallback:true}));
    const sc={...last,overlays};
    if(demo){const after=simulate(snap.graph,sc);setRecovery(after);setDelta(compare(simulate(snap.graph,last),after));}
    else {const r=await request<{original:Simulation;recovery:Simulation;comparison:Comparison}>('compareRecovery',{snapshotId:snap.id,scenario:sc});setRes(r.original);setRecovery(r.recovery);setDelta(r.comparison);}
  }
  async function download(){if(!snap||!last)return;const sc=recovery?{...last,overlays:selected.map(issueId=>({issueId,alternativeOwnerRef:null,useAbstractFallback:true}))}:last;const csv=demo?exportCsv(snap.graph,simulate(snap.graph,sc)):(await request<{csv:string}>('exportScenario',{snapshotId:snap.id,scenario:sc})).csv;const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='chaos-engine-impact.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  return <main>
    <header><div><h1>Chaos Engine</h1><p>Jira resilience simulation</p></div><div className="actions"><button disabled={busy} onClick={()=>execute(async()=>{const s=await request<Snapshot>('importProject');setup(s,false);})}>Import Jira project</button><button className="secondary" disabled={busy} onClick={()=>setup({id:'demo',createdAt:'synthetic',projectKey:'DEMO',graph:demoGraph},true)}>Load sample</button></div></header>
    {error&&<div role="alert" className="error">{error}</div>}{busy&&<p role="status">Working…</p>}
    {!snap?<section className="empty"><h2>Start a resilience analysis</h2><p>Import the current Jira project, or explore the clearly labeled synthetic sample.</p></section>:<>
    <div className="context"><strong>{snap.projectKey}</strong> · {demo?'Synthetic sample':'Jira snapshot'} · {active.length} active / {graph!.issues.length} total issues</div>
    <div className="layout"><section><h2>Disruption</h2><label>Type<select value={kind} onChange={e=>changeKind(e.target.value as Disruption['kind'])}><option value="owner-unavailable">Owner unavailable</option><option value="issue-delay">Issue delayed</option><option value="issue-blocked">Issue blocked</option></select></label>
    <label>Target<select value={target} onChange={e=>{setTarget(e.target.value);clear();}}>{kind==='owner-unavailable'?owners.map(o=><option key={o} value={o}>{o}</option>):active.map(i=><option key={i.id} value={i.id}>{i.key}</option>)}</select></label>
    <label>Working days<input type="number" min="1" max="365" value={days} onChange={e=>{setDays(Number(e.target.value));clear();}}/></label><button disabled={busy||!target||days<1||days>365||!Number.isInteger(days)} onClick={()=>execute(run)}>Run simulation</button>
    {res&&last?.disruption.kind==='owner-unavailable'&&<div className="recovery"><h3>Hypothetical recovery</h3><p>Reassign selected items to an assumed available fallback.</p>{res.impacts.filter(x=>x.classification==='direct').map(x=><label className="check" key={x.issueId}><input type="checkbox" checked={selected.includes(x.issueId)} onChange={e=>{setSelected(old=>e.target.checked?[...old,x.issueId]:old.filter(i=>i!==x.issueId));setRecovery(null);setDelta(null);}}/>{labels.get(x.issueId)}</label>)}<button disabled={busy||!selected.length} onClick={()=>execute(recover)}>Compare recovery</button></div>}</section>
    <section><h2>Impact analysis</h2>{res?<><div className="metrics">{[['Direct',res.metrics.directCount],['Downstream',res.metrics.downstreamCount],['Blast radius',fmt(res.metrics.blastRadiusPct)]].map(([k,v])=><div className="metric" key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>{delta&&<div className="result">Recovery blast radius: <strong>{fmt(delta.recovery.blastRadiusPct)}</strong> · reduction {delta.reductionPercentagePoints?.toFixed(1)??'N/A'} percentage points</div>}<p className="muted">Reachability is not a delivery-date forecast.</p><button className="secondary" disabled={busy} onClick={()=>execute(download)}>Export impact CSV</button></>:<p>Run a disruption to reveal its impact.</p>}
    <h3>Dependency map</h3><div className="dependencies">{graph!.edges.filter(e=>e.kind==='blocks').map(e=><div key={e.from+'-'+e.to}><span className={impact.has(e.from)?'affected':''}>{labels.get(e.from)}</span><span>→</span><span className={impact.has(e.to)?'affected':''}>{labels.get(e.to)}</span></div>)}</div>
    <div className="tablewrap"><table><thead><tr><th>Issue</th><th>Summary</th><th>Impact</th><th>Evidence path</th></tr></thead><tbody>{graph!.issues.map(i=>{const hit=impact.get(i.id);return <tr key={i.id}><td>{i.key}</td><td>{i.summary}</td><td><span className={hit?'affected':'normal'}>{hit?.classification??(i.active?'Unexposed':'Complete')}</span></td><td>{hit?.path.map(x=>labels.get(x)).join(' → ')??'—'}</td></tr>;})}</tbody></table></div>
    <ul className="muted">{(recovery??res)?.warnings.map(w=><li key={w}>{w}</li>)??graph!.warnings.map(w=><li key={w}>{w}</li>)}</ul></section></div></>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);

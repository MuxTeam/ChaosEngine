import type { Disruption, Graph, Overlay, Scenario } from './types.ts';
export class DomainError extends Error {
  readonly code: string;
  constructor(code: string, message: string) { super(message); this.name = 'DomainError'; this.code = code; }
}
export function record(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new DomainError('INVALID_INPUT','Expected an object');
  return v as Record<string, unknown>;
}
export function safeId(v: unknown, label = 'ID'): string {
  if (typeof v !== 'string' || !v.trim() || v.length > 128 || /[\x00-\x1f]/.test(v)) throw new DomainError('INVALID_INPUT', `Invalid ${label}`);
  return v;
}
function days(v: unknown): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 365) throw new DomainError('INVALID_INPUT','Duration must be 1–365 working days');
  return v;
}
export function parseScenario(input: unknown, graph: Graph): Scenario {
  const s=record(input), d=record(s.disruption), active=new Set(graph.issues.filter(x=>x.active).map(x=>x.id));
  const owners=new Set(graph.issues.flatMap(x=>x.ownerRef ? [x.ownerRef] : []));
  let disruption: Disruption;
  if(d.kind==='owner-unavailable') {
    const ownerRef=safeId(d.ownerRef,'owner');
    if(!graph.issues.some(x=>x.active && x.ownerRef===ownerRef)) throw new DomainError('INVALID_INPUT','Owner has no active issues in snapshot');
    disruption={kind:d.kind,ownerRef,durationDays:days(d.durationDays)};
  } else if(d.kind==='issue-delay'||d.kind==='issue-blocked'){
    const issueId=safeId(d.issueId);
    if(!active.has(issueId)) throw new DomainError('INVALID_INPUT','Issue is not active in snapshot');
    disruption=d.kind==='issue-delay'?{kind:d.kind,issueId,extraDays:days(d.extraDays)}:{kind:d.kind,issueId,durationDays:days(d.durationDays)};
  } else throw new DomainError('INVALID_INPUT','Unsupported disruption');
  const overlayInput=s.overlays??[];
  if(!Array.isArray(overlayInput)||overlayInput.length>active.size)throw new DomainError('INVALID_INPUT','Invalid overlays');
  const seen=new Set<string>();
  const overlays:Overlay[]=overlayInput.map(raw=>{
    const o=record(raw), issueId=safeId(o.issueId);
    if(!active.has(issueId)||seen.has(issueId))throw new DomainError('INVALID_INPUT','Unknown or duplicate overlay issue');
    seen.add(issueId);
    if(o.useAbstractFallback===true && o.alternativeOwnerRef===null)return {issueId,alternativeOwnerRef:null,useAbstractFallback:true};
    const alt=safeId(o.alternativeOwnerRef,'alternative owner');
    if(o.useAbstractFallback!==false||!owners.has(alt))throw new DomainError('INVALID_INPUT','Alternative owner must be in snapshot');
    return {issueId,alternativeOwnerRef:alt,useAbstractFallback:false};
  });
  if(s.mode!=='reachability'&&s.mode!=='conditional-timing')throw new DomainError('INVALID_INPUT','Unknown model mode');
  return {disruption,overlays,mode:s.mode};
}

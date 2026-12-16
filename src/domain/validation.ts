import type { Disruption, Graph, Overlay, Scenario, WorkingCalendar } from './types.ts';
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
function isoDate(v:unknown):v is string {
  if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
  const date=new Date(`${v}T00:00:00.000Z`);
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===v;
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
  let calendar:WorkingCalendar|undefined;
  if(s.calendar!==undefined){
    const c=record(s.calendar);
    if(!isoDate(c.startDate))throw new DomainError('INVALID_INPUT','Calendar startDate must be a valid ISO date');
    if(!Array.isArray(c.workingWeek)||c.workingWeek.length===0||c.workingWeek.some(d=>typeof d!=='number'||!Number.isInteger(d)||d<0||d>6)||new Set(c.workingWeek).size!==c.workingWeek.length)throw new DomainError('INVALID_INPUT','workingWeek must contain unique weekday numbers from 0 through 6');
    if(!Array.isArray(c.holidays)||c.holidays.some(d=>!isoDate(d)))throw new DomainError('INVALID_INPUT','holidays must contain valid ISO dates');
    calendar={startDate:c.startDate,workingWeek:[...c.workingWeek] as number[],holidays:[...new Set(c.holidays as string[])].sort()};
  }
  return {disruption,overlays,mode:s.mode,...(calendar?{calendar}:{})};
}

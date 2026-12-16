import type { Graph, Simulation } from '../domain/types.ts';
export function exportCsv(graph:Graph, result:Simulation):string {
  const map=new Map(graph.issues.map(i=>[i.id,i]));
  const cell=(v:string)=>'"'+(/^[\s]*[=+@-]|^[\t\r\n]/.test(v)?"'"+v:v).replaceAll('"','""')+'"';
  return [['Issue','Summary','Impact','Dependency path'],...result.impacts.map(i=>[map.get(i.issueId)?.key??'',map.get(i.issueId)?.summary??'',i.classification,i.path.map(id=>map.get(id)?.key??'?').join(' > ')])].map(row=>row.map(cell).join(',')).join('\r\n');
}

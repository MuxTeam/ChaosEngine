import type { Comparison, Graph, Impact, Metrics, Simulation, Timing } from '../domain/types.ts';
import { parseScenario } from '../domain/validation.ts';
import { buildGraph } from './graph.ts';
export const ENGINE_VERSION='0.1.0';
export function simulate(graph:Graph,input:unknown):Simulation {
  const scenario=parseScenario(input,graph), model=buildGraph(graph), d=scenario.disruption;
  const overlay=new Map(scenario.overlays.map(x=>[x.issueId,x]));
  const seeds=graph.issues.filter(i=>{
    if(!i.active)return false;
    if(d.kind!=='owner-unavailable')return i.id===d.issueId;
    const o=overlay.get(i.id);
    return (o?(o.useAbstractFallback?null:o.alternativeOwnerRef):i.ownerRef)===d.ownerRef;
  }).map(i=>i.id).sort();
  const seedSet=new Set(seeds), parents=new Map<string,string|null>(seeds.map(id=>[id,null])), queue=[...seeds];
  for(let n=0;n<queue.length;n++){
    for(const next of model.adjacency.get(queue[n])??[]){
      if(!parents.has(next)){parents.set(next,queue[n]);queue.push(next);}
    }
  }
  const impacts:Impact[]=[...parents.keys()].sort().map(issueId=>{
    const path:string[]=[];let node:string|null=issueId;
    while(node!==null){path.push(node);node=parents.get(node)??null;}
    return {issueId,classification:seedSet.has(issueId)?'direct':'downstream',path:path.reverse()};
  });
  const count=model.nodes.length, blast=count?100*impacts.length/count:null;
  const metrics:Metrics={activeCount:count,directCount:seeds.length,downstreamCount:impacts.length-seeds.length,uniqueImpacted:impacts.length,blastRadiusPct:blast,resilienceScore:blast===null?null:100-blast};
  const warnings=[...graph.warnings];
  if(model.unknown)warnings.push(`${model.unknown} blocking edges cross unknown scope boundaries.`);
  if(model.cyclic)warnings.push('Blocking cycle detected; reachability remains valid, timing is unavailable.');
  if(scenario.overlays.length)warnings.push('Recovery assumes fallback availability and capacity; no actual Jira assignment is changed.');
  let timing:Timing={mode:'unavailable',reason:'Reachability-only scenario'};
  if(scenario.mode==='conditional-timing'){
    const durations=new Map(graph.issues.map(i=>[i.id,i.durationDays]));
    if(model.cyclic)timing={mode:'unavailable',reason:'Cyclic dependency graph'};
    else if(model.nodes.some(id=>{const v=durations.get(id);return v==null||!Number.isFinite(v)||v<0;}))timing={mode:'unavailable',reason:'Missing or invalid duration inputs'};
    else {
      const baseline=new Map<string,number>(), shifted=new Map<string,number>();
      for(const id of model.topo){
        const before=[...model.incoming.get(id)!];
        const length=durations.get(id)!;
        const baseStart=Math.max(0,...before.map(x=>baseline.get(x)!));
        const release=seedSet.has(id)&&d.kind!=='issue-delay'?d.durationDays:0;
        const extra=seedSet.has(id)&&d.kind==='issue-delay'?d.extraDays:0;
        const newStart=Math.max(release,...before.map(x=>shifted.get(x)!));
        baseline.set(id,baseStart+length);shifted.set(id,newStart+length+extra);
      }
      timing={mode:'available',shifts:model.nodes.map(issueId=>({issueId,baselineFinish:baseline.get(issueId)!,scenarioFinish:shifted.get(issueId)!,shiftDays:shifted.get(issueId)!-baseline.get(issueId)!}))};
      warnings.push('Timing assumes independent resources and working-day offsets; not a delivery guarantee.');
    }
  }
  return {engineVersion:ENGINE_VERSION,metrics,impacts,timing,warnings};
}
export function compare(original:Simulation,recovery:Simulation):Comparison {
  const a=original.metrics,b=recovery.metrics;
  if(a.activeCount!==b.activeCount||original.engineVersion!==recovery.engineVersion)throw new Error('Incompatible model outputs');
  return {original:a,recovery:b,reductionCount:a.uniqueImpacted-b.uniqueImpacted,reductionPercentagePoints:a.blastRadiusPct===null||b.blastRadiusPct===null?null:a.blastRadiusPct-b.blastRadiusPct};
}

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Graph, Scenario} from '../src/domain/types.ts';
import {simulate, compare, previewScenario, addBusinessDays} from '../src/engine/simulation.ts';
import {buildGraph} from '../src/engine/graph.ts';
import {exportCsv} from '../src/reporting/report.ts';
import {analyzeStructuralRisk, compareRecovery, createRecoveryVariant, generateRecommendations, identifyBottlenecks} from '../src/engine/risk.ts';
const f=JSON.parse(readFileSync(new URL('../fixtures/golden-project.json',import.meta.url),'utf8'));
const graph:Graph={issues:f.issues.map((i:{id:string;active:boolean;ownerRef:string})=>({...i,key:'DEMO-'+i.id,summary:i.id,durationDays:null})),edges:f.edges,warnings:[]};
const base:Scenario={disruption:f.scenario.disruption,overlays:[],mode:'reachability'};
test('golden fixture: 8 unique exposed, 3 direct, 5 downstream',()=>{
  const r=simulate(graph,base);
  assert.equal(r.metrics.uniqueImpacted,8);assert.equal(r.metrics.blastRadiusPct,80);assert.equal(r.metrics.resilienceScore,20);
  assert.deepEqual(r.impacts.filter(i=>i.classification==='direct').map(i=>i.issueId),f.scenario.expected.direct);
  assert.deepEqual(r.impacts.filter(i=>i.classification==='downstream').map(i=>i.issueId),f.scenario.expected.downstream);
  assert.deepEqual(r.impacts.find(i=>i.issueId==='F')?.path,['A','D','F']);
});
test('golden recovery: one exposed and 70-point reduction',()=>{
  const r=simulate(graph,{...base,overlays:f.recovery.overlays}),a=simulate(graph,base);
  assert.equal(r.metrics.uniqueImpacted,1);assert.equal(r.metrics.resilienceScore,90);assert.equal(compare(a,r).reductionPercentagePoints,70);
});
test('golden recovery variant preserves the source and reports 80% to 10% with 70-point reduction',()=>{
 const original=structuredClone(base),variant=createRecoveryVariant(graph,base,f.recovery.overlays);
 const outcome=compareRecovery(graph,base,variant.scenario);
 assert.equal(outcome.original.metrics.blastRadiusPct,80);assert.equal(outcome.recovery.metrics.blastRadiusPct,10);
 assert.equal(outcome.comparison.reductionPercentagePoints,70);assert.equal(outcome.comparison.reductionCount,7);
 assert.deepEqual(base,original);assert.deepEqual(variant.changedIssueIds,['A','B']);
 assert.throws(()=>{(variant.scenario.overlays as unknown[]).push({});});
});
test('structural risks find owner concentration, bottlenecks, shared diamond dependencies and evidence paths',()=>{
 const diamond:Graph={issues:['A','B','C','D'].map(id=>({id,key:id,summary:id,active:true,ownerRef:['A','B','C'].includes(id)?'team-x':null,durationDays:null})),edges:[{from:'A',to:'B',kind:'blocks'},{from:'A',to:'C',kind:'blocks'},{from:'B',to:'D',kind:'blocks'},{from:'C',to:'D',kind:'blocks'}],warnings:[]};
 const analysis=analyzeStructuralRisk(diamond,{disruption:{kind:'issue-blocked',issueId:'A',durationDays:1},mode:'reachability',overlays:[]});
 const owner=analysis.risks.find(x=>x.kind==='ownership-concentration'&&x.subjectRef==='team-x');
 const bottleneck=identifyBottlenecks(diamond,{disruption:{kind:'issue-blocked',issueId:'A',durationDays:1},mode:'reachability',overlays:[]}).find(x=>x.subjectRef==='A');
 assert.equal(owner?.assignedIssueCount,3);assert.equal(owner?.downstreamExposure.length,1);
 assert.deepEqual(bottleneck?.sharedDependencyIds,['D']);assert.deepEqual(bottleneck?.evidencePaths.find(x=>x.issueId==='D')?.path,['A','B','D']);
});
test('risk analysis reports conditional schedule limitations without inventing impact',()=>{
 const result=analyzeStructuralRisk(graph,{...base,mode:'conditional-timing'});
 assert.ok(result.risks.every(x=>'unavailableReason' in x.conditionalSchedulingImpact));
 assert.ok(result.warnings.some(x=>x.includes('Missing or invalid duration')));
});
test('recovery preserves independent blocked disruption and rejects changed assumptions',()=>{
 const blocked:Scenario={disruption:{kind:'issue-blocked',issueId:'A',durationDays:2},mode:'reachability',overlays:[]};
 const variant=createRecoveryVariant(graph,blocked,{issueId:'A',alternativeOwnerRef:null,useAbstractFallback:true});
 const result=compareRecovery(graph,blocked,variant.scenario);
 assert.equal(result.recovery.metrics.directCount,1);assert.equal(result.comparison.reductionCount,0);
 assert.throws(()=>compareRecovery(graph,blocked,{...variant.scenario,mode:'conditional-timing'}),/preserve/);
 assert.throws(()=>createRecoveryVariant(graph,base,{issueId:'missing',alternativeOwnerRef:null,useAbstractFallback:true}),/Unknown or duplicate/);
});
test('recovery permits only snapshot-visible alternative owners',()=>{
 const g:Graph={issues:[{id:'A',key:'A',summary:'A',active:true,ownerRef:'owner-a',durationDays:1},{id:'B',key:'B',summary:'B',active:true,ownerRef:'owner-b',durationDays:1}],edges:[],warnings:[]};
 const source:Scenario={disruption:{kind:'owner-unavailable',ownerRef:'owner-a',durationDays:2},mode:'reachability',overlays:[]};
 const variant=createRecoveryVariant(g,source,{issueId:'A',alternativeOwnerRef:'owner-b',useAbstractFallback:false});
 assert.deepEqual(variant.scenario.overlays,[{issueId:'A',alternativeOwnerRef:'owner-b',useAbstractFallback:false}]);
 assert.throws(()=>createRecoveryVariant(g,source,{issueId:'A',alternativeOwnerRef:'outside-snapshot',useAbstractFallback:false}),/Alternative owner must be in snapshot/);
});
test('recommendations are deterministic, evidence-backed, and avoid personal suitability claims',()=>{
 const first=generateRecommendations(graph,base),again=generateRecommendations(graph,base);
 assert.deepEqual(first,again);
 const fallback=first.recommendations.find(x=>x.kind==='fallback-ownership');
 assert.deepEqual(fallback?.issueIds,['A','B','C']);assert.equal(fallback?.riskReductionPercentagePoints,80);
 assert.ok(fallback?.assumptions.some(x=>x.includes('capacity')));
 assert.ok(!JSON.stringify(first).toLowerCase().includes('suitable'));
 assert.ok(first.recommendations.some(x=>x.kind==='dependency-review'&&x.evidencePaths.length>0));
 const existing={...base,overlays:[{issueId:'A',alternativeOwnerRef:null,useAbstractFallback:true}]};
 const derived=createRecoveryVariant(graph,existing,{issueId:'B',alternativeOwnerRef:null,useAbstractFallback:true});
 assert.deepEqual(derived.scenario.overlays.map(x=>x.issueId),['A','B']);
 const incremental=generateRecommendations(graph,existing).recommendations.find(x=>x.kind==='fallback-ownership');
 assert.deepEqual(incremental?.issueIds,['B','C']);assert.equal(incremental?.riskReductionPercentagePoints,60);
});
test('determinism, no mutation and reordered inputs',()=>{
 const before=JSON.stringify(graph);const a=simulate(graph,base);
 assert.deepEqual(a,simulate({...graph,issues:[...graph.issues].reverse(),edges:[...graph.edges].reverse()},base));
 assert.equal(JSON.stringify(graph),before);
});
test('cycle terminates; timing unavailable',()=>{
 const g:Graph={...graph,edges:[...graph.edges,{from:'H',to:'A',kind:'blocks'}]};
 assert.equal(buildGraph(g).cyclic,true);
 const r=simulate(g,{...base,mode:'conditional-timing'});assert.equal(r.metrics.uniqueImpacted,8);assert.equal(r.timing.mode,'unavailable');
});
test('timing without durations unavailable',()=>assert.equal(simulate(graph,{...base,mode:'conditional-timing'}).timing.mode,'unavailable'));
test('parallel merge uses maximum: C shifts 3 days',()=>{
 const g:Graph={issues:graph.issues.slice(0,3).map((x,i)=>({...x,durationDays:[2,3,1][i]})),edges:[{from:'A',to:'C',kind:'blocks'},{from:'B',to:'C',kind:'blocks'}],warnings:[]};
 const r=simulate(g,{disruption:{kind:'issue-delay',issueId:'A',extraDays:4},mode:'conditional-timing',overlays:[]});
 assert.equal(r.timing.mode,'available');if(r.timing.mode==='available') assert.deepEqual(r.timing.shifts.find(i=>i.issueId==='C'),{issueId:'C',baselineFinish:4,scenarioFinish:7,shiftDays:3});
});
test('hierarchy and unknown endpoints cannot propagate',()=>{
 const g:Graph={...graph,edges:[...graph.edges,{from:'A',to:'X',kind:'hierarchy'},{from:'A',to:'private-123',kind:'blocks'}]};
 const r=simulate(g,base);assert.equal(r.metrics.uniqueImpacted,8);assert.ok(!JSON.stringify(r).includes('private-123'));
});
test('completed work excluded',()=>{
 const g={...graph,issues:graph.issues.map(i=>i.id==='C'?{...i,active:false}:i)};
 assert.equal(simulate(g,base).metrics.directCount,2);
});
test('reject invalid or unknown scenario inputs',()=>{
 assert.throws(()=>simulate(graph,{...base,disruption:{kind:'issue-delay',issueId:'missing',extraDays:2}}));
 assert.throws(()=>simulate(graph,{...base,disruption:{kind:'owner-unavailable',ownerRef:'alpha',durationDays:0}}));
 assert.throws(()=>simulate(graph,{...base,overlays:[{issueId:'A',alternativeOwnerRef:'nope',useAbstractFallback:false}]}));
});
test('reassignment cannot remove independent issue block',()=>{
 const r=simulate(graph,{disruption:{kind:'issue-blocked',issueId:'A',durationDays:5},mode:'reachability',overlays:[{issueId:'A',alternativeOwnerRef:null,useAbstractFallback:true}]});
 assert.equal(r.metrics.directCount,1);
});
test('linear owner-unavailable and issue-blocked scenarios propagate exact paths',()=>{
 const g:Graph={issues:['A','B','C'].map((id,i)=>({id,key:id,summary:id,active:true,ownerRef:i===0?'owner':null,durationDays:[2,1,3][i]})),edges:[{from:'A',to:'B',kind:'blocks'},{from:'B',to:'C',kind:'blocks'}],warnings:[]};
 const owner=simulate(g,{disruption:{kind:'owner-unavailable',ownerRef:'owner',durationDays:2},mode:'reachability',overlays:[]});
 assert.deepEqual(owner.impacts.map(i=>[i.issueId,i.classification,i.path]),[['A','direct',['A']],['B','downstream',['A','B']],['C','downstream',['A','B','C']]]);
 const blocked=simulate(g,{disruption:{kind:'issue-blocked',issueId:'B',durationDays:2},mode:'reachability',overlays:[]});
 assert.deepEqual(blocked.impacts.map(i=>i.issueId),['B','C']);
});
test('branching diamond counts the merge once with canonical trace',()=>{
 const g:Graph={issues:['A','B','C','D'].map(id=>({id,key:id,summary:id,active:true,ownerRef:id==='A'?'owner':null,durationDays:1})),edges:[{from:'A',to:'B',kind:'blocks'},{from:'A',to:'C',kind:'blocks'},{from:'B',to:'D',kind:'blocks'},{from:'C',to:'D',kind:'blocks'}],warnings:[]};
 const r=simulate(g,{disruption:{kind:'owner-unavailable',ownerRef:'owner',durationDays:2},mode:'reachability',overlays:[]});
 assert.equal(r.metrics.uniqueImpacted,4);assert.equal(r.metrics.downstreamCount,3);assert.deepEqual(r.impacts.find(i=>i.issueId==='D')?.path,['A','B','D']);
});
test('disconnected cycle keeps reachability and withholds schedule',()=>{
 const g:Graph={issues:['A','B','X','Y'].map(id=>({id,key:id,summary:id,active:true,ownerRef:id==='A'?'owner':null,durationDays:1})),edges:[{from:'A',to:'B',kind:'blocks'},{from:'X',to:'Y',kind:'blocks'},{from:'Y',to:'X',kind:'blocks'}],warnings:[]};
 const r=simulate(g,{disruption:{kind:'owner-unavailable',ownerRef:'owner',durationDays:2},mode:'conditional-timing',overlays:[]});
 assert.deepEqual(r.impacts.map(i=>i.issueId),['A','B']);assert.equal(r.timing.mode,'unavailable');
});
test('working calendar skips weekends and explicit holidays',()=>{
 const cal={startDate:'2026-12-18',workingWeek:[1,2,3,4,5],holidays:['2026-12-21']};
 assert.equal(addBusinessDays('2026-12-18',1,cal),'2026-12-22');
 assert.equal(addBusinessDays('2026-12-18',2,cal),'2026-12-23');
});
test('conditional schedule returns calendar dates and applies issue delay vs block release',()=>{
 const g:Graph={issues:[{id:'A',key:'A',summary:'A',active:true,ownerRef:'owner',durationDays:1},{id:'B',key:'B',summary:'B',active:true,ownerRef:null,durationDays:1}],edges:[{from:'A',to:'B',kind:'blocks'}],warnings:[]};
 const sc={disruption:{kind:'issue-delay',issueId:'A',extraDays:2},mode:'conditional-timing',overlays:[],calendar:{startDate:'2026-12-18',workingWeek:[1,2,3,4,5],holidays:[]}};
 const r=simulate(g,sc);assert.equal(r.timing.mode,'available');
 if(r.timing.mode==='available'){assert.equal(r.timing.shifts[0].scenarioFinish,3);assert.equal(r.timing.shifts[1].shiftDays,2);assert.equal(r.timing.shifts[1].scenarioFinishDate,'2026-12-24');}
});
test('issue-blocked and owner-unavailable schedules release affected tasks after business days',()=>{
 const g:Graph={issues:[{id:'A',key:'A',summary:'A',active:true,ownerRef:'owner',durationDays:1},{id:'B',key:'B',summary:'B',active:true,ownerRef:null,durationDays:1}],edges:[{from:'A',to:'B',kind:'blocks'}],warnings:[]};
 const calendar={startDate:'2026-12-18',workingWeek:[1,2,3,4,5],holidays:[]};
 for(const disruption of [{kind:'owner-unavailable',ownerRef:'owner',durationDays:2},{kind:'issue-blocked',issueId:'A',durationDays:2}] as const){
  const r=simulate(g,{disruption,mode:'conditional-timing',overlays:[],calendar});assert.equal(r.timing.mode,'available');
  if(r.timing.mode==='available')assert.equal(r.timing.shifts[0].scenarioFinishDate,'2026-12-23');
 }
});
test('preview reports sorted seeds and validates unassigned owner targets',()=>{
 const g:Graph={issues:[{id:'A',key:'A',summary:'A',active:true,ownerRef:'owner',durationDays:null},{id:'B',key:'B',summary:'B',active:true,ownerRef:'owner',durationDays:null},{id:'C',key:'C',summary:'C',active:true,ownerRef:null,durationDays:null}],edges:[],warnings:[]};
 const sc={disruption:{kind:'owner-unavailable',ownerRef:'owner',durationDays:2},mode:'conditional-timing',overlays:[]};
 const p=previewScenario(g,sc);assert.deepEqual(p.directSeeds,['A','B']);assert.equal(p.eligibleActiveCount,3);assert.ok(p.warnings.some(w=>w.includes('missing task duration')));
 assert.throws(()=>previewScenario(g,{...sc,disruption:{kind:'owner-unavailable',ownerRef:'nobody',durationDays:1}}));
});
test('calendar and malformed scenario parameters fail validation',()=>{
 const scenario={...base,disruption:{kind:'issue-delay',issueId:'A',extraDays:1},calendar:{startDate:'2026-02-30',workingWeek:[1,2,3,4,5],holidays:[]}};
 assert.throws(()=>simulate(graph,scenario));
});
test('simulation does not mutate its versioned snapshot graph',()=>{
 const snapshot={id:'snapshot-1',projectKey:'DEMO',createdAt:'fixed',schemaVersion:1,contentHash:'synthetic-hash',issueCount:graph.issues.length,edgeCount:graph.edges.length,complete:true,graph:structuredClone(graph)};
 const before=JSON.stringify(snapshot);simulate(snapshot.graph,{...base,calendar:{startDate:'2026-12-18',workingWeek:[1,2,3,4,5],holidays:[]}});assert.equal(JSON.stringify(snapshot),before);
});
test('CSV escapes quoted cell and formulas',()=>{
 const g={...graph,issues:graph.issues.map(i=>i.id==='A'?{...i,summary:'=1+"x"'}:i)};
 const csv=exportCsv(g,simulate(g,base),base);
 assert.ok(csv.includes("'=1+"));
 assert.match(csv,/Engine version/);assert.match(csv,/Owner unavailable: alpha for 5 working days/);assert.match(csv,/Scenario resilience/);
 const recovery=createRecoveryVariant(g,base,f.recovery.overlays);
 const recoveryScenario=structuredClone(recovery.scenario) as Scenario;
 assert.match(exportCsv(g,simulate(g,recoveryScenario),recoveryScenario),/abstract fallback/);
});
test('local bounded graph benchmark: 1,000 nodes / ~5,000 edges',()=>{
 const issues=Array.from({length:1000},(_,i)=>({id:String(i),key:'B-'+i,summary:'Benchmark',active:true,ownerRef:i===0?'seed':'other',durationDays:null}));
 const edges:Graph['edges']=[];
 for(let i=0;i<1000;i++)for(let j=1;j<=5&&i+j<1000;j++)edges.push({from:String(i),to:String(i+j),kind:'blocks'});
 const start=performance.now();
 const r=simulate({issues,edges,warnings:[]},{disruption:{kind:'owner-unavailable',ownerRef:'seed',durationDays:1},overlays:[],mode:'reachability'});
 const elapsed=performance.now()-start;
 assert.equal(r.metrics.uniqueImpacted,1000);assert.ok(elapsed<2000,`Engine took ${elapsed}ms`);
 console.log(`Local benchmark: ${edges.length} edges; ${elapsed.toFixed(1)} ms`);
});

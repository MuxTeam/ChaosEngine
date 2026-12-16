import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Graph, Scenario} from '../src/domain/types.ts';
import {simulate, compare} from '../src/engine/simulation.ts';
import {buildGraph} from '../src/engine/graph.ts';
import {exportCsv} from '../src/reporting/report.ts';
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
test('CSV escapes quoted cell and formulas',()=>{
 const g={...graph,issues:graph.issues.map(i=>i.id==='A'?{...i,summary:'=1+"x"'}:i)};
 assert.ok(exportCsv(g,simulate(g,base)).includes("'=1+"));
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

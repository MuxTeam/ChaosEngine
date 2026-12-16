import {readFileSync} from 'node:fs';
import type {Graph, Scenario} from '../src/domain/types.ts';
import {simulate,compare} from '../src/engine/simulation.ts';
const fixture=JSON.parse(readFileSync(new URL('../fixtures/golden-project.json',import.meta.url),'utf8'));
const graph:Graph={issues:fixture.issues.map((x:{id:string; active:boolean;ownerRef:string})=>({...x,key:'DEMO-'+x.id,summary:x.id,durationDays:null})),edges:fixture.edges,warnings:['Synthetic sample']};
const scenario:Scenario={disruption:fixture.scenario.disruption,mode:'reachability',overlays:[]};
const original=simulate(graph,scenario),recovery=simulate(graph,{...scenario,overlays:fixture.recovery.overlays});
console.log(JSON.stringify({synthetic:true,comparison:compare(original,recovery)},null,2));

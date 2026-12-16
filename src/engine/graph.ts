import type { Graph } from '../domain/types.ts';
import { DomainError } from '../domain/validation.ts';
export function buildGraph(graph: Graph) {
  const all=new Set<string>();
  for(const issue of graph.issues){
    if(all.has(issue.id))throw new DomainError('INVALID_INPUT','Duplicate work item ID');
    all.add(issue.id);
  }
  const nodes=graph.issues.filter(i=>i.active).map(i=>i.id).sort();
  const active=new Set(nodes), successors=new Map(nodes.map(id=>[id,new Set<string>()])), incoming=new Map(nodes.map(id=>[id,new Set<string>()]));
  let unknown=0;
  for(const e of graph.edges){
    if(e.kind!=='blocks')continue;
    if(!all.has(e.from)||!all.has(e.to)){unknown++;continue;}
    if(active.has(e.from)&&active.has(e.to)){successors.get(e.from)!.add(e.to);incoming.get(e.to)!.add(e.from);}
  }
  const adjacency=new Map([...successors].map(([id,s])=>[id,[...s].sort()]));
  const indegree=new Map([...incoming].map(([id,s])=>[id,s.size]));
  const queue=nodes.filter(id=>indegree.get(id)===0), topo:string[]=[];
  for(let i=0;i<queue.length;i++){
    const v=queue[i];topo.push(v);
    for(const next of adjacency.get(v)!){const count=indegree.get(next)!-1;indegree.set(next,count);if(count===0)queue.push(next);}
  }
  return {nodes,adjacency,incoming,topo,cyclic:topo.length!==nodes.length,unknown};
}

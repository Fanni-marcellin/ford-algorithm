import { DataSet } from 'vis-data/standalone/esm/vis-data';

/** Construit les DataSet comme l'application : ids numériques 1..n, chemins avec libellé texte. */
export function makeGraph(n, arcs, { withLambdaEdges = false } = {}) {
  const nodes = new DataSet(Array.from({ length: n }, (_, k) => ({ id: k + 1, label: 'x' + (k + 1) })));
  const edges = new DataSet(arcs.map(([from, to, v], k) => ({ id: 'e' + k, from, to, label: String(v), arrows: 'to' })));
  if (withLambdaEdges) nodes.forEach(nd => edges.add({ id: 'lambda_' + nd.id, from: nd.id, to: nd.id, label: 'λ' + nd.label + ' = 0' }));
  return { nodes, edges };
}

// Petit générateur pseudo-aléatoire reproductible.
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

export const COURSE_ARCS = [[1,2,10],[2,4,8],[2,3,15],[4,3,8],[4,5,6],[3,6,1],[6,5,5],[6,7,4],[5,9,1],[9,10,4],[9,8,3],[8,10,2],[7,8,1],[8,7,1],[7,11,8],[3,11,16],[11,12,6],[11,13,12],[10,12,7],[12,15,9],[13,14,3],[15,14,5],[14,16,3],[15,16,6]];

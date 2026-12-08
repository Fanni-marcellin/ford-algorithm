import { describe, it, expect } from 'vitest';
import { computeFord, computeOptimalPaths } from '../src/core/ford';
import { oracleFord, oracleOptimalPaths } from './oracle.original';
import { makeGraph, rng, COURSE_ARCS } from './helpers';

// Graphe aléatoire SANS circuit absorbant : en MIN, poids >= 0 ; en MAX, graphe orienté vers l'avant (i < j).
function randomGraph(rand, min) {
  const n = 3 + Math.floor(rand() * 8);
  const arcs = [];
  const m = n + Math.floor(rand() * n * 2);
  for (let k = 0; k < m; k++) {
    let a = 1 + Math.floor(rand() * n), b = 1 + Math.floor(rand() * n);
    if (a === b) continue;
    if (!min && a > b) [a, b] = [b, a];
    const v = min ? 1 + Math.floor(rand() * 12) : Math.floor(rand() * 25) - 4;
    arcs.push([a, b, v]);
  }
  return { n, arcs };
}

// L'ancien code peut dépasser la pile d'appels (circuit de valeur nulle, arrivée inaccessible) :
// le nouveau noyau doit alors échouer EXACTEMENT de la même façon.
const attempt = fn => { try { return { ok: fn() }; } catch (e) { return { err: e.constructor.name }; } };

describe('Noyau de l’algorithme = code d’origine (test différentiel)', () => {
  it.each([true, false])('300 graphes aléatoires, minMode=%s : λ, tableau et chemins identiques', min => {
    const rand = rng(min ? 7 : 11);
    let compared = 0;
    for (let t = 0; t < 300; t++) {
      const { n, arcs } = randomGraph(rand, min);
      const withL = t % 2 === 0; // moitié des cas avec les arcs « λ » présents, comme dans l'application
      const A = makeGraph(n, arcs, { withLambdaEdges: withL });
      const B = makeGraph(n, arcs, { withLambdaEdges: withL });
      const oldR = oracleFord(A.nodes, A.edges, min);
      const newR = computeFord(B.nodes, B.edges, min);
      expect(newR.steps).toEqual(oldR.steps);
      expect(newR.lambda).toEqual(oldR.lambda);
      const oldP = attempt(() => oracleOptimalPaths(A.nodes, A.edges, oldR.lambda, min));
      const newP = attempt(() => computeOptimalPaths(B.nodes, B.edges, newR.lambda, min)); // arrivée par défaut = nodes.length
      expect(newP).toEqual(oldP);
      compared++;
    }
    expect(compared).toBe(300);
  }, 60000);

  it('situations limites : le nouveau noyau échoue exactement comme l\u2019ancien code', () => {
    // circuit de valeur nulle sur des chemins « tendus » : récursion sans fin dans l'ancien code
    const arcs = [[1, 2, 1], [2, 3, 0], [3, 2, 0], [3, 4, 0]];
    const A = makeGraph(4, arcs), B = makeGraph(4, arcs);
    const o = oracleFord(A.nodes, A.edges, true), n = computeFord(B.nodes, B.edges, true);
    expect(n).toEqual(o);
    expect(attempt(() => computeOptimalPaths(B.nodes, B.edges, n.lambda, true))).toEqual(attempt(() => oracleOptimalPaths(A.nodes, A.edges, o.lambda, true)));
    expect(attempt(() => computeOptimalPaths(B.nodes, B.edges, n.lambda, true)).err).toBe('RangeError');
  });

  it('exemple du cours (MIN) : λ16 = 51 et chemin x1→x2→x4→x5→x9→x10→x12→x15→x16', () => {
    const { nodes, edges } = makeGraph(16, COURSE_ARCS);
    const { lambda } = computeFord(nodes, edges, true);
    expect(lambda[16]).toBe(51);
    expect(computeOptimalPaths(nodes, edges, lambda, true)).toEqual([[1, 2, 4, 5, 9, 10, 12, 15, 16]]);
    const vals = [0,10,25,18,24,26,29,28,25,29,37,36,49,50,45,51];
    vals.forEach((v, k) => expect(lambda[k + 1]).toBe(v));
  });

  it('exemple du cours (MAX, sans l’arc x8→x7 que le cours n’utilise pas) : λ16 = 65', () => {
    const { nodes, edges } = makeGraph(16, COURSE_ARCS.filter(a => !(a[0] === 8 && a[1] === 7)));
    const { lambda } = computeFord(nodes, edges, false);
    expect(lambda[16]).toBe(65);
    expect(computeOptimalPaths(nodes, edges, lambda, false)).toEqual([[1, 2, 4, 3, 11, 12, 15, 14, 16]]);
  });

  it('chemins optimaux multiples (ex æquo) : tous retrouvés, comme à l’origine', () => {
    const { nodes, edges } = makeGraph(4, [[1,2,1],[1,3,1],[2,4,1],[3,4,1]]);
    const { lambda } = computeFord(nodes, edges, true);
    expect(computeOptimalPaths(nodes, edges, lambda, true)).toEqual([[1, 2, 4], [1, 3, 4]]);
  });
});

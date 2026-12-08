import { describe, it, expect } from 'vitest';
import { detectAbsorbingCircuit, checkBeforeRun, checkAfterRun, checkBeforeOptimal } from '../src/core/diagnose';
import { makeGraph, rng, COURSE_ARCS } from './helpers';

// Réplique de la boucle d'origine, avec plafond, pour savoir si elle se terminerait.
function terminates(nodes, edges, min, cap = 400) {
  const INF = min ? Infinity : -Infinity, L = {};
  nodes.forEach(n => { L[n.id] = INF; }); L[nodes.get()[0].id] = 0;
  for (let p = 0; p < cap; p++) {
    let upd = false;
    edges.forEach(e => { if (e.id.startsWith('lambda_')) return; const v = parseInt(e.label);
      if (L[e.from] !== INF) { const d = L[e.to] - L[e.from]; if (min ? d > v : d < v) { L[e.to] = L[e.from] + v; upd = true; } } });
    if (!upd) return true;
  }
  return false;
}

describe('Détection de circuit absorbant', () => {
  it('cours MIN : circuit x7↔x8 de valeur +2 → pas absorbant, calcul autorisé', () => {
    const { nodes, edges } = makeGraph(16, COURSE_ARCS);
    expect(detectAbsorbingCircuit(nodes, edges, true)).toBeNull();
    expect(checkBeforeRun(nodes, edges, true).issue).toBeNull();
  });
  it('cours MAX : circuit x7↔x8 de valeur +2 → absorbant, signalé au lieu de figer la page', () => {
    const { nodes, edges } = makeGraph(16, COURSE_ARCS);
    expect(detectAbsorbingCircuit(nodes, edges, false).sort()).toEqual([7, 8]);
    const r = checkBeforeRun(nodes, edges, false);
    expect(r.issue.kind).toBe('config');
    expect(r.issue.title).toMatch(/absorbant/i);
  });
  it('circuits à 2, 3 et 4 arcs négatifs (MIN) et positifs (MAX)', () => {
    for (const k of [2, 3, 4]) {
      const arcs = [[1, 2, 1]]; for (let i = 2; i < 2 + k - 1; i++) arcs.push([i, i + 1, 1]); arcs.push([1 + k, 2, -(k + 3)]); arcs.push([1 + k, 2 + k, 1]);
      const g = makeGraph(2 + k, arcs);
      expect(detectAbsorbingCircuit(g.nodes, g.edges, true)).not.toBeNull();
      const h = makeGraph(2 + k, arcs.map(([a, b, v]) => [a, b, a === 1 + k && b === 2 ? k + 3 : v]));
      expect(detectAbsorbingCircuit(h.nodes, h.edges, false)).not.toBeNull();
    }
  });
  it('cohérence sur 600 graphes aléatoires : détecté ⇔ la boucle d’origine ne se terminerait jamais', () => {
    const rand = rng(99);
    for (let t = 0; t < 600; t++) {
      const min = t % 2 === 0, n = 3 + Math.floor(rand() * 6), arcs = [];
      for (let k = 0; k < n * 2; k++) { const a = 1 + Math.floor(rand() * n), b = 1 + Math.floor(rand() * n); arcs.push([a, b, Math.floor(rand() * 14) - 5]); }
      const g = makeGraph(n, arcs);
      expect(detectAbsorbingCircuit(g.nodes, g.edges, min) === null).toBe(terminates(g.nodes, g.edges, min));
    }
  });
});

describe('Erreurs et avertissements', () => {
  it('graphe vide → configuration', () => {
    const { nodes, edges } = makeGraph(0, []);
    expect(checkBeforeRun(nodes, edges, true).issue.kind).toBe('config');
  });
  it('valeur non numérique → erreur de saisie qui nomme le chemin', () => {
    const { nodes, edges } = makeGraph(3, [[1, 2, 'abc'], [2, 3, 4]]);
    const { issue } = checkBeforeRun(nodes, edges, true);
    expect(issue.kind).toBe('input');
    expect(issue.details[0]).toContain('x1 → x2');
  });
  it('valeur décimale → avertissement (la partie entière est utilisée, comme à l’origine)', () => {
    const { nodes, edges } = makeGraph(2, [[1, 2, '2.5']]);
    const r = checkBeforeRun(nodes, edges, true);
    expect(r.issue).toBeNull();
    expect(r.warnings[0]).toMatch(/2\.5.*2/);
  });
  it('arrivée inaccessible → « aucun chemin possible »', () => {
    const { nodes } = makeGraph(3, [[1, 2, 1]]);
    expect(checkAfterRun(nodes, { 1: 0, 2: 1, 3: Infinity }).kind).toBe('nopath');
    expect(checkAfterRun(nodes, { 1: 0, 2: 1, 3: 5 })).toBeNull();
  });
  it('chemin optimal demandé trop tôt, ou sur des résultats obsolètes → configuration', () => {
    const { nodes } = makeGraph(2, [[1, 2, 1]]);
    expect(checkBeforeOptimal(nodes, {}, { hasRun: false, stale: false }).kind).toBe('config');
    expect(checkBeforeOptimal(nodes, { 1: 0, 2: 1 }, { hasRun: true, stale: true }).title).toMatch(/obsol/i);
    expect(checkBeforeOptimal(nodes, { 1: 0, 2: 1 }, { hasRun: true, stale: false })).toBeNull();
  });
});

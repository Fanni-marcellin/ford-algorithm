import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, act } from '@testing-library/react';
import { buildTimeline, sceneIndexAt } from '../src/lib/timeline';
import SCENES from '../src/components/loading/scenes';
import { sortedNodes } from '../src/core/order';
import { computeFord, computeOptimalPaths } from '../src/core/ford';
import { cleanGraph, archiveGraph, pushStep, removeStep, MAX_STEPS, graphSignature } from '../src/lib/workspace';
import Typewriter from '../src/components/Typewriter';
import { makeGraph } from './helpers';
import { DataSet } from 'vis-data/standalone/esm/vis-data';

describe('Chronologie de l’écran de chargement', () => {
  it('9 scènes dont les poids totalisent 90', () => {
    expect(SCENES).toHaveLength(9);
    expect(SCENES.reduce((a, s) => a + s.weight, 0)).toBe(90);
  });
  it.each([90, 40, 30, 15])('durée %i s : les scènes remplissent exactement la durée, dans l’ordre, sans trou', sec => {
    const tl = buildTimeline(SCENES.map(s => s.weight), sec);
    expect(tl[0].start).toBe(0);
    expect(tl.at(-1).end).toBeCloseTo(sec * 1000, 5);
    tl.slice(1).forEach((s, i) => expect(s.start).toBeCloseTo(tl[i].end, 5));
    expect(sceneIndexAt(tl, 0)).toBe(0);
    expect(sceneIndexAt(tl, sec * 1000 + 5000)).toBe(SCENES.length - 1);
  });
  it('à 90 s, chaque scène dure son poids en secondes', () => {
    const tl = buildTimeline(SCENES.map(s => s.weight), 90);
    tl.forEach((s, i) => expect((s.end - s.start) / 1000).toBeCloseTo(SCENES[i].weight, 5));
  });
});

describe('Réutilisation des numéros libres et ordre des sommets', () => {
  it('un sommet 1 recréé en dernier reste le départ : même résultat que le graphe construit dans l’ordre', () => {
    const arcs = [[1, 2, 4], [1, 3, 2], [3, 2, 1], [2, 3, 7]];
    const ref = makeGraph(3, arcs);
    const refR = computeFord(ref.nodes, ref.edges, true);
    // même graphe, mais x1 a été supprimé puis recréé : il est maintenant le DERNIER de la liste
    const nodes = new DataSet([{ id: 2, label: 'x2' }, { id: 3, label: 'x3' }, { id: 1, label: 'x1' }]);
    const edges = new DataSet(arcs.map(([from, to, v], k) => ({ id: 'e' + k, from, to, label: String(v) })));
    const wrong = computeFord(nodes, edges, true);              // sans tri : le départ serait x2 !
    expect(wrong.lambda[1]).not.toBe(0);
    const right = computeFord(sortedNodes(nodes), edges, true); // avec tri : x1 est bien le départ
    expect(right.lambda).toEqual(refR.lambda);
    expect(right.steps).toEqual(refR.steps);
    expect(computeOptimalPaths(sortedNodes(nodes), edges, right.lambda, true)).toEqual(computeOptimalPaths(ref.nodes, ref.edges, refR.lambda, true));
  });
});

describe('Sauvegarde : nettoyage, corbeille, historique', () => {
  it('cleanGraph retire les chemins orphelins et les données invalides', () => {
    const g = cleanGraph({ nodes: [{ id: 1, label: 'a', x: 1, y: 2 }, { id: 'zz' }, { id: 2 }], edges: [{ id: 'e1', from: 1, to: 2, label: '3' }, { id: 'e2', from: 1, to: 9, label: '1' }, { id: 'lambda_1', from: 1, to: 1 }] });
    expect(g.nodes.map(n => n.id)).toEqual([1, 2]);
    expect(g.edges.map(e => e.id)).toEqual(['e1']);
    expect(cleanGraph(null)).toEqual({ nodes: [], edges: [] });
  });
  it('archiveGraph ignore un graphe vide ou déjà présent', () => {
    const g = { nodes: [{ id: 1, label: 'x1' }], edges: [] };
    expect(archiveGraph([], { nodes: [], edges: [] }, true)).toEqual([]);
    const once = archiveGraph([], g, true);
    expect(once).toHaveLength(1);
    expect(archiveGraph(once, g, true)).toHaveLength(1);
    expect(graphSignature(g)).toBe(graphSignature({ ...g }));
  });
  it('l’historique est plafonné et l’état actuel ne peut pas être retiré', () => {
    let h = { steps: [] };
    for (let i = 0; i < MAX_STEPS + 10; i++) h = pushStep(h, { kind: 'node-add', text: 's' + i, snapshot: { nodes: [], edges: [] } });
    expect(h.steps).toHaveLength(MAX_STEPS);
    const last = h.steps.at(-1).id;
    expect(removeStep(h, last).steps).toHaveLength(MAX_STEPS);
    expect(removeStep(h, h.steps[0].id).steps).toHaveLength(MAX_STEPS - 1);
  });
});

describe('Machine à écrire en boucle', () => {
  afterEach(() => vi.useRealTimers());
  const timing = { startDelayMs: 100, typeSpeedMs: 10, holdMs: 3000, eraseSpeedMs: 10, restartDelayMs: 500 };
  const shown = c => c.querySelector('p > span.absolute').textContent;

  it('écrit, attend 3 s texte complet, efface, puis recommence — indéfiniment', () => {
    vi.useFakeTimers();
    const { container } = render(<Typewriter text="abcde" timing={timing} />);
    expect(shown(container)).toBe('');
    act(() => { vi.advanceTimersByTime(100 + 5 * 10 + 5); });
    expect(shown(container)).toBe('abcde');             // texte complet
    act(() => { vi.advanceTimersByTime(2900); });
    expect(shown(container)).toBe('abcde');             // toujours affiché pendant la pause de 3 s
    act(() => { vi.advanceTimersByTime(200); });         // fin de la pause → effacement
    act(() => { vi.advanceTimersByTime(5 * 10 + 5); });
    expect(shown(container)).toBe('');
    act(() => { vi.advanceTimersByTime(500 + 5 * 10 + 5); });
    expect(shown(container)).toBe('abcde');             // 2e cycle
    act(() => { vi.advanceTimersByTime(3000 + 5 * 10 + 500 + 5 * 10 + 20); });
    expect(shown(container)).toBe('abcde');             // 3e cycle
  });
});

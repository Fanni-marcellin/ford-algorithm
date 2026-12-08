import { loadJSON, saveJSON } from './storage';

/** Sauvegarde automatique (graphe courant), historique des étapes et graphes enregistrés (« corbeille »). */
export const WS_KEY = 'ford-workspace-v1';
export const HIST_KEY = 'ford-history-v1';
export const LIB_KEY = 'ford-library-v1';
export const MAX_STEPS = 60;
export const MAX_LIBRARY = 20;

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
export const emptyGraph = () => ({ nodes: [], edges: [] });
const isLambda = id => String(id).startsWith('lambda_');

/** Nettoie un graphe venant du stockage : valeurs invalides ignorées, chemins orphelins retirés. */
export function cleanGraph(g) {
  if (!g || !Array.isArray(g.nodes) || !Array.isArray(g.edges)) return emptyGraph();
  const nodes = g.nodes
    .filter(n => n && Number.isInteger(Number(n.id)) && Number(n.id) > 0)
    .map(n => ({ id: Number(n.id), label: String(n.label ?? ''), ...(Number.isFinite(n.x) && Number.isFinite(n.y) ? { x: n.x, y: n.y } : {}) }));
  const ids = new Set(nodes.map(n => n.id));
  const edges = g.edges
    .filter(e => e && !isLambda(e.id) && ids.has(Number(e.from)) && ids.has(Number(e.to)))
    .map(e => ({ id: String(e.id ?? uid()), from: Number(e.from), to: Number(e.to), label: String(e.label ?? ''), arrows: 'to' }));
  return { nodes, edges };
}

export const graphSignature = g => JSON.stringify([
  g.nodes.map(n => [n.id, n.label]).sort((a, b) => a[0] - b[0]),
  g.edges.map(e => [e.from, e.to, e.label]).sort(),
]);

/* ───── graphe courant ───── */
export function loadWorkspace() {
  const raw = loadJSON(WS_KEY, null);
  if (!raw || typeof raw !== 'object') return null;
  const graph = cleanGraph(raw.graph);
  if (!graph.nodes.length) return null;
  return { graph, isMinimization: raw.isMinimization !== false, hasRun: Boolean(raw.hasRun), pathsShown: Boolean(raw.pathsShown) };
}
export const saveWorkspace = ws => saveJSON(WS_KEY, { ...ws, savedAt: Date.now() });
export const clearWorkspace = () => saveJSON(WS_KEY, null);

/* ───── historique des étapes (journal : on n'efface jamais le passé, on ajoute) ───── */
export function loadHistory() {
  const raw = loadJSON(HIST_KEY, null);
  const steps = Array.isArray(raw?.steps)
    ? raw.steps.filter(s => s && s.id && s.snapshot).map(s => ({ ...s, snapshot: cleanGraph(s.snapshot) }))
    : [];
  return { steps: steps.slice(-MAX_STEPS) };
}
export const saveHistory = h => saveJSON(HIST_KEY, h);
export function pushStep(h, { kind, text, snapshot }) {
  return { steps: [...h.steps, { id: uid(), ts: Date.now(), kind, text, snapshot }].slice(-MAX_STEPS) };
}
export const removeStep = (h, id) => ({ steps: h.steps.filter((s, i) => !(s.id === id && i < h.steps.length - 1)) });
export const keepOnlyCurrent = h => ({ steps: h.steps.slice(-1) });

/* ───── graphes enregistrés (corbeille) ───── */
export function loadLibrary() {
  const raw = loadJSON(LIB_KEY, []);
  return (Array.isArray(raw) ? raw : []).filter(i => i && i.id && i.graph).map(i => ({ ...i, graph: cleanGraph(i.graph) }))
    .filter(i => i.graph.nodes.length).slice(0, MAX_LIBRARY);
}
export const saveLibrary = items => saveJSON(LIB_KEY, items);
/** Ajoute un graphe en tête de liste (sans doublon exact). */
export function archiveGraph(items, graph, isMinimization) {
  if (!graph.nodes.length) return items;
  const sig = graphSignature(graph);
  if (items.some(i => graphSignature(i.graph) === sig)) return items;
  return [{ id: uid(), ts: Date.now(), graph, isMinimization }, ...items].slice(0, MAX_LIBRARY);
}

import { useEffect, useReducer, useRef, useState } from 'react';
import { Network } from 'vis-network/standalone/esm/vis-network';
import { DataSet } from 'vis-data/standalone/esm/vis-data';
import confetti from 'canvas-confetti';
import { CirclePlus, Spline, Pencil, Trash2, Palette, Scan, TrendingDown, TrendingUp, Trophy, X, Waypoints, History, FilePlus2 } from 'lucide-react';

import Button from './ui/Button';
import NodeModal from './modals/NodeModal';
import EdgeModal from './modals/EdgeModal';
import ErrorDialog from './modals/ErrorDialog';
import ConfirmModal from './modals/ConfirmModal';
import HistoryPanel from './HistoryPanel';
import ModeBadge from './ModeBadge';
import ResultsTable from './ResultsTable';
import OptimalPaths from './OptimalPaths';
import { computeFord, computeOptimalPaths } from '../core/ford';
import { sortedNodes } from '../core/order';
import { checkBeforeRun, checkAfterRun, checkBeforeOptimal, noOptimalIssue, technicalIssue, isLambdaEdge, maxNodeId } from '../core/diagnose';
import { toVisNodeOptions, nodeColor } from '../lib/nodeStyle';
import { fmt } from '../lib/format';
import {
  loadWorkspace, saveWorkspace, clearWorkspace, loadHistory, saveHistory, pushStep, removeStep, keepOnlyCurrent,
  loadLibrary, saveLibrary, archiveGraph, emptyGraph,
} from '../lib/workspace';
import { CONFETTI } from '../config';
import { useToast } from '../hooks/useToast';
import { useTheme } from '../hooks/useTheme';
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion';

const edgeFont = dark => ({ color: dark ? '#e2e8f0' : '#343434', strokeColor: dark ? '#0f172a' : '#ffffff' });
const TRANSPARENT = 'rgba(255,255,255,0)';
const coarsePointer = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;

/**
 * Composant principal : graphe interactif + calculs.
 * Les états React (nodes, edges, network, lambda, isMinimization, steps, optimalPaths) et
 * la logique de calcul (src/core/ford.js) sont ceux de l'application d'origine.
 */
export default function FordAlgorithm({ nodeStyle, onOpenStyle, onGraphReady }) {
  const toast = useToast();
  const { resolved } = useTheme();
  const reducedMotion = usePrefersReducedMotion();

  // Travail précédent (sauvegarde automatique) : restauré après un rafraîchissement de la page.
  const [initial] = useState(() => loadWorkspace());
  const [nodes] = useState(() => new DataSet(initial ? initial.graph.nodes : []));
  const [edges] = useState(() => new DataSet(initial ? initial.graph.edges : []));
  const [network, setNetwork] = useState(null);
  const [lambda, setLambda] = useState({});
  const [isMinimization, setIsMinimization] = useState(initial ? initial.isMinimization : true);
  const [steps, setSteps] = useState([]);
  const [optimalPaths, setOptimalPaths] = useState([]);

  const [stale, setStale] = useState(false);              // le graphe a changé depuis le dernier calcul
  const [addingEdge, setAddingEdge] = useState(false);
  const [sel, setSel] = useState({ nodes: 0, edges: 0 });
  const [issue, setIssue] = useState(null);
  const [issueOpen, setIssueOpen] = useState(false);
  const [nodeModal, setNodeModal] = useState({ open: false, key: 0, mode: 'add', id: null, initial: '' });
  const [edgeModal, setEdgeModal] = useState({ open: false, key: 0, mode: 'add', id: null, from: '', to: '', initial: '' });
  const [panel, setPanel] = useState({ open: false, tab: 'steps' });
  const [confirmNew, setConfirmNew] = useState(false);
  const [history, setHistory] = useState(() => {
    const h = loadHistory();
    if (h.steps.length) return h;
    const g = initial ? initial.graph : emptyGraph();
    const first = pushStep(h, { kind: 'start', text: g.nodes.length ? 'Graphe de départ' : 'Début : graphe vide', snapshot: g });
    saveHistory(first);
    return first;
  });
  const [library, setLibrary] = useState(loadLibrary);
  const [, bump] = useReducer(x => x + 1, 0);

  const containerRef = useRef(null);
  const confettiRef = useRef(null);
  const confettiFire = useRef(null);
  const confettiTimers = useRef([]);
  const netRef = useRef(null);
  const pendingEdge = useRef(null);
  const pathNodeIds = useRef(new Set());
  const hasHighlight = useRef(false);
  const hovering = useRef(false);
  const saveTimer = useRef(null);
  const restored = useRef(false);
  const historyRef = useRef(history);
  const libraryRef = useRef(library);

  // Valeurs courantes lisibles depuis les gestionnaires vis-network (créés une seule fois).
  const hasRun = Object.keys(lambda).length > 0;
  const live = useRef({});
  live.current = { nodeStyle, resolved, lambda, isMinimization, optimalPaths, hasRun, stale, reducedMotion, addingEdge };

  const label = id => nodes.get(id)?.label ?? `x${id}`;
  const showIssue = i => { setIssue(i); setIssueOpen(true); };
  const markStale = () => { if (live.current.hasRun) setStale(true); };
  const real = ids => ids.filter(id => !String(id).startsWith('lambda_'));
  const ordered = () => sortedNodes(nodes); // l'algorithme reçoit toujours les sommets dans l'ordre des numéros
  const syncSelection = () => {
    const n = netRef.current;
    if (n) setSel({ nodes: n.getSelectedNodes().length, edges: real(n.getSelectedEdges()).length });
  };
  const setCursor = c => { if (containerRef.current) containerRef.current.style.cursor = c; };

  /* ───────── Sauvegarde automatique, historique, graphes enregistrés ───────── */

  const snapshotGraph = () => {
    const pos = netRef.current?.getPositions?.() ?? {};
    return {
      nodes: nodes.get().map(n => {
        const x = pos[n.id]?.x ?? n.x, y = pos[n.id]?.y ?? n.y;
        return { id: n.id, label: n.label ?? '', ...(Number.isFinite(x) && Number.isFinite(y) ? { x, y } : {}) };
      }),
      edges: edges.get().filter(e => !isLambdaEdge(e)).map(e => ({ id: e.id, from: e.from, to: e.to, label: String(e.label ?? ''), arrows: 'to' })),
    };
  };
  const persistNow = () => {
    const L = live.current, g = snapshotGraph();
    if (!g.nodes.length) { clearWorkspace(); return; }
    saveWorkspace({ graph: g, isMinimization: L.isMinimization, hasRun: L.hasRun, pathsShown: L.optimalPaths.length > 0 });
  };
  const schedulePersist = () => { window.clearTimeout(saveTimer.current); saveTimer.current = window.setTimeout(persistNow, 350); };

  const commitHistory = next => { historyRef.current = next; setHistory(next); saveHistory(next); };
  const record = (kind, text) => commitHistory(pushStep(historyRef.current, { kind, text, snapshot: snapshotGraph() }));
  const commitLibrary = items => { libraryRef.current = items; setLibrary(items); saveLibrary(items); };

  /** Remplace tout le graphe par un instantané (les résultats de calcul sont effacés : ils seraient périmés). */
  const applySnapshot = snap => {
    stopAddEdge();
    netRef.current?.unselectAll();
    edges.clear();
    nodes.clear();
    nodes.add(snap.nodes.map(n => ({ ...n })));
    edges.add(snap.edges.map(e => ({ ...e })));
    setLambda({}); setSteps([]); setOptimalPaths([]); setStale(false);
    hasHighlight.current = false; pathNodeIds.current = new Set();
    syncSelection(); bump();
    window.setTimeout(() => netRef.current?.fit?.({ animation: false }), 0);
  };

  /* ───────── Affichage : étiquettes λ et surlignage (comme à l'origine) ───────── */

  const updateLambdaLabels = (newLambda, minMode) => {
    if (!netRef.current) { console.warn('Network not fully initialized'); return; }
    const edgesToRemove = edges.get().filter(edge => edge.id.startsWith('lambda_'));
    edges.remove(edgesToRemove);
    nodes.forEach(node => {
      const lambdaValue = newLambda[node.id];
      // minMode est passé explicitement : l'ancien code lisait un état React encore périmé (« Infinity » affiché).
      const displayValue = (lambdaValue === (minMode ? Infinity : -Infinity)) ? (minMode ? '∞' : '-∞') : lambdaValue;
      edges.add({
        id: 'lambda_' + node.id,
        from: node.id,
        to: node.id,
        label: 'λ' + node.label + ' = ' + displayValue,
        physics: false,
        arrows: { to: { enabled: false } },
        color: { color: TRANSPARENT, highlight: TRANSPARENT, hover: TRANSPARENT }, // boucle invisible (fond clair ou sombre)
        font: { size: 14, color: '#FF0000', face: 'arial' },
        smooth: { enabled: false },
        length: 1,
      });
    });
  };

  const applyNodeColors = () => {
    nodes.update(nodes.get().map(node => ({ id: node.id, color: nodeColor(live.current.nodeStyle, pathNodeIds.current.has(node.id)) })));
  };

  const highlightOptimalPaths = paths => {
    hasHighlight.current = true;
    pathNodeIds.current = new Set(paths.flat());
    applyNodeColors();
    edges.update(edges.get().filter(edge => !edge.id.startsWith('lambda_')).map(edge => ({ ...edge, color: { color: '#848484' } })));
    paths.forEach(path => {
      for (let i = 0; i < path.length - 1; i++) {
        const edgeId = edges.get().find(edge => edge.from == path[i] && edge.to == path[i + 1])?.id;
        if (edgeId) edges.update({ id: edgeId, color: { color: 'red' } });
      }
    });
  };

  /** Le mode change (ou on recalcule) : le chemin optimal affiché n'est plus valable, il disparaît aussitôt. */
  const clearOptimal = () => {
    setOptimalPaths([]);
    if (!hasHighlight.current) return;
    pathNodeIds.current = new Set();
    applyNodeColors();
    edges.update(edges.get().filter(edge => !edge.id.startsWith('lambda_')).map(edge => ({ id: edge.id, color: { color: '#848484' } })));
  };

  /** Confettis : tirés dans un canvas placé À L'INTÉRIEUR du panneau du graphe (réglages : src/config.js → CONFETTI). */
  const fireConfetti = () => {
    const fire = confettiFire.current, cv = confettiRef.current;
    if (!fire || !cv) return;
    const C = CONFETTI;
    const count = Math.max(40, Math.round(C.particlesPerShot * (0.5 + 0.5 * Math.min(1, cv.clientWidth / 700))));
    const ticks = Math.max(30, Math.round((C.durationMs - (C.bursts - 1) * C.burstIntervalMs) / 16.7));
    const shots = [{ x: 0.12, angle: 62 }, { x: 0.5, angle: 90 }, { x: 0.88, angle: 118 }];
    for (let b = 0; b < C.bursts; b++) {
      confettiTimers.current.push(window.setTimeout(() => shots.forEach(s => fire({
        particleCount: count, angle: s.angle, spread: C.spread, startVelocity: C.startVelocity, gravity: C.gravity,
        ticks, origin: { x: s.x, y: 0.95 }, disableForReducedMotion: true,
      })), b * C.burstIntervalMs));
    }
  };

  /* ───────── Calculs (protégés par des garde-fous, voir core/diagnose.js) ───────── */

  const runAlgorithm = (minMode, { silent = false, quiet = false } = {}) => {
    const N = ordered();
    const check = checkBeforeRun(N, edges, minMode);
    if (check.issue) { if (!quiet) showIssue(check.issue); return null; }
    if (!quiet && check.warnings.length) toast.warning(check.warnings.length === 1 ? check.warnings[0] : `${check.warnings[0]} (+ ${check.warnings.length - 1} autre${check.warnings.length > 2 ? 's' : ''})`);
    try {
      setIsMinimization(minMode);
      const { lambda: newLambda, steps: newSteps } = computeFord(N, edges, minMode);
      setSteps(newSteps);
      setLambda(newLambda);
      updateLambdaLabels(newLambda, minMode);
      setStale(false);
      clearOptimal();
      const none = checkAfterRun(N, newLambda);
      if (none) { if (!quiet) showIssue(none); }
      else if (!silent && !quiet) toast.success(`${minMode ? 'Minimisation' : 'Maximisation'} terminée : λ${label(maxNodeId(nodes))} = ${fmt(newLambda[maxNodeId(nodes)])}.`);
      schedulePersist();
      return newLambda;
    } catch (err) {
      console.error(err);
      if (!quiet) showIssue(technicalIssue(err));
      return null;
    }
  };

  const computePaths = (lam, minMode, { celebrate, quiet = false }) => {
    try {
      const paths = computeOptimalPaths(ordered(), edges, lam, minMode, maxNodeId(nodes));
      setOptimalPaths(paths);
      highlightOptimalPaths(paths);
      schedulePersist();
      if (paths.length === 0) { if (!quiet) showIssue(noOptimalIssue()); return paths; }
      if (celebrate) {
        fireConfetti();
        toast.success(paths.length === 1 ? 'Chemin optimal trouvé.' : `${paths.length} chemins optimaux trouvés.`);
      }
      return paths;
    } catch (err) {
      console.error(err);
      if (!quiet) showIssue(technicalIssue(err));
      return null;
    }
  };

  const findOptimalPath = () => {
    const pre = checkBeforeOptimal(ordered(), lambda, { hasRun, stale });
    if (pre) { showIssue(pre); return; }
    computePaths(lambda, isMinimization, { celebrate: true });
  };

  /* ───────── Édition du graphe ───────── */

  const stopAddEdge = () => { netRef.current?.disableEditMode(); setAddingEdge(false); setCursor('default'); };

  /** Plus petit numéro libre : un sommet supprimé (x2) est réutilisé avant de passer à x8. */
  const nextFreeId = () => {
    const used = new Set(nodes.getIds().map(Number));
    let i = 1;
    while (used.has(i)) i++;
    return i;
  };

  const openAddNode = () => {
    stopAddEdge();
    const id = nextFreeId();
    setNodeModal(m => ({ open: true, key: m.key + 1, mode: 'add', id, initial: 'x' + id }));
  };
  const openEditNode = id => setNodeModal(m => ({ open: true, key: m.key + 1, mode: 'edit', id, initial: String(nodes.get(id)?.label ?? '') }));
  const openEditEdge = id => {
    const e = edges.get(id);
    if (!e) return;
    setEdgeModal(m => ({ open: true, key: m.key + 1, mode: 'edit', id, from: label(e.from), to: label(e.to), initial: String(e.label ?? '') }));
  };

  // vis-network empile les nouveaux sommets presque au même endroit : on les range sur une grille, dans la zone visible.
  const findFreeSpot = () => {
    const n = netRef.current, box = containerRef.current;
    if (!n?.getPositions || !n.getViewPosition || !box) return null;
    const S = 110, scale = n.getScale?.() || 1, c = n.getViewPosition();
    const cols = Math.min(6, Math.max(2, Math.floor((box.clientWidth / scale - 80) / S)));
    const taken = Object.values(n.getPositions());
    const x0 = c.x - ((cols - 1) * S) / 2, y0 = c.y - S;
    for (let k = 0; k < 200; k++) {
      const x = Math.round(x0 + (k % cols) * S), y = Math.round(y0 + Math.floor(k / cols) * S);
      if (taken.every(p => Math.hypot(p.x - x, p.y - y) > S * 0.7)) return { x, y };
    }
    return null;
  };
  const revealIfHidden = id => {
    const n = netRef.current, box = containerRef.current;
    if (!n?.canvasToDOM || !n.getPositions || !box) return;
    const pos = n.getPositions([id])[id];
    if (!pos) return;
    const d = n.canvasToDOM(pos);
    if (d.x < 30 || d.y < 30 || d.x > box.clientWidth - 30 || d.y > box.clientHeight - 30) n.fit({ animation: live.current.reducedMotion ? false : { duration: 350 } });
  };

  const submitNode = value => {
    if (nodeModal.mode === 'add') {
      nodes.add({ id: nodeModal.id, label: value, ...(findFreeSpot() ?? {}) });
      revealIfHidden(nodeModal.id);
      markStale();
      record('node-add', `Sommet « ${value || 'sans nom'} » ajouté (n° ${nodeModal.id})`);
      toast.success(`Sommet « ${value || 'sans nom'} » ajouté.`);
    } else {
      const old = nodes.get(nodeModal.id)?.label ?? '';
      nodes.update({ id: nodeModal.id, label: value });
      if (live.current.hasRun) updateLambdaLabels(live.current.lambda, live.current.isMinimization);
      record('node-edit', `Sommet « ${old} » renommé en « ${value} »`);
      bump();
      toast.success('Sommet renommé.');
    }
    schedulePersist();
    setNodeModal(m => ({ ...m, open: false }));
  };

  const submitEdge = value => {
    if (edgeModal.mode === 'add') {
      const p = pendingEdge.current;
      pendingEdge.current = null;
      if (p) {
        p.data.label = value;
        p.data.arrows = 'to';
        p.callback(p.data);   // vis-network ajoute le chemin puis quitte le mode « ajout »
        markStale();
        record('edge-add', `Chemin ${label(p.data.from)} → ${label(p.data.to)} ajouté (valeur ${value})`);
        toast.success('Chemin ajouté.');
      }
      setAddingEdge(false);
      setCursor('default');
    } else {
      const e = edges.get(edgeModal.id);
      edges.update({ id: edgeModal.id, label: value, arrows: 'to' });
      record('edge-edit', `Chemin ${label(e?.from)} → ${label(e?.to)} : valeur ${e?.label ?? ''} → ${value}`);
      toast.success('Chemin modifié.');
      const L = live.current;
      if (L.hasRun) {
        // Ce que `reapplyAlgorithm` devait faire à l'origine (il ne s'exécutait jamais : état périmé).
        const fresh = runAlgorithm(L.isMinimization, { silent: true });
        if (fresh) {
          toast.info('Calcul mis à jour avec la nouvelle valeur.');
          if (L.optimalPaths.length) computePaths(fresh, L.isMinimization, { celebrate: false });
        } else setStale(true);
      }
    }
    schedulePersist();
    setEdgeModal(m => ({ ...m, open: false }));
  };

  const cancelEdgeModal = () => {
    if (edgeModal.mode === 'add') { pendingEdge.current = null; stopAddEdge(); }
    setEdgeModal(m => ({ ...m, open: false }));
  };

  const startAddEdge = () => {
    if (!network) return;
    if (nodes.length < 2) { toast.info('Ajoutez au moins deux sommets avant de créer un chemin.'); return; }
    network.addEdgeMode();
    setAddingEdge(true);
    setCursor('crosshair');
    toast.info(coarsePointer() ? 'Posez le doigt sur un sommet, glissez jusqu’à un autre, puis relâchez.' : 'Glissez d’un sommet vers un autre pour les relier.');
  };

  const editSelection = () => {
    const n = netRef.current;
    if (!n) return;
    const sn = n.getSelectedNodes(), se = real(n.getSelectedEdges());
    if (sn.length + se.length !== 1) { toast.info('Sélectionnez un seul sommet ou un seul chemin à modifier.'); return; }
    if (sn.length) openEditNode(sn[0]); else openEditEdge(se[0]);
  };

  const removeSelected = () => {
    const n = netRef.current;
    if (!n) return;
    const selectedNodes = n.getSelectedNodes();
    const selectedEdges = real(n.getSelectedEdges());
    if (!selectedNodes.length && !selectedEdges.length) { toast.info('Sélectionnez d’abord un sommet ou un chemin à supprimer.'); return; }
    // Les chemins rattachés à un sommet supprimé sont supprimés avec lui (sinon ils faussaient le calcul).
    const names = selectedNodes.map(label);
    const connected = selectedNodes.flatMap(id => n.getConnectedEdges(id));
    const toRemove = [...new Set([...selectedEdges, ...connected])];
    edges.remove(toRemove);
    nodes.remove(selectedNodes);
    n.unselectAll();
    syncSelection();
    markStale();
    bump();
    const ne = real(toRemove).length;
    record('remove', `Suppression : ${names.length ? `sommet${names.length > 1 ? 's' : ''} ${names.map(x => `« ${x} »`).join(', ')}${ne ? ' et ' : ''}` : ''}${ne ? `${ne} chemin${ne > 1 ? 's' : ''}` : ''}`);
    schedulePersist();
    toast.success(`${selectedNodes.length} sommet${selectedNodes.length > 1 ? 's' : ''} et ${ne} chemin${ne > 1 ? 's' : ''} supprimé${ne > 1 || selectedNodes.length > 1 ? 's' : ''}.`);
  };

  /* ───────── Nouveau graphe, restauration ───────── */

  const newGraph = () => {
    setConfirmNew(false);
    const g = snapshotGraph();
    if (!g.nodes.length) { toast.info('Le graphe est déjà vide.'); return; }
    commitLibrary(archiveGraph(libraryRef.current, g, live.current.isMinimization));
    applySnapshot(emptyGraph());
    record('new', 'Nouveau graphe (l’ancien est conservé dans « Graphes enregistrés »)');
    schedulePersist();
    toast.success('Nouveau graphe créé. L’ancien est conservé dans « Graphes enregistrés ».');
  };

  const restoreStep = step => {
    applySnapshot(step.snapshot);
    record('restore', `Retour à l’étape : ${step.text}`);
    schedulePersist();
    setPanel(p => ({ ...p, open: false }));
    toast.success('Graphe restauré à cette étape. Relancez le calcul si besoin.');
  };

  const restoreGraph = item => {
    const current = snapshotGraph();
    let items = libraryRef.current.filter(i => i.id !== item.id);
    items = archiveGraph(items, current, live.current.isMinimization);
    commitLibrary(items);
    applySnapshot(item.graph);
    setIsMinimization(item.isMinimization !== false);
    record('restore', 'Graphe enregistré restauré');
    schedulePersist();
    setPanel(p => ({ ...p, open: false }));
    toast.success('Graphe restauré. Le graphe précédent est conservé dans « Graphes enregistrés ».');
  };

  /* ───────── Cycle de vie vis-network ───────── */

  useEffect(() => {
    const L = live.current;
    const options = {
      manipulation: {
        enabled: false, // la barre d'outils anglaise de vis est remplacée par les boutons de l'application
        addEdge(data, callback) {
          pendingEdge.current = { data, callback };
          setEdgeModal(m => ({ open: true, key: m.key + 1, mode: 'add', id: null, from: label(data.from), to: label(data.to), initial: '' }));
        },
      },
      physics: { enabled: false },
      nodes: toVisNodeOptions(L.nodeStyle),
      edges: { arrows: 'to', smooth: { type: 'continuous' }, font: edgeFont(L.resolved === 'dark') },
      interaction: { multiselect: true, hover: true },
      layout: { improvedLayout: true, hierarchical: { enabled: false } },
    };
    const net = new Network(containerRef.current, { nodes, edges }, options);
    netRef.current = net;
    setNetwork(net);
    net.once('afterDrawing', () => onGraphReady?.());
    ['select', 'deselectNode', 'deselectEdge'].forEach(ev => net.on(ev, syncSelection));
    net.on('doubleClick', params => {
      if (params.nodes.length > 0) openEditNode(params.nodes[0]);
      else if (params.edges.length > 0) { const id = real(params.edges)[0]; if (id !== undefined) openEditEdge(id); }
    });
    // Curseurs : main sur les éléments cliquables / déplaçables, « saisi » pendant le déplacement.
    net.on('hoverNode', () => { hovering.current = true; setCursor('pointer'); });
    net.on('hoverEdge', p => { if (!String(p.edge).startsWith('lambda_')) { hovering.current = true; setCursor('pointer'); } });
    const leave = () => { hovering.current = false; setCursor(live.current.addingEdge ? 'crosshair' : 'default'); };
    net.on('blurNode', leave);
    net.on('blurEdge', leave);
    net.on('dragStart', () => setCursor('grabbing'));
    net.on('dragEnd', () => { setCursor(hovering.current ? 'pointer' : live.current.addingEdge ? 'crosshair' : 'default'); schedulePersist(); });
    const flush = () => persistNow();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
      window.clearTimeout(saveTimer.current);
      net.destroy();
      netRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Canvas des confettis (au-dessus du graphe, dans le panneau).
  useEffect(() => {
    const cv = confettiRef.current;
    if (!cv) return undefined;
    try { confettiFire.current = confetti.create(cv, { resize: true, useWorker: false }); } catch { confettiFire.current = null; }
    return () => {
      confettiTimers.current.forEach(window.clearTimeout);
      confettiTimers.current = [];
      try { confettiFire.current?.reset?.(); } catch { /* ignoré */ }
      confettiFire.current = null;
    };
  }, []);

  // Après un rafraîchissement : on prévient l'utilisateur et on recalcule en silence ce qui était affiché.
  useEffect(() => {
    if (!network || restored.current) return;
    restored.current = true;
    if (!initial) return;
    const n = initial.graph.nodes.length, m = initial.graph.edges.length;
    toast.info(`Votre travail a été restauré : ${n} sommet${n > 1 ? 's' : ''}, ${m} chemin${m > 1 ? 's' : ''}.`);
    if (initial.hasRun) {
      const lam = runAlgorithm(initial.isMinimization, { silent: true, quiet: true });
      if (lam && initial.pathsShown) computePaths(lam, initial.isMinimization, { celebrate: false, quiet: true });
    }
  }, [network]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    netRef.current?.setOptions({ nodes: toVisNodeOptions(nodeStyle) });
    if (hasHighlight.current) applyNodeColors();
  }, [nodeStyle]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { netRef.current?.setOptions({ edges: { font: edgeFont(resolved === 'dark') } }); }, [resolved]);

  useEffect(() => {
    if (!addingEdge) return undefined;
    const onKey = e => { if (e.key === 'Escape' && !edgeModal.open) stopAddEdge(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [addingEdge, edgeModal.open]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ───────── Rendu ───────── */

  const endId = nodes.length ? maxNodeId(nodes) : undefined;
  const oneSelected = sel.nodes + sel.edges === 1;
  const anySelected = sel.nodes + sel.edges > 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(24rem,1fr)] lg:items-start">
      <section className="card min-w-0 p-3 sm:p-4" aria-labelledby="graph-title">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="graph-title" className="flex items-center gap-2 text-base font-semibold sm:text-lg"><Waypoints className="h-5 w-5 text-indigo-500" aria-hidden />Construire le graphe</h2>
          <ModeBadge isMinimization={isMinimization} />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Button variant="primary" icon={CirclePlus} onClick={openAddNode} title="Ajouter un nouveau sommet au graphe">Ajouter un sommet</Button>
            <Button icon={Spline} active={addingEdge} onClick={addingEdge ? stopAddEdge : startAddEdge} aria-pressed={addingEdge} title="Relier deux sommets : glissez de l’un vers l’autre">Ajouter un chemin</Button>
            <Button icon={Pencil} disabled={!oneSelected} onClick={editSelection} title={oneSelected ? 'Modifier la sélection' : 'Sélectionnez un sommet ou un chemin'}>Modifier</Button>
            <Button variant="danger" icon={Trash2} disabled={!anySelected} onClick={removeSelected} aria-label="Supprimer la sélection" title={anySelected ? 'Supprimer la sélection' : 'Sélectionnez au moins un élément'}>Supprimer</Button>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:flex">
            <Button variant="ghost" icon={Palette} onClick={onOpenStyle} aria-label="Style des sommets" title="Couleurs, forme et taille des sommets"><span className="sm:hidden">Style</span><span className="hidden sm:inline">Style</span></Button>
            <Button variant="ghost" icon={History} onClick={() => setPanel({ open: true, tab: 'steps' })} aria-label="Historique" title="Étapes appliquées et graphes enregistrés">Historique<span className="rounded-full bg-slate-200 px-1.5 text-xs dark:bg-slate-600">{history.steps.length}</span></Button>
            <Button variant="ghost" icon={FilePlus2} onClick={() => setConfirmNew(true)} aria-label="Nouveau graphe" title="Repartir d’un graphe vide (l’ancien est conservé)"><span className="sm:hidden">Nouveau</span><span className="hidden sm:inline">Nouveau graphe</span></Button>
          </div>
        </div>

        <div className="relative mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60">
          <div ref={containerRef} className="w-full" style={{ height: 'clamp(20rem, 56vh, 40rem)' }} role="application" aria-label="Zone de dessin du graphe" />
          {nodes.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
              <Waypoints className="h-10 w-10 text-slate-300 dark:text-slate-600" aria-hidden />
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Votre graphe est vide. Cliquez sur « Ajouter un sommet » pour commencer.</p>
            </div>
          )}
          {addingEdge && (
            <div className="absolute inset-x-2 top-2 flex items-center justify-between gap-2 rounded-xl bg-indigo-600 px-3 py-2 text-sm text-white shadow-lg animate-pop" role="status">
              <span>{coarsePointer() ? 'Glissez le doigt d’un sommet vers un autre.' : 'Glissez d’un sommet vers un autre.'}</span>
              <button type="button" onClick={stopAddEdge} className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-white/15 px-2.5 font-semibold hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white"><X className="h-4 w-4" aria-hidden />Terminer</button>
            </div>
          )}
          <button type="button" onClick={() => netRef.current?.fit({ animation: reducedMotion ? false : { duration: 400, easingFunction: 'easeInOutQuad' } })}
            aria-label="Ajuster la vue au graphe" title="Ajuster la vue"
            className="absolute bottom-2 right-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white/90 text-slate-600 shadow-sm backdrop-blur hover:bg-white focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200">
            <Scan className="h-5 w-5" aria-hidden />
          </button>
          {/* Confettis : dans le panneau, par-dessus le graphe, sans intercepter la souris ni le doigt */}
          <canvas ref={confettiRef} aria-hidden data-testid="confetti-canvas" className="pointer-events-none absolute inset-0 z-20 h-full w-full" />
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Touchez un sommet pour le sélectionner, glissez-le pour le déplacer, double-touchez pour le renommer. Sur téléphone, touchez en dehors du graphe pour faire défiler la page.
        </p>
      </section>

      <div className="min-w-0 space-y-4">
        <section className="card p-3 sm:p-4" aria-labelledby="calc-title">
          <h2 id="calc-title" className="mb-3 text-base font-semibold sm:text-lg">Calculer</h2>
          <div className="grid grid-cols-2 gap-2">
            <Button icon={TrendingDown} active={hasRun && isMinimization} onClick={() => runAlgorithm(true)} title="Calculer le chemin de valeur minimale (valeurs λ)">Minimisation</Button>
            <Button icon={TrendingUp} active={hasRun && !isMinimization} onClick={() => runAlgorithm(false)} title="Calculer le chemin de valeur maximale (valeurs λ)">Maximisation</Button>
            <Button variant="primary" icon={Trophy} onClick={findOptimalPath} className="col-span-2" title="Remonter les valeurs λ pour afficher le ou les chemins optimaux">Trouver le chemin optimal</Button>
          </div>
          {stale && (
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200" role="status">
              Le graphe a changé depuis le dernier calcul : relancez la minimisation ou la maximisation.
            </p>
          )}
        </section>

        <OptimalPaths paths={optimalPaths} nodes={nodes} endValue={endId !== undefined ? lambda[endId] : undefined} isMinimization={isMinimization} stale={stale} />
        <ResultsTable steps={steps} stale={stale} nodes={nodes} />
      </div>

      <NodeModal key={`n${nodeModal.key}`} open={nodeModal.open} mode={nodeModal.mode} number={nodeModal.id} initial={nodeModal.initial} onSubmit={submitNode} onClose={() => setNodeModal(m => ({ ...m, open: false }))} />
      <EdgeModal key={`e${edgeModal.key}`} open={edgeModal.open} mode={edgeModal.mode} from={edgeModal.from} to={edgeModal.to} initial={edgeModal.initial} onSubmit={submitEdge} onClose={cancelEdgeModal} />
      <ErrorDialog issue={issue} open={issueOpen} onClose={() => setIssueOpen(false)} />
      <ConfirmModal open={confirmNew} title="Créer un nouveau graphe ?" confirmLabel="Nouveau graphe" onConfirm={newGraph} onClose={() => setConfirmNew(false)}
        message="Le graphe actuel sera conservé dans « Graphes enregistrés » : vous pourrez le restaurer à tout moment. Le plan de travail redevient vide." />
      <HistoryPanel open={panel.open} tab={panel.tab} onTab={t => setPanel(p => ({ ...p, tab: t }))} steps={history.steps} library={library}
        onRestoreStep={restoreStep} onRemoveStep={id => commitHistory(removeStep(historyRef.current, id))} onClearSteps={() => commitHistory(keepOnlyCurrent(historyRef.current))}
        onRestoreGraph={restoreGraph} onDeleteGraph={id => commitLibrary(libraryRef.current.filter(i => i.id !== id))} onClose={() => setPanel(p => ({ ...p, open: false }))} />
    </div>
  );
}

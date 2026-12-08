/**
 * Garde-fous AUTOUR de l'algorithme (jamais dedans).
 * Ils examinent le graphe avant/après le calcul et produisent des messages clairs.
 * Aucun de ces contrôles ne modifie les formules ni le résultat de l'algorithme.
 *
 * Catégories (champ `kind`) : input | config | nopath | nooptimal | technical
 */
export const isLambdaEdge = e => String(e.id).startsWith('lambda_');
export const realEdges = edges => edges.get().filter(e => !isLambdaEdge(e));
export const maxNodeId = nodes => Math.max(...nodes.getIds().map(Number));
const lab = (nodes, id) => nodes.get(id)?.label ?? `x${id}`;
const show = l => (l === undefined || l === null || String(l).trim() === '' ? '(vide)' : String(l));

/**
 * Détecte un circuit absorbant (négatif en minimisation, positif en maximisation) atteignable
 * depuis le départ. Dans ce cas la boucle `while` de l'algorithme ne se terminerait jamais.
 * Travaille sur des copies : l'algorithme d'origine n'est pas touché.
 * Retourne la liste des sommets du circuit (ids) ou null.
 */
export function detectAbsorbingCircuit(nodes, edges, minMode) {
  const INF = minMode ? Infinity : -Infinity;
  const lam = {};
  const pred = {};
  nodes.forEach(n => { lam[n.id] = INF; });
  lam[nodes.get()[0].id] = 0;
  const list = realEdges(edges);
  const n = nodes.length;
  let lastJ = null;
  for (let pass = 1; pass <= n; pass++) {
    let changed = false;
    for (const e of list) {
      const i = e.from, j = e.to, v = parseInt(e.label);
      if (lam[i] === INF || lam[i] === undefined) continue;
      const d = lam[j] - lam[i];
      if (minMode ? d > v : d < v) { lam[j] = lam[i] + v; pred[j] = i; changed = true; lastJ = j; }
    }
    if (!changed) return null;
  }
  let k = lastJ;
  for (let s = 0; s < n; s++) k = pred[k];
  const cycle = [k];
  for (let c = pred[k]; c !== k && cycle.length <= n; c = pred[c]) cycle.push(c);
  return cycle.reverse();
}

function circuitValue(nodes, edges, cycle, minMode) {
  const list = realEdges(edges);
  let sum = 0;
  for (let t = 0; t < cycle.length; t++) {
    const a = cycle[t], b = cycle[(t + 1) % cycle.length];
    const ws = list.filter(e => e.from === a && e.to === b).map(e => parseInt(e.label)).filter(Number.isFinite);
    if (!ws.length) return null;
    sum += minMode ? Math.min(...ws) : Math.max(...ws);
  }
  return sum;
}

/** Contrôles avant « Minimisation » / « Maximisation ». Retourne { issue, warnings }. */
export function checkBeforeRun(nodes, edges, minMode) {
  const warnings = [];
  if (nodes.length === 0) {
    return { warnings, issue: { kind: 'config', title: 'Aucun sommet dans le graphe',
      message: "Le graphe est vide : il n'y a rien à calculer.",
      hint: "Ajoutez au moins deux sommets (le départ x1 et l'arrivée xn), puis reliez-les par des chemins." } };
  }
  if (!nodes.get(1)) {
    return { warnings, issue: { kind: 'config', title: 'Sommet de départ introuvable',
      message: "Le sommet de départ doit porter l'identifiant 1 (x1), mais il n'existe plus dans le graphe.",
      hint: 'Recréez le graphe en commençant par le sommet de départ.' } };
  }
  const list = realEdges(edges);
  const bad = list.filter(e => Number.isNaN(parseInt(e.label)));
  if (bad.length) {
    return { warnings, issue: { kind: 'input', title: 'Sujet incorrect ou données invalides',
      message: bad.length === 1 ? "La valeur d'un chemin n'est pas un nombre : le calcul est impossible."
        : `Les valeurs de ${bad.length} chemins ne sont pas des nombres : le calcul est impossible.`,
      details: bad.map(e => `${lab(nodes, e.from)} → ${lab(nodes, e.to)} : valeur « ${show(e.label)} »`),
      hint: 'Double-cliquez sur le chemin concerné (ou sélectionnez-le puis « Modifier ») et saisissez un nombre entier.' } };
  }
  list.forEach(e => {
    const parsed = parseInt(e.label);
    if (String(parsed) !== String(e.label).trim()) {
      warnings.push(`${lab(nodes, e.from)} → ${lab(nodes, e.to)} : « ${e.label} » est lue comme ${parsed} (seule la partie entière est utilisée).`);
    }
  });
  const cycle = detectAbsorbingCircuit(nodes, edges, minMode);
  if (cycle) {
    const names = cycle.map(id => lab(nodes, id));
    const sum = circuitValue(nodes, edges, cycle, minMode);
    return { warnings, issue: { kind: 'config', title: 'Circuit absorbant détecté',
      message: `Le calcul ne peut pas se terminer : en tournant dans le circuit ${[...names, names[0]].join(' → ')}, `
        + `la valeur ne cesse de ${minMode ? 'diminuer' : 'augmenter'}${sum !== null ? ` (valeur du circuit : ${sum})` : ''}. `
        + `En ${minMode ? 'minimisation' : 'maximisation'}, il n'existe donc pas de ${minMode ? 'minimum' : 'maximum'} défini.`,
      details: names,
      hint: `Modifiez la valeur d'un chemin du circuit ou supprimez-en un, ou essayez l'autre mode (${minMode ? 'maximisation' : 'minimisation'}).` } };
  }
  if (list.length === 0) warnings.push("Aucun chemin n'est tracé : seul le sommet de départ reçoit une valeur (λ = 0).");
  return { warnings, issue: null };
}

/** Après le calcul : l'arrivée est-elle atteignable ? */
export function checkAfterRun(nodes, lambda) {
  const end = maxNodeId(nodes);
  if (lambda[end] === Infinity || lambda[end] === -Infinity) {
    return { kind: 'nopath', title: 'Aucun chemin possible',
      message: `Le sommet d'arrivée ${lab(nodes, end)} ne peut pas être atteint depuis le sommet de départ ${lab(nodes, 1)}. Il n'existe donc pas de chemin optimal.`,
      hint: 'Vérifiez le sens des flèches et que des chemins relient bien le départ à l\'arrivée.' };
  }
  return null;
}

/** Avant « Trouver le chemin optimal ». */
export function checkBeforeOptimal(nodes, lambda, { hasRun, stale }) {
  if (nodes.length === 0 || !hasRun) {
    return { kind: 'config', title: "Exécutez d'abord un calcul",
      message: 'Le chemin optimal se déduit des valeurs λ : il faut lancer la minimisation ou la maximisation avant de le chercher.',
      hint: 'Cliquez sur « Minimisation » ou « Maximisation », puis sur « Trouver le chemin optimal ».' };
  }
  if (stale) {
    return { kind: 'config', title: 'Résultats obsolètes',
      message: 'Le graphe a changé depuis le dernier calcul : les valeurs λ affichées ne correspondent plus au graphe.',
      hint: 'Relancez la minimisation ou la maximisation, puis cherchez le chemin optimal.' };
  }
  if (!nodes.get(1)) {
    return { kind: 'config', title: 'Sommet de départ introuvable',
      message: "Le sommet de départ (identifiant 1) n'existe plus dans le graphe.", hint: 'Recréez le graphe en commençant par le sommet de départ.' };
  }
  return checkAfterRun(nodes, lambda);
}

export const noOptimalIssue = () => ({ kind: 'nooptimal', title: 'Aucun résultat optimal',
  message: "Les valeurs λ ont été calculées, mais aucun chemin ne remonte de l'arrivée jusqu'au départ.",
  hint: "Vérifiez que le sommet d'arrivée est bien le dernier sommet créé et que le graphe est cohérent." });

export const technicalIssue = err => ({ kind: 'technical', title: 'Une erreur est survenue',
  message: err instanceof RangeError
    ? "La recherche du chemin optimal n'a pas pu aboutir. Le graphe contient peut-être un circuit de valeur nulle."
    : "Le traitement n'a pas pu aller à son terme. Vos données ne sont pas perdues.",
  hint: "Réessayez ; si le problème persiste, simplifiez le graphe ou rechargez la page.",
  details: err && err.message ? [String(err.message)] : undefined });

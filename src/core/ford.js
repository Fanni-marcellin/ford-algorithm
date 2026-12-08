/**
 * ALGORITHME DE FORD — logique métier.
 *
 * Ce fichier reprend À L'IDENTIQUE les instructions de l'ancien composant
 * `FordAlgorithm.js` (fonctions `startFord` et `findOptimalPath`) :
 * mêmes formules, mêmes structures (DataSet vis-data), même ordre de parcours.
 *
 * Seules différences, purement mécaniques :
 *  - les appels aux setters React (`setLambda`, `setSteps`, …) sont retirés :
 *    les fonctions retournent maintenant leurs résultats ;
 *  - `computeOptimalPaths` accepte un sommet d'arrivée optionnel
 *    (par défaut : `nodes.length`, comme à l'origine).
 *
 * Le test `tests/ford.differential.test.js` compare ces fonctions au code
 * d'origine sur des centaines de graphes.
 */

/** Équivalent de l'ancien `startFord` (hors mises à jour d'état et d'affichage). */
export function computeFord(nodes, edges, minMode) {
  let newLambda = {};
  nodes.forEach(node => {
    newLambda[node.id] = minMode ? Infinity : -Infinity;
  });
  newLambda[nodes.get()[0].id] = 0;

  let newSteps = [];
  let updated = true;
  while (updated) {
    updated = false;
    edges.forEach(edge => {
      if (edge.id.startsWith('lambda_')) return;
      let i = edge.from;
      let j = edge.to;
      let v = parseInt(edge.label);

      if (newLambda[i] !== (minMode ? Infinity : -Infinity)) {
        let lambdaDiff = newLambda[j] - newLambda[i];
        let condition = minMode ? lambdaDiff > v : lambdaDiff < v;
        let newLambdaJ = null;

        if (condition) {
          newLambda[j] = newLambda[i] + v;
          newLambdaJ = newLambda[j];
          updated = true;
        }

        newSteps.push({ i, j, lambdaDiff, v, newLambda: newLambdaJ });
      }
    });
  }

  return { lambda: newLambda, steps: newSteps };
}

/** Équivalent de l'ancien `findOptimalPath` (hors mises à jour d'état et d'affichage). */
export function computeOptimalPaths(nodes, edges, lambda, isMinimization, endNodeOverride) {
  let endNode = nodes.length;
  let startNode = 1;
  if (endNodeOverride !== undefined) endNode = endNodeOverride; // ← seule ligne ajoutée (voir README)

  function backtrack(node, currentPath) {
    if (node == startNode) {
      return [currentPath];
    }

    let optimalPaths = [];
    edges.forEach(edge => {
      if (edge.to == node) {
        let from = edge.from;
        let value = lambda[from] + parseInt(edge.label);

        if ((isMinimization && value <= lambda[node]) || (!isMinimization && value >= lambda[node])) {
          let newPaths = backtrack(from, [from, ...currentPath]);
          optimalPaths.push(...newPaths);
        }
      }
    });

    return optimalPaths;
  }

  let newOptimalPaths = backtrack(endNode, [endNode]);

  return newOptimalPaths;
}

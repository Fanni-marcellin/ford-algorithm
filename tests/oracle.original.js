/**
 * ORACLE : copie figée, sans aucune modification, de la logique du code
 * d'origine (FordAlgorithm.js, archive Ford-min-max). Sert uniquement aux tests.
 */
export function oracleFord(nodes, edges, minMode) {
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

export function oracleOptimalPaths(nodes, edges, lambda, isMinimization) {
  let endNode = nodes.length;
  let startNode = 1;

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

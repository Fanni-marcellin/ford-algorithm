import { DataSet } from 'vis-data/standalone/esm/vis-data';

/**
 * Copie des sommets triée par identifiant.
 * L'algorithme (inchangé) prend comme départ « le premier sommet de la liste » : en lui donnant
 * les sommets dans l'ordre des numéros, x1 reste toujours le départ, même si un sommet supprimé
 * a été recréé plus tard (réutilisation des numéros libres).
 */
export function sortedNodes(nodes) {
  return new DataSet(nodes.get({ order: (a, b) => a.id - b.id }));
}

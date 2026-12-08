/** Répartit une durée totale entre des scènes, proportionnellement à leur poids. */
export function buildTimeline(weights, totalSeconds) {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  let t = 0;
  return weights.map(w => {
    const d = (w / sum) * totalSeconds * 1000;
    const slot = { start: t, end: t + d };
    t += d;
    return slot;
  });
}

/** Indice de la scène à afficher à l'instant `elapsedMs`. */
export function sceneIndexAt(timeline, elapsedMs) {
  const i = timeline.findIndex(s => elapsedMs < s.end);
  return i === -1 ? timeline.length - 1 : i;
}

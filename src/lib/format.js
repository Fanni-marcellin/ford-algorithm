/** Affichage d'une valeur λ (affichage uniquement : la valeur calculée n'est pas modifiée). */
export function fmt(v) {
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '-∞';
  if (typeof v === 'number' && Number.isNaN(v)) return '—';
  return v;
}

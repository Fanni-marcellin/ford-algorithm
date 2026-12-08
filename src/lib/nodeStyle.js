import { loadJSON } from './storage';

export const STYLE_KEY = 'ford-node-style';

// Valeurs par défaut = apparence d'origine de vis-network (aucun changement visuel tant que rien n'est modifié).
export const DEFAULT_NODE_STYLE = {
  shape: 'ellipse',      // ellipse | circle | box
  background: '#97C2FC',
  borderColor: '#2B7CE9',
  textColor: '#343434',
  borderWidth: 1,
  size: 14,              // taille du texte (px) ; les marges suivent
  radius: 6,             // rayon des coins (forme « box »)
  shadow: false,
  dashed: false,
};

export const SHAPES = [
  { value: 'ellipse', label: 'Ellipse' },
  { value: 'circle', label: 'Cercle' },
  { value: 'box', label: 'Rectangle' },
];

const clamp = (n, a, b, d) => (Number.isFinite(Number(n)) ? Math.min(b, Math.max(a, Number(n))) : d);
const color = (c, d) => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : d);

/** Nettoie un style (venant du stockage ou d'un formulaire) : une valeur invalide retombe sur le défaut. */
export function sanitizeStyle(s = {}) {
  const d = DEFAULT_NODE_STYLE;
  return {
    shape: SHAPES.some(x => x.value === s.shape) ? s.shape : d.shape,
    background: color(s.background, d.background),
    borderColor: color(s.borderColor, d.borderColor),
    textColor: color(s.textColor, d.textColor),
    borderWidth: clamp(s.borderWidth, 0, 8, d.borderWidth),
    size: clamp(s.size, 10, 36, d.size),
    radius: clamp(s.radius, 0, 30, d.radius),
    shadow: Boolean(s.shadow),
    dashed: Boolean(s.dashed),
  };
}

export const loadNodeStyle = () => sanitizeStyle(loadJSON(STYLE_KEY, {}));

const SELECT_BORDER = '#4f46e5';

/** Traduit le style en options vis-network. */
export function toVisNodeOptions(s) {
  return {
    shape: s.shape,
    borderWidth: s.borderWidth,
    borderWidthSelected: s.borderWidth + 2,
    margin: Math.max(4, Math.round(s.size * 0.36)),
    shadow: s.shadow,
    font: { size: s.size, color: s.textColor, face: 'Inter, Arial, sans-serif' },
    color: {
      background: s.background,
      border: s.borderColor,
      highlight: { background: s.background, border: SELECT_BORDER },
      hover: { background: s.background, border: SELECT_BORDER },
    },
    shapeProperties: { borderRadius: s.radius, borderDashes: s.dashed ? [5, 5] : false },
  };
}

/** Couleur d'un sommet dans le graphe (sommets du chemin optimal en jaune, comme à l'origine). */
export const nodeColor = (s, onPath) => ({
  background: onPath ? 'yellow' : s.background,
  border: s.borderColor,
  highlight: { background: onPath ? 'yellow' : s.background, border: SELECT_BORDER },
});

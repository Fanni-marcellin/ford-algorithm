/**
 * Petit graphe d'illustration (valeurs cohérentes avec l'algorithme : minimisation, chemin x1→x3→x2→x4→x5 = 8).
 * `stage` : 0 vide · 1 sommets · 2 chemins + valeurs · 3 valeurs λ · 4 chemin optimal.
 * Le même composant reste affiché d'une scène à l'autre : les éléments apparaissent en douceur.
 */
const NODES = { 1: [36, 100], 2: [152, 40], 3: [152, 160], 4: [268, 100], 5: [364, 100] };
const EDGES = [[1, 2, 4], [1, 3, 2], [3, 2, 1], [2, 4, 3], [3, 4, 6], [4, 5, 2]];
const LAMBDA = { 1: 0, 2: 3, 3: 2, 4: 6, 5: 8 };
const PATH = [1, 3, 2, 4, 5];
const R = 17;
const onPath = (a, b) => PATH.some((n, i) => n === a && PATH[i + 1] === b);

function shorten([x1, y1], [x2, y2], r) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy);
  return [x1 + (dx * r) / d, y1 + (dy * r) / d, x2 - (dx * r) / d, y2 - (dy * r) / d];
}

export default function MiniGraph({ stage }) {
  return (
    <svg viewBox="0 0 400 200" className="h-full w-full" role="img" aria-label="Illustration d’un graphe pondéré">
      <defs>
        {[['g', '#94a3b8'], ['r', '#ef4444']].map(([id, c]) => (
          <marker key={id} id={`mg-${id}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill={c} /></marker>
        ))}
      </defs>
      {EDGES.map(([a, b, w], i) => {
        const [x1, y1, x2, y2] = shorten(NODES[a], NODES[b], R + 2);
        const hot = stage >= 4 && onPath(a, b);
        const delay = stage >= 2 ? i * 130 : 0;
        return (
          <g key={i} style={{ opacity: stage >= 2 ? 1 : 0, transition: `opacity .4s ease ${delay}ms` }}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={hot ? 3.5 : 2} strokeLinecap="round" markerEnd={`url(#mg-${hot ? 'r' : 'g'})`}
              pathLength="1" strokeDasharray="1" strokeDashoffset={stage >= 2 ? 0 : 1}
              className={hot ? 'stroke-red-500' : 'stroke-slate-400 dark:stroke-slate-500'}
              style={{ transition: `stroke-dashoffset .7s ease-out ${delay}ms, stroke .5s, stroke-width .5s` }} />
            <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 7} textAnchor="middle" className="fill-slate-600 text-[12px] font-bold dark:fill-slate-300">{w}</text>
          </g>
        );
      })}
      {Object.entries(NODES).map(([n, [x, y]]) => {
        const hot = stage >= 4 && PATH.includes(Number(n));
        const below = Number(n) === 3;
        return (
          <g key={n}>
            <g className="origin-center [transform-box:fill-box]" style={{ transform: stage >= 1 ? 'scale(1)' : 'scale(0)', transition: `transform .55s cubic-bezier(.3,1.6,.5,1) ${Number(n) * 110}ms` }}>
              <circle cx={x} cy={y} r={R} strokeWidth="2" className={`transition-colors duration-500 ${hot ? 'fill-yellow-300 stroke-yellow-600' : 'fill-sky-300 stroke-sky-600 dark:fill-sky-400'}`} />
              <text x={x} y={y + 4} textAnchor="middle" className="fill-slate-900 text-[12px] font-semibold">x{n}</text>
            </g>
            <text x={x} y={below ? y + 40 : y - 26} textAnchor="middle" className="fill-red-500 text-[12px] font-bold"
              style={{ opacity: stage >= 3 ? 1 : 0, transform: stage >= 3 ? 'none' : 'translateY(6px)', transition: `opacity .5s ease ${Number(n) * 140}ms, transform .5s ease ${Number(n) * 140}ms` }}>
              λx{n} = {LAMBDA[n]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

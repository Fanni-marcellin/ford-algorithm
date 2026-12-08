import { CirclePlus, Spline, TrendingDown, TrendingUp, Trophy, Table2, Palette, History, Rocket, Waypoints, Sun, Moon, Check } from 'lucide-react';
import MiniGraph from './MiniGraph';

/**
 * LES 9 SCÈNES DE LA PRÉSENTATION (chargement).
 * - weight : poids de la scène. Durée réelle = weight / somme des poids × LOADING.durationSeconds (src/config.js).
 *   Les poids ci-dessous totalisent 90 : à 90 s, 1 point = 1 seconde.
 * - visualKey : deux scènes consécutives de même visualKey gardent le même dessin (il se transforme en douceur).
 * Pour ajouter / retirer une scène : ajoutez / supprimez un objet dans SCENES, rien d'autre à modifier.
 */

const MinMaxIcon = ({ className }) => (
  <span className={`relative inline-block ${className}`}>
    <TrendingDown className="absolute inset-0 h-full w-full animate-swap-a" aria-hidden />
    <TrendingUp className="absolute inset-0 h-full w-full animate-swap-b" aria-hidden />
  </span>
);

const LogoVisual = () => (
  <div className="grid h-full place-items-center">
    <div className="relative">
      <span className="absolute -inset-5 animate-orbit rounded-full border-2 border-dashed border-indigo-400/50" />
      <span className="absolute -inset-10 animate-orbit rounded-full border border-cyan-400/40 [animation-direction:reverse]" />
      <svg viewBox="0 0 120 120" className="h-36 w-36 animate-float sm:h-44 sm:w-44" aria-hidden>
        <defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6366f1" /><stop offset="1" stopColor="#06b6d4" /></linearGradient></defs>
        <rect width="120" height="120" rx="28" fill="url(#lg1)" />
        <path d="M30 78 L60 38 L90 78" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
        {[[30, 78], [60, 38], [90, 78]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="10" fill="#fff" />)}
      </svg>
    </div>
  </div>
);

const TableVisual = () => {
  const rows = [['1', '2', '∞', '4', '4'], ['1', '3', '∞', '2', '2'], ['3', '2', '2', '1', '3'], ['2', '4', '∞', '3', '6']];
  return (
    <div className="mx-auto flex h-full w-full max-w-sm items-center">
      <div className="w-full overflow-hidden rounded-xl border border-slate-200 bg-white text-center font-mono text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900 sm:text-sm">
        <div className="grid grid-cols-5 bg-slate-100 py-2 font-sans font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{['i', 'j', 'λj − λi', 'v(xi, xj)', 'λj'].map(h => <span key={h}>{h}</span>)}</div>
        {rows.map((r, i) => (
          <div key={i} className="grid animate-row-in grid-cols-5 border-t border-slate-100 bg-indigo-50/70 py-2 dark:border-slate-800 dark:bg-indigo-500/10" style={{ animationDelay: `${300 + i * 450}ms` }}>
            {r.map((c, k) => <span key={k} className={k === 4 ? 'font-bold text-indigo-600 dark:text-indigo-300' : ''}>{c}</span>)}
          </div>
        ))}
      </div>
    </div>
  );
};

const StyleVisual = () => (
  <div className="flex h-full items-center justify-center gap-8">
    <div className="relative h-24 w-24">
      <Sun className="absolute inset-0 m-auto h-20 w-20 animate-swap-a text-amber-500" aria-hidden />
      <Moon className="absolute inset-0 m-auto h-20 w-20 animate-swap-b text-indigo-400" aria-hidden />
    </div>
    <div className="grid grid-cols-2 gap-3">
      {['#97C2FC', '#a7f3d0', '#fbcfe8', '#fde68a'].map((c, i) => (
        <span key={c} className="h-11 w-11 animate-float rounded-full border-2 border-white/80 shadow-md" style={{ background: c, animationDelay: `${i * 250}ms`, borderRadius: i % 2 ? '0.75rem' : '9999px' }} />
      ))}
    </div>
  </div>
);

const SavedVisual = () => (
  <div className="relative mx-auto h-full w-72 max-w-full">
    {['Sommet « x1 » ajouté', 'Chemin x1 → x2 (valeur 4)', 'Graphe enregistré'].map((t, i) => (
      <div key={t} className="absolute inset-x-0 flex animate-row-in items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium shadow-md dark:border-slate-700 dark:bg-slate-800" style={{ top: 14 + i * 58, animationDelay: `${300 + i * 500}ms` }}>
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">{i === 2 ? <Check className="h-4 w-4" aria-hidden /> : <History className="h-4 w-4" aria-hidden />}</span>{t}
      </div>
    ))}
  </div>
);

const ReadyVisual = () => (
  <div className="grid h-full place-items-center">
    <div className="relative grid h-32 w-32 animate-float place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 shadow-2xl shadow-indigo-500/40">
      <span className="absolute inset-0 animate-ping-slow rounded-full bg-indigo-400" />
      <Rocket className="relative h-14 w-14 text-white" aria-hidden />
    </div>
  </div>
);

const graph = stage => ({ visualKey: 'graph', Visual: () => <MiniGraph stage={stage} /> });

export const SCENES = [
  { id: 'welcome', weight: 8, Icon: Waypoints, title: 'Bienvenue dans FORD', text: 'L’algorithme de Ford, pas à pas : trouvez le chemin de valeur minimale ou maximale dans un graphe.', visualKey: 'logo', Visual: LogoVisual },
  { id: 'nodes', weight: 12, Icon: CirclePlus, title: '1. Construisez votre graphe', text: 'Ajoutez des sommets : x1 est le départ, le dernier sommet est l’arrivée.', ...graph(1) },
  { id: 'edges', weight: 12, Icon: Spline, title: '2. Reliez les sommets', text: 'Glissez d’un sommet vers un autre, au doigt ou à la souris, puis saisissez la valeur du chemin.', ...graph(2) },
  { id: 'lambda', weight: 12, Icon: MinMaxIcon, title: '3. Minimisation ou maximisation', text: 'FORD calcule la valeur λ de chaque sommet et détaille chaque étape du calcul.', ...graph(3) },
  { id: 'optimal', weight: 12, Icon: Trophy, title: '4. Le chemin optimal', text: 'Le ou les chemins optimaux s’illuminent sur le graphe, avec une petite célébration.', ...graph(4) },
  { id: 'table', weight: 8, Icon: Table2, title: 'Tout le détail des calculs', text: 'Chaque ligne du tableau montre comment λ évolue : rien n’est caché.', visualKey: 'table', Visual: TableVisual },
  { id: 'style', weight: 8, Icon: Palette, title: 'Personnalisez votre espace', text: 'Thèmes clair, sombre ou système, formes et couleurs des sommets.', visualKey: 'style', Visual: StyleVisual },
  { id: 'saved', weight: 10, Icon: History, title: 'Votre travail est sauvegardé', text: 'Votre graphe est conservé automatiquement. Revenez en arrière grâce à l’historique des étapes.', visualKey: 'saved', Visual: SavedVisual },
  { id: 'ready', weight: 8, Icon: Rocket, title: 'Tout est prêt !', text: 'Votre espace de travail se charge. Bon calcul !', visualKey: 'ready', Visual: ReadyVisual },
];
export default SCENES;

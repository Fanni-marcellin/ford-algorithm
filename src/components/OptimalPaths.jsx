import { ChevronRight, Trophy } from 'lucide-react';
import { fmt } from '../lib/format';

/** Liste des chemins optimaux (même contenu qu'avant, présenté plus lisiblement). */
export default function OptimalPaths({ paths, nodes, endValue, isMinimization, stale }) {
  const label = id => nodes.get(id)?.label ?? `x${id}`; // un sommet supprimé ne fait plus planter l'affichage
  return (
    <section className={`card p-4 sm:p-5 ${stale ? 'opacity-60' : ''}`} aria-labelledby="paths-title" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="paths-title" className="flex items-center gap-2 text-base font-semibold sm:text-lg"><Trophy className="h-5 w-5 text-amber-500" aria-hidden />Chemin{paths.length > 1 ? 's' : ''} optimal{paths.length > 1 ? 'aux' : ''}</h2>
        {paths.length > 0 && endValue !== undefined && (
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            Valeur {isMinimization ? 'minimale' : 'maximale'} : {fmt(endValue)}
          </span>
        )}
      </div>
      {paths.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Aucun chemin optimal affiché. Après un calcul, cliquez sur « Trouver le chemin optimal ».</p>
      ) : (
        <ol className="mt-3 space-y-2">
          {paths.map((path, idx) => (
            <li key={idx} className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-500/25 dark:bg-emerald-500/10">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Chemin optimal {idx + 1}</p>
              <p className="flex flex-wrap items-center gap-y-1 font-mono text-sm text-emerald-900 dark:text-emerald-100">
                {path.map((id, k) => (
                  <span key={k} className="inline-flex items-center">
                    <span className="rounded-md bg-white/70 px-1.5 py-0.5 font-semibold dark:bg-slate-900/50">{label(id)}</span>
                    {k < path.length - 1 && <ChevronRight className="mx-0.5 h-4 w-4 text-emerald-500" aria-label="puis" />}
                  </span>
                ))}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

import { Table2 } from 'lucide-react';
import { fmt } from '../lib/format';

const th = 'bg-slate-100 px-2.5 py-2.5 text-[13px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300';

/** Tableau des étapes de calcul : mêmes colonnes et mêmes valeurs qu'avant, avec son propre défilement. */
export default function ResultsTable({ steps, stale, nodes }) {
  const title = id => `Sommet « ${nodes?.get(id)?.label ?? id} »`;
  return (
    <section className="card flex min-h-0 flex-col overflow-hidden" aria-labelledby="table-title">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-3 pt-4">
        <h2 id="table-title" className="flex items-center gap-2 text-base font-semibold sm:text-lg"><Table2 className="h-5 w-5 text-indigo-500" aria-hidden />Détail des calculs</h2>
        {steps.length > 0 && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">{steps.length} ligne{steps.length > 1 ? 's' : ''}</span>}
      </div>
      {steps.length === 0 ? (
        <p className="px-5 pb-8 pt-2 text-center text-sm text-slate-500 dark:text-slate-400">
          Aucun calcul pour le moment. Construisez votre graphe, puis lancez la minimisation ou la maximisation.
        </p>
      ) : (
        <>
          <div className={`mx-3 max-h-[min(24rem,42vh)] min-h-[9rem] overflow-auto rounded-xl border border-slate-200 shadow-inner focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700/80 ${stale ? 'opacity-60' : ''}`}
            role="region" aria-label="Tableau des calculs (défilable)" tabIndex={0}>
            <table className="ford-table w-full min-w-[23rem] border-separate border-spacing-0 text-center text-sm tabular-nums">
              <thead>
                <tr>{['i', 'j', 'λj − λi', 'v(xi, xj)', 'λj'].map((h, k) => <th key={h} scope="col" className={`${th} ${k === 0 ? 'rounded-tl-xl' : ''} ${k === 4 ? 'rounded-tr-xl' : ''} border-b-2 border-indigo-400/60`}>{h}</th>)}</tr>
              </thead>
              <tbody className="font-mono text-[13px]">
                {steps.map((s, k) => {
                  const updated = s.newLambda !== null;
                  return (
                    <tr key={k} className={`group transition-colors hover:bg-indigo-100/70 dark:hover:bg-indigo-500/20 ${updated ? 'bg-indigo-50/80 dark:bg-indigo-500/10' : k % 2 ? 'bg-slate-50/70 dark:bg-slate-800/40' : 'bg-white dark:bg-slate-900'}`}>
                      <td className={`border-b border-slate-100 px-2 py-2 dark:border-slate-800 ${updated ? 'border-l-[3px] border-l-indigo-500' : 'border-l-[3px] border-l-transparent'}`}><span className="inline-block min-w-[1.75rem] rounded-md bg-slate-200/70 px-1.5 py-0.5 font-semibold dark:bg-slate-700/70" title={title(s.i)}>{s.i}</span></td>
                      <td className="border-b border-slate-100 px-2 py-2 dark:border-slate-800"><span className="inline-block min-w-[1.75rem] rounded-md bg-slate-200/70 px-1.5 py-0.5 font-semibold dark:bg-slate-700/70" title={title(s.j)}>{s.j}</span></td>
                      <td className="border-b border-slate-100 px-2 py-2 dark:border-slate-800">{fmt(s.lambdaDiff)}</td>
                      <td className="border-b border-slate-100 px-2 py-2 dark:border-slate-800">{fmt(s.v)}</td>
                      <td className="border-b border-slate-100 px-2 py-2 dark:border-slate-800">
                        {updated ? <span className="inline-block rounded-full bg-indigo-600 px-2.5 py-0.5 font-bold text-white shadow-sm dark:bg-indigo-500">{fmt(s.newLambda)}</span> : <span className="text-slate-400">---</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="px-4 pb-3 pt-2 text-xs text-slate-500 dark:text-slate-400"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm border-l-[3px] border-indigo-500 bg-indigo-100 align-middle dark:bg-indigo-500/30" aria-hidden />Ligne surlignée : la valeur λj a été mise à jour.</p>
        </>
      )}
    </section>
  );
}

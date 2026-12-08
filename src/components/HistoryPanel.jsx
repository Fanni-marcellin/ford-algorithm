import { useState } from 'react';
import { CirclePlus, Pencil, Trash2, Spline, FilePlus2, RotateCcw, Flag, History, Archive, Undo2, Eraser } from 'lucide-react';
import Modal from './ui/Modal';
import Button from './ui/Button';

const KIND_ICON = { 'node-add': CirclePlus, 'node-edit': Pencil, 'edge-add': Spline, 'edge-edit': Pencil, remove: Trash2, new: FilePlus2, restore: RotateCcw, start: Flag };
const when = ts => {
  const d = new Date(ts), today = new Date().toDateString() === d.toDateString();
  const hm = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return today ? `Aujourd’hui ${hm}` : `${d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} ${hm}`;
};

/** Mini-aperçu d'un graphe enregistré. */
function Thumb({ graph }) {
  const pts = graph.nodes.map((n, i) => [n.x ?? Math.cos((i / graph.nodes.length) * 6.28) * 100, n.y ?? Math.sin((i / graph.nodes.length) * 6.28) * 60]);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const sx = 100 / Math.max(maxX - minX, 1), sy = 52 / Math.max(maxY - minY, 1), k = Math.min(sx, sy, 1.2);
  const P = pts.map(([x, y]) => [60 + (x - (minX + maxX) / 2) * k, 36 + (y - (minY + maxY) / 2) * k]);
  const at = id => P[graph.nodes.findIndex(n => n.id === id)];
  return (
    <svg viewBox="0 0 120 72" className="h-14 w-24 shrink-0 rounded-lg bg-slate-100 dark:bg-slate-800" aria-hidden>
      {graph.edges.map(e => { const a = at(e.from), b = at(e.to); return a && b ? <line key={e.id} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="stroke-slate-400" strokeWidth="1.2" /> : null; })}
      {P.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" className="fill-sky-400 stroke-sky-600" strokeWidth="1" />)}
    </svg>
  );
}

/** Historique des étapes + graphes enregistrés (corbeille) : retrouver et restaurer son travail. */
export default function HistoryPanel({ open, tab, onTab, steps, library, onRestoreStep, onRemoveStep, onClearSteps, onRestoreGraph, onDeleteGraph, onClose }) {
  const [confirm, setConfirm] = useState(null); // id de l'élément en attente de confirmation
  const list = [...steps].reverse();
  const T = ({ id, Icon, children, count }) => (
    <button type="button" role="tab" aria-selected={tab === id} onClick={() => onTab(id)}
      className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 ${tab === id ? 'bg-white text-indigo-700 shadow dark:bg-slate-700 dark:text-indigo-200' : 'text-slate-600 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-slate-700/50'}`}>
      <Icon className="h-4 w-4" aria-hidden />{children}<span className="rounded-full bg-slate-200 px-2 text-xs dark:bg-slate-600">{count}</span>
    </button>
  );
  return (
    <Modal open={open} onClose={onClose} size="lg" icon={History} title="Historique et graphes" description="Retrouvez, restaurez ou retirez ce que vous avez fait."
      footer={<Button onClick={onClose}>Fermer</Button>}>
      <div role="tablist" aria-label="Historique" className="mt-1 flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        <T id="steps" Icon={History} count={steps.length}>Étapes appliquées</T>
        <T id="library" Icon={Archive} count={library.length}>Graphes enregistrés</T>
      </div>

      {tab === 'steps' ? (
        <div role="tabpanel" className="pt-3">
          <p className="mb-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">Chaque modification est enregistrée. « Revenir ici » rétablit le graphe tel qu’il était à cette étape (rien n’est perdu : le retour est lui-même ajouté à la liste). Retirer une étape supprime seulement son point de restauration.</p>
          <ol className="space-y-2">
            {list.map((s, i) => {
              const Icon = KIND_ICON[s.kind] ?? History, current = i === 0;
              return (
                <li key={s.id} className={`flex items-center gap-3 rounded-xl border p-3 ${current ? 'border-indigo-300 bg-indigo-50 dark:border-indigo-500/40 dark:bg-indigo-500/10' : 'border-slate-200 dark:border-slate-700'}`}>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Icon className="h-4 w-4" aria-hidden /></span>
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-medium">{s.text}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{when(s.ts)} · {s.snapshot.nodes.length} sommet{s.snapshot.nodes.length > 1 ? 's' : ''}, {s.snapshot.edges.length} chemin{s.snapshot.edges.length > 1 ? 's' : ''}{current && <strong className="ml-2 text-indigo-600 dark:text-indigo-300">État actuel</strong>}</p>
                  </div>
                  {!current && (
                    <div className="flex shrink-0 gap-1">
                      <Button variant="secondary" icon={Undo2} className="!min-h-[40px] !px-3" onClick={() => onRestoreStep(s)} title="Revenir à cette étape"><span className="hidden sm:inline">Revenir ici</span></Button>
                      <Button variant="ghost" icon={Trash2} className="!min-h-[40px] !px-2.5" onClick={() => onRemoveStep(s.id)} aria-label="Retirer cette étape de l’historique" title="Retirer cette étape de l’historique" />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          {steps.length > 1 && <div className="mt-4 text-right"><Button variant="ghost" icon={Eraser} onClick={onClearSteps}>Vider l’historique (garder l’état actuel)</Button></div>}
        </div>
      ) : (
        <div role="tabpanel" className="pt-3">
          {library.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">Aucun graphe enregistré. Quand vous créez un « Nouveau graphe » ou ouvrez un graphe enregistré, l’ancien est conservé ici.</p>
          ) : (
            <ul className="space-y-2">
              {library.map(g => (
                <li key={g.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <Thumb graph={g.graph} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">Graphe du {new Date(g.ts).toLocaleDateString('fr-FR')} à {new Date(g.ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{g.graph.nodes.length} sommet{g.graph.nodes.length > 1 ? 's' : ''}, {g.graph.edges.length} chemin{g.graph.edges.length > 1 ? 's' : ''}</p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                    <Button icon={RotateCcw} className="!min-h-[40px] !px-3" onClick={() => onRestoreGraph(g)}>Restaurer</Button>
                    {confirm === g.id
                      ? <Button variant="danger" className="!min-h-[40px] !px-3" onClick={() => { setConfirm(null); onDeleteGraph(g.id); }} data-autofocus>Confirmer</Button>
                      : <Button variant="ghost" icon={Trash2} className="!min-h-[40px] !px-2.5" onClick={() => setConfirm(g.id)} aria-label="Supprimer définitivement ce graphe" title="Supprimer définitivement" />}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Modal>
  );
}

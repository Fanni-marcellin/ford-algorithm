import { Bug, Route, SearchX, SlidersHorizontal, PencilLine } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

// Une couleur et une icône par catégorie d'erreur : on reconnaît le type de problème au premier coup d'œil.
const KINDS = {
  input: { icon: PencilLine, tone: 'amber', tag: 'Erreur de saisie' },
  config: { icon: SlidersHorizontal, tone: 'orange', tag: 'Configuration incorrecte' },
  nopath: { icon: Route, tone: 'sky', tag: 'Départ et arrivée non reliés' },
  nooptimal: { icon: SearchX, tone: 'violet', tag: 'Résultat optimal non confirmé' },
  technical: { icon: Bug, tone: 'red', tag: 'Erreur technique' },
};

export default function ErrorDialog({ issue, open, onClose }) {
  const k = KINDS[issue?.kind] ?? KINDS.technical;
  return (
    <Modal open={open && Boolean(issue)} onClose={onClose} icon={k.icon} tone={k.tone} title={issue?.title ?? ''} description={k.tag}
      footer={<Button variant="primary" onClick={onClose} data-autofocus>Compris</Button>}>
      {issue && (
        <div className="space-y-3 pt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <p>{issue.message}</p>
          {issue.details?.length > 0 && (
            <ul className="max-h-40 space-y-1 overflow-y-auto rounded-xl bg-slate-100 p-3 font-mono text-xs dark:bg-slate-800">
              {issue.details.map((d, i) => <li key={i} className="break-words">{d}</li>)}
            </ul>
          )}
          {issue.hint && (
            <p className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-indigo-900 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-100">
              <span className="font-semibold">Que faire ? </span>{issue.hint}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}

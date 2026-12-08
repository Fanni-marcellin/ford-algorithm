import { useState } from 'react';
import { ArrowRight, Route } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

/** Valeur (poids) d'un chemin : ajout (remplace l'ancien prompt) ou modification.
 *  La saisie n'est pas bloquée (comme avant) ; des avertissements guident l'utilisateur. */
export default function EdgeModal({ open, mode, from, to, initial, onSubmit, onClose }) {
  const [value, setValue] = useState(initial ?? '');
  const isEdit = mode === 'edit';
  const t = value.trim();
  const parsed = parseInt(value);
  let warn = null;
  if (t === '') warn = 'Saisissez la valeur du chemin (un nombre entier).';
  else if (Number.isNaN(parsed)) warn = "Ce n'est pas un nombre : le calcul sera bloqué tant que la valeur n'est pas corrigée.";
  else if (String(parsed) !== t) warn = `Seule la partie entière sera utilisée par l'algorithme : ${parsed}.`;
  return (
    <Modal open={open} onClose={onClose} size="sm" icon={Route}
      title={isEdit ? 'Modifier la valeur du chemin' : 'Valeur du chemin'}
      description="Cette valeur est utilisée par l'algorithme (nombre entier, négatif possible)."
      footer={<>
        <Button onClick={onClose}>Annuler</Button>
        <Button variant="primary" type="submit" form="edge-form">{isEdit ? 'Enregistrer' : 'Ajouter le chemin'}</Button>
      </>}>
      <form id="edge-form" onSubmit={e => { e.preventDefault(); onSubmit(value); }} className="pt-2">
        <p className="mb-3 flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <span>{from}</span><ArrowRight className="h-4 w-4 text-slate-400" aria-hidden /><span>{to}</span>
        </p>
        <label htmlFor="edge-value" className="label">Valeur du chemin</label>
        <input id="edge-value" data-autofocus className="input" value={value} onChange={e => setValue(e.target.value)}
          autoComplete="off" spellCheck={false} inputMode="text" placeholder="ex. 12" />
        {warn && <p className="mt-2 text-sm text-amber-600 dark:text-amber-400" role="status">{warn}</p>}
      </form>
    </Modal>
  );
}

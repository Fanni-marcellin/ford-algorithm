import { useState } from 'react';
import { CircleDot, Pencil } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

/** Ajout d'un sommet (remplace l'ancien prompt) ou modification de son libellé. */
export default function NodeModal({ open, mode, number, initial, onSubmit, onClose }) {
  const [label, setLabel] = useState(initial ?? '');
  const isEdit = mode === 'edit';
  const submit = e => { e.preventDefault(); onSubmit(label); };
  return (
    <Modal open={open} onClose={onClose} size="sm" icon={isEdit ? Pencil : CircleDot}
      title={isEdit ? 'Modifier le sommet' : 'Ajouter un sommet'}
      description={isEdit ? 'Changez le nom affiché sur le graphe.' : 'Donnez un nom au nouveau sommet.'}
      footer={<>
        <Button onClick={onClose}>Annuler</Button>
        <Button variant="primary" type="submit" form="node-form">{isEdit ? 'Enregistrer' : 'Ajouter'}</Button>
      </>}>
      <form id="node-form" onSubmit={submit} className="pt-2">
        <label htmlFor="node-label" className="label">{isEdit ? 'Nouveau nom du sommet' : 'Nom du sommet'}</label>
        <input id="node-label" data-autofocus className="input" value={label} onChange={e => setLabel(e.target.value)}
          autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="ex. x1" />
        {number !== undefined && number !== null && (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Numéro du sommet : <strong>{number}</strong> (c’est ce numéro que l’algorithme et le tableau utilisent).</p>
        )}
        {label.trim() === '' && <p className="mt-2 text-sm text-amber-600 dark:text-amber-400">Un nom vide rendra le sommet difficile à repérer.</p>}
      </form>
    </Modal>
  );
}

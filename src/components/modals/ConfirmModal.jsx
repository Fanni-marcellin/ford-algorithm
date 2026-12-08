import { TriangleAlert } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

/** Confirmation avant une action importante. */
export default function ConfirmModal({ open, title, message, confirmLabel = 'Confirmer', onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose} size="sm" icon={TriangleAlert} tone="amber" title={title}
      footer={<><Button onClick={onClose}>Annuler</Button><Button variant="primary" onClick={onConfirm} data-autofocus>{confirmLabel}</Button></>}>
      <p className="pt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{message}</p>
    </Modal>
  );
}

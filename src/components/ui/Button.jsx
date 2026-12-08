import { Loader2 } from 'lucide-react';

const VARIANTS = { primary: 'btn-primary', secondary: 'btn-secondary', danger: 'btn-danger', ghost: 'btn-ghost' };

/** Bouton unique de l'application : même forme, mêmes états (survol, focus, désactivé, chargement). */
export default function Button({ variant = 'secondary', icon: Icon, loading = false, active = false, className = '', children, disabled, ...props }) {
  return (
    <button type="button" {...props} disabled={disabled || loading} aria-busy={loading || undefined}
      className={`btn ${VARIANTS[variant]} ${active ? 'btn-active' : ''} ${className}`}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden /> : null}
      {children}
    </button>
  );
}

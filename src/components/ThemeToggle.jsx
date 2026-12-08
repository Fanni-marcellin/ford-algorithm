import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { useToast } from '../hooks/useToast';

export const THEME_OPTIONS = [
  { value: 'light', label: 'Clair', Icon: Sun },
  { value: 'dark', label: 'Sombre', Icon: Moon },
  { value: 'system', label: 'Système', Icon: Monitor },
];

/** Sélecteur de thème : clair, sombre ou système. `labels` affiche les noms (utile dans les paramètres). */
export default function ThemeToggle({ labels = false, className = '' }) {
  const { mode, setMode } = useTheme();
  const toast = useToast();
  const choose = o => { if (o.value !== mode) { setMode(o.value); toast.info(`Thème : ${o.label.toLowerCase()}`); } };
  return (
    <div role="radiogroup" aria-label="Thème de l'application"
      className={`inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-700 dark:bg-slate-800 ${className}`}>
      {THEME_OPTIONS.map(o => {
        const on = o.value === mode;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} aria-label={`Thème ${o.label.toLowerCase()}`} title={`Thème ${o.label.toLowerCase()}`}
            onClick={() => choose(o)}
            className={`inline-flex min-h-[36px] min-w-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 ${on ? 'bg-indigo-600 text-white shadow dark:bg-indigo-500' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'}`}>
            <o.Icon className="h-4 w-4" aria-hidden />{labels && <span>{o.label}</span>}
          </button>
        );
      })}
    </div>
  );
}

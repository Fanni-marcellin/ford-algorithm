import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info, TriangleAlert, XCircle, X } from 'lucide-react';

const Ctx = createContext(null);
const STYLE = {
  success: { Icon: CheckCircle2, cls: 'text-emerald-600 dark:text-emerald-400', bar: 'bg-emerald-500' },
  info: { Icon: Info, cls: 'text-sky-600 dark:text-sky-400', bar: 'bg-sky-500' },
  warning: { Icon: TriangleAlert, cls: 'text-amber-600 dark:text-amber-400', bar: 'bg-amber-500' },
  error: { Icon: XCircle, cls: 'text-rose-600 dark:text-rose-400', bar: 'bg-rose-500' },
};
const DURATION = { success: 3500, info: 4500, warning: 7000, error: 8000 };
const MAX_VISIBLE = 4;

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const ref = useRef([]);
  const seq = useRef(0);
  const sync = list => { ref.current = list; setItems(list); };

  const dismiss = useCallback(id => {
    if (!ref.current.some(t => t.id === id && !t.closing)) return;
    sync(ref.current.map(t => (t.id === id ? { ...t, closing: true } : t)));
    window.setTimeout(() => sync(ref.current.filter(t => t.id !== id)), 200);
  }, []);

  const push = useCallback((type, message) => {
    // Pas de doublon : on n'empile pas deux fois le même message.
    if (ref.current.some(t => t.type === type && t.message === message && !t.closing)) return;
    const id = ++seq.current;
    sync([...ref.current, { id, type, message }].slice(-MAX_VISIBLE));
    window.setTimeout(() => dismiss(id), DURATION[type]);
  }, [dismiss]);

  const api = useMemo(() => ({
    success: m => push('success', m), info: m => push('info', m),
    warning: m => push('warning', m), error: m => push('error', m), dismiss,
  }), [push, dismiss]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] flex flex-col items-center gap-2 p-3 sm:inset-x-auto sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col-reverse sm:items-end sm:p-4"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
        {items.map(t => {
          const { Icon, cls, bar } = STYLE[t.type];
          return (
            <div key={t.id} role={t.type === 'error' || t.type === 'warning' ? 'alert' : 'status'}
              className={`pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white py-3 pl-4 pr-2 shadow-lg shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-800 ${t.closing ? 'animate-toast-out' : 'animate-toast-in'}`}>
              <span className={`absolute inset-y-0 left-0 w-1 ${bar}`} aria-hidden />
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${cls}`} aria-hidden />
              <p className="flex-1 text-sm leading-snug text-slate-700 dark:text-slate-100">{t.message}</p>
              <button type="button" onClick={() => dismiss(t.id)} aria-label="Fermer la notification"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200">
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useToast doit être utilisé dans <ToastProvider>');
  return v;
};

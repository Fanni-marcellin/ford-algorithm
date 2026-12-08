import { useState } from 'react';
import { Palette, RotateCcw } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import ThemeToggle from '../ThemeToggle';
import { DEFAULT_NODE_STYLE, SHAPES, sanitizeStyle } from '../../lib/nodeStyle';

function Preview({ s }) {
  const shapeCss = s.shape === 'box' ? { borderRadius: s.radius } : s.shape === 'circle' ? { borderRadius: '9999px', aspectRatio: '1' } : { borderRadius: '9999px' };
  const pad = Math.max(4, Math.round(s.size * 0.36)) + 2;
  return (
    <div className="flex h-28 items-center justify-center gap-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60" aria-label="Aperçu d'un sommet">
      {['x1', 'x2'].map(l => (
        <span key={l} className="inline-flex items-center justify-center font-sans transition-all"
          style={{ ...shapeCss, background: s.background, color: s.textColor, fontSize: s.size, padding: s.shape === 'circle' ? 0 : `${pad}px ${pad + 4}px`, minWidth: s.shape === 'circle' ? s.size * 2.2 : undefined,
            border: `${s.borderWidth}px ${s.dashed ? 'dashed' : 'solid'} ${s.borderColor}`, boxShadow: s.shadow ? '4px 4px 8px rgba(0,0,0,.4)' : 'none' }}>
          {l}
        </span>
      ))}
    </div>
  );
}

const Color = ({ id, label, value, onChange }) => (
  <div>
    <label htmlFor={id} className="label">{label}</label>
    <div className="flex items-center gap-2">
      <input id={id} type="color" value={value} onChange={e => onChange(e.target.value)}
        className="h-11 w-14 cursor-pointer rounded-lg border border-slate-300 bg-white p-1 dark:border-slate-700 dark:bg-slate-800" />
      <span className="font-mono text-xs uppercase text-slate-500 dark:text-slate-400">{value}</span>
    </div>
  </div>
);
const Range = ({ id, label, value, min, max, onChange, unit = '' }) => (
  <div>
    <label htmlFor={id} className="label flex justify-between"><span>{label}</span><span className="font-mono text-slate-500">{value}{unit}</span></label>
    <input id={id} type="range" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))} className="h-11 w-full cursor-pointer accent-indigo-600" />
  </div>
);
const Check = ({ id, label, checked, onChange }) => (
  <label htmlFor={id} className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-300">
    <input id={id} type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="h-5 w-5 rounded accent-indigo-600" />{label}
  </label>
);

/** Paramètres : thème + apparence des sommets (aperçu en direct, appliqué au clic sur « Appliquer »). */
export default function SettingsPanel({ open, style, onApply, onReset, onClose }) {
  const [draft, setDraft] = useState(style);
  const set = patch => setDraft(d => sanitizeStyle({ ...d, ...patch }));
  return (
    <Modal open={open} onClose={onClose} size="lg" icon={Palette} title="Paramètres" description="Thème de l'application et apparence des sommets."
      footer={<>
        <Button variant="ghost" icon={RotateCcw} onClick={() => { setDraft(DEFAULT_NODE_STYLE); onReset(); }}>Réinitialiser</Button>
        <Button onClick={onClose}>Fermer</Button>
        <Button variant="primary" onClick={() => onApply(draft)}>Appliquer</Button>
      </>}>
      <section className="space-y-3 pt-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Thème</h3>
        <ThemeToggle labels className="w-full" />
      </section>
      <section className="mt-6 space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Apparence des sommets</h3>
        <Preview s={draft} />
        <div>
          <span id="shape-label" className="label">Forme</span>
          <div role="radiogroup" aria-labelledby="shape-label" className="grid grid-cols-3 gap-2">
            {SHAPES.map(sh => {
              const on = draft.shape === sh.value;
              const box = sh.value === 'box' ? { borderRadius: Math.min(draft.radius, 10), width: 40, height: 28 } : sh.value === 'circle' ? { borderRadius: '9999px', width: 32, height: 32 } : { borderRadius: '9999px', width: 44, height: 28 };
              return (
                <button key={sh.value} type="button" role="radio" aria-checked={on} onClick={() => set({ shape: sh.value })}
                  className={`flex min-h-[78px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 p-2 text-xs font-semibold transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-indigo-500 ${on ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-200' : 'border-slate-200 text-slate-600 hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'}`}>
                  <span style={{ ...box, background: draft.background, border: `${Math.max(1, Math.min(draft.borderWidth, 3))}px solid ${draft.borderColor}` }} aria-hidden />
                  {sh.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Color id="c-bg" label="Fond" value={draft.background} onChange={v => set({ background: v })} />
          <Color id="c-border" label="Bordure" value={draft.borderColor} onChange={v => set({ borderColor: v })} />
          <Color id="c-text" label="Texte" value={draft.textColor} onChange={v => set({ textColor: v })} />
        </div>
        <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
          <Range id="r-size" label="Taille" value={draft.size} min={10} max={36} unit=" px" onChange={v => set({ size: v })} />
          <Range id="r-bw" label="Épaisseur de bordure" value={draft.borderWidth} min={0} max={8} unit=" px" onChange={v => set({ borderWidth: v })} />
          {draft.shape === 'box' && <Range id="r-rad" label="Rayon des coins" value={draft.radius} min={0} max={30} unit=" px" onChange={v => set({ radius: v })} />}
        </div>
        <div className="flex flex-col gap-1 sm:flex-row sm:gap-8">
          <Check id="k-shadow" label="Ombre portée" checked={draft.shadow} onChange={v => set({ shadow: v })} />
          <Check id="k-dash" label="Bordure en pointillés" checked={draft.dashed} onChange={v => set({ dashed: v })} />
        </div>
      </section>
    </Modal>
  );
}

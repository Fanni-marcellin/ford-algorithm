import { useEffect, useMemo, useState } from 'react';
import { SkipForward } from 'lucide-react';
import { LOADING } from '../config';
import SCENES from './loading/scenes';
import AnimatedText from './loading/AnimatedText';
import { buildTimeline, sceneIndexAt } from '../lib/timeline';

/**
 * Écran de chargement « présentation ».
 * Durée : LOADING.durationSeconds (src/config.js). Il ne se ferme que lorsque le temps est écoulé
 * (ou « Passer ») ET que les polices et le graphe sont réellement prêts (`ready`).
 */
export default function LoadingScreen({ ready, leaving, onFinish }) {
  const total = LOADING.durationSeconds * 1000;
  const timeline = useMemo(() => buildTimeline(SCENES.map(s => s.weight), LOADING.durationSeconds), []);
  const [elapsed, setElapsed] = useState(0);
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    const t0 = performance.now();
    const id = window.setInterval(() => setElapsed(performance.now() - t0), 100);
    return () => window.clearInterval(id);
  }, []);

  const timeUp = skipped || elapsed >= total;
  useEffect(() => { if (timeUp && ready) onFinish(); }, [timeUp, ready, onFinish]);

  const idx = skipped ? SCENES.length - 1 : sceneIndexAt(timeline, elapsed);
  const scene = SCENES[idx];
  const pct = skipped ? 100 : Math.min(100, (elapsed / total) * 100);
  const left = Math.max(0, Math.ceil((total - elapsed) / 1000));
  const finalizing = timeUp && !ready;

  return (
    <div role="status" aria-label="Chargement de l’application"
      className={`fixed inset-0 z-[80] flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 ${leaving ? 'animate-fade-out' : ''}`}>
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_24rem_at_80%_-10%,rgb(99_102_241/.18),transparent),radial-gradient(36rem_22rem_at_-10%_90%,rgb(6_182_212/.16),transparent)]" />

      <div className="relative flex items-center justify-between px-5 pt-4" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
        <p className="bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text font-display text-xl font-black tracking-widest text-transparent dark:from-indigo-300 dark:to-cyan-300">FORD</p>
        {LOADING.allowSkip && !skipped && (
          <button type="button" onClick={() => setSkipped(true)} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-500 hover:bg-slate-200/60 hover:text-slate-800 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100">
            Passer l’introduction<SkipForward className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center overflow-y-auto px-5 py-4">
        <div className="w-full max-w-xl">
          <div key={scene.visualKey} className="mx-auto h-44 w-full sm:h-60 [animation-fill-mode:both] animate-scene-in">
            <scene.Visual />
          </div>
          <div key={scene.id} className="mt-5 text-center sm:mt-7">
            <span className="relative mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/30 animate-pop">
              <span aria-hidden className="absolute inset-0 animate-ping-slow rounded-2xl bg-indigo-400/60" />
              <scene.Icon className="relative h-7 w-7" aria-hidden />
            </span>
            <h2 className="mt-4 text-2xl font-bold leading-tight text-slate-900 dark:text-white sm:text-3xl">
              <AnimatedText text={scene.title} delayMs={150} />
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              <AnimatedText text={finalizing ? 'Finalisation du chargement…' : scene.text} delayMs={600} stepMs={35} />
            </p>
          </div>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-xl px-6 pb-6" style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}>
        <div className="mb-3 flex justify-center gap-1.5" aria-hidden>
          {SCENES.map((s, i) => <span key={s.id} className={`h-1.5 rounded-full transition-all duration-500 ${i === idx ? 'w-6 bg-indigo-500' : i < idx ? 'w-1.5 bg-indigo-300 dark:bg-indigo-700' : 'w-1.5 bg-slate-300 dark:bg-slate-700'}`} />)}
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
          <div className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-[width] duration-300 ease-linear" style={{ width: `${pct}%` }}>
            <span className="absolute inset-0 animate-shine bg-gradient-to-r from-transparent via-white/50 to-transparent" />
          </div>
        </div>
        <p className="mt-2 flex justify-between font-mono text-xs text-slate-400"><span>{Math.round(pct)} %</span><span>{finalizing ? 'Finalisation…' : `≈ ${left} s`}</span></p>
      </div>
    </div>
  );
}

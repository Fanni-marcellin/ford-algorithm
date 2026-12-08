import { useEffect, useState } from 'react';
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion';
import { TYPEWRITER_TIMING } from '../config';

/**
 * Texte « machine à écrire » EN BOUCLE :
 *   écriture → pause (holdMs = 3 s, texte complet) → effacement → courte pause → on recommence.
 * Tous les délais se règlent dans src/config.js (TYPEWRITER_TIMING).
 * La place du texte complet est réservée : aucun saut de mise en page.
 */
export default function Typewriter({ text, timing = TYPEWRITER_TIMING, className = '' }) {
  const reduced = usePrefersReducedMotion();
  const [n, setN] = useState(reduced ? text.length : 0);

  useEffect(() => {
    if (reduced) { setN(text.length); return undefined; }
    const t = timing;
    let timer;
    let alive = true;
    const wait = (ms, next) => { timer = window.setTimeout(() => alive && next(), ms); };

    const write = () => {
      let i = 0;
      const step = () => {
        i += 1; setN(i);
        if (i < text.length) wait(t.typeSpeedMs, step);
        else wait(t.holdMs, erase);          // texte complet : pause de 3 s
      };
      step();
    };
    const erase = () => {
      if (t.eraseSpeedMs <= 0) { setN(0); wait(t.restartDelayMs, write); return; }
      let i = text.length;
      const step = () => {
        i -= 1; setN(i);
        if (i > 0) wait(t.eraseSpeedMs, step);
        else wait(t.restartDelayMs, write);   // puis on repart
      };
      step();
    };

    setN(0);
    wait(t.startDelayMs, write);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [text, timing, reduced]);

  return (
    <p className={`relative font-mono ${className}`} aria-label={text}>
      <span className="invisible block" aria-hidden>{text}</span>
      <span className="absolute inset-0 block" aria-hidden>
        {text.slice(0, n)}
        {!reduced && <span className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[2px] bg-current animate-caret" />}
      </span>
    </p>
  );
}

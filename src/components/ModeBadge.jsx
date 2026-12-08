import { TrendingDown, TrendingUp } from 'lucide-react';

/** Étiquette « Mode actuel » : dégradé animé, reflet qui défile, petit « pop » à chaque changement de mode. */
export default function ModeBadge({ isMinimization }) {
  const Icon = isMinimization ? TrendingDown : TrendingUp;
  const gradient = isMinimization ? 'from-indigo-600 via-blue-600 to-cyan-600 shadow-indigo-500/40' : 'from-fuchsia-600 via-rose-600 to-orange-600 shadow-rose-500/40';
  return (
    <span key={isMinimization ? 'min' : 'max'} className="inline-block animate-pop" aria-live="polite">
      <span className={`relative inline-flex items-center gap-1.5 overflow-hidden rounded-full bg-gradient-to-r ${gradient} bg-[length:200%_auto] px-3.5 py-1.5 text-xs font-bold text-white shadow-lg ring-1 ring-white/30 animate-gradient`}>
        <Icon className="h-3.5 w-3.5" aria-hidden />
        <span>Mode actuel : {isMinimization ? 'Minimisation' : 'Maximisation'}</span>
        <span aria-hidden className="absolute inset-0 animate-shine bg-gradient-to-r from-transparent via-white/35 to-transparent" />
      </span>
    </span>
  );
}

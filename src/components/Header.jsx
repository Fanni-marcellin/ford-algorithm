import { BookOpen, Settings } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import Typewriter from './Typewriter';
import Button from './ui/Button';
import { LEARN_URL, TYPEWRITER_TEXT } from '../config';

const GRADIENT = 'bg-gradient-to-r from-indigo-600 via-violet-500 to-cyan-500 bg-[length:200%_auto] bg-clip-text text-transparent animate-gradient dark:from-indigo-300 dark:via-violet-300 dark:to-cyan-300';

/** En-tête compact : le titre et les commandes tiennent sur une seule ligne pour laisser la place au graphe. */
export default function Header({ onOpenSettings }) {
  return (
    <header className="mx-auto w-full max-w-7xl px-3 pb-3 pt-3 sm:px-6 sm:pt-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1 className="flex animate-title-in items-baseline gap-2.5 font-display font-black leading-none tracking-wider">
          <span className={`text-base sm:text-xl ${GRADIENT}`}>Algorithme de</span>
          <span className={`text-4xl drop-shadow-sm sm:text-5xl ${GRADIENT}`}>FORD</span>
        </h1>
        <div className="flex items-center gap-2">
          <a href={LEARN_URL} target="_blank" rel="noopener noreferrer" title="Comprendre l’algorithme de FORD"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-300 dark:hover:bg-indigo-500/10">
            <BookOpen className="h-5 w-5" aria-hidden />
            <span className="hidden md:inline">Comprendre l’algorithme</span>
            <span className="sr-only">Comprendre l’algorithme de FORD (s’ouvre dans un nouvel onglet)</span>
          </a>
          <ThemeToggle />
          <Button icon={Settings} onClick={onOpenSettings} aria-label="Ouvrir les paramètres" title="Paramètres" className="!px-3">
            <span className="hidden sm:inline">Paramètres</span>
          </Button>
        </div>
      </div>
      <Typewriter text={TYPEWRITER_TEXT} className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm" />
    </header>
  );
}

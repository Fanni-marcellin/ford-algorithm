/**
 * RÉGLAGES MODIFIABLES — tout ce que vous pouvez ajuster se trouve dans ce fichier.
 */

export const APP_NAME = 'Algorithme de FORD';
export const TYPEWRITER_TEXT = 'Trouvez le chemin de valeur optimale : construisez votre graphe, puis laissez FORD calculer.';
// Ressource pédagogique (article « Algorithme de Bellman-Ford », Wikipédia FR).
export const LEARN_URL = 'https://fr.wikipedia.org/wiki/Algorithme_de_Bellman-Ford';

/* ───────────────────────── 1) ÉCRAN DE CHARGEMENT ─────────────────────────
 * durationSeconds : durée totale de la présentation (90 = 1 min 30).
 *   → Les 9 scènes (voir src/components/loading/scenes.jsx) se partagent ce temps
 *     proportionnellement à leur « weight » : changer 90 en 40, 30 ou 15 reste cohérent.
 * allowSkip : affiche le bouton « Passer l'introduction ».
 * Astuce : sans toucher au code, créez un fichier .env avec  VITE_LOADING_SECONDS=30
 */
const fromEnv = Number(import.meta.env.VITE_LOADING_SECONDS);
export const LOADING = {
  durationSeconds: Number.isFinite(fromEnv) && fromEnv > 0 ? fromEnv : 30,
  allowSkip: true,
};

/* ───────────────────────── 2) EFFET « MACHINE À ÉCRIRE » ───────────────────────── */
export const TYPEWRITER_TIMING = {
  startDelayMs: 700,    // attente avant la toute première lettre
  typeSpeedMs: 32,      // délai entre deux lettres
  holdMs: 4000,         // pause texte complet affiché (3 s)
  eraseSpeedMs: 12,     // vitesse d'effacement (0 = effacement instantané)
  restartDelayMs: 600,  // pause texte vide avant de réécrire
};

/* ───────────────────────── 3) CONFETTIS (dans le panneau du graphe) ───────────────────────── */
export const CONFETTI = {
  durationMs: 2000,       // durée totale visée de l'effet (≈ 2 s)
  bursts: 3,              // nombre de salves
  burstIntervalMs: 220,   // délai entre deux salves
  particlesPerShot: 120,  // confettis par tir (3 tirs par salve : gauche, centre, droite)
  spread: 75,
  startVelocity: 42,
  gravity: 1.05,
};

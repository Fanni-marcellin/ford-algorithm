import { Component } from 'react';

/** Dernier filet de sécurité : une erreur inattendue n'affiche jamais un écran blanc. */
export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error(error, info); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-semibold">Une erreur est survenue</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">L’application n’a pas pu s’afficher correctement. Vos données ne sont pas perdues : rechargez la page pour recommencer.</p>
        <button type="button" onClick={() => window.location.reload()} className="btn btn-primary">Recharger la page</button>
      </div>
    );
  }
}

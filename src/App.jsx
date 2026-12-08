import { useCallback, useEffect, useState } from 'react';
import Header from './components/Header';
import FordAlgorithm from './components/FordAlgorithm';
import LoadingScreen from './components/LoadingScreen';
import SettingsPanel from './components/modals/SettingsPanel';
import { useToast } from './hooks/useToast';
import { DEFAULT_NODE_STYLE, STYLE_KEY, loadNodeStyle, sanitizeStyle } from './lib/nodeStyle';
import { saveJSON } from './lib/storage';

export default function App() {
  const toast = useToast();
  const [nodeStyle, setNodeStyle] = useState(loadNodeStyle);
  const [settings, setSettings] = useState({ open: false, key: 0 });
  const [fontsReady, setFontsReady] = useState(false);
  const [graphReady, setGraphReady] = useState(false);
  const [splash, setSplash] = useState('show'); // show → leaving → gone

  // Polices : on attend leur chargement réel (avec une limite pour ne jamais bloquer l'écran).
  useEffect(() => {
    let alive = true;
    const done = () => alive && setFontsReady(true);
    if (document.fonts?.ready) document.fonts.ready.then(done, done); else done();
    const limit = window.setTimeout(done, 2500);
    const graphLimit = window.setTimeout(() => alive && setGraphReady(true), 3500);
    return () => { alive = false; window.clearTimeout(limit); window.clearTimeout(graphLimit); };
  }, []);

  // L'écran de chargement (src/components/LoadingScreen.jsx) appelle onFinish quand sa durée est écoulée ET que tout est prêt.
  const onFinish = useCallback(() => setSplash(s => (s === 'show' ? 'leaving' : s)), []);
  useEffect(() => {
    if (splash !== 'leaving') return undefined;
    const t = window.setTimeout(() => setSplash('gone'), 240);
    return () => window.clearTimeout(t);
  }, [splash]);

  const onGraphReady = useCallback(() => setGraphReady(true), []);
  const openSettings = () => setSettings(s => ({ open: true, key: s.key + 1 }));
  const closeSettings = () => setSettings(s => ({ ...s, open: false }));

  const applyStyle = draft => {
    const clean = sanitizeStyle(draft);
    setNodeStyle(clean);
    saveJSON(STYLE_KEY, clean);
    toast.success('Apparence des sommets mise à jour.');
    closeSettings();
  };
  const resetStyle = () => {
    setNodeStyle(DEFAULT_NODE_STYLE);
    saveJSON(STYLE_KEY, DEFAULT_NODE_STYLE);
    toast.info('Apparence des sommets réinitialisée.');
  };

  return (
    <>
      <div inert={splash !== 'gone' ? '' : undefined}>
        <Header onOpenSettings={openSettings} />
        <main className="mx-auto w-full max-w-7xl px-3 pb-6 sm:px-6">
          <FordAlgorithm nodeStyle={nodeStyle} onOpenStyle={openSettings} onGraphReady={onGraphReady} />
        </main>
        <footer className="mx-auto max-w-7xl px-4 pb-6 text-center text-xs text-slate-500 dark:text-slate-400">
          Algorithme de FORD · Recherche opérationnelle
        </footer>
      </div>
      <SettingsPanel key={settings.key} open={settings.open} style={nodeStyle} onApply={applyStyle} onReset={resetStyle} onClose={closeSettings} />
      {splash !== 'gone' && <LoadingScreen ready={fontsReady && graphReady} leaving={splash === 'leaving'} onFinish={onFinish} />}
    </>
  );
}

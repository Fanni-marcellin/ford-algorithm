import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, within, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import confetti from 'canvas-confetti';
import { fake } from './fakeNetwork';
import { mount, dialog, waitSplash, addNode, addEdge, closeDialog } from './testkit';

vi.mock('vis-network/standalone/esm/vis-network', () => import('./fakeNetwork'));
beforeEach(() => { localStorage.clear(); document.documentElement.className = ''; fake.selNodes = []; fake.selEdges = []; vi.clearAllMocks(); });

async function build3(user) {
  for (const n of ['x1', 'x2', 'x3']) await addNode(user, n);
  await addEdge(user, 1, 2, 4); await addEdge(user, 2, 3, 5); await addEdge(user, 1, 3, 20);
}

describe('Nouvelles fonctions', () => {
  it('un sommet supprimé est réutilisé : le numéro libre le plus petit est proposé (x2 avant x5)', async () => {
    const user = userEvent.setup(); mount(); await waitSplash();
    for (const n of ['x1', 'x2', 'x3', 'x4']) await addNode(user, n);
    fake.selNodes = [2]; act(() => fake.instance.emit('select', {}));
    await user.click(screen.getByRole('button', { name: /supprimer la sélection/i }));
    await user.click(screen.getByRole('button', { name: /ajouter un sommet/i }));
    const input = await screen.findByRole('textbox', { name: /nom du sommet/i });
    expect(input.value).toBe('x2');
    expect(within(dialog()).getByText(/numéro du sommet/i).textContent).toMatch(/2/);
    await user.click(within(dialog()).getByRole('button', { name: /^ajouter$/i }));
    await waitFor(() => expect(fake.instance.data.nodes.getIds().sort()).toEqual([1, 2, 3, 4]));
    // le suivant est x5 (plus aucun trou)
    await user.click(screen.getByRole('button', { name: /ajouter un sommet/i }));
    expect((await screen.findByRole('textbox', { name: /nom du sommet/i })).value).toBe('x5');
  });

  it('changer de mode fait disparaître immédiatement le chemin optimal affiché', async () => {
    const user = userEvent.setup(); mount(); await waitSplash(); await build3(user);
    await user.click(screen.getByRole('button', { name: /minimisation/i }));
    await user.click(screen.getByRole('button', { name: /trouver le chemin optimal/i }));
    expect(await screen.findByText(/chemin optimal 1/i)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /maximisation/i }));
    await waitFor(() => expect(screen.queryByText(/chemin optimal 1/i)).toBeNull());
    expect(screen.getByText(/aucun chemin optimal affiché/i)).toBeTruthy();
    expect(screen.getByText(/mode actuel : maximisation/i)).toBeTruthy();
    // et dans l'autre sens
    await user.click(screen.getByRole('button', { name: /trouver le chemin optimal/i }));
    expect(await screen.findByText(/chemin optimal 1/i)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /minimisation/i }));
    await waitFor(() => expect(screen.queryByText(/chemin optimal 1/i)).toBeNull());
  });

  it('le travail survit à un rafraîchissement : graphe, mode, résultats et chemin optimal', async () => {
    const user = userEvent.setup(); const first = mount(); await waitSplash(); await build3(user);
    await user.click(screen.getByRole('button', { name: /maximisation/i }));
    await user.click(screen.getByRole('button', { name: /trouver le chemin optimal/i }));
    await screen.findByText(/chemin optimal 1/i);
    await waitFor(() => expect(JSON.parse(localStorage.getItem('ford-workspace-v1') || 'null')?.pathsShown).toBe(true), { timeout: 2000 });
    first.unmount();                                   // = fermer / rafraîchir la page
    mount(); await waitSplash();
    expect(fake.instance.data.nodes.length).toBe(3);
    expect(fake.instance.data.edges.get().filter(e => !String(e.id).startsWith('lambda_')).length).toBe(3);
    expect(await screen.findByText(/votre travail a été restauré/i)).toBeTruthy();
    expect(screen.getByText(/mode actuel : maximisation/i)).toBeTruthy();
    expect(await screen.findByText(/chemin optimal 1/i)).toBeTruthy();
    expect(screen.getAllByRole('row').length).toBeGreaterThan(3);
  });

  it('historique : revenir à une étape précédente, puis revenir à l’état le plus récent', async () => {
    const user = userEvent.setup(); mount(); await waitSplash();
    await addNode(user, 'x1'); await addNode(user, 'x2');
    await user.click(screen.getByRole('button', { name: /^historique/i }));
    const panel = await screen.findByRole('dialog');
    expect(within(panel).getByText(/sommet « x2 » ajouté/i)).toBeTruthy();
    expect(within(panel).getByText('État actuel')).toBeTruthy();
    const rows = within(panel).getAllByRole('listitem');
    // étape « Sommet x1 ajouté » : le graphe revient à 1 sommet
    await user.click(within(rows.find(r => /x1/.test(r.textContent))).getByRole('button', { name: /revenir/i }));
    await waitFor(() => expect(fake.instance.data.nodes.length).toBe(1));
    // l'étape x2 existe toujours dans le journal : rien n'est perdu
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(screen.getByRole('button', { name: /^historique/i }));
    const again = await screen.findByRole('dialog');
    const r2 = within(again).getAllByRole('listitem').find(r => /ajouté \(n° 2\)/.test(r.textContent));
    await user.click(within(r2).getByRole('button', { name: /revenir/i }));
    await waitFor(() => expect(fake.instance.data.nodes.length).toBe(2));
  });

  it('nouveau graphe : l’ancien va dans « Graphes enregistrés » et peut être restauré', async () => {
    const user = userEvent.setup(); mount(); await waitSplash(); await build3(user);
    await user.click(screen.getByRole('button', { name: /nouveau graphe/i }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /^nouveau graphe$/i }));
    await waitFor(() => expect(fake.instance.data.nodes.length).toBe(0));
    expect(screen.getByText(/votre graphe est vide/i)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /^historique/i }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('tab', { name: /graphes enregistrés/i }));
    expect(screen.getByText(/3 sommets, 3 chemins/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /^restaurer$/i }));
    await waitFor(() => expect(fake.instance.data.nodes.length).toBe(3));
    expect(fake.instance.data.edges.get().filter(e => !String(e.id).startsWith('lambda_')).length).toBe(3);
  });

  it('suppression définitive d’un graphe enregistré : demande de confirmation', async () => {
    const user = userEvent.setup(); mount(); await waitSplash(); await addNode(user, 'x1');
    await user.click(screen.getByRole('button', { name: /nouveau graphe/i }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /^nouveau graphe$/i }));
    await user.click(screen.getByRole('button', { name: /^historique/i }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('tab', { name: /graphes enregistrés/i }));
    await user.click(screen.getByRole('button', { name: /supprimer définitivement/i }));
    expect(screen.getByText(/1 sommet, 0 chemin/)).toBeTruthy();           // pas encore supprimé
    await user.click(screen.getByRole('button', { name: /^confirmer$/i }));
    expect(await screen.findByText(/aucun graphe enregistré/i)).toBeTruthy();
  });

  it('confettis : tirés dans un canvas placé dans le panneau du graphe, en 3 salves', async () => {
    const user = userEvent.setup(); mount(); await waitSplash(); await build3(user);
    const canvas = screen.getByTestId('confetti-canvas');
    expect(canvas.closest('section')).toBe(screen.getByRole('heading', { name: /construire le graphe/i }).closest('section'));
    expect(confetti.create).toHaveBeenCalledWith(canvas, expect.objectContaining({ resize: true }));
    await user.click(screen.getByRole('button', { name: /minimisation/i }));
    await user.click(screen.getByRole('button', { name: /trouver le chemin optimal/i }));
    const fire = confetti.create.mock.results.at(-1).value;
    await waitFor(() => expect(fire).toHaveBeenCalledTimes(9), { timeout: 2000 });   // 3 salves × 3 tirs
  });

  it('les fenêtres modales ne floutent plus l’arrière-plan', async () => {
    const user = userEvent.setup(); mount(); await waitSplash();
    await user.click(screen.getByRole('button', { name: /ajouter un sommet/i }));
    const overlay = (await screen.findByRole('dialog')).parentElement;
    expect(overlay.className).not.toMatch(/backdrop-blur/);
  });
});

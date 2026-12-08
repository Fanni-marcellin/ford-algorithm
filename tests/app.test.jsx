import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, within, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fake } from './fakeNetwork';
import { mount, dialog, waitSplash, addNode, addEdge } from './testkit';

vi.mock('vis-network/standalone/esm/vis-network', () => import('./fakeNetwork'));

beforeEach(() => { localStorage.clear(); document.documentElement.className = ''; fake.selNodes = []; fake.selEdges = []; });

describe('Application complète (vis-network simulé)', () => {
  it('construire un graphe, minimiser, trouver le chemin optimal', async () => {
    const user = userEvent.setup();
    mount();
    await waitSplash();
    for (const n of ['x1', 'x2', 'x3']) await addNode(user, n);
    expect(fake.instance.data.nodes.length).toBe(3);
    await addEdge(user, 1, 2, 4);
    await addEdge(user, 2, 3, 5);
    await addEdge(user, 1, 3, 20);
    await user.click(screen.getByRole('button', { name: /minimisation/i }));
    // tableau : 3 lignes dans la 1re passe (aucune mise à jour dans la 2e : lignes en plus)
    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('row').length).toBeGreaterThan(3);
    expect(screen.getByText(/mode actuel : minimisation/i)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /trouver le chemin optimal/i }));
    expect(await screen.findByText(/chemin optimal 1/i)).toBeTruthy();
    expect(screen.getByText(/valeur minimale : 9/i)).toBeTruthy();
    expect(document.body.textContent).toContain('x1');
  });

  it('erreurs claires : chemin optimal trop tôt, valeur invalide, circuit absorbant', async () => {
    const user = userEvent.setup();
    mount();
    await waitSplash();
    await user.click(screen.getByRole('button', { name: /minimisation/i }));
    expect(within(await screen.findByRole('dialog')).getByText(/aucun sommet/i)).toBeTruthy();
    await user.click(within(dialog()).getByRole('button', { name: /compris/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await addNode(user, 'x1'); await addNode(user, 'x2');
    await addEdge(user, 1, 2, 'abc');
    await user.click(screen.getByRole('button', { name: /maximisation/i }));
    expect(within(await screen.findByRole('dialog')).getByText(/sujet incorrect/i)).toBeTruthy();
    expect(within(dialog()).getByText(/x1 → x2/)).toBeTruthy();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    act(() => { fake.instance.data.edges.update(fake.instance.data.edges.get().map(e => ({ id: e.id, label: '3' }))); });
    await addEdge(user, 2, 1, 3);                       // circuit x1↔x2 de valeur +6 : absorbant en maximisation
    await user.click(screen.getByRole('button', { name: /maximisation/i }));
    expect(within(await screen.findByRole('dialog')).getByText(/circuit absorbant/i)).toBeTruthy();
  });

  it('thèmes clair / sombre / système, mémorisés', async () => {
    const user = userEvent.setup();
    mount();
    await user.click(screen.getByRole('radio', { name: /thème sombre/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('ford-theme')).toBe('dark');
    await user.click(screen.getByRole('radio', { name: /thème clair/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    await user.click(screen.getByRole('radio', { name: /thème système/i }));
    expect(localStorage.getItem('ford-theme')).toBe('system');
  });

  it('paramètres des sommets : appliquer, mémoriser, réinitialiser', async () => {
    const user = userEvent.setup();
    mount();
    await user.click(screen.getByRole('button', { name: /paramètres/i }));
    const d = await screen.findByRole('dialog');
    await user.click(within(d).getByRole('radio', { name: /rectangle/i }));
    await user.click(within(d).getByRole('button', { name: /appliquer/i }));
    await waitFor(() => expect(fake.instance.lastOptions?.nodes?.shape).toBe('box'));
    expect(JSON.parse(localStorage.getItem('ford-node-style')).shape).toBe('box');
    await user.click(screen.getByRole('button', { name: /style des sommets/i }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /réinitialiser/i }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem('ford-node-style')).shape).toBe('ellipse'));
  });

  it('supprimer un sommet supprime aussi ses chemins (ancien bug : chemins orphelins)', async () => {
    const user = userEvent.setup();
    mount();
    await waitSplash();
    for (const n of ['x1', 'x2', 'x3']) await addNode(user, n);
    await addEdge(user, 1, 2, 1); await addEdge(user, 2, 3, 1);
    fake.selNodes = [2];
    act(() => fake.instance.emit('select', {}));
    await user.click(screen.getByRole('button', { name: /supprimer la sélection/i }));
    expect(fake.instance.data.nodes.length).toBe(2);
    expect(fake.instance.data.edges.length).toBe(0);
  });
});

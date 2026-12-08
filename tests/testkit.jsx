import { render, screen, within, waitFor, act } from '@testing-library/react';
import { expect } from 'vitest';
import App from '../src/App';
import { ThemeProvider } from '../src/hooks/useTheme';
import { ToastProvider } from '../src/hooks/useToast';
import { fake } from './fakeNetwork';

export const mount = () => render(<ThemeProvider><ToastProvider><App /></ToastProvider></ThemeProvider>);
export const dialog = () => screen.getByRole('dialog');
export const waitSplash = () => waitFor(() => expect(screen.queryByRole('status', { name: /chargement/i })).toBeNull(), { timeout: 4000 });

export async function addNode(user, name) {
  await user.click(screen.getByRole('button', { name: /ajouter un sommet/i }));
  const input = await screen.findByRole('textbox', { name: /nom du sommet/i });
  await user.clear(input);
  if (name) await user.type(input, name);
  await user.click(within(dialog()).getByRole('button', { name: /^ajouter$/i }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}
export async function addEdge(user, from, to, value) {
  await user.click(screen.getByRole('button', { name: /ajouter un chemin/i }));
  const net = fake.instance;
  act(() => net.options.manipulation.addEdge({ from, to }, data => net.data.edges.add(data)));
  const input = await screen.findByRole('textbox', { name: /valeur du chemin/i });
  await user.type(input, String(value));
  await user.click(within(dialog()).getByRole('button', { name: /ajouter le chemin/i }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}
export async function closeDialog(user) {
  await user.click(within(dialog()).getByRole('button', { name: /compris|fermer/i }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

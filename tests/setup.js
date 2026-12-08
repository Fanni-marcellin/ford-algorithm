// Environnement de test (jsdom) : ce que le navigateur fournit et que jsdom n'implémente pas.
import { vi } from 'vitest';

window.matchMedia = window.matchMedia || (query => ({
  matches: false, media: query, onchange: null,
  addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
}));
HTMLCanvasElement.prototype.getContext = () => null;
window.scrollTo = () => {};
vi.mock('canvas-confetti', () => ({
  default: Object.assign(vi.fn(), { create: vi.fn(() => Object.assign(vi.fn(), { reset: vi.fn() })) }),
}));

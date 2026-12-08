import { vi } from 'vitest';

// vis-network dessine dans un <canvas> (absent de jsdom) : faux réseau qui expose la sélection et les options.
export const fake = { selNodes: [], selEdges: [], instance: null };

export class Network {
  constructor(container, data, options) {
    this.data = data; this.options = options; this.handlers = {}; fake.instance = this;
    this.addEdgeMode = vi.fn(() => { this.mode = 'addEdge'; });
    this.disableEditMode = vi.fn(() => { this.mode = null; });
    setTimeout(() => (this.handlers.afterDrawing || []).forEach(h => h()), 0);
  }
  once(ev, h) { (this.handlers[ev] ||= []).push(h); }
  on(ev, h) { (this.handlers[ev] ||= []).push(h); }
  emit(ev, p) { (this.handlers[ev] || []).forEach(h => h(p)); }
  setOptions(o) { this.lastOptions = o; }
  destroy() {} fit() {}
  getSelectedNodes() { return fake.selNodes; }
  getSelectedEdges() { return fake.selEdges; }
  getConnectedEdges(id) { return this.data.edges.get().filter(e => e.from === id || e.to === id).map(e => e.id); }
  unselectAll() { fake.selNodes = []; fake.selEdges = []; }
}

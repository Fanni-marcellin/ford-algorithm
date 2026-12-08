import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('vis-network') || id.includes('vis-data')) return 'vis';
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    env: { VITE_LOADING_SECONDS: '0.4' }, // écran de chargement abrégé pendant les tests
    setupFiles: ['./tests/setup.js'],
  },
});

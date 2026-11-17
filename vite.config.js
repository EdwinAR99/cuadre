import { defineConfig } from 'vite';

export default defineConfig({
  // Rutas relativas: necesarias dentro del WebView de Capacitor.
  base: './',
  build: {
    outDir: 'dist',
    target: 'es2020',
    chunkSizeWarningLimit: 600,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
});

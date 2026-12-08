import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// Versión única de la app; Android la toma del mismo archivo (android/app/build.gradle).
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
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

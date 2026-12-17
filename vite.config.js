import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// base './' : fonctionne à la fois pour GitHub Pages (sous-dossier) et pour Capacitor (file/https local).
export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: { target: 'es2020', chunkSizeWarningLimit: 800, rollupOptions: { input: 'game.html' } },
  server: { host: '127.0.0.1', port: 5173 },
});

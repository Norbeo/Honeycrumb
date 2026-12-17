// Publication GitHub Pages "depuis la branche main, dossier racine" : copie dist/ à la racine du dépôt (index.html + assets/).
// Usage : npm run deploy   (puis git add -A && git commit && git push)
import { cpSync, rmSync, existsSync } from 'node:fs';
if (!existsSync('dist/index.html')) { console.error('Lance d\'abord npm run build'); process.exit(1); }
rmSync('assets', { recursive: true, force: true });
cpSync('dist', '.', { recursive: true });
console.log('dist/ copié à la racine : index.html, assets/, privacy.html');

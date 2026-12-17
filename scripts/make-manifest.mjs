// Génère public/assets/manifest.json : liste des illustrations présentes (id = nom de fichier sans extension).
// Dépose simplement un PNG/WebP dans public/assets/ (ex. product_roll.png) : le jeu l'utilise à la place du dessin de secours.
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';
const dir = new URL('../public/assets/', import.meta.url);
mkdirSync(dir, { recursive: true });
const files = readdirSync(dir).filter((f) => /\.(png|webp|jpg)$/i.test(f)).sort();
const map = Object.fromEntries(files.map((f) => [f.replace(/\.[^.]+$/, ''), f]));
writeFileSync(new URL('manifest.json', dir), JSON.stringify({ images: map }, null, 2) + '\n');
console.log(`[assets] ${files.length} illustration(s) listée(s)`);

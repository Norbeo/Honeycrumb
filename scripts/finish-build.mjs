// Après vite build : la page du jeu s'appelle game.html (pour laisser index.html libre à la racine du dépôt) ; dist/ reçoit un index.html.
import { renameSync, existsSync } from 'node:fs';
if (existsSync('dist/game.html')) renameSync('dist/game.html', 'dist/index.html');

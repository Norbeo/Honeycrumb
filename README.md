# Honeycrumb 🥐

Jeu idle de gestion de boulangerie, style chibi chaleureux. HTML5 Canvas + Vite + Capacitor (Android d'abord, iOS ensuite).
Appli : `com.norbeo.honeycrumb` · dépôt cible : `Norbeo/honeycrumb`.

## Démarrage rapide
```bash
npm install
npm run dev        # navigateur, http://localhost:5173/game.html
npm test           # 12 tests unitaires (économie, sauvegarde, méta)
npm run e2e        # 25 vérifications Playwright (mobile 390x844 et 360x640, EN/FR)
npm run sim        # simulation d'économie 30 jours -> docs/BALANCE.md
npm run build      # dist/
npm run cap:sync   # build + copie vers android/ (Capacitor 9 : Node >= 24)
```
Playwright : `npx playwright install chromium` la première fois.

## Structure
- `src/data/content.js` : **tout l'équilibrage** (produits, salles, équipements, équipe, objectifs, prestige). À modifier ici, puis relancer `npm run sim`.
- `src/core/` : logique pure sans DOM (état, économie, méta). Testée.
- `src/render/` : scène Canvas (clients, particules) et chargement des images.
- `src/ui/` : interface DOM (HUD, panneaux, modales). `src/i18n/` : EN et FR.
- `src/services/` : plateforme, stockage, pubs (AdMob + UMP), achats (RevenueCat). Mocks sur le web.

## Ajouter les illustrations
Déposer des PNG nommés dans `public/assets/` (voir `docs/ART_LIST.md`), `npm run build` régénère le manifeste. Sans image, le jeu utilise ses dessins vectoriels. Découpe de planches : `python3 scripts/slice_sheet.py planche.png --names a,b,c --rows 2`.

## Monétisation (à configurer, voir docs/PUBLISHING.md)
Par défaut, **IDs de test Google** : aucune vraie pub, aucun vrai achat. Copier `.env.example` en `.env` et renseigner `VITE_*`, ou utiliser les secrets GitHub ci-dessous.

## CI GitHub Actions
- `ci.yml` : tests + build + e2e. `android.yml` : APK debug, et APK/AAB signés si les secrets existent.
- Secrets : `ADMOB_APP_ID`, `ADMOB_REWARDED_ANDROID`, `REVENUECAT_ANDROID_KEY`, `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` ; variable `PRIVACY_URL`.

## Publier le jeu (GitHub Pages, comme les autres jeux)
`npm run deploy` construit puis copie le jeu à la racine (`index.html`, `assets/`) ; commit + push sur `main`. Pages : Settings → Pages → Deploy from a branch → `main` / `/ (root)`. La source du jeu est dans `game.html` + `src/`.

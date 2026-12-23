# Procédure d'un passage (UNE planche, la première ligne non cochée de CANVA_QUEUE.md)
1. `generate-image` une seule fois : STYLE + contenu + FIN adaptée (CANVA_PROMPTS.md), référence MEDIA MAHejuL8RgE, format indiqué. Attendre 45 s, puis `get-generate-image-job`.
2. Contrôler l'aperçu : nombre de sujets, rien de coupé, pas de texte, style de la P01.
3. Pleine qualité : `get-assets` (dimensions) ; `read-design` DAHejpYFEt0 avec open_transaction ; `edit-design-v2` : `update_fill` si la page a la même taille, sinon `add_page` à la bonne taille, puis 2e appel avec page_index 2 : `add_image` sur `describe_page().page_id` et `remove_page` de l'ancienne ; commit ; `export-design` PNG aux dimensions réelles ; curl vers art-src/<fichier original>.
4. Découper : `scripts/slice_sheet.py` (personnages 360 px, objets et icônes 256, équipements et mobilier 320), regarder sur fond coloré. Un défaut de découpe se corrige dans le script, jamais par une génération. Décors : WebP largeur 1080 dans public/assets/, mesurer la ligne mur/sol pour BG_FLOOR (src/render/scene.js).
5. Copier dans /mnt/user-data/outputs/honeycrumb/, puis `device_commit_files` : original et découpes (sous-dossier decoupes) dans C:\Users\PC_Gamer\Downloads\RPG\Honeycrumb. PC injoignable : noter « à déposer », rattraper au passage suivant.
6. Cocher, noter l'ID, échecs à 0, `npm run deploy`, commit, push, reprogrammer dans 60 min.

Quota (« cooling down ») : ne rien relancer, compteur +1, reprogrammer dans 60 min (l'utilisateur veut une heure entre chaque essai, réussi ou non). Image ratée : jamais deux fois le même prompt ; le modifier une seule fois, sinon noter et passer à la suite. Refus de contenu ou crédits épuisés : s'arrêter et prévenir. « stop » de l'utilisateur : s'arrêter.

File terminée : ne plus reprogrammer. Intégrer mobilier (furn_*, table_*), icônes ui_*, icône Android et écran de démarrage (P17), remplacer les emojis, npm test, npm run deploy, npm run e2e, captures, push, vérifier GitHub Actions, bilan à l'utilisateur avec capture et images à refaire.

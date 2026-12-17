# Honeycrumb — liste des visuels et prompts Canva

**Statut : rien n'a été généré.** Aucune génération Canva tant que tu n'as pas écrit « Go ». Ensuite : **une seule image par « Go »**, jamais en chaîne, et on ne retente pas une approche qui a déjà échoué (si une planche rate, on ajuste la découpe/le fond localement avec `scripts/slice_sheet.py`, sans régénérer).

Le jeu fonctionne déjà sans aucune image (dessin vectoriel + emojis de secours). Chaque PNG déposé dans `public/assets/` est détecté automatiquement (`scripts/make-manifest.mjs`).

## Économie de crédits : le principe des planches

Au lieu de ~90 générations, on génère **11 planches** (plusieurs objets sur fond uni), puis `python3 scripts/slice_sheet.py <planche.png> --names a,b,c --rows N --height 256` les découpe en PNG transparents nommés (testé sur une planche synthétique : détection des objets, fond retiré, intérieurs blancs conservés). Le fond transparent vient de la découpe locale, pas de Canva → pas de crédit de « remove-background ».

## Bible de style (à coller au début de CHAQUE prompt)

> Cute chibi game art, cozy bakery theme. Big round heads (about 1/2 of body height), tiny bodies, large glossy dark-brown eyes with two white highlights, small blush circles on cheeks, tiny smile. Soft thick warm-brown outline (#6B4226), smooth cel shading with one soft shadow tone, no texture noise. Warm pastel palette: butter yellow #FFE08A, honey #F2A93B, strawberry pink #FF9EB5, cream #FFF4E0, mint #A8E6CF, sky #BFE3F5, cocoa #8A5A3C. Clean vector-like finish, high contrast against the background, centered objects with generous spacing so nothing touches. Plain flat pure white background (#FFFFFF), no shadows on the ground, no text, no watermark, no frame.

Règles communes : objets séparés par de grands espaces blancs, tous de même échelle dans une planche, vue de face (3/4 légère pour les objets), aucun texte, aucun logo, aucun personnage de licence existante.

## Ordre de priorité (les 4 premières planches rendent le jeu « joli » tout de suite)

| # | Planche | Contenu | Format | Découpe → fichiers |
|---|---|---|---|---|
| 1 | Produits A | 6 pâtisseries (roll, croissant, swirl, cupcake, macaron, scone) | 3:2 paysage, 2 lignes × 3 | `product_roll,product_croissant,product_swirl,product_cupcake,product_macaron,product_scone` (--rows 2) |
| 2 | Produits B | 6 pâtisseries (tart, eclair, waffle, layer, wedding, dream) | 3:2 paysage | `product_tart,product_eclair,product_waffle,product_layer,product_wedding,product_dream` (--rows 2) |
| 3 | Clients | 8 clients chibi variés | 16:9, 2 × 4 | `cust_01…cust_08` (--rows 2) |
| 4 | Boulangère | héroïne + invité doré | 1:1, 1 × 2 | `baker,golden` (--rows 1) |
| 5 | Équipe A | 6 employés (pip, maple, tobi, lila, gus, mina) | 3:2 | `staff_pip…staff_mina` (--rows 2) |
| 6 | Équipe B | 6 employés (rosa, theo, juno, auguste, celeste, bram) | 3:2 | `staff_rosa…staff_bram` (--rows 2) |
| 7 | Équipements A | 8 objets (comptoir + salon de thé) | 16:9, 2 × 4 | `equip_counter_0…3, equip_tea_0…3` (--rows 2) |
| 8 | Équipements B | 8 objets (terrasse + salle des fêtes) | 16:9, 2 × 4 | `equip_terrace_0…3, equip_hall_0…3` (--rows 2) |
| 9 | Icônes UI | pièce, miel, étoile, + 5 icônes de navigation | 16:9, 2 × 4 | `ui_coin,ui_honey,ui_star,nav_menu,nav_upgrades,nav_goals,nav_reno,nav_shop` (--rows 2) |
| 10 | Icônes de salles | 4 petites vignettes de salle | 1:1, 2 × 2 | `room_counter,room_tea,room_terrace,room_hall` (--rows 2) |
| 11–14 | Décors | 4 fonds de salle (**pas de planche** : 4 images portrait, une par « Go ») | 9:16 | `room_bg_counter,room_bg_tea,room_bg_terrace,room_bg_hall` (copie directe, sans découpe) |

Total : 10 planches + 4 décors = **14 générations** (une à la fois). Le jeu reste jouable à chaque étape.

Hors liste, pour la publication (plus tard, après « Go » séparés) : icône d'application 1024×1024, bannière Play Store 1024×500, 2 captures retravaillées (voir docs/PUBLISHING.md).

---

## Prompts (anglais, prêts à coller — préfixer avec la bible de style)

### 1 — Produits A
`[STYLE BIBLE] A sheet of 6 separate cute pastry characters-free food items, arranged in 2 rows of 3, each about the same size and far apart: (1) a butter bread roll, golden and glossy, (2) a flaky crescent croissant, (3) a cinnamon swirl bun with white icing, (4) a honey cupcake with a honey-drizzle swirl on top, (5) a pastel pink rose macaron with cream filling, (6) a scone with a dollop of red jam and cream. Each item has a tiny cute face (two dot eyes and a small smile) and blush circles.`

### 2 — Produits B
`[STYLE BIBLE] A sheet of 6 separate cute pastry items with tiny kawaii faces, 2 rows of 3, same size, far apart: (1) a strawberry tart with glossy red strawberries, (2) a chocolate éclair with shiny glaze, (3) a sunny round waffle with butter square and syrup, (4) a three-layer cake with pink frosting and a cherry, (5) a tall white tiered wedding cake with sugar flowers, (6) a magical "dream" cake: a star-topped golden dessert with sparkles and a tiny crown (original design).`

### 3 — Clients
`[STYLE BIBLE] A sheet of 8 different chibi customers standing, front view, 2 rows of 4, same scale, far apart: a kid with a cap, an old grandma with glasses and a shawl, a businessman with a tie and briefcase, a girl with twin tails and a backpack, a bearded grandpa with a cane, a student with headphones, a mum with a toddler on her hip, a young artist with a beret and scarf. Varied skin tones, hair colors and clothes, happy expressions, empty hands.`

### 4 — Boulangère
`[STYLE BIBLE] Two separate chibi characters side by side, front view, same height: (left) the baker heroine "Honey", a cheerful young woman with a big warm-brown bun, a white chef hat, a cream apron with a small honey-pot embroidery, holding a tray of fresh bread; (right) a "golden guest": an elegant chibi in a golden outfit and top hat with a soft golden glow and tiny sparkles around, confident smile.`

### 5 — Équipe A
`[STYLE BIBLE] A sheet of 6 different chibi bakery staff, front view, 2 rows of 3, same scale, far apart: Pip the apprentice baker (messy hair, flour on cheek, small paper hat), Maple the cashier (green visor, coin pouch), Tobi the delivery boy (cap, bicycle bag with baguettes), Lila the barista (hair bun, cocoa apron, holding a cup), Gus the pastry chef (tall hat, piping bag), Mina the waitress (ribbon in hair, tray with teacups).`

### 6 — Équipe B
`[STYLE BIBLE] A sheet of 6 different chibi bakery staff, front view, 2 rows of 3, same scale, far apart: Rosa the florist (flower crown, watering can), Theo the crêpe cook (small toque, spatula and pan), Juno the ice-cream girl (pastel apron, cone with 3 scoops), Chef Auguste the head chef (big white toque, curly mustache, arms crossed), Celeste the cake designer (star hairpin, decorating brush, cake stand), Bram the butler (small bow tie, white gloves, napkin on arm).`

### 7 — Équipements A
`[STYLE BIBLE] A sheet of 8 separate cozy bakery furnishing items, 2 rows of 4, same visual weight, far apart: copper oven with a warm glow, marble counter with a glass cake dome, string of fairy lights in a loop, golden vintage cash register; then a shelf-style collection of colorful teapots, a round table with a lace tablecloth and a teacup, a large ornate samovar, a small upright piano with sheet music (blank, no text).`

### 8 — Équipements B
`[STYLE BIBLE] A sheet of 8 separate cozy bakery items, 2 rows of 4, far apart: wooden flower boxes full of colorful blooms, striped pastel parasol with a small table, a crêpe griddle with a stack of crêpes, a little stone fountain with water sparkles; then a crystal chandelier, red velvet curtains tied with gold rope, a tiered cake-tower stand, a small royal stage with a red carpet and a tiny crown.`

### 9 — Icônes UI
`[STYLE BIBLE] A sheet of 8 separate square game UI icons, 2 rows of 4, thick outline, glossy: a golden coin with a small crumb emblem, a honey drop in an amber jar, a shiny pink star, a hamburger-style bakery menu (three rolled-bread lines), an upward arrow on a cake-slice (upgrades), a ribbon with a check mark (goals), a paintbrush and house (renovation), a shopping bag with a heart (shop). No text.`

### 10 — Icônes de salles
`[STYLE BIBLE] Four separate tiny cozy room vignettes shown as rounded-square icons, 2 rows of 2, far apart: a bakery front counter with a bread basket, a tea parlor with a teapot and cups, a garden terrace with a parasol and flowers, a celebration hall with a chandelier and a big cake.`

### 11 — Décors (4 générations séparées, 9:16, fond NON blanc)
Pas de bible « fond blanc » ici. Préfixe : `Cute chibi game background, cozy bakery, soft warm pastel palette, thick warm-brown outlines, cel shading, no characters, no text, empty floor area in the lower third for characters to stand on, wide front view, portrait.`
- `room_bg_counter` : `… a warm bakery front shop interior, wooden counter on the right, shelves of bread behind, warm sunrise window, cream and butter yellow walls.`
- `room_bg_tea` : `… an elegant tea parlor, pastel mint walls, round tables with lace cloths, big arched window with sky blue light, soft curtains.`
- `room_bg_terrace` : `… a sunny garden terrace, striped awnings, flower boxes, wrought-iron fence, green hedges and a bright sky.`
- `room_bg_hall` : `… a grand celebration hall, golden chandelier, velvet curtains, checkered floor, confetti and bunting, festive pink and gold tones.`

## Déroulement après ton « Go »

1. Tu écris « Go » → je génère **la planche 1 uniquement**, je la découpe, je te montre le résultat dans le jeu.
2. Tu écris « Go » → planche suivante, et ainsi de suite, dans l'ordre ci-dessus.
3. Si une planche donne un résultat inutilisable, je te propose un correctif local (découpe, seuil de fond) avant toute nouvelle génération.

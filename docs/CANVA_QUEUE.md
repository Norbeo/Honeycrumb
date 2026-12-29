# File Canva (une génération à la fois)

Essai autonome : OK (23 déc. 2026, 15 h 13).

Échecs d'affilée (quota) : 0. Page d'export : DAHejpYFEt0. Référence de style : MAHejuL8RgE.

| | N° | Format | Découpe (--rows ; noms) | Fichier original | ID Canva |
|---|---|---|---|---|---|
| [x] | P01 | 16:9 | 1 ; baker,golden,cust_01,cust_02 | P01_personnages.png | MAHejuL8RgE |
| [x] | P02 | 3:2 | 2 ; product_roll,product_croissant,product_swirl,product_cupcake,product_macaron,product_scone | P02_produits_A.png | MAHej0MG-O8 |
| [x] | P03 | 3:2 | 2 ; product_tart,product_eclair,product_waffle,product_layer,product_wedding,product_dream | P03_produits_B.png | MAHekAHquzM |
| [x] | P04 | 16:9 | 1 ; cust_03,cust_04,cust_05,cust_06,cust_07,cust_08,cust_02 | P04_clients_A.png | MAHekkkM3Zk |
| [x] | P05 | 16:9 | 1 ; cust_10,cust_11,cust_12,cust_13,cust_14,cust_15,cust_09 | P05_clients_B.png | MAHeky8zyvs |
| [x] | P06 | 16:9 | 1 ; staff_pip,staff_maple,staff_tobi,staff_lila,staff_gus,staff_mina | P06_equipe_A.png | MAHelFoTPvE |
| [x] | P07 | 16:9 | 1 ; staff_rosa,staff_theo,staff_juno,staff_auguste,staff_celeste,staff_bram | P07_equipe_B.png | MAHelf2FoJ4 |
| [x] | P08 | 16:9 | 2 ; equip_counter_0,equip_counter_1,equip_counter_2,equip_counter_3,equip_tea_0,equip_tea_1,equip_tea_2,equip_tea_3 | P08_equipements_A.png | MAHelvrRMUE |
| [x] | P09 | 16:9 | 2 ; equip_terrace_0,equip_terrace_1,equip_terrace_2,equip_terrace_3,equip_hall_0,equip_hall_1,equip_hall_2,equip_hall_3 | P09_equipements_B.png | MAHelymVbsM |
| [x] | P10 | 16:9 | 2 ; furn_counter,furn_tea,furn_terrace,furn_hall,table_counter,table_tea,table_terrace,table_hall | P10_mobilier.png | MAHemKTDq7g |
| [x] | P11 | 16:9 | 2 --square ; ui_coin,ui_honey,ui_star,nav_menu,nav_upgrades,nav_goals,nav_reno,nav_shop | P11_icones_A.png | MAHemQGQWKY |
| [x] | P12 | 4:3 | 3 --square ; ui_rush,ui_warp,ui_vip,ui_gift,ui_whisk,ui_crate,ui_trophy,ui_gear,room_counter,room_tea,room_terrace,room_hall | P12_icones_B.png | MAHemqs0n28 |
| [x] | P13 | 4:3 | décor room_bg_counter | P13_decor_comptoir.png | MAHem0jIAUk |
| [x] | P14 | 4:3 | décor room_bg_tea | P14_decor_salon.png | MAHenIBfwLA |
| [x] | P15 | 4:3 | décor room_bg_terrace | P15_decor_terrasse.png | MAHenVzOhLQ |
| [x] | P16 | 4:3 | décor room_bg_hall | P16_decor_fetes.png | MAHenhjMB3E |
| [x] | P17 | 1:1 | icône d'appli | P17_icone_appli.png | MAHen_AuM_k |
| [x] | P18 | 16:9 | bannière du Play Store | P18_banniere.png | MAHeoPKGIcc |
| [x] | P19 | 16:9 | 1 --seams --teal cust_16,cust_20 ; cust_16,cust_17,cust_18,cust_19,cust_20,cust_21,cust_22 | P19_clients_C.png | MAHeowUtoYY |
| [x] | P20 | 16:9 | 1 --seams --teal cust_24 ; cust_23,cust_24,cust_25,cust_26,cust_27,cust_28,cust_29 | P20_clients_D.png | MAHepLc9rhs |
| [x] | P21 | 16:9 | 1 --seams ; cust_30,cust_31,cust_32,cust_33,cust_34,cust_35,cust_36 | P21_clients_E.png | MAHepYqphB0 |
| [x] | P22 | 16:9 | 1 --seams ; cust_37,cust_38,cust_39,cust_40,cust_41,cust_42,cust_43 | P22_clients_F.png | MAHepg7ZyyM |
| [x] | P23 | 16:9 | 1 --seams --teal skin_strawberry,skin_bee --height 400 ; skin_strawberry,skin_bee,skin_sailor,skin_winter,skin_witch,skin_princess,skin_star (source nettoyée : P23_tenues_nettoyee.png) | P23_tenues.png | MAHfIYK3ZnA |
| [x] | P24 | 16:9 | 1 --seams --height 240 ; pet_cat,pet_bunny,pet_dog,pet_hedgehog,pet_hamster,pet_duck,pet_panda | P24_compagnons.png | MAHfIi0BkaU |

P20 à P22 (24 déc., demande « trop peu de clients différents ») : une par heure, références MAHejuL8RgE + MAHekkkM3Zk. Aucun bleu-vert, turquoise ni vert dans les tenues (se confond avec le fond). Découper avec --seams (sujets qui se frôlent) et --teal <noms> pour toute tenue verte ou bleu-vert. Enfants : ajouter leur nom dans CUST_H (src/render/scene.js), 49 à 50.

## À déposer sur le PC
- P24 : art-src/P24_compagnons.png + art-cut/pet_*.png
- Fiche du store refaite : store/FICHE.md, store/screens/fr et en (8 captures)

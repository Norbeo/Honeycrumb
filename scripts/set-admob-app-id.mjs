// Remplace l'ID d'application AdMob (Android) dans strings.xml à partir de la variable d'environnement ADMOB_APP_ID.
// Sans variable : ne fait rien (l'ID de test reste en place). Usage en CI : ADMOB_APP_ID=ca-app-pub-xxx~yyy node scripts/set-admob-app-id.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const id = process.env.ADMOB_APP_ID;
if (!id) { console.log('[admob] ADMOB_APP_ID absent : ID de test conservé'); process.exit(0); }
if (!/^ca-app-pub-\d{16}~\d{10}$/.test(id)) { console.error('[admob] format ADMOB_APP_ID invalide'); process.exit(1); }
const f = new URL('../android/app/src/main/res/values/strings.xml', import.meta.url);
const xml = readFileSync(f, 'utf8').replace(/(<string name="admob_app_id"[^>]*>)[^<]*(<\/string>)/, `$1${id}$2`);
writeFileSync(f, xml); console.log('[admob] ID d\'application mis à jour');

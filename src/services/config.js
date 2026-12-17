// Clés et identifiants publicitaires / achats. Par défaut : IDs de TEST (aucun revenu, aucun risque de compte suspendu).
// Pour la production, définir ces variables dans un fichier .env.production (voir .env.example) ou via les secrets CI.
const env = import.meta.env;
export const CONFIG = {
  // IDs de test officiels Google (rewarded vidéo)
  admobRewardedAndroid: env.VITE_ADMOB_REWARDED_ANDROID || 'ca-app-pub-3940256099942544/5224354917',
  admobRewardedIos: env.VITE_ADMOB_REWARDED_IOS || 'ca-app-pub-3940256099942544/1712485313',
  admobTesting: !env.VITE_ADMOB_REWARDED_ANDROID,
  revenuecatAndroid: env.VITE_REVENUECAT_ANDROID_KEY || '',
  revenuecatIos: env.VITE_REVENUECAT_IOS_KEY || '',
  privacyUrl: env.VITE_PRIVACY_URL || 'https://norbeo.github.io/honeycrumb/privacy.html',
  version: __APP_VERSION__,
};

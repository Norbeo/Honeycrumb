# Publication — liste de contrôle

**Important : le build contient des IDs de TEST (AdMob/RevenueCat). À remplacer avant toute publication, sinon aucune vraie pub ni vrai achat.**

1. **GitHub** : créer `Norbeo/honeycrumb`, pousser, activer Pages (source GitHub Actions), ajouter les secrets (voir README).
2. **AdMob** : créer l'app Android, un bloc *récompensé*, renseigner `ADMOB_APP_ID` et `ADMOB_REWARDED_ANDROID`. Créer le message de consentement (UMP/RGPD) dans AdMob → Confidentialité et messages. Ajouter `app-ads.txt` sur le site du développeur.
3. **RevenueCat** : projet + app Android, produits `honey_s`, `honey_m`, `honey_l` (consommables), `starter`, `golden_whisk` (non consommables), `vip_weekly`, `vip_monthly` (abonnements) ; entitlements `vip`, `starter`, `golden_whisk` ; clé publique dans `REVENUECAT_ANDROID_KEY`. Créer les mêmes produits dans Google Play Console.
4. **Signature** : générer un keystore, l'encoder en base64 dans `ANDROID_KEYSTORE_BASE64` + mots de passe/alias en secrets.
5. **Confidentialité** : renseigner l'email de contact dans `public/privacy.html`, l'héberger (Pages convient) et mettre l'URL dans la fiche Play et `PRIVACY_URL`. Remplir la section *Sécurité des données* (identifiant publicitaire, achats, données de diagnostic selon le SDK).
6. **Fiche Play** : icône 512, bannière 1024×500, 2 à 8 captures, description sans promesse de gains, classification du contenu, déclaration des pubs et achats intégrés. Compte développeur : vérifier les exigences de test (tests fermés) applicables à ton type de compte.
7. **Auto-entrepreneur (France)** : déclarer les revenus Google/AdMob/RevenueCat dans ton chiffre d'affaires ; vérifier TVA/seuils et fiscalité avec ton expert-comptable ou l'URSSAF.
8. **iOS (ensuite)** : `npm i @capacitor/ios`, `npx cap add ios`, compte Apple Developer, ATT (NSUserTrackingUsageDescription), produits App Store Connect, clé RevenueCat iOS, IDs AdMob iOS.
9. **À vérifier sur un vrai téléphone** : le build Gradle de l'APK n'a pas pu être exécuté dans cet environnement (pas de SDK Android) ; le workflow `android.yml` est la première vraie vérification.

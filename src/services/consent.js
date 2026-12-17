// Consentement RGPD via UMP (Google User Messaging Platform) — requis avant toute pub dans l'EEE/UK.
import { AdMob, AdmobConsentStatus } from '@capacitor-community/admob';
import { isNative, platform } from './platform.js';

let info = { canRequestAds: true, privacyOptionsRequired: false };

export async function initConsent() {
  if (!isNative) return info;
  try {
    let ci = await AdMob.requestConsentInfo();
    if (ci.isConsentFormAvailable && ci.status === AdmobConsentStatus.REQUIRED) ci = await AdMob.showConsentForm();
    info = {
      canRequestAds: ci.canRequestAds !== false,
      privacyOptionsRequired: ci.privacyOptionsRequirementStatus === 'REQUIRED',
    };
    if (platform === 'ios') { // ATT : demandé après l'UMP, seulement si l'état est encore indéterminé
      const att = await AdMob.trackingAuthorizationStatus();
      if (att.status === 'notDetermined') await AdMob.requestTrackingAuthorization();
    }
  } catch (e) { console.warn('[consent]', e); info = { canRequestAds: false, privacyOptionsRequired: false }; }
  return info;
}
export const consentInfo = () => info;
export async function showPrivacyOptions() {
  if (!isNative) return false;
  try { await AdMob.showPrivacyOptionsForm(); return true; } catch { return false; }
}

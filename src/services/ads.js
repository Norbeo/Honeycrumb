// Publicité récompensée. Sur le web (Pages / tests) : simulation d'une pub de 3 s, pour tester le flux complet.
import { AdMob, RewardAdPluginEvents } from '@capacitor-community/admob';
import { isNative, platform } from './platform.js';
import { CONFIG } from './config.js';
import { consentInfo } from './consent.js';
import { t } from '../i18n/index.js';

let ready = false;
const unitId = () => (platform === 'ios' ? CONFIG.admobRewardedIos : CONFIG.admobRewardedAndroid);

export async function initAds() {
  if (!isNative) { ready = true; return; }
  if (!consentInfo().canRequestAds) return;
  try {
    await AdMob.initialize({ initializeForTesting: CONFIG.admobTesting });
    ready = true;
  } catch (e) { console.warn('[ads] init', e); }
}
export const adsAvailable = () => ready;

/** Affiche une pub récompensée. Résout true si la récompense est acquise. */
export async function showRewarded() {
  if (!ready) return false;
  if (!isNative) return webSimulatedAd();
  let rewarded = false; const handles = [];
  try {
    await AdMob.prepareRewardVideoAd({ adId: unitId(), isTesting: CONFIG.admobTesting });
    handles.push(await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => { rewarded = true; }));
    const done = new Promise((res) => AdMob.addListener(RewardAdPluginEvents.Dismissed, res).then((h) => handles.push(h)));
    await AdMob.showRewardVideoAd();
    await Promise.race([done, new Promise((r) => setTimeout(r, 120000))]);
  } catch (e) { console.warn('[ads] show', e); return false; } finally { handles.forEach((h) => h.remove()); }
  return rewarded;
}

function webSimulatedAd() {
  return new Promise((resolve) => {
    const el = document.createElement('div'); el.className = 'ad-sim'; el.dataset.testid = 'ad-sim';
    el.innerHTML = `<div class="ad-sim-box"><b>${t('ad.sim.title')}</b><p>${t('ad.sim.body')}</p><div class="ad-bar"><i></i></div><button class="btn" disabled>${t('ad.sim.close')}</button></div>`;
    document.body.appendChild(el);
    const bar = el.querySelector('i'); const btn = el.querySelector('button');
    requestAnimationFrame(() => { bar.style.width = '100%'; });
    setTimeout(() => { btn.disabled = false; btn.dataset.testid = 'ad-close'; }, 3000);
    btn.onclick = () => { el.remove(); resolve(true); };
  });
}

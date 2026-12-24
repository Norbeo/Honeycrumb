// Achats intégrés et abonnement VIP via RevenueCat. Sur le web : boutique simulée (tests uniquement).
import { Purchases } from '@revenuecat/purchases-capacitor';
import { isNative, platform } from './platform.js';
import { CONFIG } from './config.js';

export const ENTITLEMENTS = { vip: 'vip', starter: 'starter', goldenWhisk: 'golden_whisk' };
let packages = new Map(); // productId -> package RevenueCat
let ready = false;

export async function initIap() {
  if (!isNative) { ready = true; return; }
  const apiKey = platform === 'ios' ? CONFIG.revenuecatIos : CONFIG.revenuecatAndroid;
  if (!apiKey) { console.warn('[iap] clé RevenueCat absente : boutique désactivée'); return; }
  try {
    await Purchases.configure({ apiKey });
    const offerings = await Purchases.getOfferings();
    const all = offerings.current?.availablePackages || [];
    packages = new Map(all.map((p) => [p.product.identifier.split(':')[0], p])); // Android : "vip_monthly:base" -> "vip_monthly"
    ready = true;
  } catch (e) { console.warn('[iap] init', e); }
}
export const iapAvailable = () => ready;

/** Prix localisé (chaîne du store), vide si la boutique ne le connaît pas. */
export function priceOf(id) { return packages.get(id)?.product.priceString || ''; }

function readEntitlements(ci) {
  const a = ci?.entitlements?.active || {};
  return { vip: !!a[ENTITLEMENTS.vip], starter: !!a[ENTITLEMENTS.starter], goldenWhisk: !!a[ENTITLEMENTS.goldenWhisk] };
}
export async function syncEntitlements() {
  if (!isNative || !ready) return null;
  try { const { customerInfo } = await Purchases.getCustomerInfo(); return readEntitlements(customerInfo); } catch { return null; }
}
export async function restore() {
  if (!isNative) return { ok: true, entitlements: null };
  try { const { customerInfo } = await Purchases.restorePurchases(); return { ok: true, entitlements: readEntitlements(customerInfo) }; } catch (e) { return { ok: false, error: String(e) }; }
}
/** Achat. Résout { ok, cancelled, transactionId, entitlements }. */
export async function purchase(id) {
  if (!isNative) return { ok: true, transactionId: `web-${id}-${Date.now()}`, entitlements: null, simulated: true };
  const pkg = packages.get(id);
  if (!pkg) return { ok: false, error: 'unavailable' };
  try {
    const res = await Purchases.purchasePackage({ aPackage: pkg });
    return { ok: true, transactionId: res.transaction?.transactionIdentifier || `${id}-${Date.now()}`, entitlements: readEntitlements(res.customerInfo) };
  } catch (e) { return { ok: false, cancelled: !!e?.userCancelled, error: String(e?.message || e) }; }
}

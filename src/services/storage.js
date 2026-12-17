// Sauvegarde : Capacitor Preferences sur mobile (plus fiable que localStorage), localStorage sur le web.
import { Preferences } from '@capacitor/preferences';
import { isNative } from './platform.js';

const KEY = 'honeycrumb.save.v1';

export async function loadRaw() {
  try {
    if (isNative) { const { value } = await Preferences.get({ key: KEY }); if (value) return value; }
    return localStorage.getItem(KEY);
  } catch { return null; }
}
export function saveRaw(json) {
  try { localStorage.setItem(KEY, json); } catch { /* quota ou mode privé */ }
  if (isNative) Preferences.set({ key: KEY, value: json }).catch(() => {});
}
export async function wipe() {
  try { localStorage.removeItem(KEY); } catch { /* */ }
  if (isNative) await Preferences.remove({ key: KEY }).catch(() => {});
}

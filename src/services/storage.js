// Sauvegarde : Capacitor Preferences sur mobile (plus fiable que localStorage), localStorage sur le web.
import { Preferences } from '@capacitor/preferences';
import { isNative } from './platform.js';

const KEY = 'honeycrumb.save.v1'; const BAK = 'honeycrumb.bak.v1';

/** Copie de secours : relue seulement si la sauvegarde principale est illisible. */
export async function loadBackup() {
  try { if (isNative) { const { value } = await Preferences.get({ key: BAK }); if (value) return value; } return localStorage.getItem(BAK); } catch { return null; }
}
export function saveBackup(json) {
  try { localStorage.setItem(BAK, json); } catch { /* */ }
  if (isNative) Preferences.set({ key: BAK, value: json }).catch(() => {});
}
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
  try { localStorage.removeItem(KEY); localStorage.removeItem(BAK); } catch { /* */ }
  if (isNative) { await Preferences.remove({ key: KEY }).catch(() => {}); await Preferences.remove({ key: BAK }).catch(() => {}); }
}

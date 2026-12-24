const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td'];
/** Formate un grand nombre : 1234 -> 1.23K, 5e9 -> 5.00B. */
export function fmt(n) {
  if (!Number.isFinite(n)) return '∞';
  if (n < 0) return '-' + fmt(-n);
  if (n < 1000) return n < 9.95 && n % 1 !== 0 ? n.toFixed(1) : String(Math.floor(n + 1e-9 + (n < 10 ? 0.05 : 0)));
  let e = Math.min(Math.floor(Math.log10(n) / 3), SUF.length - 1);
  let v = n / Math.pow(1000, e);
  if (v >= 999.5 && e < SUF.length - 1) { e++; v = n / Math.pow(1000, e); } // évite "1000K"
  return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUF[e];
}
export function fmtTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

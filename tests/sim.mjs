import { simulate, PROFILES } from './simlib.mjs';
import { fmt } from '../src/core/format.js';

const days = Number(process.argv[2] || 14);
const out = [];
for (const name of Object.keys(PROFILES)) {
  const { log, marks } = simulate(name, days);
  out.push(`### ${name} (${PROFILES[name].sessions} sessions x ${PROFILES[name].minutes} min)`);
  out.push('Jalons : ' + Object.entries(marks).map(([k, v]) => `${k}: J${v.day} (${v.play} min de jeu)`).join(' | '));
  out.push('| Jour | Jeu (min) | Revenus/s | Salles | Étoiles | Rénov. | Objectif | Succès | Miel |');
  out.push('|---|---|---|---|---|---|---|---|---|');
  for (const r of log) out.push(`| ${r.day} | ${r.playMin} | ${fmt(r.income)} | ${r.rooms} | ${fmt(r.stars)} | ${r.prestiges} | ${r.goal}/24 | ${r.ach} | ${r.honey} |`);
  out.push('');
}
console.log(out.join('\n'));

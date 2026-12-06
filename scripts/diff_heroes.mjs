// Compare current data/kso_heroes_merged.json with a previous snapshot; print ratings/skill/new-hero changes.
// Usage: node scripts/diff_heroes.mjs <old.json> <new.json>
import fs from 'node:fs';
const [a, b] = process.argv.slice(2).map(p => JSON.parse(fs.readFileSync(p)));
const A = Object.fromEntries(a.map(h => [h.id, h])), B = Object.fromEntries(b.map(h => [h.id, h]));
let n = 0; const say = s => { console.log(s); n++; };
for (const id of Object.keys(B)) {
  if (!A[id]) { say(`NEW hero: ${B[id].name} (Gen ${B[id].generation} ${B[id].rarity} ${B[id].type})`); continue; }
  for (const k of Object.keys(B[id].ratings ?? {})) if (A[id].ratings?.[k] !== B[id].ratings[k]) say(`RATING ${B[id].name}.${k}: ${A[id].ratings?.[k]} -> ${B[id].ratings[k]}`);
  const sk = h => JSON.stringify([h.conquest, h.expedition_skills, h.exclusive_gear]);
  if (sk(A[id]) !== sk(B[id])) say(`SKILLS changed: ${B[id].name}`);
  for (const f of ['one_line_strategy', 'strategic_summary', 'key_details']) if (JSON.stringify(A[id][f]) !== JSON.stringify(B[id][f])) say(`TEXT ${f} changed: ${B[id].name}`);
}
for (const id of Object.keys(A)) if (!B[id]) say(`REMOVED hero: ${A[id].name}`);
console.log(n ? `\n${n} change(s)` : 'No changes.');

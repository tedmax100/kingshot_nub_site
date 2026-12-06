// Scrape hero data from kingshotoptimizer.com (data ships inside its JS chunks).
// Usage: node scripts/scrape_kso_heroes.mjs   -> writes data/kso_*.json
// Polite: 1s delay between requests; personal reference use only (site: ai-train=no).
import fs from 'node:fs';
import vm from 'node:vm';

const BASE = 'https://kingshotoptimizer.com';
const UA = 'Mozilla/5.0 (personal-reference-scraper)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = async u => { const r = await fetch(u, { headers: { 'User-Agent': UA } }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); };

const html = await get(BASE + '/heroes/browse/');
await sleep(1000);
const browseChunk = html.match(/\/assets\/HeroesBrowsePage-[\w-]+\.js/)[0];
const browseJs = await get(BASE + browseChunk);
await sleep(1000);
const useHeroesName = browseJs.match(/useHeroes-[\w-]+\.js/)[0];
const useHeroes = await get(`${BASE}/assets/${useHeroesName}`);
await sleep(1000);
const heroDataName = useHeroes.match(/hero-data-[\w-]+\.js/)[0];
const heroData = await get(`${BASE}/assets/${heroDataName}`);

const mStart = heroData.indexOf('const e=');
const mEnd = heroData.indexOf('];export{', mStart);
const mech = vm.runInNewContext('(' + heroData.slice(mStart + 8, mEnd + 1) + ')');

const tStart = useHeroes.indexOf('const T=');
const tEnd = useHeroes.indexOf('}],Q=[', tStart);
const editorial = vm.runInNewContext('(' + useHeroes.slice(tStart + 8, tEnd + 2) + ')');
const qEnd = useHeroes.indexOf('}],', tEnd + 6);
const roles = vm.runInNewContext('(' + useHeroes.slice(tEnd + 5, qEnd + 2) + ')');
fs.writeFileSync('data/kso_rating_roles.json', JSON.stringify(roles, null, 2));

fs.writeFileSync('data/kso_hero_mechanics.json', JSON.stringify(mech, null, 2));
fs.writeFileSync('data/kso_hero_editorial.json', JSON.stringify(editorial, null, 2));
const byName = Object.fromEntries(editorial.map(h => [h.name, h]));
const merged = mech.map(m => ({ ...m, ...(byName[m.name] || {}) }));
fs.writeFileSync('data/kso_heroes_merged.json', JSON.stringify(merged, null, 2));
console.log({ mech: mech.length, editorial: editorial.length, merged: merged.length, chunks: [useHeroesName, heroDataName] });

// Generate the auto sections (skill-trait table + Gen 8+ heroes) into index.html and en.html.
// Markers: <!-- AUTO:hero-traits:start --> ... <!-- AUTO:hero-traits:end -->  (replaced on every run)
// Usage: node scripts/build_hero_tables.mjs   (after scripts/update_heroes.sh)
import fs from 'node:fs';
const KSO = JSON.parse(fs.readFileSync('data/kso_heroes_merged.json'));
const PREVIEW = fs.existsSync('data/gen9_preview_heroes.json') ? JSON.parse(fs.readFileSync('data/gen9_preview_heroes.json')).heroes : []; // kingshotguide.com preview (no site ratings)
const H = [...KSO, ...PREVIEW];
const T = JSON.parse(fs.readFileSync('data/hero_traits_curated.json'));
const ZD = JSON.parse(fs.readFileSync('data/skill_desc_zh.json'));
const ZH = { Amadeus:'阿瑪迪斯', Jabel:'潔貝爾', Helga:'海爾嘉', Saul:'索爾', Zoe:'佐伊', Hilde:'希爾德', Marlin:'瑪琳', Petra:'佩特拉', Jaeger:'耶格', Eric:'艾瑞克', Alcar:'阿爾卡', Rosa:'羅莎', Margot:'瑪歌', Vivian:'薇薇安', Thrud:'瑟魯德', 'Long Fei':'龍飛', Yang:'陽', Triton:'崔頓', Sophia:'索菲亞', 'Wee & Woo':'嗶嗶', Charles:'查爾斯', Ava:'艾娃' };
const TYPE = { zh: { Infantry:'步兵', Cavalry:'騎兵', Archer:'弓箭' }, en: { Infantry:'Infantry', Cavalry:'Cavalry', Archer:'Archer' } };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const last = a => a?.[a.length - 1];
const L = {
  zh: { h3t:'技能特性速查（征服／競技場，Lv5）', intro:'資料來源：kingshotoptimizer.com 技能文字（人工校對）。<strong>遊戲沒有公開技能冷卻（CD）數值</strong>，表中只列文字中明確寫出的持續時間與間隔。競技場為前排 2 + 後排 3，<strong>只吃征服技能</strong>（遠征技能不生效）。站方評分是站方<strong>人工評定</strong>的 1–5 星（5 = S 級、1 = D 級；對照同世代的其他選擇，不是公式算出），五個數字依序為：',
    cols:['英雄','範圍／目標','控場','保命／回復','其他特性','站方評分'], rl:['熊頭＝熊獵集結車頭','熊身＝熊獵車身（加入集結）','集頭＝PvP 集結車頭','駐防＝駐防車頭','競技＝競技場／征服'], g:'第',
    g8i:'以下由站方資料自動產生，尚未加入人工評價。遠征技能為 Lv5 數值；尚未翻譯的技能暫時顯示英文原文。', th:['英雄','兵種','站方評分','基礎數值','專武'], exp:'遠征技能', ew:'專武', wd:'專武技能' },
  en: { h3t:'Skill Trait Cheat-Sheet (Conquest / Arena, Lv5)', intro:'Source: kingshotoptimizer.com skill text (hand-checked). <strong>The game publishes no skill cooldown (CD) values</strong>; only durations/intervals stated in the skill text are listed. Arena is 2 front + 3 back and <strong>only Conquest skills apply</strong> (Expedition skills do not). Site ratings are the <strong>editorial</strong> 1–5 star grades (5 = S tier, 1 = D tier; judged against same-generation alternatives, not computed). The five numbers are, in order:',
    cols:['Hero','AoE / Targeting','Crowd Control','Survival / Heal','Other','Site Ratings'], rl:['Bear = Bear Hunt rally lead','BearJ = Bear Hunt joiner','Rally = PvP rally lead','Garr = garrison lead','Arena = Arena/Conquest'], g:'Gen ',
    g8i:'Generated automatically from site data; no hand-written tier yet. Expedition skill text is shown at Lv5.', th:['Hero','Type','Site Ratings','Base Stats','Sig Weapon'], exp:'Expedition skills', ew:'Sig Weapon', wd:'Widget skill' },
};
const RK = ['bear_lead','bear_joiner','pvp_rally_lead','pvp_garrison_lead','arena_conquest'];
const nameOf = (h, lang) => lang === 'zh' && ZH[h.name] ? `${ZH[h.name]} ${esc(h.name)}` : esc(h.name);
const cell = (arr, i) => (arr || []).map(e => `<span class="skill-name">${esc(i === 1 ? e[0] : e[0].replace('（專武）', ''))}</span>${i === 1 ? '：' : ': '}${esc(e[i])}`).join('<br>') || '—';
const RS = { zh: ['熊頭', '熊身', '集頭', '駐防', '競技'], en: ['Bear', 'BearJ', 'Rally', 'Garr', 'Arena'] };
const rate = (h, lang) => !h.ratings ? (lang === 'zh' ? '預覽・無站方評分' : 'preview · no site rating') : RK.map((k, i) => `<span style="white-space:nowrap">${RS[lang][i]}<strong>${h.ratings?.[k] ?? '–'}</strong></span>`).join(' ');
const skillText = (s, nums, lang) => fill(lang === 'zh' && ZD[s.name] ? ZD[s.name] : s.description, nums);
function fill(desc, nums) { return desc.replace(/%\{n(\d)\}/g, (_, i) => nums[i - 1] ?? '?').replace(/\s+/g, ' '); }
const expNums = s => { const v = []; for (const e of s.effects ?? []) { const a = e.proc_chance_upgrades ?? e.upgrades; if (a) v.push(last(a)); } return v; };
const conNums = s => [last(s.upgrades) ?? last(s.effects?.[0]?.upgrades), last(s.secondary?.upgrades) ?? last(s.effects?.[1]?.upgrades)];

function traitsBlock(lang) {
  const l = L[lang], i = lang === 'zh' ? 1 : 2;
  const heroes = H.filter(h => h.rarity === 'Mythic' && T[h.id]).sort((a, b) => a.generation - b.generation);
  const rows = heroes.map(h => { const t = T[h.id];
    return `<tr><td><strong>${nameOf(h, lang)}</strong><br><small>${l.g}${h.generation}${lang === 'zh' ? '代' : ''} · ${TYPE[lang][h.type]}</small></td><td>${cell(t.target, i)}</td><td>${cell(t.cc, i)}</td><td>${cell(t.sustain, i)}</td><td>${cell(t.special, i)}</td><td>${rate(h, lang)}</td></tr>`; });
  return `<h3 id="hero-traits">${l.h3t}</h3>
  <p>${l.intro} <br>${l.rl.join(' ／ ')}</p>
  <div class="table-wrap"><table>
    <thead><tr>${l.cols.map(c => `<th>${c}</th>`).join('')}</tr></thead>
    <tbody>
      ${rows.join('\n      ')}
    </tbody>
  </table></div>`;
}
function laterBlock(lang) {
  const l = L[lang]; const later = H.filter(h => h.generation >= 10 && h.rarity === 'Mythic'); // Gen 8 and 9 are hand-written in the pages
  if (!later.length) return '';
  const gens = [...new Set(later.map(h => h.generation))].sort();
  const rows = later.map(h => { const g = h.exclusive_gear;
    return `<tr><td><strong>${nameOf(h, lang)}</strong></td><td>${TYPE[lang][h.type]}</td><td>${rate(h, lang)}</td><td class="stat-cell"><span class="stat-arena">⚔️ ATK ${h.conquest.attack.toLocaleString('en-US')} · DEF ${h.conquest.defense.toLocaleString('en-US')} · HP ${h.conquest.health.toLocaleString('en-US')}</span><br><span class="stat-exp">🗺️ ${lang === 'zh' ? '攻/防' : 'ATK/DEF'} +${last(h.expedition_stats)}%</span></td><td>${g ? `${esc(g.name)} (${lang === 'zh' ? '致命性/生命' : 'Lethality/HP'} +${g.stats.troop_lethality}%)` : '—'}</td></tr>`; });
  const details = later.map(h => { const g = h.exclusive_gear; const ex = (h.expedition_skills || []).map(s => `<li><span class="skill-name">${esc(s.name)}</span>${lang === 'zh' ? '：' : ': '}${esc(skillText(s, expNums(s), lang))}</li>`).join('');
    const w = g?.expedition_skill ? `<li><span class="ew-tag">${l.ew}</span><span class="skill-name">${esc(g.expedition_skill.name)}</span>${lang === 'zh' ? '：' : ': '}${esc(skillText(g.expedition_skill, expNums(g.expedition_skill), lang))}</li>` : '';
    return `<details class="hero-detail"><summary>${nameOf(h, lang)} — ${l.exp}</summary><div class="detail-body"><ul>${ex}${w}</ul></div></details>`; });
  return `<h3 id="gen-later">${lang === 'zh' ? `第 ${gens.join('、')} 代英雄（資料自動產生）` : `Gen ${gens.join(', ')} Heroes (auto-generated)`}</h3>
  <p>${l.g8i}</p>
  <div class="table-wrap"><table>
    <thead><tr>${l.th.map(c => `<th>${c}</th>`).join('')}</tr></thead>
    <tbody>
      ${rows.join('\n      ')}
    </tbody>
  </table></div>
  ${details.join('\n  ')}`;
}
function patch(file, lang, anchor) {
  let html = fs.readFileSync(file, 'utf8');
  const block = `<!-- AUTO:hero-traits:start -->\n  ${laterBlock(lang)}\n\n  ${traitsBlock(lang)}\n  <!-- AUTO:hero-traits:end -->`;
  const re = /<!-- AUTO:hero-traits:start -->[\s\S]*?<!-- AUTO:hero-traits:end -->/;
  if (re.test(html)) html = html.replace(re, () => block);
  else { const idx = html.indexOf(anchor); if (idx < 0) throw new Error('anchor not found in ' + file); const hr = html.lastIndexOf('<hr />', idx); html = html.slice(0, hr) + block + '\n\n  ' + html.slice(hr); }
  fs.writeFileSync(file, html); console.log('patched', file);
}
patch('index.html', 'zh', '<!-- 二、零氪最佳策略 -->');
patch('en.html', 'en', '<!-- 2. Best F2P Strategy -->');

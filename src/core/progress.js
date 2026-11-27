// v1.116 PROGRESSION OVERHAUL (Trae's spec §1-3, §5, §13): clan mastery + awakenings for every clan, dojutsu evolution,
// tailed beast synchronization, element mastery, and safe one-time rewards. Pure data + logic on the real save (p).
// Every reward goes through claim(): it is marked on the save FIRST, then paid, so a reload or double-tap can never pay twice.
import { clanOff } from './clanOff.js';
import { CLANS, JUTSU, DOJUTSU, BEASTS, ELEMENTS, RANKS } from './data.js';
import { bus } from './events.js';
import { affXpMul } from './elementRoll.js'; // v1.120
import * as S from './state.js';

export const TIER_MUL = { Common: 1, Uncommon: 1.05, Rare: 1.1, Legendary: 1.2, Mythical: 1.35, Secret: 1.5, Celestial: 1.8 };
const tierOf = (c) => (CLANS[c] && CLANS[c].rarity) || 'Common';
const lvlFrom = (xp, T) => { let l = 1; for (let i = 0; i < T.length; i++) if (xp >= T[i]) l = i + 1; return l; };
const pct = (xp, T) => { const l = lvlFrom(xp, T); const a = T[l - 1], b = T[l]; return b == null ? 1 : (xp - a) / (b - a); };

// ---------- one-time rewards ----------
export function claim(p, key, pay) {
  p.claimed = p.claimed || {}; if (p.claimed[key]) return false;
  p.claimed[key] = Date.now(); // mark first …
  try { pay && pay(); } catch (e) { console.warn('reward', key, e); } // … then pay
  bus.emit('stats'); bus.emit('ryo'); return true;
}
function payR(p, r = {}) {
  if (r.ryo) { p.ryo += r.ryo; bus.emit('ryo'); }
  if (r.xp) S.addXp(p, r.xp, 'progress');
  if (r.title) giveTitle(p, r.title);
  if (r.item) S.addItem(p, r.item, r.n || 1);
}
export function giveTitle(p, t) { p.titlesOwned = p.titlesOwned || []; if (!p.titlesOwned.includes(t)) { p.titlesOwned.push(t); bus.emit('toast', { text: `🏷 New title: "${t}" (pick it in Stats)`, kind: 'good' }); } }
const rw = (r) => [r.ryo ? `💰 ${r.ryo}` : '', r.xp ? `${r.xp} XP` : '', r.title ? `title "${r.title}"` : ''].filter(Boolean).join(' · ');
export { rw as rewardText };

// ---------- element of a jutsu ----------
const NAT = { 'Fire Release': 'fire', 'Water Release': 'water', 'Wind Release': 'wind', 'Earth Release': 'earth', 'Lightning Release': 'lightning', 'Yin Release': 'yin', Yin: 'yin', 'Wood Release': 'earth', 'Ice Release': 'water', 'Lava Release': 'fire', 'Storm Release': 'lightning' };
export function elementOf(id) { const j = JUTSU[id]; if (!j) return null; if (j.element && ELEMENTS[j.element]) return j.element; return NAT[j.nature] || null; }

// ---------- generated techniques (clan, element, eye, beast) ----------
// shape = how it plays (game/progressFx.js): bolt, beam, nova, dash, rain, bind, heal, ward, clone, vortex
const SHAPE_TXT = { bolt: 'Fire a charged blast that explodes on impact', beam: 'A piercing wave that cuts through every enemy in a line', nova: 'A burst of power that blasts every enemy around you', dash: 'Dash through enemies with a heavy strike', rain: 'Strikes rain down on every enemy near you', bind: 'Restrain every enemy near you, stunning them', heal: 'Restore 30% of your health and strike enemies close by', ward: 'Raise a barrier: take 40% less damage for 6 s and shatter enemy projectiles', clone: 'Clones burst out and strike the nearest enemies', vortex: 'Pull enemies into a vortex, then detonate it' };
const SHAPE_STAT = { bolt: [46, 26, 5], beam: [38, 24, 5], nova: [44, 32, 8], dash: [52, 24, 6], rain: [30, 36, 10], bind: [16, 30, 11], heal: [20, 34, 14], ward: [10, 28, 14], clone: [26, 32, 9], vortex: [40, 36, 10] };
export function tech(id, name, shape, color, opts) {
  const [pw, cost, cd] = SHAPE_STAT[shape]; const m = opts.mul || 1;
  const j = { id, name, shape, color, power: Math.round(pw * m), cost: Math.round(cost * (opts.costMul || 1)), cooldown: Math.round(cd * (opts.cdMul || 1)), icon: opts.icon || '✦', nature: opts.nature || (opts.element ? ELEMENTS[opts.element].name : 'Chakra'), type: opts.type || 'Clan', element: opts.element || null, gen: true, ...opts.extra };
  j.desc = `${opts.lead ? opts.lead + ' ' : ''}${SHAPE_TXT[shape]}${j.power ? ` (${j.power} power)` : ''}.${opts.tail ? ' ' + opts.tail : ''}`;
  JUTSU[id] = j; return id;
}

// ---------- 1. CLAN PROGRESSION ----------
// [technique 1 + shape, technique 2 + shape, (Mythical+) technique 3 + shape, awakening, ultimate + shape, element, icon]
const CT = {
  uchiha: ['Great Fireball Barrage:bolt', 'Crow Genjutsu:bind', 'Izanagi Step:dash', 'Will of the Uchiha', 'Susanoo:ward', 'fire', '🔥'],
  hyuga: ['Vacuum Palm:beam', 'Sixty-Four Palms:dash', '', 'All-Seeing Byakugan', 'Eight Trigrams Mountain Crusher:nova', '', '👁'],
  uzumaki: ['Adamantine Sealing Chains:bind', 'Barrier Seal:ward', '', 'Uzumaki Life Force', 'Thousand Chain Seal:bind', '', '⛓'],
  nara: ['Shadow Sewing:beam', 'Shadow Neck Bind:bind', '', 'Shadow Strategist', 'Shadow Imitation: Total Control:bind', 'yin', '🌑'],
  senju: ['Wood Spike Eruption:rain', 'Healing Wood:heal', '', 'Senju Lineage', 'Deep Forest Emergence:rain', 'earth', '🌳'],
  kaguya: ['Bone Bullets:bolt', 'Willow Dance:dash', '', 'Dead Bone Pulse', 'Dance of the Seedling Fern:rain', '', '🦴'],
  kaze: ['Gale Palm:beam', 'Tailwind Strike:dash', '', 'Eye of the Storm', 'Vacuum Typhoon:vortex', 'wind', '🌪'],
  mori: ['Root Snare:bind', 'Thorn Bloom:nova', '', 'Heart of the Forest', 'Great Root Prison:bind', 'earth', '🌿'],
  tetsu: ['Earth Armor:ward', 'Stone Fist Rush:dash', '', 'Iron Mountain', 'Tectonic Crush:rain', 'earth', '🪨'],
  hoshino: ['Chakra Pulse:nova', 'Star Needle:bolt', '', 'Star Sense', 'Falling Stars:rain', '', '✨'],
  raiko: ['Lightning Dash:dash', 'Thunder Shockwave:nova', '', 'Storm Body', "Raijin's Judgment:rain", 'lightning', '⚡'],
  kuro: ['Shadow Clone Strike:clone', 'Shadow Binding:bind', '', 'Night Walker', 'Hundred Shadows:clone', 'yin', '🕶'],
  shirogane: ['Ice Mirror:ward', 'Frost Lance:beam', '', 'Silver Winter', 'Absolute Zero:nova', 'water', '❄'],
  arashi: ['Storm Lance:beam', 'Cyclone Strike:vortex', '', 'Tempest Born', 'Thunderstorm Cataclysm:rain', 'lightning', '🌩'],
  tsukino: ['Moon Illusion:bind', 'Lunar Crescent:beam', '', 'Full Moon', 'Eclipse Dream:vortex', 'yin', '🌙'],
  ryujin: ['Dragon Fang:dash', 'Dragon Breath:beam', '', 'Dragon Heart', 'Heavenly Dragon Ascension:nova', 'fire', '🐉'],
  amateru: ['Solar Flare:nova', 'Healing Sunlight:heal', '', 'Radiant Sun', "Sun Goddess's Wrath:rain", 'fire', '☀'],
  ketsuryu: ['Blood Lance:beam', 'Crimson Regeneration:heal', '', 'Blood Moon', 'Sea of Blood:vortex', '', '🩸'],
  petal: ['Petal Storm:vortex', 'Blossom Prison:bind', 'Eternal Bloom:heal', 'Divine Blossom', 'Thousand Petal Catastrophe:rain', 'earth', '🌸'],
  venture: ['Rift Step:dash', 'Dimension Crush:nova', 'Void Barrier:ward', 'Infinite Rift', 'Worldbreaker:beam', '', '🌀'],
  akimichi: ['Human Boulder:dash', 'Partial Expansion:nova', '', 'Calorie Control', 'Super Expansion Slam:rain', '', '🍖'],
  inuzuka: ['Fang Over Fang:dash', 'Beast Mimicry:ward', '', 'Wild Pack', 'Tunneling Fang Storm:clone', '', '🐺'],
  aburame: ['Insect Swarm:vortex', 'Chakra Drain Bugs:bind', '', 'Hive Mind', 'Insect Sphere:nova', '', '🐞'],
  sarutobi: ['Ash Pile Burning:nova', 'Fire Dragon Bullet:bolt', '', 'Will of Fire', 'Monkey King Staff Smash:rain', 'fire', '🐒'],
  hozuki: ['Water Gun:bolt', 'Hydrification:ward', '', 'Great Water Arm', 'Giant Water Wave:beam', 'water', '💧'],
  yuki: ['Ice Needles:rain', 'Frozen Prison:bind', '', 'Crystal Ice Mirrors', 'Black Ice Dragon:beam', 'water', '🧊'],
  fuma: ['Windmill Shuriken:bolt', 'Wire Trap:bind', '', 'Weapon Master', 'Thousand Blade Storm:rain', 'wind', '✴'],
  otsutsuki: ['Truth-Seeking Orb:bolt', 'Chakra Absorption:ward', 'Amenominaka:vortex', 'Divine Chakra', 'Heavenly Dimension:nova', 'yin', '🌕'],
  karma: ['Chakra Absorption:ward', 'Space-Time Portal:dash', 'Karma Seal Pulse:nova', 'Karma Seal', 'Complete Karma Awakening:beam', '', '♾'],
  shiba: ['Spirit Cannon:bolt', 'Flash Burst:dash', '', 'Spiritual Overflow', 'Fireworks Barrage:rain', 'fire', '🎆'],
  kuchiki: ['Senbonzakura Petals:vortex', 'Flash Step Slash:dash', '', 'Bankai', 'Thousand Cherry Blossoms:rain', '', '🗡'],
  shihoin: ['Shunko:nova', 'Flash Step:dash', '', 'Flash Goddess', 'Shunko: Raijin Senki:rain', 'lightning', '💨'],
  shihoinroyal: ['Lightning Shunko:nova', 'Royal Flash:dash', '', 'Royal Lightning', 'Thunder God Descends:beam', 'lightning', '👑'],
  kurosaki: ['Getsuga Tensho:beam', 'Hollow Cero:bolt', 'Quincy Arrow:bolt', 'True Hybrid Form', 'Combined Spiritual Release:nova', '', '⚔'],
  ishida: ['Heilig Pfeil:rain', 'Blut Vene:ward', 'Seele Schneider:dash', 'Blut Arterie', 'Vollständig:rain', '', '🏹'],
  royalsoul: ['Spiritual Pressure:bind', 'Royal Edict:beam', 'Soul Crown:nova', 'Royal Spiritual Authority', 'Royal Awakening:nova', '', '👑'],
};
// Clan mastery levels 1-10. XP from fighting as the clan, clan techniques, clan missions and bosses.
export const CLAN_XP = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
export const CLAN_UNLOCK = [3, 6, 8]; // technique 1 at mastery 3, technique 2 at 6, technique 3 (Mythical) at 8
export const CLAN_TECH = {}; // clan -> { techs: [ids], ult, awakening }
for (const [cid, row] of Object.entries(CT)) {
  const c = CLANS[cid]; if (!c) continue; const m = TIER_MUL[tierOf(cid)] || 1; const el = row[5] || null; const col = c.color;
  const mk = (s, k, mul, extra) => { if (!s) return null; const [n, sh] = s.split(':').length > 2 ? [s.slice(0, s.lastIndexOf(':')), s.slice(s.lastIndexOf(':') + 1)] : s.split(':');
    return tech(`cl_${cid}_${k}`, n, sh, col, { mul: m * mul, element: el, icon: row[6], clan: cid, lead: `${c.name} technique:`, extra: { clan: cid, ...(extra || {}) } }); };
  const techs = [mk(row[0], 1, 1), mk(row[1], 2, 1.15), mk(row[2], 3, 1.3)].filter(Boolean);
  const ult = mk(row[4], 'u', 2.1, { ult: true }); JUTSU[ult].cooldown = Math.round(JUTSU[ult].cooldown * 2.2); JUTSU[ult].cost = Math.round(JUTSU[ult].cost * 1.6); JUTSU[ult].desc = `${c.name} ULTIMATE (needs the ${row[3]} awakening): ` + JUTSU[ult].desc.replace(/^.*?technique: /, '');
  CLAN_TECH[cid] = { techs, ult, awakening: row[3] };
}
// Awakening requirements by rarity (spec: special requirements for Legendary, Secret and Mythical clans).
const AWAKE_REQ = {
  Common: { mastery: 5, level: 10 }, Uncommon: { mastery: 5, level: 12 }, Rare: { mastery: 6, level: 15 },
  Legendary: { mastery: 7, level: 20, boss: 2 }, Mythical: { mastery: 8, level: 25, boss: 3, rank: 'Jonin', jm: 5 },
};
export function cpOf(p, cid = p.clan) { p.cp = p.cp || {}; return p.cp[cid] = p.cp[cid] || { xp: 0, kills: 0, casts: 0, boss: 0, done: [], awake: false }; }
export function clanLevel(p, cid = p.clan) { return lvlFrom(cpOf(p, cid).xp, CLAN_XP); }
export function clanInfo(p, cid = p.clan) {
  const c = CLANS[cid], cp = cpOf(p, cid), lvl = lvlFrom(cp.xp, CLAN_XP), t = tierOf(cid);
  return { c, cp, lvl, pct: pct(cp.xp, CLAN_XP), next: CLAN_XP[lvl] ?? null, tier: t, mul: TIER_MUL[t] || 1, tech: CLAN_TECH[cid] || null, awake: clanAwake(p, cid) };
}
// Rin / Vex / Ryukami keep their own awakening paths (Divine Origin, God of the Void, God of the Celestial Realm).
export function clanAwake(p, cid = p.clan) {
  if (cid === 'rin') return !!(p.rin && p.rin.origin); if (cid === 'vex') return !!(p.vex && p.vex.awake); if (cid === 'celestial') return !!(p.cel && p.cel.god);
  if (CLANS[cid] && CLANS[cid].ck) return !!(p.ck && p.ck[cid] && p.ck[cid].awake); // v1.118 clan pack: awakened through its own mission chain
  return !!cpOf(p, cid).awake;
}
export function clanMissions(cid) {
  const c = CLANS[cid]; if (!c || !CLAN_TECH[cid]) return []; const t = tierOf(cid); const first = String(c.abilities || '').split(/[,.]/)[0].trim().toLowerCase() || 'clan arts';
  const L = [
    { id: 'c1', name: `The ${c.name} Way`, desc: `Use your clan techniques (${JUTSU[c.signature] ? JUTSU[c.signature].name : 'signature'} and every ${c.name} technique) 20 times: prove your ${first}.`, key: 'casts', n: 20, r: { ryo: 250, xp: 600, cxp: 120 } },
    { id: 'c2', name: `${c.name} Hunt`, desc: `Defeat 25 enemies as a ${c.name}.`, key: 'kills', n: 25, r: { ryo: 400, xp: 1050, cxp: 160 } },
    { id: 'c3', name: `The Elders' Test`, desc: `Defeat a boss (Kurogane, a bounty or an exam examiner counts) while carrying the ${c.name} blood.`, key: 'boss', n: 1, r: { ryo: 600, xp: 1500, cxp: 220 } },
  ];
  if (t === 'Legendary' || t === 'Mythical') L.push({ id: 'c4', name: `Legacy of the ${c.name}`, desc: `Defeat ${t === 'Mythical' ? 8 : 4} bosses as a ${c.name}. Legendary bloodlines answer only to proven strength.`, key: 'boss', n: t === 'Mythical' ? 8 : 4, r: { ryo: 1200, xp: 3150, cxp: 300 } });
  if (t === 'Mythical') L.push({ id: 'c5', name: `${c.name} Mastery Rite`, desc: `Defeat 120 enemies as a ${c.name}. Mythical blood demands mastery, not luck.`, key: 'kills', n: 120, r: { ryo: 2000, xp: 6000, cxp: 400 } });
  return L;
}
export function checkClanMissions(p) { for (const k of ['casts', 'kills', 'boss']) clanEvent(p, k, 0); }
export function awakeReqs(p, cid = p.clan) {
  if (CLANS[cid] && CLANS[cid].ck) { const R = AWAKE_REQ[tierOf(cid)]; const ci = clanInfo(p, cid); const k = (p.ck && p.ck[cid]) || {}; const out = [[`Clan mastery ${R.mastery}`, ci.lvl >= R.mastery], [`Level ${R.level}`, p.level >= R.level], ['Clan mission chain complete', !!k.chainDone]]; // v1.118
    if (R.boss) out.push([`${R.boss} bosses defeated as a ${CLANS[cid].name}`, (k.boss || 0) >= R.boss]); if (cid === 'toji') out.push(['Body Mastery 7', ci.lvl >= 7]); return out; }
  if (cid === p.clan) checkClanMissions(p); const t = tierOf(cid); const R = AWAKE_REQ[t]; if (!R) return null; const ci = clanInfo(p, cid); const ms = clanMissions(cid);
  const out = [[`Clan mastery ${R.mastery}`, ci.lvl >= R.mastery], [`Level ${R.level}`, p.level >= R.level], [`All ${ms.length} clan missions`, ms.every(m => ci.cp.done.includes(m.id))]];
  if (R.boss) out.push([`${R.boss} bosses defeated as a ${CLANS[cid].name}`, ci.cp.boss >= R.boss]);
  if (R.rank) out.push([`Rank ${R.rank} or higher`, S.rankIndex(S.rankOf(p)) >= S.rankIndex(R.rank)]);
  if (R.jm) { const ids = [CLANS[cid].signature, ...(CLAN_TECH[cid] ? CLAN_TECH[cid].techs : [])]; out.push([`A ${CLANS[cid].name} technique at jutsu mastery ${R.jm}`, ids.some(j => S.masteryOf(p, j).lvl >= R.jm)]); }
  return out;
}
function unlockJ(p, id) { if (!id || !JUTSU[id]) return false; p.unlocked = p.unlocked || []; if (p.unlocked.includes(id)) return false; p.unlocked.push(id); bus.emit('abilityUnlock', { id }); bus.emit('toast', { text: `${JUTSU[id].icon} New technique: ${JUTSU[id].name}! Equip it in Jutsu.`, kind: 'good' }); return true; }
export function addClanXp(p, n, cid = p.clan) {
  if (!CLANS[cid]) return; const cp = cpOf(p, cid); const before = lvlFrom(cp.xp, CLAN_XP); cp.xp = Math.min(CLAN_XP[CLAN_XP.length - 1], cp.xp + n); const after = lvlFrom(cp.xp, CLAN_XP);
  if (after > before) { bus.emit('toast', { text: `🏯 ${CLANS[cid].name} clan mastery Lv ${after}${after === 10 ? ' · MAX' : ''}`, kind: 'good' }); bus.emit('clanLevel', { clan: cid, lvl: after });
    if (after === 10) claim(p, `cm10_${cid}`, () => payR(p, { ryo: 2500, xp: 3000, title: `${CLANS[cid].name} Master` })); }
  syncClanUnlocks(p, cid);
}
export function syncClanUnlocks(p, cid = p.clan) {
  const T = CLAN_TECH[cid]; if (!T || cid !== p.clan) return; const lvl = clanLevel(p, cid);
  T.techs.forEach((id, i) => { if (lvl >= CLAN_UNLOCK[i]) unlockJ(p, id); });
  if (clanAwake(p, cid)) unlockJ(p, T.ult);
  if (cid === 'uchiha' && lvl >= 2) grantEyeNat(p, 'sharingan', 1, 'Your Sharingan awakens (Uchiha clan mastery 2)');
  if (cid === 'hyuga' && lvl >= 2) grantEyeNat(p, 'byakugan', 1, 'The Byakugan opens (Hyuga clan mastery 2)');
  if (cid === 'otsutsuki' && lvl >= 3) grantEyeNat(p, 'byakugan', 1, 'Otsutsuki blood opens the Byakugan (clan mastery 3)');
  if (cid === 'ketsuryu' && lvl >= 4) grantEyeNat(p, 'ketsuryugan', 1, 'The Ketsuryugan bleeds red (Ketsuryu clan mastery 4)');
}
function clanEvent(p, key, n = 1) {
  const cid = p.clan; if (!CLAN_TECH[cid] || clanOff(cid)) return; const cp = cpOf(p, cid); cp[key] = (cp[key] || 0) + n; // owner Clans switch: clan missions pause while the clan is off (kill-count fix: this comment used to sit before the cp line and commented it out, so every kill threw 'cp is not defined')
  for (const m of clanMissions(cid)) if (m.key === key && !cp.done.includes(m.id) && cp[key] >= m.n) {
    cp.done.push(m.id); claim(p, `cmis_${cid}_${m.id}`, () => { payR(p, m.r); addClanXp(p, m.r.cxp, cid); });
    bus.emit('toast', { text: `🏯 Clan mission complete: ${m.name} (${rw(m.r)})`, kind: 'good' }); bus.emit('mission', { type: 'complete', mission: { name: m.name } });
  }
}
export function awakenClan(p, cid = p.clan) {
  if (clanAwake(p, cid)) return 'Already awakened'; const rq = awakeReqs(p, cid); if (!rq) return 'This bloodline awakens through its own trials';
  const miss = rq.filter(r => !r[1]); if (miss.length) return 'Still needed: ' + miss.map(r => r[0]).join(', ');
  return forceAwaken(p, cid);
}
export function forceAwaken(p, cid = p.clan) {
  if (!CLAN_TECH[cid]) return 'This bloodline awakens through its own trials'; const cp = cpOf(p, cid); cp.awake = true; cp.awakeAt = Date.now();
  const T = CLAN_TECH[cid]; claim(p, `cawk_${cid}`, () => payR(p, { ryo: Math.round(1500 * (TIER_MUL[tierOf(cid)] || 1)), xp: Math.round(4000 * (TIER_MUL[tierOf(cid)] || 1)), title: T.awakening }));
  syncClanUnlocks(p, cid); bus.emit('clanAwaken', { clan: cid, name: T.awakening }); bus.emit('stats'); return `${CLANS[cid].name} awakened: ${T.awakening}`;
}
// stat bonuses from clan mastery + awakening (scaled by rarity, so rarer bloodlines stay stronger)
export function clanBonus(p) {
  const cid = p.clan; if (!CLANS[cid]) return { dmg: 1, hp: 1, regen: 1 }; const lvl = clanLevel(p, cid); const m = TIER_MUL[tierOf(cid)] || 1;
  let dmg = 1 + 0.015 * (lvl - 1) * m, hp = 1 + 0.015 * (lvl - 1) * m, regen = 1;
  if ((CLAN_TECH[cid] || (CLANS[cid] && CLANS[cid].ck)) && clanAwake(p, cid)) { dmg *= 1 + 0.1 * m; hp *= 1 + 0.1 * m; regen = 1 + 0.15 * m; }
  return { dmg, hp, regen };
}

// ---------- 2. DOJUTSU EVOLUTION ----------
export const EYE_XP = [0, 120, 300, 600];
// each step: eye + stage it reaches; req keys: own (eye id at stage), lvl, xp (eye xp on `on`), boss (bosses since owning `on`), clan (one of), cm (clan mastery), awake (clan awakened), sage
export const EVOS = [
  { id: 'sh2', eye: 'sharingan', st: 2, name: 'Sharingan · 2 tomoe', on: 'sharingan', req: { own: ['sharingan', 1], xp: 120, lvl: 8 }, fx: 'A second tomoe: more crit, longer evade slow-motion.' },
  { id: 'sh3', eye: 'sharingan', st: 3, name: 'Sharingan · 3 tomoe', on: 'sharingan', req: { own: ['sharingan', 2], xp: 300, lvl: 14 }, fx: 'Full Sharingan: unlocks Sharingan Genjutsu.', grant: ['genjutsu'] },
  { id: 'ms', eye: 'mangekyo', st: 1, name: 'Mangekyo Sharingan awakening', on: 'sharingan', req: { own: ['sharingan', 3], xp: 600, lvl: 20, boss: 3 }, fx: 'Pinwheel eyes. Unlocks Black Flame.' },
  { id: 'ems', eye: 'eternal', st: 1, name: 'Eternal Mangekyo evolution', on: 'mangekyo', req: { own: ['mangekyo', 1], xp: 500, lvl: 30, boss: 6 }, fx: 'The Mangekyo never dims. Unlocks Blaze Release: Kagutsuchi.' },
  { id: 'rg', eye: 'rinnegan', st: 1, name: 'Rinnegan awakening', on: null, req: { cm: 8, lvl: 35 }, fx: 'Ripple eyes. Almighty Push and Universal Pull.' },
  { id: 'rs', eye: 'rinnesharingan', st: 1, name: 'Rinne Sharingan evolution', on: 'rinnegan', req: { own: ['rinnegan', 1], xp: 800, lvl: 50, boss: 15 }, fx: 'The eye of the Ten-Tails. Unlocks Infinite Tsukuyomi.' },
  { id: 'by2', eye: 'byakugan', st: 2, name: 'Byakugan · Far Sight', on: 'byakugan', req: { own: ['byakugan', 1], xp: 150, lvl: 10 }, fx: 'Wider vision. Unlocks Eight Trigrams: 64 Palms.', grant: ['palms64'] },
  { id: 'by3', eye: 'byakugan', st: 3, name: 'Byakugan · Perfect Sight', on: 'byakugan', req: { own: ['byakugan', 2], xp: 400, lvl: 20 }, fx: 'Full 360° vision. Melee drains more chakra.' },
  { id: 'tg', eye: 'tenseigan', st: 1, name: 'Tenseigan awakening', on: 'byakugan', req: { own: ['byakugan', 3], xp: 600, lvl: 35, boss: 6, awake: 1 }, fx: 'Blue reincarnation eyes. Unlocks Golden Wheel Rebirth Blast.' },
  { id: 'jg', eye: 'jougan', st: 1, name: 'Jougan awakening', on: null, req: { lvl: 25, cm: 6 }, fx: 'Pure eyes that see dimensions. Unlocks Jougan Rift Strike.' },
  { id: 'jg2', eye: 'jougan', st: 2, name: 'Jougan · Dimension Sight', on: 'jougan', req: { own: ['jougan', 1], xp: 400, lvl: 35 }, fx: 'Sees every hidden enemy; longer dodge window.' },
  { id: 'kg2', eye: 'ketsuryugan', st: 2, name: 'Ketsuryugan · Blood Bloom', on: 'ketsuryugan', req: { own: ['ketsuryugan', 1], xp: 300, lvl: 18 }, fx: 'Blood Storm hits harder; melee drains life.' },
  // v1.120.5 (Trae, Nov 11): every eye has an evolution path, clan-locked (DOJUTSU[eye].clans; the Clan row comes first in evoState).
  { id: 'sx2', eye: 'sixeyes', st: 2, name: 'Six Eyes · Azure Clarity', on: 'sixeyes', req: { own: ['sixeyes', 1], xp: 300, lvl: 20 }, fx: 'Sharper sight: more crit, longer dodge window. Unlocks Azure Pulse.', grant: ['azurepulse'] },
  { id: 'sx3', eye: 'sixeyes', st: 3, name: 'Six Eyes · Boundless Horizon', on: 'sixeyes', req: { own: ['sixeyes', 2], xp: 700, lvl: 35, boss: 5 }, fx: 'Nothing escapes it: crit and dodge window up again.' },
  { id: 'cu2', eye: 'customeye', st: 2, name: 'Custom eye · Tempered', on: 'customeye', req: { own: ['customeye', 1], xp: 400, lvl: 20 }, fx: 'The eye hardens: double crit. Unlocks Gaze Flare.', grant: ['gazeflare'] },
  // eyes that evolve through their clan's own quest line (shown here, earned there): ext = the trial that gives the stage
  ...[['Awakening', 'Blood That Remembers', 'Chakra vision, faster dodges.'], ['Ascended', 'Trial of the Veiled', 'Predicts attacks, halves stuns.'], ['Perfect', 'Guardian of the Ring Gate', 'Marks weak points, copies techniques.'], ['Divine', 'The Divine Cycle', '+25% jutsu, Divine Origin.']].map(([n, q, fx], i) => ({ id: 'rn' + (i + 1), eye: 'rinshogan', st: i + 1, name: 'Rinshōgan · ' + n, ext: 'Rin trial: ' + q, req: {}, fx })),
  { id: 'cr1', eye: 'creation', st: 1, name: 'Eyes of Creation · Awakened', ext: 'Shrine quest: The Celestial Guardian', req: {}, fx: 'See all foes through walls, predict attacks.' },
  { id: 'cr2', eye: 'creation', st: 2, name: 'Eyes of Creation · Divine', ext: 'Shrine quest: Heavenly Ascension', req: {}, fx: 'Stronger prediction, +20% Celestial techniques.' },
];
// eye techniques (granted by evolutions / the eyes themselves)
for (const [id, n, sh, col, eye, mul, ic] of [['genjutsu', 'Sharingan Genjutsu', 'bind', '#e0141e', 'sharingan', 1.2, '🌀'], ['palms64', 'Eight Trigrams: 64 Palms', 'dash', '#e8e6ff', 'byakugan', 1.5, '✋'],
  ['enton', 'Blaze Release: Kagutsuchi', 'nova', '#3a0a3a', 'eternal', 2.2, '🖤'], ['tsukuyomi', 'Infinite Tsukuyomi', 'bind', '#d8c8ff', 'rinnesharingan', 2.6, '🌕'],
  ['tenseiorb', 'Golden Wheel Rebirth Blast', 'vortex', '#6ad8ff', 'tenseigan', 2.3, '🔵'], ['jouganrift', 'Jougan Rift Strike', 'dash', '#a8d8ff', 'jougan', 1.9, '💠'], ['bloodstorm', 'Blood Storm', 'rain', '#ff1a3a', 'ketsuryugan', 1.6, '🩸'], ['azurepulse', 'Azure Pulse', 'nova', '#bff4ff', 'sixeyes', 1.8, '🔷'], ['gazeflare', 'Gaze Flare', 'vortex', '#ff7ad8', 'customeye', 1.5, '✴']])
  tech(id, n, sh, col, { mul, type: 'Dojutsu', nature: 'Dojutsu', icon: ic, lead: `${DOJUTSU[eye] ? DOJUTSU[eye].name : 'Eye'} technique:`, extra: { grant: eye, eye: true }, cdMul: 1.3, costMul: 1.2 });
export const eyeClanOk = (p, eye) => { const c = (DOJUTSU[eye] || {}).clans || []; return c.includes('any') || c.includes(p.clan); }; // v1.120.5 clan lock
export const eyeClanName = (eye) => ((DOJUTSU[eye] || {}).clans || []).map(c => c === 'any' ? 'Any clan' : CLANS[c] ? CLANS[c].name : c).join(' or ');
export function deOf(p, eye) { p.de = p.de || {}; return p.de[eye] = p.de[eye] || { xp: 0, boss: 0 }; }
const eyeLvlXp = (p, eye) => (deOf(p, eye).xp);
export function evoState(p, e) {
  const st = S.eyeStage(p, e.eye); if (st >= e.st) return { done: true, rows: [] };
  const alt = e.alt && e.alt.clan.includes(p.clan); const R = alt ? e.alt : e.req; const rows = [[`Clan: ${eyeClanName(e.eye)}`, eyeClanOk(p, e.eye)]];
  if (e.ext) { rows.push([e.ext, false]); return { done: false, rows, ready: false }; }
  if (R.own && !alt) rows.push([`${DOJUTSU[R.own[0]].name}${DOJUTSU[R.own[0]].maxStage > 1 ? ' stage ' + R.own[1] : ''}`, S.eyeStage(p, R.own[0]) >= R.own[1]]);
  if (R.clan) rows.push([`${R.clan.map(c => CLANS[c].name).join(' or ')} clan`, R.clan.includes(p.clan)]);
  if (R.cm) rows.push([`Clan mastery ${R.cm}`, clanLevel(p) >= R.cm]);
  if (R.awake) rows.push(['Clan awakened', clanAwake(p)]);
  if (R.lvl) rows.push([`Level ${R.lvl}`, p.level >= R.lvl]);
  if (R.xp && e.on) rows.push([`${R.xp} ${DOJUTSU[e.on].name} XP (now ${Math.floor(eyeLvlXp(p, e.on))})`, eyeLvlXp(p, e.on) >= R.xp]);
  if (R.boss && e.on) rows.push([`${R.boss} bosses with the ${DOJUTSU[e.on].name} (now ${deOf(p, e.on).boss})`, deOf(p, e.on).boss >= R.boss]);
  const prev = EVOS.find(x => x.eye === e.eye && x.st === e.st - 1); if (prev && !alt && !R.own) rows.push([prev.name, S.eyeStage(p, e.eye) >= e.st - 1]);
  return { done: false, rows, ready: rows.every(r => r[1]) };
}
export function evolve(p, id, force) {
  const e = EVOS.find(x => x.id === id); if (!e) return 'Unknown evolution'; const s = evoState(p, e); if (s.done) return 'Already unlocked';
  if (!force && e.ext) return 'Earned through the ' + e.ext; if (!force && !s.ready) return 'Still needed: ' + s.rows.filter(r => !r[1]).map(r => r[0]).join(', ');
  p.powers.eyes[e.eye] = Math.max(p.powers.eyes[e.eye] || 0, e.st);
  for (const j of [...(DOJUTSU[e.eye].grants || []), ...(e.grant || [])]) unlockJ(p, j);
  claim(p, 'evo_' + e.id, () => payR(p, { ryo: 300 + 150 * EVOS.indexOf(e) }));
  bus.emit('eyeEvolve', { eye: e.eye, stage: e.st, name: e.name }); bus.emit('stats'); return e.name + ' unlocked';
}
export const eqGrant = (p, eye, why) => grantEyeNat(p, eye, 1, why); // v1.117.x eye awakening quests
function grantEyeNat(p, eye, st, why) { if (!eyeClanOk(p, eye) || S.eyeStage(p, eye) >= st || (p.powers.eyes[eye] || 0) >= st) return; p.powers.eyes[eye] = st; for (const j of DOJUTSU[eye].grants || []) unlockJ(p, j); bus.emit('eyeEvolve', { eye, stage: st, name: why }); bus.emit('stats'); }
function eyeEvent(p, kind) {
  for (const eye of S.ownedEyes(p)) { const de = deOf(p, eye); if (kind === 'boss') de.boss++; else de.xp = Math.min(99999, de.xp + (kind === 'kill' ? 5 : kind === 'evade' ? 3 : 6)); }
}
export const evoReady = (p) => EVOS.filter(e => { const s = evoState(p, e); return !s.done && s.ready; });

// ---------- 3. TAILED BEAST PROGRESSION ----------
export const SYNC_XP = [0, 80, 200, 380, 620, 920, 1300, 1760, 2300, 3000];
export const CC_XP = [0, 60, 160, 300, 480, 700, 960, 1260, 1600, 2000];
export const REL = [[0, 'Hostile', '#ff5a5a'], [15, 'Wary', '#ff9a5a'], [30, 'Tolerant', '#ffd25a'], [60, 'Respect', '#8ae06a'], [90, 'Bonded', '#5ad0ff'], [100, 'Partners', '#ffd34a']];
export function relOf(p, b) { const t = ((p.powers.trust || {})[b] || 0); const un = !!(p.powers.unsealed || {})[b]; let r = REL[0]; for (const x of REL) if (t >= x[0]) r = x; if (un) r = REL[5]; return { trust: t, name: r[1], color: r[2], unsealed: un }; }
// each beast's exclusive ability (granted at sync level 2), shapes from game/progressFx.js
const BT = { onetail: ['Sand Coffin', 'bind', '🏜'], twotails: ['Blue Flame Cats', 'clone', '🔵'], threetails: ['Coral Palm Shell', 'ward', '🐢'], fourtails: ['Lava Release: Volcano', 'rain', '🌋'], fivetails: ['Boil Release: Steam Charge', 'dash', '♨'], sixtails: ['Acid Bubble Storm', 'vortex', '🫧'], seventails: ['Scale Powder Blind', 'bind', '🪲'], eighttails: ['Ink Lariat', 'dash', '🐙'], tentails: ['Ten-Tails Tree Lances', 'rain', '🌑'] };
export const BEAST_TECH = { ninetails: 'beastbomb' };
for (const [b, [n, sh, ic]] of Object.entries(BT)) { const bd = BEASTS[b]; BEAST_TECH[b] = tech('bt_' + b, n, sh, bd.color || '#ff6a10', { mul: b === 'tentails' ? 2.4 : 1.7, type: 'Tailed Beast', nature: 'Beast', icon: ic, lead: `${bd.name} ability:`, extra: { grant: 'beast', beast: b } }); }
export function beastMissions(b) {
  const n = BEASTS[b].name;
  return [{ id: 'b1', name: `${n}: Cloak Training`, desc: `Spend 120 seconds in the beast cloak.`, key: 'cloakT', n: 120, r: { ryo: 300, xp: 600, sx: 150, cc: 100 } },
    { id: 'b2', name: `${n}: Rampage`, desc: `Defeat 20 enemies while cloaked.`, key: 'kills', n: 20, r: { ryo: 600, xp: 1200, sx: 250, cc: 120 } },
    { id: 'b3', name: `${n}: Trust Bond`, desc: `Reach trust 60 with ${n} in the Inner Realm (press R / the 🔮 button to talk).`, key: 'trust', n: 60, r: { ryo: 900, xp: 2000, sx: 300, cc: 200, title: `${n} Jinchuriki` } }];
}
export function bpOf(p, b = p.powers.beast) { p.bp = p.bp || {}; return p.bp[b] = p.bp[b] || { sx: 0, cc: 0, cloakT: 0, kills: 0, done: [] }; }
export function beastInfo(p, b = p.powers.beast) {
  if (!b || !BEASTS[b]) return null; const bp = bpOf(p, b); const sl = lvlFrom(bp.sx, SYNC_XP), cl = lvlFrom(bp.cc, CC_XP);
  return { b: BEASTS[b], id: b, bp, sync: sl, syncPct: pct(bp.sx, SYNC_XP), cc: cl, ccPct: pct(bp.cc, CC_XP), rel: relOf(p, b), tech: BEAST_TECH[b], missions: beastMissions(b),
    dmgMul: 1 + 0.03 * (sl - 1), cdMul: 1 - 0.05 * (sl - 1), drainMul: 1 - 0.05 * (cl - 1), regenMul: 1 + 0.02 * (cl - 1) };
}
export const beastCdMul = p => { const i = p && p.powers && beastInfo(p); return i ? i.cdMul : 1; }; // v1.120.4
export const BEAST_REWARDS = [[2, 'Exclusive beast ability unlocked'], [5, 'Mastery reward: 2,000 ryo + "Beast Whisperer" title'], [8, 'Full tailed beast transformation unlocked'], [10, 'Mastery reward: 5,000 ryo + "<beast> Sovereign" title']];
export function addBeastXp(p, sx, cc, b = p.powers.beast) {
  if (!b || !BEASTS[b]) return; const bp = bpOf(p, b); const s0 = lvlFrom(bp.sx, SYNC_XP), c0 = lvlFrom(bp.cc, CC_XP);
  bp.sx = Math.min(SYNC_XP[9], bp.sx + sx); bp.cc = Math.min(CC_XP[9], bp.cc + cc); const s1 = lvlFrom(bp.sx, SYNC_XP), c1 = lvlFrom(bp.cc, CC_XP);
  if (s1 > s0) { bus.emit('toast', { text: `🦊 ${BEASTS[b].name} synchronization Lv ${s1}`, kind: 'good' }); bus.emit('beastSync', { beast: b, lvl: s1 }); }
  if (c1 > c0) bus.emit('toast', { text: `🌀 Beast chakra control Lv ${c1}: the cloak drains ${5 * (c1 - 1)}% slower`, kind: 'good' });
  syncBeastUnlocks(p, b);
}
export function syncBeastUnlocks(p, b = p.powers.beast) {
  if (!b || !BEASTS[b] || p.powers.beast !== b) return; const s = lvlFrom(bpOf(p, b).sx, SYNC_XP);
  if (s >= 2) unlockJ(p, BEAST_TECH[b]);
  if (s >= 5) claim(p, `bs5_${b}`, () => payR(p, { ryo: 2000, title: 'Beast Whisperer' }));
  if (s >= 8 && !(p.bt && p.bt[b])) { p.bt = p.bt || {}; p.bt[b] = Date.now(); bus.emit('toast', { text: `🦊 ${BEASTS[b].name}: full beast transformation unlocked! Press N or 🐉 (Powers ⋯ on phone)`, kind: 'good' }); }
  if (s >= 10) claim(p, `bs10_${b}`, () => payR(p, { ryo: 5000, title: `${BEASTS[b].name} Sovereign` }));
}
function beastEvent(p, key, n) {
  const b = p.powers.beast; if (!b || !BEASTS[b]) return; const bp = bpOf(p, b); if (key === 'trust') bp.trust = n; else bp[key] = (bp[key] || 0) + n;
  for (const m of beastMissions(b)) if (m.key === key && !bp.done.includes(m.id) && (bp[key] || 0) >= m.n) {
    bp.done.push(m.id); claim(p, `bmis_${b}_${m.id}`, () => { payR(p, m.r); addBeastXp(p, m.r.sx, m.r.cc, b); });
    bus.emit('toast', { text: `🦊 Beast mission complete: ${m.name} (${rw(m.r)})`, kind: 'good' });
  }
}
export const fullBeastUnlocked = (p) => { const b = p.powers.beast; return !!(b && ((p.bt && p.bt[b]) || p.godmode || p.powers.formGrant)); };

// ---------- 5. ELEMENT MASTERY ----------
export const EL_XP = [0, 60, 160, 320, 540, 820, 1160, 1560, 2020, 2540];
export const EL_UNLOCK = [3, 6, 9];
const ET = {
  fire: ['Fire Dragon Flame Bullet:beam', 'Great Fire Annihilation:nova', 'Blazing Meteor Rain:rain', '🔥'],
  water: ['Water Shark Bomb:bolt', 'Water Prison Wave:bind', 'Great Waterfall Vortex:vortex', '🌊'],
  wind: ['Pressure Blade:beam', 'Great Breakthrough:nova', 'Vacuum Sphere Barrage:rain', '🍃'],
  earth: ['Earth Spike Field:rain', 'Earth Dome Wall:ward', 'Tectonic Earth Dragon:beam', '⛰'],
  lightning: ['Lightning Blade:dash', 'Thunder Cage:bind', 'Kirin Strike:rain', '⚡'],
  yin: ['Mind Bind:bind', 'Shadow Nightmare:vortex', 'Yin Seal: Void Mirage:nova', '☯'],
};
export const EL_TECH = {};
for (const [el, row] of Object.entries(ET)) EL_TECH[el] = row.slice(0, 3).map((s, i) => { const k = s.lastIndexOf(':'); return tech(`el_${el}_${i + 1}`, s.slice(0, k), s.slice(k + 1), ELEMENTS[el].color, { mul: 1 + i * 0.35, element: el, type: 'Ninjutsu', icon: row[3], lead: `${ELEMENTS[el].name} mastery ${EL_UNLOCK[i]}:` }); });
tech('chakrablast', 'Chakra Blast', 'bolt', '#7ad0ff', { type: 'Ninjutsu', icon: '💠', mul: 0.8 }); tech('palmstrike', 'Palm Strike', 'dash', '#e0c08a', { type: 'Ninjutsu', nature: 'Taijutsu', icon: '👊', mul: 0.7 }); // v1.120.24k starters
// training challenges: cast N jutsu of the element (and defeat K enemies) inside T seconds
export const EL_CHAL = [{ tier: 1, name: 'Focus Drill', casts: 8, kills: 0, t: 45, min: 1, r: { exp: 200, ryo: 200, xp: 400 } }, { tier: 2, name: 'Battle Drill', casts: 12, kills: 3, t: 90, min: 4, r: { exp: 350, ryo: 500, xp: 1000 } }, { tier: 3, name: 'Master Trial', casts: 25, kills: 6, t: 150, min: 7, r: { exp: 600, ryo: 1200, xp: 2500, title: true } }];
export function emOf(p, el) { p.em = p.em || {}; return p.em[el] = p.em[el] || { xp: 0, casts: 0, ch: {} }; }
export function elInfo(p, el) { const m = emOf(p, el); const l = lvlFrom(m.xp, EL_XP); return { el, e: ELEMENTS[el], m, lvl: l, pct: pct(m.xp, EL_XP), next: EL_XP[l] ?? null, dmgMul: 1 + 0.04 * (l - 1), costMul: 1 - 0.01 * (l - 1), tech: EL_TECH[el] }; }
export function addElXp(p, el, n) {
  if (!ELEMENTS[el]) return; const m = emOf(p, el); const a = lvlFrom(m.xp, EL_XP); m.xp = Math.min(EL_XP[9], m.xp + n); const b = lvlFrom(m.xp, EL_XP);
  if (b > a) { bus.emit('toast', { text: `${ET[el][3]} ${ELEMENTS[el].name} mastery Lv ${b}: +${4 * (b - 1)}% ${ELEMENTS[el].name} damage`, kind: 'good' }); bus.emit('elementLevel', { el, lvl: b });
    if (b === 10) claim(p, 'em10_' + el, () => payR(p, { ryo: 3000, title: `${ELEMENTS[el].name.replace(' Release', '')} Sage` })); }
  EL_TECH[el].forEach((id, i) => { if (b >= EL_UNLOCK[i]) unlockJ(p, id); });
}
export function startChallenge(p, el, tier) {
  const c = EL_CHAL.find(x => x.tier === tier); const inf = elInfo(p, el); if (!c) return 'Unknown challenge'; if (inf.lvl < c.min) return `Needs ${ELEMENTS[el].name} mastery ${c.min}`;
  if (!S.knownJutsu(p).some(j => elementOf(j) === el)) return `You know no ${ELEMENTS[el].name} jutsu yet`;
  p.chal = { el, tier, casts: 0, kills: 0, until: Date.now() + c.t * 1000, t: c.t }; bus.emit('challenge', p.chal); return null;
}
export function quitChallenge(p) { p.chal = null; bus.emit('challenge', null); }
function chalCheck(p) {
  const ch = p.chal; if (!ch) return; const c = EL_CHAL.find(x => x.tier === ch.tier);
  if (Date.now() > ch.until) { p.chal = null; bus.emit('toast', { text: `⏱ ${ELEMENTS[ch.el].name} ${c.name} failed: time ran out. Try again any time.`, kind: 'warn' }); bus.emit('challenge', null); return; }
  if (ch.casts >= c.casts && ch.kills >= c.kills) {
    p.chal = null; const m = emOf(p, ch.el); m.ch[ch.tier] = (m.ch[ch.tier] || 0) + 1; addElXp(p, ch.el, c.r.exp);
    const first = claim(p, `ech_${ch.el}_${ch.tier}`, () => payR(p, { ryo: c.r.ryo, xp: c.r.xp, title: c.r.title ? `${ELEMENTS[ch.el].name.replace(' Release', '')} Prodigy` : null }));
    bus.emit('toast', { text: `🏅 ${ELEMENTS[ch.el].name} ${c.name} complete! +${c.r.exp} element XP${first ? ' · 💰 ' + c.r.ryo + ' + ' + c.r.xp + ' XP (first clear)' : ''}`, kind: 'good' }); bus.emit('challenge', null);
  }
}

// ---------- event hooks (called from state.js / game) ----------
export function onCast(p, id) {
  const j = JUTSU[id]; if (!j) return; const el = elementOf(id);
  if (el) { const m = emOf(p, el); m.casts++; addElXp(p, el, 12 * affXpMul(p, el)); /* v1.120 held elements train 1.5x */ if (p.chal && p.chal.el === el) { p.chal.casts++; chalCheck(p); } }
  const cid = p.clan; if (j.clan === cid || id === (CLANS[cid] || {}).signature) { addClanXp(p, 4); clanEvent(p, 'casts'); }
  if (j.type === 'Dojutsu' || j.eye) eyeEvent(p, 'cast');
  if (j.beast || j.grant === 'beast') addBeastXp(p, 4, 6);
}
export function onKillP(p, e, cloak) {
  if (!p || (e && e.isDummy)) return; const boss = !!(e && (e.isBoss || e.examDuel || e.bountyId || e.boss));
  addClanXp(p, boss ? 60 : 6); clanEvent(p, 'kills'); if (boss) clanEvent(p, 'boss');
  eyeEvent(p, 'kill'); if (boss) eyeEvent(p, 'boss');
  if (cloak && p.powers.beast) { addBeastXp(p, boss ? 40 : 8, 3); beastEvent(p, 'kills', 1); }
  if (p.chal) { p.chal.kills++; chalCheck(p); }
}
export function onEvadeP(p) { eyeEvent(p, 'evade'); }
let acc = 0;
export function tickP(p, dt, cloak) {
  acc += dt; if (acc < 1) return; const s = acc; acc = 0;
  if (cloak && p.powers.beast) { addBeastXp(p, s, s); beastEvent(p, 'cloakT', s); }
  if (p.powers.beast) { const t = (p.powers.trust || {})[p.powers.beast] || 0; const bp = bpOf(p); if ((bp.trust || 0) < t) beastEvent(p, 'trust', t); }
  if (p.chal) chalCheck(p);
}
// called on load / spawn: re-derive unlocks from saved progress (never removes anything)
export function ensureProgress(p) {
  p.cp = p.cp || {}; p.de = p.de || {}; p.bp = p.bp || {}; p.em = p.em || {}; p.claimed = p.claimed || {}; p.titlesOwned = p.titlesOwned || [];
  if (p.chal && !(p.chal.until > Date.now())) p.chal = null;
  try { syncClanUnlocks(p); syncBeastUnlocks(p); for (const el of Object.keys(ELEMENTS)) { const l = elInfo(p, el).lvl; EL_TECH[el].forEach((id, i) => { if (l >= EL_UNLOCK[i] && !p.unlocked.includes(id)) p.unlocked.push(id); }); } } catch (e) {}
  return p;
}
// progression summary for multiplayer + admin
export function summary(p) {
  const ci = clanInfo(p); const els = Object.keys(ELEMENTS).map(el => [el, elInfo(p, el).lvl]).filter(x => x[1] > 1); const bi = beastInfo(p);
  return { clan: p.clan, cm: ci.lvl, aw: ci.awake ? 1 : 0, eyes: S.ownedEyes(p).map(e => e + S.eyeStage(p, e)), beast: bi ? [bi.id, bi.sync, bi.cc, bi.rel.name] : null, el: els, title: p.title || '' };
}

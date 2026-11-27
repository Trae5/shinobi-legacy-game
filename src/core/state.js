// Player progression, inventory, missions, save/load. Pure logic + localStorage.
import { wGate, inWorld } from './world.js';
import { clanOff } from './clanOff.js';
import { CLANS, RANKS, ITEMS, MISSIONS, BASE_JUTSU, JUTSU, ELEMENTS, DOJUTSU, VILLAGES } from './data.js';
import { V4_SPAWN, SPAWN_HOOK } from './spawns.js';
import { RIN_REWARDS, RIN_TECH_IDS } from './rinData.js';
import { VEX_CLAN_TECH, VEX_AWAKE_TECH, VEX_TECH_IDS } from './vexData.js';
import { upgBonus } from './crafting.js';
import { ensureExams, gatedRank, examReady, nextExam } from './exams.js';
import { bus } from './events.js';
import * as PG from './progress.js';
import * as ER from './elementRoll.js'; // v1.120 element roll (two chakra natures)
import { ensureCel } from './celQuest.js';
import { ensureSb, sbEvent, sbActive, sbDone, sbCancel } from './sealQuest.js';
import * as W2 from './w2.js';
import { ensureCk, ckDerived, ckStatMul } from './ckState.js'; // v1.118 clan pack

export const SAVE_KEY = 'shinobi_legacy_save_v1';
export const SETTINGS_KEY = 'shinobi_legacy_settings_v1';

// Movement caps (Trae, 2026-11-08 10:21 PM): stats, admin edits, gates, cloaks and Divine Origin can never make movement absurd.
import { clampStats, clampDerived, STAT_CAPS } from './caps.js';
export { clampStats, STAT_CAPS };
export const BASE_SPEED = 7; export const MOVE_CAP = 14; export const DASH_CAP = 26; // m/s: run speed hard cap = 2x base; any dash/blink burst <= 26 m/s
export function defaultRin() { return { heritage: false, records: [], origin: false, slots: [null, null, null, null], eye: null, mods: {}, copied: null, adminGranted: false }; }
// Does this profile carry the Rin bloodline (clan, or an owner-granted Rinshōgan)?
export function rinBlood(p) { return !!p && (p.clan === 'rin' || (p.powers && p.powers.eyes && p.powers.eyes.rinshogan > 0) || !!(p.rin && p.rin.adminGranted)); }
export function rinStage(p) { return eyeStage(p, 'rinshogan'); }
export function xpForLevel(level) { return Math.round(60 * Math.pow(level, 1.5)); }
export function rankFor(level) { let r = RANKS[0]; for (const k of RANKS) if (level >= k.minLevel) r = k; return r.name; }
// Rank shown and used for requirements: an owner-set rank overrides the level-based one.
export function rankOf(p) { return (p && p.rankOverride && RANKS.some(r => r.name === p.rankOverride)) ? p.rankOverride : (p ? RANKS[gatedRank(p)].name : RANKS[0].name); } // v1.116: rank needs the exam
export function rankIndex(name) { return RANKS.findIndex(r => r.name === name); }

// Extra profile fields (titles, owner overrides, powers, world). Filled in for old saves too.
export function defaultPowers() { return { eyes: {}, beast: null, sync: 0, sage: false, gates: false, trust: {}, unsealed: {}, formGrant: false }; }
// Effective stage of an eye (0 = not owned), counting eyes implied by others (Mangekyo includes 3-tomoe Sharingan).
export function eyeStage(p, id) {
  const eyes = (p && p.powers && p.powers.eyes) || {}; let s = eyes[id] || 0;
  for (const [k, st] of Object.entries(eyes)) { const d = DOJUTSU[k]; if (st > 0 && d && d.implies && d.implies[id]) s = Math.max(s, d.implies[id]); }
  const d = DOJUTSU[id]; return d && d.wave === 1 ? Math.min(s, d.maxStage || 1) : 0;
}
// C11 (Trae 9:13 AM "yes it needs to be activated"): eyes count as ON only after the player switches them on (👁 / O). p.eyesOn is additive; a fresh or old save starts OFF. p.eyesOff mirrors it for old readers.
export const eyesOn = (p) => !!p && p.eyesOn === true;
export function ownedEyes(p) { if (p && p.clan === 'toji') return []; return Object.keys(DOJUTSU).filter(id => eyeStage(p, id) > 0); } // v1.118 Heavenly Restriction: saved eyes are kept but inactive
// Combined passives of every owned eye.
export function eyeFx(p) {
  const out = { crit: 0, iframes: 0, slowmo: 0, jutsuMul: 1, drain: 0, xray: false };
  for (const id of ownedEyes(p)) {
    const st = eyeStage(p, id), fx = DOJUTSU[id].fx || {};
    out.crit += (fx.crit || 0) * st; out.iframes += (fx.iframes || 0) * st; out.slowmo = Math.max(out.slowmo, (fx.slowmo || 0) * st);
    out.jutsuMul *= fx.jutsuMul || 1; out.drain += fx.drain || 0; out.xray = out.xray || !!fx.xray;
  }
  return out;
}
export function ensureExtras(p) {
  if (!p.at || !VILLAGES[p.at]) p.at = p.village; // v4: village you are in now (home = p.village); old saves stay home
  if (typeof p.title !== 'string') p.title = '';
  if (p.rankOverride === undefined) p.rankOverride = null;
  p.over = p.over || {}; p.jmods = p.jmods || {}; p.jm = (p.jm && typeof p.jm === 'object') ? p.jm : {}; p.unlocked = p.unlocked || []; p.customJutsu = p.customJutsu || [];
  p.powers = { ...defaultPowers(), ...(p.powers || {}) }; p.powers.eyes = p.powers.eyes || {};
  p.world = { rain: false, fog: false, frozen: false, ...(p.world || {}) };
  p.godmode = !!p.godmode;
  p.vex = { found: false, shards: [], awake: false, ...(p.vex || {}) };
  p.rin = { ...defaultRin(), ...(p.rin || {}) }; if (!Array.isArray(p.rin.slots) || p.rin.slots.length !== 4) p.rin.slots = [null, null, null, null];
  p.powers.trust = p.powers.trust || {}; p.powers.unsealed = p.powers.unsealed || {}; p.realm = p.realm || { next: 0, visits: 0 };
  if (p.rinRolled === undefined) p.rinRolled = false;
  ensureExams(p); // v1.116
  for (const c of p.customJutsu) registerCustomJutsu(c);
  ensureCel(p); ensureSb(p); W2.checkW2(p); // v1.116 Ryukami questline + Sealed Beast trial
  ensureCk(p); // v1.118 clan pack save block (additive)
  PG.ensureProgress(p); // v1.116 progression overhaul (additive: missing fields are created, nothing is removed)
  ER.ensureElements(p); ER.fixSlots(p); // v1.120 element roll (v1.120.24k: from the spin only; off-element jutsu leave the slots, never deleted)
  return p;
}
export function registerCustomJutsu(c) {
  const el = ELEMENTS[c.element] || ELEMENTS.fire;
  JUTSU[c.id] = { id: c.id, custom: true, power: c.damage, name: c.name, nature: el.name, type: 'Custom', cost: c.cost, cooldown: c.cooldown, icon: c.icon || '✨', color: c.color || el.color,
    shape: c.shape, element: c.element, desc: `Custom ${c.shape} jutsu · ${el.name} · ${c.damage} damage.` };
  return JUTSU[c.id];
}
// Jutsu the player can slot: base + clan signature + anything unlocked.
export function knownJutsu(p) {
  const s = new Set([...BASE_JUTSU, ...ER.heldElements(p).map(e => ER.EL_START[e]), CLANS[p.clan].signature, ...(p.unlocked || []), ...(p.customJutsu || []).map(c => c.id)]);
  return [...s].filter(id => JUTSU[id] && !ER.elLock(p, id)); // v1.120.24k off-element jutsu stay saved but can't be slotted
}
// Effective cost / cooldown / damage scale after owner edits.
export function jutsuStat(p, id) {
  const j = JUTSU[id]; const m = (p && p.jmods && p.jmods[id]) || {};
  const ms = masteryOf(p, id); const el = p && PG.elementOf(id); const ei = el ? PG.elInfo(p, el) : null; // v1.116 element mastery
  const tm = W2.kgMul(p, id); const ck = ckStatMul(p, j) || { cost: 1, cd: 1 }; const cost = Math.round((m.cost ?? j.cost) * ms.costMul * (ei ? ei.costMul : 1) * (tm > 1 ? 0.8 : 1) * ck.cost * (ER.clanAff(p, el) ? 0.85 : 1)), cooldown = Math.round((m.cooldown ?? j.cooldown) * ms.cdMul * ck.cd * (j.grant === 'beast' || j.type === 'Tailed Beast' ? PG.beastCdMul(p) : 1) * 10) / 10; // v1.120.4 sync cuts beast cds
  const em = (ei ? ei.dmgMul : 1) * tm * ER.affDmgMul(p, el); /* v1.120 held element bonus */ const scale = ((m.damage != null && j.power) ? m.damage / j.power : 1) * ms.dmgMul * em;
  return { cost, cooldown, damage: Math.round((m.damage ?? j.power ?? 0) * ms.dmgMul * em), scale, mastery: ms, element: ei };
}

export function newPlayer({ name, appearance, clan, village, spins, starterUsed }) {
  const p = {
    version: 1, name: name || 'Shinobi', appearance, clan, village, at: village, spawnV4: true,
    level: 1, xp: 0, points: 0,
    attrs: { str: 1, chk: 1, agi: 1, vit: 1 },
    ryo: 100,
    inventory: { healpill: 3, chakrapill: 1, shuriken: 20, g3_fkunai: 1 },
    equipment: { weapon: 'g3_fkunai', armor: null, feet: null, head: null },
    jutsuSlots: [...BASE_JUTSU, CLANS[clan].signature, ...Array(6).fill(null)], // v1.120.1 10 slots
    missions: { active: {}, done: [], tracked: null },
    talkedTo: [], kills: 0, bossKills: 0,
    pos: null, time: 0.32, created: Date.now(), playSeconds: 0,
    title: '', rankOverride: null, over: {}, jmods: {}, jm: {}, unlocked: [], customJutsu: [], powers: defaultPowers(), world: { rain: false, fog: false, frozen: false }, godmode: false,
    rin: defaultRin(), vex: { found: false, shards: [], awake: false }, realm: { next: 0, visits: 0 }, rinRolled: clan === 'rin',
  };
  ensureCk(p); // v1.118
  if (spins > 0) p.inventory.clanspin = spins;
  if (starterUsed) p.elRoll = { gift: 1 }; // v1.120.2: this slot already had its starter rolls once (no second set of 3 free Element Spins)
  if (clan === 'rin') p.rin.slots[0] = 'rin_perception';
  ER.fixSlots(p); return p;
}

export function totalAttrs(p) {
  const a = { ...p.attrs };
  for (const slot of Object.values(p.equipment)) {
    if (!slot) continue; const it = ITEMS[slot];
    if (it && it.bonus) for (const [k, v] of Object.entries(upgBonus(p, slot, it.bonus))) a[k] = (a[k] || 0) + v; // v1.116 upgrades
  }
  return a;
}

export function derived(p) {
  clampStats(p);
  const a = totalAttrs(p); const clan = p.clan;
  let maxChakra = 80 + a.chk * 8 + p.level * 4;
  if (clan === 'uzumaki') maxChakra *= 1.4;
  if (clan === 'rin') maxChakra *= 1.3;
  let itemCrit = 0, itemJutsu = 1, itemArmor = 0;
  for (const id of Object.values(p.equipment || {})) { const it = id && ITEMS[id]; if (!it) continue; itemCrit += it.crit || 0; itemJutsu *= it.jutsuMul || 1; itemArmor += it.armor || 0; }
  const d = {
    attrs: a,
    maxHp: Math.round(100 + a.vit * 12 + p.level * 8),
    maxChakra: Math.round(maxChakra),
    maxStamina: Math.round(100 + a.agi * 4),
    chakraRegen: (2.5 + a.chk * 0.15) * (clan === 'uzumaki' ? 2 : 1) * (clan === 'rin' ? 1.5 : 1),
    hpRegen: clan === 'senju' ? 1.2 + a.vit * 0.1 : 0,
    staminaRegen: 22 + a.vit * 0.8,
    meleeMul: (1 + a.str * 0.08) * (clan === 'kaguya' ? 1.2 : 1) * (clan === 'senju' ? 1.1 : 1) * (clan === 'rin' ? 1.05 : 1),
    jutsuMul: (1 + a.chk * 0.07) * (clan === 'senju' ? 1.1 : 1) * (clan === 'rin' ? 1.15 : 1),
    crit: 0.05 + a.agi * 0.006 + (clan === 'uchiha' ? 0.15 : 0),
    speed: BASE_SPEED + a.agi * 0.12,
    armor: clan === 'kaguya' ? 0.2 : 0,
    dodgeIframes: clan === 'uchiha' ? 0.56 : 0.35,
    dodgeCost: 20,
  };
  // v1.103 clan passives (Trae's clan system): each clan's fx from data.js
  const cf = (CLANS[clan] && inWorld(CLANS[clan].world) && CLANS[clan].fx) || null; // v1.120.26t a clan's passive only in its own world
  if (cf) {
    if (cf.speed) d.speed *= cf.speed; if (cf.stamRegen) d.staminaRegen *= cf.stamRegen;
    if (cf.hpRegen) d.hpRegen += cf.hpRegen + a.vit * 0.05; if (cf.chakraRegen) d.chakraRegen *= cf.chakraRegen;
    if (cf.jutsu) d.jutsuMul *= cf.jutsu; if (cf.melee) d.meleeMul *= cf.melee;
    if (cf.armor) d.armor += cf.armor; if (cf.crit) d.crit += cf.crit; if (cf.iframes) d.dodgeIframes += cf.iframes;
    if (cf.chakra) d.maxChakra = Math.round(d.maxChakra * cf.chakra); if (cf.hp) d.maxHp = Math.round(d.maxHp * cf.hp);
    if (cf.dodgeCost) d.dodgeCost = cf.dodgeCost;
  }
  // v1.116 Keshav limited-admin buffs and forms (granted by the server, timed, capped there)
  if (p.kbuff) { const n = Date.now(); for (const [k, v] of Object.entries(p.kbuff)) { if (!v || !(v.until > n)) continue; const m = 1 + (v.pct || 0) / 100;
    if (k === 'speed') d.speed *= m; else if (k === 'damage') { d.meleeMul *= m; d.jutsuMul *= m; } else if (k === 'defense') d.armor = Math.min(0.6, d.armor + v.pct / 100); else if (k === 'regen') d.chakraRegen *= m;
    else if (k === 'form' && v.id === 'surge') { d.speed *= 1.1; d.jutsuMul *= 1.1; } else if (k === 'form' && v.id === 'ironbody') d.armor = Math.min(0.6, d.armor + 0.15); } }
  if (p.vbuff) { const n = Date.now(); for (const [k, v] of Object.entries(p.vbuff)) if (v && v.until > n) { if (k === 'speed') d.speed *= 1 + v.pct / 100; else if (k === 'defense') d.armor = Math.min(0.6, d.armor + v.pct / 100); } } // 1.2 village consumables
  if (clan === 'celestial') { d.stunRes = 2.5; d.hpRegen += a.vit * 0.06; } // v1.116 Celestial: Divine Resistance + Eternal Regeneration
  if (clan === 'vex' && p.vex && p.vex.awake) { d.maxChakra = Math.round(d.maxChakra * 1.15); d.jutsuMul *= 1.2; d.speed *= 1.05; d.chakraRegen *= 1.15; } // God of the Void
  if (clan === 'rin') { d.maxHp = Math.round(d.maxHp * 1.25); d.hpRegen += 2 + a.vit * 0.08; d.jutsuMul *= 1.0435; d.meleeMul *= 1.0476; }
  // Rinshogan stage passives that live in the stat sheet (the rest are in game/rinPowers.js)
  const rs = eyeStage(p, 'rinshogan');
  if (rs >= 1) { d.dodgeIframes += 0.12; d.dodgeCost = 14; }
  if (rs >= 4) d.jutsuMul *= 1.25;
  // v1.116 clan mastery + awakening (scaled by rarity)
  const cb = PG.clanBonus(p); d.maxHp = Math.round(d.maxHp * cb.hp); d.jutsuMul *= cb.dmg; d.meleeMul *= cb.dmg; d.hpRegen *= cb.regen; d.chakraRegen *= cb.regen;
  // dojutsu passives
  const ef = eyeFx(p); d.eye = ef;
  d.crit += ef.crit + itemCrit; d.dodgeIframes += ef.iframes; d.jutsuMul *= ef.jutsuMul;
  d.jutsuMul *= itemJutsu; d.armor = Math.min(0.9, d.armor + itemArmor);
  ckDerived(p, d, PG.clanLevel(p)); // v1.118 clan pack (Heavenly Restriction, Heavenly Monster, Six Eyes)
  // owner overrides (clamped to STAT_CAPS)
  const o = p.over || {};
  for (const k of ['maxHp', 'maxChakra', 'maxStamina', 'hpRegen', 'chakraRegen', 'staminaRegen']) if (o[k] != null && isFinite(o[k])) d[k] = Number(o[k]);
  d.speedRaw = d.speed; d.speed = Math.min(MOVE_CAP, d.speed); d.speedCapped = d.speedRaw > MOVE_CAP;
  return clampDerived(d);
}

// v1.122 REBIRTH (Trae, Nov 12): Shindo-style ranks. Everyone starts at F; each rebirth climbs F → D3 → D2 → D1 → C → B → A → MAX → MAX 2 → MAX 3 … forever.
// Rebirth at the Hokage (talk to him at the office): free at max level, or pay ryo (price climbs every rebirth). Level and XP go back to 1;
// clan, jutsu, items, stats and ryo stay; every rebirth gives +50 stat points.
export const REB_RANKS = ['F', 'D3', 'D2', 'D1', 'C', 'B', 'A', 'MAX'];
export function rebLabel(n) { n = Math.max(0, Math.floor(Number(n) || 0)); return n < 7 ? REB_RANKS[n] : n === 7 ? 'MAX' : 'MAX ' + (n - 6); }
export function rebCost(p) { return Math.min(9000000, 250000 * (((p && p.reb) | 0) + 1)); }
export const REB_POINTS = 50;
export function rebirth(p, how) {
  if (!p) return { ok: false, why: 'No character' };
  const cost = rebCost(p);
  if (how === 'ryo') { if ((p.ryo || 0) < cost) return { ok: false, why: `You need ${cost.toLocaleString()} ryo` }; p.ryo -= cost; }
  else if (p.level < STAT_CAPS.level) return { ok: false, why: `Reach level ${STAT_CAPS.level} first (or pay ryo)` };
  const from = rebLabel(p.reb); p.reb = (p.reb | 0) + 1; p.level = 1; p.xp = 0; p.points = (p.points || 0) + REB_POINTS; p.rebAt = Date.now();
  clampStats(p); bus.emit('ryo'); bus.emit('rebirth', { n: p.reb, from, to: rebLabel(p.reb) });
  return { ok: true, from, to: rebLabel(p.reb), paid: how === 'ryo' ? cost : 0 };
}

export function addXp(p, amount, source) {
  p.xp += amount; bus.emit('xp', { amount, source });
  while (p.level < STAT_CAPS.level && p.xp >= xpForLevel(p.level)) {
    p.xp -= xpForLevel(p.level);
    const oldRank = rankFor(p.level);
    p.level += 1; p.points += 3;
    bus.emit('levelup', { level: p.level }); W2.checkW2(p);
    const nr = rankFor(p.level);
    if (nr !== oldRank && examReady(p)) bus.emit('examready', { name: nextExam(p).name }); // v1.116: rank-ups come from exams
  }
  if (p.level >= STAT_CAPS.level) p.xp = Math.min(p.xp, xpForLevel(p.level) - 1);
  clampStats(p);
}

export function spendPoint(p, attr, n = 1) { // v1.120.24h: any amount at once, clamped to the points you have and the attr cap
  if (!p || !p.attrs || !(attr in p.attrs)) return false;
  n = Math.floor(Math.min(Number(n) || 0, Number(p.points) || 0, STAT_CAPS.attr - (Number(p.attrs[attr]) || 0)));
  if (!(n > 0)) return false;
  p.points -= n; p.attrs[attr] = (Number(p.attrs[attr]) || 0) + n; clampStats(p); bus.emit('stats'); return true;
}

export function invCount(p, id) { return p.inventory[id] || 0; }
export function addItem(p, id, n = 1) { p.inventory[id] = Math.min(STAT_CAPS.itemStack, (p.inventory[id] || 0) + n); bus.emit('inventory'); }
export function removeItem(p, id, n = 1) {
  if ((p.inventory[id] || 0) < n) return false;
  p.inventory[id] -= n; if (p.inventory[id] <= 0) delete p.inventory[id];
  // unequip if last copy gone
  for (const [s, v] of Object.entries(p.equipment)) if (v === id && !p.inventory[id]) p.equipment[s] = null;
  bus.emit('inventory'); return true;
}
export function equip(p, id) {
  if (!wGate()) return false;
  const it = ITEMS[id]; if (!it || it.kind !== 'equip' || !p.inventory[id]) return false;
  p.equipment[it.slot] = p.equipment[it.slot] === id ? null : id; bus.emit('inventory'); bus.emit('stats'); return true;
}
export function readScroll(p, id) {
  const it = ITEMS[id]; if (!it || it.kind !== 'scroll' || !p.inventory[id]) return null;
  let msg;
  if (id === 'scrollxp') { removeItem(p, id, 1); addXp(p, 800, 'scroll'); msg = 'Scroll of Wisdom: +800 XP'; }
  else if (id === 'scrollpts') { removeItem(p, id, 1); p.points += 5; bus.emit('stats'); msg = 'Scroll of Mastery: +5 attribute points'; }
  else if (id === 'forbidden') {
    const known = new Set(knownJutsu(p)); const left = Object.keys(JUTSU).filter(k => !known.has(k) && !JUTSU[k].custom && !ER.elLock(p, k)); // v1.120.24k only on-element or no-element
    if (!left.length) return 'You already know every jutsu in the scroll.';
    removeItem(p, id, 1); const pick = left[Math.floor(Math.random() * left.length)]; p.unlocked.push(pick); bus.emit('stats');
    msg = `Forbidden Scroll: learned ${JUTSU[pick].name}! Assign it in the Jutsu menu.`;
  }
  return msg;
}
export function buy(p, entry) {
  if (p.ryo < entry.price) return { ok: false, why: 'Not enough ryo' };
  const it = ITEMS[entry.item];
  if (it.kind === 'equip' && p.inventory[entry.item]) return { ok: false, why: 'Already owned' };
  if (it.kind !== 'equip' && (p.inventory[entry.item] || 0) + entry.qty > STAT_CAPS.itemStack) return { ok: false, why: `Your pouch is full (max ${STAT_CAPS.itemStack} ${it.name})` }; // bug hunt 2: buying past the stack cap took the ryo and dropped the items
  p.ryo -= entry.price; addItem(p, entry.item, entry.qty); bus.emit('ryo'); return { ok: true };
}
export function sell(p, id) {
  const it = ITEMS[id]; if (!it || !it.sell || !p.inventory[id]) return false;
  removeItem(p, id, 1); p.ryo += it.sell; bus.emit('ryo'); return true;
}

// ---- missions ----
export function missionStatus(p, m) {
  if (m.clan && clanOff(m.clan)) return 'hidden'; // owner Clans switch: the clan's quest line is paused (progress is kept)
  if (m.clan === 'rin' && !rinBlood(p)) return 'hidden'; // Rin missions exist only for the bloodline
  if (m.clan === 'vex' && (!p.vex || !p.vex.found || p.clan === 'rin' || (!p.vex.shards.length && !p.missions.active[m.id] && !p.missions.done.includes(m.id)))) return 'hidden'; // bug hunt 2: no rift/shards spawn in the world yet, so the chain stays hidden until a shard is found (leaving the Vex clan set found and showed a quest line nobody could finish) // v1.109: Vex chain appears once the hidden rift is found (one secret bloodline per shinobi)
  if (m.vx && m.vx !== curVillage(p) && !p.missions.active[m.id]) return 'hidden'; // 1.2: a village's own board missions show in that village
  if (m.type === 'chain') { // v1.116 the Sealed Beast trial; v1.117.4b: a Jonin can accept it from the board (it was stuck on Locked for everyone)
    if (p.missions.done.includes(m.id) || sbDone(p)) return 'done';
    if (m.reqRank && rankIndex(rankOf(p)) < rankIndex(m.reqRank)) return 'locked';
    return sbActive(p) || p.missions.active[m.id] ? 'active' : 'available'; }
  if (!m.repeat && p.missions.done.includes(m.id)) return 'done';
  if (m.req && !p.missions.done.includes(m.req)) return 'locked'; // story chain is a later wave: listed with its requirements, never startable
  if (m.reqRank && rankIndex(rankOf(p)) < rankIndex(m.reqRank)) return 'locked';
  if (p.missions.active[m.id]) return 'active';
  if (m.minLevel && p.level < m.minLevel) return 'locked';
  return 'available';
}
export function missionById(id) { return MISSIONS.find(x => x.id === id); } // v1.117.4b
export function acceptMission(p, id) {
  const m = MISSIONS.find(x => x.id === id); if (!m || missionStatus(p, m) !== 'available') return false;
  p.missions.active[id] = { progress: 0 }; p.missions.tracked = id;
  bus.emit('mission', { type: 'accepted', mission: m }); if (m.type === 'chain') bus.emit('sbAccepted', { id }); else checkCollect(p); return true;
}
export function abandonMission(p, id) {
  const m = MISSIONS.find(x => x.id === id);
  if ((m && m.type === 'chain') || id === 'sealedbeast') {
    if (!p.missions.active[id] && !sbActive(p)) return false;
    sbCancel(p); delete p.missions.active[id];
    if (p.missions.tracked === id) p.missions.tracked = Object.keys(p.missions.active)[0] || null;
    bus.emit('mission', { type: 'abandoned', id }); return true;
  }
  if (!p.missions.active[id]) return false; delete p.missions.active[id];
  if (p.missions.tracked === id) p.missions.tracked = Object.keys(p.missions.active)[0] || null;
  bus.emit('mission', { type: 'abandoned', id }); return true;
}
export function missionProgress(p, id) {
  const m = MISSIONS.find(x => x.id === id); const st = p.missions.active[id];
  if (m && m.type === 'chain' && (st || sbActive(p))) return { m, progress: Math.min(ensureSb(p).step, m.count) };
  if (!m || !st) return null;
  return { m, progress: m.type === 'collect' ? Math.min(invCount(p, m.target), m.count) : st.progress };
}
function completeMission(p, m) {
  delete p.missions.active[m.id];
  if (m.repeat) { p.missions.runs = p.missions.runs || {}; p.missions.runs[m.id] = (p.missions.runs[m.id] || 0) + 1; } else p.missions.done.push(m.id);
  if (m.type === 'collect') removeItem(p, m.target, m.count);
  p.ryo += m.ryo; bus.emit('ryo');
  if (p.missions.tracked === m.id) p.missions.tracked = Object.keys(p.missions.active)[0] || null;
  bus.emit('mission', { type: 'complete', mission: m });
  if (m.clan === 'rin') applyRinReward(p, m.id);
  if (m.clan === 'vex') applyVexReward(p, m.id);
  addXp(p, m.xp, 'mission');
}
export function bump(p, type, target) { // 1.2: exported for village missions; skips ids whose data is not loaded
  for (const id of Object.keys(p.missions.active)) {
    const m = MISSIONS.find(x => x.id === id);
    if (m && m.type === type && m.target === target && !(m.clan && clanOff(m.clan))) {
      p.missions.active[id].progress += 1;
      bus.emit('mission', { type: 'progress', mission: m });
      if (p.missions.active[id].progress >= m.count) completeMission(p, m);
    }
  }
}
export function checkCollect(p) {
  for (const id of Object.keys(p.missions.active)) {
    const m = MISSIONS.find(x => x.id === id);
    if (m && m.type === 'collect' && invCount(p, m.target) >= m.count && !(m.clan && clanOff(m.clan))) completeMission(p, m);
    else if (m && m.target === 'rinrecord' && p.rin && !clanOff('rin')) { const a = p.missions.active[id]; a.progress = Math.max(a.progress, Math.min(p.rin.records.length, m.count)); if (a.progress >= m.count) completeMission(p, m); } // v1.120.24i: records read before the mission count (the "last scroll" got stuck at 3/4)
  }
}
export function onVexShard(p, i) { p.vex = p.vex || { found: true, shards: [], awake: false }; if (p.vex.shards.includes(i)) return false; p.vex.shards.push(i); bump(p, 'read', 'vexshard'); return true; }
// v1.109 Vex rewards: the Guardian gives the clan + its 5 techniques, the trial gives God of the Void + its 4.
export function applyVexReward(p, id) {
  const give = (ids) => { for (const j of ids) if (!p.unlocked.includes(j)) p.unlocked.push(j); };
  if (id === 'vex3') { changeClan(p, 'vex'); give(VEX_CLAN_TECH); const s = p.jutsuSlots; for (const [i, j] of [[0, 'vex_punish'], [1, 'vex_breaker'], [2, 'vex_rupture']]) if (!s.includes(j)) s[i] = j; }
  if (id === 'vex4') { p.vex.awake = true; give(VEX_AWAKE_TECH); }
  bus.emit('vexReward', { id }); bus.emit('stats');
}
export function onRead(p, recordId) { if (!p.rin.records.includes(recordId)) { p.rin.records.push(recordId); bump(p, 'read', 'rinrecord'); return true; } return false; }
// Rin mission rewards: eye stage-ups and techniques (game/rinPowers.js listens for the event to play the awakening).
export function applyRinReward(p, missionId) {
  const r = RIN_REWARDS[missionId]; if (!r) return null;
  if (r.heritage) p.rin.heritage = true;
  if (r.stage && (p.powers.eyes.rinshogan || 0) < r.stage) p.powers.eyes.rinshogan = r.stage;
  for (const j of r.jutsu || []) { if (!p.unlocked.includes(j)) p.unlocked.push(j); const free = p.rin.slots.indexOf(null); if (free >= 0 && !p.rin.slots.includes(j)) p.rin.slots[free] = j; }
  if (r.origin) p.rin.origin = true;
  bus.emit('rinReward', { id: missionId, reward: r }); bus.emit('stats'); return r;
}
// Clan change (clan roll / reroll / owner). Swaps the clan signature on the jutsu bar. Leaving the Rin clan strips Rin powers unless the owner granted them.
export function changeClan(p, id) {
  if (!CLANS[id]) return false; const old = CLANS[p.clan].signature, nw = CLANS[id].signature;
  const i = p.jutsuSlots.indexOf(old); if (i >= 0) p.jutsuSlots[i] = nw; else if (!p.jutsuSlots.includes(nw)) p.jutsuSlots[3] = nw;
  if (p.clan === 'rin' && id !== 'rin' && !p.rin.adminGranted) resetRin(p);
  if (p.clan === 'vex' && id !== 'vex' && !(p.vex && p.vex.adminGranted)) { p.unlocked = p.unlocked.filter(j => !VEX_TECH_IDS.includes(j)); p.jutsuSlots = p.jutsuSlots.map(j => VEX_TECH_IDS.includes(j) ? BASE_JUTSU[0] : j); p.missions.done = p.missions.done.filter(m => !/^vex\d/.test(m)); for (const m of Object.keys(p.missions.active)) if (/^vex\d/.test(m)) delete p.missions.active[m]; p.vex = { found: true, shards: [], awake: false }; }
  if (p.ck && p.clan === 'toji' && id !== 'toji') { for (const w of p.ck.toji.wyrm) if (w) addItem(p, w, 1); p.ck.toji.wyrm = p.ck.toji.wyrm.map(() => null); p.ck.page = 0; } // v1.118 the Hoard Wyrm hands its weapons back
  p.clan = id; if (id === 'rin') { p.rinRolled = true; if (!p.rin.slots.includes('rin_perception')) { const f = p.rin.slots.indexOf(null); if (f >= 0) p.rin.slots[f] = 'rin_perception'; } } bus.emit('stats'); return true;
}
export function resetRin(p) {
  delete p.powers.eyes.rinshogan; p.unlocked = p.unlocked.filter(j => !RIN_TECH_IDS.includes(j));
  p.jutsuSlots = p.jutsuSlots.map(j => (RIN_TECH_IDS.includes(j) && j !== CLANS[p.clan].signature) ? BASE_JUTSU[0] : j);
  p.missions.done = p.missions.done.filter(m => !/^rin\d/.test(m)); for (const m of Object.keys(p.missions.active)) if (/^rin\d/.test(m)) delete p.missions.active[m];
  const keepEye = p.rin.eye; p.rin = { ...defaultRin(), eye: keepEye }; bus.emit('stats');
}
export function onKill(p, kind) { p.kills += 1; if (kind === 'boss') p.bossKills += 1; bump(p, 'kill', kind); }
export function onTrain(p) { bump(p, 'train', 'dummy'); }
// v1.116 Jutsu Mastery: every cast gives mastery xp for that jutsu; 10 levels; each level = +3% damage, -2% cooldown, cheaper at Master+.
export const MASTERY_XP = [0, 30, 80, 150, 250, 380, 550, 760, 1020, 1340];
export const MASTERY_TIERS = [[10, 'Grandmaster', '#ffd34a'], [7, 'Master', '#ff8a3d'], [5, 'Expert', '#b46bff'], [3, 'Adept', '#4fa3ff'], [1, 'Novice', '#c8c8c8']];
export const MASTERY_XP_PER_CAST = 10;
export function masteryOf(p, id) {
  const m = (p && p.jm && p.jm[id]) || { xp: 0, casts: 0 }; let lvl = 1;
  for (let i = 0; i < MASTERY_XP.length; i++) if (m.xp >= MASTERY_XP[i]) lvl = i + 1;
  const cur = MASTERY_XP[lvl - 1], next = MASTERY_XP[lvl] ?? null;
  const tier = MASTERY_TIERS.find(t => lvl >= t[0]);
  return { lvl, xp: m.xp, casts: m.casts || 0, best: m.best || 0, first: m.first || null, cur, next, pct: next == null ? 1 : (m.xp - cur) / (next - cur), tier: tier[1], color: tier[2], dmgMul: 1 + 0.03 * (lvl - 1), cdMul: 1 - 0.02 * (lvl - 1), costMul: lvl >= 7 ? 0.9 : 1 };
}
export function onJutsu(p, id) {
  bump(p, 'jutsu', 'any');
  if (!JUTSU[id]) return;
  sbEvent(p, { type: 'cast' }); try { PG.onCast(p, id); W2.checkW2(p); } catch (e) { console.warn(e); } // v1.116 clan / element / eye / beast progression
  p.jm = p.jm || {}; const before = masteryOf(p, id).lvl;
  const m = p.jm[id] = p.jm[id] || { xp: 0, casts: 0, first: Date.now() };
  m.casts = (m.casts || 0) + 1; m.xp = Math.min(MASTERY_XP[MASTERY_XP.length - 1], (m.xp || 0) + MASTERY_XP_PER_CAST);
  const after = masteryOf(p, id);
  if (after.lvl > before) {
    m.best = Math.max(m.best || 0, after.lvl);
    bus.emit('toast', { text: `🌀 ${JUTSU[id].name} mastery Lv ${after.lvl} · ${after.tier}: +${Math.round((after.dmgMul - 1) * 100)}% damage, -${Math.round((1 - after.cdMul) * 100)}% cooldown${after.lvl === 7 ? ', -10% chakra cost' : ''}`, kind: 'good' });
    bus.emit('mastery', { id, lvl: after.lvl });
  }
}
export function onTalk(p, npcId) { if (!p.talkedTo.includes(npcId)) p.talkedTo.push(npcId); bump(p, 'talk', npcId); sbEvent(p, { type: 'talk', id: npcId }); }
export function onCollect(p, id) { addItem(p, id, 1); bus.emit('mission', { type: 'progress' }); checkCollect(p); }

// ---- save/load ----
// v1.101 save slots (Trae, Nov 9): 3 free slots + 2 locked until any of your shinobi reaches Kage rank.
// Slot 1 keeps the original key, so every save from before v1.101 is slot 1 untouched.
export const SLOT_COUNT = 5, FREE_SLOTS = 3, SLOT_UNLOCK_RANK = 'Kage-level';
const SLOT_KEY = 'shinobi_legacy_slot';
export function slotKey(i = currentSlot()) { return i === 0 ? SAVE_KEY : SAVE_KEY + '_s' + (i + 1); }
export function currentSlot() { try { const n = parseInt(localStorage.getItem(SLOT_KEY) || '0', 10); return n >= 0 && n < SLOT_COUNT ? n : 0; } catch (e) { return 0; } }
export function setSlot(i) { try { localStorage.setItem(SLOT_KEY, String(i)); } catch (e) {} }
// v1.116 data protection (spec §13): every save is verified by reading it back; the last good save is kept as a backup
// (slot key + '_bak', refreshed at most once a minute) and a broken or unreadable save loads from that backup instead.
// If storage refuses the write, the game keeps the progress in memory, warns once, and retries (main.js).
export const saveHealth = { ok: true, fails: 0, lastOk: 0, lastErr: '' };
// v1.120.17 gear that showed nothing on the character was retired. A save that still holds some loses it once, gets ryo back (the Academy Kunai becomes the 3D Field Kunai) and one toast (p.gearRefund, read by main.js).
const RETIRED = { tempered: 300, vest: 180, sandals: 260, kusanagi: 2000, samehada: 2000, kubikiri: 2000, kiba: 2000, hiramekarei: 2000, sagerobe: 2000, samurai: 2000, kagehat: 2000, windboots: 1200, fangblade: 1200, joninband: 1200, v_leafvest: 420, v_fireband: 650, v_leafblade: 1200, v_hoseal: 1200, v_sandcloak: 520, v_windfan: 700, v_puppetcharm: 1200, v_kazeveil: 1200, v_wsandals: 480, v_mistkunai: 320, v_tide: 900, v_mistcutter: 1200, v_mizucoat: 1200, v_gauntlets: 650, v_stormplate: 780, v_raijin: 1200, v_raimantle: 1200, v_granite: 800, v_hammer: 1200, v_tsucrest: 1200 };
export function retireGear(p) { const inv = p.inventory || (p.inventory = {}), eq = p.equipment; let n = 0, hit = 0;
  for (const id of ['kunai', ...Object.keys(RETIRED)]) { const c = inv[id] || 0, on = Object.keys(eq).filter(s => eq[s] === id); if (!c && !on.length) continue; hit = 1; delete inv[id];
    if (id === 'kunai') { inv.g3_fkunai = inv.g3_fkunai || 1; for (const s of on) eq[s] = 'g3_fkunai'; } else { for (const s of on) eq[s] = null; n += RETIRED[id] * Math.max(1, Math.min(c, 3)); } }
  if (hit) { p.ryo = (p.ryo || 0) + n; p.gearRefund = n || -1; } return n; }
let bakAt = {};
export function save(p) {
  const key = slotKey();
  try {
    clampStats(p); const json = JSON.stringify({ ...p, savedAt: Date.now() });
    let prev = null; try { prev = localStorage.getItem(key); } catch (e) {}
    try { localStorage.setItem(key, json); }
    catch (e) { for (let i = 0; i < SLOT_COUNT; i++) if (i !== currentSlot()) try { localStorage.removeItem(slotKey(i) + '_bak'); } catch (er) {} localStorage.setItem(key, json); } // full storage: drop other slots' backups, retry once
    if (localStorage.getItem(key) !== json) throw new Error('save did not verify');
    const now = Date.now(); if (prev && prev !== json && (!bakAt[key] || now - bakAt[key] > 60000)) { try { JSON.parse(prev); localStorage.setItem(key + '_bak', prev); bakAt[key] = now; } catch (e) {} }
    saveHealth.ok = true; saveHealth.fails = 0; saveHealth.lastOk = now; return true;
  } catch (e) { console.warn('save failed', e); saveHealth.ok = false; saveHealth.fails++; saveHealth.lastErr = String(e && e.message || e); bus.emit('saveFailed', saveHealth); return false; }
}
function parseSave(raw) { try { const p = JSON.parse(raw); return p && p.version === 1 && CLANS[p.clan] ? p : null; } catch (e) { return null; } }
export function loadSlot(i) {
  try {
    const raw = localStorage.getItem(slotKey(i)); let p = raw ? parseSave(raw) : null;
    if (!p) { const bak = localStorage.getItem(slotKey(i) + '_bak'); p = bak ? parseSave(bak) : null; if (p) { p.restoredFromBackup = Date.now(); console.warn('save', i, 'restored from backup'); } }
    if (!p) return null;
    // forward-compat defaults
    p.missions = p.missions || { active: {}, done: [], tracked: null };
    { const M = p.missions; if (!M.active || typeof M.active !== 'object') M.active = {}; if (!Array.isArray(M.done)) M.done = []; for (const [id, st] of Object.entries(M.active)) { if (!st || typeof st !== 'object') M.active[id] = { progress: 0 }; else if (!Number.isFinite(st.progress)) st.progress = Math.max(0, parseInt(st.progress, 10) || 0); } } // kill-count fix: additive repair, an active mission's counter is always a number so kills add to it
    p.talkedTo = p.talkedTo || []; p.equipment = p.equipment || { weapon: null, armor: null, feet: null, head: null };
    ensureExtras(p); retireGear(p); clampStats(p);
    { const js0 = (p.jutsuSlots || []).slice(0, 10); const keep = js0.length >= 4 && js0.filter(j => JUTSU[j]).length >= (js0.length === 4 ? 2 : 1); // bug hunt 2: one removed/renamed jutsu id used to reset the whole bar to the defaults; now only that slot is refilled
      if (keep) { const fill = [...BASE_JUTSU, CLANS[p.clan].signature].filter(j => JUTSU[j] && !js0.includes(j)); p.jutsuSlots = js0.map((j, i) => JUTSU[j] ? j : j && i < 4 ? (fill.shift() || BASE_JUTSU[0]) : null); } else p.jutsuSlots = js0.filter(j => JUTSU[j]); }
    if (p.jutsuSlots.length < 4) p.jutsuSlots = [...BASE_JUTSU, CLANS[p.clan].signature];
    while (p.jutsuSlots.length < 10) p.jutsuSlots.push(null); // v1.120.1 slots 5-10 (additive, start empty)
    ER.fixSlots(p); // v1.120.24k
    return p;
  } catch (e) { console.warn('load failed', e); return null; }
}
export function load() { return loadSlot(currentSlot()); }
export function listSlots() { const out = []; for (let i = 0; i < SLOT_COUNT; i++) out.push(loadSlot(i)); return out; }
export function hasKageShinobi(slots = listSlots()) { const need = rankIndex(SLOT_UNLOCK_RANK); return slots.some(p => p && rankIndex(rankOf(p)) >= need); }
export function slotUnlocked(i, slots) { return i < FREE_SLOTS || hasKageShinobi(slots) || !!(slots || listSlots())[i]; }
export function hasSave() { return !!load(); }
export function deleteSave(i = currentSlot()) { try { localStorage.removeItem(slotKey(i)); localStorage.removeItem(slotKey(i) + '_bak'); } catch (e) {} }

export const DEFAULT_KEYS = {
  forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD',
  jump: 'Space', dodge: 'ShiftLeft', block: 'KeyQ', light: 'KeyJ', heavy: 'KeyK',
  throw: 'KeyF', interact: 'KeyE', pill: 'KeyH', beast: 'KeyG', sage: 'KeyV', gates: 'KeyB',
  rin1: 'Shift+Digit1', rin2: 'Shift+Digit2', rin3: 'Shift+Digit3', rin4: 'Shift+Digit4', origin: 'KeyT', // v1.120.7 clan bar on Shift+1-4 (F-keys need fn on a Mac)
  realm: 'KeyR',
  formUp: 'KeyY', formDown: 'KeyU', formSkill: 'KeyX', baryon: 'KeyZ', fullbeast: 'KeyN',
  jutsu1: 'Digit1', jutsu2: 'Digit2', jutsu3: 'Digit3', jutsu4: 'Digit4', jutsu5: 'Digit5', jutsu6: 'Digit6', jutsu7: 'Digit7', jutsu8: 'Digit8', jutsu9: 'Digit9', jutsu10: 'Digit0', // v1.120.1 10 slots; the Rin / clan bar moved from 5-8 to F1-F4
  menu: 'Tab', inventory: 'KeyI', map: 'KeyM', stats: 'KeyC', shiftlock: 'ShiftRight',
  susanoo: 'KeyP', // v1.117.x Susanoo (Eternal Mangekyo)
  sus9: '', // v1.120.1 key 9 is jutsu slot 9, which is also Susanoo move 9; v1.117.x Susanoo move slot 9 (keys 1-8 reuse the jutsu / Rin slots while it stands)
};
export const ACTION_LABELS = {
  forward: 'Move forward', back: 'Move back', left: 'Move left', right: 'Move right',
  shiftlock: 'Shift lock (toggle; L-Ctrl also works)', jump: 'Jump', dodge: 'Dodge', block: 'Block (hold)', light: 'Light attack', heavy: 'Heavy attack',
  throw: 'Throw shuriken', interact: 'Talk / interact', pill: 'Use healing pill', beast: 'Beast cloak (jinchuriki)', sage: 'Sage Mode', gates: 'Open next gate',
  rin1: 'Clan bar 1 (Rin / clan technique)', rin2: 'Clan bar 2', rin3: 'Clan bar 3', rin4: 'Clan bar 4', origin: 'Divine Origin (Rin)', realm: 'Inner Realm (jinchuriki)', formUp: 'Beast mode: next tail / next form', formDown: 'Beast mode: step back', formSkill: 'Beast form ability (Tailed Beast Bomb in full beast)', susanoo: 'Susanoo (Eternal Mangekyo)', sus9: 'Susanoo move 9 (Starfall Volley)', baryon: 'Baryon Mode', fullbeast: 'Full tailed beast (sync 8)',
  ...Object.fromEntries([...Array(10)].map((_, i) => ['jutsu' + (i + 1), 'Jutsu slot ' + (i + 1)])),
  menu: 'Game menu', inventory: 'Inventory', map: 'Map', stats: 'Stats',
};
export function defaultSettings() {
  return { master: 0.8, music: 0.5, sfx: 0.8, muted: false, quality: 'auto', drawDistance: 160, invertY: false, sensitivity: 1, intro: 'session', menuStyle: 'art', playCine: 'on', hudScale: 1, touchSize: 1, touchAlpha: 1, showMinimap: true, showTracker: true, waypoint: true, resScale: 1, brightness: 1, showFps: false, camShake: 1, showPlayers: true, showNames: true, chatFilter: true, keys: { ...DEFAULT_KEYS } };
}
// C11: settings fall back to sessionStorage when localStorage refuses (a game embedded in another site's iframe can have it blocked/partitioned).
const stores = () => { const out = []; try { out.push(localStorage); } catch (e) {} try { out.push(sessionStorage); } catch (e) {} return out; };
function readSettingsRaw() { for (const st of stores()) { try { const v = st.getItem(SETTINGS_KEY); if (v) return v; } catch (e) {} } return null; }
function writeSettingsRaw(json) { for (const st of stores()) { try { st.setItem(SETTINGS_KEY, json); return true; } catch (e) {} } return false; }
export function loadSettings() {
  const d = defaultSettings();
  try { const s = JSON.parse(readSettingsRaw() || 'null'); if (s) { const out = { ...d, ...s, keys: { ...d.keys, ...(s.keys || {}) } }; const k = out.keys;
    if (s.keys && !s.keys.jutsu5) { for (let i = 1; i <= 4; i++) if (k['rin' + i] === 'Digit' + (i + 4)) k['rin' + i] = d.keys['rin' + i]; if (k.sus9 === 'Digit9') k.sus9 = ''; } // v1.120.1 keys 5-0 go to jutsu slots 5-10
    for (let i = 1; i <= 4; i++) if (k['rin' + i] === 'F' + i) k['rin' + i] = d.keys['rin' + i]; // v1.120.7 the F1-F4 clan bar moves to Shift+1-4
    // C11: everyone sees the new main menu once (older saved settings often still say 'classic' from the old art menu); picking Classic again sticks
    try { if (!localStorage.getItem('sl_mm3_default')) { localStorage.setItem('sl_mm3_default', '1'); if (out.menuStyle === 'classic') { out.menuStyle = 'art'; writeSettingsRaw(JSON.stringify({ ...s, menuStyle: 'art' })); } } } catch (e) {}
    return out; } } catch (e) {}
  try { localStorage.setItem('sl_mm3_default', '1'); } catch (e) {}
  return d;
}
export function saveSettings(s) { writeSettingsRaw(JSON.stringify(s)); bus.emit('settings', s); }
export function saveMenuStyle(v) { try { const s = JSON.parse(readSettingsRaw() || 'null') || defaultSettings(); s.menuStyle = v; writeSettingsRaw(JSON.stringify(s)); } catch (e) {} }

// v4 villages: where you are now, and where you appear there. New characters (spawnV4) appear at the v4 spawn point of the village;
// saves from before v4 keep the spawn they always had (the old offsets). Travelling sets p.at; the home village (p.village) never changes by travel.
export function curVillage(p) { return p && p.at && VILLAGES[p.at] ? p.at : (p && VILLAGES[p.village] ? p.village : 'leaf'); }
export function spawnFor(p) { const id = curVillage(p); if (SPAWN_HOOK.fn) { const r = SPAWN_HOOK.fn(p, id); if (r) return r; } if (p && (p.spawnV4 || p.at !== p.village)) { const s = V4_SPAWN[id]; return { x: s[0], z: s[1], yaw: s[2] }; } const v = VILLAGES[id]; return { x: v.spawn[0], z: v.spawn[1], yaw: Math.PI }; }

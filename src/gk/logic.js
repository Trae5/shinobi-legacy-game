// v1.120.23 Goku Clan: pure data + rules (no DOM / three). Unit-tested in test/_gk_unit.mjs.
import { DBZ_ON } from '../core/dbz.js';
export const GK_ODDS = 10000000, GK_N = 64;
// form table: hair / aura / light colours, PvE + PvP multipliers (PvP kept close to fair), speed, defence, ki drain per second, ki to transform
export const FORMS = [
  { id: 'base', name: 'Base Form', short: 'Base', hair: 0x14141a, glow: 0x000000, aura: 0xfff1c8, aura2: 0xffffff, light: 0xfff0c0, bolt: 0, mul: 1, pvp: 1, spd: 1, def: 0, drain: 0, cost: 0, lv: 1 },
  { id: 'ss', name: 'Super Saiyan', short: 'SS', hair: 0xffd23c, glow: 0xffa800, aura: 0xffcc30, aura2: 0xfff2a0, light: 0xffc850, bolt: 0, mul: 1.25, pvp: 1.06, spd: 1.06, def: 0.04, drain: 0.9, cost: 20, lv: 10 },
  { id: 'ss2', name: 'Super Saiyan 2', short: 'SS2', hair: 0xffe866, glow: 0xffc000, aura: 0xffe040, aura2: 0xfffbd0, light: 0xffe070, bolt: 0xbfe6ff, mul: 1.45, pvp: 1.09, spd: 1.08, def: 0.06, drain: 1.4, cost: 30, lv: 20 },
  { id: 'ss3', name: 'Super Saiyan 3', short: 'SS3', hair: 0xffc82a, glow: 0xff9a00, aura: 0xffb820, aura2: 0xffeb90, light: 0xffb040, bolt: 0xd8f0ff, mul: 1.7, pvp: 1.12, spd: 1.05, def: 0.06, drain: 2.6, cost: 45, lv: 30, long: 1, nobrow: 1 },
  { id: 'god', name: 'Super Saiyan God', short: 'God', hair: 0xd8142e, glow: 0xff2030, aura: 0xff3840, aura2: 0xffb070, light: 0xff4a40, bolt: 0, mul: 1.9, pvp: 1.14, spd: 1.12, def: 0.1, drain: 1.6, cost: 40, lv: 45, slim: 1 },
  { id: 'blue', name: 'Super Saiyan Blue', short: 'Blue', hair: 0x2ec4ff, glow: 0x0090ff, aura: 0x30a8ff, aura2: 0xc8f0ff, light: 0x40b0ff, bolt: 0x9fe8ff, mul: 2.1, pvp: 1.16, spd: 1.14, def: 0.12, drain: 2.2, cost: 50, lv: 60, orbit: 1 },
  { id: 'ui', name: 'Ultra Instinct', short: 'UI', hair: 0xdfe6f2, glow: 0xb8c8ff, aura: 0xd8e4ff, aura2: 0xffffff, light: 0xdce8ff, bolt: 0xffffff, mul: 2.4, pvp: 1.18, spd: 1.2, def: 0.14, drain: 2.8, cost: 70, lv: 75, eyes: 0xeef4ff, dodge: 0.3, orbit: 1 },
];
// requirements per form: [label, value fn, need]. Counters live in p.gk.c: k (kills by form), b (bosses by form), h (hits by form), d (perfect dodges by form), cs (charge seconds)
export const REQ = [
  [],
  [['Level', 0, 10], ['Base Form mastery', 0, 100, 'm0'], ['Quest · Rage Awakening: defeat foes in Base Form', 0, 30, 'k0']],
  [['Level', 0, 20], ['Super Saiyan mastery', 0, 100, 'm1'], ['Boss · defeat a boss as a Super Saiyan', 0, 1, 'b1'], ['Training · land hits as a Super Saiyan', 0, 60, 'h1']],
  [['Level', 0, 30], ['Super Saiyan 2 mastery', 0, 100, 'm2'], ['Energy mastery · charge ki (seconds, total)', 0, 45, 'cs'], ['Boss · defeat bosses as SS2', 0, 2, 'b2']],
  [['Level', 0, 45], ['Super Saiyan 3 mastery', 0, 100, 'm3'], ['Quest · Ritual of Apples: collect hidden apples', 0, 8, 'ap'], ['Boss · defeat bosses as SS3', 0, 3, 'b3']],
  [['Level', 0, 60], ['Super Saiyan God mastery', 0, 100, 'm4'], ['Training · perfect dodges as a God', 0, 30, 'd4'], ['Boss · defeat bosses as a God', 0, 4, 'b4']],
  [['Level', 0, 75], ['Super Saiyan Blue mastery', 0, 100, 'm5'], ['Training · perfect dodges in Blue', 0, 60, 'd5'], ['Boss · defeat bosses in Blue', 0, 6, 'b5'], ['Quest · The Silent Orchard: hidden apples found', 0, 20, 'ap']],
];
export function ensureGk(p) { // additive: p.gk is never wiped
  const g = p.gk && typeof p.gk === 'object' ? p.gk : {};
  if (!Array.isArray(g.ap)) g.ap = []; if (!Array.isArray(g.un)) g.un = [0]; if (!Array.isArray(g.m)) g.m = [];
  while (g.m.length < 7) g.m.push(0); if (!g.c || typeof g.c !== 'object') g.c = {}; for (const k of ['k', 'b', 'h', 'd']) { if (!Array.isArray(g.c[k])) g.c[k] = []; while (g.c[k].length < 7) g.c[k].push(0); }
  if (typeof g.c.cs !== 'number') g.c.cs = 0; if (typeof g.f !== 'number') g.f = 0; if (typeof g.ki !== 'number') g.ki = 60; if (g.v === undefined) g.v = 1;
  p.gk = g; return g;
}
export const owns = (p) => DBZ_ON && !!p && p.clan === 'goku'; // v1.120.24m test hosts only
export function reqValue(p, key) { const g = ensureGk(p); if (!key) return p.level || 1; if (key === 'ap') return g.ap.length; if (key === 'cs') return Math.floor(g.c.cs);
  const t = key[0], i = +key.slice(1); if (t === 'm') return Math.floor(g.m[i] || 0); return g.c[t] ? g.c[t][i] || 0 : 0; }
// the requirement rows for form f: [{ label, have, need, done }]
export function reqs(p, f) { return (REQ[f] || []).map(r => { const have = reqValue(p, r[3]); return { label: r[0], have, need: r[2], done: have >= r[2] }; }); }
export const unlocked = (p, f) => f === 0 || ensureGk(p).un.includes(f);
// a form unlocks only in order (UI last), and only when every requirement is met
export function canUnlock(p, f) { if (f < 1 || f > 6 || unlocked(p, f) || !unlocked(p, f - 1)) return false; return reqs(p, f).every(r => r.done); }
export function tryUnlocks(p) { const out = []; for (let f = 1; f <= 6; f++) if (canUnlock(p, f)) { ensureGk(p).un.push(f); out.push(f); } return out; }
export function highest(p) { let h = 0; for (let f = 1; f <= 6; f++) if (unlocked(p, f)) h = f; return h; }
// T: the next unlocked form up; at the top it powers back down to Base
export function nextForm(p, cur) { const h = highest(p); if (cur >= h) return 0; for (let f = cur + 1; f <= 6; f++) if (unlocked(p, f)) return f; return 0; }
// the remote visual key other players read (hair / aura / kc): '' at Base with nothing going on, so a power-down clears it (v1.120.23c)
export function formKey(form, trTo = null, charging = false) { const f = trTo != null ? trTo : form; return f || charging || trTo != null ? 'gk' + f + (charging ? 'c' : '') : ''; }
// mastery gains (per event), capped at 100
export const GAIN = { kill: 2.2, boss: 12, hit: 0.12, chargeSec: 0.7, formSec: 0.08 };
export function addMastery(p, f, n) { const g = ensureGk(p); g.m[f] = Math.min(100, (g.m[f] || 0) + n); return g.m[f]; }
// damage multiplier: PvE uses the form's full multiplier, a duel opponent (PvP) only its small pvp one
export function dmgMul(f, pvp) { const F = FORMS[f] || FORMS[0]; return pvp ? F.pvp : F.mul; }
export function defMul(f, pvp) { const F = FORMS[f] || FORMS[0]; return 1 - (pvp ? F.def * 0.5 : F.def); }
// the 1 in 10,000,000 check (the server runs the same comparison with its own crypto random)
export const rollWins = (u) => u < 1 / GK_ODDS;
// moves per form: Shift+1..4; slot 4 is the ultimate. kind picks the animation + VFX, pw = damage power, ki = ki cost, cd = seconds
const M = (name, kind, pw, ki, cd, o = {}) => ({ name, kind, pw, ki, cd, ...o });
export const MOVES = [
  [M('Ki Blast', 'volley', 9, 6, 2.5, { n: 3 }), M('Rush Strike', 'rush', 16, 10, 6), M('Ki Wave', 'beam', 30, 22, 12, { w: 0.5 }), M('Power Burst', 'nova', 34, 30, 22, { r: 6, ult: 1 })],
  [M('Golden Volley', 'volley', 11, 6, 2.2, { n: 5 }), M('Meteor Rush', 'rush', 22, 10, 5.5), M('Golden Ki Wave', 'beam', 42, 22, 11, { w: 0.65 }), M('Golden Eruption', 'nova', 60, 35, 24, { r: 8, ult: 1 })],
  [M('Spark Volley', 'volley', 12, 6, 2, { n: 6, bolt: 1 }), M('Thunder Rush', 'rush', 26, 12, 5, { bolt: 1 }), M('Lightning Ki Wave', 'beam', 50, 24, 11, { w: 0.7, bolt: 1 }), M('Storm Breaker', 'storm', 74, 40, 26, { r: 9, ult: 1 })],
  [M('Mane Barrage', 'barrage', 6, 10, 6, { n: 10 }), M('Dragon Fist', 'fist', 48, 22, 10), M('Great Ki Wave', 'beam', 64, 30, 13, { w: 1 }), M('Golden Dragon Nova', 'nova', 92, 50, 30, { r: 11, ult: 1, crack: 1 })],
  [M('Crimson Palm', 'volley', 18, 8, 2.6, { n: 3, big: 1 }), M('Divine Step', 'rush', 30, 12, 5), M('Crimson Ki Wave', 'beam', 70, 28, 12, { w: 0.8 }), M('God Flame Pillar', 'pillar', 100, 48, 28, { r: 7, ult: 1 })],
  [M('Azure Barrage', 'barrage', 8, 10, 5.5, { n: 14 }), M('Blue Flash', 'rush', 34, 12, 4.5, { blink: 1 }), M('Azure Ki Wave', 'beam', 82, 30, 12, { w: 0.9, bolt: 1 }), M('Blue Supernova', 'nova', 118, 55, 30, { r: 12, ult: 1, orbit: 1 })],
  [M('Silver Step', 'step', 40, 12, 3.5), M('Silent Barrage', 'barrage', 9, 12, 5, { n: 16 }), M('Silver Ki Wave', 'beam', 96, 32, 12, { w: 0.9 }), M('Instinct Severance', 'sever', 140, 60, 32, { r: 14, ult: 1 })],
];
// move damage: power x form multiplier (PvP: the pvp multiplier and a 0.7 power cap so duels stay fair)
export const moveDmg = (f, mv, pvp) => Math.round(mv.pw * (pvp ? 0.7 * FORMS[f].pvp : FORMS[f].mul) * 10) / 10;
// world apples: 64 spots from a fixed seed, spread over the open world, never in water (h > 0.2), never in the 5 village squares
export function appleSpots(heightFn, WORLD = 200, avoid = [], seed = 0x5a1ad) {
  let s = seed >>> 0; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out = []; let guard = 0;
  while (out.length < GK_N && guard++ < 20000) {
    const x = (r() * 2 - 1) * (WORLD - 12), z = (r() * 2 - 1) * (WORLD - 12); const y = heightFn(x, z);
    if (!(y > 0.2) || avoid.some(a => Math.hypot(a[0] - x, a[1] - z) < (a[2] || 22))) continue;
    if (out.some(o => Math.hypot(o[0] - x, o[2] - z) < 18)) continue;
    out.push([+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)]);
  }
  return out;
}

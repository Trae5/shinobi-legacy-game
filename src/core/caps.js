// v4: hard stat caps, all in ONE table, enforced by ONE function (clampStats). Nothing — normal play, stacked modes, items,
// the admin panel or the console — can push a stat past these. clampStats(p) runs on every stat recompute (state.derived),
// on load, on save, on level-up, on spending points, on items and after every admin action/console command.
export const STAT_CAPS = {
  level: 1000,           // character level (v1.122 Trae: max level 1000, then rebirth)
  attr: 999,             // each of STR / CHAKRA / AGI / VIT
  points: 3000,          // unspent attribute points
  ryo: 9999999,          // money
  maxHp: 50000, maxChakra: 50000, maxStamina: 5000,
  hpRegen: 500, chakraRegen: 500, staminaRegen: 500, // per second
  meleeMul: 25, jutsuMul: 25,   // base damage multipliers from attributes / clan / eyes / items
  crit: 0.75,            // crit chance
  armor: 0.9,            // passive damage reduction (items, clan)
  modeMul: 8,            // TOTAL outgoing multiplier from stacked modes (beast forms × Sage × Gates × Rin / Divine Origin)
  modeReduction: 0.9,    // TOTAL damage reduction from stacked modes (you always take at least 10%)
  hitDamage: 99999,      // any single hit
  jutsuDamage: 9999,     // per-jutsu damage (owner tuning + custom jutsu)
  itemStack: 999,        // copies of one item
  sync: 100, trust: 100,
  speed: 14, dash: 26,   // m/s (already enforced in state.js: MOVE_CAP / DASH_CAP)
};
const C = STAT_CAPS;
const clamp = (v, lo, hi) => { v = Number(v); if (!isFinite(v)) v = lo; return Math.min(hi, Math.max(lo, v)); };
export const capOf = (k) => C[k];
export function clampStats(p) {
  if (!p) return p;
  p.level = Math.round(clamp(p.level ?? 1, 1, C.level));
  p.reb = Math.round(clamp(p.reb ?? 0, 0, 99999)); // v1.122 rebirths
  if (p.attrs) for (const k of Object.keys(p.attrs)) p.attrs[k] = Math.round(clamp(p.attrs[k], 0, C.attr));
  p.points = Math.round(clamp(p.points ?? 0, 0, C.points));
  p.ryo = Math.round(clamp(p.ryo ?? 0, 0, C.ryo));
  p.xp = Math.max(0, Math.round(Number(p.xp) || 0));
  if (p.over) for (const k of ['maxHp', 'maxChakra', 'maxStamina', 'hpRegen', 'chakraRegen', 'staminaRegen']) if (p.over[k] != null && p.over[k] !== '') p.over[k] = clamp(p.over[k], 0, C[k]);
  if (p.inventory) for (const k of Object.keys(p.inventory)) p.inventory[k] = Math.round(clamp(p.inventory[k], 0, C.itemStack));
  const w = p.powers; if (w) { if (w.sync != null) w.sync = clamp(w.sync, 0, C.sync); if (w.trust) for (const k of Object.keys(w.trust)) w.trust[k] = clamp(w.trust[k], 0, C.trust); }
  if (p.jmods) for (const m of Object.values(p.jmods)) if (m && m.damage != null) m.damage = clamp(m.damage, 0, C.jutsuDamage);
  if (p.customJutsu) for (const c of p.customJutsu) if (c) c.damage = clamp(c.damage, 0, C.jutsuDamage);
  return p;
}
export function clampDerived(d) {
  for (const k of ['maxHp', 'maxChakra', 'maxStamina']) d[k] = Math.round(clamp(d[k], 1, C[k]));
  for (const k of ['hpRegen', 'chakraRegen', 'staminaRegen', 'meleeMul', 'jutsuMul']) d[k] = clamp(d[k], 0, C[k]);
  d.crit = clamp(d.crit, 0, C.crit); d.armor = clamp(d.armor, 0, C.armor);
  return d;
}
// stacked-mode multiplier: outgoing ≤ modeMul, incoming ≥ 1 - modeReduction
export const clampModeOut = (m) => Math.min(C.modeMul, m);
export const clampModeIn = (m) => Math.max(1 - C.modeReduction, m);
export const clampHit = (d) => Math.min(C.hitDamage, d);

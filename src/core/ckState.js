// v1.118 clan pack: save block + stat-sheet hooks (main bundle, pure logic). The heavy runtime is in the lazy chunks (site/ck_*.js).
import { CK_CLANS, defaultCk, ck2Derived } from './ckData.js';
import { ITEMS } from './data.js';

export function ensureCk(p) { // additive deep merge: missing keys get defaults, nothing is removed
  const d = defaultCk(); const c = p.ck && typeof p.ck === 'object' ? p.ck : {};
  for (const [k, v] of Object.entries(d)) { if (v && typeof v === 'object' && !Array.isArray(v)) c[k] = { ...v, ...(c[k] && typeof c[k] === 'object' ? c[k] : {}) }; else if (c[k] === undefined) c[k] = v; }
  if (!Array.isArray(c.toji.wyrm)) c.toji.wyrm = [null, null, null, null]; while (c.toji.wyrm.length < 4) c.toji.wyrm.push(null);
  p.ck = c; return c;
}
export const ckOf = (p, cid) => (p && p.ck && p.ck[cid]) || null;
// the Inverted Spear of Heaven: owned = in the bag, equipped or stored in the Hoard Wyrm
export function spearOwned(p) { return !!p && ((p.inventory && p.inventory.heavenspear > 0) || (p.equipment && p.equipment.weapon === 'heavenspear') || !!(p.ck && p.ck.toji && p.ck.toji.wyrm.includes('heavenspear'))); }
export function spearReady(p) { return !!p && ((p.equipment && p.equipment.weapon === 'heavenspear') || !!(p.ck && p.ck.toji && p.ck.toji.wyrm.includes('heavenspear'))); }
// Heavenly Monster: Toji clan + owns the spear + it is equipped or in the wyrm (a spear only in the bag does not count)
export function hmActive(p) { return !!p && p.clan === 'toji' && spearReady(p); }
export function wyrmSlots(p, lvl) { return hmActive(p) ? 6 : (lvl >= 5 ? 5 : 4); }
// the clan bar (keys 5-8 / touch) for a pack clan
export function ckBar(p) { const c = p && CK_CLANS[p.clan]; if (!c || !c.pack) return null; return (c.packB && hmActive(p) && p.ck && p.ck.page === 1) ? c.packB : c.pack; }
// Six Eyes: chakra costs -25%, cooldowns -15% on Gojo techniques
export function ckStatMul(p, j) { if (j && j.ck === 'gojo' && p && p.ck && p.ck.gojo && p.ck.gojo.awake) return { cost: 0.75, cd: 0.85 };
  if (j && j.ck === 'rimuru' && p && p.ck && p.ck.rimuru && (p.ck.rimuru.st || 0) >= 2) return { cost: 1, cd: p.ck.rimuru.st >= 4 ? 0.88 : 0.93 }; return null; } // drop 2: Rimuru quests 2 and 4
// stat sheet (called at the end of derived(), before the speed cap). lvl = clan mastery level.
export function ckDerived(p, d, lvl) {
  if (p.clan === 'toji') {
    d.maxChakra = Math.round(d.maxChakra * 0.4); d.jutsuMul *= 0.6; d.maxStamina = Math.round(d.maxStamina * 1.6); d.staminaRegen *= 1.4; d.jumpMul = 1.16; // sqrt(1.35): 35% higher jumps
    const wb = ((ITEMS[p.equipment && p.equipment.weapon] || {}).bonus) || {}; const s0 = d.attrs.str || 0; // weapon proficiency: weapon bonuses count x1.5
    d.meleeMul *= (1 + 0.08 * (s0 + 0.5 * (wb.str || 0))) / (1 + 0.08 * s0); d.crit += 0.003 * (wb.agi || 0);
    d.meleeMul *= 1 + 0.02 * (lvl - 1); d.maxHp = Math.round(d.maxHp * (1 + 0.02 * (lvl - 1))); if (lvl >= 3) d.armor += 0.04; if (lvl >= 7) d.dashMul = 1.15;
    d.techRes = 0.15; d.sense = lvl >= 9 ? 45 : 30;
    if (p.ck && p.ck.toji && p.ck.toji.awake) { d.dodgeCost = 9; d.sense += 15; }
    if (hmActive(p)) { d.hm = true; d.meleeMul *= 1.3; d.maxHp = Math.round(d.maxHp * 1.15); d.speed *= 1.1; d.armor += 0.08; d.dodgeIframes += 0.06; d.crit += 0.04; d.atkT = 0.83; d.sense = 50; }
  }
  if (p.clan === 'gojo' && p.ck && p.ck.gojo && p.ck.gojo.awake) d.limitless = 0.05;
  ck2Derived(p, d); // drop 2 (Anos / Rimuru / Jin-Woo), quest-gated
  return d;
}

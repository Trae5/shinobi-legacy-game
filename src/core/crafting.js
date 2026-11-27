// v1.116 crafting: materials, recipes, gear upgrades (+1..+5). Pure data + save logic.
import { ITEMS } from './data.js';
import { bus } from './events.js';
export const MATERIALS = ['scrap', 'herb', 'chakraore', 'beastfang'];
export const UPG_MAX = 5;
// recipes: needs {item:n}, ryo, minLevel
export const RECIPES = [
  { id: 'r_heal', out: 'healpill', n: 2, needs: { herb: 2 }, ryo: 0, desc: 'Two Healing Pills from forest herbs.' },
  { id: 'r_chakra', out: 'chakrapill', n: 1, needs: { herb: 1, chakraore: 1 }, ryo: 0, desc: 'A Chakra Pill.' },
  { id: 'r_shuriken', out: 'shuriken', n: 15, needs: { scrap: 2 }, ryo: 10, desc: '15 Shuriken from rogue steel.' },
];
export function ensureCraft(p) { if (!p.upg) p.upg = {}; if (!p.crafted) p.crafted = {}; return p; }
export function upgOf(p, id) { return (p && p.upg && p.upg[id]) || 0; }
export function upgCost(lvl) { return { needs: { scrap: 3 * (lvl + 1), chakraore: lvl >= 2 ? lvl - 1 : 0 }, ryo: 60 * (lvl + 1) }; }
export function canPay(p, needs, ryo) { if ((p.ryo || 0) < ryo) return false; for (const [k, v] of Object.entries(needs)) if (v > 0 && (p.inventory[k] || 0) < v) return false; return true; }
function pay(p, needs, ryo) { p.ryo -= ryo; for (const [k, v] of Object.entries(needs)) if (v > 0) { p.inventory[k] -= v; if (p.inventory[k] <= 0) delete p.inventory[k]; } }
export function craft(p, rid, addItem) {
  ensureCraft(p); const r = RECIPES.find(x => x.id === rid); if (!r) return 'Unknown recipe';
  if (r.minLevel && p.level < r.minLevel) return `Needs level ${r.minLevel}`;
  if (!canPay(p, r.needs, r.ryo)) return 'Not enough materials or ryo';
  pay(p, r.needs, r.ryo); addItem(p, r.out, r.n); p.crafted[r.id] = (p.crafted[r.id] || 0) + 1;
  bus.emit('ryo'); bus.emit('craft', { type: 'craft', id: rid, out: r.out }); return null;
}
export function upgrade(p, id) {
  ensureCraft(p); const it = ITEMS[id]; if (!it || it.kind !== 'equip') return 'Not gear';
  if (!(p.inventory[id] || Object.values(p.equipment || {}).includes(id))) return 'You do not own it';
  const lvl = upgOf(p, id); if (lvl >= UPG_MAX) return 'Already +5';
  const c = upgCost(lvl); if (!canPay(p, c.needs, c.ryo)) return 'Not enough materials or ryo';
  pay(p, c.needs, c.ryo); p.upg[id] = lvl + 1; bus.emit('ryo'); bus.emit('stats'); bus.emit('craft', { type: 'upgrade', id, lvl: lvl + 1 }); return null;
}
// each upgrade level adds +20% of the item's base bonus (rounded, at least +1 per stat)
export function upgBonus(p, id, base) { const l = upgOf(p, id); if (!l) return base; const o = {}; for (const [k, v] of Object.entries(base)) o[k] = v + Math.max(l, Math.round(v * 0.2 * l)); return o; }

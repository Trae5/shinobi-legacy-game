// v1.120 Element Roll (Trae, Nov 11 7:41 AM: "a roll system for elements" + "can get 2 elements"). Pure logic, no DOM.
// A player holds TWO chakra natures: p.elements = [slot 1, slot 2] (different elements, null = not rolled yet).
// Each matching jutsu gets an affinity bonus by the element's rarity, and trains that element's mastery 50% faster.
import { ELEMENTS, JUTSU, CLANS, BASE_JUTSU } from './data.js';
import { luckPick, luckOdds } from './luck.js'; // v1.120.20 🍀 Luck Boost

// weights out of 10000 (yin is the rarest)
export const EL_ROLL = [
  { id: 'fire', tier: 'Common', w: 2500 },
  { id: 'water', tier: 'Common', w: 2500 },
  { id: 'earth', tier: 'Common', w: 2200 },
  { id: 'wind', tier: 'Rare', w: 1300 },
  { id: 'lightning', tier: 'Rare', w: 1200 },
  { id: 'yin', tier: 'Legendary', w: 300 },
];
export const EL_ROLL_TOTAL = EL_ROLL.reduce((a, e) => a + e.w, 0);
export const EL_ICON = { fire: '🔥', water: '🌊', wind: '🍃', earth: '⛰', lightning: '⚡', yin: '☯' };
export const AFF_DMG = { Common: 0.10, Rare: 0.12, Legendary: 0.15 }; // +damage on jutsu of an element you hold
export const AFF_XP = 1.5; // element mastery xp multiplier for elements you hold
export const ELEMENT_SPIN_PRICE = 1000; // ryo at the shop (Old Man Tetsu), one per rank-up, 3 free once
export const EL_SLOTS = 2;
export const elTier = (id) => (EL_ROLL.find(e => e.id === id) || {}).tier || 'Common';

// roll one element; `exclude` = elements that can't land (the other slot's element)
export function rollElement(rng = Math.random, exclude = []) {
  return luckPick(EL_ROLL.filter(e => !exclude.includes(e.id)), rng); // v1.120.20 Luck Boost aware (x1 = the old weighted pick)
}
export function elOdds(exclude = []) {
  const pool = EL_ROLL.filter(e => !exclude.includes(e.id)), P = luckOdds(pool);
  return pool.map(e => ({ ...e, pct: P[e.id] * 100, oneIn: P[e.id] ? Math.round(1 / P[e.id]) : '∞' }));
}
export function simulateElements(n = 10000, rng = Math.random, exclude = []) { const out = {}; for (const e of EL_ROLL) out[e.id] = 0; for (let i = 0; i < n; i++) out[rollElement(rng, exclude)]++; return out; }

// the element a clan already carries (its clan techniques, else its signature jutsu's nature)
const NAT = { 'Fire Release': 'fire', 'Water Release': 'water', 'Wind Release': 'wind', 'Earth Release': 'earth', 'Lightning Release': 'lightning', 'Yin Release': 'yin', Yin: 'yin', 'Wood Release': 'earth', 'Ice Release': 'water', 'Lava Release': 'fire', 'Storm Release': 'lightning' };
export function clanElement(cid) {
  const t = JUTSU['cl_' + cid + '_1']; if (t && ELEMENTS[t.element]) return t.element;
  const c = CLANS[cid]; const s = c && JUTSU[c.signature]; if (!s) return null; if (ELEMENTS[s.element]) return s.element; return NAT[s.nature] || null;
}

// save block (additive): p.elements = [a, b]; p.elRoll = { gift, auto } ; never removes anything
export function ensureElements(p) {
  if (!p) return p;
  if (!Array.isArray(p.elements)) p.elements = [null, null]; // v1.120.24k elements come from the spin only
  while (p.elements.length < EL_SLOTS) p.elements.push(null);
  p.elements = p.elements.slice(0, EL_SLOTS).map(e => (ELEMENTS[e] ? e : null));
  if (p.elements[0] && p.elements[0] === p.elements[1]) p.elements[1] = null;
  p.elRoll = (p.elRoll && typeof p.elRoll === 'object') ? p.elRoll : {};
  if (!p.elRoll.gift) { p.elRoll.gift = 1; p.inventory = p.inventory || {}; p.inventory.elementspin = (p.inventory.elementspin || 0) + 3; } // 3 free Element Spins, once per character
  return p;
}
export const heldElements = (p) => (p && Array.isArray(p.elements) ? p.elements.filter(Boolean) : []);
export const holds = (p, el) => !!el && heldElements(p).includes(el);
// v1.120.24k (Trae: "uchiha ... if you spin fire you get a boost"): a clan's primary element (CLANS[id].aff), once rolled, stacks +15% dmg, -15% cost, 1.5x mastery xp
export const clanAff = (p, el) => holds(p, el) && CLANS[p.clan]?.aff == el;
export const affDmgMul = (p, el) => (holds(p, el) ? 1 + (AFF_DMG[elTier(el)] || 0.1) : 1) * (clanAff(p, el) ? 1.15 : 1);
export const affXpMul = (p, el) => (holds(p, el) ? AFF_XP : 1) * (clanAff(p, el) ? 1.5 : 1);
// the first roll of an empty slot is free
export const slotFree = (p, i) => !(p.elements || [])[i];
export function setElement(p, i, el) {
  if (!ELEMENTS[el] || i < 0 || i >= EL_SLOTS) return false; const other = p.elements[1 - i]; if (other === el) return false;
  p.elements[i] = el; p.elRoll.last = { i, el, at: Date.now() }; fixSlots(p); const s = p.jutsuSlots, st = EL_START[el], f = s ? s.indexOf(null) : -1; if (f >= 0 && !s.includes(st)) s[f] = st; return true;
}
// v1.120.24k (Trae: "players have to spin their element"): plain element ninjutsu (Fireball, Wind Blade, el_* techs, generic clan signatures)
// need that element rolled; clan/bloodline/eye/beast techs, custom + owner-granted jutsu never lock. Locked jutsu stay saved, only leave the slots.
export const EL_START = { fire: 'fireball', wind: 'windblade', water: 'el_water_1', earth: 'el_earth_1', lightning: 'el_lightning_1', yin: 'el_yin_1' };
export function elLock(p, id) {
  const j = JUTSU[id]; if (!j || !p || p.godmode || j.type !== 'Ninjutsu' || j.custom || (p.elFree || []).includes(id) || (p.kTest && p.kTest.id === id)) return null;
  const el = ELEMENTS[j.element] ? j.element : NAT[j.nature]; return el && !holds(p, el) ? el : null;
}
export function fixSlots(p) {
  if (!Array.isArray(p.jutsuSlots)) return; const s = p.jutsuSlots, fill = [...BASE_JUTSU, ...heldElements(p).map(e => EL_START[e])];
  for (let i = 0; i < s.length; i++) if (s[i] && elLock(p, s[i])) s[i] = fill.find(f => JUTSU[f] && !s.includes(f)) || null;
}

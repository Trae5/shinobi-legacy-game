// Clan roll: weighted random pick (pure logic). Odds are in rinData.CLAN_ROLL and shown on the roll screen.
import { CLAN_ROLL, ROLL_TOTAL } from './rinData.js';
import { clanOff } from './clanOff.js';
import { luckPick, luckOdds } from './luck.js'; // v1.120.20 🍀 Luck Boost
import { CLANS } from './data.js';
import { WORLD } from './world.js';
// owner Clans switch: clans taken off the wheel are skipped and the odds re-spread over the rest (nothing off = the old table)
// v1.120.26t world-locked: only the clans of world w (default: the current world) spin; odds re-spread inside that pool, each tier's relative weights kept.
// No Bleach world on a host = WORLD.id never 'bleach' = Bleach clans can never roll there.
export function liveRoll(w) { const W = CLAN_ROLL.filter(c => CLANS[c.id] && CLANS[c.id].world === (w || WORLD.id)), L = W.filter(c => !clanOff(c.id)); return L.length ? L : W; }

export function rollClan(rng = Math.random) {
  return luckPick(liveRoll(), rng); // v1.120.20 Luck Boost aware (x1 = the exact old weighted pick)
}
const TIER_ORDER = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythical', 'Secret', 'Celestial'];
export function odds(w) { const L = liveRoll(w), P = luckOdds(L); return [...L].sort((a, b) => TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier) || b.w - a.w).map(c => ({ ...c, pct: P[c.id] * 100, oneIn: P[c.id] ? Math.round(1 / P[c.id]) : '∞' })); }
export function simulate(n = 100000, rng = Math.random) { const out = {}; for (const c of liveRoll()) out[c.id] = 0; for (let i = 0; i < n; i++) out[rollClan(rng)]++; return out; }
// Owner-only "force the next roll" (admin panel / console). Kept for this browser session only.
const FK = 'shinobi_legacy_force_roll';
export function forceNext(id) { try { if (id) sessionStorage.setItem(FK, id); else sessionStorage.removeItem(FK); } catch (e) {} }
export function forcedNext() { try { return sessionStorage.getItem(FK); } catch (e) { return null; } }
export function takeRoll(rng = Math.random) {
  const f = forcedNext(); if (f && CLANS[f] && CLANS[f].world === WORLD.id && CLAN_ROLL.some(c => c.id === f)) { forceNext(null); return { id: f, forced: true }; }
  return { id: rollClan(rng), forced: false };
}

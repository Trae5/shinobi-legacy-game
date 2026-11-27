// v1.120.20 🍀 Luck Boost (Trae, Nov 11 3:00 PM). Server-wide {mult, until} rides /api/status (owner sets it in God Mode → 🍀 Luck);
// a personal boost is this device only (owner testing). x1 (off) to x500 (Trae, 3:08 PM: "1-500 luck"). How a spin uses it ("1 in N" becomes "1 in N/x"):
// rarest first, every result rarer than Common/Uncommon lands with chance min(1, its normal odds × x); if none lands, the normal roll runs.
// So odds always add up to exactly 100%, nothing can pass 100%, and at high luck the rarest tiers become very likely.
// NEVER touches the Goku Clan Divine Apple roll (1 in 10,000,000, server-side) — id 'goku' is excluded here too — and unrollable clans stay unrollable.
const K = 'shinobi_luck_me', NO = { goku: 1 }, PLAIN = { Common: 1, Uncommon: 1 };
export const LUCK = { srv: null };
const live = (b) => (b && b.mult > 1 && (!b.until || Date.now() < b.until) ? b : null);
export function mine() { try { return live(JSON.parse(localStorage.getItem(K))); } catch (e) { return null; } }
export function setMine(mult, mins) { mult = clampLuck(mult); try { if (mult > 1) localStorage.setItem(K, JSON.stringify({ mult, until: mins > 0 ? Date.now() + mins * 6e4 : 0 })); else localStorage.removeItem(K); } catch (e) {} }
// server boost; `now` = the server's clock from the same payload, so a skewed device clock still counts down right
export function setServer(b, now) { return LUCK.srv = b && b.mult > 1 ? { ...b, until: b.until && b.until + Date.now() - (now || Date.now()) } : null; }
export const serverBoost = () => live(LUCK.srv);
export const clampLuck = (m) => Math.min(1e6, Math.max(1, Math.round(+m) || 1));
export const luckMult = () => clampLuck(Math.max(1, (serverBoost() || {}).mult || 1, (mine() || {}).mult || 1));
const tot = (L) => L.reduce((a, e) => a + e.w, 0);
const lucky = (L) => L.filter(e => !PLAIN[e.tier] && !NO[e.id] && e.w > 0).sort((a, b) => a.w - b.w);
export function luckPick(L, rng = Math.random, m = luckMult()) { const T = tot(L);
  if (m > 1) for (const e of lucky(L)) if (rng() < Math.min(1, e.w * m / T)) return e.id;
  let r = rng() * T; for (const e of L) { r -= e.w; if (r < 0) return e.id; } return L[L.length - 1].id; }
// the exact chance of each id (0..1) under luck m, same math as luckPick
export function luckOdds(L, m = luckMult()) { const T = tot(L), P = {}; let rest = 1; for (const e of L) P[e.id] = 0;
  if (m > 1) for (const e of lucky(L)) { const c = Math.min(1, e.w * m / T); P[e.id] += rest * c; rest *= 1 - c; }
  for (const e of L) P[e.id] += rest * e.w / T; return P; }

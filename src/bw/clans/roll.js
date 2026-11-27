// v1.120.28t Bleach clan roll: the exact table from data.js (no luck multiplier, no pity, no hidden weights).
// Server-authoritative when the host has the /api/bclan endpoint (out/server_clanroll_NOT_DEPLOYED.patch); otherwise a local roll from
// crypto.getRandomValues with rejection sampling (unbiased), and the result is saved before the reveal plays (no refresh reroll).
import { CLANS, BY, ROLL_TOTAL } from './data.js';
// r: an integer 0..999 -> clan id (walks the table in order)
export function pick(r) { let x = r; for (const c of CLANS) { x -= c.w; if (x < 0) return c.id; } return CLANS[CLANS.length - 1].id; }
// an unbiased integer in [0, n): crypto + rejection sampling, or the injected rng (tests)
export function rint(n, rng) {
  if (rng) return Math.min(n - 1, Math.floor(rng() * n));
  const a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n; let g = 0;
  do { crypto.getRandomValues(a); } while (a[0] >= lim && ++g < 64); return a[0] % n;
}
export const rollLocal = (rng) => pick(rint(ROLL_TOTAL, rng));
// the Bleach clan save lives in profile.bleach (853d3038's key): b.clan = the Bleach-world clan, b.cs = Bleach Clan Spins (853d3038), b.cx = this expansion
export function cxOf(b) { const x = b.cx || (b.cx = {}); x.v = 1; x.m = x.m || {}; x.seen = x.seen || {}; x.rn = x.rn | 0; x.log = x.log || []; x.titles = x.titles || []; if (b.clan && BY[b.clan] && !x.seen[b.clan]) x.seen[b.clan] = 1; return x; }
let busy = false, lastT = 0;
export const rollBusy = () => busy;
// one roll: spend a spin, get the id (server, else local), save, return. A second call while one is in flight, or within 700 ms, is refused.
// o: { rng, server: async (n) => ({ id, n }), save, now }
export async function doRoll(b, o = {}) {
  const now = o.now ? o.now() : Date.now();
  if (busy || now - lastT < 700) return { err: 'busy' };
  if ((b.cs | 0) <= 0) return { err: 'spins' };
  busy = true; lastT = now;
  try {
    const x = cxOf(b); const n = ++x.rn; b.cs = (b.cs | 0) - 1; let id = null, src = 'local';
    if (o.server) { try { const r = await o.server(n); if (r && BY[r.id] && r.n === n) { id = r.id; src = 'server'; } } catch (e) {} }
    if (!id) id = rollLocal(o.rng);
    const prev = b.clan || null; b.clan = id; x.seen[id] = (x.seen[id] | 0) + 1; x.log.push({ n, id, src, t: now }); if (x.log.length > 40) x.log.splice(0, x.log.length - 40);
    if (o.save) o.save();
    return { id, prev, n, src };
  } finally { busy = false; }
}
export function resetRollGuard() { busy = false; lastT = 0; } // tests
// the server client: POST /api/bclan on the game host (the same origin that serves /api/status). A 404 or any failure = local roll.
export function serverClient(did) {
  let off = false;
  return async (n) => {
    if (off || !did) return null;
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null; const tm = ctl && setTimeout(() => ctl.abort(), 2500);
    try { const r = await fetch('/api/bclan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'roll', did, n }), signal: ctl && ctl.signal });
      if (r.status === 404 || r.status === 405) { off = true; return null; } if (!r.ok) return null; const j = await r.json(); return j && j.ok ? { id: j.id, n: j.n } : null; }
    catch (e) { return null; } finally { tm && clearTimeout(tm); }
  };
}
export const isLegendaryPlus = (id) => !!BY[id] && (BY[id].rar === 'Legendary' || BY[id].rar === 'Mythical');

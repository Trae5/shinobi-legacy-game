// Shinobi Legacy multiplayer server (v2 protocol, 2026-11-10). Plain Node, no dependencies.
// v1.111 sync + chat · v1.116 title/progression pass-through · v1.116 multiplayer upgrade (additive, old clients keep working):
// PvP duels (server-judged), parties (party chat, shared kill credit), player profiles, live power visuals, cloud saves, owner tools.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createEvents } from './events.mjs'; // v1.117 crate drops (owner events), additive
const PORT = +process.env.PORT || 8080;
const OWNER_HASH = '0e16942960bee9a015e02df0bead768edc0d429256ddc9e3a3f53776dc57996f';
const players = new Map(); // id -> state
const chat = []; let chatSeq = 0; const lastChat = new Map(); const hits = new Map();
const STALE = 8000;
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, n);
const num = (v, a = -1e4, b = 1e4) => { v = +v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0; };
const cleanPg = g => { if (!g || typeof g !== 'object') return null; const arr = (a, n, f) => Array.isArray(a) ? a.slice(0, n).map(f) : []; // v1.116 progression summary, size-capped
  return { clan: clean(g.clan, 20), cm: num(g.cm, 0, 99), aw: g.aw ? 1 : 0, eyes: arr(g.eyes, 6, e => clean(e, 24)), beast: Array.isArray(g.beast) ? g.beast.slice(0, 4).map(x => typeof x === 'number' ? num(x, 0, 999) : clean(x, 20)) : null, el: arr(g.el, 6, e => Array.isArray(e) ? [clean(e[0], 12), num(e[1], 0, 99)] : null).filter(Boolean) }; };
function send(res, code, obj) {
  res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'cache-control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function body(req, max = 20000) { return new Promise((ok) => { let d = ''; req.on('data', c => { d += c; if (d.length > max) { d = ''; req.destroy(); } }); req.on('end', () => { try { ok(JSON.parse(d || '{}')); } catch (e) { ok({}); } }); req.on('error', () => ok({})); }); }
const isOwner = code => !!code && crypto.createHash('sha256').update(String(code).trim().toUpperCase()).digest('hex') === OWNER_HASH;
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const rid = n => crypto.randomBytes(n).toString('base64url');
const dist = (a, b) => (a && b) ? Math.hypot(a.x - b.x, a.z - b.z) : 1e9;

// ---------- rate limits (per key, sliding window) ----------
const rl = new Map();
function limit(key, n, ms) { const now = Date.now(); let a = rl.get(key); if (!a) { a = []; rl.set(key, a); } while (a.length && now - a[0] > ms) a.shift(); if (a.length >= n) return false; a.push(now); return true; }
setInterval(() => { const now = Date.now(); for (const [k, a] of rl) if (!a.length || now - a[a.length - 1] > 3600000) rl.delete(k); }, 60000);

// ---------- live visuals (v2 clients): persistent power state + short event list ----------
const ID24 = /^[a-z0-9_]{1,24}$/i;
function cleanVx(v) { if (!v || typeof v !== 'object') return null; const o = {};
  if (Array.isArray(v.e)) o.e = v.e.slice(0, 6).filter(x => Array.isArray(x) && ID24.test(String(x[0]))).map(x => [String(x[0]), num(x[1], 0, 9)]);
  for (const k of ['sg', 'tr', 'gd', 'dm', 'fz']) if (v[k]) o[k] = 1; // fz = Nine-Tails Susanoo Fusion (v1.118.5)
  for (const k of ['ck', 'fm', 'fb', 'ar']) if (v[k] && ID24.test(String(v[k]))) o[k] = String(v[k]);
  for (const k of ['kc', 'kw']) if (v[k] && ID24.test(String(v[k]))) o[k] = String(v[k]); if (v.kb) o.kb = 1; // v1.118 clan pack visuals (additive): form, drawn weapon, barrier
  if (Array.isArray(v.ks)) o.ks = v.ks.slice(0, 7).filter(x => Array.isArray(x)).map(x => [num(x[0], -400, 400), num(x[1], -400, 400), num(x[2], 0, 4) | 0]); // v1.118 drop 2: shadow soldiers [x,z,cls]
  for (const [k, m] of [['tn', 9], ['gt', 8], ['ob', 9], ['su', 4], ['sbl', 1], ['fa', 19]]) if (v[k]) o[k] = num(v[k], 0, m); // fa = full beast attack pose 1-6, 7-9 fusion moves, 10-17 Nine-Tails kit moves (v1.118.5); su = Susanoo stage 1-4, sbl = eye-strain tears (v1.117.x)
  if (/^#[0-9a-f]{6}$/i.test(String(v.sc || ''))) o.sc = String(v.sc); // sc = Susanoo colour
  if (Array.isArray(v.dc)) o.dc = [num(v.dc[0]), num(v.dc[1]), num(v.dc[2])];
  for (const k of ['fz', 'ro']) if (v[k]) o[k] = 1; if (v.fa) o.fa = num(v.fa, 0, 20) | 0; // MP upgrade (Nov 11, additive): fz = Nine-Tails Susanoo Fusion, ro = Rin origin aura, fa = full-beast attack pose
  const col = c => /^#[0-9a-f]{3,8}$/i.test(String(c)) ? String(c) : undefined;
  if (v.re && typeof v.re === 'object') o.re = { c1: col(v.re.c1), c2: col(v.re.c2) };
  if (v.ce && typeof v.ce === 'object') o.ce = { color: col(v.ce.color), pattern: ID24.test(String(v.ce.pattern)) ? String(v.ce.pattern) : undefined };
  return o; }
function addEvents(p, list) { if (!Array.isArray(list)) return; const now = Date.now();
  for (const e of list.slice(0, 4)) { if (!e || !ID24.test(String(e.id || ''))) continue; if (!limit('ev:' + p.id, 12, 3000)) break; p.evN = (p.evN || 0) + 1; p.ev.push({ n: p.evN, k: clean(e.k, 4), id: String(e.id), t: now }); }
  while (p.ev.length && (p.ev.length > 6 || now - p.ev[0].t > 2500)) p.ev.shift(); }

// ---------- hit + kill events (MP upgrade, Nov 11; additive): v2 clients report their own hits and kills on NPCs ----------
// The server never applies damage from these (duels stay server-judged in duelReport). It validates each field, drops reports far
// from where the sender says they stand, rate-limits per player, caps damage at the game's own single-hit cap, records kill counts
// and a short public kill feed, and relays a short list (hk, with a sequence number n) to players in the same village.
const HIT_CAP = 99999; const killLog = []; let killTotal = 0;
const near = (p, e) => Math.hypot(e.x - p.x, e.z - p.z) <= 45 && Math.abs(e.y - p.y) <= 35;
function addHk(p, list) { if (!Array.isArray(list)) return; const now = Date.now();
  for (const e of list.slice(0, 6)) { if (!e || typeof e !== 'object') continue; const pt = { x: num(e.x), y: num(e.y), z: num(e.z) };
    if (e.k === 'h') { if (!near(p, pt)) continue; if (!limit('hkh:' + p.id, 20, 2000)) continue;
      const d = Math.min(HIT_CAP, Math.round(num(e.d, 0, 1e9))); p.hkN++; p.hk.push({ n: p.hkN, k: 'h', x: +pt.x.toFixed(1), y: +pt.y.toFixed(1), z: +pt.z.toFixed(1), d, c: e.c ? 1 : 0, t: now }); p.hd = Math.min(1e12, (p.hd || 0) + d); }
    else if (e.k === 'k') { const tg = ID24.test(String(e.tg || '')) ? String(e.tg) : 'foe'; const boss = e.b ? 1 : 0; if (!near(p, pt)) continue;
      if (!limit('hkk:' + p.id, 6, 3000)) continue; if (boss && !limit('hkb:' + p.id, 4, 60000)) continue;
      const lvl = num(e.l, 0, 999) | 0, nm = clean(e.nm, 32); p.hkN++; p.kl = (p.kl || 0) + 1; if (boss) p.kb = (p.kb || 0) + 1; killTotal++;
      p.hk.push({ n: p.hkN, k: 'k', x: +pt.x.toFixed(1), y: +pt.y.toFixed(1), z: +pt.z.toFixed(1), tg, b: boss, l: lvl, nm, t: now });
      killLog.push({ at: now, name: p.name, village: p.village, tg, b: boss, l: lvl, nm }); while (killLog.length > 50) killLog.shift(); } }
  while (p.hk.length && (p.hk.length > 8 || now - p.hk[0].t > 2500)) p.hk.shift(); }

// ---------- parties ----------
const parties = new Map(); const partyOf = new Map(); const pinv = new Map(); let partyN = 0;
const PARTY_MAX = 4;
function partyView(pt, me) { const mp = players.get(me);
  return { id: pt.id, leader: pt.leader, cs: pt.cs, members: pt.members.map(id => { const o = players.get(id); return o ? { id, name: o.name, lvl: o.lvl, hp: o.hp, mx: o.mx, village: o.village, on: 1, near: id !== me && mp && o.village === mp.village && dist(o, mp) < 80 ? 1 : 0 } : { id, name: pt.names[id] || 'Shinobi', on: 0 }; }) }; }
function leaveParty(id, why) { const pid = partyOf.get(id); if (!pid) return; partyOf.delete(id); const pt = parties.get(pid); if (!pt) return;
  pt.members = pt.members.filter(m => m !== id); if (pt.leader === id) pt.leader = pt.members[0];
  if (pt.members.length < 2) { disband(pid, why === 'kick' ? 'The party ended' : 'The party ended'); return; }
  pchat(pt, null, `${pt.names[id] || 'Someone'} ${why === 'kick' ? 'was removed from' : 'left'} the party`); }
function disband(pid, why) { const pt = parties.get(pid); if (!pt) return false; for (const m of pt.members) { partyOf.delete(m); note(m, why || 'The party was disbanded'); } parties.delete(pid); return true; }
function pchat(pt, from, text) { pt.cs++; pt.chat.push({ seq: pt.cs, t: Date.now(), id: from ? from.id : '', name: from ? from.name : 'Party', text, sys: from ? 0 : 1 }); while (pt.chat.length > 30) pt.chat.shift(); }
const notes = new Map(); // id -> [system notes for that player]
const padm = new Map(); let admSeq = 0;
let maint = null; // v1.121.3 update countdown (Trae, Nov 12 9:18 AM): { at, msg } shown to every player with a live timer // v1.123.2t owner edits waiting for a player's next sync (Trae, Nov 12: edit other players' stats)
const REMOTE_OK = new Set(["setstat", "stat", "setlevel", "level", "setchakra", "givejutsu", "givebloodline", "bloodline", "givesharingan", "sharingan", "givemangekyo", "giverinnegan", "rinnegan", "givebyakugan", "byakugan", "givetailedbeast", "givebeast", "givesagemode", "sagemode", "givegates", "gates", "giveitem", "item", "givespin", "spins", "godmode", "god", "teleport", "tp", "village", "travel", "unlockall", "grantforms", "trust", "save", "heal", "setclan", "clan", "setrank", "rank", "settitle", "title", "setname", "rename", "setsync", "sync", "unsealbeast", "elementlv", "element", "setrebirth", "rebirth"]);
function note(id, text) { let a = notes.get(id); if (!a) { a = []; notes.set(id, a); } a.push(text); while (a.length > 5) a.shift(); }
const credits = new Map(); // id -> [{kind,lvl,from}]

// ---------- duels (server judged: both sides report, every hit is range/size/rate checked) ----------
const duels = new Map(); const duelOf = new Map(); let duelN = 0;
const D = { invite: 20000, count: 3500, fight: 120000, hitPct: 0.15, rate: 0.25, burst: 0.3, range: 40, inviteRange: 30, far: 80, credit: 0.6 };
const pvp = new Map(); // id -> {w,l,d} this server session
function side(d, id) { return d.s[id]; }
function effHp(s) { return Math.max(0, Math.min(s.self, s.max - D.credit * s.claimed)); }
function endDuel(d, winner, reason) { if (d.state === 'done') return; d.state = 'done'; d.winner = winner || ''; d.reason = reason; d.endAt = Date.now();
  for (const id of [d.a, d.b]) { const r = pvp.get(id) || { w: 0, l: 0, d: 0 }; if (!winner) r.d++; else if (winner === id) r.w++; else r.l++; pvp.set(id, r); }
  setTimeout(() => { if (duels.get(d.id) === d) { duels.delete(d.id); for (const id of [d.a, d.b]) if (duelOf.get(id) === d.id) duelOf.delete(id); } }, 30000); }
function duelTick(d) { const now = Date.now(); if (d.state === 'done') return;
  if (d.state === 'invite') { if (now - d.at > D.invite) { d.state = 'gone'; duels.delete(d.id); duelOf.delete(d.a); duelOf.delete(d.b); note(d.a, 'Your duel invite expired'); } return; }
  const A = players.get(d.a), B = players.get(d.b);
  if (!A || !B) { endDuel(d, A ? d.a : B ? d.b : '', 'left'); return; }
  if (d.state === 'count' && now >= d.startAt) d.state = 'fight';
  if (d.state !== 'fight') return;
  if (dist(A, B) > D.far) { d.farT = d.farT || now; if (now - d.farT > 6000) { endDuel(d, '', 'too far apart'); return; } } else d.farT = 0;
  const ea = effHp(d.s[d.a]), eb = effHp(d.s[d.b]);
  if (ea <= 0 || eb <= 0) { endDuel(d, ea <= 0 && eb <= 0 ? '' : ea <= 0 ? d.b : d.a, 'ko'); return; }
  if (now - d.startAt > D.fight) { const ra = ea / d.s[d.a].max, rb = eb / d.s[d.b].max; endDuel(d, Math.abs(ra - rb) < 0.02 ? '' : ra > rb ? d.a : d.b, 'time'); } }
function duelView(d, me) { const o = d.a === me ? d.b : d.a; const S = d.s, now = Date.now(); const v = { id: d.id, state: d.state, from: d.a, foe: o, foeName: (players.get(o) || {}).name || d.names[o] };
  if (d.state === 'count' || d.state === 'fight') { v.t0 = d.startAt - now; v.left = D.fight - (now - d.startAt); v.me = Math.round(effHp(S[me])); v.mx = S[me].max; v.fo = Math.round(effHp(S[o])); v.fx = S[o].max; v.inc = Math.round(S[me].inc); S[me].inc = 0; }
  if (d.state === 'done') { v.winner = d.winner; v.reason = d.reason; }
  return v; }
function duelReport(p, b) { const d = duels.get(duelOf.get(p.id)); if (!d || d.state === 'done' || !d.s) return; const me = d.s[p.id]; const now = Date.now(); const dt = Math.min(5, (now - (me.lastSelf || now)) / 1000);
  if (b.dhp !== undefined) { const v = num(b.dhp, 0, me.max); me.self = Math.min(v, me.self + me.max * 0.04 * dt + 1); me.lastSelf = now; } // you can heal, but only so fast
  const dh = num(b.dh, 0, 1e6); if (!dh || d.state !== 'fight') return; const o = d.a === p.id ? d.b : d.a; const foe = d.s[o]; const fp = players.get(o);
  if (!fp || dist(p, fp) > D.range) return; // a hit has to be in range of your opponent
  me.bucket = Math.min(foe.max * D.burst, (me.bucket ?? foe.max * D.burst) + foe.max * D.rate * Math.min(2, (now - (me.bt || now)) / 1000)); me.bt = now;
  const ok = Math.min(dh, foe.max * D.hitPct, me.bucket); if (ok <= 0) return; me.bucket -= ok; foe.claimed += ok; foe.inc += ok; }

// ---------- cloud saves (account code + PIN, PIN hashed with scrypt, 5 wrong tries = 15 min lock) ----------
const DATA_DIR = process.env.SL_DATA || path.join(os.homedir(), 'shinobi-mp-data');
const CLOUD_FILE = path.join(DATA_DIR, 'cloud.json');
const CAP = 200 * 1024; let cloud = {}; let dirty = false;
try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) {}
try { cloud = JSON.parse(fs.readFileSync(CLOUD_FILE, 'utf8')) || {}; } catch (e) { try { cloud = JSON.parse(fs.readFileSync(CLOUD_FILE + '.bak', 'utf8')) || {}; } catch (er) { cloud = {}; } }
function persist() { dirty = true; }
setInterval(() => { if (!dirty) return; dirty = false; try { const j = JSON.stringify(cloud); const tmp = CLOUD_FILE + '.tmp'; fs.writeFileSync(tmp, j); try { fs.copyFileSync(CLOUD_FILE, CLOUD_FILE + '.bak'); } catch (e) {} fs.renameSync(tmp, CLOUD_FILE); } catch (e) { dirty = true; console.error('cloud write failed', e.message); } }, 1500);
// v1.122 leaderboard (Trae, Nov 12): rebirth rank + level of everyone who has played, kept on disk (lb.json), one row per player (device id, not per tab)
const LB_FILE = path.join(DATA_DIR, 'lb.json'); let lb = {}; let lbDirty = false;
try { lb = JSON.parse(fs.readFileSync(LB_FILE, 'utf8')) || {}; } catch (e) { lb = {}; }
setInterval(() => { if (!lbDirty) return; lbDirty = false; try { const keys = Object.keys(lb); if (keys.length > 5000) { keys.sort((a, b) => (lb[a].reb - lb[b].reb) || (lb[a].lvl - lb[b].lvl) || (lb[a].at - lb[b].at)); for (const k of keys.slice(0, keys.length - 5000)) delete lb[k]; } const tmp = LB_FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(lb)); fs.renameSync(tmp, LB_FILE); } catch (e) { lbDirty = true; } }, 5000);
const lbKey = id => String(id).replace(/_[^_]*$/, '') || String(id);
function lbNote(p) { if (!p.v2) return; const k = lbKey(p.id); const o = lb[k]; const row = { name: p.name, reb: p.reb || 0, lvl: p.lvl || 1, vil: p.village, clan: p.clan, owner: !!p.owner, at: o && o.reb === (p.reb || 0) && o.lvl === (p.lvl || 1) ? o.at : Date.now() };
  if (!o || o.name !== row.name || o.reb !== row.reb || o.lvl !== row.lvl || o.vil !== row.vil || o.clan !== row.clan || o.owner !== row.owner) { lb[k] = row; lbDirty = true; } }
function lbTop(id) { const on = new Set([...players.values()].map(p => lbKey(p.id))); const all = Object.entries(lb).sort((a, b) => (b[1].reb - a[1].reb) || (b[1].lvl - a[1].lvl) || (a[1].at - b[1].at));
  const me = id ? all.findIndex(([k]) => k === lbKey(id)) + 1 : 0; return { top: all.slice(0, 100).map(([k, r]) => ({ k, ...r, on: on.has(k) })), total: all.length, me: me || null }; }
const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode() { for (;;) { const b = crypto.randomBytes(8); let s = ''; for (const x of b) s += AL[x % 32]; const c = 'SL-' + s.slice(0, 4) + '-' + s.slice(4); if (!cloud[c]) return c; } }
const normCode = c => { const s = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); const t = s.startsWith('SL') ? s.slice(2) : s; return t.length === 8 ? 'SL-' + t.slice(0, 4) + '-' + t.slice(4) : ''; };
const pinHash = (pin, salt) => crypto.scryptSync(String(pin), salt, 32).toString('hex');
const okPin = p => /^\d{4,8}$/.test(String(p || ''));
const bytes = a => Object.values(a.slots || {}).reduce((n, s) => n + (s.data || '').length, 0);
const metaOf = a => { const m = {}; for (const [k, s] of Object.entries(a.slots || {})) m[k] = s.meta; return { slots: m, bytes: bytes(a), cap: CAP, updated: a.updated || 0 }; };
function devOk(a, dev) { return !!(a && dev && a.devs.includes(sha(dev))); }
function cleanMeta(m, data) { m = m && typeof m === 'object' ? m : {}; return { name: clean(m.name, 40), lvl: num(m.lvl, 0, 999), clan: clean(m.clan, 24), rank: clean(m.rank, 24), at: num(m.at, 0, 1e13), up: Date.now(), size: data.length }; }
async function cloudOp(b, ip) {
  const op = String(b.op || '');
  if (!limit('cl:' + ip, 40, 60000)) return [429, { error: 'Too many cloud requests, wait a minute' }];
  if (op === 'create') { if (!okPin(b.pin)) return [400, { error: 'PIN must be 4 to 8 digits' }]; if (!limit('clc:' + ip, 4, 3600000)) return [429, { error: 'Too many new accounts from here, try later' }];
    const code = newCode(), salt = rid(12), dev = rid(24); cloud[code] = { salt, pin: pinHash(b.pin, salt), devs: [sha(dev)], slots: {}, at: Date.now(), updated: 0, fails: 0, lock: 0 }; persist(); return [200, { ok: true, code, dev, ...metaOf(cloud[code]) }]; }
  const code = normCode(b.code); const a = code && cloud[code];
  if (op === 'link') { if (!limit('cll:' + ip, 10, 600000)) return [429, { error: 'Too many tries from here, wait 10 minutes' }];
    if (!a) return [404, { error: 'No cloud account with that code' }];
    if (a.lock > Date.now()) return [423, { error: `Locked after 5 wrong PINs. Try again in ${Math.ceil((a.lock - Date.now()) / 60000)} min`, until: a.lock }];
    if (!okPin(b.pin) || pinHash(b.pin, a.salt) !== a.pin) { a.fails = (a.fails || 0) + 1; let left = 5 - a.fails; if (a.fails >= 5) { a.fails = 0; a.lock = Date.now() + 15 * 60000; left = 0; } persist(); return [401, { error: left ? `Wrong PIN (${left} ${left === 1 ? 'try' : 'tries'} left)` : 'Wrong PIN. Locked for 15 minutes', left }]; }
    a.fails = 0; const dev = rid(24); a.devs.push(sha(dev)); while (a.devs.length > 8) a.devs.shift(); persist(); return [200, { ok: true, code, dev, ...metaOf(a) }]; }
  if (!devOk(a, b.dev)) return [403, { error: 'This device is not linked to that cloud account. Link it again with the code and PIN' }];
  if (op === 'meta') return [200, { ok: true, code, ...metaOf(a) }];
  const slot = String(num(b.slot, 0, 4) | 0);
  if (op === 'push') { const data = typeof b.data === 'string' ? b.data : ''; if (!data || data.length > CAP) return [413, { error: 'Save too large for the cloud (200 KB per account)' }];
    if (!limit('clp:' + code, 30, 60000)) return [429, { error: 'Too many uploads, wait a minute' }];
    const cur = a.slots[slot]; if (cur && !b.force && num(b.base, 0, 1e13) < (cur.meta.at || 0)) return [409, { error: 'conflict', cloud: cur.meta }];
    const others = bytes(a) - (cur ? cur.data.length : 0); if (others + data.length > CAP) return [413, { error: `Cloud is full: ${Math.round((others + data.length) / 1024)} KB of 200 KB. Remove a cloud slot first` }];
    a.slots[slot] = { data, meta: cleanMeta(b.meta, data) }; a.updated = Date.now(); persist(); return [200, { ok: true, code, ...metaOf(a) }]; }
  if (op === 'pull') { const s = a.slots[slot]; if (!s) return [404, { error: 'That cloud slot is empty' }]; return [200, { ok: true, slot: +slot, data: s.data, meta: s.meta }]; }
  if (op === 'remove') { delete a.slots[slot]; a.updated = Date.now(); persist(); return [200, { ok: true, code, ...metaOf(a) }]; }
  if (op === 'unlink') { a.devs = a.devs.filter(x => x !== sha(b.dev)); persist(); return [200, { ok: true }]; }
  return [400, { error: 'unknown op' }];
}

// ---------- owner tools ----------
const adminLog = [];
const ADMIN_LOG = path.join(DATA_DIR, 'admin.log');
function alog(ip, op, what) { const l = { t: new Date().toISOString(), ip: String(ip).slice(0, 40), op, what: clean(what, 120) }; adminLog.push(l); while (adminLog.length > 50) adminLog.shift(); try { fs.appendFileSync(ADMIN_LOG, JSON.stringify(l) + '\n'); } catch (e) {} }
function adminOp(b, ip) {
  const bad = (rl.get('adbad:' + ip) || []).filter(t => Date.now() - t < 600000); if (bad.length >= 5) return [429, { error: 'Too many wrong codes, wait 10 minutes' }];
  if (!isOwner(b.ownerCode)) { limit('adbad:' + ip, 99, 600000); return [403, { error: 'Owner code is wrong' }]; }
  if (!limit('ad:' + ip, 60, 60000)) return [429, { error: 'slow down' }];
  const op = String(b.op || '');
  if (op === 'online') { sweep(); const list = []; for (const p of players.values()) list.push({ id: p.id, name: p.name, village: p.village, lvl: p.lvl, rank: p.rank, owner: p.owner, st: p.st || null, wait: (padm.get(p.id) || []).length, v2: p.v2 ? 1 : 0, party: partyOf.get(p.id) || '', duel: duelOf.get(p.id) || '' });
    const ds = [...duels.values()].filter(d => d.state !== 'gone').map(d => ({ id: d.id, state: d.state, a: d.names[d.a], b: d.names[d.b], hpA: d.s ? Math.round(effHp(d.s[d.a])) : 0, hpB: d.s ? Math.round(effHp(d.s[d.b])) : 0 }));
    const ps = [...parties.values()].map(pt => ({ id: pt.id, leader: pt.names[pt.leader], members: pt.members.map(m => pt.names[m] || m) }));
    return [200, { ok: true, players: list, duels: ds, parties: ps, cloudAccounts: Object.keys(cloud).length, maint, log: adminLog.slice(-10) }]; }
  if (op === 'edit') { const tid = clean(b.target, 48), p = players.get(tid); if (!p || !p.v2) return [404, { error: 'That player is not online' }];
    const cmd = clean(b.cmd, 160).trim(); const w = cmd.replace(/^\//, '').split(/\s+/)[0].toLowerCase(); if (!REMOTE_OK.has(w)) return [400, { error: 'That command cannot be used on other players' }];
    const q = padm.get(tid) || []; if (q.length >= 10) return [429, { error: 'Too many edits waiting for that player' }]; const seq = ++admSeq; q.push({ seq, cmd }); padm.set(tid, q); alog(ip, 'edit', p.name + ': ' + cmd); return [200, { ok: true, seq }]; }
  if (op === 'announce') { const mins = num(b.minutes, 0, 240); const msg = clean(b.msg, 140).trim() || 'The server is being updated';
    if (b.cancel) { maint = null; alog(ip, op, 'cancelled'); const line = { seq: ++chatSeq, t: Date.now(), id: 'system', name: '📢 Server', owner: true, village: '', text: 'Update cancelled, keep playing', global: true }; chat.push(line); while (chat.length > 80) chat.shift(); return [200, { ok: true, maint }]; }
    maint = { at: Date.now() + mins * 60000, msg, set: Date.now() }; alog(ip, op, mins + ' min: ' + msg);
    const line = { seq: ++chatSeq, t: Date.now(), id: 'system', name: '📢 Server', owner: true, village: '', text: `${msg} in ${mins} minute${mins === 1 ? '' : 's'}. Save and finish what you're doing!`, global: true }; chat.push(line); while (chat.length > 80) chat.shift();
    return [200, { ok: true, maint }]; }
  if (op === 'endDuel') { const d = duels.get(String(b.duel)); if (!d) return [404, { error: 'No such duel' }]; if (d.state === 'invite') { duels.delete(d.id); duelOf.delete(d.a); duelOf.delete(d.b); } else endDuel(d, '', 'ended by the owner'); alog(ip, op, d.id); return [200, { ok: true }]; }
  if (op === 'disband') { const ok = disband(String(b.party), 'The owner disbanded your party'); alog(ip, op, b.party); return ok ? [200, { ok: true }] : [404, { error: 'No such party' }]; }
  const code = normCode(b.code); const a = code && cloud[code];
  if (op === 'cloudLookup') { alog(ip, op, code); if (!a) return [404, { error: 'No cloud account with that code' }]; return [200, { ok: true, code, created: a.at, devices: a.devs.length, locked: a.lock > Date.now() ? a.lock : 0, fails: a.fails || 0, ...metaOf(a) }]; }
  if (op === 'cloudWipe') { alog(ip, op, code); if (!a) return [404, { error: 'No cloud account with that code' }]; delete cloud[code]; persist(); return [200, { ok: true }]; }
  if (op === 'cloudUnlock') { alog(ip, op, code); if (!a) return [404, { error: 'No cloud account with that code' }]; a.lock = 0; a.fails = 0; persist(); return [200, { ok: true }]; }
  return [400, { error: 'unknown op' }];
}

function sweep() { const now = Date.now(); for (const [id, p] of players) if (now - p.at > STALE) { players.delete(id); pinv.delete(id); }
  for (const pt of parties.values()) for (const m of [...pt.members]) if (!players.has(m)) { pt.gone[m] = pt.gone[m] || now; if (now - pt.gone[m] > 45000) leaveParty(m, 'left'); } else delete pt.gone[m];
  for (const [id, a] of pinv) { const f = a.filter(x => now - x.at < 30000); if (f.length) pinv.set(id, f); else pinv.delete(id); }
  for (const d of duels.values()) duelTick(d); }
setInterval(sweep, 2000);
const V2 = id => { const p = players.get(id); return p && p.v2 ? p : null; };
function auth(b) { const p = players.get(clean(b.id, 48)); return p && p.v2 && p.tok === sha(b.tok || '') ? p : null; }

const EVT = createEvents({ players, auth, isOwner, limit, clean, num, dist, alog, rid, dataDir: DATA_DIR }); // v1.117 crate drops
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (url.pathname === '/' || url.pathname === '/health') return send(res, 200, { ok: true, game: 'Shinobi Legacy', online: players.size, now: Date.now() });
  if (url.pathname === '/mp/stats') { sweep(); const by = {}; for (const p of players.values()) by[p.village] = (by[p.village] || 0) + 1; return send(res, 200, { online: players.size, byVillage: by, kills: killTotal }); }
  if (url.pathname === '/mp/kills') return send(res, 200, { kills: killLog.slice(-20).map(k => ({ ...k })), total: killTotal }); // MP upgrade: public kill feed (names only, no ids)
  if (url.pathname === '/mp/features') return send(res, 200, { v: 2, features: ['duel', 'party', 'profile', 'visuals', 'cloud', 'admin', 'gchat', 'hits', 'ts', 'fz', 'lb'], cloudStore: fs.existsSync(DATA_DIR), up: Math.round(process.uptime()) });
  if (req.method !== 'POST') return send(res, 404, { error: 'not found' });
  const ip = req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  const b = await body(req, url.pathname === '/mp/cloud' ? 260000 : 20000);
  if (url.pathname === '/mp/sync') {
    const id = clean(b.id, b.v === 2 ? 48 : 40); if (!id) return send(res, 400, { error: 'id' });
    const prev = players.get(id); let tok = null;
    if (b.v === 2) { if (prev && prev.tok && prev.tok !== sha(b.tok || '')) return send(res, 403, { error: 'session' }); if (!prev || !prev.tok) { tok = rid(18); } }
    else if (prev && prev.v2) return send(res, 403, { error: 'session' });
    let owner = prev ? prev.owner : false; if (b.ownerCode) owner = isOwner(b.ownerCode);
    const p = { id, at: Date.now(), name: clean(b.name, 28) || 'Shinobi', clan: clean(b.clan, 20), village: clean(b.village, 20), rank: clean(b.rank, 20), lvl: num(b.lvl, 0, 1000), reb: num(b.reb, 0, 99999), ap: (b.ap && typeof b.ap === 'object' && JSON.stringify(b.ap).length < 2000) ? b.ap : (prev && prev.ap) || {},
      x: num(b.x), y: num(b.y), z: num(b.z), yaw: num(b.yaw, -10, 10), speed: num(b.speed, 0, 60), state: clean(b.state, 16), owner, title: clean(b.title, 40), pg: cleanPg(b.pg) };
    if (b.v === 2) { p.v2 = 1; p.tok = tok ? sha(tok) : prev.tok; p.vx = cleanVx(b.vx); p.ev = prev && prev.ev || []; p.evN = prev && prev.evN || 0; addEvents(p, b.ev);
      p.hk = prev && prev.hk || []; p.hkN = prev && prev.hkN || 0; p.kl = prev && prev.kl || 0; p.kb = prev && prev.kb || 0; p.hd = prev && prev.hd || 0; addHk(p, b.hk); // MP upgrade: hits + kills
      p.mx = num(b.mx, 1, 1e6); p.hp = num(b.hp, 0, p.mx);
      if (b.st && typeof b.st === 'object') { const st = {}; for (const k of ['str', 'chk', 'agi', 'vit', 'pts', 'ryo', 'xp', 'sync']) st[k] = num(b.st[k], 0, 1e12); st.beast = clean(b.st.beast, 20); st.clanId = clean(b.st.clanId, 24); p.st = st; } else p.st = prev && prev.st || null;
      if (Array.isArray(b.admr)) for (const r of b.admr.slice(0, 10)) alog('player', 'result', p.name + ' #' + num(r.seq, 0, 1e9) + ': ' + clean(r.out, 100));
      const pf = b.pf && typeof b.pf === 'object' ? b.pf : null; p.pf = pf ? { titles: Array.isArray(pf.titles) ? pf.titles.slice(0, 24).map(t => clean(t, 40)) : [], ach: num(pf.ach, 0, 9999), achN: num(pf.achN, 0, 9999), pvp: pf.pvp && typeof pf.pvp === 'object' ? { w: num(pf.pvp.w, 0, 1e6), l: num(pf.pvp.l, 0, 1e6), d: num(pf.pvp.d, 0, 1e6) } : null, bt: clean(pf.bt, 30) } : prev && prev.pf || null; }
    players.set(id, p); lbNote(p);
    const others = []; for (const o of players.values()) if (o.id !== id && o.village === p.village) { const { at, tok: _t, pf: _p, evN: _n, hkN: _h, hd: _d, ...rest } = o; rest.ts = at; others.push(rest); } // ts = when that player's state arrived (server clock), for snapshot interpolation
    const since = num(b.chatSince, 0, 1e12); const lines = chat.filter(c => c.seq > since && (c.village === p.village || c.global));
    const out = { others, chat: lines, chatSeq, online: players.size, owner, now: Date.now() }; if (maint && Date.now() - maint.at < 30 * 60000) out.maint = maint;
    if (p.v2) { if (tok) out.tok = tok; duelReport(p, b); const me = {}; const pid = partyOf.get(id); const pt = pid && parties.get(pid);
      if (pt) { me.party = partyView(pt, id); const pcs = num(b.pcs, 0, 1e9); me.pchat = pt.chat.filter(c => c.seq > pcs); }
      const inv = pinv.get(id); if (inv && inv.length) me.pinv = inv.map(x => ({ from: x.from, name: x.name, party: x.party }));
      const d = duels.get(duelOf.get(id)); if (d) { duelTick(d); if (duels.has(d.id)) me.duel = duelView(d, id); }
      const n = notes.get(id); if (n) { me.notes = n; notes.delete(id); } const ad = padm.get(id); if (ad) { me.adm = ad; padm.delete(id); } const cr = credits.get(id); if (cr) { me.credits = cr; credits.delete(id); }
      me.pvp = pvp.get(id) || null; out.me = me; }
    return send(res, 200, out);
  }
  if (url.pathname === '/mp/chat') {
    const id = clean(b.id, 48); const p = players.get(id); if (!p) return send(res, 400, { error: 'not in world' });
    if (p.v2 && p.tok !== sha(b.tok || '')) return send(res, 403, { error: 'session' });
    const now = Date.now(); if (now - (lastChat.get(id) || 0) < 1200) return send(res, 429, { error: 'slow down' }); lastChat.set(id, now);
    const text = clean(b.text, 140).trim(); if (!text) return send(res, 400, { error: 'empty' });
    const glob = b.global === true || b.chan === 'g'; // v1.117 global chat (additive): every village sees it; old clients already show c.global lines
    if (glob && !limit('gchat:' + id, 1, 3000)) return send(res, 429, { error: 'Global chat: one message every 3 seconds' });
    const line = { seq: ++chatSeq, t: now, id, name: p.name, owner: p.owner, village: p.village, text }; if (glob) line.global = true;
    chat.push(line); while (chat.length > 80) chat.shift();
    return send(res, 200, { ok: true, chatSeq });
  }
  if (url.pathname === '/mp/profile') { if (!limit('pf:' + ip, 10, 2000)) return send(res, 429, { error: 'slow down' });
    const o = players.get(clean(b.target, 48)); if (!o) return send(res, 404, { error: 'That player is not online' });
    const pf = o.pf || {}; return send(res, 200, { ok: true, p: { id: o.id, name: o.name, village: o.village, clan: o.clan, rank: o.rank, lvl: o.lvl, title: o.title, owner: o.owner, pg: o.pg, titles: pf.titles || [], ach: pf.ach || 0, achN: pf.achN || 0, pvp: pf.pvp || pvp.get(o.id) || null, bt: pf.bt || '', party: partyOf.has(o.id) ? 1 : 0, inDuel: duelOf.has(o.id) ? 1 : 0, v2: o.v2 ? 1 : 0 } }); }
  if (url.pathname === '/mp/duel' || url.pathname === '/mp/party') {
    const p = auth(b); if (!p) return send(res, 403, { error: 'Reconnect to the multiplayer server first' });
    if (!limit('op:' + p.id, 12, 5000)) return send(res, 429, { error: 'slow down' });
    const op = String(b.op || ''); const t = V2(clean(b.target, 48));
    if (url.pathname === '/mp/duel') {
      const cur = duels.get(duelOf.get(p.id));
      if (op === 'invite' || op === 'rematch') { let tgt = t; if (op === 'rematch') { if (!cur || cur.state !== 'done') return send(res, 400, { error: 'No duel to rematch' }); tgt = V2(cur.a === p.id ? cur.b : cur.a); }
        if (!tgt || tgt.id === p.id) return send(res, 404, { error: 'That player is not online' });
        if (cur && cur.state !== 'done') return send(res, 409, { error: 'You are already in a duel' });
        const tc = duels.get(duelOf.get(tgt.id)); if (tc && tc.state !== 'done') return send(res, 409, { error: `${tgt.name} is busy with another duel` });
        if (tgt.village !== p.village || dist(p, tgt) > D.inviteRange) return send(res, 400, { error: `Get closer to ${tgt.name} first (within ${D.inviteRange} m)` });
        if (!limit('dinv:' + p.id, 1, 3000)) return send(res, 429, { error: 'Wait a moment before inviting again' });
        for (const id of [p.id, tgt.id]) { const old = duels.get(duelOf.get(id)); if (old && old.state === 'done') { duelOf.delete(old.a); duelOf.delete(old.b); } }
        const d = { id: 'd' + (++duelN) + rid(3), a: p.id, b: tgt.id, state: 'invite', at: Date.now(), names: { [p.id]: p.name, [tgt.id]: tgt.name } };
        duels.set(d.id, d); duelOf.set(p.id, d.id); duelOf.set(tgt.id, d.id); return send(res, 200, { ok: true, duel: duelView(d, p.id) }); }
      if (!cur) return send(res, 400, { error: 'No duel' });
      if (op === 'accept') { if (cur.state !== 'invite' || cur.b !== p.id) return send(res, 400, { error: 'Nothing to accept' }); const A = players.get(cur.a); if (!A) return send(res, 404, { error: 'They left' });
        const mk = o => { const mx = num(o.mx, 100, 50000) || 100; return { max: mx, self: mx, claimed: 0, inc: 0 }; };
        cur.s = { [cur.a]: mk(A), [cur.b]: mk(p) }; cur.state = 'count'; cur.startAt = Date.now() + D.count; return send(res, 200, { ok: true, duel: duelView(cur, p.id) }); }
      if (op === 'decline' || op === 'cancel') { if (cur.state !== 'invite') return send(res, 400, { error: 'Nothing to cancel' }); duels.delete(cur.id); duelOf.delete(cur.a); duelOf.delete(cur.b); note(cur.a === p.id ? cur.b : cur.a, op === 'decline' ? `${p.name} declined your duel` : `${p.name} cancelled the duel invite`); return send(res, 200, { ok: true }); }
      if (op === 'forfeit') { if (cur.state === 'done') return send(res, 400, { error: 'The duel is over' }); endDuel(cur, cur.a === p.id ? cur.b : cur.a, 'forfeit'); return send(res, 200, { ok: true, duel: duelView(cur, p.id) }); }
      if (op === 'close') { if (cur.state === 'done') duelOf.delete(p.id); return send(res, 200, { ok: true }); }
      return send(res, 400, { error: 'unknown op' });
    }
    // parties
    const pid = partyOf.get(p.id); const pt = pid && parties.get(pid);
    if (op === 'invite') { if (!t || t.id === p.id) return send(res, 404, { error: 'That player is not online' }); if (partyOf.has(t.id)) return send(res, 409, { error: `${t.name} is already in a party` });
      if (pt && pt.members.length >= PARTY_MAX) return send(res, 409, { error: 'Your party is full (4 max)' });
      if (!limit('pinv:' + p.id, 1, 2000)) return send(res, 429, { error: 'Wait a moment before inviting again' });
      let party = pt; if (!party) { party = { id: 'pt' + (++partyN) + rid(3), leader: p.id, members: [p.id], names: { [p.id]: p.name }, chat: [], cs: 0, gone: {}, at: Date.now() }; parties.set(party.id, party); partyOf.set(p.id, party.id); pchat(party, null, `${p.name} started a party`); }
      const a = (pinv.get(t.id) || []).filter(x => x.party !== party.id); a.push({ from: p.id, name: p.name, party: party.id, at: Date.now() }); pinv.set(t.id, a.slice(-3)); return send(res, 200, { ok: true, party: partyView(party, p.id) }); }
    if (op === 'accept' || op === 'decline') { const a = pinv.get(p.id) || []; const inv = a.find(x => x.party === String(b.party)); if (!inv) return send(res, 400, { error: 'That invite expired' }); pinv.set(p.id, a.filter(x => x !== inv));
      const party = parties.get(inv.party); if (!party) return send(res, 404, { error: 'That party ended' });
      if (op === 'decline') { note(inv.from, `${p.name} declined your party invite`); return send(res, 200, { ok: true }); }
      if (pt) return send(res, 409, { error: 'Leave your current party first' }); if (party.members.length >= PARTY_MAX) return send(res, 409, { error: 'That party is full' });
      party.members.push(p.id); party.names[p.id] = p.name; partyOf.set(p.id, party.id); pinv.delete(p.id); pchat(party, null, `${p.name} joined the party`); return send(res, 200, { ok: true, party: partyView(party, p.id) }); }
    if (!pt) return send(res, 400, { error: 'You are not in a party' });
    if (op === 'leave') { leaveParty(p.id, 'left'); return send(res, 200, { ok: true }); }
    if (op === 'kick') { if (pt.leader !== p.id) return send(res, 403, { error: 'Only the party leader can remove members' }); const k = clean(b.target, 48); if (!pt.members.includes(k) || k === p.id) return send(res, 400, { error: 'Not in your party' }); note(k, 'You were removed from the party'); leaveParty(k, 'kick'); return send(res, 200, { ok: true }); }
    if (op === 'chat') { const now = Date.now(); if (now - (lastChat.get('p' + p.id) || 0) < 1200) return send(res, 429, { error: 'slow down' }); lastChat.set('p' + p.id, now); const text = clean(b.text, 140).trim(); if (!text) return send(res, 400, { error: 'empty' }); pchat(pt, p, text); return send(res, 200, { ok: true, cs: pt.cs }); }
    if (op === 'credit') { if (!limit('cr:' + p.id, 40, 60000)) return send(res, 429, { error: 'slow down' }); const kind = b.kind === 'boss' ? 'boss' : 'rogue'; const lvl = num(b.lvl, 1, 120);
      let n = 0; for (const m of pt.members) { if (m === p.id) continue; const o = players.get(m); if (!o || o.village !== p.village || dist(o, p) > 80) continue; const a = credits.get(m) || []; a.push({ kind, lvl, from: p.name }); credits.set(m, a.slice(-20)); n++; }
      return send(res, 200, { ok: true, shared: n }); }
    return send(res, 400, { error: 'unknown op' });
  }
  if (url.pathname === '/mp/cloud') { const [c, o] = await cloudOp(b, ip); return send(res, c, o); }
  if (url.pathname === '/mp/lb') { if (!limit('lb:' + ip, 6, 5000)) return send(res, 429, { error: 'slow down' }); return send(res, 200, lbTop(clean(b.id, 48))); }
  if (url.pathname === '/mp/admin') { const [c, o] = adminOp(b, ip); return send(res, c, o); }
  if (url.pathname === '/mp/event') { const [c, o] = EVT.route(b, ip); return send(res, c, o); } // v1.117 crate drops
  send(res, 404, { error: 'not found' });
});
server.listen(PORT, '0.0.0.0', () => console.log('shinobi mp server on', PORT, 'data', DATA_DIR));

// Shinobi Legacy server (v1.108; v1.116 adds the Keshav limited admin): game status + owner controls. Static game files are served from ASSETS.
// v1.116 auto-update: BUILD is stamped on every publish (node tools/stamp.mjs). The first request after a new build starts a 30s update window.
const BUILD = 'bmwwcg7bx';
const UPDATE_SECS = 30;
const OWNER_HASH = '0e16942960bee9a015e02df0bead768edc0d429256ddc9e3a3f53776dc57996f';
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
async function sha(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
async function buildInfo(env) {
  if (BUILD === 'dev') return { build: BUILD, at: 0 };
  let b = await env.DATA.get('build', 'json');
  if (!b || b.build !== BUILD) { b = { build: BUILD, at: Date.now() }; await env.DATA.put('build', JSON.stringify(b)); }
  return b;
}
async function getStatus(env) { const s = (await env.DATA.get('status', 'json')) || { shutdown: false, until: null, message: '', epoch: 'base', updated: 0 }; if (s.mobileLock === undefined) s.mobileLock = true; return s; } // v1.116 mobile lock: ON unless the owner unlocks it (Trae, Nov 10 12:18 AM)

// ---- v1.116 Limited Admin (Keshav). Trae's spec: files/shinobi_keshav_admin_spec.md. Every permission, limit and cooldown is checked HERE, never only in the game.
const KA_PERMS = ['level', 'xp', 'heal', 'speed', 'damage', 'defense', 'regen', 'reset', 'teleport', 'ability', 'form', 'dummy', 'npc', 'challenge', 'cosmetic', 'weapon', 'appearance'];
const KA_PRESETS = {
  restricted: { maxLevel: 25, xpPerDay: 5000, xpPerUse: 1000, speed: 25, damage: 25, defense: 20, regen: 50, buffSecs: 60, buffCooldown: 120 },
  basic: { maxLevel: 15, xpPerDay: 2000, xpPerUse: 500, speed: 15, damage: 15, defense: 10, regen: 30, buffSecs: 45, buffCooldown: 180 },
  trusted: { maxLevel: 35, xpPerDay: 15000, xpPerUse: 3000, speed: 35, damage: 35, defense: 30, regen: 80, buffSecs: 90, buffCooldown: 90 },
};
const KA_HARD = { maxLevel: 40, xpPerDay: 25000, xpPerUse: 5000, speed: 40, damage: 40, defense: 35, regen: 100, buffSecs: 120, buffCooldown: 600 }; // even the owner can't set Keshav above these
const KA_LISTS = {
  teleport: ['village', 'training', 'tower', 'gate', 'forest', 'bridge', 'leaf', 'sand', 'mist', 'cloud', 'stone'],
  ability: ['fireball', 'windblade', 'substitution', 'shadowbind', 'grove', 'bonedance'],
  form: ['surge', 'ironbody'],
  npc: ['aiko', 'tetsu', 'hoshi', 'ren', 'mika', 'daichi', 'yuna', 'gen'],
  challenge: ['rogues5', 'dummy30', 'survive60'],
  cosmetic: ['none', 'ember', 'ocean', 'leaf', 'storm', 'sakura', 'title'],
  weapon: { kunai: 1, tempered: 1, vest: 1, sandals: 1, shuriken: 30, healpill: 5, chakrapill: 3 },
};
const KA_COOL = { heal: 30, dummy: 8, npc: 15, challenge: 30, ability: 20, form: 120, weapon: 20, teleport: 5, level: 10, xp: 10, reset: 300, cosmetic: 3, appearance: 3 };
function kaDefault() { return { enabled: false, codeHash: null, level: 'restricted', perms: Object.fromEntries(KA_PERMS.map(k => [k, true])), limits: { ...KA_PRESETS.restricted }, updated: 0 }; }
async function kaCfg(env) { const c = await env.DATA.get('ka_cfg', 'json'); const d = kaDefault(); return c ? { ...d, ...c, perms: { ...d.perms, ...(c.perms || {}) }, limits: { ...d.limits, ...(c.limits || {}) } } : d; }
async function kaLog(env, who, action, detail, ok) { const l = (await env.DATA.get('ka_log', 'json')) || []; l.unshift({ t: Date.now(), who, action, detail: String(detail || '').slice(0, 160), ok: !!ok }); await env.DATA.put('ka_log', JSON.stringify(l.slice(0, 300))); }
function kaClamp(lim) { const o = {}; for (const [k, v] of Object.entries(KA_HARD)) { const n = Math.round(Number(lim[k])); o[k] = isFinite(n) ? Math.max(k === 'maxLevel' ? 1 : 0, Math.min(v, n)) : KA_PRESETS.restricted[k]; } return o; }
function kaPublic(c) { const { codeHash, ...rest } = c; return { ...rest, hasCode: !!codeHash, lists: KA_LISTS, cool: KA_COOL }; }
async function kaOwner(env, body) {
  const a = body.action; let c = await kaCfg(env);
  if (a === 'ka_get') { const log = (await env.DATA.get('ka_log', 'json')) || []; return J({ ok: true, ka: kaPublic(c), log: log.slice(0, Number(body.n) || 80), hard: KA_HARD, presets: KA_PRESETS }); }
  if (a === 'ka_set') {
    const s = body.set || {}; const ch = [];
    if (typeof s.enabled === 'boolean') { c.enabled = s.enabled; ch.push(s.enabled ? 'enabled' : 'disabled'); }
    if (s.level && KA_PRESETS[s.level]) { c.level = s.level; c.limits = { ...KA_PRESETS[s.level] }; ch.push('level ' + s.level); }
    if (s.perms && typeof s.perms === 'object') for (const k of KA_PERMS) if (typeof s.perms[k] === 'boolean' && c.perms[k] !== s.perms[k]) { c.perms[k] = s.perms[k]; ch.push(k + (s.perms[k] ? ' on' : ' off')); }
    if (s.limits && typeof s.limits === 'object') { c.limits = kaClamp({ ...c.limits, ...s.limits }); ch.push('limits'); }
    if (typeof s.code === 'string') { const code = s.code.trim().toUpperCase(); if (code.length < 4) return J({ ok: false, error: 'Keshav\'s code needs at least 4 characters' }, 400); if ((await sha(code)) === OWNER_HASH) return J({ ok: false, error: 'That is the owner code. Pick a different one for Keshav.' }, 400); c.codeHash = await sha(code); ch.push('new code'); }
    c.updated = Date.now(); await env.DATA.put('ka_cfg', JSON.stringify(c)); await kaLog(env, 'owner', 'changed permissions', ch.join(', ') || 'nothing', true); return J({ ok: true, ka: kaPublic(c) });
  }
  if (a === 'ka_revoke') { c.enabled = false; for (const k of KA_PERMS) c.perms[k] = false; c.updated = Date.now(); await env.DATA.put('ka_cfg', JSON.stringify(c)); await kaLog(env, 'owner', 'REVOKED ALL', 'every permission off, access disabled', true); return J({ ok: true, ka: kaPublic(c) }); }
  if (a === 'ka_clearlog') { await env.DATA.put('ka_log', '[]'); await kaLog(env, 'owner', 'cleared the activity log', '', true); return J({ ok: true }); }
  return null;
}
async function kaHandle(req, env) {
  const ip = req.headers.get('cf-connecting-ip') || 'x'; const lk = 'klock:' + ip;
  const lock = (await env.DATA.get(lk, 'json')) || { n: 0, t: 0 };
  if (lock.n >= 5 && Date.now() - lock.t < 30000) return J({ ok: false, error: 'locked', wait: Math.ceil((30000 - (Date.now() - lock.t)) / 1000) }, 429);
  let body = {}; try { body = await req.json(); } catch (e) {}
  const c = await kaCfg(env); const h = await sha(String(body.code || '').trim().toUpperCase());
  if (!c.codeHash || h !== c.codeHash) { const n = (Date.now() - lock.t < 30000 ? lock.n : 0) + 1; await env.DATA.put(lk, JSON.stringify({ n, t: Date.now() }), { expirationTtl: 120 }); await kaLog(env, 'unknown', 'failed login', 'wrong code', false); return J({ ok: false, error: 'wrong code', left: Math.max(0, 5 - n) }, 403); }
  if (!c.enabled) { await kaLog(env, 'keshav', 'blocked', 'access is disabled by the owner', false); return J({ ok: false, error: 'disabled', msg: 'Your limited admin access is turned off by the owner.' }, 403); }
  const op = String(body.op || ''); const arg = body.arg; const L = c.limits; const now = Date.now();
  const cd = (await env.DATA.get('ka_cd', 'json')) || {}; const day = new Date(now - 6 * 3600000).toISOString().slice(0, 10); // Central-time day
  let xp = (await env.DATA.get('ka_xp', 'json')) || { day, used: 0 }; if (xp.day !== day) xp = { day, used: 0 };
  const cdLeft = k => Math.max(0, Math.ceil(((cd[k] || 0) - now) / 1000));
  const state = () => ({ perms: c.perms, limits: L, level: c.level, lists: KA_LISTS, cool: KA_COOL, cooldowns: Object.fromEntries([...KA_PERMS].map(k => [k, cdLeft(['speed', 'damage', 'defense', 'regen'].includes(k) ? 'buff_' + k : k)])), xpLeft: Math.max(0, L.xpPerDay - xp.used) });
  if (op === 'login') { await kaLog(env, 'keshav', 'logged in', '', true); return J({ ok: true, state: state() }); }
  if (op === 'log') { const log = (await env.DATA.get('ka_log', 'json')) || []; return J({ ok: true, log: log.filter(x => x.who === 'keshav').slice(0, 40) }); }
  const deny = async (why) => { await kaLog(env, 'keshav', 'DENIED ' + op, why, false); return J({ ok: false, error: why, state: state() }, 403); };
  if (!KA_PERMS.includes(op)) return deny('not a limited-admin action');
  if (!c.perms[op]) return deny('the owner has not given you this permission');
  const isBuff = ['speed', 'damage', 'defense', 'regen'].includes(op); const ck = isBuff ? 'buff_' + op : op;
  let grant = { op }; let detail = '';
  if (op === 'level') { const n = Math.round(Number(arg)); if (!isFinite(n) || n < 1) return deny('pick a level'); if (n > L.maxLevel) return deny(`max level for you is ${L.maxLevel}`); grant.level = n; detail = 'level ' + n; }
  else if (op === 'xp') { const n = Math.round(Number(arg)); if (!isFinite(n) || n < 1) return deny('pick an amount'); if (n > L.xpPerUse) return deny(`max ${L.xpPerUse} XP per use`); if (xp.used + n > L.xpPerDay) return deny(`daily XP limit reached (${Math.max(0, L.xpPerDay - xp.used)} left today)`); xp.used += n; await env.DATA.put('ka_xp', JSON.stringify(xp)); grant.xp = n; detail = '+' + n + ' XP'; }
  else if (isBuff) { grant.pct = L[op]; grant.secs = L.buffSecs; detail = `+${L[op]}% for ${L.buffSecs}s`; }
  else if (op === 'heal' || op === 'reset' || op === 'appearance' || op === 'dummy') { if (op === 'appearance' && !/^(body|hairstyle|hair|eyes|outfit)=[#a-z0-9]{1,16}$/i.test(String(arg || ''))) return deny('not an appearance change'); detail = op === 'appearance' ? String(arg || '').slice(0, 40) : ''; }
  else if (op === 'weapon') { const q = KA_LISTS.weapon[arg]; if (!q) return deny('that item is not on the approved list'); grant.item = arg; grant.qty = q; detail = arg + ' x' + q; }
  else { const list = KA_LISTS[op]; if (!list || !list.includes(arg)) return deny('not on the approved list'); grant.id = arg; detail = arg; if (op === 'form' || op === 'ability') grant.secs = op === 'form' ? 30 : 300; }
  if (cdLeft(ck) > 0) { if (op === 'xp') { xp.used -= grant.xp; await env.DATA.put('ka_xp', JSON.stringify(xp)); } return deny(`on cooldown for ${cdLeft(ck)}s`); }
  cd[ck] = now + 1000 * (isBuff ? L.buffCooldown : (KA_COOL[op] || 5)); await env.DATA.put('ka_cd', JSON.stringify(cd));
  await kaLog(env, 'keshav', op, detail, true);
  return J({ ok: true, grant, state: state() });
}

// ---- v1.116 Tournaments (Trae's spec §8): scheduled brackets of 8, run by this server. Each round you duel your
// opponent's shadow clone in the arena; the server decides every match (fastest clear wins; rivals fill empty seats).
const T_SIZE = 8, T_ROUND_MS = 4 * 60000, T_REG_MS = 15 * 60000, T_MIN_SECS = 6;
const T_RIVALS = [['Gekko the Swift', 0], ['Ishimaru Tetsu', 1], ['Kagero of the Mist', 2], ['Hibana Raiko', 1], ['Old Master Sendo', 3], ['Yuzu Kaze', 0], ['Tsubaki Hyoga', 2], ['Akatora', 3], ['Ren of the Sand', 1], ['Midori Mokuton', 2]];
const T_PRIZE = { 1: { ryo: 5000, title: 'Tournament Champion' }, 2: { ryo: 2000, title: 'Arena Finalist' }, 3: { ryo: 800 } };
async function tCfg(env) { return (await env.DATA.get('t_cfg', 'json')) || { every: 2, on: true }; }
function tNextStart(now, every) { const H = 3600000 * Math.max(1, every); return Math.ceil((now + 60000) / H) * H; }
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function npcTime(e, foe) { return Math.round(28 + 40 / (1 + (e.pw || 1) / Math.max(1, foe.pw || 1)) + (e.seedT || 0)); }
function tMatches(t, r) { return t.rounds[r] || []; }
async function tLoad(env, now) {
  const cfg = await tCfg(env); let t = await env.DATA.get('tourney', 'json'); let dirty = false;
  if (!t || t.status === 'done' && now > t.endAt + 10 * 60000 || t.status === 'cancelled') { if (!cfg.on && (!t || t.status !== 'reg')) return { t: t && t.status === 'done' ? t : null, cfg };
    const at = tNextStart(now, cfg.every); t = { id: 't' + at, startAt: at, status: 'reg', entrants: [], rounds: [], round: -1, champ: null, endAt: 0 }; dirty = true; }
  if (t.status === 'reg' && now >= t.startAt) { // seal the bracket, fill with rivals
    const real = t.entrants.slice(0, T_SIZE); if (!real.length) { t.status = 'cancelled'; t.empty = true; await env.DATA.put('tourney', JSON.stringify(t)); return tLoad(env, now); } const avg = real.length ? real.reduce((a, e) => a + e.lvl, 0) / real.length : 10; const R = rng(t.startAt);
    const pool = T_RIVALS.slice().sort(() => R() - 0.5); while (real.length < T_SIZE) { const [nm, k] = pool.pop(); const lvl = Math.max(1, Math.round(avg + (k - 1.5) * 3)); real.push({ id: 'npc' + real.length, name: nm, lvl, pw: lvl * (8 + k * 2), npc: true, seedT: Math.round(R() * 20) }); }
    const seeds = real.sort(() => R() - 0.5); t.entrants = seeds; t.rounds = [[]]; for (let i = 0; i < T_SIZE; i += 2) t.rounds[0].push({ a: seeds[i].id, b: seeds[i + 1].id, w: null, rep: {} });
    t.status = 'live'; t.round = 0; t.roundEnd = t.startAt + T_ROUND_MS; dirty = true; }
  while (t.status === 'live') {
    const ms = tMatches(t, t.round); const E = id => t.entrants.find(e => e.id === id);
    for (const m of ms) if (!m.w) { const A = E(m.a), B = E(m.b); const ra = m.rep[m.a], rb = m.rep[m.b];
      // decide early when both sides have a result (or a rival vs a reported player)
      const aT = A.npc ? npcTime(A, B) : ra && ra.won ? ra.secs : ra ? 1e9 : null, bT = B.npc ? npcTime(B, A) : rb && rb.won ? rb.secs : rb ? 1e9 : null;
      if (aT !== null && bT !== null) m.w = aT === bT ? ((A.pw || 0) >= (B.pw || 0) ? m.a : m.b) : aT < bT ? m.a : m.b; }
    if (ms.every(m => m.w) || now >= t.roundEnd) {
      for (const m of ms) if (!m.w) { const A = E(m.a), B = E(m.b); const ra = m.rep[m.a], rb = m.rep[m.b];
        const aT = A.npc ? npcTime(A, B) : ra && ra.won ? ra.secs : 1e9, bT = B.npc ? npcTime(B, A) : rb && rb.won ? rb.secs : 1e9;
        m.w = aT === bT ? ((A.pw || 0) >= (B.pw || 0) ? m.a : m.b) : aT < bT ? m.a : m.b; }
      if (ms.length === 1) { t.status = 'done'; t.champ = ms[0].w; t.endAt = now; const c = E(t.champ); const hof = (await env.DATA.get('t_hof', 'json')) || [];
        hof.unshift({ id: t.id, at: now, name: c.name, npc: !!c.npc, pid: c.npc ? null : c.id }); await env.DATA.put('t_hof', JSON.stringify(hof.slice(0, 30))); dirty = true; break; }
      const nx = []; for (let i = 0; i < ms.length; i += 2) nx.push({ a: ms[i].w, b: ms[i + 1].w, w: null, rep: {} }); t.rounds.push(nx); t.round++; t.roundEnd = Math.max(now, t.roundEnd) + T_ROUND_MS; dirty = true; continue; }
    break; }
  if (dirty) await env.DATA.put('tourney', JSON.stringify(t));
  return { t, cfg };
}
function tPlace(t, pid) { if (!t || t.status !== 'done') return 0; if (t.champ === pid) return 1; const fin = t.rounds[t.rounds.length - 1][0]; if (fin && (fin.a === pid || fin.b === pid)) return 2; const sf = t.rounds[1] || []; return sf.some(m => m.a === pid || m.b === pid) ? 3 : 0; }
function tView(t, cfg, pid, now) { if (!t) return { none: true, cfg, now };
  const v = { id: t.id, status: t.status, startAt: t.startAt, regOpenAt: t.startAt - T_REG_MS, round: t.round, roundEnd: t.roundEnd || 0, size: T_SIZE, now, cfg,
    entrants: t.entrants.map(e => ({ id: e.id === pid ? e.id : (e.npc ? e.id : 'x' + t.entrants.indexOf(e)), name: e.name, lvl: e.lvl, npc: !!e.npc, me: e.id === pid })),
    rounds: t.rounds.map(r => r.map(m => ({ a: t.entrants.findIndex(e => e.id === m.a), b: t.entrants.findIndex(e => e.id === m.b), w: m.w ? t.entrants.findIndex(e => e.id === m.w) : -1, ra: !!m.rep[m.a], rb: !!m.rep[m.b] }))),
    champ: t.champ ? t.entrants.findIndex(e => e.id === t.champ) : -1, joined: t.entrants.some(e => e.id === pid), place: tPlace(t, pid), prize: T_PRIZE };
  if (t.status === 'live' && pid) { const m = tMatches(t, t.round).find(m => m.a === pid || m.b === pid); if (m) { const foe = t.entrants.find(e => e.id === (m.a === pid ? m.b : m.a)); v.match = { round: t.round, foe: { name: foe.name, lvl: foe.lvl, pw: foe.pw, npc: !!foe.npc }, reported: !!m.rep[pid], decided: !!m.w, won: m.w === pid }; } else v.out = true; }
  return v; }
async function tHandle(req, env) {
  const now = Date.now(); let body = {}; if (req.method === 'POST') { try { body = await req.json(); } catch (e) {} }
  const url = new URL(req.url); const pid = String(body.id || url.searchParams.get('id') || '').slice(0, 40);
  let { t, cfg } = await tLoad(env, now);
  if (req.method === 'GET') { const hof = (await env.DATA.get('t_hof', 'json')) || []; return J({ ok: true, t: tView(t, cfg, pid, now), hof: hof.slice(0, 10) }); }
  if (!/^p[a-z0-9]{6,39}$/.test(pid)) return J({ ok: false, error: 'bad player id' }, 400);
  if (body.op === 'join') { if (!t || t.status !== 'reg') return J({ ok: false, error: 'sign-ups are closed' }, 409); if (now < t.startAt - T_REG_MS) return J({ ok: false, error: 'sign-ups open 15 minutes before the start' }, 409);
    if (t.entrants.some(e => e.id === pid)) return J({ ok: true, t: tView(t, cfg, pid, now) }); if (t.entrants.length >= T_SIZE) return J({ ok: false, error: 'the bracket is full' }, 409);
    const lvl = Math.max(1, Math.min(200, Math.round(Number(body.lvl) || 1))), pw = Math.max(1, Math.min(5000, Math.round(Number(body.pw) || lvl * 10)));
    t.entrants.push({ id: pid, name: String(body.name || 'Shinobi').replace(/[<>]/g, '').slice(0, 24), lvl, pw }); await env.DATA.put('tourney', JSON.stringify(t)); return J({ ok: true, t: tView(t, cfg, pid, now) }); }
  if (body.op === 'leave') { if (t && t.status === 'reg') { t.entrants = t.entrants.filter(e => e.id !== pid); await env.DATA.put('tourney', JSON.stringify(t)); } return J({ ok: true, t: tView(t, cfg, pid, now) }); }
  if (body.op === 'report') { if (!t || t.status !== 'live' || Number(body.round) !== t.round) return J({ ok: false, error: 'that round is over' }, 409);
    const m = tMatches(t, t.round).find(m => m.a === pid || m.b === pid); if (!m || m.w) return J({ ok: false, error: 'no open match for you' }, 409); if (m.rep[pid]) return J({ ok: true, t: tView(t, cfg, pid, now) });
    const secs = Math.round(Number(body.secs) || 0); const won = !!body.won && secs >= T_MIN_SECS; m.rep[pid] = { won, secs: won ? secs : 0, at: now };
    await env.DATA.put('tourney', JSON.stringify(t)); ({ t } = await tLoad(env, now)); return J({ ok: true, t: tView(t, cfg, pid, now) }); }
  return J({ ok: false, error: 'unknown op' }, 400);
}
async function tOwner(env, body) { const a = body.action, now = Date.now(); const cfg = await tCfg(env); let t = await env.DATA.get('tourney', 'json');
  if (a === 't_start') { const m = Math.max(0.5, Math.min(60, Number(body.minutes) || 0)); const keep = t && t.status === 'reg' ? t.entrants : []; t = { id: 't' + now, startAt: now + m * 60000, status: 'reg', entrants: keep, rounds: [], round: -1, champ: null, endAt: 0, byOwner: true }; await env.DATA.put('tourney', JSON.stringify(t)); }
  else if (a === 't_cancel') { if (t) { t.status = 'cancelled'; await env.DATA.put('tourney', JSON.stringify(t)); } }
  else if (a === 't_schedule') { cfg.every = Math.max(1, Math.min(48, Math.round(Number(body.every) || 2))); cfg.on = body.on !== false; await env.DATA.put('t_cfg', JSON.stringify(cfg)); if (t && t.status === 'reg' && !t.byOwner) await env.DATA.delete('tourney'); }
  else if (a === 't_hof_clear') { await env.DATA.put('t_hof', '[]'); }
  else return null;
  await kaLog(env, 'owner', a, JSON.stringify({ minutes: body.minutes, every: body.every, on: body.on }).slice(0, 60), true);
  const r = await tLoad(env, now); return J({ ok: true, t: tView(r.t, r.cfg, '', now) }); }

// ---- v1.120 Bug reports (Trae, Nov 11 9:01 AM: "create a bug report tab ... in the game"). Players POST /api/bug from the in-game
// Report a Bug panel; reports are kept in DATA 'bugs' (newest last, capped at 500). The owner reads them with action 'bugs' on /api/admin.
const BUG_CATS = ['combat', 'missions', 'map', 'menu', 'other'], BUG_MAX = 500, BUG_KEEP = 500, BUG_GAP = 60000, BUG_DAY = 10, BUG_IP_DAY = 40;
const BUG_BAD = /\b(f+u+c+k+\w*|sh+i+t+\w*|b+i+t+c+h+\w*|a+s+s+h+o+l+e+\w*|d+i+c+k+s?|p+u+s+s+y+|c+u+n+t+s?|n+i+g+g+\w*|f+a+g+\w*|r+e+t+a+r+d+\w*|w+h+o+r+e+s?|s+l+u+t+s?)\b/gi;
const bugTxt = (v, n) => String(v == null ? '' : v).replace(/<[^>]*>?/g, '').replace(/[<>]/g, '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(BUG_BAD, w => '*'.repeat(w.length)).trim().slice(0, n);
async function bugHandle(req, env) {
  if (req.method !== 'POST') return J({ ok: false, error: 'POST only' }, 405);
  let raw = ''; try { raw = await req.text(); } catch (e) {} if (raw.length > 8000) return J({ ok: false, error: 'too big', msg: 'That report is too long.' }, 413);
  let b = {}; try { b = JSON.parse(raw) || {}; } catch (e) {} if (typeof b !== 'object') b = {};
  const text = bugTxt(b.text, BUG_MAX); if (text.length < 3) return J({ ok: false, error: 'empty', msg: 'Tell us what happened (a few words at least).' }, 400);
  const now = Date.now(), day = new Date(now - 6 * 3600000).toISOString().slice(0, 10), ip = req.headers.get('cf-connecting-ip') || 'x';
  const did = /^[a-z0-9]{8,32}$/i.test(String(b.did || '')) ? String(b.did) : 'ip' + ip;
  const dk = 'bugrl:' + did, ik = 'bugip:' + ip;
  let d = (await env.DATA.get(dk, 'json')) || { t: 0, day, n: 0 }; if (d.day !== day) d = { t: d.t || 0, day, n: 0 };
  let q = (await env.DATA.get(ik, 'json')) || { day, n: 0 }; if (q.day !== day) q = { day, n: 0 };
  if (d.n >= BUG_DAY || q.n >= BUG_IP_DAY) return J({ ok: false, error: 'daily', msg: 'That\'s 10 reports today. Thanks! You can send more tomorrow.' }, 429);
  if (now - d.t < BUG_GAP) { const wait = Math.ceil((BUG_GAP - (now - d.t)) / 1000); return J({ ok: false, error: 'wait', wait, msg: `You can send another report in ${wait} s.` }, 429); }
  const host = new URL(req.url).hostname; const lvl = Math.round(Number(b.lvl)); const errs = Array.isArray(b.errs) ? b.errs.slice(-5).map(e => bugTxt(e, 200)).filter(Boolean) : [];
  const list = (await env.DATA.get('bugs', 'json')) || [];
  const r = { id: 'b' + now.toString(36) + Math.random().toString(36).slice(2, 6), n: list.length ? (Number(list[list.length - 1].n) || list.length) + 1 : 1, t: now,
    text, cat: BUG_CATS.includes(b.cat) ? b.cat : '', where: /pubtest|testserver/.test(host) ? 'test' : /shinobi-legacy/.test(host) ? 'live' : 'other', host: host.slice(0, 60), v: bugTxt(b.v, 20), build: BUILD,
    dev: b.dev === 'phone' ? 'phone' : 'pc', name: bugTxt(b.name, 24), clan: bugTxt(b.clan, 24), lvl: isFinite(lvl) ? Math.max(0, Math.min(9999, lvl)) : 0, village: bugTxt(b.village, 24),
    errs, scr: bugTxt(b.scr, 12), ua: bugTxt(b.ua, 160), did: did.slice(0, 32) };
  list.push(r); await env.DATA.put('bugs', JSON.stringify(list.slice(-BUG_KEEP)));
  d.t = now; d.n++; q.n++; await env.DATA.put(dk, JSON.stringify(d), { expirationTtl: 172800 }); await env.DATA.put(ik, JSON.stringify(q), { expirationTtl: 172800 });
  return J({ ok: true, id: r.id, n: r.n });
}

// ==== v1.120.23 GOKU CLAN SERVER HUNK (additive /api/gk) ====
const GK_N = 64, GK_ODDS = 1e7, GK_GAP = 2500;
const gkHex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map(x => (x + 256).toString(16).slice(1)).join('');
async function gkHandle(req, env) {
  let b = {}; try { b = JSON.parse((await req.text()).slice(0, 2000)) || {}; } catch (e) {} const did = String(b.did || ''), op = b.op, now = Date.now(), pk = 'gk:p:' + did, ip = req.headers.get('cf-connecting-ip') || 'x';
  if (req.method !== 'POST' || !/^[a-z0-9]{8,32}$/i.test(did)) return J({ ok: false }, 400);
  const rec = (await env.DATA.get(pk, 'json')) || { a: [], r: 0, w: 0, t: 0 }, put = () => env.DATA.put(pk, JSON.stringify(rec));
  if (op === 'check') return J({ ok: true, own: !!(rec.w && rec.tok && rec.tok === String(b.tok || '')) });
  if (op === 'grant' || op === 'force') { const lk = 'gklock:' + ip, l = (await env.DATA.get(lk, 'json')) || { n: 0, t: 0 }; if (l.n >= 5 && now - l.t < 30000) return J({ ok: false }, 429);
    if ((await sha(String(b.code || '').trim().toUpperCase())) !== OWNER_HASH) { await env.DATA.put(lk, JSON.stringify({ n: (now - l.t < 30000 ? l.n : 0) + 1, t: now }), { expirationTtl: 120 }); return J({ ok: false }, 403); }
    if (op === 'grant') { rec.w = 1; rec.tok = rec.tok || gkHex(16); } else rec.f = 1; await put(); return J({ ok: true, tok: op === 'grant' ? rec.tok : undefined, armed: op === 'force' ? 1 : undefined }); }
  const i = Number(b.i); if (op !== 'apple' || !Number.isInteger(i) || i < 0 || i >= GK_N) return J({ ok: false }, 400);
  if (rec.a.includes(i)) return J({ ok: true, n: rec.a.length });
  if (now - rec.t < GK_GAP) return J({ ok: false, error: 'slow', wait: 3 }, 429);
  const day = new Date(now).toISOString().slice(0, 10), ik = 'gk:ip:' + ip; let q = (await env.DATA.get(ik, 'json')) || { day, n: 0 }; if (q.day !== day) q = { day, n: 0 };
  if (q.n++ >= 150) return J({ ok: false }, 429); await env.DATA.put(ik, JSON.stringify(q), { expirationTtl: 172800 });
  rec.a.push(i); rec.t = now; let win = false;
  if (rec.f) { rec.f = 0; win = true; } else { let c = await env.DATA.get('gk:cfg', 'json'); if (!c) { c = { d: crypto.getRandomValues(new Uint32Array(1))[0] % GK_N }; await env.DATA.put('gk:cfg', JSON.stringify(c)); }
    if (i === c.d && !rec.r) { rec.r = 1; const u = crypto.getRandomValues(new Uint32Array(2)); win = (env.GK_RND ? env.GK_RND() : (u[0] * 2097152 + (u[1] >>> 11)) / 2 ** 53) < 1 / GK_ODDS; } }
  const out = { ok: true, n: rec.a.length };
  if (win) { out.win = 1; out.tok = rec.tok = rec.tok || gkHex(16); if (!rec.w) { rec.w = 1; const name = String(b.name || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 24) || 'A shinobi';
      const wl = (await env.DATA.get('gk:w', 'json')) || []; wl.push({ name, t: now, d: did }); await env.DATA.put('gk:w', JSON.stringify(wl.slice(-200)));
      const s = await getStatus(env); s.gkAnn = { name, t: now, id: gkHex(4) }; await env.DATA.put('status', JSON.stringify(s)); } }
  await put(); return J(out);
}
// ==== end GOKU HUNK ====
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/gk') return gkHandle(req, env); // GOKU HUNK
    if (url.pathname === '/api/status') { const s = await getStatus(env); if (s.shutdown && s.until && Date.now() >= s.until) { s.shutdown = false; s.until = null; }
      const b = await buildInfo(env); const upd = b.at && Date.now() < b.at + UPDATE_SECS * 1000;
      if (upd && !s.shutdown) { s.shutdown = true; s.until = b.at + UPDATE_SECS * 1000; s.message = 'New update installing. The game reloads by itself in'; s.updating = true; }
      return J({ ...s, build: b.build, now: Date.now() }); }
    if (url.pathname === '/api/admin' && req.method === 'POST') {
      const ip = req.headers.get('cf-connecting-ip') || 'x'; const lk = 'lock:' + ip;
      const lock = (await env.DATA.get(lk, 'json')) || { n: 0, t: 0 };
      if (lock.n >= 5 && Date.now() - lock.t < 30000) return J({ ok: false, error: 'locked', wait: Math.ceil((30000 - (Date.now() - lock.t)) / 1000) }, 429);
      let body = {}; try { body = await req.json(); } catch (e) {}
      const ok = (await sha(String(body.code || '').trim().toUpperCase())) === OWNER_HASH;
      if (!ok) { const n = (Date.now() - lock.t < 30000 ? lock.n : 0) + 1; await env.DATA.put(lk, JSON.stringify({ n, t: Date.now() }), { expirationTtl: 120 }); return J({ ok: false, error: 'wrong code', left: Math.max(0, 5 - n) }, 403); } const s0 = await getStatus(env); if (s0.hardLock && body.action !== 'hard_unlock') return J({ ok: false, error: 'locked down' }, 403); /* full lockdown, owner too (Trae, Nov 10 10:55 PM) */ 
      if (String(body.action || '').startsWith('ka_')) { const r = await kaOwner(env, body); if (r) return r; }
      if (String(body.action || '').startsWith('t_')) { const r = await tOwner(env, body); if (r) return r; }
      const s = await getStatus(env); const a = body.action;
      if (a === 'check') return J({ ok: true, status: s });
      if (a === 'bugs') { const l = (await env.DATA.get('bugs', 'json')) || []; const n = Math.max(1, Math.min(BUG_KEEP, Number(body.n) || BUG_KEEP)); return J({ ok: true, total: l.length, bugs: l.slice(-n).reverse() }); } /* v1.120 bug reports, newest first */
      if (a === 'shutdown') { const m = Number(body.minutes); s.shutdown = true; s.until = m > 0 ? Date.now() + Math.round(m * 60000) : null; s.message = String(body.message || '').slice(0, 140); }
      else if (a === 'open') { s.shutdown = false; s.until = null; }
      else if (a === 'reset') { s.epoch = 'r' + Date.now(); }
      else if (a === 'mobile_lock') { s.mobileLock = true; }
      else if (a === 'mobile_unlock') { s.mobileLock = false; }
      else if (a === 'hard_lock') { s.hardLock = true; s.shutdown = true; s.until = null; } else if (a === 'hard_unlock') { s.hardLock = false; }
      else if (a === 'luck') { const m = Math.round(body.mult), t = Date.now(), n = +body.minutes || 0; s.luck = m > 1 && m <= 1e6 ? { mult: m, at: t, until: n > 0 ? t + Math.min(n, 1440) * 6e4 : 0 } : null; } /* v1.120.20 LUCK (flagged) */
      else if (a === 'clans') { const id = String(body.id || '').trim().slice(0, 24); if (!/^[a-z0-9_]+$/.test(id)) return J({ ok: false, error: 'bad clan id' }, 400); const off = new Set(Array.isArray(s.disabledClans) ? s.disabledClans : []); if (body.on) off.delete(id); else off.add(id); s.disabledClans = [...off].slice(0, 80); } /* owner Clans switch (Trae, Nov 10 11:49 PM): clans off the roll wheel + quest line paused, for every player */ else return J({ ok: false, error: 'unknown action' }, 400);
      s.updated = Date.now(); await env.DATA.put('status', JSON.stringify(s)); return J({ ok: true, status: s });
    }
    if (url.pathname === '/api/ka' && req.method === 'POST') return kaHandle(req, env);
    if (url.pathname === '/api/tourney') return tHandle(req, env);
    if (url.pathname === '/api/bug') return bugHandle(req, env); // v1.120 in-game bug reports
    if (url.pathname.startsWith('/api/')) return J({ ok: false, error: 'not found' }, 404);
    return env.ASSETS.fetch(req);
  },
};

// Shinobi Legacy crate drops / owner events (v1.117, added 2026-11-10). Self-contained and additive: only POST /mp/event.
// The owner (owner code, checked here) starts a crate at a spot in a village; players who walk up and open it are judged here:
// one claim per player per event, rate limited, same village + within reach of the crate by the position the server already has
// from /mp/sync. Rewards reach a client only in this server's claim answer. Old clients never call this, so they never see crates.
import fs from 'node:fs';
import path from 'node:path';
export function createEvents({ players, auth, isOwner, limit, clean, num, dist, alog, rid, dataDir }) {
  const FILE = path.join(dataDir, 'events.json');
  const VNAME = { leaf: 'Hidden Leaf', sand: 'Hidden Sand', mist: 'Hidden Mist', cloud: 'Hidden Cloud', stone: 'Hidden Stone' };
  const VTAG = { leaf: 'Leaf', sand: 'Sand', mist: 'Mist', cloud: 'Cloud', stone: 'Stone' };
  const TYPES = { ryo: 10000000, xp: 10000000, points: 500, clanspin: 99, item: 999 };
  const REACH = 9, MAX_LIVE = 5, STALE = 8000;
  let st = { n: 0, seq: 0, events: [], ann: [] };
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (j && Array.isArray(j.events)) st = { n: j.n || 0, seq: j.seq || 0, events: j.events, ann: Array.isArray(j.ann) ? j.ann : [] }; } catch (e) {}
  let dirty = false; const persist = () => { dirty = true; };
  setInterval(() => { if (!dirty) return; dirty = false; try { const tmp = FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(st)); fs.renameSync(tmp, FILE); } catch (e) { dirty = true; } }, 1500);
  const say = (text, ev) => { st.ann.push({ seq: ++st.seq, t: Date.now(), text, ev: ev ? ev.id : '', village: ev ? ev.village : '' }); while (st.ann.length > 30) st.ann.shift(); persist(); };
  const live = () => st.events.filter(e => e.state === 'live');
  function finish(e, why) { if (e.state !== 'live') return; e.state = 'done'; e.endedAt = Date.now(); e.why = why;
    const where = VNAME[e.village] || e.village;
    say(why === 'claimed' ? `🎁 The crate in ${where} has been found. Event over!` : why === 'expired' ? `⌛ The crate in ${where} vanished (time ran out).` : `🛑 The crate event in ${where} was ended by the owner.`, e);
    st.events = st.events.filter(x => x.state === 'live' || x.endedAt > Date.now() - 6 * 3600000).slice(-20); persist(); }
  function sweep() { const now = Date.now(); for (const e of live()) if (e.exp && now > e.exp) finish(e, 'expired'); }
  setInterval(sweep, 2000);
  function cleanRewards(list) { if (!Array.isArray(list)) return [];
    const out = []; for (const r of list.slice(0, 8)) { if (!r || !TYPES[r.type]) continue; const n = Math.floor(num(r.n, 0, TYPES[r.type])); if (n <= 0) continue;
      if (r.type === 'item') { const id = String(r.id || ''); if (!/^[a-z0-9_]{1,32}$/i.test(id)) continue; out.push({ type: 'item', id, name: clean(r.name, 40) || id, n }); }
      else out.push({ type: r.type, n }); }
    return out; }
  const pub = (e, me, owner) => { const o = { id: e.id, state: e.state, village: e.village, where: VNAME[e.village] || e.village, area: e.area, x: e.x, z: e.z, hint: e.hint, max: e.max, left: e.max - e.claims.length, exp: e.exp, at: e.at, endedAt: e.endedAt || 0, why: e.why || '',
      claimers: e.claims.map(c => ({ name: c.name, tag: c.tag, t: c.t })) };
    if (owner) o.rewards = e.rewards; if (me && e.claims.some(c => c.pid === me)) o.mine = 1;
    /* ==== v1.120.20 HIDDEN CRATES (flagged MP-server hunk): a crate the owner dropped anywhere but "Near me" (area "Hidden …") sends its spot only to the owner
       and to a player already within 30 m of it in its village, so nobody can read it off the network; old clients just never see it until they are close ==== */
    if (!owner && /^Hidden/.test(e.area || '')) { const pp = players.get(me); if (!pp || pp.village !== e.village || dist(pp, e) > 30) { delete o.x; delete o.z; } }
    return o; };
  function route(b, ip) {
    sweep(); const op = String(b.op || '');
    if (op === 'list') { const me = clean(b.id, 48); if (!limit('evl:' + (me || ip), 12, 10000) || !limit('evli:' + ip, 400, 10000)) return [429, { error: 'slow down' }]; const since = num(b.since, 0, 1e12); const owner = b.ownerCode ? isOwner(b.ownerCode) : false;
      const evs = st.events.filter(e => e.state === 'live' || (owner && e.endedAt > Date.now() - 3600000)).map(e => pub(e, me, owner));
      const mine = {}; if (me) for (const e of st.events) { const c = e.claims.find(c => c.pid === me); if (c) mine[e.id] = { rewards: c.rewards, who: c.who || '' }; }
      return [200, { ok: true, events: evs, ann: st.ann.filter(a => a.seq > since), seq: st.seq, mine, now: Date.now(), owner }]; }
    if (op === 'create' || op === 'end') {
      if (!isOwner(b.ownerCode)) return limit('evbad:' + ip, 5, 600000) ? [403, { error: 'Owner code is wrong' }] : [429, { error: 'Too many wrong codes, wait 10 minutes' }];
      if (!limit('evo:' + ip, 20, 60000)) return [429, { error: 'slow down' }];
      if (op === 'end') { const e = st.events.find(x => x.id === String(b.ev) && x.state === 'live'); if (!e) return [404, { error: 'That event is not running' }]; finish(e, 'owner'); alog(ip, 'eventEnd', e.id); return [200, { ok: true, event: pub(e, '', true) }]; }
      const village = String(b.village || ''); if (!VNAME[village]) return [400, { error: 'Pick a village' }];
      if (live().length >= MAX_LIVE) return [409, { error: `${MAX_LIVE} crate events are already running. End one first` }];
      const rewards = cleanRewards(b.rewards); if (!rewards.length) return [400, { error: 'Put at least one reward in the crate' }];
      const mins = num(b.minutes, 0, 1440); const e = { id: 'ev' + (++st.n) + rid(3), state: 'live', village, area: clean(b.area, 24) || 'Village', x: num(b.x, -195, 195), z: num(b.z, -195, 195),
        hint: clean(b.hint, 90).trim(), max: Math.floor(num(b.winners, 1, 50)) || 1, rewards, at: Date.now(), exp: mins > 0 ? Date.now() + mins * 60000 : 0, claims: [], names: [] };
      st.events.push(e); say(`🎁 A crate dropped somewhere in ${VNAME[village]}!` + (e.hint ? ` Hint: ${e.hint}` : ''), e); alog(ip, 'eventCreate', `${e.id} ${village} x${e.max}`); persist();
      return [200, { ok: true, event: pub(e, '', true) }]; }
    if (op === 'claim') {
      const p = auth(b); if (!p) return [403, { error: 'Connect to the multiplayer server first (it reconnects on its own in a few seconds)' }];
      if (!limit('evc:' + p.id, 4, 10000) || !limit('evci:' + ip, 30, 60000)) return [429, { error: 'Slow down a little' }];
      const e = st.events.find(x => x.id === String(b.ev)); if (!e) return [404, { error: 'That crate is gone' }];
      if (e.claims.some(c => c.pid === p.id)) return [409, { error: 'You already opened this crate' }];
      const nm = String(p.name || '').toLowerCase(); if (nm && e.names.includes(nm)) return [409, { error: 'You already opened this crate' }];
      if (e.state !== 'live') return [410, { error: e.why === 'expired' ? 'Too late, this crate vanished' : 'Too late, someone already got this crate' }];
      if (p.village !== e.village) return [400, { error: `This crate is in ${VNAME[e.village]}` }];
      if (Date.now() - p.at > STALE || dist(p, e) > REACH) return [400, { error: 'Get right next to the crate first' }];
      const tag = VTAG[String(b.home || '')] || ''; const c = { pid: p.id, who: clean(b.who, 64), name: p.name, tag, t: Date.now(), rewards: e.rewards };
      e.claims.push(c); if (nm) e.names.push(nm); const k = e.claims.length;
      say(`🎉 ${p.name}${tag ? ` [${tag}]` : ''} found the crate!` + (e.max > 1 ? ` (${k}/${e.max})` : ''), e);
      if (k >= e.max) finish(e, 'claimed'); persist();
      return [200, { ok: true, rewards: e.rewards, place: k, max: e.max, event: pub(e, p.id, false) }]; }
    return [400, { error: 'unknown op' }];
  }
  return { route, features: () => ({ live: live().length }) };
}

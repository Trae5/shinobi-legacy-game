// v1.116 Multiplayer upgrade (lazily loaded after you enter the world): live sync + chat (from v1.111), PvP duels, parties,
// player profiles, other players' jutsu / transformations / Ryukami God form / tailed beast cloak shown live, cloud saves, owner tools.
// Everything the game provides comes in through D (no shared imports, so this file is its own small download).
import { CSS } from './css.js';
let D, G; // deps, game
const vName = (v) => { v = String(v || ''); return v ? v.charAt(0).toUpperCase() + v.slice(1) : '?'; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; };
const BAD = /\b(f+u+c+k+\w*|sh+i+t+\w*|b+i+t+c+h+\w*|a+s+s+h+o+l+e+\w*|d+i+c+k+s?|p+u+s+s+y+|c+u+n+t+s?|n+i+g+g+\w*|f+a+g+\w*|r+e+t+a+r+d+\w*|w+h+o+r+e+s?|s+l+u+t+s?)\b/gi;
const toast = (text, kind) => D.bus.emit('toast', { text, kind });
const ago = t => { if (!t) return '—'; const s = (Date.now() - t) / 1000; return s < 90 ? 'just now' : s < 5400 ? Math.round(s / 60) + ' min ago' : s < 129600 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' days ago'; };
function css() { if (document.getElementById('mpxCss')) return; const s = document.createElement('style'); s.id = 'mpxCss'; s.textContent = CSS; document.head.append(s); }
async function api(path, body) {
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 8000);
  try { const r = await fetch(D.MP_URL + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal }); const j = await r.json().catch(() => ({})); j.status = r.status; if (!r.ok && !j.error) j.error = 'Server error ' + r.status; return j; }
  catch (e) { return { error: 'The game server cannot be reached right now', status: 0 }; } finally { clearTimeout(to); }
}
function myId() { let v = LS('shinobi_mp_id'); if (!v) { v = 'p' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); LS('shinobi_mp_id', v); } let s = ''; try { s = sessionStorage.getItem('shinobi_mp_sid') || ''; if (!s) { s = Math.random().toString(36).slice(2, 6); sessionStorage.setItem('shinobi_mp_sid', s); } } catch (e) { s = Math.random().toString(36).slice(2, 6); } return v + '_' + s; }
function ownerCode() { try { return sessionStorage.getItem('shinobi_owner_code_session') || localStorage.getItem('shinobi_owner_login') || ''; } catch (e) { return ''; } }
const fullName = (prof) => { const c = D.CLANS[prof.clan]; const ln = c ? String(c.name).replace(/\s*clan$/i, '').trim() : ''; return ln && !String(prof.name).toLowerCase().endsWith(ln.toLowerCase()) ? `${prof.name} ${ln}` : prof.name; };
function modal(id, title, ...kids) { document.getElementById(id)?.remove(); const x = D.h('button', { class: 'x', 'aria-label': 'Close', onclick: () => close() }, '×');
  const el = D.h('div', { class: 'mpxModal', id, role: 'dialog', 'aria-label': title }, D.h('div', { class: 'mpxCard' }, D.h('header', {}, D.h('b', {}, title), x), D.h('div', { class: 'mpxBody' }, ...kids)));
  const app = window.SL; const wasOn = app && app.input.enabled; if (app) { app.input.enabled = false; app.input.releaseLock && app.input.releaseLock(); }
  ['pointerdown', 'touchstart', 'keydown', 'keyup', 'mousedown'].forEach(ev => el.addEventListener(ev, e => { e.stopPropagation(); if (e.key === 'Escape') close(); }));
  const close = () => { el.remove(); if (app && wasOn !== false && !app.menuOpen) app.input.enabled = true; el.onclose && el.onclose(); };
  el.close = close; (document.getElementById('ui') || document.body).append(el); return el; }
function ask(q, yes, no, yesL = 'Yes', noL = 'Cancel') { const m = modal('mpxAsk', 'Choose', D.h('p', {}, q), D.h('div', { class: 'row' }, D.h('button', { class: 'btn small', id: 'mpxNo', onclick: () => { m.close(); no && no(); } }, noL), D.h('button', { class: 'btn small primary', id: 'mpxYes', onclick: () => { m.close(); yes(); } }, yesL))); }

// ---------- other players ----------
class Remote {
  constructor(mp, s) { this.mp = mp; this.id = s.id; this.key = JSON.stringify(s.ap || {}) + s.village; this.s = s;
    this.model = D.buildCharacter({ ...(s.ap || {}), village: s.village, clanCol: (D.CLANS[s.clan] || {}).color }, { outline: false });
    this.pos = new D.V3(s.x, s.y, s.z); this.target = this.pos.clone(); this.yaw = s.yaw; this.tyaw = s.yaw; this.speed = 0; this.state = 'idle'; this.t = 0; this.evN = -1; this.hkN = -1; this.buf = []; this.iv = 0; // MP upgrade: snapshot buffer for interpolation, hit/kill event cursor
    this.setTag(s); G.scene.add(this.model.root); this.apply(s); }
  setTag(s) { const pg = s.pg && typeof s.pg === 'object' ? s.pg : null; const extra = pg ? [pg.aw ? '⚡' : '', pg.cm > 1 ? `Clan ${pg.cm}` : ''].filter(Boolean).join(' ') : '';
    const pt = this.mp.party && this.mp.party.members.some(m => m.id === s.id);
    const rg = !!(s.ap && s.ap.rogue); const label = (pt ? '👥 ' : '') + (s.owner ? '👑 OWNER · ' : '') + (rg ? '🗡 ROGUE · ' : '') + s.name + (s.lvl ? ` · Lv ${s.lvl}` : '') + (extra ? ` · ${extra}` : '') + (s.title ? ` « ${String(s.title).slice(0, 28)} »` : ''); if (label === this.label) return; this.label = label;
    if (this.tag) this.model.root.remove(this.tag);
    this.tag = D.textSprite(label, { color: s.owner ? '#ffd34a' : pt ? '#8fffb0' : rg ? '#ff8a8a' : '#9fe0ff', size: 30, bg: s.owner ? 'rgba(60,30,0,0.7)' : rg ? 'rgba(50,6,10,0.65)' : 'rgba(10,10,20,0.55)' }); this.tag.position.y = 2.35; this.model.root.add(this.tag); }
  apply(s) { this.s = s; this.target.set(s.x, s.y, s.z); this.tyaw = s.yaw; this.snap(s); this.speed = s.speed; if (s.state && s.state !== this.state) { this.state = s.state; this.t = 0; } this.setTag(s); this.vx = s.vx || null;
    const ev = s.ev || []; for (const e of ev) if (e.n > this.evN) { if (this.evN >= 0) this.play(e); } if (ev.length) this.evN = Math.max(this.evN, ev[ev.length - 1].n); else if (this.evN < 0) this.evN = 0;
    const hk = Array.isArray(s.hk) ? s.hk : []; for (const e of hk) if (e && e.n > this.hkN) { if (this.hkN >= 0) try { this.playHk(e); } catch (er) {} } if (hk.length) this.hkN = Math.max(this.hkN, hk[hk.length - 1].n || 0); else if (this.hkN < 0) this.hkN = 0; }
  // MP upgrade (Nov 11): buffered snapshot interpolation. Each snapshot is stamped with the server's arrival time of that player's state
  // (s.ts, mapped onto our clock through mp.skew); old servers send no ts, so the time we received it stands in. We draw them a little
  // in the past (about one update interval, at least 100 ms) between two real snapshots; past the newest we extrapolate at most 200 ms, then hold.
  snap(s) { const mp = this.mp, now = performance.now(), b = this.buf, l = b[b.length - 1]; const hasTs = typeof s.ts === 'number' && mp.skew != null;
    if (hasTs && s.ts === this.lts) return; this.lts = s.ts; let t = hasTs ? s.ts - mp.skew : now; if (!Number.isFinite(t)) t = now;
    if (l) { if (Math.hypot(s.x - l.x, s.z - l.z) > 12 || Math.abs(s.y - l.y) > 12 || t - l.t > 2500) { b.length = 0; this.pos.set(s.x, s.y, s.z); this.yaw = s.yaw; } // teleport / long gap: snap, no slide
      else { if (t <= l.t) t = l.t + 1; const iv = Math.max(30, Math.min(800, t - l.t)); this.iv = this.iv ? this.iv * 0.85 + iv * 0.15 : iv; } }
    b.push({ t, x: s.x, y: s.y, z: s.z, yaw: s.yaw }); while (b.length > 24) b.shift(); }
  sample(dt) { const b = this.buf; if (!b.length) return false; const rt = performance.now() - Math.max(100, Math.min(350, (this.iv || 100) * 1.1));
    let i = 0; while (i < b.length - 1 && b[i + 1].t <= rt) i++; const a = b[i], c = b[i + 1], o = this.smp || (this.smp = new D.V3()); let yaw = a.yaw;
    if (c) { const k = Math.max(0, Math.min(1, (rt - a.t) / Math.max(1, c.t - a.t))); o.set(a.x + (c.x - a.x) * k, a.y + (c.y - a.y) * k, a.z + (c.z - a.z) * k); let d = c.yaw - a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw = a.yaw + d * k; }
    else { const p0 = b[i - 1], ex = Math.min(200, rt - a.t), span = p0 ? a.t - p0.t : 0; o.set(a.x, a.y, a.z);
      if (p0 && ex > 0 && span > 0) { const f = ex / span, vx = (a.x - p0.x) / span * 1000, vz = (a.z - p0.z) / span * 1000; if (Math.hypot(vx, vz) < 40) o.set(a.x + (a.x - p0.x) * f, a.y + (a.y - p0.y) * f, a.z + (a.z - p0.z) * f); } }
    while (b.length > 2 && b[1].t < rt - 60) b.shift();
    if (this.pos.distanceTo(o) > 6) this.pos.copy(o); else this.pos.lerp(o, 1 - Math.exp(-dt * 30)); this.tyaw = yaw; return true; }
  playHk(e) { const st = window.SL && window.SL.settings || {}; if (st.showPlayers === false || !G.fx) return; const at = new D.V3(+e.x || 0, +e.y || 0, +e.z || 0); if (G.player && G.player.pos.distanceTo(at) > 80) return;
    if (e.k === 'h') { if (G.fx.hit) G.fx.hit(at, !!e.c); if (G.juice) G.juice.rhit(at, !!e.c); return; } // their hit lands where they hit it (no damage numbers: those are theirs)
    if (e.k === 'k') { at.y += 0.8; G.fx.emit(at, { n: e.b ? 50 : 14, color: e.b ? 0xffd34a : 0xff5a4a, color2: 0xffffff, speed: e.b ? 9 : 4, up: 3, life: 0.7, size: e.b ? 0.8 : 0.45 });
      if (e.b) this.mp.addLine({ name: '⚔️', text: `${this.s.name || 'A shinobi'} defeated ${String(e.nm || 'a boss').slice(0, 32)}${e.l ? ' · Lv ' + (e.l | 0) : ''}` }); } }
  play(e) { if (e.k === 'nul' || e.k === 'ck') { try { G.ck && G.ck.remoteEv(this, e); } catch (er) {} return; } // v1.118 clan pack events (nullify in duels)
    if (e.k === 'su') { if (D.susMoveRemote) try { D.susMoveRemote(this, e.id, G); } catch (er) {} return; } if (e.k !== 'j') return; const j = D.JUTSU[e.id] || {}; const col = new D.Color(j.color || '#9fe0ff').getHex(); const f = new D.V3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); const st = this.pos.clone().add(new D.V3(f.x * 0.8, 1.3, f.z * 0.8));
    G.fx.emit(st, { n: 18, color: col, color2: 0xffffff, speed: 3.5, life: 0.5, size: 0.4 }); if (G.juice) G.juice.rcast(this, e.id); // v1.120.10 their cast gets the juice here too
    const orb = new D.Mesh(new D.Sphere(0.38, 12, 10), new D.MBM({ color: col, transparent: true, opacity: 0.9, blending: D.ADD, depthWrite: false })); orb.position.copy(st);
    G.fx.addMesh(orb, 0.75, (o, tt) => { o.position.set(st.x + f.x * tt * 24, st.y, st.z + f.z * tt * 24); o.scale.setScalar(1 + tt); o.material.opacity = 0.9 * (1 - tt / 0.75); if (Math.random() < 0.5) G.fx.emit(o.position, { n: 1, color: col, speed: 0.5, life: 0.35, size: 0.4 }); });
    if (this.cast) this.model.root.remove(this.cast); const lb = this.cast = D.textSprite(`${j.icon || '✦'} ${j.name || 'Jutsu'}`, { color: j.color || '#fff', size: 30 }); lb.position.y = 2.85; this.model.root.add(lb); setTimeout(() => { if (this.cast === lb) { this.model.root.remove(lb); this.cast = null; } }, 1300); }
  visuals(dt) { const v = this.vx || {}; this.vt = (this.vt || 0) + dt;
    // eyes, Sage Mode, Eight Gates and the tailed beast cloak / forms reuse the game's own builders on this player's model
    try { if (!this.tw) { const tw = this.tw = Object.create(D.Powers.prototype); Object.assign(tw, { game: { scene: { add() {} }, camera: G.camera, enemies: [] }, slowmo: 0, sig: '', overlay: null, aura: null, tails: [], plate: null, t: 0, xrayGroup: { parent: 1 }, xray: [], glowTex: D.softDot(), orbMesh: [], formCd: {} });
        tw.eye = () => ({ xray: false, slowmo: 0, drain: 0 }); Object.defineProperty(tw, 'pl', { value: { model: this.model, pos: this.pos } }); Object.defineProperty(tw, 'p', { writable: true, value: null }); }
      const tw = this.tw; const ck = v.ck || ''; tw.p = { eyesOn: !!(v.e && v.e.length), name: '', title: '', equipment: { armor: v.ar || null }, rin: { eye: v.re || null }, customEye: v.ce || 0, powers: { beast: ck, eyes: Object.fromEntries(v.e || []), trust: { [ck]: v.tr ? 60 : 0 }, sage: 1, gates: 1 } };
      tw.cloak = !!ck; tw.form = ck ? (v.fm || null) : null; tw.tailN = v.tn || 0; tw.sageT = v.sg ? 1 : 0; tw.gate = v.gt || 0; tw.orbs = v.ob || 0; tw.t += dt; tw.updateVisuals(dt);
    } catch (e) { this.tw = null; }
    try { if (G.ck) G.ck.remote(this, v, dt); } catch (e) {} // v1.118 clan pack visuals (kc form aura, kw drawn weapon, kb barrier)
    // Ryukami: God of the Celestial Realm aura
    if (v.gd && !this.god) { const c = { pl: { model: this.model }, aura: null }; try { D.CelPowers.prototype.setAura.call(c, true); this.god = c.aura; } catch (e) { this.god = null; } }
    if (!v.gd && this.god) { this.god.parent && this.god.parent.remove(this.god); this.god = null; }
    if (this.god) { const a = this.god.userData; a.halo.rotation.z += dt; for (const o of a.orbs.children) { const an = o.userData.a + this.vt * 1.6; o.position.set(Math.cos(an) * 1.3, 1.2 + Math.sin(this.vt * 2 + o.userData.a) * 0.35, Math.sin(an) * 1.3); }
      for (const m of a.marks.children) { const an = m.userData.a - this.vt * 0.7; m.position.set(Math.cos(an) * 1.9, 1.4 + Math.sin(this.vt + m.userData.a * 2) * 0.6, Math.sin(an) * 1.9); } }
    // MP upgrade: Rin origin aura (ro) reuses the game's own aura builder on this player's model
    if (D.RinPowers && (v.ro || this.rinA)) try { const r = this.rinA || (this.rinA = { pl: { model: this.model }, originT: 0, t: 0, auraSig: '', aura: null }); r.originT = v.ro ? 1 : 0; r.t += dt; D.RinPowers.prototype.updateAura.call(r); if (!v.ro) this.rinA = null; } catch (e) { this.rinA = null; }
    // Heavenly Realm domain
    if (v.dm && v.dc && !this.dom) { const g = this.dom = new D.Group(); const r = new D.Mesh(new D.Ring(13.2, 14, 64), new D.MBM({ color: 0xffe28a, transparent: true, opacity: 0.8, side: D.DS, depthWrite: false })); r.rotation.x = -Math.PI / 2; g.add(r);
      const col = new D.Mesh(new D.Cyl(14, 14, 9, 48, 1, true), new D.MBM({ color: 0xfff1b8, transparent: true, opacity: 0.1, side: D.DS, depthWrite: false, blending: D.ADD })); col.position.y = 4.5; g.add(col); g.position.set(v.dc[0], v.dc[1] + 0.1, v.dc[2]); G.scene.add(g); }
    if (!v.dm && this.dom) { G.scene.remove(this.dom); this.dom = null; } if (this.dom) this.dom.rotation.y += dt * 0.3;
    // full tailed beast transformation: their beast model replaces their shinobi
    // v1.117.x: the new full-size beast model (site/bx.js) with the shinobi in its crown crystal; fa = its attack pose (1 bomb, 2 sweep, 3 roar, 4 claw, 5 pounce, 6 signature)
    if (v.fb && this.fbId !== v.fb) { this.endBeast(); try { const m = this.fbm = D.makeFullBeast(v.fb, D.lowGfx(G)); G.scene.add(m.root); this.fbId = v.fb; if (m.isBx) m.attack('rise'); else D.loadBx().then(() => { if (this.fbm === m) this.fbId = ''; }).catch(() => {});
      G.fx.emit(this.pos.clone().setY(this.pos.y + 3), { n: 60, color: 0xff6a10, speed: 14, up: 8, life: 1.1, size: 1.2 }); } catch (e) { this.fbm = null; } }
    if (!v.fb && this.fbm) this.endBeast();
    if (this.fbm) { const m = this.fbm; m.root.position.copy(this.pos); if (G.player && G.player.pos.distanceTo(this.pos) < 90) G.cam.big = 0.5; /* v1.120.24o: a huge beast is near, the camera eases back so it fits */ m.root.rotation.y = this.yaw; if (m.isBx && v.fa && v.fa !== this.fa0) m.attack(['', 'bomb', 'sweep', 'roar', 'claw', 'claw', 'bomb', 'claw', 'roar', 'sweep', 'claw', 'roar', 'sweep', 'claw', 'roar', 'roar', 'roar', 'bomb'][v.fa] || 'claw'); this.fa0 = v.fa || 0;
      m.animate(dt, this.vt, { speed: this.speed / 6, rage: 0.6 + Math.sin(this.vt * 3) * 0.3 });
      if (D.fzRemote && (v.fz || this.fzm)) try { D.fzRemote(this, m, !!v.fz, v.sc, dt, this.vt); } catch (e) {} /* v1.118.5 Nine-Tails Susanoo Fusion armor */
      if (m.isBx) { m.root.updateMatrixWorld(true); const c = m.crystalPos(this.pos.clone()); this.model.root.position.set(c.x, c.y - 0.92 + Math.sin(this.vt * 2) * 0.08, c.z); } else this.model.root.visible = false; }
    if (D.susTearRemote && (v.sbl || this.susTears)) try { D.susTearRemote(this, !!v.sbl); } catch (e) {} // eye-strain tear streak
    if (D.susRemote && (v.su || this.susV)) try { D.susRemote(this, (this.model.root.visible && !this.fbm) ? v.su : 0, v.sc, dt, G); } catch (e) {} } // v1.117.x Susanoo (lazy sux.js)
  endBeast() { if (this.fzm) { this.fzm.dispose(); this.fzm = null; } if (this.fbm) G.scene.remove(this.fbm.root); this.fbm = null; this.fbId = ''; this.model.root.visible = true; }
  update(dt) {
    if (!this.sample(dt)) { if (this.pos.distanceTo(this.target) > 12) this.pos.copy(this.target); else this.pos.lerp(this.target, Math.min(1, dt * 10)); }
    let d = this.tyaw - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 20); this.t += dt;
    if (!this.model.root.parent) G.scene.add(this.model.root);
    this.model.root.position.copy(this.pos); this.model.root.rotation.y = this.yaw; const st = window.SL && window.SL.settings || {}, mp = this.mp; // v1.117 settings: show other players / player names
    const keep = (mp.duel && mp.duel.foe === this.id) || (mp.party && mp.party.members.some(m => m.id === this.id)); this.model.root.visible = (!this.fbm || this.fbm.isBx) && (st.showPlayers !== false || keep); if (this.tag) this.tag.visible = st.showNames !== false; if (this.fbm) this.fbm.root.visible = st.showPlayers !== false || keep;
    // v1.117.4: airborne derived from motion (no new MP key): a floor that follows them down at once and up at most 3 m/s; > 0.3 m above it = in the air
    if (this._fl == null || this.pos.y < this._fl) this._fl = this.pos.y; else this._fl = Math.min(this.pos.y, this._fl + dt * 3);
    this.model.animate(dt, { speed: this.speed, state: this.state, t: this.t, grounded: this.pos.y - this._fl < 0.3 });
    if (this.model.parts && this.model.parts.blob) this.model.parts.blob.position.y = 0.03;
    this.visuals(dt); }
  remove() { this.endBeast(); if (D.susRemoteEnd) D.susRemoteEnd(this); G.scene.remove(this.model.root); if (this.dom) G.scene.remove(this.dom); }
}

// your duel opponent becomes a fighter your attacks and jutsu can hit; the server decides what the damage means
function makeFoe(mp, rm, v) { const F = class extends D.Fighter {
    constructor() { super(G, { model: null, maxHp: v.fx, team: 'enemy', radius: 0.5, name: rm.s.name }); this.model = rm.model; this.kind = 'duel'; this.isDuel = true; this.level = rm.s.lvl || 1; this.home = rm.pos.clone(); this.aggro = true; this.hp = this.lastHp = v.fo; this.pos.copy(rm.pos); }
    update(dt) { this.pos.copy(rm.pos); this.yaw = rm.yaw; this.state = rm.state; this.blocking = rm.state === 'block'; this.stunT = 0; this.knock.set(0, 0, 0);
      this.invulnT = mp.duel && mp.duel.state === 'fight' ? (rm.state === 'dodge' ? 0.2 : 0) : 9;
      if (this.hp < this.lastHp) { mp.dh += this.lastHp - this.hp; } this.lastHp = this.hp; }
    syncModel() {} remove() {} onDeath(hit) { mp.dh += Math.max(1, this.lastHp || 0, (hit && hit.dmg) || 0); this.hp = this.lastHp = 1; } /* v1.120.17b the finishing blow counts (it used to be dropped, so a duel could never end) */ onHurt() {} onBlock() { return true; } };
  const f = new F(); G.enemies.push(f); return f; }

class MP {
  constructor() { this.id = myId(); this.remotes = new Map(); this.timer = 0; this.busy = false; this.chatSince = 0; this.online = 0; this.ok = null; this.fails = 0; this.ui = null; this.lines = []; this.owner = false;
    this.tok = ''; this.ev = []; this.pfT = 0; this.pcs = 0; this.party = null; this.duel = null; this.foe = null; this.dh = 0; this.chan = this.homeChan(); this.seenInv = ''; this.doneSeen = LS('shinobi_mp_dlast') || ''; this.cloudT = 0;
    css(); D.bus.on('jutsu', (e) => { if (e && e.id) this.ev.push({ k: 'j', id: String(e.id) }); if (this.ev.length > 4) this.ev.shift(); });
    D.bus.on('ckev', (e) => { if (e && e.id) this.ev.push({ k: String(e.k || 'ck').slice(0, 4), id: String(e.id).slice(0, 24) }); if (this.ev.length > 4) this.ev.shift(); }); // v1.118
    D.bus.on('susmove', (e) => { if (e && e.id) this.ev.push({ k: 'su', id: String(e.id) }); if (this.ev.length > 4) this.ev.shift(); }); // v1.117.x Susanoo move id rides the existing ev channel
    this.hk = []; this.hkT = 0; // MP upgrade: my hits + kills go to the server, which validates, rate-limits and relays them
    D.bus.on('dmg', (e) => { if (!e || !e.pos || (e.kind !== 'hit' && e.kind !== 'crit')) return; const now = performance.now(); if (now - this.hkT < 120) return; this.hkT = now;
      this.pushHk({ k: 'h', x: +e.pos.x.toFixed(1), y: +e.pos.y.toFixed(1), z: +e.pos.z.toFixed(1), d: parseInt(e.text, 10) || 0, c: e.kind === 'crit' ? 1 : 0 }); });
    const orig = G.onEnemyKilled.bind(G); G.onEnemyKilled = (e) => { orig(e); try { if (e && e.pos && !e.isDummy && !e.isDuel) this.pushHk({ k: 'k', x: +e.pos.x.toFixed(1), y: +e.pos.y.toFixed(1), z: +e.pos.z.toFixed(1), tg: String(e.kind || 'foe').replace(/[^a-z0-9_]/gi, '').slice(0, 24) || 'foe', b: e.isBoss ? 1 : 0, l: e.level || 1, nm: String(e.name || '').slice(0, 32) }); } catch (er) {} try { if (this.party && e && !e.isDummy && (e.kind === 'rogue' || e.kind === 'boss') && !e.tourney && !e.examDuel) this.op('/mp/party', { op: 'credit', kind: e.isBoss ? 'boss' : 'rogue', lvl: e.level || 1 }, true); } catch (er) {} };
    this.pick(); }
  pushHk(o) { this.hk.push(o); while (this.hk.length > 6) { const i = this.hk.findIndex(x => x.k === 'h'); this.hk.splice(i < 0 ? 0 : i, 1); } }
  // ---- HUD ----
  ensureUi() {
    if (this.ui && document.body.contains(this.ui.root)) return; const h = D.h;
    const badge = h('button', { class: 'mpBadge', id: 'mpBadge', 'aria-label': 'Players nearby', onclick: (e) => { e.stopPropagation(); this.people(); } }, '🌐 connecting…');
    const log = h('div', { class: 'mpLog', id: 'mpLog' });
    const inp = h('input', { class: 'mpIn', id: 'mpIn', maxlength: '140', placeholder: 'Enter = send, Esc = close', title: 'Say something… Enter sends, Esc closes', enterkeyhint: 'send', autocomplete: 'off' });
    const chan = h('button', { class: 'btn small mpChan', id: 'mpChan', title: 'Switch chat channel', onclick: (e) => { e.stopPropagation(); const order = ['v', 'g', ...(this.party ? ['p'] : [])]; this.chan = order[(order.indexOf(this.chan) + 1) % order.length]; if (this.chan !== 'p') this.homeChan(this.chan); this.showChan(); inp.focus(); } }, this.chanLabel());
    const sendBtn = h('button', { class: 'btn small primary', id: 'mpSend' }, 'Send');
    const box = h('div', { class: 'mpBox hidden', id: 'mpBox' }, chan, inp, sendBtn);
    const toggle = h('button', { class: 'btn small mpChatBtn mpChatMain', id: 'mpChatBtn', 'aria-label': 'Chat', title: 'Chat (press / or Enter)' }, '💬 Chat');
    const ppl = h('button', { class: 'btn small mpChatBtn', id: 'mpPeople', 'aria-label': 'Players, duels and party' }, '👥');
    const lbB = h('button', { class: 'btn small mpChatBtn', id: 'mpBoard', 'aria-label': 'Leaderboard', title: 'Leaderboard' }, '🏆'); lbB.addEventListener('click', (e) => { e.stopPropagation(); this.board(); }); // v1.122 leaderboard
    const root = h('div', { class: 'mpUi', id: 'mpUi' }, badge, ppl, lbB, toggle, log, box);
    const party = h('div', { class: 'mpxParty hidden', id: 'mpParty' }); const duel = h('div', { class: 'mpxDuel hidden', id: 'mpDuel' }); const inv = h('div', { class: 'mpxInv', id: 'mpInv' });
    const app = window.SL;
    const open = (on, ch) => { if (ch === 'p' && this.party) this.chan = 'p'; else if (ch || (this.chan === 'p' && !this.party)) this.chan = this.homeChan(); box.classList.toggle('hidden', !on); toggle.classList.toggle('on', !!on); root.classList.toggle('chatOpen', !!on); log.scrollTop = log.scrollHeight; if (on) { this.showChan(); inp.focus(); if (app) { app.input.enabled = false; try { app.input.releaseLock(); } catch (e) {} } } /* free the mouse so the channel / Send buttons can be clicked */ else { inp.blur(); if (app) app.input.enabled = !app.menuOpen; } };
    toggle.addEventListener('click', (e) => { e.stopPropagation(); open(box.classList.contains('hidden')); });
    ppl.addEventListener('click', (e) => { e.stopPropagation(); this.people(); });
    const go = () => { const v = inp.value.trim(); if (v) this.say(v, this.chan === 'p' && this.party, this.chan === 'g'); inp.value = ''; open(false); };
    this.openChat = open; // v1.117 chat fix: one opener for the 💬 button, the party 💬 button and the / or Enter hotkey
    if (!this.chatKey) { this.chatKey = (e) => { // "/" or Enter opens chat (Roblox-style); never while typing in another box, in a menu, or when that key is bound to a game action
      if (e.repeat || !(e.code === 'Slash' || e.key === '/' || e.code === 'Enter' || e.code === 'NumpadEnter')) return; const S = window.SL, u = this.ui; if (!u || !S || !S.playing || S.menuOpen || !document.body.contains(u.root) || u.root.style.display === 'none') return;
      const t = e.target, tag = (t && t.tagName) || ''; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      const keys = (S.settings && S.settings.keys) || {}; if (Object.values(keys).includes(e.code)) return; if (S.input && S.input.capture) return;
      if (this.openChat && u.root.querySelector('#mpBox.hidden')) { e.preventDefault(); e.stopPropagation(); this.openChat(true); } };
      addEventListener('keydown', this.chatKey); }
    sendBtn.addEventListener('click', (e) => { e.stopPropagation(); go(); });
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'Escape') open(false); });
    for (const el of [root, party, duel, inv]) ['pointerdown', 'touchstart', 'keyup', 'mousedown'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation()));
    const ui = document.getElementById('ui') || document.body; ui.append(root, party, duel, inv); this.ui = { root, badge, log, inp, party, duel, inv }; this.pk = ''; this.dk = ''; this.ik = ''; }
  addLine(c) {
    if (c && typeof c.text === 'string' && c.text.indexOf('✨ CELESTIAL ✨') === 0) { const el = document.createElement('div'); el.className = 'mpAnnounce'; el.innerHTML = `✨ RYUKAMI CLAN ✨<small>${esc(c.name || 'A shinobi')} rolled the Celestial 1 in 10,000 bloodline</small>`; document.body.append(el); setTimeout(() => el.remove(), 6200); }
    if (c && typeof c.text === 'string' && !(window.SL && window.SL.settings && window.SL.settings.chatFilter === false)) c = { ...c, text: c.text.replace(BAD, w => '*'.repeat(w.length)) }; // v1.117 chat filter
    this.lines.push({ ...c, t: Date.now() }); while (this.lines.length > 20) this.lines.shift(); // v1.117: keeps 20 lines; 6 show while chat is closed, all 20 when it is open
    const el = this.ui && this.ui.log; if (!el) return;
    el.innerHTML = this.lines.map(l => `<div class="mpL${l.owner ? ' own' : ''}${l.pt ? ' pt' : ''}${l.global ? ' gl' : ''}"><b>${l.pt ? '[Party] ' : ''}${l.global ? '🌐 [' + esc(vName(l.village)) + '] ' : ''}${l.owner ? '👑 ' : ''}${esc(l.name)}:</b> ${esc(l.text)}</div>`).join('');
    clearTimeout(this.fadeT); el.classList.remove('fade'); if (!this.fadeSec()) this.fadeT = setTimeout(() => el.classList.add('fade'), 12000); this.fadeTick(); el.scrollTop = el.scrollHeight; }
  fadeSec() { const S = window.SL, f = S && S.settings && S.settings.chatFade; return f === undefined ? 10 : +f || 0; }
  fadeTick() { // v1.117 chat fade (Trae): while chat is closed each line fades out after the chosen seconds, Roblox-style
    const el = this.ui && this.ui.log; if (!el) return; const sec = this.fadeSec(), now = Date.now(), k = el.children, n = k.length;
    for (let i = 0; i < n; i++) { const age = now - ((this.lines[i] || {}).t || now); k[i].classList.toggle('hist', i < n - 6); k[i].classList.toggle('fading', !!sec && age > sec * 1000 - 900); k[i].classList.toggle('gone', !!sec && age > sec * 1000); } }
  // v1.117 GLOBAL CHAT (Trae): 🌐 Global reaches every village, 🏘 Village stays local, 👥 Party; the channel you pick is remembered
  chanLabel() { return this.chan === 'p' && this.party ? '👥 Party' : this.chan === 'v' ? '🏘 Village' : '🌐 Global'; }
  homeChan(set) { const S = window.SL, st = S && S.settings; if (set && st) { st.chatChan = set; try { localStorage.setItem('shinobi_legacy_settings_v1', JSON.stringify(st)); } catch (e) {} }
    const c = (st && st.chatChan) || 'g'; return c === 'v' ? 'v' : 'g'; }
  showChan() { const u = this.ui; if (!u) return; const b = u.root.querySelector('#mpChan'); if (b) b.textContent = this.chanLabel(); u.inp.placeholder = `${this.chanLabel()} · Enter = send, Esc = close`; }
  async say(text, party, glob) { const j = party ? await this.op('/mp/party', { op: 'chat', text }, true) : await api('/mp/chat', glob ? { id: this.id, tok: this.tok, text, global: true, chan: 'g' } : { id: this.id, tok: this.tok, text }); if (j.error) this.addLine({ name: 'System', text: j.status === 0 ? 'chat is offline right now' : j.error }); }
  async op(path, b, quiet) { const j = await api(path, { id: this.id, tok: this.tok, ...b }); if (j.error && !quiet) toast(j.error, 'warn'); if (!j.error) this.timer = 0; return j; }
  // ---- sync ----
  vx() { const g = G, p = g.profile, pw = g.powers; const v = {}; try {
      v.e = pw.eyeKinds().map(k => [k, D.eyeStage(p, k)]); if (pw.sageT > 0) v.sg = 1; const b = pw.beast(); if (pw.cloak && b) { v.ck = p.powers.beast; if (pw.form) v.fm = pw.form; if (pw.tailN) v.tn = pw.tailN; if (pw.trust() >= 60) v.tr = 1; }
      if (pw.gate) v.gt = pw.gate; if (pw.orbs >= 1) v.ob = Math.floor(pw.orbs); if (p.equipment.armor) v.ar = p.equipment.armor; if (p.rin && p.rin.eye) v.re = { c1: p.rin.eye.c1, c2: p.rin.eye.c2 }; if (p.customEye) v.ce = { color: p.customEye.color, pattern: p.customEye.pattern };
      if (g.ck) Object.assign(v, g.ck.vx()); // v1.118 kc / kw / kb
      if (g.fb && g.fb.on()) { v.fb = p.powers.beast; const fa = g.fb.vxAtk(); if (fa) v.fa = fa; if (g.fb.fz) { v.fz = 1; v.sc = g.fb.fzSpec().core; } } if (g.sus) g.sus.vx(v); /* v1.117.x Susanoo: su stage, sc colour */ if (g.cel && g.cel.godT > 0) v.gd = 1; if (g.rin && g.rin.originT > 0) v.ro = 1; if (g.cel && g.cel.domainT > 0 && g.cel.domainC) { v.dm = 1; const c = g.cel.domainC; v.dc = [+c.x.toFixed(1), +c.y.toFixed(1), +c.z.toFixed(1)]; }
    } catch (e) {} return v; }
  async sync() {
    const g = G, pl = g.player, prof = pl && pl.profile; if (!pl || !prof) return; this.busy = true;
    const body = { v: 2, id: this.id, tok: this.tok, name: fullName(prof), clan: D.CLANS[prof.clan] ? D.CLANS[prof.clan].name : prof.clan, village: g.villageId || prof.village, rank: D.rankOf(prof), lvl: prof.level, reb: prof.reb | 0, ap: prof.rogue ? { ...prof.appearance, rogue: 1 } : prof.appearance, /* v1.120.8 GOING ROGUE: the cut band rides the look (the server keeps ap as sent) */
      x: +pl.pos.x.toFixed(2), y: +pl.pos.y.toFixed(2), z: +pl.pos.z.toFixed(2), yaw: +pl.yaw.toFixed(3), speed: +(pl.speedNow || 0).toFixed(2), state: pl.state, chatSince: this.chatSince, hp: Math.round(pl.hp), mx: Math.round(pl.maxHp), vx: this.vx(), pcs: this.pcs };
    try { body.title = prof.title || ''; body.pg = D.summary(prof); } catch (e) {}
    if (this.ev.length) { body.ev = this.ev; this.ev = []; }
    if (this.hk.length) { body.hk = this.hk; this.hk = []; }
    try { const at = prof.attrs || {}; body.st = { str: at.str || 0, chk: at.chk || 0, agi: at.agi || 0, vit: at.vit || 0, pts: prof.points || 0, ryo: prof.ryo || 0, xp: prof.xp || 0, sync: Math.round((prof.powers && prof.powers.sync) || 0), beast: (prof.powers && prof.powers.beast) || '', clanId: prof.clan || '' }; } catch (e) {}
    if (this.admr && this.admr.length) { body.admr = this.admr; this.admr = []; } // MP upgrade: old servers ignore it
    if (performance.now() > this.pfT) { this.pfT = performance.now() + 5000; body.pf = { titles: (prof.titlesOwned || []).slice(0, 24), ach: Object.keys(prof.ach || {}).length, achN: D.achTotal, pvp: prof.pvp || null }; }
    const dl = this.duel; if (dl && (dl.state === 'fight' || dl.state === 'count')) { body.dhp = this.ko ? 0 : Math.round(pl.hp); body.dh = Math.round(this.dh); this.dh = 0; }
    if (!this.sentOwner) { const oc = ownerCode(); if (oc) body.ownerCode = oc; }
    try {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 4000); const t0 = performance.now();
      const r = await fetch(D.MP_URL + '/mp/sync', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal }); clearTimeout(to);
      const j = await r.json(); if (r.status === 403) { this.tok = ''; try { sessionStorage.removeItem('shinobi_mp_sid'); } catch (e) {} this.id = myId(); throw new Error('session'); }
      const t1 = performance.now(); if (typeof j.now === 'number' && t1 - t0 < 3000) { const sk = j.now - (t0 + t1) / 2; this.skew = this.skew == null || Math.abs(sk - this.skew) > 1500 ? sk : this.skew + (sk - this.skew) * 0.1; } // server clock vs ours, for ts
      if (j.tok) this.tok = j.tok; this.ok = true; this.fails = 0; this.online = j.online; this.owner = j.owner; if (body.ownerCode) this.sentOwner = true;
      const seen = new Set();
      for (const s of j.others || []) { seen.add(s.id); const key = JSON.stringify(s.ap || {}) + s.village; let rm = this.remotes.get(s.id); if (rm && rm.key !== key) { rm.remove(); rm = null; } if (!rm) { rm = new Remote(this, s); this.remotes.set(s.id, rm); } else rm.apply(s); }
      for (const [id, rm] of this.remotes) if (!seen.has(id)) { rm.remove(); this.remotes.delete(id); }
      for (const c of j.chat || []) { this.chatSince = Math.max(this.chatSince, c.seq); if (this.primed) this.addLine(c); }
      if (!this.primed) { this.primed = true; this.chatSince = j.chatSeq || this.chatSince; }
      if (this.primed && prof.clan === 'celestial' && !prof.celAnn) { prof.celAnn = true; this.say('✨ CELESTIAL ✨ just rolled the RYUKAMI CLAN (Celestial, 1 in 10,000)!'); if (g.app && g.app.autosave) g.app.autosave(); }
      this.me(j.me || {}, prof); try { const k = j.maint ? j.maint.at + ':' + j.maint.msg : ''; if (k !== this.mtK) { this.mtK = k; this.maintTick(j.maint || null); } } catch (e) {}
    } catch (e) { this.fails++; if (this.fails > 2) this.ok = false; }
    this.busy = false;
  }
  // v1.121.3 update countdown banner (server-wide): "Server update in 4:59", then "Update is live, reload"
  maintTick(mt) { this.mt = mt || null; let el = document.getElementById('mpMaint');
    if (!this.mt) { if (el) el.remove(); clearInterval(this.mtI); this.mtI = 0; return; }
    if (!el) { el = document.createElement('div'); el.id = 'mpMaint'; el.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:9998;background:rgba(20,20,30,.92);color:#fff;border:2px solid #ffb02e;border-radius:12px;padding:8px 14px;font:600 14px system-ui;text-align:center;box-shadow:0 4px 18px rgba(0,0,0,.4);pointer-events:auto;max-width:92vw'; document.body.append(el); }
    const draw = () => { const m = this.mt; if (!m) return; const left = m.at - (this.skew != null ? performance.now() + this.skew : Date.now()); const e2 = document.getElementById('mpMaint'); if (!e2) return;
      if (left > 0) { const s = Math.ceil(left / 1000), mm = Math.floor(s / 60), ss = String(s % 60).padStart(2, '0'); e2.innerHTML = `⚠️ ${esc(m.msg)} in <b style="color:#ffb02e;font-size:17px">${mm}:${ss}</b>`; }
      else e2.innerHTML = `✅ Update is live! <button style="margin-left:8px;padding:4px 10px;border-radius:8px;border:0;background:#ffb02e;font-weight:700" onclick="(window.SL&&SL.saveNow&&SL.saveNow(false)),setTimeout(()=>location.reload(),300)">Reload</button>`; };
    draw(); if (!this.mtI) this.mtI = setInterval(draw, 500); }
  me(m, prof) {
    for (const n of m.notes || []) toast('🌐 ' + n, 'warn');
    for (const a of m.adm || []) { let out; try { out = D.remoteAdmin ? D.remoteAdmin(a.cmd) : 'old version'; } catch (e) { out = 'error: ' + (e && e.message || e); } (this.admr = this.admr || []).push({ seq: a.seq, out: String(out).slice(0, 100) }); if (!/^error|^blocked/.test(out)) toast('👑 The owner updated your character: ' + out, 'good'); }
    for (const c of m.credits || []) { D.onKill(prof, c.kind); try { D.bountyKill(prof, { isBoss: c.kind === 'boss', kind: c.kind }); } catch (e) {} const xp = Math.round((c.kind === 'boss' ? 320 : 22 + c.lvl * 8) / 2); D.addXp(prof, xp, 'battle'); toast(`👥 Party kill credit from ${c.from}: +${xp} XP`, 'good'); D.bus.emit('mission'); D.bus.emit('bounty'); }
    const had = this.party; this.party = m.party || null; if (!this.party && this.chan === 'p') { this.chan = this.homeChan(); this.showChan(); }
    if (had && !this.party) for (const rm of this.remotes.values()) rm.setTag(rm.s);
    for (const c of m.pchat || []) { this.pcs = Math.max(this.pcs, c.seq); if (this.pPrimed) this.addLine({ name: c.name, text: c.text, pt: 1 }); }
    if (this.party && !this.pPrimed) this.pPrimed = true; if (!this.party) { this.pPrimed = false; this.pcs = 0; }
    this.pinv = m.pinv || []; this.duelMsg(m.duel || null, prof); this.renderHud(); }
  duelMsg(v, prof) { const was = this.duel; this.duel = v; const pl = G.player;
    if (v && (v.state === 'count' || v.state === 'fight')) { const rm = this.remotes.get(v.foe);
      if (!was || was.id !== v.id || (was.state !== 'count' && was.state !== 'fight')) { pl.hp = pl.maxHp; this.dh = 0; this.ko = false; toast(`⚔ Duel vs ${v.foeName}! Get ready…`, 'warn'); D.sfx.boss && D.sfx.boss(); }
      if (rm && (!this.foe || this.foe.rm !== rm)) { this.dropFoe(); this.foe = makeFoe(this, rm, v); this.foe.rm = rm; }
      if (this.foe) { this.foe.maxHp = v.fx; this.foe.hp = this.foe.lastHp = Math.max(1, v.fo - this.dh); }
      if (v.inc > 0 && v.state === 'fight') { if (pl.hp - v.inc <= 0) this.ko = true; pl.hp = Math.max(1, pl.hp - v.inc); const at = pl.pos.clone(); at.y += 1.2; G.fx.hit(at, false); D.sfx.hit && D.sfx.hit(); D.bus.emit('dmg', { pos: at, text: String(v.inc), kind: 'hurt' }); } }
    else this.dropFoe();
    if (v && v.state === 'done' && this.doneSeen !== v.id) { this.doneSeen = v.id; LS('shinobi_mp_dlast', v.id); pl.hp = pl.maxHp;
      const r = prof.pvp = prof.pvp && typeof prof.pvp === 'object' ? prof.pvp : { w: 0, l: 0, d: 0 }; const won = v.winner === this.id; if (!v.winner) r.d = (r.d || 0) + 1; else if (won) r.w = (r.w || 0) + 1; else r.l = (r.l || 0) + 1;
      try { window.SL && window.SL.autosave && window.SL.autosave(); } catch (e) {} if (won) D.sfx.coin && D.sfx.coin(); } }
  dropFoe() { if (!this.foe) return; const i = G.enemies.indexOf(this.foe); if (i >= 0) G.enemies.splice(i, 1); this.foe = null; }
  renderHud() { const u = this.ui; if (!u) return; const h = D.h;
    // party list
    const pt = this.party; const pk = pt ? JSON.stringify(pt.members.map(m => [m.id, m.name, m.lvl, m.on, m.near, Math.round((m.hp || 0) / (m.mx || 1) * 20)])) + pt.leader : '';
    if (pk !== this.pk) { this.pk = pk; u.party.classList.toggle('hidden', !pt); u.party.replaceChildren();
      if (pt) { u.party.append(h('div', { class: 'mpxPh' }, h('b', {}, `👥 Party ${pt.members.length}/4`), h('button', { class: 'btn small mpPartyChat', id: 'mpPartyChat', title: 'Party chat (press / then pick 👥 Party)', onclick: (e) => { e.stopPropagation(); if (this.openChat) this.openChat(true, 'p'); } }, '💬'), h('button', { class: 'btn small', id: 'mpPartyLeave', onclick: () => ask('Leave the party?', () => this.op('/mp/party', { op: 'leave' }), null, 'Leave') }, 'Leave')));
        for (const m of pt.members) { const k = m.on && m.mx ? Math.max(0, Math.min(1, m.hp / m.mx)) : 0; u.party.append(h('div', { class: 'mpxPm' + (m.id === this.id ? ' me' : '') + (m.on ? '' : ' off'), 'data-pm': m.id },
          h('span', { class: 'n' }, (m.id === pt.leader ? '★ ' : '') + m.name + (m.lvl ? ` · ${m.lvl}` : '')), h('i', { class: 'hpb' }, h('i', { style: { width: Math.round(k * 100) + '%' } })), h('small', {}, m.id === this.id ? 'you' : !m.on ? 'away' : m.near ? 'near' : 'far'))); } } }
    // invites
    const v = this.duel; const ik = JSON.stringify(this.pinv) + (v && v.state === 'invite' ? v.id + v.from : '');
    if (ik !== this.ik) { this.ik = ik; u.inv.replaceChildren();
      if (v && v.state === 'invite') { if (v.from !== this.id) u.inv.append(h('div', { class: 'mpxIv', id: 'mpDuelInv' }, h('b', {}, `⚔ ${v.foeName} challenges you to a duel`), h('div', { class: 'row' }, h('button', { class: 'btn small', id: 'mpDuelNo', onclick: () => this.op('/mp/duel', { op: 'decline' }) }, 'Decline'), h('button', { class: 'btn small primary', id: 'mpDuelYes', onclick: () => this.op('/mp/duel', { op: 'accept' }) }, 'Accept'))));
        else u.inv.append(h('div', { class: 'mpxIv' }, h('b', {}, `⚔ Waiting for ${v.foeName} to accept…`), h('div', { class: 'row' }, h('button', { class: 'btn small', id: 'mpDuelCancel', onclick: () => this.op('/mp/duel', { op: 'cancel' }) }, 'Cancel')))); }
      for (const x of this.pinv || []) u.inv.append(h('div', { class: 'mpxIv', 'data-pinv': x.party }, h('b', {}, `👥 ${x.name} invites you to a party`), h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => this.op('/mp/party', { op: 'decline', party: x.party }) }, 'Decline'), h('button', { class: 'btn small primary', id: 'mpPartyJoin', onclick: () => this.op('/mp/party', { op: 'accept', party: x.party }) }, 'Join')))); }
    // duel HUD
    const fighting = v && (v.state === 'count' || v.state === 'fight'); const done = v && v.state === 'done';
    u.duel.classList.toggle('hidden', !fighting && !done);
    if (fighting) { const dk = 'f' + v.id; if (this.dk !== dk) { this.dk = dk; u.duel.replaceChildren(h('div', { class: 'mpxDb' }, h('div', { class: 'side' }, h('b', {}, 'YOU'), h('i', { class: 'hpb' }, h('i', { id: 'mpDmeB' })), h('small', { id: 'mpDme' })), h('div', { class: 'mid' }, h('b', { id: 'mpDt' }), h('button', { class: 'btn small', id: 'mpForfeit', onclick: () => ask('Forfeit this duel? It counts as a loss.', () => this.op('/mp/duel', { op: 'forfeit' }), null, 'Forfeit') }, '🏳')), h('div', { class: 'side r' }, h('b', {}, v.foeName), h('i', { class: 'hpb' }, h('i', { id: 'mpDfoB' })), h('small', { id: 'mpDfo' }))), h('div', { class: 'mpxCd', id: 'mpCd' })); }
      const pl = G.player; const me = Math.max(0, Math.min(pl.hp, v.me + 0)), mk = Math.max(0, Math.min(1, me / v.mx)), fk = Math.max(0, Math.min(1, (this.foe ? this.foe.hp : v.fo) / v.fx));
      const q = s => u.duel.querySelector(s); q('#mpDmeB').style.width = (mk * 100) + '%'; q('#mpDfoB').style.width = (fk * 100) + '%'; q('#mpDme').textContent = `${Math.round(me)} / ${v.mx}`; q('#mpDfo').textContent = `${Math.round(fk * v.fx)} / ${v.fx}`;
      const left = Math.max(0, v.left - (performance.now() - this.lastSyncAt)); q('#mpDt').textContent = Math.ceil(Math.min(120000, left) / 1000) + 's';
      const t0 = v.t0 - (performance.now() - this.lastSyncAt); const cd = q('#mpCd'); const ct = v.state === 'count' && t0 > 0 ? String(Math.ceil(t0 / 1000)) : (t0 > -900 ? 'FIGHT!' : ''); if (cd.textContent !== ct) cd.textContent = ct; }
    if (done) { const dk = 'd' + v.id; if (this.dk !== dk) { this.dk = dk; const won = v.winner === this.id; const tie = !v.winner; const why = { ko: 'Knockout', time: 'Time ran out', forfeit: won ? `${v.foeName} forfeited` : 'You forfeited', left: won ? `${v.foeName} left` : 'You left the duel' }[v.reason] || v.reason;
        u.duel.replaceChildren(h('div', { class: 'mpxRes ' + (tie ? 'tie' : won ? 'win' : 'lose'), id: 'mpDuelRes' }, h('b', {}, tie ? 'DRAW' : won ? 'VICTORY' : 'DEFEAT'), h('small', {}, `vs ${v.foeName} · ${why}`),
          h('div', { class: 'row' }, h('button', { class: 'btn small', id: 'mpDuelClose', onclick: () => { this.op('/mp/duel', { op: 'close' }, true); this.duel = null; this.dk = ''; u.duel.classList.add('hidden'); } }, 'Close'), h('button', { class: 'btn small primary', id: 'mpRematch', onclick: () => this.op('/mp/duel', { op: 'rematch' }).then(j => { if (!j.error) toast(`⚔ Rematch invite sent to ${v.foeName}`); }) }, '⚔ Rematch')))); } }
    if (!fighting && !done) this.dk = ''; }
  // ---- people / profiles ----
  // v1.122 leaderboard (Trae): every player's rebirth rank + level, saved on the server
  async board() { const h = D.h; const list = h('div', { class: 'mpxList', id: 'mpBoardList' }, h('p', { class: 'muted' }, 'Loading…')); const m = modal('mpxBoard', '🏆 Leaderboard · Rebirth rank', list);
    const j = await api('/mp/lb', { id: this.id }); list.innerHTML = ''; const rows = (j && j.top) || [];
    if (!rows.length) { list.append(h('p', { class: 'muted' }, j && j.error ? 'Could not reach the server.' : 'Nobody on the board yet.')); return m; }
    const meK = String(this.id).replace(/_[^_]*$/, '');
    rows.forEach((r, i) => list.append(h('div', { class: 'mpxRow', 'data-lb': i + 1, style: r.k === meK ? { outline: '2px solid #ffb02e' } : {} }, h('b', {}, `${i < 3 ? ['🥇', '🥈', '🥉'][i] : '#' + (i + 1)} ${r.owner ? '👑 ' : ''}${r.name}`), h('span', {}, `🔄 ${D.rebLabel(r.reb)} · Lv ${r.lvl}`), h('small', {}, `${r.on ? '🟢 ' : ''}${vName(r.vil)}${r.clan ? ' · ' + r.clan : ''}`))));
    if (j.me) list.append(h('p', { class: 'muted', style: { marginTop: '.5rem' } }, `You: #${j.me}`)); return m; }
  people() { const h = D.h; const pl = G.player; const list = [...this.remotes.values()].map(r => [r, pl ? Math.hypot(r.pos.x - pl.pos.x, r.pos.z - pl.pos.z) : 0]).sort((a, b) => a[1] - b[1]);
    const rows = list.length ? list.map(([r, d]) => h('button', { class: 'mpxRow', 'data-player': r.id, onclick: () => { m.close(); this.profile(r.id); } }, h('b', {}, (r.s.owner ? '👑 ' : '') + (r.s.ap && r.s.ap.rogue ? '🗡 ' : '') + r.s.name), h('span', {}, `Lv ${r.s.lvl || 1} · ${r.s.rank || ''} · 🔄 ${D.rebLabel ? D.rebLabel(r.s.reb) : 'F'}`), h('small', {}, `${Math.round(d)} m`))) : [h('p', { class: 'muted' }, this.ok ? 'Nobody else is in this village right now. Players in other villages show up when you travel there.' : 'Not connected to the game server right now.')];
    const m = modal('mpPeoplePanel', `Players here · ${this.online || 0} online`, ...rows, this.party ? h('p', { class: 'muted' }, `You are in a party of ${this.party.members.length}. Party kills near each other count for everyone (missions, bounties, half XP).`) : h('p', { class: 'muted' }, 'Tap a player to see their profile, challenge them to a duel or invite them to a party. You can also tap or click a player in the world.'),
      h('div', { class: 'row' }, h('button', { class: 'btn small', id: 'mpCloudBtn', onclick: () => { m.close(); openCloud(); } }, '☁ Cloud Save'))); }
  async profile(id) { const h = D.h; const rm = this.remotes.get(id); const j = await api('/mp/profile', { target: id }); if (j.error) { toast(j.error, 'warn'); return; } const p = j.p; const pv = p.pvp || {};
    const pg = p.pg || {}; const inParty = this.party && this.party.members.some(m => m.id === id);
    const vname = { leaf: 'Hidden Leaf', sand: 'Hidden Sand', mist: 'Hidden Mist', cloud: 'Hidden Cloud', stone: 'Hidden Stone' }[p.village] || p.village;
    const st = (k, v) => h('div', { class: 'mpxSt' }, h('small', {}, k), h('b', {}, v));
    const m = modal('mpProfileCard', 'Shinobi profile', h('div', { class: 'mpxPfHead' }, h('div', { class: 'crest' }, (p.owner ? '👑' : '忍')), h('div', {}, h('b', { class: 'nm' }, p.name), p.title ? h('span', { class: 'tt' }, `« ${p.title} »`) : null, p.owner ? h('span', { class: 'own' }, 'Game owner') : null)),
      h('div', { class: 'mpxGrid' }, st('Village', vname), st('Clan', p.clan + (pg.cm > 1 ? ` · Mastery ${pg.cm}` : '') + (pg.aw ? ' ⚡' : '')), st('Rank', p.rank || '—'), st('Level', String(p.lvl || 1)), st('Achievements', `${p.ach}${p.achN ? ' / ' + p.achN : ''}`), st('Duels', `${pv.w || 0}W · ${pv.l || 0}L${pv.d ? ' · ' + pv.d + 'D' : ''}`)),
      h('div', { class: 'mpxTitles' }, h('small', {}, `Titles (${(p.titles || []).length})`), ...((p.titles || []).length ? p.titles.map(t => h('span', { class: 'chip' }, t)) : [h('span', { class: 'muted' }, 'No titles yet')])),
      id === this.id ? null : h('div', { class: 'row' }, p.v2 ? h('button', { class: 'btn small primary', id: 'mpDuelBtn', onclick: () => this.op('/mp/duel', { op: 'invite', target: id }).then(r => { if (!r.error) { m.close(); toast(`⚔ Duel invite sent to ${p.name}`); } }) }, '⚔ Duel') : null,
        p.v2 && !inParty ? h('button', { class: 'btn small', id: 'mpPartyBtn', onclick: () => this.op('/mp/party', { op: 'invite', target: id }).then(r => { if (!r.error) { m.close(); toast(`👥 Party invite sent to ${p.name}`); } }) }, '👥 Invite to party') : null,
        inParty && this.party.leader === this.id ? h('button', { class: 'btn small', onclick: () => this.op('/mp/party', { op: 'kick', target: id }).then(() => m.close()) }, 'Remove from party') : null,
        !p.v2 ? h('p', { class: 'muted' }, 'This player is on an older version of the game, so duels and parties with them unlock once they refresh.') : null)); }
  pick() { // tap / click another player in the world to open their profile
    const cv = G.renderer && G.renderer.domElement; if (!cv) return; let down = null;
    const hit = (x, y) => { const r = cv.getBoundingClientRect(); let best = null, bd = 46; for (const rm of this.remotes.values()) { const p = rm.pos.clone(); p.y += 1.1; p.project(G.camera); if (p.z > 1) continue; const sx = r.left + (p.x + 1) / 2 * r.width, sy = r.top + (1 - p.y) / 2 * r.height; const d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; best = rm; } } return best; };
    addEventListener('pointerdown', e => { down = null; if (e.target !== cv || document.pointerLockElement === cv || !window.SL || !window.SL.playing) return; const rm = hit(e.clientX, e.clientY); if (rm) { down = { rm, x: e.clientX, y: e.clientY, t: performance.now() }; if (e.pointerType === 'mouse') this.block = true; } }, true);
    addEventListener('mousedown', e => { if (this.block && e.target === cv) { e.stopImmediatePropagation(); this.block = false; } }, true);
    addEventListener('pointerup', e => { const d = down; down = null; this.block = false; if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14 || performance.now() - d.t > 600) return; this.profile(d.rm.id); }, true); }
  update(dt) {
    const playing = !!(window.SL && window.SL.playing && G.player);
    if (!playing) { if (this.ui) for (const k of ['root', 'party', 'duel', 'inv']) this.ui[k].style.display = 'none'; return; }
    this.ensureUi(); for (const k of ['root', 'party', 'duel', 'inv']) this.ui[k].style.display = '';
    if ((this.ft = (this.ft || 0) - dt) <= 0) { this.ft = 0.4; this.fadeTick(); }
    this.timer -= dt; if (this.timer <= 0 && !this.busy) { this.timer = this.ok === false ? 3 : 0.15; this.lastSyncAt = performance.now(); this.sync().then(() => { this.lastSyncAt = performance.now(); }); }
    for (const rm of this.remotes.values()) rm.update(dt);
    if (this.duel && (this.duel.state === 'fight' || this.duel.state === 'count')) this.renderHud();
    const label = this.ok === false ? '🌐 offline (solo)' : this.ok ? `🌐 ${this.online} online${this.owner ? ' · 👑 Owner' : ''}` : '🌐 connecting…';
    if (this.ui.badge.textContent !== label) this.ui.badge.textContent = label;
    this.cloudT -= dt; if (this.cloudT <= 0) { this.cloudT = 90; autoPush(); } }
  clear() { this.dropFoe(); for (const rm of this.remotes.values()) rm.remove(); this.remotes.clear(); }
}

// ---------- cloud saves ----------
const CK = 'shinobi_cloud_v1'; // {code, dev, at:{slot: cloud savedAt last seen}}
const cget = () => { try { return JSON.parse(LS(CK) || 'null'); } catch (e) { return null; } };
const cset = v => LS(CK, v ? JSON.stringify(v) : null);
async function pack(s) { try { if (window.CompressionStream) { const b = await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(); let bin = ''; const u = new Uint8Array(b); for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return 'gz:' + btoa(bin); } } catch (e) {} return 'js:' + s; }
async function unpack(d) { if (d.startsWith('js:')) return d.slice(3); if (d.startsWith('gz:')) { const bin = atob(d.slice(3)); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); } throw new Error('bad data'); }
const localSave = i => { const raw = LS(D.slotKey(i)); if (!raw) return null; try { const p = JSON.parse(raw); return p && p.version === 1 && D.CLANS[p.clan] ? { raw, p } : null; } catch (e) { return null; } };
const metaFor = p => ({ name: fullName(p), lvl: p.level, clan: (D.CLANS[p.clan] || {}).name || p.clan, rank: D.rankOf(p), at: p.savedAt || 0 });
async function push(i, force) { const c = cget(); const l = localSave(i); if (!c || !l) return { error: 'Nothing to upload' }; const data = await pack(l.raw);
  const j = await api('/mp/cloud', { op: 'push', code: c.code, dev: c.dev, slot: i, data, meta: metaFor(l.p), base: (c.at || {})[i] || 0, force: !!force });
  if (j.ok) { const n = cget() || c; n.at = n.at || {}; n.at[i] = l.p.savedAt || 0; n.meta = j.slots; cset(n); } return j; }
async function pull(i) { const c = cget(); if (!c) return { error: 'Not linked' }; const j = await api('/mp/cloud', { op: 'pull', code: c.code, dev: c.dev, slot: i }); if (!j.ok) return j;
  let raw; try { raw = await unpack(j.data); const p = JSON.parse(raw); if (!(p && p.version === 1 && D.CLANS[p.clan])) throw 0; } catch (e) { return { error: 'That cloud save could not be read' }; }
  const key = D.slotKey(i); const old = LS(key); if (old) LS(key + '_bak', old); LS(key, raw); const n = cget() || c; n.at = n.at || {}; n.at[i] = j.meta.at || 0; cset(n); return { ok: true }; }
let pushing = false;
async function autoPush() { const c = cget(); const app = window.SL; if (!c || pushing || !app || !app.playing) return; const i = D.currentSlot(); const l = localSave(i); if (!l || (l.p.savedAt || 0) <= ((c.at || {})[i] || 0)) return;
  pushing = true; const j = await push(i); pushing = false; if (j.status === 409 && !autoPush.warned) { autoPush.warned = true; toast('☁ The cloud copy of this slot is newer. Open Cloud Save (👥 → ☁) to choose which to keep.', 'warn'); } }
export function openCloud(onClose) { css(); const h = D.h; const c = cget();
  const msg = h('p', { class: 'mpxMsg', id: 'cloudMsg', role: 'status' }); const say = (t, bad) => { msg.textContent = t; msg.classList.toggle('bad', !!bad); };
  const pinIn = (id, ph) => h('input', { id, type: 'password', inputmode: 'numeric', maxlength: '8', placeholder: ph, autocomplete: 'off', class: 'mpxIn' });
  if (!c) { const p1 = pinIn('cloudPin1', 'PIN (4-8 digits)'), p2 = pinIn('cloudPin2', 'PIN again'), code = h('input', { id: 'cloudCode', class: 'mpxIn', placeholder: 'SL-XXXX-XXXX', maxlength: '14', autocomplete: 'off', autocapitalize: 'characters' }), p3 = pinIn('cloudPin3', 'PIN');
    const m = modal('cloudPanel', '☁ Cloud Save', h('p', {}, 'Play on any device. Your save slots get a cloud code and a PIN: no email, no password. Write the code down, you need it (plus the PIN) on your other device.'),
      h('div', { class: 'mpxSec' }, h('b', {}, 'New cloud save'), p1, p2, h('button', { class: 'btn small primary', id: 'cloudCreate', onclick: async () => { if (!/^\d{4,8}$/.test(p1.value)) return say('The PIN has to be 4 to 8 digits', true); if (p1.value !== p2.value) return say('The two PINs do not match', true); say('Creating…');
        const j = await api('/mp/cloud', { op: 'create', pin: p1.value }); if (!j.ok) return say(j.error, true); cset({ code: j.code, dev: j.dev, at: {} }); for (let i = 0; i < D.SLOT_COUNT; i++) if (localSave(i)) await push(i); m.onclose = null; m.close(); openCloud(onClose); } }, 'Create + upload my slots')),
      h('div', { class: 'mpxSec' }, h('b', {}, 'Already have a cloud code?'), code, p3, h('button', { class: 'btn small', id: 'cloudLink', onclick: async () => { say('Checking…'); const j = await api('/mp/cloud', { op: 'link', code: code.value, pin: p3.value }); if (!j.ok) return say(j.error, true); cset({ code: j.code, dev: j.dev, at: {} }); m.onclose = null; m.close(); openCloud(onClose); } }, 'Use it on this device')), msg);
    m.onclose = onClose; return m; }
  const list = h('div', { class: 'mpxSlots', id: 'cloudSlots' });
  const m = modal('cloudPanel', '☁ Cloud Save', h('div', { class: 'mpxCode' }, h('small', {}, 'Your cloud code (write it down, keep your PIN secret)'), h('b', { id: 'cloudCodeShow' }, c.code)), list, msg,
    h('div', { class: 'row' }, h('button', { class: 'btn small primary', id: 'cloudSyncAll', onclick: () => syncAll() }, '⇅ Sync all slots'), h('button', { class: 'btn small', id: 'cloudUnlink', onclick: () => ask('Unlink this device? Your cloud saves stay in the cloud; you can link again with the code and PIN.', async () => { await api('/mp/cloud', { op: 'unlink', code: c.code, dev: c.dev }); cset(null); m.onclose = null; m.close(); openCloud(onClose); }, null, 'Unlink') }, 'Unlink this device')));
  m.onclose = onClose; let meta = {};
  const conflict = (i, l, cl, then) => { const ln = l.p.savedAt || 0, cn = cl.at || 0; const newer = cn > ln ? 'cloud copy' : 'copy on this device';
    ask(`Slot ${i + 1}: the ${newer} is newer.\nThis device: ${fullName(l.p)} · Lv ${l.p.level} · saved ${ago(ln)}\nCloud: ${cl.name} · Lv ${cl.lvl} · saved ${ago(cn)}\nWhich one do you want to keep?`, () => then('cloud'), () => then('local'), 'Use cloud', 'Keep this device'); };
  const act = async (i, how, force) => { if (how === 'down' && !force) { const l = localSave(i), cl = meta[i]; if (l && cl && (l.p.savedAt || 0) > (cl.at || 0)) { conflict(i, l, cl, w => w === 'local' ? say(`Kept this device's slot ${i + 1}`) : act(i, 'down', true)); return false; } } say('Working…'); const j = how === 'up' ? await push(i, force) : await pull(i); if (j.status === 409) { const l = localSave(i); conflict(i, l, j.cloud, w => w === 'local' ? act(i, 'up', true) : act(i, 'down')); return false; }
    if (j.error) { say(j.error, true); return false; } say(how === 'up' ? `Slot ${i + 1} uploaded ✓` : `Slot ${i + 1} downloaded to this device ✓`);
    const app = window.SL; if (how !== 'up' && app && app.playing && i === D.currentSlot() && app.reloadSave) { m.onclose = null; m.close(); app.reloadSave(); return true; } await refresh(); return true; };
  async function syncAll() { for (let i = 0; i < D.SLOT_COUNT; i++) { const l = localSave(i), cl = meta[i]; if (l && !cl) await act(i, 'up'); else if (!l && cl) await act(i, 'down'); else if (l && cl && (l.p.savedAt || 0) !== (cl.at || 0)) { await new Promise(res => conflict(i, l, cl, async w => { await (w === 'local' ? act(i, 'up', true) : act(i, 'down')); res(); })); if (!document.getElementById('cloudPanel')) return; } } say('All slots are in sync ✓'); }
  async function refresh() { const j = await api('/mp/cloud', { op: 'meta', code: c.code, dev: c.dev }); if (!j.ok) { say(j.error, true); if (j.status === 403) { cset(null); } return; } meta = j.slots || {}; list.replaceChildren();
    list.append(h('small', { class: 'muted' }, `Cloud storage: ${Math.round(j.bytes / 1024)} KB of 200 KB`));
    for (let i = 0; i < D.SLOT_COUNT; i++) { const l = localSave(i), cl = meta[i]; const ln = l ? l.p.savedAt || 0 : 0, cn = cl ? cl.at || 0 : 0;
      const side = (k, o, t, newer) => h('div', { class: 'cs' + (newer ? ' newer' : '') }, h('small', {}, k + (newer ? ' · newer' : '')), o ? h('b', {}, `${o.name} · Lv ${o.lvl}`) : h('b', { class: 'muted' }, 'Empty'), o ? h('span', {}, 'saved ' + ago(t)) : null);
      list.append(h('div', { class: 'mpxSlot', 'data-cslot': i }, h('b', { class: 'num' }, i + 1), side('This device', l && { name: fullName(l.p), lvl: l.p.level }, ln, l && cl && ln > cn), side('Cloud', cl, cn, l && cl && cn > ln),
        h('div', { class: 'act' }, h('button', { class: 'btn small', 'data-up': i, disabled: !l, onclick: () => act(i, 'up') }, '⬆'), h('button', { class: 'btn small', 'data-down': i, disabled: !cl, onclick: () => act(i, 'down') }, '⬇')))); } }
  refresh(); return m; }

// ---------- owner tools (God Mode → Online) ----------
export function adminView(el, getCode) { css(); const h = D.h; const code = () => getCode() || (document.getElementById('adMpCode') || {}).value || '';
  const out = h('div', { id: 'adMpOut' }); const msg = h('p', { class: 'mpxMsg', id: 'adMpMsg' }); const say = (t, bad) => { msg.textContent = t; msg.classList.toggle('bad', !!bad); };
  const call = async (op, x = {}) => { const c = code(); if (!c) { say('Type the owner code first', true); return null; } const j = await api('/mp/admin', { ownerCode: c, op, ...x }); if (j.error) { say(j.error, true); return null; } try { sessionStorage.setItem('shinobi_owner_code_session', c); } catch (e) {} return j; };
  const card = (t, ...k) => h('div', { class: 'adCard' }, h('h3', {}, t), ...k);
  // v1.123.2t edit another player's character (Trae, Nov 12): whitelisted commands go through the server and run on that player's game
  const editor = (p, host) => { const old = host.querySelector('.adEdit'); if (old) { old.remove(); return; } const st = p.st || {};
    const box = h('div', { class: 'adEdit adCard', style: 'margin:6px 0 10px;padding:10px' }); const res = h('small', { class: 'muted' }, 'Edits apply on their next sync (about a second).');
    const send = async (cmd) => { const j2 = await call('edit', { target: p.id, cmd }); if (j2) { res.textContent = 'Sent to ' + p.name + ': ' + cmd; say('Edit sent to ' + p.name + ' · tap the refresh button to see their new stats'); } };
    const statRow = (label, key, val) => { const inp = h('input', { class: 'mpxIn', type: 'number', value: val ?? '', style: 'width:110px', 'data-st': key }); return h('div', { class: 'adMpRow' }, h('b', {}, label), inp, h('button', { class: 'btn small', 'data-set': key, onclick: () => { if (inp.value === '') return; send(`/setstat ${key} ${inp.value}`); } }, 'Set')); };
    const ci = h('input', { class: 'mpxIn', placeholder: '/giveitem ramen 5 · /givejutsu all · /givespin 10', autocomplete: 'off', 'data-cmd': p.id, style: 'flex:1;min-width:160px' });
    box.append(h('h3', {}, '✏️ Edit ' + p.name),
      statRow('Strength', 'str', st.str), statRow('Chakra', 'chk', st.chk), statRow('Agility', 'agi', st.agi), statRow('Vitality', 'vit', st.vit), statRow('Level', 'level', p.lvl), statRow('Stat points', 'points', st.pts), statRow('Ryo', 'ryo', st.ryo), statRow('XP', 'xp', st.xp), statRow('Beast sync', 'sync', st.sync), (() => { const n = h('input', { class: 'mpxIn', type: 'number', min: 0, value: p.reb || 0, style: 'width:80px' }); return h('div', { class: 'adMpRow' }, h('b', {}, `Rebirth (${D.rebLabel(p.reb)})`), n, h('button', { class: 'btn small', onclick: () => send('/setrebirth ' + n.value) }, 'Set')); })(),
      (() => { const sel = h('select', { class: 'mpxIn', 'data-clan': p.id }, ...Object.entries(D.CLANS || {}).map(([k, c]) => h('option', { value: k, selected: k === st.clanId }, c.name))); return h('div', { class: 'adMpRow' }, h('b', {}, 'Clan'), sel, h('button', { class: 'btn small', 'data-setclan': 1, onclick: () => send('/setclan ' + sel.value) }, 'Set')); })(),
      (() => { const sel = h('select', { class: 'mpxIn', 'data-beast': p.id }, h('option', { value: '' }, '— none —'), ...Object.entries(D.BEASTS || {}).map(([k, b]) => h('option', { value: k, selected: k === st.beast }, b.name))); return h('div', { class: 'adMpRow' }, h('b', {}, 'Tailed beast'), sel, h('button', { class: 'btn small', 'data-setbeast': 1, onclick: () => send(sel.value ? '/givetailedbeast ' + sel.value : '/unsealbeast') }, 'Set')); })(),
      (() => { const sel = h('select', { class: 'mpxIn' }, h('option', { value: '' }, 'Follow level'), ...(D.RANKS || []).map(r => h('option', { value: r.name, selected: r.name === p.rank }, r.name))); return h('div', { class: 'adMpRow' }, h('b', {}, 'Rank'), sel, h('button', { class: 'btn small', onclick: () => send('/setrank ' + sel.value) }, 'Set')); })(),
      (() => { const el = h('select', { class: 'mpxIn' }, ...Object.entries(D.ELEMENTS || {}).map(([k, e]) => h('option', { value: k }, e.name))); const lv = h('input', { class: 'mpxIn', type: 'number', min: 1, max: 10, value: 10, style: 'width:70px' }); return h('div', { class: 'adMpRow' }, h('b', {}, 'Element mastery'), el, lv, h('button', { class: 'btn small', onclick: () => send(`/elementlv ${el.value} ${lv.value}`) }, 'Set')); })(),
      (() => { const t_ = h('input', { class: 'mpxIn', placeholder: 'Title', style: 'width:150px' }); return h('div', { class: 'adMpRow' }, h('b', {}, 'Title'), t_, h('button', { class: 'btn small', onclick: () => send('/settitle ' + t_.value) }, 'Set')); })(),
      h('div', { class: 'row', style: 'flex-wrap:wrap;gap:6px;margin:6px 0' }, h('button', { class: 'btn small', onclick: () => send('/heal') }, '❤️ Heal'), h('button', { class: 'btn small', onclick: () => send('/givespin 5') }, '🎲 +5 spins'), h('button', { class: 'btn small', onclick: () => send('/givejutsu all') }, '📜 All jutsu'), h('button', { class: 'btn small', onclick: () => send('/godmode on') }, '🛡 God mode on'), h('button', { class: 'btn small', onclick: () => send('/godmode off') }, 'God mode off')),
      h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' }, ci, h('button', { class: 'btn small', onclick: () => { const v = ci.value.trim(); if (v) send(v.startsWith('/') ? v : '/' + v); } }, 'Run')),
      h('small', { class: 'muted', style: 'display:block;margin-top:4px' }, 'Works on them: setclan, setrank, settitle, setname, setsync, trust, elementlv, unsealbeast, setstat, setlevel, setchakra, givejutsu, givebloodline, givesharingan, giverinnegan, givetailedbeast, givesagemode, givegates, giveitem, givespin, godmode, teleport, village, unlockall, heal'), res);
    host.append(box); };
  const load = async () => { say('Loading…'); const j = await call('online'); if (!j) return; say(`${j.players.length} online · ${j.duels.length} duels · ${j.parties.length} parties · ${j.cloudAccounts} cloud accounts`); out.replaceChildren(
    card('Online players', ...(j.players.length ? j.players.map(p => h('div', {}, h('div', { class: 'adMpRow' }, h('b', {}, (p.owner ? '👑 ' : '') + p.name), h('span', {}, `${p.village} · Lv ${p.lvl}${p.rank ? ' · ' + p.rank : ''}${p.party ? ' · in party' : ''}${p.duel ? ' · dueling' : ''}${p.v2 ? '' : ' · old version'}${p.wait ? ' · ' + p.wait + ' edit(s) waiting' : ''}`), p.v2 ? h('button', { class: 'btn small', 'data-edit': p.id, onclick: (e) => editor(p, e.target.parentNode.parentNode) }, '✏️ Edit') : null))) : [h('p', { class: 'muted' }, 'Nobody is online.')])),
    card('Recent edits', ...((j.log || []).filter(l => l.op === 'edit' || l.op === 'result').slice(-8).reverse().map(l => h('div', { class: 'adMpRow' }, h('span', {}, (l.op === 'edit' ? '➡ ' : '✅ ') + l.what)))), (j.log || []).some(l => l.op === 'edit' || l.op === 'result') ? null : h('p', { class: 'muted' }, 'No edits yet.')),
    (() => { const mins = h('input', { class: 'mpxIn', type: 'number', value: 5, min: 0, max: 240, style: 'width:70px', id: 'adMaintMin' }); const msgI = h('input', { class: 'mpxIn', value: 'The server is being updated', id: 'adMaintMsg', style: 'flex:1;min-width:160px' });
      const st = j.maint ? h('p', {}, '⏳ Countdown running: ' + j.maint.msg + ' · ' + Math.max(0, Math.round((j.maint.at - Date.now()) / 1000)) + 's left') : h('p', { class: 'muted' }, 'No update countdown.');
      return card('📢 Update countdown (everyone sees it)', st, h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' }, msgI, mins, h('span', {}, 'min'), h('button', { class: 'btn small', id: 'adMaintGo', onclick: async () => { if (await call('announce', { minutes: +mins.value, msg: msgI.value })) { say('Countdown sent to everyone'); load(); } } }, 'Start'), h('button', { class: 'btn small danger', onclick: async () => { if (await call('announce', { cancel: true })) { say('Countdown cancelled'); load(); } } }, 'Cancel'))); })(),
    card('Duels', ...(j.duels.length ? j.duels.map(d => h('div', { class: 'adMpRow' }, h('b', {}, `${d.a} vs ${d.b}`), h('span', {}, d.state === 'fight' ? `${d.hpA} vs ${d.hpB} HP` : d.state), d.state === 'done' ? null : h('button', { class: 'btn small danger', 'data-endduel': d.id, onclick: async () => { if (await call('endDuel', { duel: d.id })) { say('Duel ended'); load(); } } }, 'End duel'))) : [h('p', { class: 'muted' }, 'No duels right now.')])),
    card('Parties', ...(j.parties.length ? j.parties.map(p => h('div', { class: 'adMpRow' }, h('b', {}, '★ ' + p.leader), h('span', {}, p.members.join(', ')), h('button', { class: 'btn small danger', 'data-disband': p.id, onclick: async () => { if (await call('disband', { party: p.id })) { say('Party disbanded'); load(); } } }, 'Disband'))) : [h('p', { class: 'muted' }, 'No parties right now.')]))); };
  const cc = h('input', { id: 'adMpCloud', class: 'mpxIn', placeholder: 'Cloud code SL-XXXX-XXXX', autocomplete: 'off' }); const cres = h('div', { id: 'adMpCloudRes' });
  const look = async () => { const j = await call('cloudLookup', { code: cc.value }); if (!j) return; say('Found ' + j.code); cres.replaceChildren(h('p', {}, `${j.code} · made ${ago(j.created)} · ${j.devices} device(s) · ${Math.round(j.bytes / 1024)} KB${j.locked ? ' · LOCKED (wrong PINs)' : ''}`), ...Object.entries(j.slots).map(([k, s]) => h('div', { class: 'adMpRow' }, h('b', {}, `Slot ${+k + 1}`), h('span', {}, `${s.name} · Lv ${s.lvl} · ${s.clan} · saved ${ago(s.at)}`))),
    h('div', { class: 'row' }, j.locked ? h('button', { class: 'btn small', id: 'adMpUnlock', onclick: async () => { if (await call('cloudUnlock', { code: j.code })) { say('Unlocked'); look(); } } }, 'Unlock') : null, h('button', { class: 'btn small danger', id: 'adMpWipe', onclick: () => ask(`Wipe cloud save ${j.code}? Every cloud slot in it is deleted. Saves on devices stay.`, async () => { if (await call('cloudWipe', { code: j.code })) { say('Cloud save wiped'); cres.replaceChildren(); } }, null, 'Wipe it') }, 'Wipe cloud save'))); };
  el.append(card('MULTIPLAYER · OWNER', h('p', { class: 'muted' }, 'Live from the game server. Owner code needed; every action is logged on the server.'), getCode() ? null : h('input', { id: 'adMpCode', class: 'mpxIn', type: 'password', placeholder: 'Owner code', autocomplete: 'off' }), h('div', { class: 'row' }, h('button', { class: 'btn small primary', id: 'adMpLoad', onclick: load }, '↻ Online players, duels, parties')), msg), out,
    card('Cloud save lookup', cc, h('div', { class: 'row' }, h('button', { class: 'btn small', id: 'adMpLook', onclick: look }, 'Look up')), cres));
  ['keydown', 'keyup'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation())); if (getCode()) load(); }

export function boot(deps, game) { D = deps; G = game || D.game; return new MP(); }
export function init(deps) { D = deps; }

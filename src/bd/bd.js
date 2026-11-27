// v1.120.12 VILLAGE BUILDINGS (lazy chunk site/bd.js). Trae, Nov 11 12:08 PM: "make the academy building bigger so when we start new we go to
// the academy and take the exams same for the hokage office so we can actually be hokage" + 12:09 PM "the armory so we can go inside and get
// armor and the hospital so if we die we respawn there". Every village (Leaf, Sand, Mist, Cloud, Stone) gets a big Academy, a Hospital and an
// Armory (sites: bd/sites.js), and its leader tower/hall gets an office door. Doors: E / the touch Interact button. Inside is a small lit
// interior scene of its own (like the inner realm): walk, talk to the NPC, use the racks/beds/desk, leave by the exit door.
// Saves additive: p.bd = { v: 1, guide } (guide = 1: a new character is pointed at the Academy), p.kage = { village, at, title }.
import { GEAR3D_ITEMS } from '../g3d/items.js';
let T, X;
const TITLE = { leaf: 'Hokage', sand: 'Kazekage', mist: 'Mizukage', cloud: 'Raikage', stone: 'Tsuchikage' };
const KAGE = { leaf: 'Hokage Enju Haruto', sand: 'Kazekage Ishana Kurozuna', mist: 'Mizukage Kaito Amagiri', cloud: 'Raikage Goro Narukami', stone: 'Tsuchikage Sekka Iwakura' };
const VNAME = { leaf: 'Hidden Leaf', sand: 'Hidden Sand', mist: 'Hidden Mist', cloud: 'Hidden Cloud', stone: 'Hidden Stone' };
// palettes: wall, roof, trim, accent
const PAL = { leaf: [0xf1dcb6, 0xc9502c, 0x7a4426, 0x3f9a46], sand: [0xe2c48e, 0xb8663a, 0x6e4a2c, 0xd9a03a], mist: [0xb9c3c6, 0x3e5a6e, 0x2c3a44, 0x6fa0b0],
  cloud: [0xeef1f6, 0x2f56a8, 0x2a3550, 0xf2c94c], stone: [0xc9a77e, 0x7a4e2e, 0x4a3524, 0xa86b3a] };
const KIND = { academy: { name: 'Academy', icon: '🏫', sign: 'ACADEMY' }, hospital: { name: 'Hospital', icon: '🏥', sign: 'HOSPITAL' }, armory: { name: 'Armory', icon: '🛡', sign: 'ARMORY' }, kage: { name: 'Kage Office', icon: '🏯', sign: 'OFFICE' } };
// the Kage path (each with its own progress)
export const KAGE_REQ = [
  { id: 'rank', label: 'Pass the Kage Trial (rank Kage-level)', need: 6, have: p => Math.min(6, (p.exams && p.exams.passed) || 0) },
  { id: 'lvl', label: 'Reach level 30', need: 30, have: p => Math.min(30, p.level || 1) },
  { id: 'mis', label: 'Complete 30 missions', need: 30, have: p => Math.min(30, ((p.missions && p.missions.done) || []).length + (p.bd && p.bd.mis || 0)) },
  { id: 'boss', label: 'Defeat 10 bosses', need: 10, have: p => Math.min(10, p.bossKills || 0) },
  { id: 'home', label: 'Serve your home village (not rogue)', need: 1, have: (p, vid) => (p.village === vid && !p.rogue ? 1 : 0) },
];
export function kageReady(p, vid) { return KAGE_REQ.every(r => r.have(p, vid) >= r.need); }
// gear the Armory sells: Trae's 3D gear (GEAR3D_ITEMS, everything but weapons), registered into ITEMS here too so the Armory works before the lazy gear chunk lands
export function armoryStock(vid) { for (const it of GEAR3D_ITEMS) if (!X.ITEMS[it.id]) X.ITEMS[it.id] = it;
  return GEAR3D_ITEMS.filter(it => it.kind === 'equip' && it.slot !== 'weapon').sort((a, b) => (b.armor || 0) - (a.armor || 0) || a.price - b.price).map(it => ({ item: it.id, qty: 1, price: it.price || 300 })); }
const healCost = (pl) => Math.max(20, Math.round((pl.maxHp - pl.hp) * 0.5));

export function create(game, deps) { X = deps; T = deps.THREE; return new BD(game); }

class BD {
  constructor(game) { this.g = game; this.built = {}; this.doors = []; this.root = null; this.tk = 0; this.guideEl = null; this.duel = null; this.room = null;
    X.bus.on('mission', (e) => { const p = this.p; if (!p || !e || e.type !== 'complete') return; p.bd = p.bd || { v: 1 }; p.bd.mis = (p.bd.mis || 0); // missions done (repeatables count too)
      if (e.mission && e.mission.repeat) p.bd.mis++; if (p.kage && e.mission && e.mission.ryo && (!e.mission.village || e.mission.village === p.kage.village)) { const b = Math.round(e.mission.ryo * 0.25); p.ryo += b; X.bus.emit('ryo'); X.bus.emit('toast', { text: `🏯 ${p.kage.title} bonus: +${b} ryo`, kind: 'good' }); } });
    this.sceneBuilt(); }
  get p() { return this.g.profile; }
  get app() { return window.SL; }
  sceneBuilt() { if (this.root && this.root.parent) this.root.parent.remove(this.root); this.root = new T.Group(); this.root.name = 'bd'; this.g.scene.add(this.root); this.built = {}; this.doors = []; this.guided = false; }
  // ---------- exteriors ----------
  ensure(vid) { if (this.built[vid]) return; this.built[vid] = 1; const pal = PAL[vid];
    for (const k of ['academy', 'hospital', 'armory', 'kage']) { const s = X.bdSite(vid, k); if (!s) continue; try { if (k === 'kage') this.office(s, pal); else this.house(s, pal); } catch (e) { console.warn('bd build', vid, k, e); } this.doors.push(s); } }
  house(s, pal) { const g = new T.Group(); const y0 = X.groundAt(s.x, s.z); g.position.set(s.x, y0, s.z); g.rotation.y = s.yaw; const parts = [];
    const M = new Map(); const mat = (c, o) => { const key = c + (o ? 'e' : ''); if (!M.has(key)) M.set(key, X.toon(c, o || {})); return M.get(key); };
    const box = (x, y, z, w, hh, d, c, o) => parts.push([new T.BoxGeometry(w, hh, d), mat(c, o), x, y + hh / 2, z, 0]);
    const cyl = (x, y, z, r0, r1, hh, c, seg = 8, ry = 0) => parts.push([new T.CylinderGeometry(r1, r0, hh, seg), mat(c), x, y + hh / 2, z, ry]);
    const [wall, roof, trim, acc] = pal; const W = s.w, D = s.d; const big = s.k === 'academy'; const H = big ? (W >= 26 ? 11 : 9.5) : s.k === 'hospital' ? 8 : 6.5; const fl = big || s.k === 'hospital' ? 2 : 1;
    box(0, -2.2, 0, W + 1.6, 2.6, D + 1.6, 0x8d8576); box(0, 0.3, D / 2 + 1.6, W * 0.5, 0.15, 3.2, 0x9c9486); // plinth + front steps
    for (let i = 0; i < fl; i++) { const fw = W - i * 1.6, fd = D - i * 1.2, fh = H / fl; box(0, 0.4 + i * fh, 0, fw, fh, fd, wall); box(0, 0.4 + (i + 1) * fh - 0.1, 0, fw + 1.4, 0.45, fd + 1.4, roof);
      for (let k = -3; k <= 3; k++) { if (Math.abs(k) * 2.6 > fw / 2 - 1.4 || (i === 0 && k === 0)) continue; box(k * 2.8, 0.4 + i * fh + fh * 0.38, fd / 2 + 0.01, 1.3, 1.4, 0.12, 0x2a3040); box(k * 2.8, 0.4 + i * fh + fh * 0.38 - 0.15, fd / 2 + 0.12, 1.6, 0.18, 0.3, trim); }
      for (const sx of [-1, 1]) box(sx * (fw / 2 - 0.25), 0.4 + i * fh, fd / 2 + 0.05, 0.5, fh, 0.5, trim); }
    const top = 0.4 + H, tw = W - (fl - 1) * 1.6, td = D - (fl - 1) * 1.2;
    if (vidStyle(s.vid) === 'dome') { parts.push([new T.SphereGeometry(Math.min(tw, td) * 0.48, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(roof), 0, top + 0.3, 0, 0]); }
    else { const rg = new T.ConeGeometry(Math.max(tw, td) * 0.74, Math.max(2.4, tw * 0.22), 4); rg.rotateY(Math.PI / 4); rg.scale(tw / Math.max(tw, td), 1, td / Math.max(tw, td)); parts.push([rg, mat(roof), 0, top + Math.max(2.4, tw * 0.22) / 2 + 0.3, 0, 0]); }
    // door: frame + warm glowing panel + lanterns
    box(0, 0.4, D / 2 + 0.06, 3.6, 3.6, 0.3, trim); box(0, 0.4, D / 2 + 0.2, 2.4, 2.9, 0.1, 0xffc46a, { emissive: 0x9a5a10 }); box(0, 3.95, D / 2 + 0.5, 4.8, 0.3, 1.4, roof);
    for (const sx of [-2.4, 2.4]) { cyl(sx, 0.4, D / 2 + 0.9, 0.08, 0.08, 2.6, 0x3a2a20, 6); box(sx, 3.0, D / 2 + 0.9, 0.5, 0.6, 0.5, 0xffd27a, { emissive: 0xc07020 }); }
    if (big) { // bell tower + a training yard ring of posts beside the door
      box(0, top, -D * 0.18, 4.2, 4.6, 4.2, wall); box(0, top + 4.6, -D * 0.18, 5.4, 0.4, 5.4, roof); parts.push([new T.ConeGeometry(3.6, 2.6, 4).rotateY(Math.PI / 4), mat(roof), 0, top + 6.3, -D * 0.18, 0]);
      parts.push([new T.TorusGeometry(0.7, 0.14, 6, 16), mat(0xd6aa5a, 1), 0, top + 2.6, -D * 0.18 + 2.12, 0]);
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) cyl(sx * (W / 2 - 2 - k * 2.2), 0.4, D / 2 + 3.6, 0.12, 0.12, 1.4, trim, 6); }
    if (s.k === 'hospital') { const sw = Math.min(W * 0.55, 9), cy = 0.4 + H / fl + 0.95; for (const sx of [-1, 1]) for (const [w, hh] of [[0.5, 2.2], [2.2, 0.5]]) box(sx * (sw / 2 + 1.7), cy - hh / 2, D / 2 - 0.4 + 0.75, w, hh, 0.12, 0xd83030, { emissive: 0x501010 }); } // red crosses either side of the sign, never over the letters
    if (s.k === 'armory') { for (const sx of [-1, 1]) { box(sx * (W / 2 - 1.6), 0.4, D / 2 + 1.4, 2.2, 1.6, 0.4, 0x4a3524); for (let k = 0; k < 3; k++) cyl(sx * (W / 2 - 2.3) + k * 0.6, 0.6, D / 2 + 1.2, 0.04, 0.04, 2, 0xb8bcc4, 5); } }
    // merge per material (one draw call each), then the signs
    const byM = new Map(); const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(1, 1, 1), pv = new T.Vector3();
    for (const [geo, m, x, y, z, ry] of parts) { m4.compose(pv.set(x, y, z), q.setFromEuler(e.set(0, ry, 0)), sc); const gg = geo.index ? geo.toNonIndexed() : geo; gg.applyMatrix4(m4); for (const k of Object.keys(gg.attributes)) if (k !== 'position' && k !== 'normal') gg.deleteAttribute(k); if (!byM.has(m)) byM.set(m, []); byM.get(m).push(gg); }
    for (const [m, gs] of byM) { const mg = X.mergeGeometries(gs); if (!mg) continue; const mesh = new T.Mesh(mg, m); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); }
    const sg = sign(KIND[s.k].sign, { bg: s.k === 'hospital' ? '#2a5a3a' : s.k === 'armory' ? '#3a2a20' : '#7a1c1c', w: 512, h: 112, font: 'bold 74px serif' }); sg.scale.set(Math.min(W * 0.55, 9), Math.min(W * 0.55, 9) * 0.22, 1); sg.position.set(0, 0.4 + H / fl + 0.95, D / 2 + 0.2); g.add(sg);
    this.root.add(g); X.addBoxCollider(s.x, s.z, W / 2 + 0.6, D / 2 + 0.6, s.yaw); s.g = g; }
  office(s, pal) { const g = new T.Group(); g.position.set(s.door[0], X.groundAt(s.door[0], s.door[1]), s.door[1]); g.rotation.y = s.yaw; const tr = X.toon(pal[2]);
    const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    add(new T.BoxGeometry(4.2, 4.2, 0.4), tr, 0, 2.1, 0.1); add(new T.BoxGeometry(2.8, 3.3, 0.12), X.toon(0xffc46a, { emissive: 0xb06a10 }), 0, 1.75, 0.34); add(new T.BoxGeometry(5.4, 0.35, 1.6), X.toon(pal[1]), 0, 4.35, 0.5);
    const sg = sign((TITLE[s.vid] || 'Kage').toUpperCase() + ' OFFICE', { bg: '#4a1010', w: 512, h: 96, font: 'bold 54px serif' }); sg.scale.set(5, 0.95, 1); sg.position.set(0, 5.1, 0.6); g.add(sg); this.root.add(g); s.g = g; }
  // ---------- per frame ----------
  update(dt) { const pl = this.g.player, p = this.p; if (!pl || !p) return; this.tk += dt;
    if (this.tk > 0.5) { this.tk = 0; for (const vid of Object.keys(TITLE)) { const s = X.bdSite(vid, 'academy'); if (Math.hypot(pl.pos.x - s.x, pl.pos.z - s.z) < 520) this.ensure(vid); } this.guide(); }
    if (this.duel) this.updDuel(dt, pl); }
  interactTarget(pl, bd) { let best = null; for (const s of this.doors) { const d = Math.hypot(pl.pos.x - s.out[0], pl.pos.z - s.out[1]); if (d < 3.4 && d < bd) { bd = d; const nm = s.k === 'kage' ? `${TITLE[s.vid]} Office` : KIND[s.k].name;
      best = { bd: true, type: 'bd', label: `Enter ${nm}`, touchLabel: 'Enter', icon: '🚪', site: s }; } } return best; }
  interact(t) { if (t && t.site) this.enter(t.site); return t; }
  // ---------- new character: go to the Academy ----------
  guide() { const p = this.p; if (!p) return; if (!p.bd) { const fresh = (p.level || 1) <= 1 && (p.playSeconds || 0) < 120 && !((p.exams && p.exams.passed) > 0) && Date.now() - (p.created || 0) < 15 * 60e3; p.bd = { v: 1, guide: fresh ? 1 : 0 }; }
    const s = X.bdSite(p.village in TITLE ? p.village : 'leaf', 'academy');
    if (p.bd.guide && !this.guided) { this.guided = true; p.ow = p.ow || { v: 1 }; p.ow.wp = [s.out[0], s.out[1]]; p.ow.wpId = 'bd_academy'; X.bus.emit('toast', { text: '🏫 Go to the Academy: your instructor is waiting to start your Genin Exam', kind: 'good' }); }
    const want = !!p.bd.guide && !(this.app && this.app.inside && this.app.inside.active);
    if (want && !this.guideEl) { this.guideEl = X.h('div', { class: 'bdGuide', id: 'bdGuide' }, '🎯 Go to the Academy'); document.body.append(this.guideEl); }
    if (!want && this.guideEl) { this.guideEl.remove(); this.guideEl = null; }
    if (this.guideEl) { const pl = this.g.player; const d = Math.round(Math.hypot(pl.pos.x - s.out[0], pl.pos.z - s.out[1])); this.guideEl.textContent = `🎯 Go to the Academy · ${d} m`; } }
  // ---------- respawn ----------
  woke(s) { fade(900); setTimeout(() => X.bus.emit('toast', { text: `🏥 You wake up at the ${VNAME[s.vid]} Hospital. The medic inside can patch you up.`, kind: 'good' }), 500); if (this.duel) this.endDuel(false); }
  // ---------- interiors ----------
  enter(s) { const app = this.app; if (!app || (app.inside && app.inside.active)) return; if (!this.room) this.room = new Room(this); this.room.open(s); }
  // ---------- the Kage challenge ----------
  startDuel(vid) { const p = this.p, pl = this.g.player, s = X.bdSite(vid, 'kage'); if (!p || !pl || this.duel || !kageReady(p, vid)) return; const at = [s.out[0] + Math.sin(s.yaw) * 6, s.out[1] + Math.cos(s.yaw) * 6];
    const e = new X.Enemy(this.g, { kind: 'rogue', home: new T.Vector3(at[0], 0, at[1]), level: Math.max(32, (p.level || 1) + 2), outline: this.g.quality === 'high' }); e.adminSpawn = true; e.bdKage = vid; e.name = KAGE[vid];
    e.maxHp = e.hp = Math.round(e.maxHp * 9); e.dmg *= 1.6; e.aggro = true; if (e.tag && e.tag.parent) e.tag.parent.remove(e.tag); e.tag = X.textSprite(`🏯 ${KAGE[vid]} · Kage challenge`, { color: '#ffd27a', size: 30 }); e.tag.position.y = 2.5; e.model.root.add(e.tag);
    this.g.enemies.push(e); this.duel = { e, vid, at, t: 0 }; X.sfx.boss(); X.bus.emit('toast', { text: `⚔ ${KAGE[vid]}: "Show me you can carry this village." Bring them to a quarter of their strength.`, kind: 'warn' }); }
  updDuel(dt, pl) { const d = this.duel; d.t += dt; const e = d.e; if (e.dead || e.hp <= e.maxHp * 0.25) return this.endDuel(true); if (pl.dead) return this.endDuel(false);
    if (Math.hypot(pl.pos.x - d.at[0], pl.pos.z - d.at[1]) > 70) { X.bus.emit('toast', { text: 'You left the challenge. Come back to the office when you are ready.', kind: 'warn' }); this.endDuel(false); } }
  endDuel(won) { const d = this.duel; if (!d) return; this.duel = null; const e = d.e; if (!e.dead) { e.dead = true; e.deadT = 99; try { e.remove(); } catch (er) {} const i = this.g.enemies.indexOf(e); if (i >= 0) this.g.enemies.splice(i, 1); }
    if (won) this.crown(d.vid); }
  crown(vid) { const p = this.p; if (!p || p.kage) return; const title = TITLE[vid]; p.kage = { village: vid, at: Date.now(), title, prevCloak: (p.appearance && p.appearance.cloak) || null };
    p.title = title; p.titlesOwned = p.titlesOwned || []; if (!p.titlesOwned.includes(title)) p.titlesOwned.push(title); if (p.appearance) p.appearance.cloak = 'kage'; this.relook(); X.S.save(p); ceremony(p, vid); }
  relook() { const g = this.g, pl = g.player, p = this.p; if (!pl || !p) return; try { const old = pl.model; const nm = X.buildCharacter({ ...p.appearance, village: p.village, clanCol: (X.CLANS[p.clan] || {}).color }, { outline: g.quality === 'high' });
    nm.root.position.copy(old.root.position); nm.root.rotation.copy(old.root.rotation); const par = old.root.parent || g.scene; for (const c of [...old.root.children]) if (c.isSprite) nm.root.add(c); par.remove(old.root); par.add(nm.root); pl.model = nm; } catch (e) { console.warn('bd relook', e); } }
}
function vidStyle(vid) { return vid === 'sand' ? 'dome' : 'hip'; }
function canvasTex(text, { fg = '#fff3d6', bg = '#7a1c1c', w = 512, h = 112, font = 'bold 70px serif', border = '#d6aa5a' } = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function sign(text, o) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: canvasTex(text, o) })); return m; }
function fade(ms = 700) { let f = document.getElementById('bdFade'); if (!f) { f = X.h('div', { id: 'bdFade', class: 'bdFade' }); document.body.append(f); } f.classList.add('on'); setTimeout(() => f.classList.remove('on'), ms); }
function ceremony(p, vid) { const app = window.SL; X.sfx.rankup(); setTimeout(() => X.sfx.levelup(), 700); const el = X.h('div', { class: 'bdCrown', id: 'bdCrown' }, X.h('div', { class: 'bdRays' }), X.h('div', { class: 'bdCard' }, X.h('small', {}, `The ${VNAME[vid]} Village`), X.h('h1', {}, `${p.name}`), X.h('h2', {}, `is named ${TITLE[vid]}`),
  X.h('p', {}, `The robe is yours. Your village's mission board pays you 25% more, and your village's Armory and Hospital give you 15% off.`), X.h('button', { class: 'btn primary', id: 'bdCrownOk', onclick: () => el.remove() }, `Serve the ${VNAME[vid]}`)));
  for (let i = 0; i < 46; i++) { const c = X.h('i', { class: 'bdConf' }); c.style.left = (Math.random() * 100) + '%'; c.style.animationDelay = (Math.random() * 1.6) + 's'; c.style.background = ['#ffd27a', '#ff6a3a', '#fff3d6', '#7fd36a'][i % 4]; el.append(c); }
  document.body.append(el); X.bus.emit('toast', { text: `🏯 You are the ${TITLE[vid]}!`, kind: 'good' }); if (app && app.autosave) app.autosave(); }

// ---------- the interior scene ----------
const ROOM = { academy: [26, 18, 6], kage: [16, 14, 6.5], armory: [18, 13, 5.2], hospital: [22, 14, 5.2] };
class Room {
  constructor(bd) { this.bd = bd; this.active = false; this.pos = new T.Vector3(); this.yaw = Math.PI; this.camYaw = 0; this.speed = 0; this.t = 0; this.scene = null; this.cam = new T.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 200); this.items = []; this.npc = null;
    this.info = X.h('div', { class: 'bdInfo', id: 'bdInfo' }); }
  get app() { return window.SL; }
  build(s) { const sc = new T.Scene(); const [W, D, H] = ROOM[s.k]; const pal = PAL[s.vid]; this.W = W; this.D = D; sc.background = new T.Color(0x1a1612);
    sc.add(new T.HemisphereLight(0xfff1dc, 0x4a3a2a, 1.25)); for (const [x, z] of [[-W / 4, -D / 4], [W / 4, -D / 4], [0, D / 4]]) { const L = new T.PointLight(0xffd9a0, 26, W * 1.4, 1.3); L.position.set(x, H - 0.6, z); sc.add(L); const bulb = new T.Mesh(new T.SphereGeometry(0.28, 10, 8), X.basic(0xfff0c8)); bulb.position.copy(L.position); sc.add(bulb); }
    const add = (geo, c, x, y, z, o, ry = 0) => { const m = new T.Mesh(geo, typeof c === 'number' ? X.toon(c, o || {}) : c); m.position.set(x, y, z); m.rotation.y = ry; sc.add(m); return m; };
    const B = (w, h, d) => new T.BoxGeometry(w, h, d);
    add(B(W, 0.2, D), s.k === 'hospital' ? 0xd9d6cc : 0x8a6440, 0, -0.1, 0); add(B(W, 0.2, D), 0x3a2a20, 0, H + 0.1, 0);
    for (const [x, z, w, d] of [[0, -D / 2, W, 0.3], [0, D / 2, W, 0.3], [-W / 2, 0, 0.3, D], [W / 2, 0, 0.3, D]]) add(B(w, H, d), pal[0], x, H / 2, z);
    for (const [x, z, w, d] of [[0, -D / 2 + 0.2, W, 0.1], [0, D / 2 - 0.2, W, 0.1], [-W / 2 + 0.2, 0, 0.1, D], [W / 2 - 0.2, 0, 0.1, D]]) add(B(w, 0.5, d), pal[2], x, 0.25, z);
    for (let k = -2; k <= 2; k++) add(B(0.3, H, 0.3), pal[2], k * W / 5, H / 2, -D / 2 + 0.25);
    // exit door (back wall, +z)
    add(B(2.6, 3.2, 0.2), 0x6b4a2a, 0, 1.6, D / 2 - 0.2); add(B(2, 2.8, 0.1), X.toon(0xffd9a0, { emissive: 0x6a4010 }), 0, 1.4, D / 2 - 0.32); const ex = sign('EXIT', { bg: '#2a2018', w: 256, h: 80, font: 'bold 52px serif' }); ex.scale.set(1.6, 0.5, 1); ex.position.set(0, 3.5, D / 2 - 0.34); ex.rotation.y = Math.PI; sc.add(ex);
    this.items = [{ type: 'exit', at: [0, D / 2 - 1.2], r: 2.2, label: 'Leave', icon: '🚪' }];
    const npcAp = { academy: { body: 'female', hairstyle: 'ponytail', hair: '#2a1c14', eyes: '#3a2a1a', outfit: '#3d5a3a', armor: 'flak', headband: 'forehead' }, kage: { body: 'male', build: 'broad', hairstyle: 'swept', hair: '#c9c2b4', eyes: '#3a2a1a', outfit: '#7a1c1c', cloak: 'kage', headband: 'none', face: 'strong' },
      armory: { body: 'male', build: 'heavy', hairstyle: 'short', hair: '#1b1b22', eyes: '#2b2b33', outfit: '#4a3a2a', acc: 'pouch', headband: 'arm' }, hospital: { body: 'female', hairstyle: 'bun', hair: '#5a3a26', eyes: '#3a2a1a', outfit: '#e8eef0', headband: 'forehead' } }[s.k];
    const npcName = { academy: 'Instructor', kage: KAGE[s.vid], armory: 'Armorer', hospital: 'Medic' }[s.k];
    const nz = -D / 2 + 2.6; if (s.k === 'academy') { // classroom: board, desks in rows, scrolls
      add(B(9, 2.6, 0.12), 0x24382c, 0, 2.4, -D / 2 + 0.25); const bt = sign('GENIN · CHUNIN · JONIN', { bg: '#24382c', fg: '#e8f0e0', border: '#24382c', w: 512, h: 80, font: 'bold 44px serif' }); bt.scale.set(7, 1.1, 1); bt.position.set(0, 2.6, -D / 2 + 0.33); sc.add(bt);
      add(B(3.2, 1.0, 1.1), 0x7a4a2a, 0, 0.5, nz + 1.2); for (let r = 0; r < 3; r++) for (const sx of [-1, 1]) { const x = sx * 4.5, z = -1 + r * 3; add(B(5, 0.12, 1.1), 0xb07a46, x, 0.8, z); add(B(5, 0.75, 0.15), 0x6b4a2a, x, 0.4, z + 0.45); }
      for (const sx of [-1, 1]) { add(B(0.3, 3.4, 4), 0x6b4a2a, sx * (W / 2 - 0.5), 1.7, -3); for (let k = 0; k < 4; k++) add(new T.CylinderGeometry(0.14, 0.14, 1.4, 8), 0xe8dcc0, sx * (W / 2 - 0.75), 0.8 + k * 0.75, -3).rotation.x = Math.PI / 2; }
      for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) { const d0 = add(new T.CylinderGeometry(0.16, 0.2, 1.7, 8), 0x8a6440, sx * (W / 2 - 3), 0.85, D / 2 - 3.5 - k * 2.2); d0.userData.d = 1; }
      this.items.push({ type: 'npc', at: [0, nz + 2.6], r: 2.6, label: `Talk to the ${npcName}`, icon: '📝' }); }
    if (s.k === 'kage') { // office: big desk, chair, banners, window to the village, scroll shelves
      add(B(5, 1.0, 1.8), 0x5a3420, 0, 0.5, nz + 1.4); add(B(5.3, 0.12, 2.0), 0x3a2010, 0, 1.06, nz + 1.4); add(B(1.2, 2.2, 1.0), 0x7a1c1c, 0, 1.1, nz - 0.2);
      add(B(6, 2.6, 0.1), X.toon(0x8ec8ff, { emissive: 0x2a4a6a }), 0, 3.0, -D / 2 + 0.22); for (let k = -2; k <= 2; k++) add(B(0.12, 2.6, 0.14), 0x3a2010, k * 1.5, 3.0, -D / 2 + 0.28);
      for (const sx of [-1, 1]) { add(B(1.4, 3.6, 0.06), pal[3] === 0x3f9a46 ? 0xc8402a : pal[1], sx * 4.6, 2.6, -D / 2 + 0.25); add(B(0.3, 3.6, 3.6), 0x5a3420, sx * (W / 2 - 0.5), 1.8, 0); }
      const tt = sign(`${TITLE[s.vid].toUpperCase()}`, { bg: '#4a1010', w: 512, h: 96, font: 'bold 64px serif' }); tt.scale.set(3.6, 0.7, 1); tt.position.set(0, 4.85, -D / 2 + 0.3); sc.add(tt);
      this.items.push({ type: 'npc', at: [0, nz + 3], r: 2.8, label: 'The Kage path', icon: '🏯' }); }
    if (s.k === 'armory') { // racks of armor + weapons, mannequins, counter, anvil
      add(B(5, 1.1, 1.0), 0x5a3a2a, 0, 0.55, nz + 1.2); for (const sx of [-1, 1]) { for (let k = 0; k < 3; k++) { const z = -3 + k * 3; add(B(0.4, 2.6, 2.2), 0x4a3524, sx * (W / 2 - 0.6), 1.3, z); for (let j = 0; j < 4; j++) add(new T.CylinderGeometry(0.04, 0.04, 2.0, 5), 0xc4c8d0, sx * (W / 2 - 1), 1.4, z - 0.8 + j * 0.53).rotation.z = 0.22 * sx; }
        const mq = add(new T.CylinderGeometry(0.35, 0.42, 1.1, 8), [0x6a7078, 0x8a6a40, 0x3a3a50][sx + 1 >> 1], sx * 3.6, 1.6, 2.4); add(new T.CylinderGeometry(0.05, 0.05, 1.1, 6), 0x3a2a20, sx * 3.6, 0.55, 2.4); add(new T.SphereGeometry(0.22, 8, 6), 0xd8c8a8, sx * 3.6, 2.4, 2.4); mq.userData.m = 1; }
      add(B(1.1, 0.5, 0.6), 0x3a3a40, 3.4, 0.75, nz + 0.4); add(B(0.6, 0.5, 0.5), 0x2a2a30, 3.4, 0.25, nz + 0.4);
      this.items.push({ type: 'npc', at: [0, nz + 2.4], r: 2.6, label: `Talk to the ${npcName}`, icon: '🛡' }); for (const sx of [-1, 1]) this.items.push({ type: 'npc', at: [sx * (W / 2 - 2), 0], r: 2.2, label: 'Browse the armor racks', icon: '🛡' }); }
    if (s.k === 'hospital') { // beds with curtains, medic desk, herb shelves
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const x = sx * (W / 2 - 2.2), z = -3.4 + k * 3.4; add(B(2.4, 0.5, 1.2), 0xf4f4f0, x, 0.55, z); add(B(2.5, 0.35, 1.3), 0x9aa0a8, x, 0.18, z); add(B(0.6, 0.18, 1.0), 0xffffff, x + sx * 0.85, 0.88, z); add(B(1.6, 0.06, 1.15), 0x7ab8a8, x - sx * 0.2, 0.83, z);
        add(B(0.05, 2.6, 2.2), 0xcfe8e0, x - sx * 1.5, 1.6, z); }
      add(B(4, 1.0, 1.0), 0xe8eef0, 0, 0.5, nz + 1.2); for (const [w, hh] of [[0.4, 1.6], [1.6, 0.4]]) add(B(w, hh, 0.08), X.toon(0xd83030, { emissive: 0x501010 }), 0, 3.2, -D / 2 + 0.25);
      this.items.push({ type: 'npc', at: [0, nz + 2.4], r: 2.6, label: `Talk to the ${npcName}`, icon: '🏥' }); this.items.push({ type: 'npc', at: [-(W / 2 - 3.6), 0], r: 2, label: 'Rest in a bed', icon: '🛏' }); }
    const nm = X.buildCharacter({ ...npcAp, village: s.vid }, { outline: false, npc: true }); nm.root.position.set(0, 0, nz + (s.k === 'kage' ? 0 : 0.2)); sc.add(nm.root); this.npc = nm; const tg = X.textSprite(npcName, { color: '#ffe6a8', size: 30 }); tg.position.set(0, 2.35, 0); nm.root.add(tg);
    this.scene = sc; this.site = s; }
  open(s) { const app = this.app, p = app.profile, g = app.game; if (!p || !g.player) return; fade(500); X.sfx.ui();
    setTimeout(() => { this.build(s); if (this.pm) this.pm = null; this.pm = X.buildCharacter({ ...p.appearance, village: p.village, clanCol: (X.CLANS[p.clan] || {}).color }, { outline: false }); this.scene.add(this.pm.root);
      this.pos.set(0, 0, this.D / 2 - 2.4); this.yaw = Math.PI; this.camYaw = 0; this.active = true; app.inside = this; app.realmOpen = true; app.input.releaseLock(); app.hud.show(false); if (app.touchUi) app.touchUi.show(app.isTouch);
      document.body.classList.add('bdIn'); document.body.append(this.info); if (s.k === 'academy' && p.bd && p.bd.guide) { p.bd.guide = 0; if (p.ow && p.ow.wpId === 'bd_academy') { p.ow.wp = null; p.ow.wpId = null; } X.bus.emit('toast', { text: '🏫 Welcome to the Academy. Talk to the Instructor to take your exam.', kind: 'good' }); }
      const nm = s.k === 'kage' ? `${TITLE[s.vid]} Office` : `${VNAME[s.vid]} ${KIND[s.k].name}`; this.title = nm; window.__bdIn = s.vid + ':' + s.k; }, 260); }
  exit() { if (!this.active) return; const app = this.app, g = app.game, s = this.site; closePanel(); fade(500);
    setTimeout(() => { this.active = false; app.realmOpen = false; app.realmInteract = null; app.inside = null; document.body.classList.remove('bdIn'); this.info.remove(); app.hud.show(true); if (app.touchUi) app.touchUi.show(app.isTouch); window.__bdIn = null;
      const pl = g.player; if (pl) { pl.pos.set(s.out[0], X.groundAt(s.out[0], s.out[1]) + 0.2, s.out[1]); if (pl.vel) pl.vel.set(0, 0, 0); pl.yaw = s.yaw; if (g.cam) { g.cam.yaw = s.yaw + Math.PI; g.cam.first = true; } }
      app.input.enabled = !app.menuOpen; this.scene = null; }, 240); }
  esc() { if (document.getElementById('bdPanel')) return closePanel(); this.exit(); }
  render() { if (!this.active || !this.scene) return; const app = this.app; const c = app.renderer.domElement; const a = c.clientWidth / Math.max(1, c.clientHeight); if (Math.abs(this.cam.aspect - a) > 0.001) { this.cam.aspect = a; this.cam.updateProjectionMatrix(); } app.renderer.render(this.scene, this.cam); }
  update(dt, inp) { if (!this.active || !this.scene) return; this.t += dt; const open = !!document.getElementById('bdPanel');
    if (inp && !open) this.camYaw -= inp.look.x * 0.0042 * (this.app.settings.sensitivity || 1);
    const mx = inp && !open ? inp.move.x : 0, my = inp && !open ? inp.move.y : 0, ml = Math.min(1, Math.hypot(mx, my)); const fx = -Math.sin(this.camYaw), fz = -Math.cos(this.camYaw), rx = Math.cos(this.camYaw), rz = -Math.sin(this.camYaw);
    let wx = fx * my + rx * mx, wz = fz * my + rz * mx; const wl = Math.hypot(wx, wz); this.speed = 0;
    if (wl > 0.05) { wx /= wl; wz /= wl; const sp = 5 * ml; let nx = this.pos.x + wx * sp * dt, nz = this.pos.z + wz * sp * dt; nx = Math.max(-this.W / 2 + 0.8, Math.min(this.W / 2 - 0.8, nx)); nz = Math.max(-this.D / 2 + 3.6, Math.min(this.D / 2 - 0.8, nz));
      this.speed = Math.hypot(nx - this.pos.x, nz - this.pos.z) / Math.max(dt, 1e-4); this.pos.x = nx; this.pos.z = nz; this.yaw = Math.atan2(wx, wz); }
    const pm = this.pm; pm.root.position.copy(this.pos); pm.root.rotation.y = this.yaw; try { pm.animate(dt, { speed: this.speed, state: 'idle', t: this.t, grounded: true }); } catch (e) {}
    if (this.npc) { this.npc.root.rotation.y = Math.atan2(this.pos.x - this.npc.root.position.x, this.pos.z - this.npc.root.position.z) * 0.6; try { this.npc.animate(dt, { speed: 0, state: 'idle', t: this.t, grounded: true }); } catch (e) {} }
    // camera: behind the player, inside the room
    const cd = 6.2, ch = 3.6; let cx = this.pos.x + Math.sin(this.camYaw) * cd, cz = this.pos.z + Math.cos(this.camYaw) * cd; cx = Math.max(-this.W / 2 + 0.6, Math.min(this.W / 2 - 0.6, cx)); cz = Math.max(-this.D / 2 + 0.6, Math.min(this.D / 2 - 0.6, cz));
    this.cam.position.set(cx, ch, cz); this.cam.lookAt(this.pos.x, 1.3, this.pos.z);
    let near = null, bd = 1e9; if (!open) for (const it of this.items) { const d = Math.hypot(this.pos.x - it.at[0], this.pos.z - it.at[1]); if (d < it.r && d < bd) { bd = d; near = it; } }
    this.app.realmInteract = near ? { label: near.label, touchLabel: near.type === 'exit' ? 'Leave' : 'Use', icon: near.icon } : null;
    if (inp && inp.pressed.interact && near) this.use(near); if (this.app.isTouch && this.app.touchInteract) { /* the touch button presses interact through input */ }
    const k = this.app.settings.keys; const hint = near ? (this.app.isTouch ? `${near.label}` : `${(k.interact || 'KeyE').replace('Key', '')}: ${near.label}`) : 'Walk around · Esc: leave'; const txt = `${this.title} · ${hint}`; if (this.info.dataset.k !== txt) { this.info.dataset.k = txt; X.clear(this.info).append(X.h('b', {}, this.title), X.h('span', {}, hint)); } }
  use(it) { X.sfx.ui(); if (it.type === 'exit') return this.exit(); const s = this.site; if (s.k === 'academy') academyPanel(this); else if (s.k === 'kage') kagePanel(this); else if (s.k === 'armory') armoryPanel(this); else if (s.k === 'hospital') hospitalPanel(this, it.label === 'Rest in a bed'); }
}
// ---------- panels (one at a time, Esc closes) ----------
function panel(title, ...kids) { closePanel(); const x = X.h('button', { class: 'x', 'aria-label': 'Close', onclick: () => closePanel() }, '×'); const el = X.h('div', { class: 'bdPanel', id: 'bdPanel', role: 'dialog' }, X.h('header', {}, X.h('b', {}, title), x), X.h('div', { class: 'bdBody' }, ...kids)); document.body.append(el); const S = window.SL; if (S) { S.bdPanel = true; try { S.input.releaseLock(); } catch (e) {} } return el; }
// the panel frees the mouse (input.inWorld() reads SL.bdPanel, so a key press does not grab it back)
function closePanel() { const el = document.getElementById('bdPanel'); if (el) el.remove(); if (window.SL) window.SL.bdPanel = false; }
const bar = (have, need) => X.h('div', { class: 'bdBar' }, X.h('i', { style: `width:${Math.round(Math.min(1, have / need) * 100)}%` }));
function academyPanel(R) { const p = R.app.profile, EX = X.EX; const x = EX.ensureExams(p); const rank = X.RANKS[Math.min(x.passed, X.RANKS.length - 1)].name; const e = EX.nextExam(p); const kids = [X.h('p', {}, `Rank: ${rank}. `, e ? `Next: ${e.name} (Lv ${X.RANKS[e.to].minLevel}+).` : 'You hold the highest rank. There is nothing left for me to test.')];
  const a = x.active; const ae = a && EX.examFor(a.to);
  if (ae) { kids.push(X.h('h4', {}, `📝 ${ae.name}`)); EX.STEPS.forEach((st, i) => kids.push(X.h('div', { class: 'bdReq' + (i < a.step ? ' ok' : i === a.step ? ' on' : '') }, `${i < a.step ? '✅' : i === a.step ? '▶' : '○'} ${EX.stepLabel(ae, st)}${i === a.step && st !== 'talk' && st !== 'duel' ? ` (${a.n}/${st === 'kills' ? ae.kills : ae.task.n})` : ''}`)));
    if (EX.STEPS[a.step] === 'talk') kids.push(X.h('button', { class: 'btn primary', id: 'bdExamReport', onclick: () => { EX.examEvent(p, { type: 'talk', id: ae.proctor }); R.app.autosave && R.app.autosave(); academyPanel(R); } }, '📋 Report in: begin the exam'));
    kids.push(X.h('button', { class: 'btn small', id: 'bdExamQuit', onclick: () => { EX.quitExam(p); academyPanel(R); } }, 'Quit this exam')); }
  else if (e) { const ok = p.level >= X.RANKS[e.to].minLevel; kids.push(X.h('p', { class: 'muted' }, `The exam: ${EX.STEPS.map(st => EX.stepLabel(e, st)).join(' → ')}. Reward: ${e.ryo} ryo, ${e.xp} XP.`));
    kids.push(X.h('button', { class: 'btn primary', id: 'bdExamStart', disabled: ok ? null : 'disabled', onclick: () => { const why = EX.startExam(p); if (why) X.bus.emit('toast', { text: why, kind: 'warn' }); else EX.examEvent(p, { type: 'talk', id: e.proctor }); R.app.autosave && R.app.autosave(); academyPanel(R); } }, ok ? `📝 Take the ${e.name}` : `Reach level ${X.RANKS[e.to].minLevel} first`)); }
  panel('🏫 Instructor', X.h('p', { class: 'bdSay' }, ae ? '"Good. Do each part properly; the duel waits at the training ground edge."' : '"Every shinobi of this village starts in this room. Ready to prove yourself?"'), ...kids); }
function kagePanel(R) { const p = R.app.profile, vid = R.site.vid; const title = TITLE[vid];
  if (p.kage) { const mine = p.kage.village === vid; panel(`🏯 ${title} Office`, X.h('p', { class: 'bdSay' }, mine ? `"${title} ${p.name}. The village is yours to look after."` : `"You already lead the ${VNAME[p.kage.village]}. This office is not yours."`),
    mine ? X.h('ul', {}, X.h('li', {}, '🏯 Kage title on your nameplate (other players see it)'), X.h('li', {}, '🧥 The Kage robe'), X.h('li', {}, '💰 +25% ryo from the mission board'), X.h('li', {}, '🛡 15% off at your village\'s Armory and Hospital')) : '',
    mine ? X.h('button', { class: 'btn small', id: 'bdRobe', onclick: () => { p.appearance.cloak = p.appearance.cloak === 'kage' ? (p.kage.prevCloak || 'none') : 'kage'; R.bd.relook(); X.S.save(p); kagePanel(R); } }, p.appearance.cloak === 'kage' ? 'Take off the robe' : 'Wear the robe') : ''); return; }
  const rows = KAGE_REQ.map(r => { const hv = r.have(p, vid); return X.h('div', { class: 'bdReq' + (hv >= r.need ? ' ok' : '') , 'data-req': r.id }, X.h('span', {}, `${hv >= r.need ? '✅' : '○'} ${r.label}`), X.h('em', {}, `${hv}/${r.need}`), bar(hv, r.need)); });
  const ready = kageReady(p, vid);
  panel(`🏯 ${title} Office`, X.h('p', { class: 'bdSay' }, `${KAGE[vid]}: "You want this chair? Then earn it. Meet every condition, then beat me outside."`), X.h('h4', {}, `The path to ${title}`), ...rows,
    X.h('div', { class: 'bdReq' + (ready ? ' on' : '') }, `${ready ? '▶' : '○'} Final: defeat ${KAGE[vid]} in a challenge duel`),
    X.h('button', { class: 'btn primary', id: 'bdKageDuel', disabled: ready ? null : 'disabled', onclick: () => { closePanel(); R.exit(); setTimeout(() => R.bd.startDuel(vid), 400); } }, ready ? `⚔ Challenge the ${title}` : 'Meet every condition first')); }
function armoryPanel(R) { const p = R.app.profile, vid = R.site.vid; const off = p.kage && p.kage.village === vid ? 0.85 : 1; const stock = armoryStock(vid);
  const rows = stock.map(st => { const it = X.ITEMS[st.item]; const own = X.S.invCount(p, st.item) > 0; const eq = Object.values(p.equipment || {}).includes(st.item); const price = Math.round(st.price * off);
    const stats = [it.armor ? `−${Math.round(it.armor * 100)}% damage taken` : '', ...Object.entries(it.bonus || {}).map(([k, v]) => `+${v} ${k.toUpperCase()}`)].filter(Boolean).join(' · ');
    return X.h('div', { class: 'bdItem', 'data-item': st.item }, X.h('span', { class: 'ic' }, it.icon || '🛡'), X.h('div', {}, X.h('b', {}, it.name), X.h('small', {}, `${it.slot} · ${stats}`)),
      own ? X.h('button', { class: 'btn small' + (eq ? '' : ' primary'), 'data-equip': st.item, onclick: () => { X.S.equip(p, st.item); R.app.game.player && R.app.game.player.refreshStats && R.app.game.player.refreshStats(false); R.app.autosave && R.app.autosave(); armoryPanel(R); } }, eq ? 'Unequip' : 'Equip')
        : X.h('button', { class: 'btn small primary', 'data-buy': st.item, disabled: p.ryo >= price ? null : 'disabled', onclick: () => { const r = X.S.buy(p, { item: st.item, qty: 1, price }); if (r && r.ok === false) X.bus.emit('toast', { text: r.why || 'Cannot buy', kind: 'warn' }); else { X.sfx.coin(); X.bus.emit('ryo'); X.bus.emit('toast', { text: `🛡 Bought ${it.name}`, kind: 'good' }); } R.app.autosave && R.app.autosave(); armoryPanel(R); } }, `${price} ryo`)); });
  panel('🛡 Armorer', X.h('p', { class: 'bdSay' }, '"Armor first, ego second. Pick what fits your rank."'), X.h('p', { class: 'muted' }, `You have ${p.ryo} ryo${off < 1 ? ' · Kage discount 15%' : ''}.`), ...rows); }
function hospitalPanel(R, bed) { const app = R.app, p = app.profile, pl = app.game.player, vid = R.site.vid; const off = p.kage && p.kage.village === vid ? 0.85 : 1; const hurt = pl.hp < pl.maxHp - 0.5; const cost = Math.round(healCost(pl) * off);
  const heal = () => { if (p.ryo < cost) return X.bus.emit('toast', { text: 'Not enough ryo', kind: 'warn' }); p.ryo -= cost; pl.hp = pl.maxHp; pl.chakra = pl.maxChakra; pl.stamina = pl.maxStamina; X.bus.emit('ryo'); X.sfx.heal(); X.bus.emit('toast', { text: `🏥 Fully healed (−${cost} ryo)`, kind: 'good' }); app.autosave && app.autosave(); hospitalPanel(R, bed); };
  panel(bed ? '🛏 Bed' : '🏥 Medic', X.h('p', { class: 'bdSay' }, bed ? '"Lie down. Any of these beds is where you wake up if you go down out there."' : '"Sit. Let me look at you."'), X.h('p', {}, `Health ${Math.round(pl.hp)}/${pl.maxHp} · Chakra ${Math.round(pl.chakra)}/${pl.maxChakra}`),
    X.h('button', { class: 'btn primary', id: 'bdHeal', disabled: hurt || pl.chakra < pl.maxChakra - 0.5 ? null : 'disabled', onclick: heal }, hurt || pl.chakra < pl.maxChakra - 0.5 ? `💉 Full heal · ${cost} ryo` : 'You are in perfect health'),
    X.h('p', { class: 'muted' }, 'When you are defeated you wake up at your village\'s hospital. Rogue ninja wake at the nearest one.')); }
// ---------- css ----------
const CSS = `.bdGuide{position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:30;background:rgba(20,16,10,.82);color:#ffe6a8;border:1px solid #d6aa5a;border-radius:18px;padding:6px 14px;font:600 14px system-ui;pointer-events:none}
.bdFade{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .35s;z-index:80}.bdFade.on{opacity:1}
.bdInfo{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:30;background:rgba(14,12,10,.8);color:#f3e6cc;border-radius:12px;padding:7px 14px;font:13px system-ui;display:flex;gap:10px;pointer-events:none}.bdInfo b{color:#ffd27a}
.bdPanel{position:fixed;right:18px;top:64px;pointer-events:auto;width:min(400px,calc(100vw - 24px));max-height:calc(100vh - 140px);overflow:auto;z-index:9500;background:linear-gradient(#2a2118,#1b1510);color:#f3e6cc;border:1px solid #8a6a3a;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.5);font:14px system-ui}
.bdPanel header{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-bottom:1px solid #4a3a26;font-size:16px}.bdPanel header b{color:#ffd27a}.bdPanel .x{background:none;border:0;color:#f3e6cc;font-size:22px;cursor:pointer}
.bdBody{padding:10px 14px 14px;display:flex;flex-direction:column;gap:7px}.bdBody h4{margin:6px 0 0;color:#ffd27a}.bdSay{font-style:italic;color:#e8d4a8;margin:0}.bdBody .muted{opacity:.75;font-size:12px;margin:0}
.bdReq{display:grid;grid-template-columns:1fr auto;gap:2px 8px;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,.04)}.bdReq.ok{background:rgba(90,160,80,.16)}.bdReq.on{background:rgba(214,170,90,.18)}.bdReq em{font-style:normal;opacity:.8}
.bdBar{grid-column:1/-1;height:5px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}.bdBar i{display:block;height:100%;background:linear-gradient(90deg,#d6aa5a,#ffd27a)}
.bdItem{display:grid;grid-template-columns:32px 1fr auto;align-items:center;gap:8px;padding:6px;border-radius:8px;background:rgba(255,255,255,.04)}.bdItem .ic{font-size:22px;text-align:center}.bdItem small{display:block;opacity:.75}
body.bdIn .hudTR,body.bdIn #bdGuide{display:none!important}
.bdCrown{position:fixed;inset:0;z-index:9600;pointer-events:auto;display:grid;place-items:center;background:radial-gradient(circle,rgba(60,30,8,.82),rgba(0,0,0,.92));overflow:hidden;animation:bdIn .6s}
.bdRays{position:absolute;width:160vmax;height:160vmax;background:repeating-conic-gradient(rgba(255,210,122,.16) 0 8deg,transparent 8deg 22deg);animation:bdSpin 18s linear infinite}
.bdCard{position:relative;text-align:center;color:#fff3d6;max-width:520px;padding:26px;font-family:system-ui}.bdCard small{letter-spacing:.3em;text-transform:uppercase;color:#ffd27a}.bdCard h1{font:700 44px serif;margin:8px 0 0;text-shadow:0 0 24px #d6aa5a}.bdCard h2{font:600 26px serif;color:#ffd27a;margin:4px 0 14px}
.bdConf{position:absolute;top:-20px;width:8px;height:14px;animation:bdFall 3.2s linear infinite}
@keyframes bdSpin{to{transform:rotate(360deg)}}@keyframes bdIn{from{opacity:0}}@keyframes bdFall{to{transform:translateY(110vh) rotate(540deg)}}
@media (pointer:coarse){.bdPanel{right:8px;left:8px;width:auto;top:52px}}`;
if (typeof document !== 'undefined' && !document.getElementById('bdCss')) { const st = document.createElement('style'); st.id = 'bdCss'; st.textContent = CSS; document.head.append(st); }

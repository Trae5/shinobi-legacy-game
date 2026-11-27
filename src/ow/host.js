// 1.2 OPEN WORLD host (main bundle, small): owns the open-world switch, loads the lazy world chunk (site/ow.js), and forwards the
// few game hooks: scene built / per-frame update / dispose, region tracking + banners, spawn + save migration, travel, minimap,
// world map and waypoints. Off switch: localStorage slOw = '0' (classic 400 m hub, exactly as before).
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshToonMaterial, Quaternion, RepeatWrapping, SRGBColorSpace, SphereGeometry, Vector3 } from 'three';
const THREE = { BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshToonMaterial, Quaternion, RepeatWrapping, SRGBColorSpace, SphereGeometry, Vector3 };
import * as TER from '../core/terrain.js';
import * as REG from './regions.js';
import * as HGT from './height.js';
import { SPAWN_HOOK } from '../core/spawns.js';
import * as S from '../core/state.js';
import { toon } from '../game/gfx.js';
import { bus } from '../core/events.js';
import { VEX_LOC } from '../core/vexData.js';
import { RIN_LOC } from '../core/rinData.js';
import { SB_SHRINE } from '../core/sealQuest.js';
import { CEL_SHRINE } from '../core/celData.js';
import * as SP from './spots.js'; // 1.2 stage 2a: every boss / clan quest line has a spot
import { CK_LIVE } from '../core/ckData.js';
import { ensureBounty, bountyById } from '../core/bounties.js';
import { eqActive, eqOf } from '../game/eyeQuest.js';
import { NPC } from '../game/npcs.js';
import { h as hh } from '../ui/dom.js';
// is a spot shown to this player? Locked / disabled content stays hidden (clans off in CK_LIVE, Vex until a shard exists, placeholders)
export function spotShown(s, p) { if (!OW.on || !s) return false; const v = s.vis; if (!v) return true; if (!p || v === 'never') return false;
  try {
    if (v.startsWith('ck_')) { const id = v.slice(3); return !!CK_LIVE[id] && p.clan === id; }
    if (v.startsWith('b_')) { const b = ensureBounty(p).active; return !!b && b.id === v.slice(2); }
    if (v === 'cel') return p.clan === 'celestial';
    if (v === 'rin') return p.clan === 'rin';
    if (v === 'vex') return !!(p.vex && (p.vex.awake || (p.vex.shards && p.vex.shards.length)));
    if (v === 'eq_br') return eqActive(p, 'br') && eqOf(p, 'br').s === 0;
    if (v === 'eq_bond') return eqActive(p, 'bl');
  } catch (e) { return false; }
  return false; }
export const spotsShown = (p) => SP.SPOTS.filter(s => spotShown(s, p));
// classic hub quest spots no new tree may stand on (x, z, r)
const HUB_POI = [[VEX_LOC.rift[0], VEX_LOC.rift[1], 22], [VEX_LOC.altar[0], VEX_LOC.altar[1], 14], ...VEX_LOC.shards.map(s => [s[0], s[1], 8]), [RIN_LOC.tower[0], RIN_LOC.tower[1], 14], [SB_SHRINE[0], SB_SHRINE[1], 26], [CEL_SHRINE[0], CEL_SHRINE[1], 26], [56, 6, 16]];
export const OW = TER.OW;
const url = (f) => new URL(f + new URL(import.meta.url).search, import.meta.url).href;
let mod = null, modP = null;
export function loadOw() { if (mod) return Promise.resolve(mod); if (!modP) modP = import(url('ow.js')).then(m => { m.init({ THREE, REG, HGT, TER, toon, HUB_POI, SP }); mod = m; return m; }).catch(e => { modP = null; throw e; }); return modP; }
const MOBILE = (() => { try { return (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) && navigator.maxTouchPoints > 0; } catch (e) { return false; } })();
// where you arrive in each village (on the main street, inside the gate that faces the Leaf)
export function regionSpawn(id) { const s = REG.VSITES[id]; if (!s || id === 'leaf') return null; const a = Math.atan2(-s.c[1], -s.c[0]); const r = s.r * 0.5; const x = s.c[0] + Math.cos(a) * r, z = s.c[1] + Math.sin(a) * r; return { x, z, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) }; }
SPAWN_HOOK.fn = (p, id) => (OW.on ? regionSpawn(id) : null);
export class OwHost {
  constructor(game) { this.game = game; this.w = null; this.mobile = MOBILE; this.region = null; this.vid = 'leaf'; this.map = null; this.mapP = false; this.beacon = null; this.t = 0;
    // a named bounty sends you to its hideout: the spot becomes your waypoint (one toast)
    bus.on('bounty', ({ type, id }) => { if (!OW.on || type !== 'accept') return; const sp = SP.SPOTS.find(x => x.vis === 'b_' + id); const p = this.game.profile; if (sp && p) setTimeout(() => this.setWp(sp, true), 60); }); }
  // ---- spots (stage 2a) ----
  setWp(s, toast) { const p = this.game.profile; if (!p || !s) return; p.ow = p.ow || { v: 1 }; p.ow.wp = [s.at[0], s.at[1]]; p.ow.wpId = s.id; if (toast) bus.emit('toast', { text: `\ud83d\udccd ${s.name} is marked on your map`, kind: 'good' }); }
  spotNpcs() { const g = this.game; if (!OW.on || !g.npcs) return; const [x, z] = SP.SPOT.clanhall.at;
    const def = { id: 'archivist', name: 'Clan Archivist Sayo', role: 'clan', at: [x, z], tagText: 'Clan Archivist Sayo \u00b7 Clan missions', tagColor: '#d9b8ff',
      ap: { body: 'female', hairstyle: 'bun', hair: '#2a2230', outfit: '#3f2a55', eyes: '#6a4a8a', headband: 'none' },
      lines: ['Every bloodline in the Leaf keeps its record here. Yours too.', 'Each clan has its own missions: use your techniques, pass the Elders\u2019 Test, earn your Legacy.', 'The Elders\u2019 Test is a boss. The Severed Shrine Arena, north of the village, always has one waiting.'] };
    try { const n = new NPC(g, def, g.quality === 'high'); n.yaw = Math.PI; n.vxExtra = () => [hh('button', { class: 'btn small primary', id: 'dlgClanMissions', onclick: () => { try { window.SL.hud.closeDialog(); } catch (e) {} window.SL.openMenu('clan'); } }, '\ud83c\udfef Clan missions'),
      hh('button', { class: 'btn small', id: 'dlgClanArena', onclick: () => this.setWp(SP.SPOT.arena, true) }, '\u2694\ufe0f Mark the arena')]; g.npcs.push(n); } catch (e) { console.warn('archivist', e); } }
  get on() { return OW.on; }
  get SP() { return SP; } spotsShown(p) { return spotsShown(p); } // 1.2 stage 2a: the spot list (tests, the Village tab)
  sceneBuilt() { if (!OW.on) return; const g = this.game; this.dispose(); const sc = g.scene; this.sceneRef = sc; this.spotNpcs(); this.spotIn = null;
    loadOw().then(m => { if (g.scene !== sc || this.w || !g.world) return; try { this.w = m.create(g, this.mobile); window.__ow = this.w; window.__gy = TER.groundAt; if (!this.mapP) { this.mapP = true; m.mapImage({ REG, HGT, TER }, this.mobile ? 320 : 480, cv => { this.map = cv; }); } } catch (e) { console.warn('open world failed', e); } })
      .catch(() => bus.emit('toast', { text: 'Could not load the open world. Playing the classic Leaf.', kind: 'warn' })); }
  dispose() { if (this.w) { try { this.w.dispose(); } catch (e) {} this.w = null; } if (this.beacon) { this.beacon.parent && this.beacon.parent.remove(this.beacon); this.beacon = null; } }
  // old saves (no p.ow): spawn safely in the Leaf. Additive only: p.ow = { v: 1, wp: null }
  migrate(p) { if (!OW.on || !p) return; if (!p.ow) { const inLeaf = (p.at || p.village || 'leaf') === 'leaf' || p.at === 'leaf'; p.ow = { v: 1, wp: null }; if (!inLeaf || (p.at && p.at !== 'leaf')) p.pos = null; p.at = 'leaf'; }
    if (p.pos && (Math.abs(p.pos.x) > REG.OW_HALF - 10 || Math.abs(p.pos.z) > REG.OW_HALF - 10 || !isFinite(p.pos.x) || !isFinite(p.pos.z))) p.pos = null; }
  travel(app, id) { const p = app.profile, pl = this.game.player; if (!p || !pl) return false; p.at = id; const { x, z, yaw } = S.spawnFor(p);
    pl.pos.set(x, TER.groundAt(x, z) + 0.2, z); if (pl.vel) pl.vel.set(0, 0, 0); pl.yaw = yaw; this.game.cam.yaw = yaw + Math.PI; this.game.cam.first = true; p.pos = { x, z, yaw }; this.game.villageId = id; this.vid = id; this.region = null; return true; }
  update(dt) { const g = this.game, pl = g.player, w = this.w; this.t += dt; if (!OW.on) return;
    if (w) { try { w.update(dt, pl); } catch (e) { if (!this.err) { this.err = 1; console.warn('ow update', e); } } }
    // view distance: PC sees the whole world (long fog), phones a short streamed radius
    const sc = g.scene; if (sc.fog && !(g.weather && (g.weather.foggy || g.weather.raining))) { const far = this.mobile ? Math.max(g.drawDistance, 300) : 1500; sc.fog.far = far; sc.fog.near = this.mobile ? far * 0.35 : 260; g.camera.far = far + 200; g.camera.updateProjectionMatrix(); }
    else if (sc.fog) { g.camera.far = Math.max(g.camera.far, sc.fog.far + 60); g.camera.updateProjectionMatrix(); }
    if (!pl) return; const x = pl.pos.x, z = pl.pos.z; const v = REG.villageAt(x, z); const p = pl.profile;
    if (v && v !== this.vid) { this.vid = v; g.villageId = v; if (p) p.at = v; }
    const rn = REG.regionName(x, z); 
    if (rn !== this.region) { const first = this.region === null; this.region = rn; if (!first && window.SL && window.SL.hud && window.SL.hud.banner) window.SL.hud.banner(rn, v ? 'Village' : 'Region', 2200); bus.emit('owRegion', { name: rn, village: v }); }
    // spot arrival: a banner the first time you step into a shown spot (checked twice a second)
    if ((this.spT = (this.spT || 0) - dt) <= 0) { this.spT = 0.5; let inS = null; for (const sp of SP.SPOTS) { if (Math.abs(x - sp.at[0]) > sp.r + 6 || Math.abs(z - sp.at[1]) > sp.r + 6) continue; if (Math.hypot(x - sp.at[0], z - sp.at[1]) < sp.r && spotShown(sp, p)) { inS = sp; break; } }
      if (inS !== this.spotIn) { this.spotIn = inS; if (inS && window.SL && window.SL.hud && window.SL.hud.banner) window.SL.hud.banner(inS.name, inS.sub, 2600); if (inS) bus.emit('owSpot', { id: inS.id }); } }
    // waypoint beacon
    const wp = p && p.ow && p.ow.wp; if (wp) { if (!this.beacon) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 160, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc83a, transparent: true, opacity: 0.35, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.renderOrder = 3; this.beacon = m; }
      if (this.beacon.parent !== sc) sc.add(this.beacon); this.beacon.position.set(wp[0], TER.groundAt(wp[0], wp[1]) + 80, wp[1]); this.beacon.material.opacity = 0.25 + 0.12 * Math.sin(this.t * 3); if (Math.hypot(wp[0] - x, wp[1] - z) < 12) { p.ow.wp = null; bus.emit('toast', { text: 'Waypoint reached', kind: 'good' }); } }
    else if (this.beacon && this.beacon.parent) this.beacon.parent.remove(this.beacon); }
  // minimap backdrop (inside the minimap's rotated, clipped frame). Returns the scale used.
  mini(c, tx, tz, scale, R) { if (!OW.on) return false; const pl = this.game.player; if (!pl) return false; const H = REG.OW_HALF;
    if (this.map) { const N = this.map.width, k = 2 * H / N; c.imageSmoothingEnabled = true; c.drawImage(this.map, tx(-H), tz(-H), N * k * scale, N * k * scale); }
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgba(240,214,160,.95)'; c.lineWidth = Math.max(2, 7 * scale); for (const rd of HGT.roadLines) { c.beginPath(); rd.p.forEach((p, i) => i ? c.lineTo(tx(p[0]), tz(p[1])) : c.moveTo(tx(p[0]), tz(p[1]))); c.stroke(); }
    if (this.w && this.w.streets) { c.strokeStyle = 'rgba(232,220,196,.95)'; for (const [pts, w] of this.w.streets) { c.lineWidth = Math.max(1.5, 2 * w * scale); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(tx(p[0]), tz(p[1])) : c.moveTo(tx(p[0]), tz(p[1]))); c.stroke(); } }
    c.strokeStyle = '#c8462c'; c.lineWidth = Math.max(2, 3.4 * scale); c.beginPath(); REG.LEAF_WALL.slice(0, -1).forEach((p, i) => i ? c.lineTo(tx(p[0]), tz(p[1])) : c.moveTo(tx(p[0]), tz(p[1]))); c.stroke();
    const md = this.miniIds = []; for (const sp of spotsShown(pl.profile)) { const a = tx(sp.at[0]), b = tz(sp.at[1]); if (Math.hypot(sp.at[0] - pl.pos.x, sp.at[1] - pl.pos.z) * scale > R + 8) continue; const col = (SP.CAT[sp.cat] || SP.CAT.quest)[1]; c.fillStyle = col; c.strokeStyle = '#111'; c.lineWidth = 1.6; c.beginPath(); c.arc(a, b, 4.6, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(a, b, 1.6, 0, 7); c.fill(); md.push(sp.id); } // 1.2 stage 2a: spot icons (miniIds: what the minimap drew last frame)
    const wp = pl.profile && pl.profile.ow && pl.profile.ow.wp; if (wp) { c.fillStyle = '#ffc83a'; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); const a = tx(wp[0]), b = tz(wp[1]); c.moveTo(a, b - 7); c.lineTo(a + 5, b); c.lineTo(a, b + 7); c.lineTo(a - 5, b); c.closePath(); c.fill(); c.stroke(); }
    return true; }
  // full world map (Menu → Map or the M key). Click / tap to set a waypoint; tap the pin again to clear it.
  drawMap(app, el, h) { const c = h('canvas', { id: 'mapCanvas', class: 'owMap', width: 720, height: 720, 'aria-label': 'World map' }); el.append(c); const g = c.getContext('2d'), W = 720, H = REG.OW_HALF, s = W / (2 * H); const X = x => (x + H) * s, Z = z => (z + H) * s;
    const draw = () => { g.clearRect(0, 0, W, W); if (this.map) g.drawImage(this.map, 0, 0, W, W); else { g.fillStyle = '#5d8a4a'; g.fillRect(0, 0, W, W); g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.textAlign = 'center'; g.fillText('Drawing the map…', W / 2, W / 2); setTimeout(() => c.isConnected && draw(), 300); }
      const label = (x, z, t, col = '#fff', f = 'bold 15px sans-serif') => { g.font = f; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(t, X(x), Z(z)); g.fillStyle = col; g.fillText(t, X(x), Z(z)); };
      for (const id of REG.VIDS) { const v = REG.VSITES[id]; const cx = id === 'leaf' ? -150 : v.c[0], cz = id === 'leaf' ? 0 : v.c[1]; g.fillStyle = v.banner; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(X(cx), Z(cz), 6, 0, 7); g.fill(); g.stroke(); label(cx, cz - (id === 'leaf' ? 400 : v.r + 40), v.name, v.banner); }
      for (const w of REG.WILDS) if (w.label) label(w.label[0], w.label[1], w.name, 'rgba(255,255,255,.85)', 'italic 13px serif');
      for (const gt of REG.LEAF_GATES) { const p = REG.LEAF_WALL[gt.i]; g.fillStyle = '#ffd86a'; g.fillRect(X(p[0]) - 2.5, Z(p[1]) - 2.5, 5, 5); }
      for (const sp of spotsShown(app.profile)) { const a = X(sp.at[0]), b = Z(sp.at[1]); const col = (SP.CAT[sp.cat] || SP.CAT.quest)[1]; const sel = app.profile && app.profile.ow && app.profile.ow.wpId === sp.id; // 1.2 stage 2a: every spot's marker
        const inV = sp.vil || Math.hypot(sp.at[0], sp.at[1]) < 260, rr = inV && !sel ? 7.5 : 11; // spots inside a village: smaller, labelled only when picked (the village name already sits there)
        g.fillStyle = 'rgba(18,14,20,.82)'; g.strokeStyle = col; g.lineWidth = sel ? 3.5 : 2.2; g.beginPath(); g.arc(a, b, rr, 0, 7); g.fill(); g.stroke(); g.font = (inV && !sel ? 9 : 13) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(sp.icon, a, b + 1); g.textBaseline = 'alphabetic';
        if ((!this.mobile && !inV) || sel) label(sp.at[0], sp.at[1] + 25 / s, sp.name, col, 'bold 11px sans-serif'); }
      const p = app.profile, wp = p && p.ow && p.ow.wp; if (wp) { g.fillStyle = '#ffc83a'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(wp[0]), Z(wp[1]) - 11); g.lineTo(X(wp[0]) + 7, Z(wp[1])); g.lineTo(X(wp[0]), Z(wp[1]) + 11); g.lineTo(X(wp[0]) - 7, Z(wp[1])); g.closePath(); g.fill(); g.stroke(); }
      const pl = app.game.player; if (pl) { g.save(); g.translate(X(pl.pos.x), Z(pl.pos.z)); g.rotate(Math.PI - pl.yaw); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke(); g.restore(); if (wp) label((pl.pos.x + wp[0]) / 2, (pl.pos.z + wp[1]) / 2, Math.round(Math.hypot(wp[0] - pl.pos.x, wp[1] - pl.pos.z)) + ' m', '#ffd977', 'bold 13px sans-serif'); } };
    const info = hh('p', { class: 'owSpotInfo', id: 'owSpotInfo', style: { textAlign: 'center', minHeight: '1.3em', margin: '.3rem 0 0', fontWeight: '700' } }, '');
    const pick = (sp) => { this.setWp(sp, false); info.textContent = `\ud83d\udccd ${sp.icon} ${sp.name} \u00b7 ${sp.sub} \u00b7 waypoint set`; draw(); };
    c.addEventListener('click', e => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * 2 * H - H, z = (e.clientY - r.top) / r.height * 2 * H - H; const p = app.profile; if (!p) return; p.ow = p.ow || { v: 1 };
      const hit = spotsShown(p).map(sp => [sp, Math.hypot(sp.at[0] - x, sp.at[1] - z) * s]).filter(q => q[1] < 18).sort((a, b) => a[1] - b[1])[0]; if (hit) { if (p.ow.wpId === hit[0].id) { p.ow.wp = null; p.ow.wpId = null; info.textContent = 'Waypoint cleared'; draw(); return; } pick(hit[0]); return; }
      const wp = p.ow.wp; p.ow.wpId = null; p.ow.wp = wp && Math.hypot(wp[0] - x, wp[1] - z) < 60 ? null : [Math.round(x), Math.round(z)]; info.textContent = ''; draw(); });
    draw(); el.append(info, h('p', { class: 'muted', style: { textAlign: 'center' } }, 'Tap the map to set a waypoint (a gold beam in the world and a pin on the minimap). Tap a marker to head for that place. Tap it again to clear it.'));
    // the places list: every shown spot, grouped, one tap to set it as the waypoint (stage 2a)
    const p = app.profile, pl = app.game.player, list = hh('div', { class: 'owPlaces', id: 'owPlaces' });
    for (const [cat, [title, col]] of Object.entries(SP.CAT)) { const L = spotsShown(p).filter(sp => sp.cat === cat); if (!L.length) continue; list.append(hh('h4', { style: { color: col, margin: '.6rem 0 .25rem' } }, title));
      for (const sp of L) { const d = pl ? Math.round(Math.hypot(sp.at[0] - pl.pos.x, sp.at[1] - pl.pos.z)) : 0;
        list.append(hh('div', { class: 'owPlace', 'data-spot': sp.id, style: { display: 'flex', alignItems: 'center', gap: '.5rem', padding: '.3rem 0', borderBottom: '1px solid rgba(255,255,255,.08)' } }, hh('span', { style: { fontSize: '1.2rem', width: '1.6rem', textAlign: 'center' } }, sp.icon),
          hh('div', { style: { flex: '1', minWidth: '0' } }, hh('b', {}, sp.name), hh('div', { class: 'muted', style: { fontSize: '.8rem' } }, `${sp.sub} \u00b7 ${REG.regionName(sp.at[0], sp.at[1])}${pl ? ' \u00b7 ' + (d > 999 ? (d / 1000).toFixed(1) + ' km' : d + ' m') : ''}`)),
          hh('button', { class: 'btn small', 'data-spotwp': sp.id, onclick: () => pick(sp) }, '\ud83d\udccd Waypoint'))); } }
    el.append(list); }
}

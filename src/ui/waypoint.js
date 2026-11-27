// 1.2 mission waypoint (Trae: "for mission can we add like an arrow or sum to show where to go?"): a floating gold marker over the
// current mission / quest-step target, an edge arrow with the distance when it is off-screen, and a pin on the minimap.
// Targets: the tracked village quest step (from the village chunk) or the tracked base mission. Settings → Game → Mission waypoint (body.noWP hides it).
import * as THREE from 'three';
import { h } from './dom.js';
import { MISSIONS } from '../core/data.js';
import { LOC, groundAt } from '../core/terrain.js';
import * as S from '../core/state.js';
import * as B from '../core/bounties.js';
import { missionProgress } from '../core/state.js';
import { SB_SHRINE } from '../core/sealQuest.js';
import { assetBase } from '../game/g3dHost.js';
import { VERSION } from '../core/version.js';
import { EQ, eqActive, eqStep, eqOf, eqCancel, EQ_KAITO, EQ_RENJI } from '../game/eyeQuest.js';
import { isCel, questStep, ensureCel, cancelCel } from '../core/celQuest.js';
import { CEL_SHRINE } from '../core/celData.js';
import { clanMissions, cpOf, beastInfo } from '../core/progress.js';
import { CLANS } from '../core/data.js';
import { RIN_LOC } from '../core/rinData.js';
import { clanOff } from '../core/clanOff.js';
import { sfx } from '../game/audio.js';
import { examFor, STEPS, DUEL_AT, stepLabel, cancelExam } from '../core/exams.js';

const GOLD = 0xffc83a;
export function createWaypoint(app) {
  const { game } = app;
  const css = `.wpLayer{position:fixed;inset:0;pointer-events:none;z-index:6}.wpArrow,.wpTag{position:absolute;left:0;top:0;display:none;will-change:transform}
.wpArrow i{display:block;width:0;height:0;border-top:13px solid transparent;border-bottom:13px solid transparent;border-left:26px solid #ffc83a;filter:drop-shadow(0 0 4px rgba(0,0,0,.8)) drop-shadow(0 0 2px #c8323c);transform-origin:50% 50%}
.wpArrow b,.wpTag b{display:block;margin-top:4px;font:700 12px/1 system-ui,sans-serif;color:#ffd977;background:rgba(26,20,22,.82);border:1px solid #c8323c;border-radius:9px;padding:3px 7px;white-space:nowrap;text-align:center;transform:translateX(-25%)}
.wpTag b{transform:none}body.noWP .wpLayer{display:none}`;
  document.head.append(h('style', { id: 'wpCss' }, css));
  const layer = h('div', { class: 'wpLayer', 'aria-hidden': 'true' });
  const arrow = h('div', { class: 'wpArrow' }, h('i'), h('b', {}, ''));
  const tag = h('div', { class: 'wpTag' }, h('b', {}, ''));
  layer.append(arrow, tag); document.getElementById('ui').append(layer);
  let mk = null, sceneOf = null, tgt = null, scanT = 0, lastB, lastV, pref = 'vx'; const V = new THREE.Vector3(), C = new THREE.Vector3();
  function marker() { if (mk && sceneOf === game.scene) return mk; if (mk && mk.parent) mk.parent.remove(mk);
    const g = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.95, depthTest: false });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mat); gem.scale.y = 1.5; gem.renderOrder = 999; g.add(gem);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 24), new THREE.MeshBasicMaterial({ color: 0xc8323c, transparent: true, opacity: 0.85, depthTest: false })); ring.rotation.x = Math.PI / 2; ring.renderOrder = 999; g.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 30, 6, 1, true), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending })); beam.position.y = 15; g.add(beam);
    g.userData = { gem, ring, beam }; game.scene.add(g); sceneOf = game.scene; mk = g; return g; }
  const near = (list, pl) => { let b = null, bd = 1e9; for (const o of list) { const d = Math.hypot(o[0] - pl.pos.x, o[1] - pl.pos.z); if (d < bd) { bd = d; b = o; } } return b; };
  function baseTarget(pl) { const p = pl.profile; const id = p.missions && p.missions.tracked; const mp = id && missionProgress(p, id); if (!mp || mp.progress >= mp.m.count) return null; const m = mp.m;
    if (m.type === 'chain') { const s = p.sb || {}; if (!s.beast) return null; if (s.step === 0) { const n = game.npcs.find(n => n.def && n.def.id === 'kushiro'); return n ? { x: n.pos.x, z: n.pos.z, y: 2.9, label: 'Talk to Kushiro' } : null; } if (s.step >= 2) return { x: SB_SHRINE[0], z: SB_SHRINE[1] + 1.8, y: 3, label: 'Old Sealing Shrine' }; return null; } // v1.117.4b Sealed Beast trial
    if (m.type === 'talk') { const n = game.npcs.find(n => n.def && n.def.id === m.target); return n ? { x: n.pos.x, z: n.pos.z, y: 2.9, label: m.title } : null; }
    if (m.type === 'collect' && m.target === 'herb') { const hb = near((game.herbs || []).filter(x => x.alive).map(x => [x.x, x.z]), pl); return hb ? { x: hb[0], z: hb[1], y: 1.2, label: m.title } : null; }
    if (m.type === 'kill' && m.target === 'boss') { const b = game.boss && !game.boss.dead ? [game.boss.pos.x, game.boss.pos.z] : LOC.arena; return { x: b[0], z: b[1], y: 3, label: m.title }; }
    if (m.type === 'kill') { const e = near(game.enemies.filter(e => !e.dead && !e.isDummy && e.kind === 'rogue' && !e.vxKind).map(e => [e.pos.x, e.pos.z]), pl) || LOC.campA; return { x: e[0], z: e[1], y: 2.8, label: m.title }; }
    if (m.type === 'train') { const d = near(game.enemies.filter(e => e.isDummy).map(e => [e.pos.x, e.pos.z]), pl) || LOC.training; return { x: d[0], z: d[1], y: 2.6, label: m.title }; }
    return null; }
  function find() { const pl = game.player; if (!pl || pl.dead) return null; const rt = game.vx && game.vx.rt; const vt = rt && rt.wayTarget ? rt.wayTarget() : null;
    const qt = window.SL && SL.__qt; if (qt) { const r = qt.way(pl, baseTarget); if (r !== undefined) return r; } // v1.120.24i shared tracker (qt.js) picks the target
    const ckt = game.ck && game.ck.wayTarget(); if (ckt) return ckt; // v1.118 a tracked clan-pack stage (Clan Details → Track)
    const p = pl.profile, bt = baseTarget(pl); const bk = p.missions && p.missions.tracked, vk = p.vx && p.vx.track;
    if (bk !== lastB) { lastB = bk; if (bk) pref = 'base'; } if (vk !== lastV) { lastV = vk; if (vk) pref = 'vx'; }
    if (vt && bt) return pref === 'base' ? bt : vt; return vt || bt; }
  let qtL = 0;
  function update(dt) {
    if (!qtL && app.playing) { qtL = 1; import(new URL('../qt3.js?v=' + VERSION, new URL(assetBase(), location.href)).href).then(m => m.init({ game, app, S, B, LOC, CLANS, EQ, eqActive, eqStep, eqOf, eqCancel, EQ_KAITO, EQ_RENJI, isCel, questStep, ensureCel, cancelCel, CEL_SHRINE, clanMissions, cpOf, beastInfo, RIN_LOC, clanOff, sfx, EX: { examFor, STEPS, DUEL_AT, stepLabel, cancelExam } })).catch(() => setTimeout(() => { qtL = 0; }, 30000)); }
    scanT -= dt; if (scanT <= 0) { scanT = 0.25; tgt = app.playing && !document.body.classList.contains('noWP') ? find() : null; }
    const pl = game.player; const on = !!(tgt && pl);
    if (!on) { if (mk) mk.visible = false; arrow.style.display = 'none'; tag.style.display = 'none'; return; }
    const g = marker(); g.visible = true; const t = performance.now() / 1000; const gy = groundAt(tgt.x, tgt.z);
    g.position.set(tgt.x, (Number.isFinite(gy) ? gy : 0) + (tgt.y || 2.5) + Math.sin(t * 2.4) * 0.15, tgt.z); g.userData.gem.rotation.y = t * 1.8; g.userData.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.08);
    const dist = Math.hypot(tgt.x - pl.pos.x, tgt.z - pl.pos.z); g.userData.beam.visible = dist > 8;
    const W = innerWidth, H = innerHeight; V.copy(g.position).project(game.camera); const behind = V.z > 1 || C.copy(g.position).applyMatrix4(game.camera.matrixWorldInverse).z > 0; let sx = (V.x + 1) / 2 * W, sy = (1 - V.y) / 2 * H;
    const m = Math.min(W, H) * 0.09 + 30; const inside = !behind && sx > m && sx < W - m && sy > m && sy < H - m; const dtxt = dist < 1000 ? Math.round(dist) + ' m' : (dist / 1000).toFixed(1) + ' km';
    if (inside) { arrow.style.display = 'none'; tag.style.display = 'block'; tag.style.transform = `translate(${sx}px, ${sy - 34}px) translate(-50%, -100%)`; tag.firstChild.textContent = dtxt; return; }
    tag.style.display = 'none'; arrow.style.display = 'block';
    // direction to the target in screen space; when it is behind the camera use the flat bearing relative to the camera yaw
    C.copy(g.position).applyMatrix4(game.camera.matrixWorldInverse); // camera space: +x right, +y up, -z ahead
    let ax, ay; if (C.z > 0) { ax = C.x; ay = Math.abs(C.z) * 0.6 + Math.abs(C.x) * 0.15; } // behind you: point down and to the side to turn toward
    else { ax = sx - W / 2; ay = sy - H / 2; }
    const ang = Math.atan2(ay, ax); const hw = W / 2 - m, hh = H / 2 - m; const k = Math.min(hw / Math.max(1e-3, Math.abs(Math.cos(ang))), hh / Math.max(1e-3, Math.abs(Math.sin(ang))));
    const px = W / 2 + Math.cos(ang) * k, py = H / 2 + Math.sin(ang) * k;
    arrow.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%)`; arrow.firstChild.style.transform = `rotate(${ang}rad)`; arrow.lastChild.textContent = dtxt;
    arrow.dataset.ang = ang.toFixed(2);
  }
  // minimap pin (called inside the minimap's rotated frame)
  function mini(ctx, tx, tz, R) { if (!tgt) return; let x = tx(tgt.x), z = tz(tgt.z); const d = Math.hypot(x, z), lim = R - 9; if (d > lim) { x *= lim / d; z *= lim / d; }
    ctx.save(); ctx.translate(x, z); ctx.fillStyle = '#ffc83a'; ctx.strokeStyle = '#1a1416'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 0); ctx.lineTo(0, 7); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  const api = { update, mini, get target() { return tgt; }, el: arrow }; if (window.SL) window.SL.__wp = api; return api;
}

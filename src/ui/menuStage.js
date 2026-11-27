// v1.118.3 main menu stage (Trae, Nov 10 10:45 PM): the player's own full-body character stands on the moonlit plaza in the middle of the
// menu and loops through 20 idle animations (stretching, scratching his head, shadow boxing, ...) with smooth blends and a breathing pose between them.
// Its own small transparent WebGL canvas over the background; the same buildCharacter() model the game uses. Disposes itself when the menu goes away.
import * as THREE from 'three';
import { buildCharacter } from '../game/character.js';
import { CLANS } from '../core/data.js';

const SEALS = [[[-1.252, 0.381, -0.102, 1.132], [-1.256, 0.381, -0.094, 1.131]], [[-1.957, 0.381, 0.006, 1.054], [-1.95, 0.381, -0.008, 1.053]], [[-1.237, 0.381, 0.286, 1.05], [-1.571, 0.381, -0.001, 1.189]]];
const S = (l, r) => ({ lA: l[0], lAz: l[1], lE: l[2], lEz: l[3], rA: r[0], rAz: -r[1], rE: r[2], rEz: -r[3], shZ: 0.1, hX: 0.14, lL: 0.1, rL: -0.1, lK: 0.18, rK: 0.18 });
const sq = c => ({ lL: -c, rL: -c, lK: 2 * c, rK: 2 * c, bY: -0.84 * (1 - Math.cos(c)) }); // squat that keeps both feet planted
const GUARD = { lA: -1.25, rA: -1.15, lE: -1.95, rE: -2.0, lAz: 0.22, rAz: -0.22, lL: -0.28, rL: 0.22, lK: 0.25, rK: 0.25, bY: -0.04, hX: 0.08 };
const W = (k, t) => Math.sin(t * k);
// keys: [time s, channels]; a channel missing from a key is the breathing base at that moment. add(t, dur) layers small oscillations on top.
export const IDLES = [
  { id: 'stretch', name: 'Big stretch', dur: 4.2, keys: [[0.9, { lA: -2.85, rA: -2.85, lAz: -0.42, rAz: 0.42, lE: -0.15, rE: -0.15, bY: 0.035, tX: -0.12, hX: -0.3 }], [2.7, { lA: -2.95, rA: -2.95, lAz: -0.48, rAz: 0.48, lE: -0.05, rE: -0.05, bY: 0.05, tX: -0.18, hX: -0.35 }], [3.4, { lA: 0.1, rA: 0.1, lAz: -0.25, rAz: 0.25, bY: -0.02, hX: 0.05 }]] },
  { id: 'scratch', name: 'Scratch head', dur: 3.8, keys: [[0.7, { rA: -0.4, rAz: 2.5, rEz: 2.05, rE: -0.35, hZ: -0.2, hX: 0.14, tZ: 0.05 }], [3.0, { rA: -0.4, rAz: 2.5, rEz: 2.05, rE: -0.35, hZ: -0.24, hX: 0.16, tZ: 0.05 }]], add: (t, d, P) => { if (t > 0.7 && t < 3.0) { P.rEz += W(22, t) * 0.12; P.rAz += W(22, t + 0.4) * 0.05; } } },
  { id: 'look', name: 'Look around', dur: 5.0, keys: [[0.8, { hY: 0.75, tY: 0.25, hX: -0.05 }], [1.9, { hY: 0.78, tY: 0.27 }], [2.9, { hY: -0.75, tY: -0.25, hX: 0.04 }], [4.0, { hY: -0.72, tY: -0.24 }]] },
  { id: 'knuckles', name: 'Crack knuckles', dur: 4.0, keys: [[0.6, S(SEALS[0][0], SEALS[0][1])], [1.8, { ...S(SEALS[0][0], SEALS[0][1]), hX: 0.25 }], [2.4, { lA: -1.5, rA: -1.5, lE: -0.08, rE: -0.08, lAz: 0.42, rAz: -0.42, shZ: 0.1, tX: 0.06, hX: 0.05 }], [3.2, { lA: -1.52, rA: -1.52, lE: -0.05, rE: -0.05, lAz: 0.44, rAz: -0.44, shZ: 0.1, tX: 0.08 }]], add: (t, d, P) => { if (t > 0.7 && t < 1.8) { const k = Math.max(0, W(9, t)); P.lE -= k * 0.25; P.rE -= k * 0.25; P.hZ = (P.hZ || 0) + k * 0.08; } } },
  { id: 'shoulders', name: 'Roll shoulders', dur: 3.8, keys: [[0.5, { lAz: -0.12, rAz: 0.12, hX: 0.05 }], [3.3, { lAz: -0.12, rAz: 0.12, hX: 0.05 }]], add: (t, d, P, w) => { const a = t * 5.2; P.shY = (P.shY || 0) + Math.sin(a) * 0.055 * w; P.shZ = (P.shZ || 0) + Math.cos(a) * 0.05 * w; P.lA += Math.cos(a) * 0.12 * w; P.rA += Math.cos(a) * 0.12 * w; P.hX += Math.sin(a) * 0.04 * w; } },
  { id: 'yawn', name: 'Yawn', dur: 4.0, keys: [[0.8, { lAz: -2.55, lE: -0.4, rA: -1.25, rE: -2.3, rAz: -0.78, hX: -0.38, tX: -0.1, bY: 0.03 }], [2.6, { lAz: -2.65, lE: -0.3, rA: -1.3, rE: -2.35, rAz: -0.8, hX: -0.42, tX: -0.12, bY: 0.04 }], [3.3, { hX: 0.12, bY: -0.01 }]] },
  { id: 'sleeve', name: 'Check sleeve', dur: 3.8, keys: [[0.7, { lA: -0.6, lE: -1.25, lEz: 0.95, lAz: 0.15, rA: -0.55, rE: -1.3, rEz: -0.6, rAz: -0.2, hX: 0.38, hY: -0.25, tY: -0.12 }], [2.9, { lA: -0.62, lE: -1.3, lEz: 0.9, lAz: 0.15, rA: -0.6, rE: -1.25, rEz: -0.75, rAz: -0.2, hX: 0.4, hY: -0.22, tY: -0.12 }]], add: (t, d, P, w) => { if (t > 0.8 && t < 2.8) P.rEz += W(14, t) * 0.12 * w; } },
  { id: 'headband', name: 'Tie headband', dur: 3.8, keys: [[0.8, { lAz: -2.75, lEz: -2.55, lA: 0.25, rAz: 2.75, rEz: 2.55, rA: 0.25, hX: 0.22 }], [2.6, { lAz: -2.8, lEz: -2.5, lA: 0.3, rAz: 2.8, rEz: 2.5, rA: 0.3, hX: 0.25 }]], add: (t, d, P, w) => { if (t > 1 && t < 2.6) { const k = Math.max(0, W(10, t)); P.lAz -= k * 0.12; P.rAz += k * 0.12; } } },
  { id: 'crossed', name: 'Arms crossed, tap foot', dur: 4.6, keys: [[0.7, { lA: -0.95, lE: -1.55, lAz: 0.42, lEz: 1.25, rA: -1.05, rE: -1.5, rAz: -0.42, rEz: -1.3, shZ: 0.06, rL: -0.18, rK: 0.1, hZ: 0.06, hX: -0.03 }], [3.9, { lA: -0.95, lE: -1.55, lAz: 0.42, lEz: 1.25, rA: -1.05, rE: -1.5, rAz: -0.42, rEz: -1.3, shZ: 0.06, rL: -0.2, rK: 0.1, hZ: 0.08 }]], add: (t, d, P, w) => { if (t > 0.8 && t < 3.9) { const k = Math.max(0, W(11, t)); P.rK += k * 0.28 * w; P.rL -= k * 0.08 * w; } } },
  { id: 'bounce', name: 'Warm-up bounce', dur: 3.6, keys: [[0.4, { lA: 0.05, rA: 0.05, lAz: -0.22, rAz: 0.22, lE: -0.5, rE: -0.5 }], [3.2, { lA: 0.05, rA: 0.05, lAz: -0.22, rAz: 0.22, lE: -0.5, rE: -0.5 }]], add: (t, d, P, w) => { const b = Math.abs(W(7.5, t)); P.bY += (b * 0.07 - 0.035) * w; P.lK += (1 - b) * 0.25 * w; P.rK += (1 - b) * 0.25 * w; P.lL -= (1 - b) * 0.12 * w; P.rL -= (1 - b) * 0.12 * w; P.lE += W(15, t) * 0.2 * w; P.rE -= W(15, t) * 0.2 * w; P.hX += (b - 0.5) * 0.06 * w; } },
  { id: 'side', name: 'Side stretch', dur: 5.2, keys: [[0.9, { lAz: -2.85, lE: -0.25, rAz: 0.3, rA: 0.1, tZ: -0.32, hZ: -0.12 }], [1.9, { lAz: -2.9, lE: -0.2, rAz: 0.32, tZ: -0.36, hZ: -0.14 }], [3.1, { rAz: 2.85, rE: -0.25, lAz: -0.3, lA: 0.1, tZ: 0.32, hZ: 0.12 }], [4.1, { rAz: 2.9, rE: -0.2, lAz: -0.32, tZ: 0.36, hZ: 0.14 }]] },
  { id: 'shadowbox', name: 'Shadow boxing', dur: 4.4, keys: [[0.5, GUARD], [0.75, { ...GUARD, lA: -1.58, lE: -0.08, lAz: 0.12, tY: 0.34, hX: 0.04 }], [1.0, GUARD], [1.3, { ...GUARD, rA: -1.6, rE: -0.06, rAz: -0.14, tY: -0.5, bY: -0.07 }], [1.6, GUARD], [1.85, { ...GUARD, lA: -1.58, lE: -0.08, lAz: 0.12, tY: 0.34 }], [2.05, GUARD], [2.3, { ...GUARD, lA: -1.58, lE: -0.08, lAz: 0.12, tY: 0.34 }], [2.55, GUARD], [2.9, { ...GUARD, rA: -1.95, rE: -0.9, rAz: 0.35, tY: -0.6, bY: -0.1 }], [3.3, GUARD], [3.8, GUARD]] },
  { id: 'signs', name: 'Hand-sign practice', dur: 3.9, keys: [[0.5, S(...SEALS[0])], [1.2, S(...SEALS[0])], [1.45, S(...SEALS[1])], [2.1, S(...SEALS[1])], [2.35, S(...SEALS[2])], [3.1, { ...S(...SEALS[2]), hX: 0.0, bY: -0.03 }]] },
  { id: 'wave', name: 'Wave', dur: 3.4, keys: [[0.6, { rA: -0.3, rAz: 1.75, rEz: 1.25, hZ: 0.1, hY: 0.05, tZ: -0.04 }], [2.7, { rA: -0.3, rAz: 1.8, rEz: 1.25, hZ: 0.1, hY: 0.05, tZ: -0.04 }]], add: (t, d, P, w) => { if (t > 0.5 && t < 2.8) P.rEz += W(11, t) * 0.38 * w; } },
  { id: 'crouch', name: 'Crouch and rise', dur: 4.0, keys: [[0.9, { ...sq(1.05), tX: 0.45, hX: -0.3, lA: -0.75, rA: -0.75, lE: -0.4, rE: -0.4, lAz: 0.05, rAz: -0.05 }], [2.6, { ...sq(1.08), tX: 0.48, hX: -0.32, lA: -0.8, rA: -0.8, lE: -0.4, rE: -0.4, lAz: 0.05, rAz: -0.05 }], [3.3, { bY: 0.02, hX: -0.05 }]], add: (t, d, P, w) => { if (t > 1 && t < 2.6) P.hY = (P.hY || 0) + W(2.6, t - 1) * 0.35 * w; } },
  { id: 'kick', name: 'Front kick', dur: 3.6, keys: [[0.6, { ...GUARD, lL: 0, rL: 0, lK: 0.2, rK: 0.2 }], [1.0, { ...GUARD, rL: -1.35, rK: 1.75, lK: 0.22, lL: 0.05, tX: -0.1 }], [1.22, { ...GUARD, rL: -1.55, rK: 0.05, lK: 0.18, lL: 0.08, tX: -0.24, hX: 0.15 }], [1.5, { ...GUARD, rL: -1.35, rK: 1.75, lK: 0.22, tX: -0.1 }], [1.9, { ...GUARD, lL: -0.28, rL: 0.22 }], [2.9, GUARD]] },
  { id: 'moon', name: 'Look up at the moon', dur: 4.6, keys: [[1.0, { hX: -0.5, hY: 0.35, tY: 0.18, rA: -2.25, rE: -1.75, rAz: -0.32, tX: -0.06 }], [3.6, { hX: -0.55, hY: 0.4, tY: 0.2, rA: -2.25, rE: -1.75, rAz: -0.32, tX: -0.07 }]] },
  { id: 'dust', name: 'Dust off clothes', dur: 3.8, keys: [[0.5, { hX: 0.38, tX: 0.12, lA: -0.45, rA: -0.45, lE: -0.7, rE: -0.7, lAz: 0.25, rAz: -0.25 }], [3.2, { hX: 0.38, tX: 0.12, lA: -0.45, rA: -0.45, lE: -0.7, rE: -0.7, lAz: 0.25, rAz: -0.25 }]], add: (t, d, P, w) => { if (t > 0.5 && t < 3.2) { const k = W(10, t); P.lA += Math.max(0, k) * 0.4 * w; P.rA += Math.max(0, -k) * 0.4 * w; P.lE += Math.max(0, k) * 0.3 * w; P.rE += Math.max(0, -k) * 0.3 * w; } } },
  { id: 'armstretch', name: 'Cross-arm stretch', dur: 4.8, keys: [[0.8, { rA: -1.5, rAz: -0.95, rE: -0.05, lA: -1.15, lE: -1.6, lAz: 0.3, lEz: 0.4, shZ: 0.06, hY: 0.35 }], [2.0, { rA: -1.5, rAz: -1.0, rE: -0.05, lA: -1.15, lE: -1.6, lAz: 0.3, lEz: 0.4, shZ: 0.06, hY: 0.38 }], [2.8, { lA: -1.5, lAz: 0.95, lE: -0.05, rA: -1.15, rE: -1.6, rAz: -0.3, rEz: -0.4, shZ: 0.06, hY: -0.35 }], [4.0, { lA: -1.5, lAz: 1.0, lE: -0.05, rA: -1.15, rE: -1.6, rAz: -0.3, rEz: -0.4, shZ: 0.06, hY: -0.38 }]] },
  { id: 'neck', name: 'Neck stretch', dur: 4.6, keys: [[0.8, { hZ: 0.42, hX: 0.05, rAz: 2.3, rEz: 2.0, rA: -0.1 }], [1.9, { hZ: 0.46, hX: 0.06, rAz: 2.3, rEz: 2.05, rA: -0.1 }], [2.7, { hZ: -0.42, hX: 0.05, lAz: -2.3, lEz: -2.0, lA: -0.1 }], [3.8, { hZ: -0.46, hX: 0.06, lAz: -2.3, lEz: -2.05, lA: -0.1 }]] },
];
const CH = ['bY', 'bX', 'bZ', 'tX', 'tY', 'tZ', 'hX', 'hY', 'hZ', 'lA', 'lAz', 'lE', 'lEz', 'rA', 'rAz', 'rE', 'rEz', 'lL', 'rL', 'lK', 'rK', 'shZ', 'shY', 'sway', 'sq'];
const ease = x => x * x * (3 - 2 * x);
export function basePose(now) {
  const b = Math.sin(now * 2.1), ws = Math.sin(now * 0.5);
  return { bY: b * 0.012, bX: 0, bZ: ws * 0.025, tX: b * 0.012, tY: 0, tZ: 0, hX: 0.02 - b * 0.02, hY: Math.sin(now * 0.31) * 0.08, hZ: 0, lA: 0.06 + b * 0.03, lAz: -0.07, lE: -0.22, lEz: 0, rA: 0.06 - b * 0.03, rAz: 0.07, rE: -0.22, rEz: 0, lL: -Math.max(0, ws) * 0.09, rL: -Math.max(0, -ws) * 0.09, lK: Math.max(0, ws) * 0.2, rK: Math.max(0, -ws) * 0.2, shZ: 0, shY: 0, sway: ws * 0.025, sq: 1 + b * 0.012 };
}
// pose of clip c at local time t (s), blended over the breathing base
export function clipPose(c, t, base) {
  const keys = [[0, {}], ...c.keys, [c.dur, {}]]; let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= t) i++;
  const [t0, a] = keys[i], [t1, b] = keys[i + 1], k = ease(Math.min(1, Math.max(0, (t - t0) / Math.max(0.001, t1 - t0))));
  const P = {}; for (const ch of CH) { const va = ch in a ? a[ch] : base[ch], vb = ch in b ? b[ch] : base[ch]; P[ch] = va + (vb - va) * k; }
  const w = ease(Math.min(1, t / 0.5, (c.dur - t) / 0.5)); if (c.add) c.add(t, c.dur, P, Math.max(0, w)); return P;
}
export function applyPose(m, P, sh0, dt) {
  const p = m.parts, L = (o, v, k) => o + (v - o) * Math.min(1, dt * k), K = 16;
  const set = (o, key, v, k = K) => { o[key] = L(o[key], v, k); };
  set(m.body.position, 'y', P.bY); set(m.body.rotation, 'x', P.bX); set(m.body.rotation, 'z', P.bZ, 6);
  set(m.body.scale, 'y', P.sq, 20); m.body.scale.x = m.body.scale.z = 1 + (1 - m.body.scale.y) * 0.5; set(p.hips.position, 'x', P.sway, 4);
  set(p.torso.rotation, 'x', P.tX); set(p.torso.rotation, 'y', P.tY); set(p.torso.rotation, 'z', P.tZ);
  set(p.head.rotation, 'x', P.hX, 10); set(p.head.rotation, 'y', P.hY, 8); set(p.head.rotation, 'z', P.hZ, 10);
  set(p.armL.sh.rotation, 'x', P.lA); set(p.armL.sh.rotation, 'z', P.lAz); set(p.armL.el.rotation, 'x', P.lE); set(p.armL.el.rotation, 'z', P.lEz);
  set(p.armR.sh.rotation, 'x', P.rA); set(p.armR.sh.rotation, 'z', P.rAz); set(p.armR.el.rotation, 'x', P.rE); set(p.armR.el.rotation, 'z', P.rEz);
  for (const [a, s0] of [[p.armL, sh0[0]], [p.armR, sh0[1]]]) { set(a.sh.position, 'z', s0.z + P.shZ, 20); set(a.sh.position, 'y', s0.y + P.shY, 20); }
  set(p.legL.hp.rotation, 'x', P.lL, 18); set(p.legR.hp.rotation, 'x', P.rL, 18); set(p.legL.kn.rotation, 'x', P.lK, 18); set(p.legR.kn.rotation, 'x', P.rK, 18);
  if (p.cloak) set(p.cloak.rotation, 'x', 0.12 + Math.max(0, -P.tX) * 0.2, 6);
}
export const DEFAULT_LOOK = { body: 'male', style: 'blocky', hairstyle: 'spiky', hair: '#1c1c24', eyes: '#3a2a1a', outfit: '#2b2b33', headband: 'none', skin: '#e8c3a0' };
// host: element the canvas goes in. save: the current save (or null). Returns { el, dispose, play(id), idles, current(), avatar(cb) }
export function menuStage(host, save, o = {}) {
  const cv = document.createElement('canvas'); cv.className = 'mmStageCv'; cv.setAttribute('aria-hidden', 'true'); host.append(cv);
  const touch = matchMedia('(pointer: coarse)').matches; const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let r; try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: !touch, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: !!o.keep }); } catch (e) { cv.remove(); return null; }
  r.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.5 : 2)); r.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(24, 0.62, 0.1, 40); cam.position.set(0, 1.55, 6.2); cam.lookAt(0, 0.98, 0);
  scene.add(new THREE.HemisphereLight(0xb8c6ff, 0x3a2633, 1.25));
  const key = new THREE.DirectionalLight(0xffd2a8, 1.7); key.position.set(-2.5, 2.2, 3.5); scene.add(key); // lantern-warm key
  const moon = new THREE.DirectionalLight(0xc4d6ff, 2.6); moon.position.set(2.2, 3.6, -3.2); scene.add(moon); // cool moon rim from behind
  const fill = new THREE.DirectionalLight(0x9aa8ff, 0.55); fill.position.set(3, 1, 2); scene.add(fill);
  // soft contact shadow on the plaza floor
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; { const g = sc.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(0.55, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.004; shadow.scale.set(1, 0.62, 1); scene.add(shadow);
  const ap = save && save.appearance ? { ...save.appearance, village: save.village, rogue: save.rogue ? 1 : 0, clanCol: (CLANS[save.clan] || {}).color } : { ...DEFAULT_LOOK };
  let m; try { m = buildCharacter(ap, { outline: !touch }); } catch (e) { m = buildCharacter({ ...DEFAULT_LOOK }, { outline: false }); }
  if (m.parts.blob) m.parts.blob.visible = false; if (m.parts.kunai) m.parts.kunai.visible = false;
  m.root.rotation.y = 0.22; scene.add(m.root);
  const sh0 = [m.parts.armL.sh.position.clone(), m.parts.armR.sh.position.clone()];
  // idle sequencer: a shuffled bag (no repeats until all 20 have played), breathing pause between clips
  let bag = [], cur = null, ct = 0, gap = 1.2, forced = o.order ? [...o.order] : null, played = 0;
  const next = () => { if (forced && forced.length) return IDLES.find(c => c.id === forced.shift()) || IDLES[0]; if (!bag.length) { bag = IDLES.slice(); for (let i = bag.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } if (cur && bag[0] === cur) bag.push(bag.shift()); } return bag.shift(); };
  let alive = true, last = performance.now(), raf = 0, W0 = 0, H0 = 0;
  const fit = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; if (w !== W0 || h !== H0) { W0 = w; H0 = h; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } };
  function step(dt) {
    const now = performance.now() / 1000; const base = basePose(now); let P = base;
    if (!reduce) { if (cur) { ct += dt; if (ct >= cur.dur) { cur = null; ct = 0; gap = 0.9 + Math.random() * 1.3; } else P = clipPose(cur, ct, base); } else { gap -= dt; if (gap <= 0) { cur = next(); ct = 0; played++; host.dataset.idle = cur.id; host.dataset.played = String(played); } } }
    applyPose(m, P, sh0, dt);
  }
  function loop(t) {
    if (!alive) return; if (!cv.isConnected) { dispose(); return; } raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (t - last) / 1000); last = t; if (document.hidden) return; fit(); step(dt); r.render(scene, cam);
  }
  function dispose() { if (!alive) return; alive = false; cancelAnimationFrame(raf); scene.traverse(x => { if (x.geometry) x.geometry.dispose(); }); r.dispose(); try { r.forceContextLoss(); } catch (e) {} }
  // a head-and-shoulders portrait of this same model for the player card
  function avatar() { try { const rt = new THREE.WebGLRenderTarget(160, 160); const c2 = new THREE.PerspectiveCamera(22, 1, 0.1, 20); const hp = new THREE.Vector3(); m.parts.head.getWorldPosition(hp);
      c2.position.set(hp.x + 0.35, hp.y + 0.05, hp.z + 2.1); c2.lookAt(hp.x, hp.y - 0.02, hp.z); r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, c2);
      const px = new Uint8Array(160 * 160 * 4); r.readRenderTargetPixels(rt, 0, 0, 160, 160, px); r.setRenderTarget(null); rt.dispose();
      const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'), id = g.createImageData(160, 160);
      for (let y = 0; y < 160; y++) id.data.set(px.subarray((159 - y) * 640, (160 - y) * 640), y * 640); g.putImageData(id, 0, 0); return c.toDataURL('image/png'); } catch (e) { return null; } }
  if (o.manual) { window.__mmStep = (dt, n = 1) => { for (let i = 0; i < n; i++) step(dt); fit(); r.render(scene, cam); return cur ? cur.id : 'breathe'; }; step(0); fit(); r.render(scene, cam); }
  else { step(0); fit(); raf = requestAnimationFrame(loop); }
  const box = new THREE.Box3().setFromObject(m.root), topY = box.max.y;
  // where the feet (y=0) and the top of the head land in a canvas of this aspect, as fractions of its height from the top
  const frame = a => { cam.aspect = a; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); W0 = 0; const g = new THREE.Vector3(0, 0, 0).project(cam), t = new THREE.Vector3(0, topY, 0).project(cam); return { ground: (1 - g.y) / 2, top: (1 - t.y) / 2 }; };
  return { el: cv, dispose, avatar, frame, clip: id => IDLES.find(x => x.id === id), idles: IDLES.map(c => c.id), current: () => (cur ? cur.id : 'breathe'), play: id => { const c = IDLES.find(x => x.id === id); if (c) { cur = c; ct = 0; host.dataset.idle = c.id; } }, model: m, cam };
}

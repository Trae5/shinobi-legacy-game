// v1.118 blocky avatar (Trae, Nov 10): rounded-cube head, square torso, rectangular limbs with soft bevels, plus two layered hair styles.
// Same pivots and offsets as the classic rig (hips/torso/head/arm sh+el/leg hp+kn, eyes on the head front at z≈0.25), so animations,
// attack poses, dojutsu overlays, coats, auras and remote players attach exactly as before. Everything is merged by character.js bake().
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toon, rng, outlineMat } from './gfx.js';

const RB = (w, h, d, r = 0.035, s = 1) => LITE ? chamfer(w, h, d, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002)) : new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002));
// v1.117.6 NPC "lite" blocky (Trae, 8:11 PM: "can we give all the NPC the new body's"): the same blocks with a one-step chamfered edge
// (44 triangles) instead of a rounded bevel (108-300), so a villager costs about what the classic NPC did. Cached by size: bake() clones
// before merging, so one source geometry serves every NPC. The player and remote players never build in lite mode.
export const tagHT = (g, t, from = 0) => g.children.slice(from).forEach(c => c.traverse(o => { o.userData.tg = t; })); // v1.120.14 polish: 1 band, 2 hair (bake keeps them as vertex ranges)
let LITE = false; export const setBlockyLite = v => { LITE = !!v; };
const CH = new Map();
function chamfer(w, h, d, r) {
  const key = [w, h, d, r].map(v => v.toFixed(4)).join(','); let g = CH.get(key); if (g) return g;
  const e = [w / 2, h / 2, d / 2], c = Math.min(r, e[0] * 0.45, e[1] * 0.45, e[2] * 0.45);
  const P = (sx, sy, sz, k) => { const s = [sx, sy, sz], v = [0, 1, 2].map(i => s[i] * (i === k ? e[i] : e[i] - c)); return new THREE.Vector3(...v); };
  const polys = [], S = [-1, 1];
  for (let k = 0; k < 3; k++) for (const s of S) { const pts = []; for (const a of S) for (const b2 of S) { const sg = [0, 0, 0]; sg[k] = s; sg[(k + 1) % 3] = a; sg[(k + 2) % 3] = b2; pts.push(P(...sg, k)); } polys.push(pts); } // 6 faces
  for (let k = 0; k < 3; k++) { const i = (k + 1) % 3, j = (k + 2) % 3; for (const si of S) for (const sj of S) { const pts = []; for (const sk of S) { const sg = [0, 0, 0]; sg[i] = si; sg[j] = sj; sg[k] = sk; pts.push(P(...sg, i), P(...sg, j)); } polys.push(pts); } } // 12 edges
  for (const sx of S) for (const sy of S) for (const sz of S) polys.push([P(sx, sy, sz, 0), P(sx, sy, sz, 1), P(sx, sy, sz, 2)]); // 8 corners
  const pos = [], cen = new THREE.Vector3(), n = new THREE.Vector3(), u = new THREE.Vector3(), t = new THREE.Vector3();
  for (const pts of polys) {
    cen.set(0, 0, 0); pts.forEach(p => cen.add(p)); cen.multiplyScalar(1 / pts.length);
    n.subVectors(pts[1], pts[0]).cross(t.subVectors(pts[2], pts[0])); if (n.lengthSq() < 1e-12) n.subVectors(pts[2], pts[1]).cross(t.subVectors(pts[3] || pts[0], pts[1]));
    if (n.dot(cen) < 0) n.negate(); n.normalize(); u.subVectors(pts[0], cen).normalize(); const v = new THREE.Vector3().crossVectors(n, u);
    const ord = pts.slice().sort((A, B) => Math.atan2(t.subVectors(A, cen).dot(v), t.subVectors(A, cen).dot(u)) - Math.atan2(t.subVectors(B, cen).dot(v), t.subVectors(B, cen).dot(u)));
    for (let q = 1; q < ord.length - 1; q++) pos.push(ord[0].x, ord[0].y, ord[0].z, ord[q].x, ord[q].y, ord[q].z, ord[q + 1].x, ord[q + 1].y, ord[q + 1].z);
  }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.userData.shared = true; CH.set(key, g); return g;
}
const UP = new THREE.Vector3(0, 1, 0);
export const BLK_SH_OUT = 0.095; // v1.117.4c: how far the widest outfit layer (the cloak side panel) reaches past the chest edge
export const HEAD_W = 0.5, HEAD_H = 0.48, HEAD_D = 0.484, HEAD_Y = 0.08; // front face at z = 0.242 (the head-front anchor; unchanged)
export const EYE_X = 0.085, EYE_Y = 0.065, IRIS_R = 0.0125;
// where a dojutsu overlay (powers.js buildEyes: disc r 0.04 x1.22 at ±0.09, 0.065, 0.252) lands on this head: centred on the iris, scaled to it
export const EYE_FIT = { x: EYE_X + 0.002, y: EYE_Y - 0.001, z: HEAD_D / 2 + 0.010, k: IRIS_R / 0.04, ky: IRIS_R * 1.15 / (0.04 * 1.22), glow: 0.45 };

// soft-edged arms that grow sleeves/coats added later (sage coat) just enough to clear the square limb
function roomyAdd(g) { g.add = function (...o) { for (const c of o) if (c && c.isMesh && c.geometry && c.geometry.type === 'CylinderGeometry') { c.scale.x *= 1.3; c.scale.z *= 1.3; } return THREE.Object3D.prototype.add.apply(this, o); }; }

export function blockyBody(ap, { mk, body, parts, fem, B, L, outfit, dark, skin, hairM, outline, mask, cloak, bandM, plateM, plateF, buildHair }) {
  const chestW = (fem ? 0.52 : 0.56) * B[0], D = 0.3 * B[1];
  const hips = new THREE.Group(); hips.position.y = 0.92; body.add(hips); parts.hips = hips;
  mk(RB(chestW * 0.96, 0.2, D * 0.95, 0.03), fem ? outfit : dark, hips, 0, -0.02, 0);
  const torso = new THREE.Group(); torso.position.y = 0.1; hips.add(torso); parts.torso = torso;
  mk(RB(chestW, 0.58, D, 0.06, 2), outfit, torso, 0, 0.3, 0);
  mk(RB(chestW + 0.02, 0.07, D + 0.02, 0.02), dark, torso, 0, 0.05, 0, false); // belt
  mk(RB(chestW * 0.55, 0.06, D * 0.78, 0.02), outfit, torso, 0, 0.6, 0, false); // collar
  mk(RB(0.2, 0.12, 0.18, 0.03), skin, torso, 0, 0.64, 0, false); // neck
  if (cloak) { const c = mk(RB(chestW + 0.12, 0.85, 0.06, 0.02), toon(cloak), torso, 0, 0.12, -D / 2 - 0.04, false); c.userData.bake = false; parts.cloak = c; }
  // head: a rounded cube
  const head = new THREE.Group(); head.position.y = 0.82; torso.add(head); parts.head = head;
  const sk = mk(RB(HEAD_W, HEAD_H, HEAD_D, ap.face === 'round' ? 0.15 : 0.1, 2), skin, head, 0, HEAD_Y, 0);
  if (ap.face === 'sharp') sk.scale.set(0.95, 1.04, 1); else if (ap.face === 'strong') sk.scale.set(1.05, 1, 1);
  // eyes (Trae, 3:43 PM: smaller, a real eye): sclera, iris, pupil, glint and a thin lid line. A dojutsu overlay is fitted INTO the iris (fitEyes).
  const eyeM = toon(ap.eyes), white = toon(0xffffff), ink = toon(0x15121c), F = HEAD_D / 2, EH = fem ? 0.04 : 0.035;
  for (const sx of [-1, 1]) { const x = sx * EYE_X;
    mk(new THREE.BoxGeometry(0.042, EH, 0.006), white, head, x, EYE_Y, F + 0.0005, false); // sclera, front at F+0.0035
    mk(new THREE.CircleGeometry(IRIS_R, 16), eyeM, head, x - sx * 0.002, EYE_Y - 0.001, F + 0.006, false).scale.y = 1.15; // iris
    mk(new THREE.CircleGeometry(0.0075, 12), ink, head, x - sx * 0.002, EYE_Y - 0.001, F + 0.008, false).scale.y = 1.15; // pupil
    mk(new THREE.CircleGeometry(0.0038, 8), white, head, x - sx * 0.002 + 0.005, EYE_Y + 0.006, F + 0.014, false); // glint
    mk(new THREE.BoxGeometry(0.05, 0.006, 0.006), ink, head, x, EYE_Y + EH / 2 + 0.002, F + 0.002, false).rotation.z = sx * -0.12; // lid line
    mk(new THREE.BoxGeometry(0.06, 0.014, 0.008), hairM, head, x, EYE_Y + 0.05, F + 0.003, false).rotation.z = sx * -0.15; // brow
  }
  if (mask || ap.mask === 'cloth') mk(RB(HEAD_W + 0.02, 0.2, 0.1, 0.03), dark, head, 0, -0.07, F - 0.03, false);
  else if (ap.mask === 'anbu' || ap.mask === 'fox') { const wm = toon(0xf4f1ea); mk(RB(0.46, 0.42, 0.05, 0.05), wm, head, 0, 0.07, F + 0.015, false);
    const red = toon(0xc21c24); for (const sx of [-1, 1]) { mk(new THREE.BoxGeometry(0.02, 0.12, 0.01), red, head, sx * 0.09, -0.03, F + 0.042, false); mk(new THREE.BoxGeometry(0.07, 0.035, 0.01), dark, head, sx * 0.085, 0.07, F + 0.042, false);
      if (ap.mask === 'fox') mk(new THREE.ConeGeometry(0.07, 0.16, 4), wm, head, sx * 0.17, 0.38, 0.04, false).rotation.set(0, Math.PI / 4, sx * -0.3); }
    if (ap.mask === 'fox') mk(new THREE.ConeGeometry(0.06, 0.12, 4), wm, head, 0, -0.02, F + 0.09, false).rotation.x = Math.PI / 2; }
  else mk(new THREE.BoxGeometry(0.075, 0.016, 0.008), toon(0x8a4a3a), head, 0, -0.075, F + 0.002, false);
  // hair: the two new layered styles are built for this head; older styles are fitted over the cube
  const hs = ap.hairstyle;
  const hairG = new THREE.Group(); head.add(hairG); // v1.120 CC: hair is built into its own group first so the headband can be fitted to it
  if (hs === 'messy' || hs === 'wavy') blockyHair(hairG, hs, hairM, outline, ap.headband === 'forehead');
  else if (BLOCKY_CLASSIC.has(hs)) blockyClassicHair(hairG, hs, hairM, outline, ap.headband === 'forehead'); // v1.117.2c: block-fitted versions of the classic styles
  else if (hs !== 'none') { const hg = new THREE.Group(); hg.scale.set(1.12, 1.02, 1.1); hg.position.y = 0.02; hairG.add(hg); buildHair(hg, hs, hairM, fem, outline); }
  const band = fitBand(hairG, ap.headband, F); // hair pieces under a bandana are tucked away; the band wraps OVER the hair, never through it
  tagHT(hairG, 2); while (hairG.children.length) head.add(hairG.children[0]); head.remove(hairG);
  // headband
  const plate = (geo, par, x, y, z) => { const pm = mk(geo, plateF, par, x, y, z, false); if (Array.isArray(plateF)) pm.userData.bake = false; return pm; };
  const hb0 = head.children.length;
  if (ap.headband === 'forehead') {
    mk(RB(band.w, 0.075, band.d, 0.03), bandM, head, 0, 0.19, 0, false);
    plate(new THREE.BoxGeometry(0.2, 0.08, 0.02), head, 0, 0.19, band.d / 2 + 0.008);
    mk(new THREE.BoxGeometry(0.035, 0.24, 0.02), bandM, head, -0.06, 0.07, -F - 0.05, false).rotation.z = 0.25;
    mk(new THREE.BoxGeometry(0.035, 0.24, 0.02), bandM, head, 0.06, 0.07, -F - 0.05, false).rotation.z = -0.25;
  } else if (ap.headband === 'bandana') {
    mk(RB(band.w, band.h, band.d, 0.07, 2), bandM, head, 0, band.y, 0, false);
    plate(new THREE.BoxGeometry(0.2, 0.08, 0.02), head, 0, 0.21, band.d / 2 + 0.01);
  }
  tagHT(head, 1, hb0);
  if (ap.headband === 'waist') {
    mk(RB(chestW + 0.05, 0.07, D + 0.05, 0.02), bandM, torso, 0, 0.0, 0, false);
    plate(new THREE.BoxGeometry(0.16, 0.07, 0.02), torso, 0, 0.0, D / 2 + 0.03);
  } else if (ap.headband === 'neck') {
    mk(RB(0.26, 0.08, 0.24, 0.03), bandM, torso, 0, 0.64, 0, false);
    plate(new THREE.BoxGeometry(0.14, 0.06, 0.02), torso, 0, 0.64, 0.13);
  }
  // arms: rectangular blocks, still split at the elbow so every attack pose bends the same way
  function arm(side) {
    // v1.117.4 (Trae, 6:50 PM: "make the blocky arms bigger"): chunkier blocks on a slightly wider shoulder; pivots/lengths unchanged so poses + held items line up
    // v1.117.4c (Trae, 8:13 PM: "the shoulder to be more longer so the arms won't be like in the clothes"): the pivot sits past the widest outfit layer
    // (cloak side panel = chestW/2 + 0.095) plus the arm cap's half-width and a gap, and a shoulder yoke on the torso bridges out to it.
    const sh = new THREE.Group(); sh.position.set(side * (chestW / 2 + BLK_SH_OUT + 0.15 * L), 0.5, 0); torso.add(sh); roomyAdd(sh);
    { const x0 = chestW / 2 - 0.04, x1 = chestW / 2 + BLK_SH_OUT + 0.06 * L; mk(RB(x1 - x0, 0.13, D * 0.86, 0.035), outfit, torso, side * (x0 + x1) / 2, 0.53, 0); } // shoulder yoke
    mk(RB(0.235 * L, 0.38, 0.235 * L, 0.05), outfit, sh, 0, -0.11, 0);
    mk(RB(0.25 * L, 0.12, 0.25 * L, 0.04), outfit, sh, 0, 0.02, 0, false); // shoulder cap
    const el = new THREE.Group(); el.position.y = -0.3; sh.add(el); roomyAdd(el);
    mk(RB(0.22 * L, 0.28, 0.22 * L, 0.045), skin, el, 0, -0.12, 0);
    if (side > 0 && ap.headband === 'arm') { mk(RB(0.26, 0.07, 0.26, 0.02), bandM, sh, 0, -0.12, 0, false); mk(new THREE.BoxGeometry(0.02, 0.05, 0.1), plateM, sh, 0.135, -0.12, 0, false); }
    mk(RB(0.235 * L, 0.08, 0.235 * L, 0.02), dark, el, 0, -0.04, 0, false); // wrap
    const hand = mk(RB(0.19, 0.15, 0.19, 0.05), skin, el, 0, -0.31, 0, false);
    return { sh, el, hand };
  }
  parts.armL = arm(-1); parts.armR = arm(1);
  function leg(side) {
    const hp = new THREE.Group(); hp.position.set(side * 0.135 * B[0], -0.06, 0); hips.add(hp);
    mk(RB(0.25 * L, 0.44, 0.27 * L, 0.04), fem ? outfit : dark, hp, 0, -0.19, 0);
    const kn = new THREE.Group(); kn.position.y = -0.42; hp.add(kn);
    mk(RB(0.235 * L, 0.36, 0.25 * L, 0.035), dark, kn, 0, -0.17, 0);
    mk(RB(0.25 * L, 0.1, 0.265 * L, 0.02), toon(0xe8e8f0), kn, 0, -0.1, 0, false); // leg wrap
    mk(RB(0.25 * L, 0.09, 0.32 * L, 0.035), toon(0x3a3a50), kn, 0, -0.37, 0.035, false); // shoe
    return { hp, kn };
  }
  parts.legL = leg(-1); parts.legR = leg(1);
  if (fem && !(ap.cloak && ap.cloak !== 'none')) { const s = mk(new THREE.CylinderGeometry(0.29, 0.37, 0.26, 4, 1, true), outfit, hips, 0, -0.13, 0, false); s.rotation.y = Math.PI / 4; s.scale.z = D / chestW * 1.05; }
  return { hips, torso, head, chestW, D, hw: chestW * 0.48, blocky: true };
}

// ---- hair ----
// v1.120 CC (Trae, Nov 11: hair "going through" the head gear): measure the hair that was just built at the band's height and size the band to
// wrap just outside it (capped, so a few long back spikes don't balloon it). Under a bandana, every hair piece sitting wholly above the cloth's
// lower edge is tucked away (it would only poke through the cloth), and the cloth is grown to cover what is left of the crown.
const _v = new THREE.Vector3(), _m = new THREE.Matrix4();
function hairExtent(g, y0, y1) {
  let hx = 0, hz = 0, top = -1; g.updateMatrixWorld(true); const inv = _m.copy(g.matrixWorld).invert(); const rel = new THREE.Matrix4();
  g.traverse(o => { if (!o.isMesh || !o.geometry || o.material === outlineMat || (o.parent && o.parent.isMesh)) return; rel.multiplyMatrices(inv, o.matrixWorld); const pos = o.geometry.attributes.position;
    for (let k = 0; k < pos.count; k++) { _v.fromBufferAttribute(pos, k).applyMatrix4(rel); if (_v.y < y0 || _v.y > y1) continue; if (Math.abs(_v.z) < 0.16) hx = Math.max(hx, Math.abs(_v.x)); if (Math.abs(_v.x) < 0.2) hz = Math.max(hz, Math.abs(_v.z)); top = Math.max(top, _v.y); } });
  return { hx, hz, top };
}
export function fitBand(g, kind, F) {
  const W = HEAD_W / 2;
  if (kind === 'bandana') {
    g.updateMatrixWorld(true); const inv = _m.copy(g.matrixWorld).invert(); const rel = new THREE.Matrix4(); const drop = [];
    for (const o of g.children) { const b = new THREE.Box3(); o.updateMatrixWorld(true); o.traverse(c => { if (c.isMesh && c.geometry && !(c.parent && c.parent.isMesh)) { c.geometry.computeBoundingBox(); rel.multiplyMatrices(inv, c.matrixWorld); b.union(c.geometry.boundingBox.clone().applyMatrix4(rel)); } });
      if (!b.isEmpty() && b.min.y > 0.2) drop.push(o); }
    for (const o of drop) g.remove(o);
    const e = hairExtent(g, 0.17, 0.5);
    const w = Math.min(Math.max(HEAD_W + 0.05, e.hx * 2 + 0.02), HEAD_W + 0.11), d = Math.min(Math.max(HEAD_D + 0.05, e.hz * 2 + 0.02), HEAD_D + 0.11);
    const topY = Math.min(Math.max(0.37, e.top + 0.012), 0.42); return { w, d, h: topY - 0.17, y: (topY + 0.17) / 2 };
  }
  const e = hairExtent(g, 0.15, 0.23);
  return { w: Math.min(Math.max(HEAD_W + 0.03, e.hx * 2 + 0.016), HEAD_W + 0.1), d: Math.min(Math.max(HEAD_D + 0.03, e.hz * 2 + 0.016), F * 2 + 0.1) };
}
// a flattened 4-sided blade (one chunky hair spike) pointing along dir from base point p
function blade(add, p, dir, w, len, flat = 0.5, roll = 0) {
  const g = new THREE.ConeGeometry(w, len, 4, 1); g.rotateY(Math.PI / 4); g.scale(1, 1, flat); g.rotateY(roll); g.translate(0, len / 2, 0);
  const m = add(g, p[0], p[1], p[2]); m.quaternion.setFromUnitVectors(UP, new THREE.Vector3(...dir).normalize()); return m;
}
// a wavy, tapered strand of long hair hanging from its anchor; local +z is "outward"
function strand(len, amp, waves, phase, r, sw = 0) {
  const pts = []; const N = 7;
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push(new THREE.Vector3(Math.sin(phase + t * waves * Math.PI * 2) * amp * 0.35 + sw * t * t, -t * len, Math.sin(phase + t * waves * Math.PI * 2) * amp * t + 0.04 * t)); }
  const curve = new THREE.CatmullRomCurve3(pts); const TS = 12, RS = 5; const g = new THREE.TubeGeometry(curve, TS, r, RS, false);
  const pos = g.attributes.position; const c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= TS; i++) { const t = i / TS; curve.getPointAt(t, c); const s = 1 - 0.62 * t * t; for (let j = 0; j <= RS; j++) { const k = i * (RS + 1) + j; v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(s).add(c); pos.setXYZ(k, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}
export function blockyHair(head, style, m, outline, band) {
  const R = rng(style === 'messy' ? 1947 : 2026); const j = (a) => (R() - 0.5) * 2 * a;
  const add = (geo, x, y, z) => { const h = new THREE.Mesh(geo, m); h.position.set(x, y, z); h.castShadow = true; head.add(h);
    if (outline) { const o = new THREE.Mesh(geo, outlineMat); o.scale.setScalar(1.06); h.add(o); } return h; };
  const W = HEAD_W / 2, F = HEAD_D / 2, TOP = HEAD_Y + HEAD_H / 2; // 0.25, 0.242, 0.32
  const lo = band ? 0.215 : 0.2; // keep the forehead plate clear when a forehead band is worn
  if (style === 'messy') {
    add(RB(HEAD_W + 0.05, 0.16, HEAD_D + 0.05, 0.07, 2), 0, TOP - 0.03, -0.005); // crown block
    add(RB(HEAD_W + 0.05, 0.34, 0.12, 0.05), 0, 0.13, -F - 0.02); // back
    for (const sx of [-1, 1]) add(RB(0.07, 0.2, 0.3, 0.03), sx * (W + 0.015), 0.21, -0.07); // sides over the ears
    // crown layer: tall chunky spikes, swept up and back
    const crown = [[-0.15, 0.06], [0, 0.1], [0.15, 0.05], [-0.08, -0.08], [0.09, -0.07], [-0.17, -0.18], [0.02, -0.2], [0.17, -0.17]];
    for (const [x, z] of crown) blade(add, [x + j(0.015), TOP + 0.02, z], [x * 1.6 + j(0.25), 1, z * 1.2 - 0.55 + j(0.2)], 0.085 + j(0.012), 0.25 + j(0.05), 0.55, j(0.5));
    // back layer: spikes fanning back and down
    for (let i = 0; i < 6; i++) { const x = -0.21 + i * 0.084; blade(add, [x, 0.24 - (i % 2) * 0.07, -F - 0.03], [x * 1.4 + j(0.2), -0.35 + j(0.25), -1], 0.075, 0.2 + j(0.04), 0.5, j(0.4)); }
    // side layer: short flicks out and down past the temples
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) blade(add, [sx * (W + 0.03), 0.28 - i * 0.065, 0.06 - i * 0.1], [sx, -0.7 + i * 0.15 + j(0.15), 0.25 - i * 0.2], 0.06, 0.17 + j(0.03), 0.5, j(0.4));
    // fringe: layered bangs falling over the forehead, tipped alternately left and right
    const fr = [-0.18, -0.09, 0, 0.09, 0.18];
    fr.forEach((x, i) => { const L0 = (band ? 0.12 : 0.16) + j(0.025); blade(add, [x, TOP + 0.005, F + 0.035], [(i % 2 ? 0.35 : -0.35) + x * 0.6, -1, 0.28], 0.07, L0, 0.45, j(0.3)); });
    for (const x of [-0.13, 0.04, 0.17]) blade(add, [x, TOP + 0.02, F - 0.02], [x * 0.8 + j(0.3), -0.2, 1], 0.07, 0.15, 0.5, j(0.4)); // upper fringe layer, flicked forward
  } else { // long wavy, centre part
    for (const sx of [-1, 1]) { const c = add(RB(W + 0.025, 0.15, HEAD_D + 0.05, 0.06, 2), sx * (W / 2 + 0.017), TOP - 0.035, -0.005); c.rotation.z = sx * -0.13; }
    add(RB(HEAD_W + 0.05, 0.42, 0.11, 0.05), 0, 0.08, -F - 0.02); // back panel
    for (const sx of [-1, 1]) { add(RB(0.06, 0.3, 0.42, 0.03), sx * (W + 0.012), 0.15, -0.03); // sides
      const sw = add(RB(0.22, 0.075, 0.07, 0.03), sx * 0.125, TOP - 0.065, F + 0.012); sw.rotation.z = sx * -0.42; } // swoop from the part
    const S = (x, y, z, ry, len, amp, ph, r, side = 0) => { const s = add(strand(len, amp, 2.1, ph, r, side), x, y, z); s.rotation.y = ry; s.scale.set(1.8, 1, 0.72); return s; };
    for (let i = 0; i < 6; i++) { const x = -0.22 + i * 0.088; S(x, 0.24, -F - 0.03, Math.PI, 0.86 + j(0.05), 0.07, i * 0.9, 0.05); } // back curtain
    // v1.120 CC (Trae, Nov 11: "hairs ... going through"): the side strands used to fall 0.74 m straight down through the shoulders. Now the two
    // front ones end at the jaw line (above the shoulder top, y = -0.23) and the rear one hangs behind the shoulder, clear of the torso (back face z = -0.15).
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) S(sx * (W + 0.03), 0.26, [0.1, -0.03, -0.255][i], sx * Math.PI / 2, [0.33, 0.35, 0.72][i] + j(0.03), 0.05, 1 + i * 1.3, 0.048);
    for (const sx of [-1, 1]) S(sx * 0.225, TOP - 0.05, F + 0.025, sx * 0.3, 0.8, 0.05, sx > 0 ? 0.4 : 2.0, 0.044, sx * 0.04); // face-framing locks
  }
}

// v1.117.2c (Trae, 6:48 PM: "the buzz hair is going through the body so is the spiky swept long twin buns ponytail"): the classic styles were
// spheres sized for the round head, so on the cube the corners poked out of them and the long/pony pieces hung into the chest and back.
// These are rebuilt on the block head itself: a shell that wraps the cube, and anything below the jaw hangs BEHIND the torso (z < -0.25).
const BLOCKY_CLASSIC = new Set(['short', 'spiky', 'swept', 'long', 'ponytail', 'bun']);
function blockyClassicHair(head, style, m, outline, band) {
  const add = (geo, x, y, z) => { const h = new THREE.Mesh(geo, m); h.position.set(x, y, z); h.castShadow = true; head.add(h);
    if (outline) { const o = new THREE.Mesh(geo, outlineMat); o.scale.setScalar(1.06); h.add(o); } return h; };
  const W = HEAD_W / 2, F = HEAD_D / 2, TOP = HEAD_Y + HEAD_H / 2; // 0.25, 0.242, 0.32
  if (style === 'short') { // buzz: a thin shell hugging the top, back and sides of the cube
    add(RB(HEAD_W + 0.026, 0.07, HEAD_D + 0.026, 0.035), 0, TOP - 0.02, 0);
    add(RB(HEAD_W + 0.026, 0.3, 0.03, 0.012), 0, 0.15, -F - 0.004); // v1.120 CC: down to the nape (was 0.26: the back corners showed skin)
    for (const sx of [-1, 1]) add(RB(0.03, 0.2, HEAD_D * 0.8, 0.012), sx * (W + 0.004), 0.21, -0.045);
    add(RB(HEAD_W - 0.04, 0.035, 0.03, 0.012), 0, TOP - 0.05, F + 0.003); // hairline
    return;
  }
  // shared cap: crown block, back plate and temples, all just outside the cube
  add(RB(HEAD_W + 0.045, 0.13, HEAD_D + 0.045, 0.05, 2), 0, TOP - 0.025, -0.002);
  add(RB(HEAD_W + 0.045, style === 'long' ? 0.46 : 0.3, 0.07, 0.03), 0, style === 'long' ? 0.08 : 0.16, -F - 0.012);
  for (const sx of [-1, 1]) add(RB(0.05, style === 'long' ? 0.4 : 0.22, 0.43, 0.02), sx * (W + 0.012), style === 'long' ? 0.11 : 0.2, -0.04); // v1.120 CC: wraps the rear corners (was 0.36 deep, skin showed behind the ears)
  const fringe = (n, len) => { for (let i = 0; i < n; i++) { const x = -0.18 + i * 0.36 / (n - 1); blade(add, [x, TOP - 0.01, F + 0.03], [(i % 2 ? 0.25 : -0.25), -1, 0.3], 0.062, band ? len * 0.7 : len, 0.45, 0); } };
  if (style === 'spiky') {
    const crown = [[-0.17, 0.12], [0, 0.14], [0.17, 0.12], [-0.2, -0.04], [0.2, -0.04], [-0.15, -0.18], [0, -0.16], [0.15, -0.18]];
    for (const [x, z] of crown) blade(add, [x, TOP + 0.01, z], [x * 2.2, 1, z * 1.6 - 0.25], 0.09, 0.3, 0.6, 0);
    blade(add, [0, TOP + 0.02, -0.02], [0, 1, -0.2], 0.1, 0.34, 0.6, 0);
    for (let i = 0; i < 4; i++) blade(add, [-0.15 + i * 0.1, 0.24, -F - 0.04], [(-0.15 + i * 0.1) * 1.5, -0.2, -1], 0.07, 0.18, 0.5, 0); // back flicks
    fringe(3, 0.13);
  } else if (style === 'swept') {
    const sw = add(RB(HEAD_W + 0.02, 0.09, 0.09, 0.035), 0.02, TOP - 0.035, F + 0.025); sw.rotation.z = -0.22; // the swoop over the brow
    for (let i = 0; i < 5; i++) blade(add, [-0.2 + i * 0.09, TOP + 0.0, F - 0.02 - i * 0.03], [1, 0.35 - i * 0.03, -0.25], 0.075, 0.32 - i * 0.02, 0.5, 0);
    blade(add, [W + 0.02, 0.27, 0.12], [1, -0.6, -0.1], 0.06, 0.15, 0.5, 0); // tip flicking past the right temple
  } else if (style === 'long') {
    add(RB(HEAD_W - 0.02, 0.62, 0.075, 0.03), 0, -0.44, -0.29); // the long fall: hangs behind the back, clear of the torso (back face z = -0.15)
    for (const sx of [-1, 1]) { const c = add(RB(0.06, 0.12, 0.09, 0.02), sx * 0.2, -0.16, -0.26); c.rotation.x = 0.2; } // tuck behind the jaw
    fringe(5, 0.12);
  } else if (style === 'ponytail') {
    add(RB(0.17, 0.15, 0.1, 0.04), 0, 0.17, -F - 0.06); // the knot
    blade(add, [0, 0.14, -F - 0.09], [0, -1, -0.16], 0.1, 0.72, 0.65, 0); // the tail: ends at y≈-0.57, z≈-0.45, well behind the back
    fringe(3, 0.12);
  } else if (style === 'bun') {
    for (const sx of [-1, 1]) { add(RB(0.18, 0.17, 0.18, 0.07, 2), sx * 0.155, TOP + 0.1, -0.06); add(RB(0.13, 0.04, 0.13, 0.015), sx * 0.155, TOP + 0.04, -0.06); }
    fringe(4, 0.12);
  }
}

// Tailed beast models (v4.1): fan-made, code-built low-poly rigs, no ripped assets.
// Nine-Tails: a huge fox (≈9x the player when it sits up): red-orange fur, black eye markings, red slit eyes, long snout with teeth,
// big pointed ears with black tips, clawed humanoid arms, digitigrade hind legs, NINE segmented swishing tails.
// One-Tail: the same rig as a round sand tanuki with blue markings and one thick tail.
// Poses (blended): lie (grumpy idle), sit (upright on haunches), stand (on all fours / growl), walk (gait), bump (fist bump).
import * as THREE from 'three';
import { toon, basic, softDot } from './gfx.js';

const L = (a, b, t) => a + (b - a) * t;
const POSES = {
  //       hipY  pitch  armSh  armEl  thigh  shin  headP  jaw  tailUp spread
  lie:   [ 2.6,  0.05,  -1.35, 0.25,  -1.3,  2.2,  0.25,  0.0,  -0.2,  1.0 ],
  stand: [ 6.6,  0.12,  -0.05, 0.10,  -0.25, 0.55, 0.30,  0.0,   0.5,  1.0 ],
  growl: [ 5.6,  0.32,  -0.25, 0.35,  -0.55, 1.0,  0.55,  0.55,  0.9,  1.25 ],
  sit:   [ 3.0, -0.95,  -0.3,  -0.45, -1.45, 2.4,  0.2,   0.0,   0.25, 1.15 ],
  bump:  [ 3.0, -0.85,  -0.3,  -0.45, -1.45, 2.4,  0.25,  0.15,  0.35, 1.2 ],
};
// v1.116: all ten beasts. Each picks a rig (fox body or round tanuki body), a palette, a tail count and its own features
// (flames, shell, horns, wings, slime, a single great eye) so every one is recognisable. Fan-made, code-built.
export const BEAST_LOOK = {
  ninetails: { rig: 'fox', n: 9, C: { fur: 0xe8561a, dark: 0x9a2c0a, belly: 0xf08a3a, mark: 0x120808, eye: 0xff2a10, claw: 0xf2ece0 } },
  onetail: { rig: 'tan', n: 1, C: { fur: 0xcfab6c, dark: 0x8a6a3a, belly: 0xe2c992, mark: 0x2a4ea8, eye: 0xffd23a, claw: 0x3a2a1a } },
  twotails: { rig: 'fox', n: 2, C: { fur: 0x23306a, dark: 0x101838, belly: 0x3a5ab8, mark: 0x0a0a14, eye: 0xffd23a, claw: 0xe8e8f0 }, x: ['flame'], glow: 0x3a7bff },
  threetails: { rig: 'tan', n: 3, C: { fur: 0x6a8a80, dark: 0x3a5048, belly: 0xb8c8a8, mark: 0x2a3a30, eye: 0xff3020, claw: 0xe0e0d0 }, x: ['shell'], glow: 0x4aa894 },
  fourtails: { rig: 'tan', n: 4, C: { fur: 0xb8302a, dark: 0x6a1a14, belly: 0xe8c8a0, mark: 0x2a1a10, eye: 0xffe040, claw: 0xf0e8d8 }, x: ['horn1', 'mane'], glow: 0xff5a20 },
  fivetails: { rig: 'fox', n: 5, C: { fur: 0xebe2d2, dark: 0xb8ab98, belly: 0xfff6ea, mark: 0xc84a2a, eye: 0x40c0ff, claw: 0x3a2a2a }, x: ['horns'], glow: 0xf0e8d8 },
  sixtails: { rig: 'tan', n: 6, C: { fur: 0xdce8e6, dark: 0xa8bcb8, belly: 0xf4fbf8, mark: 0xe0c840, eye: 0x202020, claw: 0xd8e8e0 }, x: ['slime'], glow: 0xbfe8d0 },
  seventails: { rig: 'tan', n: 1, C: { fur: 0x5ab84a, dark: 0x2a6a2a, belly: 0xa8e090, mark: 0x1a3a1a, eye: 0xff8a20, claw: 0x2a2a1a }, x: ['wings', 'horn1'], glow: 0x7ae06a },
  eighttails: { rig: 'fox', n: 8, C: { fur: 0x9a6a9a, dark: 0x5a3a5a, belly: 0xd8b8c8, mark: 0x2a1a2a, eye: 0xffe040, claw: 0xf0e8e0 }, x: ['oxhorns'], glow: 0xb070b8 },
  tentails: { rig: 'tan', n: 10, C: { fur: 0x4a3a6a, dark: 0x2a1e3e, belly: 0x6a5a8a, mark: 0x150a20, eye: 0xd8c8ff, claw: 0x1a1a1a }, x: ['cyclops', 'horns'], glow: 0x8a5ac8 },
};
export function buildBeast(id) {
  const LK = BEAST_LOOK[id] || BEAST_LOOK.ninetails; const fox = LK.rig === 'fox';
  const C = LK.C;
  const fur = toon(C.fur, { emissive: new THREE.Color(C.fur).multiplyScalar(0.1).getHex() }), dark = toon(C.dark), belly = toon(C.belly, { emissive: new THREE.Color(C.belly).multiplyScalar(0.08).getHex() });
  const mark = basic(C.mark), claw = basic(C.claw), black = basic(0x050505), mouthM = basic(0x3a0606);
  const root = new THREE.Group(); const S = fox ? 1 : 1.0;
  const M = (geo, mat, p, s, r) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.set(...p); if (s) m.scale.set(...s); if (r) m.rotation.set(...r); return m; };
  const sph = (r, w = 12, hh = 9) => new THREE.SphereGeometry(r, w, hh);
  // hips (root of torso) — the torso pitches about the hips to sit up
  const hips = new THREE.Group(); root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  if (fox) {
    torso.add(M(sph(3.3), fur, [0, 0.4, 0.4], [1.05, 0.95, 1.25]));            // haunch / belly
    torso.add(M(sph(3.6), fur, [0, 1.6, 4.6], [1.15, 1.05, 1.15]));           // chest
    torso.add(M(sph(2.4), belly, [0, 0.9, 6.6], [1.1, 1.2, 0.7]));            // chest ruff
    for (const sx of [-1, 1]) torso.add(M(new THREE.BoxGeometry(0.35, 2.6, 0.5), mark, [sx * 3.55, 2.6, 4.2], null, [0.3, 0, sx * 0.25])); // shoulder stripes
  } else {
    torso.add(M(sph(4.4), fur, [0, 1.2, 2.2], [1.15, 1.1, 1.15]));            // round tanuki belly
    torso.add(M(sph(3.2), belly, [0, 0.6, 4.6], [1.1, 1.15, 0.6]));
    for (const y of [-0.8, 1.2, 3.0]) torso.add(M(new THREE.TorusGeometry(4.1 - Math.abs(y - 1.2) * 0.35, 0.14, 5, 28), mark, [0, y + 0.6, 2.2], [1.15, 1, 1.15], [Math.PI / 2, 0, 0]));
  }
  // neck + head
  const neck = new THREE.Group(); neck.position.set(0, fox ? 3.6 : 4.6, fox ? 6.4 : 4.4); torso.add(neck);
  if (fox) neck.add(M(new THREE.CylinderGeometry(1.7, 2.3, 3.2, 10), fur, [0, 1.0, 0.6], null, [0.55, 0, 0]));
  const head = new THREE.Group(); head.position.set(0, fox ? 2.6 : 1.6, fox ? 1.6 : 1.2); neck.add(head);
  head.add(M(sph(fox ? 2.3 : 2.9, 14, 10), fur, [0, 0, 0], fox ? [1.1, 0.95, 1.1] : [1.15, 1, 1]));
  // muzzle + jaw
  const jaw = new THREE.Group(); jaw.position.set(0, -0.6, fox ? 1.2 : 1.6); head.add(jaw);
  if (fox) {
    head.add(M(new THREE.BoxGeometry(1.9, 1.1, 3.6), fur, [0, -0.25, 2.6], null, [0.08, 0, 0]));          // long snout (upper)
    head.add(M(new THREE.BoxGeometry(1.5, 0.6, 1.2), fur, [0, 0.1, 3.9], null, [0.1, 0, 0]));
    head.add(M(sph(0.42, 8, 6), black, [0, -0.05, 4.5]));                                             // nose
    jaw.add(M(new THREE.BoxGeometry(1.6, 0.5, 3.3), belly, [0, -0.2, 1.5]));                         // lower jaw
    jaw.add(M(new THREE.BoxGeometry(1.4, 0.2, 3.0), mouthM, [0, 0.1, 1.4]));
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { head.add(M(new THREE.ConeGeometry(0.13, 0.45, 4), claw, [sx * 0.75, -0.95, 1.6 + i * 0.75], null, [Math.PI, 0, 0])); jaw.add(M(new THREE.ConeGeometry(0.11, 0.35, 4), claw, [sx * 0.62, 0.15, 0.6 + i * 0.75])); }
    for (const sx of [-1, 1]) head.add(M(new THREE.ConeGeometry(0.2, 0.9, 4), claw, [sx * 0.7, -1.05, 3.9], null, [Math.PI, 0, 0])); // fangs
  } else {
    head.add(M(sph(1.4, 10, 8), belly, [0, -0.6, 2.4], [1.2, 0.8, 0.9]));
    head.add(M(sph(0.4, 8, 6), black, [0, -0.3, 3.6]));
    jaw.add(M(new THREE.BoxGeometry(2.2, 0.4, 1.6), mouthM, [0, -0.3, 0.9]));
    for (let i = -2; i <= 2; i++) jaw.add(M(new THREE.ConeGeometry(0.14, 0.4, 4), claw, [i * 0.4, -0.05, 1.5], null, [0, 0, 0]));
  }
  // ears (black tips / blue inner for the tanuki)
  for (const sx of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(sx * (fox ? 1.35 : 2.0), fox ? 1.7 : 2.2, fox ? -0.4 : 0); ear.rotation.set(-0.25, 0, sx * -0.28); head.add(ear);
    if (fox) { ear.add(M(new THREE.ConeGeometry(0.95, 3.6, 4), fur, [0, 1.6, 0], [1, 1, 0.55])); ear.add(M(new THREE.ConeGeometry(0.42, 1.3, 4), mark, [0, 3.0, 0.02], [1, 1, 0.6])); ear.add(M(new THREE.ConeGeometry(0.6, 2.2, 4), mark, [0, 1.3, 0.32], [1, 1, 0.2])); }
    else { ear.add(M(sph(0.95, 8, 6), fur, [0, 0.5, 0], [1, 1, 0.5])); ear.add(M(sph(0.55, 8, 6), mark, [0, 0.5, 0.25], [1, 1, 0.3])); }
  }
  // eyes + markings
  const eyes = [];
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(sx * (fox ? 1.0 : 1.25), fox ? 0.45 : 0.55, fox ? 2.05 : 2.45); eg.rotation.set(0, sx * 0.35, sx * (fox ? -0.32 : 0)); head.add(eg);
    if (fox) { eg.add(M(new THREE.BoxGeometry(1.6, 0.85, 0.2), mark, [sx * 0.25, 0.2, -0.12], null, [0, 0, sx * -0.15])); eg.add(M(new THREE.BoxGeometry(0.35, 1.8, 0.15), mark, [sx * 0.55, 1.1, -0.2], null, [0, 0, sx * 0.35])); }
    else { eg.add(M(new THREE.TorusGeometry(0.75, 0.2, 6, 18), mark, [0, 0, -0.05])); }
    const iris = M(sph(0.5, 10, 8), basic(C.eye), [0, 0, 0], fox ? [1.25, 0.62, 0.35] : [1, 1, 0.4]); eg.add(iris);
    if (fox) eg.add(M(new THREE.BoxGeometry(0.1, 0.6, 0.1), black, [0, 0, 0.2]));
    else { eg.add(M(new THREE.BoxGeometry(0.12, 0.6, 0.1), black, [0, 0, 0.2])); eg.add(M(new THREE.BoxGeometry(0.6, 0.12, 0.1), black, [0, 0, 0.2])); }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: C.eye, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.6 })); glow.scale.setScalar(2.2); eg.add(glow); eg.userData.glow = glow;
    eyes.push(eg);
  }
  if (!fox) for (const y of [1.2, -1.0]) head.add(M(new THREE.TorusGeometry(2.95, 0.1, 5, 30, Math.PI), mark, [0, y, 0], null, [0, 0, 0]));
  // arms (shoulder → elbow → clawed hand)
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * (fox ? 3.0 : 3.9), fox ? 0.6 : 0.8, fox ? 5.4 : 3.6); torso.add(sh);
    sh.add(M(new THREE.CylinderGeometry(fox ? 1.25 : 1.3, fox ? 1.0 : 1.1, fox ? 4.2 : 2.8, 8), fur, [0, fox ? -2.0 : -1.3, 0]));
    if (!fox) sh.add(M(new THREE.TorusGeometry(1.15, 0.12, 5, 16), mark, [0, -1.6, 0], null, [Math.PI / 2, 0, 0]));
    const el = new THREE.Group(); el.position.set(0, fox ? -4.0 : -2.6, 0); sh.add(el);
    el.add(M(new THREE.CylinderGeometry(fox ? 1.0 : 1.05, fox ? 0.85 : 0.95, fox ? 3.8 : 2.4, 8), fox ? fur : fur, [0, fox ? -1.8 : -1.1, 0]));
    if (fox) el.add(M(new THREE.CylinderGeometry(1.02, 1.02, 0.5, 8), mark, [0, -0.7, 0]));
    const hand = new THREE.Group(); hand.position.set(0, fox ? -3.8 : -2.4, 0.3); el.add(hand);
    hand.add(M(sph(fox ? 1.15 : 1.25, 10, 8), fox ? dark : fur, [0, -0.2, 0.3], [1.1, 0.75, 1.25]));
    for (let i = 0; i < 4; i++) hand.add(M(new THREE.ConeGeometry(0.17, fox ? 1.0 : 0.6, 5), claw, [(i - 1.5) * 0.48, -0.5, 1.5], null, [Math.PI / 2 + 0.4, 0, 0]));
    arms.push({ sh, el, hand, sx });
  }
  // hind legs (attached to root/hips so they stay planted): thigh → shin → foot
  const legs = [];
  for (const sx of [-1, 1]) {
    const th = new THREE.Group(); th.position.set(sx * (fox ? 2.6 : 3.4), 0, fox ? -0.2 : 1.0); hips.add(th);
    th.add(M(sph(fox ? 2.1 : 2.3, 10, 8), fur, [0, -1.0, 0.4], [0.9, 1.25, 1.1]));
    const sn = new THREE.Group(); sn.position.set(0, fox ? -3.0 : -2.2, 0.6); th.add(sn);
    sn.add(M(new THREE.CylinderGeometry(0.9, 0.7, fox ? 3.4 : 2.0, 8), fox ? dark : fur, [0, fox ? -1.6 : -1.0, 0]));
    const ft = M(sph(fox ? 1.0 : 1.3, 9, 7), fox ? dark : fur, [0, fox ? -3.3 : -2.1, 0.7], [1, 0.6, 1.6]); sn.add(ft);
    for (let i = 0; i < 3; i++) sn.add(M(new THREE.ConeGeometry(0.15, 0.7, 5), claw, [(i - 1) * 0.45, fox ? -3.45 : -2.25, 2.1], null, [Math.PI / 2, 0, 0]));
    legs.push({ th, sn, sx });
  }
  // tails: chained segments so a swish travels down each tail
  const tails = []; const n = LK.n; const SEG = fox ? 7 : 5;
  for (let i = 0; i < n; i++) {
    const base = new THREE.Group(); base.position.set(0, fox ? 1.0 : 0.6, fox ? -2.6 : -2.0); hips.add(base);
    let parent = base; const segs = [];
    for (let k = 0; k < SEG; k++) { const g = new THREE.Group(); if (k) g.position.y = fox ? 2.3 : 2.0; parent.add(g); const r0 = fox ? 1.45 - k * 0.1 : 2.0 - k * 0.15, r1 = fox ? (k === SEG - 1 ? 0.25 : 1.45 - (k + 1) * 0.1) : (k === SEG - 1 ? 0.6 : 2.0 - (k + 1) * 0.15);
      g.add(M(new THREE.CylinderGeometry(r1, r0, fox ? 2.6 : 2.3, 7), (!fox && k % 2 === 1) ? mark : fur, [0, 1.0, 0])); if (fox && k === SEG - 1) g.add(M(new THREE.ConeGeometry(r1 * 2.2, 1.6, 7), fur, [0, 2.6, 0]));
      if (!fox && k === SEG - 1) g.add(M(sph(0.8, 8, 6), fur, [0, 2.2, 0])); segs.push(g); parent = g; }
    tails.push({ base, segs, i });
  }
  // per-beast features
  const X = LK.x || [];
  if (X.includes('flame')) for (let i = 0; i < 7; i++) { const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: 0x3a7bff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8 })); fl.scale.set(2.6, 4, 1); fl.position.set((i % 2 ? 1 : -1) * 1.5, 4.4, 4.6 - i * 1.1); fl.userData.flame = i; torso.add(fl); }
  if (X.includes('shell')) { const sh = M(sph(5.2, 14, 8), dark, [0, 3.6, 2.0], [1.05, 0.7, 1.1]); torso.add(sh); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; torso.add(M(new THREE.ConeGeometry(0.6, 2.4, 6), claw, [Math.cos(a) * 3.6, 5.6, 2.0 + Math.sin(a) * 3.8], null, [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5])); } }
  if (X.includes('horn1')) head.add(M(new THREE.ConeGeometry(0.55, 3.2, 8), claw, [0, 2.6, 1.0], null, [0.5, 0, 0]));
  if (X.includes('horns')) for (const sx of [-1, 1]) { const hg = new THREE.Group(); hg.position.set(sx * 1.2, 1.8, 0.6); head.add(hg); for (let k = 0; k < 4; k++) hg.add(M(new THREE.CylinderGeometry(0.35 - k * 0.07, 0.42 - k * 0.07, 1.4, 6), claw, [sx * k * 0.5, 0.6 + k * 1.1, -k * 0.35], null, [-0.3 - k * 0.15, 0, sx * -0.5])); }
  if (X.includes('oxhorns')) for (const sx of [-1, 1]) { const hg = new THREE.Group(); hg.position.set(sx * 1.6, 1.3, 0.2); head.add(hg); for (let k = 0; k < 5; k++) hg.add(M(new THREE.CylinderGeometry(0.5 - k * 0.08, 0.6 - k * 0.08, 1.5, 7), claw, [sx * (0.8 + k * 0.85), 0.2 + k * k * 0.18, 0], null, [0, 0, sx * (-1.2 + k * 0.32)])); }
  if (X.includes('mane')) for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; head.add(M(new THREE.ConeGeometry(0.7, 2.4, 5), dark, [Math.sin(a) * 2.6, 1.4 + Math.cos(a) * 1.2, -1.0], null, [-0.6, 0, -a])); }
  if (X.includes('wings')) for (let i = 0; i < 6; i++) { const sx = i % 2 ? 1 : -1, row = Math.floor(i / 2); const wg = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 2.4), basic(0xb8ffb0, { transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); wg.position.set(sx * 3.6, 4.2 - row * 0.9, 1.5 - row * 1.4); wg.rotation.set(0.2, sx * 0.4, sx * (0.35 + row * 0.15)); wg.userData.wing = sx; wg.userData.bake = false; torso.add(wg); }
  if (X.includes('slime')) for (let i = 0; i < 12; i++) { const d = M(sph(0.5 + Math.random() * 0.5, 8, 6), basic(0xe8fff0, { transparent: true, opacity: 0.55 }), [(Math.random() - 0.5) * 8, Math.random() * 5, Math.random() * 6 - 1]); d.userData.drip = Math.random() * 6; torso.add(d); }
  if (X.includes('cyclops')) { for (const e of eyes) e.visible = false; const big = new THREE.Group(); big.position.set(0, 0.9, 2.6); head.add(big); big.add(M(sph(1.15, 14, 10), basic(0xd8c8ff), [0, 0, 0], [1, 1, 0.45]));
    for (const r of [0.35, 0.62, 0.9]) big.add(M(new THREE.TorusGeometry(r, 0.05, 4, 24), black, [0, 0, 0.5])); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; big.add(M(sph(0.09, 6, 4), black, [Math.cos(a) * (0.35 + (i % 3) * 0.27), Math.sin(a) * (0.35 + (i % 3) * 0.27), 0.52])); }
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: 0xd8c8ff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.7 })); gl.scale.setScalar(4); big.add(gl); big.userData.glow = gl; eyes.length = 0; eyes.push(big); }
  // a soft chakra glow under it
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: LK.glow || (fox ? 0xff5010 : 0xe0b060), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.25 })); glow.scale.set(22, 10, 1); glow.position.set(0, 5, 0); root.add(glow);
  const cur = POSES.lie.slice(); let pose = 'lie', gait = 0, bumpT = 0;
  const api = { root, eyes, head, jaw, fox, hips, look: LK, id, torso, arms, legs, cur, height: fox ? 17 : 15,
    get pose() { return pose; }, setPose(p) { if (POSES[p]) pose = p; }, bump() { bumpT = 1.8; pose = 'bump'; },
    get bumping() { return bumpT > 0; },
    // dt, t, { speed (m/s), lookYaw (rad, relative to body), lookPitch, rage 0..1 }
    animate(dt, t, o = {}) {
      const tgt = POSES[o.speed > 0.3 ? 'stand' : pose]; const k = Math.min(1, dt * 3.2); for (let i = 0; i < cur.length; i++) cur[i] = L(cur[i], tgt[i], k);
      const [hipY, pitch, armSh, armEl, thigh, shin, headP, jaw0, tailUp, spread] = cur; const breathe = Math.sin(t * 1.3) * 0.06;
      gait += (o.speed || 0) * dt * (fox ? 0.32 : 0.4); const wk = o.speed > 0.3 ? 1 : 0; const sw = Math.sin(gait * Math.PI * 2);
      hips.position.y = hipY * S + breathe * 0.6 + wk * Math.abs(sw) * 0.35;
      torso.rotation.x = pitch + breathe * 0.2;
      for (const a of arms) { const ph = a.sx > 0 ? sw : -sw; a.sh.rotation.x = armSh - pitch + wk * ph * 0.55; a.el.rotation.x = armEl + (wk ? Math.max(0, -ph) * 0.6 : 0); a.sh.rotation.z = a.sx * 0.1; a.hand.rotation.x = -(armSh - pitch) * 0.4; }
      if (bumpT > 0) { bumpT -= dt; const b = Math.sin(Math.min(1, (1.8 - bumpT) / 0.6) * Math.PI / 2); const r = arms[1]; r.sh.rotation.x = L(r.sh.rotation.x, -1.4 - pitch, b); r.el.rotation.x = L(r.el.rotation.x, -0.15, b); r.hand.rotation.x = 0; if (bumpT <= 0) pose = 'sit'; }
      for (const l of legs) { const ph = l.sx > 0 ? -sw : sw; l.th.rotation.x = thigh + wk * ph * 0.5; l.sn.rotation.x = shin + (wk ? Math.max(0, ph) * 0.5 : 0); }
      const ly = Math.max(-0.9, Math.min(0.9, o.lookYaw || 0)); neck.rotation.y = L(neck.rotation.y, ly * 0.5, k); head.rotation.y = L(head.rotation.y, ly * 0.5, k);
      neck.rotation.x = -pitch * 0.7 + headP * 0.4; head.rotation.x = headP * 0.6 - pitch * 0.3 + Math.sin(t * 0.6) * 0.04 + (o.lookPitch || 0);
      jaw.rotation.x = jaw0 * (0.7 + Math.sin(t * 9) * 0.3 * (jaw0 > 0.3 ? 1 : 0));
      const swish = o.speed > 0.3 ? 2.6 : pose === 'growl' ? 2.2 : 1.1;
      for (const tl of tails) { const i = tl.i, cnt = tails.length, f = cnt > 1 ? (i - (cnt - 1) / 2) / ((cnt - 1) / 2) : 0;
        tl.base.rotation.set(-(1.0 - tailUp * 0.7) - Math.abs(f) * 0.1, 0, f * 1.25 * spread);
        tl.segs.forEach((g, s) => { if (!s) return; g.rotation.z = Math.sin(t * swish - s * 0.7 + i * 1.3) * 0.13 * (fox ? 1 : 0.6); g.rotation.x = 0.16 + Math.sin(t * swish * 0.8 - s * 0.6 + i) * 0.07; }); }
      if (X.length) torso.traverse(o => { if (o.userData.flame !== undefined) o.scale.y = 3.4 + Math.sin(t * 9 + o.userData.flame) * 0.8; else if (o.userData.wing) o.rotation.z = o.userData.wing * (0.35 + Math.sin(t * 14) * 0.25); else if (o.userData.drip !== undefined) o.position.y = 5 - ((t * 0.6 + o.userData.drip) % 6); });
      const blink = (t % 6) > 5.85; for (const e of eyes) { e.scale.y = blink ? 0.12 : 1; e.userData.glow.material.opacity = 0.45 + (o.rage || 0) * 0.5; }
      glow.material.opacity = 0.18 + (o.rage || 0) * 0.25 + Math.sin(t * 2) * 0.04;
    } };
  api.animate(0.016, 0, {}); for (let i = 0; i < cur.length; i++) cur[i] = POSES.lie[i];
  return api;
}

// v1.117.x FULL TAILED BEAST MODELS (Trae, Nov 10 4:27 PM: "make sure tailed beast are that big too and start on their new models").
// Ten original, code-built creatures (no ripped or traced designs): each beast keeps its animal + colour theme from the game's own data
// (fox, sand spirit, flame cat, coral turtle, lava ape, steam horse, slug, beetle, ox-octopus, elder titan) with its own silhouette,
// tail count, glowing eyes, chakra glow, idle/walk gait and attack poses. Built in model units (standing ≈ 10 units tall); the host
// scales the root so the full form stands ~13-15x a shinobi. A glowing pocket inside the head holds the shinobi (host places the avatar).
// This file is its own lazy download (site/bx.js). Three.js classes come from the main bundle through init() (one three instance).
import { initHost, hostMethods as baseHost } from './host.js';
import { initFusion, fusionMethods } from './fusion.js';
import { initKit, kitMethods } from './kit.js';
export { fzRemote } from './fusion.js';
let T, toon, basic, softDot, MS, LOW = false;
export function init(d) { T = d.T; toon = d.toon; basic = d.basic; softDot = d.softDot; MS = d.MS; initHost(d); initFusion(d); initKit(d);
  return TT || !MS ? 0 : Promise.race([import(new URL('../tt.js' + new URL(import.meta.url).search, new URL(d.ab(), location.href)).href).then(m => { TT = m; }), new Promise(r => setTimeout(r, 9000))]).catch(() => {}); }
// v1.118.5: the beast host plus the Nine-Tails Susanoo Fusion layer (fusion.js wraps a few host methods)
export const hostMethods = () => { const b = baseHost(); return Object.assign({}, b, kitMethods(), fusionMethods(b)); };
export function setLow(v) { LOW = !!v; }
const sg = (n) => LOW ? Math.max(4, Math.round(n * 0.55)) : n;
function M(geo, mat, p, s, r) { const m = new T.Mesh(geo, mat); if (p) m.position.set(p[0], p[1], p[2]); if (s) m.scale.set(s[0], s[1], s[2]); if (r) m.rotation.set(r[0], r[1], r[2]); return m; }
const G = (p, r) => { const g = new T.Group(); if (p) g.position.set(p[0], p[1], p[2]); if (r) g.rotation.set(r[0], r[1], r[2]); return g; };
const sph = (r, w = 14, h = 10) => new T.SphereGeometry(r, sg(w), sg(h));
const cyl = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, sg(n));
const cone = (r, h, n = 8) => new T.ConeGeometry(r, h, sg(n));
const box = (x, y, z) => new T.BoxGeometry(x, y, z);
const tor = (r, t, a = 1, n = 28) => new T.TorusGeometry(r, t, sg(6), sg(n), Math.PI * 2 * a);
const glowM = (c, o = 0.7) => basic(c, { transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false });
const shellM = (c, o = 0.16) => basic(c, { transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.BackSide });
const tm = (c, e = 0.1) => toon(c, { emissive: new T.Color(c).multiplyScalar(e).getHex() });
function sprite(c, s, o = 0.6) { const sp = new T.Sprite(new T.SpriteMaterial({ map: softDot(), color: c, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: o })); sp.scale.setScalar(s); return sp; }

// ---- shared parts --------------------------------------------------------------------------------------------------
// leg: hip group → upper → knee group → lower → foot (claws). Returns the handle the gait drives.
function leg(B, parent, p, o) { const { up = 3, low = 3, r = 0.8, mat, foot = mat, claw, digi = false, side = 1, ph = 0, hoof = false } = o;
  const hip = G(p); parent.add(hip); hip.add(M(sph(r * 1.45, 10, 8), mat, [0, -up * 0.22, 0], [1, 1.35, 1.15])); hip.add(M(cyl(r * 1.15, r * 0.75, up, 9), mat, [0, -up / 2, 0]));
  const knee = G([0, -up, 0]); hip.add(knee); knee.add(M(sph(r * 0.85, 9, 7), mat)); knee.add(M(cyl(r * 0.78, r * 0.55, low, 9), mat, [0, -low / 2, 0]));
  const ft = G([0, -low, 0]); knee.add(ft);
  if (hoof) ft.add(M(cyl(r * 0.7, r * 0.85, r * 0.9, 8), foot, [0, -r * 0.2, 0.1]));
  else { ft.add(M(sph(r * 0.95, 9, 7), foot, [0, -r * 0.15, r * 0.35], [1, 0.55, 1.4])); if (claw) for (let i = -1; i <= 1; i++) ft.add(M(cone(r * 0.16, r * 0.7, 5), claw, [i * r * 0.45, -r * 0.3, r * 1.45], null, [Math.PI / 2, 0, 0])); }
  const L = { hip, knee, ft, ph, side, digi, rest: o.rest || 0 }; B.legs.push(L); return L; }
// arm (biped): shoulder → upper → elbow → fore → hand
function arm(B, parent, p, o) { const { up = 3, low = 3, r = 0.8, mat, hand = mat, claw, side = 1 } = o;
  const sh = G(p); parent.add(sh); sh.add(M(sph(r * 1.25, 10, 8), mat)); sh.add(M(cyl(r, r * 0.85, up, 9), mat, [0, -up / 2, 0]));
  const el = G([0, -up, 0]); sh.add(el); el.add(M(cyl(r * 0.85, r * 0.7, low, 9), mat, [0, -low / 2, 0]));
  const hd = G([0, -low, 0]); el.add(hd); hd.add(M(sph(r * 1.05, 9, 7), hand, [0, -r * 0.4, 0.1], [1.1, 1, 1]));
  if (claw) for (let i = -1; i <= 1; i++) hd.add(M(cone(r * 0.18, r * 0.9, 5), claw, [i * r * 0.45, -r * 1.2, r * 0.45], null, [Math.PI * 0.85, 0, 0]));
  const A = { sh, el, hd, side, rest: o.rest || 0 }; B.arms.push(A); return A; }
// tail: a chain of tapering segments; each segment is a child of the previous so the wave travels down it
function tail(B, parent, p, o) { const { n = 7, len = 1.4, r0 = 0.8, r1 = 0.2, mat, tip, tipGlow, yaw = 0, pitch = 0.6, amp = 0.25, spd = 1.6, fluff = 0, curl = 0.06 } = o;
  const base = G(p, [pitch, yaw, 0]); parent.add(base); const segs = []; let cur = base;
  for (let i = 0; i < n; i++) { const k = i / (n - 1), r = r0 + (r1 - r0) * k, s = G(i ? [0, 0, -len] : [0, 0, 0]); cur.add(s);
    const fr = fluff ? r * (1 + fluff * Math.sin(k * Math.PI)) : r;
    s.add(M(sph(fr, 9, 7), (i === n - 1 && tip) ? tip : mat, [0, 0, -len / 2], [1, 1, (len / fr) * 0.62]));
    segs.push(s); cur = s; }
  if (tipGlow) { const gl = sprite(tipGlow, r1 * 9 + 1.6, 0.7); gl.position.set(0, 0, -len); cur.add(gl); B.flick.push(gl); }
  const Tl = { base, segs, yaw, pitch, amp, spd, curl, off: B.tails.length * 0.7 }; B.tails.push(Tl); return Tl; }
function eye(B, parent, p, o) { const { r = 0.5, col, ring, slit = 0x050505, s = [1.2, 0.7, 0.4], rot } = o; const g = G(p, rot); parent.add(g);
  if (ring) g.add(M(tor(r * 1.25, r * 0.22, 1, 18), ring, [0, 0, -0.05]));
  g.add(M(sph(r, 10, 8), basic(col), null, s)); g.add(M(box(r * 0.22, r * 1.1, r * 0.2), basic(slit), [0, 0, r * 0.4]));
  const gl = sprite(col, r * 5, 0.65); g.add(gl); B.eyes.push(g); B.eyeGlows.push(gl); return g; }
// spikes / plates along a line
function ridge(parent, mat, n, from, to, h0, h1, r = 0.4, tilt = -0.4) { for (let i = 0; i < n; i++) { const k = n === 1 ? 0 : i / (n - 1), h = h0 + (h1 - h0) * k;
  parent.add(M(cone(r * (h / Math.max(h0, h1)) + 0.1, h, 5), mat, [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + h / 2.4, from[2] + (to[2] - from[2]) * k], null, [tilt, 0, 0])); } }
// v1.117.x cockpit (Trae 6:24 PM "they are inside the head", 7:04 PM "same as the Susanoo"): the shinobi rides INSIDE the beast's head.
// The skull becomes a see-through plate of the beast's own chakra (~20%) with a glowing additive rim, and a bright soft core just behind
// the pilot makes the silhouette read. B.crown / crystalPos keep their names: they are the pocket the host and MP seat the avatar in.
function crown(B, parent, p, col) { const sk = parent.children.find(o => o.isMesh && o.geometry && o.geometry.type === 'SphereGeometry');
  const sp = sk ? sk.position : new T.Vector3(), sr = sk ? sk.geometry.parameters.radius * Math.min(sk.scale.x, sk.scale.y, sk.scale.z) : 1.5;
  const g = G([sp.x, sp.y + sr * 0.08, sp.z + sr * 0.12]); parent.add(g);
  if (sk) { const m = sk.material.clone(); m.transparent = true; m.opacity = 0.2; m.depthWrite = false; if (m.color) m.color.lerp(new T.Color(col), 0.55); if (m.emissive) m.emissive.set(col).multiplyScalar(0.6); sk.material = m; sk.renderOrder = 7; B.skull = sk;
    const rim = new T.Mesh(sk.geometry, shellM(col, 0.5)); rim.position.copy(sk.position); rim.rotation.copy(sk.rotation); rim.scale.copy(sk.scale).multiplyScalar(1.04); rim.renderOrder = 8; parent.add(rim); B.rim = rim; }
  const inner = M(sph(sr * 0.7, 14, 10), glowM(col, 0.1), [0, 0, 0]); inner.renderOrder = 5; g.add(inner);
  const core = sprite(new T.Color(col).lerp(new T.Color(0xffffff), 0.35).getHex(), sr * 1.2, 0.55); core.scale.set(sr * 1.15, sr * 1.5, 1); core.position.set(0, 0.05 * sr, -0.22 * sr); core.renderOrder = 6; g.add(core);
  B.crown = g; B.gem = inner; B.halo = null; B.gemGlow = core; B.pocketR = sr; return g; }
function chakraShell(B, mesh, col, k = 1.08, o = 0.14) { if (LOW) return; const s = new T.Mesh(mesh.geometry, shellM(col, o)); s.position.copy(mesh.position); s.rotation.copy(mesh.rotation); s.scale.copy(mesh.scale).multiplyScalar(k); mesh.parent.add(s); B.shells.push(s); }

function newB(id, kind) { const root = G(); const body = G(); root.add(body); return { id, kind, root, body, head: null, jaw: null, neck: null, legs: [], arms: [], tails: [], wings: [], eyes: [], eyeGlows: [], flick: [], shells: [], extra: [], crown: null,
  ph: 0, t: 0, atk: null, H: 10, bodyR: 2.2, stride: 1, bob: 0.25, hover: 0, onStep: null, mouth: null }; }

// =====================================================================================================================
// 1 · NINE-TAILS — "Ember Fox": long lean fox, ember-red with dark crimson chakra armour plates, flame crest, nine big fanned tails
function ninetails() { const B = newB('ninetails', 'quad'); const C = { fur: 0xd8471a, dk: 0x5a1208, pl: 0x2a0c0c, bel: 0xf2a25a, gl: 0xff7a2a, eye: 0xffd040, cl: 0xf6efe2 };
  const fur = tm(C.fur, 0.14), dk = tm(C.dk), pl = tm(C.pl, 0.05), bel = tm(C.bel, 0.1), cl = basic(C.cl), gw = glowM(C.gl, 0.8);
  const b = B.body; b.position.y = 6.2;
  const chest = M(sph(2.6), fur, [0, 0.4, 2.4], [1, 1.05, 1.3]); b.add(chest); chakraShell(B, chest, C.gl);
  const hip = M(sph(2.3), fur, [0, 0.2, -2.6], [1, 0.95, 1.25]); b.add(hip); b.add(M(sph(2.0), fur, [0, 0.1, 0], [1, 0.9, 1.4]));
  b.add(M(sph(1.8), bel, [0, -0.9, 3.4], [1, 1, 0.8]));
  for (const sx of [-1, 1]) { b.add(M(sph(1.5, 10, 6, ), pl, [sx * 2.0, 1.5, 2.6], [0.55, 1, 1.25], [0, 0, sx * -0.5])); for (let k = 0; k < 3; k++) b.add(M(box(0.1, 0.1, 2.2 - k * 0.4), gw, [sx * (2.55 - k * 0.12), 0.6 + k * 0.75, 2.4], null, [0, 0, sx * -0.4])); }
  ridge(b, pl, 6, [0, 2.1, 3.2], [0, 1.6, -3.4], 1.1, 0.6, 0.45, -0.7);
  const neck = B.neck = G([0, 1.6, 4.4], [-0.5, 0, 0]); b.add(neck); neck.add(M(cyl(1.25, 1.7, 3, 10), fur, [0, 1.2, 0]));
  const head = B.head = G([0, 2.9, 0.6], [0.5, 0, 0]); neck.add(head); const sk = M(sph(1.7, 14, 10), fur, [0, 0, 0], [1, 0.9, 1.15]); head.add(sk); chakraShell(B, sk, C.gl, 1.1);
  head.add(M(box(1.3, 0.9, 2.8), fur, [0, -0.35, 2.0], null, [0.1, 0, 0])); head.add(M(sph(0.32, 8, 6), basic(0x120606), [0, -0.2, 3.4]));
  const jaw = B.jaw = G([0, -0.75, 0.9]); head.add(jaw); jaw.add(M(box(1.1, 0.35, 2.6), bel, [0, -0.1, 1.2])); jaw.add(M(box(0.9, 0.12, 2.2), basic(0x3a0606), [0, 0.12, 1.1]));
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) jaw.add(M(cone(0.1, 0.35, 4), cl, [sx * 0.42, 0.25, 0.6 + i * 0.7]));
  for (const sx of [-1, 1]) { const e = G([sx * 1.0, 1.3, -0.4], [-0.35, 0, sx * -0.32]); head.add(e); e.add(M(cone(0.7, 2.8, 4), fur, [0, 1.3, 0], [1, 1, 0.5])); e.add(M(cone(0.38, 1.1, 4), gw, [0, 2.6, 0], [1, 1, 0.5])); }
  for (let i = 0; i < 3; i++) head.add(M(cone(0.32 - i * 0.06, 2.2 - i * 0.4, 4), gw, [0, 1.4 - i * 0.15, -0.3 - i * 0.7], null, [-1.0, 0, 0])); // flame crest
  for (const sx of [-1, 1]) eye(B, head, [sx * 0.72, 0.35, 1.25], { r: 0.34, col: C.eye, ring: dk, s: [1.5, 0.55, 0.4], rot: [0, sx * 0.4, sx * -0.25] });
  crown(B, head, [0, 2.2, 0.5], C.gl); B.mouth = G([0, -0.5, 3.6]); head.add(B.mouth);
  for (const [z, ph] of [[2.8, 0], [-2.8, Math.PI * 0.5]]) for (const sx of [-1, 1]) leg(B, b, [sx * 1.7, -0.6, z], { up: 3.0, low: 3.1, r: 0.72, mat: fur, foot: dk, claw: cl, side: sx, ph: ph + (sx > 0 ? Math.PI : 0) });
  for (let i = 0; i < 9; i++) { const a = (i - 4) / 4; tail(B, b, [a * 0.6, 0.6, -4.2], { n: 8, len: 1.55, r0: 0.55, r1: 0.3, mat: fur, tip: gw, tipGlow: C.gl, yaw: a * 1.25, pitch: 0.35 + (1 - Math.abs(a)) * 0.45, amp: 0.2, spd: 1.4, fluff: 0.9, curl: 0.07 }); }
  B.H = 10.6; B.bodyR = 2.4; B.stride = 1.1; B.col = C.gl; B.dust = 0xc8a070; return B; }

// 2 · ONE-TAIL — "Dune Warden": squat upright sand spirit, sandstone plates, cobalt rune chevrons, orbiting sand rings, one huge tail
function onetail() { const B = newB('onetail', 'biped'); const C = { s: 0xcfa866, dk: 0x8a6634, pl: 0xb08848, rn: 0x2f6bff, eye: 0xffd23a };
  const sand = tm(C.s, 0.12), dk = tm(C.dk), pl = tm(C.pl), rn = glowM(C.rn, 0.9), cl = basic(0x3a2a18);
  const b = B.body; b.position.y = 4.4;
  const belly = M(sph(3.3), sand, [0, 1.6, 0], [1.15, 1.2, 1.0]); b.add(belly); chakraShell(B, belly, C.rn, 1.06, 0.12);
  b.add(M(sph(2.4), tm(0xe4c890, 0.1), [0, 1.0, 1.6], [1, 1.1, 0.6]));
  for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) b.add(M(box(1.5, 0.22, 0.2), rn, [sx * 0.9, 0.2 + i * 0.9, 3.05 - Math.abs(i - 1.5) * 0.12], null, [0, sx * 0.35, sx * (0.55 - i * 0.05)])); // rune chevrons
  for (let i = 0; i < 5; i++) b.add(M(box(2.2 - i * 0.2, 0.5, 1.2), pl, [0, 0.4 + i * 1.0, -3.0 + i * 0.1], null, [0.3, 0, 0])); // back plates
  const head = B.head = G([0, 5.6, 0.6]); b.add(head); const sk = M(sph(2.2, 14, 10), sand, [0, 0, 0], [1.25, 0.95, 1.05]); head.add(sk); chakraShell(B, sk, C.rn, 1.08, 0.12);
  head.add(M(sph(1.0, 10, 8), tm(0xe4c890), [0, -0.5, 1.9], [1.3, 0.8, 0.9])); head.add(M(sph(0.3, 8, 6), basic(0x2a1a0a), [0, -0.3, 2.75]));
  const jaw = B.jaw = G([0, -0.9, 1.3]); head.add(jaw); jaw.add(M(box(2.2, 0.35, 1.2), basic(0x3a0a06), [0, -0.1, 0.5])); for (let i = -2; i <= 2; i++) jaw.add(M(cone(0.12, 0.35, 4), basic(0xeee6d6), [i * 0.38, 0.15, 0.95]));
  for (const sx of [-1, 1]) { const e = G([sx * 1.9, 1.6, -0.2], [0, 0, sx * -0.5]); head.add(e); e.add(M(cone(0.8, 1.6, 3), sand, [0, 0.6, 0], [1, 1, 0.45])); e.add(M(cone(0.4, 0.9, 3), rn, [0, 0.55, 0.12], [1, 1, 0.3])); }
  for (const sx of [-1, 1]) { eye(B, head, [sx * 0.95, 0.45, 1.75], { r: 0.42, col: C.eye, ring: basic(0x1a2a5a), s: [1, 1, 0.4], rot: [0, sx * 0.3, 0] }); head.add(M(box(1.3, 0.16, 0.14), rn, [sx * 1.0, 1.1, 1.9], null, [0, sx * 0.3, sx * 0.25])); }
  crown(B, head, [0, 2.1, 0.2], C.rn); B.mouth = G([0, -0.6, 2.6]); head.add(B.mouth);
  for (const sx of [-1, 1]) arm(B, b, [sx * 3.5, 3.4, 0.6], { up: 2.2, low: 2.0, r: 0.85, mat: sand, hand: dk, claw: cl, side: sx, rest: 0.25 });
  for (const sx of [-1, 1]) leg(B, b, [sx * 1.8, -0.6, 0], { up: 1.9, low: 1.9, r: 1.05, mat: sand, foot: dk, claw: cl, side: sx, ph: sx > 0 ? 0 : Math.PI });
  tail(B, b, [0, 0.4, -2.8], { n: 9, len: 1.3, r0: 1.5, r1: 0.5, mat: sand, tip: pl, tipGlow: C.rn, pitch: 0.2, amp: 0.18, spd: 1.0, curl: 0.09 });
  for (let i = 0; i < 2; i++) { const r = M(tor(5.2 + i * 1.3, 0.09, 0.8, 40), glowM(0xe8d09a, 0.55), [0, 2 + i * 1.6, 0], null, [Math.PI / 2 + 0.2 * (i ? -1 : 1), 0, 0]); b.add(r); B.extra.push({ o: r, spin: 0.6 * (i ? -1 : 1) }); }
  B.H = 10.0; B.bodyR = 3.6; B.stride = 0.75; B.bob = 0.35; B.col = C.rn; B.dust = 0xd8b878; return B; }

// 3 · TWO-TAILS — "Cinder Lynx": slender long-legged cat, midnight fur, a mane of cold blue fire along the spine, two flame-tipped tails
function twotails() { const B = newB('twotails', 'quad'); const C = { f: 0x1c2450, dk: 0x0b1030, bl: 0x3a7bff, bl2: 0x8fd0ff, eye: 0xffd23a };
  const fur = tm(C.f, 0.15), dk = tm(C.dk), fire = glowM(C.bl, 0.85), fire2 = glowM(C.bl2, 0.7), cl = basic(0xe8e8f4);
  const b = B.body; b.position.y = 6.6;
  const chest = M(sph(2.4), fur, [0, 0.4, 2.2], [1, 1.1, 1.3]); b.add(chest); chakraShell(B, chest, C.bl, 1.1, 0.18); b.add(M(sph(2.1), fur, [0, 0.2, -1.6], [1, 0.95, 1.5]));
  for (let i = 0; i < 9; i++) { const z = 3.4 - i * 0.85, h = 1.4 + Math.sin(i * 0.9) * 0.5; const f = M(cone(0.42, h, 5), i % 2 ? fire2 : fire, [0, 1.7 + h / 2.6, z], null, [-0.5, 0, 0]); b.add(f); B.flick.push(f); }
  const neck = B.neck = G([0, 1.2, 3.8], [-0.7, 0, 0]); b.add(neck); neck.add(M(cyl(1.0, 1.35, 2.6, 10), fur, [0, 1.1, 0]));
  const head = B.head = G([0, 2.5, 0.4], [0.7, 0, 0]); neck.add(head); head.scale.setScalar(1.3); const sk = M(sph(1.5, 14, 10), fur, [0, 0, 0], [1.1, 0.9, 1.05]); head.add(sk); chakraShell(B, sk, C.bl, 1.12, 0.2);
  head.add(M(sph(0.85, 10, 8), fur, [0, -0.35, 1.25], [1.15, 0.75, 0.9])); head.add(M(sph(0.22, 8, 6), basic(0x6a7ab8), [0, -0.15, 1.95]));
  const jaw = B.jaw = G([0, -0.7, 0.9]); head.add(jaw); jaw.add(M(box(0.9, 0.25, 0.9), basic(0x2a0a2a), [0, 0, 0.4])); for (const sx of [-1, 1]) jaw.add(M(cone(0.08, 0.4, 4), cl, [sx * 0.3, 0.3, 0.75], null, [Math.PI, 0, 0]));
  for (const sx of [-1, 1]) { const e = G([sx * 0.9, 1.0, -0.2], [0, 0, sx * -0.18]); head.add(e); e.add(M(cone(0.55, 2.0, 3), fur, [0, 0.9, 0], [1, 1, 0.45])); const fl = M(cone(0.3, 1.4, 4), fire, [0, 2.2, 0]); e.add(fl); B.flick.push(fl); }
  for (const sx of [-1, 1]) eye(B, head, [sx * 0.62, 0.25, 1.15], { r: 0.34, col: C.eye, ring: dk, s: [1.3, 0.8, 0.4], rot: [0, sx * 0.45, sx * -0.12] });
  crown(B, head, [0, 1.85, 0.0], C.bl); B.mouth = G([0, -0.4, 1.9]); head.add(B.mouth);
  for (const [z, ph] of [[2.6, 0], [-2.4, Math.PI * 0.5]]) for (const sx of [-1, 1]) leg(B, b, [sx * 1.25, -0.4, z], { up: 2.9, low: 3.0, r: 0.75, mat: fur, foot: dk, claw: cl, side: sx, ph: ph + (sx > 0 ? Math.PI : 0) });
  for (const sx of [-1, 1]) tail(B, b, [sx * 0.5, 0.5, -3.6], { n: 9, len: 1.1, r0: 0.45, r1: 0.3, mat: fur, tip: fire, tipGlow: C.bl, yaw: sx * 0.35, pitch: 0.75, amp: 0.32, spd: 1.8, curl: 0.12 });
  B.H = 11.2; B.bodyR = 2.0; B.stride = 1.25; B.col = C.bl; B.dust = 0x8090c0; return B; }

// 4 · THREE-TAILS — "Reef Bastion": wide low tortoise, domed shell grown with coral spires and teal glow seams, beaked head, three club tails
function threetails() { const B = newB('threetails', 'quad'); const C = { sk: 0x5a7a72, sh: 0x2e4a44, co: 0xe07a6a, gl: 0x4ae0c0, eye: 0xff5a30 };
  const skin = tm(C.sk, 0.12), shell = tm(C.sh, 0.08), coral = tm(C.co, 0.15), gw = glowM(C.gl, 0.8), bone = basic(0xe8e2cc);
  const b = B.body; b.position.y = 3.6;
  const dome = M(sph(4.4, 18, 10), shell, [0, 1.2, 0], [1.15, 0.75, 1.3]); b.add(dome); chakraShell(B, dome, C.gl, 1.04, 0.14);
  b.add(M(cyl(5.1, 5.3, 0.8, 22), tm(0x3a5a50), [0, 0.2, 0], [1, 1, 1.12]));
  for (let ring = 0; ring < 2; ring++) { const n = ring ? 7 : 11, R = ring ? 2.4 : 4.0; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, h = ring ? 2.4 : 1.6;
    b.add(M(cone(0.42, h, 5), i % 3 ? coral : bone, [Math.cos(a) * R * 1.12, 1.2 + (ring ? 2.5 : 1.6) + h / 2.4, Math.sin(a) * R * 1.3], null, [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5])); } }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.add(M(box(0.12, 0.12, 3.6), gw, [Math.cos(a) * 2.6, 3.0, Math.sin(a) * 3.0], null, [0.45, -a, 0])); }
  const neck = B.neck = G([0, 0.4, 5.2], [-0.15, 0, 0]); b.add(neck); neck.add(M(cyl(1.1, 1.4, 2.2, 10), skin, [0, 0.4, 0.6], null, [1.2, 0, 0]));
  const head = B.head = G([0, 0.7, 1.9], [0.1, 0, 0]); neck.add(head); const sk = M(sph(1.6, 14, 10), skin, [0, 0, 0], [1.1, 0.9, 1.25]); head.add(sk); chakraShell(B, sk, C.gl, 1.1);
  head.add(M(cone(0.8, 1.5, 6), bone, [0, -0.35, 2.0], [1, 1, 0.6], [Math.PI / 2, 0, 0])); // beak
  for (let i = 0; i < 4; i++) head.add(M(cone(0.18, 1.2 - i * 0.2, 4), coral, [0, 1.3, 0.6 - i * 0.55], null, [-0.6, 0, 0])); // crest fin
  const jaw = B.jaw = G([0, -0.85, 0.8]); head.add(jaw); jaw.add(M(cone(0.6, 1.1, 6), bone, [0, 0, 0.9], [1, 1, 0.4], [Math.PI / 2, 0, 0]));
  for (const sx of [-1, 1]) eye(B, head, [sx * 0.95, 0.35, 1.0], { r: 0.32, col: C.eye, ring: shell, s: [1.1, 1, 0.4], rot: [0, sx * 0.7, 0] });
  crown(B, head, [0, 2.0, -0.2], C.gl); B.mouth = G([0, -0.4, 2.8]); head.add(B.mouth);
  for (const [z, ph] of [[3.2, 0], [-3.2, Math.PI * 0.5]]) for (const sx of [-1, 1]) leg(B, b, [sx * 3.7, -0.2, z], { up: 1.7, low: 1.7, r: 1.05, mat: skin, foot: shell, claw: bone, side: sx, ph: ph + (sx > 0 ? Math.PI : 0) });
  for (let i = 0; i < 3; i++) { const Tl = tail(B, b, [(i - 1) * 1.1, 0.3, -5.0], { n: 6, len: 1.4, r0: 0.75, r1: 0.6, mat: skin, tip: coral, tipGlow: C.gl, yaw: (i - 1) * 0.5, pitch: 0.1, amp: 0.2, spd: 0.9, curl: 0.02 }); Tl.segs[5].add(M(sph(1.0, 10, 8), shell, [0, 0, -1.4])); ridge(Tl.segs[5], bone, 3, [0, 0.6, -0.8], [0, 0.6, -1.9], 0.8, 0.8, 0.3, 0); }
  B.H = 8.6; B.bodyR = 4.8; B.stride = 0.7; B.bob = 0.15; B.col = C.gl; B.dust = 0x8aa098; return B; }

// 5 · FOUR-TAILS — "Magma Brute": hunched basalt ape, molten seams, a mane of rock spikes, one swept horn, long arms, four ember tails
function fourtails() { const B = newB('fourtails', 'biped'); const C = { r: 0x5a1a14, dk: 0x2a0c0a, rk: 0x3a3030, mg: 0xff6a20, eye: 0xffe040 };
  const hide = tm(C.r, 0.18), dk = tm(C.dk), rock = tm(C.rk, 0.05), mg = glowM(C.mg, 0.9), bone = basic(0xf0e2c8);
  const b = B.body; b.position.y = 5.0; b.rotation.x = 0.35;
  const torso = M(sph(3.0), hide, [0, 2.4, 0.4], [1.3, 1.2, 1.0]); b.add(torso); chakraShell(B, torso, C.mg, 1.06, 0.16); b.add(M(sph(2.2), hide, [0, 0.4, -0.2], [1.2, 1, 1]));
  for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; b.add(M(box(0.16, 2.2, 0.14), mg, [Math.sin(a) * 3.6, 2.2 + Math.cos(i) * 0.5, Math.cos(a) * 2.6], null, [0, a, 0.4 * Math.sin(i * 1.7)])); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.add(M(cone(0.5, 2.2, 4), rock, [Math.cos(a) * 2.5, 4.4 + Math.sin(a) * 0.3, Math.sin(a) * 1.8 - 0.5], null, [Math.sin(a) * 0.8 - 0.6, 0, -Math.cos(a) * 0.8])); }
  const head = B.head = G([0, 4.9, 1.6], [-0.3, 0, 0]); b.add(head); const sk = M(sph(1.6, 14, 10), hide, [0, 0, 0], [1.15, 0.95, 1.0]); head.add(sk); chakraShell(B, sk, C.mg, 1.1, 0.18);
  head.add(M(box(2.6, 0.5, 1.0), rock, [0, 0.55, 1.0], null, [0.3, 0, 0])); // brow ridge
  head.add(M(sph(1.0, 10, 8), dk, [0, -0.6, 1.2], [1.2, 0.8, 0.9]));
  const horn = G([0, 1.1, 0.3], [-0.4, 0, 0]); head.add(horn); horn.add(M(cone(0.42, 2.8, 6), bone, [0, 1.3, -0.4], null, [-0.5, 0, 0]));
  const jaw = B.jaw = G([0, -1.0, 1.1]); head.add(jaw); jaw.add(M(box(1.6, 0.4, 1.0), dk, [0, -0.1, 0.3])); for (const sx of [-1, 1]) jaw.add(M(cone(0.15, 0.8, 4), bone, [sx * 0.6, 0.5, 0.6]));
  for (const sx of [-1, 1]) eye(B, head, [sx * 0.62, 0.15, 1.35], { r: 0.26, col: C.eye, ring: rock, s: [1.3, 0.7, 0.4], rot: [0, sx * 0.3, sx * 0.2] });
  crown(B, head, [0, 1.9, -0.6], C.mg); B.mouth = G([0, -0.7, 1.9]); head.add(B.mouth);
  for (const sx of [-1, 1]) arm(B, b, [sx * 3.6, 3.4, 0.8], { up: 3.4, low: 3.2, r: 1.0, mat: hide, hand: rock, claw: bone, side: sx, rest: -0.35 });
  for (const sx of [-1, 1]) leg(B, b, [sx * 1.6, -0.5, -0.4], { up: 2.6, low: 2.3, r: 0.95, mat: hide, foot: rock, claw: bone, side: sx, ph: sx > 0 ? 0 : Math.PI, rest: -0.35 });
  for (let i = 0; i < 4; i++) { const a = (i - 1.5) / 1.5; tail(B, b, [a * 0.8, 0.0, -2.0], { n: 7, len: 1.1, r0: 0.55, r1: 0.25, mat: dk, tip: mg, tipGlow: C.mg, yaw: a * 0.7, pitch: 0.35, amp: 0.25, spd: 1.3, curl: 0.1 }); }
  B.H = 10.3; B.bodyR = 3.4; B.stride = 0.9; B.col = C.mg; B.dust = 0x6a4a3a; return B; }

// 6 · FIVE-TAILS — "Mist Stag": tall pale stag-horse, crimson stripe marks, branching antlers, steam vents on the shoulders, five ribbon tails
function fivetails() { const B = newB('fivetails', 'quad'); const C = { f: 0xebe2d2, dk: 0xa89a86, mk: 0xc0392b, st: 0xf4f0ea, eye: 0x50c8ff };
  const fur = tm(C.f, 0.12), dk = tm(C.dk), mk = basic(C.mk), steam = glowM(C.st, 0.35), ant = tm(0x8a6a4a), gw = glowM(C.eye, 0.7);
  const b = B.body; b.position.y = 7.0;
  const chest = M(sph(2.2), fur, [0, 0.3, 1.9], [1, 1.1, 1.3]); b.add(chest); chakraShell(B, chest, 0xffffff, 1.08, 0.12); b.add(M(sph(2.0), fur, [0, 0.2, -1.7], [1, 0.95, 1.45]));
  for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) b.add(M(box(0.12, 1.6, 0.5), mk, [sx * 2.05, 0.4, 2.6 - i * 1.3], null, [0, 0, sx * -0.3]));
  for (const sx of [-1, 1]) { const v = G([sx * 1.4, 1.9, 2.4]); b.add(v); v.add(M(cyl(0.35, 0.5, 0.6, 8), dk)); const pf = sprite(C.st, 3.2, 0.3); pf.position.y = 1.2; v.add(pf); B.extra.push({ puff: pf }); }
  const neck = B.neck = G([0, 1.2, 3.4], [-0.95, 0, 0]); b.add(neck); neck.add(M(cyl(0.9, 1.3, 3.8, 10), fur, [0, 1.7, 0])); ridge(neck, mk, 5, [0, 0.4, -0.9], [0, 3.4, -0.6], 0.6, 0.4, 0.2, -0.3);
  const head = B.head = G([0, 3.8, 0.2], [1.25, 0, 0]); neck.add(head); const sk = M(sph(1.15, 14, 10), fur, [0, 0, 0], [1, 0.95, 1.3]); head.add(sk); chakraShell(B, sk, 0xffffff, 1.12, 0.14);
  head.add(M(cyl(0.55, 0.8, 2.2, 10), fur, [0, -0.25, 1.5], null, [Math.PI / 2, 0, 0])); head.add(M(box(0.7, 0.12, 0.7), mk, [0, 0.45, 1.2]));
  const jaw = B.jaw = G([0, -0.7, 1.0]); head.add(jaw); jaw.add(M(box(0.8, 0.22, 1.6), dk, [0, 0, 0.8]));
  for (const sx of [-1, 1]) { const a = G([sx * 0.55, 0.9, -0.2], [-0.5, 0, sx * -0.5]); head.add(a); a.add(M(cyl(0.12, 0.2, 2.4, 6), ant, [0, 1.2, 0])); for (let k = 0; k < 3; k++) a.add(M(cyl(0.07, 0.12, 1.1 - k * 0.2, 5), ant, [sx * 0.35, 0.8 + k * 0.6, 0.15], null, [0.3, 0, sx * -0.9]));
    const tip = sprite(C.eye, 0.9, 0.5); tip.position.y = 2.5; a.add(tip); }
  for (const sx of [-1, 1]) eye(B, head, [sx * 0.6, 0.2, 0.75], { r: 0.26, col: C.eye, ring: mk, s: [1.2, 0.8, 0.4], rot: [0, sx * 0.9, 0] });
  crown(B, head, [0, 1.25, -0.5], C.eye); B.mouth = G([0, -0.4, 2.6]); head.add(B.mouth);
  for (const [z, ph] of [[2.4, 0], [-2.4, Math.PI * 0.5]]) for (const sx of [-1, 1]) leg(B, b, [sx * 1.2, -0.4, z], { up: 3.5, low: 3.6, r: 0.62, mat: fur, foot: dk, side: sx, ph: ph + (sx > 0 ? Math.PI : 0), hoof: true });
  for (let i = 0; i < 5; i++) { const a = (i - 2) / 2; tail(B, b, [a * 0.5, 0.6, -3.4], { n: 9, len: 1.0, r0: 0.22, r1: 0.12, mat: fur, tip: gw, tipGlow: C.eye, yaw: a * 0.6, pitch: 0.6 - Math.abs(a) * 0.2, amp: 0.4, spd: 1.2, curl: 0.06 }); }
  B.H = 12.4; B.bodyR = 2.2; B.stride = 1.3; B.col = 0xd8f0ff; B.dust = 0xd0c8c0; return B; }

// 7 · SIX-TAILS — "Tide Mollusk": a tall glossy slug that rears up, frilled mantle, glowing eye stalks, six tendrils, drifting bubbles
function sixtails() { const B = newB('sixtails', 'glide'); const C = { s: 0xd6efe6, dk: 0x9fc8bc, fr: 0xe8d070, gl: 0xbff8e0, eye: 0xfff070 };
  const skin = toon(C.s, { emissive: 0x1a2a26, transparent: true, opacity: 0.92 }), dk = tm(C.dk), fr = tm(C.fr, 0.15), gw = glowM(C.gl, 0.6);
  const b = B.body; b.position.y = 0;
  const spine = []; let cur = b; for (let i = 0; i < 6; i++) { const s = G(i ? [0, 1.55, 0.25] : [0, 1.6, -1.2]); cur.add(s); const r = 3.0 - i * 0.32; const m = M(sph(r, 14, 10), skin, [0, 0, 0], [1, 0.8, 1.05]); s.add(m); if (i === 2) chakraShell(B, m, C.gl, 1.08, 0.14);
    if (i < 5) for (const sx of [-1, 1]) s.add(M(box(0.2, 0.5, r * 1.6), fr, [sx * r * 0.95, 0.2, 0], null, [0, 0, sx * 0.5])); spine.push(s); cur = s; }
  B.spine = spine; for (let i = 0; i < 4; i++) b.add(M(sph(2.6 - i * 0.3, 12, 8), skin, [0, 0.9, -3.0 - i * 2.0], [1.2, 0.5, 1.2]));
  const head = B.head = G([0, 1.4, 0.6]); spine[5].add(head); const sk = M(sph(1.6, 14, 10), skin, [0, 0, 0], [1.2, 0.8, 1.1]); head.add(sk); chakraShell(B, sk, C.gl, 1.1, 0.14);
  const jaw = B.jaw = G([0, -0.6, 1.2]); head.add(jaw); jaw.add(M(sph(0.6, 10, 8), basic(0x2a3a34), [0, 0, 0.2], [1.4, 0.4, 0.6]));
  for (const sx of [-1, 1]) { const st = G([sx * 0.7, 0.9, 0.5], [-0.3, 0, sx * -0.35]); head.add(st); st.add(M(cyl(0.18, 0.3, 2.4, 7), dk, [0, 1.2, 0])); eye(B, st, [0, 2.5, 0.1], { r: 0.42, col: C.eye, ring: dk, s: [1, 1, 1] }); }
  for (const sx of [-1, 1]) { const f = G([sx * 1.4, 0.2, 0.9], [0, 0, sx * 0.9]); head.add(f); f.add(M(cone(0.35, 1.6, 5), dk, [0, 0.8, 0])); }
  crown(B, head, [0, 1.4, -0.7], C.gl); B.mouth = G([0, -0.4, 2.0]); head.add(B.mouth);
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) / 2.5; tail(B, b, [a * 2.2, 0.8, -9.5], { n: 7, len: 1.25, r0: 0.6, r1: 0.18, mat: skin, tip: gw, tipGlow: C.gl, yaw: a * 0.9, pitch: 0.05, amp: 0.3, spd: 1.1, curl: 0.05 }); }
  B.H = 11.0; B.bodyR = 3.0; B.stride = 0.8; B.col = C.gl; B.dust = 0xa8d8c8; B.bubbles = true; return B; }

// 8 · SEVEN-TAILS — "Jade Hornet-Beetle": hovering armoured beetle, rhino horn, six glassy wings + one segmented stinger tail (7)
function seventails() { const B = newB('seventails', 'hover'); const C = { sh: 0x2f8a3a, dk: 0x16401c, gl: 0x9aff7a, wing: 0xb8ffd0, eye: 0xff9a20 };
  const shell = tm(C.sh, 0.18), dk = tm(C.dk), gw = glowM(C.gl, 0.8), cl = basic(0x1a1a10);
  const b = B.body; b.position.y = 7.2;
  const thx = M(sph(2.4, 16, 10), shell, [0, 0, 1.0], [1.15, 0.9, 1.25]); b.add(thx); chakraShell(B, thx, C.gl, 1.08, 0.16);
  b.add(M(box(0.12, 0.12, 4.4), gw, [0, 2.15, 0.6]));
  const head = B.head = G([0, 0.3, 3.8]); b.add(head); const sk = M(sph(1.35, 14, 10), shell, [0, 0, 0], [1.2, 0.9, 1.1]); head.add(sk); chakraShell(B, sk, C.gl, 1.1, 0.16);
  const horn = G([0, 0.6, 0.9], [-0.9, 0, 0]); head.add(horn); horn.add(M(cone(0.55, 3.6, 7), dk, [0, 1.8, 0])); for (const sx of [-1, 1]) horn.add(M(cone(0.2, 1.0, 5), dk, [sx * 0.4, 2.2, 0], null, [0, 0, sx * -0.8]));
  const jaw = B.jaw = G([0, -0.7, 1.0]); head.add(jaw); for (const sx of [-1, 1]) jaw.add(M(cone(0.18, 1.1, 5), cl, [sx * 0.45, 0, 0.5], null, [Math.PI / 2, 0, sx * 0.4]));
  for (const sx of [-1, 1]) { const e = eye(B, head, [sx * 0.85, 0.15, 0.7], { r: 0.42, col: C.eye, ring: dk, s: [1, 1.1, 0.7], rot: [0, sx * 0.8, 0] }); for (let k = 0; k < 3; k++) e.add(M(sph(0.12, 6, 5), basic(0xffd890), [Math.cos(k * 2.1) * 0.22, Math.sin(k * 2.1) * 0.22, 0.32])); }
  crown(B, head, [0, 1.5, -0.6], C.gl); B.mouth = G([0, -0.3, 1.6]); head.add(B.mouth);
  const abd = tail(B, b, [0, -0.2, -1.2], { n: 7, len: 1.25, r0: 1.7, r1: 0.35, mat: shell, tip: dk, tipGlow: C.gl, pitch: -0.25, amp: 0.12, spd: 0.8, curl: -0.08 }); abd.segs[6].add(M(cone(0.3, 1.6, 6), cl, [0, 0, -1.6], null, [-Math.PI / 2, 0, 0]));
  for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) { const w = G([sx * 1.1, 1.6, 1.4 - i * 1.2]); b.add(w);
    const blade = M(new T.PlaneGeometry(6.2 - i * 1.0, 1.9 - i * 0.25), basic(C.wing, { transparent: true, opacity: 0.32, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }), [sx * (3.1 - i * 0.5), 0, 0], null, [-Math.PI / 2, 0, 0]); w.add(blade);
    w.add(M(box(6.0 - i * 1.0, 0.06, 0.06), gw, [sx * (3.0 - i * 0.5), 0.02, 0])); B.wings.push({ g: w, side: sx, i }); }
  for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) leg(B, b, [sx * 1.6, -1.0, 1.8 - i * 1.3], { up: 1.8, low: 2.0, r: 0.22, mat: dk, foot: dk, side: sx, ph: i + sx, rest: 0.6 });
  B.H = 11.6; B.bodyR = 2.6; B.stride = 1; B.hover = 1; B.col = C.gl; B.dust = 0x90b080; return B; }

// 9 · EIGHT-TAILS — "Tusk Kraken": broad bull-headed titan, huge back-swept horns, hooves, eight suckered tentacles behind it
function eighttails() { const B = newB('eighttails', 'biped'); const C = { s: 0x7a5480, dk: 0x3e2444, hn: 0xe8dcc8, gl: 0xd88aff, eye: 0xffe040 };
  const skin = tm(C.s, 0.15), dk = tm(C.dk), hn = tm(C.hn, 0.1), gw = glowM(C.gl, 0.85), sk2 = basic(0xe8c0e8);
  const b = B.body; b.position.y = 5.6; b.rotation.x = 0.15;
  const torso = M(sph(3.0), skin, [0, 2.4, 0.3], [1.35, 1.15, 0.95]); b.add(torso); chakraShell(B, torso, C.gl, 1.06, 0.16); b.add(M(sph(2.2), skin, [0, 0.3, 0], [1.2, 1, 0.95]));
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) b.add(M(box(1.3, 0.12, 0.12), gw, [sx * 1.2, 1.4 + i * 0.9, 3.0], null, [0, sx * 0.4, sx * 0.3]));
  const head = B.head = G([0, 5.0, 1.0]); b.add(head); const hs = M(sph(1.6, 14, 10), skin, [0, 0, 0], [1.2, 1.0, 1.05]); head.add(hs); chakraShell(B, hs, C.gl, 1.1, 0.16);
  head.add(M(sph(1.0, 10, 8), dk, [0, -0.5, 1.3], [1.3, 0.85, 0.8])); for (const sx of [-1, 1]) head.add(M(sph(0.18, 6, 5), basic(0x150815), [sx * 0.4, -0.45, 2.05]));
  for (const sx of [-1, 1]) { const h = G([sx * 1.4, 0.7, -0.1], [0, 0, 0]); head.add(h); let c = h; for (let k = 0; k < 6; k++) { const s = G(k ? [1.0, 0, 0] : [0, 0, 0], [0, k ? -0.12 : 0, k ? 0.3 : 0.15]); c.add(s); s.add(M(cyl(0.5 - k * 0.07, 0.55 - k * 0.07, 1.05, 7), hn, [0.5, 0, 0], null, [0, 0, Math.PI / 2])); c = s; }
    h.scale.x = sx; h.rotation.y = sx * 0.3; }
  const jaw = B.jaw = G([0, -1.0, 1.0]); head.add(jaw); jaw.add(M(box(1.5, 0.35, 0.9), dk, [0, -0.1, 0.4]));
  for (const sx of [-1, 1]) eye(B, head, [sx * 0.7, 0.35, 1.3], { r: 0.28, col: C.eye, ring: dk, s: [1.3, 0.75, 0.4], rot: [0, sx * 0.35, sx * -0.1] });
  crown(B, head, [0, 1.9, -0.3], C.gl); B.mouth = G([0, -0.7, 2.1]); head.add(B.mouth);
  for (const sx of [-1, 1]) arm(B, b, [sx * 3.9, 3.6, 0.3], { up: 2.8, low: 2.6, r: 0.95, mat: skin, hand: dk, claw: hn, side: sx, rest: 0.15 });
  for (const sx of [-1, 1]) leg(B, b, [sx * 1.7, -0.6, 0], { up: 2.6, low: 2.6, r: 0.95, mat: skin, foot: dk, side: sx, ph: sx > 0 ? 0 : Math.PI, hoof: true });
  for (let i = 0; i < 8; i++) { const a = (i - 3.5) / 3.5; const Tl = tail(B, b, [a * 1.8, 0.4, -1.8], { n: 8, len: 1.15, r0: 0.62, r1: 0.18, mat: skin, tip: gw, tipGlow: C.gl, yaw: a * 1.1, pitch: 0.2 + Math.abs(a) * 0.3, amp: 0.34, spd: 1.2, curl: 0.14 });
    if (!LOW) for (let k = 1; k < 6; k += 2) Tl.segs[k].add(M(cyl(0.14, 0.14, 0.06, 8), sk2, [0, -0.5 + k * 0.04, -0.6], null, [0, 0, 0])); }
  B.H = 11.0; B.bodyR = 3.6; B.stride = 0.9; B.col = C.gl; B.dust = 0x8a7a8a; return B; }

// 10 · TEN-TAILS — v1.120.24o: the full model lives in its own lazy chunk on the assets host (tt.js, src/tt/tt.js); init() fetches it
// alongside bx.js and loadBx waits for it. If that chunk can't load, the Eight-Tails rig stands in so the form still works.
let TT = null;
function tentails() { if (TT) return TT.build({ T, basic, softDot, newB, MS, low: LOW }); const B = eighttails(); B.id = 'tentails'; return B; }

const BUILD = { ninetails, onetail, twotails, threetails, fourtails, fivetails, sixtails, seventails, eighttails, tentails };
export const BX_IDS = Object.keys(BUILD);
// tails counted on the model (seventails: 1 stinger tail + 6 wings = 7)
export function tailCount(B) { return B.tails.length + (B.id === 'seventails' ? B.wings.length : 0); }

// ---- animation -------------------------------------------------------------------------------------------------------
const ATK_LEN = { bomb: 1.3, sweep: 0.7, roar: 1.3, claw: 0.45, rise: 1.6 };
function curve(k) { return Math.sin(Math.min(1, Math.max(0, k)) * Math.PI); }
function animate(B, dt, t, o = {}) { B.t += dt; const sp = Math.min(1.6, o.speed || 0), rage = o.rage || 0.5; const moving = sp > 0.08;
  B.ph += dt * (moving ? 2.6 + sp * 2.2 : 0) / B.stride; const ph = B.ph;
  const a = B.atk; let ak = 0, kind = ''; if (a) { a.t += dt; ak = a.t / (ATK_LEN[a.kind] || 1); kind = a.kind; if (ak >= 1) { B.atk = null; ak = 0; kind = ''; } }
  const c = curve(ak); const breathe = Math.sin(t * 1.6) * 0.05;
  // body bob + hover + rise from the ground on transform
  const rise = kind === 'rise' ? Math.min(1, ak * 1.6) : 1; B.root.scale.setScalar(B.baseScale * (0.35 + 0.65 * rise));
  const base = B.body.userData.y0 ??= B.body.position.y; const bx = B.body.userData.rx0 ??= B.body.rotation.x;
  B.body.position.y = base + (moving ? Math.abs(Math.sin(ph)) * -B.bob : 0) + breathe + (B.hover ? Math.sin(t * 2.2) * 0.5 : 0);
  B.body.rotation.x = bx + (kind === 'roar' ? -0.25 * c : 0) + (kind === 'bomb' ? 0.12 * c : 0);
  B.body.rotation.y = kind === 'sweep' ? Math.sin(ak * Math.PI * 2) * 0.55 : 0;
  B.body.rotation.z = moving && B.kind === 'biped' ? Math.sin(ph) * 0.06 : 0;
  // legs: swing about the hip, knee folds on the forward swing; footfall (the moment a foot plants) fires onStep
  for (const L of B.legs) { const s = Math.sin(ph + L.ph); const amp = moving ? (B.kind === 'hover' ? 0.15 : 0.5) : 0;
    L.hip.rotation.x = L.rest + s * amp + (B.kind === 'hover' ? Math.sin(t * 3 + L.ph) * 0.1 : 0); L.knee.rotation.x = (moving ? Math.max(0, Math.cos(ph + L.ph)) * 0.9 : 0.05) * (B.kind === 'quad' ? -1 : 1) * (B.kind === 'hover' ? 0.3 : 1) + (L.rest ? -L.rest * 0.6 : 0);
    const was = L.s0 ?? s; if (moving && B.kind !== 'hover' && was > 0 && s <= 0 && B.onStep) { L.ft.getWorldPosition(B._v || (B._v = new T.Vector3())); B.onStep(B._v, L); } L.s0 = s; }
  // hover (beetle): no feet, so each slow wing downstroke while moving thumps the air (shake + dust below)
  if (B.kind === 'hover' && moving && B.onStep) { const s = Math.sin(ph * 0.5); if ((B._h0 ?? s) > 0 && s <= 0) { B.body.getWorldPosition(B._v || (B._v = new T.Vector3())); B.onStep(B._v, null); } B._h0 = s; }
  // glide (slug): the spine undulates; steps are squelches at the base
  if (B.spine) { for (let i = 0; i < B.spine.length; i++) { B.spine[i].rotation.x = Math.sin(t * 1.3 - i * 0.7) * 0.06 + (kind === 'roar' ? -0.12 * c : 0) + (kind === 'bomb' ? 0.1 * c : 0); B.spine[i].rotation.z = Math.sin(t * 0.9 - i * 0.5) * 0.04 + (kind === 'sweep' ? Math.sin(ak * Math.PI * 2) * 0.12 : 0); }
    if (moving && B.onStep) { const s = Math.sin(ph * 0.7); if ((B._g0 ?? s) > 0 && s <= 0) { B.body.getWorldPosition(B._v || (B._v = new T.Vector3())); B.onStep(B._v, null); } B._g0 = s; } }
  // arms: walking swing + claw / sweep / roar poses
  for (const A of B.arms) { const s = Math.sin(ph + (A.side > 0 ? 0 : Math.PI)); let rx = A.rest + (moving ? s * 0.45 : Math.sin(t * 1.2 + A.side) * 0.05), rz = A.side * 0.12, el = -0.35;
    if (kind === 'claw' && A.side > 0) { rx = -2.2 * c; el = -0.2; } if (kind === 'roar') { rx = -1.2 * c; rz = A.side * (0.12 + 0.9 * c); } if (kind === 'sweep') { rz = A.side * (0.12 + 1.0 * c); rx = -0.6 * c; } if (kind === 'bomb') { rx = -0.9 * c; rz = A.side * 0.5 * c; }
    A.sh.rotation.x = rx; A.sh.rotation.z = rz; A.el.rotation.x = el; }
  // quadrupeds claw with a front leg
  if (kind === 'claw' && !B.arms.length && B.legs[0]) B.legs[0].hip.rotation.x = -1.4 * c;
  // tails: a wave travels from the base to the tip; sweep lashes them sideways, rage lifts them
  for (const Tl of B.tails) { const w = Tl.spd * (1 + rage * 0.6); for (let i = 0; i < Tl.segs.length; i++) { const s = Tl.segs[i], k = i / Tl.segs.length;
      s.rotation.y = Math.sin(t * w - i * 0.55 + Tl.off) * Tl.amp * (0.4 + k) + (kind === 'sweep' ? Math.sin(ak * Math.PI * 2) * 0.35 : 0);
      s.rotation.x = (i ? Tl.curl + rage * 0.03 : 0) + Math.cos(t * w * 0.7 - i * 0.4 + Tl.off) * 0.05; } }
  // wings (beetle): fast flutter
  for (const W of B.wings) { W.g.rotation.z = W.side * (0.2 + Math.sin(t * 22 + W.i) * 0.35); W.g.rotation.y = W.side * (0.15 + W.i * 0.25); }
  // head / jaw: look about when idle, drop and open to charge the bomb, rear up to roar
  if (B.head) { const hx = B.head.userData.rx0 ??= B.head.rotation.x; B.head.rotation.x = hx + (moving ? Math.sin(ph * 2) * 0.04 : Math.sin(t * 0.7) * 0.05) + (kind === 'bomb' ? 0.25 * c : 0) + (kind === 'roar' ? -0.45 * c : 0); B.head.rotation.y = moving ? 0 : Math.sin(t * 0.45) * 0.18; }
  if (B.jaw) B.jaw.rotation.x = 0.04 + Math.max(kind === 'bomb' ? 0.55 * c : 0, kind === 'roar' ? 0.7 * c : 0, kind === 'claw' ? 0.25 * c : 0) + (Math.sin(t * 0.8) > 0.97 ? 0.15 : 0);
  // charging orb in the mouth during the bomb
  if (B.orb) { const on = kind === 'bomb' && ak < 0.75; B.orb.visible = on; if (on) { const k = ak / 0.75; B.orb.scale.setScalar(0.3 + k * 1.6); B.orb.rotation.y += dt * 6; } }
  // glow pulses
  const pulse = 0.55 + Math.sin(t * 3) * 0.12 + rage * 0.2; for (const g of B.eyeGlows) g.material.opacity = Math.min(1, pulse); for (let i = 0; i < B.flick.length; i++) { const f = B.flick[i]; const k = 0.85 + Math.sin(t * 9 + i * 1.7) * 0.15; f.scale.y = (f.isSprite ? f.scale.x : 1) * k; if (f.material) f.material.opacity = (f.isSprite ? 0.55 : 0.75) * k; }
  for (const s of B.shells) s.material.opacity = 0.1 + Math.sin(t * 2 + s.id) * 0.04 + rage * 0.05;
  for (const e of B.extra) { if (e.spin) e.o.rotation.z += dt * e.spin; if (e.puff) { e.puff.material.opacity = 0.18 + Math.max(0, Math.sin(t * 2.4)) * 0.3; e.puff.position.y = 1.2 + ((t * 0.8) % 1) * 1.2; } }
  if (B.gemGlow) { B.gemGlow.material.opacity = 0.5 + Math.sin(t * 2.4) * 0.08; B.gem.material.opacity = 0.09 + Math.sin(t * 1.7) * 0.03; if (B.rim) B.rim.material.opacity = 0.42 + Math.sin(t * 2.0) * 0.08; }
}
// ---- public: build one beast, ready for the host ------------------------------------------------------------------
export function buildBx(id, opts = {}) { if (opts.low != null) LOW = !!opts.low; const f = BUILD[id] || BUILD.ninetails; const B = f();
  B.baseScale = opts.scale || 1; B.root.scale.setScalar(B.baseScale);
  if (B.mouth) { const orb = new T.Group(); orb.add(new T.Mesh(sph(0.6, 12, 9), basic(0x07040c))); orb.add(new T.Mesh(sph(0.85, 12, 9), glowM(B.col, 0.45))); orb.add(sprite(B.col, 3.4, 0.6)); orb.visible = false; B.mouth.add(orb); B.orb = orb; }
  B.height = () => { B.root.updateMatrixWorld(true); let top = -1e9, bot = 1e9; const v = new T.Vector3(); B.root.traverse(o => { if (!o.isMesh || !o.geometry || o.material.wireframe) return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox;
    for (let i = 0; i < 8; i++) { v.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(o.matrixWorld); if (v.y > top) top = v.y; if (v.y < bot) bot = v.y; } }); return { top, bot }; };
  // stand it on the ground: measure the lowest point at rest and lift/lower the body so the feet touch y = 0 (hover beasts float)
  { const sc = B.root.scale.x; B.root.scale.setScalar(1); const hb = B.height(); B.body.position.y += (B.hover ? 2.6 : 0) - hb.bot; B.body.userData.y0 = undefined; const h2 = B.height(); B.H = h2.top; B.root.scale.setScalar(sc); }
  let meshes = 0; B.root.traverse(o => { if (o.isMesh) { meshes++; o.frustumCulled = false; } }); B.meshes = meshes;
  B.animate = (dt, t, o) => animate(B, dt, t, o); B.attack = (kind) => { B.atk = { kind, t: 0 }; };
  B.crystalPos = (v) => (B.crown ? B.crown.getWorldPosition(v) : B.root.getWorldPosition(v).setY(B.root.position.y + B.H * B.baseScale)); B.mouthPos = (v) => (B.mouth ? B.mouth.getWorldPosition(v) : B.crystalPos(v));
  B.setCol = () => {}; B.dispose = () => { B.root.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); };
  return B; }

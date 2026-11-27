// v1.121.0 code-built Zanpakuto (sealed + Shikai forms per type) and the spirit figures (one silhouette per personality archetype).
import { SHIKAI } from './data.js';
let T, D;
export function modelsInit(t, d) { T = t; D = d; }
const M = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
const glow = (col, op = 0.9) => new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending });
const hsl = (h, s, l) => new T.Color().setHSL(((h % 360) + 360) % 360 / 360, s, l).getHex();
// the sword: hilt at the origin, blade along +z. released = Shikai form.
export function buildSword(zp, released = false) {
  const g = new T.Group(); const S = zp.sword; const ty = SHIKAI[zp.type]; const L = 1.05 * S.len * (released ? 1.18 : 1);
  const steel = D.toon(0xd9dde6), wrap = D.toon(S.wrap), guardM = D.toon(0x2a2620), gold = D.toon(0xc8a040);
  M(g, new T.CylinderGeometry(0.028, 0.03, 0.3, 6), wrap, 0, 0, -0.06).rotation.x = Math.PI / 2; // handle
  M(g, new T.SphereGeometry(0.035, 6, 5), gold, 0, 0, -0.22);
  const gd = S.guard, gz = 0.1;
  if (gd === 'round' || gd === 'ring') { const t = M(g, gd === 'ring' ? new T.TorusGeometry(0.075, 0.018, 6, 16) : new T.CylinderGeometry(0.085, 0.085, 0.022, 14), guardM, 0, 0, gz); t.rotation.x = Math.PI / 2; if (gd === 'ring') t.rotation.x = 0; }
  else if (gd === 'square') M(g, new T.BoxGeometry(0.15, 0.15, 0.022), guardM, 0, 0, gz);
  else if (gd === 'cross') { M(g, new T.BoxGeometry(0.34, 0.04, 0.03), guardM, 0, 0, gz); }
  else if (gd === 'flower') { for (let i = 0; i < 5; i++) { const p = M(g, new T.SphereGeometry(0.04, 6, 4), gold, Math.cos(i * 1.257) * 0.06, Math.sin(i * 1.257) * 0.06, gz); p.scale.z = 0.4; } }
  else if (gd === 'star') { for (let i = 0; i < 4; i++) { const p = M(g, new T.ConeGeometry(0.025, 0.12, 4), guardM, Math.cos(i * 1.57) * 0.07, Math.sin(i * 1.57) * 0.07, gz); p.rotation.z = i * 1.57 - Math.PI / 2; } }
  else if (gd === 'wave') { const t = M(g, new T.TorusGeometry(0.07, 0.022, 5, 12, Math.PI * 1.6), guardM, 0, 0, gz); }
  const curve = S.curve * 0.08;
  // blade: a slightly curved katana made of a few tilted segments
  const segs = 5, bladeG = new T.Group(); bladeG.position.z = 0.12; g.add(bladeG);
  let bladeMat = steel, w = 0.05, th = 0.012;
  const t = zp.type;
  if (released) { bladeMat = D.toon(ty.col, { emissive: ty.col }); if (bladeMat.emissiveIntensity !== undefined) bladeMat.emissiveIntensity = 0.55; w = t === 'gravity' ? 0.12 : t === 'speed' ? 0.035 : t === 'water' ? 0.06 : 0.07; }
  for (let i = 0; i < segs; i++) { const sl = L / segs; const m = M(bladeG, new T.BoxGeometry(w * (1 - i * 0.06), th, sl), bladeMat, 0, -curve * (i / segs) ** 2, sl * (i + 0.5)); m.rotation.x = curve * (i / segs) * 1.2; }
  const tip = M(bladeG, new T.ConeGeometry(w * 0.55, 0.12, 4), bladeMat, 0, -curve, L + 0.05); tip.rotation.x = Math.PI / 2; tip.scale.y = 1;
  if (!released) { const edge = M(bladeG, new T.BoxGeometry(0.006, th * 1.1, L), D.toon(0xffffff), w / 2, 0, L / 2); }
  if (released) { // per type flourishes
    const core = M(bladeG, new T.BoxGeometry(w * 0.4, th * 2, L * 0.98), glow(ty.col2, 0.9), 0, 0, L / 2);
    const aura = M(bladeG, new T.BoxGeometry(w * 3, 0.004, L * 1.05), glow(ty.col, 0.45), 0, 0, L / 2);
    if (t === 'lightning') for (let i = 0; i < 6; i++) { const z = M(bladeG, new T.BoxGeometry(0.11, 0.01, 0.03), glow(0xffffff), (i % 2 ? 1 : -1) * 0.05, 0, 0.15 + i * L / 6); z.rotation.y = 0.6 * (i % 2 ? 1 : -1); }
    if (t === 'ice') for (let i = 0; i < 4; i++) { const c = M(bladeG, new T.OctahedronGeometry(0.05, 0), glow(0xeafcff, 0.8), 0.05, 0, 0.2 + i * L / 4); c.scale.set(0.6, 0.6, 1.6); }
    if (t === 'fire') for (let i = 0; i < 5; i++) { const c = M(bladeG, new T.ConeGeometry(0.03, 0.14, 4), glow(0xffd27a, 0.85), 0, 0.05, 0.2 + i * L / 5); }
    if (t === 'blood') for (let i = 0; i < 6; i++) M(bladeG, new T.ConeGeometry(0.02, 0.06, 3), D.toon(0x7a0010), -w / 2 - 0.01, 0, 0.15 + i * L / 6).rotation.z = Math.PI / 2;
    if (t === 'gravity') { const o = M(g, new T.SphereGeometry(0.07, 10, 8), glow(0x8a6bff), 0, 0, 0.12); M(g, new T.TorusGeometry(0.12, 0.012, 6, 20), glow(0xb8a0ff, 0.7), 0, 0, 0.12); }
    if (t === 'spatial') for (let i = 0; i < 3; i++) { const r = M(bladeG, new T.TorusGeometry(0.06, 0.006, 4, 4), glow(0x6affd8), 0, 0, 0.3 + i * L / 3); }
    if (t === 'speed') for (let i = 0; i < 3; i++) { const r = M(bladeG, new T.TorusGeometry(0.07 + i * 0.02, 0.006, 4, 16), glow(0xd8ff6a, 0.6), 0, 0, 0.25 + i * L / 3); }
    if (t === 'shadow') M(bladeG, new T.BoxGeometry(w * 1.8, th * 0.5, L), glow(0xb48cff, 0.5), 0, 0, L / 2);
    if (t === 'illusion') for (let i = 0; i < 5; i++) { const p = M(bladeG, new T.CircleGeometry(0.03, 5), glow(0xff9be8, 0.8), (Math.random() - 0.5) * 0.1, 0.02, 0.2 + i * L / 5); p.rotation.x = -Math.PI / 2; }
    if (t === 'water') { const r = M(bladeG, new T.TorusGeometry(0.09, 0.01, 4, 20, Math.PI * 1.4), glow(0xbfe8ff, 0.7), 0, 0, L * 0.6); r.rotation.y = 1.2; }
    g.userData.aura = aura;
  }
  g.userData.len = L + 0.12;
  return g;
}
// --------------- the spirit (distinct silhouette per personality) ---------------
export function spiritModel(zp) {
  const root = new T.Group(); const g = new T.Group(); root.add(g); const P = { g };
  const pers = zp.personality, ty = SHIKAI[zp.type], h = zp.spirit.hue; const sc = zp.spirit.size;
  const c1 = hsl(h, 0.45, 0.35), c2 = hsl(h + 30, 0.55, 0.6), skinC = pers === 'bloodthirsty' ? 0xc8b8b0 : pers === 'silent' || pers === 'mysterious' ? 0x1a1a24 : 0xe8d0b8;
  const robe = D.toon(c1, { unique: true }), trim = D.toon(c2), skin = D.toon(skinC, { unique: true }), dark = D.toon(0x16161e, { unique: true }), metal = D.toon(0x8a8e9a, { unique: true }), gold = D.toon(0xc8a040), eyeM = new T.MeshBasicMaterial({ color: ty.col2 });
  const body = new T.Group(); body.position.y = 1.0; g.add(body); P.body = body;
  // legs
  P.legs = []; for (const sx of [-1, 1]) { const l = new T.Group(); l.position.set(sx * 0.14, 0, 0); body.add(l); M(l, new T.BoxGeometry(0.17, 0.95, 0.19), pers === 'protective' || pers === 'aggressive' ? metal : dark, 0, -0.48, 0); P.legs.push(l); }
  // torso + robe skirt
  const torso = new T.Group(); body.add(torso); P.torso = torso;
  M(torso, new T.BoxGeometry(0.5, 0.62, 0.3), robe, 0, 0.32, 0);
  M(torso, new T.CylinderGeometry(0.26, 0.42, 0.7, 10, 1, true), robe, 0, -0.18, 0);
  M(torso, new T.BoxGeometry(0.52, 0.06, 0.32), trim, 0, 0.05, 0);
  const head = new T.Group(); head.position.y = 0.82; torso.add(head); P.head = head;
  const hm = M(head, new T.SphereGeometry(0.2, 14, 10), skin, 0, 0, 0);
  const eyes = new T.Group(); head.add(eyes); for (const sx of [-1, 1]) M(eyes, new T.BoxGeometry(0.06, 0.025, 0.02), eyeM, sx * 0.075, 0.02, 0.19); P.eyes = eyes;
  // arms
  P.arms = []; for (const sx of [-1, 1]) { const a = new T.Group(); a.position.set(sx * 0.32, 0.58, 0); torso.add(a); M(a, new T.BoxGeometry(0.14, 0.62, 0.15), robe, 0, -0.3, 0); M(a, new T.SphereGeometry(0.07, 8, 6), skin, 0, -0.64, 0); P.arms.push(a); }
  // archetype pieces
  const A = {
    aggressive: () => { torso.scale.set(1.35, 1.1, 1.3); M(torso, new T.BoxGeometry(0.72, 0.2, 0.42), metal, 0, 0.6, 0); for (const sx of [-1, 1]) { const hn = M(head, new T.ConeGeometry(0.06, 0.38, 6), D.toon(0xe8e0d0), sx * 0.15, 0.2, 0); hn.rotation.z = -sx * 0.7; }
      M(head, new T.BoxGeometry(0.42, 0.12, 0.05), metal, 0, -0.02, 0.18); for (let i = 0; i < 5; i++) M(head, new T.ConeGeometry(0.05, 0.25, 4), D.toon(c2), (i - 2) * 0.07, 0.18, -0.1).rotation.x = -0.6; },
    calm: () => { M(head, new T.SphereGeometry(0.22, 12, 10), D.toon(hsl(h, 0.2, 0.85)), 0, 0.03, -0.05).scale.set(1, 1, 1.1); const hair = M(head, new T.BoxGeometry(0.34, 0.9, 0.1), D.toon(hsl(h, 0.2, 0.85)), 0, -0.4, -0.16);
      for (const a of P.arms) { const sl = M(a, new T.CylinderGeometry(0.1, 0.24, 0.5, 8, 1, true), robe, 0, -0.5, 0); } M(torso, new T.CylinderGeometry(0.42, 0.6, 0.6, 12, 1, true), trim, 0, -0.75, 0); },
    arrogant: () => { const col = M(torso, new T.CylinderGeometry(0.3, 0.22, 0.32, 10, 1, true), gold, 0, 0.72, -0.04); const cr = new T.Group(); cr.position.y = 0.22; head.add(cr);
      for (let i = 0; i < 7; i++) { const p = M(cr, new T.ConeGeometry(0.03, 0.16, 4), gold, Math.cos(i * 0.9) * 0.15, 0, Math.sin(i * 0.9) * 0.15); } const cape = M(torso, new T.BoxGeometry(0.7, 1.6, 0.04), D.toon(0x4a0a1a), 0, -0.25, -0.2); cape.rotation.x = 0.12; P.cape = cape; },
    wise: () => { const beard = M(head, new T.ConeGeometry(0.13, 0.5, 8), D.toon(0xe8e8e8), 0, -0.3, 0.12); beard.rotation.x = Math.PI + 0.25; const hat = M(head, new T.ConeGeometry(0.42, 0.22, 16), D.toon(0x8a7a50), 0, 0.2, 0);
      const staff = M(P.arms[0], new T.CylinderGeometry(0.025, 0.03, 2.0, 6), D.toon(0x6a4a2a), 0, -0.4, 0.1); M(P.arms[0], new T.SphereGeometry(0.08, 8, 6), new T.MeshBasicMaterial({ color: ty.col }), 0, 0.62, 0.1); torso.rotation.x = 0.15; },
    playful: () => { g.scale.setScalar(0.78); for (const sx of [-1, 1]) { const e = M(head, new T.ConeGeometry(0.07, 0.24, 4), D.toon(c2), sx * 0.12, 0.22, 0); e.rotation.z = -sx * 0.3; }
      const tail = new T.Group(); tail.position.set(0, -0.2, -0.2); torso.add(tail); M(tail, new T.ConeGeometry(0.1, 0.7, 6), D.toon(c2), 0, -0.3, -0.2).rotation.x = -2.2; P.tail = tail;
      for (const sx of [-1, 1]) { const rb = M(torso, new T.BoxGeometry(0.04, 0.5, 0.02), D.toon(0xff6aa0), sx * 0.2, -0.3, -0.18); rb.rotation.z = sx * 0.3; P['rb' + sx] = rb; } },
    bloodthirsty: () => { torso.scale.set(0.85, 1.05, 0.8); torso.rotation.x = 0.35; const grin = M(head, new T.BoxGeometry(0.22, 0.04, 0.02), new T.MeshBasicMaterial({ color: 0xff2040 }), 0, -0.08, 0.19);
      for (const a of P.arms) for (let i = 0; i < 3; i++) M(a, new T.ConeGeometry(0.02, 0.22, 4), D.toon(0xe8e0d0), (i - 1) * 0.04, -0.8, 0.04).rotation.x = Math.PI; for (let i = 0; i < 4; i++) M(head, new T.BoxGeometry(0.06, 0.4, 0.04), D.toon(0x3a0a10), (i - 1.5) * 0.09, -0.05, -0.18); },
    mysterious: () => { const hood = M(head, new T.ConeGeometry(0.3, 0.6, 12, 1, true), dark, 0, 0.12, -0.02); M(torso, new T.ConeGeometry(0.62, 1.5, 14, 1, true), dark, 0, -0.45, 0); for (const l of P.legs) l.visible = false; P.float = true; eyes.scale.set(1.5, 1.5, 1); },
    protective: () => { torso.scale.set(1.2, 1.05, 1.2); M(head, new T.SphereGeometry(0.23, 12, 8, 0, Math.PI * 2, 0, Math.PI / 1.8), metal, 0, 0.03, 0); M(head, new T.BoxGeometry(0.03, 0.3, 0.1), D.toon(c2), 0, 0.22, 0);
      const sh = M(P.arms[0], new T.BoxGeometry(0.08, 0.95, 0.65), metal, -0.12, -0.45, 0.15); M(P.arms[0], new T.BoxGeometry(0.09, 0.3, 0.3), D.toon(c2), -0.17, -0.45, 0.15); for (const sx of [-1, 1]) M(torso, new T.SphereGeometry(0.16, 8, 6), metal, sx * 0.34, 0.62, 0); },
    manipulative: () => { const mask = M(head, new T.CircleGeometry(0.2, 16), D.toon(0xf2f0ea), 0, 0, 0.205); M(head, new T.BoxGeometry(0.16, 0.02, 0.01), new T.MeshBasicMaterial({ color: 0x5a1a8a }), 0, -0.06, 0.21).rotation.z = 0.25;
      const fan = M(P.arms[0], new T.CircleGeometry(0.32, 10, 0, Math.PI), D.toon(0x7a3cff, { side: T.DoubleSide }), 0, -0.7, 0.1); fan.rotation.y = Math.PI / 2; M(torso, new T.BoxGeometry(0.56, 1.3, 0.34), D.toon(0x2a1040), 0, -0.25, 0); for (const sx of [-1, 1]) M(head, new T.ConeGeometry(0.05, 0.3, 4), D.toon(0x5a1a8a), sx * 0.18, 0.2, 0).rotation.z = -sx * 1.0; },
    silent: () => { const hat = M(head, new T.ConeGeometry(0.5, 0.2, 18), D.toon(0xc8a868), 0, 0.12, 0); hm.material = dark; eyes.visible = false; M(torso, new T.BoxGeometry(0.58, 0.5, 0.36), D.toon(0x2a2a30), 0, 0.35, 0);
      const scarf = M(torso, new T.BoxGeometry(0.1, 0.8, 0.02), D.toon(0x8a1a1a), 0.2, 0.3, -0.18); scarf.rotation.x = 0.4; P.scarf = scarf; },
  };
  (A[pers] || A.calm)();
  // its own blade (sealed look of your sword, scaled up)
  const blade = buildSword(zp, false); blade.scale.setScalar(1.35); const hand = new T.Group(); hand.position.set(0, -0.66, 0.04); P.arms[1].add(hand); hand.add(blade); blade.rotation.x = 0.5; P.blade = blade; P.hand = hand;
  // a faint glow under it
  const halo = M(root, new T.CircleGeometry(1.1, 24), glow(ty.col, 0.3), 0, 0.03, 0); halo.rotation.x = -Math.PI / 2; P.halo = halo;
  g.scale.multiplyScalar(sc * 1.25);
  const mats = []; g.traverse(o => { if (o.isMesh && o.material && o.material.emissive) mats.push(o.material); });
  let ph = Math.random() * 3;
  function animate(dt, f) {
    ph += dt; const st = f.st || 'idle', t = f.t || 0, mv = Math.min(1, (f.moveSpd || 0) / 5);
    body.position.y = 1.0 + (P.float ? 0.35 + Math.sin(ph * 1.6) * 0.12 : Math.sin(ph * 2) * 0.02);
    P.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph * 9 + i * Math.PI) * 0.6 * mv; });
    let rA = Math.sin(ph * 2) * 0.05, rZ = -0.1, lA = 0.05, lZ = 0.1, tw = 0, lean = pers === 'bloodthirsty' ? 0.35 : pers === 'wise' ? 0.15 : 0;
    if (st === 'wind') { rA = -2.6 * Math.min(1, t / 0.35); tw = -0.4; lean = -0.1; }
    else if (st === 'strike' || st === 'dash') { rA = -0.3; rZ = -1.2; tw = 0.6; lean = 0.3; }
    else if (st === 'cast') { lA = -1.6; rA = -1.6; lZ = 0.3; rZ = -0.3; }
    else if (st === 'guard') { rA = -1.3; rZ = 0.7; }
    else if (st === 'stagger' || st === 'hurt') { lean = -0.35; tw = Math.sin(t * 25) * 0.1; }
    else if (st === 'kneel') { lean = 0.6; body.position.y = 0.55; rA = 0.3; }
    else if (st === 'talk') { lA = -0.4 + Math.sin(ph * 3) * 0.2; }
    const L = (o, v, k = 12) => o + (v - o) * Math.min(1, dt * k);
    P.arms[1].rotation.x = L(P.arms[1].rotation.x, rA); P.arms[1].rotation.z = L(P.arms[1].rotation.z, rZ); P.arms[0].rotation.x = L(P.arms[0].rotation.x, lA); P.arms[0].rotation.z = L(P.arms[0].rotation.z, lZ);
    torso.rotation.y = L(torso.rotation.y, tw); body.rotation.x = L(body.rotation.x, lean, 8);
    if (P.tail) P.tail.rotation.z = Math.sin(ph * 4) * 0.5; if (P.cape) P.cape.rotation.x = 0.12 + mv * 0.4 + Math.sin(ph * 2) * 0.03; if (P.scarf) P.scarf.rotation.z = Math.sin(ph * 3) * 0.3;
    P.halo.material.opacity = 0.22 + Math.sin(ph * 2.5) * 0.08; P.eyes.scale.y = (Math.sin(ph * 0.7) > 0.985 ? 0.2 : 1) * (pers === 'mysterious' ? 1.5 : 1);
  }
  function flash(on) { for (const m of mats) m.emissive.setHex(on ? 0x664444 : 0); }
  return { root, parts: P, animate, flash };
}

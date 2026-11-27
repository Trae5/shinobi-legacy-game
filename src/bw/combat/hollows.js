// v1.121.0 Hollows + training dummies for the Bleach world (code-built models, small AI): Shard Hollow (fast biter), Lantern Hollow
// (keeps distance, spits reishi), Ogre Hollow (slow, telegraphed ground slam). Attacks wind up visibly so block / perfect block / dodge all matter.
import { Foe } from './core.js';
import * as F from './fx.js';
let T, D;
export function holInit(t, d) { T = t; D = d; }
export const HOLLOWS = {
  shard: { name: 'Shard Hollow', hp: 70, dmg: 9, speed: 6.2, res: 12, radius: 0.7, scale: 1, xp: 18, range: 2.2, wind: 0.55 },
  lantern: { name: 'Lantern Hollow', hp: 55, dmg: 10, speed: 4.6, res: 14, radius: 0.7, scale: 1.1, xp: 22, range: 16, wind: 0.7, ranged: 1 },
  ogre: { name: 'Ogre Hollow', hp: 210, dmg: 20, speed: 3.4, res: 30, radius: 1.3, scale: 1.9, xp: 55, range: 3.6, wind: 1.0, slam: 1 },
};
const M = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
function maskTex(seed, col) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#f2f0ea'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#111'; x.beginPath(); x.ellipse(40, 56, 14, 9, -0.35, 0, 7); x.ellipse(88, 56, 14, 9, 0.35, 0, 7); x.fill();
  x.strokeStyle = col; x.lineWidth = 6; x.beginPath(); x.moveTo(40, 20 + seed % 9); x.lineTo(46, 100); x.moveTo(88, 20); x.lineTo(80, 100); x.stroke();
  x.fillStyle = '#111'; for (let i = 0; i < 7; i++) x.fillRect(30 + i * 10, 96, 6, 14); return new T.CanvasTexture(c);
}
// one model per type; animate(dt, foe) drives legs / jaw / glow from foe.st
export function hollowModel(kind, lv = 1) {
  const root = new T.Group(); const g = new T.Group(); root.add(g);
  const dark = D.toon(0x16141c, { unique: true }), dark2 = D.toon(0x2a2434), bone = D.toon(0xf2efe6, { unique: true });
  const mask = new T.MeshBasicMaterial({ map: maskTex(lv * 7, kind === 'ogre' ? '#d8203a' : kind === 'lantern' ? '#7a3cff' : '#e0542a') });
  const P = { g };
  if (kind === 'shard') { // hunched four-legged beast with spines
    P.body = M(g, new T.SphereGeometry(0.75, 14, 10), dark, 0, 1.0, 0); P.body.scale.set(0.9, 0.75, 1.35);
    const hole = M(g, new T.TorusGeometry(0.26, 0.08, 8, 18), dark2, 0, 1.05, 0.62); hole.rotation.y = 0;
    P.head = new T.Group(); P.head.position.set(0, 1.25, 1.0); g.add(P.head); const hm = M(P.head, new T.SphereGeometry(0.42, 14, 10), bone); hm.scale.set(1, 0.85, 1.1);
    const face = M(P.head, new T.PlaneGeometry(0.62, 0.62), mask, 0, 0, 0.44); P.jaw = M(P.head, new T.BoxGeometry(0.5, 0.12, 0.42), bone, 0, -0.32, 0.1);
    for (let i = 0; i < 5; i++) { const s = M(g, new T.ConeGeometry(0.1, 0.55 - i * 0.05, 5), bone, 0, 1.5 - i * 0.02, 0.5 - i * 0.28); s.rotation.x = -0.5; }
    P.legs = []; for (const [x, z] of [[-0.45, 0.6], [0.45, 0.6], [-0.45, -0.6], [0.45, -0.6]]) { const l = new T.Group(); l.position.set(x, 0.95, z); g.add(l); M(l, new T.BoxGeometry(0.2, 0.95, 0.22), dark, 0, -0.45, 0); M(l, new T.ConeGeometry(0.1, 0.3, 4), bone, 0, -0.95, 0.12).rotation.x = 1.4; P.legs.push(l); }
    for (const sx of [-1, 1]) { const h = M(P.head, new T.ConeGeometry(0.07, 0.4, 5), bone, sx * 0.28, 0.28, -0.05); h.rotation.z = -sx * 0.6; }
  } else if (kind === 'lantern') { // floating jellyfish-like Hollow with a glowing core and a tail
    P.body = M(g, new T.SphereGeometry(0.7, 16, 12), dark, 0, 2.2, 0); P.body.scale.set(1, 1.15, 1);
    P.core = M(g, new T.SphereGeometry(0.28, 12, 10), new T.MeshBasicMaterial({ color: 0xb48cff }), 0, 2.15, 0.45);
    P.head = new T.Group(); P.head.position.set(0, 2.85, 0.35); g.add(P.head); M(P.head, new T.SphereGeometry(0.38, 12, 10), bone).scale.set(1.05, 0.8, 0.9); M(P.head, new T.PlaneGeometry(0.58, 0.58), mask, 0, 0, 0.36);
    P.tails = []; for (let i = 0; i < 4; i++) { const t = new T.Group(); t.position.set(Math.cos(i * 1.57) * 0.4, 1.7, Math.sin(i * 1.57) * 0.4); g.add(t); M(t, new T.ConeGeometry(0.12, 1.4, 6), dark2, 0, -0.7, 0).rotation.x = Math.PI; P.tails.push(t); }
    for (const sx of [-1, 1]) { const w = M(g, new T.ConeGeometry(0.14, 1.1, 4), bone, sx * 0.8, 2.4, 0); w.rotation.z = sx * 1.2; }
  } else { // ogre: big biped with a massive arm
    P.body = M(g, new T.BoxGeometry(1.1, 1.2, 0.8), dark, 0, 1.75, 0);
    M(g, new T.TorusGeometry(0.22, 0.07, 8, 16), dark2, 0, 1.8, 0.42);
    P.head = new T.Group(); P.head.position.set(0, 2.6, 0.2); g.add(P.head); M(P.head, new T.BoxGeometry(0.62, 0.6, 0.58), bone); M(P.head, new T.PlaneGeometry(0.6, 0.6), mask, 0, 0, 0.3);
    for (const sx of [-1, 1]) { const h = M(P.head, new T.ConeGeometry(0.08, 0.5, 5), bone, sx * 0.3, 0.4, 0); h.rotation.z = -sx * 0.4; }
    P.arms = []; for (const sx of [-1, 1]) { const a = new T.Group(); a.position.set(sx * 0.75, 2.2, 0); g.add(a); M(a, new T.BoxGeometry(0.42, 1.2, 0.42), dark, 0, -0.55, 0); M(a, new T.BoxGeometry(0.55, 0.5, 0.55), bone, 0, -1.25, 0.05); P.arms.push(a); }
    P.legs = []; for (const sx of [-1, 1]) { const l = new T.Group(); l.position.set(sx * 0.35, 1.15, 0); g.add(l); M(l, new T.BoxGeometry(0.42, 1.15, 0.45), dark, 0, -0.57, 0); P.legs.push(l); }
  }
  g.scale.setScalar(kind === 'ogre' ? 1 : 1);
  const mats = []; g.traverse(o => { if (o.isMesh && o.material && o.material.emissive) mats.push(o.material); });
  let ph = Math.random() * 6;
  function animate(dt, f) {
    const mv = Math.min(1, f.moveSpd / 5); ph += dt * (4 + mv * 6); const st = f.st;
    if (kind === 'lantern') { g.position.y = Math.sin(ph * 0.5) * 0.18; P.tails.forEach((t, i) => { t.rotation.x = Math.sin(ph + i) * 0.35; t.rotation.z = Math.cos(ph * 0.8 + i) * 0.3; }); P.core.scale.setScalar(st === 'wind' ? 1 + f.t * 1.6 : 1 + Math.sin(ph * 2) * 0.08); }
    if (P.legs && kind === 'shard') P.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.7 * mv; });
    if (P.legs && kind === 'ogre') P.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph * 0.7 + i * Math.PI) * 0.5 * mv; });
    if (P.jaw) P.jaw.rotation.x = st === 'wind' ? 0.5 : st === 'strike' ? -0.1 : Math.sin(ph * 0.4) * 0.08 + 0.1;
    if (P.arms) { const a = st === 'wind' ? -2.6 * Math.min(1, f.t / 0.5) : st === 'strike' ? 0.4 : Math.sin(ph * 0.7) * 0.3 * mv; P.arms[0].rotation.x = a; P.arms[1].rotation.x = st === 'wind' || st === 'strike' ? a : -Math.sin(ph * 0.7) * 0.3 * mv; }
    if (kind === 'shard' && P.body) { g.rotation.x = st === 'wind' ? -0.25 : st === 'strike' ? 0.25 : 0; }
    g.rotation.z = st === 'stagger' ? Math.sin(f.t * 20) * 0.12 : 0;
    if (f.dead) { g.scale.multiplyScalar(Math.max(0.9, 1 - dt * 2.5)); g.position.y += dt * 1.5; }
  }
  function flash(on) { for (const m of mats) m.emissive.setHex(on ? 0x884444 : 0x000000); }
  root.scale.setScalar(kind === 'ogre' ? 1.15 : 1);
  return { root, parts: P, animate, flash };
}
export function dummyModel(spar) {
  const root = new T.Group(); const wood = D.toon(0x8a5a32), straw = D.toon(0xd8b860, { unique: true }), cloth = D.toon(spar ? 0x2a3a8a : 0xe8e0d0);
  M(root, new T.CylinderGeometry(0.09, 0.11, 1.1, 8), wood, 0, 0.55, 0); const b = new T.Group(); b.position.y = 1.1; root.add(b);
  M(b, new T.CylinderGeometry(0.32, 0.28, 0.75, 10), straw, 0, 0.35, 0); M(b, new T.CylinderGeometry(0.33, 0.33, 0.25, 10), cloth, 0, 0.42, 0); M(b, new T.SphereGeometry(0.22, 10, 8), straw, 0, 0.92, 0);
  const arm = new T.Group(); arm.position.set(0, 0.55, 0); b.add(arm); M(arm, new T.BoxGeometry(1.3, 0.09, 0.09), wood); if (spar) { const s = M(arm, new T.BoxGeometry(0.05, 0.06, 0.95), D.toon(0xd8d8e0), 0.62, 0, 0.45); }
  const mats = [straw.emissive ? straw : null].filter(Boolean);
  return { root, parts: { b, arm }, animate(dt, f) { const w = f.wobT > 0 ? Math.sin(f.wobT * 30) * f.wobT * 0.6 : 0; b.rotation.z = w; f.wobT = Math.max(0, (f.wobT || 0) - dt);
      arm.rotation.y = f.st === 'wind' ? -1.2 * Math.min(1, f.t / 0.6) : f.st === 'strike' ? 1.4 : arm.rotation.y * 0.9; }, flash(on) { for (const m of mats) m.emissive.setHex(on ? 0x553311 : 0); } };
}
// AI for a Hollow: wander near home, aggro on the player, wind up (telegraph), strike; fall back home when dragged too far
export function makeHollow(cb, kind, home, lv = 1, hooks = {}) {
  const d = HOLLOWS[kind]; const k = 1 + (lv - 1) * 0.35;
  const f = new Foe(cb, { kind, def: d, level: lv, home, hp: Math.round(d.hp * k), dmg: Math.round(d.dmg * (1 + (lv - 1) * 0.2)), speed: d.speed, res: Math.round(d.res * k), radius: d.radius, scale: d.scale, name: d.name, model: hollowModel(kind, lv) });
  f.moveSpd = 0; f.xp = Math.round(d.xp * k); f.isHollow = true; if (kind === 'ogre') { f.superArmor = true; f.knockMul = 0.35; f.launchable = false; f.stunMul = 0.6; }
  f.update = (dt) => hollowTick(f, dt, cb, hooks);
  f.onDeath = () => { f.st = 'dead'; f.t = 0; F.burst(new T.Vector3(f.pos.x, f.pos.y + 1.5, f.pos.z), 0xffffff, 22, 6, 0.9, 0.3, -1); F.ring(f.pos, 0xbfe8ff, 0.5, 4, 0.6); F.floater(new T.Vector3(f.pos.x, f.pos.y + 2.4, f.pos.z), 'Purified', 'pur'); D.sfx.poof(); };
  return f;
}
function hollowTick(f, dt, cb, hooks) {
  f.timers(dt); f.t += dt; const pl = cb.pl; f.moveSpd = 0;
  if (f.dead) { f.physics(dt); f.sync(dt); if (f.t > 1.1) { cb.remove(f); if (hooks.gone) hooks.gone(f); } return; }
  let mx = 0, mz = 0; const dx = pl.pos.x - f.pos.x, dz = pl.pos.z - f.pos.z, dist = Math.hypot(dx, dz); const d = f.def;
  const canSee = !pl.dead && !pl.away && dist < 22 && Math.abs(pl.pos.y - f.pos.y) < 12; const fromHome = Math.hypot(f.pos.x - f.home.x, f.pos.z - f.home.z);
  if (f.freezeT > 0 || f.bindT > 0) { f.physics(dt); f.sync(dt); return; }
  if (f.stunT > 0 || f.airT > 0) { if (f.st !== 'stagger') f.st = 'hurt'; f.physics(dt); f.sync(dt); return; }
  if (f.st === 'hurt' || f.st === 'stagger') { if (f.t > 0.35) { f.st = 'idle'; f.t = 0; } }
  else if (f.st === 'wind') { f.face(pl.pos.x, pl.pos.z, dt * (d.slam ? 2 : 6)); if (f.t >= d.wind) strike(f, cb, dist); }
  else if (f.st === 'strike') { if (f.t > (d.slam ? 0.7 : 0.4)) { f.st = 'idle'; f.t = 0; f.cd = (d.ranged ? 2.6 : d.slam ? 2.4 : 1.4) + Math.random() * 0.8; } }
  else if (f.st === 'home') { const hx = f.home.x - f.pos.x, hz = f.home.z - f.pos.z, hd = Math.hypot(hx, hz); if (hd < 2) f.st = 'idle'; else { mx = hx / hd * f.speed; mz = hz / hd * f.speed; f.face(f.home.x, f.home.z, dt * 6); } f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.2 * dt); }
  else if (canSee && fromHome < 46) {
    f.cd -= dt; f.face(pl.pos.x, pl.pos.z, dt * 7); const want = d.ranged ? 9 : d.range * 0.8;
    if (f.confuseT > 0) { mx = Math.cos(f.t * 3) * f.speed; mz = Math.sin(f.t * 3) * f.speed; }
    else if (dist > want + 0.5) { mx = dx / dist * f.speed; mz = dz / dist * f.speed; } else if (d.ranged && dist < want - 2) { mx = -dx / dist * f.speed * 0.7; mz = -dz / dist * f.speed * 0.7; }
    if (f.cd <= 0 && dist < d.range && f.confuseT <= 0) { f.st = 'wind'; f.t = 0; if (d.slam) f.markFx = F.mark(f.pos, 3.6, d.wind, 0xff3040); else if (!d.ranged) F.vring(new T.Vector3(f.pos.x, f.pos.y + 1, f.pos.z), 0xff4060, 1, d.wind); }
  } else if (fromHome > 6) { f.st = 'home'; }
  else { // wander
    f.wt = (f.wt || 0) - dt; if (f.wt <= 0) { f.wt = 2 + Math.random() * 3; f.wa = Math.random() * 6.28; f.ww = Math.random() < 0.5; }
    if (f.ww) { mx = Math.sin(f.wa) * f.speed * 0.3; mz = Math.cos(f.wa) * f.speed * 0.3; f.face(f.pos.x + mx, f.pos.z + mz, dt * 3); }
  }
  f.moveSpd = Math.hypot(mx, mz); f.physics(dt, mx, mz); f.sync(dt);
}
function strike(f, cb, dist) {
  f.st = 'strike'; f.t = 0; const d = f.def; const pl = cb.pl;
  if (d.ranged) { const from = new T.Vector3(f.pos.x, f.pos.y + 2.2, f.pos.z); const to = new T.Vector3(pl.pos.x, pl.pos.y + 1, pl.pos.z); const v = to.sub(from).normalize().multiplyScalar(15);
    cb.shoot({ pos: from, vel: v, team: 'foe', dmg: f.dmg, r: 0.5, life: 2.2, mesh: F.orb(0xb48cff, 0.32), from: f, knock: 3, col: 0xb48cff }); D.synth.tone('sine', 300, 120, 0.3, 0.12); return; }
  if (d.slam) { F.ring(f.pos, 0xff8060, 0.5, 4.2, 0.45); F.burst(new T.Vector3(f.pos.x, f.pos.y + 0.3, f.pos.z), 0xd8c8a8, 18, 7, 0.6, 0.3); D.sfx.boom(); cb.aoe(f.pos, 3.6, (p) => cb.hit(p, { dmg: f.dmg, from: f, knock: 9, kind: 'melee', col: 0xff8060 }), 'player'); return; }
  D.sfx.swing(); F.slash(new T.Vector3(f.pos.x, f.pos.y + 1.1, f.pos.z), f.yaw, 0xff6080, 1.6, 0.3, 0.16);
  if (dist < d.range + 0.4 && Math.abs(pl.pos.y - f.pos.y) < 2) { const dx = pl.pos.x - f.pos.x, dz = pl.pos.z - f.pos.z; if ((dx * Math.sin(f.yaw) + dz * Math.cos(f.yaw)) / (dist || 1) > 0.3) cb.hit(pl, { dmg: f.dmg, from: f, knock: 5, kind: 'melee', col: 0xff6080 }); }
}
// training dummy: never dies (refills), the sparring dummy swings a wooden blade every few seconds so you can practise blocking
export function makeDummy(cb, home, spar = false, hooks = {}) {
  const f = new Foe(cb, { kind: spar ? 'spar' : 'dummy', home, hp: 400, dmg: 3, radius: 0.5, res: 1, model: dummyModel(spar), name: spar ? 'Sparring Dummy' : 'Training Dummy' });
  f.isDummy = true; f.noDie = true; f.knockMul = 0; f.launchable = !spar; f.yaw = 0; f.cd = 3; f.wobT = 0;
  f.onZero = () => { f.hp = f.maxHp; }; f.onHurt = (h) => { f.flashT = 0.1; f.wobT = 0.5; if (hooks.hit) hooks.hit(f, h); };
  f.update = (dt) => { f.timers(dt); f.t += dt; const pl = cb.pl; const dist = Math.hypot(pl.pos.x - f.pos.x, pl.pos.z - f.pos.z);
    if (spar && !pl.dead) { if (f.st === 'idle' && dist < 6) { f.face(pl.pos.x, pl.pos.z, dt * 4); f.cd -= dt; if (f.cd <= 0) { f.st = 'wind'; f.t = 0; F.vring(new T.Vector3(f.pos.x, f.pos.y + 1.6, f.pos.z), 0xffd040, 0.9, 0.7); } }
      else if (f.st === 'wind') { f.face(pl.pos.x, pl.pos.z, dt * 4); if (f.t >= 0.7) { f.st = 'strike'; f.t = 0; D.sfx.swing(); if (dist < 2.6) cb.hit(pl, { dmg: f.dmg, from: f, knock: 2, kind: 'melee' }); } }
      else if (f.st === 'strike' && f.t > 0.4) { f.st = 'idle'; f.t = 0; f.cd = 2.2 + Math.random(); } }
    f.hp = Math.min(f.maxHp, f.hp + dt * 40); if (f.vy || !f.grounded || f.airT) f.physics(dt); else { f.knock.set(0, 0, 0); } f.sync(dt); };
  return f;
}

// v1.121.0 Bleach combat VFX (code-built, pooled, cheap): sparks, rings, beams, pillars, afterimages, slash arcs, ground marks, floaters, screen flash.
let T, D, scene, camera;
const live = [];
let dotTex = null;
export function fxInit(t, d, sc, cam) { T = t; D = d; scene = sc; camera = cam; dotTex = d.softDot ? d.softDot() : null; }
export function fxScene(sc, cam) { scene = sc; camera = cam; }
const add = (o, life, upd, kill) => { scene.add(o); live.push({ o, life, t: 0, upd, kill, sc: scene }); return o; };
export function fxUpdate(dt) {
  for (let i = live.length - 1; i >= 0; i--) { const e = live[i]; e.t += dt; const k = e.t / e.life;
    if (k >= 1) { e.sc.remove(e.o); if (e.kill) e.kill(); dispose(e.o); live.splice(i, 1); continue; } if (e.upd) e.upd(e.o, k, dt, e.t); }
}
export function fxClear() { for (const e of live) { e.sc.remove(e.o); dispose(e.o); } live.length = 0; }
function dispose(o) { o.traverse && o.traverse(c => { if (c.geometry && !c.geometry.userData.keep) c.geometry.dispose(); if (c.material && !c.material.userData.keep) c.material.dispose(); }); }
const addMat = (col, op = 1) => new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
const normMat = (col, op = 1) => new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide });
// particle burst: n glowing quads flying out
export function burst(pos, col, n = 10, spd = 6, life = 0.5, size = 0.22, grav = 6) {
  const g = new T.Group(); g.position.copy(pos); const parts = [];
  const geo = new T.PlaneGeometry(size, size); const mat = new T.SpriteMaterial({ map: dotTex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  for (let i = 0; i < n; i++) { const s = new T.Sprite(mat); s.scale.setScalar(size * (0.6 + Math.random())); const a = Math.random() * 6.283, b = Math.random() * 2 - 0.4;
    parts.push({ s, v: new T.Vector3(Math.cos(a) * spd * Math.random(), (b + 0.6) * spd * 0.7, Math.sin(a) * spd * Math.random()) }); g.add(s); }
  geo.dispose();
  return add(g, life, (o, k, dt) => { for (const p of parts) { p.v.y -= grav * dt; p.s.position.addScaledVector(p.v, dt); } mat.opacity = 1 - k; });
}
// clash sparks: a hot white-yellow cone of streaks
export function sparks(pos, dir, col = 0xfff2a0, n = 14) {
  const g = new T.Group(); g.position.copy(pos); const parts = []; const mat = addMat(col, 1);
  for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.BoxGeometry(0.03, 0.03, 0.35 + Math.random() * 0.4), mat); const v = new T.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2);
    if (dir) v.addScaledVector(dir, 1.4); v.normalize().multiplyScalar(8 + Math.random() * 8); m.lookAt(v); parts.push({ m, v }); g.add(m); }
  const fl = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); fl.scale.setScalar(1.6); g.add(fl);
  return add(g, 0.32, (o, k, dt) => { for (const p of parts) { p.v.y -= 14 * dt; p.m.position.addScaledVector(p.v, dt); } mat.opacity = 1 - k; fl.material.opacity = 1 - k * 1.6; fl.scale.setScalar(1.6 + k * 1.4); });
}
// expanding ground ring (shockwave / nova)
export function ring(pos, col, r0 = 0.5, r1 = 6, life = 0.5, y = 0.08, op = 0.9) {
  const m = new T.Mesh(new T.RingGeometry(0.82, 1, 48), addMat(col, op)); m.rotation.x = -Math.PI / 2; m.position.set(pos.x, pos.y + y, pos.z);
  return add(m, life, (o, k) => { const r = r0 + (r1 - r0) * (1 - (1 - k) * (1 - k)); o.scale.setScalar(r); o.material.opacity = op * (1 - k); });
}
// vertical ring around a body (aura pulse)
export function vring(pos, col, r = 1.2, life = 0.5) {
  const m = new T.Mesh(new T.TorusGeometry(1, 0.05, 6, 32), addMat(col, 0.9)); m.position.copy(pos); m.rotation.x = Math.PI / 2;
  return add(m, life, (o, k) => { o.scale.setScalar(r * (0.5 + k)); o.position.y += 0.06; o.material.opacity = 0.9 * (1 - k); });
}
// a glowing slash arc in front of a fighter (yaw, height, tilt)
export function slash(pos, yaw, col, r = 1.8, tilt = 0, life = 0.18, wide = 2.2) {
  const g = new T.Group(); g.position.copy(pos); g.rotation.y = yaw; const inner = new T.Group(); inner.rotation.z = tilt; g.add(inner);
  const m = new T.Mesh(new T.RingGeometry(r * 0.72, r, 24, 1, -wide / 2 + Math.PI / 2, wide), addMat(col, 0.95)); m.rotation.x = -Math.PI / 2; inner.add(m);
  const m2 = new T.Mesh(new T.RingGeometry(r * 0.9, r * 1.02, 24, 1, -wide / 2 + Math.PI / 2, wide), addMat(0xffffff, 0.9)); m2.rotation.x = -Math.PI / 2; m2.position.y = 0.01; inner.add(m2);
  return add(g, life, (o, k) => { inner.rotation.y = (k - 0.5) * 0.8; m.material.opacity = 0.95 * (1 - k); m2.material.opacity = 0.9 * (1 - k); o.scale.setScalar(1 + k * 0.25); });
}
// a straight beam from a to b
export function beam(a, b, col, w = 0.6, life = 0.45, core = 0xffffff) {
  const g = new T.Group(); const d = new T.Vector3().subVectors(b, a); const len = d.length(); g.position.copy(a).addScaledVector(d, 0.5); g.lookAt(b);
  const m = new T.Mesh(new T.CylinderGeometry(w, w, len, 12, 1, true), addMat(col, 0.85)); m.rotation.x = Math.PI / 2; g.add(m);
  const c = new T.Mesh(new T.CylinderGeometry(w * 0.35, w * 0.35, len, 8, 1, true), addMat(core, 1)); c.rotation.x = Math.PI / 2; g.add(c);
  return add(g, life, (o, k) => { const s = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85; m.scale.set(s, 1, s); c.scale.set(s, 1, s); m.material.opacity = 0.85 * s; });
}
// pillar of light (release / rank-up)
export function pillar(pos, col, r = 1.4, h = 30, life = 1.6) {
  const g = new T.Group(); g.position.copy(pos);
  const m = new T.Mesh(new T.CylinderGeometry(r, r * 1.3, h, 24, 1, true), addMat(col, 0.55)); m.position.y = h / 2; g.add(m);
  const c = new T.Mesh(new T.CylinderGeometry(r * 0.4, r * 0.5, h, 12, 1, true), addMat(0xffffff, 0.8)); c.position.y = h / 2; g.add(c);
  return add(g, life, (o, k) => { const s = k < 0.1 ? k / 0.1 : 1 - Math.max(0, k - 0.6) / 0.4; g.scale.set(s, 1, s); m.material.opacity = 0.55 * s; c.material.opacity = 0.8 * s; m.rotation.y += 0.1; });
}
// zig-zag lightning bolt between two points
export function bolt(a, b, col = 0xbfe8ff, life = 0.22, segs = 8) {
  const g = new T.Group(); const mat = addMat(col, 1); let p = a.clone();
  for (let i = 1; i <= segs; i++) { const q = a.clone().lerp(b, i / segs); if (i < segs) q.add(new T.Vector3((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9));
    const d = q.clone().sub(p); const m = new T.Mesh(new T.BoxGeometry(0.06, 0.06, d.length()), mat); m.position.copy(p).addScaledVector(d, 0.5); m.lookAt(q); g.add(m); p = q; }
  return add(g, life, (o, k) => { mat.opacity = 1 - k; });
}
// telegraph on the ground (red disc or line that fills before an attack)
export function mark(pos, r, life, col = 0xff3040, line = null) {
  const g = new T.Group(); g.position.set(pos.x, pos.y + 0.06, pos.z);
  let edge, fill;
  if (line) { g.rotation.y = line.yaw; edge = new T.Mesh(new T.PlaneGeometry(line.w, line.len), normMat(col, 0.28)); edge.rotation.x = -Math.PI / 2; edge.position.z = line.len / 2; g.add(edge);
    fill = new T.Mesh(new T.PlaneGeometry(line.w, line.len), normMat(col, 0.45)); fill.rotation.x = -Math.PI / 2; fill.position.y = 0.01; g.add(fill);
    return add(g, life, (o, k) => { fill.scale.set(1, Math.max(0.01, k), 1); fill.position.z = line.len * k / 2; }); }
  edge = new T.Mesh(new T.RingGeometry(r * 0.93, r, 48), normMat(col, 0.7)); edge.rotation.x = -Math.PI / 2; g.add(edge);
  fill = new T.Mesh(new T.CircleGeometry(r, 40), normMat(col, 0.3)); fill.rotation.x = -Math.PI / 2; g.add(fill);
  return add(g, life, (o, k) => { fill.scale.setScalar(Math.max(0.01, k)); });
}
// afterimage of a character (flash step / clones): a translucent copy of the model's meshes
export function afterimage(model, col = 0x9fd8ff, life = 0.45) {
  const root = model.root; const g = new T.Group(); root.updateMatrixWorld(true); const mat = addMat(col, 0.5);
  root.traverse(o => { if (o.isMesh && o.visible && o.geometry) { const m = new T.Mesh(o.geometry, mat); o.matrixWorld.decompose(m.position, m.quaternion, m.scale); g.add(m); } });
  g.traverse(c => { if (c.geometry) c.geometry.userData.keep = c.geometry.userData.keep; });
  const keepGeo = []; g.children.forEach(c => keepGeo.push(c)); // shared geometry: never dispose
  return add(g, life, (o, k) => { mat.opacity = 0.5 * (1 - k); }, () => { for (const c of keepGeo) c.geometry = null; mat.dispose(); });
}
// generic glowing orb mesh (projectiles)
export function orb(col, r = 0.4) { const g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(r, 12, 10), addMat(col, 0.9))); g.add(new T.Mesh(new T.SphereGeometry(r * 0.5, 10, 8), addMat(0xffffff, 1)));
  const s = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); s.scale.setScalar(r * 5); g.add(s); return g; }
export function crescent(col, r = 0.9) { const g = new T.Group(); const m = new T.Mesh(new T.RingGeometry(r * 0.7, r, 20, 1, 0, Math.PI), addMat(col, 0.95)); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; g.add(m);
  const m2 = new T.Mesh(new T.RingGeometry(r * 0.86, r * 0.98, 20, 1, 0, Math.PI), addMat(0xffffff, 1)); m2.rotation.copy(m.rotation); g.add(m2); return g; }
// a timed static object (e.g. a field disc) the caller animates
export function timed(o, life, upd) { return add(o, life, upd); }
// screen flash + floaters (DOM)
let flashEl = null, floatL = null;
export function flash(col = '#fff', ms = 260, op = 0.85) {
  if (!flashEl) { flashEl = document.createElement('div'); flashEl.id = 'srFlash'; flashEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:60;opacity:0;transition:opacity .2s'; document.body.append(flashEl); }
  flashEl.style.transition = 'none'; flashEl.style.background = col; flashEl.style.opacity = op; void flashEl.offsetWidth; flashEl.style.transition = `opacity ${ms}ms ease-out`; flashEl.style.opacity = 0;
}
const V = { x: 0, y: 0, z: 0 };
export function floater(pos, text, cls = '') {
  if (!floatL) { floatL = document.createElement('div'); floatL.id = 'srFloat'; document.body.append(floatL); }
  const v = new T.Vector3(pos.x, pos.y, pos.z).project(camera); if (v.z > 1) return;
  const e = document.createElement('b'); e.className = 'srF ' + cls; e.textContent = text; e.style.left = ((v.x + 1) / 2 * innerWidth + (Math.random() - 0.5) * 30) + 'px'; e.style.top = ((1 - v.y) / 2 * innerHeight) + 'px';
  floatL.append(e); setTimeout(() => e.remove(), 900);
}
export const fxCount = () => live.length;

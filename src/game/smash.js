// v1.118.3 patch (Trae, Nov 10 11:19 PM: "make the houses break nd rebuild after a certain time"): the Full Beast giant smashes the
// houses, stalls and fences it walks into. A quick crumble (pooled blocky debris, a dust cloud, a shake and a crash), the building is gone and its
// collider is off, then after REBUILD_S it rebuilds (the rubble flies back in while the house grows up from its foundation) and is solid again.
// Local + visual only: nothing is saved. Shrines, walls, cliffs, gates, towers and anything with an NPC standing at it are never in the list.
// Sources: classic village houses (world.houses) and the 1.2 village buildings / stalls / fence runs the vx chunk tags (rt.brk, merged meshes
// are collapsed by vertex range, so no extra draw calls). One InstancedMesh (debris) + one Points (dust) per world.
import * as THREE from 'three';
import { inCollider, groundAt, colliders } from '../core/terrain.js';
import { softDot, toon } from './gfx.js';
import { sfx } from './audio.js';
export const REBUILD_S = 60; // seconds a smashed building stays down before it rebuilds
export const SMASH = { fall: 0.42, grow: 1.6, chunksHi: 150, chunksLow: 64, dust: 72, npcGuard: 3 };
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpC = new THREE.Color();
const ease = t => t * t * (3 - 2 * t), outBack = t => { const c = 1.6; t -= 1; return 1 + (c + 1) * t * t * t + c * t * t; };
const low = g => !!((g.quality && g.quality !== 'high') || (globalThis.matchMedia && matchMedia('(pointer: coarse)').matches));
export class Smash {
  constructor(game) { this.g = game; this.list = []; this.world = null; this.rt = undefined; this.chunks = []; this.dust = []; this.im = null; this.pts = null; this.t = 0; this.ts = 1; }
  // ---- registry (rebuilt when the world or the 1.2 village content changes) ----
  sync() { const g = this.g, w = g.world; const rt = g.vx ? g.vx.rt : null; if (w === this.world && rt === this.rt) return;
    if (w !== this.world) { this.world = w; this.list = []; this.pool(); this.rt = undefined; if (w) for (const hh of w.houses || []) if (hh.parent && hh.userData.col) this.addObj(hh); }
    if (rt !== this.rt) { this.list = this.list.filter(e => e.src !== 'vx'); this.rt = rt; for (const b of (rt && rt.brk) || []) this.addVx(b); } }
  addObj(o) { const c = o.userData.col; if (!c || c.hw === undefined) return; const box = new THREE.Box3().setFromObject(o); const body = o.children[0], base = o.children[1];
    const wall = body && body.material && body.material.color, trim = base && base.material && base.material.color;
    let roof = null; for (const ch of o.children) if (ch.isMesh && ch.material !== body.material && ch.material !== base.material && ch.material.color) { if (!roof || ch.position.y > roof.position.y) roof = ch; }
    this.list.push({ src: 'world', obj: o, col: c, x: c.x, z: c.z, y0: o.position.y, w: c.hw * 2 - 0.4, d: c.hd * 2 - 0.4, h: Math.max(1, box.max.y - o.position.y), rot: o.rotation.y,
      cols: [wall || new THREE.Color(0xd8c3a0), (roof && roof.material.color) || new THREE.Color(0x5a3a2a), trim || new THREE.Color(0x6b4a2a)], parts: [], st: 'up', t: 0 }); }
  addVx(b) { if (!b.col || !b.g) return; const g0 = b.g; this.list.push({ src: 'vx', obj: g0, col: b.col, x: b.col.x, z: b.col.z, y0: b.y0 !== undefined ? b.y0 : g0.position.y, w: b.w, d: b.d, h: b.h, rot: b.rot !== undefined ? b.rot : g0.rotation.y, fence: !!b.fence,
      cols: b.cols.map(c => new THREE.Color(c)), parts: b.parts || [], st: 'up', t: 0 }); }
  pool() { const g = this.g, w = this.world; this.chunks = []; this.dust = []; if (!w) return; const lo = low(g); const N = lo ? SMASH.chunksLow : SMASH.chunksHi;
    const mat = toon(0xffffff, { unique: true });
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, N); im.count = 0; im.frustumCulled = false; im.castShadow = !lo; im.name = 'smashDebris';
    im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); w.root.add(im); this.im = im;
    for (let i = 0; i < N; i++) this.chunks.push({ on: false, e: null, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), s: new THREE.Vector3(1, 1, 1), c: new THREE.Color(), t: 0, life: 0, rest: false, keep: false, a: new THREE.Vector3(), b: new THREE.Vector3(), k: 1 });
    const D = SMASH.dust, geo = new THREE.BufferGeometry(); this.dPos = new Float32Array(D * 3); this.dSize = new Float32Array(D); this.dA = new Float32Array(D); this.dCol = new Float32Array(D * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(this.dPos, 3)); geo.setAttribute('size', new THREE.BufferAttribute(this.dSize, 1)); geo.setAttribute('alpha', new THREE.BufferAttribute(this.dA, 1)); geo.setAttribute('color', new THREE.BufferAttribute(this.dCol, 3));
    const pm = new THREE.ShaderMaterial({ uniforms: { map: { value: softDot() }, scale: { value: (g.renderer && g.renderer.domElement.height || innerHeight) * 0.9 } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute float size; attribute float alpha; attribute vec3 color; varying float vA; varying vec3 vC; uniform float scale; void main(){ vA=alpha; vC=color; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*scale/max(-mv.z,0.1); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform sampler2D map; varying float vA; varying vec3 vC; void main(){ vec4 t=texture2D(map, gl_PointCoord); float a=t.a*vA; if(a<0.01) discard; gl_FragColor=vec4(vC*(0.82+0.18*t.r), a); }' });
    const pts = new THREE.Points(geo, pm); pts.frustumCulled = false; pts.renderOrder = 2; pts.name = 'smashDust'; w.root.add(pts); this.pts = pts;
    for (let i = 0; i < D; i++) this.dust.push({ life: 0, max: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), s0: 1, s1: 2, a: 0.6, c: new THREE.Color() }); }
  // ---- the beast walking in ----
  guarded(e) { for (const n of this.g.npcs || []) { const p = n.pos || (n.root && n.root.position); if (p && inCollider(e.col, p.x, p.z, SMASH.npcGuard)) return true; } return false; }
  update(dt) { this.sync(); if (!this.im) return; dt *= this.ts; this.t += dt; const g = this.g, pl = g.player, fb = g.fb;
    const beast = !!(pl && !pl.dead && fb && fb.on && fb.on()); const pad = beast ? Math.min(7, Math.max(2.5, (pl.bodyR || 4) * 0.6)) : 0;
    for (const e of this.list) {
      if (e.st === 'up') { if (beast && Math.abs(pl.pos.x - e.x) < e.col.r + pad + 1 && Math.abs(pl.pos.z - e.z) < e.col.r + pad + 1 && inCollider(e.col, pl.pos.x, pl.pos.z, pad) && !e.obj.userData.noSmash && !this.guarded(e)) this.smash(e, pl.pos); continue; }
      e.t += dt;
      if (e.st === 'fall') { const k = Math.min(1, e.t / SMASH.fall), q = k * k; this.pose(e, 1 + 0.12 * q, Math.max(0.02, 1 - q), e.tilt * q); if (k >= 1) { e.st = 'down'; e.t = 0; this.pose(e, 1, 0, 0); this.show(e, false); } }
      else if (e.st === 'down') { if (e.t >= REBUILD_S && !(beast && inCollider(e.col, pl.pos.x, pl.pos.z, pad + 1))) this.grow(e); }
      else if (e.st === 'grow') { const k = Math.min(1, e.t / SMASH.grow), s = k < 0.3 ? 0 : outBack(Math.min(1, (k - 0.3) / 0.7));
        this.pose(e, 0.86 + 0.14 * Math.min(1, s), Math.max(0.01, s), 0);
        if (pl && !pl.dead && !beast) this.nudge(e, pl, dt);
        if (k >= 1) { e.st = 'up'; e.t = 0; this.pose(e, 1, 1, 0); e.col.off = false; if (pl && !beast) this.nudge(e, pl, 1); } } }
    this.stepChunks(dt); this.stepDust(dt); }
  smash(e, from) { const g = this.g, lo = low(g); e.st = 'fall'; e.t = 0; e.col.off = true; const dx = e.x - from.x, dz = e.z - from.z, dl = Math.hypot(dx, dz) || 1; e.dir = [dx / dl, dz / dl];
    e.tilt = 0.35 * (Math.random() < 0.5 ? -1 : 1);
    try { sfx.boom(); sfx.heavy(); setTimeout(() => { try { sfx.bone(); } catch (_) {} }, 90); } catch (_) {} if (g.shake) g.shake(e.fence ? 0.35 : 0.9);
    const vol = e.w * e.d * e.h, n = Math.round(Math.max(e.fence ? 5 : 12, Math.min(lo ? 16 : 30, vol / (lo ? 9 : 5)))) ; const cs = Math.cos(e.rot), sn = Math.sin(e.rot); const sz = Math.max(0.5, Math.min(1.5, (e.w + e.d) / 10));
    for (let i = 0; i < n; i++) { const c = this.take(); if (!c) break; const lx = (Math.random() - 0.5) * e.w, lz = (Math.random() - 0.5) * e.d, y = Math.random() * e.h * 0.95;
      c.on = true; c.e = e; c.t = 0; c.rest = false; c.p.set(e.x + lx * cs + lz * sn, e.y0 + y, e.z - lx * sn + lz * cs);
      const out = Math.hypot(lx, lz) || 1, sp = 2.5 + Math.random() * 6.5; c.v.set((lx * cs + lz * sn) / out * sp * 0.7 + e.dir[0] * sp * 0.8, 3 + Math.random() * 7 + y * 0.6, (-lx * sn + lz * cs) / out * sp * 0.7 + e.dir[1] * sp * 0.8);
      c.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); c.w.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
      const big = Math.random() < 0.4; const b = (e.fence ? 0.25 : 0.38 + Math.random() * 0.7) * sz * (big ? 1.35 : 1); c.s.set(b * (0.8 + Math.random() * 0.6), b * (0.55 + Math.random() * 0.5), b * (0.8 + Math.random() * 0.6)); c.k = 1;
      c.keep = big; c.life = big ? 1e9 : 3.5 + Math.random() * 3; const roofy = y > e.h * 0.74 || (!big && Math.random() < 0.18); c.c.copy(e.cols[roofy ? 1 : Math.random() < 0.16 ? 2 : 0]).multiplyScalar(0.84 + Math.random() * 0.24); }
    const nd = e.fence ? 4 : lo ? 9 : 15; const R = Math.max(e.w, e.d) * 0.55;
    for (let i = 0; i < nd; i++) { const a = Math.random() * Math.PI * 2, r = Math.random() * R; this.puff(e.x + Math.cos(a) * r, e.y0 + 0.4 + Math.random() * e.h * 0.5, e.z + Math.sin(a) * r, Math.cos(a) * 1.6 + e.dir[0] * 1.2, 0.5 + Math.random() * 1.2, Math.sin(a) * 1.6 + e.dir[1] * 1.2, (e.fence ? 2 : 3.5 + Math.random() * 3) * sz, 2.2 + Math.random() * 1.6, 0xb8a78c); }
    if (g.fx && g.fx.emit) g.fx.emit(tmpP.set(e.x, e.y0 + e.h * 0.4, e.z), { n: lo ? 8 : 16, color: 0xffd9a0, color2: 0xffffff, speed: 6, life: 0.35, size: 0.5 }); }
  grow(e) { e.st = 'grow'; e.t = 0; this.show(e, true); this.pose(e, 0.86, 0.01, 0); const cs = Math.cos(e.rot), sn = Math.sin(e.rot);
    for (const c of this.chunks) if (c.on && c.e === e) { c.rest = false; c.t = 0; c.life = SMASH.grow * 0.55; c.a.copy(c.p); const lx = (Math.random() - 0.5) * e.w * 0.8, lz = (Math.random() - 0.5) * e.d * 0.8; c.b.set(e.x + lx * cs + lz * sn, e.y0 + Math.random() * e.h * 0.6, e.z - lx * sn + lz * cs); c.keep = 'home'; }
    for (let i = 0; i < (low(this.g) ? 5 : 9); i++) { const a = i / 9 * Math.PI * 2; this.puff(e.x + Math.cos(a) * e.w * 0.5, e.y0 + 0.3, e.z + Math.sin(a) * e.d * 0.5, Math.cos(a) * 1.4, 0.4, Math.sin(a) * 1.4, 2.4, 1.6, 0xd8ccb0); }
    try { sfx.poof(); setTimeout(() => { try { sfx.quest(); } catch (_) {} }, 700); } catch (_) {} }
  // gentle push out of a building that is growing back (the player is not frozen, just slid to the nearest side)
  nudge(e, pl, k) { const c = e.col, r = (pl.radius || 0.5); const dx = pl.pos.x - c.x, dz = pl.pos.z - c.z; let lx = dx * c.cs - dz * c.sn, lz = dx * c.sn + dz * c.cs; const ex = c.hw + r + 0.05, ez = c.hd + r + 0.05; if (Math.abs(lx) >= ex || Math.abs(lz) >= ez) return; /* own box test: the collider is still off while it grows */
    if (ex - Math.abs(lx) < ez - Math.abs(lz)) lx = lx < 0 ? -ex : ex; else lz = lz < 0 ? -ez : ez; const tx = c.x + lx * c.cs + lz * c.sn, tz = c.z - lx * c.sn + lz * c.cs; const f = Math.min(1, k * 3.5);
    pl.pos.x += (tx - pl.pos.x) * f; pl.pos.z += (tz - pl.pos.z) * f; }
  show(e, on) { e.obj.visible = on; }
  // scale the building about its foundation: classic houses are their own group; merged 1.2 pieces move their vertex range
  pose(e, sxz, sy, tilt) { if (!e.parts.length) { e.obj.scale.set(sxz, sy, sxz); e.obj.rotation.z = tilt * 0.5; e.obj.rotation.x = tilt * 0.3; return; }
    e.obj.scale.set(sxz, Math.max(sy, 0.001), sxz); // signs (the only meshes left in the group)
    for (const p of e.parts) { const a = p.mesh.geometry.attributes.position, arr = a.array; if (!p.orig) p.orig = arr.slice(p.start * 3, (p.start + p.count) * 3); const o = p.orig, cx = p.cx, cy = p.cy, cz = p.cz;
      if (sy <= 0) { for (let i = 0, j = p.start * 3; i < o.length; i += 3, j += 3) { arr[j] = cx; arr[j + 1] = cy - 0.5; arr[j + 2] = cz; } }
      else for (let i = 0, j = p.start * 3; i < o.length; i += 3, j += 3) { arr[j] = cx + (o[i] - cx) * sxz + (o[i + 1] - cy) * tilt * 0.4 * sy; arr[j + 1] = cy + (o[i + 1] - cy) * sy; arr[j + 2] = cz + (o[i + 2] - cz) * sxz; }
      a.clearUpdateRanges ? (a.clearUpdateRanges(), a.addUpdateRange(p.start * 3, p.count * 3)) : 0; a.needsUpdate = true; } }
  take() { let best = null; for (const c of this.chunks) if (!c.on) return c; for (const c of this.chunks) if (c.on && c.rest && c.keep !== 'home' && (!best || c.t > best.t)) best = c; return best; }
  stepChunks(dt) { const im = this.im; let n = 0; const G = 22;
    for (const c of this.chunks) { if (!c.on) continue; c.t += dt;
      if (c.keep === 'home') { const k = Math.min(1, c.t / c.life), q = ease(k); tmpP.lerpVectors(c.a, c.b, q); tmpP.y += Math.sin(q * Math.PI) * 2.2; c.p.copy(tmpP); c.r.addScaledVector(c.w, dt * 0.5); c.k = 1 - q; if (k >= 1) { c.on = false; continue; } }
      else if (!c.rest) { c.v.y -= G * dt; c.p.addScaledVector(c.v, dt); c.r.addScaledVector(c.w, dt); 
        const fy = groundAt(c.p.x, c.p.z) + c.s.y * 0.5; if (c.p.y < fy) { c.p.y = fy; if (c.v.y < -3) { c.v.y *= -0.28; c.v.x *= 0.55; c.v.z *= 0.55; c.w.multiplyScalar(0.5); } else { c.rest = true; c.v.set(0, 0, 0); c.r.x = Math.round(c.r.x / (Math.PI / 2)) * Math.PI / 2 + (Math.random() - 0.5) * 0.4; c.r.z = Math.round(c.r.z / (Math.PI / 2)) * Math.PI / 2 + (Math.random() - 0.5) * 0.4; } } }
      if (!c.keep && c.t > c.life) { c.k -= dt * 0.8; if (c.k <= 0) { c.on = false; continue; } }
      tmpS.copy(c.s).multiplyScalar(Math.max(0.001, c.k)); tmpQ.setFromEuler(tmpE.set(c.r.x, c.r.y, c.r.z)); tmpM.compose(c.p, tmpQ, tmpS); im.setMatrixAt(n, tmpM); im.setColorAt(n, c.c); n++; }
    im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  puff(x, y, z, vx, vy, vz, s, life, col) { let q = this.dust.find(d => d.life <= 0); if (!q) { q = this.dust[0]; for (const d of this.dust) if (d.life < q.life) q = d; }
    q.p.set(x, y, z); q.v.set(vx, vy, vz); q.s0 = s; q.s1 = s * 2.1; q.max = q.life = life; q.a = 0.62; q.c.set(col).multiplyScalar(0.9 + Math.random() * 0.15); }
  stepDust(dt) { const P = this.dPos, S = this.dSize, A = this.dA, C = this.dCol; let any = false;
    this.dust.forEach((q, i) => { if (q.life > 0) { any = true; q.life -= dt; const k = Math.max(0, q.life / q.max); const dr = Math.max(0, 1 - 1.4 * dt); q.v.multiplyScalar(dr); q.v.y += 0.35 * dt; q.p.addScaledVector(q.v, dt);
      P[i * 3] = q.p.x; P[i * 3 + 1] = q.p.y; P[i * 3 + 2] = q.p.z; S[i] = q.s1 + (q.s0 - q.s1) * k; A[i] = q.a * Math.min(1, k * 1.8) * Math.min(1, (1 - k) * 8 + 0.2); C[i * 3] = q.c.r; C[i * 3 + 1] = q.c.g; C[i * 3 + 2] = q.c.b; } else { A[i] = 0; S[i] = 0; } });
    const geo = this.pts.geometry; geo.attributes.position.needsUpdate = geo.attributes.size.needsUpdate = geo.attributes.alpha.needsUpdate = geo.attributes.color.needsUpdate = true; this.pts.visible = any; }
  // test/debug: is the straight line from (x0,z0) to building i free of other solid colliders (radius r)?
  pathClear(x0, z0, i, r = 0.6) { const e = this.list[i]; for (let k = 0; k <= 40; k++) { const t = k / 40, x = x0 + (e.x - x0) * t, z = z0 + (e.z - z0) * t; if (inCollider(e.col, x, z, r)) return true; for (const c of colliders) if (c !== e.col && Math.abs(x - c.x) < c.r + r + 1 && Math.abs(z - c.z) < c.r + r + 1 && inCollider(c, x, z, r)) return false; } return true; }
  status() { return this.list.map(e => ({ src: e.src, x: +e.x.toFixed(1), z: +e.z.toFixed(1), st: e.st, t: +e.t.toFixed(1), off: !!e.col.off, fence: e.fence || false })); }
}

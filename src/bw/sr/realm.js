// v1.121.0 the Zanpakuto's Inner Realm (NOT the tailed-beast realm: its own scene, generated from the seed and matched to the spirit).
// Its own scene + camera, drawn instead of the world while you are inside (the world walker is frozen). You walk, talk to the spirit, train,
// find hidden memories, hear its name and, when ready, fight it.
import { REALMS, SHIKAI, rng } from './data.js';
let T, D;
export function realmInit(t, d) { T = t; D = d; }
export const ARENA_R = 30;
const M = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
const addM = (col, op = 0.8) => new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending });
const mix = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k).getHex();
// floor height inside the realm (themes with water / ice / sand dunes / islands)
export function realmFloor(theme, x, z) { const d = Math.hypot(x, z);
  if (theme === 'islands') return d < ARENA_R ? 0 : -40;
  if (theme === 'desert') return 0.6 * Math.sin(x * 0.12) * Math.cos(z * 0.09) * Math.min(1, d / 14);
  return 0; }
export function buildRealm(zp, seed) {
  const R = REALMS[zp.realm], th = zp.realm, S = SHIKAI[zp.type]; const r = rng(seed ^ 0x5eed);
  const scene = new T.Scene(); scene.background = new T.Color(R.sky); scene.fog = new T.Fog(R.fog, 24, th === 'islands' ? 260 : 120);
  const cam = new T.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 900);
  scene.add(new T.HemisphereLight(mix(R.sky, 0xffffff, 0.55), R.floor, 1.25)); const sun = new T.DirectionalLight(mix(R.accent, 0xffffff, 0.5), 1.25); sun.position.set(20, 40, 10); scene.add(sun);
  const anim = []; const g = new T.Group(); scene.add(g);
  const floorM = D.toon(R.floor); const accM = D.toon(R.accent); const dk = D.toon(mix(R.floor, 0x000000, 0.45)); const lt = D.toon(mix(R.floor, 0xffffff, 0.35));
  const disc = (rad, mat, y = 0) => { const m = M(g, new T.CircleGeometry(rad, 64), mat, 0, y, 0); m.rotation.x = -Math.PI / 2; return m; };
  // sky dome gradient
  { const sg = new T.SphereGeometry(700, 24, 12); const n = sg.attributes.position.count, c = new Float32Array(n * 3); const top = new T.Color(R.sky), bot = new T.Color(R.fog);
    for (let i = 0; i < n; i++) { const y = sg.attributes.position.getY(i) / 700; const k = Math.max(0, Math.min(1, y * 0.5 + 0.5)); const col = bot.clone().lerp(top, k * k); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    sg.setAttribute('color', new T.BufferAttribute(c, 3)); const sky = new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })); scene.add(sky); }
  const ring = (rad, col, y = 0.03, w = 0.3) => { const m = M(g, new T.RingGeometry(rad - w, rad, 72), addM(col, 0.45), 0, y, 0); m.rotation.x = -Math.PI / 2; return m; };
  if (th === 'rain_city') { disc(160, D.toon(0x2a3038)); const wet = disc(160, new T.MeshBasicMaterial({ color: 0x8fa8c8, transparent: true, opacity: 0.08, depthWrite: false }), 0.02);
    for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 38 + r() * 90, hh = 12 + r() * 50, w = 6 + r() * 10; const b = M(g, new T.BoxGeometry(w, hh, w * (0.6 + r())), D.toon(mix(0x3a4658, 0x10141a, r())), Math.cos(a) * d, hh / 2, Math.sin(a) * d); b.rotation.y = a;
      for (let k = 0; k < 4; k++) if (r() < 0.6) M(g, new T.PlaneGeometry(1.2, 1.6), new T.MeshBasicMaterial({ color: 0xffe0a0, fog: true }), b.position.x - Math.cos(a) * (w / 2 + 0.05), 3 + r() * (hh - 5), b.position.z - Math.sin(a) * (w / 2 + 0.05)).rotation.y = -a - Math.PI / 2; }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; const p = M(g, new T.CylinderGeometry(0.12, 0.12, 6, 6), D.toon(0x1a1a20), Math.cos(a) * 22, 3, Math.sin(a) * 22); M(g, new T.SphereGeometry(0.4, 8, 6), new T.MeshBasicMaterial({ color: 0xffe8b0 }), p.position.x, 6.2, p.position.z); } }
  else if (th === 'burning') { disc(160, D.toon(0x2a1410)); for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = 40 + r() * 70; const t = M(g, new T.CylinderGeometry(3 + r() * 3, 5 + r() * 3, 16 + r() * 30, 6), D.toon(0x3a1a12), Math.cos(a) * d, 10, Math.sin(a) * d); M(g, new T.ConeGeometry(5 + r() * 3, 10, 6), D.toon(0x5a1a0a), t.position.x, 28 + r() * 10, t.position.z); }
    for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = 26 + r() * 80; const f = M(g, new T.ConeGeometry(1 + r() * 2, 3 + r() * 5, 5), addM(r() < 0.5 ? 0xff6a1f : 0xffb04a, 0.75), Math.cos(a) * d, 2, Math.sin(a) * d); anim.push((t) => { f.scale.y = 1 + Math.sin(t * 6 + i) * 0.25; }); }
    const lava = disc(160, new T.MeshBasicMaterial({ color: 0xff4a10, transparent: true, opacity: 0.12, depthWrite: false }), 0.02); }
  else if (th === 'islands') { const isl = M(g, new T.CylinderGeometry(ARENA_R + 2, 8, 22, 28), D.toon(0x6a5a40), 0, -11, 0); disc(ARENA_R + 2, D.toon(0x6f9a52), 0.01);
    for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 55 + r() * 120, y = -20 + r() * 60, s = 4 + r() * 12; const o = new T.Group(); o.position.set(Math.cos(a) * d, y, Math.sin(a) * d); g.add(o); M(o, new T.CylinderGeometry(s, s * 0.3, s * 1.4, 10), D.toon(0x6a5a40), 0, -s * 0.7, 0); M(o, new T.CylinderGeometry(s, s, 0.6, 10), D.toon(0x6f9a52));
      M(o, new T.ConeGeometry(s * 0.35, s * 1.1, 6), D.toon(0x3f7a3a), s * 0.3, s * 0.55, 0); anim.push((t) => { o.position.y = y + Math.sin(t * 0.4 + i) * 1.5; }); }
    for (let i = 0; i < 10; i++) { const c = M(g, new T.SphereGeometry(8 + r() * 10, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }), (r() - 0.5) * 400, -60 - r() * 30, (r() - 0.5) * 400); c.scale.y = 0.4; } }
  else if (th === 'frozen') { disc(200, D.toon(0xd6ecf6)); for (let i = 0; i < 50; i++) { const a = r() * 6.28, d = 32 + r() * 100; const s = 1 + r() * 5; const c = M(g, new T.OctahedronGeometry(s, 0), D.toon(mix(0xbfe8ff, 0xffffff, r())), Math.cos(a) * d, s * 0.6, Math.sin(a) * d); c.scale.y = 1.8 + r() * 2; c.rotation.y = r() * 3; }
    for (let i = 0; i < 6; i++) { const cr = M(g, new T.PlaneGeometry(0.15, 10 + r() * 20), new T.MeshBasicMaterial({ color: 0x9fd8f0 }), (r() - 0.5) * 40, 0.02, (r() - 0.5) * 40); cr.rotation.set(-Math.PI / 2, 0, r() * 3); } }
  else if (th === 'inverted') { disc(160, D.toon(0x3a3450)); for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = 30 + r() * 90, hh = 10 + r() * 40, w = 5 + r() * 8; M(g, new T.BoxGeometry(w, hh, w), D.toon(mix(0x3a3450, 0x6a6490, r())), Math.cos(a) * d, hh / 2, Math.sin(a) * d);
      const up = M(g, new T.BoxGeometry(w * 1.1, hh * 1.2, w), D.toon(mix(0x2a2048, 0x4a4470, r())), Math.cos(a + 0.4) * d, 120 - hh * 0.6, Math.sin(a + 0.4) * d); }
    const top = M(g, new T.PlaneGeometry(400, 400), D.toon(0x2a2440, { side: T.DoubleSide }), 0, 120, 0); top.rotation.x = Math.PI / 2; for (let i = 0; i < 6; i++) ring(10 + i * 7, 0x6affd8, 0.03, 0.12); }
  else if (th === 'blood_sky') { disc(160, D.toon(0x1a0a0c)); const moon = M(g, new T.SphereGeometry(34, 24, 16), new T.MeshBasicMaterial({ color: 0xff3040, fog: false }), -120, 140, -300);
    for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = 30 + r() * 90; const sp = M(g, new T.ConeGeometry(0.6 + r(), 8 + r() * 18, 5), D.toon(0x2a0a10), Math.cos(a) * d, 5, Math.sin(a) * d); sp.rotation.z = (r() - 0.5) * 0.4; }
    for (let i = 0; i < 10; i++) { const pool = M(g, new T.CircleGeometry(2 + r() * 4, 20), new T.MeshBasicMaterial({ color: 0x6a0010 }), (r() - 0.5) * 50, 0.03, (r() - 0.5) * 50); pool.rotation.x = -Math.PI / 2; } }
  else if (th === 'temple') { disc(160, D.toon(0x7a6a50)); M(g, new T.CylinderGeometry(ARENA_R, ARENA_R + 1, 0.6, 40), D.toon(0x9a8a6a), 0, 0.0, 0); ring(ARENA_R - 1, 0xffd27a, 0.32, 0.4);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; const c = M(g, new T.CylinderGeometry(1, 1.2, 14, 10), D.toon(0xb8a888), Math.cos(a) * (ARENA_R + 4), 7, Math.sin(a) * (ARENA_R + 4)); if (i % 3) M(g, new T.BoxGeometry(3, 1, 3), D.toon(0x9a8a6a), c.position.x, 14.5, c.position.z); }
    const gate = new T.Group(); gate.position.set(0, 0, -ARENA_R - 12); g.add(gate); for (const s of [-1, 1]) M(gate, new T.CylinderGeometry(1, 1, 18, 10), D.toon(0x9a2a1a), s * 7, 9, 0); M(gate, new T.BoxGeometry(20, 1.4, 1.6), D.toon(0x9a2a1a), 0, 17, 0); M(gate, new T.BoxGeometry(17, 1, 1.2), D.toon(0x2a1a10), 0, 14.5, 0);
    for (let i = 0; i < 6; i++) { const lan = M(g, new T.SphereGeometry(0.5, 8, 6), new T.MeshBasicMaterial({ color: 0xffd27a }), Math.cos(i) * 18, 2.5, Math.sin(i) * 18); } }
  else if (th === 'desert') { const dg = new T.PlaneGeometry(300, 300, 60, 60); dg.rotateX(-Math.PI / 2); const pa = dg.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i); const d = Math.hypot(x, z); pa.setY(i, d < ARENA_R ? realmFloor('desert', x, z) : realmFloor('desert', x, z) + Math.max(0, d - ARENA_R) * 0.12 * (1 + Math.sin(x * 0.05 + z * 0.03))); } dg.computeVertexNormals(); M(g, dg, D.toon(0xd8a868));
    const sunM = M(g, new T.SphereGeometry(40, 20, 14), new T.MeshBasicMaterial({ color: 0xfff0c0, fog: false }), 200, 90, -400); for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 40 + r() * 60; M(g, new T.BoxGeometry(2 + r() * 2, 6 + r() * 14, 2), D.toon(0xb88850), Math.cos(a) * d, 4, Math.sin(a) * d).rotation.set(r() * 0.4, r() * 3, r() * 0.4); } }
  else if (th === 'forest') { disc(160, D.toon(0x1a2a1a)); for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = 32 + r() * 90, hh = 14 + r() * 22; M(g, new T.CylinderGeometry(0.5 + r() * 0.6, 0.9 + r() * 0.6, hh, 7), D.toon(0x1a140e), Math.cos(a) * d, hh / 2, Math.sin(a) * d); M(g, new T.ConeGeometry(4 + r() * 3, hh * 0.7, 7), D.toon(mix(0x0f2a14, 0x1f3a1a, r())), Math.cos(a) * d, hh * 0.9, Math.sin(a) * d); }
    for (let i = 0; i < 12; i++) { const m = M(g, new T.SphereGeometry(0.35, 8, 6), new T.MeshBasicMaterial({ color: 0x8aff9a }), (r() - 0.5) * 30, 0.2, (r() - 0.5) * 30); m.scale.y = 0.5; } }
  else if (th === 'broken') { disc(ARENA_R + 3, D.toon(0x241a34)); for (let i = 0; i < 40; i++) { const s = 2 + r() * 8; const sh = M(g, new T.BoxGeometry(s, 0.8 + r(), s * (0.5 + r())), D.toon(mix(0x241a34, 0x5a3a7a, r())), (r() - 0.5) * 200, -10 + r() * 50, (r() - 0.5) * 200); sh.rotation.set(r() * 3, r() * 3, r() * 3); const y0 = sh.position.y; anim.push((t) => { sh.position.y = y0 + Math.sin(t * 0.5 + i) * 2; sh.rotation.y += 0.002; }); }
    for (let i = 0; i < 8; i++) { const c = M(g, new T.PlaneGeometry(0.12, 30 + r() * 30), new T.MeshBasicMaterial({ color: 0xff9be8, transparent: true, opacity: 0.6 }), (r() - 0.5) * 80, 15, -60 - r() * 40); c.rotation.z = r() * 3; } scene.background = new T.Color(0x08040f); }
  // the arena: a faint circle of the spirit's colour and, under the spirit, its sigil
  ring(ARENA_R, S.col, th === 'temple' ? 0.33 : 0.04, 0.25); const sig = M(g, new T.RingGeometry(1.6, 2.2, 6), addM(S.col, 0.55), 0, th === 'temple' ? 0.34 : 0.05, -14); sig.rotation.x = -Math.PI / 2; anim.push((t) => { sig.rotation.z = t * 0.3; });
  // weather / ambient particles
  const N = 700, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pp[i * 3] = (r() - 0.5) * 120; pp[i * 3 + 1] = r() * 40; pp[i * 3 + 2] = (r() - 0.5) * 120; }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3));
  const fxc = { rain: 0xa8c0e0, embers: 0xff8a3a, motes: 0xffffff, snow: 0xffffff, ash: 0x8a6a6a, sand: 0xf0d8a0, fireflies: 0x9aff9a, shards: 0xff9be8 }[R.fx] || 0xffffff;
  const pts = new T.Points(pg, new T.PointsMaterial({ color: fxc, size: R.fx === 'rain' ? 0.12 : 0.28, map: D.softDot(), transparent: true, depthWrite: false, opacity: 0.85, blending: R.fx === 'embers' || R.fx === 'fireflies' ? T.AdditiveBlending : T.NormalBlending }));
  scene.add(pts); const vy = { rain: -38, embers: 2.2, motes: 0.4, snow: -2.2, ash: -1, sand: -0.3, fireflies: 0.2, shards: 0.6 }[R.fx] ?? 0; const vx = R.fx === 'sand' ? 6 : R.fx === 'rain' ? -2 : 0;
  anim.push((t, dt, cp) => { const a = pg.attributes.position.array; for (let i = 0; i < N; i++) { a[i * 3 + 1] += vy * dt; a[i * 3] += (vx + (R.fx === 'fireflies' ? Math.sin(t + i) * 0.6 : 0)) * dt;
      if (a[i * 3 + 1] < 0) a[i * 3 + 1] += 40; if (a[i * 3 + 1] > 40) a[i * 3 + 1] -= 40; if (a[i * 3] > 60) a[i * 3] -= 120; } pg.attributes.position.needsUpdate = true; if (cp) pts.position.set(cp.x, 0, cp.z); });
  return { scene, cam, floor: (x, z) => realmFloor(th, x, z), anim, theme: th, label: R.label, accent: R.accent, sky: R.sky, fogC: R.fog };
}
// glowing memory orbs (trust 25 / 50 / 75)
export function memOrb(col) { const g = new T.Group(); M(g, new T.SphereGeometry(0.35, 12, 10), addM(col, 0.9)); M(g, new T.SphereGeometry(0.16, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }));
  const s = new T.Sprite(new T.SpriteMaterial({ map: D.softDot(), color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); s.scale.setScalar(2.4); g.add(s); return g; }

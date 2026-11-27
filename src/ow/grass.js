// v1.121 MAP FIX (rg): real grass. Instanced tufts (3 crossed blades, dark root -> sunlit tip) in 32 m cells around the player,
// rebuilt as you move. Wind sway and a distance fade run in the vertex shader (no transparency, no sorting). Density is low on
// phones. Never on roads, streets, plazas, water, sand, mesa rock, snow or steep slopes; tinted by the biome under it.
let T = null, D = null;
export function grassInit(THREE, deps) { T = THREE; D = deps; }
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function tuftGeo() { const pos = [], col = [], idx = []; const B = 4, H = 0.4, Wd = 0.26;
  for (let b = 0; b < B; b++) { const a = b / B * Math.PI, cx = Math.cos(a) * Wd / 2, cz = Math.sin(a) * Wd / 2, base = pos.length / 3, lean = (b - 1) * 0.06;
    pos.push(-cx, 0, -cz, cx, 0, cz, cx * 0.25 + lean, H, cz * 0.25, -cx * 0.25 + lean, H * 0.92, -cz * 0.25); for (const k of [0, 0, 1, 1]) col.push(0.55 + 0.45 * k, 0.62 + 0.38 * k, 0.5 + 0.4 * k);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); g.setIndex(idx);
  const n = new Float32Array(pos.length); for (let i = 0; i < n.length; i += 3) n[i + 1] = 1; g.setAttribute('normal', new T.BufferAttribute(n, 3)); return g; }
export class Grass {
  constructor(world, mobile) { this.w = world; this.mobile = mobile; this.cells = new Map(); this.CELL = 32; this.R = mobile ? 52 : 96; this.dens = mobile ? 0.34 : 0.8; this.fadeFar = mobile ? 46 : 88;
    this.geo = tuftGeo(); this.uT = { value: 0 };
    const m = D.toon(0xffffff, { vertexColors: true, side: T.DoubleSide, unique: true }); const uT = this.uT, ff = this.fadeFar;
    m.onBeforeCompile = (sh) => { sh.uniforms.uGrassT = uT; sh.vertexShader = 'uniform float uGrassT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec3 gWp = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      float gD = distance(gWp.xz, cameraPosition.xz); float gF = 1.0 - smoothstep(${(ff * 0.6).toFixed(1)}, ${ff.toFixed(1)}, gD);
      float gH = position.y; transformed *= gF;
      transformed.x += sin(uGrassT * 1.9 + gWp.x * 0.35 + gWp.z * 0.21) * 0.11 * gH * gF; transformed.z += cos(uGrassT * 1.4 + gWp.z * 0.31) * 0.07 * gH * gF;
      #endif`); };
    m.customProgramCacheKey = () => 'rgGrass' + ff; this.mat = m;
    this.root = new T.Group(); this.root.name = 'rgGrass'; world.root.add(this.root); this.cx = 1e9; this.cz = 1e9; this.queue = []; }
  ok(x, z, y, r) { const R = D.REG, HG = D.HGT; if (y < 0.35) return false; if (y > 80) return false;
    if (HG.roadDist(x, z) < 7.5) return false; if (HG.riverDist(x, z) < 10) return false;
    if (R.sandW(x, z) > 0.35 || R.mesaW(x, z) > 0.45) return false;
    if (this.w.inVillage(x, z, 0) && !(Math.abs(x) < 200 && Math.abs(z) < 200 && !R.inLeaf(x, z))) return false; // village interiors stay clean
    if (Math.abs(x) < 4.5 && z < -36 && z > -190) return false; // the hub's forest road to the arena
    for (const [px, pz, rr] of this.poi || (this.poi = [...(D.HUB_POI || []), [D.TER.LOC.arena[0], D.TER.LOC.arena[1], 22], [D.TER.LOC.campA[0], D.TER.LOC.campA[1], 12], [D.TER.LOC.campB[0], D.TER.LOC.campB[1], 12]])) if (Math.hypot(x - px, z - pz) < rr) return false;
    const st = this.w.streets; if (st && Math.abs(x) < 420 && Math.abs(z) < 200) { if (Math.hypot(x, z) < 15) return false; for (const [pts, w] of st) for (let i = 0; i < pts.length - 1; i++) if (R.segDist(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) < w + 1.6) return false;
      const TW = D.TER.LOC.tower; if (Math.hypot(x - TW[0], z - TW[1] + 1) < 17) return false; }
    if (D.TER.groundAt(x, z) - y > 0.12) return false; // pads, decks, plazas
    const s = Math.abs(D.TER.groundAt(x + 1.5, z) - y) + Math.abs(D.TER.groundAt(x, z + 1.5) - y); if (s > 1.1) return false;
    return true; }
  buildCell(i, j) { const C = this.CELL, x0 = i * C, z0 = j * C, r = rng((i * 73856093) ^ (j * 19349663)); const n = Math.round(C * C * this.dens); const L = [];
    for (let k = 0; k < n; k++) { const x = x0 + r() * C, z = z0 + r() * C; if (Math.abs(x) > D.REG.OW_HALF - 20 || Math.abs(z) > D.REG.OW_HALF - 20) continue; const y = D.TER.height(x, z); if (!this.ok(x, z, y)) { r(); r(); continue; } L.push(x, y - 0.03, z, 0.7 + r() * 0.45, r() * 6.28); }
    if (!L.length) return null; const N = L.length / 5, im = new T.InstancedMesh(this.geo, this.mat, N); const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3(), col = new T.Color();
    for (let t = 0; t < N; t++) { const o = t * 5; e.set(0, L[o + 4], 0); q.setFromEuler(e); v.set(L[o], L[o + 1], L[o + 2]); s.set(L[o + 3], L[o + 3] * (0.8 + 0.4 * ((t * 7) % 10) / 10), L[o + 3]); m4.compose(v, q, s); im.setMatrixAt(t, m4);
      const c = this.w.terrainColor(L[o], L[o + 2], L[o + 1], 0); col.setHex(c); col.offsetHSL(0.01, 0.06, 0.02); im.setColorAt(t, col); }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = !this.mobile; this.root.add(im); return im; }
  update(dt, pl) { this.uT.value += dt; if (!pl) return; const C = this.CELL, px = pl.pos.x, pz = pl.pos.z;
    if (Math.hypot(px - this.cx, pz - this.cz) > C * 0.5) { this.cx = px; this.cz = pz; const want = new Set(); const ri = Math.ceil(this.R / C);
      const ci = Math.floor(px / C), cj = Math.floor(pz / C); for (let i = ci - ri; i <= ci + ri; i++) for (let j = cj - ri; j <= cj + ri; j++) { const dx = Math.max(0, Math.abs((i + 0.5) * C - px) - C / 2), dz = Math.max(0, Math.abs((j + 0.5) * C - pz) - C / 2); if (dx * dx + dz * dz > this.R * this.R) continue; want.add(i * 100000 + j); }
      for (const [k, im] of this.cells) if (!want.has(k)) { if (im) { this.root.remove(im); im.dispose(); } this.cells.delete(k); }
      this.queue = [...want].filter(k => !this.cells.has(k)).sort((a, b) => { const d = k => { const i = Math.round(k / 100000), j = k - i * 100000; return Math.hypot((i + 0.5) * C - px, (j + 0.5) * C - pz); }; return d(a) - d(b); }); }
    const t0 = performance.now(); while (this.queue.length && performance.now() - t0 < (this.mobile ? 3 : 5)) { const k = this.queue.shift(); const i = Math.round(k / 100000), j = k - i * 100000; this.cells.set(k, this.buildCell(i, j)); } }
  dispose() { for (const im of this.cells.values()) if (im) im.dispose(); this.cells.clear(); if (this.root.parent) this.root.parent.remove(this.root); this.mat.dispose(); this.geo.dispose(); }
}

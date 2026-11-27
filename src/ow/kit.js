// 1.2 OPEN WORLD geometry kit (lazy chunk). Everything is built as raw vertex-coloured triangles and merged: one mesh per
// chunk for all static architecture, instanced meshes for trees/rocks. Flat normals = the game's faceted toon look.
let T = null; export function kitInit(t) { T = t; }
const LIN = new Map();
function s2l(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
export function lin(hex) { let v = LIN.get(hex); if (!v) { v = [s2l(((hex >> 16) & 255) / 255), s2l(((hex >> 8) & 255) / 255), s2l((hex & 255) / 255)]; LIN.set(hex, v); } return v; }
export function shade(hex, k) { const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 255) * k))), g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 255) * k))), b = Math.min(255, Math.max(0, Math.round((hex & 255) * k))); return (r << 16) | (g << 8) | b; }
export function mix(a, b, t) { const r = ((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t, g = ((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t, bl = (a & 255) * (1 - t) + (b & 255) * t; return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl); }
// Geometry buffer: non-indexed triangles + colours, with a current transform (x, y, z, yaw) for building in local coords
export class GB {
  constructor() { this.p = []; this.c = []; this.ox = 0; this.oy = 0; this.oz = 0; this.cs = 1; this.sn = 0; }
  at(x, y, z, ry = 0) { this.ox = x; this.oy = y; this.oz = z; this.cs = Math.cos(ry); this.sn = Math.sin(ry); return this; }
  reset() { return this.at(0, 0, 0, 0); }
  get n() { return this.p.length / 9; }
  // local -> world
  _v(x, y, z) { this.p.push(this.ox + x * this.cs + z * this.sn, this.oy + y, this.oz - x * this.sn + z * this.cs); }
  tri(a, b, c, col) { this._v(a[0], a[1], a[2]); this._v(b[0], b[1], b[2]); this._v(c[0], c[1], c[2]); const L = lin(col); for (let i = 0; i < 3; i++) this.c.push(L[0], L[1], L[2]); }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  // oriented box: centre (x, z), bottom y, size w (x) h d (z), extra yaw ry. top=false drops the lid, bot=false drops the floor
  box(x, y, z, w, h, d, col, ry = 0, o) { const c = Math.cos(ry), s = Math.sin(ry), hw = w / 2, hd = d / 2; const P = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
    const a = P(-hw, 0, -hd), b = P(hw, 0, -hd), cc = P(hw, 0, hd), dd = P(-hw, 0, hd), e = P(-hw, h, -hd), f = P(hw, h, -hd), g = P(hw, h, hd), k = P(-hw, h, hd);
    const top = o && o.top !== undefined ? o.top : col, side = o && o.side !== undefined ? o.side : col;
    this.quad(dd, cc, g, k, side); this.quad(b, a, e, f, side); this.quad(cc, b, f, g, shade(side, 0.94)); this.quad(a, dd, k, e, shade(side, 0.94));
    if (!o || o.lid !== false) this.quad(k, g, f, e, top); if (o && o.floor) this.quad(a, b, cc, dd, col); }
  // tapered box (frustum), bottom w0 x d0, top w1 x d1
  frustum(x, y, z, w0, d0, w1, d1, h, col, ry = 0, lid = true) { const c = Math.cos(ry), s = Math.sin(ry); const P = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
    const a = P(-w0 / 2, 0, -d0 / 2), b = P(w0 / 2, 0, -d0 / 2), cc = P(w0 / 2, 0, d0 / 2), dd = P(-w0 / 2, 0, d0 / 2), e = P(-w1 / 2, h, -d1 / 2), f = P(w1 / 2, h, -d1 / 2), g = P(w1 / 2, h, d1 / 2), k = P(-w1 / 2, h, d1 / 2);
    this.quad(dd, cc, g, k, col); this.quad(b, a, e, f, col); this.quad(cc, b, f, g, shade(col, 0.93)); this.quad(a, dd, k, e, shade(col, 0.93)); if (lid) this.quad(k, g, f, e, col); }
  // gable roof prism: ridge along local z, base w x d at y, ridge height h, overhang
  gable(x, y, z, w, d, h, col, ry = 0, end = null) { const c = Math.cos(ry), s = Math.sin(ry); const P = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
    const a = P(-w / 2, 0, -d / 2), b = P(w / 2, 0, -d / 2), cc = P(w / 2, 0, d / 2), dd = P(-w / 2, 0, d / 2), r0 = P(0, h, -d / 2), r1 = P(0, h, d / 2);
    this.quad(dd, r1, r0, a, col); this.quad(b, r0, r1, cc, shade(col, 0.86)); const ec = end === null ? shade(col, 0.8) : end; this.tri(b, a, r0, ec); this.tri(dd, cc, r1, ec);
    this.quad(a, b, cc, dd, shade(col, 0.6)); }
  // hip roof: pyramid frustum with a short ridge
  hip(x, y, z, w, d, h, col, ry = 0, ridge = 0.35) { const c = Math.cos(ry), s = Math.sin(ry); const P = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
    const a = P(-w / 2, 0, -d / 2), b = P(w / 2, 0, -d / 2), cc = P(w / 2, 0, d / 2), dd = P(-w / 2, 0, d / 2); const rl = Math.max(0, d / 2 - w / 2) + d * ridge * 0.2; const r0 = P(0, h, -rl), r1 = P(0, h, rl);
    this.quad(dd, r1, r0, a, col); this.quad(b, r0, r1, cc, shade(col, 0.86)); this.tri(b, a, r0, shade(col, 0.93)); this.tri(dd, cc, r1, shade(col, 0.8)); this.quad(a, b, cc, dd, shade(col, 0.6)); }
  // cylinder / cone (r1 = 0) from y up h
  cyl(x, y, z, r0, r1, h, col, seg = 8, lid = true, bot = false, rot = 0) { for (let i = 0; i < seg; i++) { const a0 = rot + i / seg * Math.PI * 2, a1 = rot + (i + 1) / seg * Math.PI * 2; const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const A = [x + c0 * r0, y, z + s0 * r0], Bv = [x + c1 * r0, y, z + s1 * r0], C = [x + c1 * r1, y + h, z + s1 * r1], Dv = [x + c0 * r1, y + h, z + s0 * r1]; const sc = shade(col, 0.9 + 0.1 * Math.cos(a0 - 0.6));
      if (r1 > 0) this.quad(A, Dv, C, Bv, sc); else this.tri(A, Dv, Bv, sc);
      if (lid && r1 > 0) this.tri([x, y + h, z], C, Dv, col); if (bot) this.tri([x, y, z], A, Bv, shade(col, 0.6)); } }
  // dome (part of a sphere) radius r, scaled vertically sy, from latitude 0 (equator) to top; rings x seg
  dome(x, y, z, r, col, seg = 12, rings = 5, sy = 1, from = 0, to = Math.PI / 2) { for (let j = 0; j < rings; j++) { const t0 = from + (to - from) * j / rings, t1 = from + (to - from) * (j + 1) / rings;
      for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2; const p = (a, t) => [x + Math.cos(a) * Math.cos(t) * r, y + Math.sin(t) * r * sy, z + Math.sin(a) * Math.cos(t) * r];
        const k = 0.86 + 0.14 * Math.sin(t0 + 0.3); if (j === rings - 1 && to >= Math.PI / 2 - 1e-6) this.tri(p(a0, t0), p(a1, t1), p(a1, t0), shade(col, k)); else this.quad(p(a0, t0), p(a0, t1), p(a1, t1), p(a1, t0), shade(col, k)); } } }
  // a low-poly blob (icosahedron-ish) for crowns, bushes, boulders
  blob(x, y, z, r, col, sy = 1, seed = 0, jag = 0.18) { const V = ICO.v, F = ICO.f; const P = V.map(([a, b, c], i) => { const j = 1 + jag * Math.sin(seed * 12.9898 + i * 78.233); return [x + a * r * j, y + b * r * sy * j, z + c * r * j]; });
    for (const [a, b, c] of F) { const ny = (V[a][1] + V[b][1] + V[c][1]) / 3; this.tri(P[a], P[b], P[c], shade(col, 0.82 + 0.25 * ny)); } }
  // a ribbon along points [[x,y,z],...] with half width w (roads, paths, walls tops)
  ribbon(pts, w, col, lift = 0) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; let dx = b[0] - a[0], dz = b[2] - a[2]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; const nx = -dz * w, nz = dx * w;
      this.p.push(a[0] + nx, a[1] + lift, a[2] + nz, b[0] + nx, b[1] + lift, b[2] + nz, b[0] - nx, b[1] + lift, b[2] - nz, a[0] + nx, a[1] + lift, a[2] + nz, b[0] - nx, b[1] + lift, b[2] - nz, a[0] - nx, a[1] + lift, a[2] - nz);
      const C = lin(col); for (let k = 0; k < 6; k++) this.c.push(C[0], C[1], C[2]); } }
  append(g) { for (let i = 0; i < g.p.length; i++) this.p.push(g.p[i]); for (let i = 0; i < g.c.length; i++) this.c.push(g.c[i]); }
  geometry() { const pos = new Float32Array(this.p), n = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 9) { const ax = pos[i + 3] - pos[i], ay = pos[i + 4] - pos[i + 1], az = pos[i + 5] - pos[i + 2], bx = pos[i + 6] - pos[i], by = pos[i + 7] - pos[i + 1], bz = pos[i + 8] - pos[i + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; for (let k = 0; k < 3; k++) { n[i + k * 3] = nx; n[i + k * 3 + 1] = ny; n[i + k * 3 + 2] = nz; } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(this.c), 3)); g.computeBoundingSphere(); return g; }
}
// icosahedron (12 verts, 20 faces)
const ICO = (() => { const t = (1 + Math.sqrt(5)) / 2; const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => { const l = Math.hypot(...p); return p.map(q => q / l); });
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]; return { v, f }; })();
// ---- instanced vegetation + rock models (unit size; scaled per instance) ----
export function treeModels() {
  const M = {};
  const mk = fn => { const g = new GB(); fn(g); return g.geometry(); };
  M.pine = mk(g => { g.cyl(0, 0, 0, 0.32, 0.2, 2.2, 0x6b4527, 6, false); for (let i = 0; i < 4; i++) g.cyl(0, 1.5 + i * 1.45, 0, 2.1 - i * 0.42, 0, 2.6 - i * 0.25, i % 2 ? 0x2f6a3a : 0x2a5f35, 7, false, true, i * 0.5); });
  M.oak = mk(g => { g.cyl(0, 0, 0, 0.42, 0.28, 3.0, 0x6e4a2c, 6, false); g.blob(0, 4.0, 0, 2.3, 0x4f8f3e, 0.85, 1); g.blob(1.2, 4.7, 0.5, 1.6, 0x5c9c45, 0.85, 2); g.blob(-1.0, 4.5, -0.7, 1.5, 0x47853a, 0.85, 3); });
  M.giant = mk(g => { g.cyl(0, 0, 0, 1.25, 0.75, 7.5, 0x5e3f25, 8, false); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.box(Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2, 0.6, 1.2, 1.6, 0x5a3b22, a); }
    g.blob(0, 9.5, 0, 4.4, 0x3d7d36, 0.7, 4); g.blob(2.8, 8.6, 1.4, 3.0, 0x46883b, 0.7, 5); g.blob(-2.6, 8.8, -1.2, 3.2, 0x377330, 0.7, 6); g.blob(0.4, 11.4, -0.6, 2.8, 0x4c9142, 0.7, 7); });
  M.bush = mk(g => { g.blob(0, 0.55, 0, 0.9, 0x4a8a3c, 0.75, 8); g.blob(0.6, 0.45, 0.3, 0.6, 0x55963f, 0.75, 9); });
  M.cactus = mk(g => { g.cyl(0, 0, 0, 0.34, 0.3, 3.2, 0x5c8a3a, 7, true); g.cyl(0.55, 1.2, 0, 0.22, 0.2, 1.2, 0x5c8a3a, 6, true); g.box(0.3, 1.1, 0, 0.6, 0.3, 0.3, 0x5c8a3a); g.cyl(-0.5, 1.6, 0, 0.2, 0.18, 1.0, 0x55823a, 6, true); g.box(-0.28, 1.5, 0, 0.5, 0.26, 0.26, 0x55823a); });
  M.deadtree = mk(g => { g.cyl(0, 0, 0, 0.26, 0.12, 3.4, 0x7a6248, 5, false); g.box(0.5, 2.0, 0, 1.2, 0.16, 0.16, 0x7a6248, 0.4); g.box(-0.4, 2.6, 0.2, 1.0, 0.14, 0.14, 0x6e573f, -0.7); });
  M.palm = mk(g => { for (let i = 0; i < 5; i++) g.cyl(i * 0.12, i * 1.0, 0, 0.26 - i * 0.02, 0.24 - i * 0.02, 1.02, 0x8a6a44, 6, false); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.box(0.6 + Math.cos(a) * 1.3, 4.7, Math.sin(a) * 1.3, 2.8, 0.08, 0.7, 0x4f9a3a, -a); } });
  M.willow = mk(g => { g.cyl(0, 0, 0, 0.36, 0.25, 2.6, 0x5a4a3a, 6, false); g.blob(0, 3.6, 0, 2.2, 0x6f9a6a, 1.1, 10); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; g.frustum(Math.cos(a) * 1.7, 0.9, Math.sin(a) * 1.7, 0.7, 0.7, 0.2, 0.2, 2.6, 0x7aa577, a); } });
  M.snowpine = mk(g => { g.cyl(0, 0, 0, 0.3, 0.2, 2.0, 0x5b4030, 6, false); for (let i = 0; i < 4; i++) { g.cyl(0, 1.4 + i * 1.35, 0, 1.9 - i * 0.4, 0, 2.4 - i * 0.2, 0x2f5a4a, 7, false, true, i * 0.4); g.cyl(0, 1.4 + i * 1.35 + (2.4 - i * 0.2) * 0.62, 0, (1.9 - i * 0.4) * 0.38, 0, (2.4 - i * 0.2) * 0.38, 0xf0f4f8, 7, false, false, i * 0.4); } });
  M.reeds = mk(g => { for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.25 + (i % 3) * 0.2; g.frustum(Math.cos(a) * r, 0, Math.sin(a) * r, 0.08, 0.08, 0.02, 0.02, 1.4 + (i % 3) * 0.4, 0x8a9a5a, a); } });
  M.rock = mk(g => g.blob(0, 0.35, 0, 1, 0x8d8f99, 0.7, 11, 0.28));
  M.redrock = mk(g => g.blob(0, 0.35, 0, 1, 0xa86e4a, 0.7, 12, 0.3));
  M.grass = mk(g => { for (let i = 0; i < 5; i++) { const a = i * 1.26; g.frustum(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12, 0.12, 0.05, 0.01, 0.01, 0.55, 0x5f9a45, a); } });
  return M;
}

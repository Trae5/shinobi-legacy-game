// v1.120.24g BLEACH WORLD geometry kit: raw vertex-coloured triangles, bucketed into 400 m tiles and merged (one mesh per tile),
// plus a collider list (oriented boxes and circles, hashed in 50 m cells) that the walker and the camera read.
const TILE = 400, CELL = 50;
export class Kit {
  constructor() { this.b = new Map(); this.cols = []; this.hash = new Map(); this.foot = []; }
  bucket(x, z, key) { const k = key || (Math.floor(x / TILE) + ',' + Math.floor(z / TILE)); let b = this.b.get(k); if (!b) this.b.set(k, b = { p: [], c: [], x: 0, z: 0, n: 0 }); b.x += x; b.z += z; b.n++; return b; }
  // one triangle list: pts = [[x,y,z],...] (multiples of 3), colour as [r,g,b] 0..1
  tris(b, pts, col) { for (const q of pts) { b.p.push(q[0], q[1], q[2]); b.c.push(col[0], col[1], col[2]); } }
  quad(b, a, bb, c, d, col) { this.tris(b, [a, bb, c, a, c, d], col); }
  // box centred at (x, y0 + h/2, z), rotated by r around y
  box(x, y0, z, sx, h, sz, color, r = 0, key) {
    const b = this.bucket(x, z, key), col = rgb(color), cr = Math.cos(r), sr = Math.sin(r), hx = sx / 2, hz = sz / 2;
    const P = (dx, y, dz) => [x + dx * cr + dz * sr, y, z - dx * sr + dz * cr]; const y1 = y0 + h;
    const v = [P(-hx, y0, -hz), P(hx, y0, -hz), P(hx, y0, hz), P(-hx, y0, hz), P(-hx, y1, -hz), P(hx, y1, -hz), P(hx, y1, hz), P(-hx, y1, hz)];
    const sh = (m) => [col[0] * m, col[1] * m, col[2] * m];
    this.quad(b, v[4], v[7], v[6], v[5], col); this.quad(b, v[3], v[2], v[6], v[7], sh(0.92)); this.quad(b, v[1], v[0], v[4], v[5], sh(0.92));
    this.quad(b, v[2], v[1], v[5], v[6], sh(0.84)); this.quad(b, v[0], v[3], v[7], v[4], sh(0.84));
    return this;
  }
  // gable roof along local x: base at y0, ridge h above, overhang included in sx/sz
  gable(x, y0, z, sx, h, sz, color, r = 0, key) {
    const b = this.bucket(x, z, key), col = rgb(color), cr = Math.cos(r), sr = Math.sin(r), hx = sx / 2, hz = sz / 2;
    const P = (dx, y, dz) => [x + dx * cr + dz * sr, y, z - dx * sr + dz * cr]; const t = y0 + h;
    const a = P(-hx, y0, -hz), bb = P(hx, y0, -hz), c = P(hx, y0, hz), d = P(-hx, y0, hz), e = P(-hx, t, 0), f = P(hx, t, 0);
    const dk = [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8];
    this.quad(b, d, c, f, e, col); this.quad(b, bb, a, e, f, dk); this.tris(b, [a, d, e, c, bb, f], dk);
    return this;
  }
  // hip roof (four slopes, short ridge): the Seireitei / Rukongai tile roof
  hip(x, y0, z, sx, h, sz, color, r = 0, key) {
    const b = this.bucket(x, z, key), col = rgb(color), cr = Math.cos(r), sr = Math.sin(r), hx = sx / 2, hz = sz / 2, rx = Math.max(0, hx - hz);
    const P = (dx, y, dz) => [x + dx * cr + dz * sr, y, z - dx * sr + dz * cr]; const t = y0 + h;
    const a = P(-hx, y0, -hz), bb = P(hx, y0, -hz), c = P(hx, y0, hz), d = P(-hx, y0, hz), e = P(-rx, t, 0), f = P(rx, t, 0);
    const dk = [col[0] * 0.78, col[1] * 0.78, col[2] * 0.78], md = [col[0] * 0.9, col[1] * 0.9, col[2] * 0.9];
    this.quad(b, d, c, f, e, col); this.quad(b, bb, a, e, f, dk); this.tris(b, [a, d, e, c, bb, f], md);
    return this;
  }
  // cylinder / cone / frustum, seg sides, optional top cap
  cyl(x, y0, z, r0, r1, h, color, seg = 8, cap = true, key) {
    const b = this.bucket(x, z, key), col = rgb(color); const y1 = y0 + h;
    for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2; const m = 0.82 + 0.18 * Math.cos((a0 + a1) / 2 - 0.8);
      const c = [col[0] * m, col[1] * m, col[2] * m];
      const p0 = [x + Math.cos(a0) * r0, y0, z + Math.sin(a0) * r0], p1 = [x + Math.cos(a1) * r0, y0, z + Math.sin(a1) * r0], q0 = [x + Math.cos(a0) * r1, y1, z + Math.sin(a0) * r1], q1 = [x + Math.cos(a1) * r1, y1, z + Math.sin(a1) * r1];
      this.tris(b, [p0, q1, p1, p0, q0, q1], c); if (cap && r1 > 0) this.tris(b, [[x, y1, z], q1, q0], col); }
    return this;
  }
  // a tilted spike (quartz branch / crystal / horn): from p to q, radius r, 5 sides
  spike(p, q, r, color, key) {
    const b = this.bucket(p[0], p[2], key), col = rgb(color); const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2]; const L = Math.hypot(dx, dy, dz) || 1;
    let ux = -dz, uy = 0, uz = dx; let ul = Math.hypot(ux, uz); if (ul < 1e-3) { ux = 1; uz = 0; ul = 1; } ux /= ul; uz /= ul;
    const vx = (dy * uz - dz * uy) / L, vy = (dz * ux - dx * uz) / L, vz = (dx * uy - dy * ux) / L;
    for (let i = 0; i < 5; i++) { const a0 = i / 5 * Math.PI * 2, a1 = (i + 1) / 5 * Math.PI * 2; const m = 0.78 + 0.22 * Math.cos(a0);
      const R = (a) => [p[0] + (ux * Math.cos(a) + vx * Math.sin(a)) * r, p[1] + (uy * Math.cos(a) + vy * Math.sin(a)) * r, p[2] + (uz * Math.cos(a) + vz * Math.sin(a)) * r];
      this.tris(b, [R(a0), q, R(a1)], [col[0] * m, col[1] * m, col[2] * m]); }
    return this;
  }
  // part of a sphere (dome): radius R centred at (x, y, z), from the top down to latitude lat1 (0 = top, PI/2 = equator)
  dome(x, y, z, R, color, lat1 = Math.PI / 2, seg = 24, rings = 10, key) {
    const b = this.bucket(x, z, key), col = rgb(color);
    const P = (la, lo) => [x + Math.sin(la) * Math.cos(lo) * R, y + Math.cos(la) * R, z + Math.sin(la) * Math.sin(lo) * R];
    for (let j = 0; j < rings; j++) { const la0 = j / rings * lat1, la1 = (j + 1) / rings * lat1;
      for (let i = 0; i < seg; i++) { const lo0 = i / seg * Math.PI * 2, lo1 = (i + 1) / seg * Math.PI * 2; const m = 0.8 + 0.2 * Math.cos(la0) + 0.06 * Math.cos(lo0 - 0.8);
        const c = [Math.min(1, col[0] * m), Math.min(1, col[1] * m), Math.min(1, col[2] * m)];
        this.quad(b, P(la0, lo0), P(la0, lo1), P(la1, lo1), P(la1, lo0), c); } }
    return this;
  }
  // flat ribbon on the ground along a polyline: pts [[x,z],...], width w, at height fn y(x,z) + lift
  ribbon(pts, w, color, y, lift = 0.06, key) {
    const col = rgb(color);
    for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1; const nx = -dz / L * w / 2, nz = dx / L * w / 2;
      const b = this.bucket((ax + bx) / 2, (az + bz) / 2, key);
      const p = (X, Z) => [X, y(X, Z) + lift, Z];
      this.quad(b, p(ax + nx, az + nz), p(bx + nx, bz + nz), p(bx - nx, bz - nz), p(ax - nx, az - nz), col); }
    return this;
  }
  // colliders: oriented box (half sizes) or circle, with a vertical span. Footprints feed the world map.
  colBox(x, z, hx, hz, r, y0, y1, map) { const c = { t: 0, x, z, hx, hz, cr: Math.cos(r), sr: Math.sin(r), y0, y1, R: Math.hypot(hx, hz) }; this.addCol(c); if (map) this.foot.push([x, z, hx, hz, r, map]); return c; }
  colCirc(x, z, rad, y0, y1, map) { const c = { t: 1, x, z, rad, y0, y1, R: rad }; this.addCol(c); if (map) this.foot.push([x, z, rad, -1, 0, map]); return c; }
  addCol(c) { this.cols.push(c); const i0 = Math.floor((c.x - c.R) / CELL), i1 = Math.floor((c.x + c.R) / CELL), j0 = Math.floor((c.z - c.R) / CELL), j1 = Math.floor((c.z + c.R) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * 4096 + j; let a = this.hash.get(k); if (!a) this.hash.set(k, a = []); a.push(c); } }
  near(x, z) { return this.hash.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || EMPTY; }
}
const EMPTY = [];
// local coords of a point in a box collider
export function inBox(c, x, z, pad = 0) { const dx = x - c.x, dz = z - c.z; const lx = dx * c.cr - dz * c.sr, lz = dx * c.sr + dz * c.cr; return Math.abs(lx) < c.hx + pad && Math.abs(lz) < c.hz + pad; }
// push a circle (x, z, r) out of one collider; returns [x, z] or null if it does not touch
export function pushOut(c, x, z, r) {
  if (c.t === 1) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), m = c.rad + r; if (d >= m) return null; const k = d > 1e-4 ? m / d : 0; return d > 1e-4 ? [c.x + dx * k, c.z + dz * k] : [c.x + m, c.z]; }
  const dx = x - c.x, dz = z - c.z; let lx = dx * c.cr - dz * c.sr, lz = dx * c.sr + dz * c.cr; const ox = c.hx + r - Math.abs(lx), oz = c.hz + r - Math.abs(lz);
  if (ox <= 0 || oz <= 0) return null; if (ox < oz) lx = Math.sign(lx || 1) * (c.hx + r); else lz = Math.sign(lz || 1) * (c.hz + r);
  return [c.x + lx * c.cr + lz * c.sr, c.z - lx * c.sr + lz * c.cr];
}
const CC = new Map();
export function rgb(hex) { let v = CC.get(hex); if (!v) { v = [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]; CC.set(hex, v); } return v; }
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

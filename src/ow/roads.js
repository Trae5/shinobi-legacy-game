// v1.121 MAP FIX (rg): streets + roads as their own ground decals. Each street is sampled every ~2 m along and 4 cells across, every
// vertex sits on the real ground (so the ground never pokes through in green/tan stripes), it uses one textured material with
// polygonOffset (never z-fights the terrain), and the texture is cut-stone paving (villages) or packed dirt with ruts (roads).
import { stoneTex, dirtTex, decalMat } from './groundMat.js';
let T = null, mats = {}; export let nanN = 0;
export function roadsInit(THREE) { T = THREE; }
const lin1 = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const linC = h => [lin1(h >> 16 & 255), lin1(h >> 8 & 255), lin1(h & 255)];
export function roadMat(toon, kind) { if (mats[kind]) return mats[kind]; return mats[kind] = decalMat(toon, kind === 'dirt' ? dirtTex() : stoneTex(kind !== 'plain'), { side: T.DoubleSide }); }
// one ribbon mesh for a polyline [[x,z],...] of half width w. ground(x, z) -> y. tint: hex. lift: metres over the ground.
// clip(x, z) -> false drops that sample (bridge decks, plazas)
export function ribbonGeo(pts, w, ground, tint, lift = 0.05, step = 2, across = 4, clip = null, vScale = 1) {
  const S = []; // resampled centre line [x, z, dirx, dirz, dist]
  let dist = 0; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; const L = Math.hypot(bx - ax, bz - az); if (L < 1e-3) continue; const n = Math.max(1, Math.ceil(L / step));
    for (let k = 0; k < n; k++) { const t = k / n; S.push([ax + (bx - ax) * t, az + (bz - az) * t, (bx - ax) / L, (bz - az) / L, dist + L * t]); } dist += L; if (i === pts.length - 2) S.push([bx, bz, (bx - ax) / L, (bz - az) / L, dist]); }
  // smooth the direction at the joints (no gaps / bow ties at corners)
  for (let i = 1; i < S.length - 1; i++) { const a = S[i - 1], b = S[i + 1]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; S[i][2] = dx / l; S[i][3] = dz / l; }
  const pos = [], uv = [], col = [], idx = []; const C = linC(tint); const A1 = across + 1; let run = 0;
  for (let i = 0; i < S.length; i++) { const [x, z, dx, dz, d] = S[i]; const keep = !clip || clip(x, z); if (!keep) { run = 0; continue; }
    const base = pos.length / 3; const nx = -dz, nz = dx;
    for (let c = 0; c <= across; c++) { const s = -1 + 2 * c / across; const px = x + nx * w * s, pz = z + nz * w * s; let gy = ground(px, pz); if (!isFinite(gy)) { gy = 0; nanN++; } pos.push(px, gy + lift, pz); uv.push(c / across, d / (2 * w) * vScale); const sh = 0.94 + 0.06 * Math.sin(d * 0.37 + c); col.push(C[0] * sh, C[1] * sh, C[2] * sh); }
    if (run > 0) { const p0 = base - A1; for (let c = 0; c < across; c++) { const a = p0 + c, b = p0 + c + 1, e = base + c, f = base + c + 1; idx.push(a, e, b, b, e, f); } } run++; }
  if (!idx.length) return null;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); g.setIndex(idx);
  // winding: make sure the faces point up
  g.computeVertexNormals(); const nr = g.attributes.normal; if (nr.count && nr.getY(0) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
  g.computeBoundingSphere(); return g; }
// a round paved plaza (disc) at (x, z) radius r
export function discGeo(x, z, r, ground, tint, lift = 0.045, rings = 6, segs = 40) { const pos = [], uv = [], col = [], idx = []; const C = linC(tint);
  for (let k = 0; k <= rings; k++) { const rr = r * k / rings; for (let s = 0; s <= segs; s++) { const a = s / segs * Math.PI * 2; const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; let gy = ground(px, pz); if (!isFinite(gy)) { gy = 0; nanN++; } pos.push(px, gy + lift, pz); uv.push(px / 6, pz / 6); const sh = 0.95 + 0.05 * ((k + s) % 2); col.push(C[0] * sh, C[1] * sh, C[2] * sh); } }
  for (let k = 0; k < rings; k++) for (let s = 0; s < segs; s++) { const a = k * (segs + 1) + s, b = a + 1, c = a + segs + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); g.setIndex(idx); g.computeVertexNormals();
  const nr = g.attributes.normal; if (nr.getY(Math.min(nr.count - 1, segs + 3)) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
  g.computeBoundingSphere(); return g; }

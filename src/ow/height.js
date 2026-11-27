// 1.2 OPEN WORLD terrain: one height function for the whole 4.8 km world (procedural, no data files).
// Physics, AI, placement and the terrain meshes all read the same numbers. Outside the classic hub square the ground is the
// 5 m grid of this function, triangulated exactly like the mesh (so feet never float or sink); inside it the analytic value.
import { spotFlat } from './spots.js'; // 1.2 stage 2a: every boss / clan spot stands on levelled ground
import { OW_HALF, OW_STEP, HUB_HALF, OW_LAKE, VSITES, VIDS, ROADS, RIVERS, LEAF_WALL, sandW, mesaW, peakW, lakeW, inPoly, polyDist } from './regions.js';
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
// ---- gradient noise (seeded) ----
const PERM = new Uint8Array(512); { let s = 20261111; const p = []; for (let i = 0; i < 256; i++) p[i] = i; for (let i = 255; i > 0; i--) { s = (s * 1664525 + 1013904223) >>> 0; const j = s % (i + 1); const t = p[i]; p[i] = p[j]; p[j] = t; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; }
const GX = [1, -1, 1, -1, 1, -1, 0, 0], GZ = [1, 1, -1, -1, 0, 0, 1, -1];
export function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, X = xi & 255, Z = zi & 255;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = zf * zf * zf * (zf * (zf * 6 - 15) + 10);
  const a = PERM[X + PERM[Z]] & 7, b = PERM[X + 1 + PERM[Z]] & 7, c = PERM[X + PERM[Z + 1]] & 7, d = PERM[X + 1 + PERM[Z + 1]] & 7;
  const n00 = GX[a] * xf + GZ[a] * zf, n10 = GX[b] * (xf - 1) + GZ[b] * zf, n01 = GX[c] * xf + GZ[c] * (zf - 1), n11 = GX[d] * (xf - 1) + GZ[d] * (zf - 1);
  return 0.7 * lerp(lerp(n00, n10, u), lerp(n01, n11, u), v) * 1.4142;
}
export function fbm(x, z, o = 4) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x * f + i * 17.3, z * f - i * 9.1); n += a; a *= 0.5; f *= 2.03; } return s / n; }
function ridged(x, z) { let s = 0, a = 0.55, f = 1; for (let i = 0; i < 4; i++) { const r = 1 - Math.abs(noise(x * f + 31.7 * i, z * f - 11.3 * i)); s += a * r * r; a *= 0.5; f *= 2.1; } return s; } // 0..~1
// ---- polylines: roads + rivers, densified and bucketed (100 m cells) ----
const CELL = 100;
function densify(pts, step, getW) { const out = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(1, Math.ceil(L / step));
  for (let k = 0; k < n; k++) { const t = k / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, getW(a, b, t)]); } } const l = pts[pts.length - 1]; out.push([l[0], l[1], getW(l, l, 0)]); return out; }
// v1.121 MAP FIX (rg): roads curve. A Catmull-Rom spline through the same control points (so every gate end and junction stays
// exactly where it was) with a gentle meander that fades to zero at both ends; the carve, the bridges and all placement read it.
function curvy(pts, step, w) { const P = pts, out = []; const n = P.length; if (n < 3) return densify(P, step, () => w); let tot = 0; for (let i = 0; i < n - 1; i++) tot += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); let dist = 0;
  for (let i = 0; i < n - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n - 1, i + 2)]; const L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), m = Math.max(1, Math.ceil(L / step));
    for (let k = 0; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t; const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      let x = f(p0[0], p1[0], p2[0], p3[0]), z = f(p0[1], p1[1], p2[1], p3[1]); const s = dist + L * t, fade = ss(0, 90, s) * ss(tot, tot - 90, s); const dx = p2[0] - p1[0], dz = p2[1] - p1[1]; const mv = 4.5 * Math.sin(s / 61 + n) * fade;
      x += -dz / (L || 1) * mv; z += dx / (L || 1) * mv; out.push([x, z, w]); } dist += L; } const l = P[n - 1]; out.push([l[0], l[1], w]); return out; }
function bucket(lines, reach) { const m = new Map(); for (const ln of lines) { const P = ln.p; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1];
  const x0 = Math.floor((Math.min(a[0], b[0]) - reach) / CELL), x1 = Math.floor((Math.max(a[0], b[0]) + reach) / CELL), z0 = Math.floor((Math.min(a[1], b[1]) - reach) / CELL), z1 = Math.floor((Math.max(a[1], b[1]) + reach) / CELL);
  for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const k = cx * 4096 + cz; let l = m.get(k); if (!l) m.set(k, l = []); l.push(ln, i); } } } return m; }
// nearest point on any line in the bucket: returns {d, ln, i, t} (reuses one object)
const NR = { d: 1e9, ln: null, i: 0, t: 0 };
function nearest(m, x, z) { NR.d = 1e9; NR.ln = null; const l = m.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)); if (!l) return NR;
  for (let j = 0; j < l.length; j += 2) { const ln = l[j], i = l[j + 1], a = ln.p[i], b = ln.p[i + 1]; const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz; let t = L ? ((x - a[0]) * dx + (z - a[1]) * dz) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < NR.d) { NR.d = d; NR.ln = ln; NR.i = i; NR.t = t; } } return NR; }
// rivers: the Kawa's 'hub' token = the classic riverX() curve, so the world river flows straight through the old hub channel
let hubRiverX = z => 58;
export const riverLines = []; export const roadLines = []; let RB = null, DB = null, built = false;
function buildLines() {
  riverLines.length = 0; roadLines.length = 0;
  for (const r of RIVERS) { const pts = []; for (const p of r.pts) { if (p === 'hub') { for (let z = -320; z <= 320; z += 10) pts.push([hubRiverX(z), z, 5]); } else pts.push(p); }
    riverLines.push({ id: r.id, name: r.name, p: densify(pts, 12, (a, b, t) => lerp(a[2], b[2], t)) }); }
  RB = bucket(riverLines, 40);
  for (const r of ROADS) roadLines.push({ id: r.id, name: r.name, w: r.w, p: curvy(r.pts, 8, r.w) }); // v1.121 MAP FIX (rg) HOOK: curving roads
  DB = bucket(roadLines, 100);
  built = true;
  for (const ln of roadLines) { // road profile: the pre-road ground along the road, smoothed (no steep pitches), so the road cuts and fills
    const P = ln.p; let h = P.map(p => { const e = Math.max(Math.abs(p[0]), Math.abs(p[1])); return e < 150 ? hubH(p[0], p[1]) : e < HUB_HALF ? lerp(hubH(p[0], p[1]), preRoad(p[0], p[1], 1), ss(150, HUB_HALF, e)) : preRoad(p[0], p[1], 1); });
    for (let pass = 0; pass < 4; pass++) { const n = h.slice(); for (let i = 0; i < h.length; i++) { let s = 0, c = 0; for (let k = -4; k <= 4; k++) { const j = i + k; if (j < 0 || j >= h.length) continue; s += h[j]; c++; } n[i] = s / c; } n[0] = h[0]; n[h.length - 1] = h[h.length - 1]; h = n; }
    for (let i = 0; i < P.length; i++) P[i][3] = Math.max(0.35, h[i]); }
}
export function owSetHub(fn, rx) { hubH = fn; hubRiverX = rx; buildLines(); gridClear(); }
let hubH = (x, z) => 0;
// distance to the nearest road centre (0..100 m, 1e9 beyond)
export function roadDist(x, z) { if (!built) return 1e9; return nearest(DB, x, z).d; }
export function riverDist(x, z) { if (!built) return 1e9; return nearest(RB, x, z).d; }
// ---- the natural terrain (before roads + rivers) ----
function lakeK(x, z) { const d = Math.hypot(x - OW_LAKE.c[0], z - OW_LAKE.c[1]) + 40 * noise(x / 160, z / 160); return Math.max(1 - ss(OW_LAKE.r - 90, OW_LAKE.r + 10, d), ss(2120, 2260, x), ss(2140, 2280, z)); }
function soft(x, z) {
  let h = 2.6 + 3.2 * fbm(x / 760, z / 760, 3) + 1.4 * noise(x / 170, z / 170);
  const fw = ss(1300, 300, Math.hypot(x, z)); h += fw * 5.5 * Math.max(0, fbm(x / 430 + 3, z / 430, 3)); // the forest belt rolls
  const wd = sandW(x, z); if (wd > 0) { const a = 0.55, u = x * Math.cos(a) + z * Math.sin(a); h = lerp(h, 4.5 + 4.2 * Math.abs(Math.sin(u / 34 + 2.2 * noise(x / 210, z / 210))) * (0.6 + 0.4 * noise(x / 90, z / 90)) + 3 * fbm(x / 500, z / 500, 2), wd); }
  const wm = mesaW(x, z); if (wm > 0) h = lerp(h, 9 + 2.5 * noise(x / 120, z / 120), wm);
  const wp = peakW(x, z); if (wp > 0) h = lerp(h, 46 + 6 * fbm(x / 300, z / 300, 2), wp);
  h = Math.max(h, 0.45 + 0.3 * h); // no stray puddles on dry land
  const lk = lakeK(x, z); if (lk > 0) h = lerp(h, -7.5, lk);
  return h;
}
// hard features (mountains, the Sand canyon rim, mesa cliffs): roads cut passes through them
function hard(x, z, pM, pC) {
  let h = 0; const edge = Math.max(ss(-1900, -2300, z), ss(-1950, -2350, x));
  const wp = peakW(x, z), dc = Math.hypot(x - 260, z + 1880);
  const ring = Math.max(ss(230, 420, dc) * ss(1100, 700, dc), edge);
  const m = Math.max(ring * (0.55 + 0.45 * ss(-0.2, 0.4, fbm(x / 600, z / 600, 2))), edge, 0.35 * ss(0.15, 0.6, fbm(x / 900 + 7, z / 900, 2)) * (1 - sandW(x, z)) * ss(700, 1300, Math.hypot(x, z)) * (1 - lakeW(x, z)));
  if (m > 0.01) h += m * (40 + 150 * ridged(x / 420, z / 420)) * (1 - pM * 0.85);
  // the Sand canyon rim: a ring of terraced sandstone cliffs around the dome valley
  const s = VSITES.sand, ds = Math.hypot(x - s.c[0], z - s.c[1]) + 30 * noise(x / 90, z / 90);
  const rim = ss(250, 285, ds) * ss(440, 360, ds); if (rim > 0) h += rim * (26 + 14 * ss(-0.2, 0.3, noise(x / 140, z / 140))) * (1 - pC);
  // mesas: flat-topped buttes with sheer sides (two terraces)
  const wm = mesaW(x, z); if (wm > 0.05) { const st = VSITES.stone, dv = Math.hypot(x - st.c[0], z - st.c[1]); const n = fbm(x / 230, z / 230, 3) + 0.25 * ss(260, 180, dv) * 0;
    h += wm * ss(185, 230, dv) * (ss(0.06, 0.1, n) * 17 + ss(0.3, 0.34, n) * 15 + ss(0.5, 0.53, n) * 10) * (1 - pC); }
  return h;
}
function villageFlat(x, z, h) {
  for (let i = 1; i < VIDS.length; i++) { const s = VSITES[VIDS[i]]; let dx = x - s.c[0], dz = z - s.c[1];
    if (VIDS[i] === 'mist') dx += 70; // the Mist village stands on the lake's west shore; its east side runs out over the water on stilts
    const d = Math.hypot(dx, dz); const R = VIDS[i] === 'mist' ? s.r * 0.72 : s.r; if (d > R + 90) continue;
    const k = 1 - ss(R, R + 90, d); h = lerp(h, s.base + 0.35 * noise(x / 40, z / 40), k); }
  return h;
}
// the ground before roads. pM: how much a road opens a valley through mountains here; pC: how much it cuts a pass through cliffs.
function preRoad(x, z, over) {
  let pM = over, pC = over; if (over === undefined) { const d = roadDist(x, z); pM = d > 100 ? 0 : 1 - ss(10, 100, d); pC = d > 30 ? 0 : 1 - ss(6, 26, d); }
  return villageFlat(x, z, soft(x, z) + hard(x, z, pM, pC));
}
function carveRivers(x, z, h) { if (!built) return h; const r = nearest(RB, x, z); if (r.d > 45) return h; const a = r.ln.p[r.i], b = r.ln.p[r.i + 1]; const w = lerp(a[2], b[2], r.t);
  const k = ss(0.55 * w, 1.5 * w + 4, r.d); return h * k + (-1.6 - 0.12 * w) * (1 - k); }
function roads(x, z, h) { if (!built) return h; const r = nearest(DB, x, z); if (r.d > 22) return h; const a = r.ln.p[r.i], b = r.ln.p[r.i + 1]; const pr = lerp(a[3], b[3], r.t), w = r.ln.w;
  const k = 1 - ss(w + 0.5, w + 11, r.d); return lerp(h, pr, k); }
// the world (outside the classic hub)
export function worldH(x, z) { return carveRivers(x, z, roads(x, z, spotFlat(x, z, preRoad(x, z), preRoad))); }
// Leaf city: a gentle flat floor inside the great wall (the hub ring + the Training Fields keep their own ground)
const LEAF_YARD = [-74, 34]; // v1.121 MAP FIX (rg) HOOK: the Training Fields yard (core/terrain.js LOC.district in the open world)
function leafFlat(x, z, h) { if (x < -380 || x > 70 || z < -125 || z > 125) return h; const inside = inPoly(LEAF_WALL, x, z); if (!inside) return h;
  const dw = polyDist(LEAF_WALL, x, z); const k = ss(2, 16, dw) * ss(44, 58, Math.hypot(x, z)) * ss(24, 34, Math.hypot(x - LEAF_YARD[0], z - LEAF_YARD[1])) * (1 - ss(46, 54, z) * ss(-95, -85, x) * ss(60, 50, x));
  if (k <= 0) return h; const t = 1.2 + 0.45 * Math.sin(x * 0.021 + 1) * Math.cos(z * 0.027) * ss(60, 110, Math.hypot(x - LEAF_YARD[0], z - LEAF_YARD[1])); return lerp(h, t, k); }
// The Guardian Plateau: the Guardian Cliff (classic hub, z 57..75, |x| < 87) is the north face of a forested plateau that rolls away
// south; the Kawa cuts a gorge through its east end. Starts inside the rock, so nothing in front of the cliff moves.
export function cliffPlateau(x, z) { const ax = Math.abs(x); if (z < 56 || z > 182 || ax > 124) return 0;
  const z0 = 59 + Math.max(0, ax - 78) * 1.4; const up = ss(z0, z0 + 6, z), down = ss(182, 98 + 14 * noise(x / 40, 3.1), z), side = ss(124, 84, ax);
  let k = up * down * side; if (k <= 0) return 0; const gorge = ss(7, 24, Math.abs(x - hubRiverX(z))); k *= gorge;
  const nearC = ss(112, 76, z) * ss(98, 84, ax); // over the cliff's own top: a grassy brow just above the rock, so only the carved face shows
  return k * (24.5 + 10.8 * nearC + (2.0 * noise(x / 23, z / 23) + 1.2 * noise(x / 9 + 4, z / 9)) * (1 - 0.7 * nearC)); }
// full analytic height anywhere
export function owHeight(x, z) {
  const e = Math.max(Math.abs(x), Math.abs(z)); let h;
  if (e < 150) h = hubH(x, z);
  else if (e < HUB_HALF) { const t = ss(150, HUB_HALF, e); h = lerp(hubH(x, z), worldH(x, z), t); }
  else h = worldH(x, z);
  h = leafFlat(x, z, h);
  if (z > 56 && z < 182) { const p = cliffPlateau(x, z); if (p > h) h = p; }
  return h;
}
// ---- the 5 m grid (lazy 40x40 blocks), triangulated like the mesh ----
const BN = 40, NB = Math.ceil(OW_HALF * 2 / (OW_STEP * BN)); const blocks = new Map();
export function gridClear() { blocks.clear(); }
export function gridBlock(bi, bj) { const k = bi * 1024 + bj; let b = blocks.get(k); if (b) return b; b = new Float32Array((BN + 1) * (BN + 1));
  const x0 = -OW_HALF + bi * BN * OW_STEP, z0 = -OW_HALF + bj * BN * OW_STEP; for (let j = 0; j <= BN; j++) for (let i = 0; i <= BN; i++) b[j * (BN + 1) + i] = owHeight(x0 + i * OW_STEP, z0 + j * OW_STEP); blocks.set(k, b); return b; }
export function gridH(x, z) { // grid vertex value
  const gx = Math.round((x + OW_HALF) / OW_STEP), gz = Math.round((z + OW_HALF) / OW_STEP); const bi = Math.min(NB - 1, Math.floor(gx / BN)), bj = Math.min(NB - 1, Math.floor(gz / BN));
  return gridBlock(bi, bj)[(gz - bj * BN) * (BN + 1) + (gx - bi * BN)]; }
export function owGround(x, z) { // piecewise-linear like the mesh (diagonal from (i,j+1) to (i+1,j), as THREE.PlaneGeometry splits)
  const fx = (x + OW_HALF) / OW_STEP, fz = (z + OW_HALF) / OW_STEP; let i = Math.floor(fx), j = Math.floor(fz); const NMAX = NB * BN - 1; if (i < 0) i = 0; if (j < 0) j = 0; if (i > NMAX) i = NMAX; if (j > NMAX) j = NMAX;
  const u = fx - i, v = fz - j; const bi = Math.floor(i / BN), bj = Math.floor(j / BN), b = gridBlock(bi, bj), li = i - bi * BN, lj = j - bj * BN, W = BN + 1;
  const h00 = b[lj * W + li], h10 = b[lj * W + li + 1], h01 = b[(lj + 1) * W + li], h11 = b[(lj + 1) * W + li + 1];
  return u + v <= 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v); }
export const OW_BLOCKS = NB;

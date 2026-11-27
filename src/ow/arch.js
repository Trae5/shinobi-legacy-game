// 1.2 OPEN WORLD architecture library (shared by every village builder through ctx.A). All parts are local to a GB transform.
import { shade, mix } from './kit.js';
export const PAL = {
  leaf: { wall: [0xf2e3c6, 0xeadbc0, 0xf5ecd8, 0xe6d2b0, 0xead7b4], roof: [0xc8462c, 0xb83a2a, 0x3f6b4a, 0x51627a, 0x8a4a2e, 0xd06a30], trim: 0x6b4527, stone: 0xb9b2a4 },
  sand: { wall: [0xe0bc84, 0xd8b277, 0xe8c995, 0xcfa56b, 0xe3c08d], roof: [0xc4935a, 0xb8824c, 0xd9ae74, 0x2fa3a0], trim: 0x8f6a3e, stone: 0xd2a46a },
  mist: { wall: [0xc9d2d6, 0xb8c4c9, 0xd6dcdf, 0xa9b7bd], roof: [0x3d5a73, 0x334d63, 0x4a6a84, 0x2e4456], trim: 0x4a4038, stone: 0x9aa6ab },
  cloud: { wall: [0xf2f3f5, 0xe6e9ee, 0xdfe4ea, 0xfafafa], roof: [0x5b7fa8, 0x4a6e96, 0x6d8fb8, 0x3f5f86], trim: 0x8a8f99, stone: 0x8a8f99 },
  stone: { wall: [0xb59a78, 0xa88c6a, 0xc0a585, 0x9a7f5f], roof: [0x7a5a3e, 0x8d6a48, 0x6a4c34, 0x9a7a52], trim: 0x5a4632, stone: 0x8d7b66 },
};
const WIN = 0x2c3442;
// windows on a wall face (local frame): along x from -w/2..w/2 at depth z, n per floor
function windows(gl, w, z, y0, fh, floors, n, face = 1) { for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; const y = y0 + f * fh + fh * 0.42;
  gl.quad([x - 0.45, y, z + face * 0.04], [x + 0.45, y, z + face * 0.04], [x + 0.45, y + 0.8, z + face * 0.04], [x - 0.45, y + 0.8, z + face * 0.04], WIN); } }
function sideWindows(gl, d, x, y0, fh, floors, n, face = 1) { for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) { const z = -d / 2 + (i + 0.5) * d / n; const y = y0 + f * fh + fh * 0.42;
  gl.quad([x + face * 0.04, y, z - 0.45], [x + face * 0.04, y, z + 0.45], [x + face * 0.04, y + 0.8, z + 0.45], [x + face * 0.04, y + 0.8, z - 0.45], WIN); } }
// A house/shop/apartment. Front faces local +z. o: { w, d, floors, fh, wall, roof, trim, kind: 'house'|'shop'|'apt'|'hall'|'adobe'|'stilt'|'rock', awn, tank, base }
export function building(g, gl, o) {
  const w = o.w, d = o.d, F = o.floors || 1, fh = o.fh || 3.1, wall = o.wall, roof = o.roof, trim = o.trim || 0x6b4527, base = o.base || 0, H = F * fh;
  g.box(0, base - 1.2, 0, w + 0.5, 1.6, d + 0.5, o.plinth || 0x9c9488); // plinth (sunk into slopes)
  if (o.kind === 'shop') { // open ground floor with a counter + awning, living floors above
    g.box(0, base + 0.4, -0.6, w - 0.3, fh - 0.4, d - 1.2, shade(wall, 0.92)); for (const sx of [-1, 1]) g.box(sx * (w / 2 - 0.25), base + 0.4, d / 2 - 0.4, 0.4, fh - 0.4, 0.4, trim);
    g.box(0, base + 0.4, d / 2 - 0.9, w - 1.2, 1.0, 0.6, shade(trim, 1.25)); g.box(0, base + fh - 0.1, 0, w + 0.2, 0.3, d + 0.2, trim);
    const aw = o.awn || 0xc8402a; g.frustum(0, base + fh - 0.9, d / 2 + 0.9, w + 0.4, 0.05, w + 0.4, 1.8, 0.05, aw, 0, true); for (let i = 0; i < Math.floor(w / 1.2); i++) g.box(-w / 2 + 0.6 + i * 1.2, base + fh - 1.05, d / 2 + 1.75, 0.55, 0.22, 0.06, i % 2 ? aw : 0xf4efe6);
    g.box(0, base + fh + 0.2, d / 2 + 0.05, Math.min(w - 1, 4.2), 0.9, 0.12, o.signC || 0x3a2418); gl.box(0, base + fh + 0.4, d / 2 + 0.12, Math.min(w - 1.6, 3.4), 0.5, 0.05, o.signT || 0xe8c070);
    for (const sx of [-1, 1]) { gl.cyl(sx * (w / 2 - 0.6), base + fh - 1.7, d / 2 + 1.4, 0.26, 0.26, 0.6, 0xe0503a, 8, true, true); }
    if (F > 1) { g.box(0, base + fh, 0, w, H - fh, d, wall); windows(gl, w, d / 2, base + fh, fh, F - 1, Math.max(1, Math.floor(w / 2.6))); g.box(0, base + fh + 0.2, d / 2 + 0.5, w, 0.12, 1.0, trim); g.box(0, base + fh + 0.3, d / 2 + 0.95, w, 0.8, 0.08, shade(trim, 1.2)); }
  } else if (o.kind === 'adobe') { g.box(0, base, 0, w, H, d, wall); for (let f = 1; f < F; f++) g.box(0, base + f * fh - 0.15, 0, w + 0.3, 0.3, d + 0.3, shade(wall, 0.9));
    for (let i = 0; i < 6; i++) g.box(-w / 2 + 0.4 + i * (w - 0.8) / 5, base + H - 0.3, d / 2 + 0.2, 0.18, 0.18, 0.5, 0x8f6a3e); windows(gl, w, d / 2, base, fh, F, Math.max(1, Math.floor(w / 3)));
    g.box(0, base + H, 0, w + 0.2, 0.5, d + 0.2, shade(wall, 0.93)); if (o.domeR) g.dome(0, base + H + 0.4, 0, o.domeR, roof, 10, 4, 0.8);
  } else { g.box(0, base, 0, w, H, d, wall);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(sx * (w / 2 - 0.12), base, sz * (d / 2 - 0.12), 0.34, H, 0.34, trim); // timber corner posts
    for (let f = 1; f < F; f++) { g.box(0, base + f * fh - 0.12, 0, w + 0.16, 0.24, d + 0.16, trim); if (o.kind !== 'apt') g.frustum(0, base + f * fh - 0.3, 0, w + 1.6, d + 1.6, w + 0.2, d + 0.2, 0.55, roof, 0, false); }
    windows(gl, w, d / 2, base, fh, F, Math.max(1, Math.floor(w / 2.6))); windows(gl, w, -d / 2, base, fh, F, Math.max(1, Math.floor(w / 3)), -1); sideWindows(gl, d, w / 2, base, fh, F, Math.max(1, Math.floor(d / 3.2))); sideWindows(gl, d, -w / 2, base, fh, F, Math.max(1, Math.floor(d / 3.2)), -1);
    g.box(0, base, d / 2 + 0.02, 1.3, 2.1, 0.08, shade(trim, 0.8)); // door
    if (o.kind === 'apt') { g.box(0, base + H, 0, w + 0.3, 0.6, d + 0.3, shade(wall, 0.9)); g.box(0, base + H + 0.6, d / 2, w + 0.3, 0.5, 0.2, shade(wall, 0.85)); g.box(0, base + H + 0.6, -d / 2, w + 0.3, 0.5, 0.2, shade(wall, 0.85));
      if (o.tank !== false) { const tx = w * 0.22, tz = -d * 0.15; for (const [a, b] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) g.box(tx + a, base + H + 0.6, tz + b, 0.15, 1.4, 0.15, 0x6b6f78); g.cyl(tx, base + H + 2.0, tz, 1.25, 1.25, 2.0, o.tankC || 0x8fa3b0, 10, true); g.cyl(tx, base + H + 4.0, tz, 1.3, 0.2, 0.5, shade(o.tankC || 0x8fa3b0, 0.85), 10, false); }
      g.box(-w * 0.25, base + H + 0.6, d * 0.2, 1.0, 0.7, 0.7, 0x9aa0a8); for (let f = 1; f < F; f++) { g.box(0, base + f * fh, d / 2 + 0.55, w * 0.6, 0.12, 1.1, shade(wall, 0.8)); g.box(0, base + f * fh + 0.1, d / 2 + 1.05, w * 0.6, 0.85, 0.08, trim); } }
    else if (o.roofType === 'gable') g.gable(0, base + H, 0, w + 1.4, d + 1.6, Math.max(1.8, w * 0.36), roof, Math.PI / 2);
    else if (o.roofType === 'tiered') { g.hip(0, base + H, 0, w + 2.2, d + 2.2, 2.4, roof); g.box(0, base + H + 1.2, 0, w * 0.55, 1.8, d * 0.55, wall); g.hip(0, base + H + 3.0, 0, w * 0.8, d * 0.8, 2.2, roof); }
    else if (o.roofType === 'dome') g.dome(0, base + H, 0, Math.min(w, d) * 0.62, roof, 12, 4, 0.75);
    else g.hip(0, base + H, 0, w + 1.6, d + 1.6, Math.max(1.6, Math.min(w, d) * 0.38), roof);
    if (o.lanterns) for (const sx of [-1, 1]) gl.cyl(sx * (w / 2 - 0.5), base + 2.0, d / 2 + 0.5, 0.22, 0.22, 0.5, 0xe0503a, 8, true, true);
  }
  return H;
}
// tall pagoda (n tiers)
export function pagoda(g, gl, o) { const n = o.tiers || 5, w0 = o.w || 9, roof = o.roof, wall = o.wall, trim = o.trim || 0x6b4527; let y = o.base || 0; g.box(0, y - 1.5, 0, w0 + 3, 2.1, w0 + 3, 0x9c9488); y += 0.6;
  for (let i = 0; i < n; i++) { const w = w0 * (1 - i * 0.12), h = i === 0 ? 4.2 : 3.0; g.box(0, y, 0, w, h, w, i % 2 ? wall : shade(wall, 0.95)); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(sx * (w / 2 - 0.15), y, sz * (w / 2 - 0.15), 0.35, h, 0.35, trim);
    windows(gl, w, w / 2, y, h, 1, 2); y += h; g.frustum(0, y - 0.2, 0, w + 3.4, w + 3.4, w * 0.75, w * 0.75, 1.3, roof, 0, true); y += 1.0; }
  g.cyl(0, y, 0, 0.18, 0.1, 6, 0xd9a43a, 6); for (let k = 0; k < 7; k++) g.cyl(0, y + 1 + k * 0.6, 0, 0.5 - k * 0.04, 0.5 - k * 0.04, 0.12, 0xd9a43a, 8); return y + 6; }
export function torii(g, x, z, ry, s = 1, col = 0xc8402a) { const c = Math.cos(ry), sn = Math.sin(ry); const P = (lx) => [x + lx * c, z - lx * sn];
  for (const sx of [-1, 1]) { const [px, pz] = P(sx * 2.2 * s); g.cyl(px, 0, pz, 0.28 * s, 0.24 * s, 5.2 * s, col, 8, true); }
  g.box(x, 5.0 * s, z, 6.4 * s, 0.45 * s, 0.55 * s, 0x2a2420, ry); g.box(x, 4.1 * s, z, 5.4 * s, 0.32 * s, 0.4 * s, col, ry); }
export function lanternPost(g, gl, x, z, y = 0, h = 2.6, c = 0xe8603a) { g.cyl(x, y, z, 0.09, 0.11, h, 0x3a2a20, 6, true); g.box(x, y + h, z, 0.55, 0.12, 0.55, 0x3a2a20); gl.box(x, y + h + 0.12, z, 0.42, 0.55, 0.42, c); g.frustum(x, y + h + 0.67, z, 0.7, 0.7, 0.1, 0.1, 0.3, 0x3a2a20); }
export function stoneLantern(g, gl, x, z, y = 0) { g.box(x, y, z, 0.9, 0.3, 0.9, 0x9a958a); g.cyl(x, y + 0.3, z, 0.18, 0.18, 1.0, 0xa8a398, 6); g.box(x, y + 1.3, z, 0.8, 0.2, 0.8, 0x9a958a); gl.box(x, y + 1.5, z, 0.5, 0.5, 0.5, 0xf0c070); g.frustum(x, y + 2.0, z, 1.1, 1.1, 0.2, 0.2, 0.5, 0x8f8a80); }
export function tree(g, x, z, y, s, crown = 0x4f8f3e, trunk = 0x6e4a2c, seed = 0) { g.cyl(x, y, z, 0.3 * s, 0.2 * s, 2.6 * s, trunk, 6, false); g.blob(x, y + 3.4 * s, z, 1.9 * s, crown, 0.85, seed); g.blob(x + 0.9 * s, y + 4.0 * s, z + 0.4 * s, 1.3 * s, shade(crown, 1.1), 0.85, seed + 1); }
export function blossom(g, x, z, y, s, seed = 0) { tree(g, x, z, y, s, seed % 2 ? 0xf3a6c3 : 0xf7bfd3, 0x5a3a2a, seed); }

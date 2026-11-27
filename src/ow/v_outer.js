// 1.2 OPEN WORLD · Mist, Cloud and Stone (lazy, bundled with the world chunk). A solid first pass for each: a perimeter, streets,
// street-front buildings in the village's own style, and one signature landmark. Later workers extend these builders.
import { setup } from './vcommon.js';
const bear = (S, x, z) => Math.atan2(z - S.cz, x - S.cx);
export function mistWorld(ctx) {
  const { A, shade } = ctx; const S = setup(ctx); const P = A.PAL.mist; const { rnd, pick } = S; const R = ctx.site.r;
  const gE = bear(S, 1490, 500), gC = bear(S, 1665, 365); const SHORE = 62; // local x beyond which the lake begins
  S.reserve(0, 0, 22);
  // sea wall + palisade on the landward side, open to the lake
  const gates = [{ a: gE, w: 7 }, { a: gC, w: 7 }];
  S.ringWall(R, 9, 2.6, gates, (g, gl, y, len, k, a) => { if (Math.cos(a) * R > SHORE - 14) return; g.box(0, y - 2, 0, 2.6, 11, len, k % 2 ? 0x8f9ba1 : 0x87939a); g.box(0, y + 8.6, 0, 3.2, 0.5, len + 0.05, 0x4a4038); g.gable(0, y + 9.1, 0, 3.6, len + 0.1, 1.1, 0x3d5a73); });
  for (const gt of gates) { const lx = Math.cos(gt.a) * R, lz = Math.sin(gt.a) * R, y = S.y(lx, lz); const g = S.g(lx, lz, -gt.a); for (const s of [-1, 1]) { g.box(0, y - 1, s * 9, 5, 14, 4, 0x7d898f); g.hip(0, y + 13, s * 9, 6.4, 5.4, 2.2, 0x334d63); S.col(lx + Math.sin(gt.a) * -s * 9, lz + Math.cos(gt.a) * s * 9, { hw: 2.6, hd: 2.2, rot: -gt.a }); }
    g.box(0, y + 10, 0, 4, 2.2, 14, 0x4a4038); g.hip(0, y + 12.2, 0, 6, 16, 2.4, 0x334d63); }
  // the Fog Lighthouse on the point
  { const lx = SHORE + 26, lz = -10, y = ctx.D.TER.WATER_Y; const g = S.g(lx, lz), gl = S.gl(lx, lz); g.cyl(0, y - 3, 0, 9, 8, 5, 0x7d898f, 14, true); g.cyl(0, y + 2, 0, 4.6, 3.4, 30, 0xd6dcdf, 12, true); for (const hy of [10, 18, 26]) g.cyl(0, y + 2 + hy, 0, 4.4 - hy * 0.04, 4.4 - hy * 0.04, 1.2, 0x3d5a73, 12, true);
    g.cyl(0, y + 32, 0, 4.4, 4.4, 0.6, 0x4a4038, 12, true); gl.cyl(0, y + 32.6, 0, 2.4, 2.4, 3.2, 0xbfe8ff, 10, true); g.cyl(0, y + 35.8, 0, 3.4, 0.4, 3.0, 0x334d63, 10, false);
    ctx.pad(S.cx + lx, S.cz + lz, { x: S.cx + lx, z: S.cz + lz, r: 9, top: y + 2 }); S.col(lx, lz, { r: 4.8 }); S.reserve(lx, lz, 12);
    const pier = S.g(SHORE - 4, -10, 0); const py = 0.35; pier.box(16, py, 0, 32, 0.4, 4.6, 0x7a6248); for (let k = 0; k < 9; k++) for (const s of [-1, 1]) pier.box(k * 4, -3, s * 2.1, 0.4, py + 3.3, 0.4, 0x5e4a38);
    ctx.pad(S.cx + SHORE + 12, S.cz - 10, { deck: true, x: S.cx + SHORE + 12, z: S.cz - 10, hw: 16, hd: 2.3, rot: Math.PI / 2, y0: py + 0.4, y1: py + 0.4 }); }
  // stilt houses on piers along the shore
  for (let k = 0; k < 14; k++) { const lz = -150 + k * 22 + rnd() * 6; if (Math.abs(lz + 10) < 12) continue; const ext = Math.sqrt(Math.max(0, R * R - lz * lz)); if (SHORE + 6 > ext + 40) continue; const lx = SHORE + 10 + rnd() * 6;
    const g = S.g(lx, lz, Math.PI / 2), gl = S.gl(lx, lz, Math.PI / 2); const py = 0.6, w = 8 + rnd() * 3, d = 7 + rnd() * 2; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(a * (w / 2 - 0.4), -3.5, b * (d / 2 - 0.4), 0.45, py + 3.5, 0.45, 0x5e4a38);
    { const r = Math.hypot(w, d) / 2 + 1.1 + 1.5; if (Math.abs(lz) < 3.5 + r || [60, 110].some(rr => Math.abs(Math.hypot(lx, lz) - rr) < 2.9 + r)) continue; } // v1.121 MAP FIX (rg) HOOK: setback, no stilt house on the ring roads or the lake street
    g.box(0, py, 0, w + 2, 0.35, d + 2, 0x7a6248); A.building(g, gl, { kind: 'house', w, d, floors: 1 + (rnd() < 0.4 ? 1 : 0), fh: 3, wall: pick(P.wall), roof: pick(P.roof), trim: P.trim, base: py + 0.35, roofType: 'gable', plinth: 0x7a6248, lanterns: true });
    const walk = S.g(SHORE - 6, lz, 0); walk.box(8, 0.5, 0, 16, 0.3, 2.4, 0x7a6248); ctx.pad(S.cx + SHORE + 2, S.cz + lz, { deck: true, x: S.cx + SHORE + 2, z: S.cz + lz, hw: 9, hd: 1.2, rot: Math.PI / 2, y0: 0.8, y1: 0.8 });
    ctx.pad(S.cx + lx, S.cz + lz, { deck: true, x: S.cx + lx, z: S.cz + lz, hw: w / 2 + 1, hd: d / 2 + 1, rot: 0, y0: py + 0.35, y1: py + 0.35 }); S.col(lx, lz, { hw: d / 2 + 0.2, hd: w / 2 + 0.2 }); }
  // streets + houses on land
  const onSt = S.streets([gE, gC, Math.PI, -Math.PI / 2, Math.PI / 2, Math.PI * 0.75, -Math.PI * 0.75, 0], [60, 110], 3.0, 0xa4aaa4, 0x7d858a, 24, R - 8);
  const inside = (lx, lz, r) => Math.hypot(lx, lz) < R - 10 - r && Math.hypot(lx, lz) > 24 + r && lx < SHORE - 6 - r && S.y(lx, lz) > 0.4;
  const n = S.fillStreets(onSt, inside, (lx, lz, yaw, w, d) => { const y = S.y(lx, lz), g = S.g(lx, lz, yaw), gl = S.gl(lx, lz, yaw);
    const o = { kind: rnd() < 0.2 ? 'shop' : rnd() < 0.2 ? 'apt' : 'house', w, d, floors: 1 + Math.floor(rnd() * 2), fh: 3.1, wall: pick(P.wall), roof: pick(P.roof), trim: P.trim, base: y, roofType: 'gable', awn: pick([0x3d5a73, 0x6a8a8a, 0x8a3a3a]), tankC: 0x9aa6ab };
    if (o.kind === 'apt') o.floors = 3 + Math.floor(rnd() * 2); A.building(g, gl, o); S.col(lx, lz, { hw: w / 2 + 0.25, hd: d / 2 + 0.25, rot: yaw }); return Math.max(w, d) * 0.6; });
  // the Mizukage hall (centre)
  { const g = S.g(0, 0, -Math.PI / 2), gl = S.gl(0, 0, -Math.PI / 2), y = S.y(0, 0); A.building(g, gl, { kind: 'hall', w: 18, d: 14, floors: 3, fh: 3.8, wall: 0xd6dcdf, roof: 0x334d63, trim: 0x4a4038, base: y, roofType: 'tiered', lanterns: true }); S.col(0, 0, { hw: 9.3, hd: 7.3, rot: -Math.PI / 2 }); }
  for (let k = 0; k < 160; k++) { const lx = (rnd() - 0.5) * 2 * R, lz = (rnd() - 0.5) * 2 * R; if (!inside(lx, lz, 1) || !S.free(lx, lz, 2) || onSt(lx, lz, 2)) continue; A.tree(ctx.gb(S.cx + lx, S.cz + lz).at(0, 0, 0), S.cx + lx, S.cz + lz, S.y(lx, lz), 1 + rnd() * 0.4, pick([0x5f8a6a, 0x6f9a7a, 0x557a60]), 0x5a4a3a, k); S.col(lx, lz, { r: 0.4 }); S.reserve(lx, lz, 3); }
  ctx.info = { buildings: n + 14, landmark: 'Fog Lighthouse + stilt piers' }; return ctx.info;
}
export function cloudWorld(ctx) {
  const { A, shade } = ctx; const S = setup(ctx); const P = A.PAL.cloud; const { rnd, pick } = S; const R = ctx.site.r - 10;
  const gN = bear(S, 255, -1690), gE = bear(S, 440, -1880), gW = bear(S, 80, -1880); const gates = [{ a: gN, w: 7 }, { a: gE, w: 7 }, { a: gW, w: 7 }];
  S.reserve(0, 0, 30);
  S.ringWall(R, 8, 3, gates, (g, gl, y, len, k) => { g.box(0, y - 3, 0, 3, 11, len, 0xe6e9ee); g.box(0, y + 7.6, 0, 3.6, 0.6, len + 0.05, 0x5b7fa8); if (k % 4 === 0) { g.box(0, y + 8.2, 0, 1.2, 4, 1.2, 0x8a8f99); g.cyl(0, y + 12.2, 0, 0.12, 0.05, 3, 0xd9a43a, 5); } });
  // the Thunder Spire: a white tower in drum tiers with blue domes, lightning rods and a gold ring
  { const y = S.y(0, 0), g = S.g(0, 0), gl = S.gl(0, 0); let yy = y; const tiers = [[16, 9], [12.5, 8], [9.5, 8], [7, 7], [5, 6]];
    g.cyl(0, y - 2, 0, 20, 19, 2.6, 0xd6d9df, 24, true); for (const [r, h] of tiers) { g.cyl(0, yy, 0, r, r * 0.97, h, 0xf4f5f7, 20, true); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; gl.box(Math.cos(a) * (r - 0.02), yy + h * 0.45, Math.sin(a) * (r - 0.02), 0.08, 1.1, 1.0, 0x2c3442, -a); }
      g.cyl(0, yy + h, 0, r + 1.2, r + 1.2, 0.7, 0x5b7fa8, 20, true); yy += h + 0.7; }
    g.dome(0, yy, 0, 5, 0x4a6e96, 14, 5, 1.0); g.cyl(0, yy + 5, 0, 0.3, 0.1, 9, 0xd9a43a, 6); g.cyl(0, yy + 9.5, 0, 1.6, 1.6, 0.35, 0xd9a43a, 14, true); S.col(0, 0, { r: 16.4 }); }
  // terraces of white houses on radial streets
  const onSt = S.streets([gN, gE, gW, Math.PI / 2, Math.PI / 2 + 0.9, Math.PI / 2 - 0.9, 0, Math.PI], [52, 95, 135], 3.0, 0xc9ccd2, 0x9aa0a8, 22, R - 6);
  const inside = (lx, lz, r) => { const d = Math.hypot(lx, lz); return d > 24 + r && d < R - 8 - r && Math.abs(S.y(lx, lz) - ctx.site.base) < 3; };
  const n = S.fillStreets(onSt, inside, (lx, lz, yaw, w, d) => { const y = S.y(lx, lz), g = S.g(lx, lz, yaw), gl = S.gl(lx, lz, yaw); const F = 1 + Math.floor(rnd() * 3);
    const o = { kind: rnd() < 0.15 ? 'shop' : rnd() < 0.3 ? 'apt' : 'house', w, d, floors: F, fh: 3.2, wall: pick(P.wall), roof: pick(P.roof), trim: P.trim, base: y, roofType: rnd() < 0.5 ? 'dome' : 'hip', awn: pick([0x5b7fa8, 0xd9a43a]), tankC: 0x9aa0a8, plinth: 0xb8bcc4 };
    if (o.kind === 'apt') o.floors = 3 + Math.floor(rnd() * 3); A.building(g, gl, o); if (rnd() < 0.3) g.cyl(w * 0.3, y + o.floors * 3.2 + 1, 0, 0.08, 0.04, 4, 0xd9a43a, 4); S.col(lx, lz, { hw: w / 2 + 0.25, hd: d / 2 + 0.25, rot: yaw }); return Math.max(w, d) * 0.6; });
  // cloud wisps resting on the peaks around the village
  { const g = new ctx.GB(); for (let k = 0; k < 26; k++) { const a = rnd() * Math.PI * 2, r = R + 40 + rnd() * 160; const x = S.cx + Math.cos(a) * r, z = S.cz + Math.sin(a) * r; const y = Math.max(ctx.h(x, z), ctx.site.base) + 18 + rnd() * 26; for (let m = 0; m < 4; m++) g.blob(x + m * 9, y + rnd() * 3, z + rnd() * 6, 7 + rnd() * 6, 0xffffff, 0.45, k * 5 + m, 0.12); }
    const m = new ctx.T.Mesh(g.geometry(), ctx.D.toon(0xffffff, { vertexColors: true, transparent: true, opacity: 0.86 })); ctx.world.landmark(m, S.cx, S.cz); }
  ctx.info = { buildings: n, landmark: 'Thunder Spire' }; return ctx.info;
}
export function stoneWorld(ctx) {
  const { A, shade } = ctx; const S = setup(ctx); const P = A.PAL.stone; const { rnd, pick } = S; const R = ctx.site.r - 8;
  const gates = [[-1600, -1030], [-1580, -1120], [-1770, -935], [-1600, -1260]].map(([x, z]) => ({ a: bear(S, x, z), w: 7 }));
  S.reserve(0, 0, 28);
  // a rampart of huge rough-cut blocks
  S.ringWall(R, 10, 4.4, gates, (g, gl, y, len, k) => { const hh = 10 + (k % 3) * 1.2; g.box(0, y - 3, 0, 4.4, hh + 3, len, k % 2 ? 0x9a7f5f : 0x8d7357); g.box(0, y + hh, 0, 4.8, 0.7, len * 0.7, 0x7a6248); for (let m = 0; m < 3; m++) g.box(0, y + 1.5 + m * 3.3, 0, 4.6, 0.25, len + 0.02, 0x7a6248); }, 6);
  // the Great Rock Tower: a stack of offset stone blocks with walkways and a bridge to a twin spire
  { const y = S.y(0, 0), g = S.g(0, 0), gl = S.gl(0, 0); let yy = y; const blocks = [[22, 10, 0], [17, 9, 0.3], [14, 9, -0.2], [11, 8, 0.45], [8, 7, 0.1]];
    for (const [w, h, r] of blocks) { g.box(0, yy, 0, w, h, w * 0.85, 0xa88c6a, r); g.box(0, yy + h - 0.6, 0, w + 1.2, 0.6, w * 0.85 + 1.2, 0x7a5a3e, r); for (let k = -1; k <= 1; k++) gl.box(k * w * 0.28, yy + h * 0.45, w * 0.425 + 0.06, 1.4, 1.6, 0.1, 0x2c3442, r); yy += h; }
    g.frustum(0, yy, 0, 6, 6, 1, 1, 7, 0x8d6a48); g.at(S.cx + 28, 0, S.cz + 6); g.box(0, y, 0, 9, 34, 9, 0x9a7f5f, 0.2); g.box(0, y + 34, 0, 10.5, 0.8, 10.5, 0x7a5a3e, 0.2); g.frustum(0, y + 34.8, 0, 7, 7, 1, 1, 5, 0x8d6a48, 0.2);
    g.at(S.cx, 0, S.cz); g.box(16, y + 26, 3, 18, 0.6, 3, 0x6a4c34, -0.2); S.col(0, 0, { hw: 11.2, hd: 9.6 }); S.col(28, 6, { hw: 4.8, hd: 4.8, rot: 0.2 }); S.reserve(28, 6, 9); }
  const onSt = S.streets(gates.map(g => g.a).concat([Math.PI / 2, 0, Math.PI]), [56, 100, 140], 3.2, 0xb59a78, 0x8d7b66, 24, R - 6);
  const inside = (lx, lz, r) => { const d = Math.hypot(lx, lz); return d > 26 + r && d < R - 9 - r && Math.abs(S.y(lx, lz) - ctx.site.base) < 3; };
  const n = S.fillStreets(onSt, inside, (lx, lz, yaw, w, d) => { const y = S.y(lx, lz), g = S.g(lx, lz, yaw), gl = S.gl(lx, lz, yaw);
    const o = { kind: rnd() < 0.18 ? 'shop' : 'adobe', w, d, floors: 1 + Math.floor(rnd() * 3), fh: 3.2, wall: pick(P.wall), roof: pick(P.roof), trim: P.trim, base: y, plinth: 0x7a6248, awn: pick([0x8a3a2a, 0x6a7a3a, 0xc08a3a]) };
    A.building(g, gl, o); if (o.kind === 'adobe' && rnd() < 0.35) { g.box(-w * 0.2, y + o.floors * 3.2 + 0.5, 0, w * 0.5, 2.6, d * 0.6, shade(o.wall, 0.92)); } S.col(lx, lz, { hw: w / 2 + 0.25, hd: d / 2 + 0.25, rot: yaw }); return Math.max(w, d) * 0.6; });
  for (let k = 0; k < 60; k++) { const lx = (rnd() - 0.5) * 2 * R, lz = (rnd() - 0.5) * 2 * R; if (!inside(lx, lz, 1.5) || !S.free(lx, lz, 2) || onSt(lx, lz, 2)) continue; const g = ctx.gb(S.cx + lx, S.cz + lz).at(0, 0, 0); g.blob(S.cx + lx, S.y(lx, lz) + 0.4, S.cz + lz, 0.9 + rnd() * 1.3, 0xa86e4a, 0.7, k, 0.3); S.col(lx, lz, { r: 1.1 }); S.reserve(lx, lz, 2.5); }
  ctx.info = { buildings: n, landmark: 'Great Rock Tower' }; return ctx.info;
}

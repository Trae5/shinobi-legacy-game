// v1.120.24g BLEACH WORLD map builders: every zone's buildings, landmarks, roads, trees and colliders, from seeded randomness
// (the same world on every device). Coordinates come from logic.js (SPOTS / zone constants), so later systems find what is drawn.
import { SS, SS_R, SS_H, RK_R, KK, LN, LN_R, GATE, PASS_Z, QC, QC_R, QC_H, riverX, zoneAt, dSS, dQC, SPOTS, BW_HALF } from './logic.js';
import { rng } from './kit.js';
const C = { white: 0xf3f1ea, cap: 0x323a50, slate: 0x3a4152, wood: 0x7a5a3a, dwood: 0x4a3324, straw: 0xc2a468, stone: 0xd9d4c6, pink: 0xf2a7c3, pine: 0x3f6b3a,
  pine2: 0x4f7d40, trunk: 0x5a4030, asph: 0x3b3d43, dash: 0xe8e4d4, concrete: 0xa9a7a1, quartz: 0xe7edf5, quartz2: 0xcdd9e8, qstone: 0xdfe5ec, qblue: 0x8fb8e8, dirt: 0x9b8158 };
const HOUSE = [0xefe6d2, 0xd9e4ea, 0xf0d2c2, 0xe8e8e8, 0xd8d0b8, 0xc9d8c4, 0xf2e2b0];
const ROOFC = [0x3c4a66, 0x7a3b33, 0x55585e, 0x2f5b52, 0x6b4a3a];
export function buildZones(K, gy, label) {
  const r = rng(20261112);
  // ---------- roads (dirt ribbons, subdivided to follow the ground) ----------
  const road = (pts, w = 8, col = C.dirt) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 10)); for (let k = 0; k < n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); } out.push(pts[pts.length - 1]); K.ribbon(out, w, col, gy, 0.12); };
  const roads = [
    [[0, SS[1] + SS_R + 4], [0, 20]], [[0, 100], [300, 320], [KK.x0, 560]], [[0, 100], [-300, 330], [-620, 620], [-900, 860]],
    [[KK.x0, PASS_Z], [190, PASS_Z], [-190, PASS_Z], [-520, 1120], [-900, 1050]], [[-SS_R - 4, SS[1]], [-RK_R, SS[1]], [-1300, -1400], [-1420, -1500]],
  ];
  for (const p of roads) road(p);
  // Rukongai radial roads (8)
  const rad = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; if (Math.sin(a) > 0.6) { rad.push(null); continue; } const pts = []; for (let d = SS_R + 6; d <= RK_R; d += 12) { const x = SS[0] + Math.cos(a) * d, z = SS[1] + Math.sin(a) * d; if (Math.abs(x) > BW_HALF - 340 || Math.abs(z) > BW_HALF - 340) break; pts.push([x, z]); } rad.push(a); if (pts.length > 1) road(pts, 9); }
  // ---------- trees ----------
  const pine = (x, z, s = 1) => { const y = gy(x, z); K.cyl(x, y - 0.5, z, 0.45 * s, 0.35 * s, 3.5 * s, C.trunk, 4, false); K.cyl(x, y + 2.4 * s, z, 3.2 * s, 0, 6 * s, r() < 0.5 ? C.pine : C.pine2, 6, false); K.cyl(x, y + 5.6 * s, z, 2.3 * s, 0, 4.6 * s, C.pine2, 6, false); K.colCirc(x, z, 0.6 * s, y - 1, y + 12 * s); };
  const blossom = (x, z, s = 1) => { const y = gy(x, z); K.cyl(x, y - 0.3, z, 0.4 * s, 0.3 * s, 3.6 * s, C.dwood, 5, false); K.dome(x, y + 2.6 * s, z, 3.1 * s, r() < 0.5 ? C.pink : 0xf6bfd2, 2.2, 7, 4); K.colCirc(x, z, 0.5 * s, y - 1, y + 7 * s); };
  const quartzTree = (x, z, s = 1) => { const y = gy(x, z); const h = (7 + r() * 7) * s; const top = [x + (r() - 0.5) * 1.5 * s, y + h, z + (r() - 0.5) * 1.5 * s];
    K.spike([x, y - 0.5, z], top, 0.55 * s, C.quartz); const nb = 3 + Math.floor(r() * 3);
    for (let i = 0; i < nb; i++) { const a = r() * 6.28, f = 0.45 + r() * 0.45; const p = [x + (top[0] - x) * f, y + h * f, z + (top[2] - z) * f]; const L2 = (3 + r() * 4) * s;
      const q = [p[0] + Math.cos(a) * L2, p[1] + L2 * (0.4 + r() * 0.6), p[2] + Math.sin(a) * L2]; K.spike(p, q, 0.28 * s, i % 2 ? C.quartz2 : C.quartz); K.spike(q, [q[0] + Math.cos(a) * 1.2 * s, q[1] + 1.6 * s, q[2] + Math.sin(a) * 1.2 * s], 0.32 * s, 0xf7fbff); }
    K.colCirc(x, z, 0.7 * s, y - 1, y + h); };
  // ===================== SOUL SOCIETY: SEIREITEI =====================
  const [sx, sz] = SS, sy = SS_H;
  { // the great white wall, four gates
    const N = 128, gates = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
    for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * Math.PI * 2; if (gates.some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.035)) continue;
      const x = sx + Math.cos(a) * SS_R, z = sz + Math.sin(a) * SS_R, rr = -a - Math.PI / 2, seg = 2 * Math.PI * SS_R / N + 0.6;
      K.box(x, sy - 6, z, seg, 46, 6, C.white, rr).box(x, sy + 40, z, seg + 0.2, 1.6, 8, C.cap, rr); K.colBox(x, z, seg / 2, 3, rr, sy - 8, sy + 42, 1); }
    gates.forEach((g, gi) => { const x = sx + Math.cos(g) * SS_R, z = sz + Math.sin(g) * SS_R, rr = -g - Math.PI / 2;
      for (const s of [-1, 1]) { const px = x + Math.cos(rr) * 17 * s, pz = z - Math.sin(rr) * 17 * s; K.box(px, sy - 4, pz, 6, 52, 9, 0xe9e5da, rr, 'L'); K.colBox(px, pz, 3, 4.5, rr, sy - 6, sy + 48, 1); }
      K.box(x, sy + 34, z, 40, 6, 10, C.dwood, rr, 'L').hip(x, sy + 40, z, 46, 7, 16, C.slate, rr, 'L');
      label(['North Gate', 'East Gate', 'South Gate', 'West Gate'][[3, 0, 1, 2][gi]] + ' · Seireitei', x, sy + 52, z, '#f2efe6'); });
  }
  // v1.123.1t watchtowers on the inside of the great wall (spec: "guard towers, watchtowers overlooking the city"): 16, skipping the four gates
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * Math.PI * 2; if ([0, Math.PI / 2, Math.PI, -Math.PI / 2].some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.2)) continue;
    const tx = sx + Math.cos(a) * (SS_R - 13), tz = sz + Math.sin(a) * (SS_R - 13), rr = -a - Math.PI / 2;
    K.box(tx, sy - 2, tz, 12, 42, 12, 0xe9e5da, rr).box(tx, sy + 40, tz, 16, 1.2, 16, C.dwood, rr).box(tx, sy + 41.2, tz, 14, 4.2, 14, 0xf3f1ea, rr).box(tx, sy + 42.4, tz, 14.2, 1.6, 14.2, 0x2a2f3a, rr).hip(tx, sy + 45.4, tz, 19, 6, 19, C.slate, rr);
    for (let k = 0; k < 3; k++) K.box(tx, sy + 8 + k * 11, tz, 12.3, 1.1, 12.3, C.cap, rr);
    K.colBox(tx, tz, 6, 6, rr, sy - 3, sy + 51); }
  // avenues from the gates to the central plaza
  const av = (x0, z0, x1, z1) => { const pts = []; const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 12); for (let k = 0; k <= n; k++) pts.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]); K.ribbon(pts, 22, 0xe6dfcd, gy, 0.08); };
  av(sx, sz - SS_R, sx, sz + SS_R); av(sx - SS_R, sz, sx + SS_R, sz);
  // central command: plaza + the white tower
  K.cyl(sx, sy - 1, sz, 100, 100, 1.15, 0xcfc8b6, 40);
  K.box(sx, sy, sz, 64, 6, 64, 0xe7e2d6, 0, 'L').box(sx, sy + 6, sz, 50, 4, 50, C.cap, 0, 'L'); K.colBox(sx, sz, 32, 32, 0, sy - 2, sy + 6.05, 1);
  K.cyl(sx, sy + 6, sz, 16, 12, 40, C.white, 12, true, 'L').cyl(sx, sy + 46, sz, 13.5, 13.5, 3, C.cap, 12, true, 'L').cyl(sx, sy + 49, sz, 11, 8, 92, C.white, 12, true, 'L')
    .cyl(sx, sy + 141, sz, 10, 10, 3, C.cap, 12, true, 'L').cyl(sx, sy + 144, sz, 8.5, 0, 26, 0xe8e4da, 12, false, 'L');
  K.colCirc(sx, sz, 16.5, sy, sy + 170);
  for (const [dx, dz] of [[-48, 0], [48, 0], [0, -48], [0, 48]]) { K.cyl(sx + dx, sy, sz + dz, 2, 2, 14, 0xe9e5da, 8).box(sx + dx, sy + 14, sz + dz, 6, 1.2, 6, C.cap); K.colCirc(sx + dx, sz + dz, 2.2, sy - 1, sy + 16); }
  label('Central Command', sx, sy + 70, sz + 18, '#f2efe6');
  // Execution Hill: the giant frame on the mesa
  { const hx = SPOTS.ss_sokyoku.x, hz = SPOTS.ss_sokyoku.z, hy = gy(hx, hz); for (const s of [-1, 1]) { K.box(hx + 16 * s, hy - 1, hz, 4.5, 58, 4.5, 0x3a2a20, 0, 'L'); K.colBox(hx + 16 * s, hz, 2.3, 2.3, 0, hy - 2, hy + 58, 1); }
    K.box(hx, hy + 50, hz, 42, 4, 5, 0x3a2a20, 0, 'L').box(hx, hy + 38, hz, 34, 2.5, 3.5, 0x6a4a30, 0, 'L'); label('Execution Hill', hx, hy + 64, hz, '#f2efe6'); }
  // compounds (division barracks) on a 64 m grid
  const DIV = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th', '13th'];
  const divAt = []; for (let i = 0; i < 13; i++) { const a = -Math.PI / 2 + (i + 0.5) / 13 * Math.PI * 2; divAt.push([sx + Math.cos(a) * 330, sz + Math.sin(a) * 330]); }
  const spare = ['ss_training', 'ss_academy', 'ss_prison'].map(k => SPOTS[k]);
  const compound = (cx, cz, w, d, big, name) => {
    const y = sy; const wh = 3.2, t = 1; // perimeter wall with a gap facing the nearest avenue
    const gapS = Math.abs(cx - sx) > Math.abs(cz - sz) ? (cx > sx ? 'w' : 'e') : (cz > sz ? 'n' : 's');
    const side = (x, z, sxx, szz, k) => { if (k === gapS) { const along = sxx > szz; const L2 = (along ? sxx : szz) / 2 - 4; for (const s of [-1, 1]) { const ox = along ? s * (L2 / 2 + 4) : 0, oz = along ? 0 : s * (L2 / 2 + 4); K.box(x + ox, y - 1, z + oz, along ? L2 : t, wh + 1, along ? t : L2, C.white).box(x + ox, y + wh, z + oz, along ? L2 + 0.4 : t + 0.8, 0.5, along ? t + 0.8 : L2 + 0.4, C.cap); K.colBox(x + ox, z + oz, (along ? L2 : t) / 2, (along ? t : L2) / 2, 0, y - 2, y + wh + 0.5); } return; }
      K.box(x, y - 1, z, sxx, wh + 1, szz, C.white).box(x, y + wh, z, sxx + 0.8, 0.5, szz + 0.8, C.cap); K.colBox(x, z, sxx / 2, szz / 2, 0, y - 2, y + wh + 0.5); };
    side(cx, cz - d / 2, w, t, 'n'); side(cx, cz + d / 2, w, t, 's'); side(cx - w / 2, cz, t, d, 'w'); side(cx + w / 2, cz, t, d, 'e');
    const hw = w * (big ? 0.62 : 0.5), hd = d * (big ? 0.42 : 0.36), hh = big ? 9 : 6.5; const body = r() < 0.5 ? C.white : 0xece6d6;
    K.box(cx, y - 0.5, cz, hw, hh + 0.5, hd, body).box(cx, y + hh, cz, hw + 3, 0.5, hd + 3, C.dwood).hip(cx, y + hh + 0.5, cz, hw + 3.4, big ? 5 : 4, hd + 3.4, C.slate);
    if (big) K.box(cx, y + hh + 2.6, cz, hw * 0.7, 3, hd * 0.6, body).hip(cx, y + hh + 5.6, cz, hw * 0.7 + 2.4, 3.6, hd * 0.6 + 2.4, C.slate);
    K.colBox(cx, cz, hw / 2, hd / 2, 0, y - 1, y + hh + 6, 1);
    if (!big && r() < 0.7) { const ox = (r() < 0.5 ? -1 : 1) * w * 0.3, oz = d * 0.3; K.box(cx + ox, y - 0.5, cz + oz, 9, 4.5, 6, body).hip(cx + ox, y + 4, cz + oz, 11, 2.6, 8, C.slate); K.colBox(cx + ox, cz + oz, 4.5, 3, 0, y - 1, y + 7); }
    if (big) { K.cyl(cx + w / 2 - 4, y, cz + d / 2 - 4, 0.25, 0.25, 12, 0x2a2a2a, 4, false); label(name, cx, y + hh + 13, cz, '#ffffff'); }
  };

  // v1.123.1t GOTEI 13 HEADQUARTERS (Trae's Bleach World Expansion spec, Nov 12 12:57 AM: "each division should have its own recognizable architectural
  // identity while maintaining the same overall aesthetic"): every division compound gets its colour (banners, roof ridge, gate lanterns), a roofed
  // gatehouse with its number, and one signature building in the back court. Same white walls + slate roofs as the rest of Seireitei.
  const DCOL = [0x9a2b2b, 0x1f2430, 0x9aa3b0, 0x4fae6a, 0xd06a2a, 0x6a4a9a, 0x8a6a3a, 0xe28ab0, 0x3a5a8a, 0x7fd0e8, 0xc0a040, 0x5a3a7a, 0x2f7f9f];
  const divHQ = (di, cx, cz) => {
    const y = sy, col = DCOL[di], w = 54, d = 54;
    const gapS = Math.abs(cx - sx) > Math.abs(cz - sz) ? (cx > sx ? 'w' : 'e') : (cz > sz ? 'n' : 's');
    // local frame: f = unit vector from the centre toward the gate side, s = sideways
    const f = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[gapS], sv = [-f[1], f[0]], rr = Math.atan2(f[0], f[1]);
    const at = (a, b) => [cx + f[0] * a + sv[0] * b, cz + f[1] * a + sv[1] * b];
    // gatehouse over the wall gap: two posts, a beam, a little hip roof, the number board, two lanterns
    { const [gx, gz] = at(d / 2, 0); for (const s of [-1, 1]) { const [px, pz] = at(d / 2, s * 4.6); K.box(px, y - 1, pz, 1.4, 7.2, 1.4, C.dwood); K.colBox(px, pz, 0.7, 0.7, 0, y - 1, y + 6); const [lx, lz] = at(d / 2 + 2.2, s * 6); K.cyl(lx, y - 0.5, lz, 0.18, 0.18, 2.4, 0x2a2a2a, 4, false).box(lx, y + 1.9, lz, 0.9, 1.1, 0.9, col); }
      K.box(gx, y + 6.2, gz, 11.5, 0.9, 1.6, C.dwood, rr).hip(gx, y + 7.1, gz, 13, 2.2, 4.4, C.slate, rr).box(gx, y + 4.4, gz, 4.4, 1.4, 0.3, col, rr);
      const [bx, bz] = at(d / 2 + 0.25, 0); K.box(bx, y + 4.7, bz, 2.4, 0.8, 0.12, 0xf4f1e8, rr); }
    // banners: tall poles with a division-coloured cloth at the two front corners
    for (const s of [-1, 1]) { const [px, pz] = at(d / 2 - 3, s * (w / 2 - 3)); K.cyl(px, y - 0.5, pz, 0.16, 0.16, 11, 0x2a2a2a, 4, false); const [cx2, cz2] = at(d / 2 - 3, s * (w / 2 - 3) - s * 1.1); K.box(cx2, y + 6.2, cz2, 0.12, 4.4, 2, col, rr + Math.PI / 2); }
    // the main hall's ridge in the division colour (the hall itself is drawn by compound())
    K.box(cx, y + 9 + 5.6 + 3.6 - 0.25, cz, 10.4, 0.55, 0.7, col, 0);
    // a stone path from the gate to the hall and paper lanterns along it
    { const [ax, az] = at(d / 2, 0), [bx, bz] = at(11.5, 0); K.ribbon([[ax, az], [bx, bz]], 4, 0xd8d0bc, gy, 0.1); for (const s of [-1, 1]) for (const k of [0.3, 0.7]) { const [lx, lz] = at(11.5 + (d / 2 - 11.5) * k, s * 3.2); K.box(lx, y - 0.4, lz, 0.5, 1.2, 0.5, 0xb8b2a4).box(lx, y + 0.8, lz, 0.8, 0.7, 0.8, 0xf6e7c0); } }
    // signature building in the back court (between the hall and the back wall, b in [-26, -12])
    const back = (a, b) => at(-19 + a, b);
    const tower = (a, b, tiers, s0, colr) => { const [tx, tz] = back(a, b); let s = s0, yy = y - 0.5; for (let k = 0; k < tiers; k++) { K.box(tx, yy, tz, s, 4.2, s, k ? 0xece6d6 : C.white).hip(tx, yy + 4.2, tz, s + 3, 1.8, s + 3, colr || C.slate); yy += 5.6; s *= 0.8; } K.cyl(tx, yy, tz, 0.3, 0, 4, 0xc9a54a, 6, false); K.colBox(tx, tz, s0 / 2, s0 / 2, 0, y - 1, yy + 2); };
    const shrine = (a, b, colr) => { const [tx, tz] = back(a, b); K.box(tx, y - 0.4, tz, 7, 0.8, 7, 0xb8b2a4).box(tx, y + 0.4, tz, 5, 3.6, 5, 0xece6d6).hip(tx, y + 4, tz, 7.4, 2.4, 7.4, colr); K.colBox(tx, tz, 3.5, 3.5, 0, y - 1, y + 6); };
    const pond = (a, b, rad) => { const [px, pz] = back(a, b); K.cyl(px, y - 0.55, pz, rad + 0.8, rad + 0.8, 0.5, 0xb8b2a4, 16).cyl(px, y - 0.45, pz, rad, rad, 0.52, 0x3f7fae, 16); K.colCirc(px, pz, rad, y - 1, y + 0.2); };
    const tree = (a, b) => { const [tx, tz] = back(a, b); blossom(tx, tz, 0.8); };
    const silo = (a, b, h) => { const [tx, tz] = back(a, b); K.cyl(tx, y - 0.5, tz, 2.6, 2.6, h, 0xb9bcc4, 10).cyl(tx, y + h - 0.5, tz, 2.6, 0, 1.6, 0x6a6e78, 10); K.colCirc(tx, tz, 2.7, y - 1, y + h + 1); };
    const fenceRing = (a, b, rad, n) => { const [tx, tz] = back(a, b); K.cyl(tx, y - 0.58, tz, rad, rad, 0.6, 0x9b8158, 18); for (let i = 0; i < n; i++) { const an = i / n * 6.28; K.cyl(tx + Math.cos(an) * rad, y - 0.5, tz + Math.sin(an) * rad, 0.22, 0.22, 1.8, C.dwood, 4, false); } };
    switch (di) {
      case 0: tower(-1, 0, 5, 9, 0x5a2222); tree(0, 16); tree(0, -16); break;                                   // 1st: the five-tier pagoda of the Captain-Commander
      case 1: for (let i = -2; i <= 2; i++) { const [lx, lz] = back(0, i * 8); K.box(lx, y - 0.5, lz, 5, 5, 6, 0x2a2f3a).hip(lx, y + 4.5, lz, 6.6, 2, 7.6, 0x15181f); K.colBox(lx, lz, 2.5, 3, 0, y - 1, y + 6.5); } break; // 2nd: dark stealth barracks
      case 2: shrine(0, -9, 0x6a7280); shrine(0, 9, 0x6a7280); tree(0, 0); break;                                // 3rd: silver twin shrines
      case 3: { const [hx, hz] = back(0, 0); K.box(hx, y - 0.5, hz, 26, 6, 10, 0xf7f7f2, rr + Math.PI / 2).hip(hx, y + 5.5, hz, 28.4, 2.6, 12.4, 0x3f8f5a, rr + Math.PI / 2); K.box(hx, y + 2.8, hz, 1, 3, 10.2, 0x4fae6a, rr + Math.PI / 2); K.colBox(hx, hz, 13, 5, rr + Math.PI / 2, y - 1, y + 8, 1); label('Relief Station', hx, y + 12, hz, '#bff0cc'); break; } // 4th: the relief station
      case 4: tree(0, -14); tree(-2, -5); tree(-2, 5); tree(0, 14); shrine(2, 0, 0xa0501f); break;              // 5th: blossom court
      case 5: pond(0, -6, 6.5); { const [bx, bz] = back(0, -6); K.box(bx, y + 0.2, bz, 1.6, 0.4, 14, 0xb03030, rr); } shrine(0, 12, 0x4a3470); break; // 6th: the noble koi pond + red bridge
      case 6: { const [tx, tz] = back(0, 0); K.box(tx, y - 0.5, tz, 6, 9, 6, C.dwood).hip(tx, y + 8.5, tz, 8.6, 3, 8.6, 0x5a4020); K.cyl(tx, y + 5.2, tz, 1.4, 1.8, 2.4, 0xb08a3a, 10); K.colBox(tx, tz, 3, 3, 0, y - 1, y + 12); } tree(0, 14); tree(0, -14); break; // 7th: the bell tower
      case 7: for (let i = 0; i < 9; i++) { const [px, pz] = back((i % 3 - 1) * 4, (Math.floor(i / 3) - 1) * 9); K.dome(px, y - 0.4, pz, 1.8, i % 2 ? 0xf2a7c3 : 0xf6d0e0, 1.6, 8, 3); } shrine(0, 16, 0xb0507a); break; // 8th: flower garden
      case 8: { const [tx, tz] = back(0, 0); K.box(tx, y - 0.5, tz, 18, 7, 9, 0xe8e2d0, rr + Math.PI / 2).gable(tx, y + 6.5, tz, 19.4, 3, 10.4, 0x2a3a5a, rr + Math.PI / 2); K.colBox(tx, tz, 9, 4.5, rr + Math.PI / 2, y - 1, y + 10, 1); label('Seireitei Press', tx, y + 13, tz, '#c8d8ff'); break; } // 9th: the press house
      case 9: for (let i = 0; i < 7; i++) { const [px, pz] = back((i % 2 ? 2 : -2), -15 + i * 5); K.spike([px, y - 0.4, pz], [px, y + 2 + (i % 3), pz], 1.1, 0xbfe6f5); } pond(0, 0, 3); break; // 10th: frost stone garden
      case 10: fenceRing(0, 0, 11, 22); label('Sparring Ring', back(0, 0)[0], y + 6, back(0, 0)[1], '#ffe6a0'); break; // 11th: the open fighting ring
      case 11: silo(-2, -12, 12); silo(-2, -4, 16); silo(-2, 4, 10); { const [cx3, cz3] = back(2, 12); K.box(cx3, y - 0.5, cz3, 8, 8, 8, 0x8a8f96).cyl(cx3, y + 7.5, cz3, 0.8, 0.8, 14, 0x55585e, 8); K.colBox(cx3, cz3, 4, 4, 0, y - 1, y + 22); const [lx, lz] = back(0, 0); label('Research Institute', lx, y + 22, lz, '#d8c0ff'); } break; // 12th: research institute
      case 12: pond(0, 0, 9); { const [gx2, gz2] = back(0, 0); K.cyl(gx2, y - 0.5, gz2, 3.4, 3.4, 0.6, 0xd8d0bc, 8).box(gx2, y, gz2, 0.4, 3.4, 0.4, C.dwood).hip(gx2, y + 3.3, gz2, 6, 1.8, 6, 0x1f4f6f); } tree(0, 16); tree(0, -16); break; // 13th: the lake pavilion
    }
  };
  const cells = []; for (let gx = -8; gx <= 8; gx++) for (let gz = -8; gz <= 8; gz++) {
    const cx = sx + gx * 64, cz = sz + gz * 64; const d0 = Math.hypot(cx - sx, cz - sz); if (d0 > SS_R - 50 || d0 < 115) continue;
    if (Math.abs(cx - sx) < 40 || Math.abs(cz - sz) < 40) continue; // avenues
    if (Math.hypot(cx - SPOTS.ss_sokyoku.x, cz - SPOTS.ss_sokyoku.z) < 95) continue;
    if (spare.some(s => Math.hypot(cx - s.x, cz - s.z) < 40)) continue;
    cells.push({ cx, cz, div: -1 }); }
  // v1.123.1t every one of the 13 divisions gets a compound: each takes the free grid cell nearest its spot on the ring (2nd and 7th were missing before)
  for (let i = 0; i < 13; i++) { let best = null, bd = 1e9; for (const c of cells) { if (c.div >= 0) continue; const dd = Math.hypot(c.cx - divAt[i][0], c.cz - divAt[i][1]); if (dd < bd) { bd = dd; best = c; } } if (best) best.div = i; }
  for (const c of cells) { const { cx, cz } = c;
    if (c.div >= 0) { compound(cx, cz, 54, 54, true, '⚔ ' + DIV[c.div] + ' Division'); divHQ(c.div, cx, cz); continue; }
    compound(cx + (r() - 0.5) * 4, cz + (r() - 0.5) * 4, 44 + r() * 8, 40 + r() * 10, false);
  }
  // spare grounds: a training field (fence posts), the academy lot, the prison entrance stone
  { const t = SPOTS.ss_training; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; K.cyl(t.x + Math.cos(a) * 26, sy - 0.5, t.z + Math.sin(a) * 26, 0.35, 0.35, 2.4, C.dwood, 4, false); } label('Training Grounds', t.x, sy + 10, t.z, '#f2efe6');
    const pr = SPOTS.ss_prison; K.box(pr.x, sy - 0.5, pr.z, 14, 5, 10, 0x6a6e78).hip(pr.x, sy + 4.5, pr.z, 17, 3, 13, C.slate); K.colBox(pr.x, pr.z, 7, 5, 0, sy - 1, sy + 8, 1); label('Underground Prison', pr.x, sy + 14, pr.z, '#c8ccd8');
    const ac = SPOTS.ss_academy; label('Soul Reaper Academy', ac.x, sy + 10, ac.z, '#f2efe6'); }
  // blossoms along the avenues
  for (let d = 130; d < SS_R - 30; d += 34) for (const [ux, uz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (const s of [-1, 1]) blossom(sx + ux * d + uz * 15 * s, sz + uz * d + ux * 15 * s, 0.9 + r() * 0.3);
  // ===================== RUKONGAI =====================
  rad.forEach((a, k) => { if (a === null) return; const ca = Math.cos(a), sa = Math.sin(a);
    for (let d = SS_R + 40; d < RK_R - 10; d += 22) { const poor = (d - SS_R) / (RK_R - SS_R);
      for (const s of [-1, 1]) { if (r() < 0.2 + poor * 0.3) continue; const off = 13 + r() * 10, x = SS[0] + ca * d - sa * off * s, z = SS[1] + sa * d + ca * off * s; if (zoneAt(x, z) !== 'rukongai' || Math.abs(x) > BW_HALF - 360 || Math.abs(z) > BW_HALF - 360) continue;
        const y = gy(x, z), w = 6 + r() * 3 - poor * 1.5, dd = 5 + r() * 2, h = 3 - poor * 0.6, rr = -a + (r() - 0.5) * 0.2; const wc = [C.wood, 0x8a6a46, 0x6e5238, 0x9a7b55][Math.floor(r() * 4)];
        K.box(x, y - 1, z, w, h + 1, dd, wc, rr); const tilt = poor > 0.6 && r() < 0.35;
        K.gable(x, y + h - (tilt ? 0.6 : 0), z, w + 1.6, 2.2 - poor * 0.4, dd + 1.6, poor > 0.45 ? C.straw : 0x4b4c55, rr + (tilt ? 0.12 : 0)); K.colBox(x, z, w / 2, dd / 2, rr, y - 2, y + h + 2.4, 1); } }
    const d1 = 720, x1 = SS[0] + ca * d1, z1 = SS[1] + sa * d1; if (zoneAt(x1, z1) === 'rukongai') { const y = gy(x1 + sa * 6, z1 - ca * 6); K.cyl(x1 + sa * 6, y - 0.5, z1 - ca * 6, 1.4, 1.4, 1.3, 0x8a8a86, 8).box(x1 + sa * 6, y + 1, z1 - ca * 6, 3, 0.3, 0.3, C.dwood);
      const nm = ['East', 'South-East', 'South', 'South-West', 'West', 'North-West', 'North', 'North-East'][k]; label(nm + ' Rukongai · District 1', x1, y + 9, z1, '#ffe2b0'); } });
  // district villages between the roads: a square with a well, huts in rings, fields
  { const hut = (x, z, rr, poor) => { const y = gy(x, z), w = 5.5 + r() * 3, dd = 4.5 + r() * 2, h = 2.8 - poor * 0.5; const wc = [C.wood, 0x8a6a46, 0x6e5238, 0x9a7b55][Math.floor(r() * 4)];
      K.box(x, y - 1, z, w, h + 1, dd, wc, rr).gable(x, y + h, z, w + 1.5, 2, dd + 1.5, poor > 0.4 ? C.straw : 0x4b4c55, rr); K.colBox(x, z, w / 2, dd / 2, rr, y - 2, y + h + 2.2, 1); };
    let made = 0; for (let k = 0; k < 40 && made < 12; k++) { const a = Math.PI * (0.95 + r() * 1.1) + (k % 2 ? 0 : Math.PI * 0.5) * 0, d = 680 + r() * 400; const cx = SS[0] + Math.cos(a) * d, cz = SS[1] + Math.sin(a) * d;
      if (zoneAt(cx, cz) !== 'rukongai' || Math.abs(cx) > BW_HALF - 420 || Math.abs(cz) > BW_HALF - 420 || dQC(cx, cz) < QC_R + 160) continue; const ang = Math.atan2(cz - SS[1], cx - SS[0]); if (rad.some(ra => ra !== null && Math.abs(Math.atan2(Math.sin(ang - ra), Math.cos(ang - ra))) * d < 70)) continue;
      const poor = (d - SS_R) / (RK_R - SS_R); made++; const y = gy(cx, cz); K.cyl(cx, y - 0.4, cz, 1.5, 1.5, 1.2, 0x8a8a86, 8).box(cx, y + 2.6, cz, 3.4, 0.3, 0.3, C.dwood).cyl(cx - 1.5, y, cz, 0.15, 0.15, 2.7, C.dwood, 4, false).cyl(cx + 1.5, y, cz, 0.15, 0.15, 2.7, C.dwood, 4, false); K.colCirc(cx, cz, 1.6, y - 1, y + 1.2);
      for (const [rr2, n] of [[16, 7], [28, 11], [41, 15]]) for (let i = 0; i < n; i++) { if (r() < 0.15 + poor * 0.2) continue; const b = i / n * 6.283 + rr2; hut(cx + Math.cos(b) * rr2, cz + Math.sin(b) * rr2, -b + Math.PI / 2, poor); }
      for (let f = 0; f < 3; f++) { const fa = r() * 6.283, fx = cx + Math.cos(fa) * 75, fz = cz + Math.sin(fa) * 75; for (let row = -5; row <= 5; row++) { const ox = -Math.sin(fa) * row * 3.2, oz = Math.cos(fa) * row * 3.2; K.ribbon([[fx + ox - Math.cos(fa) * 18, fz + oz - Math.sin(fa) * 18], [fx + ox, fz + oz], [fx + ox + Math.cos(fa) * 18, fz + oz + Math.sin(fa) * 18]], 1.8, row % 2 ? 0x7d9a3e : 0x8a6e48, gy, 0.1); } }
      label('Rukongai · District ' + (10 + Math.round(poor * 60) + made), cx, y + 9, cz, '#ffe2b0'); } }
  // ===================== QUINCY TERRITORY =====================
  { const [qx, qz] = QC, qy = QC_H;
    K.cyl(qx, qy - 1, qz, 200, 200, 1.12, 0xc7cfd6, 36);
    // the Hall: a long stone nave, two front towers, pale-blue glass bands
    const hr = Math.PI / 4; const fx = Math.cos(hr), fz = Math.sin(hr); // faces south-east (towards Rukongai)
    K.box(qx, qy, qz, 44, 30, 90, C.qstone, -hr + Math.PI / 2, 'L').gable(qx, qy + 30, qz, 48, 18, 94, 0x9aa8b8, -hr + Math.PI / 2, 'L');
    K.colBox(qx, qz, 22, 45, -hr + Math.PI / 2, qy - 1, qy + 48, 1);
    for (const s of [-1, 1]) { const tx = qx + fx * 48 - fz * 18 * s, tz = qz + fz * 48 + fx * 18 * s; K.box(tx, qy, tz, 13, 62, 13, 0xe6ebf1, hr, 'L').cyl(tx, qy + 62, tz, 9.2, 0, 26, 0x9aa8b8, 4, false, 'L'); K.colBox(tx, tz, 6.5, 6.5, hr, qy - 1, qy + 88, 1); }
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i / 5 * Math.PI * 2, b = a + 4 / 5 * Math.PI * 2; const cx = qx + fx * 46.5, cz = qz + fz * 46.5; const R = 7;
      K.spike([cx + Math.cos(a) * R * -fz, qy + 40 + Math.sin(a) * R, cz + Math.cos(a) * R * fx], [cx + Math.cos(b) * R * -fz, qy + 40 + Math.sin(b) * R, cz + Math.cos(b) * R * fx], 0.6, C.qblue, 'L'); }
    label('Hall of the Quincy', qx + fx * 60, qy + 72, qz + fz * 60, '#cfe6ff');
    // colonnade ring
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, x = qx + Math.cos(a) * 150, z = qz + Math.sin(a) * 150; if (Math.abs(Math.atan2(Math.sin(a - hr), Math.cos(a - hr))) < 0.12) continue;
      K.cyl(x, qy - 0.5, z, 2.2, 1.9, 15, C.qstone, 8).box(x, qy + 14.5, z, 5.5, 1.5, 5.5, 0xc4ccd6); K.colCirc(x, z, 2.3, qy - 1, qy + 16);
      if (i % 2 === 0) { const a2 = (i + 1) / 28 * Math.PI * 2; K.box((x + qx + Math.cos(a2) * 150) / 2, qy + 16, (z + qz + Math.sin(a2) * 150) / 2, 2.4, 2, 36, 0xd2d9e1, -a - Math.PI / 28); } }
    // stone houses (flat roofs, columns)
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 200 + r() * 170, x = qx + Math.cos(a) * d, z = qz + Math.sin(a) * d; if (dQC(x, z) > QC_R - 20 || Math.abs(x) > BW_HALF - 330 || Math.abs(z) > BW_HALF - 330) continue; const y = gy(x, z), w = 12 + r() * 10, dd = 10 + r() * 8, h = 7 + r() * 6, rr = -a;
      K.box(x, y - 1, z, w, h + 1, dd, r() < 0.5 ? C.qstone : 0xd3dbe3, rr).box(x, y + h, z, w + 1.2, 1.2, dd + 1.2, 0xb9c3cf, rr); if (r() < 0.4) K.gable(x, y + h + 1.2, z, w + 1.2, 4, dd + 1.2, 0x9aa8b8, rr); K.colBox(x, z, w / 2, dd / 2, rr, y - 2, y + h + 3, 1); }
    // training ground: target posts
    const t = SPOTS.qc_training; for (let i = 0; i < 6; i++) { const x = t.x + (i - 2.5) * 12, z = t.z - 20, y = gy(x, z); K.cyl(x, y - 0.5, z, 0.3, 0.3, 3, C.dwood, 4, false).cyl(x, y + 2.5, z, 1.4, 1.4, 0.3, 0xe8f2ff, 12).cyl(x, y + 2.8, z, 0.7, 0.7, 0.05, 0x4a8fe0, 10); }
    label('Quincy Training Ground', t.x, gy(t.x, t.z) + 10, t.z, '#cfe6ff');
  }
  // ===================== KARAKURA TOWN =====================
  { const y0 = KK.h; const SP = 70, R0 = 10;
    const nearRiver = (x, z, m) => Math.abs(x - riverX(z)) < m;
    // streets: east-west lines cross the river on bridges; north-south lines stop at the river banks
    const dashes = (pts, horiz) => { const [ax, az] = pts[0], [bx, bz] = pts[1]; const L2 = Math.hypot(bx - ax, bz - az); for (let s = 4; s < L2 - 4; s += 14) { const f = s / L2, g = (s + 5) / L2; K.ribbon([[ax + (bx - ax) * f, az + (bz - az) * f], [ax + (bx - ax) * g, az + (bz - az) * g]], 0.35, C.dash, gy, 0.16); } };
    for (let z = KK.z0; z <= KK.z1 + 1; z += SP) { const rx = riverX(z); const segs = [[KK.x0, rx - 24], [rx + 24, KK.x1]];
      for (const [a, b] of segs) { K.ribbon([[a, z], [b, z]], R0, C.asph, gy, 0.1); K.ribbon([[a, z - R0 / 2 - 1.2], [b, z - R0 / 2 - 1.2]], 2.4, C.concrete, gy, 0.12); K.ribbon([[a, z + R0 / 2 + 1.2], [b, z + R0 / 2 + 1.2]], 2.4, C.concrete, gy, 0.12); dashes([[a, z], [b, z]]); }
      // bridge
      K.box(rx, y0 - 0.9, z, 52, 1.1, 13, 0x9a9890).box(rx, y0 + 0.2, z - 6.2, 52, 1.1, 0.4, 0xd8d6d0).box(rx, y0 + 0.2, z + 6.2, 52, 1.1, 0.4, 0xd8d6d0); K.colBox(rx, z, 26, 6.5, 0, y0 - 0.9, y0 + 0.25);
      for (const s of [-1, 1]) K.colBox(rx, z + 6.2 * s, 26, 0.25, 0, y0, y0 + 1.3); K.cyl(rx - 12, -5, z, 1.2, 1.2, 7.2, 0x8a8880, 6).cyl(rx + 12, -5, z, 1.2, 1.2, 7.2, 0x8a8880, 6); }
    for (let x = KK.x0; x <= KK.x1 + 1; x += SP) { const pts = []; let run = []; for (let z = KK.z0; z <= KK.z1; z += 10) { if (nearRiver(x, z, 40)) { if (run.length > 1) pts.push(run); run = []; } else run.push([x, z]); } if (run.length > 1) pts.push(run);
      for (const p of pts) { K.ribbon(p, R0, C.asph, gy, 0.1); dashes([p[0], p[p.length - 1]]); } }
    // riverside promenades
    for (const s of [-1, 1]) { const p = []; for (let z = KK.z0 - 40; z <= KK.z1 + 40; z += 10) p.push([riverX(z) + s * 33, z]); K.ribbon(p, 7, 0xb5ad98, gy, 0.1); }
    // utility poles at the corners
    for (let x = KK.x0; x <= KK.x1 + 1; x += SP) for (let z = KK.z0; z <= KK.z1 + 1; z += SP) { if (nearRiver(x, z, 36)) continue; const px = x + 7, pz = z + 7; K.cyl(px, y0, pz, 0.22, 0.18, 9, 0x6b6660, 4, false).box(px, y0 + 8, pz, 2.6, 0.25, 0.25, 0x5a5550); K.colCirc(px, pz, 0.3, y0 - 1, y0 + 9); }
    const house = (x, z, rr) => { const w = 9 + r() * 3, d = 8 + r() * 2.5, fl = r() < 0.8 ? 2 : 1, h = fl * 3.1; const col = HOUSE[Math.floor(r() * HOUSE.length)], rc = ROOFC[Math.floor(r() * ROOFC.length)];
      K.box(x, y0 - 0.5, z, w, h + 0.5, d, col, rr).gable(x, y0 + h, z, w + 1.2, 2.4, d + 1.4, rc, rr);
      const cr = Math.cos(rr), sr = Math.sin(rr); for (let f = 0; f < fl; f++) for (const s of [-1, 1]) { const lx = s * w * 0.25, lz = d / 2 + 0.08; K.box(x + lx * cr + lz * sr, y0 + 0.9 + f * 3.1, z - lx * sr + lz * cr, 1.8, 1.3, 0.12, 0x2f4157, rr); }
      K.box(x + (d / 2 + 0.1) * sr, y0, z + (d / 2 + 0.1) * cr, 1.1, 2.1, 0.14, 0x5a3c2a, rr); K.colBox(x, z, w / 2, d / 2, rr, y0 - 1, y0 + h + 2.5, 1); };
    const tower = (x, z, w, d, h, col) => { K.box(x, y0 - 0.5, z, w, h + 0.5, d, col, 0, h > 40 ? 'L' : undefined); for (let k = 3; k < h - 2; k += 4) K.box(x, y0 + k, z, w + 0.3, 1.2, d + 0.3, 0x2b3b52, 0, h > 40 ? 'L' : undefined); K.box(x, y0 + h, z, w * 0.4, 2.5, d * 0.4, 0x8a8f96); K.colBox(x, z, w / 2, d / 2, 0, y0 - 1, y0 + h + 2.5, 1); };
    const S2 = SPOTS;
    for (let bx = KK.x0; bx < KK.x1 - 1; bx += SP) for (let bz = KK.z0; bz < KK.z1 - 1; bz += SP) {
      const cx = bx + SP / 2, cz = bz + SP / 2, half = (SP - R0) / 2 - 3.5; if (nearRiver(cx, cz, 72)) continue;
      const dist = (s) => Math.hypot(cx - s.x, cz - s.z);
      if (dist(S2.kk_school) < 50 && cx < S2.kk_school.x) { // v1.123.1t Karakura High School: a real 3-floor school (windows on every floor, stair tower, rooftop fence, entrance, clock)
        const bx = cx - 6, bz = cz - 12, H = 12.6; K.box(bx, y0 - 0.5, bz, 46, H, 15, 0xece7dc).box(bx, y0 + H - 0.5, bz, 46.6, 0.7, 15.6, 0x8a8f96).box(cx + 20, y0 - 0.5, cz + 4, 12, H, 30, 0xece7dc).box(cx + 20, y0 + H - 0.5, cz + 4, 12.6, 0.7, 30.6, 0x8a8f96);
        for (let k = 0; k < 3; k++) { const wy = y0 + 1.3 + k * 4; for (const s of [-1, 1]) K.box(bx, wy, bz + s * 7.55, 43, 1.8, 0.15, 0x48688a); K.box(cx + 13.9, wy, cz + 4, 0.15, 1.8, 27, 0x48688a); K.box(bx, wy + 2.4, bz - 7.6, 46, 0.25, 0.2, 0xd8d2c4); }
        K.box(bx - 18, y0 - 0.5, bz, 7, H + 4, 7, 0xe2ddd0).box(bx - 18, y0 + H + 3.5, bz, 7.6, 0.6, 7.6, 0x8a8f96); // stair tower to the roof
        for (const s of [-1, 1]) K.box(bx, y0 + H + 0.2, bz + s * 7.3, 46, 1.4, 0.12, 0x9fd0c0); for (const s of [-1, 1]) K.box(bx + s * 22.9, y0 + H + 0.2, bz, 0.12, 1.4, 15, 0x9fd0c0); // rooftop fence
        K.cyl(bx, y0 + H - 3, bz + 7.7, 1.6, 1.6, 0.4, 0xf4f4f0, 14).box(bx, y0 - 0.5, bz + 9, 8, 0.4, 3.5, 0x8a8f96).box(bx - 3.6, y0 - 0.5, bz + 10.4, 0.4, 3.4, 0.4, 0x8a8f96).box(bx + 3.6, y0 - 0.5, bz + 10.4, 0.4, 3.4, 0.4, 0x8a8f96).box(bx, y0 + 2.9, bz + 9.2, 8.4, 0.35, 4, 0x6a7078);
        K.colBox(bx, bz, 23, 7.5, 0, y0 - 1, y0 + H + 1.5, 1); K.colBox(cx + 20, cz + 4, 6, 15, 0, y0 - 1, y0 + H, 1); K.colBox(bx - 18, bz, 3.5, 3.5, 0, y0 - 1, y0 + H + 4.5, 1);
        K.ribbon([[cx - 26, cz + 12], [cx + 8, cz + 12]], 18, 0xb98a5c, gy, 0.12); for (let i = 0; i < 4; i++) blossom(cx - 24 + i * 10, cz + 23, 0.7);
        K.box(cx - 26, y0 - 0.5, cz + 25.5, 1.2, 2.4, 1.2, 0xd8d2c4).box(cx - 26, y0 + 1, cz + 26.2, 3.4, 0.9, 0.15, 0x2a3a5a); label('Karakura High School', cx, y0 + 24, cz - 14, '#ffd9a8'); continue; }
      if (dist(S2.kk_school) < 50) { // the school's gym + sports field, the block east of the school
        K.box(cx + 14, y0 - 0.5, cz - 8, 22, 9, 30, 0xdcd8cc).cyl(cx + 14, y0 + 8.5, cz - 8, 1, 1, 0.1, 0x8a8f96, 4, false); K.gable(cx + 14, y0 + 8.5, cz - 8, 23, 3.4, 31, 0x4a6a8a, Math.PI / 2); K.colBox(cx + 14, cz - 8, 11, 15, 0, y0 - 1, y0 + 12, 1);
        const tr = []; for (let i = 0; i <= 32; i++) { const a = i / 32 * 6.283; tr.push([cx - 10 + Math.cos(a) * 14, cz + 4 + Math.sin(a) * 20]); } K.ribbon(tr, 3.2, 0xb8604a, gy, 0.13);
        K.ribbon([[cx - 10, cz - 13], [cx - 10, cz + 21]], 18, 0x6fa04e, gy, 0.11); for (const s of [-1, 1]) { K.box(cx - 10, y0 - 0.5, cz + 4 + s * 15, 6, 2.2, 0.15, 0xf4f4f0); }
        label('School Gym · Sports Field', cx, y0 + 15, cz, '#ffd9a8'); continue; }
      if (dist(S2.kk_clinic) < 50) { // v1.123.1t Kurosaki Clinic: two floors with the family home above, a red-cross sign, a small parking lot
        house(cx - 15, cz + 14, 0); K.box(cx, y0 - 0.5, cz - 12, 18, 9.6, 12, 0xf5f5f2).gable(cx, y0 + 9.1, cz - 12, 19.4, 2.8, 13.6, 0x3c4a66);
        for (const fy of [1.5, 5.6]) K.box(cx, y0 + fy, cz - 5.9, 15, 1.6, 0.15, 0x58789a); K.box(cx, y0 - 0.5, cz - 5.2, 5, 0.3, 2.2, 0x8a8f96).box(cx, y0 + 2.7, cz - 4.8, 5.4, 0.3, 3, 0x6a7078);
        K.box(cx + 7, y0 + 7.4, cz - 5.8, 3, 1.4, 0.3, 0xffffff).box(cx + 7, y0 + 7.5, cz - 5.6, 0.45, 1.1, 0.2, 0xd23030).box(cx + 7, y0 + 7.85, cz - 5.6, 1.4, 0.4, 0.2, 0xd23030);
        K.ribbon([[cx + 6, cz + 6], [cx + 24, cz + 6]], 12, C.asph, gy, 0.13); for (let i = 0; i < 4; i++) K.ribbon([[cx + 8 + i * 4.5, cz + 1.5], [cx + 8 + i * 4.5, cz + 10.5]], 0.25, 0xf4f4f0, gy, 0.15);
        K.colBox(cx, cz - 12, 9, 6, 0, y0 - 1, y0 + 12, 1); label('Kurosaki Clinic', cx, y0 + 17, cz - 12, '#ffd9a8'); continue; }
      if (dist(S2.kk_shop) < 50) { // v1.123.1t Urahara Shop: the old wooden candy shop with its sign board, noren curtains, a bench and the yard behind it
        K.box(cx, y0 - 0.5, cz, 16, 5, 10, 0x8a6a46).gable(cx, y0 + 4.5, cz, 18, 3.2, 12, 0x40424a).box(cx, y0 + 2.8, cz + 5.4, 17, 0.3, 2.4, 0x6b8a5a);
        K.box(cx, y0 + 5.6, cz + 6.2, 9, 1.6, 0.25, 0xe9dcc0).box(cx, y0 + 5.6, cz + 6.35, 8.2, 1.1, 0.1, 0x2a2a2a); for (let i = -2; i <= 2; i++) K.box(cx + i * 1.7, y0 + 1.6, cz + 5.15, 1.5, 1.4, 0.08, i % 2 ? 0x3a5a8a : 0x2a4a7a);
        K.box(cx - 5.5, y0 - 0.4, cz + 7.2, 3.6, 0.5, 1, C.dwood).box(cx - 5.5, y0 - 0.5, cz + 7.2, 0.3, 0.6, 0.8, C.dwood); K.box(cx, y0 - 0.5, cz - 9, 18, 1.8, 0.4, 0x6a5038);
        K.ribbon([[cx - 9, cz - 6], [cx + 9, cz - 6]], 8, 0x9b8158, gy, 0.12); K.colBox(cx, cz, 8, 5, 0, y0 - 1, y0 + 8, 1);
        label('Urahara Shop', cx, y0 + 12, cz, '#ffd9a8'); house(cx - 16, cz - 16, 0); house(cx + 16, cz - 16, 0); continue; }
      if (dist(S2.kk_hot1) < 50) { for (let i = 0; i < 9; i++) pine(cx + (r() - 0.5) * 50, cz + (r() - 0.5) * 50, 0.8); K.box(cx, y0 - 0.4, cz, 3, 0.9, 0.8, C.dwood); label('Riverside Park', cx, y0 + 9, cz, '#ffd9a8'); continue; }
      if (dist(S2.kk_abandoned) < 50) { for (const [ox, oz] of [[-14, -14], [14, -12], [-12, 14], [15, 15]]) { const h = 6 + r() * 10, w = 12 + r() * 4; K.box(cx + ox, y0 - 0.5, cz + oz, w, h, 10, 0x77736c, (r() - 0.5) * 0.08).box(cx + ox + 2, y0 + h - 0.5, cz + oz, w * 0.5, 2, 6, 0x5f5b55, 0.2); K.colBox(cx + ox, cz + oz, w / 2, 5, 0, y0 - 1, y0 + h, 1); }
        label('Abandoned Block', cx, y0 + 20, cz, '#c8c0b0'); continue; }
      if (dist(S2.kk_downtown) < 260) { const n = 2 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const w = 16 + r() * 8, d = 16 + r() * 8, h = 22 + r() * 48 * (1 - dist(S2.kk_downtown) / 300); const ox = (i % 2 ? 1 : -1) * (half - w / 2), oz = (i < 2 ? -1 : 1) * (half - d / 2) * (n > 2 ? 1 : 0);
          tower(cx + ox, cz + oz, w, d, h, [0x9fb0c0, 0xb8bcc2, 0x8a9aa8, 0xc8c2b8][Math.floor(r() * 4)]); } continue; }
      if (r() < 0.16) { tower(cx, cz, 34, 14, 12 + Math.floor(r() * 3) * 3, [0xe8e2d4, 0xd6dce0, 0xe8d8c8][Math.floor(r() * 3)]); continue; } // apartment block
      // residential: houses facing the four streets
      for (const s of [-1, 1]) { house(cx - 13, cz + s * 17, s > 0 ? 0 : Math.PI); house(cx + 13, cz + s * 17, s > 0 ? 0 : Math.PI); }
      if (r() < 0.5) pine(cx, cz, 0.6);
    }
    // rail line along the south edge
    K.ribbon([[KK.x0 - 60, KK.z1 + 26], [KK.x1 + 80, KK.z1 + 26]], 7, 0x8b847a, gy, 0.12); for (const s of [-1, 1]) K.ribbon([[KK.x0 - 60, KK.z1 + 26 + s * 0.9], [KK.x1 + 80, KK.z1 + 26 + s * 0.9]], 0.25, 0x4a4a4e, gy, 0.22);
    label('Karakura Town', KK.x0 + 10, y0 + 14, KK.z0 + 140, '#ffd9a8');
  }
  // ===================== HUECO MUNDO =====================
  { const [lx, lz] = LN, ly = 8;
    K.cyl(lx, ly - 4, lz, LN_R, LN_R, 74, 0xf4f2ee, 48, false, 'L').cyl(lx, ly + 69, lz, LN_R + 3, LN_R + 3, 3, 0xd8d6d0, 48, false, 'L').dome(lx, ly + 70, lz, LN_R, 0xf6f4ef, Math.PI / 2, 32, 10, 'L');
    K.colCirc(lx, lz, LN_R + 1, ly - 10, ly + 400);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, x = lx + Math.cos(a) * (LN_R + 40), z = lz + Math.sin(a) * (LN_R + 40); const h = 170 + (i % 3) * 50; K.cyl(x, ly - 2, z, 8, 6, h, 0xf2f0ea, 8, true, 'L').cyl(x, ly + h - 2, z, 6, 0, 18, 0xe0ded8, 8, false, 'L'); K.colCirc(x, z, 8.3, ly - 4, ly + h); }
    K.cyl(lx, ly + 70 + LN_R - 4, lz, 10, 6, 60, 0xf2f0ea, 8, true, 'L');
    { const dx = SPOTS.hm_lasnoches.x - (-1100), dz = SPOTS.hm_lasnoches.z - 900, dl = Math.hypot(dx, dz); const ux = -dx / dl, uz = -dz / dl; const gx = lx + ux * (LN_R + 1.5), gz = lz + uz * (LN_R + 1.5), rr = Math.atan2(ux, uz);
      K.box(gx, ly - 2, gz, 46, 62, 3, 0x23262e, rr, 'L').box(gx, ly + 60, gz, 54, 5, 5, 0xd8d6d0, rr, 'L'); label('Las Noches', gx + ux * 30, ly + 80, gz + uz * 30, '#d8deff'); }

    const LNU = (() => { const dx = SPOTS.hm_lasnoches.x - (-1100), dz = SPOTS.hm_lasnoches.z - 900, dl = Math.hypot(dx, dz); return [-dx / dl, -dz / dl]; })();
    // v1.123.1t THE PALACE APPROACH (spec: Hueco Mundo "massive palace ... towers"): a white colonnade from the desert to the Las Noches gate,
    // ten numbered Espada towers around the dome with bridges to it, and a sand plaza with fallen arches in front of the gate.
    { const dx = SPOTS.hm_lasnoches.x - (-1100), dz = SPOTS.hm_lasnoches.z - 900, dl = Math.hypot(dx, dz); const ux = -dx / dl, uz = -dz / dl, px = -uz, pz = ux, rr = Math.atan2(ux, uz);
      for (let k = 0; k < 14; k++) { const d = LN_R + 30 + k * 16; for (const s of [-1, 1]) { const cx = lx + ux * d + px * 14 * s, cz = lz + uz * d + pz * 14 * s, yy = gy(cx, cz); K.cyl(cx, yy - 1, cz, 1.8, 1.6, 24, 0xf2f0ea, 8).box(cx, yy + 23, cz, 4.6, 1.4, 4.6, 0xd8d6d0); K.colCirc(cx, cz, 1.9, yy - 2, yy + 24); }
        if (k % 3 === 0) { const cx = lx + ux * d, cz = lz + uz * d, yy = gy(cx, cz); K.box(cx, yy + 24.4, cz, 4, 1.2, 32, 0xe6e3dc, rr); } }
      { const pts = []; for (let k = 0; k <= 16; k++) pts.push([lx + ux * (LN_R + 10 + k * 15), lz + uz * (LN_R + 10 + k * 15)]); K.ribbon(pts, 16, 0xe9e6dc, gy, 0.12); }
      const plx = lx + ux * (LN_R + 260), plz = lz + uz * (LN_R + 260), ply = gy(plx, plz); K.cyl(plx, ply - 0.6, plz, 46, 46, 0.8, 0xdedad0, 32);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, ax = plx + Math.cos(a) * 38, az = plz + Math.sin(a) * 38, ay = gy(ax, az); for (const s of [-1, 1]) { K.box(ax + Math.cos(a + 1.57) * 5 * s, ay - 1, az + Math.sin(a + 1.57) * 5 * s, 2.4, 16 - (i % 2) * 7, 2.4, 0xece6d8); K.colCirc(ax + Math.cos(a + 1.57) * 5 * s, az + Math.sin(a + 1.57) * 5 * s, 1.7, ay - 2, ay + 16); } if (i % 2 === 0) K.box(ax, ay + 15, az, 13, 1.6, 2.6, 0xece6d8, -a); }
      label('Palace Approach', plx, ply + 26, plz, '#d8deff'); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.95, x = lx + Math.cos(a) * (LN_R + 95), z = lz + Math.sin(a) * (LN_R + 95), yy = gy(x, z), h = 120 + (9 - i) * 9;
      if (Math.abs(x) > BW_HALF - 60 || Math.abs(z) > BW_HALF - 60) continue;
      K.box(x, yy - 2, z, 22, h, 22, 0xf4f2ee, a).box(x, yy + h - 2, z, 26, 3, 26, 0x23262e, a).box(x, yy + h + 1, z, 16, 12, 16, 0xf4f2ee, a).cyl(x, yy + h + 13, z, 8, 0, 14, 0xe0ded8, 4, false);
      for (let k = 1; k < 5; k++) K.box(x, yy + k * h / 5, z, 22.4, 1.2, 22.4, 0xd8d6d0, a);
      const bx = lx + Math.cos(a) * (LN_R + 42), bz = lz + Math.sin(a) * (LN_R + 42); K.box(bx, yy + h * 0.6, bz, 8, 2, 80, 0xe6e3dc, -a + Math.PI / 2);
      K.colBox(x, z, 11, 11, -a, yy - 3, yy + h + 30, 1); label('Tower of the ' + ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'][i] + ' Espada', x, yy + h + 36, z, '#d8deff'); }
    const inH = (x, z) => zoneAt(x, z) === 'hueco' && Math.hypot(x - lx, z - lz) > LN_R + 130 && !(Math.hypot(x - (lx + LNU[0] * (LN_R + 260)), z - (lz + LNU[1] * (LN_R + 260))) < 70) && Math.abs(x) < BW_HALF - 300 && Math.abs(z) < BW_HALF - 300 && Math.abs(x) > 230;
    let n = 0; for (let i = 0; i < 5000 && n < 760; i++) { const x = -160 - r() * 2100, z = 260 + r() * 2100; if (!inH(x, z)) continue; const m = SPOTS.hm_menos; if (Math.hypot(x - m.x, z - m.z) < 260) continue; quartzTree(x, z, 0.8 + r() * 0.6); n++; }
    { const m = SPOTS.hm_menos; for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = 60 + r() * 190, x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d; if (Math.abs(z) > BW_HALF - 290) continue; quartzTree(x, z, 2.4 + r() * 1.6); } label('Menos Forest', m.x, gy(m.x, m.z) + 48, m.z, '#d8deff'); }
    // bone ribs (giant fallen Hollow remains) and white pillars
    for (let i = 0; i < 14; i++) { const x = -400 - r() * 1700, z = 450 + r() * 1700; if (!inH(x, z)) continue; const y = gy(x, z), a = r() * 6.28, ca = Math.cos(a), sa = Math.sin(a);
      for (let k = -3; k <= 3; k++) { const px = x + ca * k * 5, pz = z + sa * k * 5; for (const s of [-1, 1]) K.spike([px - sa * 6 * s, y - 1, pz + ca * 6 * s], [px - sa * 2 * s, y + 13 - Math.abs(k), pz + ca * 2 * s], 0.7, 0xece6d8); } K.colCirc(x, z, 7, y - 2, y + 12); }
    for (let i = 0; i < 40; i++) { const x = -300 - r() * 1900, z = 400 + r() * 1900; if (!inH(x, z)) continue; const y = gy(x, z), h = 10 + r() * 30; K.cyl(x, y - 2, z, 2.5 + r() * 2, 1 + r() * 1.5, h, 0xe9e6dc, 6); K.colCirc(x, z, 3.5, y - 2, y + h); }
    // the sand caves: a mouth in a rock mound by the south-west mountains
    { const c = SPOTS.hm_caves, y = gy(c.x, c.z); K.dome(c.x, y - 6, c.z, 34, 0xcfcabb, Math.PI / 2, 12, 5); K.box(c.x + 24, y - 1, c.z - 24, 16, 13, 4, 0x15161c, Math.PI / 4); K.colCirc(c.x, c.z, 32, y - 8, y + 30); label('Sand Caves', c.x + 30, y + 26, c.z - 30, '#d8deff'); }
    label('Hueco Mundo', -1100, gy(-1100, 860) + 16, 860, '#d8deff');
  }
  // ===================== THE CROSSROADS: the Senkaimon, signposts, forest; the Garganta =====================
  { const [gx, gz] = GATE, y = gy(gx, gz);
    for (const s of [-1, 1]) { K.box(gx + 10 * s, y - 1, gz, 3.2, 25, 3.2, 0x2c2420, 0, 'L'); K.colBox(gx + 10 * s, gz, 1.6, 1.6, 0, y - 2, y + 24, 1); K.box(gx + 4.3 * s, y, gz, 8.2, 19, 0.5, 0xf2eee2, 0, 'L'); for (let k = 1; k < 5; k++) K.box(gx + 4.3 * s, y + k * 3.8, gz, 8.3, 0.25, 0.6, 0x3a2c22, 0, 'L'); K.box(gx + 8.3 * s, y, gz, 0.4, 19, 0.6, 0x3a2c22, 0, 'L'); }
    K.colBox(gx, gz, 8.6, 0.4, 0, y - 1, y + 19); K.box(gx, y + 19, gz, 24, 2.2, 3, 0x2c2420, 0, 'L').box(gx, y + 23, gz, 27, 1.6, 3.4, 0x2c2420, 0, 'L').hip(gx, y + 24.5, gz, 30, 4, 7, C.slate, 0, 'L');
    label('Senkaimon', gx, y + 33, gz, '#ffffff');
    const sign = (x, z, text) => { const yy = gy(x, z); K.cyl(x, yy - 0.5, z, 0.25, 0.25, 3.4, C.dwood, 4, false); K.colCirc(x, z, 0.3, yy - 1, yy + 3.4); label(text, x, yy + 4.4, z, '#ffe9c0', 0.55); };
    sign(-12, 112, '↑ Soul Society (north)'); sign(12, 112, '↘ Karakura Town'); sign(-20, 125, '↙ Hueco Mundo'); sign(20, 125, '↖ Quincy Territory');
    // forest around the meadow and through the outskirts / Rukongai
    let n = 0; for (let i = 0; i < 9000 && n < 1500; i++) { const x = (r() - 0.5) * 2 * (BW_HALF - 340), z = -2060 + r() * 2400; const zn = zoneAt(x, z); if (zn !== 'crossroads' && zn !== 'rukongai') continue;
      if (dSS(x, z) < SS_R + 30 || Math.hypot(x - gx, z - gz) < 150 || dQC(x, z) < QC_R + 60) continue; if (Math.abs(x) < 16 && z > -700 && z < 40) continue; // keep the main road clear
      if (zn === 'rukongai') { const a = Math.atan2(z - SS[1], x - SS[0]); if (rad.some(ra => ra !== null && Math.abs(Math.atan2(Math.sin(a - ra), Math.cos(a - ra))) * dSS(x, z) < 40)) continue; if (r() < 0.45) continue; }
      if (zn === 'crossroads' && z > 260 && Math.abs(x) > 150) continue; pine(x, z, 0.8 + r() * 0.7); n++; }
    // the Garganta: a black rift on the north wall of the pass
    { const z = PASS_Z - 58, yy = gy(0, PASS_Z); K.box(0, yy, z, 26, 34, 2, 0x07060c, 0, 'L'); for (const s of [-1, 1]) K.box(13.5 * s, yy, z, 1.4, 34, 2.4, 0x7b4fd0, 0, 'L'); K.box(0, yy + 33.5, z, 28, 1.4, 2.4, 0x7b4fd0, 0, 'L'); K.colBox(0, z, 14, 1.4, 0, yy - 1, yy + 35); label('Garganta Pass', 0, yy + 42, PASS_Z, '#c9b8ff'); }
  }
}

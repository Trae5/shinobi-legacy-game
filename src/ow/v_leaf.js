import { bdReserve } from '../bd/sites.js'; // v1.120.12
import * as SB from './setback.js'; // v1.121 MAP FIX (rg) HOOK
// 1.2 OPEN WORLD · HIDDEN LEAF (lazy chunk site/ow_leaf.js). The classic hub (plaza, Hokage Ward ring, missions, NPCs, shrines,
// bosses) stays exactly where it was; around it the Leaf now spreads ~400 m west to a great wall with five gates and watchtowers,
// with districts, streets and dozens of distinct buildings. Original designs, built from code. Later workers: add to DISTRICTS/LANDMARKS.
export default function leafWorld(ctx) {
  const { A, GB, shade, rng, site } = ctx; const R = ctx.D.REG; const W = R.LEAF_WALL; const P = A.PAL.leaf; const rnd = rng(1101);
  const pick = a => a[Math.floor(rnd() * a.length)];
  const foot = []; // reserved footprints [x, z, r]
  const reserve = (x, z, r) => foot.push([x, z, r]); const free = (x, z, r) => !foot.some(([a, b, c]) => Math.hypot(x - a, z - b) < c + r);
  const insideCity = (x, z, pad) => R.inLeaf(x, z) && R.polyDist(W, x, z) > pad;
  // the classic hub keeps its ground: the ring, the Training Fields and the cliff stay clear
  bdReserve('leaf', reserve); // v1.120.12 the Academy, Hospital and Armory on Hokage Avenue
  const LD = ctx.D.TER.LOC.district; reserve(0, 0, 46); reserve(LD[0], LD[1], 30); /* v1.121 MAP FIX (rg) HOOK: the Training Fields yard (moved beside the avenue) */ for (let x = -86; x <= 86; x += 12) reserve(x, 62, 9);
  // ---------- THE GREAT WALL ----------
  const gates = new Map(R.LEAF_GATES.map(g => [g.i, g]));
  const NV = W.length; const out = (i) => { const a = W[i], b = W[(i + 1) % NV]; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); let nx = dz / L, nz = -dx / L; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (R.inLeaf(mx + nx * 6, mz + nz * 6)) { nx = -nx; nz = -nz; } return [nx, nz]; };
  const WALL_H = 12.5, TH = 3.4, stone = 0xe6dac2, stoneD = 0xc4b8a2, wood = 0x5e3d27, red = 0xc8462c;
  for (let e = 0; e < NV - 1; e++) { // the last edge (back to the start) is the Guardian Cliff itself
    const a = W[e], b = W[e + 1]; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L; const yaw = Math.atan2(ux, uz);
    const s0 = gates.has(e) ? 8.5 : 0, s1 = gates.has(e + 1) ? 8.5 : 0; const n = Math.max(1, Math.round((L - s0 - s1) / 9)), seg = (L - s0 - s1) / n;
    for (let k = 0; k < n; k++) { const t0 = s0 + k * seg, cx = a[0] + ux * (t0 + seg / 2), cz = a[1] + uz * (t0 + seg / 2);
      const ga = ctx.ground(a[0] + ux * t0, a[1] + uz * t0), gb = ctx.ground(a[0] + ux * (t0 + seg), a[1] + uz * (t0 + seg)), gc = ctx.ground(cx, cz); const lo = Math.min(ga, gb, gc) - 2.2, top = Math.max(ga, gb, gc) + WALL_H;
      const g = ctx.gb(cx, cz).at(cx, 0, cz, yaw), gl = ctx.glow(cx, cz).at(cx, 0, cz, yaw);
      g.box(0, lo, 0, TH, top - lo, seg + 0.05, stone); g.box(0, lo, 0, TH + 0.5, 2.2 + (gc - lo), seg + 0.06, stoneD); // body + footing
      g.box(0, top - 2.3, 0, TH + 0.12, 0.7, seg + 0.07, red); // the crimson band
      g.box(0, top, 0, TH + 0.9, 0.55, seg + 0.08, wood); g.gable(0, top + 0.55, 0, TH + 2.0, seg + 0.1, 1.5, red); // walkway beam + tiled cap
      for (const sx of [-1, 1]) g.box(sx * (TH / 2 + 0.25), lo + 2, -seg / 2 + 0.3, 0.6, top - lo - 2, 0.7, shade(stone, 0.9)); // pilasters
      ctx.col({ x: cx, z: cz, hw: TH / 2 + 0.25, hd: seg / 2 + 0.05, rot: yaw }); }
    // extra watchtowers along long edges
    if (L > 60) { const m = Math.floor(L / 55); for (let q = 1; q <= m; q++) { const t = L * q / (m + 1); if (t < s0 + 12 || t > L - s1 - 12) continue; tower(a[0] + ux * t, a[1] + uz * t, yaw, out(e)); } } }
  for (let i = 0; i < NV; i++) { if (gates.has(i)) gate(i); else if (i !== 0 && i !== NV - 1) tower(W[i][0], W[i][1], 0, null); }
  function tower(x, z, yaw, n) { const y = ctx.ground(x, z), g = ctx.gb(x, z).at(x, 0, z, yaw), gl = ctx.glow(x, z).at(x, 0, z, yaw); const s = 8.6, h = WALL_H + 5.5;
    g.box(0, y - 2.5, 0, s + 0.8, 3, s + 0.8, stoneD); g.box(0, y, 0, s, h, s, stone); g.box(0, y + h - 2.4, 0, s + 0.15, 0.7, s + 0.15, red);
    g.box(0, y + h, 0, s + 1.2, 0.5, s + 1.2, wood); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(sx * (s / 2 - 0.3), y + h + 0.5, sz * (s / 2 - 0.3), 0.5, 3.2, 0.5, wood);
    g.box(0, y + h + 0.5, 0, s - 1.2, 1.1, s - 1.2, 0xf0e2c4); for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2; gl.at(x, 0, z, yaw + a); gl.box(0, y + h + 1.7, s / 2 - 0.85, 2.6, 1.2, 0.08, 0xf2c070); }
    g.at(x, 0, z, yaw); g.hip(0, y + h + 3.7, 0, s + 3.2, s + 3.2, 2.3, red); g.box(0, y + h + 5.4, 0, 2.6, 1.2, 2.6, 0xf0e2c4); g.hip(0, y + h + 6.6, 0, 4.6, 4.6, 1.8, red);
    g.cyl(0, y + h + 8.2, 0, 0.08, 0.08, 4.5, 0x3a2a20, 5); g.box(0.9, y + h + 10.6, 0, 1.8, 1.1, 0.06, 0x3f8a3a);
    ctx.col({ x, z, hw: s / 2 + 0.2, hd: s / 2 + 0.2, rot: yaw }); reserve(x, z, 8); }
  function gate(i) { const a = W[(i + NV - 1) % NV], c = W[i], b = W[(i + 1) % NV]; let ux = b[0] - a[0], uz = b[1] - a[1]; const L = Math.hypot(ux, uz); ux /= L; uz /= L; const yaw = Math.atan2(ux, uz);
    let nx = uz, nz = -ux; if (R.inLeaf(c[0] + nx * 8, c[1] + nz * 8)) { nx = -nx; nz = -nz; } const x = c[0], z = c[1], y = ctx.ground(x, z) - 0.3;
    const g = ctx.gb(x, z).at(x, 0, z, yaw), gl = ctx.glow(x, z).at(x, 0, z, yaw); const half = 7.2, ph = WALL_H + 6, pw = 5.2; const face = (Math.cos(yaw) * nx - Math.sin(yaw) * nz) > 0 ? 1 : -1; // local +x or -x is outward
    for (const s of [-1, 1]) { const pz = s * (half + pw / 2); g.box(0, y - 2.5, pz, pw + 2.4, 3.2, pw + 0.6, stoneD); g.box(0, y, pz, pw + 1.2, ph, pw, stone); for (const hb of [0.25, 0.55, 0.85]) g.box(0, y + ph * hb, pz, pw + 1.4, 0.55, pw + 0.15, wood);
      g.box(0, y + ph, pz, pw + 2, 0.6, pw + 0.8, wood); gl.box(face * (pw / 2 + 0.75), y + 4.6, pz, 0.7, 1.4, 0.9, 0xe9603a); ctx.col({ x: x + Math.sin(yaw) * pz, z: z + Math.cos(yaw) * pz, hw: (pw + 1.2) / 2, hd: pw / 2, rot: yaw }); }
    // lintel bridge + the big roof + the emblem plaque facing out
    g.box(0, y + ph - 4.6, 0, pw + 0.6, 4.6, 2 * half + 0.2, 0xe9ddc6); g.box(0, y + ph - 4.9, 0, pw + 0.9, 0.5, 2 * half + 0.4, wood); g.box(0, y + ph - 1.2, 0, pw + 1.0, 0.6, 2 * half + 2 * pw + 0.6, red);
    g.hip(0, y + ph + 0.6, 0, pw + 4.2, 2 * half + 2 * pw + 4, 3.6, red); g.box(0, y + ph + 3.6, 0, pw * 0.6, 1.6, 2 * half, 0xf0e2c4); g.hip(0, y + ph + 5.2, 0, pw + 1.6, 2 * half + 3, 2.4, red);
    g.cyl(face * (pw / 2 + 0.75), y + ph - 2.4, 0, 2.1, 2.1, 0.3, 0xe8e0cc, 20, true, true); // plaque disc (axis vertical: tilt by building as a thin wall disc below)
    const em = new GB(); em.cyl(0, 0, 0, 2.0, 2.0, 0.25, 0xf4ecd8, 24, true, true); em.cyl(0, 0.25, 0, 1.65, 1.65, 0.06, 0x2f6b3a, 24, true); for (let k = 0; k < 9; k++) { const t = k / 8 - 0.5; em.box(t * 1.6, 0.3, -0.25 * Math.cos(t * 3), 0.24, 0.05, 1.7 - Math.abs(t) * 1.6, 0xd8a83a); }
    // the emblem stands on its edge: rotate the little disc into the plaque plane
    const ex = x + Math.cos(yaw) * face * (pw / 2 + 0.95), ez = z - Math.sin(yaw) * face * (pw / 2 + 0.95), ey = y + ph - 2.4; const geo = em.geometry(); geo.rotateZ(face * Math.PI / 2); geo.rotateY(yaw); geo.translate(ex, ey, ez); ctx.big(x, z, new ctx.T.Mesh(geo, ctx.world.mat));
    // two great doors, swung open inward
    for (const s of [-1, 1]) { const hx = 0, hz = s * half; const dg = ctx.gb(x, z).at(x + Math.sin(yaw) * hz - Math.cos(yaw) * face * 0.2, 0, z + Math.cos(yaw) * hz + Math.sin(yaw) * face * 0.2, yaw - s * face * 1.25);
      dg.box(0, y + 0.1, -s * 3.4, 0.6, WALL_H - 0.4, 6.8, 0x2f4a33); for (const yy of [1.4, 4.6, 7.8, 10.6]) dg.box(0, y + yy, -s * 3.4, 0.75, 0.32, 6.9, 0x4a3a2a); dg.box(0, y + 5.5, -s * 6.4, 0.8, 0.9, 0.6, 0xc9a43a); }
    reserve(x, z, 16); reserve(x - nx * 14, z - nz * 14, 10);
    // banners + lanterns inside, guard booth
    const ix = x - nx * 11, iz = z - nz * 11; for (const s of [-1, 1]) { const bx = ix + Math.sin(yaw) * s * 6, bz = iz + Math.cos(yaw) * s * 6; const bb = ctx.gb(bx, bz).at(0, 0, 0); A.lanternPost(bb, ctx.glow(bx, bz).at(0, 0, 0), bx, bz, ctx.ground(bx, bz), 3.2); } }
  // ---------- STREETS ----------
  const streets = [ // [name, [[x,z],...], half width, kind]
    ['Hokage Avenue', [[-44, 0], [-100, 0], [-160, 0], [-210, 0], [-270, 0], [-330, 0], [-362, 0]], 5.2, 'main'],
    ['Lantern Street', [[-96, -38], [-150, -40], [-210, -40], [-270, -40], [-336, -38]], 3.6, 'st'],
    ['Willow Street', [[-104, 40], [-150, 42], [-210, 42], [-270, 42], [-338, 40]], 3.6, 'st'],
    ['North Lane', [[-128, -78], [-200, -80], [-270, -78], [-318, -66]], 2.8, 'lane'], ['South Lane', [[-150, 78], [-230, 82], [-300, 78]], 2.8, 'lane'],
    ['Wall Walk N', [[-40, -48], [-70, -50], [-96, -62]], 2.6, 'lane'], ...(LD[1] === 0 ? [['Wall Walk S', [[-40, 46], [-80, 54], [-104, 66]], 2.6, 'lane']] : []), // v1.121 MAP FIX (rg) HOOK: the yard took the south wall walk
    // v1.121 MAP FIX (rg) HOOK: the heart of the Leaf is paved too: Hokage Way runs from the Great North Gate through the plaza to the office
    ...SB.HUB_STREETS, // Plaza West narrowed 5.2 -> 3.6 (setback pass: it paved over the Academy and the gate posts)
    ['Gate Road NW', [[-222, -102], [-218, -80], [-210, -40]], 3.2, 'st'], ['Gate Road SW', [[-282, 100], [-278, 82], [-270, 42]], 3.2, 'st'],
    ['Market Cross', [[-120, -78], [-120, -40], [-122, 0], [-120, 40], [-122, 74]], 3.2, 'st'], ['Temple Way', [[-165, -96], [-165, -40], [-165, 0], [-166, 42], [-168, 90]], 3.0, 'st'],
    ['Cedar Row', [[-210, -40], [-210, 42]], 3.0, 'st'], ['Smith Row', [[-255, -92], [-255, -40], [-255, 0], [-255, 42], [-255, 96]], 3.0, 'st'], ['Archer Row', [[-300, -70], [-300, -40], [-300, 0], [-300, 42], [-300, 78]], 3.0, 'st'], ['Far Row', [[-336, -38], [-342, 0], [-338, 40]], 2.8, 'lane'],
    ['East Ring Road', [[0, -46], [22, -42], [40, -16], [44, 6], [42, 30], [30, 48]], 3.0, 'lane'],
  ];
  const segs = []; for (const [nm, pts, w, kind] of streets) for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i], pts[i + 1], w, kind]);
  const SEGS = segs.concat(SB.roadSegs(ctx.D.HGT)); // v1.121 MAP FIX (rg) HOOK
  const off = (x, z, r) => !SEGS.some(([a, b, w]) => R.segDist(x, z, a[0], a[1], b[0], b[1]) < w + SB.EDGE + r + 0.3); // v1.121 MAP FIX (rg) HOOK: props/trees/lamps stay off the paving (crossings too)
  const onStreet = (x, z, pad) => segs.some(([a, b, w]) => R.segDist(x, z, a[0], a[1], b[0], b[1]) < w + pad);
  for (const [a, b, w, kind] of segs) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(1, Math.ceil(L / 8)); const pave = kind === 'main' ? 0xbfb6a6 : kind === 'st' ? 0xb7a58a : 0xa98c66, edge = kind === 'main' ? 0x8f8678 : 0x8a7458;
    for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n; const x0 = a[0] + (b[0] - a[0]) * t0, z0 = a[1] + (b[1] - a[1]) * t0, x1 = a[0] + (b[0] - a[0]) * t1, z1 = a[1] + (b[1] - a[1]) * t1;
      const g = ctx.gb((x0 + x1) / 2, (z0 + z1) / 2).at(0, 0, 0); const p0 = [x0, ctx.ground(x0, z0), z0], p1 = [x1, ctx.ground(x1, z1), z1]; if (!ctx.stoneStreets) { g.ribbon([p0, p1], w + 0.6, edge, 0.06); g.ribbon([p0, p1], w, pave, 0.085); } // v1.121 MAP FIX (rg) HOOK: stone decals below
      if (kind === 'main' && k % 2 === 0) { const dx = (x1 - x0) / (L / n), dz = (z1 - z0) / (L / n); for (const s of [-1, 1]) { const lx = x0 - dz * s * (w + 1.4), lz = z0 + dx * s * (w + 1.4); if (!insideCity(lx, lz, 4) || !free(lx, lz, 1) || !off(lx, lz, 0.2)) continue; A.lanternPost(g, ctx.glow(lx, lz).at(0, 0, 0), lx, lz, ctx.ground(lx, lz), 3.0); ctx.col({ x: lx, z: lz, r: 0.2 }); } } } }
  // v1.121 MAP FIX (rg) HOOK: one stone-paved decal per street segment (ow/roads.js): dense, on the real ground, polygonOffset, no z-fight
  if (ctx.stoneStreets) { const tintK = { main: 0xd8d0c2, st: 0xd2c4ac, lane: 0xc4b294 }, liftK = { main: 0.075, st: 0.062, lane: 0.05 };
    for (const [a, b, w, kind] of segs) { const geo = ctx.stoneStreets.ribbonGeo([a, b], w + 0.5, ctx.ground, tintK[kind], liftK[kind], 2, 4, null, 0.9); if (!geo) continue; const m = new ctx.T.Mesh(geo, ctx.stoneStreets.mat); m.receiveShadow = !ctx.world.mobile; ctx.big((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, m); }
    const pg = ctx.stoneStreets.discGeo(0, 0, 12.6, ctx.ground, 0xd8d0c2, 0.085); const pm = new ctx.T.Mesh(pg, ctx.stoneStreets.plain || ctx.stoneStreets.mat); pm.receiveShadow = !ctx.world.mobile; ctx.big(0, 0, pm);
    // the Hokage office's raised plaza at the head of Hokage Way (the office itself is the classic tower, 2x, in game/world.js)
    const TW = ctx.D.TER.LOC.tower, ox = TW[0], oz = TW[1] - 1, top = ctx.ground(ox, oz) + 1.2; const og = ctx.gb(ox, oz).at(0, 0, 0), ogl = ctx.glow(ox, oz).at(0, 0, 0);
    og.cyl(ox, top - 2.6, oz, 13.4, 13.9, 2.6, 0x9c9488, 36, true); og.cyl(ox, top - 0.12, oz, 13.0, 13.0, 0.16, 0xcfc6b6, 36, true);
    for (let k = 0; k < 4; k++) og.box(ox, top - 1.2 + k * 0.3 - 0.3, oz - 13 - 1.6 + k * 0.6, 8.4, 0.3 + 0.3, 1.2, 0xbdb4a4); // the front steps (walkable ramp below)
    for (const s of [-1, 1]) { A.stoneLantern(og, ogl, ox + s * 6.2, oz - 11.2, top); ctx.col({ x: ox + s * 6.2, z: oz - 11.2, r: 0.5 }); A.stoneLantern(og, ogl, ox + s * 5.4, oz - 15.8, ctx.ground(ox + s * 5.4, oz - 15.8)); ctx.col({ x: ox + s * 5.4, z: oz - 15.8, r: 0.5 }); }
    ctx.pad(ox, oz, { x: ox, z: oz, r: 13.2, top }); ctx.pad(ox, oz - 14.6, { deck: true, x: ox, z: oz - 14.6, hw: 4.2, hd: 1.8, rot: 0, y0: top - 1.2, y1: top }); }
  // lantern strings over Hokage Avenue in the market quarter
  for (let x = -110; x >= -190; x -= 16) { if (Math.abs(x + 210) < 24) continue; const g = ctx.gb(x, 0).at(0, 0, 0), gl = ctx.glow(x, 0).at(0, 0, 0); const y = ctx.ground(x, 0);
    for (const s of [-1, 1]) { g.cyl(x, y, s * 6.6, 0.12, 0.1, 6.4, 0x3a2a20, 6, true); g.box(x, y + 6.2, s * 6.6, 0.5, 0.2, 0.5, 0x3a2a20); ctx.col({ x, z: s * 6.6, r: 0.2 }); }
    for (let k = -5; k <= 5; k++) { const z = k * 1.2, sag = 6.2 - (1 - (k / 5.5) ** 2) * 0.9; g.box(x, y + sag, z - 0.6, 0.05, 0.05, 1.25, 0x2a2018); if (k % 2 === 0) { gl.box(x, y + sag - 0.62, z, 0.34, 0.5, 0.34, k % 4 ? 0xe8503a : 0xf2c060); g.box(x, y + sag - 0.12, z, 0.38, 0.08, 0.38, 0x2a2018); } } }
  // ---------- LANDMARKS ----------
  const L = [];
  // Founders' Plaza: a round plaza on the avenue with the great leaf-and-flame monument
  { const x = -210, z = 0, y = ctx.ground(x, z); const g = ctx.gb(x, z).at(0, 0, 0), gl = ctx.glow(x, z).at(0, 0, 0); g.cyl(x, y - 0.4, z, 19, 19, 0.52, 0xc9c0b0, 32, true); g.cyl(x, y - 0.4, z, 15, 15, 0.56, 0xd8d0c0, 32, true);
    g.cyl(x, y + 0.1, z, 6.2, 6.6, 1.0, 0x9c9488, 16, true); g.cyl(x, y + 0.9, z, 5.4, 5.4, 0.12, 0x5aa8d8, 16, true); g.cyl(x, y + 1.1, z, 1.6, 2.0, 2.6, 0xa8a090, 10, true);
    g.cyl(x, y + 3.7, z, 1.3, 1.0, 5.2, 0xb9b2a4, 8, true); g.cyl(x, y + 8.9, z, 1.6, 1.6, 0.5, 0x8f8678, 8, true);
    const mg = new GB(); mg.blob(0, 0, 0, 1.0, 0x9a7a3a, 1, 3, 0.04); const geo = mg.geometry(); geo.scale(1.5, 2.3, 0.35); geo.translate(x, y + 11.6, z); ctx.big(x, z, new ctx.T.Mesh(geo, ctx.world.mat));
    const st = new GB(); st.cyl(0, 0, 0, 0.08, 0.05, 2.4, 0x7a5a2a, 5); const sg = st.geometry(); sg.rotateZ(0.5); sg.translate(x - 0.6, y + 9.3, z); ctx.big(x, z, new ctx.T.Mesh(sg, ctx.world.mat));
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, lx = x + Math.cos(a) * 13, lz = z + Math.sin(a) * 13; if (Math.abs(Math.sin(a)) < 0.3 || !off(lx, lz, 0.5)) continue; A.stoneLantern(g, gl, lx, lz, ctx.ground(lx, lz)); ctx.col({ x: lx, z: lz, r: 0.5 }); }
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.5, tx = x + Math.cos(a) * 17.5, tz = z + Math.sin(a) * 17.5; if (Math.abs(Math.sin(a)) < 0.35 || !off(tx, tz, 0.45)) continue; A.blossom(g, tx, tz, ctx.ground(tx, tz), 1.3, k); ctx.col({ x: tx, z: tz, r: 0.45 }); }
    ctx.col({ x, z, r: 6.4 }); reserve(x, z, 20); L.push(['Founders\u2019 Plaza', x, z]); }
  // the Five-Storey Pagoda + shrine garden (south-west)
  { const x = -214, z = 64, y = ctx.ground(x, z); const g = ctx.gb(x, z).at(x, 0, z, 0), gl = ctx.glow(x, z).at(x, 0, z, 0); A.pagoda(g, gl, { tiers: 5, w: 8.5, roof: 0x3f5f4a, wall: 0xc8402a, base: y }); ctx.col({ x, z, hw: 5.8, hd: 5.8 });
    const g0 = ctx.gb(x, z).at(0, 0, 0); for (const dz of (off(x, z - 24, 2.6) ? [-16, -24] : [-16])) A.torii(g0, x, z + dz, 0, 1, 0xc8402a); for (const s of [-1, 1]) { A.stoneLantern(g0, ctx.glow(x, z).at(0, 0, 0), x + s * 3.6, z - 11, y); ctx.col({ x: x + s * 3.6, z: z - 11, r: 0.5 }); }
    g0.cyl(x + 16, y - 0.3, z + 6, 7, 7, 0.36, 0x5aa0c8, 18, true); for (const [a, b] of [[x + 12, z - 4], [x + 21, z + 13], [x - 14, z + 8], [x - 12, z - 6]]) { if (!off(a, b, 0.45)) continue; A.blossom(g0, a, b, ctx.ground(a, b), 1.25, a | 0); ctx.col({ x: a, z: b, r: 0.45 }); }
    for (const dz of (off(x, z - 24, 2.6) ? [-16, -24] : [-16])) for (const s of [-1, 1]) ctx.col({ x: x + s * 2.2, z: z + dz, r: 0.35 }); reserve(x, z, 24); L.push(['Five-Storey Pagoda', x, z]); }
  // Leaf Library (north)
  { const x = -142, z = -60, y = ctx.ground(x, z); const g = ctx.gb(x, z).at(x, 0, z, 0), gl = ctx.glow(x, z).at(x, 0, z, 0); A.building(g, gl, { kind: 'hall', w: 24, d: 14, floors: 2, fh: 4.2, wall: 0xf3e6cc, roof: 0x3f6b4a, trim: 0x6b4527, base: y, roofType: 'tiered', lanterns: true });
    for (let k = -2; k <= 2; k++) g.cyl(k * 4.6, y, 8.2, 0.42, 0.42, 4.6, 0xb83a2a, 8, true); g.box(0, y + 4.6, 8.2, 24, 0.5, 2.2, 0x6b4527); ctx.col({ x, z: z + 0.6, hw: 12.4, hd: 8.2 }); reserve(x, z, 17); L.push(['Leaf Library', x, z]); }
  // the bathhouse with steam vents (north-west)
  { const x = -277.5, z = -58, y = ctx.ground(x, z); const g = ctx.gb(x, z).at(x, 0, z, 0.08), gl = ctx.glow(x, z).at(x, 0, z, 0.08); /* v1.121 MAP FIX (rg) HOOK: setback, the bathhouse sat on Archer Row (was -296, -56) */ A.building(g, gl, { kind: 'house', w: 18, d: 12, floors: 2, fh: 3.6, wall: 0xf0e0c4, roof: 0x51627a, trim: 0x5e3d27, base: y, roofType: 'gable', lanterns: true });
    for (const sx of [-5, 5]) { g.box(sx, y + 7.2, -2, 1.4, 4.8, 1.4, 0x8a8478); g.box(sx, y + 12, -2, 1.8, 0.4, 1.8, 0x5e3d27); } g.box(0, y + 1.2, 6.2, 6, 1.6, 0.1, 0x3060a0); ctx.col({ x, z, hw: 9.2, hd: 6.2, rot: 0.08 }); reserve(x, z, 14); L.push(['Hot Spring Bathhouse', x, z]); }
  // two clan compounds: walled yards with a gatehouse and three halls
  for (const [x, z, ry, rc] of [[-187.5, -60.5, 0, 0x8a4a2e], [-144.3, 60.5, Math.PI, 0x3f6b4a]]) { const y = ctx.ground(x, z); const g = ctx.gb(x, z).at(x, 0, z, ry), gl = ctx.glow(x, z).at(x, 0, z, ry); const w = 33, d = 24; // v1.121 MAP FIX (rg) HOOK: setback, both compounds sat across a crossing (Smith Row x North Lane, Temple Way); now each fills its own block
    for (const [px, pz, len, rot] of [[0, -d / 2, w, Math.PI / 2], [-w / 2, 0, d, 0], [w / 2, 0, d, 0]]) g.box(px, y - 1, pz, 0.9, 4.2, len, 0xe9ddc6, rot); for (const s of [-1, 1]) g.box(s * (w / 4 + 2.2), y - 1, d / 2, 0.9, 4.2, w / 2 - 4.4, 0xe9ddc6, Math.PI / 2);
    g.box(0, y + 3.2, -d / 2, 1.3, 0.4, w + 0.6, rc, Math.PI / 2); g.box(-w / 2, y + 3.2, 0, 1.3, 0.4, d + 0.6, rc); g.box(w / 2, y + 3.2, 0, 1.3, 0.4, d + 0.6, rc);
    for (const s of [-1, 1]) g.box(s * 2.6, y, d / 2, 1.2, 5.6, 1.2, 0x5e3d27); g.hip(0, y + 5.6, d / 2, 8, 3, 1.4, rc);
    for (const [hx, hz, hw, hd] of [[0, -4, 14, 8], [-11, 4, 7, 7], [11, 4, 7, 7]]) { g.at(x + hx * Math.cos(ry) + hz * Math.sin(ry), 0, z - hx * Math.sin(ry) + hz * Math.cos(ry), ry); gl.at(x + hx * Math.cos(ry) + hz * Math.sin(ry), 0, z - hx * Math.sin(ry) + hz * Math.cos(ry), ry); A.building(g, gl, { kind: 'house', w: hw, d: hd, floors: 1, fh: 3.8, wall: 0xf5ecd8, roof: rc, base: y }); }
    const c = Math.cos(ry), s2 = Math.sin(ry); const wc = (lx, lz, hw, hd, rot = 0) => ctx.col({ x: x + lx * c + lz * s2, z: z - lx * s2 + lz * c, hw, hd, rot: ry + rot });
    wc(0, -d / 2, w / 2, 0.5); wc(-w / 2, 0, 0.5, d / 2); wc(w / 2, 0, 0.5, d / 2); wc(-(w / 4 + 2.2), d / 2, w / 4 - 2.2, 0.5); wc(w / 4 + 2.2, d / 2, w / 4 - 2.2, 0.5); wc(0, -4, 7.2, 4.2); wc(-11, 4, 3.7, 3.7); wc(11, 4, 3.7, 3.7);
    reserve(x, z, 22); L.push([ry ? 'Cedar Clan Compound' : 'Iron Clan Compound', x, z]); }
  // the Leaf Arena (exam stadium) near the west gate
  { const x = -312, z = 60, y = ctx.ground(x, z), r0 = 11, r1 = 17; const g = ctx.gb(x, z).at(0, 0, 0), gl = ctx.glow(x, z).at(0, 0, 0); const N = 28;
    for (let k = 0; k < N; k++) { const a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2; if (k === 7 || k === 21) continue; for (let t = 0; t < 4; t++) { const rr = r0 + t * 1.5, hh = 1.6 + t * 1.6; const am = (a0 + a1) / 2;
      g.box(x + Math.cos(am) * (rr + 0.75), y - 0.5, z + Math.sin(am) * (rr + 0.75), 1.5, hh, 2 * Math.PI * (rr + 0.75) / N + 0.1, t % 2 ? 0xd9cdb6 : 0xcbbfa8, Math.PI / 2 - am); }
      const am = (a0 + a1) / 2; g.box(x + Math.cos(am) * (r1 + 0.6), y - 0.5, z + Math.sin(am) * (r1 + 0.6), 1.0, 9.6, 2 * Math.PI * (r1 + 0.6) / N + 0.1, 0xe6dac2, Math.PI / 2 - am); g.box(x + Math.cos(am) * (r1 + 0.6), y + 9.1, z + Math.sin(am) * (r1 + 0.6), 1.6, 0.6, 2 * Math.PI * (r1 + 0.6) / N + 0.2, 0xc8462c, Math.PI / 2 - am);
      if (k % 4 === 0) { gl.box(x + Math.cos(am) * (r1 + 1.2), y + 6, z + Math.sin(am) * (r1 + 1.2), 0.5, 0.8, 0.5, 0xe9603a); } ctx.col({ x: x + Math.cos(am) * (r1 + 0.6), z: z + Math.sin(am) * (r1 + 0.6), hw: 0.6, hd: Math.PI * (r1 + 0.6) / N + 0.1, rot: Math.PI / 2 - am }); }
    g.cyl(x, y - 0.35, z, r0, r0, 0.4, 0xd9c49a, 24, true); reserve(x, z, r1 + 3); L.push(['Leaf Arena', x, z]); }
  // Lantern Park: a pond with a red arched bridge and blossom trees
  { const x = -110, z = 52, y = ctx.ground(x, z); const g = ctx.gb(x, z).at(0, 0, 0); g.cyl(x, y - 0.3, z, 9, 9, 0.35, 0x58a0c8, 20, true); g.cyl(x, y - 0.4, z, 9.8, 9.8, 0.3, 0x9c9488, 20, true);
    const b = ctx.gb(x, z).at(x, 0, z, 0.4); for (let k = 0; k < 10; k++) { const t = k / 9, yy = y + 0.2 + Math.sin(t * Math.PI) * 1.6; b.box(-9 + t * 18 - 0.9, yy, 0, 1.9, 0.18, 2.2, 0xc8402a, Math.PI / 2); for (const s of [-1, 1]) b.box(-9 + t * 18, yy, s * 1.05, 0.1, 0.9, 0.1, 0xc8402a); }
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, tx = x + Math.cos(a) * 12.5, tz = z + Math.sin(a) * 12.5; if (!insideCity(tx, tz, 3) || onStreet(tx, tz, 1.5)) continue; A.blossom(g, tx, tz, ctx.ground(tx, tz), 1.3, k + 4); ctx.col({ x: tx, z: tz, r: 0.45 }); }
    reserve(x, z, 14); L.push(['Lantern Park', x, z]); }
  // ---------- STREET-FRONT BUILDINGS ----------
  const district = (x, z) => x > -170 && Math.abs(z) < 26 ? 'market' : x < -300 ? 'apts' : z > 30 && x > -200 ? 'food' : x < -240 && z < -20 ? 'craft' : 'homes';
  let count = 0; const types = {};
  for (const [a, b, w, kind] of segs) { if (kind === 'lane' && rnd() < 0.3) continue; const dx = b[0] - a[0], dz = b[1] - a[1], Ls = Math.hypot(dx, dz), ux = dx / Ls, uz = dz / Ls;
    for (const side of [-1, 1]) { let t = 4; while (t < Ls - 4) { const lw = 7 + rnd() * 6, ld = 7 + rnd() * 5; const tm = t + lw / 2; if (tm > Ls - 3) break;
        let set = w + 1.6 + ld / 2; const nx = -uz * side, nz = ux * side; let x = a[0] + ux * tm + nx * set, z = a[1] + uz * tm + nz * set; const rr = Math.max(lw, ld) * 0.62;
        if (insideCity(x, z, rr + 5) && free(x, z, rr) && !onStreet(x, z, rr * 0.75)) { const yaw = Math.atan2(-nx, -nz); const ds = district(x, z); const y = ctx.ground(x, z);
          const o = { w: lw, d: ld, wall: pick(P.wall), roof: pick(P.roof), trim: P.trim, base: y };
          if (ds === 'market' || (ds === 'food' && rnd() < 0.7)) Object.assign(o, { kind: 'shop', floors: 1 + (rnd() < 0.7 ? 1 : 0), awn: pick([0xc8402a, 0x3a7a3a, 0xd9a03a, 0x7a3a8a, 0x2f6aa0, 0xe07a30]), signC: pick([0x3a2418, 0x7a1c1c, 0x24402a]) });
          else if (ds === 'apts' || (ds === 'homes' && rnd() < 0.25)) Object.assign(o, { kind: 'apt', floors: 3 + Math.floor(rnd() * 3), w: Math.max(lw, 9), d: Math.max(ld, 8), tankC: pick([0x8fa3b0, 0xb8b0a0, 0x9aaa8a]) });
          else Object.assign(o, { kind: 'house', floors: 1 + (rnd() < 0.55 ? 1 : 0) + (ds === 'craft' && rnd() < 0.3 ? 1 : 0), roofType: rnd() < 0.35 ? 'gable' : 'hip', lanterns: rnd() < 0.4 });
          if (o.kind === 'apt' && !(insideCity(x, z, Math.max(o.w, o.d) * 0.62 + 5) && free(x, z, Math.max(o.w, o.d) * 0.62))) { t += 2; continue; }
          { const rr2 = Math.max(o.w, o.d) * 0.62, p = SB.setBack(SEGS, x, z, nx, nz, o.w / 2, o.d / 2, yaw, o.kind === 'shop' ? SB.AWN : SB.EAVE, (px, pz) => insideCity(px, pz, rr2 + 5) && free(px, pz, rr2)); if (!p) { t += 2.5; continue; } x = p[0]; z = p[1]; o.base = ctx.ground(x, z); } // v1.121 MAP FIX (rg) HOOK: setback, walls 1.5 m off the paving, eaves/awnings clear of it (ow/setback.js)
          const g = ctx.gb(x, z).at(x, 0, z, yaw), gl = ctx.glow(x, z).at(x, 0, z, yaw); A.building(g, gl, o); ctx.col({ x, z, hw: o.w / 2 + 0.25, hd: o.d / 2 + 0.25, rot: yaw }); reserve(x, z, Math.max(o.w, o.d) * 0.6); count++; types[o.kind] = (types[o.kind] || 0) + 1;
          // street props
          if (rnd() < 0.35) { const px = x + nx * -(o.d / 2 + 1.2) + ux * (o.w / 2 - 0.6), pz = z + nz * -(o.d / 2 + 1.2) + uz * (o.w / 2 - 0.6); if (off(px, pz, 0.75)) { const pg = ctx.gb(px, pz).at(px, 0, pz, yaw); const py = ctx.ground(px, pz); if (rnd() < 0.5) { pg.cyl(0, py, 0, 0.42, 0.38, 0.95, 0x8a5a2a, 8, true); pg.cyl(0.9, py, 0.1, 0.42, 0.38, 0.95, 0x7a4e26, 8, true); } else { pg.box(0, py, 0, 1.0, 0.9, 1.0, 0xa87a44); pg.box(0.2, py + 0.9, 0.1, 0.8, 0.7, 0.8, 0x9a6e3c, 0.3); } ctx.col({ x: px, z: pz, r: 0.75 }); } }
          t += lw + 1.4 + rnd() * 2.5; } else t += 2.5; } } }
  // trees in the yards between streets
  for (let k = 0; k < 900; k++) { const x = -360 + rnd() * 400, z = -110 + rnd() * 220; if (!insideCity(x, z, 5) || !free(x, z, 2.2) || onStreet(x, z, 2.5)) continue; const g = ctx.gb(x, z).at(0, 0, 0); const y = ctx.ground(x, z); if (rnd() < 0.3) A.blossom(g, x, z, y, 1.0 + rnd() * 0.4, k); else A.tree(g, x, z, y, 1.0 + rnd() * 0.5, pick([0x4f8f3e, 0x5c9c45, 0x47853a, 0x3f7d36]), 0x6e4a2c, k); ctx.col({ x, z, r: 0.4 }); reserve(x, z, 3.2); }
  ctx.info = { buildings: count, types, landmarks: L, gates: R.LEAF_GATES.map(g => [g.name, W[g.i][0], W[g.i][1]]), streets: streets.map(s => s[0]) }; ctx.world.streets = (ctx.world.streets || []).concat(streets.map(s => [s[1], s[2]]));
  return ctx.info;
}

// 1.2 OPEN WORLD · HIDDEN SAND (lazy chunk site/ow_sand.js): a desert fortress in a canyon basin. A 16 m sandstone rampart with
// round bastions rings the village, and over everything rises the SAND DOME: a vast ribbed shell of sandstone arches with a veil of
// flowing sand between them (original design). Inside: radial streets, adobe houses with domes, windcatchers, palms, the palace ward.
import { setup } from './vcommon.js';
export default function sandWorld(ctx) {
  const { A, GB, shade } = ctx; const S = setup(ctx); const P = A.PAL.sand; const { cx, cz, rnd, pick } = S; const base = ctx.site.base;
  const RAMP = 176; const toRoad = (wx, wz) => Math.atan2(wz - cz, wx - cx);
  const gN = toRoad(-1640, 1270), gNE = toRoad(-1460, 1350), gW = Math.PI, gS = Math.PI / 2;
  const gates = [{ a: gN, w: 8 }, { a: gNE, w: 8 }, { a: gW, w: 7 }, { a: gS, w: 7 }];
  // core reserve: the classic hub layout (palace ward, bazaar, cisterns, workshop, Dune Sea pass at local -72,0)
  S.reserve(0, 0, 48); S.reserve(-72, 0, 30); S.reserve(-50, 0, 10);
  // ---------- the rampart ----------
  const sw = 0xd9b27a, swD = 0xc19659, teal = 0x2fa3a0, cloth = 0xb8463a;
  S.ringWall(RAMP, 16, 5.2, gates, (g, gl, y, len, k) => { g.box(0, y - 3, 0, 5.2, 19, len, k % 2 ? sw : shade(sw, 0.96)); g.box(0, y - 3, 0, 6.0, 4.5, len + 0.02, swD); g.box(0, y + 13.4, 0, 5.8, 0.6, len + 0.04, 0xe3c48a);
    for (const s of [-1, 1]) g.box(s * 2.5, y + 14, 0, 0.8, 1.6, len * 0.45, sw); if (k % 3 === 0) gl.box(2.75, y + 9, 0, 0.1, 1.4, 0.8, 0x3a2a20); });
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + 0.1; if (gates.some(g => Math.abs(Math.atan2(Math.sin(a - g.a), Math.cos(a - g.a))) < 0.12)) continue; const lx = Math.cos(a) * RAMP, lz = Math.sin(a) * RAMP, y = S.y(lx, lz);
    const g = S.g(lx, lz, 0), gl = S.gl(lx, lz, 0); g.cyl(0, y - 3, 0, 6.2, 5.6, 25, sw, 12, true); g.cyl(0, y + 22, 0, 6.4, 6.4, 0.7, 0xe3c48a, 12, true); for (let m = 0; m < 10; m++) { const b = m / 10 * Math.PI * 2; g.box(Math.cos(b) * 5.8, y + 22.7, Math.sin(b) * 5.8, 1.2, 1.4, 1.2, sw, -b); }
    g.cyl(0, y + 22.7, 0, 3.4, 0.4, 3.2, k % 2 ? teal : cloth, 10, false); for (let w = 0; w < 4; w++) { const b = w / 4 * Math.PI * 2 + a; gl.box(Math.cos(b) * 6.0, y + 16, Math.sin(b) * 6.0, 0.9, 1.6, 0.9, 0x3a2a20, -b); } S.col(lx, lz, { r: 6.2 }); }
  for (const gt of gates) { const lx = Math.cos(gt.a) * RAMP, lz = Math.sin(gt.a) * RAMP, y = S.y(lx, lz); const g = S.g(lx, lz, -gt.a), gl = S.gl(lx, lz, -gt.a); const half = gt.w + 1;
    for (const s of [-1, 1]) { g.box(0, y - 3, s * (half + 3.5), 9, 24, 7, sw); g.box(0, y + 21, s * (half + 3.5), 9.6, 0.7, 7.6, 0xe3c48a); g.cyl(0, y + 21.7, s * (half + 3.5), 3.2, 0.3, 3.4, teal, 10, false); S.col(lx + Math.sin(gt.a) * -s * (half + 3.5), lz + Math.cos(gt.a) * s * (half + 3.5), { hw: 4.6, hd: 3.6, rot: -gt.a }); gl.box(4.6, y + 4.5, s * (half + 0.2), 0.8, 1.2, 0.8, 0xf0b060); }
    g.box(0, y + 12.5, 0, 9, 8.5, 2 * half + 0.2, sw); g.box(4.55, y + 13.5, 0, 0.12, 5, 2 * half - 3, cloth); g.box(4.65, y + 15.2, 0, 0.12, 1.4, 2 * half - 4, 0xe3c48a); g.box(0, y + 21, 0, 9.6, 0.7, 2 * half + 0.4, 0xe3c48a);
    S.reserve(lx * 0.9, lz * 0.9, 14); }
  // ---------- THE SAND DOME ----------
  { const RD = RAMP + 6, Y0 = base + 15, SY = 0.6, top = Math.PI * 0.44; const rib = 0xc99a5e, ribL = 0xdcb27a; const g = new GB();
    const pt = (a, t) => [cx + Math.cos(a) * Math.cos(t) * RD, Y0 + Math.sin(t) * RD * SY, cz + Math.sin(a) * Math.cos(t) * RD];
    const NR = 24, NT = 16; for (let k = 0; k < NR; k++) { const a = k / NR * Math.PI * 2; for (let j = 0; j < NT; j++) { const t0 = j / NT * top, t1 = (j + 1) / NT * top; const p0 = pt(a, t0), p1 = pt(a, t1);
        const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2, mz = (p0[2] + p1[2]) / 2, len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); g.at(mx, my, mz, 0);
        const seg = new GB(); seg.box(0, -len / 2 - 0.3, 0, 3.6, len + 0.6, 3.0, j % 4 === 0 ? ribL : rib); const geo = seg; // orient: tilt about the tangent
        const tilt = Math.atan2(p1[1] - p0[1], (Math.cos(t1) - Math.cos(t0)) * RD); const c1 = Math.cos(Math.PI / 2 - tilt), s1 = Math.sin(Math.PI / 2 - tilt), ca = Math.cos(a), sa = Math.sin(a);
        for (let q = 0; q < seg.p.length; q += 3) { const x = seg.p[q], y = seg.p[q + 1], z = seg.p[q + 2]; const yy = y * c1 - x * s1 * -1 * 0, rx = x * c1 + y * s1, ry = -x * s1 + y * c1; g.p.push(mx + ca * rx - sa * z, my + ry, mz + sa * rx + ca * z); } for (const v of seg.c) g.c.push(v); } }
    for (const t of [0.12, 0.24, 0.34, top]) { const N = 72; for (let k = 0; k < N; k++) { const a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2; const p0 = pt(a0, t), p1 = pt(a1, t); const w = t === top ? 5 : 2.4, hgt = t === top ? 4 : 2.2;
        g.reset(); g.quad([p0[0], p0[1] - hgt / 2, p0[2]], [p1[0], p1[1] - hgt / 2, p1[2]], [p1[0], p1[1] + hgt / 2, p1[2]], [p0[0], p0[1] + hgt / 2, p0[2]], rib);
        const q0 = pt(a0, t - 0.012 * (w / 2.4)), q1 = pt(a1, t - 0.012 * (w / 2.4)); g.quad([p0[0], p0[1] + hgt / 2, p0[2]], [p1[0], p1[1] + hgt / 2, p1[2]], [q1[0] * 0.995 + cx * 0.005, q1[1] + hgt, q1[2] * 0.995 + cz * 0.005], [q0[0] * 0.995 + cx * 0.005, q0[1] + hgt, q0[2] * 0.995 + cz * 0.005], ribL); } }
    // crown: a golden sun ring over the oculus
    const [tx, ty, tz] = [cx, Y0 + Math.sin(top) * RD * SY, cz]; const rr = Math.cos(top) * RD; g.reset(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; g.box(cx + Math.cos(a) * rr, ty + 1, cz + Math.sin(a) * rr, 3.2, 6, 3.2, 0xd9a43a, -a); }
    const ribs = new ctx.T.Mesh(g.geometry(), ctx.world.mat); ribs.castShadow = false; ribs.name = 'sandDome'; ctx.world.landmark(ribs, cx, cz);
    // the veil: a translucent shell of drifting sand between the ribs
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c2 = cv.getContext('2d'); c2.fillStyle = 'rgb(226,190,128)'; c2.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 520; i++) { const y = Math.random() * 256, x = Math.random() * 256, l = 20 + Math.random() * 90; c2.strokeStyle = `rgba(${250 - Math.random() * 40},${220 - Math.random() * 40},${160 - Math.random() * 50},${0.25 + Math.random() * 0.45})`; c2.lineWidth = 1 + Math.random() * 3; c2.beginPath(); c2.moveTo(x, y); c2.bezierCurveTo(x + l * 0.3, y + 6, x + l * 0.7, y - 6, x + l, y + 2); c2.stroke(); }
    const tex = new ctx.T.CanvasTexture(cv); tex.wrapS = tex.wrapT = ctx.T.RepeatWrapping; tex.repeat.set(10, 3); tex.colorSpace = ctx.T.SRGBColorSpace;
    const veilG = new ctx.T.SphereGeometry(RD - 1.5, 72, 18, 0, Math.PI * 2, 0, Math.PI / 2 - top * 0.995 + 0.0); veilG.scale(1, SY, 1); // the polar cap is open (the oculus)
    const vg2 = new ctx.T.SphereGeometry(RD - 1.5, 72, 18, 0, Math.PI * 2, Math.PI / 2 - top, top); vg2.scale(1, SY, 1); vg2.translate(cx, Y0, cz);
    const vm = new ctx.T.MeshBasicMaterial({ map: tex, color: 0xffe2a8, transparent: true, opacity: 0.5, side: ctx.T.DoubleSide, depthWrite: false }); const veil = new ctx.T.Mesh(vg2, vm); veil.renderOrder = 2; veil.name = 'sandVeil';
    ctx.world.landmark(veil, cx, cz); ctx.world.animate(dt => { tex.offset.x += dt * 0.012; tex.offset.y += dt * 0.004; });
    veilG.dispose(); }
  // ---------- inner palace ward (the classic hub layout, local coords) ----------
  { const g = S.g(0, 24, 0), y = S.y(0, 24); g.cyl(0, y, 0, 9, 8.5, 6, 0xe0bb85, 20, true); g.dome(0, y + 6, 0, 8.5, 0xd9ae74, 20, 6); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.box(Math.sin(a) * 8.6, y + 3.5, Math.cos(a) * 8.6, 2, 0.7, 0.7, 0x8f6a3e, a); } S.col(0, 24, { r: 9.4 });
    const pl = S.g(0, 0, 0); pl.cyl(0, S.y(0, 0) - 0.4, 0, 14, 14, 0.5, 0xdcc08e, 28, true);
    const wt = S.g(-24, -6, 0); const wy = S.y(-24, -6); for (const [a, b] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) wt.box(a, wy, b, 0.3, 6, 0.3, 0x8f6a3e); wt.cyl(0, wy + 5.9, 0, 2, 2, 2.6, 0xc4935a, 12, true); S.col(-24, -6, { r: 2.2 });
    S.ringWall(42, 3, 1.2, [{ a: -Math.PI / 2, w: 5 }, { a: Math.PI / 2, w: 5 }, { a: Math.PI, w: 5 }], (g2, gl2, yy, len) => { g2.box(0, yy - 0.5, 0, 1.2, 3.6, len, 0xd2a46a); g2.box(0, yy + 3, 0, 1.6, 0.4, len, 0xe3c48a); }, 6); }
  // ---------- streets + the adobe city ----------
  const rad = [-Math.PI / 2, gNE, Math.PI, Math.PI / 2, 0, -Math.PI / 4 - 0.4, Math.PI * 0.75, Math.PI * 0.25 + 0.2, -Math.PI * 0.75 + 0.15].concat([gN]);
  const onSt = S.streets(rad, [70, 112, 148], 3.4, 0xd8b98a, 0xc4a070, 46, RAMP - 6);
  const inside = (lx, lz, r) => { const d = Math.hypot(lx, lz); return d > 50 + r && d < RAMP - 9 - r && !(Math.hypot(lx + 72, lz) < 32 + r); };
  const n = S.fillStreets(onSt, inside, (lx, lz, yaw, w, d) => { const y = S.y(lx, lz); const F = 1 + Math.floor(rnd() * 3); const g = S.g(lx, lz, yaw), gl = S.gl(lx, lz, yaw);
    const o = { kind: rnd() < 0.18 ? 'shop' : 'adobe', w, d, floors: F, fh: 3.2, wall: pick(P.wall), roof: pick(P.roof), trim: P.trim, base: y, plinth: 0xb8925e, domeR: rnd() < 0.45 ? Math.min(w, d) * 0.42 : 0, awn: pick([teal, cloth, 0xe0a040]) };
    A.building(g, gl, o); if (rnd() < 0.22) { g.box(w * 0.3, y + F * 3.2, -d * 0.2, 2.2, 5.5, 2.2, shade(o.wall, 0.95)); for (let s = 0; s < 4; s++) g.box(w * 0.3, y + F * 3.2 + 3.6, -d * 0.2, 2.3, 1.2, 0.5, 0x6a4a2a, s * Math.PI / 2); } // windcatcher
    S.col(lx, lz, { hw: w / 2 + 0.25, hd: d / 2 + 0.25, rot: yaw }); return Math.max(w, d) * 0.6; });
  for (let k = 0; k < 140; k++) { const a = rnd() * Math.PI * 2, r = 52 + rnd() * (RAMP - 62); const lx = Math.cos(a) * r, lz = Math.sin(a) * r; if (!inside(lx, lz, 1.5) || !S.free(lx, lz, 2) || onSt(lx, lz, 1.5)) continue; const g = S.g(lx, lz, rnd() * 6), y = S.y(lx, lz);
    if (rnd() < 0.6) { for (let i = 0; i < 5; i++) g.cyl(i * 0.12, y + i * 1.0, 0, 0.26 - i * 0.02, 0.24 - i * 0.02, 1.02, 0x8a6a44, 6, false); for (let i = 0; i < 6; i++) { const b = i / 6 * 6.283; g.box(0.6 + Math.cos(b) * 1.3, y + 4.7, Math.sin(b) * 1.3, 2.8, 0.08, 0.7, 0x4f9a3a, -b); } S.col(lx, lz, { r: 0.35 }); }
    else { g.box(0, y, 0, 1.0, 0.8, 1.0, 0xb07a46); g.cyl(1.0, y, 0.2, 0.4, 0.35, 0.9, 0xc4935a, 8, true); S.col(lx, lz, { r: 0.8 }); } S.reserve(lx, lz, 2.5); }
  // awnings strung across the bazaar avenue (north gate road)
  for (let r = 54; r < RAMP - 20; r += 13) { const lx = Math.cos(gN) * r, lz = Math.sin(gN) * r; const g = S.g(lx, lz, -gN), y = S.y(lx, lz); g.box(0, y + 5.2, 0, 2.6, 0.1, 9.5, r % 2 ? teal : cloth); for (const s of [-1, 1]) g.cyl(0, y, s * 4.6, 0.14, 0.14, 5.2, 0x8f6a3e, 6); }
  ctx.info = { buildings: n, gates: gates.length, dome: 'ribbed sandstone shell, 24 arches, sand veil' };
  return ctx.info;
}

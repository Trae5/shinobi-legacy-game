// 1.2 OPEN WORLD map image: a shaded relief of the whole world (biome colours, water, snow) + roads, rivers, walls. Built once in
// small slices so it never stalls a frame; the minimap and the full world map both draw from it.
export function mapImage(D, N, done) {
  const R = D.REG, HG = D.HGT, H = R.OW_HALF; const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); const img = g.createImageData(N, N); const s = 2 * H / N;
  const hs = new Float32Array(N * N); let row = 0;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; const cl = t => t < 0 ? 0 : t > 1 ? 1 : t;
  const slice = () => { const t0 = performance.now(); while (row < N && performance.now() - t0 < 8) { const z = -H + (row + 0.5) * s; for (let i = 0; i < N; i++) hs[row * N + i] = HG.owHeight(-H + (i + 0.5) * s, z); row++; }
    if (row < N) return setTimeout(slice, 0); paint(); };
  const paint = () => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, y = hs[k], x = -H + (i + 0.5) * s, z = -H + (j + 0.5) * s;
      const yl = hs[j * N + Math.max(0, i - 1)], yu = hs[Math.max(0, j - 1) * N + i]; const sh = cl(0.78 + ((yl - y) + (yu - y)) * 0.05);
      let c = [104, 160, 74]; const f = Math.hypot(x, z); if (f > 180 && f < 1300) c = mix(c, [64, 112, 52], 0.55 * cl((1300 - f) / 500) * cl((f - 180) / 120) * cl(0.5 + 2 * HG.fbm(x / 380, z / 380, 2)));
      const wd = R.sandW(x, z), wm = R.mesaW(x, z), wl = R.lakeW(x, z), wp = R.peakW(x, z);
      if (wd > 0) c = mix(c, [228, 196, 138], cl(wd * 1.6 - 0.4)); if (wm > 0) c = mix(c, [190, 120, 80], cl(wm * 1.6 - 0.4)); if (wl > 0) c = mix(c, [120, 158, 132], wl * 0.6); if (wp > 0) c = mix(c, [128, 138, 118], wp * 0.6);
      if (y > 85) c = mix(c, [150, 150, 154], cl((y - 85) / 25)); if (y > 120) c = mix(c, [244, 246, 250], cl((y - 120) / 15));
      let r = c[0] * sh, gg = c[1] * sh, b = c[2] * sh; if (y < D.TER.WATER_Y) { const d = cl((D.TER.WATER_Y - y) / 8); r = 70 - 30 * d; gg = 150 - 50 * d; b = 205 - 40 * d; }
      img.data[k * 4] = r; img.data[k * 4 + 1] = gg; img.data[k * 4 + 2] = b; img.data[k * 4 + 3] = 255; }
    g.putImageData(img, 0, 0); const X = x => (x + H) / s, Z = z => (z + H) / s;
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = 'rgba(70,150,215,.95)'; for (const rv of HG.riverLines) { g.lineWidth = Math.max(1.2, 9 / s); g.beginPath(); rv.p.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.stroke(); }
    for (const rd of HG.roadLines) { g.strokeStyle = 'rgba(60,40,24,.55)'; g.lineWidth = Math.max(2.2, 2 * rd.w / s + 1.4); g.beginPath(); rd.p.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.stroke(); g.strokeStyle = '#f0d6a0'; g.lineWidth = Math.max(1.1, 2 * rd.w / s); g.stroke(); }
    g.fillStyle = 'rgba(214,196,160,.35)'; g.strokeStyle = '#c8462c'; g.lineWidth = Math.max(1.5, 3 / s * 2); g.beginPath(); R.LEAF_WALL.forEach((p, i) => i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1]))); g.closePath(); g.fill(); g.stroke();
    for (const id of ['sand', 'mist', 'cloud', 'stone']) { const v = R.VSITES[id]; g.beginPath(); g.arc(X(v.c[0]), Z(v.c[1]), v.r / s, 0, 7); g.fillStyle = 'rgba(214,196,160,.55)'; g.fill(); g.strokeStyle = v.banner; g.lineWidth = Math.max(1.5, 4 / s * 2); g.stroke(); }
    done(cv); };
  slice();
}

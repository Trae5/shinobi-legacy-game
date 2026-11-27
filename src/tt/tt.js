// v1.120.24o TEN-TAILS — full new model (Trae, Nov 11 8:52 PM: "my friend don't like the ten tails model he says it's too ugly").
// An original, code-built colossus: a hunched ashen-violet titan sculpted as smooth blended surfaces (no stuck-together primitives),
// one giant red ringed eye with three rings of comma marks, a jagged horn crown, a gaping toothed maw, long clawed arms, and ten
// thick tapering tails that bend smoothly along their whole length (live tubes re-swept every frame from the shared tail chains).
// PBR (MeshStandardMaterial) skin with generated plates/veins, baked occlusion, a violet fresnel rim, a pulsing vein glow and a dark aura.
// Lazy chunk on the assets host (assets_site/tt.js); bx.js builds it into the same beast record (B) every other beast uses, so the host,
// kit moves, realm, MP remotes and the fusion layer drive it through the same fields (head, jaw, arms, legs, tails, eyes, crown, mouth).
let T, basic, softDot, MS, LOW = false, M4, BG, FA, CT, TINT = null;
const sg = (n) => LOW ? Math.max(4, Math.round(n * 0.6)) : n;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function M(geo, mat, p, s, r) { const m = new T.Mesh(geo, mat); if (p) m.position.set(p[0], p[1], p[2]); if (s) m.scale.set(s[0], s[1], s[2]); if (r) m.rotation.set(r[0], r[1], r[2]); return m; }
const G = (p, r) => { const g = new T.Group(); if (p) g.position.set(p[0], p[1], p[2]); if (r) g.rotation.set(r[0], r[1], r[2]); return g; };
function sprite(c, s, o = 0.6, add = true) { const sp = new T.Sprite(new T.SpriteMaterial({ map: softDot(), color: c, blending: add ? T.AdditiveBlending : 1, transparent: true, depthWrite: false, opacity: o })); sp.scale.setScalar(s); return sp; }
// tiny deterministic noise
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y, z) { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t; const h = (a, b, c) => hash(xi + a, yi + b, zi + c);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w); }

// ---- generated textures: skin plates + veins (tileable), and the ringed eye -------------------------------------------------------
function skinTex() { const N = LOW ? 128 : 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), e = document.createElement('canvas'); e.width = e.height = N; const ge = e.getContext('2d');
  const img = g.createImageData(N, N), d = img.data; seed = 11; const P = []; for (let i = 0; i < 26; i++) P.push([rnd() * N, rnd() * N]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let d1 = 1e9, d2 = 1e9; for (const p of P) { let dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); const dd = Math.sqrt(dx * dx + dy * dy); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
    const edge = clamp((d2 - d1) / 3.5, 0, 1), cell = clamp(d1 / 40, 0, 1); const n = vnoise(x / 14, y / 14, 1) * 0.55 + vnoise(x / 5, y / 5, 7) * 0.14;
    const k = (0.8 + n * 0.25 - cell * 0.08) * (0.84 + 0.16 * edge); const i = (y * N + x) * 4; d[i] = k * 236; d[i + 1] = k * 232; d[i + 2] = k * 240; d[i + 3] = 255; }
  g.putImageData(img, 0, 0); ge.fillStyle = '#000'; ge.fillRect(0, 0, N, N);
  // veins: wandering branching strokes, drawn 3x3 so they wrap; dark in the colour map, glowing in the emissive map
  seed = 29; const veins = []; for (let v = 0; v < 6; v++) { let x = rnd() * N, y = rnd() * N, a = rnd() * 6.28; const pts = [[x, y]]; for (let s = 0; s < 22; s++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * N / 40; y += Math.sin(a) * N / 40; pts.push([x, y]); } veins.push([pts, 0.6 + rnd() * 1.4]); }
  for (const [ctx, col, k] of [[g, 'rgba(30,14,40,0.55)', 1.6], [ge, 'rgba(255,255,255,0.9)', 1]]) for (const [pts, w] of veins) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) { ctx.strokeStyle = col; ctx.lineWidth = w * k * N / 256; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0] + ox * N, p[1] + oy * N) : ctx.moveTo(p[0] + ox * N, p[1] + oy * N)); ctx.stroke(); }
  const mk = (cv) => { const t = new CT(cv); t.wrapS = t.wrapT = 1000; t.colorSpace = 'srgb'; t.anisotropy = 4; return t; }; return [mk(c), mk(e)]; }
function eyeTex() { const N = LOW ? 256 : 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = N / 2;
  g.fillStyle = '#3a0612'; g.fillRect(0, 0, N, N);
  let gr = g.createRadialGradient(R, R, 0, R, R, R * 0.96); gr.addColorStop(0, '#ff5a3a'); gr.addColorStop(0.35, '#ee1c24'); gr.addColorStop(0.8, '#a00818'); gr.addColorStop(1, '#4a0010');
  g.fillStyle = gr; g.beginPath(); g.arc(R, R, R * 0.96, 0, 7); g.fill();
  g.strokeStyle = 'rgba(20,0,4,0.9)'; for (const [r, w] of [[0.95, 0.035], [0.74, 0.016], [0.53, 0.016], [0.32, 0.016]]) { g.lineWidth = w * N; g.beginPath(); g.arc(R, R, r * R, 0, 7); g.stroke(); }
  // three comma marks on each of the three inner rings, staggered
  g.fillStyle = '#12000a'; for (let ring = 0; ring < 3; ring++) { const rr = [0.32, 0.53, 0.74][ring] * R, s = (0.065 + ring * 0.014) * R; for (let k = 0; k < 3; k++) { const a = k * 2.094 + ring * 0.7 + 0.3; const x = R + Math.cos(a) * rr, y = R + Math.sin(a) * rr;
    g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + Math.cos(a + 1.57) * s, y + Math.sin(a + 1.57) * s); g.quadraticCurveTo(x + Math.cos(a - 0.9) * s * 3.2, y + Math.sin(a - 0.9) * s * 3.2, x + Math.cos(a - 1.9) * s * 3.6, y + Math.sin(a - 1.9) * s * 3.6);
    g.quadraticCurveTo(x + Math.cos(a - 1.2) * s * 1.6, y + Math.sin(a - 1.2) * s * 1.6, x + Math.cos(a - 1.57) * s, y + Math.sin(a - 1.57) * s); g.fill(); } }
  gr = g.createRadialGradient(R, R, 0, R, R, R * 0.12); gr.addColorStop(0, '#000'); gr.addColorStop(0.7, '#0a0004'); gr.addColorStop(1, 'rgba(10,0,4,0)'); g.fillStyle = gr; g.beginPath(); g.arc(R, R, R * 0.12, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,220,200,0.55)'; g.beginPath(); g.ellipse(R * 0.72, R * 0.62, R * 0.07, R * 0.045, -0.6, 0, 7); g.fill();
  const t = new CT(c); t.colorSpace = 'srgb'; return t; }

// ---- materials ----------------------------------------------------------------------------------------------------------------------
function rim(m, col, pow = 2.6) { const u = { value: new T.Color(col) }; m.userData.rim = u; m.customProgramCacheKey = () => 'ttRim' + pow;
  m.onBeforeCompile = (s) => { s.uniforms.rimC = u; s.fragmentShader = 'uniform vec3 rimC;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float rk = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); totalEmissiveRadiance += rimC * pow(rk, ' + pow.toFixed(1) + '); }'); }; return m; }

// ---- sculpted surfaces: a star-shaped blend of soft ellipsoid lobes ------------------------------------------------------------------
// field(p) = sum of (1 - q^2)^2 over the lobes (q = distance in lobe radii, scaled so a lone lobe's surface sits on its radii); the mesh is a
// sphere whose every vertex is pushed out along its ray to the outermost point where the field crosses the threshold; normals come from the
// field's gradient (seamless), and a second field read just outside the surface bakes soft occlusion into the vertex colours.
const THR = 0.2, QS = 1 / (1 - Math.sqrt(THR));
function field(L, x, y, z) { let f = 0; for (const l of L) { const dx = (x - l[0]) / l[3], dy = (y - l[1]) / l[4], dz = (z - l[2]) / l[5]; const q = (dx * dx + dy * dy + dz * dz) / QS; if (q < 1) { const k = 1 - q; f += k * k * (l[6] || 1); } } return f; }
function blob(L, o, w, h, tint, opt = {}) { const geo = new T.SphereGeometry(1, sg(w), sg(h)); const P = geo.attributes.position, N = geo.attributes.normal, n = P.count;
  let tmax = 0; for (const l of L) tmax = Math.max(tmax, Math.hypot(l[0] - o[0], l[1] - o[1], l[2] - o[2]) + Math.max(l[3], l[4], l[5]) * 1.25);
  const col = new Float32Array(n * 3), tc = new T.Color(tint), uvA = geo.attributes.uv; const e = 0.02;
  for (let i = 0; i < n; i++) { let dx = P.getX(i), dy = P.getY(i), dz = P.getZ(i); const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
    let t = tmax, st = tmax / 48, hit = 0; for (; t > 0; t -= st) if (field(L, o[0] + dx * t, o[1] + dy * t, o[2] + dz * t) >= THR) { hit = 1; break; }
    if (hit) { let a = t, b = t + st; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (field(L, o[0] + dx * m, o[1] + dy * m, o[2] + dz * m) >= THR) a = m; else b = m; } t = a; } else t = 0.05;
    const x = o[0] + dx * t, y = o[1] + dy * t, z = o[2] + dz * t; P.setXYZ(i, x, y, z);
    let gx = field(L, x - e, y, z) - field(L, x + e, y, z), gy = field(L, x, y - e, z) - field(L, x, y + e, z), gz = field(L, x, y, z - e) - field(L, x, y, z + e); const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl; N.setXYZ(i, gx, gy, gz);
    const occ = field(L, x + gx * 0.55, y + gy * 0.55, z + gz * 0.55); let ao = clamp(1 - occ * 1.6, 0.35, 1); if (opt.under) ao *= 0.78 + 0.22 * clamp(gy * 0.5 + 0.6, 0, 1);
    if (opt.uvz) uvA.setXY(i, x * opt.uvz + 0.5, y * opt.uvz + 0.5);
    col[i * 3] = tc.r * ao; col[i * 3 + 1] = tc.g * ao; col[i * 3 + 2] = tc.b * ao; }
  geo.setAttribute('color', new FA(col, 3)); geo.computeBoundingBox(); geo.computeBoundingSphere(); return geo; }
// the outermost surface point along a ray (to seat eyes, teeth, horns on a blob)
function surf(L, o, d) { let t = 12, st = 0.05; for (; t > 0; t -= st) if (field(L, o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t) >= THR) break; return [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]; }

// ---- swept tubes: static (horns, claws) or live (tails, arms, legs re-swept every frame from their joint chains) ------------------------
function tubeGeo(rs, ns) { const geo = new BG(), nv = (rs + 1) * (ns + 1); geo.setAttribute('position', new FA(new Float32Array(nv * 3), 3)); geo.setAttribute('normal', new FA(new Float32Array(nv * 3), 3));
  const uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3).fill(1); for (let j = 0; j <= ns; j++) for (let i = 0; i <= rs; i++) { const k = j * (rs + 1) + i; uv[k * 2] = i / rs; uv[k * 2 + 1] = j / ns; }
  geo.setAttribute('uv', new FA(uv, 2)); geo.setAttribute('color', new FA(col, 3)); const idx = []; for (let j = 0; j < ns; j++) for (let i = 0; i < rs; i++) { const a = j * (rs + 1) + i, b = a + rs + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } geo.setIndex(idx); geo.userData = { rs, ns }; return geo; }
// Catmull-Rom through the control points, radius eased between them; parallel-transported frames keep the tube from twisting
const _p = [], _t = [];
function sweep(geo, C, R, up, tint, uvL = 1) { const { rs, ns } = geo.userData; const P = geo.attributes.position.array, N = geo.attributes.normal.array, CO = geo.attributes.color.array, U = geo.attributes.uv.array; const n = C.length - 1;
  for (let j = 0; j <= ns; j++) { const s = j / ns * n, i = Math.min(n - 1, Math.floor(s)), f = s - i; const p0 = C[Math.max(0, i - 1)], p1 = C[i], p2 = C[i + 1], p3 = C[Math.min(n, i + 2)]; const f2 = f * f, f3 = f2 * f;
    const q = _p[j] || (_p[j] = [0, 0, 0, 0]), tg = _t[j] || (_t[j] = [0, 0, 0]);
    for (let a = 0; a < 3; a++) { q[a] = 0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * f + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * f2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * f3); tg[a] = 0.5 * ((-p0[a] + p2[a]) + 2 * (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * f + 3 * (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * f2); }
    const ff = f * f * (3 - 2 * f); q[3] = R[i] + (R[i + 1] - R[i]) * ff; const tl = Math.hypot(tg[0], tg[1], tg[2]) || 1; tg[0] /= tl; tg[1] /= tl; tg[2] /= tl; }
  // frames
  let nx = up[0], ny = up[1], nz = up[2]; let length = 0;
  for (let j = 0; j <= ns; j++) { const tg = _t[j], q = _p[j]; const d = nx * tg[0] + ny * tg[1] + nz * tg[2]; nx -= d * tg[0]; ny -= d * tg[1]; nz -= d * tg[2]; let l = Math.hypot(nx, ny, nz); if (l < 1e-4) { nx = tg[1]; ny = -tg[0]; nz = 0.3; l = Math.hypot(nx, ny, nz); } nx /= l; ny /= l; nz /= l;
    const bx = tg[1] * nz - tg[2] * ny, by = tg[2] * nx - tg[0] * nz, bz = tg[0] * ny - tg[1] * nx; if (j) length += Math.hypot(q[0] - _p[j - 1][0], q[1] - _p[j - 1][1], q[2] - _p[j - 1][2]);
    for (let i = 0; i <= rs; i++) { const a = i / rs * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); const k = (j * (rs + 1) + i) * 3; const ox = nx * ca + bx * sa, oy = ny * ca + by * sa, oz = nz * ca + bz * sa;
      // a slightly flattened belly side (sa < 0) and a soft dorsal ridge read better than a perfect pipe
      const r = q[3] * (1 + 0.08 * Math.max(0, ca) * Math.max(0, ca) * ca);
      P[k] = q[0] + ox * r; P[k + 1] = q[1] + oy * r; P[k + 2] = q[2] + oz * r; N[k] = ox; N[k + 1] = oy; N[k + 2] = oz;
      if (tint) { const ao = 0.82 + 0.18 * (0.5 + 0.5 * ca); CO[k] = tint.r * ao; CO[k + 1] = tint.g * ao; CO[k + 2] = tint.b * ao; } U[(j * (rs + 1) + i) * 2 + 1] = length * uvL; } }
  geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true; if (tint) geo.attributes.color.needsUpdate = true; geo.attributes.uv.needsUpdate = true; }
// a curved, faceted, tapering spike (horns, claws, spines)
function spike(pts, r0, mat, rs = 5, ns = 7) { const geo = tubeGeo(rs, sg(ns)); const R = pts.map((_, i) => r0 * Math.pow(1 - i / (pts.length - 1), 1.15) + 0.004); sweep(geo, pts, R, [0, 1, 0.3], null); geo.computeBoundingBox(); geo.computeBoundingSphere(); return new T.Mesh(geo, mat); }

// ---- the creature ----------------------------------------------------------------------------------------------------------------------
export function build(d) { T = d.T; basic = d.basic; softDot = d.softDot; MS = d.MS; LOW = !!d.low;
  M4 = new T.Group().matrix.constructor; BG = new T.Mesh().geometry.constructor; FA = new T.SphereGeometry(1, 3, 2).attributes.position.constructor; CT = softDot().constructor;
  const B = d.newB('tentails', 'biped'); const SK = 0x9e96aa, gl = 0xb08aff;
  const [sMap, vMap] = skinTex(); sMap.repeat.set(3, 2); vMap.repeat.set(3, 2);
  const skin = rim(new MS({ color: 0xffffff, vertexColors: true, map: sMap, emissiveMap: vMap, emissive: 0x9a40ff, emissiveIntensity: 0.55, roughness: 0.74, metalness: 0.05 }), 0x4a2a90, 3.4);
  const tMap = sMap.clone(); tMap.repeat.set(2, 0.35); const vMap2 = vMap.clone(); vMap2.repeat.set(2, 0.35);
  const tskin = rim(new MS({ color: 0xffffff, vertexColors: true, map: tMap, emissiveMap: vMap2, emissive: 0x9a40ff, emissiveIntensity: 0.55, roughness: 0.72, metalness: 0.05 }), 0x4a2a90, 3.4);
  const horn = rim(new MS({ color: 0x3e3646, roughness: 0.48, metalness: 0.1 }), 0x4a3070, 2.4), tooth = new MS({ color: 0xe6dccb, roughness: 0.38, metalness: 0.02, emissive: 0x2a2018 });
  const maw = new MS({ color: 0x24040a, roughness: 0.55, emissive: 0x3a0208, emissiveIntensity: 0.7 });
  B.mats = [skin, tskin, horn]; const tint = TINT = new T.Color(SK);
  const b = B.body; b.position.y = 5.0; b.rotation.x = 0.26;
  // torso: pelvis, belly, deep chest, a great hunched back, shoulder masses and the base of a short thick neck
  const TL = [[0, 0.4, -0.6, 2.0, 1.5, 1.8], [0, 1.5, 0.5, 2.3, 1.9, 2.0], [0, 3.2, 1.25, 2.75, 2.0, 2.1], [0, 4.25, -0.25, 2.7, 2.15, 2.35], [2.75, 4.15, 0.85, 1.65, 1.5, 1.55], [-2.75, 4.15, 0.85, 1.65, 1.5, 1.55], [0, 4.85, 2.15, 1.55, 1.25, 1.45], [0, 2.4, -1.3, 1.6, 1.8, 1.2, 0.8]];
  const torso = M(blob(TL, [0, 2.6, 0.2], 54, 40, SK, { under: 1 }), skin); b.add(torso); B.torso = torso;
  // dorsal plates down the hump
  for (let i = 0; i < 7; i++) { const k = i / 6, a = -0.2 + k * 1.9; const p = surf(TL, [0, 3.0, 0.2], [0, Math.cos(a), -Math.sin(a)]); const h = 0.5 + Math.sin(k * Math.PI) * 0.75;
    b.add(spike([[p[0], p[1] - 0.25, p[2]], [p[0], p[1] + h * 0.5, p[2] - 0.12], [p[0], p[1] + h, p[2] - 0.4]], 0.32, horn, 5, 4)); }
  // head: a heavy brow over one great eye, broad cheeks, a long upper jaw; the upper dome is the see-through chakra pocket the shinobi rides in
  const head = B.head = G([0, 5.15, 3.45]); head.scale.setScalar(1.28); b.add(head); B.neck = head;
  const HL = [[0, 0.3, -0.55, 1.15, 0.95, 1.05], [0.78, 0.8, 0.72, 0.88, 0.4, 0.7], [-0.78, 0.8, 0.72, 0.88, 0.4, 0.7], [0, 0.52, 1.02, 0.55, 0.32, 0.5], [0, 0.08, 0.72, 1.12, 0.78, 0.82], [1.05, -0.22, 0.32, 0.72, 0.72, 0.82], [-1.05, -0.22, 0.32, 0.72, 0.72, 0.82], [0, -0.45, 1.3, 1.22, 0.42, 1.0], [0, -0.7, -0.55, 1.1, 0.85, 0.95]];
  const face = M(blob(HL, [0, 0, 0.3], 44, 34, SK), skin); head.add(face);
  const eo = surf(HL, [0, 0.12, 0], [0, 0, 1]); const ER = 0.9;
  const eye = G([0, 0.12, eo[2] - 0.2]); head.add(eye);
  const eg = new T.SphereGeometry(ER, sg(32), sg(20)); { const P = eg.attributes.position, U = eg.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / (2 * ER) + 0.5, P.getY(i) / (2 * ER) + 0.5); }
  const eyeM = basic(0xffffff, { map: eyeTex() }); const eyeBall = M(eg, eyeM, [0, 0, 0], [1, 0.92, 0.62]); eye.add(eyeBall); B.eyeBall = eyeBall;
  eye.add(M(new T.TorusGeometry(ER * 1.0, ER * 0.09, sg(6), sg(28)), maw, [0, 0, 0.0], [1, 0.92, 0.6]));
  const eGlow = sprite(0xff2a2a, ER * 4.2, 0.5); eGlow.position.z = -0.2; eye.add(eGlow); B.eyes.push(eye); B.eyeGlows.push(eGlow);
  const eGlow2 = sprite(0xff5a3a, ER * 1.6, 0.35); eGlow2.position.z = ER * 0.5; eye.add(eGlow2); B.flick.push(eGlow2);
  // pocket dome (same idea as bx crown(): see-through chakra skull, glowing rim, bright soft core behind the pilot)
  const DL = [[0, 0.85, -0.25, 1.3, 0.95, 1.3]]; const domeG = blob(DL, [0, 0.85, -0.25], 30, 22, 0xb090ff);
  const domeM = new MS({ color: 0x8a6ac8, vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false, roughness: 0.25, metalness: 0.1, emissive: 0x6a3ab8, emissiveIntensity: 0.7 }); const dome = M(domeG, domeM); dome.renderOrder = 7; head.add(dome); B.skull = dome;
  const rimM = basic(gl, { transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false, side: T.BackSide }); const rimS = M(domeG, rimM, [0, 0, 0], [1.04, 1.04, 1.04]); rimS.renderOrder = 8; head.add(rimS); B.rim = rimS;
  const cr = G([0, 0.9, -0.15]); head.add(cr); const inner = M(new T.SphereGeometry(0.85, sg(14), sg(10)), basic(gl, { transparent: true, opacity: 0.1, blending: T.AdditiveBlending, depthWrite: false })); inner.renderOrder = 5; cr.add(inner);
  const core = sprite(0xd8c0ff, 1.4, 0.55); core.scale.set(1.35, 1.75, 1); core.position.set(0, 0.05, -0.25); core.renderOrder = 6; cr.add(core); B.crown = cr; B.gem = inner; B.halo = null; B.gemGlow = core; B.pocketR = 1.2;
  // horn crown: a great swept-back central horn, branching pairs fanning out and back, small jagged spurs between
  const hs = [[0, 1.9, 0.95, 0], [0.62, 1.55, 0.85, 1], [-0.62, 1.55, 0.85, 1], [1.12, 1.25, 0.7, 2], [-1.12, 1.25, 0.7, 2], [1.4, 0.8, 0.5, 3], [-1.4, 0.8, 0.5, 3]];
  hs.forEach(([x, L2, r, tier], i) => { const p = surf(HL.concat(DL), [x * 0.55, 0.3, 0.1], [x * 0.5, 0.85, 0.35]); const sx = Math.sign(x) || 0; L2 *= 1.6;
    const pts = [[p[0], p[1] - 0.3, p[2] + 0.05], [p[0] + sx * L2 * 0.18, p[1] + L2 * 0.38, p[2] - L2 * 0.08], [p[0] + sx * L2 * 0.42, p[1] + L2 * 0.6, p[2] - L2 * 0.45], [p[0] + sx * L2 * 0.62, p[1] + L2 * 0.66, p[2] - L2 * 0.9], [p[0] + sx * L2 * 0.7, p[1] + L2 * 0.8, p[2] - L2 * 1.25]];
    head.add(spike(pts, r * 0.44, horn, 6, 9));
    // jagged branches off the front of each horn
    for (const [k, l] of [[1, 0.45], [2, 0.32]]) { if (tier > 2 && k === 2) continue; const q = pts[k], q2 = pts[k + 1]; const fx = sx || (k === 1 ? 1 : -1);
      head.add(spike([[q[0], q[1] - 0.15, q[2]], [q[0] + fx * l * 0.5, q[1] + l * 0.7, q[2] + l * 0.25], [q[0] + fx * l * 0.9, q[1] + l * 1.25, q[2] + l * 0.05]], r * 0.2, horn, 4, 4)); } });
  // maw: upper fangs on the head, a lower jaw that drops (B.jaw), a dark glowing gullet
  const gul = M(new T.SphereGeometry(1, sg(16), sg(12)), maw, [0, -0.7, 1.0], [1.0, 0.5, 0.85]); head.add(gul);
  const tRow = (par, y, z0, w, up, n, big) => { for (let i = 0; i < n; i++) { const k = i / (n - 1) * 2 - 1; const x = k * w, z = z0 - k * k * 0.55; const fang = Math.abs(k) > 0.7 && big; const l = (fang ? 0.62 : 0.3 + hash(i, y, 3) * 0.18) * (big ? 1 : 0.85);
    const tm = M(new T.ConeGeometry(fang ? 0.1 : 0.065, l, 5), tooth, [x, y + (up ? l / 2 : -l / 2), z], null, [up ? -0.15 : Math.PI + 0.15, 0, k * 0.25]); par.add(tm); } };
  tRow(head, -0.72, 1.95, 0.95, false, LOW ? 9 : 13, true);
  const jaw = B.jaw = G([0, -0.62, 0.15]); head.add(jaw);
  const JL = [[0, -0.34, 0.7, 1.15, 0.36, 1.05], [0, -0.44, 1.3, 0.85, 0.3, 0.55], [0.9, -0.2, 0.15, 0.5, 0.42, 0.62], [-0.9, -0.2, 0.15, 0.5, 0.42, 0.62]];
  jaw.add(M(blob(JL, [0, -0.3, 0.6], 34, 22, SK, { under: 1 }), skin)); tRow(jaw, -0.12, 1.72, 0.85, true, LOW ? 8 : 12, true);
  B.mouth = G([0, -0.75, 1.9]); head.add(B.mouth);
  // limbs: joint chains (the shared gait drives them) skinned by live tubes that re-sweep every frame, so elbows and knees bend smoothly
  const live = []; B.live = live;
  const limb = (par, kids, R, ring, segs) => { const geo = tubeGeo(sg(ring), sg(segs)); const m = new T.Mesh(geo, skin); par.add(m); const o = { geo, kids, R, par, m }; live.push(o); return o; };
  for (const sx of [-1, 1]) { const sh = G([sx * 3.25, 4.05, 1.05]); b.add(sh); const el = G([0, -3.7, 0]); sh.add(el); const hd = G([0, -3.6, 0]); el.add(hd);
    // hand: a broad palm, heavy knuckles and four long hooked claws
    const HD = [[0, -0.45, 0.15, 0.78, 0.62, 0.62], [0, -0.95, 0.45, 0.82, 0.38, 0.55], [sx * 0.55, -0.4, 0.45, 0.32, 0.45, 0.35]];
    hd.add(M(blob(HD, [0, -0.6, 0.25], 26, 20, SK, { under: 1 }), skin));
    for (let i = 0; i < 4; i++) { const k = (i - 1.5) / 1.5; const p = [k * 0.6, -1.1, 0.75 + (1 - Math.abs(k)) * 0.1]; hd.add(spike([p, [p[0] * 1.05, p[1] - 0.45, p[2] + 0.35], [p[0] * 1.1, p[1] - 1.0, p[2] + 0.35], [p[0] * 1.1, p[1] - 1.35, p[2] - 0.05]], 0.15, horn, 5, 6)); }
    hd.add(spike([[sx * 0.75, -0.7, 0.6], [sx * 0.95, -1.05, 0.85], [sx * 0.9, -1.45, 0.75]], 0.13, horn, 5, 4));
    // forearm spines
    for (let i = 0; i < 3; i++) el.add(spike([[sx * 0.55, -0.9 - i * 0.9, -0.35], [sx * 0.9, -0.95 - i * 0.9, -0.85], [sx * 1.0, -1.25 - i * 0.9, -1.35]], 0.18, horn, 4, 4));
    const A = { sh, el, hd, side: sx, rest: 0.18 }; B.arms.push(A);
    limb(b, [[sh, [-sx * 0.5, 0.85, -0.2]], [sh, [0, 0.35, -0.1]], [sh, [0, -0.4, 0]], [sh, [0, -1.8, 0.1]], [el, [0, 0, 0]], [el, [0, -1.8, 0.05]], [hd, [0, 0, 0]], [hd, [0, -0.45, 0.1]]], [0.35, 1.2, 1.42, 1.18, 0.82, 0.92, 0.58, 0.45], 14, 32); }
  for (const sx of [-1, 1]) { const hip = G([sx * 1.95, 0.05, -0.45]); b.add(hip); const knee = G([0, -2.55, 0]); hip.add(knee); const ft = G([0, -2.45, 0]); knee.add(ft);
    const FT = [[0, -0.2, 0.55, 0.92, 0.42, 1.2], [0, -0.05, -0.2, 0.7, 0.5, 0.6]]; ft.add(M(blob(FT, [0, -0.15, 0.3], 26, 18, SK, { under: 1 }), skin));
    for (let i = 0; i < 3; i++) { const k = i - 1; const p = [k * 0.5, -0.35, 1.45 - Math.abs(k) * 0.2]; ft.add(spike([p, [p[0] * 1.15, p[1] - 0.1, p[2] + 0.45], [p[0] * 1.2, p[1] - 0.35, p[2] + 0.62]], 0.16, horn, 5, 4)); }
    const L = { hip, knee, ft, ph: sx > 0 ? 0 : Math.PI, side: sx, digi: false, rest: -0.38 }; B.legs.push(L);
    limb(b, [[hip, [0, 1.2, 0.1]], [hip, [0, 0.55, 0.1]], [hip, [0, -0.3, 0.1]], [hip, [0, -1.4, 0.15]], [knee, [0, 0, 0]], [knee, [0, -1.3, -0.05]], [ft, [0, 0, 0]], [ft, [0, -0.3, 0.2]]], [0.5, 1.7, 1.95, 1.65, 1.2, 1.1, 0.78, 0.55], 14, 28); }
  // ten tails rooted across the lower back in a fan; chains match bx tail() (base → segs, each seg -len along z) so every move that grabs a tail still works
  const TN = 10, len = 1.4;
  for (let i = 0; i < 10; i++) { const a = (i - 4.5) / 4.5, aa = Math.abs(a); const base = G([a * 1.75, 0.95 + (1 - aa) * 0.55, -1.55 + aa * 0.45], [-0.3 + (1 - aa) * (1 - aa) * 0.75 + (i % 2) * 0.12, a * 1.55, 0]); b.add(base);
    const segs = []; let cur = base; for (let s = 0; s < TN; s++) { const g = G(s ? [0, 0, -len] : [0, 0, 0]); cur.add(g); segs.push(g); cur = g; }
    const R = []; for (let s = 0; s <= TN + 1; s++) { const k = s / (TN + 1); R.push(1.0 * Math.pow(1 - k, 0.7) * (1 - 0.12 * Math.sin(k * 3.1)) + 0.16 + (s === 0 ? 0.14 : 0)); }
    // spines down the top of each tail ride the chain
    for (let s = 1; s < TN - 1; s += 2) { const r = R[s + 1] * 0.92; segs[s].add(spike([[0, r * 0.7, -len * 0.3], [0, r + 0.35 * (1 - s / TN) + 0.1, -len * 0.55], [0, r + 0.45 * (1 - s / TN) + 0.12, -len * 0.95]], 0.13 * (1 - s / TN) + 0.05, horn, 4, 3)); }
    const Tl = { base, segs, yaw: a * 1.2, pitch: base.rotation.x, amp: 0.15 + (i % 3) * 0.02, spd: 0.8 + (i % 4) * 0.06, curl: 0.11 + (i % 3) * 0.02, off: i * 0.83, len, R }; B.tails.push(Tl);
    const geo = tubeGeo(sg(12), sg(TN * 3 + 2)); const m = new T.Mesh(geo, tskin); base.add(m); Tl.tube = { geo, m }; }
  // dark aura: slow smoky motes rising off the body plus a few violet sparks
  const aura = G(); b.add(aura); B.aura = [];
  for (let i = 0; i < (LOW ? 14 : 30); i++) { const dk = i % 3 !== 0; const sp = sprite(dk ? 0x1a0628 : 0x9a5aff, dk ? 2.2 + rnd() * 2 : 0.35 + rnd() * 0.4, dk ? 0.3 : 0.7, !dk); const a = rnd() * 6.28, r = 2.2 + rnd() * 2.6;
    sp.position.set(Math.cos(a) * r, 0, Math.sin(a) * r * 0.8 + 0.4); aura.add(sp); B.aura.push({ sp, y0: -1.5 + rnd() * 2, h: 5 + rnd() * 4, ph: rnd(), v: 0.08 + rnd() * 0.1, o: sp.material.opacity, s0: sp.scale.x }); }
  update(B, 0, 0); B.H = 12; B.bodyR = 3.8; B.stride = 0.85; B.col = gl; B.dust = 0x6a5a7a; B.bob = 0.3;
  // the shared animate() runs first (gait, attacks, head, jaw, tail waves); then this re-sweeps the tubes and adds breath, roar flare, glow
  let anim = null; const post = (dt, t, o) => { anim(dt, t, o); update(B, dt, t, o); };
  Object.defineProperty(B, 'animate', { configurable: true, get: () => post, set: (f) => { anim = f; } });
  return B; }
const _m = [], _v = [];
function chainPt(base, kids, idx, out) { // the point kids[idx] = [joint, offset] in the space of `base` (the joint chain's common parent)
  const [j, off] = kids[idx]; let m = _m[0] || (_m[0] = new M4()); m.identity(); const path = []; for (let o = j; o && o !== base; o = o.parent) path.push(o);
  for (let i = path.length - 1; i >= 0; i--) { const o = path[i]; o.updateMatrix(); m.multiply(o.matrix); } const v = _v[0] || (_v[0] = new T.Vector3()); v.set(off[0], off[1], off[2]).applyMatrix4(m); out[0] = v.x; out[1] = v.y; out[2] = v.z; return out; }
function update(B, dt, t, o = {}) { const a = B.atk; const ak = a ? a.t / ({ bomb: 1.3, sweep: 0.7, roar: 1.3, claw: 0.45, rise: 1.6 }[a.kind] || 1) : 0; const c = a ? Math.sin(Math.min(1, Math.max(0, ak)) * Math.PI) : 0; const roar = a && a.kind === 'roar' ? c : 0, rage = o.rage || 0.5;
  // tails: roar flares them up and out
  for (const Tl of B.tails) { if (roar && Tl.segs[0]) { Tl.segs[0].rotation.x += 0.45 * roar; Tl.segs[0].rotation.y += Math.sign(Tl.yaw) * 0.3 * roar; }
    const C = Tl.C || (Tl.C = Tl.segs.map(() => [0, 0, 0]).concat([[0, 0, 0], [0, 0, 0]])); const M0 = _m[1] || (_m[1] = new M4()); M0.identity(); const v = _v[1] || (_v[1] = new T.Vector3());
    C[0][0] = 0; C[0][1] = 0; C[0][2] = 0.75; for (let i = 0; i < Tl.segs.length; i++) { const s = Tl.segs[i]; s.updateMatrix(); M0.multiply(s.matrix); v.set(0, 0, 0).applyMatrix4(M0); C[i + 1][0] = v.x; C[i + 1][1] = v.y; C[i + 1][2] = v.z; }
    v.set(0, 0, -Tl.len).applyMatrix4(M0); const L = C[C.length - 1]; L[0] = v.x; L[1] = v.y; L[2] = v.z; sweep(Tl.tube.geo, C, Tl.R, [0, 1, 0], TINT, 0.35); }
  for (const l of B.live) { const C = l.C || (l.C = l.kids.map(() => [0, 0, 0])); for (let i = 0; i < l.kids.length; i++) chainPt(l.par, l.kids, i, C[i]); sweep(l.geo, C, l.R, [0, 0, 1], TINT, 0.3); }
  if (!dt) { for (const Tl of B.tails) { Tl.tube.geo.computeBoundingBox(); Tl.tube.geo.computeBoundingSphere(); } for (const l of B.live) { l.geo.computeBoundingBox(); l.geo.computeBoundingSphere(); } return; }
  // breath: the chest swells slowly; the maw always hangs a little open
  const br = Math.sin(t * 1.1); if (B.torso) B.torso.scale.set(1 + br * 0.018, 1 + br * 0.012, 1 + br * 0.028); if (B.jaw) B.jaw.rotation.x += 0.24 + br * 0.04;
  if (B.head && roar) B.head.rotation.x -= 0.2 * roar;
  // the eye's rings turn slowly; veins and rim pulse, brighter in a roar
  if (B.eyeBall) B.eyeBall.rotation.z = t * 0.25; const pulse = 0.5 + Math.sin(t * 1.4) * 0.12 + rage * 0.2 + roar * 0.6;
  for (const m of B.mats) { m.emissiveIntensity = m.map ? pulse : 0; if (m.userData.rim) m.userData.rim.value.setRGB(0.2 * (0.8 + roar), 0.1 * (0.8 + roar), 0.42 * (0.8 + roar)); }
  for (const g of B.eyeGlows) g.material.opacity = Math.min(1, 0.45 + roar * 0.5 + Math.sin(t * 3) * 0.05);
  for (const p of B.aura) { const k = (t * p.v + p.ph) % 1; p.sp.position.y = p.y0 + k * p.h; p.sp.material.opacity = p.o * Math.sin(k * Math.PI) * (1 + roar); p.sp.scale.setScalar(p.s0 * (0.7 + k * 0.6)); } }

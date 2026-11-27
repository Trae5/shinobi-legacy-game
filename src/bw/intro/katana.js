// v1.120.29t Bleach intro: a code-built katana that reads as real steel. Faceted shinogi-zukuri blade (edge bevel, ridge line, back ridge)
// with a real curve (sori) and a kissaki tip, a gold habaki, an iron tsuba with rim, seppa, a silk-wrapped tsuka (diamond ito over same) with
// menuki and a kashira cap. Metal = environment-reflection material (an equirect night sky painted on a canvas), so highlights slide along
// the facets as the blade turns. Hilt at the origin, blade along +z, edge toward -y.
let T;
export function katanaInit(t) { T = t; }
const TAU = Math.PI * 2;
let ENV = null, HAMON = null, ITO = null;
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
export function envTex() { if (ENV) return ENV; const [c, g] = canvas(512, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0b1020'); gr.addColorStop(0.32, '#2a3550'); gr.addColorStop(0.47, '#c9d6ee'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(0.53, '#6a7486'); gr.addColorStop(0.7, '#1a1a22'); gr.addColorStop(1, '#050507');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  for (const [x, y, r, col] of [[120, 70, 34, 'rgba(255,255,255,.95)'], [380, 96, 60, 'rgba(160,190,255,.35)'], [300, 170, 70, 'rgba(255,60,50,.22)'], [40, 150, 50, 'rgba(120,150,255,.25)']]) { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.fillStyle = 'rgba(255,255,255,.9)'; for (const [x, w] of [[60, 6], [210, 3], [330, 9], [450, 4]]) g.fillRect(x, 20, w, 110); // window-like streaks: crisp glints on the flats
  ENV = new T.CanvasTexture(c); ENV.mapping = 303; /* EquirectangularReflectionMapping */ ENV.colorSpace = 'srgb'; return ENV; }
function hamonTex() { if (HAMON) return HAMON; const [c, g] = canvas(512, 64); g.fillStyle = '#7d8590'; g.fillRect(0, 0, 512, 64);
  g.fillStyle = '#eef2f6'; g.beginPath(); g.moveTo(0, 64); for (let x = 0; x <= 512; x += 4) g.lineTo(x, 38 - Math.sin(x * 0.09) * 6 - Math.sin(x * 0.031 + 1) * 7 - Math.sin(x * 0.23) * 2); g.lineTo(512, 64); g.closePath(); g.fill(); // v=0 is the cutting edge (canvas bottom)
  g.globalAlpha = 0.35; for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#9aa3ad'; g.fillRect((i * 197) % 512, 24 + (i * 53) % 22, 2, 1); } g.globalAlpha = 1;
  g.fillStyle = '#ffffff'; g.fillRect(0, 61, 512, 3);
  HAMON = new T.CanvasTexture(c); HAMON.colorSpace = 'srgb'; return HAMON; }
function itoTex() { if (ITO) return ITO; const [c, g] = canvas(64, 256); g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, 64, 256);
  for (let y = -32; y < 288; y += 32) { g.fillStyle = '#121014'; g.beginPath(); g.moveTo(0, y); g.lineTo(32, y + 16); g.lineTo(64, y); g.lineTo(64, y + 10); g.lineTo(32, y + 26); g.lineTo(0, y + 10); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(0, y + 32); g.lineTo(32, y + 16); g.lineTo(64, y + 32); g.lineTo(64, y + 22); g.lineTo(32, y + 6); g.lineTo(0, y + 22); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.beginPath(); g.moveTo(4, y + 6); g.lineTo(28, y + 18); g.stroke(); }
  ITO = new T.CanvasTexture(c); ITO.colorSpace = 'srgb'; ITO.wrapS = ITO.wrapT = 1000; /* RepeatWrapping */ return ITO; }
// sweep a cross-section along the curved spine: returns [edgeGeo (ha bevels), bodyGeo (shinogi-ji + mune)]
function bladeGeo(L, W, TH, sori, N = 28) {
  const st = []; const zk = L * 0.9;
  for (let i = 0; i <= N; i++) { const u = i / N, z = u * L; const back = sori * u * u; // the back line rises toward the tip
    let w = W * (1 - 0.22 * u); if (z > zk) { const k = (z - zk) / (L - zk); w *= Math.sqrt(Math.max(0, 1 - k * k)) * 0.98 + 0.02 * (1 - k); }
    const th = TH * (1 - 0.35 * u) * (z > zk ? 0.5 + 0.5 * Math.sqrt(Math.max(0, 1 - ((z - zk) / (L - zk)) ** 2)) : 1);
    const yb = back + W * (1 - 0.22 * u), ye = yb - w; const ys = ye + w * 0.7;
    // points: 0 edge, 1 shinogi L, 2 mune L, 3 mune ridge, 4 mune R, 5 shinogi R
    st.push([[0, ye, z], [-th / 2, ys, z], [-th * 0.32, yb - w * 0.02, z], [0, yb, z], [th * 0.32, yb - w * 0.02, z], [th / 2, ys, z], u]); }
  const ep = [], eu = [], bp = [], bu = [];
  const quad = (P, U, a, b, c, d, ua, ub, uc, ud) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); U.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud); };
  for (let i = 0; i < N; i++) { const A = st[i], Bn = st[i + 1], u0 = A[6], u1 = Bn[6];
    quad(ep, eu, A[0], Bn[0], Bn[1], A[1], [u0, 0], [u1, 0], [u1, 1], [u0, 1]); // left ha
    quad(ep, eu, A[5], Bn[5], Bn[0], A[0], [u0, 1], [u1, 1], [u1, 0], [u0, 0]); // right ha
    for (const [p, q] of [[1, 2], [2, 3], [3, 4], [4, 5]]) quad(bp, bu, A[p], Bn[p], Bn[q], A[q], [u0, 0], [u1, 0], [u1, 1], [u0, 1]); }
  const tip = st[N]; // close the tip and the base with small caps
  const base = st[0]; for (const [p, q] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]]) { bp.push(...base[3], ...base[q], ...base[p]); bu.push(0, 0, 0, 0, 0, 0); }
  const mk = (P, U) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.computeVertexNormals(); return g; };
  return [mk(ep, eu), mk(bp, bu), tip];
}
// opts: { len, col (blade tint), glow (released edge glow color or 0), dark (black bankai blade), wrap (ito color), guard: 'round'|'square'|'flower' }
export function buildKatana(o = {}) {
  const g = new T.Group(); const L = o.len || 0.78, W = o.w || 0.032, TH = o.th || 0.0075;
  const env = envTex();
  const steel = new T.MeshBasicMaterial({ color: o.dark ? 0x101014 : (o.col || 0xaab2bd), envMap: env, reflectivity: o.dark ? 0.55 : 0.82, combine: 1 });
  const edgeM = new T.MeshBasicMaterial({ color: o.dark ? 0x2a3040 : 0xffffff, map: o.dark ? null : hamonTex(), envMap: env, reflectivity: o.dark ? 0.6 : 0.55, combine: 1 });
  const [eg, bg] = bladeGeo(L, W, TH, (o.sori ?? 0.022) * L / 0.78); const blade = new T.Group(); blade.position.z = 0.032; g.add(blade);
  const em = new T.Mesh(eg, edgeM), bm = new T.Mesh(bg, steel); blade.add(em, bm);
  // released / bankai edge glow: an additive copy of the edge, slightly fattened
  let glow = null; if (o.glow) { glow = new T.Mesh(eg, new T.MeshBasicMaterial({ color: o.glow, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); glow.scale.set(3.2, 1.25, 1.0); glow.position.y = -0.004; blade.add(glow); }
  const gold = new T.MeshBasicMaterial({ color: 0xb08a3c, envMap: env, reflectivity: 0.45, combine: 0 /* multiply: tinted gold reflections */ });
  const iron = new T.MeshBasicMaterial({ color: 0x1a1816, envMap: env, reflectivity: 0.22, combine: 1 });
  const M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const yc = W * 0.5; // hilt axis sits at the blade's mid-height
  M(new T.BoxGeometry(TH * 1.9, W * 1.12, 0.034), gold, 0, yc, 0.017); // habaki
  for (const z of [-0.002, 0.0115]) M(new T.CylinderGeometry(0.03, 0.03, 0.0035, 18), gold, 0, yc, z).rotation.x = Math.PI / 2; // seppa
  const ts = o.guard === 'square' ? M(new T.BoxGeometry(0.085, 0.085, 0.0085), iron, 0, yc, 0.005) : M(new T.CylinderGeometry(0.047, 0.047, 0.0085, 28), iron, 0, yc, 0.005);
  if (o.guard !== 'square') { ts.rotation.x = Math.PI / 2; ts.scale.set(1, 1, 0.86); const rim = M(new T.TorusGeometry(0.046, 0.0035, 6, 28), gold, 0, yc, 0.005); rim.scale.set(1, 0.86, 1); }
  else ts.rotation.z = Math.PI / 4;
  const TL = o.hilt || 0.26; const tsu = M(new T.CylinderGeometry(0.0145, 0.0165, TL, 12, 1), new T.MeshToonMaterial({ color: o.wrap || 0xffffff, map: itoTex() }), 0, yc, -TL / 2 - 0.004); tsu.rotation.x = Math.PI / 2; tsu.scale.set(0.82, 1, 1);
  itoTex().repeat.set(2, 1.3);
  M(new T.CylinderGeometry(0.0158, 0.0172, 0.016, 12), iron, 0, yc, -0.01).rotation.x = Math.PI / 2; // fuchi collar
  M(new T.SphereGeometry(0.0165, 12, 8), iron, 0, yc, -TL - 0.004).scale.set(0.82, 1, 0.75); // kashira
  for (const s of [-1, 1]) M(new T.SphereGeometry(0.007, 6, 4), gold, s * 0.0115, yc, -TL * 0.45).scale.set(0.5, 1, 2.2); // menuki
  g.userData = { blade, glow, steel, edgeM, len: L + 0.032, yc };
  return g;
}

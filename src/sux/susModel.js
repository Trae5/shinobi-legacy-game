// v1.117.x SUSANOO MODEL (look pass, worker bb7b578e). Lazy chunk code only (bundled into site/sux.js through src/sux/sus.js).
// Same interface as the original builder in sus.js: init(deps), SCALE, build(scene, spec, fxGet, lite) -> { root, setColor, crystalPos, scale, swing, wave, update, dispose }.
// Original design, all procedural (no textures, nothing downloaded): every pivot (torso, head, halo, shoulders, upper arms, forearms, hands, blade,
// hips, knees) is ONE merged geometry drawn in 2 passes (a translucent chakra body with inner flame noise + an additive fresnel rim), plus
// merged glowing armor edge lines on desktop. Pieces assemble in per stage on the GPU (each piece flies in from its own centre).
// Colour follows the spec (p.susCol) through shared uniforms, so a colour change is one uniform write. A see-through window keeps the pilot
// visible inside the ribcage (stage 1) and in the forehead crystal (stage 2+). GPU particle wisps + embers and a ground glow ring.
// Touch / low quality (lite): fewer segments, fewer particles, one noise octave, no edge lines.
let D = null; export function init(d) { D = d; }
const PI = Math.PI;
export const SCALE = [1.3, 1.55, 2.6, 2.9]; // ≈ 3× / 5× / 9× / 15× a shinobi (stage 4 stands on its legs)

// ---------- small vector math on arrays ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a, b, t) => a + (b - a) * t;
// a smooth path through control points (Catmull-Rom)
const path = (pts) => (t) => { const n = pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(f), u = f - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  return [0, 1, 2].map(k => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u)); };

// ---------- shaders (patched into MeshBasicMaterial / LineBasicMaterial; no download, no textures) ----------
const NOISE = `float h3(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const GROW = `float kk = aInfo.x < uStage - 0.5 ? 1.0 : (aInfo.x > uStage + 0.5 ? 0.0 : clamp((uStT - aInfo.y) / 0.5, 0.0, 1.0));
vK = kk; kk = kk * kk * (3.0 - 2.0 * kk);
vec3 transformed = mix(aC, vec3(position), max(kk, 0.0005));
if (aInfo.z > 3.5 && aInfo.z < 4.5) { float w = max(0.0, uCapeTop - position.y); transformed.z -= w * w * (0.03 + 0.05 * uMove) + sin(position.y * 0.9 - uTime * 2.6 + position.x * 0.7) * 0.06 * w; transformed.x += sin(uTime * 1.7 + position.y * 0.6) * 0.03 * w; }
vP = position; vM = aInfo.z; vS = aInfo.w; vSt = aInfo.x;
`;
const VDECL = `attribute vec4 aInfo; attribute vec3 aC; uniform float uStage, uStT, uTime, uInfl, uMove, uCapeTop; varying vec3 vN, vV, vP; varying float vK, vM, vS, vSt;
`;
const FDECL = `uniform vec3 uCore, uRim, uCv; uniform float uTime, uOp, uDark, uPass, uHr, uSee, uCapeTop, uStage, uWmin; varying vec3 vN, vV, vP; varying float vK, vM, vS, vSt;
`;
// mats: 0 flesh, 1 bone, 2 armor plate, 3 glow seam, 4 cape (flame hem), 5 crystal
const FBODY = (lite) => `if (vK < 0.01) discard;
vec3 n = normalize(vN); vec3 vv = normalize(vV);
float fr = 1.0 - abs(dot(n, vv)); fr *= fr;
float fl = ${lite ? 'vn(vP * 1.7 + vec3(0.0, -uTime * 1.9, vS * 7.0))' : 'vn(vP * 1.6 + vec3(0.0, -uTime * 1.8, vS * 7.0)) * 0.62 + vn(vP * 4.3 + vec3(vS, -uTime * 3.6, 0.0)) * 0.38'};
float pulse = 0.9 + 0.1 * sin(uTime * 2.1 + vP.y * 0.55);
float m = vM;
float base = m < 0.5 ? 0.12 : m < 1.5 ? 0.38 : m < 2.5 ? 0.28 : m < 3.5 ? 0.8 : m < 4.5 ? 0.2 : 0.03;
float form = vK; float flash = (1.0 - vK) * step(0.02, vK) * 1.2;
vec3 col; float a;
if (uPass < 0.5) {
  float lift = (m > 0.5 && m < 1.5 ? 0.22 : 0.0) + (m > 2.5 && m < 3.5 ? 0.85 : 0.0) + (m > 4.5 ? 0.5 : 0.0);
  col = mix(uCore * 0.8, uRim, clamp(fr * fr * 0.75 + lift * 0.8 + fl * 0.12 + flash, 0.0, 1.0));
  if (uDark > 0.5 && (m < 2.5 || (m > 3.5 && m < 4.5))) col = mix(uCore, uRim, clamp(fr * fr * 0.9 + flash, 0.0, 1.0));
  a = (base + fr * (m > 4.5 ? 0.55 : 0.48) + (fl - 0.5) * 0.14) * pulse;
  if (uDark > 0.5 && m < 2.5) a = a * 1.6 + 0.08;
} else {
  float rr = pow(fr, 1.4);
  vec3 cc = uDark > 0.5 ? uRim * 0.6 : uCore;
  col = mix(cc, uRim, rr * rr) * (rr * 0.95 + smoothstep(0.6, 0.95, fl) * 0.22 + flash * 0.6) + uRim * (m > 2.5 && m < 3.5 ? 0.35 : 0.0);
  a = pulse * 0.55;
}
if (m > 3.5 && m < 4.5) { float hem = (vP.y - (uCapeTop - 6.4)) / 2.6 + (fl - 0.5) * 0.9; if (hem < 0.0) discard; a *= smoothstep(0.0, 0.6, hem); col += uRim * (1.0 - smoothstep(0.0, 0.5, hem)) * 0.5; }
vec3 vp = -vV;
if (uSee > 0.5 && m < 5.5 && vp.z > uCv.z + 0.25) { vec2 q = (vp.xy - uCv.xy) / vec2(uHr, uHr * 1.7); float w = smoothstep(0.6, 1.25, length(q)); a *= mix(uWmin, 1.0, w); col += uRim * (1.0 - w) * (1.0 - w) * 0.25 * step(2.5, uStage); }
if (m > 4.5 && uStage > 2.5) a *= 0.5; // the forehead gem steps back once the pilot sits inside the head
if (vSt < 1.5 && uStage > 2.5) a *= 0.35; // the inner ribcage recedes once the armor is on
a *= form * uOp;
gl_FragColor = vec4(col, clamp(a, 0.0, 0.95));
`;
const LGROW = `float kk = aInfo.x < uStage - 0.5 ? 1.0 : (aInfo.x > uStage + 0.5 ? 0.0 : clamp((uStT - aInfo.y - 0.15) / 0.5, 0.0, 1.0));
vK = kk; vec3 transformed = mix(aC, vec3(position), max(kk * kk * (3.0 - 2.0 * kk), 0.0005)); vP = position; vM = aInfo.z; vS = aInfo.w;
`;
const FLINE = `if (vK < 0.01) discard; float pulse = 0.85 + 0.15 * sin(uTime * 2.1 + vP.y * 0.55 + vS * 3.0);
vec3 vp = -vV; float a = 0.26 * pulse * vK * uOp; if (uSee > 0.5 && vp.z > uCv.z + 0.25) { vec2 q = (vp.xy - uCv.xy) / vec2(uHr, uHr * 1.7); a *= mix(uWmin, 1.0, smoothstep(0.6, 1.25, length(q))); }
gl_FragColor = vec4(uRim * (1.0 + (1.0 - vK) * 1.5), a);
`;

export function build(scene, spec, fxGet, lite) {
  const T = D.T3;
  const BG = Object.getPrototypeOf(T.BoxGeometry); // BufferGeometry, reached without importing three into this chunk
  const probe = new T.BoxGeometry(1, 1, 1); const BA = probe.getAttribute('position').constructor; probe.dispose(); // Float32BufferAttribute
  const XO = new T.Group(); // transform helper
  const root = new T.Group(); root.name = 'susanoo'; scene.add(root); const body = new T.Group(); root.add(body);
  let sp = spec;
  const SEG = lite ? 5 : 8, NS = lite ? 0.55 : 1; // radial segments, path sample factor
  const U = { uTime: { value: 0 }, uStage: { value: 1 }, uStT: { value: 0 }, uCore: { value: new T.Color(sp.core) }, uRim: { value: new T.Color(sp.rim) }, uDark: { value: sp.dark ? 1 : 0 },
    uOp: { value: 0 }, uCv: { value: new T.Vector3() }, uHr: { value: 1.3 }, uWmin: { value: 0.3 }, uSee: { value: 0 }, uMove: { value: 0 }, uCapeTop: { value: 4.45 },
    uPR: { value: 2 }, uPY0: { value: 0.2 }, uPH: { value: 4 }, uPRise: { value: 2.4 }, uPS: { value: 1 }, uPN: { value: 0.4 } };
  const mats = [], geos = [];
  const patched = (M, key, vDecl, vBegin, vAfter, fDecl, fBody, extra = {}) => {
    M.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U, extra);
      sh.vertexShader = vDecl + sh.vertexShader.replace('#include <begin_vertex>', vBegin).replace('#include <project_vertex>', vAfter);
      sh.fragmentShader = fDecl + NOISE + sh.fragmentShader.replace('#include <opaque_fragment>', fBody); };
    M.customProgramCacheKey = () => 'sus-' + key + (lite ? '-lite' : ''); mats.push(M); return M; };
  const PROJ = `#include <project_vertex>
vN = normalize(normalMatrix * normal); vV = -mvPosition.xyz;`;
  const PROJL = `#include <project_vertex>
vV = -mvPosition.xyz;`;
  const matBody = patched(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: lite ? T.FrontSide || 0 : T.DoubleSide, fog: false }), 'body', VDECL, GROW, PROJ, FDECL, FBODY(lite), { uPass: { value: 0 }, uInfl: { value: 0 } });
  const matRim = patched(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }), 'rim', VDECL, GROW.replace('vP = position;', 'transformed += normal * uInfl * kk; vP = position;'), PROJ, FDECL, FBODY(lite), { uPass: { value: 1 }, uInfl: { value: 0.035 } });
  const matLine = lite ? null : patched(new T.LineBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }), 'line', VDECL.replace('varying vec3 vN, vV, vP;', 'varying vec3 vV, vP;'), LGROW, PROJL, FDECL.replace('varying vec3 vN, vV, vP;', 'varying vec3 vV, vP;'), FLINE, { uPass: { value: 2 }, uInfl: { value: 0 } });

  // ---------- geometry bins: one merged mesh per pivot ----------
  const bins = new Map(); let seedN = 0;
  const binOf = (g) => { let b = bins.get(g); if (!b) { b = { tri: [], lin: [] }; bins.set(g, b); } return b; };
  const xf = (g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => { XO.position.set(p[0], p[1], p[2]); XO.rotation.set(r[0], r[1], r[2]); XO.scale.set(s[0], s[1], s[2]); XO.updateMatrix(); g.applyMatrix4(XO.matrix); return g; };
  // add a geometry (already placed in the pivot's space) as one piece: stage it belongs to, seconds into that stage it assembles, material id
  const put = (pivot, g, stage, at, mat, edge = false) => {
    const b = binOf(pivot); const seed = ((seedN++ * 0.6180339) % 1);
    if (edge && matLine) { const e = new T.EdgesGeometry(g, 24); b.lin.push({ g: e, info: [stage, at, mat, seed] }); }
    const ng = g.index ? g.toNonIndexed() : g; if (ng !== g) g.dispose();
    b.tri.push({ g: ng, info: [stage, at, mat, seed] }); return ng; };
  // tube along a smooth path: fn(t) -> [x,y,z], rad(t) -> radius; o.flat squashes the cross-section along o.side (default: horizontal, across the path)
  const tube = (fn, n, rad, o = {}) => {
    const R = o.seg || SEG, fl = o.flat == null ? 1 : o.flat; n = Math.max(3, Math.round(n * NS));
    const P = []; for (let i = 0; i <= n; i++) P.push(fn(i / n));
    const rings = [];
    for (let i = 0; i <= n; i++) { const tg = nrm(sub(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)]));
      let sd = typeof o.side === 'function' ? o.side(tg, i / n) : o.side || crs(tg, [0, 1, 0]); if (Math.hypot(...sd) < 1e-3) sd = crs(tg, [1, 0, 0]);
      const B = nrm(sub(sd, tg.map(x => x * dot(sd, tg)))); const N = crs(tg, B); const r = rad(i / n); const ring = [];
      for (let j = 0; j < R; j++) { const a = (j / R) * PI * 2 + (o.twist || 0), c = Math.cos(a), s = Math.sin(a);
        ring.push([[P[i][0] + N[0] * c * r + B[0] * s * r * fl, P[i][1] + N[1] * c * r + B[1] * s * r * fl, P[i][2] + N[2] * c * r + B[2] * s * r * fl], nrm([N[0] * c * fl + B[0] * s, N[1] * c * fl + B[1] * s, N[2] * c * fl + B[2] * s])]); }
      rings.push(ring); }
    const pos = [], nor = []; const v = (q) => { pos.push(...q[0]); nor.push(...q[1]); };
    for (let i = 0; i < n; i++) for (let j = 0; j < R; j++) { const a = rings[i][j], b = rings[i][(j + 1) % R], c = rings[i + 1][j], d = rings[i + 1][(j + 1) % R]; v(a); v(c); v(b); v(b); v(c); v(d); }
    const g = new BG(); g.setAttribute('position', new BA(pos, 3)); g.setAttribute('normal', new BA(nor, 3)); return g; };
  // a curved sheet (cape): w x h grid hanging down from a top edge
  const sheet = (w0, w1, h, nx, ny, y0, z0, bend) => { const pos = [], nor = []; const P = (i, j) => { const u = i / nx - 0.5, v = j / ny, w = lerp(w0, w1, v); return [u * w, y0 - v * h, z0 - bend * v * v - Math.abs(u) * 0.35 * (1 - v * 0.5)]; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = P(i, j), b = P(i + 1, j), c = P(i, j + 1), d = P(i + 1, j + 1); pos.push(...a, ...c, ...b, ...b, ...c, ...d); for (let k = 0; k < 6; k++) nor.push(0, 0.15, -1); }
    const g = new BG(); g.setAttribute('position', new BA(pos, 3)); g.setAttribute('normal', new BA(nor, 3)); return g; };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const cyl = (rt, rb, h, s, open = false, ts = 0, tl = PI * 2) => new T.CylinderGeometry(rt, rb, h, s, 1, open, ts, tl);
  const sph = (r, ps, pl, ts, tl, ws, hs) => new T.SphereGeometry(r, ws || (lite ? 8 : 14), hs || (lite ? 5 : 9), ps, pl, ts, tl);
  const oct = (r) => new T.OctahedronGeometry(r, 0);
  const sideX = () => [1, 0, 0];

  // ================= STAGE 1: spine, layered ribcage, pelvis, collarbones, skull hint =================
  const spineF = (t) => [0, lerp(0.35, 4.75, t), -1.32 + Math.sin(t * PI * 1.4 - 0.3) * 0.16];
  put(body, tube(spineF, 26, (t) => 0.12 - t * 0.03), 1, 0.0, 1);
  put(body, tube((t) => { const p = spineF(t); return [p[0], p[1], p[2] + 0.17]; }, 20, () => 0.035, { seg: 4 }), 1, 0.15, 3); // glowing spinal cord seam
  for (let i = 0; i < 12; i++) { const t = i / 11, p = spineF(t), w = 0.5 - t * 0.12;
    put(body, xf(sph(1, 0, PI * 2, 0, PI, lite ? 7 : 10, lite ? 4 : 6), p, [0, 0, 0], [w * 0.5, 0.11, 0.19]), 1, 0.02 + i * 0.035, 1);
    put(body, xf(oct(0.2), [p[0], p[1] + 0.02, p[2] - 0.26], [0.5, 0, 0], [0.45, 0.6, 1.3]), 1, 0.05 + i * 0.035, 1); // spinous process
    if (i < 10) for (const sx of [1, -1]) put(body, xf(oct(0.12), [p[0] + sx * (w * 0.5 + 0.08), p[1], p[2] - 0.05], [0, 0, 0], [1.6, 0.6, 0.7]), 1, 0.05 + i * 0.035, 1); }
  // ribs: 7 true pairs (flat curved bone bands that sweep out, down and forward, a glowing inner seam, an outer layered rib and glowing cartilage
  // up to the sternum) + 2 short floating pairs; the cage is a barrel, widest low
  const stY = (i) => 3.95 - i * 0.3;
  for (let i = 0; i < 8; i++) { const fl8 = i >= 6, y0 = 4.2 - i * 0.47, wide = 1.3 + Math.sin(Math.min(1, (i + 1) / 6.5) * PI * 0.85) * 0.5 - (fl8 ? 0.15 : 0);
    const end = fl8 ? 0.52 : 0.8, drop = 0.72 + i * 0.03, zf = 1.12 - Math.abs(i - 3) * 0.03;
    const zs = spineF((y0 - 0.35) / 4.4)[2] + 0.1;
    for (const sx of [1, -1]) { const fn = (t) => { const th = lerp(0.04, end, t) * PI, u = th / PI;
        const y = y0 - drop * Math.min(1, u / 0.62) ** 1.3 + Math.max(0, u - 0.62) * 0.7;
        return [sx * Math.sin(th) * wide * (1 + 0.05 * Math.sin(th * 2)), y, -0.1 - Math.cos(th) * (th < PI / 2 ? (-0.1 - zs) : zf)]; };
      const r = (t) => (0.12 - t * 0.03) * (t > 0.9 ? Math.max(0.35, (1 - t) / 0.1) : 1) * (t < 0.06 ? 0.7 + t * 5 : 1);
      put(body, tube(fn, 24, r, { flat: 0.4, side: (tg) => crs(tg, [0, 1, 0]) }), 1, 0.2 + i * 0.07, 1);
      put(body, tube((t) => { const p = fn(t * 0.96 + 0.02); return [p[0] * 0.965, p[1] - 0.03, -0.1 + (p[2] + 0.1) * 0.965]; }, 18, (t) => 0.03 * (1 - t * 0.4), { seg: 4 }), 1, 0.32 + i * 0.08, 3);
      if (!lite && i < 6) put(body, tube((t) => { const p = fn(t * 0.7 + 0.08); return [p[0] * 1.08, p[1] + 0.13, -0.1 + (p[2] + 0.1) * 1.07]; }, 14, (t) => 0.06 * (1 - t * 0.5), { flat: 0.4 }), 1, 0.4 + i * 0.08, 1); // outer layered rib
      if (!fl8) { const e = fn(1); put(body, tube(path([e, [e[0] * 0.55, (e[1] + stY(i)) / 2 - 0.05, (e[2] + 1.18) / 2 + 0.08], [sx * 0.12, stY(i), 1.18]]), 8, () => 0.045, { seg: 4 }), 1, 0.5 + i * 0.08, 3); } // costal cartilage glow
    } }
  // sternum + xiphoid, glowing centre seam
  put(body, tube((t) => [0, lerp(4.0, 2.1, t), 1.12 - Math.sin(t * PI) * 0.05 - t * 0.08], 12, (t) => 0.2 * (1 - t * 0.55) * (t > 0.85 ? (1 - t) / 0.15 + 0.2 : 1), { flat: 0.32, side: () => [0, 0, 1] }), 1, 0.7, 1);
  put(body, xf(box(0.05, 1.7, 0.05), [0, 3.1, 1.2]), 1, 0.8, 3);
  // collarbones
  for (const sx of [1, -1]) put(body, tube(path([[0.0, 4.25, 0.95], [sx * 0.9, 4.42, 0.55], [sx * 1.75, 4.35, -0.15]]), 12, (t) => 0.1 - t * 0.02), 1, 0.85, 1);
  // pelvis: two iliac wings + a sacrum
  for (const sx of [1, -1]) { put(body, xf(sph(0.95, (sx > 0 ? PI : 0) - 0.9, 1.8, 0.25 * PI, 0.4 * PI), [sx * 0.75, 0.7, -0.4], [0, 0, sx * 0.25], [0.9, 0.9, 0.7]), 1, 0.08, 1);
    put(body, tube(path([[0, 0.5, -1.2], [sx * 1.0, 0.75, -0.75], [sx * 1.45, 0.62, 0.15], [sx * 0.9, 0.35, 0.6]]), 14, () => 0.09), 1, 0.12, 1); }
  put(body, xf(oct(0.4), [0, 0.45, -1.3], [0, 0, 0], [0.7, 1, 0.4]), 1, 0.05, 1);

  // head pivot: a floating skull hint at stage 1 (brow, cheek arches, glowing eye points), the full head at 2, the helm + faceplate at 3
  const head = new T.Group(); head.position.set(0, 5.25, -0.15); body.add(head);
  for (let k = 0; k < 3; k++) { const ph = (k - 1) * 0.55; put(head, tube((t) => { const a = lerp(-0.15, 1.15, t) * PI; return [Math.sin(ph) * Math.sin(a) * 0.72, Math.sin(a) * 0.72 * 1.05 + 0.05, Math.cos(a) * 0.72 * Math.cos(ph) * 1.0]; }, 16, (t) => 0.05 * (1 - Math.abs(t - 0.5)), { seg: 5 }), 1, 1.0 + k * 0.08, 1); }
  put(head, tube(path([[-0.62, 0.12, 0.42], [-0.3, 0.2, 0.66], [0, 0.14, 0.7], [0.3, 0.2, 0.66], [0.62, 0.12, 0.42]]), 14, () => 0.07, { flat: 0.5 }), 1, 1.15, 1); // brow ridge
  for (const sx of [1, -1]) { put(head, tube(path([[sx * 0.62, 0.05, 0.35], [sx * 0.6, -0.3, 0.42], [sx * 0.32, -0.5, 0.55]]), 10, () => 0.05), 1, 1.2, 1);
    put(head, xf(oct(0.09), [sx * 0.24, -0.02, 0.62], [0, 0, 0], [1.6, 0.7, 0.6]), 1, 1.3, 3); }

  // ================= STAGE 2: muscle mass, shoulders, arms, hands, full head, the crystal =================
  for (const sx of [1, -1]) { put(body, xf(sph(1, 0, PI * 2, 0, PI), [sx * 0.62, 3.55, 0.45], [0.2, sx * 0.3, 0], [0.8, 0.62, 0.55]), 2, 0.05, 0); // chest mass
    put(body, xf(sph(1, 0, PI * 2, 0, PI), [sx * 1.0, 4.35, -0.5], [0, 0, sx * -0.5], [0.85, 0.45, 0.6]), 2, 0.1, 0); // trapezius
    put(body, xf(sph(1, 0, PI * 2, 0, PI), [sx * 1.0, 3.1, -0.85], [0.1, 0, sx * 0.3], [0.7, 1.1, 0.5]), 2, 0.15, 0); } // back mass
  put(body, xf(sph(1, 0, PI * 2, 0, PI), [0, 2.1, 0.0], [0, 0, 0], [1.05, 1.05, 0.95]), 2, 0.2, 0); // core
  put(body, tube((t) => [0, lerp(4.35, 4.95, t), -0.3], 6, (t) => 0.42 - t * 0.1, { seg: SEG }), 2, 0.25, 0); // neck
  const arms = [];
  for (const sx of [1, -1]) {
    const sh = new T.Group(); sh.position.set(2.05 * sx, 4.15, -0.25); body.add(sh);
    put(sh, xf(sph(1), [0.05 * sx, 0.05, 0], [0, 0, 0], [0.72, 0.62, 0.7]), 2, 0.1, 0); // deltoid
    put(sh, xf(sph(0.78, 0, PI * 2, 0, PI * 0.42), [0.1 * sx, 0.1, 0], [0, 0, -0.35 * sx], [1, 0.75, 1]), 2, 0.3, 1, true); // shoulder bone cap
    const up = new T.Group(); up.rotation.set(0.35, 0, 0.32 * sx); sh.add(up);
    put(up, tube((t) => [Math.sin(t * PI) * 0.06 * sx, -t * 1.95, Math.sin(t * PI) * 0.05], 14, (t) => 0.4 + Math.sin(Math.min(1, t * 1.6) * PI) * 0.17 - t * 0.06), 2, 0.15, 0); // bicep/tricep mass
    put(up, tube((t) => [0, -0.15 - t * 1.7, -0.04], 6, (t) => 0.08 + Math.abs(t - 0.5) * 0.06, { seg: 5 }), 2, 0.2, 1); // humerus
    for (let k = 0; k < 2; k++) put(up, xf(cyl(0.52 - k * 0.04, 0.48 - k * 0.04, 0.32, 8, true, (sx > 0 ? PI / 2 : -PI / 2) - 0.9, 1.8), [0, -0.55 - k * 0.42, 0]), 2, 0.4 + k * 0.05, 1, true); // outer bone plates
    const el = new T.Group(); el.position.set(0, -1.95, 0); el.rotation.set(-0.9, 0, -0.12 * sx); up.add(el);
    put(el, xf(sph(0.4), [0, 0, 0]), 2, 0.3, 0);
    put(el, xf(oct(0.2), [0, 0.02, -0.38], [0, 0, 0], [0.8, 0.8, 1.4]), 2, 0.4, 1); // elbow point
    put(el, tube((t) => [0, -t * 1.85, Math.sin(t * PI) * 0.04], 12, (t) => 0.36 + Math.sin(Math.min(1, t * 2.2) * PI) * 0.12 - t * 0.1), 2, 0.35, 0); // forearm mass
    for (const z of [-0.12, 0.12]) put(el, tube((t) => [0.18 * sx * (1 - t), -0.1 - t * 1.6, z], 6, () => 0.05, { seg: 4 }), 2, 0.4, 1); // ulna/radius
    for (let k = 0; k < 3; k++) put(el, xf(cyl(0.42 - k * 0.03, 0.4 - k * 0.03, 0.2, 8, true), [0, -0.8 - k * 0.3, 0]), 2, 0.5 + k * 0.05, 1, true); // bone bracer bands
    const hand = new T.Group(); hand.position.set(0, -1.85, 0); el.add(hand);
    put(hand, xf(sph(1), [0, -0.22, 0.04], [0, 0, 0], [0.44, 0.42, 0.24]), 2, 0.45, 0); // palm
    put(hand, xf(box(0.82, 0.12, 0.2), [0, -0.5, 0.17], [0.2, 0, 0]), 2, 0.55, 1, true); // knuckle bone plate
    for (let f = 0; f < 4; f++) { const x = -0.3 + f * 0.2, L = 0.95 - Math.abs(f - 1.4) * 0.12;
      const ff = path([[x, -0.5, 0.12], [x * 1.05, -0.5 - L * 0.5, 0.24], [x * 1.08, -0.5 - L * 0.85, 0.42], [x * 1.08, -0.5 - L, 0.62]]);
      put(hand, tube(ff, 10, (t) => 0.11 - t * 0.035, { seg: 6 }), 2, 0.5 + f * 0.04, 0);
      put(hand, tube((t) => { const p = ff(0.86 + t * 0.14); return [p[0], p[1] - t * 0.12, p[2] + t * 0.12]; }, 4, (t) => 0.07 * (1 - t), { seg: 4 }), 2, 0.6 + f * 0.04, 1); } // claw
    put(hand, tube(path([[-0.36 * sx, -0.25, 0.2], [-0.46 * sx, -0.45, 0.4], [-0.42 * sx, -0.7, 0.55]]), 8, (t) => 0.12 - t * 0.05, { seg: 6 }), 2, 0.6, 0); // thumb
    arms.push({ sh, up, el, hand, sx, base: { x: 0.35, z: 0.32 * sx }, eb: -0.9 });
  }
  // full head: cranium, jaw, cheek mass, glowing eye slits
  put(head, xf(sph(0.7), [0, 0.12, -0.02], [0, 0, 0], [0.95, 1.08, 1.0]), 2, 0.4, 0);
  put(head, xf(sph(0.6, 0, PI * 2, PI * 0.45, PI * 0.55), [0, -0.12, 0.08], [0, 0, 0], [0.9, 1.1, 1.05]), 2, 0.5, 0); // jaw
  for (const sx of [1, -1]) put(head, xf(box(0.3, 0.06, 0.05), [sx * 0.24, 0.0, 0.66], [0, 0, sx * -0.18]), 2, 0.6, 3);
  // the forehead crystal the owner floats inside: a tall faceted gem with a glowing frame
  const crystal = new T.Group(); crystal.position.set(0, 0.32, 0.86); head.add(crystal);
  // stage 3+: the pilot sits INSIDE the head, in a cockpit cavity behind the faceplate (Trae, 6:24 PM)
  const pilot = new T.Group(); pilot.position.set(0, 0.02, 0.12); head.add(pilot);
  put(crystal, xf(oct(1), [0, 0, 0], [0, PI / 4, 0], [0.34, 0.58, 0.3]), 2, 0.55, 5, true);
  put(crystal, tube((t) => { const a = t * PI * 2; return [Math.sin(a) * 0.36, Math.cos(a) * 0.6, -0.05]; }, 20, () => 0.03, { seg: 4 }), 2, 0.6, 3);

  // ================= STAGE 3: armor, helm + faceplate, pauldrons, shield, blade, shard halo =================
  const A = 0;
  put(body, xf(sph(1, PI / 2 - 1.15, 2.3, PI * 0.28, PI * 0.5), [0, 3.2, -0.15], [0.05, 0, 0], [1.85, 1.75, 1.5]), 3, A + 0.05, 2, true); // breastplate
  put(body, xf(sph(1, -PI / 2 - 1.2, 2.4, PI * 0.25, PI * 0.5), [0, 3.25, -0.25], [0, 0, 0], [1.9, 1.8, 1.45]), 3, A + 0.1, 2, true); // back plate
  put(body, xf(box(0.07, 1.9, 0.07), [0, 3.15, 1.52], [-0.12, 0, 0]), 3, A + 0.25, 3); // centre seam
  for (const sx of [1, -1]) put(body, tube(path([[sx * 0.15, 4.05, 1.38], [sx * 0.9, 3.6, 1.32], [sx * 1.55, 2.75, 0.9]]), 12, () => 0.035, { seg: 4 }), 3, A + 0.3, 3); // chest chevrons
  for (let k = 0; k < 3; k++) put(body, xf(cyl(1.32 - k * 0.06, 1.25 - k * 0.06, 0.32, lite ? 10 : 16, true), [0, 2.05 - k * 0.38, -0.12], [0, 0, 0], [1, 1, 0.85]), 3, A + 0.15 + k * 0.05, 2, true); // faulds
  for (let i = 0; i < 8; i++) { const a = (i / 7 - 0.5) * PI * 1.4; put(body, xf(cyl(0.62, 0.72, 1.35, 4, true, -0.7, 1.4), [Math.sin(a) * 1.15, 0.65, Math.cos(a) * 0.98 - 0.15], [-0.15 * Math.cos(a), a, 0], [1, 1, 0.5]), 3, A + 0.2 + i * 0.03, 2, true); } // tassets
  put(body, xf(cyl(1.4, 1.4, 0.18, lite ? 10 : 18, true), [0, 1.2, -0.12], [0, 0, 0], [1, 1, 0.85]), 3, A + 0.3, 3); // belt glow
  for (const { sh, sx, el } of arms) {
    for (let k = 0; k < 4; k++) put(sh, xf(sph(1, 0, PI * 2, 0, PI * 0.42), [0.2 * sx + k * 0.12 * sx, 0.45 - k * 0.3, 0], [0, 0, -0.5 * sx - k * 0.12 * sx], [1.0 - k * 0.1, 0.55, 0.95 - k * 0.08]), 3, A + 0.1 + k * 0.05, 2, true); // layered pauldron
    put(sh, tube(path([[0.15 * sx, 0.95, -0.7], [0.75 * sx, 1.3, -0.4], [1.15 * sx, 1.5, 0.15]]), 10, (t) => 0.1 * (1 - t), { flat: 0.4, side: sideX }), 3, A + 0.35, 2); // pauldron horn
    put(el, xf(cyl(0.5, 0.42, 1.25, 6), [0, -1.15, 0], [0, PI / 6, 0]), 3, A + 0.25, 2, true); // vambrace
  }
  // arm shield on the left forearm: an elongated hex plate with a raised inner plate, a glowing ring and a diamond boss (original emblem)
  { const L = arms[1].el; const sg = new T.Group(); sg.position.set(-0.62, -1.05, 0.12); sg.rotation.set(0, 0, 0.0); L.add(sg);
    put(sg, xf(cyl(1, 1, 0.14, 6), [0, 0, 0], [0, 0, PI / 2], [1.55, 1, 1.05]), 3, A + 0.3, 2, true);
    put(sg, xf(cyl(0.7, 0.7, 0.12, 6), [-0.09, 0, 0], [0, 0, PI / 2], [1.5, 1, 1.0]), 3, A + 0.38, 2, true);
    put(sg, xf(new T.TorusGeometry(0.45, 0.04, 4, lite ? 12 : 24), [-0.18, 0, 0], [0, PI / 2, 0], [1, 1.4, 1]), 3, A + 0.45, 3);
    put(sg, xf(oct(0.28), [-0.2, 0, 0], [0, 0, 0], [0.5, 1.6, 0.9]), 3, A + 0.5, 3); }
  // helm: faceted shell, faceplate with a visor slit, jaw guard, cheek wings, a swept crest and two back-swept horns
  put(head, xf(sph(0.86, 0, PI * 2, 0, PI * 0.62), [0, 0.1, -0.05], [0, 0, 0], [0.98, 1.12, 1.05]), 3, A + 0.2, 2, true);
  put(head, xf(sph(0.82, PI / 2 - 0.95, 1.9, PI * 0.4, PI * 0.42), [0, 0.0, 0.03], [0, 0, 0], [0.98, 1.1, 1.0]), 3, A + 0.3, 2, true); // faceplate
  put(head, xf(box(0.86, 0.06, 0.05), [0, -0.03, 0.79]), 3, A + 0.42, 3); // visor slit
  for (const sx of [1, -1]) { put(head, xf(box(0.42, 0.08, 0.38), [sx * 0.34, -0.52, 0.42], [0.3, sx * -0.5, sx * 0.4]), 3, A + 0.35, 2, true); // jaw guard
    put(head, tube(path([[sx * 0.7, 0.05, 0.2], [sx * 1.05, 0.2, -0.15], [sx * 1.3, 0.55, -0.6]]), 10, (t) => 0.16 * (1 - t * 0.85), { flat: 0.25, side: () => [0, 0, 1] }), 3, A + 0.45, 2); // cheek wing
    put(head, tube(path([[sx * 0.4, 0.62, -0.1], [sx * 0.75, 1.15, -0.55], [sx * 0.95, 1.55, -1.15], [sx * 1.0, 1.7, -1.6]]), 14, (t) => 0.13 * (1 - t), { flat: 0.45 }), 3, A + 0.5, 2); } // horns
  put(head, tube(path([[0, 0.7, 0.55], [0, 1.25, 0.35], [0, 1.65, -0.2], [0, 1.8, -0.75]]), 14, (t) => 0.2 * Math.sin(Math.min(1, t * 1.3 + 0.08) * PI) + 0.01, { flat: 0.18, side: sideX }), 3, A + 0.55, 2); // crest
  put(head, tube(path([[0, 0.75, 0.6], [0, 1.28, 0.42], [0, 1.68, -0.15]]), 10, () => 0.025, { seg: 4 }), 3, A + 0.6, 3);
  // floating shard halo behind the shoulders
  const halo = new T.Group(); halo.position.set(0, 4.7, -1.75); body.add(halo);
  for (let i = 0; i < 11; i++) { const a = (i / 10) * PI; put(halo, xf(oct(0.3), [Math.cos(a) * 2.45, Math.sin(a) * 1.7, 0], [0, 0, a - PI / 2], [0.55, 1.9, 0.4]), 3, A + 0.4 + i * 0.03, 2, true); }
  put(halo, xf(new T.TorusGeometry(2.1, 0.03, 4, lite ? 24 : 48, PI), [0, 0, 0], [0, 0, 0], [1, 0.72, 1]), 3, A + 0.5, 3);
  // the blade: a long curved single-edged energy blade in the right hand
  const blade = new T.Group(); blade.position.set(0, -0.35, 0.15); blade.rotation.set(PI / 2 + 0.25, 0, 0); arms[0].hand.add(blade);
  const BL = 6.6;
  put(blade, tube((t) => [0, lerp(-0.6, 0.35, t), 0], 4, () => 0.12, { seg: 6 }), 3, A + 0.3, 1); // grip
  put(blade, tube(path([[0, 0.45, -0.75], [0, 0.32, -0.25], [0, 0.32, 0.25], [0, 0.45, 0.75]]), 10, (t) => 0.1 + Math.sin(t * PI) * 0.06, { flat: 0.5 }), 3, A + 0.35, 2); // crescent guard
  const edgeF = (t) => [0, 0.45 + t * BL, Math.sin(t * PI * 0.8) * 0.35 - t * t * 0.1];
  put(blade, tube(edgeF, 24, (t) => 0.46 * (1 - Math.pow(t, 2.6)) + 0.015, { seg: 4, flat: 0.16, side: sideX }), 3, A + 0.4, 2, true);
  put(blade, tube((t) => { const p = edgeF(t * 0.97); return [0, p[1], p[2] - 0.08]; }, 20, (t) => 0.13 * (1 - t) + 0.01, { seg: 4, flat: 0.3, side: sideX }), 3, A + 0.48, 3); // core
  const trail = new T.Mesh(new T.RingGeometry(4.3, 6.8, lite ? 16 : 32, 1, 0, PI * 0.9), new T.MeshBasicMaterial({ color: new T.Color(sp.rim), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
  trail.rotation.x = -PI / 2; trail.position.y = 2.2; trail.visible = false; body.add(trail); mats.push(trail.material); geos.push(trail.geometry);

  // ================= STAGE 4: armored legs, feet, a flame cape =================
  const LEG = 3.3; const legs = [];
  for (const sx of [1, -1]) {
    const hip = new T.Group(); hip.position.set(0.85 * sx, LEG, -0.1); root.add(hip);
    put(hip, xf(sph(0.55), [0, 0, 0]), 4, 0.0, 0);
    put(hip, tube((t) => [Math.sin(t * PI) * 0.05 * sx, -t * 1.7, Math.sin(t * PI) * 0.05], 12, (t) => 0.5 + Math.sin(Math.min(1, t * 1.5) * PI) * 0.12 - t * 0.12), 4, 0.05, 0); // thigh
    put(hip, xf(cyl(0.66, 0.54, 1.2, 8, true, -1.25, 2.5), [0, -0.75, 0.02]), 4, 0.25, 2, true); // thigh plate
    put(hip, xf(cyl(0.7, 0.62, 0.9, 6, true, (sx > 0 ? PI / 2 : -PI / 2) - 1.05, 2.1), [0, -0.45, 0]), 4, 0.3, 2, true); // outer hip guard
    const knee = new T.Group(); knee.position.set(0, -1.7, 0); hip.add(knee);
    put(knee, xf(sph(0.42), [0, 0, 0]), 4, 0.1, 0);
    put(knee, xf(oct(0.45), [0, 0.02, 0.3], [0, 0, 0], [0.95, 1.05, 0.75]), 4, 0.3, 2, true); // knee guard
    put(knee, tube(path([[0, 0.25, 0.55], [0, 0.65, 0.7], [0, 0.95, 0.68]]), 6, (t) => 0.1 * (1 - t), { flat: 0.4, side: sideX }), 4, 0.4, 2); // knee spike
    put(knee, tube((t) => [0, -t * 1.6, -Math.sin(t * PI) * 0.1], 12, (t) => 0.4 + Math.sin(Math.min(1, t * 1.8) * PI) * 0.1 - t * 0.14), 4, 0.15, 0); // shin + calf
    put(knee, xf(cyl(0.5, 0.38, 1.35, 8, true, -1.2, 2.4), [0, -0.78, 0.04]), 4, 0.35, 2, true); // greave
    put(knee, xf(box(0.08, 1.2, 0.06), [0, -0.78, 0.5], [0.08, 0, 0]), 4, 0.45, 3); // greave seam
    put(knee, xf(box(0.82, 0.34, 1.35), [0, -1.72, 0.32]), 4, 0.3, 2, true); // sabaton
    for (let k = 0; k < 3; k++) put(knee, xf(box(0.8 - k * 0.07, 0.12, 0.42), [0, -1.5 - k * 0.02, -0.05 + k * 0.36], [0.2, 0, 0]), 4, 0.38 + k * 0.04, 2, true); // toe plates
    put(knee, xf(oct(0.32), [0, -1.78, 1.12], [0, 0, 0], [1.1, 0.5, 1.2]), 4, 0.45, 2, true); // toe point
    const foot = new T.Group(); foot.position.set(0, -1.75, 0.3); knee.add(foot);
    legs.push({ hip, knee, foot, sx });
  }
  put(body, sheet(3.4, 5.4, 6.4, lite ? 6 : 10, lite ? 8 : 14, 4.45, -1.35, 1.2), 4, 0.35, 4); // flame cape: hem burns into flame tongues

  // ---------- assemble the bins into merged meshes ----------
  const meshes = [];
  for (const [pivot, b] of bins) {
    if (b.tri.length) { let n = 0; for (const q of b.tri) n += q.g.getAttribute('position').count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), I = new Float32Array(n * 4), C = new Float32Array(n * 3); let o = 0;
      for (const q of b.tri) { const pa = q.g.getAttribute('position'), na = q.g.getAttribute('normal'), c = q.g.getAttribute('position').count;
        let cx = 0, cy = 0, cz = 0, mnx = 1e9, mny = 1e9, mnz = 1e9, mxx = -1e9, mxy = -1e9, mxz = -1e9;
        for (let i = 0; i < c; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); mnx = Math.min(mnx, x); mny = Math.min(mny, y); mnz = Math.min(mnz, z); mxx = Math.max(mxx, x); mxy = Math.max(mxy, y); mxz = Math.max(mxz, z); }
        cx = (mnx + mxx) / 2; cy = (mny + mxy) / 2; cz = (mnz + mxz) / 2;
        for (let i = 0; i < c; i++, o++) { P[o * 3] = pa.getX(i); P[o * 3 + 1] = pa.getY(i); P[o * 3 + 2] = pa.getZ(i);
          N[o * 3] = na ? na.getX(i) : 0; N[o * 3 + 1] = na ? na.getY(i) : 1; N[o * 3 + 2] = na ? na.getZ(i) : 0;
          I[o * 4] = q.info[0]; I[o * 4 + 1] = q.info[1]; I[o * 4 + 2] = q.info[2]; I[o * 4 + 3] = q.info[3]; C[o * 3] = cx; C[o * 3 + 1] = cy; C[o * 3 + 2] = cz; }
        q.cen = [cx, cy, cz]; q.g.dispose(); }
      const g = new BG(); g.setAttribute('position', new BA(P, 3)); g.setAttribute('normal', new BA(N, 3)); g.setAttribute('aInfo', new BA(I, 4)); g.setAttribute('aC', new BA(C, 3)); g.computeBoundingSphere(); geos.push(g);
      const m1 = new T.Mesh(g, matBody); m1.renderOrder = 5; const m2 = new T.Mesh(g, matRim); m2.renderOrder = 6; pivot.add(m1, m2); meshes.push(m1, m2); }
    if (b.lin.length) { let n = 0; for (const q of b.lin) n += q.g.getAttribute('position').count;
      const P = new Float32Array(n * 3), I = new Float32Array(n * 4), C = new Float32Array(n * 3); let o = 0;
      for (const q of b.lin) { const pa = q.g.getAttribute('position'); q.g.computeBoundingBox(); const bb = q.g.boundingBox; const cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, cz = (bb.min.z + bb.max.z) / 2;
        for (let i = 0; i < pa.count; i++, o++) { P[o * 3] = pa.getX(i); P[o * 3 + 1] = pa.getY(i); P[o * 3 + 2] = pa.getZ(i); I.set(q.info, o * 4); C[o * 3] = cx; C[o * 3 + 1] = cy; C[o * 3 + 2] = cz; } q.g.dispose(); }
      const g = new BG(); g.setAttribute('position', new BA(P, 3)); g.setAttribute('aInfo', new BA(I, 4)); g.setAttribute('aC', new BA(C, 3)); g.computeBoundingSphere(); geos.push(g);
      const l = new T.LineSegments(g, matLine); l.renderOrder = 7; pivot.add(l); meshes.push(l); }
  }

  // ---------- GPU particles: rising flame wisps + sparks (one draw call) ----------
  const NP = lite ? 56 : 180; { const pos = new Float32Array(NP * 18), q = new Float32Array(NP * 18), r = new Float32Array(NP * 24);
    const corners = [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]];
    for (let i = 0; i < NP; i++) { const rr = [Math.random(), Math.random(), Math.random(), Math.random()], type = i % 4 === 0 ? 1 : 0;
      for (let k = 0; k < 6; k++) { const o = i * 6 + k; q[o * 3] = corners[k][0]; q[o * 3 + 1] = corners[k][1]; q[o * 3 + 2] = type; r.set(rr, o * 4); } }
    const g = new BG(); g.setAttribute('position', new BA(pos, 3)); g.setAttribute('aQ', new BA(q, 3)); g.setAttribute('aR', new BA(r, 4)); geos.push(g);
    const M = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide });
    M.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
      sh.vertexShader = `attribute vec3 aQ; attribute vec4 aR; uniform float uTime, uPR, uPY0, uPH, uPRise, uPS, uPN; varying vec2 vQ; varying float vL, vT, vF;
` + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(0.0);').replace('#include <project_vertex>', `
float per = 1.3 + aR.w * 1.4; float life = fract(uTime / per + aR.x);
float on = step(fract(aR.x * 7.13 + aR.y * 3.7), uPN);
float ang = aR.y * 6.2832 + uTime * 0.25 * (aR.z - 0.5) + life * 0.8 * (aR.w - 0.5);
float rad = uPR * (0.3 + aR.z * 0.8) * (1.0 - life * 0.35);
vec3 c = vec3(cos(ang) * rad, uPY0 + aR.z * uPH * 0.9 + life * uPRise * (aQ.z > 0.5 ? 1.6 : 1.0), sin(ang) * rad * 0.8 - 0.2);
float sz = (aQ.z > 0.5 ? 0.06 : 0.3) * (0.6 + aR.w) * uPS * (1.0 - life * 0.45) * on;
vec4 mvPosition = modelViewMatrix * vec4(c, 1.0);
mvPosition.xy += vec2(aQ.x * sz, aQ.y * sz * (aQ.z > 0.5 ? 1.0 : 2.8));
gl_Position = projectionMatrix * mvPosition; vQ = aQ.xy; vL = life; vT = aQ.z; vF = smoothstep(4.0, 12.0, -mvPosition.z);`);
      sh.fragmentShader = `uniform vec3 uCore, uRim; uniform float uOp, uDark; varying vec2 vQ; varying float vL, vT, vF;
` + sh.fragmentShader.replace('#include <opaque_fragment>', `float d = length(vQ); float a = smoothstep(1.0, 0.1, d) * sin(vL * 3.1416);
vec3 cc = uDark > 0.5 ? uRim : uCore; vec3 col = vT > 0.5 ? mix(vec3(1.0), uRim, 0.5) : mix(uRim, cc, 0.55 + 0.4 * vL);
gl_FragColor = vec4(col, a * uOp * vF * (vT > 0.5 ? 0.95 : 0.5));`); };
    M.customProgramCacheKey = () => 'sus-part'; mats.push(M);
    var parts = new T.Mesh(g, M); parts.frustumCulled = false; parts.renderOrder = 8; root.add(parts); }

  // ---------- ground glow: a soft disc with two rings and slow ticks (original pattern) ----------
  const ringG = new T.RingGeometry(0.001, 1, lite ? 24 : 48, 2); geos.push(ringG);
  const RM = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide });
  RM.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec2 vR;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); vR = position.xy;');
    sh.fragmentShader = 'uniform vec3 uCore, uRim; uniform float uOp, uTime, uDark; varying vec2 vR;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `float r = length(vR); float an = atan(vR.y, vR.x);
float disc = pow(max(0.0, 1.0 - r), 1.6) * 0.55;
float r1 = exp(-pow((r - 0.66) * 38.0, 2.0)) * 0.7, r2 = exp(-pow((r - 0.93) * 50.0, 2.0)) * 0.5;
float tk = step(0.86, fract(an / 6.2832 * 28.0 + uTime * 0.03)) * step(0.72, r) * step(r, 0.88) * 0.45;
float pu = 0.85 + 0.15 * sin(uTime * 2.1);
vec3 cc = uDark > 0.5 ? uRim : uCore; gl_FragColor = vec4(mix(cc, uRim, r1 + r2 + tk), (disc + r1 + r2 + tk) * uOp * pu * 0.8);`); };
  RM.customProgramCacheKey = () => 'sus-ring'; mats.push(RM);
  const ground = new T.Mesh(ringG, RM); ground.rotation.x = -PI / 2; ground.position.y = 0.08; ground.renderOrder = 4; ground.frustumCulled = false; root.add(ground);
  const cvTmp = new T.Vector3();
  ground.onBeforeRender = (r, s, cam) => { // the see-through window follows the pilot (ribcage centre at stage 1, the crystal after)
    if (lastStage >= 3) pilot.getWorldPosition(cvTmp); else if (lastStage >= 2) crystal.getWorldPosition(cvTmp); else { root.updateMatrixWorld(); cvTmp.set(0, 1.0 / Math.max(0.5, root.scale.y), 0); root.localToWorld(cvTmp); }
    cvTmp.applyMatrix4(cam.matrixWorldInverse); U.uCv.value.copy(cvTmp); };

  // the soft inner light
  const lightP = new T.Sprite(new T.SpriteMaterial({ map: D.softDot(), color: new T.Color(sp.rim), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
  lightP.position.set(0, 2.8, 0); lightP.scale.set(7, 9, 1); body.add(lightP); mats.push(lightP.material);
  // the cockpit core: a bright soft glow just behind the pilot, so the player's silhouette reads through the faceplate
  const coreP = new T.Sprite(new T.SpriteMaterial({ map: D.softDot(), color: new T.Color(sp.rim).lerp(new T.Color(0xffffff), 0.35), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
  coreP.position.set(0, 0.0, -0.22); coreP.scale.set(1.05, 1.35, 1); coreP.renderOrder = 6; pilot.add(coreP); mats.push(coreP.material);

  let swing = null, t = 0, lastStage = 0, phase = 0, lastSin = 0, rise = 0, mv = 0; const fp = new T.Vector3();
  const api = {
    root,
    setColor(s) { sp = s; U.uCore.value.set(s.core); U.uRim.value.set(s.rim); U.uDark.value = s.dark ? 1 : 0; lightP.material.color.set(s.rim); coreP.material.color.set(s.rim).lerp(new T.Color(0xffffff), 0.35); trail.material.color.set(s.rim); },
    crystalPos(v) { root.updateMatrixWorld(true); return (lastStage >= 3 ? pilot : crystal).getWorldPosition(v); }, // where the host floats the player
    scale() { return root.scale.x; },
    swing(kind, side) { swing = { kind, side: kind === 'heavy' ? 1 : (lastStage >= 3 ? 1 : side), t: 0 }; },
    wave(pos, f, reach) { const fx = fxGet && fxGet(); if (!fx) return; const g = new T.RingGeometry(2.4, 3.6, 20, 1, PI / 2 - 1.1, 2.2); const m = new T.MeshBasicMaterial({ color: new T.Color(sp.rim).lerp(new T.Color(0xffffff), 0.2), transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
      const w = new T.Mesh(g, m); const yaw = Math.atan2(f.x, f.z); w.rotation.set(-PI / 2, 0, 0); const holder = new T.Group(); holder.add(w); holder.rotation.y = yaw; const S = root.scale.x; holder.scale.setScalar(S * 0.9); holder.position.set(pos.x, pos.y + 1.1, pos.z);
      fx.addMesh(holder, 0.6, (o, tt) => { const d = tt / 0.6; o.position.set(pos.x + f.x * reach * d, pos.y + 1.1, pos.z + f.z * reach * d); o.scale.setScalar(S * 0.9 * (1 + d * 0.6)); m.opacity = 0.9 * (1 - d); if (Math.random() < 0.7) fx.emit(o.position, { n: 3, color: new T.Color(sp.rim).getHex(), speed: 4, life: 0.5, size: 1.4 }); });
      setTimeout(() => { g.dispose(); m.dispose(); }, 900); },
    // stT = seconds since this stage began, move = 0..1 how hard the owner is walking, onStep(worldPos) = a stage-4 footfall
    update(dt, stT, stage, pl, move = 0, onStep = null) {
      t += dt; lastStage = stage; if (pl) { root.position.set(pl.pos.x, pl.pos.y, pl.pos.z); root.rotation.y = pl.yaw || 0; }
      const tgt = SCALE[stage - 1] || 1; const cur = root.scale.x; root.scale.setScalar(cur + (tgt - cur) * Math.min(1, dt * 3));
      const grow = Math.min(1, t / 0.6) * (pl && pl.fade != null ? pl.fade : 1); mv += (move - mv) * Math.min(1, dt * 4);
      U.uTime.value = t; U.uStage.value = stage; U.uStT.value = stT; U.uOp.value = grow; U.uSee.value = 1; U.uMove.value = mv;
      U.uHr.value = stage >= 3 ? 0.95 : 0.75; U.uWmin.value = stage >= 3 ? 0.2 : 0.3;
      // particles + ground glow grow with the warrior
      const H = [4.2, 5.4, 6.2, 9.5][stage - 1] || 4; U.uPH.value = H; U.uPR.value = stage >= 4 ? 2.4 : 2.0; U.uPY0.value = stage >= 4 ? 0.3 : 0.2; U.uPRise.value = stage >= 3 ? 3.0 : 2.2;
      U.uPN.value = [0.3, 0.5, 0.75, 1][stage - 1] || 0.3; U.uPS.value = stage >= 3 ? 1.15 : 1;
      ground.scale.setScalar([2.4, 3.0, 3.5, 4.1][stage - 1] || 2.4);
      // stage 4: the upper body rides up onto the legs, and the legs walk with heavy stomps
      rise += ((stage >= 4 ? LEG - 0.5 : 0) - rise) * Math.min(1, dt * 2.5);
      if (stage >= 4) { phase += dt * (0.9 + 1.6 * move) * (move > 0.05 ? 1 : 0); const s = Math.sin(phase * PI);
        for (const L of legs) { const q = L.sx > 0 ? s : -s; L.hip.rotation.x = -q * 0.55 * move; L.knee.rotation.x = Math.max(0, q) * 0.7 * move + 0.05; }
        if (move > 0.05 && Math.sign(s) !== Math.sign(lastSin) && onStep) { const L = legs[s > 0 ? 1 : 0]; L.foot.getWorldPosition(fp); onStep(fp); } lastSin = s; }
      for (const L of legs) L.hip.visible = stage >= 4;
      body.position.y = rise + Math.sin(t * 1.4) * 0.06 + (stage >= 4 ? Math.abs(Math.sin(phase * PI)) * 0.12 * move : 0);
      body.rotation.z = stage >= 4 ? Math.sin(phase * PI) * 0.025 * move : 0; body.rotation.x = stage >= 4 ? 0.05 * mv : 0;
      halo.rotation.z = Math.sin(t * 0.5) * 0.08; halo.position.y = 4.7 + Math.sin(t * 0.9) * 0.08; head.rotation.y = Math.sin(t * 0.6) * 0.06;
      // arms: idle sway + swings
      for (const a of arms) { a.up.rotation.x = a.base.x + Math.sin(t * 1.3 + a.sx) * 0.05; a.up.rotation.y = 0; a.up.rotation.z = a.base.z; a.el.rotation.x = a.eb; }
      if (stage >= 3) { arms[0].up.rotation.x = 0.15; arms[0].el.rotation.x = -0.55; arms[1].up.rotation.x = 0.25; arms[1].el.rotation.x = -1.15; } // blade low and forward, shield arm raised
      if (stage >= 4 && mv > 0.05) { const s = Math.sin(phase * PI); arms[0].up.rotation.x += s * 0.12 * mv; arms[1].up.rotation.x -= s * 0.12 * mv; }
      trail.visible = false;
      if (swing) { swing.t += dt; const s = swing.t; const a = arms[swing.side > 0 ? 0 : 1];
        if (swing.kind === 'light') { const k = Math.min(1, s / 0.32); const e = k < 0.3 ? -k / 0.3 : (k - 0.3) / 0.7; // wind back, then sweep across
          a.up.rotation.x = 1.25; a.up.rotation.y = (0.9 - e * 2.1) * -a.sx; a.el.rotation.x = -0.35;
          if (stage >= 3 && k > 0.3 && k < 1) { trail.visible = true; trail.material.opacity = 0.55 * (1 - k); trail.rotation.z = -PI * 0.45 + (1 - k) * 0.6; } }
        else { const k = Math.min(1, s / 0.6); const up = k < 0.55 ? k / 0.55 : 1 - (k - 0.55) / 0.15; // raise overhead, then cleave down
          a.up.rotation.x = k < 0.55 ? 0.35 - up * 3.3 : Math.max(0.35 - 3.3 + ((k - 0.55) / 0.15) * 4.6, -2.95); if (k >= 0.7) a.up.rotation.x = 1.35; a.el.rotation.x = k < 0.55 ? -0.3 : -0.15; a.up.rotation.z = a.base.z * 0.4;
          if (k > 0.6 && k < 1) { trail.visible = true; trail.material.opacity = 0.65 * (1 - k); trail.rotation.z = -PI * 0.45; } }
        if (s > 0.8) swing = null; }
      const pulse = 0.85 + Math.sin(t * 3.1) * 0.08 + Math.sin(t * 7.3) * 0.04;
      lightP.material.opacity = 0.16 * pulse * grow; coreP.material.opacity = stage >= 3 ? (0.5 + Math.sin(t * 2.4) * 0.08) * grow * Math.min(1, stT * 1.5) : 0; lightP.position.y = (stage >= 3 ? 3.4 : 2.6) + rise;
    },
    dispose() { root.parent && root.parent.remove(root); for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); },
  };
  return api;
}

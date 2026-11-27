// v1.118.5 NINE-TAILS SUSANOO FUSION (Trae, Nov 10 10:00 PM: "combine nine tails and nine tails only to susanoo as shown in the anime";
// 10:02 PM: "have the susanoo cloak fully around the nine tails"). In Full Beast form a Nine-Tails host who owns Susanoo wraps the giant fox in
// a full Susanoo armor cloak: an outer mantle of chakra flame around the whole beast (head, body, legs, every tail), a lamellar carapace,
// pauldrons, flank skirts, greaves, a horned helmet with a crescent crest and a face mask, and nine blade-tipped tails (two carry long blades).
// Original procedural geometry in the game's own Susanoo style (fresnel chakra, flame tongues, assembly from sparks); lives in the lazy
// beast chunk (site/bx.js). One merged mesh per moving pivot, one shader for every piece (aM picks plate / seam / flame / blade / eye).
let D = null, T = null, tmp = null, tmp2 = null;
export function initFz(d) { D = d; T = d.T; tmp = new T.Vector3(); tmp2 = new T.Vector3(); }
const PI = Math.PI;
const NOISE = `float h3(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
// aM: 0 plate · 1 glowing seam/trim · 2 flame mantle · 3 blade · 4 eye/mask slit · 5 glass dome (the pilot shows through) · 6 tail sheath
const VD = `attribute vec3 aC; attribute vec2 aI; uniform float uK, uT, uFl; varying vec3 vN, vV, vP, vW, vWN; varying float vM, vK;
`;
const VB = `float k = clamp((uK - aI.y) / 0.45, 0.0, 1.0); vK = k; k = k * k * (3.0 - 2.0 * k); vM = aI.x; vP = position;
vec3 transformed = mix(aC, position, max(k, 0.0005));
if (aI.x > 1.5 && aI.x < 2.5) { float f = vn(position * 0.9 + vec3(0.0, -uT * 2.4, 0.0)); transformed += normal * (f * 0.55 + 0.1) * uFl * k; transformed.y += max(0.0, f - 0.45) * 0.9 * uFl * k; }
`;
const VA = `#include <project_vertex>
vN = normalize(normalMatrix * normal); vV = -mvPosition.xyz; vW = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * normal);`;
const FD = `uniform vec3 uCore, uRim; uniform float uT, uOp, uLite, uBr; varying vec3 vN, vV, vP, vW, vWN; varying float vM, vK;
`;
const FB_ = `if (vK < 0.01) discard;
vec3 n = normalize(vN); vec3 vv = normalize(vV); float fr = 1.0 - abs(dot(n, vv)); float f2 = fr * fr;
float flash = (1.0 - vK) * 1.4; float m = vM; vec3 col; float a;
if (m < 0.5) { // armor plate: dense violet chakra, lit from above so the plates read as solid armor, a hard bright edge, slow light flowing over it
  vec3 wn = normalize(vWN); float lam = max(dot(wn, normalize(vec3(0.35, 1.0, 0.25))), 0.0); float back = max(dot(wn, normalize(vec3(-0.5, -0.2, -0.6))), 0.0);
  float fl = vn(vW * 0.35 + vec3(0.0, -uT * 0.8, 0.0)); float band = smoothstep(0.9, 1.0, sin(vW.y * 1.6 + vW.z * 0.3 - uT * 1.4) * 0.5 + 0.5) * 0.35;
  float edge = smoothstep(0.62, 0.98, fr);
  float fi = smoothstep(0.55, 0.9, vn(vW * 0.55 + vec3(0.0, -uT * 1.6, 0.0)));
  col = uCore * (0.3 + 0.6 * lam) + uRim * (back * 0.12 + band * 0.5 + fi * 0.22); col = mix(col, uRim * 1.15, edge * 0.75 + flash * 0.6); a = 0.8 + edge * 0.17 - fi * 0.1;
} else if (m < 1.5) { float p = 0.8 + 0.2 * sin(uT * 3.0 + vW.y * 0.6); col = mix(uRim, vec3(1.0), 0.25) * (1.15 + flash); a = 0.9 * p;
} else if (m < 2.5) { // flame mantle: thin tongues of chakra licking upward around the whole beast (no hard outline)
  float f = vn(vW * 0.32 + vec3(0.0, -uT * 2.1, uT * 0.3)) * 0.65 + vn(vW * 0.9 + vec3(uT * 0.4, -uT * 3.4, 0.0)) * 0.35;
  float t = smoothstep(0.5, 0.82, f); if (t < 0.02) discard; float soft = 1.0 - smoothstep(0.75, 1.0, fr);
  col = mix(uCore * 1.15, uRim * 1.3, t); a = t * 0.42 * soft * (uLite > 0.5 ? 0.8 : 1.0);
} else if (m < 3.5) { float e = smoothstep(0.35, 1.0, fr); col = mix(uRim, vec3(1.0), 0.3 + e * 0.5) * (1.0 + flash); a = 0.62 + e * 0.35;
} else if (m < 4.5) { col = mix(uRim, vec3(1.0, 0.96, 0.9), 0.55) * 1.4; a = 0.95;
} else if (m > 5.5) { // tail sheath: lighter spectral armor, flame flowing toward the tip
  float e = smoothstep(0.35, 1.0, fr); float fi = smoothstep(0.5, 0.85, vn(vW * 0.6 + vec3(0.0, -uT * 2.2, 0.0))); col = mix(uCore * 0.75, uRim * 1.2, e * 0.9 + fi * 0.3 + flash * 0.5); a = 0.3 + e * 0.5 + fi * 0.08;
} else { float e = smoothstep(0.45, 1.0, fr); col = mix(uCore * 0.8, uRim * 1.2, e); a = 0.12 + e * 0.6; }
col += uRim * uBr * (0.25 + fr * 0.6); a = a + uBr * 0.08; a *= uOp; gl_FragColor = vec4(col, clamp(a, 0.0, 0.97));
`;
const FR = `if (vK < 0.01 || vM > 0.5) discard; vec3 n = normalize(vN); vec3 vv = normalize(vV); float fr = 1.0 - abs(dot(n, vv)); float r = pow(fr, 3.0);
gl_FragColor = vec4(uRim * (0.9 + (1.0 - vK)), r * 0.7 * uOp);
`;
function geoKit() {
  const BG = Object.getPrototypeOf(T.BoxGeometry); const probe = new T.BoxGeometry(1, 1, 1); const BA = probe.getAttribute('position').constructor; probe.dispose();
  const XO = new T.Group();
  const xf = (g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => { XO.position.set(p[0], p[1], p[2]); XO.rotation.set(r[0], r[1], r[2]); XO.scale.set(s[0], s[1], s[2]); XO.updateMatrix(); g.applyMatrix4(XO.matrix); return g; };
  const mk = (pos, nor, idx) => { const g = new BG(); g.setAttribute('position', new BA(pos, 3)); if (nor) g.setAttribute('normal', new BA(nor, 3)); if (idx) { g.setIndex(idx); if (!nor) g.computeVertexNormals(); } return g; };
  // loft: rings[i] = array of [x,y,z]; open strip (closed=false) or closed loop
  const loft = (rings, closed) => { const pos = [], idx = []; const R = rings[0].length; for (const r of rings) for (const q of r) pos.push(q[0], q[1], q[2]);
    const W = closed ? R : R - 1; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < W; j++) { const a = i * R + j, b = i * R + (j + 1) % R, c = (i + 1) * R + j, d = (i + 1) * R + (j + 1) % R; idx.push(a, c, b, b, c, d); }
    return mk(pos, null, idx); };
  return { BG, BA, xf, mk, loft };
}
// one bin per moving pivot: pieces are merged into one mesh (plus an additive rim pass on the big pivots)
function binner(K) { const bins = new Map();
  const put = (pivot, g, mat, delay) => { let b = bins.get(pivot); if (!b) { b = []; bins.set(pivot, b); } const ng = g.index ? g.toNonIndexed() : g; if (!ng.getAttribute('normal')) ng.computeVertexNormals();
    ng.computeBoundingBox(); const c = new T.Vector3(); ng.boundingBox.getCenter(c); b.push({ g: ng, m: mat, d: delay, c }); return ng; };
  const flush = (mat, rimMat, rimSet) => { const out = [];
    for (const [pivot, list] of bins) { let n = 0; for (const it of list) n += it.g.getAttribute('position').count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = new Float32Array(n * 2); let o = 0;
      for (const it of list) { const p = it.g.getAttribute('position').array, q = it.g.getAttribute('normal').array, cnt = p.length / 3; P.set(p, o * 3); N.set(q, o * 3);
        for (let i = 0; i < cnt; i++) { C[(o + i) * 3] = it.c.x; C[(o + i) * 3 + 1] = it.c.y; C[(o + i) * 3 + 2] = it.c.z; I[(o + i) * 2] = it.m; I[(o + i) * 2 + 1] = it.d; } o += cnt; it.g.dispose(); }
      const g = new K.BG(); g.setAttribute('position', new K.BA(P, 3)); g.setAttribute('normal', new K.BA(N, 3)); g.setAttribute('aC', new K.BA(C, 3)); g.setAttribute('aI', new K.BA(I, 2));
      const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 9; pivot.add(mesh); out.push(mesh);
      if (rimMat && rimSet.has(pivot)) { const r = new T.Mesh(g, rimMat); r.frustumCulled = false; r.renderOrder = 10; r.scale.setScalar(1.025); pivot.add(r); out.push(r); } }
    return out; };
  return { put, flush }; }

// ---- the armor, fitted to the Nine-Tails model (src/bx/beasts.js ninetails(): model units, body centre y 0 in B.body) ----
export function buildFz(B, spec, low) {
  const K = geoKit(), { xf, loft } = K, bin = binner(K), put = bin.put; const SEG = low ? 10 : 18;
  const U = { uBr: { value: 0 }, uK: { value: 0 }, uT: { value: 0 }, uFl: { value: 1 }, uOp: { value: 1 }, uLite: { value: low ? 1 : 0 }, uCore: { value: new T.Color(spec.core) }, uRim: { value: new T.Color(spec.rim) } };
  const patch = (M, key, fb) => { M.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = VD + NOISE + sh.vertexShader.replace('#include <begin_vertex>', VB).replace('#include <project_vertex>', VA);
    sh.fragmentShader = FD + NOISE + sh.fragmentShader.replace('#include <opaque_fragment>', fb); }; M.customProgramCacheKey = () => 'fz-' + key + (low ? 'l' : ''); return M; };
  const mat = patch(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: low ? 0 : T.DoubleSide, fog: false }), 'a', FB_);
  const rim = low ? null : patch(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }), 'r', FR);
  const sph = (r, w = 16, h = 11, ps, pl, ts, tl) => new T.SphereGeometry(r, low ? Math.max(8, w * 0.6 | 0) : w, low ? Math.max(6, h * 0.6 | 0) : h, ps, pl, ts, tl);
  const cyl = (a, b, h, n = 14, open = true, ts = 0, tl = PI * 2) => new T.CylinderGeometry(a, b, h, low ? Math.max(6, n * 0.6 | 0) : n, 1, open, ts, tl);
  const cone = (r, h, n = 6) => new T.ConeGeometry(r, h, n);
  // torso profile from the fox's three body spheres: half-width, top and centre height at a given z
  const SP = [[0, 0.4, 2.4, 2.6, 2.73, 3.38], [0, 0.2, -2.6, 2.3, 2.19, 2.88], [0, 0.1, 0, 2.0, 1.8, 2.8]];
  const prof = (z) => { let w = 0.6, top = 0.5, bot = -0.5; for (const [, cy, cz, a, b, c] of SP) { const u = (z - cz) / c; if (Math.abs(u) >= 1) continue; const k = Math.sqrt(1 - u * u); w = Math.max(w, a * k); top = Math.max(top, cy + b * k); bot = Math.min(bot, cy - b * k); } return { w, top, bot, cy: (top + bot) / 2 }; };
  const b = B.body;
  // 1 · lamellar carapace: overlapping bands from the shoulders to the rump, each band flares at its rear edge like stacked plates
  const NB = low ? 6 : 8, z0 = 5.0, z1 = -5.3;
  for (let i = 0; i < NB; i++) { const za = z0 + (z1 - z0) * (i / NB) + 0.25, zb = z0 + (z1 - z0) * ((i + 1) / NB) - 0.15; const rings = [];
    const NZ = 4; for (let s = 0; s <= NZ; s++) { const z = za + (zb - za) * (s / NZ), P = prof(z), fl = 1.13 + 0.07 * (s / NZ), ring = [];
      for (let j = 0; j <= SEG; j++) { const a = -0.18 * PI + (1.36 * PI) * (j / SEG); // from low right, over the top, to low left
        ring.push([Math.cos(a) * (P.w * fl + 0.18), P.cy + Math.sin(a) * ((P.top - P.cy) * fl + 0.22), z]); }
      rings.push(ring); }
    put(b, loft(rings, false), 0, 0.05 + i * 0.06);
    // the glowing seam on each band's rear lip
    const Pz = prof(zb), sr = []; for (let s = 0; s < 2; s++) { const ring = []; for (let j = 0; j <= SEG; j++) { const a = -0.18 * PI + (1.36 * PI) * (j / SEG); const fl = 1.185 + s * 0.012;
      ring.push([Math.cos(a) * (Pz.w * fl + 0.18), Pz.cy + Math.sin(a) * ((Pz.top - Pz.cy) * fl + 0.22), zb + 0.02 - s * 0.12]); } sr.push(ring); }
    put(b, loft(sr, false), 1, 0.1 + i * 0.06); }
  // dorsal blades: a row of swept fins along the spine
  for (let i = 0; i < (low ? 5 : 7); i++) { const z = 4.2 - i * 1.45, P = prof(z), h = 1.9 - i * 0.12; put(b, xf(cone(0.55, h, 4), [0, P.top * 1.16 + 0.35 + h * 0.35, z - 0.35], [-0.9, PI / 4, 0], [0.25, 1, 1.4]), 3, 0.3 + i * 0.05); }
  // rump guard over the back of the hips, and a collar where the tails leave the body
  put(b, xf(sph(2.75, 16, 10, 0, PI * 2, 0, PI * 0.62), [0, 0.35, -3.6], [-PI * 0.5 - 0.15, 0, 0], [1.02, 1.0, 1.08]), 0, 0.2);
  put(b, xf(cyl(1.75, 1.95, 0.16, 16), [0, 0.6, -4.95], [PI * 0.5 + 0.2, 0, 0]), 1, 0.26);
  // breastplate under the neck and the belly guard
  put(b, xf(sph(3.0, 16, 10, 0, PI, 0.12 * PI, 0.8 * PI), [0, -0.1, 3.05], [0.12, 0, 0], [1.0, 1.08, 1.0]), 0, 0.18);
  for (let i = 0; i < 3; i++) put(b, xf(sph(3.06, 16, 4, 0.08 * PI, 0.84 * PI, (0.3 + i * 0.17) * PI, 0.02 * PI), [0, -0.1, 3.05], [0.12, 0, 0], [1.0, 1.08, 1.0]), 1, 0.24 + i * 0.03);
  // flank skirts: three overlapping rows of lames hanging along each side
  for (const sx of [-1, 1]) for (let row = 0; row < 3; row++) for (let i = 0; i < (low ? 4 : 6); i++) { const n = low ? 4 : 6, z = 3.6 - i * (7.6 / (n - 1)), P = prof(z); const y = P.cy - 0.1 - row * 0.85, x = sx * (P.w * 1.2 + 0.25 + row * 0.12);
    put(b, xf(new T.BoxGeometry(0.12, 1.05, 1.5), [x, y, z], [0, sx * 0.08, sx * (0.28 + row * 0.08)]), row === 2 ? 1 : 0, 0.32 + row * 0.07 + i * 0.02); }
  // pauldrons over the front legs (three stacked shells) and hip guards over the hind legs
  for (const sx of [-1, 1]) { for (let t = 0; t < 3; t++) put(b, xf(sph(1.9 - t * 0.28, 14, 9, 0, PI, 0, PI * 0.55), [sx * (2.35 + t * 0.12), 1.0 - t * 0.85, 3.0], [0, sx > 0 ? PI * 0.5 : -PI * 0.5, sx * (0.55 + t * 0.12)], [1.05, 1.0, 1.35]), t === 2 ? 1 : 0, 0.12 + t * 0.06);
    put(b, xf(cone(0.42, 2.2, 4), [sx * 2.9, 1.9, 3.3], [-0.5, 0, sx * -0.9], [0.4, 1, 1]), 3, 0.3);
    for (let t = 0; t < 2; t++) put(b, xf(sph(1.75 - t * 0.25, 14, 9, 0, PI, 0, PI * 0.55), [sx * (2.15 + t * 0.12), 0.6 - t * 0.8, -2.9], [0, sx > 0 ? PI * 0.5 : -PI * 0.5, sx * (0.5 + t * 0.12)], [1.0, 1.0, 1.3]), t === 1 ? 1 : 0, 0.2 + t * 0.06); }
  // the flame mantle around the torso (three inflated body shells)
  put(b, xf(sph(1, 20, 14), [0, 0.5, 0.15], [0, 0, 0], [3.9, 3.9, 7.1]), 2, 0.0);
  // 2 · neck: gorget rings + mantle
  const nk = B.neck; for (let i = 0; i < 4; i++) { put(nk, xf(cyl(1.78 - i * 0.1, 2.02 - i * 0.1, 0.8, 16), [0, -0.1 + i * 0.72, 0], [0, 0, 0]), 0, 0.22 + i * 0.05); put(nk, xf(cyl(1.82 - i * 0.1 + 0.05, 1.86 - i * 0.1 + 0.05, 0.1, 16), [0, 0.28 + i * 0.72, 0]), 1, 0.26 + i * 0.05); }
  put(nk, xf(cyl(1.9, 2.5, 3.6, 16, false), [0, 1.2, 0]), 2, 0.0);
  // 3 · helmet: skull shell, brow, crescent crest, swept horns, cheek guards, a long faceted face mask with glowing eye slits
  const hd = B.head;
  put(hd, xf(sph(2.05, 18, 12, 0, PI * 2, 0, PI * 0.56), [0, 0.1, -0.1], [-0.12, 0, 0], [1.02, 0.92, 1.18]), 5, 0.4);
  for (let i = 0; i < 3; i++) put(hd, xf(cyl(0.12, 0.12, 4.4 - i * 0.6, 4), [0, 1.85 - i * 0.04, -0.35 + i * 0.0], [PI * 0.5 - 0.15, 0, (i - 1) * 0.55], [1, 1, 0.6]), 1, 0.44);
  put(hd, xf(new T.TorusGeometry(1.72, 0.11, 5, 28, PI * 1.1), [0, 0.38, 0.35], [PI * 0.42, 0, -0.05 * PI], [1.1, 1.25, 1]), 1, 0.46);
  // crest: a tall crescent in front of the forehead (original kabuto crest shape)
  { const rings = [], NN = low ? 10 : 18; for (let i = 0; i <= NN; i++) { const u = i / NN - 0.5, w = 0.3 * (1 - Math.abs(u) * 1.7) + 0.05; const cx = u * 5.2, cy = 1.55 + u * u * 7.0;
      rings.push([[cx, cy - w * 2.2, 1.15], [cx, cy, 1.25 + w], [cx, cy + w * 2.2, 1.15], [cx, cy, 1.05 - w]]); } put(hd, loft(rings, true), 3, 0.6); }
  put(hd, xf(new T.OctahedronGeometry(0.5, 0), [0, 1.5, 1.3], [0, 0, 0], [1, 1.5, 0.6]), 4, 0.62);
  for (const sx of [-1, 1]) {
    // horns sweeping back from the temples
    const rings = [], NN = low ? 6 : 10; for (let i = 0; i <= NN; i++) { const t = i / NN, r = 0.55 * (1 - t) + 0.03; const p = [sx * (1.2 + t * 2.4), 0.9 + t * 3.0 - t * t * 0.6, -0.1 - t * 4.2]; const ring = [];
      for (let j = 0; j < 6; j++) { const a = j / 6 * PI * 2; ring.push([p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2]]); } rings.push(ring); } put(hd, loft(rings, true), 3, 0.58);
    // cheek guards flaring out behind the jaw
    put(hd, xf(sph(1.25, 12, 8, 0, PI, 0, PI * 0.6), [sx * 1.45, -0.45, -0.15], [0, sx > 0 ? PI * 0.5 : -PI * 0.5, sx * 0.85], [0.95, 1.0, 1.3]), 0, 0.5);
    put(hd, xf(sph(1.3, 12, 8, 0, PI, PI * 0.5, PI * 0.08), [sx * 1.45, -0.45, -0.15], [0, sx > 0 ? PI * 0.5 : -PI * 0.5, sx * 0.85], [0.95, 1.0, 1.3]), 1, 0.52);
    // ear guards
    put(hd, xf(xf(cone(1.0, 4.0, 4), [0, 1.55, 0], [0, PI * 0.25, 0], [1, 1, 0.62]), [sx * 1.0, 1.3, -0.4], [-0.35, 0, sx * -0.32]), 0, 0.55); put(hd, xf(xf(cone(0.42, 1.4, 4), [0, 3.9, 0], [0, PI * 0.25, 0], [1, 1, 0.62]), [sx * 1.0, 1.3, -0.4], [-0.35, 0, sx * -0.32]), 3, 0.6);
    // eye slits: glowing bars over the fox's eyes
    put(hd, xf(new T.BoxGeometry(0.95, 0.16, 0.2), [sx * 0.78, 0.48, 1.42], [0, sx * 0.4, sx * -0.28]), 4, 0.66); }
  // face mask: a faceted snout guard over the muzzle with a ridge down its nose
  put(hd, xf(cyl(0.78, 1.18, 3.3, 4, false), [0, -0.12, 2.15], [PI * 0.5 + 0.08, PI * 0.25, 0], [1.05, 1, 0.78]), 0, 0.64);
  put(hd, xf(new T.BoxGeometry(0.14, 0.14, 3.1), [0, 0.42, 2.1], [0.12, 0, 0]), 1, 0.68);
  put(hd, xf(sph(2.6, 18, 12), [0, 0.4, 0.5], [0, 0, 0], [1, 1, 1.25]), 2, 0.02);
  if (B.jaw) { put(B.jaw, xf(cyl(0.6, 0.85, 2.8, 4, false), [0, -0.25, 1.25], [PI * 0.5, PI * 0.25, 0], [1.05, 1, 0.55]), 0, 0.66); for (const sx of [-1, 1]) put(B.jaw, xf(cone(0.13, 0.7, 4), [sx * 0.5, 0.15, 2.45], [-0.3, 0, 0]), 3, 0.7); }
  // 4 · legs: thigh plates, knee cops, greaves, sabatons with claw blades, flame sleeves
  for (const L of B.legs) { const fr = L.hip.position.z > 0;
    put(L.hip, xf(sph(1.35, 14, 9, 0, PI * 2, 0, PI * 0.62), [0, -0.5, 0], [fr ? -0.15 : 0.15, 0, 0], [1.1, 1.55, 1.25]), 0, 0.3);
    put(L.hip, xf(cyl(1.18, 1.0, 0.12, 14), [0, -1.45, 0]), 1, 0.34);
    put(L.hip, xf(cyl(1.35, 1.1, 3.6, 12, false), [0, -1.6, 0]), 2, 0.0);
    put(L.knee, xf(sph(0.95, 12, 8), [0, 0, 0.2], [0, 0, 0], [1, 1, 0.9]), 0, 0.36);
    put(L.knee, xf(cyl(0.82, 0.66, 2.5, 12), [0, -1.65, 0.05]), 0, 0.4);
    put(L.knee, xf(cyl(0.86, 0.86, 0.1, 12), [0, -0.42, 0.05]), 1, 0.42); put(L.knee, xf(cyl(0.7, 0.7, 0.1, 12), [0, -2.85, 0.05]), 1, 0.44);
    put(L.knee, xf(cone(0.35, 1.5, 4), [0, -0.1, 0.8], [PI * 0.62, 0, 0], [0.35, 1, 1]), 3, 0.45);
    put(L.knee, xf(cyl(1.0, 0.85, 3.4, 12, false), [0, -1.5, 0]), 2, 0.0);
    put(L.ft, xf(sph(0.95, 12, 8, 0, PI * 2, 0, PI * 0.5), [0, -0.05, 0.35], [0, 0, 0], [1.05, 0.7, 1.5]), 0, 0.46);
    for (let i = -1; i <= 1; i++) put(L.ft, xf(cone(0.13, 0.9, 4), [i * 0.36, -0.2, 1.75], [PI * 0.5, 0, 0], [0.5, 1, 1]), 3, 0.5); }
  // 5 · tails: plated rings on every segment, a flame sleeve, a blade at the tip (the two centre tails carry long blades)
  const longT = new Set([3, 5]); B.tails.forEach((Tl, ti) => { const n = Tl.segs.length;
    Tl.segs.forEach((s, i) => { const k = i / (n - 1), r = 0.55 + (0.3 - 0.55) * k, fr = r * (1 + 0.9 * Math.sin(k * PI)); const dly = 0.15 + i * 0.05;
      // a continuous sheath per segment (each slightly flared at its tip end so the plates overlap like scales), seam ring on the lip
      const k2 = Math.min(1, (i + 1) / (n - 1)), r2 = 0.55 + (0.3 - 0.55) * k2, fn = r2 * (1 + 0.9 * Math.sin(k2 * PI));
      put(s, xf(cyl(fr * 0.98, fr * 1.0, 0.5, 12), [0, 0, -0.3], [-PI * 0.5, 0, 0]), 6, dly);
      put(s, xf(cyl(fn * 0.9, fr * 0.98, 1.25, 12), [0, 0, -1.15], [-PI * 0.5, 0, 0]), 6, dly);
      if ((!low || i % 2 === 0) && i % 2 === 1) put(s, xf(cyl(fr * 1.03, fr * 1.03, 0.07, 12), [0, 0, -0.55], [PI * 0.5, 0, 0]), 1, dly + 0.03);
      if (!low) put(s, xf(sph(1, 10, 7), [0, 0, -0.8], [0, 0, 0], [fr * 1.35, fr * 1.35, 1.15]), 2, 0.0);
      if (i === n - 1) { const L = longT.has(ti) ? 6.5 : 2.6, w = longT.has(ti) ? 0.62 : 0.55, rings = [], NN = low ? 6 : 10;
        for (let q = 0; q <= NN; q++) { const t = q / NN, ww = w * (t < 0.15 ? 0.7 + t * 2 : (1 - t) * 1.18 + 0.02), th = 0.12 * (1 - t) + 0.02, z = -1.3 - t * L, y = longT.has(ti) ? t * t * 1.1 : 0;
          rings.push([[0, y + th, z], [ww, y, z], [0, y - th, z], [-ww * 0.25, y, z]]); }
        put(s, loft(rings, true), 3, 0.7); put(s, xf(cyl(0.5, 0.5, 0.18, 8), [0, 0, -1.3], [PI * 0.5, 0, 0], [1.6, 1, 0.6]), 1, 0.68); } }); });
  // under the armor the fox's own tails are replaced by pure chakra tails (the fur would show through the sheaths)
  const hide = []; for (const Tl of B.tails) for (const sg of Tl.segs) for (const o of sg.children) if (o.isMesh || o.isSprite) hide.push(o);
  // the fox's own body darkens to a deep chakra tone inside the armor so the cloak reads as one shape
  const tint = [], dk = new T.Color(spec.core).multiplyScalar(0.35); B.root.traverse(o => { const mm = o.material; if (o.isMesh && mm && mm.emissive && !tint.some(x => x.m === mm)) tint.push({ m: mm, c: mm.color.clone(), e: mm.emissive.clone() }); });
  const meshes = bin.flush(mat, rim, new Set([b, nk, hd]));
  const F = { U, meshes, mat, rim, k: 0, dir: 1, spec,
    setColor(sp) { U.uCore.value.set(sp.core); U.uRim.value.set(sp.rim); },
    update(dt, t) { U.uT.value = t; F.k = Math.max(0, Math.min(1.6, F.k + dt * F.dir * (F.dir > 0 ? 1.15 : 2.0))); U.uK.value = F.k; const hid = F.k > 1.0; if (hid !== F.hid) { F.hid = hid; for (const o of hide) o.visible = !hid; } const tk = Math.min(1, F.k) * 0.6; if (Math.abs(tk - (F.tk ?? -1)) > 0.004) { F.tk = tk; for (const x of tint) { x.m.color.copy(x.c).lerp(dk, tk); x.m.emissive.copy(x.e).lerp(dk, tk); } } },
    dispose() { for (const o of hide) o.visible = true; for (const x of tint) { x.m.color.copy(x.c); x.m.emissive.copy(x.e); } for (const m of meshes) { if (m.parent) m.parent.remove(m); } const seen = new Set(); for (const m of meshes) if (!seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); } mat.dispose(); if (rim) rim.dispose(); } };
  return F;
}

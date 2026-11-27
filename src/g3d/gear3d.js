// v1.120.14 3D GEAR chunk (site/g3d.js, lazy). Trae's own GLB equipment (equipment pack + Shadowguard pack) worn on the procedural rig.
// A small static-GLB reader (POSITION/COLOR_0/indices, node TRS, KHR_mesh_quantization, EXT_meshopt_compression) instead of GLTFLoader:
// these files carry no textures, skins or animations, and GLTFLoader would pull a second copy of three into a lazy chunk.
// Each item is fetched once on first equip and cached as a template; every wearer gets a clone (geometry + materials shared).
import { GEAR3D_ITEMS, GEAR3D_SLOTS } from './items.js';
export { GEAR3D_ITEMS, GEAR3D_SLOTS };
let T, toon, D; const BY = {}; for (const it of GEAR3D_ITEMS) BY[it.id] = it;
export function init(d) {
  T = d.THREE; toon = d.toon; D = d;
  for (const it of GEAR3D_ITEMS) { d.ITEMS[it.id] = it; if (d.SHOP && !d.SHOP.some(e => e.item === it.id)) d.SHOP.push({ item: it.id, qty: 1, price: it.price }); }
}
export const base = () => (D && D.base ? D.base() : 'models/'); // the host's assetBase(): the assets site in production, models/ locally
// ---------- GLB reader ----------
// the meshopt decoder (24 KB, from three/examples/jsm/libs) sits beside the models, so it costs the game site nothing; fetched once, only for compressed files
let mo = null; export const meshopt = () => mo || (mo = import(base() + 'meshopt_decoder.module.js').then(m => m.MeshoptDecoder.ready.then(() => m.MeshoptDecoder)).catch(e => { mo = null; throw e; }));
export function setMeshopt(d) { mo = Promise.resolve(d); } // node tests
const CT = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array, 5122: Int16Array, 5120: Int8Array };
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }; const NRM = { 5121: 255, 5120: 127, 5123: 65535, 5122: 32767 };
export async function parseGlb(buf) {
  const dv = new DataView(buf); let o = 12, j = null, bin = null;
  while (o + 8 <= buf.byteLength) { const len = dv.getUint32(o, true), ty = dv.getUint32(o + 4, true); if (ty === 0x4E4F534A) j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o + 8, len))); else if (ty === 0x004E4942) bin = new Uint8Array(buf, o + 8, len); o += 8 + len; }
  const views = [];
  const view = async (i) => { if (views[i]) return views[i]; const bv = j.bufferViews[i]; const ex = bv.extensions && bv.extensions.EXT_meshopt_compression;
    if (ex) { const MeshoptDecoder = await meshopt(); const src = new Uint8Array(bin.buffer, bin.byteOffset + (ex.byteOffset || 0), ex.byteLength); const out = new Uint8Array(ex.count * ex.byteStride);
      MeshoptDecoder.decodeGltfBuffer(out, ex.count, ex.byteStride, src, ex.mode, ex.filter); return (views[i] = { u8: out, st: ex.byteStride }); }
    return (views[i] = { u8: new Uint8Array(bin.buffer, bin.byteOffset + (bv.byteOffset || 0), bv.byteLength), st: bv.byteStride || 0 }); };
  const acc = async (i, flt) => { const a = j.accessors[i], C = CT[a.componentType], n = NC[a.type], v = await view(a.bufferView), es = C.BYTES_PER_ELEMENT * n, st = v.st || es, b0 = v.u8.byteOffset + (a.byteOffset || 0);
    const raw = new C(a.count * n); for (let k = 0; k < a.count; k++) raw.set(new C(v.u8.buffer.slice(b0 + k * st, b0 + k * st + es)), k * n);
    if (!flt) return raw; const f = new Float32Array(raw.length), q = a.normalized ? NRM[a.componentType] || 1 : 1; for (let k = 0; k < raw.length; k++) f[k] = q > 1 ? Math.max(raw[k] / q, -1) : raw[k]; return { f, n }; };
  const out = []; const M = new T.Matrix4();
  const walk = async (ni, parent) => { const nd = j.nodes[ni]; const m = new T.Matrix4();
    if (nd.matrix) m.fromArray(nd.matrix); else m.compose(new T.Vector3(...(nd.translation || [0, 0, 0])), new T.Quaternion(...(nd.rotation || [0, 0, 0, 1])), new T.Vector3(...(nd.scale || [1, 1, 1])));
    m.premultiply(parent);
    if (nd.mesh != null) for (const pr of j.meshes[nd.mesh].primitives) { if ((pr.mode ?? 4) !== 4) continue;
      const g = new T.BufferGeometry(); const P = await acc(pr.attributes.POSITION, 1); g.setAttribute('position', new T.BufferAttribute(P.f, 3));
      if (pr.attributes.COLOR_0 != null) { const c = await acc(pr.attributes.COLOR_0, 1); const rgb = new Float32Array((c.f.length / c.n) * 3); for (let k = 0, q = 0; k < c.f.length; k += c.n) { rgb[q++] = c.f[k]; rgb[q++] = c.f[k + 1]; rgb[q++] = c.f[k + 2]; } g.setAttribute('color', new T.BufferAttribute(rgb, 3)); }
      if (pr.indices != null) { const ix = await acc(pr.indices); g.setIndex(new T.BufferAttribute(ix instanceof Uint8Array ? new Uint16Array(ix) : ix, 1)); }
      g.applyMatrix4(m); const mt = pr.material != null && j.materials ? j.materials[pr.material] : null; const pb = (mt && mt.pbrMetallicRoughness) || {};
      out.push({ name: nd.name || '', geo: g, col: pb.baseColorFactor || null, metal: pb.metallicFactor ?? 0, vc: !!g.attributes.color }); }
    for (const c of nd.children || []) await walk(c, m); };
  const sc = j.scenes ? j.scenes[j.scene || 0].nodes : j.nodes.map((_, i) => i); for (const ni of sc) await walk(ni, M);
  return out;
}
// ---------- shared materials + tiny geometry merge (no BufferGeometryUtils: it imports three) ----------
const MATS = new Map();
export function matFor(col, metal, vc) { const key = vc ? 'vc' : (col || [0.8, 0.8, 0.8]).map(x => x.toFixed(3)).join(',') + (metal > 0.6 ? 'm' : '');
  let m = MATS.get(key); if (m) return m;
  m = toon(0xffffff, { unique: true, vertexColors: !!vc }); if (!vc) { m.color.setRGB(col[0], col[1], col[2]); if (metal > 0.6) m.emissive.setRGB(col[0] * 0.18, col[1] * 0.18, col[2] * 0.18); } // metal reads a touch brighter on the toon ramp
  m.flatShading = true; m.side = T.DoubleSide; MATS.set(key, m); return m; }
export function merge(geos) { if (geos.length === 1) return geos[0]; let nv = 0, ni = 0; const vc = geos.every(g => g.attributes.color);
  for (const g of geos) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), C = vc ? new Float32Array(nv * 3) : null, I = new Uint32Array(ni); let v = 0, i = 0;
  for (const g of geos) { const p = g.attributes.position; P.set(p.array, v * 3); if (C) C.set(g.attributes.color.array, v * 3);
    if (g.index) for (let k = 0; k < g.index.count; k++) I[i++] = g.index.array[k] + v; else for (let k = 0; k < p.count; k++) I[i++] = k + v; v += p.count; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); if (C) g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(nv < 65536 ? new Uint16Array(I) : I, 1)); return g; }
const loads = new Map();
export function fetchGlb(file) { if (!loads.has(file)) loads.set(file, fetch(base() + file + '.glb').then(r => { if (!r.ok) throw new Error('gear ' + file + ' ' + r.status); return r.arrayBuffer(); }).then(parseGlb).catch(e => { loads.delete(file); throw e; })); return loads.get(file); }
// ---------- fit table: where each piece sits on the rig ----------
// a: rig anchor (torso | head | sh | el | kn | hand | hips); pair: the file holds both sides, split by x and hung one half per side (true mirrored copies);
// c: the pivot in file units (default the bbox centre); p/r/s: offset, rotation (radians, XYZ) and scale in the anchor's space, tuned on the classic male rig
// and stretched per build/style by dims(); small: hidden on Low for far remote players. Head pieces + weapons face -Z in the files, so they get a half turn.
const PI = Math.PI, Y = [0, PI, 0];
// ---------- v1.120.14 polish: built-in geometry (no three primitives here: the host hands over only the core classes) ----------
const prim = (name, tris, col, metal = 0, ear = false) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(tris), 3)); g.computeBoundingBox(); return { name, geo: g, col, metal, vc: false, ear }; };
const ring = (pts, z, s = 1, dy = 0, tz = 0) => pts.map(([x, y]) => [x * s, y * s + dy, z + (y < 0 ? tz : 0)]); // a flat outline at depth z (tz tilts its lower half)
function loft(out, a, b) { const n = a.length, tri = (p, q, r) => out.push(...p, ...q, ...r), cen = (r) => r.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(a[i], a[j], b[j]); tri(a[i], b[j], b[i]); } const ca = cen(a), cb = cen(b); for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(ca, a[j], a[i]); tri(cb, b[i], b[j]); } return out; }
const sx = (pts, s) => pts.map(([x, y]) => [x * s, y]);
// Ember Fox Mask, in head space (+Z is the face): a face plate, a tapered muzzle with a dark nose, slanted gold eyes, crimson markings, two ears
// (hidden under hats), and a strap round the back of the head with a knot + two tails, so it reads from the side and from behind too.
function foxMask(rig) { const O = [], R = [], D = [], G = [], E = [], I = [], B = [];
  const face = [[-0.27, 0.25], [0.27, 0.25], [0.29, 0.07], [0.21, -0.06], [0.09, -0.13], [-0.09, -0.13], [-0.21, -0.06], [-0.29, 0.07]];
  loft(O, ring(face, 0.25), ring(face, 0.318, 0.97, 0.004));
  const sn = [[-0.11, 0.07], [0.11, 0.07], [0.13, -0.02], [0.06, -0.11], [-0.06, -0.11], [-0.13, -0.02]];
  loft(O, ring(sn, 0.31), ring(sn, 0.43, 0.36, -0.03));
  loft(D, ring([[-0.03, 0.01], [0.03, 0.01], [0.025, -0.02], [-0.025, -0.02]], 0.425, 1, -0.03), ring([[-0.03, 0.01], [0.03, 0.01], [0.025, -0.02], [-0.025, -0.02]], 0.445, 0.7, -0.033));
  loft(R, ring([[-0.045, -0.06], [0.045, -0.06], [0.0, -0.115]], 0.322), ring([[-0.045, -0.06], [0.045, -0.06], [0.0, -0.115]], 0.345, 0.8, -0.012)); // chin flame
  for (const s of [-1, 1]) { const ey = sx([[0.035, 0.065], [0.155, 0.13], [0.15, 0.06], [0.08, 0.045]], s); loft(G, ring(ey, 0.317), ring(ey, 0.326));
    const pu = sx([[0.085, 0.058], [0.112, 0.1], [0.118, 0.066]], s); loft(D, ring(pu, 0.326), ring(pu, 0.331));
    for (const [y0, w] of [[0.02, 0.1], [-0.02, 0.08]]) { const mk = sx([[0.17, y0], [0.17 + w, y0 + 0.035], [0.17 + w, y0 + 0.012]], s); loft(R, ring(mk, 0.315), ring(mk, 0.323)); } // whisker marks
    const bw = sx([[0.05, 0.165], [0.16, 0.215], [0.13, 0.16]], s); loft(R, ring(bw, 0.317), ring(bw, 0.325));
    const bx = s * 0.175, base = [[bx - 0.085, 0.215, 0.31], [bx + 0.085, 0.215, 0.31], [bx + 0.085, 0.215, 0.18], [bx - 0.085, 0.215, 0.18]], tip = [s * 0.225, 0.5, 0.255];
    loft(E, base, base.map(() => tip));
    const ia = [[bx - 0.05, 0.245, 0.311], [bx + 0.05, 0.245, 0.311], [s * 0.218, 0.44, 0.276]]; loft(I, ia, ia.map(([x, y, z]) => [x, y, z + 0.006])); }
  const C = rig === 'b' ? [[0.285, 0.25], [0.3, 0.05], [0.29, -0.27], [0.2, -0.338], [0, -0.348], [-0.2, -0.338], [-0.29, -0.27], [-0.3, 0.05], [-0.285, 0.25]]
    : [[0.275, 0.245], ...[60, 90, 120, 150, 180, 210, 240, 270, 300].map(a => [Math.sin(a * PI / 180) * 0.295, Math.cos(a * PI / 180) * 0.295 - 0.012]), [-0.275, 0.245]];
  const y0 = 0.075, y1 = 0.15; for (let i = 0; i + 1 < C.length; i++) { const [ax, az] = C[i], [bx, bz] = C[i + 1]; B.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az); }
  const zb = Math.min(...C.map(p => p[1])) - 0.012, kn = [[-0.045, 0.07], [0.045, 0.07], [0.05, 0.155], [-0.05, 0.155]]; loft(O, ring(kn, zb + 0.01), ring(kn, zb - 0.035, 0.85, 0.017));
  for (const s of [-1, 1]) { const a = [s * 0.012, 0.09, zb - 0.02], b = [s * 0.07, -0.09, zb - 0.06], w = 0.022; O.push(a[0] - w, a[1], a[2], a[0] + w, a[1], a[2], b[0] + w, b[1], b[2], a[0] - w, a[1], a[2], b[0] + w, b[1], b[2], b[0] - w, b[1], b[2]); }
  return [prim('fox_face', O, [0.93, 0.42, 0.1]), prim('fox_mark', R, [0.68, 0.1, 0.07]), prim('fox_dark', D, [0.1, 0.07, 0.07]), prim('fox_eye', G, [1.0, 0.8, 0.28], 0.8),
    prim('fox_ear', E, [0.93, 0.42, 0.1], 0, true), prim('fox_ear_in', I, [0.42, 0.06, 0.05], 0, true), prim('fox_strap', B, [0.3, 0.07, 0.06])]; }
// Crimson Scale Cuirass: the file's core box was navy with crimson only as a back stripe, so the parts are re-tinted (crimson body + side plates, deep-crimson
// chest band, dark steel collar, gold belt kept) and rows of bright crimson scales are added front and back. File space: +Z is the front.
const SCALE_TINT = { '01': { c: [0.5, 0.06, 0.09] }, '02': { c: [0.3, 0.035, 0.06], z: 1.07 }, '03': { c: [0.15, 0.13, 0.15], m: 0.7 }, '04': { c: [0.62, 0.08, 0.11] }, '05': { c: [0.62, 0.08, 0.11] } };
function scaleRows() { const S = [], sh = [[-0.042, 0.032], [0.042, 0.032], [0.042, -0.006], [0, -0.034], [-0.042, -0.006]];
  for (const f of [1, -1]) for (let r = 0; r < 6; r++) { const y = 0.068 - r * 0.054, n = f > 0 ? 3 : 5, x0 = -(n - 1) * 0.04 + (r % 2 ? 0.04 : 0);
    for (let c = 0; c < n - (r % 2 ? 1 : 0); c++) { const x = x0 + c * 0.08, p = sh.map(([a, b]) => [a + x, b]); loft(S, ring(p, f * 0.1, 1, y), ring(p, f * 0.113, 1, y, f * 0.008)); } }
  return [prim('scales', S, [0.82, 0.14, 0.17])]; }
// ---------- v1.120.14 polish: hats + hoods tuck the hair (and a bandana) inside them ----------
// character.js bakes the band (tg 1) and the hair (tg 2) as known vertex ranges of the head's merged meshes. A worn cover squashes those vertices into its
// own volume, per wearer (cyl: under the brim's top, within its radius; ball: inside the hood), and the original geometry comes back when it is taken off.
const TUCK = { g3_sovhat: { y0: 0.225, top: 0.33, r: 0.36 }, g3_brim: { y0: 0.262, top: 0.322, r: 0.44 }, g3_cowl: { y0: 0.1, c: [0, 0.115, -0.03], r: 0.272 }, g3_sghood: { y0: 0.1, c: [0, 0.126, -0.043], r: 0.255 } }; // hoods: only what pokes past the hood's shell is pulled back to it
export const TUCK_TABLE = TUCK;
function squash(v, S) { if (v.y <= S.y0) return 0; if (S.c) { const dx = v.x - S.c[0], dy = v.y - S.c[1], dz = v.z - S.c[2], l = Math.hypot(dx, dy, dz); if (l <= S.r) return 0; const k = S.r / l; v.set(S.c[0] + dx * k, S.c[1] + dy * k, S.c[2] + dz * k); return 1; }
  let ch = 0; if (v.y > S.top) { v.y = S.top; ch = 1; } const l = Math.hypot(v.x, v.z); if (l > S.r) { v.x *= S.r / l; v.z *= S.r / l; ch = 1; } return ch; }
export function tuck(model, k) { const head = model.parts.head, u = model.root.userData; if (!head || (u.g3tuck || '') === (k || '')) return; u.g3tuck = k || ''; const S = k && TUCK[k];
  head.traverse(o => { const rg = o.isMesh && o.userData.tg; if (!rg || typeof rg !== 'object' || !(rg[1] || rg[2])) return;
    const src = o.userData.g3src || o.geometry; if (o.geometry !== src) o.geometry.dispose(); o.geometry = src; delete o.userData.g3src; if (!S) return;
    const M = new T.Matrix4(); for (let p = o; p && p !== head; p = p.parent) { p.updateMatrix(); M.premultiply(p.matrix); } const MI = M.clone().invert();
    const g2 = src.clone(), P = g2.attributes.position, v = new T.Vector3(); let n = 0;
    for (const t of [1, 2]) { const r = rg[t]; if (r) for (let i = r[0]; i < r[1]; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); if (squash(v, S)) { v.applyMatrix4(MI); P.setXYZ(i, v.x, v.y, v.z); n++; } } }
    if (n) { P.needsUpdate = true; g2.computeBoundingSphere(); o.geometry = g2; o.userData.g3src = src; } else g2.dispose(); }); }
function ears(model) { const st = model.root.userData.g3; if (!st) return; const cv = st.want.some(id => TUCK[id]); for (const objs of st.on.values()) for (const o of objs) o.traverse(m => { if (m.userData.g3ear) m.visible = !cv; }); } // fox ears never poke through a hat

const FIT = {
  armor_crimson_scale_chest: { a: 'torso', p: [0, 0.29, 0.01], s: [1.06, 0.86, 1.45], tint: SCALE_TINT, add: () => scaleRows(), m: { p: [0, 0.09, 0.0], s: [1.15, 0.8, 1.45] } },
  armor_shoulder_guard_pair: { a: 'sh', pair: 1, p: [0.025, 0.03, 0], s: [0.78, 0.8, 0.9], m: { p: [0, 0.03, 0], s: [0.8, 0.85, 0.85] } },
  armor_forearm_guard_pair: { a: 'el', pair: 1, p: [0, -0.15, 0], s: [0.95, 0.85, 0.85], small: 1, m: { p: [0, -0.12, 0], s: [1.15, 0.6, 0.95] } },
  armor_shin_guard_pair: { a: 'kn', pair: 1, p: [0, -0.15, 0.0], s: [1.0, 0.8, 1.0], small: 1, m: { p: [0, -0.3, 0], s: [1.1, 1.1, 0.95] } },
  hat_village_sovereign: { a: 'head', p: [0, 0.5, -0.01], r: Y, s: 1.75, m: { p: [0, 0.37, 0], s: 0.85 } },
  hat_rogue_widebrim: { a: 'head', p: [0, 0.43, -0.01], r: Y, s: 1.55, m: { p: [0, 0.42, 0], s: 0.72 } },
  hood_shadow_cowl: { a: 'head', p: [0, 0.07, -0.03], r: Y, s: 1.5, m: { p: [0, 0.2, -0.01], s: 0.72 } },
  headband_jade_knot: { a: 'head', p: [0, 0.17, 0.262], r: Y, s: [1.5, 1, 1], small: 1, m: { p: [0, 0.3, 0.125], s: [0.75, 0.8, 0.8] } },
  mask_ember_fox: { a: 'head', gen: (rig) => foxMask(rig), c: [0, 0, 0], small: 1 }, // polish: built here (snout, ears, strap + knot), the GLB was a flat block
  mask_sentinel_half: { a: 'head', p: [0, 0.047, 0.215], r: Y, s: [1.5, 1.2, 1.3], small: 1, m: { p: [0, 0.21, 0.1], s: [0.75, 0.8, 0.8] } },
  mask_dune_wrap: { a: 'head', p: [0, 0.0, 0.17], r: Y, s: [1.6, 1.2, 1.45], small: 1, m: { p: [0, 0.2, 0.095], s: [0.8, 0.75, 0.8] } },
  weapon_dusk_katana: { a: 'hand', c: [0, 0, 0.56], p: [0, 0, 0.02], r: [0.55, PI, 0], s: 0.78 },
  weapon_crimson_short_sword: { a: 'hand', c: [0, 0, 0.47], p: [0, 0, 0.02], r: [0.5, PI, 0], s: 0.85 },
  weapon_field_kunai: { a: 'hand', c: [0, 0, 0.22], p: [0, -0.01, 0.02], r: [0.45, PI, 0], s: 0.85, small: 1 },
  weapon_dual_edge_kunai: { a: 'hand', c: [0, 0, 0.2], p: [0, -0.01, 0.02], r: [0.45, PI, 0], s: 0.9, small: 1 },
  weapon_wayfarer_staff: { a: 'hand', c: [0, 0, 0.12], p: [0, 0, 0.03], r: [-PI / 2, 0, 0], s: 1.05 },
  crimson_travel_cloak: { a: 'torso', cloak: 1, drop: /^Front cloak panel/, c: [0, 1.48, 0.02], p: [0, 0.57, -0.02], r: Y, s: [0.95, 1.0, 1.4], m: { p: [0, 0.586, -0.12], s: [0.66, 1.22, 0.75] } },
  shadowguard_long_cloak: { a: 'torso', cloak: 1, drop: /^Front cloak panel/, c: [0, 1.48, 0.02], p: [0, 0.57, -0.02], r: Y, s: [0.92, 1.0, 1.4], m: { p: [0, 0.586, -0.12], s: [0.66, 1.22, 0.75] } },
  shadowguard_short_cloak: { a: 'torso', cloak: 1, drop: /^Front cloak panel/, c: [0, 1.48, 0.02], p: [0, 0.57, -0.02], r: Y, s: [1.0, 1.0, 1.4], m: { p: [0, 0.586, -0.12], s: [0.66, 1.22, 0.75] } },
  shadowguard_hooded_cloak: { a: 'torso', cloak: 1, drop: /^Front cloak panel/, c: [0, 1.48, 0.02], p: [0, 0.57, -0.02], r: Y, s: [0.95, 1.0, 1.4], split: { re: /^Hood/, a: 'head', c: [0, 1.62, 0.03], p: [0, 0.1, -0.03], r: Y, s: 1.32, m: { p: [0, 0.22, 0.0], s: 0.76 } }, m: { p: [0, 0.586, -0.12], s: [0.66, 1.22, 0.75] } },
  shadowguard_shoulder_mantle: { a: 'sh', side: -1, c: [0.23, 1.39, 0], p: [0.0, 0.03, 0], r: Y, s: [0.8, 0.9, 0.95], m: { p: [-0.018, 0.122, 0], s: 1.22 } },
  shadowguard_chestplate: { a: 'torso', c: [0, 1.18, -0.015], p: [0, 0.3, 0.0], r: Y, s: [1.05, 0.9, 1.35], m: { p: [0, 0.22, 0.018], s: 1.22 } },
  shadowguard_reinforced_chestplate: { a: 'torso', c: [0, 1.18, -0.015], p: [0, 0.3, 0.0], r: Y, s: [1.05, 0.9, 1.35], m: { p: [0, 0.22, 0.018], s: 1.22 } },
  shadowguard_fox_mask: { a: 'head', mirror: 1, c: [0, 1.625, 0], p: [0, 0.07, 0.13], r: Y, s: 1.7, small: 1, m: { p: [0, 0.255, 0.0], s: 0.85 } },
  shadowguard_raven_mask: { a: 'head', mirror: 1, c: [0, 1.625, 0], p: [0, 0.07, 0.13], r: Y, s: 1.7, small: 1, m: { p: [0, 0.255, 0.0], s: 0.85 } },
  shadowguard_wolf_mask: { a: 'head', mirror: 1, c: [0, 1.625, 0], p: [0, 0.07, 0.13], r: Y, s: 1.7, small: 1, m: { p: [0, 0.255, 0.0], s: 0.85 } },
};
export const FIT_TABLE = FIT;
// rig measurements per style/build (classic: character.js, blocky: blocky.js)
export function dims(ap) { ap = ap || {}; const blk = ap.style === 'blocky', fem = ap.body === 'female';
  if (ap.style === 'mesh') return { mesh: 1, kx: 0.98, kz: 1.15, arm: 0.85, armX: 0.8, fore: 1.0, shin: 0.85, handY: -0.27, hand: 1, hs: 0.6, hy: 0.2, ey: 0.8, ky: 1.6 };
  const B = ({ slim: [0.86, 0.9, 0.86], broad: [1.14, 1.08, 1.12], heavy: [1.22, 1.3, 1.2] })[ap.build] || [1, 1, 1], L = B[2];
  const cw = (blk ? (fem ? 0.52 : 0.56) : (fem ? 0.4 : 0.48)) * B[0], cd = (blk ? 0.3 : 0.27) * B[1];
  return { blk, kx: cw / 0.48, kz: cd / 0.27, arm: (blk ? 1.3 : 1) * L, armX: blk ? 1.15 : 1, fore: (blk ? 1.75 : 1) * L, shin: (blk ? 1.55 : 1.1) * L, handY: blk ? -0.31 : -0.32, hand: blk ? 1.35 : 1 }; }
const anchorOf = (parts, a, side) => a === 'torso' ? parts.torso : a === 'head' ? parts.head : a === 'hips' ? parts.hips : a === 'kn' ? (side < 0 ? parts.legL : parts.legR).kn
  : a === 'sh' ? (side < 0 ? parts.armL : parts.armR).sh : (side < 0 ? parts.armL : parts.armR).el;
const TPL = new Map(); // file -> [{ side, geo(centred), mat }]
const mirrorGeo = (g0) => { const g = g0.clone(); g.scale(-1, 1, 1); if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k += 3) { const t = a[k + 1]; a[k + 1] = a[k + 2]; a[k + 2] = t; } } return g; };
async function template(file, rig) { const F = FIT[file] || {}; const tk = F.gen ? file + '|' + rig : file; if (TPL.has(tk)) return TPL.get(tk); const prims0 = F.gen ? F.gen(rig) : (await fetchGlb(file)).map(p => F.tint || F.add ? { ...p, geo: p.geo.clone() } : p); const v = new T.Vector3(); // tinted copies: the parsed file stays as fetched
  if (F.tint) for (const pr of prims0) { const t = F.tint[pr.name.replace(/^.*_part_/, '')]; if (t) { pr.col = t.c; pr.metal = t.m || 0; if (t.z) pr.geo.scale(1, 1, t.z); } } if (F.add) prims0.push(...F.add());
  const prims = []; for (const pr of prims0) { pr.geo.computeBoundingBox(); prims.push(pr); const cx = pr.geo.boundingBox.getCenter(v).x;
    if (F.mirror && Math.abs(cx) > 0.02) { const m = mirrorGeo(pr.geo); m.computeBoundingBox(); prims.push({ ...pr, geo: m }); } } // the files model one ear/eye; the other side is its mirror
  const out = []; const sub = F.split; const keyOf = (pr) => (sub && sub.re.test(pr.name) ? 'S' : '') + (pr.ear ? 'E' : '') + (F.pair ? (pr.geo.boundingBox.getCenter(v).x < 0 ? -1 : 1) : 0);
  const groups = new Map(), boxes = {};
  for (const pr of prims) { const k = keyOf(pr), mat = matFor(pr.col || [0.8, 0.8, 0.8], pr.metal, pr.vc); (boxes[k] = boxes[k] || new T.Box3()).union(pr.geo.boundingBox);
    const gk = k + '|' + mat.uuid; if (!groups.has(gk)) groups.set(gk, { k, mat, geos: [] }); groups.get(gk).geos.push(pr.geo); }
  for (const g of groups.values()) { const geo = merge(g.geos); const sp = g.k[0] === 'S'; const cc = sp ? sub.c : F.c; const c = cc ? new T.Vector3(...cc) : boxes[g.k].getCenter(new T.Vector3());
    geo.translate(-c.x, -c.y, -c.z); geo.computeVertexNormals(); geo.computeBoundingSphere(); out.push({ side: +g.k.replace(/[SE]/g, ''), split: sp, ear: g.k.includes('E'), geo, mat: g.mat }); }
  TPL.set(tk, out); return out; }
// build one wearer's copy of an item: returns the objects added (for removal)
function place(model, it, tpl) { const F0 = FIT[it.g3] || {}; const d = dims(model.root.userData.g3ap); const parts = model.parts; const objs = [];
  const specs = [[F0, false]]; if (F0.split) specs.push([{ small: F0.small, ...F0.split }, true]);
  for (const [F, sp] of specs) { const sides = F.pair ? [-1, 1] : [F.a === 'hand' ? 1 : F.side || 0];
  for (const side of sides) { const anchor = F.a === 'hand' ? parts.armR.el : anchorOf(parts, F.a, side); if (!anchor) continue;
    const grp = new T.Group(); grp.name = 'g3:' + it.id; grp.userData.g3small = !!F.small;
    for (const t of tpl) if (t.split === sp && (!F.pair || t.side === side)) { const m = new T.Mesh(t.geo, t.mat); m.castShadow = true; m.userData.bake = false; m.userData.g3ear = t.ear; grp.add(m); }
    const MM = d.mesh && F.m; const s0 = MM ? F.m.s : F.s; const s = Array.isArray(s0) ? s0 : [s0 || 1, s0 || 1, s0 || 1], p = (MM ? F.m.p : F.p) || [0, 0, 0]; const S = [s[0], s[1], s[2]], P = [p[0], p[1], p[2]];
    if (MM) { if (F.pair) P[0] *= side; if (F.a === 'hand') P[1] += d.handY; if (F.a === 'head') { P[0] *= BHX; P[1] *= BHS; P[2] *= BHX; S[0] *= BHX; S[1] *= BHS; S[2] *= BHX; } }
    else if (F.a === 'torso') { S[0] *= d.kx; S[2] *= d.kz; P[0] *= d.kx; P[2] *= d.kz; }
    else if (F.a === 'sh') { S[0] *= d.arm; S[1] *= d.arm > 1 ? 1.1 : 1; S[2] *= d.arm; P[0] *= (F.pair ? side : 1) * d.armX; }
    else if (F.a === 'el') { S[0] *= d.fore; S[2] *= d.fore; if (d.ey) P[1] *= d.ey; }
    else if (F.a === 'kn') { S[0] *= d.shin; S[2] *= d.shin; if (d.ky) { P[1] *= d.ky; S[1] *= 1.3; } }
    else if (F.a === 'head' && d.hs) { P[0] *= d.hs; P[1] = (P[1] - 0.08) * d.hs + d.hy; P[2] *= d.hs; for (let k = 0; k < 3; k++) S[k] *= d.hs; }
    else if (F.a === 'hand') { P[1] += d.handY; for (let k = 0; k < 3; k++) S[k] *= d.hand > 1 ? 1.1 : 1; }
    grp.position.set(P[0], P[1], P[2]); if (F.r) grp.rotation.set(F.r[0], F.r[1], F.r[2]); grp.scale.set(S[0], S[1], S[2]);
    if (F.cloak && !sp) { const piv = new T.Group(); piv.position.copy(grp.position); grp.position.set(0, 0, 0); piv.add(grp); piv.userData.g3cloak = 1; piv.name = grp.name; anchor.add(piv); objs.push(piv); } // sways from the collar
    else { anchor.add(grp); objs.push(grp); } } }
  return objs; }
// ---------- per-wearer sync ----------
const LIVE = new Set();
export function clean(ids) { return Array.isArray(ids) ? [...new Set(ids.filter(id => typeof id === 'string' && BY[id]))].slice(0, 12) : []; }
export function sync(model, ids) { if (!model || !model.root || !model.parts) return; ids = clean(ids); const u = model.root.userData; const st = u.g3 || (u.g3 = { on: new Map(), want: [] });
  st.want = ids; LIVE.add(model);
  for (const [id, objs] of st.on) if (!ids.includes(id)) { for (const o of objs) if (o.parent) o.parent.remove(o); st.on.delete(id); }
  for (const id of ids) if (!st.on.has(id)) { st.on.set(id, []); const it = BY[id];
    template(it.g3, dims(model.root.userData.g3ap).blk ? 'b' : 'c').then(tpl => { if (!st.want.includes(id) || !st.on.has(id) || st.on.get(id).length) return; st.on.set(id, place(model, it, tpl)); ears(model); }).catch(e => { st.on.delete(id); console.warn('gear', id, e && e.message); }); }
  const cv = ids.find(id => TUCK[id]); model.parts.head.traverse(o => { if (o.userData.g3body && HAIR.test(o.userData.g3body)) o.visible = !cv; }); // hats and hoods hide the 3D body's hair
  if (!u.g3mesh) tuck(model, cv); ears(model); // ...and tuck the procedural hair + band inside them (polish)
  const wep = ids.some(id => BY[id].slot === 'weapon'); const k = model.parts.kunai; if (k) for (const c of k.children) c.visible = !wep; // the gear weapon replaces the procedural kunai
}
export function idsOf(p) { const eq = (p && p.equipment) || {}; return Object.values(eq).filter(id => id && BY[id]); }
let tk = 0, statsDone = false; const cp = { x: 0, y: 0, z: 0 };
export function tick(g, dt) { const pl = g.player, p = g.profile;
  if (pl && p) { const ids = idsOf(p); const a = p.appearance || (p.appearance = {}); const cur = (a.g3 || []).join(','); if (ids.join(',') !== cur) { if (ids.length) a.g3 = ids; else delete a.g3; }
    const st = pl.model.root.userData.g3; if (!st || st.want.join(',') !== ids.join(',')) sync(pl.model, ids);
    if (!statsDone) { statsDone = true; try { pl.refreshStats(false); } catch (e) {} }
    if (dt > 0) { const q = pl.pos, l = cp.l || (cp.l = { x: q.x, z: q.z }); const sp = Math.hypot(q.x - l.x, q.z - l.z) / dt; l.x = q.x; l.z = q.z; sway(pl.model, Math.min(sp, 12), dt); } }
  if ((tk -= dt) > 0) return; tk = 0.5;
  const low = ((window.SL && window.SL.perfLevel) || 'high') === 'low'; const cam = g.camera && g.camera.position;
  for (const m of LIVE) { const r = m.root; if (!r.parent) { if ((r.userData.g3gone = (r.userData.g3gone || 0) + 1) > 6) LIVE.delete(m); continue; } r.userData.g3gone = 0;
    let far = false; if (low && cam && (!pl || m !== pl.model)) { r.getWorldPosition(cp.v || (cp.v = new T.Vector3())); far = cp.v.distanceToSquared(cam) > 1600; }
    if (r.userData.g3far === far) continue; r.userData.g3far = far; const st = r.userData.g3; if (st) for (const objs of st.on.values()) for (const o of objs) if (o.userData.g3small) o.visible = !far; }
}
export function sway(model, speed, dt) { const st = model.root.userData.g3; if (!st) return; for (const objs of st.on.values()) for (const o of objs) if (o.userData.g3cloak) { const tg = 0.06 + Math.min(1, speed / 8) * 0.32; o.rotation.x += (tg - o.rotation.x) * Math.min(1, dt * 6); } }

// ---------- v1.120.14 NEW 3D BODY (Trae's segmented boy/girl body GLBs) on the procedural rig ----------
// ap.style 'mesh' builds the classic rig (same pivots, same animations); this swaps its meshes for the body parts. Each named part is re-parented
// to its limb pivot: moved into the pivot's space (the file faces -Z, so it gets a half turn), the A-pose arms are straightened about the shoulder and
// elbow so the rig's rest pose (arms straight down) matches, and the pivots are moved to the body's own joints so limbs meet where the model has them.
const BK = 1.22; // file height 1.71 m -> about the rig's height
export const BHS = 1.3, BHX = 1.42; // y / x+z: a rounder, slightly bigger head (the file's is egg-shaped and small next to the gear) // the head + hair a little bigger, closer to the game's own head size (the file's head is realistic-small next to the gear)
const PART = { pelvis: 'hips', waist_sash: 'hips', torso: 'torso', collar: 'torso', front_tunic_panel: 'torso', neck: 'torso', head: 'head', hair_cap: 'head', side_hair_L: 'head', side_hair_R: 'head', back_hair: 'head', hair_tie: 'head',
  shoulder: 'sh', upper_arm: 'sh', elbow: 'el', forearm: 'el', glove: 'el', hip: 'hp', upper_leg: 'hp', knee: 'kn', lower_leg: 'kn', boot: 'kn' };
const HAIR = /^(hair_cap|side_hair|back_hair)/, SKIN = /^(head|neck)$/, CLOTH = /^(pelvis|torso|shoulder|upper_arm|forearm|front_tunic_panel)$/;
const BODY = new Map();
function joints(prims) { const bb = {}; for (const p of prims) { p.geo.computeBoundingBox(); bb[p.name] = p.geo.boundingBox; } const c = (n) => bb[n].getCenter(new T.Vector3());
  const J = { hips: c('pelvis').y, torso: (bb.torso.min.y + bb.torso.max.y) / 2 - 0.06, head: bb.neck.min.y + 0.02 };
  for (const s of ['L', 'R']) { J[s] = { S: c(s + '_shoulder'), E: c(s + '_elbow'), W: c(s + '_glove'), H: c(s + '_hip'), K: c(s + '_knee') }; J[s].S.y = bb[s + '_upper_arm'].max.y - 0.03; J[s].H.y = bb[s + '_upper_leg'].max.y; }
  return J; }
export function applyBody(model, ap) { const file = ap.body === 'female' ? 'shinobi_girl_body' : 'shinobi_boy_body'; const st = model.root.userData; st.g3body = file;
  if (model.body) model.body.visible = false;
  fetchGlb(file).then(prims => { if (st.g3body !== file) return; buildBody(model, ap, prims); if (model.body) model.body.visible = true; const g = st.g3; if (g) { const w = g.want; g.on.forEach(o => o.forEach(x => x.parent && x.parent.remove(x))); g.on.clear(); sync(model, w); } })
    .catch(e => { if (model.body) model.body.visible = true; console.warn('body', e && e.message); }); }
const col = (hex) => { const c = new T.Color(); try { c.set(hex || '#888888'); } catch (e) { c.set('#888888'); } return c; };
function tint(geo, name, ap) { const C = geo.attributes.color; if (!C) return geo; const a = C.array; const t = HAIR.test(name) ? col(ap.hair || '#1c1c24') : SKIN.test(name) ? col(ap.skin || '#e8c3a0') : CLOTH.test(name) ? col(ap.outfit || '#2b2b33') : null; if (!t) return geo;
  let m = 0; for (let k = 0; k < a.length; k += 3) m += a[k] + a[k + 1] + a[k + 2]; m /= a.length; const ref = SKIN.test(name) ? [0.75, 0.57, 0.45] : null; const g = geo.clone(); const b = g.attributes.color.array;
  for (let k = 0; k < b.length; k += 3) { if (ref && Math.abs(b[k] - ref[0]) + Math.abs(b[k + 1] - ref[1]) + Math.abs(b[k + 2] - ref[2]) > 0.25) continue; // face details stay
    const l = (b[k] + b[k + 1] + b[k + 2]) / 3 / (m || 1); b[k] = t.r * l; b[k + 1] = t.g * l; b[k + 2] = t.b * l; } return g; }
function buildBody(model, ap, prims) { const P = model.parts, J = joints(prims), k = BK;
  // drop the classic meshes (baked per pivot); keep the kunai, the blob shadow and any gear
  const keep = new Set([P.kunai, P.blob]); const drop = [];
  model.root.traverse(o => { if (o.isMesh && !keep.has(o) && ![...keep].some(x => x && x !== o && isUnder(o, x)) && !isGear(o)) drop.push(o); }); for (const o of drop) o.parent && o.parent.remove(o); P.cloak = null;
  // pivots onto the body's joints (in rig units; game +X is the file's -X after the half turn, so the file's L_ side is the game's armR/legR)
  P.hips.position.set(0, J.hips * k, 0); P.torso.position.set(0, (J.torso - J.hips) * k, 0); P.head.position.set(0, (J.head - J.torso) * k, 0);
  const segs = {};
  for (const [gs, fs] of [[1, 'L'], [-1, 'R']]) { const j = J[fs], arm = gs > 0 ? P.armR : P.armL, leg = gs > 0 ? P.legR : P.legL;
    const lu = j.E.distanceTo(j.S), lf = j.W.distanceTo(j.E);
    arm.sh.position.set(-j.S.x * k, (j.S.y - J.torso) * k, -j.S.z * k); arm.el.position.set(0, -lu * k, 0);
    leg.hp.position.set(-j.H.x * k, (j.H.y - J.hips) * k, 0); leg.kn.position.set(0, -(j.H.y - j.K.y) * k, 0);
    if (gs > 0) P.kunai.position.set(0, -(lf + 0.05) * k, 0.05);
    segs[fs] = { S: j.S, E: j.E, W: j.W, H: j.H, K: j.K, aU: Math.atan((j.E.x - j.S.x) / (j.E.y - j.S.y)), aF: Math.atan((j.W.x - j.E.x) / (j.W.y - j.E.y)), arm, leg }; }
  const key = ap.hair + ap.skin + ap.outfit; const M = new T.Matrix4(), R = new T.Matrix4(), Tm = new T.Matrix4(), Yk = new T.Matrix4().makeRotationY(Math.PI).premultiply(new T.Matrix4().makeScale(k, k, k));
  for (const pr of prims) { const m = /^(L|R)_(.+)$/.exec(pr.name); const fs = m && m[1], base = m ? m[2] : pr.name; const role = PART[base]; if (!role) continue;
    let parent, J0, rot = 0; const sg = fs && segs[fs];
    if (role === 'hips') { parent = P.hips; J0 = new T.Vector3(0, J.hips, 0); } else if (role === 'torso') { parent = P.torso; J0 = new T.Vector3(0, J.torso, 0); } else if (role === 'head') { parent = P.head; J0 = new T.Vector3(0, J.head, 0); }
    else if (role === 'sh') { parent = sg.arm.sh; J0 = sg.S; rot = base === 'upper_arm' ? sg.aU : 0; } else if (role === 'el') { parent = sg.arm.el; J0 = sg.E; rot = sg.aF; } else if (role === 'hp') { parent = sg.leg.hp; J0 = sg.H; } else { parent = sg.leg.kn; J0 = sg.K; }
    const ck = file0(prims) + pr.name + key; let geo = BODY.get(ck);
    if (!geo) { geo = tint(pr.geo, base, ap).clone(); Tm.makeTranslation(-J0.x, -J0.y, -J0.z); R.makeRotationZ(rot); M.copy(Yk).multiply(R).multiply(Tm); geo.applyMatrix4(M); if (role === 'head') geo.scale(BHX, BHS, BHX); geo.computeVertexNormals(); geo.computeBoundingSphere(); BODY.set(ck, geo); }
    const mesh = new T.Mesh(geo, matFor(null, 0, true)); mesh.castShadow = true; mesh.userData.bake = false; mesh.userData.g3body = base; parent.add(mesh); }
  model.root.userData.g3bodyOn = true; }
const file0 = (prims) => prims.length + ':';
const isUnder = (o, a) => { for (let p = o.parent; p; p = p.parent) if (p === a) return true; return false; };
const isGear = (o) => { for (let p = o.parent; p; p = p.parent) if (p.name && p.name.startsWith('g3:')) return true; return false; };

// 1.2 OPEN WORLD (lazy chunk site/ow.js): builds the 4.8 km world around the classic Leaf hub: terrain chunks, water, the great
// forest + biome vegetation, roads, bridges, the five villages (site/ow_<village>.js), world map + minimap, region banners.
// DEVICE SPLIT (Trae, Nov 10 9:56 PM): phones/touch stream chunks near the player with LOD + aggressive culling; PC builds the whole
// world up front at full detail with a long view distance (no streaming, no pop-in).
import { GB, kitInit, treeModels, lin, shade, mix } from './kit.js';
import * as A from './arch.js';
import { groundInit, applyGroundDetail, worldUV } from './groundMat.js'; import { Grass, grassInit } from './grass.js'; import { roadsInit, roadMat, ribbonGeo, discGeo } from './roads.js'; // v1.121 MAP FIX (rg) HOOK
let T, D; // THREE + deps from the host
// 1.2 stage 2a: the ground colour under each spot's scenery ([colour A, colour B, strength])
const TINT = { ash: [0x2e2628, 0x3e3234, 0.92], grotto: [0x4f7a4a, 0x5f8a62, 0.6], hollow: [0x5a5660, 0x6a6470, 0.55], heaven: [0xe2dccc, 0xd0c8b4, 0.85], crater: [0x6a5a48, 0x584a3c, 0.8], ruins: [0x8a8676, 0x7a7668, 0.5], camp: [0x8a6a48, 0x7a5c3e, 0.6], quarry: [0x9a948a, 0x8a847a, 0.75], glade: [0x7aa85a, 0x6a9a4e, 0.4], ford: [0x8a8a62, 0x7a7a58, 0.4] };
export function init(deps) { D = deps; T = deps.THREE; kitInit(T); roadsInit(T); grassInit(T, deps); }
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export class World {
  constructor(game, mobile) {
    const R = D.REG; this.g = game; this.mobile = mobile; groundInit(T, game.renderer); this.stoneStreets = { ribbonGeo, discGeo, mat: roadMat(D.toon, 'stone'), plain: roadMat(D.toon, 'plain') }; /* v1.121 MAP FIX (rg) HOOK */ this.CH = R.OW_CHUNK; this.H = R.OW_HALF; this.NC = Math.round(2 * this.H / this.CH);
    this.root = new T.Group(); this.root.name = 'openWorld'; game.scene.add(this.root);
    this.chunks = new Map(); this.villages = {}; this.vparts = {}; this.queue = []; this.ready = false; this.progress = 0; this.night = 0;
    this.mat = D.toon(0xffffff, { vertexColors: true, side: T.DoubleSide });
    this.terrMat = D.toon(0xffffff, { vertexColors: true });
    this.glowMat = D.toon(0xffd27a, { emissive: 0x000000, unique: true }); // windows + lanterns (lit at night)
    this.models = treeModels(); this.vegMat = this.mat;
    this.bridges = this.findBridges(); this.props = []; this.landmarkObjs = [];
    this.buildWater(); this.buildClouds(); this.clearHub(); try { this.recolorHub(); } catch (e) { console.warn('hub recolor', e); }
    this.lastPl = null;
    try { applyGroundDetail(this.terrMat); this.grass = new Grass(this, mobile); } catch (e) { console.warn('grass', e); } // v1.121 MAP FIX (rg) HOOK: ground detail texture + instanced grass
  }
  key(i, j) { return i * 64 + j; }
  chunkOf(x, z) { return [Math.floor((x + this.H) / this.CH), Math.floor((z + this.H) / this.CH)]; }
  isHub(i, j) { const x0 = -this.H + i * this.CH, z0 = -this.H + j * this.CH; return x0 >= -200 && x0 < 200 && z0 >= -200 && z0 < 200; }
  // ---------------- water: one sheet at the classic water level with a hole over the hub square (the hub draws its own river) ----------------
  buildWater() {
    const H = this.H, W = D.TER.WATER_Y; const m = new T.MeshToonMaterial({ color: 0x3f9fd8, transparent: true, opacity: 0.8, emissive: 0x0a2c48, depthWrite: false }); this.waterMat = m;
    const g = new GB(); const q = (x0, z0, x1, z1) => g.quad([x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], 0xffffff);
    q(-H, -H, H, -200); q(-H, 200, H, H); q(-H, -200, -200, 200); q(200, -200, H, 200);
    const geo = g.geometry(); geo.deleteAttribute('color'); const w = new T.Mesh(geo, m); w.position.y = W; w.renderOrder = 1; this.root.add(w); this.water = w;
  }
  buildClouds() { const g = new GB(); const r = rng(77); for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 2 * this.H, z = (r() - 0.5) * 2 * this.H, y = 120 + r() * 70; for (let k = 0; k < 4; k++) g.blob(x + k * 14 - 20, y + r() * 4, z + r() * 10, 9 + r() * 8, 0xffffff, 0.5, i * 4 + k, 0.1); }
    const m = D.toon(0xffffff, { vertexColors: true, transparent: true, opacity: 0.9, fog: false, side: T.DoubleSide }); this.clouds = new T.Mesh(g.geometry(), m); this.root.add(this.clouds); }
  // the classic hub's own trees, rocks and grass are cleared off the Leaf's new streets, districts and roads
  clearHub() {
    const R = D.REG, HG = D.HGT; const bad = (x, z) => { const d = Math.hypot(x, z); if (d < 41) return false; if (R.inLeaf(x, z) && R.polyDist(R.LEAF_WALL, x, z) > 1.5) return true; if (R.polyDist(R.LEAF_WALL, x, z) < 7) return true; return HG.roadDist(x, z) < 9; };
    const m4 = new T.Matrix4(), p = new T.Vector3(), zero = new T.Matrix4().makeScale(0, 0, 0).setPosition(0, -80, 0);
    const wr = this.g.world && this.g.world.root; if (!wr) return; let n = 0;
    wr.traverse(o => { if (!o.isInstancedMesh || o.count < 100) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (p.y < -50) continue; if (bad(p.x, p.z)) { o.setMatrixAt(i, zero); n++; } } o.instanceMatrix.needsUpdate = true; });
    D.TER.removeTreesWhere(bad); this.hubCleared = n;
  }
  // ---------------- bridges: wherever a road meets a river outside the hub ----------------
  findBridges() {
    const out = []; const HG = D.HGT;
    for (const rd of HG.roadLines) for (let i = 0; i < rd.p.length - 1; i++) { const a = rd.p[i], b = rd.p[i + 1];
      for (const rv of HG.riverLines) for (let j = 0; j < rv.p.length - 1; j++) { const c = rv.p[j], d = rv.p[j + 1];
        const r = segX(a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]); if (!r) continue; const x = a[0] + (b[0] - a[0]) * r[0], z = a[1] + (b[1] - a[1]) * r[0];
        if (Math.abs(x) < 215 && Math.abs(z) < 215) continue; if (out.some(o => Math.hypot(o.x - x, o.z - z) < 30)) continue;
        const w = c[2] + (d[2] - c[2]) * r[1]; const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); const top = Math.max(a[3] + (b[3] - a[3]) * r[0], D.TER.WATER_Y + 1.3) + 0.35;
        out.push({ x, z, yaw, len: 2 * (1.5 * w + 7), hw: rd.w + 0.6, top, river: rv.name, road: rd.name }); } }
    for (const br of out) { D.TER.addDeck(br.x, br.z, br.hw, br.len / 2, br.yaw, br.top, br.top, 0.9);
      for (const s of [-1, 1]) D.TER.addWorldCollider({ x: br.x + Math.cos(br.yaw) * s * (br.hw + 0.15), z: br.z - Math.sin(br.yaw) * s * (br.hw + 0.15), hw: 0.18, hd: br.len / 2 - 1.5, rot: br.yaw, top: 2.6 }); }
    return out;
  }
  // ---------------- terrain chunk ----------------
  terrainColor(x, z, y, slope) {
    const R = D.REG, HG = D.HGT; const n = HG.noise(x / 37, z / 37), n2 = HG.noise(x / 9 + 50, z / 9);
    let c = mix(0x6fa84c, 0x5c9440, 0.5 + 0.5 * n);
    const fw = ss(1250, 300, Math.hypot(x, z)); c = mix(c, 0x4a7c38, fw * 0.55);
    const wd = R.sandW(x, z); if (wd > 0) c = mix(c, mix(0xe3c48a, 0xd8b277, 0.5 + 0.5 * n), ss(0.25, 0.75, wd));
    const wm = R.mesaW(x, z); if (wm > 0) c = mix(c, mix(0xb9774f, 0xcf9a62, 0.5 + 0.5 * Math.sin(y * 0.9)), ss(0.25, 0.75, wm));
    const wl = R.lakeW(x, z); if (wl > 0) c = mix(c, mix(0x7f9f88, 0x6d8f7c, 0.5 + 0.5 * n), wl * 0.7);
    const wp = R.peakW(x, z); if (wp > 0) c = mix(c, 0x7d8a77, wp * 0.6);
    if (slope > 0.55) c = mix(c, wd > 0.5 ? 0xc2925e : wm > 0.5 ? 0x9a5c3c : 0x8b8a86, ss(0.55, 1.1, slope));
    if (y > 85) c = mix(c, 0x9a9a9e, ss(85, 110, y)); if (y > 125) c = mix(c, 0xf2f5f8, ss(125, 140, y + 8 * n2));
    if (y < 1.0) c = mix(c, 0xd8c99a, ss(1.0, -0.2, y)); if (y < -0.6) c = mix(c, 0x6a8a8a, ss(-0.6, -3, y));
    const rd = HG.roadDist(x, z); if (rd < 12) { const r = HG.roadLines; c = mix(c, wd > 0.5 ? 0xd7b47c : 0xb48e5e, 1 - ss(3, 7.5, rd)); }
    const tn = this.spotTints || (this.spotTints = D.SP ? D.SP.SPOTS.filter(s => s.dress && s.flat && TINT[s.dress]).map(s => [s.at[0], s.at[1], (s.dress === 'grotto' || s.dress === 'hollow' ? Math.min(40, s.flat.r) : s.flat.r) + (s.flat.crater ? 8 : 0), s.flat.f * 0.5, TINT[s.dress]]) : []);
    for (const [sx, sz, sr, sf, tc] of tn) { const dx = x - sx, dz = z - sz; if (Math.abs(dx) > sr + sf || Math.abs(dz) > sr + sf) continue; const d = Math.hypot(dx, dz); if (d < sr + sf) c = mix(c, mix(tc[0], tc[1], 0.5 + 0.5 * n2), tc[2] * (1 - ss(sr - sf * 0.5, sr + sf, d))); } // 1.2 stage 2a: each spot's own ground
    return c * 0 + c;
  }
  buildTerrain(i, j, lod) {
    const step = lod ? 20 : D.REG.OW_STEP, n = Math.round(this.CH / step), x0 = -this.H + i * this.CH, z0 = -this.H + j * this.CH;
    const W = n + 1, pos = new Float32Array(W * W * 3), col = new Float32Array(W * W * 3), H = new Float32Array(W * W);
    for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) H[b * W + a] = D.HGT.gridH(x0 + a * step, z0 + b * step);
    for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) { const k = b * W + a, x = x0 + a * step, z = z0 + b * step, y = H[k];
      const sx = (H[b * W + Math.min(n, a + 1)] - H[b * W + Math.max(0, a - 1)]) / (2 * step), sz = (H[Math.min(n, b + 1) * W + a] - H[Math.max(0, b - 1) * W + a]) / (2 * step);
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; const L = lin(this.terrainColor(x, z, y, Math.hypot(sx, sz))); col[k * 3] = L[0]; col[k * 3 + 1] = L[1]; col[k * 3 + 2] = L[2]; }
    const idx = []; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const p = b * W + a; idx.push(p, p + W, p + 1, p + W, p + W + 1, p + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); worldUV(g, 7); // v1.121 MAP FIX (rg) HOOK: world-space detail UVs
    freeAfterUpload(g, ['position', 'normal', 'color']); // stage 2a memory: the height grid answers collision, so the CPU copy can go once the GPU has it
    const m = new T.Mesh(g, this.terrMat); m.receiveShadow = !this.mobile; return m;
  }
  // ---------------- vegetation + rocks for one chunk (deterministic) ----------------
  scatter(i, j, lod) {
    const R = D.REG, HG = D.HGT, x0 = -this.H + i * this.CH, z0 = -this.H + j * this.CH; const r = rng(i * 7919 + j * 104729 + 13);
    const lists = {}; const add = (k, x, y, z, s, ry, sy = 1) => { (lists[k] = lists[k] || []).push(x, y, z, s, ry, sy); };
    const cols = []; const hub = this.isHub(i, j);
    const sp = 6.2; const N = Math.round(this.CH / sp);
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
      const x = x0 + (a + r()) * sp, z = z0 + (b + r()) * sp, u = r(), u2 = r(), u3 = r();
      if (Math.abs(x) > this.H - 30 || Math.abs(z) > this.H - 30) continue;
      const inHub = Math.abs(x) < 200 && Math.abs(z) < 200; if (inHub && !this.hubTreeOK(x, z)) continue; if (hub && !inHub) continue;
      const y = inHub ? D.TER.height(x, z) : HG.gridH(x, z); if (y < 0.25) { if (y > -1.4 && u < 0.05 && R.lakeW(x, z) > 0.3) add('reeds', x, D.TER.WATER_Y - 0.1, z, 0.9 + u2, u3 * 6); continue; }
      const rd = HG.roadDist(x, z); if (rd < 6.5) continue; if (HG.riverDist(x, z) < 9) continue;
      if (this.inVillage(x, z, 8)) continue; if (D.SP && D.SP.spotClear(x, z, 3)) continue; // 1.2 stage 2a: boss / clan spots stay clear
      const sl = Math.abs(HG.gridH(x + 3, z) - y) + Math.abs(HG.gridH(x, z + 3) - y); if (sl > 3.2) { if (u < 0.04) add('rock', x, y, z, 1 + u2 * 2.5, u3 * 6); continue; }
      const wd = R.sandW(x, z), wm = R.mesaW(x, z), wp = R.peakW(x, z), wl = R.lakeW(x, z), dL = Math.hypot(x, z);
      if (wd > 0.5) { if (u < 0.012) add('cactus', x, y, z, 0.8 + u2 * 0.6, u3 * 6); else if (u < 0.016) add('deadtree', x, y, z, 0.8 + u2 * 0.5, u3 * 6); else if (u < 0.022) add('redrock', x, y, z, 0.6 + u2 * 1.6, u3 * 6); else if (u < 0.026 && HG.noise(x / 300, z / 300) > 0.2) add('palm', x, y, z, 1 + u2 * 0.3, u3 * 6); continue; }
      if (wm > 0.5) { if (u < 0.018) add('redrock', x, y, z, 0.7 + u2 * 2.2, u3 * 6); else if (u < 0.03) add('bush', x, y, z, 0.7 + u2 * 0.5, u3 * 6); else if (u < 0.036) add('deadtree', x, y, z, 0.8 + u2 * 0.6, u3 * 6); else if (u < 0.05 && y < 14) add('pine', x, y, z, 0.9 + u2 * 0.4, u3 * 6); continue; }
      if (wp > 0.45) { const sn = y > 70; if (u < (y > 120 ? 0.01 : 0.12)) add(sn ? 'snowpine' : 'pine', x, y, z, 0.9 + u2 * 0.7, u3 * 6); else if (u < 0.15) add('rock', x, y, z, 0.6 + u2 * 1.8, u3 * 6); continue; }
      // the great forest: dense belt around the Leaf (Emberwood), thinning in glades; giant ancient trees in its deep cores
      const fm = ss(-0.25, 0.2, HG.fbm(x / 380, z / 380, 3)) * (1 - ss(0.3, 0.6, wd + wm)) ; const belt = ss(1350, 900, dL) * ss(150, 260, dL); const dens = Math.min(1, fm * (0.25 + 0.8 * belt) + (wl > 0.3 ? 0.1 : 0));
      if (u < dens * 0.62) { const deep = belt > 0.6 && HG.noise(x / 160 + 9, z / 160) > 0.35 && rd > 18; const k = wl > 0.4 ? (u2 < 0.45 ? 'willow' : 'pine') : deep && u2 < 0.18 ? 'giant' : u2 < 0.5 ? 'pine' : 'oak';
        const s = k === 'giant' ? 1.6 + u3 * 1.1 : 0.85 + u3 * 0.75; add(k, x, y - 0.1, z, s, u * 60, 0.9 + u2 * 0.35); cols.push(x, z, k === 'giant' ? 1.7 * s : 0.42 * s); }
      else if (u < dens * 0.62 + 0.035) add('bush', x, y, z, 0.7 + u2 * 0.7, u3 * 6);
      else if (u > 0.985) { add('rock', x, y, z, 0.5 + u2 * 1.6, u3 * 6); if (u2 > 0.5) cols.push(x, z, 0.8 + u2); }
      else if (!this.mobile && u > 0.9 && dL < 1500) add('grass', x, y, z, 1 + u2, u3 * 6);
    }
    return { lists, cols };
  }
  // the classic hub square only gets new trees where the classic map had bare ground and no quest spots: the Guardian Plateau
  // behind the cliff, and the empty eastern hills (POIs, the river, the roads and the Leaf's streets stay clear)
  hubTreeOK(x, z) { const HG = D.HGT; if (HG.cliffPlateau(x, z) > 6) return Math.abs(x - D.TER.riverX(z)) > 26;
    if (!(x > 80 && z > -30) || Math.abs(x - D.TER.riverX(z)) < 22 || this.inVillage(x, z, 6) || HG.roadDist(x, z) < 9) return false;
    for (const [px, pz, r] of this.hubPOI || (this.hubPOI = D.HUB_POI || [])) if (Math.hypot(x - px, z - pz) < r) return false; return HG.noise(x / 60 + 3, z / 60) > -0.15; }
  // the classic hub ground (400 m square, its own lighter palette) is re-tinted to the open world's terrain colours so the hub
  // stops reading as a pale tile; the hub's own paths, plaza, arena and river sand are laid back on top.
  recolorHub() { const wr = this.g.world && this.g.world.root; if (!wr) return; let gm = null;
    for (const o of wr.children) if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && o.material && o.material.vertexColors) { gm = o; break; } if (!gm) return;
    const TR = D.TER, L = TR.LOC, VR = TR.VILLAGE_R, pos = gm.geometry.attributes.position, nor = gm.geometry.attributes.normal, col = gm.geometry.attributes.color; if (!col) return;
    const v = (D.VILLAGE && D.VILLAGE.dirt) || 0xc9a46b;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ny = Math.max(0.05, nor.getY(i)); const sl = Math.sqrt(Math.max(0, 1 - ny * ny)) / ny;
      let c = this.terrainColor(x, z, y, sl); const d = Math.hypot(x, z);
      if (d < VR - 2 && (d < 12 || Math.abs(x) < 3 || Math.abs(z - 2) < 2.5)) c = mix(c, v, 0.85);
      if (Math.abs(x) < 2.6 && z < -36 && z > L.arena[1] + 14) c = mix(c, v, 0.6);
      if (Math.hypot(x - L.arena[0], z - L.arena[1]) < 19) c = mix(c, v, 0.7);
      const rd = Math.abs(x - TR.riverX(z)); if (rd < 10 && y < 2.5) c = mix(c, 0xd8c99a, 1 - ss(5, 10, rd));
      const Lc = lin(c); col.setXYZ(i, Lc[0], Lc[1], Lc[2]); }
    col.needsUpdate = true; worldUV(gm.geometry, 7); applyGroundDetail(gm.material); // v1.121 MAP FIX (rg) HOOK: the hub ground gets the same detail layer
    this.tintPads();
  }
  // the classic Training Fields pad (vx_leaf, light 0x8fcf6a) is toned to the world's grass; the vx village loads lazily, so this runs until found
  tintPads() { const wr = this.g.world && this.g.world.root; if (!wr) return false; let n = 0; wr.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0x8fcf6a) { o.material = o.material.clone(); o.material.color.setHex(0x6ea64b); n++; } }); if (n) this.padsTinted = true; return n; }
  inVillage(x, z, pad = 0) { const R = D.REG; if (Math.abs(x) < 420 && Math.abs(z) < 200) { if (R.inLeaf(x, z) || R.polyDist(R.LEAF_WALL, x, z) < pad + 2) return true; }
    for (const id of ['sand', 'mist', 'cloud', 'stone']) { const s = R.VSITES[id]; const r = id === 'sand' ? 205 : s.r; if (Math.hypot(x - s.c[0], z - s.c[1]) < r + pad) return true; } return false; }
  vegMeshes(lists, lod) {
    const out = []; const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(), col = new T.Color();
    for (const [k, L] of Object.entries(lists)) { let n = L.length / 6; const keep = lod ? (k === 'giant' || k === 'pine' || k === 'oak' || k === 'snowpine' ? 0.55 : k === 'grass' || k === 'bush' || k === 'reeds' ? 0 : 0.6) : 1; if (!keep) continue;
      const idx = []; for (let t = 0; t < n; t++) if (keep >= 1 || ((t * 2654435761) >>> 0) % 1000 < keep * 1000) idx.push(t); if (!idx.length) continue;
      const im = new T.InstancedMesh(this.models[k], this.vegMat, idx.length); let c = 0;
      for (const t of idx) { const o = t * 6; e.set(0, L[o + 4], 0); q.setFromEuler(e); v.set(L[o], L[o + 1], L[o + 2]); sc.set(L[o + 3], L[o + 3] * L[o + 5], L[o + 3]); m4.compose(v, q, sc); im.setMatrixAt(c, m4); const sh = 0.82 + ((t * 7919) % 100) / 100 * 0.32; col.setRGB(sh, sh, sh); im.setColorAt(c, col); c++; }
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.castShadow = !this.mobile && (k === 'giant' || k === 'oak' || k === 'pine'); im.receiveShadow = false; out.push(im); }
    return out;
  }
  // roads: a ribbon per chunk, a hand's width over the ground
  roadMesh(i, j) { // v1.121 MAP FIX (rg) HOOK: roads are textured dirt + gravel decals with ruts (ow/roads.js), dense on the real ground, polygonOffset
    const HG = D.HGT, x0 = -this.H + i * this.CH, z0 = -this.H + j * this.CH, x1 = x0 + this.CH, z1 = z0 + this.CH; const grp = new T.Group(); const mat = this.dirtMat || (this.dirtMat = roadMat(D.toon, 'dirt'));
    const ground = (x, z) => D.TER.groundAt(x, z), clip = (x, z) => x >= x0 - 1.5 && x < x1 + 1.5 && z >= z0 - 1.5 && z < z1 + 1.5 && D.TER.groundAt(x, z) - D.TER.height(x, z) < 0.25; // own chunk only (+1.5 m seam), breaks over bridge decks
    for (const rd of HG.roadLines) { const P = rd.p; let run = [];
      const flush = () => { if (run.length > 1) { const desert = D.REG.sandW(run[0][0], run[0][1]) > 0.5; const geo = ribbonGeo(run, rd.w + 0.4, ground, desert ? 0xf2d7a6 : 0xc9a77a, 0.06 + 0.012 * ((i + j) & 1), 2, 4, clip, 0.55); if (geo) { const m = new T.Mesh(geo, mat); m.receiveShadow = !this.mobile; grp.add(m); } } run = []; };
      for (let k = 0; k < P.length; k++) { const [x, z] = P[k]; const inside = x >= x0 - 8 && x <= x1 + 8 && z >= z0 - 8 && z <= z1 + 8 && !(Math.abs(x) < 200 && Math.abs(z) < 200 && Math.hypot(x, z) < 60);
        if (inside) run.push([x, z]); else { if (run.length) run.push([x, z]); flush(); } } flush(); }
    return grp.children.length ? grp : null;
  }
  bridgeMesh(br) { const g = new GB(); const L = br.len, hw = br.hw, wood = 0x9a6a3a, dark = 0x6b4527, red = 0xb5402c; g.at(br.x, 0, br.z, br.yaw);
    const N = 14; for (let k = 0; k < N; k++) { const t0 = k / N, t1 = (k + 1) / N, y0 = br.top + 0.9 * Math.sin(t0 * Math.PI), y1 = br.top + 0.9 * Math.sin(t1 * Math.PI); const z0 = -L / 2 + L * t0, z1 = -L / 2 + L * t1;
      g.quad([-hw, y0, z0], [hw, y0, z0], [hw, y1, z1], [-hw, y1, z1], k % 2 ? wood : shade(wood, 0.92)); g.quad([-hw, y0 - 0.4, z0], [hw, y0 - 0.4, z0], [hw, y1 - 0.4, z1], [-hw, y1 - 0.4, z1], dark);
      for (const s of [-1, 1]) { g.box(s * (hw + 0.1), y0 - 0.4, z0, 0.22, 0.5, 0.3, dark); g.box(s * (hw + 0.1), y0, z0, 0.16, 1.15, 0.16, red); g.quad([s * (hw + 0.1), y0 + 1.1, z0], [s * (hw + 0.1), y1 + 1.1, z1], [s * (hw + 0.1), y1 + 1.0, z1], [s * (hw + 0.1), y0 + 1.0, z0], red); } }
    for (const t of [0.3, 0.7]) for (const s of [-1, 1]) g.box(s * (hw - 0.4), -3, -L / 2 + L * t, 0.7, br.top + 3 + 0.9 * Math.sin(t * Math.PI) - 0.3, 0.7, 0x7a6a5a);
    for (const e of [-1, 1]) for (const s of [-1, 1]) { g.box(s * (hw + 0.5), br.top - 0.5, e * L / 2, 0.8, 2.2, 0.8, 0x8a8478); g.box(s * (hw + 0.5), br.top + 1.7, e * L / 2, 1.1, 0.35, 1.1, red); }
    return g; }
  // ---------------- chunk lifecycle ----------------
  // 1.2 stage 2a: chunks that hold any spot scenery (ow/v_spots.js builds it like a village)
  spotChunk(i, j) { if (!this.spotCh) { this.spotCh = new Set(); for (const s of (D.SP ? D.SP.SPOTS : [])) { if (!s.dress) continue; const R0 = (s.flat ? s.flat.r + s.flat.f : s.r) + 40; const [a0, b0] = this.chunkOf(s.at[0] - R0, s.at[1] - R0), [a1, b1] = this.chunkOf(s.at[0] + R0, s.at[1] + R0); for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) this.spotCh.add(this.key(a, b)); } } return this.spotCh.has(this.key(i, j)); }
  ensureVillage(id) { if (this.vparts[id]) return this.vparts[id]; const b = D.VB[id]; if (!b) return null; const ctx = this.villageCtx(id); try { b(ctx); } catch (e) { console.warn('village build failed', id, e); window.__rgErr = String(e && e.stack || e); } this.vparts[id] = ctx.out; return ctx.out; }
  villageCtx(id) { const self = this, out = new Map(); const gbAt = (x, z) => { const [i, j] = this.chunkOf(x, z); const k = this.key(i, j); let e = out.get(k); if (!e) out.set(k, e = { g: new GB(), glow: new GB(), cols: [], pads: [], big: [] }); return e; };
    return { id, out, T, D, GB, A, shade, mix, lin, rng, ss, site: D.REG.VSITES[id], ground: (x, z) => D.TER.groundAt(x, z), h: (x, z) => D.TER.height(x, z), gb: (x, z) => gbAt(x, z).g, glow: (x, z) => gbAt(x, z).glow,
      stoneStreets: id === 'leaf' ? this.stoneStreets : null, /* v1.121 MAP FIX (rg) HOOK */ col(c) { gbAt(c.x, c.z).cols.push(c); }, pad(x, z, p) { gbAt(x, z).pads.push(p); }, big(x, z, obj) { gbAt(x, z).big.push(obj); }, world: this }; }
  buildChunk(i, j, lod) {
    const k = this.key(i, j); let c = this.chunks.get(k); if (c && c.lod === lod) return c; if (c) this.dropChunk(k, true);
    const grp = new T.Group(); grp.name = 'owc' + i + '_' + j; const cols = []; c = { i, j, lod, grp, cols, pads: [] };
    if (!this.isHub(i, j)) grp.add(this.buildTerrain(i, j, lod));
    const sc = this.scatter(i, j, lod); for (const m of this.vegMeshes(sc.lists, lod)) grp.add(m);
    if (!lod) for (let t = 0; t < sc.cols.length; t += 3) cols.push(D.TER.addWorldCollider({ x: sc.cols[t], z: sc.cols[t + 1], r: sc.cols[t + 2] }));
    const rm = this.roadMesh(i, j); if (rm) grp.add(rm);
    const x0 = -this.H + i * this.CH, z0 = -this.H + j * this.CH; const bg = new GB(); for (const br of this.bridges) if (br.x >= x0 && br.x < x0 + this.CH && br.z >= z0 && br.z < z0 + this.CH) bg.append(this.bridgeMesh(br));
    if (bg.n) grp.add(new T.Mesh(bg.geometry(), this.mat));
    // villages whose footprint touches this chunk
    for (const id of [...D.REG.VIDS, 'spots']) { if (id === 'spots') { if (!this.spotChunk(i, j)) continue; } else { const s = D.REG.VSITES[id]; const rr = id === 'leaf' ? 420 : s.r + 240; const cx = x0 + this.CH / 2, cz = z0 + this.CH / 2; if (Math.abs(cx - (id === 'leaf' ? -150 : s.c[0])) > rr + this.CH || Math.abs(cz - s.c[1]) > rr + this.CH) continue; }
      const parts = this.ensureVillage(id); const e = parts && parts.get(k); if (!e) continue;
      relGB(e); if (e.g.n) { const m = new T.Mesh(e.g.mesh, this.mat); m.castShadow = !this.mobile; m.receiveShadow = !this.mobile; grp.add(m); }
      if (e.glow.n) grp.add(new T.Mesh(e.glow.mesh, this.glowMatV || (this.glowMatV = D.toon(0xffffff, { vertexColors: true, emissive: 0x000000, unique: true, side: T.DoubleSide }))));
      for (const o of e.big) grp.add(o);
      if (!e.colsOn) { for (const cc of e.cols) cols.push(D.TER.addWorldCollider(Object.assign({}, cc))); for (const p of e.pads) c.pads.push(p.deck ? D.TER.addDeck(p.x, p.z, p.hw, p.hd, p.rot || 0, p.y0, p.y1, p.arch || 0) : D.TER.addPad(p.x, p.z, p.r, p.top)); e.colsOn = c; } }
    const ex = this.extra && this.extra.get(k); if (ex && ex.length) { const g = new GB(), gl = new GB(); for (const o of ex) { const y = D.TER.groundAt(o.x, o.z); g.at(o.x, 0, o.z, o.rot || 0); gl.at(o.x, 0, o.z, o.rot || 0); try { o.build(g, gl, y, A); } catch (e) { console.warn('prop', e); }
        if (o.col) cols.push(D.TER.addWorldCollider(Object.assign({ x: o.x, z: o.z }, o.col))); if (o.pad) c.pads.push(D.TER.addPad(o.x, o.z, o.pad.r, o.pad.top)); }
      if (g.n) grp.add(new T.Mesh(g.geometry(), this.mat)); if (gl.n) grp.add(new T.Mesh(gl.geometry(), this.glowMatV || (this.glowMatV = D.toon(0xffffff, { vertexColors: true, emissive: 0x000000, unique: true, side: T.DoubleSide })))); }
    this.root.add(grp); this.chunks.set(k, c); return c;
  }
  dropChunk(k, keepVillage) { const c = this.chunks.get(k); if (!c) return; this.root.remove(c.grp);
    c.grp.traverse(o => { if (o.isMesh && o.geometry && !o.geometry.__keep) { const shared = Object.values(this.models).includes(o.geometry); if (!shared && !(o.geometry === o.userData.keepGeo)) { /* village geometries are cached on their parts */ } } });
    c.grp.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.isMesh && o.parent && o.parent === c.grp && o.material === this.terrMat) o.geometry.dispose(); });
    for (const cc of c.cols) D.TER.removeWorldCollider(cc); for (const p of c.pads) D.TER.removePad(p);
    for (const id of [...D.REG.VIDS, 'spots']) { const parts = this.vparts[id]; const e = parts && parts.get(k); if (e && e.colsOn === c) e.colsOn = null; }
    this.chunks.delete(k); }
  // desktop: everything, nearest first, time-sliced; phones: a ring around the player
  plan(px, pz) {
    const [ci, cj] = this.chunkOf(px, pz); const want = new Map();
    if (!this.mobile) { for (let i = 0; i < this.NC; i++) for (let j = 0; j < this.NC; j++) want.set(this.key(i, j), { i, j, lod: 0, d: Math.hypot(i - ci, j - cj) }); }
    else { const RN = 2; for (let i = ci - RN; i <= ci + RN; i++) for (let j = cj - RN; j <= cj + RN; j++) { if (i < 0 || j < 0 || i >= this.NC || j >= this.NC) continue; const cx = -this.H + (i + 0.5) * this.CH, cz = -this.H + (j + 0.5) * this.CH; const d = Math.hypot(cx - px, cz - pz); if (d > 470) continue; want.set(this.key(i, j), { i, j, lod: d < 240 ? 0 : 1, d: d / this.CH }); } }
    return want;
  }
  update(dt, pl) {
    const px = pl ? pl.pos.x : 0, pz = pl ? pl.pos.z : 0; this.t = (this.t || 0) + dt;
    if (!this.want || (this.mobile && (Math.abs(px - this.wx) > 40 || Math.abs(pz - this.wz) > 40))) { this.want = this.plan(px, pz); this.wx = px; this.wz = pz;
      if (this.mobile) for (const k of [...this.chunks.keys()]) { const w = this.want.get(k); if (!w) this.dropChunk(k); }
      this.queue = [...this.want.values()].filter(w => { const c = this.chunks.get(this.key(w.i, w.j)); return !c || c.lod !== w.lod; }).sort((a, b) => a.d - b.d); this.total = this.total || this.queue.length; }
    const budget = this.mobile ? 7 : (this.ready ? 10 : 34); const t0 = performance.now(); let n = 0;
    while (this.queue.length && (performance.now() - t0 < budget || n === 0)) { const w = this.queue.shift(); this.buildChunk(w.i, w.j, w.lod); n++; }
    if (!this.ready) { const built = this.mobile ? (this.total - this.queue.length) : this.chunks.size; this.progress = Math.min(1, built / Math.max(1, this.mobile ? this.total : this.NC * this.NC)); if (!this.queue.length) { this.ready = true; this.progress = 1; } }
    if (this.clouds) { this.clouds.position.x = (this.t * 2) % 400; }
    if (!this.padsTinted && this.t > (this.padT || 0)) { this.padT = this.t + 2; if (this.t < 120) this.tintPads(); }
    if (this.anims) for (const f of this.anims) f(dt);
    if (this.grass && this.ready) this.grass.update(dt, pl); // v1.121 MAP FIX (rg) HOOK
    if (this.mobile && pl) for (const m of this.landmarkObjs) m.visible = Math.hypot(m.userData.lmk[0] - px, m.userData.lmk[1] - pz) < 900;
    // phones: aggressive distance culling of whole chunks outside the view distance
    if (this.mobile && pl) { const lim = (this.g.drawDistance + 140) ** 2; for (const c of this.chunks.values()) { const cx = -this.H + (c.i + 0.5) * this.CH - px, cz = -this.H + (c.j + 0.5) * this.CH - pz; c.grp.visible = cx * cx + cz * cz < lim; } }
    const nk = this.g.night || 0; if (Math.abs(nk - this.night) > 0.02 && this.glowMatV) { this.night = nk; this.glowMatV.emissive.setRGB(nk * 0.9, nk * 0.65, nk * 0.3); }
  }
  // ---- PROP PLACEMENT API (for later workers: house smashing, quests, events) ----
  // world.addProp({ x, z, build(g, gl, y) { g.box(...) }, col: { r } | { hw, hd, rot }, pad }) draws into the chunk at (x, z) using the
  // geometry kit (g = static faceted mesh, gl = glows at night), registers the collider, and rebuilds that chunk. Returns a handle for removeProp.
  addProp(o) { const [i, j] = this.chunkOf(o.x, o.z), k = this.key(i, j); const L = this.extra || (this.extra = new Map()); if (!L.has(k)) L.set(k, []); const h = Object.assign({ k }, o); L.get(k).push(h); this.refreshChunk(k); return h; }
  removeProp(h) { const L = this.extra && this.extra.get(h.k); if (!L) return; const n = L.indexOf(h); if (n >= 0) L.splice(n, 1); this.refreshChunk(h.k); }
  refreshChunk(k) { const c = this.chunks.get(k); if (!c) return; const { i, j, lod } = c; this.dropChunk(k); this.buildChunk(i, j, lod); }
  // a whole-village landmark mesh (dome, spire wisps): always in the scene on PC; on phones hidden past ~900 m
  landmark(m, x, z) { m.userData.lmk = [x, z]; this.root.add(m); this.landmarkObjs.push(m); }
  animate(fn) { (this.anims = this.anims || []).push(fn); }
  dispose() { if (this.grass) this.grass.dispose(); for (const k of [...this.chunks.keys()]) this.dropChunk(k); this.g.scene.remove(this.root); }
}
// 1.2 stage 2a memory (PC tab grew to ~1.7 GB): a village part's build buffers (plain JS number arrays, 8 bytes a value) are dropped the
// moment its geometry exists, and the geometry's normal + colour arrays are freed once uploaded to the GPU. Positions stay on the CPU
// for village meshes (the house-smash merge collapses buildings by vertex range); terrain frees all three.
function relGB(e) { for (const k of ['g', 'glow']) { const b = e[k]; if (!b || b.rel) continue; const n = b.n; const mesh = n ? b.geometry() : null; if (mesh) { mesh.computeBoundingSphere(); freeAfterUpload(mesh, ['normal', 'color']); } e[k] = { rel: 1, n, mesh }; } }
function freeAfterUpload(geo, names) { if (!geo.boundingSphere) geo.computeBoundingSphere(); for (const nm of names) { const a = geo.getAttribute(nm); if (a && a.onUpload) a.onUpload(FREE); } }
function FREE() { this.array = new this.array.constructor(0); }
function segX(ax, az, bx, bz, cx, cz, dx, dz) { const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) return null; const t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [t, u] : null; }

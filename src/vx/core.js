// 1.2 World Expansion & Village Development: shared village runtime (lazy chunk site/vx.js).
// Each village chunk (site/vx_<id>.js) exports default (K, D) => village definition; this file builds it, runs its NPCs, shops,
// questlines, district foes, course and spar, and renders the Village tab. Nothing here is on window.
import { CSS } from './css.js';
import { BOARD, QCOUNT, VMETA } from './board.js';
import { warBits } from './war.js';
import { rogueCard, rogueLine } from './rogue.js'; // v1.120.8 going rogue
let D = null, K = null;
export function init(d) { D = d; K = kit(); for (const m of BOARD) if (!D.MISSIONS.some(x => x.id === m.id)) D.MISSIONS.push(m);
  if (!document.getElementById('vxCss')) { const s = document.createElement('style'); s.id = 'vxCss'; s.textContent = CSS; document.head.append(s); } }
export function attach(game, vmod, id) { return new RT(game, vmod.default(K, D), id); }
// 1.2 open world (stage 2a): an outer village's content at its world site. off = [x, z] of the village centre; the village keeps its
// classic LOCAL layout (ow/regions.js), so its scenery is built with an offset kit and every runtime coordinate is moved to world space.
export function attachAt(game, vmod, id, off) { return new RT(game, vmod.default(K, D), id, off); }

// ---------- geometry kit (procedural, low-poly; merged per material after build) ----------
function kit(ox = 0, oz = 0) {
  const T = D.T3; const mc = new Map();
  const mat = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); if (!mc.has(k)) mc.set(k, D.toon(c, o || {})); return mc.get(k); };
  const mesh = (geo, c, par, x = 0, y = 0, z = 0, ry = 0) => { const m = new T.Mesh(geo, typeof c === 'number' ? mat(c) : c); m.position.set(x, y, z); m.rotation.y = ry; par.add(m); return m; };
  const B = (w, h, d) => new T.BoxGeometry(w, h, d), Cy = (a, b, h, s = 10) => new T.CylinderGeometry(a, b, h, s), Co = (r, h, s = 8) => new T.ConeGeometry(r, h, s), Sp = (r, a = 10, b = 8) => new T.SphereGeometry(r, a, b);
  const H = (x, z) => D.height(x + ox, z + oz);
  const G = (par, x, z, ry = 0, y) => { const g = new T.Group(); g.position.set(x, y === undefined ? H(x, z) : y, z); g.rotation.y = ry; par.add(g); return g; };
  const tex = (text, { fg = '#fff3d6', bg = '#7a1c1c', w = 256, h = 64, font = 'bold 38px serif', border = '#d6aa5a' } = {}) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = border; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const sign = (par, text, x, y, z, ry = 0, o = {}) => { const w = o.sw || 2.6, h = o.sh || 0.65; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex(text, o), side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; par.add(m); return m; };
  const col = (x, z, r) => D.addCollider(x + ox, z + oz, r);
  const hx = c => (c && c.color ? c.color.getHex() : c); // v1.118.3 smash: tag a building/stall/fence run the Full Beast can break (see game/smash.js)
  const brk = (g, c, w, d, h, cs, o = {}) => { if (c && c.hw !== undefined) g.userData.brk = { col: c, w, d, h, cols: cs.map(hx), parts: [], ...o }; };
  function roofOn(g, type, w, d, h, rc, trim) {
    if (type === 'gable') { const s = new T.Shape(); s.moveTo(-w / 2 - 0.6, 0); s.lineTo(0, Math.max(1.4, w * 0.32)); s.lineTo(w / 2 + 0.6, 0); s.lineTo(-w / 2 - 0.6, 0); const m = mesh(new T.ExtrudeGeometry(s, { depth: d + 1.2, bevelEnabled: false }), rc, g, 0, h, -d / 2 - 0.6); return m; }
    if (type === 'dome') { const m = mesh(new T.SphereGeometry(Math.min(w, d) * 0.55, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), rc, g, 0, h); m.scale.set(w / Math.min(w, d), 0.8, d / Math.min(w, d)); return m; }
    if (type === 'cone') return mesh(Co(Math.max(w, d) * 0.75, h * 0.55, 8), rc, g, 0, h + h * 0.27);
    if (type === 'pagoda') { for (let i = 0; i < 2; i++) { mesh(B(w + 1.8 - i * 1.4, 0.35, d + 1.8 - i * 1.4), rc, g, 0, h + 0.2 + i * 1.3); mesh(B(w * 0.7 - i, 1.1, d * 0.7 - i), trim, g, 0, h + 0.85 + i * 1.3); } return mesh(Co(0.3, 1.2, 4), rc, g, 0, h + 3.2); }
    if (type === 'hip') { const m = mesh(Co(Math.max(w, d) * 0.78, Math.max(1.6, w * 0.3), 4), rc, g, 0, h + Math.max(1.6, w * 0.3) / 2); m.rotation.y = Math.PI / 4; m.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); return m; }
    mesh(B(w + 0.6, 0.5, d + 0.6), rc, g, 0, h + 0.25); return mesh(B(w + 0.9, 0.25, d + 0.9), trim, g, 0, h + 0.55);
  }
  // building: o = { x, z, w, d, h, rot, roof, wall, roofC, trim, floors, sign, signFg, signBg, door }
  function building(par, o) {
    const g = G(par, o.x, o.z, o.rot || 0); const w = o.w, d = o.d, h = o.h, f = o.floors || 1; const wall = o.wall, rc = o.roofC, tr = o.trim;
    for (let i = 0; i < f; i++) { const fw = w - i * 0.8, fd = d - i * 0.8, fh = h / f; mesh(B(fw, fh, fd), wall, g, 0, fh / 2 + i * fh); if (i < f - 1) mesh(B(fw + 1.2, 0.3, fd + 1.2), rc, g, 0, (i + 1) * fh); }
    mesh(B(w + 0.3, 0.4, d + 0.3), tr, g, 0, 0.2); const topW = w - (f - 1) * 0.8, topD = d - (f - 1) * 0.8; roofOn(g, o.roof || 'gable', topW, topD, h, rc, tr);
    if (o.door !== false) mesh(new T.PlaneGeometry(1.3, 2.1), tr, g, 0, 1.05, d / 2 + 0.02);
    const win = mat(0x2a2a34); for (let i = 0; i < f; i++) for (const sx of [-1, 1]) mesh(new T.PlaneGeometry(0.85, 0.75), win, g, sx * w * 0.3, h / f * (i + 0.62), d / 2 + 0.03);
    if (o.sign) sign(g, o.sign, 0, Math.min(h - 0.5, 2.9), d / 2 + 0.06, 0, { fg: o.signFg, bg: o.signBg, sw: Math.min(w * 0.8, 3.4), sh: 0.7 });
    if (o.col !== false) { if (D.addBoxCollider) brk(g, D.addBoxCollider(o.x + ox, o.z + oz, w / 2 + 0.2, d / 2 + 0.2, o.rot || 0), w + 0.3, d + 0.3, h + Math.max(1.4, w * 0.32), [wall, rc, tr]); else col(o.x, o.z, Math.max(w, d) * 0.6); } return g; /* v1.118.3: box collider (corners were walk-through); brk = the Full Beast can smash it (game/smash.js) */
  }
  function tree(par, x, z, s = 1, leaf = 0x2f8a3a, trunk = 0x6b4a2a, kind = 'round') {
    const g = G(par, x, z); mesh(Cy(0.18 * s, 0.3 * s, 2.4 * s, 7), trunk, g, 0, 1.2 * s);
    if (kind === 'pine') { for (let i = 0; i < 3; i++) mesh(Co((1.6 - i * 0.4) * s, 1.8 * s, 7), leaf, g, 0, (2.2 + i * 1.1) * s); }
    else if (kind === 'palm') { for (let i = 0; i < 5; i++) { const l = mesh(B(0.4 * s, 0.08 * s, 2.2 * s), leaf, g, 0, 2.5 * s, 0, i * 1.25); l.rotation.x = 0.35; l.translateZ(0.9 * s); } }
    else { mesh(new T.DodecahedronGeometry(1.5 * s, 0), leaf, g, 0, 3.0 * s); mesh(new T.DodecahedronGeometry(1.1 * s, 0), leaf, g, 0.7 * s, 3.7 * s, 0.3 * s); }
    col(x, z, 0.5 * s); return g;
  }
  function lantern(par, x, z, c = 0xff8a3a, post = 0x3a2a20) { const g = G(par, x, z); mesh(Cy(0.07, 0.09, 2.3, 6), post, g, 0, 1.15); mesh(Sp(0.28, 10, 8), mat(c, { emissive: c }), g, 0, 2.45).scale.y = 1.25; return g; }
  function banner(par, x, z, c, ry = 0, h = 3.6, post = 0x3a2a20) { const g = G(par, x, z, ry); mesh(Cy(0.06, 0.06, h, 6), post, g, 0, h / 2); mesh(B(0.8, 0.06, 0.06), post, g, 0.4, h - 0.1); const cl = mesh(B(0.7, 1.8, 0.04), c, g, 0.4, h - 1.05); cl.material.side = T.DoubleSide; return g; }
  function stall(par, x, z, ry, { awn = 0xc8402a, wood = 0xb07a46, text, fg, bg } = {}) { const g = G(par, x, z, ry); mesh(B(3.2, 1, 1.2), wood, g, 0, 0.5); for (const sx of [-1.45, 1.45]) mesh(Cy(0.06, 0.06, 2.6, 6), wood, g, sx, 1.3, -0.4); const a = mesh(B(3.6, 0.12, 1.9), awn, g, 0, 2.55, 0.1); a.rotation.x = 0.18; if (text) sign(g, text, 0, 2.15, 0.62, 0, { fg, bg, sw: 2.2, sh: 0.5 }); if (D.addBoxCollider) brk(g, D.addBoxCollider(x, z, 1.75, 0.75, ry || 0), 3.6, 1.9, 2.7, [wood, awn, wood]); else col(x, z, 1.6); return g; }
  function rock(par, x, z, s = 1, c = 0x8a8072, colR = true) { const g = G(par, x, z); const m = mesh(new T.DodecahedronGeometry(s, 0), c, g, 0, s * 0.55); m.rotation.set(s, s * 2, 0); m.scale.y = 0.75; if (colR) col(x, z, s * 0.9); return g; }
  function ring(par, x, z, r, c = 0xd8c7a0, post = 0x6b4a2a) { const g = G(par, x, z); const m = mesh(Cy(r, r, 0.14, 24), c, g, 0, 0.07); g.updateWorldMatrix(true, false); const wp = new T.Vector3(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; mesh(Cy(0.1, 0.12, 1.1, 6), post, g, Math.cos(a) * r, 0.55, Math.sin(a) * r); wp.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.localToWorld(wp); col(wp.x, wp.z, 0.16); } return m; } /* v1.118.3: ring posts were walk-through */
  function path(par, pts, w, c) { for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; const L = Math.hypot(bx - ax, bz - az); const n = Math.max(1, Math.ceil(L / 2)), yaw = Math.atan2(bx - ax, bz - az); // short pieces that follow the ground (a long flat piece floated over slopes)
    for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n; const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1; const h0 = H(x0, z0), h1 = H(x1, z1), l = L / n;
      const m = mesh(B(w, 0.06, l + (k === 0 || k === n - 1 ? w * 0.25 : 0.12)), c, par, (x0 + x1) / 2, Math.max((h0 + h1) / 2, H((x0 + x1) / 2, (z0 + z1) / 2)) + 0.05, (z0 + z1) / 2, yaw); m.rotation.order = 'YXZ'; m.rotation.x = -Math.atan2(h1 - h0, l); } } }
  function fence(par, pts, c = 0x7a5a3a) { for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; const L = Math.hypot(bx - ax, bz - az); const n = Math.max(1, Math.round(L / 2)); const sg = new T.Group(); par.add(sg); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; mesh(B(0.14, 1, 0.14), c, sg, x, H(x, z) + 0.5, z); } const y = (H(ax, az) + H(bx, bz)) / 2; mesh(B(0.08, 0.1, L), c, sg, (ax + bx) / 2, y + 0.75, (az + bz) / 2, Math.atan2(bx - ax, bz - az)); if (D.addBoxCollider) { const fc = D.addBoxCollider((ax + bx) / 2 + ox, (az + bz) / 2 + oz, 0.12, L / 2 + 0.07, Math.atan2(bx - ax, bz - az)); brk(sg, fc, 0.3, L, 1.1, [c, c, c], { fence: true, rot: Math.atan2(bx - ax, bz - az), y0: y }); } } } /* v1.118.3: fences are solid; each run between two points is one smashable piece */
  return { T, mat, mesh, B, Cy, Co, Sp, G, H, tex, sign, col, building, tree, lantern, banner, stall, rock, ring, path, fence, rng: D.rng, mound: (x, z, ...a) => { if (D.addMound) D.addMound(x + ox, z + oz, ...a); } };
}
function mergeStatic(group, hi) { // merge plain meshes per material (fewer draw calls on phones); textured meshes stay as they are
  const T = D.T3; group.updateMatrixWorld(true); const inv = new T.Matrix4().copy(group.matrixWorld).invert(); const by = new Map(); const kill = [];
  group.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.material.map || o.userData.keep || o.material.transparent) return; const g = o.geometry.clone(); g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)); const ng = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(ng.attributes)) if (k !== 'position' && k !== 'normal') ng.deleteAttribute(k); const k = o.material.uuid; if (!by.has(k)) by.set(k, { m: o.material, gs: [], own: [] }); by.get(k).gs.push(ng);
    let a = o.parent, b = null; while (a && a !== group) { if (a.userData.brk) { b = a.userData.brk; break; } a = a.parent; } by.get(k).own.push([b, ng.attributes.position.count]); kill.push(o); });
  for (const o of kill) o.parent.remove(o);
  for (const { m, gs, own } of by.values()) { const mg = T.mergeGeometries(gs, false); if (!mg) continue; const mm = new T.Mesh(mg, m); mm.castShadow = hi; mm.receiveShadow = hi; group.add(mm);
    let st = 0; for (const [b, n] of own) { if (b) { const l = b.parts[b.parts.length - 1]; if (l && l.mesh === mm && l.start + l.count === st) l.count += n; else { const c = new T.Vector3(b.col.x, b.y0 !== undefined ? b.y0 : D.height(b.col.x, b.col.z), b.col.z).applyMatrix4(inv); b.parts.push({ mesh: mm, start: st, count: n, cx: c.x, cy: c.y, cz: c.z }); } } st += n; } }
  group.traverse(o => { const b = o.userData.brk; if (b && b.parts.length) (group.userData.brks = group.userData.brks || []).push({ ...b, g: o }); }); /* v1.118.3 smash: vertex ranges of each smashable piece */
}

// move every runtime coordinate of a village definition by (ox, oz): positions are [x, z] arrays under at / pts, plus the built spots
function shiftDef(def, spots, ox, oz) { const seen = new Set(); const mv = (a) => { if (!Array.isArray(a) || a.length < 2 || typeof a[0] !== 'number' || typeof a[1] !== 'number' || seen.has(a)) return; seen.add(a); a[0] += ox; a[1] += oz; };
  const walk = (o, d) => { if (!o || typeof o !== 'object' || d > 6 || seen.has(o)) return; seen.add(o); if (Array.isArray(o)) { for (const x of o) walk(x, d + 1); return; }
    for (const [k, v] of Object.entries(o)) { if (k === 'ap' || k === 'build' || typeof v === 'function') continue; if (k === 'at') mv(v); else if (k === 'pts' && Array.isArray(v)) v.forEach(mv); else if (v && typeof v === 'object') walk(v, d + 1); } };
  walk(def, 0); for (const v of Object.values(spots)) mv(v); }
const fmtT = (s) => s.toFixed(1) + 's';
// ---------- runtime for the village you are in ----------
class RT {
  constructor(game, def, id, off) {
    this.g = game; this.def = def; this.vid = id; const T = D.T3; this.hi = game.quality === 'high'; const ox = off ? off[0] : 0, oz = off ? off[1] : 0; this.off = off || null;
    this.root = new T.Group(); this.root.name = 'vx_' + id; this.root.position.set(ox, 0, oz); (game.world.vg || game.world.root).add(this.root); this.dyn = new T.Group(); if (off) (game.world.vg || game.world.root).add(this.dyn); else this.root.add(this.dyn);
    const self = this; if (off) for (const o of [def.kage, ...(def.npcs || []), ...Object.values(def.courses || {})]) if (o && o.ow) { o.pts ? Object.assign(o.pts, o.ow) : o.at = o.ow; delete o.ow; } // v1.120.24l: open-world spots for things the village art covers
    this.ctx = { vg: this.root, dyn: this.dyn, game, hi: this.hi,
      clearAt(x, z, r) { x += ox; z += oz; for (const hh of game.world.houses || []) { if (!hh.parent) continue; if (Math.hypot(hh.position.x - x, hh.position.z - z) < r) { hh.parent.remove(hh); const i = D.colliders.indexOf(hh.userData.col); if (i >= 0) D.colliders.splice(i, 1); } } },
      wallGap(a0, half) { if (off) return; game.world.vg.traverse(o => { if (!o.isInstancedMesh || o.count < 30) return; const m = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.decompose(p, q, s); let da = Math.atan2(p.x, p.z) - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < half) { s.set(0, 0, 0); m.compose(p, q, s); o.setMatrixAt(i, m); } } o.instanceMatrix.needsUpdate = true; }); },
      cutAt(x, z, r) { x += ox; z += oz; const v = new T.Vector3(); game.world.vg.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; o.getWorldPosition(v); if (Math.hypot(v.x - x, v.z - z) < r) o.visible = false; });
        for (let i = D.colliders.length - 1; i >= 0; i--) { const c = D.colliders[i]; const cx = c.x !== undefined ? c.x : c[0], cz = c.z !== undefined ? c.z : c[1]; if (Math.hypot(cx - x, cz - z) < r) D.colliders.splice(i, 1); } },
      hideLandmark(name) { if (off) return; game.world.vg.traverse(o => { if (o.name === name) o.visible = false; }); } };
    this.spots = Object.assign({}, def.build(off ? kit(ox, oz) : K, this.ctx) || {}); for (const [k, v] of Object.entries(def.spots || {})) this.spots[k] = v;
    mergeStatic(this.root, this.hi); if (!off) this.root.add(this.dyn); else shiftDef(def, this.spots, ox, oz); this.brk = this.root.userData.brks || []; // v1.118.3: what the Full Beast can smash (game/smash.js)
    this.npcs = []; for (const n of [def.kage, ...(def.npcs || [])]) this.addNpc(n);
    this.foes = (def.foes || []).map((f, i) => ({ ...f, slot: i, e: null, t: i * 0.4 })); this.elites = (def.elites || []).map(f => ({ ...f, e: null, t: 2 }));
    this.courses = {}; for (const [cid, c] of Object.entries(def.courses || {})) this.courses[cid] = { ...c, id: cid, rings: c.pts.map((pt, i) => this.ringMesh(pt, i === 0)) };
    this.run = null; this.wave = null; this.spar = null; this.picks = []; this.tick = 0; this.trk = null; this.visitT = 0;
    if (game.profile) this.onPlayer();
  }
  get p() { return this.g.profile; }
  st() { const p = this.p; if (!p) return null; if (!p.vx || typeof p.vx !== 'object') p.vx = {}; const v = p.vx; v.q = v.q || {}; v.best = v.best || {}; v.paid = v.paid || {}; return v; }
  onPlayer() { this.st(); this.buildPicks(); this.refreshMarks(); }
  addNpc(n) {
    const def = { id: n.id, name: n.name, role: 'vx', at: n.at, ap: n.ap, lines: n.lines.slice(), tagText: n.tag || n.name, tagColor: n.kage ? '#ffd27a' : '#f3e3c0', scale: n.scale };
    const npc = new D.NPC(this.g, def, this.hi); npc.vxDef = n; npc.vxExtra = () => this.dialogFor(npc); if (n.face !== undefined) npc.yaw = n.face; this.g.npcs.push(npc); this.npcs.push(npc); return npc;
  }
  npc(id) { return this.npcs.find(n => n.def.id === id); }
  // ---- quests ----
  quests() { return this.def.quests || []; }
  qst(q) { const v = this.st(); return v && v.q[q.id]; }
  status(q) { const p = this.p, s = this.qst(q); if (s && s.done) return 'done'; if (s) return 'active';
    if ((q.req || []).some(r => !(this.st().q[r] && this.st().q[r].done))) return 'locked'; if (q.minLevel && p.level < q.minLevel) return 'locked';
    if (q.reqRank && D.S.rankIndex(D.S.rankOf(p)) < D.S.rankIndex(q.reqRank)) return 'locked'; return 'available'; }
  lockText(q) { const p = this.p; const r = (q.req || []).find(r => !(this.st().q[r] && this.st().q[r].done)); if (r) { const rq = this.quests().find(x => x.id === r); return `Finish “${rq ? rq.name : r}” first`; } if (q.minLevel && p.level < q.minLevel) return `Requires level ${q.minLevel}`; if (q.reqRank) return `Requires ${q.reqRank} rank`; return ''; }
  step(q) { const s = this.qst(q); return s && !s.done ? q.steps[s.s] : null; }
  need(stp) { return stp.n || (stp.t === 'waves' ? stp.waves.length : 1); }
  active() { return this.quests().filter(q => this.status(q) === 'active'); }
  startQuest(q) { if (this.status(q) !== 'available') return; const v = this.st(); v.q[q.id] = { s: 0, n: 0 }; v.track = q.id; D.sfx.ui(); D.bus.emit('toast', { text: `📜 Questline started: ${q.name}`, kind: 'good' }); this.enterStep(q); this.save(); }
  cancelQuest(q) { if (typeof q === 'string') q = this.quests().find(x => x.id === q); const v = this.st(); if (!q || !v || !v.q[q.id] || v.q[q.id].done) return false; // v1.122.1 cancel quest (Trae): works even mid-spar; progress resets, start it again from the giver
    if (this.spar && this.spar.q === q) { const s = this.spar; this.spar = null; this.despawn(s.e); s.npc.home.copy(s.home); s.npc.pos.copy(s.pos); }
    const stp = this.step(q); if (stp && stp.t === 'course' && this.run && this.run.c && this.run.c.id === stp.course) this.run = null;
    delete v.q[q.id]; if (v.track === q.id) v.track = null; if (this.wave && this.wave.q === q) this.endWave();
    this.picks = this.picks.filter(pk => { if (pk.q === q) { pk.alive = false; if (pk.mesh && pk.mesh.parent) pk.mesh.parent.remove(pk.mesh); return false; } return true; });
    D.sfx.ui(); D.bus.emit('toast', { text: `✖ Quest cancelled: ${q.name} (talk to ${this.nameOf(q.giver)} to start it again)` }); this.refreshMarks(); this.save(); if (this.trk && this.trk.parentNode) this.trk.remove(); this.trk = null; return true; }
  advance(q, by = 1) {
    const s = this.qst(q); if (!s || s.done) return; const stp = q.steps[s.s]; s.n += by;
    if (s.n < this.need(stp)) { this.refreshMarks(); return; }
    s.s++; s.n = 0;
    if (s.s >= q.steps.length) return this.finish(q);
    const nx = q.steps[s.s]; D.bus.emit('toast', { text: `📜 ${q.name}: ${this.objText(q, nx)}`, kind: 'good' }); D.sfx.coin(); this.enterStep(q); this.save();
  }
  finish(q) { const v = this.st(); const s = v.q[q.id]; s.done = 1; s.at = Date.now(); if (v.track === q.id) v.track = null; this.save(); // mark first, then pay
    if (v.paid[q.id]) return; v.paid[q.id] = 1; const p = this.p, r = q.reward || {}; if (r.ryo) { p.ryo += r.ryo; D.bus.emit('ryo'); }
    for (const [it, n] of Object.entries(r.items || {})) D.S.addItem(p, it, n);
    const got = Object.entries(r.items || {}).map(([it, n]) => `${D.ITEMS[it] ? D.ITEMS[it].name : it}${n > 1 ? ' ×' + n : ''}`);
    D.bus.emit('toast', { text: `✅ Questline complete: ${q.name}${r.ryo ? ` · +${r.ryo} ryo` : ''}${got.length ? ' · ' + got.join(', ') : ''}`, kind: 'loot' }); D.sfx.levelup();
    if (this.onQuestDone) this.onQuestDone(q); if (r.xp) D.S.addXp(p, r.xp, 'mission'); this.save(); this.refreshMarks(); }
  enterStep(q) { const stp = this.step(q); if (!stp) return; if (stp.t === 'pickup') this.buildPicks(); if (stp.t === 'collect') this.checkCollect(); this.refreshMarks(); }
  objText(q, stp = this.step(q)) { if (!stp) return ''; const s = this.qst(q); const n = s ? s.n : 0; const N = this.need(stp);
    if (stp.text) return stp.text + (N > 1 ? ` (${n}/${N})` : '');
    if (stp.t === 'talk') return `Talk to ${this.nameOf(stp.npc)}`; if (stp.t === 'visit') return `Go to ${stp.place || stp.at}`; if (stp.t === 'kill') return `Defeat ${stp.what || 'enemies'} (${n}/${N})`;
    if (stp.t === 'collect') return `Bring ${N} ${D.ITEMS[stp.item] ? D.ITEMS[stp.item].name : stp.item} to ${this.nameOf(stp.npc)} (${Math.min(N, D.S.invCount(this.p, stp.item))}/${N})`;
    if (stp.t === 'course') return `Finish the ${this.courses[stp.course] ? this.courses[stp.course].name : 'course'} in under ${this.courses[stp.course] ? this.courses[stp.course].time : '?'} s`;
    if (stp.t === 'pickup') return `${stp.what || 'Pick up items'} (${n}/${N})`; if (stp.t === 'waves') return `Hold ${stp.place || 'the ground'}: wave ${Math.min(N, n + 1)}/${N}`; if (stp.t === 'spar') return `Spar with ${this.nameOf(this.def.kage.id)} (talk to start)`; return '';
  }
  nameOf(id) { const n = [this.def.kage, ...(this.def.npcs || [])].find(x => x.id === id); return n ? n.name : id; }
  save() { try { D.S.save(this.p); } catch (e) {} }
  // ---- talking ----
  onTalk(npc) { const p = this.p; if (!p || !npc.vxDef) { return; }
    npc.def.lines = npc.vxDef.lines.slice(); npc.lineIdx = 0;
    for (const q of this.active()) { const stp = this.step(q); if (!stp) continue;
      if (stp.t === 'talk' && stp.npc === npc.def.id) { npc.def.lines = (stp.say || npc.vxDef.lines).slice(); this.advance(q); return; }
      if (stp.t === 'collect' && stp.npc === npc.def.id) { const have = D.S.invCount(p, stp.item); const N = this.need(stp);
        if (have >= N) { D.S.removeItem(p, stp.item, N); npc.def.lines = (stp.say || ['Perfect. That is exactly what I needed.']).slice(); const s = this.qst(q); s.n = N - 1; this.advance(q); return; }
        npc.def.lines = [stp.ask || `Bring me ${N} ${D.ITEMS[stp.item] ? D.ITEMS[stp.item].name : stp.item}. You have ${have}.`]; return; }
      if (stp.t === 'spar' && npc.def.id === this.def.kage.id) { npc.def.lines = (this.def.kage.sparAsk || ['Ready when you are.']).slice(); return; } }
    const offer = this.quests().find(q => q.giver === npc.def.id && this.status(q) === 'available'); if (offer && offer.offer) npc.def.lines = offer.offer.slice();
    const rl = rogueLine(this, npc); if (rl) npc.def.lines = [rl, ...npc.def.lines]; // v1.120.8: villagers and guards react to a rogue
  }
  dialogFor(npc) { const p = this.p; const b = []; const btn = (txt, fn, id) => D.h('button', { class: 'btn small primary', 'data-vx': id, onclick: () => { D.sfx.ui(); const app = window.SL; if (app.hud) app.hud.closeDialog(); fn(); } }, txt);
    for (const [sid, sh] of Object.entries(this.def.shops || {})) if (sh.keeper === npc.def.id) b.push(btn('🛒 ' + sh.name, () => this.openShop(sid), 'shop-' + sid));
    for (const q of this.quests()) if (q.giver === npc.def.id && this.status(q) === 'available') b.push(btn('📜 Start: ' + q.name, () => this.startQuest(q), 'q-' + q.id));
    for (const q of this.active()) { const stp = this.step(q); if (stp && stp.t === 'spar' && npc.def.id === this.def.kage.id && !this.spar) b.push(btn('⚔ Begin the spar', () => this.startSpar(q), 'spar')); }
    if (this.vid === 'leaf' && npc.def.id === this.def.kage.id && D.S.rebirth) b.push(btn('🔄 Rebirth', () => this.openRebirth(), 'rebirth')); // v1.122 rebirth at the Hokage
    return b; }
  // ---- shops ----
  openShop(sid) { const sh = this.def.shops[sid]; const app = window.SL, p = this.p; if (!sh || !p) return; app.menuOpen = true; app.input.enabled = false; app.input.releaseLock();
    const home = p.village === this.vid && !p.rogue; const body = D.h('div'); // v1.120.8: rogues lose the home discount
    const draw = () => { D.clear(body); body.append(D.h('div', { class: 'vxShopHead' }, D.h('b', {}, `${p.ryo.toLocaleString()} ryo`), D.h('i', {}, `“${sh.line}”`), home ? D.h('span', { class: 'vxDisc' }, '🏠 Home village: 10% off') : null));
      const g = D.h('div', { class: 'grid' });
      for (const e of sh.stock) { const it = D.ITEMS[e.item]; if (!it) continue; const r = D.RARITY[it.rarity] || D.RARITY.common; const price = Math.round(e.price * (home ? 0.9 : 1)); const owned = it.kind === 'equip' && p.inventory[e.item]; const have = p.inventory[e.item] || 0;
        g.append(D.h('div', { class: 'tile shopTile' + (owned ? ' owned' : ''), style: { borderColor: r.color + '88' } }, D.h('div', { class: 't' }, D.h('span', { class: 'shIc' }, it.icon), D.h('span', { style: { color: r.color } }, it.name + (e.qty > 1 ? ` ×${e.qty}` : '')), D.h('span', { class: 'pill' }, `${price} ryo`)),
          D.h('p', { class: 'muted', style: { fontSize: '.78rem', margin: '.2rem 0' } }, it.desc),
          D.h('div', { class: 'row' }, have && !owned ? D.h('span', { class: 'muted' }, `You have ${have}`) : null, D.h('button', { class: 'btn small primary', 'data-vxbuy': e.item, disabled: owned || p.ryo < price, onclick: () => { const res = D.S.buy(p, { item: e.item, qty: e.qty || 1, price }); if (res.ok) { D.sfx.coin(); D.bus.emit('toast', { text: `Bought ${it.name}`, kind: 'good' }); this.save(); } else { D.sfx.error(); D.bus.emit('toast', { text: res.why, kind: 'warn' }); } draw(); } }, owned ? 'Owned' : 'Buy')))); }
      body.append(g); };
    draw(); D.modal('vxShop', sh.name, body, { onClose: () => app.closeMenu() }); }
  // ---- v1.122 rebirth (Trae: talk to the Hokage at his office) ----
  openRebirth() { const app = window.SL, p = this.p, S = D.S; if (!p || !S.rebirth) return; app.menuOpen = true; app.input.enabled = false; app.input.releaseLock();
    const body = D.h('div', { class: 'vxReb' }); let arm = null;
    const draw = (done) => { D.clear(body); const cur = S.rebLabel(p.reb), nx = S.rebLabel((p.reb | 0) + 1), cost = S.rebCost(p), MAXL = S.STAT_CAPS.level, atMax = p.level >= MAXL;
      const ladder = D.h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px', margin: '.4rem 0' } }, ...['F', 'D3', 'D2', 'D1', 'C', 'B', 'A', 'MAX', 'MAX 2', 'MAX 3', '…'].map((r, i) => D.h('span', { class: 'pill', style: { opacity: i < 11 && (i === 10 ? (p.reb | 0) >= 10 : i <= (p.reb | 0)) ? 1 : 0.45, background: S.rebLabel(p.reb) === r ? '#ffb02e' : '', color: S.rebLabel(p.reb) === r ? '#221' : '' } }, r)));
      body.append(
        D.h('p', {}, D.h('i', {}, done ? `“${done}”` : '“Every shinobi reaches a wall. Few have the nerve to start over and climb it again, stronger.”'), ' — Hokage Enju Haruto'),
        D.h('div', { class: 'vxShopHead' }, D.h('b', { 'data-rebrank': cur }, `Rebirth rank: ${cur}`), D.h('span', {}, `Level ${p.level} / ${MAXL}`), D.h('span', {}, `${p.ryo.toLocaleString()} ryo`)), ladder,
        D.h('p', { class: 'muted', style: { fontSize: '.85rem' } }, `Rebirth to ${nx}: your level and XP go back to 1. You keep your clan, jutsu, items, stats and ryo, and get +${S.REB_POINTS} stat points.`),
        D.h('div', { class: 'row', style: { gap: '8px', flexWrap: 'wrap' } },
          D.h('button', { class: 'btn primary', 'data-reb': 'level', disabled: !atMax, onclick: () => go('level') }, arm === 'level' ? '⚠ Tap again to rebirth' : atMax ? `🔄 Rebirth (free at Lv ${MAXL})` : `🔒 Reach Lv ${MAXL}`),
          D.h('button', { class: 'btn', 'data-reb': 'ryo', disabled: p.ryo < cost, onclick: () => go('ryo') }, arm === 'ryo' ? `⚠ Tap again: pay ${cost.toLocaleString()} ryo` : `💰 Pay ${cost.toLocaleString()} ryo`)));
    };
    const go = (how) => { if (arm !== how) { arm = how; D.sfx.ui(); return draw(); } arm = null; const r = S.rebirth(p, how);
      if (!r.ok) { D.sfx.error(); D.bus.emit('toast', { text: r.why, kind: 'warn' }); return draw(); }
      D.sfx.coin(); try { this.g.player && this.g.player.refreshStats(false); } catch (e) {} this.save();
      D.bus.emit('toast', { text: `🔄 Reborn! Rank ${r.from} → ${r.to} · +${S.REB_POINTS} stat points`, kind: 'good' }); draw(`Rank ${r.to}. Go on, show me what you do with a fresh start.`); };
    draw(); D.modal('vxReb', '🔄 Rebirth · Hokage Office', body, { onClose: () => app.closeMenu() }); }
  // ---- items ----
  useItem(id) { const p = this.p, pl = this.g.player, it = D.ITEMS[id]; if (!p || !pl || pl.dead || !it || !it.use || !D.S.invCount(p, id)) return false; const u = it.use; const fx = [];
    if (u.hp) { pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * u.hp); fx.push('health'); } if (u.ck) { pl.chakra = Math.min(pl.maxChakra, pl.chakra + pl.maxChakra * u.ck); fx.push('chakra'); } if (u.st) { pl.stamina = pl.maxStamina; fx.push('stamina'); }
    if (u.buff) { const [k, pct, sec] = u.buff; p.vbuff = p.vbuff || {}; p.vbuff[k] = { pct, until: Date.now() + sec * 1000 }; pl.refreshStats(false); this.buffT = Math.max(this.buffT || 0, sec + 0.2); }
    if (u.blast || u.stun) { const r = u.blast || u.stun; let n = 0; for (const e of this.g.enemies) { if (e.dead || e.isDummy || e.team !== 'enemy') continue; if (Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z) > r) continue; D.applyHit(this.g, e, { dmg: u.dmg || 20, from: pl, kind: 'jutsu', stun: u.stun ? 2 : 0, knock: u.blast ? 6 : 0 }); n++; }
      if (this.g.fx && this.g.fx.explode) this.g.fx.explode(pl.pos.clone().setY(pl.pos.y + 0.5), u.stun ? 0x9ad8ff : 0xff8a3a, r); else if (this.g.fx && this.g.fx.chakra) this.g.fx.chakra(pl.pos.clone(), u.stun ? 0x9ad8ff : 0xff8a3a); this.g.shake(0.4); fx.push(n ? `hit ${n}` : 'no one in range'); }
    if (u.veil) { let n = 0; for (const e of this.g.enemies) { if (e.dead || e.isDummy) continue; if (Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z) > u.veil) continue; if (e.aggro) n++; e.aggro = false; e.distracted = 4; } fx.push(n ? `${n} lost track of you` : 'veiled'); }
    D.S.removeItem(p, id, 1); D.sfx.heal(); D.bus.emit('toast', { text: `${it.icon} ${it.name}: ${fx.join(', ')}`, kind: 'good' }); return true; }
  // ---- interactables ----
  interactTarget(pl, bd) { let best = null; const near = (x, z, r) => { const d = Math.hypot(pl.pos.x - x, pl.pos.z - z); if (d < r && d < bd) { bd = d; return true; } return false; };
    for (const it of this.def.inter || []) { const at = this.spots[it.at] || it.at; if ((!it.when || it.when(this)) && near(at[0], at[1], it.r || 2.6)) best = { vx: true, type: 'vx', label: it.label, act: () => this.doInter(it) }; }
    for (const pk of this.picks) if (pk.alive && near(pk.x, pk.z, 2.4)) best = { vx: true, type: 'vx', label: pk.label, act: () => this.pickUp(pk) };
    return best; }
  interact(t) { if (t.act) t.act(); return t; }
  doInter(it) { if (it.shop) return this.openShop(it.shop); if (it.fn) it.fn(this, K, D); }
  buildPicks() { for (const pk of this.picks) if (pk.mesh.parent) pk.mesh.parent.remove(pk.mesh); this.picks = []; if (!this.p) return;
    for (const q of this.active()) { const stp = this.step(q); if (!stp || stp.t !== 'pickup') continue; const s = this.qst(q); const got = s.got || (s.got = []);
      stp.pts.forEach((pt, i) => { if (got.includes(i)) return; const m = K.G(this.dyn, pt[0], pt[1]); const c = K.mat(0xffe27a, { emissive: 0x8a6a1a }); K.mesh(new D.T3.OctahedronGeometry(0.3, 0), c, m, 0, 0.6).userData.keep = true; K.mesh(new D.T3.RingGeometry(0.5, 0.65, 18), D.basic(0xffd27a, { transparent: true, opacity: 0.7, side: D.T3.DoubleSide }), m, 0, 0.05).rotation.x = -Math.PI / 2;
        this.picks.push({ q, i, x: pt[0], z: pt[1], mesh: m, alive: true, label: stp.label || 'Pick up' }); }); } }
  pickUp(pk) { const s = this.qst(pk.q); if (!s || s.done) return; pk.alive = false; pk.mesh.visible = false; (s.got = s.got || []).push(pk.i); D.sfx.pickup(); this.advance(pk.q); }
  ringMesh(pt, start) { const g = K.G(this.dyn, pt[0], pt[1]); const c = start ? 0x6fdc8c : 0xffd27a; const m = new D.T3.Mesh(new D.T3.TorusGeometry(1.7, 0.1, 6, 28), D.basic(c, { transparent: true, opacity: 0.85 })); m.position.y = 1.8; g.add(m); g.userData.r = m; return g; }
  // ---- per frame ----
  update(dt) { const pl = this.g.player, p = this.p; if (!pl || !p) return; this.tick += dt; const t = performance.now() / 1000;
    for (const pk of this.picks) if (pk.alive) pk.mesh.children[0].rotation.y = t * 2;
    for (const c of Object.values(this.courses)) c.rings.forEach((g, i) => { const r = g.userData.r; r.rotation.y = t * 0.8; const on = this.run && this.run.c === c ? i === this.run.i : i === 0; r.material.opacity = on ? 0.95 : 0.25; r.scale.setScalar(on ? 1 + Math.sin(t * 5) * 0.05 : 0.9); });
    this.updRun(dt, pl); this.updWave(dt, pl); this.updSpar(dt, pl); this.updFoes(dt, pl);
    if (p.rogue && this.vid === p.village && !this.rgWarn && Math.hypot(pl.pos.x - (this.off ? this.off[0] : 0), pl.pos.z - (this.off ? this.off[1] : 0)) < D.VILLAGE_R + 6) { this.rgWarn = 1; D.bus.emit('toast', { text: `⚠ The ${D.VILLAGES[this.vid].name} guards spot your slashed band. They are watching you, rogue.`, kind: 'warn' }); } // v1.120.8
    if (this.buffT > 0) { this.buffT -= dt; if (this.buffT <= 0) { pl.refreshStats(false); D.bus.emit('toast', { text: 'Your item buff wore off', quiet: true }); } }
    this.visitT -= dt; if (this.visitT <= 0) { this.visitT = 0.3; this.checkVisits(pl); this.checkCollect(); if (!this.quiet) this.drawTrack(); }
  }
  checkVisits(pl) { const p = this.p; for (const [k, at] of Object.entries(this.spots)) { if (!Array.isArray(at)) continue; const d = Math.hypot(pl.pos.x - at[0], pl.pos.z - at[1]); if (d > (this.def.visitR || 5)) continue;
      const v = this.st(); v.seen = v.seen || {}; const key = this.vid + ':' + k; if (!v.seen[key]) v.seen[key] = 1; D.S.bump(p, 'visit', key);
      for (const q of this.active()) { const stp = this.step(q); if (stp && stp.t === 'visit' && stp.at === k) this.advance(q); } } }
  checkCollect() { } // collect steps hand items in to an NPC (onTalk)
  // courses
  updRun(dt, pl) { if (!this.run) { for (const c of Object.values(this.courses)) { const s = c.pts[0]; const dd = Math.hypot(pl.pos.x - s[0], pl.pos.z - s[1]); if (this.runCd === c.id) { if (dd > 3.5) this.runCd = null; continue; } if (dd < 2.2) { this.run = { c, i: 1, t: 0 }; D.sfx.ui(); D.bus.emit('toast', { text: `🏁 ${c.name}: go! Beat ${c.time} s`, kind: 'good' }); } } return; }
    const r = this.run; r.t += dt; const nx = r.c.pts[r.i]; if (Math.hypot(pl.pos.x - nx[0], pl.pos.z - nx[1]) < 2.6) { r.i++; D.sfx.coin(); if (r.i >= r.c.pts.length) return this.endRun(true); }
    if (pl.dead || r.t > r.c.time + 20) this.endRun(false); }
  endRun(done) { const r = this.run; this.run = null; this.runCd = r.c.id; /* step out of the start ring to run again */ if (!done) { D.bus.emit('toast', { text: `${r.c.name}: run abandoned`, kind: 'warn' }); return; } const v = this.st(); const best = v.best[r.c.id]; const pb = !best || r.t < best; if (pb) v.best[r.c.id] = Math.round(r.t * 10) / 10;
    if (r.t <= r.c.time) { D.bus.emit('toast', { text: `🏁 ${r.c.name}: ${fmtT(r.t)}${pb ? ' · new best!' : ''}`, kind: 'good' }); D.sfx.levelup(); D.S.bump(this.p, 'course', this.vid + ':' + r.c.id); for (const q of this.active()) { const stp = this.step(q); if (stp && stp.t === 'course' && stp.course === r.c.id) this.advance(q); } }
    else D.bus.emit('toast', { text: `${r.c.name}: ${fmtT(r.t)}, too slow (beat ${r.c.time} s). Try again from the green ring.`, kind: 'warn' }); this.save(); }
  // enemies
  mkFoe(f, at, lv, o = {}) { const T = D.T3; const e = new D.Enemy(this.g, { kind: 'rogue', home: new T.Vector3(at[0], 0, at[1]), level: lv, outline: this.hi }); e.adminSpawn = true; e.vxKind = f.kind || null; e.name = f.name;
    if (f.ap) this.reskin(e, f.ap, f.scale); else if (f.scale) e.model.root.scale.setScalar(f.scale);
    e.maxHp = e.hp = Math.round(e.maxHp * (f.hp || 1)); e.dmg *= f.dmg || 1; if (f.speed) e.speed *= f.speed;
    if (e.tag) e.tag.parent && e.tag.parent.remove(e.tag); e.tag = D.textSprite(o.tag || `${f.name} · Lv ${lv}`, { color: o.color || f.color || '#ffb0a0', size: 30 }); e.tag.position.y = 2.35; e.model.root.add(e.tag); Object.assign(e, o.extra || {}); this.g.enemies.push(e); return e; }
  reskin(e, ap, scale) { const old = e.model; const nm = D.buildCharacter(ap, { outline: this.hi, npc: true }); this.g.scene.remove(old.root); e.model = nm; this.g.scene.add(nm.root); if (e.hpBar) { old.root.remove(e.hpBar.bg); nm.root.add(e.hpBar.bg); } if (scale) nm.root.scale.setScalar(scale); }
  despawn(e) { if (!e || e.dead) return; e.dead = true; e.deadT = 99; e.remove(); }
  updFoes(dt, pl) { for (const f of [...this.foes, ...this.elites]) { if (f.e && !f.e.dead) continue; if (f.e && f.e.dead) { f.e = null; f.t = Math.max(8, (f.respawn || 45) / 3); } /* C11 (Trae 9:58): village foes respawn 3x faster, 8 s floor; the 26 m keep-away below stays */ f.t -= dt; if (f.t > 0) continue; if (Math.hypot(pl.pos.x - f.at[0], pl.pos.z - f.at[1]) < 26) { f.t = 4; continue; }
      f.e = this.mkFoe(f, f.at, f.lv, f.elite ? { tag: `★ ${f.name} · Lv ${f.lv}`, color: '#ff8a5a', extra: { vxElite: f } } : {}); } }
  onKill(e) { const p = this.p; if (!p) return false;
    if (e.vxSpar) { this.sparEnd(true); return true; }
    if (e.vxKind) D.S.bump(p, 'kill', e.vxKind);
    for (const q of this.active()) { const stp = this.step(q); if (stp && stp.t === 'kill' && (stp.kind === e.vxKind || (stp.kind === 'rogue' && !e.isBoss && !e.isDummy) || (stp.kind === 'boss' && e.isBoss))) this.advance(q); }
    if (e.vxElite) { const f = e.vxElite; const r = f.reward || { ryo: 180, xp: 300 }; p.ryo += r.ryo; D.bus.emit('ryo'); D.S.addXp(p, r.xp, 'boss'); for (const [it, n] of Object.entries(r.items || {})) D.S.addItem(p, it, n);
      D.bus.emit('toast', { text: `★ ${f.name} defeated · +${r.ryo} ryo${r.items ? ' · ' + Object.keys(r.items).map(k => D.ITEMS[k] ? D.ITEMS[k].name : k).join(', ') : ''}`, kind: 'loot' }); D.S.onKill(p, 'rogue'); D.sfx.coin(); return true; }
    if (e.vxWave) { e.adminSpawn = true; return false; } return false; }
  // waves
  updWave(dt, pl) { const q = this.active().find(q => { const s = this.step(q); return s && s.t === 'waves'; }); if (!q) { if (this.wave) this.endWave(); return; }
    const stp = this.step(q); const at = this.spots[stp.at] || stp.at; const d = Math.hypot(pl.pos.x - at[0], pl.pos.z - at[1]);
    if (!this.wave) { if (d < 22 && !pl.dead) { this.wave = { q, stp, es: [], gap: 0 }; this.spawnWave(); } return; }
    const w = this.wave; if (w.stp !== stp) { this.wave = null; return; }
    if (pl.dead || d > 70) { D.bus.emit('toast', { text: 'You left the fight. The enemies pull back.', kind: 'warn' }); this.endWave(); return; }
    if (w.es.length && w.es.every(e => e.dead)) { w.es = []; w.gap = 1.8; this.advance(q); return; }
    if (!w.es.length) { w.gap -= dt; if (w.gap <= 0) this.spawnWave(); } }
  spawnWave() { const w = this.wave, stp = w.stp; const i = this.qst(w.q).n; const at = this.spots[stp.at] || stp.at; const n = stp.waves[i] || 3; const lv = (stp.lv || [])[i] || 8; w.es = [];
    D.bus.emit('toast', { text: `⚔ Wave ${i + 1}/${stp.waves.length}: ${n} × ${stp.foe.name}`, kind: 'warn' }); if (D.sfx.boss) D.sfx.boss();
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + i; const e = this.mkFoe(stp.foe, [at[0] + Math.cos(a) * 9, at[1] + Math.sin(a) * 9], lv, { extra: { vxWave: true } }); e.aggro = true; w.es.push(e); } }
  endWave() { if (this.wave) for (const e of this.wave.es) if (!e.dead) this.despawn(e); this.wave = null; }
  // kage spar
  startSpar(q) { const k = this.def.kage, sp = k.spar; const npc = this.npc(k.id); const pl = this.g.player; if (!npc || this.spar || !pl) return; const at = [npc.pos.x, npc.pos.z]; // the kage steps out right where you stand
    const e = this.mkFoe({ name: k.name, ap: k.ap, scale: k.scale, hp: sp.hp, dmg: sp.dmg, speed: 1.1 }, at, sp.lv, { tag: `⚔ SPAR · ${k.name}`, color: '#ffd27a', extra: { vxSpar: true } }); e.aggro = true;
    this.spar = { q, e, npc, at, home: npc.home.clone(), pos: npc.pos.clone() }; npc.home.set(0, 0, -400); npc.pos.set(0, -50, -400);
    D.bus.emit('toast', { text: `⚔ ${k.name}: "${(k.sparStart || 'Show me what you have.')}" (the spar ends when either of you is down to a quarter health)`, kind: 'warn' }); D.sfx.boss && D.sfx.boss(); }
  updSpar(dt, pl) { const s = this.spar; if (!s) return; if (s.e.hp <= s.e.maxHp * 0.25 && !s.e.dead) return this.sparEnd(true); if (pl.dead || pl.hp <= pl.maxHp * 0.12) return this.sparEnd(false); if (Math.hypot(pl.pos.x - s.at[0], pl.pos.z - s.at[1]) > 45) this.sparEnd(false, true); }
  sparEnd(won, left) { const s = this.spar; if (!s) return; this.spar = null; this.despawn(s.e); s.npc.home.copy(s.home); s.npc.pos.copy(s.pos); const k = this.def.kage;
    if (won) { D.bus.emit('toast', { text: `🏆 ${k.name} yields: "${k.sparWin || 'Well fought.'}"`, kind: 'good' }); D.sfx.levelup(); this.advance(s.q); }
    else { const pl = this.g.player; if (pl && !pl.dead) pl.hp = Math.max(pl.hp, pl.maxHp * 0.3); D.bus.emit('toast', { text: left ? 'You walked away from the spar.' : `${k.name}: "${k.sparLose || 'Not yet. Come back stronger.'}"`, kind: 'warn' }); } }
  // ---- markers, tracker, map ----
  refreshMarks() { if (!this.p) return; for (const n of this.npcs) { let m = this.quests().some(q => q.giver === n.def.id && this.status(q) === 'available');
      for (const q of this.active()) { const stp = this.step(q); if (stp && (stp.npc === n.def.id || (stp.t === 'spar' && n.def.id === this.def.kage.id))) m = true; }
      n.vxMark = m; } }
  // 1.2 waypoint target for the tracked quest step (read by the main bundle's waypoint arrow)
  wayTarget() { const q = this.p && this.tracked(); const s = q && this.step(q); if (!s) return null; const pl = this.g.player; let at = null;
    const npcAt = (id) => { const n = this.npc(id); return n ? [n.pos.x, n.pos.z, 2.9 * (n.vxDef && n.vxDef.scale || 1)] : null; };
    if (s.t === 'talk' || s.t === 'collect') at = npcAt(s.npc); else if (s.t === 'spar') at = npcAt(this.def.kage.id);
    else if (s.t === 'visit' || s.t === 'waves') { const a = this.spots[s.at]; at = a ? [a[0], a[1], 1.2] : null; }
    else if (s.t === 'pickup') { let bd = 1e9; for (const pk of this.picks) if (pk.alive) { const d = pl ? Math.hypot(pk.x - pl.pos.x, pk.z - pl.pos.z) : 0; if (d < bd) { bd = d; at = [pk.x, pk.z, 1.4]; } } }
    else if (s.t === 'course') { const c = this.courses[s.course]; if (c) { const i = this.run && this.run.c === c ? this.run.i : 0; const pt = c.pts[Math.min(i, c.pts.length - 1)]; at = [pt[0], pt[1], 2.2]; } }
    return at ? { x: at[0], z: at[1], y: at[2], label: q.name, step: s.t } : null; }
  tracked() { const v = this.st(); const a = this.active(); return a.find(q => q.id === v.track) || a[0] || null; }
  drawTrack() { const tr = document.querySelector('.hudTR .tracker'); if (!tr) return; const q = this.tracked(); const txt = q ? this.objText(q) : ''; const runTxt = this.run ? `🏁 ${this.run.c.name} ${fmtT(this.run.t)} / ${this.run.c.time}s · ring ${this.run.i}/${this.run.c.pts.length - 1}` : '';
    const key = (q ? q.id + txt : '') + runTxt; if (this.trk && tr.contains(this.trk) && this.trk.dataset.k === key) return; if (this.trk && this.trk.parentNode) this.trk.remove(); this.trk = null; if (!q && !runTxt) return;
    this.trk = D.h('span', { class: 'vxQ', 'data-k': key }, q ? D.h('b', {}, '📜 ' + q.name) : null, q ? D.h('span', {}, txt) : null, q ? D.h('button', { class: 'vxQx', title: 'Cancel this quest', 'data-vxqx': q.id, style: { marginLeft: '6px', background: 'rgba(160,30,30,.85)', color: '#fff', border: 0, borderRadius: '6px', padding: '1px 6px', cursor: 'pointer', pointerEvents: 'auto' }, onclick: (e) => { e.stopPropagation(); this.cancelQuest(q); } }, '✖') : null, runTxt ? D.h('span', { class: 'vxT' }, runTxt) : null); tr.append(this.trk); }
  pins() { const out = []; const k = this.def.kage; out.push({ x: k.at[0], z: k.at[1], c: '#ffd27a', t: k.title || 'Kage' }); for (const sh of Object.values(this.def.shops || {})) { const n = this.def.npcs.find(x => x.id === sh.keeper); if (n) out.push({ x: n.at[0], z: n.at[1], c: '#ff9ab0', t: sh.short || sh.name }); }
    for (const d of this.def.districts || []) out.push({ x: d.at[0], z: d.at[1], c: '#9ad8ff', t: d.name, r: 7 }); return out; }
  // ---- Village tab ----
  renderPanel(app, el, refresh) { const p = this.p, def = this.def, k = def.kage, home = p.village === this.vid && !p.rogue; const V = D.VILLAGES[this.vid]; const h = D.h;
    const hero = h('div', { class: 'vxHero', 'data-k': def.kanji || '' }, h('h3', {}, V.full), h('div', { class: 'vxSub' }, def.tagline || ''),
      h('div', { class: 'vxTags' }, h('span', { class: 'vxTag' + (home ? ' home' : '') }, home ? '🏠 Your home village' : p.rogue ? `🗡 Rogue · left the ${D.VILLAGES[p.village].name}` : `Visiting · home: ${D.VILLAGES[p.village].name}`), h('span', { class: 'vxTag' }, '🏯 ' + def.landmark), ...(def.districts || []).map(d => h('span', { class: 'vxTag' }, '🧭 ' + d.name)), home ? h('span', { class: 'vxTag' }, '🛒 10% off in shops here') : null));
    const kc = h('div', { class: 'vxCard', style: { '--vc': '#e9c46a' } }, h('h4', {}, `👑 ${k.name}`), h('p', {}, k.bio || ''), h('p', { class: 'muted' }, `Find ${k.pronoun || 'them'} ${k.where || 'in front of the leader\u2019s tower'}.`));
    const qs = h('div', { class: 'vxGrid' }); for (const q of this.quests()) { const st = this.status(q), s = this.qst(q); const pct = st === 'done' ? 100 : s ? Math.round(s.s / q.steps.length * 100) : 0;
      qs.append(h('div', { class: 'vxCard', 'data-vxq': q.id, style: { '--vc': st === 'done' ? '#6fdc8c' : st === 'active' ? '#e9c46a' : st === 'locked' ? '#5a5248' : '#c8323c' } }, h('div', { class: 'vxSt ' + (st === 'done' ? 'done' : st === 'active' ? 'on' : st === 'locked' ? 'lock' : '') }, st === 'done' ? '✔ Complete' : st === 'active' ? `In progress · step ${s.s + 1}/${q.steps.length}` : st === 'locked' ? '🔒 ' + this.lockText(q) : 'Available'),
        h('h4', {}, q.name), h('p', {}, q.desc), st === 'active' ? h('p', {}, h('b', {}, '→ ' + this.objText(q))) : st === 'available' ? h('p', { class: 'muted' }, `Start it by talking to ${this.nameOf(q.giver)}.`) : null,
        h('p', { class: 'muted' }, 'Reward: ' + [q.reward.ryo ? q.reward.ryo + ' ryo' : '', q.reward.xp ? q.reward.xp + ' XP' : '', ...Object.entries(q.reward.items || {}).map(([i, n]) => (D.ITEMS[i] ? D.ITEMS[i].name : i) + (n > 1 ? ' ×' + n : ''))].filter(Boolean).join(' · ')),
        h('div', { class: 'vxBar' }, h('i', { style: { width: pct + '%' } })),
        st === 'active' ? h('div', { class: 'row' }, h('button', { class: 'btn small' + (this.st().track === q.id ? ' primary' : ''), onclick: () => { this.st().track = q.id; D.sfx.ui(); refresh(); } }, this.st().track === q.id ? 'Tracking' : 'Track'), h('button', { class: 'btn small danger', 'data-vxcancel': q.id, onclick: () => { this.cancelQuest(q); refresh(); } }, '✖ Cancel quest')) : null)); }
    const shops = h('div', { class: 'vxGrid' }); for (const sh of Object.values(def.shops || {})) shops.append(h('div', { class: 'vxCard', style: { '--vc': '#ff9ab0' } }, h('h4', {}, '🛒 ' + sh.name), h('p', { class: 'muted' }, `${this.nameOf(sh.keeper)} · ${sh.where || ''}`), h('p', {}, sh.stock.map(e => (D.ITEMS[e.item] || {}).name).filter(Boolean).join(' · '))));
    const vm = D.MISSIONS.filter(m => m.vx === this.vid); const done = vm.filter(m => p.missions.done.includes(m.id)).length;
    const board = h('div', { class: 'vxCard', style: { '--vc': '#4fa3ff' } }, h('h4', {}, `📜 ${V.name} Board`), h('p', {}, `${vm.length} village missions on the Mission Board here (${done} done). Dailies reset after each run.`), h('div', { class: 'row' }, h('button', { class: 'btn small primary', 'data-vxboard': '1', onclick: () => { app.missionCat = 'village'; app.missionTab = 'available'; refresh('missions'); } }, 'Open the village board')));
    const others = h('div', { class: 'vxGrid' }); for (const [vid, meta] of Object.entries(VMETA)) { if (vid === this.vid) continue; const n = Object.entries(this.st().q).filter(([id, s]) => id.startsWith(vid + '_') && s.done).length; others.append(h('div', { class: 'vxCard', style: { '--vc': meta.c } }, h('h4', {}, `${meta.icon} ${D.VILLAGES[vid].full}`), h('p', { class: 'muted' }, meta.kage), h('p', {}, `Questlines: ${n}/${QCOUNT} complete`))); }
    el.append(h('div', { class: 'vxPanel', id: 'vxPanel' }, hero, h('div', { class: 'vxH' }, 'Kage'), kc, rogueCard(this, app, refresh, D), h('div', { class: 'vxH' }, 'Questlines'), qs, h('div', { class: 'vxH' }, 'Shops'), shops, h('div', { class: 'vxH' }, 'Missions'), board,
      h('div', { class: 'vxH' }, 'Village Wars'), warBits(this, app, refresh, D), h('div', { class: 'vxH' }, 'Other villages'), others)); }
}

// Procedural low-poly anime ninja model + procedural animation. Used for player, NPCs and enemies.
import * as THREE from 'three';
import { toon, outlineMat, toonGradient } from './gfx.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { blockyBody, blockyHair, EYE_FIT, setBlockyLite, fitBand, tagHT } from './blocky.js';
import { g3On } from './g3dHost.js';

// Merge every static mesh under each animated pivot into one vertex-colored mesh: ~12 draw calls per character instead of ~40.
const bakedMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), side: THREE.DoubleSide });
function bake(root) {
  const pivots = new Set(); root.traverse(o => { if (o.isMesh && o.parent && !o.parent.isMesh && o.userData.bake !== false) pivots.add(o.parent); });
  for (const pv of pivots) {
    const tg = o => o.userData.tg || pv.userData.tg || 0; // v1.120.14 polish: band (1) and hair (2) merge last, as known vertex ranges, so a hat can tuck them
    const meshes = pv.children.filter(o => o.isMesh && o.userData.bake !== false).sort((a, b) => tg(a) - tg(b));
    if (meshes.length < 1) continue;
    const geos = [], ogeos = [], rg = {}, org = {}; let nv = 0, on = 0; const at = (r, t, a, n) => { if (t) { const q = r[t] || (r[t] = [a, a]); q[1] = a + n; } return a + n; };
    for (const m of meshes) {
      m.updateMatrix();
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.deleteAttribute('uv'); g.applyMatrix4(m.matrix);
      const c = m.material.color; const n = g.attributes.position.count; const col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push(g); nv = at(rg, tg(m), nv, n);
      for (const o of m.children) if (o.isMesh && o.material === outlineMat) {
        o.updateMatrix(); const og = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); og.deleteAttribute('uv'); og.deleteAttribute('normal');
        og.applyMatrix4(new THREE.Matrix4().multiplyMatrices(m.matrix, o.matrix)); ogeos.push(og); on = at(org, tg(m), on, og.attributes.position.count);
      }
      pv.remove(m);
    }
    const merged = new THREE.Mesh(mergeGeometries(geos), bakedMat); merged.castShadow = true; merged.userData.tg = rg; pv.add(merged); geos.forEach(g => g.dispose());
    if (ogeos.length) { const om = new THREE.Mesh(mergeGeometries(ogeos), outlineMat); om.userData.tg = org; pv.add(om); ogeos.forEach(g => g.dispose()); }
  }
}

// v1.117.4 blocky: states that own the arms (no locomotion overlay), and the three hand-seal poses [left [shX, shZ, elX, elZ], right [..]] (right mirrors Z)
const BLK_BUSY = new Set(['light1', 'light2', 'light3', 'heavy', 'block', 'dodge', 'hurt', 'cast', 'throw', 'stunned', 'dead']);
// v1.117.4c: re-solved for the wider shoulders (pivot chestW/2+0.245), with the shoulders brought 0.1 forward while casting, so the hands still meet in front of the chest
const BLK_SEALS = [[[-1.252, 0.381, -0.102, 1.132], [-1.256, 0.381, -0.094, 1.131]], [[-1.957, 0.381, 0.006, 1.054], [-1.95, 0.381, -0.008, 1.053]], [[-1.237, 0.381, 0.286, 1.05], [-1.571, 0.381, -0.001, 1.189]]], BLK_SH_FWD = 0.1;
const SKIN = 0xf4cfa8;
function addOutline(mesh, s = 1.06) { const o = new THREE.Mesh(mesh.geometry, outlineMat); o.scale.setScalar(s); mesh.add(o); }

// Village headband plates (v1.106): band color + engraved village symbol on the metal plate.
const VILLAGE_BAND = { leaf: 0x1f2f6a, sand: 0x6a2a1e, mist: 0x2a4a5a, cloud: 0x1a1a24, stone: 0x5a3a22 };
const plateTex = {};
function villagePlate(v) {
  if (plateTex[v]) return plateTex[v];
  const c = document.createElement('canvas'); c.width = 128; c.height = 52; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 52); gr.addColorStop(0, '#e9edf3'); gr.addColorStop(0.5, '#b8bfca'); gr.addColorStop(1, '#8d95a3'); g.fillStyle = gr; g.fillRect(0, 0, 128, 52);
  g.fillStyle = '#7a8290'; for (const x of [8, 120]) for (const y of [10, 42]) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
  g.strokeStyle = '#2b2f38'; g.fillStyle = '#2b2f38'; g.lineWidth = 3.4; g.lineCap = 'round'; g.lineJoin = 'round';
  const cx = 64, cy = 26;
  if (v === 'leaf') { g.beginPath(); for (let t = 0; t < 4.6 * Math.PI; t += 0.1) { const r = 1.6 * t; const x = cx + Math.cos(t) * r * 0.85, y = cy + Math.sin(t) * r * 0.85; t === 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); g.beginPath(); g.moveTo(cx + 18, cy + 4); g.lineTo(cx + 28, cy - 14); g.stroke(); }
  else if (v === 'sand') { g.beginPath(); g.moveTo(cx - 12, cy - 16); g.lineTo(cx + 12, cy - 16); g.lineTo(cx - 12, cy + 16); g.lineTo(cx + 12, cy + 16); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(cx - 18, cy - 16); g.lineTo(cx + 18, cy - 16); g.moveTo(cx - 18, cy + 16); g.lineTo(cx + 18, cy + 16); g.stroke(); }
  else if (v === 'mist') { for (let i = 0; i < 4; i++) { const x = cx - 15 + i * 10; g.beginPath(); g.moveTo(x, cy - 16); g.bezierCurveTo(x + 6, cy - 6, x - 6, cy + 6, x, cy + 16); g.stroke(); } }
  else if (v === 'cloud') { g.beginPath(); g.moveTo(cx - 24, cy + 10); g.lineTo(cx + 24, cy + 10); g.stroke(); for (const [x, r] of [[-12, 8], [0, 12], [13, 8]]) { g.beginPath(); g.arc(cx + x, cy + 10 - r * 0.2, r, Math.PI, 0); g.stroke(); } }
  else if (v === 'stone') { g.beginPath(); g.moveTo(cx - 24, cy + 14); g.lineTo(cx - 8, cy - 14); g.lineTo(cx, cy - 2); g.lineTo(cx + 9, cy - 16); g.lineTo(cx + 24, cy + 14); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(cx - 16, cy + 14); g.lineTo(cx + 16, cy + 14); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; plateTex[v] = t; return t;
}
function plateMats(v, plateM) { if (typeof document === 'undefined' || !v) return plateM; const front = new THREE.MeshToonMaterial({ map: villagePlate(v), gradientMap: toonGradient() }); return [plateM, plateM, plateM, plateM, front, plateM]; }

// v1.116 (Trae's v5 character spec): body types, armour, cloaks, accessories and a clan crest, all real geometry on the rig.
function gear(ap, { mk, torso, hips, head, parts, chestW, B, fem, dark, outfit, D: D0, hw = 0.2, blk = false }) { const CLOAK_COL = { travel: 0x6a5238, akatsuki: 0x16161c, kage: 0xf2efe6, anbu: 0x2a2a30 };
  const D = D0 || 0.27 * B[1];
  if (ap.armor === 'flak') { const v = toon(0x4f6b3a); mk(new THREE.BoxGeometry(chestW + 0.05, 0.42, D + 0.05), v, torso, 0, 0.32, 0, false); for (const sx of [-1, 1]) mk(new THREE.BoxGeometry(0.1, 0.1, 0.03), toon(0x3e5530), torso, sx * 0.1, 0.25, D / 2 + 0.035, false);
    mk(new THREE.TorusGeometry(0.15, 0.06, 5, 10), v, torso, 0, 0.56, 0, false).rotation.x = Math.PI / 2; }
  else if (ap.armor === 'samurai' || ap.armor === 'anbu') { const sm = ap.armor === 'samurai'; const pm = toon(sm ? 0x8a1e1e : 0xb8bcc8), tr = toon(sm ? 0xd8b04a : 0x6a6e78);
    mk(new THREE.BoxGeometry(chestW + 0.04, 0.36, D + 0.06), pm, torso, 0, 0.36, 0, false); mk(new THREE.BoxGeometry(chestW + 0.06, 0.03, D + 0.08), tr, torso, 0, 0.2, 0, false);
    for (const a of [parts.armL, parts.armR]) { const pd = mk(new THREE.BoxGeometry(0.2, 0.06, 0.22), pm, a.sh, 0, 0.03, 0, false); pd.rotation.z = a === parts.armL ? 0.35 : -0.35; mk(blk ? new THREE.BoxGeometry(0.2, 0.16, 0.2) : new THREE.BoxGeometry(0.13, 0.16, 0.14), tr, a.el, 0, -0.18, 0, false); }
    if (sm) for (const sx of [-1, 0, 1]) mk(new THREE.BoxGeometry(0.13, 0.2, 0.04), pm, hips, sx * (hw - 0.06), -0.14, D / 2 + 0.005, false); }
  if (ap.cloak && CLOAK_COL[ap.cloak]) { const cm = toon(CLOAK_COL[ap.cloak]); const w = chestW + 0.14, len = 1.05;
    mk(new THREE.BoxGeometry(w, len, 0.04), cm, torso, 0, 0.6 - len / 2, -D / 2 - 0.03, false);
    for (const sx of [-1, 1]) { mk(new THREE.BoxGeometry(0.05, len, D + 0.06), cm, torso, sx * (w / 2), 0.6 - len / 2, 0, false); mk(new THREE.BoxGeometry(w * 0.32, len, 0.04), cm, torso, sx * w * 0.34, 0.6 - len / 2, D / 2 + 0.03, false); }
    mk(new THREE.CylinderGeometry(0.2, 0.24, 0.16, 12, 1, true), cm, torso, 0, 0.62, 0, false);
    if (blk) { const px = Math.abs(parts.armR.sh.position.x), x0 = 0.18, x1 = px - 0.1; for (const sx of [-1, 1]) mk(new THREE.BoxGeometry(x1 - x0, 0.15, D + 0.11), cm, torso, sx * (x0 + x1) / 2, 0.535, 0, false); } // v1.117.4c: the robe covers the longer blocky shoulders
    if (ap.cloak === 'akatsuki') { const red = toon(0xc8202a), wh = toon(0xffffff); [[-0.12, 0.3], [0.1, -0.05], [-0.05, -0.3]].forEach(([x, y]) => { mk(new THREE.SphereGeometry(0.07, 8, 6), red, torso, x, y, -D / 2 - 0.055, false).scale.set(1.5, 0.8, 0.2); mk(new THREE.SphereGeometry(0.075, 8, 6), wh, torso, x, y, -D / 2 - 0.05, false).scale.set(1.55, 0.85, 0.15); }); }
    if (ap.cloak === 'kage') { const fl = toon(0xd8301c); for (let i = -2; i <= 2; i++) mk(new THREE.ConeGeometry(0.05, 0.16, 4), fl, torso, i * w / 5, 0.6 - len + 0.08, -D / 2 - 0.05, false); } }
  if (ap.acc === 'scarf') { const sc = toon(0xc23b3b); mk(new THREE.TorusGeometry(0.15, 0.065, 6, 12), sc, torso, 0, 0.6, 0, false).rotation.x = Math.PI / 2; mk(new THREE.BoxGeometry(0.1, 0.4, 0.03), sc, torso, 0.08, 0.42, -D / 2 - 0.05, false).rotation.z = 0.15; }
  else if (ap.acc === 'goggles') { const gm = toon(0x3a3a44), lm = toon(0x7ad8ff, { emissive: 0x1a4a5a }); if (blk) mk(new THREE.BoxGeometry(0.56, 0.05, 0.545), gm, head, 0, 0.27, 0, false); else mk(new THREE.CylinderGeometry(0.268, 0.268, 0.05, 18, 1, true), gm, head, 0, 0.26, -0.01, false).material.side = THREE.DoubleSide; for (const sx of [-1, 1]) mk(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 10), lm, head, sx * 0.08, 0.27, blk ? 0.282 : 0.25, false).rotation.x = Math.PI / 2; }
  else if (ap.acc === 'gourd') { const gd = toon(0xb08a50); mk(new THREE.SphereGeometry(0.2, 10, 8), gd, torso, 0.04, 0.2, -D / 2 - 0.18, false); mk(new THREE.SphereGeometry(0.14, 10, 8), gd, torso, 0.06, 0.5, -D / 2 - 0.15, false); mk(new THREE.BoxGeometry(0.04, 0.6, 0.03), toon(0x5a3a22), torso, 0, 0.35, -D / 2 - 0.02, false).rotation.z = 0.6; }
  else if (ap.acc === 'pouch') { const pc = toon(0x6a5a3a); mk(new THREE.BoxGeometry(0.12, 0.1, 0.08), pc, hips, -(hw - 0.02), 0.02, -(D / 2 - 0.015), false); mk(new THREE.BoxGeometry(0.06, 0.16, 0.06), toon(0xe8e2d0), hips, hw - 0.08, -0.18, blk ? D / 2 + 0.01 : 0.08, false); }
  if (ap.crest && ap.clanCol && !(ap.cloak && CLOAK_COL[ap.cloak])) { mk(new THREE.CircleGeometry(0.09, 16), toon(ap.clanCol, { emissive: 0x111111 }), torso, 0, 0.36, -D / 2 - 0.006, false).rotation.y = Math.PI; }
}

// v1.117.2: the old default look (spiky blond hair + bright orange suit) read as Naruto. Saves are never rewritten:
// the swap happens only when the model is drawn. Bright orange suits draw as deep teal; the exact old default also gets swept, darker hair.
const OLD_ORANGE = '#ff7a2f';
export function restyleLegacy(ap) {
  if (!ap || String(ap.outfit).toLowerCase() !== OLD_ORANGE) return ap;
  const out = { ...ap, outfit: '#1f7a72' };
  if (ap.hairstyle === 'spiky' && String(ap.hair).toLowerCase() === '#f2c94c') { out.hairstyle = 'swept'; out.hair = '#5a3a26'; }
  return out;
}

// v1.118 (Trae, 3:43 PM): a dojutsu must sit INSIDE the eye. powers.js builds its overlay at fixed head offsets; when that group is added to a
// head, each eye is moved onto that rig's iris and scaled to it (glow shrunk too), so the pattern replaces the iris instead of floating in front.
const CLASSIC_FIT = { x: 0.09, y: 0.065, z: 0.252, k: 0.9, ky: 0.96, glow: 0.5 };
function fitEyes(head, fit) {
  head.add = function (...o) { for (const g of o) if (g && g.isGroup && g.userData && Array.isArray(g.userData.glows) && !g.userData.fitted) { g.userData.fitted = 1;
    for (const e of g.children) { const sx = e.position.x < 0 ? -1 : 1; e.position.set(sx * fit.x, fit.y, fit.z); e.scale.set(fit.k, fit.ky, fit.k); }
    for (const s of g.userData.glows) s.scale.multiplyScalar(fit.glow); }
  return THREE.Object3D.prototype.add.apply(this, o); };
}

// v1.117.6: npc:true builds a villager / sensei / shopkeeper / rogue on the Blocky body (their own hair, colours, band, size and tag kept),
// in lite mode (chamfered blocks) so it costs what the classic NPC did, with an NPC walk gait under 3.5 m/s. Player + remote players: unchanged.
// v1.120.8 GOING ROGUE (Trae, Nov 11: "slice a line through our mask"): one straight cut across the band's metal plate (dark groove + bright
// lower lip), plus the same straight cut across a full face mask. Its own group on the head (parts.rogueG), so the slash
// can be added live by the rogue cinematic and taken off again when you return to your village.
export function rogueMark(m, ap = {}) { const head = m.parts.head; if (!head || m.parts.rogueG) return m.parts.rogueG; const g = new THREE.Group(); g.name = 'rogueMark';
  const box = (w, hh, d, col, x, y, z, em) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), toon(col, em ? { emissive: em } : undefined)); o.position.set(x, y, z); g.add(o); return o; };
  const at = m.parts.plateAt || new THREE.Vector3(0, 0.19, 0.29); // a rogue model always has a forehead plate (buildChar below; the cinematic rebuilds a model that has none)
  const z = at.z + 0.012; // v2 (Trae, Nov 11 1:02 PM "go across like a straight line"): ONE straight horizontal groove across the plate, centred on it
  box(0.19, 0.016, 0.008, 0x0d0d12, at.x, at.y, z); box(0.186, 0.004, 0.009, 0xf4f6fa, at.x, at.y - 0.010, z + 0.001, 0x555555); // the groove + its bright lower lip
  if (ap.mask === 'anbu' || ap.mask === 'fox') { box(0.34, 0.016, 0.012, 0x0d0d12, 0, 0.0, at.z + 0.006); box(0.32, 0.005, 0.014, 0xf4f6fa, 0, -0.01, at.z + 0.007); }
  head.add(g); m.parts.rogueG = g; return g;
}
export function rogueUnmark(m) { const g = m && m.parts && m.parts.rogueG; if (!g) return; if (g.parent) g.parent.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); m.parts.rogueG = null; }
export function buildCharacter(ap, o = {}) {
  if (!o.npc) return buildChar(ap, o);
  setBlockyLite(true); try { return buildChar({ ...(ap || {}), style: 'blocky' }, o); } finally { setBlockyLite(false); }
}
function buildChar(ap, { outline = false, scale = 1, mask = false, cloak = null, npc = false } = {}) {
  ap = restyleLegacy(ap);
  if (ap.rogue && ap.headband !== 'forehead' && ap.headband !== 'bandana') ap = { ...ap, headband: 'forehead' }; // v1.120.8 GOING ROGUE: a rogue always wears a (cut) forehead band
  const fem = ap.body === 'female';
  const B = ({ slim: [0.86, 0.9, 0.86], broad: [1.14, 1.08, 1.12], heavy: [1.22, 1.3, 1.2] })[ap.build] || [1, 1, 1]; const L = B[2];
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body); // bobbing/tilting layer
  const outfit = toon(ap.outfit), dark = toon(0x2a2a33), skin = toon(ap.skin || SKIN), hairM = toon(ap.hair);
  const parts = {};
  const mk = (geo, mat, parent, x = 0, y = 0, z = 0, ol = outline) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); if (ol) addOutline(m); return m; };

  // v1.118: ap.style 'blocky' builds the rounded-block body (blocky.js) on the same pivots; anything else is the classic rig
  const blk = ap.style === 'blocky'; const bandM = toon(VILLAGE_BAND[ap.village] || 0x2a3a7a), plateM = toon(0xc9ced8, { emissive: 0x111111 }), plateF = plateMats(ap.village, plateM);
  const R = blk ? blockyBody(ap, { mk, body, parts, fem, B, L, outfit, dark, skin, hairM, outline, mask, cloak, bandM, plateM, plateF, buildHair }) : (() => {
  // hips & torso
  const hips = new THREE.Group(); hips.position.y = 0.92; body.add(hips); parts.hips = hips;
  mk(new THREE.BoxGeometry((fem ? 0.42 : 0.4) * (0.5 + B[0] * 0.5), 0.22, 0.26 * B[1]), dark, hips, 0, 0, 0);
  const torso = new THREE.Group(); torso.position.y = 0.1; hips.add(torso); parts.torso = torso;
  const chestW = (fem ? 0.4 : 0.48) * B[0];
  const chest = mk(new THREE.BoxGeometry(chestW, 0.5, 0.27 * B[1]), outfit, torso, 0, 0.3, 0);
  if (fem) chest.scale.set(1, 1, 1.05);
  mk(new THREE.BoxGeometry(chestW + 0.04, 0.08, 0.3 * B[1]), dark, torso, 0, 0.06, 0, false); // belt
  if (cloak) { const c = mk(new THREE.BoxGeometry(chestW + 0.12, 0.85, 0.06), toon(cloak), torso, 0, 0.12, -0.17, false); c.userData.bake = false; parts.cloak = c; }
  // flak collar
  mk(new THREE.TorusGeometry(0.13, 0.05, 5, 10), outfit, torso, 0, 0.56, 0, false).rotation.x = Math.PI / 2;
  // head
  const head = new THREE.Group(); head.position.y = 0.82; torso.add(head); parts.head = head;
  const skull = mk(new THREE.SphereGeometry(0.25, 14, 10), skin, head, 0, 0.08, 0);
  skull.scale.set(1, 1.08, 1);
  if (ap.face === 'round') skull.scale.set(1.06, 1.02, 1.04); else if (ap.face === 'sharp') { skull.scale.set(0.95, 1.1, 0.98); mk(new THREE.ConeGeometry(0.12, 0.16, 6), skin, head, 0, -0.14, 0.06, false).rotation.x = Math.PI; }
  else if (ap.face === 'strong') { skull.scale.set(1.04, 1.06, 1); mk(new THREE.BoxGeometry(0.26, 0.1, 0.2), skin, head, 0, -0.1, 0.05, false); }
  const eyeM = toon(ap.eyes), white = toon(0xffffff);
  for (const sx of [-1, 1]) {
    const ew = mk(new THREE.SphereGeometry(0.055, 8, 6), white, head, sx * 0.09, 0.07, 0.215, false); ew.scale.set(1, fem ? 1.35 : 1.15, 0.4);
    const iris = mk(new THREE.SphereGeometry(0.036, 8, 6), eyeM, head, sx * 0.09, 0.065, 0.235, false); iris.scale.set(1, 1.3, 0.4);
    const brow = mk(new THREE.BoxGeometry(0.09, 0.018, 0.02), toon(ap.hair), head, sx * 0.09, 0.15, 0.235, false); brow.rotation.z = sx * -0.15;
  }
  if (mask || ap.mask === 'cloth') { mk(new THREE.BoxGeometry(0.42, 0.18, 0.1), dark, head, 0, -0.06, 0.18, false); }
  else if (ap.mask === 'anbu' || ap.mask === 'fox') { const fm = mk(new THREE.SphereGeometry(0.26, 14, 10), toon(0xf4f1ea), head, 0, 0.04, 0.13, false); fm.scale.set(0.98, 1.08, 0.5);
    const red = toon(0xc21c24); for (const sx of [-1, 1]) { mk(new THREE.BoxGeometry(0.02, 0.12, 0.01), red, head, sx * 0.09, -0.03, 0.255, false); mk(new THREE.SphereGeometry(0.035, 8, 6), dark, head, sx * 0.085, 0.07, 0.25, false).scale.set(1.3, 0.7, 0.3);
      if (ap.mask === 'fox') mk(new THREE.ConeGeometry(0.06, 0.16, 4), toon(0xf4f1ea), head, sx * 0.14, 0.32, 0.04, false).rotation.z = sx * -0.3; }
    if (ap.mask === 'fox') mk(new THREE.ConeGeometry(0.06, 0.14, 6), toon(0xf4f1ea), head, 0, -0.04, 0.3, false).rotation.x = Math.PI / 2; }
  else mk(new THREE.BoxGeometry(0.06, 0.012, 0.01), toon(0x8a4a3a), head, 0, -0.07, 0.245, false);
  { const hg = new THREE.Group(); head.add(hg); buildHair(hg, ap.hairstyle, hairM, fem, outline); if (ap.headband === 'bandana') fitBand(hg, 'bandana', 0.25); tagHT(hg, 2); while (hg.children.length) head.add(hg.children[0]); head.remove(hg); } // v1.120 CC: hair under a bandana is tucked away
  // headband
  const hb0 = head.children.length;
  if (ap.headband === 'forehead') {
    const b = mk(new THREE.CylinderGeometry(0.279, 0.279, 0.07, 18, 1, true), bandM, head, 0, 0.17, -0.01, false); b.material.side = THREE.DoubleSide;
    { const pm = mk(new THREE.BoxGeometry(0.2, 0.08, 0.02), plateF, head, 0, 0.17, 0.272, false); if (Array.isArray(plateF)) pm.userData.bake = false; }
    mk(new THREE.BoxGeometry(0.03, 0.22, 0.02), bandM, head, -0.06, 0.06, -0.26, false).rotation.z = 0.25;
    mk(new THREE.BoxGeometry(0.03, 0.22, 0.02), bandM, head, 0.06, 0.06, -0.26, false).rotation.z = -0.25;
  } else if (ap.headband === 'bandana') {
    const cap = mk(new THREE.SphereGeometry(0.275, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), bandM, head, 0, 0.1, -0.01, false); cap.scale.set(1.07, 1.1, 1.07); // v1.120 CC: just outside the hair cap (they were the same size and flickered)
    { const pm = mk(new THREE.BoxGeometry(0.2, 0.08, 0.02), plateF, head, 0, 0.17, 0.272, false); if (Array.isArray(plateF)) pm.userData.bake = false; }
  }
  tagHT(head, 1, hb0);
  if (ap.headband === 'waist') {
    mk(new THREE.BoxGeometry(chestW + 0.08, 0.07, 0.31 * B[1]), bandM, torso, 0, 0.0, 0, false);
    { const pm = mk(new THREE.BoxGeometry(0.16, 0.07, 0.02), plateF, torso, 0, 0.0, 0.16 * B[1], false); if (Array.isArray(plateF)) pm.userData.bake = false; }
  } else if (ap.headband === 'neck') {
    mk(new THREE.CylinderGeometry(0.12, 0.13, 0.08, 12), bandM, torso, 0, 0.64, 0, false);
    { const pm = mk(new THREE.BoxGeometry(0.14, 0.06, 0.02), plateF, torso, 0, 0.64, 0.13, false); if (Array.isArray(plateF)) pm.userData.bake = false; }
  }
  // arms
  function arm(side) {
    const sh = new THREE.Group(); sh.position.set(side * (chestW / 2 + 0.07), 0.5, 0); torso.add(sh);
    mk(new THREE.BoxGeometry(0.13 * L, 0.34, 0.14 * L), outfit, sh, 0, -0.15, 0);
    const el = new THREE.Group(); el.position.y = -0.32; sh.add(el);
    mk(new THREE.BoxGeometry(0.11 * L, 0.3, 0.12 * L), skin, el, 0, -0.14, 0);
    if (side > 0 && ap.headband === 'arm') { mk(new THREE.BoxGeometry(0.15, 0.06, 0.16), bandM, sh, 0, -0.12, 0, false); mk(new THREE.BoxGeometry(0.02, 0.05, 0.1), plateM, sh, 0.08, -0.12, 0, false); }
    mk(new THREE.BoxGeometry(0.12, 0.08, 0.12), dark, el, 0, -0.06, 0, false); // wrap
    const hand = mk(new THREE.SphereGeometry(0.07, 8, 6), skin, el, 0, -0.32, 0, false);
    return { sh, el, hand };
  }
  parts.armL = arm(-1); parts.armR = arm(1);
  // legs
  function leg(side) {
    const hp = new THREE.Group(); hp.position.set(side * 0.11, -0.05, 0); hips.add(hp);
    mk(new THREE.BoxGeometry(0.16 * L, 0.42, 0.17 * L), fem ? outfit : dark, hp, 0, -0.2, 0);
    const kn = new THREE.Group(); kn.position.y = -0.42; hp.add(kn);
    mk(new THREE.BoxGeometry(0.14 * L, 0.38, 0.15 * L), dark, kn, 0, -0.18, 0);
    mk(new THREE.BoxGeometry(0.15, 0.08, 0.24), toon(0x3a3a50), kn, 0, -0.39, 0.04, false);
    mk(new THREE.BoxGeometry(0.155, 0.1, 0.16), toon(0xe8e8f0), kn, 0, -0.12, 0, false); // leg wrap
    return { hp, kn };
  }
  parts.legL = leg(-1); parts.legR = leg(1);
  if (fem && !(ap.cloak && ap.cloak !== 'none')) { const sk = mk(new THREE.CylinderGeometry(0.2, 0.28, 0.26, 10, 1, true), outfit, hips, 0, -0.12, 0, false); sk.material = outfit; }
  return { hips, torso, head, chestW }; })();
  const { hips, torso, head, chestW } = R; fitEyes(head, blk ? EYE_FIT : CLASSIC_FIT);
  // weapon (kunai) in right hand
  const kunai = new THREE.Group(); parts.armR.el.add(kunai); kunai.position.set(0, -0.36, 0.05);
  mk(new THREE.ConeGeometry(0.04, 0.26, 4), toon(0xc9ced8), kunai, 0, -0.13, 0, false).rotation.x = Math.PI;
  mk(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 5), dark, kunai, 0, 0.04, 0, false);
  kunai.visible = false; parts.kunai = kunai;
  gear(ap, { mk, torso, hips, head, parts, chestW, B, fem, dark, outfit, D: R.D, hw: R.hw, blk });
  { const pm = head.children.find(o => o.isMesh && o.material === plateF); if (pm) parts.plateAt = pm.position.clone(); parts.blk = blk; }
  bake(root);
  if (ap.rogue) rogueMark({ parts }, ap);
  root.scale.setScalar(scale * Math.min(1.12, Math.max(0.88, ap.height || 1)));

  // shadow blob for low quality
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; root.add(blob); parts.blob = blob;

  const anim = { phase: 0 };
  // pose: { speed (m/s), state, t (seconds in state), grounded }
  function animate(dt, pose) {
    const P = parts; const s = pose.state, t = pose.t; anim.phase += dt * (3 + pose.speed * 1.5);
    const ph = anim.phase; const run = Math.min(1, pose.speed / 6);
    let lA = 0, rA = 0, lE = 0, rE = 0, lL = 0, rL = 0, lK = 0, rK = 0, tilt = 0, twist = 0, bob = 0, headX = 0, lAz = 0, rAz = 0, bodyRot = 0;
    // locomotion
    if (pose.speed > 0.3 && pose.grounded) {
      const sw = Math.sin(ph); lL = sw * 0.9 * run; rL = -sw * 0.9 * run; lK = Math.max(0, -Math.cos(ph)) * 1.1 * run; rK = Math.max(0, Math.cos(ph)) * 1.1 * run;
      bob = Math.abs(Math.sin(ph)) * 0.07 * run; tilt = 0.35 * run;
      if (pose.speed > 6.5) { lA = 1.3; rA = 1.3; lE = -0.2; rE = -0.2; tilt = 0.55; } // ninja run, arms back
      else { lA = -sw * 0.7; rA = sw * 0.7; lE = -0.4; rE = -0.4; }
    } else { // idle breathing
      const b = Math.sin(performance.now() / 600) * 0.03; bob = b * 0.5; lA = 0.05 + b; rA = 0.05 - b; lE = -0.25; rE = -0.25; lAz = 0.08; rAz = -0.08;
    }
    if (!pose.grounded) { lL = -0.5; rL = 0.3; lK = 0.9; rK = 0.4; lA = -0.6; rA = -0.6; lAz = 0.6; rAz = -0.6; }
    P.kunai.visible = false;
    if (s === 'light1' || s === 'light2' || s === 'light3') {
      const k = Math.min(1, t / 0.12), back = 1 - k;
      if (s === 'light1') { rA = -1.6 * k + 0.5 * back; rE = -0.2; twist = -0.5 * k + 0.3 * back; P.kunai.visible = true; }
      if (s === 'light2') { lA = -1.6 * k + 0.5 * back; lE = -0.2; twist = 0.5 * k - 0.3 * back; }
      if (s === 'light3') { rL = -1.4 * k; rK = 0.2; tilt = -0.3 * k; twist = -0.8 * k; lA = -0.5; rA = 0.4; }
    } else if (s === 'heavy') {
      const wind = Math.min(1, t / 0.3), strike = t > 0.3 ? Math.min(1, (t - 0.3) / 0.08) : 0;
      rA = -2.6 * wind + 3.8 * strike; lA = -2.6 * wind + 3.8 * strike; rE = -0.3; lE = -0.3; tilt = -0.3 * wind + 0.7 * strike; lAz = 0.3; rAz = -0.3; P.kunai.visible = true;
    } else if (s === 'block') {
      lA = -1.5; rA = -1.5; lE = -1.9; rE = -1.9; lAz = -0.5; rAz = 0.5; tilt = 0.15; lL = 0.3; rL = -0.3; lK = 0.4; rK = 0.4; bob = -0.06;
    } else if (s === 'dodge') {
      const k = Math.min(1, t / 0.35); bodyRot = k * Math.PI * 2; tilt = 0.6; lK = 1.5; rK = 1.5; lL = -1; rL = -1; bob = -0.25 * Math.sin(k * Math.PI);
    } else if (s === 'hurt') { tilt = -0.4 * Math.max(0, 1 - t / 0.3); headX = -0.3; lA = -0.4; rA = -0.4; }
    else if (s === 'cast') { // hand seals
      lA = -1.2; rA = -1.2; lE = -1.4; rE = -1.4; lAz = -0.55; rAz = 0.55; twist = Math.sin(t * 40) * 0.06; bob = -0.04;
    } else if (s === 'throw') { const k = Math.min(1, t / 0.12); rA = -2.2 + 2.6 * k; rAz = -0.3; twist = -0.4 + 0.6 * k; }
    else if (s === 'stunned') { headX = 0.3 + Math.sin(t * 6) * 0.05; lA = 0.2; rA = 0.2; tilt = 0.1; }
    else if (s === 'dead') { body.rotation.x = Math.min(Math.PI / 2, t * 4) * -1; body.position.y = Math.min(0.2, t); }
    // v1.117.4 blocky-only motion (Trae, 6:50 PM: "better idle, running, jumping animations and also add hand signs when doing jutsu").
    // Classic keeps exactly the poses above. Everything here is derived from speed / grounded / state, so remote players get it with no new MP key.
    let lEz = 0, rEz = 0, headY = 0, sqY = 1, sway = 0, roll = 0, shZ = 0;
    if (blk) {
      const now = performance.now() / 1000, free = !BLK_BUSY.has(s);
      if (!pose.grounded) { anim.air = (anim.air || 0) + dt; anim.land = -1; }
      else { if ((anim.air || 0) > 0.12) anim.land = 0; anim.air = 0; if (anim.land >= 0) { anim.land += dt; if (anim.land > 0.24) anim.land = -1; } }
      if (free && !pose.grounded) { const a = anim.air;
        if (a < 0.1) { const k = a / 0.1; sqY = 0.88 + 0.2 * k; lK = rK = 0.9 * (1 - k) + 0.1; lL = rL = -0.45 * (1 - k); lA = rA = -2.3 * k; lE = rE = -0.25; lAz = 0.15; rAz = -0.15; tilt = 0; } // crouch -> launch
        else { const k = Math.min(1, (a - 0.1) / 0.15), o = Math.min(1, Math.max(0, (a - 0.55) / 0.3)); // tuck, opening up again on a long fall
          lL = rL = -1.25 * k * (1 - o) - 0.35 * o; lK = rK = 1.8 * k * (1 - o) + 0.45 * o; lA = rA = -0.75 + 0.35 * o; lE = rE = -1.2 + 0.7 * o; lAz = 0.3; rAz = -0.3; tilt = 0.3 * (1 - o); sqY = 1.06 - 0.06 * k; }
      } else if (free && anim.land >= 0) { const k = 1 - anim.land / 0.24; // land squash
        sqY = 1 - 0.2 * k; lK = rK = 1.05 * k; lL = rL = -0.55 * k; bob = -0.13 * k; lA = rA = 0.3 * k; lAz = 0.55 * k; rAz = -0.55 * k; tilt = 0.25 * k;
      } else if (free && npc && pose.speed > 0.3 && pose.speed < 3.5) { const sw = Math.sin(anim.wp = (anim.wp || 0) + dt * (2.2 + pose.speed * 1.9)), w = Math.min(1, pose.speed / 1.6); // NPC walk: upright, short stride, relaxed arms
        lL = sw * 0.5 * w; rL = -sw * 0.5 * w; lK = Math.max(0, -Math.cos(anim.wp)) * 0.55 * w; rK = Math.max(0, Math.cos(anim.wp)) * 0.55 * w;
        bob = Math.abs(sw) * 0.025 * w; headY = -sw * 0.04 * w; lA = -sw * 0.38 * w + 0.04; rA = sw * 0.38 * w + 0.04; lE = rE = -0.3; lAz = 0.09; rAz = -0.09; tilt = 0.06 * w; twist = sw * 0.07 * w;
      } else if (free && pose.speed > 0.3) { const sw = Math.sin(ph);
        lL = sw * 1.0 * run; rL = -sw * 1.0 * run; lK = Math.max(0, -Math.cos(ph)) * 1.25 * run; rK = Math.max(0, Math.cos(ph)) * 1.25 * run;
        bob = Math.abs(Math.sin(ph)) * 0.08 * run; headY = -sw * 0.08 * run;
        if (pose.speed > 6.5) { lA = rA = 1.25; lE = rE = -0.3; tilt = 0.62; lAz = -0.12; rAz = 0.12; twist = sw * 0.08; } // ninja sprint, arms back
        else { lA = -sw * 0.85 * run; rA = sw * 0.85 * run; lE = -0.5 - Math.max(0, sw) * 0.6; rE = -0.5 - Math.max(0, -sw) * 0.6; lAz = 0.1; rAz = -0.1; tilt = 0.32 * run; twist = sw * 0.16 * run; }
      } else if (free) { // idle: breathing, a slow weight shift, and an occasional look-around
        const b = Math.sin(now * 2.2), ws = Math.sin(now * 0.55), cyc = now % 8, dir = Math.floor(now / 8) % 2 ? 1 : -1;
        bob = b * 0.012; sqY = 1 + b * 0.012; lA = 0.06 + b * 0.03; rA = 0.06 - b * 0.03; lE = rE = -0.22; lAz = 0.1; rAz = -0.1;
        sway = ws * 0.025; roll = ws * 0.03; lK = Math.max(0, ws) * 0.2; rK = Math.max(0, -ws) * 0.2; lL = -lK * 0.45; rL = -rK * 0.45;
        if (cyc > 5.2 && cyc < 7.4) { const k = (cyc - 5.2) / 2.2; headY = Math.sin(k * Math.PI) * 0.55 * dir; headX = Math.sin(k * Math.PI) * -0.06; }
      }
      if (s === 'cast') { // hand seals: three original two-hand poses, hands pressed together in front of the chest, over the cast's windup (no added time)
        const S = BLK_SEALS[Math.min(2, Math.floor(t / 0.13))];
        lA = S[0][0]; lAz = S[0][1]; lE = S[0][2]; lEz = S[0][3]; rA = S[1][0]; rAz = -S[1][1]; rE = S[1][2]; rEz = -S[1][3];
        twist = 0; bob = -0.03; headX = 0.12; tilt = 0.05; lL = 0.12; rL = -0.12; lK = rK = 0.2; shZ = BLK_SH_FWD;
      } else { if (lAz > 0) lAz = 0; if (rAz < 0) rAz = 0; } // v1.117.4c: no inward arm tilt outside seals, so hanging/swinging arms stay clear of robes and cloaks
    }
    const L = (o, v, k = 14) => o + (v - o) * Math.min(1, dt * k);
    P.armL.sh.rotation.x = L(P.armL.sh.rotation.x, lA); P.armR.sh.rotation.x = L(P.armR.sh.rotation.x, rA);
    P.armL.sh.rotation.z = L(P.armL.sh.rotation.z, lAz); P.armR.sh.rotation.z = L(P.armR.sh.rotation.z, rAz);
    P.armL.el.rotation.x = L(P.armL.el.rotation.x, lE); P.armR.el.rotation.x = L(P.armR.el.rotation.x, rE);
    P.legL.hp.rotation.x = L(P.legL.hp.rotation.x, lL, 18); P.legR.hp.rotation.x = L(P.legR.hp.rotation.x, rL, 18);
    P.legL.kn.rotation.x = L(P.legL.kn.rotation.x, lK, 18); P.legR.kn.rotation.x = L(P.legR.kn.rotation.x, rK, 18);
    P.torso.rotation.y = L(P.torso.rotation.y, twist, 20); P.head.rotation.x = L(P.head.rotation.x, headX);
    if (s !== 'dead') {
      body.rotation.x = L(body.rotation.x, tilt * 0.6, 10); body.position.y = L(body.position.y, bob, 20);
      body.rotation.y = s === 'dodge' ? bodyRot : L(body.rotation.y, 0, 20);
    }
    if (blk) { P.armL.sh.position.z = P.armR.sh.position.z = L(P.armL.sh.position.z, shZ, 30);
      if (s === 'cast') { P.armL.sh.rotation.x = L(P.armL.sh.rotation.x, lA); P.armR.sh.rotation.x = L(P.armR.sh.rotation.x, rA); P.armL.sh.rotation.z = L(P.armL.sh.rotation.z, lAz); P.armR.sh.rotation.z = L(P.armR.sh.rotation.z, rAz); P.armL.el.rotation.x = L(P.armL.el.rotation.x, lE); P.armR.el.rotation.x = L(P.armR.el.rotation.x, rE); } // v1.117.4c: seals settle twice as fast, so the longer arms still meet inside each 0.13 s seal
      P.armL.el.rotation.z = L(P.armL.el.rotation.z, lEz, 16); P.armR.el.rotation.z = L(P.armR.el.rotation.z, rEz, 16);
      { const fz = P.armL.sh.position.z / BLK_SH_FWD; for (const [a, sd] of [[P.armL, 1], [P.armR, -1]]) { const ax = -a.sh.rotation.x, fA = Math.min(1, Math.max(0, (ax - 0.8) / 0.4), fz), fE = Math.min(1, Math.max(0, (ax - 1.0) / 0.2), fz); // v1.117.4c: inward tilt only once the arm is forward, so seal entry/exit never sweeps through the robe
        if (a.sh.rotation.z * sd > 0.4 * fA) a.sh.rotation.z = sd * 0.4 * fA; if (a.el.rotation.z * sd > 1.2 * fE) a.el.rotation.z = sd * 1.2 * fE; } }
      P.head.rotation.y = L(P.head.rotation.y, headY, s === 'idle' ? 4 : 10);
      body.scale.y = L(body.scale.y, sqY, 22); body.scale.x = body.scale.z = 1 + (1 - body.scale.y) * 0.5; P.hips.position.x = L(P.hips.position.x, sway, 4); if (s !== 'dodge' && s !== 'dead') body.rotation.z = L(body.rotation.z, roll, 4); }
    if (P.cloak) P.cloak.rotation.x = L(P.cloak.rotation.x, 0.15 + run * 0.6, 6);
  }
  return g3On({ root, parts, animate, body }, ap); // v1.120.14 3D gear
}

function buildHair(head, style, m, fem, outline) {
  const add = (geo, x, y, z, rx = 0, ry = 0, rz = 0, sc = null) => { const h = new THREE.Mesh(geo, m); h.position.set(x, y, z); h.rotation.set(rx, ry, rz); if (sc) h.scale.set(...sc); h.castShadow = true; head.add(h); if (outline) addOutline(h, 1.08); return h; };
  if (style === 'messy' || style === 'wavy') { const g = new THREE.Group(); g.scale.set(1.02, 1.04, 1.06); g.position.y = 0.01; head.add(g); blockyHair(g, style, m, outline, false); return; }
  const cap = add(new THREE.SphereGeometry(0.27, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.55), 0, 0.12, -0.02);
  // v1.102: hair now wraps the back of the head too (no bald back / skull poking through)
  add(new THREE.SphereGeometry(0.266, 14, 9, Math.PI, Math.PI, 0, Math.PI * 0.74), 0, 0.09, -0.012);
  if (style === 'short') { cap.scale.set(0.98, 0.9, 0.98); return; }
  if (style === 'spiky') {
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; add(new THREE.ConeGeometry(0.085, 0.3, 4), Math.cos(a) * 0.2, 0.3, Math.sin(a) * 0.2 - 0.03, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); }
    add(new THREE.ConeGeometry(0.09, 0.32, 4), 0, 0.42, 0, 0, 0, 0);
    for (const sx of [-1, 0, 1]) add(new THREE.ConeGeometry(0.06, 0.2, 4), sx * 0.09, 0.22, 0.22, 2.4, 0, sx * 0.3);
  } else if (style === 'swept') {
    for (let i = 0; i < 5; i++) add(new THREE.ConeGeometry(0.08, 0.42, 4), -0.15 + i * 0.07, 0.25, 0.1 - i * 0.02, 0.4, 0, -1.3 + i * 0.05);
    add(new THREE.BoxGeometry(0.5, 0.1, 0.2), 0, 0.24, 0.12, 0.2, 0, 0.25);
  } else if (style === 'long') {
    add(new THREE.BoxGeometry(0.5, 0.62, 0.1), 0, -0.08, -0.25, 0.26); // v1.120 CC: tilted back so the fall hangs behind the shoulders (it went through the upper back)
    for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.06, 0.36, 0.14), sx * 0.262, 0.01, 0.0); // v1.120 CC: ends above the shoulder (was 0.46, dipped into it)
    add(new THREE.BoxGeometry(0.42, 0.08, 0.12), 0, 0.27, 0.19, 0.3);
  } else if (style === 'ponytail') {
    add(new THREE.SphereGeometry(0.08, 6, 5), 0, 0.22, -0.26);
    add(new THREE.ConeGeometry(0.1, 0.56, 6), 0, -0.04, -0.34, Math.PI - 0.28, 0, 0);
    add(new THREE.BoxGeometry(0.42, 0.08, 0.12), 0, 0.27, 0.19, 0.3);
  } else if (style === 'bun') {
    for (const sx of [-1, 1]) add(new THREE.SphereGeometry(0.11, 8, 6), sx * 0.19, 0.34, -0.05);
    add(new THREE.BoxGeometry(0.42, 0.08, 0.12), 0, 0.27, 0.19, 0.3);
  }
}

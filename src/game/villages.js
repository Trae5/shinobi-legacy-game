// v4 villages: each of the 5 hidden villages is its own walkable place with its own landmarks, built in code (fan-made, no official
// logos or assets). They share the Stage 1 layout around them (plaza, shop, mission board, tower, training ground, forest, camps, shrine)
// so missions work in every village; the landmarks, skyline, spawn point and leader's tower are each village's own.
// Low-poly, few draw calls (merged-by-material instancing where it repeats) to stay phone-friendly.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { toon, basic, rng, softDot, capsule } from './gfx.js';
import { height, addCollider, addBoxCollider, VILLAGE_R, OW } from '../core/terrain.js'; // v1.121 MAP FIX (rg) HOOK: OW

// v4 spawn points (new characters): [x, z, yaw]. yaw 0 faces +z (toward the leader's tower / landmark).
export { V4_SPAWN } from '../core/spawns.js';
export const LANDMARKS = {
  leaf: ['Guardian Cliff: seven carved guardian-mask reliefs and crimson banners on the cliff above the village', 'Red leader\'s tower with the leaf-and-flame emblem', 'Ramen stand on the plaza', 'Training ground posts'],
  sand: ['Canyon walls: the village sits inside a sandstone ring', 'Domed leader\'s palace with the 風 (wind) sign', 'Round adobe houses', 'Water tower + cacti'],
  mist: ['Mist lake with stilt houses and wooden walkways', 'Blue leader\'s tower with the 水 (water) sign', 'Thick drifting fog', 'Pagoda gate'],
  cloud: ['Rock spires with buildings on their peaks', 'Leader\'s tower on the tallest spire, 雷 (lightning) sign', 'Clouds around the cliffs', 'Wind chimes'],
  stone: ['Stone mesas linked by rope bridges', 'Stacked rock leader\'s tower with the 土 (earth) sign', 'Boulder field', 'Rock gate'],
};
const KANJI = { leaf: '火', sand: '風', mist: '水', cloud: '雷', stone: '土' };

// 1.2: the Leaf's own emblem (a leaf with a flame rising inside it), an original mark in place of a kanji sign
function leafEmblemTex(fg, bg) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = fg; g.beginPath(); g.arc(64, 64, 55, 0, 7); g.stroke();
  g.fillStyle = fg; g.beginPath(); g.moveTo(64, 14); g.bezierCurveTo(104, 40, 102, 86, 64, 112); g.bezierCurveTo(26, 86, 24, 40, 64, 14); g.fill();      // leaf
  g.strokeStyle = bg; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 108); g.lineTo(64, 40); g.stroke();                                                  // midrib
  g.fillStyle = '#ffc83a'; g.beginPath(); g.moveTo(64, 46); g.bezierCurveTo(80, 64, 78, 84, 64, 92); g.bezierCurveTo(50, 84, 48, 66, 58, 58); g.bezierCurveTo(58, 66, 62, 70, 64, 72); g.bezierCurveTo(62, 62, 60, 54, 64, 46); g.fill(); // flame
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function kanjiTex(ch, fg, bg) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = fg; g.font = 'bold 84px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function rockGeo(w, h, d, seed, segs = 6) { // a lumpy box for cliffs/spires
  const g = new THREE.BoxGeometry(w, h, d, segs, Math.max(2, Math.round(segs * h / w)), 2); const p = g.attributes.position; const R = rng(seed);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 0.09 * Math.min(w, d); p.setXYZ(i, x + (R() - 0.5) * k, y + (y > -h / 2 + 0.01 ? (R() - 0.5) * k : 0), z + (R() - 0.5) * k); }
  g.computeVertexNormals(); return g;
}

export function buildLandmarks(vg, village, hi) {
  const id = village.id; const out = { lights: [] };
  const sign = (parent, x, y, z, ry = 0, r = 1.4) => { const fg = '#' + new THREE.Color(village.roof).getHexString(); const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ map: id === 'leaf' ? leafEmblemTex(fg, '#fffaf0') : kanjiTex(KANJI[id], fg, '#fffaf0') })); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; };
  out.sign = sign;
  const lg = new THREE.Group(); vg.add(lg);
  ({ leaf, sand, mist, cloud, stone })[id](lg, village, hi, out);
  mergeStatic(lg);
  return out;
}

// ---------- Leaf: the Guardian Cliff ----------
function leaf(vg, v, hi, out) {
  const rockM = toon(0x8a8072), rockD = toon(0x6f665a), faceM = toon(0xcbbfa8, { fog: false }), faceD = toon(0x9a8e7a, { fog: false }), dark = toon(0x2a251f, { fog: false });
  const cliff = new THREE.Group(); cliff.position.set(0, 0, 60); vg.add(cliff); cliff.name = 'hokageRock';
  const main = new THREE.Mesh(rockGeo(136, 34, 18, 7, 14), rockM); main.position.set(0, 13, 6); cliff.add(main);
  for (const [x, h, w] of [[-72, 26, 30], [72, 24, 30], [-58, 36, 16], [58, 35, 16]]) { const b = new THREE.Mesh(rockGeo(w, h, 16, 11 + x, 5), rockD); b.position.set(x, h / 2 - 3, 9); cliff.add(b); }
  // seven carved guardian-mask reliefs (original designs: fox, owl, boar, crane, wolf, stag, tortoise) with crimson banners between them
  const faces = []; const banM = toon(0xa8322a, { fog: false }), gold = toon(0xd9a43a, { fog: false });
  for (let i = 0; i < 7; i++) {
    const f = new THREE.Group(); f.position.set(48 - i * 16, 19 + (i % 2) * 0.8, -3.5); f.scale.setScalar(1.12); f.rotation.y = Math.PI; cliff.add(f); faces.push(f);
    const M = (geo, m, x, y, z, s) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (s) o.scale.set(...s); f.add(o); return o; };
    M(new THREE.CylinderGeometry(5.2, 5.2, 0.8, 8), faceD, 0, 0, 0.2).rotation.x = Math.PI / 2;      // octagonal shield plate behind each mask
    M(new THREE.CylinderGeometry(4.5, 4.5, 0.6, 8), faceM, 0, 0, 0.8).rotation.x = Math.PI / 2;
    const eyes = (y, sx = 1.5, r = 0.55, sq = 0.55) => { for (const s of [-1, 1]) M(new THREE.SphereGeometry(r, 8, 6), dark, s * sx, y, 1.35, [1.3, sq, 0.4]); };
    const ear = (x, y, h, rz, m = faceD) => { const e = M(new THREE.ConeGeometry(1.1, h, 4), m, x, y, 1.0); e.rotation.z = rz; return e; };
    if (i === 0) { ear(-2.4, 3.6, 3.4, 0.35); ear(2.4, 3.6, 3.4, -0.35); const sn = M(new THREE.ConeGeometry(1.2, 3.2, 4), faceD, 0, -1.6, 1.6); sn.rotation.x = Math.PI / 2 + 0.5; eyes(0.6, 1.6, 0.6, 0.35); } // fox
    if (i === 1) { for (const s of [-1, 1]) M(new THREE.TorusGeometry(1.25, 0.32, 6, 16), faceD, s * 1.6, 0.8, 1.2); eyes(0.8, 1.6, 0.6, 1); const bk = M(new THREE.ConeGeometry(0.6, 1.8, 4), dark, 0, -1.2, 1.6); bk.rotation.x = Math.PI; ear(-2.6, 3.2, 2, 0.6); ear(2.6, 3.2, 2, -0.6); } // owl
    if (i === 2) { M(new THREE.BoxGeometry(3.2, 2.2, 1.4), faceD, 0, -1.6, 1.4); for (const s of [-1, 1]) { const t = M(new THREE.ConeGeometry(0.4, 2.2, 5), gold, s * 1.9, -2.2, 1.9); t.rotation.z = -s * 0.9; M(new THREE.SphereGeometry(0.28, 6, 5), dark, s * 0.7, -1.4, 2.1); } eyes(1.1, 1.8, 0.45, 0.5); ear(-3, 3, 1.8, 0.9); ear(3, 3, 1.8, -0.9); } // boar
    if (i === 3) { const bk = M(new THREE.ConeGeometry(0.55, 4.2, 4), gold, 0, -1.6, 1.6); bk.rotation.x = Math.PI; M(new THREE.SphereGeometry(1.0, 8, 6), banM, 0, 3.0, 1.2, [1, 0.5, 0.4]); eyes(1.0, 1.4, 0.5, 0.6); for (const s of [-1, 1]) { const w = M(new THREE.BoxGeometry(2.6, 0.5, 0.4), faceD, s * 3.2, 0.2, 1.2); w.rotation.z = s * 0.4; } } // crane
    if (i === 4) { ear(-2.2, 3.8, 3.8, 0.2); ear(2.2, 3.8, 3.8, -0.2); M(new THREE.BoxGeometry(2.4, 2.6, 1.6), faceD, 0, -1.8, 1.4); M(new THREE.BoxGeometry(1.0, 0.5, 0.4), dark, 0, -0.6, 2.25); eyes(1.0, 1.6, 0.55, 0.4); for (let k = 0; k < 3; k++) M(new THREE.BoxGeometry(0.2, 1.2, 0.2), dark, -1.0 + k, 2.4, 1.3); } // wolf
    if (i === 5) { for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = M(new THREE.CylinderGeometry(0.18, 0.24, 2.6 - k * 0.5, 5), gold, s * (1.6 + k * 0.9), 4.0 + k * 0.6, 1.0); a.rotation.z = -s * (0.5 + k * 0.25); } M(new THREE.SphereGeometry(0.9, 8, 6), faceD, 0, -1.8, 1.4, [1, 1.3, 0.8]); eyes(0.9, 1.5, 0.5, 0.7); } // stag
    if (i === 6) { for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; M(new THREE.CylinderGeometry(1.0, 1.0, 0.3, 6), faceD, Math.cos(a) * 2.6, Math.sin(a) * 2.6, 1.2).rotation.x = Math.PI / 2; } M(new THREE.CylinderGeometry(1.1, 1.1, 0.4, 6), gold, 0, 0, 1.4).rotation.x = Math.PI / 2; eyes(0.3, 0.6, 0.3, 0.6); } // tortoise
    // crimson banner with a gold stripe hanging between this relief and the next
    if (i < 6) { const bn = new THREE.Group(); bn.position.set(48 - i * 16 - 8, 24, -3.2); bn.rotation.y = Math.PI; cliff.add(bn); const cl = new THREE.Mesh(new THREE.BoxGeometry(2.4, 9, 0.15), banM); cl.position.y = -4.5; bn.add(cl); const st = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.2), gold); st.position.y = -7.4; bn.add(st); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 6), dark); rod.rotation.z = Math.PI / 2; bn.add(rod); }
  }
  // a stair path up the side
  for (let k = 0; k < 10; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(3, 0.6, 2), rockD); st.position.set(-64 + k * 0.6, 0.6 + k * 1.6, -2 - k * 0.3); cliff.add(st); }
  // v1.118.3 bug fixes: the Guardian Cliff is solid end to end (the circle line stopped at x = ±72 and stood 5 m in front of the face, so you could walk into the side boulders)
  addBoxCollider(0, 66, 68.6, 9.6); for (const [x, w] of [[-72, 30], [72, 30], [-58, 16], [58, 16]]) addBoxCollider(x, 69, w / 2 + 0.6, 8.6);
  // v1.121 MAP FIX (rg) HOOK: open world: the cliff rises taller and the reliefs + banners sit 8 m higher, so from the main street the
  // seven faces show above the bigger Hokage office in front of them (footprint + colliders unchanged)
  if (OW.on) { const lifted = new Set(faces); for (const ch of cliff.children) { if (lifted.has(ch) || (ch.isGroup && ch.position.y >= 23)) { ch.position.y += 8; continue; } const gp = ch.isMesh && ch.geometry.parameters; if (gp && (ch.material === rockM || (ch.material === rockD && gp.width >= 15))) { const k = ch.material === rockM ? 1.32 : 1.18, hh = gp.height, bot = ch.position.y - hh / 2; ch.scale.y = k; ch.position.y = bot + hh * k / 2; } } }
  out.landmark = cliff; out.view = { from: [6, 4, -14], at: [0, 14, 40] };
  // ramen stand (generic noodle stall) on the plaza east side
  const rs = new THREE.Group(); rs.position.set(13, height(13, -9), -9); rs.rotation.y = -Math.PI / 2; vg.add(rs);
  const wood = toon(0xb07a46), cloth = toon(0xf4efe6), red = toon(0xc8402a);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.1, 1.4), wood); counter.position.y = 0.55; rs.add(counter);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5, 0.25, 2.6), red); roof.position.set(0, 2.8, -0.3); rs.add(roof);
  for (const sx of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.8, 0.2), wood); post.position.set(sx * 2.2, 1.4, 0.7); rs.add(post); }
  for (let k = 0; k < 4; k++) { const cur = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.9), cloth); cur.position.set(-1.6 + k * 1.07, 2.25, 0.82); rs.add(cur); }
  for (let k = 0; k < 3; k++) { const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.6, 8), red); stool.position.set(-1.4 + k * 1.4, 0.3, 1.4); rs.add(stool); }
  addCollider(13, -9, 2.4);
}

// ---------- Sand: canyon ring + domed palace ----------
function sand(vg, v, hi, out) {
  const sM = toon(0xd2a46a), sD = toon(0xb8884f);
  const ring = new THREE.Group(); vg.add(ring); ring.name = 'canyon';
  for (let i = 0; i < 18; i++) { let a = i / 18 * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.2) continue; const r = VILLAGE_R + 8;
    // v1.118.3 bug fixes: the two walls either side of the west road were left standing over the road with no collision (you walked through solid rock); they are now shorter and set back so the road is open
    const wr = Math.sin(a) < -0.9 && Math.abs(Math.cos(a)) < 0.2; const L = wr ? 10 : 16; if (wr) a += Math.cos(a) > 0 ? 0.07 : -0.07; const x = Math.sin(a) * r, z = Math.cos(a) * r;
    const hgt = 18 + (i % 3) * 5; const c = new THREE.Mesh(rockGeo(L, hgt, 9, 40 + i, 6), i % 2 ? sM : sD); c.position.set(x, height(x, z) + hgt / 2 - 2, z); c.rotation.y = a; ring.add(c); addBoxCollider(x, z, L / 2 + 0.6, 5.0, a); } // v1.118.3: box (the ends of each canyon wall were walk-through)
  // palace: a big dome on a drum, the leader's building (replaces the tower look)
  const pal = new THREE.Group(); pal.position.set(0, 0, 24); vg.add(pal);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9, 6, 20), toon(0xe0bb85)); drum.position.y = 3; pal.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(8.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(0xd9ae74)); dome.position.y = 6; pal.add(dome);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const pip = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 2, 6), toon(0x8f6a3e)); pip.rotation.z = Math.PI / 2; pip.rotation.y = a; pip.position.set(Math.sin(a) * 8.6, 4, Math.cos(a) * 8.6); pal.add(pip); }
  out.sign(pal, 0, 4, -9.05, Math.PI, 1.8);
  out.hideTower = true; addCollider(0, 24, 9.4);
  // water tower + cacti
  const wt = new THREE.Group(); wt.position.set(-24, height(-24, -6), -6); vg.add(wt);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6, 0.3), toon(0x8f6a3e)); l.position.set(sx * 1.3, 3, sz * 1.3); wt.add(l); }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 2.6, 12), toon(0xc4935a)); tank.position.y = 7.2; wt.add(tank); addCollider(-24, -6, 2.2);
  const cac = toon(0x5c8a3a); const R = rng(5);
  for (let k = 0; k < 14; k++) { const a = R() * Math.PI * 2, r = 14 + R() * 18; const x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 5 || Math.hypot(x, z - 24) < 12) continue; const c = new THREE.Group(); c.position.set(x, height(x, z), z); const t = new THREE.Mesh(capsule(0.35, 2, 3, 6), cac); t.position.y = 1.3; c.add(t); const arm = new THREE.Mesh(capsule(0.22, 0.8, 3, 6), cac); arm.position.set(0.5, 1.6, 0); c.add(arm); vg.add(c); addCollider(x, z, 0.5); } // v1.118.3: cacti are solid
  out.landmark = ring; out.view = { from: [4, 3, -12], at: [0, 6, 24] };
}

// ---------- Mist: lake, stilt houses, walkways, pagoda gate ----------
function mist(vg, v, hi, out) {
  out.clear = [[-20, -16, 19]];
  const lake = new THREE.Mesh(new THREE.CircleGeometry(16, 28), new THREE.MeshToonMaterial({ color: 0x5f8fa8, transparent: true, opacity: 0.85, emissive: 0x0a2030 })); lake.rotation.x = -Math.PI / 2; lake.position.set(-20, height(-20, -16) + 0.12, -16); vg.add(lake); lake.name = 'mistLake';
  const wood = toon(0x6a5a48), wallM = toon(v.wall), roofM = toon(v.roof);
  for (const [x, z, r] of [[-26, -22, 0.3], [-14, -26, -0.4], [-28, -9, 1.2], [-12, -12, 2]]) {
    const g = new THREE.Group(); g.position.set(x, height(x, z), z); g.rotation.y = r; vg.add(g);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.4, 6), wood); p.position.set(sx * 1.6, 1.2, sz * 1.4); g.add(p); }
    const b = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.4, 3.2), wallM); b.position.y = 3.6; g.add(b);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.8, 4), roofM); rf.rotation.y = Math.PI / 4; rf.position.y = 5.7; g.add(rf);
    addCollider(x, z, 2.4);
  }
  for (let k = 0; k < 9; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.15, 2.2), wood); p.position.set(-8 - k * 1.5, height(-20, -16) + 0.7, -14 - k * 0.3); vg.add(p); }
  // pagoda gate at the plaza
  const pg = new THREE.Group(); pg.position.set(0, 0, 12); vg.add(pg); const red = toon(0x9a2a2a);
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 6, 8), red); c.position.set(sx * 3.5, 3, 0); pg.add(c); }
  for (const [y, w] of [[6.2, 9.5], [5.2, 8]]) { const t = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 0.8), y > 6 ? toon(0x2a2a2a) : red); t.position.y = y; pg.add(t); }
  out.sign(pg, 0, 5.75, -0.45, Math.PI, 0.55);
  for (const sx of [-1, 1]) addCollider(sx * 3.5, 12, 0.6);
  out.fogNear = 18; out.fogFar = 110;
  out.landmark = lake; out.view = { from: [6, 4, -4], at: [-14, 3, -16] };
}

// ---------- Cloud: rock spires with houses on top ----------
function cloud(vg, v, hi, out) {
  const rM = toon(0x8a8f99), rD = toon(0x6e737c), wallM = toon(v.wall), roofM = toon(v.roof);
  const spires = new THREE.Group(); vg.add(spires); spires.name = 'cloudSpires';
  const list = [[-48, 30, 30], [48, 34, 26], [-54, -14, 22], [-40, -46, 24], [0, 58, 40], [-24, 58, 28], [26, 58, 30]];
  list.forEach(([x, z, hgt], i) => {
    const s = new THREE.Mesh(rockGeo(9 + (i % 2) * 3, hgt, 9, 70 + i, 4), i % 2 ? rM : rD); s.position.set(x, height(x, z) + hgt / 2 - 1, z); spires.add(s);
    const top = height(x, z) + hgt - 1; const hs = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 3, 10), wallM); hs.position.set(x, top + 1.5, z); spires.add(hs);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.2, 10), roofM); rf.position.set(x, top + 4.1, z); spires.add(rf); addBoxCollider(x, z, (9 + (i % 2) * 3) / 2 + 0.5, 5.0); // v1.118.3: box (spire corners were walk-through)
    if (i === 4) { out.sign(spires, x, top + 1.8, z - 3.25, Math.PI, 1.3); }
  });
  // clouds
  const cm = new THREE.SpriteMaterial({ map: softDot(), color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false });
  const R = rng(9); for (let k = 0; k < 18; k++) { const s = new THREE.Sprite(cm); s.scale.set(16 + R() * 14, 6 + R() * 4, 1); const a = R() * Math.PI * 2, r = 30 + R() * 40; s.position.set(Math.sin(a) * r, 22 + R() * 18, Math.cos(a) * r + 20); spires.add(s); }
  out.landmark = spires; out.view = { from: [4, 3, -14], at: [0, 22, 50] };
}

// ---------- Stone: mesas + rope bridges + stacked tower ----------
function stone(vg, v, hi, out) {
  const rM = toon(0x8d7b66), rD = toon(0x74644f), rope = toon(0x5a4a34), plank = toon(0x8a6a40);
  const g = new THREE.Group(); vg.add(g); g.name = 'stoneMesas';
  const mesas = [[-34, 44, 18, 14], [0, 62, 26, 20], [34, 46, 20, 15], [-52, 8, 14, 12], [-44, -26, 16, 12]];
  const tops = mesas.map(([x, z, hgt, w], i) => { const m = new THREE.Mesh(rockGeo(w, hgt, w * 0.9, 90 + i, 5), i % 2 ? rM : rD); m.position.set(x, height(x, z) + hgt / 2 - 1, z); g.add(m); addBoxCollider(x, z, w / 2 + 0.45, w * 0.45 + 0.45); return [x, height(x, z) + hgt - 1, z]; }); // v1.118.3: box (mesa corners were walk-through)
  for (const [a, b] of [[0, 1], [1, 2], [0, 3], [2, 4]]) { const A = new THREE.Vector3(...tops[a]), B = new THREE.Vector3(...tops[b]); const mid = A.clone().add(B).multiplyScalar(0.5); mid.y -= 2.5; const len = A.distanceTo(B);
    const n = 14; for (let k = 0; k <= n; k++) { const t = k / n; const p = new THREE.Vector3().lerpVectors(A, B, t); p.y -= Math.sin(t * Math.PI) * 3; const pl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, len / n * 0.8), plank); pl.position.copy(p); pl.lookAt(B.x, p.y, B.z); g.add(pl); }
    for (const sx of [-0.9, 0.9]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, len, 4), rope); r.position.copy(mid); r.position.y += 1.5; r.lookAt(B); r.rotateX(Math.PI / 2); r.translateX(sx); g.add(r); } }
  // stacked leader's tower on the big mesa
  const [tx, ty, tz] = tops[1]; for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(rockGeo(10 - k * 2, 3, 9 - k * 2, 120 + k, 3), k % 2 ? rM : rD); s.position.set(tx, ty + 1.5 + k * 3, tz); g.add(s); }
  out.sign(g, tx, ty + 7.5, tz - 3.6, Math.PI, 1.3);
  // boulders
  const R = rng(13); for (let k = 0; k < 16; k++) { const a = R() * Math.PI * 2, r = 12 + R() * 22; const x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 5 || Math.hypot(x, z - 24) < 10) continue; const br = 0.8 + R() * 1.2; const b = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 0), R() > 0.5 ? rM : rD); b.position.set(x, height(x, z) + 0.5, z); g.add(b); addCollider(x, z, br * 0.85); } // v1.118.3: the plaza boulders had no collision
  out.landmark = g; out.view = { from: [4, 3, -14], at: [0, 16, 50] };
}

// Phone performance: bake every plain static mesh of the landmarks into one mesh per material (dozens of draw calls → a handful).
function mergeStatic(root) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map(); const drop = [];
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry || o.material.transparent || o.name) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) return; g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const key = o.material.uuid; if (!buckets.has(key)) buckets.set(key, { m: o.material, gs: [] }); buckets.get(key).gs.push(g); drop.push(o); });
  for (const o of drop) o.parent.remove(o);
  for (const { m, gs } of buckets.values()) { const merged = mergeGeometries(gs, false); if (!merged) continue; const mesh = new THREE.Mesh(merged, m); mesh.castShadow = true; mesh.receiveShadow = true; root.add(mesh); }
}

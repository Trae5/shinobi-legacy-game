// Builds the 3D world: terrain, village, training ground, forest, river, hills, sky + day/night.
import * as THREE from 'three';
import { toon, basic, rng, softDot, smoothstep, lerp } from './gfx.js';
import { RIN_LOC } from '../core/rinData.js';
import { CEL_SHRINE } from '../core/celData.js';
import { SB_SHRINE } from '../core/sealQuest.js';
import { buildLandmarks } from './villages.js';
import { OW } from '../core/terrain.js'; import { setBack, HUB_SEGS } from '../ow/setback.js'; // v1.121 MAP FIX (rg) HOOK
import { height, riverX, WORLD, VILLAGE_R, LOC, WATER_Y, BRIDGE_Y, addCollider, addBoxCollider, colliders, clearColliders, addTreeCollider, clearTrees } from '../core/terrain.js';

export function buildWorld(scene, village, quality) {
  clearColliders(); clearTrees();
  const root = new THREE.Group(); root.name = 'world'; scene.add(root); root.userData.village = village.id;
  const R = rng(1337);
  const hi = quality === 'high';
  const lanterns = [];

  // ---------- terrain ----------
  const seg = hi ? 200 : 120;
  const geo = new THREE.PlaneGeometry(WORLD * 2, WORLD * 2, seg, seg); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position; const colors = new Float32Array(pos.count * 3);
  const cG = new THREE.Color(village.ground), cG2 = new THREE.Color(village.ground2), cD = new THREE.Color(village.dirt),
    cS = new THREE.Color(0xd8c99a), cR = new THREE.Color(0x8b8f96), cF = new THREE.Color(village.ground2).multiplyScalar(0.72), cSnow = new THREE.Color(0xf4f6fa), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = height(x, z); pos.setY(i, y);
    const n = 0.5 + 0.5 * Math.sin(x * 0.3 + Math.cos(z * 0.21) * 2) * Math.cos(z * 0.17);
    tmp.copy(cG).lerp(cG2, n);
    if (z < -48 && Math.abs(x) < 100) tmp.lerp(cF, smoothstep(-48, -70, z) * 0.9);
    const d = Math.hypot(x, z);
    if (d < VILLAGE_R - 2) { // plaza + paths
      if (d < 12 || Math.abs(x) < 3 || Math.abs(z - 2) < 2.5) tmp.lerp(cD, 0.85);
    }
    if (Math.abs(x) < 2.6 && z < -36 && z > LOC.arena[1] + 14) tmp.lerp(cD, 0.6); // forest road
    if (Math.hypot(x - LOC.arena[0], z - LOC.arena[1]) < 19) tmp.lerp(cD, 0.7);
    const rd = Math.abs(x - riverX(z)); if (rd < 10) tmp.lerp(cS, 1 - smoothstep(5, 10, rd));
    if (y > 14) tmp.lerp(cR, smoothstep(14, 22, y)); if (y > 30) tmp.lerp(cSnow, smoothstep(30, 34, y));
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, toon(0xffffff, { vertexColors: true })); ground.receiveShadow = hi; root.add(ground);

  // ---------- river ----------
  const wgeo = new THREE.PlaneGeometry(26, WORLD * 2, 4, 120); wgeo.rotateX(-Math.PI / 2);
  const wp = wgeo.attributes.position; for (let i = 0; i < wp.count; i++) wp.setX(i, wp.getX(i) + riverX(wp.getZ(i)));
  const water = new THREE.Mesh(wgeo, new THREE.MeshToonMaterial({ color: 0x3fa8e0, transparent: true, opacity: 0.78, emissive: 0x0a3050 }));
  water.position.y = WATER_Y; root.add(water);
  // foam strips
  const foam = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, map: softDot(), transparent: true, depthWrite: false, opacity: 0.8 }));
  const fp = []; for (let i = 0; i < 400; i++) { const z = -WORLD + R() * WORLD * 2; fp.push(riverX(z) + (R() - 0.5) * 8, WATER_Y + 0.05, z); }
  foam.geometry.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); root.add(foam);
  // bridge
  const bz = LOC.bridge[1], bx = riverX(bz);
  const bridge = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(18, 0.3, 4), toon(0x9a6a3a)); deck.position.y = BRIDGE_Y - 0.15; bridge.add(deck);
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(18, 0.15, 0.15), toon(village.roof)); rail.position.set(0, BRIDGE_Y + 0.9, s * 1.9); bridge.add(rail);
    for (let i = -4; i <= 4; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.2, 0.2), toon(0x7a4a2a)); p.position.set(i * 2.1, BRIDGE_Y + 0.4, s * 1.9); bridge.add(p); }
  }
  bridge.position.set(bx, 0, bz); root.add(bridge);

  // ---------- village ----------
  const vg = new THREE.Group(); root.add(vg);
  const wallM = toon(village.wall), roofM = toon(village.roof), trimM = toon(village.trim), winM = toon(0x2a2a34, { emissive: 0x000000, unique: true });
  lanterns.push(winM);
  const lm = buildLandmarks(vg, village, hi); const clearZ = lm.clear || [];
  const houses = [];
  function house(x, z, w, d, h, rot, big = false) {
    if (clearZ.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) return null;
    if (OW.on) { const r0 = Math.hypot(x, z) || 1, p = setBack(HUB_SEGS, x, z, x / r0, z / r0, w / 2, d / 2, rot, 0.8); if (!p) return null; x = p[0]; z = p[1]; } // v1.121 MAP FIX (rg) HOOK: setback, the ring houses slide back off the open world's hub streets (ow/setback.js)
    const g = new THREE.Group(); g.position.set(x, height(x, z), z); g.rotation.y = rot;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallM); body.position.y = h / 2; body.castShadow = hi; body.receiveShadow = hi; g.add(body);
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.4, d + 0.3), trimM); base.position.y = 0.2; g.add(base);
    let roof;
    if (village.roofType === 'gable') {
      // v1.116: same triangular roof prism, built from a 3-sided cylinder (lets the build drop three's whole extrude/shape code)
      const rg = new THREE.CylinderGeometry(1, 1, 1, 3, 1).toNonIndexed(); rg.rotateX(-Math.PI / 2); rg.translate(0, 0.5, 0); rg.scale((w / 2 + 0.6) / 0.8660254, h * 0.55 / 1.5, d + 1.2); rg.computeVertexNormals();
      roof = new THREE.Mesh(rg, roofM); roof.position.set(0, h, 0);
    } else if (village.roofType === 'dome') {
      roof = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * 0.55, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), roofM); roof.position.y = h; roof.scale.set(w / Math.min(w, d), 0.8, d / Math.min(w, d));
    } else if (village.roofType === 'cone') {
      roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, h * 0.7, 8), roofM); roof.position.y = h + h * 0.35;
    } else {
      roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.5, d + 0.6), roofM); roof.position.y = h + 0.25;
      const rim = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, h * 0.35, d * 0.6), wallM); rim.position.y = h + h * 0.17 + 0.5; g.add(rim);
    }
    roof.castShadow = hi; g.add(roof);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2), trimM); door.position.set(0, 1, d / 2 + 0.01); g.add(door);
    for (const sx of [-1, 1]) { const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.8), winM); win.position.set(sx * w * 0.3, h * 0.6, d / 2 + 0.02); g.add(win); }
    if (big) { const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.5, d + 0.2), roofM); band.position.y = h * 0.66; g.add(band); }
    vg.add(g); addBoxCollider(x, z, w / 2 + 0.2, d / 2 + 0.2, rot); g.userData.col = colliders[colliders.length - 1]; /* v1.118.3: box, not a circle (corners were walk-through) */ houses.push(g); // 1.2: a village layout may replace these
    return g;
  }
  // ring of houses
  const spots = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.2; const r = 26 + (i % 2) * 5;
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (Math.abs(x) < 7) continue; // keep N/S roads open
    if (Math.hypot(x - LOC.training[0], z - LOC.training[1]) < 13) continue;
    spots.push([x, z, a]);
  }
  for (const [x, z, a] of spots) house(x, z, 5 + R() * 3, 4.5 + R() * 2, 3.2 + R() * 2.2, a + Math.PI);
  house(-20, -14, 6, 5, 4, Math.PI / 4); house(-18, 16, 5, 5, 3.6, -Math.PI / 3);
  // leader tower
  const tw = new THREE.Group(); tw.position.set(LOC.tower[0], 0, LOC.tower[1]);
  const tb = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.5, 9, 14), wallM); tb.position.y = 4.5; tb.castShadow = hi; tw.add(tb);
  const tr = new THREE.Mesh(village.roofType === 'flat' ? new THREE.CylinderGeometry(6.6, 6.6, 0.8, 14) : new THREE.ConeGeometry(7.5, 4, 14), roofM); tr.position.y = village.roofType === 'flat' ? 9.4 : 11; tw.add(tr);
  const tring = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.25, 6, 24), trimM); tring.rotation.x = Math.PI / 2; tring.position.y = 6; tw.add(tring);
  const sign = new THREE.Mesh(new THREE.CircleGeometry(1.6, 20), toon(0xffffff, { emissive: 0x332200, unique: true })); sign.position.set(0, 7.5, -6.45); sign.rotation.y = Math.PI; tw.add(sign);
  const glyph = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.1, 20, 1, 0, Math.PI * 1.6), basic(village.roof)); glyph.position.set(0, 7.5, -6.47); glyph.rotation.y = Math.PI; tw.add(glyph);
  const tdoor = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3), trimM); tdoor.position.set(0, 1.5, -6.42); tdoor.rotation.y = Math.PI; tw.add(tdoor);
  glyph.visible = false; lm.sign(tw, 0, 7.5, -6.48, Math.PI, 1.55); if (lm.hideTower) tw.visible = false;
  // v1.121 MAP FIX (rg) HOOK: in the open world the office is ~2x the footprint and taller, on the raised plaza (ow/leafCore.js builds the plaza)
  const twS = OW.on ? 1.45 : 1; if (OW.on) { tw.scale.set(1.45, 1.25, 1.45); tw.position.y = 1.2; tw.name = 'hokageOffice'; }
  vg.add(tw); addCollider(LOC.tower[0], LOC.tower[1], 6.8 * twS);
  // wall ring with gates
  const wallSegs = 64; const postM = toon(village.trim);
  const wallGeo = new THREE.BoxGeometry(2 * Math.PI * VILLAGE_R / wallSegs + 0.1, 2.6, 0.6);
  const wallInst = new THREE.InstancedMesh(wallGeo, toon(village.wall), wallSegs); let wi = 0; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v3 = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < wallSegs; i++) {
    const a = (i + 0.5) / wallSegs * Math.PI * 2; const x = Math.sin(a) * VILLAGE_R, z = Math.cos(a) * VILLAGE_R;
    if (Math.abs(x) < 4.5) continue;
    e.set(0, a, 0); q.setFromEuler(e); v3.set(x, height(x, z) + 1.2, z); /* v1.118.3: segments run along the ring (they stood sideways like spokes, poking 1.5 m past the wall's collision on both sides) */ m4.compose(v3, q, s1); wallInst.setMatrixAt(wi++, m4);
  }
  wallInst.count = wi; wallInst.castShadow = hi; if (!OW.on) vg.add(wallInst); // v1.121 MAP FIX (rg) HOOK: no small ring wall inside the open world's great wall
  for (const gz of [-VILLAGE_R, VILLAGE_R]) { // gates
    if (OW.on) continue; // v1.121 MAP FIX (rg) HOOK: ring gates go with the ring
    const gate = new THREE.Group(); gate.position.set(0, 0, gz);
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1, 6, 1), postM); p.position.set(sx * 4.3, 3, 0); gate.add(p); addCollider(sx * 4.3, gz, 0.8); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(11, 0.8, 1.4), roofM); top.position.y = 6.2; gate.add(top);
    const top2 = new THREE.Mesh(new THREE.BoxGeometry(9, 0.4, 0.8), postM); top2.position.y = 5.2; gate.add(top2);
    vg.add(gate);
  }
  // lantern posts
  const lampM = toon(0xffd27a, { emissive: 0x000000, unique: true }); lanterns.push(lampM);
  const lampA = OW.on ? [0.56, 1.01, 2.13, 2.58, 3.70, 4.15, 5.27, 5.72] : null; // v1.121 MAP FIX (rg) HOOK: open world: plaza lamps stand on the plaza rim between the four streets, never in a walkway
  for (let i = 0; i < (lampA ? lampA.length : 10); i++) {
    const a = lampA ? lampA[i] : i / 10 * Math.PI * 2; const lr = lampA ? 13.6 : 13; const x = Math.sin(a) * lr, z = Math.cos(a) * lr;
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 6), postM); pole.position.y = 1.3; g.add(pole);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.45), lampM); lamp.position.y = 2.7; g.add(lamp);
    vg.add(g); addCollider(x, z, 0.18); g.userData.col = colliders[colliders.length - 1]; // v1.118.3: lantern posts are solid
  }
  // mission board
  const board = new THREE.Group(); board.position.set(LOC.board[0], 0, LOC.board[1]); board.rotation.y = OW.on ? Math.atan2(-LOC.board[0], -LOC.board[1]) : -0.3; // v1.121 MAP FIX (rg) HOOK: faces the plaza
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3, 0.25), postM); p.position.set(sx * 1.6, 1.5, 0); board.add(p); }
  const panel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 0.15), toon(0xa8743f)); panel.position.y = 1.9; board.add(panel);
  const broof = new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, 0.9), roofM); broof.position.y = 3.05; board.add(broof);
  const paperCols = [0xfff4d6, 0xffe0e0, 0xe0f0ff, 0xfff4d6];
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.75), toon(paperCols[i])); p.position.set(-1.1 + i * 0.73, 1.9 + (i % 2) * 0.1, 0.09); p.rotation.z = (R() - 0.5) * 0.2; board.add(p); }
  vg.add(board); addCollider(LOC.board[0], LOC.board[1], 1.4);
  // shop stall
  const shop = new THREE.Group(); shop.position.set(LOC.shop[0], 0, LOC.shop[1]); if (OW.on) shop.rotation.y = Math.atan2(-LOC.shop[0], -LOC.shop[1]); // v1.121 MAP FIX (rg) HOOK
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4, 1.1, 1.2), toon(0x9a6a3a)); counter.position.y = 0.55; shop.add(counter);
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 0.2), postM); p.position.set(sx * 1.9, 1.5, -0.4); shop.add(p); }
  const awn = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.15, 2.2), toon(0xd94040)); awn.position.set(0, 3, 0.2); awn.rotation.x = 0.2; shop.add(awn);
  for (let i = 0; i < 5; i++) { const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 8), toon([0x5ab8ff, 0xff6a6a, 0x8ae08a, 0xffd27a, 0xb46bff][i])); jar.position.set(-1.4 + i * 0.7, 1.25, 0); shop.add(jar); }
  vg.add(shop); addCollider(LOC.shop[0], LOC.shop[1], 2);
  // training ground: fence square + posts
  const tg = new THREE.Group(); tg.position.set(LOC.training[0], 0, LOC.training[1]);
  for (let i = 0; i < 4; i++) for (let j = -4; j <= 4; j++) {
    const side = i % 2 === 0 ? 1 : -1; const horiz = i < 2;
    if (!horiz && Math.abs(j) < 2 && side < 0) continue; // opening on west
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1, 5), postM);
    { const lx = horiz ? j * 1.1 : side * 4.6, lz = horiz ? side * 4.6 : j * 1.1; p.position.set(lx, 0.5 + height(OW.on ? LOC.training[0] + lx : LOC.training[0], OW.on ? LOC.training[1] + lz : LOC.training[1]), lz); } /* v1.121 MAP FIX (rg) HOOK: open world: each post on its own ground (they floated on the slope) */ tg.add(p); addCollider(LOC.training[0] + (horiz ? j * 1.1 : side * 4.6), LOC.training[1] + (horiz ? side * 4.6 : j * 1.1), 0.16); // v1.118.3: the training fence is solid (west opening kept)
  }
  if (!OW.on) { for (let k = 0; k < 3; k++) { const log = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 2.2, 7), toon(0x8a5a2a)); log.position.set(3.3, 1.1, -3 + k * 1.2); tg.add(log); } for (let k = 0; k < 3; k++) addCollider(LOC.training[0] + 3.3, LOC.training[1] - 3 + k * 1.2, 0.32); } // v1.118.3: training posts are solid
  else { // v1.121 MAP FIX (rg) HOOK: open world: the three upright posts read as a glitch (Trae); a neat log pile lying on the ground instead
    const lm = toon(0x8a5a2a), gy = height(LOC.training[0] + 3.3, LOC.training[1] - 2); for (const [dz, dy] of [[-0.26, 0], [0.26, 0], [0, 0.44]]) { const log = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 2.2, 8), lm); log.rotation.z = Math.PI / 2; log.position.set(3.3, gy + 0.25 + dy, -2 + dz); log.castShadow = hi; tg.add(log); }
    for (const dx of [-0.75, 0, 0.75]) addCollider(LOC.training[0] + 3.3 + dx, LOC.training[1] - 2, 0.45); }
  vg.add(tg);

  // ---------- trees & rocks (instanced) ----------
  const treeCount = hi ? 1100 : 520;
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.32, 2.4, 5); trunkGeo.translate(0, 1.2, 0);
  const crownGeo = new THREE.ConeGeometry(1.7, 3.2, 6); crownGeo.translate(0, 3.4, 0);
  const crown2Geo = new THREE.ConeGeometry(1.25, 2.4, 6); crown2Geo.translate(0, 4.9, 0);
  const roundGeo = new THREE.IcosahedronGeometry(1.8, 0); roundGeo.translate(0, 3.6, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, toon(0x6b4527), treeCount);
  const crowns = new THREE.InstancedMesh(crownGeo, toon(village.tree), treeCount);
  const crowns2 = new THREE.InstancedMesh(crown2Geo, toon(new THREE.Color(village.tree).multiplyScalar(1.2).getHex()), treeCount);
  const rounds = new THREE.InstancedMesh(roundGeo, toon(new THREE.Color(village.tree).offsetHSL(0.03, 0, 0.05).getHex()), treeCount);
  let tc = 0, rc = 0; const col = new THREE.Color();
  const clear = [[LOC.arena, 22], [LOC.campA, 11], [LOC.campB, 11], [RIN_LOC.temple, 27], [RIN_LOC.tower, 7], [LOC.district, 32], [[-55, 0], 10]]; // 1.2 district + its road
  let tries = 0;
  while (tc + rc < treeCount && tries++ < treeCount * 8) {
    let x, z;
    const inForest = R() < 0.72;
    if (inForest) { x = (R() - 0.5) * 190; z = -50 - R() * 140; } else { x = (R() - 0.5) * 380; z = (R() - 0.5) * 380; }
    if (Math.hypot(x, z) < VILLAGE_R + 6) continue;
    if (Math.abs(x - riverX(z)) < 8) continue;
    if (Math.abs(x) < 4 && z < -36 && z > LOC.arena[1]) continue;
    if (clear.some(([c, r]) => Math.hypot(x - c[0], z - c[1]) < r)) continue;
    const y = height(x, z); if (y > 26) continue;
    const s = 0.8 + R() * 0.7; e.set(0, R() * 6.28, 0); q.setFromEuler(e); v3.set(x, y - 0.1, z); m4.compose(v3, q, new THREE.Vector3(s, s * (0.9 + R() * 0.4), s));
    const onShrine = Math.hypot(x - CEL_SHRINE[0], z - CEL_SHRINE[1]) < 19 || Math.hypot(x - SB_SHRINE[0], z - SB_SHRINE[1]) < 14; // v1.118.3: no trees growing through the Celestial / Sealing shrine floors (same random draws)
    if (onShrine) m4.makeScale(0, 0, 0).setPosition(0, -60, 0);
    if (R() < 0.6) { trunks.setMatrixAt(tc + rc, m4); crowns.setMatrixAt(tc, m4); crowns2.setMatrixAt(tc, m4); col.setHSL(0, 0, 0.85 + R() * 0.3); crowns.setColorAt(tc, col); tc++; }
    else { trunks.setMatrixAt(tc + rc, m4); rounds.setMatrixAt(rc, m4); col.setHSL(0, 0, 0.85 + R() * 0.3); rounds.setColorAt(rc, col); rc++; }
    if (!onShrine) addTreeCollider(x, z, 0.45 * s);
  }
  trunks.count = tc + rc; crowns.count = tc; crowns2.count = tc; rounds.count = rc;
  for (const m of [trunks, crowns, crowns2, rounds]) { m.castShadow = hi; m.frustumCulled = false; root.add(m); }
  const rockGeo = new THREE.DodecahedronGeometry(1, 0); const rocks = new THREE.InstancedMesh(rockGeo, toon(0x8d8f99), 140);
  for (let i = 0; i < 140; i++) {
    let x = (R() - 0.5) * 380, z = (R() - 0.5) * 380; if (Math.hypot(x, z) < VILLAGE_R + 4) { x += 60; }
    const s = 0.4 + R() * 1.6; e.set(R(), R() * 6, R()); q.setFromEuler(e); v3.set(x, height(x, z) + s * 0.2, z); m4.compose(v3, q, new THREE.Vector3(s, s * 0.7, s));
    // v1.118.3 bug fixes: boulders were ghosts (no collision) and some sat in the river, on the forest road or inside the camps/district; same random draws, so the rest of the world is unchanged
    const bad = Math.hypot(x, z) < VILLAGE_R + 6 || Math.abs(x - riverX(z)) < 9 || (Math.abs(x) < 5 && z < -36 && z > LOC.arena[1]) || clear.some(([c, r]) => Math.hypot(x - c[0], z - c[1]) < r + 2) || (Math.abs(z - LOC.bridge[1]) < 6 && x > 30 && x < 80);
    if (bad) m4.makeScale(0, 0, 0).setPosition(0, -60, 0); else if (s > 0.9) addTreeCollider(x, z, s * 0.82);
    rocks.setMatrixAt(i, m4);
  }
  rocks.frustumCulled = false; root.add(rocks);
  // grass tufts in high quality
  if (hi && !OW.on) { // v1.121 MAP FIX (rg) HOOK: the open world has its own instanced grass (ow/grass.js) that keeps off the streets; these cones stood on the paving
    const gGeo = new THREE.ConeGeometry(0.12, 0.5, 3); gGeo.translate(0, 0.25, 0);
    const grass = new THREE.InstancedMesh(gGeo, toon(new THREE.Color(village.ground).multiplyScalar(0.85).getHex()), 2500);
    for (let i = 0; i < 2500; i++) {
      const x = (R() - 0.5) * 240, z = (R() - 0.5) * 240; const y = height(x, z);
      if (Math.hypot(x, z) < 14 || Math.abs(x - riverX(z)) < 7) { v3.set(0, -50, 0); } else v3.set(x, y, z);
      e.set(0, R() * 6, 0); q.setFromEuler(e); m4.compose(v3, q, s1); grass.setMatrixAt(i, m4);
    }
    grass.frustumCulled = false; root.add(grass);
  }
  // camp tents + boss shrine
  for (const c of [LOC.campA, LOC.campB]) {
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1; const x = c[0] + Math.cos(a) * 6, z = c[1] + Math.sin(a) * 6;
      const tent = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.2, 4), toon(0x5a4a3a)); tent.position.set(x, height(x, z) + 1.1, z); tent.rotation.y = a; root.add(tent); addCollider(x, z, 1.5);
    }
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 6), toon(0xff7a2f, { emissive: 0xff5a10 })); fire.position.set(c[0], height(c[0], c[1]) + 0.45, c[1]); root.add(fire);
  }
  const shrine = new THREE.Group(); shrine.position.set(LOC.arena[0], height(LOC.arena[0], LOC.arena[1]), LOC.arena[1]);
  for (let k = 0; k < 8; k++) { if (k === 2) continue; const a = k / 8 * Math.PI * 2; const p = new THREE.Mesh(new THREE.BoxGeometry(1, 4 + (k % 3), 1), toon(0x6d6a73)); p.position.set(Math.cos(a) * 18, 2, Math.sin(a) * 18); p.rotation.y = -a; shrine.add(p); addCollider(LOC.arena[0] + Math.cos(a) * 18, LOC.arena[1] + Math.sin(a) * 18, 0.9); }
  const torii = new THREE.Group(); torii.position.set(0, 0, 18);
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 6, 8), toon(0xb02020)); p.position.set(sx * 3, 3, 0); torii.add(p); }
  const tt = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.5, 0.7), toon(0x222222)); tt.position.y = 6.1; torii.add(tt);
  const tt2 = new THREE.Mesh(new THREE.BoxGeometry(7, 0.35, 0.5), toon(0xb02020)); tt2.position.y = 5.2; torii.add(tt2);
  shrine.add(torii); root.add(shrine); for (const sx of [-1, 1]) addCollider(LOC.arena[0] + sx * 3, LOC.arena[1] + 18, 0.45); // v1.118.3: torii pillars are solid

  // ---------- sky ----------
  const sky = new THREE.Group(); scene.add(sky);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(9, 20), basic(0xfff1b0, { fog: false })); sky.add(sun);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(6, 20), basic(0xe8eeff, { fog: false })); sky.add(moon);
  const starG = new THREE.BufferGeometry(); const sp = [];
  for (let i = 0; i < 600; i++) { const th = R() * Math.PI * 2, ph = R() * Math.PI * 0.45; sp.push(Math.cos(th) * Math.sin(ph) * 380, Math.cos(ph) * 380, Math.sin(th) * Math.sin(ph) * 380); }
  starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const starM = new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const stars = new THREE.Points(starG, starM); sky.add(stars);
  const clouds = new THREE.Group(); sky.add(clouds);
  const cloudM = toon(0xffffff, { transparent: true, opacity: 0.92, fog: false });
  for (let i = 0; i < 14; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(4 + R() * 4, 0), cloudM); b.position.set(k * 5 - 8, R() * 2, R() * 4); b.scale.y = 0.55; c.add(b); }
    c.position.set((R() - 0.5) * 500, 70 + R() * 30, (R() - 0.5) * 500); clouds.add(c);
  }

  // lights
  const hemi = new THREE.HemisphereLight(0xdff2ff, 0x5a6a40, 1.1); scene.add(hemi);
  const sunL = new THREE.DirectionalLight(0xfff2d8, 2.2); scene.add(sunL); scene.add(sunL.target);
  if (hi) { sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); const sc = sunL.shadow.camera; sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.near = 1; sc.far = 200; sunL.shadow.bias = -0.0008; sunL.shadow.normalBias = 0.045; if (OW.on) { sunL.shadow.bias = -0.0003; sunL.shadow.radius = 2.5; } } // v1.121 MAP FIX (rg) HOOK: normalBias kills the striped shadow acne

  const daySky = new THREE.Color(village.sky), nightSky = new THREE.Color(0x0b1430), duskSky = new THREE.Color(0xff9a6a), dayFog = new THREE.Color(village.fog);
  scene.background = daySky.clone(); scene.fog = new THREE.Fog(dayFog.clone(), 40, 200);
  const cSky = new THREE.Color(), ldTmp = new THREE.Vector3();

  // time: 0..1 (0.25 sunrise, 0.5 noon, 0.75 sunset)
  function update(time, focus, dt, drawDistance) {
    const ang = (time - 0.25) * Math.PI * 2; const sy = Math.sin(ang), sx = Math.cos(ang);
    const dayK = smoothstep(-0.15, 0.25, sy); const duskK = Math.max(0, 1 - Math.abs(sy) * 4) * 0.7;
    cSky.copy(nightSky).lerp(daySky, dayK).lerp(duskSky, duskK * (sy > -0.1 ? 1 : 0.3));
    scene.background.copy(cSky); scene.fog.color.copy(cSky).lerp(dayFog, dayK * 0.5);
    scene.fog.far = drawDistance; scene.fog.near = drawDistance * 0.3;
    sunL.intensity = lerp(0.12, 2.3, dayK); sunL.color.setHSL(0.1, 0.6, lerp(0.75, 0.9, dayK));
    hemi.intensity = lerp(0.45, 1.15, dayK); hemi.color.setHSL(lerp(0.62, 0.55, dayK), 0.5, lerp(0.55, 0.9, dayK));
    const lightDir = sy > -0.05 ? ldTmp.set(sx, Math.max(sy, 0.15), 0.35) : ldTmp.set(-sx, Math.max(-sy, 0.2), -0.3); // v1.120.9: no per-frame Vector3
    if (sy <= -0.05) { sunL.intensity = 0.55; sunL.color.set(0x9ab0ff); }
    sunL.position.copy(focus).addScaledVector(lightDir.normalize(), 80); sunL.target.position.copy(focus);
    sky.position.copy(focus);
    sun.position.set(sx * 300, sy * 300, 60); sun.lookAt(focus.x, focus.y, focus.z); sun.visible = sy > -0.1;
    moon.position.set(-sx * 300, -sy * 300, -60); moon.lookAt(focus.x, focus.y, focus.z); moon.visible = sy < 0.1;
    sun.position.add(focus).sub(sky.position); moon.position.add(focus).sub(sky.position);
    starM.opacity = 1 - smoothstep(-0.25, 0.05, sy);
    const night = 1 - dayK; for (const l of lanterns) l.emissive.setRGB(1 * night, 0.75 * night, 0.35 * night);
    clouds.children.forEach((c, i) => { c.position.x += dt * (1 + i % 3); if (c.position.x > 260) c.position.x = -260; });
    water.material.emissive.setRGB(0.04, 0.19 + 0.02 * Math.sin(performance.now() / 600), 0.31);
    return { night };
  }
  function dispose() {
    scene.remove(root); scene.remove(sky); scene.remove(hemi); scene.remove(sunL); scene.remove(sunL.target);
    root.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  }
  return { update, dispose, root, landmarks: lm, houses, vg };
}

// World layout + terrain height. Pure math so gameplay (collision, AI) and rendering share it.
import { RIN_LOC } from './rinData.js';
import { CEL_SHRINE } from './celData.js';
import { owHeight, owGround, owSetHub } from '../ow/height.js'; // 1.2 open world
import { OW_HALF, HUB_HALF, regionName, villageAt } from '../ow/regions.js';
import { rel } from '../ow/spots.js';
// 1.2 OPEN WORLD switch: one seamless 4.8 km world around the classic hub (localStorage slOw = '0' falls back to the classic map)
export const OW = { on: (() => { try { return localStorage.getItem('slOw') !== '0'; } catch (e) { return true; } })() };
export const WORLD = 200; // half-size in meters
export const VILLAGE_R = 38;
export const LOC = {
  village: [0, 0], board: [8, 1.5], shop: [-10, 1.5], tower: [0, 24], training: [24, 6],
  forest: [0, -95], campA: [-18, -82], campB: [24, -112], arena: [0, -168], bridge: [56, 6],
  gateN: [0, -38], gateS: [0, 38],
  district: [-72, 0], // 1.2: each village's new district, out the west gate (flat clearing)
};
// v1.121 MAP FIX (rg) HOOK: open-world-only Leaf heart layout. The Hokage office moves up to a raised plaza in front of the Guardian Cliff
// (the head of the main street), the mission board + shop stall move to the plaza edges, the small training ground and the Training
// Fields leave the streets for their own fenced yards. Classic map (slOw = '0') keeps every old position.
export const LOC0 = JSON.parse(JSON.stringify(LOC));
if (OW.on) Object.assign(LOC, { tower: [0, 38], board: [11.5, -10.5], shop: [-11.5, -10.5], training: [27, 16], district: [-74, 34] });
export function riverX(z) { return 58 + 10 * Math.sin(z * 0.028) + 4 * Math.sin(z * 0.071 + 1.3); }
function ss(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

export function baseNoise(x, z) {
  return 1.6 * Math.sin(x * 0.045) * Math.cos(z * 0.038) + 0.9 * Math.sin(x * 0.11 + z * 0.07) + 0.5 * Math.cos(x * 0.19 - z * 0.23) + 0.6 * Math.sin(z * 0.09 + 2);
}
export function height(x, z) { if (!OW.on) return hubHeight(x, z); return Math.abs(x) < HUB_HALF && Math.abs(z) < HUB_HALF ? owHeight(x, z) : owGround(x, z); }
function hubHeight(x, z) {
  const d = Math.hypot(x, z);
  let h = (baseNoise(x, z) + 3.2) * 0.7 * ss(VILLAGE_R + 4, VILLAGE_R + 26, d);
  // rolling hills east beyond the river, and south
  h += ss(70, 130, x) * (6 + 4 * Math.sin(z * 0.05));
  h += ss(60, 140, z) * (5 + 3 * Math.cos(x * 0.06));
  // mountains at the world edge
  const edge = Math.max(Math.abs(x), Math.abs(z));
  if (!OW.on) h += ss(150, 198, edge) * (28 + 8 * Math.sin(x * 0.05 + z * 0.04)); // 1.2: the open world replaces the edge mountains
  // flat clearings: arena, camps
  for (const [cx, cz, r] of [[LOC.arena[0], LOC.arena[1], 20], [LOC.campA[0], LOC.campA[1], 10], [LOC.campB[0], LOC.campB[1], 10], [RIN_LOC.temple[0], RIN_LOC.temple[1], 24], [RIN_LOC.tower[0], RIN_LOC.tower[1], 6], [LOC.district[0], LOC.district[1], 24]]) {
    const k = ss(r, r + 10, Math.hypot(x - cx, z - cz)); h = h * k + 1.2 * (1 - k);
  }
  // river channel
  const rd = Math.abs(x - riverX(z));
  const rk = ss(3.5, 9, rd); h = h * rk + (-1.6) * (1 - rk);
  return h;
}
export const WATER_Y = -0.55;
export function inRiver(x, z) { if (OW.on && (Math.abs(x) > HUB_HALF - 40 || Math.abs(z) > HUB_HALF - 40)) return height(x, z) < WATER_Y + 0.3 && groundAt(x, z) < WATER_Y + 0.4; return Math.abs(x - riverX(z)) < 5 && height(x, z) < WATER_Y + 0.3; }
export function onBridge(x, z) { const [bx, bz] = LOC.bridge; return Math.abs(z - bz) < 2.2 && Math.abs(x - riverX(bz)) < 9; }
export const BRIDGE_Y = 0.9;
export function groundAt(x, z) { if (onBridge(x, z)) return Math.max(BRIDGE_Y, height(x, z)); const g = Math.max(height(x, z), WATER_Y - 0.35); return pads.length ? padAt(x, z, g) : g; }
owSetHub(hubHeight, riverX); // 1.2: the open world wraps the classic hub ground
// v1.118.3 bug fixes: walkable platforms (pads) lift the ground so players stand ON a raised stone floor instead of sinking into it
export const pads = [];
// 1.2: pads are also hashed in 32 m cells (the open world adds hundreds: bridge decks, piers, terraces); the list stays for old readers
const PC = 32, pgrid = new Map();
function padHash(p) { const r = p.r; for (let i = Math.floor((p.x - r) / PC); i <= Math.floor((p.x + r) / PC); i++) for (let j = Math.floor((p.z - r) / PC); j <= Math.floor((p.z + r) / PC); j++) { const k = i * 8192 + j; let l = pgrid.get(k); if (!l) pgrid.set(k, l = []); l.push(p); } }
export function addPad(x, z, r, top) { const p = { x, z, r, top }; pads.push(p); padHash(p); return p; }
// a walkable deck: a box (hw x hd, rotated) whose top runs y0 -> y1 along its length with an arch of `arch` m (bridges, ramps, piers)
export function addDeck(x, z, hw, hd, rot, y0, y1, arch = 0) { const p = { x, z, r: Math.hypot(hw, hd), deck: true, hw, hd, cs: Math.cos(rot), sn: Math.sin(rot), y0, y1, arch }; pads.push(p); padHash(p); return p; }
export function removePad(p) { const i = pads.indexOf(p); if (i >= 0) pads.splice(i, 1); for (const l of pgrid.values()) { const j = l.indexOf(p); if (j >= 0) l.splice(j, 1); } }
// a mound (ellipsoid cap, e.g. a sand dune): its surface is the ground, so you walk up and over it instead of through it
export function addMound(x, z, cy, rx, ry, rz, rot = 0) { const p = { x, z, r: Math.max(rx, rz), m: true, cy, rx, ry, rz, cs: Math.cos(rot), sn: Math.sin(rot) }; pads.push(p); padHash(p); }
function padAt(x, z, g) { const l = pgrid.get(Math.floor(x / PC) * 8192 + Math.floor(z / PC)); if (!l) return g; for (const p of l) { if (Math.abs(x - p.x) >= p.r || Math.abs(z - p.z) >= p.r) continue;
  if (p.deck) { const dx = x - p.x, dz = z - p.z, lx = dx * p.cs - dz * p.sn, lz = dx * p.sn + dz * p.cs; if (Math.abs(lx) > p.hw || Math.abs(lz) > p.hd) continue; const t = (lz / p.hd + 1) / 2; const y = p.y0 + (p.y1 - p.y0) * t + p.arch * Math.sin(t * Math.PI); if (y > g) g = y; continue; }
  if (p.m) { const dx = x - p.x, dz = z - p.z, lx = (dx * p.cs - dz * p.sn) / p.rx, lz = (dx * p.sn + dz * p.cs) / p.rz, k = 1 - lx * lx - lz * lz; if (k > 0) { const y = p.cy + p.ry * Math.sqrt(k); if (y > g) g = y; } continue; }
  if (Math.hypot(x - p.x, z - p.z) < p.r && p.top > g) g = p.top; } return g; }

export function zoneName(x, z) { const n = hubZone(x, z); if (!OW.on || (n !== 'Village' && n !== 'Hills' && n !== 'Mountains' && n !== 'Kawa River' && n !== 'Whispering Forest')) return n;
  if (n === 'Village') return 'Hidden Leaf · Hokage Ward'; if (n === 'Kawa River' && Math.abs(x) < HUB_HALF && Math.abs(z) < HUB_HALF) return n; return OW.zone ? OW.zone(x, z) : regionName(x, z); }
const SBS = rel('seal', 150, -150);
function hubZone(x, z) {
  const d = Math.hypot(x, z);
  if (Math.hypot(x - LOC.arena[0], z - LOC.arena[1]) < 26) return 'Severed Shrine';
  if (Math.hypot(x - LOC.training[0], z - LOC.training[1]) < 10) return 'Training Ground';
  if (Math.hypot(x - RIN_LOC.temple[0], z - RIN_LOC.temple[1]) < 30) return 'Rin Temple Ruins';
  if (Math.hypot(x - RIN_LOC.tower[0], z - RIN_LOC.tower[1]) < 10) return 'Abandoned Watchtower';
  if (Math.hypot(x - CEL_SHRINE[0], z - CEL_SHRINE[1]) < 22) return 'Celestial Shrine'; // v1.118.3: the HUD said "Hills" at both shrines
  if (Math.hypot(x - SBS[0], z - SBS[1]) < 16) return 'Old Sealing Shrine'; // = SB_SHRINE (core/sealQuest.js); v1.120.24j: the open-world crater, not the old hub spot
  if (d < VILLAGE_R + 2) return 'Village';
  if (Math.abs(x - riverX(z)) < 10) return 'Kawa River';
  if (z < -48 && Math.abs(x) < 100) return 'Whispering Forest';
  if (Math.max(Math.abs(x), Math.abs(z)) > 150) return 'Mountains';
  return 'Hills';
}

// Static colliders (circles) — buildings register here at world build time.
export const colliders = [];
export function addCollider(x, z, r) { colliders.push({ x, z, r }); }
// v1.118.3 bug fixes: box collider for square buildings (a circle left the corners walk-through and made invisible walls on the long sides).
// r stays the bounding radius so every circle-only reader (camera, free-spot checks) keeps working.
export function addBoxCollider(x, z, hw, hd, rot = 0) { const c = { x, z, r: Math.hypot(hw, hd), hw, hd, cs: Math.cos(rot), sn: Math.sin(rot) }; colliders.push(c); return c; }
// c.off: a building the Full Beast smashed (game/smash.js), walk-through until it rebuilds
export function inCollider(c, x, z, pad = 0) { if (c.off) return false; const dx = x - c.x, dz = z - c.z; if (c.hw === undefined) return Math.hypot(dx, dz) < c.r + pad; const lx = dx * c.cs - dz * c.sn, lz = dx * c.sn + dz * c.cs; return Math.abs(lx) < c.hw + pad && Math.abs(lz) < c.hd + pad; }
export function clearColliders() { colliders.length = 0; pads.length = 0; pgrid.clear(); }
// Spatial hash for tree colliders
const grid = new Map(); const CELL = 8;
export function addTreeCollider(x, z, r) { const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); if (!grid.has(k)) grid.set(k, []); grid.get(k).push({ x, z, r }); }
export function clearTrees() { grid.clear(); }
export function removeTreesWhere(fn) { for (const l of grid.values()) for (let i = l.length - 1; i >= 0; i--) if (fn(l[i].x, l[i].z)) l.splice(i, 1); } // 1.2: the open world clears hub trees off its streets
// 1.2 open world: static world colliders (walls, buildings, rocks, rails) in a 16 m hash; boxes go in every cell they touch.
const OC = 16; export const ogrid = new Map(); let oseq = 0;
export function addWorldCollider(c) { c.r = c.r || Math.hypot(c.hw || 0, c.hd || 0); if (c.hw !== undefined && c.cs === undefined) { c.cs = Math.cos(c.rot || 0); c.sn = Math.sin(c.rot || 0); } c.id = ++oseq; const R = c.r;
  for (let i = Math.floor((c.x - R) / OC); i <= Math.floor((c.x + R) / OC); i++) for (let j = Math.floor((c.z - R) / OC); j <= Math.floor((c.z + R) / OC); j++) { const k = i * 8192 + j; let l = ogrid.get(k); if (!l) ogrid.set(k, l = []); l.push(c); } return c; }
export function removeWorldCollider(c) { const R = c.r; for (let i = Math.floor((c.x - R) / OC); i <= Math.floor((c.x + R) / OC); i++) for (let j = Math.floor((c.z - R) / OC); j <= Math.floor((c.z + R) / OC); j++) { const l = ogrid.get(i * 8192 + j); if (!l) continue; const n = l.indexOf(c); if (n >= 0) l.splice(n, 1); } }
export function worldCollidersNear(x, z) { return ogrid.get(Math.floor(x / OC) * 8192 + Math.floor(z / OC)) || null; }
export function resolveCollision(pos, radius) {
  const tryC = c => {
    if (c.hw !== undefined) { // oriented box: push out along the shallow side
      const dx = pos.x - c.x, dz = pos.z - c.z; let lx = dx * c.cs - dz * c.sn, lz = dx * c.sn + dz * c.cs; const ex = c.hw + radius, ez = c.hd + radius;
      if (Math.abs(lx) >= ex || Math.abs(lz) >= ez) return; if (ex - Math.abs(lx) < ez - Math.abs(lz)) lx = lx < 0 ? -ex : ex; else lz = lz < 0 ? -ez : ez;
      pos.x = c.x + lx * c.cs + lz * c.sn; pos.z = c.z - lx * c.sn + lz * c.cs; return;
    }
    const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz), m = c.r + radius;
    if (d < m && d > 1e-4) { pos.x = c.x + dx / d * m; pos.z = c.z + dz / d * m; }
  };
  for (const c of colliders) if (!c.off && Math.abs(pos.x - c.x) < c.r + radius + 1 && Math.abs(pos.z - c.z) < c.r + radius + 1) tryC(c);
  const cx = Math.floor(pos.x / CELL), cz = Math.floor(pos.z / CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const l = grid.get((cx + i) + ',' + (cz + j)); if (l) l.forEach(tryC);
  }
  if (OW.on) { const l = ogrid.get(Math.floor(pos.x / OC) * 8192 + Math.floor(pos.z / OC)); if (l) for (const c of l) { if (c.top !== undefined && pos.y > groundAt(c.x, c.z) + c.top) continue; tryC(c); } }
  // village wall ring with two gates (north & south), unless above it
  const d = Math.hypot(pos.x, pos.z);
  if (!OW.on && d > VILLAGE_R - 1 - radius && d < VILLAGE_R + 1 + radius && pos.y < groundAt(pos.x, pos.z) + 2.2) { // v1.121 MAP FIX (rg) HOOK: the open world's great wall replaces the small ring
    const inGate = Math.abs(pos.x) < 4 || (pos.x < 0 && Math.abs(pos.z) < 4); // north/south gates + the 1.2 west gate (every village's district road)
    if (!inGate) { const t = d < VILLAGE_R ? VILLAGE_R - 1 - radius : VILLAGE_R + 1 + radius; pos.x *= t / d; pos.z *= t / d; }
  }
  // v1.118.3 bug fixes: the bridge rails hold you on the deck (you used to walk straight through them into the river)
  { const [bx0, bz] = LOC.bridge; const dz = pos.z - bz; if (Math.abs(dz) < 2.4 && pos.y > BRIDGE_Y - 0.4 && Math.abs(pos.x - riverX(bz)) < 8.6) { const inner = 1.82 - radius, outer = 1.98 + radius; if (Math.abs(dz) < 1.9) { if (Math.abs(dz) > inner) pos.z = bz + Math.sign(dz) * inner; } else if (Math.abs(dz) < outer) pos.z = bz + Math.sign(dz) * outer; } }
  const lim = OW.on ? OW_HALF - 8 : WORLD - 8; pos.x = Math.max(-lim, Math.min(lim, pos.x)); pos.z = Math.max(-lim, Math.min(lim, pos.z));
}

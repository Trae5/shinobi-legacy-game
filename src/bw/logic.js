// v1.120.24g BLEACH WORLD: layout + terrain math (pure, no three, no DOM; unit-tested in test/_bw_unit.mjs).
// The map is the SAME size as the shinobi open world (OW_HALF, 4.8 km x 4.8 km). North is -z, like the shinobi world.
// Zones: Seireitei (walled white city, north) inside Rukongai (outer districts), the Senkaimon Crossroads (centre),
// Karakura Town (south-east, the World of the Living) and Hueco Mundo (south-west, night desert + Las Noches).
// Later work (races, Hollows, NPCs, quests) adds data here and builders in src/bw/; saves stay additive (profile.bw).
import { OW_HALF } from '../ow/regions.js';
export const BW_HALF = OW_HALF;
export const SS = [0, -1250], SS_R = 560, SS_H = 26;            // Seireitei centre, wall radius, plateau height
export const RK_R = 1150;                                          // Rukongai outer radius (around SS)
export const KK = { x0: 520, x1: 2000, z0: 420, z1: 1900, h: 3 }; // Karakura Town rectangle
export const LN = [-1380, 1380], LN_R = 260;                       // Las Noches dome
export const GATE = [0, 60];                                       // the Senkaimon at the crossroads (spawn)
export const PASS_Z = 1160;                                        // the Garganta pass through the ridge between Karakura and Hueco Mundo
export const QC = [-1640, -1640], QC_R = 420, QC_H = 34;         // the Quincy Territory (north-west corner, ancient stone city on a plateau)
export const riverX = (z) => 1260 + 70 * Math.sin(z / 260);        // Karakura's river (runs north-south)
export const ZONES = {
  seireitei: { name: 'Seireitei', sub: 'Soul Society', col: '#f2efe6' },
  rukongai: { name: 'Rukongai', sub: 'Soul Society · outer districts', col: '#d8b98a' },
  quincy: { name: 'Quincy Territory', sub: 'The hidden Quincy city', col: '#cfe6ff' },
  crossroads: { name: 'Senkaimon Crossroads', sub: 'Between the worlds', col: '#c9d6ff' },
  karakura: { name: 'Karakura Town', sub: 'World of the Living', col: '#ffb46a' },
  hueco: { name: 'Hueco Mundo', sub: 'World of Hollows', col: '#b9c6ff' },
};
// ZONE REGISTRY for later phases (races, factions, Hollows, NPCs, quests, bosses): named locations every system can look up.
// kind: 'spawn' (a race/faction spawn point), 'hq', 'poi' (built on the map now), 'spare' (open ground reserved for a later builder).
// The map builders read the same coordinates, so a spot always sits on/next to what is drawn there.
export const SPOTS = {
  // Seireitei (Soul Reapers)
  ss_central: { zone: 'seireitei', name: 'Central Command', x: 0, z: -1250, kind: 'hq' },                 // the white tower + plaza
  ss_gate_s: { zone: 'seireitei', name: 'South Gate', x: 0, z: -1250 + SS_R - 12, kind: 'poi' },
  ss_sokyoku: { zone: 'seireitei', name: 'Execution Hill', x: 190, z: -1490, kind: 'poi' },
  ss_training: { zone: 'seireitei', name: 'Training Grounds', x: -300, z: -1020, kind: 'spare' },
  ss_academy: { zone: 'seireitei', name: 'Soul Reaper Academy', x: 330, z: -1000, kind: 'spare' },
  ss_prison: { zone: 'seireitei', name: 'Underground Prison', x: -200, z: -1560, kind: 'spare' },     // entrance building later; the dungeon is a separate scene
  // Rukongai
  rk_west1: { zone: 'rukongai', name: 'West Rukongai · District 1', x: -700, z: -1250, kind: 'poi' },
  rk_south1: { zone: 'rukongai', name: 'South Rukongai · District 1', x: 0, z: -580, kind: 'poi' },
  rk_east1: { zone: 'rukongai', name: 'East Rukongai · District 1', x: 700, z: -1250, kind: 'poi' },
  rk_far: { zone: 'rukongai', name: 'Outer District 80', x: -900, z: -480, kind: 'spare' },
  // Karakura Town (the World of the Living)
  kk_school: { zone: 'karakura', name: 'Karakura High School', x: 1500, z: 640, kind: 'poi' },
  kk_clinic: { zone: 'karakura', name: 'Kurosaki Clinic', x: 980, z: 1000, kind: 'poi' },
  kk_shop: { zone: 'karakura', name: 'Urahara Shop', x: 1680, z: 1500, kind: 'poi' },
  kk_downtown: { zone: 'karakura', name: 'Downtown', x: 1560, z: 1120, kind: 'poi' },
  kk_river: { zone: 'karakura', name: 'Riverside', x: 1260, z: 1300, kind: 'poi' },
  kk_abandoned: { zone: 'karakura', name: 'Abandoned Block', x: 760, z: 1760, kind: 'poi' },
  kk_hot1: { zone: 'karakura', name: 'Park (Hollow hotspot)', x: 840, z: 1360, kind: 'spare' },
  kk_hot2: { zone: 'karakura', name: 'Rail Yard (Hollow hotspot)', x: 1880, z: 1820, kind: 'spare' },
  // Hueco Mundo (Hollows / Arrancar)
  hm_lasnoches: { zone: 'hueco', name: 'Las Noches', x: LN[0], z: LN[1], kind: 'hq' },
  hm_nest1: { zone: 'hueco', name: 'Hollow Nest', x: -700, z: 700, kind: 'spare' },
  hm_nest2: { zone: 'hueco', name: 'Hollow Nest', x: -1900, z: 800, kind: 'spare' },
  hm_menos: { zone: 'hueco', name: 'Menos Forest', x: -760, z: 1800, kind: 'poi' },                   // giant quartz trees around a sunken pit
  hm_caves: { zone: 'hueco', name: 'Sand Caves', x: -1950, z: 1950, kind: 'poi' },                    // cave mouth now; the caves are a separate scene later
  // Quincy Territory
  qc_hall: { zone: 'quincy', name: 'Hall of the Quincy', x: QC[0], z: QC[1], kind: 'hq' },
  qc_training: { zone: 'quincy', name: 'Quincy Training Ground', x: QC[0] + 230, z: QC[1] + 150, kind: 'poi' },
  qc_archive: { zone: 'quincy', name: 'Ancient Archive', x: QC[0] - 190, z: QC[1] + 210, kind: 'spare' },
  // between the worlds
  x_senkaimon: { zone: 'crossroads', name: 'Senkaimon', x: 0, z: 60, kind: 'poi' },
  x_garganta: { zone: 'crossroads', name: 'Garganta Pass', x: 0, z: 1160, kind: 'poi' },
  x_inner: { zone: null, name: 'Inner World (Zanpakuto spirit)', x: 0, z: 0, kind: 'dimension' },      // its own scene later (like the shinobi Inner Realm), not on this map
};
// spawn points per zone ([x, z, camera yaw]; yaw 0 looks north); a later race picker maps race -> zone (soul reaper -> seireitei, hollow -> hueco, quincy -> quincy, human -> karakura)
export const SPAWNS = { crossroads: [0, 128, 0], seireitei: [0, -1100, 0], rukongai: [0, -620, 0], karakura: [900, 760, -2.07], hueco: [-1100, 900, 2.62], quincy: [-1500, -1450, 0.64] };
export const RACE_ZONE = { soulreaper: 'seireitei', hollow: 'hueco', quincy: 'quincy', human: 'karakura' };
// fast-travel points (world map), all on open ground
export const HUBS = Object.entries(SPAWNS).map(([id, s]) => [id, s[0], s[1], s[2]]);
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const smooth = sst;
export const dSS = (x, z) => Math.hypot(x - SS[0], z - SS[1]);
export const dQC = (x, z) => Math.hypot(x - QC[0], z - QC[1]);
export function zoneAt(x, z) {
  if (dSS(x, z) < SS_R) return 'seireitei';
  if (dQC(x, z) < QC_R + 40) return 'quincy';
  if (z < -260) return 'rukongai';
  if (z > 260 && x > 160) return 'karakura';
  if (z > 260 && x < -160) return 'hueco';
  return 'crossroads';
}
// sky / light weights (sum to 1): s = Soul Society day, k = Karakura sunset, h = Hueco Mundo night, q = Quincy overcast
export function zoneW(x, z) {
  const n = sst(-120, -420, z), south = 1 - n; const hx = sst(120, -260, x) * sst(120, 420, z); const h = south * hx; const k = south * (1 - hx);
  const q = n * (1 - sst(QC_R - 40, QC_R + 260, dQC(x, z)));
  return { s: n - q, k, h, q };
}
// --- terrain height ---
function hash(i, j) { let n = (i * 374761393 + j * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, z) { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j; const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, z) { return vnoise(x / 260, z / 260) * 0.6 + vnoise(x / 90 + 7, z / 90 + 3) * 0.3 + vnoise(x / 30 + 1, z / 30 + 9) * 0.1; }
export function rectK(x, z, r, pad) { const dx = Math.max(r.x0 - x, 0, x - r.x1), dz = Math.max(r.z0 - z, 0, z - r.z1); return 1 - sst(0, pad, Math.hypot(dx, dz)); }
export function heightAt(x, z) {
  const n = fbm(x, z); const w = zoneW(x, z);
  let h = 6 + (n - 0.5) * 22;
  // Hueco Mundo: long white dunes
  const dune = 7 + 8 * Math.sin(x * 0.0105 + z * 0.0042) * Math.cos(z * 0.0083 - x * 0.002) + (n - 0.5) * 10;
  h += (dune - h) * w.h;
  // Rukongai: gentler fields
  const rk = sst(-300, -520, z) * (1 - sst(RK_R, RK_R + 300, dSS(x, z))); h += (10 + (n - 0.5) * 12 - h) * rk * 0.8;
  // Karakura Town: flat streets, the river channel
  const k = rectK(x, z, KK, 140); if (k > 0) { let t = KK.h; const rd = Math.abs(x - riverX(z)); if (z > KK.z0 - 60 && z < KK.z1 + 60) t -= 6 * (1 - sst(16, 30, rd)); h += (t - h) * k; }
  // Seireitei: one flat plateau inside the wall
  const ds = dSS(x, z); h += (SS_H - h) * (1 - sst(SS_R + 8, SS_R + 130, ds));
  // Sokyoku Hill inside Seireitei (north-east)
  { const dh = Math.hypot(x - 190, z + 1490); if (dh < 70) h = Math.max(h, SS_H + 46 * (1 - sst(48, 70, dh))); }
  // Las Noches: flat ground under the dome
  h += (8 - h) * (1 - sst(LN_R + 40, LN_R + 180, Math.hypot(x - LN[0], z - LN[1])));
  // the ridge between Karakura and Hueco Mundo, cut by the Garganta pass
  if (z > 240) { const rx = Math.abs(x); if (rx < 190) { const r = (1 - sst(40, 190, rx)) * sst(240, 520, z) * sst(60, 150, Math.abs(z - PASS_Z)); h += r * (70 + n * 40); } }
  // the crossroads: a calm meadow around the Senkaimon
  h += (7 - h) * (1 - sst(70, 160, Math.hypot(x - GATE[0], z - GATE[1])));
  // mountains at the edge of the world
  const e = Math.max(Math.abs(x), Math.abs(z)); h += sst(BW_HALF - 330, BW_HALF - 40, e) * (170 + n * 120);
  // the Quincy Territory: a stone plateau backed by the north-west mountains
  { const dq = dQC(x, z); h += (QC_H - h) * (1 - sst(QC_R, QC_R + 90, dq)); }
  return h;
}
// --- the height grid (the mesh and the physics read the same triangles) ---
export const STEP = 12.5, GN = Math.round(BW_HALF * 2 / STEP) + 1; // 385 x 385 samples
export function makeGrid() { const g = new Float32Array(GN * GN); for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) g[j * GN + i] = heightAt(-BW_HALF + i * STEP, -BW_HALF + j * STEP); return g; }
export function gridH(g, x, z) {
  let fx = (x + BW_HALF) / STEP, fz = (z + BW_HALF) / STEP; fx = Math.max(0, Math.min(GN - 1.001, fx)); fz = Math.max(0, Math.min(GN - 1.001, fz));
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j; const a = g[j * GN + i], b = g[j * GN + i + 1], c = g[(j + 1) * GN + i], d = g[(j + 1) * GN + i + 1];
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
// --- saves (additive: profile.bw; the world choice is per device in localStorage 'slWorld') ---
export const WORLD_IDS = ['naruto', 'bleach'];
export const parseWorld = (v) => (WORLD_IDS.includes(v) ? v : 'naruto');
export function bwSave(p) { if (!p) return null; if (!p.bw || typeof p.bw !== 'object') p.bw = { v: 1 }; const b = p.bw; if (!b.seen || typeof b.seen !== 'object') b.seen = {};
  if (b.pos && !(isFinite(b.pos.x) && isFinite(b.pos.z) && Math.abs(b.pos.x) < BW_HALF - 60 && Math.abs(b.pos.z) < BW_HALF - 60)) b.pos = null; return b; }
export function spawnPos(p) { const b = bwSave(p); return b && b.pos ? { x: b.pos.x, z: b.pos.z, yaw: isFinite(b.pos.yaw) ? b.pos.yaw : Math.PI } : { x: SPAWNS.crossroads[0], z: SPAWNS.crossroads[1], yaw: 0 }; }
export function notePos(p, x, z, yaw) { const b = bwSave(p); if (!b) return; if (Math.abs(x) < BW_HALF - 60 && Math.abs(z) < BW_HALF - 60) b.pos = { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, yaw: Math.round(yaw * 100) / 100 }; }
export function seeZone(p, id) { const b = bwSave(p); if (!b || b.seen[id]) return false; b.seen[id] = 1; return true; }

// 1.2 OPEN WORLD: the region registry. ONE seamless world holds all five villages, far apart (minutes on foot).
// Pure data + small math, in the main bundle (terrain height, physics and the maps all read it). Later workers: add regions,
// roads, rivers and props HERE (data), and builders in src/ow/v_<village>.js (geometry). North is -z (the Whispering Forest side).
export const OW_HALF = 2400;   // world half-size in metres (4.8 km x 4.8 km)
export const OW_CHUNK = 200;   // content/streaming chunk size (m)
export const OW_STEP = 5;      // terrain grid step outside the classic Leaf hub square (m)
export const HUB_HALF = 200;   // |x|,|z| < 200: the classic Leaf hub keeps its own detailed terrain + every existing system
export const OW_LAKE = { c: [1990, 470], r: 430 }; // Mist Lake (opens to the eastern sea)
// Villages. c = world centre of the village core. Inside r the village keeps the classic hub layout in LOCAL coords
// (plaza 0,0 · leader's hall 0,24 · board 8,1.5 · shop -10,1.5 · inner ring 38 m · west district -72,0), so every village chunk lines up.
export const VSITES = {
  leaf: { id: 'leaf', name: 'Hidden Leaf Village', c: [0, 0], r: 360, base: 1.2, biome: 'forest', banner: '#7fd36a' },
  sand: { id: 'sand', name: 'Hidden Sand Village', c: [-1620, 1460], r: 190, base: 3.5, biome: 'desert', banner: '#e8c27a' },
  mist: { id: 'mist', name: 'Hidden Mist Village', c: [1660, 540], r: 175, base: 0.9, biome: 'lake', banner: '#9ec7c9' },
  cloud: { id: 'cloud', name: 'Hidden Cloud Village', c: [260, -1880], r: 180, base: 46, biome: 'peaks', banner: '#d8e6ff' },
  stone: { id: 'stone', name: 'Hidden Stone Village', c: [-1760, -1120], r: 185, base: 14, biome: 'mesa', banner: '#c9a77e' },
};
export const VIDS = ['leaf', 'sand', 'mist', 'cloud', 'stone'];
// The Leaf's great outer wall (closed polygon, clockwise from the Guardian Cliff's east end; the cliff itself closes the south side
// between the two ends). Gates are indices of the wall vertex they sit on.
export const LEAF_WALL = [[54, 56], [51, 30], [48, 6], [42, -20], [33, -40], [20, -53], [0, -55], [-32, -56], [-70, -59], [-100, -73], [-132, -93], [-172, -104], [-222, -108],
  [-276, -101], [-322, -82], [-352, -45], [-362, 0], [-354, 45], [-326, 80], [-282, 104], [-232, 112], [-186, 104], [-146, 91], [-114, 79], [-88, 62]];
export const LEAF_GATES = [{ i: 2, name: 'East Gate', to: 'mist' }, { i: 6, name: 'Great North Gate', to: 'cloud' }, { i: 12, name: 'Northwest Gate', to: 'stone' }, { i: 16, name: 'West Gate', to: 'stone' }, { i: 19, name: 'Southwest Gate', to: 'sand' }];
// Roads (polylines, world coords). w = half width (m). Bridges are made wherever a road meets a river.
export const ROADS = [
  { id: 'n', name: 'North Road', w: 3.6, pts: [[0, -190], [-10, -300], [30, -460], [70, -640], [150, -860], [180, -1080], [210, -1300], [240, -1520], [255, -1690]] },
  { id: 'e', name: 'Lakeside Road', w: 3.6, pts: [[66, 6], [130, 14], [240, 40], [420, 110], [640, 170], [880, 250], [1100, 330], [1300, 420], [1490, 500]] },
  { id: 'w', name: 'Mesa Road', w: 3.6, pts: [[-366, 0], [-470, -60], [-640, -190], [-830, -350], [-1030, -540], [-1250, -760], [-1450, -930], [-1600, -1030]] },
  { id: 'nw', name: 'Old Shrine Road', w: 2.8, pts: [[-222, -112], [-260, -230], [-330, -420], [-470, -600], [-640, -760], [-830, -900], [-1050, -1020], [-1250, -1080], [-1580, -1120]] },
  { id: 'sw', name: 'Sunscar Road', w: 3.6, pts: [[-286, 108], [-380, 250], [-520, 420], [-720, 640], [-930, 860], [-1140, 1060], [-1320, 1230], [-1460, 1350]] },
  { id: 'ss', name: 'Caravan Road', w: 3.2, pts: [[-1640, 1270], [-1700, 1000], [-1760, 700], [-1840, 380], [-1880, 60], [-1860, -280], [-1800, -560], [-1770, -935]] },
  { id: 'cm', name: 'Thunder Road', w: 3.2, pts: [[440, -1880], [700, -1760], [960, -1560], [1210, -1300], [1420, -1000], [1580, -650], [1650, -300], [1665, 0], [1665, 365]] },
  { id: 'sc', name: 'High Pass', w: 3.0, pts: [[-1600, -1260], [-1380, -1460], [-1100, -1640], [-800, -1760], [-480, -1830], [-160, -1880], [80, -1880]] },
];
// Rivers (polylines). w = water half width at that point. The Kawa follows the classic hub river exactly inside the hub.
export const RIVERS = [
  { id: 'kawa', name: 'Kawa River', pts: [[470, -1700, 7], [380, -1400, 8], [260, -1060, 8], [150, -760, 7], [90, -520, 6], [70, -330, 5], 'hub', [90, 330, 5], [180, 560, 6], [330, 860, 8], [560, 1230, 9], [860, 1600, 10], [1180, 1980, 11], [1420, 2300, 12], [1520, 2460, 12]] },
  { id: 'ryu', name: 'Ryu River', pts: [[-980, -2100, 6], [-900, -1560, 7], [-760, -1080, 7], [-640, -700, 7], [-450, -470, 6], [-230, -400, 5], [-20, -370, 5], [64, -330, 5]] },
  { id: 'mist', name: 'Mist Run', pts: [[1290, -720, 5], [1410, -380, 6], [1520, -100, 7], [1610, 180, 7], [1700, 330, 8]] },
];
// Named wild areas (for banners + the map). First match wins; villages are checked first.
export const WILDS = [
  { name: 'Whispering Forest', label: [0, -150], test: (x, z) => z < -48 && z > -260 && Math.abs(x) < 150 },
  { name: 'Mist Lake', label: [2000, 470], test: (x, z) => Math.hypot(x - OW_LAKE.c[0], z - OW_LAKE.c[1]) < OW_LAKE.r + 30 },
  { name: 'Eastern Sea', label: [2290, 1500], test: (x, z) => x > 2180 || z > 2200 },
  { name: 'Sunscar Desert', label: [-1250, 1850], test: (x, z) => sandW(x, z) > 0.55 },
  { name: 'Red Mesa Badlands', label: [-1350, -700], test: (x, z) => mesaW(x, z) > 0.55 },
  { name: 'Thunder Peaks', label: [700, -2100], test: (x, z) => peakW(x, z) > 0.5 },
  { name: 'Emberwood', label: [450, -500], test: (x, z) => Math.hypot(x, z) < 1150 },
  { name: 'Wildlands', test: () => true },
];
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// biome weights 0..1 (smooth): the desert SW, the mesas NW, the peaks N, the lake/coast E. Everything else is forest/grassland.
export function sandW(x, z) { return ss(1300, 700, Math.hypot(x + 1550, z - 1400) - 0) * 1; }
export function mesaW(x, z) { return ss(1150, 650, Math.hypot(x + 1700, z + 1100)); }
export function peakW(x, z) { return Math.max(ss(900, 450, Math.hypot(x - 260, z + 1880)), ss(-1950, -2250, z)); }
export function lakeW(x, z) { return Math.max(ss(1000, 500, Math.hypot(x - 1900, z - 480)), ss(1900, 2250, x), ss(1950, 2300, z)); }
export function inPoly(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
// distance from a point to a closed polygon's edges (for the Leaf wall)
export function polyDist(P, x, z) { let best = 1e9; for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length]; best = Math.min(best, segDist(x, z, ax, az, bx, bz)); } return best; }
export function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L ? ((px - ax) * dx + (pz - az) * dz) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(px - ax - dx * t, pz - az - dz * t); }
// Leaf city: inside the outer wall (the Guardian Cliff closes the south). The polygon is closed along the cliff face.
export function inLeaf(x, z) { return inPoly(LEAF_WALL, x, z); }
export function nearestVillage(x, z) { let best = 'leaf', bd = 1e12; for (const id of VIDS) { const s = VSITES[id]; const d = Math.hypot(x - s.c[0], z - s.c[1]) - (id === 'leaf' ? 150 : 0); if (d < bd) { bd = d; best = id; } } return best; }
// which village's walls you are inside (null in the wilds)
export function villageAt(x, z) { if (Math.abs(x) < 400 && Math.abs(z) < 200 && (inLeaf(x, z) || Math.hypot(x, z) < 40)) return 'leaf'; for (const id of VIDS) { if (id === 'leaf') continue; const s = VSITES[id]; if (Math.hypot(x - s.c[0], z - s.c[1]) < s.r) return id; } return null; }
export function regionName(x, z) { const v = villageAt(x, z); if (v) return VSITES[v].name; for (const w of WILDS) if (w.test(x, z)) return w.name; return 'Wildlands'; }

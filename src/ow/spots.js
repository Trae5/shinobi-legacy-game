// 1.2 OPEN WORLD, stage 2a: SPOTS. Every boss, clan quest line and quest activity has a real place in the world.
// Pure data + small math (main bundle, no imports beyond the region registry): the terrain flattens each spot's ground (height.js),
// the forest keeps clear of it (world.js), the world map / minimap draw its marker and it can be set as a waypoint (ow/host.js),
// and the content modules move their sites here with rel() (one delta per clan/site group, so every sub-site keeps its layout).
// Visibility (locked / disabled content stays hidden) lives in ow/spotVis.js. The classic map (slOw = '0') keeps every old coordinate.
import { VSITES } from './regions.js';
const OWON = (() => { try { return localStorage.getItem('slOw') !== '0'; } catch (e) { return true; } })();
// site groups that moved out of the classic 400 m hub: [old anchor x, z] -> [new anchor x, z] (open-world coordinates, north = -z)
export const RELOC = {
  anos: { from: [172, 20], to: [-1359, -718] },     // Throne of Ash, Red Mesa Badlands (temple, trial sigils, destruction shrine, sword shrine)
  rimuru: { from: [10, 172], to: [1257, 253] },     // Seven Pools Grotto, eastern wilds toward the Mist (cavern, wisdom shrine, temple, dens)
  jinwoo: { from: [-178, 10], to: [-843, 467] },    // Hollow Gate Ruins, south-west Emberwood (gate, hidden stair, Crimson Hall, Ant Island, battlefield)
  cel: { from: [-150, 128], to: [620, -1760] },     // Heaven's Stair, a terrace on the Thunder Peaks (Celestial Shrine, Ryukami)
  seal: { from: [150, -150], to: [380, -640] },     // the Sealing Crater, north-east Emberwood (old sealing shrine, tailed beast sealing)
  renji: { from: [-150, 150], to: [-640, -600] },   // the Hollow Ruins, north-west Emberwood (eye quest: Renji the Hollow)
  b_hayato: { from: [-24, -84], to: [430, 60] },    // wanted rogues: each one now holds his own hideout out in the wilds
  b_mizuki: { from: [6, -100], to: [-150, -480] },
  b_goro: { from: [30, -114], to: [-760, -230] },
  b_akane: { from: [40, -62], to: [200, 520] },
};
export function rel(id, x, z) { const r = OWON && RELOC[id]; if (!r) return [x, z]; return [x + r.to[0] - r.from[0], z + r.to[1] - r.from[1]]; }
const R = (id, x, z) => rel(id, x, z);
// a village's local hub coords -> world (the classic map keeps local coords: outer villages are their own scene there)
const VL = (v, x, z) => OWON ? [VSITES[v].c[0] + x, VSITES[v].c[1] + z] : [x, z];
// cat: boss | clan | quest | activity. vis: a key ow/spotVis.js reads (absent = always shown). flat: ground levelled to the centre height
// (r = flat radius, f = blend width; crater = a sunken floor with a raised rim). dress: the scenery ow/v_spots.js builds around the site.
export const SPOTS = [
  // ---- bosses ----
  { id: 'arena', name: 'Severed Shrine Arena', icon: '⚔️', cat: 'boss', at: [0, -168], r: 24, sub: 'Kurogane, the Rogue Jonin' },
  { id: 'yami', name: 'Night Crow Roost', icon: '🐦‍⬛', cat: 'boss', at: [22, -150], r: 12, vis: 'b_nm_yami', sub: 'Wanted: Yamigarasu, the Night Crow' },
  { id: 'hayato', name: 'Pickpocket\u2019s Hideout', icon: '💰', cat: 'boss', at: R('b_hayato', -24, -84), r: 14, vis: 'b_nm_hayato', flat: { r: 14, f: 12 }, dress: 'camp', sub: 'Wanted: Hayato the Pickpocket' },
  { id: 'mizuki', name: 'Broken Blade Glade', icon: '🗡', cat: 'boss', at: R('b_mizuki', 6, -100), r: 14, vis: 'b_nm_mizuki', flat: { r: 14, f: 12 }, dress: 'glade', sub: 'Wanted: Mizuki of the Broken Blade' },
  { id: 'goro', name: 'Ironfist Quarry', icon: '🪨', cat: 'boss', at: R('b_goro', 30, -114), r: 16, vis: 'b_nm_goro', flat: { r: 16, f: 12 }, dress: 'quarry', sub: 'Wanted: Goro Ironfist' },
  { id: 'akane', name: 'Viper Ford', icon: '🐍', cat: 'boss', at: R('b_akane', 40, -62), r: 14, vis: 'b_nm_akane', flat: { r: 13, f: 10 }, dress: 'ford', sub: 'Wanted: Akane the Crimson Viper' },
  { id: 'seal', name: 'Sealing Crater', icon: '🦊', cat: 'boss', at: R('seal', 150, -150), r: 36, flat: { r: 30, f: 30, crater: 1 }, dress: 'crater', sub: 'Sealing Master Kushiro\u2019s shrine · tailed beast sealing' },
  // ---- clan quest lines ----
  { id: 'anos', name: 'Throne of Ash', icon: '👑', cat: 'clan', at: R('anos', 161, 18), r: 70, vis: 'ck_anos', flat: { r: 78, f: 36 }, dress: 'ash', sub: 'Anos clan · The Demon King\u2019s Return' },
  { id: 'rimuru', name: 'Seven Pools Grotto', icon: '💧', cat: 'clan', at: R('rimuru', 3, 159), r: 66, vis: 'ck_rimuru', flat: { r: 72, f: 34 }, dress: 'grotto', sub: 'Rimuru clan · Predator questline' },
  { id: 'jinwoo', name: 'Hollow Gate Ruins', icon: '🜏', cat: 'clan', at: R('jinwoo', -125, -17), r: 100, vis: 'ck_jinwoo', flat: { r: 108, f: 40 }, dress: 'hollow', sub: 'Jin-Woo clan · Shadow Monarch questline' },
  { id: 'cel', name: 'Heaven\u2019s Stair', icon: '☀️', cat: 'clan', at: R('cel', -150, 128), r: 26, vis: 'cel', flat: { r: 34, f: 80 }, open: 0.26, dress: 'heaven', /* C11: the stair + wall gap face the gentle down-slope (the old +z gap looked straight up a 70 m rock face = the grey slab), wider blend */ sub: 'Ryukami (Celestial) · Celestial Shrine' },
  { id: 'rin', name: 'Rin Temple', icon: '🌀', cat: 'clan', at: [-132, -140], r: 26, vis: 'rin', sub: 'Rin clan · the hidden temple' },
  { id: 'rintower', name: 'Rin Watchtower', icon: '🗼', cat: 'clan', at: [118, -58], r: 12, vis: 'rin', sub: 'Rin clan · the old tower' },
  { id: 'clanhall', name: 'Bloodline Hall', icon: '🏯', cat: 'clan', at: [-144.3, 56.5], /* v1.120.24l: the yard in front of the hall (Sayo stood in its wall at -150,60) */ r: 16, sub: 'Every clan\u2019s missions · Clan Archivist Sayo' },
  // ---- quests + activities ----
  { id: 'renji', name: 'Hollow Ruins', icon: '👁', cat: 'quest', at: R('renji', -150, 150), r: 18, vis: 'eq_br', flat: { r: 24, f: 18 }, dress: 'ruins', sub: 'Borrowed Light · Renji the Hollow' },
  { id: 'kaito', name: 'Hayame House', icon: '🥋', cat: 'quest', at: [9, 14], r: 8, vis: 'eq_bond', sub: 'Bond of Loss · Kaito Hayame' },
  { id: 'exam', name: 'Proving Ground', icon: '🎖', cat: 'activity', at: [18, 30], r: 10, sub: 'Rank exams · proctor duels' },
  { id: 'tourney', name: 'Tournament Ring', icon: '🏆', cat: 'activity', at: [-34, 46], r: 12, sub: 'Tournaments' },
  { id: 'camps', name: 'Rogue Camps', icon: '⛺', cat: 'activity', at: [3, -97], r: 30, sub: 'Rogue missions · herbs' },
  // ---- the four outer villages (stage 2a): each village's own content, live in the open world (vx/core.js attachAt) ----
  { id: 'sand_kage', name: "Sunspire Palace", icon: '👑', cat: 'boss', at: VL('sand', 3, 14.6), r: 10, vil: 'sand', sub: "Kazekage Ishana Kurozuna \u00b7 spar \u00b7 Trial of the Kazekage" },
  { id: 'sand_quests', name: "Caravan Post", icon: '📜', cat: 'quest', at: VL('sand', -33, 3.5), r: 8, vil: 'sand', sub: "Caravan Guard Rashid \u00b7 village questlines" },
  { id: 'sand_wilds', name: "The Dune Sea", icon: '🦂', cat: 'boss', at: VL('sand', -74, 34), r: 26, vil: 'sand', sub: "Elite: The Scorpion \u00b7 Sand Bandits" },
  { id: 'mist_kage', name: "Mizukage's Hall", icon: '👑', cat: 'boss', at: VL('mist', 3, 14.6), r: 10, vil: 'mist', sub: "Mizukage Kaito Amagiri \u00b7 spar \u00b7 Trial of the Mizukage" },
  { id: 'mist_quests', name: "Mist Docks", icon: '📜', cat: 'quest', at: VL('mist', 2.2, -12.8), r: 8, vil: 'mist', sub: "Dockmaster Isana \u00b7 village questlines" },
  { id: 'mist_wilds', name: "Fog Marsh", icon: '🐊', cat: 'boss', at: VL('mist', -74, 34), r: 26, vil: 'mist', sub: "Elite: Fog Stalker \u00b7 Mist Pirates" },
  { id: 'cloud_kage', name: "Raikage's Hall", icon: '👑', cat: 'boss', at: VL('cloud', 5.2, 17.9), r: 10, vil: 'cloud', sub: "Raikage Goro Narukami \u00b7 spar \u00b7 Trial of the Raikage" },
  { id: 'cloud_quests', name: "Sky Lift", icon: '📜', cat: 'quest', at: VL('cloud', 5, 30.5), r: 8, vil: 'cloud', sub: "Lift Operator Kumo \u00b7 village questlines" },
  { id: 'cloud_wilds', name: "Storm Cliffs", icon: '🐺', cat: 'boss', at: VL('cloud', -74, 34), r: 26, vil: 'cloud', sub: "Elite: The Storm Hound \u00b7 Cliff Raiders" },
  { id: 'stone_kage', name: "Tsuchikage's Hall", icon: '👑', cat: 'boss', at: VL('stone', 3, 14.6), r: 10, vil: 'stone', sub: "Tsuchikage Sekka Iwakura \u00b7 spar \u00b7 Trial of the Tsuchikage" },
  { id: 'stone_quests', name: "Bridge Gate", icon: '📜', cat: 'quest', at: VL('stone', 4.5, -27.5), r: 8, vil: 'stone', sub: "Bridge Warden Taro \u00b7 village questlines" },
  { id: 'stone_wilds', name: "Iron Quarry", icon: '🗿', cat: 'boss', at: VL('stone', -74, 34), r: 26, vil: 'stone', sub: "Elite: Stone Golem \u00b7 Quarry Bandits" },
  { id: 'leaf_kage', name: 'Hokage Residence', icon: '👑', cat: 'boss', at: [4.5, 24.8], r: 10, vil: 'leaf', sub: 'Hokage Enju Haruto · spar · Trial of the Hokage' },
  { id: 'leaf_fields', name: 'Leaf Training Fields', icon: '🎯', cat: 'activity', at: [-74, 34], r: 22, vil: 'leaf', sub: 'Training Fields Gauntlet · questline waves' },
  // ---- hidden placeholders for later content (never drawn, never built) ----
  { id: 'vex', name: 'Void Scar', icon: '🌌', cat: 'boss', at: [2050, -1650], r: 30, vis: 'vex', sub: 'Vex rift (hidden until a shard exists)' },
  { id: 'moon', name: 'Moonfall Summit', icon: '🌕', cat: 'boss', at: [200, -2250], r: 30, vis: 'never', sub: 'Moon Boss (later)' },
  { id: 'gojo', name: 'Veiled Sanctum', icon: '♾', cat: 'clan', at: [1240, -1180], r: 30, vis: 'ck_gojo', sub: 'Gojo clan (off)' },
  { id: 'toji', name: 'Heavenly Armory', icon: '🔱', cat: 'clan', at: [-1180, 1040], r: 30, vis: 'ck_toji', sub: 'Toji clan (off)' },
];
// each spot's content sub-sites [x, z, keep-clear radius, on the flagstone way?] (the scenery never covers them)
const SB = (id, L) => L.map(([x, z, r, w]) => [...rel(id, x, z), r, w ? 1 : 0]);
export const SUBS = {
  anos: SB('anos', [[172, 20, 18], [150, 20, 12], [160, -26, 14], [150, 62, 14]]),
  rimuru: SB('rimuru', [[10, 172, 22], [-48, 146, 13], [28, 142, 15], [48, 152, 11], [-30, 186, 11], [34, 186, 3], [-16, 150, 3], [54, 178, 3], [-10, 186, 3], [24, 132, 3]]),
  jinwoo: SB('jinwoo', [[-178, 10, 8, 1], [-164, 10, 16], [-130, -62, 6, 1], [-112, -104, 14, 1], [-82, -40, 17, 1], [-75, 70, 25, 1]]),
  cel: SB('cel', [[-150, 128, 19]]), seal: SB('seal', [[150, -150, 13]]), renji: SB('renji', [[-150, 150, 6]]),
};
export const SPOT = Object.fromEntries(SPOTS.map(s => [s.id, s]));
export const CAT = { boss: ['Bosses', '#ff6b5a'], clan: ['Clan quest lines', '#c89bff'], quest: ['Quests', '#ffd36a'], activity: ['Activities', '#8fe0ff'] };
// ---- terrain: level the ground of every moved spot (outside the classic hub only; the hub keeps its own ground) ----
const FLATS = OWON ? SPOTS.filter(s => s.flat && (Math.abs(s.at[0]) > 200 || Math.abs(s.at[1]) > 200)).map(s => ({ x: s.at[0], z: s.at[1], r: s.flat.r, f: s.flat.f, crater: !!s.flat.crater, y: null })) : [];
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// h0: the ground before the flats; base(x, z): the same function, used once per spot for its centre height
export function spotFlat(x, z, h, base) {
  for (const s of FLATS) { const dx = x - s.x, dz = z - s.z; const R0 = s.r + s.f + (s.crater ? 14 : 0); if (Math.abs(dx) > R0 || Math.abs(dz) > R0) continue; const d = Math.hypot(dx, dz); if (d > R0) continue;
    if (s.y === null) s.y = base(s.x, s.z);
    if (s.crater) { const floor = s.y - 2.6, rim = s.y + 5.2; const t = d < s.r ? floor : d < s.r + 8 ? floor + (rim - floor) * sst(s.r, s.r + 8, d) : rim; const k = 1 - sst(s.r + 8, R0, d); h = h * (1 - k) + t * k; }
    else { const k = 1 - sst(s.r, s.r + s.f, d); h = h * (1 - k) + s.y * k; } }
  return h;
}
// the forest, rocks and grass keep clear of every built spot (shown or not, so nothing pops in when a clan is picked; hidden placeholders stay plain forest)
// big clan sites (with sub-sites) keep their woods: only a core round the anchor, each sub-site and the paths between them are cleared
const CLEAR = SPOTS.filter(s => s.flat);
const segD = (x, z, a, b) => { const vx = b[0] - a[0], vz = b[1] - a[1], L = vx * vx + vz * vz || 1; const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / L)); return Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t); };
export function spotClear(x, z, pad = 0) {
  for (const s of CLEAR) { const r = s.flat.r + pad; if (Math.abs(x - s.at[0]) > r || Math.abs(z - s.at[1]) > r) continue; const d = Math.hypot(x - s.at[0], z - s.at[1]); if (d > r) continue;
    const L = SUBS[s.id]; if (!L || s.id === 'cel' || s.id === 'seal' || s.id === 'renji') return true;
    if (d < 24 + pad) return true;
    for (let k = 0; k < L.length; k++) { const q = L[k]; if (Math.hypot(x - q[0], z - q[1]) < q[2] + 7 + pad) return true; if (k && segD(x, z, L[k - 1], q) < 4 + pad) return true; if (segD(x, z, s.at, q) < 3.5 + pad && q[2] > 5) return true; } }
  return false;
}

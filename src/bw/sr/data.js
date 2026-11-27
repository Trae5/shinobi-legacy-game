// v1.121.0 BLEACH WORLD · PHASE 1 · SOUL REAPER: pure data + rules (no three, no DOM). Unit-tested in test/_sr_unit.mjs.
// Zanpakuto generation (deterministic per seed), ranks + requirements, trust / dialogue, memories, quests, the save under profile.bleach.
// Later phases (Bankai, Hollow, Quincy, Fullbringer, Visored, Hybrid, factions) plug in through RACES, RANKS[].req and zp.stage; nothing here fakes them.
export const SR_V = 1;
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
const wpick = (r, list) => { let s = 0; for (const [, w] of list) s += w; let x = r() * s; for (const [v, w] of list) { if ((x -= w) <= 0) return v; } return list[list.length - 1][0]; };

// ---------------- races (Phase 1: only the Soul Reaper is playable; the rest are shown as Coming soon and do nothing) ----------------
export const RACES = [
  { id: 'soulreaper', name: 'Soul Reaper', icon: '⚔️', live: true, blurb: 'Guardians of the balance. Bond with your Zanpakuto, earn its name, awaken Shikai.' },
  { id: 'hollow', name: 'Hollow', icon: '💀', live: false, blurb: 'Souls of hunger. Evolve from Lost Soul to Arrancar.' },
  { id: 'quincy', name: 'Quincy', icon: '🏹', live: false, blurb: 'Masters of reishi. Bows, Blut and the Schrift.' },
  { id: 'fullbringer', name: 'Fullbringer', icon: '💍', live: false, blurb: 'Humans who wake the soul inside an object.' },
  { id: 'visored', name: 'Visored', icon: '🎭', live: false, blurb: 'Soul Reaper and Hollow in one body. Rare.' },
  { id: 'hybrid', name: 'Hybrid', icon: '✴️', live: false, blurb: 'Many bloodlines. The hardest path to unlock.' },
];

// ---------------- rarity (affects how rare a discovery is, never raw power) ----------------
export const RARITY = [['Common', 400], ['Uncommon', 260], ['Rare', 170], ['Epic', 100], ['Legendary', 50], ['Mythic', 17], ['Transcendent', 3]];
export const RARITY_COL = { Common: '#c9ced8', Uncommon: '#7fe08a', Rare: '#5fb4ff', Epic: '#c07bff', Legendary: '#ffb340', Mythic: '#ff5f7a', Transcendent: '#fff4c2' };
export const rarityIx = (n) => RARITY.findIndex(r => r[0] === n);

// ---------------- personalities ----------------
// likes: how the spirit weighs the four answer styles (bold, honest, humble, defiant). Trust deltas come from these.
export const PERSONALITIES = {
  aggressive: { label: 'Aggressive', likes: { bold: 9, honest: 3, humble: -6, defiant: 6 }, voice: 'a rough, growling voice' },
  calm: { label: 'Calm', likes: { bold: -2, honest: 9, humble: 5, defiant: -6 }, voice: 'a quiet, level voice' },
  arrogant: { label: 'Arrogant', likes: { bold: 6, honest: -2, humble: 8, defiant: -8 }, voice: 'a cold, amused voice' },
  wise: { label: 'Wise', likes: { bold: -3, honest: 8, humble: 7, defiant: -4 }, voice: 'an old, patient voice' },
  playful: { label: 'Playful', likes: { bold: 6, honest: 2, humble: -3, defiant: 8 }, voice: 'a bright, teasing voice' },
  bloodthirsty: { label: 'Bloodthirsty', likes: { bold: 9, honest: -2, humble: -8, defiant: 7 }, voice: 'a hungry whisper' },
  mysterious: { label: 'Mysterious', likes: { bold: 2, honest: 6, humble: 6, defiant: 3 }, voice: 'a voice like it comes from far away' },
  protective: { label: 'Protective', likes: { bold: 2, honest: 9, humble: 4, defiant: -7 }, voice: 'a warm, steady voice' },
  manipulative: { label: 'Manipulative', likes: { bold: 4, honest: -4, humble: 3, defiant: 8 }, voice: 'a smooth, smiling voice' },
  silent: { label: 'Silent', likes: { bold: 4, honest: 7, humble: 5, defiant: -3 }, voice: 'almost no voice at all' },
};
export const PERS_IDS = Object.keys(PERSONALITIES);

// ---------------- Shikai types: each has its own kit (3 abilities), VFX colours and boss patterns ----------------
// kit ability: { id, name, icon, cost (reiatsu), cd (s), kind: 'proj'|'nova'|'dash'|'beam'|'field'|'buff'|'clone'|'warp', dmg, r (radius / range) }
export const SHIKAI = {
  fire: { label: 'Fire', col: 0xff6a1f, col2: 0xffd27a, rar: 0, verbs: ['Burn', 'Scorch', 'Blaze'], kit: [
    { id: 'f1', name: 'Ember Arc', icon: '🔥', cost: 14, cd: 3, kind: 'proj', dmg: 34, r: 1.1 },
    { id: 'f2', name: 'Pyre Bloom', icon: '🌋', cost: 26, cd: 8, kind: 'nova', dmg: 52, r: 6.5 },
    { id: 'f3', name: 'Sunfall Cut', icon: '☀️', cost: 38, cd: 14, kind: 'beam', dmg: 78, r: 18 }] },
  water: { label: 'Water', col: 0x2fa8ff, col2: 0xbfe8ff, rar: 0, verbs: ['Drown', 'Flow', 'Surge'], kit: [
    { id: 'w1', name: 'Tide Lash', icon: '🌊', cost: 12, cd: 2.5, kind: 'proj', dmg: 28, r: 1.3 },
    { id: 'w2', name: 'Whirlpool Ring', icon: '🌀', cost: 26, cd: 9, kind: 'field', dmg: 12, r: 6 },
    { id: 'w3', name: 'Deluge Wall', icon: '💧', cost: 36, cd: 14, kind: 'nova', dmg: 70, r: 8 }] },
  lightning: { label: 'Lightning', col: 0x9fd8ff, col2: 0xffffff, rar: 0, verbs: ['Strike', 'Thunder', 'Split'], kit: [
    { id: 'l1', name: 'Arc Needle', icon: '⚡', cost: 12, cd: 2, kind: 'proj', dmg: 30, r: 0.8 },
    { id: 'l2', name: 'Thunder Step', icon: '🌩', cost: 22, cd: 6, kind: 'dash', dmg: 46, r: 12 },
    { id: 'l3', name: 'Heaven Splitter', icon: '🗲', cost: 40, cd: 15, kind: 'beam', dmg: 82, r: 20 }] },
  ice: { label: 'Ice', col: 0x9feaff, col2: 0xeafcff, rar: 0, verbs: ['Freeze', 'Still', 'Frost'], kit: [
    { id: 'i1', name: 'Frost Fang', icon: '❄️', cost: 12, cd: 2.5, kind: 'proj', dmg: 26, r: 1, slow: 2 },
    { id: 'i2', name: 'Glacier Bloom', icon: '🧊', cost: 26, cd: 9, kind: 'nova', dmg: 40, r: 6, freeze: 1.6 },
    { id: 'i3', name: 'White Silence', icon: '🌨', cost: 38, cd: 15, kind: 'field', dmg: 18, r: 9, slow: 3 }] },
  speed: { label: 'Speed', col: 0xd8ff6a, col2: 0xffffff, rar: 0, verbs: ['Run', 'Outpace', 'Vanish'], kit: [
    { id: 's1', name: 'Thousand Cuts', icon: '💨', cost: 14, cd: 3, kind: 'dash', dmg: 36, r: 9 },
    { id: 's2', name: 'Afterimage Rush', icon: '👥', cost: 24, cd: 8, kind: 'clone', dmg: 20, r: 6 },
    { id: 's3', name: 'Zero Distance', icon: '⏩', cost: 30, cd: 12, kind: 'buff', dmg: 0, r: 0, dur: 6 }] },
  gravity: { label: 'Gravity', col: 0x8a6bff, col2: 0x2a1060, rar: 2, verbs: ['Crush', 'Kneel', 'Fall'], kit: [
    { id: 'g1', name: 'Weight of Heaven', icon: '🪨', cost: 16, cd: 3.5, kind: 'nova', dmg: 30, r: 5, pull: 1 },
    { id: 'g2', name: 'Singularity', icon: '🕳', cost: 30, cd: 10, kind: 'field', dmg: 14, r: 7, pull: 1 },
    { id: 'g3', name: 'Collapse', icon: '🌑', cost: 40, cd: 16, kind: 'beam', dmg: 76, r: 16 }] },
  shadow: { label: 'Shadow', col: 0x3a2a55, col2: 0xb48cff, rar: 2, verbs: ['Swallow', 'Darken', 'Hide'], kit: [
    { id: 'h1', name: 'Shade Spikes', icon: '🌘', cost: 14, cd: 3, kind: 'nova', dmg: 32, r: 4.5 },
    { id: 'h2', name: 'Umbral Step', icon: '👤', cost: 20, cd: 6, kind: 'warp', dmg: 44, r: 14 },
    { id: 'h3', name: 'Night Tide', icon: '🌚', cost: 36, cd: 14, kind: 'field', dmg: 16, r: 8 }] },
  blood: { label: 'Blood', col: 0xd0102a, col2: 0xff8a9a, rar: 2, verbs: ['Bleed', 'Drink', 'Feed'], kit: [
    { id: 'b1', name: 'Crimson Thread', icon: '🩸', cost: 10, cd: 2.5, kind: 'proj', dmg: 26, r: 1, drain: 0.4 },
    { id: 'b2', name: 'Hemorrhage Bloom', icon: '🌹', cost: 24, cd: 9, kind: 'nova', dmg: 46, r: 6, drain: 0.3 },
    { id: 'b3', name: 'Scarlet Pact', icon: '🫀', cost: 0, cd: 16, kind: 'buff', dmg: 0, r: 0, dur: 8, hpCost: 0.12 }] },
  illusion: { label: 'Illusion', col: 0xff9be8, col2: 0xb8fff4, rar: 3, verbs: ['Dream', 'Deceive', 'Mirror'], kit: [
    { id: 'u1', name: 'Mirror Petals', icon: '🌸', cost: 14, cd: 3, kind: 'proj', dmg: 24, r: 1.2, confuse: 1.5 },
    { id: 'u2', name: 'False Self', icon: '🎭', cost: 24, cd: 9, kind: 'clone', dmg: 30, r: 6 },
    { id: 'u3', name: 'Waking Dream', icon: '💫', cost: 38, cd: 15, kind: 'field', dmg: 12, r: 8, confuse: 3 }] },
  spatial: { label: 'Spatial', col: 0x6affd8, col2: 0xffffff, rar: 3, verbs: ['Fold', 'Sever', 'Open'], kit: [
    { id: 'p1', name: 'Rift Cut', icon: '✂️', cost: 14, cd: 3, kind: 'beam', dmg: 30, r: 9 },
    { id: 'p2', name: 'Fold Step', icon: '🔷', cost: 18, cd: 5, kind: 'warp', dmg: 40, r: 16 },
    { id: 'p3', name: 'World Seam', icon: '🌐', cost: 40, cd: 16, kind: 'nova', dmg: 72, r: 8 }] },
};
export const SHIKAI_IDS = Object.keys(SHIKAI);

// ---------------- inner realm themes (matched to the spirit) ----------------
export const REALMS = {
  rain_city: { label: 'Endless Rainy City', sky: 0x3a4658, fog: 0x4a5668, floor: 0x2a3038, accent: 0x9fb8d8, fx: 'rain', fit: ['water', 'calm', 'silent', 'mysterious'] },
  burning: { label: 'Burning Kingdom', sky: 0x2a0a04, fog: 0x5a1a08, floor: 0x2a1410, accent: 0xff6a1f, fx: 'embers', fit: ['fire', 'aggressive', 'bloodthirsty', 'arrogant'] },
  islands: { label: 'Floating Islands', sky: 0x8fc8ff, fog: 0xc8e4ff, floor: 0x5f8a4a, accent: 0xffffff, fx: 'motes', fit: ['speed', 'lightning', 'playful', 'wise'] },
  frozen: { label: 'Frozen Ocean', sky: 0xbfd8ef, fog: 0xdfeefa, floor: 0xd6ecf6, accent: 0x9feaff, fx: 'snow', fit: ['ice', 'calm', 'silent', 'protective'] },
  inverted: { label: 'Inverted City', sky: 0x1a1430, fog: 0x2a2048, floor: 0x3a3450, accent: 0x6affd8, fx: 'motes', fit: ['spatial', 'gravity', 'manipulative', 'mysterious'] },
  blood_sky: { label: 'Blood-Red Sky', sky: 0x4a0410, fog: 0x6a0a18, floor: 0x1a0a0c, accent: 0xff2040, fx: 'ash', fit: ['blood', 'bloodthirsty', 'aggressive', 'manipulative'] },
  temple: { label: 'Ancient Temple', sky: 0x6a5a40, fog: 0x8a7a58, floor: 0x7a6a50, accent: 0xffd27a, fx: 'motes', fit: ['wise', 'protective', 'calm', 'gravity'] },
  desert: { label: 'Endless Desert', sky: 0xe8b878, fog: 0xf0c890, floor: 0xd8a868, accent: 0xfff0c0, fx: 'sand', fit: ['fire', 'speed', 'arrogant', 'silent'] },
  forest: { label: 'Dark Forest', sky: 0x0a140c, fog: 0x14241a, floor: 0x1a2a1a, accent: 0x8aff9a, fx: 'fireflies', fit: ['shadow', 'illusion', 'mysterious', 'playful'] },
  broken: { label: 'Broken Dimension', sky: 0x08040f, fog: 0x1a0a2a, floor: 0x241a34, accent: 0xff9be8, fx: 'shards', fit: ['spatial', 'illusion', 'shadow', 'manipulative'] },
};
export const REALM_IDS = Object.keys(REALMS);

// ---------------- names (original: syllable-built + an epithet; canon names are blocked) ----------------
const SYL_A = ['Ka', 'Shi', 'Ra', 'Yo', 'Mi', 'Tsu', 'Ha', 'Ku', 'Se', 'No', 'Ri', 'Ya', 'Ko', 'Ga', 'En', 'Sa', 'Ta', 'Fu', 'Ma', 'Ro'];
const SYL_B = ['zu', 'gen', 'ra', 'kai', 'ho', 'mei', 'ren', 'shu', 'ki', 'tan', 'sen', 'go', 'yu', 'hi', 'ro', 'no', 'kyo', 'ga', 'ten', 'ji'];
const SYL_C = ['', '', 'ri', 'na', 'ka', 'mon', 'jin', 'sai', 'ne', 'ou'];
const EPITHET = { fire: ['of the Ashen Crown', 'the Ember Saint', 'of Red Dawn'], water: ['of the Low Tide', 'the Rain Weaver', 'of Deep Wells'], lightning: ['the Split Sky', 'of White Thunder', 'the Storm Needle'],
  ice: ['of the Still Lake', 'the Winter Fang', 'of Pale Silence'], speed: ['the Untouched', 'of the Last Step', 'the Gale Hound'], gravity: ['the Kneeling Star', 'of the Heavy Heaven', 'the Iron Moon'],
  shadow: ['of the Long Night', 'the Unlit', 'the Hollow Shade'], blood: ['the Red Thread', 'of the Thirsting Rose', 'the Crimson Vow'], illusion: ['of Folded Dreams', 'the Mirror Bloom', 'the False Dawn'],
  spatial: ['the World Seam', 'of Broken Distance', 'the Folding Gate'] };
// blocked: canon Zanpakuto / spirit names (lowercase, spaces removed) so a generated name can never be one of them
export const CANON = ['zangetsu', 'senbonzakura', 'hyorinmaru', 'sodenoshirayuki', 'zabimaru', 'haineko', 'ryujinjakka', 'suzumebachi', 'kyokasuigetsu', 'wabisuke', 'tobiume', 'hozukimaru', 'fujikujaku',
  'ashisogijizo', 'katenkyokotsu', 'sogyonokotowari', 'minazuki', 'kazeshini', 'tenken', 'ruriirokujaku', 'gonryomaru', 'shinso', 'benihime', 'itegumo', 'hisagomaru', 'kinshara', 'sakanade', 'hagurotonbo',
  'tachikaze', 'engetsu', 'gegetsuburi', 'kotenzetsu', 'nijigasumi', 'sakashima', 'muramasa', 'kirikaze', 'haguro', 'kazan', 'tensa', 'kinpika', 'kyoka', 'raika', 'haki'];
export function makeName(r, type) {
  for (let k = 0; k < 20; k++) { const n = pick(r, SYL_A) + pick(r, SYL_B) + pick(r, SYL_C); const low = n.toLowerCase(); if (n.length >= 4 && !CANON.some(c => low === c || low.startsWith(c) || c.startsWith(low))) return { name: n, title: pick(r, EPITHET[type]) }; }
  return { name: 'Kaserin', title: pick(r, EPITHET[type]) };
}
// release commands (original phrases): {N} is the name
const RELEASE = {
  fire: ['Burn the sky to ash, {N}!', 'Wake in flame, {N}!', 'Turn the night red, {N}!'],
  water: ['Rise and swallow the shore, {N}!', 'Fill the empty world, {N}!', 'Break like the tide, {N}!'],
  lightning: ['Tear the heavens open, {N}!', 'Fall like judgment, {N}!', 'Split the silence, {N}!'],
  ice: ['Freeze the falling stars, {N}!', 'Stop the world, {N}!', 'Bloom in the cold, {N}!'],
  speed: ['Outrun the dawn, {N}!', 'Leave the wind behind, {N}!', 'Be gone before the echo, {N}!'],
  gravity: ['Bring the sky down, {N}!', 'Bow, all of creation, {N}!', 'Make the mountains kneel, {N}!'],
  shadow: ['Swallow the light, {N}!', 'Drink the moon, {N}!', 'Hide every star, {N}!'],
  blood: ['Drink deep, {N}!', 'Bind them in red, {N}!', 'Let the vow be paid, {N}!'],
  illusion: ['Dream with open eyes, {N}!', 'Shatter the mirror, {N}!', 'Let the false world bloom, {N}!'],
  spatial: ['Fold the world shut, {N}!', 'Open every door, {N}!', 'Cut the distance, {N}!'],
};
// sealed sword look
export const GUARDS = ['round', 'square', 'flower', 'cross', 'ring', 'star', 'wave', 'none'];
const WRAPS = [0x2a2a40, 0x8a1a1a, 0x1a3a8a, 0xe8e0d0, 0x1a6a3a, 0x5a2a7a, 0xc8a040, 0x101010, 0x3a8aa8, 0xa84a1a];
// personality affinity per type (a spirit's personality leans with its power, but any mix can happen)
const P_FIT = { fire: ['aggressive', 'arrogant', 'bloodthirsty', 'protective'], water: ['calm', 'wise', 'protective', 'mysterious'], lightning: ['aggressive', 'arrogant', 'playful', 'silent'],
  ice: ['calm', 'silent', 'arrogant', 'wise'], speed: ['playful', 'aggressive', 'arrogant', 'silent'], gravity: ['wise', 'arrogant', 'silent', 'protective'], shadow: ['mysterious', 'manipulative', 'silent', 'bloodthirsty'],
  blood: ['bloodthirsty', 'manipulative', 'aggressive', 'mysterious'], illusion: ['manipulative', 'playful', 'mysterious', 'wise'], spatial: ['mysterious', 'wise', 'manipulative', 'calm'] };

// ---------------- the generator ----------------
export function newSeed() { return (Math.floor(Math.random() * 0x7fffffff) ^ (Date.now() & 0x7fffffff)) >>> 0 || 1; }
export function generateZanpakuto(seed) {
  const r = rng(seed >>> 0);
  const rarity = wpick(r, RARITY); const ri = rarityIx(rarity);
  // rarer tiers open rarer Shikai types (gravity / shadow / blood from Rare, illusion / spatial from Epic): discovery, not damage
  const pool = SHIKAI_IDS.filter(t => SHIKAI[t].rar <= ri);
  const type = pick(r, pool);
  const personality = r() < 0.7 ? pick(r, P_FIT[type]) : pick(r, PERS_IDS);
  const fits = REALM_IDS.filter(id => REALMS[id].fit.includes(type) || REALMS[id].fit.includes(personality));
  const realm = r() < 0.8 && fits.length ? pick(r, fits) : pick(r, REALM_IDS);
  const { name, title } = makeName(r, type);
  const relIx = Math.floor(r() * RELEASE[type].length) % RELEASE[type].length; const release = RELEASE[type][relIx].replace('{N}', name); // same draw as pick()
  const call = RELEASE[type][relIx].replace(', {N}!', '!'); // the spoken half (pre-voiced per phrase: _a/bw/rel_<type>_<ix>.mp3); the generated name is the subtitle
  const sword = { guard: pick(r, GUARDS), wrap: pick(r, WRAPS), len: Math.round((0.95 + r() * 0.35) * 100) / 100, curve: Math.round(r() * 100) / 100, tint: SHIKAI[type].col };
  const spirit = { hue: Math.floor(r() * 360), size: Math.round((0.9 + r() * 0.5) * 100) / 100, mark: Math.floor(r() * 4) };
  const flourish = ri >= 4 ? pick(r, ['twin-tone aura', 'a crown of light', 'a second shadow', 'falling petals', 'a ringing blade']) : null; // Legendary+: a visual flourish only
  return { seed: seed >>> 0, name, title, rarity, type, personality, realm, release, call, relIx, sword, spirit, flourish, kit: SHIKAI[type].kit.map(k => k.id) };
}

// ---------------- ranks ----------------
// Each rank's req: xp (from Bleach-world fights / quests / trials), quests done, trials passed, Zanpakuto milestones. Seated Officer runs seat 20 -> 3.
export const RANKS = (() => {
  const L = [{ id: 'academy', name: 'Academy Student', req: {} },
    { id: 'unseated', name: 'Unseated Officer', req: { xp: 120, quests: ['sr_entrance'], trials: ['academy_exam'] } }];
  for (let s = 20; s >= 3; s--) { const i = 20 - s; const req = { xp: 300 + i * 150 + i * i * 12 };
    if (s === 20) { req.quests = ['sr_first_hollow']; } if (s === 17) req.zp = { whisper: true }; if (s === 15) req.kills = 12;
    if (s === 12) req.zp = { named: true }; if (s === 10) req.zp = { shikai: true }; if (s === 6) { req.kills = 40; req.trials = ['tq_parry', 'tq_shunpo', 'tq_kido']; }
    L.push({ id: 'seat' + s, seat: s, name: 'Seated Officer · ' + ordinal(s) + ' Seat', req }); }
  L.push({ id: 'lieutenant', name: 'Lieutenant', req: { xp: 4600, zp: { shikai: true, mastery: 30 }, kills: 60, quests: ['sr_shikai'] } });
  L.push({ id: 'captain', name: 'Captain', req: { xp: 7800, zp: { shikai: true, mastery: 70, rematch: 1 }, kills: 100 } });
  L.push({ id: 'master', name: 'Captain · Mastery', req: { xp: 12000, zp: { mastery: 100, rematch: 2 }, kills: 160 } });
  return L;
})();
function ordinal(n) { return n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'); }
export const rankOf = (b) => RANKS[Math.max(0, Math.min(RANKS.length - 1, b.rank | 0))];
export const SHIKAI_MIN_RANK = 2; // seat 20: an unseated officer has not yet proven themselves enough for the spirit's challenge
// what blocks the next rank: a list of { what, have, need } (empty = can rank up)
export function rankNeeds(b, i = (b.rank | 0) + 1) {
  const R = RANKS[i]; if (!R) return null; const q = R.req, out = [];
  if (q.xp && b.xp < q.xp) out.push({ what: 'Soul XP', have: b.xp | 0, need: q.xp });
  for (const id of q.quests || []) if (!(b.quests[id] && b.quests[id].done)) out.push({ what: 'Quest: ' + (QUESTS[id] ? QUESTS[id].name : id), have: 0, need: 1 });
  for (const id of q.trials || []) if (!b.trials[id]) out.push({ what: 'Trial: ' + (TRIALS[id] || id), have: 0, need: 1 });
  if (q.kills && b.kills < q.kills) out.push({ what: 'Hollows purified', have: b.kills | 0, need: q.kills });
  const z = q.zp || {};
  if (z.whisper && !b.flags.whisper) out.push({ what: 'Hear your Zanpakuto', have: 0, need: 1 });
  if (z.named && !b.named) out.push({ what: "Learn your Zanpakuto's name", have: 0, need: 1 });
  if (z.shikai && !b.shikai) out.push({ what: 'Awaken Shikai', have: 0, need: 1 });
  if (z.mastery && (b.mastery | 0) < z.mastery) out.push({ what: 'Shikai mastery', have: b.mastery | 0, need: z.mastery });
  if (z.rematch && (b.rematch | 0) < z.rematch) out.push({ what: 'Defeat your spirit again (rematch ' + z.rematch + ')', have: b.rematch | 0, need: z.rematch });
  return out;
}
export function canRankUp(b) { const n = rankNeeds(b); return !!n && n.length === 0; }
export function rankUp(b) { if (!canRankUp(b)) return false; b.rank = (b.rank | 0) + 1; b.cs = (b.cs | 0) + 1; return true; } // v1.120.26t +1 Bleach Clan Spin per rank-up
// reiatsu: grows with rank, Shikai, mastery and trust (spiritual pressure)
export function reiatsuMax(b) { return Math.round(100 + (b.rank | 0) * 9 + (b.shikai ? 40 : 0) + (b.mastery | 0) * 0.6 + (b.trust | 0) * 0.2); }
export function pressure(b) { return Math.round(10 + (b.rank | 0) * 4 + (b.shikai ? 18 : 0) + (b.mastery | 0) * 0.25); } // a Hollow far below this staggers under it

// ---------------- quests (main line + training) ----------------
export const QUESTS = {
  sr_entrance: { name: 'Academy Entrance', main: 1, steps: ['Talk to Instructor Hayame at the Academy', 'Training dummies: land a 4-hit combo, a heavy, a perfect block and a Flash Step'], xp: 80 },
  sr_first_hollow: { name: 'First Hollow', main: 2, steps: ['Purify 3 Hollows in the Rukongai outskirts'], xp: 120 },
  sr_whisper: { name: "The Zanpakuto's First Whisper", main: 3, steps: ['Purify 2 more Hollows with your sword', 'Listen: the blade is speaking'], xp: 60 },
  sr_meditate: { name: 'Meditation', main: 4, steps: ['Meditate in a safe place (R)', 'Walk up to your spirit and speak with it'], xp: 80 },
  sr_name: { name: 'Learn Its Name', main: 5, steps: ['Earn its trust (talks + training): 60 trust', 'Reach the 20th Seat', 'Hear its name'], xp: 150 },
  sr_challenge: { name: 'The Challenge', main: 6, steps: ["Accept your spirit's challenge", 'Defeat your Zanpakuto spirit'], xp: 300 },
  sr_shikai: { name: 'Shikai', main: 7, steps: ['Release Shikai (Y) in the world', 'Purify a Hollow with a Shikai ability'], xp: 200 },
  tq_parry: { name: 'Training: Perfect Guard', steps: ['Perfect-block 5 attacks (block the moment a hit lands)'], xp: 90, need: 5, stat: 'perfect' },
  tq_shunpo: { name: 'Training: Flash Step', steps: ['Flash Step 12 times'], xp: 70, need: 12, stat: 'flash' },
  tq_kido: { name: 'Training: Kido', steps: ['Hit enemies with Kido 6 times'], xp: 90, need: 6, stat: 'kido' },
};
export const MAIN_LINE = ['sr_entrance', 'sr_first_hollow', 'sr_whisper', 'sr_meditate', 'sr_name', 'sr_challenge', 'sr_shikai'];
export const TRAIN_LINE = ['tq_parry', 'tq_shunpo', 'tq_kido'];
export const TRIALS = { academy_exam: 'Academy combat exam', tq_parry: 'Perfect Guard', tq_shunpo: 'Flash Step', tq_kido: 'Kido' };
export function cancelQuest(b, id) {
  const q = b && b.quests && b.quests[id];
  if (!q || q.done) return false;
  delete b.quests[id];
  return true;
}
export function availableQuests(b) {
  if (!b || !b.race) return [];
  const qs = b.quests || {}; const out = [];
  const nextMain = MAIN_LINE.find(id => !(qs[id] && qs[id].done));
  if (nextMain && !qs[nextMain]) out.push(nextMain);
  const entDone = !!(qs.sr_entrance && qs.sr_entrance.done) || !!(b.trials && b.trials.academy_exam);
  if (entDone) for (const id of TRAIN_LINE) if (!qs[id]) out.push(id);
  return out;
}

// ---------------- the save (profile.bleach, additive) ----------------
export function srSave(p) {
  if (!p) return null; let b = p.bleach; if (!b || typeof b !== 'object') b = p.bleach = {};
  if (b.v !== SR_V) b.v = SR_V;
  if (typeof b.race !== 'string') b.race = '';
  if (!(b.seed > 0)) b.seed = 0;
  for (const k of ['rank', 'xp', 'trust', 'kills', 'mastery', 'rematch', 'talks', 'trains', 'wins', 'losses']) if (!Number.isFinite(b[k]) || b[k] < 0) b[k] = 0;
  b.trust = Math.min(100, b.trust); b.rank = Math.min(RANKS.length - 1, Math.floor(b.rank));
  for (const k of ['flags', 'quests', 'trials', 'stats', 'cd']) if (!b[k] || typeof b[k] !== 'object') b[k] = {};
  if (!Array.isArray(b.mem)) b.mem = []; if (!Array.isArray(b.log)) b.log = [];
  b.named = !!b.named; b.shikai = !!b.shikai;
  return b;
}
export function chooseRace(b, id, seed) { const R = RACES.find(r => r.id === id); if (!R || !R.live) return false; b.race = id; if (!b.seed) b.seed = seed >>> 0 || 1; if (!b.quests.sr_entrance) b.quests.sr_entrance = { step: 0, n: 0 }; return true; }
export function zpOf(b) { return b && b.seed ? generateZanpakuto(b.seed) : null; }
export function addXp(b, n) { b.xp = (b.xp | 0) + Math.max(0, Math.round(n)); return b.xp; }
export function addTrust(b, n) { b.trust = Math.max(0, Math.min(100, (b.trust | 0) + Math.round(n))); return b.trust; }
// the four answer styles a choice can carry
export const STYLES = ['bold', 'honest', 'humble', 'defiant'];
export function trustDelta(pers, style) { const P = PERSONALITIES[pers]; return P ? P.likes[style] | 0 : 0; }
export const MEM_AT = [25, 50, 75]; // hidden memories unlock at these trust values
export const NAME_TRUST = 60;
export function memUnlocks(b) { const out = []; MEM_AT.forEach((t, i) => { if (b.trust >= t && !b.mem.includes(i)) { b.mem.push(i); out.push(i); } }); return out; }
export function canLearnName(b) { return !b.named && b.trust >= NAME_TRUST && (b.rank | 0) >= SHIKAI_MIN_RANK && !!b.flags.whisper; }
export function nameNeeds(b) { const o = []; if (b.trust < NAME_TRUST) o.push('trust ' + b.trust + '/' + NAME_TRUST); if ((b.rank | 0) < SHIKAI_MIN_RANK) o.push('reach the 20th Seat'); if (!b.flags.whisper) o.push('hear its whisper first'); return o; }
export function canChallenge(b) { return b.named && !b.shikai && (b.rank | 0) >= SHIKAI_MIN_RANK && b.trust >= NAME_TRUST; }
export function canRematch(b) { return b.shikai && (b.rank | 0) >= RANKS.findIndex(r => r.id === 'lieutenant') - 1 + (b.rematch | 0) && (b.rematch | 0) < 2; }
// the spirit grows with you: its level for a fight
export function spiritLevel(b, rematch) { return 1 + (b.rank | 0) * 0.08 + (rematch ? 0.6 + (b.rematch | 0) * 0.4 : 0); }

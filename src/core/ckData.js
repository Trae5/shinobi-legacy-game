// v1.118 CLAN PACK — data only (main bundle). Merged into CLANS / JUTSU / ITEMS / DOJUTSU / CLAN_ROLL by data.js and rinData.js.
// It has to live in the main bundle: parseSave() drops a save whose clan id is unknown and loadSlot() drops jutsu ids it does not know.
// Design: files/shinobi_clan_pack_design.md. Original procedural visuals and audio only; names follow the existing character-inspired pattern.
// `live` = the clan can be rolled in this build. A clan whose chunk (site/ck_<id>.js) is not built yet stays out of the roll table.

export const CK_LIVE = { gojo: false, toji: false, jinwoo: false, anos: false, rimuru: false }; /* this RC ships Anos + Rimuru only; Gojo/Toji/Jin-Woo turn on with their own drops */

const C = (o) => ({ ck: true, ...o });
export const CK_CLANS = {
  gojo: C({ id: 'gojo', name: 'Gojo', rarity: 'Rare', color: '#7fd4ff', color2: '#ff3b4e', color3: '#a35bff', title: 'The Limitless',
    passive: { name: 'Limitless', desc: 'Space itself shields you: every hit is reduced by 8–20% (more when your stamina and chakra are high; each reduced hit costs 3 chakra and 4 stamina). Enemy projectiles near you slow down. It flickers out under 15% chakra or stamina and never blocks a hit fully.' },
    fx: { chakra: 1.2, chakraRegen: 1.2, iframes: 0.04 }, signature: 'gj_infinity', pack: ['gj_infinity', 'gj_blue', 'gj_red', 'gj_purple'],
    abilities: 'Infinity, Lapse: Blue, Reversal: Red, Hollow Purple. Awakening: Six Eyes.', awakening: 'Six Eyes',
    history: 'A rare bloodline that bends the distance between things. A Gojo never quite gets touched: blows slow and stall in the space around them. Their strongest learn to pull space in, push it out, and fuse both into something that erases what it passes.',
    unlock: 'Rare roll (same odds as every Rare clan). The clan mission chain "The Limitless Legacy" at the Veilwatch Archive (far south-east) unlocks Hollow Purple and the Six Eyes awakening.' }),
  toji: C({ id: 'toji', name: 'Toji', rarity: 'Legendary', color: '#c0142a', color2: '#151515', title: 'Heavenly Restriction', noChakra: true,
    passive: { name: 'Heavenly Restriction', desc: 'Born with no chakra at all, paid for with a perfect body: +15% speed, +20% melee, +20% health, +6% armor, a longer dodge window and cheaper dodges, 35% higher jumps, 60% more stamina, weapon bonuses ×1.5 and −15% damage from techniques. Clan chakra techniques, dojutsu, Sage Mode, the beast cloak and the Gates are sealed away; every Toji ability costs stamina. Academy jutsu still work at 60% power from a tiny chakra pool.' },
    fx: { melee: 1.2, hp: 1.2, speed: 1.15, armor: 0.06, crit: 0.04, iframes: 0.08, dodgeCost: 12 }, signature: 'tj_strike', pack: ['tj_strike', 'tj_instinct', 'tj_arsenal', 'tj_zero'], packB: ['tj_exec', 'tj_pursuit', 'tj_annihil', 'tj_minstinct'],
    abilities: 'Heavenly Strike, Predator\u2019s Instinct, Arsenal Mastery, Zero Presence, the Hoard Wyrm weapon inventory. Secret combination with the Inverted Spear of Heaven: Heavenly Monster. Awakening: Restriction Perfected.', awakening: 'Restriction Perfected',
    history: 'One in five hundred is born with the heavens\u2019 restriction: not a drop of chakra, and a body that makes up for it a hundredfold. Chakra sensors cannot feel them, barriers cannot read them, and the clans who rely on techniques have learned to fear the quiet ones.',
    unlock: 'Legendary roll: 1 in 500. Body Mastery grows from weapon hits and kills; the chain "The Sorcerer Hunter\u2019s Road" at the Iron Dojo (far south) leads to Restriction Perfected. Find the Inverted Spear of Heaven through its own hidden scroll quest to unlock Heavenly Monster.' }),
  jinwoo: C({ id: 'jinwoo', name: 'Jin-Woo', rarity: 'Legendary', color: '#6b3cff', title: 'Shadow Monarch',
    passive: { name: 'Shadow Monarch', desc: 'Defeated foes may rise as temporary shadow soldiers (12%); eligible corpses linger for Shadow Extraction.' },
    fx: { melee: 1.12, speed: 1.06, crit: 0.05 }, signature: 'jw_extract', pack: ['jw_extract', 'jw_exchange', 'jw_authority', 'jw_army'],
    abilities: 'Shadow Extraction, Shadow Exchange, Ruler\u2019s Authority, Shadow Army. Awakening: Shadow Monarch.', awakening: 'Shadow Monarch',
    history: 'A bloodline that commands what it defeats.', unlock: 'Legendary roll: 1 in 500 (coming in a later drop).' }),
  anos: C({ id: 'anos', name: 'Anos', rarity: 'Mythical', color: '#e8233a', title: 'Demon King',
    passive: { name: 'Demon King Bloodline', desc: 'Vast magic reserves, magic resistance and more power at high energy.' },
    fx: { chakra: 1.45, chakraRegen: 1.3, jutsu: 1.18, hp: 1.1, melee: 1.15 }, signature: 'an_venuz', pack: ['an_venuz', 'an_eyes', 'an_regen', 'an_authority'],
    abilities: 'Venuzdor, Magic Eyes of Destruction, Source Regeneration, Demon King Authority. Awakening: True Demon King.', awakening: 'True Demon King',
    history: 'A bloodline of destruction that bends law itself.', unlock: 'Mythical roll: 1 in 1,000 (coming in a later drop).' }),
  rimuru: C({ id: 'rimuru', name: 'Rimuru', rarity: 'Mythical', color: '#4fe0d2', title: 'Predator',
    passive: { name: 'Predator + Adaptation', desc: 'Absorb eligible defeated foes for materials and skills (capped).' },
    fx: { chakra: 1.4, chakraRegen: 1.25, jutsu: 1.15, hp: 1.15 }, signature: 'rm_predator', pack: ['rm_predator', 'rm_sage', 'rm_waterblade', 'rm_blackflame'],
    abilities: 'Predator, Great Sage, Water Blade, Black Flame. Awakening: Demon Lord Evolution.', awakening: 'Demon Lord Evolution',
    history: 'A bloodline that becomes what it consumes.', unlock: 'Mythical roll: 1 in 1,000 (coming in a later drop).' }),
};

// type 'Clan Pack' techniques. stam:true = costs stamina (Toji), phys:true = scales with melee damage, not jutsu damage.
const J = (id, ck, name, power, cost, cooldown, icon, color, desc, extra = {}) => ({ id, ck, clan: ck, name, power, cost, cooldown, icon, color, desc, type: 'Clan', nature: (CK_CLANS[ck] ? CK_CLANS[ck].name : ck) + ' · Clan technique', learn: `${CK_CLANS[ck] ? CK_CLANS[ck].name : ck} clan`, ...extra });
export const CK_JUTSU = {
  gj_infinity: J('gj_infinity', 'gojo', 'Infinity', 0, 25, 14, '∞', '#bfeeff', 'A shell of stalled space for up to 4 s: hits on you −60%, projectiles stop in mid-air 2.5 m out and drop. Drains 8 chakra a second and breaks after absorbing 35% of your health. Press again to drop it.'),
  gj_blue: J('gj_blue', 'gojo', 'Lapse: Blue', 32, 22, 8, '🔵', '#3f8cff', 'A point of collapsing space up to 14 m ahead pulls every enemy within 5 m into its centre for 1.2 s (4 hits). Bosses are slowed instead of pulled.'),
  gj_red: J('gj_red', 'gojo', 'Reversal: Red', 58, 30, 10, '🔴', '#ff3b4e', 'Space pushed outward: a 12 m blast in a line that hurls enemies back and stuns them briefly.'),
  gj_purple: J('gj_purple', 'gojo', 'Hollow Purple', 150, 70, 40, '🟣', '#a35bff', 'Blue and Red fused: a 0.9 s wind-up, then a 30 m beam that erases everything in its path and ignores blocking. Unlocks at stage 4 of The Limitless Legacy (Blue and Red at jutsu mastery 3).', { ult: true }),
  tj_strike: J('tj_strike', 'toji', 'Heavenly Strike', 80, 30, 9, '👊', '#d23a3a', 'One blow from a body with no limits: ignores blocking, smashes guards (×2.5 guard damage), staggers, cracks the ground. Breaks barrier domes.', { stam: true, phys: true }),
  tj_instinct: J('tj_instinct', 'toji', "Predator's Instinct", 0, 25, 18, '🐺', '#e8e8e8', 'For 6 s: +10% speed, a longer dodge window, and your body sidesteps the first technique or projectile that would hit you.', { stam: true, phys: true }),
  tj_arsenal: J('tj_arsenal', 'toji', 'Arsenal Mastery', 25, 10, 1.5, '🗡', '#c0c0c8', 'The Hoard Wyrm spits out your next stored weapon with a swap-strike. Every different weapon that lands within 4 s adds +8% damage (up to 4 stacks).', { stam: true, phys: true }),
  tj_zero: J('tj_zero', 'toji', 'Zero Presence', 0, 35, 28, '🌫', '#9a9a9a', 'For 8 s your presence vanishes: enemies more than 6 m away lose track of you and sensing techniques can\u2019t find you. Your first hit deals +40% and crits. Attacking ends it. Not invisibility.', { stam: true, phys: true }),
  // Heavenly Monster (Toji + Inverted Spear of Heaven): bar page B
  tj_exec: J('tj_exec', 'toji', 'Heavenly Execution', 240, 45, 24, '⚔', '#ff1030', 'Heavenly Monster: three strikes (60 + 60 + 120). +30% and a free nullify on a target that is casting, transformed or behind a barrier.', { stam: true, phys: true, hm: true }),
  tj_pursuit: J('tj_pursuit', 'toji', 'Absolute Pursuit', 30, 20, 7, '💨', '#ff5050', 'Heavenly Monster: dash up to 22 m to the enemy you face, untouchable for a moment, with a guaranteed follow-up strike.', { stam: true, phys: true, hm: true }),
  tj_annihil: J('tj_annihil', 'toji', 'Technique Annihilation', 70, 0, 20, '✖', '#ffffff', 'Heavenly Monster: a spear sweep in a 4 m cone that nullifies techniques and silences the target\u2019s last-used technique for 2.5 s.', { stam: true, phys: true, hm: true }),
  tj_minstinct: J('tj_minstinct', 'toji', "Monster's Instinct", 0, 40, 40, '👁', '#ff2a2a', 'Heavenly Monster: 10 s of +20% melee, a longer dodge window, 30% chance to sidestep techniques and projectiles, and a wider Technique Breaker window.', { stam: true, phys: true, hm: true }),
  // later drop (data only so saves and slots keep these ids valid)
  jw_extract: J('jw_extract', 'jinwoo', 'Shadow Extraction', 0, 20, 3, '🜏', '#6b3cff', 'Raise a defeated enemy as a shadow soldier.'),
  jw_exchange: J('jw_exchange', 'jinwoo', 'Shadow Exchange', 18, 15, 9, '⇄', '#6b3cff', 'Swap places with a deployed soldier.'),
  jw_authority: J('jw_authority', 'jinwoo', "Ruler's Authority", 40, 28, 11, '✋', '#8a6bff', 'Telekinetic grip and slam.'),
  jw_army: J('jw_army', 'jinwoo', 'Shadow Army', 0, 45, 30, '⚑', '#4a2aaa', 'Deploy your shadow soldiers.'),
  an_venuz: J('an_venuz', 'anos', 'Venuzdor', 100, 40, 26, '🗡', '#e8233a', 'Summon the black sword that severs effects.'),
  an_eyes: J('an_eyes', 'anos', 'Magic Eyes of Destruction', 0, 25, 18, '👁', '#ff3a3a', 'Disrupt enemy techniques in a cone.'),
  an_regen: J('an_regen', 'anos', 'Source Regeneration', 0, 50, 180, '♻', '#ffcf4a', 'Survive a lethal hit once (long cooldown).'),
  an_authority: J('an_authority', 'anos', 'Demon King Authority', 110, 55, 22, '⛧', '#b00020', 'A crushing seven-ring pressure field.'),
  rm_predator: J('rm_predator', 'rimuru', 'Predator', 0, 15, 4, '🫧', '#4fe0d2', 'Absorb a defeated or weakened foe.'),
  rm_sage: J('rm_sage', 'rimuru', 'Great Sage: Analyze', 0, 10, 12, '🔍', '#9ff0ff', 'Analyze a target: weakness, resist, stats.'),
  rm_waterblade: J('rm_waterblade', 'rimuru', 'Water Blade', 52, 22, 6, '💧', '#4fb0ff', 'A piercing crescent of water.'),
  rm_blackflame: J('rm_blackflame', 'rimuru', 'Black Flame', 85, 40, 15, '🔥', '#5a2a7a', 'Black fire burst with a burn.'),
};

export const CK_EYE = {
  sixeyes: { name: 'Six Eyes', wave: 1, color: '#bff4ff', pattern: 'jougan', maxStage: 1, clan: 'gojo', fx: { crit: 0.03 }, desc: 'Gojo awakening: chakra costs −25%, cooldowns −15%, Limitless +5%, enemies outlined within 40 m, a split-second tell before every enemy attack, a wider Blue and a harder Red.' },
};

export const CK_ITEMS = {
  heavenspear: { id: 'heavenspear', name: 'Inverted Spear of Heaven', icon: '🔱', rarity: 'Legendary', kind: 'equip', slot: 'weapon', price: 0, bound: true, fx: 'nullify', bonus: { str: 10, agi: 6 }, crit: 0.05,
    desc: 'A short crimson-black spear that cuts through techniques. Heavy = Heaven\u2019s Judgment · dodge then light = Piercing Pursuit · tap block into a technique = Technique Breaker · hold heavy = Nullification Impact. Bound: it can never be sold, dropped or traded.' },
  heavenscroll: { id: 'heavenscroll', name: 'Scroll of the Heavenly Weapon', icon: '📜', rarity: 'Legendary', kind: 'key', price: 0, bound: true, desc: 'A scroll no seal could hold. It begins "The Weapon That Defies Heaven".' },
};

// odds method A (root, Nov 10): every tier keeps its total; a new clan takes a fixed weight and its tier-mates shrink in proportion.
export const CK_ROLL = [{ id: 'gojo', tier: 'Rare', w: 2899 }, { id: 'toji', tier: 'Legendary', w: 200 }, { id: 'jinwoo', tier: 'Legendary', w: 200 }, { id: 'anos', tier: 'Mythical', w: 100 }, { id: 'rimuru', tier: 'Mythical', w: 100 }];
export function applyPackRoll(roll) {
  const add = CK_ROLL.filter(r => CK_LIVE[r.id] && !roll.some(x => x.id === r.id)); if (!add.length) return roll;
  for (const tier of [...new Set(add.map(r => r.tier))]) {
    const mates = roll.filter(x => x.tier === tier); const total = mates.reduce((a, x) => a + x.w, 0); const mine = add.filter(r => r.tier === tier); const take = mine.reduce((a, r) => a + r.w, 0);
    const k = (total - take) / total; let left = total - take; const parts = mates.map(x => { const v = x.w * k; return { x, f: Math.floor(v), r: v - Math.floor(v) }; });
    left -= parts.reduce((a, q) => a + q.f, 0); parts.sort((a, b) => b.r - a.r).forEach((q, i) => { q.x.w = q.f + (i < left ? 1 : 0); });
    for (const r of mine) roll.push({ id: r.id, tier: r.tier, w: r.w });
  }
  return roll;
}

// save block (p.ck), filled in additively by ensureCk(); never wiped
export function defaultCk() {
  return { v: 1, page: 0, track: null, granted: {},
    gojo: { st: 0, charts: [], blueN: 0, redN: 0, stillBest: 0, boss: 0, awake: false },
    toji: { st: 0, kills: 0, mist: 0, wyrm: [null, null, null, null], boss: 0, awake: false },
    jinwoo: { st: 0, tabs: [], army: [], ess: 0, elites: [], nextId: 1, boss: 0, awake: false },
    anos: { st: 0, recs: [], trials: { p: 0, l: 0, e: 0 }, q: {}, dmg: 0, boss: 0, awake: false },
    rimuru: { st: 0, journals: [], stomach: {}, lib: [], ana: {}, mimic: [null, null], ep: 0, evo: 0, boss: 0, awake: false, dl: false, q: {}, qv: 2 },
    spear: { q: 0, recs: [], clues: [], trialBest: 0, xp: 0, title: false } };
}
export const CK_IDS = Object.keys(CK_CLANS);
export const isCk = (id) => !!CK_CLANS[id];


// ---------------- clan drop 2 (Jin-Woo, Rimuru, Anos; worker 06b0b1a1) — full texts, live flags, Rimuru's mimic table ----------------
Object.assign(CK_LIVE, { jinwoo: true, rimuru: true, anos: true });
Object.assign(CK_CLANS.jinwoo, { chain: 'The Shadow Monarch\u2019s Trial',
  passive: { name: 'Shadow Monarch', desc: 'Defeated foes can rise again as your shadows. Any normal kill has a 12% chance to raise a temporary Risen soldier for 30 s (one at a time). Eligible foes leave a corpse for 8 s that Shadow Extraction binds to your army for good. +12% melee, +6% speed, +5% crit.' },
  history: 'Long ago a hunter walked into a gate that should have killed him and walked out as something else. Whatever he defeated knelt to him in the dark and rose as his shadow. His line keeps that gift: the fallen remember who beat them, and they answer when called.',
  unlock: 'Legendary roll: 1 in 500. The chain "The Shadow Monarch\u2019s Trial" at the Hollow Gate (far west) leads to the Shadow Monarch awakening.' });
Object.assign(CK_CLANS.rimuru, { chain: 'The Great Evolution',
  passive: { name: 'Predator + Adaptation', desc: 'Absorb fallen foes for materials and Evolution Points. Quest 1 wakes live absorbs (foes under 15%) and skill learning: 3 absorbs of one kind teach its skill for Mimic (T). Taking 3 hits of one element within 10 s gives +15% resistance to it for 20 s. +40% chakra, +25% chakra regen, +15% jutsu damage, +15% health.' },
  history: 'Deep under the Seven Pools lived a being with no fixed shape. It learned by tasting the world and remembered everything it took in. A quiet voice inside it, the Great Sage, counted every lesson. Its descendants still hear that voice.',
  unlock: 'Mythical roll: 1 in 1,000. The questline "The Great Evolution" (5 quests) starts at the Cavern of Seven Pools, far south: Nameless Slime, Great Sage, Demon Lord Evolution, Voice of the World, Ultimate Existence (Ciela).' });
Object.assign(CK_CLANS.anos, { chain: 'The Demon King\u2019s Return', magic: true, fx: { chakra: 1.15, jutsu: 1.06 },
  passive: { name: 'Demon King Bloodline', desc: 'Your chakra is Magic. Dormant until Quest 1 (+15% Magic, +6% jutsu). Quest 1: +45% Magic, +30% Magic regen, +18% jutsu, +15% melee, +10% health and 20% less damage from jutsu. Quest 2 (Source Magic): +15% more Magic and regen, and Overflow: above 70% Magic your Anos techniques deal +15%. Quest 3: health regeneration. Quest 5: full Source Magic.' },
  history: 'Two thousand years before the villages, a king of ash ruled from a black throne and broke every law that tried to bind him. He let himself be sealed so the war would end. His blood did not forget. It is waking up.',
  unlock: 'Mythical roll: 1 in 1,000. Five quests at the Ancient Demon Temple (far east) unlock the techniques one by one, then Venuzdor, then the True Demon King. Track them in Clan Details \u2192 Questline.' });
// Venuzdor: the sword is a quest reward (Quest 4), never part of the roll. Bound: it can't be sold, dropped or traded.
CK_ITEMS.venuzdor = { id: 'venuzdor', name: 'Venuzdor, the Reason-Breaker', icon: '🗡', rarity: 'Mythical', kind: 'key', price: 0, bound: true, desc: 'A black sword that cuts effects instead of flesh. Draw it with the Venuzdor technique (5). Earned in Quest 4 of The Demon King\u2019s Return. Bound: it can never be sold, dropped or traded.' };
// quest-gated stat sheet for the drop-2 clans (called from ckState.ckDerived). lvl = clan mastery level.
export function ck2Derived(p, d) { const k = p.ck && p.ck[p.clan]; if (!k) return d; const n = k.st || 0;
  if (p.clan === 'anos') { if (n >= 1) { d.maxChakra = Math.round(d.maxChakra * 1.26); d.chakraRegen *= 1.3; d.jutsuMul *= 1.113; d.meleeMul *= 1.15; d.maxHp = Math.round(d.maxHp * 1.1); d.techRes = 0.2; }
    if (n >= 2) { d.maxChakra = Math.round(d.maxChakra * 1.15); d.chakraRegen *= 1.15; } if (n >= 3) d.hpRegen += 1.5; if (n >= 5) { d.maxHp = Math.round(d.maxHp * 1.03); d.jutsuMul *= 1.03; d.chakraRegen *= 1.2; d.hpRegen += 1; } }
  if (p.clan === 'rimuru') { if (k.dl || k.awake || n >= 3) { d.jutsuMul *= 1.04; d.meleeMul *= 1.04; }
    if (k.awake) { d.maxChakra = Math.round(d.maxChakra * 1.15); d.maxHp = Math.round(d.maxHp * 1.1); d.hpRegen += 1; } }
  return d; }
const D2 = {
  jw_extract: 'Bind a fresh corpse (within 6 m, 8 s after the kill) to your army. Grunts 75% (+1% per clan mastery level), named foes 40%, bosses 25% (3 tries within 10 s, from stage 3).',
  jw_exchange: 'Swap places with a deployed soldier up to 40 m away: 0.3 s of i-frames and a slash where you land.',
  jw_authority: 'An unseen hand grips everything in a 12 m cone, lifts it for 1.2 s and slams it down. Bosses are shoved instead. Tears shields away and pulls a corpse to you.',
  jw_army: 'Call your roster up to the deploy cap (3; 5 awakened; 7 in Monarch Form). They fight for 60 s or until shattered (back in 45 s). Press it with a full squad out to recall them.',
  rm_predator: 'Engulf a corpse (15 chakra) or a live non-boss foe under 15% health (30) within 5 m: materials, Evolution Points and analysis progress.',
  rm_sage: 'Scan the target in a 20 m cone: 6 s of +12% damage taken, its element, weakness and resistance revealed. The first scan of each kind gives XP.',
  rm_waterblade: 'A thin high-pressure crescent that pierces up to 3 foes along 16 m.',
  rm_blackflame: 'Black fire bursts in a 7 m area and burns 8 a second for 4 s.',
  an_venuz: '15 s: the black sword. Light attacks ×1.6 with +1.2 m reach, and every hit dispels one buff or barrier (bosses need 3 hits). Heavy is Law Severance.',
  an_eyes: 'Foes in a 25 m cone for 6 s: their next cast is disrupted once, they deal 15% less damage, and their element and resistance are shown.',
  an_regen: 'Armed passive: a hit that would kill you leaves 1 HP and heals 35% over 3 s (180 s cooldown, once per duel). Press to heal 30% over 2 s instead.',
  an_authority: 'A seven-ring circle presses down on 9 m: knock-up, 40% slow for 3 s, and every cast inside is cancelled.' };
for (const [k, v] of Object.entries(D2)) if (CK_JUTSU[k]) CK_JUTSU[k].desc = v;
// Rimuru mimic skills: a static table so saved library ids always validate. pw = source power at 100% (mimic casts at 70-85%).
export const CK_MIMIC = {
  mm_flurry: { name: 'Shuriken Flurry', src: 'Rogue Ninja', icon: '✴', pw: 30, cost: 12, cd: 6, el: 'none' },
  mm_fire: { name: 'Fire Blast', src: 'fire caster', icon: '🔥', pw: 48, cost: 22, cd: 8, el: 'fire' },
  mm_sub: { name: 'Substitution Step', src: 'Kurogane', icon: '🪵', pw: 0, cost: 15, cd: 12, el: 'none' },
  mm_veil: { name: 'Veil', src: 'Veiled Sentinel', icon: '🌫', pw: 0, cost: 20, cd: 30, el: 'none' },
  mm_thread: { name: 'Sticky Thread', src: 'Cave Lurker', icon: '🕸', pw: 14, cost: 16, cd: 10, el: 'none' },
  mm_dust: { name: 'Glass Dust', src: 'Glass Moth', icon: '✧', pw: 18, cost: 16, cd: 10, el: 'wind' },
  mm_hide: { name: 'Iron Hide', src: 'Stonehide Boar', icon: '⛨', pw: 0, cost: 18, cd: 20, el: 'earth' },
  mm_bolt: { name: 'Element Bolt', src: 'village elite', icon: '⚡', pw: 44, cost: 20, cd: 7, el: 'lightning' },
  mm_wall: { name: 'Shield Wall', src: 'Graveknight', icon: '▥', pw: 0, cost: 22, cd: 18, el: 'none' },
  mm_tidal: { name: 'Tidal Crush', src: 'Ondrava', icon: '🌊', pw: 120, cost: 50, cd: 30, el: 'water', boss: true },
  mm_ult: { name: 'Devouring Tempest', src: 'Ciela (Ultimate Skill)', icon: '🌀', pw: 120, cost: 60, cd: 45, el: 'yin', ult: true },
};

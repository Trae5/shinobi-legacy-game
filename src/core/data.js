// Static game data: clans, villages, jutsu, items, missions, NPCs, ranks.
// Pure data — no rendering, no DOM.
import { VEX_JUTSU, VEX_MISSIONS } from './vexData.js';
import { RIN_CLAN, RIN_JUTSU, RIN_EYE, RIN_MISSIONS, RIN_NPCS, CLAN_ROLL, SPIN_PRICE } from './rinData.js';
import { CEL_JUTSU, CEL_EYE } from './celData.js';
import { CK_CLANS, CK_JUTSU, CK_EYE, CK_ITEMS } from './ckData.js'; // v1.118 clan pack (data only)

// v1.116 Ryukami Clan (Celestial rarity) (Trae's spec, Nov 9 2026 11:27 PM: files/shinobi_celestial_clan_spec.md). CELESTIAL rarity, 1 in 10,000. #1 strongest clan.
export const CELESTIAL_CLAN = {
  id: 'celestial', name: 'Ryukami', jp: '龍神一族', rarity: 'Celestial', color: '#fff1b8', celestial: true, title: 'Absolute Supremacy',
  abilities: 'Eyes of Creation (dojutsu). Divine Judgment, Universal Dominion, Space-Time Rupture, Heavenly Devourer, Celestial Chains, Creation Authority, Godspeed. Awakening: God of the Celestial Realm. Ultimate: Creation of the Heavenly Realm.',
  passive: { name: 'Absolute Supremacy', desc: 'Infinite Chakra (+60% max chakra, 2.2x chakra regen), Divine Body (+45% max health, +15% damage reduction), Celestial Speed (+16% move speed, longer dodge window), Divine Resistance (stuns wear off 2.5x faster), Eternal Regeneration (strong health regen in combat), Absolute Chakra Control (+32% jutsu damage, +15% melee). The strongest bloodline in Shinobi Legacy.' },
  fx: { chakra: 1.6, chakraRegen: 2.2, hp: 1.45, armor: 0.15, speed: 1.16, iframes: 0.12, jutsu: 1.32, melee: 1.15, hpRegen: 3.5, stunRes: 2.5 },
  signature: 'cel_judgment',
  history: 'Before the five nations, before the first chakra was ever moulded, the Ryukami bloodline walked between the heavens and the earth. Their white and gold eyes saw creation itself. They vanished from history, and only one shinobi in ten thousand is born carrying their light.',
  unlock: 'Celestial roll: 1 in 10,000. Rolling Ryukami gives you Absolute Supremacy now. The Eyes of Creation, the 7 Celestial techniques, the God of the Celestial Realm awakening and the Creation of the Heavenly Realm ultimate unlock through the Celestial Shrine questline, coming in the next pieces of this update.',
};

// v1.109 Vex Clan (Trae, Nov 9 2026 12:58 PM): SECRET, never rolled. Equal to Rin, not above it: Rin = Beast Sovereignty (chakra + health + regen), Vex = Divine Sovereignty (jutsu + speed + genjutsu resistance).
export const VEX_CLAN = {
  id: 'vex', name: 'Vex', rarity: 'Secret', color: '#9b30ff', secret: true, exclusive: true, title: 'The Divine Calamity',
  abilities: 'Reality Breaker, Void Dominion, Divine Punishment, Celestial Rupture, Absolute Erasure. Awakening: God of the Void (Infinite Void, Divine Collapse, Void Ascension, End of Existence).',
  passive: { name: 'Divine Blood', desc: 'Enormous chakra reserves (+35% max chakra), +22% ninjutsu damage, +12% move speed, natural genjutsu resistance (-50% stun time), black-crimson-purple chakra, senses powerful bloodlines. Weaker body than Rin: no bonus health or regeneration.' },
  fx: { chakra: 1.35, jutsu: 1.22, speed: 1.12, chakraRegen: 1.25, iframes: 0.08 },
  signature: 'push',
  history: 'One of the most powerful bloodlines ever found. Their ancestors bent dimensions, distorted reality and wielded chakra of black, crimson and purple. The only clan that can rival the Rin: the Rin hold Beast Sovereignty, the Vex hold Divine Sovereignty, and neither is above the other.',
  unlock: 'Secret roll: 1 in 2000, same as Rin. Rolling Vex gives you Divine Blood now. The 5 Vex techniques and the God of the Void awakening unlock through the Vex trials (hidden rift, Vex missions, the Vex Clan Guardian, the awakening trial), coming in the next update.',
};

export const CLANS = {
  uchiha: {
    id: 'uchiha', name: 'Uchiha', rarity: 'Rare', color: '#d23a3a',
    passive: { name: 'Combat Awareness', desc: 'Increased perception and combat awareness: +15% critical hit chance, much longer dodge window.' }, abilities: 'Sharingan, Fire Release, Genjutsu, Copy Technique. Progression: Three-Tomoe Sharingan, Mangekyo Sharingan, Eternal Mangekyo Sharingan. Ultimate: Susanoo.',
    signature: 'phoenix', aff: 'fire', // v1.120.24k clan primary element (elementRoll CLAN_AFF)
    history: 'A proud clan of fire users whose eyes read an opponent\'s movement a heartbeat before it happens.',
  },
  hyuga: {
    id: 'hyuga', name: 'Hyuga', rarity: 'Rare', color: '#b8b6ff',
    passive: { name: 'Byakugan Precision', desc: 'Increased perception and chakra precision: melee hits drain enemy chakra and refill yours.' }, abilities: 'Byakugan, Gentle Fist, Eight Trigrams.',
    signature: 'rotation',
    history: 'Masters of close combat who strike the flow of chakra itself instead of the body.',
  },
  uzumaki: {
    id: 'uzumaki', name: 'Uzumaki', rarity: 'Uncommon', color: '#ff7a2f',
    passive: { name: 'Uzumaki Reserves', desc: 'Massive chakra reserves and enhanced vitality: +40% max chakra, double chakra regen.' }, abilities: 'Adamantine Sealing Chains, Chakra Chains, Barrier Seals.',
    signature: 'spiral',
    history: 'Sealing experts with life force so deep their chakra seems bottomless.',
  },
  nara: {
    id: 'nara', name: 'Nara', rarity: 'Uncommon', color: '#5b6b3a',
    passive: { name: 'Shadow Strategist', desc: 'Increased strategy and chakra control: heavy attacks pin the target in place for 1 second.' }, abilities: 'Shadow Possession, Shadow Sewing, Shadow Control.',
    signature: 'shadowbind',
    history: 'Strategists who fight with shadows and patience, ending battles before they begin.',
  },
  senju: {
    id: 'senju', name: 'Senju', rarity: 'Rare', color: '#3fa86a',
    passive: { name: 'Senju Vitality', desc: 'High vitality and chakra reserves: +10% all damage, constant health regeneration.' }, abilities: 'Wood Release potential, chakra enhancement, healing.',
    signature: 'grove',
    history: 'An ancient, versatile clan whose vitality lets them heal wounds that would stop anyone else.',
  },
  kaguya: {
    id: 'kaguya', name: 'Kaguya', rarity: 'Uncommon', color: '#e8e2d0',
    passive: { name: 'Bone Armor', desc: 'Bone armor: take 20% less damage and deal 20% more melee damage.' }, abilities: 'Bone Manipulation, Bone Bullets, Dance of the Seedling Fern.',
    signature: 'bonedance',
    history: 'A fierce warrior clan that shapes its own bones into armor and blades.',
  },

  // v1.103 Trae's clan system (Nov 9, 2026)
  kaze: { id: 'kaze', name: 'Kaze', rarity: 'Common', color: '#9ef0d8', v103: true, abilities: 'Wind control, faster movement.', passive: { name: 'Gale Step', desc: '+8% move speed, +20% stamina regen.' }, fx: {"speed": 1.08, "stamRegen": 1.2}, signature: 'windblade', history: 'Wind-walkers of the high passes who move like a breeze and strike like a gust.' },
  mori: { id: 'mori', name: 'Mori', rarity: 'Common', color: '#5fae4a', v103: true, abilities: 'Plant growth, root traps.', passive: { name: 'Rooted Life', desc: 'Slow health regeneration, +5% jutsu damage.' }, fx: {"hpRegen": 0.6, "jutsu": 1.05}, signature: 'grove', history: 'Forest keepers whose chakra makes roots and vines answer their call.' },
  tetsu: { id: 'tetsu', name: 'Tetsu', rarity: 'Common', color: '#9a8f7d', v103: true, abilities: 'Earth armor, defense boost.', passive: { name: 'Iron Skin', desc: 'Take 15% less damage.' }, fx: {"armor": 0.15}, signature: 'rotation', history: 'A stubborn mountain clan that wraps itself in living stone.' },
  hoshino: { id: 'hoshino', name: 'Hoshino', rarity: 'Common', color: '#a7c8ff', v103: true, abilities: 'Chakra sensing, enhanced vision.', passive: { name: 'Star Sight', desc: '+8% critical hit chance, +10% max chakra.' }, fx: {"crit": 0.08, "chakra": 1.1}, signature: 'rotation', history: 'Star-watchers who feel chakra the way others feel the wind.' },
  raiko: { id: 'raiko', name: 'Raiko', rarity: 'Rare', color: '#ffe14a', v103: true, abilities: 'Lightning dash, shockwaves.', passive: { name: 'Static Surge', desc: '+10% move speed, +8% melee damage.' }, fx: {"speed": 1.1, "melee": 1.08}, signature: 'spiral', history: 'Thunder-born fighters who close any distance in a crackling flash.' },
  kuro: { id: 'kuro', name: 'Kuro', rarity: 'Rare', color: '#6a5a8a', v103: true, abilities: 'Shadow clones, shadow binding.', passive: { name: 'Umbral Veil', desc: '+10% jutsu damage, longer dodge window.' }, fx: {"jutsu": 1.1, "iframes": 0.1}, signature: 'shadowbind', history: 'A secretive clan that hides in shadows and fights with doubles of itself.' },
  shirogane: { id: 'shirogane', name: 'Shirogane', rarity: 'Rare', color: '#bfe9ff', v103: true, abilities: 'Ice mirrors, freezing techniques.', passive: { name: 'Frost Mirror', desc: '+12% jutsu damage, take 5% less damage.' }, fx: {"jutsu": 1.12, "armor": 0.05}, signature: 'windblade', history: 'Silver-haired ice users from the frozen north, calm as still water.' },
  arashi: { id: 'arashi', name: 'Arashi', rarity: 'Rare', color: '#6fb6ff', v103: true, abilities: 'Storm attacks, wind and lightning.', passive: { name: 'Eye of the Storm', desc: '+10% jutsu, +5% melee, +5% move speed.' }, fx: {"jutsu": 1.1, "melee": 1.05, "speed": 1.05}, signature: 'windblade', history: 'Storm-callers who fight with wind and lightning at once.' },
  tsukino: { id: 'tsukino', name: 'Tsukino', rarity: 'Legendary', color: '#d9d4ff', v103: true, abilities: 'Moon illusions, lunar chakra.', passive: { name: 'Lunar Tide', desc: '+25% max chakra, +15% jutsu damage, longer dodge window.' }, fx: {"chakra": 1.25, "jutsu": 1.15, "iframes": 0.1}, signature: 'pull', history: 'Moon-blessed illusionists whose chakra rises and falls with the night.' },
  ryujin: { id: 'ryujin', name: 'Ryujin', rarity: 'Legendary', color: '#ff7a3a', v103: true, abilities: 'Dragon chakra, enhanced strength.', passive: { name: 'Dragon Heart', desc: '+25% melee damage, +15% max health.' }, fx: {"melee": 1.25, "hp": 1.15}, signature: 'fireball', history: 'Descendants of a dragon pact, with strength no normal body should hold.' },
  amateru: { id: 'amateru', name: 'Amateru', rarity: 'Legendary', color: '#ffb43a', v103: true, abilities: 'Solar flames, healing aura.', passive: { name: 'Solar Grace', desc: '+15% jutsu damage, steady health regeneration.' }, fx: {"jutsu": 1.15, "hpRegen": 1.5}, signature: 'phoenix', history: 'Sun priests whose flames burn enemies and mend allies.' },
  ketsuryu: { id: 'ketsuryu', name: 'Ketsuryu', rarity: 'Legendary', color: '#c21a2e', v103: true, abilities: 'Blood manipulation, regeneration.', passive: { name: 'Crimson Vein', desc: 'Fast health regeneration, +12% melee damage.' }, fx: {"hpRegen": 2.5, "melee": 1.12}, signature: 'bonedance', history: 'A feared bloodline that bends its own blood into weapons and heals almost anything.' },
  petal: { id: 'petal', name: 'Patel', rarity: 'Mythical', color: '#ff8fc8', v103: true, abilities: 'Petal Storm, Blossom Prison, Sakura Clone, Eternal Bloom. Awakening: Divine Blossom. Ultimate: Thousand Petal Catastrophe.', passive: { name: 'Petal Regeneration', desc: 'Slowly restores health and chakra: big health regen, +60% chakra regen, +20% max chakra, +15% jutsu damage.' }, fx: {"hpRegen": 3, "chakraRegen": 1.6, "chakra": 1.2, "jutsu": 1.15}, signature: 'grove', history: 'A mythical clan of blossom and nature. Masters of healing, battlefield control and area attacks, said to be almost the equal of the Rin.' },
  venture: { id: 'venture', name: 'Ventura', rarity: 'Mythical', color: '#8a6bff', v103: true, abilities: 'Rift Step, Dimension Crush, Void Barrier, Spatial Clone. Awakening: Infinite Rift. Ultimate: Worldbreaker.', passive: { name: 'Rift Walker', desc: 'Increased movement and reduced dash cost: +15% move speed, much longer dodge window, cheaper dodges, +15% jutsu, +10% melee.' }, fx: {"speed": 1.15, "iframes": 0.2, "dodgeCost": 12, "jutsu": 1.15, "melee": 1.1}, signature: 'push', history: 'A mythical clan that walks between dimensions. Masters of mobility and space-time, said to be almost the equal of the Rin.' },
  // v1.104 Naruto + Bleach clans (Trae, Nov 9 2026 11:49 AM)
  akimichi: { id: 'akimichi', name: 'Akimichi', rarity: 'Common', color: '#e0a040', v104: true, abilities: 'Expansion Jutsu, Human Boulder, Partial Expansion.', passive: { name: 'Calorie Strength', desc: 'Increased strength and health: +12% melee damage, +15% max health.' }, fx: {"melee": 1.12, "hp": 1.15}, signature: 'rotation', history: 'A big-hearted clan that turns chakra into raw size and strength.' },
  inuzuka: { id: 'inuzuka', name: 'Inuzuka', rarity: 'Common', color: '#b07a4a', v104: true, abilities: 'Beast Mimicry, Fang Over Fang, Enhanced Smell.', passive: { name: 'Beast Instinct', desc: 'Increased speed and tracking: +10% move speed, +5% critical hit chance.' }, fx: {"speed": 1.1, "crit": 0.05}, signature: 'bonedance', history: 'Wild fighters who hunt side by side with their ninja hounds.' },
  aburame: { id: 'aburame', name: 'Aburame', rarity: 'Common', color: '#5a7a5a', v104: true, abilities: 'Insect Swarm, Bug Tracking, Chakra Drain.', passive: { name: 'Insect Armor', desc: 'Insect armor: take 12% less damage, +10% chakra regen.' }, fx: {"armor": 0.12, "chakraRegen": 1.1}, signature: 'shadowbind', history: 'A quiet clan whose bodies host chakra-eating insects.' },
  sarutobi: { id: 'sarutobi', name: 'Sarutobi', rarity: 'Rare', color: '#ff6a2a', v104: true, abilities: 'Fire Release, Ash Pile Burning, Monkey Summoning.', passive: { name: 'Will of Fire', desc: 'Increased ninjutsu damage: +15% jutsu damage.' }, fx: {"jutsu": 1.15}, signature: 'fireball', history: 'A proud line of fire users who have led their village through every war.' },
  hozuki: { id: 'hozuki', name: 'Hozuki', rarity: 'Rare', color: '#4fb6e0', v104: true, abilities: 'Hydrification, Water Gun, Water Clone.', passive: { name: 'Hydrification', desc: 'Body liquefaction: longer dodge window, take 8% less damage.' }, fx: {"iframes": 0.15, "armor": 0.08}, signature: 'windblade', history: 'Mist-born fighters who can turn their bodies into water.' },
  yuki: { id: 'yuki', name: 'Yuki', rarity: 'Rare', color: '#cfefff', v104: true, abilities: 'Ice Release, Ice Mirrors, Frozen Prison.', passive: { name: 'Ice Resistance', desc: 'Ice resistance: take 10% less damage, +10% jutsu damage.' }, fx: {"armor": 0.1, "jutsu": 1.1}, signature: 'windblade', history: 'A rare clan born with ice in their chakra, feared and hunted for it.' },
  fuma: { id: 'fuma', name: 'Fuma', rarity: 'Legendary', color: '#8a8a9a', v104: true, abilities: 'Advanced shuriken techniques, traps, weapon mastery.', passive: { name: 'Weapon Master', desc: 'Increased weapon damage: +20% melee damage, +6% critical hit chance.' }, fx: {"melee": 1.2, "crit": 0.06}, signature: 'windblade', history: 'A shadowy clan of weapon masters and trap makers.' },
  otsutsuki: { id: 'otsutsuki', name: 'Otsutsuki', rarity: 'Mythical', color: '#f2f2ff', v104: true, abilities: 'Byakugan, chakra absorption, space-time techniques. Progression: Rinnegan and special dojutsu unlocks. Ultimate: Heavenly Dimension.', passive: { name: 'Divine Chakra', desc: 'Divine chakra: +25% max chakra, +40% chakra regen, +15% jutsu damage, +10% max health.' }, fx: {"chakra": 1.25, "chakraRegen": 1.4, "jutsu": 1.15, "hp": 1.1}, signature: 'push', history: 'Celestial beings from beyond the stars, the source of chakra itself.' },
  karma: { id: 'karma', name: 'Karma Bloodline', rarity: 'Mythical', color: '#7a2aff', v104: true, abilities: 'Chakra Absorption, Space-Time Portals, Enhanced Combat. Ultimate: Complete Karma Awakening.', passive: { name: 'Karma Amplification', desc: 'Karma amplification: +15% melee, +12% jutsu, +10% move speed, longer dodge window.' }, fx: {"melee": 1.15, "jutsu": 1.12, "speed": 1.1, "iframes": 0.1}, signature: 'pull', history: 'Carriers of a strange mark that slowly rewrites the body with divine power.' },
  shiba: { id: 'shiba', name: 'Shiba', rarity: 'Rare', color: '#ff8a3a', v104: true, abilities: 'Explosive spiritual attacks, high-speed combat.', passive: { name: 'Spiritual Pressure', desc: 'Increased spiritual pressure: +10% jutsu, +5% move speed.' }, fx: {"jutsu": 1.1, "speed": 1.05}, signature: 'fireball', history: 'A once-noble house known for explosive spiritual power and big personalities.' },
  kuchiki: { id: 'kuchiki', name: 'Kuchiki', rarity: 'Rare', color: '#e8c8ff', v104: true, abilities: 'Sword mastery, refined spiritual energy, flash step.', passive: { name: 'Sword Control', desc: 'Enhanced sword control: +12% melee damage, +5% critical hit chance.' }, fx: {"melee": 1.12, "crit": 0.05}, signature: 'windblade', history: 'A proud noble house whose swords scatter like a thousand petals.' },
  shihoin: { id: 'shihoin', name: 'Shihōin', rarity: 'Legendary', color: '#c89a3a', v104: true, abilities: 'Shunko, Flash Step, hand-to-hand combat.', passive: { name: 'Flash Goddess', desc: 'Extreme movement speed: +15% move speed, cheaper dodges, +10% melee.' }, fx: {"speed": 1.15, "dodgeCost": 14, "melee": 1.1}, signature: 'spiral', history: 'A noble house of flash-step masters and hand-to-hand legends.' },
  shihoinroyal: { id: 'shihoinroyal', name: 'Shihōin Royal Bloodline', rarity: 'Legendary', color: '#ffd84a', v104: true, abilities: 'Advanced Shunko, lightning techniques, spiritual pressure control.', passive: { name: 'Royal Lightning', desc: 'Increased speed and agility: +12% move speed, +12% jutsu, +5% critical hit chance.' }, fx: {"speed": 1.12, "jutsu": 1.12, "crit": 0.05}, signature: 'spiral', history: 'The royal line of the Shihōin, wrapped in lightning and pride.' },
  kurosaki: { id: 'kurosaki', name: 'Kurosaki Bloodline', rarity: 'Mythical', color: '#ff5a2a', v104: true, abilities: 'Hollow powers, Shinigami powers, Quincy potential. Awakening: True Hybrid Form. Ultimate: Combined Spiritual Release.', passive: { name: 'Hybrid Spiritual Energy', desc: 'Hybrid spiritual energy: +20% melee, +12% jutsu, +15% max health, health regen.' }, fx: {"melee": 1.2, "jutsu": 1.12, "hp": 1.15, "hpRegen": 1.2}, signature: 'bonedance', history: 'A bloodline that mixes every kind of spiritual power at once.' },
  ishida: { id: 'ishida', name: 'Ishida Bloodline', rarity: 'Mythical', color: '#9ad0ff', v104: true, abilities: 'Quincy techniques, spirit weapon creation, Blut Vene, Blut Arterie. Ultimate: Vollständig.', passive: { name: 'Spirit Particles', desc: 'Spiritual particle manipulation: +20% jutsu, take 10% less damage, +8% critical hit chance.' }, fx: {"jutsu": 1.2, "armor": 0.1, "crit": 0.08}, signature: 'windblade', history: 'Quincy archers who gather spirit particles into weapons of light.' },
  royalsoul: { id: 'royalsoul', name: 'Royal Soul Bloodline', rarity: 'Mythical', color: '#fff2a8', v104: true, abilities: 'Massive spiritual pressure, advanced spiritual techniques. Ultimate: Royal Awakening.', passive: { name: 'Royal Spiritual Authority', desc: 'Royal spiritual authority: +25% max chakra, +15% jutsu, +10% melee, +10% max health.' }, fx: {"chakra": 1.25, "jutsu": 1.15, "melee": 1.1, "hp": 1.1}, signature: 'push', history: 'An ancient royal bloodline whose spiritual pressure alone makes others kneel.' },
  rin: RIN_CLAN,
  vex: VEX_CLAN,
  celestial: CELESTIAL_CLAN,
  ...CK_CLANS, // v1.118 clan pack: gojo, toji (+ jinwoo, anos, rimuru: data only until their drop)
};
// Clan rarity labels follow the clan roll tiers (Rin 1 in 2000).
for (const r of CLAN_ROLL) if (CLANS[r.id]) CLANS[r.id].rarity = r.tier;
// v1.120.26t WORLD-LOCKED CLANS (Trae, Nov 11 10:25 PM: "move every bleach clan to be only able to be spinned on the bleach world and the naruto and other clans in the ninja world").
// Every clan carries its world; a clan spin only draws from the current world's clans (roll.js liveRoll), and a clan's passive/techniques only work in its world.
for (const c of Object.values(CLANS)) c.world = /^(shiba|kuchiki|shihoin(royal)?|kurosaki|ishida|royalsoul)$/.test(c.id) ? 'bleach' : 'naruto';
// old v1.0 clans stay defined (admin / old code paths) but are no longer rolled
// v1.104: the six original clans are back in the roll (Trae's Naruto list)

export const VILLAGES = {
  leaf: {
    id: 'leaf', name: 'Hidden Leaf', full: 'Hidden Leaf Village',
    ground: 0x74c04f, ground2: 0x5aa33f, wall: 0xf3dcb8, roof: 0xd9532c, trim: 0x8a4b2a,
    sky: 0x8fd3ff, fog: 0xbfe6ff, roofType: 'gable', tree: 0x2f8a3a, spawn: [0, 8], dirt: 0xc9a46b,
  },
  sand: {
    id: 'sand', name: 'Hidden Sand', full: 'Hidden Sand Village',
    ground: 0xe2c287, ground2: 0xd0aa6c, wall: 0xd9b27a, roof: 0xc4935a, trim: 0x8f6a3e,
    sky: 0xffd8a3, fog: 0xf3dcb0, roofType: 'dome', tree: 0x7a9a3a, spawn: [8, 8], dirt: 0xe8cf9b,
  },
  mist: {
    id: 'mist', name: 'Hidden Mist', full: 'Hidden Mist Village',
    ground: 0x6f9a86, ground2: 0x5c8573, wall: 0xb8c4c9, roof: 0x3d5a73, trim: 0x2b3c48,
    sky: 0xb6cad4, fog: 0xc6d6dd, roofType: 'cone', tree: 0x2f6b55, spawn: [-8, 8], dirt: 0x9aa79a,
  },
  cloud: {
    id: 'cloud', name: 'Hidden Cloud', full: 'Hidden Cloud Village',
    ground: 0x9cc58a, ground2: 0x86b076, wall: 0xf4f6f8, roof: 0x3a72c9, trim: 0x2a3f6a,
    sky: 0xa8dcff, fog: 0xdcefff, roofType: 'cone', tree: 0x3f8f5a, spawn: [0, -8], dirt: 0xc8c2b0,
  },
  stone: {
    id: 'stone', name: 'Hidden Stone', full: 'Hidden Stone Village',
    ground: 0x9b8b6e, ground2: 0x86775d, wall: 0x8d7b66, roof: 0x5b4a3c, trim: 0x3e3128,
    sky: 0xc9d6e0, fog: 0xd6d2c8, roofType: 'flat', tree: 0x56703a, spawn: [-6, -6], dirt: 0xae9a78,
  },
};

export const HAIRSTYLES = [
  { id: 'messy', name: 'Messy Spiky' }, // v1.118 layered styles (blocky avatar)
  { id: 'wavy', name: 'Long Wavy' },
  { id: 'spiky', name: 'Spiky' },
  { id: 'swept', name: 'Swept' },
  { id: 'long', name: 'Long' },
  { id: 'ponytail', name: 'Ponytail' },
  { id: 'bun', name: 'Twin Buns' },
  { id: 'short', name: 'Buzz' },
];
export const HAIR_COLORS = ['#1b1b22', '#f2c94c', '#e8623a', '#c23b3b', '#5a3a26', '#e9e9f0', '#4a6fd8', '#e889c0', '#3fae6a'];
export const EYE_COLORS = ['#2b2b33', '#3a7bd5', '#4bb06a', '#c03030', '#d9d4ff', '#8a5a2b', '#a24bd6'];
export const OUTFIT_COLORS = ['#2b3a55', '#1f7a72', '#3d6b3d', '#6b3d8a', '#c23b3b', '#222226', '#e8e2d0', '#2f8fbf'];
export const HEADBANDS = [
  { id: 'forehead', name: 'Forehead' },
  { id: 'neck', name: 'Neck' },
  { id: 'arm', name: 'Arm' },
  { id: 'bandana', name: 'Bandana' },
  { id: 'waist', name: 'Waist' },
  { id: 'none', name: 'None' },
];
// v1.116 character creator v5: body type, height, face, skin, masks, armour, cloaks, accessories, clan crest
const L_ = (s) => s.split(',').map(x => { const [id, name] = x.split(':'); return { id, name }; });
export const LOOK = {
  build: L_('slim:Slim,athletic:Athletic,broad:Broad,heavy:Heavy'), face: L_('oval:Oval,round:Round,sharp:Sharp,strong:Strong jaw'),
  height: [{ id: 0.9, name: 'Short' }, { id: 0.96, name: 'Below avg' }, { id: 1, name: 'Average' }, { id: 1.05, name: 'Tall' }, { id: 1.1, name: 'Very tall' }],
  mask: L_('none:None,cloth:Cloth mask,anbu:ANBU mask,fox:Fox mask'), armor: L_('none:None,flak:Flak vest,samurai:Samurai,anbu:ANBU plate'),
  cloak: L_('none:None,travel:Travel cloak,akatsuki:Red-cloud cloak,kage:Kage robe,anbu:Dark cloak'), acc: L_('none:None,scarf:Scarf,goggles:Goggles,gourd:Sand gourd,pouch:Tool pouch'),
  crest: [{ id: false, name: 'Hidden' }, { id: true, name: 'Show clan crest' }],
  style: [{ id: 'blocky', name: 'Blocky' }, { id: 'classic', name: 'Classic' }], // v1.118 avatar model; saves without it stay classic
};
export const SKIN_TONES = ['#f4cfa8', '#ffe0c4', '#e8b88a', '#c99366', '#a8744a', '#7a5234', '#5a3a26'];

export const RANKS = [
  { name: 'Academy Student', minLevel: 1 },
  { name: 'Genin', minLevel: 3 },
  { name: 'Chunin', minLevel: 6 },
  { name: 'Jonin', minLevel: 10 },
  { name: 'Special Jonin', minLevel: 14 },
  { name: 'ANBU', minLevel: 18 },
  { name: 'Kage-level', minLevel: 25 },
];

// Jutsu definitions. Gameplay effects live in game/jutsu.js keyed by id.
export const JUTSU = {
  fireball: { id: 'fireball', power: 42, name: 'Fireball', nature: 'Fire Release', type: 'Ninjutsu', cost: 25, cooldown: 4, icon: '🔥', color: '#ff6a2a',
    desc: 'Exhale a blazing sphere that explodes on impact, burning everything nearby.' },
  windblade: { id: 'windblade', power: 30, name: 'Wind Blade', nature: 'Wind Release', type: 'Ninjutsu', cost: 20, cooldown: 3, icon: '🌪', color: '#8ff0d0',
    desc: 'A razor crescent of wind that slices through every enemy in a line.' },
  substitution: { id: 'substitution', power: 0, name: 'Substitution', nature: 'Basic', type: 'Ninjutsu', cost: 15, cooldown: 8, icon: '🪵', color: '#c9a46b',
    desc: 'Vanish in smoke and reappear behind, leaving a log decoy that draws enemy attacks. Brief invulnerability.' },
  phoenix: { id: 'phoenix', power: 20, name: 'Phoenix Flower', nature: 'Fire Release', type: 'Clan', cost: 35, cooldown: 9, icon: '🌸', color: '#ff4040', clan: 'uchiha',
    desc: 'Five homing flames spread out and hunt down nearby enemies.' },
  rotation: { id: 'rotation', power: 34, name: 'Palm Rotation', nature: 'Taijutsu', type: 'Clan', cost: 30, cooldown: 8, icon: '🌀', color: '#cfd8ff', clan: 'hyuga',
    desc: 'Spin a dome of chakra that blasts enemies away and blocks attacks while it spins.' },
  spiral: { id: 'spiral', power: 75, name: 'Spiral Sphere', nature: 'Chakra', type: 'Clan', cost: 40, cooldown: 8, icon: '💠', color: '#5ab8ff', clan: 'uzumaki',
    desc: 'Dash forward with a roaring sphere of compressed chakra for a massive hit.' },
  shadowbind: { id: 'shadowbind', power: 12, name: 'Shadow Bind', nature: 'Yin', type: 'Clan', cost: 30, cooldown: 10, icon: '🌑', color: '#30303a', clan: 'nara',
    desc: 'Your shadow spreads out and freezes every enemy within 9 m for 3.5 seconds.' },
  grove: { id: 'grove', power: 26, name: 'Healing Grove', nature: 'Wood Release', type: 'Clan', cost: 35, cooldown: 12, icon: '🌳', color: '#6ad06a', clan: 'senju',
    desc: 'Wooden pillars burst from the ground around you, striking foes and healing 30% of your health.' },
  bonedance: { id: 'bonedance', power: 30, name: 'Bone Spear Dance', nature: 'Bone', type: 'Clan', cost: 30, cooldown: 10, icon: '🦴', color: '#f2ecd8', clan: 'kaguya',
    desc: 'Bone spears erupt in a ring around you, then coat your arms: +40% melee damage for 8 seconds.' },
  // Power jutsu: unlocked by dojutsu / tailed beasts (or instantly through the owner panel).
  amaterasu: { id: 'amaterasu', power: 14, name: 'Black Flame', nature: 'Fire Release', type: 'Dojutsu', cost: 45, cooldown: 10, icon: '⚫', color: '#2a0a2a', grant: 'mangekyo',
    desc: 'Mangekyo technique: black flames latch onto the target and keep burning for 6 seconds. Damage over time.' },
  push: { id: 'push', power: 40, name: 'Almighty Push', nature: 'Yang', type: 'Dojutsu', cost: 40, cooldown: 9, icon: '🟣', color: '#b48cff', grant: 'rinnegan',
    desc: 'Rinnegan technique: a wave of repulsion blasts every enemy within 11 m away and knocks enemy projectiles back.' },
  pull: { id: 'pull', power: 15, name: 'Universal Pull', nature: 'Yin', type: 'Dojutsu', cost: 25, cooldown: 7, icon: '🧲', color: '#9a7aff', grant: 'rinnegan',
    desc: 'Rinnegan technique: rip the nearest enemy within 25 m to you and stun it for 1.5 seconds.' },
  beastbomb: { id: 'beastbomb', power: 180, name: 'Tailed Beast Bomb', nature: 'Beast', type: 'Tailed Beast', cost: 30, cooldown: 14, icon: '💣', color: '#ff3a10', grant: 'beast', sync: 30,
    desc: 'Charge a sphere of beast chakra for a moment, then launch it: a huge explosion (10 m). Needs a sealed tailed beast and 30 sync.' },
};
Object.assign(JUTSU, RIN_JUTSU, VEX_JUTSU, CEL_JUTSU, CK_JUTSU);
export const BASE_JUTSU = ['chakrablast', 'palmstrike', 'substitution']; // v1.120.24k no element: Fireball/Wind Blade come from the element spin
export const ELEMENTS = {
  fire: { name: 'Fire Release', color: '#ff6a2a' }, water: { name: 'Water Release', color: '#3fa4ff' }, wind: { name: 'Wind Release', color: '#8ff0d0' },
  earth: { name: 'Earth Release', color: '#b08a50' }, lightning: { name: 'Lightning Release', color: '#e8f060' }, yin: { name: 'Yin Release', color: '#6a4aa8' },
};

// Dojutsu (eye techniques) — data-driven. Each eye: colour + pattern (drawn on the model's eyes), maxStage (evolution stages,
// e.g. Sharingan 1–3 tomoe), fx (per-stage passives, summed/multiplied across all owned eyes), grants (jutsu unlocked),
// implies (other eyes it includes at a stage). wave 1 = playable now; wave 2 = listed greyed, not grantable yet.
// fx keys: crit (+chance per stage), iframes (+s per stage), slowmo (+s evade slow-motion per stage), jutsuMul (x), drain (+chakra per melee hit), xray (see enemies through walls).
export const DOJUTSU = {
  sharingan: { name: 'Sharingan', wave: 1, color: '#e0141e', pattern: 'tomoe', maxStage: 3, stageNames: ['1 tomoe', '2 tomoe', '3 tomoe'],
    fx: { crit: 0.05, iframes: 0.1, slowmo: 0.25 }, desc: '1–3 tomoe. Each tomoe: +5% crit, longer dodge i-frames, and a longer slow-motion window when you evade an attack.' },
  mangekyo: { name: 'Mangekyo Sharingan', wave: 1, color: '#c4000c', pattern: 'pinwheel', maxStage: 1, implies: { sharingan: 3 }, grants: ['amaterasu'],
    fx: {}, desc: 'Includes a 3-tomoe Sharingan. Unlocks Black Flame (burning damage over time).' },
  rinnegan: { name: 'Rinnegan', wave: 1, color: '#b9a4ff', pattern: 'rings', maxStage: 1, grants: ['push', 'pull'],
    fx: { jutsuMul: 1.25 }, desc: 'Unlocks Almighty Push (AOE repulsion) and Universal Pull. +25% jutsu damage.' },
  byakugan: { name: 'Byakugan', wave: 1, color: '#f0eeff', pattern: 'veins', maxStage: 3, stageNames: ['Byakugan', 'Far Sight', 'Perfect Sight'],
    fx: { xray: true, drain: 10 }, desc: 'See every enemy through walls (3D markers + wide minimap). Melee hits drain 10 chakra into you and slow enemy attacks. Evolves: Far Sight (64 Palms), Perfect Sight, then the Tenseigan.' },
  ...RIN_EYE,
  ...CEL_EYE, // v1.116 Eyes of Creation (Ryukami only)
  ...CK_EYE, // v1.118 Six Eyes (Gojo awakening)
  // v1.116 dojutsu evolution: the old 'wave 2' eyes are real now (core/progress.js EVOS = how each one is earned)
  eternal: { name: 'Eternal Mangekyo', wave: 1, color: '#d0001a', pattern: 'ems', maxStage: 1, implies: { mangekyo: 1, sharingan: 3 }, grants: ['amaterasu', 'enton'],
    fx: { crit: 0.08, iframes: 0.15, slowmo: 0.5, jutsuMul: 1.15 }, desc: 'The Mangekyo that never dims: +8% crit, +15% jutsu damage, long evade slow-motion. Unlocks Blaze Release: Kagutsuchi.' },
  rinnesharingan: { name: 'Rinne Sharingan', wave: 1, color: '#d8c8ff', pattern: 'rinnesh', maxStage: 1, implies: { rinnegan: 1 }, grants: ['push', 'pull', 'tsukuyomi'],
    fx: { jutsuMul: 1.2, slowmo: 0.6, crit: 0.05 }, desc: 'Ripples with nine tomoe: +20% jutsu damage on top of the Rinnegan. Unlocks Infinite Tsukuyomi.' },
  tenseigan: { name: 'Tenseigan', wave: 1, color: '#6ad8ff', pattern: 'tensei', maxStage: 1, implies: { byakugan: 3 }, grants: ['tenseiorb'],
    fx: { jutsuMul: 1.2, xray: true, drain: 14 }, desc: 'Blue reincarnation eyes: +20% jutsu damage, stronger chakra drain. Unlocks Golden Wheel Rebirth Blast.' },
  jougan: { name: 'Jougan', wave: 1, color: '#a8d8ff', pattern: 'jougan', maxStage: 2, stageNames: ['Jougan', 'Dimension Sight'], grants: ['jouganrift'],
    fx: { xray: true, crit: 0.04, iframes: 0.08 }, desc: 'Pure eyes that see across dimensions: see enemies through walls, more crit, longer dodge window. Unlocks Jougan Rift Strike.' },
  ketsuryugan: { name: 'Ketsuryugan', wave: 1, color: '#ff1a3a', pattern: 'blood', maxStage: 2, stageNames: ['Ketsuryugan', 'Blood Bloom'], grants: ['bloodstorm'],
    fx: { drain: 6, crit: 0.05 }, desc: 'Blood-red eyes of the Ketsuryu: melee drains chakra, more crit. Unlocks Blood Storm.' },
  customeye: { name: 'Custom dojutsu', wave: 1, color: '#ff7ad8', pattern: 'custom', maxStage: 1, custom: true, fx: { crit: 0.05, jutsuMul: 1.1 }, desc: 'An eye the owner designs in God Mode → Progression (name, colour, pattern): +5% crit, +10% jutsu damage.' },
};
// v1.120.5 eye home clans (Trae, Nov 11: "you have to get a specific clan for the eyes and the quest"): an eye is only gained and evolved
// inside its clan(s); 'any' = every clan. clan = first home clan, clans = all. Six Eyes and the custom eye gain evolution stages (core/progress.js EVOS).
for (const [k, c] of Object.entries({ sharingan: 'uchiha', mangekyo: 'uchiha', eternal: 'uchiha', rinnegan: 'otsutsuki', rinnesharingan: 'otsutsuki', byakugan: 'hyuga otsutsuki', tenseigan: 'hyuga otsutsuki', jougan: 'otsutsuki karma', ketsuryugan: 'ketsuryu', rinshogan: 'rin', creation: 'celestial', sixeyes: 'gojo', customeye: 'any' }))
  if (DOJUTSU[k]) { DOJUTSU[k].clans = c.split(' '); DOJUTSU[k].clan = DOJUTSU[k].clans[0]; }
Object.assign(DOJUTSU.sixeyes, { maxStage: 3, stageNames: ['Awakened', 'Azure Clarity', 'Boundless Horizon'], fx: { crit: 0.03, iframes: 0.04 } });
Object.assign(DOJUTSU.customeye, { maxStage: 2, stageNames: ['Awakened', 'Tempered'] });
// Tailed beasts — data-driven partial-cloak modes (dmg x, speed x, regen HP/s, armor fraction, colour, tails drawn).
export const BEASTS = {
  ninetails: { name: 'Nine-Tails Fox', tails: 9, wave: 1, color: '#ff6a10', desc: 'Partial cloak: +50% damage, +35% speed, heals 6 HP/s while active.', dmg: 1.5, speed: 1.35, regen: 6, armor: 0 },
  onetail: { name: 'One-Tail Sand Spirit', tails: 1, wave: 1, color: '#d8b070', desc: 'Partial cloak: +35% damage, +20% speed, sand armor blocks 35% of damage.', dmg: 1.35, speed: 1.2, regen: 0, armor: 0.35 },
  // v1.116: every beast is real now (each with its own cloak stats, exclusive ability, missions and Inner Realm)
  twotails: { name: 'Two-Tails Flame Cat', tails: 2, wave: 1, color: '#3a7bff', desc: 'Blue cat-fire cloak: +38% damage, +30% speed, heals 2 HP/s, 10% damage reduction.', dmg: 1.38, speed: 1.3, regen: 2, armor: 0.1 },
  threetails: { name: 'Three-Tails Coral Turtle', tails: 3, wave: 1, color: '#4aa894', desc: 'Coral shell cloak: +30% damage, +12% speed, 40% damage reduction.', dmg: 1.3, speed: 1.12, regen: 1, armor: 0.4 },
  fourtails: { name: 'Four-Tails Lava Ape', tails: 4, wave: 1, color: '#d8402a', desc: 'Lava cloak: +46% damage, +22% speed, 15% damage reduction.', dmg: 1.46, speed: 1.22, regen: 2, armor: 0.15 },
  fivetails: { name: 'Five-Tails Steam Horse', tails: 5, wave: 1, color: '#e8dccc', desc: 'Steam cloak: +36% damage, +40% speed, heals 3 HP/s.', dmg: 1.36, speed: 1.4, regen: 3, armor: 0.08 },
  sixtails: { name: 'Six-Tails Slug', tails: 6, wave: 1, color: '#bfe8d0', desc: 'Acid slime cloak: +32% damage, +18% speed, heals 6 HP/s, 15% damage reduction.', dmg: 1.32, speed: 1.18, regen: 6, armor: 0.15 },
  seventails: { name: 'Seven-Tails Beetle', tails: 7, wave: 1, color: '#7ae06a', desc: 'Winged scale cloak: +38% damage, +45% speed.', dmg: 1.38, speed: 1.45, regen: 1, armor: 0.05 },
  eighttails: { name: 'Eight-Tails Ox-Octopus', tails: 8, wave: 1, color: '#b070b8', desc: 'Ink-and-horn cloak: +48% damage, +28% speed, heals 3 HP/s, 20% damage reduction.', dmg: 1.48, speed: 1.28, regen: 3, armor: 0.2 },
  tentails: { name: 'Ten-Tails', tails: 10, wave: 1, color: '#8a5ac8', desc: 'The source of all chakra: +70% damage, +40% speed, heals 8 HP/s, 30% damage reduction.', dmg: 1.7, speed: 1.4, regen: 8, armor: 0.3 },
};
// Tailed Beast Mode ladder (v4). Version 1/2 cloak: tails 1-7 stepped one at a time, then Kurama forms. Runtime: game/powers.js.
// Gates: tails allowed = 1 + trust/15 (7 at trust 90), tails 4+ need Lv 6; Kurama forms need the Nine-Tails.
// need: trust100 = trust 100 (or unsealed) · unsealed = beast freed in the Inner Realm · sage = Sage Mode learned.
export const FORMS = {
  v1: { id: 'v1', name: 'Tailed Beast Cloak', short: 'Cloak', color: '#ff6a10', skill: 'Chakra Claw', skillCd: 3 },
  kcm1: { id: 'kcm1', name: 'Kurama Chakra Mode', short: 'KCM 1', lvl: 10, need: ['trust100'], kurama: true, sync: 40, dmg: 2.0, speed: 1.5, armor: 0.25, regen: 5, ck: 12, drain: 6, color: '#ffcf3a', skill: 'Chakra Arms', skillCd: 6,
    desc: 'Golden chakra cloak with black seal marks. ×2 damage, +50% speed, 25% damage reduction. Drains 6 sync/s.' },
  kcm2: { id: 'kcm2', name: 'Kurama Link Mode (KCM 2)', short: 'KCM 2', lvl: 14, need: ['unsealed'], kurama: true, sync: 30, dmg: 2.4, speed: 1.6, armor: 0.35, regen: 9, ck: 15, drain: 2, color: '#ffb020', skill: 'Tailed Beast Bomb', skillCd: 10,
    desc: 'Linked with the fox: golden coat with black magatama. ×2.4 damage, +60% speed, 35% damage reduction. Only 2 sync/s.' },
  sagekcm: { id: 'sagekcm', name: 'Sage + Kurama Link Mode', short: 'Sage+KCM2', lvl: 18, need: ['unsealed', 'sage'], kurama: true, sync: 30, dmg: 3.0, speed: 1.65, armor: 0.4, regen: 12, ck: 18, drain: 3, color: '#ff9a10', skill: 'Beast Rasenshuriken', skillCd: 9,
    desc: 'KCM 2 with nature chakra: sage eyes + link coat. ×3 damage, +65% speed, 40% reduction. Lasts as long as Sage Mode (60 s).' },
  so6p: { id: 'so6p', name: 'Six Paths Sage Mode', short: 'SO6P', lvl: 25, need: ['unsealed', 'sage'], kurama: true, sync: 0, dmg: 3.5, speed: 1.75, armor: 0.5, regen: 14, ck: 22, drain: 0, dur: 75, cd: 45, color: '#fff2b0', skill: 'Truth-Seeking Orbs', skillCd: 1.2,
    desc: 'White-gold cloak, 9 Truth-Seeking Orbs (fire them; they also block projectiles). ×3.5 damage, +75% speed, 50% reduction. 75 s, 45 s cooldown.' },
  baryon: { id: 'baryon', name: 'Baryon Mode', short: 'Baryon', lvl: 25, need: ['unsealed'], kurama: true, sync: 0, dmg: 5.0, speed: 1.9, armor: 0.5, regen: 0, ck: 0, drain: 0, hpDrain: 0.03, dur: 20, cd: 180, color: '#ff4a1a', skill: 'Baryon Rush', skillCd: 4,
    desc: 'Fuses your life force with the fox. ×5 damage, every hit burns the enemy\'s life. Costs 3% of your max HP per second. 20 s, 3 min cooldown.' },
};
export const FORM_LADDER = ['kcm1', 'kcm2', 'so6p'];
// Version 1 (tails 1-3) / Version 2 (tails 4-7) cloak stats. n = 1 equals the old partial cloak.
export function tailStats(b, n) {
  const k = n - 1;
  return { dmg: b.dmg + 0.1 * k, speed: b.speed + 0.03 * k, armor: Math.min(0.6, (b.armor || 0) + 0.04 * k), regen: n >= 4 ? 0 : (b.regen || 0) + k, drain: 5 * (1 + 0.25 * k), burn: n >= 4 ? 0.006 * (n - 3) : 0, v2: n >= 4 };
}
export function maxTails(b, trust) { return Math.max(1, Math.min(7, b.tails, 1 + Math.floor((trust || 0) / 15))); }

export const SPECIAL = {
  sage: { name: 'Sage Mode', wave: 1, desc: 'Press V (or the Sage button): 30 s of +50% damage, +8 HP/s and +10 chakra/s, orange eye marks. 15 s recharge.' },
  gates: { name: 'Eight Gates', wave: 1, desc: 'Press B to open the next gate (1→8): each gate +6% speed and +10% damage, but drains your health faster. Press B at gate 8 to close them.' },
  sixpaths: { name: 'Six Paths Sage Mode', wave: 1 }, sixchakra: { name: 'Six Paths Chakra', wave: 1 }, perfectsage: { name: 'Perfect Sage Mode', wave: 1 },
  wood: { name: 'Wood Release', wave: 1 }, ice: { name: 'Ice Release', wave: 1 }, lava: { name: 'Lava Release', wave: 1 }, storm: { name: 'Storm Release', wave: 1 },
  magnet: { name: 'Magnet Release', wave: 1 }, dust: { name: 'Dust Release', wave: 1 }, tota: { name: 'Kekkei Tota', wave: 1 }, resurrection: { name: 'Resurrection', wave: 1 }, // v1.116: real now (core/w2.js)
};
export const TITLES = ['The Owner', 'Shadow of the Village', 'Legendary Sannin', 'Kage of the Hidden Leaf', 'Beast Tamer', 'Last of the Clan', 'God of Shinobi'];

export const RARITY = {
  common: { name: 'Common', color: '#c8c8c8' },
  uncommon: { name: 'Uncommon', color: '#4fd16a' },
  rare: { name: 'Rare', color: '#4fa3ff' },
  epic: { name: 'Epic', color: '#b46bff' },
  legendary: { name: 'Legendary', color: '#ffae3a' },
};

import { VX_ITEMS } from './vxItems.js';
export const ITEMS = {
  healpill: { id: 'healpill', name: 'Healing Pill', kind: 'consumable', rarity: 'common', price: 30, icon: '💊', desc: 'Restores 40% of max health.' },
  chakrapill: { id: 'chakrapill', name: 'Chakra Pill', kind: 'consumable', rarity: 'uncommon', price: 40, icon: '🔷', desc: 'Restores 50% of max chakra.' },
  shuriken: { id: 'shuriken', name: 'Shuriken', kind: 'ammo', rarity: 'common', price: 3, icon: '✴', desc: 'Throwing star. Press F (or the ✴ button) to throw.' },
  herb: { id: 'herb', name: 'Moonleaf Herb', kind: 'material', rarity: 'uncommon', price: 0, sell: 12, icon: '🌿', desc: 'A glowing herb from the forest. Medics pay well for it.' },
  scrollxp: { id: 'scrollxp', name: 'Scroll of Wisdom', kind: 'scroll', rarity: 'epic', price: 0, sell: 120, icon: '📜', desc: 'Read it: +800 XP.' },
  scrollpts: { id: 'scrollpts', name: 'Scroll of Mastery', kind: 'scroll', rarity: 'epic', price: 0, sell: 150, icon: '📃', desc: 'Read it: +5 attribute points.' },
  forbidden: { id: 'forbidden', name: 'Forbidden Scroll', kind: 'scroll', rarity: 'legendary', price: 0, sell: 400, icon: '🧧', desc: 'Read it: learn one jutsu you do not know yet (random). Assign it in Jutsu.' },
  chakraore: { id: 'chakraore', name: 'Chakra Ore', kind: 'material', rarity: 'rare', price: 0, sell: 80, icon: '💎', desc: 'A crystal that soaks up chakra. Smiths pay well for it.' },
  clanspin: { id: 'clanspin', name: 'Clan Spin Scroll', kind: 'spin', rarity: 'epic', price: 0, sell: 0, icon: '🎲', desc: 'One clan reroll. Use it in Menu → Clan → Reroll clan. You earn one at every rank-up; the shop sells them.' },
  elementspin: { id: 'elementspin', name: 'Element Spin Scroll', kind: 'elspin', rarity: 'epic', price: 0, sell: 0, icon: '🌀', desc: 'One element roll. Use it in Menu → Bloodline → Elements → Element Roll. You hold two elements; each slot rolls on its own. You earn one at every rank-up; the shop sells them.' }, // v1.120 element roll
  toadcloak: { id: 'toadcloak', name: 'Toad Sage Cloak', kind: 'equip', slot: 'armor', rarity: 'legendary', price: 0, sell: 900, icon: '🧥', bonus: { vit: 8, chk: 10 }, fx: 'sagecloak',
    desc: 'A red-orange sage haori with black flames licking up the hem. +8 VIT, +10 CHAKRA. With Sage Mode: lasts 45 s (not 30), +80% damage (not +50%), and recharges in 8 s. Shows on your character.' },
  scrap: { id: 'scrap', name: 'Rogue Steel Scrap', kind: 'material', rarity: 'common', price: 0, sell: 4, icon: '🔩', desc: 'Broken blades dropped by rogue ninja. Used for crafting and gear upgrades.' },
  beastfang: { id: 'beastfang', name: 'Boss Fang', kind: 'material', rarity: 'epic', price: 0, sell: 60, icon: '🦷', desc: 'A fang torn from a boss. Used to forge epic gear.' },
};

Object.assign(ITEMS, VX_ITEMS); // 1.2 village items
Object.assign(ITEMS, CK_ITEMS); // v1.118 Inverted Spear of Heaven + its scroll

export const SHOP = [
  { item: 'healpill', qty: 1, price: 30 },
  { item: 'chakrapill', qty: 1, price: 40 },
  { item: 'shuriken', qty: 10, price: 25 },
  { item: 'clanspin', qty: 1, price: SPIN_PRICE },
  { item: 'elementspin', qty: 1, price: 1000 }, // v1.120 element roll (ELEMENT_SPIN_PRICE in core/elementRoll.js)
];

export const MISSIONS = [
  { id: 'errand', rank: 'D', title: 'Message for Granny Hoshi', desc: 'Granny Hoshi is waiting on word from the Mission Desk. Find her near the village and talk to her.',
    type: 'talk', target: 'hoshi', count: 1, xp: 120, ryo: 60 },
  { id: 'herbs', rank: 'D', title: 'Moonleaf Gathering', desc: 'The medics need 3 Moonleaf Herbs. They glow green in the forest north of the village.',
    type: 'collect', target: 'herb', count: 3, xp: 180, ryo: 90 },
  { id: 'sweep', rank: 'C', title: 'Rogue Sweep', desc: 'Rogue ninja are camped in the forest. Defeat 5 of them.',
    type: 'kill', target: 'rogue', count: 5, xp: 480, ryo: 220 },
  { id: 'jonin', rank: 'C', title: 'The Rogue Jonin', desc: 'A rogue jonin waits at the far edge of the forest. Defeat him.',
    type: 'kill', target: 'boss', count: 1, xp: 1400, ryo: 500, minLevel: 3 },
  { id: 'sealedbeast', rank: 'S', title: 'The Sealed Beast', desc: 'Sealing Master Kushiro guards the old sealing shrine. Only a Jonin may even hear the full story: a long chain of trials, then a brutal fight to seal a tailed beast inside yourself.',
    type: 'chain', target: 'beast', count: 4, xp: 7500, ryo: 5000, reqRank: 'Jonin', reqText: 'Requires Jonin rank. Then accept it here or from Sealing Master Kushiro: choose a beast, talk to Sealing Master Kushiro, pass the Trial of Chakra Control and the Shrine Guardians, then win the Sealing Battle at the old sealing shrine east of the river.' },
  // v1.105 more missions (Trae, Nov 9 2026 11:58 AM)
  { id: 'ren_race', rank: 'D', title: 'Ren\u2019s Challenge', desc: "Ren swears he's faster than you. Find him wandering the village and accept his challenge.", type: 'talk', target: 'ren', count: 1, xp: 130, ryo: 60, v105: true },
  { id: 'mika_supplies', rank: 'D', title: 'Medic\u2019s Errand', desc: "Mika the Medic is low on supplies. Find her in the village and ask what she needs.", type: 'talk', target: 'mika', count: 1, xp: 130, ryo: 60, v105: true },
  { id: 'gen_lesson', rank: 'D', title: 'Lesson with Sensei Gen', desc: "Sensei Gen wants to see every new genin at least once. Go find him and listen to his lesson.", type: 'talk', target: 'gen', count: 1, xp: 150, ryo: 70, v105: true },
  { id: 'drills', rank: 'D', title: 'Dummy Drills', desc: "Hit the training dummies 15 times. Every strike counts.", type: 'train', target: 'dummy', count: 15, xp: 150, ryo: 50, v105: true },
  { id: 'first_jutsu', rank: 'D', title: 'First Hand Signs', desc: "Cast any jutsu 5 times. Practice makes the hand signs automatic.", type: 'jutsu', target: 'any', count: 5, xp: 180, ryo: 60, v105: true },
  { id: 'herbs2', rank: 'D', title: 'Medic Stockpile', desc: "The hospital needs a bigger stock. Bring 5 Moonleaf Herbs.", type: 'collect', target: 'herb', count: 5, xp: 230, ryo: 110, minLevel: 2, v105: true },
  { id: 'thin_ranks', rank: 'C', title: 'Thin the Ranks', desc: "More rogues have moved into the forest. Defeat 10 of them.", type: 'kill', target: 'rogue', count: 10, xp: 780, ryo: 320, minLevel: 3, v105: true },
  { id: 'drills2', rank: 'C', title: 'Taijutsu Endurance', desc: "Hit the training dummies 40 times without giving up.", type: 'train', target: 'dummy', count: 40, xp: 540, ryo: 140, minLevel: 3, v105: true },
  { id: 'jutsu_drill', rank: 'C', title: 'Chakra Control Drill', desc: "Cast jutsu 15 times. Watch your chakra and don't run dry.", type: 'jutsu', target: 'any', count: 15, xp: 660, ryo: 180, minLevel: 4, v105: true },
  { id: 'pill_run', rank: 'C', title: 'Supply Run', desc: "Deliver 3 Healing Pills to the Mission Desk for the front-line teams.", type: 'collect', target: 'healpill', count: 3, xp: 600, ryo: 260, minLevel: 4, v105: true },
  { id: 'shuriken_run', rank: 'C', title: 'Weapons Delivery', desc: "Deliver 15 Shuriken to the Mission Desk for the genin squads.", type: 'collect', target: 'shuriken', count: 15, xp: 600, ryo: 240, minLevel: 4, v105: true },
  { id: 'forest_purge', rank: 'B', title: 'Forest Purge', desc: "The rogue camp keeps growing. Defeat 25 rogue ninja to break it.", type: 'kill', target: 'rogue', count: 25, xp: 2100, ryo: 800, minLevel: 6, v105: true },
  { id: 'kurogane2', rank: 'B', title: 'Kurogane Returns', desc: "The Rogue Jonin Kurogane is back. Defeat him twice to prove it was no fluke.", type: 'kill', target: 'boss', count: 2, xp: 3200, ryo: 1000, minLevel: 6, req: "jonin", v105: true },
  { id: 'jutsu_master', rank: 'B', title: 'Jutsu Mastery', desc: "Cast jutsu 40 times. A Chunin's chakra should never run out first.", type: 'jutsu', target: 'any', count: 40, xp: 1950, ryo: 600, minLevel: 6, v105: true },
  { id: 'elder_mori', rank: 'B', title: 'Words with Elder Mori', desc: "Elder Mori has asked for you by name. Go hear what the village elder wants.", type: 'talk', target: 'elder', count: 1, xp: 1200, ryo: 300, minLevel: 6, v105: true },
  { id: 'rogue_war', rank: 'A', title: 'Rogue War', desc: "An entire rogue army is gathering. Defeat 50 of them.", type: 'kill', target: 'rogue', count: 50, xp: 6300, ryo: 2000, minLevel: 10, v105: true },
  { id: 'severed_blade', rank: 'A', title: 'The Severed Blade', desc: "Kurogane keeps coming back stronger. Defeat him 3 more times.", type: 'kill', target: 'boss', count: 3, xp: 8800, ryo: 2400, minLevel: 10, req: "kurogane2", v105: true },
  { id: 'sage_training', rank: 'A', title: 'Endless Training', desc: "Hit the training dummies 150 times. This is how legends are made.", type: 'train', target: 'dummy', count: 150, xp: 4900, ryo: 900, minLevel: 10, v105: true },
  { id: 'kage_trial', rank: 'S', title: 'Trial of the Kage', desc: "Defeat 100 rogue ninja and Kurogane 5 times. Only a future Kage finishes this.", type: 'kill', target: 'rogue', count: 100, xp: 20000, ryo: 6000, minLevel: 14, v105: true },
  { id: 'kage_trial2', rank: 'S', title: 'The Last Duel', desc: "Defeat Kurogane 5 times to end his reign for good.", type: 'kill', target: 'boss', count: 5, xp: 24000, ryo: 7000, minLevel: 14, req: "kage_trial", v105: true },
  { id: 'daily_patrol', rank: 'D', title: 'Daily Patrol', desc: "Repeatable. Defeat 6 rogue ninja near the village.", type: 'kill', target: 'rogue', count: 6, xp: 300, ryo: 150, repeat: true, v105: true },
  { id: 'daily_herbs', rank: 'D', title: 'Herb Run', desc: "Repeatable. Bring 3 Moonleaf Herbs to the hospital.", type: 'collect', target: 'herb', count: 3, xp: 200, ryo: 110, repeat: true, v105: true },
  { id: 'daily_drills', rank: 'D', title: 'Morning Drills', desc: "Repeatable. Hit the training dummies 25 times.", type: 'train', target: 'dummy', count: 25, xp: 180, ryo: 60, repeat: true, v105: true },
  ...RIN_MISSIONS,
  ...VEX_MISSIONS,
];

// NPC roster. Role decides behaviour; lines are what they say.
export const NPCS = [
  { id: 'aiko', name: 'Chunin Aiko', role: 'missions', color: '#2b3a55', hair: '#5a3a26', at: [10, 4], lines: ['Mission Desk is open. Pick something your rank can handle.', 'Come back here when the job is done and I\'ll pay you.'] },
  { id: 'tetsu', name: 'Old Man Tetsu', role: 'shop', color: '#8a4b2a', hair: '#e9e9f0', at: [-10, 4], lines: ['Pills, stars and gear. Ryo up front, kid.'] },
  { id: 'hoshi', name: 'Granny Hoshi', role: 'wander', color: '#6b3d8a', hair: '#e9e9f0', lines: ['My knees aren\'t what they were, but my eyes still catch every rogue in that forest.', 'A message from the desk? Bless you, dear.'] },
  { id: 'ren', name: 'Ren', role: 'wander', color: '#c23b3b', hair: '#1b1b22', lines: ['I\'m going to be Kage one day. You\'ll see!', 'Race you to the training ground!'] },
  { id: 'mika', name: 'Mika the Medic', role: 'wander', color: '#e8e2d0', hair: '#e889c0', lines: ['Moonleaf only grows where the forest is darkest.', 'Don\'t forget your healing pills. Press H in a pinch.'] },
  { id: 'daichi', name: 'Daichi', role: 'wander', color: '#3d6b3d', hair: '#5a3a26', lines: ['Heard a jonin went rogue out past the forest. Nobody who goes looking comes back smiling.'] },
  { id: 'yuna', name: 'Yuna', role: 'wander', color: '#2f8fbf', hair: '#1b1b22', lines: ['The river\'s cold this time of year. The fish don\'t mind.', 'Try the training dummies first. They don\'t hit back.'] },
  { id: 'gen', name: 'Sensei Gen', role: 'wander', color: '#222226', hair: '#e9e9f0', lines: ['A three-hit combo, then a heavy strike. Rhythm wins fights.', 'Dodge through attacks, not away from them.'] },
  { id: 'kushiro', name: 'Sealing Master Kushiro', role: 'elder', color: '#5a1a1a', hair: '#e9e9f0', at: [-6, 20], lines: ['There are beasts older than this village, sealed where no one goes.', 'The Sealed Beast trial is for Jonin only. If you wear that rank, we can begin right now.', 'Do not mistake it for a gift. The beast fights the one who carries it.'] },
  { id: 'elder', name: 'Elder Mori', role: 'elder', color: '#e8e2d0', hair: '#e9e9f0', at: [0, 16], lines: ['Welcome, young shinobi. This village is yours to protect.', 'Grow strong. Your legacy is written one mission at a time.'] },
  ...RIN_NPCS,
];

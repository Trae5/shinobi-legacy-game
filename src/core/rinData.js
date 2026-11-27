// The Rin Clan (輪一族, Rin Ichizoku): data only. Merged into the registries in data.js.
// Original clan created for Shinobi Legacy (Trae's design, 2026-11-08). Not a reskin of any other clan.

import { applyPackRoll } from './ckData.js';
export const RIN_COLORS = { crimson: '#e0102c', violet: '#4a1080', gold: '#ffcf4a' };

export const RIN_CLAN = {
  id: 'rin', name: 'Rin', jp: '輪一族', rarity: 'Secret', color: '#e0102c', mythic: true,
  passive: { name: 'Ancient Bloodline', desc: 'Increased chakra, health and regeneration: +30% max chakra, +25% max health, +50% chakra regen, health regen, +20% jutsu damage, +10% melee. Carries the dormant Rinshōgan, which awakens at the hidden Rin temple.' },
  signature: 'rin_perception',
  history: 'An ancient bloodline older than the five great nations. Their ring-marked eyes saw the flow of chakra itself, and every other clan feared what they could become. They were hunted almost to nothing. A few survivors still carry the blood without knowing it.',
};

// Clan roll weights (out of 100000) — Trae's clan system, Nov 9 2026 11:17 AM + Naruto/Bleach clans 11:49 AM (all 37 scaled together to 100%). Tiers: Common 60%, Rare 30%, Legendary 9.15% (his 4 legendaries scaled evenly to fit), Mythical 0.8%, Secret 0.05% (Rin = 1 in 2000).
export const CLAN_ROLL = [
  { id: 'kaze', tier: 'Common', w: 9751 }, // -10 to make room for Celestial (total stays 100000)
  { id: 'mori', tier: 'Common', w: 8722 },
  { id: 'tetsu', tier: 'Common', w: 7632 },
  { id: 'hoshino', tier: 'Common', w: 6542 },
  { id: 'raiko', tier: 'Rare', w: 4906 },
  { id: 'kuro', tier: 'Rare', w: 4361 },
  { id: 'shirogane', tier: 'Rare', w: 3816 },
  { id: 'arashi', tier: 'Rare', w: 3271 },
  { id: 'tsukino', tier: 'Legendary', w: 1735 },
  { id: 'ryujin', tier: 'Legendary', w: 1301 },
  { id: 'amateru', tier: 'Legendary', w: 1084 },
  { id: 'ketsuryu', tier: 'Legendary', w: 867 },
  { id: 'petal', tier: 'Mythical', w: 245 },
  { id: 'venture', tier: 'Mythical', w: 191 },
  { id: 'nara', tier: 'Common', w: 6542 },
  { id: 'akimichi', tier: 'Common', w: 5451 },
  { id: 'inuzuka', tier: 'Common', w: 4906 },
  { id: 'aburame', tier: 'Common', w: 4361 },
  { id: 'hyuga', tier: 'Rare', w: 3816 },
  { id: 'sarutobi', tier: 'Rare', w: 3271 },
  { id: 'hozuki', tier: 'Rare', w: 2726 },
  { id: 'yuki', tier: 'Rare', w: 2181 },
  { id: 'senju', tier: 'Legendary', w: 1635 },
  { id: 'uzumaki', tier: 'Legendary', w: 1363 },
  { id: 'kaguya', tier: 'Legendary', w: 1090 },
  { id: 'fuma', tier: 'Legendary', w: 818 },
  { id: 'uchiha', tier: 'Mythical', w: 436 },
  { id: 'otsutsuki', tier: 'Mythical', w: 273 },
  { id: 'karma', tier: 'Mythical', w: 218 },
  { id: 'shiba', tier: 'Rare', w: 2181 },
  { id: 'kuchiki', tier: 'Rare', w: 1363 },
  { id: 'shihoin', tier: 'Legendary', w: 1090 },
  { id: 'shihoinroyal', tier: 'Legendary', w: 818 },
  { id: 'kurosaki', tier: 'Mythical', w: 436 },
  { id: 'ishida', tier: 'Mythical', w: 327 },
  { id: 'royalsoul', tier: 'Mythical', w: 164 },
  { id: 'rin', tier: 'Secret', w: 50 },
  { id: 'vex', tier: 'Secret', w: 50 },
  { id: 'celestial', tier: 'Celestial', w: 10 }, // v1.116: 1 in 10,000
];
applyPackRoll(CLAN_ROLL); // v1.118 clan pack rows (odds method A: tier totals unchanged)
export const ROLL_TOTAL = CLAN_ROLL.reduce((a, c) => a + c.w, 0);
export const TIER_COLORS = { Common: '#c8c8c8', Uncommon: '#4fd16a', Rare: '#4fa3ff', Epic: '#b46bff', Legendary: '#ff9f2e', Mythical: '#ff5fd0', Secret: '#ffcf4a', Celestial: '#fff1b8' };
export const FREE_REROLLS = 3; // in the creator: 1 roll + 3 free rerolls; unused ones become Clan Spin scrolls
export const SPIN_PRICE = 1500; // ryo, at the shop

// Rinshōgan (輪照眼, Eye of the Divine Cycle). Stage mechanics live in game/rinPowers.js.
export const RIN_EYE = {
  rinshogan: {
    name: 'Rinshōgan', jp: '輪照眼', wave: 1, color: '#e0102c', color2: '#4a1080', pattern: 'cycle', maxStage: 4, clan: 'rin',
    stageNames: ['Awakening', 'Ascended', 'Perfect', 'Divine'],
    fx: { crit: 0.03, iframes: 0.04 }, grants: ['rin_perception'],
    desc: 'Eye of the Divine Cycle. 1 Awakening: chakra vision (enemies + veiled foes through walls), faster dodges. 2 Ascended: predicts attacks (auto-evade chance), halves stuns, sees hidden techniques. 3 Perfect: reveals weak points (+30% damage on marked foes), copies enemy techniques. 4 Divine: crimson-violet eyes, +25% jutsu, Divine Origin.',
  },
};
export const RIN_STAGES = [
  null,
  { name: 'Awakening', fx: ['Chakra vision: crimson markers on every enemy within 45 m, through walls', 'Sees Veiled Sentinels (invisible to normal eyes) within 25 m', 'Faster reactions: +0.12 s dodge i-frames, dodges cost 30% less stamina'] },
  { name: 'Ascended', fx: ['Prediction: 25% chance to read and slip any incoming hit', 'Genjutsu / stun resistance: stuns and knockback on you are halved', 'Sees hidden techniques: veiled foes within 60 m, enemy projectiles marked'] },
  { name: 'Perfect', fx: ['Dimensional perception: your hits mark a weak point (+30% damage for 6 s)', 'Copies the last enemy technique that came at you (Cycle Mirror)', 'Vision through walls out to 90 m, wide minimap'] },
  { name: 'Divine', fx: ['Crimson + dark violet eyes', 'Prediction 40%, +25% jutsu damage', 'Unlocks Divine Origin and Celestial Judgment'] },
];

// Techniques. rinStage = Rinshōgan stage needed to cast. learn = how a player earns it.
export const RIN_JUTSU = {
  rin_perception: { id: 'rin_perception', rin: true, rinStage: 0, power: 0, name: 'Divine Perception', nature: 'Rin · Sensing', type: 'Rin', cost: 18, cooldown: 10, icon: '👁', color: '#ff2a4a', clan: 'rin',
    desc: 'A crimson pulse reads every chakra signature around you: all enemies (even veiled ones) are revealed and exposed for 8 s (+15% damage taken). Range grows with your Rinshōgan stage.', learn: 'Rin clan signature' },
  rin_voidstep: { id: 'rin_voidstep', rin: true, rinStage: 1, power: 18, name: 'Void Step', nature: 'Rin · Space-Time', type: 'Rin', cost: 12, cooldown: 2.5, icon: '⟡', color: '#c03aff', clan: 'rin',
    desc: 'Instant dimensional blink: vanish and reappear behind the enemy you face (up to 14 m) with a slash, or 9 m forward. Untouchable for a moment.', learn: 'Mission: Blood That Remembers' },
  rin_soulbind: { id: 'rin_soulbind', rin: true, rinStage: 2, power: 25, name: 'Soul Binding', nature: 'Rin · Sealing', type: 'Rin', cost: 30, cooldown: 12, icon: '⛓', color: '#ff3a5a', clan: 'rin',
    desc: 'Crimson chains of chakra seize the nearest enemy: rooted for 3 s and chakra-sealed for 6 s (no throws, no jutsu).', learn: 'Mission: Trial of the Veiled' },
  rin_dominion: { id: 'rin_dominion', rin: true, rinStage: 2, power: 30, name: 'Chakra Dominion', nature: 'Rin · Chakra', type: 'Rin', cost: 35, cooldown: 14, icon: '◎', color: '#ff4a2a', clan: 'rin',
    desc: 'Seize the chakra around you (9 m): enemies take damage, are slowed 45% for 4 s, and you drink 15 chakra from each of them.', learn: 'Mission: Trial of the Veiled' },
  rin_reflect: { id: 'rin_reflect', rin: true, rinStage: 3, power: 0, name: 'Absolute Reflection', nature: 'Rin · Barrier', type: 'Rin', cost: 30, cooldown: 16, icon: '⟲', color: '#ffd0e0', clan: 'rin',
    desc: 'A ring-shaped mirror of chakra for 3 s: enemy projectiles turn around and fly back at their owners, and melee attackers take their own blow (you take nothing).', learn: 'Mission: Guardian of the Ring Gate' },
  rin_rift: { id: 'rin_rift', rin: true, rinStage: 3, power: 45, name: 'Space-Time Rift', nature: 'Rin · Space-Time', type: 'Rin', cost: 35, cooldown: 10, icon: '🕳', color: '#8a2aff', clan: 'rin',
    desc: 'Tear a portal and step through it to the enemy you face (or 22 m ahead). Enemies at the exit are dragged in and hit. Cast again within 8 s to return through the entry rift.', learn: 'Mission: Guardian of the Ring Gate' },
  rin_destruction: { id: 'rin_destruction', rin: true, rinStage: 3, power: 140, name: 'Divine Destruction', nature: 'Rin · Chakra', type: 'Rin', cost: 60, cooldown: 18, icon: '✹', color: '#ff1030', clan: 'rin',
    desc: 'Gather a sphere of crimson-violet chakra for a heartbeat, then release it: a 12 m blast that shatters everything around you.', learn: 'Mission: Guardian of the Ring Gate' },
  rin_mirror: { id: 'rin_mirror', rin: true, rinStage: 3, power: 30, name: 'Cycle Mirror', nature: 'Rin · Copy', type: 'Rin', cost: 25, cooldown: 7, icon: '🪞', color: '#ff7aa0', clan: 'rin',
    desc: 'Cast back the last enemy technique your Rinshōgan copied (shuriken volley or fire blast), crimson and stronger.', learn: 'Rinshōgan · Perfect stage' },
  rin_judgment: { id: 'rin_judgment', rin: true, rinStage: 4, power: 220, name: 'Celestial Judgment', nature: 'Rin · Ultimate', type: 'Rin', cost: 100, cooldown: 45, icon: '☄', color: '#ffcf4a', clan: 'rin',
    desc: 'Ultimate. Rings open in the sky and pillars of divine chakra fall on every enemy within 32 m.', learn: 'Mission: The Divine Cycle' },
};
export const RIN_TECH_IDS = Object.keys(RIN_JUTSU);
// the 8 named techniques from Trae's spec (Cycle Mirror is the eye's copy ability on top)
export const RIN_EIGHT = ['rin_perception', 'rin_dominion', 'rin_rift', 'rin_soulbind', 'rin_reflect', 'rin_destruction', 'rin_voidstep', 'rin_judgment'];

export const DIVINE_ORIGIN = { name: 'Divine Origin', jp: '神源', duration: 40, cooldown: 75, dmg: 1.8, armor: 0.5, speed: 1.3, chakraMul: 2, chakraRegen: 30, cdMul: 0.5, phaseEvery: 3,
  desc: 'Ultimate Rin transformation (Divine Rinshōgan). 40 s: chakra pool doubled and +30/s regen, +80% damage, take 50% less, +30% speed (inside the speed cap), Rin cooldowns tick twice as fast, and space-time phasing slips one hit every 3 s. Crimson divine aura and halo. 75 s recharge.' };

// Rin missions (only offered to the Rin bloodline). type 'read' counts ancient records read.
export const RIN_MISSIONS = [
  { id: 'rin1', rank: 'B', clan: 'rin', title: 'Blood That Remembers', type: 'talk', target: 'kaen', count: 1, xp: 450, ryo: 100,
    desc: 'Your eyes burn when you look at old ring carvings. Elder Mori whispers of a hidden temple far north-west, past the Whispering Forest, where a hermit named Kaen still keeps watch. Find her.',
    reward: 'Discover your heritage · Rinshōgan Awakening · Void Step' },
  { id: 'rin2', rank: 'B', clan: 'rin', req: 'rin1', title: 'Ancient Records', type: 'read', target: 'rinrecord', count: 4, xp: 960, ryo: 150,
    desc: 'Read four of the ancient Rin records: stone tablets in the temple ruins and the abandoned watchtower east of the river.',
    reward: 'Clan history · Kaen opens the Trial of the Veiled' },
  { id: 'rin3', rank: 'A', clan: 'rin', req: 'rin2', minLevel: 5, title: 'Trial of the Veiled', type: 'kill', target: 'veiled', count: 4, xp: 2100, ryo: 300,
    desc: 'Veiled Sentinels guard the temple. Ordinary eyes cannot see them. Defeat four of them with your Rinshōgan open.',
    reward: 'Rinshōgan Ascended · Soul Binding · Chakra Dominion' },
  { id: 'rin4', rank: 'A', clan: 'rin', req: 'rin3', minLevel: 10, title: 'Guardian of the Ring Gate', type: 'kill', target: 'ringuardian', count: 1, xp: 4800, ryo: 600,
    desc: 'The Ring Gate behind the altar is held by its ancient Guardian. It wakes when a Rin with Ascended eyes stands before the altar. Defeat it.',
    reward: 'Rinshōgan Perfect · Absolute Reflection · Space-Time Rift · Divine Destruction · Cycle Mirror' },
  { id: 'rin5', rank: 'S', clan: 'rin', req: 'rin4', minLevel: 20, title: 'The Divine Cycle', type: 'kill', target: 'rinecho', count: 1, xp: 12000, ryo: 1500,
    desc: 'At the altar, the Echo of Rin Tenshō, first of the clan, tests whoever would carry the Divine eye. It is the hardest fight in the land.',
    reward: 'Rinshōgan Divine · Celestial Judgment · Divine Origin' },
];
export const RIN_REWARDS = {
  rin1: { stage: 1, jutsu: ['rin_voidstep'], heritage: true },
  rin2: {},
  rin3: { stage: 2, jutsu: ['rin_soulbind', 'rin_dominion'] },
  rin4: { stage: 3, jutsu: ['rin_reflect', 'rin_rift', 'rin_destruction', 'rin_mirror'] },
  rin5: { stage: 4, jutsu: ['rin_judgment'], origin: true },
};

// Ancient records (readable lore). at = world position.
export const RIN_RECORDS = [
  { id: 'rec1', at: [-140, -144], title: 'Tablet I · Before the Nations', text: 'Before there were five nations, before there were hidden villages, there was the Cycle. The Rin did not take chakra from the world. They saw it turning — in the river, in the stone, in the breath of every living thing — and they learned to turn with it.' },
  { id: 'rec2', at: [-124, -146], title: 'Tablet II · The Ring Eye', text: 'Our children open their eyes crimson. The ring within the eye is the Cycle itself. First it sees chakra. Then it sees what is about to happen. Then it sees the seams of space. Last, it sees the Origin, and the eye turns the color of dusk.' },
  { id: 'rec3', at: [-142, -128], title: 'Tablet III · The Fear', text: 'The great clans came to us for counsel, then for alliances, then with blades. A Rin who reached the Divine stage could fold a battlefield like paper. They did not hate us. They were afraid, and fear is patient.' },
  { id: 'rec4', at: [-122, -130], title: 'Tablet IV · The Night of Ash', text: 'They came on the night of the new moon, all of them at once. We sealed the temple and scattered the children into the other clans so that the blood would live on, hidden. Whoever reads this with crimson eyes: you are one of those children.' },
  { id: 'rec5', at: [118, -58], title: 'Watchtower Record · The Keeper', text: 'Kaen of the outer ring remained to keep the temple. She swore to wait until a child of the Cycle came home. The tower watches the river road. If the fire is lit, she is still waiting.' },
  { id: 'rec6', at: [-132, -152], title: 'Altar Inscription · Divine Origin', text: 'At the end of the Cycle is the beginning. The one who reaches the Divine eye may return to the Origin: the first chakra, before it was divided. Crimson flame, a halo of rings, and a body that space itself cannot hold. Do not stay in it long.' },
];

export const RIN_NPCS = [
  { id: 'kaen', name: 'Kaen · Last Keeper', role: 'elder', color: '#4a1020', hair: '#e9e9f0', at: [-132, -126], rin: true,
    lines: ['So the blood came home after all. Look at your eyes — crimson rings. You are Rin, child. One of the last.', 'This temple predates every village you know. Read the tablets. They remember what the world chose to forget.', 'The Veiled Sentinels still guard these stones. Only a Rinshōgan can see them. Grow your eyes, and the temple will open to you.'] },
  { id: 'tensho', name: 'Echo of Rin Tenshō', role: 'elder', color: '#2a0a3a', hair: '#1b1b22', at: [-132, -148], rin: true, ghost: true,
    lines: ['I am what remains of Tenshō, first of the Cycle. My clan was feared because we could see too much.', 'The Divine eye is not a weapon. It is a responsibility. When you are strong enough, I will test you myself.', 'Divine Origin is the first chakra. Wear it briefly. Even we could not hold it forever.'] },
];

export const RIN_LOC = { temple: [-132, -140], altar: [-132, -152], tower: [118, -58] };

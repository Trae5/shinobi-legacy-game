// v1.109 Vex Clan content (Trae's spec, Nov 9 2026: files/shinobi_vex_clan_spec.md). SECRET · EXCLUSIVE · never rolled.
// Unlock path: find the hidden Vex location -> Vex bloodline missions -> Vex Clan Guardian -> God of the Void awakening trial.
export const VEX_LOC = { rift: [150, 128], altar: [150, 140], shards: [[132, 116], [168, 112], [162, 150]] };
export const VEX_COLORS = { black: 0x14081c, crimson: 0xd0103a, purple: 0x9b30ff };
const V = (o) => ({ vex: true, clan: 'vex', type: 'Vex', nature: 'Vex · Dimension', learn: 'Vex Clan', ...o });
export const VEX_JUTSU = {
  vex_breaker: V({ id: 'vex_breaker', power: 55, name: 'Reality Breaker', cost: 30, cooldown: 7, icon: '◈', color: '#9b30ff', shape: 'aoe', vexFx: 'breaker',
    desc: 'Distorts the space around you: a crimson-violet shockwave that knocks enemies back and shatters incoming projectiles.' }),
  vex_dominion: V({ id: 'vex_dominion', power: 30, name: 'Void Dominion', cost: 45, cooldown: 20, icon: '▣', color: '#6a1aa8', vexFx: 'dominion',
    desc: 'Creates a dimensional battlefield for 8 s: enemies inside are slowed and take +20% damage while it lasts.' }),
  vex_punish: V({ id: 'vex_punish', power: 120, name: 'Divine Punishment', cost: 55, cooldown: 14, icon: '✸', color: '#d0103a', vexFx: 'punish',
    desc: 'Fires an enormous blast of concentrated black-crimson Vex chakra at your target.' }),
  vex_rupture: V({ id: 'vex_rupture', power: 95, name: 'Celestial Rupture', cost: 50, cooldown: 16, icon: '✺', color: '#c070ff', shape: 'aoe', vexFx: 'rupture',
    desc: 'A devastating dimensional shockwave in three expanding rings.' }),
  vex_erasure: V({ id: 'vex_erasure', power: 220, name: 'Absolute Erasure', cost: 90, cooldown: 40, icon: '☄', color: '#ff2a6a', vexFx: 'erasure', ult: true,
    desc: 'The Vex ultimate: the sky splits and overwhelming dimensional energy erases everything in front of you.' }),
  vex_infinite: V({ id: 'vex_infinite', power: 70, name: 'Infinite Void', cost: 60, cooldown: 30, icon: '◉', color: '#3a0a6a', vexFx: 'infinite', awakening: true,
    desc: 'God of the Void only. Expands a massive dimensional field: enemies in it are frozen in place for 3 s.' }),
  vex_collapse: V({ id: 'vex_collapse', power: 160, name: 'Divine Collapse', cost: 70, cooldown: 24, icon: '⊗', color: '#9b30ff', vexFx: 'collapse', awakening: true,
    desc: 'God of the Void only. Crushes the space around your target, pulling enemies in before it implodes.' }),
  vex_ascension: V({ id: 'vex_ascension', power: 0, name: 'Void Ascension', cost: 50, cooldown: 45, icon: '⇮', color: '#ffcf4a', vexFx: 'ascension', awakening: true,
    desc: 'God of the Void only. For 12 s every Vex technique does +35% damage, costs 30% less chakra and you move 15% faster.' }),
  vex_end: V({ id: 'vex_end', power: 320, name: 'End of Existence', cost: 120, cooldown: 75, icon: '✴', color: '#ffffff', vexFx: 'end', awakening: true, ult: true,
    desc: 'God of the Void ultimate. Releases an enormous wave of dimensional energy across the whole battlefield.' }),
};
export const VEX_CLAN_TECH = ['vex_breaker', 'vex_dominion', 'vex_punish', 'vex_rupture', 'vex_erasure'];
export const VEX_AWAKE_TECH = ['vex_infinite', 'vex_collapse', 'vex_ascension', 'vex_end'];
export const VEX_TECH_IDS = [...VEX_CLAN_TECH, ...VEX_AWAKE_TECH];
export const VEX_MISSIONS = [
  { id: 'vex1', rank: 'A', clan: 'vex', title: 'The Rift That Shouldn\'t Exist', type: 'read', target: 'vexshard', count: 3, xp: 1500, ryo: 250, minLevel: 8,
    desc: 'You found a tear in the sky far to the south-east. Three Void Shards hum around it. Touch all three to hear what the Vex left behind.',
    reward: 'Vex lore · the rift opens to you' },
  { id: 'vex2', rank: 'A', clan: 'vex', req: 'vex1', minLevel: 12, title: 'Echoes of the Void', type: 'kill', target: 'voidwraith', count: 6, xp: 3150, ryo: 450,
    desc: 'Void Wraiths pour out of the rift. Defeat six of them to prove your chakra can stand the dimension.',
    reward: 'The Guardian wakes' },
  { id: 'vex3', rank: 'S', clan: 'vex', req: 'vex2', minLevel: 18, title: 'The Vex Clan Guardian', type: 'kill', target: 'vexguardian', count: 1, xp: 8800, ryo: 1000,
    desc: 'Stand at the Void Altar and wake the Vex Clan Guardian. Defeat it and the Vex bloodline is yours.',
    reward: 'JOIN THE VEX CLAN · Divine Blood · Reality Breaker · Void Dominion · Divine Punishment · Celestial Rupture · Absolute Erasure' },
  { id: 'vex4', rank: 'S', clan: 'vex', req: 'vex3', minLevel: 25, title: 'God of the Void', type: 'kill', target: 'vexgod', count: 1, xp: 16000, ryo: 2000,
    desc: 'The final awakening trial. At the Void Altar the Avatar of the Void tests whether you can hold divine power. The hardest fight in the land, beside the Rin trial.',
    reward: 'Awakening: GOD OF THE VOID · Infinite Void · Divine Collapse · Void Ascension · End of Existence' },
];
export const VEX_SHARD_TEXT = [
  'Shard I · "We did not inherit power. We tore it from the space between worlds."',
  'Shard II · "The Rin rule the beasts of the Cycle. We rule what lies beyond it. Neither bows."',
  'Shard III · "Whoever carries Divine Blood must face the Guardian. Whoever survives may become a god of the void."',
];

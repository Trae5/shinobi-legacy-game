// 1.2 Hidden Mist: the lake village in the fog. Docks and stilt walkways on Mist Lake, the Pagoda Gate standing in the water,
// Kenji's blade forge, festival lanterns around the shore, and the Fog Marsh out a new west gate. Original designs, built in code.
export default function mist(K, D) {
  const DX = D.LOC.district[0], DZ = D.LOC.district[1];
  const C = { teal: 0x6f9a86, slate: 0x3d5a73, stone: 0xb8c4c9, wood: 0x6a5a4a, dark: 0x3a3430, lan: 0xff9a4a, water: 0x2f5a6a, reed: 0x7a8a5a, marsh: 0x4a5a48, pale: 0xdfe6e8 };
  const LAN = [[-4, -8], [-16, -1], [-27, -2.5], [-34, -12], [-28, -28], [-12, -31]];
  const build = (K, ctx) => { const vg = ctx.vg;
    // --- the docks + pier out to the Pagoda Gate (east shore of Mist Lake) ---
    const pier = K.G(vg, -2, -21, 0, K.H(-2, -21) + 0.35); K.mesh(K.B(9, 0.25, 2.6), C.wood, pier, -3.5, 0); for (let i = 0; i < 5; i++) for (const sz of [-1.1, 1.1]) K.mesh(K.Cy(0.14, 0.16, 1.6, 6), C.dark, pier, -7.5 + i * 2, -0.6, sz);
    for (const [x, z, r] of [[-9, -18, 0.3], [-10, -24.5, -0.4]]) { const bt = K.G(vg, x, z, r, K.H(x, z) + 0.15); K.mesh(K.B(1.2, 0.4, 3.4), 0x7a5a3a, bt, 0, 0); K.mesh(K.B(0.9, 0.3, 2.8), 0x4a3424, bt, 0, 0.25); }
    // the Pagoda Gate: a 3-tier arch standing in the shallows
    const pg = K.G(vg, -13, -21, Math.PI / 2, K.H(-13, -21)); for (const sx of [-2.6, 2.6]) K.mesh(K.Cy(0.4, 0.45, 9, 8), 0xa8322a, pg, sx, 4.5);
    for (let i = 0; i < 3; i++) { K.mesh(K.B(8.4 - i * 1.6, 0.45, 2.4 - i * 0.4), C.slate, pg, 0, 5.4 + i * 1.6); K.mesh(K.B(6.6 - i * 1.6, 1.0, 1.2 - i * 0.2), 0xa8322a, pg, 0, 6.1 + i * 1.6); }
    K.mesh(K.Co(0.5, 1.4, 4), C.slate, pg, 0, 10.6); K.sign(pg, '水', 0, 6.4, 0.75, 0, { sw: 0.9, sh: 0.9, bg: '#1e3a4a', font: 'bold 48px serif', w: 96, h: 96 }); K.col(-13, -18.4, 0.6); K.col(-13, -23.6, 0.6);
    K.sign(vg, 'DOCKS', 2.2, 2.4, -18.8, -Math.PI / 2, { sw: 2, sh: 0.55, bg: '#1e3a4a' });
    // --- Isana's dockside stall + Kenji's forge ---
    K.stall(vg, 3.8, -16, -Math.PI / 2, { awn: C.teal, wood: C.wood, text: 'FISH', bg: '#1e3a4a' });
    ctx.clearAt(26, -17, 8); K.building(vg, { x: 25, z: -15, w: 8, d: 6, h: 4.4, rot: -Math.PI / 2, roof: 'pagoda', wall: C.stone, roofC: C.slate, trim: C.dark, sign: 'FORGE', signBg: '#1e3a4a' });
    const fg = K.G(vg, 20.6, -11.5); K.mesh(K.B(1.4, 1, 1.4), 0x4a4a52, fg, 0, 0.5); K.mesh(K.B(1, 0.2, 1), 0xff6a2a, fg, 0, 1.05); K.col(20.6, -11.5, 0.9);
    // festival lanterns around the shore (Hotaru's quest relights them)
    for (const [x, z] of LAN) K.lantern(vg, x, z, C.lan); K.lantern(vg, -8, 3.5, C.lan);
    // --- west gate + Fog Marsh district ---
    ctx.wallGap(-Math.PI / 2, 0.13); ctx.cutAt(-46, 0, 7);
    const gt = K.G(vg, -38, 0, Math.PI / 2); for (const sx of [-4.3, 4.3]) { K.mesh(K.B(0.9, 6, 0.9), C.dark, gt, sx, 3); K.col(-38, sx, 0.8); }
    K.mesh(K.B(11, 0.5, 1.8), C.slate, gt, 0, 6.2); K.mesh(K.B(9.4, 0.5, 1), 0xa8322a, gt, 0, 5.5); K.sign(gt, 'FOG MARSH', 0, 4.9, 0.6, 0, { sw: 3.6, sh: 0.7, bg: '#1e3a4a' }); K.sign(gt, 'FOG MARSH', 0, 4.9, -0.6, Math.PI, { sw: 3.6, sh: 0.7, bg: '#1e3a4a' });
    K.path(vg, [[-37, 0], [-50, 0], [DX + 22, DZ]], 3, 0x8a8a7a);
    const f = K.G(vg, DX, DZ, 0, K.H(DX, DZ)); K.mesh(K.Cy(24, 24, 0.08, 40), C.marsh, f, 0, 0.04);
    for (const [x, z, r] of [[-10, 8, 4], [9, -10, 3.4], [12, 12, 2.6], [-14, -11, 3]]) K.mesh(K.Cy(r, r, 0.1, 18), C.water, f, x, 0.07, z);
    for (let i = 0; i < 46; i++) { const a = i * 2.4, rr = 6 + (i * 7) % 17; const x = Math.cos(a) * rr, z = Math.sin(a) * rr; const rd = K.mesh(K.Co(0.12, 1.4 + (i % 3) * 0.5, 4), C.reed, f, x, 0.7, z); rd.rotation.z = ((i % 5) - 2) * 0.08; }
    // the sunken shrine: a tilted torii and a half-drowned shrine
    const sh = K.G(f, 4, 10, -0.4, -0.5); for (const sx of [-1.8, 1.8]) K.mesh(K.Cy(0.22, 0.26, 4, 8), 0xa8322a, sh, sx, 2); K.mesh(K.B(5, 0.35, 0.5), 0xa8322a, sh, 0, 4); K.mesh(K.B(4.2, 0.25, 0.4), 0x2a2a2a, sh, 0, 3.4); sh.rotation.z = 0.12;
    const sr = K.G(f, 4, 14.5, 0.3, -0.3); K.mesh(K.B(2.6, 1.6, 2.2), C.stone, sr, 0, 0.8); K.mesh(K.Co(2.2, 1.2, 4), C.slate, sr, 0, 2.2).rotation.y = Math.PI / 4; K.col(DX + 4, DZ + 14.5, 1.6);
    for (const [x, z] of [[-18, -4], [17, 2], [-4, -19], [-19, 15]]) { const dt = K.G(vg, DX + x, DZ + z); K.mesh(K.Cy(0.25, 0.4, 4.2, 6), 0x4a4038, dt, 0, 2.1); const br = K.mesh(K.Cy(0.08, 0.14, 2, 5), 0x4a4038, dt, 0.6, 3.4); br.rotation.z = -0.9; K.col(DX + x, DZ + z, 0.5); }
    return { pagoda: [-6, -21], docks: [0, -21], marsh: [DX, DZ], shrine: [DX + 4, DZ + 9], arena: [DX - 2, DZ - 4], ring: [DX - 2, DZ + 2], forge: [21, -14] };
  };
  const npcs = [
    { id: 'v_isana', name: 'Dockmaster Isana', at: [2.2, -12.8], face: Math.PI / 2, ap: { body: 'female', hairstyle: 'ponytail', hair: '#3a4a5a', eyes: '#2a3a4a', outfit: '#3d5a73', acc: 'scarf', headband: 'forehead', village: 'mist' }, lines: ['Every boat on this lake answers to me.', 'Fish is fresh. The fog is free.'] },
    { id: 'v_kenji', name: 'Swordsmith Kenji', at: [20.5, -15], face: -Math.PI / 2, ap: { body: 'male', build: 'broad', hairstyle: 'short', hair: '#1b1b22', eyes: '#2b2b33', outfit: '#2d2d34', acc: 'pouch', headband: 'arm', village: 'mist' }, lines: ['A blade from the Mist cuts through fog and armor alike.', 'Do not test the edge with your thumb.'] },
    { id: 'v_hotaru', name: 'Lantern-keeper Hotaru', at: [-6.5, 4.5], ow: [-9.4, 5.1], face: Math.PI, ap: { body: 'female', hairstyle: 'swept', hair: '#e9e9f0', eyes: '#6a4a2a', outfit: '#6f9a86', acc: 'scarf', headband: 'none', village: 'mist' }, lines: ['On festival nights the whole lake glows.', 'A lantern in fog is a promise someone is home.'] },
    { id: 'v_toma', name: 'Fisher Old Toma', at: [-8, -21], face: -Math.PI / 2, ap: { body: 'male', build: 'heavy', hairstyle: 'short', hair: '#c9c2b4', eyes: '#2b2b33', outfit: '#5a4a3a', acc: 'scarf', headband: 'bandana', village: 'mist' }, lines: ['Forty years on this pier. The fish still win sometimes.', 'Sit. Wait. That is all fishing is.'] },
  ];
  const kage = { id: 'v_kaito', kage: true, name: 'Mizukage Kaito Amagiri', title: 'Mizukage', at: [3, 14.6], face: Math.PI, scale: 1.07, pronoun: 'him', where: 'in front of the Mizukage tower, north of the plaza',
    ap: { body: 'male', height: 1.06, hairstyle: 'swept', hair: '#2a3a4a', eyes: '#3a6a8a', outfit: '#2d3f5a', cloak: 'kage', headband: 'none', face: 'strong', village: 'mist' },
    bio: 'The current Mizukage. Lean, quiet and hard to read, with a long dark-blue coat. Water and mist style.', lines: ['The fog hides many things. Not from me.', 'Speak. I am listening.'],
    spar: { lv: 18, hp: 9, dmg: 1.3 }, sparAsk: ['A spar with the Mizukage. You are sure?', 'Then here. We stop when one of us is down to a quarter of their strength.'], sparStart: 'Find me in the fog, if you can.', sparWin: 'You found me. The Mist is in good hands.', sparLose: 'The fog won this time. Come back clearer.' };
  const shops = {
    dock: { name: 'Isana\u2019s Dockside Stall', short: 'Docks', keeper: 'v_isana', where: 'the docks on the east shore of the lake', line: 'Caught this morning. Probably.', stock: [{ item: 'v_fish', qty: 1, price: 40 }, { item: 'v_mistpill', qty: 1, price: 160 }] },
    forge: { name: 'Kenji\u2019s Blade Forge', short: 'Forge', keeper: 'v_kenji', where: 'the pagoda-roofed forge east of the plaza', line: 'Mist steel. Folded, quenched and sharp.', stock: [{ item: 'g3_fkunai', qty: 1, price: 350 }, { item: 'g3_short', qty: 1, price: 900 }] },
  };
  const quests = [
    { id: 'mist_q1', name: 'Into the Mist', giver: 'v_isana', desc: 'Dockmaster Isana introduces newcomers to the Hidden Mist: the lantern-keeper, the forge and the Pagoda Gate.',
      offer: ['New? You look like you have never seen fog before. Come, I will show you around.'],
      steps: [{ t: 'talk', npc: 'v_hotaru', say: ['Isana sent you? Welcome. Mind the water, it is deeper than it looks.'] },
        { t: 'talk', npc: 'v_kenji', say: ['Kenji. I make blades. If you need one, you know where I am.'] },
        { t: 'visit', at: 'pagoda', place: 'the Pagoda Gate at the end of the pier' },
        { t: 'talk', npc: 'v_kaito', say: ['You walked out to the Pagoda Gate. Good. Now you know the lake.', 'Welcome to the Hidden Mist.'] }],
      reward: { ryo: 300, xp: 600, items: { v_fish: 2 } } },
    { id: 'mist_q2', name: 'The Lantern Festival', giver: 'v_hotaru', req: ['mist_q1'], minLevel: 3, desc: 'Hotaru needs help before the festival: relight the shore lanterns, then drive off the pirates sneaking in from the Fog Marsh.',
      offer: ['The festival is tonight and half my lanterns are out. Help me?'],
      steps: [{ t: 'pickup', n: 6, what: 'Relight the festival lanterns around the lake', label: 'Relight the lantern', pts: LAN.map(([x, z]) => [x + 1, z]) },
        { t: 'waves', at: 'arena', place: 'the Fog Marsh', waves: [3, 4, 4], lv: [4, 6, 7], foe: { name: 'Mist Pirate', kind: 'v_pirate', color: '#9ad0ff', hp: 0.9 } },
        { t: 'talk', npc: 'v_hotaru', say: ['Look at the lake! Every lantern lit and not a pirate in sight. Thank you.'] }],
      reward: { ryo: 250, xp: 2400, items: { v_mistpill: 3 } } },
    { id: 'mist_q3', name: 'Kenji\u2019s Edge', giver: 'v_kenji', req: ['mist_q1'], minLevel: 5, desc: 'Kenji can forge a Twin-Edge Kunai if you bring him 15 rogue scrap and a Chakra Ore.',
      offer: ['I have a design I have never had the steel for. Bring it and the blade is yours.'],
      steps: [{ t: 'collect', npc: 'v_kenji', item: 'scrap', n: 15, say: ['Good scrap. Now the ore.'] },
        { t: 'collect', npc: 'v_kenji', item: 'chakraore', n: 1, say: ['Chakra Ore. Stand back from the fire.'] },
        { t: 'talk', npc: 'v_kenji', say: ['Twin edges. Thin as fog, hard as the lakebed. Take it.'] }],
      reward: { xp: 1350, items: { g3_dkunai: 1 } } },
    { id: 'mist_q4', name: 'Trial of the Mizukage', giver: 'v_kaito', req: ['mist_q1', 'mist_q2', 'mist_q3'], reqRank: 'Jonin', desc: 'Mizukage Kaito tests the Mist\u2019s strongest: beat his water clones in the Fog Marsh, then spar with the Mizukage himself.',
      offer: ['They tell me you have helped half the lake. Let us see what you are made of.'],
      steps: [{ t: 'waves', at: 'arena', place: 'the Fog Marsh', waves: [3, 4, 5], lv: [12, 14, 16], foe: { name: 'Water Clone', color: '#8ad8ff', hp: 1.3, dmg: 1.2, ap: { body: 'male', hairstyle: 'swept', hair: '#2a3a4a', eyes: '#3a6a8a', outfit: '#4a7aa0', headband: 'none', village: 'mist' } } },
        { t: 'spar' }, { t: 'talk', npc: 'v_kaito', say: ['You passed. Wear this so the whole lake knows it.'] }],
      reward: { ryo: 1000, xp: 6000, items: { g3_sglong: 1 } } },
  ];
  const foes = [[-12, 12], [12, 8], [-15, -8], [14, -14], [0, -18]].map(([x, z], i) => ({ kind: 'v_pirate', name: 'Mist Pirate', at: [DX + x, DZ + z], lv: 5 + (i % 3), hp: 0.9, color: '#9ad0ff', respawn: 40 }));
  const elites = [{ kind: 'v_stalker', name: 'Fog Stalker', at: [DX - 16, DZ + 14], lv: 13, hp: 3.5, dmg: 1.3, elite: true, respawn: 180, ap: { body: 'male', hairstyle: 'spiky', hair: '#e9e9f0', eyes: '#9ad0ff', outfit: '#2a3440', armor: 'flak', headband: 'bandana', village: 'mist' }, scale: 1.15 }];
  return { id: 'mist', kanji: '水', tagline: 'Lake village of the Water country · cold blue-greys, red pagodas and lanterns in the fog', landmark: 'The Pagoda Gate', districts: [{ name: 'Fog Marsh', at: [DX, DZ] }],
    build, npcs, kage, shops, quests, foes, elites, courses: { marsh: { name: 'Marsh Dash', time: 50, pts: [[DX + 20, DZ + 1], [DX + 6, DZ + 4], [DX - 6, DZ + 16], [DX - 18, DZ + 6], [DX - 9, DZ - 6], [DX + 3, DZ - 15], [DX + 15, DZ - 6], [DX + 20, DZ + 1]], ow: { 0: [DX + 20.6, DZ], 2: [DX - 4.5, DZ + 16], 3: [DX - 15.2, DZ + 10.2], 6: [DX + 17.1, DZ - 7.4], 7: [DX + 20.6, DZ] } } },
    inter: [{ at: [5.2, -16], r: 2.6, label: 'Browse Isana\u2019s stall', shop: 'dock' }, { at: [20.6, -10], r: 2.4, label: 'Browse Kenji\u2019s forge', shop: 'forge' }] };
}

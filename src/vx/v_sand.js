// 1.2 Hidden Sand: the desert fortress. The Grand Bazaar on the gate road, cisterns under the water tower, Jin's puppet workshop,
// Sunspire Palace (wind fins on the dome, a sun terrace beside it), and the Dune Sea out a new west pass. Original designs, built in code.
export default function sand(K, D) {
  const DX = D.LOC.district[0], DZ = D.LOC.district[1];
  const C = { stone: 0xd9b27a, gold: 0xe2c287, terra: 0xc4935a, dark: 0x8f6a3e, teal: 0x2fa3a0, cloth: 0xb8463a, cream: 0xf4e3c0, dune: 0xe6c88f, dune2: 0xd8b276, ruin: 0xbfa37a };
  const build = (K, ctx) => { const vg = ctx.vg;
    // --- Sunspire Palace: wind fins + spire on the existing dome, and the Sun Terrace beside it ---
    const sp = K.G(vg, 0, 24, 0, 0); K.mesh(K.Cy(0.5, 0.9, 5, 8), C.terra, sp, 0, 13.2); K.mesh(K.Sp(1.1, 10, 8), C.gold, sp, 0, 16.2);
    for (let i = 0; i < 4; i++) { const f = K.mesh(K.B(0.35, 3.6, 2.4), C.cream, sp, 0, 13.6, 0, i * Math.PI / 2); f.position.x = Math.sin(i * Math.PI / 2) * 1.5; f.position.z = Math.cos(i * Math.PI / 2) * 1.5; }
    const te = K.G(vg, -15, 30); K.mesh(K.Cy(5.2, 5.6, 0.18, 18), C.stone, te, 0, 0.09); K.mesh(K.Cy(1.6, 1.6, 0.06, 18), C.gold, te, 0, 0.2);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; if (Math.abs(a - Math.PI * 1.5) < 0.4) continue; K.mesh(K.Cy(0.18, 0.2, 1.1, 6), C.terra, te, Math.sin(a) * 5, 0.55, Math.cos(a) * 5); }
    K.sign(te, 'SUN TERRACE', 0, 2.2, 5.3, 0, { sw: 2.6, sh: 0.6, bg: '#6a3a1a' }); K.path(vg, [[-3, 16], [-10, 26]], 2.2, 0xcfa86c);
    // --- Grand Bazaar: a covered market along the gate road ---
    ctx.clearAt(14, -22, 7); ctx.clearAt(-17, -26, 7);
    const stalls = [[-6.8, -17, Math.PI / 2, C.teal, 'SPICE'], [6.8, -17, -Math.PI / 2, C.cloth, 'CLOTH'], [-6.8, -24, Math.PI / 2, C.terra, 'POTTERY'], [6.8, -24, -Math.PI / 2, C.teal, 'BAZAAR'], [-6.8, -31, Math.PI / 2, C.cloth, 'LAMPS'], [6.8, -31, -Math.PI / 2, C.terra, 'DATES']];
    for (const [x, z, r, a, t] of stalls) K.stall(vg, x, z, r, { awn: a, wood: C.dark, text: t, bg: '#4a2a14' });
    for (const z of [-14, -20.5, -27.5, -34]) { const g = K.G(vg, 0, z); for (const sx of [-4.6, 4.6]) K.mesh(K.Cy(0.16, 0.18, 4.4, 6), C.dark, g, sx, 2.2); K.mesh(K.B(9.6, 0.12, 2.2), z % 2 ? C.teal : C.cloth, g, 0, 4.4); }
    for (const [x, z] of [[-9.5, -20], [9.5, -28], [-9.5, -34], [9.8, -14]]) { const pg = K.G(vg, x, z); K.mesh(K.Cy(0.45, 0.3, 0.9, 10), C.terra, pg, 0, 0.45); K.mesh(K.Cy(0.3, 0.45, 0.4, 10), C.terra, pg, 0, 1.05); K.col(x, z, 0.5); }
    K.path(vg, [[0, -12], [0, -37]], 3.6, 0xd3ad70);
    // --- cisterns under the water tower ---
    ctx.clearAt(-20, -14, 5); ctx.clearAt(-22, -14, 5);
    for (const [x, z, r] of [[-19, -12, 1.8], [-23.5, -14.5, 1.5], [-16, -15.5, 1.2]]) { const c = K.G(vg, x, z); K.mesh(K.Cy(r, r * 1.05, 1.2, 14), C.stone, c, 0, 0.6); K.mesh(K.Cy(r * 0.85, r * 0.85, 0.08, 14), 0x3f8fb0, c, 0, 1.18); K.col(x, z, r + 0.2); }
    K.sign(vg, 'CISTERNS', -19.5, 2.2, -9.7, 0, { sw: 2.2, sh: 0.55, bg: '#245a6a' });
    // --- Jin's Puppet Workshop (east) ---
    ctx.clearAt(26, -17, 8); K.building(vg, { x: 25, z: -15, w: 8, d: 6, h: 4.6, rot: -Math.PI / 2, roof: 'dome', wall: C.cream, roofC: C.terra, trim: C.dark, sign: 'PUPPETS', signBg: '#5a2a3a' });
    for (const [x, z] of [[20.8, -12.5], [20.8, -17.5]]) { const pu = K.G(vg, x, z, -Math.PI / 2); K.mesh(K.Cy(0.06, 0.06, 2.4, 5), C.dark, pu, 0, 1.2); K.mesh(K.B(0.5, 0.7, 0.3), 0x6a4a6a, pu, 0, 1.6); K.mesh(K.Sp(0.24, 8, 6), C.cream, pu, 0, 2.15); for (const s of [-1, 1]) K.mesh(K.B(0.12, 0.6, 0.12), 0x6a4a6a, pu, s * 0.36, 1.5); K.col(x, z, 0.4); }
    // --- west pass through the canyon + the Dune Sea district ---
    ctx.cutAt(-46, 0, 9); ctx.wallGap(-Math.PI / 2, 0.13);
    const gt = K.G(vg, -40, 0, Math.PI / 2); for (const sx of [-4.4, 4.4]) { K.mesh(K.Cy(0.9, 1.1, 6.5, 8), C.stone, gt, sx, 3.25); K.col(-40, sx, 1); }
    K.mesh(K.B(10.4, 0.9, 1.6), C.terra, gt, 0, 6.6); K.sign(gt, 'DUNE SEA', 0, 5.8, 0.9, 0, { sw: 3.4, sh: 0.7, bg: '#6a3a1a' }); K.sign(gt, 'DUNE SEA', 0, 5.8, -0.9, Math.PI, { sw: 3.4, sh: 0.7, bg: '#6a3a1a' });
    K.path(vg, [[-38, 0], [-50, 0], [DX + 22, DZ]], 3.2, 0xd3ad70);
    const f = K.G(vg, DX, DZ, 0, K.H(DX, DZ)); K.mesh(K.Cy(24, 24, 0.08, 40), C.dune, f, 0, 0.04);
    for (const [x, z, s, c] of [[-14, 12, 5, C.dune2], [12, 15, 6, C.dune], [-16, -13, 4.5, C.dune], [15, -6, 3.5, C.dune2], [3, -18, 4, C.dune2], [-4, 19, 3.2, C.dune]]) { const d = K.mesh(K.Sp(s, 12, 6), c, f, x, -s * 0.72, z); d.scale.set(1.6, 1, 1); d.rotation.y = x * 0.1; if (K.mound) K.mound(DX + x, DZ + z, f.position.y - s * 0.72, s * 1.6, s, s, x * 0.1); } /* v1.118.3: walk up the dunes, not through them */
    // the half-buried ruin
    const ru = K.G(f, -9, -8, 0.5, 0); for (const [x, z, h, tilt] of [[-3, 0, 4.2, 0.1], [0, 0.2, 2.2, -0.2], [3, 0, 3.6, 0.25], [-3, 3.2, 1.4, 0], [3, 3.2, 2.8, -0.1]]) { const c = K.mesh(K.Cy(0.55, 0.65, h, 8), C.ruin, ru, x, h / 2 - 0.3, z); c.rotation.z = tilt; }
    K.mesh(K.B(7, 0.7, 1.2), C.ruin, ru, 0, 3.9, 0).rotation.z = 0.12; K.mesh(K.B(2.4, 1.6, 2.4), 0xa88c62, ru, 5.5, 0.5, -2).rotation.y = 0.6; K.col(DX - 9, DZ - 8, 3.5);
    // the Scorpion's camp: tents, crates and a banner
    for (const [x, z, r] of [[14, -14, 0.4], [18, -10, -0.6]]) { const tn = K.G(f, x, z, r, 0); const cn = K.mesh(K.Co(2.2, 2.6, 4), 0x7a4a2a, tn, 0, 1.3); cn.rotation.y = Math.PI / 4; }
    for (const [x, z] of [[11, -9], [12, -10.5]]) K.mesh(K.B(0.9, 0.9, 0.9), C.dark, f, x, 0.45, z);
    K.banner(vg, DX + 16, DZ - 17, 0x3a1a1a, 0.4);
    for (const [x, z, s] of [[-20, 6, 1.4], [20, 4, 1.1], [-6, -21, 1.2], [8, 21, 1.3], [-21, -17, 1]]) K.rock(vg, DX + x, DZ + z, s, 0xc9a06a);
    return { cistern: [-19, -10], terrace: [-15, 30], bazaar: [0, -24], dunes: [DX, DZ], ruin: [DX - 9, DZ - 3.5], arena: [DX + 4, DZ + 8], ring: [DX + 2, DZ + 4] };
  };
  const npcs = [
    { id: 'v_omar', name: 'Bazaar Master Omar', at: [3.6, -20.8], face: -Math.PI / 2, ap: { body: 'male', build: 'heavy', hairstyle: 'short', hair: '#2a1c14', eyes: '#3a2a1a', outfit: '#2fa3a0', acc: 'scarf', headband: 'bandana', village: 'sand' }, lines: ['Everything has a price. Even the sand. Especially the sand.', 'Walk slow in my bazaar. You will see more.'] },
    { id: 'v_jin', name: 'Puppet-maker Jin', at: [20.2, -15], face: -Math.PI / 2, ap: { body: 'male', hairstyle: 'swept', hair: '#6a4a6a', eyes: '#2b2b33', outfit: '#3a2a3a', acc: 'pouch', headband: 'arm', village: 'sand' }, lines: ['A puppet is only as good as its strings.', 'Do not touch that one. It bites.'] },
    { id: 'v_saba', name: 'Water-keeper Saba', at: [-16.4, -10.8], ap: { body: 'female', hairstyle: 'ponytail', hair: '#1b1b22', eyes: '#3a2a1a', outfit: '#245a6a', acc: 'scarf', headband: 'forehead', village: 'sand' }, lines: ['Every drop in this village goes through my hands.', 'Waste water here and you answer to me.'] },
    { id: 'v_rashid', name: 'Caravan Guard Rashid', at: [-33, 3.5], face: Math.PI / 2, ap: { body: 'male', build: 'broad', hairstyle: 'spiky', hair: '#2a2a2a', eyes: '#2b2b33', outfit: '#8a5a2a', armor: 'flak', headband: 'forehead', village: 'sand' }, lines: ['The Dune Sea eats caravans. I make sure it goes hungry.', 'Out the west pass, keep the sun on your left.'] },
  ];
  const kage = { id: 'v_ishana', kage: true, name: 'Kazekage Ishana Kurozuna', title: 'Kazekage', at: [3, 14.6], face: Math.PI, scale: 1.06, pronoun: 'her', where: 'in front of Sunspire Palace, north of the plaza',
    ap: { body: 'female', height: 1.04, hairstyle: 'ponytail', hair: '#1c1a22', eyes: '#2a6a6a', outfit: '#c9a46b', cloak: 'kage', headband: 'none', face: 'strong', village: 'sand' },
    bio: 'The current Kazekage. Sharp-tongued, fast and never wrong about the weather. Wind and sand style.', lines: ['The desert does not forgive. Neither do I.', 'Speak quickly. The wind is changing.'],
    spar: { lv: 18, hp: 9, dmg: 1.3 }, sparAsk: ['You want to spar with the Kazekage. Bold.', 'Out here, then. It ends when one of us is down to a quarter of their strength.'], sparStart: 'Keep up.', sparWin: 'Hm. You will do. The Sand is lucky to have you.', sparLose: 'The sand got in your eyes. Drink some water and try again.' };
  const shops = {
    bazaar: { name: 'Grand Bazaar', short: 'Bazaar', keeper: 'v_omar', where: 'the covered bazaar on the gate road', line: 'Best prices in the five nations. For you, even better.', stock: [{ item: 'v_flask', qty: 1, price: 50 }, { item: 'g3_dune', qty: 1, price: 500 }] },
    puppets: { name: 'Jin\u2019s Puppet Workshop', short: 'Workshop', keeper: 'v_jin', where: 'the domed workshop east of the plaza', line: 'Parts, kits and smoke. No refunds.', stock: [{ item: 'v_kit', qty: 1, price: 120 }, { item: 'v_smoke', qty: 1, price: 80 }] },
  };
  const quests = [
    { id: 'sand_q1', name: 'Welcome to the Sand', giver: 'v_rashid', desc: 'Caravan Guard Rashid shows newcomers the Hidden Sand: the bazaar, the water and the palace.',
      offer: ['First time inside the canyon? Then you need the walk. Come on.'],
      steps: [{ t: 'talk', npc: 'v_omar', say: ['Rashid brought you? Then I will give you the friend price. Later.'] },
        { t: 'talk', npc: 'v_saba', say: ['This is where the water lives. Drink when you are thirsty, not before.'] },
        { t: 'visit', at: 'terrace', place: 'the Sun Terrace beside Sunspire Palace' },
        { t: 'talk', npc: 'v_ishana', say: ['So you have seen the whole canyon from the terrace.', 'Welcome to the Hidden Sand. Try not to melt.'] }],
      reward: { ryo: 300, xp: 600, items: { v_flask: 2 } } },
    { id: 'sand_q2', name: 'The Lost Caravan', giver: 'v_rashid', req: ['sand_q1'], minLevel: 3, desc: 'A caravan went missing in the Dune Sea. Find its trail at the ruin, recover the crates and drive off the bandits.',
      offer: ['One of my caravans never came back. I need someone fast out in the dunes.'],
      steps: [{ t: 'visit', at: 'ruin', place: 'the half-buried ruin in the Dune Sea' },
        { t: 'pickup', n: 3, what: 'Recover the lost caravan crates in the Dune Sea', label: 'Recover caravan crate', pts: [[DX - 15, DZ + 2], [DX + 6, DZ + 15], [DX + 17, DZ + 3]] },
        { t: 'waves', at: 'arena', place: 'the Dune Sea', waves: [3, 4, 4], lv: [4, 6, 7], foe: { name: 'Sand Bandit', kind: 'v_bandit', color: '#ffd08a', hp: 0.9 } },
        { t: 'talk', npc: 'v_rashid', say: ['You found them and chased the bandits off? Take these. You earned every drop.'] }],
      reward: { ryo: 250, xp: 2400, items: { v_flask: 5 } } },
    { id: 'sand_q3', name: 'Strings of Jin', giver: 'v_jin', req: ['sand_q1'], minLevel: 5, desc: 'Jin can carve you a Shadowguard Fox Mask if you bring the parts: 3 Puppet Repair Kits and 10 rogue scrap.',
      offer: ['Want a mask nobody else has? Bring me parts and I will make one.'],
      steps: [{ t: 'collect', npc: 'v_jin', item: 'v_kit', n: 3, say: ['Three kits. Good. Now the metal.'] },
        { t: 'collect', npc: 'v_jin', item: 'scrap', n: 10, say: ['That will do for the joints.'] },
        { t: 'talk', npc: 'v_jin', say: ['There. It is small, it is mean and it is yours.'] }],
      reward: { xp: 1350, items: { g3_sgfox: 1 } } },
    { id: 'sand_q4', name: 'Trial of the Kazekage', giver: 'v_ishana', req: ['sand_q1', 'sand_q2', 'sand_q3'], reqRank: 'Jonin', desc: 'Kazekage Ishana tests the Sand\u2019s strongest: hold the Dune Sea against storm raiders, then spar with the Kazekage herself.',
      offer: ['Half the canyon talks about you now. Let us see if they are right.'],
      steps: [{ t: 'waves', at: 'arena', place: 'the Dune Sea', waves: [3, 4, 5], lv: [12, 14, 16], foe: { name: 'Storm Raider', color: '#ff8a7a', hp: 1.3, dmg: 1.2 } },
        { t: 'spar' }, { t: 'talk', npc: 'v_ishana', say: ['You passed. Wear this cloak and let the wind know your name.'] }],
      reward: { ryo: 1000, xp: 6000, items: { g3_sghood: 1 } } },
  ];
  const foes = [[-12, 10], [10, 12], [-14, -12], [16, 6], [2, -16]].map(([x, z], i) => ({ kind: 'v_bandit', name: 'Sand Bandit', at: [DX + x, DZ + z], lv: 5 + (i % 3), hp: 0.9, color: '#ffd08a', respawn: 40 }));
  const elites = [{ kind: 'v_scorpion', name: 'The Scorpion', at: [DX + 15, DZ - 12], lv: 14, hp: 4, dmg: 1.3, elite: true, respawn: 180, ap: { body: 'male', build: 'broad', hairstyle: 'spiky', hair: '#3a1a1a', eyes: '#c83a2a', outfit: '#3a1a1a', armor: 'flak', headband: 'bandana', village: 'sand' }, scale: 1.2 }];
  return { id: 'sand', kanji: '風', tagline: 'Desert fortress of the Wind country · sandstone, domes and turquoise cloth', landmark: 'Sunspire Palace', districts: [{ name: 'The Dune Sea', at: [DX, DZ] }],
    build, npcs, kage, shops, quests, foes, elites, courses: { dunes: { name: 'Dune Run', time: 50, pts: [[DX + 20, DZ + 1], [DX + 8, DZ + 8], [DX - 4, DZ + 14], [DX - 17, DZ + 4], [DX - 13, DZ - 15], [DX + 2, DZ - 11], [DX + 13, DZ - 3], [DX + 20, DZ + 1]], ow: { 3: [DX - 20.3, DZ - 1] } } },
    inter: [{ at: [6.8, -24], r: 2.6, label: 'Browse the Grand Bazaar', shop: 'bazaar' }, { at: [21.5, -10.5], r: 2.4, label: 'Browse Jin\u2019s workshop', shop: 'puppets' }] };
}

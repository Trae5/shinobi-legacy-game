// 1.2 Hidden Cloud: the cliffside spires. The Lightning Forge, a training terrace with dummies, the canteen, wind chimes on the gate road,
// a cliff lift by the north gate, a lightning rod on the Thunder Spire, and the Storm Cliffs out a new west gate. Original designs, built in code.
export default function cloud(K, D) {
  const DX = D.LOC.district[0], DZ = D.LOC.district[1];
  const C = { pale: 0xf4f6f8, cobalt: 0x3a72c9, navy: 0x1e2a4a, volt: 0xffd84a, rock: 0x8a8f99, rock2: 0x6e737c, wood: 0x7a6a5a, scorch: 0x3a3a40 };
  const glow = (c) => K.mat(c, { emissive: c });
  const build = (K, ctx) => { const vg = ctx.vg;
    // --- lightning rod on the Thunder Spire (north, outside the gate) ---
    const tp = K.H(0, 58) + 39; const rod = K.G(vg, 0, 58, 0, tp); K.mesh(K.Cy(0.12, 0.2, 7, 6), 0x3a3a44, rod, 0, 3.5); K.mesh(K.Sp(0.45, 8, 6), glow(C.volt), rod, 0, 7.2);
    for (let i = 0; i < 3; i++) { const z = K.mesh(K.B(0.08, 1.6, 0.08), glow(C.volt), rod, Math.sin(i * 2.1) * 0.6, 6.2 - i * 0.9, Math.cos(i * 2.1) * 0.6); z.rotation.z = 0.5 - i * 0.5; }
    // --- the cliff lift by the north gate + the spire lookout path ---
    const lf = K.G(vg, 8, 33); for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) K.mesh(K.Cy(0.16, 0.16, 9, 6), C.navy, lf, x, 4.5, z);
    K.mesh(K.B(3.8, 0.3, 3.8), C.cobalt, lf, 0, 9); K.mesh(K.B(2.8, 0.2, 2.8), C.wood, lf, 0, 0.3); for (const sx of [-1.4, 1.4]) K.mesh(K.Cy(0.03, 0.03, 8.6, 4), 0xcfcfcf, lf, sx, 4.7, 0); K.col(8, 33, 2.2);
    K.sign(lf, 'LIFT', 0, 2.6, -1.95, Math.PI, { sw: 1.4, sh: 0.5, bg: '#1e2a4a' }); K.path(vg, [[0, 38], [0, 47]], 2.6, 0xb8bcc4);
    // --- Lightning Forge (south-west) ---
    ctx.clearAt(-17, -26, 6); ctx.clearAt(-22, -14, 6); ctx.clearAt(-20, -14, 6);
    K.building(vg, { x: -22, z: -21, w: 8, d: 6.5, h: 5, rot: Math.PI / 4, roof: 'cone', wall: C.pale, roofC: C.cobalt, trim: C.navy, sign: 'FORGE', signBg: '#1e2a4a' });
    const an = K.G(vg, -17, -16.5, Math.PI / 4); K.mesh(K.B(1, 0.5, 0.55), 0x3a3a40, an, 0, 0.8); K.mesh(K.B(0.55, 0.55, 0.45), 0x2a2a30, an, 0, 0.28); K.mesh(K.B(0.8, 0.08, 0.4), glow(C.volt), an, 0, 1.07); K.col(-17, -16.5, 0.8);
    // --- training terrace with dummies + Ayame's canteen (south-east) ---
    ctx.clearAt(14, -22, 6); ctx.clearAt(26, -17, 6);
    const tr = K.G(vg, 20, -19, -0.5); K.mesh(K.B(12, 0.3, 8), C.rock, tr, 0, 0.15); K.mesh(K.B(12.4, 0.5, 0.4), C.rock2, tr, 0, 0.4, -4);
    for (let i = 0; i < 4; i++) { const dm = K.G(tr, -4.5 + i * 3, -1.5, 0, 0.3); K.mesh(K.Cy(0.12, 0.12, 1.6, 6), C.wood, dm, 0, 0.8); K.mesh(K.Cy(0.35, 0.35, 0.9, 8), 0xc9b38a, dm, 0, 1.55); K.mesh(K.B(1.1, 0.14, 0.14), C.wood, dm, 0, 1.6); }
    K.sign(tr, 'TERRACE', 0, 1.6, -4.25, 0, { sw: 2.2, sh: 0.55, bg: '#1e2a4a' });
    K.stall(vg, 8, -20, -Math.PI / 2, { awn: C.cobalt, wood: C.navy, text: 'CANTEEN', bg: '#1e2a4a' });
    // --- wind chimes along the gate road ---
    for (const z of [-15, -22, -29, -35]) for (const sx of [-4.4, 4.4]) { const ch = K.G(vg, sx, z); K.mesh(K.Cy(0.07, 0.07, 3.4, 5), C.navy, ch, 0, 1.7); K.mesh(K.B(1.2, 0.08, 0.08), C.navy, ch, sx > 0 ? -0.5 : 0.5, 3.35);
      for (let k = 0; k < 3; k++) K.mesh(K.Cy(0.05, 0.05, 0.5 + k * 0.15, 6), C.volt, ch, (sx > 0 ? -0.2 : 0.2) + (sx > 0 ? -0.25 : 0.25) * k, 2.95 - k * 0.07); }
    K.path(vg, [[0, -12], [0, -37]], 3.4, 0xb8bcc4);
    // --- west gate + Storm Cliffs district ---
    ctx.wallGap(-Math.PI / 2, 0.13); ctx.cutAt(-46, 0, 6);
    const gt = K.G(vg, -38, 0, Math.PI / 2); for (const sx of [-4.3, 4.3]) { K.mesh(K.B(1, 6.5, 1), C.navy, gt, sx, 3.25); K.col(-38, sx, 0.8); }
    K.mesh(K.B(11, 0.7, 1.4), C.cobalt, gt, 0, 6.8); K.sign(gt, 'STORM CLIFFS', 0, 6.1, 0.75, 0, { sw: 4, sh: 0.7, bg: '#1e2a4a' }); K.sign(gt, 'STORM CLIFFS', 0, 6.1, -0.75, Math.PI, { sw: 4, sh: 0.7, bg: '#1e2a4a' });
    K.path(vg, [[-37, 0], [-50, 0], [DX + 22, DZ]], 3, 0xb8bcc4);
    const f = K.G(vg, DX, DZ, 0, K.H(DX, DZ)); K.mesh(K.Cy(24, 24, 0.08, 40), 0x9aa0a8, f, 0, 0.04);
    for (const [x, z, w, h, d] of [[-18, -12, 7, 6, 5], [-19, 9, 6, 9, 6], [-7, 19, 8, 5, 4], [10, -19, 6, 7, 5], [17, 15, 5, 4, 6], [-12, -19, 5, 3, 4]]) { K.mesh(K.B(w, h, d), x % 2 ? C.rock : C.rock2, f, x, h / 2, z).rotation.y = x * 0.07; K.col(DX + x, DZ + z, Math.max(w, d) * 0.55); }
    // lightning-strike zone: scorched rings and crackling rods
    for (const [x, z] of [[2, 4], [7, -5], [-4, -6]]) { K.mesh(K.Cy(2.4, 2.4, 0.06, 16), C.scorch, f, x, 0.1, z); const r = K.G(f, x, z, 0, 0); K.mesh(K.Cy(0.08, 0.1, 3.2, 5), 0x3a3a44, r, 0, 1.6); K.mesh(K.Sp(0.22, 6, 5), glow(C.volt), r, 0, 3.3); K.col(DX + x, DZ + z, 0.3); }
    K.banner(vg, DX + 23, DZ + 5, C.cobalt, -Math.PI / 2); K.banner(vg, DX + 23, DZ - 5, C.cobalt, -Math.PI / 2);
    return { spire: [0, 46], lift: [8, 30], terrace: [20, -19], cliffs: [DX, DZ], zone: [DX + 2, DZ - 1], arena: [DX + 4, DZ + 8], ring: [DX + 1, DZ + 10] };
  };
  const npcs = [
    { id: 'v_kumo', name: 'Lift Operator Kumo', at: [5, 30.5], face: Math.PI, ap: { body: 'male', hairstyle: 'short', hair: '#4a3a2a', eyes: '#2b2b33', outfit: '#3a72c9', acc: 'pouch', headband: 'bandana', village: 'cloud' }, lines: ['Up or down? Mind the gap.', 'Forty years and I have only dropped one lift. Empty, thankfully.'] },
    { id: 'v_ayame', name: 'Terrace Coach Ayame', at: [8, -23.4], face: -Math.PI / 2, ap: { body: 'female', hairstyle: 'ponytail', hair: '#e9c46a', eyes: '#3a2a1a', outfit: '#1e2a4a', armor: 'flak', headband: 'forehead', village: 'cloud' }, lines: ['Eat, train, eat again. That is the Cloud way.', 'The dummies on the terrace do not hit back. Yet.'] },
    { id: 'v_denki', name: 'Forge Master Denki', at: [-14.6, -14.6], face: Math.PI / 4 + Math.PI, ap: { body: 'male', build: 'heavy', hairstyle: 'spiky', hair: '#ffd84a', eyes: '#2b2b33', outfit: '#3a3a40', acc: 'pouch', headband: 'arm', village: 'cloud' }, lines: ['Steel likes lightning. It just does not know it yet.', 'Stand back from the anvil. It sparks.'] },
    { id: 'v_hayate', name: 'Courier Hayate', at: [-6, -8], ow: [-10.7, -15.1], face: Math.PI / 2, ap: { body: 'male', hairstyle: 'spiky', hair: '#1b1b22', eyes: '#2b2b33', outfit: '#f4f6f8', acc: 'scarf', headband: 'forehead', village: 'cloud' }, lines: ['Fastest legs in the Cloud. Want to race?', 'A message delivered late is a message not delivered.'] },
  ];
  const kage = { id: 'v_goro', kage: true, name: 'Raikage Goro Narukami', title: 'Raikage', at: [3, 14.6], ow: [5.2, 17.9], face: Math.PI, scale: 1.14, pronoun: 'him', where: 'in front of the Raikage tower, north of the plaza',
    ap: { body: 'male', build: 'broad', height: 1.12, hairstyle: 'spiky', hair: '#f4f6f8', eyes: '#3a2a1a', outfit: '#f4f6f8', cloak: 'kage', headband: 'none', face: 'strong', village: 'cloud' },
    bio: 'The current Raikage. Huge, loud and always training. Lightning style taijutsu.', lines: ['HA! A visitor! Do you lift?', 'Strength is a habit. Build it every day.'],
    spar: { lv: 18, hp: 10, dmg: 1.35 }, sparAsk: ['You want to fight me? I like you already!', 'Here and now. We stop when one of us is down to a quarter of their strength.'], sparStart: 'COME ON!', sparWin: 'HA! Good hit! The Cloud is proud of you!', sparLose: 'Not bad! Eat something and come back stronger!' };
  const shops = {
    forge: { name: 'Lightning Forge', short: 'Forge', keeper: 'v_denki', where: 'the cone-roofed forge south-west of the plaza', line: 'Charged steel. Handle with care.', stock: [{ item: 'v_thunder', qty: 1, price: 70 }, { item: 'g3_brace', qty: 1, price: 600 }] },
    canteen: { name: 'Terrace Canteen', short: 'Canteen', keeper: 'v_ayame', where: 'the canteen stall on the gate road', line: 'Fuel for training. Eat up.', stock: [{ item: 'v_bun', qty: 1, price: 35 }, { item: 'v_tonic', qty: 1, price: 60 }] },
  };
  const quests = [
    { id: 'cloud_q1', name: 'Up to the Clouds', giver: 'v_kumo', desc: 'Lift Operator Kumo shows newcomers the Hidden Cloud: the terrace, the forge and the Thunder Spire.',
      offer: ['First time this high up? Do not look down. I will show you around.'],
      steps: [{ t: 'talk', npc: 'v_ayame', say: ['Kumo sent you? Good. You look like you skip meals. Do not.'] },
        { t: 'talk', npc: 'v_denki', say: ['Denki. I make lightning steel. You will want some one day.'] },
        { t: 'visit', at: 'spire', place: 'the foot of the Thunder Spire (north gate)' },
        { t: 'talk', npc: 'v_goro', say: ['You saw the Thunder Spire! It is the best view in the five nations.', 'Welcome to the Hidden Cloud!'] }],
      reward: { ryo: 300, xp: 600, items: { v_bun: 2 } } },
    { id: 'cloud_q2', name: 'Hayate\u2019s Rush', giver: 'v_hayate', req: ['cloud_q1'], minLevel: 3, desc: 'Courier Hayate wants a running partner: run his relay through the village, then help clear raiders off the Storm Cliffs.',
      offer: ['Race me through the village. If you keep up, I have a real job for you.'],
      steps: [{ t: 'course', course: 'relay' },
        { t: 'waves', at: 'arena', place: 'the Storm Cliffs', waves: [3, 4, 4], lv: [4, 6, 7], foe: { name: 'Cliff Raider', kind: 'v_raider', color: '#ffe08a', hp: 0.9 } },
        { t: 'talk', npc: 'v_hayate', say: ['Fast legs and fast hands. Take these, they make you even faster.'] }],
      reward: { ryo: 250, xp: 2400, items: { v_tonic: 5 } } },
    { id: 'cloud_q3', name: 'Denki\u2019s Lightning Steel', giver: 'v_denki', req: ['cloud_q1'], minLevel: 5, desc: 'Denki can forge a Crimson Shortblade: gather storm-charged ore in the lightning zone of the Storm Cliffs and bring 15 rogue scrap.',
      offer: ['I need ore that has been hit by lightning. The Storm Cliffs have plenty. Interested?'],
      steps: [{ t: 'pickup', n: 4, what: 'Gather storm-charged ore in the lightning zone', label: 'Gather storm-charged ore', pts: [[DX + 4, DZ + 6], [DX + 9, DZ - 3], [DX - 2, DZ - 8], [DX - 6, DZ + 2]] },
        { t: 'collect', npc: 'v_denki', item: 'scrap', n: 15, say: ['Ore and scrap. Now watch this.'] },
        { t: 'talk', npc: 'v_denki', say: ['A charged shortblade. It hums when you swing. That is normal.'] }],
      reward: { xp: 1350, items: { g3_short: 1 } } },
    { id: 'cloud_q4', name: 'Trial of the Raikage', giver: 'v_goro', req: ['cloud_q1', 'cloud_q2', 'cloud_q3'], reqRank: 'Jonin', desc: 'Raikage Goro tests the Cloud\u2019s strongest: beat three rounds of his students on the Storm Cliffs, then spar with the Raikage himself.',
      offer: ['Everyone is talking about you! Let us see if they are right!'],
      steps: [{ t: 'waves', at: 'arena', place: 'the Storm Cliffs', waves: [3, 4, 5], lv: [12, 14, 16], foe: { name: 'Raikage\u2019s Student', color: '#ffe08a', hp: 1.3, dmg: 1.2, ap: { body: 'male', build: 'broad', hairstyle: 'spiky', hair: '#1b1b22', eyes: '#2b2b33', outfit: '#f4f6f8', headband: 'forehead', village: 'cloud' } } },
        { t: 'spar' }, { t: 'talk', npc: 'v_goro', say: ['You passed! Wear this mantle and let the whole Cloud see it!'] }],
      reward: { ryo: 1000, xp: 6000, items: { g3_sgmantle: 1 } } },
  ];
  const foes = [[-12, 12], [12, 10], [-14, -6], [15, 2], [2, -15]].map(([x, z], i) => ({ kind: 'v_raider', name: 'Cliff Raider', at: [DX + x, DZ + z], lv: 5 + (i % 3), hp: 0.9, color: '#ffe08a', respawn: 40 }));
  const elites = [{ kind: 'v_hound', name: 'The Storm Hound', at: [DX - 13, DZ + 15], lv: 14, hp: 4, dmg: 1.3, elite: true, respawn: 180, ap: { body: 'male', build: 'broad', hairstyle: 'spiky', hair: '#ffd84a', eyes: '#ffd84a', outfit: '#1e2a4a', armor: 'flak', headband: 'bandana', village: 'cloud' }, scale: 1.2 }];
  return { id: 'cloud', kanji: '雷', tagline: 'Cliffside spires of the Lightning country · pale stone, cobalt roofs and electric yellow', landmark: 'The Thunder Spire', districts: [{ name: 'Storm Cliffs', at: [DX, DZ] }],
    build, npcs, kage, shops, quests, foes, elites, courses: { relay: { name: 'Courier Relay', time: 50, pts: [[6, -10], [18, -6], [20, 8], [9, 20], [-11, 19], [-20, 9], [-14, -7], [6, -10]], ow: { 0: [8.7, -16.5], 6: [-16.9, -7.6], 7: [8.7, -16.5] } } },
    inter: [{ at: [-18.5, -18], r: 2.2, label: 'Browse the Lightning Forge', shop: 'forge' }, { at: [9.6, -20], r: 2.2, label: 'Order at the Terrace Canteen', shop: 'canteen' }] };
}

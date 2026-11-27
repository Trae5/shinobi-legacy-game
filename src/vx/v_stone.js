// 1.2 Hidden Stone: the mountain fortress. The Great Rock Gate with two guardian statues on the gate road, a sunken stone bowl plaza,
// Ishiko's mason yard, the quarry outfitters and herb stalls, and the Iron Quarry out a new west gate (mine ore veins with a pickaxe). Original designs, built in code.
export default function stone(K, D) {
  const DX = D.LOC.district[0], DZ = D.LOC.district[1];
  const C = { brown: 0x8d7b66, roof: 0x5b4a3c, ochre: 0xae9a78, moss: 0x5a7a3a, ember: 0xff7a2a, dark: 0x4a3e32, rail: 0x5a5a60, wood: 0x8a6a40 };
  const glow = (c) => K.mat(c, { emissive: c });
  const VEINS = [[DX - 16, DZ - 8], [DX - 10, DZ + 16], [DX + 14, DZ + 14], [DX + 17, DZ - 9]];
  const veinCd = {};
  const mine = (i) => (rt, K, D) => { const p = rt.p; if (!p) return; if (!D.S.invCount(p, 'v_pickaxe')) { D.bus.emit('toast', { text: 'You need an Iron Pickaxe. Quarry Boss Gonta sells them.', kind: 'warn' }); return; }
    const now = Date.now(); if (veinCd[i] && now - veinCd[i] < 8000) { D.bus.emit('toast', { text: 'This vein needs a moment to settle. Try another one.', quiet: true }); return; }
    veinCd[i] = now; D.S.addItem(p, 'v_ironore', 1); D.sfx.ui && D.sfx.ui(); D.bus.emit('toast', { text: '⛏ +1 Iron Ore', kind: 'good' }); rt.save(); };
  const build = (K, ctx) => { const vg = ctx.vg;
    // --- the Great Rock Gate on the gate road, flanked by two guardian statues ---
    const gg = K.G(vg, 0, -31); for (const sx of [-5.4, 5.4]) { K.mesh(K.B(2.2, 9, 2.2), C.brown, gg, sx, 4.5); K.col(sx, -31, 1.4); }
    K.mesh(K.B(13.6, 1.6, 2.8), C.ochre, gg, 0, 9.6); K.mesh(K.B(10, 0.9, 2.2), C.dark, gg, 0, 8.4); K.sign(gg, '土', 0, 9.6, 1.45, 0, { sw: 1.2, sh: 1.2, bg: '#3a2a1a', font: 'bold 56px serif', w: 96, h: 96 });
    for (const sx of [-8.6, 8.6]) { const st = K.G(vg, sx, -31, sx > 0 ? -0.3 : 0.3); K.mesh(K.B(2.4, 1.2, 2.4), C.dark, st, 0, 0.6); K.mesh(K.B(1.6, 3.2, 1.2), C.brown, st, 0, 2.8); K.mesh(K.Sp(0.7, 8, 6), C.brown, st, 0, 4.9);
      for (const ax of [-1.05, 1.05]) K.mesh(K.B(0.5, 2.4, 0.6), C.brown, st, ax, 3, 0.1); K.mesh(K.B(0.5, 0.18, 0.1), glow(C.ember), st, 0, 5, 0.66); K.col(sx, -31, 1.5); }
    K.path(vg, [[0, -12], [0, -37]], 3.6, 0xa89478);
    // --- the sunken stone bowl around the plaza ---
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; K.mesh(K.B(2.2, 0.3, 0.9), C.ochre, vg, Math.sin(a) * 9.2, K.H(0, 0) + 0.15, Math.cos(a) * 9.2, a); }
    K.mesh(K.Cy(8.6, 8.6, 0.05, 28), 0x9a8a72, vg, 0, K.H(0, 0) + 0.03, 0);
    // --- stalls: Quarry Outfitters + Moe's Mountain Herbs ---
    K.stall(vg, 8, -20, -Math.PI / 2, { awn: C.ember, wood: C.dark, text: 'OUTFITTERS', bg: '#3a2a1a' });
    K.stall(vg, -8, -20, Math.PI / 2, { awn: C.moss, wood: C.dark, text: 'HERBS', bg: '#2a3a1a' });
    for (const [x, z] of [[-10.5, -17.5], [-10.5, -22.5]]) { const pt = K.G(vg, x, z); K.mesh(K.Cy(0.4, 0.3, 0.6, 8), C.ochre, pt, 0, 0.3); K.mesh(K.Sp(0.45, 8, 6), C.moss, pt, 0, 0.8); K.col(x, z, 0.5); }
    // --- Ishiko's mason yard (east) ---
    ctx.clearAt(26, -17, 8); K.building(vg, { x: 25, z: -15, w: 8, d: 6, h: 4.2, rot: -Math.PI / 2, roof: 'flat', wall: C.ochre, roofC: C.roof, trim: C.dark, sign: 'MASON', signBg: '#3a2a1a' });
    for (const [x, z, s] of [[20.5, -11, 0.8], [21.5, -9.5, 0.6], [19.6, -19.5, 0.9]]) K.mesh(K.B(s * 1.4, s, s), C.brown, vg, x, K.H(x, z) + s / 2, z);
    // --- west gate + Iron Quarry district ---
    ctx.wallGap(-Math.PI / 2, 0.13); ctx.cutAt(-46, 0, 6);
    const gt = K.G(vg, -38, 0, Math.PI / 2); for (const sx of [-4.4, 4.4]) { K.mesh(K.B(1.6, 6.5, 1.6), C.brown, gt, sx, 3.25); K.col(-38, sx, 1); }
    K.mesh(K.B(11, 1.2, 2), C.ochre, gt, 0, 7); K.sign(gt, 'IRON QUARRY', 0, 6.05, 1.05, 0, { sw: 4, sh: 0.7, bg: '#3a2a1a' }); K.sign(gt, 'IRON QUARRY', 0, 6.05, -1.05, Math.PI, { sw: 4, sh: 0.7, bg: '#3a2a1a' });
    K.path(vg, [[-37, 0], [-50, 0], [DX + 22, DZ]], 3.2, 0xa89478);
    const f = K.G(vg, DX, DZ, 0, K.H(DX, DZ)); K.mesh(K.Cy(24, 24, 0.08, 40), 0x8a7a62, f, 0, 0.04);
    K.mesh(K.Cy(8, 6, 0.1, 24), 0x4a3e32, f, -2, 0.09, 2); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; K.mesh(K.B(1.6, 0.5, 0.8), C.dark, f, -2 + Math.sin(a) * 8.4, 0.25, 2 + Math.cos(a) * 8.4, a); }
    // rails + carts
    for (const sx of [-0.7, 0.7]) K.mesh(K.B(0.12, 0.1, 30), C.rail, f, 14 + sx, 0.1, 0); for (let i = 0; i < 15; i++) K.mesh(K.B(2, 0.08, 0.3), C.wood, f, 14, 0.05, -14 + i * 2);
    for (const z of [-6, 5]) { const ct = K.G(f, 14, z, 0, 0.2); K.mesh(K.B(1.6, 0.9, 2.2), 0x5a4a3a, ct, 0, 0.75); K.mesh(K.B(1.3, 0.3, 1.9), 0x3a3a40, ct, 0, 1.2); K.col(DX + 14, DZ + z, 1.3); }
    // scaffolds
    for (const [x, z] of [[-17, 10], [6, -17]]) { const sc = K.G(f, x, z, 0.4, 0); for (const [a, b] of [[-1.5, -1], [1.5, -1], [-1.5, 1], [1.5, 1]]) K.mesh(K.Cy(0.1, 0.1, 5, 5), C.wood, sc, a, 2.5, b); for (const y of [1.8, 3.6]) K.mesh(K.B(3.4, 0.15, 2.4), C.wood, sc, 0, y); K.col(DX + x, DZ + z, 2); }
    // ore veins (mine with a pickaxe)
    for (const [x, z] of VEINS) { const v = K.G(vg, x, z); K.mesh(K.Sp(1.4, 7, 5), C.brown, v, 0, 0.6); for (let k = 0; k < 4; k++) { const cr = K.mesh(K.Co(0.25, 0.9, 4), glow(C.ember), v, Math.sin(k * 1.7) * 0.9, 1.1, Math.cos(k * 1.7) * 0.9); cr.rotation.z = (k - 1.5) * 0.4; } K.col(x, z, 1.3); }
    return { gate: [0, -28], bowl: [0, 0], quarry: [DX, DZ], pit: [DX - 2, DZ + 2], arena: [DX - 2, DZ - 6], ring: [DX - 4, DZ + 4], mason: [21, -14] };
  };
  const npcs = [
    { id: 'v_gonta', name: 'Quarry Boss Gonta', at: [8, -23.6], face: -Math.PI / 2, ap: { body: 'male', build: 'heavy', hairstyle: 'short', hair: '#3a2a1a', eyes: '#2b2b33', outfit: '#8a5a2a', armor: 'flak', headband: 'bandana', village: 'stone' }, lines: ['Rock does not move unless you make it.', 'Need a pickaxe? I have a hundred.'] },
    { id: 'v_ishiko', name: 'Mason Ishiko', at: [20.4, -15], face: -Math.PI / 2, ap: { body: 'female', build: 'broad', hairstyle: 'short', hair: '#5a4a3a', eyes: '#3a2a1a', outfit: '#5b4a3c', acc: 'pouch', headband: 'arm', village: 'stone' }, lines: ['Every wall in this village has my chisel marks.', 'Bring me iron and I will make something that lasts.'] },
    { id: 'v_moe', name: 'Herbalist Moe', at: [-8, -23.6], face: Math.PI / 2, ap: { body: 'female', hairstyle: 'ponytail', hair: '#e9e9f0', eyes: '#3a5a2a', outfit: '#5a7a3a', acc: 'scarf', headband: 'none', village: 'stone' }, lines: ['Mountain tea fixes most things. The rest, it makes easier.', 'Earthroot grows where nothing else will.'] },
    { id: 'v_taro', name: 'Bridge Warden Taro', at: [4.5, -27.5], face: Math.PI, ap: { body: 'male', hairstyle: 'spiky', hair: '#2a2a2a', eyes: '#2b2b33', outfit: '#6a5a4a', armor: 'flak', headband: 'forehead', village: 'stone' }, lines: ['I check every rope, every morning. Twice.', 'Welcome to the Stone. Watch your step on the bridges.'] },
  ];
  const kage = { id: 'v_sekka', kage: true, name: 'Tsuchikage Sekka Iwakura', title: 'Tsuchikage', at: [3, 14.6], face: Math.PI, scale: 1.1, pronoun: 'her', where: 'in front of the Tsuchikage tower, north of the plaza',
    ap: { body: 'female', build: 'broad', height: 1.1, hairstyle: 'swept', hair: '#3a2a1a', eyes: '#6a4a2a', outfit: '#5b4a3c', cloak: 'kage', headband: 'none', face: 'strong', village: 'stone' },
    bio: 'The current Tsuchikage. Tall, stern and impossible to move. Earth style.', lines: ['Stand firm. Everything else follows.', 'The mountain does not hurry. Neither do I.'],
    spar: { lv: 18, hp: 10, dmg: 1.3 }, sparAsk: ['You wish to test the Tsuchikage.', 'Very well. We stop when one of us is down to a quarter of their strength.'], sparStart: 'Move me, if you can.', sparWin: 'You moved the mountain. The Stone stands taller today.', sparLose: 'The mountain stays. Return when you are heavier.' };
  const shops = {
    outfit: { name: 'Quarry Outfitters', short: 'Outfitters', keeper: 'v_gonta', where: 'the outfitters stall on the gate road', line: 'Tools for the quarry. Armor for the rest.', stock: [{ item: 'v_pickaxe', qty: 1, price: 200 }, { item: 'v_stonepill', qty: 1, price: 150 }, { item: 'g3_greave', qty: 1, price: 650 }] },
    herbs: { name: 'Moe\u2019s Mountain Herbs', short: 'Herbs', keeper: 'v_moe', where: 'the herb stall on the gate road', line: 'Picked on the cliffs this morning.', stock: [{ item: 'v_tea', qty: 1, price: 45 }, { item: 'v_root', qty: 1, price: 90 }] },
  };
  const quests = [
    { id: 'stone_q1', name: 'Welcome to the Stone', giver: 'v_taro', desc: 'Bridge Warden Taro walks newcomers through the Hidden Stone: the herbalist, the quarry boss and the Great Rock Gate.',
      offer: ['New to the mountain? Then you need the tour. Stay close.'],
      steps: [{ t: 'talk', npc: 'v_moe', say: ['Taro sent you? Here, smell this. Mountain tea. You will need it.'] },
        { t: 'talk', npc: 'v_gonta', say: ['Gonta. I run the quarry. If it is rock, it is mine.'] },
        { t: 'visit', at: 'gate', place: 'the Great Rock Gate on the gate road' },
        { t: 'talk', npc: 'v_sekka', say: ['You have stood under the Rock Gate. Its guardians have seen you.', 'Welcome to the Hidden Stone.'] }],
      reward: { ryo: 300, xp: 600, items: { v_tea: 2 } } },
    { id: 'stone_q2', name: 'The Quarry Trouble', giver: 'v_gonta', req: ['stone_q1'], minLevel: 3, desc: 'Bandits raided the Iron Quarry and caused a cave-in. Drive them off, then dig out the trapped miners.',
      offer: ['Bandits in my quarry and miners stuck under rock. I need help, fast.'],
      steps: [{ t: 'waves', at: 'arena', place: 'the Iron Quarry', waves: [3, 4, 4], lv: [4, 6, 7], foe: { name: 'Quarry Bandit', kind: 'v_qbandit', color: '#ffb070', hp: 0.9 } },
        { t: 'pickup', n: 3, what: 'Dig out the trapped miners in the Iron Quarry', label: 'Dig out a trapped miner', pts: [[DX - 6, DZ - 15], [DX + 4, DZ + 17], [DX + 19, DZ + 2]] },
        { t: 'talk', npc: 'v_gonta', say: ['Everyone is out and the bandits are gone. Take this pickaxe, you earned it.'] }],
      reward: { ryo: 250, xp: 2400, items: { v_pickaxe: 1 } } },
    { id: 'stone_q3', name: 'Ishiko\u2019s Masterwork', giver: 'v_ishiko', req: ['stone_q1'], minLevel: 5, desc: 'Ishiko can make a Wayfarer Staff: mine 5 Iron Ore in the quarry (pickaxe needed) and bring 2 Earthroot from Moe.',
      offer: ['I have been planning a staff for years. Bring me the iron and the root.'],
      steps: [{ t: 'collect', npc: 'v_ishiko', item: 'v_ironore', n: 5, say: ['Good iron. Real quarry iron.'] },
        { t: 'collect', npc: 'v_ishiko', item: 'v_root', n: 2, say: ['Earthroot for the handle. It never cracks.'] },
        { t: 'talk', npc: 'v_ishiko', say: ['The Wayfarer Staff. Swing it and the ground answers.'] }],
      reward: { xp: 1350, items: { g3_staff: 1 } } },
    { id: 'stone_q4', name: 'Trial of the Tsuchikage', giver: 'v_sekka', req: ['stone_q1', 'stone_q2', 'stone_q3'], reqRank: 'Jonin', desc: 'Tsuchikage Sekka tests the Stone\u2019s strongest: hold the Iron Quarry against four waves, then spar with the Tsuchikage herself.',
      offer: ['The whole mountain knows your name now. Show me why.'],
      steps: [{ t: 'waves', at: 'arena', place: 'the Iron Quarry', waves: [3, 4, 4, 5], lv: [12, 13, 15, 16], foe: { name: 'Stone Guard', color: '#ffb070', hp: 1.3, dmg: 1.2, ap: { body: 'male', build: 'broad', hairstyle: 'short', hair: '#2a2a2a', eyes: '#2b2b33', outfit: '#5b4a3c', armor: 'flak', headband: 'forehead', village: 'stone' } } },
        { t: 'spar' }, { t: 'talk', npc: 'v_sekka', say: ['You passed. Wear the plate. The mountain will remember.'] }],
      reward: { ryo: 1000, xp: 6000, items: { g3_sgplate: 1 } } },
  ];
  const foes = [[-12, 12], [11, 10], [-15, -10], [16, 0], [2, -16]].map(([x, z], i) => ({ kind: 'v_qbandit', name: 'Quarry Bandit', at: [DX + x, DZ + z], lv: 5 + (i % 3), hp: 0.9, color: '#ffb070', respawn: 40 }));
  const elites = [{ kind: 'v_golem', name: 'Stone Golem', at: [DX - 3, DZ + 3], lv: 15, hp: 5, dmg: 1.4, speed: 0.75, elite: true, respawn: 200, ap: { body: 'male', build: 'heavy', height: 1.2, hairstyle: 'none', hair: '#8d7b66', eyes: '#ff7a2a', outfit: '#8d7b66', armor: 'flak', headband: 'none', village: 'stone' }, scale: 1.55 }];
  return { id: 'stone', kanji: '土', tagline: 'Mountain fortress of the Earth country · brown stone, ochre and ember-lit forges', landmark: 'The Great Rock Gate', districts: [{ name: 'Iron Quarry', at: [DX, DZ] }],
    build, npcs, kage, shops, quests, foes, elites, courses: { quarry: { name: 'Quarry Climb', time: 50, pts: [[DX + 20, DZ + 1], [DX + 9, DZ + 12], [DX - 6, DZ + 19], [DX - 19, DZ + 4], [DX - 13, DZ - 14], [DX + 2, DZ - 19], [DX + 18, DZ - 4], [DX + 20, DZ + 1]], ow: { 0: [DX + 23.9, DZ - 2.9], 4: [DX - 13.5, DZ - 14], 5: [DX + 2.6, DZ - 16.1], 6: [DX + 14.8, DZ - 7.2], 7: [DX + 23.9, DZ - 2.9] } } },
    inter: [{ at: [9.6, -20], r: 2.2, label: 'Browse Quarry Outfitters', shop: 'outfit' }, { at: [-9.6, -20], r: 2.2, label: 'Browse Moe\u2019s herbs', shop: 'herbs' },
      ...VEINS.map(([x, z], i) => ({ at: [x + 1.6, z], r: 2.4, label: 'Mine the ore vein', fn: mine(i) }))] };
}

// 1.2 Hidden Leaf: the forest village. Market street on the gate road, the Academy, Leaf Hospital, the Armory, Haruka Ramen,
// big canopy trees, a lookout deck under the Guardian Cliff, and the Leaf Training Fields out a new west gate. Original designs, built in code.
export default function leaf(K, D) {
  const DX = D.LOC.district[0], DZ = D.LOC.district[1];
  const C = { wall: 0xf3dcb8, roof: 0xd9532c, trim: 0x8a4b2a, wood: 0xb07a46, dark: 0x6b4a2a, leaf: 0x3f9a46, leaf2: 0x2f7d38, red: 0xc8402a, cream: 0xfff3dc, green: 0x4f6b3a };
  const build = (K, ctx) => { const vg = ctx.vg;
    // --- Academy (west of the plaza) ---
    const OWL = DZ !== 0, AZ = OWL ? -11 : -5; // v1.121 MAP FIX (rg) HOOK: setback, in the open world the Academy steps back 6 m off the Plaza West paving (it overhung it)
    if (!OWL) { ctx.clearAt(-24, AZ, 10); K.building(vg, { x: -24, z: AZ, w: 10, d: 6.5, h: 6.4, floors: 2, rot: Math.PI / 2, roof: 'hip', wall: C.wall, roofC: C.roof, trim: C.trim, sign: 'ACADEMY', signBg: '#7a1c1c' }); } // v1.120.12: in the open world the big Academy stands on Hokage Avenue (bd/)
    K.ring(vg, OWL ? -14.5 : -15.5, OWL ? -16.5 : -5, 3.2, 0xd8c7a0, C.dark); for (const z of OWL ? [-15.5, -6.8] : [-9, -1]) K.tree(vg, OWL ? -19 : -18.5, z, 0.7, C.leaf, C.dark);
    // --- Leaf Hospital (east) ---
    if (!OWL) { ctx.clearAt(25, -19, 9); const hs = K.building(vg, { x: 25, z: -19, w: 9, d: 6, h: 5.4, floors: 2, rot: -Math.PI / 2, roof: 'flat', wall: 0xf6f3ee, roofC: 0x5a8a5a, trim: 0x8a8a8a, sign: 'HOSPITAL', signBg: '#2a5a3a' }); // v1.120.12: the big Hospital is on Hokage Avenue
    K.mesh(K.B(0.25, 1.1, 0.1), K.mat(0xd83030, { emissive: 0x401010 }), hs, 0, 4.7, 3.08); K.mesh(K.B(1.1, 0.25, 0.1), K.mat(0xd83030, { emissive: 0x401010 }), hs, 0, 4.7, 3.08); } // v1.120.20d: crosses stay inside the !OWL block (hs is block-scoped)
    // --- Leaf Armory (south-west, faces the plaza) ---
    const ARZ = OWL ? -23 : -21; if (!OWL) { ctx.clearAt(-21, ARZ, 8); K.building(vg, { x: -21, z: ARZ, w: 6.5, d: 5, h: 4.2, rot: Math.PI / 4, roof: 'gable', wall: 0xd8c3a0, roofC: 0x5a3a2a, trim: C.trim, sign: 'ARMORY', signBg: '#3a2a20' }); } /* v1.120.12: in the open world the big Armory is on Hokage Avenue */
    if (!OWL) { const anv = K.G(vg, -17.6, ARZ + 3.4, Math.PI / 4); K.mesh(K.B(0.9, 0.45, 0.5), 0x3a3a40, anv, 0, 0.75); K.mesh(K.B(0.5, 0.5, 0.4), 0x2a2a30, anv, 0, 0.25); K.mesh(K.Cy(0.3, 0.35, 0.8, 10), 0x6b4a2a, anv, 1.1, 0.4, 0); K.col(-17.6, ARZ + 3.4, 0.8); }
    // --- Market street along the gate road (stalls, lanterns, banners) ---
    const stalls = [[-6.8, -19, Math.PI / 2, 0xc8402a, 'TEA'], [6.8, -19, -Math.PI / 2, 0x3a7a3a, 'FRUIT'], [-6.8, -27, Math.PI / 2, 0xd9a03a, 'SCROLLS'], [6.8, -27, -Math.PI / 2, 0x7a3a8a, 'MASKS']];
    for (const [x, z, r, a, t] of stalls) { ctx.clearAt(x, z, 4.2); K.stall(vg, x, z, r, { awn: a, text: t, bg: '#3a2418' }); }
    for (const z of [-15, -23, -31]) for (const sx of [-4.2, 4.2]) K.lantern(vg, sx, z, 0xff7a3a);
    for (const z of [-17, -25, -33]) { K.banner(vg, -4.6, z, C.red, Math.PI / 2, 3.6); K.banner(vg, 4.6, z, 0x3f9a46, -Math.PI / 2, 3.6); }
    if (DZ === 0) K.path(vg, [[0, -12], [0, -37]], 3.4, 0xc9a46b); // v1.121 MAP FIX (rg) HOOK: open world paves it in stone (ow/v_leaf.js)
    // --- canopy trees around the plaza ---
    for (const [x, z, s] of [[-13, 11, 1.25], [15.5, 15, 1.2], [-16, -12.5, 1], [16.5, -6, 0.9]]) K.tree(vg, x, z, s, C.leaf, C.dark);
    // --- lookout deck under the Guardian Cliff (out the north gate) ---
    const dk = K.G(vg, -14, 47); if (D.addBoxCollider) D.addBoxCollider(-14, 47, 3.6, 2.35, 0); /* v1.118.3: you walked through the deck + its posts at chest height */ K.mesh(K.B(7, 0.35, 4.5), C.wood, dk, 0, 1.4); for (const [x, z] of [[-3.2, -2], [3.2, -2], [-3.2, 2], [3.2, 2]]) K.mesh(K.Cy(0.14, 0.16, 1.4, 6), C.dark, dk, x, 0.7, z);
    for (const [x, z, w, d] of [[0, 2.15, 7, 0.1], [-3.45, 0, 0.1, 4.4], [3.45, 0, 0.1, 4.4]]) K.mesh(K.B(w, 0.9, d), C.dark, dk, x, 2.0, z);
    const sc = K.G(dk, 1.8, 1.4, 0.4, 1.55); K.mesh(K.Cy(0.05, 0.05, 1.1, 6), 0x2a2a30, sc, 0, 0.55); const tube = K.mesh(K.Cy(0.08, 0.12, 0.9, 8), 0xc9a45a, sc, 0, 1.15, 0.2); tube.rotation.x = 1.2;
    K.sign(dk, 'LOOKOUT', 0, 2.9, -2.3, Math.PI, { sw: 2.2, sh: 0.55 }); if (DZ === 0) K.path(vg, [[0, 38], [0, 42], [-10, 46]], 2.2, 0xc9a46b); // v1.121 MAP FIX (rg) HOOK: the office plaza covers it
    // --- west gate + road to the Training Fields ---
    ctx.wallGap(-Math.PI / 2, 0.13); const gt = K.G(vg, -38, 0, Math.PI / 2, 0); for (const sx of OWL ? [-5, 5] : [-4.3, 4.3]) { K.mesh(K.B(1, 6, 1), C.trim, gt, sx, 3); K.col(-38, sx, 0.8); } /* v1.121 MAP FIX (rg) HOOK: posts off the paving */
    K.mesh(K.B(11, 0.8, 1.4), C.roof, gt, 0, 6.2); K.mesh(K.B(9, 0.4, 0.8), C.trim, gt, 0, 5.2); K.sign(gt, 'TRAINING FIELDS', 0, 4.65, 0.75, 0, { sw: 4, sh: 0.7 }); K.sign(gt, 'TRAINING FIELDS', 0, 4.65, -0.75, Math.PI, { sw: 4, sh: 0.7 });
    if (DZ === 0) K.path(vg, [[-37, 0], [-50, 0], [DX + 22, DZ]], 3, 0xc9a46b); // v1.121 MAP FIX (rg) HOOK: in the open world the yard sits beside Hokage Avenue (its stone street is drawn by ow/roads.js)
    // --- Leaf Training Fields district ---
    const f = K.G(vg, DX, DZ, 0, K.H(DX, DZ)); K.mesh(K.Cy(24, 24, 0.08, 40), 0x8fcf6a, f, 0, 0.04);
    for (const [x, z] of [[-9, -9], [9, -9], [0, 10]]) K.ring(f, x, z, 3.6, 0xd8c7a0, C.dark);
    for (let i = 0; i < 6; i++) { const lg = K.mesh(K.Cy(0.35, 0.35, 5, 8), C.wood, f, -16 + i * 1.6, 0.35 + (i % 2) * 0.25, 2 - i * 1.3); lg.rotation.z = Math.PI / 2; lg.rotation.y = 0.4; }
    for (let i = 0; i < 5; i++) { const t = K.G(f, 14, -10 + i * 4, -Math.PI / 2, 0); K.mesh(K.Cy(0.08, 0.08, 1.5, 6), C.dark, t, 0, 0.75); K.mesh(K.Cy(0.55, 0.55, 0.12, 16), C.cream, t, 0, 1.6).rotation.x = Math.PI / 2; K.mesh(K.Cy(0.3, 0.3, 0.13, 14), C.red, t, 0, 1.6).rotation.x = Math.PI / 2; K.col(DX + 14, DZ - 10 + i * 4, 0.4); }
    for (const [x, z] of [[-20, -16], [20, 16], [-22, 14], [18, -18], [0, -21]]) K.tree(vg, DX + x, DZ + z, 1.1, C.leaf2, C.dark, 'pine');
    if (DZ === 0) { K.fence(vg, [[DX + 24, DZ - 6], [DX + 24, DZ - 22], [DX - 24, DZ - 22], [DX - 24, DZ + 22], [DX + 24, DZ + 22], [DX + 24, DZ + 6]], C.dark);
      K.banner(vg, DX + 23, DZ + 5, C.red, -Math.PI / 2); K.banner(vg, DX + 23, DZ - 5, C.red, -Math.PI / 2); }
    else { // v1.121 MAP FIX (rg) HOOK: open world: its own fenced yard beside Hokage Avenue, the gate opens onto the street (north side)
      K.fence(vg, [[DX - 6, DZ - 22], [DX - 24, DZ - 22], [DX - 24, DZ + 22], [DX + 24, DZ + 22], [DX + 24, DZ - 22], [DX + 6, DZ - 22]], C.dark);
      K.banner(vg, DX - 5, DZ - 21, C.red, 0); K.banner(vg, DX + 5, DZ - 21, C.red, 0); }
    return { lookout: [-14, 46], fields: [DX, DZ], ring: [DX, DZ + 10], academy: OWL ? [-74, -14] : [-18, -5] };
  };
  const npcs = [
    { id: 'v_kaede', name: 'Instructor Kaede', at: DZ !== 0 ? [-68.5, -14.6] : [-17, -2.5], /* v1.120.12: beside the big Academy door */ /* v1.121 MAP FIX (rg) HOOK: by the Academy door after its setback */ ap: { body: 'female', hairstyle: 'ponytail', hair: '#2a1c14', eyes: '#3a2a1a', outfit: '#3d5a3a', armor: 'flak', headband: 'forehead', village: 'leaf' }, lines: ['The Academy never closes. Someone always needs to learn a hand sign.', 'If you have a minute, I could use a sharp genin.'] },
    { id: 'v_tamotsu', name: 'Chef Tamotsu', at: [14.6, -9], face: -Math.PI / 2, ap: { body: 'male', build: 'heavy', hairstyle: 'short', hair: '#e9e9f0', eyes: '#2b2b33', outfit: '#f4efe6', acc: 'scarf', headband: 'bandana', village: 'leaf' }, lines: ['Sit, sit. Nobody fights well on an empty stomach.', 'Broth has been going since sunrise.'] },
    { id: 'v_hiroshi', name: 'Smith Hiroshi', at: DZ !== 0 ? [-135.5, -16] : [-17, -15.5], /* v1.120.12: at the big Armory */ ap: { body: 'male', build: 'broad', hairstyle: 'swept', hair: '#1b1b22', eyes: '#2b2b33', outfit: '#4a3a2a', acc: 'pouch', headband: 'arm', village: 'leaf' }, lines: ['Rogue steel is junk until you heat it right.', 'Bring me scrap and I can make something worth carrying.'] },
    { id: 'v_sota', name: 'Gatekeeper Sota', at: [4.5, -33], ap: { body: 'male', hairstyle: 'spiky', hair: '#6a4a2a', eyes: '#2b2b33', outfit: '#2e4a2e', armor: 'flak', headband: 'forehead', village: 'leaf' }, lines: ['Welcome to the Hidden Leaf. Sign the book, mind the dogs.', 'New faces always get lost. Want the tour?'] },
  ];
  const kage = { id: 'v_enju', kage: true, name: 'Hokage Enju Haruto', title: 'Hokage', at: D.LOC.tower[1] === 24 ? [4.5, 17.2] : [4.5, D.LOC.tower[1] - 13.2], /* v1.121 MAP FIX (rg) HOOK: at the bigger office's door */ face: Math.PI, scale: 1.08, pronoun: 'him', where: D.LOC.tower[1] === 24 ? 'in front of the Hokage tower, north of the plaza' : 'at the door of the Hokage office, at the head of the main street',
    ap: { body: 'male', build: 'broad', height: 1.08, hairstyle: 'swept', hair: '#c9c2b4', eyes: '#3a2a1a', outfit: '#7a1c1c', cloak: 'kage', headband: 'none', face: 'strong', village: 'leaf' },
    bio: 'The current Hokage. Calm, patient and terrifying when he has to be. Fire style.', lines: ['The Leaf is only as strong as the people who walk its streets.', 'Every shinobi here has my door open. Within reason.'],
    spar: { lv: 18, hp: 9, dmg: 1.3 }, sparAsk: ['So you want to test yourself against the Hokage.', 'Right here, then. We stop when one of us is down to a quarter of their strength.'], sparStart: 'Do not hold back. I will not.', sparWin: 'Good. Very good. The Leaf is in safe hands.', sparLose: 'Not yet. Eat something, then come back.' };
  const shops = {
    ramen: { name: 'Haruka Ramen', short: 'Ramen', keeper: 'v_tamotsu', where: 'the ramen stand on the plaza', line: 'Best broth in the five nations. Ask anyone.', stock: [{ item: 'v_ramen', qty: 1, price: 45 }, { item: 'v_ramen2', qty: 1, price: 140 }] },
    armory: { name: 'Leaf Armory', short: 'Armory', keeper: 'v_hiroshi', where: DZ !== 0 ? 'on Hokage Avenue, by Market Cross' : 'south-west of the plaza', line: 'Steel, seals and headbands. Built to last.', stock: [{ item: 'v_tag', qty: 3, price: 60 }, { item: 'g3_jade', qty: 1, price: 450 }, { item: 'shuriken', qty: 20, price: 45 }] },
  };
  const quests = [
    { id: 'leaf_q1', name: 'First Day in the Leaf', giver: 'v_sota', desc: 'Gatekeeper Sota gives every newcomer the tour: meet the people who keep the Leaf running, then report to the Hokage.',
      offer: ['New here? Or just never had the proper tour? Either way, I will set you up.'],
      steps: [{ t: 'talk', npc: 'v_kaede', say: ['Sota sent you? Good. The Academy is where every Leaf shinobi starts.', 'Come back when you have a minute. I always need help.'] },
        { t: 'talk', npc: 'v_tamotsu', say: ['A new face! First bowl is on the house, kid.', 'Well, not literally. But I will remember you.'] },
        { t: 'talk', npc: 'v_hiroshi', say: ['Hiroshi. I make the steel. You break it. That is the deal.'] },
        { t: 'visit', at: 'lookout', place: 'the lookout under the Guardian Cliff (north gate)' },
        { t: 'talk', npc: 'v_enju', say: ['So you have seen the village from above. Now you know what you are protecting.', 'Welcome to the Hidden Leaf.'] }],
      reward: { ryo: 300, xp: 600, items: { v_ramen: 2 } } },
    { id: 'leaf_q2', name: 'The Academy Exam Helper', giver: 'v_kaede', req: ['leaf_q1'], minLevel: 3, desc: 'Kaede needs a helper for this year\u2019s Academy exam: test the course, find the practice shuriken the students lost, and clear out the bullies.',
      offer: ['Exam week. I need someone who can run the course and keep the students out of trouble.'],
      steps: [{ t: 'course', course: 'fields' },
        { t: 'pickup', n: 5, what: 'Find the lost practice shuriken in the Training Fields', label: 'Pick up practice shuriken', pts: [[DX - 17, DZ + 6], [DX + 6, DZ - 17], [DX + 18, DZ + 12], [DX - 6, DZ + 18], [DX - 19, DZ - 12]] },
        { t: 'waves', at: 'fields', place: 'the Training Fields', waves: [3, 4], lv: [4, 6], foe: { name: 'Academy Dropout', color: '#ffc08a', hp: 0.9 } },
        { t: 'talk', npc: 'v_kaede', say: ['You did all of that? Then you have earned these. Use them well.'] }],
      reward: { ryo: 250, xp: 1800, items: { v_tag: 5 } } },
    { id: 'leaf_q3', name: 'Hiroshi\u2019s Steel', giver: 'v_hiroshi', req: ['leaf_q1'], minLevel: 5, desc: 'Hiroshi can forge a real blade if you bring the steel: rogue scrap and one Chakra Ore (Kurogane and crafting drop it).',
      offer: ['Want a blade nobody else has? Bring me the steel and I will forge it.'],
      steps: [{ t: 'collect', npc: 'v_hiroshi', item: 'scrap', n: 20, say: ['That is a good pile of scrap. Now the hard part.'] },
        { t: 'collect', npc: 'v_hiroshi', item: 'chakraore', n: 1, say: ['Chakra Ore. Now we are talking. Stand back.'] },
        { t: 'talk', npc: 'v_hiroshi', say: ['A dusk-steel katana. Light, sharp and stubborn, like you. Take it.'] }],
      reward: { xp: 1200, items: { g3_katana: 1 } } },
    { id: 'leaf_q4', name: 'Trial of the Hokage', giver: 'v_enju', req: ['leaf_q1', 'leaf_q2', 'leaf_q3'], reqRank: 'Jonin', desc: 'Hokage Enju tests the Leaf\u2019s strongest: hold the Training Fields against elite rogue squads, then spar with the Hokage himself.',
      offer: ['You have helped half the village by now. Let us see if you are ready for my trial.'],
      steps: [{ t: 'waves', at: 'fields', place: 'the Training Fields', waves: [3, 4, 5], lv: [12, 14, 16], foe: { name: 'Elite Rogue', color: '#ff8a7a', hp: 1.3, dmg: 1.2 } },
        { t: 'spar' }, { t: 'talk', npc: 'v_enju', say: ['You passed. Wear this hat so the whole village knows it.'] }],
      reward: { ryo: 1000, xp: 6000, items: { g3_sovhat: 1 } } },
  ];
  return { id: 'leaf', kanji: '葉', tagline: 'Forest village of the Fire country · warm wood, red roofs, old trees', landmark: 'The Guardian Cliff', districts: [{ name: 'Leaf Training Fields', at: [DX, DZ] }],
    build, npcs, kage, shops, quests, courses: { fields: { name: 'Training Fields Gauntlet', time: 45, pts: [[DX + 19, DZ + 2], [DX + 8, DZ - 4], [DX - 3, DZ - 15], [DX - 15, DZ - 6], [DX - 12, DZ + 8], [DX - 2, DZ + 17], [DX + 12, DZ + 12], [DX + 19, DZ + 2]] } },
    inter: [{ at: [11.6, -9], r: 2.8, label: 'Order at Haruka Ramen', shop: 'ramen' }, { at: [-17.6, -17.6], r: 2.2, label: 'Browse the Leaf Armory', shop: 'armory' }] };
}

// Jin-Woo questline data + procedural boss / general models (bundled into ck_jinwoo.js; lives in lib/ so build.mjs emits no chunk for it).
// Trae's spec (files/shinobi_clan_questlines_trae_nov10.md §4) with original nod-names: Crimson Knight Ignar, Ant Sovereign Veru, Grand Marshal Vellion.
// Every model below is plain three.js geometry + flat / additive materials. Nothing is copied from any show.
export const QL = [ // name, level, intro, objectives [id, text], boss info, rewards
  ['The Blood-Red Commander', 10, 'Gatewarden Ilsa Varn says a knight in red armour has been walking the west ruins at night. Somewhere south of the Hollow Gate a dungeon is hiding under the old stones.',
    [['found', 'Locate the hidden Shadow Dungeon'], ['enter', 'Enter the Red Knight\u2019s arena'], ['solo', 'Fight Ignar alone (soldiers stay outside)'], ['boss', 'Defeat Crimson Knight Ignar'], ['arise', 'Shadow Extraction: make Ignar arise']],
    'Crimson Knight Ignar · lunges, cleaves and crimson waves; at half health his Oath burns: faster, a blade storm and a parry stance (hit him from behind)',
    ['Ignar joins your army as a General (bound, never tradeable)', 'Ignar summon: Shadow Army (8) always calls him first · Crimson Rend dash', 'Boss shadows can be extracted from now on', 'Shadow Monarch progress +1 · +600 ryo · +1,000 XP']],
  ['The Ant Sovereign', 16, 'Fishermen stopped going near the lagoon north-west of the village. There is an island in it now, and something is digging under it.',
    [['found', 'Discover the abandoned Ant Island dungeon'], ['king', 'Defeat the Ant King'], ['p2', 'Fight Veru in his second phase'], ['boss', 'Defeat Veru'], ['arise', 'Arise Veru']],
    'The Ant King, then Ant Sovereign Veru · acid, burrowing and drones; when the King falls he molts into Veru: blinks behind you, claw flurries, venom clouds, and a dive from the sky below 40%',
    ['Veru joins your army as a General (bound)', 'Veru summon · Venom Burst that heals you a little', 'Shadow Monarch progress +1 · +1,200 ryo · +2,000 XP']],
  ['The Grand Marshal', 22, 'Far in the south-west woods lies a field where an old war never ended. The dead there still stand in rows, waiting for a commander.',
    [['found', 'Discover the ancient Shadow Monarch battlefield'], ['army', 'Complete the Shadow Army challenge (4 waves, 2 soldiers standing)'], ['boss', 'Defeat Grand Marshal Vellion (3 phases)'], ['arise', 'Arise Vellion']],
    'Grand Marshal Vellion · greatsword sweeps, a marching charge and a war banner; phase 2 calls a phantom legion that guards him; phase 3 Last Command rains judgment across the field',
    ['Vellion joins your army as a General (bound)', 'Grand Marshal: while Vellion is deployed your other shadows deal +8% and have +20% health', 'Shadow Monarch progress +1 · +2,000 ryo · +3,000 XP']],
  ['The True Shadow Monarch', 28, 'Return to the Hollow Gate with all three generals. The Kneeling Sovereign is waiting behind it, and behind her, the throne.',
    [['sum', 'Summon Ignar, Veru and Vellion together'], ['trial', 'Complete the Shadow Monarch mastery trial'], ['boss', 'Defeat the Monarch\u2019s final trial: Vaelith'], ['rite', 'Complete the awakening ritual at the Kneeling Knight']],
    'Vaelith, the Kneeling Sovereign · her decree turns a shadow on you (Exchange into it), Ash Crown pools, at half health 3 shades only your soldiers can hold, and a final Eclipse',
    ['FULL SHADOW MONARCH: Monarch Form (T) with Monarch\u2019s Domain', 'Ultimate: Monarch\u2019s Verdict (T again in Monarch Form)', 'Advanced Extraction (9 m, +10%, corpses last 12 s) · army 16 / deploy 5 (7 in form)', 'Enhanced summons (+15% shadow damage) · Title: Shadow Monarch · +5,000 ryo']],
];
// generals: hp / damage multipliers on top of the Elite class, colour, ks index for remote players
export const GEN = {
  ignar: { n: 'Ignar', full: 'Crimson Knight Ignar', hp: 1.05, dm: 0.85, col: 0xff2a3c, css: '#ff6070', ks: 5, l0: 12 },
  veru: { n: 'Veru', full: 'Ant Sovereign Veru', hp: 0.9, dm: 0.9, col: 0x6cffc0, css: '#7affc8', ks: 6, l0: 16 },
  vellion: { n: 'Vellion', full: 'Grand Marshal Vellion', hp: 1.25, dm: 0.8, col: 0xffc850, css: '#ffd880', ks: 7, l0: 20 },
};
export const GEN_IDS = ['ignar', 'veru', 'vellion'];
// ---------- model parts ----------
function M(T3, color) { return new T3.MeshBasicMaterial({ color }); }
function G(T3, color, op = 0.85) { return new T3.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: T3.AdditiveBlending, side: T3.DoubleSide }); }
export function mkParts(D) {
  const T3 = D.T3; const toon = D.toon;
  const mesh = (par, geo, mat, x = 0, y = 0, z = 0) => { const m = new T3.Mesh(geo, mat); m.position.set(x, y, z); par.add(m); return m; };
  const P = {};
  // a sword: blade along -y from the grip, so it follows the hand in every swing
  P.sword = (par, len, w, col, edge, guard = 0x3a2a2a) => { const g = new T3.Group(); g.position.set(0, -0.34, 0.06); par.add(g);
    mesh(g, new T3.CylinderGeometry(0.03, 0.035, 0.22, 6), toon(0x1a1418), 0, 0.06, 0); mesh(g, new T3.BoxGeometry(w * 3.2, 0.05, 0.08), toon(guard), 0, -0.06, 0);
    const b = mesh(g, new T3.BoxGeometry(w, len, 0.03), toon(col), 0, -0.08 - len / 2, 0); const e = mesh(g, new T3.BoxGeometry(w * 0.3, len * 0.96, 0.05), G(T3, edge, 0.9), 0, -0.08 - len / 2, 0); g.userData.edge = e; return g; };
  P.eyes = (par, col, y = 0.08, z = 0.24, size = 0.16, D0) => { for (const x of [-0.08, 0.08]) { const s = new T3.Sprite(new T3.SpriteMaterial({ map: D.softDot(), color: col, blending: T3.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(size); s.position.set(x, y, z); par.add(s); } };
  // ---- Crimson Knight Ignar: a red-lacquered knight with a swept crest and a tattered cape ----
  P.ignar = (m, big = 1) => { const p = m.parts || {}; const red = toon(0x8a1420), dark = toon(0x1c1216), trim = G(T3, 0xff3048, 0.8);
    if (p.torso) { mesh(p.torso, new T3.BoxGeometry(0.56, 0.52, 0.34), red, 0, 0.3, 0); mesh(p.torso, new T3.BoxGeometry(0.06, 0.46, 0.36), trim, 0, 0.3, 0.005);
      for (const s of [-1, 1]) { const pa = mesh(p.torso, new T3.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), red, s * 0.33, 0.52, 0); pa.scale.set(1.1, 0.8, 1); mesh(p.torso, new T3.TorusGeometry(0.16, 0.015, 4, 14), trim, s * 0.33, 0.52, 0).rotation.x = Math.PI / 2; }
      const cape = new T3.Group(); cape.position.set(0, 0.55, -0.2); p.torso.add(cape); const cm = new T3.MeshBasicMaterial({ color: 0x5a0a14, side: T3.DoubleSide });
      for (let i = 0; i < 4; i++) { const st = mesh(cape, new T3.PlaneGeometry(0.15, 1.05 - (i % 2) * 0.18), cm, -0.24 + i * 0.16, -0.52, -0.02 * i); st.rotation.x = 0.12; } m.ckCape = cape; }
    if (p.head) { const helm = mesh(p.head, new T3.CylinderGeometry(0.27, 0.29, 0.36, 10), dark, 0, 0.1, 0); helm.scale.z = 1.05; mesh(p.head, new T3.BoxGeometry(0.34, 0.035, 0.05), trim, 0, 0.08, 0.27);
      const crest = new T3.Group(); crest.position.set(0, 0.3, 0.02); p.head.add(crest); for (let i = 0; i < 6; i++) { const c = mesh(crest, new T3.ConeGeometry(0.04, 0.42, 4), G(T3, 0xff2038, 0.85), 0, 0.06, -i * 0.07); c.rotation.x = -1.1 - i * 0.08; } P.eyes(p.head, 0xff3040, 0.08, 0.28, 0.13); }
    if (p.armR) P.sword(p.armR.el, 1.15 * big, 0.08, 0x3a3038, 0xff3a50);
    if (p.armL) mesh(p.armL.el, new T3.BoxGeometry(0.16, 0.2, 0.18), red, 0, -0.2, 0); return m; };
  // ---- Ant King: a giant six-legged insect body (the humanoid is hidden under it) ----
  P.antBody = (root, s = 1) => { const g = new T3.Group(); g.scale.setScalar(s); root.add(g); const chit = toon(0x1c1822), chit2 = toon(0x2c2436), glow = G(T3, 0xb070ff, 0.9);
    const ab = mesh(g, new T3.SphereGeometry(0.75, 14, 10), chit, 0, 0.95, -1.05); ab.scale.set(1, 0.85, 1.35); for (let i = 0; i < 4; i++) mesh(g, new T3.TorusGeometry(0.62 - i * 0.04, 0.025, 4, 18), G(T3, 0x8040ff, 0.55), 0, 0.95, -0.6 - i * 0.3).scale.set(1.15, 0.95, 1);
    const th = mesh(g, new T3.SphereGeometry(0.42, 12, 8), chit2, 0, 1.0, 0); th.scale.set(1, 0.85, 1.25);
    const hd = new T3.Group(); hd.position.set(0, 1.15, 0.62); g.add(hd); const hm = mesh(hd, new T3.SphereGeometry(0.36, 12, 8), chit, 0, 0, 0); hm.scale.set(1.15, 0.9, 1);
    for (const sx of [-1, 1]) { const md = mesh(hd, new T3.ConeGeometry(0.07, 0.55, 5), chit2, sx * 0.16, -0.12, 0.38); md.rotation.set(1.6, 0, sx * 0.6); const an = mesh(hd, new T3.CylinderGeometry(0.012, 0.02, 0.8, 4), chit2, sx * 0.12, 0.38, 0.12); an.rotation.set(-0.6, 0, sx * 0.4);
      const ey = mesh(hd, new T3.SphereGeometry(0.08, 8, 6), glow, sx * 0.2, 0.08, 0.24); ey.scale.set(1, 1.3, 0.6); }
    for (let i = 0; i < 3; i++) { const sp = mesh(g, new T3.ConeGeometry(0.06, 0.4, 4), chit2, 0, 1.38, -0.2 - i * 0.28); sp.rotation.x = -0.4; }
    const legs = []; for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const hip = new T3.Group(); hip.position.set(sx * 0.32, 0.95, 0.3 - i * 0.32); g.add(hip); const up = mesh(hip, new T3.CylinderGeometry(0.05, 0.06, 0.8, 5), chit2, sx * 0.34, 0.12, 0); up.rotation.z = sx * -1.1;
      const kn = new T3.Group(); kn.position.set(sx * 0.68, 0.3, 0); hip.add(kn); const lo = mesh(kn, new T3.CylinderGeometry(0.025, 0.05, 1.15, 5), chit, sx * 0.14, -0.5, 0); lo.rotation.z = sx * 0.25; legs.push({ hip, i, sx }); }
    g.userData.legs = legs; g.userData.head = hd; return g; };
  P.antAnim = (g, t, spd) => { if (!g) return; const k = Math.min(1, spd / 4); for (const l of g.userData.legs) { const ph = t * 9 + l.i * 2.1 + (l.sx > 0 ? Math.PI : 0); l.hip.rotation.y = Math.sin(ph) * 0.45 * k; l.hip.rotation.z = Math.max(0, Math.cos(ph)) * 0.25 * k * l.sx; }
    g.userData.head.rotation.x = Math.sin(t * 3) * 0.08; };
  // ---- Ant Sovereign Veru: an upright insect warrior: carapace, mandible mask, antennae, four blade-wings, forearm claws ----
  P.veru = (m) => { const p = m.parts || {}; const chit = toon(0x14201a), chit2 = toon(0x22302a), glow = G(T3, 0x8cffd0, 0.85);
    if (p.torso) { mesh(p.torso, new T3.BoxGeometry(0.54, 0.5, 0.33), chit, 0, 0.32, 0); for (let i = 0; i < 3; i++) mesh(p.torso, new T3.BoxGeometry(0.5 - i * 0.06, 0.03, 0.35), glow, 0, 0.14 + i * 0.12, 0.003);
      const wings = new T3.Group(); wings.position.set(0, 0.48, -0.2); p.torso.add(wings); const wm = new T3.MeshBasicMaterial({ color: 0x9affd8, transparent: true, opacity: 0.32, side: T3.DoubleSide, depthWrite: false, blending: T3.AdditiveBlending }); const ws = [];
      for (const sx of [-1, 1]) for (const lo of [0, 1]) { const piv = new T3.Group(); piv.position.set(sx * 0.08, -lo * 0.18, 0); wings.add(piv); const w = mesh(piv, new T3.PlaneGeometry(1.05 - lo * 0.25, 0.26), wm, sx * (0.52 - lo * 0.1), 0, 0); w.rotation.z = sx * (0.35 + lo * 0.35); ws.push({ piv, sx, lo }); }
      m.ckWings = ws; }
    if (p.head) { const mask = mesh(p.head, new T3.SphereGeometry(0.27, 12, 8), chit2, 0, 0.06, 0.04); mask.scale.set(1, 1.1, 1.05);
      for (const sx of [-1, 1]) { const md = mesh(p.head, new T3.ConeGeometry(0.035, 0.26, 4), chit, sx * 0.09, -0.14, 0.24); md.rotation.set(1.9, 0, sx * -0.5); const an = mesh(p.head, new T3.CylinderGeometry(0.01, 0.016, 0.6, 4), chit, sx * 0.1, 0.42, 0.05); an.rotation.set(-0.5, 0, sx * 0.35);
        const ey = mesh(p.head, new T3.SphereGeometry(0.06, 8, 6), glow, sx * 0.11, 0.1, 0.24); ey.scale.set(1.1, 1.4, 0.5); } }
    for (const a of [p.armL, p.armR]) if (a) { const cl = mesh(a.el, new T3.ConeGeometry(0.05, 0.62, 4), toon(0x2a3a32), 0, -0.5, 0.08); cl.rotation.x = Math.PI + 0.25; mesh(a.el, new T3.BoxGeometry(0.15, 0.24, 0.16), chit, 0, -0.16, 0); }
    return m; };
  P.veruAnim = (m, t, k = 1) => { if (!m.ckWings) return; for (const w of m.ckWings) w.piv.rotation.y = w.sx * (Math.sin(t * 24 + w.lo) * 0.35 * k + 0.2); };
  // ---- Grand Marshal Vellion: a towering armoured marshal, horned helm, gold-edged plate, a greatsword taller than you ----
  P.vellion = (m, big = 1) => { const p = m.parts || {}; const plate = toon(0x16121e), plate2 = toon(0x262036), gold = new T3.MeshBasicMaterial({ color: 0xd8a840 }), gl = G(T3, 0xffc850, 0.85);
    if (p.torso) { mesh(p.torso, new T3.BoxGeometry(0.62, 0.56, 0.38), plate, 0, 0.3, 0); mesh(p.torso, new T3.BoxGeometry(0.64, 0.04, 0.4), gold, 0, 0.56, 0); mesh(p.torso, new T3.BoxGeometry(0.04, 0.5, 0.4), gold, 0, 0.3, 0.003);
      for (const s of [-1, 1]) { const pa = mesh(p.torso, new T3.BoxGeometry(0.26, 0.14, 0.34), plate2, s * 0.4, 0.58, 0); pa.rotation.z = s * -0.35; mesh(p.torso, new T3.BoxGeometry(0.27, 0.025, 0.35), gold, s * 0.42, 0.66, 0).rotation.z = s * -0.35; const sp = mesh(p.torso, new T3.ConeGeometry(0.04, 0.24, 4), plate2, s * 0.48, 0.74, 0); sp.rotation.z = s * -0.6; }
      const cape = new T3.Group(); cape.position.set(0, 0.56, -0.21); p.torso.add(cape); const cm = new T3.MeshBasicMaterial({ color: 0x241038, side: T3.DoubleSide }); const c = mesh(cape, new T3.PlaneGeometry(0.66, 1.3), cm, 0, -0.64, 0); c.rotation.x = 0.1; mesh(cape, new T3.PlaneGeometry(0.66, 0.05), gold, 0, -1.28, 0.06).rotation.x = 0.1; m.ckCape = cape; }
    if (p.head) { mesh(p.head, new T3.BoxGeometry(0.42, 0.42, 0.44), plate, 0, 0.08, 0); mesh(p.head, new T3.BoxGeometry(0.34, 0.04, 0.05), gl, 0, 0.1, 0.23);
      for (const s of [-1, 1]) { const h1 = mesh(p.head, new T3.ConeGeometry(0.06, 0.5, 6), plate2, s * 0.26, 0.38, -0.02); h1.rotation.z = s * -0.7; const h2 = mesh(p.head, new T3.ConeGeometry(0.03, 0.3, 5), gold, s * 0.42, 0.62, -0.02); h2.rotation.z = s * -0.15; } P.eyes(p.head, 0xffd060, 0.1, 0.25, 0.12); }
    if (p.armR) P.sword(p.armR.el, 2.0 * big, 0.17, 0x221c2a, 0xffc850, 0xb08830);
    for (const a of [p.armL, p.armR]) if (a) mesh(a.el, new T3.BoxGeometry(0.17, 0.26, 0.18), plate2, 0, -0.16, 0);
    return m; };
  P.capeAnim = (m, t, spd) => { if (m.ckCape) m.ckCape.rotation.x = 0.15 + Math.min(0.7, spd * 0.08) + Math.sin(t * 5) * 0.05; };
  return P;
}

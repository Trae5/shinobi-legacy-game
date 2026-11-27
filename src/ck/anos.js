// ANOS clan runtime (Mythical · Demon King, 1 in 1,000). Lazy chunk site/ck_anos.js, plugged into ck_core (src/ck/core.js).
// Design §2.3: Magic (the chakra bar renamed), Overflow, magic resistance, Venuzdor (dispel-tier sword), Magic Eyes of Destruction,
// Source Regeneration (an armed cheat-death with a 180 s cooldown, never permanent), Demon King Authority, the True Demon King form (T),
// and the 5-quest line The Demon King's Return (Trae's spec, Nov 10). All procedural.
import { mkKit } from './lib/kit2.js';
const CRIM = 0xe8233a, BLK = 0x120406, GOLD = 0xffcf4a;
export function create(KC) {
  const K = mkKit(KC); const game = K.game, D = K.D; const { T3, S, PG, JUTSU_FX, sfx } = D; const V = K.V;
  const st = () => K.p().ck.anos; const aw = () => !!st().awake; const on = () => { const p = K.p(); return !!p && p.clan === 'anos'; };
  let site = null, vzT = 0, blade = null, eyesT = 0, eyesFx = null, tdkT = 0, tdkCd = 0, sever = false, halo = null, runes = null, regen = null, lastSpear = -99, prevHD = false, prevState = '', lawCd = 0, wasOn = false;
  let boss = null, pylons = [], pyT = 0, mirEyesT = 0, bolts = [];
  const snd = {
    choir() { [110, 165, 220, 277].forEach((f, i) => K.tone('sine', f, f * 1.005, 1.6, 0.05, i * 0.04)); K.noise(1.2, 400, 900, 0.6, 0.06, 'bandpass'); },
    glass() { K.tone('triangle', 2400, 2100, 0.12, 0.08); K.noise(0.25, 7000, 3000, 2, 0.15, 'highpass'); },
    rev() { K.tone('sine', 300, 900, 0.6, 0.12); K.noise(0.6, 600, 3000, 1, 0.12, 'bandpass'); },
    press() { K.tone('sine', 45, 28, 1.0, 0.5); K.noise(0.7, 300, 60, 0.6, 0.35, 'lowpass'); },
    sever() { K.tone('sawtooth', 900, 60, 0.5, 0.14); K.noise(0.35, 8000, 800, 2, 0.3, 'highpass'); },
  };
  const ovf = () => { const pl = K.pl(); return !!pl && (K.p().ck.anos.st || 0) >= 2 && pl.chakra > pl.maxChakra * 0.7; };
  const isBossy = K.isBossy;
  const techMul = () => (ovf() ? 1.15 : 1) * (tdkT > 0 ? 1.3 : 1);
  const dispel = (e) => { if (!e || e.dead) return; if (e.anLayers > 0) { e.anLayers--; K.dmgText(e.pos, `Law Barrier broken (${e.anLayers} left)`, 'crit'); snd.glass(); if (e.anLayerMesh) e.anLayerMesh.scale.setScalar(0.8 + e.anLayers * 0.15); return; }
    if (e.ckKind === 'pylon' && e.anShield) { e.anShield = false; K.dmgText(e.pos, 'Shield severed', 'crit'); snd.glass(); if (e.anSh) e.anSh.visible = false; return; }
    if (isBossy(e)) { e._anVz = (e._anVz || 0) + 1; if (e._anVz % 3) return; } KC.nullify(e, 0.6, 'venuz'); };
  // ---------- techniques ----------
  function mkBlade() { const g = new T3.Group(); const b = new T3.Mesh(new T3.BoxGeometry(0.07, 1.5, 0.16), new T3.MeshBasicMaterial({ color: BLK })); b.position.y = 0.85; g.add(b);
    const edge = new T3.Mesh(new T3.BoxGeometry(0.02, 1.5, 0.2), K.mat(CRIM, 0.9)); edge.position.y = 0.85; g.add(edge); g.userData.edge = edge;
    const guard = new T3.Mesh(new T3.BoxGeometry(0.42, 0.06, 0.1), new T3.MeshBasicMaterial({ color: 0x2a0a0e })); guard.position.y = 0.08; g.add(guard);
    const gem = K.glow(CRIM, 0.35, 0.9); gem.position.y = 0.08; g.add(gem); g.position.set(0.42, 0.95, 0.25); g.rotation.x = 0.5; return g; }
  function bladeOn(v) { const pl = K.pl(); if (!pl) return; if (v && !blade) { blade = mkBlade(); pl.model.root.add(blade); } if (!v && blade) { blade.parent && blade.parent.remove(blade); blade = null; } }
  Object.assign(JUTSU_FX, {
    an_venuz(g, pl) { vzT = 15; snd.choir(); const rift = new T3.Mesh(new T3.PlaneGeometry(0.5, 2.6), K.mat(CRIM, 0.9)); rift.position.set(pl.pos.x, pl.pos.y + 1.3, pl.pos.z); rift.lookAt(g.camera.position);
      g.fx.addMesh(rift, 0.6, (m, t) => { m.scale.x = 1 + t * 3; m.material.opacity = 0.9 * (1 - t / 0.6); }); KC.emitCk('kw', 'an_venuz'); if (tdkT > 0) pl.chakra = Math.min(pl.maxChakra, pl.chakra + 40); K.toast('🗡 Venuzdor drawn (15 s): light ×1.6, every hit dispels; heavy = Law Severance', 'good', true); },
    an_eyes(g, pl) { eyesT = 6; snd.glass(); const tg = K.cone(pl, 25, 0.55); for (const e of tg) { e.anEyesT = 6; e.anDisrupt = 1; K.dmgText(e.pos, 'Seen', 'crit'); if (e.ckKind === 'gharzul' && e.anLayers > 0) { e.anLayers--; K.dmgText(e.pos, `Law Barrier seen through (${e.anLayers} left)`, 'crit'); } }
      K.ring(pl.pos, CRIM, 0.5, 6, 0.5); if (!tg.length) K.toast('No one in your sight (25 m cone)', 'warn', true); },
    an_regen(g, pl) { regen = { t: 2, per: pl.maxHp * 0.3 / 2 }; pl.cool.an_regen = 180 * (tdkT > 0 ? 0.7 : 1); snd.rev(); K.puff(V(pl.pos.x, pl.pos.y + 1, pl.pos.z), GOLD, 24, { color2: BLK }); },
    an_authority(g, pl, jm) { snd.press(); g.shake(0.45); const c = pl.pos.clone(); const grp = new T3.Group(); grp.position.set(c.x, c.y + 7, c.z);
      for (let i = 0; i < 7; i++) { const r = new T3.Mesh(new T3.RingGeometry(1.2 + i * 1.1, 1.35 + i * 1.1, 48), K.mat(i % 2 ? GOLD : CRIM, 0.7)); r.rotation.x = -Math.PI / 2; grp.add(r); }
      g.fx.addMesh(grp, 0.9, (m, t) => { m.position.y = c.y + 7 * Math.max(0, 1 - t / 0.35) + 0.1; m.children.forEach((o, i) => { o.rotation.z += 0.02 * (i % 2 ? 1 : -1); o.material.opacity = 0.7 * (1 - Math.max(0, t - 0.35) / 0.55); }); });
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; const crack = new T3.Mesh(new T3.PlaneGeometry(0.14, 4.5), new T3.MeshBasicMaterial({ color: 0x220000, transparent: true, opacity: 0.85, side: T3.DoubleSide })); crack.rotation.set(-Math.PI / 2, 0, a); crack.position.set(c.x + Math.cos(a) * 2.4, D.groundAt(c.x, c.z) + 0.07, c.z + Math.sin(a) * 2.4); g.fx.addMesh(crack, 1.6, (m, t) => { m.material.opacity = 0.85 * (1 - t / 1.6); }); }
      setTimeout(() => { for (const e of K.near(c, 9, true)) { K.hit(e, { dmg: 110 * jm * techMul(), anTech: true, anAuth: true, launch: isBossy(e) ? 0 : 6, knock: 2 }); if (!e.dead) { e.anSlowT = 3; KC.nullify(e, 1, 'authority'); } } }, 320); },
  });
  function lawSeverance(pl) { if (lawCd > 0) return; lawCd = 2.5; snd.sever(); const f = pl.forward(); const jm = (pl.d.jutsuMul || 1) * techMul();
    const ln = new T3.Mesh(new T3.PlaneGeometry(0.08, 8), K.mat(CRIM, 1)); ln.rotation.set(-Math.PI / 2, 0, -Math.atan2(f.x, f.z)); ln.position.set(pl.pos.x + f.x * 4, pl.pos.y + 1.1, pl.pos.z + f.z * 4); game.fx.addMesh(ln, 0.5, (m, t) => { m.scale.x = 1 + t * 10; m.material.opacity = 1 - t / 0.5; });
    for (const e of line(pl, 8, 1.1)) { K.hit(e, { dmg: 100 * jm, anTech: true, anVz: true, knock: 6 }); dispel(e); KC.nullify(e, 1, 'venuz'); } }
  function line(pl, len, w) { const f = pl.forward(); return game.enemies.filter(e => { if (e.dead) return false; const dx = e.pos.x - pl.pos.x, dz = e.pos.z - pl.pos.z; const al = dx * f.x + dz * f.z; return al > 0 && al < len && Math.abs(dx * f.z - dz * f.x) < w + (e.radius || 0.5); }); }
  function severingLaw() { const pl = K.pl(); sever = false; snd.sever(); game.shake(0.6); const f = pl.forward(); const jm = (pl.d.jutsuMul || 1) * techMul();
    const ln = new T3.Mesh(new T3.BoxGeometry(0.3, 0.3, 30), K.mat(GOLD, 1)); ln.position.set(pl.pos.x + f.x * 15, pl.pos.y + 1.2, pl.pos.z + f.z * 15); ln.rotation.y = Math.atan2(f.x, f.z); game.fx.addMesh(ln, 0.7, (m, t) => { m.scale.x = m.scale.y = 1 + t * 4; m.material.opacity = 1 - t / 0.7; });
    for (const e of line(pl, 30, 1.5)) { if (e.anLayers) e.anLayers = 0; if (e.anShield) dispel(e); K.hit(e, { dmg: 180 * jm, anTech: true, anVz: true, ignoreBlock: true, knock: 10 }); } K.toast('⚖ Severing Law', 'good', true); }
  function tdk() { const pl = K.pl(), p = K.p(); if (!aw()) { K.toast('True Demon King unlocks when you finish Quest 5 · The Demon King Awakens', 'warn'); sfx.error(); return; }
    if (tdkT > 0) { if (sever) severingLaw(); else K.toast('Severing Law is spent for this form', 'warn', true); return; }
    if (tdkCd > 0 && !p.godmode) { K.toast(`True Demon King recharging (${Math.ceil(tdkCd)}s)`, 'warn', true); return; } if (pl.chakra < 45 && !p.godmode) { K.toast('Not enough Magic (45)', 'warn'); sfx.error(); return; }
    pl.chakra -= p.godmode ? 0 : 45; tdkT = 30; tdkCd = 100; sever = true; snd.choir(); snd.press(); game.shake(0.5); K.ring(pl.pos, GOLD, 0.5, 9, 1.2); KC.emitCk('form', 'an_tdk'); K.toast('👑 TRUE DEMON KING · +30% damage, resist 35%, Venuzdor free, T again = Severing Law (once)', 'good'); }
  function mkHalo() { const g = new T3.Group(); const r = new T3.Mesh(new T3.TorusGeometry(0.55, 0.035, 6, 40), K.mat(GOLD, 0.95)); r.position.y = 2.25; g.add(r); const r2 = new T3.Mesh(new T3.TorusGeometry(0.8, 0.02, 6, 40), K.mat(CRIM, 0.8)); r2.position.y = 2.25; g.add(r2); g.userData.r = [r, r2]; return g; }
  function mkRunes() { const g = new T3.Group(); for (let i = 0; i < 7; i++) { const r = new T3.Mesh(new T3.RingGeometry(0.1, 0.14, 16), K.mat(CRIM, 0.8)); r.userData.a = i / 7 * 6.283; g.add(r); } return g; }
  // ---------- the questline: The Demon King's Return (5 quests, Trae's spec Nov 10). st = quests done (0-5), r.q = the current quest's objectives ----------
  const RL = (x, z) => (D.rel ? D.rel('anos', x, z) : [x, z]); // 1.2 open world: the whole site group stands in the Throne of Ash (Red Mesa Badlands)
  const [SX, SZ] = RL(172, 20); // the Ancient Demon Temple (the Throne of Ash)
  const [TX, TZ] = RL(150, 20); // the seven trial sigils
  const [DX, DZ] = RL(160, -26); // the Ancient Destruction Shrine
  const [WX, WZ] = RL(150, 62); // the hidden sword shrine (appears after quest 3)
  const RECS = [
    ['Fragment I · The Black Throne', 'Before the villages there was a king who ruled from a throne of cooled ash. Every law the world made to bind him, he broke and remade.'],
    ['Fragment II · The Seven Rings', 'His authority came down as seven rings. Whatever stood under them knelt, whether it meant to or not.'],
    ['Fragment III · The Sword Without Law', 'He carried a black sword that cut effects instead of flesh. Barriers, blessings, curses: all of it parted.'],
    ['Fragment IV · The Eyes', 'He did not need to strike a caster. He looked at the technique, and it broke apart in their hands.'],
    ['Fragment V · The Seal', 'To end the war he let himself be sealed. "Wake me when the world forgets what I was," he said. The world forgot.'],
  ];
  const TRIALS = ['Pressure', 'The Eye', 'The Broken Law', 'Pressure', 'The Eye', 'The Broken Law', 'Pressure'];
  const AG = [['Ancient of Cinders', '#ff9a60', 'fire'], ['Ancient of Stone', '#d8c0a0', 'earth'], ['Ancient of Storms', '#a0c8ff', 'lightning']];
  const SEALS = ['Seal of Ruin', 'Seal of Unmaking', 'Seal of Silence', 'Seal of the End'];
  const QL = [ // name, level, intro, objectives (id, text), boss, rewards
    ['The Forgotten Demon King', 12, 'Keeper Mirelle Vos waits at the Ancient Demon Temple, far east past the river. Your blood is older than the villages. Prove it.',
      [['found', 'Locate the Ancient Demon Temple'], ['frags', 'Collect 5 lost Demon King fragments'], ['boss', 'Defeat the Temple Guardian']], 'Ashen Warden Korvath · slams, ash waves and a charge; calls ash wisps below half health',
      ['Demon King Bloodline (full passive)', 'Magic Eyes of Destruction (6)', '+800 ryo · +1,200 XP']],
    ['The Seven Trials', 16, 'Seven sigils west of the temple test the old magic in your blood. Then three Ancients come to judge you.',
      [['trials', 'Complete 7 magical trials'], ['ag', 'Defeat 3 Ancient Guardians'], ['surv', 'Survive the final magical challenge (45 s)']], 'The Ancients of Cinders, Stone and Storms · one at a time, each with its own element',
      ['Source Magic: +15% Magic and regen, Overflow (+15% above 70% Magic)', 'Demon King Authority (8)', '+1,500 ryo · +2,000 XP']],
    ['The Destruction of Reason', 20, 'South of the temple an older shrine was buried on purpose. Four seals hold what is inside.',
      [['found', 'Locate the Ancient Destruction Shrine'], ['seals', 'Collect 4 destruction seals'], ['boss', 'Defeat the Destruction Guardian']], 'Gharzul · Law Barriers that only Authority strips, a Calamity Cast your Eyes can break, falling ruin',
      ['Source Regeneration (7): survive one lethal hit', 'Destruction: Authority cancels casts and knocks up', '+2,000 ryo · +3,000 XP']],
    ['The Legendary Sword', 24, 'A shrine that was not there yesterday stands north of the temple. Something in it has been waiting for your hand.',
      [['found', 'Discover the hidden sword shrine'], ['altar', 'Activate the ancient sword altar (Magic 80%+)'], ['boss', 'Defeat the Void Guardian'], ['mast', 'Complete the sword\u2019s mastery trial']], 'Nhal the Hollow · blinks behind you, void orbs, a gravity pull; splits off void echoes below half',
      ['Venuzdor, the Reason-Breaker (bound, never tradeable)', 'Venuzdor (5): dispels on every hit, heavy = Law Severance', '+3,000 ryo · +4,000 XP']],
    ['The Demon King Awakens', 28, 'Return to the throne. Your own reflection, two thousand years old, is sitting on it.',
      [['boss', 'Challenge the Demon King\u2019s Echo'], ['ph', 'Survive 3 boss phases'], ['win', 'Defeat the final Demon King Trial']], 'The Demon King\u2019s Echo · phase 1 sword and eyes, phase 2 seven-ring Authority and barriers, phase 3 Severing lines and a revive only Venuzdor can stop',
      ['True Demon King form (T) + Severing Law ultimate', 'Full Source Magic, enhanced magic regeneration', 'Title: Demon King of Ash · +6,000 ryo']],
  ];
  const MIR = ['You came. The ash remembers your blood even if you don\u2019t.', 'Five fragments lie around the throne. Each one is a piece of who you were.', 'The Warden still guards this place. Let it test you.',
    'Seven sigils, west. Then the Ancients.', 'South, the old shrine. Break nothing you can\u2019t rebuild.', 'North. The sword is awake now. So are its keepers.', 'Your Echo is on the throne. Take it back.', 'Welcome back, Your Majesty.'];
  const qn = () => Math.min(5, K.stage('anos')); const Q = () => { const r = st(); if (!r.q || typeof r.q !== 'object') r.q = {}; return r.q; };
  const lvlOk = (n) => { const p = K.p(); return p.level >= n || p.godmode; };
  let trial = null, surv = null, sealFoe = null, chk = 1;
  function buildSite(scene) { if (site && site.parent) site.parent.remove(site); site = null; if (!scene || !on()) return; const g = new T3.Group(); g.name = 'ckAnosSite'; scene.add(g); site = g;
    const stone = D.toon(0x1a1416), stone2 = D.toon(0x2a1c1e); const y0 = D.groundAt(SX, SZ);
    const dais = new T3.Mesh(new T3.CylinderGeometry(7, 8, 0.8, 7), stone); dais.position.set(SX, y0 + 0.3, SZ); g.add(dais);
    const throne = new T3.Group(); throne.position.set(SX, y0 + 0.7, SZ); const seat = new T3.Mesh(new T3.BoxGeometry(2.2, 0.8, 1.8), stone2); seat.position.y = 0.4; throne.add(seat); const back = new T3.Mesh(new T3.BoxGeometry(2.2, 3.6, 0.4), stone2); back.position.set(0, 2.2, -0.8); throne.add(back);
    for (const s of [-1, 1]) { const sp = new T3.Mesh(new T3.ConeGeometry(0.22, 1.4, 5), stone); sp.position.set(s * 1.0, 4.6, -0.8); throne.add(sp); } g.add(throne); D.addCollider(SX, SZ - 0.5, 1.4);
    for (let i = 0; i < 9; i++) { if (i === 4) continue; const a = i / 9 * 6.283; const r = 15; const x = SX + Math.cos(a) * r, z = SZ + Math.sin(a) * r; const h = 3 + (i * 5 % 4) * 1.5; const w = new T3.Mesh(new T3.BoxGeometry(2.4, h, 1.1), i % 2 ? stone : stone2); w.position.set(x, D.groundAt(x, z) + h / 2, z); w.rotation.y = -a; g.add(w); D.addCollider(x, z, 1.2); }
    const sig = new T3.Group(); sig.position.set(SX, y0 + 9, SZ); const sw = new T3.Mesh(new T3.BoxGeometry(0.3, 4.2, 0.6), new T3.MeshBasicMaterial({ color: BLK })); sig.add(sw); const se = new T3.Mesh(new T3.BoxGeometry(0.06, 4.2, 0.7), K.mat(CRIM, 0.9)); sig.add(se);
    for (let i = 0; i < 3; i++) { const r = new T3.Mesh(new T3.TorusGeometry(1.2 + i * 0.5, 0.04, 6, 40), K.mat(i === 1 ? GOLD : CRIM, 0.7)); r.rotation.x = Math.PI / 2; r.position.y = -1.2 + i * 1.2; sig.add(r); } g.add(sig);
    const recs = RECS.map(([t, b], i) => { const a = i / 5 * 6.283 + 0.3; const x = SX + Math.cos(a) * 11, z = SZ + Math.sin(a) * 11; const tb = K.tablet(g, x, z, CRIM, 0x0e0a0c); return { ...tb, i, t, b }; });
    const mir = K.npc(g, SX - 4, SZ + 9, 'Keeper Mirelle Vos', { body: 'female', hairstyle: 'long', hair: '#e8e0e0', outfit: '#3a0a12' }, '#ffb0b8');
    // the seven trial sigils
    const sigs = TRIALS.map((n, i) => { const a = i / 7 * 6.283; const x = TX + Math.cos(a) * 8, z = TZ + Math.sin(a) * 8; const y = D.groundAt(x, z); const c = new T3.Mesh(new T3.RingGeometry(1.6, 2, 7), K.mat(i % 3 === 0 ? CRIM : i % 3 === 1 ? 0xff5a5a : GOLD, 0.75)); c.rotation.x = -Math.PI / 2; c.position.set(x, y + 0.08, z); g.add(c); return { x, z, i, n, c }; });
    const sc = new T3.Mesh(new T3.CircleGeometry(4, 7), K.mat(0x4a0010, 0.35)); sc.rotation.x = -Math.PI / 2; sc.position.set(TX, D.groundAt(TX, TZ) + 0.07, TZ); g.add(sc);
    // the destruction shrine: a cracked black ring of pillars around a sunken altar
    const dy = D.groundAt(DX, DZ); const dRing = new T3.Mesh(new T3.CylinderGeometry(6, 6.5, 0.5, 9), stone); dRing.position.set(DX, dy + 0.15, DZ); g.add(dRing);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.2; const x = DX + Math.cos(a) * 9, z = DZ + Math.sin(a) * 9; const h = 2 + (i % 3) * 1.8; const pl = new T3.Mesh(new T3.CylinderGeometry(0.5, 0.7, h, 6), stone2); pl.position.set(x, D.groundAt(x, z) + h / 2, z); pl.rotation.z = (i % 2 ? 0.12 : -0.1); g.add(pl); D.addCollider(x, z, 0.7); }
    const dAlt = new T3.Mesh(new T3.OctahedronGeometry(0.9, 0), new T3.MeshBasicMaterial({ color: 0x220008 })); dAlt.scale.y = 1.8; dAlt.position.set(DX, dy + 1.8, DZ); g.add(dAlt);
    const sealP = SEALS.map((n, i) => { const a = i / 4 * 6.283 + 0.8; const x = DX + Math.cos(a) * 5.5, z = DZ + Math.sin(a) * 5.5; const y = D.groundAt(x, z); const s = new T3.Mesh(new T3.CylinderGeometry(0.45, 0.6, 1.2, 6), D.toon(0x3a0a12)); s.position.set(x, y + 0.6, z); g.add(s);
      const gl = K.glow(CRIM, 1.2, 0.8); gl.position.set(x, y + 1.6, z); g.add(gl); return { x, z, i, n, s, gl }; });
    // the hidden sword shrine (only after quest 3)
    const wy = D.groundAt(WX, WZ); const wg = new T3.Group(); wg.position.set(WX, wy, WZ); g.add(wg);
    const step = new T3.Mesh(new T3.CylinderGeometry(4.5, 5, 0.6, 8), stone); step.position.y = 0.3; wg.add(step); const alt = new T3.Mesh(new T3.BoxGeometry(1.6, 1.1, 1), stone2); alt.position.y = 1.1; wg.add(alt);
    const arch = []; for (const s of [-1, 1]) { const p = new T3.Mesh(new T3.BoxGeometry(0.6, 5, 0.6), stone2); p.position.set(s * 3, 2.8, -2); wg.add(p); arch.push(p); } const lint = new T3.Mesh(new T3.BoxGeometry(7, 0.6, 0.8), stone2); lint.position.set(0, 5.4, -2); wg.add(lint);
    const swd = mkBlade(); swd.position.set(0, 1.7, 0); swd.rotation.set(Math.PI, 0, 0); swd.scale.setScalar(1.4); wg.add(swd); const wBeam = K.beacon(g, WX, WZ, CRIM, 26); wBeam.visible = false;
    if (qn() < 3) wg.visible = false; else D.addCollider(WX, WZ, 1.0);
    site.userData = { sig, recs, mir, sigs, sealP, dAlt, wg, swd, wBeam, beT: K.beacon(g, SX, SZ, CRIM, 22), beD: K.beacon(g, DX, DZ, 0xff2244, 18) }; }
  // ---------- trials (quest 2) ----------
  function startTrial(s) { const q = Q(); q.tr = q.tr || []; if (trial) return; const pl = K.pl(); trial = { s, n: s.n, t: s.n === 'Pressure' ? 10 : 30, foes: [] };
    if (s.n === 'Pressure') K.toast('⚖ Trial · Pressure: stay inside the sigil for 10 s. It drains your Magic and slows you.', 'warn');
    if (s.n === 'The Eye') { const e = K.foe({ at: V(s.x, 0, s.z + 4), name: 'Sigil Caster', color: '#ffb0b8', hp: 500, dmg: 10, level: 14, ckKind: 'caster' }); e.aggro = false; e.ckChannel = 'sigil'; e.ckChannelT = 6; e.ckGold = false; trial.foes.push(e);
      K.toast('👁 Trial · The Eye: the caster finishes in 6 s. Break it with Magic Eyes (6) or kill it first.', 'warn'); }
    if (s.n === 'The Broken Law') { for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; const e = K.foe({ at: V(s.x + Math.cos(a) * 4, 0, s.z + Math.sin(a) * 4), name: 'Law Wisp', color: '#ffe0a0', hp: 220, dmg: 6, level: 14, ckKind: 'wisp' }); e.anShield = true;
        const sh = new T3.Mesh(new T3.SphereGeometry(1.1, 14, 10), K.mat(GOLD, 0.3)); sh.position.y = 1.2; e.model.root.add(sh); e.anSh = sh; trial.foes.push(e); }
      K.toast('⛓ Trial · The Broken Law: 3 wisps in 30 s. Their shields drop only when your Magic Eyes see them.', 'warn'); }
    snd.glass(); }
  function trialTick(dt, pl) { if (!trial) return; const s = trial.s; trial.t -= dt;
    if (trial.n === 'Pressure') { const inside = K.near2(pl, s.x, s.z) < 2.2; if (!inside) { trial = null; K.toast('Pressure trial failed: you stepped out. Try again.', 'warn'); return; } pl.chakra = Math.max(0, pl.chakra - 4 * dt); if (trial.t <= 0) trialWin(s); return; }
    if (trial.n === 'The Eye') { const e = trial.foes[0]; if (!e || e.dead) { trialWin(s); return; } if (e.ckChannel) { e.ckChannelT -= dt; e.stunT = Math.max(e.stunT, 0.1); if (e.ckChannelT <= 0) { e.ckChannel = null; D.applyHit(game, pl, { from: e, dmg: pl.maxHp * 0.3, kind: 'jutsu', ignoreBlock: true }); K.flash(K.chest(pl), CRIM, 2.5); trialFail('the caster finished its spell'); return; } } else if (!e.dead) { K.kill(e); K.defeatFx(e, CRIM); trialWin(s); return; } }
    if (trial.n === 'The Broken Law') { for (const e of trial.foes) if (e.anShield && e.anEyesT > 0) { e.anShield = false; if (e.anSh) e.anSh.visible = false; K.dmgText(e.pos, 'Shield broken', 'crit'); } if (trial.foes.every(e => e.dead)) { trialWin(s); return; } }
    if (trial && trial.t <= 0) trialFail('time ran out'); }
  function trialWin(s) { const q = Q(); q.tr = q.tr || []; if (!q.tr.includes(s.i)) q.tr.push(s.i); for (const e of trial.foes) K.kill(e); trial = null; D.sfx.coin(); s.c.material.color.set(0x444444); K.toast(`📜 Trial ${q.tr.length}/7 complete: ${s.n}`, 'good'); autosave(); }
  function trialFail(why) { for (const e of trial.foes) K.kill(e); trial = null; K.toast(`Trial failed: ${why}. Step back on the sigil to retry.`, 'warn'); }
  function startSurvival() { surv = { t: 45, wave: 0, boltT: 1.5, armed: false }; K.toast('🜂 The final magical challenge: go to the trial ground and survive 45 s there. Don\u2019t leave it.', 'warn'); snd.press(); }
  function survTick(dt, pl) { if (!surv) return; if (pl.dead) { surv = null; return; } if (!surv.armed) { if (K.near2(pl, TX, TZ) < 10) { surv.armed = true; K.toast('🜂 Survive!', 'warn', true); } return; } surv.t -= dt; surv.boltT -= dt; if (K.near2(pl, TX, TZ) > 12) { surv = null; K.toast('You left the trial ground. Talk to Mirelle to try again.', 'warn'); return; }
    if (pl.dead) { surv = null; return; } if (surv.boltT <= 0) { surv.boltT = 1.3; const n = 2 + Math.floor((45 - surv.t) / 15); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = i ? 2 + Math.random() * 5 : 0; K.tele(V(pl.pos.x + Math.cos(a) * d, 0, pl.pos.z + Math.sin(a) * d), 1.8, CRIM, 1.0, (p) => D.applyHit(game, p, { dmg: 22, kind: 'jutsu', el: 'yin' })); } }
    const w = Math.floor((45 - surv.t) / 12); if (w > surv.wave) { surv.wave = w; for (let i = 0; i < 2; i++) { const a = Math.random() * 6.283; K.foe({ at: V(TX + Math.cos(a) * 6, 0, TZ + Math.sin(a) * 6), name: 'Ash Wisp', color: '#ffb0a0', hp: 260, dmg: 9, level: 16, tint: '#2a0a0a' }); } }
    if (surv.t <= 0) { surv = null; Q().surv = 1; D.sfx.coin(); K.toast('📜 You survived the final magical challenge', 'good'); checkQuest(); } }
  // ---------- seals (quest 3) ----------
  function openSeal(s) { if (sealFoe && !sealFoe.dead) { K.toast('Finish the seal wraith first', 'warn', true); return; } const e = K.foe({ at: V(s.x + 2, 0, s.z + 2), name: s.n + ' Wraith', color: '#ff8090', hp: 900, dmg: 14, level: 19, tint: '#200008', ckKind: 'wraith' }); e.anSeal = s.i; sealFoe = e; snd.press(); K.toast(`${s.n} cracks open. Its wraith comes out.`, 'warn'); }
  function autosave() { try { window.SL && window.SL.autosave && window.SL.autosave(); } catch (e) {} }
  // ---------- quest completion (one claim per quest, saved before paying) ----------
  function checkQuest() { const n = qn(), q = Q(), r = st();
    if (n === 0 && q.found && r.recs.length >= 5 && q.boss) finish(1, { ryo: 800, xp: 3600, cxp: 200 }, 'The Forgotten Demon King', 'Demon King Bloodline awakened · Magic Eyes of Destruction unlocked (6)');
    else if (n === 1 && (q.tr || []).length >= 7 && (q.ag || 0) >= 3 && q.surv) finish(2, { ryo: 1500, xp: 6000, cxp: 300 }, 'The Seven Trials', 'Source Magic · Overflow · Demon King Authority unlocked (8)');
    else if (n === 2 && q.found && (q.seals || []).length >= 4 && q.boss) finish(3, { ryo: 2000, xp: 9000, cxp: 350 }, 'The Destruction of Reason', 'Source Regeneration unlocked (7) · a new shrine rises north of the temple');
    else if (n === 3 && q.found && q.altar && q.boss && q.mast) finish(4, { ryo: 3000, xp: 14000, cxp: 400 }, 'The Legendary Sword', 'Venuzdor is yours · Venuzdor unlocked (5)');
    else if (n === 4 && q.boss && q.win) { r.chainDone = true; r.awake = true; finish(5, { ryo: 6000, xp: 24000, cxp: 600, title: 'Demon King of Ash' }, 'The Demon King Awakens', 'TRUE DEMON KING unlocked (T) · Severing Law · full Source Magic'); try { PG.cpOf(K.p(), 'anos').awake = true; } catch (e) {} } }
  function finish(n, rw, name, unlock) { if (!K.done('anos', n, rw, `Quest ${n} · ${name}`)) return; st().q = {}; K.toast('✦ ' + unlock, 'good'); questFx(n); try { K.pl().refreshStats(true); } catch (e) {}
    if (n === 3 && site) { site.userData.wg.visible = true; D.addCollider(WX, WZ, 1.0); } autosave(); }
  function questFx(n) { const pl = K.pl(); if (!pl) return; const c = pl.pos.clone(); snd.choir(); game.shake(0.4); for (let i = 0; i < 3; i++) setTimeout(() => K.ring(c, i % 2 ? GOLD : CRIM, 0.4, 5 + i * 3, 1.0, 0.9), i * 180);
    const col = new T3.Mesh(new T3.CylinderGeometry(0.6, 1.2, 24, 12, 1, true), K.mat(n === 5 ? GOLD : CRIM, 0.55)); col.position.set(c.x, c.y + 12, c.z); game.fx.addMesh(col, 2.0, (o, t) => { o.scale.x = o.scale.z = 1 + t; o.material.opacity = 0.55 * (1 - t / 2); });
    const el = D.h('div', { class: 'anQuestDone' }, D.h('small', {}, n === 5 ? 'QUESTLINE COMPLETE' : `QUEST ${n} OF 5 COMPLETE`), D.h('b', {}, QL[n - 1][0])); document.body.append(el); setTimeout(() => el.remove(), 3600); }
  // ---------- bosses ----------
  function spawnBoss(kind) { despawnBoss(); let e;
    if (kind === 'korvath') { e = K.foe({ at: V(SX, 0, SZ + 6), name: 'Ashen Warden Korvath', color: '#ffb080', hp: 2600, dmg: 14, level: 13, speed: 4.2, scale: 1.5, boss: 'Temple Guardian · Quest 1', tint: '#3a2418', ckKind: 'korvath' }); K.say('Korvath', 'The throne is not empty for you.'); }
    if (kind === 'ancient') { const i = Q().ag || 0; const [nm, col, el] = AG[i]; e = K.foe({ at: V(TX, 0, TZ), name: nm, color: col, hp: 1900 + i * 300, dmg: 13 + i, level: 16 + i, speed: 4.4, scale: 1.4, boss: `Ancient Guardian ${i + 1}/3 · Quest 2`, tint: col, ckKind: 'ancient', el }); e.agI = i; K.say(nm, 'Old blood. Show us.'); }
    if (kind === 'gharzul') { e = K.foe({ at: V(DX, 0, DZ + 3), name: 'Gharzul', color: '#ff8080', hp: 5200, dmg: 20, level: 21, speed: 4.4, scale: 1.6, boss: 'Destruction Guardian · Quest 3', tint: '#3a1010', ckKind: 'gharzul' });
      e.anLayers = 3; e.layerT = 15; e.calT = 12; const sh = new T3.Mesh(new T3.IcosahedronGeometry(1.6, 1), new T3.MeshBasicMaterial({ color: GOLD, wireframe: true, transparent: true, opacity: 0.45 })); sh.position.y = 1.4; e.model.root.add(sh); e.anLayerMesh = sh; K.say('Gharzul', 'This shrine is sealed by law. You are not above law. Yet.'); }
    if (kind === 'nhal') { e = K.foe({ at: V(WX, 0, WZ + 5), name: 'Nhal the Hollow', color: '#c0a0ff', hp: 4600, dmg: 18, level: 25, speed: 5, scale: 1.45, boss: 'Void Guardian · Quest 4', tint: '#120a20', ckKind: 'nhal' });
      const core = K.glow(0x8a40ff, 1.8, 0.9); core.position.y = 1.4; e.model.root.add(core); K.say('Nhal', 'The sword chose. I did not.'); }
    if (kind === 'echo') { e = K.foe({ at: V(SX, 0, SZ + 6), name: 'The Demon King\u2019s Echo', color: '#ffd0d8', hp: 8200, dmg: 20, level: 29, speed: 5.4, scale: 1.15, boss: 'Final Demon King Trial · Quest 5', tint: '#1a0a0c', ckKind: 'echo' });
      e.revived = false; e.ckNoDie = true; const b = mkBlade(); e.model.root.add(b); const hl = mkHalo(); e.model.root.add(hl); e.anHalo = hl; K.say('The Echo', 'Every law you break, I broke first.'); }
    e.anHome = V(e.pos.x, 0, e.pos.z); boss = e; return e; }
  function despawnBoss() { if (boss && !boss.dead) K.kill(boss); boss = null; K.clearTele(); for (const q of bolts) game.scene.remove(q.m); bolts = []; for (const x of echoes) K.kill(x); echoes = []; K.bossBar(null); }
  let echoes = [];
  const slam = (e, pl, r = 3, dmg = 40, delay = 1.0, col = CRIM) => K.tele(V(pl.pos.x, 0, pl.pos.z), r, col, delay, (p) => { D.applyHit(game, p, { from: e, dmg, kind: 'jutsu', launch: 4 }); snd.press(); });
  const wave = (e, pl, len = 14, w = 1.2, dmg = 30, delay = 0.8, col = CRIM) => { const dx = pl.pos.x - e.pos.x, dz = pl.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1; K.teleLine(e.pos, V(dx / d, 0, dz / d), len, w, col, delay, (p) => D.applyHit(game, p, { from: e, dmg, kind: 'jutsu', knock: 6 })); };
  const PATS = {
    korvath: (e) => [
      { id: 'slam', cd: 5, max: 10, w: 2, fn: (e, pl) => slam(e, pl, 3, 34, 1.0, 0xff7a30) },
      { id: 'wave', cd: 6, min: 3, max: 16, w: 2, fn: (e, pl) => wave(e, pl, 15, 1.2, 26, 0.8, 0xff7a30) },
      { id: 'charge', cd: 9, min: 6, max: 22, fn: (e, pl) => { const tx = pl.pos.x, tz = pl.pos.z; const dx = tx - e.pos.x, dz = tz - e.pos.z, d = Math.hypot(dx, dz) || 1; K.teleLine(e.pos, V(dx / d, 0, dz / d), d + 2, 1.4, 0xffb060, 0.7, (p) => D.applyHit(game, p, { from: e, dmg: 30, kind: 'melee', knock: 8 })); setTimeout(() => { if (!e.dead) { e.pos.x = tx - dx / d; e.pos.z = tz - dz / d; K.puff(e.pos, 0xffb060, 20); } }, 720); } }],
    ancient: (e) => { const el = AG[e.agI][2], col = el === 'fire' ? 0xff7030 : el === 'earth' ? 0xc8a070 : 0x80b8ff; return [
      { id: 'a1', cd: 6, max: 18, w: 2, fn: (e, pl) => { if (el === 'fire') for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; K.tele(V(pl.pos.x + Math.cos(a) * 3, 0, pl.pos.z + Math.sin(a) * 3), 1.6, col, 1.1, (p) => D.applyHit(game, p, { from: e, dmg: 20, kind: 'jutsu', el })); }
          else if (el === 'earth') K.tele(V(e.pos.x, 0, e.pos.z), 7, col, 1.3, (p) => D.applyHit(game, p, { from: e, dmg: 34, kind: 'jutsu', launch: 5, el })); else for (const s of [-0.35, 0, 0.35]) { const dx = pl.pos.x - e.pos.x, dz = pl.pos.z - e.pos.z, a = Math.atan2(dx, dz) + s; K.teleLine(e.pos, V(Math.sin(a), 0, Math.cos(a)), 18, 0.9, col, 0.9, (p) => D.applyHit(game, p, { from: e, dmg: 18, kind: 'jutsu', el })); } } },
      { id: 'a2', cd: 7, max: 9, fn: (e, pl) => slam(e, pl, 2.6, 28, 0.9, col) }]; },
    gharzul: (e) => [
      { id: 'ruin', cd: 4.5, max: 30, w: 2, fn: (e, pl) => { const n = e.ckPhaseN >= 2 ? 3 : 1; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = i ? 3 : 0; K.tele(V(pl.pos.x + Math.cos(a) * d, 0, pl.pos.z + Math.sin(a) * d), 1.8, CRIM, 0.9, (p) => D.applyHit(game, p, { from: e, dmg: 26, kind: 'jutsu', el: 'yin' })); } } },
      { id: 'sweep', cd: 7, min: 2, max: 16, fn: (e, pl) => wave(e, pl, 16, 1.6, 34, 0.9) }],
    nhal: (e) => [
      { id: 'blink', cd: 7, min: 4, w: 1.5, fn: (e, pl) => { const f = pl.forward(); K.puff(e.pos, 0x8a40ff, 20); e.pos.x = pl.pos.x - f.x * 2.2; e.pos.z = pl.pos.z - f.z * 2.2; K.puff(e.pos, 0x8a40ff, 20); K.tele(V(pl.pos.x, 0, pl.pos.z), 2.2, 0x8a40ff, 0.75, (p) => D.applyHit(game, p, { from: e, dmg: 30, kind: 'melee' })); } },
      { id: 'orbs', cd: 6, max: 25, w: 2, fn: (e, pl) => { for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, d = 1 + Math.random() * 4; K.tele(V(pl.pos.x + Math.cos(a) * d, 0, pl.pos.z + Math.sin(a) * d), 2, 0x6a20ff, 1.2, (p) => { D.applyHit(game, p, { from: e, dmg: 24, kind: 'jutsu' }); p.chakra = Math.max(0, p.chakra - 15); }); } } },
      { id: 'pull', cd: 11, min: 5, max: 20, fn: (e, pl) => { K.toast('Nhal pulls you in!', 'warn', true); const c = V(e.pos.x, 0, e.pos.z); pl.pos.lerp(V(c.x, pl.pos.y, c.z), 0.55); K.tele(c, 5, 0x6a20ff, 1.1, (p) => D.applyHit(game, p, { from: e, dmg: 40, kind: 'jutsu', launch: 5 })); } }],
    echo: (e) => { const ph = e.ckPhaseN || 1; const L0 = [
      { id: 'lunge', cd: 4, min: 2, max: 14, w: 2, fn: (e, pl) => { wave(e, pl, 9, 1, 30, 0.6); setTimeout(() => { if (!e.dead) e.pos.lerp(pl.pos, 0.6); }, 600); } },
      { id: 'eyes', cd: 12, max: 30, fn: () => { mirEyesT = 6; K.toast('The Echo\u2019s eyes are on you: your damage \u221215% for 6 s', 'warn', true); snd.glass(); } }];
      if (ph >= 2) L0.push({ id: 'auth', cd: 9, max: 12, w: 2, fn: (e, pl) => { K.tele(V(e.pos.x, 0, e.pos.z), 6.3, GOLD, 1.0, (p) => { D.applyHit(game, p, { from: e, dmg: 34, kind: 'jutsu', launch: 5 }); p.anSlowT = 2; }); snd.press(); } });
      if (ph >= 3) L0.push({ id: 'sever', cd: 8, min: 3, max: 30, w: 2, fn: (e, pl) => { wave(e, pl, 26, 1.1, 48, 1.2, GOLD); K.toast('⚖ Severing line: move sideways!', 'warn', true); } });
      return L0; },
  };
  function bossTick(dt, pl) { K.updTele(dt); const e = boss; if (!e) { K.bossBar(null); return; } if (e.dead) { boss = null; K.bossBar(null); return; }
    const far = K.near2(pl, e.anHome.x, e.anHome.z) > 45; if (far || pl.dead) { despawnBoss(); K.toast(pl.dead ? `${e.name} returns to its post. Challenge it again when you\u2019re ready.` : `${e.name} returns to its post.`, 'warn'); return; }
    let sub = e.ckBoss; if (e.anLayers > 0) sub += ` · ${e.anLayers} Law Barrier${e.anLayers > 1 ? 's' : ''}`; if (e.ckChannel === 'calamity') sub = 'CALAMITY CAST · BREAK IT WITH YOUR EYES OR AUTHORITY'; if (e.reviveT > 0) sub = 'REVIVING · STRIKE WITH VENUZDOR NOW'; K.bossBar(e, sub);
    if (e.reviveT > 0) { e.reviveT -= dt; e.stunT = Math.max(e.stunT, 0.1); if (e.reviveT <= 0) { e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.35); K.say('The Echo', 'My source regenerates too.'); K.dmgText(e.pos, '+35%', 'good'); } return; }
    const k = e.ckKind; K.bossAI(e, dt, PATS[k](e), k === 'korvath' && e.ckPhaseN >= 2 ? 1.1 : 1.6);
    if (k === 'korvath') K.phaseCheck(e, [0.5], () => { K.say('Korvath', 'Ash, rise!'); for (let i = 0; i < 2; i++) K.foe({ at: V(e.pos.x + (i ? 3 : -3), 0, e.pos.z), name: 'Ash Wisp', color: '#ffb0a0', hp: 240, dmg: 8, level: 12, tint: '#2a0a0a' }); });
    if (k === 'gharzul') { K.phaseCheck(e, [0.5], () => { K.say('Gharzul', 'Then I will be unreasonable.'); e.anLayers = 3; }); if (e.anLayerMesh) { e.anLayerMesh.visible = e.anLayers > 0; e.anLayerMesh.rotation.y += dt; }
      e.layerT -= dt; if (e.layerT <= 0) { e.layerT = e.ckPhaseN >= 2 ? 11 : 15; if (e.anLayers < 3) { e.anLayers++; K.dmgText(e.pos, 'Law Barrier restored', 'miss'); } }
      if (e.ckChannel === 'calamity') { e.ckChannelT -= dt; e.stunT = Math.max(e.stunT, 0.1); if (e.calFx) e.calFx.scale.setScalar(1 + (3 - e.ckChannelT) * 1.5); if (e.ckChannelT <= 0) { e.ckChannel = null; if (e.calFx) { e.model.root.remove(e.calFx); e.calFx = null; } game.shake(0.8); D.applyHit(game, pl, { from: e, dmg: pl.maxHp * 0.9, kind: 'jutsu', ignoreBlock: true, el: 'yin' }); } }
      else { if (e.calFx) { e.model.root.remove(e.calFx); e.calFx = null; } e.calT -= dt; if (e.calT <= 0) { e.calT = 20; e.ckChannel = 'calamity'; e.ckChannelT = 3; const s = K.sph(CRIM, 1, 0.5); s.position.y = 2.8; e.model.root.add(s); e.calFx = s; K.say('Gharzul', 'Calamity.'); K.toast('⚠ Calamity Cast: break it with Magic Eyes or Authority, or survive it!', 'warn'); } } }
    if (k === 'nhal') K.phaseCheck(e, [0.5], () => { K.say('Nhal', 'Hollow, multiply.'); for (let i = 0; i < 2; i++) { const x = K.foe({ at: V(e.pos.x + (i ? 4 : -4), 0, e.pos.z), name: 'Void Echo', color: '#c0a0ff', hp: 500, dmg: 12, level: 24, tint: '#120a20' }); echoes.push(x); } });
    if (k === 'echo') { e.ckNoDie = e.ckPhaseN < 3 || !e.revived || e.reviveT > 0; K.phaseCheck(e, [0.66, 0.33], (n) => { Q().ph = n - 1; if (n === 2) { K.say('The Echo', 'Kneel.'); e.anLayers = 2; const sh = new T3.Mesh(new T3.IcosahedronGeometry(1.3, 1), new T3.MeshBasicMaterial({ color: GOLD, wireframe: true, transparent: true, opacity: 0.45 })); sh.position.y = 1.4; e.model.root.add(sh); e.anLayerMesh = sh;
          for (let i = 0; i < 2; i++) echoes.push(K.foe({ at: V(e.pos.x + (i ? 4 : -4), 0, e.pos.z), name: 'Ash Echo', color: '#ffd0d8', hp: 700, dmg: 13, level: 27, tint: '#1a0a0c' })); }
        if (n === 3) { K.say('The Echo', 'Then let reason end.'); e.speed *= 1.15; } });
      if (e.anLayerMesh) { e.anLayerMesh.visible = e.anLayers > 0; e.anLayerMesh.rotation.y += dt; } if (e.anHalo) e.anHalo.userData.r.forEach((r, i) => { r.rotation.x = Math.PI / 2; r.rotation.z += dt * (i ? -1 : 1.5); }); }
    for (let i = bolts.length - 1; i >= 0; i--) { const q = bolts[i]; q.t -= dt; if (q.t <= 0) { game.scene.remove(q.m); bolts.splice(i, 1); } } }
  // ---------- interaction ----------
  function interactTarget(pl, bd) { if (!site || !on() || !site.userData.mir) return null; const u = site.userData, n = qn(), q = Q(); let best = null, b = Math.min(bd, 3.2);
    const cand = (d, o) => { if (d < b) { b = d; best = o; } };
    cand(K.near2(pl, u.mir.x, u.mir.z), { ckMod: 'anos', ck: true, what: 'mir', label: 'Talk to Keeper Mirelle Vos' });
    for (const r of u.recs) cand(K.near2(pl, r.x, r.z), { ckMod: 'anos', ck: true, what: 'rec', r, label: `${st().recs.includes(r.i) ? 'Read' : 'Take'}: ${r.t}` });
    if (n === 1 && !trial) for (const s of u.sigs) if (!(q.tr || []).includes(s.i)) cand(K.near2(pl, s.x, s.z) - 0.6, { ckMod: 'anos', ck: true, what: 'trial', s, label: `Begin trial: ${s.n}` });
    if (n === 2 && q.found) { for (const s of u.sealP) if (!(q.seals || []).includes(s.i)) cand(K.near2(pl, s.x, s.z), { ckMod: 'anos', ck: true, what: 'seal', s, label: `Break the ${s.n}` }); cand(K.near2(pl, DX, DZ) - 0.4, { ckMod: 'anos', ck: true, what: 'dalt', label: 'The sunken altar' }); }
    if (n === 3 && q.found) cand(K.near2(pl, WX, WZ) - 0.6, { ckMod: 'anos', ck: true, what: 'walt', label: !q.altar ? 'Activate the sword altar' : q.boss && !q.took ? 'Take Venuzdor' : q.boss ? 'Begin the mastery trial' : 'The sword altar' });
    if (best) best._d = b; return best; }
  function interact(t) { const r = st(), n = qn(), q = Q(), p = K.p(); const lv = QL[Math.min(4, n)][1];
    if (t.what === 'rec') { K.lore(t.r.t, t.r.b); if (!r.recs.includes(t.r.i)) { r.recs.push(t.r.i); K.toast(`Demon King fragment ${r.recs.length}/5`, 'good'); snd.glass(); autosave(); } return true; }
    if (t.what === 'mir') { if (!p.ck.track && n < 5) KC.track('anos');
      if (n >= 5) { K.say('Mirelle', MIR[7]); return true; } if (boss) { K.say('Mirelle', 'Fight. Talk later.'); return true; }
      if (!lvlOk(lv)) { K.say('Mirelle', `Not yet. Come back at level ${lv}.`); return true; }
      if (n === 0) { if (r.recs.length < 5) { K.say('Mirelle', MIR[r.recs.length ? 1 : 0] + (r.recs.length ? ` (${r.recs.length}/5 fragments)` : '')); return true; } if (!q.boss) { K.say('Mirelle', MIR[2]); spawnBoss('korvath'); } return true; }
      if (n === 1) { const tr = (q.tr || []).length; if (tr < 7) { K.say('Mirelle', `${MIR[3]} (${tr}/7 trials)`); return true; } if ((q.ag || 0) < 3) { K.say('Mirelle', `The ${AG[q.ag || 0][0]} answers.`); spawnBoss('ancient'); return true; } if (!q.surv && !surv) { K.say('Mirelle', 'One last test. Stand in the trial ground.'); startSurvival(); } return true; }
      if (n === 2) { K.say('Mirelle', MIR[4]); return true; } if (n === 3) { K.say('Mirelle', MIR[5]); return true; }
      if (n === 4) { K.say('Mirelle', MIR[6]); if (!q.win) { q.boss = 1; q.ph = 0; spawnBoss('echo'); } return true; } return true; }
    if (t.what === 'trial') { if (!lvlOk(16)) { K.toast('The trials need level 16', 'warn'); return true; } startTrial(t.s); return true; }
    if (t.what === 'seal') { if (!lvlOk(20)) { K.toast('The seals need level 20', 'warn'); return true; } openSeal(t.s); return true; }
    if (t.what === 'dalt') { if ((q.seals || []).length < 4) { K.toast(`The altar is held by ${4 - (q.seals || []).length} more seal${(q.seals || []).length === 3 ? '' : 's'}`, 'warn', true); return true; } if (!q.boss && !boss) spawnBoss('gharzul'); return true; }
    if (t.what === 'walt') { const pl = K.pl();
      if (!q.altar) { if (!lvlOk(24)) { K.toast('The altar ignores anyone below level 24', 'warn'); return true; } if (pl.chakra < pl.maxChakra * 0.8 && !p.godmode) { K.toast(`The altar needs Magic at 80% or more (you have ${Math.round(pl.chakra / pl.maxChakra * 100)}%)`, 'warn'); return true; }
        q.altar = 1; snd.choir(); site.userData.wBeam.visible = true; K.ring(V(WX, 0, WZ), CRIM, 0.5, 8, 1.2); K.toast('📜 The sword altar wakes. Its keeper wakes with it.', 'good'); spawnBoss('nhal'); autosave(); return true; }
      if (!q.boss) { if (!boss) spawnBoss('nhal'); return true; }
      if (!q.took) { q.took = 1; if (!(p.inventory.venuzdor > 0)) S.addItem(p, 'venuzdor', 1); site.userData.swd.visible = false; snd.choir(); K.toast('🗡 Venuzdor, the Reason-Breaker is yours (bound). Draw it with 5.', 'good'); autosave(); return true; }
      if (!q.mast && !pylons.length) startPylons(); return true; }
    return false; }
  // the sword's mastery trial: 6 pylons in 90 s, shields only Venuzdor breaks
  function startPylons() { for (const e of pylons) K.kill(e); pylons = []; pyT = 90; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; const x = WX + Math.cos(a) * 8, z = WZ + 4 + Math.sin(a) * 8;
      const e = K.foe({ at: V(x, 0, z), name: 'Law Pylon', color: '#ffb0b8', hp: 260, dmg: 0, level: 15, speed: 0.001, ckKind: 'pylon' }); e.aggro = false; e.anShield = true; e.model.root.traverse(o => { if (o.isMesh) o.visible = false; });
      const cr = new T3.Mesh(new T3.OctahedronGeometry(0.7, 0), new T3.MeshBasicMaterial({ color: 0x2a0a10 })); cr.scale.y = 2.2; cr.position.y = 1.4; e.model.root.add(cr); const sh = new T3.Mesh(new T3.SphereGeometry(1.2, 14, 10), K.mat(GOLD, 0.25)); sh.position.y = 1.4; e.model.root.add(sh); e.anSh = sh; pylons.push(e); }
    K.toast('⚠ Mastery trial: destroy 6 pylons in 90 s. Their shields break only to Venuzdor.', 'warn'); }
  // ---------- hooks ----------
  const UNLOCK = { an_eyes: [1, 'Quest 1 · The Forgotten Demon King'], an_authority: [2, 'Quest 2 · The Seven Trials'], an_regen: [3, 'Quest 3 · The Destruction of Reason'], an_venuz: [4, 'Quest 4 · The Legendary Sword'] };
  function lockedWhy(id) { const u = UNLOCK[id]; if (!u || K.p().godmode) return null; const n = qn(); if (n >= u[0]) return null; if (id === 'an_venuz' && Q().took) return null; return `Unlocks with ${u[1]}`; }
  function offClan() { despawnBoss(); for (const e of pylons) K.kill(e); pylons = []; if (trial) trialFail('you left'); surv = null; bladeOn(false); setVis(false); document.body.classList.remove('anMagic'); if (site && site.parent) site.parent.remove(site); site = null; vzT = 0; tdkT = 0; }
  function setVis(v) { const pl = K.pl(); if (!pl) return; if (v.halo !== undefined) { if (v.halo && !halo) { halo = mkHalo(); pl.model.root.add(halo); } if (!v.halo && halo) { halo.parent && halo.parent.remove(halo); halo = null; } }
    if (v.runes !== undefined) { if (v.runes && !runes) { runes = mkRunes(); pl.model.root.add(runes); } if (!v.runes && runes) { runes.parent && runes.parent.remove(runes); runes = null; } }
    if (v === false) { setVis({ halo: false, runes: false }); } }
  function css() { if (document.getElementById('ckAnosCss')) return; const s = document.createElement('style'); s.id = 'ckAnosCss'; s.textContent = 'body.anMagic .bar.ck i{background:linear-gradient(90deg,#7a0010,#e8233a)!important}body.anMagic .bar.ck::before{content:"MAGIC";position:absolute;left:6px;top:50%;transform:translateY(-50%);font:700 9px system-ui;letter-spacing:.08em;color:#ffd0d0;z-index:2;pointer-events:none}body.anMagic .bar.ck{position:relative}.anQ{border-left:3px solid #3a1418}.anQ.active{border-left-color:#e8233a}.anQ.done{border-left-color:#ffcf4a;opacity:.85}.anQ.locked{opacity:.55}.anQHead{display:flex;gap:6px;align-items:baseline;margin-bottom:4px}.anQBoss{color:#ffb0b8;margin:6px 0 2px}.anQRw{font-size:.92em;color:#f0e0c0}.anQuestDone{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:60;text-align:center;pointer-events:none;padding:14px 26px;background:radial-gradient(ellipse,rgba(60,0,10,.85),rgba(0,0,0,0));color:#fff;animation:anQd 3.6s ease forwards}.anQuestDone small{display:block;letter-spacing:.3em;color:#ffcf4a;font-weight:800}.anQuestDone b{font-size:28px;letter-spacing:.06em;text-shadow:0 0 18px #e8233a}@keyframes anQd{0%{opacity:0;transform:translate(-50%,10px) scale(.9)}12%{opacity:1;transform:translate(-50%,0) scale(1)}80%{opacity:1}100%{opacity:0}}'; document.head.append(s); }
  function objText(i) { const q = qn() === i ? Q() : {}, r = st(), done = qn() > i; const O = QL[i][3]; const v = (id) => {
      if (done) return [true, '']; if (i === 0) return id === 'found' ? [!!q.found, ''] : id === 'frags' ? [r.recs.length >= 5, `${r.recs.length}/5`] : [!!q.boss, ''];
      if (i === 1) return id === 'trials' ? [(q.tr || []).length >= 7, `${(q.tr || []).length}/7`] : id === 'ag' ? [(q.ag || 0) >= 3, `${q.ag || 0}/3`] : [!!q.surv, surv ? `${Math.ceil(surv.t)} s left` : ''];
      if (i === 2) return id === 'found' ? [!!q.found, ''] : id === 'seals' ? [(q.seals || []).length >= 4, `${(q.seals || []).length}/4`] : [!!q.boss, ''];
      if (i === 3) return id === 'found' ? [!!q.found, ''] : id === 'altar' ? [!!q.altar, ''] : id === 'boss' ? [!!q.boss, ''] : [!!q.mast, pylons.length ? `${pylons.filter(e => e.dead).length}/6 · ${Math.ceil(pyT)} s` : ''];
      return id === 'boss' ? [!!q.boss, ''] : id === 'ph' ? [(q.ph || 0) >= 3 || !!q.win, `${Math.min(3, (q.ph || 0) + (boss ? 1 : 0))}/3`] : [!!q.win, '']; };
    return O.map(([id, t]) => { const [ok, pr] = v(id); return [t + (pr && !ok ? ` (${pr})` : ''), ok]; }); }
  function cancelQuest() { const r = st(); if (!r || qn() >= 5 || r.qOff) return false;
    r.qOff = true; r.q = {}; if (K.p().ck && K.p().ck.track === 'anos') K.p().ck.track = null;
    despawnBoss(); if (sealFoe && !sealFoe.dead) K.kill(sealFoe); sealFoe = null;
    for (const e of pylons) if (e && !e.dead) K.kill(e); pylons = []; trial = null; surv = null;
    K.toast('✖ Anos quest cancelled (restart anytime in Clan Details → Questline)'); try { window.SL && window.SL.autosave && window.SL.autosave(); } catch (e) {} return true; }
  function restartQuest() { const r = st(); if (!r || qn() >= 5) return false;
    delete r.qOff; r.q = {}; if (K.p().ck) K.p().ck.track = 'anos';
    K.toast('▶ Anos quest restarted!', 'good'); try { window.SL && window.SL.autosave && window.SL.autosave(); } catch (e) {} return true; }
  function questTab(el, refresh) { const h = D.h, n = qn(), off = !!st().qOff; const pct = Math.round((n + (n < 5 ? objText(n).filter(o => o[1]).length / objText(n).length : 0)) / 5 * 100);
    el.append(K.ui.sec(`The Demon King’s Return · ${pct}%`, K.ui.bar(pct / 100, '#e8233a'), h('p', { class: 'muted' }, n >= 5 ? 'Questline complete. You are the Demon King of Ash.' : off ? `Quest ${n + 1} paused. Completed quests and rewards are kept.` : `Quest ${n + 1} of 5. Quests unlock in order; full power waits at the end.`)));
    QL.forEach(([name, lv, intro, objs, bossInfo, rewards], i) => { const st0 = n > i ? 'done' : n === i ? (off ? 'paused' : 'active') : 'locked';
      const head = h('div', { class: 'anQHead' }, h('b', {}, `${st0 === 'done' ? '✅' : st0 === 'active' ? '▶' : st0 === 'paused' ? '⏸' : '🔒'} Quest ${i + 1} · ${name}`), h('small', { class: 'muted' }, ` level ${lv}+`));
      if (st0 === 'locked') { el.append(h('div', { class: 'ckSec anQ locked', 'data-anq': i }, head, h('p', { class: 'muted' }, i === n + 1 ? 'Finish the quest before it to unlock this one.' : 'Locked.'))); return; }
      el.append(h('div', { class: 'ckSec anQ ' + st0, 'data-anq': i }, head, h('p', {}, intro), ...objText(i).map(([t, ok]) => h('div', { class: 'ckReq' + (ok ? ' ok' : '') }, (ok ? '✅ ' : '⬜ ') + t)),
        h('p', { class: 'anQBoss' }, '☠ Boss: ' + bossInfo), h('div', { class: 'anQRw' }, h('small', {}, st0 === 'done' ? 'Claimed:' : 'Rewards:'), ...rewards.map(x => h('div', {}, '🎁 ' + x))))); });
    if (n < 5) el.append(h('div', { class: 'row', style: { gap: '6px', marginTop: '6px' } },
      off ? h('button', { class: 'btn small primary', 'data-ck-restart': 'anos', onclick: () => { restartQuest(); refresh(); } }, '▶ Start / Restart quest')
      : [h('button', { class: 'btn small', onclick: () => { KC.track('anos'); refresh(); } }, K.p().ck.track === 'anos' ? 'Stop tracking' : 'Track on the map'),
         h('button', { class: 'btn small danger', 'data-ck-cancel': 'anos', onclick: () => { cancelQuest(); refresh(); } }, '✖ Cancel quest')])); }
  const rt = {
    sceneBuilt() { buildSite(game.scene); }, interactTarget, interact,
    onSpawn() { bladeOn(false); setVis(false); despawnBoss(); vzT = 0; tdkT = 0; regen = null; trial = null; surv = null; }, clear() { despawnBoss(); pylons = []; trial = null; surv = null; site = null; blade = null; halo = null; runes = null; vzT = 0; tdkT = 0; },
    origin() { if (!on()) return false; tdk(); return true; },
    lockedWhy,
    orbInfo() { if (!on()) return null; return { key: 'an' + (aw() ? 1 : 0) + (tdkT > 0 ? 'on' : '') + (sever ? 's' : ''), icon: tdkT > 0 && sever ? '⚖' : '👑', title: !aw() ? 'True Demon King · needs the awakening' : tdkT > 0 ? (sever ? 'Severing Law (T)' : 'True Demon King') : 'True Demon King (T)', locked: !aw(), on: tdkT > 0, sub: tdkT > 0 ? Math.ceil(tdkT) + 's' : tdkCd > 0 ? Math.ceil(tdkCd) + '' : '' }; },
    cannotCast(id) { if (!on()) return null; const lw = lockedWhy(id); if (lw) return lw; if (id === 'an_regen' && (KC.timeNow() - lastSpear) < 1.5) return 'Law severed: Source Regeneration fails for 1.5 s after a spear hit'; return null; },
    dmgMul(t, hit) { if (!on()) return 1; const pl = K.pl(); let m = 1;
      if (t === pl) { if (hit.spear || hit.src === 'spear' || hit.nullify) lastSpear = KC.timeNow(); if (hit.kind === 'jutsu' && qn() >= 1) m *= tdkT > 0 ? 0.65 : 0.8; if (hit.from && hit.from.anEyesT > 0) m *= 0.85;
        const dmg = (hit.dmg || 0) * m; const armed = qn() >= 3 && (pl.cool.an_regen || 0) <= 0 && (KC.timeNow() - lastSpear) >= 1.5 && !pl.dead;
        if (armed && dmg >= pl.hp && pl.hp > 1) { m = Math.max(0, (pl.hp - 1) / (hit.dmg || 1)); pl.cool.an_regen = 180 * (tdkT > 0 ? 0.7 : 1); regen = { t: 3, per: pl.maxHp * 0.35 / 3 }; snd.rev(); K.dmgText(pl.pos, 'Source Regeneration', 'good'); K.puff(V(pl.pos.x, pl.pos.y + 1, pl.pos.z), GOLD, 30, { color2: BLK }); }
        return m; }
      if (hit.from !== pl || !t) return m; if (mirEyesT > 0) m *= 0.85;
      const vz = vzT > 0 && hit.kind === 'melee'; if (vz) { m *= 1.6; hit.anVz = true; }
      if (hit.anTech || vz) m *= techMul(); else if (tdkT > 0) m *= 1.3;
      if (t.ckPhaseT > 0 && t === boss) return 0;
      if (t.anLayers > 0) { m *= hit.anVz ? 0.5 : 0.1; }
      if (t.anShield) m *= 0;
      if (t.ckKind === 'echo' && t.ckPhaseN >= 3 && !t.revived && t.hp - (hit.dmg || 0) * m <= 0) { t.revived = true; t.reviveT = 2; m = Math.max(0, (t.hp - 1) / (hit.dmg || 1)); K.toast('⚠ It is reviving! Venuzdor within 2 s!', 'warn'); }
      else if (t.ckKind === 'echo' && t.reviveT > 0) { if (hit.anVz) { t.reviveT = 0; t.ckNoDie = false; m = 99; K.dmgText(t.pos, 'Source severed', 'crit'); } else m = 0; }
      else if (t.ckKind === 'echo' && t.ckPhaseN < 3 && t.hp - (hit.dmg || 0) * m <= 1) m = Math.max(0, (t.hp - 2) / (hit.dmg || 1)); // it can't die before phase 3
      return m; },
    postHit(t, hit, dmg) { if (!on() || hit.from !== K.pl() || !t || t.team === 'player') return; if (hit.anVz) dispel(t); if (hit.anAuth && t.anLayers > 0 && t.ckKind === 'gharzul') { t.anLayers = Math.max(0, t.anLayers - 2); K.dmgText(t.pos, `Authority crushes the barriers (${t.anLayers} left)`, 'crit'); snd.glass(); } if (hit.anTech || hit.anVz) { st().dmg = (st().dmg || 0) + dmg; } },
    speedMul() { if (!on()) return 1; const pl = K.pl(); let m = 1; if (trial && trial.n === 'Pressure') m *= 0.6; if (pl && pl.anSlowT > 0) m *= 0.7; if (tdkT > 0) m *= 1.06; return m; },
    onKill(e) { if (!on()) return false; const p = K.p(), q = Q(), k = e.ckKind;
      if (k === 'pylon') { const left = pylons.filter(x => !x.dead).length; if (!left && pyT > 0) { q.mast = 1; pylons = []; K.toast('📜 Mastery trial complete', 'good'); checkQuest(); } return true; }
      if (k === 'wraith') { q.seals = q.seals || []; if (!q.seals.includes(e.anSeal)) q.seals.push(e.anSeal); const sp = site && site.userData.sealP[e.anSeal]; if (sp) { sp.gl.visible = false; sp.s.material = D.toon(0x202020); } sealFoe = null; K.defeatFx(e, CRIM); D.sfx.coin(); K.toast(`📜 Destruction seal ${q.seals.length}/4`, 'good'); autosave(); return true; }
      if (['korvath', 'ancient', 'gharzul', 'nhal', 'echo'].includes(k)) { S.onKill(p, 'boss'); st().boss = (st().boss || 0) + 1; try { PG.cpOf(p, 'anos').boss = (PG.cpOf(p, 'anos').boss || 0) + 1; } catch (er) {} K.clearTele(); K.bossBar(null); boss = null;
        K.defeatFx(e, k === 'nhal' ? 0x8a40ff : k === 'echo' ? GOLD : CRIM); for (const x of echoes) K.kill(x); echoes = [];
        if (k === 'korvath') { K.say('Korvath', 'The blood is true…'); q.boss = 1; }
        if (k === 'ancient') { q.ag = Math.min(3, (q.ag || 0) + 1); K.say(e.name, 'Judged. Pass.'); K.toast(`📜 Ancient Guardian ${q.ag}/3 defeated${q.ag < 3 ? ' · talk to Mirelle for the next' : ''}`, 'good'); }
        if (k === 'gharzul') { K.say('Gharzul', 'Law… cannot hold you…'); q.boss = 1; }
        if (k === 'nhal') { K.say('Nhal', 'Take it, then. It was always yours.'); q.boss = 1; K.toast('The sword is free. Take it from the altar.', 'good'); }
        if (k === 'echo') { q.ph = 3; q.win = 1; K.say('The Echo', 'Then you are truly him.'); }
        autosave(); checkQuest(); return true; }
      return false; },
    update(dt) { const pl = K.pl(); if (!pl) return; const o0 = on(); if (wasOn && !o0) offClan(); if (!wasOn && o0) { css(); if (!site) buildSite(game.scene); } wasOn = o0; if (!o0) return; document.body.classList.add('anMagic');
      lawCd = Math.max(0, lawCd - dt); tdkCd = Math.max(0, tdkCd - dt); mirEyesT = Math.max(0, mirEyesT - dt);
      if (vzT > 0) { vzT -= dt; if (vzT <= 0) { vzT = 0; KC.emitCk('kw', ''); } } bladeOn(vzT > 0); if (blade) blade.userData.edge.material.opacity = 0.6 + Math.sin(KC.timeNow() * 12) * 0.3;
      // Venuzdor reach (+1.2 m) and the heavy = Law Severance
      const hd = pl.hitDone; if (vzT > 0 && hd && !prevHD) { if (pl.state.startsWith('light')) { for (const e of game.enemies) { if (e.dead) continue; const d = pl.distTo(e); if (d >= 2.1 + e.radius && d < 3.3 + e.radius && pl.inFront(e, 0.25)) K.hit(e, { dmg: 8 * pl.d.meleeMul, kind: 'melee', knock: 2.5 }); } } else if (pl.state === 'heavy') lawSeverance(pl); }
      prevHD = hd; prevState = pl.state;
      if (eyesT > 0) eyesT -= dt; for (const e of game.enemies) { if (e.anEyesT > 0) { e.anEyesT -= dt; if (e.anDisrupt && (e.state === 'windup' || e.state === 'cast' || e.ckChannel)) { e.anDisrupt = 0; if (KC.nullify(e, 1, 'eyes')) { st().disr = (st().disr || 0) + 1; } } }
        if (e.anSlowT > 0) { e.anSlowT -= dt; if (!e._anSp) { e._anSp = e.speed; e.speed *= 0.6; } if (e.anSlowT <= 0 && e._anSp) { e.speed = e._anSp; e._anSp = 0; } } }
      if (regen) { const n = Math.min(regen.t, dt); pl.hp = Math.min(pl.maxHp, pl.hp + regen.per * n); regen.t -= dt; if (regen.t <= 0) regen = null; }
      if (tdkT > 0) { tdkT -= dt; if (Math.random() < 0.5) game.fx.emit(V(pl.pos.x + (Math.random() - 0.5), pl.pos.y + 0.3, pl.pos.z + (Math.random() - 0.5)), { n: 1, color: 0x2a2a2a, speed: 0.3, up: 3, life: 1.2, size: 0.4 }); if (tdkT <= 0) { tdkT = 0; sever = false; KC.emitCk('form', ''); K.toast('True Demon King ends'); } }
      setVis({ halo: tdkT > 0, runes: ovf() }); if (halo) halo.userData.r.forEach((r, i) => { r.rotation.x = Math.PI / 2; r.rotation.z += dt * (i ? -1 : 1.5); });
      if (runes) runes.children.forEach((r, i) => { r.userData.a += dt * 1.2; r.position.set(Math.cos(r.userData.a) * 0.75, 1.55 + Math.sin(r.userData.a * 2) * 0.1, Math.sin(r.userData.a) * 0.75); r.lookAt(game.camera.position); });
      // the questline: discoveries, trials, the survival challenge, the mastery trial
      const n = qn(), q = Q();
      if (n === 0 && !q.found && K.near2(pl, SX, SZ) < 22) { q.found = 1; K.toast('📍 Located the Ancient Demon Temple', 'good'); autosave(); }
      if (n === 2 && !q.found && K.near2(pl, DX, DZ) < 16) { q.found = 1; K.toast('📍 Located the Ancient Destruction Shrine', 'good'); autosave(); }
      if (n === 3 && !q.found && K.near2(pl, WX, WZ) < 16) { q.found = 1; K.toast('📍 Discovered the hidden sword shrine', 'good'); autosave(); }
      trialTick(dt, pl); survTick(dt, pl);
      if (pylons.length) { pyT -= dt; if (pyT <= 0 && pylons.some(e => !e.dead)) { for (const e of pylons) K.kill(e); pylons = []; K.toast('Mastery trial failed: the pylons re-seal. Use the altar to retry.', 'warn'); } }
      if (sealFoe && (sealFoe.dead || K.near2(pl, sealFoe.pos.x, sealFoe.pos.z) > 40)) { if (!sealFoe.dead) K.kill(sealFoe); sealFoe = null; }
      if (pl.anSlowT > 0) pl.anSlowT -= dt;
      chk -= dt; if (chk <= 0) { chk = 1; checkQuest(); }
      bossTick(dt, pl); if (site) site.userData.sig.rotation.y += dt * 0.4; },
    cancelQuest, restartQuest,
    stages() { const n = qn(), off = !!st().qOff; return QL.map(([name, lv, intro, objs], i) => { const a = n === i && !off, c = n === i && off; return { name: `Quest ${i + 1} · ${name}`, desc: `${intro} (level ${lv}+)`, done: n > i, active: a, cancelled: c, prog: a ? objText(i).filter(o => !o[1]).map(o => o[0]).slice(0, 1).join('') : '', track: 'anos' }; }); },
    wayTarget(key) { if (key !== 'anos' || !on() || !site || st().qOff) return null; const n = qn(), q = Q(), u = site.userData; if (n >= 5) return null; if (boss && !boss.dead) return { x: boss.pos.x, z: boss.pos.z, y: 4, label: boss.name };
      if (sealFoe && !sealFoe.dead) return { x: sealFoe.pos.x, z: sealFoe.pos.z, y: 3, label: sealFoe.name }; if (pylons.length) { const e = pylons.find(e => !e.dead); if (e) return { x: e.pos.x, z: e.pos.z, y: 3, label: 'Law Pylon' }; }
      const mir = { x: u.mir.x, z: u.mir.z, y: 2.6, label: 'Keeper Mirelle Vos' };
      if (n === 0) { if (!q.found) return { x: SX, z: SZ, y: 3, label: 'Ancient Demon Temple' }; const r = u.recs.find(r => !st().recs.includes(r.i)); if (r) return { x: r.x, z: r.z, y: 2.4, label: 'Demon King fragment' }; return mir; }
      if (n === 1) { const s0 = u.sigs.find(s => !(q.tr || []).includes(s.i)); if (s0) return { x: s0.x, z: s0.z, y: 2, label: `Trial: ${s0.n}` }; if (surv) return { x: TX, z: TZ, y: 2, label: 'Survive' }; return mir; }
      if (n === 2) { if (!q.found) return { x: DX, z: DZ, y: 3, label: 'Ancient Destruction Shrine' }; const s0 = u.sealP.find(s => !(q.seals || []).includes(s.i)); if (s0) return { x: s0.x, z: s0.z, y: 2.4, label: s0.n }; return { x: DX, z: DZ, y: 2.6, label: 'The sunken altar' }; }
      if (n === 3) return { x: WX, z: WZ, y: 3, label: !q.found ? 'Hidden sword shrine' : 'Sword altar' };
      return mir; },
    tabs() { return on() ? [{ id: 'quest', label: '📜 Questline', render: (el, refresh) => questTab(el, refresh) }, { id: 'throne', label: '👑 Throne', render: (el, refresh) => throneTab(el, refresh) }] : []; },
    passiveLive() { if (!on()) return null; const pl = K.pl(); const pct = pl ? Math.round(pl.chakra / pl.maxChakra * 100) : 0; return D.h('small', { class: 'muted' }, `Magic ${pct}% · Overflow ${pct > 70 ? 'ON (+15%)' : 'off (above 70%)'} · Source Regeneration ${pl && (pl.cool.an_regen || 0) > 0 ? `recharging ${Math.ceil(pl.cool.an_regen)} s` : 'armed'}`); },
    awakeInfo() { return 'True Demon King on T: 45 Magic, 100 s cooldown, 30 s. +30% damage, magic resistance 35%, Venuzdor costs nothing, Source Regeneration cooldown \u221230%, and one Severing Law per form (T again: a 30 m line, 180 power, ignores block and barriers).'; },
    awakeText() { return 'True Demon King is on T.'; },
    onAwaken() {},
    vx() { if (!on()) return {}; return { kc: tdkT > 0 ? 'an_tdk' : undefined, kw: vzT > 0 ? 'an_venuz' : undefined }; },
    remote(rm, v) { const u = rm.ckv = rm.ckv || {}; if (!rm.model) return; const wantB = v.kw === 'an_venuz', wantH = v.kc === 'an_tdk';
      if (wantB && !u.anB) { u.anB = mkBlade(); rm.model.root.add(u.anB); } if (!wantB && u.anB) { u.anB.parent && u.anB.parent.remove(u.anB); u.anB = null; }
      if (wantH && !u.anH) { u.anH = mkHalo(); rm.model.root.add(u.anH); } if (!wantH && u.anH) { u.anH.parent && u.anH.parent.remove(u.anH); u.anH = null; } if (u.anH) u.anH.userData.r.forEach((r, i) => { r.rotation.x = Math.PI / 2; r.rotation.z += 0.02 * (i ? -1 : 1.5); }); },
    adminRows(el, { card, say, refresh, h }) { const r = st(); el.append(card('👑 Anos', h('div', { class: 'row' },
      h('button', { class: 'btn small', onclick: () => { const n = qn(); if (n >= 5) return; r.q = {}; r.st = n + 1; if (r.st >= 5) { r.chainDone = true; r.awake = true; } if (r.st >= 4) { const p = K.p(); if (!(p.inventory.venuzdor > 0)) S.addItem(p, 'venuzdor', 1); } if (r.st >= 3 && site) site.userData.wg.visible = true; say('Anos quest ' + r.st + ' done'); refresh(); } }, 'Quest +1'),
      h('button', { class: 'btn small', onclick: () => { r.st = 0; r.q = {}; r.recs = []; r.awake = false; r.chainDone = false; say('Anos questline reset'); refresh(); } }, 'Reset line'),
      h('button', { class: 'btn small', onclick: () => { const pl = K.pl(); if (pl) pl.cool.an_regen = 0; say('Source Regeneration re-armed'); } }, 'Re-arm regen')))); },
    _t: { get teles() { return K.teles; }, spawnBoss, startPylons, startTrial, startSurvival, tdk, checkQuest, objText, get boss() { return boss; }, get vzT() { return vzT; }, get pylons() { return pylons; }, get regen() { return regen; }, get trial() { return trial; }, get surv() { return surv; }, get sealFoe() { return sealFoe; }, get site() { return site; }, SX, SZ, TX, TZ, DX, DZ, WX, WZ },
  };
  function throneTab(el, refresh) { const h = D.h, r = st(); const pl = K.pl(); const pct = pl ? pl.chakra / pl.maxChakra : 0;
    el.append(K.ui.sec('Magic · Overflow', K.ui.bar(pct, pct > 0.7 ? '#e8233a' : '#7a3040'), h('p', { class: 'muted' }, `${Math.round(pct * 100)}% Magic. Above 70% your Anos techniques deal +15% (Overflow). Jutsu hits on you are 20% weaker (35% in True Demon King).`)));
    el.append(K.ui.sec('Source Regeneration', h('p', {}, pl && (pl.cool.an_regen || 0) > 0 ? `Recharging: ${Math.ceil(pl.cool.an_regen)} s` : 'Armed: the next hit that would kill you leaves 1 HP and heals 35% over 3 s. It fails within 1.5 s of a spear hit.')));
    el.append(K.ui.sec('Demon King fragments', ...RECS.map(([tt, b], i) => r.recs.includes(i) ? h('details', {}, h('summary', {}, tt), h('p', {}, b)) : h('div', { class: 'muted' }, '🔒 ' + tt.split(' · ')[0]))));
  }
  return rt;
}

// RIMURU clan runtime (Mythical · Predator + Great Sage, 1 in 1,000). Lazy chunk site/ck_rimuru.js, plugged into ck_core (src/ck/core.js).
// Design §2.4 + §3.2: Predator absorbs (capped), the Great Sage analysis + weakness rule, a 12/18-slot mimic library, Adaptation,
// the Cavern of Seven Pools with its 6-stage chain and Ondrava. Every visual is procedural geometry; every sound a synth patch.
import { mkKit } from './lib/kit2.js';
const TEAL = 0x4fe0d2, DARK = 0x20283a, GEL = 0x2fb8c8;
const EL_IC = { fire: '🔥', water: '💧', wind: '🌀', earth: '⛰', lightning: '⚡', yin: '🌑', none: '·', impact: '✊' };
const BOSS_W = { hesh: 'fire', vael: 'lightning' };
const EL_W = { fire: 'water', water: 'lightning', lightning: 'earth', earth: 'wind', wind: 'fire', yin: 'fire', none: null };
// enemy type → element, material, learnable mimic skill
const TYPES = {
  'Rogue Ninja': { el: 'none', mat: 'Torn Cloth', sk: 'mm_flurry' }, Kurogane: { el: 'fire', mat: 'Jonin Ash', sk: 'mm_sub', named: true },
  'Veiled Sentinel': { el: 'yin', mat: 'Veil Thread', sk: 'mm_veil' }, 'Cave Lurker': { el: 'earth', mat: 'Lurker Silk', sk: 'mm_thread' },
  'Glass Moth': { el: 'wind', mat: 'Moth Glass', sk: 'mm_dust' }, 'Stonehide Boar': { el: 'earth', mat: 'Boar Hide', sk: 'mm_hide' },
  'Graveknight Morduun': { el: 'yin', mat: 'Grave Iron', sk: 'mm_wall', named: true }, Ondrava: { el: 'water', mat: 'Tidewyrm Scale', sk: 'mm_tidal', boss: true },
};
const VEL = { leaf: 'fire', sand: 'earth', mist: 'water', cloud: 'lightning', stone: 'earth' };
export const LIB_CAP = (aw, evo) => (aw ? 18 : 12) + (evo >= 2 ? 3 : 0);
const STOMACH = 40;
export function create(KC) {
  const K = mkKit(KC); const game = K.game, D = K.D; const { T3, S, PG, JUTSU_FX, sfx } = D; const V = K.V;
  const st = () => K.p().ck.rimuru; const aw = () => !!st().awake; const on = () => { const p = K.p(); return !!p && p.clan === 'rimuru'; };
  const MIM = D.CKD.CK_MIMIC || {};
  let site = null, boss = null, adds = [], pools = [], caveFoes = [], adaptEl = null, adaptT = 0, elHits = [], sageT = 0, hideT = 0, wallT = 0, veilT = 0, lastTech = [], wings = null, wasOn = false;
  const snd = {
    gulp() { K.noise(0.35, 900, 200, 4, 0.22, 'lowpass'); K.tone('sine', 320, 90, 0.3, 0.18, 0.05); K.tone('sine', 180, 420, 0.12, 0.08, 0.3); },
    blip() { K.tone('square', 1200, 1200, 0.05, 0.04); K.tone('square', 1600, 1600, 0.05, 0.04, 0.07); },
    hiss() { K.noise(0.35, 6000, 2500, 3, 0.2, 'highpass'); K.tone('triangle', 900, 1800, 0.08, 0.06, 0.25); },
    roar() { K.noise(0.9, 300, 80, 0.8, 0.35, 'lowpass'); K.tone('sawtooth', 70, 50, 0.8, 0.12); },
    learn() { [523, 659, 784, 1046].forEach((f, i) => K.tone('triangle', f, f, 0.16, 0.08, i * 0.08)); },
  };
  // ---------- types / eligibility ----------
  const banned = (e) => !e || e.isDummy || e.sbBeast || (e.rinKind && e.rinKind !== 'veiled') || e.celSeal || e.celGuardian || e.celKind || e.examDuel || e.tourney || e.mpFoe || e.duel || e.ckNo || e.team === 'player' || e.ckKind === 'shade';
  const tname = (e) => (e.name || 'Rogue Ninja').replace(/^★ /, '').replace(/ · Lv \d+$/, '');
  function typeOf(e) { const n = tname(e); if (TYPES[n]) return { key: n, ...TYPES[n] };
    const vid = game.vx && game.vx.rt && game.vx.rt.vid; const el = VEL[vid] || 'none';
    if (e.vxElite) return { key: n, el, mat: 'Elite Seal', sk: 'mm_bolt', named: true }; if (e.vxKind || vid) return { key: n, el, mat: 'Village Token', sk: el === 'fire' ? 'mm_fire' : 'mm_flurry' };
    return { key: n, el: 'none', mat: 'Torn Cloth', sk: 'mm_flurry' }; }
  const isBossy = (e) => K.isBossy(e) || (TYPES[tname(e)] || {}).boss;
  const ana = (key) => { const a = st().ana; return a[key] || (a[key] = { an: 0, ab: 0 }); };
  const libHas = (id) => st().lib.find(x => x.id === id);
  const mPow = (l) => l.ult ? 1 : 0.7 + 0.0375 * ((l.m || 1) - 1) + (st().evo >= 3 ? 0.05 : 0) + (qn() >= 4 ? 0.05 : 0);
  const sage = (txt) => { if (sageT > 0) return; sageT = 4; K.toast('🔍 Great Sage: ' + txt, '', true); };
  function addEp(n) { const r = st(); r.ep = (r.ep || 0) + n; if (r.awake) { const ev = r.ep >= 150 ? 3 : r.ep >= 60 ? 2 : 1; if (ev > (r.evo || 1)) { r.evo = ev; snd.learn(); K.toast(`✦ Evolution ${ev === 2 ? 'II' : 'III'} reached: ${ev === 2 ? 'library +3, Black Flame burn +50%' : 'mimic power +5%'}`, 'good'); } } }
  function stomachN() { return Object.values(st().stomach).reduce((a, b) => a + b, 0); }
  // ---------- absorbing ----------
  function absorb(e, live, at) { const r = st(); const t = typeOf(e); const a = ana(t.key); const pl = K.pl();
    if (stomachN() < STOMACH) { r.stomach[t.mat] = (r.stomach[t.mat] || 0) + 1; r.mats = (r.mats || 0) + 1; } else K.toast('Your stomach is full (40). Expel materials in Clan Details → Great Sage', 'warn', true);
    const first = !a.ab; a.ab++; addEp(first ? 5 : 1); if (live) r.liveAbs = (r.liveAbs || 0) + 1; PG.addClanXp(K.p(), 12, 'rimuru');
    // the gel sphere engulfs, then shrinks into your palm
    const s = K.sph(GEL, 1, 0.7); s.position.set(at.x, at.y + 0.8, at.z); game.fx.addMesh(s, 0.8, (m, tt) => { const k = tt / 0.8; m.scale.setScalar(k < 0.4 ? 1.4 : 1.4 * (1 - (k - 0.4) / 0.6) + 0.05); m.position.lerp(V(pl.pos.x, pl.pos.y + 1.1, pl.pos.z), k > 0.4 ? 0.2 : 0); m.material.opacity = 0.7 * (1 - k * 0.5); });
    snd.gulp(); K.dmgText(at, `+${t.mat}`, 'good');
    if (qn() === 0) { const q = Q(); q.abs = q.abs || []; if (!q.abs.includes(t.key)) { q.abs.push(t.key); K.toast(`🫧 Tasted ${t.key} (${q.abs.length}/3 different abilities)`, 'good', true); autosave(); } }
    if (boss && boss.ckKind === 'vael') mark('abs');
    if (qn() < 1) { if (t.sk && MIM[t.sk] && !libHas(t.sk)) sage(`${t.key}: its skill can be learned once Predator awakens (Quest 1).`); return; }
    if (t.sk && MIM[t.sk] && a.ab >= 3 && !libHas(t.sk)) learn(t.sk); else if (t.sk && !libHas(t.sk)) sage(`${t.key}: ${a.ab}/3 absorbs to learn ${MIM[t.sk] ? MIM[t.sk].name : 'its skill'}.`); }
  function learn(id) { const r = st(); const cap = LIB_CAP(dl(), r.evo || 0); if (libN() >= cap) { K.toast(`Library full (${cap}). Digest a skill in Clan Details → Great Sage to learn ${MIM[id].name}`, 'warn'); return false; }
    if (MIM[id].boss && r.lib.some(x => MIM[x.id] && MIM[x.id].boss)) { K.toast('Only one boss skill fits in the library', 'warn'); return false; }
    r.lib.push({ id, m: 1, n: 0 }); if (!r.mimic[0]) r.mimic[0] = id; else if (dl() && !r.mimic[1]) r.mimic[1] = id; snd.learn(); K.toast(`🫧 Learned ${MIM[id].icon} ${MIM[id].name} (Mimic on T)`, 'good'); return true; }
  const libN = () => st().lib.filter(x => !x.ult).length;
  // ---------- techniques ----------
  Object.assign(JUTSU_FX, {
    rm_predator(g, pl) { const r = st(); const rng = aw() ? 8 : 5; const corpses = K.corpses.filter(c => K.near2(pl, c.at.x, c.at.z) < rng);
      if (corpses.length) { const list = dl() ? corpses : [corpses.sort((a, b) => K.near2(pl, a.at.x, a.at.z) - K.near2(pl, b.at.x, b.at.z))[0]];
        for (const c of list) { if (c.boss) { const a = ana(c.t.key); if ((a.an < 3 || PG.clanLevel(K.p(), 'rimuru') < 8) && !K.p().godmode) { K.toast('A boss can only be absorbed after 3 analyses of it and Rimuru mastery 8', 'warn'); continue; } }
          absorb(c.e, false, c.at); K.dropCorpse(c); } return; }
      // live: a non-boss foe under 15% health costs 30 (15 already paid)
      if (qn() < 1 && !K.p().godmode) { K.toast('Nothing to absorb within 5 m. Live absorbs awaken with Quest 1 · The Nameless Slime', 'warn', true); pl.chakra += 15; pl.cool.rm_predator = 0.5; return; }
      const t = K.near(pl.pos, rng).filter(e => !banned(e) && !isBossy(e) && e.hp < e.maxHp * (aw() ? 0.25 : 0.15)).sort((a, b) => a.pos.distanceTo(pl.pos) - b.pos.distanceTo(pl.pos))[0];
      if (!t) { K.toast('Nothing to absorb: a fresh corpse, or a non-boss foe under 15% health, within 5 m', 'warn'); pl.chakra += 15; pl.cool.rm_predator = 0.5; return; }
      if (pl.chakra < 15 && !K.p().godmode) { K.toast('A live absorb costs 30 Magic', 'warn'); pl.chakra += 15; return; } pl.chakra -= K.p().godmode ? 0 : 15;
      const at = t.pos.clone(); t._ckAbs = true; t.stunT = Math.max(t.stunT, 0.8); setTimeout(() => { if (t.dead) return; t.hp = 0; K.kill(t); if (t.ckKind === 'odadd' && boss) boss._eaten = (boss._eaten || 0); absorb(t, true, at); }, 800);
      const s = K.sph(GEL, 1, 0.55); s.position.set(at.x, at.y + 1, at.z); g.fx.addMesh(s, 0.8, (m, tt) => { m.scale.setScalar(0.4 + tt * 1.6); }); },
    rm_sage(g, pl) { const tgt = K.aim(20) || K.cone(pl, 20, 0.6).filter(e => !e.isDummy)[0]; if (!tgt) { K.toast('Nothing to analyze in front of you (20 m)', 'warn'); pl.cool.rm_sage = 1; pl.chakra += 10; return; }
      snd.blip(); tgt.ckAnaT = qn() >= 4 ? 12 : 6; if (tgt === boss && boss.ckKind === 'vael') mark('ana'); if (tgt.ckKind === 'pillar' && tgt.rmNeed === 'ana') pillarOk(tgt); const t = typeOf(tgt); const a = ana(t.key); const first = !a.an; a.an++; if (first) { S.addXp(K.p(), 40 + tgt.level * 5, 'battle'); addEp(2); }
      const ring = new T3.Mesh(new T3.CylinderGeometry(1.1, 1.1, 2.4, 6, 4, true), new T3.MeshBasicMaterial({ color: 0x9ff0ff, wireframe: true, transparent: true, opacity: 0.6 })); ring.position.set(tgt.pos.x, tgt.pos.y + 1.2, tgt.pos.z);
      g.fx.addMesh(ring, 1.0, (m, tt) => { m.position.set(tgt.pos.x, tgt.pos.y + 1.2, tgt.pos.z); m.rotation.y += 0.1; m.scale.y = 0.2 + tt; m.material.opacity = 0.6 * (1 - tt); });
      const w = BOSS_W[tgt.ckKind] || EL_W[t.el]; sageT = 0; sage(`${t.key} · ${Math.round(tgt.hp)}/${tgt.maxHp} HP · element ${EL_IC[t.el]} ${t.el}${w ? ` · weakness ${EL_IC[w]} ${w} (+25%)` : ''} · absorbs ${Math.min(a.ab, 3)}/3${t.sk && MIM[t.sk] ? ' → ' + MIM[t.sk].name : ''}`);
    },
    rm_waterblade(g, pl, jm) { K.aim(16); snd.hiss(); const f = pl.forward(); const o = V(pl.pos.x, pl.pos.y + 1.1, pl.pos.z);
      const cres = new T3.Mesh(new T3.TorusGeometry(0.9, 0.06, 4, 24, Math.PI), K.mat(0x8fd8ff, 0.9)); cres.position.copy(o); cres.rotation.set(Math.PI / 2, 0, -Math.atan2(f.z, f.x) + Math.PI / 2);
      g.fx.addMesh(cres, 0.45, (m, tt) => { m.position.set(o.x + f.x * tt * 36, o.y, o.z + f.z * tt * 36); m.material.opacity = 0.9 * (1 - tt / 0.45); if (Math.random() < 0.6) g.fx.emit(m.position, { n: 1, color: 0xc8f0ff, speed: 0.5, life: 0.4, size: 0.4 }); });
      const hits = g.enemies.filter(e => { if (e.dead) return false; const dx = e.pos.x - pl.pos.x, dz = e.pos.z - pl.pos.z; const along = dx * f.x + dz * f.z; const side = Math.abs(dx * f.z - dz * f.x); return along > 0 && along < 16 && side < 1.2 + (e.radius || 0.5); }).sort((a, b) => a.pos.distanceTo(pl.pos) - b.pos.distanceTo(pl.pos)).slice(0, 3);
      for (const e of hits) K.hit(e, { dmg: 52 * jm, ckEl: 'water', ckTech: 'rm_waterblade', knock: 3 }); },
    rm_blackflame(g, pl, jm) { const t = K.aim(14); const c = t ? t.pos.clone() : V(pl.pos.x + pl.forward().x * 4, pl.pos.y, pl.pos.z + pl.forward().z * 4); snd.roar(); g.shake(0.25);
      const fl = new T3.Group(); fl.position.copy(c); for (let i = 0; i < 9; i++) { const cn = new T3.Mesh(new T3.ConeGeometry(0.5, 2.2, 6), new T3.MeshBasicMaterial({ color: i % 3 ? 0x0a0610 : 0x7a30c0, transparent: true, opacity: 0.85 })); const a = i / 9 * 6.283; cn.position.set(Math.cos(a) * 2.4, 1.1, Math.sin(a) * 2.4); fl.add(cn); }
      g.fx.addMesh(fl, 1.0, (m, tt) => { m.scale.set(1 + tt, 1 - tt * 0.6, 1 + tt); m.children.forEach(o => o.material.opacity = 0.85 * (1 - tt)); }); K.ring(c, 0x7a30c0, 0.5, 7, 0.6); g.fx.emit(V(c.x, c.y + 0.5, c.z), { n: 30, color: 0x120818, color2: 0x8a40d0, speed: 4, up: 4, life: 0.9, size: 0.9 });
      const burn = 8 * (st().evo >= 2 ? 1.5 : 1) * jm; for (const e of K.near(c, 7, true)) { K.hit(e, { dmg: 85 * jm, ckEl: 'fire', ckTech: 'rm_blackflame', knock: 5 }); e.ckBurn = { t: 4, d: burn, tick: 1 }; } },
  });
  // ---------- Mimic (T) ----------
  function mimicId() { const r = st(); return r.mimic[r.mimicSel && dl() ? 1 : 0] || null; }
  function mimicCast() { const pl = K.pl(), p = K.p(); if (qn() < 1 && !p.godmode) { K.toast('Mimic awakens with Quest 1 · The Nameless Slime', 'warn', true); return; } const id = mimicId(); if (!id) { K.toast(st().lib.length ? 'Equip a skill to Mimic in Clan Details → Great Sage' : 'Mimic is empty: absorb 3 of a kind to learn its skill', 'warn'); return; }
    const m = MIM[id], l = libHas(id); if (!m || !l) return; const cd = Math.max(6, m.cd) * (qn() >= 4 && !m.ult ? 0.8 : 1); const key = 'ck_mm'; if ((pl.cool[key] || 0) > 0 && !p.godmode) { K.toast(`Mimic recharging (${Math.ceil(pl.cool[key])}s)`, 'warn', true); return; }
    if (pl.chakra < m.cost && !p.godmode) { K.toast(`Not enough Magic (${m.cost})`, 'warn'); sfx.error(); return; } if (pl.stunT > 0 || pl.dead) return;
    pl.chakra -= p.godmode ? 0 : m.cost; pl.cool[key] = cd; const pw = m.pw * mPow(l) * (pl.d.jutsuMul || 1); l.n = (l.n || 0) + 1; const nm = Math.min(5, 1 + Math.floor(l.n / 4)); if (nm > (l.m || 1)) { l.m = nm; K.toast(`${m.icon} ${m.name} reached mimic mastery ${nm}`, 'good', true); }
    const g = game, f = pl.forward(); const at = V(pl.pos.x, pl.pos.y + 1, pl.pos.z); K.puff(at, TEAL, 10); const tag = { ckEl: m.el, ckTech: id };
    ({ mm_flurry() { K.aim(12); for (const e of K.cone(pl, 12, 0.7).slice(0, 4)) for (let i = 0; i < 3; i++) setTimeout(() => K.hit(e, { dmg: pw / 3, ...tag }), i * 90); sfx.swing(); },
      mm_fire() { const t = K.aim(16); const c = t ? t.pos : V(pl.pos.x + f.x * 6, pl.pos.y, pl.pos.z + f.z * 6); K.flash(V(c.x, c.y + 1, c.z), 0xff7030, 2.5); for (const e of K.near(c, 3.5, true)) K.hit(e, { dmg: pw, knock: 6, ...tag }); K.noise(0.5, 1500, 300, 1, 0.3, 'lowpass'); },
      mm_sub() { pl.invulnT = Math.max(pl.invulnT, 0.45); pl.pos.x -= f.x * 6; pl.pos.z -= f.z * 6; K.puff(at, 0xd8c8a0, 18); K.tone('triangle', 600, 200, 0.15, 0.1); },
      mm_veil() { veilT = 3; for (const e of K.near(pl.pos, 30)) { if (e.aggro && !isBossy(e)) e.aggro = false; } K.tone('sine', 900, 300, 0.6, 0.08); },
      mm_thread() { const t = K.aim(12); if (t) { K.hit(t, { dmg: pw, ...tag }); t.stunT = Math.max(t.stunT, isBossy(t) ? 0.4 : 2.2); K.ring(t.pos, 0xe0e0e0, 0.2, 1.6, 0.5); } },
      mm_dust() { for (const e of K.cone(pl, 8, 0.5)) { K.hit(e, { dmg: pw, ...tag }); e.stunT = Math.max(e.stunT, isBossy(e) ? 0.3 : 1.2); } g.fx.emit(V(at.x + f.x * 3, at.y, at.z + f.z * 3), { n: 24, color: 0xe8f8ff, speed: 4, life: 0.6, size: 0.4 }); },
      mm_hide() { hideT = 6; K.ring(pl.pos, 0x9a8a70, 0.3, 2, 0.5); },
      mm_bolt() { const t = K.aim(18); if (t) { K.hit(t, { dmg: pw, knock: 3, ...tag }); K.flash(V(t.pos.x, t.pos.y + 1, t.pos.z), 0xfff070, 1.2); } },
      mm_wall() { wallT = 4; K.ring(pl.pos, 0x8a8aa0, 0.3, 1.8, 0.6); },
      mm_ult() { ultCast(pw); },
      mm_tidal() { g.shake(0.4); K.ring(pl.pos, 0x3a90ff, 0.5, 8, 0.8); for (const e of K.near(pl.pos, 8, true)) K.hit(e, { dmg: pw, knock: 12, launch: 4, ...tag }); K.noise(1.2, 400, 80, 0.6, 0.4, 'lowpass'); },
    })[id]?.();
  }
  // ---------- questline: The Great Evolution (5 quests). p.ck.rimuru.st = quests done (0-5), p.ck.rimuru.q = the active quest's progress, reset on each claim ----------
  const RL = (x, z) => (D.rel ? D.rel('rimuru', x, z) : [x, z]); // 1.2 open world: the site group stands in the Seven Pools Grotto (eastern wilds)
  const [SX, SZ] = RL(10, 172);   // Cavern of Seven Pools
  const [WX, WZ] = RL(-48, 146); /* v1.118: moved inside the world edge (it was at z 196, past the ±192 limit) */  // Ancient Wisdom Shrine
  const [VX, VZ] = RL(28, 142); /* v1.118: moved inside the world edge (was 44,206) */   // World System Temple (rises after quest 3)
  const DENS = [{ x: SX + 38, z: SZ - 20, k: 'grumhal', n: 'Den of the Stonehide Matriarch' }, { x: SX - 40, z: SZ + 14, k: 'seravel', n: 'Nest of the Glasswing Queen' }];
  const FRAGS = [[SX + 24, SZ + 14], [SX - 26, SZ - 22], [SX + 44, SZ + 6], [SX - 20, SZ + 14], [SX + 14, SZ - 40]]; /* v1.118: fragments 1 and 4 moved inside the world edge */
  const JOURNALS = [
    ['Pool-warden\u2019s Journal I', 'Day one. Something in the seventh pool tasted the lamp oil and then the lamp. It did not break anything. It simply had it, and then it was gone.\nIt came back the next night shaped a little like the lamp.'],
    ['Pool-warden\u2019s Journal II', 'It speaks now, or something inside it does: a calm voice that counts. "Analysis complete." It learned to throw the cave moths\u2019 dust after eating three of them.\nIt does not want to hurt us. It wants to understand.'],
    ['Pool-warden\u2019s Journal III', 'We sealed the old tidewyrm under the deepest pool generations ago. The gel-child swims down there sometimes. I think it is learning the wyrm too.\nIf it ever eats what it learns from, it will become something the old songs called a Demon Lord.'],
  ];
  const QL = [ // name, level, intro, objectives [id, text], boss, rewards
    ['The Nameless Slime', 10, 'Something small and blue keeps watching you from the Cavern of Seven Pools, far south of the village. Pool-warden Tessaly says it has no name yet.',
      [['found', 'Find the mysterious slime in the cavern'], ['kills', 'Defeat 10 monsters'], ['abs', 'Absorb 3 different monster abilities (Predator, 5)'], ['boss', 'Defeat the Monster Guardian']], 'Brugg, the Cavern Maw · tongue lash that drags you in, belly slams, acid spit; swallows cave beasts below half health',
      ['Predator: live absorbs (foes under 15%) and skill learning (3 of a kind)', 'Mimic (T) and the monster evolution system (EP)', '+600 ryo · +900 XP']],
    ['The Great Sage', 15, 'West of the cavern, an older shrine hums with a counting voice. It will only speak to someone who can think.',
      [['found', 'Locate the Ancient Wisdom Shrine'], ['trials', 'Complete 4 intelligence trials'], ['boss', 'Defeat the Wisdom Guardian']], 'Ostrel, the Wisdom Warden · glyph barrages, a rune prison, and mirror images that shield it below half health',
      ['Great Sage (6): analysis, weakness reveal (+25%)', 'Improved cooldown management: clan techniques recharge 7% faster', '+1,200 ryo · +1,800 XP']],
    ['The Demon Lord Evolution', 20, 'Tessaly found the old songs: five evolution fragments, three great beasts, and a ritual at the seventh pool.',
      [['frags', 'Collect 5 evolution fragments'], ['bosses', 'Defeat 3 powerful monster bosses'], ['ritual', 'Complete the Demon Lord awakening ritual']], 'Ondrava the Sealed Tidewyrm, Grumhal the Stonehide Matriarch and Seravel the Glasswing Queen · each with its own den and attacks',
      ['Demon Lord transformation: light wings, a second Mimic slot (B), library 12 \u2192 18', 'Stats +4% jutsu, +4% melee', 'Advanced Predator: absorbs every corpse within 5 m; Black Flame (8) unlocked']],
    ['The Voice of the World', 24, 'Since the ritual a temple floats north-east of the pools that no map shows. A voice inside it speaks to the whole world at once.',
      [['found', 'Locate the hidden World System Temple'], ['skill', 'Complete the Ancient Skill Trial'], ['boss', 'Defeat the World Guardian']], 'Hesh, Arbiter of the World Voice · System Notices that cover the ground, Recompile (throws your own last technique back), Silence; a shield that only an analyzed weakness breaks',
      ['Sage Ascendant: analysis lasts 12 s, weakness +35%, cooldowns 12% faster', 'Enhanced ability control: Mimic power +5%, Mimic recharge 20% faster', '+3,000 ryo · +4,000 XP']],
    ['The Ultimate Existence', 28, 'At the World System Temple the first slime that ever lived is waiting. It wants to see what you became.',
      [['boss', 'Challenge the Ultimate Evolution Guardian'], ['ph', 'Complete 3 increasingly difficult combat phases'], ['mast', 'Demonstrate mastery: absorb, analyze, Mimic and a weakness hit in the fight']], 'Vael, the First Hunger · phase 1 gel slams and splits, phase 2 devours you and its own spawn, phase 3 adapts to anything you repeat; it cannot fall until you prove your mastery',
      ['Ciela awakening: the Ultimate Skill system (Devouring Tempest, on Mimic)', 'Advanced absorption (8 m, foes under 25%), enhanced regeneration', 'Title: Demon Lord of the Seven Pools · +6,000 ryo']],
  ];
  const TESS = ['You hear it too? Something small lives in the cavern now. Find it. Be kind to it.', 'Ask the old shrine to the west. It only talks to clever things.', 'Fragments, beasts, then the seventh pool. The old songs were very sure about the order.', 'The temple that isn\u2019t on any map. You saw it too.', 'Go. Whatever waits there has waited a long time.', 'You became what the songs feared, and you are still kind. Good.'];
  const PIP = ['...blub? You can hear me? Nobody hears me. I have no name.', 'Eat with me! Ten monsters, and taste three different kinds. Then the Maw will come, it always comes when someone eats in its cave.', 'The Maw is here! Tell me when you\u2019re ready. (Talk again to wake it.)', 'You\u2019re me, sort of. Bigger. With a voice inside that counts. Hi!'];
  const qn = () => Math.min(5, K.stage('rimuru')); const Q = () => { const r = st(); if (!r.q || typeof r.q !== 'object') r.q = {}; return r.q; };
  const dl = () => !!(st().dl || st().awake); // Demon Lord form (quest 3); awake = Ciela (quest 5)
  const lvlOk = (n) => { const p = K.p(); return p.level >= n || p.godmode; };
  let ritual = null, skillT = null, trialUI = null, lock = {};
  function autosave() { try { window.SL && window.SL.autosave && window.SL.autosave(); } catch (e) {} }
  function buildSite(scene) { if (site && site.parent) site.parent.remove(site); site = null; if (!scene || !on()) return;
    const g = new T3.Group(); g.name = 'ckRimuruSite'; scene.add(g); site = g; const rock = D.toon(0x2a3440), rock2 = D.toon(0x1e2630);
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; const r = 17 + (i % 3); const x = SX + Math.cos(a) * r, z = SZ + Math.sin(a) * r; if (i === 5 || i === 6) continue; const h = 3 + (i * 7 % 4);
      const m = new T3.Mesh(new T3.IcosahedronGeometry(1.7, 0), i % 2 ? rock : rock2); m.scale.set(1, h / 4.2, 1); m.position.set(x, D.groundAt(x, z) + h * 0.3, z); m.rotation.y = a; g.add(m); D.addCollider(x, z, 1.4); }
    const ps = [];
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.4; const r = i === 6 ? 0 : 9; const x = SX + Math.cos(a) * r, z = SZ + Math.sin(a) * r; const y = D.groundAt(x, z);
      const pool = new T3.Mesh(new T3.CircleGeometry(i === 6 ? 3.6 : 2.2, 28), new T3.MeshBasicMaterial({ color: i === 6 ? 0x1a6a9a : 0x3fd0c8, transparent: true, opacity: 0.75 })); pool.rotation.x = -Math.PI / 2; pool.position.set(x, y + 0.06, z); g.add(pool); ps.push(pool);
      const gl = K.glow(i === 6 ? 0x3a90ff : TEAL, 4, 0.35); gl.position.set(x, y + 0.6, z); g.add(gl); }
    for (let i = 0; i < 9; i++) { const a = i * 2.1; const x = SX + Math.cos(a) * (5 + i % 4 * 2.5), z = SZ + Math.sin(a) * (5 + i % 4 * 2.5); const c = new T3.Mesh(new T3.OctahedronGeometry(0.5 + (i % 3) * 0.25, 0), new T3.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.8 })); c.position.set(x, D.groundAt(x, z) + 0.6, z); c.scale.y = 2; g.add(c); }
    const tess = K.npc(g, SX + 4, SZ - 12, 'Pool-warden Tessaly', { body: 'female', hairstyle: 'long', hair: '#9fe8e0', outfit: '#2a4a5a' }, '#9ff0ff');
    const jr = JOURNALS.map(([t, b], i) => { const a = i / 3 * 6.283 + 0.2; /* v1.118: was +1, which put journal III 1 m from Tessaly */ const x = SX + Math.cos(a) * 13, z = SZ + Math.sin(a) * 13; const tb = K.tablet(g, x, z, TEAL, 0x2a3a48); return { ...tb, i, t, b }; });
    // the nameless slime: a little gel body with two eyes that bobs by the third pool
    const pip = new T3.Group(); const body = new T3.Mesh(new T3.SphereGeometry(0.55, 18, 12), new T3.MeshBasicMaterial({ color: 0x5fd8f0, transparent: true, opacity: 0.85 })); body.scale.y = 0.75; body.position.y = 0.42; pip.add(body);
    for (const s of [-1, 1]) { const ey = new T3.Mesh(new T3.SphereGeometry(0.07, 8, 6), new T3.MeshBasicMaterial({ color: 0x10202a })); ey.position.set(s * 0.17, 0.55, 0.45); pip.add(ey); }
    const px = SX - 6, pz = SZ - 5; pip.position.set(px, D.groundAt(px, pz), pz); g.add(pip);
    // Ancient Wisdom Shrine: a ring of pale columns, a counting stone and 4 trial pedestals
    const ws = new T3.Group(); const stone = D.toon(0xc8d4dc), dark = D.toon(0x3a4452);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const x = WX + Math.cos(a) * 9, z = WZ + Math.sin(a) * 9; const c = new T3.Mesh(new T3.CylinderGeometry(0.45, 0.55, 5, 8), stone); c.position.set(x, D.groundAt(x, z) + 2.5, z); ws.add(c); D.addCollider(x, z, 0.6); }
    const top = new T3.Mesh(new T3.TorusGeometry(9, 0.35, 6, 40), stone); top.rotation.x = Math.PI / 2; top.position.set(WX, D.groundAt(WX, WZ) + 5.2, WZ); ws.add(top);
    const ped = [0, 1, 2, 3].map(i => { const a = i / 4 * 6.283 + 0.785; const x = WX + Math.cos(a) * 5, z = WZ + Math.sin(a) * 5; const y = D.groundAt(x, z); const b = new T3.Mesh(new T3.CylinderGeometry(0.6, 0.8, 1.1, 6), dark); b.position.set(x, y + 0.55, z); ws.add(b);
      const gem = new T3.Mesh(new T3.OctahedronGeometry(0.35, 0), new T3.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.9 })); gem.position.set(x, y + 1.5, z); ws.add(gem); return { x, z, gem, i }; });
    const eye = K.glow(0xbff8ff, 3, 0.5); eye.position.set(WX, D.groundAt(WX, WZ) + 2.2, WZ); ws.add(eye); g.add(ws);
    // World System Temple: floating rings of glass monoliths, hidden until quest 3
    const wt = new T3.Group(); const glass = new T3.MeshBasicMaterial({ color: 0xbff0ff, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; const x = VX + Math.cos(a) * 11, z = VZ + Math.sin(a) * 11; const m = new T3.Mesh(new T3.BoxGeometry(1.2, 6 + (i % 3), 0.5), glass); m.position.set(x, D.groundAt(x, z) + 4.2, z); m.rotation.y = -a; wt.add(m); }
    for (let i = 0; i < 3; i++) { const ring = new T3.Mesh(new T3.TorusGeometry(4 + i * 2.2, 0.08, 4, 48), K.mat(0x9ff0ff, 0.6)); ring.position.set(VX, D.groundAt(VX, VZ) + 7 + i * 1.4, VZ); ring.rotation.x = Math.PI / 2 + i * 0.3; wt.add(ring); }
    const disc = new T3.Mesh(new T3.CircleGeometry(7, 40), K.mat(0x4fe0d2, 0.25)); disc.rotation.x = -Math.PI / 2; disc.position.set(VX, D.groundAt(VX, VZ) + 0.07, VZ); wt.add(disc); wt.visible = qn() >= 3; g.add(wt);
    // dens of the two great beasts (quest 3) and the 5 evolution fragments
    const dens = DENS.map(d => { const y = D.groundAt(d.x, d.z); const m = new T3.Mesh(new T3.IcosahedronGeometry(1.4, 0), rock2); m.position.set(d.x, y + 0.9, d.z); g.add(m); D.addCollider(d.x, d.z, 1.3); const gl = K.glow(d.k === 'grumhal' ? 0xd0a070 : 0xe8f8ff, 3, 0.35); gl.position.set(d.x, y + 2.6, d.z); g.add(gl); return { ...d, gl }; });
    const frs = FRAGS.map(([x, z], i) => { const m = new T3.Mesh(new T3.OctahedronGeometry(0.45, 0), new T3.MeshBasicMaterial({ color: 0x7af0ff, transparent: true, opacity: 0.95 })); m.position.set(x, D.groundAt(x, z) + 1.1, z); m.scale.y = 1.8; g.add(m); return { x, z, m, i }; });
    const bc = K.beacon(g, SX, SZ, TEAL, 22);
    site.userData = { tess, jr, ps, pip, px, pz, ped, ws, wt, dens, frs, bc }; refreshSite(); spawnCave(); }
  function refreshSite() { if (!site) return; const u = site.userData, n = qn(), q = Q(); u.wt.visible = n >= 3; for (const f of u.frs) f.m.visible = n === 2 && !(q.fr || []).includes(f.i); for (const d of u.dens) d.gl.visible = n === 2 && !(q.bs || []).includes(d.k);
    for (const pd of u.ped) pd.gem.material.color.set((n > 1 || (n === 1 && (q.tr || []).includes(pd.i))) ? 0x4fe0d2 : 0x9ff0ff); }
  const CAVE = [['Cave Lurker', 'earth', '#b8a080', 1.0, 260, 11], ['Glass Moth', 'wind', '#e0f8ff', 0.8, 150, 9], ['Stonehide Boar', 'earth', '#a08a70', 1.2, 420, 13]];
  function spawnCave() { for (const e of caveFoes) K.kill(e.e); caveFoes = CAVE.flatMap((c, i) => [0, 1].map(j => ({ c, t: i * 0.5 + j, e: null, a: (i * 2 + j) / 6 * 6.283 + 0.2 }))); }
  function caveTick(dt, pl) { const near = K.near2(pl, SX, SZ) < 70; for (const f of caveFoes) { if (f.e && !f.e.dead) { if (!near) { K.kill(f.e); f.e = null; } continue; } if (f.e && f.e.dead) { f.e = null; f.t = 8; } /* C11: 20 -> 8 s (floor) */ f.t -= dt; if (f.t > 0 || !near) continue; if (Math.hypot(pl.pos.x - (SX + Math.cos(f.a) * 13.5), pl.pos.z - (SZ + Math.sin(f.a) * 13.5)) < 15) { f.t = 3; continue; } /* C11: never on top of the player */
      const [n, el, col, sc, hp, lv] = f.c; f.e = K.foe({ at: V(SX + Math.cos(f.a) * 13.5, 0, SZ + Math.sin(f.a) * 13.5), name: n, color: col, hp, dmg: 7 + lv * 0.6, level: lv, scale: sc, tint: col, ckKind: 'cave' }); f.e.adminSpawn = true; } }
  // ---------- bosses (one at a time): Brugg, Ostrel, Ondrava, Grumhal, Seravel, Hesh, Vael ----------
  const BOSSES = {
    brugg: { at: () => V(SX, 0, SZ + 7), name: 'Brugg, the Cavern Maw', color: '#8fb070', hp: 2400, dmg: 14, level: 12, speed: 3.8, scale: 1.8, sub: 'Monster Guardian · Quest 1', tint: '#2a3a20', say: 'GRRLLB. Who eats in MY cave?' },
    ostrel: { at: () => V(WX, 0, WZ + 2), name: 'Ostrel, the Wisdom Warden', color: '#e0e8ff', hp: 3600, dmg: 16, level: 17, speed: 4.2, scale: 1.4, sub: 'Wisdom Guardian · Quest 2', tint: '#3a4458', say: 'Answers are easy. Survive the question.' },
    ondrava: { at: () => V(SX, 0, SZ), name: 'Ondrava', color: '#7fc8ff', hp: 6000, dmg: 22, level: 22, speed: 4.2, scale: 1.7, sub: 'Great Beast 1 of 3 · Quest 3 · The Sealed Tidewyrm', tint: '#2a6aa0', say: 'Another little thing that eats. Let us see who learns faster.' },
    grumhal: { at: () => V(DENS[0].x, 0, DENS[0].z + 4), name: 'Grumhal, the Stonehide Matriarch', color: '#c8a070', hp: 5200, dmg: 22, level: 21, speed: 4.6, scale: 1.9, sub: 'Great Beast · Quest 3', tint: '#4a3420', say: 'My herd. My den. My stone.' },
    seravel: { at: () => V(DENS[1].x, 0, DENS[1].z + 4), name: 'Seravel, the Glasswing Queen', color: '#f0fbff', hp: 4600, dmg: 20, level: 21, speed: 5.2, scale: 1.5, sub: 'Great Beast · Quest 3', tint: '#7aa8c0', say: 'Look at me. Look closer. Closer.' },
    hesh: { at: () => V(VX, 0, VZ + 3), name: 'Hesh, Arbiter of the World Voice', color: '#ffffff', hp: 7200, dmg: 22, level: 25, speed: 4.6, scale: 1.5, sub: 'World Guardian · Quest 4', tint: '#bfe8ff', say: 'NOTICE. AN INDIVIDUAL IS ATTEMPTING TO EVOLVE.' },
    vael: { at: () => V(VX, 0, VZ + 3), name: 'Vael, the First Hunger', color: '#40d8e8', hp: 9500, dmg: 23, level: 29, speed: 5, scale: 1.7, sub: 'Ultimate Evolution Guardian · Quest 5', tint: '#0a2a30', say: 'Little one. Show me everything you ate.' },
  };
  function spawnBoss(k) { despawnBoss(); const b = BOSSES[k]; const e = K.foe({ at: b.at(), name: b.name, color: b.color, hp: b.hp, dmg: b.dmg, level: b.level, speed: b.speed, scale: b.scale, boss: b.sub, tint: b.tint, ckKind: k });
    e.rmHome = V(e.pos.x, 0, e.pos.z); e.ckBoss = b.sub; boss = e; K.say(b.name.split(',')[0], b.say); K.bossIntro && K.bossIntro(b.name, b.sub);
    if (k === 'ondrava') { e.vortexT = 6; e.addT = 8; const fins = new T3.Group(); for (let i = 0; i < 5; i++) { const fin = new T3.Mesh(new T3.ConeGeometry(0.18, 0.9, 4), K.mat(0x7fd0ff, 0.9, false)); fin.position.set(0, 1.9 - i * 0.28, -0.2 - i * 0.12); fin.rotation.x = -0.6; fins.add(fin); } e.model.root.add(fins); }
    if (k === 'brugg') { const belly = new T3.Mesh(new T3.SphereGeometry(0.9, 14, 10), new T3.MeshBasicMaterial({ color: 0xa8d080, transparent: true, opacity: 0.6 })); belly.position.set(0, 0.9, 0.25); belly.scale.set(1.2, 0.9, 1); e.model.root.add(belly); }
    if (k === 'ostrel' || k === 'hesh') { const ring = new T3.Mesh(new T3.TorusGeometry(0.9, 0.05, 4, 32), K.mat(k === 'hesh' ? 0xffffff : 0xbff0ff, 0.85)); ring.position.y = 2.6; ring.rotation.x = Math.PI / 2; e.model.root.add(ring); e.rmHalo = ring; }
    if (k === 'seravel') { const w = mkWings(); w.scale.setScalar(1.6); e.model.root.add(w); }
    if (k === 'grumhal') { for (const s of [-1, 1]) { const tusk = new T3.Mesh(new T3.ConeGeometry(0.12, 0.7, 6), K.mat(0xf0e8d0, 1, false)); tusk.position.set(s * 0.25, 1.2, 0.5); tusk.rotation.x = 1.2; e.model.root.add(tusk); } }
    if (k === 'vael') { e.ckNoDie = true; e.rmLast = []; const core = K.glow(0x40f0ff, 2.2, 0.8); core.position.y = 1.3; e.model.root.add(core); const shell = new T3.Mesh(new T3.SphereGeometry(1.1, 16, 12), new T3.MeshBasicMaterial({ color: 0x40d8e8, transparent: true, opacity: 0.3 })); shell.position.y = 1.2; e.model.root.add(shell); }
    return e; }
  function despawnBoss() { if (boss && !boss.dead) K.kill(boss); for (const a of adds) K.kill(a); for (const q of pools) game.scene.remove(q.m); boss = null; adds = []; pools = []; K.clearTele(); K.bossBar(null); }
  const hitP = (e, dmg, x) => (p) => D.applyHit(game, p, { from: e, dmg, kind: 'jutsu', ...(x || {}) });
  const slam = (e, at, r, dmg, delay, col, x) => K.tele(V(at.x, 0, at.z), r, col, delay, hitP(e, dmg, x));
  const line = (e, pl, len, w, dmg, delay, col, x) => { const dx = pl.pos.x - e.pos.x, dz = pl.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1; K.teleLine(e.pos, V(dx / d, 0, dz / d), len, w, col, delay, hitP(e, dmg, x)); };
  const spawnAdd = (e, name, col, hp, lv, kind = 'rmadd') => { const a = Math.random() * 6.283; const ad = K.foe({ at: V(e.pos.x + Math.cos(a) * 5, 0, e.pos.z + Math.sin(a) * 5), name, color: col, hp, dmg: 8 + lv * 0.3, level: lv, scale: 0.75, tint: col, ckKind: kind }); ad.aggro = true; adds.push(ad); return ad; };
  const PATS = {
    brugg: (e) => [
      { id: 'tongue', cd: 7, min: 3, max: 16, w: 2, fn: (e, pl) => line(e, pl, 16, 0.8, 18, 0.8, 0xc06080, { pull: 1, onPull: 1 }) },
      { id: 'belly', cd: 6, max: 7, w: 2, fn: (e) => slam(e, e.pos, 5, 30, 1.1, 0xa8d080, { launch: 5 }) },
      { id: 'acid', cd: 8, max: 20, fn: (e, pl) => { for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, d = i ? 2.5 : 0; slam(e, V(pl.pos.x + Math.cos(a) * d, 0, pl.pos.z + Math.sin(a) * d), 1.6, 16, 1.0, 0x9ff060, { el: 'earth' }); } } }],
    ostrel: (e) => [
      { id: 'glyph', cd: 6, max: 22, w: 2, fn: (e, pl) => { const dx = pl.pos.x - e.pos.x, dz = pl.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1; for (let i = 1; i <= 5; i++) slam(e, V(e.pos.x + dx / d * i * 3, 0, e.pos.z + dz / d * i * 3), 1.5, 18, 0.6 + i * 0.15, 0xbff0ff); } },
      { id: 'prison', cd: 10, max: 18, fn: (e, pl) => slam(e, pl.pos, 2.4, 14, 1.2, 0x8090ff, { stun: 1.6 }) },
      { id: 'ring', cd: 8, max: 6, fn: (e) => slam(e, e.pos, 5.5, 26, 1.0, 0xe0e8ff, { knock: 9 }) }],
    ondrava: (e) => [
      { id: 'vortex', cd: 11, max: 30, w: 2, fn: (e, pl) => { const x = pl.pos.x, z = pl.pos.z; const m = new T3.Mesh(new T3.RingGeometry(0.5, 4, 32, 1, 0, 5.5), K.mat(0x3a90ff, 0.55)); m.rotation.x = -Math.PI / 2; m.position.set(x, D.groundAt(x, z) + 0.08, z); game.scene.add(m); pools.push({ m, x, z, t: 5 }); K.say('Ondrava', 'Come closer.'); } },
      { id: 'tidal', cd: 7, max: 9, fn: (e) => slam(e, e.pos, 6, 28, 1.1, 0x3a90ff, { el: 'water', knock: 8 }) },
      { id: 'jet', cd: 6, min: 4, max: 20, fn: (e, pl) => line(e, pl, 20, 1.0, 24, 0.8, 0x7fc8ff, { el: 'water' }) }],
    grumhal: (e) => [
      { id: 'charge', cd: 8, min: 5, max: 24, w: 2, fn: (e, pl) => { const tx = pl.pos.x, tz = pl.pos.z, dx = tx - e.pos.x, dz = tz - e.pos.z, d = Math.hypot(dx, dz) || 1; K.teleLine(e.pos, V(dx / d, 0, dz / d), d + 3, 1.5, 0xd0a070, 0.8, hitP(e, 34, { kind: 'melee', knock: 10 })); setTimeout(() => { if (!e.dead) { e.pos.x = tx - dx / d; e.pos.z = tz - dz / d; K.puff(e.pos, 0xc8a070, 24); } }, 820); } },
      { id: 'quake', cd: 9, max: 10, fn: (e) => { for (let i = 0; i < 3; i++) setTimeout(() => { if (!e.dead) slam(e, e.pos, 3 + i * 2.5, 18, 0.7, 0xb09060, { launch: 3, el: 'earth' }); }, i * 450); } },
      { id: 'herd', cd: 16, max: 30, fn: (e) => { if (adds.filter(a => !a.dead).length < 3) for (let i = 0; i < 2; i++) spawnAdd(e, 'Stonehide Boarlet', '#a08a70', 260, 18); } }],
    seravel: (e) => [
      { id: 'dust', cd: 9, max: 14, w: 2, fn: (e, pl) => { slam(e, pl.pos, 4, 12, 1.0, 0xe8f8ff, { el: 'wind', stun: 0.8 }); } },
      { id: 'dive', cd: 7, min: 4, max: 22, fn: (e, pl) => { const tx = pl.pos.x, tz = pl.pos.z; slam(e, V(tx, 0, tz), 2.6, 30, 1.0, 0xbff0ff); setTimeout(() => { if (!e.dead) { e.pos.x = tx; e.pos.z = tz; } }, 950); } },
      { id: 'shards', cd: 8, max: 26, fn: (e, pl) => { for (let i = 0; i < 6; i++) { const a = Math.random() * 6.283, d = 1 + Math.random() * 5; slam(e, V(pl.pos.x + Math.cos(a) * d, 0, pl.pos.z + Math.sin(a) * d), 1.3, 14, 0.9 + i * 0.12, 0xffffff); } } }],
    hesh: (e) => [
      { id: 'notice', cd: 9, max: 30, w: 2, fn: (e, pl) => { K.toast('🔔 NOTICE: AREA DENIAL', 'warn', true); const safe = Math.floor(Math.random() * 9); for (let i = 0; i < 9; i++) { if (i === safe) continue; const gx = (i % 3 - 1) * 4.2, gz = (Math.floor(i / 3) - 1) * 4.2; slam(e, V(pl.pos.x + gx, 0, pl.pos.z + gz), 2.2, 22, 1.4, 0xffffff); } } },
      { id: 'recompile', cd: 8, min: 3, max: 22, fn: (e, pl) => { const el = e.rmCopy || 'none'; K.say('Hesh', `RECOMPILING: ${el.toUpperCase()}.`); line(e, pl, 22, 1.2, 26, 0.8, el === 'fire' ? 0x9a40d0 : el === 'water' ? 0x4aa0ff : 0xbfe8ff, { el }); } },
      { id: 'silence', cd: 12, max: 9, fn: (e) => slam(e, e.pos, 6, 10, 1.1, 0x8888aa, { rmSilence: 1 }) }],
    vael: (e) => { const ph = e.ckPhaseN || 1; const P = [
      { id: 'gel', cd: 6, max: 9, w: 2, fn: (e) => slam(e, e.pos, 4.5 + ph, 28 + ph * 4, 1.0, 0x40d8e8, { launch: 4 }) },
      { id: 'split', cd: 8, max: 26, fn: (e, pl) => { for (let i = 0; i < 2 + ph; i++) { const a = Math.random() * 6.283, d = i ? 3 : 0; slam(e, V(pl.pos.x + Math.cos(a) * d, 0, pl.pos.z + Math.sin(a) * d), 1.8, 18, 0.9, 0x70f0ff); } } }];
      if (ph >= 2) P.push({ id: 'devour', cd: 10, min: 3, max: 18, w: 2, fn: (e, pl) => line(e, pl, 18, 1.0, 30, 0.9, 0x0a3a40, { rmDevour: 1 }) }, { id: 'spawn', cd: 14, max: 40, fn: (e) => { if (adds.filter(a => !a.dead).length < 3) for (let i = 0; i < 2; i++) spawnAdd(e, 'First Gel', '#70f0ff', 300, 26); } });
      if (ph >= 3) P.push({ id: 'storm', cd: 9, max: 40, fn: (e, pl) => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; slam(e, V(pl.pos.x + Math.cos(a) * 4, 0, pl.pos.z + Math.sin(a) * 4), 1.7, 20, 1.0 + (i % 2) * 0.4, 0x40f0ff); } } });
      return P; },
  };
  const BOSS_OF = { brugg: 0, ostrel: 1, ondrava: 2, grumhal: 2, seravel: 2, hesh: 3, vael: 4 };
  function bossTick(dt, pl) { K.updTele(dt); const e = boss; if (!e) { K.bossBar(null); return; } if (e.dead) { boss = null; K.bossBar(null); return; }
    if (K.near2(pl, e.rmHome.x, e.rmHome.z) > 45 || pl.dead) { const n = e.name.split(',')[0]; despawnBoss(); K.toast(`${n} withdraws. Challenge it again when you\u2019re ready.`, 'warn'); return; }
    const k = e.ckKind; let sub = e.ckBoss;
    if (k === 'ostrel' && e.rmShield) sub = 'MIRROR WARD · BREAK THE MIRROR IMAGES'; if (k === 'hesh' && e.rmShield) sub = e.ckAnaT > 0 ? 'WORLD SHIELD · HIT ITS WEAKNESS (FIRE)' : 'WORLD SHIELD · ANALYZE IT (6), THEN HIT ITS WEAKNESS';
    if (k === 'vael') { const m = mastN(); e.ckNoDie = (e.ckPhaseN || 1) < 3 || m < 4; if (m < 4 && (e.ckPhaseN || 1) >= 3) sub = `PROVE YOUR MASTERY ${m}/4: ${mastLeft()}`; }
    K.bossBar(e, sub); K.bossAI(e, dt, PATS[k](e), (e.ckPhaseN || 1) >= 2 ? 1.2 : 1.6);
    if (k === 'brugg') K.phaseCheck(e, [0.5], () => { K.say('Brugg', 'HUNGRY.'); for (let i = 0; i < 2; i++) spawnAdd(e, 'Cave Lurker', '#b8a080', 220, 11, 'cave'); e.speed *= 1.15; });
    if (k === 'ostrel') { K.phaseCheck(e, [0.5], () => { K.say('Ostrel', 'Which of us is the question?'); e.rmShield = true; for (let i = 0; i < 2; i++) spawnAdd(e, 'Mirror Image', '#e0e8ff', 360, 17, 'mirror'); }); if (e.rmShield && !adds.some(a => !a.dead && a.ckKind === 'mirror')) { e.rmShield = false; K.dmgText(e.pos, 'Ward broken', 'crit'); } }
    if (k === 'ondrava') { K.phaseCheck(e, [0.5], () => { K.say('Ondrava', 'I will feed too.'); K.toast('⚠ Phase 2: Ondrava eats her own spawn to heal. Predator them first!', 'warn'); });
      e.addT -= dt; if (e.addT <= 0) { e.addT = (e.ckPhaseN || 1) >= 2 ? 12 : 18; if (adds.filter(a => !a.dead).length < 3) for (let i = 0; i < 2; i++) spawnAdd(e, 'Tidespawn', '#9fd8ff', 220, 18, 'odadd'); } }
    if (k === 'grumhal') K.phaseCheck(e, [0.5], () => { K.say('Grumhal', 'STONE. SKIN.'); e.armor = 0.35; });
    if (k === 'seravel') K.phaseCheck(e, [0.5], () => { K.say('Seravel', 'You only saw one of my wings.'); e.speed *= 1.25; });
    if (k === 'hesh') { if (e.rmHalo) e.rmHalo.rotation.z += dt * 2; K.phaseCheck(e, [0.5], () => { K.say('Hesh', 'NOTICE: SHIELD RAISED. ANALYSIS REQUIRED.'); e.rmShield = true; }); }
    if (k === 'vael') K.phaseCheck(e, [0.66, 0.33], (n) => { Q().ph = n - 1; if (n === 2) K.say('Vael', 'Now I eat too.'); if (n === 3) { K.say('Vael', 'I have tasted all of you. Try something new.'); K.toast('⚠ Phase 3: Vael adapts to anything you use 3 times in a row', 'warn'); } });
    if (k === 'ondrava' || k === 'vael') for (const a of adds) if (!a.dead && (e.ckPhaseN || 1) >= 2) { if (a.pos.distanceTo(e.pos) < 2.6) { K.kill(a); e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.04); K.dmgText(e.pos, '+4% (ate its spawn)', 'good'); K.puff(V(e.pos.x, e.pos.y + 1, e.pos.z), 0x3a90ff, 16); }
      else if (Math.random() < dt * 0.6) { const dx = e.pos.x - a.pos.x, dz = e.pos.z - a.pos.z, d = Math.hypot(dx, dz) || 1; a.pos.x += dx / d * 4 * dt; a.pos.z += dz / d * 4 * dt; } }
    for (let i = pools.length - 1; i >= 0; i--) { const q = pools[i]; q.t -= dt; q.m.rotation.z += dt * 3; const dx = q.x - pl.pos.x, dz = q.z - pl.pos.z, d = Math.hypot(dx, dz); if (d < 4.2 && d > 0.3) { pl.pos.x += dx / d * 3.2 * dt; pl.pos.z += dz / d * 3.2 * dt; if (d < 1 && Math.random() < dt * 2) D.applyHit(game, pl, { from: e, dmg: 10, kind: 'jutsu', el: 'water' }); } if (q.t <= 0) { game.scene.remove(q.m); pools.splice(i, 1); } } }
  function bossDown(e) { const k = e.ckKind, n = qn(), q = Q(); K.defeatFx(e, k === 'vael' ? 0x40f0ff : k === 'hesh' ? 0xffffff : TEAL); for (const a of adds) K.kill(a); adds = []; for (const p0 of pools) game.scene.remove(p0.m); pools = []; K.clearTele();
    const lines = { brugg: 'blrrg... full...', ostrel: 'Correct.', ondrava: 'You… learn… faster…', grumhal: 'The herd... is yours...', seravel: 'Beautiful... you saw...', hesh: 'NOTICE: EVOLUTION PERMITTED.', vael: 'There you are. Everything I wanted to become.' }; K.say(e.name.split(',')[0], lines[k]);
    S.onKill(K.p(), 'boss'); st().boss = (st().boss || 0) + 1; try { PG.cpOf(K.p(), 'rimuru').boss = (PG.cpOf(K.p(), 'rimuru').boss || 0) + 1; } catch (er) {}
    if (BOSS_OF[k] !== n) return; if (k === 'ondrava' || k === 'grumhal' || k === 'seravel') { q.bs = q.bs || []; if (!q.bs.includes(k)) q.bs.push(k); K.toast(`☠ Great beast ${q.bs.length}/3 defeated`, 'good'); } else if (k === 'vael') { q.ph = 3; q.boss = 1; q.win = 1; } else q.boss = 1; refreshSite(); autosave(); checkQuest(); }
  // ---------- quest 5 mastery marks ----------
  const MAST = [['abs', 'absorb'], ['ana', 'analyze'], ['mim', 'Mimic hit'], ['weak', 'weakness hit']];
  const mastN = () => { const m = Q().mk || {}; return MAST.filter(([k]) => m[k]).length; };
  const mastLeft = () => { const m = Q().mk || {}; return MAST.filter(([k]) => !m[k]).map(x => x[1]).join(', '); };
  function mark(k) { if (qn() !== 4 || !boss || boss.ckKind !== 'vael') return; const q = Q(); q.mk = q.mk || {}; if (q.mk[k]) return; q.mk[k] = 1; K.toast(`✦ Mastery shown: ${MAST.find(x => x[0] === k)[1]} (${mastN()}/4)`, 'good', true); }
  // ---------- quest 2: intelligence trials (a question panel at each pedestal) ----------
  function makeQ(i) { const R = (a) => a[Math.floor(Math.random() * a.length)];
    if (i === 0) { const ks = Object.keys(TYPES).filter(k => EL_W[TYPES[k].el]); const k = R(ks); const el = TYPES[k].el; const ans = EL_W[el]; const opts = [...new Set([ans, 'fire', 'water', 'wind', 'earth', 'lightning'])].slice(0, 4).sort(() => Math.random() - 0.5); return { t: 'Elements', q: `The Sage counts: "${k}" is ${EL_IC[el]} ${el}. Which element is its weakness?`, opts, ans }; }
    if (i === 1) { const ic = ['🔥', '💧', '🌀', '⛰', '⚡']; const seq = [0, 1, 2, 3].map(() => R(ic)); const pos = 1 + Math.floor(Math.random() * 3); return { t: 'Memory', show: seq.join('  '), q: `Which sign was number ${pos + 1}?`, opts: ic, ans: seq[pos] }; }
    if (i === 2) { const a = 2 + Math.floor(Math.random() * 4), k = 2 + Math.floor(Math.random() * 2); const seq = [a, a * k, a * k * k, a * k * k * k]; const ans = String(a * k ** 4); const opts = [ans, String(a * k ** 4 + a), String(a * k ** 3 * 2 + 1), String(a * k ** 4 - k)].sort(() => Math.random() - 0.5); return { t: 'Pattern', q: `Complete the count: ${seq.join(', ')}, ?`, opts, ans }; }
    const L = [['How many pools are in the Cavern of Seven Pools?', '7', ['5', '6', '7', '9']], ['How many of one kind must you absorb to learn its skill?', '3', ['1', '2', '3', '5']], ['What does a slime that eats what it learns from become, in the old songs?', 'A Demon Lord', ['A Demon Lord', 'A Sage', 'A Tidewyrm', 'A Warden']]];
    const [q, ans, opts] = R(L); return { t: 'Lore', q, opts: [...opts].sort(() => Math.random() - 0.5), ans }; }
  function openTrial(i) { const h = D.h; closeTrial(); const qq = makeQ(i); const pl = K.pl(); const app = window.SL; const wasEn = app && app.input ? app.input.enabled : true; if (app) { app.menuOpen = true; try { app.input.releaseLock(); } catch (e) {} }
    const done = (ok) => { closeTrial(); if (app) { app.menuOpen = !!document.querySelector('.modal.show, #ckDetails'); } const q = Q(); if (ok) { q.tr = q.tr || []; if (!q.tr.includes(i)) q.tr.push(i); D.sfx.coin(); K.toast(`🔍 Trial ${q.tr.length}/4 solved: ${qq.t}`, 'good'); refreshSite(); autosave(); if (q.tr.length >= 4) K.say('Shrine', 'Four answers. The Warden will ask the last question.'); checkQuest(); }
      else { lock[i] = KC.timeNow() + 8; sfx.error && sfx.error(); K.toast('✖ Wrong. The shrine sends its guardians. Try again in 8 s.', 'warn'); const pd = site && site.userData.ped[i]; if (pd) for (let j = 0; j < 2; j++) K.foe({ at: V(pd.x + (j ? 2 : -2), 0, pd.z + 2), name: 'Riddle Wisp', color: '#bff0ff', hp: 180, dmg: 7, level: 14, tint: '#3a4458' }); } };
    const body = h('div', { class: 'rmQBody' }, h('p', { class: 'rmQq' }, qq.show ? 'Watch the signs…' : qq.q), h('div', { class: 'rmQopts' }));
    trialUI = h('div', { id: 'rmTrial', class: 'rmTrial', role: 'dialog', 'aria-label': 'Intelligence trial' }, h('div', { class: 'ckBox rmQBox' }, h('h3', {}, `🔍 Intelligence Trial ${i + 1}/4 · ${qq.t}`), body)); document.body.append(trialUI);
    const showOpts = () => { const o = body.querySelector('.rmQopts'); body.querySelector('.rmQq').textContent = qq.q; for (const op of qq.opts) o.append(h('button', { class: 'btn', 'data-ans': op, onclick: () => done(op === qq.ans) }, op)); };
    if (qq.show) { body.querySelector('.rmQq').textContent = qq.show; setTimeout(() => { if (trialUI && trialUI.isConnected) showOpts(); }, 4500); } else showOpts(); }
  function closeTrial() { if (trialUI) { trialUI.remove(); trialUI = null; } }
  // ---------- quest 3 ritual / quest 4 skill trial ----------
  function startRitual() { ritual = { t: 20, addT: 2 }; K.toast('🜂 The ritual begins: stay in the seventh pool for 20 s', 'warn'); snd.learn(); }
  function ritualTick(dt, pl) { if (!ritual) return; if (pl.dead || K.near2(pl, SX, SZ) > 7) { ritual = null; for (const a of adds) K.kill(a); adds = []; K.toast('The ritual broke. Step back into the seventh pool and talk to Tessaly.', 'warn'); return; }
    ritual.t -= dt; ritual.addT -= dt; if (ritual.addT <= 0) { ritual.addT = 5; if (adds.filter(a => !a.dead).length < 4) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.283; const ad = K.foe({ at: V(SX + Math.cos(a) * 9, 0, SZ + Math.sin(a) * 9), name: 'Tidespawn', color: '#9fd8ff', hp: 200, dmg: 8, level: 19, scale: 0.75, tint: '#4aa0d0', ckKind: 'odadd' }); ad.aggro = true; adds.push(ad); } }
    if (Math.random() < dt * 4) game.fx.emit(V(SX + (Math.random() - 0.5) * 6, D.groundAt(SX, SZ) + 0.3, SZ + (Math.random() - 0.5) * 6), { n: 2, color: 0x7af0ff, speed: 1, up: 5, life: 1.2, size: 0.5 });
    if (ritual.t <= 0) { ritual = null; for (const a of adds) K.kill(a); adds = []; Q().ritual = 1; checkQuest(); } }
  const SKILLS = [['rm_waterblade', 'Water Blade (7)', 0x8fd8ff], ['rm_blackflame', 'Black Flame (8)', 0x7a30c0], ['ana', 'Great Sage analysis (6)', 0xbff8ff], ['mimic', 'a Mimic skill (T)', 0x4fe0d2]];
  function startSkill() { if (skillT) return; skillT = { t: 75, pil: [] }; K.toast('🜂 Ancient Skill Trial: strike each pillar with the skill shown on it (75 s)', 'warn');
    SKILLS.forEach(([id, label, col], i) => { const a = i / 4 * 6.283; const e = K.foe({ at: V(VX + Math.cos(a) * 6, 0, VZ + Math.sin(a) * 6), name: `Pillar · ${label}`, color: '#' + col.toString(16).padStart(6, '0'), hp: 99999, dmg: 0, level: 24, speed: 0, scale: 1.1, tint: '#0a2a30', ckKind: 'pillar' }); e.rmNeed = id; e.ckNo = true; e.stunT = 9999; e.aggro = false; skillT.pil.push(e); }); }
  function skillTick(dt) { if (!skillT) return; skillT.t -= dt; for (const e of skillT.pil) if (!e.dead) { e.stunT = 9999; e.hp = e.maxHp; } if (skillT.pil.every(e => e.rmOk)) { for (const e of skillT.pil) K.kill(e); skillT = null; Q().skill = 1; D.sfx.coin(); K.toast('📜 Ancient Skill Trial complete', 'good'); checkQuest(); return; }
    if (skillT.t <= 0) { for (const e of skillT.pil) K.kill(e); skillT = null; K.toast('The trial fades. Step onto the temple disc to try again.', 'warn'); } }
  function pillarHit(t, hit) { if (!skillT || t.ckKind !== 'pillar' || t.rmOk) return; const ok = t.rmNeed === 'mimic' ? !!(hit.ckTech && hit.ckTech.startsWith('mm_')) : t.rmNeed === 'ana' ? false : hit.ckTech === t.rmNeed; if (ok) pillarOk(t); }
  function pillarOk(t) { t.rmOk = true; K.flash(V(t.pos.x, t.pos.y + 1.5, t.pos.z), 0x9ff0ff, 2.5); K.dmgText(t.pos, '✓', 'good'); D.sfx.coin(); }
  // ---------- claims ----------
  function checkQuest() { const n = qn(), q = Q(), r = st();
    if (n === 0 && q.found && (q.kills || 0) >= 10 && (q.abs || []).length >= 3 && q.boss) finish(1, { ryo: 600, xp: 2700, cxp: 150 }, 'The Nameless Slime', 'Predator awakened: live absorbs, skill learning and Mimic (T)');
    else if (n === 1 && q.found && (q.tr || []).length >= 4 && q.boss) finish(2, { ryo: 1200, xp: 5400, cxp: 250 }, 'The Great Sage', 'Great Sage unlocked (6) · clan techniques recharge 7% faster');
    else if (n === 2 && (q.fr || []).length >= 5 && (q.bs || []).length >= 3 && q.ritual) { r.dl = true; finish(3, { ryo: 2000, xp: 9000, cxp: 350 }, 'The Demon Lord Evolution', 'DEMON LORD form · Mimic B · library 18 · Black Flame unlocked (8)'); }
    else if (n === 3 && q.found && q.skill && q.boss) finish(4, { ryo: 3000, xp: 14000, cxp: 400 }, 'The Voice of the World', 'Sage Ascendant · enhanced ability control');
    else if (n === 4 && q.boss && q.win && mastN() >= 4) { r.chainDone = true; r.awake = true; r.evo = Math.max(1, r.evo || 0); finish(5, { ryo: 6000, xp: 24000, cxp: 600, title: 'Demon Lord of the Seven Pools' }, 'The Ultimate Existence', 'CIELA AWAKENED · Ultimate Skill: Devouring Tempest · advanced absorption'); try { PG.cpOf(K.p(), 'rimuru').awake = true; } catch (e) {} ultLearn(); } }
  function finish(n, rw, name, unlock) { if (!K.done('rimuru', n, rw, `Quest ${n} · ${name}`)) return; st().q = {}; K.toast('✦ ' + unlock, 'good'); questFx(n); try { K.pl().refreshStats(true); } catch (e) {} refreshSite(); autosave(); }
  function questFx(n) { const pl = K.pl(); if (!pl) return; const c = pl.pos.clone(); snd.learn(); game.shake(0.35); for (let i = 0; i < 3; i++) setTimeout(() => K.ring(c, i % 2 ? 0xffffff : TEAL, 0.4, 5 + i * 3, 1.0, 0.9), i * 180);
    const col = new T3.Mesh(new T3.CylinderGeometry(0.6, 1.2, 24, 12, 1, true), K.mat(n >= 3 ? 0xbff8ff : TEAL, 0.55)); col.position.set(c.x, c.y + 12, c.z); game.fx.addMesh(col, 1.8, (m, t) => { m.scale.x = m.scale.z = 1 + t; m.material.opacity = 0.55 * (1 - t / 1.8); });
    const b = D.h('div', { class: 'rmQuestDone' }, D.h('small', {}, `QUEST ${n} OF 5 COMPLETE`), D.h('b', {}, QL[n - 1][0]), D.h('span', {}, n >= 5 ? 'Ciela awakens. The voice inside you finally has a name.' : 'The Great Evolution continues')); document.body.append(b); setTimeout(() => b.remove(), 4200); }
  // ---------- interaction ----------
  function interactTarget(pl, bd) { if (!site || !on() || !site.userData.tess) return null; const u = site.userData, n = qn(), q = Q(); let best = null, b = Math.min(bd, 3.2);
    const cand = (x, z, o, r = 3.2) => { const d = K.near2(pl, x, z); if (d < Math.min(b, r)) { b = d; best = { ckMod: 'rimuru', ck: true, ...o }; } };
    cand(u.tess.x, u.tess.z, { what: 'tess', label: 'Talk to Pool-warden Tessaly' }); cand(u.px, u.pz, { what: 'pip', label: n === 0 && !q.found ? 'Talk to the little slime' : 'Talk to the nameless slime' });
    for (const j of u.jr) cand(j.x, j.z, { what: 'jr', j, label: `Read: ${j.t}` });
    if (n === 1) for (const pd of u.ped) if (!(q.tr || []).includes(pd.i)) cand(pd.x, pd.z, { what: 'ped', i: pd.i, label: `Intelligence trial ${pd.i + 1}` }, 2.6);
    if (n === 1 && (q.tr || []).length >= 4 && !q.boss) cand(WX, WZ, { what: 'ostrel', label: 'Ask the counting stone the last question' }, 3.4);
    if (n === 2) { for (const f of u.frs) if (!(q.fr || []).includes(f.i)) cand(f.x, f.z, { what: 'frag', i: f.i, label: 'Take the evolution fragment' }, 3.6); for (const d of u.dens) if (!(q.bs || []).includes(d.k)) cand(d.x, d.z, { what: 'den', k: d.k, label: `Challenge: ${d.n}` }, 3.6);
      if ((q.fr || []).length >= 5 && (q.bs || []).length >= 3 && !q.ritual && !ritual) cand(SX, SZ, { what: 'ritual', label: 'Begin the Demon Lord awakening ritual' }, 3.6); }
    if (n >= 3 && n <= 4) cand(VX, VZ, { what: 'temple', label: n === 3 ? (q.skill ? 'Call the World Guardian' : 'Begin the Ancient Skill Trial') : 'Challenge the Ultimate Evolution Guardian' }, 4.5);
    if (best) best._d = b; return best; }
  function interact(t) { const r = st(), n = qn(), q = Q(), p = K.p();
    if (t.what === 'jr') { K.lore(t.j.t, t.j.b); if (!r.journals.includes(t.j.i)) { r.journals.push(t.j.i); K.toast(`Journal read (${r.journals.length}/3)`); addEp(1); } return true; }
    if (t.what === 'tess') { K.say('Tessaly', TESS[Math.min(n, 5)]); if (!p.ck.track && n < 5) KC.track('rimuru');
      if (n === 2 && (q.fr || []).length >= 5 && (q.bs || []).length >= 3 && !q.ritual) K.toast('Step into the seventh pool, the deep one in the middle, and begin the ritual there.', '');
      else if (n === 2 && !(q.bs || []).includes('ondrava')) { if (boss) { K.toast('Something is already awake', 'warn'); return true; } if (!lvlOk(20)) { K.toast('Ondrava ignores anyone below level 20', 'warn'); return true; } spawnBoss('ondrava'); } return true; }
    if (t.what === 'pip') { if (n === 0) { if (!q.found) { q.found = 1; K.toast('📍 Found the nameless slime', 'good'); K.say('Slime', PIP[0]); autosave(); return true; }
        if ((q.kills || 0) >= 10 && (q.abs || []).length >= 3 && !q.boss) { if (boss) { K.say('Slime', PIP[2]); return true; } if (!lvlOk(10)) { K.toast('Reach level 10 first', 'warn'); return true; } K.say('Slime', PIP[2]); spawnBoss('brugg'); return true; } K.say('Slime', PIP[1]); return true; }
      K.say('Slime', PIP[3]); return true; }
    if (t.what === 'ped') { if (!lvlOk(15)) { K.toast('The shrine is silent below level 15', 'warn'); return true; } if ((lock[t.i] || 0) > KC.timeNow()) { K.toast(`The pedestal is still humming (${Math.ceil(lock[t.i] - KC.timeNow())} s)`, 'warn', true); return true; } openTrial(t.i); return true; }
    if (t.what === 'ritual') { if (!lvlOk(20)) { K.toast('Reach level 20 first', 'warn'); return true; } startRitual(); return true; }
    if (t.what === 'ostrel') { if (boss) return true; spawnBoss('ostrel'); return true; }
    if (t.what === 'frag') { q.fr = q.fr || []; if (!q.fr.includes(t.i)) { q.fr.push(t.i); snd.gulp(); K.toast(`✦ Evolution fragment ${q.fr.length}/5`, 'good'); addEp(3); refreshSite(); autosave(); checkQuest(); } return true; }
    if (t.what === 'den') { if (boss) { K.toast('Something is already awake', 'warn'); return true; } if (!lvlOk(20)) { K.toast('Reach level 20 first', 'warn'); return true; } spawnBoss(t.k); return true; }
    if (t.what === 'temple') { if (boss) return true; if (n === 3) { if (!lvlOk(24)) { K.toast('The temple does not answer below level 24', 'warn'); return true; } if (!q.skill) startSkill(); else spawnBoss('hesh'); return true; }
      if (n === 4) { if (!lvlOk(28)) { K.toast('Vael waits for level 28', 'warn'); return true; } q.mk = {}; q.ph = 0; spawnBoss('vael'); return true; } }
    return false; }
  // ---------- gating (full power waits at the end) ----------
  const UNLOCK = { rm_sage: [2, 'Quest 2 · The Great Sage'], rm_blackflame: [3, 'Quest 3 · The Demon Lord Evolution'] };
  function lockedWhy(id) { const u = UNLOCK[id]; if (!u || K.p().godmode) return null; return qn() >= u[0] ? null : `Unlocks with ${u[1]}`; }
  let chkT = 0, silT = 0;
  function objText(i) { const q = qn() === i ? Q() : {}, r = st(), done = qn() > i; const O = QL[i][3]; const v = (id) => { if (done) return [true, ''];
      if (i === 0) return id === 'found' ? [!!q.found, ''] : id === 'kills' ? [(q.kills || 0) >= 10, `${Math.min(10, q.kills || 0)}/10`] : id === 'abs' ? [(q.abs || []).length >= 3, `${(q.abs || []).length}/3`] : [!!q.boss, ''];
      if (i === 1) return id === 'found' ? [!!q.found, ''] : id === 'trials' ? [(q.tr || []).length >= 4, `${(q.tr || []).length}/4`] : [!!q.boss, ''];
      if (i === 2) return id === 'frags' ? [(q.fr || []).length >= 5, `${(q.fr || []).length}/5`] : id === 'bosses' ? [(q.bs || []).length >= 3, `${(q.bs || []).length}/3`] : [!!q.ritual, ritual ? `${Math.ceil(ritual.t)} s` : ''];
      if (i === 3) return id === 'found' ? [!!q.found, ''] : id === 'skill' ? [!!q.skill, skillT ? `${skillT.pil.filter(e => e.rmOk).length}/4 · ${Math.ceil(skillT.t)} s` : ''] : [!!q.boss, ''];
      return id === 'boss' ? [!!q.boss, ''] : id === 'ph' ? [(q.ph || 0) >= 3, `${Math.min(3, (q.ph || 0) + (boss && boss.ckKind === 'vael' ? 1 : 0))}/3`] : [mastN() >= 4, `${mastN()}/4`]; };
    return O.map(([id, tx]) => { const [ok, pr] = v(id); return [tx + (pr && !ok ? ` (${pr})` : ''), ok]; }); }
  function cancelQuest() { const r = st(); if (!r || qn() >= 5 || r.qOff) return false;
    r.qOff = true; r.q = {}; if (K.p().ck && K.p().ck.track === 'rimuru') K.p().ck.track = null;
    despawnBoss(); closeTrial(); ritual = null; skillT = null;
    K.toast('✖ Rimuru quest cancelled (restart anytime in Clan Details → Questline)'); try { window.SL && window.SL.autosave && window.SL.autosave(); } catch (e) {} return true; }
  function restartQuest() { const r = st(); if (!r || qn() >= 5) return false;
    delete r.qOff; r.q = {}; if (K.p().ck) K.p().ck.track = 'rimuru';
    K.toast('▶ Rimuru quest restarted!', 'good'); try { window.SL && window.SL.autosave && window.SL.autosave(); } catch (e) {} return true; }
  function questTab(el, refresh) { const h = D.h, n = qn(), off = !!st().qOff; const pct = Math.round((n + (n < 5 ? objText(n).filter(o => o[1]).length / objText(n).length : 0)) / 5 * 100);
    el.append(K.ui.sec(`The Great Evolution · ${pct}%`, K.ui.bar(pct / 100, '#4fe0d2'), h('p', { class: 'muted' }, n >= 5 ? 'Questline complete. Ciela is awake.' : off ? `Quest ${n + 1} paused. Completed quests and skills are kept.` : `Quest ${n + 1} of 5. Quests unlock in order; full power waits at the end.`)));
    QL.forEach(([name, lv, intro, objs, bossInfo, rewards], i) => { const st0 = n > i ? 'done' : n === i ? (off ? 'paused' : 'active') : 'locked';
      const head = h('div', { class: 'rmQHead' }, h('b', {}, `${st0 === 'done' ? '✅' : st0 === 'active' ? '▶' : st0 === 'paused' ? '⏸' : '🔒'} Quest ${i + 1} · ${name}`), h('small', { class: 'muted' }, ` level ${lv}+`));
      if (st0 === 'locked') { el.append(h('div', { class: 'ckSec rmQ locked', 'data-rmq': i }, head, h('p', { class: 'muted' }, i === n + 1 ? 'Finish the quest before it to unlock this one.' : 'Locked.'))); return; }
      el.append(h('div', { class: 'ckSec rmQ ' + st0, 'data-rmq': i }, head, h('p', {}, intro), ...objText(i).map(([tx, ok]) => h('div', { class: 'ckReq' + (ok ? ' ok' : '') }, (ok ? '✅ ' : '⬜ ') + tx)),
        h('p', { class: 'rmQBoss' }, '☠ Boss: ' + bossInfo), h('div', { class: 'rmQRw' }, h('small', {}, st0 === 'done' ? 'Claimed:' : 'Rewards:'), ...rewards.map(x => h('div', {}, '🎁 ' + x))))); });
    if (n < 5) el.append(h('div', { class: 'row', style: { gap: '6px', marginTop: '6px' } },
      off ? h('button', { class: 'btn small primary', 'data-ck-restart': 'rimuru', onclick: () => { restartQuest(); refresh(); } }, '▶ Start / Restart quest')
      : [h('button', { class: 'btn small', onclick: () => { KC.track('rimuru'); refresh(); } }, K.p().ck.track === 'rimuru' ? 'Stop tracking' : 'Track on the map'),
         h('button', { class: 'btn small danger', 'data-ck-cancel': 'rimuru', onclick: () => { cancelQuest(); refresh(); } }, '✖ Cancel quest')])); }
  // ---------- the Ultimate Skill (Ciela): Devouring Tempest, a library entry outside the cap, cast on Mimic ----------
  function ultLearn() { const r = st(); if (!r.lib.find(x => x.id === 'mm_ult')) { r.lib.push({ id: 'mm_ult', m: 5, n: 0, ult: true }); if (!r.mimic[1]) r.mimic[1] = 'mm_ult'; } }
  function css() { if (document.getElementById('ckRimCss')) return; const el = document.createElement('style'); el.id = 'ckRimCss';
    el.textContent = '.rmQ{border-left:3px solid #2a5a60}.rmQ.active{border-left-color:#4fe0d2}.rmQ.done{border-left-color:#bff8ff;opacity:.85}.rmQ.locked{opacity:.55}.rmQHead{display:flex;gap:6px;align-items:baseline;margin-bottom:4px}.rmQBoss{color:#9ff0ff;margin:6px 0 2px}.rmQRw{font-size:.92em;color:#d8f4f0}'
      + '.rmQuestDone{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:60;text-align:center;pointer-events:none;padding:14px 28px;border-radius:14px;background:radial-gradient(ellipse at center,rgba(10,40,48,.92),rgba(4,16,20,.0) 75%);color:#e8fffc;animation:anQd 4.2s ease forwards;display:flex;flex-direction:column;gap:4px}.rmQuestDone small{letter-spacing:.3em;color:#4fe0d2;font-weight:800}.rmQuestDone b{font-size:28px;letter-spacing:.06em;text-shadow:0 0 18px #4fe0d2}.rmQuestDone span{font-size:13px;opacity:.85}'
      + '@keyframes anQd{0%{opacity:0;transform:translate(-50%,10px) scale(.9)}12%{opacity:1;transform:translate(-50%,0) scale(1)}80%{opacity:1}100%{opacity:0}}'
      + '.rmTrial{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(2,10,14,.55)}.rmQBox{max-width:min(520px,92vw);padding:18px 20px;border-radius:14px;background:#0e1c22;border:1px solid #2f6a70;color:#e8fffc}.rmQBox h3{margin:0 0 10px;color:#9ff0ff;font-size:17px}.rmQq{font-size:17px;margin:6px 0 14px;min-height:1.4em}.rmQopts{display:grid;grid-template-columns:1fr 1fr;gap:8px}.rmQopts .btn{min-height:44px;font-size:16px}';
    document.head.append(el); }
  // ---------- evolved look: crystalline light wings ----------
  function wingsOn(onp) { const pl = K.pl(); if (!pl) return; if (onp && !wings) { wings = mkWings(); pl.model.root.add(wings); } if (!onp && wings) { if (wings.parent) wings.parent.remove(wings); wings = null; } }
  function mkWings() { const g = new T3.Group(); const tex = K.tex('rmWing', 64, 128, (c, w, hh) => { const gr = c.createLinearGradient(0, 0, w, hh); gr.addColorStop(0, 'rgba(220,255,255,.9)'); gr.addColorStop(1, 'rgba(79,224,210,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(0, hh); c.lineTo(w, 0); c.lineTo(w * 0.7, hh * 0.6); c.closePath(); c.fill(); });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const m = new T3.Mesh(new T3.PlaneGeometry(0.7, 1.4), new T3.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending })); m.position.set(s * (0.35 + i * 0.12), 1.55 - i * 0.18, -0.25); m.rotation.set(0, s * (0.5 + i * 0.25), s * (-0.4 - i * 0.35)); if (s < 0) m.scale.x = -1; g.add(m); }
    return g; }
  // ---------- hooks ----------
  function ultCast(pw) { const pl = K.pl(); const t = K.aim(16); const f = pl.forward(); const c = t ? t.pos.clone() : V(pl.pos.x + f.x * 6, pl.pos.y, pl.pos.z + f.z * 6); snd.roar(); game.shake(0.5);
    const vx = new T3.Group(); vx.position.set(c.x, D.groundAt(c.x, c.z) + 0.2, c.z); for (let i = 0; i < 3; i++) { const ring = new T3.Mesh(new T3.TorusGeometry(2 + i * 2, 0.18, 6, 40), K.mat(i % 2 ? 0x0a1418 : TEAL, 0.75)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.4 + i * 0.6; vx.add(ring); }
    const core = K.sph(0x061014, 1.2, 0.85); core.position.y = 1.2; vx.add(core); game.scene.add(vx); let k = 0; const spin = setInterval(() => { vx.rotation.y += 0.35; core.scale.setScalar(1 + Math.sin(k++ * 0.6) * 0.15); }, 50);
    for (let i = 0; i < 3; i++) setTimeout(() => { for (const e of K.near(c, 7, true)) { if (!isBossy(e)) { const dx = c.x - e.pos.x, dz = c.z - e.pos.z, d = Math.hypot(dx, dz) || 1; e.pos.x += dx / d * Math.min(d, 2); e.pos.z += dz / d * Math.min(d, 2); }
        K.hit(e, { dmg: pw / 3, ckEl: 'yin', ckTech: 'mm_ult', noKnock: true, knock: 0 }); if (e.dead && !banned(e) && !isBossy(e)) { e._ckAbs = true; absorb(e, true, e.pos.clone()); const p0 = K.pl(); p0.hp = Math.min(p0.maxHp, p0.hp + p0.maxHp * 0.06); } }
      K.ring(c, TEAL, 0.4, 7, 0.5, 0.8); game.fx.emit(V(c.x, c.y + 1, c.z), { n: 20, color: 0x061014, color2: 0x4fe0d2, speed: -5, up: 1, life: 0.7, size: 0.7 }); }, 300 + i * 700);
    setTimeout(() => { clearInterval(spin); game.scene.remove(vx); }, 2600); K.toast('🌀 Ciela: Devouring Tempest', 'good', true); }
  function offClan() { despawnBoss(); closeTrial(); ritual = null; if (skillT) { for (const e of skillT.pil) K.kill(e); skillT = null; } for (const f of caveFoes) K.kill(f.e); caveFoes = []; wingsOn(false); for (const c of [...K.corpses]) K.dropCorpse(c); if (site && site.parent) site.parent.remove(site); site = null; }
  function migrate() { const r = st(); if (r.qv >= 2) return; r.qv = 2; const o = r.st || 0; if (!o && !r.awake) return; // pre-questline Rimuru saves (6-stage chain): map onto the 5 quests, keep what was earned
    r.st = r.awake ? 5 : o >= 6 ? 3 : o >= 4 ? 2 : o >= 2 ? 1 : 0; if (r.st >= 3) r.dl = true; if (r.awake) { r.chainDone = true; ultLearn(); } r.q = {}; }
  const rt = {
    sceneBuilt() { css(); migrate(); buildSite(game.scene); }, interactTarget, interact, lockedWhy,
    onSpawn() { wingsOn(false); despawnBoss(); ritual = null; closeTrial(); }, clear() { despawnBoss(); closeTrial(); site = null; wings = null; K.corpses.length = 0; caveFoes = []; ritual = null; skillT = null; },
    origin() { if (!on()) return false; mimicCast(); return true; },
    orbInfo() { if (!on()) return null; if (qn() < 1) return { key: 'rmL', icon: '🫧', title: 'Mimic (T) · awakens with Quest 1', locked: true, on: false, sub: '' }; const id = mimicId(); const m = id && MIM[id]; const cd = (K.pl() && K.pl().cool.ck_mm) || 0; return { key: 'rm' + (id || '') + (cd > 0 ? 'c' : ''), icon: m ? m.icon : '🫧', title: m ? `Mimic: ${m.name} (T)` : 'Mimic (T) · empty', locked: !m, on: false, sub: cd > 0 ? Math.ceil(cd) + '' : dl() && st().mimic[1] ? (st().mimicSel ? 'B' : 'A') : '' }; },
    cannotCast(id) { if (!on()) return null; const lw = lockedWhy(id); if (lw) return lw; if (silT > 0 && D.JUTSU[id] && D.JUTSU[id].ck === 'rimuru') return `Silenced by the World Voice (${Math.ceil(silT)} s)`; return null; },
    preHit(t, hit) { if (!on()) return null; if (t === K.pl() && veilT > 0 && hit.from && !isBossy(hit.from) && Math.random() < 0.5) return 'Veiled'; return null; },
    dmgMul(t, hit) { if (!on()) return 1; const pl = K.pl(); let m = 1;
      if (t === pl) { if (hit.rmSilence) { silT = 3; K.toast('🔇 Silenced: clan techniques sealed for 3 s', 'warn', true); } if (hit.rmDevour && hit.from && !hit.from.dead) { pl.stunT = Math.max(pl.stunT || 0, 1.0); hit.from.hp = Math.min(hit.from.maxHp, hit.from.hp + hit.from.maxHp * 0.03); K.dmgText(hit.from.pos, 'Devoured +3%', 'good'); }
        if (hit.pull && hit.from) { const dx = hit.from.pos.x - pl.pos.x, dz = hit.from.pos.z - pl.pos.z, d = Math.hypot(dx, dz) || 1; const k = Math.max(0, d - 2); pl.pos.x += dx / d * k; pl.pos.z += dz / d * k; }
        const el = hit.el || hit.ckEl || (hit.kind === 'jutsu' ? 'chakra' : 'impact'); if (adaptEl === el && adaptT > 0) m *= 0.85; if (hideT > 0) m *= 0.8; if (wallT > 0 && hit.from && pl.inFront(hit.from, 0.2)) m *= 0.5;
        const now = KC.timeNow(); elHits = elHits.filter(x => now - x.t < 10); elHits.push({ el, t: now }); if (elHits.filter(x => x.el === el).length >= 3 && !(adaptEl === el && adaptT > 0)) { adaptEl = el; adaptT = 20; K.toast(`🫧 Adaptation: +15% resistance to ${el} for 20 s`, 'good', true); } return m; }
      if (hit.from !== pl || !t) return m;
      if (t.ckKind === 'pillar') { pillarHit(t, hit); return 0; }
      if (t.ckPhaseT > 0 && t === boss) return 0;
      if (t.ckAnaT > 0) { m *= 1.12; const w = BOSS_W[t.ckKind] || EL_W[typeOf(t).el]; /* v1.118: boss weakness first (a village element must not override Hesh's fire / Vael's lightning) */ if (w && hit.ckEl === w) { m *= qn() >= 4 ? 1.35 : 1.25; st().weak = (st().weak || 0) + 1; K.dmgText(t.pos, 'Weakness!', 'good'); if (t === boss && t.ckKind === 'vael') mark('weak'); if (t.ckKind === 'hesh' && t.rmShield) { t.rmShield = false; K.dmgText(t.pos, 'World Shield broken', 'crit'); K.flash(V(t.pos.x, t.pos.y + 1.4, t.pos.z), 0xffffff, 3); } } }
      if (t.rmShield) m *= t.ckKind === 'hesh' ? 0.1 : 0.2;
      if (t === boss && t.ckKind === 'hesh' && hit.ckEl) t.rmCopy = hit.ckEl;
      if (t === boss && t.ckKind === 'vael' && hit.ckTech && hit.ckTech.startsWith('mm_')) mark('mim');
      if ((t.ckKind === 'ondrava' || (t.ckKind === 'vael' && (t.ckPhaseN || 1) >= 3)) && hit.ckTech) { lastTech.push(hit.ckTech); if (lastTech.length > 3) lastTech.shift(); if (lastTech.length === 3 && lastTech.every(x => x === hit.ckTech)) { m *= t.ckKind === 'vael' ? 0.1 : 0.4; sage(`${t.name.split(',')[0]} has adapted to ${(D.JUTSU[hit.ckTech] || MIM[hit.ckTech] || { name: 'that' }).name}. Rotate your techniques.`); } }
      return m; },
    speedMul() { return 1; },
    onKill(e) { if (!on()) return false; const p = K.p(); const k = e.ckKind;
      if (!banned(e) && !e._ckAbs && k !== 'odadd' && k !== 'pillar' && k !== 'mirror' || k === 'ondrava') K.addCorpse(e, TEAL, { e: { name: e.name, level: e.level, vxElite: e.vxElite, vxKind: e.vxKind }, t: typeOf(e), boss: isBossy(e) });
      if (qn() === 0 && !banned(e) && k !== 'pillar') { const q = Q(); q.kills = (q.kills || 0) + 1; if (q.kills === 10) K.toast('✦ 10 monsters defeated', 'good', true); }
      if (BOSSES[k] && e === boss) { bossDown(e); boss = null; return true; }
      if (k === 'cave' || k === 'odadd' || k === 'rmadd' || k === 'mirror') { S.addXp(p, 25 + e.level * 4, 'battle'); return true; } return false; },
    update(dt) { const pl = K.pl(); if (!pl) return; const o0 = on(); if (wasOn && !o0) offClan(); if (!wasOn && o0 && !site) { css(); migrate(); buildSite(game.scene); } wasOn = o0; if (!o0) return;
      K.updCorpses(dt); sageT -= dt; chkT -= dt; silT = Math.max(0, silT - dt); adaptT = Math.max(0, adaptT - dt); hideT = Math.max(0, hideT - dt); wallT = Math.max(0, wallT - dt); veilT = Math.max(0, veilT - dt); if (pl.cool.ck_mm > 0) pl.cool.ck_mm = Math.max(0, pl.cool.ck_mm - dt);
      const n = qn(), q = Q(); if (chkT <= 0) { chkT = 1; checkQuest(); if (n === 1 && !q.found && K.near2(pl, WX, WZ) < 14) { q.found = 1; K.toast('📍 Located the Ancient Wisdom Shrine', 'good'); autosave(); } if (n === 3 && !q.found && K.near2(pl, VX, VZ) < 16) { q.found = 1; K.toast('📍 Located the World System Temple', 'good'); autosave(); }
        if (n === 2 && site) for (const f of site.userData.frs) if (!(q.fr || []).includes(f.i) && K.near2(pl, f.x, f.z) < 2.4) interact({ what: 'frag', i: f.i }); /* v1.118: fragments also pick up when you walk over them */ }
      if (trialUI && K.near2(pl, WX, WZ) > 14) closeTrial();
      for (const e of game.enemies) { if (e.ckAnaT > 0) e.ckAnaT -= dt; const b = e.ckBurn; if (b && !e.dead) { b.t -= dt; b.tick -= dt; if (b.tick <= 0) { b.tick = 1; K.hit(e, { dmg: b.d, ckEl: 'fire', noKnock: true, knock: 0 }); } if (b.t <= 0) e.ckBurn = null; } }
      wingsOn(dl()); if (wings) wings.children.forEach((m, i) => { m.material.opacity = (aw() ? 0.7 : 0.55) + Math.sin(KC.timeNow() * 3 + i) * 0.2; });
      caveTick(dt, pl); bossTick(dt, pl); ritualTick(dt, pl); skillTick(dt); if (site) { const u = site.userData; u.ps.forEach((m, i) => { m.material.opacity = 0.6 + Math.sin(KC.timeNow() * 2 + i) * 0.15; }); if (u.pip) u.pip.position.y = D.groundAt(u.px, u.pz) + Math.abs(Math.sin(KC.timeNow() * 3)) * 0.25; for (const f of u.frs) if (f.m.visible) f.m.rotation.y += dt * 1.5; if (u.wt.visible) u.wt.rotation.y += dt * 0.05; } },
    cancelQuest, restartQuest,
    stages() { const n = qn(), off = !!st().qOff; return QL.map(([name, lv, intro], i) => ({ name: `Quest ${i + 1} · ${name}`, desc: intro + ` (level ${lv}+)`, done: n > i, active: n === i && !off, cancelled: n === i && off, prog: n === i && !off ? objText(i).filter(o => !o[1]).map(o => o[0])[0] || '' : '', track: 'rimuru' })); },
    wayTarget(key) { if (key !== 'rimuru' || !on() || st().qOff) return null; const n = qn(); if (n >= 5 || !site) return null; const lbl = QL[n][0], q = Q(), u = site.userData;
      if (boss && !boss.dead) return { x: boss.pos.x, z: boss.pos.z, y: 4, label: lbl };
      if (n === 0) return q.found ? ((q.kills || 0) >= 10 && (q.abs || []).length >= 3 ? { x: u.px, z: u.pz, y: 2, label: lbl } : { x: SX, z: SZ, y: 4, label: lbl }) : { x: u.px, z: u.pz, y: 2, label: lbl };
      if (n === 1) { const pd = u.ped.find(p0 => !(q.tr || []).includes(p0.i)); return pd ? { x: pd.x, z: pd.z, y: 2.4, label: lbl } : { x: WX, z: WZ, y: 3, label: lbl }; }
      if (n === 2) { const f = u.frs.find(f0 => !(q.fr || []).includes(f0.i)); if (f) return { x: f.x, z: f.z, y: 2.2, label: lbl }; if (!(q.bs || []).includes('ondrava')) return { x: u.tess.x, z: u.tess.z, y: 2.6, label: lbl }; const d = u.dens.find(d0 => !(q.bs || []).includes(d0.k)); return d ? { x: d.x, z: d.z, y: 3, label: lbl } : { x: u.tess.x, z: u.tess.z, y: 2.6, label: lbl }; }
      return { x: VX, z: VZ, y: 4, label: lbl }; },
    tabs() { return on() ? [{ id: 'quest', label: '📜 Questline', render: (el, refresh) => questTab(el, refresh) }, { id: 'sage', label: '🔍 Great Sage', render: (el, refresh) => sageTab(el, refresh) }] : []; },
    passiveLive() { if (!on()) return null; return D.h('small', { class: 'muted' }, `Library ${libN()}/${LIB_CAP(dl(), st().evo || 0)} · Stomach ${stomachN()}/${STOMACH} · EP ${st().ep || 0}${dl() ? ` · Evolution ${['I', 'I', 'II', 'III'][st().evo || 1]}` : ''}${adaptT > 0 ? ` · adapted to ${adaptEl}` : ''}`); },
    awakeInfo() { return 'Earned through the questline, not a button. Quest 3 (Demon Lord): light wings, Mimic B, library 18, absorbs every corpse in reach, +4% jutsu and melee. Quest 5 (Ciela): the Ultimate Skill Devouring Tempest, absorbs from 8 m and foes under 25%, +15% Magic, +10% health, +1 health/s regen. Evolution II at 60 EP (library +3, Black Flame burn +50%), III at 150 EP (Mimic power +5%).'; },
    awakeText() { return 'Ciela is awake: Devouring Tempest sits in your library (Mimic B).'; },
    onAwaken() { const r = st(); r.evo = Math.max(1, r.evo || 0); addEp(0); ultLearn(); if (K.pl()) K.pl().refreshStats(false); },
    vx() { if (!on()) return {}; return { kc: aw() ? 'rm_ciela' : dl() ? 'rm_evo' : undefined }; },
    remote(rm, v) { const u = rm.ckv = rm.ckv || {}; const want = v.kc === 'rm_evo' || v.kc === 'rm_ciela'; if (want && !u.rmW && rm.model) { u.rmW = mkWings(); rm.model.root.add(u.rmW); } if (!want && u.rmW) { u.rmW.parent && u.rmW.parent.remove(u.rmW); u.rmW = null; }
      const halo = v.kc === 'rm_ciela'; if (halo && !u.rmH && rm.model) { u.rmH = mkHalo(); rm.model.root.add(u.rmH); } if (!halo && u.rmH) { u.rmH.parent && u.rmH.parent.remove(u.rmH); u.rmH = null; } if (u.rmH) u.rmH.rotation.y += 0.03; },
    adminRows(el, { card, say, refresh, h }) { const r = st(); el.append(card('🫧 Rimuru · The Great Evolution', h('div', { class: 'row' },
      h('button', { class: 'btn small', onclick: () => { const id = Object.keys(MIM).find(k => !libHas(k) && !MIM[k].boss && !MIM[k].ult); if (id && learn(id)) say('Learned ' + MIM[id].name); refresh(); } }, '+ Mimic skill'),
      h('button', { class: 'btn small', onclick: () => { const n = Math.min(5, (r.st || 0) + 1); r.st = n; r.q = {}; if (n >= 3) r.dl = true; if (n >= 5) { r.awake = true; r.chainDone = true; ultLearn(); } refreshSite(); say('Rimuru quest ' + n + '/5'); refresh(); } }, 'Quest +1'),
      h('button', { class: 'btn small', onclick: () => { r.st = 0; r.q = {}; r.dl = false; r.awake = false; r.chainDone = false; r.lib = r.lib.filter(x => !x.ult); r.mimic = r.mimic.map(x => x === 'mm_ult' ? null : x); despawnBoss(); refreshSite(); say('Rimuru questline reset'); refresh(); } }, 'Reset line'),
      h('button', { class: 'btn small', onclick: () => { addEp(50); say('EP ' + r.ep); refresh(); } }, '+50 EP')))); },
    _t: { foe: (o) => K.foe(o), refreshSite, spawnBoss, learn, absorb, typeOf, mimicCast, checkQuest, objText, startRitual, startSkill, openTrial, ultCast, mark, mastN, SX, SZ, WX, WZ, VX, VZ, FRAGS, DENS,
      get boss() { return boss; }, get corpses() { return K.corpses; }, get adapt() { return [adaptEl, adaptT]; }, get teles() { return K.teles; }, get ritual() { return ritual; }, get skill() { return skillT; }, get site() { return site; }, get trial() { return trialUI; }, get adds() { return adds; }, get sil() { return silT; } },
  };
  function mkHalo() { const g = new T3.Group(); for (let i = 0; i < 6; i++) { const s = new T3.Mesh(new T3.SphereGeometry(0.09, 8, 6), K.mat(i % 2 ? 0xffffff : 0x4fe0d2, 0.9)); const a = i / 6 * 6.283; s.position.set(Math.cos(a) * 0.7, 2.25, Math.sin(a) * 0.7); g.add(s); }
    const ring = new T3.Mesh(new T3.TorusGeometry(0.7, 0.025, 4, 32), K.mat(0xbff8ff, 0.7)); ring.rotation.x = Math.PI / 2; ring.position.y = 2.25; g.add(ring); return g; }
  // ---------- Great Sage tab ----------
  let sub = 'lib';
  function sageTab(el, refresh) { const h = D.h, r = st(); K.ui.tabs(el, [['lib', '📚 Library'], ['ana', '🔍 Analyzed'], ['stom', '🫧 Stomach']], sub, (id) => { sub = id; refresh(); });
    if (sub === 'lib') { const cap = LIB_CAP(dl(), r.evo || 0); el.append(h('p', { class: 'muted' }, `${libN()}/${cap} skills (+ the Ultimate Skill once Ciela wakes). Mimic casts at 70% of the source, up to 85% at mimic mastery 5 (4 casts per level).${dl() ? ' Two slots: A and B; T casts the active one.' : ''}`));
      if (!r.lib.length) el.append(h('p', {}, 'Empty. Absorb 3 of one kind of foe to learn its skill.'));
      for (const l of r.lib) { const m = MIM[l.id]; if (!m) continue; const slot = r.mimic[0] === l.id ? 'A' : r.mimic[1] === l.id ? 'B' : '';
        el.append(h('div', { class: 'ckAb', 'data-mm': l.id }, h('span', { class: 'ic' }, m.icon), h('div', {}, h('b', {}, `${m.name}${slot ? ` · Mimic ${slot}` : ''}`), h('div', {}, h('small', {}, `from ${m.src} · ${Math.round(mPow(l) * 100)}% power · Magic ${m.cost} · cd ${Math.max(6, m.cd)} s · mastery ${l.m || 1}/5`)), K.ui.bar(((l.n || 0) % 4) / 4, '#4fe0d2')),
          h('div', { class: 'row' }, h('button', { class: 'btn small', 'data-eq': 'A', onclick: () => { r.mimic[0] = l.id; if (r.mimic[1] === l.id) r.mimic[1] = null; r.mimicSel = 0; D.sfx.ui(); refresh(); } }, 'Equip A'),
            dl() ? h('button', { class: 'btn small', 'data-eq': 'B', onclick: () => { r.mimic[1] = l.id; if (r.mimic[0] === l.id) r.mimic[0] = null; r.mimicSel = 1; D.sfx.ui(); refresh(); } }, 'Equip B') : null,
            l.ult ? null : h('button', { class: 'btn small', onclick: () => { if (!confirm(`Digest ${m.name}? Its mastery is lost.`)) return; r.lib = r.lib.filter(x => x !== l); r.mimic = r.mimic.map(x => x === l.id ? null : x); D.sfx.ui(); refresh(); } }, 'Digest')))); }
      if (dl() && r.mimic[1]) el.append(h('button', { class: 'btn small primary', onclick: () => { r.mimicSel = r.mimicSel ? 0 : 1; D.sfx.ui(); refresh(); } }, `Active: Mimic ${r.mimicSel ? 'B' : 'A'} (tap to switch)`)); }
    if (sub === 'ana') { const ks = Object.keys(r.ana); if (!ks.length) el.append(h('p', {}, 'Nothing analyzed yet. Great Sage: Analyze (6) a foe.'));
      for (const k of ks) { const a = r.ana[k]; const t = TYPES[k] || { el: '?', sk: null }; const w = EL_W[t.el];
        el.append(h('div', { class: 'ckSt' + (a.ab >= 3 ? ' done' : '') }, h('span', {}, EL_IC[t.el] || '·'), h('div', {}, h('b', {}, k), h('div', { class: 'd' }, `element ${t.el}${w ? ` · weakness ${w}` : ''} · analyzed ${a.an}× · absorbs ${Math.min(3, a.ab)}/3${t.sk && MIM[t.sk] ? ` → ${MIM[t.sk].name}` : ''}`)))); } }
    if (sub === 'stom') { el.append(h('p', { class: 'muted' }, `${stomachN()}/${STOMACH} material stacks. Expel them for ryo.`)); const e = Object.entries(r.stomach).filter(([, n]) => n > 0);
      for (const [k, n] of e) el.append(h('div', { class: 'ckSt' }, h('span', {}, '🫧'), h('div', {}, h('b', {}, `${k} ×${n}`))));
      if (e.length) el.append(h('button', { class: 'btn small', id: 'rmExpel', onclick: () => { const n = stomachN(); r.stomach = {}; K.p().ryo += n * 6; D.bus.emit('ryo'); K.toast(`Expelled ${n} materials · +${n * 6} ryo`, 'good'); refresh(); } }, 'Expel all for ryo')); }
  }
  return rt;
}

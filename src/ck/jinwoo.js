// JIN-WOO clan runtime (Legendary · Shadow Monarch, 1 in 500). Lazy chunk site/ck_jinwoo.js, plugged into ck_core (contract: src/ck/core.js).
// Design §2.2 + §3.1: shadow soldiers (5 classes, roster/deploy caps, levels, ranks, AI), the 4 techniques + Monarch Form. Questline: Trae's spec (4 quests,
// 3 generals Ignar / Veru / Vellion, then the True Shadow Monarch) on the S0 stage system (p.ck.jinwoo.st = quests done, sub-progress in .q). All procedural.
import { mkKit } from './lib/kit2.js';
import { QL, GEN, GEN_IDS, mkParts } from './lib/jinwoo_quest.js';
const VIO = 0x7b4cff, DEEP = 0x3a0aa8, INK = 0x0c0814;
export const CLS = {
  inf: { n: 'Infantry', ic: '⚔', hp: 1, dm: 1, names: ['Iron', 'Brand', 'Cinder', 'Grit', 'Tallow'] },
  asn: { n: 'Assassin', ic: '🗡', hp: 0.6, dm: 1.6, names: ['Hush', 'Wisp', 'Fang', 'Needle'] },
  tnk: { n: 'Tank', ic: '🛡', hp: 2.2, dm: 0.6, names: ['Bulwark', 'Granite', 'Anvil'] },
  mag: { n: 'Mage', ic: '✦', hp: 0.7, dm: 1.2, names: ['Murk', 'Gloam', 'Ember'] },
  eli: { n: 'Elite', ic: '♛', hp: 3, dm: 2, names: [] },
};
const CLS_I = ['inf', 'asn', 'tnk', 'mag', 'eli'];
const ksOf = (s) => s.g ? GEN[s.g].ks : CLS_I.indexOf(s.c); // remote ks index: 0-4 class, 5-7 generals
export const CAP = (aw, mon) => ({ roster: aw ? 16 : 8, deploy: mon ? 7 : aw ? 5 : 3, elite: aw ? 2 : 1, lvl: aw ? 30 : 20 });
export const sHp = (s) => Math.round((60 + 8 * s.l) * CLS[s.c].hp * (s.rk >= 1 ? 1.2 : 1) * (s.g ? GEN[s.g].hp : 1));
export const sDmg = (s, plv) => (5 + 0.9 * s.l) * CLS[s.c].dm * (1 + 0.02 * plv) * (s.rk >= 1 ? 1.2 : 1) * (s.g ? GEN[s.g].dm : 1);
export const xpNext = (l) => 40 * l;
export function create(KC) {
  const K = mkKit(KC); const game = K.game, D = K.D; const { T3, S, PG, bus, JUTSU_FX, sfx } = D; const V = K.V;
  const P = mkParts(D);
  // questline save (additive): r.qv = 2 marks the 4-quest line; r.q = sub-progress of the current quest; r.gens = generals risen. The old 6-stage chain was never live:
  // an unawakened test save restarts at quest 1 (army and essence kept); an awakened one keeps its awakening and counts as done.
  function migrate(r) { r.qv = 2; if (!r.q || typeof r.q !== 'object') r.q = {}; if (!Array.isArray(r.gens)) r.gens = []; if (!Array.isArray(r.elites)) r.elites = []; if (!Array.isArray(r.army)) r.army = [];
    if (r.awake) { r.st = 4; r.chainDone = true; } else if ((r.st || 0) > 0) { const pc = K.p().claimed || {}; for (let n = 1; n <= 6; n++) delete pc['ck_jinwoo_s' + n]; r.st = 0; r.chainDone = false; } }
  const st = () => { const r = K.p().ck.jinwoo; if (r.qv !== 2) migrate(r); return r; }; const aw = () => !!st().awake;
  const qn = () => Math.min(4, K.stage('jinwoo')); const Q = () => st().q; const hasGen = (g) => st().gens.includes(g);
  let site = null, monT = 0, monCd = 0, deployT = 0, risen = null, lastHit = null, revived = new Set(), gateRun = null, lastSummonT = 0, verdictUsed = false, domain = null;
  const army = []; // live soldiers (Fighter instances)
  const snd = {
    rise() { K.tone('sine', 70, 140, 0.9, 0.3); K.tone('triangle', 420, 140, 0.7, 0.08, 0.05); K.noise(0.8, 300, 1400, 2, 0.18, 'bandpass'); },
    fail() { K.tone('sine', 160, 60, 0.5, 0.2); K.noise(0.4, 900, 200, 1, 0.12); },
    swap() { K.noise(0.12, 2600, 900, 3, 0.25, 'highpass'); K.tone('sine', 300, 120, 0.15, 0.1); },
    grip() { K.tone('sawtooth', 55, 90, 1.1, 0.12); K.noise(1.0, 200, 600, 0.8, 0.15, 'lowpass'); },
    slam() { K.noise(0.5, 900, 60, 0.7, 0.5, 'lowpass'); K.tone('sine', 80, 30, 0.45, 0.4); },
    army() { [55, 82, 110, 165].forEach((f, i) => K.tone('sawtooth', f, f * 1.02, 1.4, 0.06, i * 0.18)); K.noise(1.6, 200, 900, 1, 0.12, 'lowpass'); },
    bolt() { K.tone('square', 520, 180, 0.18, 0.07); },
  };
  // ---------- eligibility + classes ----------
  const banned = (e) => !e || e.isDummy || e.sbBeast || e.rinKind || e.celSeal || e.celGuardian || e.celKind || e.examDuel || e.tourney || e.noExtract || e.ckNo || e.mpFoe || e.duel || (game.vx && game.vx.rt && game.vx.rt.spar && game.vx.rt.spar.e === e);
  const isBossy = K.isBossy;
  const clsOf = (e) => { if (isBossy(e) || e.isNamed) return 'eli'; if (e.ckCls) return e.ckCls; if (e.maxHp > 320) return 'tnk'; if (e.veiled || e.level >= 8 && e.id % 2) return 'asn'; return e.id % 3 === 0 ? 'mag' : 'inf'; };
  const srcName = (e) => (e.name || 'Rogue Ninja').replace(/ · Lv \d+$/, '');
  // ---------- soldiers ----------
  const shadowMat = D.toon(0x16121f); const rimMat = new T3.MeshBasicMaterial({ color: 0x2a1650 });
  function soldierModel(s) {
    if (s.g) { const gi = GEN[s.g]; const big = s.g === 'vellion' ? 1.55 : s.g === 'ignar' ? 1.3 : 1.2;
      const m = D.buildCharacter({ body: 'male', hairstyle: 'short', hair: '#0e0b16', eyes: '#b48cff', outfit: '#141020', headband: 'none', build: s.g === 'vellion' ? 'heavy' : 'broad' }, { outline: false, mask: false, scale: big });
      m.root.traverse(o => { if (o.isMesh && o.material && o.material.type === 'MeshToonMaterial') o.material = shadowMat; }); P[s.g](m, 1);
      const smoke = K.glow(gi.col, 1.8, 0.25); smoke.position.y = 0.5; m.root.add(smoke); const halo = K.glow(gi.col, 0.7, 0.6); halo.position.y = 2.25 * big; m.root.add(halo);
      const tag = D.textSprite(`♛ ${s.n} · General · Lv ${s.l}`, { color: gi.css, size: 26 }); tag.position.y = 2.15 * big; m.root.add(tag); return { m, tag }; }
    const big = s.c === 'tnk' ? 1.15 : s.c === 'eli' ? 1.25 : s.c === 'asn' ? 0.95 : 1;
    const m = D.buildCharacter({ body: s.id % 2 ? 'male' : 'female', hairstyle: ['spiky', 'short', 'swept', 'long'][s.id % 4], hair: '#0e0b16', eyes: '#b48cff', outfit: '#141020', headband: 'none' }, { outline: false, mask: s.c !== 'eli', scale: big, cloak: s.c === 'eli' ? '#120c1e' : null });
    m.root.traverse(o => { if (o.isMesh && o.material && o.material.type === 'MeshToonMaterial') o.material = shadowMat; });
    const head = m.parts && m.parts.head; const eyes = new T3.Group(); for (const x of [-0.07, 0.07]) { const g = K.glow(0xa070ff, 0.18, 1); g.position.set(x, 0.05, 0.2); eyes.add(g); }
    (head || m.root).add(eyes); if (!head) eyes.position.y = 1.62 * big;
    const smoke = K.glow(0x2a1060, 1.4, 0.35); smoke.position.y = 0.4; m.root.add(smoke);
    if (s.c === 'tnk') { const sh = new T3.Mesh(new T3.BoxGeometry(0.12, 0.9, 0.62), rimMat); sh.position.set(-0.42, 1.05, 0.15); m.root.add(sh); }
    if (s.c === 'mag') { const orb = K.glow(0x9a6cff, 0.5, 0.9); orb.position.set(0.35, 1.7, 0.2); m.root.add(orb); }
    if (s.c === 'asn') { const bl = new T3.Mesh(new T3.BoxGeometry(0.04, 0.05, 0.7), new T3.MeshBasicMaterial({ color: 0xb08cff })); bl.position.set(0.32, 0.95, 0.35); m.root.add(bl); }
    if (s.c === 'eli') { for (let i = 0; i < 5; i++) { const sp = new T3.Mesh(new T3.ConeGeometry(0.05, 0.28, 5), K.mat(0x8a4cff, 0.9)); const a = i / 5 * 6.283; sp.position.set(Math.cos(a) * 0.16, 2.05 * big, Math.sin(a) * 0.16); m.root.add(sp); } }
    const tag = D.textSprite(`${CLS[s.c].ic} ${s.n} · Lv ${s.l}`, { color: '#c8b0ff', size: 26 }); tag.position.y = 2.1 * big; m.root.add(tag); return { m, tag };
  }
  const marshalOn = () => qn() >= 3 && army.some(o => o.s.g === 'vellion' && !o.dead); // Grand Marshal (quest 3): +8% damage, +20% health for the others
  const hpBoost = (s) => (aw() ? (s.g ? 1.2 : 1.15) : 1) * (!s.g && marshalOn() ? 1.2 : 1);
  class Soldier extends K.Fighter {
    constructor(s, at, temp) { const { m, tag } = soldierModel(s); super(game, { model: m, maxHp: Math.round(sHp(s) * hpBoost(s)), team: 'player', radius: s.g ? 0.6 : 0.45, name: s.n }); this.s = s; this.tag = tag; this.temp = temp; this.pos.copy(at); this.pos.y = D.groundAt(at.x, at.z);
      this.life = temp ? 30 : s.g ? 90 : 60; this.sk = 3 + Math.random() * 2; this.cd = 0.5 + Math.random() * 0.5; this.think = 0; this.tgt = null; this.stuck = 0; this.sig = 6; this.dr = s.c === 'tnk' ? 0.3 : 0; this.yaw = K.pl().yaw; this.taunt = 0; }
    get dmg() { const s = this.s; let m = (monT > 0 ? 1.3 : 1) * (army.some(o => o.s.rk >= 2) ? 1.05 : 1) * (aw() ? 1.15 : 1);
      if (!s.g && marshalOn()) m *= 1.08; return sDmg(s, K.p().level) * m; }
    hurt(n) { if (this.dead) return; n *= 1 - this.dr; this.hp -= n; K.dmgText(this.pos, String(Math.round(n)), 'hurt'); this.hitFlash = 0.15; if (this.hp <= 0) shatter(this); }
  }
  function spawnSoldier(s, temp) { const pl = K.pl(); const a = Math.random() * 6.283; const at = V(pl.pos.x + Math.cos(a) * 2.5, 0, pl.pos.z + Math.sin(a) * 2.5);
    const o = new Soldier(s, at, temp); army.push(o); K.ring(o.pos, VIO, 0.3, 2.2, 0.7); game.fx.emit(V(at.x, o.pos.y + 0.3, at.z), { n: 26, color: INK, color2: VIO, speed: 1.5, up: 3, life: 0.9, size: 0.9 }); return o; }
  function unsummon(o, fx = true) { const i = army.indexOf(o); if (i >= 0) army.splice(i, 1); if (fx) game.fx.emit(V(o.pos.x, o.pos.y + 0.6, o.pos.z), { n: 14, color: INK, color2: VIO, speed: 1, up: 1.5, life: 0.7, size: 0.8 }); o.remove(); if (o === risen) risen = null; }
  function shatter(o) {
    if (monT > 0 && !revived.has(o.s.id) && !o.temp) { revived.add(o.s.id); o.hp = o.maxHp * 0.5; K.ring(o.pos, VIO, 0.5, 3, 0.6); K.dmgText(o.pos, 'Rises again', 'good'); return; }
    o.dead = true; K.dmgText(o.pos, 'Shattered', 'miss'); snd.fail(); if (!o.temp) { o.s.dead = Date.now() + 45000; o.s.k = o.s.k || 0; } unsummon(o);
  }
  const deployed = () => army.filter(o => !o.temp);
  const live = (s) => army.find(o => o.s === s);
  const ready = (s) => !s.dead || s.dead < Date.now();
  function deploy() {
    const r = st().army; const cap = CAP(aw(), monT > 0); let n = deployed().length, el = deployed().filter(o => o.s.c === 'eli').length;
    const pre = st().preset || []; const order = [...r.filter(s => s.g), ...pre.map(id => r.find(s => s.id === id)).filter(s => s && !s.g), ...r.filter(s => !s.g && !pre.includes(s.id))];
    let added = 0; for (const s of order) { if (n >= cap.deploy) break; if (live(s) || !ready(s)) continue; if (s.c === 'eli' && !s.g && el >= cap.elite) continue; s.dead = 0; setTimeout(() => { if (K.pl()) spawnSoldier(s, false); }, added * 160); n++; added++; if (s.c === 'eli') el++; }
    return added;
  }
  function addXp(s, n) { if (!s || s.temp) return; const cap = CAP(aw()).lvl; s.xp = (s.xp || 0) + n; while (s.l < cap && s.xp >= xpNext(s.l)) { s.xp -= xpNext(s.l); s.l++; K.toast(`🜏 ${s.n} reached Lv ${s.l}`, 'good', true); const o = live(s); if (o) { o.maxHp = sHp(s); o.hp = Math.min(o.maxHp, o.hp + 20); o.model.root.remove(o.tag); o.tag = D.textSprite(`${CLS[s.c].ic} ${s.n} · Lv ${s.l}`, { color: '#c8b0ff', size: 26 }); o.tag.position.y = 2.1; o.model.root.add(o.tag); } } if (s.l >= cap) s.xp = 0; }
  function newSoldier(e, c) { const r = st(); const names = CLS[c].names; const used = new Set(r.army.map(s => s.n));
    let n = c === 'eli' ? srcName(e) : names.find(x => !used.has(x)) || names[r.nextId % names.length] + ' ' + (1 + Math.floor(r.nextId / names.length));
    return { id: r.nextId++, n: n.slice(0, 16), c, l: Math.max(1, Math.min(CAP(aw()).lvl, Math.round((e.level || 1) * 0.6))), xp: 0, rk: 0, src: srcName(e), k: 0, dead: 0 }; }
  // ---------- the 4 techniques + Monarch Form ----------
  Object.assign(JUTSU_FX, {
    jw_extract(g, pl) {
      const c = K.nearCorpse(aw() ? 9 : 6); if (!c) { K.toast(`No corpse close enough (${aw() ? 9 : 6} m)`, 'warn'); pl.chakra += 20; pl.cool.jw_extract = 0.5; return; }
      if (c.gen) { ariseGeneral(c, g, pl); return; }
      const r = st(); const cap = CAP(aw()); if (r.army.filter(s => !s.g).length >= cap.roster) { K.toast(`Your army is full (${cap.roster}). Dismiss a soldier in Clan Details → Army`, 'warn'); pl.chakra += 20; return; }
      if (c.cls === 'eli' && c.boss) { if (qn() < 1 && !K.p().godmode) { K.toast('Boss shadows answer only after Quest 1 (The Blood-Red Commander)', 'warn'); return; } if (r.elites.includes(c.src)) { K.toast('That boss already serves you', 'warn'); K.dropCorpse(c); return; } }
      const lvl = PG.clanLevel(K.p(), 'jinwoo'); const chance = (c.cls === 'eli' ? (c.boss ? (aw() ? 0.35 : 0.25) : 0.4) : 0.75 + 0.01 * lvl) + (aw() ? 0.1 : 0);
      const at = c.at; snd.rise();
      const ink = new T3.Mesh(new T3.CylinderGeometry(0.2, 0.7, 2, 10, 1, true), K.mat(INK, 0.9, false)); ink.position.set(at.x, at.y + 1, at.z);
      g.fx.addMesh(ink, 1.1, (m, t) => { m.scale.set(1 - t * 0.5, Math.min(1, t * 2), 1 - t * 0.5); m.material.opacity = 0.9 * (1 - t / 1.1); });
      g.fx.emit(V(at.x, at.y + 0.4, at.z), { n: 30, color: INK, color2: VIO, speed: 1.2, up: 3.5, life: 1.0, size: 0.8 });
      const ok = (K.p().forceExtract || Math.random() < chance); c.tries = (c.tries || 0) + 1;
      if (!ok) { K.dmgText(at, 'The shadow resists.', 'miss'); setTimeout(snd.fail, 500); if (!c.boss || c.tries >= 3) K.dropCorpse(c); return; }
      const s = newSoldier(c.e, c.cls); s.src = c.src; r.army.push(s); if (c.cls === 'eli') r.elites.push(c.src); K.dropCorpse(c);
      setTimeout(() => { K.ring(at, VIO, 0.3, 2.6, 0.8); K.toast(`🜏 ARISE · ${s.n} (${CLS[s.c].n}, Lv ${s.l}) joins your army`, 'good'); const eyes = K.glow(0xb48cff, 0.9, 1); eyes.position.set(at.x, at.y + 1.6, at.z); g.fx.addMesh(eyes, 0.8, (m, t) => { m.material.opacity = 1 - t / 0.8; }); }, 600);
      r.extracted = (r.extracted || 0) + 1; PG.addClanXp(K.p(), 25, 'jinwoo'); if (trial) { trial.ex++; trialMsg(); }
    },
    jw_exchange(g, pl, jm) {
      const fw = pl.forward(); let best = null, bs = -9; for (const o of army) { const dx = o.pos.x - pl.pos.x, dz = o.pos.z - pl.pos.z, d = Math.hypot(dx, dz); if (d > 40) continue; const sc = (dx * fw.x + dz * fw.z) / (d || 1) + (o.s.mark ? 3 : 0) - d / 80; if (sc > bs) { bs = sc; best = o; } }
      if (!best) { K.toast('No deployed soldier within 40 m to swap with', 'warn'); pl.chakra += 15; pl.cool.jw_exchange = 0.5; return; }
      snd.swap(); const a = pl.pos.clone(), b = best.pos.clone();
      for (const q of [a, b]) { K.ring(q, DEEP, 0.4, 1.8, 0.4); g.fx.emit(V(q.x, q.y + 0.6, q.z), { n: 18, color: INK, color2: VIO, speed: 2, up: 0.6, life: 0.4, size: 0.8 }); }
      pl.pos.copy(b); best.pos.copy(a); pl.invulnT = Math.max(pl.invulnT, 0.3); if (trial) { trial.xc++; trialMsg(); }
      if (best.s.mark) { best.s.mark = 0; K.dmgText(best.pos, 'Decree cleansed', 'good'); bus.emit('ckJw', { type: 'cleanse' }); }
      for (const e of K.near(pl.pos, 2.5)) K.hit(e, { dmg: 18 * jm, kind: 'melee', knock: 4 });
    },
    jw_authority(g, pl, jm) {
      K.aim(12); snd.grip(); const hit = K.cone(pl, 12, 0.5); const f = pl.forward();
      const dist = new T3.Mesh(new T3.RingGeometry(0.4, 1.2, 32), K.mat(0xb090ff, 0.25)); dist.position.set(pl.pos.x + f.x * 6, pl.pos.y + 1.2, pl.pos.z + f.z * 6); dist.lookAt(pl.pos.x, pl.pos.y + 1.2, pl.pos.z);
      g.fx.addMesh(dist, 0.7, (m, t) => { m.scale.setScalar(1 + t * 6); m.material.opacity = 0.25 * (1 - t / 0.7); });
      for (const e of hit) { if (e.isDummy) { K.hit(e, { dmg: 40 * jm }); continue; }
        if (e.ckShield) { e.shieldOff = 4; K.dmgText(e.pos, 'Shield torn away', 'good'); }
        if (isBossy(e)) { const dx = e.pos.x - pl.pos.x, dz = e.pos.z - pl.pos.z, d = Math.hypot(dx, dz) || 1; e.knock.set(dx / d * 14, 0, dz / d * 14); K.hit(e, { dmg: 40 * jm }); continue; }
        e.vy = 7.5; e.grounded = false; e.stunT = Math.max(e.stunT, 1.5); g.fx.dust(V(e.pos.x, e.pos.y + 0.1, e.pos.z));
        setTimeout(() => { if (e.dead) return; e.vy = -18; setTimeout(() => { if (e.dead) return; snd.slam(); K.ring(e.pos, 0xb090ff, 0.3, 3, 0.4); g.fx.dust(V(e.pos.x, e.pos.y + 0.1, e.pos.z)); K.hit(e, { dmg: 40 * jm, launch: 0 }); g.shake(0.2); }, 180); }, 1050); }
      const c = K.nearCorpse(12); if (c) { c.at.set(pl.pos.x + f.x * 1.5, c.at.y, pl.pos.z + f.z * 1.5); c.g.position.copy(c.at); }
    },
    jw_army(g, pl) { if (deployed().length && deployed().length >= CAP(aw(), monT > 0).deploy) { for (const o of deployed()) unsummon(o); pl.cool.jw_army = 5; pl.chakra = Math.min(pl.maxChakra, pl.chakra + 45); K.toast('Shadows recalled'); return; }
      const n = deploy(); snd.army(); deployT = 60; lastSummonT = g.time; K.ring(pl.pos, VIO, 0.5, 6, 1.0, 0.9); K.ring(pl.pos, DEEP, 0.5, 4, 1.3, 0.7);
      if (!n) { K.toast(st().army.length ? 'Every soldier is deployed or still re-forming' : 'Your army is empty. Defeat foes and use Shadow Extraction on their corpses.', 'warn'); pl.cool.jw_army = 2; pl.chakra += 45; } },
  });
  // ---------- aura (Monarch Form) ----------
  let aura = null;
  function auraOn(on) { const pl = K.pl(); if (!pl) return; if (on && !aura) { aura = new T3.Group(); for (let i = 0; i < 8; i++) { const sp = new T3.Mesh(new T3.ConeGeometry(0.06, 0.45, 5), K.mat(0x8a4cff, 0.9)); const a = i / 8 * 6.283; sp.position.set(Math.cos(a) * 0.2, 2.0, Math.sin(a) * 0.2); aura.add(sp); }
      const cloak = K.glow(0x3a0aa8, 3.2, 0.55); cloak.position.y = 1.1; aura.add(cloak); pl.model.root.add(aura); }
    if (!on && aura) { aura.parent && aura.parent.remove(aura); aura = null; } }
  // ---------- soldier AI (10 Hz think) ----------
  function pickTarget(o) { const pl = K.pl(); if (lastHit && !lastHit.dead && o.distTo(lastHit) < 16) return lastHit;
    let b = null, bd = 12; for (const e of K.alive()) { if (banned(e) && !e.isBoss) { if (e.examDuel || e.mpFoe || e.duel) {} else continue; } const d = Math.min(o.distTo(e), Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z)); if (d < bd && (e.aggro || d < 6)) { bd = d; b = e; } } return b; }
  function soldierUpdate(o, dt) {
    const pl = K.pl(); o.t += dt; o.cd -= dt; o.life -= dt; o.think -= dt; o.sig -= dt; o.taunt -= dt; o.sk -= dt;
    if (o.life <= 0 || pl.dead) { unsummon(o); return; }
    const dPl = o.distTo(pl); if (dPl > 40 || o.stuck > 3) { o.pos.set(pl.pos.x - 1.5, pl.pos.y, pl.pos.z - 1.5); o.stuck = 0; K.puff(V(o.pos.x, o.pos.y + 1, o.pos.z), VIO, 12); }
    if (o.think <= 0) { o.think = 0.1; if (!o.tgt || o.tgt.dead || o.distTo(o.tgt) > 18 || dPl > 14 && !o.tgt.aggro) o.tgt = pickTarget(o);
      if (o.s.mark && o.markT > 0) o.tgt = null; }
    let vx = 0, vz = 0; const c = o.s.c; const sp = (c === 'asn' ? 8.5 : c === 'tnk' ? 5.5 : 7) * (monT > 0 ? 1.1 : 1);
    const t = o.tgt;
    if (o.s.mark && o.markT > 0) { // Vaelith's decree: the marked soldier turns on you
      o.markT -= dt; o.faceTo(pl.pos.x, pl.pos.z, dt * 8); const d = dPl; if (d > 1.8) { const f = o.forward(); vx = f.x * sp; vz = f.z * sp; o.setState('run'); } else if (o.cd <= 0) { o.cd = 1.1; o.setState('light1'); D.applyHit(game, pl, { dmg: o.dmg * 0.6, from: o, kind: 'melee', knock: 3 }); }
      if (o.markT <= 0) o.s.mark = 0;
    } else if (t) {
      const d = o.distTo(t); o.faceTo(t.pos.x, t.pos.z, dt * 10);
      const want = c === 'mag' ? 13 : c === 'asn' ? 1.3 : 1.8;
      if (c === 'asn' && d < 7 && d > 2.2 && o.cd <= 0) { const f = t.forward(); o.pos.set(t.pos.x - f.x * 1.2, o.pos.y, t.pos.z - f.z * 1.2); o.faceTo(t.pos.x, t.pos.z, 1); K.puff(K.chest(o, 0.8), INK, 10); }
      if (c === 'mag' && d < 10) { const f = o.forward(); vx = -f.x * sp * 0.6; vz = -f.z * sp * 0.6; o.setState('run'); }
      else if (d > want + 0.4) { const f = o.forward(); vx = f.x * sp; vz = f.z * sp; o.setState('run'); }
      else o.setState('idle');
      if (c === 'tnk' && d < 4 && o.taunt <= 0) { o.taunt = 3; taunt(t, o); }
      if (o.cd <= 0) {
        if (c === 'mag' && d < 18) { o.cd = 2; snd.bolt(); const dir = V(t.pos.x - o.pos.x, (t.pos.y + 1) - (o.pos.y + 1.4), t.pos.z - o.pos.z).normalize(); const m = K.sph(0x8a5cff, 0.25); m.add(K.sph(0x1a0830, 0.14, 1));
          D.spawnProjectile(game, { pos: V(o.pos.x, o.pos.y + 1.4, o.pos.z).addScaledVector(dir, 0.6), vel: dir.multiplyScalar(22), team: 'player', dmg: 0, radius: 0.5, life: 1, mesh: m, from: o,
            onHit: (pr, e) => { pr.life = 0; soldierHit(o, e, o.dmg); }, trail: (pr) => game.fx.emit(pr.pos, { n: 1, color: 0x5a2cff, speed: 0.3, life: 0.3, size: 0.4 }) }); }
        else if (c !== 'mag' && d < want + 0.9) { o.cd = c === 'asn' ? 0.8 : c === 'tnk' ? 1.4 : c === 'eli' ? 1.0 : 1.1; o.setState(Math.random() < 0.5 ? 'light1' : 'light2'); const cr = c === 'asn' && Math.random() < 0.3;
          soldierHit(o, t, o.dmg * (cr ? 1.75 : 1), cr); }
      }
      if (c === 'eli' && o.sig <= 0 && d < 4) { o.sig = 8; K.ring(o.pos, VIO, 0.5, 4.5, 0.5); game.shake(0.15); for (const e of K.near(o.pos, 4)) soldierHit(o, e, o.dmg * 2.5); }
      if (o.s.g) genSkill(o, t, d);
    } else { // follow (leash 14 m) in a loose arc behind you
      const i = army.indexOf(o), a = pl.yaw + Math.PI + (i - army.length / 2) * 0.55; const fx = pl.pos.x + Math.sin(a) * 3, fz = pl.pos.z + Math.cos(a) * 3; const d = Math.hypot(fx - o.pos.x, fz - o.pos.z);
      if (d > 1) { o.faceTo(fx, fz, dt * 8); const f = o.forward(); const k = Math.min(1.6, d / 3); vx = f.x * sp * k; vz = f.z * sp * k; o.setState('run'); } else { o.setState('idle'); o.faceTo(pl.pos.x + Math.sin(pl.yaw) * 10, pl.pos.z + Math.cos(pl.yaw) * 10, dt * 3); }
    }
    for (const q of army) if (q !== o) { const ox = o.pos.x - q.pos.x, oz = o.pos.z - q.pos.z, od = Math.hypot(ox, oz); if (od < 1.1 && od > 0.01) { vx += ox / od * 2.5; vz += oz / od * 2.5; } }
    const before = o.pos.clone(); o.physics(dt, vx, vz); o.speedNow = Math.hypot(vx, vz); if (o.speedNow > 2 && before.distanceTo(o.pos) < o.speedNow * dt * 0.2) o.stuck += dt; else o.stuck = 0;
    o.syncModel(dt); if (o.s.g) { if (o.s.g === 'veru') P.veruAnim(o.model, game.time, 1); else P.capeAnim(o.model, game.time, o.speedNow || 0); }
  }
  function soldierHit(o, e, dmg, crit) { if (!e || e.dead) return; if (e.mpFoe || e.duel || e.examDuel) dmg *= 0.5; D.applyHit(game, e, { dmg, from: o, kind: 'shadow', crit, knock: o.s.c === 'tnk' ? 6 : 3 }); }
  // tank taunt: the foe chases the tank (its swings hit the tank, not you) for 3 s
  function taunt(e, o) { if (e.dead || isBossy(e) && Math.random() < 0.5) return; e._ckT = o; e._ckTT = 3; if (!e._ckTgt) { e._ckTgt = e.target; e.target = function () { return this._ckT && !this._ckT.dead && this._ckTT > 0 ? { pos: this._ckT.pos, decoy: true, ck: this._ckT } : this._ckTgt.call(this); }; }
    K.dmgText(e.pos, 'Taunted', 'miss'); }
  function tauntTick(dt) { for (const e of game.enemies) { if (!e._ckT) continue; e._ckTT -= dt; const o = e._ckT; if (o.dead || e._ckTT <= 0 || e.dead) { e._ckT = null; continue; }
      if (e.state === 'attack' && !e._ckHit && e.t > 0.08) { e._ckHit = true; if (e.distTo(o) < 2.8) o.hurt(e.dmg * (e.comboN === 2 ? 1.5 : 1)); } if (e.state !== 'attack') e._ckHit = false; } }
  // ---------- Monarch Form (T): 40 chakra, 25 s, 90 s cooldown; needs the awakening (Quest 4) ----------
  function monarch() { const pl = K.pl(), p = K.p(); if (!st().awake) { K.toast('Monarch Form unlocks with Quest 4 · The True Shadow Monarch (Clan Details → Questline)', 'warn'); sfx.error(); return; }
    if (monT > 0) { if (!verdictUsed) { verdict(); return; } monT = 0.01; return; } if (monCd > 0 && !p.godmode) { K.toast(`Monarch Form recharging (${Math.ceil(monCd)}s)`, 'warn', true); return; } if (pl.chakra < 40 && !p.godmode) { K.toast('Not enough chakra (40)', 'warn'); sfx.error(); return; }
    pl.chakra -= p.godmode ? 0 : 40; monT = 25; monCd = 90; revived.clear(); verdictUsed = false; sfx.shadow(); snd.army(); game.shake(0.4); K.ring(pl.pos, DEEP, 0.5, 8, 1.2); K.ring(pl.pos, VIO, 0.5, 5, 0.9); domainOn(true);
    KC.emitCk('form', 'jw_mon'); K.toast('👑 MONARCH FORM · Monarch\u2019s Domain is up · press T again for Monarch\u2019s Verdict', 'good'); deploy(); }
  // Monarch's Domain: a 12 m field that follows you in Monarch Form. Foes inside take +10% from you; it shows where your army fights.
  function domainOn(v) { if (v && !domain) { domain = new T3.Group(); const d = new T3.Mesh(new T3.CircleGeometry(12, 48), K.mat(0x1a0838, 0.32, false)); d.rotation.x = -Math.PI / 2; domain.add(d);
      const r1 = new T3.Mesh(new T3.RingGeometry(11.6, 12, 64), K.mat(VIO, 0.75)); r1.rotation.x = -Math.PI / 2; r1.position.y = 0.01; domain.add(r1); const runes = new T3.Group();
      for (let i = 0; i < 12; i++) { const m = new T3.Mesh(new T3.PlaneGeometry(0.5, 1.0), K.mat(0x9a6cff, 0.6)); const a = i / 12 * 6.283; m.position.set(Math.cos(a) * 9.6, 0.03, Math.sin(a) * 9.6); m.rotation.set(-Math.PI / 2, 0, -a); runes.add(m); }
      domain.add(runes); domain.userData.runes = runes; game.scene.add(domain); }
    if (!v && domain) { game.scene.remove(domain); domain = null; } }
  // Monarch's Verdict (the exclusive ultimate, once per Monarch Form): every deployed shadow lands on one spot and a field of shadow spears rises there
  function verdict() { const pl = K.pl(); verdictUsed = true; const t = K.aim(25); const f = pl.forward(); const at = t ? V(t.pos.x, 0, t.pos.z) : V(pl.pos.x + f.x * 9, 0, pl.pos.z + f.z * 9); at.y = D.groundAt(at.x, at.z);
    const dep = deployed(); snd.army(); game.shake(0.5); K.toast('⚖ MONARCH\u2019S VERDICT', 'good'); K.tele(at, 6.5, 0x9a4cff, 0.7, () => {});
    for (const o of dep) { K.puff(K.chest(o, 0.8), INK, 10); o.pos.set(at.x + (Math.random() - 0.5) * 6, o.pos.y, at.z + (Math.random() - 0.5) * 6); K.puff(K.chest(o, 0.8), VIO, 10); }
    setTimeout(() => { if (!K.pl()) return; for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283, r = Math.random() * 5.5; const sp = new T3.Mesh(new T3.ConeGeometry(0.22, 3.2, 5), K.mat(i % 3 ? VIO : 0xd0b0ff, 0.9)); const x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r, y = D.groundAt(x, z);
        game.fx.addMesh(sp, 1.0, (m, tt) => { m.position.set(x, y - 1.6 + Math.min(1, tt * 6) * 2.4, z); m.material.opacity = 0.9 * (1 - tt); }); }
      const dmg = (90 + 18 * dep.length) * (1 + 0.02 * K.p().level); for (const e of K.near(at, 6.5)) K.hit(e, { dmg: isBossy(e) ? dmg * 0.8 : dmg, knock: 8 });
      K.ring(at, VIO, 0.5, 7.5, 0.8, 0.9); K.flash(V(at.x, at.y + 1.2, at.z), 0xb090ff, 4, 0.4); snd.slam(); game.shake(0.45); }, 700); }
  // ---------- generals in the field (Q1-3 rewards) ----------
  function genSkill(o, t, d) { if (o.sk > 0 || !t || t.dead) return; const g = o.s.g, col = GEN[g].col;
    if (g === 'ignar' && d < 9) { o.sk = 7; const dir = V(t.pos.x - o.pos.x, 0, t.pos.z - o.pos.z).normalize(); const a = o.pos.clone(); o.pos.set(t.pos.x + dir.x * 1.5, o.pos.y, t.pos.z + dir.z * 1.5); o.faceTo(t.pos.x, t.pos.z, 1); o.setState('light2');
      const len = Math.max(1, a.distanceTo(o.pos)); const ln = new T3.Mesh(new T3.PlaneGeometry(0.45, len), K.mat(col, 0.8)); ln.rotation.set(-Math.PI / 2, 0, -Math.atan2(dir.x, dir.z)); ln.position.set((a.x + o.pos.x) / 2, o.pos.y + 0.9, (a.z + o.pos.z) / 2);
      game.fx.addMesh(ln, 0.35, (m, tt) => { m.material.opacity = 0.8 * (1 - tt / 0.35); }); for (const e of K.near(V((a.x + o.pos.x) / 2, 0, (a.z + o.pos.z) / 2), len / 2 + 1)) soldierHit(o, e, o.dmg * 1.1, true); K.tone('sawtooth', 900, 200, 0.2, 0.06); }
    else if (g === 'veru' && d < 4) { o.sk = 9; K.ring(o.pos, col, 0.4, 4.5, 0.6, 0.8); K.puff(K.chest(o, 0.8), col, 24, { speed: 5 }); let n = 0; for (const e of K.near(o.pos, 4.5)) { soldierHit(o, e, o.dmg * 0.9); n++; }
      if (n) { const pl = K.pl(); pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * 0.03 * Math.min(3, n)); K.dmgText(pl.pos, 'Venom Burst', 'good'); } K.noise(0.3, 3000, 900, 2, 0.1, 'bandpass'); }
    else if (g === 'vellion' && d < 5) { o.sk = 11; game.shake(0.25); K.ring(o.pos, col, 0.5, 6.5, 0.7, 0.9); K.ring(o.pos, VIO, 0.5, 4, 0.5, 0.7); for (const e of K.near(o.pos, 6.5)) soldierHit(o, e, o.dmg * 1.3); o.setState('light1'); K.tone('sine', 90, 40, 0.6, 0.3); } }
  // ---------- Hollow Gate site + dungeon ----------
  const RL = (x, z) => (D.rel ? D.rel('jinwoo', x, z) : [x, z]); // 1.2 open world: the whole site group stands in the Hollow Gate Ruins (south-west Emberwood)
  const [GX, GZ] = RL(-178, 10); const AX = GX + 14, AZ = GZ; // the arena ring east of the gate
  const TABS = [[GX - 6, GZ - 9, 'The First Gate', 'He was the weakest of the hunters who walked in.\nHe was the only one who walked out.\nWhat knelt to him in the dark still kneels.'],
    [GX - 7, GZ + 9, 'The Kneeling Host', 'A shadow remembers the hand that broke it.\nCall it by name and it will rise.\nBut a shadow is not a slave: it can be broken, and it will need time to re-form.'],
    [GX + 4, GZ - 12, 'The Monarch\u2019s Crown', 'When the army is large enough, the army is the crown.\nThe one who carries it must still stand in front.']];
  function buildSite(scene) {
    if (site && site.parent) site.parent.remove(site); site = null; if (!scene || !on()) return; const g = new T3.Group(); g.name = 'ckJinwooSite'; scene.add(g); site = g; const y0 = D.groundAt(GX, GZ);
    const black = D.toon(0x14101c), dark = D.toon(0x231c30);
    for (const s of [-1, 1]) { const col = new T3.Mesh(new T3.BoxGeometry(1.2, 9, 1.2), black); col.position.set(GX, y0 + 6, GZ + s * 3.6); g.add(col); D.addCollider(GX, GZ + s * 3.6, 0.9); }
    const lintel = new T3.Mesh(new T3.BoxGeometry(1.4, 1.1, 9), black); lintel.position.set(GX, y0 + 10.8, GZ); g.add(lintel);
    const portal = new T3.Mesh(new T3.PlaneGeometry(6, 8), new T3.MeshBasicMaterial({ map: K.tex('jwPortal', 128, 160, (c, w, hh) => { const gr = c.createRadialGradient(w / 2, hh / 2, 4, w / 2, hh / 2, w * 0.7); gr.addColorStop(0, '#d8c0ff'); gr.addColorStop(0.25, '#6b3cff'); gr.addColorStop(0.7, '#1a0838'); gr.addColorStop(1, 'rgba(10,4,20,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, hh); c.strokeStyle = 'rgba(200,170,255,.5)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(w / 2, hh / 2, 6 + i * 5, i, i + 2.2); c.stroke(); } }), transparent: true, opacity: 0.9, side: T3.DoubleSide, depthWrite: false }));
    portal.position.set(GX, y0 + 5.8, GZ); portal.rotation.y = Math.PI / 2; g.add(portal); site.userData.portal = portal;
    const ring = new T3.Mesh(new T3.TorusGeometry(4.2, 0.18, 8, 48), K.mat(VIO, 0.85)); ring.position.copy(portal.position); ring.rotation.y = Math.PI / 2; g.add(ring); site.userData.ring = ring;
    const floor = new T3.Mesh(new T3.CircleGeometry(12, 40), D.toon(0x1c1726)); floor.rotation.x = -Math.PI / 2; floor.position.set(AX, D.groundAt(AX, AZ) + 0.05, AZ); g.add(floor);
    const inner = new T3.Mesh(new T3.RingGeometry(11.4, 12, 48), K.mat(VIO, 0.6)); inner.rotation.x = -Math.PI / 2; inner.position.set(AX, D.groundAt(AX, AZ) + 0.07, AZ); g.add(inner); site.userData.arenaRing = inner;
    for (let i = 0; i < 16; i++) { if (i === 8) continue; const a = i / 16 * 6.283; const x = AX + Math.cos(a) * 12.8, z = AZ + Math.sin(a) * 12.8; const w = new T3.Mesh(new T3.BoxGeometry(1, 2.2 + (i % 3) * 0.6, 4.4), dark); w.position.set(x, D.groundAt(x, z) + 1.1, z); w.rotation.y = -a; g.add(w); }
    // the speaking statue: a kneeling knight carved from black stone
    const kx = GX + 3, kz = GZ + 7; const ky = D.groundAt(kx, kz); const st0 = new T3.Mesh(new T3.CylinderGeometry(1.3, 1.5, 0.6, 10), dark); st0.position.set(kx, ky + 0.3, kz); g.add(st0);
    const body = new T3.Mesh(new T3.BoxGeometry(0.9, 1.1, 0.7), black); body.position.set(kx, ky + 1.3, kz); body.rotation.x = 0.35; g.add(body);
    const hd = new T3.Mesh(new T3.SphereGeometry(0.32, 10, 8), black); hd.position.set(kx, ky + 2.05, kz + 0.25); g.add(hd);
    const sw = new T3.Mesh(new T3.BoxGeometry(0.08, 1.6, 0.16), dark); sw.position.set(kx + 0.5, ky + 1.2, kz + 0.5); g.add(sw);
    for (const x of [-0.1, 0.1]) { const eg = K.glow(0xa070ff, 0.22, 1); eg.position.set(kx + x, ky + 2.08, kz + 0.52); g.add(eg); }
    const tg = D.textSprite('The Kneeling Knight', { color: '#c8b0ff', size: 26 }); tg.position.set(kx, ky + 3, kz); g.add(tg);
    site.userData.ilsa = K.npc(g, GX + 4, GZ - 4, 'Gatewarden Ilsa Varn', { hair: '#3a3046', outfit: '#2a2238', hairstyle: 'ponytail' }, '#d8c0ff');
    site.userData.tabs = TABS.map(([x, z, t, b], i) => ({ ...K.tablet(g, x, z, VIO, t), i, t, b }));
    site.userData.knight = { x: kx, z: kz };
    buildQuestSites(g);
  }
  // ---------- questline sites (all built only for a Jin-Woo player) ----------
  const E1 = RL(-130, -62), A1 = RL(-82, -40), I2 = RL(-75, 70), B3 = RL(-112, -104); // hidden stair · Crimson Hall · Ant Island · the old battlefield
  const RED = 0xff2a3c, ANTC = 0xc08040, VEN = 0x6cffc0, GOLD = 0xffc850;
  function buildQuestSites(g) { const u = site.userData; const black = D.toon(0x14101c), stone = D.toon(0x3a3640);
    { const [x, z] = E1, y = D.groundAt(x, z); const q = new T3.Group(); q.position.set(x, y, z); g.add(q); // the hidden stair: toppled stones around a dark stairwell; its seam glows when you are close
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; const s = new T3.Mesh(new T3.BoxGeometry(1.1, 0.6 + (i % 3) * 0.5, 0.9), stone); s.position.set(Math.cos(a) * 3.4, 0.3, Math.sin(a) * 3.4); s.rotation.set(0.3 * (i % 2), a, 0.2); q.add(s); }
      const hole = new T3.Mesh(new T3.BoxGeometry(2.2, 0.12, 1.5), black); hole.position.y = 0.06; q.add(hole); for (let i = 0; i < 3; i++) { const sp = new T3.Mesh(new T3.BoxGeometry(1.9, 0.08, 0.3), stone); sp.position.set(0, 0.1, -0.45 + i * 0.4); q.add(sp); }
      const seam = new T3.Mesh(new T3.RingGeometry(1.2, 1.5, 28), K.mat(RED, 0)); seam.rotation.x = -Math.PI / 2; seam.position.y = 0.14; q.add(seam); u.seam = seam; }
    { const [x, z] = A1, y = D.groundAt(x, z); const q = new T3.Group(); q.position.set(x, y, z); g.add(q); // the Crimson Hall
      const fl = new T3.Mesh(new T3.CircleGeometry(14, 40), D.toon(0x1a0e12)); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.06; q.add(fl);
      const rim = new T3.Mesh(new T3.RingGeometry(13.4, 14, 48), K.mat(RED, 0.6)); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.08; q.add(rim); u.a1rim = rim;
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; const hh = 3 + (i % 3) * 1.6; const pl = new T3.Mesh(new T3.CylinderGeometry(0.55, 0.7, hh, 8), black); pl.position.set(Math.cos(a) * 15, hh / 2, Math.sin(a) * 15); q.add(pl); D.addCollider(x + Math.cos(a) * 15, z + Math.sin(a) * 15, 0.7);
        if (i % 2 === 0) { const b = new T3.Mesh(new T3.PlaneGeometry(1.1, 2.6), new T3.MeshBasicMaterial({ color: 0x6a0a18, side: T3.DoubleSide })); b.position.set(Math.cos(a) * 14.3, hh - 1.5, Math.sin(a) * 14.3); b.rotation.y = -a + Math.PI / 2; q.add(b); } }
      const ped = new T3.Mesh(new T3.CylinderGeometry(1.2, 1.5, 0.4, 10), black); ped.position.y = 0.2; q.add(ped); const sw = new T3.Mesh(new T3.BoxGeometry(0.1, 1.8, 0.28), K.mat(RED, 0.9)); sw.position.y = 1.3; q.add(sw); u.a1sw = sw; }
    { const [x, z] = I2, y = D.groundAt(x, z); const q = new T3.Group(); q.position.set(x, y, z); g.add(q); // Ant Island: a dark lagoon, a sandbar, the hive
      const wat = new T3.Mesh(new T3.RingGeometry(13, 23, 56), new T3.MeshBasicMaterial({ color: 0x0c2632, transparent: true, opacity: 0.86, depthWrite: false })); wat.rotation.x = -Math.PI / 2; wat.position.y = 0.22; q.add(wat);
      const shim = new T3.Mesh(new T3.RingGeometry(13.2, 22.6, 56, 1), K.mat(0x3a8aa8, 0.12)); shim.rotation.x = -Math.PI / 2; shim.position.y = 0.25; q.add(shim); u.shim = shim;
      const isl = new T3.Mesh(new T3.CircleGeometry(13, 36), D.toon(0x3a3020)); isl.rotation.x = -Math.PI / 2; isl.position.y = 0.3; q.add(isl);
      const cw = new T3.Mesh(new T3.BoxGeometry(3, 0.3, 11), D.toon(0x4a4236)); cw.position.set(0, 0.2, 17.5); q.add(cw);
      const mound = new T3.Mesh(new T3.ConeGeometry(4.2, 5.4, 12), D.toon(0x2a1e14)); mound.position.y = 2.9; q.add(mound); D.addCollider(x, z, 3.4);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.4; const hl = new T3.Mesh(new T3.CircleGeometry(0.45, 10), new T3.MeshBasicMaterial({ color: 0x050304 })); hl.position.set(Math.cos(a) * 2.9, 1.6 + (i % 2) * 1.2, Math.sin(a) * 2.9); hl.lookAt(hl.position.x * 3, hl.position.y, hl.position.z * 3); q.add(hl); }
      const door = new T3.Mesh(new T3.CircleGeometry(1.2, 16, 0, Math.PI), new T3.MeshBasicMaterial({ color: 0x050304, side: T3.DoubleSide })); door.position.set(0, 0.35, 4.05); q.add(door); u.hiveGlow = K.glow(ANTC, 1.6, 0.0); u.hiveGlow.position.set(0, 0.9, 4.3); q.add(u.hiveGlow);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; const sp = new T3.Mesh(new T3.ConeGeometry(0.3, 1.6 + (i % 3) * 0.6, 5), D.toon(0x22180e)); sp.position.set(Math.cos(a) * 10, 0.9, Math.sin(a) * 10); sp.rotation.z = Math.cos(a) * 0.3; q.add(sp); } }
    { const [x, z] = B3, y = D.groundAt(x, z); const q = new T3.Group(); q.position.set(x, y, z); g.add(q); // the ancient battlefield
      const ash = new T3.Mesh(new T3.CircleGeometry(19, 40), D.toon(0x26221e)); ash.rotation.x = -Math.PI / 2; ash.position.y = 0.05; q.add(ash);
      const rim = new T3.Mesh(new T3.RingGeometry(18.4, 19, 56), K.mat(GOLD, 0.35)); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.07; q.add(rim); u.b3rim = rim;
      const spear = D.toon(0x3a3028), bone = D.toon(0xb8b0a0), rag = new T3.MeshBasicMaterial({ color: 0x2a1840, side: T3.DoubleSide });
      for (let i = 0; i < 28; i++) { const a = i * 2.39, r = 5 + (i * 7.3 % 13); const s = new T3.Mesh(new T3.CylinderGeometry(0.04, 0.05, 2.6, 4), spear); s.position.set(Math.cos(a) * r, 1.0, Math.sin(a) * r); s.rotation.set(0.5 * Math.sin(i), 0, 0.5 * Math.cos(i * 1.7)); q.add(s);
        if (i % 4 === 0) { const f = new T3.Mesh(new T3.PlaneGeometry(0.7, 1.0), rag); f.position.set(Math.cos(a) * r + 0.35, 1.9, Math.sin(a) * r); q.add(f); }
        if (i % 3 === 0) { const b = new T3.Mesh(new T3.SphereGeometry(0.18, 6, 5), bone); b.position.set(Math.cos(a + 0.4) * r, 0.15, Math.sin(a + 0.4) * r); q.add(b); } }
      const dais = new T3.Mesh(new T3.CylinderGeometry(2.4, 2.8, 0.6, 12), D.toon(0x1c1822)); dais.position.y = 0.3; q.add(dais); D.addCollider(x, z, 1.0);
      const gs = new T3.Mesh(new T3.BoxGeometry(0.36, 4.4, 0.08), D.toon(0x221c2a)); gs.position.set(0, 2.6, 0); gs.rotation.z = 0.08; q.add(gs); const ge = new T3.Mesh(new T3.BoxGeometry(0.1, 4.2, 0.1), K.mat(GOLD, 0.8)); ge.position.copy(gs.position); ge.rotation.z = 0.08; q.add(ge); u.b3sw = ge; }
  }
  // ---------- boss kit glue ----------
  let boss = null, adds = [], vaePhase = 0, shades = [], pools = [], decreeT = 8, crownT = 5, fightAt = [0, 0], molt = null, trial = null, ritual = null, ariseBusy = false;
  const dirTo = (e, pl) => { const d = V(pl.pos.x - e.pos.x, 0, pl.pos.z - e.pos.z); const n = d.length() || 1; return d.multiplyScalar(1 / n); };
  const hitPl = (e, m, o = {}) => (pl) => D.applyHit(game, pl, { dmg: e.dmg * m * (e.ckBuff || 1), from: e, kind: 'jutsu', ...o });
  const front = (e, dist) => { const f = e.forward(); return V(e.pos.x + f.x * dist, 0, e.pos.z + f.z * dist); };
  const dash = (e, dir, len, delay) => setTimeout(() => { if (!e.dead && boss === e) e.ckDash = { dir, v: len / 0.25, t: 0.25 }; }, delay * 1000);
  const hideHuman = (e) => { const b = e.model.root.children[0]; if (b) b.visible = false; };
  const IGN = [
    { id: 'lunge', cd: 6, min: 4, max: 18, fn(e, pl) { const dir = dirTo(e, pl); K.teleLine(e.pos, dir, 11, 1.0, RED, 0.75, hitPl(e, 1.5, { knock: 8 })); dash(e, dir, 10, 0.75); } },
    { id: 'cleave', cd: 3.5, max: 5, fn(e) { K.tele(front(e, 2.2), 3, 0xff4050, 0.6, hitPl(e, 1.2, { knock: 5 })); } },
    { id: 'wave', cd: 9, min: 5, fn(e, pl) { const d0 = dirTo(e, pl); for (const a of [-0.38, 0, 0.38]) { const c = Math.cos(a), s = Math.sin(a); K.teleLine(e.pos, V(d0.x * c - d0.z * s, 0, d0.x * s + d0.z * c), 16, 0.7, RED, 0.9, hitPl(e, 1.0)); } } }];
  const IGN2 = [...IGN, { id: 'storm', cd: 10, max: 7, fn(e) { K.tele(e.pos, 5.2, 0xff1030, 1.0, hitPl(e, 1.6, { knock: 9 })); K.toast('Blade Storm: get out of the circle!', 'warn', true); } },
    { id: 'parry', cd: 14, fn(e) { e.parryT = 2.6; K.dmgText(e.pos, 'Parry stance', 'miss'); K.toast('Ignar raises his guard: hit him from behind', 'warn', true); } }];
  const ANT = [
    { id: 'acid', cd: 5, min: 3, fn(e, pl) { for (let i = 0; i < 3; i++) K.tele(V(pl.pos.x + (Math.random() - 0.5) * 5, 0, pl.pos.z + (Math.random() - 0.5) * 5), 2.2, 0x8cff40, 1.0, hitPl(e, 0.9)); K.noise(0.4, 2000, 600, 1, 0.15); } },
    { id: 'burrow', cd: 12, min: 2, fn(e, pl) { const at = V(pl.pos.x, 0, pl.pos.z); e.ckBurrow = { t: 1.5, at }; e.model.root.visible = false; e.invulnT = 1.7; game.fx.dust(V(e.pos.x, e.pos.y, e.pos.z)); K.tele(at, 3, ANTC, 1.5, hitPl(e, 1.5, { knock: 6 })); K.toast('The Ant King burrows: move!', 'warn', true); } },
    { id: 'brood', cd: 15, fn(e) { if (adds.filter(a => !a.dead).length >= 5) return; for (let i = 0; i < 3; i++) spawnDrone(e); K.toast('Drones pour out of the hive', 'warn', true); } },
    { id: 'charge', cd: 7, min: 5, max: 16, fn(e, pl) { const dir = dirTo(e, pl); K.teleLine(e.pos, dir, 12, 1.4, ANTC, 0.8, hitPl(e, 1.3, { knock: 9 })); dash(e, dir, 11, 0.8); } }];
  const VERU = [
    { id: 'blink', cd: 5, min: 3, fn(e, pl) { const f = pl.forward(); const at = V(pl.pos.x - f.x * 1.8, 0, pl.pos.z - f.z * 1.8); K.tele(at, 2.4, VEN, 0.55, hitPl(e, 1.2));
      setTimeout(() => { if (e.dead || boss !== e) return; K.puff(K.chest(e, 1), VEN, 14); e.pos.set(at.x, e.pos.y, at.z); e.faceTo(pl.pos.x, pl.pos.z, 1); K.puff(K.chest(e, 1), VEN, 14); }, 450); } },
    { id: 'flurry', cd: 3.2, max: 4, fn(e) { for (let i = 0; i < 3; i++) K.tele(front(e, 1.8), 2.4, 0x9affd0, 0.35 + i * 0.22, hitPl(e, 0.6)); } },
    { id: 'venom', cd: 9, fn(e, pl) { for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, r = 2 + Math.random() * 4; K.tele(V(pl.pos.x + Math.cos(a) * r, 0, pl.pos.z + Math.sin(a) * r), 2.6, 0x40ff90, 1.2, hitPl(e, 0.8)); } } }];
  const VERU3 = [...VERU, { id: 'dive', cd: 8, fn(e, pl) { const at = V(pl.pos.x, 0, pl.pos.z); e.ckFly = { t: 1.2, at }; e.model.root.visible = false; e.invulnT = 1.3; K.flash(K.chest(e, 1.5), VEN, 2.5, 0.4); K.tele(at, 3.4, VEN, 1.2, hitPl(e, 1.8, { knock: 10 })); K.toast('Veru takes to the sky!', 'warn', true); } },
    { id: 'feed', cd: 18, fn(e) { e.feed = { t: 3, dealt: 0, hp: e.hp }; K.toast('Veru is feeding: burst him to stop it!', 'warn'); } }];
  const VEL = [
    { id: 'sweep', cd: 4.5, max: 7, fn(e) { K.tele(front(e, 3), 5.2, GOLD, 0.9, hitPl(e, 1.5, { knock: 9 })); } },
    { id: 'march', cd: 8, min: 6, max: 22, fn(e, pl) { const dir = dirTo(e, pl); K.teleLine(e.pos, dir, 15, 1.6, GOLD, 1.0, hitPl(e, 1.4, { knock: 10 })); dash(e, dir, 14, 1.0); } },
    { id: 'banner', cd: 22, fn(e) { if (adds.some(a => a.ckKind === 'banner' && !a.dead)) return; spawnBanner(e); } }];
  const VEL2 = [...VEL, { id: 'quake', cd: 11, max: 9, fn(e) { K.tele(e.pos, 7.5, 0xb080ff, 1.3, hitPl(e, 1.4, { knock: 7 })); K.toast('Marshal\u2019s Quake: get clear of him', 'warn', true); } }];
  const VEL3 = [...VEL2, { id: 'judg', cd: 9, fn(e, pl) { for (let i = 0; i < 6; i++) { const a = Math.random() * 6.283, r = Math.random() * 7; K.tele(V(pl.pos.x + Math.cos(a) * r, 0, pl.pos.z + Math.sin(a) * r), 2.4, 0xffd060, 0.8 + i * 0.18, hitPl(e, 1.2)); } } },
    { id: 'throw', cd: 7, min: 6, fn(e, pl) { K.teleLine(e.pos, dirTo(e, pl), 22, 0.9, 0xffe080, 0.7, hitPl(e, 1.6)); } }];
  const VAE = [{ id: 'lance', cd: 6, min: 4, fn(e, pl) { K.teleLine(e.pos, dirTo(e, pl), 14, 0.9, 0xd0a0ff, 0.8, hitPl(e, 1.3)); } },
    { id: 'kneel', cd: 9, max: 6, fn(e) { K.tele(e.pos, 4.6, 0x9020ff, 1.0, hitPl(e, 1.4, { knock: 8 })); } }];
  const VAE3 = [...VAE, { id: 'eclipse', cd: 12, fn(e, pl) { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; K.tele(V(pl.pos.x + Math.cos(a) * 3.5, 0, pl.pos.z + Math.sin(a) * 3.5), 2, 0x6010c0, 0.9 + i * 0.12, hitPl(e, 0.9)); } K.toast('Eclipse: keep moving', 'warn', true); } }];
  // our foes are built from the rogue body: its baked head (random hair + forehead band) is swapped for a plain dark helm-skull with glowing eyes,
  // so every Jin-Woo enemy has its own original look (the boss parts add crests, mandibles and crowns on top)
  const EYE = { ignar: 0xff3048, veru: 0x6cffc0, drone: 0xb070ff, antking: 0xb070ff, vellion: 0xffc850, legion: 0xd0c0ff, vaelith: 0xd0a0ff, shade: 0xd0a0ff, gatefoe: 0xffe0a0, trialfoe: 0xd0b0ff };
  let skullGeo = null;
  const foe = (o) => { const e = K.foe(o); try { const hd = e.model.parts && e.model.parts.head; if (hd) { hd.traverse(c => { if (c.isMesh || c.isSprite) c.visible = false; });
      skullGeo = skullGeo || new T3.SphereGeometry(0.25, 12, 9); const sk = new T3.Mesh(skullGeo, D.toon(0x16121c)); sk.position.y = 0.08; sk.scale.set(1, 1.08, 1); hd.add(sk);
      P.eyes(hd, EYE[o.ckKind] || 0xd0b0ff, 0.08, 0.23, 0.11); } } catch (x) {} return e; };
  function begin(e, at) { despawnBoss(); boss = e; fightAt = at; e.aggro = true; return e; }
  function spawnIgnar() { const [x, z] = A1; const e = foe({ at: V(x, 0, z - 4), name: 'Crimson Knight Ignar', color: '#ff8090', hp: 3400, dmg: 18, level: 14, speed: 5.2, scale: 1.45, boss: 'The Blood-Red Commander · Quest 1', tint: '#3a0a10', ckKind: 'ignar', cls: 'eli' });
    P.ignar(e.model); e.tag.position.y = 3.0; for (const o of [...army]) unsummon(o); if (qn() === 0) { Q().solo = true; autosave(); } K.say('Ignar', 'You walked into my hall alone. Good.'); return begin(e, A1); }
  function spawnAnt() { const [x, z] = I2; const e = foe({ at: V(x, 0, z + 6), name: 'The Ant King', color: '#ffc080', hp: 3800, dmg: 16, level: 18, speed: 4.6, scale: 1, boss: 'The Ant Sovereign · Quest 2', tint: '#202020', ckKind: 'antking', cls: 'eli' });
    hideHuman(e); e.ckBody = P.antBody(e.model.root, 1.6); e.radius = 1.4; e.tag.position.y = 3.4; game.fx.dust(V(x, D.groundAt(x, z), z + 4.5)); game.shake(0.4); return begin(e, I2); }
  function spawnDrone(k) { const a = Math.random() * 6.283; const d = foe({ at: V(k.pos.x + Math.cos(a) * 3, 0, k.pos.z + Math.sin(a) * 3), name: 'Hive Drone', color: '#ffc080', hp: 240, dmg: 8, level: 14, speed: 6.2, tint: '#202020', ckKind: 'drone', cls: 'asn' });
    hideHuman(d); d.ckBody = P.antBody(d.model.root, 0.6); d.aggro = true; adds.push(d); }
  function spawnVeru(at) { const e = foe({ at, name: 'Ant Sovereign Veru', color: '#a0ffd8', hp: 5200, dmg: 19, level: 20, speed: 6.8, scale: 1.3, boss: 'The Ant Sovereign · Quest 2', tint: '#0a1a12', ckKind: 'veru', cls: 'eli' });
    P.veru(e.model); e.ckPhaseN = 2; e.tag.position.y = 2.9; if (qn() === 1) { Q().p2 = true; autosave(); } K.say('Veru', 'The King was a shell. I am what grew inside it.'); return begin(e, I2); }
  function spawnVellion() { const [x, z] = B3; const e = foe({ at: V(x, 0, z + 5), name: 'Grand Marshal Vellion', color: '#ffe0a0', hp: 7800, dmg: 22, level: 24, speed: 4.6, scale: 1.75, boss: 'The Grand Marshal · Quest 3', tint: '#1a1424', ckKind: 'vellion', cls: 'eli' });
    P.vellion(e.model); e.tag.position.y = 3.6; e.radius = 0.8; K.say('Vellion', 'An army without a king. Then show me a king.'); return begin(e, B3); }
  function spawnBanner(v) { const f = v.forward(); const b = foe({ at: V(v.pos.x - f.x * 4, 0, v.pos.z - f.z * 4), name: 'War Banner', color: '#ffd880', hp: 450, dmg: 0, level: 20, speed: 0.01, tint: '#202020', ckKind: 'banner' });
    hideHuman(b); const pole = new T3.Mesh(new T3.CylinderGeometry(0.06, 0.06, 4, 5), D.toon(0x3a2a1a)); pole.position.y = 2; b.model.root.add(pole); const fl = new T3.Mesh(new T3.PlaneGeometry(1.3, 1.7), new T3.MeshBasicMaterial({ color: 0x3a1460, side: T3.DoubleSide })); fl.position.set(0.68, 3.1, 0); b.model.root.add(fl);
    const gl = K.glow(GOLD, 1.2, 0.8); gl.position.y = 3.2; b.model.root.add(gl); b.ckNo = true; adds.push(b); K.toast('⚑ War Banner: Vellion hits 25% harder until it falls', 'warn'); }
  function spawnLegion(v) { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; const l = foe({ at: V(v.pos.x + Math.cos(a) * 5, 0, v.pos.z + Math.sin(a) * 5), name: 'Phantom Legionnaire', color: '#d0c0ff', hp: 320, dmg: 10, level: 20, tint: '#40305a', ckKind: 'legion', cls: 'inf' }); l.aggro = true; adds.push(l); }
    K.toast('Phase 2: the phantom legion guards Vellion (he takes 60% less while 3+ stand)', 'warn'); }
  function spawnVaelith() { const at = V(AX + 6, 0, AZ); const e = foe({ at, name: 'Vaelith, the Kneeling Sovereign', color: '#e0c8ff', hp: 8200, dmg: 26, level: 28, speed: 6, scale: 1.3, boss: 'The Monarch\u2019s Final Trial · Quest 4', tint: '#3a1060', ckKind: 'vaelith', cls: 'eli' });
    const crown = new T3.Group(); for (let i = 0; i < 7; i++) { const sp = new T3.Mesh(new T3.ConeGeometry(0.05, 0.35, 5), K.mat(0xd0a0ff, 0.95)); const a = i / 7 * 6.283; sp.position.set(Math.cos(a) * 0.18, 2.1, Math.sin(a) * 0.18); crown.add(sp); } e.model.root.add(crown);
    vaePhase = 0; decreeT = 7; crownT = 4; shades = []; pools = []; K.say('Vaelith', 'Another one who thinks the dead obey him.'); return begin(e, [AX, AZ]); }
  function bossTick(dt) { K.updTele(dt); const e = boss, pl = K.pl(); if (!e) { K.bossBar(null); return; } if (e.dead) { boss = null; K.bossBar(null); return; }
    if (Math.hypot(pl.pos.x - fightAt[0], pl.pos.z - fightAt[1]) > 45 || pl.dead) { const nm = e.name, k = e.ckKind; despawnBoss(); if (qn() === 1 && k === 'veru') { Q().king = false; Q().p2 = false; } K.toast(`${nm} waits. Come back and challenge again.`, 'warn'); autosave(); return; }
    if (e.ckDash) { const d = e.ckDash; d.t -= dt; e.pos.x += d.dir.x * d.v * dt; e.pos.z += d.dir.z * d.v * dt; if (d.t <= 0) e.ckDash = null; }
    const k = e.ckKind; let sub = e.ckBoss; const mv = e._lp ? Math.hypot(e.pos.x - e._lp.x, e.pos.z - e._lp.z) / Math.max(dt, 1e-3) : 0; e._lp = { x: e.pos.x, z: e.pos.z };
    if (k === 'ignar') { K.phaseCheck(e, [0.5], () => { e.speed *= 1.25; const a = K.glow(RED, 3, 0.45); a.position.y = 1.4; e.model.root.add(a); K.say('Ignar', 'My oath still burns.'); }); K.bossAI(e, dt, e.ckPhaseN >= 2 ? IGN2 : IGN);
      e.parryT = Math.max(0, (e.parryT || 0) - dt); if (e.parryT > 0) sub = 'PARRY STANCE · STRIKE FROM BEHIND'; P.capeAnim(e.model, game.time, mv); }
    else if (k === 'antking') { if (e.ckBurrow) { const b = e.ckBurrow; b.t -= dt; if (b.t <= 0) { e.pos.set(b.at.x, e.pos.y, b.at.z); e.model.root.visible = true; e.ckBurrow = null; game.fx.dust(V(b.at.x, e.pos.y, b.at.z)); game.shake(0.3); } }
      else K.bossAI(e, dt, ANT); P.antAnim(e.ckBody, game.time, mv); }
    else if (k === 'veru') { K.phaseCheck(e, [1.01, 0.4], (n) => { if (n === 3) { e.speed *= 1.15; K.say('Veru', 'I will not kneel to a king who cannot fly.'); K.toast('Phase 3: Veru\u2019s frenzy', 'warn'); } });
      if (e.ckFly) { const f = e.ckFly; f.t -= dt; if (f.t <= 0) { e.pos.set(f.at.x, e.pos.y, f.at.z); e.model.root.visible = true; e.ckFly = null; K.ring(e.pos, VEN, 0.5, 4, 0.5); game.shake(0.4); } }
      else K.bossAI(e, dt, e.ckPhaseN >= 3 ? VERU3 : VERU, 1.3);
      if (e.feed) { const fd = e.feed; fd.t -= dt; fd.dealt += Math.max(0, fd.hp - e.hp); e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.035 * dt); fd.hp = e.hp; sub = 'FEEDING · BURST HIM TO STOP IT';
        if (fd.dealt > e.maxHp * 0.06) { e.feed = null; K.dmgText(e.pos, 'Feeding interrupted', 'good'); e.stunT = Math.max(e.stunT || 0, 1.2); } else if (fd.t <= 0) e.feed = null; }
      P.veruAnim(e.model, game.time, e.ckPhaseN >= 3 ? 1.6 : 1); }
    else if (k === 'vellion') { K.phaseCheck(e, [0.66, 0.33], (n) => { if (n === 2) { spawnLegion(e); K.say('Vellion', 'Legion. Stand with me one more time.'); } if (n === 3) { e.speed *= 1.2; K.say('Vellion', 'Last command: no one leaves this field.'); K.toast('Phase 3: Last Command', 'warn'); } });
      K.bossAI(e, dt, e.ckPhaseN >= 3 ? VEL3 : e.ckPhaseN >= 2 ? VEL2 : VEL, 1.5); e.ckBuff = adds.some(a => a.ckKind === 'banner' && !a.dead) ? 1.25 : 1; if (e.ckBuff > 1) sub = 'WAR BANNER · +25% DAMAGE · BREAK IT';
      if (adds.filter(a => a.ckKind === 'legion' && !a.dead).length >= 3) sub = 'GUARDED BY THE LEGION · CUT THEM DOWN'; P.capeAnim(e.model, game.time, mv); }
    else if (k === 'vaelith') { vaelithTick(e, dt, pl); if (vaePhase === 1) sub = 'SPLIT · ONLY SHADES HELD BY YOUR SOLDIERS TAKE DAMAGE'; }
    K.bossBar(e, sub); }
  function vaelithTick(e, dt, pl) { decreeT -= dt; crownT -= dt;
    if (decreeT <= 0) { decreeT = 14; const c = deployed(); if (c.length) { const o = c[(Math.random() * c.length) | 0]; o.s.mark = 1; o.markT = 6; for (const q of army) if (q !== o) { q.tgt = null; } K.say('Vaelith', 'Kneel to me instead.'); K.toast('⚠ Sovereign\u2019s Decree: one soldier turned. Shadow Exchange into it to cleanse it!', 'warn');
        const mk = K.glow(0xff3060, 1.2, 1); mk.position.y = 2.6; o.model.root.add(mk); o.markFx = mk; } }
    for (const o of army) if (!o.s.mark && o.markFx) { o.model.root.remove(o.markFx); o.markFx = null; }
    if (crownT <= 0) { crownT = 9; for (let i = 0; i < 3; i++) { const x = pl.pos.x + (Math.random() - 0.5) * 6, z = pl.pos.z + (Math.random() - 0.5) * 6; const m = new T3.Mesh(new T3.CircleGeometry(2.2, 28), K.mat(0x9020ff, 0.5)); m.rotation.x = -Math.PI / 2; m.position.set(x, D.groundAt(x, z) + 0.08, z); game.scene.add(m); pools.push({ m, x, z, t: 6 }); } K.toast('Ash Crown: get out of the pools (Shadow Exchange works)', 'warn', true); }
    for (let i = pools.length - 1; i >= 0; i--) { const q = pools[i]; q.t -= dt; q.m.material.opacity = 0.35 + Math.sin(game.time * 900) * 0.1; if (Math.hypot(pl.pos.x - q.x, pl.pos.z - q.z) < 2.2 && Math.random() < dt * 3) D.applyHit(game, pl, { dmg: 16, from: e, kind: 'jutsu' }); if (q.t <= 0) { game.scene.remove(q.m); pools.splice(i, 1); } }
    if (vaePhase === 0 && e.hp < e.maxHp * 0.5) { vaePhase = 1; e.invulnT = 999; e.model.root.visible = false; e.splitHide = true; K.say('Vaelith', 'You cannot strike what your shadows do not hold.'); K.toast('Vaelith split into 3 shades. They can only be hurt while a soldier holds them.', 'warn');
      for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; const sd = foe({ at: V(e.pos.x + Math.cos(a) * 5, 0, e.pos.z + Math.sin(a) * 5), name: 'Sovereign Shade', color: '#e0c8ff', hp: 1000, dmg: 16, level: 26, tint: '#6020a0', ckKind: 'shade', cls: 'asn' }); sd.aggro = true; sd.ckNo = true; shades.push(sd); } }
    if (vaePhase === 1) { for (const sd of shades) { if (sd.dead) continue; const held = army.some(o => !o.s.mark && o.tgt === sd && o.distTo(sd) < 3.5) || sd._ckT; sd.invulnT = held ? 0 : 0.2; }
      if (shades.every(s => s.dead)) { vaePhase = 2; e.invulnT = 0; e.model.root.visible = true; e.splitHide = false; e.hp = Math.max(1, e.maxHp * 0.25); e.ckPhaseN = 3; K.phaseFx(e, 0x9020ff); K.say('Vaelith', 'Then kneel with me…'); } }
    if (vaePhase !== 1) { e.ckPhaseN = vaePhase === 2 ? 3 : 1; K.bossAI(e, dt, vaePhase === 2 ? VAE3 : VAE); } else e.ckPhaseN = 2; }
  function despawnBoss() { for (const e of [boss, ...adds, ...shades]) K.kill(e); boss = null; adds = []; shades = []; for (const q of pools) game.scene.remove(q.m); pools = []; K.clearTele(); K.bossBar(null); molt = null; }
  // ---------- defeat + arise animations (each one its own) ----------
  function defeatAnim(e) { const c = V(e.pos.x, D.groundAt(e.pos.x, e.pos.z), e.pos.z); const k = e.ckKind;
    const col = k === 'ignar' ? RED : k === 'veru' ? VEN : k === 'vellion' ? GOLD : 0xb070ff; K.defeatFx(e, col);
    if (k === 'ignar') { const sw = new T3.Mesh(new T3.BoxGeometry(0.1, 1.9, 0.3), K.mat(RED, 0.9)); sw.position.set(c.x + 0.6, c.y + 0.8, c.z); sw.rotation.z = 0.15; game.fx.addMesh(sw, 6, (m, t) => { m.material.opacity = 0.9 * Math.min(1, (6 - t) / 2); }); K.say('Ignar', 'I yield… to the one who will lead.'); }
    if (k === 'veru') { for (let i = 0; i < 10; i++) { const s = new T3.Mesh(new T3.PlaneGeometry(0.4, 0.15), K.mat(0x9affd8, 0.8)); const a = Math.random() * 6.283, sp = 2 + Math.random() * 4; game.fx.addMesh(s, 1.4, (m, t) => { m.position.set(c.x + Math.cos(a) * sp * t, c.y + 2 + 2 * t - 4 * t * t, c.z + Math.sin(a) * sp * t); m.rotation.z += 0.3; m.material.opacity = 0.8 * (1 - t / 1.4); }); } K.say('Veru', 'My wings… you broke them clean.'); }
    if (k === 'vellion') { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; const b = new T3.Mesh(new T3.CylinderGeometry(0.2, 0.3, 8, 6, 1, true), K.mat(GOLD, 0.5)); b.position.set(c.x + Math.cos(a) * 4, c.y + 4, c.z + Math.sin(a) * 4); game.fx.addMesh(b, 2, (m, t) => { m.material.opacity = 0.5 * (1 - t / 2); m.scale.y = 1 + t; }); } K.say('Vellion', 'At last, a field worth losing on.'); }
    if (k === 'vaelith') K.say('Vaelith', 'I knelt once. I will kneel again.'); }
  function moltFx(at) { const y = D.groundAt(at.x, at.z); const co = new T3.Mesh(new T3.SphereGeometry(1, 14, 10), K.mat(0x1a3a28, 0.9, false)); co.position.set(at.x, y + 1.3, at.z);
    game.fx.addMesh(co, 1.8, (m, t) => { m.scale.set(0.6 + t * 0.5, 1 + t * 0.7, 0.6 + t * 0.5); m.material.opacity = t < 1.6 ? 0.9 : 0.9 * (1.8 - t) / 0.2; }); K.toast('The Ant King\u2019s shell splits open…', 'warn'); K.noise(1.6, 400, 2400, 1, 0.2, 'bandpass'); }
  function ariseFx(gid, at, ok) { const y = D.groundAt(at.x, at.z); const col = GEN[gid].col; snd.rise();
    const pool = new T3.Mesh(new T3.CircleGeometry(1, 32), K.mat(INK, 0.9, false)); pool.rotation.x = -Math.PI / 2; pool.position.set(at.x, y + 0.07, at.z); game.fx.addMesh(pool, 2.8, (m, t) => { m.scale.setScalar(0.3 + Math.min(1, t * 1.5) * 2.7); m.material.opacity = 0.9 * Math.min(1, (2.8 - t) * 2); });
    const ink = new T3.Mesh(new T3.CylinderGeometry(0.4, 1.2, 4, 12, 1, true), K.mat(INK, 0.85, false)); ink.position.set(at.x, y + 2, at.z); game.fx.addMesh(ink, 2.4, (m, t) => { m.scale.set(1 - t * 0.3, Math.min(1, t * 1.5), 1 - t * 0.3); m.material.opacity = 0.85 * (1 - t / 2.4); });
    if (gid === 'ignar') { for (let i = 0; i < 14; i++) { const s = K.glow(col, 0.5 + Math.random() * 0.4, 0.9); const a = Math.random() * 6.283, r = Math.random() * 1.2; game.fx.addMesh(s, 2.4, (m, t) => { m.position.set(at.x + Math.cos(a) * r, y + 0.3 + ((t * 2 + i * 0.13) % 3), at.z + Math.sin(a) * r); m.material.opacity = 0.9 * (1 - t / 2.4); }); }
      const sw = new T3.Mesh(new T3.BoxGeometry(0.1, 1.8, 0.28), K.mat(col, 0.95)); game.fx.addMesh(sw, 2.6, (m, t) => { m.position.set(at.x, y - 0.9 + Math.min(1, t / 1.6) * 2.4, at.z); m.rotation.y = t * 4; m.material.opacity = 0.95 * Math.min(1, (2.6 - t) * 3); }); }
    if (gid === 'veru') { const co = new T3.Mesh(new T3.SphereGeometry(1, 14, 10), K.mat(0x103020, 0.85, false)); game.fx.addMesh(co, 2.3, (m, t) => { m.position.set(at.x, y + 1.2, at.z); m.scale.set(0.2 + t * 0.4, 0.3 + t * 0.7, 0.2 + t * 0.4); m.material.opacity = 0.85; });
      setTimeout(() => { if (!ok) return; K.puff(V(at.x, y + 1.4, at.z), col, 40, { speed: 7, color2: VIO }); for (const sx of [-1, 1]) for (const lo of [0, 1]) { const w = new T3.Mesh(new T3.PlaneGeometry(2.2 - lo * 0.6, 0.6), K.mat(0x9affd8, 0.6)); game.fx.addMesh(w, 1.2, (m, t) => { m.position.set(at.x + sx * (0.6 + t * 1.6), y + 1.8 - lo * 0.4, at.z); m.rotation.z = sx * (0.4 + lo * 0.4); m.material.opacity = 0.6 * (1 - t / 1.2); }); } }, 2200); }
    if (gid === 'vellion') { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const sp = new T3.Mesh(new T3.ConeGeometry(0.16, 2.4, 5), K.mat(col, 0.9)); game.fx.addMesh(sp, 2.7, (m, t) => { m.position.set(at.x + Math.cos(a) * 2.8, y - 1.2 + Math.min(1, t / 1.2) * 2.4, at.z + Math.sin(a) * 2.8); m.material.opacity = 0.9 * Math.min(1, (2.7 - t) * 3); }); }
      const halo = new T3.Mesh(new T3.TorusGeometry(0.9, 0.06, 6, 32), K.mat(col, 0.9)); halo.rotation.x = Math.PI / 2; game.fx.addMesh(halo, 2.7, (m, t) => { m.position.set(at.x, y + 0.5 + t * 1.4, at.z); m.material.opacity = 0.9 * Math.min(1, (2.7 - t) * 3); }); K.tone('sawtooth', 110, 112, 2, 0.08); K.tone('sawtooth', 165, 166, 2, 0.06); }
    setTimeout(() => { if (ok) { K.ring(V(at.x, y, at.z), col, 0.4, 5, 0.8, 0.9); K.ring(V(at.x, y, at.z), VIO, 0.4, 3.4, 0.6, 0.8); K.flash(V(at.x, y + 1.4, at.z), col, 3, 0.4); game.shake(0.35); }
      else { K.puff(V(at.x, y + 1, at.z), 0x707080, 20, { speed: 4 }); } }, ok ? 2300 : 1300); }
  function ariseGeneral(c, g, pl) { const gid = c.gen; if (hasGen(gid)) { K.dropCorpse(c); return; } if (ariseBusy) { pl.chakra += 20; return; } c.tries = (c.tries || 0) + 1; c.t = Math.max(c.t, 12);
    const chance = Math.min(1, 0.5 + 0.2 * (c.tries - 1)); const ok = !!K.p().forceExtract || Math.random() < chance; ariseBusy = true; ariseFx(gid, c.at, ok); K.toast(`🜏 ARISE… (${Math.round(chance * 100)}%)`, '', true);
    setTimeout(() => { ariseBusy = false; if (!ok) { K.dmgText(c.at, `${GEN[gid].n} resists. Try again.`, 'miss'); snd.fail(); return; } K.dropCorpse(c); addGeneral(gid); if (qn() === GEN_IDS.indexOf(gid)) { Q().arise = true; checkQuest(); } }, ok ? 2600 : 1400); }
  function addGeneral(gid) { const r = st(); if (hasGen(gid)) return; r.gens.push(gid); const gi = GEN[gid];
    const s = { id: r.nextId++, n: gi.n, c: 'eli', g: gid, l: Math.max(gi.l0, Math.min(CAP(aw()).lvl, Math.round(K.p().level * 0.6))), xp: 0, rk: 1, src: gi.full, k: 0, dead: 0 }; r.army.push(s);
    if (K.pl()) { const o = spawnSoldier(s, false); o.setState && o.setState('idle'); } K.toast(`🜏 ARISE · ${gi.full} kneels. General ${gi.n} joins your army`, 'good'); PG.addClanXp(K.p(), 80, 'jinwoo'); autosave(); }
  // ---------- timed challenges: the Shadow Army challenge (Q3) and the mastery trial (Q4) ----------
  function startRun(kind) { const at = kind === 'army' ? B3 : [AX, AZ]; trial = kind === 'trial' ? { ex: 0, xc: 0, ak: 0 } : null;
    gateRun = { kind, at, wave: 0, t: kind === 'army' ? 240 : 180, foes: [], next: 1 }; K.toast(kind === 'army' ? '⚔ SHADOW ARMY CHALLENGE · 4 waves in 4:00 · keep 2 soldiers standing' : '👑 MASTERY TRIAL · in 3:00: Arise 3 shadows, Shadow Exchange 3 times, 12 army kills', 'warn');
    if (kind === 'trial') site.userData.arenaRing.material.color.set(0xff2040); }
  function trialMsg() { if (!trial) return; K.toast(`Trial · Arise ${Math.min(3, trial.ex)}/3 · Exchange ${Math.min(3, trial.xc)}/3 · Army kills ${Math.min(12, trial.ak)}/12`, '', true); }
  function runTick(dt) { const g = gateRun; if (!g) return; g.t -= dt; g.next -= dt; const pl = K.pl();
    if (g.t <= 0 || pl.dead || Math.hypot(pl.pos.x - g.at[0], pl.pos.z - g.at[1]) > 45) { endRun(false); return; }
    g.foes = g.foes.filter(e => !e.dead);
    if (g.kind === 'army') { if (!g.foes.length && g.next <= 0) { if (g.wave >= 4) { endRun(true); return; } g.wave++; g.next = 2; const n = 3 + g.wave;
        for (let i = 0; i < n; i++) { const a = i / n * 6.283; const kinds = [['Fallen Spearman', 'inf'], ['Fallen Skirmisher', 'asn'], ['Fallen Shieldbearer', 'tnk'], ['Fallen Hexer', 'mag']]; const [nm, cl] = kinds[(i + g.wave) % 4];
          const e = foe({ at: V(g.at[0] + Math.cos(a) * 12, 0, g.at[1] + Math.sin(a) * 12), name: nm, color: '#e0d0a0', hp: cl === 'tnk' ? 520 : 260 + g.wave * 40, dmg: 10 + g.wave * 2, level: 18 + g.wave * 2, tint: '#3a3020', ckKind: 'gatefoe', cls: cl }); e.aggro = true; g.foes.push(e); }
        K.toast(`Shadow Army challenge · wave ${g.wave}/4`, 'warn', true); } }
    else { const t = trial; if (t.ex >= 3 && t.xc >= 3 && t.ak >= 12) { endRun(true); return; } if (g.foes.length < 4 && g.next <= 0) { g.next = 1.5; const a = Math.random() * 6.283;
        const e = foe({ at: V(g.at[0] + Math.cos(a) * 10, 0, g.at[1] + Math.sin(a) * 10), name: 'Trial Shade', color: '#d0b0ff', hp: 300, dmg: 12, level: 26, tint: '#2a1050', ckKind: 'trialfoe', cls: ['inf', 'asn', 'mag'][(Math.random() * 3) | 0] }); e.aggro = true; g.foes.push(e); } } }
  function endRun(won) { const g = gateRun; gateRun = null; site && site.userData.arenaRing.material.color.set(VIO); for (const e of g.foes) K.kill(e); const alive = deployed().length; const t = trial; trial = null;
    if (won && alive >= 2) { if (g.kind === 'army' && qn() === 2) { Q().army = true; K.toast(`⚔ Shadow Army challenge cleared with ${alive} soldiers standing. The Grand Marshal rises…`, 'good'); setTimeout(() => { if (on() && qn() === 2 && !boss) spawnVellion(); }, 1500); }
      if (g.kind === 'trial' && qn() === 3) { Q().trial = true; K.toast('👑 Mastery trial complete. The gate is open: Vaelith waits.', 'good'); } checkQuest(); }
    else K.toast(won ? `Cleared, but only ${alive} soldier${alive === 1 ? '' : 's'} stood (need 2). Try again.` : 'The challenge failed. Try again.', 'warn'); }
  // ---------- the awakening ritual (Q4): stand in the circle for 10 s while the dark tests you ----------
  function startRitual() { const k = site.userData.knight; ritual = { t: 10, pulse: 1.2, at: [k.x, k.z - 3] }; const y = D.groundAt(k.x, k.z - 3);
    const ring = new T3.Mesh(new T3.RingGeometry(4.6, 5, 48), K.mat(VIO, 0.9)); ring.rotation.x = -Math.PI / 2; ring.position.set(k.x, y + 0.1, k.z - 3); game.scene.add(ring); ritual.ring = ring; K.toast('✦ THE AWAKENING RITUAL · stay inside the circle for 10 s', 'warn'); sfx.shadow(); }
  function ritualTick(dt) { const r = ritual; if (!r) return; const pl = K.pl(); r.t -= dt; r.pulse -= dt; const [x, z] = r.at; r.ring.rotation.z += dt;
    if (Math.random() < 0.6) game.fx.emit(V(x + (Math.random() - 0.5) * 9, D.groundAt(x, z) + 0.2, z + (Math.random() - 0.5) * 9), { n: 1, color: VIO, speed: 0.5, up: 4, life: 1.2, size: 0.7 });
    if (pl.dead || Math.hypot(pl.pos.x - x, pl.pos.z - z) > 5.2) { endRitual(false); return; }
    if (r.pulse <= 0) { r.pulse = 2; for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, d = Math.random() * 4; K.tele(V(x + Math.cos(a) * d, 0, z + Math.sin(a) * d), 1.6, 0x6010c0, 1.1, (p) => D.applyHit(game, p, { dmg: p.maxHp * 0.08, kind: 'jutsu' })); } }
    if (r.t <= 0) endRitual(true); }
  function endRitual(ok) { const r = ritual; ritual = null; if (r.ring) game.scene.remove(r.ring); if (!ok) { K.toast('The ritual broke. Step back into the circle and try again.', 'warn'); return; }
    const pl = K.pl(); const c = pl.pos.clone(); const col = new T3.Mesh(new T3.CylinderGeometry(1, 2, 40, 16, 1, true), K.mat(VIO, 0.6)); col.position.set(c.x, c.y + 20, c.z); game.fx.addMesh(col, 3, (m, t) => { m.scale.x = m.scale.z = 1 + t; m.material.opacity = 0.6 * (1 - t / 3); });
    for (let i = 0; i < 4; i++) setTimeout(() => K.ring(c, i % 2 ? 0xd0b0ff : VIO, 0.5, 6 + i * 4, 1.2, 0.9), i * 200); game.shake(0.7); snd.army(); Q().rite = true; checkQuest(); }
  // ---------- quest flow (one claim per quest via claimStage; generals bound to the save, never items) ----------
  function autosave() { try { window.SL && window.SL.autosave && window.SL.autosave(); } catch (e) {} }
  function checkQuest() { const n = qn(), q = Q(), r = st();
    if (n === 0 && q.found && q.enter && q.solo && q.boss && q.arise) finish(1, { ryo: 600, xp: 3000, cxp: 150 }, 'Ignar risen · boss shadows can be extracted now · Shadow Monarch 1/3');
    else if (n === 1 && q.found && q.king && q.p2 && q.boss && q.arise) finish(2, { ryo: 1200, xp: 6000, cxp: 250 }, 'Veru risen · Venom Burst · Shadow Monarch 2/3');
    else if (n === 2 && q.found && q.army && q.boss && q.arise) finish(3, { ryo: 2000, xp: 10500, cxp: 350 }, 'Vellion risen · Grand Marshal unlocked · Shadow Monarch 3/3');
    else if (n === 3 && q.sum && q.trial && q.boss && q.rite) { r.chainDone = true; r.awake = true; r.awakeAt = Date.now(); try { PG.cpOf(K.p(), 'jinwoo').awake = true; } catch (e) {}
      if (finish(4, { ryo: 5000, xp: 24000, cxp: 600, title: 'Shadow Monarch' }, 'FULL SHADOW MONARCH · Monarch Form (T) + Monarch\u2019s Domain + Monarch\u2019s Verdict')) { bus.emit('clanAwaken', { clan: 'jinwoo', name: 'Shadow Monarch' }); bus.emit('stats'); } }
    else autosave(); }
  function finish(n, rw, unlock) { const name = QL[n - 1][0]; if (!K.done('jinwoo', n, rw, `Quest ${n} · ${name}`)) return false; st().q = {}; K.toast('✦ ' + unlock, 'good'); questFx(n); try { K.pl().refreshStats(true); } catch (e) {} autosave(); return true; }
  function questFx(n) { const pl = K.pl(); if (!pl) return; const c = pl.pos.clone(); game.shake(0.4); for (let i = 0; i < 3; i++) setTimeout(() => K.ring(c, i % 2 ? 0xd0b0ff : VIO, 0.4, 5 + i * 3, 1.0, 0.9), i * 180);
    const col = new T3.Mesh(new T3.CylinderGeometry(0.6, 1.2, 24, 12, 1, true), K.mat(VIO, 0.55)); col.position.set(c.x, c.y + 12, c.z); game.fx.addMesh(col, 2.0, (o, t) => { o.scale.x = o.scale.z = 1 + t; o.material.opacity = 0.55 * (1 - t / 2); });
    css(); const el = D.h('div', { class: 'jwQuestDone' }, D.h('small', {}, n === 4 ? 'QUESTLINE COMPLETE · SHADOW MONARCH' : `QUEST ${n} OF 4 COMPLETE`), D.h('b', {}, QL[n - 1][0])); document.body.append(el); setTimeout(() => el.remove(), 3600); }
  function css() { if (document.getElementById('ckJwCss')) return; const s = document.createElement('style'); s.id = 'ckJwCss'; s.textContent = '.jwQ{border-left:3px solid #241a40}.jwQ.active{border-left-color:#8a5cff}.jwQ.done{border-left-color:#d0b0ff;opacity:.88}.jwQ.locked{opacity:.55}.jwQHead{display:flex;gap:6px;align-items:baseline;flex-wrap:wrap;margin-bottom:4px}.jwQBoss{color:#d8c0ff;margin:6px 0 2px}.jwQRw{font-size:.92em;color:#e8e0ff}.jwGens{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0}.jwGen{padding:4px 8px;border-radius:8px;border:1px solid #3a2a60;background:#140e22;font-size:.9em}.jwGen.on{border-color:#b090ff;box-shadow:0 0 8px #6b3cff88}.jwQuestDone{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:60;text-align:center;pointer-events:none;padding:14px 26px;background:radial-gradient(ellipse,rgba(30,10,60,.85),rgba(0,0,0,0));color:#fff;animation:jwQd 3.6s ease forwards}.jwQuestDone small{display:block;letter-spacing:.3em;color:#c8b0ff;font-weight:800}.jwQuestDone b{font-size:28px;letter-spacing:.06em;text-shadow:0 0 18px #7b4cff}@keyframes jwQd{0%{opacity:0;transform:translate(-50%,10px) scale(.9)}12%{opacity:1;transform:translate(-50%,0) scale(1)}80%{opacity:1}100%{opacity:0}}'; document.head.append(s); }
  // discovery, the summon objective, and a general's shadow sinking back if nobody calls it in time
  let watchT = 0;
  function questWatch(dt) { if ((watchT -= dt) > 0) return; watchT = 0.25; const pl = K.pl(), n = qn(), q = Q(); if (n >= 4) return; const d = (p) => Math.hypot(pl.pos.x - p[0], pl.pos.z - p[1]); const lv = K.p().level >= QL[n][1] || K.p().godmode;
    if (n === 0 && !q.found && lv && d(E1) < 9) { q.found = true; K.toast('🜏 You found the hidden Shadow Dungeon. Descend when you are ready.', 'good'); autosave(); }
    if (n === 1 && !q.found && lv && d(I2) < 13) { q.found = true; K.toast('🐜 Ant Island. The hive is breathing. Break into it when you are ready.', 'good'); autosave(); }
    if (n === 2 && !q.found && lv && d(B3) < 17) { q.found = true; K.toast('⚔ The ancient battlefield. Raise your army at the dais.', 'good'); autosave(); }
    if (n === 3 && !q.sum && GEN_IDS.every(g => army.some(o => o.s.g === g && !o.dead))) { q.sum = true; K.toast('👑 Ignar, Veru and Vellion stand together. Go to the Hollow Gate.', 'good'); autosave(); }
    if (n < 3 && q.boss && !q.arise && !ariseBusy && !K.corpses.some(c => c.gen === GEN_IDS[n])) { q.boss = false; if (n === 1) { q.king = false; q.p2 = false; } K.toast(`${GEN[GEN_IDS[n]].full}\u2019s shadow sank back into the dark. Challenge him again.`, 'warn'); autosave(); } }
  // ---------- interactables ----------
  const ILSA = ['A red knight walks the old ruins south of here at night. Find where the stones hide a stair. Go alone: he only answers to one.', 'Fishermen talk about an island in the north-west lagoon. Something under it eats the light.',
    'South-west, deep in the woods, an old war never ended. Bring an army.', 'Three generals. One gate. One throne. Call them together and come back to me.', 'The army is yours, Monarch.'];
  function interactTarget(pl, bd) { if (!site || !on()) return null; const u = site.userData; let best = null, b = Math.min(bd, 3.2); const n = qn(), q = Q();
    const cand = (x, z, r, t) => { const dd = K.near2(pl, x, z); if (dd < Math.min(b, r)) { b = dd; best = { ckMod: 'jinwoo', ck: true, ...t }; } };
    cand(u.ilsa.x, u.ilsa.z, 3.2, { what: 'ilsa', label: 'Talk to Gatewarden Ilsa Varn' });
    for (const t of u.tabs) cand(t.x, t.z, 3.2, { what: 'tab', tab: t, label: `Read: ${t.t}` });
    cand(u.knight.x, u.knight.z, 3.2, { what: 'knight', label: n === 3 && q.boss && !q.rite ? 'Begin the awakening ritual' : 'Speak to the Kneeling Knight' });
    if (n === 0 && q.found) cand(E1[0], E1[1], 4, { what: 'stair', label: 'Descend into the Shadow Dungeon' });
    if (n === 0 && q.enter && !q.boss && !boss) cand(A1[0], A1[1], 3.5, { what: 'ignar', label: 'Challenge the Red Knight' });
    if (n === 1 && q.found && !q.king && !boss) cand(I2[0], I2[1] + 4.6, 3.5, { what: 'hive', label: 'Break into the hive' });
    if (n === 2 && q.found && !boss && !gateRun) cand(B3[0], B3[1] + 2.8, 3.5, { what: 'dais', label: q.army ? 'Challenge the Grand Marshal' : 'Raise your army: Shadow Army challenge' });
    if (!best) { const dg = K.near2(pl, GX, GZ); if (dg < 4.5) { b = dg; best = { ckMod: 'jinwoo', ck: true, what: 'gate', label: n === 3 && q.sum && !q.trial ? 'Begin the mastery trial' : n === 3 && q.trial && !q.boss ? 'Open the gate: the final trial' : 'Touch the Hollow Gate' }; } }
    if (best) best._d = b; return best; }
  const lvlMsg = (n) => `Quest ${n + 1} needs level ${QL[n][1]}`;
  function interact(t) { const p = K.p(), r = st(); const n = qn(), q = Q(); const lv = p.level >= (QL[Math.min(n, 3)][1]) || p.godmode;
    if (t.what === 'ilsa') { K.say('Ilsa', ILSA[n]); if (!p.ck.track && n < 4) KC.track('jinwoo'); return true; }
    if (t.what === 'tab') { const i = t.tab.i; K.lore(t.tab.t, t.tab.b); if (!r.tabs.includes(i)) { r.tabs.push(i); K.toast(`Monarch tablet read (${r.tabs.length}/3)`); } return true; }
    if (t.what === 'knight') { if (n === 3 && q.boss && !q.rite) { if (!ritual) startRitual(); return true; } K.say('The Kneeling Knight', n >= 4 ? 'My liege.' : n >= 1 ? 'Your generals remember you. Gather all three.' : 'I knelt to the last one. Show me why I should kneel to you.'); return true; }
    if (t.what === 'stair') { if (!lv) { K.toast(lvlMsg(n), 'warn'); return true; } const pl = K.pl(); for (const o of [...army]) unsummon(o, false); K.puff(K.chest(pl, 1), INK, 20); const x = A1[0], z = A1[1] + 11;
      pl.pos.set(x, D.groundAt(x, z) + 0.2, z); pl.vel && pl.vel.set && pl.vel.set(0, 0, 0); pl.yaw = Math.PI; K.puff(K.chest(pl, 1), RED, 20); q.enter = true; K.toast('The Crimson Hall. Your shadows cannot follow you here. Challenge the Red Knight at the centre.', 'warn'); autosave(); return true; }
    if (t.what === 'ignar') { if (!lv) { K.toast(lvlMsg(n), 'warn'); return true; } spawnIgnar(); return true; }
    if (t.what === 'hive') { if (!lv) { K.toast(lvlMsg(n), 'warn'); return true; } spawnAnt(); K.toast('The hive cracks open. THE ANT KING!', 'warn'); return true; }
    if (t.what === 'dais') { if (!lv) { K.toast(lvlMsg(n), 'warn'); return true; } if (q.army) { spawnVellion(); return true; } const dep = deployed();
      if (dep.length < 3 || !dep.some(o => o.s.g)) { K.toast('Deploy at least 3 soldiers including a General (Shadow Army, 8) first', 'warn'); return true; } startRun('army'); return true; }
    if (t.what === 'gate') { if (boss || gateRun) { K.toast('The gate is already open', 'warn'); return true; }
      if (n === 3 && !lv) { K.toast(lvlMsg(3), 'warn'); return true; }
      if (n === 3 && q.sum && !q.trial) { if (deployed().length < 2) { K.toast('Deploy at least 2 soldiers (Shadow Army, 8) before the trial', 'warn'); return true; } startRun('trial'); return true; }
      if (n === 3 && q.trial && !q.boss) { spawnVaelith(); return true; }
      K.toast(n >= 4 ? 'The gate is quiet. Your army stands ready.' : n === 3 ? 'The gate waits for three generals standing together.' : 'The gate is cold. Your next quest is out in the world (Clan Details → Questline).', ''); return true; }
    return false; }

  // ---------- Army tab ----------
  function armyTab(app, el, refresh) { const r = st(); const cap = CAP(aw(), monT > 0); const { h } = D;
    el.append(h('div', { class: 'tile' }, h('div', { class: 't' }, `🜏 Shadow Army · Essence ${r.ess}`), h('div', { class: 'd' }, `Roster ${r.army.filter(s => !s.g).length}/${cap.roster}${r.gens.length ? ` + ${r.gens.length} General${r.gens.length > 1 ? 's' : ''}` : ''} · Deployed ${deployed().length}/${cap.deploy} · Elites ${r.army.filter(s => s.c === 'eli').length} (deploy ${cap.elite}) · Max level ${cap.lvl}`),
      K.ui.bar(r.army.filter(s => !s.g).length / cap.roster, '#7b4cff'), K.ui.bar(deployed().length / cap.deploy, '#b090ff'),
      h('div', { class: 'd muted' }, 'Knight at Lv 10 (+20% stats, 30 Essence). Commander at Lv 20, Elites only (+5% army damage, 80 Essence). Dismissing refunds half its XP as Essence. Shadow Army calls your Generals first, then the ★ preset. Generals are bound to you: they can\u2019t be dismissed, traded or renamed.')));
    if (!r.army.length) el.append(h('p', { class: 'muted' }, 'No shadows yet. Defeat a foe, then use Shadow Extraction (clan bar slot 1, Shift+1) on its corpse within 8 s.'));
    const grid = h('div', { class: 'grid ckArmy' });
    for (const s of r.army) { const o = live(s); const down = !ready(s); const rkN = ['Soldier', 'Knight', 'Commander'][s.rk];
      const canRk = (s.rk === 0 && s.l >= 10 && r.ess >= 30) || (s.rk === 1 && s.c === 'eli' && s.l >= 20 && r.ess >= 80); const pre = (r.preset || []).includes(s.id);
      grid.append(h('div', { class: 'tile ckSoldier', 'data-sid': s.id }, h('div', { class: 't' }, s.g ? `♛ ${GEN[s.g].full}` : `${CLS[s.c].ic} ${s.n}`, h('span', { class: 'pill' }, `Lv ${s.l}`)),
        h('div', { class: 'd' }, s.g ? 'General · bound to you' : `${CLS[s.c].n} · ${rkN} · from ${s.src}`), h('div', { class: 'd muted' }, `HP ${o ? Math.ceil(o.hp) + '/' : ''}${sHp(s)} · Hit ${Math.round(sDmg(s, K.p().level))} · Kills ${s.k || 0} · ${down ? 'Re-forming ' + Math.ceil((s.dead - Date.now()) / 1000) + 's' : o ? 'Deployed' : 'Ready'}`), K.ui.bar((s.xp || 0) / xpNext(s.l), '#7b4cff'),
        h('div', { class: 'row' }, s.g ? '' : h('button', { class: 'btn small', 'data-act': 'rename', onclick: () => { const n = prompt('Rename this shadow (16 characters)', s.n); if (n && n.trim()) { s.n = n.trim().replace(/[<>]/g, '').slice(0, 16); if (o) { o.model.root.remove(o.tag); o.tag = D.textSprite(`${CLS[s.c].ic} ${s.n} · Lv ${s.l}`, { color: '#c8b0ff', size: 26 }); o.tag.position.y = 2.1; o.model.root.add(o.tag); } app.autosave(); refresh(); } } }, 'Rename'),
          h('button', { class: 'btn small' + (pre ? ' primary' : ''), 'data-act': 'preset', onclick: () => { r.preset = pre ? r.preset.filter(x => x !== s.id) : [...(r.preset || []), s.id].slice(0, 7); app.autosave(); refresh(); } }, pre ? '★ Preset' : '☆ Preset'),
          h('button', { class: 'btn small', 'data-act': 'rank', disabled: !canRk, onclick: () => { if (s.rk === 0) { r.ess -= 30; s.rk = 1; } else { r.ess -= 80; s.rk = 2; } K.toast(`${s.n} is now a ${['Soldier', 'Knight', 'Commander'][s.rk]}`); app.autosave(); refresh(); } }, s.rk >= 2 || (s.rk === 1 && s.c !== 'eli') ? 'Max rank' : 'Rank up'),
          s.g ? '' : h('button', { class: 'btn small danger', 'data-act': 'dismiss', onclick: () => { if (!confirm(`Dismiss ${s.n}? It is gone for good (half its XP returns as Essence).`)) return; let tot = s.xp || 0; for (let l = 1; l < s.l; l++) tot += xpNext(l); r.ess += Math.round(tot / 2 / 10); if (o) unsummon(o); r.army = r.army.filter(x => x !== s); if (s.c === 'eli') r.elites = r.elites.filter(x => x !== s.src); r.preset = (r.preset || []).filter(x => x !== s.id); app.autosave(); refresh(); } }, 'Dismiss')))); }
    el.append(grid); }
  // ---------- Questline tab (Clan Details) ----------
  function objs(i) { const n = qn(), q = n === i ? Q() : {}, done = n > i; return QL[i][3].map(([id, t]) => { let ok = done || !!q[id], pr = '';
      if (!ok && i === 3 && id === 'trial' && trial) pr = `Arise ${Math.min(3, trial.ex)}/3 · Exchange ${Math.min(3, trial.xc)}/3 · Army kills ${Math.min(12, trial.ak)}/12`;
      if (!ok && id === 'army' && gateRun && gateRun.kind === 'army') pr = `wave ${gateRun.wave}/4 · ${Math.ceil(gateRun.t)} s`;
      if (!ok && id === 'arise' && q.boss) { const c = K.corpses.find(c => c.gen === GEN_IDS[i]); if (c) pr = `${Math.ceil(c.t)} s left`; }
      if (!ok && id === 'sum') pr = GEN_IDS.map(g => (army.some(o => o.s.g === g) ? '✓' : '·') + GEN[g].n).join(' ');
      return [t + (pr ? ` (${pr})` : ''), ok]; }); }
  function cancelQuest() { const r = st(); if (!r || qn() >= 4 || r.qOff) return false;
    r.qOff = true; r.q = {}; if (K.p().ck && K.p().ck.track === 'jinwoo') K.p().ck.track = null;
    despawnBoss(); if (gateRun) { for (const e of gateRun.foes) if (e && !e.dead) K.kill(e); gateRun = null; }
    trial = null; if (ritual) { ritual.ring && game.scene.remove(ritual.ring); ritual = null; }
    K.toast('✖ Shadow Monarch quest cancelled (restart anytime in Clan Details → Questline)'); try { autosave(); } catch (e) {} return true; }
  function restartQuest() { const r = st(); if (!r || qn() >= 4) return false;
    delete r.qOff; r.q = {}; if (K.p().ck) K.p().ck.track = 'jinwoo';
    K.toast('▶ Shadow Monarch quest restarted!', 'good'); try { autosave(); } catch (e) {} return true; }
  function questTab(el, refresh) { const h = D.h, n = qn(), r = st(), off = !!r.qOff; css(); const cur = n < 4 ? objs(n) : []; const pct = Math.round((n + (n < 4 ? cur.filter(o => o[1]).length / cur.length : 0)) / 4 * 100);
    el.append(K.ui.sec(`The Shadow Monarch · ${pct}%`, K.ui.bar(pct / 100, '#7b4cff'), h('p', { class: 'muted' }, n >= 4 ? 'Questline complete. You are the Shadow Monarch.' : off ? `Quest ${n + 1} paused. Completed quests and shadows are kept.` : `Quest ${n + 1} of 4. Quests unlock in order; full power waits at the end.`),
      h('div', { class: 'd' }, `Shadow Monarch progress: ${r.gens.length}/3 legendary shadows`), h('div', { class: 'jwGens' }, ...GEN_IDS.map(g => h('span', { class: 'jwGen' + (hasGen(g) ? ' on' : '') }, (hasGen(g) ? '♛ ' : '🔒 ') + GEN[g].full)))));
    QL.forEach(([name, lv, intro, ob, bossInfo, rewards], i) => { const s0 = n > i ? 'done' : n === i ? (off ? 'paused' : 'active') : 'locked';
      const head = h('div', { class: 'jwQHead' }, h('b', {}, `${s0 === 'done' ? '✅' : s0 === 'active' ? '▶' : s0 === 'paused' ? '⏸' : '🔒'} Quest ${i + 1} · ${name}`), h('small', { class: 'muted' }, ` level ${lv}+`));
      if (s0 === 'locked') { el.append(h('div', { class: 'ckSec jwQ locked', 'data-jwq': i }, head, h('p', { class: 'muted' }, i === n + 1 ? 'Finish the quest before it to unlock this one.' : 'Locked.'), h('div', { class: 'jwQRw' }, h('small', {}, 'Rewards:'), ...rewards.map(x => h('div', {}, '🎁 ' + x))))); return; }
      el.append(h('div', { class: 'ckSec jwQ ' + s0, 'data-jwq': i }, head, h('p', {}, intro), ...objs(i).map(([t, ok]) => h('div', { class: 'ckReq' + (ok ? ' ok' : '') }, (ok ? '✅ ' : '⬜ ') + t)),
        h('p', { class: 'jwQBoss' }, '☠ Boss: ' + bossInfo), h('div', { class: 'jwQRw' }, h('small', {}, s0 === 'done' ? 'Claimed:' : 'Rewards:'), ...rewards.map(x => h('div', {}, '🎁 ' + x))))); });
    if (n < 4) el.append(h('div', { class: 'row', style: { gap: '6px', marginTop: '6px' } },
      off ? h('button', { class: 'btn small primary', 'data-ck-restart': 'jinwoo', onclick: () => { restartQuest(); refresh(); } }, '▶ Start / Restart quest')
      : [h('button', { class: 'btn small', 'data-act': 'jwtrack', onclick: () => { KC.track('jinwoo'); refresh(); } }, K.p().ck.track === 'jinwoo' ? 'Stop tracking' : 'Track on the map'),
         h('button', { class: 'btn small danger', 'data-ck-cancel': 'jinwoo', onclick: () => { cancelQuest(); refresh(); } }, '✖ Cancel quest')])); }
  // ---------- hooks (ck_core contract) ----------
  const on = () => { const p = K.p(); return !!p && p.clan === 'jinwoo'; };
  let wasOn = false;
  function offClan() { for (const o of [...army]) unsummon(o, false); despawnBoss(); if (gateRun) { for (const e of gateRun.foes) K.kill(e); gateRun = null; } trial = null; if (ritual) { ritual.ring && game.scene.remove(ritual.ring); ritual = null; }
    monT = 0; auraOn(false); domainOn(false); for (const c of [...K.corpses]) K.dropCorpse(c); if (site && site.parent) site.parent.remove(site); site = null; }
  const solo = () => boss && boss.ckKind === 'ignar' && !boss.dead;
  const rt = {
    sceneBuilt() { buildSite(game.scene); }, interactTarget, interact,
    onSpawn() { for (const o of [...army]) unsummon(o, false); monT = 0; auraOn(false); domainOn(false); despawnBoss(); if (ritual) endRitual(false); },
    clear() { for (const o of [...army]) unsummon(o, false); despawnBoss(); gateRun = null; trial = null; ritual = null; K.corpses.length = 0; site = null; aura = null; domain = null; monT = 0; },
    slot(id) { return false; },
    origin() { if (!on()) return false; monarch(); return true; },
    cannotCast(id) { if (!on()) return null; if (id === 'jw_army' && solo()) return 'Ignar fights you alone. Your shadows wait outside the hall.'; return null; },
    orbInfo() { if (!on()) return null; const aw0 = st().awake; return { key: 'jw' + (aw0 ? 1 : 0) + (monT > 0 ? 'on' : '') + (verdictUsed ? 'v' : ''), icon: monT > 0 && !verdictUsed ? '⚖' : '👑', title: !aw0 ? 'Monarch Form · unlocks with Quest 4' : monT > 0 ? (verdictUsed ? 'Monarch Form (T ends it)' : 'Monarch\u2019s Verdict (T)') : 'Monarch Form (T)', locked: !aw0, on: monT > 0, sub: monT > 0 ? Math.ceil(monT) + 's' : monCd > 0 ? Math.ceil(monCd) + '' : deployed().length ? deployed().length + '♟' : '' }; },
    dmgMul(t, hit, fromP, toP) { if (!on()) return 1; let m = 1; const pl = K.pl();
      if (fromP && monT > 0 && hit.from === pl) { m *= 1.25; if (domain && t && Math.hypot(t.pos.x - pl.pos.x, t.pos.z - pl.pos.z) < 12) m *= 1.1; }
      if (t && t.parryT > 0 && hit.from && t.inFront && t.inFront(hit.from, 0.2)) { m *= 0.15; if (!t._pt || game.time - t._pt > 0.4) { t._pt = game.time; K.dmgText(t.pos, 'Parried', 'miss'); } }
      if (t && t.ckKind === 'vellion' && adds.filter(a => a.ckKind === 'legion' && !a.dead).length >= 3) m *= 0.4;
      return m; },
    postHit(t, hit, dmg) { if (!on()) return; const pl = K.pl(); if (hit.from === pl && t && t.team !== 'player') lastHit = t;
      if (t && t.team !== 'player') { t._ckTd = (t._ckTd || 0) + dmg; if (hit.from instanceof Soldier) { t._ckSd = (t._ckSd || 0) + dmg; t._ckLast = hit.from; addXp(hit.from.s, dmg / 50); if (!t._ckT && Math.random() < 0.35 && !isBossy(t)) taunt(t, hit.from); } } },
    speedMul() { return on() && monT > 0 ? 1.08 : 1; },
    onKill(e) { if (!on()) return false; const p = K.p(); const killer = e._ckLast; if (killer && !killer.dead && killer.s) { killer.s.k = (killer.s.k || 0) + 1; addXp(killer.s, 10); if (trial) { trial.ak++; trialMsg(); } }
      const k = e.ckKind; const bossK = k === 'ignar' || k === 'antking' || k === 'veru' || k === 'vellion' || k === 'vaelith';
      if (!bossK && k !== 'shade' && k !== 'banner' && (!banned(e) || k)) { const cls = clsOf(e); const bossy = isBossy(e); if (!(k === 'gatefoe' && Math.random() < 0.5)) K.addCorpse(e, VIO, { e: { level: e.level, name: e.name, id: e.id }, cls, boss: bossy, src: srcName(e), t: bossy ? 10 : aw() ? 12 : 8 });
        if (!bossy && !k && !risen && !banned(e) && !solo() && Math.random() < 0.12) { const s = newSoldier(e, cls === 'eli' ? 'inf' : cls); s.n = 'Risen ' + s.n; s.temp = true; risen = spawnSoldier(s, true); K.dmgText(e.pos, 'Risen', 'good'); snd.rise(); } }
      if (bossK) { S.onKill(p, 'boss'); st().boss = (st().boss || 0) + 1; try { PG.cpOf(p, 'jinwoo').boss = (PG.cpOf(p, 'jinwoo').boss || 0) + 1; } catch (er) {} if (boss === e) boss = null; K.clearTele(); K.bossBar(null); for (const a of adds) K.kill(a); adds = [];
        const q = Q(), n = qn(), at = V(e.pos.x, 0, e.pos.z);
        if (k === 'antking') { if (n === 1) { q.king = true; moltFx(at); molt = { t: 1.8, at }; K.say('The Ant King', '…'); } autosave(); return true; }
        defeatAnim(e); const gid = k === 'ignar' || k === 'veru' || k === 'vellion' ? k : null;
        if (gid && n === GEN_IDS.indexOf(gid) && !hasGen(gid)) { q.boss = true; const c = K.addCorpse(e, GEN[gid].col, { e: { level: e.level, name: e.name, id: e.id }, cls: 'eli', boss: true, src: GEN[gid].full, gen: gid, t: 40 }); const gl = K.glow(GEN[gid].col, 3, 0.7); gl.position.y = 1.2; c.g.add(gl);
          K.toast(`✦ ${GEN[gid].full} falls. Use Shadow Extraction (5) on the body within 40 s to make him arise`, 'good'); }
        if (k === 'vaelith') { for (const q2 of pools) game.scene.remove(q2.m); pools = []; if (n === 3) { q.boss = true; K.toast('✦ Vaelith kneels. Go to the Kneeling Knight and begin the awakening ritual.', 'good'); }
          K.addCorpse(e, VIO, { e: { level: e.level, name: e.name, id: e.id }, cls: 'eli', boss: true, src: srcName(e), t: 10 }); }
        autosave(); return true; }
      if (k === 'drone' || k === 'legion' || k === 'gatefoe' || k === 'trialfoe' || k === 'shade' || k === 'banner') { S.addXp(p, 30 + e.level * 4, 'battle'); return true; }
      return false; },
    update(dt) { const pl = K.pl(); if (!pl) return; const o0 = on(); if (wasOn && !o0) offClan(); if (!wasOn && o0 && !site) buildSite(game.scene); wasOn = o0; if (!o0) return;
      K.updCorpses(dt); monCd = Math.max(0, monCd - dt);
      if (monT > 0) { monT -= dt; if (monT <= 0) { monT = 0; domainOn(false); KC.emitCk('form', ''); K.toast('Monarch Form ends'); const cap = CAP(aw(), false); while (deployed().length > cap.deploy) unsummon(deployed()[deployed().length - 1]); } }
      auraOn(monT > 0); if (aura) aura.rotation.y += dt * 1.5; if (domain) { domain.position.set(pl.pos.x, D.groundAt(pl.pos.x, pl.pos.z) + 0.06, pl.pos.z); domain.userData.runes.rotation.y += dt * 0.4; }
      for (const o of [...army]) soldierUpdate(o, dt); tauntTick(dt); bossTick(dt); runTick(dt); ritualTick(dt);
      if (molt) { molt.t -= dt; if (molt.t <= 0) { const at = molt.at; molt = null; if (qn() === 1) spawnVeru(at); } }
      questWatch(dt);
      if (site) { const u = site.userData; u.ring.rotation.x += dt * 0.6; u.portal.material.opacity = 0.75 + Math.sin(game.time * 1500) * 0.15; for (const t of u.tabs) t.gl.material.opacity = st().tabs.includes(t.i) ? 0.25 : 0.55 + Math.sin(game.time * 2000 + t.i) * 0.25;
        const dE = Math.hypot(pl.pos.x - E1[0], pl.pos.z - E1[1]); u.seam.material.opacity = qn() === 0 && (Q().found || dE < 16) ? 0.5 + Math.sin(game.time * 4) * 0.3 : 0.0; u.shim.material.opacity = 0.1 + Math.sin(game.time * 1.3) * 0.05;
        u.a1sw.material.opacity = 0.6 + Math.sin(game.time * 3) * 0.3; u.b3sw.material.opacity = 0.5 + Math.sin(game.time * 2) * 0.3; u.hiveGlow.material.opacity = qn() === 1 && Q().found ? 0.5 + Math.sin(game.time * 5) * 0.3 : 0; } },
    cancelQuest, restartQuest,
    stages() { const n = qn(), off = !!st().qOff; return QL.map(([name, lv, intro], i) => ({ name: `Quest ${i + 1} · ${name}`, desc: intro + ` (level ${lv}+)`, done: n > i, active: n === i && !off, cancelled: n === i && off, prog: n === i && !off ? `${objs(i).filter(o => o[1]).length}/${QL[i][3].length} objectives` : '', track: 'jinwoo' })); },
    wayTarget(key) { if (key !== 'jinwoo' || !on() || st().qOff) return null; const n = qn(), q = Q(); if (n >= 4) return null; const lbl = QL[n][0];
      if (boss && !boss.dead) return { x: boss.pos.x, z: boss.pos.z, y: 3.4, label: boss.name };
      const gc = K.corpses.find(c => c.gen); if (gc) return { x: gc.at.x, z: gc.at.z, y: 2.4, label: 'Arise' };
      if (n === 0) return !q.found ? { x: E1[0] + 7, z: E1[1] + 5, y: 3, label: 'Search the old ruins' } : !q.enter ? { x: E1[0], z: E1[1], y: 2.4, label: 'The hidden stair' } : { x: A1[0], z: A1[1], y: 3, label: 'The Crimson Hall' };
      if (n === 1) return { x: I2[0], z: I2[1] + (q.found ? 4.6 : 0), y: 4, label: q.found ? 'The hive' : 'Ant Island' };
      if (n === 2) return { x: B3[0], z: B3[1] + 2.8, y: 4, label: q.found ? 'The battlefield dais' : 'The old battlefield' };
      if (q.boss) { const k = site && site.userData.knight; if (k) return { x: k.x, z: k.z, y: 3, label: 'The awakening ritual' }; }
      return { x: GX, z: GZ, y: 11, label: lbl }; },
    tabs() { return on() ? [{ id: 'quest', label: '📜 Questline', render: (el, refresh) => questTab(el, refresh) }, { id: 'army', label: '🜏 Army', render: (el, refresh) => armyTab({ autosave }, el, refresh) }] : []; },
    passiveLive() { if (!on()) return null; const cap = CAP(aw(), monT > 0); return D.h('small', { class: 'muted' }, `Shadows: ${st().army.filter(s => !s.g).length}/${cap.roster} in the roster · ${st().gens.length}/3 Generals · ${deployed().length}/${cap.deploy} deployed · Essence ${st().ess}`); },
    awakeInfo() { return 'Earned only by finishing Quest 4 (The True Shadow Monarch). Roster 8 → 16, deploy 3 → 5 (7 in Monarch Form), Elite deploy 1 → 2 (Generals count as Elites but always deploy), soldier level cap 20 → 30, the Commander rank, Advanced Extraction (9 m, +10%, corpses last 12 s), Enhanced summons (+15% shadow damage, Generals +20% health), and Monarch Form on T: 25 s of +25% damage, soldiers +30%, Monarch\u2019s Domain (a 12 m field: foes inside take +10% from you), a shattered soldier rises once, and Monarch\u2019s Verdict (T again) once per form.'; },
    awakeText() { return 'Monarch Form is on T.'; },
    onNullify(t) { if (t && t instanceof Soldier) { t.hurt(t.maxHp * 0.3); } },
    vx() { if (!on()) return {}; return { kc: monT > 0 ? 'jw_mon' : undefined, ks: army.length ? army.slice(0, 7).map(o => [Math.round(o.pos.x * 2) / 2, Math.round(o.pos.z * 2) / 2, ksOf(o.s)]) : undefined }; },
    // owner God Mode rows (core's 🧬 Clan Pack tab)
    adminRows(el, { card, say, refresh, h }) { const r = st(); el.append(card('🜏 Jin-Woo', h('div', { class: 'row' },
      h('button', { class: 'btn small', onclick: () => { const cls = CLS_I[r.nextId % 5]; const s = newSoldier({ level: 10 + r.nextId, name: cls === 'eli' ? 'Owner\u2019s Champion' : 'Rogue', id: r.nextId }, cls); if (r.army.filter(x => !x.g).length < CAP(aw()).roster) r.army.push(s); say(`Added ${s.n} (${CLS[cls].n})`); refresh(); } }, '+ Soldier'),
      h('button', { class: 'btn small', onclick: () => { const n = qn(); if (n >= 4) return; r.q = {}; if (n < 3) addGeneral(GEN_IDS[n]); r.st = n + 1; if (r.st >= 4) { r.chainDone = true; r.awake = true; } say('Jin-Woo quest ' + r.st + ' done'); refresh(); } }, 'Quest +1'),
      h('button', { class: 'btn small', onclick: () => { despawnBoss(); r.st = 0; r.q = {}; r.gens = []; r.army = r.army.filter(s => !s.g); r.awake = false; r.chainDone = false; for (const o of [...army]) unsummon(o, false); say('Jin-Woo questline reset'); refresh(); } }, 'Reset line'),
      h('button', { class: 'btn small', onclick: () => { r.army.forEach(s => { s.dead = 0; }); say('Every shadow re-formed'); refresh(); } }, 'Re-form all')))); },
    _t: { G4: [GX, GZ], get knight() { const k = site && site.userData.knight; return k ? [k.x, k.z] : null; }, army, deploy, CAP, spawnIgnar, spawnAnt, spawnVeru, spawnVellion, spawnVaelith, startRun, startRitual, monarch, addGeneral, qn, Q, E1, A1, I2, B3, get boss() { return boss; }, get adds() { return adds; }, get monT() { return monT; }, get corpses() { return K.corpses; }, get run() { return gateRun; }, get trial() { return trial; }, get ritual() { return ritual; }, get domain() { return domain; } },
  };
  return rt;
}
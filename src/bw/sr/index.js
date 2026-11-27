// v1.121.0 BLEACH WORLD · PHASE 1 · THE SOUL REAPER (lazy plugin chunk assets_site/bw_sr.js, loaded by bw.js: rt.plugin('bw_sr.js')).
// attach(host) -> { update, late, onEnter, onExit, ui }. Race select on first entry, the Academy, Hollows, the combat layer, ranks,
// the Zanpakuto (generated from the saved seed), bonding, the Inner Realm, the spirit fight and Shikai. Saves: profile.bleach only.
import { coreInit, Combat, Foe } from '../combat/core.js';
import * as F from '../combat/fx.js';
import { holInit, makeHollow, makeDummy } from '../combat/hollows.js';
import * as Dt from './data.js';
import * as Tk from './talk.js';
import * as Bs from './boss.js';
import { modelsInit, buildSword, spiritModel } from './models.js';
import { ctlInit, Ctl, KIDO, typeFx } from './ctl.js';
import { realmInit, buildRealm, memOrb, ARENA_R } from './realm.js';
import * as U from './ui.js';
import { wrapModel } from './pose.js';
import { TIMELINES, phaseAt, chargeSfx, burstSfx, speak, preload } from './cine.js';
const BASE = import.meta.url;
let T, D;
export function attach(host) { const sr = new SR(host); if (typeof window !== 'undefined') window.__sr = sr.hooks(); return sr.plugin(); }
const hexs = (n) => '#' + n.toString(16).padStart(6, '0');
// Hollow hunting grounds (Rukongai outskirts south of Seireitei, and two Karakura hotspots)
const GROUNDS = [
  { id: 'rk_a', name: 'Rukongai outskirts', x: -150, z: -500, kinds: ['shard', 'shard', 'lantern'], lv: 1 },
  { id: 'rk_b', name: 'Rukongai outskirts', x: 170, z: -470, kinds: ['shard', 'lantern', 'shard'], lv: 1 },
  { id: 'rk_c', name: 'Rukongai fields', x: 20, z: -390, kinds: ['ogre', 'shard', 'shard', 'lantern'], lv: 2 },
  { id: 'kk_a', name: 'Karakura park', spot: 'kk_hot1', kinds: ['shard', 'lantern', 'ogre'], lv: 2 },
  { id: 'kk_b', name: 'Abandoned block', spot: 'kk_abandoned', kinds: ['ogre', 'shard', 'lantern', 'shard'], lv: 3 },
];
class SR {
  constructor(host) {
    this.host = host; T = host.T3; D = host.D; this.app = host.app; this.P = host.player;
    coreInit(T, D); F.fxInit(T, D, host.scene, host.camera); holInit(T, D); modelsInit(T, D); ctlInit(T, D); realmInit(T, D); U.uiInit();
    this.b = Dt.srSave(this.app.profile); this.zp = Dt.zpOf(this.b); this.ctl = new Ctl(this); this.rel = false; this.inRealm = false; this.cineLock = 0; this.t = 0; this.secT = 0;
    this.hp = this.maxHp = 100; this.ra = this.raMax = 100; this.hurtT = 9; this.buffs = {}; this.shakeA = 0; this.dead = false; this.built = false; this.wrapped = new WeakSet(); this.grounds = []; this.trainCd = 0;
    const sr = this; this.A = this.P;
    this.PL = { isPlayer: true, get pos() { return sr.A.pos; }, get yaw() { return sr.A.yaw; }, get grounded() { return sr.A.grounded; }, radius: 0.45, invulnT: 0, blocking: false, blockAt: -9, counterT: 0, scale: 1,
      knock: { addScaledVector: (v, k) => { sr.A.pos.x += v.x * k * 0.12; sr.A.pos.z += v.z * k * 0.12; } },
      get hp() { return sr.hp; }, set hp(v) { sr.hp = v; }, get dead() { return sr.dead; }, set dead(v) { sr.dead = v; }, get away() { return sr.inRealm; }, set stunT(v) {}, get stunT() { return 0; }, set vy(v) {}, get vy() { return 0; }, set grounded(v) {},
      onDeath: () => sr.onPlayerDown(), stagger() {}, onHurt: () => { if (!sr.ctl.busy) sr.ctl.set('hurt'); } };
    this.cbW = new Combat({ scene: host.scene, ground: (x, z) => host.ground(x, z), collide: (p, r) => host.collide(p, r), player: this.PL, hooks: this.hooksFor('world') });
    this.cb = this.cbW;
  }
  plugin() { const s = this; return { update: (dt, inp) => s.update(dt, inp), late: (dt) => s.late(dt), onEnter: () => s.onEnter(), onExit: () => s.onExit(), ui: (a) => s.ui(a), sr: s }; }
  // ---------------- lifecycle ----------------
  onEnter() {
    this.b = Dt.srSave(this.app.profile); this.zp = Dt.zpOf(this.b); U.hudBuild(); U.touchBuild(this.app.input);
    if (!this.built) this.buildWorld();
    this.recalc(true); this.wrap(this.P.model); this.dead = false; this.rel = false;
    if (this.b.race !== 'soulreaper') { this.P.lock = true; this.raceOpen = U.raceSelect((id) => this.pickRace(id)); U.hudShow(false); }
    else { U.hudShow(true); if (!this.b.visited) { this.b.visited = 1; this.goAcademy(); } }
  }
  onExit() { if (this.inRealm) this.leaveRealm(true); U.talkClose(); this.hint(''); if (this.raceOpen) { this.raceOpen.remove(); this.raceOpen = null; } this.P.lock = false; this.save(); }
  pickRace(id) {
    if (!Dt.chooseRace(this.b, id, Dt.newSeed())) return; this.raceOpen = null; this.zp = Dt.zpOf(this.b); this.b.visited = 1; this.P.lock = false; U.hudShow(true); this.recalc(true);
    this.wrap(this.P.model); this.goAcademy(); this.save(); D.sfx.levelup && D.sfx.levelup();
    setTimeout(() => { U.banner('SOUL REAPER', 'Soul Reaper Academy · Seireitei', '#e8d9a0', 3600); U.subtitle('Instructor Hayame', 'New student? Over here, by the training yard. Come and talk to me (E).', '#9fd8ff', 5200); }, 700);
  }
  goAcademy() { const a = this.acad; this.host.teleport(a.x, a.z + 14, 0); }
  save() { try { this.host.save(); } catch (e) {} }
  toast(t, k) { this.host.toast(t, k); }
  alive() { return true; }
  wrap(model) { if (!model || this.wrapped.has(model)) return; this.wrapped.add(model); wrapModel(T, D, model, this); this.syncSword(model); }
  syncSword(model) { if (!model || !model.userData_sr) return; const h = model.userData_sr.holder; while (h.children.length) h.remove(h.children[0]); if (this.zp) h.add(buildSword(this.zp, this.rel && !!this.b.shikai)); }
  hooks() { const s = this; return { sr: s, get b() { return s.b; }, get zp() { return s.zp; }, qCancel: (id) => s.qCancel(id), qRestart: (id) => s.qRestart(id), state: () => ({ race: s.b.race, rank: Dt.rankOf(s.b).name, xp: s.b.xp, trust: s.b.trust, named: s.b.named, shikai: s.b.shikai, rel: s.rel, inRealm: s.inRealm, fight: s.fight ? { hp: s.fight.B.hp, phase: s.fight.B.phase, st: s.fight.B.st } : null, cine: !!s.cine, hp: s.hp, ra: s.ra, ctl: s.ctl.st, quests: s.b.quests, foes: s.cb.foes.filter(f => !f.dead).length, stats: s.b.stats }),
    pick: () => s.pickRace('soulreaper'), unlock: () => { const b = s.b; for (const q of ['sr_entrance', 'sr_first_hollow', 'sr_whisper']) { s.qStart(q); s.qDone(q); } b.flags.whisper = 1; b.rank = Math.max(b.rank, Dt.SHIKAI_MIN_RANK); s.qStart('sr_meditate'); Dt.addTrust(b, 70); s.recalc(true); s.save(); },
    nameIt: () => { s.b.named = true; s.save(); }, meditate: () => s.tryMeditate(), enterRealm: () => s.enterRealm(), leaveRealm: () => s.leaveRealm(), fight: (r) => { if (!s.inRealm) s.enterRealm(); U.talkClose(); s.startFight(!!r); }, talk: () => s.talkSpirit(),
    hurtBoss: (k) => { const F_ = s.fight; if (!F_) return; const B = F_.B; const sp = s.RS.spirit; if (B.st === 'intro' || B.st === 'shift') { B.st = 'idle'; } s.bossEvents(Bs.bossDamage(B, B.maxHp * k)); sp.hp = Math.max(1, B.hp); },
    release: () => s.toggleShikai(), seed: (n) => { if (s.inRealm) s.leaveRealm(true); s.b.seed = n >>> 0; s.zp = Dt.zpOf(s.b); s.RS = null; s.syncSword(s.P.model); }, near: (kind) => s.spawnNear(kind), tele: (x, z) => s.host.teleport(x, z), grounds: () => s.grounds.map(g => ({ id: g.id, x: g.x, z: g.z, on: g.on })),
    acad: () => s.acad, cam: () => s.inRealm ? s.RS.cam : s.host.camera, A: () => s.A }; }
  spawnNear(kind) { const p = this.A.pos; const G = { kinds: [kind], lv: 1, foes: [], res: [], x: p.x, z: p.z }; const home = new T.Vector3(p.x + Math.sin(this.A.yaw) * 6, 0, p.z + Math.cos(this.A.yaw) * 6); const f = makeHollow(this.cb, kind, home, 1, {}); this.cb.add(f); return f; }
  // ---------------- derived stats ----------------
  recalc(fill) { const b = this.b; this.raMax = Dt.reiatsuMax(b); this.maxHp = Math.round(100 + (b.rank | 0) * 8 + (b.shikai ? 30 : 0)); if (fill) { this.hp = this.maxHp; this.ra = this.raMax; } this.hp = Math.min(this.hp, this.maxHp); this.ra = Math.min(this.ra, this.raMax); }
  spend(n) { if (this.buffs.zero > 0 && n <= 14) return true; if (this.ra < n) { this.toast('Not enough reiatsu', 'warn'); return false; } this.ra -= n; return true; }
  heal(n) { this.hp = Math.min(this.maxHp, this.hp + n); }
  buffMul() { return (this.buffs.zero > 0 ? 1.35 : 1) * (this.buffs.pact > 0 ? 1.5 : 1); }
  buff(K) { if (K.id === 's3') this.buffs.zero = K.dur; if (K.id === 'b3') this.buffs.pact = K.dur; }
  shake(a) { this.shakeA = Math.max(this.shakeA, a); }
  voice(t, big) { F.floater(new T.Vector3(this.A.pos.x, this.A.pos.y + 2.5, this.A.pos.z), t, big ? 'shk' : 'pur'); }
  groundAt(x, z) { return this.inRealm ? this.RS.floor(x, z) : this.host.ground(x, z); }
  collideA(A) { if (this.inRealm) { const d = Math.hypot(A.pos.x, A.pos.z); if (d > ARENA_R - 0.8) { A.pos.x *= (ARENA_R - 0.8) / d; A.pos.z *= (ARENA_R - 0.8) / d; } } else this.host.collide(A.pos, 0.45); }
  snapA(A) { const g = this.groundAt(A.pos.x, A.pos.z); if (A.pos.y < g || A.grounded) A.pos.y = g; }
  stat(k) { const b = this.b; b.stats[k] = (b.stats[k] | 0) + 1; const q = b.quests; const tq = { perfect: 'tq_parry', flash: 'tq_shunpo', kido: 'tq_kido' }[k];
    if (tq && q[tq] && !q[tq].done) { q[tq].n = (q[tq].n | 0) + 1; if (q[tq].n >= Dt.QUESTS[tq].need) this.qDone(tq); }
    const e = q.sr_entrance; if (e && !e.done && e.step === 1 && !this.inRealm && this.nearAcademy()) { e.got = e.got || {}; const map = { combo4: 'combo', heavy: 'heavy', perfect: 'perfect', flash: 'flash' };
      if (map[k] && !e.got[map[k]]) { e.got[map[k]] = 1; e.n = Object.keys(e.got).length; this.toast(`✓ Exam: ${({ combo: '4-hit combo', heavy: 'heavy strike', perfect: 'perfect block', flash: 'Flash Step' })[map[k]]} (${e.n}/4)`, 'good'); if (e.n >= 4) this.qDone('sr_entrance'); } } }
  nearAcademy() { return Math.hypot(this.P.pos.x - this.acad.x, this.P.pos.z - this.acad.z) < 50; }
  // ---------------- combat hooks ----------------
  hooksFor() { const sr = this; return {
    killed: (f) => sr.onKill(f), perfect: () => sr.stat('perfect'), dealt: (f, h, d) => { if (f.isSpirit) sr.spiritDamaged(f, h, d); if (sr.buffs.pact > 0) sr.heal(d * 0.25); },
    hurt: () => { sr.hurtT = 0; sr.shake(0.18); if (sr.training) sr.training.miss++; }, blocked: () => { if (sr.training) sr.training.score += 1; }, evade: () => { if (sr.training) sr.training.score += 1; } }; }
  onMeleeHit(f) { if (f.isDummy && (this.b.stats.dxp | 0) < 60) { this.b.stats.dxp = (this.b.stats.dxp | 0) + 1; Dt.addXp(this.b, 1); } if (this.rel) this.addMastery(0.15);
    if (this.training && this.training.kind === 'chase' && f.isSpirit) { this.training.score++; F.floater(new T.Vector3(f.pos.x, f.pos.y + 2.4, f.pos.z), `Caught ${this.training.score}/3`, 'perf'); f.blinkNow = true; } }
  onShikaiHit(f) { this.addMastery(0.5); this.lastShikaiHit = f; }
  addMastery(n) { if (!this.b.shikai) return; this.b.mastery = Math.min(100, (this.b.mastery || 0) + n); }
  onKill(f) {
    if (!f.isHollow) return; const b = this.b; b.kills = (b.kills | 0) + 1; Dt.addXp(b, f.xp || 15); F.floater(new T.Vector3(f.pos.x, f.pos.y + 3, f.pos.z), `+${f.xp} Soul XP`, 'pur');
    b.stats.hk = (b.stats.hk | 0) + 1; if (b.stats.hk % 4 === 0 && (b.stats.trustK | 0) < 20) { b.stats.trustK = (b.stats.trustK | 0) + 1; Dt.addTrust(b, 1); }
    const q = b.quests;
    if (q.sr_first_hollow && !q.sr_first_hollow.done) { q.sr_first_hollow.n = (q.sr_first_hollow.n | 0) + 1; if (q.sr_first_hollow.n >= 3) this.qDone('sr_first_hollow'); }
    else if (q.sr_whisper && !q.sr_whisper.done && q.sr_whisper.step === 0) { q.sr_whisper.n = (q.sr_whisper.n | 0) + 1; if (q.sr_whisper.n >= 2) { q.sr_whisper.step = 1; setTimeout(() => this.whisper(), 900); } }
    if (q.sr_shikai && !q.sr_shikai.done && q.sr_shikai.step === 1 && this.lastShikaiHit === f) this.qDone('sr_shikai');
    if (this.rel) this.addMastery(1);
    this.save();
  }
  onPlayerDown() {
    if (this.inRealm) return; this.cineLock = 3; this.ctl.set(''); U.banner('Cut down', 'You wake at the Academy', '#ff6a6a', 2600);
    setTimeout(() => { this.dead = false; this.recalc(true); this.goAcademy(); this.cineLock = 0; }, 2600);
  }
  // ---------------- quests ----------------
  qStart(id) { const q = this.b.quests; if (q[id] || !Dt.QUESTS[id]) return false; q[id] = { step: 0, n: 0 }; if (Dt.QUESTS[id].need) q[id].need = Dt.QUESTS[id].need; if (Dt.QUESTS[id].main) { D.sfx.quest && D.sfx.quest(); this.toast('📜 New quest: ' + Dt.QUESTS[id].name, 'good'); } else { this.toast('📜 Quest started: ' + Dt.QUESTS[id].name, 'good'); } return true; }
  qCancel(id) { if (!Dt.cancelQuest(this.b, id)) return false;
    if (id === 'sr_challenge' && this.fight) this.endFight(true);
    D.sfx && D.sfx.ui && D.sfx.ui();
    this.toast('✖ Quest cancelled: ' + (Dt.QUESTS[id] ? Dt.QUESTS[id].name : id) + ' (restart from Quest Log or Instructor Hayame)');
    try { this.hud(); } catch (e) {} this.save(); return true; }
  qRestart(id) { if (!Dt.QUESTS[id] || (this.b.quests[id] && this.b.quests[id].done)) return false;
    const ok = this.qStart(id); if (ok) { try { this.hud(); } catch (e) {} this.save(); } return ok; }
  qDone(id) { const q = this.b.quests[id] || (this.b.quests[id] = { step: 0 }); if (q.done) return; q.done = 1; q.step = Dt.QUESTS[id].steps.length; Dt.addXp(this.b, Dt.QUESTS[id].xp); D.sfx.quest && D.sfx.quest();
    this.toast(`✅ ${Dt.QUESTS[id].name} complete · +${Dt.QUESTS[id].xp} Soul XP`, 'good');
    if (id === 'sr_entrance') { this.b.trials.academy_exam = 1; this.qStart('sr_first_hollow'); this.qStart('tq_parry'); this.qStart('tq_shunpo'); this.qStart('tq_kido'); setTimeout(() => U.subtitle('Instructor Hayame', 'Not bad. Real Hollows hunt in the Rukongai outskirts, past the South Gate. Purify three.', '#9fd8ff', 6000), 600); }
    if (id === 'sr_first_hollow') this.qStart('sr_whisper');
    if (id === 'sr_whisper') this.qStart('sr_meditate');
    if (id === 'sr_meditate') this.qStart('sr_name');
    if (id === 'sr_name') this.qStart('sr_challenge');
    if (id === 'sr_challenge') this.qStart('sr_shikai');
    if (Dt.TRIALS[id]) this.b.trials[id] = 1;
    this.save(); }
  questTick() { const b = this.b, q = b.quests;
    const n = q.sr_name; if (n && !n.done) { if (n.step === 0 && b.trust >= Dt.NAME_TRUST) n.step = 1; if (n.step === 1 && (b.rank | 0) >= Dt.SHIKAI_MIN_RANK) n.step = 2; if (b.named) this.qDone('sr_name'); }
    if (q.sr_challenge && !q.sr_challenge.done && b.shikai) this.qDone('sr_challenge');
    if (Dt.canRankUp(b) && !this.cineLock && !this.inRealm && !this.dead) this.ceremony(); }
  whisper() { const b = this.b; if (b.flags.whisper) return; b.flags.whisper = 1; const L = Tk.lines(this.zp.personality); F.flash('#cfe8ff', 700, 0.5); F.vring(new T.Vector3(this.A.pos.x, this.A.pos.y + 1, this.A.pos.z), 0xcfe8ff, 1.5, 1.2); D.synth.tone('sine', 220, 440, 1.2, 0.12);
    U.subtitle('??? (your sword)', L.whisper, '#cfe8ff', 5200); setTimeout(() => { this.qDone('sr_whisper'); U.subtitle('', 'Your Zanpakuto spoke. Find a quiet place and meditate (R) to meet it.', '#fff', 5200); }, 5000); this.save(); }
  ceremony() { const b = this.b; if (!Dt.rankUp(b)) return; const R = Dt.rankOf(b); this.recalc(true); this.cineLock = 2.4; this.ctl.set('release'); F.pillar(this.A.pos, 0xe8d9a0, 1.6, 34, 2.2); F.ring(this.A.pos, 0xe8d9a0, 0.5, 9, 1); F.flash('#fff5d0', 600, 0.55);
    D.sfx.rankup ? D.sfx.rankup() : D.sfx.levelup(); U.banner('PROMOTED', R.name, '#e8d9a0', 3600); this.save(); }
  // ---------------- Shikai in the world ----------------
  toggleShikai(quiet) { const b = this.b, zp = this.zp; if (!b.shikai) { if (!quiet) this.toast(b.named ? `${zp.name} has not acknowledged you yet. Win its challenge.` : 'Your Zanpakuto has not told you its name.', 'warn'); return; }
    const S = Dt.SHIKAI[zp.type]; const model = this.A.model;
    if (this.rel) { this.rel = false; this.syncSword(model); this.aura.col(0xcfe8ff); if (this.RS) this.RS.aura.col(0xcfe8ff); if (!quiet) { F.burst(new T.Vector3(this.A.pos.x, this.A.pos.y + 1.2, this.A.pos.z), S.col, 12, 3, 0.5, 0.25, 0); this.toast('Shikai sealed'); } return; }
    if (!this.spend(20)) return; this.startRelease('shikai', () => { const q = b.quests.sr_shikai; if (q && !q.done && q.step === 0) { q.step = 1; this.toast('Now purify a Hollow with a Shikai ability (4 · 5 · 6)', 'good'); } this.save(); }); }
  // the release sequence (cine.js timeline): stance -> hand along the blade -> blade raised -> the spoken call -> burst -> release pose
  startRelease(kind, done) { const tl = TIMELINES[kind]; this.relSeq = { kind, tl, t: 0, fired: {}, done }; this.cineLock = Math.max(this.cineLock, tl.dur); this.ctl.set('release'); chargeSfx(D, tl); preload(this.zp, BASE); }
  relTick(dt) { const R = this.relSeq; if (!R) return; R.t += dt; const tl = R.tl, A = this.A, zp = this.zp, S = Dt.SHIKAI[zp.type]; const at = (k, t, fn) => { if (!R.fired[k] && R.t >= t) { R.fired[k] = 1; fn(); } };
    this.ctl.st = 'release'; this.ctl.t = R.t; const ph = phaseAt(tl, R.t).p; const hand = new T.Vector3(A.pos.x + Math.sin(A.yaw) * 0.5, A.pos.y + 1.3, A.pos.z + Math.cos(A.yaw) * 0.5);
    if ((ph === 'stance' || ph === 'draw' || ph === 'raise') && Math.random() < dt * 30) { const a = Math.random() * 6.28, r = 2 + Math.random() * 2; F.burst(new T.Vector3(A.pos.x + Math.cos(a) * r, A.pos.y + 0.3 + Math.random() * 2, A.pos.z + Math.sin(a) * r), Math.random() < 0.5 ? S.col : S.col2, 1, -r * 1.6, 0.6, 0.25, 0); }
    if (ph === 'draw' && Math.random() < dt * 20) F.burst(hand, S.col2, 2, 1, 0.3, 0.18, 0);
    at('aura0', 0.05, () => { F.vring(new T.Vector3(A.pos.x, A.pos.y + 0.2, A.pos.z), S.col, 1.6, tl.burstAt); this.aura.col(S.col); if (this.RS) this.RS.aura.col(S.col); });
    at('call', tl.voiceAt, () => { U.subtitle(this.b.named ? 'You' : '', zp.release, hexs(S.col2), 3200); speak(D, zp, BASE); });
    at('burst', tl.burstAt, () => { this.rel = true; this.syncSword(A.model); F.flash(hexs(S.col), 520, 0.6); F.pillar(A.pos, S.col, 1.8, tl.pillar, 1.6); F.ring(A.pos, S.col, 0.5, tl.ring, 0.7); F.ring(A.pos, S.col2, 0.3, tl.ring * 0.7, 0.8, 0.4); F.vring(new T.Vector3(A.pos.x, A.pos.y + 1, A.pos.z), S.col2, 2.2, 0.6);
      typeFx(zp.type, A.pos, 6); this.shake(0.55); burstSfx(D, zp.type); this.cb.aoe(A.pos, 6, (f) => { if (!f.isSpirit) { f.knock.set(f.pos.x - A.pos.x, 0, f.pos.z - A.pos.z).normalize().multiplyScalar(9); f.stagger(0.8); } }); });
    if (R.t > tl.burstAt && R.t < tl.dur + 0.6 && Math.random() < dt * 8) typeFx(zp.type, A.pos.clone().add(new T.Vector3((Math.random() - 0.5) * 3, 0, (Math.random() - 0.5) * 3)), 1);
    if (R.t >= tl.dur) { this.relSeq = null; this.ctl.set(''); const d = R.done; if (d) d(); } }
  // ---------------- world content ----------------
  buildWorld() {
    this.built = true; const H = this.host, sc = H.scene; const a = H.SPOTS.ss_academy; const y = H.ground(a.x, a.z); this.acad = { x: a.x, z: a.z, y };
    const g = new T.Group(); g.position.set(a.x, y, a.z); sc.add(g); this.acadG = g; const K = H.kit;
    const M = (geo, mat, x, yy, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, yy, z); g.add(m); return m; };
    const stone = D.toon(0xd8d2c4), wood = D.toon(0x5a3a24), red = D.toon(0xa8301e), white = D.toon(0xf2efe6), slate = D.toon(0x3a4250);
    M(new T.BoxGeometry(46, 0.3, 46), stone, 0, 0.0, 0); for (let i = -2; i <= 2; i++) M(new T.BoxGeometry(46, 0.31, 0.12), D.toon(0xc0b8a8), 0, 0.01, i * 9);
    M(new T.BoxGeometry(28, 7, 10), white, 0, 3.5, -16); const roof = M(new T.ConeGeometry(20, 5, 4), slate, 0, 9.4, -16); roof.rotation.y = Math.PI / 4; roof.scale.set(1.08, 1, 0.42); M(new T.BoxGeometry(30, 0.5, 12), wood, 0, 7.1, -16);
    for (let i = -3; i <= 3; i++) M(new T.BoxGeometry(0.5, 7, 0.5), wood, i * 4.4, 3.5, -10.8); M(new T.BoxGeometry(6, 4.5, 0.2), D.toon(0x2a1a10), 0, 2.25, -10.9);
    for (const s of [-1, 1]) M(new T.CylinderGeometry(0.45, 0.5, 8, 10), red, s * 5, 4, 23); M(new T.BoxGeometry(13, 0.8, 1.2), red, 0, 8.2, 23); M(new T.BoxGeometry(11, 0.5, 0.8), D.toon(0x2a1a10), 0, 6.8, 23);
    const sign = D.textSprite('Soul Reaper Academy', { color: '#f2efe6', size: 34, scale: 1.1 }); sign.position.set(0, 11, 23); g.add(sign); const sign2 = D.textSprite('⚔ Academy Training Yard', { color: '#e8d9a0', size: 30, scale: 0.9 }); sign2.position.set(0, 13.5, -16); g.add(sign2);
    for (const [x, z] of [[-20, -8], [20, -8], [-20, 14], [20, 14]]) { M(new T.CylinderGeometry(0.3, 0.3, 3, 8), wood, x, 1.5, z); M(new T.SphereGeometry(0.4, 8, 6), new T.MeshBasicMaterial({ color: 0xffe8b0 }), x, 3.2, z); }
    if (K && K.colBox) { try { K.colBox(a.x, a.z - 16, 14, 5, 0, y - 1, y + 12); for (const s of [-1, 1]) K.colCirc(a.x + s * 5, a.z + 23, 0.6, y - 1, y + 9); } catch (e) {} }
    this.dummies = []; for (const [x, z, sp] of [[-9, 2, 0], [-4, 0, 0], [1, 2, 0], [10, 5, 1]]) { const d = makeDummy(this.cbW, new T.Vector3(a.x + x, y, a.z + z), !!sp); d.yaw = 0; this.cbW.add(d); this.dummies.push(d); }
    const ap = { ...(this.app.profile.appearance || {}) }; let npc; try { npc = D.buildCharacter({ ...ap, village: 'leaf', rogue: 0 }, { npc: true, outline: false }); } catch (e) { npc = D.buildCharacter(ap, { outline: false }); }
    npc.root.position.set(a.x - 6, y, a.z + 9); npc.root.rotation.y = 0; sc.add(npc.root); const haori = new T.Mesh(new T.BoxGeometry(0.62, 1.05, 0.06), white); haori.position.set(0, 0.0, -0.2); (npc.parts && npc.parts.torso || npc.root).add(haori);
    const tag = D.textSprite('Instructor Hayame', { color: '#9fd8ff', size: 30, scale: 0.8 }); tag.position.set(0, 2.4, 0); npc.root.add(tag); this.npc = npc; this.npcPos = new T.Vector3(a.x - 6, y, a.z + 9);
    for (const G of GROUNDS) { const s = G.spot ? H.SPOTS[G.spot] : G; if (!s) continue; const gx = s.x, gz = s.z; const gy = H.ground(gx, gz); const pil = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, 120, 10, 1, true), new T.MeshBasicMaterial({ color: 0xff5a6a, transparent: true, opacity: 0.18, depthWrite: false, blending: T.AdditiveBlending }));
      pil.position.set(gx, gy + 60, gz); sc.add(pil); this.grounds.push({ ...G, x: gx, z: gz, y: gy, foes: [], res: [], on: false }); }
    this.aura = this.makeAura(); sc.add(this.aura.g);
  }
  makeAura() { const g = new T.Group(); const mk = (r, h, op) => { const m = new T.Mesh(new T.CylinderGeometry(r * 0.55, r, h, 18, 1, true), new T.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.position.y = h / 2; g.add(m); return m; };
    const a1 = mk(0.75, 2.4, 0.12), a2 = mk(1.0, 3.0, 0.06); const N = 40, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pp[i * 3] = (Math.random() - 0.5) * 1.4; pp[i * 3 + 1] = Math.random() * 3; pp[i * 3 + 2] = (Math.random() - 0.5) * 1.4; }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); const pts = new T.Points(pg, new T.PointsMaterial({ color: 0xcfe8ff, size: 0.16, map: D.softDot(), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); g.add(pts);
    return { g, a1, a2, pts, pg, col: (c) => { a1.material.color.setHex(c); a2.material.color.setHex(c); pts.material.color.setHex(c); } }; }
  auraTick(dt, pos) { const A = this.aura; if (!A) return; A.g.position.copy(pos); const k = this.rel ? 1 : 0.45 + 0.35 * (this.ra / this.raMax); const t = this.t;
    A.a1.material.opacity = (this.rel ? 0.2 : 0.06) * k + Math.sin(t * 7) * 0.015; A.a2.material.opacity = (this.rel ? 0.12 : 0.03) * k; A.a1.rotation.y += dt * 2; A.a1.scale.set(1 + Math.sin(t * 9) * 0.05, 1, 1 + Math.cos(t * 8) * 0.05); A.pts.visible = this.rel || this.ra > this.raMax * 0.7;
    const a = A.pg.attributes.position.array; for (let i = 0; i < a.length; i += 3) { a[i + 1] += dt * (this.rel ? 2.4 : 1.2); if (a[i + 1] > 3) a[i + 1] = 0; } A.pg.attributes.position.needsUpdate = true; }
  groundsTick(dt) { const p = this.P.pos; for (const G of this.grounds) { const d = Math.hypot(p.x - G.x, p.z - G.z);
      if (!G.on && d < 170) { G.on = true; G.foes = G.kinds.map((k, i) => this.spawnHollow(G, k, i)); }
      else if (G.on && d > 240) { G.on = false; for (const f of G.foes) if (f) this.cbW.remove(f); G.foes = []; G.res = []; }
      if (G.on) G.res = G.res.filter(r => { r.t -= dt; if (r.t <= 0 && d > 26) { G.foes[r.i] = this.spawnHollow(G, G.kinds[r.i], r.i); return false; } return true; }); } }
  spawnHollow(G, kind, i) { const a = i / G.kinds.length * 6.28 + 0.4; const home = new T.Vector3(G.x + Math.cos(a) * 9, 0, G.z + Math.sin(a) * 9); const f = makeHollow(this.cbW, kind, home, G.lv, { gone: (x) => { const j = G.foes.indexOf(x); if (j >= 0) { G.foes[j] = null; G.res.push({ i: j, t: 25 }); } } }); this.cbW.add(f); return f; }
  // ---------------- per frame ----------------
  update(dt, inp) {
    this.t += dt;
    if (this.raceOpen) { this.P.lock = true; inp.move = { x: 0, y: 0 }; inp.pressed = {}; return; }
    if (this.b.race !== 'soulreaper') return;
    if (this.P.model && !this.wrapped.has(this.P.model)) this.wrap(this.P.model);
    const pr = { ...(inp.pressed || {}) }; const inp2 = { ...inp, pressed: pr, move: { ...inp.move } };
    if (this.relSeq && !this.cine) this.relTick(dt);
    this.cineLock = Math.max(0, this.cineLock - dt); this.trainCd = Math.max(0, this.trainCd - dt); for (const k in this.buffs) this.buffs[k] = Math.max(0, this.buffs[k] - dt);
    if (U.talkActive()) { for (let i = 0; i < 6; i++) if (pr['jutsu' + (i + 1)]) { U.talkPick(i); break; } inp.pressed = {}; inp.move = { x: 0, y: 0 }; inp2.pressed = {}; inp2.move = { x: 0, y: 0 };
      if (this.inRealm) { this.realmUpdate(dt, inp2, true); return; } this.P.lock = true; this.worldTick(dt); return; }
    if (this.inRealm && !this.RS) this.inRealm = false;
    if (this.inRealm) { this.realmUpdate(dt, inp2, false); inp.move = { x: 0, y: 0 }; inp.pressed = {}; this.P.lock = true; return; }
    F.fxScene(this.host.scene, this.host.camera); this.A = this.P; this.cb = this.cbW;
    const cam = this.host.camera; const camYaw = Math.atan2(cam.position.x - this.P.pos.x, cam.position.z - this.P.pos.z); this.camYaw = camYaw;
    if (this.cineLock > 0 && !this.relSeq) { this.ctl.t += dt; if (this.ctl.st === 'release' && this.ctl.t >= 2.2) this.ctl.set(''); }
    if (this.cineLock > 0 || this.dead) { this.P.lock = true; inp.move = { x: 0, y: 0 }; inp.pressed = {}; this.worldTick(dt); return; }
    this.ctl.update(dt, inp2, this.P, this.cbW, camYaw);
    if (this.ctl.busy || this.ctl.st === 'block') delete inp.pressed.jump;
    if (pr.interact && this.nearNpc) this.talkNpc();
    if (pr.realm) this.tryMeditate();
    this.worldTick(dt);
  }
  worldTick(dt) {
    const b = this.b; this.cbW.update(dt); const pz = Dt.pressure(b) * (this.rel ? 1.2 : 1);
    for (const f of [...this.cbW.foes]) { f.pressured = !f.dead && f.res * 2 < pz && Math.hypot(f.pos.x - this.P.pos.x, f.pos.z - this.P.pos.z) < 7; if (f.update) f.update(dt); }
    F.fxUpdate(dt); this.groundsTick(dt); this.regen(dt);
    this.secT -= dt; if (this.secT <= 0) { this.secT = 0.5; this.questTick(); }
    this.hud(); this.auraTick(dt, this.P.pos);
    if (this.npc) { const d = this.npcPos.distanceTo(this.P.pos); this.nearNpc = d < 4.2; if (d < 14) { const ty = Math.atan2(this.P.pos.x - this.npcPos.x, this.P.pos.z - this.npcPos.z); this.npc.root.rotation.y += Math.atan2(Math.sin(ty - this.npc.root.rotation.y), Math.cos(ty - this.npc.root.rotation.y)) * Math.min(1, dt * 4); } this.npc.animate(dt, { speed: 0, state: 'idle', t: 0, grounded: true }); }
    this.hint(this.nearNpc && !U.talkActive() ? 'E · talk to Instructor Hayame' : '');
  }
  regen(dt) { if (this.dead) return; this.hurtT += dt; const raR = this.rel ? -0.8 : 7; this.ra = Math.max(0, Math.min(this.raMax, this.ra + raR * dt)); if (this.rel && this.ra <= 0) { this.toggleShikai(true); this.toast('Out of reiatsu: Shikai sealed', 'warn'); }
    if (this.hurtT > 5) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.04 * dt); }
  late(dt) {
    if (this.inRealm) { this.realmLate(dt); return; }
    if (this.shakeA > 0) { const c = this.host.camera, k = this.shakeA * this.shakeA; c.position.x += (Math.random() - 0.5) * k; c.position.y += (Math.random() - 0.5) * k; this.shakeA = Math.max(0, this.shakeA - dt * 1.6); }
  }
  ui(a) { if (this.raceOpen) return true; if (U.talkActive()) { if (a === 'escape') U.talkClose(); return true; } if (this.inRealm) { if (a === 'escape' && !this.fight && !this.cine) this.leaveRealm(); return true; } return false; }
  hud() { const b = this.b; const slots = KIDO.map((k, i) => ({ icon: k.icon, key: '' + (i + 1), cd: this.ctl.cd(k.id), max: k.cd, lock: (b.rank | 0) < k.rank, label: k.name }));
    if (b.shikai) { const S = Dt.SHIKAI[this.zp.type]; S.kit.forEach((k, i) => slots.push({ icon: k.icon, key: '' + (i + 4), cd: this.ctl.cd(k.id), max: k.cd, off: !this.rel, shk: this.rel, col: hexs(S.col), label: k.name })); slots.push({ icon: '🗡', key: 'Y', cd: 0, max: 1, shk: this.rel, col: hexs(S.col), label: this.rel ? 'Seal' : 'Release Shikai' }); }
    slots.push({ icon: '⚡', key: 'F', cd: this.ctl.flashCd, max: 0.55, label: 'Flash Step' }, { icon: '🌀', key: 'V', cd: this.ctl.cd('flare'), max: 8, label: 'Reiatsu flare' });
    U.hudUpdate({ b, zp: this.zp, hp: this.hp, maxHp: this.maxHp, ra: this.ra, raMax: this.raMax, slots, quest: U.questHtml(b) + this.guide(), rel: this.rel }); }
  guide() { const q = this.b.quests; let tgt = null, nm = '';
    if (q.sr_entrance && !q.sr_entrance.done) { tgt = this.acad; nm = 'Academy'; }
    else if ((q.sr_first_hollow && !q.sr_first_hollow.done) || (q.sr_whisper && !q.sr_whisper.done && q.sr_whisper.step === 0) || (q.sr_shikai && !q.sr_shikai.done && q.sr_shikai.step === 1)) { let bd = 1e9; for (const G of this.grounds) { const d = Math.hypot(G.x - this.P.pos.x, G.z - this.P.pos.z); if (d < bd) { bd = d; tgt = G; } } nm = tgt && tgt.name; }
    if (!tgt || this.inRealm) return ''; const dx = tgt.x - this.P.pos.x, dz = tgt.z - this.P.pos.z, d = Math.hypot(dx, dz); if (d < 30) return '';
    const fwd = Math.atan2(-Math.sin(this.camYaw || 0), -Math.cos(this.camYaw || 0)); let rel = Math.atan2(dx, dz) - fwd; rel = Math.atan2(Math.sin(rel), Math.cos(rel)); const ar = ['⬆', '↖', '⬅', '↙', '⬇', '↘', '➡', '↗'][((Math.round(rel / (Math.PI / 4)) % 8) + 8) % 8];
    return `<div class="tr" style="margin-top:5px">${ar} ${nm} · ${Math.round(d)} m</div>`; }
  hint(t) { let e = document.getElementById('srHint'); if (!e) { e = D.h('div', { id: 'srHint', style: 'position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:31;color:#fff;font:700 14px system-ui;background:#0009;padding:6px 12px;border-radius:9px;pointer-events:none' }); document.body.append(e); } if (e.textContent !== t) e.textContent = t; e.style.display = t ? '' : 'none'; }
  // ---------------- the instructor ----------------
  talkNpc() { const b = this.b, q = b.quests, e = q.sr_entrance; this.talkWho = 'npc'; const C = '#9fd8ff', W = 'Instructor Hayame'; const close = { label: 'See you later.', fn: () => U.talkClose() };
    const avail = Dt.availableQuests(b).map(id => ({ label: `📜 Start / Restart: ${Dt.QUESTS[id].name}`, fn: () => { this.qRestart(id); U.talkClose(); } }));
    if (e && !e.done && e.step === 0) return U.talkOpen(W, C, "So you're the new student. A Soul Reaper's blade is only as good as the soul holding it. Before I let you near a real Hollow, show me the basics on the dummies.", [{ label: "I'm ready.", fn: () => { e.step = 1; e.n = 0; U.talkClose(); this.toast('📜 Academy exam: 4-hit combo · heavy · perfect block · Flash Step', 'good'); this.save(); } }, ...avail, close]);
    if (e && !e.done) { const got = e.got || {}; return U.talkOpen(W, C, `Light attack (J or click) four times in a row for a full combo. Heavy is K. Hold Q to block, and press it right as a strike lands for a perfect block: the blue sparring dummy swings back. Flash Step is F. Done so far: ${['combo', 'heavy', 'perfect', 'flash'].filter(k => got[k]).length}/4.`, [...avail, close]); }
    const nx = Dt.rankNeeds(b); const R = Dt.rankOf(b); const nxt = Dt.RANKS[(b.rank | 0) + 1];
    const tip = !b.flags.whisper ? 'Purify Hollows out in the Rukongai outskirts. Your Zanpakuto will speak when it is ready.' : !b.named ? 'Meditate (R) somewhere quiet. Talk to your Zanpakuto, train with it, earn its trust. Nobody can learn its name for you.' : !b.shikai ? 'It told you its name. Now it wants to know if you are worthy. Go and face it.' : 'Shikai. Well done. Master it: every Shikai hit teaches you more.';
    U.talkOpen(W, C, `${R.name}. ${tip}`, [...avail, close], nxt ? `Next rank: ${nxt.name} · ${nx.length ? nx.map(n => n.what + (n.need > 1 ? ` ${n.have}/${n.need}` : '')).join(' · ') : 'ready'}` : 'You have reached the top rank.'); }
  // ---------------- meditation / the Inner Realm ----------------
  tryMeditate() {
    const b = this.b; if (!b.flags.whisper) { this.toast('Your sword is silent. Purify Hollows; it will speak first.', 'warn'); return; }
    const danger = this.cbW.foes.some(f => !f.dead && !f.isDummy && Math.hypot(f.pos.x - this.P.pos.x, f.pos.z - this.P.pos.z) < 30);
    if (danger) { this.toast('Too dangerous to meditate here: Hollows nearby', 'warn'); return; } if (!this.P.grounded) return;
    this.cineLock = 1.7; this.ctl.set('kneel'); D.synth.tone('sine', 196, 196, 1.6, 0.1); F.ring(this.P.pos, 0xcfe8ff, 0.3, 5, 1.6); U.subtitle('', 'You close your eyes and listen to your blade…', '#cfe8ff', 1800);
    setTimeout(() => { F.flash('#ffffff', 900, 0.95); this.enterRealm(); }, 1500); }
  enterRealm() {
    if (this.inRealm) return; const b = this.b, zp = this.zp; this.ctl.set(''); this.cineLock = 0;
    if (!this.RS || this.RS.seed !== b.seed) { this.RS = buildRealm(zp, b.seed); this.RS.seed = b.seed; const R = this.RS;
      R.avatar = D.buildCharacter({ ...this.app.profile.appearance, village: this.app.profile.village, rogue: this.app.profile.rogue ? 1 : 0 }, { outline: false }); R.scene.add(R.avatar.root);
      R.A = { pos: new T.Vector3(0, 0, 12), yaw: Math.PI, vy: 0, grounded: true, lock: false, model: R.avatar, dashT: -1, dashX: 0, dashZ: 0, jumps: 0, speed: 0 };
      R.cbR = new Combat({ scene: R.scene, ground: (x, z) => R.floor(x, z), collide: (p) => { const d = Math.hypot(p.x, p.z); if (d > ARENA_R - 0.6) { p.x *= (ARENA_R - 0.6) / d; p.z *= (ARENA_R - 0.6) / d; } }, player: this.PL, hooks: this.hooksFor() });
      R.spirit = this.makeSpirit(R); R.C = { yaw: 0, pitch: 0.22, dist: 6.5 }; R.orbs = []; R.aura = this.makeAura(); R.scene.add(R.aura.g); }
    const R = this.RS; this.wrap(R.avatar); this.syncSword(R.avatar);
    R.A.pos.set(0, R.floor(0, 7), 7); R.A.yaw = Math.PI; R.C.yaw = 0; R.spirit.pos.set(0, 0, -3); R.spirit.yaw = 0; R.spirit.st = 'idle'; R.spirit.hidden = false; R.spirit.model.root.visible = true; R.spirit.model.root.scale.setScalar(1);
    this.inRealm = true; this.A = R.A; this.cb = R.cbR; this.aura.g.visible = false; R.aura.col(this.rel ? Dt.SHIKAI[zp.type].col : 0xcfe8ff);
    const rn = this.app.renderer; if (!this.origRender) { this.origRender = rn.render; const self = this; rn.render = function (s, c) { if (self.inRealm && s === self.host.scene) return self.origRender.call(this, self.RS.scene, self.RS.cam); return self.origRender.call(this, s, c); }; }
    F.fxScene(R.scene, R.cam); this.refreshOrbs(); D.synth.tone('sine', 110, 220, 2, 0.12);
    U.banner(b.named ? zp.name : 'Inner World', R.label, hexs(Dt.SHIKAI[zp.type].col), 3000);
    const q = b.quests.sr_meditate; if (q && !q.done && q.step === 0) { q.step = 1; this.save(); }
    setTimeout(() => { if (this.inRealm && !this.fight && !U.talkActive()) U.subtitle(this.b.named ? zp.name : '???', Tk.greeting(zp, b), hexs(Dt.SHIKAI[zp.type].col2), 4500); }, 1200);
  }
  leaveRealm(quiet) { if (!this.inRealm) return; this.endFight(true); this.endTraining(); this.listening = null; U.talkClose(); U.listenText(null); U.letterbox(false); U.bossBar(null); this.hint('');
    this.inRealm = false; this.A = this.P; this.cb = this.cbW; this.aura.g.visible = true; F.fxScene(this.host.scene, this.host.camera); this.syncSword(this.P.model); this.P.lock = false; if (!quiet) F.flash('#ffffff', 700, 0.9); this.save(); }
  makeSpirit(R) { const zp = this.zp; const f = new Foe(R.cbR, { kind: 'spirit', home: new T.Vector3(0, 0, -3), hp: 1000, radius: 0.8, res: 999, model: spiritModel(zp), name: zp.name }); f.isSpirit = true; f.noDie = true; f.onZero = () => {}; f.knockMul = 0.4; f.stunMul = 0.6; f.launchable = false; f.moveSpd = 0;
    f.update = (dt) => this.spiritTick(f, dt); f.stagger = (s) => { f.stunT = Math.max(f.stunT, s); }; R.cbR.add(f); return f; }
  refreshOrbs() { const R = this.RS, b = this.b; if (!R) return; Dt.memUnlocks(b); for (const o of R.orbs) R.scene.remove(o.g); R.orbs = [];
    b.mem.forEach((i) => { if (b.flags['mr' + i]) return; const g = memOrb(Dt.SHIKAI[this.zp.type].col2); const a = i * 2.1 + 0.6; g.position.set(Math.cos(a) * 15, 1.4, Math.sin(a) * 15); R.scene.add(g); R.orbs.push({ g, i }); }); }
  realmDash(A, inp, camYaw) { if (A.dashT > -0.25) return; const mx = inp.move.x, my = inp.move.y; const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw); let dx = fx * my + rx * mx, dz = fz * my + rz * mx; const l = Math.hypot(dx, dz);
    if (l < 0.05) { dx = Math.sin(A.yaw); dz = Math.cos(A.yaw); } else { dx /= l; dz /= l; } A.dashT = 0.22; A.dashX = dx; A.dashZ = dz; D.sfx.dodge(); }
  realmUpdate(dt, inp, talking) {
    const R = this.RS, A = R.A, C = R.C, b = this.b; const pr = inp.pressed || {};
    if (this.cine) { this.cineTick(dt); return; }
    const sens = inp.sens || 1; C.yaw -= (inp.look.x || 0) * 0.0042 * sens; C.pitch = Math.max(-0.2, Math.min(1.1, C.pitch + (inp.look.y || 0) * 0.0035 * sens)); if (inp.zoom) C.dist = Math.max(3, Math.min(14, C.dist + inp.zoom * (Math.abs(inp.zoom) > 5 ? 0.01 : 1)));
    const slow = R.cbR.slow > 0 ? 0.3 : 1; R.cbR.slow = Math.max(0, R.cbR.slow - dt); const hs = R.cbR.hitstop > 0; R.cbR.hitstop = Math.max(0, R.cbR.hitstop - dt); const ddt = hs ? dt * 0.1 : dt * slow;
    if (!talking && this.cineLock <= 0 && !this.dead) this.ctl.update(ddt, inp, A, R.cbR, C.yaw); else A.lock = true;
    const lock = A.lock || talking || this.cineLock > 0 || this.dead; const mx = lock ? 0 : inp.move.x, my = lock ? 0 : inp.move.y, ml = Math.min(1, Math.hypot(mx, my));
    const fx = -Math.sin(C.yaw), fz = -Math.cos(C.yaw), rx = Math.cos(C.yaw), rz = -Math.sin(C.yaw); let wx = fx * my + rx * mx, wz = fz * my + rz * mx; const wl = Math.hypot(wx, wz) || 1; wx /= wl; wz /= wl;
    A.dashT -= ddt; const sprint = inp.held && inp.held.dodge && A.dashT < 0; let vx = 0, vz = 0; const sp = (sprint ? 15 : 8.5) * ml;
    if (ml > 0.05) { vx = wx * sp; vz = wz * sp; const ty = Math.atan2(wx, wz); let d = ty - A.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); A.yaw += d * Math.min(1, ddt * 14); }
    if (A.dashT > 0) { vx = A.dashX * 28; vz = A.dashZ * 28; A.yaw = Math.atan2(A.dashX, A.dashZ); }
    if (!lock && pr.jump && A.jumps < 2) { A.vy = A.jumps ? 9.5 : 11; A.jumps++; A.grounded = false; D.sfx.jump && D.sfx.jump(); }
    A.vy -= 28 * ddt; A.pos.x += vx * ddt; A.pos.z += vz * ddt; A.pos.y += A.vy * ddt; this.collideA(A); const g = R.floor(A.pos.x, A.pos.z);
    if (A.pos.y <= g) { A.pos.y = g; A.vy = 0; if (!A.grounded) A.jumps = 0; A.grounded = true; } else if (A.pos.y > g + 0.3) A.grounded = false; A.speed = Math.hypot(vx, vz);
    A.model.root.position.copy(A.pos); A.model.root.rotation.y = A.yaw; A.model.animate(ddt, { speed: A.speed, state: A.dashT > 0 ? 'dodge' : 'idle', t: this.t, grounded: A.grounded });
    R.cbR.update(ddt); for (const f of [...R.cbR.foes]) if (f.update) f.update(ddt); F.fxUpdate(ddt); for (const fn of R.anim) fn(this.t, dt, A.pos);
    this.regen(dt); this.auraTick(dt, A.pos); this.auraTickR(); this.aura.g.position.copy(this.P.pos);
    if (this.fight) this.fightTick(ddt); if (this.training) this.trainTick(ddt); if (this.listening) this.listenTick(dt, inp);
    const near = Math.hypot(A.pos.x - R.spirit.pos.x, A.pos.z - R.spirit.pos.z) < 4.4; this.nearSpirit = near && !this.fight && !this.training && !this.listening;
    if (!talking && pr.interact && this.cineLock <= 0) { const orb = R.orbs.find(o => o.g.position.distanceTo(A.pos) < 3.4); if (orb) this.readMemory(orb); else if (this.nearSpirit) this.talkSpirit(); }
    if (!talking && pr.realm && !this.fight && !this.training && !this.listening) { this.leaveRealm(); return; }
    for (const o of R.orbs) { o.g.position.y = 1.4 + Math.sin(this.t * 2 + o.i) * 0.2; o.g.rotation.y += dt; }
    this.secT -= dt; if (this.secT <= 0) { this.secT = 0.5; this.questTick(); if (Dt.memUnlocks(b).length) { b.mem.sort(); this.refreshOrbs(); this.toast('✨ A hidden memory surfaced in this world', 'good'); this.save(); } }
    this.hud(); if (talking) this.hint(''); else if (this.nearSpirit) this.hint('E · talk to ' + (b.named ? this.zp.name : 'the spirit')); else if (R.orbs.some(o => o.g.position.distanceTo(A.pos) < 3.4)) this.hint('E · touch the memory'); else this.hint(this.fight || this.training || this.listening ? '' : 'R · leave the inner world');
  }
  auraTickR() { const A = this.RS.aura, W = this.aura; A.g.position.copy(this.RS.A.pos); A.a1.material.opacity = W.a1.material.opacity; A.a2.material.opacity = W.a2.material.opacity; A.pts.visible = W.pts.visible; A.a1.rotation.y = W.a1.rotation.y; }
  realmLate(dt) { const R = this.RS, A = R.A, C = R.C, cam = R.cam; if (this.cine) this.cineCam(dt);
    else { const tx = A.pos.x, ty = A.pos.y + 1.6, tz = A.pos.z, cp = Math.cos(C.pitch); cam.position.set(tx + Math.sin(C.yaw) * cp * C.dist, ty + Math.sin(C.pitch) * C.dist, tz + Math.cos(C.yaw) * cp * C.dist); const fl = R.floor(cam.position.x, cam.position.z) + 0.4; if (cam.position.y < fl) cam.position.y = fl; cam.lookAt(tx, ty + 0.3, tz);
      if (this.shakeA > 0) { const k = this.shakeA * this.shakeA; cam.position.x += (Math.random() - 0.5) * k; cam.position.y += (Math.random() - 0.5) * k; this.shakeA = Math.max(0, this.shakeA - dt * 1.6); } }
    if (cam.aspect !== innerWidth / innerHeight) { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); } }
  // ---------------- talking to the spirit ----------------
  spiritName() { return this.b.named ? `${this.zp.name}, ${this.zp.title}` : '??? (your Zanpakuto)'; }
  scol(k = 'col2') { return hexs(Dt.SHIKAI[this.zp.type][k]); }
  talkSpirit(msg) { if (!this.inRealm || this.fight || this.cine || this.training || this.listening) return;
    const b = this.b, zp = this.zp; this.talkWho = 'spirit'; const sp = this.RS.spirit; sp.st = 'talk'; sp.face(this.RS.A.pos.x, this.RS.A.pos.z, 1);
    const ch = []; const top = Tk.nextTopic(b), locked = Tk.lockedTopic(b);
    if (top) ch.push({ label: 'Listen to it', hint: '(it wants to ask you something)', fn: () => this.askTopic(top) });
    if (this.trainCd <= 0) ch.push({ label: 'Train together', hint: '(a short challenge)', fn: () => this.trainMenu() });
    if (Dt.canLearnName(b)) ch.push({ label: 'Ask its name', hint: '(be still and listen)', fn: () => { U.talkClose(); this.startListen(); } });
    if (Dt.canChallenge(b)) ch.push({ label: 'Accept its challenge', hint: '(fight it for Shikai)', fn: () => { U.talkClose(); this.startFight(false); } });
    if (Dt.canRematch(b)) ch.push({ label: 'Rematch', hint: '(it has grown stronger too)', fn: () => { U.talkClose(); this.startFight(true); } });
    ch.push({ label: 'Leave the inner world', fn: () => { U.talkClose(); this.leaveRealm(); } });
    const info = [`Trust ${b.trust}/100`]; if (!b.named) { const nn = Dt.nameNeeds(b); info.push(nn.length ? 'To hear its name: ' + nn.join(', ') : 'It is ready to tell you its name.'); } else if (!b.shikai && !Dt.canChallenge(b)) info.push('Its challenge: reach the 20th Seat with trust ' + Dt.NAME_TRUST);
    if (locked && !top) info.push(`It will say more at trust ${locked.at}.`); if (this.trainCd > 0) info.push(`Training again in ${Math.ceil(this.trainCd)} s`);
    U.talkOpen(this.spiritName(), this.scol(), msg || Tk.greeting(zp, b), ch, info.join(' · '));
  }
  askTopic(top) { const zp = this.zp, b = this.b, L = Tk.lines(zp.personality); const order = ['honest', 'bold', 'humble', 'defiant']; const r = Dt.rng(b.seed + top.at); order.sort(() => r() - 0.5);
    U.talkOpen(this.spiritName(), this.scol(), L.q[top.id], order.map(st => ({ label: top.choices[st], fn: () => { const res = Tk.answer(zp, b, top.id, st); if (!res) return this.talkSpirit(); const mem = Dt.memUnlocks(b); this.refreshOrbs();
        const q = b.quests.sr_meditate; if (q && !q.done) this.qDone('sr_meditate'); this.save();
        const d = res.delta; this.talkSpirit(`${res.line}  (trust ${d >= 0 ? '+' : ''}${d})${mem.length ? '  · A memory surfaced somewhere in this world.' : ''}`); D.synth.tone('sine', d >= 0 ? 660 : 220, d >= 0 ? 880 : 180, 0.25, 0.08); } }))); }
  readMemory(o) { const b = this.b; b.flags['mr' + o.i] = 1; this.RS.scene.remove(o.g); this.RS.orbs = this.RS.orbs.filter(x => x !== o); this.talkWho = 'mem'; F.burst(o.g.position, Dt.SHIKAI[this.zp.type].col2, 18, 4, 0.8, 0.3, -1); D.sfx.sparkle && D.sfx.sparkle(); Dt.addTrust(b, 2); this.save();
    U.talkOpen('Hidden memory ' + (o.i + 1) + ' / 3', '#e8d9a0', Tk.memoryText(this.zp, o.i), [{ label: 'Close', fn: () => U.talkClose() }], 'Trust +2'); }
  // ---------------- training sessions ----------------
  trainMenu() { U.talkOpen(this.spiritName(), this.scol(), 'Show me what you can do.', [
    { label: 'Deflect its strikes', hint: '(block, perfect block or dodge 6 strikes)', fn: () => { U.talkClose(); this.startTraining('deflect'); } },
    { label: 'Catch it', hint: '(land 3 hits in 25 s while it Flash Steps away)', fn: () => { U.talkClose(); this.startTraining('chase'); } },
    { label: 'Back', fn: () => this.talkSpirit() }]); }
  startTraining(kind) { const sp = this.RS.spirit; this.training = { kind, t: 0, n: 0, score: 0, miss: 0, next: 1.4 }; sp.st = 'idle'; sp.pos.set(0, 0, -4); U.subtitle(this.spiritName(), kind === 'deflect' ? 'Six strikes. Guard, parry or slip them.' : 'Catch me if you can.', this.scol(), 2800); }
  trainTick(dt) { const tr = this.training, R = this.RS, sp = R.spirit, A = R.A; tr.t += dt; const col = Dt.SHIKAI[this.zp.type].col;
    if (tr.kind === 'deflect') { tr.next -= dt; sp.face(A.pos.x, A.pos.z, 1); if (tr.n < 6 && tr.next <= 0) { tr.n++; tr.next = 1.5; sp.st = 'strike'; sp.t = 0; const from = new T.Vector3(sp.pos.x, sp.pos.y + 1.4, sp.pos.z); const v = new T.Vector3(A.pos.x, A.pos.y + 1, A.pos.z).sub(from).normalize().multiplyScalar(13);
        R.cbR.shoot({ pos: from, vel: v, team: 'foe', dmg: 2, r: 0.5, life: 2.5, mesh: F.crescent(col, 0.7), face: true, from: sp, knock: 1, col }); D.sfx.swing(); }
      if (tr.n >= 6 && tr.next < 0.2) this.endTraining(true); }
    else { if (tr.t > 25 || tr.score >= 3) return this.endTraining(true); sp.blinkT = (sp.blinkT ?? 1.6) - dt; if (sp.blinkT <= 0 || sp.blinkNow) { sp.blinkNow = false; sp.blinkT = 1.4 + Math.random() * 0.6; F.afterimage(sp.model, col, 0.4); const a = Math.random() * 6.28, d = 6 + Math.random() * 12; sp.pos.set(Math.cos(a) * d, 0, Math.sin(a) * d); F.ring(sp.pos, col, 0.3, 2, 0.3); D.synth.noise(0.1, 6000, 2000, 2, 0.1); } sp.face(A.pos.x, A.pos.z, 1); } }
  endTraining(done) { const tr = this.training; if (!tr) return; this.training = null; if (!done) return; const b = this.b; const ok = tr.kind === 'deflect' ? tr.score >= 5 : tr.score >= 3; this.trainCd = 45;
    const gain = ok ? Math.max(2, 7 - (b.trains | 0)) : 1; if (ok) b.trains = (b.trains | 0) + 1; Dt.addTrust(b, gain); Dt.addXp(b, ok ? 15 : 4); this.refreshOrbs(); this.save();
    const L = Tk.lines(this.zp.personality); this.RS.spirit.pos.set(0, 0, -3); this.talkSpirit(`${ok ? L.like[0] : L.dislike[0]}  (${tr.kind === 'deflect' ? `deflected ${tr.score}/6` : `caught ${tr.score}/3`} · trust +${gain})`); }
  // ---------------- discovering its name ----------------
  startListen() { this.listening = { k: 0, resets: 0 }; U.subtitle(this.spiritName(), Tk.lines(this.zp.personality).nameTest, this.scol(), 4000); }
  listenTick(dt, inp) { const L = this.listening, name = this.zp.name; const moving = Math.hypot(inp.move.x, inp.move.y) > 0.15 || Object.keys(inp.pressed || {}).some(k => /light|heavy|jump|dodge|throw/.test(k));
    if (moving && L.k > 0.05) { L.k = 0; L.resets++; U.subtitle('', 'The voice slips away… be still.', '#aaa', 1600); D.synth.noise(0.4, 400, 200, 1, 0.12); }
    L.k = Math.min(1, L.k + dt / 6); const rr = Dt.rng(Math.floor(this.t * 12)); let s = ''; for (let i = 0; i < name.length; i++) s += (i / name.length < L.k * 1.15 - 0.1) ? name[i] : '▒░▓'[Math.floor(rr() * 3)];
    U.listenText(s, L.k < 1 ? 'Be still. Listen.' : '', this.scol('col')); if (Math.random() < dt * 4) D.synth.noise(0.08, 3000, 1500, 3, 0.04 * (1 - L.k));
    if (L.k >= 1) { this.listening = null; this.b.named = true; Dt.addTrust(this.b, 5); this.save(); setTimeout(() => U.listenText(null), 1600); D.sfx.levelup && D.sfx.levelup(); F.flash(this.scol(), 800, 0.5);
      U.banner(this.zp.name, this.zp.title + ' · ' + this.zp.rarity, this.scol('col'), 4200); setTimeout(() => { if (this.inRealm) this.talkSpirit(Tk.lines(this.zp.personality).named); }, 2400); } }
  // ---------------- the spirit fight ----------------
  startFight(rematch) {
    const R = this.RS, b = this.b, zp = this.zp; const B = Bs.bossInit(zp, Dt.spiritLevel(b, rematch), rematch); this.fight = { B, rematch, t: 0, act: null }; const sp = R.spirit;
    sp.hp = sp.maxHp = B.maxHp; sp.pos.set(0, 0, -8); sp.st = 'idle'; sp.dead = false; sp.guardT = 0; sp.hidden = false; sp.model.root.visible = true; R.A.pos.set(0, 0, 9); R.A.yaw = Math.PI; R.C.yaw = 0; this.recalc(true); this.dead = false;
    F.flash(this.scol('col'), 500, 0.6); D.sfx.boss && D.sfx.boss(); U.banner(zp.name, rematch ? 'Rematch' : 'The trial of the blade', this.scol('col'), 2600);
    const q = b.quests.sr_challenge; if (q && !q.done && q.step === 0) q.step = 1; }
  endFight() { const f = this.fight; if (!f) return; this.fight = null; U.bossBar(null); const R = this.RS, sp = R.spirit; sp.hidden = false; sp.model.root.visible = true; sp.st = 'idle'; sp.pos.set(0, 0, -3); sp.model.root.scale.setScalar(1);
    for (const p of R.cbR.proj) R.scene.remove(p.mesh); R.cbR.proj = []; for (const x of R.cbR.fields) if (x.mesh) R.scene.remove(x.mesh); R.cbR.fields = []; R.scene.fog.color.set(R.fogC); }
  spiritDamaged(f, h, d) { const F_ = this.fight; if (!F_) { f.hp = f.maxHp; return; } const ev = Bs.bossDamage(F_.B, d); f.hp = Math.max(1, F_.B.hp); this.bossEvents(ev); }
  bossEvents(ev) { const F_ = this.fight; if (!F_) return; const zp = this.zp, S = Dt.SHIKAI[zp.type], R = this.RS, sp = R.spirit;
    for (const e of ev) {
      if (e.say) U.subtitle(zp.name, e.say, this.scol(), 3200);
      if (e.phase) { this.endAct(); sp.st = 'cast'; sp.t = 0; F.pillar(sp.pos, S.col, 1.6, 30, 1.8); F.ring(sp.pos, S.col, 0.5, 14, 0.8); F.flash(this.scol(), 500, 0.45); this.shake(0.5); D.sfx.boom(); sp.model.root.scale.setScalar(1 + (e.phase - 1) * 0.12);
        const A = R.A; const k = new T.Vector3(A.pos.x - sp.pos.x, 0, A.pos.z - sp.pos.z).normalize(); A.pos.addScaledVector(k, 3); this.collideA(A); R.scene.fog.color.lerp(new T.Color(S.col), 0.22); typeFx(zp.type, sp.pos, 3); U.banner('PHASE ' + e.phase, '', this.scol('col'), 1400); }
      if (e.atk) this.bossTele(e.atk, e.tele);
      if (e.exec) this.bossExec(e.exec);
      if (e.finishing) { this.endAct(); this.cineLock = 2.7; R.cbR.slow = 1.4; U.letterbox(true); sp.st = 'kneel'; this.ctl.set(''); F.sparks(new T.Vector3(sp.pos.x, sp.pos.y + 1.3, sp.pos.z), null, 0xffffff, 30); F.flash('#ffffff', 400, 0.7); this.shake(0.6); D.sfx.crit(); }
      if (e.finish) this.winFight();
      if (e.lost) this.loseFight();
    } }
  fightTick(dt) { const F_ = this.fight; const R = this.RS, sp = R.spirit, A = R.A, B = F_.B; F_.t += dt;
    const dist = Math.hypot(A.pos.x - sp.pos.x, A.pos.z - sp.pos.z); this.bossEvents(Bs.bossStep(B, dt, { dist, playerDead: this.dead }));
    if (!this.fight) return; sp.guardT = B.guardT; U.bossBar(`${this.zp.name}${F_.rematch ? ' · rematch' : ''}`, B.hp / B.maxHp, B.phase, this.scol('col'));
    if (B.st === 'idle') { const want = B.phase === 3 ? 3.2 : 4.5; const dx = A.pos.x - sp.pos.x, dz = A.pos.z - sp.pos.z; let mx = 0, mz = 0; if (dist > want + 0.6) { mx = dx / dist * 6.5; mz = dz / dist * 6.5; } else { mx = -dz / dist * 2.6; mz = dx / dist * 2.6; }
      sp.moveSpd = Math.hypot(mx, mz); sp.physics(dt, mx, mz); sp.face(A.pos.x, A.pos.z, dt * 8); sp.st = sp.guardT > 0 ? 'guard' : 'idle'; }
    else if (B.st === 'stagger') { sp.st = 'stagger'; sp.moveSpd = 0; sp.physics(dt); }
    else if (B.st === 'intro' || B.st === 'shift') { sp.moveSpd = 0; sp.physics(dt); sp.face(A.pos.x, A.pos.z, dt * 4); }
    else if (B.st === 'finish') { sp.st = 'kneel'; sp.moveSpd = 0; }
    F_.poise = Math.max(0, (F_.poise || 0) - dt); // light hits chip, heavy / counter / perfect block / Bakudo stagger it (then it has poise for a few seconds)
    if (sp.stunT >= 0.4 && F_.poise <= 0 && (B.st === 'tele' || B.st === 'idle' || B.st === 'exec')) { F_.poise = [2.5, 3.2, 4][B.phase - 1]; if (Bs.bossStagger(B, Math.min(1.4, sp.stunT + 0.3))) { this.endAct(); F.floater(new T.Vector3(sp.pos.x, sp.pos.y + 2.6, sp.pos.z), 'Staggered', 'perf'); } } sp.stunT = 0;
    if (F_.act) this.actTick(dt); }
  spiritTick(f, dt) { f.timers(dt); f.t += dt; if (!this.fight && !this.training) { f.moveSpd = 0; if (f.st !== 'talk' || !U.talkActive()) f.st = this.cine ? f.st : 'idle'; if (!this.cine) f.face(this.RS.A.pos.x, this.RS.A.pos.z, dt * 2); f.physics(dt); } else if (this.training) f.physics(dt); f.sync(dt); }
  bossTele(a, tele) { const R = this.RS, sp = R.spirit, A = R.A, col = Dt.SHIKAI[this.zp.type].col; const yaw = Math.atan2(A.pos.x - sp.pos.x, A.pos.z - sp.pos.z); sp.face(A.pos.x, A.pos.z, 1);
    const act = this.fight.act = { a, t: 0, yaw, at: A.pos.clone(), hits: 0, n: 0, tele };
    if (a === 'slash') { sp.st = 'wind'; sp.t = 0; F.vring(new T.Vector3(sp.pos.x, sp.pos.y + 1.4, sp.pos.z), 0xff4060, 1.2, tele); }
    else if (a === 'lunge') { sp.st = 'wind'; sp.t = 0; F.mark(sp.pos, 0, tele, 0xff3040, { yaw, w: 2.2, len: 15 }); }
    else if (a === 'beam') { sp.st = 'cast'; sp.t = 0; F.mark(sp.pos, 0, tele, 0xff3040, { yaw, w: 2.6, len: 26 }); }
    else if (a === 'nova') { sp.st = 'cast'; sp.t = 0; F.mark(sp.pos, 5.8, tele, 0xff3040); }
    else if (a === 'field') { sp.st = 'cast'; sp.t = 0; act.at.y = R.floor(act.at.x, act.at.z); F.mark(act.at, 3.8, tele, 0xff3040); }
    else if (a === 'volley') { sp.st = 'cast'; sp.t = 0; F.vring(new T.Vector3(sp.pos.x, sp.pos.y + 1.4, sp.pos.z), col, 1.2, tele); }
    else if (a === 'clones') { sp.st = 'cast'; sp.t = 0; act.ghosts = [-1, 1].map(s => { const g = F.afterimage(sp.model, col, tele + 1.2); const off = new T.Vector3(Math.cos(yaw) * 4 * s, 0, -Math.sin(yaw) * 4 * s); g.position.copy(off); return { g, off }; }); }
    else if (a === 'warp') { sp.st = 'cast'; sp.t = 0; F.afterimage(sp.model, col, 0.5); sp.hidden = true; sp.model.root.visible = false; const behind = A.pos.clone().add(new T.Vector3(-Math.sin(A.yaw) * 2.2, 0, -Math.cos(A.yaw) * 2.2)); act.at = behind; F.mark(behind, 1.6, tele, 0xff3040); }
    D.synth.tone('sawtooth', 160, 320, tele * 0.9, 0.05); }
  bossExec(a) { const act = this.fight && this.fight.act; if (!act) return; act.exec = true; act.t = 0; const R = this.RS, sp = R.spirit, A = R.A, zp = this.zp, S = Dt.SHIKAI[zp.type], col = S.col, B = this.fight.B; const dmg = B.dmg;
    const hitP = (mul, o = {}) => R.cbR.hit(this.PL, { dmg: dmg * mul, from: sp, knock: o.knock ?? 6, kind: o.kind || 'melee', col, unblockable: o.unblockable });
    if (a === 'volley') { sp.st = 'strike'; sp.t = 0; const n = [3, 5, 7][B.phase - 1]; const from = new T.Vector3(sp.pos.x, sp.pos.y + 1.5, sp.pos.z); D.sfx.swing();
      for (let i = 0; i < n; i++) { const yy = act.yaw + (i - (n - 1) / 2) * 0.16; const v = new T.Vector3(Math.sin(yy), 0, Math.cos(yy)).multiplyScalar(17); R.cbR.shoot({ pos: from, vel: v, team: 'foe', dmg: dmg * 0.7, r: 0.55, life: 2.2, mesh: zp.type === 'fire' || zp.type === 'water' ? F.crescent(col, 0.7) : F.orb(col, 0.32), face: true, from: sp, knock: 3, col, trail: (p) => { if (Math.random() < 0.4) F.burst(p.pos, S.col2, 1, 1, 0.3, 0.25, 0); } }); } }
    else if (a === 'nova') { sp.st = 'strike'; sp.t = 0; F.ring(sp.pos, col, 0.5, 6, 0.45); F.ring(sp.pos, S.col2, 0.3, 4.5, 0.5, 0.4); typeFx(zp.type, sp.pos, 3); this.shake(0.4); D.sfx.boom(); R.cbR.aoe(sp.pos, 5.8, () => hitP(1.5, { knock: 10, unblockable: true }), 'player'); }
    else if (a === 'beam') { sp.st = 'strike'; sp.t = 0; const from = new T.Vector3(sp.pos.x, sp.pos.y + 1.3, sp.pos.z); const dir = new T.Vector3(Math.sin(act.yaw), 0, Math.cos(act.yaw)); const to = from.clone().addScaledVector(dir, 26); F.beam(from, to, col, 0.9, 0.6, S.col2); this.shake(0.4); D.sfx.boom();
      const rel = new T.Vector3(A.pos.x - sp.pos.x, 0, A.pos.z - sp.pos.z); const along = rel.dot(dir); if (along > 0 && along < 26 && rel.addScaledVector(dir, -along).length() < 1.7) hitP(1.7, { knock: 9, unblockable: true, kind: 'beam' }); }
    else if (a === 'field') { const at = act.at; const disc = new T.Mesh(new T.CircleGeometry(3.8, 36), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.4, depthWrite: false, blending: T.AdditiveBlending })); disc.rotation.x = -Math.PI / 2; const p = at.clone(); p.y += 0.07; typeFx(zp.type, at, 2);
      R.cbR.field({ pos: p, r: 3.8, life: 2.4, every: 0.4, team: 'foe', mesh: disc, upd: (fl) => { disc.material.opacity = 0.4 * (1 - fl.t / fl.life) + 0.08; if (Math.random() < 0.3) typeFx(zp.type, new T.Vector3(p.x + (Math.random() - 0.5) * 5, p.y, p.z + (Math.random() - 0.5) * 5), 1); }, onTick: () => hitP(0.35, { knock: 1, unblockable: true, kind: 'field' }) }); }
    else if (a === 'warp') { sp.hidden = false; sp.model.root.visible = true; sp.pos.copy(act.at); sp.face(A.pos.x, A.pos.z, 1); F.ring(sp.pos, col, 0.3, 2.5, 0.3); sp.st = 'strike'; sp.t = 0; F.slash(new T.Vector3(sp.pos.x, sp.pos.y + 1.3, sp.pos.z), sp.yaw, col, 2.6, 0.3, 0.2, 3); D.sfx.swing(); if (Math.hypot(A.pos.x - sp.pos.x, A.pos.z - sp.pos.z) < 3) hitP(1.3); }
  }
  actTick(dt) { const F_ = this.fight, act = F_.act, R = this.RS, sp = R.spirit, A = R.A, B = F_.B, S = Dt.SHIKAI[this.zp.type], col = S.col; act.t += dt; const dmg = B.dmg;
    const hitP = (mul, o = {}) => R.cbR.hit(this.PL, { dmg: dmg * mul, from: sp, knock: o.knock ?? 5, kind: 'melee', col, unblockable: o.unblockable });
    const near = (r) => Math.hypot(A.pos.x - sp.pos.x, A.pos.z - sp.pos.z) < r && Math.abs(A.pos.y - sp.pos.y) < 2.2;
    if (!act.exec) { if (act.a === 'slash' || act.a === 'lunge') sp.face(A.pos.x, A.pos.z, dt * 3); if (act.ghosts) for (const g of act.ghosts) g.g.position.copy(g.off); return; }
    if (act.a === 'slash') { const d = Math.hypot(A.pos.x - sp.pos.x, A.pos.z - sp.pos.z); if (d > 2.2 && act.n === 0) { const k = Math.min(1, dt * 16 / d); sp.pos.x += (A.pos.x - sp.pos.x) * k * 0.9; sp.pos.z += (A.pos.z - sp.pos.z) * k * 0.9; sp.face(A.pos.x, A.pos.z, 1); }
      const times = [0.12, 0.42, 0.72]; while (act.n < 3 && act.t >= times[act.n]) { act.n++; sp.st = 'strike'; sp.t = 0; sp.face(A.pos.x, A.pos.z, 0.6); F.slash(new T.Vector3(sp.pos.x, sp.pos.y + 1.3, sp.pos.z), sp.yaw, col, 2.7, act.n % 2 ? 0.4 : -0.4, 0.18, 2.6); D.sfx.swing();
        if (near(3.1)) { const fr = (A.pos.x - sp.pos.x) * Math.sin(sp.yaw) + (A.pos.z - sp.pos.z) * Math.cos(sp.yaw); if (fr > 0) hitP(act.n === 3 ? 1.2 : 0.8); } } }
    else if (act.a === 'lunge') { if (act.t < 0.28) { const v = 15 / 0.28; sp.pos.x += Math.sin(act.yaw) * v * dt; sp.pos.z += Math.cos(act.yaw) * v * dt; R.cbR.collide(sp.pos); sp.st = 'dash'; if (Math.random() < 0.5) F.afterimage(sp.model, col, 0.25); if (!act.hits && near(2.2)) { act.hits = 1; hitP(1.4, { knock: 8 }); } } else sp.st = 'strike'; }
    else if (act.a === 'clones') { const times = [0.05, 0.35, 0.65]; while (act.n < 3 && act.t >= times[act.n]) { const src = act.n < 2 && act.ghosts ? act.ghosts[act.n].g.position.clone().add(new T.Vector3(sp.pos.x, 0, sp.pos.z)) : sp.pos.clone(); act.n++; const yaw = Math.atan2(A.pos.x - src.x, A.pos.z - src.z); const end = src.clone().add(new T.Vector3(Math.sin(yaw) * 10, 0, Math.cos(yaw) * 10));
        F.beam(new T.Vector3(src.x, sp.pos.y + 1.2, src.z), new T.Vector3(end.x, sp.pos.y + 1.2, end.z), col, 0.25, 0.25, S.col2); D.sfx.swing();
        const rel = new T.Vector3(A.pos.x - src.x, 0, A.pos.z - src.z); const dir = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); const al = rel.dot(dir); if (al > 0 && al < 10 && rel.addScaledVector(dir, -al).length() < 1.3) { const fake = { pos: new T.Vector3(src.x, sp.pos.y, src.z), yaw, isFoe: true, stagger: (s) => { sp.stunT = Math.max(sp.stunT, s * 0.7); } }; R.cbR.hit(this.PL, { dmg: dmg * 0.8, from: fake, knock: 5, kind: 'melee', col }); } }
      if (act.n >= 3) act.ghosts = null; }
    if (act.t > Bs.execTime(act.a) - 0.02) this.endAct(); }
  endAct() { const F_ = this.fight; if (!F_ || !F_.act) return; const sp = this.RS.spirit; if (F_.act.a === 'warp' && sp.hidden) { sp.hidden = false; sp.model.root.visible = true; } F_.act = null; }
  loseFight() { const F_ = this.fight; if (!F_) return; this.b.losses = (this.b.losses | 0) + 1; this.cineLock = 2.5; this.save(); U.banner('Defeated', 'No penalty. Train, and challenge it again.', '#ff6a6a', 3200);
    setTimeout(() => { this.endFight(); this.dead = false; this.recalc(true); if (this.RS) this.RS.A.pos.set(0, 0, 7); this.cineLock = 0; }, 2500); }
  winFight() { const F_ = this.fight; if (!F_) return; const b = this.b; b.wins = (b.wins | 0) + 1; U.bossBar(null);
    if (F_.rematch) { b.rematch = (b.rematch | 0) + 1; this.endFight(); U.letterbox(false); this.cineLock = 0; Dt.addXp(b, 250); U.banner('VICTORY', `${this.zp.name} acknowledges you again · rematch ${b.rematch}`, this.scol('col'), 3600); this.save(); return; }
    this.fight = null; this.startShikaiCine(); }
  // ---------------- the Shikai awakening (cinematic) ----------------
  startShikaiCine() { const R = this.RS; this.cine = { t: 0, step: 0 }; U.letterbox(true); this.cineLock = 99; const sp = R.spirit; sp.st = 'kneel'; this.ctl.set(''); R.A.yaw = Math.atan2(sp.pos.x - R.A.pos.x, sp.pos.z - R.A.pos.z); this.hint(''); }
  cineTick(dt) { const c = this.cine, R = this.RS, A = R.A, sp = R.spirit, zp = this.zp, S = Dt.SHIKAI[zp.type], col = S.col, col2 = S.col2, L = Tk.lines(zp.personality); c.t += dt; const t = c.t;
    sp.update(dt); for (const fn of R.anim) fn(this.t, dt, A.pos); F.fxUpdate(dt); this.auraTick(dt, A.pos); this.auraTickR(); A.model.root.position.copy(A.pos); A.model.root.rotation.y = A.yaw; A.model.animate(dt, { speed: 0, state: 'idle', t: this.t, grounded: true });
    const at = (k, fn) => { if (c.step === k) { c.step++; fn(); } };
    if (t > 0.3) at(0, () => U.subtitle(this.spiritName(), L.lose, hexs(col2), 4200));
    if (t > 2.4) at(1, () => { sp.st = 'kneel'; D.synth.tone('sine', 220, 660, 2.2, 0.12); });
    if (t > 2.4 && t < 4.2) { const k = (t - 2.4) / 1.8; sp.model.root.scale.setScalar(Math.max(0.02, 1 - k)); if (Math.random() < 0.7) { const p = sp.pos.clone().lerp(A.pos, Math.random()); p.y += 1 + Math.random(); F.burst(p, Math.random() < 0.5 ? col : col2, 3, 2, 0.6, 0.3, 0); } }
    if (t > 4.2) at(2, () => { sp.hidden = true; sp.model.root.visible = false; this.b.shikai = true; this.startRelease('shikai', null); this.cineLock = 99; });
    if (this.relSeq) this.relTick(dt);
    if (t > 6.0) at(3, () => { this.recalc(true); this.ctl.set(''); R.scene.fog.color.set(R.fogC); this.save(); });
    if (t > 6.4) at(4, () => U.banner('SHIKAI', `${zp.name} · ${zp.title}`, hexs(col), 4200));
    if (t > 6 && t < 10 && Math.random() < dt * 6) typeFx(zp.type, A.pos.clone().add(new T.Vector3((Math.random() - 0.5) * 4, 0, (Math.random() - 0.5) * 4)), 1);
    if (t > 9.2) at(5, () => U.subtitle('New abilities', S.kit.map((k, i) => `${k.icon} ${k.name} (${i + 4})`).join('   '), '#e8d9a0', 4200));
    if (t > 12.6) at(6, () => { this.cine = null; this.ctl.set(''); this.cineLock = 0; U.letterbox(false); this.qDone('sr_challenge'); const q = this.b.quests.sr_shikai; if (q && !q.done) q.step = 1; sp.model.root.scale.setScalar(1); this.leaveRealm(); this.rel = true; this.syncSword(this.P.model); this.aura.col(col); this.save(); setTimeout(() => this.toast('🗡 Shikai ready: abilities on 4 · 5 · 6, seal / release with Y', 'good'), 600); }); }
  cineCam(dt) { const c = this.cine, R = this.RS, A = R.A, cam = R.cam, t = c ? c.t : 0; const sp = R.spirit; let yaw, dist, h, look;
    if (t < 4.2) { yaw = A.yaw + 1.9 + t * 0.06; dist = 7.5; h = 2.2; look = A.pos.clone().lerp(sp.pos, 0.5).add(new T.Vector3(0, 1.2, 0)); }
    else if (t < 6) { yaw = A.yaw + 0.5; dist = 3.2; h = 0.9; look = A.pos.clone().add(new T.Vector3(0, 1.6, 0)); }
    else { const k = (t - 6) * 0.35; yaw = A.yaw + 0.5 + k; dist = 5.5 + Math.min(3, (t - 6) * 0.8); h = 1.6 + Math.min(2.5, (t - 6) * 0.5); look = A.pos.clone().add(new T.Vector3(0, 1.5, 0)); }
    cam.position.set(A.pos.x + Math.sin(yaw) * dist, A.pos.y + h, A.pos.z + Math.cos(yaw) * dist); cam.lookAt(look);
    if (this.shakeA > 0) { const k = this.shakeA * this.shakeA; cam.position.x += (Math.random() - 0.5) * k; cam.position.y += (Math.random() - 0.5) * k; this.shakeA = Math.max(0, this.shakeA - dt * 1.2); } }
}

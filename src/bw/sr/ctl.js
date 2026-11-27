// v1.121.0 the Soul Reaper's combat controller: a 4-hit light combo, heavy, launcher + short air combo + slam, block / perfect block +
// counter, dodge i-frames, Flash Step (Shunpo, reiatsu), Kido (Hado 31, Hado 4, Bakudo 4), Shikai abilities, the pressure flare.
// It drives an actor { pos, yaw, vy, grounded, lock } that the world walker (or the inner-realm walker) moves; it only moves it for lunges and steps.
import * as F from '../combat/fx.js';
import { SHIKAI, pressure } from './data.js';
let T, D;
export function ctlInit(t, d) { T = t; D = d; }
export const KIDO = [
  { id: 'k1', name: 'Hado #31 · Shakkaho', icon: '🔴', cost: 15, cd: 2.5, dmg: 30, rank: 0 },
  { id: 'k2', name: 'Bakudo #4 · Hainawa', icon: '🟡', cost: 18, cd: 7, dmg: 6, rank: 1 },
  { id: 'k3', name: 'Hado #4 · Byakurai', icon: '⚪', cost: 20, cd: 4, dmg: 26, rank: 3 },
];
const COMBO = [{ d: 0.34, hit: 0.11, dmg: 10, reach: 2.4, tilt: -0.25 }, { d: 0.34, hit: 0.11, dmg: 11, reach: 2.4, tilt: 0.3 }, { d: 0.38, hit: 0.14, dmg: 13, reach: 2.6, tilt: -1.2 }, { d: 0.56, hit: 0.2, dmg: 21, reach: 3.0, tilt: 0, spin: 1 }];
const BUSY = new Set(['atk', 'heavy', 'launch', 'air', 'slam', 'cast', 'counter', 'release', 'flash', 'kneel', 'hurt']);
export class Ctl {
  constructor(sr) { this.sr = sr; this.st = ''; this.t = 0; this.n = 0; this.combo = 0; this.comboT = 0; this.airN = 0; this.hitDone = false; this.cool = {}; this.flashCd = 0; this.dodgeT = 0; this.queue = null; this.lunge = 0; }
  get busy() { return BUSY.has(this.st); }
  set(st) { this.st = st; this.t = 0; this.hitDone = false; }
  cd(id) { return this.cool[id] || 0; }
  // the per-frame step (before the walker moves the actor)
  update(dt, inp, A, cb, camYaw) {
    const sr = this.sr, PL = sr.PL, pr = inp.pressed || {}, held = inp.held || {}; const b = sr.b;
    for (const k in this.cool) if (this.cool[k] > 0) this.cool[k] = Math.max(0, this.cool[k] - dt); this.flashCd = Math.max(0, this.flashCd - dt);
    this.t += dt; this.comboT = Math.max(0, this.comboT - dt); PL.counterT = Math.max(0, (PL.counterT || 0) - dt); PL.invulnT = Math.max(0, PL.invulnT - dt);
    if (PL.dead || sr.cineLock) { A.lock = true; PL.blocking = false; return; }
    if (this.st === 'hurt' && this.t > 0.32) this.set('');
    // dodge: always allowed (cancels attacks); the walker does the dash itself, we add the i-frames
    if (pr.dodge && this.dodgeT <= 0 && this.st !== 'kneel' && this.st !== 'release') { if (this.busy) this.set(''); A.lock = false; PL.invulnT = 0.32; this.dodgeT = 0.47; PL.blocking = false; sr.stat('dodge'); D.sfx.dodge(); if (sr.inRealm) sr.realmDash(A, inp, camYaw); }
    this.dodgeT -= dt;
    // Flash Step
    if (pr.throw && !this.busy && this.flashCd <= 0) this.flashStep(A, inp, cb, camYaw);
    // block (hold): pressing starts the perfect-block window
    const wantBlock = !!held.block && (!this.busy || this.st === 'hurt') && A.grounded;
    if (wantBlock && !PL.blocking) { PL.blockAt = cb.t; D.sfx.block && D.synth.tone('triangle', 500, 640, 0.05, 0.05); }
    PL.blocking = wantBlock; if (wantBlock && this.st !== 'block') this.set('block'); if (!wantBlock && this.st === 'block') this.set('');
    // attacks
    if (pr.light) { if (PL.counterT > 0 && A.grounded && !this.busy) this.startCounter(A, cb); else if (!A.grounded && this.st !== 'slam' && this.airN < 3 && (!this.busy || (this.st === 'air' && this.t > 0.18))) this.startAir(A, cb); else if (this.st === 'atk') this.queue = 'light'; else if (!this.busy && this.st !== 'block') this.startLight(A, cb); }
    if (pr.heavy) { if (!A.grounded && this.st !== 'slam') this.startSlam(A, cb); else if ((this.st === 'atk' && this.t > COMBO[this.n].hit && this.n < 3) || (!this.busy && this.comboT > 0 && this.combo > 0)) { this.set(''); this.startLaunch(A, cb); } else if (!this.busy && this.st !== 'block') this.startHeavy(A, cb); }
    for (let i = 0; i < 3; i++) if (pr['jutsu' + (i + 1)] && !this.busy) this.kido(i, A, cb, camYaw);
    if (sr.rel) for (let i = 0; i < 3; i++) if (pr['jutsu' + (i + 4)] && !this.busy) this.shikai(i, A, cb, camYaw);
    if (pr.formUp && !this.busy && A.grounded) sr.toggleShikai();
    if (pr.sage && !this.busy) this.flare(A, cb);
    this.tick(dt, A, cb);
    A.lock = this.busy || this.st === 'block';
    if (A.grounded) this.airN = 0;
  }
  face(A, cb, range = 4.5) { const t = cb.nearest(A.pos, range); if (t) A.yaw = Math.atan2(t.pos.x - A.pos.x, t.pos.z - A.pos.z); return t; }
  // v1.120.26t your Bleach-world clan (profile.bleach.clan, from the Bleach Clan Spin) boosts Soul Reaper damage here, and only here: its best melee/jutsu bonus
  mult() { const sr = this.sr, c = D.CLANS && D.CLANS[sr.b.clan], f = (c && c.world === 'bleach' && c.fx) || {}; return (1 + (sr.b.rank | 0) * 0.06) * (sr.rel ? 1.3 + (sr.b.mastery | 0) * 0.003 : 1) * Math.max(1, f.melee || 1, f.jutsu || 1); }
  col() { return this.sr.rel ? SHIKAI[this.sr.zp.type].col : 0xcfe8ff; }
  startLight(A, cb) { this.n = this.comboT > 0 ? (this.combo % 4) : 0; this.combo = this.n + 1; this.set('atk'); this.face(A, cb); D.sfx.swing(); this.lunge = 5; }
  startHeavy(A, cb) { this.set('heavy'); this.face(A, cb); this.combo = 0; }
  startLaunch(A, cb) { this.set('launch'); this.face(A, cb); D.sfx.swing(); }
  startAir(A, cb) { this.set('air'); this.airN++; this.face(A, cb, 5); D.sfx.swing(); }
  startSlam(A, cb) { this.set('slam'); A.vy = -26; D.synth.tone('sawtooth', 300, 80, 0.3, 0.1); }
  startCounter(A, cb) { this.set('counter'); this.face(A, cb, 5); PL_(this).counterT = 0; D.sfx.swing(); }
  tick(dt, A, cb) {
    const sr = this.sr; const fw = { x: Math.sin(A.yaw), z: Math.cos(A.yaw) };
    const chest = () => new T.Vector3(A.pos.x + fw.x * 0.9, A.pos.y + 1.15, A.pos.z + fw.z * 0.9);
    const meleeHit = (dmg, reach, cos, o = {}) => cb.arc(A.pos, A.yaw, reach, cos, (f) => { const r = cb.hit(f, { dmg: dmg * this.mult() * (o.crit ? 1.5 : 1), from: sr.PL, knock: o.knock ?? 2.5, launch: o.launch, suspend: o.suspend, stun: o.stun ?? 0.25, kind: 'melee', col: this.col(), crit: o.crit });
      if (r === 'hit' || r === 'clash') { sr.onMeleeHit(f, o); } });
    if (this.st === 'atk') { const c = COMBO[this.n];
      if (this.t < c.hit && this.lunge > 0) { const k = Math.min(1, this.lunge * dt); A.pos.x += fw.x * 6 * dt; A.pos.z += fw.z * 6 * dt; }
      if (!this.hitDone && this.t >= c.hit) { this.hitDone = true; F.slash(chest(), A.yaw, this.col(), c.reach * 0.85, c.tilt, 0.17, c.spin ? 5.5 : 2.4); const n = meleeHit(c.dmg, c.reach, c.spin ? -1 : 0.25, { knock: this.n === 3 ? 7 : 2, stun: this.n === 3 ? 0.5 : 0.25 }); if (n) sr.stat('combo' + (this.n + 1)); if (this.n === 3 && n) sr.stat('combo4'); }
      if (this.t >= c.d) { this.comboT = 0.42; if (this.queue === 'light') { this.queue = null; this.n = (this.n + 1) % 4; this.combo = this.n + 1; this.set('atk'); this.face(A, cb); D.sfx.swing(); } else { this.set(''); if (this.n === 3) { this.combo = 0; this.comboT = 0; } } } }
    else if (this.st === 'heavy') { if (this.t < 0.34) PL_(this).blocking = false;
      if (!this.hitDone && this.t >= 0.38) { this.hitDone = true; A.pos.x += fw.x * 0.8; A.pos.z += fw.z * 0.8; D.sfx.heavy(); F.slash(chest(), A.yaw, this.col(), 3.0, -1.5, 0.22, 2.6); F.ring(A.pos, this.col(), 0.4, 3, 0.3); sr.shake(0.25); const n = meleeHit(28, 3.1, 0.2, { knock: 8, stun: 0.7 }); if (n) sr.stat('heavy'); }
      if (this.t >= 0.66) this.set(''); }
    else if (this.st === 'launch') { if (!this.hitDone && this.t >= 0.12) { this.hitDone = true; F.slash(chest(), A.yaw, this.col(), 2.6, -1.57, 0.2, 2.2); const n = meleeHit(16, 2.6, 0.2, { launch: 12.5, knock: 0.5, stun: 0.8 }); if (n) { sr.stat('launch'); A.vy = 12.5; A.grounded = false; } }
      if (this.t >= 0.36) this.set(''); }
    else if (this.st === 'air') { if (A.vy < 1.5) A.vy = Math.max(A.vy, 1.2); if (!this.hitDone && this.t >= 0.08) { this.hitDone = true; F.slash(chest(), A.yaw, this.col(), 2.4, this.airN % 2 ? 0.4 : -0.4, 0.16); const n = meleeHit(12, 2.8, 0.1, { suspend: 3.4, knock: 0.3, stun: 0.6 }); if (n) { A.vy = 3.4; sr.stat('air'); } }
      if (this.t >= 0.3) this.set(''); }
    else if (this.st === 'slam') { A.vy = Math.min(A.vy, -26); if (A.grounded || this.t > 1.2) { D.sfx.boom(); F.ring(A.pos, this.col(), 0.5, 4.5, 0.4); F.burst(new T.Vector3(A.pos.x, A.pos.y + 0.2, A.pos.z), 0xd8d0c0, 16, 6, 0.5, 0.25); sr.shake(0.35); cb.aoe(A.pos, 3.4, (f) => { cb.hit(f, { dmg: 22 * this.mult(), from: sr.PL, knock: 7, stun: 0.6, kind: 'melee', col: this.col() }); }); this.set(''); } }
    else if (this.st === 'counter') { if (!this.hitDone && this.t >= 0.08) { this.hitDone = true; F.slash(chest(), A.yaw, 0xffffff, 3, 0, 0.22, 3.2); F.sparks(chest(), null, 0xffffff, 16); sr.shake(0.3); const n = meleeHit(34, 3.2, 0, { crit: true, knock: 9, stun: 1.0 }); if (n) sr.stat('counter'); }
      if (this.t >= 0.42) this.set(''); }
    else if (this.st === 'cast') { if (this.t >= (this.castT || 0.35)) this.set(''); }
    else if (this.st === 'flash') { if (this.t >= 0.12) this.set(''); }
    else if (this.st === 'release') { if (this.t >= 1.3) this.set(''); }
  }
  flashStep(A, inp, cb, camYaw) {
    const sr = this.sr; const cost = 12; if (!sr.spend(cost)) return; this.flashCd = 0.55;
    const mx = inp.move.x, my = inp.move.y; let dx, dz; const ml = Math.hypot(mx, my);
    const tgt = ml < 0.1 ? cb.nearest(A.pos, 16, A.yaw, 0.5) : null;
    F.afterimage(A.model, 0xcfe8ff, 0.4); F.burst(new T.Vector3(A.pos.x, A.pos.y + 1, A.pos.z), 0xcfe8ff, 8, 4, 0.3, 0.2, 0);
    if (tgt) { const ang = Math.atan2(A.pos.x - tgt.pos.x, A.pos.z - tgt.pos.z) + Math.PI + (Math.random() < 0.5 ? 0.9 : -0.9); const r = tgt.radius + 1.3; A.pos.x = tgt.pos.x + Math.sin(ang) * r; A.pos.z = tgt.pos.z + Math.cos(ang) * r; A.yaw = Math.atan2(tgt.pos.x - A.pos.x, tgt.pos.z - A.pos.z); }
    else { if (ml < 0.1) { dx = Math.sin(A.yaw); dz = Math.cos(A.yaw); } else { const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw); dx = fx * my + rx * mx; dz = fz * my + rz * mx; const l = Math.hypot(dx, dz); dx /= l; dz /= l; }
      for (let i = 0; i < 10; i++) { A.pos.x += dx * 1.0; A.pos.z += dz * 1.0; sr.collideA(A); } A.yaw = Math.atan2(dx, dz); }
    sr.snapA(A); PL_(this).invulnT = Math.max(PL_(this).invulnT, 0.2); this.set('flash'); F.ring(A.pos, 0xcfe8ff, 0.3, 2.2, 0.3); D.synth.noise(0.12, 7000, 2000, 2, 0.16); D.synth.tone('sine', 1600, 500, 0.1, 0.08); sr.stat('flash');
  }
  kido(i, A, cb, camYaw) {
    const sr = this.sr, K = KIDO[i]; if ((sr.b.rank | 0) < K.rank) { sr.toast(`${K.name} unlocks at ${['Academy Student', 'Unseated Officer', '', 'the 19th Seat'][K.rank] || 'a higher rank'}`); return; }
    if (this.cd(K.id) > 0) return; if (!sr.spend(K.cost)) return; this.cool[K.id] = K.cd; this.set('cast'); this.castT = 0.35;
    const t = this.face(A, cb, 24); const fw = new T.Vector3(Math.sin(A.yaw), 0, Math.cos(A.yaw)); const from = new T.Vector3(A.pos.x, A.pos.y + 1.25, A.pos.z).addScaledVector(fw, 0.7);
    const aim = t ? new T.Vector3(t.pos.x, t.pos.y + 1, t.pos.z).sub(from).normalize() : fw.clone(); const dm = this.mult() * 0.9;
    const tag = (f) => { sr.stat('kido'); return f; };
    if (K.id === 'k1') { D.sfx.fire(); cb.shoot({ pos: from, vel: aim.multiplyScalar(22), team: 'player', dmg: K.dmg * dm, r: 0.6, life: 1.6, mesh: F.orb(0xff3a1a, 0.42), from: sr.PL, kind: 'kido', col: 0xff5a2a, knock: 5,
      onHit: (f) => { cb.hit(f, { dmg: K.dmg * dm, from: sr.PL, knock: 6, stun: 0.4, kind: 'kido', col: 0xff5a2a }); tag(f); }, onEnd: (p) => { F.ring(p.pos, 0xff6a2a, 0.3, 3, 0.35, 0); F.burst(p.pos, 0xff8a3a, 14, 6, 0.45, 0.3); D.sfx.boom(); cb.aoe(p.pos, 2.4, (f) => { if (!p.hitSet.has(f)) cb.hit(f, { dmg: K.dmg * dm * 0.5, from: sr.PL, knock: 4, kind: 'kido', col: 0xff5a2a }); }); },
      trail: (p) => { if (Math.random() < 0.6) F.burst(p.pos, 0xff7a2a, 1, 1, 0.3, 0.3, 0); } }); sr.voice('Hado #31 · Shakkaho!'); }
    else if (K.id === 'k2') { D.synth.tone('square', 900, 600, 0.2, 0.06); cb.shoot({ pos: from, vel: aim.multiplyScalar(26), team: 'player', dmg: K.dmg, r: 0.7, life: 1.2, mesh: F.orb(0xffd84a, 0.25), from: sr.PL, home: t, kind: 'kido',
      onHit: (f) => { cb.hit(f, { dmg: K.dmg, from: sr.PL, knock: 0, kind: 'kido', col: 0xffd84a }); f.bindT = Math.max(f.bindT || 0, f.isSpirit ? 1.0 : 2.4); f.stunT = Math.max(f.stunT, f.isSpirit ? 0.8 : 2.2); F.vring(new T.Vector3(f.pos.x, f.pos.y + 1, f.pos.z), 0xffd84a, 1.1, 2.2); F.floater(new T.Vector3(f.pos.x, f.pos.y + 2.2, f.pos.z), 'Bound', 'blk'); tag(f); } }); sr.voice('Bakudo #4 · Hainawa!'); }
    else { const to = from.clone().addScaledVector(aim, 22); F.beam(from, to, 0xcfe8ff, 0.22, 0.3); F.bolt(from, to, 0xffffff, 0.2); D.synth.noise(0.25, 8000, 1500, 1, 0.3); D.synth.tone('square', 1800, 300, 0.2, 0.08);
      for (const f of cb.foes) { if (f.dead || f.hidden) continue; const rel = new T.Vector3(f.pos.x - from.x, f.pos.y + 1 - from.y, f.pos.z - from.z); const along = rel.dot(aim); if (along < 0 || along > 22) continue; const off = rel.addScaledVector(aim, -along).length(); if (off < f.radius + 0.7) { cb.hit(f, { dmg: K.dmg * dm, from: sr.PL, knock: 3, stun: 0.5, kind: 'kido', col: 0xcfe8ff, unblockable: true }); tag(f); } }
      sr.voice('Hado #4 · Byakurai!'); }
  }
  // Shikai abilities: kind-driven, coloured and flavoured by the type
  shikai(i, A, cb, camYaw) {
    const sr = this.sr, zp = sr.zp, S = SHIKAI[zp.type], K = S.kit[i]; if (this.cd(K.id) > 0) return; if (K.hpCost) { if (sr.hp <= sr.maxHp * K.hpCost + 1) return; sr.hp -= sr.maxHp * K.hpCost; } else if (!sr.spend(K.cost)) return;
    this.cool[K.id] = K.cd; this.set('cast'); this.castT = 0.3; const t = this.face(A, cb, 26); const fw = new T.Vector3(Math.sin(A.yaw), 0, Math.cos(A.yaw)); const from = new T.Vector3(A.pos.x, A.pos.y + 1.2, A.pos.z).addScaledVector(fw, 0.8);
    const aim = t ? new T.Vector3(t.pos.x, t.pos.y + 1, t.pos.z).sub(from).normalize() : fw.clone(); const dm = K.dmg * this.mult() * (1 + (sr.b.mastery | 0) * 0.004); const col = S.col, col2 = S.col2;
    const fxHit = (f, mul = 1) => { sr.lastShikaiHit = f; const r = cb.hit(f, { dmg: dm * mul, from: sr.PL, knock: K.pull ? -3 : 4, stun: 0.5, kind: 'shikai', col }); if (r === 'hit') { sr.onShikaiHit(f, K); if (K.slow) f.slowT = Math.max(f.slowT, K.slow); if (K.freeze) { f.freezeT = Math.max(f.freezeT, f.isSpirit ? 0.6 : K.freeze); F.burst(new T.Vector3(f.pos.x, f.pos.y + 1, f.pos.z), 0xeafcff, 10, 3, 0.6, 0.25, 0); } if (K.confuse) f.confuseT = Math.max(f.confuseT, f.isSpirit ? 0.8 : K.confuse); if (K.drain) sr.heal(dm * mul * K.drain); } return r; };
    const flavor = (pos, n = 1) => typeFx(zp.type, pos, n);
    sr.voice(K.name + '!', true); D.synth.tone('sawtooth', 200, 600, 0.25, 0.08); D.synth.noise(0.35, 1500, 400, 1, 0.25);
    switch (K.kind) {
      case 'proj': { const mesh = zp.type === 'fire' || zp.type === 'water' ? F.crescent(col, 1.0) : F.orb(col, 0.45); cb.shoot({ pos: from, vel: aim.multiplyScalar(26), team: 'player', dmg: dm, r: 0.9, life: 1.4, mesh, face: true, pierce: zp.type !== 'blood', from: sr.PL, kind: 'shikai', col,
          onHit: (f) => { fxHit(f); flavor(f.pos, 1); }, trail: (p) => { if (Math.random() < 0.7) F.burst(p.pos, Math.random() < 0.5 ? col : col2, 1, 1, 0.35, 0.35, 0); } }); break; }
      case 'nova': { F.ring(A.pos, col, 0.6, K.r, 0.5); F.ring(A.pos, col2, 0.3, K.r * 0.8, 0.6, 0.3); flavor(A.pos, 3); sr.shake(0.35); cb.aoe(A.pos, K.r, (f) => { fxHit(f); if (K.pull) { f.knock.set(A.pos.x - f.pos.x, 0, A.pos.z - f.pos.z).multiplyScalar(1.4); } }); D.sfx.boom(); break; }
      case 'beam': { const to = from.clone().addScaledVector(aim, K.r); F.beam(from, to, col, 0.7, 0.55, col2); flavor(to, 2); sr.shake(0.4); D.sfx.boom();
        for (const f of cb.foes) { if (f.dead || f.hidden) continue; const rel = new T.Vector3(f.pos.x - from.x, f.pos.y + 1 - from.y, f.pos.z - from.z); const along = rel.dot(aim); if (along < 0 || along > K.r) continue; if (rel.addScaledVector(aim, -along).length() < f.radius + 1.2) fxHit(f); } break; }
      case 'field': { const at = t ? t.pos.clone() : A.pos.clone().addScaledVector(fw, 5); at.y = sr.groundAt(at.x, at.z); const disc = new T.Mesh(new T.CircleGeometry(K.r, 40), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending })); disc.rotation.x = -Math.PI / 2; at.y += 0.08;
        F.ring(at, col2, 0.5, K.r, 0.5); cb.field({ pos: at, r: K.r, life: 4, every: 0.5, team: 'player', mesh: disc, upd: (fl) => { disc.material.opacity = 0.35 * (1 - fl.t / fl.life) + 0.1; if (Math.random() < 0.5) flavor(new T.Vector3(at.x + (Math.random() - 0.5) * K.r * 1.6, at.y + 0.3, at.z + (Math.random() - 0.5) * K.r * 1.6), 1); },
          onTick: (f) => { fxHit(f, 1); if (K.pull) f.knock.set(at.x - f.pos.x, 0, at.z - f.pos.z).multiplyScalar(0.8); } }); break; }
      case 'dash': { const steps = 12; let hitS = new Set(); F.afterimage(A.model, col, 0.5); for (let k = 0; k < steps; k++) { A.pos.x += fw.x * K.r / steps; A.pos.z += fw.z * K.r / steps; sr.collideA(A); cb.arc(A.pos, A.yaw, 2.2, -1, (f) => { if (!hitS.has(f)) { hitS.add(f); fxHit(f); flavor(f.pos, 1); } }); if (k % 3 === 0) F.burst(new T.Vector3(A.pos.x, A.pos.y + 1, A.pos.z), col, 3, 2, 0.4, 0.3, 0); }
        sr.snapA(A); PL_(this).invulnT = 0.35; F.slash(new T.Vector3(A.pos.x, A.pos.y + 1.1, A.pos.z), A.yaw, col, 3, 0, 0.25, 6); if (zp.type === 'lightning') F.bolt(from, new T.Vector3(A.pos.x, A.pos.y + 1.2, A.pos.z), 0xffffff, 0.3); break; }
      case 'warp': { const tg = t || cb.nearest(A.pos, K.r); F.afterimage(A.model, col, 0.5); if (tg) { const ang = tg.yaw + Math.PI; A.pos.x = tg.pos.x + Math.sin(ang) * (tg.radius + 1.2); A.pos.z = tg.pos.z + Math.cos(ang) * (tg.radius + 1.2); A.yaw = Math.atan2(tg.pos.x - A.pos.x, tg.pos.z - A.pos.z); sr.snapA(A); fxHit(tg, 1); flavor(tg.pos, 2); F.slash(new T.Vector3(A.pos.x, A.pos.y + 1.1, A.pos.z), A.yaw, col, 2.6, 0.5, 0.2, 3); } else { A.pos.addScaledVector(fw, 8); sr.collideA(A); sr.snapA(A); } F.ring(A.pos, col, 0.3, 3, 0.35); break; }
      case 'clone': { for (let c = 0; c < 3; c++) { const a = A.yaw + (c - 1) * 0.9; setTimeout(() => { if (!sr.alive()) return; const p = new T.Vector3(A.pos.x + Math.sin(a) * 2, A.pos.y, A.pos.z + Math.cos(a) * 2); const ghost = F.afterimage(A.model, col, 0.6); ghost.position.set(p.x - A.pos.x, 0, p.z - A.pos.z);
          F.slash(new T.Vector3(p.x, p.y + 1.1, p.z), a, col, 2.4, (c - 1) * 0.5, 0.18, 3); cb.aoe(p, K.r * 0.5, (f) => fxHit(f, 0.6)); flavor(p, 1); D.sfx.swing(); }, c * 120); } break; }
      case 'buff': { sr.buff(K); F.pillar(A.pos, col, 1.2, 10, 0.9); F.vring(new T.Vector3(A.pos.x, A.pos.y + 0.3, A.pos.z), col, 1.4, 0.8); flavor(A.pos, 3); break; }
    }
  }
  flare(A, cb) { const sr = this.sr; if (this.cd('flare') > 0) return; if (!sr.spend(25)) return; this.cool.flare = 8; const pz = pressure(sr.b) * (sr.rel ? 1.2 : 1); const col = this.col();
    F.ring(A.pos, col, 0.5, 11, 0.7, 0.3); F.ring(A.pos, 0xffffff, 0.3, 8, 0.5, 1.2); F.vring(new T.Vector3(A.pos.x, A.pos.y + 1, A.pos.z), col, 2, 0.7); F.pillar(A.pos, col, 1.6, 8, 0.6); sr.shake(0.3); D.synth.tone('sine', 60, 40, 0.8, 0.3); D.synth.noise(0.8, 300, 2000, 1, 0.25);
    cb.aoe(A.pos, 11, (f) => { const weak = (f.res || 10) * 1.6 < pz; f.knock.set(f.pos.x - A.pos.x, 0, f.pos.z - A.pos.z).normalize().multiplyScalar(weak ? 12 : 4); if (weak) { f.stagger(1.6); F.floater(new T.Vector3(f.pos.x, f.pos.y + 2.2, f.pos.z), 'Overwhelmed', 'blk'); } });
    sr.voice('Reiatsu flare'); sr.stat('flare'); }
}
const PL_ = (c) => c.sr.PL;
export function typeFx(type, pos, n = 1) {
  const p = new T.Vector3(pos.x, pos.y + 1, pos.z); const S = SHIKAI[type];
  for (let i = 0; i < n; i++) {
    if (type === 'lightning') F.bolt(p.clone().add(new T.Vector3(0, 4, 0)), p.clone().add(new T.Vector3((Math.random() - 0.5) * 2, -1, (Math.random() - 0.5) * 2)), 0xffffff, 0.2);
    else if (type === 'ice') F.burst(p, 0xeafcff, 8, 4, 0.7, 0.3, 3);
    else if (type === 'fire') F.burst(p, Math.random() < 0.5 ? 0xff6a1f : 0xffd27a, 10, 5, 0.6, 0.35, -2);
    else if (type === 'water') F.ring(new T.Vector3(p.x, p.y - 1, p.z), 0xbfe8ff, 0.3, 2.5, 0.45);
    else if (type === 'gravity') F.burst(p, 0x8a6bff, 8, -3, 0.5, 0.3, 0);
    else if (type === 'shadow') F.burst(new T.Vector3(p.x, p.y - 0.8, p.z), 0x3a2a55, 10, 4, 0.6, 0.45, -4);
    else if (type === 'blood') F.burst(p, 0xd0102a, 10, 5, 0.5, 0.22, 10);
    else if (type === 'illusion') F.burst(p, Math.random() < 0.5 ? 0xff9be8 : 0xb8fff4, 9, 3, 0.9, 0.3, -0.5);
    else if (type === 'spatial') { F.ring(p, 0x6affd8, 0.2, 2, 0.3, 0); F.burst(p, 0x6affd8, 6, 6, 0.3, 0.2, 0); }
    else F.burst(p, S.col, 8, 5, 0.5, 0.3, 2);
  }
}

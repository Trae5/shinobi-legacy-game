// v1.121.0 Bleach combat core: the player's combat body, foes (Hollows, dummies, the spirit), hits (block, perfect block, i-frames,
// knockback, launch, stagger), projectiles and AoE. No DOM except floaters via fx. The world and the inner realm each run their own Combat.
import * as F from './fx.js';
let T, D;
export function coreInit(t, d) { T = t; D = d; }
export const PERFECT_WIN = 0.2; // seconds after pressing block in which a hit counts as a perfect block
const tmp = () => new T.Vector3();
export class Combat {
  constructor(o) { this.scene = o.scene; this.ground = o.ground; this.collide = o.collide || (() => false); this.foes = []; this.proj = []; this.fields = []; this.pl = o.player; this.hooks = o.hooks || {}; this.hitstop = 0; this.slow = 0; this.on = true; this.t = 0; }
  add(f) { this.foes.push(f); if (f.model) this.scene.add(f.model.root); return f; }
  remove(f) { const i = this.foes.indexOf(f); if (i >= 0) this.foes.splice(i, 1); if (f.model) this.scene.remove(f.model.root); }
  clear() { for (const f of [...this.foes]) this.remove(f); for (const p of this.proj) this.scene.remove(p.mesh); this.proj = []; for (const f of this.fields) if (f.mesh) this.scene.remove(f.mesh); this.fields = []; }
  nearest(pos, range, yaw = null, cos = -2, alive = true) { let best = null, bd = range; for (const f of this.foes) { if (alive && f.dead) continue; if (f.hidden) continue; const dx = f.pos.x - pos.x, dz = f.pos.z - pos.z, d = Math.hypot(dx, dz); if (d > bd) continue;
      if (yaw !== null && d > 0.5 && (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d < cos) continue; best = f; bd = d; } return best; }
  // hit any foe in an arc in front of pos/yaw
  arc(pos, yaw, reach, cosMin, fn) { let n = 0; for (const f of this.foes) { if (f.dead || f.hidden) continue; const dx = f.pos.x - pos.x, dz = f.pos.z - pos.z, d = Math.hypot(dx, dz); if (d > reach + f.radius) continue; if (Math.abs(f.pos.y - pos.y) > 2.6) continue;
      if (d > 0.6 && (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d < cosMin) continue; fn(f, d); n++; } return n; }
  aoe(pos, r, fn, who = 'foes') { let n = 0; const list = who === 'player' ? [this.pl] : this.foes; for (const f of list) { if (f.dead || f.hidden) continue; const d = Math.hypot(f.pos.x - pos.x, f.pos.z - pos.z); if (d < r + (f.radius || 0.45) && Math.abs(f.pos.y - pos.y) < 4) { fn(f, d); n++; } } return n; }
  // hit: { dmg, from (fighter), knock, launch, stun, kind, unblockable, col, crit }
  hit(tg, h) {
    if (!tg || tg.dead) return 'dead'; const at = tmp().set(tg.pos.x, tg.pos.y + 1.2 * (tg.scale || 1), tg.pos.z);
    if (tg.invulnT > 0) { F.floater(at, tg.isPlayer ? 'Evade' : 'Miss', 'miss'); if (tg.isPlayer && this.hooks.evade) this.hooks.evade(h); return 'evade'; }
    const front = h.from ? faces(tg, h.from) : true;
    if (tg.isPlayer && tg.blocking && front && !h.unblockable) {
      if (this.t - tg.blockAt < PERFECT_WIN) { // PERFECT BLOCK: no damage, the attacker staggers, a counter window opens
        F.sparks(at, null, 0xffffff, 22); F.ring(tg.pos, 0xbfe8ff, 0.4, 4, 0.35, 1.1); F.floater(at, 'PERFECT', 'perf'); D.sfx.block(); D.sfx.crit && D.synth.tone('triangle', 1800, 2400, 0.12, 0.12);
        if (h.from && !h.from.isPlayer) h.from.stagger(1.1); tg.counterT = 0.9; this.slow = Math.max(this.slow, 0.22); if (this.hooks.perfect) this.hooks.perfect(h); return 'perfect'; }
      const d = Math.max(1, h.dmg * 0.18); tg.hp -= d; F.sparks(at, null, 0xffe08a, 10); D.sfx.block(); F.floater(at, Math.round(d) + '', 'blk');
      if (h.from) { const k = tmp().set(tg.pos.x - h.from.pos.x, 0, tg.pos.z - h.from.pos.z).normalize(); tg.pos.addScaledVector(k, Math.min(0.6, (h.knock || 2) * 0.08)); }
      if (this.hooks.blocked) this.hooks.blocked(h); this.after(tg, h); return 'block';
    }
    if (!tg.isPlayer && tg.guardT > 0 && front && !h.unblockable && h.kind !== 'shikai') { // the spirit guards: blade-on-blade clash
      const d = Math.max(1, h.dmg * 0.25); tg.hp -= d; F.sparks(at, null, 0xfff2a0, 18); D.sfx.block(); F.floater(at, 'Clash', 'blk'); this.hitstop = Math.max(this.hitstop, 0.05); this.after(tg, h); return 'clash'; }
    let dmg = h.dmg * (tg.dmgTaken || 1); if (tg.armor) dmg *= 1 - tg.armor; dmg = Math.max(1, Math.round(dmg)); tg.hp -= dmg; tg.lastHit = this.t;
    F.burst(at, h.col || 0xffffff, h.crit ? 14 : 7, 5, 0.35, 0.18); if (h.kind === 'melee') F.sparks(at, h.from ? dirOf(h.from, tg) : null, h.col || 0xfff2a0, h.crit ? 14 : 7);
    h.crit ? D.sfx.crit() : D.sfx.hit();
    F.floater(at, dmg + (h.crit ? '!' : ''), tg.isPlayer ? 'hurt' : h.crit ? 'crit' : h.kind === 'shikai' ? 'shk' : '');
    if (h.from && h.knock) { const k = tmp().set(tg.pos.x - h.from.pos.x, 0, tg.pos.z - h.from.pos.z); if (k.lengthSq() < 1e-4) k.set(Math.sin(h.from.yaw), 0, Math.cos(h.from.yaw)); k.normalize(); tg.knock.addScaledVector(k, h.knock * (tg.knockMul ?? 1)); }
    if (h.launch && (tg.launchable ?? true)) { tg.vy = h.launch; tg.grounded = false; tg.airT = 1.2; }
    if (h.suspend && !tg.grounded) { tg.vy = Math.max(tg.vy, h.suspend); tg.airT = Math.max(tg.airT || 0, 0.6); }
    if (h.stun) tg.stunT = Math.max(tg.stunT || 0, h.stun * (tg.stunMul ?? 1));
    if (tg.onHurt) tg.onHurt(h, dmg);
    if (h.from && h.from.isPlayer) this.hitstop = Math.max(this.hitstop, h.crit ? 0.08 : 0.04);
    if (tg.isPlayer && this.hooks.hurt) this.hooks.hurt(h, dmg);
    if (!tg.isPlayer && this.hooks.dealt) this.hooks.dealt(tg, h, dmg);
    this.after(tg, h); return 'hit';
  }
  after(tg, h) { if (tg.hp <= 0 && !tg.dead) { if (tg.noDie) { tg.hp = 1; if (tg.onZero) tg.onZero(h); return; } tg.hp = 0; tg.dead = true; if (tg.onDeath) tg.onDeath(h); if (!tg.isPlayer && this.hooks.killed) this.hooks.killed(tg, h); } }
  // projectiles: { pos, vel, team ('player'|'foe'), dmg, r, life, mesh, from, pierce, onHit(f), hitOpts, grav }
  shoot(o) { const p = { hitSet: new Set(), r: 0.6, life: 2, grav: 0, ...o }; p.pos = o.pos.clone(); if (p.mesh) { p.mesh.position.copy(p.pos); this.scene.add(p.mesh); } this.proj.push(p); return p; }
  // persistent ground fields: { pos, r, life, tick, every, team, onTick(f), mesh }
  field(o) { const f = { t: 0, acc: 0, every: 0.5, ...o }; if (f.mesh) { f.mesh.position.copy(f.pos); this.scene.add(f.mesh); } this.fields.push(f); return f; }
  update(dt) {
    this.t += dt;
    for (let i = this.proj.length - 1; i >= 0; i--) { const p = this.proj[i]; p.life -= dt; if (p.home && !p.home.dead) { const v = tmp().set(p.home.pos.x - p.pos.x, p.home.pos.y + 1 - p.pos.y, p.home.pos.z - p.pos.z).normalize().multiplyScalar(p.vel.length()); p.vel.lerp(v, Math.min(1, dt * (p.homeK || 2.5))); }
      p.vel.y -= p.grav * dt; p.pos.addScaledVector(p.vel, dt); if (p.mesh) { p.mesh.position.copy(p.pos); if (p.spin) p.mesh.rotation.y += p.spin * dt; if (p.face) p.mesh.lookAt(tmp().copy(p.pos).add(p.vel)); }
      if (p.trail) p.trail(p, dt);
      let done = p.life <= 0 || p.pos.y < this.ground(p.pos.x, p.pos.z) - 0.2;
      if (!done) { const list = p.team === 'player' ? this.foes : [this.pl];
        for (const f of list) { if (f.dead || f.hidden || p.hitSet.has(f)) continue; const s = f.scale || 1; const dx = f.pos.x - p.pos.x, dz = f.pos.z - p.pos.z, dy = f.pos.y + 1 * s - p.pos.y;
          if (dx * dx + dz * dz < (p.r + f.radius) ** 2 && Math.abs(dy) < 1.4 * s + p.r) { p.hitSet.add(f); if (p.onHit) p.onHit(f, p); else this.hit(f, { dmg: p.dmg, from: p.from, knock: p.knock ?? 3, stun: p.stun || 0, kind: p.kind || 'proj', col: p.col, unblockable: p.unblockable }); if (!p.pierce) { done = true; break; } } } }
      if (done) { if (p.onEnd) p.onEnd(p); if (p.mesh) this.scene.remove(p.mesh); this.proj.splice(i, 1); } }
    for (let i = this.fields.length - 1; i >= 0; i--) { const f = this.fields[i]; f.t += dt; f.acc += dt; if (f.upd) f.upd(f, dt);
      if (f.acc >= f.every) { f.acc = 0; this.aoe(f.pos, f.r, (g) => f.onTick(g), f.team === 'player' ? 'foes' : 'player'); }
      if (f.t >= f.life) { if (f.mesh) this.scene.remove(f.mesh); if (f.onEnd) f.onEnd(f); this.fields.splice(i, 1); } }
  }
}
const faces = (tg, from) => { const dx = from.pos.x - tg.pos.x, dz = from.pos.z - tg.pos.z, d = Math.hypot(dx, dz) || 1; return (dx * Math.sin(tg.yaw) + dz * Math.cos(tg.yaw)) / d > -0.1; };
const dirOf = (a, b) => new T.Vector3(b.pos.x - a.pos.x, 0, b.pos.z - a.pos.z).normalize();

// ---------------- foes ----------------
// a foe body: physics on the world's ground, knockback, launch/air time, stun/stagger, hit flash
export class Foe {
  constructor(cb, o) {
    this.cb = cb; this.kind = o.kind; this.def = o.def || {}; this.level = o.level || 1; this.home = o.home ? o.home.clone() : new T.Vector3(); this.pos = this.home.clone(); this.pos.y = cb.ground(this.pos.x, this.pos.z);
    this.yaw = Math.random() * 6.28; this.vy = 0; this.grounded = true; this.knock = new T.Vector3(); this.radius = o.radius || 0.6; this.scale = o.scale || 1;
    this.maxHp = this.hp = o.hp || 60; this.dmg = o.dmg || 8; this.speed = o.speed || 5; this.res = o.res || 10; this.st = 'idle'; this.t = 0; this.stunT = 0; this.airT = 0; this.invulnT = 0; this.cd = 1 + Math.random(); this.flashT = 0;
    this.model = o.model || null; this.name = o.name || ''; this.isFoe = true; this.slowT = 0; this.confuseT = 0; this.freezeT = 0; this.bindT = 0;
  }
  stagger(s) { this.stunT = Math.max(this.stunT, s * (this.stunMul ?? 1)); this.st = 'stagger'; this.t = 0; this.wind = null; if (this.onStagger) this.onStagger(); }
  onHurt() { this.flashT = 0.12; if (this.st === 'wind' && !this.superArmor) { this.st = 'hurt'; this.t = 0; this.wind = null; } else if (!this.superArmor && this.st !== 'stagger') { this.st = 'hurt'; this.t = 0; } }
  physics(dt, mx = 0, mz = 0) {
    const sm = (this.slowT > 0 ? 0.5 : 1) * (this.pressured ? 0.6 : 1) * (this.freezeT > 0 || this.bindT > 0 ? 0 : 1);
    this.pos.x += (mx * sm + this.knock.x) * dt; this.pos.z += (mz * sm + this.knock.z) * dt; this.knock.multiplyScalar(Math.max(0, 1 - dt * 6));
    this.cb.collide(this.pos, this.radius);
    const g = this.cb.ground(this.pos.x, this.pos.z); const grav = this.airT > 0 && this.vy < 0 ? 9 : 26; this.vy -= grav * dt; this.pos.y += this.vy * dt;
    if (this.pos.y <= g) { this.pos.y = g; if (!this.grounded && this.vy < -6 && this.onLand) this.onLand(); this.vy = 0; this.grounded = true; } else if (this.pos.y > g + 0.05) this.grounded = false;
    this.airT = Math.max(0, this.airT - dt);
  }
  timers(dt) { for (const k of ['stunT', 'invulnT', 'slowT', 'confuseT', 'freezeT', 'bindT', 'flashT', 'guardT']) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt); }
  face(x, z, k = 1) { const ty = Math.atan2(x - this.pos.x, z - this.pos.z); let d = ty - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, k); }
  sync(dt) { if (!this.model) return; const r = this.model.root; r.position.copy(this.pos); r.rotation.y = this.yaw; if (this.model.animate) this.model.animate(dt, this); if (this.model.flash) this.model.flash(this.flashT > 0); }
}

// Enemy AI: rogue ninja, training dummies, and the Rogue Jonin mini-boss.
import * as THREE from 'three';
import { Fighter } from './fighter.js';
import { buildCharacter } from './character.js';
import { applyHit, throwShuriken, spawnProjectile, sphereFx, aoe } from './combat.js';
import { toon, textSprite } from './gfx.js';
import { groundAt } from '../core/terrain.js';
import { sfx } from './audio.js';
import { bus } from '../core/events.js';
import { synth } from './audio.js';
import { softDot } from './gfx.js';
// v1.120.11 shared boss brain (src/game/bossAI.js → lazy site/bai.js): fetched the first time a boss-flagged enemy updates; until then the old AI runs
let BAI = null, baiAt = -1e9;
const bossy = (e) => !e.noBrain && !e.isDummy && !e.ckBody && !e.sbBeast && !e.tourney && !!(e.isBoss || e.ckBoss || e.rinBoss || e.celGuardian || e.eqBoss || e.bountyId || e.examDuel);
function brain() { if (!BAI && performance.now() - baiAt > 15000) { baiAt = performance.now(); import(new URL('bai.js' + new URL(import.meta.url).search, import.meta.url).href).then(m => { BAI = m.init({ THREE: { Vector3: THREE.Vector3, Group: THREE.Group, Mesh: THREE.Mesh, Sprite: THREE.Sprite, SpriteMaterial: THREE.SpriteMaterial, MeshBasicMaterial: THREE.MeshBasicMaterial, RingGeometry: THREE.RingGeometry, CircleGeometry: THREE.CircleGeometry, PlaneGeometry: THREE.PlaneGeometry, CylinderGeometry: THREE.CylinderGeometry, CanvasTexture: THREE.CanvasTexture, AdditiveBlending: THREE.AdditiveBlending, DoubleSide: THREE.DoubleSide }, applyHit, spawnProjectile, sphereFx, groundAt, sfx, synth, bus, softDot }); }).catch(er => console.warn('bai', er)); } return BAI; }

const HAIRS = ['#1b1b22', '#5a3a26', '#e9e9f0', '#c23b3b', '#3a3a50'];
const STYLES = ['spiky', 'short', 'swept', 'long', 'ponytail'];
const tmp = new THREE.Vector3();

export class Enemy extends Fighter {
  constructor(game, { kind, home, level = 1, outline }) {
    const isBoss = kind === 'boss', isDummy = kind === 'dummy';
    let model;
    if (isDummy) model = buildDummy();
    else model = buildCharacter({ body: Math.random() < 0.3 ? 'female' : 'male', hairstyle: isBoss ? 'long' : STYLES[(Math.random() * STYLES.length) | 0], hair: isBoss ? '#e9e9f0' : HAIRS[(Math.random() * HAIRS.length) | 0], eyes: isBoss ? '#c03030' : '#2b2b33', outfit: isBoss ? '#3a1a22' : '#2e3340', headband: 'forehead' }, { outline, npc: true, mask: !isBoss, cloak: isBoss ? '#1a1a22' : null, scale: isBoss ? 1.18 : 1 });
    const hp = isBoss ? 950 : isDummy ? 220 : 70 + level * 14;
    super(game, { model, maxHp: hp, team: 'enemy', radius: isBoss ? 0.6 : 0.45, name: isBoss ? 'Kurogane' : isDummy ? 'Training Dummy' : 'Rogue Ninja' });
    this.kind = kind; this.isBoss = isBoss; this.isDummy = isDummy; this.level = level;
    this.home = home.clone(); this.pos.copy(home); this.pos.y = groundAt(home.x, home.z);
    this.aggro = false; this.atkCD = 1 + Math.random(); this.throwCD = 2 + Math.random() * 2; this.dodgeCD = 0; this.strafe = Math.random() < 0.5 ? 1 : -1; this.wanderT = 0; this.wanderTo = home.clone();
    this.dmg = isBoss ? 17 : 8 + level * 1.5; this.speed = isBoss ? 6.2 : 5.2; this.comboN = 0; this.subUsed = 0; this.distracted = 0;
    this.yaw = Math.random() * 6.28;
    if (!isDummy) { this.tag = textSprite(isBoss ? 'Rogue Jonin · Kurogane' : `Rogue Ninja · Lv ${level}`, { color: isBoss ? '#ff6a6a' : '#ffb0a0', size: 30 }); this.tag.position.y = isBoss ? 2.75 : 2.3; model.root.add(this.tag); }
    if (isDummy) { this.tag = textSprite('Training Dummy', { color: '#ffe8b0', size: 30 }); this.tag.position.y = 2.2; model.root.add(this.tag); this.radius = 0.5; }
    // little HP bar above head
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.1), new THREE.MeshBasicMaterial({ color: 0x220000, depthTest: false, transparent: true }));
    const fg = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.1), new THREE.MeshBasicMaterial({ color: isDummy ? 0xffc040 : 0xff3a3a, depthTest: false, transparent: true }));
    fg.position.z = 0.001; bg.add(fg); bg.position.y = (this.tag ? this.tag.position.y : 2.2) - 0.32; bg.renderOrder = 10; fg.renderOrder = 11; model.root.add(bg); this.hpBar = { bg, fg };
  }
  onBlock() { return true; }
  onHurt(hit) {
    this.aggro = true;
    if (this.isDummy) { this.wobble = 1; this.game.onDummyHit(this); return; }
    if (this._bai && BAI && BAI.hurt(this, hit)) return; // v1.120.11 boss brain: flinch / poise-break stagger
    if (this.isBoss && this.state === 'attack' && Math.random() < 0.6) return; // super armor sometimes
    if (this.stunT <= 0) { this.setState('hurt'); }
  }
  onDeath() {
    if (this.isDummy) { this.hp = this.maxHp; bus.emit('dmg', { pos: new THREE.Vector3(this.pos.x, this.pos.y + 2, this.pos.z), text: 'Reset', kind: 'miss' }); return; }
    this.dead = true; this.setState('dead'); this.deadT = 0; this.game.onEnemyKilled(this);
  }
  target() {
    const g = this.game; if (this.distracted > 0 && g.decoy && g.decoy.until > g.time) return { pos: g.decoy.pos, decoy: true };
    return g.player;
  }
  update(dt) {
    this.t += dt; this.atkCD -= dt; this.throwCD -= dt; this.dodgeCD -= dt; this.stunT = Math.max(0, this.stunT - dt); this.distracted = Math.max(0, this.distracted - dt);
    this.invulnT = Math.max(0, this.invulnT - dt);
    const hpk = Math.max(0, this.hp / this.maxHp); this.hpBar.fg.scale.x = Math.max(0.001, hpk); this.hpBar.fg.position.x = -(1 - hpk) / 2;
    this.hpBar.bg.quaternion.copy(this.game.camera.quaternion); this.hpBar.bg.visible = !this.dead && (this.aggro || hpk < 1);
    if (this.dead) { this.deadT += dt; this.speedNow = 0; this.physics(dt, 0, 0); return; }
    if (this.isDummy) { this.updateDummy(dt); return; }
    let vx = 0, vz = 0;
    const pl = this.game.player; const tgt = this.target();
    const dx = tgt.pos.x - this.pos.x, dz = tgt.pos.z - this.pos.z, dist = Math.hypot(dx, dz);
    const plDist = this.distTo(pl);
    if (!this.aggro && !pl.dead && plDist < (this.isBoss ? 22 : 16)) { this.aggro = true; if (this.isBoss) this.game.bossIntro(this); }
    const homeD = Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z);
    if (this.aggro && (pl.dead || homeD > (this.isBoss ? 30 : 42))) { this.aggro = false; this.hp = this.maxHp; this.returning = true; }
    if (this.introT > 0) { this.introT -= dt; this.faceTo(pl.pos.x, pl.pos.z, dt * 5); this.setState('idle'); this.speedNow = 0; this.physics(dt, 0, 0); return; }
    if (this.stunT > 0) { if (this.state !== 'stunned') this.setState('stunned'); this.speedNow = 0; this.physics(dt, 0, 0); if (this.bound) this.game.fx.emit(tmp.set(this.pos.x, this.pos.y + 0.1, this.pos.z), { n: 1, color: 0x222233, speed: 0.3, life: 0.4, size: 0.6 }); return; }
    this.bound = false;
    if (this.state === 'stunned') this.setState('idle');
    if (bossy(this) && brain() && BAI.update(this, dt)) return; // v1.120.11 boss brain: combos, jutsu, dash strikes, stagger
    const s = this.state;
    if (s === 'hurt') { if (this.t > 0.32) this.setState('idle'); }
    else if (s === 'block') { this.blocking = true; this.faceTo(pl.pos.x, pl.pos.z, dt * 10); if (this.t > 0.7) { this.blocking = false; this.setState('idle'); } }
    else if (s === 'dodge') { const side = this.dodgeDir; vx = side.x * 13; vz = side.z * 13; if (this.t > 0.3) this.setState('idle'); }
    else if (s === 'windup') {
      this.faceTo(tgt.pos.x, tgt.pos.z, dt * 8);
      if (this.t > (this.isBoss ? 0.28 : 0.4)) { this.setState('attack'); }
      if (Math.random() < 0.3) this.game.fx.emit(tmp.set(this.pos.x, this.pos.y + 1.4, this.pos.z), { n: 1, color: 0xff3030, speed: 0.5, life: 0.3, size: 0.5 });
    } else if (s === 'attack') {
      if (this.t < 0.1) { const f = this.forward(); vx = f.x * 6; vz = f.z * 6; }
      if (!this.hitDone && this.t > 0.08) {
        this.hitDone = true; sfx.swing();
        if (tgt.decoy) { if (dist < 2.6) { this.distracted = 0; this.game.fx.smoke(tmp.set(tgt.pos.x, tgt.pos.y + 1, tgt.pos.z), 10); } }
        else if (plDist < 2.5 + (this.isBoss ? 0.4 : 0) + (pl.bodyR || 0) && this.inFront(pl, 0.2) && Math.abs(pl.pos.y - this.pos.y) < 1.8) applyHit(this.game, pl, { dmg: this.dmg * (this.comboN === 2 ? 1.5 : 1), from: this, knock: this.comboN === 2 ? 10 : 4, kind: 'melee' });
      }
      if (this.t > 0.3) {
        this.comboN++;
        if (this.isBoss && this.comboN < 3 && plDist < 3.5) this.setState('windup');
        else { this.comboN = 0; this.setState('recover'); this.atkCD = this.isBoss ? 0.6 + Math.random() * 0.6 : 1.1 + Math.random() * 1.2; }
      }
    } else if (s === 'recover') { if (this.t > 0.45) this.setState('idle'); }
    else if (s === 'throw') { if (this.t > 0.3) this.setState('idle'); }
    else if (s === 'cast') {
      this.faceTo(pl.pos.x, pl.pos.z, dt * 6);
      if (!this.hitDone && this.t > 0.5) { this.hitDone = true; this.bossFireball(); }
      if (this.t > 0.8) this.setState('idle');
    } else if (s === 'dead') { }
    else { // idle / run decision
      if (this.aggro && !pl.dead) {
        // react to player attacks
        if (plDist < 3.2 && (pl.state.startsWith('light') || pl.state === 'heavy') && pl.t < 0.08 && this.dodgeCD <= 0) {
          const r = Math.random();
          if (r < (this.isBoss ? 0.25 : 0.18)) { this.setState('block'); this.dodgeCD = 1.2; }
          else if (r < (this.isBoss ? 0.45 : 0.3)) { const f = this.forward(); this.dodgeDir = new THREE.Vector3(f.z * this.strafe, 0, -f.x * this.strafe); this.setState('dodge'); this.invulnT = 0.3; this.dodgeCD = 2; sfx.dodge(); }
        }
        if (this.isBoss && this.hp < this.maxHp * (this.subUsed === 0 ? 0.66 : 0.33) && this.subUsed < 2) { this.subUsed++; this.bossSubstitute(); }
        if (this.state === 'idle' || this.state === 'run') {
          this.faceTo(tgt.pos.x, tgt.pos.z, dt * 8);
          const range = (this.isBoss ? 2.4 : 2.0) + (tgt === pl ? pl.bodyR || 0 : 0); // v1.117.x a full beast's body is the target
          if (this.isBoss && this.throwCD <= 0 && dist > 6 && dist < 20 && Math.random() < 0.5) { this.setState('cast'); this.throwCD = 5; sfx.fire(); }
          else if (this.throwCD <= 0 && dist > 7 && dist < 22) { this.setState('throw'); this.throwCD = this.isBoss ? 3 : 3.5 + Math.random() * 2; this.throwStars(); }
          else if (dist > range) {
            const sp = this.speed * (this.inWater ? 0.6 : 1); const f = this.forward(); vx = f.x * sp; vz = f.z * sp; this.setState('run');
            if (dist < 6) { vx += f.z * this.strafe * 1.5; vz += -f.x * this.strafe * 1.5; }
          } else if (this.atkCD <= 0) { this.setState('windup'); }
          else { // circle strafe while waiting
            const f = this.forward(); vx = f.z * this.strafe * 2; vz = -f.x * this.strafe * 2; if (Math.random() < 0.01) this.strafe *= -1; this.setState('run');
          }
        }
      } else {
        // patrol / return home
        this.wanderT -= dt;
        if (this.wanderT <= 0) { this.wanderT = 3 + Math.random() * 4; this.wanderTo.set(this.home.x + (Math.random() - 0.5) * 10, 0, this.home.z + (Math.random() - 0.5) * 10); }
        const wx = this.wanderTo.x - this.pos.x, wz = this.wanderTo.z - this.pos.z, wd = Math.hypot(wx, wz);
        if (wd > 1) { this.faceTo(this.wanderTo.x, this.wanderTo.z, dt * 4); const f = this.forward(); const sp = this.returning ? 5 : 1.6; vx = f.x * sp; vz = f.z * sp; this.setState('run'); }
        else { this.setState('idle'); this.returning = false; }
        if (this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + dt * 15);
      }
    }
    this.blocking = this.state === 'block';
    this.speedNow = Math.hypot(vx, vz);
    // separation from other enemies
    for (const o of this.game.enemies) if (o !== this && !o.dead) { const ox = this.pos.x - o.pos.x, oz = this.pos.z - o.pos.z, od = Math.hypot(ox, oz); if (od < 1.1 && od > 0.01) { vx += ox / od * 2; vz += oz / od * 2; } }
    this.physics(dt, vx, vz);
  }
  throwStars() {
    const pl = this.game.player; const n = this.isBoss ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * 0.18; const dx = pl.pos.x - this.pos.x, dz = pl.pos.z - this.pos.z;
      const base = Math.atan2(dx, dz) + a; const dy = (pl.pos.y - this.pos.y) / Math.max(1, Math.hypot(dx, dz));
      const dir = new THREE.Vector3(Math.sin(base), dy, Math.cos(base)).normalize();
      throwShuriken(this.game, this, dir, { team: 'enemy', dmg: this.isBoss ? 9 : 6, speed: 20, color: 0x8a8f99 });
    }
  }
  bossFireball() {
    const pl = this.game.player; const dir = new THREE.Vector3(pl.pos.x - this.pos.x, (pl.pos.y - this.pos.y), pl.pos.z - this.pos.z).normalize();
    const mesh = sphereFx(0xb02a2a, 0.8); mesh.add(sphereFx(0xff9060, 0.5, 1));
    const g = this.game;
    spawnProjectile(g, { pos: new THREE.Vector3(this.pos.x, this.pos.y + 1.4, this.pos.z).addScaledVector(dir, 1), vel: dir.multiplyScalar(15), team: 'enemy', dmg: 0, radius: 0.9, life: 2, mesh, from: this,
      onHit: (pr) => { pr.life = 0; }, trail: (pr) => g.fx.fire(pr.pos, 2),
      onEnd: (pr) => { sfx.boom(); g.fx.fire(pr.pos, 40); g.shake(0.3); if (g.player.pos.distanceTo(pr.pos) < 4.2) applyHit(g, g.player, { dmg: 26, from: this, knock: 10, kind: 'jutsu' }); } });
  }
  bossSubstitute() {
    const pl = this.game.player; sfx.poof(); this.game.fx.smoke(tmp.set(this.pos.x, this.pos.y + 1, this.pos.z));
    const f = pl.forward(); this.pos.set(pl.pos.x - f.x * 2.5, 0, pl.pos.z - f.z * 2.5); this.pos.y = groundAt(this.pos.x, this.pos.z);
    this.game.fx.smoke(tmp.set(this.pos.x, this.pos.y + 1, this.pos.z), 14); this.faceTo(pl.pos.x, pl.pos.z, 1); this.setState('windup'); this.invulnT = 0.4;
    bus.emit('toast', { text: 'Kurogane: "Too slow."', kind: 'boss' });
  }
  updateDummy(dt) {
    this.wobble = Math.max(0, (this.wobble || 0) - dt * 2);
    this.model.body.rotation.z = Math.sin(this.t * 25) * 0.25 * this.wobble;
    this.knock.set(0, 0, 0); this.state = 'idle'; this.vy = 0;
    if (this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + dt * 8);
    this.pos.copy(this.home).y = groundAt(this.home.x, this.home.z); // v1.120.24n training logs are static: pulls, grabs, knockback and launchers never move them (Trae)
    this.model.root.position.copy(this.pos);
  }
  syncModel(dt) {
    if (this.isDummy) { this.updateDummy(0); const cd = this.game.camera.position.distanceTo(this.pos); this.tag.visible = cd > 4.5 && cd < 18; return; }
    const real = this.state, rt = this.t;
    if (real === 'windup') { this.state = 'heavy'; this.t = Math.min(0.28, rt); }
    else if (real === 'attack') { this.state = ['light1', 'light2', 'light3'][this.comboN % 3]; }
    else if (real === 'recover') { this.state = 'idle'; }
    super.syncModel(dt); this.state = real; this.t = rt;
    if (this.dead && this.deadT > 1.6) this.model.root.position.y -= (this.deadT - 1.6) * 1.5;
  }
}

function buildDummy() {
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const wood = toon(0xb07a45), straw = toon(0xe0c070), rope = toon(0x7a5a3a);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.8, 6), wood); post.position.y = 0.9; body.add(post);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.8, 8), straw); torso.position.y = 1.25; body.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), straw); head.position.y = 1.85; body.add(head);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 5), wood); arm.rotation.z = Math.PI / 2; arm.position.y = 1.45; body.add(arm);
  for (const y of [1.05, 1.45]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.03, 4, 12), rope); r.rotation.x = Math.PI / 2; r.position.y = y; body.add(r); }
  const target = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), toon(0xd03030)); target.position.set(0, 1.3, 0.3); body.add(target);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.4, 10), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.25 })); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; root.add(blob);
  return { root, body, parts: { blob }, animate() {} };
}

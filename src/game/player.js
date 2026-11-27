// Player controller: movement, combo, heavy, dodge, block, jump, throw, jutsu, pills.
import { wGate } from '../core/world.js';
import * as THREE from 'three';
import { Fighter } from './fighter.js';
import { buildCharacter } from './character.js';
import { derived, removeItem, invCount, jutsuStat, MOVE_CAP, DASH_CAP, onJutsu } from '../core/state.js';
import { JUTSU, CLANS } from '../core/data.js';
import { barSource } from '../core/clanBar.js';
import { JUTSU_FX, customFx } from './jutsu.js';
import { applyHit, throwShuriken } from './combat.js';
import { sfx } from './audio.js';
import { bus } from '../core/events.js';

const LIGHT_T = { light1: 0.3, light2: 0.3, light3: 0.45 };
const BUSY = new Set(['light1', 'light2', 'light3', 'heavy', 'dodge', 'cast', 'throw', 'hurt', 'stunned', 'dead']);
const tmp = new THREE.Vector3();

export class Player extends Fighter {
  constructor(game, profile, outline) {
    super(game, { model: buildCharacter({ ...profile.appearance, village: profile.village, rogue: profile.rogue ? 1 : 0, clanCol: (CLANS[profile.clan] || {}).color }, { outline }), team: 'player', name: profile.name });
    this.profile = profile; this.cool = {}; this.buffs = {}; this.combo = 0; this.comboTimer = 0; this.queued = null; this.jumps = 0;
    this.refreshStats(true);
  }
  refreshStats(fill) {
    const d = derived(this.profile); const r = this.maxHp ? this.hp / this.maxHp : 1;
    this.d = d; this.maxHp = d.maxHp; this.maxChakra = d.maxChakra; this.maxStamina = d.maxStamina; this.armor = d.armor;
    if (fill || this.chakra === undefined) { this.hp = this.maxHp; this.chakra = this.maxChakra; this.stamina = this.maxStamina; }
    else { this.hp = Math.min(this.maxHp, Math.max(1, r * this.maxHp)); this.chakra = Math.min(this.chakra, this.maxChakra); this.stamina = Math.min(this.stamina, this.maxStamina); }
  }
  onBlock(dmg) {
    this.stamina -= 8 + dmg * 0.6;
    if (this.stamina <= 0) { this.stamina = 0; this.blocking = false; this.setState('stunned'); this.stunT = 0.9; bus.emit('dmg', { pos: new THREE.Vector3(this.pos.x, this.pos.y + 2, this.pos.z), text: 'Guard Break', kind: 'hurt' }); return false; }
    return true;
  }
  onHurt() { sfx.hurt(); if (!['dodge', 'cast', 'heavy'].includes(this.state) && this.stunT <= 0) { this.setState('hurt'); } this.game.shake(0.2); }
  onDeath() { if (this.game.w2 && this.game.w2.revive(this)) return; this.dead = true; this.setState('dead'); bus.emit('playerDown'); }
  onLand() { this.jumps = 0; sfx.land(); this.game.fx.dust(tmp.set(this.pos.x, this.pos.y + 0.1, this.pos.z)); }

  tryJutsu(slot) { if (!wGate()) return; const fb = this.game.fb; if (fb && fb.on()) { if (slot === 0) return fb.pounceMove(); if (slot === 1) return fb.sigMove(); bus.emit('toast', { text: '🐉 Beast Mode: 1 Pounce · 2 ' + (fb.status().sigName || 'Signature'), kind: 'warn', quiet: true }); return; } const id = this.profile.jutsuSlots[slot]; if (!id) return bus.emit('toast', { text: `Slot ${slot + 1} is empty: equip a jutsu in Menu → Jutsu`, kind: 'warn', quiet: true }); return this.castId(id); } // v1.117.x beast moves on jutsu keys 1-2
  castId(id) {
    const j = JUTSU[id]; if (!j || !wGate(CLANS[j.clan] && CLANS[j.clan].world)) return; // v1.120.26t clan techniques only in their clan's world
    if (this.game.fb && this.game.fb.on()) { bus.emit('toast', { text: '🐉 Beast Mode: beast moves only', kind: 'warn', quiet: true }); return; } // v1.116b
    if (this.game.sus && this.game.sus.on()) { this.game.sus.lockSay(); return; } // v1.117.x Susanoo moves only
    if (BUSY.has(this.state) && this.state !== 'hurt') return;
    if (this.game.ck && JUTSU[id].ck && this.game.ck.toggle(id)) return; // v1.118 second press drops Infinity
    if ((this.cool[id] || 0) > 0) { bus.emit('toast', { text: `${j.name} is cooling down`, kind: 'warn', quiet: true }); return; }
    const js = jutsuStat(this.profile, id);
    if (this.game.powers) { const why = this.game.powers.cannotCast(id); if (why) { bus.emit('toast', { text: why, kind: 'warn' }); sfx.error(); return; } }
    if (j.stam) { if (this.stamina < js.cost) { bus.emit('toast', { text: 'Not enough stamina', kind: 'warn' }); sfx.error(); return; } this.stamina -= js.cost; } // v1.118 Toji abilities cost stamina
    else { if (this.chakra < js.cost) { bus.emit('toast', { text: 'Not enough chakra', kind: 'warn' }); sfx.error(); return; } this.chakra -= js.cost; }
    this.cool[id] = js.cooldown; this.setState('cast'); this.pendingJutsu = id;
    if (!j.phys) this.game.fx.chakra(tmp.set(this.pos.x, this.pos.y + 1, this.pos.z), new THREE.Color(j.color).getHex());
    bus.emit('jutsu', { id }); if (this.profile) onJutsu(this.profile, id); return true;
  }
  meleeHit(mult, reach, arc, extra = {}) {
    const d = this.d; let dmg = (8 + this.profile.attrs.str * 0) * d.meleeMul * mult; // STR is inside meleeMul
    if (this.buffs.bone > 0) dmg *= 1.4;
    const crit = Math.random() < d.crit; if (crit) dmg *= 1.75;
    let any = false;
    for (const e of this.game.enemies) {
      if (e.dead) continue; const dist = this.distTo(e);
      const fbR = this.game.fb && this.game.fb.on() ? this.game.fb.reachMul() : 1; if (dist < reach * fbR + e.radius + (fbR > 1 ? (this.bodyR || 0) : 0) && this.inFront(e, fbR > 1 ? Math.min(arc, -0.1) : arc) && Math.abs(e.pos.y - this.pos.y) < 2.2) {
        const r = applyHit(this.game, e, { dmg, from: this, crit, kind: 'melee', ...extra });
        if (r === 'hit' || r === 'block') { any = true; if (this.profile.clan === 'hyuga') { this.chakra = Math.min(this.maxChakra, this.chakra + 4); e.stunT = Math.max(e.stunT, 0.35); } }
        if (r === 'hit' && extra.heavy && this.profile.clan === 'nara') { e.stunT = Math.max(e.stunT, 1); e.bound = true; }
      }
    }
    // NPCs flinch if hit nearby
    for (const n of this.game.npcs) if (this.distTo(n) < reach + 0.8 && this.inFront(n, arc)) n.bark('Hey! Watch it!');
    if (!any) sfx.swing();
    return any;
  }
  autoFace(range = 4) { const t = this.game.nearestEnemy(this.pos, range); if (t) this.faceTo(t.pos.x, t.pos.z, 1); }

  update(dt, inp, camYaw) {
    this.t += dt; if (this.dead) { this.speedNow = 0; this.physics(dt, 0, 0); return; }
    const d = this.d;
    for (const k in this.cool) this.cool[k] = Math.max(0, this.cool[k] - dt);
    for (const k in this.buffs) this.buffs[k] = Math.max(0, this.buffs[k] - dt);
    this.invulnT = Math.max(0, this.invulnT - dt); this.stunT = Math.max(0, this.stunT - dt * (this.profile && this.profile.clan === 'celestial' ? 2.5 : 1)); // v1.116 Celestial Divine Resistance
    this.chakra = Math.min(this.maxChakra, this.chakra + d.chakraRegen * dt);
    if (d.hpRegen) this.hp = Math.min(this.maxHp, this.hp + d.hpRegen * dt);
    const p = inp.pressed;
    // movement intent in camera space
    const mx = inp.move.x, my = inp.move.y; const ml = Math.min(1, Math.hypot(mx, my));
    const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
    // camera looks toward -forward; forward on stick (my>0) moves away from camera
    let wx = (mx * cos - my * sin), wz = (-mx * sin - my * cos);
    const wl = Math.hypot(wx, wz); if (wl > 0) { wx /= wl; wz /= wl; }
    let vx = 0, vz = 0;
    if (this.state === 'stunned' && this.stunT <= 0) this.setState('idle');
    if (this.state === 'hurt' && this.t > 0.3) this.setState('idle');
    // blocking
    const wantBlock = inp.held.block && this.stamina > 2 && !['dodge', 'cast', 'heavy', 'stunned', 'hurt'].includes(this.state) && !this.state.startsWith('light');
    this.blocking = wantBlock; if (wantBlock && this.state !== 'block') this.setState('block'); if (!wantBlock && this.state === 'block') this.setState('idle');
    if (this.blocking) this.stamina = Math.max(0, this.stamina - 6 * dt);
    else if (!['dodge'].includes(this.state)) this.stamina = Math.min(this.maxStamina, this.stamina + d.staminaRegen * dt);
    if (this.blocking) this.autoFace(6);
    // v1.112 Shift Lock (Roblox-style): you always face where the camera looks and strafe with the stick/WASD
    if (globalThis.SL && globalThis.SL.input && globalThis.SL.input.shiftLock && !['dodge', 'dead'].includes(this.state)) { let dd = (camYaw + Math.PI) - this.yaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); this.yaw += dd * Math.min(1, dt * 18); }

    if (this.game.sus) { this.game.sus.input(p, this, inp.held); if (this.game.sus.on()) this.game.sus.lockOthers(p); } // v1.117.x Susanoo-only moveset: everything else is locked while it stands
    const free = !BUSY.has(this.state);
    // ---- actions ----
    if (p.jump && (free || this.state === 'block') && this.stunT <= 0) {
      if (this.grounded) { this.vy = 9 * (d.jumpMul || 1); this.grounded = false; this.jumps = 1; sfx.jump(); }
      else if (this.jumps < 2 && this.stamina >= 10) { this.vy = 8.5 * (d.jumpMul || 1); this.jumps = 2; this.stamina -= 10; sfx.jump(); this.game.fx.smoke(tmp.set(this.pos.x, this.pos.y + 0.3, this.pos.z), 8); }
    }
    if (p.dodge && this.stamina >= (d.dodgeCost ?? 20) && (free || this.state === 'block' || this.state === 'hurt' || this.state.startsWith('light'))) {
      this.stamina -= (d.dodgeCost ?? 20); this.setState('dodge'); this.invulnT = d.dodgeIframes; sfx.dodge();
      this.dashDir = ml > 0.1 ? new THREE.Vector3(wx, 0, wz) : this.forward().multiplyScalar(-1); this.dashT = 0.32; this.dashSpeed = 15 * (d.dashMul || 1);
      if (ml > 0.1) this.yaw = Math.atan2(wx, wz);
      this.game.fx.dust(tmp.set(this.pos.x, this.pos.y + 0.2, this.pos.z));
    }
    const fbm = this.game.fb && this.game.fb.on(); if (fbm) { if (p.heavy) { this.game.fb.sweep(); p.heavy = false; } if (p.throw) { this.game.fb.roar(); p.throw = false; } p.origin = false; } // v1.116b beast-only moves
    if (p.light) this.queued = 'light';
    if (p.heavy) this.queued = 'heavy';
    if (this.queued === 'light') {
      const inLight = this.state.startsWith('light');
      if (free || this.state === 'block') { this.combo = 1; this.setState('light1'); this.queued = null; this.autoFace(); }
      else if (inLight && this.t > 0.16 && this.combo < 3) { this.combo += 1; this.setState('light' + this.combo); this.queued = null; this.autoFace(); }
    }
    if (this.queued === 'heavy' && (free || this.state === 'block' || (this.state.startsWith('light') && this.t > 0.16))) {
      if (this.stamina >= 15) { this.stamina -= 15; this.setState('heavy'); this.autoFace(); sfx.heavy(); } else { bus.emit('toast', { text: 'Too tired', kind: 'warn', quiet: true }); }
      this.queued = null;
    }
    if (p.throw && (free || this.state === 'block')) {
      if (invCount(this.profile, 'shuriken') > 0) {
        removeItem(this.profile, 'shuriken', 1); this.setState('throw');
        const t = this.game.nearestEnemy(this.pos, 26, this.forward(), 0.2) || this.game.nearestEnemy(this.pos, 18);
        const dir = new THREE.Vector3(); if (t) { this.faceTo(t.pos.x, t.pos.z, 1); dir.set(t.pos.x - this.pos.x, t.pos.y - this.pos.y, t.pos.z - this.pos.z).normalize(); } else this.forward(dir);
        throwShuriken(this.game, this, dir, { team: 'player', dmg: 9 * (1 + this.profile.attrs.agi * 0.05) });
      } else { bus.emit('toast', { text: 'Out of shuriken — buy more at the shop', kind: 'warn' }); sfx.error(); }
    }
    for (let i = 0; i < 10; i++) if (p['jutsu' + (i + 1)]) this.tryJutsu(i); // v1.120.1 10 slots
    const ckBar = this.game.ck && this.game.ck.bar(); // v1.118 a pack clan's own 4 techniques sit on the same keys
    if (p.rin1 || p.rin2 || p.rin3 || p.rin4) { const R = this.game.rin, pr = this.profile; const src = barSource(pr, ckBar, !!(R && (R.status().blood || (pr.rin && pr.rin.slots.some(Boolean))))); // v1.120.7 every clan has its own bar (Shift+1-4)
      if (src) for (let i = 0; i < 4; i++) if (p['rin' + (i + 1)]) { const rid = src.ids[i]; if (rid) this.castId(rid); else bus.emit('toast', { text: `Rin slot ${i + 1} is empty — assign a technique in Menu → Rin`, kind: 'warn' }); } }
    if (p.origin && this.game.ck && this.game.ck.origin()) p.origin = false; // v1.118 T for a pack clan
    if (p.origin) { if (this.game.cel && this.game.cel.is() && !(this.profile.rin && this.profile.rin.origin)) this.game.cel.toggleGod(); else if (this.game.rin) this.game.rin.toggleOrigin(); } // v1.116: T = God of the Celestial Realm for the Ryukami
    if (p.realm && this.game.onRealmKey) this.game.onRealmKey();
    if (p.pill) this.usePill('healpill');
    if (this.game.powers) for (const a of ['eyes', 'beast', 'sage', 'gates', 'formUp', 'formDown', 'formSkill', 'baryon', 'kcm1', 'kcm2', 'sagekcm', 'so6p', 'fullbeast', 'eyec1', 'eyec2', 'eyec3', 'eyec4']) if (p[a]) this.game.powers.action(a);
    if (this.queued && this.t > 0.6 && !BUSY.has(this.state)) this.queued = null;

    // ---- state progression ----
    const s = this.state;
    if (s.startsWith('light')) {
      const dur = LIGHT_T[s] * (d.atkT || 1); const mult = s === 'light3' ? 1.7 : (s === 'light2' ? 1.1 : 1);
      if (!this.hitDone && this.t > 0.1) { this.hitDone = true; sfx.swing(); this.meleeHit(mult, 2.1, 0.25, { knock: s === 'light3' ? 9 : 2.5, launch: s === 'light3' ? 3 : 0 }); }
      const f = this.forward(); if (this.t < 0.12) { vx = f.x * 4; vz = f.z * 4; }
      if (this.t > dur) { this.setState('idle'); this.comboTimer = 0.35; }
    } else if (s === 'heavy') {
      if (!this.hitDone && this.t > 0.32) { this.hitDone = true; this.game.shake(0.25); this.meleeHit(2.6, 2.6, 0.1, { knock: 14, launch: 5, heavy: true }); this.game.fx.dust(tmp.set(this.pos.x, this.pos.y + 0.2, this.pos.z)); }
      if (this.t > 0.3 && this.t < 0.42) { const f = this.forward(); vx = f.x * 7; vz = f.z * 7; }
      if (this.t > 0.6) this.setState('idle');
    } else if (s === 'throw') { if (this.t > 0.22) this.setState('idle'); }
    else if (s === 'cast') {
      if (this.pendingJutsu && this.t > 0.18) { const id = this.pendingJutsu; this.pendingJutsu = null; const fx = JUTSU_FX[id] || customFx; fx(this.game, this, (JUTSU[id] && JUTSU[id].phys ? this.d.meleeMul : this.d.jutsuMul) * jutsuStat(this.profile, id).scale, id); }
      if (this.t > 0.4) this.setState('idle');
    } else if (s === 'dodge') { if (this.t > 0.36) this.setState('idle'); }
    if (this.comboTimer > 0) { this.comboTimer -= dt; if (this.comboTimer <= 0) this.combo = 0; }

    // ---- locomotion ----
    const canMove = !BUSY.has(this.state) || this.state === 'throw';
    let speed = d.speed * (this.blocking ? 0.35 : 1) * (this.inWater ? 0.55 : 1) * (this.game.powers ? this.game.powers.speedMul() : 1);
    speed = Math.min(MOVE_CAP, speed); // hard cap: maxed stats + gates + cloak + Divine Origin never exceed 2x base run speed
    if (canMove && ml > 0.05) {
      vx = wx * speed * ml; vz = wz * speed * ml;
      if (!this.blocking && !(globalThis.SL && globalThis.SL.input && globalThis.SL.input.shiftLock)) { const target = Math.atan2(wx, wz); let dd = target - this.yaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); this.yaw += dd * Math.min(1, dt * 14); }
    } else if (!this.grounded && ml > 0.05) { vx += wx * speed * 0.4; vz += wz * speed * 0.4; }
    if (this.dashT > 0) { this.dashT -= dt; const ds = Math.min(DASH_CAP, this.dashSpeed); vx = this.dashDir.x * ds; vz = this.dashDir.z * ds; if (this.dashSpeed > 18) this.faceTo(this.pos.x + vx, this.pos.z + vz, 1); }
    if (this.autoWalk) { vx = this.autoWalk.x; vz = this.autoWalk.z; } // v1.120.8 rogue walk-out (the cinematic walks you out of the village)
    this.speedNow = Math.hypot(vx, vz);
    this.physics(dt, vx, vz);
    if (this.inWater && this.speedNow > 1 && Math.random() < 0.3) this.game.fx.emit(tmp.set(this.pos.x, this.pos.y + 0.3, this.pos.z), { n: 1, color: 0xd8f4ff, speed: 2, up: 1.5, life: 0.4, size: 0.35, gravity: 8 });
  }
  usePill(id) {
    if (!wGate()) return false;
    if (this.game.ck && this.game.ck.blockPill()) { bus.emit('toast', { text: 'No pills in the Heavenly Trial', kind: 'warn' }); sfx.error(); return false; } // v1.118
    if (this.game.sus && this.game.sus.on()) { this.game.sus.lockSay(); return false; } // v1.117.x items are locked while Susanoo stands
    if (invCount(this.profile, id) <= 0) { bus.emit('toast', { text: 'No ' + (id === 'healpill' ? 'healing' : 'chakra') + ' pills left', kind: 'warn' }); sfx.error(); return false; }
    if (id === 'healpill') { if (this.hp >= this.maxHp) { bus.emit('toast', { text: 'Health is already full', kind: 'warn', quiet: true }); return false; } this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.4); }
    else { if (this.chakra >= this.maxChakra) { bus.emit('toast', { text: 'Chakra is already full', kind: 'warn', quiet: true }); return false; } this.chakra = Math.min(this.maxChakra, this.chakra + this.maxChakra * 0.5); }
    removeItem(this.profile, id, 1); sfx.heal(); this.game.fx.chakra(tmp.set(this.pos.x, this.pos.y + 1, this.pos.z), id === 'healpill' ? 0x8aff8a : 0x5ab8ff);
    bus.emit('toast', { text: id === 'healpill' ? 'Healing pill used' : 'Chakra pill used' }); return true;
  }
}

// Runtime for owner-granted (and later endgame) powers: dojutsu, tailed beasts, Sage Mode, Eight Gates, god mode.
// Pure gameplay + 3D visuals; no DOM. The HUD reads status() each frame.
import * as W2 from '../core/w2.js';
import * as THREE from 'three';
import { clampModeOut, clampModeIn } from '../core/caps.js';
import { BEASTS, ITEMS, JUTSU, DOJUTSU, FORMS, tailStats, maxTails } from '../core/data.js';
import { applyHit, spawnProjectile, aoe, sphereFx } from './combat.js';
import { eyeFx, eyeStage, ownedEyes, eyesOn } from '../core/state.js';
import * as PG from '../core/progress.js';
import { groundAt } from '../core/terrain.js';
import { bus } from '../core/events.js';
import { basic, toon, textSprite, softDot } from './gfx.js';
import { sfx } from './audio.js';
import { cbarWhy } from '../core/clanBar.js';
import { eyx } from './eyeHost.js'; // v1.120.18 eye abilities (lazy site/eyx.bin)

// Trae 2026-11-10 4:35 PM: Eight Gates pulled from the game until it gets real moves. Saves keep p.powers.gates; flip to false to bring it back.
export const GATES_OFF = true;
export const GATE_NAMES = ['', 'Gate of Opening', 'Gate of Healing', 'Gate of Life', 'Gate of Pain', 'Gate of Limit', 'Gate of View', 'Gate of Wonder', 'Gate of Death'];
const tmp = new THREE.Vector3();
const black = () => basic(0x050505);

export class Powers {
  constructor(game) {
    this.game = game; this.slowmo = 0; this.cloak = false; this.sageT = 0; this.sageCd = 0; this.gate = 0;
    this.model = null; this.sig = ''; this.overlay = null; this.aura = null; this.tails = []; this.plate = null; this.lastState = 'idle'; this.t = 0;
    this.xrayGroup = new THREE.Group(); this.xray = []; this.glowTex = softDot();
    this.form = null; this.tailN = 0; this.formT = 0; this.formCd = {}; this.skillCd = 0; this.orbs = 0; this.orbMesh = []; this.lastForm = '';
  }
  get p() { return this.game.profile; }
  get pl() { return this.game.player; }
  get pw() { const p = this.p; return p ? p.powers : null; }
  eye() { return this.p && eyesOn(this.p) ? eyeFx(this.p) : { crit: 0, iframes: 0, slowmo: 0, jutsuMul: 1, drain: 0, xray: false }; } // v1.117: eyes can be turned off (Toggle eyes key / 👁)
  beast() { const w = this.pw; return w && w.beast && BEASTS[w.beast] && BEASTS[w.beast].wave === 1 ? BEASTS[w.beast] : null; }
  beastColor() { const b = this.beast(); return b ? new THREE.Color(b.color).getHex() : 0xff3a10; }
  get enemyScale() { return this.slowmo > 0 ? 0.3 : 1; }
  onSpawn() { this.form = null; this.tailN = 0; this.formT = 0; this.orbs = 0; this.cloak = false; this.sageT = 0; this.gate = 0; this.slowmo = 0; this.sig = ''; this.model = null; }

  // ---- combat hooks (called from combat.applyHit) ----
  isPlayer(f) { return f && f === this.game.player; }
  fromPlayer(hit) { return hit.from && (hit.from === this.game.player || hit.from.team === 'player'); }
  preHit(target, hit) {
    const p = this.p; if (!p) return null;
    if (this.isPlayer(target) && p.godmode) return 'immune';
    { const r = eyx.preHit(target, hit); if (r) return r; } // v1.120.18 Predict / Absorb / Gravity Ward / Rift Step, counter bonus
    const ck = this.game.ck; if (ck) { const r = ck.preHit(target, hit); if (r) return r; } // v1.118 clan pack (Infinity, Predator's Instinct, Technique Breaker)
    const rin = this.game.rin; if (rin) { const r = rin.preHit(target, hit); if (r) return r; }
    const cel = this.game.cel; if (cel) { const r = cel.preHit(target, hit); if (r) return r; } if (this.game.fb) this.game.fb.preHit(target, hit);
    if (this.fromPlayer(hit) && hit.kind === 'melee') { const w = ITEMS[p.equipment.weapon]; if (w && w.fx === 'pierce') hit.ignoreBlock = true; }
    return null;
  }
  onEvade(target, hit) { if (this.game.ck) this.game.ck.onEvade(target, hit); if (this.isPlayer(target)) { if (this.game.progress) this.game.progress.onEvade(); if (this.game.cel) this.game.cel.onEvade(); if (this.eye().slowmo > 0) this.triggerSlowmo(); } }
  // v1.116 beast progression: chakra control slows the drain, synchronization adds cloak damage
  ccMul() { const bi = this.p && PG.beastInfo(this.p); return bi ? bi.drainMul : 1; }
  syncMul() { const bi = this.p && PG.beastInfo(this.p); return bi ? bi.dmgMul : 1; }
  sageCloak() { const p = this.p; const a = p && ITEMS[p.equipment.armor]; return !!(a && a.fx === 'sagecloak'); }
  dmgMul(target, hit) {
    let m = 1; const b = this.beast();
    if (this.fromPlayer(hit)) { if (this.cloak && b) m *= this.formStat().dmg * (this.form === 'v1' ? this.cloakTierMul() : 1) * this.syncMul(); if (this.sageT > 0 && !this.formHasSage()) m *= this.sageCloak() ? 1.8 : 1.5; if (this.gate) m *= 1 + 0.1 * this.gate; }
    if (this.isPlayer(target)) { if (this.cloak && b) m *= 1 - (this.formStat().armor || 0); if (this.game.progress) m *= this.game.progress.wardMul(target); if (this.game.sus) m *= this.game.sus.dmgIn(); }
    if (this.game.rin) m *= this.game.rin.dmgMul(target, hit);
    if (this.game.cel) m *= this.game.cel.dmgMul(target, hit); if (this.game.fb && this.fromPlayer(hit)) m *= this.game.fb.dmgMul(); if (this.game.w2) m *= this.game.w2.dmgMul(target, hit, this.fromPlayer(hit), this.isPlayer(target));
    if (this.game.ck) m *= this.game.ck.dmgMul(target, hit, this.fromPlayer(hit), this.isPlayer(target)); // v1.118 clan pack
    if (this.fromPlayer(hit)) m = clampModeOut(m); if (this.isPlayer(target)) m = clampModeIn(m);
    return m;
  }
  speedMul() { let m = 1; const b = this.beast(); if (this.cloak && b) m *= this.formStat().speed; if (this.gate) m *= 1 + 0.06 * this.gate; if (this.sageT > 0 && !this.formHasSage()) m *= 1.1; if (this.game.rin) m *= this.game.rin.speedMul(); if (this.game.cel) m *= this.game.cel.speedMul(); if (this.game.fb) m *= this.game.fb.speedMul(); if (this.game.w2) m *= this.game.w2.speedMul(); if (this.game.sus) m *= this.game.sus.speedMul(); if (this.game.ck) m *= this.game.ck.speedMul(); return m; }
  // Inner Realm trust (0-100) with the sealed beast: >=30 cloak drains 30% slower, >=60 stronger cloak tier (+15% dmg), >=90 Beast Bomb upgrade
  trust() { const w = this.pw; return w && w.beast && w.trust ? (w.trust[w.beast] || 0) : 0; }
  cloakTierMul() { return this.trust() >= 60 ? 1.15 : 1; }

  // ---- Tailed Beast Mode ladder (v4): tails 1-7 → KCM 1 → KCM 2 → SO6P, Sage + KCM 2, Baryon ----
  unsealed() { const w = this.pw; return !!(w && w.beast && w.unsealed && w.unsealed[w.beast]); }
  formStat() { const b = this.beast(); if (!b || !this.form) return { dmg: 1, speed: 1, armor: 0, regen: 0, drain: 0 }; if (this.form === 'v1') return tailStats(b, this.tailN || 1); return FORMS[this.form]; }
  formHasSage() { return this.form === 'sagekcm' || this.form === 'so6p'; }
  maxTails() { const b = this.beast(); if (!b) return 0; const p = this.p; if (p.godmode || this.pw.formGrant || this.unsealed()) return Math.min(7, b.tails); let n = maxTails(b, this.trust()); if (p.level < 6) n = Math.min(n, 3); return n; }
  tailLock(n) { const b = this.beast(); if (!b) return 'No tailed beast is sealed inside you'; if (n > Math.min(7, b.tails)) return `${b.name} has only ${b.tails} tail${b.tails > 1 ? 's' : ''}`;
    if (n <= this.maxTails()) return null; if (n >= 4 && this.p.level < 6) return `${n} tails needs Lv 6 (Chunin)`; return `${n} tails needs beast trust ${(n - 1) * 15} (Inner Realm)`; }
  // why a form is locked right now (null = can enter)
  formLock(id) {
    const f = FORMS[id], p = this.p, w = this.pw, b = this.beast(); if (!f || !p) return 'Unknown form';
    if (!b) return 'Needs a tailed beast sealed inside you';
    if (id === 'v1') return null;
    if (f.kurama && w.beast !== 'ninetails') return `${f.short} needs the Nine-Tails`;
    if (!(p.godmode || w.formGrant)) {
      for (const n of f.need || []) {
        if (n === 'trust100' && !(this.trust() >= 100 || this.unsealed())) return `${f.short}: reach 100 trust in the Inner Realm`;
        if (n === 'unsealed' && !this.unsealed()) return `${f.short}: unseal the fox in the Inner Realm (trust 100)`;
        if (n === 'sage' && !w.sage) return `${f.short}: learn Sage Mode first`;
      }
      if (p.level < f.lvl) return `${f.short} needs Lv ${f.lvl} (you are Lv ${p.level})`;
    }
    if (this.formCd[id] > 0 && !p.godmode) return `${f.short} recharging (${Math.ceil(this.formCd[id])}s)`;
    if (f.sync && w.sync < f.sync && !p.godmode && this.form !== id) return `${f.short} needs ${f.sync} beast sync (${Math.floor(w.sync)}) — fight to build it`;
    if (id === 'sagekcm' && !w.sage) return 'Learn Sage Mode first';
    return null;
  }
  setForm(id, tails) {
    const prev = this.form; this.form = id; this.cloak = !!id; if (id === 'v1') this.tailN = Math.max(1, Math.min(7, tails || this.tailN || 1)); else if (id) this.tailN = 9;
    const f = id && FORMS[id];
    if (f && f.dur && prev !== id) this.formT = f.dur;
    if (id === 'so6p' && prev !== 'so6p') this.orbs = 9;
    if (id === 'sagekcm' && this.sageT <= 0) { this.sageT = 60; this.sageCd = 0; }
    if (id && prev !== id) { bus.emit('form', { id, tails: this.tailN }); }
  }
  enterForm(id, force, quiet) {
    const say = (text, kind) => { if (!quiet) bus.emit('toast', { text, kind }); };
    const why = force ? (this.beast() ? null : 'Needs a tailed beast sealed inside you') : this.formLock(id);
    if (why) { say(why, 'warn'); if (!quiet) sfx.error(); return false; }
    const pl = this.pl; const f = FORMS[id];
    if (id === 'v1') { this.setForm('v1', 1); say(`${this.beast().name} · Partial cloak! (1 tail)`, 'good'); sfx.spiral(); this.game.shake(0.4); return true; }
    this.setForm(id); sfx.spiral(); this.game.shake(id === 'baryon' || id === 'so6p' ? 1 : 0.6);
    this.game.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 1, pl.pos.z), { n: 40, color: new THREE.Color(f.color).getHex(), speed: 9, life: 0.7, size: 0.9 });
    say(`${f.name}!${f.dur ? ` (${f.dur}s)` : ''}`, 'good'); return true;
  }
  endForm(quietCd) {
    const f = this.form && FORMS[this.form];
    if (f && f.cd) this.formCd[this.form] = f.cd * PG.beastCdMul(this.p);
    if (this.form === 'baryon') { const w = this.pw; if (w) w.sync = 0; }
    if (this.form === 'sagekcm') { this.sageT = 0; this.sageCd = 15; }
    this.form = null; this.cloak = false; this.tailN = 0; this.formT = 0; this.orbs = 0; bus.emit('form', { id: null });
  }
  // step the ladder: + adds a tail (1..7), then KCM 1 → KCM 2 → (Sage+KCM2 if Sage Mode is on) → SO6P. − walks back down.
  stepForm(dir, quiet) {
    const say = (text, kind) => { if (!quiet) bus.emit('toast', { text, kind }); };
    const b = this.beast(); if (!b) { say('No tailed beast is sealed inside you', 'warn'); return false; }
    if (dir > 0) {
      if (!this.cloak) return this.action('beast', quiet);
      if (this.form === 'v1') {
        const top = Math.min(7, b.tails);
        if (this.tailN < top) { const why = this.tailLock(this.tailN + 1); if (why) { say(why, 'warn'); sfx.error(); return false; }
          this.tailN++; this.game.shake(0.2 + this.tailN * 0.06); sfx.spiral(); bus.emit('form', { id: 'v1', tails: this.tailN }); say(`${this.tailN} tails${this.tailN === 4 ? ' · Version 2 cloak' : ''}`, this.tailN >= 4 ? 'warn' : 'good'); return true; }
        return this.enterForm('kcm1', false, quiet);
      }
      if (this.form === 'kcm1') return this.enterForm('kcm2', false, quiet);
      if (this.form === 'kcm2') return this.enterForm(this.sageT > 0 ? 'sagekcm' : 'so6p', false, quiet);
      if (this.form === 'sagekcm') return this.enterForm('so6p', false, quiet);
      say(`${FORMS[this.form].short} is the top of the ladder${this.form !== 'baryon' ? ' · Baryon Mode is separate (Z / Baryon)' : ''}`); return false;
    }
    if (!this.cloak) { say('No beast form active'); return false; }
    if (this.form === 'v1') { if (this.tailN > 1) { this.tailN--; bus.emit('form', { id: 'v1', tails: this.tailN }); say(`${this.tailN} tail${this.tailN > 1 ? 's' : ''}`); return true; } this.endForm(); say(`${b.name} cloak released`); return true; }
    const back = { kcm1: ['v1', 7], kcm2: ['kcm1'], sagekcm: ['kcm2'], so6p: ['kcm2'], baryon: ['kcm2'] }[this.form];
    if (this.form === 'so6p' || this.form === 'baryon') { const f = FORMS[this.form]; this.formCd[this.form] = f.cd * PG.beastCdMul(this.p); }
    if (this.form === 'sagekcm') { this.sageT = 0; this.sageCd = 15; }
    this.setForm(back[0], Math.min(back[1] || 1, this.maxTails())); say(`Back to ${back[0] === 'v1' ? this.tailN + ' tails' : FORMS[back[0]].short}`); return true;
  }
  updateForm(dt) {
    const pl = this.pl, p = this.p, w = this.pw, b = this.beast(); if (!b) { this.endForm(); return; }
    if (this.form === null) this.form = 'v1';
    const f = this.formStat(); const god = p.godmode;
    if (this.form === 'v1') {
      if (this.tailN > this.maxTails() && !god) this.tailN = this.maxTails();
      if (!god) w.sync -= f.drain * dt * (this.trust() >= 30 ? 0.7 : 1) * (this.unsealed() ? 0.5 : 1) * this.ccMul();
      if (f.burn && !god && !this.unsealed()) pl.hp = Math.max(1, pl.hp - pl.maxHp * f.burn * dt); // Version 2 burns the host
      if (f.regen) pl.hp += f.regen * dt;
    } else {
      if (f.drain && !god) w.sync -= f.drain * dt * this.ccMul();
      if (f.regen) pl.hp += f.regen * dt; if (f.ck) pl.chakra += f.ck * dt;
      if (f.hpDrain && !god) pl.hp = Math.max(1, pl.hp - pl.maxHp * f.hpDrain * dt);
      if (this.form === 'sagekcm' && this.sageT <= 0) { this.setForm('kcm2'); bus.emit('toast', { text: 'Sage chakra ran out — back to KCM 2' }); }
      if (f.dur) { this.formT -= dt; if (this.formT <= 0) { const name = f.short; this.endForm(); if (this.form === null && name === 'Baryon') bus.emit('toast', { text: 'Baryon Mode burns out — the fox is exhausted (sync 0)', kind: 'warn' }); else bus.emit('toast', { text: `${name} faded`, kind: 'warn' }); return; } }
    }
    if (Math.random() < (this.form === 'baryon' ? 0.9 : 0.5)) { const col = this.formColor(); this.game.fx.emit(tmp.set(pl.pos.x + (Math.random() - 0.5) * 0.6, pl.pos.y + 0.4 + Math.random() * 1.4, pl.pos.z + (Math.random() - 0.5) * 0.6), { n: 1, color: col, speed: 1.5, up: 2.4, life: 0.5, size: this.form === 'baryon' ? 1.0 : 0.8, gravity: -4 }); }
    if (w.sync <= 0 && !god && (this.form === 'v1' || (FORMS[this.form] && FORMS[this.form].drain))) { w.sync = 0; const was = this.form; this.endForm(); bus.emit('toast', { text: was === 'v1' ? 'Beast chakra ran out — cloak fades' : 'Beast chakra ran out — Kurama mode fades', kind: 'warn' }); }
  }
  formColor() { if (this.form === 'v1') return this.tailN >= 4 ? 0xb3101a : this.beastColor(); return this.form ? new THREE.Color(FORMS[this.form].color).getHex() : this.beastColor(); }
  updateBaryonBurn(dt) {
    for (const e of this.game.enemies) { if (!e.baryonT || e.dead) continue; e.baryonT -= dt; e._bt = (e._bt || 0) - dt;
      if (e._bt <= 0) { e._bt = 0.5; const d = Math.max(4, e.maxHp * 0.025); e.hp -= d; e.aggro = true; bus.emit('dmg', { pos: new THREE.Vector3(e.pos.x, e.pos.y + 1.6, e.pos.z), text: String(Math.round(d)), kind: 'crit' }); this.game.fx.emit(tmp.set(e.pos.x, e.pos.y + 1.2, e.pos.z), { n: 6, color: 0xff5a1a, speed: 2, up: 2, life: 0.4, size: 0.5 }); if (this.pl) this.pl.hp = Math.min(this.pl.maxHp, this.pl.hp + d * 0.3);
        if (e.isDummy && this.game.onDummyHit) this.game.onDummyHit(e); if (e.hp <= 0) { e.hp = 0; e.baryonT = 0; if (e.onDeath) e.onDeath({}); } } }
  }
  // the active form's own ability (X / ✦ button)
  skill(quiet) {
    const say = (text, kind) => { if (!quiet) bus.emit('toast', { text, kind }); };
    const pl = this.pl, g = this.game; if (!this.cloak || !this.form) { say('Enter a beast form first (Cloak)', 'warn'); return false; }
    const F = FORMS[this.form]; if (this.skillCd > 0 && !this.p.godmode) { say(`${F.skill} recharging (${Math.ceil(this.skillCd)}s)`, 'warn'); return false; }
    if (pl.dead || pl.stunT > 0) return false;
    const jm = 1 + (this.p.attrs ? (this.p.attrs.chk || 0) * 0.01 : 0); const col = this.formColor(); const f = pl.forward(); const here = new THREE.Vector3(pl.pos.x, pl.pos.y + 1.1, pl.pos.z);
    const blast = (pos, r, dmg, c, extra = {}) => { const s = sphereFx(c, 1, 0.7); s.position.copy(pos); g.fx.addMesh(s, 0.5, (m, t) => { m.scale.setScalar(1 + t * r * 2); m.material.opacity = 0.7 * (1 - t / 0.5); }); g.fx.fire(pos, 40); g.shake(0.6); sfx.boom(); let n = 0; aoe(g, pos, r, 'player', (e) => { n++; applyHit(g, e, { dmg: dmg * jm, from: pl, knock: 20, kind: 'jutsu', launch: 8, ignoreBlock: true, crit: true, ...extra }); }); return n; };
    const near = (r) => g.enemies.filter(e => !e.dead && e.distTo(pl) < r).sort((a, b) => a.distTo(pl) - b.distTo(pl));
    this.lastSkill = this.form; this.skillCd = F.skillCd;
    if (this.form === 'v1') { // Chakra Claw: a chakra arm swipes the cone in front
      sfx.heavy(); const c = new THREE.Vector3(pl.pos.x + f.x * 3.5, pl.pos.y + 1, pl.pos.z + f.z * 3.5);
      const claw = sphereFx(col, 1.2, 0.6); claw.position.copy(c); g.fx.addMesh(claw, 0.3, (m, t) => { m.scale.set(1 + t * 8, 0.5, 1 + t * 3); m.material.opacity = 0.6 * (1 - t / 0.3); });
      let n = 0; aoe(g, c, 3.6, 'player', (e) => { n++; applyHit(g, e, { dmg: (40 + 15 * this.tailN) * jm, from: pl, knock: 12, kind: 'jutsu', launch: 4 }); }); this.lastSkillHits = n; say(`Chakra Claw (${this.tailN} tails)`); return true; }
    if (this.form === 'kcm1') { // Chakra Arms: grab up to 4 enemies in 12 m, pull and slam
      const t = near(12).slice(0, 4); sfx.spiral();
      for (const e of t) { const arm = sphereFx(0xffcf3a, 0.35, 0.8); g.fx.addMesh(arm, 0.4, (m, tt) => { m.position.lerpVectors(here, new THREE.Vector3(e.pos.x, e.pos.y + 1, e.pos.z), Math.min(1, tt * 4)); });
        e.pos.x += (pl.pos.x - e.pos.x) * 0.55; e.pos.z += (pl.pos.z - e.pos.z) * 0.55; e.pos.y = groundAt(e.pos.x, e.pos.z); applyHit(g, e, { dmg: 120 * jm, from: pl, knock: 6, kind: 'jutsu', stun: 1, ignoreBlock: true }); }
      this.lastSkillHits = t.length; say(t.length ? `Chakra Arms grab ${t.length}` : 'Chakra Arms — nobody in reach'); return true; }
    if (this.form === 'kcm2' || this.form === 'sagekcm') { // Tailed Beast Bomb / Beast Rasenshuriken
      const big = this.form === 'sagekcm'; const t = near(40)[0]; const dir = t ? new THREE.Vector3(t.pos.x - pl.pos.x, 0, t.pos.z - pl.pos.z).normalize() : new THREE.Vector3(f.x, 0, f.z);
      if (t) pl.faceTo(t.pos.x, t.pos.z, 1); sfx.spiral(); pl.invulnT = Math.max(pl.invulnT, 0.5);
      const ball = big ? new THREE.Group() : sphereFx(0x1a0a14, 1.1, 0.95); if (big) { ball.add(sphereFx(0xbfe8ff, 0.9, 0.9)); const ring = new THREE.Mesh(new THREE.TorusGeometry(2, 0.12, 4, 24), basic(0xffffff, { transparent: true, opacity: 0.8 })); ring.rotation.x = Math.PI / 2; ball.add(ring); } else ball.add(sphereFx(0xffb020, 0.8, 0.8));
      spawnProjectile(g, { pos: new THREE.Vector3(pl.pos.x + dir.x * 1.6, pl.pos.y + 1.5, pl.pos.z + dir.z * 1.6), vel: dir.multiplyScalar(28), team: 'player', dmg: 0, radius: 1.4, life: 1.6, mesh: ball, from: pl, spin: big ? 30 : 0,
        onHit: (pr) => { pr.life = 0; }, onEnd: (pr) => { this.lastSkillHits = blast(pr.pos, big ? 12 : 14, big ? 320 : 260, big ? 0xbfe8ff : 0xffb020); } });
      say(big ? 'Tailed Beast Rasenshuriken!' : 'Tailed Beast Bomb!'); return true; }
    if (this.form === 'so6p') { // Truth-Seeking Orbs: fire every ready orb, each homes on a target
      const k = Math.floor(this.orbs); if (k < 1) { this.skillCd = 0.3; say('Orbs re-forming…', 'warn'); return false; }
      const t = near(32); this.orbs -= k; sfx.shadow(); let fired = 0;
      for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2; const st = new THREE.Vector3(pl.pos.x + Math.cos(a) * 0.9, pl.pos.y + 1.6, pl.pos.z + Math.sin(a) * 0.9); const tgt = t.length ? t[i % t.length] : null;
        const dir = tgt ? new THREE.Vector3(tgt.pos.x - st.x, tgt.pos.y + 1 - st.y, tgt.pos.z - st.z).normalize() : new THREE.Vector3(f.x, 0.05, f.z).normalize();
        spawnProjectile(g, { pos: st, vel: dir.multiplyScalar(24), team: 'player', dmg: 0, radius: 0.5, life: 2, mesh: sphereFx(0x060606, 0.28, 1), from: pl, homing: tgt,
          onHit: (pr, e) => { pr.life = 0; applyHit(g, e, { dmg: 50 * jm, from: pl, knock: 6, kind: 'jutsu', ignoreBlock: true, crit: true }); }, trail: (pr) => g.fx.emit(pr.pos, { n: 1, color: 0x2a2a2a, speed: 0.5, life: 0.25, size: 0.4 }) }); fired++; }
      this.lastSkillHits = fired; say(`Truth-Seeking Orbs ×${fired}`); return true; }
    if (this.form === 'baryon') { // Baryon Rush: dash through the nearest enemy, huge hit + life burn
      const t = near(14)[0]; const dir = t ? new THREE.Vector3(t.pos.x - pl.pos.x, 0, t.pos.z - pl.pos.z).normalize() : new THREE.Vector3(f.x, 0, f.z);
      pl.dashT = 0.35; pl.dashDir = dir.clone(); pl.dashSpeed = 30; pl.invulnT = Math.max(pl.invulnT, 0.45); sfx.heavy(); let n = 0;
      if (t) { pl.faceTo(t.pos.x, t.pos.z, 1); n = blast(new THREE.Vector3(t.pos.x, t.pos.y + 1, t.pos.z), 4, 400, 0xff4a1a); for (const e of near(18)) if (e.distTo(t) < 4.5) { e.baryonT = 4; } }
      this.lastSkillHits = n; say('Baryon Rush!'); return true; }
    return false;
  }
  postHit(target, hit, dmg) {
    const p = this.p, pl = this.pl, w = this.pw; if (!p || !pl) return; eyx.postHit(target, hit, dmg); // v1.120.18 eye on-hit abilities
    if (this.fromPlayer(hit)) {
      if (this.beast() && this.form !== 'baryon') w.sync = Math.min(100, w.sync + 2);
      if (this.form === 'baryon' && target && !target.dead && target !== pl) { target.baryonT = 3; target.baryonFrom = pl; pl.hp = Math.min(pl.maxHp, pl.hp + dmg * 0.05); }
      if (hit.kind === 'melee') {
        const wep = ITEMS[p.equipment.weapon];
        if (wep && wep.fx === 'drain') { pl.chakra = Math.min(pl.maxChakra, pl.chakra + 12); this.game.fx.emit(tmp.set(target.pos.x, target.pos.y + 1.2, target.pos.z), { n: 10, color: 0x4fa3ff, speed: 3, life: 0.4, size: 0.4 }); }
        if (wep && wep.fx === 'lifesteal') pl.hp = Math.min(pl.maxHp, pl.hp + dmg * 0.15);
        const ef = this.eye();
        if (ef.drain) {
          pl.chakra = Math.min(pl.maxChakra, pl.chakra + ef.drain); target.atkCD = (target.atkCD || 0) + 0.6; target.throwCD = (target.throwCD || 0) + 1;
          this.game.fx.emit(tmp.set(target.pos.x, target.pos.y + 1.2, target.pos.z), { n: 8, color: 0xd8d0ff, speed: 2.5, life: 0.35, size: 0.35 });
        }
      }
    }
    if (this.isPlayer(target) && this.beast()) w.sync = Math.min(100, w.sync + 3);
    if (this.game.rin) this.game.rin.postHit(target, hit, dmg);
    if (this.game.cel) this.game.cel.postHit(target, hit, dmg);
    if (this.game.ck) this.game.ck.postHit(target, hit, dmg); // v1.118
  }
  cannotCast(id) {
    const j = JUTSU[id]; if (!j) return null;
    const ckw = this.game.ck && this.game.ck.cannotCast(id); if (ckw) return ckw; // v1.118 clan pack + Heavenly Restriction
    if (j.cbar) return cbarWhy(this.p, id); // v1.120.7 clan bar arts: own clan + clan mastery
    if (j.rin && this.game.rin) return this.game.rin.cannotCast(id);
    if (j.cel && this.game.cel) return this.game.cel.cannotCast(id);
    if (j.grant !== 'beast') return null;
    if (!this.beast()) return 'Tailed Beast Bomb needs a tailed beast sealed inside you';
    if (!(this.p && this.p.godmode) && this.pw.sync < (j.sync || 30)) return `Not enough beast sync (${Math.floor(this.pw.sync)}/${j.sync || 30}) — fight to build it`;
    return null;
  }
  spendSync(n) { const w = this.pw; if (w && !(this.p.godmode)) w.sync = Math.max(0, w.sync - n); }
  triggerSlowmo() { const s = this.eye().slowmo; if (!s || this.slowmo > 0) return; this.slowmo = 0.3 + s; this.slowCount = (this.slowCount || 0) + 1; sfx.dodge(); }

  // ---- activations (keys G / V / B, HUD buttons, owner panel) ----
  action(a, quiet) {
    const w = this.pw; if (!w) return false; const say = (text, kind) => { if (!quiet) bus.emit('toast', { text, kind }); };
    if ((a === 'eyes' && !quiet) || /^eyec\d$/.test(a)) { const r = eyx.action(a); if (r || a !== 'eyes') return r; } // v1.120.18 O copies a technique while the prompt shows; Shift+5-8 casts a copy
    if (a === 'eyes') { // v1.117 (Trae): turn your dojutsu on / off — visuals and eye buffs only while on
      const p = this.p; if (!ownedEyes(p).length) { say('No eyes awakened yet', 'warn'); return false; }
      p.eyesOn = !eyesOn(p); p.eyesOff = !p.eyesOn; const nm = ownedEyes(p).filter(id => !ownedEyes(p).some(o => o !== id && DOJUTSU[o].implies && DOJUTSU[o].implies[id])).map(id => DOJUTSU[id].name).join(' + ');
      say(p.eyesOff ? `👁 ${nm} off` : `👁 ${nm} on`, p.eyesOff ? '' : 'good'); try { sfx.ui(); } catch (e) {} return true; }
    const hr = this.game.ck && this.game.ck.blocksPower(a); if (hr) { say(hr, 'warn'); return false; } // v1.118 Heavenly Restriction
    const fb = this.game.fb; if (a === 'fullbeast') return fb ? fb.toggle() : false; if (fb && fb.on()) { if (a === 'formSkill') return fb.bomb(); say('🐉 Beast Mode: beast moves only', 'warn'); return false; } // v1.116 full tailed beast
    if (a === 'beast') {
      const b = this.beast(); if (!b) { say('No tailed beast is sealed inside you', 'warn'); return false; }
      if (this.cloak) { this.endForm(true); say(`${b.name} cloak released`); return true; }
      if (w.sync < 20 && !this.p.godmode) { say(`Beast sync too low (${Math.floor(w.sync)}/20) — fight to build it`, 'warn'); sfx.error(); return false; }
      this.cloak = true; this.form = 'v1'; this.tailN = 1; sfx.spiral(); this.game.shake(0.4); say(`${b.name} · Partial cloak! (1 tail)`, 'good'); bus.emit('form', { id: 'v1', tails: 1 }); return true;
    }
    if (a === 'sage') {
      if (!w.sage) { say('You have not learned Sage Mode', 'warn'); return false; }
      if (this.sageT > 0) { this.sageT = 0; this.sageCd = W2.has(this.p, 'perfectsage') ? 5 : this.sageCloak() ? 8 : 15; if (this.form === 'sagekcm') this.setForm('kcm2'); say('Sage Mode released'); return true; }
      if (this.sageCd > 0 && !this.p.godmode) { say(`Sage Mode recharging (${Math.ceil(this.sageCd)}s)`, 'warn'); return false; }
      this.sageT = W2.has(this.p, 'perfectsage') ? 60 : this.sageCloak() ? 45 : 30; this.p.powers.sageUses = (this.p.powers.sageUses || 0) + 1; W2.checkW2(this.p); if (this.form === 'kcm2' && !this.formLock('sagekcm')) { this.sageT = 60; this.setForm('sagekcm'); say('Sage Mode + Kurama Link Mode!', 'good'); } sfx.heal(); this.game.fx.chakra(tmp.set(this.pl.pos.x, this.pl.pos.y + 1, this.pl.pos.z), 0xffb020); say(`Sage Mode! Nature chakra flows in (${this.sageT}s)${this.sageCloak() ? ' · Toad Sage Cloak' : ''}`, 'good'); return true;
    }
    if (a === 'gates') {
      if (GATES_OFF) { this.gate = 0; say('Eight Gates is being reworked — back in a later update', 'warn'); return false; }
      if (!w.gates) { say('You have not learned the Eight Gates', 'warn'); return false; }
      this.gate = this.gate >= 8 ? 0 : this.gate + 1; this.game.shake(0.15 + this.gate * 0.05); sfx.heavy();
      say(this.gate ? `${GATE_NAMES[this.gate]} opened (Gate ${this.gate})` : 'The gates close', this.gate ? 'good' : ''); return true;
    }
    if (a === 'formUp') return this.stepForm(1, quiet);
    if (a === 'formDown') return this.stepForm(-1, quiet);
    if (a === 'baryon') { if (this.form === 'baryon') { this.endForm(false); say('Baryon Mode released'); return true; } return this.enterForm('baryon', false, quiet); }
    if (a === 'formSkill') return this.skill(quiet);
    if (FORMS[a]) return this.enterForm(a, false, quiet);
    return false;
  }
  setGate(n) { this.gate = Math.max(0, Math.min(8, n | 0)); }

  status() {
    const w = this.pw || {}; const b = this.beast();
    const eyes = this.p ? this.eyeKinds().map(id => ({ id, name: DOJUTSU[id].name, stage: eyeStage(this.p, id), color: DOJUTSU[id].color, stageName: (DOJUTSU[id].stageNames || [])[eyeStage(this.p, id) - 1] || '' })) : [];
    return { eyes, eyesOwned: this.p ? ownedEyes(this.p).length : 0, eyesOff: !eyesOn(this.p), xray: this.eye().xray, origin: this.game.rin ? this.game.rin.originT : 0, trust: this.trust(), sageCloak: this.sageCloak(), beast: b ? b.name : null, beastId: w.beast, sync: w.sync || 0,
      cloak: this.cloak, sage: !!w.sage, sageT: this.sageT, sageCd: this.sageCd, gates: !!w.gates && !GATES_OFF, gate: GATES_OFF ? 0 : this.gate, god: !!(this.p && this.p.godmode), slowmo: this.slowmo,
      form: this.form, tails: this.form === 'v1' ? this.tailN : 0, maxTails: b ? this.maxTails() : 0, formT: this.formT, unsealed: this.unsealed(), formName: this.form ? (this.form === 'v1' ? `${this.tailN} tail${this.tailN > 1 ? 's' : ''}${this.tailN >= 4 ? ' · V2' : ''}` : FORMS[this.form].short) : '',
      skill: this.form ? FORMS[this.form].skill : '', skillCd: this.skillCd, orbs: Math.floor(this.orbs), formCd: { ...this.formCd },
      locks: b ? Object.fromEntries(Object.keys(FORMS).map(k => [k, this.form === k ? null : this.formLock(k)])) : {} };
  }

  update(dt) {
    const pl = this.pl, p = this.p; if (!pl || !p) return; const w = this.pw; this.t += dt;
    this.slowmo = Math.max(0, this.slowmo - dt); eyx.update(this, dt); // v1.120.18
    // Sharingan: reading an incoming attack as you dodge opens the slow-motion window too
    if (this.eye().slowmo && pl.state === 'dodge' && this.lastState !== 'dodge') {
      const near = this.game.enemies.some(e => !e.dead && !e.isDummy && e.distTo(pl) < 4.5 && ['windup', 'attack', 'cast', 'throw'].includes(e.state))
        || this.game.projectiles.some(pr => pr.team !== 'player' && pr.pos.distanceTo(pl.pos) < 5);
      if (near) this.triggerSlowmo();
    }
    this.lastState = pl.state;
    if (!pl.dead) {
      if (this.sageT > 0) { if (!w.sage) this.sageT = 0; this.sageT -= dt; pl.hp += 8 * dt; pl.chakra += 10 * dt; if (Math.random() < 0.3) this.game.fx.sparkle(tmp.set(pl.pos.x, pl.pos.y + 1.6, pl.pos.z), W2.has(this.p, 'sixpaths') ? 0xfff0a0 : 0xffb020); if (this.sageT <= 0) { this.sageT = 0; this.sageCd = W2.has(this.p, 'perfectsage') ? 5 : this.sageCloak() ? 8 : 15; bus.emit('toast', { text: 'Sage Mode faded' }); } }
      else this.sageCd = Math.max(0, this.sageCd - dt);
      if (this.gate) {
        if (!w.gates || GATES_OFF) this.gate = 0;
        else if (!p.godmode) pl.hp = Math.max(1, pl.hp - pl.maxHp * 0.004 * Math.pow(this.gate, 1.5) * dt);
        if (Math.random() < 0.15 + this.gate * 0.05) this.game.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 1, pl.pos.z), { n: 1, color: this.gateColor(), speed: 1.2, up: 2, life: 0.6, size: 0.7, sizeEnd: 1.4, gravity: -3 });
      }
      if (this.cloak) this.updateForm(dt); else if (this.form) this.form = null;
      if (p.godmode) { pl.hp = pl.maxHp; pl.chakra = pl.maxChakra; pl.stamina = pl.maxStamina; }
      pl.hp = Math.min(pl.maxHp, pl.hp); pl.chakra = Math.min(pl.maxChakra, pl.chakra);
    }
    if (!w.beast) w.sync = 0;
    for (const k in this.formCd) this.formCd[k] = Math.max(0, this.formCd[k] - dt); this.skillCd = Math.max(0, this.skillCd - dt);
    if (this.form === 'so6p' && this.orbs < 9) this.orbs = Math.min(9, this.orbs + dt);
    this.updateBaryonBurn(dt);
    this.updateBurns(dt);
    this.updateVisuals(dt);
  }
  gateColor() { return this.gate >= 8 ? 0xff2020 : this.gate >= 6 ? 0xff7a30 : this.gate >= 3 ? 0x50e070 : 0x70c8ff; }

  // Black flames (damage over time) on enemies
  updateBurns(dt) {
    for (const e of this.game.enemies) {
      const b = e.burn; if (!b) { if (e._flame) { e.model.root.remove(e._flame); e._flame = null; } continue; }
      if (e.dead) { e.burn = null; continue; }
      b.t -= dt; b.tick -= dt;
      if (!e._flame) {
        const g = new THREE.Group(); const m = toon(0x0a0008), m2 = basic(0x6a1a8a, { transparent: true, opacity: 0.6 });
        for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 5), i % 2 ? m2 : m); const a = i / 5 * Math.PI * 2; c.position.set(Math.cos(a) * 0.28, 0.9 + (i % 3) * 0.35, Math.sin(a) * 0.28); g.add(c); }
        e.model.root.add(g); e._flame = g;
      }
      e._flame.children.forEach((c, i) => { c.scale.y = 0.8 + Math.sin(this.t * 14 + i) * 0.35; });
      if (Math.random() < 0.5) this.game.fx.emit(tmp.set(e.pos.x, e.pos.y + 1.2, e.pos.z), { n: 1, color: 0x8a2ab0, speed: 1, up: 2, life: 0.5, size: 0.6, gravity: -3 });
      if (b.tick <= 0) {
        b.tick = 0.5; const d = b.dps * 0.5; e.hp -= d; e.aggro = true;
        bus.emit('dmg', { pos: new THREE.Vector3(e.pos.x, e.pos.y + 1.6, e.pos.z), text: String(Math.round(d)), kind: 'crit' });
        if (e.isDummy && this.game.onDummyHit) this.game.onDummyHit(e);
        if (e.hp <= 0) { e.hp = 0; e.burn = null; if (e.onDeath) e.onDeath({}); }
      }
      if (b.t <= 0) e.burn = null;
    }
  }

  // ---- visuals: eyes, sage marks, aura, tails, nameplate, Byakugan x-ray ----
  eyeKinds() {
    // owned eyes, minus ones already included by a stronger owned eye (Mangekyo shows instead of Sharingan)
    const p = this.p; if (!p || !eyesOn(p)) return []; const own = ownedEyes(p);
    return own.filter(id => !own.some(o => o !== id && DOJUTSU[o].implies && DOJUTSU[o].implies[id]));
  }
  updateVisuals(dt) {
    const pl = this.pl, p = this.p; const root = pl.model.root; const head = pl.model.parts.head;
    const kinds = this.eyeKinds(); const b = this.beast();
    const sig = [pl.model.root.uuid, kinds.map(k => k + eyeStage(p, k)).join(','), this.sageT > 0, this.cloak && b ? p.powers.beast : '', this.gate ? this.gateColor() : 0, p.title, p.name, p.equipment.armor, JSON.stringify(p.rin && p.rin.eye), JSON.stringify(p.customEye || 0), this.cloak ? this.trust() >= 60 : 0, this.form, this.tailN].join('|');
    if (sig !== this.sig) {
      this.sig = sig;
      if (this.overlay && this.overlay.parent) this.overlay.parent.remove(this.overlay);
      if (this.aura && this.aura.parent) this.aura.parent.remove(this.aura);
      if (this.plate && this.plate.parent) this.plate.parent.remove(this.plate);
      if (this.coat) { for (const c of this.coat) if (c.parent) c.parent.remove(c); this.coat = null; }
      const ck = this.coatKind(); if (ck) this.coat = buildCoat(pl.model, ck);
      this.overlay = this.buildEyes(kinds, this.sageT > 0 || this.formHasSage(), this.cloak && this.form && this.form !== 'v1' ? this.form : (this.cloak ? 'v1' : '')); head.add(this.overlay);
      this.aura = this.buildAura(b); if (this.aura) root.add(this.aura);
      this.plate = null;
      if (p.title) { this.plate = textSprite(`${p.name} · ${p.title}`, { color: '#ffcf4a', size: 30 }); this.plate.position.y = 2.35; root.add(this.plate); }
    }
    if (this.plate) { const cd = this.game.camera.position.distanceTo(pl.pos); this.plate.visible = cd > 3.5 && cd < 30; }
    if (this.aura) {
      const s = 1 + Math.sin(this.t * 9) * 0.05; this.aura.userData.shell.scale.set(0.95 * s, 1.35 * s, 0.95 * s);
      this.aura.userData.shell.material.opacity = (this.aura.userData.op || 0.2) - 0.04 + Math.sin(this.t * 13) * 0.05;
      if (this.aura.userData.glow) this.aura.userData.glow.material.opacity = 0.2 + Math.sin(this.t * 7) * 0.06;
      const no = Math.floor(this.orbs); this.orbMesh.forEach((o, i) => { o.visible = i < no; const a = this.t * 1.6 + i / 9 * Math.PI * 2; o.position.set(Math.cos(a) * 0.75, 1.55 + Math.sin(this.t * 3 + i) * 0.06, -0.35 + Math.sin(a) * 0.35); });
      this.tails.forEach((t, i) => { t.rotation.y = Math.sin(this.t * 4 + i) * 0.5 + (i - (this.tails.length - 1) / 2) * 0.35; t.rotation.x = -0.9 + Math.sin(this.t * 3 + i * 1.7) * 0.2; });
    }
    if (this.overlay) { for (const s of this.overlay.userData.glows) s.material.opacity = 0.75 + Math.sin(this.t * 6) * 0.2; for (const e of this.overlay.children) if (e.userData.spin) e.rotation.z = this.t * 0.8; }
    // v1.120.18: x-ray sight (Byakugan, Rinnegan, Jougan…) is the eye-abilities chunk now: see-through silhouettes instead of dots (game/eyeHost.js)
  }
  glow(color, size) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 })); s.scale.setScalar(size); return s; }
  coatKind() { const f = this.cloak ? this.form : null; if (f === 'kcm2' || f === 'sagekcm') return 'kcm2'; if (f === 'so6p') return 'so6p'; if (f === 'baryon') return 'baryon'; if (this.sageT > 0 || this.sageCloak()) return 'sage'; return null; }
  buildEyes(kinds, sage, fox) {
    const g = new THREE.Group(); g.userData.glows = [];
    if (!kinds.length && !sage && !fox) return g;
    [-1, 1].forEach((sx, idx) => {
      const kind = kinds.length ? (kinds[idx] || kinds[0]) : (fox && !sage ? 'fox' : 'sage');
      const def0 = DOJUTSU[kind] || (kind === 'fox' ? { color: fox === 'baryon' ? '#ffffff' : fox === 'v1' ? '#ff2a10' : '#ff8a10', pattern: 'slit' } : sage && fox && fox !== 'v1' ? { color: '#ffd23a', pattern: 'slit' } : { color: '#ffb020', pattern: 'slit' }); const ov = kind === 'rinshogan' && this.p.rin && this.p.rin.eye;
      const ce = kind === 'customeye' && this.p.customEye; const def = ov ? { ...def0, color: ov.c1 || def0.color, color2: ov.c2 || def0.color2 } : ce ? { ...def0, color: ce.color || def0.color, pattern: ce.pattern || 'tomoe' } : def0; const col = new THREE.Color(def.color).getHex();
      const stage = kinds.length ? eyeStage(this.p, kind) : 1;
      const e = new THREE.Group(); e.position.set(sx * 0.09, 0.065, 0.252); g.add(e);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.04, 18), basic(col)); disc.scale.set(1, 1.22, 1); e.add(disc);
      const dot = (r, x, y) => { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 10), black()); d.position.set(x, y, 0.002); e.add(d); return d; };
      const pat = def.pattern;
      if (pat === 'tomoe') { dot(0.011, 0, 0); for (let i = 0; i < stage; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 3; dot(0.008, Math.cos(a) * 0.024, Math.sin(a) * 0.024 * 1.2); } }
      else if (pat === 'pinwheel') { dot(0.01, 0, 0); for (let i = 0; i < 3; i++) { const blade = new THREE.Mesh(new THREE.CircleGeometry(0.03, 3), black()); blade.scale.set(1, 0.35, 1); blade.rotation.z = i * Math.PI * 2 / 3; blade.position.z = 0.001; e.add(blade); } }
      else if (pat === 'rings') { for (const r of [0.012, 0.022, 0.033]) { const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.0035, 18), black()); ring.position.z = 0.002; e.add(ring); } dot(0.005, 0, 0); }
      else if (pat === 'veins') { for (let i = 0; i < 3; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, 0.002), basic(0x6a5a8a)); v.position.set(sx * 0.06, 0.02 - i * 0.018, -0.01); v.rotation.z = sx * (0.3 - i * 0.3); e.add(v); } }
      else if (pat === 'slit') { dot(0.006, 0, 0).scale.set(3, 0.7, 1); }
      else if (pat === 'cycle') { // Rinshogan: concentric cycle rings; Divine stage turns the core dark violet with a 6-point ring
        const c2 = new THREE.Color(def.color2 || '#4a1080').getHex();
        if (stage >= 4) { const core = new THREE.Mesh(new THREE.CircleGeometry(0.026, 18), basic(c2)); core.position.z = 0.001; e.add(core); }
        for (let i = 0; i < Math.min(3, stage); i++) { const r = 0.011 + i * 0.009; const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.0028, 20), black()); ring.position.z = 0.002; e.add(ring); }
        const n = stage >= 4 ? 6 : stage >= 3 ? 3 : 0; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.3; dot(0.0042, Math.cos(a) * 0.031, Math.sin(a) * 0.031 * 1.2); }
        dot(0.0055, 0, 0); e.userData.spin = true;
      }
      else if (pat === 'ems') { dot(0.011, 0, 0); for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; const bl = new THREE.Mesh(new THREE.CircleGeometry(0.03, 3), black()); bl.scale.set(1, 0.3, 1); bl.rotation.z = a; bl.position.z = 0.001; e.add(bl); const bl2 = new THREE.Mesh(new THREE.CircleGeometry(0.024, 3), black()); bl2.scale.set(1, 0.22, 1); bl2.rotation.z = a + Math.PI / 3; bl2.position.z = 0.0012; e.add(bl2); }
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.031, 0.034, 20), black()); ring.position.z = 0.002; e.add(ring); }
      else if (pat === 'rinnesh') { for (const r of [0.01, 0.019, 0.028]) { const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.0028, 20), black()); ring.position.z = 0.002; e.add(ring); }
        for (let k = 0; k < 9; k++) { const rr = 0.0145 + Math.floor(k / 3) * 0.009, a = (k % 3) * Math.PI * 2 / 3 + Math.floor(k / 3) * 0.6; dot(0.0035, Math.cos(a) * rr, Math.sin(a) * rr * 1.2); } dot(0.005, 0, 0); e.userData.spin = true; }
      else if (pat === 'tensei') { const st2 = new THREE.Mesh(new THREE.CircleGeometry(0.03, 6), basic(0xffffff)); st2.position.z = 0.001; st2.scale.set(0.7, 0.7, 1); e.add(st2);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.026, 0.001), black()); sp.position.set(Math.cos(a) * 0.022, Math.sin(a) * 0.026, 0.002); sp.rotation.z = a + Math.PI / 2; e.add(sp); } dot(0.006, 0, 0); e.userData.spin = true; }
      else if (pat === 'jougan') { const cut = new THREE.Mesh(new THREE.RingGeometry(0.008, 0.03, 20, 1, 0, Math.PI), basic(0xeaf6ff)); cut.position.z = 0.0015; cut.rotation.z = Math.PI / 4; e.add(cut);
        for (let i = 0; i < 4; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.003, 0.001), black()); v.rotation.z = i * Math.PI / 4; v.position.z = 0.002; e.add(v); } if (stage >= 2) { const r2 = new THREE.Mesh(new THREE.RingGeometry(0.031, 0.035, 20), basic(0x6ab8ff)); r2.position.z = 0.002; e.add(r2); } dot(0.005, 0, 0); }
      else if (pat === 'blood') { dot(0.009, 0, 0); const n2 = stage >= 2 ? 6 : 4; for (let i = 0; i < n2; i++) { const a = i / n2 * Math.PI * 2; const pt = new THREE.Mesh(new THREE.CircleGeometry(0.012, 3), black()); pt.scale.set(1.6, 0.45, 1); pt.position.set(Math.cos(a) * 0.02, Math.sin(a) * 0.024, 0.002); pt.rotation.z = a; e.add(pt); } }
      else if (pat === 'custom') { dot(0.01, 0, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; dot(0.006, Math.cos(a) * 0.024, Math.sin(a) * 0.029); } }
      else { dot(0.01, 0, 0); for (let i = 0; i < stage - 1; i++) { const ring = new THREE.Mesh(new THREE.RingGeometry(0.016 + i * 0.008, 0.019 + i * 0.008, 18), black()); ring.position.z = 0.002; e.add(ring); } }
      const gl = this.glow(col, 0.16); gl.position.z = 0.02; e.add(gl); g.userData.glows.push(gl);
      if (sage) { // orange pigment around the eyes
        const m = basic(0xff7a10);
        const under = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.006), m); under.position.set(0, -0.05, -0.002); e.add(under);
        const lid = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.026, 0.006), m); lid.position.set(sx * 0.01, 0.055, -0.004); lid.rotation.z = sx * -0.25; e.add(lid);
        const side = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.006), m); side.position.set(sx * 0.06, 0, -0.004); e.add(side);
      }
    });
    return g;
  }
  buildAura(b) {
    this.tails = []; this.orbMesh = [];
    const form = this.cloak && b ? (this.form || 'v1') : null;
    const color = form ? this.formColor() : this.gate ? this.gateColor() : null; if (color === null) return null;
    const g = new THREE.Group(); const v2 = form === 'v1' && this.tailN >= 4;
    const op = form === 'baryon' ? 0.3 : v2 ? 0.42 : form && form !== 'v1' ? 0.2 : 0.2; g.userData.op = op;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), basic(color, { transparent: true, opacity: op, depthWrite: false }));
    shell.position.y = 1.05; g.add(shell); g.userData.shell = shell;
    if (!form) return g;
    const add = (geo, mat, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; m.rotation.z = rz; g.add(m); return m; };
    const tail = (n, len, rad, mat, y = 0.95) => { for (let i = 0; i < n; i++) { const piv = new THREE.Group(); piv.position.set(0, y, -0.25); const t = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 6), mat); t.position.y = len / 2; piv.add(t); g.add(piv); this.tails.push(piv); } };
    if (form === 'v1') { // Version 1 (1-3 tails, orange bubbling chakra + fox ears) / Version 2 (4-7, dark crimson shroud)
      const tm = basic(v2 ? 0x8a0614 : color, { transparent: true, opacity: v2 ? 0.95 : 0.9 });
      tail(this.tailN, 1.35 + this.tailN * 0.08, 0.17, tm);
      const core = basic(v2 ? 0xff3a2a : 0xffd27a, { transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }); for (const piv of this.tails) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1.2 + this.tailN * 0.07, 5), core); c.position.y = (1.2 + this.tailN * 0.07) / 2; piv.add(c); }
      for (const sx of [-1, 1]) add(new THREE.ConeGeometry(0.07, 0.3, 5), tm, sx * 0.15, 2.02, 0, 0, sx * -0.3);
      if (v2) { const sk = add(new THREE.SphereGeometry(0.5, 12, 10), basic(0x1a0204, { transparent: true, opacity: 0.35, depthWrite: false }), 0, 1.05, 0); sk.scale.set(0.75, 1.55, 0.6); }
      return g;
    }
    // Kurama forms: a tight glowing body shell + black seal marks
    const glowCol = form === 'baryon' ? 0xff3a10 : form === 'so6p' ? 0xfff2b0 : 0xffc21a;
    const glow = add(new THREE.SphereGeometry(0.5, 14, 12), basic(glowCol, { transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 1.0, 0); glow.scale.set(0.72, 1.75, 0.58); g.userData.glow = glow;
    const blk = basic(0x050505);
    if (form !== 'baryon') {
      for (const y of [0.78, 1.18]) add(new THREE.TorusGeometry(0.29, 0.03, 4, 20), blk, 0, y, 0, Math.PI / 2);
      add(new THREE.TorusGeometry(0.2, 0.025, 4, 20), blk, 0, 1.5, 0, Math.PI / 2);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const mg = add(new THREE.SphereGeometry(0.06, 8, 6), blk, Math.cos(a) * 0.23, 1.5, Math.sin(a) * 0.23); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 5), blk); tl.position.set(0.04, -0.06, 0); tl.rotation.z = 0.7; mg.add(tl); }
      for (const sx of [-1, 1]) add(new THREE.SphereGeometry(0.045, 6, 5), blk, sx * 0.17, 1.0, 0.16);
    }
    if (form === 'kcm1') { // flame tufts on the shoulders + one golden tail tuft
      const fm = basic(0xffe060, { transparent: true, opacity: 0.8 }); for (const sx of [-1, 1]) add(new THREE.ConeGeometry(0.08, 0.35, 5), fm, sx * 0.3, 1.62, -0.05, 0, sx * -0.5); tail(1, 0.5, 0.1, fm, 0.9);
    }
    if (form === 'kcm2' || form === 'sagekcm') { // link coat look: 9 short golden flame tails, horn-like hair flames
      const fm = basic(form === 'sagekcm' ? 0xff8a10 : 0xffd84a, { transparent: true, opacity: 0.95 }); tail(9, 1.15, 0.11, fm, 0.85);
      const fc = basic(0xfff4c0, { transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }); for (const piv of this.tails) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 1.0, 5), fc); c.position.y = 0.5; piv.add(c); }
      for (const sx of [-1, 1]) add(new THREE.ConeGeometry(0.06, 0.32, 5), fm, sx * 0.14, 2.0, -0.02, 0, sx * -0.35);
    }
    if (form === 'so6p') { // nine Truth-Seeking Orbs float behind the back
      const om = toon(0x060606); for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), om); g.add(o); this.orbMesh.push(o); }
      add(new THREE.TorusGeometry(0.42, 0.025, 6, 30), basic(0xffe9a0), 0, 2.15, -0.12, Math.PI / 2 - 0.2);
    }
    if (form === 'baryon') { // two long flame "ears" + a hot orange shroud
      const hm = basic(0xff5a1a, { transparent: true, opacity: 0.9 }); for (const sx of [-1, 1]) add(new THREE.ConeGeometry(0.08, 0.7, 6), hm, sx * 0.13, 2.25, -0.02, -0.15, sx * -0.12);
      tail(2, 0.9, 0.12, hm, 0.95);
    }
    return g;
  }
}

// Toad Sage Cloak: red-orange haori with a black flame hem (original procedural art). Panels hang from the torso pivot, sleeves on the shoulders.
let coatTex = null;
function flameTex() {
  if (coatTex) return coatTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ff5a1a'); gr.addColorStop(1, '#d8360f'); g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  g.fillStyle = '#120808'; g.fillRect(0, 236, 128, 20);
  g.beginPath(); g.moveTo(0, 256);
  for (let i = 0; i <= 8; i++) { const x = i * 16; const hgt = 150 + ((i * 37) % 5) * 12; g.quadraticCurveTo(x + 4, 256 - hgt * 0.45, x + 8, 256 - hgt * 0.5); g.quadraticCurveTo(x + 12, 256 - hgt * 0.3, x + 16, 240); }
  g.lineTo(128, 256); g.closePath(); g.fill();
  g.fillStyle = '#ffd24a'; g.fillRect(0, 0, 128, 5);
  coatTex = new THREE.CanvasTexture(c); coatTex.colorSpace = THREE.SRGBColorSpace; return coatTex;
}
const coatTexs = {};
function formCoatTex(kind) {
  if (kind === 'sage') return flameTex();
  if (coatTexs[kind]) return coatTexs[kind];
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  const grad = (a, b) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, 128, 256); };
  if (kind === 'kcm2') { grad('#ffd84a', '#ff9a10'); g.strokeStyle = '#150a02'; g.lineWidth = 5; for (const x of [22, 64, 106]) { g.beginPath(); g.moveTo(x, 10); g.bezierCurveTo(x - 18, 90, x + 18, 160, x, 246); g.stroke(); } g.fillStyle = '#150a02'; g.fillRect(0, 238, 128, 18); }
  if (kind === 'so6p') { grad('#fffbea', '#f3d98a'); g.fillStyle = '#0a0a0a'; for (let i = 0; i < 4; i++) { const x = 16 + i * 32; g.beginPath(); g.arc(x, 26, 8, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(x + 6, 30); g.quadraticCurveTo(x + 10, 44, x - 2, 46); g.lineTo(x, 32); g.fill(); }
    g.beginPath(); g.moveTo(0, 256); for (let i = 0; i <= 8; i++) { const x = i * 16; g.quadraticCurveTo(x + 4, 196, x + 8, 190); g.quadraticCurveTo(x + 12, 210, x + 16, 240); } g.lineTo(128, 256); g.closePath(); g.fill(); g.fillStyle = '#e8b830'; g.fillRect(0, 0, 128, 6); }
  if (kind === 'baryon') { grad('#ff6a1a', '#7a1006'); g.fillStyle = 'rgba(255,214,90,.85)'; for (let i = 0; i < 10; i++) { const x = (i * 29) % 128, y = 60 + ((i * 53) % 170); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 26, x + 4, y - 48); g.quadraticCurveTo(x + 18, y - 22, x + 14, y); g.closePath(); g.fill(); } g.fillStyle = '#2a0402'; g.fillRect(0, 240, 128, 16); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; coatTexs[kind] = t; return t;
}
function buildSageCoat(model) { return buildCoat(model, 'sage'); }
function buildCoat(model, kind = 'sage') {
  const P = model.parts; const out = [];
  const m = new THREE.MeshToonMaterial({ map: formCoatTex(kind), side: THREE.DoubleSide, emissive: kind === 'sage' ? 0x000000 : kind === 'baryon' ? 0x3a0800 : 0x2a1a00 });
  const mk = (w, hgt, d, x, y, z, parent) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), m); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); out.push(mesh); return mesh; };
  const coat = new THREE.Group(); coat.name = kind === 'sage' ? 'sageCoat' : 'formCoat'; coat.userData.kind = kind; P.torso.add(coat); out.push(coat);
  mk(0.6, 1.2, 0.03, 0, -0.03, -0.17, coat); // back panel down to the knees
  for (const sx of [-1, 1]) { mk(0.18, 1.2, 0.03, sx * 0.21, -0.03, 0.16, coat); mk(0.03, 1.2, 0.32, sx * 0.3, -0.03, 0, coat); }
  if (kind === 'sage') { const fl = basic(0x0a0505); for (let i = 0; i < 9; i++) { const x = -0.27 + i * 0.0675; for (const z of [-0.19, 0.18]) { if (z > 0 && Math.abs(x) < 0.11) continue; const f = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16 + (i % 3) * 0.05, 4), fl); f.position.set(x, -0.6 + 0.08 + (i % 3) * 0.025, z); f.scale.z = 0.25; coat.add(f); out.push(f); } } const hem = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.37), fl); hem.position.y = -0.6; coat.add(hem); out.push(hem); }
  const collarCol = { sage: 0xff6a1a, kcm2: 0x150a02, so6p: 0xe8b830, baryon: 0xff8a2a }[kind];
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 5, 12), new THREE.MeshToonMaterial({ color: collarCol })); collar.rotation.x = Math.PI / 2; collar.position.y = 0.54; coat.add(collar);
  for (const arm of [P.armL, P.armR]) { const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.42, 8, 1, true), m); sl.position.y = -0.18; arm.sh.add(sl); out.push(sl); }
  return out;
}

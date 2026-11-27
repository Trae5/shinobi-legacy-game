// v1.116 runtime for the wave-2 special powers (core/w2.js): Six Paths Sage Mode buffs, Truth-Seeking Orbs, Resurrection.
import * as THREE from 'three';
import { basic } from './gfx.js';
import { sfx } from './audio.js';
import { bus } from '../core/events.js';
import { spawnProjectile } from './combat.js';
import { has } from '../core/w2.js';
export class W2Rt {
  constructor(game) { this.game = game; this.orbs = []; this.fireT = 0; this.revT = 0; this.t = 0; }
  get p() { return this.game.player && this.game.player.profile; }
  sixP() { const g = this.game; return has(this.p, 'sixpaths') && g.powers && g.powers.sageT > 0; }
  dmgMul(target, hit, fromPlayer, isPlayer) { const p = this.p; let m = 1; if (!p) return 1;
    if (fromPlayer) { if (has(p, 'sixchakra')) m *= 1.1; if (this.sixP()) m *= 1.9 / 1.5; }
    if (isPlayer && has(p, 'sixchakra')) m *= 0.9; return m; }
  speedMul() { return this.sixP() ? 1.25 : 1; }
  revive(pl) { const p = this.p; if (!has(p, 'resurrection') || this.revT > 0) return false; this.revT = 600; pl.hp = pl.maxHp * 0.5; pl.invulnT = Math.max(pl.invulnT || 0, 2); pl.dead = false;
    sfx.heal(); this.game.shake(0.6); this.game.fx.chakra(new THREE.Vector3(pl.pos.x, pl.pos.y + 1, pl.pos.z), 0xfff0a0);
    bus.emit('toast', { text: '✨ Resurrection! You rise again with 50% health (ready again in 10 min).', kind: 'good' }); return true; }
  update(dt) { this.t += dt; if (this.revT > 0) this.revT -= dt; const g = this.game, pl = g.player, p = this.p; if (!pl || !p) return;
    const want = has(p, 'sixchakra') && !pl.dead ? 4 : 0;
    // v1.121 MAP FIX (rg): the Six Paths chakra orbs (these were the 4 flat black balls around the head). Now a dark core with a soft
    // gold-violet glow shell, and they only show while a fight is near (an enemy within 22 m, or one just fired); idle they fade out.
    while (this.orbs.length < want) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), basic(0x14101c)); const sh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), basic(0xd9b8ff, { transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false })); o.add(sh); o.userData.sh = sh; o.visible = false; g.scene.add(o); this.orbs.push(o); }
    while (this.orbs.length > want) g.scene.remove(this.orbs.pop());
    if (want) { const near = !!g.nearestEnemy(pl.pos, 22) || this.fireT > 0.6; this.orbK = Math.max(0, Math.min(1, (this.orbK || 0) + (near ? dt * 3 : -dt * 1.5))); for (const o of this.orbs) { o.visible = this.orbK > 0.02; o.scale.setScalar(0.3 + 0.7 * this.orbK); o.userData.sh.material.opacity = 0.32 * this.orbK * (0.8 + 0.2 * Math.sin(this.t * 5)); } }
    this.orbs.forEach((o, i) => { const a = this.t * 1.6 + i / this.orbs.length * Math.PI * 2; o.position.set(pl.pos.x - Math.sin(pl.yaw || 0) * 0.7 + Math.cos(a) * 1.0, pl.pos.y + 1.9 + Math.sin(a * 2) * 0.15, pl.pos.z - Math.cos(pl.yaw || 0) * 0.7 + Math.sin(a) * 1.0); });
    if (!want) return; this.fireT -= dt; if (this.fireT > 0) return;
    const t = g.nearestEnemy(pl.pos, 16); if (!t) { this.fireT = 0.4; return; } this.fireT = this.sixP() ? 0.75 : 1.5;
    const o = this.orbs[Math.floor(this.t * 3) % this.orbs.length]; const from = o.position.clone(); const dir = new THREE.Vector3(t.pos.x - from.x, t.pos.y + 1 - from.y, t.pos.z - from.z).normalize();
    spawnProjectile(g, { pos: from, vel: dir.multiplyScalar(24), team: 'player', dmg: 10 + p.level * 0.6, radius: 0.4, life: 1.2, mesh: new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), basic(0x0a0a0e)), from: pl, knock: 4, homing: t,
      trail: (pr) => g.fx.emit(pr.pos, { n: 1, color: 0xfff0c0, speed: 1, life: 0.25, size: 0.25 }) }); }
  status() { const p = this.p; return { sixpaths: this.sixP(), orbs: this.orbs.length, revReady: has(p, 'resurrection') && this.revT <= 0, revT: Math.ceil(Math.max(0, this.revT)) }; }
}

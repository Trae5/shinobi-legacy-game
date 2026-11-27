// Base combat entity shared by the player and enemies.
import * as THREE from 'three';
import { groundAt, resolveCollision, inRiver } from '../core/terrain.js';

export const GRAVITY = 24;
let nextId = 1;
export class Fighter {
  constructor(game, { model, maxHp = 100, team = 'enemy', radius = 0.45, name = '' }) {
    this.id = nextId++; this.game = game; this.model = model; this.team = team; this.radius = radius; this.name = name;
    this.pos = new THREE.Vector3(); this.vy = 0; this.yaw = 0; this.grounded = true;
    this.knock = new THREE.Vector3(); this.maxHp = maxHp; this.hp = maxHp;
    this.state = 'idle'; this.t = 0; this.speedNow = 0; this.invulnT = 0; this.stunT = 0; this.blocking = false; this.dead = false; this.hitFlash = 0;
    if (model) game.scene.add(model.root);
  }
  setState(s) { if (this.state !== s) { this.state = s; this.t = 0; this.hitDone = false; } }
  forward(out = new THREE.Vector3()) { return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  faceTo(x, z, rate = 1) { const target = Math.atan2(x - this.pos.x, z - this.pos.z); let d = target - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, rate); }
  distTo(o) { return Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z); }
  inFront(o, cos = 0.35) { const f = this.forward(); const dx = o.pos.x - this.pos.x, dz = o.pos.z - this.pos.z, d = Math.hypot(dx, dz) || 1; return (dx * f.x + dz * f.z) / d > cos; }
  physics(dt, moveX, moveZ) {
    // knockback decays
    const sm = this.celSlowT > 0 ? 0.45 : 1; // v1.116 Ryukami: Celestial Chains / Heavenly Realm slow
    this.pos.x += (moveX * sm + this.knock.x) * dt; this.pos.z += (moveZ * sm + this.knock.z) * dt;
    this.knock.multiplyScalar(Math.max(0, 1 - dt * 6));
    resolveCollision(this.pos, this.colR || this.radius); // colR: the full beast's body is its hitbox (radius) but it still walks on the shinobi's footprint
    const g0 = groundAt(this.pos.x, this.pos.z); const g = this.game.ck ? this.game.ck.floor(this.pos, g0) : g0; // v1.118 clan pack ledges
    this.vy -= GRAVITY * dt; this.pos.y += this.vy * dt;
    const wasAir = !this.grounded;
    if (this.pos.y <= g) { this.pos.y = g; this.vy = Math.max(0, this.vy); this.grounded = true; if (wasAir && this.onLand) this.onLand(); }
    else if (this.pos.y > g + 0.05) this.grounded = false;
    this.inWater = inRiver(this.pos.x, this.pos.z);
  }
  syncModel(dt) {
    if (!this.model) return;
    this.model.root.position.copy(this.pos); this.model.root.rotation.y = this.yaw;
    this.model.animate(dt, { speed: this.speedNow, state: this.state, t: this.t, grounded: this.grounded });
    if (this.tag) { const cd = this.game.camera.position.distanceTo(this.pos); this.tag.visible = cd > 4.5 && cd < (this.isBoss ? 40 : 18); }
    this.model.parts.blob.position.y = Math.max(0.03, groundAt(this.pos.x, this.pos.z) - this.pos.y + 0.03);
  }
  remove() { if (this.model) this.game.scene.remove(this.model.root); }
}

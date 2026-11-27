// Damage resolution, projectiles and jutsu effects.
import * as THREE from 'three';
import { bus } from '../core/events.js';
import { clampHit } from '../core/caps.js';
import { groundAt } from '../core/terrain.js';
import { sfx } from './audio.js';
import { basic, toon } from './gfx.js';

const V = new THREE.Vector3();

// hit: { dmg, from, crit, knock (number), stun, kind, hurtTime, ignoreBlock }
export function applyHit(game, target, hit) {
  if (target.dead) return 'dead';
  const p = target.pos; const at = V.set(p.x, p.y + 1.2, p.z); const pw = game.powers;
  const pre = pw ? pw.preHit(target, hit) : null; // 'immune' (god mode) or a Rin label: Predicted / Reflected / Phased
  if (pre) { bus.emit('dmg', { pos: at.clone(), text: pre === 'immune' ? 'Immune' : pre, kind: 'miss' }); return 'evade'; }
  if (target.invulnT > 0) { if (pw) pw.onEvade(target, hit); bus.emit('dmg', { pos: at.clone(), text: 'Evade', kind: 'miss' }); return 'evade'; }
  let dmg = hit.dmg * (pw ? pw.dmgMul(target, hit) : 1);
  if (target.blocking && !hit.ignoreBlock && hit.from && target.inFront(hit.from, 0.0)) {
    if (target.onBlock && !target.onBlock(dmg)) { /* guard break handled by target */ }
    else { dmg *= 0.25; game.fx.block(at); sfx.block(); bus.emit('dmg', { pos: at.clone(), text: Math.max(1, Math.round(dmg)) + '', kind: 'block' }); target.hp -= dmg; if (pw) pw.postHit(target, hit, dmg, 'block'); afterHit(game, target, hit, true); return 'block'; }
  }
  if (target.armor) dmg *= 1 - target.armor;
  dmg = clampHit(Math.max(1, dmg));
  target.hp -= dmg;
  game.fx.hit(at, hit.crit); hit.crit ? sfx.crit() : sfx.hit();
  if (game.juice) game.juice.hit(target, hit, dmg, at); // v1.120.10 juice: element sparks, hit-stop, shake, hit sound
  bus.emit('dmg', { pos: at.clone(), text: Math.round(dmg) + (hit.crit ? '!' : ''), kind: target.team === 'player' ? 'hurt' : (hit.crit ? 'crit' : 'hit') });
  if (hit.from && hit.knock) { V.set(p.x - hit.from.pos.x, 0, p.z - hit.from.pos.z).normalize().multiplyScalar(hit.knock); target.knock.add(V); }
  if (hit.launch && target.grounded) { target.vy = hit.launch; target.grounded = false; }
  if (hit.stun) target.stunT = Math.max(target.stunT, hit.stun);
  if (pw) pw.postHit(target, hit, dmg, 'hit');
  afterHit(game, target, hit, false);
  if (target.onHurt && !target.dead) target.onHurt(hit);
  if (hit.from === game.player) game.hitstop = Math.max(game.hitstop, hit.crit ? 0.07 : 0.035);
  return 'hit';
}
function afterHit(game, target, hit) {
  if (target.sbBeast && target.hp < 1) target.hp = 1; // v1.116 a tailed beast can only be sealed, never killed
  if (target.ckNoDie && target.hp < 1) target.hp = 1; // drop 2: a quest boss that can't fall before its last phase
  if (target.hp <= 0 && !target.dead) { target.hp = 0; if (target.onDeath) target.onDeath(hit); }
}

// ---- projectiles ----
export function spawnProjectile(game, o) {
  const pr = { pos: o.pos.clone(), vel: o.vel.clone(), team: o.team, dmg: o.dmg, radius: o.radius || 0.4, life: o.life || 2, mesh: o.mesh, from: o.from,
    pierce: !!o.pierce, hit: new Set(), onHit: o.onHit, onEnd: o.onEnd, homing: o.homing || null, trail: o.trail, spin: o.spin || 0, knock: o.knock || 4, stun: o.stun || 0, crit: o.crit };
  if (pr.mesh) { pr.mesh.position.copy(pr.pos); game.scene.add(pr.mesh); }
  game.projectiles.push(pr); return pr;
}
export function updateProjectiles(game, dt) {
  const list = game.projectiles;
  for (let i = list.length - 1; i >= 0; i--) {
    const pr = list[i]; pr.life -= dt;
    if (pr.homing && !pr.homing.dead) {
      V.set(pr.homing.pos.x, pr.homing.pos.y + 1, pr.homing.pos.z).sub(pr.pos).normalize().multiplyScalar(pr.vel.length());
      pr.vel.lerp(V, Math.min(1, dt * 4));
    }
    pr.pos.addScaledVector(pr.vel, dt);
    if (pr.mesh) { pr.mesh.position.copy(pr.pos); if (pr.spin) pr.mesh.rotation.y += pr.spin * dt; }
    if (pr.trail) pr.trail(pr, dt);
    if (game.juice) game.juice.trail(pr, dt); // v1.120.10 juice: projectile trails
    let done = pr.life <= 0;
    if (pr.pos.y < groundAt(pr.pos.x, pr.pos.z) + 0.1) done = true;
    if (!done) {
      for (const f of game.fightersOf(pr.team === 'player' ? 'enemy' : 'player')) {
        if (f.dead || pr.hit.has(f)) continue;
        const dx = f.pos.x - pr.pos.x, dz = f.pos.z - pr.pos.z, dy = (f.pos.y + 1) - pr.pos.y;
        if (dx * dx + dz * dz < (pr.radius + f.radius) ** 2 && Math.abs(dy) < 1.3 + pr.radius) {
          pr.hit.add(f);
          if (pr.onHit) pr.onHit(pr, f); else applyHit(game, f, { dmg: pr.dmg, from: pr.from, knock: pr.knock, stun: pr.stun, kind: 'proj', crit: pr.crit });
          if (!pr.pierce) { done = true; break; }
        }
      }
    }
    if (done) { if (pr.onEnd) pr.onEnd(pr); if (pr.mesh) { game.scene.remove(pr.mesh); } list.splice(i, 1); }
  }
}

export function shurikenMesh(color = 0xc9ced8) {
  const g = new THREE.Group(); const m = toon(color);
  for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.36, 3), m); b.rotation.z = Math.PI / 2; b.rotation.y = k * Math.PI / 2; b.position.set(Math.cos(k * Math.PI / 2) * 0.12, 0, -Math.sin(k * Math.PI / 2) * 0.12); g.add(b); }
  return g;
}
export function throwShuriken(game, from, dir, { team, dmg, speed = 26, color }) {
  sfx.throwStar();
  const start = V.set(from.pos.x, from.pos.y + 1.25, from.pos.z).addScaledVector(dir, 0.6).clone();
  spawnProjectile(game, { pos: start, vel: dir.clone().multiplyScalar(speed), team, dmg, radius: 0.35, life: 1.2, mesh: shurikenMesh(color), from, spin: 30, knock: 2 });
}

// AoE helper
export function aoe(game, center, radius, team, hitFn) {
  for (const f of game.fightersOf(team === 'player' ? 'enemy' : 'player')) {
    if (f.dead) continue; const d = Math.hypot(f.pos.x - center.x, f.pos.z - center.z);
    if (d < radius + f.radius && Math.abs(f.pos.y - center.y) < 3) hitFn(f, d);
  }
}

export function sphereFx(color, r, opacity = 0.85) { return new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), basic(color, { transparent: true, opacity, depthWrite: false })); }

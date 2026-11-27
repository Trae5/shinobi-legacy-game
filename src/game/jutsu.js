// Gameplay effect for each jutsu id. Called by the player controller when a cast resolves.
import * as THREE from 'three';
import { JUTSU, ELEMENTS } from '../core/data.js';
import { applyHit, spawnProjectile, aoe, sphereFx } from './combat.js';
import { sfx } from './audio.js';
import { basic, toon } from './gfx.js';
import { groundAt } from '../core/terrain.js';

const tmp = new THREE.Vector3();
function aimDir(game, pl, range = 24) {
  const t = game.nearestEnemy(pl.pos, range, pl.forward(), 0.5);
  const d = new THREE.Vector3();
  if (t) { d.set(t.pos.x - pl.pos.x, (t.pos.y + 1) - (pl.pos.y + 1.2), t.pos.z - pl.pos.z).normalize(); pl.faceTo(t.pos.x, t.pos.z); }
  else pl.forward(d);
  return d;
}
function chest(pl, dir, off = 0.8) { return new THREE.Vector3(pl.pos.x, pl.pos.y + 1.25, pl.pos.z).addScaledVector(dir, off); }

export const JUTSU_FX = {
  fireball(game, pl, jm) {
    const dir = aimDir(game, pl); sfx.fire();
    const mesh = sphereFx(0xff7a2a, 0.7); mesh.add(sphereFx(0xffe070, 0.45, 1));
    const explode = (pr) => {
      sfx.boom(); game.fx.fire(pr.pos, 50); game.shake(0.35);
      const ring = sphereFx(0xff6a2a, 1, 0.6); ring.position.copy(pr.pos);
      game.fx.addMesh(ring, 0.4, (m, t) => { m.scale.setScalar(1 + t * 10); m.material.opacity = 0.6 * (1 - t / 0.4); });
      aoe(game, pr.pos, 4, 'player', (f) => applyHit(game, f, { dmg: 42 * jm, from: pl, knock: 9, kind: 'jutsu', launch: 5 }));
    };
    spawnProjectile(game, { pos: chest(pl, dir), vel: dir.multiplyScalar(19), team: 'player', dmg: 0, radius: 0.8, life: 1.5, mesh, from: pl,
      onHit: (pr) => { pr.life = 0; }, onEnd: explode, trail: (pr) => game.fx.fire(pr.pos, 3) });
  },
  windblade(game, pl, jm) {
    const dir = aimDir(game, pl); sfx.wind(); dir.y = 0; dir.normalize();
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.12, 4, 18, Math.PI), basic(0xb8fff0, { transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    mesh.rotation.order = 'YXZ';
    const g = new THREE.Group(); g.add(mesh); mesh.rotation.x = -Math.PI / 2; mesh.rotation.z = Math.PI; g.rotation.y = Math.atan2(dir.x, dir.z); 
    spawnProjectile(game, { pos: chest(pl, dir, 1.2), vel: dir.multiplyScalar(24), team: 'player', dmg: 0, radius: 1.4, life: 1.0, mesh: g, from: pl, pierce: true,
      onHit: (pr, f) => applyHit(game, f, { dmg: 30 * jm, from: pl, knock: 7, kind: 'jutsu' }), trail: (pr) => game.fx.emit(pr.pos, { n: 2, color: 0xc8fff2, speed: 1, life: 0.4, size: 0.5 }) });
  },
  substitution(game, pl) {
    sfx.poof(); const from = pl.pos.clone(); game.fx.smoke(tmp.set(from.x, from.y + 1, from.z));
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.6, 8), toon(0x8a5a2a)); log.position.set(from.x, from.y + 0.8, from.z);
    game.fx.addMesh(log, 3.5, (m, t) => { if (t > 3.2) m.scale.setScalar(Math.max(0.01, (3.5 - t) / 0.3)); });
    game.decoy = { pos: from.clone(), until: game.time + 3.5, radius: 0.5 };
    const t = game.nearestEnemy(pl.pos, 14);
    if (t) { const f = t.forward(); pl.pos.set(t.pos.x - f.x * 2.2, 0, t.pos.z - f.z * 2.2); pl.faceTo(t.pos.x, t.pos.z, 1); }
    else { const f = pl.forward(); pl.pos.x -= f.x * 6; pl.pos.z -= f.z * 6; }
    pl.pos.y = groundAt(pl.pos.x, pl.pos.z) + 0.2; pl.invulnT = Math.max(pl.invulnT, 1.0);
    game.fx.smoke(tmp.set(pl.pos.x, pl.pos.y + 1, pl.pos.z), 14);
    for (const e of game.enemies) if (!e.dead && e.distTo({ pos: from }) < 16) e.distracted = 2.5;
  },
  phoenix(game, pl, jm) {
    sfx.fire(); const f = pl.forward();
    const targets = game.enemies.filter(e => !e.dead && e.distTo(pl) < 26).sort((a, b) => a.distTo(pl) - b.distTo(pl));
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.35; const dir = new THREE.Vector3(f.x * Math.cos(a) - f.z * Math.sin(a), 0.15, f.x * Math.sin(a) + f.z * Math.cos(a)).normalize();
      const mesh = sphereFx(0xff4a2a, 0.35); mesh.add(sphereFx(0xffd080, 0.2, 1));
      spawnProjectile(game, { pos: chest(pl, dir), vel: dir.multiplyScalar(16), team: 'player', dmg: 20 * jm, radius: 0.5, life: 2.2, mesh, from: pl, knock: 3,
        homing: targets.length ? targets[i % targets.length] : null, trail: (pr) => game.fx.fire(pr.pos, 1), onEnd: (pr) => game.fx.fire(pr.pos, 10) });
    }
  },
  rotation(game, pl, jm) {
    sfx.spiral(); pl.invulnT = Math.max(pl.invulnT, 0.9); pl.spinT = 0.9;
    const dome = sphereFx(0xcfe0ff, 1, 0.45); dome.position.set(pl.pos.x, pl.pos.y + 1, pl.pos.z);
    game.fx.addMesh(dome, 0.9, (m, t) => { m.position.set(pl.pos.x, pl.pos.y + 1, pl.pos.z); m.scale.setScalar(Math.min(4.2, 1 + t * 12)); m.rotation.y += 0.5; m.material.opacity = 0.45 * (1 - t / 0.9) + 0.1; });
    aoe(game, pl.pos, 5, 'player', (f) => applyHit(game, f, { dmg: 34 * jm, from: pl, knock: 18, kind: 'jutsu', launch: 6, ignoreBlock: true }));
    // reflect enemy projectiles
    for (const pr of game.projectiles) if (pr.team !== 'player' && pr.pos.distanceTo(pl.pos) < 6) pr.life = 0;
  },
  spiral(game, pl, jm) {
    sfx.spiral(); const dir = aimDir(game, pl, 14); dir.y = 0; dir.normalize();
    const orb = sphereFx(0x5ab8ff, 0.45, 0.9); orb.add(sphereFx(0xffffff, 0.28, 1));
    pl.dashT = 0.45; pl.dashDir = dir.clone(); pl.dashSpeed = 22; pl.invulnT = Math.max(pl.invulnT, 0.45);
    let hitOnce = false;
    game.fx.addMesh(orb, 0.5, (m, t) => {
      const f = pl.forward(); m.position.set(pl.pos.x + f.x * 0.9, pl.pos.y + 1.1, pl.pos.z + f.z * 0.9); m.rotation.y += 0.6; m.scale.setScalar(1 + Math.sin(t * 60) * 0.08);
      game.fx.emit(m.position, { n: 2, color: 0x9fd8ff, speed: 3, life: 0.25, size: 0.3 });
      if (!hitOnce) aoe(game, m.position, 1.4, 'player', (e) => {
        if (hitOnce) return; hitOnce = true; pl.dashT = 0;
        applyHit(game, e, { dmg: 75 * jm, from: pl, knock: 24, kind: 'jutsu', launch: 7, ignoreBlock: true, crit: true });
        sfx.boom(); game.shake(0.5); const b = sphereFx(0x5ab8ff, 1, 0.7); b.position.copy(m.position);
        game.fx.addMesh(b, 0.35, (mm, tt) => { mm.scale.setScalar(1 + tt * 14); mm.material.opacity = 0.7 * (1 - tt / 0.35); });
      });
    });
  },
  shadowbind(game, pl, jm) {
    sfx.shadow();
    const disk = new THREE.Mesh(new THREE.CircleGeometry(1, 32), basic(0x0a0a10, { transparent: true, opacity: 0.75, depthWrite: false })); disk.rotation.x = -Math.PI / 2;
    disk.position.set(pl.pos.x, pl.pos.y + 0.06, pl.pos.z);
    game.fx.addMesh(disk, 3.6, (m, t) => { m.scale.setScalar(Math.min(9, 1 + t * 22)); if (t > 3.2) m.material.opacity = 0.75 * (3.6 - t) / 0.4; });
    aoe(game, pl.pos, 9, 'player', (f) => { applyHit(game, f, { dmg: 12 * jm, from: pl, kind: 'jutsu', ignoreBlock: true }); f.stunT = Math.max(f.stunT, f.isBoss ? 2 : 3.5); f.bound = true; });
  },
  grove(game, pl, jm) {
    sfx.heal(); const heal = pl.maxHp * 0.3; pl.hp = Math.min(pl.maxHp, pl.hp + heal);
    game.fx.chakra(new THREE.Vector3(pl.pos.x, pl.pos.y + 1, pl.pos.z), 0x8aff8a);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2; const x = pl.pos.x + Math.cos(a) * 3.8, z = pl.pos.z + Math.sin(a) * 3.8; const y = groundAt(x, z);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 3.2, 6), toon(0x7a5230)); pillar.position.set(x, y - 1.6, z);
      game.fx.addMesh(pillar, 2.2, (m, t) => { m.position.y = y - 1.6 + Math.min(1, t * 6) * 3.2 - (t > 1.8 ? (t - 1.8) * 8 : 0); });
    }
    aoe(game, pl.pos, 5.5, 'player', (f) => applyHit(game, f, { dmg: 26 * jm, from: pl, knock: 6, kind: 'jutsu', launch: 8 }));
  },
  bonedance(game, pl, jm) {
    sfx.bone(); pl.buffs.bone = 8;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2; const x = pl.pos.x + Math.cos(a) * 3, z = pl.pos.z + Math.sin(a) * 3; const y = groundAt(x, z);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.4, 5), toon(0xf2ecd8)); sp.position.set(x, y - 1.2, z); sp.rotation.z = Math.cos(a) * -0.4; sp.rotation.x = Math.sin(a) * 0.4;
      game.fx.addMesh(sp, 1.4, (m, t) => { m.position.y = y - 1.2 + Math.min(1, t * 9) * 1.9 - (t > 1.1 ? (t - 1.1) * 6 : 0); });
    }
    aoe(game, pl.pos, 4.2, 'player', (f) => applyHit(game, f, { dmg: 30 * jm, from: pl, knock: 8, kind: 'jutsu', launch: 6 }));
  },
};
// ---- power jutsu (dojutsu / tailed beast) ----
Object.assign(JUTSU_FX, {
  amaterasu(game, pl, jm) {
    // black flames: an instant hit on the target, then a long burn (ticks handled by game.powers)
    sfx.fire(); const t = game.nearestEnemy(pl.pos, 30, pl.forward(), 0.2) || game.nearestEnemy(pl.pos, 30);
    const burn = (f) => { applyHit(game, f, { dmg: 10 * jm, from: pl, kind: 'jutsu', ignoreBlock: true }); f.burn = { t: 6, dps: 14 * jm, tick: 0 }; };
    if (t) { pl.faceTo(t.pos.x, t.pos.z, 1); burn(t); game.fx.emit(tmp.set(t.pos.x, t.pos.y + 1.2, t.pos.z), { n: 40, color: 0x8a2ab0, color2: 0x3a0a50, speed: 3, up: 2, life: 0.9, size: 1.1, gravity: -3 }); }
    else { const f = pl.forward(); game.fx.emit(tmp.set(pl.pos.x + f.x * 6, pl.pos.y + 1, pl.pos.z + f.z * 6), { n: 30, color: 0x8a2ab0, color2: 0x3a0a50, speed: 2, up: 2, life: 0.8, size: 1, gravity: -3 }); }
    game.shake(0.2);
  },
  push(game, pl, jm) {
    sfx.boom(); game.shake(0.6);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.18, 6, 32), basic(0xd8c8ff, { transparent: true, opacity: 0.8 })); ring.rotation.x = Math.PI / 2; ring.position.set(pl.pos.x, pl.pos.y + 1, pl.pos.z);
    game.fx.addMesh(ring, 0.6, (m, t) => { m.scale.setScalar(1 + t * 20); m.material.opacity = 0.8 * (1 - t / 0.6); });
    const dome = sphereFx(0xb48cff, 1, 0.35); dome.position.set(pl.pos.x, pl.pos.y + 1, pl.pos.z);
    game.fx.addMesh(dome, 0.45, (m, t) => { m.scale.setScalar(1 + t * 24); m.material.opacity = 0.35 * (1 - t / 0.45); });
    aoe(game, pl.pos, 11, 'player', (f) => applyHit(game, f, { dmg: 40 * jm, from: pl, knock: 34, kind: 'jutsu', launch: 7, ignoreBlock: true }));
    for (const pr of game.projectiles) if (pr.team !== 'player' && pr.pos.distanceTo(pl.pos) < 12) { pr.vel.multiplyScalar(-1.2); pr.team = 'player'; pr.from = pl; }
    pl.invulnT = Math.max(pl.invulnT, 0.4);
  },
  pull(game, pl, jm) {
    const t = game.nearestEnemy(pl.pos, 25); sfx.shadow();
    if (!t) { game.fx.chakra(tmp.set(pl.pos.x, pl.pos.y + 1, pl.pos.z), 0x9a7aff); return; }
    const f = new THREE.Vector3(t.pos.x - pl.pos.x, 0, t.pos.z - pl.pos.z).normalize(); pl.faceTo(t.pos.x, t.pos.z, 1);
    t.pos.set(pl.pos.x + f.x * 2, t.pos.y + 0.5, pl.pos.z + f.z * 2); t.knock.set(0, 0, 0);
    applyHit(game, t, { dmg: 15 * jm, from: pl, kind: 'jutsu', ignoreBlock: true, stun: 1.5 }); t.stunT = Math.max(t.stunT, 1.5);
    game.fx.emit(tmp.set(t.pos.x, t.pos.y + 1, t.pos.z), { n: 24, color: 0x9a7aff, speed: 4, life: 0.5, size: 0.5 });
  },
  beastbomb(game, pl, jm) {
    // charge for 0.8 s (sphere grows in front of you), then launch; explodes for big AOE
    const pw = game.powers; if (pw) pw.spendSync(JUTSU.beastbomb.sync || 30);
    const col = pw ? pw.beastColor() : 0xff3a10; sfx.spiral(); pl.invulnT = Math.max(pl.invulnT, 0.9);
    const orb = sphereFx(0x1a0a14, 0.3, 0.95); orb.add(sphereFx(col, 0.22, 0.85));
    let launched = false;
    game.fx.addMesh(orb, 0.8, (m, t) => {
      const f = pl.forward(); m.position.set(pl.pos.x + f.x * 1.6, pl.pos.y + 1.6, pl.pos.z + f.z * 1.6); m.scale.setScalar(1 + t * 4);
      game.fx.emit(m.position, { n: 2, color: col, speed: -3, life: 0.3, size: 0.4 });
      if (t > 0.76 && !launched) {
        launched = true; const dir = aimDir(game, pl, 40); sfx.boom();
        const ball = sphereFx(0x1a0a14, 1.2, 0.95); ball.add(sphereFx(col, 0.9, 0.8));
        const explode = (pr) => {
          sfx.boom(); game.shake(1); game.fx.fire(pr.pos, 90);
          const b = sphereFx(col, 1, 0.75); b.position.copy(pr.pos);
          game.fx.addMesh(b, 0.7, (mm, tt) => { mm.scale.setScalar(1 + tt * 16); mm.material.opacity = 0.75 * (1 - tt / 0.7); });
          const up = pw && pw.trust() >= 90; if (up) { b.material.color.setHex(0xffffff); game.fx.emit(pr.pos, { n: 40, color: 0xffffff, color2: col, speed: 12, life: 0.7, size: 1.2 }); } // trust 90+: upgraded bomb
          aoe(game, pr.pos, up ? 14 : 10, 'player', (f) => applyHit(game, f, { dmg: 180 * jm * (up ? 1.3 : 1), from: pl, knock: 26, kind: 'jutsu', launch: 10, ignoreBlock: true, crit: true }));
        };
        spawnProjectile(game, { pos: m.position.clone(), vel: dir.multiplyScalar(26), team: 'player', dmg: 0, radius: 1.3, life: 1.6, mesh: ball, from: pl,
          onHit: (pr) => { pr.life = 0; }, onEnd: explode, trail: (pr) => game.fx.emit(pr.pos, { n: 3, color: col, speed: 2, life: 0.4, size: 0.9 }) });
      }
    });
  },
});

// Owner-made custom jutsu: projectile / aoe / dash, element colour, damage, cost, cooldown all from the definition.
export function customFx(game, pl, jm, id) {
  const j = JUTSU[id]; if (!j) return; const col = new THREE.Color(j.color).getHex(); const dmg = (j.power || 20) * jm;
  if (j.shape === 'aoe') {
    sfx.boom(); game.shake(0.4);
    const ring = sphereFx(col, 1, 0.5); ring.position.set(pl.pos.x, pl.pos.y + 1, pl.pos.z);
    game.fx.addMesh(ring, 0.5, (m, t) => { m.scale.setScalar(1 + t * 14); m.material.opacity = 0.5 * (1 - t / 0.5); });
    game.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 1, pl.pos.z), { n: 50, color: col, speed: 8, life: 0.6, size: 0.7 });
    aoe(game, pl.pos, 7, 'player', (f) => applyHit(game, f, { dmg, from: pl, knock: 12, kind: 'jutsu', launch: 5 }));
  } else if (j.shape === 'dash') {
    sfx.spiral(); const dir = aimDir(game, pl, 14); dir.y = 0; dir.normalize();
    pl.dashT = 0.4; pl.dashDir = dir.clone(); pl.dashSpeed = 24; pl.invulnT = Math.max(pl.invulnT, 0.4);
    const hit = new Set(); const orb = sphereFx(col, 0.5, 0.85);
    game.fx.addMesh(orb, 0.45, (m) => {
      const f = pl.forward(); m.position.set(pl.pos.x + f.x * 0.9, pl.pos.y + 1.1, pl.pos.z + f.z * 0.9);
      game.fx.emit(m.position, { n: 2, color: col, speed: 3, life: 0.25, size: 0.35 });
      aoe(game, m.position, 1.8, 'player', (e) => { if (hit.has(e)) return; hit.add(e); applyHit(game, e, { dmg, from: pl, knock: 18, kind: 'jutsu', launch: 5 }); });
    });
  } else {
    const dir = aimDir(game, pl); sfx.fire();
    const mesh = sphereFx(col, 0.55); mesh.add(sphereFx(0xffffff, 0.3, 0.9));
    spawnProjectile(game, { pos: chest(pl, dir), vel: dir.multiplyScalar(21), team: 'player', dmg: 0, radius: 0.7, life: 1.5, mesh, from: pl,
      onHit: (pr) => { pr.life = 0; }, trail: (pr) => game.fx.emit(pr.pos, { n: 2, color: col, speed: 1, life: 0.35, size: 0.5 }),
      onEnd: (pr) => { game.fx.emit(pr.pos, { n: 30, color: col, speed: 5, life: 0.5, size: 0.7 }); sfx.boom(); aoe(game, pr.pos, 3, 'player', (f) => applyHit(game, f, { dmg, from: pl, knock: 8, kind: 'jutsu', launch: 3 })); } });
  }
}
export function jutsuDef(id) { return JUTSU[id]; }

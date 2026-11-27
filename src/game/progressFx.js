// v1.116 progression runtime: plays the generated techniques (clan / element / eye / beast) by shape, the clan awakening
// animation, the eye-evolution flash and the element-mastery cast flare, and feeds kills / evades / cloak time into core/progress.js.
import * as THREE from 'three';
import { JUTSU, DOJUTSU } from '../core/data.js';
import * as PG from '../core/progress.js';
import { holds as holdsEl } from '../core/elementRoll.js'; // v1.120 held elements always flare
import { applyHit, spawnProjectile, aoe, sphereFx } from './combat.js';
import { JUTSU_FX } from './jutsu.js';
import { basic } from './gfx.js';
import { sfx } from './audio.js';
import { bus } from '../core/events.js';
import { groundAt } from '../core/terrain.js';
import '../core/clanBar.js'; // v1.120.7 clan bar arts are generated techniques too: register them before the FX loop below

const V = new THREE.Vector3();
const hex = (c) => new THREE.Color(c).getHex();
const near = (game, pl, r) => game.enemies.filter(e => !e.dead && (!e.isDummy || e.distTo(pl) < 6) && e.distTo(pl) < r).sort((a, b) => a.distTo(pl) - b.distTo(pl));
function aim(game, pl, range = 26) { const t = game.nearestEnemy(pl.pos, range, pl.forward(), 0.4) || game.nearestEnemy(pl.pos, range * 0.6); const d = new THREE.Vector3(); if (t) { d.set(t.pos.x - pl.pos.x, 0, t.pos.z - pl.pos.z).normalize(); pl.faceTo(t.pos.x, t.pos.z, 1); } else { pl.forward(d); d.y = 0; d.normalize(); } return d; }
const ring = (game, at, col, r1, life, y = 0.15, op = 0.75) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.6, 1, 40), basic(col, { transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(at.x, at.y + y, at.z); return game.fx.addMesh(m, life, (mm, t) => { mm.scale.setScalar(1 + (r1 - 1) * Math.min(1, t / (life * 0.7))); mm.material.opacity = op * (1 - t / life); }); };
const burst = (game, at, col, s, life = 0.5, op = 0.6) => { const b = sphereFx(col, 1, op); b.position.copy(at); return game.fx.addMesh(b, life, (m, t) => { m.scale.setScalar(1 + t / life * s); m.material.opacity = op * (1 - t / life); }); };
const pillar = (game, at, col, h = 14, life = 1.2, w = 1.4) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(w, w * 1.4, h, 18, 1, true), basic(col, { transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(at.x, at.y + h / 2, at.z); return game.fx.addMesh(m, life, (mm, t) => { mm.scale.set(1 + t, 1, 1 + t); mm.material.opacity = 0.55 * (1 - t / life); mm.rotation.y += 0.05; }); };

// shape -> effect. j = the jutsu def, jm = damage multiplier from stats/mastery/element.
export const SHAPES = {
  bolt(game, pl, j, jm, col) {
    const dir = aim(game, pl); sfx.fire(); const big = j.ult ? 1.6 : 1; const mesh = sphereFx(col, 0.6 * big); mesh.add(sphereFx(0xffffff, 0.32 * big, 0.9));
    const from = new THREE.Vector3(pl.pos.x, pl.pos.y + 1.25, pl.pos.z).addScaledVector(dir, 0.9);
    spawnProjectile(game, { pos: from, vel: dir.clone().multiplyScalar(22), team: 'player', dmg: 0, radius: 0.8 * big, life: 1.4, mesh, from: pl, onHit: (pr) => { pr.life = 0; },
      trail: (pr) => game.fx.emit(pr.pos, { n: 2, color: col, speed: 1, life: 0.35, size: 0.6 * big }),
      onEnd: (pr) => { sfx.boom(); game.shake(0.35 * big); game.fx.emit(pr.pos, { n: 36, color: col, color2: 0xffffff, speed: 7, life: 0.6, size: 0.8 }); burst(game, pr.pos, col, 6 * big, 0.4); aoe(game, pr.pos, 3.6 * big, 'player', (f) => applyHit(game, f, { dmg: j.power * jm, from: pl, knock: 10, kind: 'jutsu', launch: 4 })); } });
  },
  beam(game, pl, j, jm, col) {
    const dir = aim(game, pl, 30); sfx.wind(); const len = j.ult ? 30 : 20, w = j.ult ? 2.6 : 1.5; const ang = Math.atan2(dir.x, dir.z);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, w * 0.6, 1), basic(col, { transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.y = ang; game.fx.addMesh(m, 0.45, (mm, t) => { const L = Math.min(1, t / 0.12) * len; mm.scale.z = L; mm.position.set(pl.pos.x + dir.x * (L / 2 + 0.6), pl.pos.y + 1.2, pl.pos.z + dir.z * (L / 2 + 0.6)); mm.material.opacity = 0.8 * (1 - t / 0.45); });
    const hit = new Set();
    for (const e of game.enemies) { if (e.dead) continue; const dx = e.pos.x - pl.pos.x, dz = e.pos.z - pl.pos.z; const along = dx * dir.x + dz * dir.z; const side = Math.abs(dx * dir.z - dz * dir.x);
      if (along > 0 && along < len && side < w + e.radius && !hit.has(e)) { hit.add(e); applyHit(game, e, { dmg: j.power * jm, from: pl, knock: 9, kind: 'jutsu', ignoreBlock: !!j.ult }); game.fx.emit(V.set(e.pos.x, e.pos.y + 1, e.pos.z), { n: 10, color: col, speed: 4, life: 0.4, size: 0.5 }); } }
    game.shake(j.ult ? 0.5 : 0.2);
  },
  nova(game, pl, j, jm, col) {
    const r = j.ult ? 10 : 6.5; sfx.boom(); game.shake(j.ult ? 0.8 : 0.4); const at = V.set(pl.pos.x, pl.pos.y + 1, pl.pos.z).clone();
    burst(game, at, col, r * 1.1, 0.5, 0.55); ring(game, pl.pos, col, r * 1.2, 0.6); game.fx.emit(at, { n: j.ult ? 90 : 50, color: col, color2: 0xffffff, speed: r, life: 0.7, size: 0.8 });
    if (j.ult) pillar(game, pl.pos, col, 18, 1.1, 2); pl.invulnT = Math.max(pl.invulnT, 0.35);
    aoe(game, pl.pos, r, 'player', (f) => applyHit(game, f, { dmg: j.power * jm, from: pl, knock: 16, kind: 'jutsu', launch: 6, ignoreBlock: true }));
  },
  dash(game, pl, j, jm, col) {
    const dir = aim(game, pl, 16); sfx.spiral(); pl.dashT = j.ult ? 0.55 : 0.4; pl.dashDir = dir.clone(); pl.dashSpeed = 25; pl.invulnT = Math.max(pl.invulnT, pl.dashT);
    const hit = new Set(); const orb = sphereFx(col, 0.7, 0.75);
    game.fx.addMesh(orb, pl.dashT + 0.05, (m) => { const f = pl.forward(); m.position.set(pl.pos.x + f.x * 0.8, pl.pos.y + 1.1, pl.pos.z + f.z * 0.8); game.fx.emit(m.position, { n: 3, color: col, speed: 2, life: 0.3, size: 0.5 });
      aoe(game, m.position, 2.2, 'player', (e) => { if (hit.has(e)) return; hit.add(e); applyHit(game, e, { dmg: j.power * jm, from: pl, knock: 18, kind: 'jutsu', launch: 5, crit: !!j.ult }); burst(game, m.position, col, 3, 0.3); sfx.hit(); }); });
  },
  rain(game, pl, j, jm, col) {
    const r = j.ult ? 14 : 10; const T = near(game, pl, r).slice(0, j.ult ? 10 : 6); sfx.boom(); ring(game, pl.pos, col, r, 0.9, 0.1, 0.4);
    const spots = T.length ? T.map(e => e.pos.clone()) : [0, 1, 2, 3].map(i => { const a = i * 1.57 + pl.yaw; return new THREE.Vector3(pl.pos.x + Math.sin(a) * 5, 0, pl.pos.z + Math.cos(a) * 5); });
    spots.forEach((s, i) => setTimeout(() => { if (!game.player) return; const y = groundAt(s.x, s.z); const at = new THREE.Vector3(s.x, y, s.z);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.5, 4, 6), basic(col, { transparent: true, opacity: 0.9 })); sp.rotation.x = Math.PI; sp.position.set(s.x, y + 14, s.z);
      game.fx.addMesh(sp, 0.32, (m, t) => { m.position.y = y + 14 - Math.min(1, t / 0.22) * 13; if (t > 0.22) m.material.opacity = 0.9 * (1 - (t - 0.22) / 0.1); });
      setTimeout(() => { game.fx.emit(at.clone().setY(y + 0.5), { n: 20, color: col, color2: 0xffffff, speed: 5, life: 0.5, size: 0.7 }); ring(game, at, col, 3, 0.4); aoe(game, at, 2.6, 'player', (f) => applyHit(game, f, { dmg: j.power * jm, from: pl, knock: 6, kind: 'jutsu', launch: 5 })); }, 220);
    }, i * 110));
  },
  bind(game, pl, j, jm, col) {
    const r = j.ult ? 13 : 9; sfx.shadow(); ring(game, pl.pos, col, r, 1.2, 0.08, 0.6);
    for (const e of near(game, pl, r)) { const st = (e.isBoss ? 1.8 : 3.2) * (j.ult ? 1.4 : 1); applyHit(game, e, { dmg: j.power * jm, from: pl, kind: 'jutsu', ignoreBlock: true }); e.stunT = Math.max(e.stunT || 0, st); e.bound = true;
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 6, 20), basic(col, { transparent: true, opacity: 0.9 })); c.rotation.x = Math.PI / 2;
      game.fx.addMesh(c, st, (m, t) => { m.position.set(e.pos.x, e.pos.y + 1 + Math.sin(t * 3) * 0.2, e.pos.z); m.rotation.z += 0.1; if (t > st - 0.3) m.material.opacity = 0.9 * (st - t) / 0.3; }); }
  },
  heal(game, pl, j, jm, col) {
    sfx.heal(); pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * (j.ult ? 0.5 : 0.3)); pillar(game, pl.pos, col, 6, 1.2, 1.1); game.fx.chakra(V.set(pl.pos.x, pl.pos.y + 1, pl.pos.z), hex(col));
    game.fx.emit(V.set(pl.pos.x, pl.pos.y + 0.5, pl.pos.z), { n: 40, color: col, color2: 0xffffff, speed: 2, up: 3, life: 1, size: 0.5, gravity: -2 });
    aoe(game, pl.pos, 5, 'player', (f) => applyHit(game, f, { dmg: j.power * jm, from: pl, knock: 6, kind: 'jutsu' }));
  },
  ward(game, pl, j, jm, col) {
    sfx.block(); const dur = j.ult ? 9 : 6; pl.buffs.ward = dur; pl.buffs.wardCut = j.ult ? 0.55 : 0.4;
    const dome = sphereFx(col, 1.7, 0.28); game.fx.addMesh(dome, dur, (m, t) => { m.position.set(pl.pos.x, pl.pos.y + 1, pl.pos.z); m.rotation.y += 0.02; m.material.opacity = (t > dur - 0.5 ? (dur - t) / 0.5 : 1) * (0.22 + Math.sin(t * 5) * 0.06); m.scale.setScalar(j.ult ? 1.6 : 1); });
    for (const pr of game.projectiles) if (pr.team !== 'player' && pr.pos.distanceTo(pl.pos) < 9) pr.life = 0;
    if (j.power) aoe(game, pl.pos, j.ult ? 7 : 4, 'player', (f) => applyHit(game, f, { dmg: j.power * jm, from: pl, knock: 12, kind: 'jutsu' }));
  },
  clone(game, pl, j, jm, col) {
    sfx.poof(); const T = near(game, pl, 22).slice(0, j.ult ? 6 : 3); const n = Math.max(T.length, 2);
    for (let i = 0; i < n; i++) { const a = pl.yaw + (i - (n - 1) / 2) * 0.8; const s = new THREE.Vector3(pl.pos.x + Math.sin(a) * 1.6, pl.pos.y + 1, pl.pos.z + Math.cos(a) * 1.6); game.fx.smoke(s, 10);
      const e = T[i % Math.max(1, T.length)]; const ghost = sphereFx(col, 0.45, 0.8); ghost.add(sphereFx(0x000000, 0.25, 0.5));
      game.fx.addMesh(ghost, 0.5, (m, t) => { const k = Math.min(1, t / 0.4); const tx = e && !e.dead ? e.pos.x : s.x + Math.sin(a) * 6, tz = e && !e.dead ? e.pos.z : s.z + Math.cos(a) * 6; m.position.set(s.x + (tx - s.x) * k, s.y, s.z + (tz - s.z) * k); game.fx.emit(m.position, { n: 1, color: col, speed: 0.5, life: 0.3, size: 0.4 }); });
      if (e) setTimeout(() => { if (!e.dead) { applyHit(game, e, { dmg: j.power * jm, from: pl, knock: 8, kind: 'jutsu' }); game.fx.smoke(V.set(e.pos.x, e.pos.y + 1, e.pos.z), 8); } }, 420); }
  },
  vortex(game, pl, j, jm, col) {
    const dir = aim(game, pl, 20); const c = new THREE.Vector3(pl.pos.x + dir.x * 7, 0, pl.pos.z + dir.z * 7); c.y = groundAt(c.x, c.z); const r = j.ult ? 11 : 8; sfx.wind();
    const vm = new THREE.Mesh(new THREE.TorusGeometry(2, 0.25, 6, 28), basic(col, { transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); vm.rotation.x = Math.PI / 2;
    game.fx.addMesh(vm, 1.3, (m, t, dt) => { m.position.set(c.x, c.y + 1 + t, c.z); m.rotation.z += 0.3; m.scale.setScalar(1.5 - t * 0.8); game.fx.emit(m.position, { n: 3, color: col, speed: 3, life: 0.4, size: 0.5 });
      for (const e of game.enemies) if (!e.dead && !e.isBoss && e.pos.distanceTo(c) < r) { const k = Math.min(1, (dt || 0.016) * 4); e.pos.x += (c.x - e.pos.x) * k; e.pos.z += (c.z - e.pos.z) * k; } });
    setTimeout(() => { if (!game.player) return; sfx.boom(); game.shake(0.5); burst(game, c.clone().setY(c.y + 1), col, 9, 0.5); aoe(game, c, r * 0.6, 'player', (f) => applyHit(game, f, { dmg: j.power * jm, from: pl, knock: 14, kind: 'jutsu', launch: 7, ignoreBlock: true })); }, 1200);
  },
};
// register every generated technique with the jutsu system
for (const [id, j] of Object.entries(JUTSU)) if (j.gen && SHAPES[j.shape] && !JUTSU_FX[id]) JUTSU_FX[id] = (game, pl, jm) => SHAPES[j.shape](game, pl, j, jm, hex(j.color));

export class ProgressRuntime {
  constructor(game) {
    this.game = game;
    bus.on('clanAwaken', (e) => this.awaken(e)); bus.on('eyeEvolve', (e) => this.eyeFlash(e)); bus.on('jutsu', (e) => this.castFlare(e.id));
    bus.on('beastSync', () => { const pl = game.player; if (pl && game.fx) { ring(game, pl.pos, 0xff8a20, 6, 0.8); sfx.levelup(); } });
  }
  get p() { return this.game.profile; }
  update(dt) { const p = this.p; if (!p || !this.game.player) return; PG.tickP(p, dt, !!(this.game.powers && this.game.powers.cloak)); }
  onKill(e) { const p = this.p; if (p) PG.onKillP(p, e, !!(this.game.powers && this.game.powers.cloak)); }
  onEvade() { const p = this.p; if (p) PG.onEvadeP(p); }
  // incoming damage cut while a ward technique is up
  wardMul(target) { const pl = this.game.player; return target === pl && pl.buffs && pl.buffs.ward > 0 ? 1 - (pl.buffs.wardCut || 0.4) : 1; }
  // element mastery: bigger cast flare as the element levels up (Lv 4 ring, Lv 7 pillar, Lv 10 crown)
  castFlare(id) {
    const p = this.p, g = this.game, pl = g.player; if (!p || !pl || !g.fx) return; const el = PG.elementOf(id); if (!el) return; const aff = holdsEl(p, el); const lv = Math.max(PG.elInfo(p, el).lvl, aff ? 4 : 0); if (lv < 2) return; /* v1.120: a held element flares with a ring from Lv 1 */
    const col = hex(PG.elInfo(p, el).e.color); g.fx.emit(V.set(pl.pos.x, pl.pos.y + 1.1, pl.pos.z), { n: 4 + lv * 3, color: col, color2: 0xffffff, speed: 1 + lv * 0.3, up: 2, life: 0.6, size: 0.35 + lv * 0.04, gravity: -2 });
    if (lv >= 4) ring(g, pl.pos, col, 2 + lv * 0.25, 0.45, 0.08, 0.5); if (lv >= 7) pillar(g, pl.pos, col, 4, 0.5, 0.6); if (lv >= 10) burst(g, V.set(pl.pos.x, pl.pos.y + 2.4, pl.pos.z).clone(), col, 1.5, 0.5, 0.5);
  }
  // clan awakening animation: rarity-driven (Common one ring … Mythical pillar + orbiting orbs), in the clan colour
  awaken({ clan }) {
    const g = this.game, pl = g.player; if (!pl || !g.fx) return; const ci = PG.clanInfo(this.p, clan); const col = hex(ci.c.color); const t = ci.tier;
    const rare = ['Rare', 'Legendary', 'Mythical', 'Secret', 'Celestial'].includes(t), leg = ['Legendary', 'Mythical', 'Secret', 'Celestial'].includes(t), myth = ['Mythical', 'Secret', 'Celestial'].includes(t);
    sfx.rankup(); g.shake(0.6); pl.invulnT = Math.max(pl.invulnT, 2.5); const at = pl.pos.clone();
    ring(g, at, col, 9, 1.2); setTimeout(() => ring(g, pl.pos, 0xffffff, 6, 0.8), 300);
    if (rare) for (let i = 0; i < 4; i++) setTimeout(() => g.fx.emit(V.set(pl.pos.x, pl.pos.y + 1, pl.pos.z), { n: 40, color: col, color2: 0xffffff, speed: 8, life: 0.8, size: 0.6 }), i * 250);
    if (leg) { pillar(g, at, col, 26, 2.2, 1.6); setTimeout(() => sfx.boom(), 500); }
    if (myth) for (let k = 0; k < 6; k++) { const o = sphereFx(col, 0.35, 0.9); g.fx.addMesh(o, 2.6, (m, tt) => { const a = tt * 3 + k * 1.047; m.position.set(pl.pos.x + Math.cos(a) * 2.2, pl.pos.y + 1.2 + Math.sin(tt * 2 + k) * 0.6, pl.pos.z + Math.sin(a) * 2.2); }); }
    setTimeout(() => { if (g.player) { burst(g, V.set(pl.pos.x, pl.pos.y + 1, pl.pos.z).clone(), col, 14, 0.7, 0.5); g.shake(0.9); sfx.boom(); } }, leg ? 1600 : 900);
  }
  eyeFlash({ eye }) {
    const g = this.game, pl = g.player; if (!pl || !g.fx) return; const cc = DOJUTSU[eye] ? hex(DOJUTSU[eye].color || '#ff2030') : 0xff2030; sfx.rinAwaken ? sfx.rinAwaken() : sfx.rankup();
    const head = V.set(pl.pos.x, pl.pos.y + 1.7, pl.pos.z).clone(); burst(g, head, cc, 4, 0.6, 0.7); ring(g, pl.pos, cc, 7, 0.9); g.fx.emit(head, { n: 50, color: cc, color2: 0x000000, speed: 6, life: 0.7, size: 0.5 }); g.shake(0.4);
  }
}

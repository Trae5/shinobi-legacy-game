// v1.117.7 full tailed beast: the transformed-state logic, installed onto FullBeast.prototype (game/fullBeast.js) when this chunk loads.
// Moved here from game/fullBeast.js so the beast form costs ~0 bytes on first load.
import { MOVES, sigOf, pounce, pounceTick, signature, roarCone, initMoves } from './moves.js';
let D = null, T = null, tmp = null, tmp2 = null;
const cm = s => D.beastCdMul ? D.beastCdMul(s.p) : 1; // v1.120.4 sync cuts beast cds
export function initHost(d) { D = d; T = d.T; tmp = new T.Vector3(); tmp2 = new T.Vector3(); initMoves(d); }
export const hostMethods = () => ({

  mount() { const g = this.game, id = this.p.powers.beast; if (this.m) g.scene.remove(this.m.root);
    const m = this.m = D.makeFullBeast(id, D.lowGfx(g)); g.scene.add(m.root);
    if (m.isBx) { m.attack('rise'); m.onStep = (at) => this.step(at); const pl = this.pl; pl.colR = pl.colR || pl.radius; pl.radius = pl.bodyR = m.bodyR * m.baseScale; }
    else { m.setPose('growl'); setTimeout(() => this.m === m && m.setPose('stand'), 1400); }
    return m; },

  start() { const g = this.game, pl = this.pl, id = this.p.powers.beast, b = D.BEASTS[id]; this.col = new T.Color(b.color || '#ff6a10');
    this.mount();
    const au = this.aura = new T.Sprite(new T.SpriteMaterial({ map: D.softDot(), color: this.col, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.3 })); au.scale.set(34, 34, 1); g.scene.add(au);
    // camera: pull back so the whole ~25 m beast is on screen (portrait phones need more distance)
    this.dist0 = g.cam.dist; const por = innerHeight > innerWidth; g.cam.maxD = por ? 110 : 80; g.cam.lift = 12; g.cam.dist = Math.max(g.cam.dist, por ? 88 : 58); this.pitch0 = g.cam.pitch; g.cam.pitch = Math.max(g.cam.pitch, 0.3); g.shake(1.4); D.sfx.growl(); setTimeout(() => D.sfx.growl(), 350); pl.invulnT = Math.max(pl.invulnT || 0, 1.5);
    for (let r = 0; r < 3; r++) { const ring = new T.Mesh(new T.TorusGeometry(6, 0.35, 6, 40), D.basic(this.col, { transparent: true, opacity: 0.7, depthWrite: false })); ring.rotation.x = Math.PI / 2; ring.position.set(pl.pos.x, pl.pos.y + 0.4 + r * 2, pl.pos.z); g.fx.addMesh(ring, 1.0, (o, tt) => { o.scale.set(1 + tt * (12 + r * 5), 1 + tt * (12 + r * 5), 1); o.material.opacity = 0.7 * (1 - tt / 1.0); }); }
    g.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 3, pl.pos.z), { n: D.lowGfx(g) ? 50 : 110, color: this.col.getHex(), color2: 0x000000, speed: 16, up: 10, life: 1.3, size: 1.4 });
    D.aoe(g, pl.pos, D.FB.entryR, 'player', f => D.applyHit(g, f, { dmg: 40 + this.p.level * 2, from: pl, kind: 'jutsu', knock: 14, launch: 5, ignoreBlock: true }));
    D.bus.emit('toast', { text: `🐉 FULL TAILED BEAST · ${b.name.toUpperCase()}`, kind: 'good' }); D.bus.emit('fullBeast', { on: true, id }); },

  end() { const g = this.game, pl = this.pl; this.T = 0; this.pc = null; this.wardT = 0; if (this.ward) { g.scene.remove(this.ward); this.ward = null; } if (this.m) { g.scene.remove(this.m.root); this.m = null; } if (this.aura) { g.scene.remove(this.aura); this.aura = null; }
    if (pl) { if (pl.colR) { pl.radius = pl.colR; pl.colR = 0; } pl.bodyR = 0; if (pl.model) { pl.model.root.visible = true; pl.model.root.position.copy(pl.pos); } }
    g.cam.maxD = 0; g.cam.lift = 0; if (this.dist0) g.cam.dist = this.dist0; this.dist0 = 0; if (this.pitch0 !== undefined) { g.cam.pitch = this.pitch0; this.pitch0 = undefined; } D.bus.emit('fullBeast', { on: false }); },
  // a footfall: camera shake (stronger the closer the camera), dust ring, a low thud

  step(at) { const g = this.game; this.stepN++; const low = D.lowGfx(g); g.shake(D.FB.stepShake); if (this.stepN % 2 === 0) D.sfx.heavy();
    g.fx.emit(tmp.set(at.x, this.pl.pos.y + 0.3, at.z), { n: low ? 6 : 14, color: this.m && this.m.dust || 0xc9b48a, speed: 7, up: 1.6, life: 0.9, size: 2.2, sizeEnd: 4, drag: 2.5 }); },

  mouthPos(v) { const m = this.m, pl = this.pl; if (m && m.isBx) return m.mouthPos(v); const f = pl.forward(); return v.set(pl.pos.x + f.x * 9, pl.pos.y + 7, pl.pos.z + f.z * 9); },

  bomb() { const g = this.game, pl = this.pl; if (this.T <= 0) return false; if (this.bombCdT > 0) { D.bus.emit('toast', { text: `Tailed Beast Bomb in ${Math.ceil(this.bombCdT)}s`, kind: 'warn', quiet: true }); return false; }
    this.bombCdT = D.FB.bombCd * cm(this); const m = this.m; if (m) m.attack('bomb'); this.atkK = 1; D.sfx.growl();
    // the orb charges in the mouth (~0.9 s) then fires
    setTimeout(() => { if (this.T <= 0 || !this.pl) return; const tgt = g.nearestEnemy(pl.pos, 60, pl.forward(), 0.2) || g.nearestEnemy(pl.pos, 45); const from = this.mouthPos(new T.Vector3());
      const dir = tgt ? tmp.set(tgt.pos.x - from.x, (tgt.pos.y + 1) - from.y, tgt.pos.z - from.z).normalize().clone() : pl.forward().clone().setY(-0.22).normalize();
      const ball = new T.Group(); ball.add(new T.Mesh(new T.SphereGeometry(2.6, 16, 12), D.basic(0x0a0610)), new T.Mesh(new T.SphereGeometry(3.6, 16, 12), D.basic(this.col, { transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false })));
      const dmg = 120 + this.p.level * 6; g.shake(0.7);
      D.spawnProjectile(g, { pos: from, vel: dir.multiplyScalar(34), team: 'player', dmg: 0, radius: 2.6, life: 2.4, mesh: ball, from: pl,
        onHit: (pr) => { pr.life = 0; }, onEnd: (pr) => this.boom(pr.pos, dmg), trail: (pr) => g.fx.emit(pr.pos, { n: 2, color: this.col.getHex(), speed: 1, life: 0.4, size: 1.1 }) });
      }, m && m.isBx ? 900 : 0);
    return true; },

  boom(at, dmg) { const g = this.game, pl = this.pl; g.shake(1.4); D.sfx.growl(); const col = this.col || new T.Color('#ff6a10');
    const s = new T.Mesh(new T.SphereGeometry(1, 20, 14), D.basic(col, { transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false })); s.position.copy(at); g.fx.addMesh(s, 1.0, (o, tt) => { o.scale.setScalar(1 + tt * D.FB.bombR); o.material.opacity = 0.8 * (1 - tt / 1.0); });
    g.fx.emit(at, { n: D.lowGfx(g) ? 40 : 80, color: 0xffffff, color2: col.getHex(), speed: 16, up: 7, life: 1.1, size: 1.4 });
    tmp2.copy(at); tmp2.y = pl ? pl.pos.y : at.y; D.aoe(g, tmp2, D.FB.bombR, 'player', (f, d) => D.applyHit(g, f, { dmg: dmg * (d < D.FB.bombR * 0.45 ? 1 : 0.6), from: pl, kind: 'jutsu', knock: 16, launch: 7, ignoreBlock: true })); },
  // after the player's model is placed each frame: the shinobi floats in the crown crystal (game.js calls this instead of hiding the model)

  post(dt) { const pl = this.pl; if (!pl || !pl.model) return; const m = this.m, r = pl.model.root;
    if (m && m.isBx && m.crystalPos) { m.root.updateMatrixWorld(true); m.crystalPos(tmp); r.visible = true; r.position.set(tmp.x, tmp.y - 0.92 + Math.sin(this.t * 2) * 0.08, tmp.z); r.rotation.y = pl.yaw; }
    else r.visible = false; },

  tick(dt) { const pl = this.pl; if (!pl || pl.dead) { this.end(); return; }
    this.T -= dt; if (this.T <= 0) { this.end(); D.bus.emit('toast', { text: 'Your beast\'s chakra fades', kind: 'warn', quiet: true }); return; }
    // C11 (Trae 9:28 "i'm in tailed beast full form but it's not showing"): the form is on but its model is missing or no longer in the live scene -> mount it again (throttled); if that fails, end the form cleanly instead of a model-less beast
    if ((!this.m || this.m.root.parent !== this.game.scene) && !(this.remountT > this.t)) { this.remountT = this.t + 1; try { this.mount(); if (this.aura && this.aura.parent !== this.game.scene) this.game.scene.add(this.aura); } catch (e) { this.end(); D.bus.emit('toast', { text: 'Your beast lost its form · try again', kind: 'warn' }); return; } }
    const m = this.m; if (m) { m.root.position.copy(pl.pos); m.root.rotation.y = pl.yaw; if (this.pc) pounceTick(this, dt);
      if (m.isBx) { const st = pl.state || ''; if (st !== this.plState && (st.startsWith('light') || st === 'heavy')) m.attack('claw'); this.plState = st; }
      m.animate(dt, this.t, { speed: (pl.speedNow || 0) / 6, rage: 0.6 + Math.sin(this.t * 3) * 0.3 }); }
    if (this.ward) { this.wardT -= dt; const s = (this.m && this.m.bodyR ? this.m.bodyR * this.m.baseScale : 6) * 2.2 + Math.sin(this.t * 6) * 0.3; this.ward.scale.setScalar(s); this.ward.position.set(pl.pos.x, pl.pos.y + D.FB.height * 0.45, pl.pos.z); this.ward.material.opacity = 0.18 + Math.sin(this.t * 5) * 0.06; if (this.wardT <= 0) { this.game.scene.remove(this.ward); this.ward = null; } }
    if (this.aura) { this.aura.position.set(pl.pos.x, pl.pos.y + 13, pl.pos.z); this.aura.material.opacity = 0.18 + Math.sin(this.t * 4) * 0.06; }
    if (Math.random() < dt * (D.lowGfx(this.game) ? 6 : 16)) this.game.fx.emit(tmp.set(pl.pos.x + (Math.random() - 0.5) * 16, pl.pos.y + Math.random() * 22, pl.pos.z + (Math.random() - 0.5) * 16), { n: 1, color: this.col.getHex(), speed: 0.6, up: 3, life: 0.9, size: 1.0, gravity: -2 }); },
  // v1.116b beast-only moves (Trae: only the beast's own moves while transformed): Heavy = Tail Sweep, Throw = Beast Roar

  wave(r, n, col, life) { const g = this.game, pl = this.pl; for (let i = 0; i < n; i++) { const ring = new T.Mesh(new T.TorusGeometry(1, 0.12, 6, 40), D.basic(col, { transparent: true, opacity: 0.8, depthWrite: false })); ring.rotation.x = Math.PI / 2; ring.position.set(pl.pos.x, pl.pos.y + 0.6 + i * 2.5, pl.pos.z); g.fx.addMesh(ring, life, (o, tt) => { const s = 1 + tt / life * r; o.scale.set(s, s, 1); o.material.opacity = 0.8 * (1 - tt / life); }); } },

  sweep() { const g = this.game, pl = this.pl; if (this.T <= 0) return false; if (this.sweepT > 0) { D.bus.emit('toast', { text: `Tail Sweep in ${Math.ceil(this.sweepT)}s`, kind: 'warn', quiet: true }); return false; } this.sweepT = D.FB.sweepCd * cm(this);
    const m = this.m; if (m && m.isBx) m.attack('sweep'); else if (m) { m.setPose('growl'); setTimeout(() => this.m && this.m.setPose && this.m.setPose('stand'), 500); } D.sfx.heavy(); g.shake(0.8); this.wave(D.FB.sweepR, 2, this.col.getHex(), 0.55);
    D.aoe(g, pl.pos, D.FB.sweepR, 'player', f => D.applyHit(g, f, { dmg: 60 + this.p.level * 3, from: pl, kind: 'melee', knock: 18, launch: 4, ignoreBlock: true })); return true; },

  roar() { const g = this.game, pl = this.pl; if (this.T <= 0) return false; if (this.roarT > 0) { D.bus.emit('toast', { text: `Beast Roar in ${Math.ceil(this.roarT)}s`, kind: 'warn', quiet: true }); return false; } this.roarT = D.FB.roarCd * cm(this);
    const m = this.m; if (m && m.isBx) m.attack('roar'); else if (m) { m.setPose('growl'); setTimeout(() => this.m && this.m.setPose && this.m.setPose('stand'), 1200); } D.sfx.growl(); setTimeout(() => D.sfx.growl(), 250); g.shake(1.2); roarCone(this, D.FB); return true; },
  // v1.117.x beast moves: jutsu key 1 = Pounce (every beast), jutsu key 2 = the beast's signature move (beastMoves.js)

  pay(cost, name) { const pl = this.pl; if (pl.chakra < pl.maxChakra * cost) { D.bus.emit('toast', { text: `Not enough chakra for ${name}`, kind: 'warn', quiet: true }); D.sfx.error(); return false; } pl.chakra -= pl.maxChakra * cost; return true; },

  pounceMove() { if (this.T <= 0 || this.pc) return false; const M = MOVES.pounce; if (this.pounceT > 0) { D.bus.emit('toast', { text: `Pounce in ${Math.ceil(this.pounceT)}s`, kind: 'warn', quiet: true }); return false; }
    if (!this.pay(M.cost, M.name)) return false; this.pounceT = M.cd * cm(this); this.atkN = 5; pounce(this); return true; },

  sigMove() { if (this.T <= 0) return false; const S = sigOf(this.p.powers.beast); if (this.sigT > 0) { D.bus.emit('toast', { text: `${S.name} in ${Math.ceil(this.sigT)}s`, kind: 'warn', quiet: true }); return false; }
    if (!this.pay(S.cost, S.name)) return false; this.sigT = S.cd * cm(this); this.atkN = 6; this.sigAt = this.t; signature(this); D.bus.emit('toast', { text: `${S.icon} ${S.name}`, kind: 'good', quiet: true }); return true; },

  status() { const S = this.p && this.p.powers.beast ? sigOf(this.p.powers.beast) : null; return { on: this.T, cd: this.cd, can: this.can(), bomb: this.bombCdT, sweep: this.sweepT, roar: this.roarT, pounce: this.pounceT || 0, sig: this.sigT || 0, sigName: S && S.name, sigIcon: S && S.icon, ward: this.wardT > 0 }; },
  // multiplayer: fa = the attack pose others should play (1 bomb, 2 sweep, 3 roar, 4 claw, 5 pounce, 6 signature) with a counter so repeats replay

  vxAtk() { const m = this.m; if (this.pc) return 5; if (this.sigAt && this.t - this.sigAt < 0.8) return 6; if (!m || !m.isBx || !m.atk) return 0; return ({ bomb: 1, sweep: 2, roar: 3, claw: 4 })[m.atk.kind] || 0; },
});

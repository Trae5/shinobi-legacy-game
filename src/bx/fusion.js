// v1.118.5 Nine-Tails Susanoo Fusion: the fused state, its three attacks and the slow de-transform (beast fades, the shinobi floats down).
// Installed onto FullBeast.prototype with the rest of the beast host (see beasts.js hostMethods). Numbers: FZ in game/fullBeast.js.
import { buildFz, initFz } from './fzModel.js';
import { KIT } from './kitData.js';
let D = null, T = null, tmp = null, tmp2 = null;
const cm = s => D.beastCdMul ? D.beastCdMul(s.p) : 1; // v1.120.4
export function initFusion(d) { D = d; T = d.T; tmp = new T.Vector3(); tmp2 = new T.Vector3(); initFz(d); }
const ease = (k) => k * k * (3 - 2 * k);
// enemies along a line ahead of the player (width w, length len), with their distance along it
function lineHits(g, pl, len, w, fn) { const fw = pl.forward(); D.aoe(g, pl.pos, len, 'player', (f) => { const dx = f.pos.x - pl.pos.x, dz = f.pos.z - pl.pos.z; const along = dx * fw.x + dz * fw.z; if (along < -2) return; const side = Math.abs(dx * fw.z - dz * fw.x); if (side < w + (f.radius || 0.5)) fn(f, Math.max(0, along)); }); }
function crescentGeo(r, w, arc) { const g = new T.TorusGeometry(r, w, 4, 36, arc); g.rotateZ(-arc / 2 + Math.PI / 2); g.scale(1, 1, 0.25); return g; }
export const fusionMethods = (base) => ({
  fzSpec() { return D.susSpec(this.p && this.p.susCol); },
  // P / the Transformations row while in Full Beast form (gating already passed in fullBeast.js fuse())
  fuseOn() { const g = this.game, pl = this.pl, m = this.m; if (!m || !m.isBx || this.fz) return false; const sp = this.fzSpec(); this.fzT = D.FZ.dur; this.fz = 1; this.fzOut = 0;
    this.fzm = buildFz(m, sp, D.lowGfx(g)); this.fzm.dir = 1; this.fzCol = new T.Color(sp.rim); this.fzCore = new T.Color(sp.core); this.fzBlade = 0; this.fzArrow = 0; this.fzSweep = 0; this.fzSlash = null;
    g.shake(1.6); D.sfx.growl(); this.after(0.3, () => D.sfx.heavy && D.sfx.heavy()); pl.invulnT = Math.max(pl.invulnT || 0, 1.2);
    this.distF = g.cam.dist; g.cam.maxD = Math.max(g.cam.maxD || 0, innerHeight > innerWidth ? 120 : 92); g.cam.dist = Math.max(g.cam.dist, innerHeight > innerWidth ? 96 : 68);
    for (let r = 0; r < 4; r++) { const ring = new T.Mesh(new T.TorusGeometry(7, 0.4, 6, 48), D.basic(this.fzCol, { transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending })); ring.rotation.x = Math.PI / 2; ring.position.set(pl.pos.x, pl.pos.y + 1 + r * 5, pl.pos.z);
      g.fx.addMesh(ring, 1.3, (o, tt) => { o.scale.set(1 + tt * (5 + r * 3), 1 + tt * (5 + r * 3), 1); o.material.opacity = 0.8 * (1 - tt / 1.3); }); }
    g.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 10, pl.pos.z), { n: D.lowGfx(g) ? 60 : 140, color: this.fzCol.getHex(), color2: this.fzCore.getHex(), speed: 18, up: 12, life: 1.4, size: 1.5 });
    D.bus.emit('toast', { text: '🦊🛡 SUSANOO FUSION · the armor wraps the Nine-Tails', kind: 'good' }); D.bus.emit('fusion', { on: true }); return true; },
  unfuse(quiet) { const g = this.game; if (!this.fz) return false; this.fz = 0; this.braceT = 0; this.dsh = null; this.fzT = 0; this.fzCd = D.FZ.cd * cm(this); if (this.fzm) { this.fzm.dir = -1; this.fzOut = this.fzm; this.fzm = null; }
    if (this.m) for (const Tl of this.m.tails) Tl.base.rotation.x = Tl.pitch; if (this.distF) { g.cam.dist = this.distF; this.distF = 0; } if (!quiet) D.bus.emit('toast', { text: '🦊 The Susanoo armor falls away', kind: '', quiet: true }); D.bus.emit('fusion', { on: false }); return true; },
  fzDrop() { if (this.fzm) { this.fzm.dispose(); this.fzm = null; } if (this.fzOut) { this.fzOut.dispose(); this.fzOut = null; } this.fz = 0; this.fzT = 0; },
  // runs inside the beast tick, after the beast animated this frame
  fzTick(dt) { const g = this.game, pl = this.pl, m = this.m;
    if (this.fzOut) { this.fzOut.update(dt, this.t); if (this.fzOut.k <= 0) { this.fzOut.dispose(); this.fzOut = null; } }
    if (this.aura) { if (this.fz && this.fzm) { this.aura.material.color.copy(this.fzCore); this.aura.scale.set(46, 46, 1); this.aura.material.opacity = 0.32 + Math.sin(this.t * 4) * 0.06; } else if (this.col) { this.aura.material.color.copy(this.col); this.aura.scale.set(34, 34, 1); } }
    if (!this.fz || !this.fzm) return; this.fzm.update(dt, this.t); this.fzT -= dt;
    { const p = pl && pl.profile; if (p && p.eyesOn !== true && !(g.sus && g.sus.force)) { this.unfuse(true); D.bus.emit('toast', { text: '👁 Your eyes switched off · the Susanoo armor fades', kind: 'warn' }); return; } } // C11 eyes gate (same rule as game/eyesGate.js; this lazy chunk has no import of it)
    if (this.fzBlade > 0) this.fzBlade -= dt; if (this.fzArrow > 0) this.fzArrow -= dt; if (this.fzSweep > 0) this.fzSweep -= dt;
    if (!pl.profile.godmode) { pl.chakra -= (pl.maxChakra * D.FZ.drain + ((pl.d && pl.d.chakraRegen) || 0)) * dt; if (pl.chakra <= 0) { pl.chakra = 0; this.unfuse(true); D.bus.emit('toast', { text: 'Out of chakra · the Susanoo armor breaks', kind: 'warn' }); return; } }
    if (this.fzT <= 0) { this.unfuse(true); D.bus.emit('toast', { text: '🦊 Fusion time is up · back to Full Beast', kind: 'warn', quiet: true }); return; }
    // the blade tails: lift and swing over the head for the crescent slash
    const sl = this.fzSlash; let swing = 0; if (sl) { sl.t += dt; const k = sl.t / 0.75; swing = k < 0.45 ? -0.6 * ease(k / 0.45) : k < 0.7 ? -0.6 + 2.6 * ease((k - 0.45) / 0.25) : 2.0 * (1 - ease(Math.min(1, (k - 0.7) / 0.3))); if (k >= 1) this.fzSlash = null; }
    if (m) m.tails.forEach((Tl, i) => { const blade = i === 3 || i === 5; Tl.base.rotation.x = Tl.pitch + (blade ? 0.25 + swing : swing * 0.25); });
    if (Math.random() < dt * (D.lowGfx(g) ? 10 : 28)) g.fx.emit(tmp.set(pl.pos.x + (Math.random() - 0.5) * 18, pl.pos.y + 2 + Math.random() * 24, pl.pos.z + (Math.random() - 0.5) * 18), { n: 1, color: Math.random() < 0.5 ? this.fzCol.getHex() : this.fzCore.getHex(), speed: 0.8, up: 4, life: 1.1, size: 1.2, gravity: -2.5 });
    // light attacks (claw) leave a Susanoo slash arc in front
    const st = pl.state || ''; if (st !== this.fzSt && (st.startsWith('light') || st === 'heavy')) this.fzArc(14, 0.35, 1); this.fzSt = st; },
  fzArc(r, life, side) { const g = this.game, pl = this.pl; const mesh = new T.Mesh(crescentGeo(r, 0.7, Math.PI * 0.9), D.basic(this.fzCol, { transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
    const fw = pl.forward(); mesh.position.set(pl.pos.x + fw.x * 10, pl.pos.y + 7, pl.pos.z + fw.z * 10); mesh.rotation.set(-Math.PI / 2 + 0.25, pl.yaw, side * 0.5, 'YXZ');
    g.fx.addMesh(mesh, life, (o, tt) => { o.scale.setScalar(0.7 + tt / life * 0.6); o.material.opacity = 0.9 * (1 - tt / life); }); },
  // jutsu 1 · Crescent Blade: the two long tail blades swing over the head and launch a wide crescent of chakra flame (pierces)
  fzBladeMove() { const F = KIT.blade, g = this.game, pl = this.pl; if (this.fzBlade > 0) { D.bus.emit('toast', { text: `${F.name} in ${Math.ceil(this.fzBlade)}s`, kind: 'warn', quiet: true }); return false; }
    if (!this.pay(F.cost, F.name)) return false; this.fzBlade = F.cd; this.fzSlash = { t: 0 }; this.fzAtk = 7; this.fzAtkAt = this.t; if (this.m) this.m.attack('claw'); D.sfx.growl();
    this.after(0.42, () => { if (!this.fz || !this.pl) return; g.shake(1.0); D.sfx.heavy && D.sfx.heavy(); const fw = pl.forward().clone(), y = pl.pos.y + 4.5, x0 = pl.pos.x + fw.x * 8, z0 = pl.pos.z + fw.z * 8, yaw = pl.yaw;
      const mesh = new T.Group(); const c1 = new T.Mesh(crescentGeo(F.w, 1.1, Math.PI * 0.95), D.basic(this.fzCol, { transparent: true, opacity: 0.85, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); const c2 = new T.Mesh(crescentGeo(F.w * 0.92, 0.45, Math.PI * 0.9), D.basic(0xffffff, { transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
      mesh.add(c1, c2); mesh.rotation.set(-Math.PI / 2 + 0.12, yaw, 0, 'YXZ'); const life = F.len / F.speed;
      g.fx.addMesh(mesh, life, (o, tt) => { const d = tt * F.speed; o.position.set(x0 + fw.x * d, y, z0 + fw.z * d); const k = tt / life; o.scale.setScalar(0.8 + k * 0.5); c1.material.opacity = 0.85 * (1 - k * k); c2.material.opacity = 0.9 * (1 - k); if (Math.random() < 0.6) g.fx.emit(o.position, { n: 2, color: this.fzCol.getHex(), speed: 3, up: 1, life: 0.5, size: 1.3 }); });
      const dmg = F.base + this.p.level * F.lv; lineHits(g, pl, F.len, F.w, (f, along) => this.after(along / F.speed, () => { if (!f.dead) D.applyHit(g, f, { dmg, from: pl, kind: 'jutsu', knock: 14, launch: 4, ignoreBlock: true }); })); });
    D.bus.emit('toast', { text: `${F.icon} ${F.name}`, kind: 'good', quiet: true }); return true; },
  // jutsu 2 · Flame Arrow: a chakra bow forms over the head, draws, and looses one flaming arrow that pierces everything in a long line
  fzArrowMove() { const F = KIT.arrow, g = this.game, pl = this.pl, m = this.m; if (this.fzArrow > 0) { D.bus.emit('toast', { text: `${F.name} in ${Math.ceil(this.fzArrow)}s`, kind: 'warn', quiet: true }); return false; }
    if (!this.pay(F.cost, F.name)) return false; this.fzArrow = F.cd; this.fzAtk = 8; this.fzAtkAt = this.t; if (m) m.attack('roar'); D.sfx.growl();
    const bow = new T.Group(); const bm = D.basic(this.fzCol, { transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
    const arc = new T.Mesh(new T.TorusGeometry(9, 0.35, 5, 40, Math.PI * 0.8), bm); arc.rotation.z = Math.PI * 0.1; bow.add(arc);
    const str = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 18 * Math.sin(Math.PI * 0.4), 4), D.basic(0xffffff, { transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); str.rotation.z = Math.PI / 2; str.position.y = 9 * Math.cos(Math.PI * 0.4); bow.add(str);
    const arw = new T.Group(); arw.add(new T.Mesh(new T.CylinderGeometry(0.25, 0.25, 14, 6), bm)); const tip = new T.Mesh(new T.ConeGeometry(0.9, 3, 4), D.basic(0xffffff, { transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); tip.position.y = 8.5; arw.add(tip); bow.add(arw);
    const at = () => { if (!this.m || !this.m.crystalPos) return tmp2.copy(pl.pos).setY(pl.pos.y + 20); this.m.crystalPos(tmp2); return tmp2; };
    const fw0 = pl.forward().clone(); g.fx.addMesh(bow, 0.9, (o, tt) => { const p = at(); o.position.set(p.x + fw0.x * 6, p.y + 3, p.z + fw0.z * 6); o.rotation.set(Math.PI / 2, 0, 0); o.rotateOnWorldAxis(tmp.set(0, 1, 0), pl.yaw + Math.PI); o.rotation.z += 0;
      const k = Math.min(1, tt / 0.25); bm.opacity = 0.85 * k * (tt > 0.75 ? (0.9 - tt) / 0.15 : 1); str.material.opacity = 0.9 * k * (tt > 0.75 ? (0.9 - tt) / 0.15 : 1); tip.material.opacity = tt < 0.62 ? k : 0; arw.visible = tt < 0.62; arw.position.y = -2 - Math.min(1, tt / 0.6) * 3; str.position.y = 9 * Math.cos(Math.PI * 0.4) - Math.min(1, tt / 0.6) * 3 * (tt < 0.62 ? 1 : 0); });
    this.after(0.56, () => { if (!this.fz || !this.pl) return; g.shake(1.2); D.sfx.heavy && D.sfx.heavy(); const p = at().clone(); const fw = pl.forward().clone(); const from = tmp.set(p.x + fw.x * 8, p.y + 3, p.z + fw.z * 8).clone();
      const tgt = g.nearestEnemy(pl.pos, F.len, fw, 0.55); const to = tgt ? new T.Vector3(tgt.pos.x, tgt.pos.y + 1.5, tgt.pos.z) : new T.Vector3(pl.pos.x + fw.x * F.len, pl.pos.y + 1, pl.pos.z + fw.z * F.len); const dir = to.clone().sub(from).normalize();
      const shot = new T.Group(); const core = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 16, 6), D.basic(0xffffff, { transparent: true, opacity: 0.95, depthWrite: false, blending: T.AdditiveBlending })); const glow = new T.Mesh(new T.CylinderGeometry(1.2, 0.2, 18, 8, 1, true), D.basic(this.fzCol, { transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
      const hd = new T.Mesh(new T.ConeGeometry(1.4, 4, 4), D.basic(this.fzCol, { transparent: true, opacity: 0.95, depthWrite: false, blending: T.AdditiveBlending })); hd.position.y = 10; shot.add(core, glow, hd); shot.quaternion.setFromUnitVectors(tmp2.set(0, 1, 0), dir);
      const life = F.len / F.speed; g.fx.addMesh(shot, life, (o, tt) => { o.position.copy(from).addScaledVector(dir, tt * F.speed); g.fx.emit(o.position, { n: 3, color: Math.random() < 0.5 ? this.fzCol.getHex() : 0xffffff, speed: 2, up: 0.5, life: 0.6, size: 1.6 }); });
      const dmg = F.base + this.p.level * F.lv; lineHits(g, pl, F.len, F.w, (f, along) => this.after(along / F.speed, () => { if (f.dead) return; D.applyHit(g, f, { dmg, from: pl, kind: 'jutsu', knock: 20, launch: 6, ignoreBlock: true });
        g.fx.emit(tmp.set(f.pos.x, f.pos.y + 1.5, f.pos.z), { n: 22, color: this.fzCol.getHex(), color2: 0xffffff, speed: 10, up: 5, life: 0.7, size: 1.2 }); })); });
    D.bus.emit('toast', { text: `${F.icon} ${F.name}`, kind: 'good', quiet: true }); return true; },
  // Heavy · Armored Tail Sweep: all nine blade tails sweep a full circle (bigger and harder than the normal sweep)
  fzSweepMove() { const F = KIT.fsweep, g = this.game, pl = this.pl; if (this.fzSweep > 0) { D.bus.emit('toast', { text: `${F.name} in ${Math.ceil(this.fzSweep)}s`, kind: 'warn', quiet: true }); return false; } this.fzSweep = F.cd;
    const m = this.m; if (m && m.isBx) m.attack('sweep'); this.fzAtk = 9; this.fzAtkAt = this.t; D.sfx.heavy(); g.shake(1.1);
    for (let i = 0; i < 3; i++) this.after(i * 0.11, () => this.fzArc(F.r * (0.55 + i * 0.2), 0.45, i % 2 ? -1 : 1));
    this.wave(F.r, 3, this.fzCol.getHex(), 0.6); D.aoe(g, pl.pos, F.r, 'player', f => D.applyHit(g, f, { dmg: F.base + this.p.level * F.lv, from: pl, kind: 'melee', knock: 22, launch: 5, ignoreBlock: true })); return true; },
  // wrappers: while fused, jutsu 1/2 and Heavy become the fusion moves
  pounceMove() { return this.fz ? this.fzBladeMove() : base.pounceMove.call(this); },
  sigMove() { return this.fz ? this.fzArrowMove() : base.sigMove.call(this); },
  sweep() { return this.fz ? (this.T > 0 && this.fzSweepMove()) : base.sweep.call(this); },
  tick(dt) { if (this.fz) this.T += dt; base.tick.call(this, dt); if (this.T > 0 || this.fzOut) this.fzTick(dt); if (this.T > 0) this.kitTick(dt); }, // the beast's own clock pauses while fused
  end() { this.kitClear(); const g = this.game, pl = this.pl, m = this.m; const wasFz = !!this.fz, fzm = this.fzm; this.fzm = null; this.fzDrop(); if (wasFz && this.distF) { g.cam.dist = this.distF; this.distF = 0; }
    if (wasFz) { this.fzCd = D.FZ.cd * cm(this); D.bus.emit('fusion', { on: false }); }
    if (this.exit) this.exitDone();
    // Trae 10:10 PM: on de-transform the beast slowly fades away and the shinobi floats down from the head instead of snapping to the ground
    if (m && m.isBx && pl && !pl.dead && m.crystalPos && !this.noFade) { m.root.updateMatrixWorld(true); m.crystalPos(tmp); const h = Math.max(0, tmp.y - 0.92 - pl.pos.y);
      const cam = { maxD: g.cam.maxD, lift: g.cam.lift, dist: g.cam.dist, pitch: g.cam.pitch }, d0 = this.dist0;
      const mats = []; m.root.traverse(o => { if (o.material && !mats.includes(o.material) && !(fzm && fzm.meshes.includes(o))) { const mm = o.material; mm.userData.o0 = mm.opacity; if (!mm.transparent) { mm.transparent = true; mm.needsUpdate = true; } mm.depthWrite = false; mats.push(mm); } });
      this.m = null; base.end.call(this); this.exit = { t: 0, dur: D.FZ.exitDur, m, h, x: pl.pos.x, z: pl.pos.z, mats, cam, dist0: d0, fzm }; g.cam.maxD = cam.maxD; g.cam.lift = cam.lift; g.cam.dist = cam.dist; g.cam.pitch = cam.pitch; pl.invulnT = Math.max(pl.invulnT || 0, D.FZ.exitDur + 0.3);
      D.bus.emit('toast', { text: '🦊 The beast fades… you drift down', kind: '', quiet: true }); return; }
    if (fzm) fzm.dispose(); base.end.call(this); },
  // the slow de-transform, driven from FullBeast.update / post while this.exit is set
  exitTick(dt) { const e = this.exit, g = this.game, pl = this.pl; if (!e) return; e.t += dt; const k = Math.min(1, e.t / e.dur);
    if (!pl || pl.dead) { this.exitDone(); return; }
    const fade = 1 - ease(Math.min(1, k * 1.15)); for (const mm of e.mats) mm.opacity = (mm.userData.o0 ?? 1) * fade; if (e.fzm) { e.fzm.U.uOp.value = fade; e.fzm.update(dt, this.t); } e.m.root.scale.setScalar(e.m.baseScale * (1 + 0.04 * k)); e.m.root.position.y = pl.pos.y + k * 1.5;
    if (Math.random() < dt * (D.lowGfx(g) ? 30 : 80) * (1 - k * 0.6)) g.fx.emit(tmp.set(e.x + (Math.random() - 0.5) * 16, pl.pos.y + Math.random() * 24 * (1 - k * 0.5), e.z + (Math.random() - 0.5) * 16), { n: 1, color: e.m.col || 0xff7a2a, speed: 0.6, up: 3, life: 1.3, size: 1.3, gravity: -2 });
    if (pl.pos) { pl.pos.x = e.x; pl.pos.z = e.z; if (pl.vel) { pl.vel.x = 0; pl.vel.z = 0; } }
    const y = e.h * (1 - ease(k)); g.cam.lift = Math.max(0, y * 0.75 + 4 * (1 - k)); g.cam.dist = (e.dist0 || 8) + (e.cam.dist - (e.dist0 || 8)) * (1 - ease(k));
    if (k >= 1) this.exitDone(); },
  exitDone() { const e = this.exit, g = this.game; if (!e) return; this.exit = null; if (e.fzm) e.fzm.dispose(); g.scene.remove(e.m.root); if (e.m.dispose) e.m.dispose(); for (const mm of e.mats) mm.dispose && mm.dispose(); g.cam.maxD = 0; g.cam.lift = 0; if (e.dist0) g.cam.dist = e.dist0; const pl = this.pl; if (pl && pl.model) { pl.model.root.visible = true; pl.model.root.position.copy(pl.pos); } },
  post(dt) { const e = this.exit, pl = this.pl; if (e && pl && pl.model) { const k = Math.min(1, e.t / e.dur), r = pl.model.root; r.visible = true; r.position.set(pl.pos.x, pl.pos.y + e.h * (1 - ease(k)) + Math.sin(this.t * 2) * 0.06 * (1 - k), pl.pos.z); r.rotation.y = pl.yaw; return; } base.post.call(this, dt); },
  status() { const s = base.status.call(this); s.fz = this.fz ? this.fzT : 0; s.fzCd = this.fzCd || 0; Object.assign(s, this.fzInfo());
    if (this.fz) { const B = KIT.blade, A = KIT.arrow; s.m1 = [B.icon, B.name, this.fzBlade || 0, B.cd]; s.m2 = [A.icon, A.name, this.fzArrow || 0, A.cd]; s.sigName = A.name; s.sigIcon = A.icon; } s.kit = this.kitOn ? this.kitOn() : false; s.brace = this.braceT || 0; return s; },
  vxAtk() { if (this.kAtk && this.kAtkAt && this.t - this.kAtkAt < 0.8) return this.kAtk; if (this.fz && this.fzAtkAt && this.t - this.fzAtkAt < 0.8) return this.fzAtk; return base.vxAtk.call(this); },
});
// other players: wrap / unwrap a remote full beast in the armor (MP key fz = 1, sc = the Susanoo colour)
export function fzRemote(rp, m, on, sc, dt, t) { if (!m || !m.isBx || m.id !== 'ninetails') on = false;
  if (on && !rp.fzm) { rp.fzm = buildFz(m, D.susSpec(sc || 'violet'), true); rp.fzm.dir = 1; rp.fzBeast = m; }
  if (rp.fzm && (rp.fzBeast !== m)) { rp.fzm.dispose(); rp.fzm = null; return; }
  if (rp.fzm) { rp.fzm.dir = on ? 1 : -1; rp.fzm.update(dt, t); if (!on && rp.fzm.k <= 0) { rp.fzm.dispose(); rp.fzm = null; } } }

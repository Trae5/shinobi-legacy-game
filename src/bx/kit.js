// v1.118.5 the Nine-Tails ability kits (numbers: kitData.js). Mixed onto FullBeast.prototype with the beast host + fusion layer.
import { KIT, BEAST_KIT, FUSED_KIT, SLOT_KEYS, FA } from './kitData.js';
let D = null, T = null, tmp = null, tmp2 = null;
export function initKit(d) { D = d; T = d.T; tmp = new T.Vector3(); tmp2 = new T.Vector3(); }
const ease = (k) => k * k * (3 - 2 * k);
const add = (c, o = 0.85, side) => D.basic(c, { transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending, side: side || 0 });
function ahead(pl, f, arc) { const dx = f.pos.x - pl.pos.x, dz = f.pos.z - pl.pos.z, d = Math.hypot(dx, dz) || 1; const fw = pl.forward(); return (dx * fw.x + dz * fw.z) / d > arc; }
function lineHits(g, pl, len, w, fn, from) { const fw = pl.forward(), o = from || pl.pos; D.aoe(g, o, len, 'player', (f) => { const dx = f.pos.x - o.x, dz = f.pos.z - o.z; const along = dx * fw.x + dz * fw.z; if (along < -3) return; if (Math.abs(dx * fw.z - dz * fw.x) < w + (f.radius || 0.5)) fn(f, Math.max(0, along)); }); }
function ringFx(g, at, r, col, life, y = 0.6, th = 0.16) { const m = new T.Mesh(new T.TorusGeometry(1, th, 6, 48), add(col, 0.85)); m.rotation.x = Math.PI / 2; m.position.set(at.x, at.y + y, at.z); g.fx.addMesh(m, life, (o, tt) => { const s = 1 + tt / life * r; o.scale.set(s, s, 1); o.material.opacity = 0.85 * (1 - tt / life); }); }
function crescent(r, w, arc) { const g = new T.TorusGeometry(r, w, 4, 36, arc); g.rotateZ(-arc / 2 + Math.PI / 2); g.scale(1, 1, 0.25); return g; }
export const kitMethods = () => ({
  kitOn() { const m = this.m; return !!(this.T > 0 && m && m.isBx && this.p && this.p.powers.beast === 'ninetails'); },
  kitList() { return this.fz ? FUSED_KIT : BEAST_KIT; },
  kcd(id) { const k = this.kc || (this.kc = {}); switch (id) { case 'pounce': return this.pounceT || 0; case 'ember': return this.sigT || 0; case 'bomb': case 'fbomb': return this.bombCdT || 0; case 'roar': return this.roarT || 0; case 'sweep': return this.sweepT || 0;
    case 'blade': return this.fzBlade || 0; case 'arrow': return this.fzArrow || 0; case 'fsweep': return this.fzSweep || 0; default: return k[id] || 0; } },
  kReady(id) { const c = this.kcd(id); if (c > 0) { D.bus.emit('toast', { text: `${KIT[id].name} in ${Math.ceil(c)}s`, kind: 'warn', quiet: true }); return false; } return true; },
  kStart(id) { const M = KIT[id]; if (!this.kReady(id)) return false; if (M.cost && !this.pay(M.cost, M.name)) return false; (this.kc || (this.kc = {}))[id] = M.cd; this.kAtk = FA[id] || 0; this.kAtkAt = this.t; D.bus.emit('toast', { text: `${M.icon} ${M.name}`, kind: 'good', quiet: true }); return true; },
  useSlot(i) { const id = this.kitList()[i - 1]; if (!id || this.T <= 0) return false; this.kLast = id;
    switch (id) { case 'pounce': return this.pounceMove(); case 'ember': return this.sigMove(); case 'bomb': case 'fbomb': return this.bomb(); case 'roar': return this.roar(); case 'sweep': return this.sweep();
      case 'blade': return this.fzBladeMove(); case 'arrow': return this.fzArrowMove(); case 'fsweep': return this.fzSweepMove();
      case 'claws': return this.kClaws(); case 'slam': return this.kSlam(); case 'whip': return this.kWhip(); case 'dash': return this.kDash(); case 'rain': return this.kRain(); case 'brace': return this.kBrace(); case 'quake': return this.kQuake(); case 'ult': return this.kUlt(); }
    return false; },
  // game-time scheduler (VFX and delayed hits follow the game clock, not the wall clock)
  after(s, fn) { (this.acts || (this.acts = [])).push({ t: s, fn }); },
  kitTick(dt) { const a = this.acts; if (a && a.length) { for (let i = 0; i < a.length; i++) a[i].t -= dt; const due = a.filter(x => x.t <= 0); this.acts = a.filter(x => x.t > 0); for (const x of due) { try { x.fn(); } catch (e) { console.warn(e); } } }
    const kc = this.kc; if (kc) for (const k in kc) if (kc[k] > 0) kc[k] -= dt;
    if (this.braceT > 0) { this.braceT -= dt; if (this.fzm) this.fzm.U.uBr.value = Math.min(1, this.braceT) * (0.75 + Math.sin(this.t * 10) * 0.25); if (this.braceT <= 0 && this.fzm) this.fzm.U.uBr.value = 0; }
    if (this.dsh) this.kDashTick(dt); if (this.grab) this.kWhipTick(dt); if (this.tl) this.kTailPose(dt); this.kHud(); },
  kitClear() { this.acts = []; this.dsh = null; this.braceT = 0; if (this.grab) { this.grab.mesh && this.game.scene.remove(this.grab.mesh); this.grab = null; } this.tl = null; this.kHud(true); },
  col2() { return this.fz && this.fzCol ? this.fzCol : this.col; },
  slash(r, life, side, col, y = 7, d = 10) { const g = this.game, pl = this.pl; const mesh = new T.Mesh(crescent(r, 1.25, Math.PI * 0.9), add(col, 1, T.DoubleSide)); const core = new T.Mesh(crescent(r, 0.45, Math.PI * 0.8), add(0xffffff, 1, T.DoubleSide)); mesh.add(core); const fw = pl.forward();
    mesh.position.set(pl.pos.x + fw.x * d, pl.pos.y + y, pl.pos.z + fw.z * d); mesh.rotation.set(-Math.PI / 2 + 0.25, pl.yaw, side * 0.5, 'YXZ'); g.fx.addMesh(mesh, life, (o, tt) => { o.scale.setScalar(0.7 + tt / life * 0.6); o.material.opacity = 1 - tt / life; core.material.opacity = 1 - tt / life; o.rotation.z = side * (0.5 - tt / life * 1.4); }); },
  // tails pose override (slam: all nine rear up over the head and come down)
  kTailPose(dt) { const tl = this.tl, m = this.m; if (!m) { this.tl = null; return; } tl.t += dt; const k = tl.t / tl.dur; let s = k < 0.55 ? -0.9 * ease(k / 0.55) : k < 0.75 ? -0.9 + 2.9 * ease((k - 0.55) / 0.2) : 2.0 * (1 - ease(Math.min(1, (k - 0.75) / 0.25)));
    m.tails.forEach((Tl, i) => { Tl.base.rotation.x = Tl.pitch + s * (0.8 + (i % 3) * 0.1); }); if (k >= 1) { m.tails.forEach(Tl => { Tl.base.rotation.x = Tl.pitch; }); this.tl = null; } },
  // ===== plain Full Beast (Nine-Tails) =====
  kClaws() { const M = KIT.claws, g = this.game, pl = this.pl; if (!this.kStart('claws')) return false; const col = this.col.getHex();
    for (let i = 0; i < M.hits; i++) this.after(i * 0.24, () => { if (this.T <= 0) return; if (this.m) this.m.attack('claw'); D.sfx.growl && i === 0 && D.sfx.growl(); this.slash(15 + i * 2, 0.32, i % 2 ? -1 : 1, i === 2 ? 0xffffff : col, 5 + i, 11); g.shake(0.4);
      D.aoe(g, pl.pos, M.r, 'player', f => { if (!ahead(pl, f, M.arc)) return; D.applyHit(g, f, { dmg: M.base + this.p.level * M.lv, from: pl, kind: 'melee', knock: i === 2 ? 16 : 5, launch: i === 2 ? 5 : 1, ignoreBlock: i === 2 }); }); });
    return true; },
  kSlam() { const M = KIT.slam, g = this.game, pl = this.pl; if (!this.kStart('slam')) return false; this.tl = { t: 0, dur: 1.15 }; D.sfx.growl();
    this.after(0.72, () => { if (this.T <= 0) return; const fw = pl.forward(); const at = tmp2.set(pl.pos.x + fw.x * M.at, pl.pos.y, pl.pos.z + fw.z * M.at).clone(); g.shake(1.6); D.sfx.heavy(); const col = this.col2().getHex();
      ringFx(g, at, M.r * 1.2, col, 0.7, 0.4, 0.3); ringFx(g, at, M.r * 0.7, 0xffffff, 0.45, 0.6); g.fx.emit(at, { n: D.lowGfx(g) ? 26 : 60, color: this.m && this.m.dust || 0xc8a070, color2: col, speed: 16, up: 9, life: 1.1, size: 2.6, sizeEnd: 5, drag: 2 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const sp = new T.Mesh(new T.ConeGeometry(1.1, 6, 5), add(col, 0.8)); sp.position.set(at.x + Math.cos(a) * 6, at.y, at.z + Math.sin(a) * 6); sp.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.fx.addMesh(sp, 0.7, (o, tt) => { const k = Math.min(1, tt / 0.12); o.scale.set(1, k, 1); o.position.y = at.y + 3 * k; o.material.opacity = 0.8 * (1 - tt / 0.7); }); }
      D.aoe(g, at, M.r, 'player', (f, d) => { D.applyHit(g, f, { dmg: (M.base + this.p.level * M.lv) * (d < M.r * 0.5 ? 1 : 0.7), from: pl, kind: 'melee', knock: 10, launch: 9, ignoreBlock: true }); f.stunT = Math.max(f.stunT || 0, M.stun); }); });
    return true; },
  kWhip() { const M = KIT.whip, g = this.game, pl = this.pl; const tgt = g.nearestEnemy(pl.pos, M.range, pl.forward(), 0.3) || g.nearestEnemy(pl.pos, M.range * 0.6); if (!tgt) { D.bus.emit('toast', { text: 'No enemy in reach for the tail grab', kind: 'warn', quiet: true }); return false; }
    if (!this.kStart('whip')) return false; D.sfx.growl(); if (this.m) this.m.attack('sweep');
    const mesh = new T.Group(); const core = new T.Mesh(new T.CylinderGeometry(1.6, 2.6, 1, 10, 1, true), add(this.col2().getHex(), 0.8, T.DoubleSide)); const hot = new T.Mesh(new T.CylinderGeometry(0.6, 1.0, 1, 8), add(0xffffff, 0.9)); const claw = new T.Mesh(new T.ConeGeometry(2.4, 5, 5), add(0xffffff, 0.9)); claw.position.y = 0.5; mesh.add(claw); mesh.add(core, hot); g.scene.add(mesh);
    this.grab = { t: 0, f: tgt, mesh, core, hot, claw, hit: false, from: tgt.pos.clone() }; return true; },
  kWhipTick(dt) { const gr = this.grab, g = this.game, pl = this.pl, M = KIT.whip; gr.t += dt; const f = gr.f; const fw = pl.forward(); const hold = tmp2.set(pl.pos.x + fw.x * 11, pl.pos.y, pl.pos.z + fw.z * 11);
    const reach = Math.min(1, gr.t / 0.25), pull = gr.t > 0.3 ? Math.min(1, (gr.t - 0.3) / 0.35) : 0;
    if (f && !f.dead && pull > 0) { f.pos.lerpVectors(gr.from, hold, ease(pull)); f.pos.y = pl.pos.y + Math.sin(pull * Math.PI) * 9; }
    const base = this.m ? (this.m.root.updateMatrixWorld(true), this.m.tails[4].segs[2].getWorldPosition(tmp)) : tmp.copy(pl.pos).setY(pl.pos.y + 10); const end = f ? new T.Vector3(f.pos.x, f.pos.y + 1.2, f.pos.z) : hold; const tip = base.clone().lerp(end, reach);
    const L = base.distanceTo(tip) || 0.01; gr.mesh.position.copy(base).lerp(tip, 0.5); gr.core.scale.set(1, L, 1); gr.hot.scale.set(1, L, 1); gr.claw.position.y = L / 2; gr.mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tip.clone().sub(base).normalize());
    if (Math.random() < 0.7) g.fx.emit(tip, { n: 2, color: this.col2().getHex(), speed: 3, up: 1, life: 0.4, size: 1.2 });
    if (pull >= 1 && !gr.hit) { gr.hit = true; if (f && !f.dead) { f.pos.y = pl.pos.y; D.applyHit(g, f, { dmg: M.base + this.p.level * M.lv, from: pl, kind: 'melee', knock: 6, launch: 6, ignoreBlock: true }); f.stunT = Math.max(f.stunT || 0, 0.8); } g.shake(1.0); D.sfx.heavy(); ringFx(g, hold, 9, this.col2().getHex(), 0.5); }
    if (gr.t > 0.9) { g.scene.remove(gr.mesh); this.grab = null; } },
  // ===== fused with Susanoo =====
  kDash() { const M = KIT.dash, g = this.game, pl = this.pl; if (!this.kStart('dash')) return false; const fw = pl.forward(); this.dsh = { t: 0, vx: fw.x * M.len / M.dur, vz: fw.z * M.len / M.dur, hit: new Set() }; this.fzSlash = { t: 0.3 };
    D.sfx.growl(); g.shake(0.8); pl.invulnT = Math.max(pl.invulnT || 0, M.dur + 0.2); return true; },
  kDashTick(dt) { const ds = this.dsh, g = this.game, pl = this.pl, M = KIT.dash; ds.t += dt; pl.pos.x += ds.vx * dt; pl.pos.z += ds.vz * dt; const col = this.fzCol.getHex();
    g.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 6 + Math.random() * 10, pl.pos.z), { n: 3, color: Math.random() < 0.5 ? col : 0xffffff, speed: 2, up: 1, life: 0.5, size: 1.8 });
    D.aoe(g, pl.pos, M.w, 'player', f => { if (ds.hit.has(f)) return; ds.hit.add(f); D.applyHit(g, f, { dmg: M.base + this.p.level * M.lv, from: pl, kind: 'melee', knock: 18, launch: 6, ignoreBlock: true }); g.fx.emit(tmp2.set(f.pos.x, f.pos.y + 1.5, f.pos.z), { n: 16, color: col, color2: 0xffffff, speed: 9, up: 4, life: 0.6, size: 1.1 }); });
    if (ds.t >= M.dur) { this.dsh = null; this.slash(18, 0.4, 1, col, 6, 6); this.slash(18, 0.4, -1, 0xffffff, 8, 6); ringFx(g, pl.pos, 14, col, 0.45); g.shake(0.9); } },
  kRain() { const M = KIT.rain, g = this.game, pl = this.pl; if (!this.kStart('rain')) return false; if (this.m) this.m.attack('roar'); D.sfx.growl();
    const fw = pl.forward(); const tgt = g.nearestEnemy(pl.pos, M.at + 16, fw, 0.4); const c = tgt ? tgt.pos.clone() : new T.Vector3(pl.pos.x + fw.x * M.at, pl.pos.y, pl.pos.z + fw.z * M.at); const col = this.fzCol.getHex(); const dmg = M.base + this.p.level * M.lv;
    ringFx(g, c, M.r, col, 1.6, 0.3, 0.12);
    for (let i = 0; i < M.n; i++) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * M.r, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, dl = 0.35 + i * 0.07;
      this.after(dl, () => { const arw = new T.Group(); arw.add(new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 7, 5), add(col, 0.9)), new T.Mesh(new T.ConeGeometry(0.55, 1.8, 4), add(0xffffff, 0.95))); arw.children[1].position.y = -4.2; const life = 0.32;
        g.fx.addMesh(arw, life, (o, tt) => { const k = tt / life; o.position.set(x + 6 * (1 - k), c.y + 46 * (1 - k) + 1, z); o.rotation.z = -0.13; });
        this.after(life, () => { const at = tmp.set(x, c.y, z); ringFx(g, at, M.hitR, col, 0.35, 0.3, 0.12); g.fx.emit(at, { n: 8, color: col, color2: 0xffffff, speed: 7, up: 5, life: 0.5, size: 1.0 }); D.aoe(g, at, M.hitR, 'player', f => D.applyHit(g, f, { dmg, from: pl, kind: 'jutsu', knock: 3, launch: 2, ignoreBlock: true })); if (i % 4 === 0) g.shake(0.3); }); }); }
    return true; },
  kBrace() { const M = KIT.brace, g = this.game, pl = this.pl; if (!this.kStart('brace')) return false; this.braceT = M.dur; D.sfx.heavy(); g.shake(0.9); const col = this.fzCol.getHex();
    ringFx(g, pl.pos, 22, col, 0.6, 1, 0.4); ringFx(g, pl.pos, 16, 0xffffff, 0.45, 6, 0.25); D.aoe(g, pl.pos, 18, 'player', f => D.applyHit(g, f, { dmg: 8, from: pl, kind: 'jutsu', knock: M.push, launch: 3, ignoreBlock: true }));
    const sh = new T.Mesh(new T.SphereGeometry(1, 24, 16), add(col, 0.25, T.BackSide)); g.fx.addMesh(sh, M.dur, (o, tt) => { o.position.set(pl.pos.x, pl.pos.y + 10, pl.pos.z); o.scale.set(19, 15, 23); o.rotation.y = pl.yaw; o.material.opacity = (0.22 + Math.sin(tt * 9) * 0.05) * Math.min(1, (M.dur - tt) * 3); }); return true; },
  kQuake() { const M = KIT.quake, g = this.game, pl = this.pl; if (!this.kStart('quake')) return false; if (this.m) this.m.attack('roar'); D.sfx.growl(); const col = this.fzCol.getHex();
    const orb = new T.Mesh(new T.SphereGeometry(1, 16, 12), add(col, 0.6)); g.fx.addMesh(orb, M.charge, (o, tt) => { const p = this.m && this.m.mouthPos ? this.m.mouthPos(tmp) : tmp.copy(pl.pos).setY(pl.pos.y + 12); o.position.copy(p); o.scale.setScalar(1 + tt / M.charge * 4); });
    for (let i = 0; i < 18; i++) this.after(i * 0.035, () => { const p = this.m && this.m.mouthPos ? this.m.mouthPos(new T.Vector3()) : pl.pos.clone(); const a = Math.random() * Math.PI * 2; g.fx.emit(tmp.set(p.x + Math.cos(a) * 14, p.y + (Math.random() - 0.5) * 10, p.z + Math.sin(a) * 14), { n: 1, color: col, speed: 0.4, life: 0.5, size: 1.4 }); });
    this.after(M.charge, () => { if (this.T <= 0) return; g.shake(2.0); D.sfx.growl(); D.sfx.heavy(); for (let i = 0; i < 3; i++) this.after(i * 0.12, () => ringFx(g, pl.pos, M.r, i === 1 ? 0xffffff : col, 0.75, 1 + i * 4, 0.5 - i * 0.12));
      const dome = new T.Mesh(new T.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), add(col, 0.4, T.DoubleSide)); g.fx.addMesh(dome, 0.7, (o, tt) => { o.position.copy(pl.pos); const s = 4 + tt / 0.7 * M.r; o.scale.set(s, s * 0.45, s); o.material.opacity = 0.4 * (1 - tt / 0.7); });
      D.aoe(g, pl.pos, M.r, 'player', (f, d) => { D.applyHit(g, f, { dmg: (M.base + this.p.level * M.lv) * (d < M.r * 0.5 ? 1 : 0.65), from: pl, kind: 'jutsu', knock: 34, launch: 8, ignoreBlock: true }); f.stunT = Math.max(f.stunT || 0, M.stun); }); });
    return true; },
  // ultimate: a giant Susanoo blade forms above the armored fox, charges, and splits the ground in a long line ahead
  kUlt() { const M = KIT.ult, g = this.game, pl = this.pl; if (!this.kStart('ult')) return false; D.sfx.growl(); setTimeout(() => D.sfx.growl(), 300); const col = this.fzCol.getHex(); const yaw = pl.yaw; const fw = pl.forward().clone(); const o0 = pl.pos.clone();
    const piv = new T.Group(); const blade = new T.Group(); piv.add(blade);
    const L = 38;
    const b1 = new T.Mesh(new T.BoxGeometry(4.2, L, 0.7), add(col, 0.75)); b1.position.y = L / 2 + 4; const b2 = new T.Mesh(new T.BoxGeometry(1.4, L * 0.98, 0.9), add(0xffffff, 0.85)); b2.position.y = L / 2 + 4; const tip = new T.Mesh(new T.ConeGeometry(2.97, 9, 4), add(col, 0.8)); tip.position.y = L + 8.5; tip.rotation.y = Math.PI / 4; tip.scale.z = 0.24;
    const guard = new T.Mesh(new T.BoxGeometry(11, 1.4, 2), add(0xffffff, 0.8)); guard.position.y = 3.6; const grip = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 7, 6), add(col, 0.7)); grip.position.y = 0;
    blade.add(b1, b2, tip, guard, grip); const total = M.charge + 0.28 + 0.8;
    g.fx.addMesh(piv, total, (o, tt) => { o.position.set(o0.x - fw.x * 2, o0.y + 16, o0.z - fw.z * 2); o.rotation.set(0, yaw, 0); const k = Math.min(1, tt / M.charge), sw = tt > M.charge ? Math.min(1, (tt - M.charge) / 0.28) : 0;
      blade.rotation.x = -0.25 + ease(sw) * 1.95 - (1 - k) * 0.2; blade.scale.setScalar(0.25 + 0.75 * ease(k)); const fade = tt > M.charge + 0.28 ? 1 - (tt - M.charge - 0.28) / 0.8 : 1; for (const c of blade.children) c.material.opacity = (c === b2 || c === guard ? 0.85 : 0.75) * fade * (0.6 + 0.4 * k);
      if (k < 1 && Math.random() < 0.8) { const a = Math.random() * Math.PI * 2; g.fx.emit(tmp.set(o.position.x + Math.cos(a) * 18, o.position.y + Math.random() * 30, o.position.z + Math.sin(a) * 18), { n: 1, color: col, speed: 0.5, up: 4, life: 0.6, size: 1.6, gravity: -3 }); } });
    this.after(M.charge * 0.5, () => g.shake(0.6)); this.after(M.charge, () => { D.sfx.heavy(); });
    this.after(M.charge + 0.26, () => { if (this.T <= 0) return; g.shake(2.6); D.sfx.heavy(); D.sfx.growl(); const dmg = M.base + this.p.level * M.lv;
      const crack = new T.Mesh(new T.PlaneGeometry(M.w * 0.55, M.len), add(col, 0.85, T.DoubleSide)); crack.rotation.set(-Math.PI / 2, 0, -yaw); crack.position.set(o0.x + fw.x * (M.len / 2 + 4), o0.y + 0.15, o0.z + fw.z * (M.len / 2 + 4));
      g.fx.addMesh(crack, 1.6, (o, tt) => { o.material.opacity = 0.85 * (1 - tt / 1.6); o.scale.x = 0.3 + Math.min(1, tt / 0.15) * 0.7; });
      for (let i = 0; i < 9; i++) { const d = 8 + i * (M.len - 8) / 8; const at = new T.Vector3(o0.x + fw.x * d, o0.y, o0.z + fw.z * d); this.after(i * 0.03, () => { ringFx(g, at, 7, i % 2 ? 0xffffff : col, 0.5, 0.4, 0.2); g.fx.emit(at, { n: D.lowGfx(g) ? 8 : 18, color: col, color2: 0xffffff, speed: 12, up: 10, life: 0.9, size: 2.0 }); }); }
      lineHits(g, pl, M.len + 4, M.w, (f) => { D.applyHit(g, f, { dmg, from: pl, kind: 'jutsu', knock: 26, launch: 10, ignoreBlock: true }); f.stunT = Math.max(f.stunT || 0, 1.0); }, o0); });
    return true; },
  // ---- the move bar (keys 1-4, 5-8, 9 · tap on phones): replaces the jutsu bar while the Nine-Tails stands ----
  kHud(off) { const app = globalThis.SL; const on = !off && this.kitOn() && !!(app && app.playing) && !this.exit; document.body.classList.toggle('bxOn', on);
    if (!this.kBar) { if (!on) return; const bar = this.kBar = document.createElement('div'); bar.className = 'susMoves bxMoves'; bar.id = 'bxMoves'; bar.setAttribute('aria-label', 'Beast moves'); (document.getElementById('ui') || document.body).append(bar); this.kBtn = []; }
    const bar = this.kBar; const list = this.kitList(); const touch = !!(app && app.isTouch); const cds = list.map(id => Math.ceil(this.kcd(id)));
    const hk = [on, this.fz ? 1 : 0, touch, ...cds, this.braceT > 0].join(); if (hk === this.kHk) return; this.kHk = hk; bar.style.display = on ? '' : 'none'; if (!on) return; bar.classList.toggle('touch', touch); bar.classList.toggle('fz', !!this.fz);
    const sc = this.fz && this.fzCore ? '#' + this.fzCore.getHexString() : '#ff6a10', sr = this.fz && this.fzCol ? '#' + this.fzCol.getHexString() : '#ffd27a'; bar.style.setProperty('--sc', sc); bar.style.setProperty('--sr', sr);
    const ks = (app && app.settings && app.settings.keys) || {}; const kn = (c) => !c ? '' : c.startsWith('Digit') ? c.slice(5) : c.startsWith('Key') ? c.slice(3) : c;
    for (let i = 0; i < 9; i++) { const id = list[i]; let b = this.kBtn[i];
      if (!b) { b = document.createElement('button'); b.className = 'susMv'; b.draggable = false; b.innerHTML = '<span class="k"></span><span class="ic"></span><span class="n"></span><span class="cd"></span>'; const n = i + 1;
        b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); this.reqMove = n; }); const up = () => b.classList.remove('down'); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('click', e => e.preventDefault()); this.kBtn[i] = b; bar.append(b); }
      if (!id) { b.style.display = 'none'; continue; } b.style.display = ''; const M = KIT[id]; if (b.dataset.k !== id) { b.dataset.k = id; b.dataset.bx = id; b.setAttribute('aria-label', M.name); b.title = M.name; b.querySelector('.ic').textContent = M.icon; b.querySelector('.n').textContent = M.name; }
      b.classList.toggle('cdOn', cds[i] > 0); b.classList.toggle('on', id === 'brace' && this.braceT > 0); b.querySelector('.cd').textContent = cds[i] > 0 ? cds[i] : ''; b.querySelector('.k').textContent = touch ? '' : kn(ks[SLOT_KEYS[i]]) || String(i + 1); } },
});
export { KIT, BEAST_KIT, FUSED_KIT, SLOT_KEYS };

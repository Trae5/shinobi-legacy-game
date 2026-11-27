// v1.116 Ryukami (Celestial) runtime: the 8 Celestial techniques, Eyes of Creation passives, God of the Celestial Realm,
// Creation of the Heavenly Realm, and the Celestial Shrine (altar, seals, Celestial Guardian, Heavenly Ascension waves).
import * as THREE from 'three';
import { applyHit, spawnProjectile, aoe, sphereFx } from './combat.js';
import { JUTSU_FX } from './jutsu.js';
import { basic, toon, softDot, textSprite } from './gfx.js';
import { sfx } from './audio.js';
import { bus } from '../core/events.js';
import { groundAt, addPad, addCollider, addBoxCollider } from '../core/terrain.js';
import { Enemy } from './enemies.js';
import * as CQ from '../core/celQuest.js';
import { CEL_SHRINE, CEL_GOD, CEL_GUARDIAN, CEL_QUEST } from '../core/celData.js';
import * as S from '../core/state.js';

const GOLD = 0xffe28a, WHITE = 0xfffaf0, PALE = 0xfff1b8;
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const glowSprite = (color, s, op = 0.9) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: op })); m.scale.setScalar(s); return m; };
const tgtOf = (game, pl, r = 26) => game.nearestEnemy(pl.pos, r, pl.forward(), 0.25) || game.nearestEnemy(pl.pos, r * 0.7);
const hitE = (game, pl, f, dmg, extra = {}) => applyHit(game, f, { dmg, from: pl, kind: 'jutsu', celBy: extra.by, ...extra });

// ---------------- techniques ----------------
Object.assign(JUTSU_FX, {
  cel_judgment(game, pl, jm) { const C = game.cel; const t = tgtOf(game, pl, 30); const at = t ? t.pos.clone() : pl.pos.clone().addScaledVector(pl.forward(), 9); if (t) pl.faceTo(t.pos.x, t.pos.z, 1);
    sfx.celBeam(); const m = jm * C.mul(); const y = groundAt(at.x, at.z);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 40, 20, 1, true), basic(WHITE, { transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); pillar.position.set(at.x, y + 20, at.z);
    game.fx.addMesh(pillar, 0.8, (o, tt) => { o.scale.set(1 + tt * 0.6, 1, 1 + tt * 0.6); o.material.opacity = 0.85 * (1 - tt / 0.8); });
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 40, 12, 1, true), basic(GOLD, { transparent: true, opacity: 1, depthWrite: false })); core.position.copy(pillar.position); game.fx.addMesh(core, 0.6, (o, tt) => { o.material.opacity = 1 - tt / 0.6; });
    setTimeout(() => { if (!game.player) return; game.shake(0.5); const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 1.2, 40), basic(GOLD, { transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(at.x, y + 0.15, at.z);
      game.fx.addMesh(ring, 0.6, (o, tt) => { o.scale.setScalar(1 + tt * 12); o.material.opacity = 0.9 * (1 - tt / 0.6); }); game.fx.emit(tmp.set(at.x, y + 1, at.z), { n: 60, color: WHITE, color2: GOLD, speed: 9, up: 4, life: 0.8, size: 0.7 });
      aoe(game, tmp.set(at.x, y, at.z), 6.5, 'player', (f, d) => hitE(game, pl, f, (d < 2.5 ? 78 : 50) * m, { knock: 10, launch: 6, by: 'cel_judgment', ignoreBlock: true })); }, 220);
  },
  cel_chains(game, pl, jm) { const C = game.cel; const t = tgtOf(game, pl, 24); const at = t ? t.pos : pl.pos.clone().addScaledVector(pl.forward(), 7); sfx.celChains();
    const n = []; aoe(game, at, 7, 'player', f => n.push(f)); if (!n.length && t) n.push(t);
    for (const f of n) { hitE(game, pl, f, 30 * jm * C.mul(), { by: 'cel_chains', ignoreBlock: true }); f.stunT = Math.max(f.stunT, 3.5); f.bound = true; f.celSlowT = 6;
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2; const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 6), basic(GOLD)); const fx0 = f.pos.x + Math.cos(a) * 1.8, fz0 = f.pos.z + Math.sin(a) * 1.8; ch.position.set((fx0 + f.pos.x) / 2, f.pos.y + 0.9, (fz0 + f.pos.z) / 2); ch.lookAt(f.pos.x, f.pos.y + 1.2, f.pos.z); ch.rotateX(Math.PI / 2);
        const ff = f; game.fx.addMesh(ch, 3.5, (o, tt) => { if (ff.dead) o.visible = false; o.position.set(ff.pos.x + Math.cos(a) * 0.9, ff.pos.y + 0.9, ff.pos.z + Math.sin(a) * 0.9); o.material.opacity = 1; if (tt > 3.2) o.scale.setScalar(Math.max(0.01, (3.5 - tt) / 0.3)); }); }
      game.fx.emit(tmp.set(f.pos.x, f.pos.y + 1, f.pos.z), { n: 20, color: GOLD, speed: 2, life: 0.6, size: 0.4 }); }
  },
  cel_godspeed(game, pl) { const C = game.cel; C.godspeedT = 6 * (C.god() ? 1.5 : 1); C.tripleNext = true; sfx.celWarp(); pl.invulnT = Math.max(pl.invulnT, 0.5);
    game.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 1, pl.pos.z), { n: 40, color: WHITE, color2: GOLD, speed: 6, life: 0.5, size: 0.5 }); bus.emit('toast', { text: '⚡ Godspeed', kind: 'good', quiet: true }); },
  cel_authority(game, pl, jm) { const C = game.cel; sfx.celCast(); C.barrierT = 6; C.blades = []; const m = jm * C.mul();
    for (let i = 0; i < 6; i++) { const b = new THREE.Group(); const bl = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.5, 4), basic(PALE)); bl.rotation.x = Math.PI / 2; b.add(bl, glowSprite(GOLD, 1.2, 0.6)); game.scene.add(b); C.blades.push({ m: b, a: i / 6 * Math.PI * 2, cd: 0.3 + i * 0.25, dmg: 26 * m }); }
    const sh = sphereFx(PALE, 1.4, 0.18); sh.position.copy(pl.pos); game.fx.addMesh(sh, 6, (o, tt) => { o.position.set(pl.pos.x, pl.pos.y + 1.1, pl.pos.z); o.material.opacity = 0.16 + Math.sin(tt * 6) * 0.04; if (tt > 5.7) o.material.opacity *= (6 - tt) / 0.3; }); },
  cel_rupture(game, pl, jm) { const C = game.cel; const t = tgtOf(game, pl, 28); sfx.celWarp(); const from = pl.pos.clone(); C.portal(from);
    if (t) { const f = t.forward ? t.forward() : new THREE.Vector3(0, 0, 1); pl.pos.set(t.pos.x - f.x * 2, 0, t.pos.z - f.z * 2); pl.faceTo(t.pos.x, t.pos.z, 1); } else { const f = pl.forward(); pl.pos.x += f.x * 10; pl.pos.z += f.z * 10; }
    pl.pos.y = groundAt(pl.pos.x, pl.pos.z) + 0.1; pl.invulnT = Math.max(pl.invulnT, 0.6); C.portal(pl.pos); const at = pl.pos.clone();
    setTimeout(() => { game.shake(0.35); const s = sphereFx(0xd8e8ff, 1, 0.5); s.position.set(at.x, at.y + 1, at.z); game.fx.addMesh(s, 0.5, (o, tt) => { o.scale.setScalar(1 + tt * 14); o.material.opacity = 0.5 * (1 - tt / 0.5); });
      aoe(game, at, 6, 'player', f => hitE(game, pl, f, 52 * jm * C.mul(), { knock: 6, by: 'cel_rupture', ignoreBlock: true })); }, 160); },
  cel_devourer(game, pl) { const C = game.cel; C.devourT = 5; C.charge = 0; sfx.celCast(); const s = sphereFx(PALE, 1.3, 0.25); game.fx.addMesh(s, 5, (o, tt) => { o.position.set(pl.pos.x, pl.pos.y + 1.1, pl.pos.z); o.rotation.y = tt * 3; o.material.opacity = 0.2 + 0.08 * Math.sin(tt * 9); }); bus.emit('toast', { text: '◉ Heavenly Devourer: chakra techniques are absorbed for 5 s', kind: 'good', quiet: true }); },
  cel_dominion(game, pl, jm) { const C = game.cel; sfx.celGravity(); game.shake(0.4); const m = jm * C.mul(); const list = []; aoe(game, pl.pos, 16, 'player', f => list.push(f));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(16, 0.25, 6, 48), basic(0xcfd8ff, { transparent: true, opacity: 0.8 })); ring.rotation.x = Math.PI / 2; ring.position.set(pl.pos.x, pl.pos.y + 0.3, pl.pos.z); game.fx.addMesh(ring, 1.6, (o, tt) => { o.scale.setScalar(1 - tt * 0.5); o.material.opacity = 0.8 * (1 - tt / 1.6); });
    for (const f of list) { f.vy = 9; f.grounded = false; f.stunT = Math.max(f.stunT, 1.6); f.celSlowT = 3; }
    setTimeout(() => { if (!game.player) return; const c = pl.pos.clone(); for (const f of list) { if (f.dead) continue; tmp.set(c.x - f.pos.x, 0, c.z - f.pos.z); const d = tmp.length(); if (d > 2) f.knock.add(tmp.normalize().multiplyScalar(Math.min(14, d * 1.6))); f.vy = -16; }
      setTimeout(() => { game.shake(0.6); for (const f of list) if (!f.dead) { hitE(game, pl, f, 54 * m, { by: 'cel_dominion', ignoreBlock: true, launch: 2 }); game.fx.dust(tmp.set(f.pos.x, f.pos.y + 0.2, f.pos.z)); } }, 260); }, 700); },
  cel_heavenly(game, pl, jm) { game.cel.domain(jm); },
});

// ---------------- runtime ----------------
export class CelPowers {
  constructor(game) { this.game = game; this.godT = 0; this.godCd = 0; this.domainT = 0; this.devourT = 0; this.godspeedT = 0; this.barrierT = 0; this.blades = []; this.charge = 0; this.tripleNext = false; this.aura = null; this.site = null; this.seals = []; this.guardian = null; this.wave = 0; this.waveList = []; this.creationT = 0; this.t = 0; this.eyeMarks = new THREE.Group(); this.marks = []; this.stats = { predicted: 0, absorbed: 0 };
    bus.on('celQuest', (ev) => { if (ev && ev.cancel) this.cleanupQuest(); if (ev && ev.restart) this.rebuildQuestThings(); }); }
  cleanupQuest() {
    const drop = (e) => { if (!e) return; e.dead = true; try { e.remove(); } catch (er) {} const i = (this.game.enemies || []).indexOf(e); if (i >= 0) this.game.enemies.splice(i, 1); };
    for (const s of this.seals) drop(s); this.seals = []; this.creationT = 0;
    if (this.guardian) { drop(this.guardian); this.guardian = null; }
    for (const w of this.waveList) drop(w); this.waveList = []; this.wave = 0;
    if (this.beacon) this.beacon.visible = false;
  }
  get p() { return this.game.profile; } get pl() { return this.game.player; }
  is() { return CQ.isCel(this.p); } eyes() { return this.p ? S.eyeStage(this.p, 'creation') : 0; } god() { return this.godT > 0; }
  mul() { let m = 1; if (this.godT > 0) m *= CEL_GOD.celMul; if (this.domainT > 0) m *= 2; if (this.eyes() >= 2) m *= 1.2; if (this.charge) { m *= 1 + 0.15 * this.charge; this.charge = 0; } return m; }
  onSpawn() { this.godT = 0; this.domainT = 0; this.devourT = 0; this.godspeedT = 0; this.barrierT = 0; this.endDomainFx(); this.clearBlades(); this.setAura(false); }
  // ---- hooks from powers.js ----
  preHit(target, hit) {
    const pl = this.pl; if (!pl || target !== pl || !this.is()) return null;
    if (this.devourT > 0 && hit.kind === 'jutsu') { this.stats.absorbed++; pl.chakra = Math.min(pl.maxChakra, pl.chakra + 18); this.charge = Math.min(4, this.charge + 1); this.game.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 1.2, pl.pos.z), { n: 16, color: PALE, speed: 2, life: 0.5, size: 0.45 }); return 'Absorbed'; }
    const e = this.eyes(); if (e && hit.from && Math.random() < (e >= 2 ? 0.3 : 0.18) + (this.godT > 0 ? 0.1 : 0)) { this.stats.predicted++; return 'Foreseen'; }
    return null;
  }
  dmgMul(target, hit) { let m = 1; const pl = this.pl; if (!pl || !this.is()) return 1;
    if (hit.from === pl) { if (this.godT > 0) m *= CEL_GOD.dmg; if (this.domainT > 0 && hit.kind !== 'jutsu') m *= 1.6; }
    if (target === pl) { if (this.godT > 0) m *= 1 - CEL_GOD.armor; if (this.barrierT > 0) m *= 0.6; if (this.domainT > 0) m *= 0.7; }
    return m; }
  postHit(target, hit) { if (hit.celBy && target !== this.pl) { target.celBy = hit.celBy; target.celByT = this.game.time; }
    if (hit.from === this.pl && hit.kind === 'melee' && this.tripleNext && this.godspeedT > 0) { this.tripleNext = false; const g = this.game, pl = this.pl, t = target; for (let k = 1; k <= 2; k++) setTimeout(() => { if (!t.dead) applyHit(g, t, { dmg: hit.dmg * 0.8, from: pl, kind: 'melee2' }); g.fx.emit(tmp.set(t.pos.x, t.pos.y + 1.2, t.pos.z), { n: 10, color: WHITE, speed: 4, life: 0.3, size: 0.4 }); }, k * 90); } }
  speedMul() { let m = 1; if (this.godspeedT > 0) m *= 1.8; if (this.godT > 0) m *= CEL_GOD.speed; return m; }
  cannotCast(id) { const p = this.p; const j = id && id.startsWith('cel_') ? id : null; if (!j || !p) return null; if (!this.is()) return 'Celestial techniques belong to the Ryukami bloodline';
    if (!(p.unlocked || []).includes(id)) return 'Unlock it on the Celestial path (Menu → Bloodline)'; if (id === 'cel_heavenly' && this.domainT > 0) return 'The Heavenly Realm is already open'; return null; }
  // ---- God of the Celestial Realm ----
  canGod() { const p = this.p; return !!(p && this.is() && p.cel && p.cel.god); }
  toggleGod(quiet) { const p = this.p, pl = this.pl; if (!pl || pl.dead) return false; const say = (text, kind) => { if (!quiet) bus.emit('toast', { text, kind }); }; if (this.game.fb && this.game.fb.on()) { say('🐉 Beast Mode: beast moves only', 'warn'); return false; }
    if (this.godT > 0) { this.godT = 0; this.godCd = CEL_GOD.cooldown * 0.5; this.setAura(false); say('You return to mortal form'); return true; }
    if (!this.canGod()) { say(this.is() ? 'God of the Celestial Realm awakens through Heavenly Ascension (Menu → Bloodline → Celestial path)' : 'Only the Ryukami can ascend', 'warn'); sfx.error(); return false; }
    if (this.godCd > 0) { say(`The heavens need ${Math.ceil(this.godCd)}s`, 'warn'); return false; }
    this.godT = CEL_GOD.dur; this.godCd = CEL_GOD.cooldown; sfx.celAwaken(); pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * 0.3); pl.chakra = pl.maxChakra; pl.invulnT = Math.max(pl.invulnT, 1.6);
    this.awakenFx(); this.setAura(true); bus.emit('celGod', { on: true }); say('☀ GOD OF THE CELESTIAL REALM', 'good'); return true; }
  awakenFx() { const g = this.game, pl = this.pl; g.shake(0.8); const y = pl.pos.y;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3, 60, 24, 1, true), basic(WHITE, { transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); pillar.position.set(pl.pos.x, y + 30, pl.pos.z); g.fx.addMesh(pillar, 1.8, (o, tt) => { o.scale.set(1 - tt * 0.3, 1, 1 - tt * 0.3); o.material.opacity = 0.6 * (1 - tt / 1.8); }); // stays inside the camera so the view never whites out
    for (let r = 0; r < 3; r++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(2, 0.12, 6, 40), basic(GOLD, { transparent: true, opacity: 0.9 })); ring.rotation.x = Math.PI / 2; ring.position.set(pl.pos.x, y + 0.5 + r * 1.2, pl.pos.z); g.fx.addMesh(ring, 1.6, (o, tt) => { o.scale.setScalar(1 + tt * (6 + r * 3)); o.material.opacity = 0.9 * (1 - tt / 1.6); }); }
    g.fx.emit(tmp.set(pl.pos.x, y + 1.2, pl.pos.z), { n: 80, color: WHITE, color2: GOLD, speed: 10, up: 6, life: 1.2, size: 0.6 }); if (g.app && g.app.flash) g.app.flash('#fff6d8'); bus.emit('celFlash', {}); }
  setAura(on) { const pl = this.pl; if (this.aura && this.aura.parent) this.aura.parent.remove(this.aura); this.aura = null; if (!on || !pl) return;
    const g = new THREE.Group(); const shell = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 14), basic(PALE, { transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending })); shell.scale.set(1, 1.6, 1); shell.position.y = 1.1; g.add(shell);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 6, 40), basic(GOLD)); halo.position.set(0, 2.25, -0.25); g.add(halo); g.userData.halo = halo;
    const orbs = new THREE.Group(); for (let i = 0; i < 6; i++) { const o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), basic(WHITE)), glowSprite(GOLD, 0.8)); o.userData.a = i / 6 * Math.PI * 2; orbs.add(o); } g.add(orbs); g.userData.orbs = orbs;
    const marks = new THREE.Group(); for (let i = 0; i < 8; i++) { const mk = textSprite(['☀', '✦', '卍', '✧', '☽', '✺', '❂', '✶'][i], { color: '#fff1b8', size: 40, bg: 'rgba(0,0,0,0)' }); mk.scale.multiplyScalar(0.5); mk.userData.a = i / 8 * Math.PI * 2; mk.material.opacity = 0.85; marks.add(mk); } g.add(marks); g.userData.marks = marks;
    g.add(glowSprite(GOLD, 4.5, 0.35)).position.y = 1.1; pl.model.root.add(g); this.aura = g; }
  // ---- Creation of the Heavenly Realm (ultimate) ----
  domain(jm) { const g = this.game, pl = this.pl; this.domainT = 15; this.domainC = pl.pos.clone(); sfx.celDomain(); g.shake(1); bus.emit('celDomain', { on: true });
    this.endDomainFx(); const grp = new THREE.Group(); const c = this.domainC; const y = groundAt(c.x, c.z);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), basic(0xfff3d0, { transparent: true, opacity: 0.0, side: THREE.BackSide, depthWrite: false })); dome.position.set(c.x, y - 0.5, c.z); grp.add(dome);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), basic(0xfff8e8, { transparent: true, opacity: 0.0, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.position.set(c.x, y + 0.06, c.z); grp.add(floor);
    for (const r of [8, 16, 24, 29.5]) { const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.15, r + 0.15, 64), basic(GOLD, { transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(c.x, y + 0.08, c.z); ring.userData.ring = r; grp.add(ring); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 14, 10), basic(WHITE, { transparent: true, opacity: 0.0 })); col.position.set(c.x + Math.cos(a) * 26, y + 7, c.z + Math.sin(a) * 26); col.userData.col = true; grp.add(col); const cap = glowSprite(GOLD, 3, 0); cap.position.set(col.position.x, y + 14.5, col.position.z); cap.userData.cap = true; grp.add(cap); }
    const sun = glowSprite(WHITE, 26, 0); sun.position.set(c.x, y + 34, c.z); sun.userData.sun = true; grp.add(sun);
    g.scene.add(grp); this.domainG = grp; this.domainIn = 0;
    this.fog0 = g.scene.fog ? { c: g.scene.fog.color.clone(), n: g.scene.fog.near, f: g.scene.fog.far } : null; this.bg0 = g.scene.background && g.scene.background.isColor ? g.scene.background.clone() : null;
    // cinematic beat: letterbox + title (DOM overlay), slow camera beat handled by the overlay timing
    const cin = document.createElement('div'); cin.className = 'celCine'; cin.innerHTML = '<i class="bar t"></i><i class="bar b"></i><div class="ttl"><small>RYUKAMI ULTIMATE</small>CREATION OF THE HEAVENLY REALM</div>'; (document.getElementById('ui') || document.body).append(cin); setTimeout(() => cin.classList.add('out'), 2600); setTimeout(() => cin.remove(), 3400);
    pl.invulnT = Math.max(pl.invulnT, 2.5); for (const id of Object.keys(pl.cool || {})) if (id !== 'cel_heavenly') pl.cool[id] = Math.min(pl.cool[id], 0.5);
    this.pressT = 0; this.domainJm = jm * (this.godT > 0 ? CEL_GOD.celMul : 1); }
  endDomainFx() { const g = this.game; if (this.domainG && this.domainG.parent) this.domainG.parent.remove(this.domainG); this.domainG = null;
    if (g.scene && g.scene.fog && this.fog0) { g.scene.fog.color.copy(this.fog0.c); g.scene.fog.near = this.fog0.n; g.scene.fog.far = this.fog0.f; } if (g.scene && this.bg0) g.scene.background.copy(this.bg0); this.fog0 = null; this.bg0 = null; }
  portal(at) { const g = this.game; const r = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.12, 6, 32), basic(0xd8e8ff, { transparent: true, opacity: 0.95 })); r.position.set(at.x, at.y + 1.2, at.z); const disc = new THREE.Mesh(new THREE.CircleGeometry(1.15, 32), basic(0x1a1440, { transparent: true, opacity: 0.85, side: THREE.DoubleSide })); r.add(disc);
    r.lookAt(g.camera.position.x, at.y + 1.2, g.camera.position.z); g.fx.addMesh(r, 0.7, (o, tt) => { o.scale.setScalar(tt < 0.15 ? tt / 0.15 : Math.max(0.01, 1 - (tt - 0.45) / 0.25)); o.rotation.z += 0.2; }); }
  clearBlades() { for (const b of this.blades) if (b.m.parent) b.m.parent.remove(b.m); this.blades = []; }
  // ---- world: the Celestial Shrine ----
  buildSite(scene) {
    const g = new THREE.Group(); g.name = 'celSite'; scene.add(g); this.site = g; this.seals = []; this.guardian = null; this.waveList = []; this.wave = 0; this.creationT = 0;
    const [sx, sz] = CEL_SHRINE; const y = groundAt(sx, sz); const stone = toon(0xe8e2d4), dark = toon(0xa89e88), gold = basic(GOLD);
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(15, 16.5, 1.2, 40), stone); plat.position.set(sx, y + 0.2, sz); g.add(plat);
    const step = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.6, 0.8, 32), dark); step.position.set(sx, y + 1.1, sz); g.add(step);
    for (const r of [6.4, 12.5]) { const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.3, 56), gold); ring.rotation.x = -Math.PI / 2; ring.position.set(sx, y + (r < 7 ? 1.52 : 0.82), sz); g.add(ring); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const h = [7, 7, 3, 7, 7, 5, 7, 2.4, 7, 7][i]; const px = sx + Math.cos(a) * 13.5, pz = sz + Math.sin(a) * 13.5;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, h, 12), stone); col.position.set(px, y + 0.8 + h / 2, pz); g.add(col); if (h > 6) { const cap = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 2), dark); cap.position.set(px, y + 0.8 + h + 0.25, pz); g.add(cap); const orb = glowSprite(GOLD, 1.6, 0.7); orb.position.set(px, y + h + 1.8, pz); g.add(orb); } }
    const altar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 1.6), stone); altar.position.set(sx, y + 2.15, sz); g.add(altar);
    const sunDisc = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 8, 40), gold); sunDisc.position.set(sx, y + 4.1, sz); g.add(sunDisc); this.altarDisc = sunDisc;
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 80, 10, 1, true), basic(PALE, { transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); beacon.position.set(sx, y + 42, sz); g.add(beacon); this.beacon = beacon;
    const sign = textSprite('☀ The Forgotten Celestial Shrine', { color: '#fff1b8', size: 34 }); sign.position.set(sx, y + 7.2, sz - 3); g.add(sign);
    // v1.118.3 bug fixes: you stand ON the shrine floor (you used to sink knee-deep into it) and the pillars + altar are solid
    addPad(sx, sz, 15.6, y + 0.8); addPad(sx, sz, 7.2, y + 1.5); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; addCollider(sx + Math.cos(a) * 13.5, sz + Math.sin(a) * 13.5, 0.95); } addBoxCollider(sx, sz, 1.35, 0.95);
    this.altarAt = [sx, sz + 1.6]; this.rebuildQuestThings();
  }
  rebuildQuestThings() { const p = this.p; if (!p || !this.site) return; const q = CQ.questStep(p); if (this.beacon) this.beacon.visible = this.is() && !!q; if (!this.is() || !q) return;
    if (q.id === 'guardian' && !(this.guardian && !this.guardian.dead)) this.spawnGuardian(); }
  interactTarget(pl, bd) { if (!this.altarAt) return null; const d = Math.hypot(pl.pos.x - this.altarAt[0], pl.pos.z - this.altarAt[1]); return d < 3.8 && d < bd ? { type: 'celaltar', label: 'Touch the Celestial Altar' } : null; }
  interact(t) { if (t.type !== 'celaltar') return null; bus.emit('toast', { text: this.altar(), kind: 'good' }); return t; }
  altar() { const p = this.p; if (!this.is()) return 'The altar is warm, but it does not know you. Only the Ryukami can wake it.';
    const c = CQ.ensureCel(p); if (c.cancelled) return 'Your Celestial Path is paused. Restart it in Bloodline → Clan.';
    const q = CQ.questStep(p); if (!q) return 'The heavens answer you, God of the Celestial Realm.';
    if (q.id === 'shrine') { CQ.celEvent(p, { type: 'altar' }); return CQ.celStep(p) > 0 ? '☀ The shrine remembers your blood. Celestial Chains awakened.' : `Reach level ${q.lvl} to bear the altar's light.`; }
    if (q.id === 'creation') { if (this.creationT > 0) return `Break the seals! ${Math.ceil(this.creationT)}s left`; this.startCreation(); return '☀ Trial of Creation: three seals rise. Break them before the light fades!'; }
    if (q.id === 'guardian') { if (!(this.guardian && !this.guardian.dead)) this.spawnGuardian(); return 'The Celestial Guardian wakes.'; }
    if (q.id === 'ascension') { if (!CQ.eyesOpen(p)) return 'Open the Eyes of Creation first.'; if (this.waveList.length) return `Wave ${this.wave} of 3: hold the altar!`; this.startWave(1); return '☀ Heavenly Ascension: survive three waves at the altar.'; }
    return `${q.name}: ${q.desc}`; }
  spawnAt(kind, lvl, ang, r, o = {}) { const g = this.game; const [sx, sz] = CEL_SHRINE; const x = sx + Math.cos(ang) * r, z = sz + Math.sin(ang) * r; const e = new Enemy(g, { kind, home: new THREE.Vector3(x, 0, z), level: lvl, outline: g.quality === 'high' }); e.adminSpawn = true; Object.assign(e, o); g.enemies.push(e); return e; }
  tint(e, color, scale) { e.model.root.traverse(m => { if (m.isMesh && m.material && m.material.color && !m.isSprite) { m.material = m.material.clone(); m.material.color.lerp(new THREE.Color(color), 0.65); if (m.material.emissive) m.material.emissive = new THREE.Color(color).multiplyScalar(0.25); } }); if (scale) e.model.root.scale.setScalar(scale); }
  startCreation() { this.creationT = 90; this.seals = []; const p = this.p; const lvl = Math.max(8, p.level);
    for (let i = 0; i < 3; i++) { const e = this.spawnAt('rogue', lvl, i / 3 * Math.PI * 2 + 0.5, 9, { celSeal: true, name: 'Celestial Seal' }); e.maxHp = e.hp = Math.round(e.maxHp * 1.6); e.dmg *= 0.6; this.tint(e, PALE); if (e.tag) e.tag.parent && e.tag.parent.remove(e.tag); e.tag = textSprite('✦ Celestial Seal', { color: '#fff1b8', size: 28 }); e.tag.position.y = 2.4; e.model.root.add(e.tag); this.seals.push(e); } sfx.celCast(); }
  spawnGuardian() { const p = this.p; const G = CEL_GUARDIAN; const lvl = Math.max(G.level, p.level + 4); const e = this.spawnAt('rogue', lvl, Math.PI / 2, 4, { celGuardian: true, name: G.name });
    e.maxHp = e.hp = Math.round(e.maxHp * G.hp); e.dmg *= G.dmg; this.tint(e, GOLD, 1.45); if (e.tag) e.tag.parent && e.tag.parent.remove(e.tag); e.tag = textSprite(`☀ ${G.name} · Lv ${lvl}`, { color: '#ffe28a', size: 30 }); e.tag.position.y = 2.6; e.model.root.add(e.tag);
    e.model.root.add(glowSprite(GOLD, 3.2, 0.35)); const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 6, 32), basic(GOLD)); halo.position.set(0, 2.2, -0.2); e.model.root.add(halo); e.celAtk = 4; this.guardian = e; }
  startWave(n) { this.wave = n; const p = this.p; const lvl = Math.max(10, p.level + n * 2); const k = 3 + n; this.waveList = [];
    for (let i = 0; i < k; i++) { const e = this.spawnAt('rogue', lvl, i / k * Math.PI * 2, 13, { celWave: n, name: 'Shrine Trial Warden' }); e.aggro = true; this.tint(e, 0xcfd8ff); this.waveList.push(e); }
    bus.emit('toast', { text: `☀ Heavenly Ascension · wave ${n} of 3`, kind: 'warn' }); }
  onKill(e) { const p = this.p; if (!p) return false;
    if (e.celBy === 'cel_judgment') CQ.celEvent(p, { type: 'kill', by: 'cel_judgment' });
    if (e.celSeal) { CQ.celEvent(p, { type: 'seal' }); S.addXp(p, 300, 'battle'); if (this.seals.every(s => s.dead)) { this.creationT = 0; } return true; }
    if (e.celGuardian) { S.addXp(p, 7800, 'boss'); p.ryo += 1200; bus.emit('ryo'); S.addItem(p, 'chakraore', 3); CQ.celEvent(p, { type: 'guardian' }); bus.emit('bossDefeated', { name: 'celguardian' }); this.guardian = null;
      if (CQ.eyesOpen(p)) setTimeout(() => this.eyeReveal(), 400); return true; }
    if (e.celWave) { S.addXp(p, 350, 'battle'); if (this.waveList.length && this.waveList.every(w => w.dead)) { const n = this.wave; this.waveList = []; CQ.celEvent(p, { type: 'wave' }); if (n < 3) setTimeout(() => this.startWave(n + 1), 2500); else { this.wave = 0; setTimeout(() => this.ascend(), 600); } } return true; }
    return false; }
  onEvade() { if (this.p && this.is()) CQ.celEvent(this.p, { type: 'evade' }); }
  eyeReveal() { const pl = this.pl; if (!pl) return; sfx.celAwaken(); this.game.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 1.6, pl.pos.z), { n: 70, color: WHITE, color2: GOLD, speed: 6, up: 3, life: 1.1, size: 0.6 }); bus.emit('celEyes', {}); bus.emit('toast', { text: '👁 EYES OF CREATION awakened: you see through walls, foresee attacks and devour chakra. Heavenly Devourer + Universal Dominion unlocked.', kind: 'good' }); }
  ascend() { const pl = this.pl; if (!pl) return; this.awakenFx(); sfx.celAwaken(); bus.emit('toast', { text: '☀ HEAVENLY ASCENSION complete. You are the GOD OF THE CELESTIAL REALM. Transform with ⚡ (or T) · Ultimate: Creation of the Heavenly Realm.', kind: 'good' }); bus.emit('celAscended', {}); }
  // ---- per frame ----
  update(dt) {
    const g = this.game, pl = this.pl, p = this.p; if (!pl || !p) return; this.t += dt;
    for (const e of g.enemies) if (e.celSlowT > 0) e.celSlowT -= dt;
    if (this.godCd > 0) this.godCd -= dt; if (this.devourT > 0) this.devourT -= dt; if (this.barrierT > 0) this.barrierT -= dt; if (this.godspeedT > 0) { this.godspeedT -= dt; if (Math.random() < dt * 14) g.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 1, pl.pos.z), { n: 2, color: WHITE, speed: 0.4, life: 0.35, size: 0.6 }); }
    if (this.godT > 0) { this.godT -= dt; pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * CEL_GOD.regen * dt); pl.chakra = Math.min(pl.maxChakra, pl.chakra + 12 * CEL_GOD.chakraRegen * dt); if (this.godT <= 0) { this.setAura(false); bus.emit('toast', { text: 'The celestial light fades', kind: 'warn', quiet: true }); } }
    if (this.aura) { const a = this.aura; a.userData.halo.rotation.z += dt; for (const o of a.userData.orbs.children) { const an = o.userData.a + this.t * 1.6; o.position.set(Math.cos(an) * 1.3, 1.2 + Math.sin(this.t * 2 + o.userData.a) * 0.35, Math.sin(an) * 1.3); }
      for (const m of a.userData.marks.children) { const an = m.userData.a - this.t * 0.7; m.position.set(Math.cos(an) * 1.9, 1.4 + Math.sin(this.t + m.userData.a * 2) * 0.6, Math.sin(an) * 1.9); }
      if (Math.random() < dt * 20) g.fx.emit(tmp.set(pl.pos.x + (Math.random() - 0.5) * 1.2, pl.pos.y + Math.random() * 2, pl.pos.z + (Math.random() - 0.5) * 1.2), { n: 1, color: GOLD, speed: 0.5, up: 2, life: 0.8, size: 0.3, gravity: -2 }); }
    // creation blades orbit and fire
    for (const b of this.blades) { b.a += dt * 2.4; b.m.position.set(pl.pos.x + Math.cos(b.a) * 1.6, pl.pos.y + 1.7 + Math.sin(b.a * 2) * 0.2, pl.pos.z + Math.sin(b.a) * 1.6); b.m.lookAt(pl.pos.x + Math.cos(b.a + 0.3) * 1.6, pl.pos.y + 1.7, pl.pos.z + Math.sin(b.a + 0.3) * 1.6); b.cd -= dt;
      if (b.cd <= 0) { const t = g.nearestEnemy(b.m.position, 20); if (t) { b.cd = 99; const dir = tmp.set(t.pos.x - b.m.position.x, t.pos.y + 1 - b.m.position.y, t.pos.z - b.m.position.z).normalize(); const mesh = b.m; this.blades = this.blades.filter(x => x !== b); mesh.parent && mesh.parent.remove(mesh);
        const shot = new THREE.Group(); const bl = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.5, 4), basic(PALE)); bl.rotation.x = Math.PI / 2; shot.add(bl, glowSprite(GOLD, 1.2, 0.6)); shot.lookAt(dir);
        spawnProjectile(g, { pos: b.m.position.clone(), vel: dir.clone().multiplyScalar(30), team: 'player', dmg: 0, radius: 0.6, life: 1, mesh: shot, from: pl, onHit: (pr, f) => { applyHit(g, f, { dmg: b.dmg, from: pl, kind: 'jutsu', celBy: 'cel_authority' }); pr.life = 0; }, trail: (pr) => g.fx.emit(pr.pos, { n: 1, color: GOLD, speed: 0.3, life: 0.25, size: 0.35 }) }); } else b.cd = 0.4; } }
    if (this.barrierT <= 0 && this.blades.length && this.t % 1 < dt) { /* blades linger until they fire */ }
    // Heavenly Realm
    if (this.domainT > 0) { this.domainT -= dt; const c = this.domainC; this.domainIn = Math.min(1, this.domainIn + dt * 1.2); const k = this.domainT < 1 ? Math.max(0, this.domainT) : this.domainIn;
      if (this.domainG) for (const o of this.domainG.children) { if (o.userData.sun) o.material.opacity = 0.8 * k; else if (o.userData.cap) o.material.opacity = 0.9 * k; else if (o.userData.col) o.material.opacity = 0.7 * k; else if (o.userData.ring) { o.material.opacity = 0.75 * k; o.rotation.z += dt * 0.2; } else if (o.geometry && o.geometry.type === 'SphereGeometry') o.material.opacity = 0.22 * k; else o.material.opacity = 0.32 * k; }
      if (g.scene.fog && this.fog0) { g.scene.fog.color.copy(this.fog0.c).lerp(new THREE.Color(0xfff2d6), k * 0.85); } if (g.scene.background && this.bg0) g.scene.background.copy(this.bg0).lerp(new THREE.Color(0xfff0c8), k * 0.9);
      if (Math.random() < dt * 30) { const a = Math.random() * Math.PI * 2, r = Math.random() * 28; g.fx.emit(tmp.set(c.x + Math.cos(a) * r, groundAt(c.x, c.z) + Math.random() * 12, c.z + Math.sin(a) * r), { n: 1, color: WHITE, speed: 0.2, up: 1, life: 1.4, size: 0.5, gravity: -0.5 }); }
      this.pressT -= dt; if (this.pressT <= 0) { this.pressT = 1; for (const e of g.enemies) { if (e.dead || e.isDummy) continue; if (Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < 30) { e.celSlowT = 1.3; e.throwCD = Math.max(e.throwCD, 1.2); applyHit(g, e, { dmg: Math.max(6, e.maxHp * 0.035) * (this.domainJm || 1), from: pl, kind: 'domain', ignoreBlock: true, celBy: 'cel_heavenly' }); g.fx.emit(tmp.set(e.pos.x, e.pos.y + 2.2, e.pos.z), { n: 6, color: GOLD, speed: 1, life: 0.4, size: 0.4, gravity: 6 }); } } }
      if (this.domainT <= 0) { this.endDomainFx(); bus.emit('celDomain', { on: false }); } }
    // shrine: trial timer, guardian attacks, beacon
    if (this.creationT > 0) { this.creationT -= dt; if (this.creationT <= 0 && this.seals.some(s => !s.dead)) { for (const s of this.seals) if (!s.dead) { s.remove(); g.enemies.splice(g.enemies.indexOf(s), 1); } this.seals = []; const c = p.cel; if (CQ.questStep(p) && CQ.questStep(p).id === 'creation') c.n = 0; bus.emit('toast', { text: 'The light faded. Touch the altar to try the Trial of Creation again.', kind: 'warn' }); } }
    const G = this.guardian; if (G && !G.dead && G.aggro) { G.celAtk -= dt; if (G.celAtk <= 0) { G.celAtk = 4.5; this.guardianAttack(G); } }
    if (this.beacon) this.beacon.material.opacity = 0.14 + Math.sin(this.t * 2) * 0.05; if (this.altarDisc) this.altarDisc.rotation.y += dt;
    this.updateEyes(dt);
  }
  guardianAttack(G) { const g = this.game, pl = this.pl; const roll = Math.random(); sfx.celBeam();
    if (roll < 0.5) { const at = pl.pos.clone(); const mk = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.6, 32), basic(GOLD, { transparent: true, opacity: 0.8, side: THREE.DoubleSide })); mk.rotation.x = -Math.PI / 2; mk.position.set(at.x, groundAt(at.x, at.z) + 0.1, at.z); g.fx.addMesh(mk, 1.1, (o, tt) => { o.material.opacity = 0.4 + 0.4 * Math.sin(tt * 20); });
      setTimeout(() => { if (G.dead) return; const pil = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 30, 16, 1, true), basic(WHITE, { transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); pil.position.set(at.x, groundAt(at.x, at.z) + 15, at.z); g.fx.addMesh(pil, 0.5, (o, tt) => { o.material.opacity = 0.8 * (1 - tt / 0.5); });
        if (Math.hypot(pl.pos.x - at.x, pl.pos.z - at.z) < 2.6) applyHit(g, pl, { dmg: 30 * G.dmg / 10 + 18, from: G, kind: 'jutsu', knock: 8, ignoreBlock: true }); }, 1100); }
    else { const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.2, 6, 40), basic(GOLD, { transparent: true, opacity: 0.9 })); ring.rotation.x = Math.PI / 2; ring.position.set(G.pos.x, G.pos.y + 0.6, G.pos.z); g.fx.addMesh(ring, 0.8, (o, tt) => { o.scale.setScalar(1 + tt * 14); o.material.opacity = 0.9 * (1 - tt / 0.8); });
      setTimeout(() => { if (!G.dead && G.distTo(pl) < 11) applyHit(g, pl, { dmg: 22 * G.dmg / 10 + 14, from: G, kind: 'jutsu', knock: 12, launch: 4 }); }, 250); } }
  // Eyes of Creation: chakra markers on every enemy within 70 m (through walls), rifts/portals shown
  updateEyes() { const g = this.game; const on = this.is() && this.eyes() > 0; if (!this.eyeMarks.parent && g.scene) g.scene.add(this.eyeMarks); this.eyeMarks.visible = on; if (!on) return;
    const list = g.enemies.filter(e => !e.dead && !e.isDummy && e.distTo(this.pl) < 70).slice(0, 24); while (this.marks.length < list.length) { const s = glowSprite(GOLD, 0.9, 0.85); s.material.depthTest = false; s.renderOrder = 999; this.eyeMarks.add(s); this.marks.push(s); }
    this.marks.forEach((m, i) => { const e = list[i]; m.visible = !!e; if (e) { m.position.set(e.pos.x, e.pos.y + 2.9, e.pos.z); e.rinSeen = true; } }); }
  status() { return { god: this.godT, godCd: this.godCd, canGod: this.canGod(), domain: this.domainT, devour: this.devourT, eyes: this.eyes(), step: this.p ? CQ.celStep(this.p) : 0 }; }
}

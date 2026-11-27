// v1.116 Sealed Beast trial runtime: the old sealing shrine (seal stone), 3 Shrine Guardians, and the Sealing Battle against the
// chosen beast's raging chakra (its own beast model). Below 25% health the beast is held in a sealing circle for 10 s: press
// interact inside it to seal the beast; miss the window and it recovers to half health.
import * as THREE from 'three';
import { Enemy } from './enemies.js';
import { buildBeast } from './beastModel.js';
import { toon, basic, textSprite } from './gfx.js';
import { sfx } from './audio.js';
import { bus } from '../core/events.js';
import { groundAt, addPad, addCollider } from '../core/terrain.js';
import { BEASTS } from '../core/data.js';
import * as SQ from '../core/sealQuest.js';
import * as S from '../core/state.js';
export class SealTrial {
  constructor(game) { this.game = game; this.foes = []; this.beastE = null; this.sealT = 0; this.t = 0;
    bus.on('sbQuest', (ev) => { if (ev && ev.cancel) this.cleanup(); }); }
  cleanup() {
    for (const e of this.foes) { if (e && !e.dead) { e.dead = true; e.remove(); } }
    this.game.enemies = (this.game.enemies || []).filter(x => !x.sbGuardian && !x.sbBeast);
    this.foes = [];
    if (this.beastE) { if (!this.beastE.dead) { this.beastE.dead = true; this.beastE.remove(); } this.beastE = null; this.bm = null; }
    this.sealT = 0;
    if (this.circle) { this.circle.parent && this.circle.parent.remove(this.circle); this.circle = null; }
  }
  get p() { return this.game.player && this.game.player.profile; }
  buildSite(scene) { const [x, z] = SQ.SB_SHRINE; const y = groundAt(x, z); const g = new THREE.Group(); scene.add(g); this.y = y;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(11, 12, 0.8, 32), toon(0x6a6458)); base.position.set(x, y + 0.1, z); g.add(base);
    const ring = new THREE.Mesh(new THREE.RingGeometry(8, 8.4, 48), basic(0xc8202a)); ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + 0.55, z); g.add(ring);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const t = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4, 0.5), toon(0x2a1a14)); t.position.set(x + Math.cos(a) * 10, y + 2, z + Math.sin(a) * 10); g.add(t);
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 1.2), basic(0xf2e6c8, { side: THREE.DoubleSide })); tag.position.set(x + Math.cos(a) * 9.7, y + 3, z + Math.sin(a) * 9.7); tag.lookAt(x, y + 3, z); g.add(tag); }
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), toon(0x4a4a52)); stone.scale.set(1, 1.6, 1); stone.position.set(x, y + 1.6, z); g.add(stone);
    const sign = textSprite('封 The Old Sealing Shrine', { color: '#ffd0c8', size: 30 }); sign.position.set(x, y + 6, z); g.add(sign); this.stoneAt = [x, z + 1.8]; addPad(x, z, 11.6, y + 0.5); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; addCollider(x + Math.cos(a) * 10, z + Math.sin(a) * 10, 0.45); } addCollider(x, z, 0.8); } // v1.118.3: stand on the shrine base, posts + seal stone are solid
  interactTarget(pl, bd) { if (!this.stoneAt) return null;
    if (this.sealT > 0 && this.beastE) { const d = Math.hypot(pl.pos.x - this.beastE.pos.x, pl.pos.z - this.beastE.pos.z); if (d < 9) return { type: 'sbseal', label: 'SEAL THE BEAST!' }; }
    const d = Math.hypot(pl.pos.x - this.stoneAt[0], pl.pos.z - this.stoneAt[1]); return d < 6 && d < bd ? { type: 'sbstone', label: 'Touch the seal stone' } : null; }
  interact(t) { const p = this.p; if (t.type === 'sbseal') { this.seal(); return t; } if (t.type !== 'sbstone') return null; const say = (text, kind = 'good') => bus.emit('toast', { text, kind });
    const s = SQ.ensureSb(p); const q = SQ.SB_STEPS[s.step];
    if (SQ.sbDone(p)) { say('The seal stone is quiet. Your beast is already sealed.'); return t; }
    if (!s.beast || !q) { say('The seal stone hums. Accept "The Sealed Beast" on the Mission Board or from Sealing Master Kushiro.', 'warn'); return t; }
    if (q.id === 'kushiro' || q.id === 'control') { say(`Finish "${q.name}" first.`, 'warn'); return t; }
    if (q.id === 'guardians') { if (this.foes.some(e => !e.dead && this.game.enemies.includes(e))) { say('The guardians still stand!', 'warn'); return t; } this.spawnGuardians(); say('封 Three Shrine Guardians rise to test you!'); return t; }
    if (q.id === 'battle') { if (this.beastE && !this.game.enemies.includes(this.beastE)) { this.beastE = null; this.sealT = 0; if (this.circle) { this.circle.parent && this.circle.parent.remove(this.circle); this.circle = null; } } /* v1.118.2b: a beast lost to a world reset no longer blocks the trial */ if (this.beastE && !this.beastE.dead && this.game.enemies.includes(this.beastE)) { say('The beast is already here!', 'warn'); return t; } this.spawnBeast(s.beast); return t; }
    return t; }
  spawnAt(lvl, ang, r, o = {}) { const g = this.game; const [x, z] = SQ.SB_SHRINE; const e = new Enemy(g, { kind: 'rogue', home: new THREE.Vector3(x + Math.cos(ang) * r, 0, z + Math.sin(ang) * r), level: lvl, outline: g.quality === 'high' }); e.adminSpawn = true; e.aggro = true; Object.assign(e, o); g.enemies.push(e); return e; }
  spawnGuardians() { const lvl = Math.max(14, this.p.level + 2); const left = Math.max(1, 3 - (SQ.ensureSb(this.p).n || 0)); /* v1.117.4b: a save that already beat some guardians only faces the rest */ this.foes = [0, 1, 2].slice(0, left).map(i => { const e = this.spawnAt(lvl, i / 3 * Math.PI * 2, 6, { sbGuardian: true, name: 'Shrine Guardian' }); e.maxHp = e.hp = Math.round(e.maxHp * 1.8); return e; }); sfx.growl(); }
  spawnBeast(id) { const b = BEASTS[id]; const lvl = Math.max(20, this.p.level + 5); const e = this.spawnAt(lvl, 0, 5, { sbBeast: true, name: `${b.name}'s raging chakra` }); e.maxHp = e.hp = Math.round(e.maxHp * 9); e.dmg *= 1.5;
    e.model.root.traverse(m => { if (m.isMesh) m.visible = false; }); const m = buildBeast(id); m.root.scale.setScalar(0.2); m.setPose('growl'); e.model.root.add(m.root); this.bm = m; this.beastE = e;
    if (e.tag && e.tag.parent) e.tag.parent.remove(e.tag); e.tag = textSprite(`🐉 ${b.name}`, { color: '#ffd0a0', size: 30 }); e.tag.position.y = 3.4; e.model.root.add(e.tag); bus.emit('bossIntro', { name: b.name, title: 'The Sealing Battle' }); this.game.shake(0.8); sfx.growl(); }
  seal() { const e = this.beastE; if (!e || this.sealT <= 0) return; this.sealT = 0; this.game.shake(1); sfx.growl(); if (this.circle) { this.circle.parent && this.circle.parent.remove(this.circle); this.circle = null; }
    const p = this.p; SQ.sbEvent(p, { type: 'sealed' }); SQ.sbFinish(p); e.hp = 0; e.dead = true; if (e.model) e.model.root.visible = false; this.game.enemies = this.game.enemies.filter(x => x !== e); this.beastE = null;
    this.game.fx.emit(new THREE.Vector3(e.pos.x, e.pos.y + 2, e.pos.z), { n: 120, color: 0xffffff, color2: 0xc8202a, speed: 12, up: 6, life: 1.4, size: 0.9 }); S.save(p); }
  onKill(e) { if (e.sbGuardian) { SQ.sbEvent(this.p, { type: 'guardian' }); S.addXp(this.p, 1500, 'battle'); return true; } return false; }
  update(dt) { this.t += dt; this.autoT = (this.autoT || 0) - dt; const e = this.beastE;
    if (!e && this.stoneAt && this.autoT <= 0) { this.autoT = 1; const p = this.p, pl = this.game.player; /* v1.118.2b: walking onto the shrine starts the guardian/beast fight, no E needed */
      if (p && pl && !pl.dead && !SQ.sbDone(p)) { const s = SQ.ensureSb(p), q = SQ.SB_STEPS[s.step]; const d = Math.hypot(pl.pos.x - this.stoneAt[0], pl.pos.z - this.stoneAt[1]);
        if (s.beast && q && d < 9) { if (q.id === 'guardians' && !this.foes.some(x => !x.dead && this.game.enemies.includes(x))) { this.spawnGuardians(); bus.emit('toast', { text: '封 Three Shrine Guardians rise to test you!', kind: 'good' }); this.autoT = 8; }
          else if (q.id === 'battle') { this.spawnBeast(s.beast); this.autoT = 8; } } } }
    if (!e) return;
    if (this.bm) this.bm.animate(dt, this.t, { speed: e.speedNow || 0, rage: this.sealT > 0 ? 0.2 : 1 });
    if (this.sealT <= 0 && e.hp < e.maxHp * 0.25) { this.sealT = 10; e.stunT = 10; e.hp = Math.max(e.hp, 1); const c = this.circle = new THREE.Mesh(new THREE.RingGeometry(5, 5.6, 48), basic(0xffffff, { transparent: true, opacity: 0.85, side: THREE.DoubleSide })); c.rotation.x = -Math.PI / 2; c.position.set(e.pos.x, groundAt(e.pos.x, e.pos.z) + 0.2, e.pos.z); this.game.scene.add(c);
      bus.emit('toast', { text: '封 The beast is weakened! Get close and press interact to SEAL it!', kind: 'good' }); }
    if (this.sealT > 0) { this.sealT -= dt; e.stunT = Math.max(e.stunT || 0, 0.2); if (this.circle) this.circle.rotation.z += dt; if (this.sealT <= 0) { e.hp = e.maxHp * 0.5; if (this.circle) { this.game.scene.remove(this.circle); this.circle = null; } bus.emit('toast', { text: 'The beast broke free and recovered!', kind: 'warn' }); } } }
}

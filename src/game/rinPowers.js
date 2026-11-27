// Rin Clan runtime: Rinshogan stage mechanics, the 9 Rin techniques, Divine Origin, the hidden temple, Veiled Sentinels, guardians and records.
// Gameplay + 3D only (no DOM). The HUD / menus read status(); combat calls the hooks through game.powers.
import * as THREE from 'three';
import { JUTSU, NPCS, CLANS } from '../core/data.js';
import { RIN_RECORDS, RIN_LOC, DIVINE_ORIGIN, RIN_EYE, RIN_STAGES } from '../core/rinData.js';
import * as S from '../core/state.js';
import { bus } from '../core/events.js';
import { groundAt, addCollider, WORLD, colliders, resolveCollision, inRiver, OW } from '../core/terrain.js';
const WLIM = () => (OW.on ? 2400 : WORLD); // 1.2 open world
import { applyHit, spawnProjectile, aoe, sphereFx, shurikenMesh } from './combat.js';
import { JUTSU_FX } from './jutsu.js';
import { Enemy } from './enemies.js';
import { basic, toon, textSprite, softDot } from './gfx.js';
import { sfx } from './audio.js';

const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const CRIMSON = 0xe0102c, VIOLET = 0x6a1aa8, GOLD = 0xffcf4a;
const VEILED_SPOTS = [[-118, -134], [-146, -134], [-120, -156], [-146, -156], [-132, -118]];
const VISION = [0, 45, 60, 90, 120];   // chakra-vision range per stage
const VEIL_SIGHT = [0, 25, 60, 90, 120]; // range at which veiled foes become visible
let ringTex = null;
function ringTexture() {
  if (ringTex) return ringTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 24, 0, Math.PI * 2); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 13, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 4, 0, Math.PI * 2); g.fill();
  ringTex = new THREE.CanvasTexture(c); return ringTex;
}
function glyphTexture(title) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 192; const g = c.getContext('2d');
  g.fillStyle = '#5a5560'; g.fillRect(0, 0, 128, 192); g.fillStyle = '#4a4550'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * 128, Math.random() * 192, 3, 3);
  g.strokeStyle = '#ff2a4a'; g.shadowColor = '#ff2a4a'; g.shadowBlur = 8; g.lineWidth = 4;
  g.beginPath(); g.arc(64, 54, 30, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(64, 54, 16, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(64, 54, 4, 0, Math.PI * 2); g.fill();
  g.shadowBlur = 0; g.fillStyle = '#d8c8d0'; g.font = 'bold 13px serif'; g.textAlign = 'center'; g.fillText(title.split('·')[0].trim(), 64, 112);
  g.fillStyle = 'rgba(220,200,210,.5)'; for (let i = 0; i < 4; i++) g.fillRect(22, 128 + i * 12, 84 - (i % 2) * 18, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const ghostMat = new THREE.MeshToonMaterial({ color: 0xb080ff, transparent: true, opacity: 0.5, emissive: 0x3a0a6a, depthWrite: false });
function ghostify(root) { root.traverse(o => { if (o.isMesh && o.material && !o.isSprite && o.material.type !== 'MeshBasicMaterial') o.material = ghostMat; }); }

// v1.117.1: is (x, z) a spot a player can walk up to? Outside every collider and tree (except `own`), out of the river, inside the map.
function spotFree(x, z, own, clear = 2.2) {
  const lim = WLIM() - 12; if (Math.abs(x) > lim || Math.abs(z) > lim || inRiver(x, z)) return false;
  for (const c of colliders) if (c !== own && Math.hypot(x - c.x, z - c.z) < c.r + clear) return false;
  const q = { x, z, y: groundAt(x, z) }; resolveCollision(q, clear); return Math.hypot(q.x - x, q.z - z) < 0.05;
}
// Nearest free spot to (x, z), searched in rings outward (up to 16 m); falls back to the design spot.
function freeSpot(x, z, own) {
  if (spotFree(x, z, own)) return [x, z];
  for (let rad = 1.5; rad <= 16; rad += 0.75) for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2 + rad; const px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad; if (spotFree(px, pz, own)) return [px, pz]; }
  return [x, z];
}

export class RinPowers {
  constructor(game) {
    this.game = game; this.originT = 0; this.originCd = 0; this.reflectT = 0; this.revealT = 0; this.revealR = 0; this.phaseCd = 0; this.anchor = null; this.anchorT = 0;
    this.markers = []; this.markGroup = new THREE.Group(); this.t = 0; this.aura = null; this.auraSig = ''; this.site = null; this.veiledRespawn = []; this.stats = { predicted: 0, reflected: 0, phased: 0, copied: 0 };
    this.lastPerception = null; this.pulseT = 0;
  }
  get p() { return this.game.profile; }
  get pl() { return this.game.player; }
  stage() { return this.p ? S.rinStage(this.p) : 0; }
  blood() { return S.rinBlood(this.p); }
  origin() { const m = (this.p && this.p.rin && this.p.rin.mods && this.p.rin.mods.origin) || {}; return { ...DIVINE_ORIGIN, ...Object.fromEntries(Object.entries(m).filter(([, v]) => v !== null && v !== '' && isFinite(v)).map(([k, v]) => [k, Number(v)])) }; }
  onSpawn() { this.originT = 0; this.reflectT = 0; this.revealT = 0; this.anchor = null; this.auraSig = ''; if (this.aura && this.aura.parent) this.aura.parent.remove(this.aura); this.aura = null; }

  // ================= world: hidden temple, abandoned watchtower, records, sentinels =================
  buildSite(scene, hi) {
    const g = new THREE.Group(); g.name = 'rinSite'; scene.add(g); this.site = g;
    const stone = toon(0x6a6470), dark = toon(0x3a3640), moss = toon(0x4a5a3a), red = basic(CRIMSON);
    const [tx, tz] = RIN_LOC.temple; const y0 = groundAt(tx, tz);
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(19, 20, 0.8, 32), stone); plat.position.set(tx, y0 + 0.1, tz); plat.receiveShadow = hi; g.add(plat);
    const inner = new THREE.Mesh(new THREE.RingGeometry(9, 9.6, 48), red); inner.rotation.x = -Math.PI / 2; inner.position.set(tx, y0 + 0.52, tz); g.add(inner);
    const inner2 = new THREE.Mesh(new THREE.RingGeometry(15, 15.4, 48), basic(0x8a1020)); inner2.rotation.x = -Math.PI / 2; inner2.position.set(tx, y0 + 0.52, tz); g.add(inner2);
    // ring of 12 pillars, some broken
    for (let i = 0; i < 12; i++) {
      if (i === 3) continue; // the north gap is the temple entrance, where Kaen waits
      const a = i / 12 * Math.PI * 2; const x = tx + Math.cos(a) * 16, z = tz + Math.sin(a) * 16; const h = [6, 6, 2.5, 6, 4, 6, 6, 1.8, 6, 6, 3.2, 6][i];
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, h, 8), i % 3 === 2 ? moss : stone); col.position.set(x, y0 + 0.5 + h / 2, z); col.castShadow = hi; g.add(col); addCollider(x, z, 1.0);
      if (h > 5) { const cap = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 2), dark); cap.position.set(x, y0 + 0.5 + h + 0.25, z); g.add(cap); }
      else { const rub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), stone); rub.position.set(x + Math.cos(a + 1) * 1.6, y0 + 0.6, z + Math.sin(a + 1) * 1.6); g.add(rub); }
    }
    // altar + the Ring Gate (giant stone ring with a crimson seal) behind it
    const [ax, az] = RIN_LOC.altar; const ay = groundAt(ax, az);
    const altar = new THREE.Mesh(new THREE.BoxGeometry(4, 1.2, 2.4), dark); altar.position.set(ax, ay + 1.1, az); g.add(altar); addCollider(ax, az, 1.8);
    const gate = new THREE.Mesh(new THREE.TorusGeometry(5, 0.7, 10, 40), stone); gate.position.set(ax, ay + 6.2, az - 3.5); g.add(gate);
    const seal = new THREE.Mesh(new THREE.CircleGeometry(4.3, 40), basic(0x2a0410, { transparent: true, opacity: 0.85, side: THREE.DoubleSide })); seal.position.set(ax, ay + 6.2, az - 3.55); g.add(seal);
    const sealRing = new THREE.Mesh(new THREE.TorusGeometry(3, 0.12, 6, 40), basic(CRIMSON)); sealRing.position.set(ax, ay + 6.2, az - 3.4); g.add(sealRing);
    const sealRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.1, 6, 32), basic(VIOLET)); sealRing2.position.set(ax, ay + 6.2, az - 3.38); g.add(sealRing2);
    this.gateRings = [sealRing, sealRing2]; addCollider(ax - 4.8, az - 3.5, 1); addCollider(ax + 4.8, az - 3.5, 1);
    const floatRing = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.07, 6, 28), basic(CRIMSON)); floatRing.position.set(ax, ay + 2.6, az); g.add(floatRing); this.floatRing = floatRing;
    // abandoned watchtower east of the river
    const [wx, wz] = RIN_LOC.tower; const wy = groundAt(wx, wz);
    const tower = new THREE.Group(); tower.position.set(wx, wy, wz); g.add(tower);
    for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.35, dx > 0 && dz > 0 ? 3.5 : 7, 0.35), toon(0x5a4030)); leg.position.set(dx, dx > 0 && dz > 0 ? 1.75 : 3.5, dz); tower.add(leg); }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, 4), toon(0x6a4a30)); deck.position.y = 7; deck.rotation.z = 0.12; tower.add(deck);
    const fire = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), basic(0xff6a2a)); fire.position.set(0, 7.5, 0); tower.add(fire); this.towerFire = fire; addCollider(wx, wz, 2.4);
    // tablets (ancient records)
    this.tablets = [];
    for (const r of RIN_RECORDS) {
      // v1.117.1 fix (Trae: "we can't get the last scroll"): the watchtower record stood at the tower's exact centre, inside the tower's own
      // collider, so players were pushed back before they got in reading range. Every record now gets a free, walkable spot near its design spot.
      const [ax0, az0] = freeSpot(r.at[0], r.at[1]); const ty = groundAt(ax0, az0); const slab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.0, 0.35), new THREE.MeshToonMaterial({ map: glyphTexture(r.title) }));
      slab.position.set(ax0, ty + 1.1, az0); slab.lookAt(r.id === 'rec5' ? wx : tx, ty + 1.1, r.id === 'rec5' ? wz : tz); g.add(slab); addCollider(ax0, az0, 0.7); const col = colliders[colliders.length - 1];
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: CRIMSON, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(2.2); glow.position.set(ax0, ty + 1.3, az0); g.add(glow);
      this.tablets.push({ rec: r, mesh: slab, glow, at: [ax0, az0], col });
    }
    this.tabCheck = 0;
    // historical NPC behaviour: Kaen speaks to the blood; the Echo of Tensho is a ghost
    for (const n of this.game.npcs) {
      if (n.def.id === 'kaen') { const base = n.nextLine.bind(n); n.nextLine = () => this.kaenLine(n, base); }
      if (n.def.ghost) { ghostify(n.model.root); n.ghost = true; }
    }
    // split into two groups so each ruin is only drawn when the camera is near (keeps draw calls flat on phones)
    this.templeG = new THREE.Group(); this.towerG = new THREE.Group(); g.add(this.templeG, this.towerG);
    for (const c of [...g.children]) { if (c === this.templeG || c === this.towerG) continue; const far = Math.hypot(c.position.x - tx, c.position.z - tz) > 60; (far ? this.towerG : this.templeG).add(c); }
    this.veiledRespawn = VEILED_SPOTS.map((_, i) => ({ i, t: 0 }));
    this.guardian = null; this.echo = null;
    if (!this.markGroup.parent) scene.add(this.markGroup);
  }
  kaenLine(n, base) {
    const p = this.p; if (!p) return base();
    if (!S.rinBlood(p)) return ['Your eyes are ordinary, traveler. This temple is not your story — though the stones will speak to anyone who reads them.', 'Leave the Sentinels alone. You cannot see them, and they can see you.'][n.lineIdx++ % 2];
    const done = p.missions.done, act = p.missions.active;
    if (!done.includes('rin1') && !act.rin1) { n.lineIdx++; return 'Crimson rings in your eyes... A child of the Cycle. Take the mission from your village board — "Blood That Remembers" — and come back to me.'; }
    const st = S.rinStage(p); const hints = [];
    if (!done.includes('rin2')) hints.push(`Read the ancient records. Four tablets: three here, one at the old watchtower east of the river. (${p.rin.records.length}/6 read)`);
    else if (!done.includes('rin3')) hints.push(p.level < 5 ? 'Grow stronger first — reach level 5 — then face the Veiled Sentinels.' : 'The Trial of the Veiled is open. Find the Sentinels with your Rinshōgan and defeat four.');
    else if (!done.includes('rin4')) hints.push(p.level < 10 ? 'Your eyes are Ascended. The Ring Gate Guardian will crush anyone below level 10.' : 'Stand before the altar. The Guardian of the Ring Gate will wake for Ascended eyes.');
    else if (!done.includes('rin5')) hints.push(p.level < 20 ? 'Perfect eyes. Only at level 20 will Tenshō\'s Echo test you for the Divine stage.' : 'Tenshō waits at the altar. Take "The Divine Cycle" and wake him there.');
    else hints.push('Divine eyes. The Origin is yours. I have kept this temple for three hundred years, and now I can rest.');
    const lines = [...(n.def.lines || []), ...hints]; const l = st > 0 ? lines[n.lineIdx % lines.length] : base(); if (st > 0) n.lineIdx++; return l;
  }
  spawnVeiled(i) {
    const [x, z] = VEILED_SPOTS[i]; const e = new Enemy(this.game, { kind: 'rogue', home: new THREE.Vector3(x, 0, z), level: 6, outline: this.game.quality === 'high' });
    e.maxHp = e.hp = 160; e.dmg = 14; e.veiled = true; e.rinKind = 'veiled'; e.veilSlot = i; this.retag(e, 'Veiled Sentinel', '#d8a0ff');
    e.model.root.traverse(o => { if (o.isMesh && o.material && o.material.type === 'MeshToonMaterial') o.material = ghostMat; });
    this.game.enemies.push(e); return e;
  }
  retag(e, text, color) { if (e.tag) e.model.root.remove(e.tag); e.tag = textSprite(text, { color, size: 30 }); e.tag.position.y = 2.3 * (e.model.root.scale.x || 1) / (e.model.root.scale.x || 1); e.model.root.add(e.tag); }
  spawnBoss(kind) {
    const [ax, az] = RIN_LOC.altar; const at = new THREE.Vector3(ax, 0, az + 7);
    const e = new Enemy(this.game, { kind: 'rogue', home: at, level: kind === 'rinecho' ? 30 : 14, outline: true });
    e.rinKind = kind; e.rinBoss = true; e.radius = 0.6; e.model.root.scale.setScalar(kind === 'rinecho' ? 1.35 : 1.25);
    if (kind === 'ringuardian') { e.maxHp = e.hp = 1800; e.dmg = 22; e.speed = 6; this.retag(e, 'Guardian of the Ring Gate', '#ff6a7a'); }
    else { e.maxHp = e.hp = 4200; e.dmg = 34; e.speed = 7; this.retag(e, 'Echo of Rin Tenshō', '#e0b0ff'); ghostify(e.model.root); }
    e.tag.position.y = 2.3; e.aggro = true; e.bossCd = 3;
    this.game.enemies.push(e); sfx.boss(); bus.emit('bossIntro', { name: kind === 'rinecho' ? 'Echo of Rin Tenshō' : 'Guardian of the Ring Gate', title: kind === 'rinecho' ? 'First of the Cycle · The Divine Trial' : 'Ancient Keeper · Rin Temple' });
    this.game.fx.emit(tmp.set(at.x, groundAt(at.x, at.z) + 1, at.z), { n: 60, color: CRIMSON, color2: VIOLET, speed: 6, up: 2, life: 1, size: 1 });
    if (kind === 'ringuardian') this.guardian = e; else this.echo = e; return e;
  }
  // v1.117.1: an unread record that something now covers (a collider added after the site was built) moves to the nearest free spot
  fixTablets() {
    const p = this.p; if (!p || !p.rin) return;
    for (const t of this.tablets) { if (p.rin.records.includes(t.rec.id)) continue; const [x, z] = t.at;
      if (spotFree(x, z, t.col)) continue; const [nx, nz] = freeSpot(t.rec.at[0], t.rec.at[1], t.col); if (Math.hypot(nx - x, nz - z) < 0.05) continue;
      const y = groundAt(nx, nz); t.at = [nx, nz]; t.mesh.position.set(nx, y + 1.1, nz); t.glow.position.set(nx, y + 1.3, nz); if (t.col) { t.col.x = nx; t.col.z = nz; } }
  }
  // interactables: tablets + altar
  interactTarget(pl, bd) {
    let best = null;
    for (const t of this.tablets || []) { const at = t.at || t.rec.at; const d = Math.hypot(pl.pos.x - at[0], pl.pos.z - at[1]); if (d < 3.6 && d < bd) { bd = d; best = { type: 'rinrecord', rec: t.rec, label: `Read: ${t.rec.title}` }; } }
    const [ax, az] = RIN_LOC.altar; const d = Math.hypot(pl.pos.x - ax, pl.pos.z - (az + 1.6)); if (d < 3.4 && d < bd) best = { type: 'rinaltar', label: 'Touch the Altar of the Cycle' };
    return best;
  }
  interact(t) {
    const p = this.p;
    if (t.type === 'rinrecord') { const fresh = S.onRead(p, t.rec.id); sfx.pickup(); bus.emit('rinLore', { rec: t.rec, fresh }); return t; }
    if (t.type === 'rinaltar') { bus.emit('toast', { text: this.altar(), kind: 'good' }); return t; }
  }
  altar() {
    const p = this.p; const st = this.stage();
    if (!S.rinBlood(p)) return 'The altar is cold. Nothing answers you.';
    const alive = (e) => e && !e.dead && this.game.enemies.includes(e);
    if (p.missions.active.rin5) { if (alive(this.echo)) return 'Tenshō is already here.'; if (st < 3) return 'The altar needs Perfect eyes.'; this.spawnBoss('rinecho'); return 'The rings turn. The Echo of Rin Tenshō rises to test you!'; }
    if (p.missions.active.rin4) { if (alive(this.guardian)) return 'The Guardian is already awake.'; if (st < 2) return 'The altar needs Ascended eyes.'; this.spawnBoss('ringuardian'); return 'The Ring Gate grinds open. Its Guardian wakes!'; }
    sfx.rinAwaken(); this.game.fx.emit(tmp.set(RIN_LOC.altar[0], groundAt(RIN_LOC.altar[0], RIN_LOC.altar[1]) + 2.4, RIN_LOC.altar[1]), { n: 30, color: CRIMSON, speed: 2, up: 2, life: 1, size: 0.6 });
    return st ? `The altar hums with your ${RIN_EYE.rinshogan.stageNames[st - 1]} Rinshōgan.` : 'The altar flickers crimson. Your blood remembers this place.';
  }
  onKilled(e) {
    const p = this.p; if (!p) return;
    const xp = e.rinKind === 'rinecho' ? 1600 : e.rinKind === 'ringuardian' ? 600 : 90; const ryo = e.rinBoss ? 400 : 30;
    S.addXp(p, xp, 'battle'); p.ryo += ryo; bus.emit('ryo'); bus.emit('toast', { text: `+${ryo} ryo`, kind: 'loot', quiet: true });
    if (e.rinBoss) { S.addItem(p, 'chakraore', 2); bus.emit('toast', { text: 'Loot: 2 Chakra Ore', kind: 'loot' }); bus.emit('bossDefeated', { name: e.rinKind }); }
    S.onKill(p, e.rinKind); if (e.veilSlot !== undefined) this.veiledRespawn[e.veilSlot].t = 45; sfx.coin();
  }

  // ================= combat hooks =================
  isPl(f) { return f && f === this.game.player; }
  fromPl(hit) { return hit.from && (hit.from === this.game.player || hit.from.team === 'player'); }
  preHit(target, hit) {
    if (!this.isPl(target) || !this.p) return null; const st = this.stage(); const pl = this.pl;
    const enemy = hit.from && hit.from !== pl && hit.from.team === 'enemy' ? hit.from : null;
    if (enemy && st >= 3 && (hit.kind === 'proj' || hit.kind === 'jutsu')) { const k = hit.kind === 'jutsu' ? 'fire' : 'shuriken'; if (this.p.rin.copied !== k) { this.p.rin.copied = k; this.stats.copied++; bus.emit('toast', { text: `Rinshōgan copied: ${k === 'fire' ? 'Fire Blast' : 'Shuriken Volley'} (Cycle Mirror)`, kind: 'good' }); } }
    if (this.reflectT > 0 && enemy) {
      if (hit.kind === 'melee') { applyHit(this.game, enemy, { dmg: hit.dmg * 1.5 + 10, from: pl, knock: 10, kind: 'reflect', crit: true }); }
      this.stats.reflected++; this.game.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 1.2, pl.pos.z), { n: 14, color: 0xffd0e0, speed: 5, life: 0.35, size: 0.4 }); sfx.rinMirror(); return 'Reflected';
    }
    if (this.originT > 0 && this.phaseCd <= 0) { this.phaseCd = this.origin().phaseEvery; this.stats.phased++; this.afterimage(pl.pos, VIOLET); sfx.rinBlink(); return 'Phased'; }
    if (st >= 2 && !this.p.godmode) {
      if (Math.random() < (st >= 4 ? 0.4 : 0.25)) {
        this.stats.predicted++; this.afterimage(pl.pos, CRIMSON);
        if (enemy) { const sx = pl.pos.x - enemy.pos.x, sz = pl.pos.z - enemy.pos.z, l = Math.hypot(sx, sz) || 1; pl.dashDir = new THREE.Vector3(-sz / l, 0, sx / l); pl.dashT = 0.14; pl.dashSpeed = 16; }
        pl.invulnT = Math.max(pl.invulnT, 0.25); return 'Predicted';
      }
      if (hit.stun) hit.stun *= 0.5; if (hit.knock) hit.knock *= 0.5; // genjutsu / stun resistance
    }
    return null;
  }
  dmgMul(target, hit) {
    let m = 1; const o = this.origin();
    if (this.fromPl(hit)) { if (this.originT > 0) m *= o.dmg; if (target.rinExposeT > 0) m *= 1.15; if (target.rinMarkT > 0) m *= 1.3; }
    if (this.isPl(target) && this.originT > 0) m *= 1 - Math.min(0.95, o.armor);
    return m;
  }
  postHit(target, hit) {
    if (this.fromPl(hit) && target !== this.pl && this.stage() >= 3 && !target.isDummy) { if (!(target.rinMarkT > 0)) this.game.fx.emit(tmp.set(target.pos.x, target.pos.y + 1.4, target.pos.z), { n: 8, color: GOLD, speed: 2, life: 0.4, size: 0.4 }); target.rinMarkT = 6; }
  }
  speedMul() { return this.originT > 0 ? this.origin().speed : 1; }
  cannotCast(id) {
    const j = JUTSU[id]; const p = this.p; if (!j || !p) return null; const st = this.stage();
    if (j.rinStage > st) return `${j.name} needs the Rinshōgan · ${RIN_EYE.rinshogan.stageNames[j.rinStage - 1]} stage` + (S.rinBlood(p) ? '' : ' (Rin bloodline)');
    if (id === 'rin_soulbind' && !this.target(18, 0.1)) return 'Soul Binding needs an enemy within 18 m';
    if (id === 'rin_mirror' && !p.rin.copied) return 'Nothing copied yet — let an enemy technique come at you with Perfect eyes';
    return null;
  }
  target(range, cos = 0.3) { const pl = this.pl; return this.game.nearestEnemy(pl.pos, range, pl.forward(), cos) || this.game.nearestEnemy(pl.pos, range * 0.6); }

  // ================= Divine Origin =================
  canOrigin() { const p = this.p; return !!(p && p.rin && p.rin.origin); }
  toggleOrigin(quiet) {
    const p = this.p, pl = this.pl; if (!p || !pl || pl.dead) return false; const say = (text, kind) => { if (!quiet) bus.emit('toast', { text, kind }); };
    if (this.originT > 0) { this.endOrigin(); say('Divine Origin released'); return true; }
    if (!this.canOrigin()) { say(this.stage() >= 4 ? 'Divine Origin is sealed — complete “The Divine Cycle” at the Rin temple' : 'Divine Origin needs the Divine Rinshōgan (stage 4)', 'warn'); sfx.error(); return false; }
    if (this.originCd > 0 && !p.godmode) { say(`Divine Origin recharging (${Math.ceil(this.originCd)}s)`, 'warn'); return false; }
    const o = this.origin(); this.originT = o.duration; this.phaseCd = 0; pl.maxChakra = Math.round(pl.d.maxChakra * o.chakraMul); pl.chakra = pl.maxChakra; pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * 0.3);
    sfx.originStart(); this.game.shake(0.8); this.pulseT = 0;
    const c = tmp.set(pl.pos.x, pl.pos.y + 1, pl.pos.z); this.game.fx.emit(c, { n: 90, color: CRIMSON, color2: GOLD, speed: 9, up: 1.5, life: 1.1, size: 0.9 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.2, 6, 40), basic(GOLD, { transparent: true, opacity: 0.9 })); ring.rotation.x = Math.PI / 2; ring.position.copy(c);
    this.game.fx.addMesh(ring, 0.9, (m, t) => { m.scale.setScalar(1 + t * 22); m.material.opacity = 0.9 * (1 - t / 0.9); });
    for (const e of this.game.enemies) if (!e.dead && e.distTo(pl) < 8) applyHit(this.game, e, { dmg: 40, from: pl, knock: 22, kind: 'jutsu', launch: 6 });
    bus.emit('rinOrigin', { on: true }); say(`DIVINE ORIGIN · ${o.duration}s`, 'good'); return true;
  }
  endOrigin() { this.originT = 0; this.originCd = this.origin().cooldown; if (this.pl) this.pl.refreshStats(false); sfx.originEnd(); bus.emit('rinOrigin', { on: false }); }

  // ================= per-frame =================
  update(dt) {
    if (this.tablets && (this.tabCheck = (this.tabCheck || 0) - dt) <= 0) { this.tabCheck = 3; this.fixTablets(); } // v1.117.1: later chunks (villages) can add colliders
    const pl = this.pl, p = this.p; if (!pl || !p) return; this.t += dt; const st = this.stage();
    this.reflectT = Math.max(0, this.reflectT - dt); this.revealT = Math.max(0, this.revealT - dt); this.phaseCd = Math.max(0, this.phaseCd - dt); this.anchorT = Math.max(0, this.anchorT - dt); if (this.anchorT <= 0) this.anchor = null;
    if (this.originT > 0) {
      const o = this.origin(); this.originT -= dt; this.pulseT -= dt; if (this.pulseT <= 0) { this.pulseT = 2; sfx.originPulse(); }
      const want = Math.round(pl.d.maxChakra * o.chakraMul); if (pl.maxChakra < want) pl.maxChakra = want; pl.chakra = Math.min(pl.maxChakra, pl.chakra + o.chakraRegen * dt);
      for (const k in pl.cool) if (JUTSU[k] && JUTSU[k].rin) pl.cool[k] = Math.max(0, pl.cool[k] - dt * (1 / Math.max(0.05, o.cdMul) - 1));
      this.game.fx.emit(tmp.set(pl.pos.x + (Math.random() - 0.5), pl.pos.y + 0.3 + Math.random() * 1.6, pl.pos.z + (Math.random() - 0.5)), { n: 2, color: Math.random() < 0.3 ? GOLD : CRIMSON, color2: VIOLET, speed: 1.2, up: 2.5, life: 0.7, size: 0.7, gravity: -4 });
      if (this.originT <= 0 || pl.dead) this.endOrigin();
    } else this.originCd = Math.max(0, this.originCd - dt);
    // reflection barrier: turn enemy projectiles around
    if (this.reflectT > 0) for (const pr of this.game.projectiles) {
      if (pr.team === 'player' || pr.pos.distanceTo(tmp.set(pl.pos.x, pl.pos.y + 1.2, pl.pos.z)) > 3.2) continue;
      const owner = pr.from; pr.team = 'player'; pr.from = pl; pr.vel.multiplyScalar(-1.3); pr.hit = new Set(); pr.life = 1.6; pr.homing = owner && !owner.dead ? owner : null; pr.dmg = Math.max(pr.dmg || 0, 30) * 1.5; pr.onHit = null; pr.crit = true;
      const ex = pr.onEnd; pr.onEnd = ex ? (q) => { this.game.fx.fire(q.pos, 30); aoe(this.game, q.pos, 4.2, 'player', (f) => applyHit(this.game, f, { dmg: 45, from: pl, knock: 10, kind: 'jutsu' })); } : null;
      if (pr.mesh) pr.mesh.traverse(o => { if (o.material && o.material.color) o.material.color.setHex(0xff7aa0); });
      this.stats.reflected++; this.game.fx.emit(pr.pos, { n: 10, color: 0xffd0e0, speed: 4, life: 0.3, size: 0.4 }); sfx.rinMirror();
    }
    // debuffs on enemies + veiled visibility
    const by = S.eyesOn(p) && S.eyeFx(p).xray; const veilR = Math.max(VEIL_SIGHT[st] || 0, by ? 90 : 0);
    for (const e of this.game.enemies) {
      if (e.dead) continue;
      if (e.rinExposeT > 0) e.rinExposeT -= dt; if (e.rinMarkT > 0) e.rinMarkT -= dt;
      if (e.rinSealT > 0) { e.rinSealT -= dt; e.throwCD = Math.max(e.throwCD, 0.5); if (e.state === 'cast') e.setState('idle'); }
      if (e.rinSlowT > 0) { e.rinSlowT -= dt; if (e._spd === undefined) e._spd = e.speed; e.speed = e._spd * 0.55; e.atkCD += dt * 0.45; } else if (e._spd !== undefined) { e.speed = e._spd; e._spd = undefined; }
      if (e.veiled) { const d = e.distTo(pl); e.rinSeen = d < veilR || (this.revealT > 0 && d < this.revealR) || e.rinExposeT > 0; }
      if (e.rinBoss && e.aggro && !pl.dead) this.bossAI(e, dt);
    }
    // sentinels respawn while the player is away from their spot
    if (this.site) for (const r of this.veiledRespawn) {
      const alive = this.game.enemies.some(e => e.veilSlot === r.i && !e.dead); if (alive) continue;
      r.t -= dt; if (r.t > 0) continue; const [x, z] = VEILED_SPOTS[r.i]; if (Math.hypot(pl.pos.x - x, pl.pos.z - z) < 30 && r.t > -999 && r.spawnedOnce) { r.t = 3; continue; }
      this.spawnVeiled(r.i); r.spawnedOnce = true;
    }
    if (this.templeG) { const cp = this.game.camera.position; const lim = Math.min(this.game.drawDistance, 150); this.templeG.visible = Math.hypot(cp.x - RIN_LOC.temple[0], cp.z - RIN_LOC.temple[1]) < lim + 20; this.towerG.visible = Math.hypot(cp.x - RIN_LOC.tower[0], cp.z - RIN_LOC.tower[1]) < lim; }
    if (this.floatRing) { this.floatRing.rotation.y += dt * 1.2; this.floatRing.position.y = groundAt(RIN_LOC.altar[0], RIN_LOC.altar[1]) + 2.6 + Math.sin(this.t * 2) * 0.15; }
    if (this.gateRings) { this.gateRings[0].rotation.z += dt * 0.4; this.gateRings[1].rotation.z -= dt * 0.7; }
    if (this.towerFire) this.towerFire.scale.setScalar(1 + Math.sin(this.t * 11) * 0.15);
    for (const t of this.tablets || []) t.glow.material.opacity = p.rin.records.includes(t.rec.id) ? 0.12 : 0.45 + Math.sin(this.t * 3 + t.rec.at[0]) * 0.15;
    this.updateMarkers(st);
    this.updateAura();
  }
  bossAI(e, dt) {
    const pl = this.pl; e.bossCd -= dt; const d = e.distTo(pl);
    if (e.bossCd > 0 || e.stunT > 0 || e.rinSealT > 0 || !['idle', 'run'].includes(e.state)) return;
    if (e.rinKind === 'rinecho' && Math.random() < 0.5) { // the Echo blinks behind you
      e.bossCd = 4; this.afterimage(e.pos, VIOLET); const f = pl.forward(); e.pos.set(pl.pos.x - f.x * 2.4, 0, pl.pos.z - f.z * 2.4); e.pos.y = groundAt(e.pos.x, e.pos.z); e.faceTo(pl.pos.x, pl.pos.z, 1); e.setState('windup'); sfx.rinBlink();
      bus.emit('toast', { text: 'Tenshō: "You saw that coming? Good."', kind: 'boss' }); return;
    }
    if (d > 5 && d < 22) { e.bossCd = e.rinKind === 'rinecho' ? 3 : 4.5; e.setState('cast'); sfx.fire(); return; }
    if (d < 5 && e.rinKind === 'rinecho' && Math.random() < 0.4) { e.bossCd = 6; sfx.rinBlast(); this.game.shake(0.5); const ring = sphereFx(VIOLET, 1, 0.5); ring.position.set(e.pos.x, e.pos.y + 1, e.pos.z); this.game.fx.addMesh(ring, 0.5, (m, t) => { m.scale.setScalar(1 + t * 12); m.material.opacity = 0.5 * (1 - t / 0.5); }); if (d < 6) applyHit(this.game, pl, { dmg: 30, from: e, knock: 14, kind: 'jutsu', stun: 0.6 }); }
  }
  // crimson chakra-vision markers through walls (stage 1+), veiled foes, weak-point marks
  updateMarkers(st) {
    const pl = this.pl; let n = 0; const range = Math.max(VISION[st] || 0, this.revealT > 0 ? this.revealR : 0);
    if (range > 0) for (const e of this.game.enemies) {
      if (e.dead || e.isDummy || e.distTo(pl) > range) continue; if (e.veiled && !e.rinSeen) continue;
      let s = this.markers[n]; if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTexture(), color: CRIMSON, depthTest: false, depthWrite: false, transparent: true, opacity: 0.9 })); s.renderOrder = 998; this.markers.push(s); this.markGroup.add(s); }
      const tele = ['windup', 'cast', 'throw'].includes(e.state); s.visible = true; s.position.set(e.pos.x, e.pos.y + 1.15, e.pos.z);
      s.scale.setScalar((e.rinBoss ? 2.4 : 1.4) * (tele ? 1.3 : 1)); s.material.color.setHex(e.rinMarkT > 0 ? GOLD : tele ? 0xffffff : CRIMSON); s.material.rotation = this.t * 1.5; n++;
    }
    for (let i = n; i < this.markers.length; i++) this.markers[i].visible = false; this.markCount = n;
  }
  postCull() { for (const e of this.game.enemies) if (e.veiled && !e.dead) e.model.root.visible = e.model.root.visible && !!e.rinSeen; }
  updateAura() {
    const pl = this.pl; const on = this.originT > 0; const sig = on ? pl.model.root.uuid : '';
    if (sig !== this.auraSig) {
      this.auraSig = sig; if (this.aura && this.aura.parent) this.aura.parent.remove(this.aura); this.aura = null;
      if (on) {
        const g = new THREE.Group(); const shell = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), basic(CRIMSON, { transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending })); shell.position.y = 1.05; shell.scale.set(1, 1.4, 1); g.add(shell);
        const halo = new THREE.Group(); halo.position.set(0, 1.85, -0.35); g.add(halo);
        const h1 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 6, 40), basic(GOLD)); const h2 = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.025, 6, 32), basic(CRIMSON)); halo.add(h1, h2);
        const orbs = []; for (let i = 0; i < 6; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), basic(i % 2 ? VIOLET : GOLD)); halo.add(o); orbs.push(o); }
        const outer = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12), basic(VIOLET, { transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending })); outer.position.y = 1.1; outer.scale.set(1, 1.5, 1); g.add(outer);
        const flames = []; const fm = basic(CRIMSON, { transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
        for (let i = 0; i < 10; i++) { const fl = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.4, 6), i % 3 === 0 ? basic(GOLD, { transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }) : fm); fl.userData.a = i / 10 * Math.PI * 2; fl.userData.ph = i * 1.7; g.add(fl); flames.push(fl); }
        const ground = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.25, 40), basic(CRIMSON, { transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false })); ground.rotation.x = -Math.PI / 2; ground.position.y = 0.05; g.add(ground);
        const ground2 = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.82, 48), basic(GOLD, { transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })); ground2.rotation.x = -Math.PI / 2; ground2.position.y = 0.06; g.add(ground2);
        g.userData = { shell, halo, orbs, ground, h1, h2, outer, flames, ground2 }; pl.model.root.add(g); this.aura = g;
      }
    }
    if (this.aura) {
      const u = this.aura.userData; const s = 1 + Math.sin(this.t * 8) * 0.05; u.shell.scale.set(s, 1.4 * s, s); u.shell.material.opacity = 0.18 + Math.sin(this.t * 12) * 0.05;
      u.h1.rotation.z = this.t * 0.8; u.h2.rotation.z = -this.t * 1.4; u.orbs.forEach((o, i) => { const a = this.t * 1.6 + i / 6 * Math.PI * 2; o.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0); });
      u.ground.rotation.z = this.t; u.ground.scale.setScalar(1 + Math.sin(this.t * 4) * 0.08); u.ground2.rotation.z = -this.t * 0.6;
      u.outer.material.opacity = 0.12 + Math.sin(this.t * 6) * 0.04;
      for (const fl of u.flames) { const a = fl.userData.a + this.t * 1.3; const k = (this.t * 1.8 + fl.userData.ph) % 1; fl.position.set(Math.cos(a) * 0.62, 0.5 + k * 1.7, Math.sin(a) * 0.62); fl.scale.set(1 - k * 0.6, 0.6 + Math.sin(k * Math.PI) * 0.9, 1 - k * 0.6); }
    }
  }
  afterimage(pos, color) { this.game.fx.emit(tmp.set(pos.x, pos.y + 1, pos.z), { n: 22, color, color2: 0xffffff, speed: 2.5, up: 1, life: 0.45, size: 0.6, spread: 2.5 }); }
  status() {
    const p = this.p; const st = this.stage();
    return { blood: S.rinBlood(p), stage: st, stageName: st ? RIN_EYE.rinshogan.stageNames[st - 1] : 'Dormant', origin: this.originT, originCd: this.originCd, canOrigin: this.canOrigin(), reflect: this.reflectT, reveal: this.revealT, markers: this.markCount || 0, anchor: this.anchorT, stats: this.stats };
  }
}

// ================= the techniques =================
function blinkTo(game, pl, x, z) { const lim = WLIM() - 9; pl.pos.x = Math.max(-lim, Math.min(lim, x)); pl.pos.z = Math.max(-lim, Math.min(lim, z)); pl.pos.y = groundAt(pl.pos.x, pl.pos.z) + 0.1; pl.vy = 0; pl.knock.set(0, 0, 0); }
function portal(game, x, y, z, yaw, life = 1.3) {
  const g = new THREE.Group(); g.position.set(x, y + 1.3, z); g.rotation.y = yaw;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.12, 8, 40), basic(0xb050ff)); const disc = new THREE.Mesh(new THREE.CircleGeometry(1.15, 32), basic(0x12001e, { transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 6, 32), basic(CRIMSON)); g.add(ring, disc, ring2);
  game.fx.addMesh(g, life, (m, t) => { const k = t < 0.15 ? t / 0.15 : t > life - 0.25 ? Math.max(0.01, (life - t) / 0.25) : 1; m.scale.set(k, k * 1.4, k); ring2.rotation.z = t * 6; ring.rotation.z = -t * 2; if (Math.random() < 0.5) game.fx.emit(m.position, { n: 2, color: 0xb050ff, speed: 2, life: 0.4, size: 0.5, spread: 3 }); });
}
Object.assign(JUTSU_FX, {
  rin_perception(game, pl) {
    const R = game.rin; const st = R.stage(); const range = 30 + 15 * st; R.revealT = 8; R.revealR = range; sfx.rinPulse();
    for (let k = 0; k < 2; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.1, 6, 48), basic(k ? VIOLET : CRIMSON, { transparent: true, opacity: 0.85 })); ring.rotation.x = Math.PI / 2; ring.position.set(pl.pos.x, pl.pos.y + 0.6 + k * 0.6, pl.pos.z);
      game.fx.addMesh(ring, 0.9 + k * 0.2, (m, t) => { m.scale.setScalar(1 + t * range * 1.1); m.material.opacity = 0.85 * (1 - t / (0.9 + k * 0.2)); }); }
    let n = 0, v = 0; for (const e of game.enemies) if (!e.dead && !e.isDummy && e.distTo(pl) < range) { e.rinExposeT = 8; n++; if (e.veiled) { v++; e.rinSeen = true; } }
    R.lastPerception = { count: n, veiled: v, range }; bus.emit('toast', { text: `Divine Perception · ${n} chakra signature${n === 1 ? '' : 's'} within ${range} m${v ? ` (${v} veiled)` : ''}`, kind: 'good' });
  },
  rin_voidstep(game, pl, jm) {
    const R = game.rin; const t = game.nearestEnemy(pl.pos, 14, pl.forward(), 0.3); const from = pl.pos.clone(); R.afterimage(from, VIOLET); sfx.rinBlink();
    if (t) { const f = t.forward(); blinkTo(game, pl, t.pos.x - f.x * 1.8, t.pos.z - f.z * 1.8); pl.faceTo(t.pos.x, t.pos.z, 1); applyHit(game, t, { dmg: 18 * jm, from: pl, knock: 5, kind: 'jutsu', crit: true, ignoreBlock: true }); }
    else { const f = pl.forward(); blinkTo(game, pl, pl.pos.x + f.x * 9, pl.pos.z + f.z * 9); }
    pl.invulnT = Math.max(pl.invulnT, 0.35); R.afterimage(pl.pos, CRIMSON); R.lastBlink = from.distanceTo(pl.pos);
  },
  rin_soulbind(game, pl, jm) {
    const R = game.rin; const t = R.target(18, 0.1); if (!t) return; sfx.rinChain(); pl.faceTo(t.pos.x, t.pos.z, 1);
    t.stunT = Math.max(t.stunT, 3); t.bound = true; t.rinSealT = 6; t.setState('stunned'); applyHit(game, t, { dmg: 25 * jm, from: pl, kind: 'jutsu', ignoreBlock: true });
    const links = new THREE.Group(); const m = basic(0xff3a5a); for (let i = 0; i < 14; i++) links.add(new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 4, 8), m));
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 24), basic(CRIMSON)); cuff.rotation.x = Math.PI / 2; links.add(cuff);
    game.fx.addMesh(links, 3, (g) => { const a = tmp.set(pl.pos.x, pl.pos.y + 1.1, pl.pos.z), b = tmp2.set(t.pos.x, t.pos.y + 0.9, t.pos.z); for (let i = 0; i < 14; i++) { const c = g.children[i]; c.position.lerpVectors(a, b, i / 13); c.position.y += Math.sin(i * 0.9 + performance.now() / 120) * 0.08; c.rotation.y = i * 1.57; } cuff.position.set(t.pos.x, t.pos.y + 0.9, t.pos.z); cuff.rotation.z += 0.05; });
    bus.emit('toast', { text: 'Soul Binding · rooted 3 s, chakra sealed 6 s', kind: 'good' });
  },
  rin_dominion(game, pl, jm) {
    sfx.rinDominion(); game.shake(0.4); const c = new THREE.Vector3(pl.pos.x, pl.pos.y + 0.3, pl.pos.z);
    const disc = new THREE.Mesh(new THREE.RingGeometry(0.2, 9, 48, 1), basic(0xff4a2a, { transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.copy(c);
    game.fx.addMesh(disc, 1.2, (m, t) => { m.rotation.z = t * 4; m.material.opacity = 0.35 * (1 - t / 1.2); });
    let drained = 0;
    aoe(game, pl.pos, 9, 'player', (f) => { applyHit(game, f, { dmg: 30 * jm, from: pl, knock: -6, kind: 'jutsu' }); f.rinSlowT = 4; drained += 15;
      for (let i = 0; i < 6; i++) game.fx.emit(tmp.set(f.pos.x, f.pos.y + 1.2, f.pos.z), { n: 1, color: 0x4fa3ff, speed: 4, life: 0.6, size: 0.5, dir: tmp2.set(pl.pos.x - f.pos.x, 0.2, pl.pos.z - f.pos.z).normalize() }); });
    pl.chakra = Math.min(pl.maxChakra, pl.chakra + drained); game.rin.lastDrain = drained;
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; game.fx.emit(tmp.set(pl.pos.x + Math.cos(a) * 9, pl.pos.y + 0.5, pl.pos.z + Math.sin(a) * 9), { n: 1, color: 0xff4a2a, speed: 6, life: 0.6, size: 0.5, dir: tmp2.set(-Math.cos(a), 0.1, -Math.sin(a)) }); }
  },
  rin_reflect(game, pl) {
    const R = game.rin; R.reflectT = 3; sfx.rinMirror(); const g = new THREE.Group();
    for (let k = 0; k < 3; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.05, 6, 40), basic(k === 1 ? CRIMSON : 0xffd0e0, { transparent: true, opacity: 0.85 })); ring.rotation.y = k * Math.PI / 3; g.add(ring); }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.45, 16, 10), basic(0xffd0e0, { transparent: true, opacity: 0.12, depthWrite: false })); g.add(dome);
    game.fx.addMesh(g, 3, (m, t) => { m.position.set(pl.pos.x, pl.pos.y + 1.1, pl.pos.z); m.rotation.y = t * 3; m.rotation.x = Math.sin(t * 2) * 0.3; const k = t > 2.7 ? (3 - t) / 0.3 : 1; m.scale.setScalar(Math.max(0.01, k)); });
  },
  rin_rift(game, pl, jm) {
    const R = game.rin; sfx.rinRift();
    if (R.anchor && R.anchorT > 0) { // return through the entry rift
      portal(game, pl.pos.x, pl.pos.y, pl.pos.z, pl.yaw); blinkTo(game, pl, R.anchor.x, R.anchor.z); portal(game, pl.pos.x, pl.pos.y, pl.pos.z, pl.yaw); R.anchor = null; R.anchorT = 0;
      pl.chakra = Math.min(pl.maxChakra, pl.chakra + 25); pl.invulnT = Math.max(pl.invulnT, 0.4); R.lastRift = 'return'; return;
    }
    const t = game.nearestEnemy(pl.pos, 26, pl.forward(), 0.3); const from = pl.pos.clone();
    let tx, tz; if (t) { const f = t.forward(); tx = t.pos.x + f.x * 2.2; tz = t.pos.z + f.z * 2.2; } else { const f = pl.forward(); tx = pl.pos.x + f.x * 22; tz = pl.pos.z + f.z * 22; }
    portal(game, from.x, from.y, from.z, pl.yaw, 8); blinkTo(game, pl, tx, tz); if (t) pl.faceTo(t.pos.x, t.pos.z, 1); portal(game, pl.pos.x, pl.pos.y, pl.pos.z, pl.yaw, 1.4);
    aoe(game, pl.pos, 5.5, 'player', (f) => { applyHit(game, f, { dmg: 45 * jm, from: pl, knock: -8, kind: 'jutsu', stun: 0.6 }); });
    R.anchor = from; R.anchorT = 8; pl.invulnT = Math.max(pl.invulnT, 0.5); pl.cool.rin_rift = 0.6; R.lastRift = 'open';
    bus.emit('toast', { text: 'Space-Time Rift · cast again within 8 s to return', kind: 'good' });
  },
  rin_destruction(game, pl, jm) {
    sfx.rinCharge(); pl.invulnT = Math.max(pl.invulnT, 0.9); let done = false;
    const core = sphereFx(CRIMSON, 0.3, 0.95); core.add(sphereFx(VIOLET, 0.45, 0.5)); core.add(sphereFx(0xffffff, 0.15, 1));
    game.fx.addMesh(core, 0.85, (m, t) => {
      m.position.set(pl.pos.x, pl.pos.y + 1.3, pl.pos.z); m.scale.setScalar(1 + t * 5); game.fx.emit(m.position, { n: 2, color: CRIMSON, color2: VIOLET, speed: -5, life: 0.3, size: 0.5, spread: 6 });
      if (t > 0.8 && !done) {
        done = true; sfx.rinBlast(); game.shake(1); const c = m.position.clone();
        const b = sphereFx(CRIMSON, 1, 0.7); b.position.copy(c); game.fx.addMesh(b, 0.8, (mm, tt) => { mm.scale.setScalar(1 + tt * 16); mm.material.opacity = 0.7 * (1 - tt / 0.8); });
        const v = sphereFx(VIOLET, 1, 0.5); v.position.copy(c); game.fx.addMesh(v, 1.0, (mm, tt) => { mm.scale.setScalar(1 + tt * 11); mm.material.opacity = 0.5 * (1 - tt); });
        game.fx.emit(c, { n: 120, color: CRIMSON, color2: GOLD, speed: 14, up: 1, life: 0.9, size: 1.1 });
        let hits = 0; aoe(game, pl.pos, 12, 'player', (f) => { hits++; applyHit(game, f, { dmg: 140 * jm, from: pl, knock: 24, kind: 'jutsu', launch: 9, ignoreBlock: true, crit: true }); }); game.rin.lastDestruction = hits;
      }
    });
  },
  rin_mirror(game, pl, jm) {
    const k = game.profile.rin.copied; sfx.rinMirror(); const t = game.nearestEnemy(pl.pos, 28, pl.forward(), 0.2) || game.nearestEnemy(pl.pos, 22);
    const dir = new THREE.Vector3(); if (t) { dir.set(t.pos.x - pl.pos.x, (t.pos.y + 1) - (pl.pos.y + 1.2), t.pos.z - pl.pos.z).normalize(); pl.faceTo(t.pos.x, t.pos.z, 1); } else pl.forward(dir);
    const start = new THREE.Vector3(pl.pos.x, pl.pos.y + 1.25, pl.pos.z).addScaledVector(dir, 0.8);
    if (k === 'fire') {
      const mesh = sphereFx(CRIMSON, 0.85); mesh.add(sphereFx(0xffb0c0, 0.5, 1));
      spawnProjectile(game, { pos: start, vel: dir.clone().multiplyScalar(20), team: 'player', dmg: 0, radius: 0.9, life: 1.6, mesh, from: pl, onHit: (pr) => { pr.life = 0; }, trail: (pr) => game.fx.emit(pr.pos, { n: 3, color: CRIMSON, color2: VIOLET, speed: 2, life: 0.4, size: 0.8 }),
        onEnd: (pr) => { sfx.boom(); game.shake(0.4); game.fx.emit(pr.pos, { n: 50, color: CRIMSON, color2: 0xffb020, speed: 7, life: 0.6, size: 1 }); aoe(game, pr.pos, 5, 'player', (f) => applyHit(game, f, { dmg: 80 * jm, from: pl, knock: 10, kind: 'jutsu', launch: 5 })); } });
    } else {
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.12; const d = new THREE.Vector3(dir.x * Math.cos(a) - dir.z * Math.sin(a), dir.y, dir.x * Math.sin(a) + dir.z * Math.cos(a)).normalize();
        spawnProjectile(game, { pos: start.clone(), vel: d.multiplyScalar(30), team: 'player', dmg: 30 * jm, radius: 0.4, life: 1.2, mesh: shurikenMesh(0xff2a4a), from: pl, spin: 30, knock: 3, homing: t || null }); }
    }
  },
  rin_judgment(game, pl, jm) {
    sfx.rinJudgment(); game.shake(0.5); const c = new THREE.Vector3(pl.pos.x, pl.pos.y, pl.pos.z);
    for (let k = 0; k < 3; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(4 + k * 3, 0.25, 6, 48), basic([GOLD, CRIMSON, VIOLET][k], { transparent: true, opacity: 0.9 })); ring.rotation.x = Math.PI / 2; ring.position.set(c.x, c.y + 18 + k * 1.5, c.z);
      game.fx.addMesh(ring, 2.4, (m, t) => { m.rotation.z = t * (k % 2 ? -1 : 1) * 1.5; m.scale.setScalar(Math.min(1, t * 2) * (1 + t * 0.3)); m.material.opacity = 0.9 * (t > 2 ? (2.4 - t) / 0.4 : 1); }); }
    const targets = game.enemies.filter(e => !e.dead && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < 32).slice(0, 14); let hits = 0;
    const spots = targets.length ? targets : Array.from({ length: 5 }, (_, i) => ({ pos: new THREE.Vector3(c.x + Math.cos(i * 1.26) * 8, c.y, c.z + Math.sin(i * 1.26) * 8), dummy: true }));
    spots.forEach((e, i) => {
      let fired = false; const marker = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.6, 32), basic(GOLD, { transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); marker.rotation.x = -Math.PI / 2;
      game.fx.addMesh(marker, 0.75 + i * 0.12 + 0.8, (m, t) => {
        m.position.set(e.pos.x, groundAt(e.pos.x, e.pos.z) + 0.08, e.pos.z); m.scale.setScalar(1 + Math.sin(t * 20) * 0.1);
        if (!fired && t > 0.75 + i * 0.12) {
          fired = true; sfx.rinPillar(); game.shake(0.35);
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 40, 16, 1, true), basic(0xfff0c0, { transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
          pillar.position.set(e.pos.x, groundAt(e.pos.x, e.pos.z) + 20, e.pos.z); game.fx.addMesh(pillar, 0.6, (pm, pt) => { pm.scale.set(1 - pt, 1, 1 - pt); pm.material.opacity = 0.85 * (1 - pt / 0.6); });
          game.fx.emit(tmp.set(e.pos.x, groundAt(e.pos.x, e.pos.z) + 0.5, e.pos.z), { n: 40, color: GOLD, color2: CRIMSON, speed: 9, up: 1.5, life: 0.8, size: 1 });
          if (!e.dummy && !e.dead) { applyHit(game, e, { dmg: 220 * jm, from: pl, knock: 6, kind: 'jutsu', launch: 12, ignoreBlock: true, crit: true }); hits++; game.rin.lastJudgment = hits; }
          aoe(game, e.pos, 3.5, 'player', (f) => { if (f !== e) applyHit(game, f, { dmg: 60 * jm, from: pl, knock: 10, kind: 'jutsu' }); });
        }
      });
    });
    game.rin.lastJudgment = 0; game.rin.judgmentTargets = targets.length;
  },
});

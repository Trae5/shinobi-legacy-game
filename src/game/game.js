// Game orchestrator: owns the scene, entities, rules glue. No DOM — talks to UI via the event bus.
import { inWorld } from '../core/world.js';
import * as THREE from 'three';
import { createBountyWorld } from './bounties.js';
import { createExamWorld } from './exams.js';
import { createTourneyWorld } from './tourneyWorld.js';
import { CelPowers } from './celPowers.js';
import { FullBeast } from './fullBeast.js';
import { SealTrial } from './sealTrial.js';
import { W2Rt } from './w2Powers.js';
import { buildWorld } from './world.js';
import { createFx } from './fx.js';
import { OrbitCam } from './camera.js';
import { Player } from './player.js';
import { Enemy } from './enemies.js';
import { NPC } from './npcs.js';
import { updateProjectiles } from './combat.js';
import { loadJuice } from './jxHost.js'; // v1.120.10
import { sfx } from './audio.js';
import { toon, basic } from './gfx.js';
import { bus } from '../core/events.js';
import { VILLAGES, NPCS, ITEMS } from '../core/data.js';
import { LOC, groundAt } from '../core/terrain.js';
import * as S from '../core/state.js';
import { Powers } from './powers.js';
import { Weather } from './weather.js';
import { RinPowers } from './rinPowers.js';
import { Multiplayer } from './multiplayer.js';
import { ProgressRuntime } from './progressFx.js';
import { Smash } from './smash.js'; // v1.118.3 patch: the Full Beast smashes houses, they rebuild
import { VxHost } from './vxHost.js'; // 1.2 villages (lazy chunks)
import { OwHost } from '../ow/host.js'; // 1.2 open world (lazy chunk site/ow.js)
import { BdHost } from '../bd/host.js'; // v1.120.12 enterable village buildings (lazy chunk site/bd.js)
import { EvHost } from './evHost.js'; // v1.117 owner crate events (lazy chunk)
import { CkHost } from './ckHost.js'; // v1.118 clan pack (lazy chunks)
import { SusHost } from './susHost.js';
import { g3Tick } from './g3dHost.js'; // v1.120.14 3D gear (lazy chunk)
import { gkTick } from './gkHost.js';
import './rnHost.js'; // v1.122.2 The Sage's Gift (lazy rn.js) // v1.120.23 Goku Clan (lazy chunk)
import { EqHost } from './eyeQuest.js'; // v1.117.x Eye Awakening quests (duels are in the lazy chunk) // v1.117.x Susanoo (3D warrior is a lazy chunk)

const HERB_SPOTS = [[-30, -60], [12, -72], [-42, -100], [36, -88], [-8, -132], [42, -140], [-58, -76], [20, -150]];
const ROGUE_SPOTS = [
  { at: [-18, -82], lv: 1 }, { at: [-14, -86], lv: 1 }, { at: [-22, -78], lv: 2 }, { at: [-20, -88], lv: 2 },
  { at: [24, -112], lv: 2 }, { at: [28, -108], lv: 3 }, { at: [20, -116], lv: 3 },
  { at: [8, -58], lv: 1 }, { at: [-8, -64], lv: 1 },
];
const DUMMY_SPOTS = [[22, 4], [26, 8], [24, 0]], DUMMY_OW = [[25.4, 18.4], [28, 18.6], [25.6, 13.8]]; // open world: inside the training fence (they stood on East Gate Road, Trae)

export class Game {
  constructor(renderer) {
    this.renderer = renderer; this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 400);
    this.cam = new OrbitCam(this.camera);
    this.enemies = []; this.npcs = []; this.projectiles = []; this.herbs = []; this.respawns = [];
    this.time = 0; this.hitstop = 0; this.night = 0; this.player = null; this.paused = false; this.villageId = null; this.quality = 'high';
    this.drawDistance = 160; this.boss = null; this.bossEngaged = false; this.downT = 0;
    this.powers = new Powers(this); this.weather = new Weather(this); this.rin = new RinPowers(this); this.mp = new Multiplayer(this); this.vx = new VxHost(this); this.ow = new OwHost(this); this.bd = new BdHost(this); this.smash = new Smash(this); this.ev = new EvHost(this); this.sus = new SusHost(this); this.ck = new CkHost(this); this.eq = new EqHost(this); this.bounties = createBountyWorld(this); this.exams = createExamWorld(this); this.progress = new ProgressRuntime(this); this.tourney = createTourneyWorld(this); this.cel = new CelPowers(this); this.fb = new FullBeast(this); this.sbt = new SealTrial(this); this.w2 = new W2Rt(this);
  }
  get profile() { return this.player && this.player.profile; }
  buildScene(villageId, quality) {
    if (this.ow && this.ow.on) villageId = 'leaf'; // 1.2 open world: one scene, the Leaf hub at its heart
    this.disposeScene(); this.villageId = villageId; this.quality = quality;
    const v = VILLAGES[villageId]; const hi = quality === 'high';
    this.renderer.shadowMap.enabled = hi; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; // v1.121 MAP FIX (rg) HOOK: soft shadows (were blocky)
    this.world = buildWorld(this.scene, v, quality); if (!this.player) this.time = 0.3;
    this.fx = createFx(this.scene); this.fx.setPixelScale(this.renderer.domElement.height || innerHeight);
    for (const d of NPCS) this.npcs.push(new NPC(this, d, hi));
    for (const [x, z] of (this.ow && this.ow.on ? DUMMY_OW : DUMMY_SPOTS)) this.enemies.push(new Enemy(this, { kind: 'dummy', home: new THREE.Vector3(x, 0, z) }));
    ROGUE_SPOTS.forEach((s, i) => this.spawnRogue(i));
    this.boss = new Enemy(this, { kind: 'boss', home: new THREE.Vector3(LOC.arena[0], 0, LOC.arena[1]), outline: hi }); this.enemies.push(this.boss);
    HERB_SPOTS.forEach(([x, z]) => this.herbs.push(this.makeHerb(x, z)));
    this.rin.buildSite(this.scene, hi); this.cel.buildSite(this.scene); this.sbt.buildSite(this.scene); // v1.116 Celestial Shrine + old sealing shrine
    if (this.exams) setTimeout(() => this.exams.spawnDuel(), 0);
    if (this.bounties) setTimeout(() => this.bounties.spawnTarget(), 0); // v1.116: an active named bounty respawns its target
    this.vx.sceneBuilt(villageId); // 1.2: village layout, kage, NPCs, shops, questlines
    this.ow.sceneBuilt(); // 1.2 open world around the hub
    this.bd.sceneBuilt(); // v1.120.12 academy / kage office / armory / hospital doors
    this.ck.sceneBuilt(); // v1.118 clan pack sites (Veilwatch Archive, Iron Dojo, the hidden scroll, the Chasm)
  }
  spawnRogue(i) { const s = ROGUE_SPOTS[i]; const e = new Enemy(this, { kind: 'rogue', home: new THREE.Vector3(s.at[0], 0, s.at[1]), level: s.lv, outline: this.quality === 'high' }); e.slot = i; this.enemies.push(e); return e; }
  makeHerb(x, z) {
    const g = new THREE.Group(); const y = groundAt(x, z); g.position.set(x, y, z);
    const m = toon(0x6dff8a, { emissive: 0x1a8a3a });
    for (let k = 0; k < 5; k++) { const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.5, 4), m); leaf.position.set(Math.cos(k * 1.26) * 0.12, 0.25, Math.sin(k * 1.26) * 0.12); leaf.rotation.set(Math.sin(k * 1.26) * 0.5, 0, -Math.cos(k * 1.26) * 0.5); g.add(leaf); }
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), basic(0xd8ffd8)); glow.position.y = 0.55; g.add(glow);
    this.scene.add(g); return { mesh: g, x, z, alive: true, respawn: 0 };
  }
  spawnPlayer(profile) {
    if (this.player) this.player.remove();
    this.player = new Player(this, profile, this.quality === 'high');
    this.ow.migrate(profile); // 1.2: old saves arrive safely in the Leaf
    const at = profile.pos || S.spawnFor(profile);
    this.player.pos.set(at.x, groundAt(at.x, at.z) + 0.1, at.z);
    this.player.yaw = at.yaw ?? Math.PI; this.cam.yaw = (at.yaw ?? Math.PI) + Math.PI; this.cam.first = true;
    this.time = profile.time ?? 0.32; this.powers.onSpawn(); if (this.sus) this.sus.onSpawn(); if (this.eq) this.eq.onSpawn(); this.rin.onSpawn(); this.cel.onSpawn(); this.cel.rebuildQuestThings(); if (this.fb.on()) this.fb.end(); if (this.fb.exit) this.fb.exitDone(); if (this.bounties) this.bounties.spawnTarget(); if (this.exams) this.exams.spawnDuel();
    this.vx.onPlayer(); this.ck.onSpawn(); bus.emit('playerReady', profile); loadJuice(this); // v1.120.10 lazy juice chunk (site/jx.js)
  }
  rebuild(quality) {
    const prof = this.player && this.player.profile; const snap = this.player && { hp: this.player.hp, chakra: this.player.chakra, stamina: this.player.stamina, cool: this.player.cool };
    if (prof) prof.pos = { x: this.player.pos.x, z: this.player.pos.z, yaw: this.player.yaw };
    this.buildScene(prof ? S.curVillage(prof) : this.villageId || 'leaf', quality);
    if (prof) { this.spawnPlayer(prof); Object.assign(this.player, snap); }
  }
  disposeScene() { if (this.mp) this.mp.clear(); if (this.ev) this.ev.clear(); if (this.sus) this.sus.end(true); if (this.ck) this.ck.clear();
    if (this.ow) this.ow.dispose(); if (this.world) this.world.dispose();
    for (const e of this.enemies) e.remove(); for (const n of this.npcs) n.remove(); if (this.player) this.player.remove();
    for (const h of this.herbs) this.scene.remove(h.mesh); for (const p of this.projectiles) if (p.mesh) this.scene.remove(p.mesh);
    this.enemies = []; this.npcs = []; this.herbs = []; this.projectiles = []; this.respawns = []; this.player = null;
    while (this.scene.children.length) this.scene.remove(this.scene.children[0]);
  }
  fightersOf(team) { if (team === 'player') return this.player && !this.player.dead ? [this.player] : []; return this.enemies; }
  nearestEnemy(pos, range, dir = null, cos = -2) {
    let best = null, bd = range;
    for (const e of this.enemies) {
      if (e.dead) continue; const dx = e.pos.x - pos.x, dz = e.pos.z - pos.z, d = Math.hypot(dx, dz);
      if (d > bd) continue; if (dir && d > 0.01 && (dx * dir.x + dz * dir.z) / d < cos) continue;
      if (e.isDummy && d > 6) continue; if (e.veiled && !e.rinSeen) continue;
      best = e; bd = d;
    }
    return best;
  }
  shake(a) { const k = window.SL && window.SL.settings ? window.SL.settings.camShake ?? 1 : 1; if (k > 0) this.cam.shake(a * k); }
  bossIntro(boss) {
    if (this.bossEngaged) return; this.bossEngaged = true; boss.introT = 2.6; sfx.boss();
    bus.emit('bossIntro', { name: 'Kurogane', title: 'Rogue Jonin · The Severed Blade' });
  }
  onDummyHit() { bus.emit('dummyHit'); S.addXp(this.profile, 1, 'training'); S.onTrain(this.profile); if (this.exams) this.exams.onTrain(this.profile); }
  onEnemyKilled(e) {
    const p = this.profile; if (!p) return;
    if (this.progress && !e.isDummy) { try { this.progress.onKill(e); } catch (er) { console.warn('progress onKill', er); } } // v1.116 clan / eye / beast / element progression; kill-count fix: a side-progress error can never block mission credit, loot or respawns again
    if (this.ck.onKill(e)) return; // v1.118 clan pack bosses, quest foes and Body Mastery
    if (this.eq && this.eq.onKill(e)) return; if (this.sbt && this.sbt.onKill(e)) return; if (e.sbBeast) return;
    if (this.vx.onKill(e)) return; // 1.2 village foes, elites and kage spars
    if (this.cel && this.cel.onKill(e)) return; // v1.116 Ryukami shrine foes (and Divine Judgment kills for the Trial of Light)
    if (e.rinKind) { this.rin.onKilled(e); return; }
    if (this.bounties) this.bounties.onKill(p, e); // v1.116 bounties
    if (this.exams) this.exams.onKill(p, e); // v1.116 rank exams
    if (e.examDuel) { S.addXp(p, 40, 'battle'); return; }
    if (e.tourney) { if (this.tourney) this.tourney.onKill(e); S.addXp(p, 60, 'battle'); return; } // v1.116 tournament shadow
    if (e.isBoss) {
      this.bossEngaged = false; bus.emit('bossDefeated');
      S.addXp(p, 320, 'boss'); p.ryo += 200; bus.emit('ryo');
      if (!p.inventory.g3_jade && !p.equipment.head) { S.addItem(p, 'g3_jade'); bus.emit('toast', { text: 'Loot: Jade Knot Headband', kind: 'loot' }); }
      bus.emit('toast', { text: '+200 ryo', kind: 'loot' });
      S.addItem(p, 'beastfang', 1); S.addItem(p, 'chakraore', 1); bus.emit('toast', { text: 'Loot: Boss Fang + Chakra Ore', kind: 'loot' }); // v1.116 crafting
      S.onKill(p, 'boss'); if (!e.adminSpawn) this.respawns.push({ kind: 'boss', t: 60 }); /* C11 (Trae 9:58 "make the npc respawn faster"): 180 -> 60 s */
    } else {
      const xp = 22 + e.level * 8; const ryo = 10 + Math.floor(Math.random() * 16);
      S.addXp(p, xp, 'battle'); p.ryo += ryo; bus.emit('ryo'); bus.emit('toast', { text: `+${ryo} ryo`, kind: 'loot', quiet: true });
      if (Math.random() < 0.45) { const n = 1 + (e.level > 8 ? 1 : 0); S.addItem(p, 'scrap', n); bus.emit('toast', { text: `Loot: ${n} Rogue Steel Scrap`, kind: 'loot', quiet: true }); } // v1.116 crafting
      if (Math.random() < 0.3) { S.addItem(p, 'healpill'); bus.emit('toast', { text: 'Loot: Healing Pill', kind: 'loot' }); }
      else if (Math.random() < 0.35) { S.addItem(p, 'shuriken', 3); bus.emit('toast', { text: 'Loot: 3 Shuriken', kind: 'loot' }); }
      S.onKill(p, 'rogue'); if (!e.adminSpawn && e.slot !== undefined) this.respawns.push({ kind: 'rogue', slot: e.slot, t: 14 }); /* C11: 40 -> 14 s */
    }
    sfx.coin();
  }
  // nearest interactable within reach
  interactTarget() {
    const pl = this.player; if (!pl || pl.dead) return null;
    let best = null, bd = 99;
    for (const n of this.npcs) { const d = pl.distTo(n); if (d < 3 && d < bd) { bd = d; best = { type: n.def.role === 'shop' ? 'shop' : n.def.role === 'missions' ? 'missions' : 'npc', npc: n, label: n.def.role === 'shop' ? `Shop with ${n.def.name}` : n.def.role === 'missions' ? `Missions with ${n.def.name}` : `Talk to ${n.def.name}` }; } }
    const bdist = Math.hypot(pl.pos.x - LOC.board[0], pl.pos.z - LOC.board[1]); if (bdist < 3.5 && bdist < bd) { bd = bdist; best = { type: 'missions', label: 'Read the Mission Board' }; }
    for (const h of this.herbs) if (h.alive) { const d = Math.hypot(pl.pos.x - h.x, pl.pos.z - h.z); if (d < 2.4 && d < bd) { bd = d; best = { type: 'herb', herb: h, label: 'Pick Moonleaf Herb' }; } }
    const r = this.rin.interactTarget(pl, best ? bd : 99); if (r) best = r;
    const c = this.cel.interactTarget(pl, best ? bd : 99); if (c) best = c; const sb = this.sbt.interactTarget(pl, best ? bd : 99); if (sb) best = sb;
    const vx = this.vx.interactTarget(pl, best ? bd : 99); if (vx) best = vx;
    const bdt = this.bd.interactTarget(pl, best ? bd : 99); if (bdt) best = bdt; // v1.120.12 building doors
    const ce = this.ev.interactTarget(pl, best ? bd : 99); if (ce) best = ce; // v1.117 event crates
    const ck = this.ck.interactTarget(pl, best ? bd : 99); if (ck) best = ck; // v1.118 clan pack
    return best;
  }
  interact() {
    const t = this.interactTarget(); if (!t) return null; const p = this.profile;
    if (t.type === 'herb') { t.herb.alive = false; t.herb.mesh.visible = false; t.herb.respawn = 60; S.onCollect(p, 'herb'); if (this.exams) this.exams.onCollect(p, 'herb'); sfx.pickup(); bus.emit('toast', { text: `Moonleaf Herb (${S.invCount(p, 'herb')})`, kind: 'loot' }); this.fx.chakra(t.herb.mesh.position, 0x8aff8a); return t; }
    if (t.type === 'rinrecord' || t.type === 'rinaltar') return this.rin.interact(t);
    if (t.type === 'celaltar') return this.cel.interact(t);
    if (t.type === 'sbstone' || t.type === 'sbseal') return this.sbt.interact(t);
    if (t.vx) return this.vx.interact(t);
    if (t.bd) return this.bd.interact(t);
    if (t.ev) return this.ev.interact(t);
    if (t.ck) return this.ck.interact(t);
    if (t.npc && this.eq && this.eq.talk(t.npc)) return { type: 'eq' }; // quest talk: toasts only, no dialog
    if (t.npc) { S.onTalk(p, t.npc.def.id); if (this.exams) this.exams.onTalk(p, t.npc.def.id); this.vx.onTalk(t.npc); }
    return t;
  }
  update(dt, inp) {
    if (!inWorld()) return; // v1.120.24g world isolation
    if (this.hitstop > 0) { this.hitstop -= dt; dt *= 0.08; }
    const frozen = this.profile && this.profile.world && this.profile.world.frozen;
    if (!frozen) this.time = (this.time + dt / 480) % 1; if (this.profile) { this.profile.time = this.time; this.profile.playSeconds += dt; }
    const pl = this.player;
    if (pl) {
      this.cam.look(inp.look.x, inp.look.y, inp.sens, inp.invertY); if (inp.zoom) this.cam.zoom(inp.zoom);
      pl.update(dt, inp, this.cam.yaw); this.powers.update(dt); this.rin.update(dt); this.progress.update(dt); if (this.tourney) this.tourney.update(dt); this.cel.update(dt); this.fb.update(dt); this.sbt.update(dt); this.w2.update(dt); this.vx.update(dt); this.bd.update(dt); this.sus.update(dt); this.ck.update(dt); if (this.eq) this.eq.update(dt);
      if (pl.dead) { this.downT += dt; if (this.downT > 2.6) this.respawnPlayer(); }
    }
    const edt = dt * this.powers.enemyScale; // Sharingan slow-motion window slows the world, not you
    for (const e of this.enemies) { e.update(edt); }
    for (let i = this.enemies.length - 1; i >= 0; i--) { const e = this.enemies[i]; if (e.dead && e.deadT > 3) { e.remove(); this.enemies.splice(i, 1); } }
    for (const n of this.npcs) n.update(dt);
    for (let i = this.respawns.length - 1; i >= 0; i--) {
      const r = this.respawns[i]; r.t -= dt; if (r.t > 0) continue;
      if (r.kind === 'rogue') { const s = ROGUE_SPOTS[r.slot]; if (pl && Math.hypot(pl.pos.x - s.at[0], pl.pos.z - s.at[1]) < 28) { r.t = 5; continue; } this.spawnRogue(r.slot); }
      else { if (pl && Math.hypot(pl.pos.x - LOC.arena[0], pl.pos.z - LOC.arena[1]) < 40) { r.t = 5; continue; } this.boss = new Enemy(this, { kind: 'boss', home: new THREE.Vector3(LOC.arena[0], 0, LOC.arena[1]), outline: this.quality === 'high' }); this.enemies.push(this.boss); }
      this.respawns.splice(i, 1);
    }
    for (const h of this.herbs) {
      if (!h.alive) { h.respawn -= dt; if (h.respawn <= 0) { h.alive = true; h.mesh.visible = true; } continue; }
      h.mesh.children[5].position.y = 0.55 + Math.sin(performance.now() / 300 + h.x) * 0.08; if (Math.random() < 0.08) this.fx.sparkle(h.mesh.position);
    }
    if (this.bossEngaged && (!this.boss || this.boss.dead || !this.boss.aggro)) { this.bossEngaged = false; bus.emit('bossDisengage'); }
    updateProjectiles(this, edt);
    this.fx.update(dt);
    if (this.juice) this.juice.update(dt); // v1.120.10 juice layer (swings, dashes, pooled flashes)
    // NPC quest markers
    if (this.profile) for (const n of this.npcs) if (n.marker) n.marker.visible = n.vxMark !== undefined ? n.vxMark : (n.def.id === 'hoshi' && !!this.profile.missions.active.errand) || n.def.role === 'missions' || n.def.role === 'shop';
    const focus = pl ? pl.pos : this.menuFocus();
    if (pl) this.cam.update(dt, pl.pos);
    // distance culling: far characters are hidden and not animated (big draw-call saving on phones)
    const cull = Math.min(this.drawDistance, this.charCull || (this.quality === 'high' ? 110 : 75)) ** 2; const cp = this.camera.position, pv = this.perfVis; // v1.120.9: perf tiers shorten it; Medium/Low also skip characters outside the view
    for (let L = 0; L < 2; L++) for (const f of L ? this.npcs : this.enemies) { const dx = f.pos.x - cp.x, dz = f.pos.z - cp.z; const vis = dx * dx + dz * dz < cull && (!pv || f === this.boss || f.aggro || pv(f.pos)); f.model.root.visible = vis; if (vis) f.syncModel(dt); }
    this.rin.postCull();
    for (const hb of this.herbs) if (hb.alive) { const dx = hb.x - cp.x, dz = hb.z - cp.z; hb.mesh.visible = dx * dx + dz * dz < cull; }
    if (pl) { pl.syncModel(dt); this.sus.post(dt); }
    try { this.mp.update(dt); } catch (e) {}
    try { this.ev.update(dt); } catch (e) {}
    try { g3Tick(this, dt); } catch (e) {} // v1.120.14 3D gear
    try { gkTick(this, dt); } catch (e) { if (!this._gkErr) { this._gkErr = 1; console.warn('goku tick', e); } window.__gkErr = window.__gkErr || ('tick: ' + (e && e.message)); } // v1.120.23 Goku Clan (v1.120.23c: no longer silent)
    try { this.smash.update(dt); } catch (e) { if (!this._smErr) { this._smErr = 1; console.warn('smash', e); } } // v1.118.3: Full Beast house smashing (game/smash.js)
    if (pl && this.fb && (this.fb.on() || this.fb.exit)) this.fb.post(dt); // v1.117.x the shinobi floats in the full beast's crown crystal
    else if (pl && pl.invulnT > 0 && pl.state !== 'dodge') pl.model.root.visible = Math.floor(performance.now() / 60) % 2 === 0 || pl.invulnT > 0.9; else if (pl) pl.model.root.visible = true;
    const w = this.world.update(this.time, (this._wf || (this._wf = new THREE.Vector3())).copy(this.camera.position).setY(0).lerp(focus, 0.5), dt, this.drawDistance); this.night = w.night;
    this.weather.update(dt);
    this.camera.far = this.drawDistance + 60; this.camera.updateProjectionMatrix();
    this.ow.update(dt); // 1.2 open world: chunks, view distance, regions, waypoint
  }
  menuFocus() { return (this._mf || (this._mf = new THREE.Vector3())).set(0, 0, 0); }
  updateMenu(dt) { // slow cinematic orbit for the main menu backdrop
    this.time = (this.time + dt / 200) % 1; const a = performance.now() / 14000;
    this.camera.position.set(Math.sin(a) * 34, 14, Math.cos(a) * 34); this.camera.lookAt(0, 3, 0);
    for (const n of this.npcs) { n.update(dt); n.syncModel(dt); }
    for (const e of this.enemies) { e.model.root.visible = e.isDummy; if (e.isDummy) e.syncModel(dt); }
    this.fx.update(dt);
    this.world.update(this.time, this.menuFocus(), dt, this.drawDistance); this.camera.far = this.drawDistance + 60; this.camera.updateProjectionMatrix(); this.ow.update(dt);
  }
  respawnPlayer() {
    if (this.fb && this.fb.on()) this.fb.end();
    if (this.tourney) this.tourney.onPlayerDown(); // v1.116: losing a tournament duel reports the loss
    const p = this.profile; const sp = this.bd.respawnAt(p, this.player && this.player.pos) || S.spawnFor(p); this.downT = 0; if (sp.vid && p.at !== sp.vid) { p.at = sp.vid; this.villageId = sp.vid; if (this.ow) this.ow.vid = sp.vid; } // v1.120.12: wake at the hospital
    const lost = Math.floor(p.ryo * 0.1); p.ryo -= lost; bus.emit('ryo');
    const pl = this.player; pl.dead = false; pl.setState('idle'); pl.model.body.rotation.set(0, 0, 0); pl.model.body.position.set(0, 0, 0);
    pl.hp = pl.maxHp; pl.chakra = pl.maxChakra; pl.stamina = pl.maxStamina; pl.pos.set(sp.x, groundAt(sp.x, sp.z) + 0.2, sp.z); pl.knock.set(0, 0, 0);
    for (const e of this.enemies) { e.aggro = false; if (!e.isDummy) e.hp = e.maxHp; } this.bossEngaged = false;
    bus.emit('playerRespawn', { lost });
  }
  render() { this.renderer.render(this.scene, this.camera); }
  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); if (this.fx) this.fx.setPixelScale(h); }
}

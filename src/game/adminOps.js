import { ensureExams } from '../core/exams.js';
import * as W2 from '../core/w2.js';
// Owner (admin) operations. Every function changes the real profile / game and saves. Used by the admin panel UI and the console.
import * as THREE from 'three';
import { CLANS, VILLAGES, JUTSU, ITEMS, NPCS, RANKS, DOJUTSU, BEASTS, ELEMENTS, BASE_JUTSU, SPECIAL } from '../core/data.js';
import * as S from '../core/state.js';
import { LOC, groundAt, WORLD, OW } from '../core/terrain.js';
import { Enemy } from './enemies.js';
import { NPC } from './npcs.js';
import { bus } from '../core/events.js';
import { createRinOps } from './adminRin.js';
import { RIN_LOC } from '../core/rinData.js';
import * as PG from '../core/progress.js';
import * as CQ from '../core/celQuest.js';
import { CEL_QUEST } from '../core/celData.js';
const fr = (p, k) => { const f = p.elFree = p.elFree || []; if (!f.includes(k) && (JUTSU[k] || {}).type === 'Ninjutsu') f.push(k); }; // v1.120.24k owner grants ignore the element lock

export const SPOTS = {
  village: { name: 'Village plaza', at: null }, training: { name: 'Training ground', at: [LOC.training[0], LOC.training[1] + 4] },
  tower: { name: 'Leader\'s tower', at: [LOC.tower[0], LOC.tower[1] - 5] }, gate: { name: 'North gate', at: LOC.gateN },
  forest: { name: 'Deep forest', at: LOC.forest }, campa: { name: 'Rogue camp (west)', at: [LOC.campA[0] + 6, LOC.campA[1] + 8] },
  campb: { name: 'Rogue camp (east)', at: [LOC.campB[0] - 6, LOC.campB[1] + 8] }, shrine: { name: 'Sealing shrine (boss arena)', at: [LOC.arena[0], LOC.arena[1] + 14] },
  bridge: { name: 'River bridge', at: LOC.bridge },
  rintemple: { name: 'Rin Temple (hidden)', at: [RIN_LOC.temple[0], RIN_LOC.temple[1] + 16] }, rintower: { name: 'Old Rin watchtower', at: [RIN_LOC.tower[0] - 4, RIN_LOC.tower[1] + 5] },
};
const STAT_KEYS = { str: 'str', strength: 'str', chk: 'chk', chakra: 'chk', agi: 'agi', agility: 'agi', speed: 'agi', vit: 'vit', vitality: 'vit' };
const OVER_KEYS = { hp: 'maxHp', maxhp: 'maxHp', health: 'maxHp', maxchakra: 'maxChakra', stamina: 'maxStamina', maxstamina: 'maxStamina', hpregen: 'hpRegen', chakraregen: 'chakraRegen', staminaregen: 'staminaRegen' };
const num = (v) => { const n = Number(v); if (!isFinite(n)) throw new Error('Not a number: ' + v); return n; };
const find = (reg, q) => { if (!q) return null; if (reg[q]) return q; q = String(q).toLowerCase().replace(/[\s_-]/g, ''); if (reg[q]) return q; for (const [k, v] of Object.entries(reg)) if (k.toLowerCase() === q || (v.name && v.name.toLowerCase().replace(/[\s_'-]/g, '') === q)) return k; for (const [k, v] of Object.entries(reg)) if (v.name && v.name.toLowerCase().replace(/[\s_'-]/g, '').includes(q)) return k; return null; };

export function createAdminOps(app) {
  const G = () => app.game, P = () => app.profile, PL = () => app.game.player;
  const need = () => { if (!P() || !PL()) throw new Error('Start or continue a game first'); };
  let saveT = 0;
  const ops = {
    save(now) { clearTimeout(saveT); if (now) return app.saveNow(false); saveT = setTimeout(() => app.saveNow(false), 250); return true; },
    refresh(fill = true) { S.clampStats(P()); if (PL()) PL().refreshStats(fill); bus.emit('stats'); bus.emit('inventory'); bus.emit('ryo'); ops.save(); },
    // ---- stats ----
    setLevel(n) { need(); const p = P(); const old = S.rankFor(p.level); p.level = Math.max(1, Math.round(num(n))); p.xp = 0; const ex = ensureExams(p); const ri = RANKS.findIndex(r => r.name === S.rankFor(p.level)); if (ri > ex.passed) ex.passed = ri; ops.refresh(); const nr = S.rankFor(p.level); if (nr !== old && !p.rankOverride) bus.emit('rankup', { rank: nr }); return `Level set to ${p.level}` + (num(n) > p.level ? ` (cap ${S.STAT_CAPS.level})` : ''); },
    setXp(n) { need(); const p = P(); p.xp = Math.max(0, Math.round(num(n))); S.addXp(p, 0, 'admin'); ops.refresh(false); return `XP set (level ${p.level}, ${p.xp} XP)`; },
    addXp(n) { need(); S.addXp(P(), Math.round(num(n)), 'admin'); ops.refresh(false); return `+${n} XP`; },
    setAttr(k, v) { need(); const a = STAT_KEYS[String(k).toLowerCase()]; if (!a) throw new Error('Unknown attribute ' + k); P().attrs[a] = Math.round(num(v)); ops.refresh(); return `${a.toUpperCase()} = ${P().attrs[a]}` + (num(v) > P().attrs[a] ? ` (cap ${S.STAT_CAPS.attr})` : ''); },
    setPoints(v) { need(); P().points = Math.max(0, Math.round(num(v))); ops.refresh(false); return `Attribute points = ${P().points}`; },
    setRyo(v) { need(); P().ryo = Math.max(0, Math.round(num(v))); ops.refresh(false); return `Ryo = ${P().ryo}` + (num(v) > P().ryo ? ` (cap ${S.STAT_CAPS.ryo})` : ''); },
    setOverride(k, v) { need(); const key = OVER_KEYS[String(k).toLowerCase()] || k; if (!['maxHp', 'maxChakra', 'maxStamina', 'hpRegen', 'chakraRegen', 'staminaRegen'].includes(key)) throw new Error('Unknown stat ' + k);
      if (v === null || v === '' || v === undefined) delete P().over[key]; else P().over[key] = num(v); ops.refresh(); return `${key} = ${v === null || v === '' ? 'normal' : P().over[key]}`; },
    setStat(k, v) {
      const kk = String(k || '').toLowerCase();
      if (STAT_KEYS[kk]) return ops.setAttr(kk, v); if (OVER_KEYS[kk]) return ops.setOverride(kk, v);
      if (kk === 'level' || kk === 'lvl') return ops.setLevel(v); if (kk === 'xp') return ops.setXp(v); if (kk === 'ryo' || kk === 'money') return ops.setRyo(v);
      if (kk === 'points' || kk === 'ap') return ops.setPoints(v); if (kk === 'sync') return ops.setSync(v);
      throw new Error('Unknown stat "' + k + '". Try: str chk agi vit hp chakra stamina hpregen chakraregen staminaregen level xp ryo points sync');
    },
    setChakra(v) { need(); ops.setOverride('maxChakra', v); PL().chakra = PL().maxChakra; return `Max chakra = ${PL().maxChakra} (filled)`; },
    caps() { return Object.entries(S.STAT_CAPS).map(([k, v]) => `${k} ${v}`).join(' · '); },
    // ---- character ----
    setName(n) { need(); n = String(n || '').trim().slice(0, 20); if (!n) throw new Error('Name is empty'); P().name = n; PL().name = n; ops.save(); return `Name = ${n}`; },
    setTitle(t) { need(); P().title = String(t || '').trim().slice(0, 32); ops.save(); return P().title ? `Title = ${P().title}` : 'Title cleared'; },
    setRank(r) { need(); if (!r) { P().rankOverride = null; ops.save(); return 'Rank follows level again'; } const k = RANKS.find(x => x.name.toLowerCase().replace(/[\s-]/g, '') === String(r).toLowerCase().replace(/[\s-]/g, '')); if (!k) throw new Error('Unknown rank ' + r); P().rankOverride = k.name; ops.save(); bus.emit('rankup', { rank: k.name }); return `Rank = ${k.name}`; },
    setClan(c) { need(); const id = find(CLANS, c); if (!id) throw new Error('Unknown clan ' + c); const p = P(); const oldSig = CLANS[p.clan].signature; p.clan = id; if (id === 'celestial') p.celAnn = true; // owner grants are not announced
      const i = p.jutsuSlots.indexOf(oldSig); if (i >= 0) p.jutsuSlots[i] = CLANS[id].signature; ops.refresh(); return `Clan = ${CLANS[id].name} (signature ${JUTSU[CLANS[id].signature].name})`; },
    setVillage(v) { need(); const id = find(VILLAGES, v); if (!id) throw new Error('Unknown village ' + v); const p = P(); p.village = id; p.at = id; p.pos = null; ops.respawnModel(true); ops.save(true); return `Village = ${VILLAGES[id].full}`; },
    travel(v) { need(); const id = find(VILLAGES, v) || find(VILLAGES, String(v || '').replace(/^hidden/i, '')); if (!id) throw new Error('Unknown village ' + v + '. Villages: ' + Object.keys(VILLAGES).join(', ')); const p = P(); p.at = id; p.pos = null; ops.respawnModel(true); ops.save(true); bus.emit('toast', { text: `Arrived in the ${VILLAGES[id].full}`, kind: 'good' }); return `Teleported to the ${VILLAGES[id].full}` + (id === p.village ? ' (home)' : ` (home stays ${VILLAGES[p.village].name})`); },
    setLook(key, val) { need(); P().appearance[key] = val; ops.respawnModel(false); ops.save(); return `${key} = ${val}`; },
    respawnModel(rebuildWorld) {
      const g = G(), pl = PL(), p = P(); const keep = { hp: pl.hp, chakra: pl.chakra, stamina: pl.stamina, cool: pl.cool };
      if (!rebuildWorld) p.pos = { x: pl.pos.x, z: pl.pos.z, yaw: pl.yaw };
      if (rebuildWorld) app.startGame(p); else g.spawnPlayer(p);
      Object.assign(g.player, keep); g.player.refreshStats(false);
    },
    // ---- jutsu ----
    unlockJutsu(id, on = true) { need(); const p = P(); const k = find(JUTSU, id); if (!k) throw new Error('Unknown jutsu ' + id);
      if (on) { fr(p, k); if (!p.unlocked.includes(k)) p.unlocked.push(k); } else { p.unlocked = p.unlocked.filter(x => x !== k); const i = p.jutsuSlots.indexOf(k); if (i >= 0 && !S.knownJutsu(p).includes(k)) p.jutsuSlots[i] = BASE_JUTSU[Math.min(i, 2)]; }
      ops.save(); bus.emit('stats'); return `${JUTSU[k].name} ${on ? 'unlocked' : 'removed'}`; },
    unlockAllJutsu() { need(); for (const k of Object.keys(JUTSU)) if (!JUTSU[k].custom) { fr(P(), k); if (!P().unlocked.includes(k)) P().unlocked.push(k); } ops.save(); return `All ${Object.keys(JUTSU).length} jutsu unlocked`; },
    setJutsuMod(id, field, v) { need(); const p = P(); if (!JUTSU[id]) throw new Error('Unknown jutsu'); p.jmods[id] = p.jmods[id] || {};
      if (v === '' || v === null) delete p.jmods[id][field]; else p.jmods[id][field] = Math.max(field === 'damage' ? 0 : 0, num(v)); ops.save(); return `${JUTSU[id].name} ${field} = ${v === '' || v === null ? 'default' : p.jmods[id][field]}`; },
    assignSlot(slot, id) { need(); const p = P(); const k = find(JUTSU, id); if (!k) throw new Error('Unknown jutsu ' + id); slot = Math.round(num(slot)) - 1; if (slot < 0 || slot > 3) throw new Error('Slot must be 1-4');
      fr(p, k); if (!S.knownJutsu(p).includes(k)) p.unlocked.push(k); const other = p.jutsuSlots.indexOf(k); if (other >= 0 && other !== slot) p.jutsuSlots[other] = p.jutsuSlots[slot]; p.jutsuSlots[slot] = k; ops.save(); return `${JUTSU[k].name} → slot ${slot + 1}`; },
    createCustom({ name, element = 'fire', color, damage = 60, cost = 30, cooldown = 6, shape = 'projectile', icon }) {
      need(); const p = P(); name = String(name || '').trim().slice(0, 24); if (!name) throw new Error('Give the jutsu a name');
      if (!['projectile', 'aoe', 'dash'].includes(shape)) throw new Error('Shape must be projectile, aoe or dash');
      const c = { id: 'custom_' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), name, element: ELEMENTS[element] ? element : 'fire', color: color || (ELEMENTS[element] || ELEMENTS.fire).color,
        damage: Math.min(S.STAT_CAPS.jutsuDamage, Math.max(0, num(damage))), cost: Math.max(0, num(cost)), cooldown: Math.max(0, num(cooldown)), shape, icon: icon || ({ projectile: '☄', aoe: '💥', dash: '⚡' })[shape] };
      p.customJutsu.push(c); S.registerCustomJutsu(c); ops.save(); return c;
    },
    deleteCustom(id) { need(); const p = P(); p.customJutsu = p.customJutsu.filter(c => c.id !== id); const i = p.jutsuSlots.indexOf(id); if (i >= 0) p.jutsuSlots[i] = BASE_JUTSU[Math.min(i, 2)]; delete JUTSU[id]; ops.save(); return 'Custom jutsu deleted'; },
    // ---- items ----
    giveItem(id, n = 1) { need(); const k = find(ITEMS, id); if (!k) throw new Error('Unknown item ' + id); const before = P().inventory[k] || 0; S.addItem(P(), k, Math.max(1, Math.round(num(n)))); ops.save(); const got = (P().inventory[k] || 0) - before; return `+${got} ${ITEMS[k].name}` + (got < n ? ` (stack cap ${S.STAT_CAPS.itemStack})` : ''); },
    equip(id) { need(); const p = P(); if (!p.inventory[id]) S.addItem(p, id, 1); S.equip(p, id); PL().refreshStats(false); ops.save(); return `${ITEMS[id].name} ${Object.values(p.equipment).includes(id) ? 'equipped' : 'unequipped'}`; },
    clearInventory() { need(); const p = P(); p.inventory = {}; p.equipment = { weapon: null, armor: null, feet: null, head: null }; ops.refresh(false); return 'Inventory cleared'; },
    // ---- bloodlines / powers ----
    setEye(id, stage) { need(); const k = find(DOJUTSU, id); if (!k) throw new Error('Unknown dojutsu ' + id); const d = DOJUTSU[k]; if (d.wave !== 1) throw new Error(`${d.name} is wave 2 — not playable yet`);
      const p = P(); stage = Math.max(0, Math.min(d.maxStage || 1, Math.round(num(stage)))); if (stage) p.powers.eyes[k] = stage; else delete p.powers.eyes[k];
      let msg = stage ? `${d.name}${d.maxStage > 1 ? ' · ' + (d.stageNames || [])[stage - 1] : ''} granted` : `${d.name} removed`;
      if (stage && d.grants) msg += ops.grantJutsu(d.grants);
      ops.refresh(false); return msg; },
    grantJutsu(ids) { const p = P(); const names = []; for (const j of ids) { fr(p, j); if (!p.unlocked.includes(j)) p.unlocked.push(j); names.push(JUTSU[j].name); }
      const first = ids[0]; if (first && !p.jutsuSlots.includes(first)) p.jutsuSlots[3] = first; return ` · unlocked ${names.join(' + ')}${first ? ` (${JUTSU[first].name} is on slot ${p.jutsuSlots.indexOf(first) + 1})` : ''}`; },
    sealBeast(id) { need(); const p = P(); if (!id) { const was = p.powers.beast; p.powers.beast = null; p.powers.sync = 0; G().powers.cloak = false; ops.save(); return was ? `${BEASTS[was].name} unsealed` : 'No beast was sealed'; }
      const k = find(BEASTS, id) || ({ nine: 'ninetails', kurama: 'ninetails', fox: 'ninetails', '9': 'ninetails', one: 'onetail', shukaku: 'onetail', sand: 'onetail', '1': 'onetail' })[String(id).toLowerCase()];
      if (!k) throw new Error('Unknown tailed beast ' + id); if (BEASTS[k].wave !== 1) throw new Error(`${BEASTS[k].name} is wave 2 — not playable yet`);
      p.powers.beast = k; p.powers.sync = Math.max(p.powers.sync, 50); G().powers.cloak = false; const m = ops.grantJutsu(['beastbomb']); ops.save(); return `${BEASTS[k].name} sealed — you are a jinchuriki (sync 50)${m}`; },
    setSync(v) { need(); P().powers.sync = Math.max(0, Math.min(100, num(v))); ops.save(); return `Beast sync = ${Math.round(P().powers.sync)}`; },
    cloak(on) { need(); const pw = G().powers; if (!!on === pw.cloak) return pw.cloak ? 'Cloak already active' : 'Cloak already off'; if (on && P().powers.sync < 20) P().powers.sync = 20; pw.action('beast'); return pw.cloak ? 'Partial cloak active' : 'Cloak released'; },
    w2Grant(id, on = true) { need(); if (!W2.W2[id]) throw new Error('Unknown power ' + id); W2.grantW2(P(), id, !!on, true); ops.save(); return `${SPECIAL[id].name} ${on ? 'granted' : 'removed'}`; },
    grantSage(on = true) { need(); P().powers.sage = !!on; if (!on) G().powers.sageT = 0; ops.save(); return on ? 'Sage Mode learned (press V / Sage button)' : 'Sage Mode removed'; },
    activateSage() { need(); if (!P().powers.sage) ops.grantSage(true); const pw = G().powers; pw.sageCd = 0; if (pw.sageT <= 0) pw.action('sage'); return 'Sage Mode active (30s)'; },
    grantGates(on = true) { need(); P().powers.gates = !!on; if (!on) G().powers.setGate(0); ops.save(); return on ? 'Eight Gates learned (press B / Gates button)' : 'Eight Gates removed'; },
    setGate(n) { need(); if (!P().powers.gates) ops.grantGates(true); G().powers.setGate(num(n)); return `Gate ${G().powers.gate} open`; },
    godmode(on) { need(); const p = P(); p.godmode = on === undefined ? !p.godmode : !!on; ops.save(); return `God mode ${p.godmode ? 'ON — no damage, infinite chakra & stamina' : 'OFF'}`; },
    // ---- world ----
    setTime(t) { need(); G().time = ((num(t) % 1) + 1) % 1; P().time = G().time; ops.save(); const h = Math.floor(G().time * 24), m = Math.floor((G().time * 24 % 1) * 60); return `Time = ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; },
    freeze(on) { need(); P().world.frozen = on === undefined ? !P().world.frozen : !!on; ops.save(); return `Time ${P().world.frozen ? 'frozen' : 'flowing'}`; },
    rain(on) { need(); P().world.rain = on === undefined ? !P().world.rain : !!on; ops.save(); return `Rain ${P().world.rain ? 'on' : 'off'}`; },
    fog(on) { need(); P().world.fog = on === undefined ? !P().world.fog : !!on; ops.save(); return `Fog ${P().world.fog ? 'on' : 'off'}`; },
    teleport(a, b) {
      need(); let x, z, label;
      if (typeof a === 'object' && a) { x = a.x; z = a.z; label = `${Math.round(x)}, ${Math.round(z)}`; }
      else if (b !== undefined && b !== '' && isFinite(Number(a)) && isFinite(Number(b))) { x = Number(a); z = Number(b); label = `${x}, ${z}`; }
      else { const k = find(SPOTS, a); if (!k) throw new Error('Unknown place "' + a + '". Places: ' + Object.keys(SPOTS).join(', ')); const s = SPOTS[k]; const sp0 = S.spawnFor(P()); const at = s.at || [sp0.x, sp0.z]; x = at[0]; z = at[1]; label = s.name; }
      const L = (OW.on ? 2400 : WORLD) - 6; x = Math.max(-L, Math.min(L, x)); z = Math.max(-L, Math.min(L, z));
      const pl = PL(); pl.pos.set(x, groundAt(x, z) + 0.3, z); pl.vy = 0; pl.knock.set(0, 0, 0); pl.dead = false;
      G().fx.smoke(new THREE.Vector3(x, pl.pos.y + 1, z), 18); ops.save(); return `Teleported to ${label}`;
    },
    spawn(kind = 'rogue', level = 3) {
      need(); const g = G(), pl = PL(); kind = String(kind).toLowerCase(); if (!['rogue', 'dummy', 'boss'].includes(kind)) throw new Error('Spawn rogue, dummy or boss');
      const f = pl.forward(); const a = Math.random() * 0.8 - 0.4; const x = pl.pos.x + (f.x * Math.cos(a) - f.z * Math.sin(a)) * 6, z = pl.pos.z + (f.z * Math.cos(a) + f.x * Math.sin(a)) * 6;
      const e = new Enemy(g, { kind, home: new THREE.Vector3(x, 0, z), level: Math.max(1, Math.round(num(level))), outline: g.quality === 'high' }); e.adminSpawn = true; e.yaw = Math.atan2(pl.pos.x - x, pl.pos.z - z);
      g.enemies.push(e); if (kind === 'boss') { g.boss = e; g.bossEngaged = false; } g.fx.smoke(new THREE.Vector3(x, e.pos.y + 1, z), 20);
      return `Spawned ${kind === 'boss' ? 'Kurogane (boss)' : kind === 'dummy' ? 'a training dummy' : 'a level ' + e.level + ' rogue'} in front of you`;
    },
    spawnNpc(id) {
      need(); const g = G(), pl = PL(); const def = NPCS.find(n => n.id === String(id).toLowerCase() || n.name.toLowerCase().includes(String(id).toLowerCase()));
      if (!def) throw new Error('Unknown NPC. NPCs: ' + NPCS.map(n => n.id).join(', '));
      const f = pl.forward(); const n = new NPC(g, { ...def, at: [pl.pos.x + f.x * 3, pl.pos.z + f.z * 3], role: def.role === 'wander' ? 'elder' : def.role }, g.quality === 'high'); g.npcs.push(n);
      return `${def.name} appears beside you`;
    },
    killAll() { need(); let n = 0; for (const e of [...G().enemies]) if (!e.dead && !e.isDummy) { e.hp = 0; e.burn = null; e.onDeath({}); n++; } return `Defeated ${n} enemies`; },
    unlockAll() {
      need(); const p = P(); ops.unlockAllJutsu();
      for (const [k, d] of Object.entries(DOJUTSU)) if (d.wave === 1) p.powers.eyes[k] = d.maxStage || 1;
      if (!p.powers.beast) p.powers.beast = 'ninetails'; p.powers.sync = 100; p.powers.sage = true; p.powers.gates = true; for (const k of Object.keys(W2.W2)) W2.grantW2(p, k, true, true);
      if (p.clan !== 'rin') p.rin.adminGranted = true; p.rin.origin = true; if (!p.rin.slots.some(Boolean)) p.rin.slots = ['rin_voidstep', 'rin_destruction', 'rin_rift', 'rin_judgment']; if (!p.rin.copied) p.rin.copied = 'fire';
      for (const [k, it] of Object.entries(ITEMS)) if (!p.inventory[k]) S.addItem(p, k, it.kind === 'equip' ? 1 : it.kind === 'ammo' ? 99 : 5);
      ops.refresh(false); return 'Unlocked everything: every jutsu, all wave-1 eyes (Rinshōgan Divine too), Divine Origin, Nine-Tails (sync 100), Sage Mode, Eight Gates and every item';
    },
    resetCharacter() {
      need(); const old = P(); const np = S.newPlayer({ name: old.name, appearance: old.appearance, clan: old.clan, village: old.village }); if (!old.spawnV4) delete np.spawnV4;
      app.profile = np; S.save(np); app.startGame(np); return 'Character reset to level 1 (name, look, clan and village kept)';
    },
  };
  // ---- v1.116 progression (owner only; Keshav's server list has none of these) ----
  const pops = {
    jutsuMastery(id, lv) { need(); const p = P(); if (!JUTSU[id]) throw new Error('Unknown jutsu'); const L = Math.max(1, Math.min(10, Math.round(num(lv)))); p.jm = p.jm || {}; const m = p.jm[id] = p.jm[id] || { xp: 0, casts: 0, first: Date.now() }; m.xp = S.MASTERY_XP[L - 1]; m.best = Math.max(m.best || 1, L); ops.refresh(false); return `${JUTSU[id].name} mastery Lv ${L}`; },
    resetProgress(kind) { need(); const p = P(); const k = String(kind);
      if (k === 'clan') { p.cp = {}; p.unlocked = (p.unlocked || []).filter(x => !/^cl_/.test(x)); } else if (k === 'eyes') { p.de = {}; p.eyePath = {}; p.eyeCopy = []; /* v1.120.18 respec: the Sharingan Copy / Predict pick opens again */ } else if (k === 'beast') { p.bp = {}; p.bt = {}; } else if (k === 'elements') { p.em = {}; p.chal = null; p.unlocked = (p.unlocked || []).filter(x => !/^el_/.test(x)); } else if (k === 'jutsu') { p.jm = {}; } else if (k === 'rewards') { p.claimed = {}; } else throw new Error('Reset: clan, eyes, beast, elements, jutsu or rewards');
      for (let i = 0; i < p.jutsuSlots.length; i++) { const id = p.jutsuSlots[i]; if (id && /^(cl|el)_/.test(id) && !(p.unlocked || []).includes(id)) p.jutsuSlots[i] = BASE_JUTSU[i % BASE_JUTSU.length]; }
      PG.ensureProgress(p); ops.refresh(false); return k === 'rewards' ? 'Reward claims cleared: milestone rewards can pay again once' : `${k} progression reset`; },
    customEye(name, color, pattern) { need(); const p = P(); const pats = ['tomoe', 'pinwheel', 'rings', 'cycle', 'ems', 'rinnesh', 'tensei', 'jougan', 'blood', 'custom', 'slit'];
      if (!/^#[0-9a-f]{6}$/i.test(String(color))) throw new Error('Colour must look like #ff7ad8'); if (!pats.includes(pattern)) throw new Error('Pattern: ' + pats.join(', '));
      p.customEye = { name: String(name || 'Custom dojutsu').slice(0, 24), color: String(color), pattern }; p.powers.eyes.customeye = 1; ops.refresh(false); return `Custom eye "${p.customEye.name}" given to you`; },
    clanMastery(lv, cid) { need(); const p = P(); cid = cid || p.clan; if (!CLANS[cid]) throw new Error('Unknown clan'); const L = Math.max(1, Math.min(10, Math.round(num(lv)))); const cp = PG.cpOf(p, cid); cp.xp = Math.max(cp.xp, PG.CLAN_XP[L - 1] || 0); if (L < 10 && cp.xp >= PG.CLAN_XP[L]) cp.xp = PG.CLAN_XP[L - 1]; PG.syncClanUnlocks(p, cid); ops.refresh(false); return `${CLANS[cid].name} clan mastery set to ${PG.clanLevel(p, cid)}`; },
    celGrant() { need(); const p = P(); CQ.grantAll(p); p.celAnn = true; ops.refresh(false); return 'Ryukami powers granted: every Celestial technique, the Eyes of Creation (Divine) and God of the Celestial Realm'; }, // v1.116 owner instant grant
    celStep(n) { need(); const p = P(); CQ.setStep(p, num(n)); ops.refresh(false); const s = CQ.celStep(p); return `Celestial path set to step ${s}/${CEL_QUEST.length}` + (s < CEL_QUEST.length ? ` (next: ${CEL_QUEST[s].name})` : ' (ascended)'); },
    celGod() { need(); const g = G(); if (!g.cel || !g.cel.canGod()) return 'Grant the Ryukami powers first'; g.cel.godCd = 0; if (g.cel.godT > 0) return 'Already ascended'; g.cel.toggleGod(); return 'God of the Celestial Realm active'; },
    clanAwaken(cid) { need(); const p = P(); cid = cid || p.clan; const r = PG.forceAwaken(p, cid); ops.refresh(false); return typeof r === 'string' ? r : `${CLANS[cid].name} awakened`; },
    eyeEvolve(id) { need(); const p = P(); const ev = PG.EVOS.find(e => e.id === id); if (!ev) throw new Error('Unknown eye step. Steps: ' + PG.EVOS.map(e => e.id).join(', ')); const r = PG.evolve(p, id, true); ops.refresh(false); return typeof r === 'string' ? r : `Eye evolved: ${ev.name}`; },
    eyeXp(eye, n) { need(); const d = PG.deOf(P(), eye); d.xp = Math.max(0, Math.round(num(n))); ops.save(); return `${DOJUTSU[eye] ? DOJUTSU[eye].name : eye} eye xp ${d.xp}`; },
    beastSyncLv(lv) { need(); const p = P(); const b = p.powers.beast; if (!b) throw new Error('No beast sealed'); const L = Math.max(1, Math.min(10, Math.round(num(lv)))); const bp = PG.bpOf(p, b); bp.sx = Math.max(bp.sx || 0, PG.SYNC_XP[L - 1] || 0); if (L < 10 && bp.sx >= PG.SYNC_XP[L]) bp.sx = PG.SYNC_XP[L - 1]; PG.syncBeastUnlocks(p, b); ops.refresh(false); return `${BEASTS[b].name} sync level ${PG.beastInfo(p, b).sync}`; },
    beastTrust(n) { need(); const p = P(); const b = p.powers.beast; if (!b) throw new Error('No beast sealed'); p.powers.trust = p.powers.trust || {}; p.powers.trust[b] = Math.max(0, Math.min(100, Math.round(num(n)))); ops.save(); return `${BEASTS[b].name} trust ${p.powers.trust[b]}`; },
    elementLv(el, lv) { need(); const p = P(); if (!ELEMENTS[el]) throw new Error('Unknown element'); const L = Math.max(1, Math.min(10, Math.round(num(lv)))); const em = PG.emOf(p, el); em.xp = PG.EL_XP[L - 1] || 0; PG.addElXp(p, el, 0); ops.refresh(false); return `${ELEMENTS[el].name} mastery Lv ${PG.elInfo(p, el).lvl}`; },
  };
  Object.assign(ops, pops);
  Object.assign(ops, createRinOps(app, ops));
  // v1.116 admin action log: every owner action that changes the game is written (last 200) to this device's storage
  const LOGK = 'shinobi_admin_log_v1'; const QUIET = new Set(['save', 'refresh', 'status', 'log', 'readLog', 'clearLog']);
  const write = (name, args, ok, out) => { try { const L = JSON.parse(localStorage.getItem(LOGK) || '[]'); L.push({ t: Date.now(), op: name, a: args.map(x => typeof x === 'object' ? '[obj]' : String(x).slice(0, 40)), ok, r: String(out == null ? '' : out).slice(0, 120) }); while (L.length > 200) L.shift(); localStorage.setItem(LOGK, JSON.stringify(L)); } catch (e) {} };
  for (const [k, fn] of Object.entries(ops)) { if (typeof fn !== 'function' || QUIET.has(k) || /^(list|get|find|is|has)/.test(k)) continue;
    ops[k] = function (...a) { try { const r = fn.apply(this, a); write(k, a, true, r); return r; } catch (e) { write(k, a, false, e.message); throw e; } }; }
  ops.log = (name, a = []) => write(name, a, true, '');
  ops.readLog = () => { try { return JSON.parse(localStorage.getItem(LOGK) || '[]'); } catch (e) { return []; } };
  ops.clearLog = () => { try { localStorage.removeItem(LOGK); } catch (e) {} return 'Admin log cleared'; };
  return ops;
}

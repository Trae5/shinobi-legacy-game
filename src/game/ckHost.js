// v1.118 clan pack host (main bundle). The pack runtime lives in lazy chunks built from src/ck/:
//   site/ck_core.js  (shared: nullify engine, Clan Details, remote visuals, the owner's Clan Pack tab, sounds)
//   site/ck_<clan>.js (one per pack clan: ck_gojo.js, ck_toji.js, later ck_jinwoo.js, ck_anos.js, ck_rimuru.js)
//   site/ck_spear.js  (the Inverted Spear of Heaven, its hidden scroll quest and its guardian; any clan)
// This file is the only piece in game.js: it loads the chunks, hands them what they need and forwards the game's hooks.
import { clanOff } from '../core/clanOff.js';
import { Group, Mesh, Sprite, SpriteMaterial, Vector3, Color, BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, PlaneGeometry, CircleGeometry, TorusGeometry, RingGeometry,
  OctahedronGeometry, IcosahedronGeometry, TubeGeometry, CatmullRomCurve3, Shape, ExtrudeGeometry, CanvasTexture, MeshBasicMaterial, MeshToonMaterial, AdditiveBlending, NormalBlending, DoubleSide, BackSide, Quaternion, Euler, Points, PointsMaterial, Fog } from 'three';
import { Enemy } from './enemies.js';
import { buildCharacter } from './character.js';
import { textSprite, toon, basic, softDot } from './gfx.js';
import { applyHit, spawnProjectile, aoe } from './combat.js';
import { sfx, synth, playVoice } from './audio.js';
import { JUTSU_FX } from './jutsu.js';
import { height, groundAt, addCollider, LOC, WORLD } from '../core/terrain.js';
import { rel } from '../ow/spots.js'; // 1.2 stage 2a: clan sites live at their open-world spots
import * as S from '../core/state.js';
import * as PG from '../core/progress.js';
import * as CKS from '../core/ckState.js';
import * as CKD from '../core/ckData.js';
import { bus } from '../core/events.js';
import { CLANS, JUTSU, ITEMS, DOJUTSU } from '../core/data.js';
import { CLAN_ROLL, TIER_COLORS } from '../core/rinData.js';
import { forceNext } from '../core/roll.js';
import { h, $, clear, keyName } from '../ui/dom.js';
import { modal } from '../ui/screens.js';
import { registerClanQuest } from '../ui/menuWheel.js';

const T3 = { Group, Mesh, Sprite, SpriteMaterial, Vector3, Color, BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, PlaneGeometry, CircleGeometry, TorusGeometry, RingGeometry,
  OctahedronGeometry, IcosahedronGeometry, TubeGeometry, CatmullRomCurve3, Shape, ExtrudeGeometry, CanvasTexture, MeshBasicMaterial, MeshToonMaterial, AdditiveBlending, NormalBlending, DoubleSide, BackSide, Quaternion, Euler, Points, PointsMaterial, Fog }; // v1.121.0 +3 for the Bleach plugin (already in the bundle)
export const ckDeps = () => ({ T3, Enemy, buildCharacter, textSprite, toon, basic, softDot, applyHit, spawnProjectile, aoe, sfx, synth, JUTSU_FX, height, groundAt, addCollider, LOC, WORLD, rel, playVoice,
  S, PG, CKS, CKD, bus, CLANS, JUTSU, ITEMS, DOJUTSU, CLAN_ROLL, TIER_COLORS, forceNext, h, $, clear, keyName, modal });
const url = (f) => new URL(f + new URL(import.meta.url).search, import.meta.url).href;
const mods = {}, prom = {};
export function loadCk(name) { // 'core', 'spear' or a clan id
  if (mods[name]) return Promise.resolve(mods[name]);
  if (!prom[name]) prom[name] = (name === 'core' ? import(url('ck_core.js')).then(m => { m.init(ckDeps()); return m; }) : loadCk('core').then(c => import(url('ck_' + name + '.js')).then(m => { c.register(name, m); return m; })))
    .then(m => { mods[name] = m; return m; }).catch(e => { prom[name] = null; throw e; });
  return prom[name];
}
export const ckLoaded = (name) => !!mods[name];
const CHAKRA_BLOCK = 'Heavenly Restriction: you have no chakra for that';
export class CkHost {
  constructor(game) { this.game = game; this.rt = null; this.t = 0.5; this.fails = 0; }
  get p() { return this.game.profile; }
  // which chunks this shinobi needs: core + spear for everyone in the world (the scroll is hidden for all players), plus the clan's own chunk
  need() { const p = this.p; const out = ['core']; if (CKD.CK_LIVE.toji) out.push('spear'); /* the spear quest ships with the Toji drop */ if (p && CLANS[p.clan] && CLANS[p.clan].ck && CKD.CK_LIVE[p.clan]) out.push(p.clan); return out; }
  update(dt) {
    const p = this.p; if (p && p.ck && p.clan !== 'toji' && p.ck.toji.wyrm.some(Boolean)) { for (const w of p.ck.toji.wyrm) if (w) S.addItem(p, w, 1); p.ck.toji.wyrm = p.ck.toji.wyrm.map(() => null); p.ck.page = 0; } // a clan change hands the wyrm's weapons back
    if (this.rt) { try { this.rt.update(dt); } catch (e) { if (!this.err) { this.err = 1; console.warn('clan pack', e); } } }
    this.t -= dt; if (this.t > 0 || !this.game.player || !(window.SL && window.SL.playing)) return; this.t = 3;
    for (const n of this.need()) if (!mods[n]) loadCk(n).then(() => { if (!this.rt && mods.core) this.rt = mods.core.boot(this.game); else if (this.rt) this.rt.attach(n); }).catch(() => { if (++this.fails === 3) bus.emit('toast', { text: 'The clan pack could not load (offline?). Retrying…', kind: 'warn' }); });
  }
  sceneBuilt() { if (this.rt) this.rt.sceneBuilt(); }
  onSpawn() { if (this.rt) this.rt.onSpawn(); }
  clear() { if (this.rt) this.rt.clear(); }
  onKill(e) { return this.rt ? this.rt.onKill(e) : false; }
  interactTarget(pl, bd) { return this.rt ? this.rt.interactTarget(pl, bd) : null; }
  interact(t) { return this.rt ? this.rt.interact(t) : null; }
  // combat hooks (game/powers.js)
  preHit(target, hit) { return this.rt ? this.rt.preHit(target, hit) : null; }
  dmgMul(target, hit, fromPl, toPl) { let m = 1; const p = this.p; if (toPl && p && p.clan === 'toji' && (hit.kind === 'jutsu' || hit.kind === 'proj')) m *= 0.85; return this.rt ? m * this.rt.dmgMul(target, hit, fromPl, toPl) : m; }
  postHit(target, hit, dmg) { if (this.rt) this.rt.postHit(target, hit, dmg); }
  onEvade(target, hit) { if (this.rt) this.rt.onEvade(target, hit); }
  speedMul() { return this.rt ? this.rt.speedMul() : 1; }
  cannotCast(id) {
    const j = JUTSU[id], p = this.p; if (!j || !p) return null;
    if (p.clan === 'toji' && !j.ck && (j.clan || j.rin || j.cel || j.eye || j.type === 'Dojutsu' || j.grant === 'beast' || j.beast || j.vex)) return CHAKRA_BLOCK;
    if (j.ck && j.ck !== p.clan && !(p.ck && p.ck.granted && p.ck.granted[j.ck])) return `${j.name} is a ${CLANS[j.ck] ? CLANS[j.ck].name : ''} clan technique`;
    if (j.ck && !CKD.CK_LIVE[j.ck]) return `${j.name} arrives with its clan in a later update`;
    if (j.ck && !(mods[j.ck] && this.rt)) return 'Clan techniques are still loading…';
    return this.rt ? this.rt.cannotCast(id) : null;
  }
  blocksPower(a) { const p = this.p; return p && p.clan === 'toji' && ['beast', 'sage', 'gates', 'formUp', 'formDown', 'formSkill', 'baryon', 'kcm1', 'kcm2', 'sagekcm', 'so6p', 'fullbeast'].includes(a) ? CHAKRA_BLOCK + ' (no Sage Mode, beast cloak or Gates)' : null; }
  // T key for pack clans: returns true when handled
  origin() { const p = this.p; if (!p || !CLANS[p.clan] || !CLANS[p.clan].ck) return false; if (this.rt) this.rt.origin(); return true; }
  bar() { return CKS.ckBar(this.p); }
  blockPill() { return this.rt ? this.rt.blockPill() : false; }
  toggle(id) { return this.rt ? this.rt.toggle(id) : false; } // a second press drops a held technique (Infinity)
  // multiplayer (mpx chunk): my visuals out, remote visuals and events in
  vx() { return this.rt ? this.rt.vx() : {}; }
  remote(rm, v, dt) { if (!this.rt && (v.kc || v.kw || v.kb || v.ks)) { loadCk('core').then(() => { if (!this.rt) this.rt = mods.core.boot(this.game); }).catch(() => {}); return; } if (this.rt) this.rt.remote(rm, v, dt); }
  remoteEv(rm, e) { if (this.rt) this.rt.remoteEv(rm, e); }
  floor(pos, g) { return this.rt ? this.rt.floor(pos, g) : g; }
  wayTarget() { const p = this.game && this.game.profile; if (p && clanOff(p.clan)) return null; return this.rt ? this.rt.wayTarget() : null; } // owner Clans switch: no quest marker while the clan is off
}
// Bloodline tab → 📜 Clan Details (any clan) and God Mode → 🧬 Clan Pack; both load ck_core on demand
// v1.118: the menu wheel's ⛩ Clan segment opens each live pack clan's own questline (Clan Details → Questline tab)
for (const id of ['anos', 'rimuru', 'jinwoo', 'gojo', 'toji']) registerClanQuest(id, { has: (p) => !!p && p.clan === id && !!CKD.CK_LIVE[id] && !clanOff(id), open: (app) => loadCk('core').then(m => { m.openDetails(app, id); setTimeout(() => { const b = document.querySelector('[data-cktab=quest]'); if (b) b.click(); }, 0); }).catch(() => bus.emit('toast', { text: 'Clan Details could not load. Check the connection.', kind: 'warn' })) });
export function openClanDetails(app, cid) { loadCk('core').then(m => m.openDetails(app, cid || (app.profile && app.profile.clan))).catch(() => bus.emit('toast', { text: 'Clan Details could not load. Check the connection.', kind: 'warn' })); }
export function ckAdminView(app, el, ops) {
  el.append(h('p', { class: 'muted', id: 'ckLoading' }, 'Loading the clan pack…'));
  loadCk('core').then(m => { const l = el.querySelector('#ckLoading'); if (l) l.remove(); m.adminView(app, el, ops); }).catch(() => { const l = el.querySelector('#ckLoading'); if (l) l.textContent = 'The clan pack tools could not load.'; });
}

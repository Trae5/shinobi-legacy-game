// 1.2 World Expansion & Village Development: the village content (layouts, kage, NPCs, shops, questlines, village board, wars)
// lives in lazily loaded chunks: site/vx.js (shared) + site/vx_<village>.js (one per village, only the one you are in downloads).
// This host is the only piece in the main bundle: it hands the chunks what they need and forwards a few game hooks.
import { wGate } from '../core/world.js';
import { Group, Mesh, BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, PlaneGeometry, CircleGeometry, TorusGeometry, RingGeometry, OctahedronGeometry, DodecahedronGeometry,
  InstancedMesh, Matrix4, Quaternion, Euler, Vector3, Color, CanvasTexture, MeshBasicMaterial, SRGBColorSpace, DoubleSide, AdditiveBlending, Shape, ExtrudeGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Enemy } from './enemies.js';
import { NPC } from './npcs.js';
import { buildCharacter, rogueMark, rogueUnmark } from './character.js';
import { textSprite, toon, basic, rng } from './gfx.js';
import { applyHit } from './combat.js';
import { sfx } from './audio.js';
import { height, groundAt, addCollider, addBoxCollider, addMound, colliders, LOC, VILLAGE_R } from '../core/terrain.js';
import * as S from '../core/state.js';
import { bus } from '../core/events.js';
import { VILLAGES, ITEMS, RARITY, MISSIONS, CLANS } from '../core/data.js';
import { h, $, clear } from '../ui/dom.js';
import { modal } from '../ui/screens.js';
import { VSITES, VIDS, ROADS, LEAF_WALL, LEAF_GATES, inLeaf } from '../ow/regions.js';

const T3 = { Group, Mesh, BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, PlaneGeometry, CircleGeometry, TorusGeometry, RingGeometry, OctahedronGeometry, DodecahedronGeometry,
  InstancedMesh, Matrix4, Quaternion, Euler, Vector3, Color, CanvasTexture, MeshBasicMaterial, SRGBColorSpace, DoubleSide, AdditiveBlending, Shape, ExtrudeGeometry, mergeGeometries };
const deps = () => ({ T3, Enemy, NPC, buildCharacter, rogueMark, rogueUnmark, textSprite, toon, basic, rng, applyHit, sfx, height, groundAt, addCollider, addBoxCollider, addMound, colliders, LOC, VILLAGE_R, S, bus, VILLAGES, ITEMS, RARITY, MISSIONS, h, $, clear, modal, REG: { VSITES, ROADS, LEAF_WALL, LEAF_GATES, inLeaf }, CLANS });
const url = (f) => new URL(f + new URL(import.meta.url).search, import.meta.url).href;
let core = null, coreP = null; const vmods = {}, vP = {};
export function loadCore() { if (core) return Promise.resolve(core); if (!coreP) coreP = import(url('vx.js')).then(m => { m.init(deps()); core = m; return m; }).catch(e => { coreP = null; throw e; }); return coreP; }
export function loadVillage(id) { if (vmods[id]) return Promise.resolve(vmods[id]); if (!vP[id]) vP[id] = loadCore().then(() => import(url('vx_' + id + '.js'))).then(m => { vmods[id] = m; return m; }).catch(e => { vP[id] = null; throw e; }); return vP[id]; }
export class VxHost {
  // 1.2 open world (stage 2a): the Leaf's content is the base runtime; each outer village's content (questlines + givers, kage, shops,
  // district foes, elites, course) attaches at its own site the first time you come near it (attachAt), so all five villages are live in
  // the one world. `rt` is the runtime of the village you are in (the waypoint arrow, the Village tab and the clan hooks read it).
  constructor(game) { this.game = game; this.base = null; this.outs = {}; this.oload = {}; this.focus = null; this.vid = null; this.fails = 0; }
  get rt() { return this.focus || this.base; }
  set rt(v) { this.base = v; }
  all() { const a = this.base ? [this.base] : []; for (const r of Object.values(this.outs)) a.push(r); return a; }
  // called at the end of Game.buildScene (sync). When the chunk is already here the village is dressed before the first frame.
  sceneBuilt(id) { this.vid = id; this.base = null; this.outs = {}; this.oload = {}; this.focus = null; const go = () => { if (this.vid !== id || !core || !vmods[id] || this.base) return; try { this.base = core.attach(this.game, vmods[id], id); } catch (e) { console.warn('village content failed', e); } };
    if (core && vmods[id]) return go(); loadVillage(id).then(go).catch(() => { if (++this.fails < 3) bus.emit('toast', { text: 'Could not load this village\u2019s new content. Playing the classic village.', kind: 'warn' }); }); }
  // open world: the outer villages near the player (load ring = village radius + 260 m; update ring + 340 m; focus = inside the walls + 60 m)
  owTick() { const g = this.game, pl = g.player; if (!pl || !g.ow || !g.ow.on || this.vid !== 'leaf') { this.focus = null; return; } let foc = null;
    for (const vid of VIDS) { if (vid === 'leaf') continue; const s = VSITES[vid]; const d = Math.hypot(pl.pos.x - s.c[0], pl.pos.z - s.c[1]);
      if (d < s.r + 260 && !this.outs[vid] && !this.oload[vid]) { this.oload[vid] = 1; const vidAt = this.vid; loadVillage(vid).then(m => { if (this.vid !== vidAt || this.outs[vid] || !core) return; try { const rt = core.attachAt(g, m, vid, s.c); this.outs[vid] = rt; if (g.profile) rt.onPlayer(); } catch (e) { console.warn('village content failed', vid, e); } }).catch(() => { this.oload[vid] = 0; }); }
      const rt = this.outs[vid]; if (rt) { rt.near = d < s.r + 340; if (d < s.r + 60) foc = rt; } }
    if (foc !== this.focus) { for (const r of this.all()) { r.quiet = r !== (foc || this.base); if (r.quiet && r.trk && r.trk.parentNode) { r.trk.remove(); r.trk = null; } } this.focus = foc; } }
  prefetch(id) { loadVillage(id).catch(() => {}); }
  onPlayer() { for (const r of this.all()) r.onPlayer(); }
  update(dt) { this.owTick(); if (this.base) this.base.update(dt); for (const r of Object.values(this.outs)) if (r.near) r.update(dt); }
  interactTarget(pl, bd) { for (const r of this.all()) { if (r !== this.base && !r.near) continue; const t = r.interactTarget(pl, bd); if (t) return t; } return null; }
  interact(t) { return this.rt ? this.rt.interact(t) : null; }
  onTalk(npc) { const own = this.all().find(r => r.npcs && r.npcs.includes(npc)); if (own) own.onTalk(npc); else if (this.rt) this.rt.onTalk(npc); }
  onKill(e) { for (const r of this.all()) if (r.onKill(e)) return true; return false; }
  useItem(id) { if (!wGate()) return false; return this.rt ? this.rt.useItem(id) : (bus.emit('toast', { text: 'Still loading, try again in a moment', kind: 'warn' }), false); }
  renderPanel(app, el, refresh) { if (this.rt) return this.rt.renderPanel(app, el, refresh); el.append(h('p', { class: 'muted' }, 'Loading village…')); loadCore().then(() => setTimeout(() => refresh(), 300)).catch(() => { clear(el); el.append(h('p', { class: 'muted' }, 'Village info could not load (offline?).')); }); }
}

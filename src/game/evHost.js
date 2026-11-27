// v1.117 owner events (crate drops, Trae Nov 10): the crate world + the owner's 🎁 Events tab are their own small download
// (site/evx.js, built from src/evx/) that loads after you enter the world. This host is the only piece in the main bundle.
import { Group, Mesh, BoxGeometry, CylinderGeometry, RingGeometry, Sprite, SpriteMaterial, MeshBasicMaterial, CanvasTexture, AdditiveBlending, DoubleSide } from 'three';
import { toon, softDot } from './gfx.js';
import { sfx } from './audio.js';
import { groundAt, resolveCollision, inRiver, LOC, VILLAGE_R } from '../core/terrain.js';
import * as S from '../core/state.js';
import { clampStats } from '../core/caps.js';
import { bus } from '../core/events.js';
import { VILLAGES, ITEMS } from '../core/data.js';
import { h, $, clear } from '../ui/dom.js';
import { MP_URL } from './multiplayer.js';
const deps = () => ({ MP_URL, T3: { Group, Mesh, BoxGeometry, CylinderGeometry, RingGeometry, Sprite, SpriteMaterial, MeshBasicMaterial, CanvasTexture, AdditiveBlending, DoubleSide },
  toon, softDot, sfx, groundAt, resolveCollision, inRiver, LOC, VILLAGE_R, S, clampStats, bus, VILLAGES, ITEMS, h, $, clear });
let mod = null, loading = null;
export function loadEvx() {
  if (mod) return Promise.resolve(mod);
  if (!loading) loading = import(new URL('evx.js' + new URL(import.meta.url).search, import.meta.url).href).then(m => { m.init(deps()); mod = m; return m; }).catch(e => { loading = null; throw e; });
  return loading;
}
export class EvHost {
  constructor(game) { this.game = game; this.rt = null; this.t = 1.5; }
  update(dt) { if (this.rt) return this.rt.update(dt); if (!(window.SL && window.SL.playing && this.game.player)) return; this.t -= dt; if (this.t > 0) return; this.t = 6;
    loadEvx().then(m => { if (!this.rt) this.rt = m.boot(this.game); }).catch(() => {}); }
  interactTarget(pl, bd) { return this.rt ? this.rt.interactTarget(pl, bd) : null; }
  interact(t) { return this.rt ? this.rt.interact(t) : null; }
  clear() { if (this.rt) this.rt.clear(); }
}
// the owner's 🎁 Events tab in God Mode (admin.js calls this)
export function evAdminView(app, el, getCode) {
  el.append(h('p', { class: 'muted', id: 'evLoading' }, 'Loading events…'));
  loadEvx().then(m => { const l = el.querySelector('#evLoading'); if (l) l.remove(); m.adminView(app, el, getCode); })
    .catch(() => { const l = el.querySelector('#evLoading'); if (l) l.textContent = 'The events tools could not load. Check the connection.'; });
}

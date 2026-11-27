// v1.120.12 village buildings: the main-bundle side (tiny). The buildings, doors, interiors, exams desk, Kage path, armory and
// medic live in the lazy chunk site/bd.dat (src/bd/bd.js, gzipped), loaded once the open world is up. Saves additive: p.bd = { v, guide }, p.kage.
import { BoxGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, Euler, Group, HemisphereLight, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, PointLight, Quaternion, SRGBColorSpace, Scene, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildCharacter } from '../game/character.js';
import { Enemy } from '../game/enemies.js';
import { textSprite, toon, basic } from '../game/gfx.js';
import { sfx } from '../game/audio.js';
import * as S from '../core/state.js';
import * as EX from '../core/exams.js';
import { bus } from '../core/events.js';
import { ITEMS, RANKS, CLANS } from '../core/data.js';
import { groundAt, addBoxCollider } from '../core/terrain.js';
import { h, clear } from '../ui/dom.js';
import { bdSite, BD_C } from './sites.js';
const url = (f) => new URL(f + new URL(import.meta.url).search, import.meta.url).href;
const THREE = { BoxGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, Euler, Group, HemisphereLight, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, PointLight, Quaternion, SRGBColorSpace, Scene, SphereGeometry, TorusGeometry, Vector3 };
const deps = { THREE, mergeGeometries, buildCharacter, Enemy, textSprite, toon, basic, sfx, S, EX, bus, ITEMS, RANKS, CLANS, groundAt, addBoxCollider, h, clear, bdSite };
export class BdHost {
  constructor(game) { this.game = game; this.m = null; this.p = null; }
  load() { if (this.p) return this.p; return this.p = (self.DecompressionStream ? fetch(url('bd.dat')) : Promise.reject(0)).then(r => { if (!r.ok) throw 0; return new Response(r.body.pipeThrough(new DecompressionStream('gzip')), { headers: { 'content-type': 'text/javascript' } }).blob(); }).then(b => import(URL.createObjectURL(b))).then(m => { this.m = m.create(this.game, deps); return this.m; }).catch(e => { this.p = null; console.warn('bd', e); }); }
  sceneBuilt() { if (!this.game.ow || !this.game.ow.on) return; if (this.m) this.m.sceneBuilt(); else this.load(); }
  update(dt) { if (this.m) this.m.update(dt); }
  interactTarget(pl, bd) { return this.m ? this.m.interactTarget(pl, bd) : null; }
  interact(t) { return this.m ? this.m.interact(t) : null; }
  // where you wake up after going down: your village's hospital; rogues (p.rogue) and anyone far from home: the nearest hospital
  respawnAt(p, pos) { const g = this.game; if (!g.ow || !g.ow.on || !p) return null; let best = null, bd = 1e9;
    for (const vid of Object.keys(BD_C)) { const s = bdSite(vid, 'hospital'); const d = pos ? Math.hypot(pos.x - s.x, pos.z - s.z) : 0; if (d < bd) { bd = d; best = s; } }
    const own = !p.rogue && bdSite(p.village, 'hospital'); const s = own && (!pos || Math.hypot(pos.x - own.x, pos.z - own.z) < 900) ? own : best; if (!s) return null;
    if (this.m) this.m.woke(s); return { x: s.out[0], z: s.out[1], yaw: s.yaw, vid: s.vid }; }
}

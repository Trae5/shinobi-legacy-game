// v1.120.23 SECRET MYTHIC: the Goku Clan host (main bundle, kept tiny). It is never in the clan roll (rinData CLAN_ROLL / roll.js takeRoll only
// know rollable ids). Apples, the 7 forms, the transformation cinematics, the moveset and the Goku panel are the lazy gk.js chunk on the assets
// host (same cross-origin loader as g3d.js). The Divine Apple is judged on the server (/api/gk in _worker.js); the client never knows which one it is.
import { BufferGeometry, BufferAttribute, ShaderMaterial, Points, PointLight, LineSegments, LineBasicMaterial, Object3D, Box3, Matrix4 } from 'three';
import { ckDeps } from './ckHost.js';
import { assetBase } from './g3dHost.js';
import { resolveCollision } from '../core/terrain.js';
import { CLANS } from '../core/data.js';
import { tech } from '../core/progress.js';
import { VERSION } from '../core/version.js';
import { getSfxBus } from './audio.js';
import { DBZ_ON } from '../core/dbz.js';
import { addItem } from '../core/state.js';
import { bus } from '../core/events.js';
import { openReroll } from '../ui/panels.js';
import { inWorld } from '../core/world.js';
CLANS.goku = { id: 'goku', name: 'Goku', rarity: 'Secret Mythic', color: '#ffb81c', hid: 1, noTrade: 1, fx: { melee: 1.08, speed: 1.04 }, passive: { name: 'Saiyan Blood', desc: '+8% melee, +4% speed, 7 forms' }, signature: tech('gk_ki', 'Ki Blast', 'bolt', '#ffd84a', { mul: 1.2, icon: '✸', extra: { clan: 'goku' } }) };
if (!DBZ_ON) { CLANS.goku.fx = {}; Object.defineProperty(CLANS, 'goku', { enumerable: false }); } // live: kept for old saves, out of every clan list
let m = null, ld = null;
let off = 0; // live: a Goku save gets 1 free Clan Spin once (p.gkHeld) + the reroll each session until used; p.gk untouched; gk.js never fetched
function gkOff(g) { const p = g.profile; if (off || !p || p.clan !== 'goku' || !SL.playing) return; off = 1;
  if (!p.gkHeld) { p.gkHeld = 1; addItem(p, 'clanspin', 1); bus.emit('toast', { text: 'Goku Clan is moving to its own Dragon Ball world later — pick a new clan (free)' }); }
  setTimeout(() => openReroll(SL), 2500); }
// v1.120.26t world-locked clans: a save holding another world's clan (e.g. Kurosaki) in the ninja world keeps it as its Bleach-world clan (p.bleach.clan,
// active only there) and gets ONE free ninja Clan Spin (p.cwHeld, never twice) + the reroll each session until it has a ninja clan. Nothing is deleted.
let cwp = 0; function cwOff(g) { const p = g.profile; if (cwp === p || !p || !(window.SL && SL.playing) || !inWorld() || inWorld(CLANS[p.clan].world)) return; cwp = p; const b = p.bleach || (p.bleach = {}); if (!b.clan) b.clan = p.clan;
  if (!p.cwHeld) { p.cwHeld = 1; addItem(p, 'clanspin', 1); bus.emit('toast', { text: `🌍 ${CLANS[p.clan].name} is kept for its own world. Free spin for a ninja clan` }); }
  setTimeout(() => openReroll(SL), 2500); }
export function gkTick(g, dt) { cwOff(g); if (!DBZ_ON) return gkOff(g); if (m) return m.tick(g, dt); if (ld || !g.player || !(window.SL && SL.playing)) return;
  ld = import(new URL('../gk2.js?v=' + VERSION, new URL(assetBase(), location.href)).href).then(x => { x.init({ ...ckDeps(), rc: resolveCollision, T4: { BufferGeometry, BufferAttribute, ShaderMaterial, Points, PointLight, LineSegments, LineBasicMaterial, Object3D, Box3, Matrix4 }, game: g, VERSION, sfxBus: getSfxBus, sfxBase: new URL('../gk_sfx2/', new URL(assetBase(), location.href)).href }); m = x; }).catch(() => setTimeout(() => { ld = null; }, 30000)); }

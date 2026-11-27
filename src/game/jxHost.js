// v1.120.10 juice host: fetches the lazy VFX/SFX layer (site/jx.js, src/jx/juice.js) when a game starts.
// Until it lands every hook is a no-op (game.juice is null), so nothing depends on it.
import { Group, RingGeometry, BoxGeometry, Mesh, Sprite, SpriteMaterial, MeshBasicMaterial, MeshLambertMaterial, LineSegments, LineBasicMaterial, BufferGeometry, BufferAttribute, AdditiveBlending, DoubleSide, Color, Vector3 } from 'three';
// named three parts only (passing the whole namespace would pull all of three into game.js)
const T3 = { Group, RingGeometry, BoxGeometry, Mesh, Sprite, SpriteMaterial, MeshBasicMaterial, MeshLambertMaterial, LineSegments, LineBasicMaterial, BufferGeometry, BufferAttribute, AdditiveBlending, DoubleSide, Color, Vector3 };
import { JUTSU } from '../core/data.js';
import { elementOf } from '../core/progress.js';
import { synth } from './audio.js';
import { bus } from '../core/events.js';
import { softDot } from './gfx.js';
export function loadJuice(game) {
  if (game._jxL) return; game._jxL = 1;
  import(new URL('jx.js' + new URL(import.meta.url).search, import.meta.url).href).then((m) => { game.juice = m.init({ T3, game, JUTSU, elementOf, synth, bus, softDot }); })
    .catch((e) => { game._jxL = 0; console.warn('juice', e); });
}

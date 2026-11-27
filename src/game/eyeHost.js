// v1.120.18 eye abilities host (first load, tiny). The abilities are the lazy chunk eyx.bin (src/eyx/eyx.js minified + deflate-raw) on the
// assets site next to g3d.js (assets_site/eyx.bin → https://shinobi-assets.sites.tab.bot/eyx.bin; tests: same origin), fetched + inflated with
// DecompressionStream the first time the player owns an eye, then imported from a blob URL (it imports nothing).
import { AdditiveBlending, Group, Mesh, MeshBasicMaterial, Sprite, SpriteMaterial, Vector3 } from 'three';
import { JUTSU, DOJUTSU } from '../core/data.js';
import { eyeStage, eyesOn, ownedEyes } from '../core/state.js';
import { deOf } from '../core/progress.js';
import { bus } from '../core/events.js';
import { sfx } from './audio.js';
import { applyHit } from './combat.js';
import { askConfirm } from '../ui/rollConfirm.js';
import { assetBase } from './g3dHost.js';
import { VERSION } from '../core/version.js';
let R = null, ld = 0;
export const eyx = {
  update(pw, dt) {
    if (R) { try { R.update(dt); } catch (e) { console.warn(e); } return; }
    if (ld || !self.DecompressionStream || !ownedEyes(pw.p).length) return; ld = 1;
    fetch(new URL('../eyx.bin?v=' + VERSION, new URL(assetBase(), location.href))).then(r => new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).text())
      .then(js => import(URL.createObjectURL(new Blob([js], { type: 'text/javascript' }))))
      .then(m => { R = self.SL_eyx = m.boot({ T: { AdditiveBlending, Group, Mesh, MeshBasicMaterial, Sprite, SpriteMaterial, Vector3 }, game: pw.game, pw, JUTSU, DOJUTSU, eyeStage, eyesOn, ownedEyes, deOf, bus, sfx, applyHit, askConfirm }); })
      .catch(e => { console.warn('eyx', e); setTimeout(() => { ld = 0; }, 3e4); });
  },
  preHit: (t, h) => R && R.preHit(t, h),
  postHit: (t, h, d) => R && R.postHit(t, h, d),
  action: (a) => R && R.action(a),
};

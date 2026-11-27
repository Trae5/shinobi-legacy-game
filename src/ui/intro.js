// v1.120.16 INTRO CINEMATIC v4 (Trae, Nov 11 12:53 PM: "we need a better intro", "i want the full thing redo"): the whole cinematic is the lazy
// chunk cine.bin (src/intro/cine.js, minified + deflate-raw, built to assets/intro/ and hosted beside the intro's voice/SFX mp3s so it costs
// nothing in the site budget), downloaded only when it plays. This host decides whether it plays and hands the chunk the game's own
// pieces: three classes (one three instance), the character rig + the menu stage pose channels, and the Nine-Tails / guardian chunk loaders.
// Settings → "Play intro" (On / Off). It plays once per browser session; Skip ▸, any key or a tap skips it. Under automation it is off unless the
// URL has ?intro=1 (?introAt=S starts at S seconds; ?introRec=1 is the frame-by-frame capture used for the preview video).
import { WebGLRenderer, Scene, Fog, Color, PerspectiveCamera, OrthographicCamera, Vector3, Matrix4, Quaternion, Euler, Group, Mesh, InstancedMesh, Points, Sprite, SpriteMaterial, MeshBasicMaterial, MeshLambertMaterial, PointsMaterial, ShaderMaterial,
  BufferGeometry, BufferAttribute, PlaneGeometry, SphereGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, CircleGeometry, RingGeometry, DodecahedronGeometry, HemisphereLight, DirectionalLight, PointLight, CanvasTexture, AdditiveBlending, NormalBlending, DoubleSide, BackSide, SRGBColorSpace, PCFSoftShadowMap } from 'three';
import { buildCharacter } from '../game/character.js';
import { applyPose } from './menuStage.js';
import { loadBx } from '../game/fullBeast.js';
import { loadSux } from '../game/susHost.js';
import { softDot } from '../game/gfx.js';
import { VERSION } from '../core/version.js';
const T3 = { WebGLRenderer, Scene, Fog, Color, PerspectiveCamera, OrthographicCamera, Vector3, Matrix4, Quaternion, Euler, Group, Mesh, InstancedMesh, Points, Sprite, SpriteMaterial, MeshBasicMaterial, MeshLambertMaterial, PointsMaterial, ShaderMaterial,
  BufferGeometry, BufferAttribute, PlaneGeometry, SphereGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, CircleGeometry, RingGeometry, DodecahedronGeometry, HemisphereLight, DirectionalLight, PointLight, CanvasTexture, AdditiveBlending, NormalBlending, DoubleSide, BackSide, SRGBColorSpace, PCFSoftShadowMap };
const SEEN = 'shinobi_intro_v4_seen';
export function introWanted(settings) {
  const q = new URLSearchParams(location.search);
  if (q.get('intro') === '1' || q.has('introRec')) return true;
  if (navigator.webdriver || settings.intro === 'off') return false;
  try { if (sessionStorage.getItem(SEEN)) return false; } catch (e) {}
  return true;
}
const CINE = 'https://shinobi-assets.sites.tab.bot/intro/cine.bin?v=' + VERSION; // published with the intro's mp3s; a same-origin cine.bin is the fallback
async function loadCine() { // fetch → inflate (DecompressionStream; a browser without it just skips the intro) → import from a blob URL
  const q = new URLSearchParams(location.search); let r = null;
  for (const u of [q.get('introSrc') || CINE, new URL('cine.bin' + new URL(import.meta.url).search, import.meta.url).href]) { try { r = await fetch(u); if (r.ok) break; } catch (e) {} r = null; }
  if (!r) throw new Error('cine unavailable');
  const js = await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).text(); const u = URL.createObjectURL(new Blob([js], { type: 'text/javascript' }));
  try { return await import(/* @vite-ignore */ u); } finally { URL.revokeObjectURL(u); } }
export function playIntro(app, done) {
  let fin = false; const finish = () => { if (fin) return; fin = true; ph.remove(); app.introActive = false; document.body.classList.remove('introOn'); done && done(); };
  const ph = document.createElement('div'); ph.style.cssText = 'position:fixed;inset:0;z-index:89;background:#000'; document.body.append(ph); app.introActive = true;
  const to = setTimeout(finish, 9000); // never strand the menu behind a chunk that cannot load
  loadCine().then(m => { clearTimeout(to); if (fin) return; ph.remove();
    app.intro = m.play({ T3, app, settings: app.settings, isTouch: app.isTouch, buildCharacter, applyPose, loadBx, loadSux, softDot, SEEN }, finish); if (!app.intro) finish(); })
    .catch(e => { console.warn('intro', e); clearTimeout(to); finish(); });
  return null;
}
export function preloadIntro() {}

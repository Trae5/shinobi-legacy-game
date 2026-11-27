// v1.120.14 3D gear host (main bundle, tiny): lazy-loads site/g3d.js (Trae's GLB gear: items, shop entries, attacher) and forwards to it.
import { Group, Mesh, BufferGeometry, BufferAttribute, Matrix4, Vector3, Quaternion, Box3, DoubleSide, Color } from 'three';
const THREE = { Group, Mesh, BufferGeometry, BufferAttribute, Matrix4, Vector3, Quaternion, Box3, DoubleSide, Color }; // named picks keep three tree-shaken
import { toon } from './gfx.js';
import { ITEMS, SHOP } from '../core/data.js';
import { VERSION } from '../core/version.js';
// The gear code (g3d.js) and every GLB live on a separate assets site, so they add ~0 B to the game site. Production: shinobi-assets.sites.tab.bot
// (same host-conditional style as MP_URL); tests set window.G3_ASSET_BASE or SL.assetBase. The models folder is <base>, the code sits one level up.
export const assetBase = () => (window.SL && window.SL.assetBase) || window.G3_ASSET_BASE || (/(^|\.)sites\.tab\.bot$/.test(location.host) ? 'https://shinobi-assets.sites.tab.bot/models/' : 'models/');
let mod = null, ld = null; const wait = new Set();
export function loadG3d() { return ld || (ld = Promise.resolve().then(() => import(new URL('../g3d.js?v=' + VERSION + 'p', new URL(assetBase(), location.href)).href)).then(m => { m.init({ THREE, toon, ITEMS, SHOP, base: assetBase }); mod = m; for (const md of wait) { if (md.root.userData.g3mesh) m.applyBody(md, md.root.userData.g3ap); if (md.root.userData.g3w) m.sync(md, md.root.userData.g3w); } wait.clear(); return m; }).catch(e => { ld = null; throw e; })); }
export function g3Sync(md, ids) { if (mod) return mod.sync(md, ids); md.root.userData.g3w = ids; wait.add(md); loadG3d().catch(() => {}); }
export function g3On(md, ap) { const u = md.root.userData; u.g3ap = ap; if (ap && ap.style === 'mesh') { u.g3mesh = 1; if (mod) mod.applyBody(md, ap); else { md.body.visible = false; wait.add(md); loadG3d().catch(() => { md.body.visible = true; }); } } if (ap && Array.isArray(ap.g3) && ap.g3.length) g3Sync(md, ap.g3); return md; } // any model built from an appearance with gear (menu, previews, MP remotes)
export function g3Tick(g, dt) { if (mod) mod.tick(g, dt); }
if (typeof window !== 'undefined') setTimeout(() => loadG3d().catch(() => {}), 0);

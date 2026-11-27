// v1.120.20 🍀 Luck Boost host (main bundle, tiny). The banner, the start toast and God Mode's 🍀 Luck tab live in lk.js on the assets site (like g3d.js).
import { h, $, clear } from './dom.js';
import { bus } from '../core/events.js';
import * as LK from '../core/luck.js';
import { assetBase } from '../game/g3dHost.js';
import { VERSION } from '../core/version.js';
let ld = null, mod = null, polled = 0;
export const loadLk = () => ld || (ld = import(new URL('../lk.js?v=' + VERSION, new URL(assetBase(), location.href)).href).then(m => { m.init({ h, $, clear, bus, LK }); return mod = m; }).catch(e => { ld = null; throw e; }));
// every status poll: store the server boost (the rolls read it right away) and wake the banner chunk only while a boost exists
export function lkStatus(s) { const b = LK.setServer(s.luck, s.now), p = polled; polled = 1; if (b || mod) loadLk().then(m => m.tick(b, p)).catch(() => {}); }

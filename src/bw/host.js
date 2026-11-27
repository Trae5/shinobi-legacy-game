// v1.120.24g CHOOSE WORLD (Trae, Nov 11 6:32 PM): the world switch in the main bundle (kept tiny). The picker cards, the Bleach world
// and everything in it are the lazy chunk bw.js on the assets host (src/bw/bw.js, built like gk.js). The pick is per device (localStorage slWorld).
import { ckDeps } from '../game/ckHost.js';
import { assetBase } from '../game/g3dHost.js';
import { VERSION } from '../core/version.js';
import { bus } from '../core/events.js';
import { WORLD, inWorld } from '../core/world.js';
import { rollWidget } from '../ui/roll.js';
// v1.122 (Trae, Nov 12 9:54 AM: "put in the first bleach update but lock the worlds button so they can't go to the bleach map"):
// on the live game the Bleach card is locked for players. The test server and the owner (logged in with the owner code) can still go.
const ownerOn = () => { try { return !!(sessionStorage.getItem('shinobi_owner_code_session') || localStorage.getItem('shinobi_owner_login')); } catch (e) { return false; } };
export const bwLocked = () => !/pubtest|localhost/.test(location.hostname) && !ownerOn();
const lockedToast = () => bus.emit('toast', { text: '🔒 The Bleach world is locked for now. Coming soon!', kind: 'warn' });
export const curWorld = () => { if (bwLocked()) return 'naruto'; try { return localStorage.getItem('slWorld') === 'bleach' ? 'bleach' : 'naruto'; } catch (e) { return 'naruto'; } };
export const worldName = () => (curWorld() === 'bleach' ? '⚔️ Bleach' : '🍥 Naruto');
let ld = null; const load = () => ld || (ld = import(new URL('../bw3.js?v=' + VERSION, new URL(assetBase(), location.href)).href).catch(e => { ld = null; throw e; }));
const fail = () => bus.emit('toast', { text: '⚔️ Bleach world could not load (offline?)', kind: 'warn' });
export const pickWorld = (cb) => load().then(m => { const lk = bwLocked(); const o = m.picker(lk ? (id => { if (id === 'bleach') { try { localStorage.setItem('slWorld', 'naruto'); } catch (e) {} lockedToast(); return; } cb && cb(id); }) : cb);
  if (lk && o) { const c = o.querySelector('[data-world=bleach]'); if (c) { c.classList.add('locked'); c.style.filter = 'grayscale(1) brightness(.6)'; c.setAttribute('aria-disabled', 'true'); const sm = c.querySelector('small'); if (sm) sm.textContent = '🔒 Locked · coming soon'; } } return o; }, fail);
export function enterBw(app) { if (app.bw && app.bw.active) return; if (bwLocked()) { lockedToast(); return; } load().then(m => { app.bw = app.bw || m.create(app, { ...ckDeps(), pickWorld, WORLD, inWorld, rollWidget }); if (app.playing) app.bw.enter(); }).catch(fail); }
export const worldTo = (app, id) => { if (id === 'bleach') { app.closeMenu && app.closeMenu(); enterBw(app); } else if (app.bw && app.bw.active) app.bw.exit(); };
export const bwMenu = (e) => curWorld() == 'bleach' && import(new URL('../bwmenu.js?v=' + VERSION, new URL(assetBase(), location.href)).href).then(m => m.title(e), () => {}); // v1.120.30t Bleach world main menu (the normal menu shows until it lands)

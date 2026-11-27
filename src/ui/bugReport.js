// v1.120 REPORT A BUG (Trae, Nov 11 9:01 AM: "create a bug report tab on the google doc and in the game").
// One small panel: a short note (max 500 characters) + an optional category. The game attaches the version, live/test host,
// device, the player's name/clan/level and the last 5 console errors. Reports POST to this site's own worker (/api/bug);
// the owner reads them with action 'bugs' on /api/admin. Opened from Settings (bottom bar) and the menu wheel (outer ring).
// This file stays tiny (it is in the first download): it only keeps the last console errors and loads the panel (site/bug.js, src/ui/bugPanel.js) on first open.
import { VERSION } from '../core/version.js';
import { bus } from '../core/events.js';

// last 5 console errors (console.error, uncaught errors, unhandled promise rejections), installed when the game loads
const errs = [];
const errText = a => { try { return a instanceof Error ? (a.message || String(a)) : typeof a === 'object' ? JSON.stringify(a) : String(a); } catch (e) { return String(a); } };
function keep(s) { s = String(s || '').replace(/\s+/g, ' ').trim().slice(0, 200); if (!s) return; errs.push(s); while (errs.length > 5) errs.shift(); }
if (typeof window !== 'undefined' && !window.__slBugErr) {
  window.__slBugErr = true;
  const ce = console.error.bind(console); console.error = (...a) => { try { keep(a.map(errText).join(' ')); } catch (e) {} return ce(...a); };
  addEventListener('error', e => keep(e && (e.message || (e.error && e.error.message)) || 'error'));
  addEventListener('unhandledrejection', e => keep('unhandled: ' + errText(e && e.reason)));
}
export const bugErrors = () => errs.slice();

let ld = null;
export function openBugReport(app = window.SL) {
  if (!ld) ld = import(new URL('bug.js' + new URL(import.meta.url).search, import.meta.url).href).catch(e => { ld = null; throw e; });
  return ld.then(m => m.openBugPanel(app, { version: VERSION, errs: bugErrors, toast: text => bus.emit('toast', { text }) }))
    .catch(e => { bus.emit('toast', { text: 'Couldn\'t open Report a Bug. Check your connection and try again.' }); });
}

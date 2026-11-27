// v1.120.29t Bleach world intro plugin (lazy chunk bwintro.js beside bw.js on the assets host; nothing in the site bundle).
// Plays the first time a save enters the Bleach world (profile.bw.introSeen, additive), from the Bleach menu (🎬 Replay Intro) any time,
// skippable (Skip ▸, any key, Esc, a tap). Settings → Play intro "Off" stops the automatic play (the replay button still works).
// Under automation it is off unless the URL has ?bwIntro=1 (?bwIntro=auto = the normal first-time rule) (?bwIntroRec=1 is the frame-by-frame capture for the preview video).
import { play, LEN } from './cine.js';
export function attach(api) {
  const app = api.app, q = new URLSearchParams(location.search); let cur = null, held = null;
  const wanted = () => { if (q.get('bwIntro') === '0') return false; if (q.get('bwIntro') === '1' || q.has('bwIntroRec')) return true; if (navigator.webdriver && q.get('bwIntro') !== 'auto') return false; if ((app.settings || {}).intro === 'off') return false; const b = app.profile && app.profile.bw; return !(b && b.introSeen); };
  const mark = () => { const p = app.profile; if (!p) return; if (!p.bw || typeof p.bw !== 'object') p.bw = { v: 1 }; if (!p.bw.introSeen) { p.bw.introSeen = 1; try { api.save(); } catch (e) {} } };
  function start() { if (cur || !api.T3 || !app.renderer) return null; held = app.input ? app.input.enabled : true; if (app.input) { app.input.enabled = false; app.input.releaseLock && app.input.releaseLock(); }
    const p = app.profile || {}; const ap = p.appearance ? { ...p.appearance, village: p.village, rogue: p.rogue ? 1 : 0 } : null;
    try { cur = play({ T3: api.T3, D: api.D, Renderer: app.renderer.constructor, settings: app.settings, isTouch: app.isTouch, appearance: ap, rec: q.has('bwIntroRec'), from: +(q.get('bwIntroAt') || 0) }, finish); } catch (e) { console.warn('bleach intro', e); cur = null; }
    if (!cur) finish(); else mark(); return cur; }
  function finish() { cur = null; if (app.input) app.input.enabled = held !== false; held = null; }
  return {
    onEnter() { if (wanted()) start(); },
    onExit() { if (cur) cur.end(); },
    ui(a) { if (!cur) return false; if (a === 'escape' || a === 'menu') cur.end(); return true; }, // while it plays, menus stay shut
    render() { return !!cur; }, // the world's own frame is skipped under the (opaque) intro
    menu(h, close) { return [h('button', { id: 'bwIntroBtn', onclick: () => { close(); start(); } }, '\uD83C\uDFAC Replay Intro')]; },
    replay: start, get playing() { return !!cur; }, LEN,
  };
}

// Settings view, shared by the main menu and the in-game menu.
// v1.120.13: the panel itself (rows, tabs, the themed frame) lives in the lazy chunk site/set.js (src/ui/settingsPanel.js); this file keeps
// applyHud (used at boot) and a loader with the same renderSettings(root, settings, input) signature, so callers are unchanged.
// v1.117 (Trae: "take inspiration from fortnite settings ... different tabs"): tabs across the top, setting rows on the left
// (arrow selectors, sliders), a description box on the right, and Apply / Reset to Default / Back at the bottom.
// Every row is wired to something real. Changes preview live; Apply saves them; Back (or closing) without Apply undoes them.
import { h, clear, keyName } from './dom.js';
import { ACTION_LABELS, DEFAULT_KEYS, saveSettings, saveMenuStyle, defaultSettings, listSlots, currentSlot, SLOT_COUNT, slotUnlocked, rankOf } from '../core/state.js';
import { bus } from '../core/events.js';
import { EXTRA_KEYS, EXTRA_LABELS, withExtra } from '../core/keysExtra.js';
import { sfx } from '../game/audio.js';
import { MP_URL, loadMpx } from '../game/multiplayer.js';
import { openBugReport } from './bugReport.js'; // v1.120 Report a Bug
import { exitToMenu } from './exitGame.js'; // v1.120.13

// v1.116 HUD & mobile control customization (+ v1.117 brightness and the FPS counter)
let fpsEl = null, fpsRaf = 0;
export function applyHud(s) { const r = document.documentElement.style; r.setProperty('--hudScale', s.hudScale || 1); r.setProperty('--tScale', s.touchSize || 1); r.setProperty('--tAlpha', s.touchAlpha ?? 1);
  document.body.classList.toggle('noMM', s.showMinimap === false); document.body.classList.toggle('noTrack', s.showTracker === false); document.body.classList.toggle('noWP', s.waypoint === false);
  const cv = document.getElementById('game'); if (cv) cv.style.filter = (s.brightness || 1) !== 1 ? `brightness(${s.brightness})` : '';
  if (s.showFps && !fpsEl) { fpsEl = h('div', { id: 'fpsBox' }); document.body.append(fpsEl); let n = 0, t0 = performance.now(); const loop = (t) => { n++; if (t - t0 >= 1000) { fpsEl.textContent = Math.round(n * 1000 / (t - t0)) + ' FPS' + (window.SL && SL.perf ? ' · ' + SL.perf.label() : ''); n = 0; t0 = t; } fpsRaf = requestAnimationFrame(loop); }; fpsRaf = requestAnimationFrame(loop); }
  if (!s.showFps && fpsEl) { cancelAnimationFrame(fpsRaf); fpsEl.remove(); fpsEl = null; } }
// v1.120.13 row registry: slSettingsRows.add('video' | 'game' | 'audio' | 'controls' | 'server' | 'account', kit => row or [rows]).
// kit = { row, pick, onoff, slide, act, info, settings, h }; the rows are added after that tab's built-in rows.
export const settingsRows = globalThis.slSettingsRows = { rows: {}, add(tab, fn) { (this.rows[tab] = this.rows[tab] || []).push(fn); } };
let setChunk = null;
const X = { h, clear, keyName, ACTION_LABELS, DEFAULT_KEYS, saveSettings, saveMenuStyle, defaultSettings, listSlots, currentSlot, SLOT_COUNT, slotUnlocked, rankOf, bus, EXTRA_KEYS, EXTRA_LABELS, withExtra, sfx, MP_URL, loadMpx, openBugReport, applyHud, exitToMenu, rows: settingsRows };
export function renderSettings(root, settings, input) {
  clear(root); root.append(h('div', { class: 'fsLoad' }, 'Loading settings…'));
  (setChunk = setChunk || import(new URL('set.js' + new URL(import.meta.url).search, import.meta.url).href).catch(e => { setChunk = null; throw e; }))
    .then(m => m.renderSettingsPanel(X, root, settings, input))
    .catch(e => { console.warn('settings chunk', e); clear(root).append(h('div', { class: 'fsLoad' }, 'Settings could not load. ', h('button', { class: 'btn small', onclick: () => renderSettings(root, settings, input) }, 'Retry'))); });
}

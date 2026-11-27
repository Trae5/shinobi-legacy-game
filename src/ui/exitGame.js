// v1.120.13 Exit to main menu (Trae, Nov 11 12:46 PM: "also add the exit button back in game menu so we can go back to the main menu
// also use the new UI"). A crimson button in the in-game menu header + Settings, a small themed confirm, then app.quitToMenu() (it saves first).
import { h } from './dom.js';
import { sfx } from '../game/audio.js';
export function exitToMenu(app) {
  app = app || window.SL; if (!app || !app.quitToMenu || document.getElementById('slConf')) return;
  const close = () => { o.remove(); removeEventListener('keydown', key, true); };
  const go = () => { sfx.ui(); close(); if (app.autosave) app.autosave(); app.quitToMenu(); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } else if (e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); go(); } };
  const o = h('div', { class: 'slConf', id: 'slConf', role: 'dialog', 'aria-label': 'Exit to main menu' },
    h('div', { class: 'slConfC' }, h('b', {}, 'Exit to Main Menu?'), h('p', {}, 'Your game is saved first.'),
      h('div', { class: 'slConfB' }, h('button', { class: 'btn', id: 'slConfNo', onclick: () => { sfx.ui(); close(); } }, 'Cancel'), h('button', { class: 'btn primary', id: 'slConfOk', onclick: go }, '⏏ Save & Exit'))));
  o.addEventListener('pointerdown', e => { if (e.target === o) close(); }); addEventListener('keydown', key, true); (document.getElementById('ui') || document.body).append(o); sfx.ui();
}
export const exitBtn = (app) => h('button', { class: 'gmExit', id: 'gmExit', title: 'Exit to main menu', 'aria-label': 'Exit to main menu', onclick: () => exitToMenu(app) }, h('i', {}, '⏏'), h('span', {}, 'Exit to Main Menu'));

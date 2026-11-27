// v1.120 roll confirm (Trae, Nov 11 7:43 AM: "if you press roll it asked sum like are yu sure yu want to roll").
// A small dialog in the game's modal style. Resolves true (yes) / false (no, ×, Esc, tap outside). Touch + PC.
import { h, $ } from './dom.js';
import { sfx } from '../game/audio.js';

export function askConfirm({ title = 'Are you sure?', text = '', yes = 'Roll', no = 'Cancel', danger = true, id = 'rollConfirm' } = {}) {
  const old = $('#' + id); if (old) old.remove();
  return new Promise(res => {
    let done = false; const fin = (v) => { if (done) return; done = true; document.removeEventListener('keydown', key, true); m.classList.remove('show'); setTimeout(() => m.remove(), 60); try { sfx.ui(); } catch (e) {} res(v); };
    const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fin(false); } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); fin(true); } };
    const m = h('div', { class: 'modal rcModal', id, role: 'alertdialog', 'aria-label': title, onclick: (e) => { if (e.target === m) fin(false); } },
      h('div', { class: 'card rcCard' }, h('header', {}, h('h2', {}, title), h('button', { class: 'x', 'aria-label': 'Close', onclick: () => fin(false) }, '×')),
        h('div', { class: 'body' }, h('p', { class: 'rcText' }, text),
          h('div', { class: 'row rcRow' }, h('button', { class: 'btn', id: id + 'No', onclick: () => fin(false) }, no), h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), id: id + 'Yes', onclick: () => fin(true) }, yes)))));
    document.addEventListener('keydown', key, true);
    $('#ui').append(m); requestAnimationFrame(() => m.classList.add('show'));
  });
}

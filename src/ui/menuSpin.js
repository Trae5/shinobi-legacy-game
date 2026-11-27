// v1.120.1 MAIN MENU SPIN (Trae, Nov 11 9:39 AM: "it should be a tab for clans than elements i shouldn't have to go in game to spin").
// Main menu → 🎲 SPIN opens one panel with two tabs, CLANS | ELEMENTS. Each tab is the SAME roll UI as in game (Menu → Bloodline):
// panels.js rerollBody (manual clan reroll + clan Auto Roll) and elementRollView.js elementRollBody (2 element slots, manual + Auto),
// so the costs, odds, the Legendary+ "are you sure" confirm and the auto-stop rules are the in-game ones. Nothing is forked here.
// It works on the selected save slot (the one PLAY continues): every roll is saved straight into that slot (additive fields only).
import { h, $, clear } from './dom.js';
import { modal, slotPicker } from './screens.js';
import { sfx } from '../game/audio.js';
import { CLANS, ELEMENTS } from '../core/data.js';
import { TIER_COLORS } from '../core/rinData.js';
import { loadSlot, currentSlot, setSlot, save, invCount, rankOf } from '../core/state.js';
import { tierOf } from './roll.js';
import * as ER from '../core/elementRoll.js';
import { rerollBody } from './panels.js';
import { elementRollBody } from './elementRollView.js';

export function openMenuSpin({ onClose, onCreate } = {}) {
  const slot = currentSlot(); const p = loadSlot(slot);
  if (!p) {
    const b = h('div', { class: 'msBody', id: 'msEmpty' }, h('p', { class: 'muted' }, 'This slot has no shinobi yet. Create one first, then spin your clan and elements here.'),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', id: 'msCreate', onclick: () => { sfx.ui(); m.close(); if (onCreate) slotPicker({ mode: 'create', onPick: () => onCreate() }); } }, '✦ New shinobi')));
    const m = modal('menuSpinModal', '🎲 Spin', b); return m;
  }
  ER.ensureElements(p);
  const before = JSON.stringify([p.clan, p.elements]);
  const head = h('div', { class: 'msHead', id: 'msHead' });
  const paintHead = () => {
    const c = CLANS[p.clan] || {}; const t = tierOf(p.clan);
    clear(head).append(
      h('div', { class: 'msWho' }, h('b', {}, p.name), h('span', { class: 'muted' }, ` · Slot ${slot + 1} · Lv ${p.level} ${rankOf(p)}`)),
      h('div', { class: 'msNow' },
        h('span', { class: 'msPill', id: 'msClan', 'data-msclan': p.clan, style: { borderColor: TIER_COLORS[t] || '#888' } }, h('small', {}, 'Clan '), h('b', { style: { color: c.color || '#fff' } }, c.name || p.clan), h('small', { style: { color: TIER_COLORS[t] } }, ' ' + (t || ''))),
        ...[0, 1].map(i => { const e = p.elements[i]; return h('span', { class: 'msPill', 'data-msel': String(i), 'data-msval': e || '', style: { borderColor: e ? TIER_COLORS[ER.elTier(e)] : '' } }, h('small', {}, `Element ${i + 1} `), e ? h('b', { style: { color: ELEMENTS[e].color } }, ER.EL_ICON[e] + ' ' + ELEMENTS[e].name.replace(' Release', '')) : h('b', { class: 'muted' }, '—')); })),
      h('div', { class: 'msNow msLeft' }, h('span', { id: 'msClanSpins' }, `🎲 Clan Spins: ${invCount(p, 'clanspin')}`), h('span', { id: 'msElSpins' }, `🌀 Element Spins: ${invCount(p, 'elementspin')}`)));
  };
  // the selected slot is written in place; the selected slot itself never changes
  const put = () => { const cur = currentSlot(); setSlot(slot); const ok = save(p); setSlot(cur); paintHead(); return ok; };
  const app = { profile: p, game: null, playing: false, menuSpin: true, saveNow: () => put(), autosave: () => put() };
  const panes = {}; const make = { clans: () => rerollBody(app, paintHead), elements: () => elementRollBody(app, paintHead, p.elements[0] ? (p.elements[1] ? 0 : 1) : 0) };
  const paneBox = h('div', { class: 'msPanes' });
  const busy = () => Object.values(panes).some(x => (x.auto && x.auto.busy && x.auto.busy()) || (x.busy && x.busy()) || (x.widget && x.widget.state && x.widget.state.rolling));
  const tabs = h('div', { class: 'msTabs', role: 'tablist' });
  const go = (k) => {
    if (!panes[k]) { panes[k] = make[k](); panes[k].body.dataset.mspane = k; paneBox.append(panes[k].body); }
    for (const [kk, x] of Object.entries(panes)) x.body.style.display = kk === k ? '' : 'none';
    tabs.querySelectorAll('button').forEach(b => { const on = b.dataset.mstab === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
  };
  tabs.append(...[['clans', '🎲 CLANS'], ['elements', '🌀 ELEMENTS']].map(([k, l]) => h('button', { class: 'msTab', role: 'tab', 'data-mstab': k, id: 'msTab_' + k, onclick: () => { if (busy()) return; sfx.ui(); go(k); } }, l)));
  paintHead();
  const body = h('div', { class: 'msBody' }, head, tabs, paneBox, h('p', { class: 'muted msFoot' }, 'Same odds and costs as in game. Every spin is saved to this slot right away. Earn spins each rank-up or buy them from Old Man Tetsu.'));
  go('clans');
  const m = modal('menuSpinModal', '🎲 Spin', body, { wide: true, onClose: () => {
    for (const x of Object.values(panes)) { try { if (x.auto && x.auto.busy && x.auto.busy()) x.auto.stop(); if (x.stop) x.stop(); } catch (e) {} }
    try { put(); } catch (e) {}
    const changed = JSON.stringify([p.clan, p.elements]) !== before; if (onClose) onClose(changed); } });
  m.__spin = { profile: p, slot, go, busy };
  return m;
}

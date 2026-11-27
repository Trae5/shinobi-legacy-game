// v1.117.1 (Trae, Nov 10 2:50 PM): the main-menu INVENTORY / STATS / CLANS buttons open a read-only view of a save slot.
// Nothing here starts the game, writes a save or changes the selected slot: it only parses the slot's saved data.
import { h, $, clear } from './dom.js';
import { modal } from './screens.js';
import { sfx } from '../game/audio.js';
import { CLANS, JUTSU, ITEMS, VILLAGES } from '../core/data.js';
import { TIER_COLORS } from '../core/rinData.js';
import { odds } from '../core/roll.js';
import { DBZ_ON } from '../core/dbz.js';
import { loadSlot, currentSlot, SLOT_COUNT, derived, xpForLevel, rankOf, ownedEyes } from '../core/state.js';

const TITLES = { inventory: 'Inventory', stats: 'Stats', clans: 'Clans' };
const vName = (id) => (VILLAGES[id] && VILLAGES[id].name) || ({ leaf: 'Hidden Leaf', sand: 'Hidden Sand', mist: 'Hidden Mist', cloud: 'Hidden Cloud', stone: 'Hidden Stone' })[id] || id || '—';
const fmt = (n, d = 0) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString();
function readSlot(i) { try { return loadSlot(i); } catch (e) { return null; } }

function invView(p) {
  if (!p) return h('div', { class: 'pkEmpty' }, 'Empty slot');
  const eq = p.equipment || {};
  const eqRow = h('div', { class: 'pkEq' }, ...['weapon', 'armor', 'head', 'feet'].map(s => { const it = eq[s] && ITEMS[eq[s]];
    return h('div', { class: 'pkEqS' + (it ? '' : ' none') }, h('small', {}, s.charAt(0).toUpperCase() + s.slice(1)), h('b', {}, it ? (it.icon || '') + ' ' + it.name : '—')); }));
  const ids = Object.keys(p.inventory || {}).filter(id => ITEMS[id] && p.inventory[id] > 0);
  const grid = ids.length ? h('div', { class: 'pkGrid', id: 'pkItems' }, ...ids.map(id => { const it = ITEMS[id];
    return h('div', { class: 'pkItem r-' + (it.rarity || 'common'), title: it.desc || '' }, h('span', { class: 'pkIc' }, it.icon || '•'), h('b', {}, it.name), h('span', { class: 'pkN' }, '×' + fmt(p.inventory[id]))); }))
    : h('div', { class: 'pkEmpty small' }, 'No items yet');
  return h('div', {}, h('div', { class: 'pkRyo' }, '💰 ', h('b', {}, fmt(p.ryo || 0)), ' ryo'), h('h4', {}, 'Equipped'), eqRow, h('h4', {}, `Items (${ids.length})`), grid);
}
function statsView(p) {
  if (!p) return h('div', { class: 'pkEmpty' }, 'Empty slot');
  let d = null; try { d = derived(JSON.parse(JSON.stringify(p))); } catch (e) { d = null; }
  const c = CLANS[p.clan] || {}; const need = xpForLevel(p.level || 1); const a = (d && d.attrs) || p.attrs || {};
  const kv = (k, v) => h('div', { class: 'pkKv' }, h('span', {}, k), h('b', {}, v));
  const eyes = (() => { try { return ownedEyes(p); } catch (e) { return []; } })();
  return h('div', {},
    h('div', { class: 'pkHead' }, h('b', { style: { color: c.color || '#fff' } }, p.name || 'Shinobi'), ` · Level ${p.level} · ${rankOf(p)}`),
    h('div', { class: 'pkSub muted' }, `${c.name || p.clan} · ${vName(p.village)} · ${fmt(p.xp || 0)} / ${fmt(need)} XP · ${p.points || 0} stat points unspent`),
    h('h4', {}, 'Attributes'), h('div', { class: 'pkKvs', id: 'pkAttrs' }, kv('💪 Strength', fmt(a.str || 0)), kv('🔷 Chakra', fmt(a.chk || 0)), kv('⚡ Agility', fmt(a.agi || 0)), kv('❤ Vitality', fmt(a.vit || 0))),
    d ? h('h4', {}, 'Combat') : null,
    d ? h('div', { class: 'pkKvs' }, kv('Max health', fmt(d.maxHp)), kv('Max chakra', fmt(d.maxChakra)), kv('Max stamina', fmt(d.maxStamina)), kv('Melee damage', '×' + fmt(d.meleeMul, 2)), kv('Jutsu damage', '×' + fmt(d.jutsuMul, 2)), kv('Crit chance', fmt(d.crit * 100, 1) + '%'), kv('Speed', fmt(d.speed, 1)), kv('Chakra regen', fmt(d.chakraRegen, 1) + '/s')) : null,
    h('h4', {}, 'Record'), h('div', { class: 'pkKvs' }, kv('Kills', fmt(p.kills || 0)), kv('Boss kills', fmt(p.bossKills || 0)), kv('Missions done', fmt(((p.missions || {}).done || []).length)), kv('Play time', fmt((p.playSeconds || 0) / 3600, 1) + ' h'), kv('Eyes', eyes.length ? eyes.join(', ') : 'None yet'), kv('Jutsu slots', (p.jutsuSlots || []).map(j => JUTSU[j] ? JUTSU[j].name : j).join(' · ') || '—')));
}
function clanRow(o, mine) {
  const c = CLANS[o.id]; const sig = c.signature && JUTSU[c.signature];
  return h('div', { class: 'pkClan' + (mine ? ' mine' : ''), 'data-clan': o.id, style: { borderColor: TIER_COLORS[o.tier] } },
    h('div', { class: 'pkClanH' }, h('b', { style: { color: c.color } }, c.name), h('span', { class: 'pill', style: { background: TIER_COLORS[o.tier], color: '#111' } }, o.tier), h('span', { class: 'muted' }, ` ${+o.pct.toFixed(o.pct < 0.1 ? 3 : 2)}% · 1 in ${o.oneIn.toLocaleString()}`), c.world === 'bleach' ? h('span', { class: 'pill' }, '⚔️ Bleach world') : null, mine ? h('span', { class: 'pkMine' }, '★ YOUR CLAN') : null),
    h('div', { class: 'pkClanD' }, c.passive ? h('span', {}, h('b', {}, c.passive.name + ': '), c.passive.desc) : null, sig ? h('span', {}, ' · ', h('b', {}, (sig.icon || '') + ' ' + sig.name)) : null));
}
function clansView(p) {
  // v1.120.26t: ninja-world clans, then (test hosts, where the Bleach world exists) the Bleach-world clans tagged; odds are per world. Owned ones always show.
  const all = [...odds('naruto'), ...(DBZ_ON ? odds('bleach') : [])].filter(o => CLANS[o.id]); // only clans this build can roll
  const mine = p && all.find(o => o.id === p.clan), bc = p && p.bleach && p.bleach.clan !== p.clan && all.find(o => o.id === p.bleach.clan);
  return h('div', {}, p ? null : h('div', { class: 'pkEmpty small' }, 'Empty slot · showing every clan'),
    mine ? clanRow(mine, true) : (p && CLANS[p.clan] ? h('div', { class: 'pkClan mine' }, h('b', {}, CLANS[p.clan].name), h('span', { class: 'pkMine' }, '★ YOUR CLAN')) : null), bc ? clanRow(bc, true) : null,
    h('h4', {}, `All clans (${all.length})`), h('div', { id: 'pkClans' }, ...all.map(o => clanRow(o, false))));
}
export function openMenuPeek(kind) {
  let slot = currentSlot(); const body = h('div', { class: 'pk', id: 'menuPeek', 'data-kind': kind });
  const tabs = h('div', { class: 'pkTabs', role: 'tablist' }); const slotsEl = h('div', { class: 'pkSlots', id: 'pkSlots' }); const view = h('div', { class: 'pkView', id: 'pkView' });
  const draw = () => {
    clear(tabs); for (const k of ['inventory', 'stats', 'clans']) tabs.append(h('button', { class: 'btn small' + (k === kind ? ' primary' : ''), 'data-pk': k, role: 'tab', 'aria-selected': String(k === kind), onclick: () => { sfx.ui(); kind = k; body.dataset.kind = k; m.querySelector('header h2').textContent = TITLES[k]; draw(); } }, TITLES[k]));
    clear(slotsEl); for (let i = 0; i < SLOT_COUNT; i++) { const s = readSlot(i); slotsEl.append(h('button', { class: 'pkSlot' + (i === slot ? ' on' : '') + (s ? '' : ' empty'), 'data-pkslot': String(i), onclick: () => { sfx.ui(); slot = i; draw(); } }, h('small', {}, 'Slot ' + (i + 1)), h('b', {}, s ? s.name : 'Empty'))); }
    const p = readSlot(slot); clear(view); view.append(kind === 'inventory' ? invView(p) : kind === 'stats' ? statsView(p) : clansView(p));
  };
  body.append(tabs, slotsEl, view, h('div', { class: 'pkFoot' }, h('button', { class: 'btn', id: 'pkBack', onclick: () => { sfx.ui(); m.close(); } }, '◂ Back to menu')));
  const m = modal('menuPeekModal', TITLES[kind], body, { wide: true }); draw();
  return m;
}

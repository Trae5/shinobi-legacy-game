// Main menu, credits, settings modal and the character creator (with live 3D preview).
import * as THREE from 'three';
import { VERSION } from '../core/version.js';
import { h, $, clear } from './dom.js';
import { CLANS, VILLAGES, HAIRSTYLES, HAIR_COLORS, EYE_COLORS, OUTFIT_COLORS, HEADBANDS, JUTSU, LOOK, SKIN_TONES } from '../core/data.js';
import { load, rankOf, xpForLevel, listSlots, slotUnlocked, setSlot, currentSlot, deleteSave, SLOT_COUNT, SLOT_UNLOCK_RANK, loadSlot, save, changeClan, removeItem, invCount } from '../core/state.js';
import { buildCharacter } from '../game/character.js';
import { menuStage } from './menuStage.js';
import { renderSettings } from './settingsView.js';
import { sfx } from '../game/audio.js';
import { rollWidget, clanCard } from './roll.js';
// v1.102 (Trae): once a new slot's clan is rolled you can't back out / refresh for fresh rolls — you must finish it
export const PENDING_KEY = 'shinobi_legacy_pending_create';
export function getPending() { try { return JSON.parse(localStorage.getItem(PENDING_KEY) || 'null'); } catch (e) { return null; } }
const setPending = v => { try { v ? localStorage.setItem(PENDING_KEY, JSON.stringify(v)) : localStorage.removeItem(PENDING_KEY); } catch (e) {} };
import { FREE_REROLLS } from '../core/rinData.js';
import { loadMpx, MP_URL } from '../game/multiplayer.js';
import { SAVE_EPOCH } from '../core/wipe.js';
import { pickWorld, worldName, bwMenu } from '../bw/host.js';

export function modal(id, title, bodyEl, { onClose, wide } = {}) {
  let m = $('#' + id); if (m) m.remove();
  const close = () => { m.classList.remove('show'); if (onClose) onClose(); };
  m = h('div', { class: 'modal', id, role: 'dialog', 'aria-label': title },
    h('div', { class: 'card', style: wide ? { width: 'min(980px,100%)' } : {} }, h('header', {}, h('h2', {}, title), h('button', { class: 'x', 'aria-label': 'Close', onclick: () => { sfx.ui(); close(); } }, '×')), h('div', { class: 'body' }, bodyEl)));
  $('#ui').append(m); requestAnimationFrame(() => m.classList.add('show')); m.close = close; return m;
}

// v1.117 (Trae: "players can go to their slots edit it and reroll"): edit one slot from the main menu. Rerolls are that slot's own
// Clan Spin Scrolls (bought in the shop or earned by ranking up while playing it), same odds as character creation.
function slotEditor(i, redraw) {
  const p = loadSlot(i); if (!p) return; const cur = currentSlot();
  const put = () => { setSlot(i); const ok = save(p); setSlot(cur); return ok; };
  const name = h('input', { id: 'seName', maxlength: '16', value: p.name, autocomplete: 'off', 'aria-label': 'Name' });
  const msg = h('p', { class: 'muted', id: 'seMsg' }); const rr = h('b', { id: 'seRr' }); const cl = h('b', { id: 'seClan' });
  const paint = () => { rr.textContent = `🎲 Rerolls: ${invCount(p, 'clanspin')}`; cl.textContent = (CLANS[p.clan] || {}).name || p.clan; };
  const w = rollWidget({ spins: 0, firstFree: true, label: '🎲 Use 1 reroll', canRoll: () => invCount(p, 'clanspin') > 0, current: () => p.clan,
    beforeRoll: () => { removeItem(p, 'clanspin', 1); put(); paint(); return true; },
    onResult: (id) => { const was = p.clan; changeClan(p, id); put(); paint(); msg.textContent = id === was ? `Same clan again: ${CLANS[id].name}.` : `Slot ${i + 1} is now ${CLANS[id].name}. Saved.`; w.state.first = true; w.paint(); } });
  const warn = p.clan === 'rin' && !(p.rin && p.rin.adminGranted) ? 'Rerolling away from Rin removes the Rinshōgan, Rin techniques and Rin mission progress.' : p.clan === 'vex' ? 'Rerolling away from Vex removes it, its techniques and God of the Void.' : '';
  paint();
  const body = h('div', { class: 'slotEd' }, h('div', { class: 'seHead' }, h('span', {}, `Slot ${i + 1} · Lv ${p.level} ${rankOf(p)} · ${(VILLAGES[p.village] || {}).name || p.village}`)),
    h('label', {}, 'Name'), h('div', { class: 'row' }, name, h('button', { class: 'btn small', id: 'seRename', onclick: () => { const v = name.value.trim(); if (!/^[\p{L}\p{N} '-]{2,16}$/u.test(v)) { msg.textContent = 'Names are 2 to 16 letters or numbers.'; return; } p.name = v; put(); sfx.ui(); msg.textContent = `Renamed to ${v}. Saved.`; } }, 'Save name')),
    h('div', { class: 'row' }, h('span', {}, 'Clan: '), cl, rr), warn ? h('p', { class: 'muted' }, warn) : null,
    h('p', { class: 'muted' }, 'Buy more rerolls (Clan Spin Scrolls) at the shop while playing this slot, or earn one each rank-up. Each slot keeps its own.'), w.el, msg);
  modal('slotEdModal', `Edit ${p.name}`, body, { onClose: () => redraw && redraw() });
}

// v1.101 save slots picker: 3 free + 2 locked until one of your shinobi reaches Kage rank.
export function slotPicker({ mode, onPick }) {
  const body = h('div', { class: 'slotGrid' });
  const draw = () => {
    clear(body); const slots = listSlots(); const cur = currentSlot();
    for (let i = 0; i < SLOT_COUNT; i++) {
      const p = slots[i], open = slotUnlocked(i, slots);
      const card = h('div', { class: 'slotCard' + (p ? ' full' : '') + (open ? '' : ' locked') + (i === cur && p ? ' cur' : ''), 'data-slot-i': String(i) });
      card.append(h('div', { class: 'slotN' }, `Slot ${i + 1}`));
      if (!open) { card.append(h('div', { class: 'slotLock' }, '🔒'), h('div', { class: 'slotInfo muted' }, `Unlocks when any of your shinobi reaches ${SLOT_UNLOCK_RANK.replace('-level', '')} rank`)); body.append(card); continue; }
      if (p) {
        card.append(h('div', { class: 'slotName' }, p.name), h('div', { class: 'slotInfo' }, `Lv ${p.level} · ${rankOf(p)}`), h('div', { class: 'slotInfo muted' }, `${(CLANS[p.clan] || {}).name || p.clan} · ${(VILLAGES[p.village] || {}).name || p.village}`), h('div', { class: 'slotInfo', 'data-slot-rr': String(i) }, `🎲 Rerolls: ${invCount(p, 'clanspin')}`));
        const acts = h('div', { class: 'slotActs' },
          h('button', { class: 'btn primary small', 'data-slot-play': String(i), onclick: () => { sfx.ui(); setSlot(i); m.close(); onPick(i, mode === 'create' ? 'overwrite' : 'play'); } }, mode === 'create' ? 'Replace' : '▶ Play'),
          window.SL && window.SL.playing ? null : h('button', { class: 'btn small', 'data-slot-edit': String(i), onclick: () => { sfx.ui(); slotEditor(i, draw); } }, '✎ Edit'),
          h('button', { class: 'btn small', 'aria-label': `Delete slot ${i + 1}`, onclick: () => { if (confirm(`Delete ${p.name} in slot ${i + 1}? This can't be undone.`)) { sfx.ui(); deleteSave(i); draw(); } } }, '🗑'));
        card.append(acts);
      } else {
        if (mode === 'create') card.append(h('div', { class: 'slotName muted' }, 'Empty'), h('div', { class: 'slotActs' }, h('button', { class: 'btn small', 'data-slot-new': String(i), onclick: () => { sfx.ui(); setSlot(i); m.close(); onPick(i, 'new'); } }, '✦ Create')));
        else card.append(h('div', { class: 'slotName muted' }, 'Empty'), h('div', { class: 'slotInfo muted', 'data-slot-empty': String(i) }, 'Create a character from Character Creation on the main menu')); // v1.117 (Trae): Save Slots never starts a new character
      }
      body.append(card);
    }
  };
  draw();
  const m = modal('slotModal', mode === 'create' ? 'Choose a slot for your new shinobi' : 'Choose your shinobi', body, { wide: true });
  return m;
}

// v1.101 (Trae): show the clan as the last name, e.g. "Kai Uchiha"
// v1.120.2 (Trae 10:14 AM): the menu card shows the clan's family name in gold right after the name (same text as fullName)
function nameParts(p) { const f = fullName(p); return f === p.name ? [f] : [p.name, h('span', { class: 'mm3Sur' }, f.slice(p.name.length))]; }
export function fullName(p) { const c = CLANS[p.clan]; const ln = c ? String(c.name).replace(/\s*clan$/i, '').trim() : ''; return ln && !p.name.toLowerCase().endsWith(ln.toLowerCase()) ? `${p.name} ${ln}` : p.name; }

// v1.107 animated menu background (Trae, Nov 9: "animate the background, it's so bland"): embers, falling petals, drifting mist and light shafts drawn over the art. Pointer-events off, so the art hotspots stay exact.
export function menuFx(host) {
  const c = document.createElement('canvas'); c.id = 'menuFx'; host.prepend(c);
  const g = c.getContext('2d'); let W = 0, H = 0, dpr = 1, raf = 0, last = performance.now();
  const reduce = matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fit = () => { dpr = Math.min(2, devicePixelRatio || 1); W = c.width = Math.round(innerWidth * dpr); H = c.height = Math.round(innerHeight * dpr); };
  fit(); addEventListener('resize', fit);
  const R = Math.random, N = reduce ? 0 : 1;
  const embers = Array.from({ length: 46 * N }, () => ({ x: R(), y: R(), v: 0.02 + R() * 0.05, s: 0.6 + R() * 1.8, w: R() * 6.28, a: 0.4 + R() * 0.6 }));
  const petals = Array.from({ length: 18 * N }, () => ({ x: R(), y: R(), v: 0.03 + R() * 0.04, s: 3 + R() * 4, r: R() * 6.28, vr: (R() - 0.5) * 2, w: R() * 6.28 }));
  const mist = Array.from({ length: 5 * N }, (_, i) => ({ x: R(), y: 0.55 + R() * 0.4, r: 0.25 + R() * 0.25, v: 0.006 + R() * 0.01 }));
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
    g.clearRect(0, 0, W, H);
    // light shafts
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { const x = W * (0.55 + i * 0.14) + Math.sin(t * 0.2 + i) * W * 0.02; const gr = g.createLinearGradient(x, 0, x - W * 0.18, H); const a = 0.05 + 0.03 * Math.sin(t * 0.5 + i * 2); gr.addColorStop(0, `rgba(255,120,90,${a})`); gr.addColorStop(1, 'rgba(255,120,90,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - W * 0.03, 0); g.lineTo(x + W * 0.03, 0); g.lineTo(x - W * 0.12, H); g.lineTo(x - W * 0.26, H); g.closePath(); g.fill(); }
    // mist
    g.globalCompositeOperation = 'source-over';
    for (const m of mist) { m.x += m.v * dt; if (m.x > 1.3) m.x = -0.3; const rg = g.createRadialGradient(m.x * W, m.y * H, 0, m.x * W, m.y * H, m.r * W); rg.addColorStop(0, 'rgba(200,190,230,0.07)'); rg.addColorStop(1, 'rgba(200,190,230,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
    // embers
    g.globalCompositeOperation = 'lighter';
    for (const e of embers) { e.y -= e.v * dt; e.w += dt * 1.5; if (e.y < -0.02) { e.y = 1.02; e.x = R(); } const x = (e.x + Math.sin(e.w) * 0.01) * W, y = e.y * H, s = e.s * dpr; const fl = 0.6 + 0.4 * Math.sin(t * 6 + e.w * 3);
      const rg = g.createRadialGradient(x, y, 0, x, y, s * 4); rg.addColorStop(0, `rgba(255,190,110,${e.a * fl})`); rg.addColorStop(0.4, `rgba(255,90,40,${e.a * fl * 0.5})`); rg.addColorStop(1, 'rgba(255,60,20,0)'); g.fillStyle = rg; g.fillRect(x - s * 4, y - s * 4, s * 8, s * 8); }
    // petals
    g.globalCompositeOperation = 'source-over';
    for (const p of petals) { p.y += p.v * dt; p.w += dt; p.r += p.vr * dt; if (p.y > 1.05) { p.y = -0.05; p.x = R(); } const x = (p.x + Math.sin(p.w) * 0.03) * W, y = p.y * H, s = p.s * dpr;
      g.save(); g.translate(x, y); g.rotate(p.r); g.scale(1, 0.55 + 0.45 * Math.sin(p.w * 2)); g.fillStyle = 'rgba(255,150,185,0.75)'; g.beginPath(); g.ellipse(0, 0, s, s * 0.55, 0, 0, 6.28); g.fill(); g.restore(); }
    if (c.isConnected) raf = requestAnimationFrame(frame); else removeEventListener('resize', fit);
  }
  if (!reduce) raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); c.remove(); };
}

// v1.117 NEW MAIN MENU (Trae's mockup, Nov 10): painted art behind a live menu — brush-stroke buttons down the left
// (Play · Inventory · Stats · Clans · Settings + Slots / New / Cloud / Credits), the player card top-right, the update card
// with Read More, live Players Online and the version. Settings → Game → Main menu style "Classic" still gives the old menu.
const MM_IC = {
  play: '<svg viewBox="0 0 24 24"><path d="M6 3.5v17l14-8.5z"/></svg>',
  inv: '<svg viewBox="0 0 24 24"><path d="M9 4h6v2h2.5A2.5 2.5 0 0 1 20 8.5V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8.5A2.5 2.5 0 0 1 6.5 6H9zm2 0v2h2V4zM8 12v2h8v-2z"/></svg>',
  stats: '<svg viewBox="0 0 24 24"><path d="M4 20V11h3.5v9zm6.25 0V4h3.5v16zM16.5 20v-6H20v6z"/></svg>',
  clans: '<svg viewBox="0 0 24 24"><path d="M12 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM5.5 7a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zm13 0a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM12 11.5c3.3 0 6 1.9 6 4.3V19H6v-3.2c0-2.4 2.7-4.3 6-4.3zM1 19v-2.4c0-1.6 1.6-2.9 3.7-3.3A5.4 5.4 0 0 0 4 15.8V19zm22 0h-3v-3.2c0-.9-.3-1.7-.7-2.5 2.1.4 3.7 1.7 3.7 3.3z"/></svg>',
  set: '<svg viewBox="0 0 24 24"><path d="M5 3h12a3 3 0 0 1 0 6h-1v9a3 3 0 0 1-3 3H6a3 3 0 0 1 0-6h1V6a3 3 0 0 0-2-3zm4 3v9h4a3 3 0 0 1 1 .2V9H9.8A3 3 0 0 0 9 6zm-3 11a1 1 0 0 0 0 2h7.2a3 3 0 0 1-.2-2z"/></svg>',
  slot: '<svg viewBox="0 0 24 24"><path d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z" opacity=".95"/></svg>',
  spin: '<svg viewBox="0 0 24 24"><path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2.5 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM7.5 15a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/></svg>', // v1.120.1 main-menu Spin
  cloud: '<svg viewBox="0 0 24 24"><path d="M7 19a5 5 0 0 1-.6-9.96A6.5 6.5 0 0 1 19 9.5a4.75 4.75 0 0 1-.5 9.5H7zm5-10.5-4 4h3v4h2v-4h3z"/></svg>',
  ppl: '<svg viewBox="0 0 24 24"><path d="M9 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm7.5 1.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM9 12.5c3.9 0 7 1.8 7 4.2V20H2v-3.3c0-2.4 3.1-4.2 7-4.2zm8.5.6c2.6.3 4.5 1.6 4.5 3.3V20h-4.5v-3.3c0-1.4-.7-2.6-1.9-3.5z"/></svg>',
};
const svgI = (k) => { const s = h('i', { class: 'mm2I', 'aria-hidden': 'true' }); s.innerHTML = MM_IC[k]; return s; };
export function mainMenu(opts) { window.__mmRerender = () => { if ($('#mainMenu')) mainMenu(opts); };
  // C11 fix (Trae, Nov 11 8:24 AM): the body class and the menu picked are always the same setting. Before, Settings' undo could put menuStyle
  // back to 'classic' without the body class, and the classic menu then drew with the old art-hotspot styling (no title, invisible buttons).
  const classic = !!(opts.settings && opts.settings.menuStyle === 'classic'); document.body.classList.toggle('classicMenu', classic);
  return classic ? classicMenu(opts) : artMenu(opts); }
function artMenu({ onPlay, onCreate, settings, input }) {
  // v1.118.3 new main menu (Trae, Nov 10 10:45 PM): his moonlit-village art as the background with its mock-up layout rebuilt as real buttons
  // (player card top-left, Play/Slot/Clan/Inventory/Stats/Settings on the left, Update Log top-right, cloud + credits along the bottom; ONE Settings),
  // and the player's own character idling in the middle of the plaza (menuStage.js, 20 looping idles).
  const existing = $('#mainMenu'); if (existing) existing.remove();
  const save = load(); const again = () => mainMenu({ onPlay, onCreate, settings, input });
  const cloud = () => { sfx.ui(); loadMpx().then(m => m.openCloud(() => { if ($('#mainMenu')) again(); })).catch(() => alert('Cloud Save needs a connection to the game server.')); };
  const slots = () => { sfx.ui(); slotPicker({ mode: 'play', onPick: (i, how) => (how === 'new' ? onCreate() : onPlay(true)) }); };
  const openTab = (tab) => { sfx.ui(); import('./menuPeek.js').then(m => m.openMenuPeek(tab === 'clan' ? 'clans' : tab)); };
  const openSettings = () => { sfx.ui(); const b = h('div'); modal('settingsModal', 'Settings', b, { wide: true }); renderSettings(b, settings, input); };
  const B = (id, cls, ic, label, fn, extra) => h('button', { class: 'mm3B ' + cls, id, onclick: fn }, svgI(ic), h('span', { class: 'mm3L' }, label), extra || null);
  const nav = h('nav', { class: 'mm3Nav', 'aria-label': 'Main menu' },
    B('btnPlay', 'play', 'play', 'PLAY', () => { sfx.ui(); onPlay(); }, save ? h('small', { class: 'mm3Cont' }, `Continue · ${fullName(save)}`) : h('small', { class: 'mm3Cont' }, 'Create your shinobi')),
    h('button', { class: 'mm3B world', id: 'btnWorld', onclick: () => { sfx.ui(); pickWorld(again); } }, h('i', { class: 'mm2I wIc' }, '🌍'), h('span', { class: 'mm3L' }, 'WORLD'), h('small', { class: 'mm3Cont' }, worldName())), // v1.120.24g Choose World
    B('btnSlots2', '', 'slot', 'SLOT', slots),
    B('btnClans', '', 'clans', 'CLAN', () => openTab('clan')),
    B('btnSpin', 'spin', 'spin', 'SPIN', () => { sfx.ui(); import('./menuSpin.js').then(m => m.openMenuSpin({ onCreate, onClose: (changed) => { if (changed && $('#mainMenu')) again(); } })); }), // v1.120.1 (Trae): spin clans | elements from the main menu
    B('btnInv', '', 'inv', 'INVENTORY', () => openTab('inventory')),
    B('btnStats', '', 'stats', 'STATS', () => openTab('stats')),
    B('btnSettings', '', 'set', 'SETTINGS', openSettings));
  // player card (top left): the current save's real name, level and rank, with a portrait of the same character
  const av = h('div', { class: 'mm3Av', id: 'mmAvatar', 'aria-hidden': 'true' });
  let card;
  if (save) { const need = xpForLevel(save.level), xp = Math.max(0, Math.floor(save.xp || 0)), pct = Math.max(0, Math.min(100, need ? xp / need * 100 : 0));
    card = h('div', { class: 'mm3Card', id: 'mmCard' }, av,
      h('div', { class: 'mm3Who' }, h('b', { class: 'mm3Name', id: 'mmName' }, ...nameParts(save)), h('span', { class: 'mm3Lv', id: 'mmLv' }, `Lv ${save.level}`), h('span', { class: 'mm3Rank', id: 'mmRank' }, rankOf(save)),
        h('div', { class: 'mm3Xp', role: 'progressbar', 'aria-valuenow': String(Math.round(pct)), 'aria-label': 'XP' }, h('i', { style: { width: pct + '%' } })), h('small', {}, `${xp} / ${need} XP`))); }
  else card = h('div', { class: 'mm3Card none', id: 'mmCard' }, av, h('div', { class: 'mm3Who' }, h('b', { class: 'mm3Name', id: 'mmName' }, 'New shinobi'), h('span', { class: 'mm3Lv', id: 'mmLv' }, 'Lv 1'), h('span', { class: 'mm3Rank', id: 'mmRank' }, 'Press Play to create your character')));
  // Update Log box (top right): the newest real update-log entries (the update log owns the wording)
  const openLog = () => { sfx.ui(); import('./updateLog.js').then(m => m.openUpdateLog()); };
  const news = h('div', { class: 'mm3News', id: 'mmNews' }, h('h3', {}, 'Update Log'), h('div', { class: 'mm3NewsV' }, String(VERSION)), h('ul', { id: 'mmNewsList' }, h('li', {}, 'Loading…')),
    h('button', { class: 'mm3More', id: 'btnLog', onclick: openLog }, 'Read more'));
  const logChip = h('button', { class: 'mm3LogChip', id: 'btnLogChip', 'aria-label': 'Update log', onclick: openLog }, '📜 ', String(VERSION));
  import('./updateLog.js').then(m => { const L = (m.UPDATE_LOG || []).slice(0, 6); const ul = $('#mmNewsList'); if (!L.length || !ul) return; clear(ul);
    const items = [...L[0].items]; for (const e of L.slice(1)) items.push(e.items[0]);
    for (const it of items.slice(0, 5)) { const mm = /^([^:]{3,60}):\s*(.*)$/.exec(it); const head = mm ? mm[1] : it; const rest = mm ? mm[2].split(/(?<=[.!])\s/)[0] : '';
      ul.append(h('li', {}, h('b', {}, head.replace(/\b(\p{Lu})(\p{Lu}{2,})\b/gu, (x, f, r) => f + r.toLowerCase())), rest && rest.length < 80 ? ' — ' + rest.replace(/\.$/, '') : '')); } }).catch(() => {});
  // live server status (truthful: the multiplayer server's own count, or Offline when it can't be reached)
  const chip = h('span', { class: 'mmChip mm3On', id: 'mpStatus' }, svgI('ppl'), h('i'), 'Checking server…');
  const ping = () => { if (!chip.isConnected && chip.dataset.t) { clearInterval(pt); return; } chip.dataset.t = 1; const c = new AbortController(); const to = setTimeout(() => c.abort(), 4000);
    fetch(MP_URL + '/mp/stats', { cache: 'no-store', signal: c.signal }).then(r => r.json()).then(j => { const n = +j.online || 0; chip.className = 'mmChip mm3On on'; chip.lastChild.textContent = `Players Online: ${n}`; }).catch(() => { chip.className = 'mmChip mm3On'; chip.lastChild.textContent = 'Server offline'; }).finally(() => clearTimeout(to)); };
  const pt = setInterval(ping, 20000); setTimeout(ping, 50);
  // bottom bar: cloud save | new character | credits (the second Settings button from the mock-up is gone: Settings lives in the left column only)
  const bar = h('div', { class: 'mm3Bar', id: 'mmBar' },
    h('button', { class: 'mm3S ic', id: 'btnCloud', title: 'Cloud Save', 'aria-label': 'Cloud Save', onclick: () => cloud() }, svgI('cloud')),
    h('button', { class: 'mm3S', id: 'btnCreate', onclick: () => { sfx.ui(); slotPicker({ mode: 'create', onPick: () => onCreate() }); } }, '✦ New'),
    h('button', { class: 'mm3S', id: 'btnCredits', onclick: () => { sfx.ui(); modal('creditsModal', 'Credits', credits(), { wide: true }); } }, '★ Credits'));
  const stageBox = h('div', { class: 'mm3Stage', id: 'mmStage' });
  const el = h('section', { id: 'mainMenu', class: 'screen show mm3', 'aria-label': 'Main menu' },
    h('div', { class: 'inner' }, h('div', { class: 'logo' }, h('span', { class: 'l1' }, 'SHINOBI'), h('span', { class: 'l2' }, 'LEGACY'))), stageBox, nav, card, news, logChip, bar,
    h('div', { class: 'mm3Foot' }, h('span', { class: 'ver', id: 'gameVersion' }, `Shinobi Legacy | ${VERSION}`), window.__slServer && window.__slServer.build ? h('span', { class: 'mm2Build' }, 'build ' + window.__slServer.build) : null, h('span', { class: 'mm2By' }, 'Studio Ashfall · Created by Trae')), chip,
    h('button', { class: 'ownBtn', id: 'btnOwner', title: 'Owner panel', 'aria-label': 'Owner panel', onclick: () => import('./serverAdmin.js').then(m => m.openOwnerPanel(() => again())) }, '🛡'));
  $('#ui').append(el); try { menuFx(el); } catch (e) {} bwMenu(el); // v1.120.30t Bleach world: its own menu (lazy bwmenu.js) dresses this one
  // the character stands on the spiral in the plaza: place the stage from the background's own cover-fit geometry
  let st = null; try { st = menuStage(stageBox, save, { keep: /[?&]mmkeep=1/.test(location.search), manual: /[?&]mmcap=1/.test(location.search) }); } catch (e) { st = null; }
  if (st) { el.__stage = st;
    const place = () => { if (!el.isConnected) { removeEventListener('resize', place); return; } const W = innerWidth, H = innerHeight, iw = 1920, ih = 1072, s = Math.max(W / iw, H / ih), dw = iw * s, dh = ih * s;
      const port = H > W * 1.1, px = dw > W + 1 ? Math.min(1, Math.max(0, (W / 2 - 0.525 * dw) / (W - dw))) : 0.5, py = port ? 1 : 0.85, ox = (W - dw) * px, oy = (H - dh) * py;
      el.style.setProperty('--bgpos', `${(px * 100).toFixed(1)}% ${(py * 100).toFixed(0)}%`);
      const fx = ox + 0.525 * dw, fy = Math.min(H - (port ? 150 : 40), oy + 0.885 * dh); const ch = Math.min(H * (port ? 0.34 : 0.4), dh * 0.4, fy - (port ? 250 : 40));
      const asp = 0.62, f = st.frame(asp), bh = ch / Math.max(0.2, f.ground - f.top), bw = bh * asp;
      Object.assign(stageBox.style, { width: bw + 'px', height: bh + 'px', left: (fx - bw / 2) + 'px', top: (fy - f.ground * bh) + 'px' }); };
    place(); addEventListener('resize', place);
    let tries = 0; const shot = () => { if (!el.isConnected) return; const u = st.avatar(); if (u) { av.style.backgroundImage = `url(${u})`; av.classList.add('on'); } else if (++tries < 3) setTimeout(shot, 400); }; setTimeout(shot, 350); }
  return el;
}
function classicMenu({ onPlay, onCreate, settings, input }) {
  const existing = $('#mainMenu'); if (existing) existing.remove();
  const save = load();
  const btns = h('div', { class: 'menuBtns' },
    h('button', { class: 'btn primary', id: 'btnPlay', onclick: () => { sfx.ui(); onPlay(); } }, save ? `▶  Play — ${fullName(save)} (Lv ${save.level} ${rankOf(save)})` : '▶  Play'),
    h('button', { class: 'btn', id: 'btnWorld', onclick: () => { sfx.ui(); pickWorld(() => mainMenu({ onPlay, onCreate, settings, input })); } }, '🌍  World: ' + worldName()),
    h('button', { class: 'btn', id: 'btnSlots', onclick: () => { sfx.ui(); slotPicker({ mode: 'play', onPick: (i, how) => (how === 'new' ? onCreate() : onPlay(true)) }); } }, '☰  Save Slots'),
    h('button', { class: 'btn', id: 'btnCreate', onclick: () => { sfx.ui(); slotPicker({ mode: 'create', onPick: () => onCreate() }); } }, '✦  Character Creation'),
    h('button', { class: 'btn', id: 'btnSpinC', onclick: () => { sfx.ui(); import('./menuSpin.js').then(m => m.openMenuSpin({ onCreate, onClose: (changed) => { if (changed && $('#mainMenu')) mainMenu({ onPlay, onCreate, settings, input }); } })); } }, '🎲  Spin (clans · elements)'), // v1.120.1
    h('button', { class: 'btn', id: 'btnSettings', onclick: () => { sfx.ui(); const b = h('div'); modal('settingsModal', 'Settings', b, { wide: true }); renderSettings(b, settings, input); } }, '⚙  Settings'),
    h('button', { class: 'btn classicOnly', id: 'btnLogC', onclick: () => { sfx.ui(); import('./updateLog.js').then(m => m.openUpdateLog()); } }, '📜  Update Log', h('span', { class: 'mmNew' }, 'NEW')),
    h('button', { class: 'btn', id: 'btnCredits', onclick: () => { sfx.ui(); modal('creditsModal', 'Credits', credits(), { wide: true }); } }, '★  Credits'),
    h('button', { class: 'btn classicOnly', id: 'btnCloudC', onclick: () => cloud() }, '☁  Cloud Save', h('span', { class: 'mmNew' }, 'NEW')),
    
  );
  // v1.101 art menu: Trae's menu art has the buttons drawn on it; the real buttons above sit exactly on top of them
  const cloud = () => { sfx.ui(); loadMpx().then(m => m.openCloud(() => { if ($('#mainMenu')) mainMenu({ onPlay, onCreate, settings, input }); })).catch(() => alert('Cloud Save needs a connection to the game server.')); };
  const logBtn = () => h('button', { class: 'btn small', id: 'btnLog', onclick: () => { sfx.ui(); import('./updateLog.js').then(m => m.openUpdateLog()); } }, '📜  Update Log');
  const side = h('div', { class: 'mmSide artOnly' }, logBtn(),
    h('button', { class: 'btn small', id: 'btnSlots2', onclick: () => { sfx.ui(); slotPicker({ mode: 'play', onPick: (i, how) => (how === 'new' ? onCreate() : onPlay(true)) }); } }, '☰  Save Slots'), h('button', { class: 'btn small', id: 'btnCloud', onclick: () => cloud() }, '☁  Cloud Save', h('span', { class: 'mmNew' }, 'NEW')),
    save ? h('div', { class: 'mmCont' }, `Continue as ${fullName(save)} · Lv ${save.level} ${rankOf(save)}`) : null);
  // v1.117 live server status (truthful: the multiplayer server's own count, or Offline when it can't be reached)
  const chip = h('span', { class: 'mmChip', id: 'mpStatus' }, h('i'), 'Checking server…');
  const ping = () => { if (!chip.isConnected && chip.dataset.t) { clearInterval(pt); return; } chip.dataset.t = 1; const c = new AbortController(); const to = setTimeout(() => c.abort(), 4000);
    fetch(MP_URL + '/mp/stats', { cache: 'no-store', signal: c.signal }).then(r => r.json()).then(j => { const n = +j.online || 0; chip.className = 'mmChip on'; chip.lastChild.textContent = `Online · ${n} player${n === 1 ? '' : 's'}`; }).catch(() => { chip.className = 'mmChip'; chip.lastChild.textContent = 'Offline'; }).finally(() => clearTimeout(to)); };
  const pt = setInterval(ping, 20000); setTimeout(ping, 50);
  const el = h('section', { id: 'mainMenu', class: 'screen show', 'aria-label': 'Main menu' },
    h('div', { class: 'inner' },
      h('div', { class: 'logo' }, h('span', { class: 'l1' }, 'SHINOBI'), h('span', { class: 'l2' }, 'LEGACY')),
      h('p', { class: 'tag' }, 'Your village. Your power. Your legacy.'),
      btns,
    ), side,
    h('div', { class: 'mmBar' }, h('span', { class: 'ver', id: 'gameVersion' }, `Shinobi Legacy ${VERSION}`), window.__slServer && window.__slServer.build ? h('span', {}, 'build ' + window.__slServer.build) : null, chip, h('span', {}, 'Studio Ashfall · Created by Trae')),
    h('button', { class: 'ownBtn', id: 'btnOwner', title: 'Owner panel', 'aria-label': 'Owner panel', onclick: () => import('./serverAdmin.js').then(m => m.openOwnerPanel(() => mainMenu({ onPlay, onCreate, settings, input }))) }, '🛡'),
  );
  $('#ui').append(el); try { menuFx(el); } catch (e) {}
  // v1.101b: match the art's cover crop exactly so the hotspots sit on the drawn buttons on every screen
  const AR = 1672 / 941; const fit = () => { if (!el.isConnected) { removeEventListener('resize', fit); return; } const r = el.getBoundingClientRect(); const W = Math.max(r.width, r.height * AR), H = W / AR; el.style.setProperty('--W', W + 'px'); el.style.setProperty('--H', H + 'px'); el.style.setProperty('--L', (r.width - W) / 2 + 'px'); el.style.setProperty('--T', (r.height - H) / 2 + 'px'); };
  fit(); requestAnimationFrame(fit); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250));
  return el;
}

export function credits() { // v1.117 cinematic studio credits (Trae: "upgrade the credits page"). Only real people and real facts.
  const roll = h('div', { class: 'crRoll', id: 'crRoll' },
    h('div', { class: 'logo' }, h('span', { class: 'l1' }, 'SHINOBI'), h('span', { class: 'l2' }, 'LEGACY')),
    h('p', { class: 'crStudio' }, 'A STUDIO ASHFALL GAME'),
    h('h4', {}, 'Created and built by'), h('b', { class: 'crBig' }, 'Trae'),
    h('h4', {}, 'Creator / Game Director'), h('b', {}, 'Trae'),
    h('h4', {}, 'Game design'), h('b', {}, 'Trae'),
    h('h4', {}, 'Built with'), h('b', {}, 'Tab'),
    h('h4', {}, 'Studio'), h('b', {}, 'Studio Ashfall'),
    h('h4', {}, 'Art, music and sound'), h('p', {}, 'All original and made in code: no official logos, names or ripped assets. Music and sounds are synthesized live.'),
    h('h4', {}, 'Technology'), h('p', {}, 'Three.js (MIT) for 3D'),
    h('h4', {}, 'Special Thanks'), h('b', { class: 'crBig' }, 'the players'), h('p', {}, 'Every shinobi who plays, duels, tests and reports bugs.'),
    h('p', { class: 'crVer' }, `${VERSION}${window.__slServer && window.__slServer.build ? ' · build ' + window.__slServer.build : ''}`), h('p', { class: 'crEnd' }, 'Created by Trae · built with Tab'));
  const el = h('div', { class: 'credits crCine' }, h('canvas', { class: 'crFx' }), roll);
  // slow auto-scroll; tap / click / scroll speeds it up
  let y = -1, fast = 0, last = 0; const cv = el.querySelector('canvas'), cx = cv.getContext('2d'); const em = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), s: 0.3 + Math.random(), r: 1 + Math.random() * 2 }));
  const step = (t) => { if (!el.isConnected) return; const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t; const H = el.clientHeight || 400;
    if (cv.width !== el.clientWidth) { cv.width = el.clientWidth; cv.height = H; } cx.clearRect(0, 0, cv.width, cv.height);
    for (const p of em) { p.y -= dt * 0.04 * p.s; if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); } cx.fillStyle = `rgba(255,${120 + (p.r * 40 | 0)},60,${0.35 + 0.4 * p.s / 1.3})`; cx.beginPath(); cx.arc(p.x * cv.width + Math.sin(t / 900 + p.r) * 8, p.y * cv.height, p.r, 0, 7); cx.fill(); }
    if (y < 0) y = H - 24; fast = Math.max(0, fast - dt); y += dt * (fast > 0 ? 160 : 34); const max = roll.scrollHeight + H; if (y > max) y = 0; roll.style.transform = `translateY(${H - y}px)`; requestAnimationFrame(step); };
  const speed = () => { fast = 1.2; }; el.addEventListener('pointerdown', speed); el.addEventListener('wheel', speed, { passive: true });
  requestAnimationFrame(step); return el;
}

// ---------- character creator ----------
// v1.120.2 (Trae, Nov 11 10:19 AM: "make a new and updated character creation menu ... just go all out"): the new creator lives in the lazy
// chunk site/cc.js (src/ui/creator2.js); the v5 creator left the main bundle (first load is at its limit). Starter rolls (Trae 10:25 AM, no farming): a slot's free clan rerolls and its 3 free Element Spins
// are granted once per slot per save epoch, only when a character is actually created there (STARTER_KEY), never again for that slot.
const STARTER_KEY = 'shinobi_legacy_starter_' + SAVE_EPOCH;
const starterUsed = (i) => { try { return (JSON.parse(localStorage.getItem(STARTER_KEY) || '[]') || []).includes(i); } catch (e) { return false; } };
const markStarter = (i) => { try { const l = JSON.parse(localStorage.getItem(STARTER_KEY) || '[]') || []; if (!l.includes(i)) l.push(i); localStorage.setItem(STARTER_KEY, JSON.stringify(l)); } catch (e) {} };
let ccLoad = null;
export function creator(opts) {
  const slot = currentSlot(); const used = opts.mode !== 'edit' && starterUsed(slot);
  const o = { ...opts, emptySlot: opts.mode === 'edit' ? false : !load(), starterFree: !used,
    onDone: (st) => { if (opts.mode !== 'edit') { const s2 = currentSlot(); if (starterUsed(s2)) st.starterUsed = true; markStarter(s2); } opts.onDone(st); } };
  const deps = { THREE: { WebGLRenderer: THREE.WebGLRenderer, Scene: THREE.Scene, Fog: THREE.Fog, PerspectiveCamera: THREE.PerspectiveCamera, HemisphereLight: THREE.HemisphereLight, DirectionalLight: THREE.DirectionalLight, PointLight: THREE.PointLight, Mesh: THREE.Mesh,
    CircleGeometry: THREE.CircleGeometry, CylinderGeometry: THREE.CylinderGeometry, TorusGeometry: THREE.TorusGeometry, RingGeometry: THREE.RingGeometry, MeshStandardMaterial: THREE.MeshStandardMaterial, MeshBasicMaterial: THREE.MeshBasicMaterial,
    Vector3: THREE.Vector3, Box3: THREE.Box3, Color: THREE.Color, WebGLRenderTarget: THREE.WebGLRenderTarget, PCFSoftShadowMap: THREE.PCFSoftShadowMap, DoubleSide: THREE.DoubleSide }, h, $, clear, CLANS, VILLAGES, HAIRSTYLES, HAIR_COLORS, EYE_COLORS, OUTFIT_COLORS, HEADBANDS, LOOK, SKIN_TONES, buildCharacter, sfx, rollWidget, clanCard,
    FREE_REROLLS, getPending, setPending, load, currentSlot, setSlot };
  const wait = h('section', { id: 'ccLoading', class: 'screen show' }, h('div', { class: 'logo' }, h('span', { class: 'l1' }, 'SHINOBI'), h('span', { class: 'l2' }, 'LEGACY'))); $('#ui').append(wait);
  if (!ccLoad) ccLoad = import(new URL('cc.js' + new URL(import.meta.url).search, import.meta.url).href).catch(e => { ccLoad = null; throw e; });
  return ccLoad.then(m => { wait.remove(); return m.creator2(deps, o); }).catch(() => { wait.remove(); alert('Character creation needs a connection. Check your internet and try again.'); if (opts.onBack) opts.onBack(); });
}

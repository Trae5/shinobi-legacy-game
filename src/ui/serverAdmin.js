// v1.108 server link: watches the game's server status while playing, and the main-menu Owner Panel (checked by the server).
import { setClanOff } from '../core/clanOff.js';
import { h, $, clear } from './dom.js';
import { modal } from './screens.js';
import { sfx } from '../game/audio.js';
import { lkStatus } from './lkHost.js'; // v1.120.20 🍀 Luck Boost (read on every status poll)

const CODE_KEY = 'shinobi_owner_code_session';
async function api(path, body) {
  const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' } : { cache: 'no-store' });
  let j = {}; try { j = await r.json(); } catch (e) {} if (!r.ok && !j.error) j.error = 'server error ' + r.status; return j;
}
export function watchServer() {
  api('/api/status?x=' + Date.now()).then(s => { if (s && Array.isArray(s.disabledClans)) setClanOff(s.disabledClans); if (s) lkStatus(s); }).catch(() => {}); // owner Clans switch, read on load
  const tick = async () => {
    try { const s = await api('/api/status?x=' + Date.now()); const ep = localStorage.getItem('shinobi_legacy_server_epoch'); if (s && Array.isArray(s.disabledClans)) setClanOff(s.disabledClans); if (s) lkStatus(s); if (s && s.gkAnn && window.__slGkAnn) window.__slGkAnn(s.gkAnn); // v1.120.23 Goku announcement
      if (s && s.epoch && s.epoch !== (ep || 'base')) { window.__slNoSave = true; location.reload(); return; }
      if (s && s.mobileLock !== false && window.__slIsMob && window.__slIsMob() && !window.__slOwnerPass) { try { window.__slOnUpdate && window.__slOnUpdate(); } catch (e) {} location.reload(); return; } // v1.116 mobile lock turned on mid-session
      if (s && s.shutdown && window.__slOwnerPass) { /* owner playing a closed server */ } else if (s && s.shutdown) { try { window.__slOnUpdate && window.__slOnUpdate(); } catch (e) {} location.reload(); return; }
      // v1.116: a new build was published (test or main server): save, then refresh this page onto it
      const mine = window.__slServer && window.__slServer.build;
      if (s && s.build && mine && s.build !== mine) { try { window.__slOnUpdate && window.__slOnUpdate(); } catch (e) {} location.reload(); return; } } catch (e) {}
  };
  setInterval(tick, 10000);
}

// v1.116 fix: reset every player's slots. Server gets a new epoch (every device wipes its 5 slots the moment its game
// checks the server: within ~10s if open, otherwise the next time it opens). This device is wiped + reloaded right away.
export function wipeLocalSlots(epoch) {
  window.__slNoSave = true;
  try { const ls = localStorage; const k = []; for (let i = 0; i < ls.length; i++) { const x = ls.key(i); if (/^shinobi_legacy_save_v1/.test(x) || x === 'shinobi_legacy_pending_create' || x === 'shinobi_legacy_slot' || x === 'shinobi_legacy_force_roll') k.push(x); } k.forEach(x => ls.removeItem(x)); if (epoch) ls.setItem('shinobi_legacy_server_epoch', epoch); } catch (e) {}
}
export async function resetEveryone(code) {
  const j = await api('/api/admin', { code, action: 'reset' });
  if (!j.ok) return { ok: false, error: j.error === 'wrong code' ? 'Wrong owner code' : (j.error || 'Server did not answer') };
  const ep = j.status && j.status.epoch; wipeLocalSlots(ep);
  setTimeout(() => location.reload(), 1200);
  return { ok: true, epoch: ep };
}
const SLOT_KEYS = ['shinobi_legacy_save_v1', 'shinobi_legacy_save_v1_s2', 'shinobi_legacy_save_v1_s3', 'shinobi_legacy_save_v1_s4', 'shinobi_legacy_save_v1_s5'];
export function openOwnerPanel(onChange) {
  sfx.ui(); const body = h('div', { class: 'ownP' });
  let code = sessionStorage.getItem(CODE_KEY) || '';
  const say = (t, bad) => { const n = $('#ownMsg', body); if (n) { n.textContent = t; n.style.color = bad ? '#ff8a8a' : '#7dffa0'; } };
  async function act(action, extra = {}) { say('Working…'); const j = await api('/api/admin', { code, action, ...extra }); if (!j.ok) { say(j.error === 'locked' ? `Too many tries. Wait ${j.wait}s.` : j.error === 'wrong code' ? `Wrong code (${j.left} tries left)` : (j.error || 'Server did not answer'), true); if (j.error === 'wrong code') { sessionStorage.removeItem(CODE_KEY); code = ''; setTimeout(draw, 900); } return null; } return j.status || j; }
  function stat(s) { return s.shutdown ? (s.until ? `🔴 Game is DOWN until ${new Date(s.until).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : '🔴 Game is DOWN (until you reopen it)') : '🟢 Game is OPEN for everyone'; }

  async function draw() {
    clear(body); body.append(h('button', { class: 'btn small', id: 'ownGod', onclick: () => { $('#ownerModal').close(); window.SL.admin.open(); } }, '⚡ God Mode')); // v1.120.20 the in-game admin panel from the main menu (touch)
    if (!code) {
      const inp = h('input', { id: 'ownCode', type: 'password', placeholder: 'Owner code', autocomplete: 'off' });
      body.append(h('p', { class: 'muted' }, 'Owner only. Enter your code to control the game for every player.'), inp,
        h('button', { class: 'btn primary', id: 'ownGo', onclick: async () => { code = inp.value; const s = await act('check'); if (s) { sessionStorage.setItem(CODE_KEY, code); draw(); } } }, 'Unlock'), h('div', { id: 'ownMsg', class: 'ownMsg' }));
      setTimeout(() => inp.focus(), 50); return;
    }
    const s = await act('check'); if (!s) return;
    const kaBox = kaOwnerBox(() => code);
    const mins = h('input', { id: 'ownMins', type: 'number', min: '0', placeholder: 'minutes (blank = until I reopen)' });
    const msg = h('input', { id: 'ownText', type: 'text', maxlength: '140', placeholder: 'message players see (optional)' });
    const slots = h('div', { class: 'ownSlots' }, ...SLOT_KEYS.map((k, i) => { let p = null; try { p = JSON.parse(localStorage.getItem(k)); } catch (e) {}
      return h('button', { class: 'btn small', 'data-delslot': i, disabled: !p, onclick: () => { if (!confirm(`Delete slot ${i + 1}${p ? ' (' + p.name + ')' : ''} on this device?`)) return; localStorage.removeItem(k); sfx.ui(); onChange && onChange(); draw(); } }, p ? `🗑 Slot ${i + 1}: ${p.name}` : `Slot ${i + 1}: empty`); }));
    body.append(
      h('div', { class: 'ownStat', id: 'ownStat' }, stat(s)),
      h('div', { class: 'ownSec' }, 'EVERY PLAYER (server)'),
      h('div', { class: 'ownRow' }, mins, msg),
      h('div', { class: 'ownRow' },
        h('button', { class: 'btn danger', id: 'ownDown', onclick: async () => { const m = Number(mins.value); if (!confirm(m > 0 ? `Shut the game down for everyone for ${m} min?` : 'Shut the game down for everyone until you reopen it?')) return; const r = await act('shutdown', { minutes: m > 0 ? m : 0, message: msg.value }); if (r) { say('Game is shut down for everyone. Players in the game get kicked to the timer within 30s.'); $('#ownStat', body).textContent = stat(r); } } }, '⛔ Shut down'),
        h('button', { class: 'btn primary', id: 'ownOpen', onclick: async () => { const r = await act('open'); if (r) { say('Game is open again.'); $('#ownStat', body).textContent = stat(r); } } }, '✅ Reopen now')),
      h('div', { class: 'ownRow' }, h('button', { class: 'btn danger', id: 'ownReset', onclick: async () => { if (!confirm('Reset EVERY player\'s save slots? Everyone starts fresh. This cannot be undone.')) return; say('Working…'); const r = await resetEveryone(code); if (r.ok) say('✅ Reset done. Your slots are wiped now (reloading). Everyone else\'s wipe within ~10 sec if they\'re in the game, or the moment they next open it.'); else say(r.error, true); } }, '♻ Reset everyone\'s slots')),
      h('div', { class: 'ownSec' }, 'KESHAV · LIMITED ADMIN'), kaBox,
      h('div', { class: 'ownSec' }, 'THIS DEVICE'),
      slots,
      h('div', { class: 'ownRow' }, h('button', { class: 'btn small', onclick: () => { sessionStorage.removeItem(CODE_KEY); code = ''; draw(); } }, '🔒 Lock panel')),
      h('div', { id: 'ownMsg', class: 'ownMsg' }));
  }
  modal('ownerModal', '🛡 Owner Panel', body); draw();
}

// v1.116: Keshav limited-admin owner controls. Used by the main-menu Owner Panel AND the in-game ⚡ Admin panel (Keshav tab).
export function kaOwnerBox(getCode) {
  const box = h('div', { class: 'kaOwn', id: 'kaOwn' }, 'Loading…');
  const msgEl = h('div', { class: 'ownMsg kaOwnMsg' });
  const say = (t, bad) => { msgEl.textContent = t; msgEl.style.color = bad ? '#ff8a8a' : '#7dffa0'; };
  async function act(action, extra = {}) { const code = getCode(); if (!code) { say('Enter the owner code first.', true); return null; } const j = await api('/api/admin', { code, action, ...extra }); if (!j.ok) { say(j.error === 'locked' ? `Too many tries. Wait ${j.wait}s.` : j.error === 'wrong code' ? 'The server did not accept the owner code.' : (j.error || 'Server did not answer'), true); return null; } return j.status || j; }
  // v1.116: owner controls for Keshav's limited admin (all stored and enforced on the server)
  const PERM_LABELS = { level: 'Set level', xp: 'Give XP', heal: 'Restore HP/chakra', speed: 'Speed buff', damage: 'Damage buff', defense: 'Defense buff', regen: 'Chakra regen buff', reset: 'Reset character', teleport: 'Teleport', ability: 'Ability testing', form: 'Temporary forms', dummy: 'Spawn dummies', npc: 'Spawn NPCs', challenge: 'Training challenges', cosmetic: 'Auras & title', weapon: 'Basic weapons', appearance: 'Change look' };
  const LIM_LABELS = { maxLevel: 'Max level', xpPerDay: 'XP per day', xpPerUse: 'XP per use', speed: 'Speed %', damage: 'Damage %', defense: 'Defense %', regen: 'Regen %', buffSecs: 'Buff seconds', buffCooldown: 'Buff cooldown (s)' };
  async function kaDraw(box) {
    const j = await act('ka_get'); if (!j) { clear(box).append(msgEl); return; } const k = j.ka; clear(box);
    const set = async (o, okMsg) => { const r = await act('ka_set', { set: o }); if (r) { say(okMsg); kaDraw(box); } };
    const codeIn = h('input', { id: 'kaNewCode', type: 'password', placeholder: k.hasCode ? 'new code for Keshav (optional)' : 'make a code for Keshav', autocomplete: 'off' });
    const lims = Object.entries(LIM_LABELS).map(([key, lab]) => { const i = h('input', { type: 'number', 'data-kalim': key, value: String(k.limits[key]), min: '0', max: String(j.hard[key]) }); return h('label', { class: 'kaLim' }, h('span', {}, lab + ` (≤${j.hard[key]})`), i); });
    box.append(
      h('div', { class: 'ownStat' }, k.enabled ? '🟢 Keshav\'s limited admin is ON' : '⚪ Keshav\'s limited admin is OFF', k.hasCode ? '' : ' · no code set yet'),
      h('div', { class: 'ownRow' }, codeIn, h('button', { class: 'btn small', id: 'kaSetCode', onclick: () => { if (codeIn.value.trim()) set({ code: codeIn.value }, 'Keshav\'s code saved. Give it to him privately.'); } }, 'Save code')),
      h('div', { class: 'ownRow' }, h('button', { class: 'btn ' + (k.enabled ? '' : 'primary'), id: 'kaToggle', onclick: () => set({ enabled: !k.enabled }, k.enabled ? 'Keshav is turned off.' : 'Keshav is turned on.') }, k.enabled ? '⏸ Disable access' : '▶ Enable access'),
        h('button', { class: 'btn danger', id: 'kaRevoke', onclick: async () => { if (!confirm('Revoke ALL of Keshav\'s permissions now?')) return; const r = await act('ka_revoke'); if (r) { say('Revoked. Keshav can do nothing until you turn things back on.'); kaDraw(box); } } }, '⛔ Revoke all now')),
      h('div', { class: 'kaLab' }, 'Permission level'),
      h('div', { class: 'ownRow' }, ...Object.keys(j.presets).map(l => h('button', { class: 'btn small' + (k.level === l ? ' primary' : ''), 'data-kalevel': l, onclick: () => set({ level: l }, 'Level set to ' + l + ' (limits reset to that preset).') }, l[0].toUpperCase() + l.slice(1)))),
      h('div', { class: 'kaLab' }, 'Permissions (tap to turn on/off)'),
      h('div', { class: 'kaPerms' }, ...Object.entries(PERM_LABELS).map(([key, lab]) => h('button', { class: 'btn small ' + (k.perms[key] ? 'primary' : ''), 'data-kaperm': key, onclick: () => set({ perms: { [key]: !k.perms[key] } }, lab + (k.perms[key] ? ' removed' : ' allowed')) }, (k.perms[key] ? '✓ ' : '✕ ') + lab))),
      h('div', { class: 'kaLab' }, 'Buff limits'), h('div', { class: 'kaLims' }, ...lims),
      h('button', { class: 'btn small', id: 'kaSaveLim', onclick: () => { const o = {}; for (const i of box.querySelectorAll('[data-kalim]')) o[i.dataset.kalim] = Number(i.value); set({ limits: o }, 'Limits saved.'); } }, 'Save limits'),
      h('div', { class: 'kaLab' }, 'Activity (newest first)'),
      h('div', { class: 'kaLog' }, ...(j.log.length ? j.log.map(l => h('div', { class: 'kaLogRow' + (l.ok ? '' : ' bad') }, h('span', { class: 'muted' }, new Date(l.t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })), ` ${l.who}: ${l.action}${l.detail ? ' · ' + l.detail : ''}`)) : [h('div', { class: 'muted' }, 'No activity yet.')])),
      h('div', { class: 'ownRow' }, h('button', { class: 'btn small', onclick: () => kaDraw(box) }, '↻ Refresh log'), h('button', { class: 'btn small', onclick: async () => { if (confirm('Clear the activity log?')) { await act('ka_clearlog'); kaDraw(box); } } }, 'Clear log')));
  }
  const wrap = h('div', {}, box, msgEl); kaDraw(box); return wrap;
}

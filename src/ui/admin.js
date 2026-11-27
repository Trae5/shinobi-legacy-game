// Owner-only admin panel ("God Mode"). Hidden: ` key on desktop, or tap "Created by Trae · built with Tab" 5 times (credits / Save tab), then the owner code.
// Only the SHA-256 hash of the code ships in the build. Every control calls a real admin operation (game/adminOps.js).
import { h, $, clear } from './dom.js';
import { CLANS, VILLAGES, JUTSU, ITEMS, RARITY, RANKS, DOJUTSU, BEASTS, SPECIAL, ELEMENTS, NPCS, TITLES, HAIRSTYLES, HAIR_COLORS, EYE_COLORS, OUTFIT_COLORS, HEADBANDS, BASE_JUTSU } from '../core/data.js';
import * as S from '../core/state.js';
import { createAdminOps, SPOTS } from '../game/adminOps.js';
import * as PG from '../core/progress.js';
import * as W2 from '../core/w2.js';
import { runCommand, COMMANDS } from '../game/adminConsole.js';
import { WORLD, LOC, riverX, VILLAGE_R } from '../core/terrain.js';
import { bus } from '../core/events.js';
import { RIN_JUTSU, RIN_EYE, DIVINE_ORIGIN, RIN_MISSIONS, CLAN_ROLL } from '../core/rinData.js';
import { sfx } from '../game/audio.js';
import { loadMpx } from '../game/multiplayer.js';
import { evAdminView } from '../game/evHost.js'; // v1.117 🎁 Events tab (lazy chunk)
import { ckAdminView } from '../game/ckHost.js'; // v1.118 🧬 Clan Pack tab (lazy chunk)
import { loadLk } from './lkHost.js'; // v1.120.20 🍀 Luck Boost tab

const OWNER_HASH = '0e16942960bee9a015e02df0bead768edc0d429256ddc9e3a3f53776dc57996f';
// device token written by the previous code: devices already unlocked stay unlocked (the old code itself no longer opens the panel)
const PREV_DEVICE_TOKENS = ['609e69dedc94a565ffae4d6f05b2d181c84b75ddd07cba63894f22db18dea8c9'];
const DEVICE_KEY = 'shinobi_legacy_owner_v2'; // v1.102: all old device unlocks revoked (Trae, Nov 9) — only typing the owner code unlocks now
try { localStorage.removeItem('shinobi_legacy_owner_v1'); sessionStorage.removeItem('shinobi_legacy_owner_v1'); } catch (e) {}
async function sha256(text) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const FREE = ['luck', 'keshav', 'server', 'online', 'events'];
const TABS = [['overview', 'Overview'], ['player', 'Player'], ['stats', 'Stats'], ['bloodlines', 'Bloodlines'], ['rin', 'Rin Clan'], ['beasts', 'Tailed Beasts'], ['progression', 'Progression'], ['jutsu', 'Jutsu'], ['inventory', 'Inventory'], ['world', 'World'], ['server', 'Server'], ['online', 'Online'], ['luck', '🍀 Luck'], ['events', '🎁 Events'], ['clanpack', '🧬 Clan Pack'], ['keshav', 'Keshav'], ['console', 'Console']];

const LKF = { m: 3, d: 30 };
export function createAdmin(app) {
  const ops = createAdminOps(app);
  let unlocked = false; try { const okTok = (t) => t === OWNER_HASH; const ss = sessionStorage.getItem(DEVICE_KEY), ls = localStorage.getItem(DEVICE_KEY);
    unlocked = okTok(ss) || okTok(ls); if (okTok(ls) && ls !== OWNER_HASH) localStorage.setItem(DEVICE_KEY, OWNER_HASH); if (okTok(ss) && ss !== OWNER_HASH) sessionStorage.setItem(DEVICE_KEY, OWNER_HASH); } catch (e) {}
  let panel = null, tab = 'overview', body = null, status = null, fails = 0, lockUntil = 0;
  const log = []; const hist = []; let histI = 0;
  const api = { ops, get unlocked() { return unlocked; }, isOpen: () => !!(panel && panel.classList.contains('show')), open, close, toggle: () => api.isOpen() ? close() : open(), prompt: openGate, run: (line) => runLine(line) };

  // ---------- hidden entry ----------
  addEventListener('keydown', (e) => {
    if (e.code !== 'Backquote') return; const tag = (e.target && e.target.tagName) || ''; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    e.preventDefault(); if (unlocked) api.toggle(); else openGate();
  });
  let taps = 0, tapT = 0;
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('.creditLine'); if (!t) return;
    const now = performance.now(); taps = now - tapT < 1500 ? taps + 1 : 1; tapT = now;
    if (taps >= 5) { taps = 0; if (unlocked) open(); else openGate(); }
  });

  // ---------- code gate ----------
  function openGate() {
    if ($('#adminGate')) return;
    const gm = $('#gameMenu.show'); if (gm && gm.close) gm.close();
    const inp = h('input', { type: 'password', id: 'adminCode', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: '32', 'aria-label': 'Owner code' });
    const msg = h('p', { class: 'adMsg', role: 'status' }, ' ');
    const remember = h('input', { type: 'checkbox', id: 'adminRemember', checked: true });
    const close = () => { g.remove(); app.input.enabled = !app.menuOpen; };
    const submit = async () => {
      if (Date.now() < lockUntil) { msg.textContent = `Too many tries. Wait ${Math.ceil((lockUntil - Date.now()) / 1000)}s.`; return; }
      const code = inp.value.trim().toUpperCase(); if (!code) return;
      let hash = ''; try { hash = await sha256(code); } catch (e) { msg.textContent = 'This browser cannot check the code here (it needs https).'; return; }
      if (hash === OWNER_HASH) {
        unlocked = true; try { sessionStorage.setItem(DEVICE_KEY, OWNER_HASH); sessionStorage.setItem('shinobi_owner_code_session', code); if (remember.checked) { localStorage.setItem(DEVICE_KEY, OWNER_HASH); localStorage.setItem('shinobi_owner_login', code); } } catch (e) {}
        sfx.levelup(); close(); addHudButtons(); open();
      } else {
        fails++; sfx.error(); inp.value = ''; msg.textContent = 'Wrong code.'; g.querySelector('.adGateCard').classList.remove('shake'); void g.offsetWidth; g.querySelector('.adGateCard').classList.add('shake');
        if (fails >= 5) { fails = 0; lockUntil = Date.now() + 30000; msg.textContent = 'Wrong code. Locked for 30 seconds.'; }
      }
    };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') close(); e.stopPropagation(); });
    const g = h('div', { id: 'adminGate', class: 'adGate', role: 'dialog', 'aria-label': 'Owner access' },
      h('div', { class: 'adGateCard' }, h('div', { class: 'adSeal' }, '封'), h('h2', {}, 'Owner access'), h('p', { class: 'muted' }, 'Enter the owner code.'), inp,
        h('label', { class: 'adRem' }, remember, ' Remember this device'), msg,
        h('div', { class: 'row' }, h('button', { class: 'btn', onclick: close }, 'Cancel'), h('button', { class: 'btn primary', id: 'adminSubmit', onclick: submit }, 'Unlock'))));
    $('#ui').append(g); app.input.enabled = false; app.input.releaseLock(); setTimeout(() => inp.focus(), 30);
  }

  // ---------- HUD entry buttons (only for an unlocked owner device) ----------
  function addHudButtons() {
    if (!unlocked) return;
    for (const sel of ['.hudBtns', '.tmenu']) { const c = $(sel); if (c && !c.querySelector('.adHudBtn')) c.append(h('button', { class: 'adHudBtn', onclick: () => open() }, '⚡ Admin')); }
    const mm = $('#minimap'); if (mm && !mm.dataset.adm) { mm.dataset.adm = '1'; mm.addEventListener('click', minimapTeleport); }
  }
  setTimeout(addHudButtons, 0);
  function minimapTeleport(e) {
    const p = app.profile; if (!unlocked || !p || !p.admMinimapTp || !app.game.player) return;
    const mm = e.currentTarget, r = mm.getBoundingClientRect(); const W = mm.width; const k = W / r.width;
    const cx = (e.clientX - r.left) * k - W / 2, cy = (e.clientY - r.top) * k - W / 2; const yaw = app.game.cam.yaw; const s = app.hud.mmScale || 1.6;
    const ux = (cx * Math.cos(yaw) + cy * Math.sin(yaw)) / s, uz = (-cx * Math.sin(yaw) + cy * Math.cos(yaw)) / s; const pl = app.game.player;
    say(ops.teleport({ x: pl.pos.x + ux, z: pl.pos.z + uz }));
  }

  // ---------- panel ----------
  function open(t) {
    if (!unlocked) { openGate(); return; }
    if (t) tab = t;
    const gm = $('#gameMenu.show'); if (gm && gm.close) gm.close(); const sm = $('#shopModal'); if (sm && sm.close) sm.close();
    if (!panel) build();
    panel.classList.add('show'); app.input.enabled = false; app.input.releaseLock(); render(); sfx.ui();
  }
  function close() { if (!panel) return; panel.classList.remove('show'); if (!app.menuOpen && !(app.hud && app.hud.dialogOpen)) app.input.enabled = true; ops.save(true); }
  function build() {
    const tabs = h('nav', { class: 'adTabs', role: 'tablist' });
    for (const [id, label] of TABS) tabs.append(h('button', { role: 'tab', 'data-adtab': id, onclick: () => { tab = id; sfx.ui(); render(); } }, label));
    body = h('div', { class: 'adBody' }); status = h('div', { class: 'adStatus', role: 'status', 'aria-live': 'polite' }, 'Changes apply instantly and save to this device.');
    panel = h('section', { id: 'adminPanel', class: 'adPanel', 'aria-label': 'Owner admin panel' },
      h('header', {}, h('div', { class: 'adLogo' }, h('span', { class: 'k' }, '影'), h('div', {}, h('b', {}, 'SHINOBI LEGACY'), h('small', {}, 'Owner Panel · God Mode'))),
        h('div', { class: 'adHead' }, h('button', { class: 'btn small primary', id: 'adSave', onclick: () => { const ok = ops.save(true); say(ok ? 'Saved to this device' : 'Could not save'); } }, '💾 Save'),
          h('button', { class: 'x', id: 'adClose', 'aria-label': 'Close admin panel', onclick: close }, '×'))),
      tabs, body, status);
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { close(); e.stopPropagation(); } });
    $('#ui').append(panel);
  }
  function say(text, bad) { if (!status) return; status.textContent = text; status.classList.toggle('bad', !!bad); status.classList.remove('flash'); void status.offsetWidth; status.classList.add('flash'); }
  const act = (fn, rerender = true) => (...a) => { try { const r = fn(...a); if (typeof r === 'string') say(r); sfx.ui(); if (rerender) render(); return r; } catch (e) { say(e.message, true); sfx.error(); } };
  function confirmDlg(q, yes) {
    const d = h('div', { class: 'adConfirm', role: 'alertdialog', 'aria-label': 'Confirm' }, h('div', { class: 'adGateCard' }, h('h2', {}, 'Are you sure?'), h('p', {}, q),
      h('div', { class: 'row' }, h('button', { class: 'btn', id: 'adNo', onclick: () => d.remove() }, 'Cancel'), h('button', { class: 'btn danger', id: 'adYes', onclick: () => { d.remove(); act(yes)(); } }, 'Yes, do it'))));
    $('#ui').append(d);
  }
  api.confirm = confirmDlg;

  // ---------- small builders ----------
  const card = (title, ...kids) => h('div', { class: 'adCard' }, title ? h('h3', {}, title) : null, ...kids);
  const num = (label, value, onSet, { id, step = 1, ph, hint, cap } = {}) => {
    if (cap != null) hint = `${value === '' || value == null ? (ph ?? '—') : value} / ${cap}` + (hint ? ' · ' + hint : '');
    const i = h('input', { type: 'number', inputmode: 'decimal', step, value: value ?? '', placeholder: ph ?? '', id: id || null, 'aria-label': label + (cap != null ? ` (max ${cap})` : '') });
    i.addEventListener('change', () => act(onSet)(i.value)); i.addEventListener('keydown', e => { if (e.key === 'Enter') i.blur(); e.stopPropagation(); });
    return h('label', { class: 'adField' }, h('span', {}, label), i, hint ? h('small', {}, hint) : null);
  };
  const text = (label, value, onSet, { id, ph, max = 32 } = {}) => {
    const i = h('input', { type: 'text', value: value ?? '', placeholder: ph || '', maxlength: String(max), id: id || null, 'aria-label': label });
    i.addEventListener('change', () => act(onSet)(i.value)); i.addEventListener('keydown', e => { if (e.key === 'Enter') i.blur(); e.stopPropagation(); });
    return h('label', { class: 'adField wide' }, h('span', {}, label), i);
  };
  const btn = (label, fn, cls = '', attrs = {}) => h('button', { class: 'btn small ' + cls, onclick: act(fn), ...attrs }, label);
  const chips = (list, cur, fn, attr) => h('div', { class: 'adChips' }, list.map(([v, l]) => h('button', { class: 'chip' + (cur === v ? ' on' : ''), [attr || 'data-v']: v, onclick: act(() => fn(v)) }, l)));
  const toggle = (label, on, fn, id) => h('button', { class: 'adToggle' + (on ? ' on' : ''), id: id || null, role: 'switch', 'aria-checked': String(!!on), onclick: act(() => fn(!on)) }, h('i'), label);
  const wave2 = (name) => h('div', { class: 'adW2', 'aria-disabled': 'true' }, h('span', {}, name), h('span', { class: 'pill' }, 'Wave 2'));

  function render() {
    if (!panel) return;
    const free = (t) => FREE.includes(t), pc = !!(app.profile && app.game.player); if (!pc && !free(tab)) tab = 'luck'; // v1.120.20: from the main menu only the tabs that need no character show
    panel.querySelectorAll('.adTabs button').forEach(b => { b.hidden = !pc && !free(b.dataset.adtab); b.classList.toggle('on', b.dataset.adtab === tab); b.setAttribute('aria-selected', String(b.dataset.adtab === tab)); });
    const scroll = body.scrollTop; clear(body);
    if (free(tab)) { VIEWS[tab](body); return; }
    if (!app.profile || !app.game.player) { body.append(card('No shinobi loaded', h('p', {}, 'Press Play (or create a character), then open this panel again with ` or the ⚡ Admin button.'))); return; }
    VIEWS[tab](body); body.scrollTop = scroll;
  }
  api.render = render;

  const VIEWS = {
    luck(el) { // v1.120.20 🍀 Luck Boost tab (its UI is in the lk.js chunk on the assets site)
      el.textContent = 'Loading…'; loadLk().then(m => { if (tab === 'luck') m.view(clear(el), { card, chips, btn, say, render, F: LKF }); }).catch(() => { el.textContent = 'Offline'; }); },
    online(el) { // v1.116 multiplayer owner tools: online players, end a duel, disband a party, cloud save lookup / wipe (server checks the owner code)
      const gc = () => { try { return sessionStorage.getItem('shinobi_owner_code_session') || localStorage.getItem('shinobi_owner_login') || ''; } catch (e) { return ''; } };
      loadMpx().then(m => m.adminView(el, gc)).catch(() => el.append(card('Online', h('p', {}, 'The multiplayer tools could not load. Check the connection.')))); },
    clanpack(el) { ckAdminView(app, el, ops); }, // v1.118 clan pack owner tools (set clan, stages, awaken, spear)
    events(el) { // v1.117 owner crate drops (the game's server checks the owner code and judges every claim)
      evAdminView(app, el, () => { try { return sessionStorage.getItem('shinobi_owner_code_session') || localStorage.getItem('shinobi_owner_login') || ''; } catch (e) { return ''; } }); },
    server(el) { // v1.116: server-wide owner controls inside God Mode
      const getCode = () => { try { return sessionStorage.getItem('shinobi_owner_code_session') || localStorage.getItem('shinobi_owner_login') || ''; } catch (e) { return ''; } };
      const msg = h('div', { class: 'adMsg', id: 'adSrvMsg' });
      const say = (t, bad) => { msg.textContent = t; msg.style.color = bad ? '#ff8a8a' : ''; };
      const inp = h('input', { type: 'password', placeholder: 'Owner code', id: 'adSrvCode', value: getCode() });
      el.append(card('Reset everyone\'s slots', h('p', {}, 'Wipes all 5 save slots for every player. Your device wipes right away; everyone else within ~10 sec if they are in the game, or the moment they next open it.'),
        h('div', { class: 'adRow' }, inp, h('button', { class: 'btn small danger', id: 'adResetAll', onclick: () => confirmDlg('Reset EVERY player\'s save slots? Everyone starts fresh. This cannot be undone.', async () => { const code = inp.value.trim(); if (!code) { say('Type the owner code first', true); return; } say('Working…'); const m = await import('./serverAdmin.js'); const r = await m.resetEveryone(code); if (r.ok) { try { sessionStorage.setItem('shinobi_owner_code_session', code); } catch (e) {} say('✅ Reset done. Reloading…'); } else say(r.error, true); }) }, '♻ Reset everyone\'s slots')), msg));
      // v1.116 mobile lock (Trae, Nov 10 12:18 AM): phones/tablets see "Mobile is currently unavailable"; the owner still gets in with his code
      const st = h('b', { id: 'adMobState' }, 'checking…'); const mm = h('div', { class: 'adMsg', id: 'adMobMsg' });
      const setLock = async (lock) => { const code = inp.value.trim() || getCode(); if (!code) { mm.textContent = 'Type the owner code first'; return; } mm.textContent = 'Working…';
        try { const j = await (await fetch('/api/admin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, action: lock ? 'mobile_lock' : 'mobile_unlock' }) })).json();
          if (j.ok) { try { sessionStorage.setItem('shinobi_owner_code_session', code); } catch (e) {} ops.log && ops.log(lock ? 'mobileLock' : 'mobileUnlock', []); st.textContent = j.status.mobileLock !== false ? 'Locked' : 'Unlocked'; mm.textContent = lock ? '🔒 Phones and tablets now see the "mobile unavailable" screen (open games are sent there within ~10 s). Your code still gets you in.' : '🔓 Mobile players can play again.'; }
          else mm.textContent = j.error === 'wrong code' ? 'Wrong code' : (j.error || 'refused'); } catch (e) { mm.textContent = 'No connection to the game server'; } };
      fetch('/api/status?x=' + Date.now()).then(r => r.json()).then(s => { st.textContent = s.mobileLock !== false ? 'Locked' : 'Unlocked'; }).catch(() => { st.textContent = 'unknown (offline)'; });
      // Owner Clans switch (Trae, Nov 10 11:49 PM): take a clan off the roll wheel for everyone and pause its quest line; ON brings both back. Owners keep the clan and its progress.
      { const cm = h('div', { class: 'adMsg', id: 'adClanMsg' }); const grid = h('div', { class: 'adClanGrid', id: 'adClans', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: '6px', margin: '6px 0' } });
        let off = new Set(); const ids = [...new Set(CLAN_ROLL.map(c => c.id))];
        const paint = () => { clear(grid); for (const id of ids) { const c = CLANS[id]; if (!c) continue; const on = !off.has(id);
          grid.append(h('button', { class: 'btn small', 'data-clan-toggle': id, 'aria-pressed': String(on), title: on ? 'On the wheel. Tap to take it off.' : 'Off the wheel, quests paused. Tap to put it back.', onclick: () => setClan(id, !on), style: { background: on ? '#173322' : '#3a1414', border: '1px solid ' + (on ? '#3fbf6a' : '#a33'), color: '#f2f2f2' } }, c.name, ' · ', h('b', { style: { color: on ? '#5fe08a' : '#ff6b6b' } }, on ? 'ON' : 'OFF'))); } };
        const setClan = async (id, on) => { const code = inp.value.trim() || getCode(); if (!code) { cm.textContent = 'Type the owner code first'; return; } cm.textContent = 'Working…';
          try { const j = await (await fetch('/api/admin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, action: 'clans', id, on }) })).json();
            if (j.ok) { try { sessionStorage.setItem('shinobi_owner_code_session', code); } catch (e) {} off = new Set(j.status.disabledClans || []); import('../core/clanOff.js').then(m => m.setClanOff([...off])); ops.log && ops.log('clan' + (on ? 'On' : 'Off'), [id]); paint(); cm.textContent = on ? `✅ ${CLANS[id].name} is back on the wheel and its quests are running again.` : `⛔ ${CLANS[id].name} is off the wheel for everyone. Its quest line is paused; players who have it keep the clan and their progress.`; }
            else cm.textContent = j.error === 'wrong code' ? 'Wrong code' : (j.error || 'refused'); } catch (e) { cm.textContent = 'No connection to the game server'; } };
        fetch('/api/status?x=' + Date.now()).then(r => r.json()).then(s => { off = new Set(s.disabledClans || []); paint(); }).catch(() => { paint(); cm.textContent = 'Server status unknown (offline)'; });
        el.append(card('Clans on the roll wheel', h('p', {}, 'OFF takes a clan out of every player\'s clan roll and pauses its quest line (missions hide, nothing progresses). Players who already have it keep the clan and their saved progress. ON puts it back with progress intact. Uses the owner code above.'), grid, cm)); }
      // v1.116 tournaments (Trae's spec §8 + §11 "manage tournaments"): every control is checked by the game's server with the owner code
      { const tst = h('div', { class: 'adKv', id: 'adTnState' }, h('b', {}, 'Tournament'), 'checking…'); const tm = h('div', { class: 'adMsg', id: 'adTnMsg' }); const mins = h('input', { type: 'number', id: 'adTnMins', value: '2', min: '1', max: '60', style: { width: '64px' } }); const every = h('input', { type: 'number', id: 'adTnEvery', value: '2', min: '1', max: '48', style: { width: '64px' } });
        const show = (t) => { clear(tst); if (!t || t.none) { tst.append(h('b', {}, 'Tournament'), 'none scheduled'); return; } tst.append(h('b', {}, 'Tournament'), `${t.status} · starts ${new Date(t.startAt).toLocaleTimeString()} · ${t.entrants.length}/${t.size}`, h('b', {}, 'Schedule'), t.cfg ? (t.cfg.on ? `every ${t.cfg.every} h` : 'off') : '?'); };
        const tAct = async (action, extra = {}) => { const code = inp.value.trim() || getCode(); if (!code) { tm.textContent = 'Type the owner code first'; return; } tm.textContent = 'Working…';
          try { const j = await (await fetch('/api/admin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, action, ...extra }) })).json(); if (j.ok) { ops.log && ops.log(action, Object.values(extra)); show(j.t); tm.textContent = '✅ Done'; } else tm.textContent = j.error === 'wrong code' ? 'Wrong code' : (j.error || 'refused'); } catch (e) { tm.textContent = 'No connection to the game server'; } };
        fetch('/api/tourney?x=' + Date.now()).then(r => r.json()).then(j => show(j.t)).catch(() => { clear(tst); tst.append(h('b', {}, 'Tournament'), 'server offline'); });
        el.append(card('Tournaments', tst, h('div', { class: 'adRow' }, mins, h('button', { class: 'btn small primary', id: 'adTnStart', onclick: () => tAct('t_start', { minutes: Number(mins.value) }) }, '⚔ Start one (sign-ups for N min)'), h('button', { class: 'btn small danger', id: 'adTnCancel', onclick: () => tAct('t_cancel') }, 'Cancel current')),
          h('div', { class: 'adRow' }, every, h('button', { class: 'btn small', id: 'adTnSched', onclick: () => tAct('t_schedule', { every: Number(every.value), on: true }) }, 'Auto-schedule every N hours'), h('button', { class: 'btn small', id: 'adTnOff', onclick: () => tAct('t_schedule', { every: Number(every.value), on: false }) }, 'Schedule off'), h('button', { class: 'btn small', id: 'adTnHof', onclick: () => confirmDlg('Clear the hall of champions?', () => { tAct('t_hof_clear'); return ''; }) }, 'Clear hall of champions')), tm)); }
      el.append(card('Mobile access', h('div', { class: 'adKv' }, h('b', {}, 'Phones & tablets'), st), h('div', { class: 'adRow' }, h('button', { class: 'btn small danger', id: 'adMobLock', onclick: () => setLock(true) }, '🔒 Lock mobile'), h('button', { class: 'btn small primary', id: 'adMobUnlock', onclick: () => setLock(false) }, '🔓 Unlock mobile')), mm));
    },
    keshav(el) { // v1.116 Keshav limited admin controls (stored + enforced on the game's server)
      const getCode = () => { try { return sessionStorage.getItem('shinobi_owner_code_session') || localStorage.getItem('shinobi_owner_login') || ''; } catch (e) { return ''; } };
      if (!getCode()) { const inp = h('input', { type: 'password', placeholder: 'Owner code (once)', autocomplete: 'off' });
        el.append(card('KESHAV · LIMITED ADMIN', h('p', {}, 'The game\'s server checks the owner code before changing Keshav\'s permissions. Type it once:'), inp, h('button', { class: 'btn primary', onclick: () => { try { sessionStorage.setItem('shinobi_owner_code_session', inp.value.trim()); } catch (e) {} render(); } }, 'Continue'))); return; }
      import('./serverAdmin.js').then(m => el.append(card('KESHAV · LIMITED ADMIN', h('p', { class: 'muted' }, 'Keshav opens Menu → Staff and types his code. Everything here is saved on the game\'s server.'), m.kaOwnerBox(getCode))));
    },
    overview(el) {
      const p = app.profile, pl = app.game.player, s = app.game.powers.status(), d = S.derived(p);
      el.append(card('Your shinobi', h('div', { class: 'adKv' },
        h('b', {}, 'Name'), p.name + (p.title ? `  « ${p.title} »` : ''), h('b', {}, 'Level / rank'), `Lv ${p.level} · ${S.rankOf(p)}`, h('b', {}, 'Clan / village'), `${CLANS[p.clan].name} · ${VILLAGES[p.village].full}`,
        h('b', {}, 'HP / chakra'), `${Math.ceil(pl.hp)}/${pl.maxHp} · ${Math.floor(pl.chakra)}/${pl.maxChakra}`, h('b', {}, 'STR CHK AGI VIT'), `${p.attrs.str} · ${p.attrs.chk} · ${p.attrs.agi} · ${p.attrs.vit}`, h('b', {}, 'Ryo'), String(p.ryo),
        h('b', {}, 'Eyes'), s.eyes.length ? s.eyes.map(e => e.name + (e.stageName ? ` (${e.stageName})` : '')).join(', ') : 'none',
        h('b', {}, 'Tailed beast'), s.beast ? `${s.beast} · sync ${Math.floor(s.sync)}` : 'none', h('b', {}, 'Special'), [s.sage && 'Sage Mode', s.gates && 'Eight Gates'].filter(Boolean).join(', ') || 'none',
        h('b', {}, 'Crit / jutsu power'), `${Math.round(d.crit * 100)}% · ×${d.jutsuMul.toFixed(2)}`)),
        card('Quick controls', h('div', { class: 'adRow' }, toggle('God mode', p.godmode, v => ops.godmode(v), 'adGod'),
          btn('Heal & refill', () => { pl.hp = pl.maxHp; pl.chakra = pl.maxChakra; pl.stamina = pl.maxStamina; pl.dead = false; return 'Fully restored'; }),
          btn('Kill all enemies', () => ops.killAll(), 'danger'), btn('Unlock everything', () => ops.unlockAll(), 'primary'))),
        card('🛡 Susanoo (testing)', h('p', { class: 'muted' }, 'Normally only Eternal Mangekyo owners can raise it. Force lets you test it on any character (this session only).'),
          h('div', { class: 'adRow' }, toggle('Force Susanoo', !!(app.game.sus && app.game.sus.force), v => { app.game.sus.force = v; return v ? 'Susanoo forced on (session)' : 'Susanoo back to EMS-only'; }, 'adSusForce'),
          h('button', { class: 'btn small', id: 'adSusStrain', onclick: (ev) => { const s = app.game.sus; const nx = { auto: 'on', on: 'off', off: 'auto' }[s.strainMode || 'auto']; s.strainMode = nx; ev.target.textContent = `Eye strain: ${nx}`; bus.emit('toast', { text: `Susanoo eye strain: ${nx === 'auto' ? 'by mastery' : nx === 'on' ? 'always' : 'never'}` }); } }, 'Eye strain: auto'),
            btn('Give Eternal Mangekyo', () => ops.setEye('eternal', 1), '', { id: 'adSusEms' }),
            btn('Raise / release now', () => { const s = app.game.sus; s.cd = 0; if (app.profile) { app.profile.eyesOn = true; app.profile.eyesOff = false; } /* C11: the owner tool forces it: eyes on */ s.toggle(); return s.on() ? 'Susanoo raised' : 'Susanoo released'; }, 'primary', { id: 'adSusNow' }),
            btn('Reset cooldown', () => { app.game.sus.cd = 0; return 'Susanoo ready'; }, '', { id: 'adSusCd' }))),
        card('Saving & access', h('p', {}, 'Every change applies instantly and is saved in this browser on this device (it survives refresh). To use the same character on another device, upload it with ☁ Cloud Save on the main menu and download it there.'),
          h('p', { class: 'muted' }, 'This panel is hidden from players and locked behind your owner code, so keep the code private.'),
          h('div', { class: 'adRow' }, btn('Lock panel on this device', () => { try { localStorage.removeItem(DEVICE_KEY); sessionStorage.removeItem(DEVICE_KEY); localStorage.removeItem('shinobi_owner_login'); sessionStorage.removeItem('shinobi_owner_code_session'); } catch (e) {} unlocked = false; close(); document.querySelectorAll('.adHudBtn').forEach(b => b.remove()); return 'Locked'; }))));
    },
    player(el) {
      const p = app.profile, a = p.appearance;
      el.append(card('Identity', h('div', { class: 'adGrid2' }, text('Name', p.name, v => ops.setName(v), { id: 'adName', max: 20 }), text('Title (nameplate + HUD)', p.title, v => ops.setTitle(v), { id: 'adTitle', ph: 'e.g. Shadow of the Village' })),
        h('div', { class: 'adLab' }, 'Title presets'), chips([['', 'None'], ...TITLES.map(t => [t, t])], p.title, v => ops.setTitle(v), 'data-title')),
        card('Rank', chips([['', 'Follow level'], ...RANKS.map(r => [r.name, r.name])], p.rankOverride || '', v => ops.setRank(v), 'data-rank'), h('p', { class: 'muted' }, 'An owner rank counts for requirements (e.g. Jonin-only missions).')),
        card('Clan (bloodline)', chips(Object.values(CLANS).map(c => [c.id, c.name]), p.clan, v => ops.setClan(v), 'data-clan'), h('p', { class: 'muted' }, CLANS[p.clan].passive.name + ': ' + CLANS[p.clan].passive.desc)),
        card('Village', chips(Object.values(VILLAGES).map(v => [v.id, v.name]), p.village, v => ops.setVillage(v), 'data-village'), h('p', { class: 'muted' }, 'Switching rebuilds the world in that village’s colours and moves you to its plaza.')),
        card('Appearance', h('div', { class: 'adLab' }, 'Body'), chips([['male', 'Male'], ['female', 'Female']], a.body, v => ops.setLook('body', v)),
          h('div', { class: 'adLab' }, 'Hair'), chips(HAIRSTYLES.map(x => [x.id, x.name]), a.hairstyle, v => ops.setLook('hairstyle', v)),
          h('div', { class: 'adLab' }, 'Hair colour'), swatches(HAIR_COLORS, a.hair, v => ops.setLook('hair', v)),
          h('div', { class: 'adLab' }, 'Eye colour (base, under any dojutsu)'), swatches(EYE_COLORS, a.eyes, v => ops.setLook('eyes', v)),
          h('div', { class: 'adLab' }, 'Outfit'), swatches(OUTFIT_COLORS, a.outfit, v => ops.setLook('outfit', v)),
          h('div', { class: 'adLab' }, 'Headband'), chips(HEADBANDS.map(x => [x.id, x.name]), a.headband, v => ops.setLook('headband', v)),
          h('div', { class: 'adRow' }, btn('Open full look editor', () => { close(); app.editLook(); return ''; }))),
        card('Record', h('div', { class: 'adKv' }, h('b', {}, 'Rogues defeated'), String(p.kills - p.bossKills), h('b', {}, 'Bosses defeated'), String(p.bossKills), h('b', {}, 'Missions done'), String(p.missions.done.length), h('b', {}, 'Play time'), `${Math.round(p.playSeconds / 60)} min`)));
      function swatches(list, cur, fn) { return h('div', { class: 'adChips' }, list.map(c => h('button', { class: 'sw' + (cur === c ? ' on' : ''), style: { background: c }, 'aria-label': c, onclick: act(() => fn(c)) }))); }
    },
    stats(el) {
      const C = S.STAT_CAPS; const p = app.profile; const o = p.over; const base = S.derived({ ...p, over: {} });
      el.append(card('Level & progress', h('div', { class: 'adGrid' },
        num('Level', p.level, v => ops.setLevel(v), { id: 'adLevel', cap: C.level }), num('XP', p.xp, v => ops.setXp(v), { id: 'adXp', hint: `next level at ${S.xpForLevel(p.level)}` }),
        num('Attribute points', p.points, v => ops.setPoints(v), { id: 'adPoints', cap: C.points }), num('Ryo', p.ryo, v => ops.setRyo(v), { id: 'adRyo', cap: C.ryo }))),
        card(`Attributes (cap ${C.attr} each)`, h('div', { class: 'adGrid' }, ...[['str', 'STR · melee'], ['chk', 'CHAKRA · jutsu & pool'], ['agi', 'AGI · speed & crit'], ['vit', 'VIT · health']].map(([k, l]) => num(l, p.attrs[k], v => ops.setAttr(k, v), { id: 'adAttr_' + k, cap: C.attr })))),
        card('Pools & regeneration', h('p', { class: 'muted' }, 'Leave a box empty to use the normal value (shown in grey). Numbers above a cap are clamped to it.'), h('div', { class: 'adGrid' },
          ...[['maxHp', 'Max HP'], ['maxChakra', 'Max chakra'], ['maxStamina', 'Max stamina'], ['hpRegen', 'HP regen /s'], ['chakraRegen', 'Chakra regen /s'], ['staminaRegen', 'Stamina regen /s']]
            .map(([k, l]) => num(l, o[k], v => ops.setOverride(k, v), { id: 'adOver_' + k, step: 'any', ph: String(Math.round(base[k] * 10) / 10), cap: C[k] })))),
        card('Hard caps (nothing can exceed these)', h('p', { class: 'muted', id: 'adCaps' }, `Level ${C.level} · each attribute ${C.attr} · points ${C.points} · ryo ${C.ryo.toLocaleString()} · HP ${C.maxHp.toLocaleString()} · chakra ${C.maxChakra.toLocaleString()} · stamina ${C.maxStamina} · regen ${C.hpRegen}/s · melee & jutsu ×${C.meleeMul} · crit ${C.crit * 100}% · armor ${C.armor * 100}% · stacked modes: ×${C.modeMul} damage, ${C.modeReduction * 100}% reduction max · one hit ${C.hitDamage.toLocaleString()} · jutsu damage ${C.jutsuDamage} · item stack ${C.itemStack} · run ${C.speed} m/s · dash ${C.dash} m/s`)),
        card('Result', (() => { const d = S.derived(p); return h('div', { class: 'adKv' }, h('b', {}, 'Max HP / chakra / stamina'), `${d.maxHp} / ${d.maxChakra} / ${d.maxStamina}`, h('b', {}, 'Regen HP / chakra / stamina'), `${d.hpRegen.toFixed(1)} / ${d.chakraRegen.toFixed(1)} / ${d.staminaRegen.toFixed(1)}`, h('b', {}, 'Melee ×, jutsu ×'), `${d.meleeMul.toFixed(2)} · ${d.jutsuMul.toFixed(2)}`, h('b', {}, 'Crit · speed'), `${Math.round(d.crit * 100)}% · ${d.speed.toFixed(1)} m/s`,
          h('b', {}, 'Movement caps'), h('span', { id: 'adSpeedCap' }, `run speed capped at ${S.MOVE_CAP} m/s (2× base ${S.BASE_SPEED})${d.speedCapped ? ` · your stats ask for ${d.speedRaw.toFixed(1)} m/s` : ''} · gates, cloaks and Divine Origin stay inside the cap · dashes and blinks ≤ ${S.DASH_CAP} m/s · attack speed is fixed (no stat changes it)`)); })()));
    },
    bloodlines(el) {
      const p = app.profile, gp = app.game.powers;
      const eyes = h('div', { class: 'adCards' });
      for (const [id, d] of Object.entries(DOJUTSU)) {
        if (d.wave !== 1) { eyes.append(wave2(d.name)); continue; }
        const st = S.eyeStage(p, id), own = p.powers.eyes[id] || 0; const max = d.maxStage || 1;
        const opts = [[0, 'None'], ...Array.from({ length: max }, (_, i) => [i + 1, max > 1 ? (d.stageNames || [])[i] || 'Stage ' + (i + 1) : 'Granted'])];
        eyes.append(h('div', { class: 'adEye', style: { borderColor: d.color } }, h('div', { class: 't' }, h('i', { class: 'eyeDot', style: { background: d.color } }), d.name, st && !own ? h('span', { class: 'pill' }, 'included') : null),
          h('p', { class: 'muted' }, d.desc), h('div', { class: 'adChips' }, opts.map(([v, l]) => h('button', { class: 'chip' + (own === v ? ' on' : ''), 'data-eye': `${id}:${v}`, onclick: act(() => ops.setEye(id, v)) }, l)))));
      }
      el.append(card('Dojutsu (eyes) · stack as many as you want', eyes, h('p', { class: 'muted' }, 'Granted eyes glow on your character (two different eyes show one in each socket) and show as HUD badges.')));
      el.append(card('Clan bloodline', chips(Object.values(CLANS).map(c => [c.id, c.name]), p.clan, v => ops.setClan(v), 'data-bclan')));
      const sp = h('div', { class: 'adCards' });
      sp.append(h('div', { class: 'adEye', style: { borderColor: '#ff9a20' } }, h('div', { class: 't' }, '🐸 Sage Mode', p.powers.sage ? h('span', { class: 'pill' }, gp.sageT > 0 ? `active ${Math.ceil(gp.sageT)}s` : 'learned') : null), h('p', { class: 'muted' }, SPECIAL.sage.desc),
        h('div', { class: 'adRow' }, toggle('Learned', p.powers.sage, v => ops.grantSage(v), 'adSage'), btn('Activate now', () => ops.activateSage(), 'primary', { id: 'adSageGo' }))));
      sp.append(h('div', { class: 'adEye', style: { borderColor: '#50e070' } }, h('div', { class: 't' }, '⛩ Eight Gates', p.powers.gates ? h('span', { class: 'pill' }, gp.gate ? `gate ${gp.gate} open` : 'learned') : null), h('p', { class: 'muted' }, SPECIAL.gates.desc),
        h('div', { class: 'adRow' }, toggle('Learned', p.powers.gates, v => ops.grantGates(v), 'adGates')),
        h('div', { class: 'adChips' }, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => h('button', { class: 'chip' + (gp.gate === n ? ' on' : ''), 'data-gate': n, onclick: act(() => ops.setGate(n)) }, n ? 'Gate ' + n : 'Closed')))));
      for (const [k, d] of Object.entries(W2.W2)) { const on = W2.has(p, k); sp.append(h('div', { class: 'adEye', style: { borderColor: '#ffd060' } }, h('div', { class: 't' }, '✨ ' + SPECIAL[k].name, on ? h('span', { class: 'pill' }, 'awakened') : null), h('p', { class: 'muted' }, `${d.effect} Players: ${d.req}.`),
        h('div', { class: 'adRow' }, toggle('Granted', on, v => ops.w2Grant(k, v), 'adW2_' + k)))); }
      el.append(card('Special powers', sp, h('p', { class: 'muted' }, 'Kekkei Genkai releases add their technique to your jutsu list (equip it in Jutsu). Players awaken these by themselves when they meet the requirement.')));
    },
    rin(el) {
      const p = app.profile, gr = app.game.rin, rs = gr.status(); const st = rs.stage; const known = new Set(S.knownJutsu(p));
      const doneN = RIN_MISSIONS.filter(m => p.missions.done.includes(m.id)).length;
      el.append(card('Rin Clan · 輪一族', h('div', { class: 'adKv' }, h('b', {}, 'Clan'), CLANS[p.clan].name + (p.clan !== 'rin' && S.rinBlood(p) ? ' (owner-granted Rin powers)' : ''), h('b', {}, 'Rinshōgan'), st ? `Stage ${st} · ${RIN_EYE.rinshogan.stageNames[st - 1]}` : 'none / dormant',
        h('b', {}, 'Techniques'), `${Object.keys(RIN_JUTSU).filter(id => known.has(id)).length} / ${Object.keys(RIN_JUTSU).length} learned · bar: ${p.rin.slots.map(j => j ? RIN_JUTSU[j].name : '—').join(', ')}`, h('b', {}, 'Divine Origin'), rs.canOrigin ? (rs.origin > 0 ? `ACTIVE ${Math.ceil(rs.origin)}s` : 'unlocked') : 'locked',
        h('b', {}, 'Rin missions'), `${doneN} / ${RIN_MISSIONS.length} done · records ${p.rin.records.length}/6`),
        h('div', { class: 'adRow' }, btn(p.clan === 'rin' ? 'You are Rin ✔' : 'Give me the Rin Clan', () => ops.giveRinClan(), 'primary', { id: 'adRinClan' }), btn('Unlock all Rin techniques', () => ops.unlockRinTechniques(), '', { id: 'adRinTech' }))));
      el.append(card('Rinshōgan stage', h('div', { class: 'adChips' }, [0, 1, 2, 3, 4].map(n => h('button', { class: 'chip' + (st === n ? ' on' : ''), 'data-rinstage': n, onclick: act(() => ops.grantRinshogan(n)) }, n ? `${n} · ${RIN_EYE.rinshogan.stageNames[n - 1]}` : 'None'))),
        h('p', { class: 'muted' }, 'Stacks with every other eye: two different eyes show one in each socket.')));
      const tech = h('div', { class: 'adJlist' });
      for (const [id, j] of Object.entries(RIN_JUTSU)) { const m = p.jmods[id] || {};
        tech.append(h('div', { class: 'adJ' }, h('div', { class: 't' }, j.icon + ' ' + j.name, h('span', { class: 'pill' }, known.has(id) ? 'learned' : 'locked'), h('span', { class: 'muted' }, ` stage ${j.rinStage}`)),
          h('div', { class: 'adGrid' }, num('Damage', m.damage, v => ops.setJutsuMod(id, 'damage', v), { ph: String(j.power), id: `adRinDmg_${id}` }), num('Chakra cost', m.cost, v => ops.setJutsuMod(id, 'cost', v), { ph: String(j.cost) }), num('Cooldown s', m.cooldown, v => ops.setJutsuMod(id, 'cooldown', v), { ph: String(j.cooldown), step: 'any' })))); }
      el.append(card('Rin techniques · edit stats', tech));
      const om = (p.rin.mods && p.rin.mods.origin) || {};
      el.append(card('Divine Origin (神源)', h('p', { class: 'muted' }, DIVINE_ORIGIN.desc),
        h('div', { class: 'adRow' }, toggle('Unlocked', p.rin.origin, v => ops.unlockOrigin(v), 'adOriginUnlock'), btn(rs.origin > 0 ? 'Active' : 'Activate now', () => ops.activateOrigin(), 'primary', { id: 'adOriginGo' })),
        h('div', { class: 'adGrid' }, ...[['duration', 'Duration s'], ['cooldown', 'Recharge s'], ['dmg', 'Damage ×'], ['armor', 'Damage taken cut (0-0.95)'], ['speed', 'Speed × (capped)'], ['chakraMul', 'Chakra pool ×'], ['chakraRegen', 'Chakra regen /s'], ['cdMul', 'Cooldown speed (0.5 = 2× faster)']]
          .map(([k, l]) => num(l, om[k], v => ops.setOriginMod(k, v), { ph: String(DIVINE_ORIGIN[k]), step: 'any', id: 'adOrigin_' + k })))));
      const eye = p.rin.eye || {}; const c1 = h('input', { type: 'color', id: 'adRinC1', value: eye.c1 || RIN_EYE.rinshogan.color, 'aria-label': 'Outer eye colour' }); const c2 = h('input', { type: 'color', id: 'adRinC2', value: eye.c2 || RIN_EYE.rinshogan.color2, 'aria-label': 'Divine core colour' });
      const setC = () => act(() => ops.setRinEye(c1.value, c2.value), false)(); c1.addEventListener('input', setC); c2.addEventListener('input', setC);
      el.append(card('Eye appearance', h('div', { class: 'adRow' }, h('label', { class: 'adField' }, h('span', {}, 'Outer (iris)'), c1), h('label', { class: 'adField' }, h('span', {}, 'Divine core'), c2)),
        h('div', { class: 'adChips' }, [['#e0102c', '#4a1080', 'Crimson / violet'], ['#ffcf4a', '#1a1a1a', 'Gold / black'], ['#3ab8ff', '#f0f0ff', 'Azure / white'], ['#2fe07a', '#0a3a20', 'Emerald']].map(([a, b, l]) => h('button', { class: 'chip', onclick: act(() => ops.setRinEye(a, b)) }, l)), h('button', { class: 'chip', onclick: act(() => ops.setRinEye(null)) }, 'Reset')),
        h('p', { class: 'muted' }, 'Shows on your character right away (the Divine core shows at stage 4).')));
      el.append(card('Progression bypass', h('div', { class: 'adKv' }, ...RIN_MISSIONS.flatMap(m => [h('b', {}, m.title), S.missionStatus(p, m)])),
        h('div', { class: 'adRow' }, btn('Complete next Rin mission', () => ops.completeRinMission(), '', { id: 'adRinNext' }), btn('Complete every Rin mission', () => ops.completeAllRin(), '', { id: 'adRinAll' }))));
      const forced = ops.forcedRoll(); const pre = h('pre', { class: 'adLog', id: 'adOddsOut' }, '');
      el.append(card('Clan roll (owner)', h('p', { class: 'muted' }, `Players roll their clan: Rin and Vex are each 1 in 2000. Force the next roll (new character or reroll) for testing. ${forced ? 'Next roll: ' + CLANS[forced].name : 'Next roll: random'}`),
        h('div', { class: 'adChips' }, h('button', { class: 'chip' + (!forced ? ' on' : ''), 'data-force': 'off', onclick: act(() => ops.forceRoll('off')) }, 'Random'), ...CLAN_ROLL.map(c => h('button', { class: 'chip' + (forced === c.id ? ' on' : ''), 'data-force': c.id, onclick: act(() => ops.forceRoll(c.id)) }, CLANS[c.id].name))),
        h('div', { class: 'adRow' }, h('button', { class: 'btn small', id: 'adOdds', onclick: () => { pre.textContent = ops.rollOdds(200000); } }, 'Simulate 200,000 rolls'), btn('+3 Clan Spins', () => ops.giveSpins(3))), pre));
      el.append(card('Remove / reset', h('div', { class: 'adRow' }, h('button', { class: 'btn small danger', id: 'adRinReset', onclick: () => confirmDlg('Remove every Rin ability and reset Rin progress?', () => ops.resetRin()) }, 'Remove & reset Rin abilities')),
        h('div', { class: 'adW2', 'aria-disabled': 'true' }, h('span', {}, 'Give Rin Clan powers to other players'), h('span', { class: 'pill' }, 'Coming in a later update')),
        h('p', { class: 'muted' }, 'Giving powers to other players is coming in a later update.')));
    },
    progression(el) { // v1.116 owner controls for the progression system (never reachable by Keshav)
      const p = app.profile; const ci = PG.clanInfo(p);
      { const sm = PG.summary(p); const jmTop = Object.entries(p.jm || {}).map(([k, m]) => [k, S.masteryOf(p, k).lvl]).sort((a, b) => b[1] - a[1]).slice(0, 4);
        el.append(card(`Progression · ${p.name}`, h('div', { class: 'adKv', id: 'adPgView' }, h('b', {}, 'Clan'), `${CLANS[sm.clan].name} · mastery ${sm.cm}/10${sm.aw ? ' · AWAKENED' : ''}`, h('b', {}, 'Eyes'), sm.eyes.length ? sm.eyes.map(e => e.replace(/(\d+)$/, ' $1')).join(', ') : 'none',
          h('b', {}, 'Beast'), sm.beast ? `${BEASTS[sm.beast[0]].name} · sync ${sm.beast[1]} · control ${sm.beast[2]} · ${sm.beast[3]}` : 'none', h('b', {}, 'Elements'), sm.el.length ? sm.el.map(([e, l]) => `${ELEMENTS[e].name} ${l}`).join(', ') : 'all Lv 1',
          h('b', {}, 'Top jutsu'), jmTop.length ? jmTop.map(([k, l]) => `${JUTSU[k] ? JUTSU[k].name : k} ${l}`).join(', ') : 'none yet', h('b', {}, 'Tournaments'), (() => { const t = p.tourney || {}; return `${t.champs || 0} won · ${t.finals || 0} finals · ${t.wins || 0} duels won`; })()),
          h('p', { class: 'muted' }, 'Shows the shinobi loaded on this device. Other players\' progression stays on their own devices (saves are local).'))); }
      const nIn = (id, v, min, max) => h('input', { type: 'number', id, value: String(v), min: String(min), max: String(max), style: { width: '70px' } });
      const cl = nIn('adClanLv', ci.lvl || 1, 1, 10);
      el.append(card(`Clan · ${CLANS[p.clan].name} (${CLANS[p.clan].rarity})`, h('p', { class: 'muted' }, `Mastery ${ci.lvl}/10 · ${PG.clanAwake(p) ? 'AWAKENED' : 'not awakened'}`),
        h('div', { class: 'adRow' }, cl, btn('Set clan mastery', () => ops.clanMastery(cl.value), 'primary', { id: 'adClanSet' }), btn('Force awaken', () => ops.clanAwaken(), 'danger', { id: 'adClanAwake' }))));
      { const cs = nIn('adCelStep', (p.cel && p.cel.step) || 0, 0, 6); // v1.116 Ryukami: instant grant (the hard way is the Celestial Shrine questline)
        el.append(card('Ryukami (Celestial) powers', h('p', { class: 'muted' }, `Celestial path ${(p.cel && p.cel.step) || 0}/6 · ${p.clan === 'celestial' ? 'Ryukami clan' : 'not Ryukami (grant also works on any clan)'}`),
          h('div', { class: 'adRow' }, btn('☀ Grant all Ryukami powers', () => ops.celGrant(), 'primary', { id: 'adCelGrant' }), cs, btn('Set path step', () => ops.celStep(cs.value), '', { id: 'adCelStepSet' }), btn('Ascend now', () => ops.celGod(), 'danger', { id: 'adCelGod' })))); }
      const eyes = h('div', { class: 'adChips' }, PG.EVOS.map(e => { const s = PG.evoState(p, e); return h('button', { class: 'chip' + (s.done ? ' on' : ''), 'data-adevo': e.id, onclick: act(() => ops.eyeEvolve(e.id)) }, (s.done ? '✓ ' : '') + e.name); }));
      el.append(card('Dojutsu evolution (forces the step, skips its requirements)', eyes));
      { const ce = p.customEye || {}; const nm = h('input', { type: 'text', id: 'adCeName', value: ce.name || 'Custom dojutsu', maxlength: '24' }), co = h('input', { type: 'color', id: 'adCeCol', value: ce.color || '#ff7ad8' });
        const pa = h('select', { id: 'adCePat' }, ['tomoe', 'pinwheel', 'rings', 'cycle', 'ems', 'rinnesh', 'tensei', 'jougan', 'blood', 'custom', 'slit'].map(x => h('option', { value: x, selected: (ce.pattern || 'custom') === x }, x)));
        el.append(card('Custom dojutsu designer', h('div', { class: 'adRow' }, nm, co, pa, btn('Give me this eye', () => ops.customEye(nm.value, co.value, pa.value), 'primary', { id: 'adCeGo' })))); }
      const b = p.powers.beast; if (b && BEASTS[b]) { const bi = PG.beastInfo(p, b); const sl = nIn('adBSync', bi.sync, 1, 10), tr = nIn('adBTrust', (p.powers.trust || {})[b] || 0, 0, 100);
        el.append(card(`Beast · ${BEASTS[b].name}`, h('p', { class: 'muted' }, `Sync Lv ${bi.sync}/10 · control Lv ${bi.cc} · ${bi.rel.name}`), h('div', { class: 'adRow' }, sl, btn('Set sync level', () => ops.beastSyncLv(sl.value), 'primary', { id: 'adBSyncSet' }), tr, btn('Set trust', () => ops.beastTrust(tr.value), '', { id: 'adBTrustSet' })))); }
      else el.append(card('Beast', h('p', { class: 'muted' }, 'No beast sealed. Seal one on the Tailed Beasts tab first.')));
      const els = h('div', { class: 'adCards' }); for (const k of Object.keys(ELEMENTS)) { const info = PG.elInfo(p, k); const inp = nIn('adEl_' + k, info.lvl, 1, 10);
        els.append(h('div', { class: 'adRow' }, h('b', { style: { minWidth: '80px' } }, ELEMENTS[k].name), inp, btn('Set', () => ops.elementLv(k, inp.value), '', { 'data-adel': k }))); }
      el.append(card('Element mastery', els));
      { const known = Object.keys(JUTSU).filter(k => (p.unlocked || []).includes(k) || BASE_JUTSU.includes(k) || p.jutsuSlots.includes(k)); const sel = h('select', { id: 'adJmSel' }, known.map(k => h('option', { value: k }, JUTSU[k].name))); const lv = nIn('adJmLv', 10, 1, 10);
        el.append(card('Jutsu mastery', h('div', { class: 'adRow' }, sel, lv, btn('Set mastery', () => ops.jutsuMastery(sel.value, lv.value), 'primary', { id: 'adJmSet' })))); }
      el.append(card('Reset progression (this character)', h('p', { class: 'muted' }, 'Wipes only the chosen progress. Level, items, eyes and beasts you own stay. "Reward claims" lets milestone rewards pay one more time.'),
        h('div', { class: 'adChips' }, [['clan', 'Clan mastery'], ['eyes', 'Eye XP'], ['beast', 'Beast sync'], ['elements', 'Elements'], ['jutsu', 'Jutsu mastery'], ['rewards', 'Reward claims']].map(([k, l]) => h('button', { class: 'chip', 'data-adreset': k, onclick: () => confirmDlg(`Reset ${l} for ${p.name}?`, () => ops.resetProgress(k)) }, '♻ ' + l)))));
      const L = ops.readLog().slice(-40).reverse();
      el.append(card('Admin action log (this device, last 200 kept)', h('pre', { class: 'adLog', id: 'adActLog' }, L.length ? L.map(x => `${new Date(x.t).toLocaleString()}  ${x.ok ? '✓' : '✖'} ${x.op}(${x.a.join(', ')})  ${x.r}`).join('\n') : 'Nothing logged yet.'), h('div', { class: 'adRow' }, btn('Clear log', () => ops.clearLog(), 'danger'))));
    },
    beasts(el) {
      const p = app.profile, gp = app.game.powers; const cur = p.powers.beast;
      const g = h('div', { class: 'adCards' });
      for (const [id, b] of Object.entries(BEASTS)) {
        if (b.wave !== 1) { g.append(wave2(`${b.name}`)); continue; }
        const sealed = cur === id;
        g.append(h('div', { class: 'adEye', style: { borderColor: b.color } }, h('div', { class: 't' }, h('i', { class: 'eyeDot', style: { background: b.color } }), b.name, sealed ? h('span', { class: 'pill' }, 'sealed in you') : null), h('p', { class: 'muted' }, b.desc),
          h('div', { class: 'adRow' }, sealed ? btn('Unseal', () => { confirmDlg(`Unseal ${b.name}? Its sync is lost.`, () => ops.sealBeast(null)); return ''; }, 'danger') : btn(cur ? 'Replace with this beast' : 'Seal into me', () => ops.sealBeast(id), 'primary', { 'data-seal': id }))));
      }
      el.append(card('Tailed beasts', g));
      if (cur && BEASTS[cur]) {
        const s = gp.status();
        const slider = h('input', { type: 'range', min: '0', max: '100', step: '1', value: String(Math.round(s.sync)), id: 'adSync', 'aria-label': 'Beast sync' });
        const lab = h('b', {}, String(Math.round(s.sync)));
        slider.addEventListener('input', () => { lab.textContent = slider.value; try { ops.setSync(slider.value); } catch (e) {} });
        el.append(card('Jinchuriki controls', h('div', { class: 'adField wide' }, h('span', {}, 'Beast sync meter (fills as you hit and get hit)'), h('div', { class: 'adRow' }, slider, lab)),
          h('div', { class: 'adRow' }, toggle('Partial cloak (G)', s.cloak, v => ops.cloak(v), 'adCloak'), btn('Put Tailed Beast Bomb on slot 3', () => ops.assignSlot(3, 'beastbomb'))),
          (() => { const tv = (p.powers.trust || {})[cur] || 0; const ts = h('input', { type: 'range', min: '0', max: '100', step: '1', value: String(tv), id: 'adTrust', 'aria-label': 'Beast trust' }); const tl = h('b', {}, String(tv));
            ts.addEventListener('input', () => { tl.textContent = ts.value; try { ops.setTrust(ts.value); } catch (e) {} });
            return h('div', { class: 'adField wide' }, h('span', {}, 'Inner Realm trust (30: slower cloak drain · 60: stronger cloak · 90: upgraded Beast Bomb)'), h('div', { class: 'adRow' }, ts, tl)); })(),
          h('div', { class: 'adRow' }, btn('Enter the Inner Realm now', () => ops.enterRealm(), 'primary', { id: 'adRealm' })),
          h('div', { class: 'adField wide' }, h('span', {}, `Inner Realm gate: ${(p.powers.unsealed || {})[cur] ? 'OPEN — the beast is free' : 'sealed (open it at trust 100 in the realm)'}`), h('div', { class: 'adRow' }, btn('Unseal now', () => ops.unsealBeast(true), '', { id: 'adUnseal' }), btn('Seal again', () => ops.unsealBeast(false)))),
          wave2('Custom chakra modes'),
          h('p', { class: 'muted' }, 'The cloak drains sync while active. Tailed Beast Bomb needs 30 sync: charge, launch, 10 m blast.')));
      }
      { const s2 = gp.status(); const fb = (label, id, run) => btn(label, run, s2.form === id ? 'primary' : '', { 'data-form': id });
        el.append(card('Tailed Beast Mode ladder (instant grant + activate)', h('p', { class: 'muted' }, `Now: ${s2.cloak ? s2.formName : 'no form'} · players unlock tails with trust (1 per 15), KCM 1 at trust 100 + Lv 10, KCM 2 after unsealing + Lv 14, Sage+KCM2 Lv 18, SO6P Lv 25, Baryon Lv 25 (unsealed).`),
          h('div', { class: 'adRow' }, btn('Grant every form', () => ops.grantForms(true), 'primary', { id: 'adGrantForms' }), btn('Remove grant', () => ops.grantForms(false)), btn('Release form', () => ops.releaseForm(), 'danger', { id: 'adFormOff' }), btn('Unlock Susanoo Fusion', () => ops.grantFusion(true), '', { id: 'adFusion' })),
          h('div', { class: 'adRow' }, ...[1, 2, 3, 4, 5, 6, 7].map(n => btn(`${n} tail${n > 1 ? 's' : ''}`, () => ops.activateForm('v1', n), s2.form === 'v1' && s2.tails === n ? 'primary' : '', { 'data-tails': n }))),
          h('div', { class: 'adRow' }, fb('KCM 1', 'kcm1', () => ops.activateForm('kcm1')), fb('KCM 2', 'kcm2', () => ops.activateForm('kcm2')), fb('Sage + KCM 2', 'sagekcm', () => ops.activateForm('sagekcm')), fb('Six Paths Sage', 'so6p', () => ops.activateForm('so6p')), fb('Baryon', 'baryon', () => ops.activateForm('baryon'))))); }
      el.append(card('How players get one', h('p', {}, 'Players can earn a tailed beast too, but only the hard way: “The Sealed Beast” (S-rank) shows in their Missions list, locked until Jonin, from Sealing Master Kushiro in the village. They pick a beast, pass Kushiro’s trials and the Shrine Guardians, then win the Sealing Battle at the Old Sealing Shrine. This panel skips all of it.')));
    },
    jutsu(el) {
      const p = app.profile; const known = new Set(S.knownJutsu(p)); const fixed = new Set([...BASE_JUTSU, CLANS[p.clan].signature]);
      el.append(card('Slots', h('div', { class: 'adChips' }, p.jutsuSlots.map((id, i) => JUTSU[id] && h('span', { class: 'pill big' }, `${i + 1}: ${JUTSU[id].icon} ${JUTSU[id].name}`))),
        h('div', { class: 'adRow' }, btn('Unlock every jutsu', () => ops.unlockAllJutsu(), 'primary', { id: 'adUnlockAllJ' }))));
      const list = h('div', { class: 'adList' });
      for (const [id, j] of Object.entries(JUTSU)) {
        const js = S.jutsuStat(p, id), has = known.has(id);
        list.append(h('div', { class: 'adJ' + (has ? '' : ' off'), 'data-jutsu': id },
          h('div', { class: 't' }, h('span', { class: 'ic' }, j.icon), h('b', {}, j.name), h('small', { class: 'muted' }, `${j.nature} · ${j.type}`), j.custom ? btn('Delete', () => { confirmDlg(`Delete custom jutsu ${j.name}?`, () => ops.deleteCustom(id)); return ''; }, 'danger') : null),
          h('div', { class: 'adGrid3' },
            num('Damage', js.damage, v => ops.setJutsuMod(id, 'damage', v), { id: `adJd_${id}`, step: 'any' }),
            num('Chakra cost', js.cost, v => ops.setJutsuMod(id, 'cost', v), { id: `adJc_${id}`, step: 'any' }),
            num('Cooldown s', js.cooldown, v => ops.setJutsuMod(id, 'cooldown', v), { id: `adJk_${id}`, step: 'any' })),
          h('div', { class: 'adRow' }, fixed.has(id) || j.custom ? h('span', { class: 'pill' }, j.custom ? 'custom' : 'always known') : toggle(has ? 'Unlocked' : 'Locked', has, v => ops.unlockJutsu(id, v)),
            ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => h('button', { class: 'btn small' + (p.jutsuSlots[n - 1] === id ? ' primary' : ''), 'data-slot': `${id}:${n}`, onclick: act(() => ops.assignSlot(n, id)) }, 'Slot ' + n)))));
      }
      el.append(card('Jutsu database · every technique', h('p', { class: 'muted' }, 'Damage is the base hit before your stats; Black Flame damage is per second of burn.'), list));
      // custom creator
      const f = { name: h('input', { type: 'text', id: 'cjName', maxlength: '24', placeholder: 'e.g. Crimson Dragon' }), element: h('select', { id: 'cjElement' }, Object.entries(ELEMENTS).map(([k, e]) => h('option', { value: k }, e.name))),
        color: h('input', { type: 'color', id: 'cjColor', value: '#ff6a2a' }), damage: h('input', { type: 'number', id: 'cjDamage', value: '80' }), cost: h('input', { type: 'number', id: 'cjCost', value: '30' }), cooldown: h('input', { type: 'number', id: 'cjCooldown', value: '5' }),
        shape: h('select', { id: 'cjShape' }, h('option', { value: 'projectile' }, 'Projectile'), h('option', { value: 'aoe' }, 'AOE blast around you'), h('option', { value: 'dash' }, 'Dash strike')),
        slot: h('select', { id: 'cjSlot' }, h('option', { value: '' }, 'Don’t slot it'), [1, 2, 3, 4].map(n => h('option', { value: String(n) }, 'Put on slot ' + n))) };
      f.element.addEventListener('change', () => { f.color.value = ELEMENTS[f.element.value].color; });
      for (const i of Object.values(f)) i.addEventListener('keydown', e => e.stopPropagation());
      const lab = (l, i) => h('label', { class: 'adField' }, h('span', {}, l), i);
      el.append(card('Create a custom jutsu', h('div', { class: 'adGrid' }, h('label', { class: 'adField wide' }, h('span', {}, 'Name'), f.name), lab('Element', f.element), lab('Colour', f.color), lab('Damage', f.damage), lab('Chakra cost', f.cost), lab('Cooldown s', f.cooldown), lab('Shape', f.shape), lab('Slot', f.slot)),
        h('div', { class: 'adRow' }, btn('Create jutsu', () => { const c = ops.createCustom({ name: f.name.value, element: f.element.value, color: f.color.value, damage: f.damage.value, cost: f.cost.value, cooldown: f.cooldown.value, shape: f.shape.value }); if (f.slot.value) ops.assignSlot(f.slot.value, c.id); return `Created ${c.name}${f.slot.value ? ' on slot ' + f.slot.value : ''} — it casts for real`; }, 'primary', { id: 'cjCreate' }))));
    },
    inventory(el) {
      const p = app.profile;
      el.append(card('Equipped', h('div', { class: 'adKv' }, ...['weapon', 'armor', 'feet', 'head'].flatMap(s => { const it = ITEMS[p.equipment[s]]; return [h('b', {}, s), it ? h('span', { style: { color: RARITY[it.rarity].color } }, `${it.icon} ${it.name}`) : h('span', { class: 'muted' }, 'empty')]; })),
        h('div', { class: 'adRow' }, btn('Clear whole inventory', () => { confirmDlg('Delete every item you carry (and unequip everything)?', () => ops.clearInventory()); return ''; }, 'danger'))));
      const order = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
      const items = Object.values(ITEMS).sort((a, b) => order.indexOf(a.rarity) - order.indexOf(b.rarity));
      const g = h('div', { class: 'adItems' });
      for (const it of items) {
        const r = RARITY[it.rarity]; const owned = p.inventory[it.id] || 0; const eq = Object.values(p.equipment).includes(it.id);
        const q = h('input', { type: 'number', value: it.kind === 'ammo' ? '50' : '1', min: '1', 'aria-label': 'Quantity', class: 'q' }); q.addEventListener('keydown', e => e.stopPropagation());
        g.append(h('div', { class: 'adItem', style: { borderColor: r.color }, 'data-item': it.id },
          h('div', { class: 't' }, h('span', { class: 'ic' }, it.icon), h('b', { style: { color: r.color } }, it.name), h('span', { class: 'pill', style: { background: r.color, color: '#111' } }, r.name), owned ? h('span', { class: 'pill' }, '×' + owned) : null, eq ? h('span', { class: 'pill', style: { background: '#3a6' } }, 'Equipped') : null),
          h('div', { class: 'muted d' }, it.desc),
          h('div', { class: 'adRow' }, q, btn('Give', () => ops.giveItem(it.id, q.value), 'primary', { 'data-give': it.id }),
            it.kind === 'equip' ? btn(eq ? 'Unequip' : 'Equip', () => ops.equip(it.id), '', { 'data-equip': it.id }) : null,
            it.kind === 'scroll' && owned ? btn('Read', () => S.readScroll(p, it.id) || 'Nothing happened') : null)));
      }
      el.append(card('Item spawner · every item in the game', g));
    },
    world(el) {
      const p = app.profile, g = app.game;
      const t = h('input', { type: 'range', min: '0', max: '24', step: '0.25', value: String(g.time * 24), id: 'adTime', 'aria-label': 'Time of day' });
      const tl = h('b', {}, fmt(g.time)); function fmt(x) { const hh = Math.floor(x * 24), mm = Math.floor((x * 24 % 1) * 60); return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; }
      t.addEventListener('input', () => { try { ops.setTime(Number(t.value) / 24); tl.textContent = fmt(g.time); } catch (e) {} });
      el.append(card('Time & weather', h('div', { class: 'adField wide' }, h('span', {}, 'Time of day'), h('div', { class: 'adRow' }, t, tl)),
        h('div', { class: 'adRow' }, toggle('Freeze time', p.world.frozen, v => ops.freeze(v), 'adFreeze'), toggle('Rain', p.world.rain, v => ops.rain(v), 'adRain'), toggle('Fog', p.world.fog, v => ops.fog(v), 'adFog')),
        h('div', { class: 'adChips' }, [['6', 'Dawn'], ['12', 'Noon'], ['18.5', 'Sunset'], ['23', 'Night']].map(([hr, l]) => h('button', { class: 'chip', onclick: act(() => ops.setTime(Number(hr) / 24)) }, l)))));
      const map = h('canvas', { id: 'adMap', width: 400, height: 400, 'aria-label': 'World map — tap to teleport' });
      drawMap(map); map.addEventListener('click', (e) => { const r = map.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * WORLD * 2 - WORLD, z = ((e.clientY - r.top) / r.height) * WORLD * 2 - WORLD; act(() => ops.teleport({ x, z }))(); });
      el.append(card('Teleport', h('div', { class: 'adChips' }, Object.entries(SPOTS).map(([k, s]) => h('button', { class: 'chip', 'data-tp': k, onclick: act(() => ops.teleport(k)) }, s.name))),
        h('p', { class: 'muted' }, 'Tap anywhere on the map to teleport there.'), map,
        h('div', { class: 'adRow' }, toggle('Click the HUD minimap to teleport', !!p.admMinimapTp, v => { p.admMinimapTp = v; const mm = $('#minimap'); if (mm) mm.classList.toggle('adTp', v); ops.save(); return v ? 'Minimap teleport on: click the minimap' : 'Minimap teleport off'; }, 'adMmTp'))));
      const lv = h('input', { type: 'number', value: '3', min: '1', id: 'adSpawnLv', 'aria-label': 'Rogue level' }); lv.addEventListener('keydown', e => e.stopPropagation());
      const npcSel = h('select', { id: 'adNpc' }, NPCS.map(n => h('option', { value: n.id }, n.name))); 
      el.append(card('Spawn & enemies', h('div', { class: 'adRow' }, h('label', { class: 'adField' }, h('span', {}, 'Rogue level'), lv), btn('Spawn rogue', () => ops.spawn('rogue', lv.value), 'primary', { id: 'adSpawnRogue' }), btn('Spawn dummy', () => ops.spawn('dummy'), '', { id: 'adSpawnDummy' }), btn('Spawn boss', () => ops.spawn('boss'), 'danger', { id: 'adSpawnBoss' })),
        h('div', { class: 'adRow' }, h('label', { class: 'adField' }, h('span', {}, 'Villager'), npcSel), btn('Spawn NPC', () => ops.spawnNpc(npcSel.value), '', { id: 'adSpawnNpc' })),
        h('div', { class: 'adRow' }, btn('Kill all enemies', () => ops.killAll(), 'danger', { id: 'adKillAll' }), toggle('God mode', p.godmode, v => ops.godmode(v), 'adGod2')),
        h('p', { class: 'muted' }, `${g.enemies.filter(e => !e.dead && !e.isDummy).length} enemies alive in the world.`)),
        h('div', { class: 'adCard' }, h('h3', {}, 'World editor · later waves'), h('div', { class: 'adCards' }, wave2('Village relations & wars'), wave2('World events'), wave2('NPC behaviour editor'), wave2('Custom locations'), wave2('Legendary characters'))));
    },
    console(el) {
      const out = h('pre', { class: 'adLog', id: 'adLog', 'aria-live': 'polite' }, log.join('\n') || 'Type /help for every command.');
      const inp = h('input', { type: 'text', id: 'adCmd', placeholder: '/command  (try /help)', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Command' });
      const go = () => { const v = inp.value; inp.value = ''; runLine(v); out.textContent = log.join('\n'); out.scrollTop = out.scrollHeight; inp.focus(); };
      inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'ArrowUp' && hist.length) { histI = Math.max(0, histI - 1); inp.value = hist[histI] || ''; e.preventDefault(); } if (e.key === 'ArrowDown') { histI = Math.min(hist.length, histI + 1); inp.value = hist[histI] || ''; } if (e.key === 'Escape') close(); });
      el.append(card('Command console', out, h('div', { class: 'adRow' }, inp, h('button', { class: 'btn small primary', id: 'adRun', onclick: go }, 'Run')),
        h('div', { class: 'adChips' }, ['/help', '/godmode', '/giverin', '/rinstage 4', '/divineorigin on', '/setlevel 50', '/givesharingan 3', '/giverinnegan', '/givetailedbeast ninetails', '/givesagemode', '/giveitem samehada', '/spawnnpc rogue 5', '/teleport shrine', '/unlockall'].map(c => h('button', { class: 'chip', onclick: () => { inp.value = c; inp.focus(); } }, c)))));
      setTimeout(() => { out.scrollTop = out.scrollHeight; }, 0);
    },
  };

  function runLine(line) {
    const v = String(line || '').trim(); if (!v) return null; hist.push(v); histI = hist.length; log.push('> ' + v);
    let res = null;
    try { res = runCommand(ops, v); if (res.confirm) { log.push('? ' + res.confirm + ' (confirm in the dialog)'); confirmDlg(res.confirm, () => { const o = res.run(); log.push(o); const lg = $('#adLog'); if (lg) lg.textContent = log.join('\n'); return o; }); }
      else { log.push(res.out); say(res.out.split('\n')[0]); } }
    catch (e) { log.push('✖ ' + e.message); say(e.message, true); }
    while (log.length > 200) log.shift();
    return res;
  }
  function drawMap(c) {
    const g = c.getContext('2d'), W = c.width, s = W / (WORLD * 2); const X = x => (x + WORLD) * s, Z = z => (z + WORLD) * s; const pl = app.game.player;
    g.fillStyle = '#4f7d40'; g.fillRect(0, 0, W, W); g.fillStyle = '#2d5a2e'; g.fillRect(X(-95), Z(-200), 190 * s, 150 * s);
    g.strokeStyle = '#3fa8e0'; g.lineWidth = 9 * s; g.beginPath(); for (let z = -200; z <= 200; z += 8) { const x = riverX(z); z === -200 ? g.moveTo(X(x), Z(z)) : g.lineTo(X(x), Z(z)); } g.stroke();
    g.fillStyle = '#c9a46b'; g.beginPath(); g.arc(X(0), Z(0), VILLAGE_R * s, 0, Math.PI * 2); g.fill();
    g.font = 'bold 11px sans-serif'; g.textAlign = 'center';
    for (const [k, sp] of Object.entries(SPOTS)) { const sp0 = S.spawnFor(app.profile); const at = sp.at || [sp0.x, sp0.z]; g.fillStyle = '#ffcf4a'; g.beginPath(); g.arc(X(at[0]), Z(at[1]), 4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillText(sp.name.replace(/ \(.*\)/, ''), X(at[0]), Z(at[1]) - 7); }
    for (const e of app.game.enemies) if (!e.dead && !e.isDummy) { g.fillStyle = e.isBoss ? '#ff2020' : '#ff7a5a'; g.beginPath(); g.arc(X(e.pos.x), Z(e.pos.z), e.isBoss ? 4 : 2.5, 0, 7); g.fill(); }
    if (pl) { g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(X(pl.pos.x), Z(pl.pos.z), 5, 0, 7); g.fill(); g.stroke(); }
  }
  bus.on('playerReady', () => { setTimeout(() => { addHudButtons(); const mm = $('#minimap'); if (mm && app.profile) mm.classList.toggle('adTp', !!app.profile.admMinimapTp); if (api.isOpen()) render(); }, 0); });
  return api;
}

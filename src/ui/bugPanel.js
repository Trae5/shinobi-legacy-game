// v1.120 REPORT A BUG panel (lazy chunk site/bug.js; opened through openBugReport in src/ui/bugReport.js).
// A short note (max 500 characters) + an optional category; the game attaches the version, device, the player's name/clan/level and
// the last 5 console errors; the server adds the build and live/test host. Per device: 1 report per 60 s, 10 per day (the server checks too).
import { h } from './dom.js';

const MAX = 500, GAP_MS = 60000, PER_DAY = 10, RL = 'sl_bug_rl', DEV = 'sl_bug_dev';
const CATS = [['', 'Pick one (optional)'], ['combat', 'Combat'], ['missions', 'Missions'], ['map', 'Map'], ['menu', 'Menu'], ['other', 'Other']];
let D = { version: '', errs: () => [], toast: null };
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const today = () => new Date().toISOString().slice(0, 10);
function rl() { let r = null; try { r = JSON.parse(ls.get(RL) || 'null'); } catch (e) {} if (!r || typeof r !== 'object') r = { t: 0, d: today(), n: 0 }; if (r.d !== today()) { r.d = today(); r.n = 0; } return r; }
// seconds until this device may send again (0 = now), or -1 when today's 10 are used
export function bugWait() { const r = rl(); if (r.n >= PER_DAY) return -1; return Math.max(0, Math.ceil((r.t + GAP_MS - Date.now()) / 1000)); }
function deviceId() { let d = ls.get(DEV); if (!d || !/^[a-z0-9]{8,32}$/.test(d)) { d = (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 16); ls.set(DEV, d); } return d; }
const hostKind = () => /pubtest|testserver/.test(location.hostname) ? 'test' : /shinobi-legacy/.test(location.hostname) ? 'live' : 'local';

function bugPayload(app, text, cat) {
  const p = (app && app.profile) || {};
  return { text, cat, v: D.version, host: hostKind(), dev: app && app.isTouch ? 'phone' : 'pc', did: deviceId(), name: p.name || '', clan: p.clan || '', lvl: p.level || 0, village: p.at || p.village || '',
    errs: D.errs(), scr: innerWidth + 'x' + innerHeight, ua: String(navigator.userAgent || '').slice(0, 160) };
}
function css() {
  if (document.getElementById('bugCss')) return;
  const s = document.createElement('style'); s.id = 'bugCss';
  s.textContent = '#bugReport{position:fixed;z-index:200}#bugReport .card{width:min(520px,100%);height:auto;max-height:100%;overflow:auto}#bugReport .body{display:flex;flex-direction:column;gap:.6rem}.brLead{margin:0;font-size:.9rem;opacity:.85}'
    + '.brTa{width:100%;min-height:7.5rem;resize:vertical;box-sizing:border-box;padding:.6rem;border-radius:8px;border:1px solid rgba(214,170,80,.45);background:rgba(10,12,24,.75);color:#f3ead8;font:inherit;font-size:16px}'
    + '.brRow{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap}.brRow label{font-size:.85rem;opacity:.85}.brSel{flex:1;min-width:10rem;padding:.45rem;border-radius:8px;border:1px solid rgba(214,170,80,.45);background:rgba(10,12,24,.75);color:#f3ead8;font:inherit;font-size:16px}'
    + '.brCnt{margin-left:auto;font-size:.8rem;opacity:.7}.brInfo{font-size:.75rem;opacity:.6;margin:0}.brMsg{min-height:1.1em;font-size:.85rem;color:#ffcf6a}.brBar{display:flex;gap:.5rem;justify-content:flex-end}'
    + '#bugToast{position:fixed;left:50%;bottom:calc(18% + var(--safe-b,0px));transform:translateX(-50%);z-index:99999;padding:.6rem 1.1rem;border-radius:10px;background:rgba(14,16,30,.92);border:1px solid rgba(214,170,80,.6);color:#f3ead8;font-weight:600;pointer-events:none;transition:opacity .4s}';
  document.head.append(s);
}
function sentToast(text) {
  if (window.SL && window.SL.playing && document.querySelector('#toasts') && document.querySelector('#toasts').offsetParent) { if (D.toast) { D.toast(text); return; } }
  let t = document.getElementById('bugToast'); if (t) t.remove();
  t = h('div', { id: 'bugToast', role: 'status' }, text); document.body.append(t);
  setTimeout(() => { t.style.opacity = '0'; }, 2200); setTimeout(() => t.remove(), 2700);
}

export function openBugPanel(app, deps) {
  if (deps) D = { ...D, ...deps };
  css(); const old = document.getElementById('bugReport'); if (old) old.remove();
  const inp = app && app.input; const wasEnabled = inp ? inp.enabled : true; if (inp) { inp.enabled = false; inp.releaseLock && inp.releaseLock(); }
  const ta = h('textarea', { class: 'brTa', id: 'brText', maxlength: String(MAX), placeholder: 'What happened? Where were you and what were you doing?', 'aria-label': 'What happened' });
  const cnt = h('span', { class: 'brCnt' }, '0 / ' + MAX);
  const sel = h('select', { class: 'brSel', id: 'brCat', 'aria-label': 'Category' }, CATS.map(([v, l]) => h('option', { value: v }, l)));
  const msg = h('div', { class: 'brMsg', id: 'brMsg', 'aria-live': 'polite' });
  const send = h('button', { class: 'btn primary', id: 'brSend' }, '🐞 Send report');
  const cancel = h('button', { class: 'btn', id: 'brCancel' }, 'Cancel');
  let ticker = 0, busy = false;
  const close = () => { clearInterval(ticker); m.remove(); removeEventListener('keydown', onKey, true); if (inp) inp.enabled = wasEnabled; };
  const gate = () => { const w = bugWait(); if (busy) return; if (w === -1) { send.disabled = true; msg.textContent = 'That\'s 10 reports today. Thanks! You can send more tomorrow.'; } else if (w > 0) { send.disabled = true; msg.textContent = `You can send another report in ${w} s.`; } else { send.disabled = ta.value.trim().length < 3; if (/^You can send|^That's 10/.test(msg.textContent)) msg.textContent = ''; } };
  ta.addEventListener('input', () => { cnt.textContent = ta.value.length + ' / ' + MAX; gate(); });
  const onKey = e => { if (e.key === 'Escape' && m.isConnected) { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  addEventListener('keydown', onKey, true);
  send.addEventListener('click', async () => {
    const text = ta.value.trim().slice(0, MAX); if (text.length < 3 || busy || bugWait() !== 0) { gate(); return; }
    busy = true; send.disabled = true; msg.textContent = 'Sending…';
    try {
      const r = await fetch('/api/bug', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(bugPayload(app, text, sel.value)) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) { const q = rl(); q.t = Date.now(); q.n++; ls.set(RL, JSON.stringify(q)); busy = false; close(); sentToast('Thanks! Report sent'); return; }
      if (r.status === 429) { const q = rl(); q.t = Date.now() - GAP_MS + 1000 * (j.wait || 60); if (j.error === 'daily') q.n = PER_DAY; ls.set(RL, JSON.stringify(q)); }
      msg.textContent = j.msg || 'Couldn\'t send that. Try again in a minute.';
    } catch (e) { msg.textContent = 'Couldn\'t reach the game server. Check your connection and try again.'; }
    busy = false; gate();
  });
  cancel.addEventListener('click', close);
  const body = h('div', {},
    h('p', { class: 'brLead' }, 'Something broken? Tell us in a sentence or two and it goes straight to the dev team.'), ta,
    h('div', { class: 'brRow' }, h('label', { for: 'brCat' }, 'Category'), sel, cnt),
    h('p', { class: 'brInfo' }, `Sent with it: ${D.version}, your device, your shinobi's name, clan and level, and any recent errors.`),
    msg, h('div', { class: 'brBar' }, cancel, send));
  const m = h('div', { class: 'modal show', id: 'bugReport', role: 'dialog', 'aria-label': 'Report a bug' },
    h('div', { class: 'card' }, h('header', {}, h('h2', {}, '🐞 Report a Bug'), h('button', { class: 'x', 'aria-label': 'Close', onclick: close }, '×')), h('div', { class: 'body' }, body)));
  (document.getElementById('ui') || document.body).append(m);
  m.addEventListener('pointerdown', e => { if (e.target === m) close(); });
  gate(); ticker = setInterval(() => { if (!m.isConnected) { clearInterval(ticker); return; } gate(); }, 1000);
  setTimeout(() => { try { ta.focus({ preventScroll: true }); } catch (e) {} }, 60);
  return m;
}

// v1.120.20 🍀 Luck Boost chunk (built to assets_site/lk.js, loaded cross-origin by ui/lkHost.js): the banner + start toast for every player,
// and the owner's God Mode 🍀 Luck tab. The server action 'luck' is behind the owner code check on /api/admin.
let D = null, at = null, iv = 0;
export function init(d) { D = d; if (document.getElementById('lkCss')) return; const s = document.createElement('style'); s.id = 'lkCss';
  s.textContent = '#lkBan{position:fixed;left:50%;transform:translateX(-50%);top:max(44px,calc(env(safe-area-inset-top) + 38px));z-index:46;pointer-events:none;padding:.3em .9em;border-radius:999px;background:rgba(8,36,16,.88);border:1px solid #4ade80;color:#c6ffd6;font-weight:800;font-size:.85rem;white-space:nowrap;box-shadow:0 0 14px rgba(74,222,128,.35)}';
  document.head.append(s); }
export const left = (b) => { if (!b.until) return 'until turned off'; const s = Math.max(0, (b.until - Date.now()) / 1e3 | 0), p = (n) => String(n).padStart(2, '0');
  return (s >= 3600 ? `${s / 3600 | 0}:${p((s / 60 | 0) % 60)}` : `${s / 60 | 0}`) + `:${p(s % 60)} left`; };
// b = the live server boost (or null); polled = the game had read the status before (so a boost seen now just started → toast)
export function tick(b, polled) { const k = b ? b.at || b.until || 1 : 0;
  if (b && polled && k !== at) D.bus.emit('toast', { text: `🍀 LUCK BOOST x${b.mult} for everyone! Rare clans + elements are way more likely`, kind: 'loot' });
  at = k; if (b && !iv) iv = setInterval(ban, 1000); ban(); }
function ban() { const b = D.LK.serverBoost(); let e = D.$('#lkBan');
  if (!b) { if (e) e.remove(); clearInterval(iv); iv = 0; return; }
  if (!e) document.body.append(e = D.h('div', { id: 'lkBan', role: 'status' })); e.textContent = `🍀 LUCK BOOST x${b.mult} · ${left(b)}`; }
// God Mode tab. a = { card, chips, btn, say, render, F } from admin.js (F keeps the picked multiplier/duration between renders)
export function view(el, a) { const { h } = D, LK = D.LK, F = a.F;
  const code = () => { try { return sessionStorage.getItem('shinobi_owner_code_session') || localStorage.getItem('shinobi_owner_login') || ''; } catch (e) { return ''; } };
  const now = (b) => (b ? `🍀 x${b.mult} · ${left(b)}` : 'off');
  // x1–x500 slider, any number typed (Trae 3:25 PM: however much luck i want) (Trae, 3:08 PM): type it or slide it; the buttons below read it when pressed
  const set = (v) => { F.m = LK.clampLuck(v); num.value = rng.value = F.m; el.querySelectorAll('[data-lkx]').forEach(b => { b.textContent = b.dataset.lkx.replace('#', F.m); }); };
  const num = h('input', { type: 'number', id: 'lkNum', min: '1', max: '1000000', step: '1', value: F.m, inputmode: 'numeric', 'aria-label': 'Luck multiplier', onkeydown: e => e.stopPropagation(), onchange: e => set(e.target.value) });
  const rng = h('input', { type: 'range', id: 'lkRng', min: '1', max: '500', step: '1', value: F.m, 'aria-label': 'Luck multiplier', oninput: e => set(e.target.value) });
  const go = async (mult) => { a.say('Working…'); try { const j = await (await fetch('/api/admin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: code(), action: 'luck', mult, minutes: F.d }) })).json();
    if (!j.ok) return a.say(j.error === 'wrong code' ? 'The server did not take the owner code' : j.error === 'unknown action' ? 'This server has no Luck Boost yet (needs the new server code)' : (j.error || 'Server did not answer'), true);
    tick(LK.setServer(j.status.luck, j.status.now), 0); a.say(mult > 1 ? `🍀 Luck Boost x${mult} is ON for everyone` : 'Server Luck Boost is off'); a.render(); } catch (e) { a.say('Server did not answer', true); } };
  el.append(a.card('🍀 Luck Boost', h('p', { class: 'muted' }, 'Rare, Legendary, Mythical, Secret and Celestial results of the clan roll and the element roll get ×N weight (x1 = off, no limit); the odds re-spread so they still add up to 100%. Clans you cannot roll stay unrollable, and the Goku apple roll is never touched.'),
    h('div', { class: 'adRow' }, num, rng), a.chips([[2, 'x2'], [5, 'x5'], [10, 'x10'], [50, 'x50'], [100, 'x100'], [500, 'x500'], [1000, 'x1000'], [10000, 'x10K']], F.m, v => { F.m = v; }, 'data-lkm'),
    a.chips([[15, '15 min'], [30, '30 min'], [60, '1 hour'], [120, '2 hours'], [0, 'Until off']], F.d, v => { F.d = v; }, 'data-lkd'),
    h('h3', {}, 'Everyone (server event): ' + now(LK.serverBoost())),
    h('div', { class: 'adRow' }, h('button', { class: 'btn small primary', id: 'lkSrvOn', 'data-lkx': '🍀 Start x# for everyone', onclick: () => go(F.m) }, `🍀 Start x${F.m} for everyone`), h('button', { class: 'btn small', id: 'lkSrvOff', onclick: () => go(1) }, 'Stop')),
    h('h3', {}, 'Just me (this device, for testing): ' + now(LK.mine())),
    h('div', { class: 'adRow' }, a.btn(`Boost me x${F.m}`, () => LK.setMine(F.m, F.d), '', { id: 'lkMeOn', 'data-lkx': 'Boost me x#' }), a.btn('Stop', () => LK.setMine(1), '', { id: 'lkMeOff' }))));
}

// On-screen touch controls: joystick, action cluster, jutsu row, interact slot, system buttons, drag-to-look.
// v4 mobile rebuild. Root cause of the "ghost button" on iPhone (v3): the action cluster was shrunk with a CSS transform
// (.tbtns{transform:scale(.88)}) and every pressed button got its own transform (.tb.down{transform:scale(.92)}).
// iOS Safari promotes a transformed child of a transformed parent to its own compositing layer and, while a finger is down,
// draws a stale copy of it at the un-scaled position (plus the grey tap-highlight copy and the long-press lift preview).
// Fix: no transforms anywhere in the controls (real pixel sizes per breakpoint), pressed state = colour/box-shadow only,
// -webkit-tap-highlight-color / touch-callout / user-drag disabled, touchstart default prevented (no magnifier, no double-tap zoom),
// and the Interact button lives in its own fixed slot with show/hide hysteresis so it no longer flickers in and out.
import { h, $ } from './dom.js';
import { JUTSU } from '../core/data.js';
import { jutsuStat } from '../core/state.js';

export function createTouch(app) {
  const knob = h('i'); const stick = h('div', { class: 'stick', 'aria-label': 'Move joystick' }, knob);
  const press = (b, on) => b.classList.toggle('down', on);
  // one pointer per button; pointer capture keeps pointerup on the same button even if the finger slides off
  const bindBtn = (b, onDown, onUp) => {
    let pid = null;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (pid !== null) return; pid = e.pointerId; press(b, true); try { b.setPointerCapture(pid); } catch (er) {} onDown && onDown(e); });
    const up = e => { if (pid === null || (e && e.pointerId !== pid)) return; pid = null; press(b, false); onUp && onUp(e); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    b.addEventListener('click', e => e.preventDefault()); b.addEventListener('contextmenu', e => e.preventDefault());
    return b;
  };
  const btn = (slot, label, icon, action, holdable = false) => bindBtn(
    h('button', { class: 'tb ' + slot, 'aria-label': label, 'data-touch': action, draggable: 'false' }, h('b', {}, icon), h('small', {}, label)),
    () => { if (holdable) app.input.hold(action, true); else app.input.tap(action); }, () => { if (holdable) app.input.hold(action, false); });
  const btns = h('div', { class: 'tbtns', id: 'tbtns' },
    btn('s-attack', 'Attack', '👊', 'light'),
    btn('s-heavy', 'Heavy', '💥', 'heavy'),
    btn('s-jump', 'Jump', '⤒', 'jump'),
    btn('s-dodge', 'Dodge', '💨', 'dodge'),
    btn('s-block', 'Block', '🛡', 'block', true),
    btn('s-throw', 'Shuriken', '✴', 'throw'),
    btn('s-pill', 'Pill', '💊', 'pill'),
  );
  const jslots = []; const jcol = h('div', { class: 'tjutsu', id: 'tjutsu', 'aria-label': 'Jutsu buttons' });
  let pg = 0; // v1.120.1 10 slots on touch: two pages of 5, ⇆ flips (page 2 = slots 6-10)
  for (let i = 0; i < 5; i++) { const cd = h('div', { class: 'cd' }); const b = h('button', { class: 'jslot', 'data-touch': 'jutsu' + (i + 1), 'aria-label': 'Jutsu ' + (i + 1), draggable: 'false' }, h('span', { class: 'ic' }), h('span', { class: 'c' }), h('span', { class: 'n' }), cd); bindBtn(b, () => app.input.tap('jutsu' + (pg * 5 + i + 1))); jslots.push({ b, cd }); jcol.append(b); }
  const flip = bindBtn(h('button', { class: 'jslot tflip', id: 'tjFlip', 'aria-label': 'Jutsu slots 6-10', draggable: 'false' }, '⇆', h('span', { class: 'c' }, '6-10')), () => setPg(pg ^ 1)); jcol.append(flip);
  function setPg(v) { pg = v; flip.querySelector('.c').textContent = pg ? '1-5' : '6-10'; flip.setAttribute('aria-label', 'Jutsu slots ' + (pg ? '1-5' : '6-10')); jcol.classList.toggle('pg2', !!pg); jslots.forEach((s, i) => { s.b.dataset.id = '-'; s.b.querySelector('.n').textContent = pg * 5 + i + 1; }); }
  setPg(0);
  const interactLabel = h('small', {}, 'Talk');
  const interact = bindBtn(h('button', { class: 'tb s-interact', id: 'touchInteract', 'aria-label': 'Interact', 'data-touch': 'interact', draggable: 'false' }, h('b', {}, '💬'), interactLabel), () => app.input.tap('interact'));
  const sys = (icon, label, a) => bindBtn(h('button', { class: 'tsys', 'aria-label': label, 'data-sys': a, draggable: 'false' }, icon), null, () => app.openMenu(a));
  const menu = h('div', { class: 'tmenu' }, sys('☰', 'Menu', 'menu'), sys('🎒', 'Bag', 'inventory'), sys('🗺', 'Map', 'map'), bindBtn(h('button', { class: 'tsys tslock', id: 'btnShiftLock', 'aria-label': 'Shift lock', draggable: 'false' }, '🔒'), null, () => app.input.toggleShiftLock()),
    bindBtn(h('button', { class: 'tsys tsside', id: 'btnShoulder', 'aria-label': 'Swap shoulder', title: 'Shift lock: swap shoulder', draggable: 'false' }, '⇄'), null, () => app.input.swapShoulder()), // v1.117.1 (L on PC)
    bindBtn(h('button', { class: 'tsys tseyes', id: 'btnEyes', 'aria-label': 'Toggle eyes', title: 'Toggle eyes', draggable: 'false' }, '👁'), null, () => app.input.tap('eyes'))); // v1.117.1 (O on PC)
  const el = h('div', { id: 'touch' }, stick, btns, jcol, interact, menu);
  $('#ui').append(el);
  // iOS: stop the long-press magnifier / selection / lift preview and double-tap zoom on every control
  el.addEventListener('touchstart', e => { if (e.target.closest('.tb, .jslot, .stick, .tsys, .pwBtn, .mbtn')) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });

  // joystick (floating origin inside its pad)
  let sid = null, cx = 0, cy = 0;
  stick.addEventListener('pointerdown', e => { e.preventDefault(); if (sid !== null) return; sid = e.pointerId; try { stick.setPointerCapture(sid); } catch (er) {} const r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; move(e); });
  const move = e => { if (e.pointerId !== sid) return; const R = stick.clientWidth / 2; let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } knob.style.left = `calc(50% + ${dx}px)`; knob.style.top = `calc(50% + ${dy}px)`; app.input.touchMove.x = dx / R; app.input.touchMove.y = -dy / R; };
  const end = e => { if (e.pointerId !== sid) return; sid = null; knob.style.left = ''; knob.style.top = ''; app.input.touchMove.x = 0; app.input.touchMove.y = 0; };
  stick.addEventListener('pointermove', move); stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end); stick.addEventListener('lostpointercapture', end);
  // drag to look on the canvas
  const canvas = app.renderer.domElement; const looks = new Map();
  canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; looks.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  canvas.addEventListener('pointermove', e => { const l = looks.get(e.pointerId); if (!l) return; app.input.look.x += (e.clientX - l.x) * 1.5; app.input.look.y += (e.clientY - l.y) * 1.5; l.x = e.clientX; l.y = e.clientY; });
  const lend = e => looks.delete(e.pointerId); canvas.addEventListener('pointerup', lend); canvas.addEventListener('pointercancel', lend);

  // interact slot: shows after 0.12 s in range, hides after 0.35 s out of range (no flicker at the edge of a radius)
  let itOn = false, itT = 0, itLast = performance.now(), itKey = '';
  function update() {
    const pl = app.game.player; if (!pl) return; const p = pl.profile;
    const fbs = app.game.fb && app.game.fb.on() ? app.game.fb.status() : null; // v1.117.x beast form: the jutsu buttons become Pounce + the beast's signature move
    if (fbs && pg) setPg(0); if (fbs) for (let i = 0; i < 5; i++) { const s = jslots[i]; const mv = i === 0 ? (fbs.m1 || ['🐾', 'Pounce', fbs.pounce, 8]) : i === 1 ? (fbs.m2 || [fbs.sigIcon || '★', fbs.sigName || 'Signature', fbs.sig, 14]) : null; const sk = 'fb' + i + (mv ? mv[1] : '');
      if (s.b.dataset.id !== sk) { s.b.dataset.id = sk; s.b.querySelector('.ic').textContent = mv ? mv[0] : ''; s.b.querySelector('.c').textContent = ''; s.b.setAttribute('aria-label', mv ? mv[1] : 'Locked in beast form'); s.b.classList.toggle('fbOff', !mv); }
      s.cd.style.height = mv ? `${Math.min(1, (mv[2] || 0) / mv[3]) * 100}%` : '0%'; s.cd.textContent = mv && mv[2] > 0 ? Math.ceil(mv[2]) : ''; s.b.classList.remove('low'); }
    else for (let i = 0; i < 5; i++) { const id = p.jutsuSlots[pg * 5 + i], j = JUTSU[id], s = jslots[i]; if (s.b.classList.contains('fbOff')) s.b.classList.remove('fbOff'); s.b.classList.toggle('empty', !j); if (!j) { if (s.b.dataset.id !== '') { s.b.dataset.id = ''; s.b.querySelector('.ic').textContent = '·'; s.b.querySelector('.c').textContent = ''; s.b.setAttribute('aria-label', 'Empty slot ' + (pg * 5 + i + 1)); s.cd.style.height = '0%'; s.cd.textContent = ''; s.b.classList.remove('low'); } continue; } const js = jutsuStat(p, id); const sk = id + '|' + js.cost; if (s.b.dataset.id !== sk) { s.b.dataset.id = sk; s.b.querySelector('.ic').textContent = j.icon; s.b.querySelector('.c').textContent = js.cost; s.b.setAttribute('aria-label', j.name); } const cd = pl.cool[id] || 0; s.cd.style.height = `${js.cooldown ? Math.min(1, cd / js.cooldown) * 100 : 0}%`; s.cd.textContent = cd > 0 ? Math.ceil(cd) : ''; s.b.classList.toggle('low', pl.chakra < js.cost); const tr = js.mastery && js.mastery.lvl >= 3 ? js.mastery.tier : ''; if ((s.b.dataset.tier || '') !== tr) { if (tr) s.b.dataset.tier = tr; else delete s.b.dataset.tier; } }
    const now = performance.now(); const dt = (now - itLast) / 1000; itLast = now;
    const it = app.realmOpen ? app.realmInteract : app.currentInteract;
    if (!!it === itOn) itT = 0; else { itT += dt; if (itT > (itOn ? 0.35 : 0.12)) { itOn = !!it; itT = 0; } }
    interact.classList.toggle('on', itOn);
    if (it) { const lab = it.touchLabel || (it.label && it.label.length <= 18 ? it.label : null) || (it.type === 'herb' ? 'Pick herb' : it.type === 'shop' ? 'Shop' : it.type === 'missions' ? 'Missions' : it.type === 'travel' ? 'Travel' : 'Talk'); const ic = it.icon || (it.type === 'herb' ? '🌿' : it.type === 'shop' ? '🛒' : it.type === 'missions' ? '📜' : it.type === 'travel' ? '🧭' : '💬'); const k = lab + ic; if (k !== itKey) { itKey = k; interactLabel.textContent = lab; interact.querySelector('b').textContent = ic; } }
  }
  function show(v) { el.classList.toggle('show', v); document.body.classList.toggle('touchUi', !!v); }
  return { update, show, el };
}

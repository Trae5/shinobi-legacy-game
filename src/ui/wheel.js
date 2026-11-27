// v1.114 wheel menu: one button (or hold Tab on PC) opens a ring of every menu; slide/tap to pick. Game runs in slow motion while open.
import { h } from './dom.js';
import { sfx } from '../game/audio.js';

const ITEMS = [
  ['stats', 'Stats', '📊'], ['map', 'Map', '🗺'], ['inventory', 'Inventory', '🎒'], ['missions', 'Missions', '📜'],
  ['jutsu', 'Jutsu', '🌀'], ['clan', 'Bloodline', '🏯'], ['bounties', 'Bounties', '🎯'], ['achievements', 'Awards', '🏆'], ['transform', 'Transform', '⚡'], ['settings', 'Settings', '⚙'],
];

export function createWheel(app) {
  const N = ITEMS.length;
  const slices = ITEMS.map(([id, label, icon], i) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / N;
    const el = h('button', { class: 'whItem', 'data-wheel': id, 'aria-label': label, draggable: 'false',
      style: { left: `calc(50% + ${Math.cos(ang) * 39}%)`, top: `calc(50% + ${Math.sin(ang) * 39}%)` } },
      h('i', {}, icon), h('span', {}, label));
    el.addEventListener('pointerup', e => { e.preventDefault(); e.stopPropagation(); pick(id); });
    el.addEventListener('pointerenter', () => setHover(i));
    el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (open) pick(id); });
    return { id, el, ang };
  });
  const label = h('div', { class: 'whLabel' }, 'Menu');
  const center = h('button', { class: 'whCenter', 'aria-label': 'Close wheel', draggable: 'false' }, label);
  center.addEventListener('pointerup', e => { e.preventDefault(); e.stopPropagation(); close(); });
  const ring = h('div', { class: 'whRing' }, ...slices.map(s => s.el), center);
  const root = h('div', { id: 'wheel', role: 'dialog', 'aria-label': 'Wheel menu' }, ring);
  root.addEventListener('pointerdown', e => { if (e.target === root) { e.preventDefault(); close(); } });
  document.getElementById('ui').append(root);

  let open = false, hover = -1, openedAt = 0, holdKey = false;
  function setHover(i) {
    if (i === hover) return; hover = i;
    slices.forEach((s, k) => s.el.classList.toggle('hot', k === i));
    label.textContent = i >= 0 ? ITEMS[i][1] : 'Menu';
  }
  function hoverFromPoint(x, y) {
    const r = ring.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const dx = x - cx, dy = y - cy; if (Math.hypot(dx, dy) < r.width * 0.16) { setHover(-1); return; }
    let a = Math.atan2(dy, dx) + Math.PI / 2; if (a < 0) a += 2 * Math.PI;
    setHover(Math.round(a / (2 * Math.PI / N)) % N);
  }
  function canOpen() { return app.playing && !app.menuOpen && !app.cineActive && !document.querySelector('.modal.show, #creator, #adminGate') && !(app.hud && app.hud.dialogOpen); }
  function show() {
    if (open || !canOpen()) return; open = true; openedAt = performance.now(); setHover(-1);
    app.wheelOpen = true; app.input.enabled = false; app.input.releaseLock && app.input.releaseLock();
    root.classList.add('show'); document.body.classList.add('wheelOn'); try { sfx.ui(); } catch (e) {}
  }
  function close() {
    if (!open) return; open = false; holdKey = false; app.wheelOpen = false;
    root.classList.remove('show'); document.body.classList.remove('wheelOn');
    if (!app.menuOpen) app.input.enabled = true;
  }
  function pick(id) {
    close(); try { sfx.ui(); } catch (e) {}
    if (id === 'transform') {
      const b = document.getElementById('pwMore');
      if (b) setTimeout(() => b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })), 30);
      return;
    }
    app.openMenu(id);
  }
  // touch / mouse: press the wheel button, slide to a slice, let go to pick (or tap to open and tap a slice)
  let dragging = false;
  function onBtnDown(e) { e.preventDefault(); e.stopPropagation(); try { e.target.releasePointerCapture && e.target.releasePointerCapture(e.pointerId); } catch (er) {} if (open) { close(); return; } show(); if (open) dragging = true; }
  addEventListener('pointermove', e => { if (open && (dragging || holdKey || e.pointerType === 'mouse')) hoverFromPoint(e.clientX, e.clientY); });
  addEventListener('pointerup', () => {
    if (!dragging) return; dragging = false;
    if (open && hover >= 0 && performance.now() - openedAt > 180) pick(ITEMS[hover][0]);
  });
  // PC: hold Tab, aim with the mouse, release to pick; a quick tap leaves it open to click
  addEventListener('keydown', e => {
    if (e.code !== 'Tab') return;
    if (!app.playing || app.menuOpen) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    if (open) { close(); return; }
    show(); if (open) holdKey = true;
  }, true);
  addEventListener('keyup', e => {
    if (e.code !== 'Tab' || !open) return; e.preventDefault(); e.stopImmediatePropagation();
    const held = performance.now() - openedAt > 250; holdKey = false;
    if (held && hover >= 0) pick(ITEMS[hover][0]);
  }, true);
  addEventListener('keydown', e => { if (open && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);

  function makeButton(cls) {
    const b = h('button', { class: cls, id: cls === 'tsys whBtn' ? 'wheelBtnTouch' : 'wheelBtn', 'aria-label': 'Wheel menu', draggable: 'false' }, h('span', { class: 'whBtnIc' }, '◎'), cls.includes('tsys') ? null : h('span', {}, ' Menu'));
    b.addEventListener('pointerdown', onBtnDown); b.addEventListener('click', e => e.preventDefault());
    return b;
  }
  const tmenu = document.querySelector('#touch .tmenu'); if (tmenu) tmenu.prepend(makeButton('tsys whBtn'));
  const hb = document.querySelector('#hud .hudBtns'); if (hb) hb.prepend(makeButton('whBtnPc'));
  return { show, close, pick, get isOpen() { return open; }, items: ITEMS.map(i => i[0]) };
}

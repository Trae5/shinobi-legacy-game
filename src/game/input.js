// Unified input: keyboard (remappable), mouse + pointer lock, touch (driven by ui/touch.js), gamepad.
import { withExtra } from '../core/keysExtra.js';
import { saveSettings } from '../core/state.js';
import { bus } from '../core/events.js';
export const UI_ACTIONS = ['menu', 'inventory', 'map', 'stats'];
const ARROWS = { ArrowUp: 'forward', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right' };

export class Input {
  constructor(canvas, getKeys) {
    this.canvas = canvas; this.getKeys = getKeys; this.held = {}; this.pressed = {}; this.look = { x: 0, y: 0 }; this.zoom = 0;
    this.touchMove = { x: 0, y: 0 }; this.touchHeld = {}; this._en = true; this.lockWanted = false; this.capture = null; this.uiHandlers = []; this.isTouch = false;
    this.gpPrev = {};
    addEventListener('keydown', e => this.onKey(e, true)); addEventListener('keyup', e => this.onKey(e, false));
    addEventListener('blur', () => { this.held = {}; });
    canvas.addEventListener('mousedown', e => {
      if (this.isTouch || !this.enabled) return;
      if (this.freed && e.button === 0) { this.freeMouse(false); return; } // v1.120.2: a click on the game (not the UI) takes the mouse back
      if (document.pointerLockElement !== canvas) { this.dragging = true; this.lastX = e.clientX; this.lastY = e.clientY; if (e.button === 0) this.wantLock = true; return; }
      if (e.button === 0) this.tap('light'); if (e.button === 2) this.tap('heavy');
    });
    addEventListener('mouseup', e => {
      if (this.wantLock && !this.dragMoved && document.pointerLockElement !== canvas && this.enabled) { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => this.hint(true)); } catch (er) {} }
      this.dragging = false; this.wantLock = false; this.dragMoved = 0;
    });
    addEventListener('mousemove', e => {
      if (!this.enabled) return;
      if (document.pointerLockElement === canvas) { this.look.x += e.movementX; this.look.y += e.movementY; }
      else if (this.dragging) { const dx = e.clientX - this.lastX, dy = e.clientY - this.lastY; this.look.x += dx; this.look.y += dy; this.lastX = e.clientX; this.lastY = e.clientY; this.dragMoved = (this.dragMoved || 0) + Math.abs(dx) + Math.abs(dy); if (this.dragMoved > 6) this.wantLock = false; }
    });
    // v1.117.1 (Trae: "we have to click our screen to be able to turn even in shiftlock"): the camera turns without a click.
    // 1) with no pointer lock and no button held, moving the mouse over the game turns the camera; 2) the lock is taken back on the
    // next key gesture (movement keys, shift lock, closing chat/menus/wheel); 3) if the browser refuses, a 'Click to look around' hint locks on click.
    addEventListener('mousemove', e => { if (!this.enabled || this.isTouch || this.freed || this.dragging || e.buttons || document.pointerLockElement === canvas || e.target !== canvas || !this.inWorld()) return;
      this.look.x += (e.movementX || 0) * 0.9; this.look.y += (e.movementY || 0) * 0.9; });
    document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === canvas; if (on && (!this._en || !this.inWorld())) { try { document.exitPointerLock(); } catch (er) {} return; } /* v1.117.2b: a lock that lands after a menu opened is dropped, so the mouse stays free in menus */ if (on) { this.lockWanted = true; this.freed = false; this.hint(false); } else if (!this.freed && this.enabled && this.inWorld() && !this.isTouch) this.hint(true); this.mouseUi(on); });
    document.addEventListener('pointerlockerror', () => { if (this.enabled && this.inWorld() && !this.isTouch) this.hint(true); });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => { this.zoom += Math.sign(e.deltaY) * 0.8; e.preventDefault(); }, { passive: false });
  }
  get enabled() { return this._en; }
  set enabled(v) { const was = this._en; this._en = !!v; if (!this._en) this.hint(false); else if (!was && this.lockWanted) this.relock(); }
  inWorld() { const S = globalThis.SL; return !!(S && S.playing && !S.menuOpen && !S.cineActive && !S.wheelOpen && !S.vexSpeaking && !S.bdPanel); }
  // Ask for pointer lock when the browser allows it (inside a click or key press). Never throws; a refusal shows the hint.
  relock() {
    if (this.freed || this.isTouch || !this._en || document.pointerLockElement === this.canvas || !this.inWorld()) return;
    const ua = navigator.userActivation; if (ua && !ua.isActive) { this.hint(true); return; }
    try { const r = this.canvas.requestPointerLock(); if (r && r.then) r.then(() => { if (!this._en || !this.inWorld()) this.releaseLock(); }, () => this.hint(true)); } catch (er) { this.hint(true); }
  }
  hint(on) {
    let el = document.getElementById('lookHint');
    if (!on) { if (el) el.classList.remove('show'); return; }
    if (this.isTouch || !this.inWorld()) return;
    if (!el) { el = document.createElement('button'); el.id = 'lookHint'; el.type = 'button'; el.textContent = '🖱 Click to look around';
      el.addEventListener('click', (e) => { e.stopPropagation(); el.classList.remove('show'); try { const r = this.canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (er) {} });
      (document.getElementById('ui') || document.body).append(el); }
    el.classList.add('show'); clearTimeout(this.hintT); this.hintT = setTimeout(() => el.classList.remove('show'), 4500);
  }
  onUi(fn) { this.uiHandlers.push(fn); }
  actionForCode(code) { const keys = withExtra(this.getKeys()); for (const [a, k] of Object.entries(keys)) if (k === code) return a; return ARROWS[code] || null; }
  onKey(e, down) {
    if (this.capture) { e.preventDefault(); const sh = /^Shift(Left|Right)$/.test(e.code); // v1.120.7: Shift+key chords (hold Shift, press the key); a lone Shift tap still binds Shift
      if (down && sh) { this.capShift = e.code; return; } if (!down && !(sh && this.capShift === e.code)) return;
      const code = sh ? e.code : (this.capShift || e.shiftKey) && e.code !== 'Escape' ? 'Shift+' + e.code : e.code; const c = this.capture; this.capture = null; this.capShift = null; c(code); return; }
    const tag = (e.target && e.target.tagName) || ''; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const chordy = this.chordy(); // v1.120.7 (Trae: F-keys need fn on a MacBook): the clan bar is Shift+1-4, so a Shift key bound to dodge / shift lock acts on release unless a Shift+key chord was used while it was held
    if (/^Shift(Left|Right)$/.test(e.code) && chordy) { if (down) { if (!e.repeat) this.shiftT = { code: e.code, t: performance.now(), chord: false }; } else { const st = this.shiftT; this.shiftT = null; if (st && st.code === e.code && !st.chord && performance.now() - st.t < 500) this.shiftTap(e.code); } e.preventDefault(); return; }
    if (e.code === ((this.getKeys() || {}).shiftlock || 'ShiftRight') || e.code === 'ControlLeft') { e.preventDefault(); if (down && !e.repeat && this.enabled) this.toggleShiftLock(); return; }
    if ((e.code === 'AltLeft' || e.code === 'AltRight') && !this.actionForCode(e.code)) { e.preventDefault(); if (down && !e.repeat && this.enabled && !this.isTouch && globalThis.SL && globalThis.SL.playing) this.freeMouse(); return; } // v1.120.2: L/R-Alt (Option on a Mac) frees / re-locks the mouse; fullscreen stays on
    if (e.code === 'Escape' && down) { this.uiHandlers.forEach(f => f('escape')); return; }
    const ca = (e.shiftKey || this.shiftT) && !/^Shift/.test(e.code) ? this.actionForCode('Shift+' + e.code) : null; // v1.120.7 a Shift+key chord wins over the plain key (Shift+1 never also fires slot 1)
    if (!down && /^(Digit|Key|Numpad|F\d)/.test(e.code)) { const ch = this.actionForCode('Shift+' + e.code), pl = this.actionForCode(e.code); if (ch && ch !== ca) this.held[ch] = false; if (pl && pl !== ca && ca) this.held[pl] = false; }
    if (ca && down && this.shiftT) this.shiftT.chord = true;
    const a = ca || this.actionForCode(e.code); if (!a) return;
    e.preventDefault();
    if (UI_ACTIONS.includes(a)) { if (down && !e.repeat) this.uiHandlers.forEach(f => f(a)); return; }
    if (a === 'shiftside') { if (down && !e.repeat && this.enabled) this.swapShoulder(); return; }
    if (down && !e.repeat && this.enabled && !this.isTouch && document.pointerLockElement !== this.canvas) this.relock(); // v1.117.1: a key press takes the mouse back, no click needed
    if (down && !this.held[a] && this.enabled) this.pressed[a] = true;
    this.held[a] = down;
  }
  toggleShiftLock(v) {
    this.shiftLock = v === undefined ? !this.shiftLock : !!v;
    if (this.shiftLock && !this.isTouch) { this.lockWanted = true; this.relock(); }
    document.body.classList.toggle('shiftLockOn', this.shiftLock);
  }
  swapShoulder() { // v1.117.1 (Trae): flip the shift-lock camera to the other shoulder, like a shoulder swap
    const st = globalThis.SL && globalThis.SL.settings; if (!st) return; st.shiftSide = st.shiftSide === 'right' ? 'left' : 'right'; saveSettings(st);
    bus.emit('toast', { text: `Shift lock: ${st.shiftSide} shoulder` }); }
  tap(a) { if (this.enabled) this.pressed[a] = true; }
  chordy() { const k = this.getKeys() || {}; return Object.values(k).some(c => typeof c === 'string' && c.startsWith('Shift+')); }
  shiftTap(code) { const k = this.getKeys() || {}; if (code === (k.shiftlock || 'ShiftRight')) { if (this.enabled) this.toggleShiftLock(); return; } const a = this.actionForCode(code); if (!a || !this.enabled) return;
    if (UI_ACTIONS.includes(a)) { this.uiHandlers.forEach(f => f(a)); return; } if (a === 'shiftside') { this.swapShoulder(); return; } this.pressed[a] = true; this.held[a] = false; }
  hold(a, v) { this.touchHeld[a] = v; if (v) this.tap(a); }
  pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; const gp = [...pads].find(p => p && p.connected); if (!gp) return null;
    const dz = v => Math.abs(v) < 0.18 ? 0 : v; const b = i => gp.buttons[i] && gp.buttons[i].pressed;
    const map = { jump: 0, dodge: 1, light: 2, heavy: 3, block: 5, throw: 4, interact: 6, jutsu1: 12, jutsu2: 15, jutsu3: 13, jutsu4: 14, pill: 8 };
    const out = { move: { x: dz(gp.axes[0] || 0), y: -dz(gp.axes[1] || 0) }, look: { x: dz(gp.axes[2] || 0) * 14, y: dz(gp.axes[3] || 0) * 10 }, held: {} };
    for (const [a, i] of Object.entries(map)) { const v = b(i); out.held[a] = v; if (v && !this.gpPrev[a]) this.tap(a); this.gpPrev[a] = v; }
    if (b(7)) out.held.block = true; // R2 also blocks
    if (b(9) !== this.gpPrev.start) { if (b(9)) this.uiHandlers.forEach(f => f('menu')); this.gpPrev.start = b(9); }
    return out;
  }
  // Collects the frame's input state and clears one-shot presses.
  frame() {
    const gp = this.pollGamepad(); if (!this._mb && !this.isTouch) { this._mb = 1; this.mouseUi(); }
    let mx = 0, my = 0;
    if (this.held.forward) my += 1; if (this.held.back) my -= 1; if (this.held.right) mx += 1; if (this.held.left) mx -= 1;
    mx += this.touchMove.x; my += this.touchMove.y;
    if (gp) { mx += gp.move.x; my += gp.move.y; this.look.x += gp.look.x; this.look.y += gp.look.y; }
    const held = { ...this.held }; for (const k in this.touchHeld) if (this.touchHeld[k]) held[k] = true;
    if (gp) for (const k in gp.held) if (gp.held[k]) held[k] = true;
    const f = { move: { x: Math.max(-1, Math.min(1, mx)), y: Math.max(-1, Math.min(1, my)) }, look: { ...this.look }, zoom: this.zoom, held, pressed: this.pressed };
    this.pressed = {}; this.look.x = 0; this.look.y = 0; this.zoom = 0;
    if (!this.enabled) { f.move = { x: 0, y: 0 }; f.held = {}; f.pressed = {}; }
    return f;
  }
  // v1.120.2 (Trae: free the mouse without leaving fullscreen): only ever exitPointerLock, never exitFullscreen.
  freeMouse(v) {
    if (this.isTouch) return; this.freed = v === undefined ? !this.freed : !!v;
    if (this.freed) { this.dragging = this.wantLock = false; this.hint(false); this.releaseLock(); } else { this.lockWanted = true; try { const r = this.canvas.requestPointerLock(); if (r && r.catch) r.catch(() => this.hint(true)); } catch (er) {} }
    this.mouseUi(document.pointerLockElement === this.canvas);
  }
  mouseUi(on) {
    if (this.isTouch) return; const k = /Mac/.test((navigator.userAgentData || navigator).platform || '') ? '⌥ Option' : 'Alt';
    let b = document.getElementById('mouseBtn');
    if (!b) { b = document.createElement('button'); b.id = 'mouseBtn'; b.innerHTML = '🖱<i></i>';
      b.onmousedown = e => e.stopPropagation(); b.onclick = e => { e.stopPropagation(); this.freeMouse(); }; (document.getElementById('hud') || document.body).append(b); }
    b.classList.toggle('free', !!this.freed); b.lastChild.textContent = this.freed ? 'Click game or ' + k + ' to lock' : k + ' · free mouse';
    if (on || this.freed) { b.classList.add('tip'); clearTimeout(this.tipT); this.tipT = setTimeout(() => b.classList.remove('tip'), 3500); }
  }
  releaseLock() { if (document.pointerLockElement) document.exitPointerLock(); }
}

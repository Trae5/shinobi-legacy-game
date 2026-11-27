// v1.117.x MENU WHEEL (Trae's concept, Nov 10): a two-ring radial menu that reaches every menu section.
// Inner ring = the 10 from Trae's concept art, outer ring = everything else in the game menu (+ Classic menu).
// Replaces the v1.114 ring (same ids/hooks: #wheel, [data-wheel], #wheelBtn, #wheelBtnTouch, Tab hold/tap, Esc).
import { h } from './dom.js';
import { sfx } from '../game/audio.js';
import { rinBlood } from '../core/state.js';
import { isCel } from '../core/celQuest.js';
import { openBugReport } from './bugReport.js'; // v1.120 Report a Bug
import { sharLine } from '../game/eyeQuest.js';
import { clanMissions } from '../core/progress.js';
import { clanOff } from '../core/clanOff.js';

// CLAN QUEST UI (Trae, Nov 10 3:31 PM): ONE "Clan" segment, unlocked only when the player's own clan has a quest,
// and it opens only THAT clan's quest. Data-driven: one entry per clan with a quest, first match wins.
//   has(profile) -> true when this player has that clan's quest;  open(app) -> opens that clan's own quest UI.
// A clan drop registers its quest with registerClanQuest('toji', { has: p => p.clan === 'toji', open: app => ... }).
export const CLAN_QUEST_UI = {
  rin: { has: p => rinBlood(p), open: app => app.openMenu('rin') }, // the existing Rin panel (heritage, Rinshōgan stages, Rin missions)
  celestial: { has: p => isCel(p), open: app => app.openMenu('clan') }, // Ryukami: Bloodline tab, which carries the Celestial Path questline
  // v1.120.24 (Trae, Nov 11 4:15 PM: "have the clan but don't show in the clan tab"): Uchiha opens its Eye Awakening quests (Bond of Loss, Borrowed Light)
  uchiha: { has: p => sharLine(p), open: app => cqGo(app, '#eqQuests') },
  vex: { has: p => p.clan === 'vex' && !clanOff('vex'), open: app => app.openMenu('missions') }, // the Vex chain lives on the Mission Board
};
// opens the Bloodline → Clan page and scrolls to that clan's quest section
const cqGo = (app, sel) => { app.openMenu('clan'); const go = (hi) => { const e = document.querySelector(sel); const s = e && (e.closest('.achSec') || e); if (!s) return; s.scrollIntoView({ block: 'start' }); if (hi) { s.classList.add('cqHi'); setTimeout(() => s.classList.remove('cqHi'), 2000); } }; [80, 400, 900, 1600, 2600].forEach((t, i) => setTimeout(() => go(i === 2), t)); }; // the panel can re-render a beat later (lazy eye chunk), so re-find and re-scroll
// v1.120.24: every clan with clan missions + an awakening quest unlocks the segment too (opens its Clan missions)
const CQ_ANY = { open: app => cqGo(app, '[data-cmis]') };
export function registerClanQuest(id, def) { CLAN_QUEST_UI[id] = def; }
export function clanQuestFor(p) { if (!p) return null; const own = CLAN_QUEST_UI[p.clan]; if (own && own.has(p)) return own; for (const k in CLAN_QUEST_UI) if (CLAN_QUEST_UI[k].has(p)) return CLAN_QUEST_UI[k]; return clanMissions(p.clan).length ? CQ_ANY : null; }

const INNER = [
  ['stats', 'Stats', '👤', 'Character, stats & look'], ['map', 'Map', '🗺', 'World map & waypoints'], ['inventory', 'Inventory', '🎒', 'Gear, items & pills'],
  ['missions', 'Missions', '📜', 'Story & village missions'], ['jutsu', 'Jutsu', '🌀', 'Techniques & mastery'], ['clan', 'Bloodline', '🧬', 'Clan, eyes, beast & elements'],
  ['bounties', 'Bounties', '🎯', 'Wanted rogues'], ['achievements', 'Awards', '🏆', 'Achievements & titles'], ['transform', 'Transform', '🦊', 'Forms & power-ups'], ['settings', 'Settings', '⚙', 'Controls, graphics & audio'],
];
// v1.118.3 patch: Staff left the wheel (Trae: it's a special button now: the gold 🛡 Staff in the menu's header corner)
// v1.120.2 (Trae, Nov 11 10:17 AM: "remove the quit tab ... it's quite useless"): Save / Quit is off the wheel (progress autosaves; reload = main menu)
const OUTER = [
  ['clanquest', 'Clan', '⛩', 'Your clan\'s quest'], ['village', 'Village', '🏘', 'Your village'], ['tourney', 'Tournament', '⚔', 'Brackets & duels'], ['craft', 'Craft', '🔨', 'Recipes & upgrades'],
  ['exams', 'Exams', '📝', 'Rank exams'], ['bug', 'Report Bug', '🐞', 'Tell us what broke'], ['classic', 'Classic', '☰', 'The full classic menu'],
];
const NS = 'http://www.w3.org/2000/svg';
const R0 = 128, R1 = 142, R2 = 298, R3 = 310, R4 = 448; // hub | inner ring | outer ring (viewBox -500..500)
function s(tag, attrs, ...kids) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); for (const c of kids) e.append(c); return e; }
const pt = (r, a) => (r * Math.cos(a)).toFixed(1) + ',' + (r * Math.sin(a)).toFixed(1);
// a hexagon-ish segment: straight chords with a small point at the middle of each edge
function seg(ri, ro, a0, a1, gap) {
  const g0 = a0 + gap / ri, g1 = a1 - gap / ri, o0 = a0 + gap / ro, o1 = a1 - gap / ro, m = (a0 + a1) / 2;
  return 'M' + [pt(ri, g0), pt(ro, o0), pt(ro + 10, m), pt(ro, o1), pt(ri, g1), pt(ri + 9, m)].join('L') + 'Z';
}

export function createWheel(app) {
  let items = [], open = false, hover = -1, openedAt = 0, holdKey = false, fromBtn = false, downIn = false;
  const svg = s('svg', { viewBox: '-500 -500 1000 1000', class: 'mwSvg', 'aria-hidden': 'true' });
  const hubT = h('b', {}, 'Menu'), hubS = h('small', {}, 'Select an option');
  const hub = h('div', { class: 'mwHub' }, h('i', { class: 'mwEmb' }), hubT, hubS);
  const wrap = h('div', { class: 'mwWrap' }, h('div', { class: 'mwGlow' }), svg, hub);
  const xBtn = h('button', { class: 'mwX', 'aria-label': 'Close menu wheel', draggable: 'false' }, '✕');
  const fx = h('div', { class: 'mwFx' }, ...Array.from({ length: 14 }, (_, i) => h('i', { style: { left: (6 + (i * 37) % 88) + '%', animationDelay: (-(i * 0.73) % 6).toFixed(2) + 's', animationDuration: (5 + (i % 4)) + 's' } })));
  const root = h('div', { id: 'wheel', class: 'mw', role: 'dialog', 'aria-label': 'Menu wheel' }, fx, h('div', { class: 'mwSmoke' }), wrap, xBtn);
  document.getElementById('ui').append(root);
  const btns = []; // accessible buttons layered over the segments (one per item; keyboard + test hooks)

  function build() {
    items = []; svg.textContent = ''; btns.forEach(b => b.remove()); btns.length = 0;
    const cq = clanQuestFor(app.profile); const outer = OUTER;
    const defs = s('defs', {}, s('radialGradient', { id: 'mwHot', cx: '0', cy: '0', r: '460', gradientUnits: 'userSpaceOnUse' }, s('stop', { offset: '.3', 'stop-color': '#5a0a12' }), s('stop', { offset: '1', 'stop-color': '#d4142a' })),
      s('filter', { id: 'mwG', x: '-30%', y: '-30%', width: '160%', height: '160%' }, s('feGaussianBlur', { stdDeviation: '9', result: 'b' }), s('feMerge', {}, s('feMergeNode', { in: 'b' }), s('feMergeNode', { in: 'SourceGraphic' }))));
    svg.append(defs, s('circle', { r: R4 + 14, class: 'mwRim' }), s('circle', { r: R2 + 6, class: 'mwRim2' }));
    const ring = (list, ri, ro, ring) => list.forEach((d, i) => {
      const n = list.length, w = 2 * Math.PI / n, a0 = -Math.PI / 2 - w / 2 + i * w, a1 = a0 + w, m = (a0 + a1) / 2;
      const locked = d[0] === 'clanquest' && !cq;
      const g = s('g', { class: 'mwSeg mwR' + ring + (locked ? ' mwLock' : ''), 'data-wheel': d[0] }); if (locked) g.append(s('title', {}, 'Unlocks when your clan has a quest'));
      const path = s('path', { d: seg(ri, ro, a0, a1, 5) });
      const rm = (ri + ro) / 2 + 4, cx = rm * Math.cos(m), cy = rm * Math.sin(m); // icon stacked over its label at the segment's middle
      const ic = s('text', { x: cx.toFixed(1), y: (cy - 18).toFixed(1), class: 'mwIc' }); ic.textContent = locked ? '🔒' : d[2];
      const lb = s('text', { x: cx.toFixed(1), y: (cy + 26).toFixed(1), class: 'mwLb' }); lb.textContent = d[1];
      const maxW = ring ? 170 : 118; if (d[1].length * 15.5 > maxW) { lb.setAttribute('textLength', maxW); lb.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
      g.append(path, ic, lb); svg.append(g);
      const b = h('button', { class: 'mwBtn', 'data-wheel': d[0], 'aria-label': d[1], tabindex: '-1', style: { left: (50 + ((ri + ro) / 20) * Math.cos(m)).toFixed(2) + '%', top: (50 + ((ri + ro) / 20) * Math.sin(m)).toFixed(2) + '%' } });
      wrap.append(b); btns.push(b);
      items.push({ id: d[0], label: d[1], sub: locked ? 'Unlocks when your clan has a quest' : d[3], locked, g, ring, a0, a1, ri, ro, cq });
    });
    ring(INNER, R1, R2, 0); ring(outer, R3, R4, 1);
  }
  function setHover(i) {
    if (i === hover) return; hover = i;
    items.forEach((it, k) => it.g.classList.toggle('hot', k === i));
    const it = items[i]; hubT.textContent = it ? it.label + (it.locked ? ' 🔒' : '') : 'Menu'; hubS.textContent = it ? it.sub : 'Select an option';
    hub.classList.toggle('on', !!it);
  }
  // which item is under a screen point: -1 = hub, -2 = outside the wheel
  function hitAt(x, y) {
    const r = svg.getBoundingClientRect(); const k = 1000 / r.width;
    const dx = (x - r.left - r.width / 2) * k, dy = (y - r.top - r.height / 2) * k, d = Math.hypot(dx, dy);
    if (d < R1 - 4) return -1; if (d > R4 + 16) return -2;
    let a = Math.atan2(dy, dx); const ring = d > (R2 + R3) / 2 ? 1 : 0;
    for (let i = 0; i < items.length; i++) { const it = items[i]; if (it.ring !== ring) continue; let aa = a; while (aa < it.a0) aa += 2 * Math.PI; while (aa >= it.a0 + 2 * Math.PI) aa -= 2 * Math.PI; if (aa < it.a1) return i; }
    return -2;
  }
  function canOpen() { return app.playing && !app.menuOpen && !app.cineActive && !document.querySelector('.modal.show, #creator, #adminGate') && !(app.hud && app.hud.dialogOpen); }
  function show() {
    if (open || !canOpen()) return; build(); open = true; openedAt = performance.now(); hover = -2; setHover(-1);
    app.wheelOpen = true; app.input.enabled = false; app.input.releaseLock && app.input.releaseLock();
    root.classList.add('show'); document.body.classList.add('wheelOn'); try { sfx.ui(); } catch (e) {}
  }
  function close() {
    if (!open) return; open = false; holdKey = false; fromBtn = false; downIn = false; app.wheelOpen = false;
    root.classList.remove('show'); document.body.classList.remove('wheelOn');
    if (!app.menuOpen) app.input.enabled = true;
  }
  function pick(id) {
    const it = items.find(x => x.id === id);
    if (it && it.locked) { const k = items.indexOf(it); hover = -2; setHover(k); hub.classList.remove('nope'); void hub.offsetWidth; hub.classList.add('nope'); return; } // stays open, hub says why
    close(); try { sfx.ui(); } catch (e) {}
    if (id === 'bug') { openBugReport(app); return; } // v1.120
    if (id === 'transform') {
      const b = document.getElementById('pwMore');
      if (b) setTimeout(() => b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })), 30);
      return;
    }
    // v1.118.3 (Trae, Nov 10 11:21 PM: "when i use the wheel and click sum it just opens what i click"): a pick opens ONLY that panel; Classic is the full tabbed menu
    if (id === 'clanquest') { if (it && it.cq) { app.soloPick = true; try { it.cq.open(app); } finally { app.soloPick = false; } } return; }
    if (id === 'classic') { app.openMenu('inventory'); return; }
    app.openMenu(id, { solo: true });
  }
  // pointer: hover highlights, click/tap picks; tap the hub, outside the wheel or ✕ to close; press the Menu button and slide to pick
  addEventListener('pointerdown', e => { if (open && !fromBtn && !root.contains(e.target) && !(e.target.closest && e.target.closest('#wheelBtn,#wheelBtnTouch'))) { e.preventDefault(); e.stopPropagation(); close(); } }, true); // a tap on anything outside the overlay
  root.addEventListener('pointerdown', e => { if (!open) return; e.preventDefault(); downIn = true; const i = hitAt(e.clientX, e.clientY); setHover(i >= 0 ? i : -1); });
  addEventListener('pointermove', e => { if (open && (fromBtn || holdKey || downIn || e.pointerType === 'mouse')) { const i = hitAt(e.clientX, e.clientY); setHover(i >= 0 ? i : -1); } });
  addEventListener('pointerup', e => {
    if (!open) return;
    if (fromBtn) { fromBtn = false; const i = hitAt(e.clientX, e.clientY); if (i >= 0 && performance.now() - openedAt > 180) pick(items[i].id); return; }
    if (!downIn) return; downIn = false;
    if (e.target === xBtn) { close(); return; }
    const i = hitAt(e.clientX, e.clientY); if (i >= 0) pick(items[i].id); else close();
  });
  xBtn.addEventListener('click', e => { e.preventDefault(); close(); });
  // PC: hold Tab, aim with the mouse, release to pick; a quick tap leaves it open to click. Arrows + Enter work too.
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
    if (held && hover >= 0) pick(items[hover].id);
  }, true);
  addEventListener('keydown', e => {
    if (!open) return; const c = e.code;
    if (c === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    const n = items.length, step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[c];
    if (step) { e.preventDefault(); e.stopImmediatePropagation(); setHover(hover < 0 ? 0 : (hover + step + n) % n); return; }
    if ((c === 'Enter' || c === 'NumpadEnter' || c === 'Space') && hover >= 0) { e.preventDefault(); e.stopImmediatePropagation(); pick(items[hover].id); return; }
    if (c === 'Enter' || c === 'Slash') { e.preventDefault(); e.stopImmediatePropagation(); } // no chat behind the wheel
  }, true);

  function onBtnDown(e) { e.preventDefault(); e.stopPropagation(); try { e.target.releasePointerCapture && e.target.releasePointerCapture(e.pointerId); } catch (er) {} if (open) { close(); return; } show(); if (open) fromBtn = true; }
  function makeButton(cls) {
    const b = h('button', { class: cls, id: cls === 'tsys whBtn' ? 'wheelBtnTouch' : 'wheelBtn', 'aria-label': 'Menu wheel', draggable: 'false' }, h('span', { class: 'whBtnIc' }, '◎'), cls.includes('tsys') ? null : h('span', {}, ' Menu'));
    b.addEventListener('pointerdown', onBtnDown); b.addEventListener('click', e => e.preventDefault());
    return b;
  }
  const tmenu = document.querySelector('#touch .tmenu'); if (tmenu) tmenu.prepend(makeButton('tsys whBtn'));
  const hb = document.querySelector('#hud .hudBtns'); if (hb) hb.prepend(makeButton('whBtnPc'));
  return { show, close, pick, get isOpen() { return open; }, get items() { if (!items.length) build(); return items.map(i => i.id); } };
}

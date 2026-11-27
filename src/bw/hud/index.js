// v1.120.27t BLEACH-WORLD HUD (Trae, Nov 11 10:29 PM, his mockup: "this gone be only for the bleach side"; 10:30 PM: the top banner
// "change base on the location your in"). A lazy plugin chunk next to bw.js (assets_site/bwhud.js), loaded by bw.js on enter like bw_sr.js.
// It only exists while the player is in the Bleach world: every rule is scoped to body.bwOn.bwhOn and the ninja-world HUD is never touched,
// so switching back restores it exactly. If this chunk fails to load, the old Bleach HUD stays as it was (the fallback).
// Real data only: the zone / named places (bw logic), the Soul Reaper save + live state (window.__sr), its own hotbar (#srBar) and quest
// tracker (#srTrack), the bw toasts. Parts of the mockup with no system behind them (party, guild chat, shop, inventory, titles, daily
// rewards, codes, server / ping, stamina, Bankai) are left out, not faked.
import * as Lg from './logic.js';
import { ABIL, UIC, PORTRAIT, FILTERS } from './icons.js';
import { buildCss } from './css.js';
import { BW_HALF } from '../logic.js';
const ZPAL = { seireitei: [92, 96, 112], rukongai: [104, 88, 62], quincy: [78, 98, 120], crossroads: [62, 64, 92], karakura: [112, 76, 60], hueco: [188, 182, 166] };
const hexs = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
export function attach(host) { const H = new Hud(host); if (typeof window !== 'undefined') window.__bwhud = H; return H.plugin(); }
class Hud {
  constructor(host) { this.host = host; this.app = host.app; this.on = false; this.t = 0; this.mT = 0; this.log = []; this.loc = null; this.barK = ''; this.slots = []; this.qMin = false; this.base = null; this.baseRow = 0; }
  plugin() { return { onEnter: () => this.enter(), onExit: () => this.exit(), update: (dt) => this.update(dt), ui: (a) => this.ui(a), hud: this }; }
  sr() { return typeof window !== 'undefined' && window.__sr ? window.__sr : null; }
  // ---------------- DOM ----------------
  h(tag, attrs = {}, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'onclick') e.onclick = v; else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v); } for (const c of kids) if (c != null) e.append(c); return e; }
  build() {
    if (this.root) return; const h = this.h.bind(this);
    if (!document.getElementById('bwhCss')) { const s = h('style', { id: 'bwhCss' }); s.textContent = buildCss(); document.head.append(s); }
    if (!document.getElementById('bwhDefs')) { const d = h('div', { id: 'bwhDefs', html: FILTERS }); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; document.body.append(d); }
    const rt = () => this.app.bw;
    const btn = (id, label, ic, fn) => h('button', { id, 'aria-label': label, onclick: (e) => { e.stopPropagation(); fn(); } }, h('i', { html: ic }), h('b', {}, label));
    this.top = h('div', { id: 'bwhTop' },
      btn('bwhMenu', 'Menu', UIC.menu, () => rt() && rt().openMenu()),
      btn('bwhMapB', 'Map', UIC.map, () => rt() && rt().openMap()),
      btn('bwhStats', 'Stats', UIC.stats, () => this.panel('stats')),
      btn('bwhQuests', 'Quests', UIC.quest, () => this.panel('quests')),
      btn('bwhWorld', 'World', UIC.world, () => { const D = this.host.D; D && D.pickWorld && D.pickWorld(id => { if (id !== 'bleach' && rt()) rt().exit(); }); }));
    this.locEl = h('div', { id: 'bwhLoc' }, h('div', { class: 'in' }, h('div', { class: 'kj' }), h('div', { class: 'tt bwhInk' }), h('i', { class: 'st bwhInk' }), h('div', { class: 'sb' })));
    this.cv = h('canvas', { width: 184, height: 184 }); this.g = this.cv.getContext('2d');
    this.mapEl = h('div', { id: 'bwhMap' }, h('div', { class: 'hd' }, h('span', {}, 'Bleach World'), h('i', {}, 'Solo')), h('div', { class: 'fr bwhRoughF' }, this.cv, h('span', { class: 'n' }, 'N')), h('div', { class: 'zn' }));
    this.mapEl.querySelector('.fr').onclick = () => rt() && rt().openMap(); this.mapEl.querySelector('.fr').style.pointerEvents = 'auto';
    const qBd = h('div', { class: 'bd' });
    qBd.addEventListener('pointerdown', (ev) => { const btn = ev.target.closest('[data-bwcancel]'); if (!btn) return; ev.preventDefault(); ev.stopPropagation(); const S = this.sr(); if (S && S.qCancel && S.qCancel(btn.dataset.bwcancel)) { const sr = S.sr; if (sr && sr.hud) try { sr.hud(); } catch (e) {} this.updQuest(); } });
    this.qEl = h('div', { id: 'bwhQuest' }, h('button', { class: 'hd', onclick: () => this.toggleQuest() }, h('span', { class: 'bang' }, h('span', {}, '!')), h('b', {}, 'Current Quest'), h('em', {}, '▾')), qBd);
    this.side = h('div', { id: 'bwhSide' }, btn('bwhRanks', 'Ranks', UIC.ranks, () => this.panel('ranks')), btn('bwhZp', 'Zanpakutō', UIC.zanpakuto, () => this.panel('zp')), btn('bwhTrials', 'Trials', UIC.trials, () => this.panel('trials')));
    this.logEl = h('div', { id: 'bwhLog' }, h('div', { class: 'tb' }, h('span', {}, 'System')), h('div', { class: 'ln' }));
    this.card = h('div', { id: 'bwhCard' }, h('div', { class: 'pt', html: PORTRAIT }), h('div', { class: 'rt' }, h('div', { class: 'nm' }, h('b', {}), h('i', {}, '死神')), h('div', { class: 'lv' }),
      h('div', { class: 'br' }, h('small', {}, 'HP'), this.mkBar('hp'), h('small', {}, 'REIATSU'), this.mkBar('ra'), h('small', { class: 'pzl' }, 'SPIRIT P.'), this.mkBar('pz'), h('small', { class: 'xpl' }, 'EXP'), this.mkBar('xp'))));
    this.bar = h('div', { id: 'bwhBar' });
    this.shk = h('div', { id: 'bwhShk' }, h('span', { class: 'ttl bwhInk' }, 'SHIKAI'), h('div', { class: 'mt' }, h('small', {}), h('div', { class: 'bar' }, h('i'))), h('span', { class: 'ky' }));
    this.mark = h('div', { id: 'bwhMark' }, h('b', { class: 'bwhInk' }, 'BLEACH'), h('small', {}, 'World'));
    this.ctlMin = (() => { try { return localStorage.getItem('bwhCtl') === '0'; } catch (e) { return false; } })();
    this.ctl = h('div', { id: 'bwhCtl', class: this.ctlMin ? 'min' : '' }, h('button', { class: 'hd', onclick: (e) => { e.stopPropagation(); this.toggleCtl(); } }, h('b', {}, 'Controls'), h('em', {})), h('div', { class: 'bd' }));
    this.tq = h('div', { id: 'bwhTq' }); // phones: the same actions as tappable buttons
    // three stacking columns, so panels can never overlap each other (Trae, 11:26 PM: "don't have the controls overlapping"); the card moves to the top column on phones
    this.LT = h('div', { id: 'bwhLT' }, this.top, this.ctl, this.tq); this.LB = h('div', { id: 'bwhLB' }, this.logEl, this.card); this.RT = h('div', { id: 'bwhRT' }, this.mapEl, this.qEl, this.side);
    this.root = h('div', { id: 'bwhRoot' }, this.LT, this.locEl, this.RT, this.LB, this.bar, this.shk, this.mark); this.place();
    this.keyH = (e) => { if (!this.on || e.code !== 'KeyH' || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return; const tg = (e.target && e.target.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(tg)) return; this.toggleCtl(); };
    addEventListener('keydown', this.keyH);
    document.body.append(this.root);
    const bus = this.host.D && this.host.D.bus; if (bus) bus.on('toast', (e) => { if (!this.on || !e || !e.text) return; this.log.push(String(e.text)); if (this.log.length > 3) this.log.shift(); this.drawLog(); });
    this.drawLog();
  }
  place() { const t = document.body.classList.contains('touchUi'); if (t === this.placedT) return; this.placedT = t; if (t) this.LT.insertBefore(this.card, this.ctl); else this.LB.append(this.card); }
  // every visible HUD panel's box and any pair that intersects (the layout check the tests run at 1600x900, 1366x768, 1280x720 and a phone)
  overlaps() { const ids = ['bwhTop', 'bwhCtl', 'bwhTq', 'bwhLoc', 'bwhMap', 'bwhQuest', 'bwhSide', 'bwhLog', 'bwhCard', 'bwhBar', 'bwhShk', 'bwhMark', 'srTouch'];
    const R = []; for (const id of ids) { const e = document.getElementById(id); if (!e || !e.offsetParent || getComputedStyle(e).visibility === 'hidden') continue; const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue; R.push({ id, l: b.left, t: b.top, r: b.right, b: b.bottom }); }
    const hit = []; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], c = R[j]; if (a.l < c.r - 1 && c.l < a.r - 1 && a.t < c.b - 1 && c.t < a.b - 1) hit.push(a.id + '×' + c.id); }
    const off = R.filter(a => a.l < -1 || a.t < -1 || a.r > innerWidth + 1 || a.b > innerHeight + 1).map(a => a.id); return { hit, off, rects: R.map(a => [a.id, Math.round(a.l), Math.round(a.t), Math.round(a.r), Math.round(a.b)]) }; }
  mkBar(c) { return this.h('div', { class: 'bar ' + c }, this.h('i'), this.h('em')); }
  setBar(c, f, txt) { const e = this.card.querySelector('.bar.' + c); if (!e) return; e.firstChild.style.width = (Lg.clamp01(f) * 100).toFixed(1) + '%'; if (e.lastChild.textContent !== txt) e.lastChild.textContent = txt; }
  drawLog() { const ln = this.logEl.querySelector('.ln'); ln.innerHTML = ''; const L = this.log.length ? this.log : ['Entered the Bleach World']; for (const t of L) ln.append(this.h('div', {}, t)); }
  // ---------------- lifecycle ----------------
  enter() { this.build(); this.on = true; document.body.classList.add('bwhOn', 'bwTheme'); this.loc = null; this.barK = ''; this.update(1); }
  exit() { this.on = false; document.body.classList.remove('bwhOn', 'bwTheme', 'bwhQuiet', 'bwhBoss'); this.closePanel(); }
  ui(a) { if (this.pEl && (a === 'escape' || a === 'menu')) { this.closePanel(); return true; } return false; }
  update(dt) {
    if (!this.on || !this.root) return; this.t -= dt; this.mT -= dt; if (this.base === null || this.baseRow < 256) this.buildBase(24);
    if (this.t > 0) return; this.t = 0.1; this.place();
    const S = this.sr(), st = S && S.sr, b = S && S.b;
    const cine = !!document.querySelector('#srCine.on') || !!document.getElementById('srRace') || !!(st && st.cine);
    document.body.classList.toggle('bwhQuiet', cine);
    const boss = document.getElementById('srBoss'); document.body.classList.toggle('bwhBoss', !!(boss && boss.offsetParent && boss.textContent.trim()));
    this.updLoc(st); this.updCard(st, b); this.updBar(); this.updShikai(st, b); this.updQuest(); this.updCtl(st, b);
    if (this.mT <= 0) { this.mT = 0.15; this.drawMini(st, b); }
  }
  // ---------------- location banner ----------------
  places(st) { const out = []; for (const s of Object.values(this.host.SPOTS || {})) if (s && s.kind !== 'spare') out.push(s);
    if (st) { const a = st.acad; if (a) out.push({ name: 'Soul Reaper Academy', x: a.x, z: a.z }); for (const G of st.grounds || []) if (G && G.name) out.push({ name: G.name, x: G.x, z: G.z }); } return out; }
  updLoc(st) {
    const P = this.host.player; if (!P || !P.pos) return; const zid = this.host.zoneAt(P.pos.x, P.pos.z);
    const L = Lg.locOf(this.host.ZONES || {}, this.places(st), zid, P.pos.x, P.pos.z, !!(st && st.inRealm));
    const k = L.id + '|' + L.title + '|' + L.sub; if (k === this.locK) return; const first = !this.locK; this.locK = k; this.loc = L;
    const put = () => { const q = (s) => this.locEl.querySelector(s); q('.kj').textContent = L.kanji; q('.kj').style.display = L.kanji ? '' : 'none'; q('.tt').textContent = L.title; q('.sb').textContent = L.sub; this.mapEl.querySelector('.zn').textContent = L.title; this.locEl.dataset.zone = L.id; };
    if (first) { put(); return; } this.locEl.classList.add('chg'); clearTimeout(this.locT); this.locT = setTimeout(() => { put(); this.locEl.classList.remove('chg'); }, 450);
  }
  // ---------------- character card ----------------
  updCard(st, b) {
    const p = this.app.profile || {}; const nm = this.card.querySelector('.nm b'); const name = p.name || 'Soul Reaper'; if (nm.textContent !== name) nm.textContent = name;
    const lv = this.card.querySelector('.lv');
    if (!st || !b || !b.race) { const t = 'Choosing a path…'; if (lv.textContent !== t) lv.textContent = t; for (const c of ['hp', 'ra', 'pz', 'xp']) this.setBar(c, 0, ''); return; }
    const R = Lg.rankLadder(b); const t = `Rank ${R.idx + 1} | ${R.cur ? R.cur.name : ''} · Soul Reaper`; if (lv.textContent !== t) lv.textContent = t;
    this.setBar('hp', st.hp / st.maxHp, `${Math.max(0, Math.round(st.hp))} / ${st.maxHp}`);
    this.setBar('ra', st.ra / st.raMax, `${Math.max(0, Math.round(st.ra))} / ${st.raMax}`);
    const pz = Lg.pressureBar(b, st.rel); this.setBar('pz', pz.f, String(pz.v));
    const xp = Lg.xpBar(b); this.setBar('xp', xp.f, xp.txt);
  }
  // ---------------- hotbar: the Soul Reaper's own slots (#srBar), redrawn in the HUD's style; a tap fires the same input action as its key ----------------
  readSlots() { const src = document.getElementById('srBar'); if (!src) return []; return [...src.children].map(e => { const em = e.querySelector('em'); const sm = e.querySelector('small');
    let icon = ''; for (const n of e.childNodes) if (n.nodeType === 3) icon += n.textContent;
    return { label: e.getAttribute('title') || '', key: sm ? sm.textContent : '', icon, cdF: em ? parseFloat(em.style.height) / 100 || 0 : 0, cdT: em ? em.textContent : '', off: e.classList.contains('off'), lock: e.classList.contains('lock'), shk: e.classList.contains('shk'), col: e.style.getPropertyValue('--c') || '' }; }); }
  updBar() {
    const sl = this.readSlots(); this.slots = sl; const keys = (this.app.input && this.app.input.getKeys && this.app.input.getKeys()) || {};
    const k = sl.map(x => x.label + x.key + x.lock + x.shk + x.col).join('|'); if (k !== this.barK) { this.barK = k; this.bar.innerHTML = '';
      for (const x of sl) { const a = Lg.slotAction(x.key); const ic = Lg.iconOf(x.label); const S = ic.type && Lg.SHIKAI[ic.type]; const col = x.col || (S ? hexs(S.col) : undefined);
        const el = this.h('button', { class: 'sl', 'data-act': a || '', title: x.label, 'aria-label': x.label }, this.h('span', { class: 'k' }, Lg.keyLabel(keys[a], x.key)), this.h('div', { class: 'ic', html: (ABIL[ic.ic] || ABIL.rune)(col) }), this.h('div', { class: 'nm' }, x.label.replace(/^(Hado|Bakudo) #\d+ · /, '')));
        el.firstChild.nextSibling.append(this.h('div', { class: 'cd' })); if (col) el.style.setProperty('--c', col);
        el.onclick = (e) => { e.stopPropagation(); if (!a || !this.app.input) return; this.app.input.tap(a); el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 140); this.lastTap = a; };
        this.bar.append(el); } }
    [...this.bar.children].forEach((el, i) => { const x = sl[i]; if (!x) return; el.classList.toggle('off', x.off && !x.lock); el.classList.toggle('lock', x.lock); el.classList.toggle('shk', x.shk);
      const cd = el.querySelector('.cd'); cd.style.height = (Lg.clamp01(x.cdF) * 100).toFixed(0) + '%'; if (cd.textContent !== x.cdT) cd.textContent = x.cdT; });
  }
  // ---------------- Shikai bar (the mockup's Bankai bar: this game's real release is Shikai; Bankai has no system yet) ----------------
  updShikai(st, b) {
    const s = Lg.shikaiBar(b, st && st.rel, st ? st.ra : 0, st ? st.raMax : 1); const sm = this.shk.querySelector('small'), bi = this.shk.querySelector('.bar i'), ky = this.shk.querySelector('.ky');
    const keys = (this.app.input && this.app.input.getKeys && this.app.input.getKeys()) || {}; const kl = Lg.keyLabel(keys.formUp, 'Y');
    this.shk.classList.toggle('no', !s.has); this.shk.classList.toggle('on', !!s.rel);
    let t, kt; if (!b || !b.race) { t = 'Choose your path first'; kt = ''; bi.style.width = '0%'; }
    else if (!s.has) { t = 'Sealed · ' + s.why; kt = ''; bi.style.width = '0%'; }
    else { const zp = S_name(st); t = `${zp ? zp + ' · ' : ''}Mastery ${s.mastery}% · Bond ${s.trust}%` + (s.rel ? ` · Duration ${Lg.fmtDur(s.dur)}` : ''); kt = `<b>${kl}</b>${s.rel ? 'Seal' : 'Release'}`; bi.style.width = (s.rel ? s.f * 100 : s.mastery).toFixed(1) + '%';
      const S = st.zp && Lg.SHIKAI[st.zp.type]; if (S) this.shk.style.setProperty('--c', hexs(S.col)); }
    if (sm.textContent !== t) sm.textContent = t; if (ky.innerHTML !== kt) ky.innerHTML = kt;
  }
  // ---------------- current quest: the Soul Reaper tracker's own lines (#srTrack), restyled ----------------
  updQuest() { const src = document.getElementById('srTrack'); const html = src ? src.innerHTML.replace(/📜\s*/g, '') : ''; const bd = this.qEl.querySelector('.bd');
    const v = html.trim() ? html : '<div class="none">No quest tracked. Open Quests to see your log.</div>'; if (bd.dataset.h !== v) { bd.dataset.h = v; bd.innerHTML = v; } }
  // ---------------- controls card (desktop) / quick buttons (phones): real binds, locked ones greyed ----------------
  toggleCtl() { this.ctlMin = !this.ctlMin; this.ctl.classList.toggle('min', this.ctlMin); try { localStorage.setItem('bwhCtl', this.ctlMin ? '0' : '1'); } catch (e) {} this.ctlK = ''; }
  fire(c) { if (c.ui === 'map') { this.app.bw && this.app.bw.openMap(); return; } if (c.act && this.app.input) this.app.input.tap(c.act); }
  updCtl(st, b) {
    const keys = (this.app.input && this.app.input.getKeys && this.app.input.getKeys()) || {}; const rel = !!(st && st.rel);
    const rows = Lg.CONTROLS.map(c => ({ c, s: Lg.ctlState(c.id, b, rel), k: Lg.ctlKey(keys, c) }));
    const k = rows.map(r => r.c.id + r.s.on + r.k).join() + this.ctlMin; if (k === this.ctlK) return; this.ctlK = k; const h = this.h.bind(this);
    this.ctl.querySelector('.hd em').textContent = this.ctlMin ? 'H · show' : 'H · hide'; const bd = this.ctl.querySelector('.bd'); bd.innerHTML = '';
    for (const r of rows) bd.append(h('div', { class: 'cr' + (r.s.on ? '' : ' lk'), 'data-c': r.c.id }, h('kbd', {}, r.s.on || r.k ? r.k || '—' : '—'), h('span', {}, r.c.label), r.s.on ? null : h('i', {}, r.s.why)));
    this.tq.innerHTML = ''; for (const id of ['travel', 'shikai', 'bankai', 'realm']) { const r = rows.find(x => x.c.id === id); const lb = { travel: 'Travel', shikai: rel ? 'Seal' : 'Shikai', bankai: 'Bankai', realm: 'Realm' }[id];
      const e = h('button', { class: r.s.on ? '' : 'lk', 'data-c': id, 'aria-label': r.c.label + (r.s.on ? '' : ' (' + r.s.why + ')') }, h('b', {}, lb), h('small', {}, r.s.on ? '' : r.s.why === 'not in the game yet' ? 'soon' : '🔒'));
      e.onclick = (ev) => { ev.stopPropagation(); if (r.s.on) this.fire(r.c); else this.host.toast && this.host.toast(r.c.label + ': ' + r.s.why); }; this.tq.append(e); }
  }
  toggleQuest() { this.qMin = !this.qMin; this.qEl.classList.toggle('min', this.qMin); this.qEl.querySelector('.hd em').textContent = this.qMin ? '▸' : '▾'; }
  // ---------------- minimap: square, north up, drawn from the Bleach map's own zones + terrain + building footprints ----------------
  buildBase(rows) { const N = 256; if (!this.base) { const c = document.createElement('canvas'); c.width = c.height = N; this.base = c; this.bg = c.getContext('2d'); this.img = this.bg.createImageData(N, N); this.baseRow = 0; }
    const st = (2 * BW_HALF) / N, T = this.host.terrain, Z = this.host.zoneAt; const d = this.img.data;
    for (let r = 0; r < rows && this.baseRow < N; r++, this.baseRow++) { const j = this.baseRow; for (let i = 0; i < N; i++) { const x = -BW_HALF + (i + 0.5) * st, z = -BW_HALF + (j + 0.5) * st;
      const h = T(x, z), hx = T(x + st, z), hz = T(x, z + st); const sh = Math.max(0.45, Math.min(1.3, 1 + ((h - hx) + (h - hz)) * 0.05 + (h - 8) * 0.004)); const c = ZPAL[Z(x, z)] || [44, 40, 42];
      const k = (j * N + i) * 4; d[k] = Math.min(255, c[0] * sh * 0.82); d[k + 1] = Math.min(255, c[1] * sh * 0.78); d[k + 2] = Math.min(255, c[2] * sh * 0.8); d[k + 3] = 255; } }
    if (this.baseRow >= N) { this.bg.putImageData(this.img, 0, 0); const K = this.host.kit, s = N / (2 * BW_HALF), X = (v) => (v + BW_HALF) * s; this.bg.fillStyle = 'rgba(16,10,12,.75)';
      for (const f of (K && K.foot) || []) { const [x, z, a, bb, rr] = f; if (bb < 0) { this.bg.beginPath(); this.bg.arc(X(x), X(z), Math.max(0.6, a * s), 0, 6.283); this.bg.fill(); } else { this.bg.save(); this.bg.translate(X(x), X(z)); this.bg.rotate(-rr); this.bg.fillRect(-a * s, -bb * s, Math.max(0.8, 2 * a * s), Math.max(0.8, 2 * bb * s)); this.bg.restore(); } }
      this.baseRow = 1e9; this.baseOk = true; } }
  drawMini(st, b) { const g = this.g, P = this.host.player; if (!P || !P.pos) return; const W = 184; g.fillStyle = '#0b0708'; g.fillRect(0, 0, W, W);
    const inRealm = !!(st && st.inRealm);
    if (this.baseOk && !inRealm) { const N = 256, s = N / (2 * BW_HALF), span = 560 * s, cx = (P.pos.x + BW_HALF) * s, cz = (P.pos.z + BW_HALF) * s; g.imageSmoothingEnabled = true; g.drawImage(this.base, cx - span / 2, cz - span / 2, span, span, 0, 0, W, W);
      const m = W / 560; // the tracked objective, clamped to the frame edge when it is far
      const tg = st && b && Lg.guideTarget(b.quests, st.acad, st.grounds, P.pos.x, P.pos.z);
      if (tg) { let tx = W / 2 + (tg.x - P.pos.x) * m, tz = W / 2 + (tg.z - P.pos.z) * m; const e = 10; const out = tx < e || tx > W - e || tz < e || tz > W - e; tx = Math.max(e, Math.min(W - e, tx)); tz = Math.max(e, Math.min(W - e, tz));
        g.save(); g.translate(tx, tz); g.rotate(Math.PI / 4); g.fillStyle = '#e0261d'; g.strokeStyle = '#000'; g.lineWidth = 2; g.fillRect(-6, -6, 12, 12); g.strokeRect(-6, -6, 12, 12); g.restore(); g.fillStyle = '#fff'; g.font = '900 10px system-ui'; g.textAlign = 'center'; g.fillText('!', tx, tz + 4); if (out) { g.globalAlpha = 0.6; g.strokeStyle = '#e0261d'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(W / 2, W / 2); g.lineTo(tx, tz); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; } }
      for (const G of (st && st.grounds) || []) { const x = W / 2 + (G.x - P.pos.x) * m, z = W / 2 + (G.z - P.pos.z) * m; if (x < 0 || x > W || z < 0 || z > W) continue; g.strokeStyle = 'rgba(255,90,80,.55)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, z, 14, 0, 6.283); g.stroke(); } }
    else if (inRealm) { const gr = g.createRadialGradient(W / 2, W / 2, 10, W / 2, W / 2, W / 1.4); gr.addColorStop(0, '#3a2a10'); gr.addColorStop(1, '#0b0708'); g.fillStyle = gr; g.fillRect(0, 0, W, W); }
    // ink vignette + grid
    const v = g.createRadialGradient(W / 2, W / 2, W * 0.3, W / 2, W / 2, W * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,0,4,.65)'); g.fillStyle = v; g.fillRect(0, 0, W, W);
    g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; for (let i = 46; i < W; i += 46) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, W); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); }
    const yaw = inRealm && st.A ? (st.A.yaw || 0) : P.yaw; g.save(); g.translate(W / 2, W / 2); g.rotate(-yaw + Math.PI); g.fillStyle = '#fff'; g.strokeStyle = '#a3121a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  // ---------------- panels (real data only) ----------------
  closePanel() { if (this.pEl) { this.pEl.remove(); this.pEl = null; if (this.app.input) this.app.input.enabled = true; } }
  panel(kind) { this.closePanel(); const h = this.h.bind(this), S = this.sr(), b = S && S.b, st = S && S.sr; const bx = h('div', { class: 'bx' }); const x = h('button', { class: 'x', onclick: () => this.closePanel() }, 'Close');
    const row = (a, c) => h('div', { class: 'row' }, h('span', {}, a), h('span', {}, c));
    if (!b || !b.race) { bx.append(x, h('h2', { class: 'bwhInk' }, 'Bleach World'), h('p', {}, 'Choose your path first.')); }
    else if (kind === 'quests') { bx.append(x, h('h2', { class: 'bwhInk' }, 'Quest Log')); const L = Lg.questLog(b); const act = L.filter(q => !q.done); const av = Lg.availableQuests ? Lg.availableQuests(b) : [];
      bx.append(h('h3', {}, 'Active')); if (!act.length) bx.append(h('p', {}, 'No active quests.'));
      for (const q of act) bx.append(h('div', { class: 'q', 'data-q': q.id }, h('div', { class: 'qh' }, h('b', {}, q.name),
        h('button', { class: 'qb', 'data-bwcancel-panel': q.id, onclick: (ev) => { ev.stopPropagation(); if (st && st.qCancel) { st.qCancel(q.id); this.panel('quests'); } } }, '✕ Cancel')),
        ...q.steps.map((s, i) => h('small', {}, (i < q.step ? '✓ ' : i === q.step ? '▸ ' : '• ') + s + (i === q.step && q.need ? ` (${q.n}/${q.need})` : '')))));
      if (av.length) { bx.append(h('h3', {}, 'Available / Restart')); for (const id of av) { const Q = Lg.QUESTS && Lg.QUESTS[id]; if (!Q) continue; bx.append(h('div', { class: 'q', 'data-q-avail': id }, h('div', { class: 'qh' }, h('b', {}, Q.name),
        h('button', { class: 'qb go', 'data-bwrestart': id, onclick: (ev) => { ev.stopPropagation(); if (st && st.qRestart) { st.qRestart(id); this.panel('quests'); } } }, '▶ Start / Restart')), h('small', {}, Q.steps[0] || ''))); } }
      const D = L.filter(q => q.done); if (D.length) { bx.append(h('h3', {}, 'Completed')); for (const q of D) bx.append(h('div', { class: 'q d', 'data-q': q.id }, h('b', {}, '✓ ' + q.name))); } }
    else if (kind === 'ranks') { const R = Lg.rankLadder(b); bx.append(x, h('h2', { class: 'bwhInk' }, 'Ranks'), row('Current', `${R.cur.name} (${R.idx + 1} of ${R.total})`), row('Next', R.next ? R.next.name : 'Top rank'));
      if (R.next) { bx.append(h('h3', {}, 'To reach ' + R.next.name)); if (!R.needs.length) bx.append(h('p', {}, 'Ready: the next rank comes with your next result.')); for (const n of R.needs) bx.append(row(n.what, n.need > 1 ? `${n.have} / ${n.need}` : '—')); } }
    else if (kind === 'zp') { const zp = st && st.zp; bx.append(x, h('h2', { class: 'bwhInk' }, 'Zanpakutō')); if (!zp) bx.append(h('p', {}, 'Your blade has not spoken yet.'));
      else { const T = Lg.SHIKAI[zp.type]; bx.append(row('Name', b.named ? zp.name : '??? (not learned yet)'), row('Element', T ? T.label : zp.type), row('Bond', (b.trust | 0) + ' / 100'), row('Shikai', b.shikai ? 'Awakened' + (st.rel ? ' · released' : '') : 'Sealed'), row('Mastery', (b.mastery | 0) + '%'));
        if (b.shikai && T) { bx.append(h('h3', {}, 'Shikai kit')); for (const k of T.kit) bx.append(row(k.name, `${k.cost} reiatsu · ${k.cd}s`)); } } }
    else if (kind === 'trials') { bx.append(x, h('h2', { class: 'bwhInk' }, 'Trials')); for (const t of Lg.trialList(b)) bx.append(row(t.name, t.done ? '✓ Passed' : 'Not yet')); }
    else { bx.append(x, h('h2', { class: 'bwhInk' }, 'Stats')); const R = Lg.rankLadder(b); bx.append(row('Rank', R.cur.name), row('HP', `${Math.round(st.hp)} / ${st.maxHp}`), row('Reiatsu', `${Math.round(st.ra)} / ${st.raMax}`), row('Spiritual pressure', String(Lg.pressureBar(b, st.rel).v)), row('Soul XP', String(b.xp | 0)), row('Hollows purified', String(b.kills | 0)));
      const ss = b.stats || {}; const ks = Object.keys(ss); if (ks.length) { bx.append(h('h3', {}, 'Record')); for (const k of ks) bx.append(row(k.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase()), String(ss[k]))); } }
    this.pEl = h('div', { id: 'bwhPanel', 'data-kind': kind, onclick: (e) => { if (e.target === this.pEl) this.closePanel(); } }, bx); document.body.append(this.pEl);
    if (this.app.input) { this.app.input.enabled = false; this.app.input.releaseLock && this.app.input.releaseLock(); } return this.pEl; }
}
function S_name(st) { const zp = st && st.zp, b = st && st.b; return zp && b && b.named ? zp.name : ''; }

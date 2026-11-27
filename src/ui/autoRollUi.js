// v1.120 Auto Roll UI: a fast reel + the auto-roll panel, shared by the clan reroll and the element roll.
// Rules (Trae, Nov 11): it keeps spinning until it lands on what you picked (a rarity and/or ticked results), ALWAYS stops on
// Legendary or rarer, stops when you tap Stop or run out of spins, and never replaces what you hold with something the same
// rarity or lower without asking. Results that are not a hit are thrown away: what you hold stays until a hit lands.
import { h, $, clear } from './dom.js';
import { sfx } from '../game/audio.js';
import { TIER_COLORS } from '../core/rinData.js';
import { TIER_ORDER, tierRank, isLegendaryPlus, runAuto, decide, HARD_STOP } from '../core/autoRoll.js';
import { askConfirm } from './rollConfirm.js';

// ---- reel: { el, spin(id, ms) } ; items(id) -> { name, color, tier }
export function makeReel(ids, info, startId) {
  const reel = h('div', { class: 'reel' }); const win = h('div', { class: 'reelWin arWin' }, reel, h('div', { class: 'reelMark' }));
  const item = (id) => { const f = info(id); return h('div', { class: 'reelItem', style: { color: f.color, borderColor: TIER_COLORS[f.tier] || '#888' } }, f.short || f.name); };
  const fill = (n, endId) => { clear(reel); const out = []; for (let i = 0; i < n; i++) { const it = item(i === n - 4 ? endId : ids[(Math.random() * ids.length) | 0]); reel.append(it); out.push(it); } return out; };
  fill(8, startId || ids[0]); reel.style.transform = 'translateX(0px)';
  async function spin(endId, ms = 2400) {
    const N = ms < 120 ? 8 : ms < 900 ? 22 : 46; const items = fill(N, endId); const iw = 132; const winW = win.clientWidth || 360;
    const end = (N - 4) * iw - (winW / 2 - iw / 2) + (ms < 120 ? 0 : Math.random() * 30 - 15);
    if (ms < 120) { reel.style.transform = `translateX(${-end}px)`; await new Promise(r => setTimeout(r, ms)); }
    else await new Promise(done => { const t0 = performance.now(); let lastI = -1;
      const step = (now) => { const k = Math.min(1, (now - t0) / ms); const e = 1 - Math.pow(1 - k, 3.4); const x = end * e; reel.style.transform = `translateX(${-x}px)`;
        const idx = Math.floor((x + winW / 2) / iw); if (idx !== lastI) { lastI = idx; if (ms >= 900 || idx % 3 === 0) try { sfx.rollTick(); } catch (e) {} }
        if (k < 1) requestAnimationFrame(step); else done(); };
      requestAnimationFrame(step); });
    items[N - 4].classList.add('hit'); const t = info(endId).tier; win.classList.remove('flashT'); void win.offsetWidth; win.style.setProperty('--tc', TIER_COLORS[t] || '#fff'); win.classList.add('flashT');
  }
  return { el: win, spin };
}

// Manual | Auto switch (two chips over two panes)
export function rollTabs(manualEl, autoEl, start = 'manual') {
  const wrap = h('div', { class: 'arTabs' }); const panes = { manual: manualEl, auto: autoEl };
  const chips = h('div', { class: 'pgSub arSwitch', role: 'tablist' });
  const go = (k) => { for (const [kk, el] of Object.entries(panes)) el.style.display = kk === k ? '' : 'none'; chips.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.ar === k); b.setAttribute('aria-selected', String(b.dataset.ar === k)); }); };
  chips.append(h('button', { class: 'chip', role: 'tab', 'data-ar': 'manual', onclick: () => { if (autoEl.busy && autoEl.busy()) return; sfx.ui(); go('manual'); } }, '🎲 Roll'), h('button', { class: 'chip', role: 'tab', 'data-ar': 'auto', onclick: () => { sfx.ui(); go('auto'); } }, '⚡ Auto Roll'));
  wrap.append(chips, manualEl, autoEl); go(start); wrap.go = go; return wrap;
}

// The auto panel. cfg: { key, noun ('clan'|'element'), spinName, ids, info(id), tiers, have(), spend(), roll(), current(), apply(id) -> Promise,
//   settings (saved object), save(), onChange(), excluded() -> ids that can't land }
export function autoPanel(cfg) {
  const S = cfg.settings; if (!('min' in S)) S.min = HARD_STOP; S.picks = Array.isArray(S.picks) ? S.picks : []; S.cap = S.cap || 25; S.speed = S.speed || 'fast';
  const st = { running: false, stop: false };
  const reel = makeReel(cfg.ids, cfg.info, cfg.current() || cfg.ids[0]);
  const tiers = cfg.tiers.filter(t => t !== 'Common');
  const minRow = h('div', { class: 'arChips', id: cfg.key + 'Min' }); const picksRow = h('div', { class: 'arChips arPicks', id: cfg.key + 'Picks' });
  const capRow = h('div', { class: 'arChips', id: cfg.key + 'Cap' }); const spdRow = h('div', { class: 'arChips', id: cfg.key + 'Spd' });
  const plan = h('p', { class: 'arPlan', id: cfg.key + 'Plan' }); const log = h('div', { class: 'arLog', id: cfg.key + 'Log', 'aria-live': 'polite' }); const result = h('div', { class: 'rollResult', id: cfg.key + 'Result' });
  const go = h('button', { class: 'btn primary arGo', id: cfg.key + 'Go', onclick: () => (st.running ? stop() : start()) });
  const chip = (txt, on, fn, attrs = {}) => h('button', { class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(!!on), onclick: () => { if (st.running) return; sfx.ui(); fn(); cfg.save(); paint(); }, ...attrs }, txt);
  const maxUse = () => Math.max(0, Math.min(S.cap === 'all' ? Infinity : S.cap, cfg.have()));
  function paint() {
    clear(minRow).append(...tiers.map(t => chip(t + (t === HARD_STOP ? '+ (always)' : '+'), S.min === t, () => { S.min = t; }, { 'data-armin': t, style: { color: TIER_COLORS[t] } })), chip('Only my picks', S.min === '', () => { S.min = ''; }, { 'data-armin': 'none' }));
    const ex = cfg.excluded ? cfg.excluded() : [];
    clear(picksRow).append(...cfg.ids.filter(id => !ex.includes(id)).sort((a, b) => tierRank(cfg.info(b).tier) - tierRank(cfg.info(a).tier)).map(id => { const f = cfg.info(id); const on = S.picks.includes(id);
      return chip((on ? '✓ ' : '') + f.name, on, () => { S.picks = on ? S.picks.filter(x => x !== id) : [...S.picks, id]; }, { 'data-arpick': id, style: { color: f.color, borderColor: TIER_COLORS[f.tier] } }); }));
    clear(capRow).append(...[10, 25, 50, 'all'].map(n => chip(n === 'all' ? 'All' : String(n), S.cap === n, () => { S.cap = n; }, { 'data-arcap': String(n) })));
    clear(spdRow).append(chip('Fast', S.speed === 'fast', () => { S.speed = 'fast'; }, { 'data-arspd': 'fast' }), chip('Skip animation', S.speed === 'skip', () => { S.speed = 'skip'; }, { 'data-arspd': 'skip' }));
    const n = maxUse(), have = cfg.have(); const tgt = [S.min ? `${S.min} or rarer` : '', S.picks.length ? `${S.picks.length} pick${S.picks.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(' or ');
    plan.textContent = have <= 0 ? `No ${cfg.spinName}s left. ${cfg.howToGet || ''}` : `Uses up to ${n} of your ${have} ${cfg.spinName}${have > 1 ? 's' : ''}. Stops on ${tgt || 'Legendary or rarer'}; always stops on Legendary+.`;
    go.textContent = st.running ? '■ Stop' : `▶ Start Auto Roll (up to ${n})`; go.classList.toggle('danger', st.running); go.classList.toggle('primary', !st.running); go.disabled = !st.running && n <= 0;
    minRow.classList.toggle('dim', st.running); picksRow.classList.toggle('dim', st.running);
  }
  function stop() { st.stop = true; go.textContent = 'Stopping…'; }
  async function start() {
    if (st.running || st.asking) return; const n = maxUse(); if (n <= 0) { paint(); return; }
    const cur = cfg.current(); if (cur && isLegendaryPlus(cfg.info(cur).tier)) {
      st.asking = true; const f = cfg.info(cur); const ok = await askConfirm({ title: 'Are you sure you want to roll?', text: `You have ${f.name} (${f.tier}). Auto Roll keeps it unless it lands something rarer, or you say yes to a swap.`, yes: 'Roll', no: 'Cancel' }); st.asking = false; if (!ok) return;
    }
    const before = cfg.current(); st.running = true; st.stop = false; clear(result); clear(log); paint(); cfg.onChange && cfg.onChange();
    const ms = S.speed === 'skip' ? 40 : 520;
    const r = await runAuto({ max: n, have: cfg.have, spend: cfg.spend, roll: cfg.roll, tierOf: (id) => cfg.info(id).tier, settings: { minTier: S.min, picks: S.picks }, stopped: () => st.stop,
      animate: (id) => reel.spin(id, ms), onSpin: (id, t, i) => { const f = cfg.info(id); log.prepend(h('div', { class: 'arLine', 'data-arline': id }, h('span', { class: 'muted' }, `#${i} `), h('b', { style: { color: f.color } }, f.name), ' ', h('span', { style: { color: TIER_COLORS[t] } }, t))); while (log.childNodes.length > 40) log.lastChild.remove(); cfg.onChange && cfg.onChange(); } });
    st.running = false; st.last = r; paint();
    const curId = cfg.current(); const cf = curId ? cfg.info(curId) : null;
    if (!r.hit) { const why = r.reason === 'stop' ? 'You stopped it' : r.reason === 'out' ? `Out of ${cfg.spinName}s` : 'Spin limit reached';
      result.append(h('p', { class: 'arDone', 'data-arreason': r.reason }, `${why} after ${r.used} spin${r.used === 1 ? '' : 's'}. No hit, so you keep ${cf ? cf.name : 'nothing new'}.`)); cfg.onChange && cfg.onChange(); return r; }
    const f = cfg.info(r.id); try { sfx.rollReveal(f.tier); } catch (e) {}
    result.append(h('div', { class: 'rollTier', style: { color: TIER_COLORS[f.tier] } }, (isLegendaryPlus(f.tier) ? '★ ' : '') + f.tier.toUpperCase() + (isLegendaryPlus(f.tier) ? ' ★' : '')),
      h('p', { class: 'arDone', 'data-arreason': 'hit' }, `Auto Roll stopped on ${f.name} after ${r.used} spin${r.used === 1 ? '' : 's'}${r.hard && S.min && tierRank(S.min) > tierRank(f.tier) && !S.picks.includes(r.id) ? ' (it always stops on Legendary+)' : ''}.`));
    const d = !before ? 'take' : decide(r.id, f.tier, curId, cf && cf.tier); r.decision = d;
    if (d === 'same') result.append(h('p', { class: 'muted' }, `That's the ${cfg.noun} you already have. Nothing changed.`));
    else if (d === 'take') { await cfg.apply(r.id); result.append(h('p', { class: 'arTook', 'data-artook': r.id }, `Your ${cfg.noun} is now ${f.name}${cf ? ` (was ${cf.name})` : ''}.`)); }
    else { const yes = await askConfirm({ title: `Replace your ${cfg.noun}?`, text: `Auto Roll landed ${f.name} (${f.tier}). You have ${cf.name} (${cf.tier}). Replace it?`, yes: `Take ${f.name}`, no: `Keep ${cf.name}`, danger: true });
      r.decision = yes ? 'replaced' : 'kept';
      if (yes) { await cfg.apply(r.id); result.append(h('p', { class: 'arTook', 'data-artook': r.id }, `Your ${cfg.noun} is now ${f.name} (was ${cf.name}).`)); }
      else result.append(h('p', { class: 'arKept', 'data-arkept': cf ? curId : '' }, `Kept ${cf.name}.`)); }
    paint(); cfg.onChange && cfg.onChange(); return r;
  }
  const el = h('div', { class: 'arBox', id: cfg.key + 'Box' }, reel.el,
    h('div', { class: 'arLbl' }, 'Stop at'), minRow, h('div', { class: 'arLbl' }, `Also stop on (tick ${cfg.noun}s)`), picksRow,
    h('div', { class: 'arTwo' }, h('div', {}, h('div', { class: 'arLbl' }, 'Max spins'), capRow), h('div', {}, h('div', { class: 'arLbl' }, 'Speed'), spdRow)),
    plan, go, result, log);
  el.busy = () => st.running || !!st.asking; el.paint = paint; el.start = start; el.stop = stop; el.state = st;
  paint(); return el;
}
export { TIER_ORDER };

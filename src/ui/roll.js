// Clan roll UI: spinning reel, honest odds table, rarity reveal, and the golden Rin reveal. Used by the creator and the in-game reroll.
import { h, $, clear } from './dom.js';
import { CLANS, JUTSU } from '../core/data.js';
import { CLAN_ROLL, TIER_COLORS } from '../core/rinData.js';
import { takeRoll, odds, liveRoll } from '../core/roll.js';
import { sfx } from '../game/audio.js';
import { bus } from '../core/events.js';
import { playVexSpeech, vexSpeechAllowed, stopVexSpeech } from './vexSpeech.js';
import { inWorld } from '../core/world.js';
import { askConfirm } from './rollConfirm.js'; import { isLegendaryPlus } from '../core/autoRoll.js'; // v1.120

const tierOf = (id) => (CLAN_ROLL.find(c => c.id === id) || {}).tier || (CLANS[id] && CLANS[id].rarity) || 'Common';
export { tierOf };
export function oddsTable() {
  return h('div', { class: 'odds', id: 'rollOdds' }, h('div', { class: 'oddsH' }, 'Clan roll odds (every roll)'),
    h('table', {}, h('tbody', {}, ...odds().flatMap((o, i, arr) => [i === 0 || arr[i - 1].tier !== o.tier ? h('tr', { class: 'oddsTier' }, h('td', { colspan: 4, style: { color: TIER_COLORS[o.tier] } }, `${o.tier.toUpperCase()} · ${+arr.filter(x => x.tier === o.tier).reduce((s, x) => s + x.pct, 0).toFixed(2)}%`)) : null, h('tr', { 'data-odds': o.id }, h('td', { style: { color: CLANS[o.id].color } }, CLANS[o.id].name), h('td', { style: { color: TIER_COLORS[o.tier] } }, o.tier),
      h('td', {}, (o.pct < 1 ? +o.pct.toFixed(2) : +o.pct.toFixed(2)) + '%'), h('td', { class: 'muted' }, `1 in ${o.oneIn}`))]))));
}
export function clanCard(id) {
  const c = CLANS[id], sig = JUTSU[c.signature], tier = tierOf(id);
  return h('div', { class: 'clanInfo rollCard', style: { borderColor: TIER_COLORS[tier] } },
    h('div', {}, h('b', { style: { color: c.color, fontSize: '1.15rem' } }, c.name + (c.jp ? ' · ' + c.jp : '')), ' ', h('span', { class: 'pill', style: { background: TIER_COLORS[tier], color: '#111' } }, tier)),
    h('div', { class: 'muted' }, c.history), c.unlock ? h('div', { style: { color: '#c79bff' } }, h('b', {}, '🔒 How to get it: '), c.unlock) : null, c.abilities ? h('div', {}, h('b', {}, 'Clan powers: '), c.abilities, c.ck ? null : h('span', { class: 'muted' }, ' (full clan abilities coming in a later update)')) : null, h('div', {}, h('b', {}, 'Passive · ' + c.passive.name + ': '), c.passive.desc), h('div', {}, h('b', {}, 'Signature · ' + sig.icon + ' ' + sig.name + ': '), sig.desc));
}
// Golden flash + the Rin reveal card (full screen). Returns a promise that resolves when dismissed.
export function rinReveal() {
  sfx.rollMythic();
  const flash = h('div', { id: 'goldFlash' }); $('#ui').append(flash); setTimeout(() => flash.remove(), 1800);
  return new Promise(res => {
    const card = h('div', { id: 'rinReveal', role: 'dialog', 'aria-label': 'Rin clan revealed' },
      h('div', { class: 'rrRings' }, h('i'), h('i'), h('i'), h('b', {}, '輪')),
      h('div', { class: 'rrT' }, 'SECRET · 1 in 2000'), h('h2', {}, 'RIN CLAN'), h('div', { class: 'rrJp' }, '輪一族 · Rin Ichizoku'),
      h('p', {}, 'An ancient bloodline older than the five nations, feared by every great clan and hunted almost to extinction. Your eyes carry the dormant Rinshōgan.'),
      h('button', { class: 'btn primary', id: 'rinRevealOk', onclick: () => { sfx.ui(); card.remove(); res(); } }, 'Embrace the blood'));
    setTimeout(() => $('#ui').append(card), 350);
  });
}
// v1.109 Vex reveal (Secret, 1 in 2000): black, crimson and purple
export function vexReveal() {
  sfx.rollMythic();
  const flash = h('div', { id: 'goldFlash', style: { background: 'radial-gradient(circle, #9b30ffcc, #d0103a55 45%, transparent 75%)' } }); $('#ui').append(flash); setTimeout(() => flash.remove(), 1800);
  return new Promise(res => {
    const card = h('div', { id: 'rinReveal', class: 'vexReveal', role: 'dialog', 'aria-label': 'Vex clan revealed' },
      h('div', { class: 'rrRings' }, h('i'), h('i'), h('i'), h('b', {}, '虚')),
      h('div', { class: 'rrT' }, 'SECRET · 1 in 2000'), h('h2', {}, 'VEX CLAN'), h('div', { class: 'rrJp' }, 'The Divine Calamity'),
      h('p', {}, 'One of the most powerful bloodlines ever discovered. Your ancestors bent dimensions and wielded black, crimson and purple chakra. Only the Rin can rival you.'),
      h('button', { class: 'btn primary', id: 'rinRevealOk', onclick: () => { sfx.ui(); stopVexSpeech(); card.remove(); res(); } }, 'Claim Divine Blood'));
    setTimeout(() => { $('#ui').append(card); if (vexSpeechAllowed()) playVexSpeech({ over: true }); }, 350); // v1.117.1 Vex speaks over his reveal
  });
}
// v1.116 Celestial reveal (1 in 10,000): white and gold, light rays, orbiting orbs, starfield, a slower build-up than Rin/Vex
export function celestialReveal() {
  sfx.rollMythic(); setTimeout(() => sfx.rollMythic(), 650);
  const flash = h('div', { id: 'goldFlash', class: 'celFlash' }); $('#ui').append(flash); setTimeout(() => flash.remove(), 2600);
  bus.emit('celestialRolled');
  return new Promise(res => {
    const stars = h('div', { class: 'celStars' }); for (let i = 0; i < 46; i++) stars.append(h('i', { style: { left: (Math.random() * 100).toFixed(1) + '%', top: (Math.random() * 100).toFixed(1) + '%', animationDelay: (Math.random() * 2.4).toFixed(2) + 's' } }));
    const orbs = h('div', { class: 'celOrbs' }, h('i'), h('i'), h('i'), h('i'), h('i'), h('i'));
    const card = h('div', { id: 'rinReveal', class: 'celReveal', role: 'dialog', 'aria-label': 'Ryukami clan revealed' },
      stars, h('div', { class: 'celRays' }), orbs,
      h('div', { class: 'rrRings celRings' }, h('i'), h('i'), h('i'), h('b', {}, '龍')),
      h('div', { class: 'rrT' }, 'CELESTIAL · 1 in 10,000'), h('h2', {}, 'RYUKAMI CLAN'), h('div', { class: 'rrJp' }, '龍神一族 · Absolute Supremacy'),
      h('p', {}, 'Before the five nations, before the first chakra, the Ryukami bloodline walked between heaven and earth. Only one shinobi in ten thousand carries their light. You are now the strongest bloodline in Shinobi Legacy.'),
      h('button', { class: 'btn primary', id: 'rinRevealOk', onclick: () => { sfx.ui(); card.classList.add('out'); setTimeout(() => { card.remove(); res(); }, 380); } }, 'Ascend'));
    setTimeout(() => $('#ui').append(card), 700);
  });
}
// v1.118 clan pack reveal (Gojo: blue + red rings folding into violet; Toji: a crimson cut across black). Original CSS art, no logos.
const CK_REV = { gojo: { g: '∞', t: 'RARE', sub: 'The Limitless', p: 'Space bends around you. Blows stall before they land, and in time you will learn to pull space in, push it out, and fuse the two.', b: 'Step into the Infinite' },
  toji: { g: '天', t: 'LEGENDARY · 1 in 500', sub: 'Heavenly Restriction', p: 'Not a drop of chakra, and a body the heavens never meant to allow. Sensors cannot feel you. Barriers cannot read you. Techniques fear you.', b: 'Embrace the Restriction' } };
export function ckReveal(id) {
  const r = CK_REV[id]; const c = CLANS[id]; if (!r || !c) return Promise.resolve(); sfx.rollMythic();
  const flash = h('div', { id: 'goldFlash', class: 'ckFlash ck-' + id }); $('#ui').append(flash); setTimeout(() => flash.remove(), 1600);
  return new Promise(res => {
    const card = h('div', { id: 'rinReveal', class: 'ckReveal ck-' + id, role: 'dialog', 'aria-label': c.name + ' clan revealed' },
      h('div', { class: 'rrRings ckRings' }, h('i'), h('i'), h('i'), h('b', {}, r.g)), h('div', { class: 'ckSlash' }),
      h('div', { class: 'rrT' }, r.t), h('h2', {}, c.name.toUpperCase() + ' CLAN'), h('div', { class: 'rrJp' }, r.sub), h('p', {}, r.p),
      h('button', { class: 'btn primary', id: 'rinRevealOk', onclick: () => { sfx.ui(); card.remove(); res(); } }, r.b));
    setTimeout(() => $('#ui').append(card), 300);
  });
}
// The reel widget. opts: { spins (rerolls left), firstFree, onResult(id, info), onSpend() } ; returns { el, roll(), state }
export function rollWidget({ spins = 3, firstFree = true, onResult, onTake, canRoll, beforeRoll, label, current } = {}) {
  const st = { result: null, rolling: false, spins, first: firstFree };
  const reel = h('div', { class: 'reel' }); const win = h('div', { class: 'reelWin' }, reel, h('div', { class: 'reelMark' }));
  const result = h('div', { class: 'rollResult' }, h('p', { class: 'muted' }, 'Your clan is decided by fate. Roll to discover your bloodline.'));
  const btn = h('button', { class: 'btn primary', id: 'rollBtn', onclick: () => roll() });
  const left = h('span', { class: 'rollLeft', id: 'rollLeft' });
  const el = h('div', { class: 'rollBox', id: 'rollBox' }, win, h('div', { class: 'row rollRow' }, btn, left), result, oddsTable());
  const names = liveRoll().map(c => c.id); // owner Clans switch: clans taken off the wheel don't spin past either
  const fill = (n, endId) => { clear(reel); const items = []; for (let i = 0; i < n; i++) { const id = i === n - 4 ? endId : names[(Math.random() * names.length) | 0]; const c = CLANS[id]; const it = h('div', { class: 'reelItem', style: { color: c.color, borderColor: TIER_COLORS[tierOf(id)] } }, c.name); reel.append(it); items.push(it); } return items; };
  fill(12, names[0]); reel.style.transform = 'translateX(0px)';
  function paint() {
    btn.textContent = st.rolling ? 'Rolling…' : st.first ? (label || '🎲 Roll your clan') : `🎲 Reroll (${st.spins} left)`;
    btn.disabled = st.rolling || (!st.first && st.spins <= 0) || (canRoll && !canRoll());
    left.textContent = st.first ? `+${st.spins} free rerolls after` : st.spins > 0 ? 'Rerolls left: ' + st.spins : 'No rerolls left — earn Clan Spins by ranking up, or buy them at the shop';
  }
  async function roll() {
    if (st.rolling || st.asking || (!st.first && st.spins <= 0) || (canRoll && !canRoll())) return null;
    { const cur = current ? current() : st.result; const ct = cur && tierOf(cur); // v1.120 (Trae 7:43 AM): rolling away from a Legendary+ clan asks first; Cancel spends nothing
      if (cur && isLegendaryPlus(ct) && inWorld(CLANS[cur].world)) { st.asking = true; const ok = await askConfirm({ title: 'Are you sure you want to roll?', text: `You'll lose ${CLANS[cur].name} (${ct}).`, yes: 'Roll', no: 'Cancel' }); st.asking = false; if (!ok) return null; } }
    if (beforeRoll && !beforeRoll()) return null;
    if (!st.first) st.spins -= 1; st.first = false; st.rolling = true; paint();
    // v1.120.2: onTake saves the result before the reel spins (a refresh mid-spin can't buy a free reroll)
    const r = takeRoll(); if (onTake) try { onTake(r.id, st); } catch (e) {} const N = 46; const items = fill(N, r.id); const iw = 132; const winW = win.clientWidth || 520;
    const end = (N - 4) * iw - (winW / 2 - iw / 2) + (Math.random() * 40 - 20); const dur = 2400; const t0 = performance.now(); let lastI = -1;
    await new Promise(done => {
      const step = (now) => { const k = Math.min(1, (now - t0) / dur); const e = 1 - Math.pow(1 - k, 3.4); const x = end * e; reel.style.transform = `translateX(${-x}px)`;
        const idx = Math.floor((x + winW / 2) / iw); if (idx !== lastI) { lastI = idx; sfx.rollTick(); }
        if (k < 1) requestAnimationFrame(step); else done(); };
      requestAnimationFrame(step);
    });
    items[N - 4].classList.add('hit'); const tier = tierOf(r.id); sfx.rollReveal(tier);
    clear(result).append(h('div', { class: 'rollTier', style: { color: TIER_COLORS[tier] } }, tier === 'Celestial' ? '✧ CELESTIAL ✧' : tier === 'Secret' ? '✦ SECRET ✦' : tier === 'Mythical' ? '✦ MYTHICAL ✦' : tier === 'Legendary' ? '★ LEGENDARY ★' : tier.toUpperCase()), clanCard(r.id));
    win.classList.remove('flashT'); void win.offsetWidth; win.style.setProperty('--tc', TIER_COLORS[tier]); win.classList.add('flashT');
    st.result = r.id; if (r.id === 'rin') await rinReveal(); else if (r.id === 'vex') await vexReveal(); else if (r.id === 'celestial') await celestialReveal(); else if (CK_REV[r.id]) await ckReveal(r.id); else if (tier === 'Mythical' || tier === 'Legendary') { const f = h('div', { id: 'goldFlash', style: { background: `radial-gradient(circle, ${TIER_COLORS[tier]}cc, transparent 70%)` } }); $('#ui').append(f); setTimeout(() => f.remove(), 1400); }
    st.rolling = false; paint(); if (onResult) onResult(r.id, r); return r.id;
  }
  paint();
  return { el, roll, state: st, paint };
}

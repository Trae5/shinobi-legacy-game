// v1.120 Element Roll view (Trae, Nov 11 7:41 AM: "a roll system for elements" + "can get 2 elements") and the clan Auto Roll hookup.
import { h, $, clear } from './dom.js';
import { CLANS, ELEMENTS } from '../core/data.js';
import { CLAN_ROLL, TIER_COLORS } from '../core/rinData.js';
import { CK_LIVE } from '../core/ckData.js';
import { takeRoll, liveRoll } from '../core/roll.js';
import * as S from '../core/state.js';
import * as ER from '../core/elementRoll.js';
import { TIER_ORDER, isLegendaryPlus } from '../core/autoRoll.js';
import { modal } from './screens.js';
import { sfx } from '../game/audio.js';
import { bus } from '../core/events.js';
import { inWorld } from '../core/world.js';
import { tierOf, rinReveal, vexReveal, celestialReveal, ckReveal } from './roll.js';
import { makeReel, rollTabs, autoPanel } from './autoRollUi.js';
import { askConfirm } from './rollConfirm.js';

const autoSet = (p, k) => { p.autoRoll = (p.autoRoll && typeof p.autoRoll === 'object') ? p.autoRoll : {}; return p.autoRoll[k] = p.autoRoll[k] || {}; };
const save = (app) => { try { app.autosave ? app.autosave() : app.saveNow(false); } catch (e) {} };

// ---------------- clan Auto Roll (inside Menu → Clan → Reroll clan) ----------------
const clanLive = (id) => !!CLANS[id] && !(CLANS[id].ck && !CK_LIVE[id]); // clans switched off (Gojo, Toji until their drop) never roll
const clanInfo = (id) => ({ name: (CLANS[id] || {}).name || id, color: (CLANS[id] || {}).color || '#fff', tier: tierOf(id) });
export async function revealClan(id) {
  const t = tierOf(id); if (id === 'rin') return rinReveal(); if (id === 'vex') return vexReveal(); if (id === 'celestial') return celestialReveal();
  await ckReveal(id); if (t === 'Mythical' || t === 'Legendary') { const f = h('div', { id: 'goldFlash', style: { background: `radial-gradient(circle, ${TIER_COLORS[t]}cc, transparent 70%)` } }); $('#ui').append(f); setTimeout(() => f.remove(), 1400); }
}
export function clanAutoPanel(app, onChange) {
  const p = app.profile; const ids = liveRoll().map(c => c.id).filter(clanLive);
  return autoPanel({ key: 'arClan', noun: 'clan', spinName: 'Clan Spin', howToGet: 'Earn one each rank-up or buy them from Old Man Tetsu.', ids, info: clanInfo,
    tiers: TIER_ORDER.filter(t => CLAN_ROLL.some(c => c.tier === t)), settings: autoSet(p, 'clan'), save: () => save(app),
    have: () => S.invCount(p, 'clanspin'), spend: () => S.removeItem(p, 'clanspin', 1) !== false,
    roll: () => { for (let k = 0; k < 20; k++) { const r = takeRoll(); if (clanLive(r.id)) return r.id; } return 'kaze'; },
    current: () => p.clan,
    apply: async (id) => { S.changeClan(p, id); try { app.game.player.refreshStats(false); } catch (e) {} try { app.saveNow(false); } catch (e) {} await revealClan(id); },
    onChange: () => { save(app); onChange && onChange(); } });
}

// ---------------- Element Roll ----------------
const elInfo = (id) => ({ name: ELEMENTS[id].name, short: ER.EL_ICON[id] + ' ' + ELEMENTS[id].name.replace(' Release', ''), color: ELEMENTS[id].color, tier: ER.elTier(id) });
const elLabel = (id) => id ? `${ER.EL_ICON[id]} ${ELEMENTS[id].name}` : 'empty';
const bonusTxt = (id) => `+${Math.round(ER.AFF_DMG[ER.elTier(id)] * 100)}% damage on ${ELEMENTS[id].name} jutsu · 1.5× ${ELEMENTS[id].name.replace(' Release', '')} mastery xp`;
const spins = (p) => S.invCount(p, 'elementspin');
function elReveal(id) {
  const t = ER.elTier(id); if (t === 'Common') return; const c = ELEMENTS[id].color;
  const f = h('div', { id: 'goldFlash', class: 'elFlash', style: { background: `radial-gradient(circle, ${c}dd, ${TIER_COLORS[t]}55 45%, transparent 75%)` } }); $('#ui').append(f); setTimeout(() => f.remove(), t === 'Legendary' ? 1800 : 1100);
}
function oddsBox(p, slot) {
  const ex = [p.elements[1 - slot]].filter(Boolean);
  return h('div', { class: 'odds', id: 'elOdds' }, h('div', { class: 'oddsH' }, `Element odds (slot ${slot + 1}${ex.length ? `, without ${ELEMENTS[ex[0]].name}` : ''})`),
    h('table', {}, h('tbody', {}, ...ER.elOdds(ex).map(o => h('tr', { 'data-elodds': o.id }, h('td', { style: { color: ELEMENTS[o.id].color } }, ER.EL_ICON[o.id] + ' ' + ELEMENTS[o.id].name), h('td', { style: { color: TIER_COLORS[o.tier] } }, o.tier), h('td', {}, +o.pct.toFixed(2) + '%'), h('td', { class: 'muted' }, `1 in ${o.oneIn}`))))));
}
// v1.120.1 (Trae, Nov 11 9:39 AM: spin from the main menu): the element roll body is shared by this modal and the menu Spin panel (menuSpin.js)
export function elementRollBody(app, refresh, slot = 0) {
  const p = app.profile; ER.ensureElements(p); let cur = slot; let auto = null;
  const body = h('div', { class: 'elRollBody' }); const g = app.game;
  const draw = (tab = 'manual') => {
    clear(body); if (auto && auto.busy && auto.busy()) return;
    const mkSlot = (i) => { const id = p.elements[i]; const t = id ? ER.elTier(id) : null;
      return h('button', { class: 'elSlot' + (i === cur ? ' on' : ''), role: 'radio', 'aria-checked': String(i === cur), 'data-elslot': String(i), style: { borderColor: id ? TIER_COLORS[t] : '' }, onclick: () => { if (auto && auto.busy()) return; sfx.ui(); cur = i; draw(tab); } },
        h('div', { class: 'elSlotN' }, `Element ${i + 1}`), h('div', { class: 'elSlotV', style: { color: id ? ELEMENTS[id].color : '' } }, id ? elLabel(id) : '— not rolled —'),
        h('div', { class: 'elSlotT', style: { color: id ? TIER_COLORS[t] : '' } }, id ? `${t} · +${Math.round(ER.AFF_DMG[t] * 100)}% dmg` : 'first roll is free')); };
    const slots = h('div', { class: 'elSlots', role: 'radiogroup', 'aria-label': 'Element slot' }, mkSlot(0), mkSlot(1));
    const paintSlots = () => { clear(slots).append(mkSlot(0), mkSlot(1)); };
    const left = h('p', { class: 'muted', id: 'elSpins' }, `🌀 Element Spins: ${spins(p)}`);
    // manual
    const reel = makeReel(ER.EL_ROLL.map(e => e.id), elInfo, p.elements[cur] || 'fire'); const res = h('div', { class: 'rollResult', id: 'elResult' });
    const free = () => ER.slotFree(p, cur);
    const btn = h('button', { class: 'btn primary', id: 'elRollBtn', disabled: !free() && spins(p) <= 0, onclick: () => roll() }, free() ? `🌀 Free roll for element ${cur + 1}` : `🌀 Use 1 Element Spin · roll element ${cur + 1}`);
    let busy = false;
    async function roll() {
      if (busy) return; const had = p.elements[cur];
      if (!free() && spins(p) <= 0) return;
      if (had && isLegendaryPlus(ER.elTier(had))) { busy = true; const ok = await askConfirm({ title: 'Are you sure you want to roll?', text: `You'll lose ${ELEMENTS[had].name} (${ER.elTier(had)}).`, yes: 'Roll', no: 'Cancel' }); busy = false; if (!ok) return; }
      busy = true; btn.disabled = true; btn.textContent = 'Rolling…';
      if (!free()) S.removeItem(p, 'elementspin', 1); const ex = [p.elements[1 - cur]].filter(Boolean); const id = ER.rollElement(Math.random, ex);
      await reel.spin(id, 2200); ER.setElement(p, cur, id); try { g.player.refreshStats(false); } catch (e) {} try { app.saveNow(false); } catch (e) {}
      const t = ER.elTier(id); try { sfx.rollReveal(t); } catch (e) {} elReveal(id); bus.emit('elementRolled', { slot: cur, el: id });
      busy = false; draw('manual');
      const r2 = $('#elResult'); if (r2) r2.append(h('div', { class: 'rollTier', style: { color: TIER_COLORS[t] } }, t === 'Legendary' ? '★ LEGENDARY ★' : t.toUpperCase()), h('div', { class: 'clanInfo rollCard', 'data-elgot': id, style: { borderColor: TIER_COLORS[t] } }, h('b', { style: { color: ELEMENTS[id].color, fontSize: '1.15rem' } }, elLabel(id)), h('div', {}, bonusTxt(id)), had && had !== id ? h('div', { class: 'muted' }, `Replaced ${ELEMENTS[had].name}.`) : had === id ? h('div', { class: 'muted' }, 'Same element again.') : null));
      if (refresh) try { refresh(); } catch (e) {}
    }
    const manual = h('div', { class: 'rollBox' }, reel.el, h('div', { class: 'row rollRow' }, btn), res, oddsBox(p, cur));
    auto = autoPanel({ key: 'arEl', noun: 'element', spinName: 'Element Spin', howToGet: 'Earn one each rank-up or buy them from Old Man Tetsu.', ids: ER.EL_ROLL.map(e => e.id), info: elInfo,
      tiers: ['Common', 'Rare', 'Legendary'], settings: autoSet(p, 'el'), save: () => save(app), excluded: () => [p.elements[1 - cur]].filter(Boolean),
      have: () => (free() ? 1 : 0) + spins(p), spend: () => (free() ? true : S.removeItem(p, 'elementspin', 1) !== false),
      // an empty slot takes its first (free) result straight away, then auto keeps rolling for a hit
      roll: () => { const id = ER.rollElement(Math.random, [p.elements[1 - cur]].filter(Boolean)); if (!p.elements[cur]) ER.setElement(p, cur, id); return id; }, current: () => p.elements[cur],
      apply: async (id) => { ER.setElement(p, cur, id); try { g.player.refreshStats(false); } catch (e) {} try { app.saveNow(false); } catch (e) {} elReveal(id); bus.emit('elementRolled', { slot: cur, el: id }); },
      onChange: () => { paintSlots(); const l = $('#elSpins'); if (l) l.textContent = `🌀 Element Spins: ${spins(p)}`; save(app); if (refresh) try { refresh(); } catch (e) {} } });
    body.append(h('p', { class: 'muted' }, 'You carry two chakra natures. Jutsu of an element you hold hit harder and train its mastery 1.5× faster. The two must be different.'), slots, left, rollTabs(manual, auto, tab));
  };
  draw();
  return { body, draw, busy: () => !!(auto && auto.busy && auto.busy()), stop: () => { if (auto && auto.stop && auto.busy()) auto.stop(); } };
}
export function openElementRoll(app, refresh, slot = 0) {
  const r = elementRollBody(app, refresh, slot);
  const m = modal('elRollModal', 'Element Roll', r.body, { onClose: () => { r.stop(); if (refresh) try { refresh(); } catch (e) {} } });
  return { modal: m, draw: r.draw };
}
// Elements tab header: your two natures + roll button
export function natureHeader(app, refresh) {
  const p = app.profile; ER.ensureElements(p);
  return h('div', { class: 'achSec elNat', id: 'elNat' }, h('div', { class: 'jmTop' }, h('h3', { style: { margin: 0 } }, '🌀 Your chakra natures'), h('span', { class: 'pill' }, `🌀 ×${spins(p)}`)),
    h('div', { class: 'elSlots' }, ...[0, 1].map(i => { const id = p.elements[i]; const t = id && ER.elTier(id);
      return h('div', { class: 'elSlot', 'data-elnat': String(i), style: { borderColor: id ? TIER_COLORS[t] : '' } }, h('div', { class: 'elSlotN' }, `Element ${i + 1}`), h('div', { class: 'elSlotV', style: { color: id ? ELEMENTS[id].color : '' } }, id ? elLabel(id) : '— not rolled —'), h('div', { class: 'elSlotT', style: { color: id ? TIER_COLORS[t] : '' } }, id ? `${t} · +${Math.round((ER.affDmgMul(p, id) - 1) * 100)}% dmg${ER.clanAff(p, id) ? ' · 🔥 clan affinity: −15% chakra, 1.5× xp' : ''}` : 'first roll is free')); })),
    h('div', { class: 'row' }, h('button', { class: 'btn small primary', id: 'btnElRoll', onclick: () => openElementRoll(app, refresh, p.elements[0] ? (p.elements[1] ? 0 : 1) : 0) }, '🌀 Element Roll')));
}
// Clan tab tile (next to the Clan Spin Scrolls)
export function elementTile(app, refresh) {
  const p = app.profile; ER.ensureElements(p);
  return h('div', { class: 'tile', style: { marginTop: '.6rem' } }, h('div', { class: 't' }, '🌀 Element Spin Scrolls · ', h('span', { class: 'pill' }, '×' + spins(p))),
    h('div', { class: 'd' }, `Your natures: ${p.elements.map(e => e ? elLabel(e) : '—').join(' + ')}. Roll each of your two element slots. You earn one scroll every rank-up; Old Man Tetsu sells them for ${ER.ELEMENT_SPIN_PRICE} ryo.`),
    h('div', { class: 'row' }, h('button', { class: 'btn small primary', id: 'btnElRoll2', onclick: () => openElementRoll(app, refresh) }, 'Element Roll')));
}
export const hudElements = (p) => (p && Array.isArray(p.elements) ? p.elements.filter(Boolean) : []);
export function hudChip(p) { const els = hudElements(p); if (!els.length) return null; return h('span', { class: 'elc', 'data-hudel': els.join(',') }, ...els.map(e => h('i', { style: { color: ELEMENTS[e].color }, title: ELEMENTS[e].name }, ER.EL_ICON[e]))); }
export function natureText(p) { const els = hudElements(p); return els.length ? els.map(e => h('span', { style: { color: ELEMENTS[e].color } }, `${ER.EL_ICON[e]} ${ELEMENTS[e].name.replace(' Release', '')} (${ER.elTier(e)})`)).flatMap((x, i) => i ? [' + ', x] : [x]) : ['none yet']; }
let inited = false;
export function initElementRoll(app) {
  if (inited) return; inited = true;
  // v1.120.25t: never in another world (Bleach) — world isolation. v1.120.24k (Trae 7:57 PM: "force them to spin their element"): no element = the Element Roll opens and keeps reopening until one is rolled
  const force = () => { const p = app.profile; if (p && !p.godmode && inWorld() && !ER.heldElements(p).length && !$('#elRollModal.show')) { openElementRoll(app, () => setTimeout(force, 400)); bus.emit('toast', { text: '🌀 Spin your element to start', kind: 'loot' }); } };
  bus.on('playerReady', () => setTimeout(force, 2500));
  bus.on('elementRolled', (e) => ER.clanAff(app.profile, e.el) && bus.emit('toast', { text: `🔥 ${CLANS[app.profile.clan].name} affinity: ${ELEMENTS[e.el].name} boosted`, kind: 'loot' })); // v1.120.24k
  bus.on('rankup', () => { const p = app.profile; if (!p) return; S.addItem(p, 'elementspin', 1); setTimeout(() => bus.emit('toast', { text: 'Rank-up reward: 1 Element Spin Scroll (Menu → Bloodline → Elements)', kind: 'loot' }), 5200); });
}

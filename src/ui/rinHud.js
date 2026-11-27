// Rin HUD: Rin / clan technique bar (Shift+1-4 / touch buttons; v1.120.7 every clan has one), Divine Origin button, records (lore) reader, awakening banners, clan-spin rewards.
import { h, $, clear, keyName } from './dom.js';
import { JUTSU, CLANS } from '../core/data.js';
import { barSource, cbarWhy } from '../core/clanBar.js';
import { RIN_RECORDS, RIN_EYE } from '../core/rinData.js';
import * as S from '../core/state.js';
import { bus } from '../core/events.js';
import { sfx } from '../game/audio.js';
import { modal } from './screens.js';

export function createRinHud(app) {
  const slots = [];
  const bar = h('div', { class: 'rinbar', id: 'rinBar', 'aria-label': 'Rin techniques' });
  for (let i = 0; i < 4; i++) {
    const cd = h('div', { class: 'cd' }); const b = h('button', { class: 'jslot rin', draggable: 'false', 'data-rin': i + 1, 'aria-label': 'Rin technique ' + (i + 1) }, h('span', { class: 'k' }), h('span', { class: 'ic' }), h('span', { class: 'c' }), cd);
    b.addEventListener('pointerdown', e => { e.preventDefault(); app.input.tap('rin' + (i + 1)); }); slots.push({ b, cd }); bar.append(b);
  }
  const orb = h('button', { class: 'jslot rin origin', id: 'rinOrigin', 'aria-label': 'Divine Origin' }, h('span', { class: 'k' }), h('span', { class: 'ic' }, '神'), h('span', { class: 'c' }), h('div', { class: 'cd' }));
  orb.addEventListener('pointerdown', e => { e.preventDefault(); app.input.tap('origin'); }); bar.append(orb);
  const vign = h('div', { id: 'originFx' });
  $('#ui').append(vign, bar);
  let key = '';
  function update() {
    const g = app.game, pl = g.player; if (!pl || !app.playing || !g.rin || app.realmOpen) { bar.style.display = 'none'; vign.style.opacity = 0; return; }
    const p = pl.profile; const rs = g.rin.status(); const ckb = g.ck && g.ck.bar(); // v1.118 a pack clan's own technique bar
    const rinOn = rs.blood || p.rin.slots.some(Boolean); const cs = g.cel && g.cel.is() ? g.cel.status() : null; const celOn = !!(cs && cs.canGod && !rs.canOrigin); // v1.116: the same 神 button ascends the Ryukami
    const src = barSource(p, ckb, rinOn), gen = !!(src && src.kind === 'clan'), slotIds = src ? src.ids : p.rin.slots; // v1.120.7 every other clan: its own 4 bar arts
    const show = rinOn || celOn || !!ckb || gen; bar.style.display = show ? 'flex' : 'none'; bar.classList.toggle('ckBar', !!ckb); bar.classList.toggle('genBar', gen); bar.dataset.ck = ckb || gen ? p.clan : ''; bar.classList.toggle('touch', app.isTouch); bar.classList.toggle('celOnly', celOn && !rinOn && !gen); orb.classList.toggle('cel', celOn);
    if (gen) bar.style.setProperty('--cb', (CLANS[p.clan] || {}).color || '#ff2a4a');
    vign.style.opacity = rs.origin > 0 ? '1' : '0';
    if (!show) return; const k = app.settings.keys;
    const ckOrb = ckb ? (g.ck.rt && g.ck.rt.orbInfo ? g.ck.rt.orbInfo() : null) : null;
    const why = gen ? slotIds.map(id => cbarWhy(p, id)) : null; const sk = JSON.stringify([slotIds, rs.stage, rs.canOrigin, celOn, app.isTouch, k.rin1, k.rin2, k.rin3, k.rin4, k.origin, ckOrb && ckOrb.key, why]);
    if (sk !== key) { key = sk;
      slots.forEach((s, i) => { const id = slotIds[i], j = id && JUTSU[id]; s.b.querySelector('.k').textContent = app.isTouch ? '' : keyName(k['rin' + (i + 1)]); s.b.querySelector('.ic').textContent = j ? j.icon : '·'; s.b.title = j ? j.name + (why && why[i] ? ` (🔒 ${why[i].replace(j.name + ' ', '')})` : gen ? ` · ${keyName(k['rin' + (i + 1)])}` : '') : 'Empty — assign in Menu → Rin'; s.b.classList.toggle('empty', !j); s.b.classList.toggle('locked', !!j && (gen ? !!why[i] : j.rinStage > rs.stage)); s.b.setAttribute('aria-label', j ? j.name : 'Rin technique ' + (i + 1)); });
      if (ckb) { orb.style.display = ckOrb ? '' : 'none'; if (ckOrb) { orb.querySelector('.k').textContent = app.isTouch ? '' : keyName(k.origin); orb.querySelector('.ic').textContent = ckOrb.icon; orb.title = ckOrb.title; orb.setAttribute('aria-label', ckOrb.title); orb.classList.toggle('locked', !!ckOrb.locked); } }
      else { orb.style.display = gen && !celOn && !rinOn ? 'none' : ''; orb.querySelector('.ic').textContent = '神'; orb.setAttribute('aria-label', 'Divine Origin'); }
      if (!ckb) orb.querySelector('.k').textContent = app.isTouch ? '' : keyName(k.origin); if (!ckb) orb.classList.toggle('locked', !rs.canOrigin && !celOn); if (!ckb) orb.title = celOn ? 'God of the Celestial Realm' : rs.canOrigin ? 'Divine Origin' : 'Divine Origin (locked)';
    }
    slots.forEach((s, i) => { const id = slotIds[i]; if (!id || !JUTSU[id]) { s.cd.style.height = '0%'; s.b.querySelector('.c').textContent = ''; return; } const js = S.jutsuStat(p, id); const cd = pl.cool[id] || 0;
      s.cd.style.height = `${js.cooldown ? Math.min(1, cd / js.cooldown) * 100 : 0}%`; s.cd.textContent = cd > 0 ? Math.ceil(cd) : ''; s.b.querySelector('.c').textContent = js.cost; s.b.classList.toggle('low', (JUTSU[id].stam ? pl.stamina : pl.chakra) < js.cost); if (ckb) s.b.classList.toggle('locked', !!(g.ck.rt && g.ck.rt.lockedWhy && g.ck.rt.lockedWhy(id))); });
    if (ckb) { const oc = orb.querySelector('.cd'); oc.style.height = '0%'; oc.textContent = ''; orb.classList.toggle('on', !!(ckOrb && ckOrb.on)); orb.querySelector('.c').textContent = ckOrb && ckOrb.sub || ''; return; }
    const oc = orb.querySelector('.cd'); if (celOn) { orb.classList.toggle('on', cs.god > 0); oc.style.height = cs.god > 0 ? '0%' : `${cs.godCd > 0 ? cs.godCd / 75 * 100 : 0}%`; oc.textContent = cs.god > 0 ? '' : cs.godCd > 0 ? Math.ceil(cs.godCd) : ''; orb.querySelector('.c').textContent = cs.god > 0 ? Math.ceil(cs.god) + 's' : ''; return; }
    orb.classList.toggle('on', rs.origin > 0);
    if (rs.origin > 0) { oc.style.height = '0%'; orb.querySelector('.c').textContent = Math.ceil(rs.origin) + 's'; }
    else { oc.style.height = `${rs.originCd > 0 ? rs.originCd / g.rin.origin().cooldown * 100 : 0}%`; oc.textContent = rs.originCd > 0 ? Math.ceil(rs.originCd) : ''; orb.querySelector('.c').textContent = ''; }
  }
  // records reader
  bus.on('rinLore', ({ rec, fresh }) => { openRecord(app, rec, fresh); });
  bus.on('rinReward', ({ id, reward }) => {
    if (!app.playing) return; const p = app.profile;
    setTimeout(() => {
      if (reward.stage) { sfx.rinAwaken(); const n = RIN_EYE.rinshogan.stageNames[reward.stage - 1]; banner(`Rinshōgan · ${n}`, reward.stage === 1 ? 'Your eyes burn crimson. The Cycle is awake.' : reward.stage === 4 ? 'Crimson and dusk-violet. Divine Origin is yours (T).' : 'Your eyes evolve.'); if (app.game.player) app.game.player.refreshStats(false); }
      for (const j of reward.jutsu || []) bus.emit('toast', { text: `Learned ${JUTSU[j].icon} ${JUTSU[j].name}${p.rin.slots.includes(j) ? ` · Rin slot ${p.rin.slots.indexOf(j) + 1}` : ' · assign it in Menu → Rin'}`, kind: 'good' });
      if (reward.heritage) bus.emit('toast', { text: 'Heritage discovered: you are of the Rin Clan (輪一族)', kind: 'good' });
      app.autosave();
    }, 1600);
  });
  bus.on('rankup', () => { const p = app.profile; if (!p) return; S.addItem(p, 'clanspin', 1); setTimeout(() => bus.emit('toast', { text: 'Rank-up reward: 1 Clan Spin Scroll (reroll your clan in Menu → Clan)', kind: 'loot' }), 3600); });
  bus.on('rinOrigin', ({ on }) => { if (on) banner('DIVINE ORIGIN', '神源 · the first chakra, before it was divided', 2200); });
  function banner(b1, b2, ms = 3200) { const el = h('div', { class: 'rinBanner' }, h('div', { class: 'b1' }, b1), h('div', { class: 'b2' }, b2)); $('#ui').append(el); setTimeout(() => el.remove(), ms); }
  return { update };
}

export function openRecord(app, rec, fresh) {
  app.input.enabled = false; app.input.releaseLock(); app.menuOpen = true;
  const p = app.profile; const n = p.rin.records.length;
  const body = h('div', { class: 'rinRecord' }, h('div', { class: 'rrGlyph' }, '輪'), h('h3', {}, rec.title), h('p', {}, rec.text),
    h('p', { class: 'muted' }, `${fresh ? 'New record. ' : ''}Records read: ${n} / ${RIN_RECORDS.length}. All of them are kept in Menu → Rin → Ancient records.`));
  modal('rinRecordModal', 'Ancient Rin Record', body, { onClose: () => { app.menuOpen = false; app.input.enabled = true; } });
}

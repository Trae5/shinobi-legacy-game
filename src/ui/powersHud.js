// HUD for powers: dojutsu badges, jinchuriki sync meter, Sage / Gates timers, beast-form badge, god-mode badge, activation buttons, slow-mo vignette.
// v4: desktop keeps the button row under the bars; on touch the modes live in a compact column on the right (Cloak · ▲ · ✦ · Sage · ⋯)
// and the ⋯ button opens the Transformations panel (every form, with its lock reason greyed when you can't use it yet).
import { h, $, clear, keyName } from './dom.js';
import { GATE_NAMES } from '../game/powers.js';
import { FORMS } from '../core/data.js';

export function createPowersHud(app) {
  const badges = h('div', { class: 'pwBadges' });
  const sync = h('div', { class: 'pwSync', style: { display: 'none' } }, h('span', { class: 'lab' }), h('div', { class: 'bar sync' }, h('i'), h('span')));
  const touch = app.isTouch;
  const bind = (b, a) => { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); app.input.tap(a); }); const up = () => b.classList.remove('down'); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('click', e => e.preventDefault()); return b; };
  const mk = (id, label, a) => bind(h('button', { class: 'pwBtn', id, 'aria-label': label, draggable: 'false' }), a);
  const bBeast = mk('pwBeast', 'Beast cloak', 'beast');
  const bUp = mk('pwUp', 'Next tail / next form', 'formUp');
  const bDown = mk('pwDown', 'Step back', 'formDown');
  const bSkill = mk('pwSkill', 'Form ability', 'formSkill');
  const bBaryon = mk('pwBaryon', 'Baryon Mode', 'baryon');
  const bSage = mk('pwSage', 'Sage Mode', 'sage');
  const bGates = mk('pwGates', 'Eight Gates', 'gates');
  const bRealm = mk('pwRealm', 'Inner Realm', 'realm');
  const bFull = mk('pwFull', 'Full tailed beast', 'fullbeast'); // v1.116
  const bMore = h('button', { class: 'pwBtn more', id: 'pwMore', 'aria-label': 'Transformations', draggable: 'false' }, '⚡ Transform');
  // transformations panel (touch + desktop): every form with its state
  const panel = h('div', { id: 'modesPanel', class: 'modesPanel', role: 'dialog', 'aria-label': 'Transformations' });
  const closeP = () => { panel.classList.remove('show'); bMore.classList.remove('on'); };
  bMore.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const on = !panel.classList.contains('show'); panel.classList.toggle('show', on); bMore.classList.toggle('on', on); pkey = ''; });
  bMore.addEventListener('click', e => e.preventDefault());
  const btns = h('div', { class: 'pwBtns' + (touch ? ' touch' : ''), id: 'pwBtns' }, bBeast, bUp, bDown, bSkill, bBaryon, bFull, bSage, bGates, bRealm, bMore);
  const el = h('div', { id: 'powersHud' }, badges, sync);
  const vignette = h('div', { id: 'slowmo' }); const formFx = h('div', { id: 'formFx' });
  $('#ui').append(vignette, formFx, panel); ($('.hudTL') || $('#ui')).append(el);
  if (touch) $('#ui').append(btns); else el.append(btns);
  let key = '', pkey = '';
  const lbl = (b, text, k) => { b.textContent = text + (touch || !k ? '' : ` (${keyName(k)})`); };
  function renderPanel(s) {
    const fs = app.game.fb ? app.game.fb.status() : { on: 0, cd: 0, can: false }; // v1.116
    const su = app.game.sus; const ss = su && su.can() ? { on: su.stage(), cd: Math.ceil(su.cd), step: su.stepCd > 0 } : null;
    const pk = JSON.stringify([ss, s.form, s.tails, s.maxTails, s.locks, s.sageT > 0, s.gate, Math.ceil(s.formT), Math.ceil(fs.on), Math.ceil(fs.cd), fs.can, Math.ceil(fs.fz || 0), Math.ceil(fs.fzCd || 0)]); if (pk === pkey) return; pkey = pk;
    const row = (label, sub, a, lock, on) => { const b = h('button', { class: 'mBtn' + (lock ? ' locked' : '') + (on ? ' on' : ''), 'data-mode': a, 'aria-disabled': lock ? 'true' : 'false' }, h('b', {}, label), h('small', {}, lock || sub));
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (lock) return; app.input.tap(a); if (!['formUp', 'formDown', 'susanoo'].includes(a)) setTimeout(closeP, 60); }); b.addEventListener('click', e => e.preventDefault()); return b; };
    const tailsTxt = s.form === 'v1' ? `${s.tails}/7 · max ${s.maxTails} now` : `max ${s.maxTails} tails now`;
    clear(panel).append(h('div', { class: 'mHead' }, h('span', {}, 'Transformations'), h('button', { class: 'mX', 'aria-label': 'Close', onclick: closeP }, '✕')),
      h('div', { class: 'mGrid' },
        s.beast ? row(s.cloak ? 'Release' : 'Cloak', s.cloak ? s.formName : '1 tail · V1', 'beast', null, s.cloak) : null,
        s.beast ? row('▲ Next', s.form === 'v1' && s.tails < s.maxTails ? `${s.tails + 1} tails` : tailsTxt, 'formUp', null, false) : null,
        s.beast ? row('▼ Back', s.cloak ? 'step down' : '—', 'formDown', s.cloak ? null : 'Not in a form', false) : null,
        ...['kcm1', 'kcm2', 'sagekcm', 'so6p', 'baryon'].map(k => s.beast ? row(FORMS[k].short, s.form === k ? (FORMS[k].dur ? Math.ceil(s.formT) + 's left' : 'active') : `Lv ${FORMS[k].lvl}${FORMS[k].need.includes('unsealed') ? ' · unsealed' : ' · trust 100'}`, k, s.locks[k], s.form === k) : null),
        s.form ? row('✦ ' + s.skill, s.skillCd > 0 ? Math.ceil(s.skillCd) + 's' : 'ability', 'formSkill', null, false) : null,
        s.sage ? row('Sage', s.sageT > 0 ? Math.ceil(s.sageT) + 's' : s.sageCd > 0 ? 'recharging' : 'nature chakra', 'sage', null, s.sageT > 0) : null,
        s.gates ? row(s.gate >= 8 ? 'Close gates' : `Gate ${s.gate + 1}`, s.gate ? GATE_NAMES[s.gate].replace('Gate of ', '') : 'Eight Gates', 'gates', null, s.gate > 0) : null,
        // v1.117.7 full beast lives here like Susanoo: tap = become the full-size beast, ✕ Return ends it (the full-beast key still works)
        s.beast ? row(fs.on > 0 ? '🐉 Full Beast · ' + Math.ceil(fs.on) + 's' : '🐉 Full Beast', fs.on > 0 ? 'tap to return' : fs.cd > 0 ? 'recovering ' + Math.ceil(fs.cd) + 's' : 'full-size beast', 'fullbeast', fs.can ? (fs.on <= 0 && fs.cd > 0 ? 'Recovering ' + Math.ceil(fs.cd) + 's' : null) : 'Unlocks at beast sync Lv 8', fs.on > 0) : null,
        s.beast && fs.on > 0 ? row('✕ Return', 'human form', 'fullbeast', null, false) : null,
        s.beast ? row('Inner Realm', s.unsealed ? 'fox is free' : `trust ${s.trust}`, 'realm', null, false) : null,
        // v1.117.x Susanoo lives here (Trae 5:40 PM): tap = summon, tap again = next stage, Dismiss ends it. P still works on desktop
        // v1.118.5 in Full Beast form the Susanoo row becomes Susanoo Fusion (Nine-Tails only; other beasts get the toast)
        s.beast && fs.on > 0 && (ss || fs.fzOk) ? row(fs.fz > 0 ? '🦊🛡 Fused · ' + Math.ceil(fs.fz) + 's' : '🦊🛡 Susanoo Fusion', fs.fz > 0 ? 'tap to unfuse' : fs.fzCd > 0 ? 'recharging ' + Math.ceil(fs.fzCd) + 's' : fs.fzNine ? 'armor the beast' : 'Nine-Tails only', 'susanoo', fs.fz <= 0 && fs.fzCd > 0 ? 'Recharging ' + Math.ceil(fs.fzCd) + 's' : null, fs.fz > 0) : null,
        s.beast && fs.fz > 0 ? row('✕ Unfuse', 'back to Full Beast', 'susanooOff', null, false) : null,
        ss && !(s.beast && fs.on > 0) ? row(!ss.on ? '🛡 Susanoo' : ss.on >= 4 ? '🛡 Susanoo · Full' : `🛡 Susanoo ▲ ${ss.on + 1}`, !ss.on ? (ss.cd > 0 ? 'recharging ' + ss.cd + 's' : 'Eternal Mangekyo') : ss.on >= 4 ? 'full warrior' : ['', 'next: arms', 'next: armor + blade', 'next: full body'][ss.on], 'susanoo', !ss.on && ss.cd > 0 ? 'Recharging ' + ss.cd + 's' : ss.on >= 4 ? 'At full power' : null, ss.on > 0) : null,
        ss && ss.on && !(fs.on > 0) ? row('✕ Dismiss', 'Susanoo stage ' + ss.on, 'susanooOff', null, false) : null),
      ...(!s.beast && !s.sage && !s.gates && !ss ? [h('p', { class: 'muted' }, 'No transformations yet.')] : []));
  }
  function update() {
    const g = app.game; const pw = g.powers; if (!g.player || !app.playing || app.realmOpen) { el.style.display = 'none'; btns.style.display = 'none'; closeP(); vignette.style.opacity = 0; formFx.className = ''; return; }
    const s = pw.status(); const k = app.settings.keys; const fs = g.fb ? g.fb.status() : { on: 0, cd: 0, can: false, bomb: 0 };
    const anything = (g.sus && g.sus.can()) || s.eyes.length || s.beast || s.sage || s.gates || s.god || s.origin > 0;
    el.style.display = anything ? 'flex' : 'none'; const susC = !!(g.sus && g.sus.can()); btns.style.display = (s.beast || s.sage || s.gates || susC) ? 'flex' : 'none'; // v1.116 full beast rides the beast buttons
    const bk = JSON.stringify([s.eyes, s.god, s.beast, s.cloak, s.form, s.tails, s.maxTails, s.origin > 0, s.trust >= 60, s.sageT > 0, Math.ceil(s.sageT), Math.ceil(s.sageCd), s.gate, s.sage, s.gates, Math.ceil(s.formT), Math.ceil(s.skillCd), s.orbs, s.locks.baryon, s.unsealed, Math.ceil(fs.on), Math.ceil(fs.cd), Math.ceil(fs.bomb), Math.ceil(fs.sweep || 0), Math.ceil(fs.roar || 0), Math.ceil(fs.pounce || 0), Math.ceil(fs.sig || 0), fs.can]);
    if (bk !== key) {
      key = bk; clear(badges); document.body.classList.toggle('fbOn', fs.on > 0);
      if (s.god) badges.append(h('span', { class: 'pwB god' }, 'GOD MODE'));
      for (const e of s.eyes) badges.append(h('span', { class: 'pwB', style: { borderColor: e.color } }, h('i', { style: { background: e.color } }), e.name + (e.stageName ? ' · ' + e.stageName : '')));
      if (s.sageT > 0) badges.append(h('span', { class: 'pwB sage' }, `${app.game && app.game.w2 && app.game.w2.sixP() ? 'Six Paths Sage' : 'Sage'} ${Math.ceil(s.sageT)}s`));
      if (s.gate) badges.append(h('span', { class: 'pwB gate' }, `Gate ${s.gate} · ${GATE_NAMES[s.gate].replace('Gate of ', '')}`));
      if (s.cloak) badges.append(h('span', { class: 'pwB cloak f-' + s.form, id: 'formBadge' }, (s.form === 'v1' ? 'Cloak · ' + s.formName + (s.trust >= 60 ? ' · tier 2' : '') : FORMS[s.form].name) + (s.formT > 0 && FORMS[s.form] && FORMS[s.form].dur ? ` ${Math.ceil(s.formT)}s` : '') + (s.form === 'so6p' ? ` · orbs ${s.orbs}` : '')));
      if (s.origin > 0) badges.append(h('span', { class: 'pwB origin' }, 'Divine Origin'));
      bFull.style.display = s.beast && fs.can ? '' : 'none'; bFull.classList.toggle('on', fs.on > 0); lbl(bFull, touch ? (fs.on > 0 ? '✕🐉' : fs.cd > 0 ? '🐉' + Math.ceil(fs.cd) : '🐉') : (fs.on > 0 ? `Full Beast ${Math.ceil(fs.on)}s` : fs.cd > 0 ? `Full Beast ${Math.ceil(fs.cd)}s` : 'Full Beast'), k.fullbeast); bFull.title = 'Full tailed beast';
      if (fs.on > 0) badges.append(h('span', { class: 'pwB cloak', id: 'fbBadge' }, `🐉 BEAST MODE ${Math.ceil(fs.on)}s · beast moves only`), h('span', { class: 'pwB', id: 'fbMoves' }, (() => { const cd = (v) => v > 0 ? ' ' + Math.ceil(v) + 's' : ''; const kn = (a, d) => touch ? d : keyName(k[a]) + ' '; return `${kn('heavy', '💥')}Tail Sweep${cd(fs.sweep)} · ${kn('throw', '✴')}Roar${cd(fs.roar)} · ${kn('formSkill', '💣')}Bomb${cd(fs.bomb)} · ${kn('jutsu1', '🐾')}Pounce${cd(fs.pounce)} · ${kn('jutsu2', fs.sigIcon || '★')}${fs.sigName || 'Signature'}${cd(fs.sig)}`; })()));
      bRealm.style.display = s.beast ? '' : 'none'; lbl(bRealm, touch ? '🌊' : 'Inner Realm', k.realm); bRealm.title = 'Inner Realm';
      bBeast.style.display = s.beast ? '' : 'none'; bBeast.classList.toggle('on', s.cloak); lbl(bBeast, touch ? (s.cloak ? '✕ ' + (s.form === 'v1' ? s.tails + '🦊' : FORMS[s.form].short) : '🦊 Cloak') : (s.cloak ? 'Release' : 'Cloak'), k.beast);
      bUp.style.display = s.beast ? '' : 'none'; lbl(bUp, touch ? '▲' : (s.form === 'v1' && s.tails < 7 ? `Tail ${s.tails + 1}` : s.cloak ? 'Next form' : 'Cloak ▲'), k.formUp); bUp.classList.toggle('dim', s.cloak && s.form === 'v1' && s.tails >= s.maxTails && !!s.locks.kcm1);
      bDown.style.display = s.cloak && !touch ? '' : 'none'; lbl(bDown, '▼', k.formDown);
      bSkill.style.display = s.cloak || fs.on > 0 ? '' : 'none'; if (fs.on > 0) lbl(bSkill, touch ? (fs.bomb > 0 ? '💣' + Math.ceil(fs.bomb) : '💣') : `Beast Bomb${fs.bomb > 0 ? ' ' + Math.ceil(fs.bomb) + 's' : ''}`, k.formSkill); else lbl(bSkill, touch ? (s.skillCd > 0 ? '⚡' + Math.ceil(s.skillCd) : '⚡ ' + s.skill.split(' ').pop()) : `${s.skill}${s.skillCd > 0 ? ' ' + Math.ceil(s.skillCd) + 's' : ''}`, k.formSkill); bSkill.classList.toggle('cd', s.skillCd > 0);
      bBaryon.style.display = s.beast && !s.locks.baryon || s.form === 'baryon' ? '' : 'none'; bBaryon.classList.toggle('on', s.form === 'baryon'); lbl(bBaryon, touch ? '🔥' : 'Baryon', k.baryon);
      bSage.style.display = s.sage ? '' : 'none'; bSage.classList.toggle('on', s.sageT > 0); lbl(bSage, (s.sageT > 0 ? (touch ? '🐸' : 'Sage ') + Math.ceil(s.sageT) + 's' : s.sageCd > 0 ? (touch ? '🐸' : 'Sage ') + Math.ceil(s.sageCd) + 's…' : touch ? '🐸 Sage' : 'Sage'), k.sage);
      bGates.style.display = s.gates && !touch ? '' : 'none'; bGates.classList.toggle('on', s.gate > 0); lbl(bGates, (s.gate >= 8 ? 'Close gates' : `Gate ${s.gate + 1}`), k.gates);
      if (touch) { bRealm.style.display = 'none'; bBaryon.style.display = s.form === 'baryon' ? '' : 'none'; }
    }
    if (panel.classList.contains('show')) renderPanel(s);
    if (s.beast) { sync.style.display = 'block'; sync.querySelector('.lab').textContent = `${s.beast} · sync`; sync.querySelector('i').style.transform = `scaleX(${s.sync / 100})`; sync.querySelector('.bar span').textContent = Math.floor(s.sync); }
    else sync.style.display = 'none';
    vignette.style.opacity = s.slowmo > 0 ? '1' : '0';
    formFx.className = s.cloak && s.form && s.form !== 'v1' ? 'on ' + s.form : s.cloak && s.tails >= 4 ? 'on v2' : '';
  }
  return { update, panel, open: () => { panel.classList.add('show'); pkey = ''; }, close: closeP };
}

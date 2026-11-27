import * as S from '../core/state.js';
// In-game HUD: bars, rank, ryo, mission tracker, jutsu bar, minimap, floaters, toasts, banners, boss card, dialog.
import * as THREE from 'three';
import { h, $, clear } from './dom.js';
import { createWaypoint } from './waypoint.js';
import { bus } from '../core/events.js';
import { bountyLine } from '../core/bounties.js';
import { examLine } from '../core/exams.js';
import * as TN from '../core/tourney.js';
import { JUTSU, MISSIONS, VILLAGES, ELEMENTS, CLANS } from '../core/data.js';
import { rankOf, xpForLevel, missionProgress, invCount, jutsuStat, eyeFx, rinStage } from '../core/state.js';
import { LOC, riverX, zoneName, VILLAGE_R } from '../core/terrain.js';
import { keyName } from './dom.js';
import { EL_ICON } from '../core/elementRoll.js'; // v1.120 element roll: your two natures next to the clan
const hudChip = (p) => { const els = (Array.isArray(p.elements) ? p.elements : []).filter(e => ELEMENTS[e]); return els.length ? h('span', { class: 'elc', 'data-hudel': els.join(',') }, ...els.map(e => h('i', { style: { color: ELEMENTS[e].color }, title: ELEMENTS[e].name }, EL_ICON[e]))) : null; };
import { sfx } from '../game/audio.js';

export function createHud(app) {
  const { game } = app;
  const bar = (cls, label) => { const i = h('i'); const s = h('span'); return { el: h('div', { class: 'bar ' + cls, role: 'meter', 'aria-label': label }, i, s), i, s }; };
  const hp = bar('hp', 'Health'), ck = bar('ck', 'Chakra'), st = bar('st', 'Stamina'), xp = bar('xp', 'Experience');
  const who = h('div', { class: 'who' }); const tracker = h('div', { class: 'tracker' }); const info = h('div', { class: 'info' });
  const mm = h('canvas', { id: 'minimap', width: 220, height: 220, 'aria-label': 'Minimap' });
  const slots = []; const jbar = h('div', { class: 'jbar', 'aria-label': 'Jutsu bar' });
  for (let i = 0; i < 10; i++) { // v1.120.1 10 slots (keys 1-9, 0)
    const cd = h('div', { class: 'cd' }); const s = h('button', { class: 'jslot', 'aria-label': 'Jutsu ' + (i + 1), onclick: () => app.input.tap('jutsu' + (i + 1)) }, h('span', { class: 'k' }), h('span', { class: 'ic' }), h('span', { class: 'c' }), cd);
    slots.push({ el: s, cd }); jbar.append(s);
  }
  const shurikenSlot = h('button', { class: 'jslot item', 'aria-label': 'Throw shuriken', onclick: () => app.input.tap('throw') }, h('span', { class: 'k' }), '✴', h('span', { class: 'c' }));
  const pillSlot = h('button', { class: 'jslot item', 'aria-label': 'Use healing pill', onclick: () => app.input.tap('pill') }, h('span', { class: 'k' }), '💊', h('span', { class: 'c' }));
  jbar.append(shurikenSlot, pillSlot);
  const prompt = h('div', { class: 'prompt', role: 'status' }); const zone = h('div', { class: 'zone' });
  const bossName = h('div'); const bossBar = bar('boss', 'Boss health'); const boss = h('div', { class: 'bossbar' }, bossName, bossBar.el);
  const hudBtns = h('div', { class: 'hudBtns' },
    ...[['Menu', 'menu'], ['Inventory', 'inventory'], ['Map', 'map']].map(([l, a]) => h('button', { onclick: () => app.openMenu(a) }, l)));
  const hint = h('div', { class: 'hint' });
  // v1.120.13 portrait frame: the name's first letter on a crest, kept in step with the name line (no edit to the update loop)
  const port = h('div', { class: 'hudPort', 'aria-hidden': 'true' }, h('b')); new MutationObserver(() => { const n = (who.firstChild && who.firstChild.textContent || '').trim(); port.firstChild.textContent = n ? [...n][0].toUpperCase() : ''; }).observe(who, { childList: true });
  const el = h('section', { id: 'hud', 'aria-label': 'Game HUD' },
    h('div', { class: 'hudTL' }, port, who, hp.el, ck.el, st.el, xp.el),
    h('div', { class: 'hudTR' }, mm, info, tracker), jbar, prompt, zone, boss, hudBtns, hint);
  const floaters = h('div', { id: 'floaters' }); const toasts = h('div', { id: 'toasts', 'aria-live': 'polite' });
  const banner = h('div', { class: 'banner' }); const bossCard = h('div', { class: 'bossCard' }); const down = h('div', { class: 'down' }, 'Defeated', h('small', {}, 'Returning to the village…'));
  const dialog = h('div', { class: 'dialog', role: 'dialog', 'aria-label': 'Dialogue' });
  $('#ui').append(floaters, el, toasts, banner, bossCard, down, dialog);
  app.waypoint = createWaypoint(app); // 1.2 mission waypoint (marker, edge arrow, minimap pin)

  // floaters
  const nums = []; const V = new THREE.Vector3();
  bus.on('dmg', ({ pos, text, kind }) => { if (!app.playing) return; const d = h('div', { class: 'dmg ' + kind }, text); floaters.append(d); nums.push({ d, pos: pos.clone(), t: 0, dx: (Math.random() - 0.5) * 30 }); if (nums.length > 40) { const o = nums.shift(); o.d.remove(); } });
  bus.on('xp', ({ amount, source }) => { if (source === 'training' || !app.playing || !game.player) return; const p = game.player.pos; bus.emit('dmg', { pos: new THREE.Vector3(p.x, p.y + 2.3, p.z), text: `+${amount} XP`, kind: 'xp' }); });
  function toast(text, kind = '') { const t = h('div', { class: 'toast ' + kind }, text); toasts.append(t); setTimeout(() => t.remove(), 2600); while (toasts.children.length > 3) toasts.firstChild.remove(); }
  let lastToast = ''; let lastToastT = 0;
  const quietAt = new Map(); bus.on('toast', ({ text, kind, quiet }) => { const now = performance.now(); if (text === lastToast && now - lastToastT < 900) return; if (quiet) { if (now - (quietAt.get(text) || -1e9) < 3500) return; quietAt.set(text, now); if (quietAt.size > 40) quietAt.clear(); } lastToast = text; lastToastT = now; toast(text, kind); }); // bug hunt 2: quiet toasts ('Too tired', 'Chakra is already full', beast/Susanoo-only hints) spammed on every press; now once per 3.5 s
  let bannerTimer = 0;
  function showBanner(b1, b2, ms = 2600) { clear(banner).append(h('div', { class: 'b1' }, b1), h('div', { class: 'b2' }, b2)); banner.style.display = 'block'; clearTimeout(bannerTimer); bannerTimer = setTimeout(() => banner.style.display = 'none', ms); }
  bus.on('levelup', ({ level }) => { sfx.levelup(); showBanner('Level Up!', `Level ${level} · +3 attribute points (open Stats)`); if (game.player) { game.player.refreshStats(true); game.fx.levelup(game.player.pos.clone().setY(game.player.pos.y + 1)); } app.autosave(); });
  bus.on('rankup', ({ rank }) => { setTimeout(() => { sfx.rankup(); showBanner(`Rank Up: ${rank}`, 'Your village recognizes your strength', 3400); }, 1400); });
  bus.on('mission', ({ type, mission }) => {
    if (type === 'accepted') { sfx.quest(); toast(`Mission accepted: ${mission.title}`, 'good'); }
    if (type === 'complete') { sfx.quest(); showBanner('Mission Complete', `${mission.rank}-Rank · ${mission.title} · +${mission.xp} XP · +${mission.ryo} ryo`); app.autosave(); }
  });
  bus.on('bossIntro', ({ name, title }) => { clear(bossCard).append(h('div', { class: 'n' }, name), h('div', { class: 's' }, title)); bossCard.style.display = 'flex'; setTimeout(() => bossCard.style.display = 'none', 2600); });
  bus.on('exam', ({ type, to, ryo, xp, title }) => { if (type !== 'pass') return; sfx.levelup(); setTimeout(() => showBanner('Exam Passed', `+${ryo} ryo · +${xp} XP${title ? ' · title: ' + title : ''}`, 3000), 200); app.autosave(); });
  bus.on('examready', ({ name }) => { setTimeout(() => bus.emit('toast', { text: `📝 You're ready for the ${name}! Menu → Exams`, kind: 'good' }), 1600); });
  bus.on('bounty', ({ type, id, reward }) => { if (type !== 'complete') return; sfx.levelup(); showBanner('Bounty Complete', `+${reward.ryo} ryo · +${reward.xp} XP · +${reward.pts} hunter pts${reward.first ? '' : ' (repeat)'}`, 3000); app.autosave(); });
  bus.on('bossDefeated', (e) => { const BN = { ringuardian: ['Guardian Defeated!', 'The Ring Gate Guardian falls · +600 XP'], rinecho: ['Rin Echo Defeated!', 'The echo of the first Rin fades · +1600 XP'], celguardian: ['Guardian Defeated!', 'The Celestial Guardian falls · +7800 XP'] }; const b = (e && BN[e.name]) || ['Rogue Jonin Defeated!', 'Kurogane falls · +320 XP']; showBanner(b[0], b[1], 3200); }); // bug hunt 2: every boss (Rin Guardian/Echo, Celestial Guardian) said 'Kurogane falls · +320 XP'
  bus.on('playerDown', () => { down.style.display = 'flex'; });
  bus.on('playerRespawn', ({ lost }) => { down.style.display = 'none'; toast(`You wake up in the village${lost ? ` · lost ${lost} ryo` : ''}`, 'warn'); });

  // dialog
  let dlgNpc = null;
  function openDialog(npc, extra) {
    dlgNpc = npc; const line = npc.nextLine(); app.input.enabled = false;
    const close = () => { dialog.style.display = 'none'; dlgNpc = null; app.input.enabled = true; };
    clear(dialog).append(h('div', { class: 'who2' }, npc.def.name), h('p', {}, line), h('div', { class: 'row' }, ...(extra || []), h('button', { class: 'btn small', id: 'dlgNext', onclick: () => { sfx.ui(); if (npc.lineIdx < npc.def.lines.length) openDialog(npc, extra); else { npc.lineIdx = 0; close(); } } }, npc.lineIdx < npc.def.lines.length ? 'Next' : 'Goodbye')));
    dialog.style.display = 'block'; dialog.close = close;
  }

  // minimap
  const mctx = mm.getContext('2d');
  function drawMinimap() {
    const W = mm.width, R = W / 2; const pl = game.player; if (!pl) return; const xray = eyeFx(pl.profile).xray || rinStage(pl.profile) >= 3; const owOn = !!(game.ow && game.ow.on), inHub = Math.abs(pl.pos.x) < 190 && Math.abs(pl.pos.z) < 190; const scale = owOn && !inHub ? (xray ? 0.45 : 0.7) : xray ? 0.9 : 1.6; api.mmScale = scale;
    const v = VILLAGES[game.villageId];
    mctx.save(); mctx.clearRect(0, 0, W, W); mctx.beginPath(); mctx.arc(R, R, R - 2, 0, Math.PI * 2); mctx.clip();
    mctx.fillStyle = '#' + new THREE.Color(v.ground2).getHexString(); mctx.fillRect(0, 0, W, W);
    const yaw = game.cam.yaw; mctx.translate(R, R); mctx.rotate(yaw); // camera-forward is up
    const tx = (x) => (x - pl.pos.x) * scale, tz = (z) => (z - pl.pos.z) * scale;
    if (owOn) game.ow.mini(mctx, tx, tz, scale, R); else { mctx.fillStyle = 'rgba(20,60,30,.55)'; mctx.fillRect(tx(-95), tz(-200), 190 * scale, 150 * scale); } // forest / 1.2 open world backdrop
    mctx.strokeStyle = '#3fa8e0'; mctx.lineWidth = 9 * scale; mctx.beginPath(); for (let z = -200; z <= 200; z += 8) { const x = riverX(z); z === -200 ? mctx.moveTo(tx(x), tz(z)) : mctx.lineTo(tx(x), tz(z)); } mctx.stroke();
    mctx.fillStyle = '#' + new THREE.Color(v.dirt).getHexString(); mctx.beginPath(); mctx.arc(tx(0), tz(0), VILLAGE_R * scale, 0, Math.PI * 2); mctx.fill();
    mctx.strokeStyle = '#' + new THREE.Color(v.roof).getHexString(); mctx.lineWidth = 2; mctx.stroke();
    const dot = (x, z, c, r = 3) => { mctx.fillStyle = c; mctx.beginPath(); mctx.arc(tx(x), tz(z), r, 0, Math.PI * 2); mctx.fill(); };
    dot(LOC.board[0], LOC.board[1], '#ffd23a', 4); dot(LOC.shop[0], LOC.shop[1], '#ff8080', 4); dot(LOC.training[0], LOC.training[1], '#c9a46b', 5);
    for (const n of game.npcs) dot(n.pos.x, n.pos.z, '#ffffff', 2.2);
    if (app.waypoint) app.waypoint.mini(mctx, tx, tz, R); // 1.2 mission waypoint pin
    for (const hb of game.herbs) if (hb.alive) dot(hb.x, hb.z, '#6dff8a', 2.5);
    // normal sight shows enemies within 40 m; Byakugan sees every enemy through walls, map-wide
    for (const e of game.enemies) if (!e.dead && !e.isDummy && !(e.veiled && !e.rinSeen) && (xray || Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z) < 40)) dot(e.pos.x, e.pos.z, e.isBoss ? '#ff2a2a' : '#ff6a4a', e.isBoss ? 5 : 3);
    mctx.restore();
    if (xray) { mctx.strokeStyle = 'rgba(220,210,255,.85)'; mctx.lineWidth = 4; mctx.beginPath(); mctx.arc(R, R, R - 4, 0, Math.PI * 2); mctx.stroke(); }
    // player arrow (always up = camera forward)
    mctx.save(); mctx.translate(R, R); mctx.rotate(-(pl.yaw - yaw + Math.PI) ); mctx.fillStyle = '#fff'; mctx.strokeStyle = '#000'; mctx.lineWidth = 1.5;
    mctx.beginPath(); mctx.moveTo(0, -8); mctx.lineTo(5.5, 6); mctx.lineTo(0, 3); mctx.lineTo(-5.5, 6); mctx.closePath(); mctx.fill(); mctx.stroke(); mctx.restore();
    mctx.font = 'bold 14px sans-serif'; mctx.textAlign = 'center'; mctx.lineWidth = 3; mctx.strokeStyle = 'rgba(0,0,0,.75)'; ['N', 'E', 'S', 'W'].forEach((c, q) => { const a = yaw + q * Math.PI / 2; const x = R + Math.sin(a) * (R - 14), y = R - Math.cos(a) * (R - 14) + 5; mctx.fillStyle = q ? '#f2ece6' : '#ff4a56'; mctx.strokeText(c, x, y); mctx.fillText(c, x, y); }); // v1.120.13 N/E/S/W ring (N red)
  }

  let mmT = 0;
  function update(dt) {
    const pl = game.player; if (!pl) return; const p = pl.profile;
    hp.i.style.transform = `scaleX(${Math.max(0, pl.hp / pl.maxHp)})`; hp.s.textContent = `${Math.ceil(pl.hp)} / ${pl.maxHp}`;
    ck.i.style.transform = `scaleX(${pl.chakra / pl.maxChakra})`; ck.s.textContent = `${Math.floor(pl.chakra)} / ${pl.maxChakra}`;
    st.i.style.transform = `scaleX(${pl.stamina / pl.maxStamina})`; st.s.textContent = '';
    xp.i.style.transform = `scaleX(${p.xp / xpForLevel(p.level)})`;
    const whoTxt = `${p.name}|${p.level}|${rankOf(p)}|${p.points}|${p.title}|${p.clan}|${p.village}|${(p.elements || []).join(',')}|${p.rogue ? 1 : 0}|${p.reb | 0}`;
    if (who.dataset.k !== whoTxt) { who.dataset.k = whoTxt; clear(who).append(...[h('span', {}, p.name), h('span', { class: 'lv' }, 'Lv ' + p.level), h('span', { class: 'rank' }, rankOf(p)), h('span', { class: 'pill', id: 'hudReb', title: 'Rebirth rank', style: { background: '#3a2a6a' } }, '🔄 ' + S.rebLabel(p.reb)), p.title ? h('span', { class: 'title' }, '« ' + p.title + ' »') : null, h('span', { class: 'vc' }, `${p.rogue ? 'ex-' : ''}${(VILLAGES[p.village] || {}).name || ''} · ${(CLANS[p.clan] || {}).name || ''}`), p.rogue ? h('span', { class: 'pill', id: 'hudRogue', style: { background: '#8a1420' } }, '🗡 Rogue') : null, hudChip(p), p.points ? h('span', { class: 'pill', style: { background: '#ff7a2f' } }, `+${p.points} pts`) : null].filter(Boolean)); }
    const hours = Math.floor(game.time * 24), mins = Math.floor((game.time * 24 % 1) * 60);
    info.textContent = `${p.ryo} ryo · ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${game.night > 0.5 ? '🌙' : '☀'}`;
    // tracker
    const tid = p.missions.tracked; const mp = tid && missionProgress(p, tid);
    const bl = bountyLine(p); const el_ = examLine(p);
    const tc = TN.cached(); const tnl = game.tourney && game.tourney.fight ? `⚔ Tournament duel: defeat the Shadow of ${game.tourney.fight.foe.name}` : tc && tc.status === 'live' && tc.match && !tc.match.reported && !tc.match.decided ? `⚔ Tournament match ready: vs ${tc.match.foe.name}` : tc && tc.status === 'reg' && tc.joined ? `⚔ Tournament starts in ${TN.fmtLeft(tc.startAt - Date.now())}` : '';
    const ch = p.chal; const chl = ch ? `⏱ ${ELEMENTS[ch.el].name} drill ${ch.casts} casts${ch.kills ? ' · ' + ch.kills + ' kills' : ''} · ${Math.max(0, Math.ceil((ch.until - Date.now()) / 1000))}s` : ''; // v1.116 element challenge
    const tk = (mp ? `${mp.m.id}|${mp.progress}` : 'none' + Object.keys(p.missions.active).length) + (bl ? `|b${bl.def.id}${bl.prog}` : '') + '|' + el_ + '|' + (window.__kaCh || '') + chl + tnl;
    if (tracker.dataset.k !== tk) { tracker.dataset.k = tk; clear(tracker).append(...(mp ? [h('b', {}, `${mp.m.rank}-Rank · ${mp.m.title}`), h('span', {}, `${trackText(mp.m)} ${mp.progress}/${mp.m.count}`)] : [h('b', {}, 'No mission'), h('span', { class: 'muted' }, 'Visit the Mission Board in the village')]), ...(bl ? [h('span', { class: 'bnTrack' }, `🎯 ${bl.def.tier} · ${bl.def.name} ${bl.prog}/${bl.need}`)] : []), ...(el_ ? [h('span', { class: 'bnTrack exTrack' }, el_)] : []), ...(window.__kaCh ? [h('span', { class: 'bnTrack exTrack' }, '🛡 ' + window.__kaCh)] : []), ...(chl ? [h('span', { class: 'bnTrack chalTrack' }, chl)] : []), ...(tnl ? [h('span', { class: 'bnTrack chalTrack' }, tnl)] : [])); }
    // jutsu slots
    const keys = app.settings.keys;
    const fbs = game.fb && game.fb.on() ? game.fb.status() : null; // v1.117.x beast form: slot 1 = Pounce, slot 2 = the beast's signature move, 3-4 dark
    if (fbs) for (let i = 0; i < 10; i++) { const s = slots[i]; const mv = i === 0 ? (fbs.m1 || ['🐾', 'Pounce', fbs.pounce, 8]) : i === 1 ? (fbs.m2 || [fbs.sigIcon || '★', fbs.sigName || 'Signature', fbs.sig, 14]) : null; const sk = 'fb' + i + (mv ? mv[1] : '');
      if (s.el.dataset.id !== sk) { s.el.dataset.id = sk; s.el.querySelector('.ic').textContent = mv ? mv[0] : ''; s.el.querySelector('.c').textContent = ''; s.el.title = mv ? mv[1] : 'Locked in beast form'; s.el.classList.toggle('fbOff', !mv); }
      s.el.querySelector('.k').textContent = keyName(keys['jutsu' + (i + 1)]); s.cd.style.transform = `scaleY(${mv ? Math.min(1, (mv[2] || 0) / mv[3]) : 0})`; s.cd.textContent = mv && mv[2] > 0 ? Math.ceil(mv[2]) : ''; s.el.classList.remove('low'); }
    else for (let i = 0; i < 10; i++) {
      const id = p.jutsuSlots[i], j = JUTSU[id], s = slots[i]; if (s.el.classList.contains('fbOff')) s.el.classList.remove('fbOff'); s.el.classList.toggle('empty', !j);
      if (!j) { if (s.el.dataset.id !== '') { s.el.dataset.id = ''; s.el.querySelector('.ic').textContent = '·'; s.el.querySelector('.c').textContent = ''; s.el.title = `Slot ${i + 1}: empty (Menu → Jutsu)`; s.cd.style.transform = 'scaleY(0)'; s.cd.textContent = ''; s.el.classList.remove('low'); } s.el.querySelector('.k').textContent = keyName(keys['jutsu' + (i + 1)]); continue; }
      const js = jutsuStat(p, id); const sk = id + '|' + js.cost + '|' + js.cooldown;
      if (s.el.dataset.id !== sk) { s.el.dataset.id = sk; s.el.querySelector('.ic').textContent = j.icon; s.el.querySelector('.c').textContent = js.cost; s.el.title = `${j.name} — ${js.cost} chakra, ${js.cooldown}s`; }
      s.el.querySelector('.k').textContent = keyName(keys['jutsu' + (i + 1)]);
      const cd = pl.cool[id] || 0; s.cd.style.transform = `scaleY(${js.cooldown ? Math.min(1, cd / js.cooldown) : 0})`; s.cd.textContent = cd > 0 ? Math.ceil(cd) : '';
      s.el.classList.toggle('low', pl.chakra < js.cost);
      const tr = js.mastery && js.mastery.lvl >= 3 ? js.mastery.tier : ''; if ((s.el.dataset.tier || '') !== tr) { if (tr) s.el.dataset.tier = tr; else delete s.el.dataset.tier; }
    }
    shurikenSlot.querySelector('.k').textContent = keyName(keys.throw); shurikenSlot.querySelector('.c').textContent = invCount(p, 'shuriken');
    pillSlot.querySelector('.k').textContent = keyName(keys.pill); pillSlot.querySelector('.c').textContent = invCount(p, 'healpill');
    // prompt
    const it = game.interactTarget(); app.currentInteract = it;
    if (it && !dlgNpc) { prompt.style.display = 'block'; clear(prompt).append(...(app.isTouch ? [it.label] : [h('kbd', {}, keyName(keys.interact)), it.label])); } else prompt.style.display = 'none';
    { const zn = zoneName(pl.pos.x, pl.pos.z); const vz = zn === 'Village' && app.profile ? VILLAGES[S.curVillage(app.profile)].full : zn; if (zone.textContent !== vz) zone.textContent = vz; }
    // boss bar
    const cg = game.cel && game.cel.guardian && !game.cel.guardian.dead && game.cel.guardian.aggro ? game.cel.guardian : null; // v1.116 Celestial Guardian bar
    const sbE = game.sbt && game.sbt.beastE; // v1.116 Sealing Battle bar
    const eqB = game.eq && game.eq.boss && !game.eq.boss.eqEnd ? game.eq.boss : null; // v1.117.x eye awakening duels
    if (eqB) { boss.style.display = 'block'; bossName.textContent = eqB.name.toUpperCase() + (eqB.hp < eqB.maxHp * 0.5 ? ' · PHASE 2' : ''); bossBar.i.style.transform = `scaleX(${eqB.hp / eqB.maxHp})`; }
    else if (sbE) { boss.style.display = 'block'; bossName.textContent = sbE.name.toUpperCase() + (game.sbt.sealT > 0 ? ' · SEAL IT NOW!' : ' · THE SEALING BATTLE'); bossBar.i.style.transform = `scaleX(${sbE.hp / sbE.maxHp})`; }
    else if (cg) { boss.style.display = 'block'; bossName.textContent = 'THE CELESTIAL GUARDIAN · KEEPER OF THE SHRINE'; bossBar.i.style.transform = `scaleX(${cg.hp / cg.maxHp})`; }
    else if (game.bossEngaged && game.boss && !game.boss.dead) { boss.style.display = 'block'; bossName.textContent = 'KUROGANE · ROGUE JONIN'; bossBar.i.style.transform = `scaleX(${game.boss.hp / game.boss.maxHp})`; } else boss.style.display = 'none';
    // floaters
    const W = innerWidth, H = innerHeight;
    for (let i = nums.length - 1; i >= 0; i--) {
      const n = nums[i]; n.t += dt; V.copy(n.pos); V.y += n.t * 1.4; V.project(game.camera);
      if (n.t > 0.9 || V.z > 1) { n.d.remove(); nums.splice(i, 1); continue; }
      n.d.style.left = ((V.x + 1) / 2 * W + n.dx * n.t) + 'px'; n.d.style.top = ((1 - V.y) / 2 * H) + 'px'; n.d.style.opacity = String(1 - Math.max(0, n.t - 0.5) / 0.4);
    }
    if (app.waypoint) app.waypoint.update(dt); // 1.2 mission waypoint
    mmT -= dt; if (mmT <= 0) { mmT = 0.1; drawMinimap(); }
    if (!app.isTouch) hint.textContent = `${keyName(keys.light)}/LMB combo · ${keyName(keys.heavy)}/RMB heavy · ${keyName(keys.dodge)} dodge · ${keyName(keys.block)} block · ${keyName(keys.jump)} jump · ${keyName(keys.menu)} menu`;
  }
  function trackText(m) { if (m.type === 'chain') { const s = app.profile && app.profile.sb; return !s || !s.beast ? 'Choose your beast (Menu → Bloodline → Beast)' : (['Talk to Kushiro', 'Cast 20 jutsu', 'Shrine Guardians', 'Seal the beast'][s.step] || 'Trial') + ' · step'; } return m.track ? m.track : m.type === 'kill' ? (m.target === 'boss' ? 'Kurogane defeated' : 'Rogues defeated') : m.type === 'collect' ? ({ herb: 'Herbs', healpill: 'Healing Pills', shuriken: 'Shuriken' }[m.target] || 'Items') : m.type === 'train' ? 'Dummy hits' : m.type === 'jutsu' ? 'Jutsu cast' : 'Find & talk'; }
  function show(v) { el.classList.toggle('show', v); document.body.classList.toggle('hudOff', !v); /* C11 fix: the waypoint arrow / tag (wpLayer, outside #hud) hides with the HUD, e.g. back on the main menu */ hudBtns.style.display = v && !app.isTouch ? 'flex' : 'none'; if (!v) { prompt.style.display = 'none'; boss.style.display = 'none'; } }
  const api = { banner: showBanner, mm, mmScale: 1.6, update, show, openDialog, toast, get dialogOpen() { return !!dlgNpc; }, closeDialog() { if (dialog.close) dialog.close(); } };
  return api;
}

// In-game menu (Inventory, Stats, Jutsu, Clan, Missions, Map, Settings) + Shop.
import { CK_LIVE } from '../core/ckData.js'; // v1.118: clans from a later drop stay hidden
import { SB_SHRINE } from '../core/sealQuest.js';
import { h, $, clear } from './dom.js';
import { CEL_SHRINE } from '../core/celData.js'; import { isCel } from '../core/celQuest.js';
import { ACHIEVEMENTS, ACH_CATS, achProgress, checkAchievements } from '../core/achievements.js';
import * as B from '../core/bounties.js';
import * as C from '../core/crafting.js';
import * as EX from '../core/exams.js';
import { renderKeshav } from './keshavPanel.js';
import { renderTourney } from './tourneyUi.js';
import * as PG from './progressUi.js';
import { modal } from './screens.js';
import { RANKS, ITEMS, RARITY, JUTSU, CLANS, MISSIONS, SHOP, VILLAGES, BASE_JUTSU, FORMS } from '../core/data.js';
import * as S from '../core/state.js';
import { renderSettings } from './settingsView.js';
import { exitBtn } from './exitGame.js'; import { pickWorld, worldTo } from '../bw/host.js'; // v1.120.13 Exit to main menu
import { LOC, riverX, VILLAGE_R, WORLD } from '../core/terrain.js';
import { sfx } from '../game/audio.js';
import { bus } from '../core/events.js';
import { RIN_JUTSU, RIN_STAGES, RIN_RECORDS, RIN_MISSIONS, DIVINE_ORIGIN, RIN_EYE, RIN_LOC, SPIN_PRICE } from '../core/rinData.js';
import { rollWidget } from './roll.js';
import { openElementRoll, elementTile, clanAutoPanel, natureText } from './elementRollView.js'; // v1.120 element roll + auto roll
import { rollTabs } from './autoRollUi.js';
import { VERSION } from '../core/version.js';
import * as THREE from 'three';
import { buildCharacter } from '../game/character.js';
import { susPanel } from '../game/susHost.js'; // v1.117.x Susanoo card (Dojutsu tab)

// v1.116 UI redesign: inventory categories + sort, a live 3D character preview on the Character tab
const ITEM_CATS = [['all', 'All'], ['weapon', 'Weapons'], ['armor', 'Armor'], ['outfit', 'Outfits'], ['consumable', 'Consumables'], ['scroll', 'Scrolls'], ['special', 'Special'], ['material', 'Materials']];
const itemCat = (it) => it.kind === 'equip' ? (it.slot === 'weapon' ? 'weapon' : /robe|cloak/.test(it.id || it.name.toLowerCase()) ? 'outfit' : 'armor') : it.kind === 'consumable' || it.kind === 'ammo' ? 'consumable' : it.kind === 'scroll' ? 'scroll' : it.kind === 'material' ? 'material' : 'special';
const rarIdx = (it) => Object.keys(RARITY).indexOf(it.rarity);
// v1.120.24h (Trae, Nov 11 7:24 PM: "when i put in stat points my screen goes black"): every + click redraws this tab, and each redraw made a
// NEW WebGL context for the preview (dispose() never frees it). ~16 clicks and the browser killed the oldest context: the game's. One preview renderer now, reused.
let PV, SPA = 1; // SPA: points spent per + click (v1.120.24h, Trae: "make it so yu can put in however many points yu want")
function charPreview(app) {
  if (!PV) { const cv = h('canvas', { class: 'chPrev', id: 'chPrev', width: 360, height: 440, 'aria-label': 'Your character' }); let r;
    try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { return h('div', { class: 'chPrev muted' }, 'Preview unavailable on this device'); }
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 360 / 440, 0.1, 30); cam.position.set(0, 1.3, 4.6); cam.lookAt(0, 0.95, 0);
    sc.add(new THREE.HemisphereLight(0xffffff, 0x332222, 1.5)); const dl = new THREE.DirectionalLight(0xffe8d0, 2); dl.position.set(2, 4, 3); sc.add(dl); PV = { cv, r, sc, cam, t0: performance.now() }; }
  const p = app.profile, k = JSON.stringify([p.appearance, p.village, p.rogue, p.clan]);
  if (PV.k !== k) { if (PV.m) PV.sc.remove(PV.m.root); PV.m = buildCharacter({ ...p.appearance, village: p.village, rogue: p.rogue ? 1 : 0, clanCol: (CLANS[p.clan] || {}).color }, { outline: true }); PV.sc.add(PV.m.root); PV.k = k; }
  if (!PV.on) { PV.on = 1; const loop = () => { if (!PV.cv.isConnected) { PV.on = 0; return; } try { const t = (performance.now() - PV.t0) / 1000; PV.m.root.rotation.y = 0.5 + Math.sin(t * 0.6) * 0.6; PV.m.animate(1 / 60, { speed: 0, state: 'idle', t, grounded: true }); PV.r.render(PV.sc, PV.cam); } catch (e) {} requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  return PV.cv;
}
// v1.118.3 patch (Trae, Nov 10 11:19 PM: "make it a special button for the staff tab"): Staff is no longer a tab; it is the small gold 🛡 Staff button in the menu's header corner (same code gate)
const STAFF = ['staff', 'Staff', '🛡'];
const TABS = [['inventory', 'Inventory', '🎒'], ['stats', 'Character', '👤'], ['jutsu', 'Jutsu', '🌀'], ['clan', 'Bloodline', '🏯'], ['eyes', 'Dojutsu', '👁'], ['beast', 'Beast', '🦊'], ['elements', 'Elements', '🔥'], ['rin', 'Rin', '輪'], ['village', 'Village', '🏘'], ['missions', 'Missions', '📜'], ['bounties', 'Bounties', '🎯'], ['tourney', 'Tournament', '⚔'], ['craft', 'Craft', '🔨'], ['exams', 'Exams', '📝'], ['achievements', 'Awards', '🏆'], ['map', 'Map', '🗺'], ['settings', 'Settings', '⚙']]; // v1.120.2: the Save / Quit tab is gone (Trae, Nov 11 10:17 AM); the system view stays for app.openMenu('system')

// solo (Trae, Nov 10 11:21 PM: "when i use the wheel and click sum it just opens what i click"): a wheel pick opens ONLY that panel, no tab strip
export function openGameMenu(app, tab = 'inventory', { solo = false } = {}) {
  const body = h('div'); const tabs = h('div', { class: 'tabs', role: 'tablist' }); const content = h('div', { class: 'tabBody' });
  if (!solo) body.append(tabs); body.append(content);
  const m = modal('gameMenu', 'Shinobi Menu', body, { onClose: () => app.closeMenu(), wide: true });
  m.querySelector('.body').style.padding = '0'; body.className = 'gmWrap' + (solo ? ' gmSolo' : ''); if (solo) m.classList.add('gmSoloM');
  const h2 = m.querySelector('header h2'), ttl = h('span', { class: 'gmTtl' }, 'Shinobi Menu'); h2.textContent = ''; h2.append(ttl, h('span', { class: 'ver small' }, VERSION));
  const staffBtn = h('button', { class: 'gmStaff', id: 'staffBtn', title: 'Staff login', 'aria-label': 'Staff', onclick: () => { sfx.ui(); go('staff'); } }, h('i', {}, STAFF[2]), h('span', {}, 'Staff'));
  m.querySelector('header .x').before(staffBtn);
  m.querySelector('header .x').before(h('button', { class: 'gmExit gmWorld', id: 'gmWorld', onclick: () => pickWorld(id => worldTo(app, id)) }, h('i', {}, '🌍'), h('span', {}, 'Switch World'))); // v1.120.24g
  m.querySelector('header .x').before(exitBtn(app)); // v1.120.13 (Trae 12:46 PM): Exit to main menu is back
  let current = tab;
  function go(t) {
    current = t; clear(tabs);
    const BL = ['clan', 'eyes', 'beast', 'elements']; const side = BL.includes(t) ? 'clan' : t; // v1.116: Clan, Dojutsu, Beast and Elements share one Bloodline tab with a sub-strip
    if (!solo) for (const [id, label, icon] of TABS) if ((id !== 'rin' || (app.profile && app.profile.clan === 'rin')) && !(BL.includes(id) && id !== 'clan')) tabs.append(h('button', { role: 'tab', 'aria-selected': String(id === side), class: id === side ? 'on' : '', 'data-tab': id, onclick: () => { sfx.ui(); go(id); } }, h('i', { class: 'tIc' }, icon), h('span', { class: 'tLb' }, label)));
    if (t === 'rin' && !(app.profile && app.profile.clan === 'rin')) t = current = 'clan'; /* Rin tab only with the Rin clan equipped (Trae, Nov 10) */
    staffBtn.classList.toggle('on', t === 'staff');
    const d = t === 'staff' ? STAFF : TABS.find(x => x[0] === (BL.includes(t) ? 'clan' : t)); ttl.textContent = solo && d ? d[2] + ' ' + d[1] : 'Shinobi Menu';
    clear(content); if (BL.includes(t)) content.append(h('div', { class: 'pgSub', role: 'tablist' }, BL.map(id => { const d = TABS.find(x => x[0] === id); return h('button', { class: 'chip' + (id === t ? ' on' : ''), 'data-sub': id, 'data-tab': id === 'clan' ? null : id, onclick: () => { sfx.ui(); go(id); } }, d[2] + ' ' + (id === 'clan' ? 'Clan' : d[1])); })));
    VIEWS[t](app, content, (nt) => go(typeof nt === 'string' ? nt : current));
  }
  go(tab); m.go = go; m.solo = solo; return m;
}

const rar = (it) => RARITY[it.rarity] || RARITY.common;
const VIEWS = {
  village(app, el, refresh) { app.game.vx.renderPanel(app, el, refresh); }, // 1.2 villages: kage, NPCs, shops, questlines, wars
  staff(app, el, refresh) { renderKeshav(app, el, refresh); }, // v1.116 Keshav limited admin
  tourney(app, el) { renderTourney(app, el); }, // v1.116 tournaments

  exams(app, el, refresh) {
    // v1.116 rank exams
    const p = app.profile; const x = EX.ensureExams(p); const cur = S.rankOf(p); const nx = EX.nextExam(p);
    el.append(h('div', { class: 'achHead' }, h('div', {}, h('b', {}, `Rank: ${cur}`), h('div', { class: 'muted' }, nx ? `Next: ${RANKS[nx.to].name} (needs level ${RANKS[nx.to].minLevel} + the ${nx.name})` : 'You hold the highest rank.'))));
    if (p.rankOverride) el.append(h('div', { class: 'muted' }, 'Your rank is set by the owner panel right now.'));
    const a = x.active;
    if (a) {
      const e = EX.examFor(a.to); const box = h('div', { class: 'achSec', 'data-exam-active': String(a.to) }, h('h3', {}, `📝 ${e.name} · in progress`));
      EX.STEPS.forEach((s, i) => { const tot = s === 'kills' ? e.kills : s === 'task' ? e.task.n : 0; const st = i < a.step ? '✅' : i === a.step ? '▶' : '·';
        box.append(h('div', { class: 'achRow' + (i < a.step ? ' done' : '') }, h('span', { class: 'achIco' }, st), h('div', { class: 'achMid' }, h('b', {}, EX.stepLabel(e, s)), i === a.step && tot ? h('div', { class: 'd' }, `${a.n}/${tot}`) : null))); });
      box.append(h('button', { class: 'btn small danger', 'data-exam-quit': '1', onclick: () => { EX.quitExam(p); app.autosave(); refresh(); } }, 'Quit exam (retake any time)'));
      el.append(box);
    }
    const ls = h('div', { class: 'achSec' }, h('h3', {}, 'Examinations'));
    for (const e of EX.EXAMS) {
      const passed = x.passed >= e.to; const isNext = nx && nx.to === e.to; const lvl = RANKS[e.to].minLevel; const ok = isNext && !a && p.level >= lvl;
      ls.append(h('div', { class: 'achRow bnRow' + (passed ? ' done' : ''), 'data-exam': String(e.to) }, h('span', { class: 'achIco' }, passed ? '✅' : isNext ? '📝' : '🔒'),
        h('div', { class: 'achMid' }, h('div', { class: 'jmTop' }, h('b', {}, `${e.name} → ${RANKS[e.to].name}`), h('span', {}, passed ? 'Passed' : `Lv ${lvl}`)),
          h('div', { class: 'd' }, `${EX.npcName(e.proctor)} · ${e.kills} enemies · ${e.task.label} · duel ${e.duel.name} (Lv ${e.duel.level})`),
          h('div', { class: 'achRw' }, `Reward: 💰 ${e.ryo} · ${e.xp} XP${e.title ? ' · title "' + e.title + '"' : ''} · rank ${RANKS[e.to].name}`)),
        isNext && !a ? h('button', { class: 'btn small' + (ok ? ' primary' : ''), 'data-exam-start': String(e.to), disabled: ok ? null : 'disabled', onclick: () => { const why = EX.startExam(p); if (why) bus.emit('toast', { text: why, kind: 'warn' }); else app.autosave(); refresh(); } }, 'Start') : null));
    }
    el.append(ls);
  },

  craft(app, el, refresh) {
    // v1.116 crafting: recipes + gear upgrades
    const p = app.profile; C.ensureCraft(p);
    const need = (needs, ryo) => h('div', { class: 'achRw' }, [...Object.entries(needs).filter(([, v]) => v > 0).map(([k, v]) => `${ITEMS[k].icon} ${ITEMS[k].name} ${p.inventory[k] || 0}/${v}`), ryo ? `💰 ${p.ryo}/${ryo}` : ''].filter(Boolean).join('   '));
    el.append(h('div', { class: 'muted', style: { marginBottom: '6px' } }, 'Materials: ' + C.MATERIALS.map(k => `${ITEMS[k].icon} ${p.inventory[k] || 0}`).join('  ·  ') + '. Rogues drop steel scrap, bosses drop fangs and ore, herbs grow in the forest.'));
    const rs = h('div', { class: 'achSec' }, h('h3', {}, 'Recipes'));
    for (const r of C.RECIPES) {
      const it = ITEMS[r.out]; const lock = r.minLevel && p.level < r.minLevel; const ok = !lock && C.canPay(p, r.needs, r.ryo);
      rs.append(h('div', { class: 'achRow bnRow', 'data-recipe': r.id }, h('span', { class: 'achIco' }, it.icon),
        h('div', { class: 'achMid' }, h('div', { class: 'jmTop' }, h('b', {}, `${it.name}${r.n > 1 ? ' ×' + r.n : ''}`), h('span', {}, lock ? `🔒 Lv ${r.minLevel}` : '')), h('div', { class: 'd' }, r.desc), need(r.needs, r.ryo)),
        h('button', { class: 'btn small' + (ok ? ' primary' : ''), 'data-craft': r.id, disabled: ok ? null : 'disabled', onclick: () => { const why = C.craft(p, r.id, S.addItem); if (why) bus.emit('toast', { text: why, kind: 'warn' }); else { sfx.levelup(); bus.emit('toast', { text: `🔨 Crafted ${it.name}${r.n > 1 ? ' ×' + r.n : ''}`, kind: 'good' }); app.autosave(); } refresh(); } }, 'Craft')));
    }
    el.append(rs);
    const gear = [...new Set([...Object.keys(p.inventory), ...Object.values(p.equipment || {}).filter(Boolean)])].filter(id => ITEMS[id] && ITEMS[id].kind === 'equip');
    const us = h('div', { class: 'achSec' }, h('h3', {}, 'Upgrade gear (+1 to +5)'));
    if (!gear.length) us.append(h('div', { class: 'muted' }, 'You have no gear yet.'));
    for (const id of gear) {
      const it = ITEMS[id]; const l = C.upgOf(p, id); const max = l >= C.UPG_MAX; const c = C.upgCost(l); const ok = !max && C.canPay(p, c.needs, c.ryo);
      const nb = C.upgBonus(p, id, it.bonus || {}); const stat = Object.entries(nb).map(([k, v]) => `+${v} ${k.toUpperCase()}`).join(', ');
      us.append(h('div', { class: 'achRow bnRow', 'data-upg': id }, h('span', { class: 'achIco' }, it.icon),
        h('div', { class: 'achMid' }, h('div', { class: 'jmTop' }, h('b', {}, `${it.name}${l ? ' +' + l : ''}`), h('span', {}, max ? 'MAX' : `→ +${l + 1}`)), h('div', { class: 'd' }, `Now: ${stat}`), max ? null : need(c.needs, c.ryo)),
        max ? null : h('button', { class: 'btn small' + (ok ? ' primary' : ''), 'data-up': id, disabled: ok ? null : 'disabled', onclick: () => { const why = C.upgrade(p, id); if (why) bus.emit('toast', { text: why, kind: 'warn' }); else { sfx.levelup(); bus.emit('toast', { text: `⬆ ${it.name} is now +${C.upgOf(p, id)}`, kind: 'good' }); app.autosave(); } refresh(); } }, 'Upgrade')));
    }
    el.append(us);
  },

  bounties(app, el, refresh) {
    // v1.116 bounty board: one active contract at a time; hunter rank from bounty points
    const p = app.profile; B.ensureBounty(p); const hr = B.hunterRank(p); const line = B.bountyLine(p);
    el.append(h('div', { class: 'bnHead' },
      h('div', { class: 'jmTop' }, h('b', {}, `🎯 ${hr.name}`), h('span', {}, hr.next == null ? `${hr.pts} pts · max rank` : `${hr.pts} / ${hr.next} pts → ${hr.nextName}`)),
      h('div', { class: 'jmBar' }, h('i', { style: { width: (hr.next == null ? 100 : Math.round((hr.pts - hr.floor) / (hr.next - hr.floor) * 100)) + '%', background: '#e8b931' } })),
      line ? h('div', { class: 'bnActive' }, h('span', {}, `Active: ${line.def.tier}-Rank · ${line.def.name} · ${line.prog}/${line.need}`), h('button', { class: 'btn small danger', 'data-bounty-drop': '1', onclick: () => { B.dropBounty(p); sfx.ui(); app.autosave(); refresh(); } }, 'Drop')) : h('div', { class: 'muted' }, 'No active bounty. Take one contract below.')));
    const groups = [['named', 'Wanted Rogues'], ['sweep', 'Rogue Sweeps'], ['boss', 'Boss Contracts'], ['player', 'Player Contracts']];
    for (const [kind, label] of groups) {
      const sec = h('div', { class: 'achSec' }, h('h3', {}, label));
      for (const def of B.BOUNTIES.filter(b => b.kind === kind)) {
        const st = B.bountyStatus(p, def); const done = p.bounty.done[def.id] || 0; const r = def.soon ? null : B.rewardFor(p, def);
        sec.append(h('div', { class: 'achRow bnRow' + (done ? ' done' : ''), 'data-bounty': def.id },
          h('span', { class: 'bnTier', style: { color: B.BOUNTY_TIERS[def.tier], borderColor: B.BOUNTY_TIERS[def.tier] } }, def.tier),
          h('div', { class: 'achMid' }, h('div', { class: 'jmTop' }, h('b', {}, def.name), h('span', {}, def.soon ? 'Coming in a later update' : st === 'active' ? 'ACTIVE' : st === 'locked' ? `🔒 Lv ${def.minLevel}` : done ? `Cleared ×${done}` : '')),
            h('div', { class: 'd' }, def.desc + (def.kind === 'named' ? ` Lv ${def.level} target.` : '') + (def.soon ? ' Needs player-vs-player combat, which is coming in a later update.' : '')),
            r ? h('div', { class: 'achRw' }, `💰 ${r.ryo} ryo   ✨ ${r.xp} XP   🎯 ${r.pts} pts${!r.first && def.kind === 'named' ? '   (repeat: half reward)' : ''}`) : null),
          st === 'available' && !line ? h('button', { class: 'btn small primary', 'data-take': def.id, onclick: () => { const why = B.acceptBounty(p, def.id); if (why) bus.emit('toast', { text: why, kind: 'warn' }); else { sfx.ui(); bus.emit('toast', { text: `🎯 Bounty taken: ${def.name}`, kind: 'good' }); app.autosave(); } refresh(); } }, 'Take') : null));
      }
      el.append(sec);
    }
  },

  achievements(app, el, refresh) {
    // v1.116: every achievement with live progress, grouped by category; titles earned here can be equipped
    const p = app.profile; checkAchievements(p);
    const got = ACHIEVEMENTS.filter(a => p.ach[a.id]).length;
    el.append(h('div', { class: 'achHead' }, h('div', {}, h('b', {}, `${got} / ${ACHIEVEMENTS.length}`), h('span', { class: 'muted' }, ' achievements unlocked')), h('div', { class: 'achBarBig' }, h('i', { style: { width: Math.round(got / ACHIEVEMENTS.length * 100) + '%' } }))));
    const owned = p.titlesOwned || [];
    el.append(h('div', { class: 'achTitles' }, h('b', {}, 'Title'), owned.length ? null : h('span', { class: 'muted' }, ' Earn exclusive titles from achievements below.'),
      ...(owned.length ? ['', ...owned] : []).map(t => h('button', { class: 'chip' + ((p.title || '') === t ? ' on' : ''), onclick: () => { p.title = t; sfx.ui(); bus.emit('stats'); app.autosave(); refresh(); } }, t || 'None'))));
    for (const [cat, label, icon] of ACH_CATS) {
      const list = ACHIEVEMENTS.filter(a => a.cat === cat); if (!list.length) continue;
      const n = list.filter(a => p.ach[a.id]).length;
      const sec = h('div', { class: 'achSec' }, h('h3', {}, `${icon} ${label}`, h('span', { class: 'muted' }, `  ${n}/${list.length}`)));
      for (const a of list) { const pr = achProgress(p, a); const r = a.reward || {};
        sec.append(h('div', { class: 'achRow' + (pr.done ? ' done' : '') },
          h('span', { class: 'achSt' }, pr.done ? '✔' : '🔒'),
          h('div', { class: 'achMid' }, h('div', { class: 'jmTop' }, h('b', {}, a.name), h('span', {}, pr.done ? 'Unlocked' : `${pr.cur} / ${pr.need}`)), h('div', { class: 'd' }, a.desc),
            pr.done ? null : h('div', { class: 'jmBar' }, h('i', { style: { width: Math.round(pr.cur / pr.need * 100) + '%' } })),
            h('div', { class: 'achRw' }, [r.ryo ? `💰 ${r.ryo} ryo` : '', r.title ? `🎖 Title “${r.title}”` : ''].filter(Boolean).join('   ')))));
      }
      el.append(sec);
    }
  },
  inventory(app, el, refresh) {
    // v4: compact grid of item cells (icon, count, one quick action); tap a cell for its details + every action
    const p = app.profile;
    const actsFor = (id, small) => { const it = ITEMS[id]; const equipped = Object.values(p.equipment).includes(id); const acts = []; const cls = 'btn small' + (small ? ' tiny' : '');
      if (it.vx && it.use) acts.push(h('button', { class: cls + ' primary', onclick: (e) => { e.stopPropagation(); app.game.vx.useItem(id); refresh(); } }, 'Use')); // 1.2 village consumables
      if (id === 'healpill' || id === 'chakrapill') acts.push(h('button', { class: cls + ' primary', onclick: (e) => { e.stopPropagation(); app.game.player.usePill(id); refresh(); } }, 'Use'));
      if (it.kind === 'scroll') acts.push(h('button', { class: cls + ' primary', onclick: (e) => { e.stopPropagation(); const msg = S.readScroll(p, id); if (msg) { bus.emit('toast', { text: msg, kind: 'good' }); sfx.levelup(); } refresh(); app.autosave(); } }, 'Read'));
      if (it.kind === 'elspin') acts.push(h('button', { class: cls + ' primary', onclick: (e) => { e.stopPropagation(); openElementRoll(app, refresh); } }, small ? 'Roll' : 'Element roll')); // v1.120
      if (it.kind === 'spin') acts.push(h('button', { class: cls + ' primary', onclick: (e) => { e.stopPropagation(); openReroll(app, refresh); } }, small ? 'Reroll' : 'Reroll clan'));
      if (it.kind === 'equip') acts.push(h('button', { class: cls + (equipped ? '' : ' primary'), onclick: (e) => { e.stopPropagation(); S.equip(p, id); app.game.player.refreshStats(false); sfx.ui(); refresh(); } }, equipped ? 'Unequip' : 'Equip'));
      return acts; };
    const eq = h('div', { class: 'eqslots' }, ...['weapon', 'armor', 'feet', 'head', 'face', 'shoulder', 'arms', 'back'].map(s => { const id = p.equipment[s]; const it = id && ITEMS[id]; return h('div', { class: 'eqslot' + (it ? ' full' : ''), title: it ? it.name : 'empty' }, h('b', {}, s), it ? h('span', { class: 'eqIc' }, it.icon) : h('span', { class: 'eqIc muted' }, '—'), h('span', { class: 'eqNm', style: it ? { color: rar(it).color } : {} }, it ? it.name : 'empty')); }));
    const grid = h('div', { class: 'grid invGrid' });
    const detail = h('div', { class: 'invDetail', id: 'invDetail' });
    const cat = app._invCat || 'all', srt = app._invSort || 'rarity';
    const ids = Object.keys(p.inventory).filter(k => p.inventory[k] > 0 && ITEMS[k] && (cat === 'all' || itemCat(ITEMS[k]) === cat))
      .sort((a, b) => srt === 'name' ? ITEMS[a].name.localeCompare(ITEMS[b].name) : srt === 'count' ? p.inventory[b] - p.inventory[a] : rarIdx(ITEMS[b]) - rarIdx(ITEMS[a]));
    const filt = h('div', { class: 'invFilt' }, h('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'Category' }, ITEM_CATS.map(([id, nm]) => h('button', { class: 'chip' + (cat === id ? ' on' : ''), 'data-icat': id, onclick: () => { app._invCat = id; sfx.ui(); refresh(); } }, nm))),
      h('div', { class: 'chips', 'aria-label': 'Sort' }, h('span', { class: 'muted' }, 'Sort'), [['rarity', 'Rarity'], ['name', 'Name'], ['count', 'Count']].map(([id, nm]) => h('button', { class: 'chip' + (srt === id ? ' on' : ''), 'data-isort': id, onclick: () => { app._invSort = id; sfx.ui(); refresh(); } }, nm))));
    const sel = app._invSel && ids.includes(app._invSel) ? app._invSel : ids[0];
    function showDetail(id) {
      app._invSel = id; clear(detail); grid.querySelectorAll('.tile').forEach(t => t.classList.toggle('sel', t.dataset.item === id)); if (!id) { detail.append(h('p', { class: 'muted' }, 'Your pouch is empty.')); return; }
      const it = ITEMS[id], r = rar(it); const equipped = Object.values(p.equipment).includes(id);
      detail.append(...[h('div', { class: 'dIc' }, it.icon), h('div', { class: 'dNm', style: { color: r.color } }, it.name), h('div', { class: 'dMeta' }, `${r.name} · ×${p.inventory[id]}${equipped ? ' · equipped' : ''}${it.slot ? ' · ' + it.slot : ''}`),
        h('p', { class: 'dDesc' }, it.desc), it.bonus ? h('p', { class: 'dBonus' }, Object.entries(it.bonus).map(([k, v]) => `+${v} ${k.toUpperCase()}`).join(' · ')) : null, h('div', { class: 'row' }, actsFor(id, false))].filter(Boolean));
    }
    if (!ids.length) grid.append(h('p', { class: 'muted' }, 'Your pouch is empty.'));
    for (const id of ids) {
      const it = ITEMS[id]; const r = rar(it); const equipped = Object.values(p.equipment).includes(id);
      grid.append(h('div', { class: 'tile inv', 'data-item': id, role: 'button', tabindex: '0', 'aria-label': it.name, style: { borderColor: r.color + '99' }, onclick: () => { sfx.ui(); showDetail(id); } },
        h('div', { class: 'ic' }, it.icon), h('span', { class: 'cnt' }, '×' + p.inventory[id]), equipped ? h('span', { class: 'eqd' }, 'E') : null,
        h('div', { class: 'nm', style: { color: r.color } }, it.name), h('div', { class: 'row' }, actsFor(id, true))));
    }
    el.append(h('div', { class: 'invTop' }, h('b', {}, `${p.ryo} ryo`), h('span', { class: 'muted' }, ' · shop: Old Man Tetsu in the village')), eq, filt, h('div', { class: 'invWrap' }, grid, detail));
    showDetail(sel);
  },
  stats(app, el, refresh) {
    const p = app.profile; const d = S.derived(p); const tot = S.totalAttrs(p);
    { const g = app.game, gp = g && g.powers && g.powers.status ? g.powers.status() : {}; const eq = (s) => { const it = ITEMS[p.equipment[s]]; return it ? `${it.icon} ${it.name}` : '—'; };
      let forms = []; try { forms = gp.beast ? Object.keys(FORMS).filter(k => !g.powers.formLock(k)).map(k => FORMS[k].short || FORMS[k].name) : []; } catch (e) {} if (p.powers && p.powers.sage) forms.push('Sage Mode'); if (g && g.fb && g.fb.can && g.fb.can()) forms.push('Full Beast'); const cl = CLANS[p.clan]; const rr = RARITY[cl.rarity] || {};
      const row = (k, v) => [h('b', {}, k), h('span', {}, v)];
      el.append(h('div', { class: 'chCard', id: 'chCard' }, charPreview(app), h('div', { class: 'chInfo' },
        h('div', { class: 'chName' }, p.name, h('span', { class: 'lv' }, 'Lv ' + p.level)), h('div', { class: 'chRank' }, `${S.rankOf(p)} · ${VILLAGES[p.village].full}`),
        h('div', { class: 'kv' }, ...row('Clan', h('span', { style: { color: rr.color || cl.color } }, `${cl.name} · ${cl.rarity}`)), ...row('Elements', h('span', { 'data-chel': '1' }, ...natureText(p))), ...row('Weapon', eq('weapon')), ...row('Armor', eq('armor')),
          ...row('Dojutsu', (gp.eyes || []).map(e => e.name || e).join(', ') || 'none'), ...row('Tailed beast', gp.beast ? `${gp.beast} · sync ${gp.sync || 0}` : 'none'),
          ...row('Transformations', forms.length ? forms.join(', ') : 'none yet'), ...row('Titles', (p.titlesOwned || []).length ? (p.titlesOwned || []).join(' · ') : 'none yet')),
        h('button', { class: 'btn small', id: 'chLook', onclick: () => app.editLook() }, 'Change appearance')))); }
    el.append(h('div', { class: 'kv' }, h('b', {}, 'Name'), p.name, h('b', {}, 'Rank'), `${S.rankOf(p)} · Level ${p.level}`, p.title ? h('b', {}, 'Title') : null, p.title || null, h('b', {}, 'XP'), `${p.xp} / ${S.xpForLevel(p.level)}`, h('b', {}, 'Clan / Village'), `${CLANS[p.clan].name} · ${VILLAGES[p.village].full}`, h('b', {}, 'Rogues defeated'), String(p.kills - p.bossKills), h('b', {}, 'Bosses defeated'), String(p.bossKills)),
      h('h3', {}, `Attributes `, h('span', { class: 'pill', style: { background: p.points ? '#ff7a2f' : '' } }, `${p.points} points to spend`)),
      h('div', { id: 'spAmtRow', style: { display: 'flex', flexWrap: 'wrap', gap: '.4rem', alignItems: 'center', margin: '.3rem 0 .6rem' } }, h('span', { class: 'muted' }, 'Spend per click:'), ...[1, 5, 10, 'max'].map(a => h('button', { class: 'chip' + (SPA === a ? ' on' : ''), 'data-amt': a, onclick: () => { SPA = a; sfx.ui(); refresh(); } }, a === 'max' ? 'Max' : '+' + a)),
        h('input', { id: 'spAmt', type: 'number', min: 1, inputmode: 'numeric', placeholder: 'any', value: typeof SPA === 'number' && ![1, 5, 10].includes(SPA) ? SPA : null, style: { width: '5.5em' }, 'aria-label': 'Points per click', oninput: e => { const v = Math.floor(+e.target.value); if (v > 0) SPA = v; } })));
    const info = { str: ['STR', 'Strength — melee and heavy damage'], chk: ['CHAKRA', 'Chakra — max chakra, regen, jutsu damage'], agi: ['AGI', 'Agility — speed, stamina, crit chance'], vit: ['VIT', 'Vitality — max health, stamina regen'] };
    for (const k of ['str', 'chk', 'agi', 'vit']) {
      const bonus = tot[k] - p.attrs[k];
      el.append(h('div', { class: 'statRow' }, h('div', {}, h('b', {}, info[k][0]), h('div', { class: 'muted', style: { fontSize: '.85rem' } }, info[k][1])), h('span', { class: 'v' }, String(p.attrs[k]), bonus ? h('span', { style: { color: '#4fd16a', fontSize: '.8rem' } }, ` +${bonus}`) : ''),
        h('button', { class: 'btn small primary', 'data-attr': k, disabled: p.points <= 0, 'aria-label': 'Add points to ' + info[k][0], onclick: () => { try { if (S.spendPoint(p, k, SPA === 'max' ? p.points : SPA)) { app.game.player.refreshStats(false); sfx.ui(); } } catch (e) { console.warn('spend', e); } refresh(); } }, SPA === 'max' ? '+Max' : '+' + (SPA === 1 ? '' : SPA))));
    }
    el.append(h('h3', {}, 'Derived'), h('div', { class: 'kv' }, h('b', {}, 'Health'), String(d.maxHp), h('b', {}, 'Chakra'), `${d.maxChakra} (+${d.chakraRegen.toFixed(1)}/s)`, h('b', {}, 'Stamina'), String(d.maxStamina), h('b', {}, 'Melee power'), `×${d.meleeMul.toFixed(2)}`, h('b', {}, 'Jutsu power'), `×${d.jutsuMul.toFixed(2)}`, h('b', {}, 'Crit chance'), `${Math.round(d.crit * 100)}%`, h('b', {}, 'Move speed'), `${d.speed.toFixed(1)} m/s${d.speedCapped ? ` (capped at ${S.MOVE_CAP})` : ''}`, d.armor ? h('b', {}, 'Damage reduction') : null, d.armor ? `${Math.round(d.armor * 100)}%` : null),
      h('div', { style: { marginTop: '1rem' } }, h('button', { class: 'btn small', onclick: () => app.editLook() }, 'Change appearance')));
  },
  jutsu(app, el, refresh) {
    const p = app.profile; const pl = app.game.player;
    el.append(h('p', { class: 'muted' }, 'Your 10 jutsu slots. Cast with keys 1-9 and 0 (or the jutsu buttons on touch; ⇆ flips to slots 6-10). Chakra regenerates over time; chakra pills restore it fast.'));
    const g = h('div', { class: 'grid' });
    p.jutsuSlots.forEach((id, i) => { const j = JUTSU[id]; if (!j) return g.append(h('div', { class: 'tile', 'data-empty': i + 1 }, h('div', { class: 't' }, '·', h('span', { class: 'pill' }, 'Slot ' + (i + 1))), h('div', { class: 'd muted' }, 'Empty: pick a jutsu below'))); const js = S.jutsuStat(p, id); g.append(h('div', { class: 'tile' }, h('div', { class: 't' }, h('span', { style: { fontSize: '1.4rem' } }, j.icon), j.name, h('span', { class: 'pill' }, 'Slot ' + (i + 1)), h('button', { class: 'btn small', title: 'Unequip', 'data-unslot': i + 1, onclick: () => { p.jutsuSlots[i] = null; sfx.ui(); app.autosave(); refresh(); } }, '✕')), h('div', { class: 'd' }, `${j.nature} · ${j.type}`), h('div', { class: 'd' }, j.desc), h('div', { class: 'd' }, `Cost ${js.cost} chakra · Cooldown ${js.cooldown}s${pl.cool[id] > 0 ? ` · ready in ${Math.ceil(pl.cool[id])}s` : ' · ready'}`), masteryBar(js.mastery))); });
    el.append(g);
    el.append(masteryList(p));
    const extra = S.knownJutsu(p).filter(id => !p.jutsuSlots.includes(id));
    if (extra.length) {
      el.append(h('h3', {}, 'Other jutsu you know'), h('p', { class: 'muted' }, 'Put one on any slot (1-10).'));
      const g2 = h('div', { class: 'grid' });
      for (const id of extra) { const j = JUTSU[id]; g2.append(h('div', { class: 'tile' }, h('div', { class: 't' }, h('span', { style: { fontSize: '1.4rem' } }, j.icon), j.name), h('div', { class: 'd' }, j.desc),
        h('div', { class: 'row' }, p.jutsuSlots.map((_, i) => h('button', { class: 'btn small', 'data-slot': `${id}:${i}`, onclick: () => { p.jutsuSlots[i] = id; sfx.ui(); app.autosave(); refresh(); } }, i < 4 ? 'Slot ' + (i + 1) : String(i + 1)))))); }
      el.append(g2);
    }
  },
  clan(app, el, refresh) {
    // v1.116 Clan & Bloodline: mastery, techniques, clan missions, awakening quest (ui/progressUi.js), then reroll + other clans
    const p = app.profile; const c = CLANS[p.clan];
    PG.clanView(app, el, refresh, (el2) => el2.append(
      h('div', { class: 'tile', style: { marginTop: '.6rem' } }, h('div', { class: 't' }, '🎲 Clan Spin Scrolls · ', h('span', { class: 'pill' }, '×' + S.invCount(p, 'clanspin'))), h('div', { class: 'd' }, `Reroll your clan at the same odds as a new character. You earn one at every rank-up; Old Man Tetsu sells them for ${SPIN_PRICE} ryo. Mastery is kept per clan, so coming back to a clan keeps its progress.`),
        h('div', { class: 'row' }, h('button', { class: 'btn small primary', id: 'btnReroll', disabled: S.invCount(p, 'clanspin') <= 0, onclick: () => openReroll(app, refresh) }, 'Reroll clan'))), elementTile(app, refresh), // v1.120 element roll
      h('h3', {}, 'Other clans'), h('div', { class: 'grid' }, ...Object.values(CLANS).filter(x => x.id !== c.id && !x.hid && !(x.ck && !CK_LIVE[x.id])).map(x => h('div', { class: 'tile' }, h('div', { class: 't', style: { color: x.color } }, x.name, h('span', { class: 'pill' }, x.rarity)), h('div', { class: 'd' }, x.passive.name + ': ' + x.passive.desc))))));
  },
  eyes(app, el, refresh) { PG.eyesView(app, el, refresh); susPanel(app, el); }, // v1.116 dojutsu evolution
  beast(app, el, refresh) { PG.beastView(app, el, refresh); }, // v1.116 tailed beast synchronization
  elements(app, el, refresh) { PG.elementsView(app, el, refresh); }, // v1.116 element mastery
  rin(app, el, refresh) {
    const p = app.profile; const g = app.game; const pl = g.player; const rs = g.rin.status(); const st = rs.stage; const known = new Set(S.knownJutsu(p));
    el.append(h('div', { class: 'rinHead' }, h('div', { class: 'rinSigil' }, '輪'), h('div', {}, h('h3', { style: { color: '#ff3a5a', margin: 0 } }, 'Rin Clan · 輪一族'),
      h('div', { class: 'muted' }, p.rin.heritage ? 'Heritage discovered. You are one of the last of the Cycle.' : 'Your heritage is still hidden. Take “Blood That Remembers” at the Mission Board.'))));
    // eye
    const eyeT = h('div', { class: 'tile rinEye' }, h('div', { class: 't' }, h('i', { class: 'eyeDot', style: { background: (p.rin.eye && p.rin.eye.c1) || '#e0102c', boxShadow: `0 0 0 3px ${(p.rin.eye && p.rin.eye.c2) || '#4a1080'}` } }), 'Rinshōgan · 輪照眼 ', h('span', { class: 'pill' }, st ? `Stage ${st} · ${RIN_EYE.rinshogan.stageNames[st - 1]}` : 'Dormant')));
    for (let i = 1; i <= 4; i++) { const S2 = RIN_STAGES[i]; const m = RIN_MISSIONS.find(x => x.id === 'rin' + (i === 1 ? 1 : i + 1));
      eyeT.append(h('div', { class: 'd rinStage' + (st >= i ? ' on' : '') }, h('b', {}, `${st >= i ? '✔' : '🔒'} ${i} · ${S2.name}: `), S2.fx.join(' · '), st < i ? h('span', { class: 'muted' }, ` — unlocks with “${m.title}”${m.minLevel ? ` (level ${m.minLevel}+)` : ''}`) : null)); }
    el.append(eyeT);
    // techniques
    el.append(h('h3', {}, 'Rin techniques'), h('p', { class: 'muted' }, 'Put learned techniques on the Rin bar (Shift+1–4, or the crimson buttons on touch). They also fit normal jutsu slots in the Jutsu tab.'));
    const grid = h('div', { class: 'grid' });
    for (const [id, j] of Object.entries(RIN_JUTSU)) {
      const learned = known.has(id); const ready = learned && j.rinStage <= st; const js = S.jutsuStat(p, id);
      grid.append(h('div', { class: 'tile rinTech' + (learned ? '' : ' locked') }, h('div', { class: 't' }, h('span', { style: { fontSize: '1.4rem' } }, j.icon), j.name, h('span', { class: 'pill' }, learned ? (ready ? 'Learned' : `Needs stage ${j.rinStage}`) : '🔒')),
        h('div', { class: 'd' }, j.desc), h('div', { class: 'd muted' }, `Cost ${js.cost} chakra · Cooldown ${js.cooldown}s${j.rinStage ? ` · Rinshōgan stage ${j.rinStage}` : ''}${learned ? '' : ' · ' + j.learn}`),
        learned ? h('div', { class: 'row' }, [0, 1, 2, 3].map(i => h('button', { class: 'btn small' + (p.rin.slots[i] === id ? ' primary' : ''), 'data-rinslot': `${id}:${i}`, onclick: () => { const o = p.rin.slots.indexOf(id); if (o >= 0) p.rin.slots[o] = p.rin.slots[i] === id ? null : p.rin.slots[i]; p.rin.slots[i] = id; sfx.ui(); app.autosave(); refresh(); } }, 'Rin ' + (i + 5)))) : null));
    }
    el.append(grid);
    // Divine Origin
    el.append(h('div', { class: 'tile rinOrigin', style: { marginTop: '.8rem' } }, h('div', { class: 't' }, '神 Divine Origin ', h('span', { class: 'pill' }, rs.canOrigin ? (rs.origin > 0 ? `ACTIVE ${Math.ceil(rs.origin)}s` : rs.originCd > 0 ? `recharging ${Math.ceil(rs.originCd)}s` : 'Ready · press T') : '🔒 Locked')),
      h('div', { class: 'd' }, DIVINE_ORIGIN.desc), h('div', { class: 'd muted' }, rs.canOrigin ? `Key ${app.settings.keys.origin.replace('Key', '')} or the 神 button.` : 'Unlocks with the Divine Rinshōgan: complete “The Divine Cycle” (level 20+).')));
    // records
    el.append(h('h3', {}, `Ancient records (${p.rin.records.length}/${RIN_RECORDS.length})`));
    const rg = h('div', { class: 'grid' });
    for (const r of RIN_RECORDS) { const read = p.rin.records.includes(r.id);
      rg.append(h('div', { class: 'tile' }, h('div', { class: 't' }, read ? '📜 ' + r.title : '🔒 Unread record'), h('div', { class: 'd' }, read ? r.text : (r.id === 'rec5' ? 'Somewhere along the river road, east of the water.' : 'Somewhere in the temple ruins far north-west.')))); }
    el.append(rg, h('p', { class: 'muted', style: { marginTop: '.8rem' } }, 'Lore: the Rin predate the five great nations. Every legendary clan feared them, and they were hunted almost to extinction. The temple lies far north-west, past the Whispering Forest.'));
  },
  missions(app, el, refresh) {
    const p = app.profile; const RC = { D: '#4fa3ff', C: '#4fd16a', B: '#b46bff', A: '#ff9f2e', S: '#ff4a5a' };
    const ICON = { kill: '⚔️', collect: '🎒', talk: '💬', train: '🥋', jutsu: '🌀', read: '📜', chain: '🐉' };
    const TYPE = { kill: 'Combat', collect: 'Delivery', talk: 'Errand', train: 'Training', jutsu: 'Jutsu', read: 'Lore', chain: 'Quest chain' };
    const mcat = (m) => m.vx ? 'village' : m.repeat ? 'daily' : m.clan ? 'clan' : m.type === 'chain' || m.rank === 'S' ? 'special' : m.req || /kurogane|kage|severed|boss/.test(m.id) ? 'main' : m.type === 'kill' && 'AB'.includes(m.rank) ? 'boss' : 'side';
    const mc = app.missionCat || 'all';
    const all = MISSIONS.map(m => ({ m, st: S.missionStatus(p, m), pr: S.missionProgress(p, m.id) })).filter(x => x.st !== 'hidden' && (mc === 'all' || mcat(x.m) === mc));
    const tab = app.missionTab || 'available';
    const cnt = { available: all.filter(x => x.st === 'available').length, active: all.filter(x => x.st === 'active').length, locked: all.filter(x => x.st === 'locked').length, done: all.filter(x => x.st === 'done').length };
    const list = all.filter(x => x.st === tab).sort((a, b) => 'DCBAS'.indexOf(a.m.rank) - 'DCBAS'.indexOf(b.m.rank));
    if (!app.missionSel || !list.some(x => x.m.id === app.missionSel)) app.missionSel = list[0] ? list[0].m.id : null;
    const sel = all.find(x => x.m.id === app.missionSel);
    const lockTxt = (m) => m.reqText || (m.req && !p.missions.done.includes(m.req) ? `Finish “${(MISSIONS.find(x => x.id === m.req) || {}).title}” first` : m.reqRank ? `Requires ${m.reqRank} rank` : `Requires level ${m.minLevel}`);
    const wrap = h('div', { class: 'mb2' });
    wrap.append(h('div', { class: 'mb2Head' }, h('div', { class: 'mb2Title' }, '📜 MISSION BOARD'), h('div', { class: 'mb2Sub' }, 'Take on missions, earn rewards, become a legend.'),
      h('div', { class: 'mb2Res' }, h('span', {}, `💰 ${p.ryo.toLocaleString()}`), h('span', {}, `⭐ Lv ${p.level}`))),
      h('div', { class: 'chips mCats', 'aria-label': 'Mission category' }, [['all', 'All'], ['village', 'Village'], ['main', 'Main'], ['side', 'Side'], ['daily', 'Daily'], ['clan', 'Clan'], ['boss', 'Boss'], ['special', 'Special']].map(([k, n]) => h('button', { class: 'chip' + (mc === k ? ' on' : ''), 'data-mcat': k, onclick: () => { app.missionCat = k; app.missionSel = null; sfx.ui(); refresh(); } }, n)),
        h('button', { class: 'chip', 'data-mcat': 'exams', onclick: () => { sfx.ui(); const t = document.querySelector('[data-tab=exams], [data-sub=exams]'); if (t) t.click(); } }, 'Rank exams →')));
    const tabs = [['available', 'Available', '🧭'], ['active', 'Active', '⚔️'], ['locked', 'Locked', '🔒'], ['done', 'Completed', '✔']];
    const side = h('div', { class: 'mb2Tabs' }, ...tabs.map(([k, t, ic]) => h('button', { class: 'mb2Tab' + (tab === k ? ' on' : ''), 'data-mtab': k, onclick: () => { app.missionTab = k; app.missionSel = null; sfx.ui(); refresh(); } }, h('span', { class: 'ic' }, ic), h('span', {}, t), h('b', {}, String(cnt[k])))));
    const rows = h('div', { class: 'mb2List' });
    if (!list.length) rows.append(h('div', { class: 'mb2Empty' }, tab === 'active' ? 'No active missions. Accept one from Available.' : tab === 'done' ? 'Nothing completed yet.' : tab === 'locked' ? 'Nothing locked right now.' : 'You have taken every mission on the board.'));
    for (const { m, st, pr } of list) {
      const pct = st === 'active' && pr ? Math.min(100, pr.progress / m.count * 100) : 0;
      rows.append(h('button', { class: 'mb2Row' + (app.missionSel === m.id ? ' on' : ''), 'data-mission': m.id, style: { '--rc': RC[m.rank] || '#888' }, onclick: () => { app.missionSel = m.id; sfx.ui(); refresh(); } },
        h('span', { class: 'mb2Rank' }, m.rank),
        h('span', { class: 'mb2Info' }, h('b', {}, m.title), h('small', {}, `${ICON[m.type] || '📜'} ${TYPE[m.type] || 'Mission'}${m.repeat ? ' · 🔁 Repeatable' : ''}${st === 'active' ? ` · ${pr.progress}/${m.count}` : ''}`), st === 'active' ? h('span', { class: 'mb2Mini' }, h('i', { style: { width: pct + '%' } })) : null),
        h('span', { class: 'mb2Rw' }, `💰 ${m.ryo}`)));
    }
    const det = h('div', { class: 'mb2Det' });
    if (sel) {
      const { m, st, pr } = sel; const runs = m.repeat ? (p.missions.runs || {})[m.id] || 0 : 0;
      det.style.setProperty('--rc', RC[m.rank] || '#888');
      det.append(h('div', { class: 'mb2DH' }, h('span', { class: 'mb2Rank big' }, m.rank), h('div', {}, h('div', { class: 'mb2DT' }, m.title), h('div', { class: 'mb2DS' }, `${m.rank}-Rank · ${TYPE[m.type] || 'Mission'}${m.repeat ? ` · 🔁 Repeatable${runs ? ' ×' + runs : ''}` : ''}${m.clan === 'rin' ? ' · Rin bloodline' : ''}`))),
        h('div', { class: 'mb2Sec' }, 'DESCRIPTION'), h('p', { class: 'mb2Desc' }, m.desc),
        h('div', { class: 'mb2Sec' }, 'OBJECTIVE'),
        h('div', { class: 'mb2Obj' }, h('span', {}, (ICON[m.type] || '📜') + ' ' + (m.type === 'kill' ? (m.target === 'boss' ? 'Defeat Kurogane' : m.target === 'rogue' ? 'Defeat rogue ninja' : 'Defeat the targets') : m.type === 'collect' ? 'Collect and deliver' : m.type === 'train' ? 'Hit the training dummies' : m.type === 'jutsu' ? 'Cast jutsu' : m.type === 'talk' ? 'Find and talk to them' : m.type === 'chain' ? 'Complete the quest chain' : 'Complete the task')), h('b', {}, st === 'active' ? `${pr.progress} / ${m.count}` : st === 'done' ? '✔' : `0 / ${m.count}`)),
        st === 'active' ? h('div', { class: 'mbBar' }, h('i', { style: { width: Math.min(100, pr.progress / m.count * 100) + '%' } }), h('span', {}, `${pr.progress} / ${m.count}`)) : null,
        h('div', { class: 'mb2Sec' }, 'REWARDS'),
        h('div', { class: 'mb2Rews' }, m.type === 'chain' ? h('div', { class: 'mb2Rew' }, h('span', {}, '🐉'), h('small', {}, 'Tailed beast')) : [h('div', { class: 'mb2Rew' }, h('span', {}, '✨'), h('b', {}, String(m.xp)), h('small', {}, 'XP')), h('div', { class: 'mb2Rew' }, h('span', {}, '💰'), h('b', {}, String(m.ryo)), h('small', {}, 'Ryo')), m.reward ? h('div', { class: 'mb2Rew' }, h('span', {}, '🎁'), h('small', {}, m.reward)) : null]),
        st === 'locked' ? h('div', { class: 'mb2Lock' }, '🔒 ' + lockTxt(m)) : null,
        h('div', { class: 'mb2Acts' },
          st === 'available' ? h('button', { class: 'btn primary mb2Go', 'data-accept': m.id, onclick: () => { S.acceptMission(p, m.id); app.missionTab = 'active'; sfx.ui(); app.autosave(); if (m.type === 'chain') { app.openMenu('beast'); return; } refresh(); } }, m.type === 'chain' ? 'ACCEPT · CHOOSE YOUR BEAST' : 'ACCEPT MISSION') : null,
          st === 'active' ? h('button', { class: 'btn' + (p.missions.tracked === m.id ? ' primary' : ''), onclick: () => { p.missions.tracked = m.id; sfx.ui(); refresh(); } }, p.missions.tracked === m.id ? '📍 TRACKING' : 'TRACK') : null,
          st === 'active' && m.type === 'chain' ? h('button', { class: 'btn', 'data-sbopen': '1', onclick: () => { sfx.ui(); app.openMenu('beast'); } }, '🐉 OPEN THE TRIAL') : null,
          st === 'active' ? h('button', { class: 'btn danger', 'data-abandon': m.id, onclick: () => { S.abandonMission(p, m.id); sfx.ui(); app.autosave(); refresh(); } }, 'ABANDON') : null,
          st === 'done' ? h('div', { class: 'mbDone' }, '✔ Mission complete') : null));
      for (const n of [...det.childNodes]) if (n.nodeType === 3 && n.textContent === 'null') n.remove(); // v1.117.4b: a stray "null" under non-active missions
    } else det.append(h('div', { class: 'mb2Empty' }, 'Pick a mission to see the details.'));
    const tm = p.missions.tracked && S.missionProgress(p, p.missions.tracked);
    wrap.append(h('div', { class: 'mb2Body' }, side, rows, det),
      h('div', { class: 'mb2Track' }, h('span', { class: 'lab' }, '📍 TRACKED'), tm ? [h('b', {}, `${tm.m.rank}-Rank · ${tm.m.title}`), h('span', { class: 'mbBar small' }, h('i', { style: { width: Math.min(100, tm.progress / tm.m.count * 100) + '%' } }), h('span', {}, `${tm.progress} / ${tm.m.count}`))] : h('span', { class: 'muted' }, 'No mission tracked')));
    el.append(wrap);
  },
  map(app, el) {
    if (app.game.ow && app.game.ow.on) app.game.ow.drawMap(app, el, h); else { // 1.2 open world map
    const c = h('canvas', { id: 'mapCanvas', width: 600, height: 600, 'aria-label': 'World map' }); el.append(c);
    const g = c.getContext('2d'); const W = 600; const s = W / (WORLD * 2); const X = x => (x + WORLD) * s, Z = z => (z + WORLD) * s;
    const v = VILLAGES[S.curVillage(app.profile)];
    g.fillStyle = '#5d8a4a'; g.fillRect(0, 0, W, W);
    g.fillStyle = '#7a7a72'; g.fillRect(0, 0, W, 50 * s); g.fillRect(0, W - 50 * s, W, 50 * s); g.fillRect(0, 0, 50 * s, W); g.fillRect(W - 50 * s, 0, 50 * s, W);
    g.fillStyle = '#2d5a32'; g.fillRect(X(-95), Z(-190), 190 * s, 142 * s);
    g.strokeStyle = '#3fa8e0'; g.lineWidth = 9 * s; g.beginPath(); for (let z = -200; z <= 200; z += 5) { const x = riverX(z); z === -200 ? g.moveTo(X(x), Z(z)) : g.lineTo(X(x), Z(z)); } g.stroke();
    g.fillStyle = '#' + v.dirt.toString(16).padStart(6, '0'); g.beginPath(); g.arc(X(0), Z(0), VILLAGE_R * s, 0, 7); g.fill(); g.strokeStyle = '#' + v.roof.toString(16).padStart(6, '0'); g.lineWidth = 3; g.stroke();
    g.fillStyle = '#c9a46b'; g.fillRect(X(-2.5), Z(-160), 5 * s, 122 * s);
    const label = (x, z, t, col = '#fff') => { g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(t, X(x), Z(z)); g.fillStyle = col; g.fillText(t, X(x), Z(z)); };
    const pin = (x, z, col, r = 5) => { g.fillStyle = col; g.beginPath(); g.arc(X(x), Z(z), r, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1.5; g.stroke(); };
    pin(LOC.board[0], LOC.board[1], '#ffd23a'); pin(LOC.shop[0], LOC.shop[1], '#ff8080'); pin(LOC.training[0], LOC.training[1], '#c9a46b');
    pin(LOC.campA[0], LOC.campA[1], '#ff6a4a', 6); pin(LOC.campB[0], LOC.campB[1], '#ff6a4a', 6); pin(LOC.arena[0], LOC.arena[1], '#ff2a2a', 8);
    for (const hb of app.game.herbs) if (hb.alive) pin(hb.x, hb.z, '#6dff8a', 3.5);
    label(0, 52, v.full); label(LOC.arena[0], LOC.arena[1] - 12, 'Severed Shrine (Rogue Jonin)', '#ffb0b0'); label(0, -120, 'Whispering Forest'); label(riverX(-150) + 14, -150, 'Kawa River', '#bfe6ff');
    pin(-34, 46, '#ffd86a', 6); label(-34, 40, 'Tournament Ring', '#ffe9a8'); // v1.116
    pin(SB_SHRINE[0], SB_SHRINE[1], '#c8202a', 7); label(SB_SHRINE[0], SB_SHRINE[1] - 12, 'Old Sealing Shrine', '#ffb0b0'); // v1.116 Sealed Beast trial (v1.120.24j: its real spot; off this hub map in the open world)
    if (isCel(app.profile)) { pin(CEL_SHRINE[0], CEL_SHRINE[1], '#fff1b8', 8); label(CEL_SHRINE[0], CEL_SHRINE[1] - 12, 'Celestial Shrine', '#fff1b8'); }
    if (S.rinBlood(app.profile)) { pin(RIN_LOC.temple[0], RIN_LOC.temple[1], '#e0102c', 8); label(RIN_LOC.temple[0], RIN_LOC.temple[1] - 26, 'Rin Temple Ruins', '#ff8a9a'); pin(RIN_LOC.tower[0], RIN_LOC.tower[1], '#e0102c', 5); label(RIN_LOC.tower[0], RIN_LOC.tower[1] - 9, 'Old watchtower', '#ff8a9a'); }
    label(LOC.campA[0], LOC.campA[1] - 9, 'Rogue camp', '#ffb0a0'); label(LOC.campB[0], LOC.campB[1] - 9, 'Rogue camp', '#ffb0a0'); label(130, 120, 'Hills'); label(0, 185, 'Mountains');
    const pl = app.game.player; g.save(); g.translate(X(pl.pos.x), Z(pl.pos.z)); g.rotate(Math.PI - pl.yaw); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath(); g.fill(); g.stroke(); g.restore();
    el.append(h('p', { class: 'muted', style: { textAlign: 'center' } }, 'Yellow: Mission Board · Pink: Shop · Tan: Training Ground · Green: herbs · Red: rogue camps and the shrine'));
    }
    // v4: travel between the five hidden villages (each has its own landmarks, shop and mission board)
    const here = S.curVillage(app.profile), home = app.profile.village;
    el.append(h('h3', {}, '🧭 Travel'), h('p', { class: 'muted' }, `You are in the ${VILLAGES[here].full}${here === home ? ' (home)' : ` · home: ${VILLAGES[home].name}`}. Travelling takes you to that village's gate plaza; your home village stays the same.`),
      h('div', { class: 'row travelRow', style: { display: 'flex', gap: '.4rem', flexWrap: 'wrap' } }, Object.values(VILLAGES).map(vv => h('button', { class: 'btn small' + (vv.id === here ? ' primary' : ''), 'data-travel': vv.id, disabled: vv.id === here, onclick: () => { sfx.ui(); app.closeMenu && app.closeMenu(); const m = document.querySelector('#gameMenu'); if (m && m.close) m.close(); app.travel(vv.id); } }, (vv.id === home ? '🏠 ' : '') + vv.name))));
  },
  settings(app, el) { renderSettings(el, app.settings, app.input); },
  system(app, el, refresh) {
    const p = app.profile; const raw = (() => { try { return JSON.parse(localStorage.getItem(S.slotKey())); } catch (e) { return null; } })();
    el.append(h('p', {}, 'Progress autosaves every 30 seconds and after missions and level-ups. Saves live in this browser on this device.'),
      h('p', { class: 'muted' }, raw && raw.savedAt ? `Last save: ${new Date(raw.savedAt).toLocaleTimeString()}` : 'Not saved yet.'),
      h('div', { class: 'row', style: { display: 'flex', gap: '.6rem', flexWrap: 'wrap' } },
        h('button', { class: 'btn primary', id: 'btnSave', onclick: () => { app.saveNow(true); refresh(); } }, 'Save game'),
        h('button', { class: 'btn', id: 'btnLoad', onclick: () => app.reloadSave() }, 'Load last save'),
        h('button', { class: 'btn', id: 'btnQuit', onclick: () => app.quitToMenu() }, 'Save & quit to main menu')),
      h('p', { class: 'muted', style: { marginTop: '1rem' } }, 'Play on another device: use ☁ Cloud Save on the main menu (or 👥 → ☁ in game) with your cloud code + PIN.'),
      h('p', { class: 'muted creditLine', style: { marginTop: '1rem', fontSize: '.8rem' } }, 'Created by Trae · built with Tab'));
  },
};

export function openShop(app) {
  const body = h('div'); const p = app.profile;
  const draw = () => {
    clear(body);
    body.append(h('p', {}, h('b', {}, `${p.ryo} ryo`), h('span', { class: 'muted' }, ' — "Pills, stars and gear. Ryo up front, kid."')));
    const g = h('div', { class: 'grid' }); const sc = app._shopCat || 'all';
    body.append(h('div', { class: 'chips', 'aria-label': 'Shop category' }, ITEM_CATS.filter(([c]) => c === 'all' || SHOP.some(e => itemCat(ITEMS[e.item]) === c)).map(([c, nm]) => h('button', { class: 'chip' + (sc === c ? ' on' : ''), 'data-scat': c, onclick: () => { app._shopCat = c; sfx.ui(); draw(); } }, nm))));
    for (const e of SHOP) {
      const it = ITEMS[e.item]; const r = RARITY[it.rarity]; const owned = it.kind === 'equip' && p.inventory[e.item]; const have = p.inventory[e.item] || 0; if (sc !== 'all' && itemCat(it) !== sc) continue;
      const conf = app._shopConf === e.item;
      g.append(h('div', { class: 'tile shopTile' + (owned ? ' owned' : ''), style: { borderColor: r.color + '88' } }, h('div', { class: 't' }, h('span', { class: 'shIc' }, it.icon), h('span', { style: { color: r.color } }, it.name + (e.qty > 1 ? ` ×${e.qty}` : '')), h('span', { class: 'pill', style: { color: r.color } }, it.rarity)), h('div', { class: 'd' }, it.desc),
        h('div', { class: 'row' }, have && !owned ? h('span', { class: 'muted' }, `You have ${have}`) : null, h('button', { class: 'btn small primary' + (conf ? ' conf' : ''), 'data-buy': e.item, disabled: owned || p.ryo < e.price, onclick: () => { if (e.price >= 300 && !conf) { app._shopConf = e.item; sfx.ui(); draw(); clearTimeout(app._shopT); app._shopT = setTimeout(() => { if (app._shopConf === e.item) { app._shopConf = null; if (body.isConnected) draw(); } }, 6000); return; } app._shopConf = null; const r2 = S.buy(p, e); if (r2.ok) { sfx.coin(); bus.emit('toast', { text: `Bought ${it.name}${e.qty > 1 ? ' ×' + e.qty : ''}`, kind: 'loot' }); } else { sfx.error(); bus.emit('toast', { text: r2.why, kind: 'warn' }); } draw(); } }, owned ? '✓ Owned' : conf ? `Confirm · ${e.price} ryo` : `Buy · ${e.price} ryo`))));
    }
    body.append(g);
    const sellable = Object.keys(p.inventory).filter(k => ITEMS[k] && ITEMS[k].sell && !Object.values(p.equipment).includes(k));
    if (sellable.length) {
      body.append(h('h3', {}, 'Sell'));
      const sg = h('div', { class: 'grid' }); for (const k of sellable) { const it = ITEMS[k]; sg.append(h('div', { class: 'tile' }, h('div', { class: 't' }, it.icon, it.name, h('span', { class: 'pill' }, '×' + p.inventory[k])), h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => { if (S.sell(p, k)) sfx.coin(); draw(); } }, `Sell 1 · ${it.sell} ryo`)))); }
      body.append(sg, h('p', { class: 'muted' }, 'Herbs needed for an active mission are counted from your pouch — keep 3 if you are on Moonleaf Gathering.'));
    }
  };
  draw();
  return modal('shopModal', "Tetsu's Ninja Supply", body, { onClose: () => app.closeMenu() });
}

// In-game clan reroll (uses one Clan Spin Scroll per roll; same odds as character creation).
// v1.120.1: the reroll body is shared by this modal and the main-menu Spin panel (menuSpin.js; there app.game is null)
export function rerollBody(app, refresh) {
  const p = app.profile; const g = app.game;
  const body = h('div');
  const w = rollWidget({ spins: 0, firstFree: true, label: '🎲 Use 1 Clan Spin and roll', canRoll: () => S.invCount(p, 'clanspin') > 0, current: () => p.clan,
    beforeRoll: () => { S.removeItem(p, 'clanspin', 1); left.textContent = `Clan Spins left: ${S.invCount(p, 'clanspin')}`; return true; },
    onResult: (id) => { const was = p.clan; S.changeClan(p, id); if (g && g.player) g.player.refreshStats(false); app.saveNow(false); sfx.ui();
      info.textContent = id === was ? `Same clan again: ${CLANS[id].name}.` : `Your clan is now ${CLANS[id].name}.`; w.state.first = true; w.paint(); left.textContent = `Clan Spins left: ${S.invCount(p, 'clanspin')}`; } });
  const info = h('p', { class: 'muted', id: 'rerollInfo' }, `Current clan: ${CLANS[p.clan].name}.` + (p.clan === 'rin' && !p.rin.adminGranted ? ' Warning: leaving the Rin clan removes your Rinshōgan, Rin techniques and Rin mission progress.' : p.clan === 'vex' ? ' Warning: Vex is a secret clan you earned through its trials. Rerolling removes it, its techniques and God of the Void, and you would have to do the Vex trials again.' : ''));
  const left = h('p', { class: 'muted' }, `Clan Spins left: ${S.invCount(p, 'clanspin')}`);
  const auto = clanAutoPanel(app, () => { left.textContent = `Clan Spins left: ${S.invCount(p, 'clanspin')}`; info.textContent = `Current clan: ${CLANS[p.clan].name}.`; w.paint(); }); // v1.120 Auto Roll
  body.append(info, left, rollTabs(w.el, auto));
  return { body, widget: w, auto };
}
export function openReroll(app, refresh) {
  const { body, widget: w, auto } = rerollBody(app, refresh);
  const m = modal('rerollModal', 'Reroll your clan', body, { onClose: () => { if (auto.busy()) auto.stop(); if (refresh) try { refresh(); } catch (e) {} } });
  return { modal: m, widget: w };
}

// v1.116 jutsu mastery UI
function masteryBar(ms) {
  return h('div', { class: 'jmBox' },
    h('div', { class: 'jmTop' }, h('b', { style: { color: ms.color } }, `Mastery Lv ${ms.lvl} · ${ms.tier}`), h('span', {}, ms.next == null ? 'MAX' : `${ms.xp - ms.cur} / ${ms.next - ms.cur} xp`)),
    h('div', { class: 'jmBar' }, h('i', { style: { width: Math.round(ms.pct * 100) + '%', background: ms.color } })),
    h('div', { class: 'd' }, `+${Math.round((ms.dmgMul - 1) * 100)}% damage · -${Math.round((1 - ms.cdMul) * 100)}% cooldown${ms.costMul < 1 ? ' · -10% chakra' : ''} · cast ${ms.casts}×`));
}
function masteryList(p) {
  const ids = S.knownJutsu(p); const box = h('div', { class: 'jmList' }, h('h3', {}, '🌀 Jutsu Mastery'),
    h('p', { class: 'muted' }, 'Every cast gives mastery xp to that jutsu. Higher levels hit harder, cool down faster and glow brighter (Adept blue → Expert purple → Master orange → Grandmaster gold). Master (Lv 7) also cuts chakra cost.'));
  const rows = ids.map(id => [id, S.masteryOf(p, id)]).sort((a, b) => b[1].xp - a[1].xp);
  for (const [id, ms] of rows) { const j = JUTSU[id];
    box.append(h('div', { class: 'jmRow' }, h('span', { class: 'jmIc' }, j.icon), h('div', { class: 'jmMid' }, h('div', { class: 'jmTop' }, h('b', {}, j.name), h('span', { style: { color: ms.color } }, `Lv ${ms.lvl} ${ms.tier}`)), h('div', { class: 'jmBar' }, h('i', { style: { width: Math.round(ms.pct * 100) + '%', background: ms.color } })), h('div', { class: 'd' }, `cast ${ms.casts}× · ${ms.next == null ? 'maxed' : (ms.next - ms.xp) + ' xp to next'}`)))); }
  return box;
}

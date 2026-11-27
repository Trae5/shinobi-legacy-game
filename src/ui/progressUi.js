// v1.116 progression menus (spec §12: dedicated interfaces): Clan & Bloodline, Dojutsu, Tailed Beast, Elements.
// Every button calls a real function in core/progress.js on the real save. Milestone cards ride the achievement card queue.
import { h, keyName } from './dom.js';
import * as CB from '../core/clanBar.js';
import { natureHeader } from './elementRollView.js'; // v1.120
import { CLANS, JUTSU, DOJUTSU, BEASTS, ELEMENTS, SPECIAL } from '../core/data.js';
import * as S from '../core/state.js';
import * as PG from '../core/progress.js';
import { bus } from '../core/events.js';
import { sfx } from '../game/audio.js';
import { celPath } from './celUi.js';
import * as SQ from '../core/sealQuest.js';
import { eqCard } from '../game/eyeQuest.js';
import * as W2 from '../core/w2.js';
import { elLock } from '../core/elementRoll.js';
import { openClanDetails } from '../game/ckHost.js'; // v1.118 📜 Clan Details (lazy)

const bar = (pct, color) => h('div', { class: 'jmBar' }, h('i', { style: { width: Math.round(Math.max(0, Math.min(1, pct)) * 100) + '%', background: color } }));
const req = (rows) => h('div', { class: 'pgReq' }, ...rows.map(([t, ok]) => h('div', { class: 'pgReqR' + (ok ? ' ok' : '') }, h('i', {}, ok ? '✓' : '·'), t)));
const techRow = (p, id, lockTxt) => { const j = JUTSU[id]; if (!j) return null; const lk = elLock(p, id); if (lk) lockTxt = `🔒 needs ${ELEMENTS[lk].name}`; const own = !lk && ((p.unlocked || []).includes(id) || S.knownJutsu(p).includes(id)); // v1.120.24k const eq = p.jutsuSlots.includes(id);
  return h('div', { class: 'achRow' + (own ? ' done' : ''), 'data-tech': id }, h('span', { class: 'achIco' }, own ? j.icon : '🔒'), h('div', { class: 'achMid' }, h('div', { class: 'jmTop' }, h('b', {}, j.name), h('span', {}, own ? (eq ? 'Equipped' : 'Unlocked · equip in Jutsu') : lockTxt)), h('div', { class: 'd' }, j.desc), h('div', { class: 'achRw' }, `${j.cost} chakra · ${j.cooldown}s cooldown`))); };

// ---- Eye preview (2D, same patterns the 3D model draws) ----
export function eyeCanvas(id, stage = 1, size = 64, over = null) {
  const d = over ? { ...(DOJUTSU[id] || {}), ...over } : (DOJUTSU[id] || {}); const c = document.createElement('canvas'); c.width = c.height = size; c.className = 'eyePrev'; const g = c.getContext('2d'); const R = size / 2, k = size / 64;
  g.fillStyle = '#f4f0ea'; g.beginPath(); g.ellipse(R, R, R * 0.96, R * 0.62, 0, 0, 7); g.fill();
  g.fillStyle = d.color || '#888'; g.beginPath(); g.arc(R, R, R * 0.5, 0, 7); g.fill();
  g.fillStyle = '#060606'; g.strokeStyle = '#060606'; g.lineWidth = 2 * k; const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const pat = d.pattern;
  if (pat === 'tomoe') { dot(R, R, 5 * k); for (let i = 0; i < stage; i++) { const a = -Math.PI / 2 + i * 2.094; dot(R + Math.cos(a) * 11 * k, R + Math.sin(a) * 11 * k, 3.4 * k); } g.beginPath(); g.arc(R, R, 11 * k, 0, 7); g.lineWidth = 1 * k; g.stroke(); }
  else if (pat === 'pinwheel' || pat === 'ems') { const n = pat === 'ems' ? 6 : 3; for (let i = 0; i < n; i++) { g.save(); g.translate(R, R); g.rotate(i * Math.PI * 2 / n); g.beginPath(); g.ellipse(9 * k, 0, 10 * k, (pat === 'ems' ? 2.4 : 3.6) * k, 0.4, 0, 7); g.fill(); g.restore(); } dot(R, R, 4 * k); if (pat === 'ems') { g.strokeStyle = '#ff6a6a'; g.lineWidth = 1.4 * k; g.beginPath(); g.arc(R, R, 15 * k, 0, 7); g.stroke(); } }
  else if (pat === 'rings' || pat === 'rinnesh') { for (const r of [6, 11, 16, 21]) { g.beginPath(); g.arc(R, R, r * k, 0, 7); g.stroke(); } dot(R, R, 3 * k); if (pat === 'rinnesh') for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 3; i++) { const a = i * 2.094 + ring * 0.5; dot(R + Math.cos(a) * (8.5 + ring * 5) * k, R + Math.sin(a) * (8.5 + ring * 5) * k, 1.8 * k); } }
  else if (pat === 'veins') { g.fillStyle = '#e8e6ff'; g.beginPath(); g.arc(R, R, R * 0.5, 0, 7); g.fill(); g.strokeStyle = '#8a7aaa'; g.lineWidth = 1.2 * k; for (let i = 0; i < 2 + stage * 2; i++) { const a = i * 1.1; g.beginPath(); g.moveTo(R + Math.cos(a) * 20 * k, R + Math.sin(a) * 13 * k); g.lineTo(R + Math.cos(a) * 30 * k, R + Math.sin(a) * 19 * k); g.stroke(); } }
  else if (pat === 'tensei') { g.fillStyle = '#e8fbff'; for (let i = 0; i < 8; i++) { g.save(); g.translate(R, R); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, 0); g.lineTo(3 * k, 14 * k); g.lineTo(0, 19 * k); g.lineTo(-3 * k, 14 * k); g.fill(); g.restore(); } dot(R, R, 3 * k); }
  else if (pat === 'jougan') { g.strokeStyle = '#e8f6ff'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(R, R - 16 * k); g.lineTo(R + 10 * k, R); g.lineTo(R, R + 16 * k); g.lineTo(R - 10 * k, R); g.closePath(); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(R + s * 10 * k, R); g.lineTo(R + s * 19 * k, R); g.stroke(); } if (stage > 1) { g.beginPath(); g.arc(R, R, 20 * k, 0, 7); g.stroke(); } }
  else if (pat === 'blood') { for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; dot(R + Math.cos(a) * 10 * k, R + Math.sin(a) * 10 * k, (stage > 1 ? 4 : 3) * k); } g.beginPath(); g.moveTo(R, R - 10 * k); g.lineTo(R + 8.7 * k, R + 5 * k); g.lineTo(R - 8.7 * k, R + 5 * k); g.closePath(); g.lineWidth = 1.2 * k; g.stroke(); }
  else if (pat === 'cycle') { for (let i = 0; i < Math.min(3, stage); i++) { g.beginPath(); g.arc(R, R, (7 + i * 6) * k, 0, 7); g.stroke(); } dot(R, R, 3.4 * k); }
  else if (pat === 'creation') { g.fillStyle = '#fff6c8'; for (let i = 0; i < 12; i++) { g.save(); g.translate(R, R); g.rotate(i * Math.PI / 6); g.beginPath(); g.moveTo(0, 4 * k); g.lineTo(2 * k, 13 * k); g.lineTo(0, 20 * k); g.lineTo(-2 * k, 13 * k); g.fill(); g.restore(); } g.fillStyle = '#c89a2a'; dot(R, R, 4 * k); }
  else dot(R, R, 6 * k);
  const gr = g.createRadialGradient(R, R, R * 0.3, R, R, R); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.beginPath(); g.ellipse(R, R, R * 0.96, R * 0.62, 0, 0, 7); g.fill();
  return c;
}

// ---- 1. CLAN & BLOODLINE ----
export function clanView(app, el, refresh, extras) {
  const p = app.profile; const ci = PG.clanInfo(p); const c = ci.c; const sig = JUTSU[c.signature]; const T = ci.tech;
  const tierCls = 'tier-' + String(ci.tier).toLowerCase();
  el.append(h('div', { class: 'pgHero ' + tierCls, style: { '--cc': c.color } }, h('div', { class: 'pgCrest' }, (T && JUTSU[T.techs[0]] && JUTSU[T.techs[0]].icon) || '🏯'),
    h('div', { class: 'pgHeroTx' }, h('small', {}, `${ci.tier.toUpperCase()} BLOODLINE`), h('b', {}, `${c.name}${c.jp ? ' · ' + c.jp : ''}`), h('span', {}, ci.awake ? `✦ Awakened${T ? ': ' + T.awakening : ''}` : 'Not awakened yet')),
    h('div', { class: 'pgLvl' }, h('small', {}, 'MASTERY'), h('b', {}, String(ci.lvl)), h('span', {}, '/ 10'))));
  el.append(h('div', { class: 'jmBox' }, h('div', { class: 'jmTop' }, h('b', {}, `Clan mastery Lv ${ci.lvl}`), h('span', {}, ci.next == null ? 'MAX' : `${Math.floor(ci.cp.xp)} / ${ci.next} xp`)), bar(ci.pct, c.color),
    h('div', { class: 'd' }, `+${Math.round((PG.clanBonus(p).dmg - 1) * 100)}% damage and +${Math.round((PG.clanBonus(p).hp - 1) * 100)}% health from mastery${ci.awake ? ' and awakening' : ''} · ${c.name} kills, clan techniques, clan missions and bosses all give mastery xp.`)));
  el.append(h('button', { class: 'btn primary ckDetailsBtn', id: 'btnClanDetails', onclick: () => { sfx.ui(); openClanDetails(app, p.clan); } }, `📜 Clan Details · ${c.name}`)); // v1.118
  el.append(h('div', { class: 'tile' }, h('div', { class: 't' }, 'Passive · ' + c.passive.name), h('div', { class: 'd' }, c.passive.desc)));
  if (sig) el.append(h('div', { class: 'tile', style: { marginTop: '.5rem' } }, h('div', { class: 't' }, sig.icon + ' Signature · ' + sig.name), h('div', { class: 'd' }, sig.desc)));
  const CBI = CB.clanBarIds(p); if (CBI) { const kn = i => app.isTouch ? 'crimson button ' + (i + 1) : keyName((app.settings.keys || {})['rin' + (i + 1)]); // v1.120.7 every clan's own clan bar
    el.append(h('div', { class: 'achSec', id: 'clanBarSec' }, h('h3', {}, `Clan bar · ${app.isTouch ? 'crimson buttons' : 'Shift+1–4'}`), ...CBI.map((id, i) => { const j = JUTSU[id], why = CB.cbarWhy(p, id);
      return h('div', { class: 'achRow' + (why ? '' : ' done'), 'data-cbar': id }, h('span', { class: 'achIco' }, why ? '🔒' : j.icon), h('div', { class: 'achMid' }, h('div', { class: 'jmTop' }, h('b', {}, j.name), h('span', {}, why ? `🔒 Mastery ${CB.CBAR_LV[i]}` : `Ready · ${kn(i)}`)), h('div', { class: 'd' }, j.desc), h('div', { class: 'achRw' }, `${j.cost} chakra · ${j.cooldown}s cooldown`))); }))); }
  if (T) {
    const box = h('div', { class: 'achSec' }, h('h3', {}, 'Clan techniques'));
    T.techs.forEach((id, i) => box.append(techRow(p, id, `🔒 Mastery ${PG.CLAN_UNLOCK[i]}`)));
    box.append(techRow(p, T.ult, `🔒 Awakening`)); el.append(box);
    const ms = PG.clanMissions(p.clan); const mb = h('div', { class: 'achSec' }, h('h3', {}, 'Clan missions'));
    for (const m of ms) { const d = ci.cp.done.includes(m.id); const cur = Math.min(m.n, Math.floor(ci.cp[m.key] || 0));
      mb.append(h('div', { class: 'achRow' + (d ? ' done' : ''), 'data-cmis': m.id }, h('span', { class: 'achIco' }, d ? '✅' : '📜'), h('div', { class: 'achMid' }, h('div', { class: 'jmTop' }, h('b', {}, m.name), h('span', {}, d ? 'Complete' : `${cur}/${m.n}`)), h('div', { class: 'd' }, m.desc), d ? null : bar(cur / m.n, c.color), h('div', { class: 'achRw' }, 'Reward: ' + PG.rewardText(m.r) + ` · ${m.r.cxp} mastery xp`)))); }
    el.append(mb);
    const rq = PG.awakeReqs(p); const ab = h('div', { class: 'achSec pgAwake' }, h('h3', {}, `✦ Awakening quest · ${T.awakening}`));
    if (ci.awake) ab.append(h('p', {}, `Awakened. ${T.awakening} is yours: +${Math.round(10 * ci.mul)}% damage and health, faster regeneration, the "${T.awakening}" title and the ${JUTSU[T.ult].name} ultimate.`));
    else { ab.append(h('p', { class: 'muted' }, `${ci.tier} bloodlines need:`), req(rq));
      const ready = rq.every(r => r[1]); ab.append(h('button', { class: 'btn primary', id: 'btnAwaken', disabled: ready ? null : 'disabled', onclick: () => { const r = PG.awakenClan(p); bus.emit('toast', { text: r, kind: r.includes('awakened') ? 'good' : 'warn' }); app.autosave(); refresh(); } }, ready ? `Awaken ${T.awakening}` : 'Requirements not met yet')); }
    el.append(ab);
  } else el.append(h('div', { class: 'achSec' }, h('h3', {}, '✦ Awakening'), h('p', {}, c.ck ? `${c.name}: ${c.awakening} awakens through the clan's own mission chain. Open 📜 Clan Details for the missions, requirements and the Awaken button. ${ci.awake ? 'Awakened.' : ''}` : c.id === 'rin' ? `The Rin awaken through the Rinshōgan trials and Divine Origin (Rin tab). ${ci.awake ? 'Divine Origin: unlocked.' : ''}` : c.id === 'vex' ? `The Vex awaken through the Vex trials: God of the Void. ${ci.awake ? 'Awakened.' : ''}` : c.id === 'celestial' ? `The Ryukami awaken through the Celestial Shrine questline: God of the Celestial Realm. ${ci.awake ? 'Awakened.' : ''}` : 'This bloodline has no awakening.'),
    c.id === 'rin' ? h('button', { class: 'btn small primary', onclick: () => refresh('rin') }, 'Open the Rin page') : null));
  if (c.id === 'celestial') celPath(app, el, refresh);
  eqCard(app, el, refresh); // v1.117.x Eye Awakening quests (Sharingan line only)
  if (extras) extras(el);
}

// ---- 2. DOJUTSU ----
// v1.120.5: the panel itself is the lazy chunk site/eyes.js (src/ui/eyePanel.js); clan-locked eyes + the clan's eye quest line.
let eyeChunk = null;
export function eyesView(app, el, refresh) {
  const box = h('div', { class: 'pgEyesBox' }, h('p', { class: 'muted' }, 'Opening your eyes…')); el.append(box);
  (eyeChunk = eyeChunk || import(new URL('eyes.js' + new URL(import.meta.url).search, import.meta.url).href).catch(e => { eyeChunk = null; throw e; }))
    .then(m => { box.textContent = ''; m.eyesPanel({ h, S, PG, DOJUTSU, CLANS, JUTSU, bus, eyeCanvas, req, techRow }, app, box, refresh); })
    .catch(e => { console.warn('eye panel', e); box.textContent = 'The eye panel could not load. Reopen it in a moment.'; });
}

// ---- 3. TAILED BEAST ----
function sbTrialBox(app, el, refresh) { const p = app.profile; // v1.116 Sealed Beast trial panel; v1.117.4b: also shown when a beast is already held
    { const s = SQ.ensureSb(p); const jonin = S.rankIndex(S.rankOf(p)) >= S.rankIndex('Jonin'); const held = p.powers.beast; const box = h('div', { class: 'achSec pgAwake', id: 'sbTrial' }, h('h3', {}, '🐉 The Sealed Beast (S-rank trial)'));
      if (!jonin) box.append(h('p', { class: 'muted' }, `Requires Jonin rank (you are ${S.rankOf(p)}). Pass the rank exams first.`));
      SQ.SB_STEPS.forEach((q, i) => { const d = i < s.step, cur = i === s.step && !!s.beast; box.append(h('div', { class: 'achRow' + (d ? ' done' : ''), 'data-sbq': q.id }, h('span', { class: 'achIco' }, d ? '✅' : cur ? '▶' : '🔒'), h('div', { class: 'achMid' }, h('div', { class: 'jmTop' }, h('b', {}, `${i + 1}. ${q.name}`), h('span', {}, d ? 'Complete' : cur ? `${s.n}/${q.need}` : '')), h('div', { class: 'd' }, q.desc)))); });
      box.append(h('p', { class: 'muted' }, s.beast ? `Your beast: ${BEASTS[s.beast].name}.` + (s.step === 0 ? ' You can still change it. Next: talk to Sealing Master Kushiro in the village.' : '') : (jonin ? 'Choose the beast you will seal:' : 'Choose your beast here once you are Jonin.')));
      if (held && jonin) box.append(h('p', { class: 'muted' }, `${BEASTS[held] ? BEASTS[held].name : held} is sealed in you now. Winning the trial seals the beast you choose instead (the same beast keeps its sync).`));
      if (jonin && s.step === 0) box.append(h('div', { class: 'adChips' }, Object.entries(BEASTS).map(([id, b]) => h('button', { class: 'chip' + (s.beast === id ? ' on' : ''), 'data-sbpick': id, style: { borderColor: b.color }, onclick: () => { SQ.sbChoose(p, id); app.autosave(); refresh(); } }, b.name))));
      if (!SQ.sbDone(p) && (SQ.sbActive(p) || (p.missions && p.missions.active && p.missions.active.sealedbeast))) box.append(h('div', { class: 'row', style: { marginTop: '.45rem' } }, h('button', { class: 'btn small danger', 'data-sbcancel': '1', onclick: () => { S.abandonMission(p, 'sealedbeast'); app.autosave(); refresh(); } }, '✖ Cancel trial')));
      el.append(box); } }
export function beastView(app, el, refresh) {
  const p = app.profile; const bi = PG.beastInfo(p);
  if (!bi) {
    el.append(h('div', { class: 'pgHero', style: { '--cc': '#ff6a10' } }, h('div', { class: 'pgCrest' }, '🦊'), h('div', { class: 'pgHeroTx' }, h('small', {}, 'NO BEAST SEALED'), h('b', {}, 'Tailed Beasts'), h('span', {}, 'No tailed beast is sealed inside you yet. Earn one through the Sealed Beast trial below.'))));
    sbTrialBox(app, el, refresh);
    const g = h('div', { class: 'grid' }); for (const b of Object.values(BEASTS)) g.append(h('div', { class: 'tile', style: { borderColor: b.color } }, h('div', { class: 't', style: { color: b.color } }, `${b.name} · ${b.tails} tail${b.tails > 1 ? 's' : ''}`), h('div', { class: 'd' }, b.desc || '')));
    el.append(g); return;
  }
  const b = bi.b; const rel = bi.rel; const gp = app.game.powers;
  el.append(h('div', { class: 'pgHero', style: { '--cc': b.color } }, h('div', { class: 'pgCrest' }, JUTSU[bi.tech] ? JUTSU[bi.tech].icon : '🦊'), h('div', { class: 'pgHeroTx' }, h('small', {}, `SEALED INSIDE YOU · ${b.tails} TAILS`), h('b', {}, b.name), h('span', { style: { color: rel.color } }, `Relationship: ${rel.name} (trust ${Math.round(rel.trust)}/100)${rel.unsealed ? ' · seal opened' : ''}`)),
    h('div', { class: 'pgLvl' }, h('small', {}, 'SYNC'), h('b', {}, String(bi.sync)), h('span', {}, '/ 10'))));
  if (!SQ.sbDone(p) && S.rankIndex(S.rankOf(p)) >= S.rankIndex('Jonin')) sbTrialBox(app, el, refresh); // v1.117.4b: holders of an admin-sealed beast can still run the trial
  el.append(h('div', { class: 'jmBox' }, h('div', { class: 'jmTop' }, h('b', {}, `Synchronization Lv ${bi.sync}`), h('span', {}, `+${Math.round((bi.dmgMul - 1) * 100)}% cloak damage · cooldowns −${Math.round((1 - bi.cdMul) * 100)}% (sync Lv ${bi.sync})`)), bar(bi.syncPct, b.color),
    h('div', { class: 'jmTop', style: { marginTop: '.4rem' } }, h('b', {}, `Chakra control Lv ${bi.cc}`), h('span', {}, `cloak drains ${Math.round((1 - bi.drainMul) * 100)}% slower`)), bar(bi.ccPct, '#8ad0ff'),
    h('div', { class: 'd' }, 'Fight in the beast cloak (G / the 🦊 button) to raise both. Talk in the Inner Realm (R / 🔮) to build trust: tails unlock with trust, Kurama forms with the Nine-Tails.')));
  el.append(h('div', { class: 'tile' }, h('div', { class: 't' }, 'Cloak'), h('div', { class: 'd' }, b.desc)));
  const tb = h('div', { class: 'achSec' }, h('h3', {}, 'Beast ability')); tb.append(techRow(p, bi.tech, '🔒 Sync Lv 2')); el.append(tb);
  const mb = h('div', { class: 'achSec' }, h('h3', {}, 'Beast missions'));
  for (const m of bi.missions) { const d = bi.bp.done.includes(m.id); const cur = Math.min(m.n, Math.floor(m.key === 'trust' ? rel.trust : (bi.bp[m.key] || 0)));
    mb.append(h('div', { class: 'achRow' + (d ? ' done' : ''), 'data-bmis': m.id }, h('span', { class: 'achIco' }, d ? '✅' : '🦊'), h('div', { class: 'achMid' }, h('div', { class: 'jmTop' }, h('b', {}, m.name), h('span', {}, d ? 'Complete' : `${cur}/${m.n}`)), h('div', { class: 'd' }, m.desc), d ? null : bar(cur / m.n, b.color), h('div', { class: 'achRw' }, 'Reward: ' + PG.rewardText(m.r) + ` · ${m.r.sx} sync xp`)))); }
  el.append(mb);
  const rb = h('div', { class: 'achSec' }, h('h3', {}, 'Mastery rewards'), h('div', { class: 'd' }, 'Each sync level cuts beast cooldowns 5% (up to 45%)')); for (const [lv, t] of PG.BEAST_REWARDS) rb.append(h('div', { class: 'achRow' + (bi.sync >= lv ? ' done' : '') }, h('span', { class: 'achIco' }, bi.sync >= lv ? '✅' : '🔒'), h('div', { class: 'achMid' }, h('b', {}, `Sync Lv ${lv}`), h('div', { class: 'd' }, t.replace('<beast>', b.name))))); el.append(rb);
  el.append(h('div', { class: 'row' }, h('button', { class: 'btn primary', id: 'btnRealmMenu', onclick: () => { app.closeMenu(); setTimeout(() => app.realm && app.realm.enter(), 60); } }, '🔮 Enter the Inner Realm'), h('button', { class: 'btn', onclick: () => { app.closeMenu(); const t = document.getElementById('pwMore'); if (t) setTimeout(() => t.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), 60); } }, '⚡ Transformations')));
  void gp;
}

// ---- 5. ELEMENTS ----
export function elementsView(app, el, refresh) {
  const p = app.profile; const ch = p.chal;
  el.append(natureHeader(app, refresh)); // v1.120 element roll: your two natures
  el.append(h('p', { class: 'muted' }, 'Six elements. Every jutsu of an element trains it: +4% damage and -1% chakra cost per level, new techniques at Lv 3, 6 and 9, and a bigger cast aura as you climb.'));
  if (ch) { const c = PG.EL_CHAL.find(x => x.tier === ch.tier); el.append(h('div', { class: 'achSec pgAwake' }, h('h3', {}, `⏱ ${ELEMENTS[ch.el].name} · ${c.name} in progress`), h('p', {}, `${ch.casts}/${c.casts} casts${c.kills ? ` · ${ch.kills}/${c.kills} enemies` : ''} · ${Math.max(0, Math.ceil((ch.until - Date.now()) / 1000))}s left`), h('button', { class: 'btn small danger', onclick: () => { PG.quitChallenge(p); refresh(); } }, 'Quit challenge'))); }
  for (const elk of Object.keys(ELEMENTS)) {
    const inf = PG.elInfo(p, elk); const col = inf.e.color;
    const box = h('div', { class: 'achSec pgEl', 'data-el': elk, style: { '--cc': col } }, h('div', { class: 'jmTop' }, h('h3', { style: { color: col, margin: 0 } }, inf.e.name), h('b', {}, `Lv ${inf.lvl}${inf.lvl === 10 ? ' · MAX' : ''}`)), bar(inf.pct, col),
      h('div', { class: 'd' }, `${Math.floor(inf.m.xp)}${inf.next ? ' / ' + inf.next : ''} xp · ${inf.m.casts} casts · +${Math.round((inf.dmgMul - 1) * 100)}% damage`));
    inf.tech.forEach((id, i) => box.append(techRow(p, id, `🔒 ${inf.e.name} Lv ${PG.EL_UNLOCK[i]}`)));
    const row = h('div', { class: 'row pgChal' });
    for (const c of PG.EL_CHAL) { const ok = inf.lvl >= c.min; const done = (inf.m.ch || {})[c.tier] || 0;
      row.append(h('button', { class: 'btn small' + (ok && !ch ? ' primary' : ''), 'data-chal': `${elk}:${c.tier}`, disabled: ok && !ch ? null : 'disabled', title: `${c.casts} casts${c.kills ? ' + ' + c.kills + ' enemies' : ''} in ${c.t}s`,
        onclick: () => { const r = PG.startChallenge(p, elk, c.tier); if (r) bus.emit('toast', { text: r, kind: 'warn' }); else { sfx.ui(); bus.emit('toast', { text: `⏱ ${inf.e.name} ${c.name}: ${c.casts} ${inf.e.name} casts${c.kills ? ` and ${c.kills} enemies` : ''} in ${c.t}s. Go!`, kind: 'good' }); app.closeMenu(); } } },
        `${c.name}${ok ? '' : ' 🔒' + c.min}${done ? ' ✓' + done : ''}`)); }
    box.append(h('div', { class: 'achRw' }, 'Training challenges (first clear pays ryo; Master Trial gives a title):'), row); el.append(box);
  }
  { const box = h('div', { class: 'achSec pgAwake', id: 'w2Sec' }, h('h3', {}, '✨ Kekkei Genkai & legendary powers'), h('p', { class: 'muted' }, 'Earned, never bought: each one awakens by itself the moment you meet its requirement.'));
    for (const [id, d] of Object.entries(W2.W2)) { const on = W2.has(p, id);
      box.append(h('div', { class: 'achRow' + (on ? ' done' : ''), 'data-w2': id }, h('span', { class: 'achIco' }, on ? '✅' : '🔒'), h('div', { class: 'achMid' }, h('div', { class: 'jmTop' }, h('b', {}, SPECIAL[id].name), h('span', {}, on ? 'Awakened' : d.prog ? d.prog(p) : '')), h('div', { class: 'd' }, `${d.effect} Requires: ${d.req}.`)))); }
    el.append(box); }
}

// ---- milestone cards (spec UI §15: tasteful, queued, never stacked on top of each other) ----
export function createProgressCards(app) {
  const push = (c) => app.achievements && app.achievements.push(c);
  bus.on('clanAwaken', ({ clan, name }) => push({ kicker: 'CLAN AWAKENING', title: name, sub: `${CLANS[clan].name} bloodline awakened · ultimate unlocked`, icon: '✦', color: CLANS[clan].color, cls: 'pgCard' }));
  bus.on('eyeEvolve', ({ eye, name }) => push({ kicker: 'DOJUTSU EVOLUTION', title: name, sub: DOJUTSU[eye] ? DOJUTSU[eye].name : '', icon: '👁', color: DOJUTSU[eye] && DOJUTSU[eye].color, cls: 'pgCard' }));
  bus.on('beastSync', ({ beast, lvl }) => push({ kicker: 'BEAST SYNCHRONIZATION', title: `Sync Lv ${lvl}`, sub: BEASTS[beast].name, icon: '🦊', color: BEASTS[beast].color, cls: 'pgCard' }));
  bus.on('clanLevel', ({ clan, lvl }) => { if (lvl % 3 === 0 || lvl === 10) push({ kicker: 'CLAN MASTERY', title: `${CLANS[clan].name} mastery Lv ${lvl}`, sub: 'Stronger bloodline', icon: '🏯', color: CLANS[clan].color, cls: 'pgCard' }); });
  bus.on('abilityUnlock', ({ id }) => { const j = JUTSU[id]; if (j && j.gen) push({ kicker: 'NEW TECHNIQUE', title: j.name, sub: 'Equip it in Menu → Jutsu', icon: j.icon, color: j.color, cls: 'pgCard' }); });
  bus.on('saveFailed', () => { const n = Date.now(); if (n - (app._sfT || 0) < 60000) return; app._sfT = n; bus.emit('toast', { text: '⚠ Could not save just now. Your progress is safe in this session and will save on the next try.', kind: 'warn' }); setTimeout(() => app.autosave && app.autosave(), 5000); });
}

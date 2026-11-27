// v1.116 KESHAV LIMITED ADMIN dashboard (game menu → Staff). Every button asks the server first; the game only applies what the server granted.
import { h, $, clear } from './dom.js';
import * as S from '../core/state.js';
import { CLANS, VILLAGES, JUTSU, ITEMS, NPCS, HAIRSTYLES, HAIR_COLORS, EYE_COLORS, OUTFIT_COLORS } from '../core/data.js';
import { bus } from '../core/events.js';
import { sfx } from '../game/audio.js';
import { keshavWorld, KA_AURAS, KA_FORMS, KA_CHALLENGES, KA_TITLE } from '../game/keshav.js';
const KEY = 'shinobi_ka_code';
const SPOT_NAMES = { village: 'Village plaza', training: 'Training ground', tower: "Leader's tower", gate: 'North gate', forest: 'Deep forest', bridge: 'River bridge' };
let st = null, sec = 'player', log = null;
async function call(op, arg) { const code = sessionStorage.getItem(KEY) || ''; const r = await fetch('/api/ka', { method: 'POST', headers: { 'content-type': 'application/json' }, cache: 'no-store', body: JSON.stringify({ code, op, arg }) }); let j = {}; try { j = await r.json(); } catch (e) {} if (!r.ok && !j.error) j.error = 'server error ' + r.status; return j; }
export function renderKeshav(app, el, refresh) {
  const W = keshavWorld(app); const p = app.profile;
  const wrap = h('div', { class: 'kaP' }); el.append(wrap);
  const msg = h('div', { class: 'kaMsg', id: 'kaMsg' });
  const say = (t, bad) => { msg.textContent = t; msg.className = 'kaMsg ' + (bad ? 'bad' : 'good'); };
  const head = h('div', { class: 'kaHead' }, h('div', { class: 'kaT' }, 'KESHAV LIMITED ADMIN'), h('div', { class: 'kaSub' }, 'Limited Admin · Restricted · Trusted Game Assistant'));
  if (!sessionStorage.getItem(KEY) || !st) {
    const inp = h('input', { id: 'kaCode', type: 'password', placeholder: 'Limited admin code', autocomplete: 'off' });
    const go = async () => { sessionStorage.setItem(KEY, inp.value); say('Checking with the server…'); const j = await call('login'); if (!j.ok) { sessionStorage.removeItem(KEY); return say(j.error === 'locked' ? `Too many tries. Wait ${j.wait}s.` : j.error === 'disabled' ? j.msg : j.error === 'wrong code' ? `Wrong code (${j.left} tries left)` : (j.error || 'Server did not answer'), true); } st = j.state; sfx.ui(); clear(el); renderKeshav(app, el, refresh); };
    wrap.append(head, h('p', { class: 'muted' }, 'For the limited admin only. Your permissions are set by the owner and checked by the game\'s server.'), h('div', { class: 'kaRow' }, inp, h('button', { class: 'btn primary', id: 'kaGo', onclick: go }, 'Unlock')), msg);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); return;
  }
  const can = k => st.perms[k]; const cd = k => (st.cooldowns && st.cooldowns[k]) || 0;
  async function act(op, arg, label) {
    if (!p || !app.game || !app.game.player) return say('Start or continue a game first', true);
    say('Asking the server…'); const j = await call(op, arg); if (j.state) st = j.state;
    if (!j.ok) { say(j.error === 'disabled' ? j.msg : j.error || 'Denied', true); if (j.error === 'disabled' || j.error === 'wrong code') { st = null; sessionStorage.removeItem(KEY); } draw(); return; }
    try { const m = W.apply(j.grant); sfx.ui(); say('✓ ' + (label || m)); } catch (e) { say(e.message, true); } log = null; draw();
  }
  const B = (op, arg, text, extra = {}) => { const off = !can(op); const c = cd(['speed', 'damage', 'defense', 'regen'].includes(op) ? op : op);
    return h('button', { class: 'btn small kaB' + (off ? ' off' : ''), disabled: off ? 'disabled' : null, 'data-ka': op + (arg != null ? ':' + arg : ''), title: off ? 'The owner has not given you this' : '', onclick: () => act(op, arg) }, (off ? '🔒 ' : '') + text + (c && !off ? ` · ${c}s` : '')); };
  const card = (t, ...kids) => h('div', { class: 'kaCard' }, h('div', { class: 'kaCardT' }, t), ...kids);
  const NAV = [['player', 'Player'], ['buffs', 'Buffs'], ['teleport', 'Teleport'], ['training', 'NPCs & Training'], ['cosmetic', 'Cosmetics'], ['abilities', 'Abilities'], ['items', 'Inventory'], ['history', 'Activity']];
  const nav = h('nav', { class: 'kaNav' }); const body = h('div', { class: 'kaBody' });
  for (const [id, label] of NAV) nav.append(h('button', { class: 'kaTab' + (sec === id ? ' on' : ''), 'data-kasec': id, onclick: () => { sec = id; sfx.ui(); draw(); } }, label));
  wrap.append(head, nav, body, msg, h('div', { class: 'kaFoot' }, h('button', { class: 'btn small', onclick: () => { sessionStorage.removeItem(KEY); st = null; clear(el); renderKeshav(app, el, refresh); } }, '🔒 Lock'), h('span', { class: 'muted' }, ' Not an owner panel. No clan, beast, dojutsu, Sage or rare-item powers.')));
  function draw() {
    clear(body); for (const b of nav.children) b.classList.toggle('on', b.dataset.kasec === sec);
    const pl = app.game && app.game.player; const L = st.limits; const now = Date.now();
    if (sec === 'player') {
      const buffs = Object.entries(p.kbuff || {}).filter(([, v]) => v && v.until > now).map(([k, v]) => `${k === 'form' ? KA_FORMS[v.id][0] : k + ' +' + v.pct + '%'} (${Math.ceil((v.until - now) / 1000)}s)`);
      body.append(card('Player', h('div', { class: 'kaKv' }, h('b', {}, 'Name'), p.name, h('b', {}, 'Level / rank'), `Lv ${p.level} · ${S.rankOf(p)}`, h('b', {}, 'Clan / village'), `${CLANS[p.clan].name} · ${VILLAGES[p.village].name}`, h('b', {}, 'Health / chakra'), pl ? `${Math.round(pl.hp)}/${pl.maxHp} · ${Math.round(pl.chakra)}/${pl.maxChakra}` : '-', h('b', {}, 'Active buffs'), buffs.join(', ') || 'none', h('b', {}, 'Your limits'), `max level ${L.maxLevel} · ${st.xpLeft} XP left today (max ${L.xpPerUse} per use)`)),
        card('Level & XP', h('div', { class: 'kaRow' }, (() => { const i = h('input', { id: 'kaLvl', type: 'number', min: '1', max: String(L.maxLevel), value: String(Math.min(p.level, L.maxLevel)) }); return h('span', { class: 'kaRow' }, i, h('button', { class: 'btn small kaB', 'data-ka': 'level', disabled: can('level') ? null : 'disabled', onclick: () => act('level', Number(i.value)) }, (can('level') ? '' : '🔒 ') + `Set level (max ${L.maxLevel})`)); })()),
          h('div', { class: 'kaRow' }, ...[100, 500, 1000].filter(n => n <= L.xpPerUse).map(n => B('xp', n, `+${n} XP`))),
          h('div', { class: 'kaRow' }, B('heal', null, '❤ Restore health & chakra'), h('button', { class: 'btn small danger kaB', 'data-ka': 'reset', disabled: can('reset') ? null : 'disabled', onclick: () => { if (confirm('Reset your character to level 1? Name, look, clan and village are kept.')) act('reset'); } }, (can('reset') ? '' : '🔒 ') + '♻ Reset my character'))));
    }
    if (sec === 'buffs') body.append(card(`Timed buffs (${L.buffSecs}s each, ${L.buffCooldown}s cooldown)`, h('div', { class: 'kaGrid' }, B('speed', null, `💨 Speed +${L.speed}%`), B('damage', null, `⚔ Damage +${L.damage}%`), B('defense', null, `🛡 Defense +${L.defense}%`), B('regen', null, `🔷 Chakra regen +${L.regen}%`))),
      card('Temporary forms (30s)', h('div', { class: 'kaGrid' }, ...st.lists.form.map(id => h('div', {}, B('form', id, KA_FORMS[id][0]), h('div', { class: 'muted small' }, KA_FORMS[id][2])))), h('p', { class: 'muted' }, 'Sage Mode, tailed beast cloaks, Baryon, the Eight Gates and clan awakenings are owner-only.')));
    if (sec === 'teleport') body.append(card('Villages', h('div', { class: 'kaGrid' }, ...st.lists.teleport.filter(k => VILLAGES[k]).map(k => B('teleport', k, VILLAGES[k].name)))), card('Training locations', h('div', { class: 'kaGrid' }, ...st.lists.teleport.filter(k => SPOT_NAMES[k]).map(k => B('teleport', k, SPOT_NAMES[k])))));
    if (sec === 'training') { const cl = W.challenge();
      body.append(card('Training', h('div', { class: 'kaRow' }, B('dummy', null, '🎯 Spawn training dummy')), cl ? h('div', { class: 'kaLive' }, '⏱ ' + cl) : null, h('div', { class: 'kaGrid' }, ...st.lists.challenge.map(id => h('div', {}, B('challenge', id, KA_CHALLENGES[id][0]), h('div', { class: 'muted small' }, KA_CHALLENGES[id][1]))))),
        card('Approved NPCs', h('div', { class: 'kaGrid' }, ...st.lists.npc.map(id => { const n = NPCS.find(x => x.id === id); return n ? B('npc', id, n.name) : null; }))));
    }
    if (sec === 'cosmetic') body.append(card('Auras', h('div', { class: 'kaGrid' }, ...st.lists.cosmetic.filter(k => KA_AURAS[k] || k === 'none').map(k => B('cosmetic', k, k === 'none' ? 'No aura' : KA_AURAS[k][0], {})))), card('Title', B('cosmetic', 'title', `Wear "${KA_TITLE}"`)),
      card('Appearance', ...[['body', [['male', 'Male'], ['female', 'Female']]], ['hairstyle', HAIRSTYLES.map(x => [x.id, x.name])], ['hair', HAIR_COLORS.map(c => [c, c])], ['eyes', EYE_COLORS.map(c => [c, c])], ['outfit', OUTFIT_COLORS.map(c => [c, c])]].map(([k, opts]) => h('div', {}, h('div', { class: 'kaLab' }, k === 'hair' ? 'Hair colour' : k === 'eyes' ? 'Eye colour' : k[0].toUpperCase() + k.slice(1)),
        h('div', { class: 'kaRow wrap' }, ...opts.map(([v, lab]) => h('button', { class: 'btn small kaSw' + (p.appearance[k] === v ? ' on' : ''), disabled: can('appearance') ? null : 'disabled', style: lab.startsWith('#') ? { background: v, minWidth: '30px' } : {}, 'data-look': k + ':' + v, onclick: async () => { const j = await call('appearance', k + '=' + v); if (j.state) st = j.state; if (!j.ok) return say(j.error, true); W.ops.setLook(k, v); say('✓ Look updated'); draw(); } }, lab.startsWith('#') ? '' : lab)))))));
    if (sec === 'abilities') body.append(card('Ability testing (5 minutes on your last jutsu slot)', h('div', { class: 'kaGrid' }, ...st.lists.ability.map(id => B('ability', id, JUTSU[id] ? JUTSU[id].name : id))), p.kTest ? h('div', { class: 'kaLive' }, `Testing ${JUTSU[p.kTest.id].name}: ${Math.max(0, Math.ceil((p.kTest.until - now) / 1000))}s left`) : null, h('p', { class: 'muted' }, 'Exclusive clan techniques (Rin, Vex, Ryukami, Uchiha and the rest) and dojutsu like Sharingan or Rinnegan are owner-only.')));
    if (sec === 'items') body.append(card('Basic weapons & supplies', h('div', { class: 'kaGrid' }, ...Object.entries(st.lists.weapon).filter(([id]) => ITEMS[id]).map(([id, q]) => B('weapon', id, `${ITEMS[id].icon} ${ITEMS[id].name}${q > 1 ? ' x' + q : ''}`))), h('p', { class: 'muted' }, 'Rare, legendary and exclusive gear is owner-only.')));
    if (sec === 'history') { const box = h('div', { class: 'kaLog' }, 'Loading…'); body.append(card('Your activity (every action is logged for the owner)', box));
      (async () => { if (!log) { const j = await call('log'); log = j.ok ? j.log : []; } clear(box).append(...(log.length ? log.map(l => h('div', { class: 'kaLogRow' + (l.ok ? '' : ' bad') }, h('span', { class: 'muted' }, new Date(l.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })), ' ', l.action, l.detail ? ' · ' + l.detail : '')) : [h('div', { class: 'muted' }, 'Nothing yet.')])); })(); }
  }
  draw();
}

// v1.116 Tournament menu: next tournament countdown, sign-up, live 8-player bracket, your match, prizes, hall of fame.
import { h, clear } from './dom.js';
import * as T from '../core/tourney.js';
import { sfx } from '../game/audio.js';

export function renderTourney(app, el) {
  const p = app.profile; const tt = T.ensureTourney(p); const box = h('div', { class: 'tnWrap', id: 'tnWrap' }); el.append(box);
  let busy = false; const msg = h('div', { class: 'muted', id: 'tnMsg' });
  const draw = (j) => { if (!document.body.contains(box)) return; clear(box);
    const t = j && j.t; const off = j && j.offline;
    box.append(h('div', { class: 'achHead' }, h('div', {}, h('b', {}, '⚔ Tournaments'), h('div', { class: 'muted' }, 'Brackets of 8. Each round you duel your opponent\'s shadow clone in the Tournament Ring outside the village; the faster clear wins. Empty seats are filled by rival shinobi.')),
      h('div', { class: 'tnStats' }, h('span', {}, `🏆 ${tt.champs} won`), h('span', {}, `🥈 ${tt.finals} finals`), h('span', {}, `⚔ ${tt.wins} duels won`))));
    if (off || !t) { box.append(h('div', { class: 'achSec' }, h('p', {}, off ? 'The tournament server can\'t be reached right now. Tournaments run on the game\'s server, so they need a connection.' : 'Loading…')), msg); return; }
    if (t.none) { box.append(h('div', { class: 'achSec' }, h('p', {}, 'No tournament is scheduled right now.')), msg); return; }
    const now = Date.now() + ((t.now || Date.now()) - Date.now()); const prize = t.prize || {};
    const head = h('div', { class: 'achSec tnHead' });
    if (t.status === 'reg') { const open = now >= t.regOpenAt; head.append(h('h3', {}, open ? '📝 Sign-ups are OPEN' : '⏳ Next tournament'), h('div', { class: 'tnClock', id: 'tnClock' }, `Starts in ${T.fmtLeft(t.startAt - now)}`), h('div', { class: 'muted' }, `${t.entrants.length}/${t.size} shinobi signed up${open ? '' : ' · sign-ups open 15 min before'}`),
      t.joined ? h('div', { class: 'row' }, h('span', { class: 'pill good' }, '✔ You are in'), h('button', { class: 'btn small', id: 'tnLeave', onclick: () => act(() => T.leaveT()) }, 'Leave')) : h('button', { class: 'btn primary', id: 'tnJoin', disabled: open ? null : 'disabled', onclick: () => act(() => T.joinT(p)) }, open ? '⚔ Enter the tournament' : 'Sign-ups not open yet')); }
    else if (t.status === 'live') { head.append(h('h3', {}, `🔥 LIVE · ${['Quarter-finals', 'Semi-finals', 'Final'][t.round] || 'Round ' + (t.round + 1)}`), h('div', { class: 'tnClock' }, `Round ends in ${T.fmtLeft(t.roundEnd - now)}`));
      if (t.match) { const m = t.match; head.append(h('div', { class: 'tnMatch' }, h('b', {}, `Your match: vs ${m.foe.name} · Lv ${m.foe.lvl}`), m.decided ? h('span', { class: 'pill ' + (m.won ? 'good' : 'bad') }, m.won ? 'You advance!' : 'Eliminated') : m.reported ? h('span', { class: 'muted' }, 'Result sent, waiting for your opponent…') : h('button', { class: 'btn primary', id: 'tnFight', onclick: () => { const why = app.game.tourney.start(t); if (why) { msg.textContent = why; return; } sfx.ui(); app.closeMenu(); } }, '⚔ Fight now'))); }
      else if (t.joined || t.out) head.append(h('p', { class: 'muted' }, 'You are out of this one. Watch the bracket, then enter the next.')); else head.append(h('p', { class: 'muted' }, 'This one already started. The next opens soon.')); }
    else if (t.status === 'done') { const c = t.entrants[t.champ]; head.append(h('h3', {}, '🏆 Tournament over'), h('div', { class: 'tnChamp' }, `Champion: ${c ? c.name : '?'}`), t.joined ? h('div', {}, t.place === 1 ? '🥇 You won!' : t.place === 2 ? '🥈 You reached the final' : t.place === 3 ? '🥉 Top 4' : 'Better luck next time') : null, h('div', { class: 'muted' }, 'The next tournament appears here in a few minutes.')); }
    box.append(head);
    // bracket
    const E = (i) => t.entrants[i] || { name: '—' }; const br = h('div', { class: 'tnBracket', id: 'tnBracket' });
    const rounds = t.rounds && t.rounds.length ? t.rounds : [Array.from({ length: t.size / 2 }, (_, k) => ({ a: k * 2 < t.entrants.length ? k * 2 : -1, b: k * 2 + 1 < t.entrants.length ? k * 2 + 1 : -1, w: -1 }))];
    rounds.forEach((r, ri) => { const col = h('div', { class: 'tnCol' }, h('small', {}, ['Quarter-finals', 'Semi-finals', 'Final'][ri] || '')); for (const m of r) { const side = (i) => { const e = i >= 0 ? E(i) : null; return h('div', { class: 'tnSeat' + (m.w === i && i >= 0 ? ' win' : m.w >= 0 ? ' lose' : '') + (e && e.me ? ' me' : '') }, e ? `${e.npc ? '' : '👤 '}${e.name} · ${e.lvl}` : 'open seat'); }; col.append(h('div', { class: 'tnM' }, side(m.a), side(m.b))); } br.append(col); });
    if (t.champ >= 0) br.append(h('div', { class: 'tnCol' }, h('small', {}, 'Champion'), h('div', { class: 'tnM' }, h('div', { class: 'tnSeat win' + (E(t.champ).me ? ' me' : '') }, '🏆 ' + E(t.champ).name))));
    box.append(h('div', { class: 'achSec' }, h('h3', {}, 'Bracket'), br));
    box.append(h('div', { class: 'achSec' }, h('h3', {}, 'Prizes'), h('div', { class: 'achRow' }, h('span', { class: 'achIco' }, '🥇'), h('div', { class: 'achMid' }, h('b', {}, `${(prize[1] || {}).ryo || 0} ryo + title «${(prize[1] || {}).title || ''}»`))), h('div', { class: 'achRow' }, h('span', { class: 'achIco' }, '🥈'), h('div', { class: 'achMid' }, h('b', {}, `${(prize[2] || {}).ryo || 0} ryo + title «${(prize[2] || {}).title || ''}»`))), h('div', { class: 'achRow' }, h('span', { class: 'achIco' }, '🥉'), h('div', { class: 'achMid' }, h('b', {}, `Top 4: ${(prize[3] || {}).ryo || 0} ryo`))), h('div', { class: 'muted' }, 'Win any duel for «Arena Victor». Win 3 tournaments for «Undefeated Champion».')));
    const hof = t.hof || (j && j.hof) || []; box.append(h('div', { class: 'achSec' }, h('h3', {}, 'Hall of champions'), hof.length ? h('div', { class: 'tnHof' }, hof.map(x => h('div', {}, `🏆 ${x.name}${x.npc ? ' (rival)' : ''} · ${new Date(x.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`))) : h('p', { class: 'muted' }, 'No champions yet. Be the first.')));
    box.append(msg);
  };
  const act = async (fn) => { if (busy) return; busy = true; msg.textContent = '…'; const j = await fn(); busy = false; msg.textContent = j.ok ? '' : (j.error || 'Something went wrong'); if (j.ok) { sfx.ui(); app.saveNow && app.saveNow(false); } draw(j.ok ? { t: j.t } : await T.fetchT(p)); };
  draw({ t: T.cached() }); T.fetchT(p).then(draw);
  const iv = setInterval(() => { if (!document.body.contains(box)) { clearInterval(iv); return; } T.fetchT(p).then(draw); }, 4000);
}

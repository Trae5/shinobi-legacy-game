// v1.116 Ryukami path (Menu → Bloodline → Clan for the Ryukami): the Celestial Shrine questline, the 8 techniques, God of the Celestial Realm.
import { h } from './dom.js';
import { JUTSU } from '../core/data.js';
import { CEL_QUEST, CEL_JUTSU, CEL_GOD } from '../core/celData.js';
import * as CQ from '../core/celQuest.js';
export function celPath(app, el, refresh) {
  const p = app.profile; const c = CQ.ensureCel(p); const g = app.game && app.game.cel; const st = g ? g.status() : { godCd: 0 };
  const box = h('div', { class: 'achSec pgAwake celPath', id: 'celPath' }, h('h3', {}, '☀ The Celestial Path · God of the Celestial Realm'));
  if (c.step < CEL_QUEST.length) {
    box.append(h('div', { class: 'row', style: { margin: '.3rem 0' } }, c.cancelled
      ? [h('span', { class: 'pill' }, 'Paused'), h('button', { class: 'btn small primary', 'data-cel-restart': '1', onclick: () => { CQ.restartCel(p); app.autosave && app.autosave(); refresh && refresh(); } }, '☀ Restart path')]
      : h('button', { class: 'btn small danger', 'data-cel-cancel': '1', onclick: () => { CQ.cancelCel(p); app.autosave && app.autosave(); refresh && refresh(); } }, '✖ Cancel / Pause path')));
  }
  CEL_QUEST.forEach((q, i) => { const d = i < c.step, cur = !c.cancelled && i === c.step;
    box.append(h('div', { class: 'achRow' + (d ? ' done' : ''), 'data-celq': q.id }, h('span', { class: 'achIco' }, d ? '✅' : cur ? '▶' : '🔒'),
      h('div', { class: 'achMid' }, h('div', { class: 'jmTop' }, h('b', {}, `${i + 1}. ${q.name}`), h('span', {}, d ? 'Complete' : cur ? `${c.n}/${q.need}` : '')), h('div', { class: 'd' }, q.desc + (q.lvl && cur && p.level < q.lvl ? ` (needs level ${q.lvl})` : ''))))); });
  if (c.step >= CEL_QUEST.length) box.append(h('p', {}, `Ascended. God of the Celestial Realm: ×${CEL_GOD.dmg} damage, ${Math.round(CEL_GOD.armor * 100)}% less damage taken, +${Math.round((CEL_GOD.speed - 1) * 100)}% speed, regeneration and ×${CEL_GOD.celMul} Celestial techniques for ${CEL_GOD.dur}s. Key: ${app.isTouch ? 'the gold 神 button' : 'T'}.`),
    h('button', { class: 'btn primary', id: 'celGodBtn', onclick: () => { app.closeMenu && app.closeMenu(); setTimeout(() => g && g.toggleGod(), 120); } }, st.god > 0 ? 'Return to mortal form' : st.godCd > 0 ? `Ascend (ready in ${Math.ceil(st.godCd)}s)` : '☀ Ascend now'));
  el.append(box);
  const tb = h('div', { class: 'achSec' }, h('h3', {}, 'Celestial techniques'), h('p', { class: 'muted' }, 'Unlocked techniques go on your jutsu bar from the Jutsu tab.'));
  for (const [id, j] of Object.entries(CEL_JUTSU)) { const own = (p.unlocked || []).includes(id) || j.celStep === 0;
    tb.append(h('div', { class: 'achRow' + (own ? ' done' : ''), 'data-celj': id }, h('span', { class: 'achIco' }, own ? j.icon : '🔒'), h('div', { class: 'achMid' }, h('b', {}, j.name + (j.celUlt ? ' · ULTIMATE' : '')), h('div', { class: 'd' }, j.desc), own ? null : h('div', { class: 'achRw' }, 'Unlock: ' + j.learn)))); }
  el.append(tb, h('button', { class: 'btn small', id: 'celWatch', onclick: () => window.SL && window.SL.replayRyukami && window.SL.replayRyukami() }, '☀ Watch Ryukami reveal'));
}

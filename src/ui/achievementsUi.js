// v1.116 achievement unlock cards + the background checker (every 1.5 s while playing).
import { h } from './dom.js';
import { bus } from '../core/events.js';
import { sfx } from '../game/audio.js';
import { checkAchievements, ACHIEVEMENTS } from '../core/achievements.js';

export function createAchievementsUi(app) {
  const box = h('div', { id: 'achPop', 'aria-live': 'polite' }); document.body.append(box);
  const queue = []; let showing = false;
  function next() {
    if (showing || !queue.length) return; showing = true; const c = queue.shift();
    const card = h('div', { class: 'achCard' + (c.cls ? ' ' + c.cls : ''), style: c.color ? { '--ac': c.color } : null }, h('div', { class: 'achIc' }, c.icon || '🏆'), h('div', { class: 'achTx' }, h('small', {}, c.kicker), h('b', {}, c.title), h('span', {}, c.sub)));
    box.append(card); try { sfx.levelup(); } catch (e) {}
    requestAnimationFrame(() => card.classList.add('in'));
    setTimeout(() => { card.classList.remove('in'); card.classList.add('out'); setTimeout(() => { card.remove(); showing = false; next(); }, 450); }, 3200);
  }
  const rewardTxt = (a) => { const r = a.reward || {}; return [r.ryo ? `+${r.ryo} ryo` : '', r.title ? `Title: “${r.title}”` : ''].filter(Boolean).join(' · '); };
  function tick() {
    const p = app.profile; if (!p || !app.playing) return;
    const fresh = checkAchievements(p); if (!fresh.length) return;
    if (fresh.length > 2) queue.push({ kicker: 'ACHIEVEMENTS UNLOCKED', title: `${fresh.length} achievements`, sub: fresh.slice(0, 3).map(a => a.name).join(' · ') + (fresh.length > 3 ? ' …' : '') + ' · see Menu → Achievements' });
    else for (const a of fresh) queue.push({ kicker: 'ACHIEVEMENT UNLOCKED', title: a.name, sub: rewardTxt(a) || a.desc });
    bus.emit('achievement', { ids: fresh.map(a => a.id) }); bus.emit('stats');
    try { app.autosave && app.autosave(); } catch (e) {}
    next();
  }
  const iv = setInterval(tick, 1500);
  // v1.116: the same card shows progression milestones (clan awakening, eye evolution, beast sync, new techniques)
  const push = (c) => { queue.push(c); next(); };
  return { tick, push, total: ACHIEVEMENTS.length, stop: () => clearInterval(iv) };
}

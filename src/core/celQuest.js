// v1.116 Ryukami questline state (save data in p.cel; additive). Every finished step unlocks its technique, rewards pay once.
import { bus } from './events.js';
import { CEL_QUEST, CEL_JUTSU } from './celData.js';
import { claim, giveTitle } from './progress.js';
import { addXp } from './state.js';
export function ensureCel(p) {
  const c = p.cel = p.cel || {}; if (c.step == null) c.step = 0; if (c.n == null) c.n = 0; if (!c.done) c.done = []; if (c.god == null) c.god = false;
  if (p.clan === 'celestial') { // the signature used to be Push; swap it on the bar for Divine Judgment (additive migration)
    const i = (p.jutsuSlots || []).indexOf('push'); if (i >= 0 && !(p.unlocked || []).includes('push')) p.jutsuSlots[i] = 'cel_judgment'; syncCel(p); }
  return c;
}
export function isCel(p) { return !!p && (p.clan === 'celestial' || !!(p.cel && p.cel.granted)); }
export function celStep(p) { return ensureCel(p).step; } // number of finished steps (0..6)
export function questStep(p) { const c = ensureCel(p); if (c.cancelled) return null; return c.step < CEL_QUEST.length ? CEL_QUEST[c.step] : null; }
export function cancelCel(p) {
  if (!isCel(p)) return false;
  const c = ensureCel(p); if (c.step >= CEL_QUEST.length || c.cancelled) return false;
  c.n = 0; c.cancelled = true;
  bus.emit('celQuest', { cancel: true });
  bus.emit('toast', { text: '✖ Celestial Path paused (restart anytime in Bloodline → Clan)' });
  return true;
}
export function restartCel(p) {
  if (!isCel(p)) return false;
  const c = ensureCel(p); if (c.step >= CEL_QUEST.length) return false;
  delete c.cancelled; c.n = 0;
  bus.emit('celQuest', { restart: true, step: c.step });
  bus.emit('toast', { text: '☀ Celestial Path resumed!', kind: 'good' });
  return true;
}
export function eyesOpen(p) { return ((p.powers && p.powers.eyes && p.powers.eyes.creation) || 0) > 0; }
export function syncCel(p) {
  if (!isCel(p)) return; const c = p.cel; p.unlocked = p.unlocked || [];
  for (const [id, j] of Object.entries(CEL_JUTSU)) if (j.celStep <= c.step && !p.unlocked.includes(id)) { p.unlocked.push(id); if (j.celStep > 0) bus.emit('abilityUnlock', { id, name: j.name }); }
  if (c.step >= 5) { p.powers.eyes.creation = Math.max(p.powers.eyes.creation || 0, 1); }
  if (c.step >= 6) { c.god = true; p.powers.eyes.creation = 2; }
}
const REW = [ { ryo: 1500, xp: 1500 }, { ryo: 2500, xp: 2500 }, { ryo: 2500, xp: 3000 }, { ryo: 4000, xp: 5000 }, { ryo: 8000, xp: 9000, title: 'Eyes of Creation' }, { ryo: 15000, xp: 15000, title: 'God of the Celestial Realm' } ];
export function advance(p, why) {
  const c = ensureCel(p); if (c.step >= CEL_QUEST.length) return false; const q = CEL_QUEST[c.step];
  claim(p, 'cel_' + q.id, () => { const r = REW[c.step] || {}; p.ryo += r.ryo || 0; bus.emit('ryo'); if (r.xp) addXp(p, r.xp, 'mission'); if (r.title) giveTitle(p, r.title); });
  c.done.push(q.id); c.step++; c.n = 0; c.at = Date.now(); syncCel(p);
  const nx = CEL_QUEST[c.step];
  bus.emit('celQuest', { step: c.step, done: q, next: nx, why });
  bus.emit('toast', { text: `☀ ${q.name} complete!` + (nx ? ` Next: ${nx.name}` : ' You are the God of the Celestial Realm.'), kind: 'good' });
  return true;
}
// game events feed the current step
export function celEvent(p, ev) {
  if (!isCel(p)) return; const c = ensureCel(p); if (c.cancelled) return; const q = CEL_QUEST[c.step]; if (!q) return;
  const bump = (n = 1) => { c.n += n; if (c.n >= q.need) advance(p, ev.type); else bus.emit('celQuest', { step: c.step, n: c.n }); };
  if (q.id === 'shrine' && ev.type === 'altar') { if (p.level < q.lvl) { bus.emit('toast', { text: `The altar's light is too bright. Come back at level ${q.lvl}.`, kind: 'warn' }); return; } bump(); }
  else if (q.id === 'light' && ev.type === 'kill' && ev.by === 'cel_judgment') bump();
  else if (q.id === 'stillness' && ev.type === 'evade') bump();
  else if (q.id === 'creation' && ev.type === 'seal') bump();
  else if (q.id === 'guardian' && ev.type === 'guardian') bump();
  else if (q.id === 'ascension' && ev.type === 'wave') bump();
}
export function grantAll(p) { // owner panel: instant Ryukami (Trae: "the owner admin panel can grant it instantly")
  const c = ensureCel(p); c.granted = true; while (c.step < CEL_QUEST.length) { const q = CEL_QUEST[c.step]; c.done.push(q.id); claim(p, 'cel_' + q.id, () => {}); c.step++; } c.n = 0; syncCel(p); }
export function setStep(p, s) { const c = ensureCel(p); c.step = Math.max(0, Math.min(CEL_QUEST.length, Math.round(s))); c.n = 0; c.done = CEL_QUEST.slice(0, c.step).map(q => q.id); if (c.step < 6) c.god = false; if (c.step < 5 && p.powers.eyes.creation) delete p.powers.eyes.creation; else if (c.step === 5) p.powers.eyes.creation = 1;
  p.unlocked = (p.unlocked || []).filter(id => !(CEL_JUTSU[id] && CEL_JUTSU[id].celStep > c.step)); syncCel(p); }

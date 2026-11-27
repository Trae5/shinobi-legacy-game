// v1.116 The Sealed Beast (quest id sealedbeast): the real trial chain that earns a tailed beast. Save data in p.sb (additive).
import { bus } from './events.js';
import { BEASTS } from './data.js';
import { claim, giveTitle } from './progress.js';
import { addXp } from './state.js';
import { rel } from '../ow/spots.js';
export const SB_SHRINE = rel('seal', 150, -150); // the old sealing shrine, east of the river past the bridge (1.2 open world: the Sealing Crater, north-east Emberwood)
export const SB_STEPS = [
  { id: 'kushiro', name: 'The Sealing Master', desc: 'Choose the beast you will seal (below), then talk to Sealing Master Kushiro in the village.', need: 1 },
  { id: 'control', name: 'Trial of Chakra Control', desc: 'Prove your control: cast 20 jutsu.', need: 20 },
  { id: 'guardians', name: 'Trial of the Shrine Guardians', desc: 'Travel to the old sealing shrine in the Sealing Crater (north-east Emberwood) and touch the seal stone. Defeat its 3 guardians.', need: 3 },
  { id: 'battle', name: 'The Sealing Battle', desc: 'Touch the seal stone again. Break the beast\u2019s raging chakra down to a quarter of its health, then press interact inside the sealing circle before it recovers.', need: 1 },
];
export function ensureSb(p) { const s = p.sb = p.sb || {}; if (s.step == null) s.step = 0; if (s.n == null) s.n = 0; if (!s.beast) s.beast = null; sbRepair(p, s); return s; }
// v1.117.4b: repairs saves stuck partway (additive; no epoch change). A bad step number, a step past the start with no beast chosen,
// a counter past its step's need, or a finished trial whose mission never got marked (and the reverse) all get put right.
function sbRepair(p, s) { const L = SB_STEPS.length; const done = !!(p.missions && (p.missions.done || []).includes('sealedbeast'));
  if (typeof s.step !== 'number' || !isFinite(s.step) || s.step < 0) s.step = 0; s.step = Math.min(Math.floor(s.step), L);
  if (s.beast && !BEASTS[s.beast]) s.beast = null;
  if (done) { s.step = L; if (!s.beast && p.powers && p.powers.beast) s.beast = p.powers.beast; }
  else if (s.step >= L) { if (s.beast && p.missions) { p.missions.done = p.missions.done || []; p.missions.done.push('sealedbeast'); } else { s.step = 0; s.n = 0; } }
  else if (s.step > 0 && !s.beast) { s.step = 0; s.n = 0; }
  if (typeof s.n !== 'number' || !isFinite(s.n) || s.n < 0) s.n = 0; const q = SB_STEPS[s.step]; if (q && s.n >= q.need) s.n = q.need - 1;
  if (p.missions && p.missions.active && p.missions.active.sealedbeast && s.step >= L) delete p.missions.active.sealedbeast;
}
export function sbActive(p) { const s = ensureSb(p); return !!s.beast && s.step < SB_STEPS.length; } // v1.117.4b: a beast already held (owner/admin seal) no longer blocks the trial
export function sbDone(p) { return ensureSb(p).step >= SB_STEPS.length; }
export function sbChoose(p, id) { const s = ensureSb(p); if (!BEASTS[id] || s.step > 0 || sbDone(p)) return false; s.beast = id; startMission(p);
  bus.emit('toast', { text: `🐉 ${BEASTS[id].name} chosen. Now talk to Sealing Master Kushiro in the village.`, kind: 'good' }); bus.emit('sbQuest', { step: s.step }); return true; }
// v1.117.4b: the trial shows as an active, tracked mission on the board and the HUD from the moment it starts
export function startMission(p) { if (!p.missions) return; p.missions.active = p.missions.active || {}; if (!sbDone(p) && !p.missions.active.sealedbeast) p.missions.active.sealedbeast = { progress: 0 }; if (!sbDone(p)) p.missions.tracked = 'sealedbeast'; }
export function sbProgress(p) { const s = ensureSb(p); return s.step; }
export function sbAdvance(p) { const s = ensureSb(p); const q = SB_STEPS[s.step]; if (!q) return; s.step++; s.n = 0; const nx = SB_STEPS[s.step];
  bus.emit('toast', { text: `🐉 ${q.name} complete!` + (nx ? ` Next: ${nx.name}` : ''), kind: 'good' }); bus.emit('sbQuest', { step: s.step }); }
export function sbEvent(p, ev) { if (!p || !sbActive(p)) return; const s = p.sb; const q = SB_STEPS[s.step];
  const bump = () => { s.n++; if (s.n >= q.need) sbAdvance(p); else bus.emit('sbQuest', { step: s.step, n: s.n }); };
  if (q.id === 'kushiro' && ev.type === 'talk' && ev.id === 'kushiro') bump();
  else if (q.id === 'control' && ev.type === 'cast') bump();
  else if (q.id === 'guardians' && ev.type === 'guardian') bump();
  else if (q.id === 'battle' && ev.type === 'sealed') bump(); }
export function sbCancel(p) {
  if (!p || sbDone(p)) return false;
  const s = ensureSb(p);
  const had = !!s.beast || s.step > 0 || s.n > 0 || !!(p.missions && p.missions.active && p.missions.active.sealedbeast);
  if (!had) return false;
  s.step = 0; s.n = 0; s.beast = null;
  if (p.missions && p.missions.active && p.missions.active.sealedbeast) delete p.missions.active.sealedbeast;
  if (p.missions && p.missions.tracked === 'sealedbeast') p.missions.tracked = Object.keys((p.missions && p.missions.active) || {})[0] || null;
  bus.emit('sbQuest', { cancel: true });
  bus.emit('toast', { text: '✖ Sealed Beast trial cancelled (restart from Mission Board or Kushiro)' });
  return true;
}
export function sbFinish(p) { const s = ensureSb(p); const id = s.beast; if (!id) return false; // marks first, then pays once (claim() is the duplicate guard)
  const prev = p.powers.beast; s.step = SB_STEPS.length; p.powers.beast = id; p.powers.sync = prev && prev !== id ? 1 : Math.max(p.powers.sync || 0, 1); if (p.missions.active) delete p.missions.active.sealedbeast; if (p.missions.tracked === 'sealedbeast') p.missions.tracked = null; p.missions.done = p.missions.done || []; if (!p.missions.done.includes('sealedbeast')) p.missions.done.push('sealedbeast');
  claim(p, 'sb_' + id, () => { p.ryo += 5000; bus.emit('ryo'); addXp(p, 7500, 'mission'); giveTitle(p, 'Jinchuriki'); });
  bus.emit('toast', { text: `🐉 ${BEASTS[id].name} is sealed inside you. You are a Jinchuriki!`, kind: 'good' }); bus.emit('sbQuest', { step: s.step, sealed: id }); return true; }

// v1.116 Rank Examinations (Trae's progression spec §6). Pure data + save logic; world side in game/exams.js.
import { bus } from './events.js';
import { RANKS, NPCS } from './data.js';
// to = index in RANKS this exam promotes to. steps: talk (proctor) -> kills (any enemy) -> task -> duel (proctor fight)
export const EXAMS = [
  { to: 1, name: 'Genin Exam', proctor: 'gen', kills: 3, task: { type: 'train', n: 5, label: 'Hit the training dummies 5 times' }, duel: { name: 'Examiner Sora', level: 3, hp: 1.6, dmg: 1 }, ryo: 150, xp: 300, title: null },
  { to: 2, name: 'Chunin Exam', proctor: 'aiko', kills: 6, task: { type: 'mission', n: 1, label: 'Complete 1 mission from the Mission Desk' }, duel: { name: 'Proctor Hayate', level: 7, hp: 2.4, dmg: 1.25 }, ryo: 400, xp: 780, title: 'Chunin Graduate' },
  { to: 3, name: 'Jonin Exam', proctor: 'elder', kills: 10, task: { type: 'bounty', n: 1, label: 'Complete 1 bounty' }, duel: { name: 'Jonin Examiner Raiga', level: 11, hp: 3.4, dmg: 1.5 }, ryo: 800, xp: 1500, title: null },
  { to: 4, name: 'Special Jonin Trial', proctor: 'kushiro', kills: 14, task: { type: 'herb', n: 3, label: 'Gather 3 Moonleaf Herbs' }, duel: { name: 'Tokubetsu Ibiki', level: 15, hp: 4.2, dmg: 1.7 }, ryo: 1200, xp: 2800, title: null },
  { to: 5, name: 'ANBU Selection', proctor: 'elder', kills: 18, task: { type: 'bounty', n: 2, label: 'Complete 2 bounties' }, duel: { name: 'ANBU Captain Karasu', level: 19, hp: 5, dmg: 1.9 }, ryo: 1800, xp: 4200, title: 'Masked Blade' },
  { to: 6, name: 'Kage Trial', proctor: 'elder', kills: 25, task: { type: 'boss', n: 1, label: 'Defeat Kurogane the Rogue Jonin' }, duel: { name: 'The Shadow Kage', level: 26, hp: 7, dmg: 2.2 }, ryo: 4000, xp: 10000, title: 'Kage Candidate' },
];
export const DUEL_AT = [18, 30];   // training ground edge, outside the village core
const lvlRank = lvl => { let i = 0; RANKS.forEach((r, k) => { if (lvl >= r.minLevel) i = k; }); return i; };
export function ensureExams(p) {
  if (!p.exams || typeof p.exams !== 'object') p.exams = { passed: lvlRank(p.level || 1), active: null, log: [] }; // old saves keep the rank they had
  if (!Array.isArray(p.exams.log)) p.exams.log = [];
  return p.exams;
}
export function examFor(to) { return EXAMS.find(e => e.to === to); }
export function nextExam(p) { const x = ensureExams(p); return examFor(x.passed + 1) || null; }
export function examReady(p) { const e = nextExam(p); return !!e && p.level >= RANKS[e.to].minLevel; }
export function gatedRank(p) { const x = ensureExams(p); return Math.min(lvlRank(p.level || 1), x.passed); }
export function npcName(id) { const n = NPCS.find(x => x.id === id); return n ? n.name : id; }
export const STEPS = ['talk', 'kills', 'task', 'duel'];
export function stepLabel(e, s) { return s === 'talk' ? `Report to ${npcName(e.proctor)}` : s === 'kills' ? `Defeat ${e.kills} enemies` : s === 'task' ? e.task.label : `Win the duel against ${e.duel.name}`; }
export function startExam(p) {
  const x = ensureExams(p); const e = nextExam(p); if (!e) return 'You hold the highest rank';
  if (x.active) return 'An exam is already in progress';
  if (p.level < RANKS[e.to].minLevel) return `Reach level ${RANKS[e.to].minLevel} first`;
  x.active = { to: e.to, step: 0, n: 0, t: Date.now() }; bus.emit('exam', { type: 'start', to: e.to }); return null;
}
export function cancelExam(p) { const x = ensureExams(p); if (!x.active) return false; const e = examFor(x.active.to); x.active = null; bus.emit('exam', { type: 'quit' }); bus.emit('toast', { text: `✖ ${e ? e.name : 'Exam'} cancelled (retake any time in Menu → Exams)` }); return true; }
export const quitExam = cancelExam;
function adv(p, x, e) { x.active.step += 1; x.active.n = 0; bus.emit('exam', { type: 'step', to: e.to, step: STEPS[x.active.step] }); }
// ev: {type:'talk',id} | {type:'kill',e} | {type:'train'} | {type:'mission'} | {type:'bounty'} | {type:'herb'} | {type:'boss'}
export function examEvent(p, ev) {
  const x = ensureExams(p); const a = x.active; if (!a) return; const e = examFor(a.to); if (!e) return; const s = STEPS[a.step];
  if (s === 'talk' && ev.type === 'talk' && ev.id === e.proctor) return adv(p, x, e);
  if (s === 'kills' && ev.type === 'kill' && !(ev.e && ev.e.examDuel)) { a.n += 1; bus.emit('exam', { type: 'progress' }); if (a.n >= e.kills) adv(p, x, e); return; }
  if (s === 'task' && ev.type === e.task.type) { a.n += 1; bus.emit('exam', { type: 'progress' }); if (a.n >= e.task.n) adv(p, x, e); return; }
  if (s === 'duel' && ev.type === 'kill' && ev.e && ev.e.examDuel === a.to) return passExam(p);
}
export function passExam(p) {
  const x = ensureExams(p); const a = x.active; if (!a) return; const e = examFor(a.to);
  const key = 'r' + e.to; if (x.log.some(l => l.k === key)) { x.active = null; return; } // never pay twice
  x.log.push({ k: key, at: Date.now() }); x.passed = Math.max(x.passed, e.to); x.active = null;
  p.ryo += e.ryo; bus.emit('ryo');
  if (e.title) { p.titlesOwned = Array.isArray(p.titlesOwned) ? p.titlesOwned : []; if (!p.titlesOwned.includes(e.title)) p.titlesOwned.push(e.title); }
  bus.emit('exam', { type: 'pass', to: e.to, ryo: e.ryo, xp: e.xp, title: e.title });
  bus.emit('rankup', { rank: RANKS[e.to].name });
}
export function examLine(p) {
  const x = ensureExams(p); const a = x.active; if (!a) return examReady(p) ? `📝 ${nextExam(p).name} is open (Menu → Exams)` : '';
  const e = examFor(a.to); const s = STEPS[a.step]; const tot = s === 'kills' ? e.kills : s === 'task' ? e.task.n : 0;
  return `📝 ${e.name} ${a.step + 1}/4: ${stepLabel(e, s)}${tot ? ` (${a.n}/${tot})` : ''}`;
}

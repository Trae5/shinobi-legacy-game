// v1.120.28t clan mastery: 7 levels per clan, saved additively in profile.bleach.cx.m[clanId]. Pure logic (no DOM), unit-tested.
import { BY, LEVELS, XP_AT, UNLOCKS, XP_SRC, FORMS, QUEST_HOOKS } from './data.js';
import { cxOf } from './roll.js';
export function mrec(b, id) { const x = cxOf(b); return x.m[id] || (x.m[id] = { xp: 0, got: {}, q: { st: 0, done: {}, fin: 0 }, sec: {}, tr: { d: '', n: 0 } }); }
export function levelOf(xp) { let l = 1; for (let i = 0; i < XP_AT.length; i++) if (xp >= XP_AT[i]) l = i + 1; return l; }
export function levelInfo(b, id) { const m = mrec(b, id), lv = levelOf(m.xp), nx = XP_AT[lv] ?? null; return { lv, name: LEVELS[lv - 1], xp: m.xp, from: XP_AT[lv - 1], to: nx, k: nx === null ? 1 : (m.xp - XP_AT[lv - 1]) / (nx - XP_AT[lv - 1]) }; }
const today = () => new Date().toISOString().slice(0, 10);
// grant XP from a source; returns { add, lv, ups: [levels newly reached], rewards: [text] }. Level rewards are granted once per level (m.got[lv]).
export function addXp(b, id, src, n = 1) {
  if (!BY[id]) return { add: 0 }; const m = mrec(b, id); const c = BY[id]; let base = (XP_SRC[src] || 0) * n;
  if (src === 'train') { if (m.tr.d !== today()) { m.tr.d = today(); m.tr.n = 0; } const room = Math.max(0, XP_SRC.trainCap - m.tr.n); base = Math.min(base, room); m.tr.n += base; }
  const mul = c.pas.reduce((a, p) => a * (p.fx.mxp || 1), 1); const add = Math.round(base * mul); if (add <= 0) return { add: 0, lv: levelOf(m.xp), ups: [], rewards: [] };
  const lv0 = levelOf(m.xp); m.xp += add; const lv1 = levelOf(m.xp); const ups = [], rewards = [];
  for (let l = lv0 + 1; l <= lv1; l++) { ups.push(l); if (!m.got[l]) { m.got[l] = 1; const u = UNLOCKS[l - 1]; rewards.push(u.txt.replace('<clan>', shortName(id))); const t = titleFor(id, u); if (t) addTitle(b, t); } }
  return { add, lv: lv1, ups, rewards };
}
export const shortName = (id) => BY[id] ? BY[id].name.replace(' Bloodline', '') : id;
function titleFor(id, u) { if (!u.title) return null; return u.title === 'clan' ? BY[id].title : shortName(id) + ' ' + u.title; }
export function addTitle(b, t) { const x = cxOf(b); if (!x.titles.includes(t)) x.titles.push(t); }
// the perks the current level gives (engine.js reads this every cast)
export function perks(b, id) {
  const lv = levelOf(mrec(b, id).xp); const p = { lv, dmg: 0, cdr: 0, vars: [], prog: false, pas2: 0, ult: 0, form: false };
  for (const u of UNLOCKS) { if (u.lv > lv) break; p.dmg += u.dmg || 0; p.cdr += u.cdr || 0; if (u.var !== undefined) p.vars.push(u.var); if (u.prog) p.prog = true; if (u.pas2) p.pas2 = u.pas2; p.ult += u.ult || 0; if (u.form) p.form = true; }
  if (p.form && !FORMS[id]) p.dmg += 0.06; // Transcendent Mastery for clans without a transformation
  const q = mrec(b, id).q; if (q.fin) p.ult += 0.15; // Drop 2: a finished questline upgrades the ultimate
  return p;
}
// ---------- QUEST API for Drop 2 (the questline worker plugs in here; saves in m.q, additive) ----------
// quest.progress(b, id) -> { st, of, done: {stageId:1}, fin, stages } · quest.step(b, id, stageId) -> true once per stage (+250 XP)
// quest.complete(b, id) -> { ok, rewards } once (+600 XP, the clan's exclusive title and ultimate +15%) · secret(b, id, key) -> true once (+120 XP)
export const quest = {
  hooks: QUEST_HOOKS,
  progress(b, id) { const q = mrec(b, id).q, h = QUEST_HOOKS[id]; return { st: q.st, of: h ? h.stages.length : 0, done: { ...q.done }, fin: !!q.fin, stages: h ? h.stages : [] }; },
  step(b, id, stage) { const q = mrec(b, id).q; if (q.done[stage]) return false; q.done[stage] = 1; q.st = Object.keys(q.done).length; addXp(b, id, 'quest'); return true; },
  complete(b, id) { const q = mrec(b, id).q; if (q.fin) return { ok: false }; q.fin = 1; const r = addXp(b, id, 'questFinal'); addTitle(b, BY[id].title); return { ok: true, rewards: r.rewards }; },
};
export function secret(b, id, key) { const m = mrec(b, id); if (m.sec[key]) return false; m.sec[key] = 1; addXp(b, id, 'secret'); return true; }

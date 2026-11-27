// v1.120.27t BLEACH-WORLD HUD (Trae, Nov 11 10:29 PM: "this gone be only for the bleach side"): pure rules, no DOM. Unit-tested in test/_bwhud_unit.mjs.
// Everything here reads real game state: the Bleach map's zones/spots, the Soul Reaper save (profile.bleach) and its rank/quest data.
import { RANKS, QUESTS, SHIKAI, TRIALS, rankNeeds, pressure, nameNeeds, availableQuests } from '../sr/data.js';
export { availableQuests, QUESTS };
// the location banner's kanji line, one per real zone (the names these places carry); a zone without one shows no kanji line
export const KANJI = { seireitei: '瀞霊廷', rukongai: '流魂街', quincy: '滅却師', crossroads: '穿界門', karakura: '空座町', hueco: '虚圏', realm: '精神世界' };
export const REALM = { name: 'Inner World', sub: 'Your Zanpakutō\u2019s world', col: '#e8d9a0' };
// banner text for where the player stands: the zone (big line) + its region and the nearest named place within reach (small line)
export function locOf(zones, places, zoneId, x, z, inRealm, reach = 75) {
  if (inRealm) return { id: 'realm', kanji: KANJI.realm, title: REALM.name, sub: REALM.sub, col: REALM.col };
  const Z = zones[zoneId]; if (!Z) return { id: '', kanji: '', title: 'Bleach World', sub: '', col: '#fff' };
  let best = null, bd = reach;
  for (const s of places || []) { if (!s || !s.name || (s.zone && s.zone !== zoneId)) continue; const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } }
  return { id: zoneId, kanji: KANJI[zoneId] || '', title: Z.name, sub: Z.sub + (best ? ' \u00b7 ' + best.name : ''), col: Z.col };
}
// hotbar: the key label the Soul Reaper bar shows -> the input action a tap on the slot fires (the same action the key fires)
export function slotAction(key) { const k = String(key || '').trim().toUpperCase(); if (/^[1-9]$/.test(k)) return 'jutsu' + k; if (k === '0') return 'jutsu10'; return { Y: 'formUp', F: 'throw', V: 'sage' }[k] || null; }
export function keyLabel(code, fallback) { if (!code || typeof code !== 'string') return fallback || ''; return code.replace(/^Shift\+/, '\u21e7').replace(/^Digit/, '').replace(/^Key/, '').replace(/^Numpad/, 'N').replace(/^(Shift|Control|Alt)(Left|Right)$/, '$1').replace(/^Space$/, 'Space'); }
// which original icon a slot gets, from its real ability name (Kido / Shikai kit kind / movement)
const SK = {}; for (const [type, S] of Object.entries(SHIKAI)) for (const k of S.kit) SK[k.name] = { kind: k.kind, type };
export function iconOf(label) {
  const l = String(label || '');
  if (/Shakkaho/i.test(l)) return { ic: 'orb' }; if (/Hainawa|Bakudo/i.test(l)) return { ic: 'rope' }; if (/Byakurai/i.test(l)) return { ic: 'bolt' };
  if (/Flash Step|Shunpo/i.test(l)) return { ic: 'step' }; if (/flare/i.test(l)) return { ic: 'flare' }; if (/Release Shikai|^Seal$/i.test(l)) return { ic: 'blade' };
  const s = SK[l]; if (s) return { ic: s.kind, type: s.type }; return { ic: 'rune' };
}
// bars
export const clamp01 = (v) => (v > 0 ? (v < 1 ? v : 1) : 0);
export function xpBar(b) { const i = b.rank | 0, nx = rankNeeds(b); const cur = RANKS[i] && RANKS[i].req.xp || 0; const nr = RANKS[i + 1]; if (!nr) return { f: 1, txt: 'MAX' };
  const need = nr.req.xp || cur; const xp = b.xp | 0; const ready = !nx || !nx.some(n => n.what === 'Soul XP');
  return { f: ready ? 1 : clamp01((xp - cur) / Math.max(1, need - cur)), txt: xp + ' / ' + need, ready }; }
export const PRESSURE_TOP = pressure({ rank: RANKS.length - 1, shikai: 1, mastery: 100 });
export function pressureBar(b, rel) { const v = Math.round(pressure(b) * (rel ? 1.2 : 1)); return { v, f: clamp01(v / (PRESSURE_TOP * 1.2)) }; }
export const SHIKAI_DRAIN = 0.8; // reiatsu per second while released (the Soul Reaper regen rule)
export function shikaiBar(b, rel, ra, raMax) {
  if (!b || !b.shikai) { const why = !b ? '' : !b.named ? 'Learn your Zanpakut\u014d\u2019s name' + (nameNeeds(b).length ? ' (' + nameNeeds(b).join(', ') + ')' : '') : 'Win your spirit\u2019s challenge'; return { has: false, why }; }
  return { has: true, rel: !!rel, mastery: Math.max(0, Math.min(100, b.mastery | 0)), trust: b.trust | 0, dur: rel ? Math.max(0, ra) / SHIKAI_DRAIN : null, f: rel ? clamp01(ra / raMax) : 1 };
}
export function fmtDur(s) { if (s == null) return ''; s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
// the quest log: every Soul Reaper quest the save has started, current first
export function questLog(b) { const out = []; for (const [id, Q] of Object.entries(QUESTS)) { const st = b && b.quests && b.quests[id]; if (!st) continue; out.push({ id, name: Q.name, done: !!st.done, step: st.step | 0, steps: Q.steps, n: st.n | 0, need: st.need | 0, main: Q.main | 0 }); }
  return out.sort((a, c) => (a.done - c.done) || ((a.main || 99) - (c.main || 99))); }
export function rankLadder(b) { const i = b.rank | 0; return { cur: RANKS[i], next: RANKS[i + 1] || null, needs: rankNeeds(b) || [], idx: i, total: RANKS.length }; }
export function trialList(b) { return Object.entries(TRIALS).map(([id, name]) => ({ id, name, done: !!(b.trials && b.trials[id]) })); }
// the tracked objective's map target (the same targets the Soul Reaper tracker's arrow points at)
export function guideTarget(q, acad, grounds, x, z) {
  if (!q) return null; if (q.sr_entrance && !q.sr_entrance.done) return acad ? { x: acad.x, z: acad.z, name: 'Academy' } : null;
  if ((q.sr_first_hollow && !q.sr_first_hollow.done) || (q.sr_whisper && !q.sr_whisper.done && q.sr_whisper.step === 0) || (q.sr_shikai && !q.sr_shikai.done && q.sr_shikai.step === 1)) {
    let bd = 1e9, t = null; for (const G of grounds || []) { const d = Math.hypot(G.x - x, G.z - z); if (d < bd) { bd = d; t = G; } } return t ? { x: t.x, z: t.z, name: t.name || 'Hollow grounds' } : null; }
  return null;
}
// the controls card (Trae, 10:36 PM: "have like controls to like open the portal to teleport somewhere or what button to pop shikai then bankai than to enter realm"):
// the REAL bound key for each Bleach action (the player's own key settings), locked ones greyed. H folds it (saved per device).
export const CONTROLS = [
  { id: 'travel', label: 'Senkaimon · travel (world map)', act: 'map', ui: 'map' },
  { id: 'shikai', label: 'Release / seal Shikai', act: 'formUp' },
  { id: 'bankai', label: 'Bankai', act: null, never: 'not in the game yet' },
  { id: 'realm', label: 'Meditate · Inner World', act: 'realm' },
  { id: 'flash', label: 'Flash Step', act: 'throw' },
  { id: 'kido', label: 'Kidō spells', act: 'jutsu1', range: ['jutsu1', 'jutsu3'] },
  { id: 'skit', label: 'Shikai moves', act: 'jutsu4', range: ['jutsu4', 'jutsu6'] },
  { id: 'flare', label: 'Reiatsu flare', act: 'sage' },
  { id: 'atk', label: 'Attack / heavy', act: 'light', pair: 'heavy' },
  { id: 'block', label: 'Block (hold)', act: 'block' },
  { id: 'dash', label: 'Dash · sprint', act: 'dodge' },
  { id: 'talk', label: 'Talk', act: 'interact' },
];
// is it usable for this save right now? (the same gates the Soul Reaper code applies)
export function ctlState(id, b, rel) {
  if (id === 'bankai') return { on: false, why: 'not in the game yet' };
  if (!b || !b.race) return { on: id === 'travel', why: 'choose your path' };
  if (id === 'shikai') return b.shikai ? { on: true } : { on: false, why: 'locked' };
  if (id === 'skit') return b.shikai ? (rel ? { on: true } : { on: false, why: 'release Shikai first' }) : { on: false, why: 'locked' };
  if (id === 'realm') return b.flags && b.flags.whisper ? { on: true } : { on: false, why: 'locked' };
  return { on: true };
}
export function ctlKey(keys, c) { const k = (a) => keyLabel(keys && keys[a], DEF[a]); if (c.never) return ''; if (c.ui === 'map') return k('map'); if (c.range) return k(c.range[0]) + '–' + k(c.range[1]); if (c.pair) return k(c.act) + ' / ' + k(c.pair); return k(c.act); }
const DEF = { map: 'M', formUp: 'Y', realm: 'R', throw: 'F', jutsu1: '1', jutsu3: '3', jutsu4: '4', jutsu6: '6', sage: 'V', light: 'J', heavy: 'K', block: 'Q', dodge: 'Shift', interact: 'E' };
export { RANKS, SHIKAI };

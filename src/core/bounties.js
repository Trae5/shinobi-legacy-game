// v1.116 Bounty system (Trae's progression spec §7). Pure data + save logic; the world side lives in game/bounties.js.
import { bus } from './events.js';
import * as S from './state.js';
import { rel } from '../ow/spots.js';

export const BOUNTY_TIERS = { D: '#9aa3ad', C: '#4fd16a', B: '#4fa3ff', A: '#b46bff', S: '#e8b931' };
export const HUNTER_RANKS = [[0, 'Novice Hunter'], [5, 'Tracker'], [15, 'Bounty Hunter'], [35, 'Elite Hunter'], [70, 'Legendary Hunter']];

// kind 'sweep' = defeat N rogue ninja (repeatable) · 'named' = a wanted rogue spawns in the world (first clear pays full, repeats pay half)
// kind 'boss' = defeat Kurogane (repeatable) · 'player' = contracts on other players (needs PvP, a later update)
export const BOUNTIES = [
  { id: 'sw_d', kind: 'sweep', tier: 'D', name: 'Camp Cleanup', desc: 'Defeat 3 rogue ninja anywhere.', count: 3, minLevel: 1, ryo: 120, xp: 150, pts: 1 },
  { id: 'sw_c', kind: 'sweep', tier: 'C', name: 'Thin the Rogue Ranks', desc: 'Defeat 6 rogue ninja.', count: 6, minLevel: 5, ryo: 300, xp: 420, pts: 2 },
  { id: 'sw_b', kind: 'sweep', tier: 'B', name: 'Border Patrol', desc: 'Defeat 10 rogue ninja.', count: 10, minLevel: 10, ryo: 600, xp: 960, pts: 3 },
  { id: 'sw_a', kind: 'sweep', tier: 'A', name: 'Purge the Forest', desc: 'Defeat 16 rogue ninja.', count: 16, minLevel: 18, ryo: 1100, xp: 1800, pts: 5 },
  { id: 'bs_k', kind: 'boss', tier: 'B', name: 'Wanted: Kurogane', desc: 'Defeat the Rogue Jonin Kurogane in the arena.', count: 1, minLevel: 8, ryo: 900, xp: 1400, pts: 4 },
  { id: 'nm_hayato', kind: 'named', tier: 'D', name: 'Hayato the Pickpocket', desc: 'A thief hiding at the west rogue camp.', target: 'Hayato the Pickpocket', at: [-24, -84], level: 3, hpMul: 2, dmgMul: 1.1, minLevel: 2, ryo: 250, xp: 360, pts: 2 },
  { id: 'nm_mizuki', kind: 'named', tier: 'C', name: 'Mizuki of the Broken Blade', desc: 'A deserter swordswoman deep in the forest.', target: 'Mizuki · Broken Blade', at: [6, -100], level: 7, hpMul: 2.8, dmgMul: 1.3, minLevel: 6, ryo: 550, xp: 780, pts: 3 },
  { id: 'nm_goro', kind: 'named', tier: 'B', name: 'Goro Ironfist', desc: 'A brute who took over the east rogue camp.', target: 'Goro Ironfist', at: [30, -114], level: 12, hpMul: 3.8, dmgMul: 1.55, minLevel: 11, ryo: 1000, xp: 1450, pts: 5 },
  { id: 'nm_akane', kind: 'named', tier: 'A', name: 'Akane the Crimson Viper', desc: 'A poison specialist stalking the river road.', target: 'Akane · Crimson Viper', at: [40, -62], level: 18, hpMul: 5, dmgMul: 1.85, minLevel: 17, ryo: 1800, xp: 2900, pts: 8 },
  { id: 'nm_yami', kind: 'named', tier: 'S', name: 'Yamigarasu, the Night Crow', desc: "Kurogane's old partner. Waits near the arena.", target: 'Yamigarasu · Night Crow', at: [22, -150], level: 26, hpMul: 8, dmgMul: 2.3, minLevel: 25, ryo: 4000, xp: 7200, pts: 15 },
  { id: 'pv_contract', kind: 'player', tier: 'A', name: 'Player Bounty Contracts', desc: 'Place or claim bounties on other players.', soon: true },
];
// 1.2 open world (stage 2a): the four wanted rogues each hold their own hideout out in the wilds (ow/spots.js); Yamigarasu stays by the arena
for (const [id, k, d] of [['nm_hayato', 'b_hayato', 'A thief hiding out at the Pickpocket\u2019s Hideout, by the Lakeside Road east of the Leaf.'], ['nm_mizuki', 'b_mizuki', 'A deserter swordswoman in the Broken Blade Glade, deep in the Emberwood north-west of the Leaf.'],
  ['nm_goro', 'b_goro', 'A brute who took over the Ironfist Quarry by the Mesa Road, west of the Leaf.'], ['nm_akane', 'b_akane', 'A poison specialist stalking Viper Ford on the Kawa, south of the Leaf.']]) { const b = BOUNTIES.find(x => x.id === id); const at = rel(k, b.at[0], b.at[1]); if (at[0] !== b.at[0] || at[1] !== b.at[1]) { b.at = at; b.desc = d; } }
export const bountyById = (id) => BOUNTIES.find(b => b.id === id);

export function ensureBounty(p) {
  const b = p.bounty = (p.bounty && typeof p.bounty === 'object') ? p.bounty : {};
  b.active = b.active && bountyById(b.active.id) ? b.active : null; b.done = b.done || {}; b.pts = b.pts || 0; b.paid = b.paid || {}; return b;
}
export function hunterRank(p) {
  const pts = ensureBounty(p).pts; let i = 0; for (let k = 0; k < HUNTER_RANKS.length; k++) if (pts >= HUNTER_RANKS[k][0]) i = k;
  const next = HUNTER_RANKS[i + 1]; return { name: HUNTER_RANKS[i][1], pts, next: next ? next[0] : null, nextName: next ? next[1] : null, floor: HUNTER_RANKS[i][0] };
}
export function bountyStatus(p, def) {
  const b = ensureBounty(p);
  if (def.soon) return 'soon';
  if (b.active && b.active.id === def.id) return 'active';
  if (p.level < (def.minLevel || 1)) return 'locked';
  return 'available';
}
export function rewardFor(p, def) { const first = !(ensureBounty(p).done[def.id] > 0); const half = def.kind === 'named' && !first; const m = half ? 0.5 : 1; return { ryo: Math.round(def.ryo * m), xp: Math.round(def.xp * m), pts: half ? Math.ceil(def.pts / 2) : def.pts, first }; }

export function acceptBounty(p, id) {
  const def = bountyById(id); const b = ensureBounty(p); if (!def || def.soon) return 'That contract is not available yet';
  if (p.level < (def.minLevel || 1)) return `Requires level ${def.minLevel}`;
  if (b.active) return 'Finish or drop your current bounty first';
  b.active = { id, prog: 0, t: Date.now(), n: (b.done[id] || 0) + 1 }; bus.emit('bounty', { type: 'accept', id }); return null;
}
export function dropBounty(p) { const b = ensureBounty(p); if (!b.active) return false; const id = b.active.id; const def = bountyById(id); b.active = null; bus.emit('bounty', { type: 'drop', id }); bus.emit('toast', { text: `✖ Bounty dropped${def ? ': ' + def.name : ''}` }); return true; }

// called by the game for every kill. e = the enemy (kind, isBoss, bountyId)
export function bountyKill(p, e) {
  const b = ensureBounty(p); const a = b.active; if (!a) return;
  const def = bountyById(a.id); if (!def) return;
  let hit = false;
  if (def.kind === 'sweep' && !e.isBoss && !e.isDummy && !e.rinKind) hit = true;
  if (def.kind === 'boss' && e.isBoss) hit = true;
  if (def.kind === 'named' && e.bountyId === def.id) hit = true;
  if (!hit) return;
  a.prog += 1; const need = def.count || 1;
  if (a.prog < need) { bus.emit('toast', { text: `🎯 Bounty: ${def.name} ${a.prog}/${need}`, kind: 'good', quiet: true }); bus.emit('bounty', { type: 'progress', id: def.id }); return; }
  completeBounty(p, def);
}
function completeBounty(p, def) {
  const b = ensureBounty(p); const a = b.active; const key = def.id + '#' + (a ? a.n : 0);
  const r = rewardFor(p, def);
  b.active = null; b.done[def.id] = (b.done[def.id] || 0) + 1;
  if (b.paid[key]) return; b.paid[key] = Date.now(); // pay once per run, even if this fires twice
  p.ryo += r.ryo; bus.emit('ryo'); S.addXp(p, r.xp, 'bounty'); b.pts += r.pts;
  bus.emit('bounty', { type: 'complete', id: def.id, reward: r });
}
export function bountyLine(p) { const b = ensureBounty(p); const a = b.active; if (!a) return null; const def = bountyById(a.id); return def ? { def, prog: a.prog, need: def.count || 1 } : null; }

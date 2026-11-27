// v1.116 Achievements (Trae's progression spec §10). Data-driven: each achievement reads the real save (p) and
// returns [current, needed]. Granted once (p.ach[id] = timestamp) so rewards can never be paid twice.
import { bus } from './events.js';
import { RANKS, CLANS, VILLAGES, NPCS } from './data.js';
import { CLAN_ROLL } from './rinData.js';
import * as S from './state.js';

const tierOf = (id) => (CLANS[id] && CLANS[id].rarity) || (CLAN_ROLL.find(c => c.id === id) || {}).tier || 'Common';
const TIER_RANK = { Common: 0, Uncommon: 1, Rare: 2, Epic: 3, Legendary: 4, Mythical: 5, Secret: 6, Celestial: 7 };
const rankAt = (p) => S.rankIndex(S.rankOf(p));
const bestMastery = (p) => Math.max(1, ...S.knownJutsu(p).map(id => S.masteryOf(p, id).lvl));
const countMastery = (p, lvl) => S.knownJutsu(p).filter(id => S.masteryOf(p, id).lvl >= lvl).length;
const visited = (p) => (p.visited || []).filter(v => VILLAGES[v]).length;
const done = (p) => (p.missions.done || []).length + Object.values(p.missions.runs || {}).reduce((a, b) => a + b, 0);
const rk = (name) => Math.max(0, RANKS.findIndex(r => r.name === name));

export const ACH_CATS = [['explore', 'Exploration', '🧭'], ['combat', 'Combat', '⚔️'], ['boss', 'Boss Victories', '👹'], ['rank', 'Rank Advancement', '🎖'], ['jutsu', 'Jutsu Mastery', '🌀'], ['clan', 'Clan & Bloodline', '🏯'], ['beast', 'Tailed Beasts', '🦊'], ['missions', 'Missions', '📜'], ['bounty', 'Bounties', '🎯'], ['craft', 'Crafting', '🔨']];

// reward: { ryo, xp, title }  (titles are exclusive: only from achievements)
export const ACHIEVEMENTS = [
  { id: 'ex_travel3', cat: 'explore', name: 'Wandering Shinobi', desc: 'Visit 3 different villages', test: p => [visited(p), 3], reward: { ryo: 300 } },
  { id: 'ex_travel5', cat: 'explore', name: 'Five Nations', desc: 'Visit all 5 hidden villages', test: p => [visited(p), 5], reward: { ryo: 1000, title: 'Wanderer of the Five Nations' } },
  { id: 'ex_talk5', cat: 'explore', name: 'Friendly Face', desc: 'Talk to 5 different villagers', test: p => [(p.talkedTo || []).length, 5], reward: { ryo: 150 } },
  { id: 'ex_talkall', cat: 'explore', name: 'Everyone Knows You', desc: `Talk to all ${NPCS.length} villagers`, test: p => [(p.talkedTo || []).filter(n => NPCS.some(x => x.id === n)).length, NPCS.length], reward: { ryo: 600, title: 'Voice of the Village' } },

  { id: 'cb_1', cat: 'combat', name: 'First Blood', desc: 'Defeat your first enemy', test: p => [p.kills || 0, 1], reward: { ryo: 50 } },
  { id: 'cb_25', cat: 'combat', name: 'Rogue Hunter', desc: 'Defeat 25 enemies', test: p => [p.kills || 0, 25], reward: { ryo: 300 } },
  { id: 'cb_100', cat: 'combat', name: 'Hundred Battles', desc: 'Defeat 100 enemies', test: p => [p.kills || 0, 100], reward: { ryo: 1000, title: 'Veteran of a Hundred Battles' } },
  { id: 'cb_500', cat: 'combat', name: 'Living Legend', desc: 'Defeat 500 enemies', test: p => [p.kills || 0, 500], reward: { ryo: 4000, title: 'Living Legend' } },

  { id: 'bs_1', cat: 'boss', name: 'Rogue Jonin Down', desc: 'Defeat Kurogane, the rogue jonin', test: p => [p.bossKills || 0, 1], reward: { ryo: 500 } },
  { id: 'bs_5', cat: 'boss', name: 'Boss Slayer', desc: 'Win 5 boss fights', test: p => [p.bossKills || 0, 5], reward: { ryo: 1500, title: 'Boss Slayer' } },
  { id: 'bs_vex', cat: 'boss', name: 'God of the Void', desc: 'Awaken the Vex bloodline', test: p => [p.vex && p.vex.awake ? 1 : 0, 1], reward: { ryo: 3000 } },

  { id: 'rk_gen', cat: 'rank', name: 'Genin', desc: 'Reach Genin rank', test: p => [Math.min(rankAt(p), rk('Genin')), rk('Genin')], reward: { ryo: 100 } },
  { id: 'rk_chu', cat: 'rank', name: 'Chunin', desc: 'Reach Chunin rank', test: p => [Math.min(rankAt(p), rk('Chunin')), rk('Chunin')], reward: { ryo: 300 } },
  { id: 'rk_jon', cat: 'rank', name: 'Jonin', desc: 'Reach Jonin rank', test: p => [Math.min(rankAt(p), rk('Jonin')), rk('Jonin')], reward: { ryo: 800 } },
  { id: 'rk_anbu', cat: 'rank', name: 'Shadow Ops', desc: 'Reach ANBU rank', test: p => [Math.min(rankAt(p), rk('ANBU')), rk('ANBU')], reward: { ryo: 1500, title: 'ANBU Black Ops' } },
  { id: 'rk_kage', cat: 'rank', name: 'Kage', desc: 'Reach Kage-level rank', test: p => [Math.min(rankAt(p), rk('Kage-level')), rk('Kage-level')], reward: { ryo: 5000, title: 'Shadow of the Village' } },
  { id: 'lv_25', cat: 'rank', name: 'Seasoned', desc: 'Reach level 25', test: p => [p.level, 25], reward: { ryo: 500 } },

  { id: 'jm_adept', cat: 'jutsu', name: 'Adept', desc: 'Get any jutsu to mastery Lv 3', test: p => [Math.min(bestMastery(p), 3), 3], reward: { ryo: 150 } },
  { id: 'jm_3adept', cat: 'jutsu', name: 'Versatile', desc: 'Get 3 jutsu to Adept (Lv 3)', test: p => [countMastery(p, 3), 3], reward: { ryo: 400 } },
  { id: 'jm_master', cat: 'jutsu', name: 'Jutsu Master', desc: 'Get any jutsu to Master (Lv 7)', test: p => [Math.min(bestMastery(p), 7), 7], reward: { ryo: 1000, title: 'Jutsu Master' } },
  { id: 'jm_gm', cat: 'jutsu', name: 'Grandmaster', desc: 'Get any jutsu to Grandmaster (Lv 10)', test: p => [Math.min(bestMastery(p), 10), 10], reward: { ryo: 3000, title: 'Grandmaster of Jutsu' } },

  { id: 'cl_rare', cat: 'clan', name: 'Good Blood', desc: 'Belong to a Rare or rarer clan', test: p => [TIER_RANK[tierOf(p.clan)] >= 2 ? 1 : 0, 1], reward: { ryo: 150 } },
  { id: 'cl_leg', cat: 'clan', name: 'Legendary Bloodline', desc: 'Belong to a Legendary or rarer clan', test: p => [TIER_RANK[tierOf(p.clan)] >= 4 ? 1 : 0, 1], reward: { ryo: 500 } },
  { id: 'cl_myth', cat: 'clan', name: 'Mythical Blood', desc: 'Belong to a Mythical clan', test: p => [TIER_RANK[tierOf(p.clan)] >= 5 ? 1 : 0, 1], reward: { ryo: 1000, title: 'Mythical Bloodline' } },
  { id: 'cl_secret', cat: 'clan', name: 'One in Two Thousand', desc: 'Roll a Secret clan (Rin or Vex)', test: p => [TIER_RANK[tierOf(p.clan)] >= 6 ? 1 : 0, 1], reward: { ryo: 3000, title: 'The Chosen Blood' } },
  { id: 'cl_celestial', cat: 'clan', name: 'One in Ten Thousand', desc: 'Roll the Ryukami clan (Celestial)', test: p => [TIER_RANK[tierOf(p.clan)] >= 7 ? 1 : 0, 1], reward: { ryo: 10000, title: 'Heaven-Born' } },

  { id: 'bt_host', cat: 'beast', name: 'Jinchuriki', desc: 'Become host to a tailed beast', test: p => [p.powers && p.powers.beast ? 1 : 0, 1], reward: { ryo: 800 } },
  { id: 'bt_sync50', cat: 'beast', name: 'Half in Tune', desc: 'Reach 50% sync with your beast', test: p => [Math.min(50, Math.round((p.powers && p.powers.sync) || 0)), 50], reward: { ryo: 1000 } },
  { id: 'bt_sync100', cat: 'beast', name: 'Perfect Jinchuriki', desc: 'Reach 100% sync with your beast', test: p => [Math.min(100, Math.round((p.powers && p.powers.sync) || 0)), 100], reward: { ryo: 3000, title: 'Beast Tamer' } },

  { id: 'ms_1', cat: 'missions', name: 'Reporting for Duty', desc: 'Complete a mission', test: p => [done(p), 1], reward: { ryo: 50 } },
  { id: 'ms_10', cat: 'missions', name: 'Reliable', desc: 'Complete 10 missions', test: p => [done(p), 10], reward: { ryo: 400 } },
  { id: 'ms_30', cat: 'missions', name: 'Mission Specialist', desc: 'Complete 30 missions', test: p => [done(p), 30], reward: { ryo: 1500, title: 'Mission Specialist' } },
  { id: 'bn_1', cat: 'bounty', name: 'First Contract', desc: 'Complete a bounty', test: p => [Object.values((p.bounty && p.bounty.done) || {}).reduce((a, b) => a + b, 0), 1], reward: { ryo: 100 } },
  { id: 'bn_named', cat: 'bounty', name: 'Most Wanted', desc: 'Take down all 5 wanted rogues', test: p => [['nm_hayato', 'nm_mizuki', 'nm_goro', 'nm_akane', 'nm_yami'].filter(id => p.bounty && p.bounty.done && p.bounty.done[id]).length, 5], reward: { ryo: 3000, title: 'Bounty King' } },
  { id: 'bn_elite', cat: 'bounty', name: 'Elite Hunter', desc: 'Reach 35 hunter points', test: p => [Math.min(35, (p.bounty && p.bounty.pts) || 0), 35], reward: { ryo: 1500 } },
  { id: 'cr_1', cat: 'craft', name: 'Apprentice Smith', desc: 'Craft your first item', test: p => [Object.values(p.crafted || {}).reduce((a, b) => a + b, 0), 1], reward: { ryo: 80 } },
  { id: 'cr_max', cat: 'craft', name: 'Master Forger', desc: 'Upgrade a piece of gear to +5', test: p => [Math.max(0, ...Object.values(p.upg || {})), 5], reward: { ryo: 1500, title: 'Master Forger' } },
];

export function achProgress(p, a) { try { const [c, n] = a.test(p); return { cur: Math.max(0, Math.min(c, n)), need: n, done: !!(p.ach && p.ach[a.id]) }; } catch (e) { return { cur: 0, need: 1, done: !!(p.ach && p.ach[a.id]) }; } }

// Checks every achievement; grants new ones once. Returns the list of newly unlocked achievements.
export function checkAchievements(p) {
  if (!p) return [];
  p.ach = (p.ach && typeof p.ach === 'object') ? p.ach : {}; p.titlesOwned = Array.isArray(p.titlesOwned) ? p.titlesOwned : [];
  p.visited = Array.isArray(p.visited) ? p.visited : []; if (p.at && VILLAGES[p.at] && !p.visited.includes(p.at)) p.visited.push(p.at);
  const fresh = [];
  for (const a of ACHIEVEMENTS) {
    if (p.ach[a.id]) continue;
    const pr = achProgress(p, a); if (pr.cur < pr.need) continue;
    p.ach[a.id] = Date.now(); // mark FIRST so a failed reward can never be paid twice
    const r = a.reward || {};
    if (r.ryo) { p.ryo += r.ryo; bus.emit('ryo'); }
    if (r.title && !p.titlesOwned.includes(r.title)) p.titlesOwned.push(r.title);
    fresh.push(a);
  }
  return fresh;
}

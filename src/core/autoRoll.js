// v1.120 Auto Roll engine (Trae, Nov 11 7:41 AM "make a auto roll system" + 7:43 AM "if it lands on a legendary+ it stops").
// Pure logic: the UI passes in how to spend a spin, roll, animate and check rarity. Used by the clan and the element roll.
export const TIER_ORDER = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythical', 'Secret', 'Celestial'];
export const tierRank = (t) => { const i = TIER_ORDER.indexOf(t); return i < 0 ? 0 : i; };
export const HARD_STOP = 'Legendary'; // auto roll ALWAYS stops on Legendary or rarer
export const isLegendaryPlus = (t) => tierRank(t) >= tierRank(HARD_STOP);

// does this result stop the auto roll? minTier = '' (no rarity target) or a tier name; picks = ids the player ticked
export function isHit(id, tier, { minTier = '', picks = [] } = {}) {
  if (isLegendaryPlus(tier)) return true;
  if (minTier && tierRank(tier) >= tierRank(minTier)) return true;
  return picks.includes(id);
}
// what to do with the hit: 'same' (already held), 'take' (rarer than what you hold: applied), 'ask' (same rarity or lower: ask first)
export function decide(newId, newTier, curId, curTier) {
  if (newId === curId) return 'same'; if (!curId) return 'take';
  return tierRank(newTier) > tierRank(curTier) ? 'take' : 'ask';
}
// run: { max, have(), spend() -> bool, roll() -> id, tierOf(id), settings, animate(id, i) -> Promise, stopped() -> bool, onSpin(id, tier, i) }
// returns { id, tier, used, reason: 'hit' | 'stop' | 'out' | 'limit' }
export async function runAuto(o) {
  let used = 0, id = null, tier = null;
  while (true) {
    if (o.stopped && o.stopped()) return { id, tier, used, reason: 'stop', hit: false };
    if (o.have() <= 0) return { id, tier, used, reason: 'out', hit: false };
    if (used >= o.max) return { id, tier, used, reason: 'limit', hit: false };
    if (!o.spend()) return { id, tier, used, reason: 'out', hit: false };
    used++; id = o.roll(); tier = o.tierOf(id);
    if (o.animate) await o.animate(id, used);
    if (o.onSpin) o.onSpin(id, tier, used);
    if (isHit(id, tier, o.settings)) return { id, tier, used, reason: 'hit', hit: true, hard: isLegendaryPlus(tier) };
  }
}

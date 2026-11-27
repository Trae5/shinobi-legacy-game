// 1.2 village items. Kept in the main bundle (tiny) so any inventory that holds them always renders, even before a village chunk loads.
// use: what "Use" does (the effect runs in the village module, src/vx/core.js): hp/ck/st = fraction healed, buff = timed buff, blast/stun/veil = area effects.
const C = (id, name, rarity, price, icon, use, desc) => ({ id, name, kind: 'consumable', rarity, price, sell: Math.round(price * 0.3), icon, use, desc, vx: 1 });
const M = (id, name, rarity, price, icon, desc, kind = 'material') => ({ id, name, kind, rarity, price, sell: Math.round((price || 40) * 0.3), icon, desc, vx: 1 });
export const VX_ITEMS = Object.fromEntries([
  // Hidden Leaf
  C('v_ramen', 'Leaf Ramen', 'common', 45, '🍜', { hp: 0.6, ck: 0.3 }, 'A hot bowl from Haruka Ramen. Restores 60% health and 30% chakra.'),
  C('v_ramen2', 'Deluxe Ramen Bowl', 'uncommon', 140, '🍲', { hp: 1, ck: 1, st: 1 }, 'Extra everything. Restores all health, chakra and stamina.'),
  C('v_tag', 'Explosive Tag', 'uncommon', 60, '🧨', { blast: 6, dmg: 70 }, 'Slap it down and jump back: blasts every enemy within 6 m for 70 damage.'),
  // Hidden Sand
  C('v_flask', 'Desert Water Flask', 'common', 50, '🫗', { st: 1, hp: 0.2 }, 'Cold cistern water. Restores all stamina and 20% health.'),
  C('v_smoke', 'Sand Smoke Bomb', 'uncommon', 80, '💨', { veil: 30 }, 'A burst of sand and smoke: enemies within 30 m lose track of you.'),
  M('v_kit', 'Puppet Repair Kit', 'uncommon', 120, '🧰', 'Springs, wire and lacquer from Jin\u2019s workshop. Used in crafting.'),
  // Hidden Mist
  C('v_fish', 'Grilled Lake Fish', 'common', 40, '🐟', { hp: 0.5 }, 'Salted and smoky. Restores 50% health.'),
  C('v_mistpill', 'Mist Pill', 'rare', 160, '🌫', { veil: 30, buff: ['defense', 20, 10] }, 'Wraps you in mist: enemies within 30 m lose track of you, and you take 20% less damage for 10 s.'),
  M('v_whet', "Kenji's Whetstone", 'uncommon', 90, '🪨', 'A lake-stone hone. Used in crafting.'),
  // Hidden Cloud
  C('v_tonic', 'Spark Tonic', 'uncommon', 60, '⚡', { buff: ['speed', 20, 30] }, 'Fizzing and bitter. +20% move speed for 30 s.'),
  C('v_bun', 'Cloud Bun', 'common', 35, '🥟', { hp: 0.4 }, 'A fluffy steamed bun. Restores 40% health.'),
  C('v_thunder', 'Thunder Tag', 'uncommon', 70, '🌩', { stun: 6, dmg: 30 }, 'Crackling seal paper: 30 damage and a 2 s stun to every enemy within 6 m.'),
  M('v_stormore', 'Storm-Charged Ore', 'rare', 0, '🔋', 'Ore that hums after a lightning strike. Found on the Storm Cliffs.'),
  // Hidden Stone
  M('v_pickaxe', 'Iron Pickaxe', 'uncommon', 200, '⛏', 'Lets you mine the ore veins in the Iron Quarry.', 'tool'),
  C('v_stonepill', 'Stone Skin Pill', 'rare', 150, '🪨', { buff: ['defense', 30, 15] }, 'Your skin hardens like rock: take 30% less damage for 15 s.'),
  C('v_tea', 'Mountain Tea', 'common', 45, '🍵', { hp: 0.5, st: 1 }, 'Bitter herb tea. Restores 50% health and all stamina.'),
  M('v_root', 'Earthroot', 'uncommon', 90, '🥕', 'A tough mountain root. Used in crafting.'),
  M('v_ironore', 'Iron Ore', 'common', 0, '🪨', 'Raw ore from the Iron Quarry.'),
].map(it => [it.id, it]));

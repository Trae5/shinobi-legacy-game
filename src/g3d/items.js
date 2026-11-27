// v1.120.14 3D GEAR (Trae's own equipment packs, Nov 11 2026: the 16-piece equipment pack + the 10-piece Shadowguard pack).
// Pure data, no three.js: the lazy gear chunk (site/g3d.js) adds these to ITEMS + the shop, and the armory can import GEAR3D_ITEMS.
// Slots: weapon / armor / feet / head (existing) + face / shoulder / arms / back (new, additive: equip() writes p.equipment[slot] for any key).
// armor = damage reduction summed by derived() (combat: dmg *= 1 - armor, capped at 0.9). file = the GLB under the models folder.
const G = (id, name, slot, rarity, price, icon, file, st, desc) => ({ id, name, kind: 'equip', slot, rarity, price, sell: Math.round(price * 0.4), icon, g3: file, ...st, desc });
export const GEAR3D_ITEMS = [
  // ---- equipment pack ----
  G('g3_scale', 'Crimson Scale Cuirass', 'armor', 'epic', 1400, '🛡', 'armor_crimson_scale_chest', { armor: 0.08, bonus: { vit: 4 } }, 'Red-lacquered scales over a steel core. Blocks 8% of all damage, +4 VIT.'),
  G('g3_pauld', 'Crimson Pauldrons', 'shoulder', 'rare', 750, '🔰', 'armor_shoulder_guard_pair', { armor: 0.04, bonus: { vit: 2 } }, 'A matched pair of gold-trimmed shoulder guards. Blocks 4% of damage, +2 VIT.'),
  G('g3_brace', 'Steelwrap Bracers', 'arms', 'rare', 600, '🦾', 'armor_forearm_guard_pair', { armor: 0.03, bonus: { str: 2 } }, 'Steel-banded forearm guards for blocking blades. Blocks 3% of damage, +2 STR.'),
  G('g3_greave', 'Ironstep Greaves', 'feet', 'rare', 650, '🦿', 'armor_shin_guard_pair', { armor: 0.03, bonus: { agi: 2 } }, 'Shin plates that shrug off low kicks. Blocks 3% of damage, +2 AGI.'),
  G('g3_sovhat', 'Sovereign Hat', 'head', 'epic', 1500, '👒', 'hat_village_sovereign', { bonus: { chk: 6 }, jutsuMul: 1.06 }, 'A crimson crown hat with a jade finial, fit for a village leader. +6 CHAKRA, +6% jutsu damage.'),
  G('g3_brim', 'Wanderer\u2019s Widebrim', 'head', 'rare', 800, '🎩', 'hat_rogue_widebrim', { bonus: { agi: 3 }, crit: 0.03 }, 'A wide dark brim that hides your eyes. +3 AGI, +3% critical chance.'),
  G('g3_cowl', 'Shadow Cowl', 'head', 'rare', 900, '🥷', 'hood_shadow_cowl', { bonus: { agi: 4 } }, 'A deep cloth hood for moving unseen. +4 AGI.'),
  G('g3_jade', 'Jade Knot Headband', 'head', 'uncommon', 450, '🎗', 'headband_jade_knot', { bonus: { chk: 3 } }, 'A dark band with a steel plate and a jade knot. +3 CHAKRA.'),
  G('g3_fox', 'Ember Fox Mask', 'face', 'epic', 950, '🦊', 'mask_ember_fox', { bonus: { str: 3 }, crit: 0.04 }, 'An ember-orange fox mask with a real snout, pointed ears, gold eyes and a dark strap. +3 STR, +4% critical chance.'),
  G('g3_sent', 'Sentinel Half-Mask', 'face', 'rare', 750, '😷', 'mask_sentinel_half', { armor: 0.02, bonus: { vit: 2 } }, 'A steel guard over the lower face. Blocks 2% of damage, +2 VIT.'),
  G('g3_dune', 'Dune Wrap', 'face', 'uncommon', 500, '🧣', 'mask_dune_wrap', { bonus: { agi: 2, vit: 1 } }, 'Sand-coloured cloth wrapped against the desert wind. +2 AGI, +1 VIT.'),
  G('g3_katana', 'Dusk Katana', 'weapon', 'epic', 1500, '⚔', 'weapon_dusk_katana', { bonus: { str: 7, agi: 2 }, crit: 0.05 }, 'A long dusk-steel blade with a gold guard. +7 STR, +2 AGI, +5% critical chance.'),
  G('g3_short', 'Crimson Shortblade', 'weapon', 'rare', 900, '🗡', 'weapon_crimson_short_sword', { bonus: { str: 5, agi: 2 } }, 'A quick short sword with a red pommel. +5 STR, +2 AGI.'),
  G('g3_fkunai', 'Field Kunai', 'weapon', 'uncommon', 350, '🔪', 'weapon_field_kunai', { bonus: { str: 3, agi: 1 } }, 'A heavy ring-pommel kunai built for the field. +3 STR, +1 AGI.'),
  G('g3_dkunai', 'Twin-Edge Kunai', 'weapon', 'rare', 700, '🗡', 'weapon_dual_edge_kunai', { bonus: { str: 3, agi: 4 }, crit: 0.04 }, 'A jade double-edged kunai. +3 STR, +4 AGI, +4% critical chance.'),
  G('g3_staff', 'Wayfarer Staff', 'weapon', 'epic', 1200, '🪄', 'weapon_wayfarer_staff', { bonus: { str: 3, chk: 6 }, jutsuMul: 1.1 }, 'A traveller\u2019s staff with a jade foot and a crimson crown. +3 STR, +6 CHAKRA, +10% jutsu damage.'),
  // ---- Shadowguard pack ----
  G('g3_sgcloak', 'Crimson Travel Cloak', 'back', 'rare', 900, '🧥', 'crimson_travel_cloak', { armor: 0.02, bonus: { vit: 2, agi: 1 } }, 'A long red road cloak. Blocks 2% of damage, +2 VIT, +1 AGI.'),
  G('g3_sglong', 'Shadowguard Long Cloak', 'back', 'epic', 1300, '🧥', 'shadowguard_long_cloak', { armor: 0.03, bonus: { vit: 3, chk: 2 } }, 'Midnight-woven cloth down to the ankles. Blocks 3% of damage, +3 VIT, +2 CHAKRA.'),
  G('g3_sgshort', 'Shadowguard Short Cloak', 'back', 'rare', 800, '🧥', 'shadowguard_short_cloak', { armor: 0.02, bonus: { agi: 3 } }, 'A short cape that never slows a runner. Blocks 2% of damage, +3 AGI.'),
  G('g3_sghood', 'Shadowguard Hooded Cloak', 'back', 'epic', 1600, '🧥', 'shadowguard_hooded_cloak', { armor: 0.03, bonus: { agi: 3, vit: 2 } }, 'A full cloak with a deep hood. Blocks 3% of damage, +3 AGI, +2 VIT.'),
  G('g3_sgmantle', 'Shadowguard Mantle', 'shoulder', 'rare', 850, '🔰', 'shadowguard_shoulder_mantle', { armor: 0.04, bonus: { str: 2 } }, 'A lacquered one-shoulder mantle. Blocks 4% of damage, +2 STR.'),
  G('g3_sgplate', 'Shadowguard Chestplate', 'armor', 'epic', 1300, '🛡', 'shadowguard_chestplate', { armor: 0.07, bonus: { vit: 4 } }, 'Black lacquer plate with crimson trim. Blocks 7% of damage, +4 VIT.'),
  G('g3_sgplate2', 'Reinforced Shadowguard Plate', 'armor', 'legendary', 2400, '🛡', 'shadowguard_reinforced_chestplate', { armor: 0.1, bonus: { vit: 6 } }, 'Brushed steel bolted over the Shadowguard plate. Blocks 10% of damage, +6 VIT.'),
  G('g3_sgfox', 'Shadowguard Fox Mask', 'face', 'epic', 1100, '🦊', 'shadowguard_fox_mask', { bonus: { agi: 3 }, crit: 0.05 }, 'Pale ceramic fox face of the Shadowguard. +3 AGI, +5% critical chance.'),
  G('g3_sgraven', 'Shadowguard Raven Mask', 'face', 'epic', 1100, '🐦', 'shadowguard_raven_mask', { bonus: { chk: 4 }, jutsuMul: 1.05 }, 'A black beaked mask with steel trim. +4 CHAKRA, +5% jutsu damage.'),
  G('g3_sgwolf', 'Shadowguard Wolf Mask', 'face', 'epic', 1100, '🐺', 'shadowguard_wolf_mask', { armor: 0.02, bonus: { str: 3 } }, 'A steel wolf snout over black lacquer. Blocks 2% of damage, +3 STR.'),
];
export const GEAR3D_SLOTS = ['face', 'shoulder', 'arms', 'back'];

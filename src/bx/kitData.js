// v1.118.5 (Trae, Nov 10 10:53 PM: "don't rush the susanoo and kurama form i want bunch of abilities for them too").
// The Nine-Tails' own ability kits: 8 moves in plain Full Beast form, 9 once fused with Susanoo. Every move has its own VFX, cooldown and
// chakra cost and sits on a move bar (keys 1-4, 5-8, 9; tap on phones) that replaces the jutsu bar while the Nine-Tails stands.
// Other beasts keep their v1.117.7 moveset. Numbers here are model numbers before the form's damage multiplier (FB.dmg x1.8, fused FZ.dmg x2.2).
// Lives in the lazy beast chunk (site/bx.js); the balance sim (test/bx_sim.mjs) imports KIT straight from this file.
export const KIT = {
  // ---- Nine-Tails, plain Full Beast ----
  pounce: { name: 'Pounce Smash', icon: '🐾', cd: 8, cost: 0.06 },                                        // existing pounce (moves.js MOVES.pounce)
  ember: { name: 'Ninefold Ember Fan', icon: '🔥', cd: 14, cost: 0.1 },                                  // existing signature (moves.js SIG.ninetails)
  bomb: { name: 'Tailed Beast Bomb', icon: '🌑', cd: 6, cost: 0 },                                       // existing bomb (host.js, FB.bombCd)
  claws: { name: 'Claw Combo', icon: '🦊', cd: 5, cost: 0.04, hits: 3, base: 14, lv: 0.6, r: 19, arc: 0.25 },
  slam: { name: 'Tail Slam', icon: '💢', cd: 10, cost: 0.07, base: 44, lv: 1.8, at: 17, r: 13, stun: 1.2 },
  roar: { name: 'Chakra Roar', icon: '📣', cd: 9, cost: 0 },                                             // existing roar (host.js, FB.roarCd)
  whip: { name: 'Chakra Tail Grab', icon: '🪢', cd: 12, cost: 0.06, base: 40, lv: 1.6, range: 44 },
  sweep: { name: 'Tail Sweep', icon: '🌪', cd: 4, cost: 0 },                                             // existing sweep (host.js, FB.sweepCd)
  // ---- fused with Susanoo ----
  blade: { name: 'Crescent Blade', icon: '🌙', cd: 7, cost: 0.06, base: 36, lv: 1.5, len: 46, w: 9, speed: 60 },
  arrow: { name: 'Flame Arrow', icon: '🏹', cd: 12, cost: 0.1, base: 70, lv: 2.6, len: 80, w: 3.2, speed: 110 },
  fsweep: { name: 'Armored Tail Sweep', icon: '🌀', cd: 5, cost: 0, r: 26, base: 30, lv: 1.6 },
  dash: { name: 'Twin Blade Dash', icon: '⚔', cd: 9, cost: 0.06, base: 34, lv: 1.4, len: 30, w: 8, dur: 0.45 },
  rain: { name: 'Arrow Rain', icon: '🌠', cd: 16, cost: 0.1, n: 16, base: 14, lv: 0.6, at: 26, r: 13, hitR: 4.2 },
  brace: { name: 'Armor Brace', icon: '🛡', cd: 16, cost: 0.05, dur: 4, cut: 0.6, push: 16 },
  quake: { name: 'Armored Roar', icon: '💥', cd: 14, cost: 0.08, base: 40, lv: 1.6, r: 34, stun: 2.0, charge: 0.7 },
  ult: { name: 'Skyrender Blade', icon: '☄', cd: 45, cost: 0.2, base: 160, lv: 6, len: 72, w: 10, charge: 1.3 },
  fbomb: { name: 'Tailed Beast Bomb', icon: '🌑', cd: 6, cost: 0 },
};
export const BEAST_KIT = ['pounce', 'ember', 'bomb', 'claws', 'slam', 'roar', 'whip', 'sweep'];
export const FUSED_KIT = ['blade', 'arrow', 'fsweep', 'dash', 'rain', 'brace', 'quake', 'ult', 'fbomb'];
export const SLOT_KEYS = ['jutsu1', 'jutsu2', 'jutsu3', 'jutsu4', 'jutsu5', 'jutsu6', 'jutsu7', 'jutsu8', 'jutsu9']; // v1.120.1 keys 1-9
// remote players replay these attack poses (MP key fa): 10.. = kit moves
export const FA = { claws: 10, slam: 11, whip: 12, dash: 13, rain: 14, brace: 15, quake: 16, ult: 17 };

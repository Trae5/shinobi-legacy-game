// v1.116 Ryukami clan (Celestial) pieces 2-5: Eyes of Creation, 7 techniques, God of the Celestial Realm, Creation of the
// Heavenly Realm, the Celestial Shrine questline. Data only (runtime in game/celPowers.js). Trae's spec: files/shinobi_celestial_clan_spec.md
export const CEL_GOLD = '#ffe28a', CEL_WHITE = '#fffaf0';
import { rel } from '../ow/spots.js';
export const CEL_SHRINE = rel('cel', -150, 128); // the forgotten Celestial Shrine: a hilltop ruin in the far south-west (1.2 open world: Heaven's Stair, a terrace on the Thunder Peaks)
export const CEL_EYE = {
  creation: { name: 'Eyes of Creation', jp: '創世眼', wave: 1, color: '#fff1b8', color2: '#ffc94a', pattern: 'creation', maxStage: 2, clan: 'celestial', stageNames: ['Awakened', 'Divine'],
    fx: { xray: true, crit: 0.08, iframes: 0.12, jutsuMul: 1.12 }, grants: ['cel_devourer'],
    desc: 'The white and gold eyes of the Ryukami. See every enemy through walls and on the minimap, sense hidden foes, predict attacks (auto-dodge chance), see dimensional rifts, and absorb incoming chakra techniques. Divine stage: stronger prediction and +20% to every Celestial technique.' },
};
export const CEL_JUTSU = {
  cel_judgment: { id: 'cel_judgment', cel: true, celStep: 0, power: 70, name: 'Divine Judgment', nature: 'Celestial · Light', type: 'Celestial', cost: 30, cooldown: 7, icon: '☀', color: CEL_GOLD, clan: 'celestial',
    desc: 'A pillar of overwhelming celestial chakra crashes down on your target, then erupts in a ring of light.', learn: 'Ryukami clan signature' },
  cel_chains: { id: 'cel_chains', cel: true, celStep: 1, power: 34, name: 'Celestial Chains', nature: 'Celestial · Sealing', type: 'Celestial', cost: 24, cooldown: 10, icon: '⛓', color: '#fff6c8', clan: 'celestial',
    desc: 'Golden chains of divine energy burst from the ground and bind every enemy around your target for 3.5 s.', learn: 'Discover the Celestial Shrine' },
  cel_godspeed: { id: 'cel_godspeed', cel: true, celStep: 2, power: 0, name: 'Godspeed', nature: 'Celestial · Body', type: 'Celestial', cost: 20, cooldown: 16, icon: '⚡', color: '#fff8e0', clan: 'celestial',
    desc: 'For 6 s you move at +80% speed, dodge freely and leave afterimages of light. Your first hit during Godspeed strikes three times.', learn: 'Trial of Light' },
  cel_authority: { id: 'cel_authority', cel: true, celStep: 3, power: 40, name: 'Creation Authority', nature: 'Celestial · Creation', type: 'Celestial', cost: 34, cooldown: 14, icon: '🗡', color: '#ffe9a8', clan: 'celestial',
    desc: 'Create six celestial blades that orbit you and fire at enemies, and a divine barrier that blocks 40% of damage for 6 s.', learn: 'Trial of Stillness' },
  cel_rupture: { id: 'cel_rupture', cel: true, celStep: 4, power: 50, name: 'Space-Time Rupture', nature: 'Celestial · Space-Time', type: 'Celestial', cost: 26, cooldown: 6, icon: '🌀', color: '#d8e8ff', clan: 'celestial',
    desc: 'Tear open a dimensional portal: you vanish, reappear behind your target and the rift collapses on everything nearby.', learn: 'Trial of Creation' },
  cel_devourer: { id: 'cel_devourer', cel: true, celStep: 5, power: 0, name: 'Heavenly Devourer', nature: 'Celestial · Absorption', type: 'Celestial', cost: 18, cooldown: 12, icon: '◉', color: '#fff1b8', clan: 'celestial',
    desc: 'For 5 s every chakra technique that hits you is absorbed: no damage, and you gain its chakra. Absorbed attacks charge your next technique (+15% each).', learn: 'Defeat the Celestial Guardian (Eyes of Creation)' },
  cel_dominion: { id: 'cel_dominion', cel: true, celStep: 5, power: 46, name: 'Universal Dominion', nature: 'Celestial · Gravity', type: 'Celestial', cost: 38, cooldown: 15, icon: '🪐', color: '#cfd8ff', clan: 'celestial',
    desc: 'Seize gravity itself: every enemy within 16 m is lifted into the air, crushed together, then slammed into the ground.', learn: 'Defeat the Celestial Guardian (Eyes of Creation)' },
  cel_heavenly: { id: 'cel_heavenly', cel: true, celStep: 6, celUlt: true, power: 30, name: 'Creation of the Heavenly Realm', nature: 'Celestial · Ultimate', type: 'Celestial', cost: 80, cooldown: 240, icon: '🌌', color: '#fffaf0', clan: 'celestial',
    desc: 'ULTIMATE. Your complete celestial power creates a heavenly domain 30 m wide for 15 s: the world turns into a celestial dimension, your techniques deal double damage and cost no cooldown time, enemies inside are slowed, cannot use jutsu and are crushed by divine pressure.', learn: 'Heavenly Ascension (God of the Celestial Realm)' },
};
// The questline. step = p.cel.step (0 = not started). Each finished step unlocks the technique listed above.
export const CEL_QUEST = [
  { id: 'shrine', name: 'The Forgotten Shrine', desc: 'Follow the light to the forgotten Celestial Shrine on Heaven\u2019s Stair, a terrace on the Thunder Peaks, and touch its altar.', need: 1, lvl: 10 },
  { id: 'light', name: 'Trial of Light', desc: 'Defeat 12 enemies with Divine Judgment.', need: 12 },
  { id: 'stillness', name: 'Trial of Stillness', desc: 'Perfectly evade 10 attacks (dodge through them).', need: 10 },
  { id: 'creation', name: 'Trial of Creation', desc: 'At the shrine, break the 3 celestial seals before the 90 s light fades.', need: 3 },
  { id: 'guardian', name: 'The Celestial Guardian', desc: 'Defeat the Celestial Guardian, keeper of the shrine. It awakens the Eyes of Creation.', need: 1 },
  { id: 'ascension', name: 'Heavenly Ascension', desc: 'With the Eyes of Creation open, survive 3 waves of the shrine\'s trial at the altar.', need: 3 },
];
export const CEL_GOD = { name: 'God of the Celestial Realm', dur: 45, cooldown: 75, dmg: 1.6, armor: 0.45, speed: 1.3, regen: 0.03, celMul: 1.5, chakraRegen: 2 };
export const CEL_GUARDIAN = { name: 'The Celestial Guardian', title: 'Keeper of the Forgotten Shrine', level: 34, hp: 7.5, dmg: 1.6 };

// v1.116 the old "wave 2" special powers, made real. Kekkei Genkai releases are earned by mastering two (or three) elements;
// Kekkei Tota, the higher Sage modes and Resurrection have their own requirements. Save data: p.powers.w2 = { id: true } (additive).
import { bus } from './events.js';
import { SPECIAL, ELEMENTS, JUTSU } from './data.js';
import { tech, elInfo } from './progress.js';
const KG = { // id: [elements, mastery level each, technique name, shape, colour, icon, lead text]
  wood: [['earth', 'water'], 5, 'Wood Dragon', 'bind', '#7a5230', '🌳', 'A dragon of living wood coils out of the ground.'],
  ice: [['water', 'wind'], 5, 'Ice Spear Storm', 'rain', '#bfeaff', '❄', 'Spears of ice crash down from the sky.'],
  lava: [['fire', 'earth'], 5, 'Lava Globs', 'bolt', '#ff5a10', '🌋', 'Spit a glob of molten rock.'],
  storm: [['lightning', 'water'], 5, 'Laser Circus', 'beam', '#9ad8ff', '⛈', 'A beam of storm lightning.'],
  magnet: [['wind', 'earth'], 5, 'Iron Sand Tempest', 'vortex', '#5a5a6a', '🧲', 'A whirlwind of iron sand drags enemies in.'],
  dust: [['fire', 'wind', 'earth'], 7, 'Dust Particle Prism', 'nova', '#f0f0f0', '◻', 'A cube of dust release erases everything around you.'],
};
for (const [id, [els, , nm, shape, col, icon, lead]] of Object.entries(KG)) tech('kg_' + id, nm, shape, col, { icon, lead, mul: id === 'dust' ? 1.5 : 1.25, nature: SPECIAL[id].name, type: 'Kekkei Genkai', extra: { kg: id } });
const elLv = (p, e) => elInfo(p, e).lvl;
export const W2 = {
  ...Object.fromEntries(Object.entries(KG).map(([id, [els, lv, nm]]) => [id, { req: `${els.map(e => ELEMENTS[e].name).join(' + ')} mastery Lv ${lv} each, level 15`, grant: 'kg_' + id,
    ok: (p) => p.level >= 15 && els.every(e => elLv(p, e) >= lv), prog: (p) => els.map(e => `${ELEMENTS[e].name.replace(' Release', '')} ${elLv(p, e)}/${lv}`).join(' · '), effect: `Unlocks ${nm}.` }])),
  tota: { req: 'Dust Release + 2 other Kekkei Genkai releases, level 30', ok: (p) => p.level >= 30 && has(p, 'dust') && Object.keys(KG).filter(k => k !== 'dust' && has(p, k)).length >= 2,
    effect: 'Every Kekkei Genkai technique deals +25% damage and costs 20% less chakra.' },
  perfectsage: { req: 'Sage Mode learned, use it 25 times', ok: (p) => !!p.powers.sage && (p.powers.sageUses || 0) >= 25, prog: (p) => `${Math.min(25, p.powers.sageUses || 0)}/25 uses`,
    effect: 'Sage Mode lasts 60 s instead of 30 s and recharges in 5 s.' },
  sixchakra: { req: 'Level 40 and a tailed beast at sync Lv 8+', ok: (p) => p.level >= 40 && !!p.powers.beast && (p.powers.sync || 0) >= 8,
    effect: 'Truth-Seeking Orbs: 4 black orbs orbit you and fire at enemies; +10% damage, +10% defence.' },
  sixpaths: { req: 'Perfect Sage Mode + Six Paths Chakra', ok: (p) => has(p, 'perfectsage') && has(p, 'sixchakra'),
    effect: 'Your Sage Mode becomes Six Paths Sage Mode: +90% damage, +25% speed, a golden aura and double orb fire.' },
  resurrection: { req: 'Level 35 and the Sealed Beast trial complete', ok: (p) => p.level >= 35 && ((p.missions && p.missions.done) || []).includes('sealedbeast'),
    effect: 'Once every 10 minutes, when you would be knocked out you rise again with 50% health.' },
};
export function has(p, id) { return !!(p && p.powers && p.powers.w2 && p.powers.w2[id]); }
export function grantW2(p, id, on = true, quiet) { const w = p.powers.w2 = p.powers.w2 || {}; const d = W2[id]; if (!d) return false;
  if (on) { if (w[id]) return false; w[id] = true; if (d.grant) { p.unlocked = p.unlocked || []; if (!p.unlocked.includes(d.grant)) p.unlocked.push(d.grant); }
    if (!quiet) bus.emit('toast', { text: `✨ ${SPECIAL[id].name} awakened! ${d.effect}`, kind: 'good' }); bus.emit('w2', { id }); }
  else { delete w[id]; if (d.grant) p.unlocked = (p.unlocked || []).filter(x => x !== d.grant); }
  return true; }
export function checkW2(p) { if (!p || !p.powers) return; let n = 0; for (let i = 0; i < 2; i++) for (const [id, d] of Object.entries(W2)) if (!has(p, id) && d.ok(p)) { grantW2(p, id); n++; } return n; }
export function kgMul(p, id) { return has(p, 'tota') && JUTSU[id] && JUTSU[id].kg ? 1.25 : 1; }

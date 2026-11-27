// v1.121.0 the Zanpakuto spirit's boss brain (pure: no three, no DOM; unit-tested). Three phases, attack patterns per Shikai type,
// telegraphs that shrink each phase, guard / stagger, phase-shift and finish beats with the spirit's own lines.
// The runtime (sr/fight.js) turns the returned events into motion, VFX and hits.
import { SHIKAI } from './data.js';
import { lines } from './talk.js';
// attack ids: slash (3-hit melee), lunge (dash strike), volley (projectiles), nova (self AoE), beam (line), field (zone under you), clones (afterimage strikes), warp (behind you)
export const PATTERNS = {
  fire: [['slash', 'volley', 'lunge'], ['slash', 'nova', 'volley', 'beam'], ['nova', 'beam', 'volley', 'lunge', 'field']],
  water: [['slash', 'volley', 'lunge'], ['field', 'slash', 'volley'], ['nova', 'field', 'beam', 'volley']],
  lightning: [['lunge', 'slash', 'volley'], ['lunge', 'beam', 'slash'], ['beam', 'lunge', 'warp', 'volley']],
  ice: [['slash', 'volley', 'slash'], ['field', 'nova', 'volley'], ['field', 'nova', 'beam', 'lunge']],
  speed: [['lunge', 'slash', 'lunge'], ['clones', 'lunge', 'slash'], ['clones', 'warp', 'lunge', 'slash']],
  gravity: [['slash', 'nova', 'slash'], ['field', 'nova', 'slash'], ['field', 'beam', 'nova', 'lunge']],
  shadow: [['slash', 'warp', 'volley'], ['warp', 'field', 'slash'], ['warp', 'field', 'clones', 'nova']],
  blood: [['slash', 'volley', 'lunge'], ['nova', 'volley', 'slash'], ['nova', 'volley', 'lunge', 'field']],
  illusion: [['slash', 'volley', 'clones'], ['clones', 'warp', 'volley'], ['clones', 'field', 'warp', 'beam']],
  spatial: [['slash', 'warp', 'beam'], ['warp', 'beam', 'nova'], ['warp', 'beam', 'nova', 'clones']],
};
export const PHASE_AT = [0.66, 0.33];
export const TELE = [1.0, 0.8, 0.62]; // telegraph seconds per phase
export const BASE = { hp: 520, dmg: 13 };
export function bossInit(zp, level = 1, rematch = false) {
  const hp = Math.round(BASE.hp * level * (rematch ? 1.3 : 1));
  return { type: zp.type, pers: zp.personality, name: zp.name, level, rematch, hp, maxHp: hp, dmg: Math.round(BASE.dmg * (0.9 + level * 0.1)), phase: 1, st: 'intro', t: 0, cd: 2.2, guardT: 0, seq: 0, said: {}, hits: 0, out: null, last: '' };
}
// choose the next attack: distance-aware, never the same twice in a row
export function chooseAttack(B, dist, r = Math.random) {
  const pool = PATTERNS[B.type][B.phase - 1]; let opts = pool.filter(a => a !== B.last);
  if (dist > 9) opts = opts.filter(a => a !== 'slash') .concat(['lunge']);
  if (dist < 3.5) opts = opts.concat(['slash', 'slash']);
  const a = opts[Math.floor(r() * opts.length) % opts.length]; B.last = a; return a;
}
// one step; ctx = { dist, playerDead }. Returns events: [{say}], [{phase}], [{atk, tele}], [{exec}], [{finish}], [{lost}]
export function bossStep(B, dt, ctx, r = Math.random) {
  const ev = []; B.t += dt; B.guardT = Math.max(0, B.guardT - dt); const L = lines(B.pers);
  if (B.st === 'done' || B.st === 'won') return ev;
  if (ctx.playerDead && B.st !== 'finish') { B.st = 'won'; ev.push({ say: L.win }, { lost: true }); return ev; }
  switch (B.st) {
    case 'intro': if (!B.said.intro) { B.said.intro = 1; ev.push({ say: L.challenge }); } if (B.t > 2.4) { B.st = 'idle'; B.t = 0; ev.push({ say: L.fight[0] }); } break;
    case 'idle': B.cd -= dt; if (B.cd <= 0) { const a = chooseAttack(B, ctx.dist, r); B.st = 'tele'; B.t = 0; B.atk = a; B.tele = TELE[B.phase - 1] * (a === 'slash' ? 0.7 : 1); ev.push({ atk: a, tele: B.tele }); } break;
    case 'tele': if (B.t >= B.tele) { B.st = 'exec'; B.t = 0; ev.push({ exec: B.atk }); } break;
    case 'exec': if (B.t >= execTime(B.atk)) { B.st = 'idle'; B.t = 0; B.cd = [1.6, 1.15, 0.8][B.phase - 1] + r() * 0.5; if (r() < 0.25 * B.phase) B.guardT = 1.1; } break;
    case 'stagger': if (B.t >= B.stagT) { B.st = 'idle'; B.t = 0; B.cd = 0.5; } break;
    case 'shift': if (B.t >= 1.8) { B.st = 'idle'; B.t = 0; B.cd = 0.6; } break;
    case 'finish': if (B.t >= 2.6) { B.st = 'done'; ev.push({ finish: true }); } break;
  }
  return ev;
}
export const execTime = (a) => ({ slash: 0.9, lunge: 0.6, volley: 0.8, nova: 0.6, beam: 0.7, field: 0.5, clones: 1.0, warp: 0.6 })[a] || 0.6;
// damage the spirit; returns events (phase shifts / finish)
export function bossDamage(B, dmg) {
  const ev = []; if (B.st === 'done' || B.st === 'won' || B.st === 'finish' || B.st === 'shift' || B.st === 'intro') return ev;
  B.hp = Math.max(0, B.hp - dmg); B.hits++; const L = lines(B.pers); const k = B.hp / B.maxHp;
  if (B.hp <= 0) { B.st = 'finish'; B.t = 0; ev.push({ say: L.fight[3] }, { finishing: true }); return ev; }
  if (B.phase === 1 && k <= PHASE_AT[0]) { B.phase = 2; B.st = 'shift'; B.t = 0; ev.push({ phase: 2 }, { say: L.fight[1] }); }
  else if (B.phase === 2 && k <= PHASE_AT[1]) { B.phase = 3; B.st = 'shift'; B.t = 0; ev.push({ phase: 3 }, { say: L.fight[2] }); }
  return ev;
}
export function bossStagger(B, s = 1.1) { if (B.st === 'tele' || B.st === 'exec' || B.st === 'idle') { B.st = 'stagger'; B.t = 0; B.stagT = s; return true; } return false; }
export const isVuln = (B) => B.st === 'idle' || B.st === 'tele' || B.st === 'exec' || B.st === 'stagger';
export function shikaiCol(type) { return SHIKAI[type].col; }

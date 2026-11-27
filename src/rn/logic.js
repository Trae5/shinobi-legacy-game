// v1.122.2 THE SAGE'S GIFT (Trae, Nov 11 8:59 PM: "let the uchiha clan be able to get the rinnegan by doing a quest for the SO6P sage").
// Pure rules (node-testable). Save: p.sg = { s: step index, n: count, t: [tablet ids read], done: 0|1, v: vision seen } — additive, SAVE_EPOCH unchanged.
// Rinnegan ownership = eyeStage(p, 'rinnegan') >= 1 (p.powers.eyes.rinnegan; the Rinne Sharingan implies it). susHost's Susanoo mastery reads the same.
export const STEPS = [
  { id: 'vision', name: 'A dream of white', desc: 'A vision is calling you. Stay out of combat for a moment and let it come.', need: 1 },
  { id: 'tablets', name: 'The Sage\u2019s tablets', desc: 'Find the three ancient tablets the vision showed you. Follow the violet light.', need: 3 },
  { id: 'trial', name: 'Trial of the Shadow', desc: 'Go to the Leaf Training Fields. Survive the chakra storm and defeat your own shadow.', need: 1 },
  { id: 'gate', name: 'The white shore', desc: 'Step into the pillar of light at the Bloodline Hall. The Sage is waiting.', need: 1 },
];
export const TABLETS = [ // spot id + offset from its centre (real places on the existing map; only a small stone prop is added)
  { id: 'hall', spot: 'clanhall', dx: 9, dz: 6, title: 'Tablet of the First Path',
    text: 'Before the villages, one sage walked the land with a staff of rings. He gave chakra to all, so that no one would stand alone.' },
  { id: 'crater', spot: 'seal', dx: 33, dz: 6, title: 'Tablet of the Two Sons',
    text: 'His sons shared his gifts: one the eyes, one the body. Their quarrel became a war that never ended. Only together are the gifts whole.' },
  { id: 'ruins', spot: 'renji', dx: 10, dz: -8, title: 'Tablet of the Ripple Eye',
    text: 'Eyes that burn with loss see far, then go dark. The ripple eye is given, never taken. Prove you can face yourself, and he will come.' },
];
export const GATE = { spot: 'clanhall', dx: -9, dz: -7 };
export const TRIAL = { spot: 'leaf_fields', dx: 0, dz: 0, r: 16, leave: 46, storm: 24 };
export const SWAP = { cd: 10, cost: 22, range: 24, blink: 12 };
export const hasRinnegan = (S, p) => !!p && S.eyeStage(p, 'rinnegan') >= 1;
export function sgOf(p) { const q = p.sg = p.sg && typeof p.sg === 'object' ? p.sg : {}; if (!(q.s >= 0)) q.s = 0; if (!(q.n >= 0)) q.n = 0; if (!Array.isArray(q.t)) q.t = []; return q; }
// who may walk it: Uchiha, Eternal Mangekyo owned (that is also what unlocks Susanoo), no Rinnegan yet, Naruto world
export function canWalk(S, p, world = 'naruto') { return !!p && world === 'naruto' && p.clan === 'uchiha' && S.eyeStage(p, 'eternal') >= 1 && !hasRinnegan(S, p) && !(p.sg && p.sg.done); }
export function eligible(S, p, world = 'naruto') { return canWalk(S, p, world) && !(p.sg && p.sg.cancelled); }
export function cancel(S, p, world = 'naruto') { if (!canWalk(S, p, world)) return false; const q = sgOf(p); if (q.cancelled) return false; q.s = 0; q.n = 0; q.t = []; q.cancelled = 1; return true; }
export function restart(S, p, world = 'naruto') { if (!canWalk(S, p, world)) return false; const q = sgOf(p); delete q.cancelled; q.s = 0; q.n = 0; q.t = []; return true; }
export const active = (S, p, world) => eligible(S, p, world);
export const step = (p) => STEPS[sgOf(p).s] || null;
// advance the current step by k (only that step); returns the new step id, 'done' when the last one fills, or null when nothing changed
export function progress(S, p, id, k = 1, world) { if (!eligible(S, p, world)) return null; const q = sgOf(p), st = STEPS[q.s]; if (!st || st.id !== id) return null;
  q.n = Math.min(st.need, q.n + k); if (q.n < st.need) return id; q.s++; q.n = 0; return STEPS[q.s] ? STEPS[q.s].id : 'ready'; }
export function readTablet(S, p, tid, world) { const q = sgOf(p); if (!eligible(S, p, world) || STEPS[q.s].id !== 'tablets' || q.t.includes(tid) || !TABLETS.some(t => t.id === tid)) return null; q.t.push(tid); return progress(S, p, 'tablets', 1, world); }
// the grant: once ever. Returns 'granted', 'had' (already owned: just marks the quest done) or null (not ready)
export function grant(S, p, JUTSU, DOJUTSU, opt = {}) { if (!p) return null; const q = sgOf(p); if (q.done) return null;
  if (hasRinnegan(S, p)) { q.done = 1; return 'had'; }
  if (!opt.force && !(eligible(S, p, opt.world) && q.s >= STEPS.length)) return null;
  p.powers = p.powers || {}; p.powers.eyes = p.powers.eyes || {}; p.powers.eyes.rinnegan = 1; q.done = 1; q.s = STEPS.length; q.n = 0; q.at = q.at || Date.now();
  p.unlocked = p.unlocked || []; const nu = []; for (const j of (DOJUTSU.rinnegan && DOJUTSU.rinnegan.grants) || []) if (JUTSU[j] && !p.unlocked.includes(j)) { p.unlocked.push(j); nu.push(j); }
  q.nu = nu.length; return 'granted'; }
export function reset(p) { delete p.sg; }
export const swapReady = (cd, now) => !(cd > now);

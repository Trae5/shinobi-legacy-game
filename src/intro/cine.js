// v1.120.16 INTRO CINEMATIC v4 (Trae, Nov 11 12:53-12:56 PM: "we need a better intro", "i want the full thing redo", plus his 5-scene script).
// Lazy chunk site/cine.bin (this file minified + deflated), loaded by src/ui/intro.js only when the intro plays. All in-engine: the game's own character rig
// (buildCharacter + the menu stage pose channels), the game's own Nine-Tails (site/bx.js) and spectral guardian (site/sux.js),
// original VFX and a synthesized score. Three.js classes come from the main bundle through play(d) (one three instance).
// DETERMINISTIC: every position, pose, camera, particle and sound is a function of story time s (s = sOf(t), with the
// slow-mo / hit-stop table WARP), so ?introRec=1 renders it frame by frame (window.__cine.frame(t)) and the audio offline.
// v1.120.24e: re-voiced lines (dl*b.mp3, one steady take style per character) and a new final clash (level beams, forms knocked away, both fall and crash).
// Scenes (real time): 0-5 standoff on a destroyed sunset battlefield · 5-17 the fight (fists, swords, blinks, midair, energy,
// eye close-ups) · 17-24 the Nine-Tails rises behind Crimson, the violet guardian forms around Violet · 24-28 final clash + white
// out · 28-38 black, then SHINOBI LEGACY in dark metal with crimson veins, "YOUR LEGACY BEGINS HERE.", crossfade into the menu.
let T, D;
const PI = Math.PI, TAU = PI * 2;
const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
const eo = x => { x = cl(x); return 1 - (1 - x) ** 3; };
const ei = x => { x = cl(x); return x * x * x; };
const EZ = [sm, x => cl(x), eo, ei];
const lerp = (a, b, k) => a + (b - a) * k;
const rng = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// ---- time: story s vs real t ([s0, s1, rate]) ----
// v4.1 (Trae, 1:57 PM: "i want a full fight scene"): a 3 s close-range exchange is spliced in after the 14.05 clash. Times below are
// authored story time a; the splice makes expanded time e (a > INS moves DUR later). Fighters, particles, flashes and sounds run on e;
// the rest (giants, camera table, overlay) on a, which holds at INS during the splice. RAWT = 1 while the splice's own e-times are laid out.
const INS = 14.1, DUR = 3.0; let RAWT = 0;
const M = a => (RAWT || a <= INS ? a : a + DUR), aOf = e => (e <= INS ? e : e < INS + DUR ? INS : e - DUR);
const WARP = [[0, 2.6, 0.351], [2.6, 3.8, 0.293], [3.8, 5.0, 0.24], [5.8, 5.812, 0.1], [5.812, 5.98, 0.3], [9.4, 9.75, 0.35], [11.9, 11.91, 0.1], [11.91, 12.1, 0.35], [13.05, 13.2, 0.35], [13.75, 13.762, 0.1], [13.762, 14.05, 0.3], [14.8, 15.12, 0.2], [19.95, 21.4, 0.215], [22.62, 22.9, 0.3], [22.9, 23.2, 0.35], [23.2, 23.7, 0.6], [24.2 + 2.4, 32.0 + 2.4, 1.4]]
  .map(([a, b, r]) => [M(a), M(b), r]).concat([[14.65, 14.662, 0.1], [15.48, 15.492, 0.1], [16.98, 16.995, 0.1], [16.995, 17.1, 0.35]]).sort((x, y) => x[0] - y[0]);
const tE = e => { let t = e; for (const [a, b, r] of WARP) if (e > a) t += (Math.min(e, b) - a) * (1 / r - 1); return t; };
export const tOf = s => tE(M(s));
export const sOf = t => { let lo = 0, hi = 60; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (tE(m) < t) lo = m; else hi = m; } return (lo + hi) / 2; }; // → expanded time e
// v1.120.24e final clash (Trae, Nov 11 6:13 PM): the two beams fire straight at each other (horizontal) and meet in the middle; the impact knocks both
// out of their forms (cloak + Nine-Tails and the Susanoo dissolve), then both fall on their backs and crash into the ground, and lie there before the title.
const S_HIT = 22.9, S_GONE = 23.6, S_CRASH = 24.75, S_CRASH_B = 25.1, SHF = 2.4, HB0 = 17.6; // SHF: story seconds added after the impact; HB0: beam height
const S_WHITE = 23.9 + SHF, S_TITLE = 26.2 + SHF, S_TAG = 28.1 + SHF, S_FADE = 32.0 + SHF, S_END = 33.4 + SHF;
export const LEN = tOf(S_END);
// ---- v1.120.23e voiced rival dialogue (Trae, Nov 11 4:52-4:57 PM: "have it so they having a conversation like [two rivals at the valley] ... make sure for subtitles";
// "the one with nine tails is the good, the susanoo is not"; "susanoo is the one tryna be hokage to reshape the shinobi world"; "the nine tails is the real hero who wanna be hokage since he was a kid").
// Original lines, two stock (not cloned) voices, small mono mp3s on the assets host beside the other intro sounds. [mp3 | null = an existing jutsu call, speaker, real start t, speech s, subtitle]
const DLN = { c: ['CRIMSON', '#ffa04a'], v: ['VIOLET', '#c497ff'] }; // tints: the Nine-Tails' orange, the Susanoo's violet
const DL = [['dl1b', 'c', 0.35, 4.3, 'Violet, stop! Tearing down the whole shinobi world won\u2019t fix anything!'],
  ['dl2b', 'v', 4.85, 2.6, 'Fix it? I\u2019m going to remake it.'],
  ['dl3b', 'c', tOf(2.6) + 0.15, 3.85, 'That\u2019s not what a Hokage is! A Hokage protects people!'],
  ['dl4b', 'v', tOf(3.8) + 0.1, 4.95, 'Shut up, Crimson. I\u2019ll be Hokage\u2026 and the world will bend to me.'],
  ['dl5b', 'c', tOf(8.9), 3.8, 'You\u2019re my brother! I\u2019m not letting you go!'],
  [null, 'c', tOf(12.32), 1.2, 'Inferno!'],
  ['dl6b', 'v', tE(INS + 2.95), 2.4, 'Then you\u2019ll fall with the old world.'],
  ['dl7b', 'v', tOf(15.15) + 1.9, 2.8, 'Come, then. Show me what your bonds are worth.'],
  [null, 'v', tOf(19.85), 1.9, 'Thunder Sovereign!'],
  ['dl8b', 'c', tOf(19.85) + 1.95, 5.3, 'I\u2019ve dreamed of being Hokage since I was a kid\u2026 to protect everyone. Even you!']];
const DLT = DL.map((x, i) => Math.min(x[2] + Math.max(1.5, x[3] + 0.5), DL[i + 1] ? DL[i + 1][2] - 0.15 : 1e9)); // each subtitle holds until the next line
const CX = 4; // fight centre after the blink; the final clash meets here
const KP = (s) => { const a = s.split(' '), o = []; for (let i = 0; i < a.length; i += 2) o.push([+a[i], a[i + 1]]); return o; };
const KT = (s) => s.split('|').map(r => r.split(' ').map(Number));
// ---- choreography: [s, x, height, z, ease, flips] (flips in turns, + = forward) ----
const TA = KT('0 -12 0 0|5.0 -12 0 0|5.8 -0.55 0 0 3|6.0 -0.6 0 0|6.25 -0.9 0 0 2|6.5 -0.7 0 0|6.85 -0.8 0 0|7.15 -0.55 0.35 0 2|7.4 -0.6 0 0 3|7.6 -0.6 0 0|7.95 1.55 0 0 3|8.25 1.35 0 0|8.45 1.25 0 0|8.6 1.4 0 0|8.75 1.15 0 0|9.1 0.3 0 0|9.75 0.3 0 0|9.9 -0.9 0 0 2|9.95 -0.9 0 0|10.14 4.4 0 0.15 1|10.3 4.2 0 0.15|10.5 4.1 0 0.15|10.75 4.35 2.3 0.1 2|11.0 4.6 4.4 0|11.25 4.75 5.3 0|11.5 4.85 5.8 0 2|11.6 4.9 6.0 0|11.85 4.95 6.1 0 0 1|11.9 4.95 6.0 0 0 1|12.25 9.0 3.5 0 2 1|12.6 11.5 0 0 3 1|13.25 11.5 0 0 0 1|13.75 4.55 0 0 3 1|14.05 4.6 0 0 0 1|14.45 12 4.5 0 2 -1|14.8 20 0 0 3 -1|99 20 0 0 0 -1');
const TB = KT('0 12 0 0|5.0 12 0 0|5.8 0.55 0 0 3|6.0 0.6 0 0|6.25 0.35 0 0 2|6.5 0.55 0 0|6.62 0.75 0.75 0 2|6.8 0.6 0 0 3|6.85 0.55 0 0|7.15 0.7 0 0|7.38 2.2 1.5 0 2 -0.5|7.6 3.5 0 0 3 -1|7.95 3.4 0 0 0 -1|8.25 3.15 0 0 0 -1|8.45 3.05 0 0 0 -1|8.6 3.1 0 0 0 -1|8.75 2.85 0 0 0 -1|9.1 1.7 0 0 0 -1|9.75 1.7 0 0 0 -1|9.9 2.9 0 0 2 -1|10.2 2.9 0 0 0 -1|10.39 2.7 6.6 0.1 1 -1|10.75 3.65 3.5 0.1 3 -1|11.0 3.7 4.9 0 0 -1|11.25 3.75 5.5 0 0 -1|11.5 3.95 5.85 0 2 -1|11.6 3.95 6.0 0 0 -1|11.85 3.9 6.1 0 0 -2|11.9 3.95 6.0 0 0 -2|12.25 0.2 3.5 0 2 -2|12.6 -3.5 0 0 3 -2|13.25 -3.5 0 0 0 -2|13.75 3.45 0 0 3 -2|14.05 3.4 0 0 0 -2|14.45 -4 4.5 0 2 -3|14.8 -12 0 0 3 -3|99 -12 0 0 0 -3');
const FA = [[0, 1], [9.95, 1], [10.14, -1]], FBk = [[0, -1], [10.2, -1], [10.39, 1]]; // facing (+1 = +x)
const VA = [[9.95, 10.14]], VB = [[10.2, 10.39]]; // blinks: hidden between
const PA = KP('0 standA 4.7 standA 5.05 run 5.62 run 5.8 punchR 6.0 punchR 6.15 guard 6.25 block 6.4 guard 6.5 sweep 6.7 guard 6.85 duck 7.0 duck 7.15 upper 7.35 upper 7.55 swGuard 7.75 swHigh 7.95 swDown 8.1 swGuard 8.25 swGuard 8.38 swSideR 8.45 swSideL 8.6 swDown 8.75 swSideR 8.9 swGuard 9.1 lock 9.75 lock 9.9 swGuard 10.0 swSideR 10.22 swSideL 10.35 swGuard 10.5 tuck 10.75 kickUp 10.9 air 11.0 punchR 11.12 air 11.25 block 11.4 air 11.5 kickR 11.6 tuck 11.82 tuck 11.9 kickR 12.0 hurt 12.42 tuck 12.6 land 12.68 land 12.78 cast 13.05 cast 13.2 guard 13.3 run 13.62 run 13.75 punchR 14.05 punchR 14.15 tuck 14.7 tuck 14.8 land 15.05 land 15.3 charge 20.45 charge 20.7 tuck 21.1 charge 22.9 charge 23.05 fall 24.75 fall 24.86 lie 99 lie');
const PB = KP('0 standB 4.75 standB 5.05 run 5.62 run 5.8 punchR 6.0 punchR 6.1 guard 6.25 punchL 6.4 guard 6.5 tuck 6.72 guard 6.85 kickR 7.05 guard 7.15 hurt 7.25 tuck 7.5 tuck 7.6 land 7.75 swGuard 7.95 swGuard 8.1 swGuard 8.25 swSideR 8.38 swGuard 8.45 swGuard 8.6 swSideL 8.75 swGuard 8.9 swGuard 9.1 lock 9.75 lock 9.9 swGuard 10.39 air 10.55 kickDive 10.75 kickDive 10.9 air 11.0 block 11.12 air 11.25 kickR 11.4 air 11.5 kickR 11.6 tuck 11.82 tuck 11.9 kickR 12.0 hurt 12.42 tuck 12.6 land 12.68 land 12.78 cast 13.05 cast 13.2 guard 13.3 run 13.62 run 13.75 punchR 14.05 punchR 14.15 tuck 14.7 tuck 14.8 land 15.05 land 15.4 standB 17.3 standB 17.7 seal 22.9 seal 23.05 fall 25.1 fall 25.21 lie 99 lie');
// the spliced exchange (u = seconds into the splice): fists, a kick that lands, a chase, blades, a duck and a rising slash that lands,
// a backflip, Violet blinks behind Crimson, three clashes, Crimson's cut lands, Violet blinks back, both dash in and lock fists again
const XA = KT('0 4.6 0 0 0 1|0.12 5.0 0 0 2 1|0.22 4.95 0 0 0 1|0.3 4.75 0 0 0 1|0.45 4.55 0 0 2 1|0.55 4.35 0 0 0 1|0.65 4.45 0 0 0 1|0.85 3.35 0 0 3 1|0.95 3.3 0 0 0 1|1.05 3.4 0 0 0 1|1.15 3.25 0 0 0 1|1.25 3.1 0 0 2 1|1.38 3.3 0 0 0 1|1.5 4.4 1.6 0 2 0.6|1.62 5.0 1.2 0 0 0.25|1.75 5.3 0 0 3 0|1.92 5.3 0 0 0 0|2.0 5.2 0 0 0 0|2.18 5.35 0 0 0 0|2.3 5.25 0 0 0 0|2.4 5.45 0 0 2 0|2.58 5.6 0 0 0 0|2.88 4.6 0 0 3 0|3.0 4.6 0 0 0 0');
const XB = KT('0 3.4 0 0 0 -2|0.12 3.0 0 0 2 -2|0.2 3.55 0 0 3 -2|0.3 3.65 0 0 0 -2|0.4 3.7 0 0 0 -2|0.48 3.6 0 0 0 -2|0.55 3.5 0 0 0 -2|0.7 2.2 0 0 2 -2|0.85 2.15 0 0 0 -2|0.95 2.25 0 0 0 -2|1.05 2.15 0 0 0 -2|1.15 2.3 0 0 0 -2|1.25 2.2 0 0 0 -2|1.38 2.4 0 0 0 -2|1.55 2.6 0 0 0 -2|1.79 2.7 0 0 0 -2|1.8 6.3 0 0 0 -2|2.0 6.25 0 0 0 -2|2.18 6.15 0 0 0 -2|2.3 6.25 0 0 0 -2|2.4 6.4 0 0 0 -2|2.5 7.0 0 0 2 -2|2.51 2.4 0 0 0 -2|2.62 2.4 0 0 0 -2|2.88 3.4 0 0 3 -2|3.0 3.4 0 0 0 -2');
const XPA = KP('0 punchR 0.1 guard 0.22 block 0.3 block 0.38 punchL 0.46 guard 0.52 kickR 0.6 kickR 0.68 guard 0.72 run 0.84 run 0.88 swHigh 0.93 swDown 1.0 swGuard 1.05 swSideR 1.12 swGuard 1.2 swHigh 1.27 swSideL 1.36 hurt 1.42 tuck 1.68 tuck 1.75 land 1.85 land 1.95 swGuard 2.0 lock 2.06 swGuard 2.16 swSideR 2.23 swGuard 2.3 swSideL 2.34 swHigh 2.4 swDown 2.48 swDown 2.56 swGuard 2.62 run 2.82 run 2.88 punchR 3.0 punchR');
const XPB = KP('0 punchR 0.1 guard 0.18 run 0.22 punchL 0.3 guard 0.36 punchR 0.46 guard 0.55 hurt 0.66 hurt 0.78 guard 0.85 swGuard 0.9 swGuard 0.94 swSideR 1.0 swGuard 1.07 swSideL 1.14 swGuard 1.24 duck 1.3 duck 1.36 upper 1.46 upper 1.55 swGuard 1.72 seal 1.92 swHigh 2.0 swDown 2.08 swGuard 2.16 swSideL 2.24 swGuard 2.3 swSideR 2.36 swGuard 2.4 hurt 2.5 hurt 2.62 run 2.82 run 2.88 punchR 3.0 punchR');
for (const K of [TA, TB, FA, FBk, PA, PB]) for (const k of K) k[0] = M(k[0]);
for (const V of [VA, VB]) for (const v of V) { v[0] = M(v[0]); v[1] = M(v[1]); }
const spl = (K, X) => { for (const k of X) { k[0] += INS; K.push(k); } K.sort((p, q) => p[0] - q[0]); };
spl(TA, XA); spl(TB, XB); spl(PA, XPA); spl(PB, XPB);
spl(FA, [[1.9, -1], [1.99, 1], [2.6, 1], [2.69, -1]]); spl(FBk, [[0, 1], [1.795, 1], [1.8, -1], [2.505, -1], [2.51, 1]]);
VB.push([INS + 1.78, INS + 1.92], [INS + 2.495, INS + 2.62]);
const SWD = [[M(7.6), M(10.45)], [INS + 0.85, INS + 2.6]]; // swords out
// ---- poses (the menu stage's channels, applied by ui/menuStage.js applyPose) ----
const CH = ['bY', 'bX', 'bZ', 'tX', 'tY', 'tZ', 'hX', 'hY', 'hZ', 'lA', 'lAz', 'lE', 'lEz', 'rA', 'rAz', 'rE', 'rEz', 'lL', 'rL', 'lK', 'rK', 'shZ', 'shY', 'sway', 'sq'];
const G0 = { lA: -1.25, rA: -1.15, lE: -1.95, rE: -2.0, lAz: 0.22, rAz: -0.22, lL: -0.28, rL: 0.22, lK: 0.25, rK: 0.25, bY: -0.04, hX: 0.08 };
const LG = { lL: -0.4, rL: 0.35, lK: 0.35, rK: 0.2, bY: -0.06 };
const POSE = {
  standA: { lA: 0.15, lAz: -0.18, lE: -0.35, rA: 0.15, rAz: 0.18, rE: -0.35, hX: 0.12, lL: -0.12, rL: 0.15, lK: 0.12, rK: 0.12, bY: -0.03, tX: 0.08 },
  standB: { lA: -1.35, lE: -1.95, lAz: 0.85, rA: -1.3, rE: -1.95, rAz: -0.85, hX: -0.05, tX: -0.03, lL: 0.05, rL: -0.05 },
  guard: G0, punchR: { ...LG, rA: -1.6, rE: -0.05, rAz: -0.05, lA: -1.1, lE: -2.0, lAz: 0.25, tY: -0.5, tX: 0.12 },
  punchL: { ...LG, lA: -1.6, lE: -0.05, lAz: 0.05, rA: -1.1, rE: -2.0, rAz: -0.25, tY: 0.5, tX: 0.12 },
  upper: { rA: -2.8, rE: -0.5, rAz: -0.1, lA: -1.0, lE: -1.9, lAz: 0.2, tY: -0.4, tX: -0.15, bX: -0.1, lL: -0.4, rL: 0.4, rK: 0.3 },
  block: { lA: -1.6, rA: -1.6, lE: -1.7, rE: -1.7, lAz: 0.55, rAz: -0.55, hX: 0.25, tX: 0.1, bY: -0.1, lL: -0.3, rL: 0.3, lK: 0.4, rK: 0.4 },
  duck: { ...G0, bY: -0.55, lL: -1.2, rL: -0.6, lK: 2.0, rK: 1.6, tX: 0.65, hX: -0.25 },
  sweep: { bY: -0.5, lL: -0.9, lK: 1.8, rL: -1.35, rK: 0.05, tX: 0.3, lA: 0.3, lAz: -0.4, rA: -0.8, rE: -1.2 },
  kickR: { rL: -1.6, rK: 0.1, lL: 0.1, lK: 0.2, bX: -0.2, tX: -0.2, bZ: 0.3, lA: -1.1, lE: -1.9, lAz: 0.2, rA: 0.5, rAz: 0.3, rE: -0.6 },
  kickUp: { rL: -2.6, rK: 0, lL: 0.3, lK: 0.8, bX: -0.3, lA: 0.5, rA: 0.5, lAz: -0.4, rAz: 0.4 },
  kickDive: { rL: -1.0, rK: 0.1, lL: -0.2, lK: 1.6, bX: -0.6, lA: -1.8, lAz: -0.6, rA: -1.4, rAz: 0.3 },
  air: { lL: -0.5, lK: 0.9, rL: -0.2, rK: 0.6, lA: -0.6, lAz: -0.5, rA: -0.6, rAz: 0.5, lE: -0.5, rE: -0.5 },
  tuck: { lL: -1.5, rL: -1.5, lK: 2.2, rK: 2.2, lA: -1.0, rA: -1.0, lE: -1.8, rE: -1.8, tX: 0.4, hX: 0.3 },
  land: { lL: -1.0, lK: 1.7, rL: 0.6, rK: 1.9, bY: -0.48, tX: 0.5, lA: -0.4, lAz: -0.3, lE: -0.3, rA: 0.4, rAz: 0.4, hX: -0.3 },
  hurt: { tX: -0.45, bX: -0.15, hX: -0.45, lA: 0.5, rA: 0.5, lAz: -0.6, rAz: 0.6, lE: -0.4, rE: -0.4, lL: -0.2, rL: 0.3 },
  cast: { lA: -1.55, rA: -1.55, lE: -0.1, rE: -0.1, lAz: 0.4, rAz: -0.4, tX: 0.1, lL: -0.45, rL: 0.4, lK: 0.4, rK: 0.2, bY: -0.1 },
  charge: { lA: 0.35, lAz: -0.75, lE: -0.6, rA: 0.35, rAz: 0.75, rE: -0.6, tX: -0.25, hX: -0.45, lL: -0.25, rL: 0.25, lK: 0.35, rK: 0.35, bY: -0.12 },
  seal: { lA: -1.957, lAz: 0.381, lE: 0.006, lEz: 1.054, rA: -1.95, rAz: -0.381, rE: -0.008, rEz: -1.053, shZ: 0.1, hX: 0.14 },
  swGuard: { ...LG, rA: -1.0, rE: -0.9, rAz: -0.25, lA: -0.5, lE: -0.6, lAz: 0.2, tY: -0.2 },
  swHigh: { rA: -2.9, rE: -0.5, rAz: -0.1, lA: -2.6, lE: -0.7, lAz: 0.45, tX: -0.15, lL: -0.3, rL: 0.3 },
  swDown: { rA: -0.9, rE: -0.1, rAz: -0.05, lA: -0.8, lE: -0.4, lAz: 0.35, tX: 0.45, bY: -0.18, lL: -0.6, lK: 0.7, rL: 0.45, rK: 0.35 },
  swSideR: { ...LG, rA: -1.5, rE: -0.2, rAz: 1.0, tY: 0.7, lA: -0.5, lAz: 0.2 },
  swSideL: { ...LG, rA: -1.5, rE: -0.2, rAz: -0.6, tY: -0.8, lA: -0.5, lAz: 0.2 },
  fall: { lA: -2.5, lAz: -0.45, lE: -0.45, rA: -2.3, rAz: 0.5, rE: -0.5, tX: -0.3, hX: -0.35, lL: -0.45, rL: 0.25, lK: 0.8, rK: 0.45 },
  lie: { lA: 0.12, lAz: -0.55, lE: -0.25, rA: 0.08, rAz: 0.62, rE: -0.3, hX: -0.12, lL: -0.06, rL: 0.1, lK: 0.15, rK: 0.32 },
  lock: { rA: -1.35, rE: -0.55, rAz: -0.15, lA: -1.25, lE: -0.9, lAz: 0.55, tX: 0.35, bX: 0.1, lL: -0.65, lK: 0.6, rL: 0.5, rK: 0.3, bY: -0.14 },
};
function poseOf(name, s, out) {
  for (const c of CH) out[c] = c === 'sq' ? 1 : 0;
  if (name === 'run') { const a = Math.sin(s * 15); Object.assign(out, { lL: a * 1.1 - 0.2, rL: -a * 1.1 - 0.2, lK: 0.4 + Math.max(0, -a) * 1.3, rK: 0.4 + Math.max(0, a) * 1.3, lA: 1.0, rA: 1.0, lE: -0.2, rE: -0.2, lAz: -0.15, rAz: 0.15, tX: 0.45, bX: 0.18, hX: -0.3, bY: -0.07 + Math.abs(a) * 0.05 }); return out; }
  Object.assign(out, POSE[name] || G0);
  const b = Math.sin(s * 2.3); out.bY += b * 0.012; out.tX += b * 0.012; out.hY += Math.sin(s * 0.7) * 0.05; return out;
}
function keyAt(keys, s) { let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= s) i++; return i; }
function trackAt(keys, s, o) { const i = keyAt(keys, s), a = keys[i], b = keys[i + 1] || a; const k = b === a ? 0 : EZ[b[4] || 0]((s - a[0]) / (b[0] - a[0]));
  o.x = lerp(a[1], b[1], k); o.h = lerp(a[2], b[2], k); o.z = lerp(a[3], b[3], k); o.f = lerp(a[5] || 0, b[5] || 0, k); return o; }
const _pa = {}, _pb = {};
function poseAt(keys, s, out) { const i = keyAt(keys, s), a = keys[i], b = keys[i + 1] || a; const k = b === a ? 0 : sm((s - a[0]) / Math.max(0.001, b[0] - a[0]));
  poseOf(a[1], s, _pa); poseOf(b[1], s, _pb); for (const c of CH) out[c] = lerp(_pa[c], _pb[c], k); return out; }
const faceAt = (keys, s) => { const i = keyAt(keys, s), a = keys[i], b = keys[i + 1] || a; return b === a ? a[1] : lerp(a[1], b[1], sm((s - a[0]) / (b[0] - a[0]))); };
const hidden = (V, s) => V.some(([a, b]) => s >= a && s < b);
// ---- ground: rolling ash with craters; the arena around x=4 stays almost flat ----
const CRAT = [[-20, -14, 9, 2.2], [24, -18, 11, 2.6], [-36, 10, 7, 1.6], [42, 12, 8, 1.8], [8, -34, 12, 2.4], [-8, 26, 6, 1.2], [30, 30, 9, 1.6], [-30, -40, 14, 3]];
function hgt(x, z) { let y = Math.sin(x * 0.07) * 1.2 + Math.cos(z * 0.06 + 1) * 1.0 + Math.sin((x + z) * 0.19) * 0.35 + Math.sin(x * 0.53 - z * 0.41) * 0.12;
  const d0 = Math.hypot((x - 4) * 0.7, z); y *= cl((d0 - 10) / 24, 0.06, 1);
  if (z < -55) y += (-55 - z) * 0.35; // ridge line behind
  for (const [cx, cz, r, dp] of CRAT) { const d = Math.hypot(x - cx, z - cz) / r; if (d < 1.35) y += d < 1 ? -dp * (1 - d * d) + dp * 0.25 * d ** 6 : dp * 0.25 * Math.max(0, 1 - (d - 1) / 0.35); }
  return y; }
const H0 = hgt(4, 0); const gY = (x, z) => hgt(x, z) - H0;
export function play(d, done) {
  D = d; T = d.T3; const q = new URLSearchParams(location.search); const REC = q.has('introRec');
  const lvl = q.get('introQ') || (window.SL && (window.SL.perfLevel || (window.SL.perf && window.SL.perf.level))) || (d.isTouch ? 'low' : 'high');
  const LOW = lvl === 'low', HI = lvl === 'high' && !d.isTouch; const QN = LOW ? 0.35 : HI ? 1 : 0.65;
  const el = document.createElement('div'); el.id = 'intro'; el.className = 'intro cine4';
  el.style.cssText = 'position:fixed;inset:0;z-index:90;background:#000;opacity:1;transition:none;touch-action:none';
  const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; el.append(cv);
  // v1.120.23e subtitles: one 2D overlay (lower third, white with a dark outline + shadow, the speaker's name tinted); Settings → Intro subtitles, default on
  const SUBON = (d.settings || {}).introSubs !== 'off' && q.get('subs') !== '0';
  const sc = document.createElement('canvas'); sc.id = 'introSubs'; sc.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:1'; el.append(sc); const sg = sc.getContext('2d');
  let subK = '';
  function subDraw(g, W, H, t, dpr) { const on = SUBON ? DL.map((x, i) => [...x, DLT[i]]).filter(([, , t0, , , t1]) => t > t0 - 0.15 && t < t1) : []; const k = on.map(x => x[2]).join() + '|' + W + 'x' + H;
    if (!on.length && subK === k) return; subK = on.length ? '' : k; g.clearRect(0, 0, W, H);
    let yb = H - Math.max(H * 0.1, 74 * dpr); // above Skip / Sound
    for (const [, who, t0, , tx, t1] of on.reverse()) { const al = Math.min(cl((t - t0 + 0.15) / 0.22), cl((t1 - t) / 0.28)); if (al <= 0) continue;
      const fs = Math.round(Math.max(15 * dpr, Math.min(W * 0.034, H * 0.046, 40 * dpr))), maxW = W * 0.86, F0 = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
      g.font = `700 ${fs}px ${F0}`; const ws = tx.split(' '), ln = []; let cur = ''; for (const w of ws) { const c2 = cur ? cur + ' ' + w : w; if (cur && g.measureText(c2).width > maxW) { ln.push(cur); cur = w; } else cur = c2; } if (cur) ln.push(cur);
      const lh = fs * 1.22, nfs = Math.round(fs * 0.62), top = yb - (ln.length - 1) * lh; g.save(); g.globalAlpha = al; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
      const pass = (txt, x, y, col) => { g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = fs * 0.35; g.shadowOffsetY = fs * 0.06; g.strokeStyle = 'rgba(8,4,10,.9)'; g.lineWidth = Math.max(2, fs * 0.17); g.strokeText(txt, x, y); g.shadowColor = 'transparent'; g.fillStyle = col; g.fillText(txt, x, y); };
      g.font = `800 ${nfs}px ${F0}`; try { g.letterSpacing = (nfs * 0.16).toFixed(1) + 'px'; } catch (e) {} pass(DLN[who][0], W / 2, top - lh * 0.95, DLN[who][1]); try { g.letterSpacing = '0px'; } catch (e) {}
      g.font = `700 ${fs}px ${F0}`; ln.forEach((s2, i) => pass(s2, W / 2, top + i * lh, '#fff')); g.restore(); yb = top - lh * 1.9; } }
  const btn = (txt, css) => { const b = document.createElement('button'); b.textContent = txt; b.style.cssText = 'position:absolute;z-index:2;border:1px solid rgba(255,255,255,.35);background:rgba(10,8,14,.55);color:#f2e8e8;font:600 15px system-ui,sans-serif;letter-spacing:.06em;padding:9px 18px;border-radius:999px;cursor:pointer;' + css; el.append(b); return b; };
  const skip = btn('Skip ▸', 'right:22px;bottom:22px'); skip.id = 'introSkip';
  const snd = btn('🔊 Sound', 'left:22px;bottom:22px;display:none'); snd.id = 'introSound';
  if (REC) skip.style.display = 'none';
  (document.querySelector('#ui') || document.body).append(el); document.body.classList.add('introOn');
  let r; try { r = new T.WebGLRenderer({ canvas: cv, antialias: !LOW, powerPreference: 'high-performance', preserveDrawingBuffer: REC }); } catch (e) { el.remove(); document.body.classList.remove('introOn'); done && done(); return null; }
  r.outputColorSpace = T.SRGBColorSpace; r.setPixelRatio(REC ? 1 : Math.min(devicePixelRatio || 1, LOW ? 1 : 1.5)); r.autoClear = false;
  if (HI) { r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; }
  const scene = new T.Scene(); scene.fog = new T.Fog(0x7a4038, 40, 260);
  const cam = new T.PerspectiveCamera(50, 16 / 9, 0.05, 1200); cam.rotation.order = 'YXZ';
  const disp = []; const keep = (o) => { disp.push(o); return o; };
  const dot = d.softDot(); const ADD = T.AdditiveBlending;
  const add = (o, p = scene) => { p.add(o); return o; };
  const glowM = (c, o = 1) => keep(new T.SpriteMaterial({ map: dot, color: c, transparent: true, opacity: o, depthWrite: false, blending: ADD, fog: false }));
  const spr = (c, s, o) => { const x = new T.Sprite(glowM(c, o)); x.scale.setScalar(s); return x; };
  const basic = (c, o) => keep(new T.MeshBasicMaterial(Object.assign({ color: c }, o || {})));
  const glowB = (c) => basic(c, { transparent: true, opacity: 0, blending: ADD, depthWrite: false, fog: false, side: T.DoubleSide });
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const ctex = (c, srgb) => { const t = keep(new T.CanvasTexture(c)); if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
  // ---- sky + low sun ----
  const SUN = new T.Vector3(-0.35, 0.075, -1).normalize();
  add(new T.Mesh(keep(new T.SphereGeometry(1000, 32, 16)), keep(new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uS: { value: SUN } },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 vD;uniform vec3 uS;void main(){vec3 d=normalize(vD);float h=d.y;vec3 c=mix(vec3(1.,.5,.22),vec3(.78,.26,.2),smoothstep(.0,.1,h));c=mix(c,vec3(.24,.1,.24),smoothstep(.08,.32,h));c=mix(c,vec3(.06,.04,.12),smoothstep(.3,.8,h));c=mix(c,vec3(.3,.13,.1),smoothstep(0.,-.12,h));float s=max(dot(d,uS),0.);c+=vec3(1.,.48,.2)*pow(s,6.)*.55+vec3(1.,.8,.5)*pow(s,60.)*.6+vec3(1.,.95,.8)*smoothstep(.9985,.9992,s)*1.4;float b=sin(d.x*9.+d.z*3.)*.5+.5;c=mix(c,c*vec3(.75,.55,.6),smoothstep(.06,.1,h)*smoothstep(.2,.1,h)*b*.6);gl_FragColor=vec4(c,1.);}' }))));
  // ---- lights ----
  add(new T.HemisphereLight(0xffb59a, 0x3a2028, 1.15));
  const sun = add(new T.DirectionalLight(0xffa070, 2.6)); sun.position.copy(SUN).multiplyScalar(70).add(new T.Vector3(4, 8, 0)); sun.target.position.set(4, 0, 0); add(sun.target);
  if (HI) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 180; sun.shadow.bias = -0.0008; }
  const rimL = add(new T.DirectionalLight(0xa58cff, 0.8)); rimL.position.set(20, 14, 30);
  const flashL = add(new T.PointLight(0xffffff, 0, 60, 1.5));
  // ---- ground ----
  { const N = LOW ? 90 : 150, Sz = 440; const g = keep(new T.PlaneGeometry(Sz, Sz, N, N)); g.rotateX(-PI / 2); const P = g.attributes.position; const col = new Float32Array(P.count * 3); const Rg = rng(7);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i) + 4, z = P.getZ(i); P.setX(i, x); P.setY(i, gY(x, z)); let ch = 0; for (const [cx, cz, rr] of CRAT) { const dd = Math.hypot(x - cx, z - cz) / rr; if (dd < 1.1) ch = Math.max(ch, 1 - dd); }
      const n = Rg() * 0.06; col[i * 3] = 0.32 + n - ch * 0.18; col[i * 3 + 1] = 0.21 + n * 0.8 - ch * 0.13; col[i * 3 + 2] = 0.17 + n * 0.6 - ch * 0.1; }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals();
    add(new T.Mesh(g, keep(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })))).receiveShadow = HI; }
  // rocks, broken spires, far mesas: one instanced mesh each
  const rockG = keep(new T.DodecahedronGeometry(1, 0)); const rockM = keep(new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }));
  const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), V3 = new T.Vector3(), S3 = new T.Vector3(), E3 = new T.Euler(), C3 = new T.Color();
  const inst = (geo, n, f) => { const m = new T.InstancedMesh(geo, rockM, n); for (let i = 0; i < n; i++) { const o = f(i); E3.set(o.rx || 0, o.ry || 0, o.rz || 0); Q4.setFromEuler(E3); M4.compose(V3.set(o.x, o.y, o.z), Q4, S3.set(o.sx, o.sy, o.sz)); m.setMatrixAt(i, M4); m.setColorAt(i, C3.set(o.c)); } m.castShadow = HI; m.receiveShadow = HI; return add(m); };
  { const Rr = rng(11); inst(rockG, LOW ? 40 : 75, () => { let x, z; do { x = (Rr() - 0.5) * 150 + 4; z = (Rr() - 0.5) * 120 - 10; } while (Math.abs(z) < 7 && Math.abs(x - 4) < 28); const s = 0.4 + Rr() ** 2 * 3.2;
      return { x, y: gY(x, z) + s * 0.3, z, sx: s * (0.8 + Rr() * 0.6), sy: s * (0.5 + Rr() * 0.6), sz: s * (0.8 + Rr() * 0.5), rx: Rr() * 3, ry: Rr() * 3, rz: Rr() * 3, c: Rr() < 0.5 ? 0x4a3a36 : 0x5e4a40 }; });
    inst(keep(new T.CylinderGeometry(0.6, 1, 1, 5)), 14, (i) => { const a = i / 14 * TAU + Rr(), rr = 36 + Rr() * 40; const x = 4 + Math.cos(a) * rr, z = -Math.abs(Math.sin(a)) * rr * 0.8 - 14; /* all behind the action, none between a camera and the fighters */ const h = 6 + Rr() * 12;
      return { x, y: gY(x, z) + h * 0.4, z, sx: 1.4 + Rr() * 1.6, sy: h, sz: 1.4 + Rr() * 1.6, rx: (Rr() - 0.5) * 0.5, ry: Rr() * 3, rz: (Rr() - 0.5) * 0.6, c: 0x3e302e }; });
    inst(keep(new T.ConeGeometry(1, 1, 6)), 16, (i) => { const x = -260 + i * 36 + Rr() * 20, z = -260 - Rr() * 80, h = 40 + Rr() * 70; return { x, y: h / 2 - 6, z, sx: 30 + Rr() * 40, sy: h, sz: 20 + Rr() * 20, ry: Rr() * 3, c: 0x5a2e36 }; }); }
  // distant smoke columns (a battlefield that already burned)
  const smokes = []; { const Rs = rng(5); for (let i = 0; i < 7; i++) { const x = -140 + Rs() * 290, z = -100 - Rs() * 90; for (let k = 0; k < 5; k++) { const sp2 = new T.Sprite(keep(new T.SpriteMaterial({ map: dot, color: 0x3a2224, transparent: true, opacity: 0.4, depthWrite: false })));
    sp2.scale.setScalar(16 + k * 8); sp2.position.set(x + k * 3, 4 + k * 10, z); add(sp2); smokes.push([sp2, x, k, Rs() * 9]); } } }
  // ---- fighters: the game's own rig ----
  const AP = { body: 'male', style: 'blocky', hairstyle: 'messy', hair: '#22121a', eyes: '#c01822', outfit: '#2a1a20', skin: '#e6bb98', headband: 'forehead', village: 'cloud', cloak: 'anbu', acc: 'scarf', face: 'sharp' };
  const BP = { body: 'male', style: 'blocky', hairstyle: 'wavy', hair: '#c9cde4', eyes: '#7a3cff', outfit: '#16203e', skin: '#e9c4a4', headband: 'forehead', village: 'mist', armor: 'anbu', face: 'strong' };
  function eyeTex(cr) { const [c, g] = canvas(64, 64); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    if (cr) { gr.addColorStop(0, '#ffe6a0'); gr.addColorStop(0.35, '#ff3a1c'); gr.addColorStop(0.8, '#8a0010'); gr.addColorStop(1, '#2a0006'); } else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, '#c9a8ff'); gr.addColorStop(0.75, '#5a1cd8'); gr.addColorStop(1, '#14063a'); }
    g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 32, 0, TAU); g.fill(); g.fillStyle = '#0a0206';
    if (cr) { g.beginPath(); g.ellipse(32, 32, 5, 19, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,200,120,.8)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; g.beginPath(); g.moveTo(32 + Math.cos(a) * 12, 32 + Math.sin(a) * 12); g.lineTo(32 + Math.cos(a + 0.35) * 27, 32 + Math.sin(a + 0.35) * 27); g.stroke(); } }
    else { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, rr = i % 2 ? 6 : 17; g.lineTo(32 + Math.cos(a) * rr, 32 + Math.sin(a) * rr); } g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(24, 24, 3.5, 0, TAU); g.fill(); }
    return ctex(c, 1); }
  // ---- v1.120.21b (Trae, 3:56 PM: "fire could use some more tweaks and make the sword actually look like swords with clashing sparks") ----
  // KATANA: a curved, tapered, faceted steel blade (edge, shinogi ridge, spine, kissaki), a bright edge band, a sliding glint,
  // a gold habaki, an iron tsuba with a rim and a wrapped tsuka with a pommel. Gripped in the fist: the hand sphere sits on the tsuka just under the guard.
  const KL = 0.98, KZ = 0.105, soriAt = t => 0.045 * t * t;
  const katG = (() => { const N = 24, P = [], I = [], H = [];
    for (let i = 0; i <= N; i++) { const t = i / N, z = KZ + t * KL, so = soriAt(t), kk = cl((t - 0.88) / 0.12), w = lerp(0.046, 0.036, t), th = lerp(0.0078, 0.0052, t);
      const yS = so + w / 2, yE = so - w / 2 + kk * kk * w * 0.8, yR = lerp(yE, yS, 0.62);
      P.push(0, yE, z, -th * 0.9, yR, z, -th * 0.55, yS, z, th * 0.55, yS, z, th * 0.9, yR, z);
      for (const sx of [-1, 1]) H.push([sx, t, 0, yE, z, sx * th * 0.9, yR, z]); }
    const tip = P.length / 3; P.push(0, soriAt(1) + 0.036 * 0.5, KZ + KL + 0.04);
    for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) { const a = i * 5 + j, b = i * 5 + (j + 1) % 5, c = a + 5, dd = b + 5; I.push(a, c, b, b, c, dd); }
    for (let j = 0; j < 5; j++) I.push(N * 5 + j, tip, N * 5 + (j + 1) % 5);
    for (let j = 0; j < 5; j++) I.push(j, (j + 1) % 5, 2); // base cap (under the habaki)
    const g = keep(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I);
    // edge band (hamon): a thin bright strip on each flat, from the cutting edge a third of the way to the ridge
    const E = [], EI = []; for (const sx of [-1, 1]) { const rows = H.filter(h => h[0] === sx); const b0 = E.length / 3;
      for (const [, t, ex, ey, ez, rx, ry] of rows) { const k = 0.4, o = sx * 0.0012; E.push(ex + o * 0.3, ey - 0.0015, ez, lerp(ex, rx, k) + o, lerp(ey, ry, k), ez); }
      for (let i = 0; i < rows.length - 1; i++) { const a = b0 + i * 2; EI.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const eg = keep(new T.BufferGeometry()); eg.setAttribute('position', new T.BufferAttribute(new Float32Array(E), 3)); eg.setIndex(EI);
    return { g, eg }; })();
  const wrapTex = (() => { const [c, g] = canvas(32, 128); g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, 32, 128); g.fillStyle = '#16121c';
    for (let y = -16; y < 144; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(16, y + 8); g.lineTo(32, y); g.lineTo(32, y + 7); g.lineTo(16, y + 15); g.lineTo(0, y + 7); g.fill();
      g.beginPath(); g.moveTo(0, y + 8); g.lineTo(16, y); g.lineTo(32, y + 8); g.lineTo(32, y + 14); g.lineTo(16, y + 6); g.lineTo(0, y + 14); g.fill(); }
    const t = ctex(c, 1); t.wrapS = t.wrapT = 1000; /* RepeatWrapping */ t.repeat.set(2, 1); return t; })();
  // steel: faceted (screen-space normals) and mirror-like, reflecting the same sunset sky the scene uses, with a hard sun highlight; brightens in clash flashes
  const steelM = keep(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uSun: { value: SUN }, uF: { value: 0 } },
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: 'uniform vec3 uSun;uniform float uF;varying vec3 vW;void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));vec3 v=normalize(vW-cameraPosition);if(dot(n,v)>0.)n=-n;vec3 r=reflect(v,n);float h=r.y;' +
      'vec3 sk=mix(vec3(1.,.6,.32),vec3(.8,.34,.26),smoothstep(0.,.14,h));sk=mix(sk,vec3(.3,.16,.28),smoothstep(.12,.45,h));sk=mix(sk,vec3(.12,.08,.14),smoothstep(.4,.9,h));sk=mix(sk,vec3(.28,.18,.16),smoothstep(0.,-.2,h));' +
      'float sp=pow(max(dot(r,uSun),0.),70.)*3.5+pow(max(dot(r,normalize(vec3(.4,.5,.75))),0.),24.)*.35;float fr=pow(1.-abs(dot(n,v)),3.);' +
      'vec3 c=mix(sk,vec3(.8,.83,.9),.5)*(.8+fr*.6)+vec3(1.,.95,.88)*sp+vec3(1.,.95,.86)*uF;gl_FragColor=vec4(c,1.);}' }));
  const goldM = keep(new T.MeshLambertMaterial({ color: 0xc89a3a, emissive: 0x3a2408 })), ironM = keep(new T.MeshLambertMaterial({ color: 0x2c2624, emissive: 0x0a0806 }));
  const tsukaM = keep(new T.MeshLambertMaterial({ map: wrapTex })), darkM = keep(new T.MeshLambertMaterial({ color: 0x1a1418 }));
  const starTex = (() => { const [c, g] = canvas(128, 128); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,250,235,.85)'); gr.addColorStop(0.35, 'rgba(255,210,150,.18)'); gr.addColorStop(1, 'rgba(255,180,120,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.globalCompositeOperation = 'lighter';
    for (const [a, l, w] of [[0, 64, 3], [PI / 2, 64, 3], [PI / 4, 34, 1.6], [-PI / 4, 34, 1.6]]) { g.save(); g.translate(64, 64); g.rotate(a); const lg = g.createLinearGradient(-l, 0, l, 0); lg.addColorStop(0, 'rgba(255,240,220,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,1)'); lg.addColorStop(1, 'rgba(255,240,220,0)');
      g.fillStyle = lg; g.beginPath(); g.moveTo(-l, 0); g.lineTo(0, -w); g.lineTo(l, 0); g.lineTo(0, w); g.fill(); g.restore(); }
    return ctex(c, 1); })();
  const starSpr = (c, s, o) => { const x = new T.Sprite(keep(new T.SpriteMaterial({ map: starTex, color: c, transparent: true, opacity: o, depthWrite: false, blending: ADD, fog: false }))); x.scale.setScalar(s); return x; };
  function mkKatana(sw, col) {
    sw.add(new T.Mesh(katG.g, steelM));
    const edge = new T.Mesh(katG.eg, basic(new T.Color(0xf2f7ff).lerp(new T.Color(col), 0.12), { transparent: true, opacity: 1, blending: ADD, depthWrite: false, side: T.DoubleSide })); sw.add(edge);
    const hb = new T.Mesh(keep(new T.BoxGeometry(0.019, 0.044, 0.034)), goldM); hb.position.set(0, 0.002, KZ + 0.008); sw.add(hb);
    const ts = new T.Mesh(keep(new T.CylinderGeometry(0.062, 0.062, 0.011, 24)), ironM); ts.rotation.x = PI / 2; ts.scale.set(1, 1, 0.8); ts.position.set(0, 0.004, 0.084); sw.add(ts);
    const rim = new T.Mesh(keep(new T.CylinderGeometry(0.0625, 0.0625, 0.014, 28, 1, true)), goldM); rim.rotation.x = PI / 2; rim.scale.set(1, 1, 0.8); rim.position.copy(ts.position); sw.add(rim);
    const fu = new T.Mesh(keep(new T.CylinderGeometry(0.021, 0.021, 0.018, 10)), goldM); fu.rotation.x = PI / 2; fu.scale.set(0.8, 1, 1); fu.position.z = 0.069; sw.add(fu);
    const tk = new T.Mesh(keep(new T.CylinderGeometry(0.0185, 0.0175, 0.27, 10, 1, true)), tsukaM); tk.rotation.x = PI / 2; tk.scale.set(0.8, 1, 1); tk.position.z = -0.075; sw.add(tk);
    const ka = new T.Mesh(keep(new T.CylinderGeometry(0.02, 0.0175, 0.026, 10)), darkM); ka.rotation.x = PI / 2; ka.scale.set(0.8, 1, 1); ka.position.z = -0.222; sw.add(ka);
    const gl = starSpr(0xffffff, 0.2, 0); sw.add(gl);
    return { edge, gl }; }
  // FIRE: billboarded flame sheets drawn by a noise shader (layered tongues that flicker and lick upward: white-hot core, yellow, orange, deep red),
  // each source a few sheets at different seeds/sizes, with embers (FX) and dark smoke (SMK) emitted from it.
  const FIRE_VS = 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const NOISE = 'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n1(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}';
  const FIRE_FS = 'uniform float uT,uS,uI,uR;varying vec2 vU;' + NOISE + 'void main(){float y=vU.y,x=(vU.x-.5)*2.,t=uT*uR;' +
    'float a1=fb(vec2(x*1.3+uS,y*1.6-t*1.5));float xd=x+(a1-.5)*.9*y+sin(y*5.-t*3.3+uS)*.06*y;' +
    'float st=fb(vec2(xd*4.2+uS*1.7,y*1.15-t*1.9)),fi=fb(vec2(xd*9.+uS,y*4.6-t*4.4));' +
    'float wd=mix(.92,.18,pow(y,.75));float env=1.-smoothstep(.05,1.,abs(xd)/wd);' +
    'float f=env*(1.32-1.28*y)+(st-.5)*1.5*(.18+y)+(fi-.5)*.55*(.2+y);f*=smoothstep(0.,.08,y);' +
    'f=clamp(f,0.,1.2)*uI*(.88+.12*n1(vec2(t*8.,uS)));' +
    'vec3 c=mix(vec3(.38,.02,.01),vec3(.95,.2,.02),smoothstep(.2,.42,f));c=mix(c,vec3(1.,.55,.1),smoothstep(.42,.62,f));c=mix(c,vec3(1.,.86,.45),smoothstep(.62,.82,f));c=mix(c,vec3(1.,.98,.9),smoothstep(.85,1.05,f));' +
    'float al=smoothstep(.18,.34,f)*(.55+.45*smoothstep(.3,.6,f));gl_FragColor=vec4(c*al*1.15,al);}';
  const flameG = keep(new T.PlaneGeometry(1, 1)); flameG.translate(0, 0.5, 0);
  const flames = []; // [mesh, x, y, z, w, h, on(s,e) → intensity or null, follow(F)?, back offset]
  function flame(x, y, z, w, h, seed, on, rate, fol, back) { const m = add(new T.Mesh(flameG, keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: ADD, fog: false, side: T.DoubleSide,
    uniforms: { uT: { value: 0 }, uS: { value: seed }, uI: { value: 0 }, uR: { value: rate || 1 } }, vertexShader: FIRE_VS, fragmentShader: FIRE_FS }))));
    m.visible = false; m.renderOrder = 2; flames.push([m, x, y, z, w, h, on, fol, back || 0]); return m; }
  // swing trails: a ribbon through the blade's last few positions (sampled from the same deterministic choreography), bright only while it moves fast
  const TRN = 10, TRDT = 0.011;
  function mkTrail(col) { const g = keep(new T.BufferGeometry()), pos = new Float32Array(TRN * 2 * 3), al = new Float32Array(TRN * 2), I = [];
    for (let i = 0; i < TRN - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('al', new T.BufferAttribute(al, 1));
    const c = new T.Color(0xf4f6ff).lerp(new T.Color(col), 0.35); const m = add(new T.Mesh(g, keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: ADD, fog: false, side: T.DoubleSide, uniforms: { uC: { value: c } },
      vertexShader: 'attribute float al;varying float vA;void main(){vA=al;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 uC;varying float vA;void main(){gl_FragColor=vec4(uC*vA,vA);}' }))));
    m.frustumCulled = false; m.visible = false; return { g, pos, al, m }; }
  const mkF = (ap, col, cr) => { const m = d.buildCharacter(ap, { outline: !LOW }); if (m.parts.blob) m.parts.blob.visible = false; if (m.parts.kunai) m.parts.kunai.visible = false; m.root.rotation.order = 'YXZ'; add(m.root);
    m.root.traverse(o => { if (o.isMesh) o.castShadow = HI; }); const sh0 = [m.parts.armL.sh.position.clone(), m.parts.armR.sh.position.clone()];
    const sw = new T.Group(); sw.position.set(0, -0.33, 0.02); sw.rotation.x = -0.12; m.parts.armR.el.add(sw); // a katana along the hand's forward axis
    const kt = mkKatana(sw, col); sw.visible = false;
    const aura = [spr(col, 3.6, 0), spr(col, 6.5, 0)]; aura.forEach(a => add(a));
    const eyes = []; const it = eyeTex(cr); for (const sx of [-1, 1]) { const ir = new T.Mesh(keep(new T.CircleGeometry(0.0175, 20)), keep(new T.MeshBasicMaterial({ map: it, transparent: true, fog: false })));
      ir.position.set(sx * 0.087, 0.064, 0.2535); m.parts.head.add(ir); const gl = spr(col, 0.08, 0.5); gl.position.copy(ir.position); gl.position.z += 0.012; m.parts.head.add(gl); eyes.push(gl); }
    const gh = d.buildCharacter(ap, { outline: false }); const ghM = keep(new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.4, blending: ADD, depthWrite: false, fog: false }));
    gh.root.traverse(o => { if (o.isMesh) o.material = ghM; }); if (gh.parts.blob) gh.parts.blob.visible = false; if (gh.parts.kunai) gh.parts.kunai.visible = false; gh.root.rotation.order = 'YXZ'; gh.root.visible = false; add(gh.root);
    return { m, sh0, sw, kt, trl: mkTrail(col), aura, eyes, gh, ghM, gsh: [gh.parts.armL.sh.position.clone(), gh.parts.armR.sh.position.clone()], P: {}, o: {}, pos: new T.Vector3(), head: new T.Vector3() }; };
  const A = mkF(AP, 0xff2a3a, 1), B = mkF(BP, 0x9a4cff, 0);
  A.T = TA; A.F = FA; A.V = VA; A.PK = PA; B.T = TB; B.F = FBk; B.V = VB; B.PK = PB; A.side = -1; B.side = 1;
  // ---- particles: every burst is laid out ahead of time; each slot owns a time-sorted list, so any t can be drawn ----
  function psys(N, blend) { const g = keep(new T.BufferGeometry()); const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), al = new Float32Array(N), sz = new Float32Array(N);
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('cl', new T.BufferAttribute(col, 3)); g.setAttribute('al', new T.BufferAttribute(al, 1)); g.setAttribute('sz', new T.BufferAttribute(sz, 1));
    const mat = keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, uniforms: { map: { value: dot }, uK: { value: 600 } },
      vertexShader: 'attribute vec3 cl;attribute float al;attribute float sz;uniform float uK;varying vec3 vC;varying float vA;void main(){vC=cl;vA=al;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=al>0.?sz*uK/max(.1,-mv.z):0.;gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform sampler2D map;varying vec3 vC;varying float vA;void main(){float a=texture2D(map,gl_PointCoord).a*vA;gl_FragColor=vec4(vC,a);}' }));
    add(new T.Points(g, mat)).frustumCulled = false;
    const L = []; for (let i = 0; i < N; i++) L.push([]); let ptr = 0; const free = new Float32Array(N); const rec = []; let cur;
    return { mat, emit(t0, life, x, y, z, vx, vy, vz, gr, drag, c, size, a0, grow) { t0 = M(t0); for (let k = 0; k < 8; k++) { const i = (ptr + k) % N; if (free[i] <= t0) { free[i] = t0 + life; ptr = (i + 1) % N; L[i].push(rec.length); rec.push([t0, life, x, y, z, vx, vy, vz, gr, drag, c.r, c.g, c.b, size, a0, grow]); return; } } },
      sort() { for (const l of L) l.sort((a, b) => rec[a][0] - rec[b][0]); cur = new Int32Array(N); },
      update(s) { for (let i = 0; i < N; i++) { const l = L[i]; if (!l.length) { al[i] = 0; continue; } let j = cur[i]; while (j > 0 && rec[l[j]][0] > s) j--; while (j < l.length - 1 && rec[l[j + 1]][0] <= s) j++; cur[i] = j;
        const p = rec[l[j]], tau = s - p[0]; if (tau < 0 || tau > p[1]) { al[i] = 0; continue; } const dr = p[9] > 0 ? (1 - Math.exp(-p[9] * tau)) / p[9] : tau, k = tau / p[1];
        pos[i * 3] = p[2] + p[5] * dr; pos[i * 3 + 1] = p[3] + p[6] * dr - 0.5 * p[8] * tau * tau; pos[i * 3 + 2] = p[4] + p[7] * dr; col[i * 3] = p[10]; col[i * 3 + 1] = p[11]; col[i * 3 + 2] = p[12];
        al[i] = p[14] * (1 - k) ** 1.4 * Math.min(1, tau * 30); sz[i] = p[13] * (1 + p[15] * k); }
        for (const k of ['position', 'cl', 'al', 'sz']) g.attributes[k].needsUpdate = true; } }; }
  const FX = psys(Math.round(2600 * QN + 300), ADD), SMK = psys(Math.round(1000 * QN + 160), T.NormalBlending);
  const R = rng(1234); const cA = new T.Color();
  function burst(sys, s, x, y, z, n, o) { n = Math.max(1, Math.round(n * QN)); const c1 = new T.Color(o.c), c2 = new T.Color(o.c2 ?? o.c); for (let i = 0; i < n; i++) { let vx = R() * 2 - 1, vy = R() * 2 - 1, vz = R() * 2 - 1; const l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l;
      const dd = o.dir; if (dd) { const sp = o.sp ?? 0.5; vx = dd[0] + vx * sp; vy = dd[1] + vy * sp; vz = dd[2] + vz * sp; } const v = (o.v || 6) * (0.35 + R() * 0.65), life = (o.life || 0.6) * (0.5 + R() * 0.7), rr = o.r || 0;
      sys.emit(s + (o.dt || 0) * R(), life, x + (R() - 0.5) * rr, y + (R() - 0.5) * rr * (o.flat ? 0.2 : 1), z + (R() - 0.5) * rr, vx * v, vy * v + (o.up || 0), vz * v, o.g ?? 6, o.drag ?? 2, cA.copy(c1).lerp(c2, R()), (o.size || 0.25) * (0.6 + R() * 0.8), o.a ?? 1, o.grow ?? 0.5); } }
  // SPARKS: every blade contact throws hot streaks (head-to-tail quads stretched along their own velocity, white-hot cooling to orange and red),
  // flying out and falling with gravity, skidding on the ground. Laid out ahead of time like the other particles, so any frame can be drawn.
  const SPN = Math.round(1100 * QN + 200), spG = keep(new T.BufferGeometry()), spP = new Float32Array(SPN * 12), spC = new Float32Array(SPN * 16), spU = new Float32Array(SPN * 8), spI = new Uint32Array(SPN * 6);
  for (let i = 0; i < SPN; i++) { spU.set([0, 0, 0, 1, 1, 1, 1, 0], i * 8); const a = i * 4; spI.set([a, a + 1, a + 2, a, a + 2, a + 3], i * 6); }
  spG.setAttribute('position', new T.BufferAttribute(spP, 3)); spG.setAttribute('cl', new T.BufferAttribute(spC, 4)); spG.setAttribute('uv', new T.BufferAttribute(spU, 2)); spG.setIndex(new T.BufferAttribute(spI, 1));
  const spMesh = add(new T.Mesh(spG, keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: ADD, fog: false, side: T.DoubleSide,
    vertexShader: 'attribute vec4 cl;varying vec4 vC;varying vec2 vU;void main(){vC=cl;vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec4 vC;varying vec2 vU;void main(){float w=1.-abs(vU.y*2.-1.);float a=w*w*mix(.2,1.,vU.x*vU.x);gl_FragColor=vec4(vC.rgb*(1.+.8*w*vU.x),vC.a*a);}' }))));
  spMesh.frustumCulled = false; spMesh.renderOrder = 3;
  const SPR = []; // [e0, life, x, y, z, vx, vy, vz, g, drag, width, gy]
  function sparks(s, x, y, z, n, o) { o = o || {}; const e0 = M(s); n = Math.max(2, Math.round(n * (0.5 + QN * 0.5))); const gy = gY(x, z) + 0.02;
    for (let i = 0; i < n; i++) { let vx = R() * 2 - 1, vy = R() * 2 - 1, vz = R() * 2 - 1; const l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l; const dd = o.dir || [0, 0.35, 0];
      vx += dd[0]; vy += dd[1]; vz += dd[2]; const v = (o.v || 9) * (0.25 + R() ** 0.6 * 0.95);
      SPR.push([e0 + (o.dt || 0) * R(), (o.life || 0.6) * (0.35 + R() * 0.9), x, y, z, vx * v, vy * v, vz * v, o.g ?? 11, o.drag ?? 1.6, (o.w || 0.022) * (0.6 + R() * 0.8), gy]); } }
  const spHot = [[1, 1, 0.92], [1, 0.86, 0.45], [1, 0.5, 0.12], [0.75, 0.16, 0.04]], H3 = new T.Vector3(), T3v = new T.Vector3(), SD = new T.Vector3(), VW = new T.Vector3();
  const spAt = (p, tau, o) => { const dr = p[9] > 0 ? (1 - Math.exp(-p[9] * tau)) / p[9] : tau; o.set(p[2] + p[5] * dr, Math.max(p[11], p[3] + p[6] * dr - 0.5 * p[8] * tau * tau), p[4] + p[7] * dr); return o; };
  let spLo = 0, spE = -1; function spUpdate(e) { let n = 0; if (e < spE) spLo = 0; spE = e; while (spLo < SPR.length && SPR[spLo][0] < e - 1.5) spLo++;
    for (let j = spLo; j < SPR.length && n < SPN; j++) { const p = SPR[j]; if (p[0] > e) break; const tau = e - p[0]; if (tau > p[1]) continue; const k = tau / p[1];
      spAt(p, tau, H3); spAt(p, Math.max(0, tau - 0.022), T3v); if (H3.distanceToSquared(T3v) < 1e-6) T3v.y -= 0.004;
      VW.copy(cam.position).sub(H3); SD.copy(H3).sub(T3v).cross(VW).normalize().multiplyScalar(p[10] * (1 - k * 0.5));
      const b = n * 12; spP[b] = T3v.x - SD.x; spP[b + 1] = T3v.y - SD.y; spP[b + 2] = T3v.z - SD.z; spP[b + 3] = T3v.x + SD.x; spP[b + 4] = T3v.y + SD.y; spP[b + 5] = T3v.z + SD.z;
      spP[b + 6] = H3.x + SD.x; spP[b + 7] = H3.y + SD.y; spP[b + 8] = H3.z + SD.z; spP[b + 9] = H3.x - SD.x; spP[b + 10] = H3.y - SD.y; spP[b + 11] = H3.z - SD.z;
      const hk = Math.min(2.999, k * 3.4), i0 = Math.floor(hk), f = hk - i0, c0 = spHot[i0], c1 = spHot[i0 + 1], al = (1 - k) ** 1.1 * Math.min(1, tau * 80);
      for (let q = 0; q < 4; q++) { const cb = n * 16 + q * 4; spC[cb] = lerp(c0[0], c1[0], f); spC[cb + 1] = lerp(c0[1], c1[1], f); spC[cb + 2] = lerp(c0[2], c1[2], f); spC[cb + 3] = al; } n++; }
    spG.setDrawRange(0, n * 6); spG.attributes.position.needsUpdate = spG.attributes.cl.needsUpdate = true; }
  // where two blades actually meet at story time s: the closest points of the two blade segments (the clash's spark origin)
  const BL0 = new T.Vector3(), BL1 = new T.Vector3(), BL2 = new T.Vector3(), BL3 = new T.Vector3();
  function bladeSeg(F, e, a, b, k0 = 0.12, k1 = 1) { setF(F, e); F.m.root.updateMatrixWorld(true); F.sw.localToWorld(a.set(0, soriAt(k0), KZ + KL * k0)); F.sw.localToWorld(b.set(0, soriAt(k1), KZ + KL * k1)); }
  function contact(s, x, y, z) { const e = M(s); if (!SWD.some(([a, b]) => e >= a && e < b)) return [x, y, z];
    bladeSeg(A, e, BL0, BL1); bladeSeg(B, e, BL2, BL3); const d1 = BL1.clone().sub(BL0), d2 = BL3.clone().sub(BL2), r0 = BL0.clone().sub(BL2);
    const a = d1.dot(d1), bb = d1.dot(d2), c = d2.dot(d2), dd = d1.dot(r0), ee = d2.dot(r0), den = a * c - bb * bb; let sc = den > 1e-6 ? cl((bb * ee - c * dd) / den) : 0, tc = cl((bb * sc + ee) / c); sc = cl((bb * tc - dd) / a);
    const p = BL0.clone().addScaledVector(d1, sc), q = BL2.clone().addScaledVector(d2, tc); if (p.distanceTo(q) > 0.9) return [x, y, z]; p.add(q).multiplyScalar(0.5); return [p.x, p.y, p.z]; }
  // ---- timed effects from tables: rings, glow pops, ground cracks, shake, light flashes, sounds ----
  const ringG = keep(new T.RingGeometry(0.82, 1, 64)); const rings = [];
  function ring(s, x, y, z, c, R1, life, kind) { const m = add(new T.Mesh(ringG, glowB(c))); m.position.set(x, y, z); if (kind === 'g') m.rotation.x = -PI / 2; else m.rotation.y = PI / 2; m.visible = false; rings.push([m, M(s), R1, life, kind !== 'g']); }
  const pops = []; function pop(s, x, y, z, c, size, life, st) { const p = add(st ? starSpr(c, 1, 0) : spr(c, 1, 0)); p.position.set(x, y, z); p.visible = false; pops.push([p, M(s), size, life]); }
  const crackTex = (() => { const [c, g] = canvas(256, 256); const Rr = rng(3); g.strokeStyle = '#fff'; g.lineCap = 'round';
    for (let i = 0; i < 13; i++) { let a = i / 13 * TAU + Rr() * 0.4, x = 128, y = 128, w = 5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { a += (Rr() - 0.5) * 0.9; x += Math.cos(a) * (10 + Rr() * 10); y += Math.sin(a) * (10 + Rr() * 10); g.lineWidth = w; w *= 0.8; g.lineTo(x, y); } g.stroke(); }
    return ctex(c); })();
  const crackGeo = keep(new T.PlaneGeometry(1, 1)); crackGeo.rotateX(-PI / 2); const cracks = [];
  function crack(s, x, z, size, c) { const y = gY(x, z) + 0.05; const dk = add(new T.Mesh(crackGeo, basic(0x140808, { map: crackTex, transparent: true, opacity: 0, depthWrite: false }))); dk.position.set(x, y, z); dk.scale.setScalar(size); dk.rotation.y = x * 1.7;
    const gl = add(new T.Mesh(crackGeo, basic(c, { map: crackTex, transparent: true, opacity: 0, blending: ADD, depthWrite: false, fog: false }))); gl.position.set(x, y + 0.02, z); gl.scale.setScalar(size * 0.96); gl.rotation.y = dk.rotation.y; cracks.push([dk, gl, M(s)]); }
  const shakes = []; const shake = (s, a, du) => shakes.push([M(s), a, du]);
  const flashes = []; const flash = (s, x, y, z, c, I, du) => flashes.push([M(s), x, y, z, new T.Color(c), I, du]);
  const SFX = []; const sfx = (s, k, o) => SFX.push([tOf(s), k, o || {}]);
  function hit(s, x, y, z, big, kind) { const n = big ? 90 : 34; burst(FX, s, x, y, z, n, { c: 0xffffff, c2: 0xffd27a, v: big ? 11 : 7, life: big ? 0.55 : 0.35, g: 9, size: 0.12, drag: 3 });
    burst(FX, s, x, y, z, n * 0.6, { c: 0xff2a3a, c2: 0xff9a40, v: big ? 8 : 5, life: 0.5, dir: [-1, 0.2, 0], sp: 0.9, size: 0.2 }); burst(FX, s, x, y, z, n * 0.6, { c: 0x9a4cff, c2: 0xd8c0ff, v: big ? 8 : 5, life: 0.5, dir: [1, 0.2, 0], sp: 0.9, size: 0.2 });
    pop(s, x, y, z, 0xffffff, big ? 4.5 : 2.2, big ? 0.35 : 0.18); if (big) { ring(s, x, y, z, 0xffe8d0, 7, 0.5, 'x'); shake(s, 0.5, 0.5); } else shake(s, 0.12, 0.2); flash(s, x, y + 0.5, z, 0xffe0c8, big ? 26 : 8, big ? 0.4 : 0.2);
    sfx(s, kind || (big ? 'impact' : 'punch')); }
  function clang(s, x, y, z, big) { [x, y, z] = contact(s, x, y, z); // v1.120.21b: sparks fly from where the blades really cross
    sparks(s, x, y, z, big ? 95 : 55, { v: big ? 12 : 9, life: big ? 0.8 : 0.6, w: big ? 0.026 : 0.02 }); sparks(s, x, y, z, big ? 26 : 12, { v: 3, life: 0.35, g: 4, w: 0.03 });
    burst(FX, s, x, y, z, big ? 18 : 8, { c: 0xffffff, c2: 0xffe0a0, v: 2.5, life: 0.16, g: 0, size: 0.08, drag: 5 });
    pop(s, x, y, z, 0xfff4e0, big ? 2.2 : 1.2, big ? 0.15 : 0.1, 1); pop(s, x, y, z, 0xffd8a0, big ? 1.8 : 1.1, 0.2); flash(s, x, y, z, 0xffe8c0, big ? 24 : 13, 0.22); shake(s, big ? 0.3 : 0.16, 0.25); sfx(s, 'clang', { big }); }
  const dust = (s, x, z, n, rr) => burst(SMK, s, x, gY(x, z) + 0.3, z, n, { c: 0x6a5048, c2: 0x8a6a5a, v: 3, life: 1.6, g: -0.3, drag: 2.5, size: 1.2, a: 0.55, grow: 1.6, flat: true, dir: [0, 0.25, 0], sp: 1, r: rr || 0.5 });
  // ---- the fight, beat by beat (story time) ----
  const FY = 1.42;
  hit(5.8, 0, FY, 0, true); dust(5.8, 0, 0, 30, 2); ring(5.8, 0, 0.1, 0, 0xffc8a0, 9, 0.7, 'g'); crack(5.8, 0, 0, 4.5, 0xff5a2a);
  hit(6.25, -0.2, 1.7, 0, false); dust(6.5, 0.3, 0, 10); hit(6.92, -0.1, 1.2, 0.1, false); hit(7.18, 0.1, 1.9, 0, false, 'whoosh'); dust(7.6, 3.5, 0, 14);
  sfx(7.6, 'draw'); pop(7.62, -0.2, 1.3, 0.3, 0xffffff, 0.8, 0.25); pop(7.64, 3.1, 1.3, 0.3, 0xffffff, 0.8, 0.25);
  clang(7.95, 2.5, 2.0, 0, true); clang(8.25, 2.3, 1.6, 0.2, false); clang(8.45, 2.15, 1.5, -0.1, false); clang(8.6, 2.25, 1.9, 0.1, false); clang(8.75, 2.0, 1.55, 0, true);
  for (let s = 9.1; s < 9.85; s += 0.05) { const [x, y, z] = contact(s, 1.0, 1.75, 0); sparks(s, x, y, z, 6, { v: 6, life: 0.5, dir: [0, 0.8, 0.3] }); }
  clang(9.1, 1.0, 1.75, 0, true); crack(9.2, 0.3, 0.1, 2.2, 0xff4a30); crack(9.2, 1.7, -0.1, 2.2, 0x9a5cff); dust(9.2, 1.0, 0, 16, 2); sfx(9.4, 'heart'); sfx(9.575, 'heart');
  clang(9.82, 1.0, 1.75, 0, true);
  burst(FX, 9.95, -0.9, 1.0, 0, 50, { c: 0xff2a3a, c2: 0xffffff, v: 3, life: 0.5, size: 0.25, r: 0.6 }); burst(SMK, 9.95, -0.9, 1.0, 0, 12, { c: 0x9a8a8a, v: 1.5, life: 0.8, size: 1, a: 0.4, grow: 1.4, g: -0.5 }); sfx(9.95, 'blink');
  burst(FX, 10.14, 4.4, 1.0, 0.15, 40, { c: 0xff2a3a, c2: 0xffffff, v: 4, life: 0.4, size: 0.22 }); sfx(10.14, 'whoosh');
  clang(10.2, 3.2, 1.5, 0.05, false); burst(FX, 10.2, 2.9, 1.0, 0, 70, { c: 0x9a4cff, c2: 0xffffff, v: 5, life: 0.6, size: 0.25, r: 0.8 }); sfx(10.2, 'blink');
  burst(FX, 10.39, 2.7, 7.4, 0.1, 40, { c: 0x9a4cff, c2: 0xffffff, v: 4, life: 0.4, size: 0.22 }); dust(10.5, 4.1, 0.15, 12);
  hit(10.75, 4.0, 3.3, 0.1, true); hit(11.0, 4.15, 5.7, 0, false); hit(11.25, 4.25, 6.4, 0, false); hit(11.5, 4.4, 6.6, 0, false); sfx(11.6, 'whoosh'); hit(11.9, 4.45, 6.7, 0, true);
  dust(12.6, 11.5, 0, 22, 1.2); dust(12.6, -3.5, 0, 22, 1.2); crack(12.6, 11.5, 0, 3, 0xff4a30); crack(12.6, -3.5, 0, 3, 0x9a5cff); shake(12.6, 0.3, 0.4); sfx(12.6, 'land');
  const orbs = []; const orb = (s0, s1, x0, x1, y, c, size) => { const o = [add(spr(c, size, 0)), add(spr(0xffffff, size * 0.45, 0))]; orbs.push([o, M(s0), M(s1), x0, x1, y]);
    for (let s = s0; s < s1; s += 0.02) burst(FX, s, lerp(x0, x1, (s - s0) / (s1 - s0)), y, 0, 4, { c, c2: 0xffffff, v: 1.2, life: 0.45, size: 0.4, g: -1, r: size * 0.25 }); };
  orb(12.78, 13.05, 10.8, CX, 1.3, 0xff2a3a, 1.8); orb(12.78, 13.05, -2.8, CX, 1.3, 0x9a4cff, 1.8); sfx(12.78, 'blast');
  hit(13.05, CX, 1.3, 0, true, 'boom'); burst(FX, 13.05, CX, 1.3, 0, 120, { c: 0xff2a3a, c2: 0x9a4cff, v: 9, life: 0.8, size: 0.3, g: 4 }); burst(SMK, 13.05, CX, 1.2, 0, 26, { c: 0x8a6a60, c2: 0xa8887a, v: 5, life: 2.2, size: 2.2, a: 0.6, grow: 1.5, g: -0.8, drag: 2 });
  ring(13.05, CX, 0.1, 0, 0xffb090, 12, 0.8, 'g'); crack(13.05, CX, 0, 6, 0xff5a40); flash(13.05, CX, 2, 0, 0xffc0d0, 40, 0.6);
  hit(13.75, CX, FY, 0, true); ring(13.75, CX, 0.1, 0, 0xffffff, 10, 0.6, 'g'); dust(13.75, CX, 0, 24, 2); sfx(13.765, 'heart'); sfx(13.906, 'heart');
  burst(FX, 14.05, CX, FY, 0, 60, { c: 0xffffff, c2: 0xff8a60, v: 10, life: 0.5, size: 0.15 }); shake(14.05, 0.4, 0.5); dust(14.8, 20, 0, 18); dust(14.8, -12, 0, 18); sfx(14.8, 'land');
  for (const [s0, s1, F] of [[5.05, 5.8, A], [5.05, 5.8, B], [13.3, 13.75, A], [13.3, 13.75, B]]) for (let s = s0; s < s1; s += 0.08) { const o = trackAt(F.T, s, {}); dust(s, o.x, o.z, 2, 0.3); }
  sfx(5.05, 'dash'); sfx(13.3, 'dash');
  { RAWT = 1; const I = (u) => INS + u, mid = (u, y) => { const p = trackAt(TA, I(u), {}), q = trackAt(TB, I(u), {}); return [(p.x + q.x) / 2, y]; };
    const H = (u, y, big, kind) => { const [x] = mid(u, y); hit(I(u), x, y, 0, big, kind); }, C = (u, y, big) => { const [x] = mid(u, y); clang(I(u), x, y, 0, big); };
    dust(I(0.12), 5.0, 0, 8); dust(I(0.12), 3.0, 0, 8); sfx(I(0.1), 'whoosh'); sfx(I(0.2), 'whoosh');
    H(0.25, 1.55, false, 'punch'); sfx(I(0.34), 'whoosh'); H(0.4, 1.45, false, 'punch'); H(0.55, 1.1, true, 'impact');
    for (let u = 0.56; u < 0.72; u += 0.04) dust(I(u), trackAt(TB, I(u), {}).x, 0, 3, 0.3);
    for (let u = 0.66; u < 0.86; u += 0.04) { const p = trackAt(TA, I(u), {}); dust(I(u), p.x, 0, 2, 0.3); burst(FX, I(u), p.x, 1.0, 0, 6, { c: 0xff3a20, c2: 0xffb050, v: 1.5, life: 0.35, size: 0.35, g: -2, r: 0.5 }); }
    sfx(I(0.66), 'dash'); sfx(I(0.84), 'draw'); C(0.94, 2.0, true); C(1.07, 1.6, false); sfx(I(1.24), 'whoosh'); H(1.38, 1.6, true, 'impact');
    dust(I(1.75), 5.3, 0, 14, 1); crack(I(1.75), 5.3, 0, 2, 0xff4a30); sfx(I(1.75), 'land');
    for (const [u, x] of [[1.78, 2.7], [1.92, 6.3], [2.495, 7.0], [2.62, 2.4]]) { burst(FX, I(u), x, 1.0, 0, 50, { c: 0x9a4cff, c2: 0xffffff, v: 4, life: 0.45, size: 0.22, r: 0.7 }); sfx(I(u), 'blink'); }
    C(2.0, 1.8, true); C(2.18, 1.5, false); C(2.3, 1.9, false); H(2.4, 1.5, true, 'impact'); sfx(I(2.35), 'whoosh');
    for (let u = 2.62; u < 2.88; u += 0.03) { const p = trackAt(TA, I(u), {}), q = trackAt(TB, I(u), {});
      burst(FX, I(u), p.x, 1.1, 0, 5, { c: 0xff3a20, c2: 0xffb050, v: 1.5, life: 0.35, size: 0.4, g: -2, r: 0.5 }); burst(FX, I(u), q.x, 1.1, 0, 5, { c: 0x9a4cff, c2: 0xd8c0ff, v: 2.5, life: 0.25, size: 0.3, r: 0.5 }); }
    sfx(I(2.62), 'dash'); H(2.88, FY, true); ring(I(2.88), CX, 0.1, 0, 0xffffff, 10, 0.6, 'g'); dust(I(2.88), CX, 0, 24, 2); crack(I(2.88), CX, 0, 4, 0xff5a2a); shake(I(2.88), 0.6, 0.6);
    for (let s = I(2.9); s < I(3.0); s += 0.03) burst(FX, s, CX, FY, 0, 3, { c: 0xffffff, c2: 0xffb050, v: 5, life: 0.3, g: 10, size: 0.07 });
    const vo = (u, n, g, p, rt) => sfx(I(u), 'v', { n, g, p, rt });
    vo(0.2, 'b_grunt2', 0.55, -0.15); vo(0.37, 'a_grunt2', 0.55, 0.15); vo(0.54, 'b_pain', 0.6, -0.15); vo(0.7, 'a_shout', 0.55, 0.1); vo(0.92, 'b_grunt1', 0.5, -0.15, 1.05); vo(1.24, 'a_grunt2', 0.5, 0.1, 0.95);
    vo(1.31, 'b_shout', 0.6, -0.1); vo(1.39, 'a_pain', 0.6, 0.15); vo(1.97, 'a_grunt1', 0.5, -0.1); vo(2.27, 'b_grunt2', 0.5, 0.15, 1.05); vo(2.36, 'a_grunt2', 0.5, -0.1, 1.08); vo(2.42, 'b_pain', 0.6, 0.15, 0.95);
    RAWT = 0; }
  { const vo = (s, n, g, p, rt) => sfx(s, 'v', { n, g, p, rt }); // the two voices: Crimson (fire) and Violet (lightning)
    vo(5.1, 'a_shout', 0.5, 0.2); vo(5.22, 'b_shout', 0.5, -0.2); vo(5.78, 'a_grunt2', 0.55); vo(6.22, 'b_grunt2', 0.5, 0.1); vo(6.9, 'a_grunt1', 0.5, -0.1); vo(7.15, 'b_pain', 0.55, 0.1);
    vo(7.92, 'a_grunt2', 0.55, -0.1, 0.92); vo(8.42, 'b_grunt1', 0.45, 0.1); vo(8.72, 'a_grunt1', 0.5, -0.1, 1.05); vo(9.3, 'b_grunt1', 0.45, 0.15, 0.85);
    vo(10.18, 'b_grunt2', 0.5); vo(12.0, 'b_pain', 0.55, -0.2); vo(12.03, 'a_pain', 0.55, 0.2); vo(12.32, 'a_call', 0.75, 0.15);
    vo(15.15, 'a_cry', 0.7, 0.25); vo(19.85, 'b_call', 0.8, -0.15); vo(21.45, 'a_cry', 0.75, 0.2, 0.94); }
  // ---- transformations ----
  const AX = 20, BX = -12, LXA = 36, LXB = -17, LZ = 2.5; // LX*: where the two land after the final clash
  for (let s = 15.0; s < 21.4; s += 0.05) { const k = cl((s - 15) / 1.5); burst(FX, s, AX, 0.5, 0, 4 * k, { c: 0xffe08a, c2: 0xff5a14, v: 1.6, up: 3.2, life: 1.3, size: 0.09, g: -1.2, drag: 0.8, r: 1.6, dir: [0, 1, 0], sp: 0.6 });
    if (((s * 20) | 0) % 3 === 0) burst(SMK, s, AX, 2.6, -0.3, 1 * k, { c: 0x241614, c2: 0x3a2420, v: 0.8, up: 1.6, life: 2.4, size: 1.0, a: 0.42, grow: 2.2, g: -0.6, drag: 0.6, r: 0.8, dir: [0, 1, 0], sp: 0.3 }); }
  for (let s = 17.4; s < 21.4; s += 0.06) burst(FX, s, BX, 0.4, 0, 5 * cl((s - 17.4) / 1.2), { c: 0x9a4cff, c2: 0xd8c0ff, v: 2, up: 3, life: 0.9, size: 0.45, g: -2, r: 1.4, dir: [0, 1, 0], sp: 0.4 });
  for (let s = 15.2; s < 21.4; s += 0.06) { const k = cl((s - 15.2) / 1.5); burst(FX, s, AX + 13, 3, -5, 6 * k, { c: 0xffd27a, c2: 0xff4a10, v: 3, up: 7, life: 2.2, size: 0.32, g: -1.2, drag: 0.5, r: 16, dir: [0, 1, 0], sp: 0.6 });
  }
  for (let s = 18.1; s < 21.4; s += 0.09) burst(FX, s, BX, 2, 0, 4 * cl((s - 18.1) / 1.5), { c: 0x8a40ff, c2: 0xd8b0ff, v: 3, up: 6, life: 1.6, size: 1.6, g: -1, r: 10, dir: [0, 1, 0], sp: 0.5 });
  ring(15.15, AX, 0.15, 0, 0xff3040, 14, 0.9, 'g'); crack(15.15, AX, 0, 7, 0xff3a30); shake(15.15, 0.35, 1.2); sfx(15.15, 'surge', { el: 'fire' }); flash(15.15, AX, 2, 0, 0xff3040, 30, 1);
  ring(17.5, BX, 0.15, 0, 0xa060ff, 14, 0.9, 'g'); crack(17.5, BX, 0, 7, 0x9a5cff); shake(17.5, 0.35, 1.2); sfx(17.5, 'surge', { el: 'crackle' }); flash(17.5, BX, 2, 0, 0xa060ff, 30, 1);
  shake(16.95, 1.0, 1.4); sfx(16.9, 'roar'); for (const s of [18.1, 18.7, 19.3]) { shake(s, 0.5, 0.6); sfx(s, 'form'); ring(s, BX, 0.2, 0, 0xc090ff, 18, 0.8, 'g'); }
  shake(20.2, 0.25, 1.2); sfx(20.2, 'rumble');
  // ---- v1.120.21b fire: the battlefield still burns (ground fires behind the action), Crimson's flame cloak, the Nine-Tails' blaze ----
  const GF = [[-6, -9.5, 1], [9, -12, 1.35], [17, -8, 0.85], [-15, -15, 1.45], [27, -14, 1.25], [2, -24, 1.9], [-26, -22, 1.6], [38, -22, 1.6], [-2.5, -7.5, 0.6], [45, -10, 1.1]].slice(0, LOW ? 5 : 10);
  const onField = (s) => (s < S_WHITE + 0.6 ? 1 : 0);
  GF.forEach(([x, z, k], i) => { const y = gY(x, z) - 0.05, sd = i * 3.7;
    flame(x, y, z, 1.7 * k, 2.6 * k, sd, onField, 1); flame(x + 0.35 * k, y, z + 0.1, 1.15 * k, 2.0 * k, sd + 1.9, s2 => onField(s2) * 0.9, 1.25); flame(x - 0.2 * k, y, z - 0.1, 2.6 * k, 1.4 * k, sd + 5.3, s2 => onField(s2) * 0.85, 0.8);
    for (let s = (i % 4) * 0.03; s < S_WHITE; s += 0.11) burst(FX, s, x, y + 0.6 * k, z, 1.2, { c: 0xffe08a, c2: 0xff5010, v: 0.9, up: 1.8 * k, life: 1.6, size: 0.07 * Math.sqrt(k), g: -0.8, drag: 0.7, r: 0.9 * k, dir: [0, 1, 0], sp: 0.8 });
    for (let s = (i % 3) * 0.08; s < S_WHITE; s += 0.24) burst(SMK, s, x, y + 2.0 * k, z - 0.2, 1, { c: 0x1e1416, c2: 0x34221e, v: 0.5, up: 1.2 * k, life: 3.2, size: 1.0 * k, a: 0.45, grow: 2.6, g: -0.4, drag: 0.5, r: 0.5 * k, dir: [0.25, 1, 0], sp: 0.3 }); });
  const cloak = (m) => (s) => pw(s, 15) * m; // Crimson's flame cloak (from his surge at 15.15 until the white-out)
  flame(0, 0, 0, 2.5, 4.0, 1.3, cloak(1), 1.2, A, 0.32); flame(-0.3, 0, 0, 1.7, 3.2, 4.1, cloak(0.9), 1.5, A, 0.26); flame(0.25, 0, 0, 3.4, 2.3, 7.7, cloak(0.8), 0.9, A, 0.45);
  const blaze = (m) => (s) => (s > 15.2 && s < S_GONE ? sm((s - 15.2) / 1.4) * (1 - sm((s - S_HIT) / 0.55)) * m : 0); const BZx = AX + 13, BZy = gY(AX + 13, -5) - 0.5;
  flame(BZx, BZy, -5, 24, 32, 2.2, blaze(0.9), 0.55, null, 3); flame(BZx - 6, BZy, -5, 15, 24, 6.6, blaze(0.8), 0.7, null, 2); flame(BZx + 6.5, BZy, -5, 15, 22, 9.1, blaze(0.8), 0.65, null, 2); flame(BZx, BZy, -5, 30, 9, 3.3, blaze(0.75), 0.9, null, -1.5);
  const fireL = add(new T.PointLight(0xff7a2a, 0, 14, 1.6));
  // ---- final clash ----
  const CY = 9.5; const mouth = new T.Vector3(31, 20, -2), blade = new T.Vector3(BX + 6, 20, 0);
  for (let s = 21.4; s < 22.5; s += 0.03) { const a = R() * TAU, rr = 6 + R() * 6; FX.emit(s, 0.5, mouth.x + Math.cos(a) * rr, mouth.y + Math.sin(a) * rr, mouth.z + (R() - 0.5) * 8, -Math.cos(a) * rr * 2, -Math.sin(a) * rr * 2, 0, 0, 0, cA.set(R() < 0.5 ? 0xff3040 : 0xffb060), 0.7, 1, -0.5); }
  sfx(21.4, 'charge'); sfx(22.3, 'whoosh'); sfx(22.45, 'beam'); sfx(22.47, 'surge', { el: 'crackle' });
  // v1.120.24e: the beams meet head-on at (CX, HB0): a beam struggle at the junction, then the impact
  for (let s = 22.62; s < S_HIT; s += 0.025) { burst(FX, s, CX, HB0, -1.5, 5, { c: 0xffffff, c2: 0xffb060, v: 14, life: 0.45, size: 0.35, g: 4, drag: 1.5, r: 0.8 }); burst(FX, s + 0.012, CX, HB0, -1.5, 4, { c: 0xe8d8ff, c2: 0x9a4cff, v: 14, life: 0.45, size: 0.35, g: 4, drag: 1.5, r: 0.8 }); }
  for (const s of [22.66, 22.74, 22.82]) { flash(s, CX, HB0, 0, 0xffe0c0, 60, 0.25); shake(s, 0.5, 0.3); }
  ring(S_HIT, CX, HB0, -1.5, 0xffffff, 46, 1.4, 'x'); ring(S_HIT + 0.08, CX, HB0, -1.5, 0xffd0a0, 64, 1.7, 'x'); for (const [k, del] of [[60, 0.1], [90, 0.3], [120, 0.6]]) ring(S_HIT + del, CX, 0.4, 0, 0xffd0c0, k, 1.6, 'g');
  burst(FX, S_HIT, CX, HB0, -1.5, 320, { c: 0xffffff, c2: 0xff3a50, v: 34, life: 1.6, size: 0.8, g: 3, drag: 1.1 }); burst(FX, S_HIT, CX, HB0, -1.5, 240, { c: 0xa060ff, c2: 0xffffff, v: 30, life: 1.6, size: 0.8, g: 3, drag: 1.1 });
  burst(FX, S_HIT + 0.02, CX, HB0, -1.5, 160, { c: 0xffe08a, c2: 0xff5010, v: 22, life: 1.2, size: 0.18, g: 9, drag: 0.4 }); // sparks
  burst(SMK, S_HIT + 0.05, CX, 1, 0, 60, { c: 0x5a3a36, c2: 0x8a6050, v: 26, life: 3, size: 6, a: 0.7, grow: 2, g: -1, drag: 1.2, flat: true, dir: [0, 0.15, 0], sp: 1 });
  crack(S_HIT + 0.05, CX, 0, 30, 0xff6a40); shake(S_HIT, 2.4, 2.0); flash(S_HIT, CX, HB0, 0, 0xffffff, 320, 1.4); sfx(S_HIT, 'mega');
  // the blast knocks both out of their forms: the Nine-Tails burns away into embers, the Susanoo shatters into violet shards
  for (let s = S_HIT + 0.04; s < S_GONE; s += 0.04) { const k = (s - S_HIT) / (S_GONE - S_HIT);
    burst(FX, s, AX + 13, 4 + R() * 22, -5, 10 * (1 - k * 0.5), { c: 0xffd27a, c2: 0xff3a10, v: 5, up: 4, life: 1.3, size: 0.5, g: -1, drag: 0.6, r: 14 });
    burst(FX, s, BX, 3 + R() * 20, 0, 9 * (1 - k * 0.5), { c: 0xe0ccff, c2: 0x8a40ff, v: 7, up: 1, life: 1.2, size: 0.6, g: 5, drag: 0.5, r: 9 }); }
  ring(S_HIT + 0.05, AX + 13, 12, -5, 0xff6a30, 26, 0.9, 'x'); ring(S_HIT + 0.05, BX, 12, 0, 0xc090ff, 24, 0.9, 'x'); sfx(S_HIT + 0.08, 'blast'); sfx(S_HIT + 0.12, 'form');
  sfx(25.4, 'rumble'); sfx(26.2, 'rumble'); sfx(23.0, 'v', { n: 'a_pain', g: 0.6, p: 0.3 }); sfx(23.06, 'v', { n: 'b_pain', g: 0.6, p: -0.3 }); sfx(23.25, 'rumble');
  // both fall on their backs and crash into the ground (Crimson first, then Violet): dust, a small crater, a shake
  for (const [s, x, c] of [[S_CRASH, LXA, 0xff6a40], [S_CRASH_B, LXB, 0x9a5cff]]) { const y = gY(x, LZ);
    burst(SMK, s, x - 0.6, y + 0.3, LZ, 16, { c: 0x8a7464, c2: 0xb09884, v: 7, life: 1.8, size: 1.1, a: 0.42, grow: 2.2, g: -0.4, drag: 1.8, flat: true, dir: [0, 0.3, 0], sp: 1 });
    burst(SMK, s + 0.05, x - 0.6, y + 0.8, LZ - 1.2, 5, { c: 0x8a7464, c2: 0xa88e7c, v: 2.5, up: 2.4, life: 1.8, size: 1.0, a: 0.35, grow: 2.0, g: -0.3, drag: 1, r: 1.2 });
    burst(FX, s, x - 0.6, y + 0.3, LZ, 30, { c: 0xffe08a, c2: c, v: 6, up: 3, life: 0.8, size: 0.09, g: 9, drag: 0.6, r: 1.2 });
    ring(s, x - 0.6, y + 0.12, LZ, 0xd8b8a0, 6, 0.7, 'g'); crack(s, x - 0.6, LZ, 4.5, c); shake(s, 0.8, 0.55); sfx(s, 'land'); sfx(s, 'impact'); }
  sfx(S_CRASH + 0.05, 'v', { n: 'a_grunt1', g: 0.5, p: 0.2, rt: 0.9 }); sfx(S_CRASH_B + 0.05, 'v', { n: 'b_grunt1', g: 0.45, p: -0.2, rt: 0.9 });
  FX.sort(); SMK.sort(); SPR.sort((p, q) => p[0] - q[0]);
  // floating pebbles (lifted by the energy) and flying debris (the final clash)
  const pebN = LOW ? 40 : 90, pebs = add(new T.InstancedMesh(rockG, rockM, pebN)); pebs.castShadow = HI; const PEB = [];
  { const Rp = rng(21); for (let i = 0; i < pebN; i++) { const side = i % 3; const x0 = side === 0 ? (Rp() - 0.5) * 34 + 2 : side === 1 ? AX + (Rp() - 0.5) * 16 : BX + (Rp() - 0.5) * 16; const z0 = (Rp() - 0.75) * 12; /* -9..3: never drifts across the lens */ PEB.push([x0, z0, 0.06 + Rp() ** 2 * 0.3, 0.6 + Rp() * 4.5, Rp() * TAU, Rp() * 2 + 0.5, side]); pebs.setColorAt(i, C3.set(Rp() < 0.5 ? 0x5a4640 : 0x6e564a)); } }
  const debN = LOW ? 50 : 120, debs = add(new T.InstancedMesh(rockG, rockM, debN)); const DEB = [];
  { const Rd = rng(31); for (let i = 0; i < debN; i++) { const a = Rd() * TAU, v = 14 + Rd() * 30; DEB.push([CX + Math.cos(a) * (2 + Rd() * 10), Math.sin(a) * (2 + Rd() * 10), Math.cos(a) * v, 8 + Rd() * 22, Math.sin(a) * v, 0.3 + Rd() ** 2 * 1.6, Rd() * 5]); debs.setColorAt(i, C3.set(0x4a3a36)); } }
  // ---- the giants: the game's own lazy models (the clash still plays if a chunk can't load) ----
  let BEAST = null, GUARD = null; const bAura = [add(spr(0xff2030, 34, 0)), add(spr(0xff6040, 20, 0))], gAura = [add(spr(0x9040ff, 36, 0))];
  const ready = Promise.all([d.loadBx().then(m => { const b = m.buildBx('ninetails', { low: LOW, scale: 1 }); b.baseScale = 26 / b.H; b.root.scale.setScalar(b.baseScale); b.root.position.set(AX + 13, gY(AX + 13, -5), -5); b.root.rotation.y = -PI / 2 + 0.3; b.root.visible = false; add(b.root); BEAST = b; }).catch(() => {}),
    d.loadSux().then(m => { const gd = m.build(scene, { id: 'violet', name: 'Violet', core: '#8a3cff', rim: '#dcc2ff' }, () => null, LOW); gd.root.visible = false; GUARD = gd; }).catch(() => {})]);
  const cylG = keep(new T.CylinderGeometry(1, 1, 1, 16, 1, true)); cylG.translate(0, 0.5, 0); cylG.rotateX(PI / 2);
  const beam = add(new T.Mesh(cylG, keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: ADD, fog: false, side: T.DoubleSide, uniforms: { uT: { value: 0 }, opacity: { value: 0 } }, vertexShader: FIRE_VS,
    fragmentShader: 'uniform float uT,opacity;varying vec2 vU;' + NOISE + 'void main(){float f=fb(vec2(vU.x*9.,vU.y*16.-uT*14.))*.75+fb(vec2(vU.x*21.,vU.y*40.-uT*26.))*.45-.18;f=clamp(f,0.,1.);vec3 c=mix(vec3(.6,.04,.02),vec3(1.,.36,.05),smoothstep(.2,.5,f));c=mix(c,vec3(1.,.85,.5),smoothstep(.55,.85,f));gl_FragColor=vec4(c*opacity*(.35+f),opacity*f);}' })))), beamCore = add(new T.Mesh(cylG, glowB(0xffffff))); const mOrb = [add(spr(0xff2a3a, 1, 0)), add(spr(0xffffff, 1, 0))];
  // v1.120.24e: the Susanoo's answer, a lightning beam (same tube, a violet crackling shader) and the white-hot knot where the two beams meet
  const vbeam = add(new T.Mesh(cylG, keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: ADD, fog: false, side: T.DoubleSide, uniforms: { uT: { value: 0 }, opacity: { value: 0 } }, vertexShader: FIRE_VS,
    fragmentShader: 'uniform float uT,opacity;varying vec2 vU;' + NOISE + 'void main(){float f=fb(vec2(vU.x*11.,vU.y*22.-uT*30.))*.8+fb(vec2(vU.x*27.,vU.y*55.-uT*44.))*.5-.2;f=clamp(f,0.,1.);float a=smoothstep(.9,1.,sin(vU.y*80.+uT*70.+fb(vec2(vU.x*5.,uT*9.))*9.));vec3 c=mix(vec3(.25,.04,.6),vec3(.62,.32,1.),smoothstep(.2,.5,f));c=mix(c,vec3(.93,.87,1.),clamp(smoothstep(.55,.85,f)+a*.6,0.,1.));gl_FragColor=vec4(c*opacity*(.35+f+a),opacity*max(f,a*.8));}' })))), vcore = add(new T.Mesh(cylG, glowB(0xf0e6ff)));
  const vOrb = [add(spr(0x9a4cff, 1, 0)), add(spr(0xffffff, 1, 0))], jOrb = [add(spr(0xffd8f0, 1, 0)), add(spr(0xffffff, 1, 0))]; let HBl = HB0;
  const cres = add(new T.Mesh(keep(new T.RingGeometry(5, 8, 40, 1, -1.1, 2.2)), glowB(0xc8a0ff)));
  const sphG = keep(new T.SphereGeometry(1, 24, 16)); const core = [0xffffff, 0xff2a4a, 0x8a40ff].map(c => add(new T.Mesh(sphG, glowB(c))));
  // ambient dust motes
  const DM = LOW ? 120 : 280; const dmG = keep(new T.BufferGeometry()); const dmP = new Float32Array(DM * 3), dmB = []; { const Rm = rng(9); for (let i = 0; i < DM; i++) dmB.push([Rm() * 90 - 41, Rm() * 8, Rm() * 50 - 30, Rm() * TAU]); }
  dmG.setAttribute('position', new T.BufferAttribute(dmP, 3)); add(new T.Points(dmG, keep(new T.PointsMaterial({ map: dot, color: 0xffc090, size: 0.22, transparent: true, opacity: 0.55, depthWrite: false, blending: ADD })))).frustumCulled = false;
  // ---- overlay drawn in the same canvas (letterbox, vignette, flashes, title), so a frame capture is the real thing ----
  const ov = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const quad = (c, o, ex) => { const m = new T.Mesh(keep(new T.PlaneGeometry(2, 2)), keep(new T.MeshBasicMaterial(Object.assign({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false }, ex || {})))); ov.add(m); return m; };
  const vig = (() => { const [c, g] = canvas(256, 256); const gr = g.createRadialGradient(128, 128, 70, 128, 128, 182); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.8)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return ctex(c); })();
  const qVig = quad(0xffffff, 0.75, { map: vig }), barT = quad(0, 1), barB = quad(0, 1), qBlack = quad(0, 0), qWhite = quad(0xffffff, 0);
  const F0 = 'Georgia,"Times New Roman","DejaVu Serif",serif';
  const title = (() => { const W = 2048, H = 400, [cm, g] = canvas(W, H); const TXT = 'SHINOBI LEGACY', sp = 24; let fs = 250;
    const wOf = () => { let w = 0; for (const ch of TXT) w += g.measureText(ch).width + sp; return w - sp; }; g.font = `900 ${fs}px ${F0}`; while (wOf() > W - 140) { fs -= 6; g.font = `900 ${fs}px ${F0}`; }
    const draw = (gg, fn) => { gg.font = `900 ${fs}px ${F0}`; gg.textBaseline = 'middle'; let x = (W - wOf()) / 2; for (const ch of TXT) { fn(gg, ch, x, H / 2 + 8); x += g.measureText(ch).width + sp; } };
    draw(g, (gg, ch, x, y) => { gg.fillStyle = '#030204'; gg.fillText(ch, x + 3, y + 7); });
    const gr = g.createLinearGradient(0, H / 2 - fs * 0.42, 0, H / 2 + fs * 0.42); gr.addColorStop(0, '#e2dfe6'); gr.addColorStop(0.2, '#7a7682'); gr.addColorStop(0.47, '#2a2830'); gr.addColorStop(0.53, '#111015'); gr.addColorStop(0.8, '#423e48'); gr.addColorStop(1, '#9a95a2');
    draw(g, (gg, ch, x, y) => { gg.fillStyle = gr; gg.fillText(ch, x, y); gg.lineWidth = 2.5; gg.strokeStyle = 'rgba(255,236,236,.32)'; gg.strokeText(ch, x, y - 1); });
    const [cv2, v] = canvas(W, H); const Rv = rng(77); v.strokeStyle = '#ff2232'; v.lineCap = 'round'; v.shadowColor = '#ff1020'; v.shadowBlur = 10;
    for (let i = 0; i < 130; i++) { let x = Rv() * W, y = Rv() * H, a = Rv() * TAU; v.lineWidth = 1.5 + Rv() * 3; v.beginPath(); v.moveTo(x, y); for (let k = 0; k < 6; k++) { a += (Rv() - 0.5) * 1.6; x += Math.cos(a) * 18; y += Math.sin(a) * 12; v.lineTo(x, y); } v.stroke(); }
    v.globalCompositeOperation = 'destination-in'; v.shadowBlur = 0; draw(v, (gg, ch, x, y) => { gg.fillStyle = '#fff'; gg.fillText(ch, x, y); });
    v.globalCompositeOperation = 'destination-over'; v.shadowBlur = 44; draw(v, (gg, ch, x, y) => { gg.strokeStyle = 'rgba(255,30,40,.6)'; gg.lineWidth = 6; gg.strokeText(ch, x, y); });
    const mat = keep(new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { tM: { value: ctex(cm, 1) }, tV: { value: ctex(cv2, 1) }, uT: { value: 0 }, uOp: { value: 0 }, uRev: { value: 0 } },
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform sampler2D tM,tV;uniform float uT,uOp,uRev;varying vec2 vU;void main(){vec4 m=texture2D(tM,vU);vec4 v=texture2D(tV,vU);float fl=pow(.5+.5*sin(vU.x*26.-uT*4.2+vU.y*5.),5.);float pu=.65+.35*sin(uT*2.1);float rv=1.-smoothstep(uRev-.15,uRev,vU.x*.8+.1);float sh=smoothstep(.05,0.,abs(vU.x-mod(uT*.3,1.8)+.35-vU.y*.25))*m.a;vec3 c=m.rgb*m.a+v.rgb*v.a*(.35+1.9*fl)*pu+vec3(1.,.93,.9)*sh*.5;float a=max(m.a,v.a*.9);gl_FragColor=vec4(c/max(a,.001),a*uOp*rv);}' }));
    const m = new T.Mesh(keep(new T.PlaneGeometry(1, 1)), mat); ov.add(m);
    const [ct, gt] = canvas(1600, 120); gt.font = `600 54px ${F0}`; gt.textAlign = 'center'; gt.textBaseline = 'middle'; gt.fillStyle = '#ece0e0'; gt.shadowColor = 'rgba(255,40,50,.75)'; gt.shadowBlur = 18;
    gt.fillText('YOUR LEGACY BEGINS HERE.'.split('').join(String.fromCharCode(8202, 8202)), 800, 62);
    const tag = new T.Mesh(keep(new T.PlaneGeometry(1, 1)), keep(new T.MeshBasicMaterial({ map: ctex(ct, 1), transparent: true, opacity: 0, depthTest: false, depthWrite: false }))); ov.add(tag);
    return { m, tag, mat, ar: W / H, tar: 1600 / 120 }; })();
  const TE = 110, teG = keep(new T.BufferGeometry()), teP = new Float32Array(TE * 3), teB = []; teG.setAttribute('position', new T.BufferAttribute(teP, 3)); { const Rt = rng(41); for (let i = 0; i < TE; i++) teB.push([Rt() * 2 - 1, Rt(), Rt() * 0.12 + 0.04, Rt() * TAU]); }
  const tem = keep(new T.PointsMaterial({ map: dot, color: 0xff4038, size: 7, sizeAttenuation: false, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: ADD })); const tePts = new T.Points(teG, tem); tePts.frustumCulled = false; ov.add(tePts);
  // ---- per frame ----
  const tmp = new T.Vector3(), CRY = new T.Vector3();
  // v1.120.24e: Crimson leaps onto the Nine-Tails' head for the last clash (Violet already rides in the Susanoo's crystal); after the impact both are
  // thrown out of their forms and fall on their backs to the ground (P0* = where each was at the impact, LX*/LZ = where each lands)
  const CROWN = new T.Vector3(), P0A = new T.Vector3(), P0B = new T.Vector3(), FS = new T.Vector3(), VS = new T.Vector3();
  function fadeM(root, k) { root.traverse(o => { const m = o.material; if (!m || Array.isArray(m)) return; if (!o.userData.fm) { if (k >= 1) return; o.material = keep(m.clone()); o.material.transparent = true; o.userData.fm = 1; o.userData.o0 = m.opacity ?? 1; }
    o.material.opacity = o.userData.o0 * k; o.material.depthWrite = k > 0.95; }); }
  function fallF(F, s, P0, LX, sC, dir) { const TF = sC - S_HIT, tau = s - S_HIT, k = cl(tau / TF), x = lerp(P0.x, LX, eo(k)), z = lerp(P0.z, LZ, sm(k)), yG = gY(x, z) + 0.26;
    const v0 = 3.5, g = 2 * (P0.y + v0 * TF - yG) / (TF * TF), aft = tau - TF;
    const y = tau < TF ? Math.max(yG, P0.y + v0 * tau - 0.5 * g * tau * tau) : yG + (aft < 0.32 ? 0.42 * Math.sin(PI * aft / 0.32) : 0);
    F.pos.set(x, y, z); const rt = F.m.root; rt.position.copy(F.pos); rt.rotation.x = -PI / 2 * sm(tau / 0.55) + (tau < TF ? Math.sin(tau * 6) * 0.14 * (1 - k) : 0); rt.rotation.z = tau < TF ? Math.sin(tau * 4.3) * 0.12 * dir : 0; F.sw.visible = false; }
  function lift(s) {
    if (s < S_HIT) { A.m.root.rotation.z = B.m.root.rotation.z = 0;
      if (BEAST && s >= 20.45) { const k = sm((s - 20.45) / 0.7); A.pos.lerpVectors(A.pos, CROWN, k); A.pos.y += Math.sin(PI * k) * 3.5; A.m.root.position.copy(A.pos); }
      P0A.copy(A.pos); if (s < 18.7 || !GUARD) P0B.copy(B.pos); return; }
    fallF(A, s, P0A, LXA, S_CRASH, 1); fallF(B, s, P0B, LXB, S_CRASH_B, -1); }
  function setF(F, s) { const o = trackAt(F.T, s, F.o); F.pos.set(o.x, gY(o.x, o.z) + o.h, o.z); const rt = F.m.root; rt.position.copy(F.pos);
    rt.rotation.y = faceAt(F.F, s) * PI / 2; rt.rotation.x = o.f * TAU; rt.visible = !hidden(F.V, s);
    poseAt(F.PK, s, F.P); D.applyPose(F.m, F.P, F.sh0, 1); F.sw.visible = SWD.some(([a, b]) => s >= a && s < b); }
  function ghost(F, s) { let gs = -1, op = 0; for (const [a] of F.V) if (s >= a && s < a + 0.45) { gs = a - 0.001; op = 0.6 * (1 - (s - a) / 0.45); }
    if (gs < 0 && !hidden(F.V, s)) { const p0 = trackAt(F.T, s - 0.07, {}), p1 = F.o; const v = Math.hypot(p1.x - p0.x, p1.h - p0.h) / 0.07; if (v > 7) { gs = s - 0.07; op = Math.min(0.32, (v - 7) * 0.03); } }
    const g = F.gh; g.root.visible = op > 0.01; if (!g.root.visible) return; const o = trackAt(F.T, gs, {}); g.root.position.set(o.x, gY(o.x, o.z) + o.h, o.z); g.root.rotation.y = faceAt(F.F, gs) * PI / 2; g.root.rotation.x = o.f * TAU;
    poseAt(F.PK, gs, F.P); D.applyPose(g, F.P, F.gsh, 1); F.ghM.opacity = op; }
  const pw = (s, a) => (s > a && s < S_GONE ? (0.6 + 0.4 * sm((s - a) / 1.2)) * (1 - sm((s - S_HIT) / 0.45)) : 0); // v1.120.24e: the forms end with the impact
  const energy = (F, s) => Math.max(s < 5.2 ? sm(s / 4.5) * 0.7 : 0, s > 5.2 && s < 23 ? 0.22 : 0, pw(s, F === A ? 15 : 17.4));
  const eyeFl = (F, s) => Math.max((s > 9.3 && s < 9.85) || (s > 13.7 && s < 14.1) ? 1 : 0, F === A ? cl((s - 15) * 2) : cl((s - 17.4) * 2), s < 5 ? sm((s - 2.5) / 2) * 0.6 : 0);
  function camAt(s) { // [px,py,pz, lx,ly,lz, fov]
    const a = A.pos, b = B.pos, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; const sh = (t0, t1) => sm((s - t0) / (t1 - t0));
    if (s < 2.6) { const k = s / 2.6; return [lerp(3, 1.5, k), lerp(8, 4.6, k), lerp(36, 25, k), 0, 2.4, 0, 46]; }
    if (s < 3.8) { const k = sh(2.6, 3.8); return [a.x + lerp(3.2, 2.3, k), 1.35, lerp(2.2, 1.5, k), a.x, a.y + 1.45, 0, 38]; }
    if (s < 5.0) { const k = sh(3.8, 5.0); return [b.x - lerp(3.2, 2.3, k), 1.4, lerp(2.2, 1.5, k), b.x, b.y + 1.5, 0, 38]; }
    if (s < 5.8) { const k = sh(5.0, 5.8); return [0, lerp(0.5, 0.9, k), lerp(9, 6, k), 0, 1.2, 0, 44]; }
    if (s < 6.0) { const an = lerp(1.6, 1.25, sh(5.8, 6.0)); return [Math.cos(an) * 3.2, 1.25, Math.sin(an) * 3.2, 0, 1.45, 0, 42]; }
    if (s < 7.6) { const an = lerp(1.25, 3.4, sh(6.0, 7.6)); return [mx + Math.cos(an) * 4.6, 1.7, Math.sin(an) * 4.6, mx, 1.15, 0, 46]; }
    if (s < 7.95) return [mx - 0.5, 1.1, 5.2, mx, 1.3, 0, 48];
    if (s < 8.25) return [mx - 2, 3.4, 3.6, mx, 1.4, 0, 46];
    if (s < 8.55) return [mx + 2.6, 0.5, -3.1, mx, 1.6, 0, 46];
    if (s < 8.9) { const k = eo((s - 8.55) / 0.12); return [mx, 1.6, 3.4, lerp(a.x, mx, k), 1.5, 0, 44]; }
    if (s < 9.4) { const k = sh(8.9, 9.4); return [mx, lerp(1.6, 1.8, k), lerp(4.2, 2.3, k), mx, 1.75, 0, 36]; }
    const e1 = s >= 9.4 && s < 9.75, e2 = s >= 13.762 && s < 14.05;
    if (e1 || e2) { const half = e1 ? 9.575 : 13.906, fA = s < half, F = fA ? A : B, k = fA ? (s - (e1 ? 9.4 : 13.762)) / (half - (e1 ? 9.4 : 13.762)) : (s - half) / ((e1 ? 9.75 : 14.05) - half);
      F.m.root.updateMatrixWorld(true); F.m.parts.head.getWorldPosition(F.head); const dir = Math.sign(faceAt(F.F, s)) || 1; return [F.head.x + dir * lerp(0.62, 0.52, k), F.head.y + 0.08, F.head.z + lerp(0.8, 0.68, k), F.head.x + dir * 0.08, F.head.y + 0.06, F.head.z, lerp(24, 19, k)]; } /* 3/4 front: the rival, 1.4 away along x, stays out of the lens */
    if (s < 10.45) { const k = sh(9.75, 10.45); return [mx + lerp(-1, 1, k), 2.0, 7.4, mx, 1.4, 0, 44]; }
    if (s < 11.9) { const k = sh(10.45, 11.9), an = lerp(1.7, 0.9, k); return [mx + Math.cos(an) * 6.5, lerp(1.0, my + 0.4, k), Math.sin(an) * 6.5, mx, my + 1.0, 0, 46]; }
    if (s < 12.6) { const k = sh(11.9, 12.6); return [4, lerp(5, 3, k), lerp(11, 15, k), 4, lerp(5.5, 1.5, k), 0, 56]; }
    if (s < 13.0) { const k = sh(12.6, 13.0); return [b.x - 2.4, 1.6, 1.8, lerp(a.x, CX, k), 1.2, 0, 42]; }
    if (s < 13.3) return [CX, 1.8, 7.5, CX, 1.5, 0, 48];
    if (s < 13.762) { const k = sh(13.3, 13.762); return [CX, 0.6, lerp(6, 4.4, k), CX, 1.2, 0, 44]; }
    if (s < 14.8) { const k = sh(14.05, 14.8); return [CX, lerp(2, 4.5, k), lerp(8, 24, k), CX, lerp(1.5, 3, k), 0, 54]; }
    if (s < 15.45) return [a.x - 3, 1.0, 2.2, a.x, 1.3, 0, 42];
    if (s < 17.4) { const k = sh(15.45, 17.4); return [lerp(12, 10, k), 0.5, lerp(7, 9, k), lerp(24, 30, k), lerp(4, 15, k), -3, 52]; }
    if (s < 18.0) return [b.x + 3, 1.1, 2.3, b.x, 1.3, 0, 42];
    if (s < 20.2) { const k = sh(18.0, 20.2); return [lerp(-2, -3, k), 0.5, lerp(9, 13, k), BX, lerp(5, 15, k), -1, 54]; }
    if (s < 21.4) { const k = sh(20.2, 21.4); return [lerp(2, 7, k), lerp(1.4, 2.2, k), lerp(56, 52, k), 5, 13, 0, 56]; }
    if (s < 22.0) return [lerp(20, 19, sh(21.4, 22)), 6, 24, mouth.x, mouth.y, mouth.z, 46];
    if (s < 22.45) return [lerp(-1, -2, sh(22, 22.45)), 3, 26, BX, 17, 0, 52];
    // v1.120.24e: level with the beams so they read straight at each other, then the fall, each crash, and both lying there
    if (s < S_HIT) { const k = sh(22.45, S_HIT); return [CX, HBl - 3, lerp(56, 50, k), CX, HBl - 2, 0, 60]; }
    if (s < S_GONE) { const k = sh(S_HIT, S_GONE); return [CX, lerp(HBl - 3, 11, k), lerp(50, 62, k), CX, lerp(HBl - 2, 10, k), 0, 62]; }
    if (s < S_CRASH + 0.15) { const k = sh(S_GONE, S_CRASH); return [a.x - lerp(5, 3.4, k), Math.max(1.1, a.y + lerp(-2.5, 0.9, k)), a.z + lerp(8.5, 5.5, k), a.x + 0.6, a.y + 0.3, a.z, lerp(52, 46, k)]; } // follow Crimson down
    if (s < 25.75) { const k = sh(S_CRASH + 0.15, S_CRASH_B); return [b.x + lerp(4.5, 3.4, k), Math.max(1.1, b.y + lerp(-2, 1.1, k)), b.z + lerp(7.5, 5, k), b.x - 0.6, b.y + 0.3, b.z, lerp(50, 44, k)]; } // then Violet
    { const k = sh(25.75, S_WHITE + 0.9); return [LXA - lerp(0.9, 0.5, k), lerp(3.3, 2.7, k), LZ + lerp(3.6, 2.9, k), LXA + 0.9, 0.45, LZ, 44]; } } // both down: Crimson on his back, eyes to the sky
  function camIns(u) { // the spliced exchange's own shots
    const a = A.pos, b = B.pos, mx = (a.x + b.x) / 2; const sh = (t0, t1) => sm((u - t0) / (t1 - t0));
    if (u < 0.5) { const an = lerp(0.9, 1.5, sh(0, 0.5)); return [mx + Math.cos(an) * 4.2, 1.5, Math.sin(an) * 4.2, mx, 1.3, 0, 44]; }
    if (u < 0.85) { const k = sh(0.5, 0.85); return [mx + lerp(0.6, -0.4, k), 0.7, lerp(4.4, 5.4, k), mx, 1.3, 0, 46]; }
    if (u < 1.2) { const k = sh(0.85, 1.2); return [mx - lerp(0.8, 0.3, k), 1.9, lerp(3.4, 2.9, k), mx, 1.65, 0, 40]; }
    if (u < 1.45) return [mx + 1.2, 0.6, -3.6, mx, 1.6, 0, 44];
    if (u < 1.8) { const k = sh(1.45, 1.8); return [mx + lerp(0, 0.6, k), lerp(2.6, 2.0, k), 6.6, mx + 0.4, 1.7, 0, 50]; }
    if (u < 2.1) { const k = sh(1.8, 2.1); return [lerp(8.2, 7.6, k), 1.6, lerp(2.9, 2.4, k), lerp(5.6, 5.8, k), 1.5, 0, 42]; }
    if (u < 2.5) { const an = lerp(1.25, 1.95, sh(2.1, 2.5)); return [mx + Math.cos(an) * 3.4, 1.4, Math.sin(an) * 3.4, mx, 1.45, 0, 42]; }
    const k = sh(2.5, 3.0); return [CX + lerp(-0.6, 0.3, k), lerp(1.0, 0.7, k), lerp(7.2, 5.6, k), CX, 1.4, 0, 46]; }
  const shN = (x) => Math.sin(x * 37.1) * 0.6 + Math.sin(x * 61.7 + 1.3) * 0.4;
  let lastS = -1, gStage = 0, gStT = 0, bA = '', gSw = 0;
  function render(t) {
    const e = sOf(t), s = aOf(e), u = e - INS, SP = u > 0 && u < DUR, ds = lastS < 0 ? 0 : cl(s - lastS, 0, 0.1); lastS = s;
    const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight, pr = r.getPixelRatio(); if (cv.width !== Math.round(w * pr) || cv.height !== Math.round(h * pr)) r.setSize(w, h, false); const asp = w / h;
    { const sp = REC ? 1 : Math.min(devicePixelRatio || 1, 2), sw = Math.round(w * sp), sh2 = Math.round(h * sp); if (sc.width !== sw || sc.height !== sh2) { sc.width = sw; sc.height = sh2; subK = ''; } subDraw(sg, sw, sh2, t, sp); }
    r.clear();
    if (s < S_WHITE + 0.9) {
      setF(A, e); setF(B, e);
      for (const F of [A, B]) { const tr = F.trl; tr.m.visible = false; if (!F.sw.visible) continue; let any = 0; // swing trail from the last TRN blade positions
        for (let i = 0; i < TRN; i++) { bladeSeg(F, e - (TRN - 1 - i) * TRDT, BL0, BL1, 0.4, 1.02); tr.pos.set([BL0.x, BL0.y, BL0.z, BL1.x, BL1.y, BL1.z], i * 6); }
        for (let i = 0; i < TRN; i++) { const j = Math.max(1, i), v = Math.hypot(tr.pos[j * 6 + 3] - tr.pos[j * 6 - 3], tr.pos[j * 6 + 4] - tr.pos[j * 6 - 2], tr.pos[j * 6 + 5] - tr.pos[j * 6 - 1]) / TRDT;
          const a = (i / (TRN - 1)) ** 1.6 * cl((v - 4) / 10) * 0.6; tr.al[i * 2] = a * 0.15; tr.al[i * 2 + 1] = a; any = Math.max(any, a); }
        setF(F, e); tr.m.visible = any > 0.02; tr.g.attributes.position.needsUpdate = tr.g.attributes.al.needsUpdate = true;
        const ph = (e * 0.5 + (F === A ? 0 : 0.45)) % 1, gl = F.kt.gl; gl.position.set(0.012, soriAt(ph) + 0.004, KZ + KL * ph); gl.material.opacity = Math.max(0, Math.sin(e * 2.6 + F.side * 1.7)) ** 10 * 0.95; gl.scale.setScalar(0.17); }
      ghost(A, e); ghost(B, e); lift(s);
      const c = SP ? camIns(u) : camAt(s); let shk = 0; for (const [s0, a, du] of shakes) { const k = (e - s0) / du; if (k >= 0 && k < 1) shk += a * (1 - k) ** 2; }
      cam.position.set(c[0] + shN(e * 1.3) * shk * 0.4, c[1] + shN(e * 1.7 + 3) * shk * 0.3, c[2]); cam.fov = c[6]; cam.aspect = asp; cam.updateProjectionMatrix(); cam.lookAt(c[3], c[4], c[5]); cam.rotation.z += shN(e * 0.9 + 7) * shk * 0.02;
      for (const F of [A, B]) { const en = energy(F, s), fl = 0.85 + Math.sin(e * 9 + F.side) * 0.1 + Math.sin(e * 23) * 0.05; F.aura[0].position.set(F.pos.x, F.pos.y + 1.0, F.pos.z); F.aura[1].position.copy(F.aura[0].position);
        F.aura[0].material.opacity = en * 0.5 * fl; F.aura[1].material.opacity = en * 0.28 * fl; F.aura[1].scale.setScalar(5 + en * 3 + Math.sin(e * 5) * 0.4); const ef = eyeFl(F, s); for (const g of F.eyes) { g.material.opacity = 0.35 + ef * 0.65; g.scale.setScalar(0.05 + ef * 0.1 * (0.9 + Math.sin(e * 30) * 0.1)); } }
      // giants
      if (BEAST) { const on = s >= 15.2 && s < S_GONE; BEAST.root.visible = on; if (on) { const want = s >= 21.4 ? 'bomb' : s >= 16.9 ? 'roar' : 'rise'; if (want !== bA) { bA = want; BEAST.attack(want); } BEAST.animate(ds, s, { speed: 0, rage: 1 }); if (BEAST.mouthPos) BEAST.mouthPos(mouth); if (s < S_HIT && BEAST.crystalPos) BEAST.crystalPos(CROWN); fadeM(BEAST.root, 1 - sm((s - S_HIT) / (S_GONE - S_HIT))); } }
      { const be = s > 15.2 && s < S_GONE ? sm((s - 15.2) / 1.4) * (1 - sm((s - S_HIT) / 0.4)) : 0; bAura[0].position.set(AX + 13, 13, -5); bAura[1].position.set(AX + 13, 8, -4); bAura[0].material.opacity = be * (0.32 + Math.sin(s * 6) * 0.05); bAura[1].material.opacity = be * 0.4; }
      const st = s < 17.5 ? 0 : s < 18.1 ? 1 : s < 18.7 ? 2 : s < 19.3 ? 3 : 4; if (st !== gStage) { gStage = st; gStT = 0; } gStT += ds;
      if (GUARD) { const on = st > 0 && s < S_GONE; GUARD.root.visible = on; if (on) { if (s >= 22.3 && !gSw) { gSw = 1; GUARD.swing('heavy', 1); } const gf = 1 - sm((s - S_HIT) / (S_GONE - S_HIT)); GUARD.update(ds, gStT, st, { pos: { x: BX, y: gY(BX, 0), z: 0 }, yaw: PI / 2, fade: gf }, 0, null); if (s >= S_HIT) fadeM(GUARD.root, gf);
        if (st >= 3 && s < S_HIT) { GUARD.crystalPos(CRY); const k = sm((s - 18.7) / 0.9); B.m.root.position.lerpVectors(B.pos, CRY, k); P0B.copy(B.m.root.position); } } }
      gAura[0].position.set(BX, 12, 0); gAura[0].material.opacity = st && s < S_GONE ? (0.28 + Math.sin(s * 5) * 0.04) * (1 - sm((s - S_HIT) / 0.4)) : 0;
      FX.update(e); SMK.update(e); spUpdate(e);
      for (const [m, x, y, z, w, h2, on, fol, back] of flames) { const I = on(s); m.visible = I > 0.01; if (!m.visible) continue; let bx = x, by = y, bz = z; if (fol) { bx += fol.pos.x; by += fol.pos.y; bz += fol.pos.z; }
        const dx = bx - cam.position.x, dz = bz - cam.position.z, dl = Math.hypot(dx, dz) || 1; bx += dx / dl * back; bz += dz / dl * back; m.position.set(bx, by, bz); m.rotation.y = Math.atan2(-dx, -dz);
        m.scale.set(w, h2, 1); m.material.uniforms.uT.value = t; /* v1.120.23e: flames flicker on real time (the talking standoff runs slow) */ m.material.uniforms.uI.value = I; }
      { const I = pw(s, 15); fireL.intensity = I * (6 + Math.sin(e * 17) * 1.2 + Math.sin(e * 29 + 1) * 0.8); fireL.position.set(A.pos.x - 0.4, A.pos.y + 1.4, A.pos.z + 0.6);
        if (s >= S_GONE) { const F = s >= S_CRASH + 0.15 && s < 25.75 ? B : A; fireL.intensity = 4.5 + Math.sin(e * 13) * 0.6; fireL.position.set(F.pos.x, F.pos.y + 1.6, F.pos.z + 1.4); } } // embers light the fallen
      steelM.uniforms.uF.value = Math.min(0.9, flashL.intensity / 30); beam.material.uniforms.uT.value = e; beam.material.uniforms.opacity.value = 1.3;
      for (const [m, s0, R1, life, bb] of rings) { const k = (e - s0) / life; m.visible = k >= 0 && k < 1; if (m.visible) { if (bb) m.quaternion.copy(cam.quaternion); m.scale.setScalar(0.3 + R1 * eo(k)); m.material.opacity = 0.9 * (1 - k) ** 1.5; } }
      for (const [p, s0, size, life] of pops) { const k = (e - s0) / life; p.visible = k >= 0 && k < 1; if (p.visible) { p.scale.setScalar(size * (0.4 + 0.6 * eo(k))); p.material.opacity = (1 - k) * cl((p.position.distanceTo(cam.position) - size * 0.3) / (size * 0.5)); } }
      for (const [dk, gl, s0] of cracks) { const k = e - s0; dk.material.opacity = k > 0 ? Math.min(0.8, k * 6) : 0; gl.material.opacity = k > 0 ? (0.85 * Math.exp(-k * 0.7) + 0.2) * Math.min(1, k * 8) : 0; const sc0 = dk.userData.s ??= dk.scale.x; const g = k > 0 ? 0.5 + 0.5 * eo(k / 0.15) : 0.01; dk.scale.setScalar(sc0 * g); gl.scale.setScalar(sc0 * 0.96 * g); }
      let I = 0; for (const [s0, x, y, z, c, In, du] of flashes) { const k = (e - s0) / du; if (k >= 0 && k < 1) { const v = In * (1 - k) ** 2; if (v > I * 0.5) { flashL.position.set(x, y, z); flashL.color.copy(c); } I += v; } } flashL.intensity = I;
      for (const [o, s0, s1, x0, x1, y] of orbs) { const k = (e - s0) / (s1 - s0), on = k >= 0 && k <= 1; for (const x of o) { x.material.opacity = on ? 0.95 : 0; x.position.set(lerp(x0, x1, eo(k)), y, 0); } if (on) { o[0].scale.setScalar(1.8 + Math.sin(s * 40) * 0.2); } }
      const E0 = s < 5.3 ? sm(s / 3.5) : s < 22.9 ? 0.15 : 0, E1 = pw(s, 15.2), E2 = pw(s, 17.6);
      for (let i = 0; i < PEB.length; i++) { const [x0, z0, sz, hh, ph, w2, side] = PEB[i]; const E = side === 0 ? Math.max(E0, Math.max(E1, E2) * 0.5) : side === 1 ? E1 : E2; const g = gY(x0, z0);
        const y = g + sz * 0.6 + E * hh * (0.75 + 0.25 * Math.sin(e * w2 + ph)); E3.set(ph + e * w2 * E, ph * 2 + e * w2 * 0.7 * E, 0); Q4.setFromEuler(E3); M4.compose(V3.set(x0, y, z0), Q4, S3.setScalar(s < S_WHITE + 0.5 ? sz : 0)); pebs.setMatrixAt(i, M4); } pebs.instanceMatrix.needsUpdate = true;
      { const tau = s - 22.9; for (let i = 0; i < DEB.length; i++) { const [x0, z0, vx, vy, vz, sz, sp] = DEB[i]; const on = tau > 0; const tt = Math.max(0, tau); E3.set(sp * tt * 3, sp * tt * 2, 0); Q4.setFromEuler(E3);
          M4.compose(V3.set(x0 + vx * tt, Math.max(gY(x0, z0) + 0.3, 1 + vy * tt - 9 * tt * tt), z0 + vz * tt), Q4, S3.setScalar(on ? sz : 0)); debs.setMatrixAt(i, M4); } debs.instanceMatrix.needsUpdate = true; }
      { const k = (s - 22.45) / 0.17, on = s >= 22.45 && s < S_HIT + 0.1; if (s < S_HIT && BEAST) HBl = mouth.y; // v1.120.24e: both beams level at the mouth's height, straight at each other
        const jx = CX + (s < 22.62 ? 0 : Math.sin(e * 21) * 0.45 + Math.sin(e * 6.3 + 1) * 0.9), J = tmp.set(jx, HBl, mouth.z); FS.copy(mouth); VS.set(blade.x, HBl, mouth.z);
        const lenF = FS.distanceTo(J) * eo(k), lenV = VS.distanceTo(J) * eo(k * 1.05);
        for (const [bm, rr, op, P, L] of [[beam, 2.3, 0.75, FS, lenF], [beamCore, 0.9, 1, FS, lenF], [vbeam, 2.1, 0.8, VS, lenV], [vcore, 0.8, 1, VS, lenV]]) { bm.visible = on; if (on) { bm.position.copy(P); bm.lookAt(J); bm.scale.set(rr * (1 + Math.sin(s * 60 + rr) * 0.08), rr * (1 + Math.sin(s * 47 + rr) * 0.08), Math.max(0.01, L)); bm.material.opacity = op; } }
        vbeam.material.uniforms.uT.value = e; vbeam.material.uniforms.opacity.value = 1.3;
        jOrb[0].visible = jOrb[1].visible = on && s >= 22.6; if (jOrb[0].visible) { const p = 1 + Math.sin(e * 50) * 0.15; jOrb[0].position.copy(J); jOrb[1].position.copy(J); jOrb[0].scale.setScalar(13 * p); jOrb[1].scale.setScalar(5.5 * p); jOrb[0].material.opacity = 0.85; jOrb[1].material.opacity = 1; }
        const mo = s >= 21.4 && s < S_HIT + 0.1; mOrb[0].position.copy(mouth); mOrb[1].position.copy(mouth); mOrb[0].scale.setScalar(2 + 6 * sm((s - 21.4) / 1.1)); mOrb[1].scale.setScalar(1 + 2.5 * sm((s - 21.4) / 1.1)); mOrb[0].material.opacity = mo ? 0.9 : 0; mOrb[1].material.opacity = mo ? 1 : 0;
        const vo2 = s >= 22.0 && s < S_HIT + 0.1; vOrb[0].position.copy(VS); vOrb[1].position.copy(VS); vOrb[0].scale.setScalar(2 + 5 * sm((s - 22.0) / 0.5)); vOrb[1].scale.setScalar(1 + 2.2 * sm((s - 22.0) / 0.5)); vOrb[0].material.opacity = vo2 ? 0.9 : 0; vOrb[1].material.opacity = vo2 ? 1 : 0; }
      { const k = (s - 22.45) / 0.17, on = k >= 0 && k <= 1; cres.visible = on; if (on) { cres.position.set(lerp(blade.x, CX - 2, eo(k)), HBl, mouth.z); cres.scale.setScalar(0.7 + k * 0.4); cres.material.opacity = 0.9; } }
      { const tau = s - S_HIT; core.forEach((c, i) => { c.visible = tau >= 0 && tau < 0.62; if (c.visible) { c.position.set(CX + (i === 1 ? 3 : i === 2 ? -3 : 0), HBl, mouth.z); c.scale.setScalar((i ? 0.9 : 1) * (2 + 30 * eo(tau / 1.1))); c.material.opacity = (i ? 0.45 : 0.9) * cl(1 - tau / 1.6, 0.25, 1) * (1 - sm((tau - 0.1) / 0.5)); } }); }
      if (REC) window.__cineDbg = { s, m: mouth.toArray(), c: CROWN.toArray(), y: CRY.toArray(), a: A.pos.toArray(), b: B.pos.toArray() };
      for (let i = 0; i < DM; i++) { const [x, y, z, p] = dmB[i]; dmP[i * 3] = ((x + e * 1.3 + 45) % 90) - 41; dmP[i * 3 + 1] = y + Math.sin(e * 0.8 + p) * 0.4; dmP[i * 3 + 2] = z + Math.cos(e * 0.5 + p) * 0.6; } dmG.attributes.position.needsUpdate = true;
      for (const [sp2, x, k, ph] of smokes) { sp2.position.x = x + k * 3 + Math.sin(e * 0.2 + ph + k) * 2; }

      FX.mat.uniforms.uK.value = SMK.mat.uniforms.uK.value = h * pr / (2 * Math.tan(c[6] * PI / 360));
      r.render(scene, cam); }
    // overlay
    const bar = s < S_WHITE + 0.9 ? 0.12 : 0; barT.scale.y = barB.scale.y = bar / 2 + 0.0001; barT.position.y = 1 - bar / 2; barB.position.y = -1 + bar / 2; qVig.material.opacity = s < S_WHITE ? 0.7 : 0;
    let wh = 0; for (const [p, s0, size] of pops) if (size >= 4) { const k = (e - s0) / 0.14; if (k >= 0 && k < 1) wh = Math.max(wh, 0.35 * (1 - k)); }
    if (s >= S_HIT) wh = Math.max(wh, s < S_HIT + 0.06 ? 0.92 * (s - S_HIT) / 0.06 : 0.92 * (1 - sm((s - S_HIT - 0.06) / 0.22))); // v1.120.24e: a flash, not a white-out
    qWhite.material.opacity = wh; qBlack.material.opacity = s < 0.8 ? 1 - s / 0.8 : s >= S_WHITE + 0.6 ? sm((s - S_WHITE - 0.6) / 0.7) : 0;
    const tk = s - S_TITLE; title.mat.uniforms.uT.value = s; title.mat.uniforms.uOp.value = tk > 0 ? 1 : 0; title.mat.uniforms.uRev.value = sm(tk / 1.8) * 1.2; const tw = Math.min(1.5, 1.5 * Math.min(1, asp / 1.2) + 0.3);
    title.m.scale.set(tw, tw * asp / title.ar, 1); title.m.position.y = 0.08; title.tag.scale.set(tw * 0.52, tw * 0.52 * asp / title.tar, 1); title.tag.position.y = 0.08 - tw * asp / title.ar * 0.5 - 0.06; title.tag.material.opacity = sm((s - S_TAG) / 1.0);
    tem.opacity = tk > 0 ? 0.8 * sm(tk / 2) : 0; if (tk > 0) for (let i = 0; i < TE; i++) { const [x, y, v, p] = teB[i]; teP[i * 3] = x + Math.sin(s * 0.6 + p) * 0.03; teP[i * 3 + 1] = -1.1 + ((y + tk * v) % 1) * 2.3; } teG.attributes.position.needsUpdate = true;
    r.clearDepth(); r.render(ov, oc);
  }
  // ---- voices + recorded effects: small mono mp3s on the assets host (kept out of the site budget), fetched only when the intro plays.
  // Missing or blocked files just leave the synthesized score playing on its own.
  const AU = q.get('introAu') || 'https://shinobi-assets.sites.tab.bot/intro/', SBUF = {}, SRAW = {}, onSB = [];
  const SN = 'a_grunt1 a_grunt2 a_shout a_pain a_cry a_call b_grunt1 b_grunt2 b_shout b_pain b_cry b_call clang1 clang2 thud1 thud2 whoosh dash crackle fire boom dl1b dl2b dl3b dl4b dl5b dl6b dl7b dl8b'.split(' ');
  let sP = null; const sload = () => sP || (sP = Promise.all(SN.map(n => fetch(AU + n + '.mp3').then(r => (r.ok ? r.arrayBuffer() : null)).then(b => { if (b) SRAW[n] = b; }).catch(() => {}))));
  const sdecode = (ctx) => sload().then(() => Promise.all(Object.keys(SRAW).map(n => ctx.decodeAudioData(SRAW[n].slice(0)).then(b => { SBUF[n] = b; for (const f of onSB) f(); }, () => {}))));
  // ---- score + sound effects, synthesized (same code renders live and offline) ----
  function score(ctx, dest, at0, from, vol) {
    const sr = ctx.sampleRate, Rn = rng(99); const nb = ctx.createBuffer(1, sr * 2, sr); { const c = nb.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Rn() * 2 - 1; }
    const ib = ctx.createBuffer(2, Math.round(sr * 2.8), sr); for (let k = 0; k < 2; k++) { const c = ib.getChannelData(k); for (let i = 0; i < c.length; i++) c[i] = (Rn() * 2 - 1) * (1 - i / c.length) ** 3; }
    const master = ctx.createGain(); master.gain.value = vol; const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; master.connect(comp); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.12; const og = ctx.createGain(); og.gain.value = 0.82; comp.connect(lim); lim.connect(og); og.connect(dest);
    const rv = ctx.createConvolver(); rv.buffer = ib; const wet = ctx.createGain(); wet.gain.value = 0.32; rv.connect(wet);
    // v1.120.23e: everything but the dialogue runs through 'duck', which dips ~6 dB under each spoken line; the dialogue has its own bus on top
    const duck = ctx.createGain(); duck.connect(master); wet.connect(duck); const dlg = ctx.createGain(); dlg.gain.value = 1.0; dlg.connect(master);
    const out = ctx.createGain(); out.connect(duck); const send = ctx.createGain(); send.gain.value = 0.5; out.connect(send); send.connect(rv);
    const T0 = (t) => at0 + t - from; const ok = (t) => t >= from - 0.02;
    const env = (g, t, a, du, pk) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + du); };
    function noise(t, du, o) { if (!ok(t)) return; const w = T0(t), src = ctx.createBufferSource(); src.buffer = nb; src.loop = true; src.playbackRate.value = o.rate || 1; const f = ctx.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.setValueAtTime(o.f || 1000, w); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, w + du); f.Q.value = o.q || 0.8;
      const g = ctx.createGain(); env(g, w, o.a || 0.005, du, o.g || 0.3); src.connect(f); f.connect(g); g.connect(o.out || out); src.start(w, Rn() * 1.5); src.stop(w + du + 0.05); }
    function tone(t, du, o) { if (!ok(t)) return; const w = T0(t), os = ctx.createOscillator(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f, w); if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, w + du * (o.k || 1)); os.detune.value = o.det || 0;
      const g = ctx.createGain(); env(g, w, o.a || 0.005, du, o.g || 0.3); let n = os; if (o.lp) { const f = ctx.createBiquadFilter(); f.frequency.value = o.lp; os.connect(f); n = f; } n.connect(g); g.connect(o.out || out); os.start(w); os.stop(w + du + 0.05); }
    function bed(t0, t1, mk) { const a = Math.max(t0, from); if (a >= t1) return; const w0 = T0(a), w1 = T0(t1), g = ctx.createGain(); g.gain.setValueAtTime(0.0001, w0); g.gain.exponentialRampToValueAtTime(1, w0 + Math.min(1.5, (t1 - a) / 3)); g.gain.setValueAtTime(1, Math.max(w0 + 0.01, w1 - 1)); g.gain.exponentialRampToValueAtTime(0.0001, w1); g.connect(out); mk(g, w0, w1); }
    const metal = (t, big) => { for (const [f, gg] of [[2310, 1], [3170, 0.8], [4120, 0.6], [5480, 0.45], [6900, 0.3]]) tone(t, big ? 1.1 : 0.5, { f: f * (big ? 0.8 : 1), g: 0.07 * gg, type: 'sine' }); noise(t, 0.05, { type: 'highpass', f: 3000, g: 0.45 }); if (big) tone(t, 0.4, { f: 240, f2: 120, g: 0.25, type: 'triangle' }); };
    const K = { punch: t => { noise(t, 0.14, { f: 1800, g: 0.55 }); tone(t, 0.16, { f: 120, f2: 50, g: 0.6 }); },
      impact: t => { noise(t, 0.45, { f: 2600, f2: 300, g: 0.85 }); tone(t, 0.55, { f: 95, f2: 32, g: 1 }); noise(t, 0.08, { type: 'bandpass', f: 4200, g: 0.35 }); },
      whoosh: t => noise(t - 0.12, 0.32, { type: 'bandpass', f: 500, f2: 2600, q: 1.3, g: 0.35, a: 0.16 }),
      clang: (t, o) => metal(t, o.big), heart: t => { tone(t, 0.22, { f: 62, f2: 38, g: 1 }); noise(t, 0.12, { f: 300, g: 0.4 }); },
      draw: t => { noise(t, 0.4, { type: 'bandpass', f: 2600, f2: 7000, q: 2, g: 0.28, a: 0.05 }); tone(t + 0.05, 0.6, { f: 4400, g: 0.05 }); },
      blink: t => { noise(t, 0.18, { type: 'bandpass', f: 3200, f2: 700, q: 1.5, g: 0.35 }); tone(t, 0.14, { f: 1400, f2: 180, g: 0.12, type: 'triangle' }); },
      land: t => { tone(t, 0.4, { f: 75, f2: 30, g: 0.85 }); noise(t, 0.5, { f: 700, f2: 120, g: 0.55 }); },
      blast: t => { tone(t, 0.3, { f: 320, f2: 110, g: 0.16, type: 'sawtooth', lp: 1500 }); noise(t, 0.3, { type: 'bandpass', f: 900, f2: 300, g: 0.35 }); },
      boom: t => { noise(t, 1.5, { f: 1400, f2: 120, g: 1 }); tone(t, 1.3, { f: 62, f2: 24, g: 1 }); },
      dash: t => noise(t, 0.7, { type: 'bandpass', f: 380, f2: 2000, q: 1, g: 0.32, a: 0.3 }),
      surge: t => { tone(t, 2.4, { f: 55, g: 0.22, type: 'sawtooth', lp: 500, a: 0.4 }); noise(t, 2.6, { type: 'bandpass', f: 200, f2: 2600, q: 1.2, g: 0.3, a: 1.2 }); tone(t, 0.8, { f: 80, f2: 30, g: 0.9 }); },
      roar: t => { tone(t, 2.4, { f: 78, f2: 52, g: 0.4, type: 'sawtooth', lp: 900, a: 0.15 }); tone(t, 2.4, { f: 117, f2: 76, g: 0.25, type: 'sawtooth', lp: 1200, a: 0.2, det: 12 }); noise(t, 2.4, { f: 1100, f2: 300, g: 0.5, a: 0.2 }); },
      form: t => { for (const [f, d2] of [[523, 0], [784, 0.05], [1046, 0.1]]) tone(t + d2, 1.6, { f, g: 0.06 }); tone(t, 0.7, { f: 66, f2: 33, g: 0.7 }); },
      rumble: t => noise(t, 3.2, { f: 140, g: 0.6, a: 0.8 }), charge: t => { noise(t, 1.9, { type: 'bandpass', f: 250, f2: 3600, q: 1.5, g: 0.45, a: 1.6 }); tone(t, 1.9, { f: 70, f2: 330, g: 0.14, type: 'sawtooth', lp: 1800, a: 1.5 }); },
      beam: t => { noise(t, 0.7, { type: 'bandpass', f: 1500, g: 0.45 }); tone(t, 0.7, { f: 180, g: 0.18, type: 'sawtooth', lp: 1200 }); },
      mega: t => { noise(t, 5, { f: 3200, f2: 90, g: 1.3 }); tone(t, 4.5, { f: 48, f2: 20, g: 1.3 }); noise(t, 0.25, { type: 'highpass', f: 2500, g: 0.6 }); tone(t + 0.05, 3.5, { f: 32, f2: 22, g: 0.9 }); } };
    // recorded layers on top of the synth (v4.1): every contact gets a real hit, blades a real clang, plus the two voices
    const VX = []; const smp = (t, n, g = 0.6, p = 0, rt = 1, o2) => { if (ok(t)) VX.push([t, n, g, p, rt, o2]); };
    const flushV = () => { for (let i = VX.length - 1; i >= 0; i--) { const [t, n, g, p, rt, o2] = VX[i], b = SBUF[n]; if (!b) continue; VX.splice(i, 1); const w = T0(t); if (w < ctx.currentTime - 0.03) continue;
      const src = ctx.createBufferSource(); src.buffer = b; src.playbackRate.value = rt; const gn = ctx.createGain(); gn.gain.value = g; let nd = gn; if (p && ctx.createStereoPanner) { nd = ctx.createStereoPanner(); nd.pan.value = p; gn.connect(nd); } src.connect(gn); nd.connect(o2 || out); src.start(Math.max(w, ctx.currentTime)); } };
    const KS = { punch: [['thud1', 0.55]], impact: [['thud2', 0.75], ['thud1', 0.4]], whoosh: [['whoosh', 0.32]], blink: [['dash', 0.45], ['crackle', 0.3]], dash: [['dash', 0.4]], boom: [['boom', 0.45], ['fire', 0.45], ['crackle', 0.4]],
      blast: [['fire', 0.5], ['crackle', 0.45]], beam: [['fire', 0.6]], mega: [['boom', 1]], land: [['thud2', 0.45]], charge: [['crackle', 0.35]] };
    for (const [t, k, o] of SFX) { if (K[k]) K[k](t, o); if (k === 'v') smp(t, o.n, o.g ?? 0.6, o.p || 0, o.rt || 1);
      else if (k === 'clang') smp(t, o.big ? 'clang2' : 'clang1', o.big ? 0.8 : 0.6, 0, 0.92 + Rn() * 0.16); else if (k === 'surge') smp(t, o.el, 0.7, 0, 0.8);
      else for (const [n, g] of KS[k] || []) smp(t, n, g, 0, 0.94 + Rn() * 0.12); }
    { let pe = -9; for (const [n, , t0, du] of DL) { if (!n) continue; smp(t0, n, 1, 0, 1, dlg); const a = t0 - 0.2, b = t0 + du + 0.1; if (b + 0.4 < from) continue; // the duck, line by line
      const w0 = Math.max(T0(a), T0(from), pe + 0.02), w1 = Math.max(T0(t0), w0 + 0.02), w2 = Math.max(T0(b), w1 + 0.02); duck.gain.setValueAtTime(1, w0); duck.gain.linearRampToValueAtTime(0.5, w1); duck.gain.setValueAtTime(0.5, w2); duck.gain.linearRampToValueAtTime(1, w2 + 0.35); pe = w2 + 0.35; } }
    const tW = tOf(S_WHITE), tT = tOf(S_TITLE);
    bed(0, tW + 1.7, (g) => { for (const [ty, f, q, gg] of [['lowpass', 380, 0.7, 0.2], ['bandpass', 900, 9, 0.05]]) { const src = ctx.createBufferSource(); src.buffer = nb; src.loop = true; const fl = ctx.createBiquadFilter(); fl.type = ty; fl.frequency.value = f; fl.Q.value = q; const gn = ctx.createGain(); gn.gain.value = gg; src.connect(fl); fl.connect(gn); gn.connect(g); src.start(T0(Math.max(0, from))); src.stop(T0(tW + 1.7) + 0.1); } }); // v1.120.24e: the wind holds while they lie there
    bed(0, tOf(22.9), (g, w0, w1) => { const f = ctx.createBiquadFilter(); f.frequency.setValueAtTime(260, w0); f.frequency.linearRampToValueAtTime(900, Math.max(w0 + 0.1, w1)); f.connect(g); const gn = ctx.createGain(); gn.gain.value = 0.05; gn.connect(f);
      for (const [fr, dt] of [[73.4, -6], [110, 5], [146.8, 0], [174.6, -4]]) { const os = ctx.createOscillator(); os.type = 'sawtooth'; os.frequency.value = fr; os.detune.value = dt; os.connect(gn); os.start(w0); os.stop(w1 + 0.1); } });
    const taiko = (t, g) => { tone(t, 0.5, { f: 110, f2: 46, g, k: 0.5 }); noise(t, 0.12, { f: 900, g: g * 0.35 }); };
    for (const t of [0.6, 1.85, 3.1, 3.7, 4.25, 4.55, 4.8]) taiko(t, 0.7);
    const bpm = 0.46; for (let t = tOf(5.0), i = 0; t < tOf(14.4); t += bpm / 2, i++) { if (i % 4 === 0) taiko(t, 0.75); else if (i % 4 === 2) taiko(t, 0.45); noise(t, 0.04, { type: 'highpass', f: 6000, g: i % 2 ? 0.05 : 0.09 });
      const nt = [73.4, 73.4, 87.3, 73.4, 110, 98, 87.3, 65.4][i % 8]; tone(t, 0.2, { f: nt, g: 0.13, type: 'sawtooth', lp: 500 }); }
    for (let t = tOf(20.2), k = 0; t < tOf(22.9); t += lerp(0.25, 0.07, k), k = (t - tOf(20.2)) / (tOf(22.9) - tOf(20.2))) taiko(t, 0.3 + k * 0.6);
    bed(tT - 0.3, LEN, (g, w0, w1) => { const gn = ctx.createGain(); gn.gain.value = 0.32; gn.connect(g); for (const [f, gg] of [[36.7, 1], [55, 0.6], [73.4, 0.45], [110, 0.12]]) { const os = ctx.createOscillator(); os.frequency.value = f; const og = ctx.createGain(); og.gain.value = gg; os.connect(og); og.connect(gn); os.start(w0); os.stop(w1 + 0.1); } });
    tone(tW + 1.1, 3.9, { f: 41, f2: 34, g: 0.55, a: 1.3 }); noise(tW + 0.9, 4.2, { f: 170, g: 0.32, a: 1.2 });
    for (const [f, d2] of [[880, 0], [1320, 0.02], [2211, 0.04], [2960, 0.06]]) tone(tT + 0.4 + d2, 3.4, { f, g: 0.045 }); tone(tT + 0.4, 1.4, { f: 70, f2: 35, g: 0.9 });
    for (const [f, d2] of [[587, 0], [880, 0.6], [1174, 1.2]]) tone(tOf(S_TAG) + d2, 2.6, { f, g: 0.03, a: 0.3 });
    flushV(); onSB.push(flushV);
    master.gain.setValueAtTime(vol, T0(Math.max(from, LEN - 1.6))); master.gain.linearRampToValueAtTime(0, T0(LEN)); return master; }
  // ---- live playback ----
  const S0 = d.settings || {}; const vol = S0.muted ? 0 : (S0.master ?? 0.8) * Math.max(S0.sfx ?? 0.8, S0.music ?? 0.5);
  let actx = null, amaster = null, t = +(q.get('introAt') || 0), last = performance.now(), raf = 0, ended = false, fading = false;
  function startAudio() { if (!actx || amaster || ended || REC) return; if (actx.state !== 'running') { snd.style.display = ''; return; } snd.style.display = 'none'; try { amaster = score(actx, actx.destination, actx.currentTime + 0.05, t, vol); } catch (e) { console.warn('intro audio', e); } }
  if (!REC && vol > 0) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); actx.onstatechange = startAudio; sdecode(actx); } catch (e) { actx = null; } }
  snd.addEventListener('click', (e) => { e.stopPropagation(); if (actx) actx.resume().then(startAudio); });
  function cleanup() { cancelAnimationFrame(raf); removeEventListener('keydown', onKey); try { if (actx) actx.close(); } catch (e) {} if (BEAST && BEAST.dispose) BEAST.dispose(); if (GUARD && GUARD.dispose) GUARD.dispose();
    for (const o of disp) try { o.dispose(); } catch (e) {} for (const F of [A, B]) for (const m of [F.m, F.gh]) m.root.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); r.dispose(); try { r.forceContextLoss(); } catch (e) {} el.remove(); }
  function reveal(sec) { if (fading) return; fading = true; try { sessionStorage.setItem(d.SEEN, '1'); } catch (e) {} document.body.classList.remove('introOn'); d.app.introActive = false;
    const mm = document.querySelector('#mainMenu'); if (mm) { mm.classList.remove('reveal'); void mm.offsetWidth; mm.classList.add('reveal'); }
    if (!REC) { el.style.transition = `opacity ${sec}s ease`; el.style.opacity = '0'; el.style.pointerEvents = 'none'; skip.style.display = snd.style.display = 'none'; } }
  function end(fast) { if (ended) return; ended = true; const sec = fast ? 0.7 : Math.max(0.3, LEN - t); reveal(sec);
    if (amaster && fast) { try { amaster.gain.cancelScheduledValues(actx.currentTime); amaster.gain.setValueAtTime(amaster.gain.value, actx.currentTime); amaster.gain.linearRampToValueAtTime(0, actx.currentTime + 0.6); } catch (e) {} }
    setTimeout(() => { cleanup(); done && done(); }, sec * 1000 + 120); if (!fast) { const fin = (now) => { if (t < LEN) { t += Math.min(0.05, (now - last) / 1000); last = now; render(t); raf = requestAnimationFrame(fin); } }; raf = requestAnimationFrame(fin); } }
  const onKey = (e) => { if (e.repeat || e.altKey) return; end(true); };
  if (!REC) { addEventListener('keydown', onKey); skip.addEventListener('click', (e) => { e.stopPropagation(); end(true); }); el.addEventListener('pointerdown', (e) => { if (e.target === snd || e.target === skip) return; end(true); }); }
  d.app.introActive = true;
  const api = { end: () => end(true), get t() { return t; }, seek(x) { t = x; }, LEN, ready };
  if (REC) { // frame-by-frame capture: __cine.frame(t) renders that instant; __cine.wav() renders the score offline
    window.__cine = { LEN, fadeAt: tOf(S_FADE), ready: ready.then(() => true), info: () => ({ beast: !!BEAST, guard: !!GUARD, lvl, samples: Object.keys(SBUF).length }), go(x) { t = x; render(x); }, frame(x) { t = x; render(x); if (x >= tOf(S_FADE)) { reveal(0); el.style.opacity = String(1 - cl((x - tOf(S_FADE)) / (LEN - tOf(S_FADE)))); }
        if (!SUBON) return cv.toDataURL('image/jpeg', 0.9); const c2 = window.__cineC2 || (window.__cineC2 = document.createElement('canvas')); c2.width = cv.width; c2.height = cv.height; const g2 = c2.getContext('2d'); g2.drawImage(cv, 0, 0); g2.drawImage(sc, 0, 0, c2.width, c2.height); return c2.toDataURL('image/jpeg', 0.9); }, subs: () => DL.map(([n, w, t0, du, tx]) => ({ n, who: DLN[w][0], t0, du, tx })),
      async wav(sr = 44100) { const N = Math.ceil(sr * (LEN + 0.5)); const oc2 = new OfflineAudioContext(2, N, sr); await sdecode(oc2); score(oc2, oc2.destination, 0, 0, 0.9); const buf = await oc2.startRendering(); const L0 = buf.getChannelData(0), R0 = buf.getChannelData(1);
        const ab = new ArrayBuffer(44 + N * 4), dv = new DataView(ab); const ws = (o, s2) => { for (let i = 0; i < s2.length; i++) dv.setUint8(o + i, s2.charCodeAt(i)); }; ws(0, 'RIFF'); dv.setUint32(4, 36 + N * 4, true); ws(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, N * 4, true);
        for (let i = 0; i < N; i++) { dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L0[i])) * 32767, true); dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R0[i])) * 32767, true); }
        const u8 = new Uint8Array(ab); let bin = ''; for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(bin); } };
    return api; }
  // live: wait (briefly) for the giants, then run on real time; past the fade point the menu crossfades in
  let started = false; const go = () => { if (started || ended) return; started = true; last = performance.now(); startAudio();
    const step = (now) => { if (ended) return; raf = requestAnimationFrame(step); const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; if (t >= tOf(S_FADE)) { render(t); end(false); return; } render(t); }; raf = requestAnimationFrame(step); };
  render(0); ready.then(go); setTimeout(go, 2500);
  return api;
}

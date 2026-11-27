// v1.120.29t Bleach intro timeline (real seconds). The picture (cine.js) and the score (audio.js) both read it, so they stay in sync.
export const CUE = {
  gateOpen: 5.6, pressure: 9.6, clash0: 13.0, lock: 14.75, shikai: 18.2, shikaiFlash: 19.75,
  bankai0: 21.4, bankaiHit: 22.8, reveal: 25.0, slam: 25.25, charge: 27.2, slash: 28.45, impact: 29.45,
  fall: 31.0, land: 31.9, title: 33.7, tag: 35.1, fade: 36.7, LEN: 38.2,
  whooshes: [13.3, 13.62, 14.05, 16.25, 16.62, 17.0, 17.42, 18.0, 27.9],
  clashes: [[13.55, 0], [13.86, 1], [14.27, 0], [14.75, 1], [15.5, 0], [16.48, 0], [16.86, 1], [17.26, 0], [17.64, 1]],
};
export const SHOTS = [[0, 'sky'], [4.6, 'gate'], [8.6, 'press'], [10.7, 'aura'], [13.0, 'brawl'], [14.6, 'lock'], [16.2, 'blink'], [18.2, 'shikai'], [21.4, 'stance'], [22.8, 'pillar'], [25.0, 'reveal'], [27.2, 'windup'], [28.65, 'wave'], [30.6, 'land']];
// subtitles: [speaker key, start, duration, text]  (original lines; no voice, the score carries the sound)
export const WHO = { n: ['', '#d9d2c8'], c: ['CAPTAIN', '#9fc6ff'], r: ['RENEGADE', '#ff5a4a'], l: ['LIEUTENANT', '#e9c46a'] };
export const SUBS = [
  ['n', 0.7, 3.4, 'Past the edge of the living world, the dead keep a city of their own.'],
  ['n', 4.9, 3.3, 'Tonight, the Senkaimon opens\u2026 and no one gave the order.'],
  ['l', 9.9, 1.0, 'This pressure\u2026 I can\u2019t even stand up\u2026'],
  ['c', 11.0, 2.0, 'Lower your blades. This city is under my watch.'],
  ['r', 13.1, 1.6, 'Then we cut through you first, Captain!'],
  ['r', 18.5, 1.15, 'Swallow the night\u2026'],
  ['r', 19.65, 1.6, 'Shakuen!'],
  ['c', 21.5, 0.6, 'You leave me no choice.'],
  ['c', 22.25, 1.0, 'Bankai.'],
  ['c', 27.5, 1.1, 'Moonfall.'],
  ['n', 31.0, 2.5, 'And into the smoke, a new soul arrives.'],
];

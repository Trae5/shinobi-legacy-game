// v1.120.28t clan technique sounds: synthesized on the game's own WebAudio bus (D.synth), no samples, no voice. Each preset is shaped per
// technique kind and pitched by the clan's own pitch (data.js pt), so the same preset sounds different on each clan.
let S = null;
export function sfxInit(d) { S = d && d.synth; }
const t = (...a) => S && S.tone(...a), n = (...a) => S && S.noise(...a);
export const PRESET = {
  metal: (p) => { t('square', 900 * p, 300 * p, 0.12, 0.12); t('triangle', 2400 * p, 1900 * p, 0.25, 0.06, 0.01); n(0.18, 4000, 1500, 3, 0.18); },
  whoosh: (p) => { n(0.32, 600 * p, 2800 * p, 0.8, 0.28); },
  drum: (p) => { t('sine', 110 * p, 40, 0.35, 0.4); n(0.2, 300, 80, 1, 0.3, 'lowpass'); },
  roar: (p) => { t('sawtooth', 90 * p, 55 * p, 0.8, 0.18); t('sawtooth', 135 * p, 70 * p, 0.8, 0.1); n(0.9, 900, 120, 0.7, 0.35, 'lowpass'); },
  chime: (p) => { t('sine', 1320 * p, 1320 * p, 0.5, 0.12); t('sine', 1980 * p, 1980 * p, 0.4, 0.07, 0.05); t('triangle', 2640 * p, 2640 * p, 0.3, 0.05, 0.1); },
  star: (p) => { t('triangle', 880 * p, 1760 * p, 0.25, 0.14); t('sine', 2200 * p, 3300 * p, 0.3, 0.06, 0.06); n(0.25, 6000, 9000, 4, 0.08); },
  wind: (p) => { n(0.6, 400 * p, 1600 * p, 2, 0.26); n(0.5, 1400 * p, 500 * p, 3, 0.12, 'bandpass', 0.1); },
  water: (p) => { t('sine', 300 * p, 900 * p, 0.12, 0.16); t('sine', 500 * p, 1200 * p, 0.1, 0.12, 0.07); n(0.5, 900, 300, 1.2, 0.25, 'lowpass'); },
  fire: (p) => { n(0.7, 1200 * p, 200, 0.7, 0.4, 'lowpass'); t('sawtooth', 120 * p, 60, 0.5, 0.1); },
  boom: (p) => { n(0.8, 700 * p, 50, 0.6, 0.6, 'lowpass'); t('sine', 95 * p, 28, 0.6, 0.45); },
  pop: (p) => { for (let i = 0; i < 4; i++) { t('square', 600 * p + i * 90, 200, 0.08, 0.08, i * 0.07); n(0.1, 3000, 800, 2, 0.12, 'bandpass', i * 0.07); } },
  moon: (p) => { t('sine', 660 * p, 440 * p, 0.6, 0.14); t('sine', 990 * p, 660 * p, 0.6, 0.06, 0.04); n(0.3, 5000, 2500, 5, 0.06); },
  dark: (p) => { t('sawtooth', 70 * p, 45 * p, 0.6, 0.16); n(0.6, 400, 120, 2, 0.22, 'lowpass'); t('sine', 220 * p, 110 * p, 0.5, 0.08, 0.05); },
  bell: (p) => { t('sine', 523 * p, 523 * p, 1.1, 0.16); t('sine', 1046 * p, 1046 * p, 0.8, 0.08); t('sine', 1567 * p, 1567 * p, 0.6, 0.05, 0.02); },
  crystal: (p) => { for (let i = 0; i < 3; i++) t('triangle', (1800 + i * 600) * p, (2400 + i * 500) * p, 0.18, 0.07, i * 0.04); n(0.2, 8000, 5000, 6, 0.08); },
  petal: (p) => { for (let i = 0; i < 6; i++) n(0.08, 3000 + i * 400, 6000, 5, 0.08, 'bandpass', i * 0.035); t('sine', 1500 * p, 2100 * p, 0.3, 0.05); },
  zap: (p) => { t('sawtooth', 1600 * p, 200 * p, 0.14, 0.14); n(0.18, 5000, 1500, 2, 0.2); t('square', 3000 * p, 900, 0.08, 0.06, 0.04); },
  thunder: (p) => { n(0.15, 6000, 2000, 1, 0.3); n(1.0, 500, 40, 0.5, 0.55, 'lowpass', 0.05); t('sawtooth', 200 * p, 40, 0.4, 0.12); },
  slash: (p) => { n(0.22, 2500 * p, 600, 1.5, 0.35); t('sawtooth', 300 * p, 120 * p, 0.3, 0.12); t('sine', 70, 40, 0.4, 0.25, 0.05); },
  arrow: (p) => { n(0.12, 3000 * p, 7000 * p, 6, 0.16); t('triangle', 1400 * p, 700 * p, 0.12, 0.08); },
};
export function play(name, pitch = 1) { try { (PRESET[name] || PRESET.whoosh)(pitch); } catch (e) {} }
// reveal stings (cinematic): a chord swell + hit, distinct per mythical
export function sting(kind) {
  if (!S) return; const ch = (fs, d = 2.4, v = 0.07, type = 'sawtooth', at = 0) => fs.forEach((f) => t(type, f, f, d, v, at));
  if (kind === 'kurosaki') { t('sine', 55, 30, 2.5, 0.5); ch([110, 130.8, 164.8], 2.6, 0.06, 'sawtooth', 0.6); n(1.6, 900, 60, 0.6, 0.5, 'lowpass', 0.6); ch([220, 233], 1.4, 0.05, 'square', 1.4); }
  else if (kind === 'ishida') { for (let i = 0; i < 6; i++) t('triangle', 880 + i * 220, 1320 + i * 220, 0.5, 0.06, 0.15 * i); ch([440, 554, 659, 880], 2.8, 0.05, 'triangle', 1.0); n(0.6, 7000, 3000, 5, 0.1, 'bandpass', 1.0); }
  else if (kind === 'royalsoul') { ch([261.6, 329.6, 392, 523.2], 3.4, 0.06, 'sine', 0.2); ch([196, 246.9, 293.7], 3, 0.05, 'triangle', 0.9); t('sine', 1046, 1046, 2.4, 0.06, 1.4); n(2.2, 300, 60, 0.5, 0.3, 'lowpass', 0.2); }
  else if (kind === 'legendary') { t('sine', 80, 40, 1.2, 0.35); ch([392, 493.9, 587.3], 1.8, 0.05, 'triangle', 0.3); }
  else { ch([523, 659], 0.6, 0.05, 'triangle'); }
}

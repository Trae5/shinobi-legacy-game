// v1.117.1 Vex speech (Trae approved the script, Nov 10 2026, 12:33 PM). Original synthetic voice (not modelled on any actor or character).
// Plays once per device the first time you enter the world after pressing Play (a tap/click, so sound is unlocked), every time Vex is rolled,
// and from Settings → Game → "Vex's message". Subtitles follow the audio clock. Skip button / Esc. Under automation only with ?vexSpeech=1.
import { h, $ } from './dom.js';
import { initAudio, audioRunning, loadVoice, playVoice } from '../game/audio.js';
const URL_ = 'vex_speech.mp3', SEEN = 'shinobi_vex_speech_v1';
export const VEX_SPEECH_CUES = [[0.56, 2.21, "You call this peace?"], [3.24, 5.61, "Villages built on graves..."], [5.92, 10.07, "Kage who smile while children bleed for their borders."], [10.85, 13.09, "I've seen where this world ends."], [13.25, 15.03, "So I'll end it first."], [15.89, 17.5, "Wake up, shinobi."], [17.95, 20.16, "The age of legacy is over..."], [20.38, 22.77, "and the age of Vex begins."]];
export function vexSpeechWanted() {
  const q = new URLSearchParams(location.search);
  if (q.get('vexSpeech') === '0' || (navigator.webdriver && q.get('vexSpeech') !== '1')) return false;
  try { return !localStorage.getItem(SEEN); } catch (e) { return false; }
}
export function vexSpeechAllowed() { const q = new URLSearchParams(location.search); return q.get('vexSpeech') === '1' || (!navigator.webdriver && q.get('vexSpeech') !== '0'); }
export function preloadVexSpeech() { loadVoice(URL_).catch(() => {}); }
let active = null;
export function playVexSpeech({ over = false } = {}) {
  if (active) return active.p;
  try { localStorage.setItem(SEEN, '1'); } catch (e) { /* storage blocked */ }
  initAudio();
  const sub = h('div', { class: 'vsSub', id: 'vexSub', 'aria-live': 'polite' });
  const skip = h('button', { class: 'btn small vsSkip', id: 'vexSkip', 'aria-label': 'Skip Vex' }, 'Skip ▸');
  const tap = h('button', { class: 'btn primary vsTap', id: 'vexTap', style: { display: 'none' } }, '🔊 Tap to hear Vex');
  const el = h('div', { id: 'vexSpeech', class: 'vexSpeech' + (over ? ' over' : '') },
    over ? null : h('div', { class: 'vsSigil' }, h('i'), h('i'), h('b', {}, 'VEX')), sub, tap, skip);
  $('#ui').append(el);
  let res, voice = null, t0 = 0, raf = 0, ended = false, last = -1, timer = 0;
  const p = new Promise(r => (res = r));
  const total = VEX_SPEECH_CUES[VEX_SPEECH_CUES.length - 1][1] + 0.8;
  const now = () => voice ? voice.time() : (performance.now() - t0) / 1000;
  const end = () => { if (ended) return; ended = true; cancelAnimationFrame(raf); clearTimeout(timer); removeEventListener('keydown', onKey, true); if (voice) voice.stop(); el.classList.add('out'); setTimeout(() => el.remove(), 450); active = null; res(); };
  const onKey = (e) => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } };
  addEventListener('keydown', onKey, true);
  skip.addEventListener('click', (e) => { e.stopPropagation(); end(); });
  const tick = () => {
    if (ended) return; const t = now();
    const i = VEX_SPEECH_CUES.findIndex(c => t >= c[0] && t < c[1] + 0.35);
    if (i !== last) { last = i; sub.classList.remove('on'); if (i >= 0) { sub.textContent = VEX_SPEECH_CUES[i][2]; void sub.offsetWidth; sub.classList.add('on'); } }
    if (t > (voice ? Math.max(voice.dur, total - 0.6) : total)) { end(); return; }
    raf = requestAnimationFrame(tick);
  };
  let started = false;
  const start = async () => {
    if (started || ended) return; started = true; tap.style.display = 'none';
    try { voice = await playVoice(URL_); } catch (e) { voice = null; } // no sound available: the subtitles still play on the clock
    if (ended) { if (voice) voice.stop(); return; }
    t0 = performance.now(); el.classList.add('live'); raf = requestAnimationFrame(tick);
  };
  tap.addEventListener('click', (e) => { e.stopPropagation(); initAudio(); start(); });
  loadVoice(URL_).catch(() => {});
  // Sound is unlocked by the Play/Roll tap that got us here; if the browser still holds it, ask for one tap (subtitles start after 4 s anyway).
  if (audioRunning()) start(); else { setTimeout(() => { if (!started && !ended) { if (audioRunning()) start(); else tap.style.display = ''; } }, 250); timer = setTimeout(() => start(), 4000); }
  active = { p, end };
  return p;
}
export function stopVexSpeech() { if (active) active.end(); }

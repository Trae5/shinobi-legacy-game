// Procedural WebAudio sound effects + ambient music loop. No audio files.
let ctx = null, master, musicGain, sfxGain, noiseBuf, musicTimer = null, nextNoteTime = 0, step = 0;
let settings = { master: 0.8, music: 0.5, sfx: 0.8, muted: false };

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.connect(ctx.destination);
  musicGain = ctx.createGain(); musicGain.connect(master);
  sfxGain = ctx.createGain(); sfxGain.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVolumes(); startMusic();
}
// v1.117.3 soundtrack hooks (src/game/music.js): the music bus, and stopping the old procedural loop once a real track plays.
export function getMusicBus() { return ctx && ctx.state !== 'closed' ? { ctx, musicGain } : null; }
export function getSfxBus() { return ctx && ctx.state !== 'closed' ? { ctx, out: sfxGain } : null; } // v1.120.23d Goku voice + SFX files play on the SFX bus
export function stopProcMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } procOff = true; }
let procOff = false;
export function setAudioSettings(s) { settings = { ...settings, ...s }; applyVolumes(); }
function applyVolumes() {
  if (!ctx) return; const t = ctx.currentTime;
  master.gain.setTargetAtTime(settings.muted ? 0 : settings.master, t, 0.05);
  musicGain.gain.setTargetAtTime(settings.music * 0.35, t, 0.05);
  sfxGain.gain.setTargetAtTime(settings.sfx, t, 0.05);
}

function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
function tone(type, f0, f1, dur, vol = 0.3, delay = 0, dest = sfxGain) {
  if (!ctx) return; const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
  env(g, t, 0.005, vol, dur); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, f0, f1, q = 1, vol = 0.3, type = 'bandpass', delay = 0) {
  if (!ctx) return; const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t + dur);
  const g = ctx.createGain(); env(g, t, 0.005, vol, dur);
  s.connect(f).connect(g).connect(sfxGain); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}

export const synth = { tone: (...a) => tone(...a), noise: (...a) => noise(...a) }; // v1.118 clan pack chunks build their own procedural sounds
export const sfx = {
  swing() { noise(0.14, 2500, 700, 1.5, 0.25); },
  heavy() { noise(0.28, 1800, 300, 1.2, 0.35); tone('sine', 140, 60, 0.25, 0.25); },
  hit() { tone('square', 180, 60, 0.12, 0.22); noise(0.08, 1200, 400, 1, 0.3); },
  crit() { tone('square', 320, 80, 0.16, 0.25); noise(0.12, 3000, 600, 1, 0.35); tone('triangle', 1200, 1800, 0.12, 0.12, 0.02); },
  block() { tone('triangle', 900, 700, 0.1, 0.2); tone('square', 1300, 1100, 0.06, 0.08); },
  hurt() { tone('sawtooth', 220, 110, 0.18, 0.15); },
  dodge() { noise(0.2, 600, 3000, 0.8, 0.22); },
  jump() { tone('sine', 300, 600, 0.12, 0.15); },
  land() { noise(0.08, 400, 120, 1, 0.2, 'lowpass'); },
  fire() { noise(0.7, 900, 150, 0.7, 0.45, 'lowpass'); tone('sawtooth', 110, 55, 0.6, 0.12); },
  boom() { noise(0.6, 600, 60, 0.6, 0.6, 'lowpass'); tone('sine', 90, 30, 0.5, 0.4); },
  wind() { noise(0.5, 400, 3200, 4, 0.35); noise(0.4, 3200, 800, 6, 0.2, 'bandpass', 0.1); },
  poof() { noise(0.35, 1500, 200, 0.6, 0.35, 'lowpass'); tone('sine', 500, 200, 0.2, 0.1); },
  throwStar() { noise(0.18, 4000, 2500, 8, 0.15); },
  spiral() { tone('sawtooth', 200, 800, 0.8, 0.12); noise(0.9, 800, 4000, 3, 0.3); },
  shadow() { tone('sine', 120, 50, 0.9, 0.3); tone('triangle', 240, 100, 0.9, 0.1); },
  heal() { [523, 659, 784, 1046].forEach((f, i) => tone('sine', f, f, 0.25, 0.12, i * 0.07)); },
  bone() { tone('square', 600, 200, 0.12, 0.12); tone('square', 500, 150, 0.12, 0.12, 0.08); noise(0.2, 2000, 400, 2, 0.25); },
  coin() { tone('square', 988, 988, 0.08, 0.12); tone('square', 1319, 1319, 0.25, 0.12, 0.08); },
  pickup() { tone('sine', 660, 1320, 0.18, 0.18); },
  sparkle() { [1568, 2093, 2637, 3136].forEach((f, i) => tone('sine', f, f * 1.02, 0.14, 0.05, i * 0.06)); }, // v1.117 event crate shimmer
  ui() { tone('triangle', 700, 900, 0.05, 0.12); },
  error() { tone('square', 200, 150, 0.15, 0.12); },
  levelup() { [392, 523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.3, 0.16, i * 0.09)); },
  rankup() { [262, 330, 392, 523, 659, 784].forEach((f, i) => { tone('sawtooth', f, f, 0.5, 0.08, i * 0.11); tone('sine', f * 2, f * 2, 0.4, 0.08, i * 0.11); }); },
  boss() { tone('sawtooth', 55, 55, 1.6, 0.25); tone('sawtooth', 58, 58, 1.6, 0.2); noise(1.4, 200, 60, 1, 0.3, 'lowpass'); [0, 0.5, 1.0].forEach(d => tone('sine', 80, 40, 0.3, 0.4, d)); },
  quest() { [523, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.22, 0.14, i * 0.1)); },
};

// Ambient music: pentatonic plucks over a drone, scheduled with lookahead.
const SCALE = [0, 2, 5, 7, 9, 12, 14, 17, 19];
const PATTERN = [0, -1, 4, 2, -1, 3, 5, -1, 4, -1, 2, 1, 0, -1, -1, -1, 2, -1, 5, 4, -1, 6, 5, -1, 4, 3, 2, -1, 1, -1, -1, -1];
const BASS = [45, 45, 41, 43];
function pluck(freq, t, vol) {
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = freq; o2.frequency.value = freq * 2.01;
  f.type = 'lowpass'; f.frequency.setValueAtTime(3500, t); f.frequency.exponentialRampToValueAtTime(400, t + 0.6);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
  o.connect(f); o2.connect(f); f.connect(g).connect(musicGain); o.start(t); o2.start(t); o.stop(t + 1.2); o2.stop(t + 1.2);
}
function pad(midi, t, dur) {
  const freq = 440 * Math.pow(2, (midi - 69) / 12);
  for (const det of [-6, 6]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = det; f.type = 'lowpass'; f.frequency.value = 500;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(musicGain); o.start(t); o.stop(t + dur + 0.1);
  }
}
function startMusic() {
  if (musicTimer || procOff) return; nextNoteTime = ctx.currentTime + 0.2;
  const stepDur = 0.32;
  musicTimer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    while (nextNoteTime < ctx.currentTime + 0.5) {
      const i = step % PATTERN.length;
      if (i % 8 === 0) pad(BASS[(step / 8 | 0) % BASS.length], nextNoteTime, stepDur * 8.5);
      const n = PATTERN[i];
      if (n >= 0) pluck(440 * Math.pow(2, (57 + SCALE[n] - 69) / 12), nextNoteTime, 0.09);
      if (i % 4 === 2) { // soft taiko
        const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, nextNoteTime); o.frequency.exponentialRampToValueAtTime(45, nextNoteTime + 0.2);
        g.gain.setValueAtTime(0.0001, nextNoteTime); g.gain.exponentialRampToValueAtTime(0.12, nextNoteTime + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, nextNoteTime + 0.3);
        o.connect(g).connect(musicGain); o.start(nextNoteTime); o.stop(nextNoteTime + 0.35);
      }
      nextNoteTime += stepDur; step++;
    }
  }, 120);
}

// ---- Rin clan sounds (synthesized) ----
Object.assign(sfx, {
  rinPulse() { tone('sine', 220, 880, 0.5, 0.18); tone('triangle', 660, 1320, 0.4, 0.08, 0.05); noise(0.6, 3000, 600, 6, 0.12); },
  rinBlink() { tone('sine', 1400, 300, 0.12, 0.14); noise(0.12, 6000, 1500, 3, 0.18); },
  rinChain() { for (let i = 0; i < 5; i++) tone('square', 900 - i * 90, 700 - i * 90, 0.05, 0.08, i * 0.05); noise(0.3, 2000, 400, 2, 0.2); },
  rinDominion() { tone('sawtooth', 80, 160, 1.0, 0.16); tone('sine', 320, 120, 0.9, 0.14); noise(1.0, 300, 2400, 2, 0.2); },
  rinMirror() { [1046, 1318, 1568].forEach((f, i) => tone('sine', f, f * 1.01, 0.5, 0.08, i * 0.04)); noise(0.3, 8000, 4000, 8, 0.08); },
  rinRift() { tone('sine', 60, 30, 0.9, 0.3); tone('sawtooth', 300, 40, 0.7, 0.1); noise(0.8, 200, 3000, 1.5, 0.25); },
  rinCharge() { tone('sawtooth', 110, 440, 0.8, 0.12); tone('sine', 55, 110, 0.8, 0.2); },
  rinBlast() { noise(1.2, 1200, 40, 0.5, 0.7, 'lowpass'); tone('sine', 70, 25, 1.0, 0.5); tone('sawtooth', 140, 35, 0.8, 0.15); },
  rinJudgment() { [262, 330, 392, 523].forEach((f, i) => { tone('sine', f, f, 1.6, 0.09, i * 0.08); tone('triangle', f * 2, f * 2, 1.2, 0.04, i * 0.08); }); noise(1.5, 4000, 300, 1, 0.15, 'bandpass', 0.6); },
  rinPillar() { noise(0.5, 2500, 150, 0.8, 0.35, 'lowpass'); tone('sine', 120, 40, 0.4, 0.25); },
  rinAwaken() { [196, 247, 294, 392, 494, 587].forEach((f, i) => tone('sine', f, f, 0.9, 0.09, i * 0.12)); tone('sine', 98, 98, 1.6, 0.18); },
  // Divine Origin: a rising choir-like stack (detuned sines with vibrato), sub drone and shimmer
  originStart() {
    if (!ctx) return; const t = ctx.currentTime;
    [146.8, 220, 293.7, 349.2, 440, 587.3].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f; lfo.frequency.value = 5 + i * 0.3; lg.gain.value = f * 0.012; lfo.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.6 + i * 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
      o.connect(g).connect(sfxGain); o.start(t); lfo.start(t); o.stop(t + 2.7); lfo.stop(t + 2.7);
    });
    tone('sine', 55, 41, 2.4, 0.3); noise(2.2, 800, 9000, 2, 0.12);
  },
  originPulse() { tone('sine', 73, 55, 0.5, 0.18); tone('triangle', 587, 587, 0.25, 0.03, 0.05); },
  originEnd() { [587, 440, 349, 220].forEach((f, i) => tone('sine', f, f * 0.98, 0.4, 0.06, i * 0.09)); },
  realmEnter() { tone('sine', 110, 55, 1.6, 0.25); noise(1.6, 600, 120, 1, 0.2, 'lowpass'); },
  growl() { tone('sawtooth', 70, 50, 0.8, 0.16); noise(0.8, 300, 120, 2, 0.25, 'lowpass'); },
  rollTick() { tone('square', 1200, 1200, 0.025, 0.06); },
  rollReveal(t) { const base = { Common: 392, Uncommon: 440, Rare: 523, Epic: 587, Legendary: 587, Mythical: 659, Secret: 698, Celestial: 784 }[t] || 440; [1, 1.25, 1.5].forEach((m, i) => tone('triangle', base * m, base * m, 0.35, 0.12, i * 0.08)); },
  // v1.116 Ryukami (celestial): bright bell harmonics over a deep drone
  celCast() { [784, 1175, 1568].forEach((f, i) => tone('sine', f, f * 1.01, 0.5, 0.07, i * 0.04)); noise(0.35, 6000, 2500, 3, 0.08); },
  celBeam() { tone('sawtooth', 220, 880, 0.5, 0.08); tone('sine', 1320, 660, 0.7, 0.08); noise(0.6, 4000, 900, 2, 0.12); },
  celChains() { [1046, 1318, 1046, 1568].forEach((f, i) => tone('triangle', f, f, 0.18, 0.08, i * 0.07)); noise(0.3, 3000, 6000, 6, 0.08); },
  celWarp() { tone('sine', 1600, 120, 0.4, 0.15); tone('sine', 90, 400, 0.5, 0.12, 0.25); noise(0.4, 8000, 400, 2, 0.1); },
  celGravity() { tone('sine', 60, 30, 1.4, 0.3); tone('sawtooth', 110, 55, 1.2, 0.06); noise(1.2, 400, 120, 1, 0.15); },
  celAwaken() { [130.8, 196, 261.6, 329.6, 392, 523.3, 659.3, 784].forEach((f, i) => { tone('sine', f, f, 2.4, 0.07, i * 0.11); tone('triangle', f * 2, f * 2, 1.6, 0.025, i * 0.11 + 0.05); }); tone('sine', 49, 49, 3.2, 0.3); noise(2.6, 9000, 2500, 5, 0.1, 'bandpass', 0.4); },
  celDomain() { [65.4, 98, 130.8, 196, 261.6, 392, 523.3].forEach((f, i) => tone('sine', f, f * 1.005, 4, 0.08, i * 0.2)); noise(3.5, 300, 9000, 0.8, 0.12); tone('sine', 1046, 2093, 2.5, 0.05, 1.5); },
  rollMythic() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => { tone('sine', f, f, 1.2, 0.1, i * 0.09); tone('triangle', f / 2, f / 2, 1.0, 0.05, i * 0.09); }); noise(1.8, 9000, 3000, 4, 0.12); tone('sine', 65, 65, 2.2, 0.25); },
});

// v1.117.1 Vex speech: one decoded voice file played through the master bus (so Mute / Master volume apply), music ducked while it speaks.
const voiceBufs = {};
export function audioRunning() { return !!ctx && ctx.state === 'running'; }
export function loadVoice(url) {
  if (!voiceBufs[url]) voiceBufs[url] = fetch(url).then(r => { if (!r.ok) throw new Error('voice ' + r.status); return r.arrayBuffer(); }).catch(e => { delete voiceBufs[url]; throw e; });
  return voiceBufs[url];
}
export async function playVoice(url) {
  if (!ctx) initAudio(); if (!ctx) throw new Error('no audio');
  const ab = await loadVoice(url);
  const buf = await new Promise((res, rej) => ctx.decodeAudioData(ab.slice(0), res, rej));
  const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; g.gain.value = 1.15; src.connect(g).connect(master);
  const t0 = ctx.currentTime + 0.05; src.start(t0);
  musicGain.gain.setTargetAtTime(settings.music * 0.35 * 0.12, ctx.currentTime, 0.15);
  let done = false; const fin = () => { if (done) return; done = true; try { src.disconnect(); g.disconnect(); } catch (e) { /* already gone */ } applyVolumes(); };
  src.onended = fin;
  return { dur: buf.duration, time: () => ctx.currentTime - t0, stop: () => { try { src.stop(); } catch (e) { /* not started */ } fin(); } };
}

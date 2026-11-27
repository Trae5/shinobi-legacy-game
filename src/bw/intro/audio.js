// v1.120.29t Bleach intro score: everything synthesized with WebAudio (no samples, no voice). score(ctx, dest, at, from, vol) schedules every
// cue from story time `from` on (so a replay that starts mid-way, or the offline render for the preview video, hear the same thing).
import { CUE } from './cues.js';
export function score(ctx, dest, at, from, vol, LEN) {
  const T0 = (t) => at + (t - from); const master = ctx.createGain(); master.gain.value = vol; master.connect(dest);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2; comp.connect(master);
  const out = comp; const sr = ctx.sampleRate;
  const nb = ctx.createBuffer(1, sr * 2, sr); { const d = nb.getChannelData(0); let s = 12345; for (let i = 0; i < d.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; } }
  const ok = (t, dur) => t + dur > from - 0.01; // skip cues that already ended
  function env(g, t, a, dur, peak, curve = 'exp') { const w = Math.max(T0(t), ctx.currentTime); g.gain.setValueAtTime(0.0001, w); g.gain.linearRampToValueAtTime(peak, w + a); if (curve === 'lin') g.gain.linearRampToValueAtTime(0.0001, w + dur); else g.gain.exponentialRampToValueAtTime(0.0001, w + dur); return w; }
  function tone(t, dur, o) { if (!ok(t, dur)) return; const os = ctx.createOscillator(); os.type = o.type || 'sine'; const g = ctx.createGain(); let node = os;
    const w = Math.max(T0(t), ctx.currentTime); os.frequency.setValueAtTime(o.f, w); if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, w + (o.ft || dur)); if (o.det) os.detune.value = o.det;
    if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; os.connect(f); node = f; }
    node.connect(g); g.connect(o.dst || out); env(g, t, o.a || 0.005, dur, o.g || 0.2, o.curve); os.start(w); os.stop(w + dur + 0.05); }
  function noise(t, dur, o) { if (!ok(t, dur)) return; const src = ctx.createBufferSource(); src.buffer = nb; src.loop = true; const f = ctx.createBiquadFilter(); f.type = o.type || 'lowpass'; const w = Math.max(T0(t), ctx.currentTime);
    f.frequency.setValueAtTime(o.f || 800, w); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, w + dur); f.Q.value = o.q || 0.7; const g = ctx.createGain(); src.connect(f); f.connect(g); g.connect(o.dst || out);
    env(g, t, o.a || 0.005, dur, o.g || 0.2, o.curve); src.start(w, (t * 0.37) % 1.5); src.stop(w + dur + 0.05); }
  // ---- instruments ----
  const shing = (t, g = 0.3, p = 1) => { noise(t, 0.05, { type: 'highpass', f: 3500, g: g * 1.2 }); for (const [f, d] of [[2310, 0.9], [3170, 0.7], [4460, 0.55], [5910, 0.4], [1480, 0.5]]) tone(t, d, { f: f * p, g: g * 0.22, type: 'sine' }); tone(t, 0.12, { f: 900 * p, f2: 300, g: g * 0.4, type: 'triangle' }); };
  const clang = (t, g = 0.5) => { shing(t, g, 0.82); tone(t, 0.25, { f: 180, f2: 60, g: g * 0.6 }); noise(t, 0.18, { f: 2400, f2: 600, g: g * 0.5, type: 'bandpass', q: 1.2 }); };
  const whoosh = (t, dur = 0.35, g = 0.18, up = 1) => noise(t, dur, { type: 'bandpass', f: up ? 400 : 2600, f2: up ? 2800 : 300, q: 1.4, g, a: dur * 0.45, curve: 'lin' });
  const boom = (t, g = 0.8, dur = 2.2) => { tone(t, dur, { f: 70, f2: 24, ft: dur * 0.7, g }); noise(t, dur * 0.8, { f: 900, f2: 90, g: g * 0.7 }); noise(t, 0.08, { type: 'highpass', f: 1500, g: g * 0.4 }); };
  const taiko = (t, g = 0.6) => { tone(t, 0.55, { f: 118, f2: 50, g }); noise(t, 0.09, { f: 1100, g: g * 0.3 }); };
  const pluck = (t, f, g = 0.07) => { tone(t, 1.6, { f, g, type: 'triangle', a: 0.003 }); tone(t, 0.6, { f: f * 2, g: g * 0.35, type: 'sine', a: 0.002 }); tone(t, 0.25, { f: f * 3.01, g: g * 0.2, a: 0.002 }); };
  const bell = (t, g = 0.12) => { for (const [f, d, k] of [[196, 6, 1], [392.5, 4.5, 0.5], [529, 3.6, 0.42], [783, 2.6, 0.25], [1047, 1.8, 0.16]]) tone(t, d, { f, g: g * k, a: 0.004 }); };
  function pad(t0, t1, freqs, g, lp = 900, type = 'sawtooth') { if (!ok(t0, t1 - t0)) return; const gn = ctx.createGain(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.connect(gn); gn.connect(out);
    const w0 = Math.max(T0(t0), ctx.currentTime), w1 = Math.max(T0(t1), w0 + 0.05); gn.gain.setValueAtTime(0.0001, w0); gn.gain.linearRampToValueAtTime(g, Math.min(w1, w0 + Math.min(1.2, (t1 - t0) * 0.4))); gn.gain.setValueAtTime(g, Math.max(w0, w1 - 0.6)); gn.gain.linearRampToValueAtTime(0.0001, w1);
    for (const fr of freqs) for (const dt of [-7, 6]) { const os = ctx.createOscillator(); os.type = type; os.frequency.value = fr; os.detune.value = dt; os.connect(f); os.start(w0); os.stop(w1 + 0.1); } return f; }
  function bed(t0, t1, o) { if (!ok(t0, t1 - t0)) return; const src = ctx.createBufferSource(); src.buffer = nb; src.loop = true; const f = ctx.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.value = o.f; f.Q.value = o.q || 0.7; const g = ctx.createGain();
    const w0 = Math.max(T0(t0), ctx.currentTime), w1 = Math.max(T0(t1), w0 + 0.05); g.gain.setValueAtTime(0.0001, w0); g.gain.linearRampToValueAtTime(o.g, w0 + (o.a || 1)); g.gain.setValueAtTime(o.g, Math.max(w0, w1 - (o.r || 0.8))); g.gain.linearRampToValueAtTime(0.0001, w1);
    if (o.f2) { f.frequency.setValueAtTime(o.f, w0); f.frequency.linearRampToValueAtTime(o.f2, w1); } src.connect(f); f.connect(g); g.connect(out); src.start(w0); src.stop(w1 + 0.1); }
  // ---- the score ----
  const C = CUE;
  bed(0, C.gateOpen + 1, { f: 420, g: 0.06, a: 1.5 }); // night wind
  bell(0.5, 0.1); bell(3.4, 0.07);
  const PENT = [146.8, 174.6, 196, 220, 261.6, 293.7, 349.2]; // D minor pentatonic koto motif
  [[0.9, 3], [1.35, 4], [1.8, 2], [2.5, 3], [2.95, 1], [3.6, 0], [4.2, 2], [4.65, 4], [5.1, 5], [5.9, 3]].forEach(([t, i]) => pluck(t, PENT[i]));
  pad(0.2, C.pressure + 0.5, [73.4, 110, 146.8], 0.035, 600);
  // gate: creak + shimmer + light roar
  noise(C.gateOpen, 1.8, { type: 'bandpass', f: 220, f2: 520, q: 6, g: 0.08, a: 0.4 }); for (const [f, d] of [[880, 0], [1318, 0.15], [1760, 0.3], [2637, 0.45]]) tone(C.gateOpen + 0.5 + d, 2.4, { f, g: 0.03, a: 0.5 });
  bed(C.gateOpen + 0.6, C.pressure, { f: 900, f2: 2400, type: 'bandpass', q: 0.8, g: 0.07, a: 1 });
  whoosh(C.gateOpen + 1.2, 1.2, 0.08); taiko(C.gateOpen + 2.2, 0.45);
  // spiritual pressure: the sub drone, the boom, rumble, cracks
  tone(C.pressure - 0.5, 4.8, { f: 38, f2: 30, g: 0.5, a: 0.6, curve: 'lin' }); boom(C.pressure, 0.75, 3);
  bed(C.pressure, C.clash0, { f: 140, g: 0.28, a: 0.3, r: 0.5 }); bed(C.pressure + 0.2, C.clash0, { f: 1800, type: 'bandpass', q: 3, g: 0.04, a: 1 });
  for (let i = 0; i < 9; i++) noise(C.pressure + 0.12 + i * 0.19 + (i % 3) * 0.05, 0.07, { type: 'highpass', f: 2200, g: 0.16 });
  pad(C.pressure + 0.3, C.clash0, [55, 58.3, 82.4], 0.05, 380);
  // the fight: drums + clashes
  taiko(C.clash0 - 0.4, 0.7); taiko(C.clash0 - 0.15, 0.5); for (let t = C.clash0, i = 0; t < C.shikai; t += 0.245, i++) { if (i % 4 === 0) taiko(t, 0.62); else if (i % 4 === 2) taiko(t, 0.38); noise(t, 0.035, { type: 'highpass', f: 6500, g: i % 2 ? 0.04 : 0.07 });
    tone(t, 0.2, { f: [73.4, 73.4, 87.3, 73.4, 110, 98, 87.3, 65.4][i % 8], g: 0.1, type: 'sawtooth', lp: 520 }); }
  for (const w of C.whooshes) whoosh(w, 0.28, 0.16);
  for (const [t, big] of C.clashes) big ? clang(t, 0.6) : shing(t, 0.36);
  bed(C.lock, C.lock + 1.5, { f: 3000, type: 'bandpass', q: 8, g: 0.06, a: 0.1, r: 0.3 }); // blade grind
  // shikai: fire roar + sting
  whoosh(C.shikai + 0.2, 0.6, 0.12); bed(C.shikai + 0.6, C.bankai0, { f: 500, f2: 1600, type: 'bandpass', q: 0.9, g: 0.16, a: 0.6, r: 0.5 });
  for (let i = 0; i < 26; i++) noise(C.shikai + 0.7 + i * 0.09 + (i * 0.37 % 0.05), 0.03, { type: 'highpass', f: 3000, g: 0.06 });
  boom(C.shikaiFlash, 0.5, 1.6); for (const [f, d] of [[293.7, 0], [349.2, 0.02], [440, 0.04], [587.3, 0.06]]) tone(C.shikaiFlash, 1.4, { f, g: 0.06, type: 'sawtooth', lp: 1800, a: 0.01 });
  // bankai: the build, the hit, the pillar roar, the chord
  bed(C.bankai0, C.bankaiHit, { f: 200, f2: 2600, type: 'bandpass', q: 1.2, g: 0.12, a: 1.2, r: 0.1 }); tone(C.bankai0, C.bankaiHit - C.bankai0, { f: 60, f2: 240, g: 0.12, type: 'sawtooth', lp: 800, a: 1, curve: 'lin' });
  boom(C.bankaiHit, 1, 3.4); noise(C.bankaiHit, 0.25, { type: 'highpass', f: 2000, g: 0.5 }); whoosh(C.bankaiHit + 0.05, 0.9, 0.25, 0);
  bed(C.bankaiHit, C.reveal + 0.6, { f: 300, f2: 120, g: 0.26, a: 0.05, r: 0.8 }); bed(C.bankaiHit, C.reveal, { f: 2000, type: 'bandpass', q: 0.6, g: 0.08, a: 0.1 });
  pad(C.bankaiHit, C.slash + 0.3, [73.4, 110, 146.8, 174.6, 220], 0.06, 1400);
  for (const [f, d] of [[146.8, 0], [220, 0.01], [293.7, 0.02], [349.2, 0.03]]) tone(C.slam, 2.2, { f, g: 0.08, type: 'sawtooth', lp: 2200, a: 0.01 }); taiko(C.slam, 0.9); boom(C.slam, 0.5, 1.4);
  // the crescent slash
  tone(C.charge, C.slash - C.charge, { f: 120, f2: 900, g: 0.08, type: 'sawtooth', lp: 1500, a: 0.5, curve: 'lin' }); bed(C.charge, C.slash, { f: 600, f2: 3000, type: 'bandpass', q: 2, g: 0.08, a: 0.5, r: 0.05 });
  whoosh(C.slash - 0.05, 0.5, 0.3, 0); shing(C.slash, 0.4, 0.7); bed(C.slash, C.impact, { f: 700, f2: 300, type: 'bandpass', q: 1, g: 0.18, a: 0.05, r: 0.05 });
  boom(C.impact, 1, 3); noise(C.impact, 0.3, { type: 'highpass', f: 1800, g: 0.45 });
  // landing + title
  bed(C.impact + 1, LEN, { f: 380, g: 0.05, a: 2 }); whoosh(C.fall, C.land - C.fall, 0.2, 1); tone(C.fall, C.land - C.fall, { f: 300, f2: 1400, g: 0.04, a: 0.4, curve: 'lin' });
  boom(C.land, 0.85, 2.4); for (let i = 0; i < 10; i++) noise(C.land + 0.25 + i * 0.13, 0.05, { f: 1800, g: 0.07 });
  taiko(C.title, 0.9); taiko(C.title + 0.3, 0.6); pad(C.title, LEN, [73.4, 110, 146.8, 220], 0.07, 1200);
  for (const [f, d] of [[587.3, 0], [880, 0.5], [1174.7, 1]]) tone(C.tag + d, 2.4, { f, g: 0.035, a: 0.2 }); bell(C.title + 0.05, 0.12);
  const w = Math.max(T0(Math.max(from, LEN - 1.8)), ctx.currentTime); master.gain.setValueAtTime(vol, w); master.gain.linearRampToValueAtTime(0.0001, Math.max(w + 0.1, T0(LEN)));
  return master;
}

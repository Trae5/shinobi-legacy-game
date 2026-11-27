// v1.121.0 the release cinematic system: one timeline drives the player's release animation (pose.js reads the phase), the timed VFX,
// the SFX layers and the spoken call. Shikai uses it now (every release in the world, and the awakening after the spirit fight).
// Bankai (a later phase) reuses it with its own bigger timeline below and a yelled "Bankai!" line; it is data only here, nothing calls it yet.
export const TIMELINES = {
  shikai: { dur: 2.3, phases: [['stance', 0], ['draw', 0.4], ['raise', 0.95], ['call', 1.15], ['burst', 1.6], ['pose', 1.75]], voiceAt: 1.05, burstAt: 1.6, pillar: 26, ring: 9 },
  // later: Bankai, a longer charge, a yelled call, a far bigger burst and a full-body transformation
  bankai: { dur: 4.2, phases: [['stance', 0], ['draw', 0.6], ['raise', 1.6], ['call', 2.2], ['burst', 2.9], ['pose', 3.2]], voiceAt: 2.1, burstAt: 2.9, pillar: 80, ring: 22, line: 'Bankai!', later: true },
};
export function phaseAt(tl, t) { let p = tl.phases[0][0], k = 0, s0 = 0; for (let i = 0; i < tl.phases.length; i++) if (t >= tl.phases[i][1]) { p = tl.phases[i][0]; s0 = tl.phases[i][1]; const s1 = i + 1 < tl.phases.length ? tl.phases[i + 1][1] : tl.dur; k = Math.min(1, (t - s0) / Math.max(0.01, s1 - s0)); } return { p, k }; }
// procedural SFX layers for a release: the charge hum under the draw, the burst, and one layer per Shikai type
export function chargeSfx(D, tl) { const d = tl.burstAt; D.synth.tone('sine', 70, 230, d, 0.16); D.synth.tone('triangle', 140, 460, d, 0.05); D.synth.noise(d, 300, 2400, 1, 0.1); }
export function burstSfx(D, type) {
  const S = D.synth; D.sfx.boom(); S.tone('sine', 120, 38, 0.9, 0.3); S.noise(0.6, 2500, 200, 1, 0.3);
  if (type === 'fire') { S.noise(1.6, 900, 180, 0.7, 0.35); S.noise(0.9, 3000, 600, 1, 0.12); }
  else if (type === 'lightning') { for (let i = 0; i < 7; i++) setTimeout(() => { S.noise(0.07, 9000, 3000, 3, 0.22); S.tone('square', 2200 - i * 180, 300, 0.06, 0.05); }, i * 70 + Math.random() * 40); }
  else if (type === 'water') { S.noise(1.4, 400, 1800, 1.5, 0.28); S.noise(1.2, 1800, 500, 1.2, 0.18); }
  else if (type === 'speed') { S.noise(1.0, 600, 6000, 1.2, 0.26); S.noise(0.8, 6000, 900, 1.6, 0.14); }
  else if (type === 'ice') { S.noise(0.5, 7000, 4000, 4, 0.16); for (let i = 0; i < 5; i++) setTimeout(() => S.tone('sine', 2600 + i * 400, 3200 + i * 300, 0.18, 0.05), i * 90); }
  else if (type === 'gravity') { S.tone('sine', 60, 28, 1.6, 0.35); S.noise(1.2, 160, 60, 0.8, 0.3); }
  else if (type === 'shadow') { S.noise(1.4, 500, 90, 0.8, 0.28); S.tone('sawtooth', 90, 55, 1.2, 0.06); }
  else if (type === 'blood') { S.tone('sawtooth', 110, 70, 0.9, 0.08); S.noise(0.8, 700, 200, 2, 0.22); setTimeout(() => S.tone('sine', 80, 60, 0.3, 0.25), 250); }
  else if (type === 'illusion') { for (let i = 0; i < 6; i++) setTimeout(() => S.tone('sine', 880 * (1 + i * 0.25), 660 * (1 + i * 0.2), 0.35, 0.05), i * 80); S.noise(1.0, 3000, 5000, 2, 0.08); }
  else if (type === 'spatial') { S.tone('sine', 300, 1600, 0.25, 0.1); S.tone('sine', 1600, 300, 0.4, 0.08); S.noise(0.5, 4000, 1200, 3, 0.15); }
}
// the spoken call: the pre-voiced take for this release phrase, through the game's master bus (Mute / Master volume apply). Text-only when it cannot play.
export function voiceUrl(zp, base) { const u = new URL(`_a/bw/rel_${zp.type}_${zp.relIx | 0}.mp3`, base); u.search = new URL(base).search; return u.href; }
export function speak(D, zp, base) { if (!D.playVoice || zp.relIx == null) return Promise.resolve(null); try { return D.playVoice(voiceUrl(zp, base)).catch(() => null); } catch (e) { return Promise.resolve(null); } }
export function preload(zp, base) { try { fetch(voiceUrl(zp, base)).catch(() => {}); } catch (e) {} }

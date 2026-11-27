// v1.120.24d Goku Clan power-up vocals + SFX (no spoken words). Real audio files (wordless power-up vocals (grunts, breaths, screams) + layered effects, mixed to each cinematic's
// timeline) live on the assets host under gk_sfx2/ and are fetched with the lazy gk chunk: tr<form>.mp3 is one transformation's whole
// soundtrack (prep grunt -> rising roar -> release yell + shockwave), aura_<kind>.mp3 a quiet seamless loop while a form is held.
// Everything plays through the game's SFX bus, so Master / SFX volume and Mute in Settings apply. If a file is missing or the audio
// context is not running yet, start() says so and the caller keeps its old synthesized sounds.
export const GK_REL = [0.25, 3.4, 3.6, 7.0, 4.8, 4.4, 5.2]; // completion time per form in its cinematic (CINE[f].rel), where the quick version starts
const AURA_OF = [null, 'gold', 'bolt', 'bolt', 'god', 'bolt', 'ui'];
const AURA_DB = [0, 0.32, 0.36, 0.4, 0.42, 0.38, 0.5];
const FILES = ['tr0', 'tr1', 'tr2', 'tr3', 'tr4', 'tr5', 'tr6', 'aura_gold', 'aura_bolt', 'aura_god', 'aura_ui'];
export function mkAudio(D) {
  const raw = {}, buf = {}; let started = false, cur = null, loop = null, ctxSeen = null;
  const bus = () => { try { const b = D.sfxBus && D.sfxBus(); return b && b.ctx && b.ctx.state === 'running' ? b : null; } catch (e) { return null; } };
  const url = (n) => { try { return new URL(n + '.mp3?v=' + (D.VERSION || ''), D.sfxBase || 'gk_sfx2/').href; } catch (e) { return null; } };
  function preload() { if (started) return; started = true;
    for (const n of FILES) { const u = url(n); if (!u) continue; raw[n] = fetch(u).then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); }).catch(() => { delete raw[n]; return null; }); } }
  function decode(n) { const b = bus(); if (!b) return null; if (ctxSeen !== b.ctx) { ctxSeen = b.ctx; for (const k in buf) delete buf[k]; }
    if (buf[n]) return buf[n]; if (!raw[n]) return null;
    buf[n] = raw[n].then(ab => ab ? new Promise((res) => b.ctx.decodeAudioData(ab.slice(0), res, () => res(null))) : null);
    buf[n].then(x => { buf[n] = x ? Promise.resolve(x) : null; buf[n + '!'] = x; }); return buf[n]; }
  const ready = (n) => { decode(n); return buf[n + '!'] || null; };
  function play(n, off, gain = 1) { const b = bus(), ab = ready(n); if (!b || !ab || off >= ab.duration - 0.05) return null;
    const s = b.ctx.createBufferSource(), g = b.ctx.createGain(); s.buffer = ab; g.gain.value = gain; s.connect(g).connect(b.out); const t0 = b.ctx.currentTime + 0.01; s.start(t0, Math.max(0, off));
    const o = { s, g, t0, off: Math.max(0, off), ctx: b.ctx, pos: () => b.ctx.currentTime - t0 + o.off }; s.onended = () => { try { s.disconnect(); g.disconnect(); } catch (e) {} if (cur === o) cur = null; }; return o; }
  function stop(o, fade = 0.12) { if (!o) return; try { const t = o.ctx.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + fade); o.s.stop(t + fade + 0.02); } catch (e) {} }
  // a transformation: the cinematic plays the whole track from 0; the quick one (cinematic off / out of ki) starts so its yell lands on the quick release
  function start(tr) { preload(); for (const n of FILES) decode(n); stop(cur); cur = null; const f = tr.to;
    const off = f === 0 ? 0 : tr.cine ? 0 : Math.max(0, GK_REL[f] - (tr.C.rel || 0.8)); const o = play('tr' + f, off); if (!o) return false;
    cur = o; tr.gkA = o; return true; }
  // keep sound and picture together: Skip (or a seek) jumps the cinematic forward and the track jumps with it
  function sync(tr, dt) { const o = tr.gkA; if (!o || !tr.cine || o !== cur) return; const p = o.pos();
    if (tr.t - p > 0.3) { stop(o, 0.05); const n = play('tr' + tr.to, tr.t); if (n) { cur = n; tr.gkA = n; } }
    else if (dt > 0 && p - tr.t > 0.03 && p - tr.t < 1.0) tr.t = p; } // a slow frame rate (the cinematic clock caps each step) catches the picture up to the sound
  function cut() { stop(cur); cur = null; }
  // aura loop: fades in while a form is held, out when it drops (or a cinematic / menu takes over)
  let warmCtx = null;
  function aura(f, dt) { const k = f ? AURA_OF[f] : null; if (started) { const b = bus(); if (b && warmCtx !== b.ctx) { warmCtx = b.ctx; for (const n of FILES) decode(n); } }
    if (loop && loop.k !== k) { stop(loop, 0.5); loop = null; }
    if (!k) return; if (!loop) { const b = bus(), ab = ready('aura_' + k); if (!b || !ab) return; const s = b.ctx.createBufferSource(), g = b.ctx.createGain(); s.buffer = ab; s.loop = true; s.loopStart = 0.03; s.loopEnd = ab.duration - 0.03;
      g.gain.value = 0; s.connect(g).connect(b.out); s.start(); g.gain.setTargetAtTime(AURA_DB[f], b.ctx.currentTime, 0.4); loop = { k, s, g, ctx: b.ctx }; } }
  return { preload, start, sync, cut, aura, ready: (n) => !!ready(n), playing: () => !!cur, pos: () => cur ? cur.pos() : -1, loopOn: () => loop ? loop.k : null };
}

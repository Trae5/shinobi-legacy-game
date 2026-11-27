// v1.117.3 soundtrack: original per-area music tracks (village / wilds / combat / boss / menu), streamed from the
// shinobi-audio asset site on the first user gesture (never part of first load). Crossfades ~1.5 s between areas,
// debounces combat so it doesn't flicker, pauses when the tab is hidden, falls back to the old procedural loop if
// the files can't load. Volume = Settings → Master × Music (and Mute), same as before.
import { getMusicBus, stopProcMusic } from './audio.js';
import { VILLAGE_R } from '../core/terrain.js';

const VER = 'v1';
const TRACKS = ['village', 'wilds', 'combat', 'boss', 'menu'];
const FADE = 1.5, TRACK_GAIN = 1.8;
const COMBAT_IN = 0.35, COMBAT_OUT = 5, BOSS_OUT = 4, AGGRO_R = 46;
function base() { let b = null; try { b = new URLSearchParams(location.search).get('musicBase') || localStorage.getItem('sl_musicBase'); } catch (e) { /* storage blocked */ } return b || 'https://shinobi-audio.sites.tab.bot/'; }
function pickExt() {
  const a = document.createElement('audio'); const ua = navigator.userAgent || '';
  const safari = /^((?!chrome|android|crios|fxios).)*safari/i.test(ua) || /iP(hone|ad|od)/.test(ua);
  return !safari && a.canPlayType && a.canPlayType('audio/ogg; codecs=opus') === 'probably' ? 'ogg' : 'm4a';
}
export function createMusic(app) {
  const st = { want: 'menu', cur: null, failed: 0, combatT: 0, calmT: 99, bossT: 0, inVillage: true, ext: null, started: false, playing: null, fails: {}, log: [] };
  const raw = {}, dec = {}, decOrder = [], offs = {}; let now = null, fadeOut = [];
  const isTouch = !!app.isTouch; const KEEP = isTouch ? 2 : 3;
  function fetchRaw(name, ext) {
    const k = name + '.' + ext;
    if (!raw[k]) raw[k] = fetch(base() + name + '.' + VER + '.' + ext, { mode: 'cors' }).then(r => { if (!r.ok) throw new Error('music ' + r.status); return r.arrayBuffer(); }).catch(e => { delete raw[k]; throw e; });
    return raw[k];
  }
  function trim(buf) { // skip encoder priming/padding so loop=true is seamless
    const c0 = buf.getChannelData(0), c1 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : c0, sr = buf.sampleRate, lim = Math.min(c0.length >> 2, sr * 0.08 | 0);
    let a = 0; while (a < lim && Math.abs(c0[a]) < 1e-3 && Math.abs(c1[a]) < 1e-3) a++;
    let b = c0.length - 1, stop = c0.length - lim; while (b > stop && Math.abs(c0[b]) < 1e-3 && Math.abs(c1[b]) < 1e-3) b--;
    return [a / sr, (b + 1) / sr];
  }
  async function decode(name) {
    if (dec[name]) { const i = decOrder.indexOf(name); if (i >= 0) decOrder.splice(i, 1); decOrder.push(name); return dec[name]; }
    const bus = getMusicBus(); if (!bus) throw new Error('no audio');
    const exts = st.ext === 'ogg' ? ['ogg', 'm4a'] : ['m4a'];
    let lastErr;
    for (const ext of exts) {
      try {
        const ab = await fetchRaw(name, ext);
        const buf = await new Promise((res, rej) => { const p = bus.ctx.decodeAudioData(ab.slice(0), res, rej); if (p && p.catch) p.catch(rej); });
        buf._loop = trim(buf); dec[name] = buf; decOrder.push(name);
        while (decOrder.length > KEEP) { const old = decOrder.find(n => n !== name && n !== (now && now.name)); if (!old) break; decOrder.splice(decOrder.indexOf(old), 1); delete dec[old]; }
        return buf;
      } catch (e) { lastErr = e; if (ext === 'ogg') st.ext = 'm4a'; }
    }
    throw lastErr;
  }
  function play(name, buf) {
    const bus = getMusicBus(); if (!bus) return; const { ctx } = bus; const t = ctx.currentTime;
    if (now) { // remember where we were, fade it out
      const o = now; const lp = o.buf._loop, len = lp[1] - lp[0];
      offs[o.name] = lp[0] + (((t - o.t0) + (o.off - lp[0])) % len + len) % len;
      o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + FADE);
      try { o.src.stop(t + FADE + 0.05); } catch (e) { /* stopped */ } fadeOut.push(o); setTimeout(() => { fadeOut = fadeOut.filter(x => x !== o); try { o.src.disconnect(); o.g.disconnect(); } catch (e) { /* gone */ } }, (FADE + 0.3) * 1000);
    }
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; src.loop = true; [src.loopStart, src.loopEnd] = buf._loop;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(TRACK_GAIN, t + FADE); src.connect(g).connect(bus.musicGain);
    const off = offs[name] != null ? offs[name] : buf._loop[0]; src.start(t + 0.02, off);
    now = { name, src, g, buf, t0: t + 0.02, off }; st.cur = name; st.playing = name; st.log.push([Math.round(performance.now()), name]); if (st.log.length > 40) st.log.shift();
    if (!st.started) { st.started = true; stopProcMusic(FADE); }
  }
  let busy = false;
  async function sync() {
    if (busy || !getMusicBus()) return; const want = st.want; if (want === st.cur) return;
    if ((st.fails[want] || 0) >= 2) return;
    busy = true;
    try { const buf = await decode(want); if (st.want === want && st.cur !== want) play(want, buf); }
    catch (e) { st.fails[want] = (st.fails[want] || 0) + 1; st.failed++; console.warn('[music]', want, e && e.message); }
    finally { busy = false; }
    if (st.want !== st.cur) setTimeout(sync, 50);
  }
  let prefetched = false;
  function prefetch() { // compressed bytes only (~2 MB total), one at a time, after the first track is playing
    if (prefetched) return; prefetched = true; let i = 0;
    const next = () => { if (i >= TRACKS.length) return; const n = TRACKS[i++]; fetchRaw(n, st.ext).then(() => setTimeout(next, 400), () => setTimeout(next, 400)); };
    setTimeout(next, 1500);
  }
  // ---- what should be playing ----
  function bossActive(g, pl) {
    const bb = document.querySelector('.bossbar'); if (bb && bb.style.display === 'block') return true;
    if (g.bossEngaged && g.boss && !g.boss.dead) return true;
    for (const e of g.enemies) if (!e.dead && e.aggro && (e.isBoss || e.rinBoss || e.musicBoss) && Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z) < AGGRO_R + 10) return true;
    return false;
  }
  function combatActive(g, pl) {
    for (const e of g.enemies) if (!e.dead && !e.isDummy && e.aggro && Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z) < AGGRO_R) return true;
    return false;
  }
  function update(dt) {
    const g = app.game, pl = g && g.player;
    if (!app.playing || !pl) { st.want = 'menu'; st.combatT = 0; st.calmT = 99; st.bossT = 0; }
    else {
      const boss = bossActive(g, pl), fight = boss || combatActive(g, pl);
      if (fight) { st.combatT += dt; st.calmT = 0; } else { st.calmT += dt; st.combatT = 0; }
      st.bossT = boss ? BOSS_OUT : Math.max(0, st.bossT - dt);
      const d = Math.hypot(pl.pos.x, pl.pos.z);
      if (st.inVillage && d > VILLAGE_R + 6) st.inVillage = false; else if (!st.inVillage && d < VILLAGE_R) st.inVillage = true;
      const calm = st.inVillage ? 'village' : 'wilds', hold = st.calmT < COMBAT_OUT; // debounce: stay on the fight track until 5 s of calm
      if (st.bossT > 0) st.want = 'boss';
      else if (st.cur === 'boss') st.want = fight ? 'combat' : hold ? 'boss' : calm; // boss gone: back to calm, no combat blip
      else if (st.cur === 'combat') st.want = fight || hold ? 'combat' : calm;
      else st.want = st.combatT >= COMBAT_IN ? 'combat' : calm;
    }
    if (st.want !== st.cur && getMusicBus()) { if (!st.ext) st.ext = pickExt(); sync(); if (st.started) prefetch(); }
  }
  // pause with the tab
  document.addEventListener('visibilitychange', () => { const b = getMusicBus(); if (!b) return; try { if (document.hidden) b.ctx.suspend(); else if (st.gestured) b.ctx.resume(); } catch (e) { /* closed */ } });
  const mark = () => { st.gestured = true; }; addEventListener('pointerdown', mark, true); addEventListener('keydown', mark, true);
  setInterval(() => update(0.25), 250);
  return { state: st, update, get track() { return st.cur; }, get ctxState() { const b = getMusicBus(); return b ? b.ctx.state : 'none'; }, get gain() { const b = getMusicBus(); return b ? b.musicGain.gain.value * (now ? now.g.gain.value : 0) : 0; } };
}

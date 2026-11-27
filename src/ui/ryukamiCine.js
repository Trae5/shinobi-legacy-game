// v1.116 Ryukami reveal cinematic (Trae, Nov 10 12:14 AM: "add a huge cinematic intro to introduce the new celestial clan").
// Plays once per player after the intro and before the menu (localStorage shinobi_ryukami_intro_v1116), skippable, replayable
// from the update log and Settings. Drawn live on a 2D canvas: no image or video files.
import { h, $ } from './dom.js';
import { sfx } from '../game/audio.js';
import { eyeCanvas } from './progressUi.js';
export const RK_KEY = 'shinobi_ryukami_intro_v1116';
export function ryukamiWanted() { const q = new URLSearchParams(location.search); if (q.get('rk') === '1') return true; if (navigator.webdriver) return false; try { return !localStorage.getItem(RK_KEY); } catch (e) { return false; } }
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ez = x => { x = cl(x); return x * x * (3 - 2 * x); };
const seg = (t, a, b) => cl((t - a) / (b - a));
const TECH = [['☀', 'Divine Judgment'], ['⛓', 'Celestial Chains'], ['🌀', 'Space-Time Rupture'], ['🪐', 'Universal Dominion']];
export function playRyukami(app, done = () => {}) {
  const old = $('#rkCine'); if (old) old.remove();
  const cv = h('canvas'); const cap = h('div', { class: 'rkCap' }); const skip = h('button', { class: 'btn small', id: 'rkSkip' }, 'Skip ▸▸');
  const root = h('div', { id: 'rkCine', role: 'dialog', 'aria-label': 'Ryukami clan reveal' }, cv, cap, skip); document.body.append(root);
  if (app) app.introActive = true;
  const g = cv.getContext('2d'); const eye = eyeCanvas('creation', 2, 256);
  const motes = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), s: 0.4 + Math.random() * 1.6, v: 0.02 + Math.random() * 0.06 }));
  const rocks = Array.from({ length: 26 }, () => ({ x: Math.random(), r: 3 + Math.random() * 9, d: Math.random() }));
  let W = 0, H = 0, D = 1, tt = 0, prev = 0, last = -1, ended = false, capKey = '';
  const fit = () => { W = innerWidth; H = innerHeight; D = Math.min(1.5, devicePixelRatio || 1, 1280 / W); cv.width = W * D; cv.height = H * D; };
  fit(); addEventListener('resize', fit);
  const say = (k, html) => { if (k === capKey) return; capKey = k; cap.className = 'rkCap'; cap.innerHTML = html; void cap.offsetWidth; cap.className = 'rkCap on' + (k === 'title' ? ' big' : ''); };
  const glow = (x, y, r, c, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const SND = [[0, 'celDomain'], [2.6, 'celAwaken'], [5.6, 'celCast'], [8.6, 'celBeam'], [9.7, 'celChains'], [10.8, 'celWarp'], [11.9, 'celGravity'], [13.2, 'rollMythic']];
  function end() { if (ended) return; ended = true; try { localStorage.setItem(RK_KEY, '1'); } catch (e) {} removeEventListener('resize', fit); removeEventListener('keydown', key); root.classList.add('out'); setTimeout(() => { root.remove(); if (app) app.introActive = false; done(); }, 600); }
  const key = e => { if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); end(); } };
  addEventListener('keydown', key); skip.addEventListener('click', e => { e.stopPropagation(); sfx.ui(); end(); });
  function frame(now) {
    if (ended) return; tt += prev ? Math.min(0.05, (now - prev) / 1000) : 0; prev = now; const t = tt; if (t > 17.2) { end(); return; } // a stall pauses the film instead of skipping it
    for (const [at, s] of SND) if (t >= at && last < at) try { sfx[s] && sfx[s](); } catch (e) {}
    last = t; g.setTransform(D, 0, 0, D, 0, 0); const cx = W / 2, cy = H * 0.42, M = Math.min(W, H);
    // sky: night → heavens open → gold
    const open = ez(seg(t, 0.4, 3)); const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, `rgb(${8 + open * 40},${6 + open * 30},${22 + open * 40})`); sky.addColorStop(1, '#04030a'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // the opening: a slit of light that widens, clouds part
    const wOpen = open * W * 0.32; glow(cx, cy, 30 + wOpen * 1.6, '255,240,200', 0.25 + open * 0.55); g.fillStyle = `rgba(255,250,235,${0.4 + open * 0.6})`; g.beginPath(); g.ellipse(cx, cy, 2 + wOpen * 0.5, H * 0.6 * ez(seg(t, 0.2, 1.4)), 0, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 9; i++) { const side = i % 2 ? 1 : -1, yy = H * (0.1 + i * 0.1), off = (W * 0.08 + wOpen * (1.1 + (i % 3) * 0.3)) * side; g.fillStyle = `rgba(${40 + open * 120},${36 + open * 100},${70 + open * 80},0.85)`; g.beginPath(); g.ellipse(cx + off + side * W * 0.3, yy, W * 0.34, H * 0.07, 0, 0, Math.PI * 2); g.fill(); }
    // white-gold rays
    const ra = ez(seg(t, 2.2, 3.6)) * (1 - ez(seg(t, 16.2, 17.2))); if (ra > 0) { g.save(); g.translate(cx, cy); g.rotate(t * 0.12); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); g.fillStyle = `rgba(255,${226 + (i % 3) * 10},${150 + (i % 2) * 60},${0.07 * ra})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(M * 1.6, -M * 0.07); g.lineTo(M * 1.6, M * 0.07); g.fill(); } g.restore(); }
    // light motes rising
    g.globalCompositeOperation = 'lighter'; for (const m of motes) { m.y -= m.v * 0.016 * (1 + open * 2); if (m.y < -0.02) m.y = 1.02; g.fillStyle = `rgba(255,236,170,${0.25 + 0.5 * open})`; g.fillRect(m.x * W, m.y * H, m.s, m.s); } g.globalCompositeOperation = 'source-over';
    // crest 龍 with rings (2.6–5.6)
    const cr = ez(seg(t, 2.6, 3.6)) * (1 - ez(seg(t, 5.2, 5.8))); if (cr > 0) { g.save(); g.globalAlpha = cr; g.translate(cx, cy); const R0 = M * 0.2 * (0.8 + 0.2 * cr); g.strokeStyle = '#ffe9a8'; g.shadowColor = '#ffd86a'; g.shadowBlur = 24;
      for (let k = 0; k < 3; k++) { g.lineWidth = 3 - k; g.beginPath(); g.arc(0, 0, R0 * (1 + k * 0.28), t * (k % 2 ? -0.6 : 0.5), t * (k % 2 ? -0.6 : 0.5) + Math.PI * 1.7); g.stroke(); }
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + t * 0.4; g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(Math.cos(a) * R0 * 1.56, Math.sin(a) * R0 * 1.56, 3, 0, 7); g.fill(); }
      g.fillStyle = '#fffbea'; g.font = `700 ${R0 * 1.1}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('龍', 0, 4); g.restore(); say('crest', '<small>BEFORE THE FIVE NATIONS · BEFORE THE FIRST CHAKRA</small>The Ryukami walked between heaven and earth'); }
    // Eyes of Creation (5.6–8.6)
    const ey = seg(t, 5.6, 8.6); if (ey > 0 && ey < 1) { const lid = ez(seg(t, 5.9, 6.8)) * (1 - ez(seg(t, 8.2, 8.6))); const ew = M * 0.26, eh = ew * 0.42 * lid; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, W, H);
      for (const s of [-1, 1]) { const ex = cx + s * ew * 0.72; g.save(); g.beginPath(); g.ellipse(ex, cy, ew / 2, Math.max(0.5, eh / 2), 0, 0, Math.PI * 2); g.clip(); g.fillStyle = '#fffaf0'; g.fillRect(ex - ew, cy - ew, ew * 2, ew * 2); const ir = ew * 0.42; g.translate(ex, cy); g.rotate(t * 0.8 * s); g.drawImage(eye, -ir, -ir, ir * 2, ir * 2); g.restore(); glow(ex, cy, ew * 0.7 * lid, '255,226,140', 0.5 * lid); }
      say('eyes', '<small>創世眼</small>EYES OF CREATION'); }
    // techniques (8.6–13.0): four quick cuts
    const tq = (t - 8.6) / 1.1; if (tq >= 0 && t < 13) { const i = Math.min(3, Math.floor(tq)), f = tq - i; g.fillStyle = `rgba(4,3,12,${0.45})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
      if (i === 0) { const pw = M * 0.12 * (1 - f * 0.5); const py = H * ez(f * 2.2); g.fillStyle = 'rgba(255,246,210,.9)'; g.fillRect(cx - pw / 2, 0, pw, py); glow(cx, H * 0.78, M * 0.6 * ez(f * 1.5), '255,226,140', 0.9 * (1 - f)); g.strokeStyle = `rgba(255,236,170,${1 - f})`; g.lineWidth = 4; g.beginPath(); g.ellipse(cx, H * 0.78, M * f, M * f * 0.25, 0, 0, 7); g.stroke(); }
      else if (i === 1) { g.strokeStyle = '#ffe28a'; g.lineWidth = 3; g.setLineDash([12, 6]); for (const [sx, sy] of [[0, 0], [W, 0], [0, H], [W, H], [cx, H]]) { g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (cx - sx) * ez(f * 1.6), sy + (cy - sy) * ez(f * 1.6)); g.stroke(); } g.setLineDash([]); glow(cx, cy, M * 0.18, '255,226,140', 0.7 * ez(f * 2)); }
      else if (i === 2) { for (let k = 0; k < 6; k++) { g.strokeStyle = `rgba(${200 + k * 9},${220 + k * 5},255,${0.8 - k * 0.1})`; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, M * (0.06 + k * 0.05) * ez(f * 2), M * (0.12 + k * 0.08) * ez(f * 2), t * (2 + k * 0.4), 0, Math.PI * 1.6); g.stroke(); } glow(cx, cy, M * 0.2, '210,226,255', 0.8); }
      else { for (const r of rocks) { const up = f < 0.65 ? ez(f / 0.65) : 1 - ez((f - 0.65) / 0.35) * 1.2; const rx = cx + (r.x - 0.5) * W * 0.8 * (1 - 0.6 * ez(f)), ry = H * 0.82 - up * H * (0.25 + r.d * 0.35); g.fillStyle = '#cfd8ff'; g.beginPath(); g.arc(rx, ry, r.r, 0, 7); g.fill(); } if (f > 0.85) glow(cx, H * 0.82, M * 0.7, '207,216,255', (1 - f) * 5); }
      g.globalCompositeOperation = 'source-over'; say('tech' + i, `<small>RYUKAMI TECHNIQUE</small>${TECH[i][0]} ${TECH[i][1]}`); }
    // title (13.0–17.2)
    if (t >= 13) { const fl = 1 - ez(seg(t, 13, 13.8)); if (fl > 0) { g.fillStyle = `rgba(255,252,240,${fl})`; g.fillRect(0, 0, W, H); }
      say(t < 15.4 ? 'title' : 'now', t < 15.4 ? '<small>CELESTIAL · 1 in 10,000</small>RYUKAMI CLAN<em>龍神一族 · the #1 strongest bloodline</em>' : '<small>RYUKAMI CLAN · CELESTIAL · 1 in 10,000</small>Now in v1.116'); if (t >= 15.4) cap.classList.add('big'); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { end };
}

// v1.120.30t BLEACH WORLD MAIN MENU (Trae, Nov 11 10:47 PM, his mockup: red moon over a dark castle, a lone Soul Reaper, the button cards on the left;
// "get rid of the quest button and the quest thing on the side and replace with update log and delete the exit button").
// Lazy chunk assets_site/bwmenu.js (assets host). Two doors:
//  • title(el): the title menu while the picked world is Bleach. The normal menu is built first (its buttons stay the real actions, hidden);
//    this chunk dresses it: every card here clicks the real button underneath, so nothing is duplicated and nothing is faked.
//  • attach(api): a Bleach-world plugin (bw.js loads it on enter). Esc / ☰ Menu in the Bleach world opens the same menu as a pause menu.
// Data shown is real only: the save's name + level, the Soul Reaper rank (profile.bleach) when you have one, the game's own update log,
// the multiplayer server's own status. Background = original canvas art drawn here (no images).
import { rankOf } from '../sr/data.js';

const SL = () => window.SL || {};
const H = (tag, a = {}, ...k) => { const e = document.createElement(tag); for (const [n, v] of Object.entries(a)) { if (v == null || v === false) continue; if (n === 'class') e.className = v; else if (n.startsWith('on')) e.addEventListener(n.slice(2), v); else if (n === 'html') e.innerHTML = v; else e.setAttribute(n, v === true ? '' : v); } for (const c of k.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); return e; };
const CSS = `
#mainMenu.bwmOn>*:not(#bwm):not(#btnOwner):not(.modal){display:none!important}
#mainMenu.bwmOn:before,#mainMenu.bwmOn:after{display:none!important}
#mainMenu.bwmOn{background:#050203!important}
#mainMenu.bwmOn #btnOwner{z-index:30;opacity:.35}
body:has(#bwm) #bdGuide,body:has(#bwm) .bdGuide,body:has(#bwm) .wpLayer{display:none!important}
#bwm{position:absolute;inset:0;z-index:20;overflow:hidden;color:#f3ece6;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
#bwm.pause{position:fixed;z-index:65}
#bwm canvas.bg{position:absolute;inset:0;width:100%;height:100%;display:block}
#bwm .lg{position:absolute;left:calc(38px + env(safe-area-inset-left));top:calc(20px + env(safe-area-inset-top));width:min(470px,36vw);pointer-events:none;filter:drop-shadow(0 6px 14px #000c)}
#bwm .lg canvas{width:100%;height:auto;display:block}
#bwm nav{position:absolute;left:calc(40px + env(safe-area-inset-left));top:calc(min(205px,25vh) + env(safe-area-inset-top));bottom:86px;display:flex;flex-direction:column;gap:clamp(6px,1.1vh,11px);width:min(410px,32vw);justify-content:flex-start}
#bwm .bt{--h:clamp(50px,7.6vh,66px);position:relative;display:flex;align-items:center;gap:16px;height:var(--h);padding:0 22px 0 20px;border:0;color:#efe7e0;cursor:pointer;text-align:left;font:inherit;background:none;outline:none;transform:skewX(-9deg);transition:transform .18s ease}
#bwm .bt:before{content:'';position:absolute;inset:0;background:linear-gradient(100deg,#120708f2,#0c0506e8 60%,#0a0405b8);border:1px solid #4d1015;border-left:3px solid #6e1218;box-shadow:0 4px 14px #0009,inset 0 0 0 1px #ffffff06;transition:border-color .2s}
#bwm .bt:after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,#d0141ccc,#8a0c12aa 55%,#5a080d00);transform:scaleX(0);transform-origin:left;transition:transform .26s cubic-bezier(.2,.8,.2,1);pointer-events:none}
#bwm .bt>*{position:relative;z-index:1;transform:skewX(9deg)}
#bwm .bt:hover,#bwm .bt.sel{transform:skewX(-9deg) translateX(10px)}
#bwm .bt:hover:after,#bwm .bt.sel:after{transform:scaleX(1)}
#bwm .bt:hover:before,#bwm .bt.sel:before{border-color:#ff3b2f;box-shadow:0 0 22px #ff1e1e55,0 4px 14px #0009}
#bwm .bt.hot:before{background:linear-gradient(100deg,#b3121a,#7a0a10 62%,#3a0508e6);border-color:#ff4a3a;box-shadow:0 0 26px #ff222266,0 4px 14px #000a}
#bwm .bt i{flex:0 0 auto;width:34px;height:34px;display:grid;place-items:center;color:#f6efe8}
#bwm .bt i svg{width:30px;height:30px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#bwm .bt.hot i,#bwm .bt:hover i,#bwm .bt.sel i{color:#fff}
#bwm .bt span{display:flex;flex-direction:column;gap:2px;min-width:0}
#bwm .bt b{font:800 clamp(15px,2.05vh,19px)/1.05 system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase;white-space:nowrap;text-shadow:0 2px 4px #000}
#bwm .bt small{font-size:clamp(11px,1.45vh,13px);color:#c9bdb6;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bwm .bt.hot small,#bwm .bt:hover small,#bwm .bt.sel small{color:#ffe1dc}
#bwm .wb{position:absolute;right:calc(36px + env(safe-area-inset-right));top:calc(24px + env(safe-area-inset-top));text-align:right;text-shadow:0 2px 8px #000}
#bwm .wb b{display:block;font:600 clamp(17px,2.6vh,22px)/1.2 system-ui,sans-serif;letter-spacing:.02em}
#bwm .wb b em{font-style:normal;color:#ff3b30}
#bwm .wb small{display:block;margin-top:4px;font-size:clamp(12px,1.7vh,14px);color:#d4c8c1;letter-spacing:.04em}
#bwm .wb small i{font-style:normal;color:#ff4d3d;font-weight:700}
#bwm .ul{position:absolute;right:calc(36px + env(safe-area-inset-right));top:calc(min(108px,14vh) + env(safe-area-inset-top));width:min(380px,28vw);max-height:min(400px,46vh);display:flex;flex-direction:column;background:linear-gradient(180deg,#140708ee,#0a0405e6);border:1px solid #5b1217;border-top:3px solid #c3141c;box-shadow:0 10px 34px #000b,0 0 30px #8a0a1033;clip-path:polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)}
#bwm .ul h3{margin:0;display:flex;align-items:center;gap:10px;padding:12px 16px 10px;font:800 17px system-ui,sans-serif;letter-spacing:.14em;border-bottom:1px solid #3d0d10}
#bwm .ul h3 svg{width:20px;height:20px;stroke:#ff3b30;fill:none;stroke-width:1.8}
#bwm .ul h3 small{margin-left:auto;font:600 11px system-ui;letter-spacing:.06em;color:#ff6a5c}
#bwm .ul .sc{overflow-y:auto;padding:4px 16px 12px;scrollbar-width:thin;scrollbar-color:#8a1016 #0000;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
#bwm .ul .sc::-webkit-scrollbar{width:6px}#bwm .ul .sc::-webkit-scrollbar-thumb{background:#8a1016;border-radius:3px}
#bwm .ul .en{padding:10px 0 8px;border-bottom:1px solid #2e0a0c}
#bwm .ul .en:last-child{border:0}
#bwm .ul .en>div{display:flex;align-items:baseline;gap:8px;margin-bottom:5px}
#bwm .ul .en b{font:800 13px system-ui;color:#ff4637;letter-spacing:.05em}
#bwm .ul .en small{font-size:11px;color:#a8958d}
#bwm .ul .en .nw{font:800 9px system-ui;letter-spacing:.1em;color:#fff;background:#c3141c;padding:2px 5px;border-radius:2px}
#bwm .ul ul{margin:0;padding:0 0 0 2px;list-style:none;display:flex;flex-direction:column;gap:5px}
#bwm .ul li{position:relative;padding-left:13px;font-size:12.5px;line-height:1.35;color:#e8ddd7}
#bwm .ul li:before{content:'';position:absolute;left:0;top:.5em;width:5px;height:5px;background:#c3141c;transform:rotate(45deg)}
#bwm .ul button.rm{margin:0 16px 12px;padding:7px 10px;border:1px solid #6d1218;background:#1a0809;color:#f0e4de;font:700 12px system-ui;letter-spacing:.1em;cursor:pointer;text-transform:uppercase}
#bwm .ul button.rm:hover{background:#7a0c12;border-color:#ff3b2f}
#bwm .sl{position:absolute;right:calc(30px + env(safe-area-inset-right));bottom:clamp(58px,9vh,96px);width:min(500px,36vw);pointer-events:none;filter:drop-shadow(0 4px 10px #000)}
#bwm .sl canvas{width:100%;height:auto;display:block}
#bwm .aw{position:absolute;left:calc(44px + env(safe-area-inset-left));bottom:calc(22px + env(safe-area-inset-bottom));font:600 clamp(13px,1.9vh,16px) system-ui;letter-spacing:.42em;color:#e9e0da;text-shadow:0 2px 6px #000;pointer-events:none}
#bwm .ch{position:absolute;left:calc(44px + env(safe-area-inset-left));bottom:calc(52px + env(safe-area-inset-bottom));display:flex;gap:6px;flex-wrap:wrap}
#bwm .ch button{border:1px solid #4d1015;background:#0d0506cc;color:#d9cdc6;font:600 11.5px system-ui;letter-spacing:.06em;padding:6px 10px;cursor:pointer;transform:skewX(-9deg)}
#bwm .ch button:hover{border-color:#ff3b2f;color:#fff;background:#3a0709}
#bwm .sv{position:absolute;right:calc(36px + env(safe-area-inset-right));bottom:calc(22px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:8px;font:600 13px system-ui;color:#e2d8d2;text-shadow:0 2px 6px #000}
#bwm .sv i{width:9px;height:9px;border-radius:50%;background:#777;box-shadow:0 0 0 2px #0008}
#bwm .sv.on i{background:#2ee66b;box-shadow:0 0 8px #2ee66b,0 0 0 2px #0008}
#bwm .sv small{font-weight:500;color:#9d8f88;margin-left:8px}
#bwm .fl{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;background:#000a;padding:16px;box-sizing:border-box}
#bwm .ul.big{position:relative;inset:auto;right:auto;top:auto;width:min(640px,100%);max-height:min(720px,90vh)}
#bwm .ul.big .sc{max-height:none}
#bwm .ul h3 .x{margin-left:12px;border:1px solid #6d1218;background:#1a0809;color:#fff;width:30px;height:30px;cursor:pointer;font-size:14px}
#bwm .ul h3 .x:hover{background:#7a0c12}
@media (max-width:820px),(max-aspect-ratio:1/1){
#bwm{overflow-y:auto;overscroll-behavior:contain}
#bwm .in{position:relative;min-height:100%;display:flex;flex-direction:column;padding:calc(14px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom));box-sizing:border-box;gap:12px}
#bwm canvas.bg{position:fixed}
#bwm .lg,#bwm nav,#bwm .wb,#bwm .ul,#bwm .aw,#bwm .ch,#bwm .sv{position:relative;left:auto;right:auto;top:auto;bottom:auto;width:auto}
#bwm .lg{width:min(300px,72vw);margin:0 auto 0 0}
#bwm .wb{text-align:left;margin-top:-4px}
#bwm nav{gap:8px;width:100%;max-width:440px}
#bwm .bt{--h:56px;padding:0 16px;gap:12px}
#bwm .bt i{width:28px;height:28px}#bwm .bt i svg{width:24px;height:24px}
#bwm .ul{max-height:none;width:100%;max-width:440px}
#bwm .ul .sc{max-height:34vh}
#bwm .sl{display:none}
#bwm .aw{text-align:center;letter-spacing:.3em;font-size:12px;order:9}
#bwm .sv{justify-content:center;order:10}
#bwm .ch{justify-content:flex-start}
#mainMenu.bwmOn #btnOwner{top:calc(10px + env(safe-area-inset-top));bottom:auto;left:auto;right:10px}
}`;
// original line icons (24×24 viewBox)
const IC = {
  torii: '<path d="M2 5.5c4 1 16 1 20 0M4 9h16M6.5 6.4V22M17.5 6.4V22M12 9v-3M5 13h14"/>',
  person: '<circle cx="12" cy="7.5" r="3.6"/><path d="M4.5 21c.6-4.4 3.6-7 7.5-7s6.9 2.6 7.5 7"/>',
  clan: '<path d="M12 2.5l7.5 3v6c0 5-3.4 8.3-7.5 10-4.1-1.7-7.5-5-7.5-10v-6z"/><path d="M12 7.5l1.6 3.2 3.4.4-2.5 2.3.7 3.4-3.2-1.7-3.2 1.7.7-3.4L7 11.1l3.4-.4z"/>',
  log: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 11h7M9 14.5h7M9 18h4.5"/>',
  shop: '<path d="M4 8h16l-1.2 12.5H5.2z"/><path d="M8.5 10V6.5a3.5 3.5 0 017 0V10"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  star: '<path d="M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z"/>',
};
const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

// ---------------- sound: soft synth sting / whoosh (WebAudio, no voice) ----------------
let AC = null, last = 0;
const vol = () => { const s = SL().settings || {}; if (s.muted || s.mute) return 0; const m = s.master != null ? +s.master : s.masterVolume != null ? +s.masterVolume : 1, f = s.sfx != null ? +s.sfx : s.sfxVolume != null ? +s.sfxVolume : 1; return Math.max(0, Math.min(1, (isFinite(m) ? m : 1) * (isFinite(f) ? f : 1))); };
function snd(kind) {
  const v = vol(); if (!v) return; const now = performance.now(); if (kind === 'hover' && now - last < 70) return; last = now;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { return; }
  const t = AC.currentTime, out = AC.createGain(); out.gain.value = 0.5 * v; out.connect(AC.destination);
  const noise = (dur, f0, f1, g0, q) => { const n = AC.createBufferSource(), b = AC.createBuffer(1, Math.ceil(AC.sampleRate * dur), AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b;
    const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(g0, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.connect(bp).connect(g).connect(out); n.start(t); n.stop(t + dur + 0.02); };
  const tone = (type, f0, f1, dur, g0, dt = 0) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + dt); o.frequency.exponentialRampToValueAtTime(f1, t + dt + dur); g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(g0, t + dt + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + dur); o.connect(g).connect(out); o.start(t + dt); o.stop(t + dt + dur + 0.02); };
  if (kind === 'hover') { noise(0.16, 900, 3200, 0.10, 0.9); tone('sine', 2400, 2900, 0.12, 0.018); }
  else { noise(0.34, 2600, 500, 0.22, 0.7); tone('sawtooth', 110, 55, 0.5, 0.05); tone('sine', 1320, 1900, 0.32, 0.05, 0.03); tone('triangle', 660, 640, 0.6, 0.04, 0.05); }
}

// ---------------- background: red moon, Seireitei castle on its cliff, a lone Soul Reaper, ink splatter, drifting embers ----------------
function rnd(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0, ((s ^ (s >>> 13)) >>> 0) / 4294967296)); }
function paintScene(W, Hh, mob) {
  const c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d'); const R = rnd(1984);
  // sky
  let gr = g.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, '#0b0203'); gr.addColorStop(0.45, '#2a0306'); gr.addColorStop(0.75, '#14020a'); gr.addColorStop(1, '#030102'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  const mx = mob ? W * 0.62 : W * 0.53, my = mob ? Hh * 0.30 : Hh * 0.36, mr = Math.min(W, Hh) * (mob ? 0.30 : 0.27);
  gr = g.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 3.2); gr.addColorStop(0, '#ff1a1a66'); gr.addColorStop(0.35, '#a0060e33'); gr.addColorStop(1, '#00000000'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  // moon with craters
  gr = g.createRadialGradient(mx - mr * 0.3, my - mr * 0.35, mr * 0.1, mx, my, mr); gr.addColorStop(0, '#ff7a52'); gr.addColorStop(0.5, '#e81c20'); gr.addColorStop(1, '#9a0710'); g.fillStyle = gr; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(mx, my, mr, 0, 7); g.clip(); for (let i = 0; i < 26; i++) { const a = R() * 7, d = Math.sqrt(R()) * mr, r = mr * (0.03 + R() * 0.11); g.fillStyle = `rgba(70,0,6,${0.12 + R() * 0.18})`; g.beginPath(); g.ellipse(mx + Math.cos(a) * d, my + Math.sin(a) * d, r, r * 0.85, a, 0, 7); g.fill(); }
  gr = g.createRadialGradient(mx + mr * 0.5, my + mr * 0.45, mr * 0.2, mx + mr * 0.3, my + mr * 0.3, mr * 1.2); gr.addColorStop(0, '#2a000500'); gr.addColorStop(1, '#2a0005aa'); g.fillStyle = gr; g.fillRect(mx - mr, my - mr, mr * 2, mr * 2); g.restore();
  // drifting cloud bands across the moon
  for (let i = 0; i < 6; i++) { const y = my - mr * 0.5 + R() * mr * 1.6, x = mx - mr * 1.6 + R() * mr * 3.2, w = mr * (0.5 + R() * 1.1), hh = mr * (0.025 + R() * 0.04); g.fillStyle = `rgba(20,1,4,${0.25 + R() * 0.3})`; g.beginPath(); g.ellipse(x, y, w, hh, 0, 0, 7); g.fill(); }
  // far mountains / walls
  g.fillStyle = '#16030699'; g.beginPath(); g.moveTo(0, Hh * 0.7); for (let x = 0; x <= W; x += W / 24) g.lineTo(x, Hh * (0.62 + R() * 0.08)); g.lineTo(W, Hh); g.lineTo(0, Hh); g.fill();
  // the castle on its cliff (tiered roofs with upturned eaves, towers, walls)
  const base = mob ? Hh * 0.66 : Hh * 0.7, cx = mx, s = Math.min(W, Hh) / 900;
  g.fillStyle = '#070102';
  const roof = (x, y, w, t) => { g.beginPath(); g.moveTo(x - w / 2 - 14 * s, y + 6 * s); g.quadraticCurveTo(x - w / 2, y + 2 * s, x - w * 0.36, y - t); g.lineTo(x + w * 0.36, y - t); g.quadraticCurveTo(x + w / 2, y + 2 * s, x + w / 2 + 14 * s, y + 6 * s); g.lineTo(x + w / 2 - 6 * s, y + 9 * s); g.lineTo(x - w / 2 + 6 * s, y + 9 * s); g.closePath(); g.fill(); };
  const tower = (x, y, w, tiers, th) => { let ww = w, yy = y; for (let i = 0; i < tiers; i++) { g.fillRect(x - ww * 0.4, yy - th, ww * 0.8, th); roof(x, yy - th, ww, th * 0.42); yy -= th * 1.15; ww *= 0.8; } g.fillRect(x - 2 * s, yy - th * 0.9, 4 * s, th * 0.9); return yy; };
  // cliff + walls
  g.beginPath(); g.moveTo(cx - 420 * s, Hh); g.lineTo(cx - 330 * s, base + 30 * s); g.lineTo(cx - 260 * s, base); g.lineTo(cx + 280 * s, base); g.lineTo(cx + 360 * s, base + 40 * s); g.lineTo(cx + 470 * s, Hh); g.fill();
  g.fillRect(cx - 300 * s, base - 40 * s, 600 * s, 44 * s); for (let x = -300; x < 300; x += 22) g.fillRect(cx + x * s, base - 48 * s, 12 * s, 9 * s);
  tower(cx - 230 * s, base - 40 * s, 90 * s, 3, 34 * s); tower(cx + 240 * s, base - 40 * s, 96 * s, 3, 36 * s); tower(cx - 120 * s, base - 40 * s, 120 * s, 2, 44 * s); tower(cx + 125 * s, base - 40 * s, 110 * s, 2, 42 * s);
  const top = tower(cx, base - 40 * s, 210 * s, 5, 46 * s); g.fillRect(cx - 1.5 * s, top - 40 * s, 3 * s, 40 * s);
  // lit windows (tiny embers of light)
  for (let i = 0; i < 40; i++) { const x = cx + (R() - 0.5) * 520 * s, y = base - 40 * s - R() * 200 * s; if (Math.abs(x - cx) > 260 * s * (1 - (base - y) / (420 * s))) continue; g.fillStyle = `rgba(255,${60 + R() * 60 | 0},30,${0.35 + R() * 0.4})`; g.fillRect(x, y, 3 * s, 2.2 * s); }
  // mist at the cliff foot
  gr = g.createLinearGradient(0, base - 40 * s, 0, Hh); gr.addColorStop(0, '#3a050900'); gr.addColorStop(0.35, '#3a05094d'); gr.addColorStop(1, '#030102'); g.fillStyle = gr; g.fillRect(0, base - 40 * s, W, Hh);
  // foreground rocks
  g.fillStyle = '#030001'; g.beginPath(); g.moveTo(0, Hh); for (let x = 0; x <= W; x += W / 40) g.lineTo(x, Hh * 0.9 + Math.sin(x * 0.013) * 10 * s + R() * 14 * s); g.lineTo(W, Hh); g.fill();
  // the lone Soul Reaper, seen from behind (long coat flaring, katana at the hip, hair spikes)
  const fx = mob ? W * 0.5 : W * 0.585, fy = Hh * 0.985, k = Hh / (mob ? 760 : 560);
  gr = g.createRadialGradient(fx, fy - 40 * k, 10 * k, fx, fy - 40 * k, 260 * k); gr.addColorStop(0, '#ff20203a'); gr.addColorStop(1, '#ff000000'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  g.save(); g.translate(fx, fy); g.scale(k, k); g.fillStyle = '#010000';
  g.beginPath(); g.moveTo(-26, -196); g.quadraticCurveTo(-48, -150, -54, -96); g.quadraticCurveTo(-76, -40, -104, 6); g.lineTo(-58, -2); g.lineTo(-40, 8); g.lineTo(-12, -8); g.lineTo(14, 4); g.lineTo(46, -4); g.lineTo(84, 10); g.quadraticCurveTo(70, -50, 56, -100); g.quadraticCurveTo(50, -156, 28, -196); g.closePath(); g.fill(); // coat
  g.beginPath(); g.moveTo(-34, -200); g.quadraticCurveTo(0, -214, 34, -200); g.lineTo(40, -160); g.lineTo(-40, -160); g.closePath(); g.fill(); // shoulders
  g.beginPath(); g.ellipse(0, -224, 15, 18, 0, 0, 7); g.fill(); // head
  for (const [a, l] of [[-2.4, 22], [-2.0, 26], [-1.6, 24], [-1.2, 26], [-0.8, 22], [-2.8, 16], [-0.4, 16]]) { g.beginPath(); g.moveTo(Math.cos(a - 0.3) * 12, -228 + Math.sin(a - 0.3) * 12); g.lineTo(Math.cos(a) * (12 + l), -228 + Math.sin(a) * (12 + l)); g.lineTo(Math.cos(a + 0.3) * 12, -228 + Math.sin(a + 0.3) * 12); g.fill(); }
  g.beginPath(); g.moveTo(-20, -40); g.lineTo(-12, 26); g.lineTo(-2, 26); g.lineTo(-4, -40); g.fill(); g.beginPath(); g.moveTo(6, -40); g.lineTo(10, 26); g.lineTo(20, 26); g.lineTo(22, -40); g.fill(); // legs
  g.save(); g.translate(44, -120); g.rotate(0.62); g.fillRect(-3, -10, 6, 34); g.fillRect(-8, 22, 16, 3.5); g.beginPath(); g.moveTo(-2.5, 25); g.quadraticCurveTo(-6, 110, -1, 190); g.lineTo(3, 190); g.quadraticCurveTo(2.5, 110, 2.5, 25); g.fill(); g.restore(); // katana
  g.strokeStyle = '#ff3a2ccc'; g.lineWidth = 2.2; g.shadowColor = '#ff2020'; g.shadowBlur = 10; g.beginPath(); g.moveTo(-26, -196); g.quadraticCurveTo(-48, -150, -54, -96); g.quadraticCurveTo(-76, -40, -104, 6); g.stroke(); g.beginPath(); g.moveTo(28, -196); g.quadraticCurveTo(50, -156, 56, -100); g.quadraticCurveTo(70, -50, 84, 10); g.stroke(); // moon rim light
  g.restore();
  // red ink splatter + brush streaks
  const splat = (x, y, r, n) => { for (let i = 0; i < n; i++) { const a = R() * 7, d = r * Math.pow(R(), 1.6) * 2.2, rr = r * (0.04 + R() * 0.2) * (1 - d / (r * 2.4)); if (rr <= 0.5) continue; g.fillStyle = `rgba(${170 + R() * 60 | 0},${R() * 20 | 0},${10 + R() * 20 | 0},${0.55 + R() * 0.4})`; g.beginPath(); g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, rr, rr * (0.6 + R() * 0.4), a, 0, 7); g.fill(); } };
  const stroke = (x0, y0, x1, y1, w) => { const n = 40; for (let i = 0; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + Math.sin(t * 3) * w * 0.4, ww = w * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (0.75 + R() * 0.3); g.fillStyle = `rgba(${150 + R() * 50 | 0},4,12,${0.18 + R() * 0.2})`; g.beginPath(); g.ellipse(x, y, ww * 0.9, ww * 0.35, Math.atan2(y1 - y0, x1 - x0), 0, 7); g.fill(); } };
  g.globalCompositeOperation = 'lighter';
  stroke(W * 0.08, Hh * 0.2, W * 0.42, Hh * 0.12, 40 * s); stroke(W * 0.7, Hh * 0.84, W * 0.98, Hh * 0.7, 46 * s); stroke(W * 0.62, Hh * 0.08, W * 0.95, Hh * 0.2, 26 * s);
  g.globalCompositeOperation = 'source-over';
  splat(W * 0.86, Hh * 0.62, 70 * s, 70); splat(W * 0.4, Hh * 0.9, 60 * s, 50); splat(W * 0.95, Hh * 0.12, 40 * s, 40); splat(W * 0.27, Hh * 0.05, 40 * s, 36);
  // vignette + a darker left band so the cards read
  gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#000000d0'); gr.addColorStop(mob ? 0.0001 : 0.32, mob ? '#00000088' : '#00000066'); gr.addColorStop(mob ? 1 : 0.55, '#00000000'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  gr = g.createRadialGradient(W / 2, Hh / 2, Math.min(W, Hh) * 0.4, W / 2, Hh / 2, Math.max(W, Hh) * 0.8); gr.addColorStop(0, '#00000000'); gr.addColorStop(1, '#000000b0'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  return { c, mx, my, mr };
}
function bgRun(cv, root) {
  const reduce = matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; let sc = null, W = 0, Hh = 0, dpr = 1, mob = false, raf = 0, lt = 0; const P = [];
  const fit = () => { dpr = Math.min(1.5, devicePixelRatio || 1); W = Math.max(2, Math.round(cv.clientWidth * dpr)); Hh = Math.max(2, Math.round(cv.clientHeight * dpr)); if (cv.width === W && cv.height === Hh && sc) return; cv.width = W; cv.height = Hh; mob = cv.clientWidth < 820 || cv.clientWidth < cv.clientHeight; sc = paintScene(W, Hh, mob); P.length = 0; const n = mob ? 34 : 70; for (let i = 0; i < n; i++) P.push(spawn(true)); };
  const spawn = (any) => ({ x: Math.random() * W, y: any ? Math.random() * Hh : Hh + 10, vx: (Math.random() - 0.3) * 14 * dpr, vy: -(8 + Math.random() * 26) * dpr, r: (0.6 + Math.random() * 2.2) * dpr, a: 0.3 + Math.random() * 0.7, ph: Math.random() * 7, ink: Math.random() < 0.18 });
  const g = cv.getContext('2d');
  const frame = (t) => { if (!root.isConnected) { cancelAnimationFrame(raf); removeEventListener('resize', fit); return; } raf = requestAnimationFrame(frame); if (document.hidden) return; const dt = Math.min(0.05, (t - (lt || t)) / 1000); lt = t; fit();
    g.drawImage(sc.c, 0, 0); const pulse = 0.5 + 0.5 * Math.sin(t / 1700); const gr = g.createRadialGradient(sc.mx, sc.my, sc.mr * 0.9, sc.mx, sc.my, sc.mr * 1.6); gr.addColorStop(0, `rgba(255,30,30,${0.10 + pulse * 0.08})`); gr.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    g.globalCompositeOperation = 'lighter';
    for (const p of P) { p.x += (p.vx + Math.sin(t / 900 + p.ph) * 6 * dpr) * dt; p.y += p.vy * dt; if (p.y < -12 || p.x < -20 || p.x > W + 20) Object.assign(p, spawn(false)); const fl = p.a * (0.6 + 0.4 * Math.sin(t / 220 + p.ph));
      if (p.ink) { g.fillStyle = `rgba(120,0,8,${fl * 0.5})`; g.beginPath(); g.ellipse(p.x, p.y, p.r * 2.2, p.r * 1.2, p.ph, 0, 7); g.fill(); } else { g.fillStyle = `rgba(255,${80 + (p.ph * 20 | 0)},40,${fl})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.fillStyle = `rgba(255,40,20,${fl * 0.18})`; g.beginPath(); g.arc(p.x, p.y, p.r * 4, 0, 7); g.fill(); } }
    g.globalCompositeOperation = 'source-over'; };
  fit(); addEventListener('resize', fit); if (reduce) { g.drawImage(sc.c, 0, 0); } else raf = requestAnimationFrame(frame);
}
// the logo: brush-style BLEACH drawn on a canvas (rough edges, ink speckle), ブリーチ under it
function logo() {
  const c = document.createElement('canvas'), w = 940, hh = 330; c.width = w; c.height = hh; const g = c.getContext('2d'); const R = rnd(77);
  g.save(); g.translate(18, 0); g.transform(1, 0, -0.16, 1, 30, 0); g.font = `900 210px Impact,'Arial Black','Helvetica Neue',sans-serif`; g.textBaseline = 'alphabetic';
  // red ink slash behind
  g.fillStyle = '#b10f16'; for (let i = 0; i < 60; i++) { const t = i / 60, x = 20 + t * 860, y = 175 - t * 40 + Math.sin(t * 5) * 6, ww = 46 * Math.sin(Math.PI * Math.min(1, t * 1.1)); g.globalAlpha = 0.35 + R() * 0.3; g.beginPath(); g.ellipse(x, y, ww * 1.6, ww * 0.5, -0.05, 0, 7); g.fill(); } g.globalAlpha = 1;
  g.lineJoin = 'round'; g.strokeStyle = '#000'; g.lineWidth = 16; g.strokeText('BLEACH', 0, 205);
  for (let i = 0; i < 6; i++) { g.fillStyle = i < 5 ? '#e9e3de' : '#ffffff'; g.fillText('BLEACH', (R() - 0.5) * 4, 205 + (R() - 0.5) * 4); }
  g.globalCompositeOperation = 'destination-out'; // brush wear: speckle + dry streaks cut out of the letters
  for (let i = 0; i < 900; i++) { const x = R() * 860, y = 40 + R() * 175; g.globalAlpha = 0.6 + R() * 0.4; g.beginPath(); g.arc(x, y, R() * 2.6, 0, 7); g.fill(); }
  for (let i = 0; i < 22; i++) { const y = 40 + R() * 170, x = R() * 820; g.globalAlpha = 0.5; g.fillRect(x, y, 30 + R() * 80, 1 + R() * 2); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.restore();
  g.font = `800 64px 'Hiragino Kaku Gothic Pro','Yu Gothic','Noto Sans JP','Noto Sans CJK JP',sans-serif`; g.lineWidth = 9; g.strokeStyle = '#000'; g.strokeText('ブリーチ', 360, 300); g.fillStyle = '#e31b23'; g.fillText('ブリーチ', 360, 300);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(200,12,20,${0.5 + R() * 0.5})`; g.beginPath(); g.arc(700 + R() * 220, 230 + R() * 90, R() * 5, 0, 7); g.fill(); }
  return c;
}

function brush(lines) { // brush-style lines (white then red) on a canvas: heavy italic letters, dry-brush wear, ink flecks
  const c = document.createElement('canvas'), lh = 74, hh = lines.length * lh + 30, F = `italic 900 60px Impact,'Arial Black','Helvetica Neue',system-ui,sans-serif`; let g = c.getContext('2d'); g.font = F; const w = Math.ceil(Math.max(...lines.map(([t]) => g.measureText(t).width)) + 110); c.width = w; c.height = hh; g = c.getContext('2d'); const R = rnd(31);
  g.textAlign = 'right'; g.font = F; g.lineJoin = 'round';
  lines.forEach(([t, col], i) => { const y = 66 + i * lh; g.save(); g.translate(w - 14, y); g.rotate(-0.045); g.lineWidth = 10; g.strokeStyle = '#000'; g.strokeText(t, 0, 0); g.fillStyle = col; g.fillText(t, 0, 0);
    g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 260; k++) { g.globalAlpha = 0.7; g.beginPath(); g.arc(-R() * w * 0.95, -50 + R() * 58, R() * 2.2, 0, 7); g.fill(); } for (let k = 0; k < 9; k++) g.fillRect(-R() * w * 0.9, -48 + R() * 50, 20 + R() * 60, 1.3); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.restore(); });
  return c;
}
// ---------------- data (real only) ----------------
function who() {
  const app = SL(); let p = app.playing && app.profile; if (!p) { try { p = app.bwm && app.bwm.p && app.bwm.p(); } catch (e) { p = null; } }
  return p && p.name ? { name: p.name, lv: p.level, rank: rankOfB(p.bleach) } : null;
}
const rankOfB = (b) => { try { return b && b.race ? rankOf(b).name : ''; } catch (e) { return ''; } };
// the Bleach world's own update log: only Bleach lines (Trae 11:40 PM), newest first; entries with none are left out
const BW_RE = /Bleach|Soul (Reaper|Society)|Senkaimon|Zanpak|Shikai|Bankai|Hueco|Karakura|Quincy/;
export const bleachLog = (L, w) => (L || []).map(e => ({ ...e, items: (e.items || []).filter(t => (w || ((x) => BW_RE.test(x)))(t)) })).filter(e => e.items.length);
const ulog = () => { const a = SL(); return a.bwm ? bleachLog(a.bwm.L, a.bwm.w) : []; };
function logList(L, cls) { const sc = H('div', { class: cls }); L.forEach((e, i) => sc.append(H('div', { class: 'en' }, H('div', {}, H('b', {}, e.v), H('small', {}, e.date || ''), i === 0 ? H('span', { class: 'nw' }, 'NEW') : null), H('ul', {}, ...e.items.map(x => H('li', {}, x)))))); if (!L.length) sc.append(H('p', { style: 'opacity:.7;font-size:13px' }, 'No Bleach world updates yet.')); return sc; }
function fullLog(root) { // the whole Bleach update log, same style, bigger
  const L = ulog(); const close = () => { o.remove(); removeEventListener('keydown', k, true); }; const k = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } };
  const o = H('div', { class: 'fl', id: 'bwmFull', role: 'dialog', 'aria-label': 'Bleach update log', onpointerdown: (e) => { if (e.target === o) close(); } }, H('section', { class: 'ul big' }, H('h3', { html: svg('log') + 'UPDATE LOG' }, H('small', {}, 'Bleach world'), H('button', { class: 'x', 'aria-label': 'Close', onclick: () => { snd('click'); close(); } }, '✕')), logList(L, 'sc')));
  addEventListener('keydown', k, true); root.append(o);
  // older entries (before v1.117.6) live in ulog30.js next to this chunk: their Bleach lines join the end of the full log
  import(new URL('ulog30.js' + new URL(import.meta.url).search, import.meta.url).href).then(m => { const O = bleachLog(m.OLD_LOG, (SL().bwm || {}).w); if (O.length && o.isConnected) { const sc = o.querySelector('.sc'), p = sc.querySelector('p'); if (p) p.remove(); for (const en of logList(O, 'sc').children) sc.append(en); } }, () => {});
  return o;
}

// ---------------- the menu ----------------
let open = null;
function build(mode, root, A) { // mode 'title' | 'pause'; A: { key: () => action }
  if (!document.getElementById('bwmCss')) { const s = H('style', { id: 'bwmCss' }); s.textContent = CSS; document.head.append(s); }
  const lay = H('div', { id: 'bwm', class: mode, role: mode === 'pause' ? 'dialog' : null, 'aria-label': 'Bleach menu' });
  const cv = H('canvas', { class: 'bg', 'aria-hidden': 'true' }); const inn = H('div', { class: 'in' });
  const lg = H('div', { class: 'lg', 'aria-label': 'Bleach' }, logo());
  const W = who(); const wb = W && W.name ? H('div', { class: 'wb', id: 'bwmWho' }, H('b', {}, 'Welcome back, ', H('em', {}, W.name)), H('small', {}, W.rank ? ['Rank: ', H('i', {}, W.rank), ' | '] : null, W.lv ? `Lv. ${W.lv}` : null)) : null;
  const items = [
    ['enter', 'torii', mode === 'pause' ? 'RETURN TO THE SOUL SOCIETY' : 'ENTER THE SOUL SOCIETY', mode === 'pause' ? 'Resume your journey...' : 'Begin your journey...'],
    ['character', 'person', 'CHARACTER', 'View your profile...'],
    ['clans', 'clan', 'CLANS', 'Discover your lineage...'],
    ['log', 'log', 'UPDATE LOG', 'See what\u2019s new...'],
    ['shop', 'shop', 'SHOP', 'Get exclusive items...'],
    ['settings', 'gear', 'SETTINGS', 'Adjust your game settings...'],
    ['credits', 'star', 'CREDITS', 'See the contributors...'],
  ].filter(([k]) => A[k]);
  const nav = H('nav', { 'aria-label': 'Bleach menu' }); let sel = 0;
  const btns = items.map(([k, ic, t, sub], i) => { const b = H('button', { class: 'bt' + (i === 0 ? ' hot' : ''), id: 'bwm_' + k, 'data-k': k, onpointerenter: () => { setSel(i); snd('hover'); }, onfocus: () => setSel(i), onclick: () => { snd('click'); A[k](); } }, H('i', { html: svg(ic) }), H('span', {}, H('b', {}, t), H('small', {}, sub))); nav.append(b); return b; });
  const setSel = (i) => { sel = (i + btns.length) % btns.length; btns.forEach((b, j) => b.classList.toggle('sel', j === sel)); };
  // the update log panel (where the mockup had Daily Quests): the game's own update log, newest first, scrollable
  const L = ulog(); const sc = logList(L, 'sc'); sc.id = 'bwmLog';
  const ul = H('section', { class: 'ul', id: 'bwmUl', 'aria-label': 'Update log' }, H('h3', { html: svg('log') + 'UPDATE LOG' }, H('small', {}, L[0] ? L[0].v : '')), sc, H('button', { class: 'rm', id: 'bwmLogMore', onclick: () => { snd('click'); A.log(); } }, 'Read the full log'));
  const sl = H('div', { class: 'sl', 'aria-label': 'Become stronger... Unlock your true power...' }, brush([['BECOME STRONGER...', '#f1ebe6'], ['UNLOCK YOUR TRUE POWER...', '#e3161e']]));
  const aw = H('div', { class: 'aw' }, 'SOUL SOCIETY AWAITS...');
  const ch = H('div', { class: 'ch' }, ...(A.chips || []).map(([id, t, fn]) => H('button', { id, onclick: () => { snd('click'); fn(); }, onpointerenter: () => snd('hover') }, t)));
  const sv = H('div', { class: 'sv', id: 'bwmSrv' }, H('i'), H('span', {}, ''), A.ver ? H('small', {}, A.ver) : null);
  const srv = () => { const s = A.server && A.server(); if (!s) { sv.style.display = 'none'; return; } sv.style.display = ''; sv.classList.toggle('on', !!s.on); sv.children[1].textContent = 'Server: ' + s.text; };
  srv(); const st = setInterval(() => { if (!lay.isConnected) { clearInterval(st); return; } srv(); }, 2000);
  inn.append(lg, wb || '', nav, ul, sl, ch, aw, sv); lay.append(cv, inn); root.append(lay); bgRun(cv, lay);
  const key = (e) => { if (!lay.isConnected) { removeEventListener('keydown', key, true); return; } if (document.querySelector('.modal.show,.bwPanel,#worldPick,#bwmFull')) return;
    if (e.key === 'ArrowDown' || e.key === 's' && mode === 'pause') { setSel(sel + 1); snd('hover'); } else if (e.key === 'ArrowUp' || e.key === 'w' && mode === 'pause') { setSel(sel - 1); snd('hover'); } else if (e.key === 'Enter' && document.activeElement && !nav.contains(document.activeElement) && document.activeElement.tagName !== 'BUTTON') { snd('click'); A[items[sel][0]](); } else return; e.preventDefault(); e.stopPropagation(); };
  addEventListener('keydown', key, true);
  return lay;
}

// ---------------- door 1: the title menu (Bleach picked) ----------------
const click = (r, id) => () => { const b = r.querySelector('#' + id) || document.getElementById(id); if (b) b.click(); };
export function title(mm) {
  if (!mm || !mm.isConnected || mm.querySelector('#bwm')) return;
  const app = SL(); const C = (id) => mm.querySelector('#' + id) ? click(mm, id) : null;
  const A = {
    enter: C('btnPlay'), character: C('btnStats'), clans: C('btnClans'), log: () => fullLog(mm), settings: C('btnSettings'), credits: C('btnCredits'),
    // the shop is the game's own (Tetsu's) and needs a loaded character, so it opens right after you land in the world
    shop: app.bwm && app.bwm.s && C('btnPlay') ? () => { try { sessionStorage.setItem('bwmShop', '1'); } catch (e) {} mm.querySelector('#btnPlay').click(); } : null,
    chips: [['bwmWorld', '🌍 World: Bleach', C('btnWorld')], ['bwmSlots', '☰ Save Slots', C('btnSlots2')], ['bwmNew', '✦ New', C('btnCreate')], ['bwmCloud', '☁ Cloud Save', C('btnCloud')]].filter(x => x[2]),
    server: () => { const c = mm.querySelector('#mpStatus'); if (!c || !c.classList.contains('on')) return null; const t = (c.textContent || '').trim(); return t ? { on: true, text: t.replace(/players online:\s*/i, 'Online · ') } : null; }, // only a live, answering server check is shown; an unreachable or still-checking server hides the line (no false "Offline")
    ver: ((mm.querySelector('#gameVersion') || {}).textContent || '').trim(),
  };
  mm.classList.add('bwmOn'); build('title', mm, A);
  // the normal menu's own 3D character stage and sky fx keep drawing while hidden: let them stop (they end when their canvas leaves the page)
  setTimeout(() => { if (!mm.classList.contains('bwmOn')) return; for (const c of mm.querySelectorAll('canvas:not(#bwm canvas)')) c.remove(); }, 2200);
}

// ---------------- door 2: the Bleach world pause menu (Esc / ☰ Menu) ----------------
export function attach(api) {
  const app = api.app; let lay = null;
  const others = () => ((app.bw && app.bw.state && app.bw.state.plugins) || []).filter(p => p !== me);
  const close = () => { if (lay) { lay.remove(); lay = null; open = null; app.input.enabled = true; } };
  const sub = (fn) => () => { close(); fn(); };
  const menuTab = (t) => () => { if (app.saveNow) app.saveNow(false); app.openMenu && app.openMenu(t, { solo: true }); };
  function show() {
    if (lay) return; app.input.enabled = false; app.input.releaseLock && app.input.releaseLock(); const B = app.bwm || {};
    const A = {
      enter: close,
      character: sub(menuTab('stats')),
      clans: sub(() => { const ex = window.__bwClans; if (ex && ex.open) return ex.open(); const b = document.getElementById('bwClanBtn') || null; if (b) return b.click(); menuTab('clan')(); }),
      log: () => fullLog(lay),
      shop: B.s ? sub(() => { app.menuOpen = true; app.input.enabled = false; B.s(); }) : null,
      settings: sub(menuTab('settings')),
      credits: B.c && api.D && api.D.modal ? sub(() => api.D.modal('creditsModal', 'Credits', B.c(), { wide: true, onClose: () => { app.input.enabled = true; } })) : null,
      chips: [['bwmMap', '🗺 World Map', sub(() => app.bw.openMap())], ['bwmSwitch', '🌍 Switch World', sub(() => { const pw = api.D && api.D.pickWorld; pw ? pw(id => { if (id !== 'bleach') app.bw.exit(); }) : app.bw.exit(); })], ['bwmTitle', '⌂ Title Screen', sub(() => { app.bw.exit(true); app.quitToMenu && app.quitToMenu(); })]],
      server: () => { const s = window.__slServer; return s && s.online != null ? { on: true, text: 'Online · ' + s.online + ' online' } : null; },
    };
    lay = build('pause', document.body, A); open = lay;
  }
  const me = { ui: (a) => {
      if (a !== 'escape' && a !== 'menu') return false;
      const ms = document.querySelector('.modal.show'); if (ms && ms.close) { ms.close(); return true; }
      const fl = document.getElementById('bwmFull'); if (fl) { fl.remove(); return true; }
      if (lay) { close(); return true; }
      for (const p of others()) { try { if (p.ui && p.ui(a)) return true; } catch (e) {} }
      if (document.querySelector('.bwPanel')) return false; // a Bleach panel (map, clan spin) is open: bw.js closes it
      show(); return true; },
    onEnter: () => { if (app.bw) app.bw.openMenu = show; window.__bwMenu = { open: show, close };
      let n = 0; try { if (sessionStorage.getItem('bwmShop')) { sessionStorage.removeItem('bwmShop'); const w = setInterval(() => { if (++n > 240) return clearInterval(w); if (!api.app.bw.active || app.cineActive || document.querySelector('.modal.show,#bwFade.on,.bwPanel') || document.body.classList.contains('cineOn') || [...document.querySelectorAll('[id*=ntro],[class*=ntro]')].some(e => e.offsetParent)) return; clearInterval(w); const B = app.bwm || {}; if (B.s) { app.menuOpen = true; app.input.enabled = false; B.s(); } }, 500); } } catch (e) {} },
    onExit: () => close() };
  // the HUD's ☰ Menu button is a capture-phase listener away from this menu (works with bw.js's own button and the Bleach HUD's)
  document.addEventListener('click', (e) => { const t = e.target && e.target.closest && e.target.closest('#bwMenuBtn,[data-bw-menu]'); if (!t || !api.app.bw || !api.app.bw.active) return; e.stopPropagation(); e.preventDefault(); show(); }, true);
  return me;
}

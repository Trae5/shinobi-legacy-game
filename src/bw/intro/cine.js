// v1.120.29t BLEACH WORLD INTRO (Trae, Nov 11 10:42 PM: "when you switch worlds we need a intro for the world ur in ... exactly like [the naruto one]
// but for bleach add spiritual pressure and stuff and people popping bankai and a lot of vfx and sfx real looking swords").
// Same format as the Naruto intro (src/intro/cine.js): letterboxed, lower-third subtitles, Skip / any key / a tap skips, a synthesized score,
// deterministic in time t (?bwIntroRec=1 renders frame by frame through window.__bwi.frame(t) and the score offline through __bwi.wav()).
// Shots: night Soul Society skyline, the Senkaimon opens, a captain's spiritual pressure cracks the courtyard, Soul Reapers clash (blade lock with
// sparks, flash-step exchange), the renegade's Shikai, the captain's Bankai (pillar to the sky, shockwave, debris, name slam), a crescent slash wave,
// the player lands in the smoke, title card. Original writing; no voice. Three.js classes come from the game's bundle (one three instance).
import { CUE as C, SHOTS, WHO, SUBS } from './cues.js';
import { katanaInit, buildKatana } from './katana.js';
import { score } from './audio.js';
export const LEN = C.LEN;
const PI = Math.PI, TAU = PI * 2;
const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
const eo = (x) => { x = cl(x); return 1 - (1 - x) ** 3; };
const ei = (x) => { x = cl(x); return x * x * x; };
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => cl((t - a) / (b - a));
const H = (a, b = 0) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const shotAt = (t) => { let s = SHOTS[0]; for (const x of SHOTS) if (t >= x[0]) s = x; return s; };
export function play(d, done) {
  const T = d.T3, D = d.D; katanaInit(T); const REC = !!d.rec;
  const LOW = !!d.isTouch || d.q === 'low', QN = LOW ? 0.45 : 1;
  const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  // ---------------- DOM: webgl canvas + 2D overlay (letterbox, haze, flashes, subtitles, title) ----------------
  const el = document.createElement('div'); el.id = 'bwIntro'; el.style.cssText = 'position:fixed;inset:0;z-index:240;background:#000;opacity:1;touch-action:none;user-select:none';
  const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; el.append(cv);
  const fx = document.createElement('canvas'); fx.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none'; el.append(fx); const g2 = fx.getContext('2d');
  const btn = (txt, css) => { const b = document.createElement('button'); b.textContent = txt; b.style.cssText = 'position:absolute;z-index:2;border:1px solid #e0261d88;background:rgba(10,5,6,.62);color:#f2ece6;font:700 15px system-ui,sans-serif;letter-spacing:.08em;padding:9px 18px;border-radius:4px;cursor:pointer;' + css; el.append(b); return b; };
  const skip = btn('Skip \u25B8', 'right:22px;bottom:22px'); skip.id = 'bwIntroSkip';
  const snd = btn('\uD83D\uDD0A Sound', 'left:22px;bottom:22px;display:none'); snd.id = 'bwIntroSound';
  if (REC) skip.style.display = 'none';
  document.body.append(el);
  let r; try { r = new d.Renderer({ canvas: cv, antialias: !LOW, powerPreference: 'high-performance', preserveDrawingBuffer: REC }); } catch (e) { el.remove(); done && done(); return null; }
  r.outputColorSpace = 'srgb'; r.setPixelRatio(REC ? 1 : Math.min(devicePixelRatio || 1, LOW ? 1 : 1.5)); r.setClearColor(0x000000, 1);
  const scene = new T.Scene(); scene.fog = new T.Fog(0x0b1124, 60, 420); scene.background = new T.Color(0x05070f);
  const cam = new T.PerspectiveCamera(45, 16 / 9, 0.05, 2000); cam.rotation.order = 'YXZ';
  const disp = []; const keep = (o) => { disp.push(o); return o; };
  const ADD = T.AdditiveBlending, dot = D.softDot();
  const add = (o, p = scene) => { p.add(o); return o; };
  const can = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const ctex = (c) => { const t = keep(new T.CanvasTexture(c)); t.colorSpace = 'srgb'; return t; };
  // ---------------- textures ----------------
  const puff = (() => { const [c, g] = can(64, 64); for (let i = 0; i < 9; i++) { const x = 32 + (H(i, 1) - 0.5) * 22, y = 32 + (H(i, 2) - 0.5) * 22, rr = 12 + H(i, 3) * 16; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); } return ctex(c); })();
  const flame = (() => { const [c, g] = can(64, 64); const gr = g.createRadialGradient(32, 40, 2, 32, 36, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(52, 26, 56, 46, 32, 62); g.bezierCurveTo(8, 46, 12, 26, 32, 2); g.fill(); return ctex(c); })();
  // ---------------- sky: gradient dome, stars, moon, clouds ----------------
  { const geo = keep(new T.SphereGeometry(1500, 32, 18)); const P = geo.attributes.position, col = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 1500, x = P.getX(i) / 1500, z = P.getZ(i) / 1500; const k = cl(y * 1.6); const glow = Math.max(0, x * -0.3 + z * -0.95) ** 6 * (1 - k) * 0.5;
      col[i * 3] = lerp(0.1, 0.012, k) + glow * 0.5; col[i * 3 + 1] = lerp(0.13, 0.018, k) + glow * 0.6; col[i * 3 + 2] = lerp(0.24, 0.05, k) + glow * 0.9; }
    geo.setAttribute('color', new T.BufferAttribute(col, 3)); add(new T.Mesh(geo, keep(new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })))).renderOrder = -10; }
  { const N = LOW ? 700 : 1600, p = new Float32Array(N * 3), c4 = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const a = H(i, 11) * TAU, y = 0.08 + H(i, 12) ** 0.7 * 0.9, rr = Math.sqrt(1 - y * y);
      p.set([Math.cos(a) * rr * 1400, y * 1400, Math.sin(a) * rr * 1400], i * 3); const b = 0.35 + H(i, 13) ** 3 * 0.65; c4.set([b * 0.85, b * 0.9, b, 1], i * 4); }
    const g = keep(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c4, 4));
    add(new T.Points(g, keep(new T.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, fog: false, depthWrite: false, map: dot })))).renderOrder = -9; }
  const MOON = V3(-0.28, 0.33, -1).normalize();
  { const [c, g] = can(256, 256); const gr = g.createRadialGradient(128, 128, 40, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.42, 'rgba(240,244,255,1)'); gr.addColorStop(0.45, 'rgba(170,190,240,.45)'); gr.addColorStop(1, 'rgba(60,80,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(150,160,190,' + (0.12 + H(i, 21) * 0.2) + ')'; g.beginPath(); g.arc(90 + H(i, 22) * 80, 90 + H(i, 23) * 80, 4 + H(i, 24) * 13, 0, TAU); g.fill(); }
    const s = add(new T.Sprite(keep(new T.SpriteMaterial({ map: ctex(c), fog: false, depthWrite: false, transparent: true })))); s.scale.setScalar(260); s.position.copy(MOON).multiplyScalar(1300); s.renderOrder = -8;
    const h2 = add(new T.Sprite(keep(new T.SpriteMaterial({ map: dot, color: 0x5a78d8, transparent: true, opacity: 0.35, fog: false, depthWrite: false, blending: ADD })))); h2.scale.setScalar(900); h2.position.copy(s.position); h2.renderOrder = -8; }
  for (let i = 0; i < (LOW ? 10 : 22); i++) { const s = add(new T.Sprite(keep(new T.SpriteMaterial({ map: puff, color: 0x1c2440, transparent: true, opacity: 0.5, fog: false, depthWrite: false }))));
    const a = -1.9 + H(i, 31) * 1.8, rr = 900 + H(i, 32) * 300; s.position.set(Math.sin(a) * rr, 120 + H(i, 33) * 260, -Math.cos(a) * rr); s.scale.set(380 + H(i, 34) * 300, 120 + H(i, 35) * 80, 1); s.renderOrder = -7; }
  // ---------------- lights ----------------
  add(new T.HemisphereLight(0x6a80c8, 0x1a1418, 1.05)); const moonL = add(new T.DirectionalLight(0xc8d6ff, 1.6)); moonL.position.copy(MOON).multiplyScalar(80); const keyL = add(new T.DirectionalLight(0xffffff, 0)); keyL.position.set(4, 10, 14);
  // ---------------- ground: stone courtyard ----------------
  const stoneTex = (() => { const [c, g] = can(256, 256); g.fillStyle = '#4a4a50'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 88 + H(x + y * 8, 41) * 40 | 0; g.fillStyle = `rgb(${v},${v},${v + 6})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); }
    g.globalAlpha = 0.12; for (let i = 0; i < 500; i++) { g.fillStyle = H(i, 42) > 0.5 ? '#fff' : '#000'; g.fillRect(H(i, 43) * 256, H(i, 44) * 256, 2, 2); } const t = ctex(c); t.wrapS = t.wrapT = 1000; t.repeat.set(70, 70); return t; })();
  { const g = keep(new T.PlaneGeometry(1200, 1200, 1, 1)); g.rotateX(-PI / 2); add(new T.Mesh(g, keep(new T.MeshToonMaterial({ color: 0x8a8c96, map: stoneTex })))); }
  // ---------------- Seireitei: white walls, dark tiled roofs, tiered towers (merged by material) ----------------
  const parts = { wall: [], roof: [] };
  const put = (kind, geo, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => { const g = geo.clone(); g.scale(sx, sy, sz); if (ry) g.rotateY(ry); g.translate(x, y, z); parts[kind].push(g.index ? g.toNonIndexed() : g); g.index && g.dispose(); };
  const BOX = keep(new T.BoxGeometry(1, 1, 1)), PYR = keep(new T.ConeGeometry(0.7072, 1, 4, 1)); PYR.rotateY(PI / 4);
  const house = (x, z, w, dd, h, ry, tiers = 1) => { let y = 0; for (let k = 0; k < tiers; k++) { const s = 1 - k * 0.22, hh = k ? h * 0.62 : h; put('wall', BOX, x, y + hh / 2, z, ry, w * s, hh, dd * s); y += hh; put('roof', PYR, x, y + h * 0.18, z, ry, w * s * 1.42, h * 0.38, dd * s * 1.42); y += h * 0.22; } };
  for (const sx of [-1, 1]) for (let z = -60; z < 40; z += 10) { put('wall', BOX, sx * 24, 3, z + 5, 0, 1.6, 6, 10); put('roof', BOX, sx * 24, 6.3, z + 5, 0, 3.2, 0.5, 10.4); }
  for (let x = -60; x < 60; x += 10) { put('wall', BOX, x + 5, 3.5, -64, 0, 10, 7, 1.6); put('roof', BOX, x + 5, 7.2, -64, 0, 10.4, 0.5, 3); }
  { let i = 0; for (const [rad, n] of [[70, 26], [120, 40], [190, 54], [280, 64]]) for (let k = 0; k < n; k++, i++) { const a = (k / n) * TAU + H(i, 51) * 0.2; const rr = rad + H(i, 52) * 30; const x = Math.sin(a) * rr, z = -Math.cos(a) * rr * 0.9 - 20; if (Math.abs(x) < 30 && z > -70) continue;
      const big = H(i, 53); house(x, z, 9 + big * 10, 7 + H(i, 54) * 8, 4 + big * 6, a + (H(i, 55) - 0.5) * 0.3, big > 0.82 ? 3 : big > 0.55 ? 2 : 1); } }
  house(0, -330, 46, 46, 22, 0.1, 5); house(-90, -150, 16, 16, 9, 0.5, 4); house(110, -190, 14, 14, 8, -0.3, 4);
  const mats = { wall: keep(new T.MeshToonMaterial({ color: 0xe6e2da })), roof: keep(new T.MeshToonMaterial({ color: 0x2a2c36 })) };
  const merge = (list) => { let n = 0; for (const g of list) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
    for (const g of list) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); } const m = keep(new T.BufferGeometry()); m.setAttribute('position', new T.BufferAttribute(P, 3)); m.setAttribute('normal', new T.BufferAttribute(N, 3)); return m; };
  for (const k of Object.keys(parts)) add(new T.Mesh(merge(parts[k]), mats[k]));
  { const L = []; for (let i = 0; i < (LOW ? 60 : 140); i++) { const a = H(i, 61) * TAU, rr = 50 + H(i, 62) * 260; const x = Math.sin(a) * rr, z = -Math.cos(a) * rr * 0.9 - 20; if (Math.abs(x) < 30 && z > -70) continue; L.push(x, 2 + H(i, 63) * 6, z); }
    for (let z = -55; z < 35; z += 10) L.push(-22.6, 4.6, z, 22.6, 4.6, z);
    const g = keep(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(new Float32Array(L), 3)); add(new T.Points(g, keep(new T.PointsMaterial({ size: 1.6, map: dot, color: 0xffa24a, transparent: true, opacity: 0.9, depthWrite: false, blending: ADD, fog: false })))); }
  // ---------------- the Senkaimon: a red-lacquer frame, two sliding shoji doors, light behind ----------------
  const GZ = -26; const gate = add(new T.Group()); gate.position.set(0, 0, GZ);
  const lac = keep(new T.MeshToonMaterial({ color: 0x14100e })), red = keep(new T.MeshToonMaterial({ color: 0x8a1712 })), gold = keep(new T.MeshToonMaterial({ color: 0xb88a3a }));
  const gm = (geo, m, x, y, z) => { const o = new T.Mesh(keep(geo), m); o.position.set(x, y, z); gate.add(o); return o; };
  for (const sx of [-1, 1]) { gm(new T.BoxGeometry(1.1, 15, 1.1), red, sx * 6, 7.5, 0); gm(new T.BoxGeometry(1.6, 1.2, 1.6), lac, sx * 6, 0.6, 0); gm(new T.BoxGeometry(1.4, 0.5, 1.4), gold, sx * 6, 14.9, 0); }
  gm(new T.BoxGeometry(16.5, 1.2, 1.5), lac, 0, 15.6, 0); gm(new T.BoxGeometry(14, 0.7, 1.0), red, 0, 13.6, 0); gm(new T.BoxGeometry(2.6, 2.2, 0.4), lac, 0, 14.6, 0.6);
  { const sw = gm(new T.BoxGeometry(18, 0.35, 2.2), lac, 0, 16.3, 0); sw.rotation.z = 0; for (const sx of [-1, 1]) { const tip = gm(new T.BoxGeometry(2.2, 0.35, 2.2), lac, sx * 9.6, 16.6, 0); tip.rotation.z = sx * 0.3; } }
  const shoji = (() => { const [c, g] = can(128, 256); g.fillStyle = '#efe8d6'; g.fillRect(0, 0, 128, 256); g.strokeStyle = '#1a120e'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 250); g.lineWidth = 3; for (let x = 32; x < 128; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let y = 32; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } return ctex(c); })();
  const doorM = keep(new T.MeshBasicMaterial({ map: shoji, color: 0xaeb4c8 }));
  const doors = [-1, 1].map(sx => gm(new T.BoxGeometry(5.6, 12.6, 0.25), doorM, sx * 2.8, 6.6, 0));
  const gateLight = gm(new T.PlaneGeometry(11, 13), keep(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: ADD, depthWrite: false, fog: false })), 0, 6.6, -0.3);
  const rays = []; for (let i = 0; i < 9; i++) { const o = gm(new T.PlaneGeometry(1, 1), keep(new T.MeshBasicMaterial({ map: dot, color: 0xbcd4ff, transparent: true, opacity: 0, blending: ADD, depthWrite: false, fog: false, side: T.DoubleSide })), (i - 4) * 1.2, 1.2, 14);
    o.scale.set(1.6 + H(i, 71) * 2, 30, 1); o.rotation.set(-PI / 2, 0, (i - 4) * 0.05); rays.push(o); }
  // ---------------- characters (the game's own rig) + katanas ----------------
  const mkChar = (ap, kat) => { let m; try { m = D.buildCharacter(ap, { outline: false }); } catch (e) { m = D.buildCharacter({ body: 'male', style: 'blocky' }, { outline: false }); } add(m.root);
    const P = m.parts || {}; const holder = new T.Group(); holder.position.set(0, -0.33, 0.02); (P.armR ? P.armR.el : m.root).add(holder);
    const k = kat ? buildKatana(kat) : null; if (k) { k.position.set(0, -k.userData.yc, 0.06); holder.add(k); } return { m, P, holder, k, hips0: P.hips ? P.hips.position.y : 0.92 }; };
  const SR = { body: 'male', style: 'blocky', skin: '#e8c4a0', outfit: '#121216', headband: 'none' };
  const CAP = mkChar({ ...SR, hairstyle: 'swept', hair: '#dfe3ea', eyes: '#86b4ff', cloak: 'kage', face: 'strong', build: 'broad' }, { len: 0.86 });
  const REN = mkChar({ ...SR, hairstyle: 'spiky', hair: '#b81e26', eyes: '#ff3a2a', acc: 'scarf', face: 'sharp', skin: '#d9ab86' }, { len: 0.8, guard: 'square', wrap: 0xd03030 });
  const LT1 = mkChar({ ...SR, hairstyle: 'messy', hair: '#1a1418', eyes: '#3a2a20', face: 'sharp' }, { len: 0.76 });
  const LT2 = mkChar({ ...SR, body: 'female', hairstyle: 'wavy', hair: '#3a2050', eyes: '#7a4aa0' }, { len: 0.72 });
  const GR1 = mkChar({ ...SR, hairstyle: 'spiky', hair: '#2a2a2a', eyes: '#c02020', outfit: '#1a1012', armor: 'anbu' }, { len: 0.78, guard: 'square' });
  const GR2 = mkChar({ ...SR, hairstyle: 'messy', hair: '#5a3a20', eyes: '#c02020', outfit: '#1a1012' }, { len: 0.78, guard: 'square' });
  const PLY = mkChar(d.appearance || { ...SR, hairstyle: 'messy', hair: '#22121a', eyes: '#c01822', outfit: '#16161c' }, null);
  { const saya = new T.Group(); const sk = buildKatana({ len: 0.76 }); sk.userData.blade.visible = false; saya.add(sk); const sc = new T.Mesh(keep(new T.CylinderGeometry(0.018, 0.022, 0.8, 10)), keep(new T.MeshToonMaterial({ color: 0x0d0b0e }))); sc.rotation.x = PI / 2; sc.position.set(0, sk.userData.yc, 0.43); sc.scale.x = 0.7; saya.add(sc);
    const hp = PLY.P.hips || PLY.m.root; saya.position.set(-0.24, 0.0, 0.08); saya.rotation.set(0.5, PI - 0.25, 0); hp.add(saya); }
  const CHARS = [CAP, REN, LT1, LT2, GR1, GR2, PLY];
  const renShikai = buildKatana({ len: 1.18, w: 0.044, guard: 'square', wrap: 0xd03030, glow: 0xff3018, col: 0x8a7070, sori: 0.05 });
  { const sb = renShikai.userData.blade; const spM = keep(new T.MeshBasicMaterial({ color: 0xff4a20 })); for (let i = 0; i < 6; i++) { const sp = new T.Mesh(keep(new T.ConeGeometry(0.012, 0.07, 4)), spM); sp.position.set(0, 0.05 + i * 0.004, 0.2 + i * 0.15); sp.rotation.x = -0.6; sb.add(sp); } }
  renShikai.position.copy(REN.k.position); renShikai.visible = false; REN.holder.add(renShikai);
  const capBankai = buildKatana({ len: 1.12, w: 0.04, dark: true, glow: 0x6aa8ff, guard: 'square', wrap: 0x101014 }); capBankai.position.copy(CAP.k.position); capBankai.visible = false; CAP.holder.add(capBankai);
  // ---------------- poses: R/L = [shoulder x, shoulder z, elbow x], hold = sword holder [x, z], tor = [x, y], hip = drop, leg = [hipL, kneeL, hipR, kneeR] ----------------
  const PS = {
    idle: { R: [-0.35, -0.05, -0.25], L: [0.05, 0.08, -0.2], hold: [1.15, 0] },
    guard: { R: [-1.0, -0.32, -0.55], L: [-0.95, 0.5, -0.75], hold: [1.1, 0.35], tor: [0.08, 0], leg: [-0.25, 0.3, 0.2, 0.15] },
    jodan: { R: [-2.85, -0.12, -0.25], L: [-2.7, 0.3, -0.25], hold: [0.8, 0.2], tor: [-0.12, 0] },
    cut: { R: [-1.15, -0.12, -0.08], L: [-1.05, 0.32, -0.15], hold: [1.38, 0.1], tor: [0.32, 0], leg: [-0.55, 0.45, 0.4, 0.2], hip: 0.12 },
    sideA: { R: [-1.45, -1.35, -0.3], L: [-0.5, 0.4, -0.4], hold: [1.65, -1.3], tor: [0.1, 0.8] },
    sideB: { R: [-1.5, 1.25, -0.2], L: [-0.4, 0.5, -0.4], hold: [1.7, 1.35], tor: [0.15, -0.85], leg: [-0.4, 0.35, 0.35, 0.2], hip: 0.06 },
    lock: { R: [-1.55, -0.42, -0.45], L: [-1.45, 0.55, -0.65], hold: [1.25, 0.75], tor: [0.28, 0.15], leg: [-0.6, 0.45, 0.55, 0.35], hip: 0.12 },
    up: { R: [-2.95, -0.05, -0.1], L: [-0.2, 0.5, -0.3], hold: [1.55, 0], tor: [-0.15, 0] },
    present: { R: [-1.55, -0.1, -0.05], L: [-1.45, 0.55, -0.15], hold: [1.58, 0.05], tor: [0.05, -0.2], leg: [-0.45, 0.5, 0.5, 0.3], hip: 0.12 },
    shoulder: { R: [-2.4, -0.9, -1.3], L: [-1.8, -0.2, -1.4], hold: [1.2, -0.4], tor: [0.0, 0.9], leg: [-0.5, 0.45, 0.45, 0.25], hip: 0.1 },
    follow: { R: [-0.9, 1.3, -0.1], L: [-0.6, 0.9, -0.2], hold: [1.7, 1.2], tor: [0.35, -0.9], leg: [-0.7, 0.6, 0.6, 0.3], hip: 0.2 },
    kneel: { R: [-0.5, -0.2, -0.3], L: [-0.6, 0.3, -0.3], hold: [2.1, 0], tor: [0.38, 0], hip: 0.42, leg: [-1.5, 1.5, 0.3, 1.9], head: 0.35 },
    strain: { R: [-0.7, -0.3, -0.6], L: [-0.4, 0.5, -0.8], hold: [2.0, 0.3], tor: [0.25, 0.1], hip: 0.22, leg: [-0.9, 1.2, 0.4, 0.9], head: 0.2 },
    crouch: { R: [0.4, -0.9, -0.2], L: [-0.2, 0.5, -0.9], hold: [1.0, 0], tor: [0.55, 0], hip: 0.5, leg: [-1.4, 1.7, -0.2, 1.5], head: -0.25 },
    stand: { R: [-0.2, -0.15, -0.2], L: [0.05, 0.12, -0.25], hold: [0.8, 0], tor: [0.02, 0], head: -0.08 },
    fall: { R: [-2.2, -0.6, -0.4], L: [-2.1, 0.6, -0.4], hold: [2.6, 0], tor: [0.2, 0], leg: [-0.6, 0.9, 0.3, 0.6] },
    hurt: { R: [0.4, -0.5, -0.4], L: [0.3, 0.5, -0.4], hold: [0.6, 0.6], tor: [-0.4, 0.2], leg: [0.3, 0.6, -0.4, 0.3] },
  };
  const Z0 = { R: [0, 0, 0], L: [0, 0, 0], hold: [0.35, 0], tor: [0, 0], leg: [0, 0, 0, 0] };
  const mix = (a, b, k) => { const o = {}; for (const key of ['R', 'L', 'hold', 'tor', 'leg']) { const x = a[key] || Z0[key], y = b[key] || Z0[key]; o[key] = x.map((v, i) => lerp(v, y[i], k)); } o.hip = lerp(a.hip || 0, b.hip || 0, k); o.head = lerp(a.head || 0, b.head || 0, k); return o; };
  function applyP(c, p, t) { const P = c.P; if (!P.armR) return; if (!p.tor || !p.leg || !p.hold) p = mix(p, p, 0); const sR = P.armR, sL = P.armL;
    sR.sh.rotation.set(p.R[0], 0, p.R[1]); sR.el.rotation.set(p.R[2], 0, 0); sL.sh.rotation.set(p.L[0], 0, p.L[1]); sL.el.rotation.set(p.L[2], 0, 0);
    P.torso.rotation.set(p.tor[0], p.tor[1], 0); if (P.hips) P.hips.position.y = c.hips0 - (p.hip || 0) + Math.sin(t * 2.1) * 0.006;
    if (P.legL) { P.legL.hp.rotation.x = p.leg[0]; P.legL.kn.rotation.x = p.leg[1]; P.legR.hp.rotation.x = p.leg[2]; P.legR.kn.rotation.x = p.leg[3]; } if (P.head) P.head.rotation.x = p.head || 0;
    c.holder.rotation.set(p.hold[0], 0, p.hold[1]); }
  const place = (c, x, y, z, ry) => { c.m.root.position.set(x, y, z); c.m.root.rotation.set(0, ry, 0); c.m.root.visible = true; };
  const face = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);
  // ---------------- particle layers (one draw call each, RGBA per point) ----------------
  function layer(n, size, map, blend, ro) { n = Math.ceil(n * QN); const g = keep(new T.BufferGeometry()); const P = new Float32Array(n * 3), Cc = new Float32Array(n * 4); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(Cc, 4));
    const m = keep(new T.PointsMaterial({ size, map, vertexColors: true, transparent: true, depthWrite: false, blending: blend, fog: false, sizeAttenuation: true })); const o = add(new T.Points(g, m)); o.frustumCulled = false; o.renderOrder = ro;
    return { n, i: 0, put(x, y, z, r2, g3, b, a) { if (this.i >= this.n) return; const j = this.i++; P[j * 3] = x; P[j * 3 + 1] = y; P[j * 3 + 2] = z; Cc[j * 4] = r2; Cc[j * 4 + 1] = g3; Cc[j * 4 + 2] = b; Cc[j * 4 + 3] = a; },
      flush() { g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.setDrawRange(0, this.i); o.visible = this.i > 0; this.i = 0; } }; }
  const SPK = layer(2400, 0.05, dot, ADD, 5), EMB = layer(1400, 0.16, dot, ADD, 5), GLO = layer(700, 0.5, flame, ADD, 4), BIG = layer(260, 4.5, dot, ADD, 4), DST = layer(700, 2.4, puff, T.NormalBlending, 3), DSB = layer(160, 9, puff, T.NormalBlending, 3);
  const LAYERS = [SPK, EMB, GLO, BIG, DST, DSB];
  function stream(t, t0, t1, rate, life, seed, f) { rate *= QN; const a = Math.max(t0, t - life), b = Math.min(t, t1); if (b <= a) return; const k0 = Math.ceil(a * rate), k1 = Math.floor(b * rate);
    for (let k = k0; k <= k1; k++) { const age = t - k / rate; if (age < 0 || age > life) continue; f(age / life, age, (j) => H(k + seed * 7919, j)); } }
  function burst(t, t0, n, life, seed, f) { const age = t - t0; if (age < 0 || age > life * 1.4) return; n = Math.ceil(n * QN); for (let i = 0; i < n; i++) { const rr = (j) => H(i + seed * 7919, j); const L = life * (0.45 + rr(9) * 0.9); if (age > L) continue; f(age / L, age, rr, i); } }
  const sparks = (t, t0, p, n, seed, col = [1, 0.75, 0.35], spd = 9) => burst(t, t0, n, 0.55, seed, (k, age, rr) => { const a = rr(1) * TAU, b = (rr(2) - 0.3) * 2.2, v = spd * (0.35 + rr(3) * 0.9);
    const vx = Math.cos(a) * Math.cos(b) * v, vy = Math.sin(b) * v + 2, vz = Math.sin(a) * Math.cos(b) * v; const f = (1 - k) ** 1.5;
    for (let s = 0; s < 3; s++) { const tt = Math.max(0, age - s * 0.012); SPK.put(p.x + vx * tt, p.y + vy * tt - 6 * tt * tt, p.z + vz * tt, col[0] * f, col[1] * f, col[2] * f, 1); }
    if (rr(4) < 0.25) EMB.put(p.x + vx * age * 0.6, p.y + vy * age * 0.6, p.z + vz * age * 0.6, f, f * 0.6, f * 0.25, 1); });
  const flash = (t, t0, p, col, life = 0.25) => { const k = (t - t0) / life; if (k < 0 || k > 1) return; const f = (1 - k) ** 2; for (let i = 0; i < 3; i++) BIG.put(p.x, p.y, p.z, col[0] * f, col[1] * f, col[2] * f, 1); GLO.put(p.x, p.y, p.z, f, f, f, 1); };
  const dustRing = (t, t0, p, n, rad, seed, life = 2.6, col = [0.42, 0.4, 0.42]) => burst(t, t0, n, life, seed, (k, age, rr) => { const a = rr(1) * TAU, rr2 = rad * eo(Math.min(1, age / (life * 0.5))) * (0.6 + rr(2) * 0.6);
    DST.put(p.x + Math.cos(a) * rr2, p.y + 0.3 + rr(3) * 0.8 + age * 0.5, p.z + Math.sin(a) * rr2, col[0], col[1], col[2], 0.6 * (1 - k)); });
  const aura = (t, c, col, amt, seed, h = 2.0) => { if (amt <= 0) return; const p = c.m.root.position; stream(t, -10, 99, 70 * amt, 0.7, seed, (k, age, rr) => { const a = rr(1) * TAU, rad = 0.25 + rr(2) * 0.35 * (1 - k * 0.5);
      const y = rr(3) * 0.6 + age * (2.2 + rr(4) * 1.5) * h * 0.5, sw = Math.sin(age * 9 + rr(5) * 6) * 0.08; const f = Math.sin(PI * k) * Math.min(1.4, amt) * 0.55;
      GLO.put(p.x + Math.cos(a) * rad + sw, p.y + y, p.z + Math.sin(a) * rad, col[0] * f, col[1] * f, col[2] * f, 1); });
    stream(t, -10, 99, 22 * amt, 1.2, seed + 1, (k, age, rr) => { const a = rr(1) * TAU, rad = 0.5 + rr(2) * 1.2; const f = Math.sin(PI * k) * Math.min(1, amt); EMB.put(p.x + Math.cos(a + age) * rad, p.y + age * 2.4, p.z + Math.sin(a + age) * rad, col[0] * f, col[1] * f, col[2] * f, 1); }); };
  // ---------------- ground fx: cracks (revealed by distance), reiatsu rings, debris ----------------
  const crack = (() => { const P = [], Dd = []; const R2 = (i, j) => H(i, j + 300);
    const line = (x0, z0, a, len, w, depth, id) => { let x = x0, z = z0, dist = Math.hypot(x0, z0); const n = Math.max(3, len / 0.6 | 0); for (let s = 0; s < n; s++) { a += (R2(id * 40 + s, 1) - 0.5) * 0.7; const x1 = x + Math.cos(a) * len / n, z1 = z + Math.sin(a) * len / n, d1 = dist + len / n;
        const ww = w * (1 - s / n * 0.8), nx = -Math.sin(a) * ww, nz = Math.cos(a) * ww; P.push(x - nx, 0.03, z - nz, x + nx, 0.03, z + nz, x1 + nx, 0.03, z1 + nz, x - nx, 0.03, z - nz, x1 + nx, 0.03, z1 + nz, x1 - nx, 0.03, z1 - nz); Dd.push(dist, dist, d1, dist, d1, d1);
        if (depth < 2 && R2(id * 40 + s, 2) < 0.18) line(x1, z1, a + (R2(id * 40 + s, 3) > 0.5 ? 0.8 : -0.8), len * 0.45, w * 0.7, depth + 1, id * 7 + s + 1); x = x1; z = z1; dist = d1; } };
    for (let i = 0; i < 14; i++) line(0, 0, (i / 14) * TAU + R2(i, 5) * 0.4, 9 + R2(i, 6) * 9, 0.11, 0, i + 1);
    const mk = (blend, ro) => { const g = keep(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(P.length / 3 * 4), 4));
      const m = add(new T.Mesh(g, keep(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: blend, fog: false })))); m.renderOrder = ro; m.visible = false; return m; };
    const dark = mk(T.NormalBlending, 1), glow = mk(ADD, 2); glow.scale.set(1.6, 1, 1.6); glow.position.y = 0.01; let last = '';
    return { set(x, z, rad, glw, col3) { dark.visible = glow.visible = true; dark.position.set(x, 0, z); glow.position.set(x, 0.01, z); const key = rad.toFixed(2) + '|' + glw.toFixed(2) + '|' + col3.join(); if (key === last) return; last = key;
      const A = dark.geometry.attributes.color.array, Bc = glow.geometry.attributes.color.array; for (let i = 0; i < Dd.length; i++) { const on = Dd[i] < rad ? 1 : 0; A[i * 4 + 3] = on * 0.92; const f = on * glw * Math.max(0.15, 1 - (rad - Dd[i]) / 10); Bc[i * 4] = col3[0] * f; Bc[i * 4 + 1] = col3[1] * f; Bc[i * 4 + 2] = col3[2] * f; Bc[i * 4 + 3] = 1; }
      dark.geometry.attributes.color.needsUpdate = true; glow.geometry.attributes.color.needsUpdate = true; }, hide() { dark.visible = glow.visible = false; } }; })();
  const rings = []; for (let i = 0; i < 7; i++) { const m = add(new T.Mesh(keep(new T.RingGeometry(0.9, 1, 72)), keep(new T.MeshBasicMaterial({ color: 0x9cc4ff, transparent: true, opacity: 0, blending: ADD, depthWrite: false, side: T.DoubleSide, fog: false })))); m.visible = false; m.renderOrder = 3; rings.push(m); }
  let ringI = 0; const ring = (x, y, z, rad, op, col) => { const m = rings[ringI++]; if (!m || op < 0.01) return; m.visible = true; m.position.set(x, y, z); m.scale.set(rad, rad, rad); m.material.opacity = op; m.material.color.setRGB(col[0], col[1], col[2]); m.rotation.set(-PI / 2, 0, 0); };
  const rockG = keep(new T.IcosahedronGeometry(1, 0)); const rockM = keep(new T.MeshToonMaterial({ color: 0x9a9aa4 })); const rocks = []; for (let i = 0; i < (LOW ? 26 : 50); i++) { const m = add(new T.Mesh(rockG, rockM)); m.visible = false; rocks.push(m); }
  let rockI = 0; const rock = (x, y, z, s, a) => { const m = rocks[rockI++]; if (!m) return; m.visible = true; m.position.set(x, y, z); m.scale.set(s, s * 0.7, s * 0.9); m.rotation.set(a, a * 1.3, a * 0.7); };
  // ---------------- the Bankai pillar + the crescent wave ----------------
  const pillar = []; for (let i = 0; i < 4; i++) { const hgt = 240; const geo = keep(new T.CylinderGeometry(1, 1, hgt, 32, 16, true)); geo.translate(0, hgt / 2, 0); const P = geo.attributes.position, c4 = new Float32Array(P.count * 4);
    for (let j = 0; j < P.count; j++) { const k = P.getY(j) / hgt, ang = Math.atan2(P.getX(j), P.getZ(j)); const a = (1 - k) ** 1.2 * (0.45 + 0.55 * Math.abs(Math.sin(ang * 3 + i * 1.3 + k * 9))); c4.set([1, 1, 1, a], j * 4); } geo.setAttribute('color', new T.BufferAttribute(c4, 4));
    const m = add(new T.Mesh(geo, keep(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: ADD, depthWrite: false, side: T.DoubleSide, fog: false, color: i ? 0x6a9cff : 0xdbe8ff })))); m.visible = false; m.renderOrder = 6; pillar.push(m); }
  const crescent = (() => { const g = keep(new T.BufferGeometry()); const N = 48, P = [], Cc = []; for (let i = 0; i <= N; i++) { const u = i / N, a = lerp(-1.3, 1.3, u), w = Math.sin(PI * u); for (const [rr, al] of [[1.0 - 0.34 * w, 0], [1.0 - 0.12 * w, 1], [1.0, 0.9], [1.0 + 0.05 * w, 0]]) { P.push(Math.sin(a) * rr * 6, Math.cos(a) * rr * 6 - 6, 0); Cc.push(1, 1, 1, al * w ** 0.6); } }
    const idx = []; for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; idx.push(a, b, a + 1, a + 1, b, b + 1); } g.setIndex(idx); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(Cc), 4));
    const grp = add(new T.Group()); const lay = [[0xffffff, 1, 1, ADD], [0x6ab0ff, 1.12, 0.9, ADD], [0x0c0820, 1.3, 0.85, T.NormalBlending], [0xff2a30, 1.42, 0.35, ADD]].map(([c, s, o, bl], i) => { const m = new T.Mesh(g, keep(new T.MeshBasicMaterial({ color: c, vertexColors: true, transparent: true, opacity: o, blending: bl, depthWrite: false, side: T.DoubleSide, fog: false }))); m.scale.set(s, s, 1); m.position.z = i * 0.3; m.renderOrder = 7 - i; grp.add(m); return m; });
    grp.visible = false; return { grp, lay }; })();
  // ---------------- hell butterflies: black wings with a violet glow ----------------
  const flies = []; { const wg = keep(new T.PlaneGeometry(0.22, 0.18)); wg.translate(0.11, 0, 0); const wm = keep(new T.MeshBasicMaterial({ color: 0x060408, side: T.DoubleSide, fog: false })); for (let i = 0; i < (LOW ? 8 : 16); i++) { const g = add(new T.Group()); const a = new T.Mesh(wg, wm), b = new T.Mesh(wg, wm); b.scale.x = -1; g.add(a, b); flies.push([g, a, b]); } }
  // ---------------- overlay (2D) ----------------
  let W = 1, Hh = 1, dpr = 1, titleC = null, slamC = null, shikaiC = null;
  function size() { const w = REC ? (d.recW || 1600) : innerWidth, h = REC ? (d.recH || 900) : innerHeight; dpr = REC ? 1 : r.getPixelRatio(); r.setSize(w, h, false);
    W = Math.round(w * dpr); Hh = Math.round(h * dpr); fx.width = W; fx.height = Hh; cam.aspect = w / h; cam.updateProjectionMatrix(); titleC = null; slamC = null; shikaiC = null; }
  const FB = '"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP","Noto Serif JP",Georgia,"Times New Roman",serif', FS = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  function inkText(txt, fs, opt = {}) { const [c, g] = can(Math.ceil(fs * txt.length * 0.9 + fs * 1.6), Math.ceil(fs * 1.9)); g.textAlign = 'center'; g.textBaseline = 'middle'; const cx = c.width / 2, cy = c.height / 2;
    g.font = `${opt.it ? 'italic ' : ''}900 ${fs}px ${opt.f || FB}`; try { g.letterSpacing = (fs * (opt.sp ?? 0.06)).toFixed(1) + 'px'; } catch (e) {}
    g.shadowColor = opt.glow || 'rgba(224,38,29,.85)'; g.shadowBlur = fs * 0.28; g.lineJoin = 'round'; g.strokeStyle = '#070304'; g.lineWidth = fs * 0.12; g.strokeText(txt, cx, cy);
    g.shadowBlur = 0; const gr = g.createLinearGradient(0, cy - fs * 0.5, 0, cy + fs * 0.5); for (const [o, c2] of opt.grad || [[0, '#ffffff'], [0.55, '#f2ece6'], [1, '#c9b8b0']]) gr.addColorStop(o, c2); g.fillStyle = gr; g.fillText(txt, cx, cy);
    if (opt.rough) { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 220; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.25 + H(i, 81) * 0.6) + ')'; g.fillRect(H(i, 82) * c.width, cy - fs * 0.5 + H(i, 83) * fs, 1 + H(i, 84) * fs * 0.05, 1 + H(i, 85) * 2); } g.globalCompositeOperation = 'source-over'; }
    return c; }
  function brush(g, x, y, w, h, col, seed) { g.save(); g.fillStyle = col; g.beginPath(); g.moveTo(x, y + h * 0.5); for (let i = 0; i <= 30; i++) { const u = i / 30; g.lineTo(x + w * u, y + h * (0.12 + 0.1 * Math.sin(u * 7 + seed)) + (H(i, seed) - 0.5) * h * 0.12); }
    for (let i = 30; i >= 0; i--) { const u = i / 30; g.lineTo(x + w * u + (u > 0.9 ? H(i, seed + 1) * w * 0.05 : 0), y + h * (0.88 - 0.1 * Math.sin(u * 5 + seed)) + (H(i, seed + 2) - 0.5) * h * 0.14); } g.closePath(); g.fill();
    for (let i = 0; i < 40; i++) { g.globalAlpha = 0.5 + H(i, seed + 3) * 0.5; g.beginPath(); g.arc(x + w * (0.85 + H(i, seed + 4) * 0.25), y + h * H(i, seed + 5), 1 + H(i, seed + 6) * h * 0.05, 0, TAU); g.fill(); } g.restore(); }
  function makeTitle() { const w = Math.min(W * 0.86, Hh * 1.9), h = w * 0.42; const [c, g] = can(Math.ceil(w), Math.ceil(h));
    brush(g, w * 0.04, h * 0.33, w * 0.92, h * 0.38, 'rgba(163,18,26,.92)', 3); brush(g, w * 0.1, h * 0.39, w * 0.8, h * 0.26, 'rgba(224,38,29,.5)', 9);
    const k = inkText('\u5C38\u9B42\u754C', h * 0.2, { glow: 'rgba(0,0,0,.9)', grad: [[0, '#ff3b2f'], [1, '#a3121a']], sp: 0.25 }); g.drawImage(k, (w - k.width) / 2, -h * 0.02);
    const t = inkText('SOUL SOCIETY', h * 0.25, { rough: 1, sp: 0.1 }); const sc = Math.min(1, w * 0.94 / t.width); g.drawImage(t, (w - t.width * sc) / 2, h * 0.52 - t.height * sc / 2, t.width * sc, t.height * sc);
    g.font = `800 ${Math.round(h * 0.065)}px ${FS}`; g.textAlign = 'center'; try { g.letterSpacing = (h * 0.03).toFixed(1) + 'px'; } catch (e) {} g.fillStyle = '#f2ece6'; g.shadowColor = '#000'; g.shadowBlur = 8; g.fillText('\u2014  BLEACH WORLD  \u2014', w / 2, h * 0.88); return c; }
  function makeSlam(a, b2) { const w = Math.min(W * 0.62, Hh * 1.4), h = w * 0.3; const [c, g] = can(Math.ceil(w), Math.ceil(h)); brush(g, 0, h * 0.18, w, h * 0.64, 'rgba(10,5,6,.86)', 5);
    const k = inkText(a, h * 0.46, { grad: [[0, '#ff3b2f'], [1, '#a3121a']], glow: 'rgba(255,40,30,.9)' }); g.drawImage(k, w * 0.0, h * 0.5 - k.height / 2);
    const t = inkText(b2, h * 0.28, { rough: 1, it: 1, glow: 'rgba(110,170,255,.9)' }); const sc = Math.min(1, (w * 0.6) / t.width); g.drawImage(t, w * 0.37, h * 0.5 - t.height * sc / 2, t.width * sc, t.height * sc); return c; }
  const vig = (() => { const [c, g] = can(256, 256); const gr = g.createRadialGradient(128, 128, 70, 128, 128, 182); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.8)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return c; })();
  const SUBON = (d.settings || {}).introSubs !== 'off';
  function subs(t) { if (!SUBON) return; let yb = Hh - Math.max(Hh * 0.13, 80 * dpr); for (const [w, t0, du, tx] of SUBS.filter(([, t0, du]) => t > t0 - 0.15 && t < t0 + du + 0.3).reverse()) {
      const al = Math.min(cl((t - t0 + 0.15) / 0.2), cl((t0 + du + 0.3 - t) / 0.3)); if (al <= 0) continue; const fs = Math.round(Math.max(15 * dpr, Math.min(W * 0.03, Hh * 0.042, 36 * dpr)));
      const F = `${w === 'n' ? 'italic ' : ''}700 ${fs}px ${FS}`; g2.font = F; const ln = []; let cur = ''; for (const x of tx.split(' ')) { const c2 = cur ? cur + ' ' + x : x; if (cur && g2.measureText(c2).width > W * 0.84) { ln.push(cur); cur = x; } else cur = c2; } if (cur) ln.push(cur);
      const lh = fs * 1.22, top = yb - (ln.length - 1) * lh; g2.save(); g2.globalAlpha = al; g2.textAlign = 'center'; g2.textBaseline = 'alphabetic'; g2.lineJoin = 'round';
      const pass = (s, x, y, col) => { g2.shadowColor = 'rgba(0,0,0,.8)'; g2.shadowBlur = fs * 0.35; g2.strokeStyle = 'rgba(8,3,4,.92)'; g2.lineWidth = Math.max(2, fs * 0.17); g2.strokeText(s, x, y); g2.shadowColor = 'transparent'; g2.fillStyle = col; g2.fillText(s, x, y); };
      if (WHO[w][0]) { const nfs = Math.round(fs * 0.6); g2.font = `800 ${nfs}px ${FS}`; try { g2.letterSpacing = (nfs * 0.18).toFixed(1) + 'px'; } catch (e) {} pass(WHO[w][0], W / 2, top - lh * 0.95, WHO[w][1]); try { g2.letterSpacing = '0px'; } catch (e) {} }
      g2.font = F; ln.forEach((s, i) => pass(s, W / 2, top + i * lh, w === 'n' ? WHO.n[1] : '#fff')); g2.restore(); yb = top - lh * 2.1; } }
  // ---------------- the timeline: everything is a function of t ----------------
  const CAPZ = -12, RENZ = -4;
  const ST = { haze: 0, shake: 0, flashW: 0, flashC: [1, 1, 1] };
  function stage(t) {
    for (const c of CHARS) c.m.root.visible = false; rockI = 0; ringI = 0; for (const m of rocks) m.visible = false; for (const m of rings) m.visible = false; for (const m of pillar) m.visible = false; crescent.grp.visible = false; crack.hide();
    ST.haze = 0; ST.shake = 0; ST.flashW = 0; keyL.intensity = 0; const sh = shotAt(t)[1];
    const fl = (w, c) => { if (w > ST.flashW) { ST.flashW = w; ST.flashC = c; } };
    // the gate
    const gateK = sm(seg(t, C.gateOpen, C.gateOpen + 1.6)); doors[0].position.x = -2.8 - gateK * 5.4; doors[1].position.x = 2.8 + gateK * 5.4;
    const gl = gateK * (t < C.clash0 ? 1 : Math.max(0.3, 1 - (t - C.clash0) * 0.25)); gateLight.material.opacity = gl * (0.85 + 0.15 * Math.sin(t * 7)); rays.forEach((o, i) => { o.material.opacity = gl * (0.1 + 0.07 * Math.sin(t * 2 + i * 1.7)); });
    if (gl > 0.02) for (let i = 0; i < 5; i++) BIG.put((H(i, 91) - 0.5) * 7, 2 + i * 2.6, GZ + 0.8, 0.55 * gl, 0.68 * gl, 0.95 * gl, 1);
    if (gl > 0.02 && t < C.clash0) stream(t, C.gateOpen + 0.4, C.clash0, 90, 1.6, 92, (k, age, rr) => { EMB.put((rr(1) - 0.5) * 9, 1 + rr(2) * 11, GZ + 0.5 + age * (2 + rr(3) * 5), 0.7 * (1 - k), 0.8 * (1 - k), 1 - k, 1); });
    // hell butterflies: over the city first, then out of the gate
    flies.forEach(([g, a, b], i) => { const ph = i * 1.7; let on;
      if (t < 4.6) { on = true; const tt = t + ph; g.position.set(-14 + i * 1.9 + Math.sin(tt * 0.7) * 1.5, 28 + Math.sin(tt * 0.9 + i) * 1.2 + (i % 4), -48 + Math.cos(tt * 0.6) * 2 + t * 3.4 + (i % 3) * 3); g.scale.setScalar(2.6); }
      else { const age = t - (C.gateOpen + 0.8 + i * 0.16); on = age > 0 && t < C.clash0 + 1; if (on) g.position.set(Math.sin(age * 0.9 + ph) * (1.5 + age * 0.9), 4 + Math.sin(age * 1.3 + ph) * 2.4 + age * 0.35, GZ + 0.5 + age * (2.6 + (i % 3) * 0.6)); g.scale.setScalar(1.6); }
      g.visible = on; if (!on) return; g.rotation.y = Math.sin(t * 0.7 + ph) * 0.8 + PI / 2; const f2 = Math.sin(t * 22 + i * 2) * 1.1; a.rotation.y = f2; b.rotation.y = -f2; EMB.put(g.position.x, g.position.y, g.position.z, 0.32, 0.12, 0.5, 1); });
    // ---- the captain arrives; spiritual pressure ----
    if (t >= 7.2 && t < C.clash0) {
      const k = sm(seg(t, 7.4, 9.4)); place(CAP, 0, 0, lerp(GZ + 0.6, -17, k), 0); const walk = t < 9.4 ? Math.sin(t * 6.5) : 0; applyP(CAP, PS.idle, t); if (CAP.P.legL) { CAP.P.legL.hp.rotation.x = walk * 0.4; CAP.P.legR.hp.rotation.x = -walk * 0.4; }
      aura(t, CAP, [0.25, 0.5, 1], t < C.pressure ? 0.25 : (t < 10.7 ? 1.1 : 1.6), 3);
      place(LT1, -3.2, 0, -8, PI); place(LT2, 3.4, 0, -9.5, PI - 0.1); const bk = sm(seg(t, C.pressure + 0.1, C.pressure + 0.8)); applyP(LT1, mix(PS.guard, PS.kneel, bk), t); applyP(LT2, mix(PS.guard, PS.strain, bk), t);
      if (t > C.pressure) { const k2 = t - C.pressure; crack.set(0, -17, Math.min(22, eo(k2 / 1.8) * 22), 1.25 - Math.min(0.6, k2 * 0.18), [0.45, 0.7, 1]); ST.haze = cl(k2 * 2); ST.shake = 0.05 + Math.max(0, 0.3 - k2 * 0.2);
        for (let i = 0; i < 4; i++) { const age = (k2 + i * 0.55) % 2.2; ring(0, 0.06, -17, 1 + age * 14, (1 - age / 2.2) * 0.75, [0.55, 0.78, 1]); }
        dustRing(t, C.pressure, V3(0, 0, -17), 130, 16, 7, 3.2, [0.34, 0.36, 0.44]);
        for (let i = 0; i < rocks.length * 0.6; i++) { const a = H(i, 101) * TAU, rr = 3 + H(i, 102) * 12, age = Math.max(0, k2 - H(i, 103) * 0.8); rock(Math.cos(a) * rr, Math.min(age * (0.4 + H(i, 104) * 0.7), 2.8 * H(i, 105)) + 0.1, -17 + Math.sin(a) * rr, 0.08 + H(i, 106) * 0.22, age * (H(i, 107) - 0.5) * 2); }
        stream(t, C.pressure, C.clash0, 40, 2.5, 13, (k3, age, rr) => { const a = rr(1) * TAU, rad = 2 + rr(2) * 12; DST.put(Math.cos(a) * rad, age * (0.6 + rr(3)), -17 + Math.sin(a) * rad, 0.4, 0.42, 0.5, 0.5 * Math.sin(PI * k3)); });
        stream(t, C.pressure, C.clash0, 60, 1.5, 14, (k3, age, rr) => { const a = rr(1) * TAU, rad = 1 + rr(2) * 10; const f = Math.sin(PI * k3); EMB.put(Math.cos(a) * rad, age * 1.8, -17 + Math.sin(a) * rad, 0.5 * f, 0.72 * f, f, 1); }); }
      flash(t, C.pressure, V3(0, 1.4, -17), [0.6, 0.8, 1], 0.5); if (t > C.pressure && t < C.pressure + 0.15) fl(0.35 * (1 - (t - C.pressure) / 0.15), [0.7, 0.85, 1]);
    }
    // ---- the clash: side pairs, the renegade's drop, the blade lock, the flash-step exchange ----
    if (t >= C.clash0 && t < C.shikai) {
      const t1 = t - C.clash0;
      const pair = (A, B, x, z, ph, seed) => { const u = (t1 + ph) / 0.62, n = Math.floor(u), k = u - n; const dz = 1.55 + Math.sin((t1 + ph) * 3) * 0.25;
        place(A, x, 0, z - dz / 2, 0); place(B, x + 0.2, 0, z + dz / 2, PI); const pa = k < 0.45 ? mix(PS.jodan, PS.cut, sm(k / 0.45)) : mix(PS.cut, PS.guard, sm((k - 0.45) / 0.55)); const pb = k < 0.45 ? mix(PS.guard, PS.sideA, sm(k / 0.45)) : mix(PS.sideA, PS.sideB, sm((k - 0.45) / 0.55));
        applyP(A, n % 2 ? pb : pa, t); applyP(B, n % 2 ? pa : pb, t); for (const m of [n, n - 1]) { const tc = C.clash0 + (m + 0.4) * 0.62 - ph; sparks(t, tc, V3(x + 0.1, 1.45, z), 26, seed + m, [1, 0.7, 0.3], 7); flash(t, tc, V3(x + 0.1, 1.45, z), [1, 0.75, 0.4], 0.12); } };
      if (t < C.shikai - 1.2) { pair(LT1, GR1, -5.2, -7, 0.1, 400); pair(LT2, GR2, 5.4, -8.5, 0.37, 500); }
      else { place(LT1, -6, 0, -12, 0.4); applyP(LT1, PS.guard, t); place(LT2, 6, 0, -13, -0.4); applyP(LT2, PS.guard, t); }
      const capZ = CAPZ; let rx = 0, ry = 0, rz = -10.4, rpose = PS.guard, cpose = PS.idle, cyaw = 0, ryaw = PI, rvis = true;
      if (t < 13.86) { const k = seg(t, 13.0, 13.86); rx = lerp(-2, 0, k); ry = Math.sin(PI * k) * 5 + (1 - k) * 3; rz = lerp(2, -10.35, eo(k)); rpose = k < 0.7 ? PS.jodan : mix(PS.jodan, PS.cut, sm((k - 0.7) / 0.3)); cpose = mix(PS.guard, PS.lock, sm(seg(t, 13.4, 13.86))); }
      else if (t < 16.2) { rz = -10.35 + Math.sin(t * 13) * 0.02; rpose = PS.lock; cpose = PS.lock; if (t > 15.9) { const kk = seg(t, 15.9, 16.2); rz = lerp(-10.35, -8.6, eo(kk)); rpose = mix(PS.lock, PS.guard, kk); cpose = mix(PS.lock, PS.guard, kk); } }
      else { const SEQ = [[16.2, 0, -8.6, 'guard', 1], [16.38, -1.6, -12.9, 'sideA', 0], [16.48, -1.4, -12.6, 'sideB', 1], [16.7, 1.7, -11.2, 'jodan', 0], [16.86, 1.35, -11.4, 'cut', 1], [17.1, 0.2, -10.6, 'jodan', 0], [17.26, 0.1, -10.8, 'cut', 1], [17.45, 0, -10.5, 'lock', 1], [17.64, 0, -10.4, 'lock', 1], [17.95, 0, RENZ, 'guard', 1]];
        let i = 0; while (i < SEQ.length - 1 && SEQ[i + 1][0] <= t) i++; const a = SEQ[i], b = SEQ[i + 1] || a; const k = b === a ? 1 : (t - a[0]) / (b[0] - a[0]); const blink = b !== a && b[4] === 0 && k > 0.15 && k < 0.85;
        rx = lerp(a[1], b[1], b[4] ? sm(k) : (k > 0.5 ? 1 : 0)); rz = lerp(a[2], b[2], b[4] ? (i === SEQ.length - 2 ? eo(k) : sm(k)) : (k > 0.5 ? 1 : 0)); rpose = mix(PS[a[3]], PS[b[3]], sm(k)); rvis = !blink;
        ryaw = face(rx, rz, 0, capZ); cyaw = face(0, capZ, rx, rz) * 0.85; cpose = i > 6 ? PS.lock : (i % 2 ? PS.sideB : PS.guard);
        if (blink) stream(t, a[0], b[0], 300, 0.2, 31 + i, (kk, age, rr) => { const u = rr(1); EMB.put(lerp(a[1], b[1], u) + (rr(2) - 0.5) * 0.3, 0.3 + rr(3) * 1.5, lerp(a[2], b[2], u) + (rr(4) - 0.5) * 0.3, 1 - kk, 0.4 * (1 - kk), 0.3 * (1 - kk), 1); });
        if (t > 17.64) { cpose = mix(PS.lock, PS.guard, seg(t, 17.64, 18.0)); dustRing(t, 17.66, V3(0, 0, -7), 40, 4, 41, 1.5); }
        for (const tt of [16.2, 16.7, 17.1]) dustRing(t, tt, V3(SEQ.find(s => s[0] === tt)[1], 0, SEQ.find(s => s[0] === tt)[2]), 14, 1.2, 50 + tt * 10 | 0, 0.8); }
      place(REN, rx, ry, rz, ryaw); REN.m.root.visible = rvis; applyP(REN, rpose, t); place(CAP, 0, 0, capZ, cyaw); applyP(CAP, cpose, t);
      aura(t, CAP, [0.25, 0.5, 1], 0.7, 3); if (rvis) aura(t, REN, [1, 0.3, 0.2], 0.55, 5);
      for (const [tc, big] of C.clashes) { if (tc < 13.8) continue; const p = tc < 16.2 ? V3(0, 1.62, -11.3) : V3(tc === 16.48 ? -0.8 : tc === 16.86 ? 0.75 : 0.05, 1.55, tc === 16.48 ? -12.3 : -11.2);
        sparks(t, tc, p, big ? 90 : 46, 600 + tc * 100 | 0, [1, 0.72, 0.3], big ? 11 : 8); flash(t, tc, p, [1, 0.85, 0.6], big ? 0.22 : 0.12); if (big && t - tc >= 0 && t - tc < 0.06) { fl(0.25, [1, 0.9, 0.75]); ST.shake = 0.12; } }
      if (t > 14.75 && t < 15.95) { stream(t, 14.75, 15.95, 150, 0.45, 77, (k, age, rr) => { const v = 2.5 + rr(1) * 4, a = (rr(2) - 0.5) * 2.4, b = rr(3) * 1.2; const f = (1 - k) ** 1.3; for (let s = 0; s < 3; s++) { const tt = Math.max(0, age - s * 0.01); SPK.put(Math.sin(a) * v * tt, 1.62 + Math.sin(b) * v * tt - 5 * tt * tt, -11.3 + Math.cos(a) * v * tt * 0.4, f, f * 0.66, f * 0.28, 1); } });
        GLO.put(0, 1.62, -11.3, 0.8, 0.55, 0.3, 1); keyL.intensity = 0.7; keyL.color.setRGB(1, 0.75, 0.45); keyL.position.set(2, 3, -9); }
      if (sh === 'brawl' && t > 13.86 && t < 13.95) ST.shake = 0.18;
    }
    // ---- the renegade's Shikai ----
    const shikaiOn = t >= C.shikaiFlash && t < C.impact; REN.k.visible = !shikaiOn; renShikai.visible = shikaiOn;
    if (t >= C.shikai && t < C.bankai0) {
      const k = t - C.shikai; place(REN, 0, 0, RENZ, PI); const rp = t < C.shikai + 0.3 ? PS.guard : mix(PS.guard, PS.up, sm(seg(t, C.shikai + 0.3, C.shikai + 0.9)));
      applyP(REN, t > C.shikaiFlash + 0.25 ? mix(PS.up, PS.guard, sm(seg(t, C.shikaiFlash + 0.25, C.shikaiFlash + 0.9))) : rp, t);
      const tip = V3(-0.05, 3.15, RENZ - 0.05), bl = (u) => V3(-0.05, 2.1 + u * 1.05, RENZ - 0.05);
      if (t > C.shikai + 0.6) stream(t, C.shikai + 0.6, C.shikaiFlash + 0.2, 170, 0.5, 91, (kk, age, rr) => { const u = cl(age * 2.2 + rr(1) * 0.2), a = age * 14 + rr(2) * TAU, rad = 0.1 + 0.18 * (1 - u); const p = bl(u); const f = Math.sin(PI * kk) * 1.1; GLO.put(p.x + Math.cos(a) * rad, p.y, p.z + Math.sin(a) * rad, f, f * 0.35, f * 0.12, 1); });
      flash(t, C.shikaiFlash, tip, [1, 0.35, 0.15], 0.45); if (t > C.shikaiFlash && t < C.shikaiFlash + 0.1) { fl(0.5, [1, 0.25, 0.12]); ST.shake = 0.15; }
      sparks(t, C.shikaiFlash, tip, 120, 92, [1, 0.42, 0.15], 9); aura(t, REN, [1, 0.28, 0.12], t >= C.shikaiFlash ? 1.9 : 0.9 + k * 0.4, 5);
      if (t >= C.shikaiFlash) { const k2 = t - C.shikaiFlash; for (let i = 0; i < 3; i++) { const age = (k2 + i * 0.4) % 1.2; ring(0, 0.06, RENZ, 0.8 + age * 6, (1 - age / 1.2) * 0.65, [1, 0.3, 0.12]); } crack.set(0, RENZ, Math.min(10, k2 * 12), 1.1, [1, 0.32, 0.1]);
        dustRing(t, C.shikaiFlash, V3(0, 0, RENZ), 50, 5, 93, 2, [0.3, 0.2, 0.2]); stream(t, C.shikaiFlash, C.bankai0, 70, 1.3, 94, (kk, age, rr) => { const a = rr(1) * TAU, rad = 0.4 + rr(2) * 2; EMB.put(Math.cos(a) * rad, age * 2.6, RENZ + Math.sin(a) * rad, 1 - kk, (1 - kk) * 0.35, 0.1, 1); }); ST.haze = 0.5; }
      keyL.intensity = 1.0; keyL.color.setRGB(1, 0.4, 0.2); keyL.position.set(0, 4, RENZ - 4);
      place(CAP, 0, 0, CAPZ, 0); applyP(CAP, PS.guard, t);
    }
    // ---- Bankai, the reveal, the crescent wave ----
    if (t >= C.bankai0 && t < C.fall - 0.4) {
      place(CAP, 0, 0, CAPZ, 0); const bk = t >= C.bankaiHit; CAP.k.visible = !bk; capBankai.visible = bk;
      let cp; if (t < C.bankaiHit) cp = mix(PS.guard, PS.present, sm(seg(t, C.bankai0, C.bankai0 + 0.6))); else if (t < C.charge) cp = mix(PS.present, PS.guard, sm(seg(t, C.reveal + 0.6, C.reveal + 1.4)));
      else if (t < C.slash) cp = mix(PS.guard, PS.shoulder, sm(seg(t, C.charge, C.charge + 0.8))); else cp = mix(PS.shoulder, PS.follow, eo(seg(t, C.slash, C.slash + 0.14)));
      applyP(CAP, cp, t);
      aura(t, CAP, bk ? [0.15, 0.3, 1] : [0.25, 0.5, 1], bk ? 2.2 : 0.8 + seg(t, C.bankai0, C.bankaiHit) * 1.4, 3, bk ? 2.6 : 2);
      if (bk) stream(t, C.bankaiHit, C.fall, 50, 0.8, 140, (k, age, rr) => { const a = rr(1) * TAU, rad = 0.3 + rr(2) * 0.4; DST.put(Math.cos(a) * rad, age * 2.8 + 0.3, CAPZ + Math.sin(a) * rad, 0.03, 0.03, 0.07, Math.sin(PI * k) * 0.6); });
      if (t < C.bankaiHit) { const k = seg(t, C.bankai0, C.bankaiHit); ST.haze = k; ST.shake = k * 0.06; stream(t, C.bankai0, C.bankaiHit, 90, 0.6, 141, (kk, age, rr) => { const a = rr(1) * TAU, rad = 4 * (1 - kk) + 0.3; EMB.put(Math.cos(a) * rad, 0.3 + rr(2) * 2.5, CAPZ + Math.sin(a) * rad, 0.5, 0.75, 1, 1); }); }
      else {
        const k = t - C.bankaiHit, up = eo(k / 0.5), fade = t < C.reveal - 0.3 ? 1 : 1 - sm(seg(t, C.reveal - 0.3, C.reveal + 0.5));
        pillar.forEach((m, i) => { m.visible = fade > 0.01; m.position.set(0, 0, CAPZ); const rad = (2.0 + i * 1.6) * (0.6 + 0.4 * up) * (1 + Math.sin(t * 9 + i) * 0.04); m.scale.set(rad, up, rad); m.rotation.y = t * (1.6 - i * 0.5); m.material.opacity = fade * [1, 0.7, 0.5, 0.35][i]; });
        if (fade > 0.01) { for (let i = 0; i < 12; i++) BIG.put((H(i, 151) - 0.5) * 2, 3 + i * 14 * up, CAPZ + (H(i, 152) - 0.5) * 2, 0.45 * fade, 0.65 * fade, fade, 1);
          stream(t, C.bankaiHit, C.reveal + 0.4, 240, 0.7, 153, (kk, age, rr) => { const a = rr(1) * TAU, rad = rr(2) * 3.5; const f = (1 - kk) * fade; EMB.put(Math.cos(a) * rad, age * (40 + rr(3) * 60), CAPZ + Math.sin(a) * rad, f * 0.7, f * 0.85, f, 1); });
          for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + t * 0.6; DSB.put(Math.cos(a) * (16 + Math.sin(t + i) * 3), 110 + Math.sin(i * 3) * 8, CAPZ + Math.sin(a) * 16, 0.3, 0.4, 0.62, 0.5 * fade); } }
        const sw = eo(k / 1.6) * 60; ring(0, 0.1, CAPZ, sw, Math.max(0, 1 - k / 1.6) * 0.9, [0.6, 0.85, 1]); ring(0, 0.6, CAPZ, sw * 0.8, Math.max(0, 1 - k / 1.2) * 0.6, [1, 1, 1]); ring(0, 5, CAPZ, eo(k / 1.0) * 30, Math.max(0, 1 - k / 1.0) * 0.5, [0.6, 0.8, 1]);
        dustRing(t, C.bankaiHit, V3(0, 0, CAPZ), 260, 34, 154, 3.2, [0.36, 0.38, 0.46]);
        burst(t, C.bankaiHit, 60, 2.4, 155, (kk, age, rr) => { const a = rr(1) * TAU, b = 0.3 + rr(2) * 1.0, v = 10 + rr(3) * 18; rock(Math.cos(a) * Math.cos(b) * v * age, Math.max(0.1, Math.sin(b) * v * age - 9 * age * age + 0.3), CAPZ + Math.sin(a) * Math.cos(b) * v * age, 0.1 + rr(4) * 0.4, age * 6 * (rr(5) - 0.5)); });
        sparks(t, C.bankaiHit, V3(0, 1, CAPZ), 200, 156, [0.7, 0.85, 1], 18);
        crack.set(0, CAPZ, Math.min(24, eo(k / 0.9) * 24), Math.max(0.5, 1.6 - k * 0.3), [0.4, 0.65, 1]);
        ST.haze = Math.max(ST.haze, fade * 1.2); ST.shake = Math.max(ST.shake, 0.35 * Math.max(0, 1 - k / 1.4) + 0.04);
        if (k < 0.35) fl((1 - k / 0.35) * 0.9, [0.75, 0.88, 1]); keyL.intensity = 1.1; keyL.color.setRGB(0.6, 0.8, 1); keyL.position.set(2, 3, CAPZ + 5); }
      if (t >= C.charge && t < C.slash) { const k = seg(t, C.charge, C.slash); const hp = V3(0.55, 2.35, CAPZ - 0.1); stream(t, C.charge, C.slash, 140, 0.4, 160, (kk, age, rr) => { const a = rr(1) * TAU, rad = 1.6 * (1 - kk); EMB.put(hp.x + Math.cos(a) * rad, hp.y + Math.sin(a) * rad, hp.z + (rr(2) - 0.5) * rad, 0.4, 0.6, 1, 1); });
        GLO.put(hp.x, hp.y, hp.z, 0.4 * k, 0.6 * k, k, 1); BIG.put(hp.x, hp.y, hp.z, 0.15 * k, 0.25 * k, 0.6 * k, 1); ST.haze = Math.max(ST.haze, k * 0.6); }
      if (t >= C.slash && t < C.impact + 0.3) { const k = seg(t, C.slash, C.impact); const z = lerp(CAPZ + 0.8, RENZ, k); crescent.grp.visible = true; crescent.grp.position.set(0, 1.4, z); crescent.grp.rotation.set(-0.08, 0, -0.35); crescent.grp.scale.setScalar(0.3 + k * 0.3);
        const fo = t > C.impact ? 1 - (t - C.impact) / 0.3 : 1; crescent.lay.forEach((m, i) => { m.material.opacity = [1, 0.9, 0.8, 0.4][i] * fo; });
        stream(t, C.slash, C.impact, 240, 0.6, 161, (kk, age, rr) => { const zz = lerp(CAPZ + 0.8, z, rr(1)); const f = 1 - kk; EMB.put((rr(2) - 0.5) * 3, 0.2 + rr(3) * 2.6, zz, f * 0.4, f * 0.6, f, 1); if (rr(4) < 0.4) DST.put((rr(2) - 0.5) * 2, age * 1.5 + 0.2, zz, 0.3, 0.32, 0.4, 0.5 * f); });
        GLO.put(0, 1.3, z, 0.6, 0.8, 1, 1); BIG.put(0, 1.3, z, 0.25, 0.4, 0.9, 1); ST.shake = Math.max(ST.shake, 0.05); }
      if (t >= C.impact) { const k = t - C.impact; flash(t, C.impact, V3(0, 1.4, RENZ), [0.8, 0.9, 1], 0.8); sparks(t, C.impact, V3(0, 1.3, RENZ), 220, 170, [0.7, 0.85, 1], 16); dustRing(t, C.impact, V3(0, 0, RENZ), 220, 18, 171, 3, [0.4, 0.42, 0.5]);
        burst(t, C.impact, 40, 2, 172, (kk, age, rr) => { const a = rr(1) * TAU, b = 0.4 + rr(2), v = 8 + rr(3) * 14; rock(Math.cos(a) * Math.cos(b) * v * age, Math.max(0.1, Math.sin(b) * v * age - 9 * age * age), RENZ + Math.sin(a) * Math.cos(b) * v * age, 0.1 + rr(4) * 0.35, age * 5); });
        ring(0, 0.2, RENZ, eo(k / 1.2) * 40, Math.max(0, 1 - k / 1.2) * 0.9, [0.7, 0.88, 1]); if (k < 0.8) fl(k < 0.12 ? 1 : 1 - (k - 0.12) / 0.68, [0.92, 0.96, 1]); ST.shake = Math.max(ST.shake, 0.4 * Math.max(0, 1 - k)); }
      if (t < C.impact) { place(REN, 0, 0, RENZ, PI); applyP(REN, t < C.slash ? PS.guard : mix(PS.guard, PS.lock, seg(t, C.slash, C.impact)), t); aura(t, REN, [1, 0.28, 0.12], 1.2, 5); }
      else if (t < C.impact + 0.9) { const k = seg(t, C.impact, C.impact + 0.9); place(REN, 0, Math.sin(PI * k) * 3, lerp(RENZ, RENZ + 16, eo(k)), PI); applyP(REN, PS.hurt, t); REN.m.root.rotation.x = -k * 1.2; }
    }
    // ---- the player lands ----
    if (t >= C.fall - 0.4) { const PZ = 2, k = seg(t, C.fall, C.land);
      if (t < C.land) { place(PLY, 0, lerp(40, 0, ei(k)), PZ, 0); applyP(PLY, PS.fall, t); stream(t, C.fall, C.land, 160, 0.35, 180, (kk, age, rr) => { const y = lerp(40, 0, ei(seg(t - age, C.fall, C.land))); EMB.put((rr(1) - 0.5) * 0.5, y + 1, PZ + (rr(2) - 0.5) * 0.5, 0.5 * (1 - kk), 0.75 * (1 - kk), 1 - kk, 1); }); GLO.put(0, lerp(40, 0, ei(k)) + 1, PZ, 0.5, 0.7, 1, 1); }
      else { const k2 = t - C.land; place(PLY, 0, 0, PZ, 0); applyP(PLY, k2 < 0.55 ? PS.crouch : mix(PS.crouch, PS.stand, sm(seg(t, C.land + 0.55, C.land + 1.4))), t);
        crack.set(0, PZ, Math.min(7, eo(k2 / 0.5) * 7), Math.max(0.2, 1 - k2 * 0.5), [0.5, 0.75, 1]); ring(0, 0.08, PZ, eo(k2 / 1.0) * 14, Math.max(0, 1 - k2) * 0.8, [0.6, 0.85, 1]); ring(0, 0.3, PZ, eo(k2 / 0.6) * 6, Math.max(0, 1 - k2 / 0.6) * 0.6, [1, 1, 1]);
        dustRing(t, C.land, V3(0, 0, PZ), 160, 9, 181, 3, [0.4, 0.42, 0.48]); sparks(t, C.land, V3(0, 0.3, PZ), 70, 182, [0.7, 0.85, 1], 7); flash(t, C.land, V3(0, 0.6, PZ), [0.7, 0.85, 1], 0.4); if (k2 < 0.25) { fl(0.4 * (1 - k2 / 0.25), [0.8, 0.9, 1]); ST.shake = 0.25 * (1 - k2 / 0.25); }
        burst(t, C.land, 18, 1.4, 183, (kk, age, rr) => { const a = rr(1) * TAU, v = 3 + rr(2) * 5; rock(Math.cos(a) * v * age, Math.max(0.05, (3 + rr(3) * 3) * age - 9 * age * age), PZ + Math.sin(a) * v * age, 0.05 + rr(4) * 0.12, age * 4); }); }
      aura(t, PLY, [0.6, 0.8, 1], t < C.land ? 0 : 0.5 * Math.max(0, 1 - (t - C.land) / 3), 9);
      stream(t, C.fall - 0.4, LEN, 18, 6, 184, (kk, age, rr) => { DSB.put((rr(1) - 0.5) * 40, 0.6 + age * 0.4, PZ - 10 + (rr(2) - 0.5) * 30, 0.22, 0.24, 0.3, 0.35 * Math.sin(PI * kk)); });
      keyL.intensity = 0.5; keyL.color.setRGB(0.7, 0.8, 1); keyL.position.set(3, 6, PZ + 8);
    }
    return sh;
  }
  const camP = V3(), camT = V3(); let fov = 45, roll = 0;
  const setCam = (p, t2, f = 45, rl = 0) => { camP.copy(p); camT.copy(t2); fov = f; roll = rl; };
  const LP = (a, b, k) => V3(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  // ---------------- cameras, shot by shot ----------------
  function camera(t, sh) {
    const P = (a, b, k) => LP(a, b, k);
    if (sh === 'sky') { const k = sm(seg(t, 0, 4.6)); setCam(P([-8, 34, 40], [2, 26, -4], k), P([-30, 30, -260], [-10, 18, -200], k), 50); }
    else if (sh === 'gate') { const k = sm(seg(t, 4.6, 8.6)); setCam(P([2.5, 2.2, 14], [0.8, 3.0, 4], k), P([0, 7, GZ], [0, 6.2, GZ], k), lerp(50, 42, k)); }
    else if (sh === 'press') { const k = sm(seg(t, 8.6, 10.7)); setCam(P([-8.5, 1.1, -3.2], [-7.6, 1.2, -4.2], k), P([-0.4, 1.5, -17], [0, 1.5, -17], k), 38); }
    else if (sh === 'aura') { const k = sm(seg(t, 10.7, 13)); const a = lerp(-0.5, 0.45, k); setCam(V3(Math.sin(a) * 4.8, lerp(1.0, 1.4, k), -17 + Math.cos(a) * 4.8), V3(0, 1.5, -17), 40, lerp(-0.04, 0.03, k)); }
    else if (sh === 'brawl') { const k = sm(seg(t, 13, 14.6)); setCam(P([0, 3.2, 2.5], [0.6, 2.5, -1.2], k), P([0, 1.8, -8], [0, 1.4, -10], k), 50); }
    else if (sh === 'lock') { const k = sm(seg(t, 14.6, 16.2)); setCam(P([2.7, 1.55, -11.05], [2.2, 1.66, -11.2], k), P([0, 1.7, -11.25], [0, 1.72, -11.3], k), lerp(30, 27, k), 0.06); }
    else if (sh === 'blink') { const k = seg(t, 16.2, 18.2); const a = lerp(1.2, -1.9, sm(k)) + (t > 16.48 && t < 16.62 ? 0.08 : 0); setCam(V3(Math.sin(a) * 5.2, lerp(1.9, 1.5, k), -11 + Math.cos(a) * 5.2), V3(0, 1.3, lerp(-11, -9, k)), 46); }
    else if (sh === 'shikai') { const k = sm(seg(t, 18.2, 21.4)); setCam(P([1.1, 0.55, -7.2], [0.6, 0.7, -6.4], k), P([0, 2.0, RENZ], [0, 2.4, RENZ], k), lerp(42, 36, k), -0.04); }
    else if (sh === 'stance') { const k = sm(seg(t, 21.4, 22.8)); setCam(P([0.8, 1.7, -8.6], [0.55, 1.6, -9.6], k), P([0, 1.55, CAPZ], [0, 1.5, CAPZ], k), 34); }
    else if (sh === 'pillar') { const k = sm(seg(t, 22.8, 25)); setCam(P([9, 0.9, 6], [11, 1.2, 9], k), P([0, 10, CAPZ], [0, 22, CAPZ], k), lerp(58, 62, k)); }
    else if (sh === 'reveal') { const k = sm(seg(t, 25, 27.2)); setCam(P([2.6, 1.3, -7.6], [1.3, 1.55, -9.4], k), P([0, 1.45, CAPZ], [0, 1.5, CAPZ], k), 36); }
    else if (sh === 'windup') { const k = sm(seg(t, 27.2, 28.65)); setCam(P([2.4, 2.1, -15.6], [1.8, 2.0, -15], k), P([-0.3, 1.6, RENZ], [-0.2, 1.5, RENZ], k), 44); }
    else if (sh === 'wave') { const k = seg(t, 28.65, 30.6); const z = lerp(CAPZ + 0.8, RENZ, seg(t, C.slash, C.impact)); setCam(V3(lerp(-4, -5, k), lerp(1.0, 1.6, k), Math.min(z + 1.5, RENZ + 3.5) + 4 * k), V3(0, 1.3, Math.min(z + 0.5, RENZ)), 50); }
    else { const k = seg(t, 30.6, LEN); const kk = sm(seg(t, C.land, C.land + 3)); const lk = t < C.land ? V3(0, lerp(14, 1, ei(seg(t, C.fall, C.land))) , 2) : V3(0, lerp(1.0, 1.25, kk), 2);
      setCam(t < C.land ? V3(0.6, 0.6, 9) : V3(Math.sin(lerp(0.2, -0.5, kk)) * lerp(4.6, 3.6, kk), lerp(0.6, 1.3, kk), 2 + Math.cos(lerp(0.2, -0.5, kk)) * lerp(4.6, 3.6, kk)), lk, lerp(46, 40, sm(k))); }
  }
  // ---------------- render one instant ----------------
  let lastT = -1;
  function render(t) {
    const sh = stage(t); for (const L of LAYERS) L.flush(); camera(t, sh);
    const s = ST.shake; const j = (n) => (Math.sin(t * 61.7 + n * 13.1) * 0.6 + Math.sin(t * 37.3 + n * 7.7) * 0.4) * s;
    cam.position.set(camP.x + j(1) * 0.25, camP.y + j(2) * 0.25, camP.z + j(3) * 0.25); cam.lookAt(camT.x + j(4) * 0.1, camT.y + j(5) * 0.1, camT.z); cam.rotation.z += roll + j(6) * 0.02;
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    r.render(scene, cam);
    // overlay: haze (strip-shifted copy of the frame), flash, vignette, letterbox, slams, title, subtitles
    const g = g2; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, Hh);
    const hz = LOW ? 0 : ST.haze; if (hz > 0.02) { g.drawImage(cv, 0, 0, W, Hh); const sh2 = Math.max(3, Hh / 120 | 0); const amp = hz * 3.2 * dpr; for (let y = Math.round(Hh * 0.25); y < Hh; y += sh2) { const dx = Math.sin(y * 0.045 + t * 11) * amp * ((y / Hh) * 1.3); g.drawImage(cv, 0, y, W, sh2, dx, y, W, sh2); } }
    if (ST.flashW > 0.005) { const c = ST.flashC; g.fillStyle = `rgba(${c[0] * 255 | 0},${c[1] * 255 | 0},${c[2] * 255 | 0},${Math.min(1, ST.flashW)})`; g.fillRect(0, 0, W, Hh); }
    g.globalAlpha = 0.85; g.drawImage(vig, 0, 0, W, Hh); g.globalAlpha = 1;
    // cuts: a 2-frame dip to black where a shot changes (reads as a cut on a phone); the fade in, the gap before the landing, the fade out
    let blk = 1 - sm(seg(t, 0, 1.3)); blk = Math.max(blk, sm(seg(t, 30.2, 30.6)) * (1 - sm(seg(t, 30.6, 31.1)))); g.fillStyle = `rgba(0,0,0,${blk})`; if (blk > 0.003) g.fillRect(0, 0, W, Hh);
    const bar = Math.round(Hh * 0.11 * (REC ? 1 : sm(seg(t, 0, 0.8)))); g.fillStyle = '#000'; g.fillRect(0, 0, W, bar); g.fillRect(0, Hh - bar, W, bar);
    g.fillStyle = '#a3121a'; g.fillRect(0, bar, W, Math.max(1, dpr)); g.fillRect(0, Hh - bar - Math.max(1, dpr), W, Math.max(1, dpr));
    const slamAt = (img, t0, t1, y, s0) => { if (t < t0 || t > t1) return; const k = t - t0, sc = lerp(s0, 1, eo(k / 0.18)) * (1 + 0.02 * k), a = Math.min(cl(k / 0.08), cl((t1 - t) / 0.35)); const w = img.width * sc, h = img.height * sc; g.globalAlpha = a; g.drawImage(img, (W - w) / 2 + (k < 0.25 ? Math.sin(k * 90) * 6 * (1 - k / 0.25) * dpr : 0), y - h / 2, w, h); g.globalAlpha = 1; };
    if (t > C.slam - 0.1 && t < C.charge) { slamC = slamC || makeSlam('\u534D\u89E3', 'S\u014CTEN GETSURIN'); slamAt(slamC, C.slam, C.charge - 0.2, Hh * 0.24, 1.7); }
    if (t > C.shikaiFlash && t < C.bankai0) { shikaiC = shikaiC || makeSlam('\u59CB\u89E3', 'SHAKUEN'); slamAt(shikaiC, C.shikaiFlash + 0.05, C.bankai0 - 0.25, Hh * 0.27, 1.4); }
    if (t > C.title - 0.1) { titleC = titleC || makeTitle(); const k = t - C.title, a = cl(k / 0.5), sc = lerp(1.25, 1, eo(k / 0.6)); const w = titleC.width * sc, h = titleC.height * sc; g.globalAlpha = a; g.drawImage(titleC, (W - w) / 2, Hh * 0.42 - h / 2, w, h);
      if (t > C.tag) { g.globalAlpha = cl((t - C.tag) / 0.8); const fs = Math.round(Math.min(W * 0.022, Hh * 0.036)); g.font = `600 ${fs}px ${FB}`; g.textAlign = 'center'; try { g.letterSpacing = (fs * 0.35).toFixed(1) + 'px'; } catch (e) {} g.fillStyle = '#f2ece6'; g.shadowColor = 'rgba(224,38,29,.8)'; g.shadowBlur = fs; g.fillText('YOUR BLADE AWAKENS.', W / 2, Hh * 0.42 + h * 0.58); g.shadowBlur = 0; try { g.letterSpacing = '0px'; } catch (e) {} }
      g.globalAlpha = 1; }
    subs(t); lastT = t;
  }
  // ---------------- playback ----------------
  const S0 = d.settings || {}; const vol = S0.muted ? 0 : (S0.master ?? 0.8) * Math.max(S0.sfx ?? 0.8, S0.music ?? 0.5);
  let actx = null, amaster = null, t = +(d.from || 0), last = performance.now(), raf = 0, ended = false;
  function startAudio() { if (!actx || amaster || ended || REC) return; if (actx.state !== 'running') { snd.style.display = ''; return; } snd.style.display = 'none'; try { amaster = score(actx, actx.destination, actx.currentTime + 0.05, t, vol, LEN); } catch (e) { console.warn('bleach intro audio', e); } }
  if (!REC && vol > 0) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); actx.onstatechange = startAudio; } catch (e) { actx = null; } }
  snd.addEventListener('click', (e) => { e.stopPropagation(); if (actx) actx.resume().then(startAudio); });
  const onResize = () => { size(); if (lastT >= 0) render(lastT); }; if (!REC) addEventListener('resize', onResize);
  function cleanup() { cancelAnimationFrame(raf); removeEventListener('keydown', onKey, true); removeEventListener('resize', onResize); try { if (actx) actx.close(); } catch (e) {}
    for (const c of CHARS) c.m.root.traverse(o => { if (o.geometry && !o.geometry.userData.shared) try { o.geometry.dispose(); } catch (e) {} });
    scene.traverse(o => { if (o.geometry) try { o.geometry.dispose(); } catch (e) {} }); for (const o of disp) try { o.dispose(); } catch (e) {} r.dispose(); try { r.forceContextLoss(); } catch (e) {} el.remove(); }
  function end(fast) { if (ended) return; ended = true; const sec = fast ? 0.6 : Math.max(0.3, LEN - t); skip.style.display = snd.style.display = 'none'; el.style.pointerEvents = 'none';
    if (amaster && fast) { try { amaster.gain.cancelScheduledValues(actx.currentTime); amaster.gain.setValueAtTime(amaster.gain.value, actx.currentTime); amaster.gain.linearRampToValueAtTime(0.0001, actx.currentTime + 0.5); } catch (e) {} }
    el.style.transition = `opacity ${sec}s ease`; el.style.opacity = '0';
    if (!fast) { const fin = (now) => { if (t < LEN) { t += Math.min(0.05, (now - last) / 1000); last = now; render(t); raf = requestAnimationFrame(fin); } }; raf = requestAnimationFrame(fin); }
    setTimeout(() => { cleanup(); done && done(); }, sec * 1000 + 120); }
  const onKey = (e) => { if (ended || e.repeat || e.altKey) return; e.preventDefault && e.preventDefault(); e.stopPropagation && e.stopPropagation(); end(true); };
  if (!REC) { addEventListener('keydown', onKey, true); skip.addEventListener('click', (e) => { e.stopPropagation(); end(true); }); el.addEventListener('pointerdown', (e) => { if (e.target === snd || e.target === skip) return; end(true); }); }
  size();
  const api = { end: () => end(true), get t() { return t; }, LEN, get ended() { return ended; } };
  if (REC) { window.__bwi = { LEN, ready: Promise.resolve(true), dbg: () => [CAP, REN].map(c => { const k = c.k.visible ? c.k : (c === CAP ? capBankai : renShikai); const a = k.localToWorld(V3(0, 0, 0)).toArray().map(v => +v.toFixed(2)), b = k.localToWorld(V3(0, 0, k.userData.len)).toArray().map(v => +v.toFixed(2)); return { vis: k.visible, rootVis: c.m.root.visible, a, b, sc: c.m.root.scale.x, hand: c.P.armR.el.localToWorld(V3()).toArray().map(v => +v.toFixed(2)) }; }), subs: () => SUBS.map(([w, t0, du, tx]) => ({ who: WHO[w][0], t0, du, tx })), frame(x) { t = x; render(x); const c2 = window.__bwiC || (window.__bwiC = document.createElement('canvas')); c2.width = W; c2.height = Hh; const q2 = c2.getContext('2d'); q2.drawImage(cv, 0, 0, W, Hh); q2.drawImage(fx, 0, 0); if (x > C.fade) { q2.fillStyle = `rgba(0,0,0,${cl((x - C.fade) / (LEN - C.fade))})`; q2.fillRect(0, 0, W, Hh); } return c2.toDataURL('image/jpeg', 0.9); },
      async wav(sr = 44100) { const N = Math.ceil(sr * (LEN + 0.5)); const oc = new OfflineAudioContext(2, N, sr); score(oc, oc.destination, 0, 0, 0.9, LEN); const buf = await oc.startRendering(); const L0 = buf.getChannelData(0), R0 = buf.getChannelData(1);
        const ab = new ArrayBuffer(44 + N * 4), dv = new DataView(ab); const ws = (o, s2) => { for (let i = 0; i < s2.length; i++) dv.setUint8(o + i, s2.charCodeAt(i)); }; ws(0, 'RIFF'); dv.setUint32(4, 36 + N * 4, true); ws(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, N * 4, true);
        for (let i = 0; i < N; i++) { dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L0[i])) * 32767, true); dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R0[i])) * 32767, true); }
        const u8 = new Uint8Array(ab); let bin = ''; for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(bin); } };
    return api; }
  render(t); startAudio();
  const step = (now) => { if (ended) return; raf = requestAnimationFrame(step); const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; if (t >= C.fade) { render(t); end(false); return; } render(t); };
  raf = requestAnimationFrame((now) => { last = now; step(now); });
  return api;
}

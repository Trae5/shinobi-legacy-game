// v1.120.24g BLEACH WORLD runtime (lazy chunk assets_site/bw.js on the assets host; src/bw/host.js in the main bundle loads it).
// Its own scene + walker (like the Inner Realm): the shinobi Game is paused underneath, so leaving puts you back exactly where you were.
// The player is the shinobi's own character model with the normal keys, mouse look, zoom and touch joystick (main Input frame).
// Solo for v1: the multiplayer server only knows the shinobi map. Later systems plug in as lazy plugins: rt.plugin('bw_sr.js').
import * as L from './logic.js';
import { Kit, inBox, pushOut } from './kit.js';
import { buildZones } from './zones.js';
let D = null, T = null;
// three classes the main bundle already holds: the ckHost picks + the rest read off the live game (no second copy of three)
function three(app, d) { const g = app.game, t = { ...d.T3 }; let hemi = null, dir = null; g.scene.traverse(o => { if (o.isHemisphereLight) hemi = o; if (o.isDirectionalLight) dir = o; });
  const box = new t.BoxGeometry(1, 1, 1); t.BufferGeometry = Object.getPrototypeOf(t.BoxGeometry.prototype).constructor; t.BufferAttribute = box.attributes.position.constructor; box.dispose();
  t.Scene = g.scene.constructor; t.PerspectiveCamera = g.camera.constructor; t.HemisphereLight = hemi.constructor; t.DirectionalLight = dir.constructor; return t; }
const WORLDS = [['naruto', '🍥', 'Naruto', 'Shinobi World'], ['bleach', '⚔️', 'Bleach', 'Soul Society']]; // the Choose World cards; add more worlds here
const PICK_CSS = `.wPick{position:fixed;inset:0;z-index:210;display:grid;place-items:center;background:rgba(4,4,8,.74);font-family:system-ui,sans-serif}
.wPickB{background:linear-gradient(#1c1a16,#100f0c);border:1px solid #e9c06a;border-radius:16px;padding:18px 20px 14px;text-align:center;max-width:94vw;box-shadow:0 12px 40px #000a}
.wPickB h2{margin:0 0 14px;font:italic 800 clamp(20px,3.4vw,30px) Georgia,serif;letter-spacing:.08em;color:#f3d48a}
.wCards{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;margin-bottom:12px}
.wCard{width:clamp(130px,30vw,210px);aspect-ratio:3/4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border-radius:14px;border:2px solid #ffffff2e;color:#f4efe4;cursor:pointer;background:radial-gradient(circle at 50% 35%,#ff8a3c55,#1a1410 70%);transition:transform .15s,box-shadow .15s}
.wCard[data-world=bleach]{background:radial-gradient(circle at 50% 35%,#7fa6ff55,#0d1020 70%)}
.wCard i{font-style:normal;font-size:clamp(42px,9vw,70px)}
.wCard b{font:italic 800 clamp(18px,3vw,26px) Georgia,serif}
.wCard small{opacity:.8;letter-spacing:.12em;text-transform:uppercase;font-size:11px}
.wCard:hover,.wCard.on{border-color:#f3d48a;box-shadow:0 0 22px #f3d48a66;transform:translateY(-3px)}
.wCard.on::after{content:'✓ Selected';font-size:12px;color:#f3d48a}
.wPickB .wX{font:600 13px system-ui;color:#f4efe4;background:#ffffff14;border:1px solid #ffffff33;border-radius:10px;padding:7px 18px;cursor:pointer}`;
const el = (tag, at, ...kids) => { const e = document.createElement(tag); for (const k in at || {}) { if (k.startsWith('on')) e[k] = at[k]; else e.setAttribute(k, at[k]); } for (const c of kids) e.append(c); return e; };
// the Choose World picker (main menu + in-game menu): two big cards, the current world preselected
export function picker(cb) {
  if (!document.getElementById('wPickCss')) document.head.append(el('style', { id: 'wPickCss' }, PICK_CSS));
  const old = document.getElementById('worldPick'); if (old) old.remove();
  let cur = 'naruto'; try { cur = localStorage.getItem('slWorld') === 'bleach' ? 'bleach' : 'naruto'; } catch (e) {}
  const close = () => { o.remove(); removeEventListener('keydown', key, true); }; const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const o = el('div', { class: 'wPick', id: 'worldPick', role: 'dialog', 'aria-label': 'Choose World', onpointerdown: (e) => { if (e.target === o) close(); } }, el('div', { class: 'wPickB' }, el('h2', {}, 'Choose World'),
    el('div', { class: 'wCards' }, ...WORLDS.map(([id, ic, n, s]) => el('button', { class: 'wCard' + (id === cur ? ' on' : ''), 'data-world': id, onclick: () => { try { localStorage.setItem('slWorld', id); } catch (e) {} close(); cb && cb(id); } }, el('i', {}, ic), el('b', {}, n), el('small', {}, s)))),
    el('button', { class: 'wX', onclick: close }, 'Close')));
  addEventListener('keydown', key, true); document.body.append(o); return o;
}
const PRE = { // per-zone sky / light presets: [skyTop, horizon, fog, fogFar, sun colour, sun intensity, hemi sky, hemi ground, hemi intensity, sun dir]
  s: [0x4f8fd8, 0xd2e6f2, 0xbfd7e8, 1800, 0xfff3dc, 1.55, 0xd2e4ff, 0x6a6650, 1.0, [0.35, 0.85, 0.4]],
  k: [0x2f4680, 0xf6a35c, 0xe6a57c, 1300, 0xffb377, 1.3, 0xffcaa2, 0x5a4a42, 0.85, [-0.9, 0.22, 0.25]],
  h: [0x02040b, 0x111833, 0x0d1328, 1550, 0xa9b9ff, 0.8, 0x56679c, 0x1c2030, 0.62, [0.3, 0.7, -0.6]],
  q: [0x667fa4, 0xd6e0ea, 0xc2cedb, 1300, 0xe8f0ff, 1.15, 0xdce7f5, 0x4e5660, 0.95, [-0.4, 0.8, 0.45]],
};
const CSS = `
.bwCs{width:min(640px,92vw)}.bwCs .bwCsI{margin:4px 0 8px;opacity:.85;font-size:13px}#bwCsInfo{color:#f3d48a;opacity:1;font-weight:600}
body.bwOn #tjutsu,body.bwOn #s-attack,body.bwOn #s-heavy,body.bwOn #s-block,body.bwOn #s-throw,body.bwOn #s-pill,body.bwOn #touchInteract,body.bwOn #btnEyes,body.bwOn #powersHud,body.bwOn #modesPanel,body.bwOn .wpLayer,body.bwOn #wheelBtnTouch,body.bwOn #wheel,body.bwOn #bdGuide,body.bwOn .bdGuide,body.bwOn #rinBar,body.bwOn #rinOrigin,body.bwOn #mpUi,body.bwOn #mpParty,body.bwOn #mpDuel,body.bwOn #mpInv,body.bwOn #qtPanel{display:none!important}
#bwToast{position:absolute;left:50%;top:calc(30% + 40px);transform:translateX(-50%);display:flex;flex-direction:column;gap:6px;align-items:center}
#bwToast div{background:rgba(12,14,24,.8);border:1px solid rgba(255,255,255,.2);border-radius:10px;padding:7px 14px;font-size:14px;animation:bwT 3.6s forwards}
@keyframes bwT{0%{opacity:0}8%{opacity:1}85%{opacity:1}100%{opacity:0}}
#bwHud{position:fixed;inset:0;pointer-events:none;z-index:40;font-family:system-ui,sans-serif;color:#f4f1ea;display:none}
body.bwOn #bwHud{display:block}
#bwHud .bwChip{position:absolute;left:calc(14px + env(safe-area-inset-left));top:calc(12px + env(safe-area-inset-top));background:rgba(12,14,24,.62);border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:8px 14px;backdrop-filter:blur(4px)}
#bwHud .bwChip b{display:block;font-size:15px;letter-spacing:.06em;text-transform:uppercase}
#bwHud .bwChip small{opacity:.8;font-size:12px}
#bwHud .bwBtns{position:absolute;left:calc(14px + env(safe-area-inset-left));top:calc(70px + env(safe-area-inset-top));display:flex;gap:8px;pointer-events:auto}
#bwHud button,.bwPanel button{font:600 13px system-ui,sans-serif;color:#f4f1ea;background:rgba(12,14,24,.7);border:1px solid rgba(255,255,255,.22);border-radius:10px;padding:8px 12px;cursor:pointer}
#bwHud button:hover,.bwPanel button:hover{border-color:#e9c06a}
#bwMini{position:absolute;right:calc(14px + env(safe-area-inset-right));top:calc(12px + env(safe-area-inset-top));width:150px;height:150px;border-radius:50%;border:2px solid rgba(255,255,255,.35);box-shadow:0 2px 12px rgba(0,0,0,.5);background:#111}
#bwBanner{position:absolute;left:50%;top:16%;transform:translateX(-50%);text-align:center;opacity:0;transition:opacity .8s;text-shadow:0 2px 10px rgba(0,0,0,.8)}
#bwBanner.show{opacity:1}
#bwBanner b{display:block;font:italic 800 clamp(26px,5vw,52px)/1.1 Georgia,serif;letter-spacing:.08em}
#bwBanner small{font-size:clamp(12px,1.8vw,17px);letter-spacing:.3em;text-transform:uppercase;opacity:.85}
#bwHint{position:absolute;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);background:rgba(12,14,24,.6);border-radius:10px;padding:7px 14px;font-size:13px;opacity:.95;transition:opacity 1s;white-space:nowrap}
body.touchUi #bwHint{bottom:auto;top:calc(118px + env(safe-area-inset-top))}
.bwPanel{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(4,6,12,.72);font-family:system-ui,sans-serif;color:#f4f1ea}
.bwPanel .bwBox{background:linear-gradient(#1b1e2b,#11131c);border:1px solid rgba(233,192,106,.45);border-radius:16px;padding:18px;box-shadow:0 10px 40px rgba(0,0,0,.6);max-width:96vw;max-height:94vh;overflow:auto}
.bwPanel h2{margin:0 0 10px;font:italic 800 22px Georgia,serif;letter-spacing:.06em;color:#f3d48a}
.bwPanel .bwCol{display:flex;flex-direction:column;gap:10px;min-width:240px}
.bwPanel .bwCol button{padding:12px 16px;font-size:15px}
.bwMapW{display:flex;gap:14px;flex-wrap:wrap;justify-content:center}
.bwMapW canvas{width:min(78vh,86vw);height:min(78vh,86vw);border-radius:10px;border:1px solid rgba(255,255,255,.2)}
.bwTrav{display:flex;flex-direction:column;gap:7px;min-width:190px}
.bwTrav button{text-align:left}
#bwFade{position:fixed;inset:0;z-index:70;pointer-events:none;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .45s}
#bwFade.on{opacity:1;pointer-events:auto}
#bwFade i{position:absolute;top:0;bottom:0;width:50.5%;background:repeating-linear-gradient(90deg,#f2eee2 0 22%,#3a2c22 22% 23.2%),#f2eee2;background-size:100% 25%;transition:transform .9s cubic-bezier(.6,0,.3,1)}
#bwFade i:first-child{left:0;border-right:6px solid #2c2420}
#bwFade i:last-of-type{right:0;border-left:6px solid #2c2420}
#bwFade.open i:first-child{transform:translateX(-100%)}
#bwFade.open i:last-of-type{transform:translateX(100%)}
#bwFade b{position:relative;z-index:2;font:italic 800 clamp(20px,4vw,38px) Georgia,serif;color:#1d1712;background:rgba(242,238,226,.92);padding:10px 22px;border-radius:12px;letter-spacing:.06em;transition:opacity .3s}
#bwFade.open b{opacity:0}
`;
// ---- colours ----
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hx = (v) => [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
function groundCol(x, z, h, slope) {
  const zn = L.zoneAt(x, z), w = L.zoneW(x, z), n = L.fbm(x * 3.1, z * 3.1);
  let c = mix(hx(0x5f8f45), hx(0x7aa04e), n);                                   // meadow
  c = mix(c, mix(hx(0xd8d5cb), hx(0xe9e7e0), n), w.h);                           // white sand
  if (zn === 'rukongai') c = mix(c, hx(0x8c9a58), 0.45);
  const kk = L.rectK(x, z, L.KK, 30); if (kk > 0) c = mix(c, hx(0x76a050), kk * 0.6);
  if (zn === 'karakura' && Math.abs(x - L.riverX(z)) < 30 && z > L.KK.z0 - 60 && z < L.KK.z1 + 60) c = mix(hx(0x9d8f70), c, Math.min(1, h / 3));
  const ds = L.dSS(x, z); if (ds < L.SS_R + 6) c = mix(hx(0xb9a582), hx(0xcbb995), n);
  if (L.dQC(x, z) < L.QC_R + 20) c = mix(c, mix(hx(0xb8c1c8), hx(0xc9d0d6), n), 0.85);
  const rock = Math.min(1, Math.max(0, (slope - 0.45) * 2.2)); c = mix(c, w.h > 0.5 ? hx(0xbfbab0) : hx(0x7f786c), rock);
  if (h > 150) c = mix(c, w.h > 0.5 ? hx(0xd9d6ce) : hx(0xf2f4f6), Math.min(1, (h - 150) / 50));
  return c;
}
export function create(app, deps) {
  D = deps; T = three(app, deps);
  let built = false, scene, cam, grid, K, playerM = null, sky, stars, moon, sun, hemi, dir, fog, water, labels = [], tiles = [], hudEl, mini, miniG, mapBase = null, panel = null;
  const P = { pos: null, yaw: 0, vy: 0, grounded: true, speed: 0, model: null, lock: false, jumps: 0, dashT: 0, dashX: 0, dashZ: 0, t: 0 };
  const C = { yaw: 0, pitch: 0.3, dist: 7, cur: 7 };
  const R = { active: false, zone: '', zT: 0, saveT: 0, hudT: 0, labT: 0, skyKey: '', plugins: [], tried: {}, t: 0 };
  const terrain = (x, z) => L.gridH(grid, x, z);
  const WATER_Y = 0.4;
  function ground(x, z, y = 1e9) { let g = terrain(x, z); if (g < WATER_Y - 1.1 && L.zoneAt(x, z) === 'karakura') g = WATER_Y - 1.1; // wade at the river surface
    for (const c of K.near(x, z)) { if (c.y1 > g && c.y1 <= y + 0.6 && (c.t === 1 ? Math.hypot(x - c.x, z - c.z) < c.rad : inBox(c, x, z, 0.05))) g = c.y1; } return g; }
  function collide(pos, r = 0.45) { let hit = false; for (let it = 0; it < 2; it++) for (const c of K.near(pos.x, pos.z)) { if (pos.y + 1.7 < c.y0 || pos.y > c.y1 - 0.45) continue; const q = pushOut(c, pos.x, pos.z, r); if (q) { pos.x = q[0]; pos.z = q[1]; hit = true; } } return hit; }
  const toast = (text, kind) => D.bus.emit('toast', { text, kind });
  // ---------------- build ----------------
  function build() {
    const t0 = performance.now(); grid = L.makeGrid(); K = new Kit();
    scene = new T.Scene(); fog = scene.fog = { isFog: true, name: '', color: new T.Color(0xbfd7e8), near: 200, far: 1800, clone() { return this; }, toJSON() { return {}; } }; scene.background = new T.Color(0x9fc8ee);
    cam = new T.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, 3200);
    hemi = new T.HemisphereLight(0xd2e4ff, 0x6a6650, 1); scene.add(hemi); dir = new T.DirectionalLight(0xfff3dc, 1.5); scene.add(dir); scene.add(dir.target);
    // terrain: 12 x 12 tiles of 32 x 32 cells (12.5 m), normals from the grid so tiles join smoothly
    const N = L.GN, CELLS = 32, mat = D.toon(0xffffff, { vertexColors: true });
    for (let tj = 0; tj < (N - 1) / CELLS; tj++) for (let ti = 0; ti < (N - 1) / CELLS; ti++) {
      const V = CELLS + 1, pos = new Float32Array(V * V * 3), nor = new Float32Array(V * V * 3), col = new Float32Array(V * V * 3), idx = [];
      for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const gi = ti * CELLS + i, gj = tj * CELLS + j, k = (j * V + i) * 3; const x = -L.BW_HALF + gi * L.STEP, z = -L.BW_HALF + gj * L.STEP, h = grid[gj * N + gi];
        const hl = grid[gj * N + Math.max(0, gi - 1)], hr = grid[gj * N + Math.min(N - 1, gi + 1)], hu = grid[Math.max(0, gj - 1) * N + gi], hd = grid[Math.min(N - 1, gj + 1) * N + gi];
        let nx = hl - hr, ny = 2 * L.STEP, nz = hu - hd; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
        pos[k] = x; pos[k + 1] = h; pos[k + 2] = z; nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz; const c = groundCol(x, z, h, Math.sqrt(1 - ny * ny) / ny); col[k] = c[0]; col[k + 1] = c[1]; col[k + 2] = c[2]; }
      for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) { const a = j * V + i, b = a + 1, c = a + V, d = c + 1; idx.push(a, c, b, b, c, d); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new T.Mesh(g, mat); m.matrixAutoUpdate = false; m.userData.c = [-L.BW_HALF + (ti + 0.5) * CELLS * L.STEP, -L.BW_HALF + (tj + 0.5) * CELLS * L.STEP]; m.userData.ter = 1; scene.add(m); tiles.push(m); }
    // the river
    { const pts = []; for (let z = L.KK.z0 - 80; z <= L.KK.z1 + 80; z += 12) pts.push([L.riverX(z), z]); const wk = new Kit(); wk.ribbon(pts, 44, 0x3f7fae, () => WATER_Y, 0); const b = wk.b.values(); const p = [], c = []; for (const v of b) { p.push(...v.p); c.push(...v.c); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals(); water = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x4a86b4, transparent: true, opacity: 0.82 })); scene.add(water); }
    // every zone
    const gy = (x, z) => terrain(x, z);
    const label = (text, x, y, z, color, sc = 0.8) => { const s = D.textSprite(text, { color, size: 34, scale: sc }); s.position.set(x, y, z); s.userData.far = /Seireitei|Las Noches|Senkaimon|Central|Hall|Karakura Town|Hueco|Menos/.test(text) ? 900 : 320; scene.add(s); labels.push(s); };
    buildZones(K, gy, label);
    const tm = D.toon(0xffffff, { vertexColors: true });
    for (const [key, b] of K.b) { if (!b.p.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(b.c), 3)); g.computeVertexNormals(); g.computeBoundingSphere();
      const m = new T.Mesh(g, tm); m.matrixAutoUpdate = false; m.userData.c = [b.x / b.n, b.z / b.n]; m.userData.always = key === 'L'; scene.add(m); tiles.push(m); b.p = b.c = null; }
    // sky: a vertex-coloured dome that follows the camera, stars, the crescent moon, a sun
    { const sg = new T.SphereGeometry(2600, 32, 16); const n = sg.attributes.position.count; sg.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
      sky = new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -2; scene.add(sky);
      { const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'); for (let i = 0; i < 1400; i++) { const y = Math.random() * 500, a = Math.random(); g.fillStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.65})`; const r = Math.random() < 0.08 ? 1.6 : 0.9; g.fillRect(a * 2048, y, r, r); }
        stars = new T.Mesh(new T.SphereGeometry(2500, 32, 16), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), side: T.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false })); stars.renderOrder = -1; scene.add(stars); }
      const disc = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); draw(g); const tx = new T.CanvasTexture(c); return new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, fog: false, depthWrite: false })); };
      moon = disc(g => { const gr = g.createRadialGradient(128, 128, 40, 128, 128, 128); gr.addColorStop(0, 'rgba(200,215,255,.35)'); gr.addColorStop(1, 'rgba(200,215,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
        g.fillStyle = '#f4f6ff'; g.beginPath(); g.arc(128, 128, 70, 0, 6.283); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(158, 112, 62, 0, 6.283); g.fill(); });
      sun = disc(g => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(255,250,235,1)'); gr.addColorStop(0.25, 'rgba(255,230,180,.9)'); gr.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
      moon.renderOrder = sun.renderOrder = -1; scene.add(moon, sun); }
    built = true; R.buildMs = Math.round(performance.now() - t0);
  }
  function buildPlayer() { if (playerM) scene.remove(playerM.root); const p = app.profile; playerM = P.model = D.buildCharacter({ ...p.appearance, village: p.village, rogue: p.rogue ? 1 : 0 }, { outline: false }); scene.add(playerM.root); }
  // ---------------- sky / light blend ----------------
  function skyBlend(force) {
    const w = L.zoneW(P.pos.x, P.pos.z); const key = [w.s, w.k, w.h, w.q].map(v => v.toFixed(2)).join(); if (!force && key === R.skyKey) return; R.skyKey = key;
    const ws = [['s', w.s], ['k', w.k], ['h', w.h], ['q', w.q]]; const bl = (i) => { let c = [0, 0, 0]; for (const [k, v] of ws) { const h = hx(PRE[k][i]); c = [c[0] + h[0] * v, c[1] + h[1] * v, c[2] + h[2] * v]; } return c; }; const num = (i) => ws.reduce((a, [k, v]) => a + PRE[k][i] * v, 0);
    const top = bl(0), hor = bl(1), fc = bl(2); fog.color.setRGB(fc[0], fc[1], fc[2]); fog.far = num(3); fog.near = fog.far * 0.12; scene.background.setRGB(hor[0], hor[1], hor[2]);
    const sc = bl(4); dir.color.setRGB(sc[0], sc[1], sc[2]); dir.intensity = num(5); const hs = bl(6), hg = bl(7); hemi.color.setRGB(hs[0], hs[1], hs[2]); hemi.groundColor.setRGB(hg[0], hg[1], hg[2]); hemi.intensity = num(8);
    let d = [0, 0, 0]; for (const [k, v] of ws) d = [d[0] + PRE[k][9][0] * v, d[1] + PRE[k][9][1] * v, d[2] + PRE[k][9][2] * v]; const dl = Math.hypot(...d) || 1; R.sunDir = [d[0] / dl, d[1] / dl, d[2] / dl];
    const pa = sky.geometry.attributes.position, ca = sky.geometry.attributes.color; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i) / 2600; const t = y < 0 ? 0 : Math.pow(y, 0.55); const c = y < 0 ? mix(hor, fc, Math.min(1, -y * 4)) : mix(hor, top, t); ca.setXYZ(i, c[0], c[1], c[2]); } ca.needsUpdate = true;
    stars.material.opacity = Math.min(1, w.h * 1.2); moon.material.opacity = Math.min(1, w.h * 1.3); sun.material.opacity = Math.min(1, w.k + w.s * 0.7 + w.q * 0.2);
    R.w = w;
  }
  function skyFollow() {
    sky.position.copy(cam.position); stars.position.copy(cam.position);
    const md = [-0.45, 0.42, 0.78], ml = Math.hypot(...md); moon.position.set(cam.position.x + md[0] / ml * 2000, cam.position.y + md[1] / ml * 2000, cam.position.z + md[2] / ml * 2000); moon.scale.setScalar(380);
    const sd = R.sunDir || [0, 1, 0]; sun.position.set(cam.position.x + sd[0] * 2000, cam.position.y + sd[1] * 2000, cam.position.z + sd[2] * 2000); sun.scale.setScalar(R.w && R.w.k > 0.5 ? 420 : 260);
    dir.position.set(P.pos.x + sd[0] * 200, P.pos.y + sd[1] * 200, P.pos.z + sd[2] * 200); dir.target.position.copy(P.pos);
  }
  // ---------------- HUD ----------------
  function hud() {
    if (!document.getElementById('bwCss')) { const st = document.createElement('style'); st.id = 'bwCss'; st.textContent = CSS; document.head.append(st); }
    if (hudEl) return; const h = D.h;
    mini = h('canvas', { id: 'bwMini', width: 150, height: 150 }); miniG = mini.getContext('2d');
    hudEl = h('div', { id: 'bwHud' },
      h('div', { class: 'bwChip', id: 'bwZone' }, h('b', {}, 'Bleach'), h('small', {}, '')),
      h('div', { class: 'bwBtns' }, h('button', { id: 'bwMapBtn', onclick: () => openMap() }, '🗺 Map'), h('button', { id: 'bwWorldBtn', onclick: () => D.pickWorld && D.pickWorld(id => { if (id !== 'bleach') exit(); }) }, '🌍 Switch World'), h('button', { id: 'bwClanBtn', onclick: () => openClanSpin() }, '🎲 Clan'), h('button', { id: 'bwMenuBtn', onclick: () => openMenu() }, '☰')),
      mini, h('div', { id: 'bwToast' }), h('div', { id: 'bwBanner' }, h('b', {}, ''), h('small', {}, '')), h('div', { id: 'bwHint' }, app.isTouch ? 'Joystick to move · 💨 dash + sprint · ⤒ jump twice' : 'WASD move · Shift dash + sprint · Space jump ×2 · M map · Esc menu'));
    document.body.append(hudEl);
    D.bus.on('toast', (e) => { if (!R.active || !e || !e.text) return; const t = document.getElementById('bwToast'); const d = h('div', {}, e.text); t.append(d); while (t.children.length > 3) t.firstChild.remove(); setTimeout(() => d.remove(), 3700); }); // the main HUD (and its toasts) is hidden here
    if (!document.getElementById('bwFade')) document.body.append(h('div', { id: 'bwFade' }, h('i'), h('i'), h('b', {}, '')));
  }
  function banner(id) { const z = L.ZONES[id]; if (!z) return; const b = document.getElementById('bwBanner'); b.firstChild.textContent = z.name; b.firstChild.style.color = z.col; b.lastChild.textContent = z.sub; b.classList.add('show'); clearTimeout(R.bT); R.bT = setTimeout(() => b.classList.remove('show'), 3200);
    const c = document.getElementById('bwZone'); c.firstChild.textContent = '⚔️ ' + z.name; c.lastChild.textContent = 'Bleach World · ' + z.sub; }
  function fade(text, mid, done) { const f = document.getElementById('bwFade'); f.lastChild.textContent = text; f.classList.remove('open'); f.classList.add('on');
    setTimeout(() => { try { mid && mid(); } catch (e) { console.warn('bleach world', e); } requestAnimationFrame(() => { f.classList.add('open'); setTimeout(() => { f.classList.remove('on'); setTimeout(() => f.classList.remove('open'), 450); done && done(); }, 950); }); }, 520); }
  // the world map image: relief + footprints, built once
  function mapImage() { if (mapBase) return mapBase; const N = L.GN, c0 = document.createElement('canvas'); c0.width = c0.height = N; const g0 = c0.getContext('2d'), img = g0.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -L.BW_HALF + i * L.STEP, z = -L.BW_HALF + j * L.STEP, h = grid[j * N + i]; const hl = grid[j * N + Math.max(0, i - 1)], hu = grid[Math.max(0, j - 1) * N + i];
      let c = groundCol(x, z, h, 0); const sh = Math.max(0.55, Math.min(1.25, 1 + ((hl - h) + (hu - h)) * 0.04)); if (L.zoneAt(x, z) === 'karakura' && Math.abs(x - L.riverX(z)) < 20 && z > L.KK.z0 - 80 && z < L.KK.z1 + 80) c = hx(0x4a86b4);
      const k = (j * N + i) * 4; img.data[k] = Math.min(255, c[0] * 255 * sh); img.data[k + 1] = Math.min(255, c[1] * 255 * sh); img.data[k + 2] = Math.min(255, c[2] * 255 * sh); img.data[k + 3] = 255; }
    g0.putImageData(img, 0, 0); const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(c0, 0, 0, S, S);
    const s = S / (2 * L.BW_HALF), X = (x) => (x + L.BW_HALF) * s; const FC = { 1: 'rgba(60,62,72,.75)' };
    for (const [x, z, a, b, r, m] of K.foot) { g.fillStyle = L.zoneAt(x, z) === 'seireitei' ? 'rgba(90,96,112,.8)' : L.zoneAt(x, z) === 'karakura' ? 'rgba(110,90,80,.8)' : L.zoneAt(x, z) === 'hueco' ? 'rgba(250,250,250,.9)' : FC[m] || FC[1];
      if (b < 0) { g.beginPath(); g.arc(X(x), X(z), Math.max(1, a * s), 0, 6.283); g.fill(); } else { g.save(); g.translate(X(x), X(z)); g.rotate(-r); g.fillRect(-a * s, -b * s, Math.max(1, 2 * a * s), Math.max(1, 2 * b * s)); g.restore(); } }
    return (mapBase = c); }
  function drawMini() { const m = mapImage(), s = m.width / (2 * L.BW_HALF), span = 520 * s, cx = (P.pos.x + L.BW_HALF) * s, cz = (P.pos.z + L.BW_HALF) * s; const g = miniG;
    g.save(); g.clearRect(0, 0, 150, 150); g.beginPath(); g.arc(75, 75, 74, 0, 6.283); g.clip(); g.fillStyle = '#111'; g.fillRect(0, 0, 150, 150); g.drawImage(m, cx - span / 2, cz - span / 2, span, span, 0, 0, 150, 150);
    g.translate(75, 75); g.rotate(-P.yaw + Math.PI); g.fillStyle = '#ffd34a'; g.strokeStyle = '#1a1a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(0, 3); g.lineTo(-6, 7); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  function closePanel() { if (panel) { panel.remove(); panel = null; } app.input.enabled = true; }
  function openPanel(title, body) { closePanel(); const h = D.h; app.input.enabled = false; app.input.releaseLock && app.input.releaseLock();
    panel = h('div', { class: 'bwPanel', onpointerdown: (e) => { if (e.target === panel) closePanel(); } }, h('div', { class: 'bwBox' }, h('h2', {}, title), body)); document.body.append(panel); return panel; }
  function openMap() { const h = D.h, m = mapImage(); const c = h('canvas', { id: 'bwMapCv', width: 1024, height: 1024 }); const g = c.getContext('2d'); g.drawImage(m, 0, 0); const s = 1024 / (2 * L.BW_HALF), X = (x) => (x + L.BW_HALF) * s;
    g.font = 'bold 15px system-ui'; g.textAlign = 'center';
    for (const sp of Object.values(L.SPOTS)) { if (!sp.zone || sp.kind === 'spare') continue; g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(X(sp.x), X(sp.z), 4, 0, 6.283); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(sp.x), X(sp.z), 2.5, 0, 6.283); g.fill(); }
    const big = [['seireitei', L.SS[0], L.SS[1] - 30], ['rukongai', -820, -700], ['karakura', 1260, 450], ['hueco', -1100, 700], ['quincy', L.QC[0] + 60, L.QC[1] + 470], ['crossroads', 0, 260]];
    g.font = 'italic 800 26px Georgia'; for (const [id, x, z] of big) { g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(L.ZONES[id].name, X(x), X(z)); g.fillStyle = L.ZONES[id].col; g.fillText(L.ZONES[id].name, X(x), X(z)); }
    g.save(); g.translate(X(P.pos.x), X(P.pos.z)); g.rotate(-P.yaw + Math.PI); g.fillStyle = '#ffd34a'; g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -16); g.lineTo(11, 12); g.lineTo(0, 5); g.lineTo(-11, 12); g.closePath(); g.stroke(); g.fill(); g.restore();
    const trav = h('div', { class: 'bwTrav' }, h('b', {}, 'Travel to'), ...L.HUBS.map(([id, x, z, yaw]) => h('button', { 'data-zone': id, onclick: () => { closePanel(); fade(L.ZONES[id].name, () => teleport(x, z, yaw)); } }, L.ZONES[id].name)), h('small', { style: { opacity: 0.7, marginTop: '6px' } }, '4.8 km × 4.8 km · M closes'), h('button', { onclick: closePanel }, 'Close'));
    openPanel('Bleach World Map', h('div', { class: 'bwMapW' }, c, trav)).id = 'bwMapP'; }
  // v1.120.26t BLEACH CLAN SPIN (world-locked clans, Trae Nov 11 10:25 PM): the same reel, odds table and reveal as the ninja world's clan spin, but WORLD.id is
  // 'bleach' here, so only Bleach-world clans can land (roll.js liveRoll). The result is the Bleach-world clan (profile.bleach.clan, additive), active only in this
  // world (Soul Reaper damage, sr/ctl.js); the ninja clan (profile.clan) is never touched. Spins: profile.bleach.cs, 1 roll + 3 free rerolls once (3 if a Bleach clan
  // was carried over from the ninja world), +1 per Soul Reaper rank-up.
  function clanSpins(b) { if (!b.csG) { b.csG = 1; b.cs = (b.cs | 0) + (b.clan ? 3 : 4); } return b.cs; }
  function openClanSpin() { if (globalThis.__bwc && globalThis.__bwc.open('roll')) return; const h = D.h, p = app.profile, b = p.bleach || (p.bleach = {}); clanSpins(b); if (!D.rollWidget) return toast('🎲 Clan Spin is not in this build', 'warn');
    const info = h('p', { class: 'bwCsI', id: 'bwCsInfo' }), paintI = () => { const c = b.clan && D.CLANS[b.clan]; info.textContent = (c ? 'Your Bleach clan: ' + c.name : 'No Bleach clan yet') + ' · Bleach Clan Spins: ' + b.cs; };
    const w = D.rollWidget({ spins: 0, firstFree: true, label: '🎲 Use 1 Bleach Clan Spin', canRoll: () => b.cs > 0, current: () => b.clan,
      beforeRoll: () => { b.cs--; paintI(); return true; },
      onTake: (id) => { b.clan = id; app.saveNow && app.saveNow(false); },
      onResult: () => { w.state.first = true; w.paint(); paintI(); } });
    paintI(); openPanel('⚔️ Bleach Clan Spin', h('div', { class: 'bwCs' }, h('p', { class: 'bwCsI' }, 'Only Bleach-world clans spin here. Your ninja clan stays in the ninja world, and this clan only works in the Bleach world.'), info, w.el,
      h('button', { onclick: closePanel }, 'Close'))).id = 'bwClanP'; }
  function openMenu() { const h = D.h; openPanel('Bleach World', h('div', { class: 'bwCol' }, h('button', { id: 'bwResume', onclick: closePanel }, '▶ Resume'), h('button', { onclick: () => openMap() }, '🗺 World Map'), ...R.plugins.flatMap(p => (p.menu && safe(() => p.menu(h, closePanel))) || []), h('button', { id: 'bwClanMenu', onclick: () => openClanSpin() }, '🎲 Bleach Clan Spin'),
    h('button', { id: 'bwToNaruto', onclick: () => { closePanel(); D.pickWorld ? D.pickWorld(id => { if (id !== 'bleach') exit(); }) : exit(); } }, '🌍 Switch World'),
    h('button', { onclick: () => { closePanel(); exit(true); app.quitToMenu && app.quitToMenu(); } }, '⏏ Exit to Main Menu'))).id = 'bwMenuP'; }
  // ---------------- enter / exit ----------------
  function teleport(x, z, yaw) { P.pos.set(x, ground(x, z) + 0.05, z); P.vy = 0; if (yaw !== undefined) { C.yaw = yaw; P.yaw = yaw + Math.PI; } R.zone = ''; }
  function enter() {
    if (R.active) return; if (!R.tried['bwintro.js']) plugin('bwintro.js'); hud(); app.input.enabled = false;
    fade('Opening the Senkaimon…', () => {
      try { if (!built) build(); } catch (e) { console.warn('bleach world', e); app.input.enabled = true; toast('⚔️ The Bleach world could not start on this device', 'warn'); return; } buildPlayer(); const sp = L.spawnPos(app.profile); if (!P.pos) P.pos = new T.Vector3(); teleport(sp.x, sp.z, sp.yaw); C.pitch = 0.28; C.dist = 7; R.zone = ''; R.t = 0;
      R.active = true; if (deps.WORLD) deps.WORLD.id = 'bleach'; document.body.classList.add('bwOn'); app.hud && app.hud.show(false); app.touchUi && app.touchUi.show(!!app.isTouch);
      app.input.enabled = true; const hint = document.getElementById('bwHint'); hint.style.opacity = 0.95; setTimeout(() => { hint.style.opacity = 0; }, 9000);
      skyBlend(true); for (const p of R.plugins) p.onEnter && safe(() => p.onEnter()); if (!R.tried['bw_sr3.js']) plugin('bw_sr3.js').then(() => { if (!R.tried['bwclans.js']) plugin('bwclans.js'); }); if (!R.tried['bwhud3.js']) plugin('bwhud3.js'); // v1.122.1t versioned test chunks (never overwrite live bw_sr.js / bwhud.js)
      if (!R.tried['bwmenu.js']) plugin('bwmenu.js'); // v1.120.30t Bleach world menu (Esc / ☰ Menu)
    });
  }
  function exit(quiet) {
    if (!R.active) return; L.notePos(app.profile, P.pos.x, P.pos.z, C.yaw); closePanel(); for (const p of R.plugins) p.onExit && safe(() => p.onExit());
    const off = () => { R.active = false; if (deps.WORLD) deps.WORLD.id = 'naruto'; document.body.classList.remove('bwOn'); if (app.playing) { app.hud && app.hud.show(true); app.touchUi && app.touchUi.show(!!app.isTouch); } app.input.enabled = true; if (app.saveNow) app.saveNow(false); };
    if (quiet) { off(); return; } fade('Returning to the Shinobi World…', off);
  }
  const safe = (f) => { try { return f(); } catch (e) { if (!R.perr) { R.perr = 1; console.warn('bleach plugin', e); } } };
  // later systems: lazy plugin chunks next to bw.js on the assets host (fail soft)
  function plugin(name) { R.tried[name] = 1; const u = new URL(name + new URL(import.meta.url).search, import.meta.url).href;
    return import(u).then(m => { const p = (m.attach && m.attach(api)) || m; R.plugins.push(p); if (R.active && p.onEnter) safe(() => p.onEnter()); return p; }).catch(e => { console.info('bleach world: no plugin ' + name); return null; }); }
  // ---------------- per frame ----------------
  function update(dt, inp) {
    if (!R.active) return; dt = Math.min(dt, 0.05); R.t += dt; P.t += dt;
    for (const p of R.plugins) if (p.update) safe(() => p.update(dt, inp));
    const sens = (inp.sens || 1), inv = app.settings && app.settings.invertY ? -1 : 1;
    C.yaw -= inp.look.x * 0.0042 * sens; C.pitch = Math.max(-0.3, Math.min(1.2, C.pitch + inp.look.y * 0.0035 * sens * inv)); if (inp.zoom) C.dist = Math.max(3, Math.min(18, C.dist + inp.zoom * (Math.abs(inp.zoom) > 5 ? 0.01 : 1)));
    const lock = P.lock; const mx = lock ? 0 : inp.move.x, my = lock ? 0 : inp.move.y, ml = Math.min(1, Math.hypot(mx, my));
    const fx = -Math.sin(C.yaw), fz = -Math.cos(C.yaw), rx = Math.cos(C.yaw), rz = -Math.sin(C.yaw); let wx = fx * my + rx * mx, wz = fz * my + rz * mx; const wl = Math.hypot(wx, wz) || 1; wx /= wl; wz /= wl;
    const pr = inp.pressed || {}, held = inp.held || {};
    if (!lock && pr.dodge && P.dashT <= -0.25) { P.dashT = 0.22; const dx = ml > 0.05 ? wx : Math.sin(P.yaw), dz = ml > 0.05 ? wz : Math.cos(P.yaw); P.dashX = dx; P.dashZ = dz; P.sprint = true; D.sfx.dodge && D.sfx.dodge(); }
    P.dashT -= dt; if (ml < 0.1 && P.dashT < 0) P.sprint = false; const sprint = (held.dodge || P.sprint) && P.dashT < 0; // a dash keeps you sprinting while you keep moving
    let vx = 0, vz = 0; const sp = (sprint ? 17 : 9) * ml * (P.spd || 1); // v1.120.28t P.spd: Bleach clan speed passives / buffs (bwclans.js)
    if (ml > 0.05) { vx = wx * sp; vz = wz * sp; const ty = Math.atan2(wx, wz); let dd = ty - P.yaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); P.yaw += dd * Math.min(1, dt * 14); }
    if (P.dashT > 0) { vx = P.dashX * 30; vz = P.dashZ * 30; P.yaw = Math.atan2(P.dashX, P.dashZ); }
    if (!lock && pr.jump && P.jumps < 2) { P.vy = P.jumps ? 9.5 : 11; P.jumps++; P.grounded = false; D.sfx.jump && D.sfx.jump(); }
    P.vy -= 28 * dt; const nx = P.pos.x + vx * dt, nz = P.pos.z + vz * dt; const lim = L.BW_HALF - 70;
    P.pos.x = Math.max(-lim, Math.min(lim, nx)); P.pos.z = Math.max(-lim, Math.min(lim, nz)); P.pos.y += P.vy * dt; collide(P.pos, 0.45);
    // steep mountain sides push you back down
    const g = ground(P.pos.x, P.pos.z, P.pos.y);
    if (P.pos.y <= g) { if (!P.grounded && P.vy < -12) D.sfx.land && D.sfx.land(); P.pos.y = g; P.vy = 0; P.grounded = true; P.jumps = 0; } else if (P.pos.y > g + 0.35) P.grounded = false; else if (P.vy <= 0) { P.pos.y = g; P.vy = 0; P.grounded = true; P.jumps = 0; }
    P.speed = Math.hypot(vx, vz);
    playerM.root.position.copy(P.pos); playerM.root.rotation.y = P.yaw; playerM.animate(dt, { speed: P.speed, state: P.dashT > 0 ? 'dodge' : 'idle', t: P.t, grounded: P.grounded });
    // camera: orbit + pull in in front of buildings
    const tx = P.pos.x, ty = P.pos.y + 1.6, tz = P.pos.z, cp = Math.cos(C.pitch); const dx = Math.sin(C.yaw) * cp, dy = Math.sin(C.pitch), dz = Math.cos(C.yaw) * cp; let dist = C.dist;
    for (let k = 0.15; k <= 1.0001; k += 0.1) { const px = tx + dx * C.dist * k, py = ty + dy * C.dist * k, pz = tz + dz * C.dist * k; let hit = false; for (const c of K.near(px, pz)) { if (py < c.y0 || py > c.y1 + 0.3) continue; if (c.t === 1 ? Math.hypot(px - c.x, pz - c.z) < c.rad + 0.3 : inBox(c, px, pz, 0.3)) { hit = true; break; } } if (hit) { dist = Math.max(1.6, C.dist * (k - 0.1)); break; } }
    C.cur = dist < C.cur ? dist : C.cur + (dist - C.cur) * Math.min(1, dt * 4);
    cam.position.set(tx + dx * C.cur, ty + dy * C.cur, tz + dz * C.cur); const cg = terrain(cam.position.x, cam.position.z) + 0.6; if (cam.position.y < cg) cam.position.y = cg; cam.lookAt(tx, ty + 0.3, tz); if (R.camOv) { cam.position.set(...R.camOv[0]); cam.lookAt(...R.camOv[1]); }
    if (cam.aspect !== innerWidth / innerHeight) { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
    skyBlend(false); skyFollow();
    for (const p of R.plugins) if (p.late) safe(() => p.late(dt));
    // zone banner, labels, far tiles, minimap, save
    R.zT -= dt; if (R.zT <= 0) { R.zT = 0.5; const z = L.zoneAt(P.pos.x, P.pos.z); if (z !== R.zone) { R.zone = z; banner(z); L.seeZone(app.profile, z); } }
    R.labT -= dt; if (R.labT <= 0) { R.labT = 0.3; const cx = cam.position.x, cz = cam.position.z; for (const s of labels) s.visible = Math.hypot(s.position.x - cx, s.position.z - cz) < s.userData.far; const far = fog.far + 400; for (const m of tiles) m.visible = m.userData.always || Math.hypot(m.userData.c[0] - cx, m.userData.c[1] - cz) < (m.userData.ter ? far : Math.min(far, 1500)); }
    R.hudT -= dt; if (R.hudT <= 0) { R.hudT = 0.12; drawMini(); }
    R.saveT -= dt; if (R.saveT <= 0) { R.saveT = 2; L.notePos(app.profile, P.pos.x, P.pos.z, C.yaw); }
  }
  function render() { if (R.active && scene && !R.plugins.some(p => p.render && safe(() => p.render()))) app.renderer.render(scene, cam); } // v1.120.29t a plugin (the intro) can cover the frame
  function frame(dt) { const inp = app.input.frame(); inp.sens = app.settings.sensitivity; try { update(dt, inp); } catch (e) { if (!R.err) { R.err = 1; console.warn('bleach world', e); } } render(); app.touchUi && app.touchUi.update(); }
  function ui(a) { for (const p of R.plugins) if (p.ui && safe(() => p.ui(a))) return; if (a === 'map') { panel && panel.id === 'bwMapP' ? closePanel() : openMap(); return; } if (a === 'escape' || a === 'menu' || a === 'inventory' || a === 'stats') { panel ? closePanel() : openMenu(); } }
  const api = { get world() { return deps.WORLD ? deps.WORLD.id : null; }, canUse: (x) => !!(R.active && x && (x.world || (typeof x === 'string' ? x : 'naruto')) === 'bleach' && (!deps.inWorld || deps.inWorld('bleach'))), get T3() { return T; }, get D() { return D; }, get scene() { return scene; }, get camera() { return cam; }, get renderer() { return app.renderer; }, app, player: P, ground: (x, z) => ground(x, z), terrain, collide, toast, save: () => app.saveNow && app.saveNow(false), teleport,
    get hud() { return hudEl; }, get kit() { return K; }, SPOTS: L.SPOTS, SPAWNS: L.SPAWNS, RACE_ZONE: L.RACE_ZONE, ZONES: L.ZONES, zoneAt: L.zoneAt };
  return { get active() { return R.active; }, enter, exit, update, render, frame, ui, view: (y, p, d) => { C.yaw = y; if (p !== undefined) C.pitch = p; if (d) C.dist = C.cur = d; }, aerial: (a, b) => { R.camOv = a ? [a, b] : null; }, plugin, api, state: R, openMap, openMenu, teleport, get stats() { return built ? { buildMs: R.buildMs, tiles: tiles.length, cols: K.cols.length, labels: labels.length, tris: tiles.reduce((a, m) => a + (m.userData.ter ? 2048 : m.geometry.attributes.position.count / 3), 0) } : null; } };
}

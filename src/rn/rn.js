// v1.122.2 THE SAGE'S GIFT — runtime (lazy chunk assets_site/rn.js on the assets host; loaded by game/rnHost.js for Uchiha players and the owner).
// A vision, three Sage tablets at real map spots, the Trial of the Shadow (chakra storm + your own shadow) at the Leaf Training Fields, then the
// white-void meeting cinematic (letterboxed, skippable, replayable at the Sage's Stone, subtitles, synthesized music, no voice) that grants the
// Rinnegan. Rinnegan powers: Almighty Push + Universal Pull (its jutsu), Absorb (eyx chunk) and the new Rinne Swap (Shift+9 / touch button).
import * as L from './logic.js';
let D, game, app, T;
const R = { built: 0, tabs: [], gate: null, trial: null, cine: null, cd: 0, adT: 0, calm: 0, hud: null, card: null, cardT: 0, relive: null, restartBtn: null, qtx: 0, keyed: 0, t: 0, fx: [] };
const now = () => performance.now() / 1000;
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const toast = (text, kind = 'good') => D.bus.emit('toast', { text, kind });
const P_ = () => game && game.profile; const PL = () => game && game.player;
// world isolation: Naruto world only (core/world.js from the Bleach map is not on this base; swap for inWorld('naruto') when it lands)
export const worldId = () => { const s = globalThis.SL; const w = s && (s.WORLD || (s.bw && s.bw.api && s.bw.api.world)); return (w && (w.id || (typeof w === 'string' ? w : ''))) || 'naruto'; };
const isOwner = () => !!(app && app.admin && app.admin.unlocked);
const SPC = { clanhall: () => [-150, 60], leaf_fields: () => [-74, 34], seal: () => D.rel('seal', 150, -150), renji: () => D.rel('renji', -150, 150) }; // centres as in ow/spots.js SPOTS
const spotAt = (sp, dx, dz) => { const a = (SPC[sp] || (() => [0, 0]))(); return [a[0] + dx, a[1] + dz]; };
const gy = (x, z) => { try { return D.groundAt(x, z); } catch (e) { return 0; } };
const V3 = (x, y, z) => new T.Vector3(x, y, z);
// ---------------- sound: synthesized pads + bells (no voice) ----------------
const S = {
  t(type, f0, f1, d, v, dl = 0) { try { D.synth.tone(type, f0, f1, d, v, dl); } catch (e) {} }, n(d, f0, f1, q, v, type, dl = 0) { try { D.synth.noise(d, f0, f1, q, v, type, dl); } catch (e) {} },
  pad(notes, d, v = 0.035) { for (const f of notes) { S.t('sine', f, f, d, v); S.t('triangle', f * 1.003, f * 1.003, d, v * 0.5, 0.04); S.t('sine', f / 2, f / 2, d, v * 0.4, 0.02); } },
  bell(notes, v = 0.06) { notes.forEach((f, i) => { S.t('sine', f, f, 1.8, v, i * 0.13); S.t('sine', f * 2.01, f * 2.01, 1, v * 0.35, i * 0.13); }); },
  swell(d, f0, f1, v = 0.04) { S.t('sawtooth', f0, f1, d, v * 0.35); S.n(d, 300, 2400, 0.8, v, 'bandpass'); },
  boom(v = 0.45) { S.t('sine', 90, 28, 1.4, v); S.n(1.2, 1600, 60, 0.6, v * 0.8, 'lowpass'); },
  chime(v = 0.08) { S.bell([1175, 1568, 1976], v); },
  zap(v = 0.12) { S.n(0.18, 6000, 1500, 2, v, 'bandpass'); S.t('square', 880, 200, 0.16, v * 0.35); },
  warp(v = 0.1) { S.t('sine', 220, 880, 0.25, v); S.t('sine', 660, 165, 0.3, v * 0.7, 0.05); S.n(0.3, 800, 3000, 1.2, v * 0.6, 'bandpass'); },
};
// ---------------- canvas textures ----------------
function cnv(n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); draw(x, n); const t = new T.CanvasTexture(c); t.needsUpdate = true; return t; }
let TX = null;
function tex() { if (TX) return TX; const ring = (x, n) => { const c = n / 2; const g = x.createRadialGradient(c * 0.82, c * 0.8, 0, c, c, c);
    g.addColorStop(0, '#efe8ff'); g.addColorStop(0.45, '#c9b8ff'); g.addColorStop(0.85, '#9c84e6'); g.addColorStop(1, '#4b3a86'); x.fillStyle = g; x.beginPath(); x.arc(c, c, c - 2, 0, 7); x.fill();
    x.globalAlpha = 0.18; x.strokeStyle = '#ffffff'; x.lineWidth = 2; for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2; x.beginPath(); x.moveTo(c + Math.cos(a) * c * 0.12, c + Math.sin(a) * c * 0.12); x.lineTo(c + Math.cos(a) * c * 0.95, c + Math.sin(a) * c * 0.95); x.stroke(); }
    x.globalAlpha = 1; x.strokeStyle = '#1e1636'; for (const [r, w] of [[0.23, 0.026], [0.41, 0.028], [0.59, 0.03], [0.77, 0.032], [0.95, 0.04]]) { x.lineWidth = w * n; x.beginPath(); x.arc(c, c, r * c, 0, 7); x.stroke(); }
    x.fillStyle = '#120c22'; x.beginPath(); x.arc(c, c, c * 0.085, 0, 7); x.fill();
    const s = x.createRadialGradient(c * 0.62, c * 0.55, 0, c * 0.62, c * 0.55, c * 0.28); s.addColorStop(0, 'rgba(255,255,255,0.85)'); s.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = s; x.beginPath(); x.arc(c * 0.62, c * 0.55, c * 0.3, 0, 7); x.fill(); };
  const ems = (x, n) => { const c = n / 2; const g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, '#ff3a3a'); g.addColorStop(0.7, '#c4000c'); g.addColorStop(1, '#4a0006'); x.fillStyle = g; x.beginPath(); x.arc(c, c, c - 2, 0, 7); x.fill();
    x.fillStyle = '#0c0204'; for (let i = 0; i < 3; i++) { x.save(); x.translate(c, c); x.rotate(i * Math.PI * 2 / 3); x.beginPath(); x.moveTo(0, -c * 0.12); x.quadraticCurveTo(c * 0.55, -c * 0.55, c * 0.12, -c * 0.86); x.quadraticCurveTo(c * 0.2, -c * 0.4, -c * 0.1, -c * 0.1); x.fill(); x.restore(); }
    x.strokeStyle = '#0c0204'; x.lineWidth = n * 0.03; x.beginPath(); x.arc(c, c, c * 0.5, 0, 7); x.stroke(); x.beginPath(); x.arc(c, c, c * 0.14, 0, 7); x.fill(); };
  const floor = (x, n) => { const c = n / 2; const g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(236,232,255,0.95)'); g.addColorStop(1, 'rgba(226,220,250,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n);
    x.strokeStyle = 'rgba(170,150,230,0.22)'; for (let i = 1; i < 14; i++) { x.lineWidth = 2 + i * 0.3; x.beginPath(); x.arc(c, c, c * i / 14, 0, 7); x.stroke(); } };
  const dot = (x, n) => { const c = n / 2; const g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); };
  const glyph = (x, n) => { const c = n / 2; x.fillStyle = 'rgba(0,0,0,0)'; x.fillRect(0, 0, n, n); x.strokeStyle = '#d6c8ff'; x.shadowColor = '#a58cff'; x.shadowBlur = 18;
    for (const r of [0.18, 0.34, 0.5]) { x.lineWidth = 7; x.beginPath(); x.arc(c, c * 0.95, c * r, 0, 7); x.stroke(); }
    x.fillStyle = '#d6c8ff'; for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; x.beginPath(); x.arc(c + Math.cos(a) * c * 0.72, c * 0.95 + Math.sin(a) * c * 0.72, c * 0.055, 0, 7); x.fill(); }
    x.lineWidth = 6; x.beginPath(); x.moveTo(c, c * 1.5); x.lineTo(c, c * 1.92); x.stroke(); };
  TX = { ring: cnv(512, ring), ems: cnv(512, ems), floor: cnv(512, floor), dot: cnv(64, dot), glyph: cnv(256, glyph) }; return TX; }
const addM = (m, op = 1) => new T.MeshBasicMaterial({ map: m || null, color: 0xffffff, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending });
function glow(color, size, op = 0.8) { const s = new T.Sprite(new T.SpriteMaterial({ map: tex().dot, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op })); s.scale.setScalar(size); return s; }
// ---------------- props on the map (small, only while the quest needs them) ----------------
function stele() { const g = new T.Group(); const sh = new T.Shape(); sh.moveTo(-0.62, 0); sh.lineTo(0.62, 0); sh.lineTo(0.55, 1.7); sh.quadraticCurveTo(0, 2.25, -0.55, 1.7); sh.lineTo(-0.62, 0);
  const slab = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.32, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 10 }), D.toon('#8d8a99')); slab.position.z = -0.16; g.add(slab);
  const base = new T.Mesh(new T.CylinderGeometry(0.95, 1.1, 0.28, 10), D.toon('#6c6878')); base.position.y = 0.06; g.add(base);
  const face = new T.Mesh(new T.PlaneGeometry(1.0, 1.0), new T.MeshBasicMaterial({ map: tex().glyph, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); face.position.set(0, 1.1, 0.215); g.add(face);
  const back = face.clone(); back.position.z = -0.215; back.rotation.y = Math.PI; g.add(back);
  const beam = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 46, 10, 1, true), new T.MeshBasicMaterial({ color: 0xa88cff, transparent: true, opacity: 0.28, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); beam.position.y = 23; g.add(beam);
  const halo = glow(0xb59cff, 3.2, 0.7); halo.position.y = 1.2; g.add(halo);
  g.userData = { face, back, beam, halo }; return g; }
function pillar() { const g = new T.Group(); const m = (r, h, c, op) => { const x = new T.Mesh(new T.CylinderGeometry(r, r * 1.05, h, 18, 1, true), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); x.position.y = h / 2; g.add(x); return x; };
  const a = m(1.5, 70, 0xfff4dc, 0.35), b = m(0.7, 70, 0xffffff, 0.45); const ring = new T.Mesh(new T.RingGeometry(1.6, 2.3, 40), new T.MeshBasicMaterial({ color: 0xd6c8ff, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
  const st = stele(); st.scale.setScalar(0.75); st.position.z = -2.6; st.userData.beam.visible = false; g.add(st); const h = glow(0xfff0d0, 6, 0.6); h.position.y = 2; g.add(h);
  g.userData = { a, b, ring, h }; return g; }
function place(o, x, z, yaw = 0) { o.position.set(x, gy(x, z), z); o.rotation.y = yaw; game.scene.add(o); return o; }
function build(p) { if (R.built) return; R.built = 1; const q = L.sgOf(p);
  for (const t of L.TABLETS) { const [x, z] = spotAt(t.spot, t.dx, t.dz); const m = place(stele(), x, z, Math.atan2(-t.dx, -t.dz)); R.tabs.push({ t, m, x, z }); }
  const [gx, gz] = spotAt(L.GATE.spot, L.GATE.dx, L.GATE.dz); R.gate = { m: place(pillar(), gx, gz, Math.atan2(-L.GATE.dx, -L.GATE.dz)), x: gx, z: gz };
  syncProps(p); }
function unbuild() { for (const o of [...R.tabs.map(t => t.m), R.gate && R.gate.m]) if (o && o.parent) o.parent.remove(o); R.tabs = []; R.gate = null; R.built = 0; }
function syncProps(p) { const q = L.sgOf(p), st = L.step(p), w = worldId(), on = q.done || L.eligible(D.S, p, w), paused = !q.done && L.canWalk(D.S, p, w) && !!q.cancelled;
  for (const t of R.tabs) { const read = q.t.includes(t.t.id); t.m.visible = on && (!!st || q.done); t.m.userData.beam.visible = !read && st && st.id === 'tablets'; t.m.userData.halo.visible = !read; t.m.userData.face.material.opacity = read ? 0.35 : 1; }
  if (R.gate) { const g = R.gate.m.userData; R.gate.m.visible = q.done || paused || (on && st && st.id === 'gate'); g.a.visible = g.b.visible = !q.done && !paused; g.h.scale.setScalar(q.done || paused ? 3 : 6); } }
// ---------------- HUD bits: tablet card, prompts, the Rinne Swap button ----------------
const css = `#rnCard{position:fixed;left:50%;top:18%;transform:translateX(-50%);max-width:min(520px,88vw);background:linear-gradient(180deg,rgba(28,22,48,.94),rgba(14,10,26,.94));border:1px solid #9d86ff;border-radius:12px;padding:14px 18px;color:#efe8ff;z-index:60;box-shadow:0 0 30px rgba(150,120,255,.35);pointer-events:none;text-align:center;font-size:.92rem;line-height:1.4}
#rnCard b{display:block;color:#cdbcff;letter-spacing:.06em;margin-bottom:6px;font-size:1rem}#rnCard i{display:block;margin-top:8px;color:#ffd977;font-style:normal;font-size:.8rem}
#rnCine .rnSub{position:absolute;left:50%;bottom:calc(11vh + 18px);transform:translateX(-50%);width:min(860px,90vw);text-align:center;color:#fff;font-size:clamp(15px,2.2vw,22px);text-shadow:0 2px 6px #000,0 0 2px #000;opacity:0;transition:opacity .35s}
#rnCine .rnSub.on{opacity:1}#rnCine .rnSub em{display:block;font-style:normal;font-size:.72em;letter-spacing:.2em;color:#d6c8ff;margin-bottom:3px}
#rnCine .rnTitle{position:absolute;left:0;right:0;top:40%;text-align:center;color:#2a2050;font-size:clamp(26px,5vw,58px);letter-spacing:.32em;font-weight:800;opacity:0;transition:opacity .9s;text-shadow:0 0 18px #fff}
#rnCine .rnTitle.on{opacity:1}#rnCine .rnTitle.lt{color:#efe8ff;text-shadow:0 0 24px #9d86ff}#rnCine .rnFade{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
#rnSwap{position:fixed;right:calc(150px + env(safe-area-inset-right));bottom:calc(150px + env(safe-area-inset-bottom));width:58px;height:58px;border-radius:50%;border:2px solid #b9a4ff;background:radial-gradient(circle,#4b3a86,#1a1430);color:#efe8ff;font-size:22px;z-index:35;pointer-events:auto;display:none}
#rnSwap.on{display:block}#rnSwap i{position:absolute;inset:0;border-radius:50%;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:15px}
#rnRelive,#rnRestart{position:fixed;left:50%;bottom:24%;transform:translateX(-50%);z-index:45;pointer-events:auto}`;
function card(title, text, foot, sec = 7) { if (!R.card) { R.card = document.createElement('div'); R.card.id = 'rnCard'; document.body.append(R.card); } R.card.innerHTML = `<b>${title}</b>${text}${foot ? `<i>${foot}</i>` : ''}`; R.card.style.display = 'block'; R.cardT = sec; }
function swapBtn(show, cdLeft) { if (!R.hud) { const b = document.createElement('button'); b.id = 'rnSwap'; b.title = 'Rinne Swap (Shift+9)'; b.textContent = '⟲'; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); R.want = 1; }); document.body.append(b); R.hud = b; }
  R.hud.classList.toggle('on', show); const t = cdLeft > 0 ? `<i>${Math.ceil(cdLeft)}</i>` : ''; if (R.hud._t !== t) { R.hud._t = t; R.hud.innerHTML = '⟲' + t; } }
// ---------------- Rinne Swap: trade places with an enemy in reach (bosses are too heavy to move) ----------------
export function swapTarget(pl, list, range = L.SWAP.range, fwd = null) { let b = null, bs = -1e9;
  for (const e of list) { if (!e || e.dead || e.isDummy || e.isBoss || e.ckBoss || e.eqBoss || e.isNamed || e.team === 'player' || e.rnShadow) continue; const dx = e.pos.x - pl.pos.x, dz = e.pos.z - pl.pos.z, d = Math.hypot(dx, dz); if (d > range || d < 1) continue;
    const dot = fwd ? (dx * fwd.x + dz * fwd.z) / d : 0; const s = dot * 12 - d; if (s > bs) { bs = s; b = e; } } return b; }
function swap(p, pl) { const t = now(); if (!L.hasRinnegan(D.S, p) || !D.S.eyesOn(p)) return 'eyes'; if (!L.swapReady(R.cd, t)) return 'cd'; if (pl.chakra < L.SWAP.cost) { toast('Not enough chakra for Rinne Swap', 'warn'); return 'chakra'; }
  const cam = game.camera; const f = new T.Vector3(); cam.getWorldDirection(f); f.y = 0; f.normalize(); const e = swapTarget(pl, game.enemies, L.SWAP.range, f);
  if (!e) { toast('⟲ Rinne Swap: no enemy in reach', 'warn'); return 'none'; }
  const a = pl.pos.clone(), b = e.pos.clone(); flash(a); flash(b); pl.pos.set(b.x, gy(b.x, b.z), b.z); e.pos.set(a.x, gy(a.x, a.z), a.z); pl.vy = 0; if (e.vy !== undefined) e.vy = 0;
  pl.yaw = Math.atan2(a.x - b.x, a.z - b.z); pl.invulnT = Math.max(pl.invulnT || 0, 0.45); e.aggro = true; if (e.stunT !== undefined) e.stunT = Math.max(e.stunT || 0, 0.6);
  pl.chakra -= L.SWAP.cost; R.cd = t + L.SWAP.cd; S.warp(); try { game.shake(0.25); } catch (er) {} D.bus.emit('dmg', { pos: V3(b.x, b.y + 2.2, b.z), text: '⟲ Swap', kind: 'miss' }); R.lastSwap = { a, b, at: t }; return 'ok'; }
function flash(at) { const g = new T.Group(); const r = new T.Mesh(new T.RingGeometry(0.2, 0.55, 32), new T.MeshBasicMaterial({ map: tex().ring, color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, side: T.DoubleSide })); r.position.y = 1.2; g.add(r);
  const h = glow(0xb59cff, 3.2, 0.9); h.position.y = 1.1; g.add(h); const ring = new T.Mesh(new T.RingGeometry(0.6, 0.9, 40), addM(null, 0.8)); ring.material.color.set(0xb59cff); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; g.add(ring);
  g.position.set(at.x, at.y, at.z); game.scene.add(g); R.fx.push({ g, t: 0, len: 0.7, k: 'flash', r, ring, h });
  try { game.fx.emit(V3(at.x, at.y + 1, at.z), { n: 18, color: 0xb59cff, speed: 3, up: 2, life: 0.7, size: 0.6 }); } catch (e) {} }
function fxTick(dt) { for (let i = R.fx.length - 1; i >= 0; i--) { const f = R.fx[i]; f.t += dt; const k = f.t / f.len;
    if (f.k === 'flash') { f.r.lookAt(game.camera.position); f.r.scale.setScalar(1 + k * 3); f.r.material.opacity = 1 - k; f.ring.scale.setScalar(1 + k * 4); f.ring.material.opacity = 0.8 * (1 - k); f.h.material.opacity = 0.9 * (1 - k); }
    if (f.k === 'wave') { f.ring.scale.setScalar(1 + k * 30); f.ring.material.opacity = 0.9 * (1 - k); f.sph.scale.setScalar(0.5 + k * 14); f.sph.material.opacity = 0.55 * (1 - k) * (1 - k); }
    if (f.k === 'bolt') { f.g.children[0].material.opacity = 0.95 * (1 - k); f.g.children[1].material.opacity = 0.9 * (1 - k); }
    if (f.t >= f.len) { if (f.g.parent) f.g.parent.remove(f.g); R.fx.splice(i, 1); } } }
function shockwave(at) { const g = new T.Group(); const ring = new T.Mesh(new T.RingGeometry(0.8, 1.1, 64), addM(null, 0.9)); ring.material.color.set(0xd6c8ff); ring.material.side = T.DoubleSide; ring.rotation.x = -Math.PI / 2; ring.position.y = 0.3; g.add(ring);
  const sph = new T.Mesh(new T.SphereGeometry(1, 24, 16), addM(null, 0.5)); sph.material.color.set(0xf4f0ff); sph.position.y = 1; g.add(sph); g.position.copy(at); game.scene.add(g); R.fx.push({ g, t: 0, len: 1.3, k: 'wave', ring, sph });
  try { game.shake(0.9); } catch (e) {} S.boom(0.5); for (const e of game.enemies) if (!e.dead && e.knock && Math.hypot(e.pos.x - at.x, e.pos.z - at.z) < 12) e.knock.add(V3(e.pos.x - at.x, 0, e.pos.z - at.z).normalize().multiplyScalar(9)); }
// ---------------- the Trial of the Shadow ----------------
function trialStart(p, pl, x, z) { const g = new T.Group(); const ring = new T.Mesh(new T.RingGeometry(L.TRIAL.r - 0.5, L.TRIAL.r, 64), addM(null, 0.55)); ring.material.color.set(0x9d6bff); ring.material.side = T.DoubleSide; ring.rotation.x = -Math.PI / 2; ring.position.y = 0.12; g.add(ring);
  const dome = new T.Mesh(new T.SphereGeometry(L.TRIAL.r + 2, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshBasicMaterial({ color: 0x2a1250, transparent: true, opacity: 0.22, depthWrite: false, side: T.BackSide })); g.add(dome); place(g, x, z);
  const lvl = Math.max(10, (p.level || 10) + 3); const e = new D.Enemy(game, { kind: 'rogue', home: V3(x, 0, z), level: lvl, outline: game.quality === 'high' }); e.adminSpawn = true; e.rnShadow = 1; e.aggro = true; e.isNamed = true; e.name = 'Your Shadow';
  e.maxHp = e.hp = Math.round(520 + lvl * 22); e.dmg = Math.round((e.dmg || 12) * 1.25); e.radius = 0.5;
  e.model.root.traverse(o => { if (o.isMesh && o.material && !o.material.transparent) { o.material = o.material.clone(); if (o.material.color) o.material.color.lerp(new T.Color('#140a24'), 0.78); } });
  if (e.tag) e.tag.visible = false; const tag = D.textSprite('Your Shadow', { color: '#d6c8ff', size: 30 }); tag.position.y = 2.4; e.model.root.add(tag); e.rnTag = tag;
  const head = e.model.parts && e.model.parts.head; if (head) for (const sx of [-1, 1]) { const s = glow(0xff2030, 0.22, 1); s.position.set(sx * 0.09, 0.07, 0.27); head.add(s); }
  const aura = glow(0x6a3cff, 4.2, 0.35); aura.position.y = 1.1; e.model.root.add(aura); game.enemies.push(e);
  R.trial = { g, ring, dome, e, x, z, t: 0, next: 1.6, strikes: [] }; S.swell(2.2, 70, 220, 0.05); S.pad([147, 175, 220], 3, 0.03); card('Trial of the Shadow', 'The storm answers your chakra, and your shadow steps out of it. Beat what you are.', 'Defeat your shadow · dodge the strikes', 5); }
function trialEnd(win) { const tr = R.trial; if (!tr) return; R.trial = null; if (tr.g.parent) tr.g.parent.remove(tr.g); for (const s of tr.strikes) if (s.g.parent) s.g.parent.remove(s.g);
  const e = tr.e; if (e && !e.dead) { e.dead = true; e.deadT = 99; if (e.setState) try { e.setState('dead'); } catch (er) {} if (e.model && e.model.root.parent) e.model.root.visible = false; } }
function trialTick(p, pl, dt) { const tr = R.trial; tr.t += dt; const d = Math.hypot(pl.pos.x - tr.x, pl.pos.z - tr.z);
  tr.ring.material.opacity = 0.4 + Math.sin(tr.t * 4) * 0.15; tr.dome.rotation.y += dt * 0.2;
  if (pl.dead || d > L.TRIAL.leave) { trialEnd(false); toast('The trial fades. Return to the Training Fields when you are ready.', 'warn'); return; }
  if (tr.e.dead) { trialEnd(true); const r = L.progress(D.S, p, 'trial', 1, worldId()); if (r) { S.bell([587, 740, 880, 1175]); card('The shadow is gone', 'For one breath the world turns white. Somewhere far away, a staff of rings strikes the ground.', 'Go to the pillar of light at the Bloodline Hall', 7); syncProps(p); save(); } return; }
  tr.next -= dt; if (tr.next <= 0) { tr.next = 1.1 + Math.random() * 0.7; const a = Math.random() * 6.28, r = Math.random() * 3; const sx = pl.pos.x + Math.cos(a) * r, sz = pl.pos.z + Math.sin(a) * r;
    const g = new T.Group(); const warn = new T.Mesh(new T.RingGeometry(1.7, 2.1, 32), new T.MeshBasicMaterial({ color: 0xff3a6a, transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide })); warn.rotation.x = -Math.PI / 2; warn.position.y = 0.1; g.add(warn);
    const fill = new T.Mesh(new T.CircleGeometry(2.1, 32), new T.MeshBasicMaterial({ color: 0xff3a6a, transparent: true, opacity: 0.18, depthWrite: false, side: T.DoubleSide })); fill.rotation.x = -Math.PI / 2; fill.position.y = 0.09; g.add(fill); place(g, sx, sz); tr.strikes.push({ g, t: 0, x: sx, z: sz, warn, fill }); }
  for (let i = tr.strikes.length - 1; i >= 0; i--) { const s = tr.strikes[i]; s.t += dt; s.fill.scale.setScalar(Math.min(1, s.t / 0.95)); if (s.t < 0.95) continue;
    tr.strikes.splice(i, 1); if (s.g.parent) s.g.parent.remove(s.g); const y = gy(s.x, s.z); const b = new T.Group(); const bolt = new T.Mesh(new T.CylinderGeometry(0.18, 0.5, 30, 8, 1, true), addM(null, 0.95)); bolt.material.color.set(0xcdb8ff); bolt.position.y = 15; b.add(bolt);
    const h = glow(0xb59cff, 6, 0.9); h.position.y = 0.6; b.add(h); b.position.set(s.x, y, s.z); game.scene.add(b); R.fx.push({ g: b, t: 0, len: 0.35, k: 'bolt' }); S.zap(0.1);
    if (Math.hypot(pl.pos.x - s.x, pl.pos.z - s.z) < 2.2 && Math.abs(pl.pos.y - y) < 3) D.applyHit(game, pl, { dmg: Math.round((pl.maxHp || 300) * 0.07), from: { pos: V3(s.x, y, s.z) }, knock: 5, ignoreBlock: true }); } }
// ---------------- cinematics ----------------
function poseKneel(m, k, rest) { const P = m.parts; if (!P || !P.hips) return; const L2 = (o, key, v) => { if (o) o[key] = lerp(o[key], v, k); };
  L2(P.hips.position, 'y', rest - 0.42); if (P.legL) { L2(P.legL.hp.rotation, 'x', -1.45); L2(P.legL.kn.rotation, 'x', 1.45); } if (P.legR) { L2(P.legR.hp.rotation, 'x', 0.15); L2(P.legR.kn.rotation, 'x', 1.75); }
  if (P.torso) L2(P.torso.rotation, 'x', 0.18); if (P.head) L2(P.head.rotation, 'x', 0.28); if (P.armL) { L2(P.armL.sh.rotation, 'x', -0.5); L2(P.armL.el.rotation, 'x', -0.6); } if (P.armR) { L2(P.armR.sh.rotation, 'x', 0.15); } }
function sageModel() { const m = D.buildCharacter({ body: 'male', hairstyle: 'long', hair: '#ecebe6', eyes: '#b9a4ff', outfit: '#efeadf', headband: 'none', skin: '#e7c7a5' }, { npc: true, outline: game.quality === 'high', cloak: '#e6e0d0', scale: 1.22 });
  const P = m.parts, wh = D.toon('#f4f2ec'), bone = D.toon('#e2d9c0');
  if (P.head) { const beard = new T.Mesh(new T.ConeGeometry(0.15, 0.62, 10), wh); beard.position.set(0, -0.3, 0.13); beard.rotation.x = Math.PI + 0.25; P.head.add(beard);
    for (const sx of [-1, 1]) { const h = new T.Mesh(new T.ConeGeometry(0.05, 0.24, 8), bone); h.position.set(sx * 0.12, 0.28, 0.02); h.rotation.z = -sx * 0.35; P.head.add(h); }
    try { const ey = game.powers.buildEyes(['rinnegan']); P.head.add(ey); } catch (e) {}
    const mk = new T.Mesh(new T.CircleGeometry(0.03, 12), D.basic('#c9a24a')); mk.position.set(0, 0.16, 0.255); P.head.add(mk); }
  const robe = new T.Mesh(new T.CylinderGeometry(0.34, 0.62, 1.15, 16, 1, true), D.toon('#efeadf')); robe.material.side = T.DoubleSide; robe.position.y = 0.55; m.root.add(robe);
  const sash = new T.Mesh(new T.TorusGeometry(0.33, 0.04, 6, 20), D.toon('#b49a55')); sash.rotation.x = Math.PI / 2; sash.position.y = 1.08; m.root.add(sash);
  const staff = new T.Group(); const pole = new T.Mesh(new T.CylinderGeometry(0.035, 0.04, 2.7, 8), D.toon('#4a3a2a')); pole.position.y = 1.35; staff.add(pole);
  const top = new T.Mesh(new T.TorusGeometry(0.22, 0.03, 8, 24), D.toon('#d8c278')); top.position.y = 2.82; staff.add(top);
  for (let i = 0; i < 6; i++) { const r = new T.Mesh(new T.TorusGeometry(0.07, 0.012, 6, 14), D.toon('#d8c278')); const a = i / 6 * Math.PI * 2; r.position.set(Math.cos(a) * 0.2, 2.62, 0); r.rotation.y = Math.PI / 2; staff.add(r); }
  const tip = glow(0xfff2c8, 0.8, 0.7); tip.position.y = 2.82; staff.add(tip); staff.position.set(0.62, 0, 0.12); m.root.add(staff);
  const orbs = new T.Group(); const om = new T.MeshBasicMaterial({ color: 0x07050c }); for (let i = 0; i < 9; i++) { const o = new T.Mesh(new T.SphereGeometry(0.17, 18, 12), om); const hl = glow(0x6e48c8, 0.75, 0.55); o.add(hl); orbs.add(o); }
  orbs.position.set(0, 1.55, -0.55); m.root.add(orbs); const halo = glow(0xfff4d8, 5.2, 0.55); halo.position.set(0, 1.6, -0.9); m.root.add(halo); return { m, orbs, staff, halo }; }
function eyeRig() { const g = new T.Group(); const skin = new T.MeshBasicMaterial({ color: 0xd9a888 }); const sclera = new T.Mesh(new T.CircleGeometry(1.5, 48), new T.MeshBasicMaterial({ color: 0xf2ede8 })); sclera.scale.set(1.9, 1, 1); g.add(sclera);
  const iA = new T.Mesh(new T.CircleGeometry(0.98, 64), new T.MeshBasicMaterial({ map: tex().ems, transparent: true })); iA.position.z = 0.01; g.add(iA);
  const iB = new T.Mesh(new T.CircleGeometry(0.98, 64), new T.MeshBasicMaterial({ map: tex().ring, transparent: true, opacity: 0 })); iB.position.z = 0.02; g.add(iB);
  const rip = []; for (let i = 0; i < 3; i++) { const r = new T.Mesh(new T.RingGeometry(0.95, 1.0, 64), addM(null, 0)); r.material.color.set(0xc9b8ff); r.position.z = 0.03; g.add(r); rip.push(r); }
  const lid = (up) => { const sh = new T.Shape(); sh.moveTo(-4, 0); sh.lineTo(-2.85, 0); sh.quadraticCurveTo(0, up ? 2.35 : -2.0, 2.85, 0); sh.lineTo(4, 0); sh.lineTo(4, up ? 4 : -4); sh.lineTo(-4, up ? 4 : -4); sh.lineTo(-4, 0);
    const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 24 }), skin); m.position.z = 0.06; g.add(m); return m; };
  const up = lid(true), dn = lid(false); const lash = new T.Mesh(new T.TorusGeometry(2.42, 0.07, 6, 40, Math.PI * 0.86), new T.MeshBasicMaterial({ color: 0x1a1210 })); lash.position.set(0, -1.05, 0.12); lash.rotation.z = Math.PI * 0.07; lash.scale.set(1.18, 0.94, 1); g.add(lash);
  const gl = glow(0xb59cff, 6, 0); gl.position.z = 0.2; g.add(gl); return { g, iA, iB, rip, gl, up, dn }; }
function cineDom(title) { const h = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const el = h('div', 'spawnCine'); el.id = 'rnCine'; el.append(h('div', 'rnFade'), h('div', 'cbar top'), h('div', 'cbar bot'), h('div', 'rnTitle', title), h('div', 'rnSub'));
  const sk = h('button', 'btn small cSkip', 'Skip ▸▸'); sk.id = 'rnSkip'; sk.addEventListener('click', (e) => { e.stopPropagation(); skipCine(); }); el.append(sk); (document.getElementById('ui') || document.body).append(el); requestAnimationFrame(() => el.classList.add('on')); return el; }
const LINES = {
  vision: [[0.9, 4.4, '', 'Uchiha… your eyes have seen too much loss.'], [4.6, 8.6, '', 'Three stones remember the first shinobi. Find them, and come to me.']],
  meet: [[4.6, 8.4, 'THE SAGE', 'Child of the Uchiha. Your eyes burn bright… and they are burning you.'], [8.6, 11.0, 'THE SAGE', 'Power born from grief always asks for more. Every Uchiha before you paid that price.'],
    [11.1, 13.4, 'THE SAGE', 'I will not take your pain away. I will give it a shape.'], [13.5, 16.8, 'THE SAGE', 'Kneel. Let me see your eyes.'], [17.0, 19.8, 'THE SAGE', 'Let the six paths open before you.'],
    [25.2, 27.6, 'THE SAGE', 'Carry balance, not hatred. Your Susanoo will answer you now.']],
};
const MUSIC = {
  vision: [[0, () => { S.pad([147, 220, 262], 5, 0.03); S.swell(3, 60, 160, 0.03); }], [4.5, () => S.pad([131, 196, 247], 5, 0.03)], [8.4, () => { S.chime(0.06); S.boom(0.25); }]],
  meet: [[0, () => { S.pad([220, 277, 330], 4.6, 0.032); S.chime(0.05); }], [4.4, () => S.pad([196, 247, 294], 4.4, 0.03)], [8.6, () => S.pad([175, 220, 262], 4.6, 0.03)], [13.2, () => { S.pad([165, 208, 247, 330], 4, 0.03); S.swell(4, 80, 260, 0.03); }],
    [17.2, () => { S.pad([196, 247, 294, 392], 3.6, 0.034); S.bell([784, 988, 1175], 0.05); }], [20.6, () => { S.boom(0.45); S.bell([523, 659, 784, 1047, 1319], 0.06); S.pad([262, 330, 392, 523], 4.6, 0.035); }],
    [25, () => S.pad([294, 370, 440, 587], 3.2, 0.032)], [27.8, () => S.swell(0.8, 200, 1600, 0.05)]],
};
function play(kind, opt = {}) { const pl = PL(), p = P_(); if (!pl || !p || R.cine || app.cineActive) return false; if (R.trial) trialEnd(false);
  const len = kind === 'vision' ? 10 : 30; const C = pl.pos.clone(); const sc = new game.scene.constructor(); const bg = new T.Color(kind === 'vision' ? 0xe9e6f6 : 0xf6f4ff); sc.background = bg;
  const fg = game.scene.fog; if (fg) sc.fog = fg.isFogExp2 ? new fg.constructor(bg.getHex(), 0.011) : new fg.constructor(bg.getHex(), 26, 150);
  for (const o of game.scene.children) if (o.isLight) { const c = o.clone(); if (o.isDirectionalLight) { c.position.copy(C).add(V3(6, 14, 8)); c.target.position.copy(C); sc.add(c.target); c.castShadow = false; } sc.add(c); }
  const floor = new T.Mesh(new T.CircleGeometry(150, 64), new T.MeshBasicMaterial({ map: tex().floor, transparent: true, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.position.set(C.x, C.y - 0.01, C.z); sc.add(floor);
  const rip = []; for (let i = 0; i < 4; i++) { const r = new T.Mesh(new T.RingGeometry(0.9, 1.0, 64), new T.MeshBasicMaterial({ color: 0xb9a8f0, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); r.rotation.x = -Math.PI / 2; r.position.set(C.x, C.y + 0.02, C.z); sc.add(r); rip.push(r); }
  const motes = []; for (let i = 0; i < 46; i++) { const s = glow(i % 3 ? 0xffffff : 0xd6c8ff, 0.25 + Math.random() * 0.5, 0.7); s.position.set(C.x + (Math.random() - 0.5) * 40, C.y + Math.random() * 9, C.z + (Math.random() - 0.5) * 40); s.userData.v = 0.2 + Math.random() * 0.5; sc.add(s); motes.push(s); }
  const isles = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.3, r = 38 + Math.random() * 30; const o = new T.Mesh(new T.IcosahedronGeometry(1.6 + Math.random() * 2.6, 0), D.toon('#f2f0fa')); o.position.set(C.x + Math.cos(a) * r, C.y + 4 + Math.random() * 14, C.z + Math.sin(a) * r); o.rotation.set(Math.random() * 3, Math.random() * 3, 0); sc.add(o); isles.push(o); }
  const yaw = pl.yaw; const f = V3(Math.sin(yaw), 0, Math.cos(yaw)), rt = V3(f.z, 0, -f.x); const P = (a, b, h) => C.clone().addScaledVector(f, a).addScaledVector(rt, b).setY(C.y + h);
  const sg = sageModel(); sc.add(sg.m.root); const eye = kind === 'meet' ? eyeRig() : null; if (eye) { eye.g.position.copy(C).add(V3(0, 80, 0)); eye.g.lookAt(C.clone().add(V3(0, 80, 0)).add(f.clone().multiplyScalar(-1))); sc.add(eye.g); }
  const mr = pl.model.root, mrParent = mr.parent; sc.add(mr); const rest = pl.model.parts && pl.model.parts.hips ? pl.model.parts.hips.position.y : 0;
  const el = cineDom(kind === 'vision' ? 'A DREAM OF WHITE' : 'THE SAGE’S GIFT'); const sub = el.querySelector('.rnSub'), ttl = el.querySelector('.rnTitle'), fade = el.querySelector('.rnFade'); if (kind === 'vision') ttl.classList.add('lt');
  const inp = app.input ? app.input.enabled : true; if (app.input) { app.input.enabled = false; if (app.input.releaseLock) try { app.input.releaseLock(); } catch (e) {} }
  const fov0 = game.camera.fov, render0 = game.render, eyes0 = p.eyesOn; const cam = game.camera; game.render = function () { this.renderer.render(sc, cam); };
  const c = R.cine = { kind, t: opt.at || 0, len, C, sc, sg, eye, P, f, rt, el, sub, ttl, fade, rip, motes, isles, mr, mrParent, rest, inp, fov0, render0, eyes0, fired: new Set(), granted: !!opt.replay, replay: !!opt.replay, swirl: [], world: false, done: opt.done };
  app.cineActive = true; app.cine = { update: (dt) => cineTick(dt), end: () => endCine(), get t() { return c.t; }, seek(s) { c.t = s; } }; document.body.classList.add('cineOn'); if (app.touchUi && app.touchUi.show) try { app.touchUi.show(false); } catch (e) {}
  cineTick(0); return true; }
function key(T0, list, t) { let i = 0; while (i + 1 < list.length && list[i + 1][0] <= t) i++; return list[i]; }
function cineTick(dt) { const c = R.cine; if (!c) return; const pl = PL(), p = P_(); if (!pl) return endCine(); c.t += dt; const t = c.t, cam = game.camera, sg = c.sg, P = c.P;
  for (const [at, fn] of MUSIC[c.kind]) if (t >= at && !c.fired.has(at)) { c.fired.add(at); if (t - at < 1.5) try { fn(); } catch (e) {} }
  const ln = LINES[c.kind].find(x => t >= x[0] && t < x[1]); const txt = ln ? (ln[2] ? `<em>${ln[2]}</em>` : '') + ln[3] : ''; if (c.sub._t !== txt) { c.sub._t = txt; if (txt) c.sub.innerHTML = txt; c.sub.classList.toggle('on', !!txt); }
  c.ttl.classList.toggle('on', c.kind === 'vision' ? t > 0.3 && t < 2.6 : t > 0.6 && t < 3.6);
  pl.invulnT = Math.max(pl.invulnT || 0, 0.5); c.mr.visible = true; for (const m of c.motes) { m.position.y += m.userData.v * dt; if (m.position.y > c.C.y + 10) m.position.y = c.C.y; } for (const o of c.isles) { o.rotation.y += dt * 0.05; o.position.y += Math.sin(t * 0.6 + o.position.x) * dt * 0.15; }
  c.rip.forEach((r, i) => { const k = ((t * 0.35 + i / c.rip.length) % 1); r.scale.setScalar(1 + k * 16); r.material.opacity = 0.35 * (1 - k); });
  sg.orbs.children.forEach((o, i) => { const a = (i / 9 - 0.5) * Math.PI * 1.15 + Math.sin(t * 0.7 + i) * 0.05; o.position.set(Math.sin(a) * 1.15, Math.cos(a) * 0.95 - 0.1 + Math.sin(t * 1.8 + i) * 0.05, -Math.abs(Math.cos(a)) * 0.2); });
  if (c.kind === 'vision') { const d = lerp(22, 15, ease(t / 9)); const sp = P(d, 0, 0.6 + Math.sin(t * 1.3) * 0.1); sg.m.root.position.copy(sp); sg.m.root.rotation.y = Math.atan2(c.C.x - sp.x, c.C.z - sp.z); sg.halo.material.opacity = 0.9; sg.halo.scale.setScalar(9);
    const k = ease(t / 10); cam.position.copy(P(lerp(-6, -3, k), lerp(2.5, 1.5, k), lerp(2.2, 1.9, k))); cam.lookAt(P(14, 0, 2.4)); cam.fov = 48;
    c.fade.style.opacity = t < 1 ? String(1 - t) : t > 8.8 ? String(Math.min(1, (t - 8.8) / 1.1)) : '0';
    pl.yaw = Math.atan2(sp.x - c.C.x, sp.z - c.C.z); c.mr.rotation.y = pl.yaw; }
  else {
    const sd = t < 13 ? lerp(15, 4.6, ease((t - 2) / 7)) : lerp(4.6, 1.15, ease((t - 13) / 2)); const bob = Math.sin(t * 1.4) * 0.07; const sp = P(sd, 0, (t < 13.5 ? 0.55 : lerp(0.55, 0.05, ease((t - 13.5) / 1.5))) + bob);
    sg.m.root.position.copy(sp); sg.m.root.rotation.y = Math.atan2(c.C.x - sp.x, c.C.z - sp.z); pl.yaw = Math.atan2(sp.x - c.C.x, sp.z - c.C.z); c.mr.rotation.y = pl.yaw;
    const fadeS = t > 25.5 ? 1 - ease((t - 25.5) / 2) : 1; sg.m.root.traverse(o => { if (o.material && !o.isSprite) { if (fadeS < 1) { if (!o.userData.rnF) { o.material = o.material.clone(); o.material.transparent = true; o.userData.rnF = 1; } o.material.opacity = fadeS; } } }); sg.halo.material.opacity = 0.55 * fadeS; sg.m.root.visible = fadeS > 0.02;
    const SP = sg.m.parts; if (SP && SP.armR) { const k = ease((t - 15.2) / 1.2) * (1 - ease((t - 20.5) / 1)); SP.armR.sh.rotation.x = lerp(0, -1.75, k); SP.armR.el.rotation.x = lerp(0, -0.2, k); }
    const kn = t < 13.6 ? 0 : t < 25 ? ease((t - 13.6) / 1.1) : 1 - ease((t - 25) / 1.0); if (kn > 0) poseKneel(pl.model, kn, c.rest);
    if (t >= 17.6 && t < 21 && !c.touch) { c.touch = glow(0xfff4d0, 0.5, 1); c.sc.add(c.touch); for (let i = 0; i < 26; i++) { const s = glow(i % 2 ? 0xd6c8ff : 0xfff0d0, 0.18 + Math.random() * 0.2, 0.9); s.userData.a = Math.random() * 6.28; s.userData.r = 1.4 + Math.random() * 1.2; s.userData.h = Math.random() * 1.6; c.sc.add(s); c.swirl.push(s); } }
    const head = pl.model.parts && pl.model.parts.head; const hp = head ? head.getWorldPosition(V3(0, 0, 0)) : c.C.clone().setY(c.C.y + 1.2);
    if (c.touch) { const k = (t - 17.6); c.touch.position.copy(hp).addScaledVector(c.f, 0.24).setY(hp.y + 0.1); c.touch.scale.setScalar(0.4 + Math.min(1, k) * 1.2 + Math.sin(t * 20) * 0.08); c.touch.material.opacity = t > 20.4 ? Math.max(0, 1 - (t - 20.4) * 2) : 1;
      c.swirl.forEach((s, i) => { const kk = Math.min(1, k / 2.6); s.userData.a += dt * (3 + kk * 6); const r = s.userData.r * (1 - kk * 0.9); s.position.set(hp.x + Math.cos(s.userData.a) * r, hp.y - 0.8 + s.userData.h * (1 - kk) + kk * 0.8, hp.z + Math.sin(s.userData.a) * r); s.material.opacity = t > 20.4 ? Math.max(0, 0.9 - (t - 20.4) * 2) : 0.9; }); }
    if (!c.granted && t >= 20.8) { c.granted = true; finish(); }
    if (t >= 20.6 && t < 21) p.eyesOn = true;
    // camera shots
    let sh;
    if (t < 4) { const k = ease(t / 4); cam.position.copy(P(lerp(-9, -7, k), lerp(6, 4, k), lerp(3.6, 2.6, k))); cam.lookAt(P(4, 0, 1.6)); cam.fov = 50; sh = 'wide'; }
    else if (t < 8.5) { const k = ease((t - 4) / 4.5); cam.position.copy(P(lerp(-2.6, -2.0, k), lerp(1.3, 1.0, k), lerp(1.95, 1.85, k))); cam.lookAt(sp.clone().setY(sp.y + 1.9)); cam.fov = 44; sh = 'sage'; }
    else if (t < 13) { const k = ease((t - 8.5) / 4.5); const hd = sp.clone().setY(sp.y + 2.05); cam.position.copy(hd.clone().addScaledVector(c.f, lerp(-2.3, -1.8, k)).addScaledVector(c.rt, 0.45).setY(hd.y - 0.05)); cam.lookAt(hd); cam.fov = 36; sh = 'close'; }
    else if (t < 17) { const k = ease((t - 13) / 4); cam.position.copy(P(0.6, lerp(5.2, 4.4, k), lerp(1.7, 1.4, k))); cam.lookAt(P(0.6, 0, 1.25)); cam.fov = 42; sh = 'two'; }
    else if (t < 20.5) { const k = ease((t - 17) / 3.5); cam.position.copy(hp.clone().addScaledVector(c.rt, lerp(1.5, 1.2, k)).addScaledVector(c.f, 0.35).setY(hp.y + 0.15)); cam.lookAt(hp.clone().addScaledVector(c.f, 0.25)); cam.fov = lerp(34, 30, k); sh = 'touch'; }
    else if (t < 25) { const e = c.eye; const k = ease((t - 20.5) / 4.5); const fw = V3(0, 0, 1).applyQuaternion(e.g.quaternion); cam.position.copy(e.g.position).addScaledVector(fw, lerp(5.6, 4.2, k)); cam.lookAt(e.g.position); cam.fov = 34; sh = 'eye';
      const m = ease((t - 21.2) / 1.2); e.iB.material.opacity = m; e.iA.material.opacity = 1 - m; e.gl.material.opacity = Math.max(0, 0.9 - Math.abs(t - 21.6) * 1.2); e.iB.rotation.z = t * 0.05;
      e.rip.forEach((r, i) => { const kk = ((t * 0.55 + i / 3) % 1); r.scale.setScalar(0.25 + kk * 1.6); r.material.opacity = m * 0.6 * (1 - kk); }); const bl = t < 20.8 ? 1 - ease((t - 20.5) / 0.3) : 0; e.up.position.y = -bl * 1.6; e.dn.position.y = bl * 1.4;
      c.ttl.textContent = 'RINNEGAN'; c.ttl.classList.add('lt'); c.ttl.classList.toggle('on', t > 22.6 && t < 24.8); }
    else { const k = ease((t - 25) / 3); cam.position.copy(P(lerp(-3.4, -4.4, k), lerp(2.2, 2.8, k), lerp(1.6, 1.9, k))); cam.lookAt(hp); cam.fov = 40; sh = 'after'; }
    c.shot = sh; c.fade.style.opacity = t < 0.8 ? String(1 - t / 0.8) : (t > 20.25 && t < 20.75) ? String(1 - Math.abs(t - 20.5) * 4) : t > 27.6 ? String(Math.min(1, (t - 27.6) / 0.4)) : '0';
    if (t >= 28 && !c.world) { c.world = true; leaveVoid(); shockwave(pl.pos.clone()); }
    if (c.world) { c.fade.style.opacity = String(Math.max(0, 1 - (t - 28) / 0.9)); game.cam && (game.cam.first = true); }
  }
  cam.updateProjectionMatrix();
  if (c.kind === 'vision' && t >= c.len - 0.05 && !c.world) { c.world = true; leaveVoid(); }
  if (t >= c.len) endCine(); }
function leaveVoid() { const c = R.cine; if (!c || c.left) return; c.left = 1; game.render = c.render0; if (c.mrParent) c.mrParent.add(c.mr); else game.scene.add(c.mr); game.camera.fov = c.fov0; game.camera.updateProjectionMatrix(); if (game.cam) game.cam.first = true; }
function skipCine() { const c = R.cine; if (!c) return; if (c.kind === 'meet') { if (!c.granted) { c.granted = true; finish(); } if (c.t < 27.9) { c.t = 27.9; } } else c.t = c.len - 0.1; }
function endCine() { const c = R.cine; if (!c) return; if (c.kind === 'meet' && !c.granted) { c.granted = true; finish(); } leaveVoid(); R.cine = null;
  if (c.el && c.el.parentNode) { c.el.classList.add('out'); setTimeout(() => c.el.remove(), 650); } document.body.classList.remove('cineOn'); if (app.touchUi && app.touchUi.show) try { app.touchUi.show(true); } catch (e) {}
  app.cineActive = false; app.cine = { update() {}, end() {} }; if (app.input) app.input.enabled = c.inp && !app.menuOpen; const pl = PL(); if (pl) pl.invulnT = 0.6;
  if (c.kind === 'vision' && !c.replay) { const p = P_(); if (L.progress(D.S, p, 'vision', 1, worldId())) { p.qt = p.qt && typeof p.qt === 'object' ? p.qt : {}; p.qt.k = 'rn'; toast('📜 Quest started: The Sage’s Gift', 'good'); syncProps(p); save(); } }
  if (c.kind === 'meet' && c.replay) { const p = P_(); if (p) p.eyesOn = c.eyes0; } if (c.done) try { c.done(); } catch (e) {} }
function finish() { const p = P_(); if (!p) return; const c = R.cine; if (c && c.replay) return; const w = worldId();
  if (L.eligible(D.S, p, w)) L.progress(D.S, p, 'gate', 1, w); const r = L.grant(D.S, p, D.JUTSU, D.DOJUTSU, { world: w, force: R.force }); R.force = 0;
  if (r === 'granted') { R.granted = (R.granted || 0) + 1; for (const j of D.DOJUTSU.rinnegan.grants || []) if (D.JUTSU[j]) { D.bus.emit('abilityUnlock', { id: j }); } D.bus.emit('eyeEvolve', { eye: 'rinnegan', stage: 1, name: 'The Sage’s Gift' }); D.bus.emit('stats');
    setTimeout(() => toast('👁 Rinnegan awakened · Almighty Push, Universal Pull, Absorb and Rinne Swap (Shift+9) · Perfect Susanoo unlocked', 'good'), 2600); }
  syncProps(p); save(); }
const save = () => { try { app.autosave && app.autosave(); } catch (e) {} };
// ---------------- tracker (qt.js asks every source; this registers ours) ----------------
export function rows(add, p, g) { if (!p || worldId() !== 'naruto') return; const st = L.step(p); if (!st || !L.eligible(D.S, p, worldId())) return; const q = L.sgOf(p);
  const pt = (x, z, y, label) => ({ x, z, y, label });
  let way = null, s = st.desc, n = null, N = null;
  if (st.id === 'vision') { s = 'A vision is calling you · stay out of combat for a moment'; }
  else if (st.id === 'tablets') { n = q.t.length; N = 3; s = 'Find the Sage’s tablets (violet light)'; way = (pl) => { let b = null, bd = 1e9; for (const t of R.tabs) { if (q.t.includes(t.t.id)) continue; const d = Math.hypot(t.x - pl.pos.x, t.z - pl.pos.z); if (d < bd) { bd = d; b = t; } } return b ? pt(b.x, b.z, 3.2, b.t.title) : null; }; }
  else if (st.id === 'trial') { const [x, z] = spotAt(L.TRIAL.spot, L.TRIAL.dx, L.TRIAL.dz); s = R.trial ? 'Defeat your shadow · dodge the storm' : 'Go to the Leaf Training Fields'; way = () => R.trial && !R.trial.e.dead ? pt(R.trial.e.pos.x, R.trial.e.pos.z, 3, 'Your Shadow') : pt(x, z, 3, 'Trial of the Shadow'); }
  else if (st.id === 'gate') { s = 'Step into the pillar of light (Bloodline Hall)'; way = () => R.gate ? pt(R.gate.x, R.gate.z, 3, 'The Sage’s pillar') : null; }
  add('rn', '👁', 'The Sage’s Gift · ' + st.name, s, n, N, way, st.id); }
// ---------------- owner / God Mode test buttons ----------------
function adminChips() { const host = document.querySelector('.adChips'); if (!host || document.getElementById('rnAd')) return; const p = P_(); if (!(isOwner() || (p && p.godmode))) return;
  const box = document.createElement('div'); box.id = 'rnAd'; box.className = 'adChips'; const b = (txt, fn) => { const x = document.createElement('button'); x.className = 'btn small'; x.textContent = txt; x.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); box.append(x); };
  b('👁 Sage’s Gift: grant Rinnegan', () => { const p2 = P_(); if (!p2) return; R.force = 1; const before = L.hasRinnegan(D.S, p2); finish(); toast(before ? 'Already has the Rinnegan' : '👁 Rinnegan granted (Sage’s Gift)', 'good'); });
  b('👁 Sage’s Gift: reset quest', () => { const p2 = P_(); if (!p2) return; L.reset(p2); syncProps(p2); save(); toast('Sage’s Gift reset (the Rinnegan itself is kept)', 'good'); });
  b('👁 Play the Sage cinematic', () => { if (app.closeAll) try { app.closeAll(); } catch (e) {} setTimeout(() => play('meet', { replay: true }), 250); });
  host.after(box); }
// ---------------- per frame ----------------
export function tick(g, dt, inp) { game = g; const p = P_(), pl = PL(); if (!p || !pl) return; R.t += dt;
  if (!R.qtx) { R.qtx = 1; const s = globalThis.SL; if (s) (s.qtx = s.qtx || []).push((add, p2, g2) => rows(add, p2, g2)); }
  if (!R.keyed && app.settings && app.settings.keys) { R.keyed = 1; const k = app.settings.keys; if (!('rnswap' in k)) k.rnswap = Object.values(k).includes('Shift+Digit9') ? '' : 'Shift+Digit9'; }
  R.adT -= dt; if (R.adT <= 0) { R.adT = 1; adminChips(); }
  fxTick(dt); if (R.cardT > 0) { R.cardT -= dt; if (R.cardT <= 0 && R.card) R.card.style.display = 'none'; }
  const w = worldId(); if (w !== 'naruto') { if (R.built) unbuild(); if (R.trial) trialEnd(false); swapBtn(false, 0); return; }
  // Rinnegan: Rinne Swap
  const own = L.hasRinnegan(D.S, p), on = own && D.S.eyesOn(p); swapBtn(on && !!app.isTouch && !app.cineActive, R.cd - now());
  if (((inp && inp.pressed && inp.pressed.rnswap) || R.want) && !app.cineActive) { R.want = 0; if (inp && inp.pressed) inp.pressed.rnswap = false; if (!own) {} else if (!on) toast('Turn your eyes on (O) to use Rinne Swap', 'warn'); else swap(p, pl); }
  if (R.cine) return;
  const el = L.eligible(D.S, p, w), q = p.sg, paused = L.canWalk(D.S, p, w) && !!(q && q.cancelled);
  if (!el && !paused && !(q && q.done)) { if (R.built) unbuild(); reliveBtn(false); restartGateBtn(false); return; } if (!R.built) build(p);
  const st = L.step(p); for (const t of R.tabs) { t.m.userData.halo.scale.setScalar(3 + Math.sin(R.t * 2 + t.x) * 0.3); t.m.userData.beam.material.opacity = 0.22 + Math.sin(R.t * 2.4) * 0.08; }
  if (R.gate) { const gu = R.gate.m.userData; gu.ring.rotation.z += dt * 0.6; gu.a.material.opacity = 0.3 + Math.sin(R.t * 2) * 0.06; }
  if (paused) { reliveBtn(false); if (R.trial) trialEnd(false); const d = R.gate ? Math.hypot(pl.pos.x - R.gate.x, pl.pos.z - R.gate.z) : 99; restartGateBtn(d < 3.5 && !app.menuOpen); return; } restartGateBtn(false);
  if (q && q.done) { const d = R.gate ? Math.hypot(pl.pos.x - R.gate.x, pl.pos.z - R.gate.z) : 99; reliveBtn(d < 3.2 && !app.menuOpen); return; } reliveBtn(false);
  if (!st) { finish(); return; }
  const busy = app.menuOpen || app.cineActive || (g.sus && g.sus.on && g.sus.on()) || g.enemies.some(e => !e.dead && e.aggro && Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z) < 26);
  if (st.id === 'vision') { R.calm = busy ? 0 : R.calm + dt; if (R.calm > 4) { R.calm = 0; play('vision'); } return; }
  if (st.id === 'tablets') { for (const t of R.tabs) { if (q.t.includes(t.t.id)) continue; if (Math.hypot(pl.pos.x - t.x, pl.pos.z - t.z) < 3.4) { const r = L.readTablet(D.S, p, t.t.id, w); if (!r) continue; S.chime(0.07); try { g.fx.emit(V3(t.x, t.m.position.y + 1.4, t.z), { n: 24, color: 0xb59cff, speed: 2, up: 2.5, life: 1, size: 0.6 }); } catch (e) {}
      card(t.t.title, t.t.text, r === 'tablets' ? `Tablet ${q.t.length} of 3` : 'All three tablets read · go to the Leaf Training Fields', 9); syncProps(p); save(); } } return; }
  if (st.id === 'trial') { if (R.trial) trialTick(p, pl, dt); else { const [x, z] = spotAt(L.TRIAL.spot, L.TRIAL.dx, L.TRIAL.dz); if (Math.hypot(pl.pos.x - x, pl.pos.z - z) < L.TRIAL.r - 2) trialStart(p, pl, x, z); } return; }
  if (st.id === 'gate' && R.gate && Math.hypot(pl.pos.x - R.gate.x, pl.pos.z - R.gate.z) < 2.6 && !busy) play('meet'); }
function reliveBtn(show) { if (!show) { if (R.relive) R.relive.style.display = 'none'; return; } if (!R.relive) { const b = document.createElement('button'); b.id = 'rnRelive'; b.className = 'btn'; b.textContent = '▶ Relive the Sage’s Gift'; b.addEventListener('click', (e) => { e.stopPropagation(); b.style.display = 'none'; play('meet', { replay: true }); }); document.body.append(b); R.relive = b; } R.relive.style.display = 'block'; }
function restartGateBtn(show) { if (!show) { if (R.restartBtn) R.restartBtn.style.display = 'none'; return; } if (!R.restartBtn) { const b = document.createElement('button'); b.id = 'rnRestart'; b.className = 'btn primary'; b.textContent = '▶ Restart The Sage’s Gift'; b.addEventListener('click', (e) => { e.stopPropagation(); b.style.display = 'none'; restartQuest(); }); document.body.append(b); R.restartBtn = b; } R.restartBtn.style.display = 'block'; }
function cancelQuest() { const p = P_(); if (!p || !L.cancel(D.S, p, worldId())) return false;
  if (R.trial) trialEnd(false); R.calm = 0; syncProps(p); save(); toast('✖ The Sage’s Gift cancelled (restart in Bloodline → Clan or at the Bloodline Hall stone)'); return true; }
function restartQuest() { const p = P_(); if (!p || !L.restart(D.S, p, worldId())) return false;
  R.calm = 0; if (!R.built) build(p); syncProps(p); save(); toast('👁 The Sage’s Gift restarted · stay out of combat to receive the vision', 'good'); return true; }
export function init(d) { D = d; game = d.game; app = globalThis.SL; T = d.T3;
  if (!R.qtx && app) { R.qtx = 1; (app.qtx = app.qtx || []).push((add, p2, g2) => rows(add, p2, g2)); }
  if (!game.__rnU) { const u = game.update; game.__rnU = u; game.update = function (dt, inp) { u.call(this, dt, inp); try { tick(this, dt, inp); } catch (e) { if (!R.err) { R.err = 1; console.warn('rn', e); } } }; } if (!document.getElementById('rnCss')) { const s = document.createElement('style'); s.id = 'rnCss'; s.textContent = css; document.head.append(s); }
  if (app) app.__rn = { R, L, play, skip: skipCine, swap: () => swap(P_(), PL()), swapTarget, finish, rows, cancel: cancelQuest, restart: restartQuest, trialStart: () => { const [x, z] = spotAt(L.TRIAL.spot, L.TRIAL.dx, L.TRIAL.dz); trialStart(P_(), PL(), x, z); }, world: worldId, tabs: () => R.tabs.map(t => ({ id: t.t.id, x: t.x, z: t.z })), gate: () => R.gate && { x: R.gate.x, z: R.gate.z }, trialAt: () => spotAt(L.TRIAL.spot, L.TRIAL.dx, L.TRIAL.dz), force: () => { R.force = 1; } }; }

// v1.120.10 JUICE: one shared VFX + SFX layer for every move (lazy chunk site/jx.js, loaded at game start by game/jxHost.js).
// Hooks: bus 'jutsu' (cast flash + whoosh), combat.applyHit (impact sparks / hit-stop / shake / hit sound by element),
// combat.updateProjectiles (projectile trails), game.update (swing arcs, dash trails, pooled meshes), mp.js (other players' casts + hits).
// Everything is pooled at init: no meshes or materials are created per frame. Counts read window.SL.perfLevel (low / medium / high).
let T, G, JU, elOf, S, bus;
// v1.120.9 perf (src/game/perf.js) exposes SL.perf.level and already thins fx.emit by tier (fx.scale), so these stack: Low ≈ 0.25 of High.
const QM = { low: 0.5, medium: 0.8, high: 1 };
const lvl = () => { const s = window.SL; return (s && (s.perfLevel || (s.perf && s.perf.level))) || 'high'; };
const qm = () => QM[lvl()] ?? 1;
const rp = () => 1 + (Math.random() * 2 - 1) * 0.08; // ±8% pitch
const now = () => performance.now();
// element flavours: colour, colour2 for sparks
const FL = {
  fire: [0xff7a2a, 0xffd040], water: [0x3fa4ff, 0xd8f4ff], wind: [0x8ff0d0, 0xffffff], earth: [0xb08a50, 0x6a5030], lightning: [0xf0f070, 0x9fd8ff],
  yin: [0x6a4aa8, 0x20102a], void: [0x9b30ff, 0x2a0a4a], light: [0xffe28a, 0xffffff], blood: [0xff1030, 0x5a0010], beast: [0xff5a10, 0xffc040],
  bone: [0xf2ecd8, 0xc9c0a0], steel: [0xe8e8f0, 0xffd080], chakra: [0x5ab8ff, 0xffffff], melee: [0xffffff, 0xffb040],
};
const RX = [[/flame|fire|blaze|ember|burn|inferno|phoenix|lava|ash/i, 'fire'], [/water|tide|wave|mist|ice|frost|rain of|aqua/i, 'water'], [/lightning|thunder|storm|volt|spark|raijin|chidori|static/i, 'lightning'],
  [/wind|gale|typhoon|air|cyclone|tempest/i, 'wind'], [/stone|earth|rock|wood|root|iron|quake|tectonic|mountain|magnet/i, 'earth'], [/shadow|dark|night|crow/i, 'yin'],
  [/space|dimension|void|gravity|rift|absorption|blue|purple|erasure|collapse|infinite/i, 'void'], [/light|celestial|holy|yang|creation|ascension|dust|judg/i, 'light'],
  [/rin|blood|crimson|red|anos/i, 'blood'], [/beast|tail/i, 'beast'], [/bone/i, 'bone'], [/toji|taijutsu|body|blade|sword|spear|strike|fist|palm/i, 'steel']];
const fcache = {};
export function flavorOf(id) {
  if (fcache[id]) return fcache[id]; const j = JU[id] || {}; let f = elOf(id);
  if (!f) { const s = (j.nature || '') + ' ' + (j.name || '') + ' ' + id; for (const [r, k] of RX) if (r.test(s)) { f = k; break; } }
  if (!f) f = 'chakra'; return (fcache[id] = f);
}
const colOf = (id, f) => { const j = JU[id]; if (j && j.color) { try { return new T.Color(j.color).getHex(); } catch (e) {} } return FL[f][0]; };

// ---------- pools ----------
let root, ringGeo, arcGeo, arcGeoH, boxGeo, rings = [], flashes = [], arcs = [], bolts = [], rocks = [], tex;
const V = () => new T.Vector3();
const fwd = (o, out) => out.set(Math.sin(o.yaw || 0), 0, Math.cos(o.yaw || 0)); // works for the local player and remote players alike
let v1, v2, v3, qCam;
function mkMat(c) { return new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }); }
function build() {
  root = new T.Group(); root.name = 'juice';
  ringGeo = new T.RingGeometry(0.72, 1, 36); arcGeo = new T.RingGeometry(1.1, 2.0, 22, 1, -1.25, 2.5); arcGeoH = new T.RingGeometry(1.2, 2.8, 26, 1, -1.5, 3.0); boxGeo = new T.BoxGeometry(0.22, 0.22, 0.22);
  for (let i = 0; i < 18; i++) { const m = new T.Mesh(ringGeo, mkMat(0xffffff)); m.visible = false; m.frustumCulled = false; root.add(m); rings.push({ m, t: 0, life: 0, r0: 1, r1: 3, op: 0.8, bill: false }); }
  for (let i = 0; i < 12; i++) { const m = new T.Sprite(new T.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); m.visible = false; root.add(m); flashes.push({ m, t: 0, life: 0, s0: 1, s1: 2, follow: null, oy: 0 }); }
  for (let i = 0; i < 8; i++) { const m = new T.Mesh(arcGeo, mkMat(0xffffff)); m.visible = false; m.frustumCulled = false; m.rotation.order = 'YXZ'; root.add(m); arcs.push({ m, t: 0, life: 0, op: 0.8, pl: null, spin: 0, a0: 0 }); }
  for (let i = 0; i < 6; i++) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(40 * 3), 3)); const m = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xf0f8ff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); m.visible = false; m.frustumCulled = false; root.add(m); bolts.push({ m, t: 0, life: 0 }); }
  const rm = new T.MeshLambertMaterial({ color: 0x8a6a40 }); for (let i = 0; i < 16; i++) { const m = new T.Mesh(boxGeo, rm); m.visible = false; root.add(m); rocks.push({ m, t: 0, life: 0, vx: 0, vy: 0, vz: 0, s: 1 }); }
}
let ri = 0, fi = 0, ai = 0, bi = 0, ki = 0;
function ring(x, y, z, col, r0, r1, life, op = 0.8, bill = false) { const o = rings[ri = (ri + 1) % rings.length]; o.m.position.set(x, y, z); o.m.material.color.setHex(col); o.t = 0; o.life = life; o.r0 = r0; o.r1 = r1; o.op = op; o.bill = bill; if (!bill) o.m.rotation.set(-Math.PI / 2, 0, 0); o.m.scale.setScalar(r0); o.m.visible = true; o.m.material.opacity = op; }
function flash(x, y, z, col, s0, s1, life, follow = null, oy = 0) { const o = flashes[fi = (fi + 1) % flashes.length]; o.m.position.set(x, y, z); o.m.material.color.setHex(col); o.t = 0; o.life = life; o.s0 = s0; o.s1 = s1; o.follow = follow; o.oy = oy; o.m.scale.setScalar(s0); o.m.visible = true; o.m.material.opacity = 1; }
function arc(pl, col, heavy, side) { const o = arcs[ai = (ai + 1) % arcs.length]; o.m.geometry = heavy ? arcGeoH : arcGeo; o.m.material.color.setHex(col); o.t = 0; o.life = heavy ? 0.26 : 0.18; o.op = heavy ? 0.9 : 0.75; o.pl = pl; o.spin = side; o.a0 = pl.yaw; o.heavy = heavy; o.m.visible = true; placeArc(o, 0); }
function placeArc(o, k) { const pl = o.pl; o.m.position.set(pl.pos.x, pl.pos.y + (o.heavy ? 0.9 : 1.15), pl.pos.z); o.m.rotation.set(-Math.PI / 2 + o.spin * 0.35, o.a0 + Math.PI / 2 + o.spin * (k - 0.5) * 1.2, 0); o.m.material.opacity = o.op * (1 - k) * (1 - k * 0.3); }
function bolt(x, y, z, len, life = 0.14) { // branching lightning: a jagged main line plus 3 short branches, regenerated in place
  const o = bolts[bi = (bi + 1) % bolts.length]; const a = o.m.geometry.attributes.position.array; let n = 0;
  const seg = (x0, y0, z0, x1, y1, z1) => { if (n > 117) return; a[n++] = x0; a[n++] = y0; a[n++] = z0; a[n++] = x1; a[n++] = y1; a[n++] = z1; };
  let px = x, py = y, pz = z; const dx = (Math.random() - 0.5) * 2, dy = Math.random() * 0.6 + 0.2, dz = (Math.random() - 0.5) * 2; const dl = Math.hypot(dx, dy, dz) || 1;
  for (let i = 0; i < 7; i++) { const s = len / 7; const nx = px + dx / dl * s + (Math.random() - 0.5) * s * 0.9, ny = py + dy / dl * s + (Math.random() - 0.5) * s * 0.9, nz = pz + dz / dl * s + (Math.random() - 0.5) * s * 0.9; seg(px, py, pz, nx, ny, nz);
    if (i % 2 === 1) { let bx = nx, by = ny, bz = nz; for (let k = 0; k < 2; k++) { const ex = bx + (Math.random() - 0.5) * s, ey = by + (Math.random() - 0.6) * s, ez = bz + (Math.random() - 0.5) * s; seg(bx, by, bz, ex, ey, ez); bx = ex; by = ey; bz = ez; } }
    px = nx; py = ny; pz = nz; }
  while (n < 120) a[n++] = x; o.m.geometry.attributes.position.needsUpdate = true; o.t = 0; o.life = life; o.m.visible = true; o.m.material.opacity = 1;
}
function rock(x, y, z, sp) { const o = rocks[ki = (ki + 1) % rocks.length]; o.m.position.set(x, y, z); const a = Math.random() * 6.283; o.vx = Math.cos(a) * sp * (0.4 + Math.random()); o.vz = Math.sin(a) * sp * (0.4 + Math.random()); o.vy = 4 + Math.random() * 4; o.t = 0; o.life = 0.9; o.s = 0.6 + Math.random() * 1.1; o.m.scale.setScalar(o.s); o.m.visible = true; }

// ---------- sounds (WebAudio, through the game's sfx bus) ----------
let lastSnd = 0, lastCastSnd = 0;
const SND = {
  fire(v) { const p = rp(); S.noise(0.32, 700 * p, 120, 0.8, 0.32 * v, 'lowpass'); S.tone('sine', 120 * p, 50, 0.28, 0.22 * v); },        // whoomp
  water(v) { const p = rp(); S.noise(0.28, 2400 * p, 500, 1.2, 0.26 * v); S.tone('sine', 520 * p, 180, 0.12, 0.08 * v, 0.02); S.noise(0.16, 5000 * p, 2200, 3, 0.1 * v, 'bandpass', 0.06); }, // splash
  lightning(v) { const p = rp(); for (let i = 0; i < 4; i++) S.noise(0.04, 6500 * p, 2500, 4, 0.18 * v, 'highpass', i * 0.035); S.tone('square', 1800 * p, 300, 0.09, 0.06 * v); }, // crackle
  wind(v) { const p = rp(); S.noise(0.3, 600 * p, 3000, 3, 0.22 * v); S.noise(0.22, 2600 * p, 900, 5, 0.12 * v, 'bandpass', 0.08); }, // swish
  earth(v) { const p = rp(); S.noise(0.3, 380 * p, 60, 0.7, 0.4 * v, 'lowpass'); S.tone('sine', 85 * p, 38, 0.3, 0.32 * v); S.noise(0.12, 1800 * p, 600, 1, 0.1 * v, 'bandpass', 0.05); }, // thud + grit
  yin(v) { const p = rp(); S.tone('sine', 160 * p, 60, 0.3, 0.2 * v); S.noise(0.25, 900 * p, 200, 2, 0.14 * v, 'lowpass'); },
  void(v) { const p = rp(); S.tone('sine', 300 * p, 60, 0.32, 0.18 * v); S.tone('triangle', 900 * p, 1400, 0.12, 0.05 * v); S.noise(0.25, 300, 2400 * p, 2, 0.14 * v); },
  light(v) { const p = rp(); S.tone('triangle', 1320 * p, 1760, 0.16, 0.08 * v); S.tone('sine', 660 * p, 440, 0.2, 0.12 * v); S.noise(0.15, 7000 * p, 3000, 2, 0.08 * v, 'highpass'); },
  blood(v) { const p = rp(); S.noise(0.18, 1800 * p, 300, 1.5, 0.28 * v); S.tone('sawtooth', 200 * p, 70, 0.16, 0.1 * v); },
  beast(v) { const p = rp(); S.tone('sawtooth', 90 * p, 45, 0.3, 0.14 * v); S.noise(0.3, 900 * p, 120, 0.8, 0.3 * v, 'lowpass'); },
  bone(v) { const p = rp(); S.tone('square', 700 * p, 250, 0.08, 0.1 * v); S.noise(0.12, 2600 * p, 800, 2, 0.2 * v); },
  steel(v) { const p = rp(); S.tone('triangle', 2400 * p, 1900, 0.12, 0.08 * v); S.noise(0.1, 3500 * p, 1200, 2, 0.22 * v); S.tone('sine', 140 * p, 70, 0.1, 0.16 * v); },
  chakra(v) { const p = rp(); S.tone('sine', 420 * p, 180, 0.18, 0.14 * v); S.noise(0.18, 2000 * p, 500, 1.2, 0.18 * v); },
  melee(v) { const p = rp(); S.tone('sine', 150 * p, 55, 0.12, 0.26 * v); S.noise(0.07, 1600 * p, 500, 1, 0.22 * v); }, // body thump layered on the base hit
};
function castSnd(f, v) { const p = rp(); S.noise(0.22, 500 * p, 2600, 1.4, 0.13 * v); // cast whoosh, plus a short element note on top
  if (f === 'fire') S.noise(0.2, 1200 * p, 300, 0.8, 0.12 * v, 'lowpass', 0.05); else if (f === 'lightning') S.noise(0.05, 7000 * p, 3000, 4, 0.1 * v, 'highpass', 0.06); else if (f === 'water') S.tone('sine', 400 * p, 700, 0.14, 0.06 * v, 0.04);
  else if (f === 'earth') S.tone('sine', 110 * p, 70, 0.15, 0.14 * v, 0.03); else if (f === 'wind') S.noise(0.2, 2400 * p, 900, 6, 0.08 * v, 'bandpass', 0.05); else S.tone('triangle', 660 * p, 990, 0.1, 0.05 * v, 0.04); }
const vol = (x, z) => { const pl = G.player; if (!pl) return 1; const d = Math.hypot(x - pl.pos.x, z - pl.pos.z); return d > 50 ? 0 : 1 - d / 60; };

// ---------- cast ----------
function castAt(pl, id, remote) {
  const f = flavorOf(id), j = JU[id] || {}; const col = colOf(id, f), c2 = FL[f][1], q = qm(); if (!remote) pl._jx = { f, col, t: now(), id };
  const fw = fwd(pl, v1); const hx = pl.pos.x + fw.x * 0.55, hy = pl.pos.y + 1.2, hz = pl.pos.z + fw.z * 0.55;
  flash(hx, hy, hz, col, 0.4, 2.2, 0.28, pl, 1.2); flash(hx, hy, hz, 0xffffff, 0.2, 1.0, 0.16, pl, 1.2);
  ring(pl.pos.x, pl.pos.y + 0.08, pl.pos.z, col, 0.5, j.ult ? 4.2 : 2.6, 0.42, 0.75);
  if (q >= 0.6) ring(pl.pos.x, pl.pos.y + 0.12, pl.pos.z, c2, 0.3, 1.7, 0.3, 0.5);
  G.fx.emit(v2.set(hx, hy, hz), { n: Math.round(14 * q), color: col, color2: c2, speed: 3, up: 1.4, life: 0.4, size: 0.32, gravity: f === 'fire' ? -4 : 0 });
  if (f === 'lightning' && q >= 0.6) bolt(hx, hy - 0.2, hz, 1.6, 0.1);
  if (f === 'wind' && q >= 0.6) swirl(pl.pos.x, pl.pos.y + 0.4, pl.pos.z, col, 1.3, 8);
  if (f === 'earth' && q >= 0.6) for (let i = 0; i < 3; i++) rock(pl.pos.x, pl.pos.y + 0.1, pl.pos.z, 2);
  const v = remote ? vol(pl.pos.x, pl.pos.z) * 0.6 : 1; const t = now(); if (v > 0.05 && t - lastCastSnd > 60) { lastCastSnd = t; castSnd(f, v); }
}
function swirl(x, y, z, col, r, n) { const t = now() / 300; for (let i = 0; i < n; i++) { const a = t + i / n * 6.283; v2.set(x + Math.cos(a) * r, y + (i / n) * 1.6, z + Math.sin(a) * r); v3.set(-Math.sin(a), 0.35, Math.cos(a)); G.fx.emit(v2, { n: 1, color: col, color2: 0xffffff, speed: 4, life: 0.45, size: 0.4, dir: v3, drag: 2 }); } }

// ---------- hit ----------
let frameHits = 0;
function hitFx(at, f, col, dmg, big, q, crit) {
  const c2 = FL[f][1]; const n = Math.round((big ? 22 : 12) * q) + 2;
  G.fx.emit(at, { n, color: col, color2: crit ? 0xffe040 : c2, speed: big ? 8 : 5, life: 0.35, size: big ? 0.42 : 0.32, drag: 3 });
  flash(at.x, at.y, at.z, col, 0.5, big ? 3.2 : 2, big ? 0.2 : 0.14); flash(at.x, at.y, at.z, 0xffffff, 0.3, big ? 1.6 : 1, 0.1);
  if (big || q >= 1) ring(at.x, at.y, at.z, col, 0.3, big ? 2.6 : 1.5, big ? 0.26 : 0.18, 0.8, true);
  switch (f) {
    case 'fire': G.fx.emit(at, { n: Math.round(10 * q) + 1, color: 0xffd040, color2: 0xff3a10, speed: 3, up: 2, life: 0.8, size: 0.22, gravity: -3, drag: 1 }); break; // embers
    case 'water': G.fx.emit(at, { n: Math.round(14 * q) + 2, color: 0xd8f4ff, color2: 0x3fa4ff, speed: 5, up: 2.2, life: 0.55, size: 0.3, gravity: 14, drag: 0.5 }); if (q >= 0.6) ring(at.x, at.y - 1.1, at.z, 0x9fd8ff, 0.4, 2.2, 0.35, 0.6); break; // splash
    case 'lightning': if (q >= 0.6) { bolt(at.x, at.y, at.z, big ? 2.6 : 1.6); if (big) bolt(at.x, at.y, at.z, 2); } else bolt(at.x, at.y, at.z, 1.2); G.fx.emit(at, { n: Math.round(10 * q) + 1, color: 0xffffff, color2: 0xf0f070, speed: 11, life: 0.18, size: 0.18, drag: 4 }); break; // crackle + branching sparks
    case 'wind': swirl(at.x, at.y - 0.6, at.z, col, 0.9, Math.round(10 * q) + 2); break;
    case 'earth': if (q >= 0.6) for (let i = 0; i < (big ? 5 : 3); i++) rock(at.x, at.y - 0.6, at.z, 3); G.fx.emit(at, { n: Math.round(10 * q) + 1, color: 0xc9b48a, speed: 2, up: 0.6, life: 0.6, size: 0.7, sizeEnd: 1.3, drag: 3 }); break; // debris + dust
    case 'yin': case 'void': G.fx.emit(at, { n: Math.round(12 * q) + 1, color: c2, color2: col, speed: 1.5, up: 1, life: 0.7, size: 0.6, sizeEnd: 0.1, gravity: -1.5 }); break;
    case 'light': G.fx.emit(at, { n: Math.round(12 * q) + 1, color: 0xffffff, color2: col, speed: 2, up: 3, life: 0.6, size: 0.25, gravity: -5 }); break;
    case 'blood': G.fx.emit(at, { n: Math.round(10 * q) + 1, color: col, color2: c2, speed: 6, up: 1.5, life: 0.45, size: 0.22, gravity: 10 }); break;
    case 'beast': G.fx.emit(at, { n: Math.round(14 * q) + 1, color: 0xffc040, color2: col, speed: 5, up: 1.5, life: 0.6, size: 0.45, gravity: -4 }); break;
    case 'bone': case 'steel': G.fx.emit(at, { n: Math.round(8 * q) + 1, color: 0xffffff, color2: 0xffd080, speed: 10, life: 0.2, size: 0.16, gravity: 6, drag: 2 }); break;
    case 'melee': G.fx.emit(at, { n: Math.round(6 * q) + 1, color: 0xffffff, color2: 0xffc060, speed: 9, life: 0.16, size: 0.16, drag: 3 }); break;
  }
}
function onHit(target, hit, dmg, at) {
  if (++frameHits > 4) return; const pl = G.player; const from = hit.from; const q = qm();
  let f = 'melee', col = FL.melee[0]; const jx = from && from._jx;
  if (hit.kind !== 'melee' && jx && now() - jx.t < 4000) { f = jx.f; col = jx.col; } else if (hit.kind !== 'melee') { f = hit.el && FL[hit.el] ? hit.el : 'chakra'; col = FL[f][0]; }
  if (target === pl) { G.fx.emit(at, { n: Math.round(8 * q) + 1, color: 0xff4a4a, color2: 0xffffff, speed: 5, life: 0.25, size: 0.3 }); flash(at.x, at.y, at.z, 0xff3030, 0.4, 1.6, 0.12); return; }
  const big = dmg >= 40 || hit.crit || hit.heavy || (hit.launch || 0) >= 5;
  hitFx(at, f, col, dmg, big, q, hit.crit);
  if (from === pl) {
    if (big) G.hitstop = Math.max(G.hitstop, dmg >= 120 ? 0.06 : 0.045); // 40–60 ms hit-stop on big hits
    if (lvl() !== 'low') G.shake(Math.min(0.45, 0.05 + dmg / 280));
  }
  const t = now(); if (t - lastSnd > 45) { lastSnd = t; (SND[f] || SND.chakra)(Math.min(1, 0.55 + dmg / 120) * (from === pl ? 1 : 0.6)); }
}

// ---------- trails ----------
function trail(pr, dt) {
  const q = qm(); if (pr._jf === undefined) { const jx = pr.from && pr.from._jx; const fresh = jx && now() - jx.t < 2500;
    let c = null; try { const m = pr.mesh && (pr.mesh.material ? pr.mesh : pr.mesh.children && pr.mesh.children[0]); if (m && m.material && m.material.color) c = m.material.color.getHex(); } catch (e) {}
    pr._jf = fresh ? jx.f : (pr.team === 'player' ? 'chakra' : 'blood'); pr._jc = fresh ? jx.col : (c ?? FL[pr._jf][0]); if (pr._jc < 0x202020) pr._jc = FL[pr._jf][0]; pr._jd = 0; }
  const sp = Math.hypot(pr.vel.x, pr.vel.y, pr.vel.z); pr._jd += sp * dt; const step = 0.7 / q; let k = 0;
  while (pr._jd > step && k++ < 4) { pr._jd -= step; const f = pr._jf;
    G.fx.emit(pr.pos, { n: 1, color: pr._jc, color2: 0xffffff, speed: 0.4, life: 0.28, size: 0.55, sizeEnd: 0.05, drag: 2 }); // streak
    if (f === 'fire') G.fx.emit(pr.pos, { n: 1, color: 0xffd040, color2: 0xff3a10, speed: 1.5, up: 2, life: 0.6, size: 0.2, gravity: -3 });
    else if (f === 'water') G.fx.emit(pr.pos, { n: 1, color: 0xd8f4ff, speed: 1.5, life: 0.4, size: 0.2, gravity: 10 });
    else if (f === 'lightning' && Math.random() < 0.25 * q) bolt(pr.pos.x, pr.pos.y, pr.pos.z, 1, 0.07);
    else if (f === 'earth') G.fx.emit(pr.pos, { n: 1, color: 0xc9b48a, speed: 0.6, life: 0.5, size: 0.5, sizeEnd: 0.9, drag: 3 });
    else if (f === 'wind') { const a = now() / 60; v3.set(Math.cos(a), 0.2, Math.sin(a)); G.fx.emit(pr.pos, { n: 1, color: 0xffffff, color2: pr._jc, speed: 3, life: 0.3, size: 0.25, dir: v3 }); }
  }
}

// ---------- per frame: swings, dashes, pooled meshes ----------
let lastState = '', dashD = 0;
function update(dt) {
  frameHits = 0; if (!G.scene) return; if (root.parent !== G.scene) G.scene.add(root);
  const pl = G.player, q = qm();
  if (pl) {
    const s = pl.state; if (s !== lastState) { // melee swing arcs: light1 / light2 alternate sides, light3 + heavy are wide and bright
      if (s === 'light1' || s === 'light2' || s === 'light3') { arc(pl, s === 'light3' ? 0xffe6b0 : 0xffffff, s === 'light3', s === 'light2' ? -1 : 1); S.noise(0.12, 3800 * rp(), 1200, 2, 0.06); } // + airy whoosh layer, varied pitch
      else if (s === 'heavy') pl._jh = 0.3; lastState = s; }
    if (pl._jh > 0) { pl._jh -= dt; if (pl._jh <= 0) { arc(pl, 0xffd080, true, 1); ring(pl.pos.x, pl.pos.y + 0.08, pl.pos.z, 0xffd080, 0.6, 3.4, 0.35, 0.7); if (q >= 0.6) for (let i = 0; i < 4; i++) rock(pl.pos.x, pl.pos.y + 0.1, pl.pos.z, 2.5); S.noise(0.14, 900 * rp(), 200, 1, 0.12, 'lowpass'); } }
    if (pl.dashT > 0) { const jx = pl._jx; const c = jx && now() - jx.t < 600 ? jx.col : 0xbfe6ff; dashD += (pl.dashSpeed || 15) * dt; while (dashD > 0.8 / q) { dashD -= 0.8 / q; G.fx.emit(v2.set(pl.pos.x, pl.pos.y + 1, pl.pos.z), { n: 2, color: c, color2: 0xffffff, speed: 0.6, life: 0.35, size: 0.9, sizeEnd: 0.1, spread: 2.2, drag: 3 }); } } else dashD = 0;
  }
  const cam = G.camera;
  for (const o of rings) if (o.m.visible) { o.t += dt; const k = o.t / o.life; if (k >= 1) { o.m.visible = false; continue; } o.m.scale.setScalar(o.r0 + (o.r1 - o.r0) * (1 - (1 - k) * (1 - k))); o.m.material.opacity = o.op * (1 - k); if (o.bill && cam) o.m.quaternion.copy(cam.quaternion); }
  for (const o of flashes) if (o.m.visible) { o.t += dt; const k = o.t / o.life; if (k >= 1) { o.m.visible = false; o.follow = null; continue; } if (o.follow) { const f = fwd(o.follow, v1); o.m.position.set(o.follow.pos.x + f.x * 0.55, o.follow.pos.y + o.oy, o.follow.pos.z + f.z * 0.55); } o.m.scale.setScalar(o.s0 + (o.s1 - o.s0) * k); o.m.material.opacity = 1 - k * k; }
  for (const o of arcs) if (o.m.visible) { o.t += dt; const k = o.t / o.life; if (k >= 1) { o.m.visible = false; o.pl = null; continue; } placeArc(o, k); }
  for (const o of bolts) if (o.m.visible) { o.t += dt; const k = o.t / o.life; if (k >= 1) { o.m.visible = false; continue; } o.m.material.opacity = Math.random() < 0.3 ? 0.4 : 1 - k * 0.5; }
  for (const o of rocks) if (o.m.visible) { o.t += dt; if (o.t >= o.life) { o.m.visible = false; continue; } o.vy -= 22 * dt; o.m.position.x += o.vx * dt; o.m.position.y += o.vy * dt; o.m.position.z += o.vz * dt; o.m.rotation.x += 9 * dt; o.m.rotation.z += 7 * dt; const k = o.t / o.life; o.m.scale.setScalar(o.s * (k > 0.7 ? (1 - k) / 0.3 : 1)); }
}

export function init(d) {
  T = d.T3; G = d.game; JU = d.JUTSU; elOf = d.elementOf; S = d.synth; bus = d.bus; tex = d.softDot();
  v1 = V(); v2 = V(); v3 = V(); build();
  bus.on('jutsu', (e) => { try { if (e && e.id && G.player && G.fx) castAt(G.player, e.id, false); } catch (er) {} });
  const safe = (fn) => (...a) => { try { if (G.fx) fn(...a); } catch (er) { if (!safe.w) { safe.w = 1; console.warn('juice', er); } } };
  return {
    flavorOf, update: safe(update), hit: safe(onHit), trail: safe(trail),
    rcast: safe((rp_, id) => castAt(rp_, id, true)), // another player's cast (mp.js), drawn and heard locally
    rhit: safe((at, crit) => { hitFx(at, 'melee', 0xffffff, crit ? 50 : 20, crit, qm() * 0.6, crit); }),
  };
}

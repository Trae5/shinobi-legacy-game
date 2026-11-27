// v1.117.x Susanoo-only moveset (lazy, in site/sux.js). Trae 5:38 PM: while Susanoo stands only its own moves work, unlocked by stage.
// Original names + procedural VFX, all tinted by the owner's Susanoo colour (p.susCol → host.spec()). Damage = mult × 8 × melee multiplier.
// host = SusHost (main bundle): host.game, host.pl, host.spec(), host.act(life, fn) timed effects, host.api.applyHit / host.api.aoe, host.view (the warrior).
let D = null; export function init(d) { D = d; }
const V = () => new D.T3.Vector3();
const add = (T, mat) => new T.MeshBasicMaterial({ color: mat.c, transparent: true, opacity: mat.o == null ? 0.85 : mat.o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
function cols(host) { const T = D.T3, sp = host.spec(); return { core: new T.Color(sp.dark ? sp.rim : sp.core).getHex(), rim: new T.Color(sp.rim).getHex() }; }
function fwd(pl) { const f = pl.forward(); return { x: f.x, z: f.z }; }
function U(host) { return 8 * host.pl.d.meleeMul; }
function crit(pl) { return Math.random() < (pl.d.crit || 0) ? 1.75 : 1; }
function hitE(host, e, mult, o = {}) { const pl = host.pl, k = crit(pl); return host.api.applyHit(host.game, e, { dmg: U(host) * mult * k, from: pl, crit: k > 1, kind: 'melee', sus: o.id || 'move', knock: o.knock ?? 8, launch: o.launch ?? 2, heavy: !!o.heavy, ignoreBlock: !!o.ignoreBlock }); }
function foes(host, at, r, cone, f) { const out = []; for (const e of host.game.enemies) { if (e.dead) continue; const dx = e.pos.x - at.x, dz = e.pos.z - at.z, d = Math.hypot(dx, dz); if (d > r + (e.radius || 0.6) || Math.abs(e.pos.y - at.y) > 12) continue;
  if (cone != null && f && d > 1.5 && (dx * f.x + dz * f.z) / d < cone) continue; out.push({ e, d }); } return out.sort((a, b) => a.d - b.d); }
// ---- reusable VFX ----
function ring(host, at, r, col, life = 0.6, y = 0.3, w = 0.18) { const T = D.T3; const m = new T.Mesh(new T.TorusGeometry(1, w, 6, 48), add(T, { c: col, o: 0.9 })); m.rotation.x = Math.PI / 2; m.position.set(at.x, at.y + y, at.z);
  host.game.fx.addMesh(m, life, (o, tt) => { const k = tt / life; o.scale.setScalar(0.5 + k * r); o.material.opacity = 0.9 * (1 - k); }); return m; }
function flash(host, at, r, col, life = 0.35) { const T = D.T3; const m = new T.Mesh(new T.SphereGeometry(1, 16, 12), add(T, { c: col, o: 0.7 })); m.position.set(at.x, at.y, at.z);
  host.game.fx.addMesh(m, life, (o, tt) => { const k = tt / life; o.scale.setScalar(r * (0.4 + k)); o.material.opacity = 0.7 * (1 - k); }); }
function bolt(host, a, b, col, life = 0.25) { const T = D.T3; const g = new T.Group(); const n = 6; let px = a.x, py = a.y, pz = a.z;
  for (let i = 1; i <= n; i++) { const t = i / n; const j = i < n ? 1.1 : 0; const x = a.x + (b.x - a.x) * t + (Math.random() - 0.5) * j, y = a.y + (b.y - a.y) * t + (Math.random() - 0.5) * j, z = a.z + (b.z - a.z) * t + (Math.random() - 0.5) * j;
    const L = Math.hypot(x - px, y - py, z - pz); const s = new T.Mesh(new T.BoxGeometry(0.22, 0.22, L), add(T, { c: i % 2 ? 0xffffff : col, o: 0.95 })); s.position.set((x + px) / 2, (y + py) / 2, (z + pz) / 2); s.lookAt(x, y, z); g.add(s); px = x; py = y; pz = z; }
  host.game.scene.add(g); host.game.fx.addMesh(g, life, (o, tt) => { o.traverse(c => { if (c.material) c.material.opacity = 0.95 * (1 - tt / life); }); }); }
function arrowMesh(T, col, rim, len) { const g = new T.Group(); const shaft = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, len, 6), add(T, { c: rim, o: 0.95 })); shaft.rotation.x = Math.PI / 2; g.add(shaft);
  const tip = new T.Mesh(new T.OctahedronGeometry(0.42, 0), add(T, { c: 0xffffff, o: 0.95 })); tip.scale.set(0.7, 0.7, 2.2); tip.position.z = len / 2 + 0.4; g.add(tip);
  const glow = new T.Mesh(new T.CylinderGeometry(0.35, 0.05, len * 1.2, 8, 1, true), add(T, { c: col, o: 0.45 })); glow.rotation.x = Math.PI / 2; g.add(glow); return g; }
// ---- the moves ----
const RUN = {
  guard(host, m) { const pl = host.pl, c = cols(host); host.guardT = m.dur; pl.blocking = false; host.game.shake(0.35);
    for (let i = 0; i < 3; i++) setTimeout(() => host.on() && ring(host, pl.pos, m.reach * (0.7 + i * 0.25), i % 2 ? c.rim : c.core, 0.55, 1 + i * 1.2, 0.22), i * 90);
    flash(host, { x: pl.pos.x, y: pl.pos.y + 2.2, z: pl.pos.z }, 3.2, c.core, 0.5);
    for (const { e } of foes(host, pl.pos, m.reach)) hitE(host, e, m.mult, { id: m.id, knock: 14, launch: 3 });
    host.act(m.dur, (t) => { if (Math.random() < 0.5) host.game.fx.emit(D.T3 && V().set(pl.pos.x + (Math.random() - 0.5) * 4, pl.pos.y + 1 + Math.random() * 3, pl.pos.z + (Math.random() - 0.5) * 4), { n: 1, color: c.rim, speed: 0.6, up: 1.5, life: 0.5, size: 0.5 }); }); },
  palm(host, m) { const pl = host.pl, c = cols(host), f = fwd(pl); pl.autoFace(m.reach + 2); if (host.view) host.view.swing('light', 1); const at = V().set(pl.pos.x + f.x * 3.5, pl.pos.y + 1.6, pl.pos.z + f.z * 3.5);
    setTimeout(() => { if (!host.on()) return; flash(host, at, 2.4, c.rim, 0.3); ring(host, at, 4, c.core, 0.4, -1, 0.15); host.game.shake(0.3);
      for (const { e } of foes(host, pl.pos, m.reach, 0.2, f)) hitE(host, e, m.mult, { id: m.id, knock: 22, launch: 2.5 }); }, 160); },
  barrage(host, m) { const pl = host.pl, c = cols(host); host.busyT = 1.1; let n = 0;
    host.act(1.2, (t) => { const want = Math.min(m.hits, Math.floor(t / 0.18) + 1); while (n < want) { n++; const f = fwd(pl); pl.autoFace(m.reach + 2); if (host.view) host.view.swing('light', n % 2 ? 1 : -1);
      const at = V().set(pl.pos.x + f.x * 4 + (n % 2 ? 1 : -1) * f.z * 1.4, pl.pos.y + 2, pl.pos.z + f.z * 4 - (n % 2 ? 1 : -1) * f.x * 1.4); flash(host, at, 1.5, n % 2 ? c.core : c.rim, 0.22); host.game.shake(0.18);
      for (const { e } of foes(host, pl.pos, m.reach, 0.1, f)) hitE(host, e, m.mult, { id: m.id, knock: n === m.hits ? 18 : 3, launch: n === m.hits ? 4 : 0.5 }); } }); },
  grasp(host, m) { const pl = host.pl, c = cols(host), f = fwd(pl); const t0 = foes(host, pl.pos, m.reach)[0]; if (host.view) host.view.swing('light', 1);
    if (!t0) { ring(host, { x: pl.pos.x + f.x * 5, y: pl.pos.y, z: pl.pos.z + f.z * 5 }, 3, c.core, 0.4); return; }
    const e = t0.e; host.busyT = 0.9; pl.faceTo && pl.faceTo(e.pos.x, e.pos.z, 1); const y0 = e.pos.y; let slammed = false;
    const hand = new D.T3.Mesh(new D.T3.SphereGeometry(1.4, 12, 10), add(D.T3, { c: c.core, o: 0.55 })); host.game.fx.addMesh(hand, 1.0, () => {});
    host.act(0.95, (t) => { if (e.dead) { t = 1; } const k = Math.min(1, t / 0.55); if (!slammed && t < 0.6) { e.pos.y = y0 + Math.sin(k * Math.PI * 0.5) * 6; e.vel && e.vel.set && e.vel.set(0, 0, 0); e.stunT = Math.max(e.stunT || 0, 0.3); }
      hand.position.set(e.pos.x, e.pos.y + 1, e.pos.z); hand.material.opacity = 0.55 * (1 - Math.max(0, t - 0.7) / 0.25);
      if (!slammed && t >= 0.6) { slammed = true; e.pos.y = y0; if (host.view) host.view.swing('heavy', 1); host.game.shake(0.7); host.game.fx.dust(e.pos); ring(host, e.pos, 6, c.rim, 0.5);
        hitE(host, e, m.mult, { id: m.id, knock: 6, launch: 1, heavy: true, ignoreBlock: true }); for (const o of foes(host, e.pos, 4)) if (o.e !== e) hitE(host, o.e, m.mult * 0.3, { id: m.id, knock: 10 }); } }); },
  crescent(host, m) { const pl = host.pl, c = cols(host), f = fwd(pl); pl.autoFace(m.reach); if (host.view) host.view.swing('heavy', 1); host.game.shake(0.5);
    const T = D.T3; const arc = new T.Mesh(new T.RingGeometry(m.reach * 0.55, m.reach, 40, 1, -Math.PI * 0.61, Math.PI * 1.22), add(T, { c: c.rim, o: 0.75 })); arc.rotation.x = -Math.PI / 2; arc.rotation.z = Math.atan2(f.x, f.z) - Math.PI / 2;
    arc.position.set(pl.pos.x, pl.pos.y + 2.4, pl.pos.z); host.game.fx.addMesh(arc, 0.45, (o, tt) => { o.material.opacity = 0.75 * (1 - tt / 0.45); o.scale.setScalar(0.8 + tt); });
    setTimeout(() => { if (!host.on()) return; for (const { e } of foes(host, pl.pos, m.reach, -0.35, f)) hitE(host, e, m.mult, { id: m.id, knock: 16, launch: 3, heavy: true }); }, 200); },
  arrow(host, m) { const pl = host.pl, c = cols(host), T = D.T3; host.busyT = m.charge + 0.1; const tg = host.game.nearestEnemy ? (host.game.nearestEnemy(pl.pos, m.reach, pl.forward(), 0.6) || host.game.nearestEnemy(pl.pos, m.reach)) : null; if (tg) pl.faceTo && pl.faceTo(tg.pos.x, tg.pos.z, 1);
    const orb = new T.Mesh(new T.SphereGeometry(0.6, 12, 10), add(T, { c: 0xffffff, o: 0.9 })); host.game.fx.addMesh(orb, m.charge + 0.05, () => {}); const s = host.st;
    const hand = () => { const f = fwd(pl); const up = [2, 3.5, 6, 11][s - 1] || 6; return V().set(pl.pos.x + f.x * 2.5, pl.pos.y + up, pl.pos.z + f.z * 2.5); };
    host.act(m.charge, (t) => { const p0 = hand(); orb.position.copy(p0); orb.scale.setScalar(0.6 + t * 1.6); if (Math.random() < 0.6) bolt(host, p0, V().set(p0.x + (Math.random() - 0.5) * 3, p0.y + (Math.random() - 0.5) * 3, p0.z + (Math.random() - 0.5) * 3), c.rim, 0.12);
      if (t >= m.charge - 0.001 && !orb.fired) { orb.fired = true; orb.visible = false; fire(); } });
    const fire = () => { if (!host.on()) return; const p0 = hand(); const f = fwd(pl); const aim = tg && !tg.dead ? V().set(tg.pos.x, tg.pos.y + 1.2, tg.pos.z) : V().set(p0.x + f.x * m.reach, p0.y - 2, p0.z + f.z * m.reach);
      const dist = Math.max(4, Math.hypot(aim.x - p0.x, aim.y - p0.y, aim.z - p0.z)), dur = Math.min(0.9, dist / 70); const a = arrowMesh(T, c.core, c.rim, 4.2); a.scale.setScalar([1, 1.4, 2.2, 3][s - 1] || 2); a.position.copy(p0); a.lookAt(aim.x, aim.y, aim.z); host.game.scene.add(a); host.game.shake(0.4);
      host.storm = a; // the test camera follows it
      host.game.fx.addMesh(a, dur + 0.02, (o, tt) => { const k = Math.min(1, tt / dur); o.position.set(p0.x + (aim.x - p0.x) * k, p0.y + (aim.y - p0.y) * k, p0.z + (aim.z - p0.z) * k); host.game.fx.emit(o.position, { n: 4, color: c.rim, color2: 0xffffff, speed: 1.5, life: 0.5, size: 1.1 });
        if (Math.random() < 0.25) bolt(host, o.position, V().set(o.position.x + (Math.random() - 0.5) * 2.5, o.position.y + (Math.random() - 0.5) * 2.5, o.position.z + (Math.random() - 0.5) * 2.5), c.rim, 0.1);
        if (k >= 1 && !o.hit) { o.hit = true; impact(); } });
      const impact = () => { host.storm = null; flash(host, aim, 3, c.rim, 0.35); ring(host, aim, 5, 0xffffff, 0.4, -1); host.game.shake(0.45); let last = aim; const hitL = []; if (tg && !tg.dead) { hitE(host, tg, m.mult, { id: m.id, knock: 14, launch: 3, ignoreBlock: true }); hitL.push(tg); }
        for (let i = 0; i < m.chain; i++) { const nx = foes(host, last, 12).find(o => !hitL.includes(o.e)); if (!nx) break; hitL.push(nx.e); const to = V().set(nx.e.pos.x, nx.e.pos.y + 1.2, nx.e.pos.z); bolt(host, last, to, c.rim, 0.3); bolt(host, last, to, 0xffffff, 0.2); hitE(host, nx.e, m.mult * m.chainMul, { id: m.id, knock: 6 }); nx.e.stunT = Math.max(nx.e.stunT || 0, 0.5); last = to; } }; }; },
  cleaver(host, m) { const pl = host.pl, c = cols(host), T = D.T3, f = fwd(pl); pl.autoFace(m.reach); host.busyT = 1.1; if (host.view) host.view.swing('heavy', 1);
    const bl = new T.Group(); const blade = new T.Mesh(new T.BoxGeometry(2.4, 26, 0.5), add(T, { c: c.rim, o: 0.8 })); blade.position.y = 13; const edge = new T.Mesh(new T.BoxGeometry(0.6, 27, 0.7), add(T, { c: 0xffffff, o: 0.9 })); edge.position.set(1.3, 13.4, 0); const aura = new T.Mesh(new T.BoxGeometry(5, 28, 1.6), add(T, { c: c.core, o: 0.35 })); aura.position.y = 13; bl.add(blade, edge, aura);
    const base = V().set(pl.pos.x + f.x * 2, pl.pos.y, pl.pos.z + f.z * 2); bl.position.copy(base); bl.rotation.order = 'YXZ'; bl.rotation.y = Math.atan2(f.x, f.z); host.game.scene.add(bl); host.cleaver = bl;
    host.game.fx.addMesh(bl, 1.25, (o, tt) => { const k = Math.min(1, tt / 0.55); o.rotation.x = -0.35 + Math.pow(k, 2.2) * (Math.PI / 2 + 0.35); if (tt > 0.85) o.traverse(ch => { if (ch.material) ch.material.opacity *= 0.88; });
      if (k >= 1 && !o.done) { o.done = true; slam(); } });
    const slam = () => { host.cleaver = null; if (!host.on()) return; host.game.shake(1.4); const tip = V().set(pl.pos.x + f.x * m.reach * 0.6, pl.pos.y, pl.pos.z + f.z * m.reach * 0.6);
      for (let i = 0; i < 6; i++) host.game.fx.dust(V().set(pl.pos.x + f.x * (4 + i * 4), pl.pos.y, pl.pos.z + f.z * (4 + i * 4)));
      flash(host, tip, 6, c.rim, 0.45); for (let i = 0; i < m.ring; i++) setTimeout(() => ring(host, tip, m.ringR * (0.7 + i * 0.2), i % 2 ? 0xffffff : c.core, 0.8, 0.4, 0.35), i * 120);
      const crack = new T.Mesh(new T.BoxGeometry(1.4, 0.1, m.reach), add(T, { c: 0xffffff, o: 0.9 })); crack.position.set(pl.pos.x + f.x * m.reach / 2, pl.pos.y + 0.12, pl.pos.z + f.z * m.reach / 2); crack.rotation.y = Math.atan2(f.x, f.z); host.game.fx.addMesh(crack, 1.2, (o, tt) => { o.material.opacity = 0.9 * (1 - tt / 1.2); });
      const hitS = new Set();
      for (const { e } of foes(host, pl.pos, m.reach, 0.5, f)) { const along = (e.pos.x - pl.pos.x) * f.x + (e.pos.z - pl.pos.z) * f.z, side = Math.abs((e.pos.x - pl.pos.x) * f.z - (e.pos.z - pl.pos.z) * f.x); if (along > 0 && side < 4 + (e.radius || 0.6)) { hitS.add(e); hitE(host, e, m.mult, { id: m.id, knock: 10, launch: 8, heavy: true, ignoreBlock: true }); } }
      for (const { e } of foes(host, tip, m.ringR)) if (!hitS.has(e)) hitE(host, e, m.mult * 0.3, { id: m.id, knock: 24, launch: 5, ignoreBlock: true }); }; },
  stomp(host, m) { const pl = host.pl, c = cols(host); host.busyT = 0.6; host.game.shake(1); const at = V().set(pl.pos.x, pl.pos.y, pl.pos.z);
    setTimeout(() => { if (!host.on()) return; host.game.fx.dust(at); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; host.game.fx.dust(V().set(at.x + Math.sin(a) * 6, at.y, at.z + Math.cos(a) * 6)); }
      ring(host, at, m.reach, c.core, 0.7, 0.25, 0.4); ring(host, at, m.reach * 0.6, c.rim, 0.5, 0.25, 0.25); host.game.shake(1.1);
      for (const { e } of foes(host, at, m.reach)) { hitE(host, e, m.mult, { id: m.id, knock: 12, launch: 5 }); e.stunT = Math.max(e.stunT || 0, m.stun); } }, 140); },
  starfall(host, m) { const pl = host.pl, c = cols(host), T = D.T3, f = fwd(pl); const tg = host.game.nearestEnemy ? host.game.nearestEnemy(pl.pos, m.reach, pl.forward(), 0.3) : null;
    const ctr = tg ? V().set(tg.pos.x, tg.pos.y, tg.pos.z) : V().set(pl.pos.x + f.x * 20, pl.pos.y, pl.pos.z + f.z * 20); host.star = ctr;
    const mark = new T.Mesh(new T.RingGeometry(m.rad * 0.92, m.rad, 48), add(T, { c: c.rim, o: 0.6 })); mark.rotation.x = -Math.PI / 2; mark.position.set(ctr.x, ctr.y + 0.15, ctr.z); host.game.fx.addMesh(mark, 2.2, (o, tt) => { o.material.opacity = 0.6 * (1 - tt / 2.2); });
    let n = 0; const up = V().set(pl.pos.x, pl.pos.y + 40, pl.pos.z); flash(host, V().set(pl.pos.x, pl.pos.y + 20, pl.pos.z), 4, c.rim, 0.4);
    host.act(1.8, (t) => { const want = Math.min(m.n, Math.floor(t / 0.09)); while (n < want) { n++; const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * m.rad; const land = V().set(ctr.x + Math.sin(a) * r, ctr.y + 0.3, ctr.z + Math.cos(a) * r);
      const from = V().set(land.x - f.x * 6 + (Math.random() - 0.5) * 3, land.y + 34, land.z - f.z * 6); const ar = arrowMesh(T, c.core, c.rim, 3); ar.scale.setScalar(1.8); ar.position.copy(from); ar.lookAt(land.x, land.y, land.z); host.game.scene.add(ar);
      host.game.fx.addMesh(ar, 0.42, (o, tt) => { const k = Math.min(1, tt / 0.4); o.position.set(from.x + (land.x - from.x) * k, from.y + (land.y - from.y) * k, from.z + (land.z - from.z) * k);
        if (k >= 1 && !o.hit) { o.hit = true; flash(host, land, 1.4, c.rim, 0.25); host.game.fx.emit(land, { n: 6, color: c.rim, color2: 0xffffff, speed: 4, up: 3, life: 0.4, size: 0.4 }); host.game.shake(0.12);
          for (const { e } of foes(host, land, 3)) hitE(host, e, m.mult, { id: m.id, knock: 4, launch: 1.5 }); } }); } }); },
};
export function run(host, m, st) { const f = RUN[m.id]; if (f) f(host, m, st); }
// another player's Susanoo move: VFX only (no damage), played from the existing multiplayer event channel (ev k:'su')
export function remote(rp, id, G, spec) { const T = D.T3; const pos = rp.pos, yaw = rp.yaw || 0; const f = { x: Math.sin(yaw), z: Math.cos(yaw) }; const c = { core: new T.Color(spec.dark ? spec.rim : spec.core).getHex(), rim: new T.Color(spec.rim).getHex() };
  const fake = { game: G, spec: () => spec, on: () => true };
  if (rp.susV) { if (['palm', 'barrage', 'grasp'].includes(id)) rp.susV.swing('light', 1); if (['crescent', 'cleaver'].includes(id)) rp.susV.swing('heavy', 1); }
  if (id === 'guard' || id === 'stomp') { ring(fake, pos, id === 'stomp' ? 14 : 6, c.core, 0.6, 0.4, 0.3); ring(fake, pos, id === 'stomp' ? 9 : 4, c.rim, 0.5, 1.2, 0.2); if (id === 'stomp') G.fx.dust(pos); }
  else if (id === 'arrow') { const a = V().set(pos.x + f.x * 2, pos.y + 6, pos.z + f.z * 2), b = V().set(pos.x + f.x * 40, pos.y + 1, pos.z + f.z * 40); const ar = arrowMesh(T, c.core, c.rim, 4); ar.position.copy(a); ar.lookAt(b.x, b.y, b.z); G.scene.add(ar); G.fx.addMesh(ar, 0.55, (o, tt) => { const k = Math.min(1, tt / 0.55); o.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k); }); }
  else if (id === 'cleaver') { const tip = V().set(pos.x + f.x * 18, pos.y, pos.z + f.z * 18); setTimeout(() => { flash(fake, tip, 6, c.rim, 0.45); ring(fake, tip, 18, c.core, 0.8, 0.4, 0.35); }, 550); }
  else if (id === 'starfall') { const ctr = V().set(pos.x + f.x * 20, pos.y, pos.z + f.z * 20); for (let i = 0; i < 10; i++) setTimeout(() => { const l = V().set(ctr.x + (Math.random() - 0.5) * 16, ctr.y + 0.3, ctr.z + (Math.random() - 0.5) * 16); flash(fake, l, 1.4, c.rim, 0.25); }, i * 140); }
  else { const at = V().set(pos.x + f.x * 4, pos.y + 2, pos.z + f.z * 4); flash(fake, at, id === 'crescent' ? 5 : 2, c.rim, 0.3); } }

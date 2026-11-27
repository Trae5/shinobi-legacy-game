// v1.117.x (Trae, Nov 10 5:38 PM: "we also need more moves for tailed beast"): the full beast's own moveset.
// Shared by every beast: Tailed Beast Bomb (X), Tail Sweep (Heavy), Roar = a stun cone in front (Throw), Pounce = leap + ground slam (jutsu key 1).
// Each beast also has one signature move (jutsu key 2) built from its element, with an original name and VFX in the beast's colour.
// Jutsu keys 3-4 do nothing in beast form; on touch the jutsu buttons become these moves (ui/touch.js).
// v1.117.7: lives in the lazy beast chunk (site/bx.js); three.js classes and game helpers come in through initMoves().
let THREE, applyHit, spawnProjectile, aoe, basic, sfx, tmp;
export function initMoves(d) { THREE = d.T; applyHit = d.applyHit; spawnProjectile = d.spawnProjectile; aoe = d.aoe; basic = d.basic; sfx = d.sfx; tmp = new THREE.Vector3(); }
// cd s · cost = share of max chakra · dmg = base + per level (before the beast's x1.8)
export const MOVES = { pounce: { name: 'Pounce', icon: '🐾', cd: 8, cost: 0.06, r: 14, base: 30, lv: 1.4 } };
export const SIG = {
  ninetails: { name: 'Ninefold Ember Fan', icon: '🔥', kind: 'fan', n: 9, base: 12, lv: 0.55, cd: 14, cost: 0.1 },
  onetail: { name: 'Dune Surge', icon: '🏜', kind: 'line', len: 46, w: 7, base: 38, lv: 1.43, cd: 14, cost: 0.1 },
  twotails: { name: 'Cinder Halo', icon: '🔥', kind: 'ring', r: 18, pulses: 3, base: 14, lv: 0.55, cd: 14, cost: 0.1 },
  threetails: { name: 'Coral Spire Field', icon: '🪸', kind: 'spots', n: 7, r: 5, base: 19, lv: 0.72, cd: 14, cost: 0.1 },
  fourtails: { name: 'Magma Spit', icon: '🌋', kind: 'lob', n: 3, base: 22, lv: 0.88, r: 8, cd: 14, cost: 0.1 },
  fivetails: { name: 'Scalding Geyser', icon: '♨', kind: 'burst', r: 20, stun: 1.0, base: 33, lv: 1.32, cd: 14, cost: 0.1 },
  sixtails: { name: 'Tidal Bubble Ward', icon: '🫧', kind: 'shield', dur: 6, cut: 0.6, heal: 0.12, cd: 18, cost: 0.1 },
  seventails: { name: 'Gale Wingstorm', icon: '🌪', kind: 'cone', r: 32, arc: 0.55, base: 24, lv: 0.99, knock: 34, cd: 14, cost: 0.1 },
  eighttails: { name: 'Abyss Ink Lash', icon: '🐙', kind: 'spots', n: 5, r: 6, base: 25, lv: 0.99, ink: 1, cd: 14, cost: 0.1 },
  tentails: { name: 'Eclipse Eye Beam', icon: '👁', kind: 'beam', len: 60, w: 4.5, base: 44, lv: 1.65, cd: 16, cost: 0.12 },
};
export const sigOf = (id) => SIG[id] || SIG.ninetails;
const ring = (g, at, r, col, life, y = 0.6) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.14, 6, 40), basic(col, { transparent: true, opacity: 0.85, depthWrite: false })); m.rotation.x = Math.PI / 2; m.position.set(at.x, at.y + y, at.z);
  g.fx.addMesh(m, life, (o, tt) => { const s = 1 + tt / life * r; o.scale.set(s, s, 1); o.material.opacity = 0.85 * (1 - tt / life); }); };
const pillar = (g, at, h, rad, col, life) => { const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 6), basic(col, { transparent: true, opacity: 0.9, depthWrite: false })); m.position.set(at.x, at.y + h / 2, at.z);
  g.fx.addMesh(m, life, (o, tt) => { const k = Math.min(1, tt / 0.15); o.scale.set(1, k, 1); o.position.y = at.y + h / 2 * k; o.material.opacity = 0.9 * (1 - tt / life); }); };
// in front of the beast: dot of the facing with the direction to f
const ahead = (pl, f, arc) => { const dx = f.pos.x - pl.pos.x, dz = f.pos.z - pl.pos.z, d = Math.hypot(dx, dz) || 1; const fw = pl.forward(); return (dx * fw.x + dz * fw.z) / d > arc; };
export function roarCone(fb, FB) { const g = fb.game, pl = fb.pl; // the shared Roar: a 120° cone of sound that stuns
  aoe(g, pl.pos, FB.roarR, 'player', f => { if (!ahead(pl, f, 0.5)) return; applyHit(g, f, { dmg: 20 + fb.p.level, from: pl, kind: 'jutsu', knock: 30, launch: 6, ignoreBlock: true }); f.stunT = Math.max(f.stunT || 0, 1.6); });
  const fw = pl.forward(); for (let i = 1; i <= 4; i++) { tmp.set(pl.pos.x + fw.x * i * 6, pl.pos.y, pl.pos.z + fw.z * i * 6); ring(g, tmp, 3 + i * 2.2, 0xffffff, 0.5 + i * 0.08, 8 - i); } }
export function pounce(fb) { const g = fb.game, pl = fb.pl, M = MOVES.pounce; const fw = pl.forward(); fb.pc = { t: 0, dur: 0.75, vx: fw.x * 26, vz: fw.z * 26 }; if (fb.m && fb.m.attack) fb.m.attack('claw'); sfx.growl(); g.shake(0.5); }
// called every frame from FullBeast.update while a pounce is in the air
export function pounceTick(fb, dt) { const g = fb.game, pl = fb.pl, pc = fb.pc, M = MOVES.pounce; pc.t += dt; const k = Math.min(1, pc.t / pc.dur);
  pl.pos.x += pc.vx * dt; pl.pos.z += pc.vz * dt; if (fb.m) fb.m.root.position.y = pl.pos.y + Math.sin(k * Math.PI) * 9;
  if (k >= 1) { fb.pc = null; if (fb.m) fb.m.root.position.y = pl.pos.y; g.shake(1.3); sfx.heavy(); ring(g, pl.pos, M.r, fb.col.getHex(), 0.6); ring(g, pl.pos, M.r * 0.6, 0xffffff, 0.4);
    g.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 0.5, pl.pos.z), { n: 30, color: fb.m && fb.m.dust || 0xc9b48a, speed: 14, up: 4, life: 1, size: 2.4, sizeEnd: 5, drag: 2 });
    aoe(g, pl.pos, M.r, 'player', (f, d) => applyHit(g, f, { dmg: (M.base + fb.p.level * M.lv) * (d < M.r * 0.5 ? 1 : 0.7), from: pl, kind: 'melee', knock: 16, launch: 9, ignoreBlock: true })); } }
export function signature(fb) { const g = fb.game, pl = fb.pl, id = fb.p.powers.beast, S = sigOf(id), col = fb.col.getHex(), L = fb.p.level, dmg = (S.base || 0) + L * (S.lv || 0), fw = pl.forward();
  const hit = (f, mul = 1, extra = {}) => applyHit(g, f, { dmg: dmg * mul, from: pl, kind: 'jutsu', knock: 10, launch: 3, ignoreBlock: true, ...extra });
  const mouth = fb.mouthPos(new THREE.Vector3()); if (fb.m && fb.m.attack) fb.m.attack(S.kind === 'shield' ? 'roar' : S.kind === 'ring' || S.kind === 'burst' ? 'sweep' : 'bomb'); sfx.growl();
  const orb = (r, c) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), basic(c, { transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); return s; };
  if (S.kind === 'fan') for (let i = 0; i < S.n; i++) { const a = (i - (S.n - 1) / 2) * 0.13, c = Math.cos(a), s = Math.sin(a); const dir = new THREE.Vector3(fw.x * c - fw.z * s, -Math.min(0.9, Math.max(0.12, (mouth.y - pl.pos.y - 1) / 22)), fw.x * s + fw.z * c).normalize(); // v1.118.5: aimed down so the embers land ~22 ahead instead of sailing over people
    spawnProjectile(g, { pos: mouth, vel: dir.multiplyScalar(40), team: 'player', dmg: dmg, radius: 2.2, life: 1.4, mesh: orb(1.3, col), from: pl, knock: 8, onEnd: (pr) => g.fx.emit(pr.pos, { n: 8, color: col, color2: 0xffffff, speed: 6, up: 4, life: 0.5, size: 1.2 }), trail: (pr) => g.fx.emit(pr.pos, { n: 1, color: col, speed: 0.6, life: 0.35, size: 1.0 }) }); }
  else if (S.kind === 'line' || S.kind === 'beam') { const seen = new Set(); const steps = S.kind === 'beam' ? 1 : 8;
    for (let k = 0; k < steps; k++) setTimeout(() => { if (!fb.on()) return; const far = S.kind === 'beam' ? S.len : (k + 1) / steps * S.len;
      for (const f of g.fightersOf('enemy')) { if (f.dead || seen.has(f)) continue; const dx = f.pos.x - pl.pos.x, dz = f.pos.z - pl.pos.z, al = dx * fw.x + dz * fw.z, side = Math.abs(dx * fw.z - dz * fw.x); if (al > 0 && al < far && side < S.w + f.radius) { seen.add(f); hit(f, 1, { knock: 18, launch: 6 }); } }
      if (S.kind === 'line') { tmp.set(pl.pos.x + fw.x * far, pl.pos.y, pl.pos.z + fw.z * far); pillar(g, tmp, 6, S.w * 0.6, col, 0.7); g.fx.emit(tmp, { n: 10, color: col, speed: 8, up: 6, life: 0.8, size: 2 }); } }, k * 90);
    if (S.kind === 'beam') { const b = new THREE.Mesh(new THREE.CylinderGeometry(S.w * 0.35, S.w * 0.5, S.len, 10, 1, true), basic(col, { transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      const end = new THREE.Vector3(pl.pos.x + fw.x * S.len, pl.pos.y + 0.5, pl.pos.z + fw.z * S.len), dir = end.clone().sub(mouth), L = dir.length(); dir.normalize(); // aimed from the eye/mouth down to the ground at the far end
      b.geometry.dispose(); b.geometry = new THREE.CylinderGeometry(S.w * 0.35, S.w * 0.5, L, 10, 1, true); b.position.copy(mouth).addScaledVector(dir, L / 2); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      for (let i = 1; i <= 5; i++) { tmp.set(pl.pos.x + fw.x * S.len * i / 5, pl.pos.y, pl.pos.z + fw.z * S.len * i / 5); g.fx.emit(tmp, { n: 6, color: col, color2: 0xffffff, speed: 7, up: 5, life: 0.7, size: 1.8 }); }
      g.fx.addMesh(b, 0.7, (o, tt) => { o.material.opacity = 0.85 * (1 - tt / 0.7); o.scale.x = o.scale.z = 1 + tt; }); g.shake(0.9); } }
  else if (S.kind === 'ring') for (let k = 0; k < S.pulses; k++) setTimeout(() => { if (!fb.on()) return; ring(g, pl.pos, S.r, col, 0.6); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + k; tmp.set(pl.pos.x + Math.sin(a) * S.r * 0.7, pl.pos.y, pl.pos.z + Math.cos(a) * S.r * 0.7); pillar(g, tmp, 9, 1.2, col, 0.5); }
    aoe(g, pl.pos, S.r, 'player', f => hit(f, 1, { knock: 6, launch: 2 })); }, k * 450);
  else if (S.kind === 'spots') { const ts = g.fightersOf('enemy').filter(f => !f.dead && Math.hypot(f.pos.x - pl.pos.x, f.pos.z - pl.pos.z) < 40).slice(0, S.n);
    for (let i = 0; i < S.n; i++) { const f = ts[i]; const at = f ? f.pos.clone() : new THREE.Vector3(pl.pos.x + fw.x * (10 + i * 4) + (Math.random() - 0.5) * 10, pl.pos.y, pl.pos.z + fw.z * (10 + i * 4) + (Math.random() - 0.5) * 10);
      setTimeout(() => { if (!fb.on()) return; pillar(g, at, S.ink ? 14 : 10, S.ink ? 1.6 : 2.2, S.ink ? 0x1a1024 : col, 0.8); if (S.ink) pillar(g, at, 12, 0.9, col, 0.6); g.fx.emit(tmp.copy(at), { n: 8, color: col, speed: 6, up: 5, life: 0.7, size: 1.6 });
        aoe(g, at, S.r, 'player', f2 => hit(f2, 1, { launch: 8 })); }, 120 + i * 110); } }
  else if (S.kind === 'lob') for (let i = 0; i < S.n; i++) { const a = (i - 1) * 0.28, c = Math.cos(a), s = Math.sin(a); const dir = new THREE.Vector3(fw.x * c - fw.z * s, 0.45, fw.x * s + fw.z * c).normalize();
    spawnProjectile(g, { pos: mouth, vel: dir.multiplyScalar(30), team: 'player', dmg: 0, radius: 1.8, life: 1.3, mesh: orb(1.6, col), from: pl, onHit: (pr) => { pr.life = 0; },
      onEnd: (pr) => { tmp.copy(pr.pos); tmp.y = pl.pos.y; ring(g, tmp, S.r, col, 0.7); g.fx.emit(tmp, { n: 16, color: col, color2: 0x220800, speed: 9, up: 6, life: 0.9, size: 1.8 }); aoe(g, tmp, S.r, 'player', f => hit(f, 1, { launch: 5 })); } }); }
  else if (S.kind === 'burst') { ring(g, pl.pos, S.r, 0xffffff, 0.8); ring(g, pl.pos, S.r * 0.7, col, 0.6, 3); g.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 2, pl.pos.z), { n: 60, color: 0xffffff, color2: col, speed: 12, up: 12, life: 1.4, size: 3, sizeEnd: 7, drag: 1.5, gravity: -3 });
    aoe(g, pl.pos, S.r, 'player', f => { hit(f, 1, { knock: 14, launch: 7 }); f.stunT = Math.max(f.stunT || 0, S.stun); }); }
  else if (S.kind === 'cone') { aoe(g, pl.pos, S.r, 'player', f => { if (ahead(pl, f, S.arc)) hit(f, 1, { knock: S.knock, launch: 5 }); });
    for (let i = 0; i < 24; i++) { const a = (Math.random() - 0.5) * 1.4, c = Math.cos(a), s = Math.sin(a); const d = 4 + Math.random() * S.r; g.fx.emit(tmp.set(pl.pos.x + (fw.x * c - fw.z * s) * d, pl.pos.y + 1 + Math.random() * 8, pl.pos.z + (fw.x * s + fw.z * c) * d), { n: 1, color: i % 3 ? col : 0xffffff, speed: 16, life: 0.6, size: 2.2, sizeEnd: 4 }); } }
  else if (S.kind === 'shield') { fb.wardT = S.dur; pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * S.heal); const b = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), basic(col, { transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
    fb.ward = b; g.scene.add(b); }
  return S; }

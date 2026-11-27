// v1.120.11 BOSS BRAIN (Trae, Nov 11: "we also need the bosses to be able to actually swing and fight and use jutsus and they need clear animations").
// One shared fight AI for every boss (lazy chunk site/bai.js, fetched by game/enemies.js the first time a boss-flagged enemy updates).
// States (e.state): idle/run = approach + circle-strafe · windup → attack → follow (2–3 hit combo) → recover · cast → release (jutsu)
//   crouch → dash (dash strike) · beamc → beam (big bosses) · hurt (flinch) · stagger (poise break) · block/dodge/throw (the old reactions) · dead.
// 'windup' and 'cast' keep their old names so every existing interrupt (ck nullify, Rin, Kurogane's substitution) still works on them.
// A boss with its own kit (clan pack patterns, Rin, Celestial, eye quest) keeps it: the brain adds melee + a dash strike and plays the cast pose
// whenever its own pattern fires, so its attack rate does not double. e.noBrain = true opts any enemy out.
// Poses are procedural on the existing rig (parts.armL/armR .sh/.el, legL/legR .hp/.kn, torso, head, body), written after the base animate().
let D = null, T = null; const P = {}; let V1, V2, V3;
export const TUNE = { dmg: 1, cd: 1, wind: 1 }; // difficulty knobs; window.SL.bossTune overrides any of them
const tune = (k) => { const o = typeof window !== 'undefined' && window.SL && window.SL.bossTune; return o && o[k] != null ? o[k] : TUNE[k]; };
const qual = () => { const l = (typeof window !== 'undefined' && window.SL && window.SL.perfLevel) || 'high'; return l === 'low' ? 0.35 : l === 'medium' ? 0.65 : 1; };
const COL = { fire: 0xff6a20, water: 0x3aa0ff, lightning: 0xa8d8ff, wind: 0x8affc0, earth: 0xd0a060, yin: 0xa060ff, light: 0xffe28a, blood: 0xe0203a, chakra: 0x60c0ff };
const JID = { fire: 'fireball', wind: 'windblade', water: 'el_water_1', lightning: 'el_lightning_1', earth: 'el_earth_1', yin: 'shadowbind', light: 'cel_judgment', blood: 'rin_judgment', chakra: 'spiral' };
const ELS = ['fire', 'water', 'lightning', 'wind', 'earth'];
const NEUTRAL = new Set(['idle', 'run']);
// how long each state lasts (seconds, before the phase-2 speed-up); windup is per hit (first, chained)
export const TIME = { wind0: 0.44, wind1: 0.32, attack: 0.14, follow: 0.2, recover: 0.7, hurt: 0.26, stagger: 0.95, sign: 0.6, nova: 0.8, release: 0.34, crouch: 0.45, dash: 0.24, beamc: 1.0, beam: 0.45 };
export const ACTIVE = [0.02, 0.1]; // the swing's active frames (inside 'attack'); damage lands only here
const JK = { // jutsu: cooldown, range, weight
  proj: { cd: 6, min: 6, max: 22, w: 2 }, nova: { cd: 9, min: 0, max: 5.5, w: 2 }, dash: { cd: 7, min: 5, max: 16, w: 1.5 }, beam: { cd: 13, min: 4, max: 20, w: 1.2 }, stars: { cd: 4.5, min: 7, max: 22, w: 1 } };

export function init(deps) { D = deps; T = deps.THREE; V1 = new T.Vector3(); V2 = new T.Vector3(); V3 = new T.Vector3(); return API; }
export const isBossy = (e) => !!e && !e.noBrain && !e.isDummy && !e.ckBody && !e.sbBeast && !e.tourney && !!(e.isBoss || e.ckBoss || e.rinBoss || e.celGuardian || e.eqBoss || e.bountyId || e.examDuel);

function elOf(e) {
  if (e.ckEl && COL[e.ckEl]) return e.ckEl; if (e.isBoss) return 'fire'; if (e.rinBoss) return 'yin'; if (e.celGuardian) return 'light'; if (e.eqBoss) return e.eqBoss === 'kaito' ? 'fire' : 'yin';
  let h = 0; for (const c of String(e.name || e.id)) h = (h * 31 + c.charCodeAt(0)) | 0; return ELS[Math.abs(h) % ELS.length];
}
function adopt(e) {
  const own = !!(e.ckBoss || e.rinBoss || e.celGuardian || e.eqBoss); const big = !!(e.isBoss || e.ckBoss || e.rinBoss || e.celGuardian || e.maxHp >= 1400 || (e.level || 0) >= 18);
  const el = elOf(e); const kit = own ? ['dash'] : e.isBoss ? ['proj', 'nova', 'dash', 'beam', 'stars'] : big ? ['proj', 'nova', 'dash', 'beam'] : ['proj', 'nova', 'dash'];
  const b = e._bai = { el, col: COL[el] || 0xff4040, kit, own, big, cd: {}, gap: 0.5, jgap: 0.5, n: 0, len: 3, type: 'slashR', st: e.state, cur: null, p2: false, baseSpeed: e.speed,
    poise: 0, poiseT: 0, stagCD: 0, fl: 0, lastHp: e.hp, lastGap: e._gap || 0, lastBc: e.bossCd || 0, lastCel: e.celAtk || 0, w: 0, pj: {}, hit: false, aim: null, tele: null, jid: null, react: 0 };
  for (const k of kit) b.cd[k] = k === 'proj' || k === 'dash' ? Math.random() * 0.8 : JK[k].cd * (0.3 + Math.random() * 0.5); // open with a ranged move
  b.jid = JID[el] || 'spiral'; // the juice layer reads its element flavour from a jutsu id
  if (e.model && e.syncModel && !e._baiSync) { const base = e.syncModel; e._baiSync = true; e.syncModel = function (dt) { base.call(this, dt); try { pose(this, dt); } catch (er) { warn(er); } }; }
  return b;
}
let warned = 0; const warn = (er) => { if (!warned) { warned = 1; console.warn('bai', er); } };
const set = (e, s) => { e.setState(s); e._bai.st = s; };
const spd = (b) => (b.p2 ? 0.82 : 1) * tune('wind');
const dur = (b, k) => TIME[k] * spd(b);
const near = (b, k) => b.cd[k] != null && b.cd[k] <= 0;

// ---------------- the brain ----------------
function update(e, dt) {
  const g = e.game, pl = g.player; if (!pl || e.dead) return false;
  const b = e._bai || adopt(e); tick(dt, g);
  if (!e.aggro || pl.dead) { if (!NEUTRAL.has(e.state) && b.st === e.state) set(e, 'idle'); clearTele(b); b.lastHp = e.hp; return false; } // patrol / leash: the old code
  for (const k in b.cd) b.cd[k] -= dt; b.gap -= dt; b.jgap -= dt; b.stagCD -= dt; b.poiseT -= dt; if (b.poiseT <= 0) b.poise = 0; b.fl = Math.max(0, b.fl - dt * 4); b.react -= dt;
  if (!b.p2 && e.hp < e.maxHp * 0.5) phase2(e, b);
  const tgt = e.target ? e.target() : pl; const dx = tgt.pos.x - e.pos.x, dz = tgt.pos.z - e.pos.z, dist = Math.hypot(dx, dz), reach = 2.5 + (e.radius > 0.55 ? 0.4 : 0) + (tgt === pl ? pl.bodyR || 0 : 0);
  // an outside system changed the state (Rin's cast/blink, Kurogane's substitution, ck nullify interrupt, applyHit's stun...)
  if (e.state !== b.st) external(e, b);
  // the boss's own pattern fired (clan pack K.bossAI resets _gap, Rin bossCd, Celestial celAtk): show it as a cast
  if (b.own) { const fired = (e._gap || 0) > b.lastGap + 0.05 || (e.bossCd || 0) > b.lastBc + 0.05 || (e.celAtk || 0) > b.lastCel + 0.05; b.lastGap = e._gap || 0; b.lastBc = e.bossCd || 0; b.lastCel = e.celAtk || 0;
    if (fired && NEUTRAL.has(e.state)) { b.cur = { k: 'pattern' }; set(e, 'release'); glow(e, b, 1); juiceCast(e, b); } }
  if (b.tele && e.state !== 'cast' && e.state !== 'crouch' && e.state !== 'beamc') clearTele(b); // never leave a circle behind
  let vx = 0, vz = 0; const s = e.state, t = e.t;
  if (s === 'windup') { // melee wind-up: arm raised back, weapon glint at the start; tracks you until the last 0.12 s, then commits
    const W = b.n ? dur(b, 'wind1') : dur(b, 'wind0'); if (t < W - 0.12) e.faceTo(tgt.pos.x, tgt.pos.z, dt * 7);
    if (!b.glinted) { b.glinted = true; glint(e, b); }
    if (t >= W) { set(e, 'attack'); b.hit = false; swingArc(e, b); D.sfx.swing(); }
  } else if (s === 'attack') { // the swing: fast, a short lunge, damage only on the active frames, in a cone in front
    if (t < 0.09) { const f = e.forward(V1); vx = f.x * 5.5; vz = f.z * 5.5; }
    if (!b.hit && t >= ACTIVE[0] * spd(b) && t <= ACTIVE[1] * spd(b) + 0.02) {
      if (tgt.decoy) { if (dist < reach) { b.hit = true; e.distracted = 0; g.fx.smoke(V1.set(tgt.pos.x, tgt.pos.y + 1, tgt.pos.z), 10); } }
      else if (inCone(e, pl, reach, 0.3)) { b.hit = true; const fin = b.type === 'slam'; D.applyHit(g, pl, { dmg: e.dmg * (fin ? 1.5 : 1) * tune('dmg'), from: e, knock: fin ? 10 : 4, kind: 'melee' }); }
    }
    if (t >= dur(b, 'attack')) { set(e, 'follow'); if (b.type === 'slam') slamFx(e, b); }
  } else if (s === 'follow') {
    if (t >= dur(b, 'follow')) { b.n++; if (b.n < b.len && dist < reach + 1.4) startSwing(e, b); else endCombo(e, b); }
  } else if (s === 'recover') { if (t >= dur(b, 'recover')) set(e, 'idle'); }
  else if (s === 'hurt') { if (t >= TIME.hurt) set(e, 'idle'); }
  else if (s === 'stagger') { if (t < 0.25) { vx = -dx / (dist || 1) * 2.5; vz = -dz / (dist || 1) * 2.5; } if (Math.random() < 0.3 * qual()) g.fx.emit(V1.set(e.pos.x + Math.cos(t * 9) * 0.4, e.pos.y + 2.3, e.pos.z + Math.sin(t * 9) * 0.4), { n: 1, color: 0xffe060, speed: 0.2, life: 0.35, size: 0.35 }); if (t >= dur(b, 'stagger')) set(e, 'idle'); }
  else if (s === 'cast') { // hand signs + glow at the hands; nova shows its red circle for the whole 0.8 s
    const c = b.cur || { k: 'ext' }; const k = c.k; if (k !== 'nova') e.faceTo(tgt.pos.x, tgt.pos.z, dt * 6);
    glow(e, b, Math.min(1, t / 0.4));
    if (k === 'nova') { teleTick(e, b, t / dur(b, 'nova')); if (t >= dur(b, 'nova')) { set(e, 'release'); novaHit(e, b); } }
    else if (k === 'ext') { if (!b.hit && t > 0.5) { b.hit = true; if (e.bossFireball) e.bossFireball(); juiceCast(e, b); } if (t > 0.8) set(e, 'idle'); }
    else if (t >= dur(b, 'sign')) { set(e, 'release'); juiceCast(e, b); if (k === 'proj') { if (e.isBoss && e.bossFireball) e.bossFireball(); else proj(e, b); } }
  } else if (s === 'release') { glow(e, b, Math.max(0, 1 - t / 0.3)); if (t >= dur(b, 'release')) { set(e, b.cur && b.cur.k === 'pattern' ? 'idle' : 'recover'); b.cur = null; } }
  else if (s === 'crouch') { // dash prep: low, blade back, glint; the line is locked when it starts
    if (!b.glinted) { b.glinted = true; glint(e, b); b.aim = { x: dx / (dist || 1), z: dz / (dist || 1), d: Math.min(16, dist + 2) }; e.faceTo(tgt.pos.x, tgt.pos.z, 1); teleLine(e, b, b.aim, b.aim.d, 1.3); }
    if (Math.random() < 0.4 * qual()) g.fx.dust(V1.set(e.pos.x, e.pos.y + 0.1, e.pos.z));
    teleTick(e, b, t / dur(b, 'crouch'));
    if (t >= dur(b, 'crouch')) { set(e, 'dash'); b.hit = false; clearTele(b); D.sfx.dodge(); swingArc(e, b); }
  } else if (s === 'dash') {
    const a = b.aim || { x: Math.sin(e.yaw), z: Math.cos(e.yaw), d: 8 }; const v = a.d / dur(b, 'dash'); vx = a.x * v; vz = a.z * v;
    if (Math.random() < 0.8 * qual()) g.fx.emit(V1.set(e.pos.x, e.pos.y + 1, e.pos.z), { n: 2, color: b.col, color2: 0xffffff, speed: 0.6, life: 0.35, size: 0.7, sizeEnd: 0.1 });
    if (!b.hit && Math.hypot(pl.pos.x - e.pos.x, pl.pos.z - e.pos.z) < 1.5 + (pl.bodyR || 0) && Math.abs(pl.pos.y - e.pos.y) < 1.8) { b.hit = true; D.applyHit(g, pl, { dmg: e.dmg * 1.5 * tune('dmg'), from: e, knock: 9, kind: 'melee' }); }
    if (t >= dur(b, 'dash')) { set(e, 'recover'); b.cur = null; }
  } else if (s === 'beamc') { // big bosses: hands drawn back to the hip, a growing charge, the line on the ground locks after 0.45 s
    const L = 20; if (t < 0.45) { e.faceTo(tgt.pos.x, tgt.pos.z, dt * 5); b.aim = { x: Math.sin(e.yaw), z: Math.cos(e.yaw), d: L }; teleLine(e, b, b.aim, L, 2.4); }
    glow(e, b, Math.min(1, t / dur(b, 'beamc')) * 1.4); teleTick(e, b, t / dur(b, 'beamc'));
    if (Math.random() < 0.5 * qual()) g.fx.emit(V1.set(e.pos.x + (Math.random() - 0.5) * 2, e.pos.y + 0.3 + Math.random(), e.pos.z + (Math.random() - 0.5) * 2), { n: 1, color: b.col, speed: 0.5, up: 2, life: 0.4, size: 0.5 });
    if (t >= dur(b, 'beamc')) { set(e, 'beam'); clearTele(b); beamFire(e, b); juiceCast(e, b); }
  } else if (s === 'beam') { if (t >= dur(b, 'beam')) { set(e, 'recover'); b.cur = null; } }
  else if (s === 'block') { e.blocking = true; e.faceTo(pl.pos.x, pl.pos.z, dt * 10); if (t > 0.6) { e.blocking = false; set(e, 'idle'); } }
  else if (s === 'dodge') { const d = e.dodgeDir || V2.set(0, 0, 0); vx = d.x * 13; vz = d.z * 13; if (t > 0.3) set(e, 'idle'); }
  else if (s === 'throw') { if (t > 0.3) set(e, 'idle'); }
  else { // neutral: approach, circle/strafe, pick the next move
    const r = react(e, b, pl, dist); if (!r) {
      if (e.isBoss && e.bossSubstitute && (e.subUsed || 0) < 2 && e.hp < e.maxHp * ((e.subUsed || 0) === 0 ? 0.66 : 0.33)) { e.subUsed = (e.subUsed || 0) + 1; e.bossSubstitute(); b.n = 0; b.len = 3; b.type = 'slashR'; b.glinted = false; b.st = e.state; }
      else {
        e.faceTo(tgt.pos.x, tgt.pos.z, dt * 8); const f = e.forward(V1); const sp = e.speed * (e.inWater ? 0.6 : 1);
        const hidden = (e.model && e.model.root && !e.model.root.visible && dist < 60) || e.splitHide || e.ckFly || e.ckBurrow; // burrowed / flying / split: no attacks from nowhere
        if (b.gap <= 0 && !tgt.decoy && !hidden && choose(e, b, dist, reach)) { /* started a move */ }
        else if (dist > 7) { vx = f.x * sp; vz = f.z * sp; set(e, 'run'); }
        else if (dist > reach) { const a = dist > 4 ? 0.75 : 0.35; vx = f.x * sp * a + f.z * e.strafe * 2.2; vz = f.z * sp * a - f.x * e.strafe * 2.2; set(e, 'run'); if (Math.random() < dt * 0.4) e.strafe *= -1; }
        else { vx = f.z * e.strafe * 2.2 - f.x * 0.8; vz = -f.x * e.strafe * 2.2 - f.z * 0.8; set(e, 'run'); if (Math.random() < dt * 0.5) e.strafe *= -1; } // circle just outside your reach
      }
    }
  }
  e.blocking = e.state === 'block';
  e.speedNow = Math.hypot(vx, vz);
  for (const o of g.enemies) if (o !== e && !o.dead) { const ox = e.pos.x - o.pos.x, oz = e.pos.z - o.pos.z, od = Math.hypot(ox, oz); if (od < 1.1 && od > 0.01) { vx += ox / od * 2; vz += oz / od * 2; } }
  e.physics(dt, vx, vz); b.lastHp = e.hp; return true;
}
function external(e, b) {
  const s = e.state; b.st = s; b.glinted = false;
  if (s === 'windup') { b.n = 0; b.len = 3; b.type = 'slashR'; } // e.g. Kurogane's substitution, the Echo's blink: a combo out of it
  else if (s === 'cast') { b.cur = { k: 'ext' }; b.hit = false; } // e.g. Rin's fireball cast: play it with the hand-sign pose
  else if (s === 'attack') { b.hit = false; }
  else if (!NEUTRAL.has(s) && !['hurt', 'block', 'dodge', 'throw', 'stunned'].includes(s)) { b.st = 'idle'; e.setState('idle'); }
  if (s !== 'cast') b.cur = null; clearTele(b);
}
function react(e, b, pl, dist) { // the old block / side-dodge reaction to your swings, a little rarer
  if (b.react > 0 || dist > 3.2 || !(pl.state.startsWith('light') || pl.state === 'heavy') || pl.t > 0.08 || e.dodgeCD > 0) return false;
  b.react = 0.6; const r = Math.random();
  if (r < 0.18) { set(e, 'block'); e.dodgeCD = 1.4; return true; }
  if (r < 0.34) { const f = e.forward(V1); e.dodgeDir = (e.dodgeDir || new T.Vector3()).set(f.z * e.strafe, 0, -f.x * e.strafe); set(e, 'dodge'); e.invulnT = 0.3; e.dodgeCD = 2.2; D.sfx.dodge(); return true; }
  return false;
}
function choose(e, b, dist, reach) {
  const ok = []; let tot = 0;
  if (b.jgap <= 0) for (const k of b.kit) { const J = JK[k]; if (near(b, k) && dist >= J.min && dist <= J.max) { ok.push(k); tot += J.w; } }
  const melee = dist <= reach + 0.6 && e.atkCD <= 0; if (melee) { ok.push('melee'); tot += 3; }
  if (!ok.length) return false; let r = Math.random() * tot, k = ok[0]; for (const x of ok) { r -= x === 'melee' ? 3 : JK[x].w; if (r <= 0) { k = x; break; } }
  const cdm = tune('cd') * (b.p2 ? 0.75 : 1);
  if (k === 'melee') { b.n = 0; b.len = b.big ? (Math.random() < 0.6 ? 3 : 2) : (Math.random() < 0.35 ? 3 : 2); startSwing(e, b); return true; }
  b.cd[k] = JK[k].cd * cdm; b.jgap = (b.own ? 4 : 2.6) * cdm; b.cur = { k }; b.glinted = false; b.hit = false;
  if (k === 'dash') { set(e, 'crouch'); return true; }
  if (k === 'beam') { set(e, 'beamc'); return true; }
  if (k === 'stars') { set(e, 'throw'); glint(e, b); e.throwStars && e.throwStars(); b.gap = 0.8; return true; }
  set(e, 'cast'); glint(e, b); D.sfx.fire && k === 'proj' && b.el === 'fire' && D.sfx.fire();
  if (k === 'nova') { b.tele = tele(e, b, e.pos.x, e.pos.z, 4.6); }
  return true;
}
function startSwing(e, b) { b.type = b.n === b.len - 1 && b.len === 3 ? 'slam' : b.n % 2 ? 'slashL' : 'slashR'; b.glinted = false; b.hit = false; e.setState('attack'); set(e, 'windup'); }
function endCombo(e, b) { b.n = 0; set(e, 'recover'); const cdm = tune('cd') * (b.p2 ? 0.75 : 1); e.atkCD = (1.0 + Math.random() * 0.7) * cdm; b.gap = (0.5 + Math.random() * 0.5) * cdm; }
function phase2(e, b) {
  b.p2 = true; e.speed = (b.baseSpeed || e.speed) * 1.15; const g = e.game;
  if (!b.own) { D.bus.emit('toast', { text: `${e.name || 'The boss'} is enraged!`, kind: 'boss' }); g.shake && g.shake(0.35); D.sfx.boom && D.sfx.boom(); }
  ring(g, e.pos.x, e.pos.y + 0.1, e.pos.z, b.col, 0.4, 5, 0.6);
  if (e.model && typeof document !== 'undefined') { const a = sprite(b.col, 2.6, 0.32); a.position.y = 1.2; e.model.root.add(a); b.aura = a; }
}
function hurt(e, hit) { // returns true when the brain owns the reaction (the base onHurt is skipped)
  const b = e._bai; if (!b || !e.aggro || e.dead) return false;
  const dmg = Math.max(0, b.lastHp - e.hp); b.lastHp = e.hp; b.fl = 1; if (b.poiseT <= 0) { b.poise = 0; b.poiseT = 4; } b.poise += dmg;
  const s = e.state; if (s !== b.st) return false; // stunned / bound by a jutsu: leave it to the old code
  const armored = s === 'attack' || s === 'dash' || s === 'beam' || s === 'release' || s === 'stagger';
  const heavy = dmg >= e.maxHp * 0.07 || hit.launch || (hit.crit && dmg >= e.maxHp * 0.04) || hit.kind === 'heavy';
  if (!armored && b.stagCD <= 0 && (heavy || b.poise >= e.maxHp * 0.16)) { // poise break: interrupts wind-ups and casts (a nova's circle vanishes)
    b.poise = 0; b.stagCD = 6; b.cur = null; b.n = 0; clearTele(b); set(e, 'stagger'); e.atkCD = Math.max(e.atkCD, 0.6); D.bus.emit('dmg', { pos: V1.set(e.pos.x, e.pos.y + 2.4, e.pos.z).clone(), text: 'Stagger!', kind: 'crit' }); return true; }
  if (NEUTRAL.has(s) || s === 'recover' || s === 'follow') { if (s === 'follow') b.n = 0; set(e, 'hurt'); }
  else if (!b.big && (s === 'windup' || s === 'cast' || s === 'crouch')) { b.n = 0; b.cur = null; clearTele(b); set(e, 'hurt'); } // smaller bosses can be interrupted
  return true; // wind-ups / casts flinch (overlay) but keep going: super armor, the boss still reads hits
}
const inCone = (e, o, reach, cos) => { const dx = o.pos.x - e.pos.x, dz = o.pos.z - e.pos.z, d = Math.hypot(dx, dz); if (d > reach || Math.abs(o.pos.y - e.pos.y) > 1.8) return false; if (d < 0.6) return true; return (dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw)) / d > cos; };

// ---------------- jutsu ----------------
function juiceCast(e, b) { try { const J = e.game.juice || (typeof window !== 'undefined' && window.SL && window.SL.juice); if (J && J.rcast) J.rcast(e, b.jid || 'fireball'); else if (J && J.cast) J.cast(e, b.jid); } catch (er) { warn(er); } }
function proj(e, b) {
  const g = e.game, pl = g.player; const dir = V2.set(pl.pos.x - e.pos.x, pl.pos.y - e.pos.y, pl.pos.z - e.pos.z).normalize();
  const mesh = D.sphereFx(b.col, 0.6); mesh.add(D.sphereFx(0xffffff, 0.32, 1)); const col = b.col, dmg = e.dmg * 1.4 * tune('dmg');
  D.spawnProjectile(g, { pos: V3.set(e.pos.x, e.pos.y + 1.4, e.pos.z).addScaledVector(dir, 1), vel: dir.clone().multiplyScalar(17), team: 'enemy', dmg: 0, radius: 0.8, life: 1.8, mesh, from: e,
    onHit: (pr) => { pr.life = 0; }, trail: (pr) => { if (Math.random() < qual()) g.fx.emit(pr.pos, { n: 2, color: col, color2: 0xffffff, speed: 0.8, life: 0.4, size: 0.6, sizeEnd: 0.1 }); },
    onEnd: (pr) => { D.sfx.boom(); g.fx.emit(pr.pos, { n: Math.round(26 * qual()), color: col, color2: 0xffffff, speed: 6, life: 0.6, size: 0.9, sizeEnd: 0.1 }); g.shake && g.shake(0.25); ring(g, pr.pos.x, pr.pos.y, pr.pos.z, col, 0.3, 3.4, 0.35);
      if (!g.player.dead && g.player.pos.distanceTo(pr.pos) < 3.4) D.applyHit(g, g.player, { dmg, from: e, knock: 9, kind: 'jutsu', el: b.el }); } });
}
function novaHit(e, b) {
  const g = e.game, pl = g.player, R = b.tele ? b.tele.r : 4.6; const cx = b.tele ? b.tele.x : e.pos.x, cz = b.tele ? b.tele.z : e.pos.z; clearTele(b);
  g.shake && g.shake(0.45); D.sfx.boom(); ring(g, cx, e.pos.y + 0.12, cz, b.col, 0.5, R, 0.5); ring(g, cx, e.pos.y + 0.2, cz, 0xffffff, 0.3, R * 0.7, 0.35);
  g.fx.emit(V1.set(cx, e.pos.y + 0.3, cz), { n: Math.round(40 * qual()), color: b.col, color2: 0xffffff, speed: 8, up: 1.5, life: 0.6, size: 0.8, sizeEnd: 0.1, drag: 3 });
  if (!pl.dead && Math.hypot(pl.pos.x - cx, pl.pos.z - cz) < R + (pl.bodyR || 0) && pl.pos.y - e.pos.y < 2.2) D.applyHit(g, pl, { dmg: e.dmg * 1.6 * tune('dmg'), from: e, knock: 12, launch: 6, kind: 'jutsu', el: b.el });
}
function beamFire(e, b) {
  const g = e.game, pl = g.player, a = b.aim || { x: Math.sin(e.yaw), z: Math.cos(e.yaw), d: 20 }, L = a.d; g.shake && g.shake(0.4); D.sfx.spiral ? D.sfx.spiral() : D.sfx.boom();
  if (typeof document !== 'undefined') { const grp = new T.Group(); grp.position.set(e.pos.x, e.pos.y + 1.25, e.pos.z); grp.rotation.y = Math.atan2(a.x, a.z);
    const o = new T.Mesh(P.bg0 = new T.CylinderGeometry(0.55, 0.55, 1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), new T.MeshBasicMaterial({ color: b.col, transparent: true, opacity: 0.75, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    const c = new T.Mesh(P.bg0.clone(), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false })); c.scale.set(0.45, 0.45, 1);
    o.scale.z = L; c.scale.z = L; grp.add(o, c); g.fx.addMesh(grp, TIME.beam, (m, t) => { const k = 1 - t / TIME.beam; o.material.opacity = 0.75 * k; c.material.opacity = 0.9 * k; const w = 1 + Math.sin(t * 60) * 0.08; o.scale.x = o.scale.y = w * (0.6 + 0.4 * k); });
    for (let i = 0; i < Math.round(10 * qual()); i++) { const d = Math.random() * L; g.fx.emit(V1.set(e.pos.x + a.x * d, e.pos.y + 1.25, e.pos.z + a.z * d), { n: 2, color: b.col, color2: 0xffffff, speed: 2, life: 0.45, size: 0.7, sizeEnd: 0.1 }); } }
  const px = pl.pos.x - e.pos.x, pz = pl.pos.z - e.pos.z, along = px * a.x + pz * a.z, side = Math.abs(px * a.z - pz * a.x);
  if (!pl.dead && along > 0 && along < L && side < 1.3 + (pl.bodyR || 0) && Math.abs(pl.pos.y - e.pos.y) < 2.5) D.applyHit(g, pl, { dmg: e.dmg * 2 * tune('dmg'), from: e, knock: 14, kind: 'jutsu', el: b.el });
}
function slamFx(e, b) { const g = e.game, f = e.forward(V1); const x = e.pos.x + f.x * 1.6, z = e.pos.z + f.z * 1.6; ring(g, x, e.pos.y + 0.1, z, 0xffffff, 0.3, 2.4, 0.3); g.fx.dust(V2.set(x, e.pos.y + 0.1, z)); g.shake && g.shake(0.15); }

// ---------------- visuals (pooled) ----------------
function sprite(color, s, op) { const m = new T.Sprite(new T.SpriteMaterial({ map: D.softDot ? D.softDot() : null, color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false })); m.scale.setScalar(s); return m; }
function starTex() { if (P.star) return P.star; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.beginPath(); x.moveTo(32, 0); x.lineTo(36, 28); x.lineTo(64, 32); x.lineTo(36, 36); x.lineTo(32, 64); x.lineTo(28, 36); x.lineTo(0, 32); x.lineTo(28, 28); x.closePath(); x.fill(); return (P.star = new T.CanvasTexture(c)); }
function hands(e, b) { // a glow sprite in each hand + a glint star on the blade (made once per boss, on its rig)
  if (b.hd || typeof document === 'undefined' || !e.model || !e.model.parts || !e.model.parts.armR) return b.hd; const pr = e.model.parts;
  const mk = (arm) => { const s = sprite(b.col, 0.9, 0); s.position.set(0, -0.4, 0.05); arm.el.add(s); return s; };
  const gl = new T.Sprite(new T.SpriteMaterial({ map: starTex(), color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, depthTest: false })); gl.scale.setScalar(0.01); gl.renderOrder = 20;
  pr.armR.el.add(gl); gl.position.set(0, -0.56, 0.07);
  const gL = gl.clone(); gL.material = gl.material.clone(); pr.armL.el.add(gL); gL.position.set(0, -0.45, 0.04);
  return (b.hd = { L: mk(pr.armL), R: mk(pr.armR), gl, gL, g: 0, gt: 9, gw: 0 });
}
function glow(e, b, k) { const h = hands(e, b); if (h) h.gw = Math.max(h.gw, k); }
function glint(e, b) { const h = hands(e, b); if (h) { h.gt = 0; h.gleft = b.type === 'slashL'; } const g = e.game; if (D.synth && g.player && g.player.pos.distanceTo(e.pos) < 40) { D.synth.tone('triangle', 2600, 3200, 0.16, 0.07); D.synth.tone('sine', 4200, 4000, 0.1, 0.04, 0.02); } }
function arcs(scene) { // 6 shared swing-arc meshes (horizontal and vertical variants)
  if (P.arcs && P.arcScene === scene) return P.arcs; P.arcScene = scene;
  const gH = P.gH || (P.gH = new T.RingGeometry(1.1, 2.5, 24, 1, -Math.PI / 2 - 1.25, 2.5)), gV = P.gV || (P.gV = new T.RingGeometry(1.0, 2.3, 24, 1, -0.8, 2.9));
  P.arcs = []; for (let i = 0; i < 6; i++) { const grp = new T.Group(), tilt = new T.Group(); grp.add(tilt); const mat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    const h = new T.Mesh(gH, mat); h.rotation.x = -Math.PI / 2; const v = new T.Mesh(gV, mat); v.rotation.y = -Math.PI / 2; tilt.add(h, v); grp.visible = false; scene.add(grp); P.arcs.push({ grp, tilt, h, v, mat, t: 9, life: 0.24 }); }
  return P.arcs;
}
function swingArc(e, b) {
  if (typeof document === 'undefined') return; const A = arcs(e.game.scene); const a = A.find(x => x.t >= x.life) || A[0]; a.t = 0; a.life = b.cur && b.cur.k === 'dash' ? 0.3 : 0.24;
  const sc = e.model && e.model.root ? e.model.root.scale.x : 1; a.grp.position.set(e.pos.x, e.pos.y + 1.15 * sc, e.pos.z); a.grp.rotation.set(0, e.yaw, 0); a.grp.scale.setScalar(sc);
  const vert = b.type === 'slam' && !(b.cur && b.cur.k === 'dash'); a.h.visible = !vert; a.v.visible = vert; a.tilt.rotation.z = vert ? 0 : b.type === 'slashL' ? -0.35 : 0.35; a.mat.color.setHex(b.col).lerp(V3.set(1, 1, 1), 0.55); a.grp.visible = true;
}
function ring(g, x, y, z, color, r0, r1, life) { if (typeof document === 'undefined' || !g.fx || !g.fx.addMesh) return; const m = new T.Mesh(new T.RingGeometry(0.86, 1, 32), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.scale.setScalar(r0); g.fx.addMesh(m, life, (o, t) => { const k = t / life; o.scale.setScalar(r0 + (r1 - r0) * (1 - (1 - k) * (1 - k))); o.material.opacity = 0.85 * (1 - k); }); }
function teleMesh(scene) { // pooled red ground telegraphs: an edge ring + a fill that grows until the hit
  P.tl = P.tl && P.tlScene === scene ? P.tl : (P.tlScene = scene, []); let t = P.tl.find(x => !x.on); if (t) return t;
  const grp = new T.Group(); const red = (op) => new T.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); // above road / plaza decals
  const edge = new T.Mesh(P.ringG2 || (P.ringG2 = new T.RingGeometry(0.93, 1, 48)), red(0.9)), base = new T.Mesh(P.discG || (P.discG = new T.CircleGeometry(1, 40)), red(0.16)), fill = new T.Mesh(P.discG, red(0.32));
  const strip = new T.Mesh(P.stripG || (P.stripG = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0)), red(0.2)), sfill = new T.Mesh(P.stripG, red(0.38));
  for (const m of [edge, base, fill, strip, sfill]) { m.rotation.x = m === strip || m === sfill ? Math.PI / 2 : -Math.PI / 2; m.renderOrder = 3; grp.add(m); } // strips run forward (+z), toward the target
  t = { grp, edge, base, fill, strip, sfill, on: false }; grp.visible = false; scene.add(grp); P.tl.push(t); return t;
}
function tele(e, b, x, z, r) { clearTele(b); const o = { x, z, r, line: false }; if (typeof document !== 'undefined' && e.game.scene) { const m = teleMesh(e.game.scene); m.on = true; o.m = m; m.grp.visible = true; m.grp.position.set(x, e.pos.y + 0.07, z); // the boss's own floor (village paving and clan ledges sit above the terrain) m.grp.rotation.set(0, 0, 0);
  for (const k of ['edge', 'base', 'fill']) { m[k].visible = true; m[k].scale.setScalar(r); } m.strip.visible = m.sfill.visible = false; m.fill.scale.setScalar(0.01); } return o; }
function teleLine(e, b, a, L, w) { if (!b.tele || !b.tele.line) { clearTele(b); b.tele = { line: true, x: e.pos.x, z: e.pos.z, r: 0 }; if (typeof document !== 'undefined' && e.game.scene) { const m = teleMesh(e.game.scene); m.on = true; b.tele.m = m; for (const k of ['edge', 'base', 'fill']) m[k].visible = false; m.strip.visible = m.sfill.visible = true; } }
  const m = b.tele.m; if (!m) return; m.grp.visible = true; m.grp.position.set(e.pos.x, e.pos.y + 0.07, e.pos.z); m.grp.rotation.set(0, Math.atan2(a.x, a.z), 0); m.strip.scale.set(w, L, 1); m.sfill.scale.set(w, 0.01, 1); b.tele.L = L; b.tele.w = w; }
function teleTick(e, b, k) { const o = b.tele; if (!o || !o.m) return; k = Math.max(0.01, Math.min(1, k)); if (o.line) o.m.sfill.scale.set(o.w, o.L * k, 1); else { o.m.fill.scale.setScalar(o.r * k); o.m.edge.material.opacity = 0.6 + 0.4 * Math.abs(Math.sin(k * 14)); } }
function clearTele(b) { if (b.tele && b.tele.m) { b.tele.m.on = false; b.tele.m.grp.visible = false; } b.tele = null; }
function tick(dt, g) { // shared pools: swing arcs fade (once per frame)
  const fr = typeof document !== 'undefined' && document.timeline ? document.timeline.currentTime : null; if (fr != null) { if (fr === P.fr) return; P.fr = fr; } // once per frame
  if (P.arcs) for (const a of P.arcs) { if (a.t >= a.life) { a.grp.visible = false; continue; } a.t += Math.min(dt, 0.05); const k = Math.min(1, a.t / a.life); a.mat.opacity = 0.95 * (1 - k) * (1 - k); const s = 0.85 + 0.3 * k; a.tilt.scale.setScalar(s); if (k >= 1) a.grp.visible = false; } }

// ---------------- poses (written after the base animate) ----------------
const J = ['lA', 'lAz', 'lE', 'rA', 'rAz', 'rE', 'tw', 'tilt', 'lL', 'rL', 'lK', 'rK', 'hX', 'by', 'roll'];
const LEG = new Set(['lL', 'rL', 'lK', 'rK', 'by']);
const Z = { lA: 0, lAz: 0, lE: 0, rA: 0, rAz: 0, rE: 0, tw: 0, tilt: 0, lL: 0, rL: 0, lK: 0, rK: 0, hX: 0, by: 0, roll: 0 };
const POSE = { // targets by state (+ variant); radians, by = body height offset (m). Blocky rig: +lAz / −rAz swing an arm inward (across the body), the other sign outward
  stance: { lA: -0.85, lAz: 0.15, lE: -1.35, rA: -0.55, rAz: -0.2, rE: -1.0, tw: 0.15, tilt: 0.12, lL: 0.32, rL: -0.3, lK: 0.45, rK: 0.4, hX: 0.05, by: -0.06 },
  wind_slashR: { lA: -0.9, lAz: 0.2, lE: -1.3, rA: -2.0, rAz: 1.15, rE: -0.9, tw: 0.8, tilt: -0.08, lL: 0.4, rL: -0.45, lK: 0.55, rK: 0.3, hX: -0.05, by: -0.08 },
  wind_slashL: { rA: -0.9, rAz: -0.2, rE: -1.3, lA: -2.0, lAz: -1.15, lE: -0.9, tw: -0.8, tilt: -0.08, rL: 0.4, lL: -0.45, rK: 0.55, lK: 0.3, hX: -0.05, by: -0.08 },
  wind_slam: { lA: -2.95, lAz: 0.3, lE: -0.45, rA: -2.95, rAz: -0.3, rE: -0.45, tw: 0, tilt: -0.28, lL: 0.25, rL: -0.25, lK: 0.25, rK: 0.25, hX: -0.25, by: 0.04 },
  hit_slashR: { lA: -0.4, lAz: -0.3, lE: -0.9, rA: -1.45, rAz: -0.95, rE: -0.15, tw: -0.95, tilt: 0.28, lL: -0.65, rL: 0.5, lK: 0.6, rK: 0.25, hX: 0.05, by: -0.1 },
  hit_slashL: { rA: -0.4, rAz: 0.3, rE: -0.9, lA: -1.45, lAz: 0.95, lE: -0.15, tw: 0.95, tilt: 0.28, rL: -0.65, lL: 0.5, rK: 0.6, lK: 0.25, hX: 0.05, by: -0.1 },
  hit_slam: { lA: -0.75, lAz: 0.1, lE: -0.1, rA: -0.75, rAz: -0.1, rE: -0.1, tw: 0, tilt: 0.6, lL: -0.55, rL: -0.3, lK: 1.0, rK: 0.9, hX: 0.25, by: -0.26 },
  recover: { lA: 0.15, lAz: -0.15, lE: -0.45, rA: 0.15, rAz: 0.15, rE: -0.45, tw: 0, tilt: 0.3, lL: 0.2, rL: -0.2, lK: 0.35, rK: 0.35, hX: 0.2, by: -0.07 },
  sign: { lA: -1.25, lAz: 0.45, lE: -1.5, rA: -1.25, rAz: -0.45, rE: -1.5, tw: 0, tilt: 0.06, lL: 0.15, rL: -0.15, lK: 0.25, rK: 0.25, hX: 0.12, by: -0.04 },
  nova: { lA: -2.9, lAz: 0.55, lE: -0.2, rA: -2.9, rAz: -0.55, rE: -0.2, tw: 0, tilt: -0.22, lL: 0.3, rL: -0.3, lK: 0.3, rK: 0.3, hX: -0.35, by: 0.05 },
  thrust: { lA: -1.55, lAz: 0.18, lE: -0.05, rA: -1.55, rAz: -0.18, rE: -0.05, tw: 0, tilt: 0.16, lL: -0.45, rL: 0.4, lK: 0.35, rK: 0.2, hX: 0, by: -0.06 },
  smash: { lA: -0.35, lAz: -0.6, lE: -0.1, rA: -0.35, rAz: 0.6, rE: -0.1, tw: 0, tilt: 0.62, lL: -0.6, rL: -0.6, lK: 1.15, rK: 1.15, hX: 0.3, by: -0.3 },
  crouch: { lA: -0.85, lAz: 0.25, lE: -1.1, rA: 0.95, rAz: 0.35, rE: -0.3, tw: 0.5, tilt: 0.7, lL: -0.95, rL: 0.45, lK: 1.25, rK: 1.15, hX: -0.2, by: -0.32 },
  dash: { lA: 1.2, lAz: 0.2, lE: -0.3, rA: -1.6, rAz: 0.35, rE: -0.05, tw: -0.5, tilt: 0.85, lL: -1.0, rL: 0.9, lK: 0.35, rK: 1.0, hX: -0.3, by: -0.12 },
  beamc: { lA: 0.35, lAz: 0.7, lE: -1.5, rA: 0.45, rAz: 0.1, rE: -1.4, tw: 0.75, tilt: 0.12, lL: 0.5, rL: -0.55, lK: 0.6, rK: 0.5, hX: 0, by: -0.15 },
  beam: { lA: -1.6, lAz: 0.2, lE: 0, rA: -1.6, rAz: -0.2, rE: 0, tw: -0.1, tilt: 0.12, lL: -0.55, rL: 0.55, lK: 0.5, rK: 0.4, hX: 0, by: -0.12 },
  hurt: { lA: 0.4, lAz: -0.35, lE: -0.7, rA: 0.4, rAz: 0.35, rE: -0.7, tw: 0.2, tilt: -0.45, lL: 0.25, rL: -0.1, lK: 0.3, rK: 0.15, hX: -0.45, by: -0.02 },
  stagger: { lA: 0.3, lAz: -0.75, lE: -0.25, rA: 0.15, rAz: 0.75, rE: -0.25, tw: 0, tilt: -0.3, lL: 0.45, rL: -0.35, lK: 0.6, rK: 0.7, hX: 0.35, by: -0.14 },
};
export function poseFor(s, b, t, aggro, speed) { // → [target pose, weight]
  if (s === 'windup') return [POSE['wind_' + b.type], 1]; if (s === 'attack') return [POSE['hit_' + b.type], 1]; if (s === 'follow') return [POSE['hit_' + b.type], 1];
  if (s === 'recover') return [POSE.recover, 1]; if (s === 'hurt') return [POSE.hurt, 1]; if (s === 'stagger') return [POSE.stagger, 1];
  if (s === 'cast') { const k = b.cur && b.cur.k; return [k === 'nova' && t > 0.25 ? POSE.nova : POSE.sign, 1]; }
  if (s === 'release') { const k = b.cur && b.cur.k; return [k === 'nova' ? POSE.smash : POSE.thrust, 1]; }
  if (s === 'crouch') return [POSE.crouch, 1]; if (s === 'dash') return [POSE.dash, 1]; if (s === 'beamc') return [POSE.beamc, 1]; if (s === 'beam') return [POSE.beam, 1];
  if (aggro && (s === 'idle' || s === 'run') && speed < 4.5) return [POSE.stance, 0.6]; return [Z, 0];
}
function pose(e, dt) {
  const b = e._bai, M = e.model; if (!b || !M || !M.parts || !M.parts.armR) return; const pr = M.parts, body = M.body || pr.body, s = e.state, t = e.t;
  tick(dt, e.game); const h = hands(e, b);
  if (h) { h.gt += dt; const gk = h.gt < 0.2 ? Math.sin(h.gt / 0.2 * Math.PI) : 0; const G = h.gleft ? h.gL : h.gl; const O = h.gleft ? h.gl : h.gL; G.material.opacity = gk; G.scale.setScalar(0.05 + gk * 1.25); G.material.rotation = h.gt * 6; O.material.opacity = 0; O.scale.setScalar(0.01);
    h.g += ((h.gw || 0) - h.g) * Math.min(1, dt * 12); h.gw = 0; const pulse = 1 + Math.sin(performance.now() / 50) * 0.12 * h.g; for (const sp of [h.L, h.R]) { sp.material.opacity = Math.min(0.95, h.g * 0.9); sp.scale.setScalar((0.35 + h.g * 0.9) * pulse); } }
  if (s === 'dead') return deathPose(e, b, pr, body, t);
  if (b.aura) b.aura.material.opacity = 0.22 + Math.sin(performance.now() / 160) * 0.08;
  const [tg, w] = e.aggro ? poseFor(s, b, t, e.aggro, e.speedNow || 0) : [Z, 0]; const fast = s === 'attack' || s === 'dash' || s === 'release' || s === 'beam';
  const rate = fast ? 34 : s === 'windup' || s === 'crouch' ? 13 : s === 'follow' ? 9 : 11; const pj = b.pj;
  b.w += (w - b.w) * Math.min(1, dt * (w > b.w ? 16 : 6)); if (b.w < 0.01 && w === 0) { for (const k of J) pj[k] = undefined; return; }
  const cur = { lA: pr.armL.sh.rotation.x, lAz: pr.armL.sh.rotation.z, lE: pr.armL.el.rotation.x, rA: pr.armR.sh.rotation.x, rAz: pr.armR.sh.rotation.z, rE: pr.armR.el.rotation.x, tw: pr.torso ? pr.torso.rotation.y : 0,
    tilt: body ? body.rotation.x : 0, lL: pr.legL.hp.rotation.x, rL: pr.legR.hp.rotation.x, lK: pr.legL.kn.rotation.x, rK: pr.legR.kn.rotation.x, hX: pr.head ? pr.head.rotation.x : 0, by: body ? body.position.y : 0, roll: body ? body.rotation.z : 0 };
  const extra = { ...Z }; // live wobble on top of the targets
  if (s === 'stagger') { extra.tilt = Math.sin(t * 9) * 0.14; extra.roll = Math.sin(t * 6.5) * 0.18; extra.hX = Math.sin(t * 5) * 0.12; }
  if (s === 'recover') { extra.by = Math.sin(t * 9) * 0.025; extra.tilt = Math.sin(t * 9) * 0.04; }
  if (s === 'cast' && !(b.cur && b.cur.k === 'nova' && t > 0.25)) { const q = Math.floor(t / 0.15) % 3; extra.lAz = [0, 0.18, -0.12][q]; extra.rAz = -extra.lAz; extra.lE = [0, 0.25, -0.2][q]; extra.rE = extra.lE; extra.lA = [0, -0.25, 0.15][q]; extra.rA = extra.lA; }
  if (s === 'beam') { extra.lA = extra.rA = Math.sin(t * 50) * 0.05; }
  if (s === 'idle' || s === 'run') { extra.by = Math.sin(performance.now() / 380) * 0.02; }
  extra.tilt -= b.fl * 0.3; extra.hX -= b.fl * 0.35; // hit flinch overlay (also under super armor)
  for (const k of J) { const v = (tg[k] || 0) + extra[k]; if (pj[k] === undefined) pj[k] = cur[k]; pj[k] += (v - pj[k]) * Math.min(1, dt * rate); }
  const walk = tg === POSE.stance && (e.speedNow || 0) > 0.5; // strafing: the base walk cycle keeps the legs
  const mix = (k) => walk && LEG.has(k) ? cur[k] : cur[k] + (pj[k] - cur[k]) * b.w;
  pr.armL.sh.rotation.x = mix('lA'); pr.armL.sh.rotation.z = mix('lAz'); pr.armL.el.rotation.x = mix('lE'); pr.armR.sh.rotation.x = mix('rA'); pr.armR.sh.rotation.z = mix('rAz'); pr.armR.el.rotation.x = mix('rE');
  pr.legL.hp.rotation.x = mix('lL'); pr.legR.hp.rotation.x = mix('rL'); pr.legL.kn.rotation.x = mix('lK'); pr.legR.kn.rotation.x = mix('rK');
  if (pr.torso) pr.torso.rotation.y = mix('tw'); if (pr.head) pr.head.rotation.x = mix('hX'); if (body) { body.rotation.x = mix('tilt'); body.position.y = mix('by'); body.rotation.z = mix('roll'); }
  if (pr.kunai) pr.kunai.visible = pr.kunai.visible || s === 'windup' || s === 'attack' || s === 'follow' || s === 'crouch' || s === 'dash';
}
function deathPose(e, b, pr, body, t) { // knees buckle, then a fall back with the arms flung out (the base sink starts at 1.6 s)
  clearTele(b);
  if (b.hd) { b.hd.L.material.opacity = b.hd.R.material.opacity = 0; } if (b.aura) b.aura.visible = false; if (!body) return;
  const k1 = Math.min(1, t / 0.35), k2 = Math.max(0, Math.min(1, (t - 0.35) / 0.45)), e2 = k2 * k2 * (3 - 2 * k2);
  pr.legL.hp.rotation.x = -0.9 * k1 * (1 - e2) + 0.3 * e2; pr.legR.hp.rotation.x = -0.6 * k1 * (1 - e2) - 0.2 * e2; pr.legL.kn.rotation.x = 1.5 * k1 * (1 - e2) + 0.3 * e2; pr.legR.kn.rotation.x = 1.2 * k1 * (1 - e2) + 0.5 * e2;
  pr.armL.sh.rotation.x = -0.4 * k1 - 1.4 * e2; pr.armR.sh.rotation.x = -0.4 * k1 - 1.2 * e2; pr.armL.sh.rotation.z = -0.3 - 0.9 * e2; pr.armR.sh.rotation.z = 0.3 + 0.9 * e2;
  if (pr.head) pr.head.rotation.x = 0.4 * k1 * (1 - e2) - 0.3 * e2;
  body.rotation.x = 0.35 * k1 * (1 - e2) - (Math.PI / 2) * e2; body.position.y = -0.38 * k1 * (1 - e2) + 0.2 * e2; body.rotation.z = 0.25 * e2;
}

const API = { update: (e, dt) => { try { return update(e, dt); } catch (er) { warn(er); return false; } }, hurt: (e, h) => { try { return hurt(e, h); } catch (er) { warn(er); return false; } }, tick, isBossy, TUNE, TIME, poseFor, adopt };

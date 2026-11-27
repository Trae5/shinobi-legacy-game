// v1.120.28t the clan technique engine: one parameterised runtime for all 160 clan techniques (20 clans × 2 passives, 4 actives,
// ultimate, progression; + 8 transformations). Every technique goes through the Soul Reaper combat core (combat/core.js Combat.hit / arc /
// aoe / shoot / field): real hitboxes, real damage numbers, real knockback / stun / bind / slow / confusion, block / i-frame rules unchanged.
// Costs: Reiatsu (the Soul Reaper pool, sr.spend) + clan stamina (this file). Cooldowns are enforced here. Bleach world only (host.canUse).
import * as F from '../combat/fx.js';
import { BY, TIER_POW, FORMS } from './data.js';
import { perks, addXp } from './mastery.js';
import { play as sfx, sfxInit } from './sfx.js';
let T, D;
const V = () => new T.Vector3();
const add = (col, op = 0.9) => new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
const dark = (col, op = 0.85) => new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide });
const M = (g, m) => new T.Mesh(g, m);
const SPIRIT_TAGS = { spirit: 1, heavenly: 1, lunar: 1, illusion: 1, forbidden: 1, barrier: 1 };
export const HIT_CAP = 400; // no single clan hit can exceed this, whatever the buffs
export const SLOT_KEYS = ['rin1', 'rin2', 'rin3', 'rin4', 'origin', 'gates', 'fullbeast']; // Shift+1..4, T, B, N (the clan-bar keys; free in the Bleach world)
export class ClanEngine {
  constructor(host, sr) {
    this.h = host; this.sr = sr; T = host.T3; D = host.D; F.fxInit(T, D, host.scene, host.camera); sfxInit(D);
    this.cd = {}; this.st = 100; this.stMax = 100; this.buffs = []; this.shield = null; this.q = []; this.burns = []; this.lock = 0; this.pose = null;
    this.hits3 = 0; this.multi = []; this.lastSlot = ''; this.sT = 0; this.statC = null; this.flight = null; this.dashS = null; this.formT = 0; this.casts = 0; this.log = [];
    this.wrapHooks(); this.patchRecalc();
  }
  get b() { return this.h.app.profile.bleach || (this.h.app.profile.bleach = {}); }
  get clan() { return BY[this.b.clan] || null; }
  get P() { return this.h.player; }
  get cb() { return this.sr.cb || this.sr.cbW; }
  // ---------- stats: clan stat bonuses + both passives (passive 2 +50% at Elite) + timed buffs + transformation ----------
  stats() {
    const c = this.clan; if (!c) return null; const pk = perks(this.b, c.id); const s = { atk: 1, def: 0, mdef: 0, sres: 0, eva: 0, crit: 0.05, critDmg: 0.6, spd: 1, rar: 1, str: 1, ra: 0, hp: 0, ccd: 1, stunR: 0, burn: 1, raCost: 1, stCost: 1, dashSt: 1, dashD: 1, tags: {}, trig: [], pk };
    const mulKeys = ['atk', 'spd', 'rar', 'str', 'ccd', 'burn', 'raCost', 'stCost', 'dashSt', 'dashD'], addKeys = ['def', 'mdef', 'sres', 'eva', 'crit', 'critDmg', 'ra', 'hp', 'stunR'];
    const tagKeys = ['sword', 'spirit', 'expl', 'lightning', 'ranged', 'weapon', 'fist', 'melee'];
    const apply = (fx, k = 1) => { for (const key in fx) { const v = fx[key]; if (typeof v !== 'number') continue;
      if (mulKeys.includes(key)) s[key] *= 1 + (v - 1) * k; else if (addKeys.includes(key)) s[key] += v * k; else if (tagKeys.includes(key)) s.tags[key] = (s.tags[key] || 1) * (1 + (v - 1) * k); }
      if (fx.trig) s.trig.push({ k: fx.trig, v: fx.v * k }); for (const f of ['backstab', 'lowHp', 'reflect', 'air', 'aim', 'presence', 'mxp']) if (fx[f]) s[f] = (s[f] || 0) + fx[f] * (f === 'mxp' ? 1 : k); };
    apply(c.stats); apply(c.pas[0].fx); apply(c.pas[1].fx, 1 + pk.pas2);
    for (const bf of this.buffs) { const fx = bf.fx; if (fx.atk) s.atk *= 1 + fx.atk; if (fx.def) s.def += fx.def; if (fx.eva) s.eva += fx.eva; if (fx.crit) s.crit += fx.crit; if (fx.spd) s.spd *= fx.spd; if (fx.rar) s.rar *= fx.rar; if (fx.ccd) s.ccd *= 1 + fx.ccd; if (fx.burnAll) s.burnAll = 1; if (fx.chainAll) s.chainAll = 1; }
    s.def = Math.min(0.55, s.def); s.eva = Math.min(0.5, s.eva); s.crit = Math.min(0.6, s.crit); return s;
  }
  tagMul(s, tag) { if (!tag) return 1; let m = s.tags[tag === 'explosive' ? 'expl' : tag] || 1; if (SPIRIT_TAGS[tag]) m *= tag === 'spirit' ? 1 : (s.tags.spirit || 1); return m; }
  // ---------- the techniques of the current clan, with mastery variations applied ----------
  kit() { const c = this.clan; if (!c) return []; const pk = perks(this.b, c.id); const out = c.act.map((a, i) => pk.vars.includes(i) ? this.empower(a) : a);
    out.push(c.ult); out.push(pk.prog ? c.prog : { ...c.prog, locked: 'Advanced (mastery 4)' }); const fm = FORMS[c.id];
    if (fm) out.push(pk.form ? { n: fm.n, k: 'buff', ic: 'aura', pose: 'raise', sfx: c.ult.sfx, cd: fm.cd, ra: 30, st: 0, t: fm.t, fx: { ...fm.fx, aura: 1 }, d: 'Clan transformation: ' + fm.t + ' s of ' + Object.entries(fm.fx).map(([k, v]) => k + ' ' + v).join(', '), form: 1 } : { n: fm.n, k: 'buff', ic: 'aura', locked: 'Transcendent (mastery 7)', form: 1, cd: fm.cd, d: 'Clan transformation, unlocked at Transcendent.' });
    return out; }
  // mastery variation: +1 hit / projectile / jump / strike (where the kind has a count), +25% area, +10% damage
  empower(a) { return { ...a, n: 'Empowered ' + a.n, emp: 1, dmg: (a.dmg || 0) * 1.1, r: a.r ? a.r * 1.25 : a.r, len: a.len ? a.len * 1.15 : a.len, v: a.v ? a.v * 1.25 : a.v, plus: 1 }; }
  cnt(a, d = 1) { return typeof a.n === 'number' ? a.n : (a.cnt ?? d); }
  slotDef(i) { return this.kit()[i] || null; }
  cdLeft(i) { return Math.max(0, this.cd[i] || 0); }
  canCast() { const sr = this.sr; return !!(this.clan && this.h.app.profile && this.b.race === 'soulreaper' && !sr.inRealm && !sr.dead && !(sr.cineLock > 0) && !sr.raceOpen && !(sr.ctl && sr.ctl.st === 'release')); }
  // ---------- cast ----------
  cast(i, opt = {}) {
    const a = this.slotDef(i); if (!a) return { err: 'none' }; if (a.locked) { this.toast('🔒 ' + a.n + ': unlocks at ' + a.locked, 'warn'); return { err: 'locked' }; }
    if (!opt.force && !this.canCast()) return { err: 'cannot' }; if (this.lock > 0 && !opt.force) return { err: 'busy' };
    if (this.cdLeft(i) > 0) return { err: 'cd', left: this.cdLeft(i) };
    const s = this.stats(); const ra = Math.round((a.ra || 0) * s.raCost), st = Math.round((a.st || 0) * s.stCost * (a.k === 'dash' ? s.dashSt : 1));
    if (this.st < st) { this.toast('Not enough stamina', 'warn'); return { err: 'stamina' }; }
    if (ra && !this.sr.spend(ra)) return { err: 'reiatsu' };
    this.st -= st; let cd = a.cd * (1 - s.pk.cdr); for (const t of s.trig) if (t.k === 'vary' && this.lastSlot !== '' && this.lastSlot !== i) cd *= 1 - t.v; this.cd[i] = Math.max(1, cd); (this.cdTot || (this.cdTot = {}))[i] = this.cd[i]; this.lastSlot = i;
    if (a.fx && a.fx.hpCost) { this.sr.hp = Math.max(1, this.sr.hp - this.sr.maxHp * a.fx.hpCost); }
    const c = this.clan; this.casts++; this.lock = a.k === 'seq' ? 0.6 : 0.32; this.pose = { name: a.pose || 'palm', t: 0, dur: a.k === 'seq' ? 1.1 : 0.45 };
    const ctx = { a, c, s, i, ult: i === 4, mul: this.mulFor(a, s, i), col: a.col || c.col, col2: c.col2 };
    this.aim(a); sfx(a.sfx, c.pt * (i === 4 ? 0.85 : 1)); this.castFx(ctx);
    if (a.k === 'seq') { for (const st of a.steps) this.later(st.at, () => this.run({ ...a, ...st, k: st.k, sfx: undefined }, ctx, true)); }
    else this.run(a, ctx);
    if (i === 4) { F.flash('#' + c.col.toString(16).padStart(6, '0') + '55', 380, 0.5); this.sr.shake && this.sr.shake(0.35); }
    this.log.push({ i, n: a.n, t: performance.now() }); if (this.log.length > 30) this.log.shift();
    this.broadcast(c.id, i); if (this.onCast) this.onCast(a, i);
    return { ok: true, n: a.n };
  }
  mulFor(a, s, i) { const c = this.clan, pk = s.pk; let m = TIER_POW[c.rar] * (1 + pk.dmg) * s.atk * (1 + (this.b.rank | 0) * 0.04); if (i === 4) m *= 1 + pk.ult;
    for (const t of s.trig) if (t.k === 'fullRa' && this.sr.ra >= this.sr.raMax - 0.5) m *= 1 + t.v;
    if (s.lowHp && this.sr.hp < this.sr.maxHp * 0.3) m *= 1 + s.lowHp; if (s.air && this.P.grounded === false) m *= 1 + s.air; return m; }
  later(t, fn) { if (t <= 0) fn(); else this.q.push({ t, fn }); }
  toast(t, k) { try { this.h.toast(t, k); } catch (e) {} }
  // the aim: the nearest foe in front (within range) or the camera's forward. The player turns to face it.
  aim(a) { const P = this.P, cam = this.h.camera; const rng = (a.range || a.len || a.dist || 12) + 3; const t = this.cb.nearest(P.pos, rng, P.yaw, 0.15) || this.cb.nearest(P.pos, Math.min(rng, 9));
    let yaw; if (t) yaw = Math.atan2(t.pos.x - P.pos.x, t.pos.z - P.pos.z); else yaw = Math.atan2(P.pos.x - cam.position.x, P.pos.z - cam.position.z);
    P.yaw = yaw; this.tgt = t; this.yaw = yaw; return yaw; }
  fwd(y = this.yaw) { return V().set(Math.sin(y), 0, Math.cos(y)); }
  chest(o = 1.15) { const p = this.P.pos; return V().set(p.x, p.y + o, p.z); }
  // ---------- one hit through the combat core ----------
  hit(f, base, ctx, o = {}) {
    if (!f || f.dead) return null; const s = ctx.s, a = ctx.a; let dmg = base * ctx.mul * this.tagMul(s, o.tag || a.tag);
    if (s.backstab && !(f._bwcSeen && f._bwcSeen.has(this.casts))) { const dx = this.P.pos.x - f.pos.x, dz = this.P.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1; if ((dx * Math.sin(f.yaw) + dz * Math.cos(f.yaw)) / d < -0.2) dmg *= 1 + s.backstab; }
    (f._bwcSeen || (f._bwcSeen = new Set())).add(this.casts);
    const crit = !!(o.crit || a.crit) || Math.random() < s.crit; if (crit) dmg *= 1 + s.critDmg; dmg *= 0.94 + Math.random() * 0.12; dmg = Math.min(HIT_CAP, dmg);
    const cc = o.cc || a.cc || {}; const k = s.ccd, kind = a.k === 'proj' ? 'proj' : a.k === 'arc' || a.k === 'dash' || a.k === 'blink' ? 'melee' : 'clan';
    const r = this.cb.hit(f, { dmg, from: this.sr.PL, knock: cc.pull ? -cc.pull : (cc.knock ?? (o.knock ?? 2)), launch: cc.launch, stun: (cc.stun || 0) * k, kind, col: ctx.col, crit });
    if (r === 'hit' || r === 'clash') {
      if (cc.slow) f.slowT = Math.max(f.slowT || 0, cc.slow * k); if (cc.bind) f.bindT = Math.max(f.bindT || 0, (f.isSpirit ? 0.5 : 1) * cc.bind * k); if (cc.conf) f.confuseT = Math.max(f.confuseT || 0, cc.conf * k);
      if (cc.burn || s.burnAll) this.burn(f, 4 * (cc.burn ? Math.max(1, cc.burn) / 2 + 0.5 : 1), 3 * k, s);
      for (const t of s.trig) {
        if (t.k === 'burnChance' && Math.random() < t.v) this.burn(f, 4, 3, s);
        if (t.k === 'heal') this.sr.hp = Math.min(this.sr.maxHp, this.sr.hp + this.sr.maxHp * t.v);
        if (t.k === 'drain' || a.drain) this.sr.ra = Math.min(this.sr.raMax, this.sr.ra + (a.drain || t.v));
        if (t.k === 'shield3' && ++this.hits3 % 3 === 0) this.giveShield(t.v, 4, null);
        if (t.k === 'multi3') { const now = performance.now(); this.multi = this.multi.filter((m) => now - m.t < 4000 && m.f !== f); this.multi.push({ f, t: now }); if (this.multi.length >= 3) { this.multi = []; this.sr.ra = Math.min(this.sr.raMax, this.sr.ra + t.v); F.floater(this.chest(2.2), '+' + t.v + ' Reiatsu', 'pur'); } }
      }
      if (s.chainAll && !o.noChain) { const n = this.cb.nearest(f.pos, 7); if (n && n !== f) { F.bolt(V().set(f.pos.x, f.pos.y + 1, f.pos.z), V().set(n.pos.x, n.pos.y + 1, n.pos.z), ctx.col, 0.2); this.hit(n, base * 0.4, ctx, { ...o, noChain: 1 }); } }
      this.onHitFoe(f);
    }
    return r;
  }
  onHitFoe(f) { if (f.isDummy) { addXp(this.b, this.b.clan, 'train'); } }
  burn(f, dps, t, s) { const e = this.burns.find((x) => x.f === f); const d = dps * (s ? s.burn : 1); if (e) { e.t = Math.max(e.t, t); e.dps = Math.max(e.dps, d); } else this.burns.push({ f, dps: d, t, acc: 0 }); }
  // ---------- the kinds ----------
  run(a, ctx, sub) {
    const P = this.P, yaw = this.aim(a), f0 = this.fwd(yaw), col = ctx.col, plus = a.plus ? 1 : 0;
    switch (a.k) {
      case 'arc': { const n = this.cnt(a) + plus, w = a.w || 1.8, r = a.r || 3; for (let j = 0; j < n; j++) this.later(j * (a.gap || 0.1), () => { const y = P.yaw;
          F.slash(this.chest(), y, col, r * 0.9, j % 2 ? 0.5 : -0.35, 0.2, Math.min(6.2, w)); if (w > 5) F.ring(P.pos, col, 0.5, r, 0.3); this.meshFx(a.mesh, V().copy(P.pos).addScaledVector(this.fwd(y), r * 0.6).setY(P.pos.y + 1), col, ctx);
          this.cb.arc(P.pos, y, r, w >= 6 ? -1 : Math.cos(w / 2), (f) => this.hit(f, a.dmg, ctx)); if (j === 0 && n > 1) sfx('slash', ctx.c.pt * 1.3); }); break; }
      case 'dash': { const s = ctx.s, dist = (a.dist || 9) * s.dashD, back = a.back ? -1 : 1; const dir = V().copy(f0).multiplyScalar(back); this.sr.PL.invulnT = Math.max(this.sr.PL.invulnT || 0, 0.22);
        this.dashS = { dir, left: dist, spd: dist / 0.2, a, ctx, hit: new Set(), from: V().copy(P.pos), t: 0 }; P.model && F.afterimage(P.model, col, 0.4); F.ring(P.pos, col, 0.4, 2.2, 0.3); break; }
      case 'proj': { const n = this.cnt(a) + plus, sp = a.spread || 0; const full = sp >= 6; for (let j = 0; j < n; j++) this.later(j * (a.volley || 0), () => {
          const y = full ? yaw + j / n * Math.PI * 2 : yaw + (n > 1 ? (j / (n - 1) - 0.5) * sp : 0); const v = this.fwd(y).multiplyScalar(a.spd || 24); if (a.up) v.y = a.up; const from = this.chest(1.3).addScaledVector(this.fwd(y), full ? 1.2 : 0.8);
          const mesh = this.projMesh(a.mesh, col, ctx.col2, a.r || 0.5); const tg = a.home || ctx.s.aim ? this.cb.nearest(from, 30, y, 0.3) : null;
          const p = this.cb.shoot({ pos: from, vel: v, team: 'player', dmg: 0, r: (a.r || 0.5) * (a.emp ? 1.1 : 1), life: a.life || 1.8, grav: a.grav || 0, mesh, face: true, pierce: !!a.pierce, home: tg, homeK: a.homeK || (a.home ? 3 : 0.8), from: this.sr.PL,
            onHit: (f) => { this.hit(f, a.dmg, ctx); if (a.burst) this.blast(p.pos, a.burst, a.dmg * 0.6, ctx, f); },
            onEnd: (pp) => { if (a.burst && !pp._b) { pp._b = 1; this.blast(pp.pos, a.burst, a.dmg * 0.6, ctx); } else F.burst(pp.pos, col, 6, 3, 0.3, 0.2); },
            trail: (pp, dt) => { if (Math.random() < 0.5) F.burst(pp.pos, ctx.col2 === 0x1a0a0a ? col : (Math.random() < 0.5 ? col : ctx.col2), 1, 1, 0.3, 0.22, 0); if (a.zapR) { pp.zz = (pp.zz || 0) + dt; if (pp.zz > 0.4) { pp.zz = 0; this.cb.aoe(pp.pos, a.zapR, (f) => { F.bolt(V().copy(pp.pos), V().set(f.pos.x, f.pos.y + 1, f.pos.z), col, 0.18); this.hit(f, a.dmg, ctx); }); } } } });
          if (a.burst) p.onEnd = ((pp) => { if (!pp._b) { pp._b = 1; this.blast(pp.pos, a.burst, a.dmg * 0.6, ctx); } }); }); break; }
      case 'beam': { const len = a.len || 14, w = (a.w || 1) * (a.emp ? 1.25 : 1), go = () => { const from = this.chest(1.2), to = V().copy(from).addScaledVector(f0, len);
          this.beamFx(a.mesh, from, to, col, ctx.col2, w); const ticks = a.ticks || 1; for (let j = 0; j < ticks; j++) this.later(j * 0.12, () => this.line(from, f0, len, w, (f) => this.hit(f, a.dmg, ctx))); };
        if (a.charge) { F.vring(this.chest(1.2).addScaledVector(f0, 0.7), col, 0.6, a.charge); this.later(a.charge, go); } else go(); break; }
      case 'nova': { const r = (a.r || 4), at = V().copy(P.pos); F.ring(at, col, 0.4, r, 0.5); F.ring(at, ctx.col2, 0.2, r * 0.7, 0.4); F.burst(V().copy(at).setY(at.y + 1), col, 18, 8, 0.5, 0.3); this.meshFx(a.mesh || 'nova', at, col, ctx, r);
        this.cb.aoe(at, r, (f) => this.hit(f, a.dmg, ctx)); break; }
      case 'strike': { const n0 = this.cnt(a), n = n0 + (a.plus && n0 > 1 ? 2 : 0), r = a.r || 2, delay = a.delay ?? 0.5; const c0 = a.range ? (this.tgt && this.tgt.pos.distanceTo(P.pos) < a.range + 4 ? V().copy(this.tgt.pos) : V().copy(P.pos).addScaledVector(f0, a.range)) : V().copy(P.pos);
        for (let j = 0; j < n; j++) { let at; if (a.ringR) { const an = j / n * Math.PI * 2; at = V().set(c0.x + Math.cos(an) * a.ringR, 0, c0.z + Math.sin(an) * a.ringR); } else if (n > 1) { const an = Math.random() * 6.283, d = Math.sqrt(Math.random()) * (a.spread || 3); at = V().set(c0.x + Math.cos(an) * d, 0, c0.z + Math.sin(an) * d); } else at = V().copy(c0);
          at.y = this.h.ground(at.x, at.z); const dl = delay + j * (a.stagger || 0); F.mark(at, r, dl, col); this.later(dl, () => { this.strikeFx(a.mesh, at, col, ctx.col2, r); this.cb.aoe(at, r, (f) => this.hit(f, a.dmg, ctx)); }); }
        break; }
      case 'field': { const r = a.r || 3, at = a.range ? (this.tgt && this.tgt.pos.distanceTo(P.pos) < a.range + 4 ? V().copy(this.tgt.pos) : V().copy(P.pos).addScaledVector(f0, a.range)) : V().copy(P.pos); at.y = this.h.ground(at.x, at.z); const vis = this.fieldMesh(a.mesh, col, ctx.col2, r); vis.position.copy(at);
        const life = a.life || 4; const fo = this.cb.field({ pos: at, r, life, every: a.every || 0.5, team: 'player', onTick: (f) => { this.hit(f, a.dmg, ctx, { knock: 0 }); if (a.cc && a.cc.pull) { const k = V().set(at.x - f.pos.x, 0, at.z - f.pos.z); if (k.lengthSq() > 0.5) f.knock.addScaledVector(k.normalize(), a.cc.pull); } },
          upd: (fl, dt) => { if (a.follow) fl.pos.copy(P.pos); vis.position.copy(fl.pos); vis.userData.tick && vis.userData.tick(dt, fl.t / life); } });
        F.timed(vis, life, () => {}); break; }
      case 'shield': { this.giveShield(a.v || 40, a.t || 4, a, ctx); break; }
      case 'buff': { this.buffs.push({ fx: a.fx || {}, t: a.t || 6, n: a.n, col }); this.statC = null; if (a.fx && a.fx.heal) {} this.auraFx(col, ctx.col2, a.t || 6, !!(a.fx && a.fx.aura) || a.form); F.pillar(P.pos, col, 1.1, 8, 0.8); if (a.form) { F.flash('#ffffff', 420, 0.6); this.sr.shake && this.sr.shake(0.4); } break; }
      case 'blink': { const n = this.cnt(a) + plus; for (let j = 0; j < n; j++) this.later(j * (a.gap || 0.16), () => this.blinkOnce(a, ctx)); break; }
      case 'chain': { const n = this.cnt(a, 3) + plus; let from = this.chest(1.3), cur = this.cb.nearest(P.pos, a.range || 12, yaw, 0.2) || this.cb.nearest(P.pos, a.range || 12); const hitS = new Set(); let k = 1;
        if (!cur) { const to = V().copy(from).addScaledVector(f0, 8); F.bolt(from, to, col, 0.25, 10); break; }
        for (let j = 0; j < n && cur; j++) { const to = V().set(cur.pos.x, cur.pos.y + 1, cur.pos.z); const fr = from.clone(), tg = cur, kk = k; this.later(j * 0.07, () => { F.bolt(fr, to, col, 0.25, 9); F.bolt(fr, to, ctx.col2, 0.15, 6); F.burst(to, col, 8, 5, 0.3, 0.2); this.hit(tg, a.dmg * kk, ctx, { noChain: 1 }); });
          hitS.add(cur); from = to; k *= 0.85; let best = null, bd = a.jr || 7; for (const f of this.cb.foes) { if (f.dead || f.hidden || hitS.has(f)) continue; const d = f.pos.distanceTo(cur.pos); if (d < bd) { bd = d; best = f; } } cur = best; }
        break; }
      case 'leap': { const h = a.h ?? 9, rng = a.range || 0; const tgt = rng ? (this.tgt && this.tgt.pos.distanceTo(P.pos) < rng + 3 ? V().copy(this.tgt.pos) : V().copy(P.pos).addScaledVector(f0, rng)) : V().copy(P.pos);
        if (h <= 0) { this.slam(a, ctx, tgt, true); break; }
        const vy = Math.sqrt(2 * 28 * h), tf = 2 * vy / 28; P.vy = vy; P.grounded = false; P.jumps = 2; this.sr.PL.invulnT = Math.max(this.sr.PL.invulnT || 0, 0.25); F.ring(P.pos, col, 0.4, 3, 0.4); F.burst(V().copy(P.pos).setY(P.pos.y + 0.3), col, 14, 6, 0.5, 0.3);
        this.flight = { a, ctx, from: V().copy(P.pos), to: tgt, t: 0, tf, slam: (a.dmg || 0) > 0 }; break; }
    }
  }
  blinkOnce(a, ctx) { const P = this.P; const t = this.cb.nearest(P.pos, a.range || 12, null, -2); const old = V().copy(P.pos); P.model && F.afterimage(P.model, ctx.col, 0.45);
    let to; if (t) { const d = V().set(t.pos.x - P.pos.x, 0, t.pos.z - P.pos.z); if (d.lengthSq() < 0.01) d.set(0, 0, 1); d.normalize(); to = V().copy(t.pos).addScaledVector(d, (t.radius || 0.6) + 1.1); P.yaw = Math.atan2(-d.x, -d.z); }
    else { to = V().copy(P.pos).addScaledVector(this.fwd(), 6); }
    to.y = this.h.ground(to.x, to.z) + 0.05; P.pos.copy(to); this.h.collide(P.pos, 0.45); P.vy = 0; this.sr.PL.invulnT = Math.max(this.sr.PL.invulnT || 0, 0.18);
    F.bolt(V().copy(old).setY(old.y + 1), V().copy(P.pos).setY(P.pos.y + 1), ctx.col, 0.18, 6); F.ring(P.pos, ctx.col, 0.3, 2.4, 0.3); sfx('whoosh', ctx.c.pt * 1.4);
    if (a.decoy) this.decoy(old, ctx);
    F.slash(this.chest(), P.yaw, ctx.col, (a.r || 2.6) * 0.9, -0.3, 0.2, a.w || 1.8); this.cb.arc(P.pos, P.yaw, a.r || 2.6, Math.cos((a.w || 1.8) / 2), (f) => this.hit(f, a.dmg, ctx)); }
  decoy(at, ctx) { const g = new T.Group(); const m = M(new T.CapsuleGeometry ? new T.CapsuleGeometry(0.4, 1.0, 4, 8) : new T.CylinderGeometry(0.4, 0.4, 1.6, 8), add(ctx.col, 0.5)); m.position.y = 1; g.add(m); g.position.copy(at); F.timed(g, 1.2, (o, k) => { m.material.opacity = 0.5 * (1 - k); o.scale.setScalar(1 + k * 0.3); }); }
  slam(a, ctx, at, teleport) { const P = this.P; if (teleport) { P.model && F.afterimage(P.model, ctx.col, 0.4); P.pos.set(at.x, this.h.ground(at.x, at.z) + 0.05, at.z); this.h.collide(P.pos, 0.45); }
    const r = (a.r || 3) * (a.emp ? 1.25 : 1); const c = V().copy(P.pos); F.ring(c, ctx.col, 0.5, r * 1.2, 0.5); F.ring(c, ctx.col2, 0.3, r, 0.35); F.burst(V().copy(c).setY(c.y + 0.4), ctx.col, 26, 10, 0.6, 0.35); F.burst(V().copy(c).setY(c.y + 0.2), 0xd8d0c0, 14, 6, 0.5, 0.25);
    this.meshFx(a.mesh || 'nova', c, ctx.col, ctx, r); this.sr.shake && this.sr.shake(0.3); sfx('boom', ctx.c.pt); if ((a.dmg || 0) > 0) this.cb.aoe(c, r, (f) => this.hit(f, a.dmg, ctx)); }
  blast(pos, r, dmg, ctx, skip) { F.ring(pos, ctx.col, 0.3, r * 1.1, 0.4, 0); F.burst(pos, ctx.col, 16, 7, 0.45, 0.3); F.burst(pos, ctx.col2, 8, 4, 0.35, 0.22); sfx('boom', ctx.c.pt * 1.3); this.cb.aoe(pos, r, (f) => { if (f !== skip) this.hit(f, dmg, ctx, { knock: 5 }); }); }
  line(from, dir, len, w, fn) { for (const f of this.cb.foes) { if (f.dead || f.hidden) continue; const rel = V().set(f.pos.x - from.x, f.pos.y + 1 - from.y, f.pos.z - from.z); const al = rel.dot(dir); if (al < -0.5 || al > len) continue; if (rel.addScaledVector(dir, -al).length() < w + (f.radius || 0.5)) fn(f); } }
  giveShield(v, t, a, ctx) { const s = this.stats(); this.shield = { v, max: v, t, refl: s && s.reflect || 0, counter: a && a.counter ? a : null, ctx, heal: a && a.heal || 0, dmg: a && a.dmg, r: a && a.r, every: a && a.every, acc: 0 };
    const col = ctx ? ctx.col : (this.clan ? this.clan.col : 0xffffff); this.shieldVis(a && a.mesh, col, ctx ? ctx.col2 : 0xffffff, t); F.floater(this.chest(2.2), 'Barrier ' + Math.round(v), 'pur'); }
  // ---------- per frame ----------
  update(dt, inp) {
    const P = this.P; F.fxScene(this.h.scene, this.h.camera); F.fxUpdate(dt);
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt); this.lock = Math.max(0, this.lock - dt); this.formT = Math.max(0, this.formT - dt);
    for (let i = this.q.length - 1; i >= 0; i--) { const e = this.q[i]; e.t -= dt; if (e.t <= 0) { this.q.splice(i, 1); try { e.fn(); } catch (er) { console.warn('bwclan step', er); } } }
    const s = this.clan ? this.stats() : null;
    if (s) { this.st = Math.min(this.stMax, this.st + 16 * s.str * dt); if (!this.sr.rel) this.sr.ra = Math.min(this.sr.raMax, this.sr.ra + 7 * (s.rar - 1) * dt); P.spd = s.spd; }
    else P.spd = 1;
    for (let i = this.buffs.length - 1; i >= 0; i--) { const bf = this.buffs[i]; bf.t -= dt; if (bf.fx.heal) this.sr.hp = Math.min(this.sr.maxHp, this.sr.hp + this.sr.maxHp * bf.fx.heal * dt); if (bf.t <= 0) this.buffs.splice(i, 1); }
    if (this.shield) { const sh = this.shield; sh.t -= dt; if (sh.dmg && sh.every) { sh.acc += dt; if (sh.acc >= sh.every) { sh.acc = 0; this.cb.aoe(P.pos, sh.r || 2.4, (f) => this.hit(f, sh.dmg, sh.ctx, { knock: 1 })); } }
      if (sh.t <= 0 || sh.v <= 0) { if (sh.heal) this.sr.hp = Math.min(this.sr.maxHp, this.sr.hp + this.sr.maxHp * sh.heal); this.shield = null; if (this.shVis) { this.shVis.userData.end = 1; this.shVis = null; } } }
    for (let i = this.burns.length - 1; i >= 0; i--) { const e = this.burns[i]; e.t -= dt; e.acc += dt; if (e.f.dead || e.t <= 0) { this.burns.splice(i, 1); continue; }
      if (e.acc >= 0.5) { e.acc = 0; const d = Math.max(1, Math.round(e.dps * 0.5)); e.f.hp -= d; e.f.flashT = 0.06; F.floater(V().set(e.f.pos.x, e.f.pos.y + 1.6, e.f.pos.z), d + '', 'burn'); F.burst(V().set(e.f.pos.x, e.f.pos.y + 1, e.f.pos.z), 0xff7a2a, 3, 2, 0.3, 0.2, -2); this.cb.after(e.f, { kind: 'burn' }); } }
    if (s && s.presence) for (const f of this.cb.foes) if (!f.dead && Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z) < s.presence) f.slowT = Math.max(f.slowT || 0, 0.3);
    if (this.dashS) { const d = this.dashS, step = Math.min(d.left, d.spd * dt); P.pos.addScaledVector(d.dir, step); this.h.collide(P.pos, 0.45); d.left -= step; d.t += dt; P.yaw = Math.atan2(d.dir.x * (d.a.back ? -1 : 1), d.dir.z * (d.a.back ? -1 : 1));
      if (Math.random() < 0.7) P.model && F.afterimage(P.model, d.ctx.col, 0.25); F.burst(this.chest(0.6), d.ctx.col, 2, 2, 0.3, 0.25, 0);
      if (d.a.dmg) this.cb.aoe(P.pos, d.a.r || 1.4, (f) => { if (!d.hit.has(f)) { d.hit.add(f); this.hit(f, d.a.dmg, d.ctx); } });
      if (d.left <= 0.01 || d.t > 0.5) { if (d.a.mesh === 'getsuga') { const g = this.projMesh('getsuga', d.ctx.col, d.ctx.col2, 1.4); g.position.copy(this.chest()); g.lookAt(V().copy(g.position).add(d.dir)); F.timed(g, 0.6, (o, k) => { o.scale.setScalar(1 + k); o.traverse((m) => { if (m.material) m.material.opacity = 0.9 * (1 - k); }); }); }
        if (d.a.trail) { const from = d.from, to = V().copy(P.pos), ctx = d.ctx, dmg = d.a.trail; F.mark(V().copy(from).lerp(to, 0.5), 1.4, 0.6, ctx.col, { yaw: Math.atan2(to.x - from.x, to.z - from.z), w: 2.4, len: from.distanceTo(to) }); this.later(0.6, () => { for (let j = 0; j <= 4; j++) { const p = V().copy(from).lerp(to, j / 4); p.y += 0.5; this.blast(p, 2, dmg, ctx); } }); }
        this.dashS = null; } }
    if (this.flight) { const f = this.flight; f.t += dt; const k = Math.min(1, f.t / f.tf); const nx = f.from.x + (f.to.x - f.from.x) * k, nz = f.from.z + (f.to.z - f.from.z) * k; P.pos.x = nx; P.pos.z = nz; this.h.collide(P.pos, 0.45);
      if (Math.random() < 0.6) F.burst(this.chest(0.3), f.ctx.col, 2, 1, 0.35, 0.3, 0);
      if ((f.t > 0.25 && P.grounded) || f.t > f.tf + 0.6) { this.flight = null; if (f.slam) this.slam(f.a, f.ctx, P.pos, false); } }
    if (this.pose) { this.pose.t += dt; if (this.pose.t > this.pose.dur) this.pose = null; }
  }
  // the Soul Reaper combat hooks: evasion, defence, barriers and reflection apply to hits on you; kills and boss kills feed mastery
  wrapHooks() { const sr = this.sr, cb = sr.cbW, hk = cb.hooks, me = this; const oHurt = hk.hurt, oKill = hk.killed;
    hk.hurt = function (h, dmg) { me.onHurt(h, dmg); return oHurt && oHurt.apply(this, arguments); };
    hk.killed = function (f, h) { me.onKill(f, h); return oKill && oKill.apply(this, arguments); }; }
  onHurt(h, dmg) { const s = this.stats(); if (!s || !dmg) return; const sr = this.sr; let back = 0;
    if (Math.random() < s.eva) { back = dmg; F.floater(this.chest(2), 'Evade', 'miss'); }
    else { const kind = h.kind || ''; let red = s.def + (kind === 'melee' ? s.mdef : 0) + (kind === 'proj' || kind === 'kido' || kind === 'beam' ? s.sres : 0); red = Math.min(0.6, red); back = dmg * red;
      if (this.shield && this.shield.v > 0) { const ab = Math.min(this.shield.v, dmg - back); this.shield.v -= ab; back += ab; F.floater(this.chest(2), 'Absorbed ' + Math.round(ab), 'blk');
        if (this.shield.refl && h.from && !h.from.isPlayer) this.later(0, () => this.cb.hit(h.from, { dmg: Math.max(1, ab * this.shield.refl), from: sr.PL, knock: 3, kind: 'clan', col: this.clan.col }));
        if (this.shield.counter && h.from && !h.from.isPlayer) { const a = this.shield.counter, ctx = this.shield.ctx; this.shield.counter = null; this.later(0.05, () => { F.slash(this.chest(), this.P.yaw, ctx.col, 3, 0.2, 0.22, 3); this.hit(h.from, a.dmg, ctx, { knock: 6, crit: 1 }); sfx('slash', ctx.c.pt); }); } } }
    if (back > 0) sr.hp = Math.min(sr.maxHp, sr.hp + back);
    if (s.stunR && Math.random() < s.stunR && sr.ctl && sr.ctl.st === 'hurt') this.later(0.05, () => { if (sr.ctl.st === 'hurt') sr.ctl.set(''); }); }
  onKill(f) { if (!this.clan || f.isDummy) return; const src = f.isBoss || f.isSpirit ? 'boss' : (f.maxHp >= 200 ? 'elite' : 'kill'); const r = addXp(this.b, this.b.clan, src); if (r.add) F.floater(V().set(f.pos.x, f.pos.y + 3.6, f.pos.z), `+${r.add} Clan Mastery`, 'pur'); if (r.ups && r.ups.length && this.onLevel) this.onLevel(r); }
  // the Kurosaki-style +Reiatsu capacity and +health bonuses: applied on top of the Soul Reaper's own maxima every recalc
  patchRecalc() { const sr = this.sr, me = this; if (sr._bwcRecalc) return; const o = sr.recalc.bind(sr); sr._bwcRecalc = 1;
    sr.recalc = function (fill) { const hp0 = sr.hp, ra0 = sr.ra; o(fill); const s = me.clan && me.stats(); if (!s) return; sr.raMax = Math.round(sr.raMax * (1 + s.ra)); sr.maxHp = Math.round(sr.maxHp * (1 + s.hp));
      if (fill) { sr.ra = sr.raMax; sr.hp = sr.maxHp; } else { sr.hp = Math.min(sr.maxHp, Math.max(sr.hp, hp0 || 0)); sr.ra = Math.min(sr.raMax, Math.max(sr.ra, ra0 || 0)); } };
    sr.recalc(false); }
  // multiplayer: the cast rides the existing MP event channel (bus 'ckev' -> mp.js ev queue -> server relay, id checked /^[a-z0-9_]{1,24}$/)
  broadcast(cid, i) { try { if (D.bus) D.bus.emit('ckev', { k: 'bwc', id: (cid + '_' + i).slice(0, 24) }); } catch (e) {} }
  // what another player's cast looks like here (called with a relayed event once the Bleach world renders other players)
  remoteCast(pos, yaw, cid, i) { const c = BY[cid]; if (!c) return; const a = i === 4 ? c.ult : c.act[i] || c.prog; F.burst(V().set(pos.x, pos.y + 1.2, pos.z), c.col, 20, 6, 0.5, 0.3); F.ring(V().copy(pos), c.col, 0.4, 3, 0.4); F.slash(V().set(pos.x, pos.y + 1.1, pos.z), yaw, c.col, 2.4, 0, 0.25, 2.4); sfx(a.sfx, c.pt); }
  // ---------- visuals (all code-built, additive, short-lived through fx.timed) ----------
  castFx(ctx) { const P = this.P; F.vring(this.chest(0.4), ctx.col, 1.0, 0.4); F.burst(this.chest(1.4), ctx.col, 10, 3, 0.4, 0.22, -1); if (ctx.ult) { F.ring(P.pos, ctx.col, 0.5, 7, 0.7); F.pillar(P.pos, ctx.col, 0.9, 14, 0.9); } }
  sprite(col, s) { const sp = new T.Sprite(new T.SpriteMaterial({ map: D.softDot ? (this._dot || (this._dot = D.softDot())) : null, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); sp.scale.setScalar(s); return sp; }
  projMesh(kind, col, col2, r) { const g = new T.Group(); const s = (x) => g.add(x);
    switch (kind) {
      case 'star': { const m = M(new T.OctahedronGeometry(r * 0.9, 0), add(col2, 1)); m.scale.set(1, 1, 2.2); s(m); s(this.sprite(col, r * 5)); break; }
      case 'wind': case 'getsuga': case 'blackmoon': { const big = kind === 'blackmoon' ? 2.4 : kind === 'getsuga' ? 1.5 : 1.1; const c = F.crescent(col, r * big); s(c); if (kind !== 'wind') { const inner = M(new T.RingGeometry(r * big * 0.45, r * big * 0.78, 24, 1, 0, Math.PI), dark(kind === 'blackmoon' ? 0x050003 : 0x140404, 0.9)); inner.rotation.x = -Math.PI / 2; inner.rotation.z = Math.PI / 2; s(inner); } s(this.sprite(col, r * big * 3)); break; }
      case 'drop': { const m = M(new T.SphereGeometry(r, 14, 10), add(col, 0.85)); m.scale.set(1, 1, 1.5); s(m); s(M(new T.SphereGeometry(r * 0.55, 10, 8), add(col2, 0.9))); s(this.sprite(col, r * 4)); break; }
      case 'flame': case 'spark': { const m = M(new T.ConeGeometry(r * 0.8, r * 2.6, 8), add(col, 0.9)); m.rotation.x = -Math.PI / 2; s(m); s(this.sprite(col2, r * 3.4)); break; }
      case 'shadow': { s(M(new T.SphereGeometry(r, 12, 10), dark(0x0a0410, 0.92))); s(this.sprite(col, r * 4.5)); break; }
      case 'wisp': case 'goldorb': { s(M(new T.SphereGeometry(r * 0.5, 10, 8), add(col2, 1))); s(this.sprite(col, r * 5)); break; }
      case 'cannon': return F.orb(col, r * 0.8);
      case 'mirror': { const m = M(new T.BoxGeometry(r * 1.4, r * 1.4, 0.05), add(col, 0.8)); m.rotation.z = 0.78; s(m); s(this.sprite(col2, r * 3)); break; }
      case 'feather': { const m = M(new T.PlaneGeometry(r * 0.5, r * 2.4), add(col2, 0.95)); m.rotation.x = -Math.PI / 2; s(m); s(this.sprite(col, r * 3)); break; }
      case 'spear': { const m = M(new T.CylinderGeometry(0.05, 0.05, 2.6, 6), add(col, 1)); m.rotation.x = Math.PI / 2; s(m); const tip = M(new T.ConeGeometry(0.16, 0.6, 6), add(col2, 1)); tip.rotation.x = Math.PI / 2; tip.position.z = 1.5; s(tip); s(this.sprite(col, 1.6)); break; }
      case 'thread': { const m = M(new T.CylinderGeometry(0.03, 0.03, 2.2, 5), add(col, 1)); m.rotation.x = Math.PI / 2; s(m); s(this.sprite(col2, 1.2)); break; }
      case 'arrow': { const m = M(new T.CylinderGeometry(0.035, 0.035, 1.5, 5), add(col2, 1)); m.rotation.x = Math.PI / 2; s(m); const h = M(new T.ConeGeometry(0.09, 0.32, 5), add(col, 1)); h.rotation.x = Math.PI / 2; h.position.z = 0.85; s(h); s(this.sprite(col, 1.1)); break; }
      case 'schneider': { for (const k of [-1, 1]) { const m = M(new T.BoxGeometry(0.06, 0.02, 1.6), add(col, 1)); m.position.x = k * 0.09; s(m); } s(this.sprite(col2, 1.6)); break; }
      case 'stormorb': { s(F.orb(col, r * 0.7)); const ring = M(new T.TorusGeometry(r * 1.1, 0.04, 6, 24), add(col2, 0.8)); g.userData.spin = ring; s(ring); break; }
      default: return F.orb(col, r * 0.8);
    } return g; }
  beamFx(kind, a, b, col, col2, w) { F.beam(a, b, col, w * 0.55, 0.4, col2); const d = V().subVectors(b, a), len = d.length(); d.normalize();
    if (kind === 'petals' || kind === 'goldwave' || kind === 'dragon') for (let i = 0; i < (kind === 'dragon' ? 14 : 22); i++) { const p = V().copy(a).addScaledVector(d, Math.random() * len); p.x += (Math.random() - 0.5) * w * 2; p.y += (Math.random() - 0.5) * w; p.z += (Math.random() - 0.5) * w * 2; F.burst(p, i % 3 ? col : col2, kind === 'dragon' ? 4 : 2, 2, 0.5, kind === 'dragon' ? 0.45 : 0.25, 0); }
    if (kind === 'dragon') { const g = new T.Group(); for (let i = 0; i < 9; i++) { const m = M(new T.SphereGeometry(0.55 - i * 0.04, 10, 8), add(i ? col : col2, 0.85)); g.add(m); } g.position.copy(a); F.timed(g, 0.6, (o, k) => { o.children.forEach((m, i) => { const t = Math.max(0, k * 1.4 - i * 0.05); m.position.copy(d).multiplyScalar(t * len); m.position.y += Math.sin(t * 12 + i) * 0.5; m.material.opacity = 0.85 * (1 - k); }); }); }
    if (kind === 'wall' || kind === 'goldwave') { const m = M(new T.PlaneGeometry(w * 2, kind === 'wall' ? 2.6 : 1.6), add(col, 0.6)); const yaw = Math.atan2(d.x, d.z); m.rotation.y = yaw; m.position.copy(a); F.timed(m, 0.45, (o, k) => { o.position.copy(a).addScaledVector(d, k * len); o.material.opacity = 0.6 * (1 - k); }); } }
  strikeFx(kind, at, col, col2, r) { const top = V().copy(at).setY(at.y + 18), mid = V().copy(at).setY(at.y + 1);
    F.ring(at, col, 0.4, r * 1.15, 0.45); F.burst(mid, col, 12, 6, 0.45, 0.3);
    switch (kind) {
      case 'lightning': F.bolt(top, mid, col, 0.28, 10); F.bolt(top, mid, col2, 0.2, 7); F.flash('#bfe8ff', 120, 0.25); break;
      case 'pillar': case 'pillarGold': case 'beamdown': F.pillar(at, kind === 'pillarGold' ? 0xffd870 : col, kind === 'beamdown' ? 0.5 : r * 0.55, 22, 0.9); break;
      case 'pillarDark': { const g = new T.Group(); const m = M(new T.CylinderGeometry(r * 0.7, r * 0.9, 24, 20, 1, true), dark(0x0a0206, 0.75)); m.position.y = 12; g.add(m); const rim = M(new T.CylinderGeometry(r * 0.75, r * 0.95, 24, 20, 1, true), add(col, 0.5)); rim.position.y = 12; g.add(rim); g.position.copy(at); F.timed(g, 0.9, (o, k) => { o.scale.set(1 - k * 0.6, 1, 1 - k * 0.6); m.material.opacity = 0.75 * (1 - k); rim.material.opacity = 0.5 * (1 - k); }); break; }
      case 'meteor': case 'star': case 'tide': { const big = kind === 'meteor' ? r * 0.55 : kind === 'tide' ? r * 0.5 : 0.5; const o = kind === 'tide' ? M(new T.TorusGeometry(big * 1.6, big * 0.6, 8, 20, Math.PI), add(col, 0.8)) : F.orb(col, big); const from = V().copy(at).add(V().set(kind === 'tide' ? 0 : -6, kind === 'tide' ? 6 : 16, kind === 'tide' ? -2 : -6)); o.position.copy(from); this.h.scene.add(o); const t0 = performance.now();
        const tick = () => { const k = Math.min(1, (performance.now() - t0) / 160); o.position.lerpVectors(from, at, k); if (k < 1) requestAnimationFrame(tick); else this.h.scene.remove(o); }; tick(); F.burst(mid, col2, 24, 10, 0.6, 0.35); if (kind === 'meteor') { F.ring(at, 0xffffff, 0.5, r * 1.6, 0.6); this.sr.shake && this.sr.shake(0.5); } break; }
      case 'blade': case 'blades': case 'greatsword': case 'axe': case 'arrowdown': { const big = kind === 'greatsword' ? 3 : kind === 'axe' ? 2 : kind === 'arrowdown' ? 0.5 : 1; const m = M(new T.BoxGeometry(0.12 * big + 0.04, 2.2 * big, kind === 'axe' ? 1.4 : 0.3 * big), add(col, 0.95)); m.position.copy(at).setY(at.y + 2 * big + 6); const y0 = m.position.y;
        F.timed(m, 0.5, (o, k) => { const kk = Math.min(1, k * 3); o.position.y = y0 + (at.y + big - y0) * kk; o.material.opacity = 0.95 * (1 - Math.max(0, k - 0.4) / 0.6); if (kind === 'axe') o.rotation.x = kk * 3; }); break; }
      case 'halo': { const m = M(new T.TorusGeometry(r, 0.12, 8, 40), add(0xfff2b0, 0.9)); m.rotation.x = Math.PI / 2; m.position.copy(at).setY(at.y + 0.3); F.timed(m, 0.6, (o, k) => { o.position.y = at.y + 0.3 + k * 2; o.material.opacity = 0.9 * (1 - k); }); break; }
      case 'sigil': case 'pentacle': { const g = new T.Group(); const n = kind === 'pentacle' ? 5 : 6; for (let i = 0; i < n; i++) { const a1 = i / n * 6.283, a2 = (i + 2) / n * 6.283; const p1 = V().set(Math.cos(a1) * r, 0, Math.sin(a1) * r), p2 = V().set(Math.cos(a2) * r, 0, Math.sin(a2) * r); const dd = V().subVectors(p2, p1); const m = M(new T.BoxGeometry(0.1, 0.04, dd.length()), add(col, 0.95)); m.position.copy(p1).addScaledVector(dd, 0.5); m.lookAt(V().copy(m.position).add(dd)); g.add(m); }
        g.add(M(new T.RingGeometry(r * 0.96, r, 48), add(col2, 0.9))); g.children[g.children.length - 1].rotation.x = -Math.PI / 2; g.position.copy(at).setY(at.y + 0.08); F.timed(g, 0.8, (o, k) => { o.rotation.y = k * 1.2; o.children.forEach((m) => m.material.opacity = 0.95 * (1 - k)); }); if (kind === 'pentacle') F.pillar(at, col, r * 0.5, 14, 0.6); break; }
      case 'hand': { for (let i = 0; i < 3; i++) { const m = M(new T.BoxGeometry(0.35, 2.2, 0.35), add(col, 0.8)); const p = V().copy(at).add(V().set((Math.random() - 0.5) * r, -1, (Math.random() - 0.5) * r)); m.position.copy(p); F.timed(m, 0.6, (o, k) => { o.position.y = p.y + Math.sin(k * Math.PI) * 2.2; o.material.opacity = 0.8 * (1 - k); }); } break; }
      case 'flame': F.burst(mid, 0xffb040, 16, 7, 0.6, 0.35, -6); F.pillar(at, col, 0.6, 5, 0.5); break;
      default: F.pillar(at, col, r * 0.4, 10, 0.5);
    } }
  fieldMesh(kind, col, col2, r) { const g = new T.Group(); const disc = M(new T.CircleGeometry(r, 40), kind === 'shadowpool' ? dark(0x080310, 0.75) : add(col, kind === 'pool' || kind === 'magma' ? 0.45 : 0.22)); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.06; g.add(disc);
    const edge = M(new T.RingGeometry(r * 0.94, r, 48), add(col, 0.8)); edge.rotation.x = -Math.PI / 2; edge.position.y = 0.08; g.add(edge); const parts = [];
    const nP = { orbit: 2, swordorbit: 1, cyclone: 0, haze: 8, petalstorm: 14, static: 0, magma: 5, pool: 0, shadowpool: 4 }[kind] ?? 3;
    for (let i = 0; i < nP; i++) { const p = kind === 'swordorbit' ? M(new T.BoxGeometry(0.08, 0.05, 1.6), add(col2, 1)) : kind === 'orbit' ? M(new T.OctahedronGeometry(0.28, 0), add(col2, 1)) : this.sprite(i % 2 ? col : col2, kind === 'haze' ? 2.2 : 0.6); p.userData.a = i / Math.max(1, nP) * 6.283; g.add(p); parts.push(p); }
    let cyc = null; if (kind === 'cyclone') { cyc = M(new T.CylinderGeometry(r * 0.9, r * 0.3, 4, 18, 4, true), add(col, 0.35)); cyc.position.y = 2; g.add(cyc); }
    g.userData.tick = (dt, k) => { for (const p of parts) { p.userData.a += dt * (kind === 'petalstorm' ? 4 : kind === 'haze' ? 0.6 : 3); const rr = kind === 'orbit' || kind === 'swordorbit' ? r * 0.8 : r * (0.3 + 0.6 * ((p.userData.a * 0.37) % 1)); p.position.set(Math.cos(p.userData.a) * rr, 1 + (kind === 'petalstorm' ? Math.sin(p.userData.a * 2) : 0.2), Math.sin(p.userData.a) * rr); if (kind === 'swordorbit') p.rotation.y = -p.userData.a; }
      if (cyc) cyc.rotation.y += dt * 8; edge.material.opacity = 0.8 * (1 - k * k); disc.material.opacity = (kind === 'shadowpool' ? 0.75 : 0.3) * (1 - k * k);
      if (kind === 'static' && Math.random() < 0.3) F.bolt(V().set(g.position.x + (Math.random() - 0.5) * r * 1.6, g.position.y + 0.1, g.position.z + (Math.random() - 0.5) * r * 1.6), V().set(g.position.x + (Math.random() - 0.5) * r * 1.6, g.position.y + 1.6, g.position.z + (Math.random() - 0.5) * r * 1.6), col, 0.12, 5);
      if (kind === 'magma' && Math.random() < 0.2) F.burst(V().set(g.position.x + (Math.random() - 0.5) * r, g.position.y + 0.2, g.position.z + (Math.random() - 0.5) * r), 0xffa040, 3, 2, 0.4, 0.25, -3); };
    return g; }
  meshFx(kind, at, col, ctx, r = 3) { if (!kind) return; const c2 = ctx.col2; const p = V().copy(at);
    switch (kind) {
      case 'fire': F.burst(V().copy(p).setY(p.y + 0.6), 0xffa040, 14, 6, 0.5, 0.3, -4); break;
      case 'water': F.burst(V().copy(p).setY(p.y + 0.6), 0xbfe8ff, 16, 7, 0.6, 0.22, 10); break;
      case 'shadow': { const m = M(new T.SphereGeometry(1, 16, 12), dark(0x0a0410, 0.6)); m.position.copy(p).setY(p.y + 1); F.timed(m, 0.5, (o, k) => { o.scale.setScalar(0.5 + k * r); o.material.opacity = 0.6 * (1 - k); }); break; }
      case 'eclipse': { const m = M(new T.SphereGeometry(1, 20, 14), dark(0x050208, 0.55)); m.position.copy(p).setY(p.y + 1); F.timed(m, 0.9, (o, k) => { o.scale.setScalar(r * (0.4 + k * 0.8)); o.material.opacity = 0.55 * (1 - k * k); }); F.ring(p, col, r, r * 0.2, 0.8); break; }
      case 'petals': case 'petalstorm': for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; F.burst(V().set(p.x + Math.cos(a) * r * 0.7, p.y + 1 + Math.random(), p.z + Math.sin(a) * r * 0.7), i % 2 ? col : c2, 2, 4, 0.6, 0.22, 1); } break;
      case 'lightning': for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; F.bolt(V().copy(p).setY(p.y + 1), V().set(p.x + Math.cos(a) * r, p.y + 0.3, p.z + Math.sin(a) * r), col, 0.22, 7); } break;
      case 'crown': for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; const m = M(new T.ConeGeometry(0.22, 1.8, 6), add(col, 0.9)); m.position.set(p.x + Math.cos(a) * r * 0.6, p.y + 0.9, p.z + Math.sin(a) * r * 0.6); F.timed(m, 0.7, (o, k) => { o.position.y = p.y + 0.9 + Math.sin(k * Math.PI) * 1.2; o.material.opacity = 0.9 * (1 - k); }); } break;
      case 'square': { const g = new T.Group(); for (let i = 0; i < 4; i++) { const m = M(new T.BoxGeometry(r * 2, 1.4, 0.06), add(col, 0.7)); const a = i * Math.PI / 2; m.position.set(Math.sin(a) * r, 0.7, Math.cos(a) * r); m.rotation.y = a; g.add(m); } g.position.copy(p); F.timed(g, 0.8, (o, k) => { o.scale.setScalar(1 - k * 0.5); o.children.forEach((m) => m.material.opacity = 0.7 * (1 - k)); }); break; }
      case 'mirrors': for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const m = M(new T.PlaneGeometry(1.2, 2), add(col, 0.7)); m.position.set(p.x + Math.cos(a) * r * 0.75, p.y + 1.2, p.z + Math.sin(a) * r * 0.75); m.lookAt(p.x, p.y + 1.2, p.z); F.timed(m, 1.4, (o, k) => { o.material.opacity = 0.7 * (1 - k); }); } break;
      case 'hands': this.strikeFx('hand', p, col, c2, r); break;
      case 'realm': { const m = M(new T.SphereGeometry(r, 24, 16, 0, 6.283, 0, Math.PI / 2), add(col, 0.18)); m.position.copy(p); F.timed(m, 1.6, (o, k) => { o.material.opacity = 0.22 * Math.sin(k * Math.PI); }); break; }
      case 'shatter': for (let i = 0; i < 12; i++) { const m = M(new T.OctahedronGeometry(0.25, 0), add(i % 2 ? col : c2, 1)); const v = V().set(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).normalize().multiplyScalar(r * 1.3); m.position.copy(p).setY(p.y + 1); const p0 = m.position.clone(); F.timed(m, 0.5, (o, k) => { o.position.copy(p0).addScaledVector(v, k); o.rotation.x += 0.3; o.material.opacity = 1 - k; }); } break;
      case 'throne': { const g = new T.Group(); const seat = M(new T.BoxGeometry(2.4, 0.4, 1.6), add(col, 0.7)); seat.position.y = 1.4; g.add(seat); const back = M(new T.BoxGeometry(2.4, 4, 0.3), add(col, 0.6)); back.position.set(0, 3.2, -0.8); g.add(back); for (const x of [-1.3, 1.3]) { const s = M(new T.ConeGeometry(0.25, 1.4, 6), add(c2, 0.8)); s.position.set(x, 5.6, -0.8); g.add(s); }
        const b = this.fwd(); g.position.copy(p).addScaledVector(b, -2.2); g.rotation.y = this.P.yaw; F.timed(g, 2.2, (o, k) => { o.children.forEach((m) => m.material.opacity = 0.7 * Math.sin(Math.min(1, k * 1.3) * Math.PI)); }); break; }
      case 'moonring': F.ring(p, 0xffffff, r, 0.5, 0.6); break;
      default: break;
    } }
  shieldVis(kind, col, col2, t) { if (this.shVis) this.shVis.userData.end = 1; const g = new T.Group(); const geo = kind === 'hex' ? new T.IcosahedronGeometry(1.5, 0) : new T.SphereGeometry(1.4, 18, 14); const m = M(geo, add(col, 0.22)); g.add(m);
    if (kind === 'hex') { const w = M(new T.IcosahedronGeometry(1.52, 0), new T.MeshBasicMaterial({ color: col2, wireframe: true, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending })); g.add(w); }
    if (kind === 'halo') { const h = M(new T.TorusGeometry(0.6, 0.06, 6, 30), add(0xfff2b0, 0.9)); h.rotation.x = Math.PI / 2; h.position.y = 1.4; g.add(h); }
    const orbs = []; if (kind === 'petals' || kind === 'static') for (let i = 0; i < 10; i++) { const s = this.sprite(i % 2 ? col : col2, 0.5); s.userData.a = i * 0.63; g.add(s); orbs.push(s); }
    this.shVis = g; const P = this.P; F.timed(g, t + 0.3, (o, k, dt, tt) => { o.position.copy(P.pos).setY(P.pos.y + 1); const sh = this.shield; const left = sh && this.shVis === o ? sh.v / sh.max : 0; m.material.opacity = 0.08 + 0.2 * left; o.rotation.y += 0.02; for (const s of orbs) { s.userData.a += 0.12; s.position.set(Math.cos(s.userData.a) * 1.6, Math.sin(s.userData.a * 2) * 0.6, Math.sin(s.userData.a) * 1.6); } if (o.userData.end) o.scale.multiplyScalar(0.85); }); }
  auraFx(col, col2, t, strong) { const g = new T.Group(); const r1 = M(new T.CylinderGeometry(0.75, 0.95, 2.3, 18, 1, true), add(col, strong ? 0.22 : 0.12)); r1.position.y = 1.1; g.add(r1); const P = this.P;
    F.timed(g, t, (o, k, dt, tt) => { o.position.copy(P.pos); r1.rotation.y += 0.1; r1.scale.set(1 + Math.sin(tt * 9) * 0.06, 1 + Math.sin(tt * 5) * 0.04, 1 + Math.cos(tt * 8) * 0.06); r1.material.opacity = (strong ? 0.22 : 0.12) * (k > 0.85 ? (1 - k) / 0.15 : 1); if (Math.random() < (strong ? 0.6 : 0.25)) F.burst(V().set(P.pos.x + (Math.random() - 0.5), P.pos.y + Math.random() * 2, P.pos.z + (Math.random() - 0.5)), Math.random() < 0.5 ? col : col2, 1, 1, 0.5, 0.25, -4); }); }
  // ---------- the cast pose: layered after the Soul Reaper pose layer (each technique names one of 12 poses) ----------
  wrap(model) { if (!model || model._bwc) return; const Pp = model.parts; if (!Pp || !Pp.armR) return; model._bwc = 1; const base = model.animate, me = this; const hips = Pp.torso.parent;
    model.animate = function (dt, pose) { base.call(model, dt, pose); const ps = me.pose; if (!ps || me.P.model !== model) return; const k = Math.min(1, ps.t / ps.dur), e = k < 0.35 ? k / 0.35 : 1, sw = k < 0.35 ? 0 : Math.min(1, (k - 0.35) / 0.25);
      const R = Pp.armR, L = Pp.armL, lr = (a, b, x) => a + (b - a) * x;
      const set = (A, x, z, el) => { A.sh.rotation.x = x; A.sh.rotation.z = z; A.el.rotation.x = el; };
      switch (ps.name) {
        case 'overhead': set(R, lr(-3.0 * e, -0.5, sw), 0.1, -0.2); set(L, lr(-2.8 * e, -0.6, sw), -0.1, -0.2); Pp.torso.rotation.x = lr(-0.2, 0.35, sw); break;
        case 'sweep': set(R, -1.5, lr(1.4 * e, -1.4, sw), -0.1); set(L, -0.4, -0.3, -0.3); Pp.torso.rotation.y = lr(0.8 * e, -0.9, sw); break;
        case 'thrust': set(R, lr(0.3 * e, -1.6, sw), 0.05, lr(-1.2 * e, 0, sw)); set(L, -0.5, -0.5, -0.8); Pp.torso.rotation.y = lr(-0.4 * e, 0.3, sw); break;
        case 'palm': set(R, lr(-0.6 * e, -1.55, sw), 0.15, -0.05); set(L, lr(-0.6 * e, -1.55, sw), -0.15, -0.05); Pp.torso.rotation.x = 0.12 * sw; break;
        case 'point': set(R, -1.6, 0.05, 0); set(L, 0.2, -0.3, -0.3); break;
        case 'bow': set(L, -1.6, -0.1, 0); set(R, -1.5, 0.3 * e, lr(-2.2 * e, -0.2, sw)); Pp.torso.rotation.y = -0.5; break;
        case 'raise': set(R, -2.9 * e, 0.3, -0.1); set(L, -2.9 * e, -0.3, -0.1); Pp.torso.rotation.x = -0.25 * e; if (Pp.head) Pp.head.rotation.x = -0.35 * e; break;
        case 'cross': set(R, -1.4, -0.9 * e, -1.2); set(L, -1.4, 0.9 * e, -1.2); break;
        case 'spin': Pp.torso.rotation.y = k * 6.283 * 2; set(R, -1.5, 1.4, 0); set(L, -0.3, -1.2, 0); break;
        case 'slam': set(R, lr(-3, -0.2, sw), 0, 0); set(L, lr(-3, -0.2, sw), 0, 0); hips.position.y -= 0.3 * sw; Pp.torso.rotation.x = 0.5 * sw; break;
        case 'dash': Pp.torso.rotation.x = 0.55; set(R, 0.9, 0.2, 0); set(L, 0.9, -0.2, 0); break;
        case 'guard': set(R, -1.3, -0.5, -1.4); set(L, -1.3, 0.5, -1.4); Pp.torso.rotation.x = 0.1; break;
      } }; }
}

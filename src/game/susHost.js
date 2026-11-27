// v1.117.x SUSANOO (Trae, Nov 10: "we need susanoo for the ems"). Eternal Mangekyo owners raise a giant spectral warrior of chakra.
// This host is the only piece in the main bundle: gating, chakra drain, damage reduction, slower movement, the attacks' damage, cooldown,
// the HUD button and the multiplayer visual code. The 3D warrior itself (geometry, glow, particles, swing animation) is its own small
// download, site/sux.js (built from src/sux/sus.js), fetched the first time an EMS owner (or another player's Susanoo) needs it.
import { wGate } from '../core/world.js';
import { eyesReady, sayEyesFirst } from './eyesGate.js'; // C11 eyes gate
import { Group, Mesh, BoxGeometry, CylinderGeometry, TorusGeometry, OctahedronGeometry, SphereGeometry, RingGeometry, PlaneGeometry,
  EdgesGeometry, LineSegments, LineBasicMaterial, MeshBasicMaterial, Sprite, SpriteMaterial, AdditiveBlending, NormalBlending, DoubleSide, Color, Vector3 } from 'three';
import { applyHit, aoe } from './combat.js';
import { eyeStage } from '../core/state.js';
import { bus } from '../core/events.js';
import { sfx } from './audio.js';
import { softDot } from './gfx.js';
import { h, $, keyName } from '../ui/dom.js';

// every number in one table, per stage [1 ribcage, 2 arms, 3 armored upper body + blade, 4 full body on legs (walks)]
import { deOf } from '../core/progress.js'; // eye XP (strain check)
// v1.120.1 move keys: 1-9 (jutsu slots 1-9); the Rin / clan keys still give moves 5-8, and the old sus9 key move 9. Consumes every slot press.
const SLOT_KEYS9 = ['jutsu1', 'jutsu2', 'jutsu3', 'jutsu4', 'jutsu5', 'jutsu6', 'jutsu7', 'jutsu8', 'jutsu9'];
function slotKeys(pr) { let s = 0; for (let i = 1; i <= 10; i++) if (pr['jutsu' + i]) { pr['jutsu' + i] = false; if (i < 10) s = i; } for (let i = 1; i <= 4; i++) if (pr['rin' + i]) { pr['rin' + i] = false; s = i + 4; } if (pr.sus9) { pr.sus9 = false; s = 9; } return s; }
export const SUS = {
  minChakra: 0.3,    // need 30% of max chakra to summon it
  startCost: 0.1,    // summoning costs 10% of max chakra, each next stage 6% more
  stepCost: 0.06,
  stepCd: 1.4,       // short wait before the next stage can be called
  holdOff: 0.7,      // hold P this long to dismiss it (touch: the ✕ button)
  drainPct: [0.01, 0.015, 0.02, 0.026],  // % of max chakra per second (chakra regen is paused while it stands) ...
  drainFlat: [2, 2.5, 3, 4],             // ... plus this much flat per second
  dr: [0.25, 0.35, 0.45, 0.5],          // damage taken is cut by this much (never invulnerable; the game's 90% mode cap still applies)
  speed: [0.85, 0.78, 0.62, 0.74],      // movement multiplier; no dodge roll while it stands. Stage 4 walks on its own legs
  cd: 30, burnCd: 45, // cooldown after dismissing it / after chakra runs dry
  light: { mult: 2.2, reach: 5.2, arc: -0.25, cd: 0.62, need: 2 },   // arm swing (stage 2+)
  heavy: { mult: 4.6, reach: 10, cd: 2.4, cost: 0.04, need: 3 },     // blade slash wave (stage 3+), costs 4% chakra
  reachScale: [1, 1.45, 2.2, 2.5], // reach grows with the warrior
  camera: [{ lift: 1.2, dist: 11, max: 16 }, { lift: 4.5, dist: 19, max: 26 }, { lift: 8, dist: 34, max: 50 }, { lift: 13, dist: 50, max: 72 }],
  stepShake: 0.35,
  // eye strain (Trae 5:36 PM): an EMS whose mastery is not maxed strains when Susanoo ends. Max = 600 Eternal Mangekyo eye XP (the XP the
  // Rinnegan evolution asks of it) or owning the Rinnegan. Blind for 6 s (stage 1-2), 7 s (stage 3), 8 s (stage 4).
  strainXp: 600, blind: [6, 6, 7, 8],
};
// Susanoo-only moveset (Trae 5:38 PM: "same as the tailed beast yu can't use no other moves but what susanoo upgrade moves yu got").
// While it stands, ONLY these work: normal jutsu, clan powers and items are locked. Slots 1-9 (keys 1-9; touch: the Susanoo move bar).
// mult = x (8 × melee multiplier) per hit, like the arm swings; cost = share of max chakra; cd seconds. The moves' code + VFX are in the lazy sux.js.
export const SUS_MOVES = [
  { id: 'guard', name: 'Rib Guard', icon: '🦴', st: 1, cd: 9, cost: 0.02, mult: 1.0, reach: 6, dr: 0.6, dur: 1.2 },          // parry pulse: 1.2 s of 60% less damage + a knock-back ring
  { id: 'palm', name: 'Spirit Palm', icon: '✋', st: 1, cd: 3.5, cost: 0.015, mult: 2.0, reach: 7 },                          // short shove
  { id: 'barrage', name: 'Twin Fist Barrage', icon: '👊', st: 2, cd: 8, cost: 0.03, mult: 0.65, hits: 6, reach: 8 },         // 6 alternating punches
  { id: 'grasp', name: 'Grasp & Slam', icon: '🤜', st: 2, cd: 11, cost: 0.035, mult: 3.6, reach: 11 },                         // grab the nearest foe, lift, slam
  { id: 'crescent', name: 'Crescent Blade', icon: '🌙', st: 3, cd: 6, cost: 0.03, mult: 2.4, reach: 14 },                      // wide 220° blade sweep
  { id: 'arrow', name: 'Storm Arrow', icon: '🏹', st: 3, cd: 10, cost: 0.05, mult: 4.2, reach: 60, chain: 2, chainMul: 0.5, charge: 0.8 }, // charged lightning bow shot, chains to 2
  { id: 'cleaver', name: 'Heaven Cleaver', icon: '⚔', st: 4, cd: 40, cost: 0.08, mult: 6.5, reach: 30, ring: 3, ringR: 18 },   // giant overhead slam + shockwave ring (long cd)
  { id: 'stomp', name: 'Stomp Quake', icon: '🦶', st: 4, cd: 9, cost: 0.025, mult: 2.0, reach: 14, stun: 0.8 },                // the stage 4 stomp, as a slot
  { id: 'starfall', name: 'Starfall Volley', icon: '✨', st: 4, cd: 24, cost: 0.06, mult: 0.7, n: 18, rad: 10, reach: 30 },     // arrows rain on an area
];
export const SUS_GCD = 0.55; // shared global cooldown between moves and arm swings
// colour presets (Trae, Nov 10 3:55 PM: players pick their own); p.susCol = preset id or '#rrggbb'; missing = violet
export const SUS_COLORS = [
  { id: 'violet', name: 'Violet', core: '#8a3cff', rim: '#dcc2ff' }, { id: 'crimson', name: 'Crimson', core: '#ff2440', rim: '#ffb3bd' },
  { id: 'azure', name: 'Azure Blue', core: '#2f86ff', rim: '#bfe2ff' }, { id: 'emerald', name: 'Emerald', core: '#14cf73', rim: '#b9ffd9' },
  { id: 'gold', name: 'Gold', core: '#ffae1f', rim: '#fff0b8' }, { id: 'shadow', name: 'Shadow', core: '#1a0f2a', rim: '#e8dcff', dark: true },
  { id: 'white', name: 'White', core: '#dfe8ff', rim: '#ffffff' },
];
const HEX = /^#[0-9a-f]{6}$/i;
export function susSpec(v) { const pre = SUS_COLORS.find(c => c.id === v || (HEX.test(String(v)) && c.core.toLowerCase() === String(v).toLowerCase())); if (pre) return pre;
  if (HEX.test(String(v))) { const c = new Color(v); const hsl = {}; c.getHSL(hsl); const r = new Color().setHSL(hsl.h, Math.min(1, hsl.s), Math.min(0.9, hsl.l + 0.32)); return { id: 'custom', name: 'Custom', core: '#' + c.getHexString(), rim: '#' + r.getHexString() }; }
  return SUS_COLORS[0]; }
export const susHexOf = (v) => susSpec(v).core; // what multiplayer carries (sc)
const T3 = { Group, Mesh, BoxGeometry, CylinderGeometry, TorusGeometry, OctahedronGeometry, SphereGeometry, RingGeometry, EdgesGeometry, LineSegments, LineBasicMaterial, MeshBasicMaterial, Sprite, SpriteMaterial, AdditiveBlending, NormalBlending, DoubleSide, Color, Vector3 };
let mod = null, loading = null;
export function loadSux() {
  if (mod) return Promise.resolve(mod);
  if (!loading) loading = import(new URL('sux.js' + new URL(import.meta.url).search, import.meta.url).href).then(m => { m.init({ T3, softDot }); if (m.moves) m.moves.init({ T3, softDot }); mod = m; return m; }).catch(e => { loading = null; throw e; });
  return loading;
}
const tmp = new Vector3();
export const susOwned = (p) => !!p && eyeStage(p, 'eternal') >= 1;

export class SusHost {
  constructor(game) { this.game = game; this.st = 0; this.stT = 0; this.T = 0; this.cd = 0; this.atkCd = 0; this.heavyCd = 0; this.stepCd = 0; this.view = null; this.force = false; this.swing = null; this.btn = null; this.hk = ''; this.pend = false; this.holdT = 0; this.mcd = {}; this.acts = []; this.guardT = 0; this.reqMove = 0; this.api = { applyHit, aoe }; }
  get p() { return this.game.profile; } get pl() { return this.game.player; }
  can() { return susOwned(this.p) || this.force; }
  // Susanoo never stacks with the other top forms (keeps Ryukami #1 and Divine Origin Rin's top form above it)
  other() { const g = this.game; if (g.fb && g.fb.on && g.fb.on()) return 'full beast form'; if (g.rin && g.rin.originT > 0) return 'Divine Origin'; if (g.cel && g.cel.godT > 0) return 'God form'; return ''; }
  on() { return this.st > 0; }
  stage() { return this.st; }
  spec() { return susSpec(this.p && this.p.susCol); }
  setColor(v) { const p = this.p; if (!p) return; p.susCol = susSpec(v).id === 'custom' ? susSpec(v).core : susSpec(v).id; if (this.view) this.view.setColor(this.spec()); this.hk = ''; }
  onSpawn() { this.end(true); this.cd = 0; }
  say(text, kind) { bus.emit('toast', { text, kind }); }
  lite() { const g = this.game; return !!((globalThis.SL && globalThis.SL.isTouch) || g.quality === 'low'); }
  // eye strain: 'auto' (by mastery), 'on' / 'off' = God Mode test toggle
  strains() { const p = this.p; if (!p) return false; if (this.strainMode === 'on') return true; if (this.strainMode === 'off') return false; return !(deOf(p, 'eternal').xp >= SUS.strainXp || eyeStage(p, 'rinnegan') >= 1); }
  blind(stage) { const dur = SUS.blind[Math.max(0, Math.min(3, stage - 1))]; this.blindT = dur; this.blindDur = dur; this.say('Your eyes burn. You can’t see!', 'warn');
    let o = document.getElementById('susBlind'); if (o) o.remove(); o = h('div', { class: 'susBlind', id: 'susBlind', style: { animationDuration: dur + 's' } }); ($('#ui') || document.body).append(o); document.body.classList.add('susBlinded');
    this.tear(true); }
  tear(on) { const pl = this.pl; const head = pl && pl.model && pl.model.parts && pl.model.parts.head; if (!head) return;
    if (on && !this.tears) { this.tears = susTears(head); } else if (!on && this.tears) { for (const m of this.tears) { m.parent && m.parent.remove(m); } this.tears = null; } }
  // P: summon stage 1 · P again: next stage (up to 4) · hold P / ✕: dismiss
  summon() {
    if (!wGate()) return false;
    const pl = this.pl, p = this.p; if (!pl || !p || pl.dead) return false;
    if (!this.can()) { this.say('Requires Eternal Mangekyo', 'warn'); sfx.error(); return false; }
    if (!eyesReady(p, this.force)) { sayEyesFirst(); return false; } // C11: eyes must be on (game/eyesGate.js); nothing is spent
    if (this.other()) { this.say(`Not while ${this.other()} is active`, 'warn'); return false; }
    if (this.cd > 0 && !p.godmode) { this.say(`Susanoo recharging (${Math.ceil(this.cd)}s)`, 'warn'); sfx.error(); return false; }
    if (pl.chakra < pl.maxChakra * SUS.minChakra && !p.godmode) { this.say(`Not enough chakra (need ${Math.round(SUS.minChakra * 100)}%)`, 'warn'); sfx.error(); return false; }
    if (!p.godmode) pl.chakra -= pl.maxChakra * SUS.startCost;
    if (this.blindT > 0) { this.say('You can’t see well enough to call it yet', 'warn'); return false; }
    this.endCol(); this.st = 1; this.peak = 1; this.strain = this.strains(); if (this.strain) setTimeout(() => this.say('Your eyes aren’t ready. Susanoo will strain them.', 'warn'), 900); this.stT = 0; this.T = 0; this.atkCd = 0; this.heavyCd = 0; this.stepCd = SUS.stepCd; this.game.shake(0.4); sfx.boom(); setTimeout(() => sfx.originStart && sfx.originStart(), 120);
    this.game.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 1.2, pl.pos.z), { n: 60, color: new Color(this.spec().rim).getHex(), color2: new Color(this.spec().core).getHex(), speed: 8, up: 5, life: 0.9, size: 0.7 });
    const c = this.game.cam; this.cam0 = { dist: c.dist, lift: c.lift || 0, maxD: c.maxD || 0 }; this.lift = 0; this.lx = 0; this.lz = 0; this.camSt = 0;
    this.say('SUSANOO · stage 1 · Ribcage', 'good'); loadSux().then(m => { if (this.on() && !this.view) this.view = m.build(this.game.scene, this.spec(), () => this.game.fx, this.lite()); }).catch(() => this.say('Susanoo visuals could not load (connection)', 'warn'));
    return true;
  }
  next() {
    const pl = this.pl, p = this.p; if (!this.on() || !pl) return false;
    if (this.st >= 4) { this.say('Susanoo is at full power (hold P to dismiss)'); return false; }
    if (this.stepCd > 0 && !p.godmode) { this.queued = true; return false; } // a press during the short step wait is kept and fires when it ends
    if (!p.godmode) { const c = pl.maxChakra * SUS.stepCost; if (pl.chakra < c + 1) { this.say('Not enough chakra for the next stage', 'warn'); sfx.error(); return false; } pl.chakra -= c; }
    this.queued = false; this.st += 1; this.peak = Math.max(this.peak || 1, this.st); this.stT = 0; this.stepCd = SUS.stepCd; this.game.shake(0.5 + 0.15 * this.st); sfx.boom();
    this.game.fx.emit(tmp.set(pl.pos.x, pl.pos.y + 2, pl.pos.z), { n: 40, color: new Color(this.spec().rim).getHex(), speed: 10, up: 6, life: 0.8, size: 0.9 });
    this.say(`SUSANOO · stage ${this.st} · ${['', 'Ribcage', 'Arms', 'Armored', 'Full Body'][this.st]}`, 'good'); return true;
  }
  toggle() { if (!this.on()) return this.summon(); return this.next(); } // God Mode / older callers
  end(silent, burn) {
    const pl = this.pl; const forced = !!burn || !!(pl && pl.chakra <= 1);
    if (this.st > 0 && !silent) { this.cd = burn ? SUS.burnCd : SUS.cd; sfx.originEnd && sfx.originEnd();
      // Trae 6:55 PM: it doesn't just vanish. It steps back down through each lower stage, the ribcage fades out, then (chakra out / forced) the eyes switch off
      if (this.view) { this.endCol(); this.col = { t: 0, from: this.st, vs: this.st, step: forced ? 0.25 : 0.09, fade: forced ? 1.3 : 0.5, forced, peak: this.peak || this.st, strain: this.strain, view: this.view, cam0: this.cam0, k: 1 }; this.view = null; }
      else this.afterCol(forced, this.peak || this.st, this.strain); }
    if (silent) { this.endCol(); this.unblind(); }
    if (this.st > 0 && (silent || !this.col)) this.camBack(this.cam0);
    this.acts = []; this.guardT = 0; this.busyT = 0; this.qMove = 0; this.reqMove = 0; this.mcd = {};
    this.st = 0; this.stT = 0; this.queued = false; this.swing = null; if (!this.col) this.lift = 0; this.pend = false; this.holdT = 0; if (this.view) { this.view.dispose(); this.view = null; }
  }
  camBack(c0) { c0 = c0 || {}; const c = this.game.cam; c.maxD = c0.maxD || 0; c.lift = c0.lift || 0; if (c0.dist) c.dist = c0.dist; }
  // what follows the collapse: eye strain (unless mastered) and, when chakra ran out / it was forced, the dojutsu switches off (same path as the O toggle)
  afterCol(forced, peak, strain) { if (strain) setTimeout(() => this.blind(peak), 0);
    const p = this.p, pw = this.game.powers; if (forced && p && p.eyesOn === true && pw) { try { pw.action('eyes'); } catch (e) {} } }
  endCol() { const c = this.col; if (!c) return; this.col = null; if (c.view) c.view.dispose(); this.camBack(c.cam0); this.lift = 0; }
  colUpdate(dt) { const c = this.col, pl = this.pl; if (!c) return; if (!pl) { this.endCol(); return; } c.t += dt;
    const down = (c.from - 1) * c.step; c.vs = Math.max(1, c.from - Math.floor(c.t / c.step)); c.k = c.t <= down ? 1 : Math.max(0, 1 - (c.t - down) / c.fade);
    const cv = SUS.camera[c.vs - 1], cam = this.game.cam, kk = Math.min(1, dt * 2.5); cam.lift = (cam.lift || 0) + (cv.lift - (cam.lift || 0)) * kk; cam.dist += (cv.dist - cam.dist) * kk * 0.6;
    c.view.update(dt, 99, c.vs, { pos: pl.pos, yaw: pl.yaw, fade: c.k }, 0, null);
    if (c.t > down + c.fade) { const f = c.forced, pk = c.peak, sn = c.strain; this.endCol(); this.afterCol(f, pk, sn); } }
  // player.js calls this once per frame with the frame's one-shot presses and held keys, before its own actions
  input(pr, pl, held) {
    const fb = this.game.fb; if (fb && (fb.on() || fb.fz)) { if (pr.susanoo) { pr.susanoo = false; fb.fuse(); } if (pr.susanooOff) { pr.susanooOff = false; if (fb.fz) fb.unfuse(); }
      if (fb.kitOn && fb.kitOn()) { const slot = slotKeys(pr) || fb.reqMove || 0; fb.reqMove = 0; if (slot) fb.useSlot(slot); } // v1.118.5 Nine-Tails move bar
      return; } // v1.118.5 in Full Beast form P / 🛡 = Susanoo Fusion (Nine-Tails only)
    if (pr.susanooOff) { pr.susanooOff = false; if (this.on()) { this.end(false); this.say('Susanoo dismissed'); } }
    if (pr.susanoo) { pr.susanoo = false; if (!this.on()) this.summon(); else { this.pend = true; this.holdT = performance.now(); } }
    if (this.pend) { if (held && held.susanoo) { if (performance.now() - this.holdT >= SUS.holdOff * 1000) { this.pend = false; this.end(false); this.say('Susanoo dismissed'); } } else { this.pend = false; this.next(); } }
    if (!this.on()) { this.reqMove = 0; return; }
    pr.dodge = false; // too heavy to roll
    const st = this.st;
    // Susanoo moves: keys 1-4 (jutsu slots), 5-8 (Rin slots), 9; or a tap on the move bar. Everything else is locked (player.js)
    const slot = slotKeys(pr) || this.reqMove; this.reqMove = 0;
    if (slot) this.useMove(slot);
    if (pr.heavy) { pr.heavy = false; pl.queued = null; this.attack('heavy', st, pl); }
    if (pr.light) { pr.light = false; pl.queued = null; this.attack('light', st, pl); }
  }
  attack(kind, st, pl) {
    const a = SUS[kind]; if (st < a.need) { this.say(kind === 'heavy' ? 'The blade forms at stage 3 (⚡ Transform / P)' : 'The arms form at stage 2 (⚡ Transform / P)', 'warn'); return; }
    if (kind === 'heavy' ? this.heavyCd > 0 || this.atkCd > 0.3 : this.atkCd > 0) return; if (this.busyT > 0) return;
    if (kind === 'heavy') { if (pl.chakra < pl.maxChakra * a.cost && !this.p.godmode) { this.say('Not enough chakra', 'warn'); return; } if (!this.p.godmode) pl.chakra -= pl.maxChakra * a.cost; this.heavyCd = a.cd; this.atkCd = 0.7; }
    else this.atkCd = a.cd;
    pl.autoFace(this.reach(kind) + 2); this.swing = { kind, t: 0, done: false, side: kind === 'light' ? (this.side = -(this.side || 1)) : 1 };
    pl.setState && pl.setState(kind === 'heavy' ? 'heavy' : 'light1'); pl.hitDone = true; // the avatar mimes it (other players see the swing); the damage comes from the Susanoo below
    if (this.view) this.view.swing(kind, this.swing.side); sfx.heavy();
  }
  move(i) { return SUS_MOVES[i - 1]; }
  moveCd(id) { return this.mcd[id] || 0; }
  useMove(i) {
    const m = SUS_MOVES[i - 1], pl = this.pl, p = this.p; if (!m || !pl || !this.on()) return false;
    if (this.st < m.st) { this.say(`${m.name} unlocks at Susanoo stage ${m.st}`, 'warn'); sfx.error(); return false; }
    if (this.moveCd(m.id) > 0) { this.say(`${m.name} in ${Math.ceil(this.moveCd(m.id))}s`, 'warn'); return false; }
    if (this.atkCd > 0.05 || this.busyT > 0) { this.qMove = i; return false; } // global cooldown: keep the press for a moment
    const cost = pl.maxChakra * m.cost; if (!p.godmode) { if (pl.chakra < cost + 1) { this.say('Not enough chakra', 'warn'); sfx.error(); return false; } pl.chakra -= cost; }
    if (!mod || !mod.moves) { this.say('Susanoo is still forming…', 'warn'); return false; }
    this.mcd[m.id] = m.cd; this.atkCd = SUS_GCD; this.qMove = 0; this.lastMove = m.id;
    try { mod.moves.run(this, m, this.st); } catch (e) { console.warn('sus move', e); }
    bus.emit('susmove', { id: m.id }); this.hk = ''; return true;
  }
  // everything that is not a Susanoo move is locked while it stands (jutsu, Rin/clan powers, items, other forms)
  lockOthers(pr) { let hit = false;
    for (const a of ['throw', 'pill', 'origin', 'realm', 'beast', 'sage', 'gates', 'formUp', 'formDown', 'formSkill', 'baryon', 'kcm1', 'kcm2', 'sagekcm', 'so6p', 'fullbeast']) if (pr[a]) { pr[a] = false; hit = true; }
    slotKeys(pr);
    if (hit) this.lockSay(); }
  lockSay() { const t = performance.now(); if (t - (this.lsT || 0) < 1500) return; this.lsT = t; bus.emit('toast', { text: '🛡 Susanoo: Susanoo moves only', kind: 'warn', quiet: true }); }
  act(life, fn) { this.acts.push({ t: 0, life, fn }); } // timed move effects (used by the lazy chunk)
  reach(kind) { return SUS[kind].reach * SUS.reachScale[Math.max(0, this.st - 1)]; }
  hit(kind, pl) { // damage lands mid-swing
    const a = SUS[kind], d = pl.d; const f = pl.forward(); let any = false; const col = new Color(this.spec().rim).getHex(); const reach = this.reach(kind);
    for (const e of this.game.enemies) {
      if (e.dead) continue; const dx = e.pos.x - pl.pos.x, dz = e.pos.z - pl.pos.z, dist = Math.hypot(dx, dz); if (dist > reach + e.radius || Math.abs(e.pos.y - pl.pos.y) > 9) continue;
      const dot = dist > 0.01 ? (dx * f.x + dz * f.z) / dist : 1;
      if (kind === 'light' ? dot < a.arc : (dot < 0.35 && dist > 2.5)) continue;
      let dmg = 8 * d.meleeMul * a.mult; const crit = Math.random() < d.crit; if (crit) dmg *= 1.75;
      const r = applyHit(this.game, e, { dmg, from: pl, crit, kind: 'melee', sus: kind, knock: kind === 'heavy' ? 16 : 9, launch: kind === 'heavy' ? 6 : 3, heavy: kind === 'heavy', ignoreBlock: kind === 'heavy' });
      if (r === 'hit' || r === 'block') any = true; this.game.fx.emit(tmp.set(e.pos.x, e.pos.y + 1.2, e.pos.z), { n: 14, color: col, color2: 0xffffff, speed: 6, life: 0.45, size: 0.5 });
    }
    this.game.shake(kind === 'heavy' ? 0.6 : 0.3); if (any) { sfx.hit(); this.game.hitstop = 0.05; }
    if (kind === 'heavy' && this.view) this.view.wave(pl.pos, f, reach);
  }
  unblind() { this.blindT = 0; const o = document.getElementById('susBlind'); if (o) o.remove(); document.body.classList.remove('susBlinded'); this.tear(false); }
  // combat hooks (powers.js multiplies these in)
  dmgIn() { const s = this.st; return s ? (1 - SUS.dr[s - 1]) * (this.guardT > 0 ? 1 - SUS_MOVES[0].dr : 1) : 1; }
  speedMul() { const s = this.st; return s ? SUS.speed[s - 1] : 1; }
  update(dt) {
    this.game.lastDt = dt;
    if (this.blindT > 0) { this.blindT -= dt; if (this.tears) { const k = Math.min(1, Math.max(0, this.blindT + 1.5) / 1.5); for (const m of this.tears) m.material.opacity = 0.9 * k; } if (this.blindT <= 0) this.unblind(); }
    if (this.col) this.colUpdate(dt);
    for (const k in this.mcd) this.mcd[k] = Math.max(0, this.mcd[k] - dt); this.guardT = Math.max(0, this.guardT - dt); this.busyT = Math.max(0, (this.busyT || 0) - dt);
    if (this.acts.length) { for (const a of this.acts) { a.t += dt; try { a.fn(a.t, dt); } catch (e) { a.t = a.life; } } this.acts = this.acts.filter(a => a.t < a.life && this.st > 0); }
    if (this.qMove && this.atkCd <= 0.05 && !(this.busyT > 0) && this.st > 0) { const q = this.qMove; this.qMove = 0; this.useMove(q); }
    this.cd = Math.max(0, this.cd - dt); this.atkCd = Math.max(0, this.atkCd - dt); this.heavyCd = Math.max(0, this.heavyCd - dt); this.stepCd = Math.max(0, this.stepCd - dt);
    const pl = this.pl; if (this.st > 0) {
      if (!pl || pl.dead || !this.can() || this.other()) { this.end(false); }
      else if (!eyesReady(this.p, this.force)) { this.end(false); this.say('👁 Your eyes switched off · Susanoo fades', 'warn'); } // C11: eyes off mid-form ends it
      else {
        this.T += dt; this.stT += dt; if (this.queued && this.stepCd <= 0) this.next(); const i = this.st - 1;
        if (!this.p.godmode) pl.chakra -= (pl.maxChakra * SUS.drainPct[i] + SUS.drainFlat[i] + pl.d.chakraRegen) * dt; // regen paused: cancel this frame's regen too
        if (pl.chakra <= 0) { pl.chakra = 0; this.end(false, true); this.say(`Chakra ran dry. Susanoo collapses (${SUS.burnCd}s)`, 'warn'); }
        else {
          const s = this.swing; if (s) { s.t += dt; const at = s.kind === 'heavy' ? 0.38 : 0.2; if (!s.done && s.t >= at) { s.done = true; this.hit(s.kind, pl); } if (s.t > 0.8) this.swing = null; }
          const st = this.st, cv = SUS.camera[st - 1], c = this.game.cam, k = Math.min(1, dt * 2.5), por = innerHeight > innerWidth ? 1.3 : 1; // pull the camera back and up so the whole warrior fits
          c.lift = (c.lift || 0) + (cv.lift - (c.lift || 0)) * k; c.maxD = cv.max * por;
          if (st !== this.camSt) { this.camSt = st; this.camGoal = cv.dist * por; } // eases out once per stage; the wheel / pinch can zoom after
          if (this.camGoal) { c.dist += (this.camGoal - c.dist) * k; if (Math.abs(this.camGoal - c.dist) < 0.4) this.camGoal = 0; }
          const move = Math.min(1, (pl.speedNow || 0) / 4);
          if (this.view) this.view.update(dt, this.stT, st, pl, move, (fp) => { this.game.shake(SUS.stepShake); this.game.fx.dust(fp); this.game.fx.dust(tmp.set(fp.x + 1.5, fp.y, fp.z)); sfx.land && sfx.land(); });
        }
      }
    }
    this.hud();
  }
  // after the player's model is placed each frame: lift the avatar into the forehead crystal (stage 2 and up), hovering
  post(dt) { const pl = this.pl; if (!(this.on() || this.col) || !pl || !pl.model) return; const st = this.st || this.col.vs, m = pl.model.root, view = this.view || (this.col && this.col.view);
    let want = 0, wx = 0, wz = 0; if (view && st >= 2) { const v = view.crystalPos(tmp); want = v.y - pl.pos.y - 0.9; wx = v.x - pl.pos.x; wz = v.z - pl.pos.z; }
    const k = Math.min(1, dt * 3); this.lift = (this.lift || 0) + (want - (this.lift || 0)) * k; this.lx = (this.lx || 0) + (wx - (this.lx || 0)) * k; this.lz = (this.lz || 0) + (wz - (this.lz || 0)) * k;
    m.position.set(pl.pos.x + this.lx, pl.pos.y + this.lift + (st >= 2 ? Math.sin(this.T * 2) * 0.06 : 0), pl.pos.z + this.lz); }
  // multiplayer: su = stage 1-4 (0/absent = off), sc = the colour as '#rrggbb'
  vx(v) { const s = this.st || (this.col ? this.col.vs : 0); if (s) { v.su = s; v.sc = this.spec().core; } if (this.blindT > 0) v.sbl = 1; } // sbl = eye strain tear streak (v1.117.x)
  // ---- HUD (Trae 5:40 PM: no Susanoo button on the screen; summon / next stage / dismiss live in the Transformations panel, P on desktop).
  // While it stands the jutsu / Rin / item buttons hide and the Susanoo MOVE BAR takes their place (restored on dismiss).
  hud() {
    const app = globalThis.SL; const on = !!(this.on() && this.pl && app && app.playing); const touch = !!(app && app.isTouch);
    document.body.classList.toggle('susOn', on);
    if (!this.bar) { if (!on) return;
      this.bar = h('div', { class: 'susMoves', id: 'susMoves', 'aria-label': 'Susanoo moves' }); ($('#ui') || document.body).append(this.bar); this.mb = []; }
    const sp = this.spec(); const cds = SUS_MOVES.map(m => Math.ceil(this.moveCd(m.id)));
    const hk = [on, this.st, touch, sp.core, ...cds, this.guardT > 0].join();
    if (hk === this.hk) return; this.hk = hk;
    const bar = this.bar; bar.style.display = on ? '' : 'none'; bar.classList.toggle('touch', touch); if (!on) return;
    bar.style.setProperty('--sc', sp.dark ? sp.rim : sp.core); bar.style.setProperty('--sr', sp.rim);
    const keys = SLOT_KEYS9; const ks = (app.settings && app.settings.keys) || {};
    SUS_MOVES.forEach((m, i) => {
      let b = this.mb[i];
      if (!b) { b = h('button', { class: 'susMv', 'data-sus': m.id, 'aria-label': m.name, title: m.name, draggable: 'false' }, h('span', { class: 'k' }), h('span', { class: 'ic' }, m.icon), h('span', { class: 'n' }, m.name), h('span', { class: 'cd' }));
        b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); this.reqMove = i + 1; });
        const up = () => b.classList.remove('down'); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('click', e => e.preventDefault());
        this.mb[i] = b; bar.append(b); }
      const lock = this.st < m.st; b.style.display = lock ? 'none' : ''; b.classList.toggle('cdOn', cds[i] > 0); b.classList.toggle('on', m.id === 'guard' && this.guardT > 0);
      b.querySelector('.cd').textContent = cds[i] > 0 ? cds[i] : ''; b.querySelector('.k').textContent = touch ? '' : (ks[keys[i]] ? keyName(ks[keys[i]]) : String(i + 1));
    });
  }
}

// other players' Susanoo (mpx.js calls this from each remote player's visuals with their su / sc)
// a thin, clean red streak under each eye (non-graphic): two small flat planes on the head, fading
export function susTears(head) { const out = []; for (const sx of [-1, 1]) { const m = new Mesh(new PlaneGeometry(0.02, 0.1), new MeshBasicMaterial({ color: 0xc0101c, transparent: true, opacity: 0.9, depthWrite: false })); m.position.set(sx * 0.09, -0.005, 0.244); head.add(m); out.push(m); } return out; }
export function susTearRemote(rp, on) { const head = rp.model && rp.model.parts && rp.model.parts.head; if (!head) return; if (on && !rp.susTears) rp.susTears = susTears(head); else if (!on && rp.susTears) { for (const m of rp.susTears) m.parent && m.parent.remove(m); rp.susTears = null; } }
export function susRemote(rp, st, sc, dt, G) {
  st = Math.max(0, Math.min(4, st | 0)); if (!st) { if (rp.susV) { rp.susV.dispose(); rp.susV = null; } rp.susSt = 0; return; }
  const spec = susSpec(HEX.test(String(sc)) ? sc : 'violet');
  if (!rp.susV) { if (rp.susL) return; rp.susL = 1; loadSux().then(m => { rp.susL = 0; if (!rp.susV && rp.model) { rp.susV = m.build(G.scene, spec, () => G.fx, true); rp.susC = spec.core; } }).catch(() => { rp.susL = 0; }); return; }
  if (rp.susC !== spec.core) { rp.susV.setColor(spec); rp.susC = spec.core; }
  if (rp.susSt !== st) { rp.susSt = st; rp.susStT = 0; } rp.susStT = (rp.susStT || 0) + dt;
  const mv = Math.min(1, (rp.speed || 0) / 4);
  rp.susV.update(dt, rp.susStT, st, { pos: rp.pos, yaw: rp.yaw }, mv, st >= 4 ? (fp) => { G.fx.dust(fp); } : null);
  if (rp.state === 'heavy' && rp.susLast !== 'heavy') rp.susV.swing('heavy', 1); else if (/^light/.test(rp.state || '') && rp.susLast !== rp.state) rp.susV.swing('light', (rp.susSide = -(rp.susSide || 1)));
  rp.susLast = rp.state;
  if (st >= 2) { const v = rp.susV.crystalPos(tmp); rp.model.root.position.set(v.x, v.y - 0.9, v.z); }
}
export function susMoveRemote(rp, id, G) { if (!rp || !rp.pos) return; const sc = rp.vx && rp.vx.sc; const spec = susSpec(HEX.test(String(sc)) ? sc : 'violet'); loadSux().then(m => { if (m.moves) m.moves.remote(rp, String(id), G, spec); }).catch(() => {}); }
export function susRemoteEnd(rp) { if (rp.susV) { rp.susV.dispose(); rp.susV = null; } }

// ---- the Susanoo card in Menu → Bloodline → Dojutsu: colour picker (anyone can preview it), status and controls ----
export function susPanel(app, el) {
  const p = app.profile; if (!p) return; const g = app.game; const owned = susOwned(p); const k = app.settings && app.settings.keys && app.settings.keys.susanoo;
  const cur = susSpec(p.susCol); const sw = (c) => h('button', { class: 'susSw' + (cur.core === c.core ? ' on' : ''), 'data-suscol': c.id, title: c.name, 'aria-label': c.name, style: { '--c': c.core, '--r': c.rim },
    onclick: () => { if (g && g.sus) g.sus.setColor(c.id); else p.susCol = c.id; try { app.autosave && app.autosave(); } catch (e) {} redraw(); } }, h('i'), h('small', {}, c.name));
  const hue = (() => { const hsl = {}; new Color(cur.core).getHSL(hsl); return Math.round(hsl.h * 360); })();
  const slider = h('input', { type: 'range', min: '0', max: '359', value: String(hue), id: 'susHue', 'aria-label': 'Custom Susanoo hue', class: 'susHue',
    oninput: (e) => { const col = '#' + new Color().setHSL(Number(e.target.value) / 360, 0.95, 0.56).getHexString(); if (g && g.sus) g.sus.setColor(col); else p.susCol = col; prev.style.setProperty('--c', col); prev.style.setProperty('--r', susSpec(col).rim); },
    onchange: () => { try { app.autosave && app.autosave(); } catch (e) {} redraw(); } });
  const prev = h('span', { class: 'susPrev', style: { '--c': cur.core, '--r': cur.rim } });
  const box = h('div', { class: 'card susCard', id: 'susCard' },
    h('h3', {}, '🛡 Susanoo'),
    h('p', { class: owned ? '' : 'muted' }, owned ? `Your Eternal Mangekyo can raise a giant chakra warrior. ${app.isTouch ? 'Open ⚡ Transform and tap Susanoo' : `Press ${k ? keyName(k) : 'P'} (or use ⚡ Transform)`} to summon the ribcage, then again for each stage: arms → armor and blade → the full warrior on its own legs, which you walk around in. Each stage takes less damage (up to ${Math.round(SUS.dr[3] * 100)}%) and burns more chakra. While it stands you can only use Susanoo moves (more unlock each stage: Rib Guard and Spirit Palm, then Twin Fist Barrage and Grasp & Slam, Crescent Blade and Storm Arrow, then Heaven Cleaver, Stomp Quake and Starfall Volley), and you cannot roll. ${app.isTouch ? 'Tap Dismiss in ⚡ Transform' : `Hold ${k ? keyName(k) : 'P'}`} to dismiss it; then it needs ${SUS.cd}s to recharge (${SUS.burnCd}s if your chakra runs dry).` : 'Requires Eternal Mangekyo. You can already choose its colour below.'),
    h('div', { class: 'susLab' }, 'Colour'), h('div', { class: 'susSws' }, ...SUS_COLORS.map(sw)),
    h('div', { class: 'susLab' }, 'Custom hue ', prev), slider,
    owned && g && g.sus ? h('div', { class: 'row' }, h('span', { class: 'muted' }, g.sus.on() ? 'Active now' : g.sus.cd > 0 ? `Recharging (${Math.ceil(g.sus.cd)}s)` : 'Ready')) : null);
  const redraw = () => { const n = h('div'); susPanel(app, n); box.replaceWith(...n.childNodes); };
  el.append(box);
}

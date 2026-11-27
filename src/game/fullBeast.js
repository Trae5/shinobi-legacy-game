// v1.116 Full Tailed Beast transformation (unlocks at beast sync 8): the shinobi becomes their giant tailed beast for 30 s.
// v1.117.7 (Trae, Nov 10: "make sure tailed beast are that big too and start on their new models"): the full form is an original
// code-built creature per beast standing ~25 m tall (~13-14x a shinobi, Susanoo stage 4 scale) with the shinobi in a crown crystal on its head,
// a pulled-back camera, heavy steps, the body as hitbox and its own moveset. Everything heavy (models, moves, the transformed-state logic)
// lives in the lazy chunk site/bx.js (src/bx/*); this file is the thin always-loaded host: numbers, unlock check, toggle, cooldown ticks.
// The chunk installs the transformed-state methods onto FullBeast.prototype when it arrives (src/bx/host.js).
import { wGate } from '../core/world.js';
import { eyesReady, sayEyesFirst } from './eyesGate.js'; // C11 eyes gate
import * as THREE from 'three';
import { buildBeast } from './beastModel.js';
import { assetBase } from './g3dHost.js';
import { applyHit, spawnProjectile, aoe } from './combat.js';
import { basic, softDot, toon } from './gfx.js';
import { sfx } from './audio.js';
import { bus } from '../core/events.js';
import { BEASTS } from '../core/data.js';
import { fullBeastUnlocked, beastInfo, beastCdMul } from '../core/progress.js';
import { susOwned, susSpec } from './susHost.js';
import { deOf } from '../core/progress.js';
// v1.118.5 Nine-Tails Susanoo Fusion (Nine-Tails only, in Full Beast form): dmg / armor replace the full form's x1.8 / 50% · drain = share of max chakra per s ·
// the beast's own clock pauses while fused · gate: Nine-Tails sync Lv 9 + Eternal Mangekyo with 300 eye XP (half the strain mastery), or admin /givefusion
// (the moves' own numbers live in the lazy chunk: src/bx/kitData.js)
export const FZ = { dur: 20, cd: 120, cost: 0.25, drain: 0.03, dmg: 2.2, armor: 0.65, speed: 0.92, reach: 1.2, syncLv: 9, emsXp: 300, exitDur: 2.2 };
export function fuseWhy(p) { if (!p || !p.powers.beast) return 'No tailed beast is sealed inside you'; if (p.powers.beast !== 'ninetails') return 'Only the Nine-Tails can fuse with Susanoo';
  if (p.godmode || p.fzGrant || p.powers.formGrant) return ''; if (!susOwned(p)) return 'Susanoo Fusion needs Susanoo (Eternal Mangekyo)';
  const bi = beastInfo(p); if (!bi || bi.sync < FZ.syncLv) return `Susanoo Fusion unlocks at Nine-Tails sync Lv ${FZ.syncLv}`;
  const xp = deOf(p, 'eternal').xp || 0; if (xp < FZ.emsXp) return `Susanoo Fusion needs ${FZ.emsXp} Eternal Mangekyo eye XP (${Math.floor(xp)}/${FZ.emsXp})`; return ''; }
// height: the full form's standing height in metres (a shinobi is ~1.85 m) · reach: melee reach multiplier · R*: attack radii in metres
export const FB = { dur: 30, cooldown: 90, cost: 0.5, dmg: 1.8, armor: 0.5, speed: 1.35, scale: 1.5, bombCd: 6, sweepCd: 4, roarCd: 9,
  height: 25.5, reach: 5, entryR: 20, sweepR: 20, roarR: 28, bombR: 18, stepShake: 0.35, wardCut: 0.6 };
const T3 = { Group: THREE.Group, Mesh: THREE.Mesh, BoxGeometry: THREE.BoxGeometry, CylinderGeometry: THREE.CylinderGeometry, ConeGeometry: THREE.ConeGeometry, SphereGeometry: THREE.SphereGeometry,
  TorusGeometry: THREE.TorusGeometry, OctahedronGeometry: THREE.OctahedronGeometry, PlaneGeometry: THREE.PlaneGeometry, MeshBasicMaterial: THREE.MeshBasicMaterial, Sprite: THREE.Sprite, SpriteMaterial: THREE.SpriteMaterial,
  Color: THREE.Color, Vector3: THREE.Vector3, AdditiveBlending: THREE.AdditiveBlending, DoubleSide: THREE.DoubleSide, BackSide: THREE.BackSide };
let bxMod = null, bxLoading = null;
export const lowGfx = (g) => !!((g && g.quality && g.quality !== 'high') || (globalThis.matchMedia && matchMedia('(pointer: coarse)').matches));
export function loadBx() { if (bxMod) return Promise.resolve(bxMod);
  if (!bxLoading) bxLoading = import(new URL('bx.js' + new URL(import.meta.url).search, import.meta.url).href).then(m => {
    return Promise.resolve(m.init({ T: T3, toon, basic, softDot, applyHit, spawnProjectile, aoe, sfx, bus, BEASTS, FB, FZ, susSpec, lowGfx, makeFullBeast, beastCdMul, MS: THREE.MeshStandardMaterial, ab: assetBase })).then(() => { Object.assign(FullBeast.prototype, m.hostMethods()); bxMod = m; return m; }); }).catch(e => { bxLoading = null; throw e; });
  return bxLoading; }
export const bxReady = () => bxMod;
// other players' fused form (mpx: v.fz with v.sc), a no-op until bx.js is in
export function fzRemote(rp, m, on, sc, dt, t) { if (bxMod && bxMod.fzRemote) bxMod.fzRemote(rp, m, on, sc, dt, t); }
// a full-size beast (new model when bx.js is in, else the old rig scaled up, used only for other players while the chunk downloads); B.isBx tells which
export function makeFullBeast(id, low) { if (bxMod) { const B = bxMod.buildBx(id, { low, scale: 1 }); const s = FB.height / B.H; B.baseScale = s; B.root.scale.setScalar(s); B.isBx = true; return B; }
  const m = buildBeast(id); m.root.scale.setScalar(FB.scale); m.baseScale = FB.scale; m.bodyR = 3; m.isBx = false; m.attack = () => {}; m.crystalPos = null; return m; }
export class FullBeast {
  constructor(game) { this.game = game; this.t = 0; this.T = 0; this.cd = 0; this.bombCdT = 0; this.sweepT = 0; this.roarT = 0; this.pounceT = 0; this.sigT = 0; this.m = null; this.aura = null; this.stepN = 0; this.plState = ''; this.fz = 0; this.fzT = 0; this.fzCd = 0; this.exit = null; }
  get pl() { return this.game.player; } get p() { return this.pl && this.pl.profile; }
  on() { return this.T > 0; }
  can() { const p = this.p; return !!(p && p.powers.beast && fullBeastUnlocked(p)); }
  dmgMul() { return this.T > 0 ? (this.fz ? FZ.dmg : FB.dmg) : 1; } speedMul() { return this.T > 0 ? FB.speed * (this.fz ? FZ.speed : 1) : 1; }
  reachMul() { return this.T > 0 ? FB.reach * (this.fz ? FZ.reach : 1) : 1; }
  preHit(target, hit) { if (this.T > 0 && target === this.pl && hit && hit.dmg) { hit.dmg *= 1 - (this.fz ? FZ.armor : FB.armor); if (this.wardT > 0) hit.dmg *= 1 - FB.wardCut; if (this.braceT > 0) hit.dmg *= 0.4; } return null; }
  toggle() { if (!wGate()) return false; const pl = this.pl, p = this.p, g = this.game; if (!pl || pl.dead || this.busy) return false; const say = (text, kind) => bus.emit('toast', { text, kind });
    if (this.T > 0) { this.end(); say('You return to human form'); return true; }
    if (!p.powers.beast) { say('No tailed beast is sealed inside you', 'warn'); sfx.error(); return false; }
    if (!this.can()) { say('Full beast transformation unlocks at beast sync Lv 8', 'warn'); sfx.error(); return false; }
    if (g.sus && g.sus.on && g.sus.on()) { say('Dismiss your Susanoo first', 'warn'); return false; }
    if (this.cd > 0) { say(`Your beast needs ${Math.ceil(this.cd)}s to recover`, 'warn'); return false; }
    if (pl.chakra < pl.maxChakra * FB.cost) { say('Not enough chakra (needs half your chakra)', 'warn'); sfx.error(); return false; }
    const go = () => { this.busy = false; if (!this.pl || this.pl.dead || this.T > 0) return; if (this.pl.chakra < this.pl.maxChakra * FB.cost) return; this.pl.chakra -= this.pl.maxChakra * FB.cost; this.T = FB.dur; this.cd = FB.cooldown * beastCdMul(this.p); try { this.start(); } catch (e) { try { this.end(); } catch (e2) {} this.T = 0; this.cd = 0; this.pl.chakra = Math.min(this.pl.maxChakra, this.pl.chakra + this.pl.maxChakra * FB.cost); say('Could not form the beast, try again', 'warn'); } }; // C11: a failed mount never leaves a model-less Full Beast
    if (bxMod) { go(); return true; }
    this.busy = true; say('🐉 Your beast is waking…'); loadBx().then(go).catch(() => { this.busy = false; say('Could not load the beast, try again', 'warn'); }); return true; }
  // v1.118.5 Susanoo Fusion: P / the 🛡 row while in Full Beast form. Again (or ✕ Unfuse) = back to the plain Full Beast
  fuse() { const pl = this.pl, p = this.p; const say = (text, kind) => bus.emit('toast', { text, kind }); if (!pl || pl.dead) return false;
    if (this.fz) { this.unfuse(); return true; }
    const why = fuseWhy(p); if (why) { say(why === 'Only the Nine-Tails can fuse with Susanoo' ? '🦊 Only the Nine-Tails can fuse with Susanoo' : why, 'warn'); sfx.error(); return false; }
    if (!eyesReady(p, this.game.sus && this.game.sus.force)) { sayEyesFirst(); return false; } // C11: eyes must be on (game/eyesGate.js); nothing is spent
    if (!(this.T > 0)) { say('Become the Full Beast first (🐉 Full Beast), then fuse', 'warn'); return false; }
    if (!bxMod || !this.m || !this.m.isBx) { say('Your beast is still forming…', 'warn'); return false; }
    if (this.fzCd > 0 && !p.godmode) { say(`Susanoo Fusion recharging (${Math.ceil(this.fzCd)}s)`, 'warn'); return false; }
    if (pl.chakra < pl.maxChakra * FZ.cost && !p.godmode) { say(`Not enough chakra for Susanoo Fusion (needs ${Math.round(FZ.cost * 100)}%)`, 'warn'); sfx.error(); return false; }
    if (!p.godmode) pl.chakra -= pl.maxChakra * FZ.cost; return this.fuseOn(); }
  fuseOn() { return false; } unfuse() { this.fz = 0; return false; } exitTick() {} exitDone() { this.exit = null; }
  // until bx.js is in, the transformed-state methods are no-ops (the form can't be on before the chunk arrives)
  end() { this.T = 0; } post() {} bomb() { return false; } sweep() { return false; } roar() { return false; } pounceMove() { return false; } sigMove() { return false; } vxAtk() { return 0; }
  status() { return { on: this.T, cd: this.cd, can: this.can(), bomb: this.bombCdT, sweep: this.sweepT, roar: this.roarT, pounce: this.pounceT, sig: this.sigT, fz: 0, fzCd: this.fzCd, ...this.fzInfo() }; }
  fzInfo() { const p = this.p; return { fzOk: !!(p && (p.godmode || p.fzGrant)), fzNine: !!(p && p.powers.beast === 'ninetails') }; }
  tick() {}
  update(dt) { this.t += dt; if (this.cd > 0) this.cd -= dt; if (this.pounceT > 0) this.pounceT -= dt; if (this.sigT > 0) this.sigT -= dt; if (this.bombCdT > 0) this.bombCdT -= dt; if (this.sweepT > 0) this.sweepT -= dt; if (this.roarT > 0) this.roarT -= dt; if (this.fzCd > 0 && !this.fz) this.fzCd -= dt;
    if (!bxMod && !bxLoading && this.t > 4 && this.can()) loadBx().catch(() => {}); // fetch the beast early for players who can transform
    if (this.T > 0) this.tick(dt); else if (this.exit) this.exitTick(dt); }
}

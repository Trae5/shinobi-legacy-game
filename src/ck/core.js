// v1.118 CLAN PACK — shared runtime chunk (site/ck_core.js), loaded by game/ckHost.js.
// What lives here: the module registry every pack chunk plugs into, the nullify engine (spear / Annihilation / later Venuzdonoa + Magic Eyes),
// interrupt immunity, procedural sounds, Clan Details (every clan), the owner's 🧬 Clan Pack tab, remote visuals fan-out and the CSS.
//
// HOW A CLAN CHUNK PLUGS IN (src/ck/<id>.js → site/ck_<id>.js):
//   export function create(K) { return { ...hooks } }   K = this kit (deps, game, p(), pl(), say(), snd(), nullify(), stage helpers, ...)
//   optional hooks: sceneBuilt() onSpawn() clear() update(dt) onKill(e)->bool interactTarget(pl,bd) interact(t)
//     preHit(target,hit)->label dmgMul(target,hit,fromPl,toPl)->x postHit(target,hit,dmg) onEvade(target,hit) speedMul()->x
//     cannotCast(id)->why lockedWhy(id)->why origin() orbInfo()->{key,icon,title,on,sub,locked} vx()->{} remote(rm,v,dt) remoteEv(rm,e)
//     floor(pos,g)->g wayTarget()->{x,z,y,label} stages()->[{name,desc,done,active,track}] tabs()->[{id,label,render(el,refresh)}]
//     adminRows(el,K)  awaken()->text   onNullified(src)  (the clan's own techniques register JUTSU_FX entries in create())
import { jwRemote } from './lib/jwRemote.js';
let D = null; const reg = {}; let RT = null;
export function init(deps) { D = deps; css(); }
export function register(name, mod) { reg[name] = mod; if (RT) RT.attach(name); }
export function boot(game) { if (!RT || RT.game !== game) RT = makeRT(game); for (const n of Object.keys(reg)) RT.attach(n); return RT; }

// ---------------- sounds (procedural WebAudio only) ----------------
const SND = {
  hum: () => { D.synth.tone('sine', 110, 120, 0.7, 0.12); D.synth.tone('sine', 220, 230, 0.6, 0.05); },
  glass: () => { D.synth.tone('triangle', 2400, 2100, 0.12, 0.08); D.synth.tone('sine', 3600, 3300, 0.08, 0.04, 0.02); },
  suck: () => { D.synth.noise(0.9, 300, 2600, 3, 0.25, 'bandpass'); D.synth.tone('sine', 80, 260, 0.9, 0.12); },
  thump: () => { D.synth.tone('sine', 120, 40, 0.35, 0.4); D.synth.noise(0.25, 3000, 400, 1.2, 0.35); },
  boom: () => { D.synth.tone('sine', 70, 28, 1.1, 0.5); D.synth.tone('sawtooth', 160, 40, 0.8, 0.12); D.synth.noise(1.0, 2000, 120, 0.8, 0.4, 'lowpass'); },
  fuse: () => { D.synth.tone('sine', 330, 660, 0.8, 0.12); D.synth.tone('sine', 495, 247, 0.8, 0.12); },
  impact: () => { D.synth.tone('square', 90, 35, 0.3, 0.35); D.synth.noise(0.3, 900, 120, 0.7, 0.5, 'lowpass'); },
  steel: () => { D.synth.tone('triangle', 1800, 1500, 0.35, 0.12); D.synth.tone('sine', 2700, 2600, 0.5, 0.05, 0.03); D.synth.noise(0.12, 5000, 2000, 2, 0.12); },
  rumble: () => { D.synth.noise(0.6, 180, 60, 0.6, 0.3, 'lowpass'); },
  null: () => { D.synth.tone('sine', 1800, 120, 0.45, 0.2); D.synth.tone('square', 60, 60, 0.2, 0.1, 0.05); D.synth.noise(0.4, 6000, 300, 1, 0.3); },
  whoosh: () => { D.synth.noise(0.3, 600, 3200, 1.4, 0.3); },
  chain: () => { D.synth.tone('triangle', 1400, 900, 0.2, 0.12); D.synth.tone('triangle', 1700, 1200, 0.18, 0.08, 0.06); },
  shard: () => { D.synth.tone('sine', 1200, 1600, 0.3, 0.08); },
};

// ---------------- the shared kit + runtime ----------------
function makeRT(game) {
  const mods = {}; const order = [];
  const K = { get D() { return D; }, game, p: () => game.profile, pl: () => game.player, snd: (n) => { try { SND[n] && SND[n](); } catch (e) {} },
    say: (text, kind = 'good', quiet) => D.bus.emit('toast', { text, kind, quiet }), ckOf: (cid) => { const p = game.profile; return p && p.ck ? p.ck[cid] : null; },
    mods, nullify: (t, power, src) => nullify(game, t, power, src), immune: (t) => (t.nulImmT || 0) > performance.now() / 1000, emitCk: (k, id) => D.bus.emit('ckev', { k, id }),
    tex: canvasTex, ringMesh, glowSprite, decal, beamMesh, spearMesh, stageDone, claimStage, track: (key) => { const p = game.profile; if (!p) return; p.ck.track = p.ck.track === key ? null : key; },
    retag(e, text, color) { if (e.tag) e.model.root.remove(e.tag); e.tag = D.textSprite(text, { color, size: 30 }); e.tag.position.y = 2.5; e.model.root.add(e.tag); },
    openDetails(cid, tab) { const d = openDetails(window.SL, cid); if (tab) { const b = document.querySelector(`[data-cktab=${tab}]`); if (b) b.click(); } return d; },
    bossIntro(name, title) { D.sfx.boss(); D.bus.emit('bossIntro', { name, title }); }, timeNow: () => performance.now() / 1000 };
  const all = (fn, ...a) => { for (const n of order) { const m = mods[n]; if (m && m[fn]) { try { m[fn](...a); } catch (e) { console.warn('ck', n, fn, e); } } } };
  const first = (fn, ...a) => { for (const n of order) { const m = mods[n]; if (m && m[fn]) { const r = m[fn](...a); if (r) return r; } } return null; };
  const prod = (fn, ...a) => { let x = 1; for (const n of order) { const m = mods[n]; if (m && m[fn]) x *= m[fn](...a); } return x; };
  const rt = { game, K, mods,
    attach(n) { if (mods[n] || !reg[n] || !reg[n].create) return; try { mods[n] = reg[n].create(K); order.push(n); if (game.world && mods[n].sceneBuilt) mods[n].sceneBuilt(); if (game.player && mods[n].onSpawn) mods[n].onSpawn(); } catch (e) { console.warn('ck attach', n, e); } },
    sceneBuilt() { all('sceneBuilt'); }, onSpawn() { all('onSpawn'); }, clear() { all('clear'); },
    update(dt) { if (!game.player) return; all('update', dt); },
    onKill(e) { for (const n of order) { const m = mods[n]; if (m && m.onKill && m.onKill(e)) return true; } return false; },
    interactTarget(pl, bd) { let best = null; for (const n of order) { const m = mods[n]; if (m && m.interactTarget) { const r = m.interactTarget(pl, best ? best._d : bd); if (r) best = r; } } return best; },
    interact(t) { const m = mods[t.ckMod]; return m && m.interact ? m.interact(t) : t; },
    preHit: (t, h) => first('preHit', t, h), dmgMul: (t, h, a, b) => prod('dmgMul', t, h, a, b), postHit: (t, h, d) => all('postHit', t, h, d), onEvade: (t, h) => all('onEvade', t, h),
    speedMul: () => prod('speedMul'), cannotCast: (id) => { const j = D.JUTSU[id]; const m = j && j.ck ? mods[j.ck] : null; if (j && j.ck && !m) return 'Clan techniques are still loading…'; return (m && m.cannotCast ? m.cannotCast(id) : null) || first('cannotCastAny', id); },
    lockedWhy: (id) => { const j = D.JUTSU[id]; const m = j && mods[j.ck]; return m && m.lockedWhy ? m.lockedWhy(id) : null; },
    blockPill: () => !!first('blockPill'),
    toggle(id) { const j = D.JUTSU[id]; const m = j && j.ck ? mods[j.ck] : null; return !!(m && m.toggle && m.toggle(id)); },
    origin() { const m = mods[game.profile.clan]; if (m && m.origin) m.origin(); },
    orbInfo() { const m = mods[game.profile.clan]; return m && m.orbInfo ? m.orbInfo() : null; },
    vx() { const v = {}; for (const n of order) { const m = mods[n]; if (m && m.vx) Object.assign(v, m.vx()); } return v; },
    remote(rm, v, dt) { remoteVisuals(rm, v, dt); all('remote', rm, v, dt); }, remoteEv(rm, e) { all('remoteEv', rm, e); },
    floor(pos, g) { let y = g; for (const n of order) { const m = mods[n]; if (m && m.floor) y = m.floor(pos, y); } return y; },
    wayTarget() { const p = game.profile; if (!p || !p.ck || !p.ck.track) return null; return first('wayTarget', p.ck.track); },
    cancelQuest(track) { const m = mods[track]; return !!(m && m.cancelQuest && m.cancelQuest()); },
    restartQuest(track) { const m = mods[track]; return !!(m && m.restartQuest && m.restartQuest()); },
  };
  K.rt = rt; return rt;
}
// one-time stage rewards: mark first, then pay (progress.claim)
function stageDone(p, cid, n) { const k = p.ck[cid]; return (k.st || 0) >= n; }
function claimStage(K, cid, n, reward, text) {
  const p = K.p(); const k = p.ck[cid]; if ((k.st || 0) >= n) return false; k.st = n;
  D.PG.claim(p, `ck_${cid}_s${n}`, () => { if (reward.ryo) { p.ryo += reward.ryo; D.bus.emit('ryo'); } if (reward.xp) D.S.addXp(p, reward.xp, 'mission'); if (reward.cxp) D.PG.addClanXp(p, reward.cxp, cid === 'spear' ? p.clan : cid); if (reward.title) D.PG.giveTitle(p, reward.title); if (reward.item) D.S.addItem(p, reward.item, 1); });
  D.sfx.coin(); D.bus.emit('mission', { type: 'complete', mission: { name: text } }); K.say(`📜 ${text}${reward.ryo ? ` · +${reward.ryo} ryo` : ''}`, 'good'); try { window.SL && window.SL.autosave && window.SL.autosave(); } catch (e) {}
  return true;
}

// ---------------- nullify engine (contact required; never instant defeat; never the whole moveset) ----------------
// target: an Enemy, a duel proxy (isDuel) or the player (from a remote duel event). power 1 = spear, 1.25 = Heavenly Monster, 0.6 = dispel tier.
export function nullify(game, t, power = 1, src = 'spear') {
  if (!t || t.dead) return null; const now = performance.now() / 1000;
  if (t.isDuel) { D.bus.emit('ckev', { k: 'nul', id: (src + '_' + Math.round(power * 100)).slice(0, 24) }); fxNull(game, t.pos); return 'Nullified'; }
  if ((t.nulImmT || 0) > now && !t.ckBarrier) return null; // 6 s interrupt immunity (shared by every interrupt in the pack)
  if (t.ckGold && (t.state === 'windup' || t.state === 'cast' || t.ckChannel)) { D.bus.emit('dmg', { pos: new D.T3.Vector3(t.pos.x, t.pos.y + 2.2, t.pos.z), text: 'Immune', kind: 'miss' }); return null; }
  const st = t.isBoss || t.ckBoss || t.rinBoss || t.celBoss ? Math.min(3, (t.nulRes || 0)) : 0; const k = power * (1 - 0.3 * st);
  let did = null;
  if (t.ckBarrier) { t.ckBarrier.hp = 0; t.ckBarrier.broken = true; did = 'Barrier shattered'; }
  if (t.ckChannel || t.state === 'windup' || t.state === 'cast') { t.ckChannel = null; t.ckChannelT = 0; t.setState('hurt'); t.hitDone = true; t.atkCD = Math.max(t.atkCD || 0, 1.5 * k); t.throwCD = Math.max(t.throwCD || 0, 1.5 * k); t.ckSilenceT = 1.5 * k; did = did || 'Technique broken'; }
  if (t.ckForm && t.ckFormT > 0 && !((t.nulFormAt || -99) > now - 20)) { t.ckFormT *= 1 - 0.2 * k; t.nulFormAt = now; t.ckSuppressT = 3; did = did || 'Form cut'; }
  if (!did) return null;
  if (st || t.isBoss || t.ckBoss || t.rinBoss || t.celBoss) { t.nulRes = Math.min(3, (t.nulRes || 0) + 1); t.nulResT = 8; }
  t.nulImmT = now + 6; fxNull(game, t.pos); D.bus.emit('dmg', { pos: new D.T3.Vector3(t.pos.x, t.pos.y + 2.3, t.pos.z), text: did, kind: 'crit' });
  if (RT) for (const n of Object.keys(RT.mods)) { const m = RT.mods[n]; if (m.onNullify) m.onNullify(t, did); }
  return did;
}
function fxNull(game, pos) { // the black-white inversion flash where a technique is cut
  const c = new D.T3.Vector3(pos.x, pos.y + 1.2, pos.z); game.fx.emit(c, { n: 26, color: 0xffffff, color2: 0x111111, speed: 7, life: 0.4, size: 0.5 });
  const r = ringMesh(0.6, 0.06, 0xffffff); r.position.copy(c); r.lookAt(game.camera.position); game.fx.addMesh(r, 0.35, (m, tt) => { m.scale.setScalar(1 + tt * 9); m.material.opacity = 1 - tt / 0.35; m.material.color.setHex(tt < 0.12 ? 0x000000 : 0xffffff); });
  SND.null();
}

// ---------------- small builders ----------------
function canvasTex(w, hh, draw) { const c = document.createElement('canvas'); c.width = w; c.height = hh; draw(c.getContext('2d'), w, hh); const t = new D.T3.CanvasTexture(c); t.colorSpace = 'srgb'; return t; }
function ringMesh(r, tube, color, opacity = 1) { return new D.T3.Mesh(new D.T3.TorusGeometry(r, tube, 6, 48), new D.T3.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); }
function glowSprite(color, size, opacity = 0.85) { const s = new D.T3.Sprite(new D.T3.SpriteMaterial({ map: D.softDot(), color, blending: D.T3.AdditiveBlending, depthWrite: false, transparent: true, opacity })); s.scale.setScalar(size); return s; }
function decal(game, x, z, r, color, life = 3) { const m = new D.T3.Mesh(new D.T3.CircleGeometry(r, 28), new D.T3.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, D.groundAt(x, z) + 0.06, z); game.fx.addMesh(m, life, (o, t) => { o.material.opacity = 0.7 * Math.max(0, 1 - t / life); }); return m; }
// the Inverted Spear of Heaven (original design): a short, wide crimson-black blade on a dark haft with a chain tassel
function spearMesh(scale = 1) {
  const T = D.T3; const g = new T.Group(); const blk = new T.MeshToonMaterial({ color: 0x18080c }), red = new T.MeshToonMaterial({ color: 0x9a1020 }), steel = new T.MeshBasicMaterial({ color: 0xd8d0d4 });
  const haft = new T.Mesh(new T.CylinderGeometry(0.035, 0.04, 1.25, 8), blk); haft.position.y = 0; g.add(haft);
  const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(0.13, 0.08); sh.lineTo(0.09, 0.36); sh.lineTo(0, 0.52); sh.lineTo(-0.09, 0.36); sh.lineTo(-0.13, 0.08); sh.lineTo(0, 0);
  const blade = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), red); blade.position.set(0, 0.62, -0.015); g.add(blade);
  const edge = new T.Mesh(new T.BoxGeometry(0.012, 0.44, 0.034), steel); edge.position.set(0, 0.86, 0); g.add(edge); g.userData.edge = edge;
  const guard = new T.Mesh(new T.BoxGeometry(0.32, 0.05, 0.07), blk); guard.position.y = 0.62; g.add(guard);
  for (let i = 0; i < 5; i++) { const l = new T.Mesh(new T.TorusGeometry(0.03, 0.009, 4, 8), steel); l.position.set(0.16, 0.6 - i * 0.055, 0); l.rotation.y = i % 2 ? Math.PI / 2 : 0; g.add(l); }
  const tas = new T.Mesh(new T.ConeGeometry(0.04, 0.16, 6), red); tas.position.set(0.16, 0.28, 0); tas.rotation.x = Math.PI; g.add(tas);
  g.scale.setScalar(scale); return g;
}
function beamMesh(len, r, color) { const g = new D.T3.CylinderGeometry(r, r, len, 14, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, len / 2); return new D.T3.Mesh(g, new D.T3.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: D.T3.AdditiveBlending, depthWrite: false, side: D.T3.DoubleSide })); }

// ---------------- remote players: shared visuals for pack keys (clan chunks add their own on top) ----------------
function remoteVisuals(rm, v, dt) {
  const root = rm.model && rm.model.root; if (!root) return; const u = rm.ckv = rm.ckv || {};
  if (v.ks || u.jw) try { jwRemote(D, rm, v, dt, u); } catch (e) {} // v1.118 drop 2: Jin-Woo shadows + Monarch Form (src/ck/lib/jwRemote.js)
  // kb: a barrier shell (Infinity) on another player
  if (v.kb && !u.shell) { u.shell = new D.T3.Mesh(new D.T3.SphereGeometry(1.6, 20, 14), new D.T3.MeshBasicMaterial({ color: 0xbfeeff, transparent: true, opacity: 0.16, depthWrite: false, blending: D.T3.AdditiveBlending })); u.shell.position.y = 1.1; root.add(u.shell); }
  if (!v.kb && u.shell) { root.remove(u.shell); u.shell = null; }
  if (u.shell) u.shell.material.opacity = 0.12 + Math.sin(performance.now() / 160) * 0.04;
  // kc tj_zp: Zero Presence — faint beyond 10 m, no name tag
  const zp = v.kc === 'tj_zp'; if (rm.tag) rm.tag.visible = !zp && rm.tag.visible !== false;
  const me = RT && RT.game.player; const far = zp && !!me && rm.pos.distanceTo(me.pos) > 10;
  if (far !== u.faded) { u.faded = far; root.traverse(o => { if (o.isMesh && o.material && !o.isSprite) { if (far) { o.userData.ckOp = o.material.opacity; o.material.transparent = true; o.material.opacity = 0.35; } else if (o.userData.ckOp !== undefined) { o.material.opacity = o.userData.ckOp; } } }); }
}

// ---------------- CSS (Clan Details, Arsenal, owner tab, HUD bits) ----------------
function css() { if (document.getElementById('ckCss')) return; const s = document.createElement('style'); s.id = 'ckCss'; s.textContent = `
#ckDetails{position:fixed;inset:0;z-index:400;background:rgba(6,5,8,.86);display:flex;align-items:center;justify-content:center;padding:calc(8px + env(safe-area-inset-top)) 8px 8px}
#ckDetails .ckBox{width:min(760px,100%);max-height:100%;overflow:auto;background:linear-gradient(180deg,#17131a,#0d0b0f);border:1px solid #3a2a30;border-radius:14px;padding:14px 14px 18px;color:#eee;box-shadow:0 10px 40px #000}
#ckDetails .ckHead{display:flex;gap:12px;align-items:center}
#ckDetails canvas.ckEmblem{width:84px;height:84px;flex:0 0 84px;border-radius:50%}
#ckDetails .ckName{font-size:1.5rem;font-weight:900;letter-spacing:.06em}
#ckDetails .ckChip{display:inline-block;padding:2px 9px;border-radius:999px;font-size:.72rem;font-weight:800;color:#111;margin-right:6px}
#ckDetails .ckX{margin-left:auto;align-self:flex-start;background:#2a2228;border:1px solid #4a3a40;color:#fff;border-radius:8px;width:40px;height:40px;font-size:1.3rem}
#ckDetails .ckTabs{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 8px}
#ckDetails .ckTabs button{background:#1f1a20;border:1px solid #3a2e34;color:#ddd;border-radius:9px;padding:8px 12px;font-weight:700;min-height:40px}
#ckDetails .ckTabs button.on{background:#7a1020;border-color:#c0142a;color:#fff}
#ckDetails .ckSec{background:#120f13;border:1px solid #2a2226;border-radius:10px;padding:10px 12px;margin:8px 0}
#ckDetails .ckSec h4{margin:0 0 6px;color:#ffd38a;font-size:.95rem;letter-spacing:.04em}
#ckDetails .ckAb{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-top:1px solid #231c20}
#ckDetails .ckAb:first-of-type{border-top:0}
#ckDetails .ckAb .ic{font-size:1.4rem;width:34px;text-align:center}
#ckDetails .ckAb .k{margin-left:auto;font-size:.75rem;color:#bbb;background:#222;border-radius:6px;padding:2px 6px;white-space:nowrap}
#ckDetails .ckAb small{color:#aaa}
#ckDetails .ckSt{display:flex;gap:8px;align-items:center;padding:7px 0;border-top:1px solid #231c20}
#ckDetails .ckSt.done b{color:#8fe08f}#ckDetails .ckSt.active b{color:#ffd34a}
#ckDetails .ckSt .btn{margin-left:auto}
#ckDetails .ckMeter{height:9px;border-radius:5px;background:#2a2228;overflow:hidden;margin-top:6px}#ckDetails .ckMeter i{display:block;height:100%;background:linear-gradient(90deg,#3f8cff,#a35bff)}
#ckDetails .ckReq{padding:3px 0}#ckDetails .ckReq.ok{color:#8fe08f}
.ckWyrm{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.ckWyrm button{min-height:64px;border-radius:10px;background:#1b1619;border:1px dashed #4a3a40;color:#ddd;font-weight:700}
.ckWyrm button.full{border-style:solid;border-color:#9a1020;background:#241418}
.ckInv{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.ckInv button{min-height:40px}
#ckHM{position:fixed;inset:0;pointer-events:none;z-index:4;box-shadow:inset 0 0 90px rgba(150,0,20,.45);opacity:0;transition:opacity .6s}
#ckHM.on{opacity:1}
#ckSense{position:fixed;left:50%;top:calc(58px + env(safe-area-inset-top));transform:translateX(-50%);z-index:6;pointer-events:none;font:700 12px system-ui;color:#f2f2f2;background:rgba(0,0,0,.45);padding:3px 10px;border-radius:999px;display:none}
.ckAdm .row{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
@media (max-width:520px){#ckDetails .ckName{font-size:1.2rem}#ckDetails canvas.ckEmblem{width:60px;height:60px;flex-basis:60px}}
`; document.head.append(s); }

// ---------------- Clan Details (every clan; pack clans add tabs) ----------------
const KEYN = (app, a) => (app.isTouch ? '' : D.keyName((app.settings && app.settings.keys || {})[a] || ''));
function emblem(cid) { // animated-looking static emblem per clan: rings in the clan's colours (canvas, original)
  const c = D.CLANS[cid] || {}; const cv = document.createElement('canvas'); cv.width = cv.height = 168; cv.className = 'ckEmblem'; const x = cv.getContext('2d');
  const g = x.createRadialGradient(84, 84, 10, 84, 84, 84); g.addColorStop(0, '#000'); g.addColorStop(1, '#141018'); x.fillStyle = g; x.beginPath(); x.arc(84, 84, 84, 0, 7); x.fill();
  if (cid === 'gojo') { x.lineWidth = 9; x.strokeStyle = '#3f8cff'; x.beginPath(); x.arc(64, 84, 34, 0, 7); x.stroke(); x.strokeStyle = '#ff3b4e'; x.beginPath(); x.arc(104, 84, 34, 0, 7); x.stroke(); x.fillStyle = '#a35bff'; x.globalCompositeOperation = 'lighter'; x.beginPath(); x.arc(84, 84, 16, 0, 7); x.fill(); }
  else if (cid === 'toji') { x.strokeStyle = '#2b2b2b'; x.lineWidth = 12; x.beginPath(); x.arc(84, 84, 60, 0, 7); x.stroke(); x.strokeStyle = '#c0142a'; x.lineWidth = 7; x.beginPath(); x.moveTo(30, 128); x.lineTo(138, 40); x.stroke(); x.fillStyle = '#eee'; x.font = 'bold 54px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('天', 84, 88); }
  else { x.strokeStyle = c.color || '#888'; x.lineWidth = 8; x.beginPath(); x.arc(84, 84, 56, 0, 7); x.stroke(); x.fillStyle = c.color || '#888'; x.font = 'bold 50px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((c.name || '?')[0], 84, 88); }
  return cv;
}
export function openDetails(app, cid) {
  const h = D.h, p = app.profile; if (!p) return; const c = D.CLANS[cid]; if (!c) return; document.getElementById('ckDetails')?.remove();
  const tier = (D.CLAN_ROLL.find(r => r.id === cid) || {}).tier || c.rarity; const roll = D.CLAN_ROLL.find(r => r.id === cid); const tot = D.CLAN_ROLL.reduce((a, r) => a + r.w, 0);
  const mod = RT && RT.mods[cid]; const ci = D.PG.clanInfo(p, cid); let tab = 'overview';
  const wasEnabled = app.input.enabled; app.input.enabled = false; try { app.input.releaseLock(); } catch (e) {} app.menuOpen = true;
  const close = () => { wrap.remove(); app.menuOpen = !!document.querySelector('.modal:not(.hidden), #menu:not(.hidden)'); app.input.enabled = wasEnabled || !app.menuOpen; };
  const body = h('div', { id: 'ckBody' }); const tabsEl = h('div', { class: 'ckTabs', role: 'tablist' });
  const tabs = [['overview', 'Overview'], ['missions', 'Missions'], ['awaken', 'Awakening'], ...(mod && mod.tabs ? mod.tabs().map(t => [t.id, t.label]) : [])];
  const render = () => { D.clear(tabsEl); for (const [id, l] of tabs) tabsEl.append(h('button', { class: tab === id ? 'on' : '', 'data-cktab': id, role: 'tab', onclick: () => { tab = id; D.sfx.ui(); render(); } }, l)); D.clear(body); view[tab] ? view[tab]() : (mod.tabs().find(t => t.id === tab) || { render() {} }).render(body, render); };
  const sec = (title, ...kids) => h('div', { class: 'ckSec' }, h('h4', {}, title), ...kids);
  const view = {
    overview() {
      body.append(sec('Lore', h('p', {}, c.history || '')));
      body.append(sec('Passive · ' + c.passive.name, h('p', {}, c.passive.desc), mod && mod.passiveLive ? mod.passiveLive() : null));
      const ids = c.pack ? [...c.pack, ...(c.packB || [])] : [c.signature, ...((D.PG.CLAN_TECH[cid] || {}).techs || []), (D.PG.CLAN_TECH[cid] || {}).ult].filter(Boolean);
      const keys = ['rin1', 'rin2', 'rin3', 'rin4']; const ab = sec('Abilities');
      ids.forEach((id, i) => { const j = D.JUTSU[id]; if (!j) return; const js = D.S.jutsuStat(p, id); const why = mod && mod.lockedWhy ? mod.lockedWhy(id) : null; const k = c.pack ? (i < 4 ? KEYN(app, keys[i]) || 'bar' : (KEYN(app, keys[i - 4]) || 'bar') + ' · page B') : '';
        ab.append(h('div', { class: 'ckAb', 'data-ab': id }, h('span', { class: 'ic' }, j.icon || '✦'), h('div', {}, h('b', {}, j.name), h('div', {}, h('small', {}, `${j.power ? `Power ${j.power} · ` : ''}${j.stam ? 'Stamina' : 'Chakra'} ${js.cost} · Cooldown ${js.cooldown} s`)), h('div', { class: 'd' }, j.desc), why ? h('small', { style: { color: '#ffb070' } }, '🔒 ' + why) : null), k ? h('span', { class: 'k' }, k) : null)); });
      body.append(ab);
      body.append(sec('Rarity', h('p', {}, `${tier}${roll ? ` · 1 in ${Math.round(tot / roll.w).toLocaleString()} per roll` : ''}. ${c.unlock || ''}`)));
    },
    missions() {
      const st = mod && mod.stages ? mod.stages() : null;
      if (st) { const s = sec(c.chain || 'Clan mission chain'); st.forEach((x, i) => s.append(h('div', { class: 'ckSt' + (x.done ? ' done' : x.active ? ' active' : ''), 'data-stage': i + 1 }, h('span', {}, x.done ? '✅' : x.active ? '▶' : x.cancelled ? '⏸' : '🔒'), h('div', {}, h('b', {}, `${i + 1}. ${x.name}`), h('div', { class: 'd' }, x.desc), x.cancelled ? h('small', { style: { color: '#ffb070' } }, 'Cancelled · restart anytime') : x.prog ? h('small', {}, x.prog) : null),
          x.active && x.track ? h('div', { class: 'row', style: { marginLeft: 'auto', gap: '4px' } },
            h('button', { class: 'btn small', 'data-track': x.track, onclick: () => { RT.K.track(x.track); D.sfx.ui(); render(); } }, p.ck.track === x.track ? 'Tracking ✓' : 'Track'),
            mod && mod.cancelQuest ? h('button', { class: 'btn small danger', 'data-ck-cancel': x.track, onclick: () => { mod.cancelQuest(); D.sfx.ui(); render(); } }, '✖ Cancel') : null) : null,
          x.cancelled && x.track && mod && mod.restartQuest ? h('button', { class: 'btn small primary', 'data-ck-restart': x.track, onclick: () => { mod.restartQuest(); D.sfx.ui(); render(); } }, '▶ Start / Restart') : null))); body.append(s); }
      else { const ms = D.PG.clanMissions(cid); const cp = D.PG.cpOf(p, cid); const s = sec('Clan missions'); if (!ms.length) s.append(h('p', { class: 'muted' }, cid === 'rin' ? 'The Rin trials live on the Rin page (Menu → Rin).' : 'This bloodline follows its own trials.')); for (const m of ms) s.append(h('div', { class: 'ckSt' + (cp.done.includes(m.id) ? ' done' : '') }, h('span', {}, cp.done.includes(m.id) ? '✅' : '📜'), h('div', {}, h('b', {}, m.name), h('div', { class: 'd' }, m.desc)))); body.append(s); }
      if (mod && mod.extraMissions) mod.extraMissions(body, sec, render);
      if (RT) for (const n of Object.keys(RT.mods)) { const mm = RT.mods[n]; if (mm.extraAll) mm.extraAll(body, sec, render); } // the spear quest shows for every clan once found
    },
    awaken() {
      const rq = D.PG.awakeReqs(p, cid); const s = sec('✦ Awakening · ' + (c.awakening || (D.PG.CLAN_TECH[cid] || {}).awakening || 'its own trials'));
      if (ci.awake || D.PG.clanAwake(p, cid)) s.append(h('p', {}, 'Awakened. ' + (mod && mod.awakeText ? mod.awakeText() : '')));
      else if (rq) { for (const [t, ok] of rq) s.append(h('div', { class: 'ckReq' + (ok ? ' ok' : '') }, (ok ? '✅ ' : '⬜ ') + t)); const ready = rq.every(r => r[1]) && p.clan === cid;
        s.append(h('button', { class: 'btn primary', id: 'ckAwaken', disabled: ready ? null : 'disabled', onclick: () => { const r = c.ck ? awaken(cid) : D.PG.awakenClan(p, cid); RT && RT.K.say(r, 'good'); try { app.autosave(); } catch (e) {} render(); } }, ready ? 'Awaken ' + (c.awakening || '') : 'Requirements not met yet')); }
      else s.append(h('p', {}, 'This bloodline awakens through its own trials (see its page).'));
      body.append(s); if (mod && mod.awakeInfo) body.append(sec('What it gives', h('p', {}, mod.awakeInfo())));
    },
  };
  const wrap = h('div', { id: 'ckDetails', role: 'dialog', 'aria-label': c.name + ' clan details', onclick: (e) => { if (e.target === wrap) close(); } },
    h('div', { class: 'ckBox' }, h('div', { class: 'ckHead' }, emblem(cid), h('div', {}, h('div', { class: 'ckName', style: { color: c.color } }, c.name.toUpperCase()), h('div', {}, h('span', { class: 'ckChip', style: { background: D.TIER_COLORS[tier] || '#ccc' } }, tier), h('small', {}, c.title || c.passive.name)),
      h('small', { class: 'muted' }, `Clan mastery Lv ${ci.lvl} / 10${cid === 'toji' ? ' (Body Mastery)' : ''}`)), h('button', { class: 'ckX', id: 'ckClose', 'aria-label': 'Close', onclick: () => { D.sfx.ui(); close(); } }, '×')), tabsEl, body));
  document.body.append(wrap); render(); return { close, render };
}
function awaken(cid) {
  const p = RT.K.p(); const rq = D.PG.awakeReqs(p, cid); const miss = (rq || []).filter(r => !r[1]); if (miss.length) return 'Still needed: ' + miss.map(r => r[0]).join(', ');
  return forceAwaken(cid);
}
export function forceAwaken(cid) {
  const p = RT.K.p(); const k = p.ck[cid]; if (k.awake) return 'Already awakened'; k.awake = true; k.awakeAt = Date.now(); const c = D.CLANS[cid]; const m = RT.mods[cid];
  D.PG.claim(p, 'ck_awk_' + cid, () => { p.ryo += c.rarity === 'Legendary' ? 1800 : 1650; D.bus.emit('ryo'); D.PG.giveTitle(p, c.awakening); });
  if (m && m.onAwaken) m.onAwaken(); if (RT.game.player) RT.game.player.refreshStats(false); D.bus.emit('clanAwaken', { clan: cid, name: c.awakening }); D.bus.emit('stats'); return `${c.name} awakened: ${c.awakening}`;
}

// ---------------- the owner's 🧬 Clan Pack tab (God Mode; owner only — the panel is already behind the owner code) ----------------
export function adminView(app, el, ops) {
  const h = D.h; const p = app.profile; if (!p) { el.append(h('p', {}, 'Load a shinobi first.')); return; } const rt = boot(app.game); const K = rt.K;
  const msg = h('div', { class: 'adMsg', id: 'ckAdmMsg' }); const say = (t) => { msg.textContent = t; try { ops && ops.log && ops.log('clanpack: ' + t); } catch (e) {} };
  const refresh = () => { if (app.game.player) app.game.player.refreshStats(false); D.bus.emit('stats'); D.bus.emit('inventory'); try { app.autosave(); } catch (e) {} };
  const live = Object.keys(D.CKD.CK_CLANS).filter(id => D.CKD.CK_LIVE[id]);
  const card = (t, ...k) => h('div', { class: 'adCard ckAdm' }, h('h3', {}, t), ...k);
  el.append(card('🧬 CLAN PACK · OWNER', h('p', { class: 'muted' }, `You are a ${D.CLANS[p.clan].name}. Every action here is saved to this shinobi and logged.`),
    h('div', { class: 'row' }, ...live.map(id => h('button', { class: 'btn small', 'data-ckset': id, onclick: () => { try { if (ops && ops.setClan) say(ops.setClan(id)); else { D.S.changeClan(p, id); say('Clan = ' + id); } } catch (e) { say(e.message); } D.S.changeClan(p, p.clan); refresh(); } }, 'Become ' + D.CLANS[id].name)),
      h('button', { class: 'btn small', 'data-ckforce': 'gojo', onclick: () => { D.forceNext('gojo'); say('Next clan roll: Gojo'); } }, 'Force next roll: Gojo'), h('button', { class: 'btn small', 'data-ckforce': 'toji', onclick: () => { D.forceNext('toji'); say('Next clan roll: Toji'); } }, 'Force next roll: Toji')),
    h('div', { class: 'row' }, h('button', { class: 'btn small', id: 'ckAdmAwaken', onclick: () => { if (!D.CLANS[p.clan].ck) return say('Not a pack clan'); say(forceAwaken(p.clan)); refresh(); } }, 'Awaken my pack clan'),
      h('button', { class: 'btn small', id: 'ckAdmBoss10', onclick: () => { p.ck.bossTest = !p.ck.bossTest; say('Pack bosses at 10% HP: ' + (p.ck.bossTest ? 'ON' : 'off')); } }, 'Toggle boss HP 10% (testing)'),
      h('button', { class: 'btn small danger', id: 'ckAdmReset', onclick: () => { const keep = p.ck.toji.wyrm.filter(Boolean); for (const w of keep) D.S.addItem(p, w, 1); const fresh = D.CKD.defaultCk(); for (const k of Object.keys(fresh)) if (k !== 'v') p.ck[k] = fresh[k]; for (const key of Object.keys(p.claimed || {})) if (/^ck_/.test(key)) delete p.claimed[key]; say('Clan pack progress reset (the spear item stays; revoke it below)'); refresh(); } }, 'Reset pack progress'))),
    msg);
  for (const n of Object.keys(rt.mods)) { const m = rt.mods[n]; if (m.adminRows) m.adminRows(el, { card, say, refresh, h, K }); }
}

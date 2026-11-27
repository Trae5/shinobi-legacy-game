// v1.120.18 EYES WITH THEIR REAL ABILITIES (Trae, Nov 11 2026 2:24 PM CT; designs approved 2:34 PM "no code the eyes i like em").
// Lazy chunk site/eyx.bin (this file minified + deflate-raw), loaded by game/eyeHost.js the first time the player owns an eye. It imports
// nothing: the three classes and the game's helpers come in through boot(D). Everything works only while the eyes are ON (O / 👁); the eyes
// cost chakra per second while on (mastery 600 XP or the Eternal Mangekyo halves it) and strain shut when chakra runs dry.
// Saves are additive: p.eyePath.sharingan = 'copy' | 'predict' (one-time; the admin Eye XP reset clears it), p.eyeCopy = [jutsu ids].
//  Sharingan: Copy (O while the prompt shows; 1/2/3 slots by tomoe, 4 Eternal; Shift+5..8 or tap a chip) or Predict (red afterimage before
//  a hit; a dodge inside 0.25/0.35/0.45 s, 0.55 Eternal, reads it: evade, slow-mo, +40% counter for 2 s). Mangekyo / Eternal: Genjutsu Gaze.
//  Byakugan / Tenseigan: x-ray silhouettes, chakra points + bars, strikes drain chakra into you and seal techniques, 360° edge markers;
//  Tenseigan Gravity Ward. Rinnegan: violet x-ray + Chakra Absorb. Rinne Sharingan: + Shadow Echo. Jougan: x-ray, reveals veiled foes, Rift
//  Step. Ketsuryugan: Blood Lock. Six Eyes: x-ray 40 m + chakra bars. Rinshogan / Creation: x-ray. Custom: x-ray, stage 2 a 0.25 s predict.
let D, T, G, PW;
const XR = { byakugan: [0, 50, 70, 90], tenseigan: [0, 90], rinnegan: [0, 60], rinnesharingan: [0, 60], jougan: [0, 60, 80], sixeyes: [0, 40], rinshogan: [0, 45, 60, 90], creation: [0, 90], customeye: [0, 40] };
const WIN = [0, 0.25, 0.35, 0.45], CASTS = ['cast', 'beamc'], WARNS = ['windup', 'cast', 'beamc', 'crouch', 'throw'];
// ---------- pure rules (node-tested in test/_eyx_unit.mjs) ----------
export const st = (p, id) => D.eyeStage(p, id);
export const on = (p) => !!p && D.eyesOn(p) && D.ownedEyes(p).length > 0;
export const act = (p, id) => on(p) && st(p, id) > 0;
export const pathOf = (p) => (p && p.eyePath && p.eyePath.sharingan) || null;
export function choosePath(p, k) { // one-time: false when already chosen
  if (k !== 'copy' && k !== 'predict') return false; if (!p.eyePath || typeof p.eyePath !== 'object') p.eyePath = {};
  if (p.eyePath.sharingan) return false; p.eyePath.sharingan = k; return true; }
export function copySlots(p) { const s = st(p, 'sharingan'); return s && pathOf(p) === 'copy' ? (st(p, 'eternal') ? 4 : s) : 0; }
export function copyable(id) { const j = D.JUTSU[id]; return !!j && !j.ult && !j.ck && !j.sus && !j.cel && !j.rin && !j.cbar && !j.eye && j.grant !== 'beast' && id !== 'substitution'; }
export function addCopy(p, id) { // 'copied' | 'have' | 'replaced' | 'no'
  const n = copySlots(p); if (!n || !copyable(id)) return 'no'; const c = p.eyeCopy = Array.isArray(p.eyeCopy) ? p.eyeCopy.filter(x => D.JUTSU[x]) : [];
  if (c.includes(id)) return 'have'; c.push(id); let r = 'copied'; while (c.length > n) { c.shift(); r = 'replaced'; } return r; }
export function predictWin(p) { const s = st(p, 'sharingan'); let w = s && pathOf(p) === 'predict' ? (st(p, 'eternal') ? 0.55 : WIN[s]) : 0; return st(p, 'customeye') >= 2 ? Math.max(w, 0.25) : w; }
export const inWindow = (p, at, now) => { const w = predictWin(p); return w > 0 && now - at >= 0 && now - at <= w; };
export function sight(p) { let r = 0, c = 0x9fd8ff; if (on(p)) for (const id in XR) { const s = st(p, id), v = s ? XR[id][Math.min(s, XR[id].length - 1)] : 0; if (v > r) { r = v; c = id === 'byakugan' ? c : parseInt(D.DOJUTSU[id].color.slice(1), 16); } } return { r, c }; } // x-ray in the eye's own colour (Byakugan pale blue)
export const ckVision = (p) => act(p, 'byakugan'); // chakra points + drain (Tenseigan implies Byakugan 3)
export const ckBars = (p) => ckVision(p) || act(p, 'sixeyes');
export function xrayTargets(p, from, list, max = 10) { // everyone in range, walls or not — nearest first
  const r = sight(p).r, out = []; if (!r) return out;
  for (const e of list) { if (!e || e.dead || e.isDummy || !e.pos) continue; const d = Math.hypot(e.pos.x - from.x, e.pos.z - from.z); if (d <= r) out.push([d, e]); }
  return out.sort((a, b) => a[0] - b[0]).slice(0, max).map(x => x[1]); }
export function drainRate(p) { if (!on(p) || p.godmode) return 0; let s = 0, b = null; for (const id of D.ownedEyes(p)) if (st(p, id) >= s) { s = st(p, id); b = id; }
  const m = D.deOf(p, b); return (0.6 + 0.15 * s) * (st(p, 'eternal') || m.xp >= 600 ? 0.5 : 1); }
export const cool = { absorb: 8, ward: 4, rift: 6, gaze: 8 };
export function ready(c, k, now) { return !(c[k] > now); } // a cooldown table of "ready at" times
export function spend(c, k, now) { if (!ready(c, k, now)) return false; c[k] = now + cool[k]; return true; }
export function jutsuFor(e) { // the technique an enemy is casting, as a real game jutsu id
  const b = e && e._bai, k = b && b.cur && b.cur.k, sh = { proj: 'bolt', nova: 'nova', beam: 'beam' }[k], pre = 'el_' + ((b && b.el) || e.el || 'fire') + '_';
  const all = Object.keys(D.JUTSU).filter(x => x.startsWith(pre) && copyable(x)); return (sh && all.find(x => D.JUTSU[x].shape === sh)) || all[0] || 'fireball'; }
// ---------- runtime ----------
let ui = null, V;
const css = `#eyL{position:fixed;inset:0;pointer-events:none;z-index:40}
#eyPr{position:fixed;left:50%;top:26%;transform:translateX(-50%);background:#140b0dd0;border:1px solid #d0202a;border-radius:20px;padding:7px 16px;color:#ffd8d8;font-weight:600;display:none;pointer-events:auto;cursor:pointer}
#eyCh{position:fixed;left:50%;bottom:122px;transform:translateX(-50%);display:flex;gap:6px;pointer-events:auto}#eyCh button{background:#160d10d9;border:1px solid #a01822;border-radius:9px;color:#ffe;padding:4px 9px;font:inherit;font-size:12.5px;cursor:pointer}
#eyV{position:fixed;inset:0;box-shadow:inset 0 0 120px 30px #dc141e8c;opacity:0}.eyM{position:fixed;border:9px solid transparent;border-bottom:16px solid #ff4a3a;border-top:0;filter:drop-shadow(0 0 4px red);display:none}`;
function h(tag, a = {}, kids = []) { const e = document.createElement(tag); for (const k in a) k === 'on' ? e.addEventListener('click', a[k]) : e.setAttribute(k, a[k]); e.append(...[].concat(kids)); return e; }
function mkUI() { if (typeof document === 'undefined') return null; document.head.append(h('style', {}, css));
  const L = h('div', { id: 'eyL' }), vig = h('div', { id: 'eyV' }), pr = h('div', { id: 'eyPr', on: () => R.action('eyes') }), chips = h('div', { id: 'eyCh' });
  L.append(vig, pr, chips); document.body.append(L); return { L, vig, pr, chips, marks: [], sig: '' }; }
const R = { t: 0, dodgeAt: -1e9, warnAt: -1e9, counterT: 0, cd: {}, echoAt: 0, prompt: null, picking: false, echo: [], xs: new Set(), lastPl: '', live: new Set(),
  stats: { copied: 0, predicted: 0, sealed: 0, gaze: 0, absorbed: 0, deflected: 0, rift: 0, lock: 0, echo: 0, flashes: 0, xray: 0, edge: 0, drained: 0 },
  get p() { return PW.p; }, get pl() { return G.player; },
  toast(text, kind = 'good') { D.bus.emit('toast', { text, kind }); },
  float(e, text) { D.bus.emit('dmg', { pos: new T.Vector3(e.pos.x, e.pos.y + 2.2, e.pos.z), text, kind: 'miss' }); },
  ring(e, color) { G.fx && G.fx.emit && G.fx.emit(new T.Vector3(e.pos.x, e.pos.y + 1.2, e.pos.z), { n: 14, color, speed: 3, life: 0.45, size: 0.45 }); },
  // ---- the one-time Copy / Predict choice ----
  pick() { if (this.picking) return; this.picking = true; try { document.exitPointerLock(); } catch (e) {} let k = null;
    D.askConfirm({ id: 'eyPick', danger: false, title: '👁 Your first tomoe: choose its path', yes: '◉ PREDICT', no: '◎ COPY',
      text: 'Permanent. COPY: steal techniques cast near you, 1 slot per tomoe, cast with Shift+5–7. PREDICT: a red afterimage flashes before hits; dodge in the window (0.25 → 0.45 s) to evade in slow-mo and counter for +40%.' })
      .then(y => { k = y ? 'predict' : k; if (k && choosePath(this.p, k)) { this.toast('👁 Sharingan path: ' + k.toUpperCase()); D.bus.emit('save'); D.bus.emit('stats'); }
        setTimeout(() => { this.picking = false; }, k ? 0 : 8000); });
    const n = document.getElementById('eyPickNo'); if (n) n.addEventListener('click', () => { k = 'copy'; }, true); },
  // ---- per frame ----
  update(dt) {
    const p = this.p, pl = this.pl; if (!p || !pl) return; const t = this.t += dt; if (!ui && !(ui = mkUI())) return;
    this.counterT = Math.max(0, this.counterT - dt);
    if (st(p, 'sharingan') && !pathOf(p) && !G.paused && !pl.dead && !(self.SL && self.SL.playing === false)) this.pick();
    const ison = on(p), dr = drainRate(p);
    if (dr && !pl.dead) { pl.chakra = Math.max(0, pl.chakra - dr * dt); if (pl.chakra < Math.max(1, pl.maxChakra * 0.02)) { // dry (2% or less): the eyes strain shut
      PW.action('eyes', true); this.toast('👁 Out of chakra: your eyes close', 'warn'); } }
    if (pl.state === 'dodge' && this.lastPl !== 'dodge') this.dodgeAt = t; this.lastPl = pl.state;
    const foes = G.enemies || [], cp = ison && copySlots(p), pw = ison && predictWin(p) > 0;
    for (const e of foes) { const s = e.state; if (s !== e._eyS && !e.dead && !e.isDummy) { const d = Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z);
      if (cp && CASTS.includes(s) && d < 25) this.offer(jutsuFor(e));
      if (pw && WARNS.includes(s) && d < (s === 'windup' ? 7 : 22)) this.flash(e); } e._eyS = s; }
    if (this.prompt && t > this.prompt.until) this.prompt = null; const q = this.prompt && D.JUTSU[this.prompt.id];
    ui.pr.style.display = q ? 'block' : 'none'; if (q) ui.pr.textContent = `👁 Copy ${q.icon || ''} ${q.name}? press O / tap`;
    this.chips(p, ison);
    ui.vig.style.opacity = Math.max(0, 1 - (t - this.warnAt) / 0.35).toFixed(2);
    for (const g of this.live) { const k = Math.max(0, (g.userData.end - t) / 0.45); g.userData.mat.opacity = 0.6 * k; if (!k) { g.visible = false; this.live.delete(g); } }
    // sight: x-ray silhouettes, chakra points + bars, off-screen markers
    const sg = sight(p), rem = G.mp && G.mp.remotes ? [...G.mp.remotes.values()] : [], xs = new Set(xrayTargets(p, pl.pos, foes.concat(rem))), pts = ckVision(p), bars = ckBars(p);
    for (const e of this.xs) if (!xs.has(e)) this.xr(e, 0);
    for (const e of xs) this.xr(e, 1, sg.c, pts, bars);
    this.xs = xs; this.stats.xray = PW.xrayCount = xs.size; this.edge(pts ? [...xs] : []);
    for (const e of foes) { if (e.dead) continue;
      if (e.veiled && act(p, 'jougan') && e.distTo(pl) < 60) e.rinExposeT = Math.max(e.rinExposeT || 0, 0.3);
      if (e.eySeal > t) { e.throwCD = Math.max(e.throwCD || 0, 0.5); if (e._bai) e._bai.jgap = Math.max(e._bai.jgap || 0, 0.5); if (CASTS.includes(e.state)) e.setState('idle'); }
      if (e.eyBl && e.eyBlEnd > t && t >= e.eyBlTick) { e.eyBlTick = t + 1; const dm = 2 + 2 * e.eyBl; D.applyHit(G, e, { dmg: dm, from: pl, kind: 'bleed' }); if (st(p, 'ketsuryugan') >= 2 && ison) pl.hp = Math.min(pl.maxHp, pl.hp + dm * 0.5); }
      else if (e.eyBl && e.eyBlEnd <= t) e.eyBl = 0; }
    for (let i = this.echo.length - 1; i >= 0; i--) { const q = this.echo[i]; if (t < q.at) continue; this.echo.splice(i, 1); if (!q.e.dead) { D.applyHit(G, q.e, { dmg: q.dmg, from: pl, kind: 'eyecho' }); this.ring(q.e, 0xb59cff); this.stats.echo++; } }
  },
  offer(id) { if (!copyable(id) || (this.p.eyeCopy || []).includes(id)) return; this.prompt = { id, until: this.t + 2.5 }; },
  doCopy() { const q = this.prompt; this.prompt = null; const r = addCopy(this.p, q.id), j = D.JUTSU[q.id]; if (r === 'no') return false;
    if (r !== 'have') { this.stats.copied++; this.toast(`👁 Copied: ${j.icon || ''} ${j.name}${r === 'replaced' ? ' (oldest replaced)' : ''} · Shift+${5 + this.p.eyeCopy.indexOf(q.id)}`); D.bus.emit('save'); } return true; },
  chips(p, ison) { const c = ison && copySlots(p) ? (p.eyeCopy || []).filter(x => D.JUTSU[x]) : [], sig = c.join(); if (sig === ui.sig) return; ui.sig = sig; ui.chips.textContent = '';
    c.forEach((id, i) => ui.chips.append(h('button', { 'data-eyc': i + 1, on: () => this.action('eyec' + (i + 1)) }, `👁 ${D.JUTSU[id].icon || ''} ${D.JUTSU[id].name} ⇧${5 + i}`))); },
  // ---- predict: a red afterimage of the attacker, lunging to where the hit will land ----
  flash(e) { this.warnAt = this.t; this.stats.flashes++; const m = e.model && e.model.root; if (!m) return; let g = e._eyGh;
    if (!g) { g = e._eyGh = m.clone(true); const mat = new T.MeshBasicMaterial({ color: 0xff1a22, transparent: true, opacity: 0.6, depthWrite: false, depthTest: false, blending: T.AdditiveBlending });
      g.traverse(o => { if (o.isSprite) o.visible = false; else if (o.isMesh) { o.material = mat; o.renderOrder = 980; } }); g.userData.mat = mat; }
    g.position.copy(m.position); g.quaternion.copy(m.quaternion); g.scale.copy(m.scale); const f = e.forward ? e.forward() : { x: 0, z: 0 }; g.position.x += f.x * 1.3; g.position.z += f.z * 1.3;
    if (!g.parent) G.scene.add(g); g.visible = true; g.userData.end = this.t + 0.45; this.live.add(g); },
  // ---- x-ray: a see-through twin of each mesh as its own child, so it follows every animation ----
  xr(e, show, col, pts, bars) { const root = e.model && e.model.root; if (!root) return; let x = e._eyX;
    if (!x && show) { x = e._eyX = { m: [], mat: new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.3, depthWrite: false, depthTest: false, blending: T.AdditiveBlending }) }; const ms = [];
      root.traverse(o => { if (o.isMesh && o.geometry && !o.userData.eyx) ms.push(o); });
      for (const o of ms) { const gm = o.geometry; if (!gm.boundingSphere) gm.computeBoundingSphere(); if (gm.boundingSphere.radius < 0.06) continue; const s = new T.Mesh(gm, x.mat); s.userData.eyx = 1; s.renderOrder = 990; s.raycast = () => {}; o.add(s); x.m.push(s); }
      const sp = (c, o) => { const s = new T.Sprite(new T.SpriteMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, opacity: o, ...(o < 1 ? {} : { blending: T.AdditiveBlending, map: PW.glowTex }) })); s.renderOrder = 995; return s; };
      x.pts = new T.Group(); x.pts.userData.eyx = 1; for (const [a, b] of [[0, 1.48], [-0.14, 1.3], [0.14, 1.3], [0, 1.12], [-0.1, 0.92], [0.1, 0.92], [0, 0.72]]) { const s = sp(0x8ff6ff, 1); s.position.set(a, b, 0.2); s.scale.setScalar(0.17); x.pts.add(s); }
      x.bars = new T.Group(); x.bars.userData.eyx = 1; x.bg = sp(0x101820, 0.8); x.bg.scale.set(1.1, 0.1, 1); x.fg = sp(0x48b8ff, 0.99); x.fg.scale.set(1.04, 0.07, 1); x.fg.renderOrder = 996; x.bars.add(x.bg, x.fg); x.bars.position.y = 2.62; root.add(x.pts, x.bars); }
    if (!x) return; if (show) x.mat.color.setHex(col); for (const s of x.m) s.visible = !!show; x.pts.visible = !!(show && pts); x.bars.visible = !!(show && bars);
    if (show && bars) { const mx = e.isBoss ? 160 : 100; if (e.eyCk === undefined) e.eyCk = mx; x.fg.scale.x = 1.04 * Math.max(0.01, e.eyCk / mx); x.fg.material.color.setHex(e.eySeal > this.t ? 0x6a6a7a : 0x48b8ff);
      x.pts.children.forEach((s, i) => { s.material.opacity = 0.65 + 0.35 * Math.sin(this.t * 6 + i); }); } },
  edge(list) { const W = innerWidth, H = innerHeight; let n = 0;
    for (const e of list) { V = V || new T.Vector3(); V.set(e.pos.x, e.pos.y + 1.2, e.pos.z).project(G.camera); let x = V.x, y = V.y; const back = V.z > 1; if (!back && Math.abs(x) < 0.96 && Math.abs(y) < 0.94) continue;
      if (back) { x = -x; y = -y; } const a = Math.atan2(y, x), k = 0.92 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      let m = ui.marks[n++]; if (!m) { m = h('div', { class: 'eyM' }); ui.L.append(m); ui.marks.push(m); }
      Object.assign(m.style, { display: 'block', left: (Math.cos(a) * k * 0.5 + 0.5) * W - 9 + 'px', top: (-Math.sin(a) * k * 0.5 + 0.5) * H - 8 + 'px', transform: `rotate(${Math.PI / 2 - a}rad)`, borderBottomColor: e.isBoss ? '#f11' : '#ff5a3a' }); }
    for (let i = n; i < ui.marks.length; i++) ui.marks[i].style.display = 'none'; this.stats.edge = n; },
  // ---- combat hooks (powers.preHit / postHit) ----
  preHit(tg, hit) { const p = this.p, pl = this.pl, t = this.t, f = hit.from; if (!on(p) || !pl) return null;
    if (tg === pl && f && f !== pl && f.team !== 'player') { const jut = hit.kind === 'jutsu' || hit.kind === 'proj';
      if (inWindow(p, this.dodgeAt, t)) { this.dodgeAt = -1e9; this.counterT = 2; this.stats.predicted++; PW.slowmo = Math.max(PW.slowmo || 0, 0.3 + predictWin(p)); try { D.sfx.dodge(); } catch (e) {} this.toast('👁 Predicted! Counter ready (+40%)'); return 'Predicted'; }
      if (jut && act(p, 'rinnegan') && spend(this.cd, 'absorb', t)) { this.stats.absorbed++; pl.chakra = Math.min(pl.maxChakra, pl.chakra + (hit.dmg || 10) * 0.8); this.ring(pl, 0xb59cff); return 'Absorbed'; }
      if (jut && act(p, 'tenseigan') && ready(this.cd, 'ward', t) && Math.random() < 0.25) { spend(this.cd, 'ward', t); this.stats.deflected++; this.ring(pl, 0x6ad8ff); return 'Deflected'; }
      if (pl.invulnT > 0 && st(p, 'jougan') >= 2 && f.pos && !f.dead && spend(this.cd, 'rift', t)) { this.stats.rift++; const fw = f.forward ? f.forward() : { x: 0, z: 1 }; pl.pos.x = f.pos.x - fw.x * 1.6; pl.pos.z = f.pos.z - fw.z * 1.6; pl.faceTo && pl.faceTo(f.pos.x, f.pos.z, 1); this.ring(pl, 0xa8d8ff); return 'Rift Step'; } }
    if (f === pl && tg !== pl && this.counterT > 0 && hit.kind !== 'bleed' && hit.kind !== 'eyecho') { hit.dmg *= 1.4; hit.crit = true; this.counterT = 0; this.float(tg, 'Counter!'); }
    return null; },
  postHit(tg, hit, dmg) { const p = this.p, pl = this.pl, t = this.t; if (!on(p) || !pl || hit.from !== pl || !tg || tg === pl || tg.dead) return;
    if (hit.kind === 'melee') {
      if (ckVision(p)) { const s = st(p, 'byakugan'), mx = tg.isBoss ? 160 : 100; if (tg.eyCk === undefined) tg.eyCk = mx; const dr = Math.min(tg.eyCk, 8 + 4 * s); tg.eyCk -= dr; pl.chakra = Math.min(pl.maxChakra, pl.chakra + dr * 0.5); this.stats.drained += dr; tg.eyPts = (tg.eyPts || 0) + 1;
        if ((tg.eyCk <= 0 || (s >= 2 && tg.eyPts % 3 === 0)) && !(tg.eySeal > t)) { tg.eySeal = t + (tg.eyCk <= 0 ? 4 : 2.5); if (tg.eyCk <= 0) tg.eyCk = mx * 0.4; this.stats.sealed++; this.float(tg, 'Chakra sealed'); } }
      if (act(p, 'mangekyo') && tg.inFront && tg.inFront(pl, 0.5) && !(tg.eyGz > t)) { tg.eyGz = t + cool.gaze; tg.stunT = Math.max(tg.stunT || 0, tg.isBoss ? 0.75 : 1.5); this.stats.gaze++; this.float(tg, 'Genjutsu'); this.ring(tg, 0xd0001a); }
      if (act(p, 'ketsuryugan')) { tg.eyBl = (tg.eyBl || 0) + 1; tg.eyBlEnd = t + 3; tg.eyBlTick = tg.eyBlTick > t ? tg.eyBlTick : t + 1; if (tg.eyBl >= 3) { tg.eyBl = 1; tg.stunT = Math.max(tg.stunT || 0, 1); this.stats.lock++; this.float(tg, 'Blood Lock'); this.ring(tg, 0xff1a3a); } } }
    if (act(p, 'rinnesharingan') && hit.kind !== 'eyecho' && hit.kind !== 'bleed' && dmg > 0 && t > this.echoAt) { this.echoAt = t + 0.6; this.echo.push({ e: tg, dmg: dmg * 0.3, at: t + 0.35 }); } },
  // ---- keys: O (eyes) copies while the prompt shows; Shift+5..8 casts a copy ----
  action(a) { const p = this.p; if (a === 'eyes') return !!(this.prompt && on(p)) && this.doCopy();
    const i = +a.slice(4) - 1, id = (p.eyeCopy || [])[i], n = copySlots(p), no = (m) => { this.toast(m, 'warn'); return false; };
    if (!on(p) || i >= n || !D.JUTSU[id]) return no(!n ? 'Needs a Sharingan on the Copy path' : !on(p) ? 'Turn your eyes on (O)' : i >= n ? `Opens at ${i + 1} tomoe` : `Copy slot ${i + 1} is empty`);
    return !!G.player.castId(id); },
  status() { const p = this.p; return { path: pathOf(p), slots: copySlots(p), copies: (p && p.eyeCopy) || [], win: predictWin(p), sight: sight(p).r, prompt: this.prompt && this.prompt.id, picking: this.picking, drain: drainRate(p), stats: this.stats }; },
};
export function boot(d) { D = d; T = d.T; G = d.game; PW = d.pw; return R; }
export const init = boot; // node unit tests

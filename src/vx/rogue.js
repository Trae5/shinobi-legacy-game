// v1.120.8 GOING ROGUE (Trae, Nov 11, 11:37 AM: "make it so we can go rouge and make an animation where we can slice a line through our mask").
// Lives in the lazy village chunk (site/vx.js), so none of it costs the first load.
// · Go Rogue: your home village's Village tab → confirm. You leave the village: p.rogue = { at, from } (additive save field).
// · ~12.6 s cinematic (v2 below): draw, one straight slow-mo cut across the band's plate (character.js rogueMark), the walk out of the village,
//   then a ROGUE NINJA card. Skip button, tap, Esc / Space / Enter.
// · While rogue: 🗡 Rogue tag on the HUD and over your head for other players, no home discount, villagers and guards react.
// · Return to village: from the same tab, after 10 min as a rogue, for 1,000 ryo. Going rogue again waits 10 min after a return.
export const ROGUE_MIN = 10 * 60 * 1000, PARDON = 1000;
const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const mins = (ms) => Math.max(1, Math.ceil(ms / 60000));

export function rogueCard(rt, app, refresh, D) { const p = rt.p, h = D.h; if (!p || rt.vid !== p.village) return null; const V = D.VILLAGES[p.village] || {}; const now = Date.now();
  if (!p.rogue) { const wait = p.rogueBack ? p.rogueBack + ROGUE_MIN - now : 0;
    return h('div', { class: 'vxCard vxRogue', style: { '--vc': '#c8323c' } }, h('h4', {}, '🗡 Go Rogue'), h('p', {}, `Cut your ties with the ${V.full || 'village'}. You keep your clan, jutsu and items, but you lose the home discount, villagers will not trust you, and your band carries a slash for everyone to see.`),
      h('div', { class: 'row' }, h('button', { class: 'btn small danger', id: 'vxGoRogue', disabled: wait > 0, onclick: () => confirmRogue(rt, app, refresh, D) }, wait > 0 ? `Wait ${mins(wait)} min` : 'Go Rogue…'))); }
  const left = p.rogue.at + ROGUE_MIN - now, poor = p.ryo < PARDON;
  return h('div', { class: 'vxCard vxRogue on', style: { '--vc': '#c8323c' } }, h('h4', {}, '🗡 Rogue ninja'), h('p', {}, `You left the ${V.full || 'village'}. Pay ${PARDON.toLocaleString()} ryo for a pardon and a new band to come home.`),
    h('div', { class: 'row' }, h('button', { class: 'btn small primary', id: 'vxReturn', disabled: left > 0 || poor, onclick: () => returnHome(rt, app, refresh, D) }, left > 0 ? `Return in ${mins(left)} min` : poor ? `Need ${PARDON.toLocaleString()} ryo` : `🏠 Return to village · ${PARDON.toLocaleString()} ryo`))); }

function confirmRogue(rt, app, refresh, D) { const p = rt.p, h = D.h, V = D.VILLAGES[p.village] || {}; D.sfx.ui();
  const m = D.modal('rogueConfirm', 'Go rogue?', h('div', { class: 'vxRogueAsk' }, h('p', {}, `You are about to leave the ${V.full || 'village'} and slash your band. The village will remember.`),
    h('ul', {}, h('li', {}, '🗡 A Rogue tag over your name, other players see it'), h('li', {}, '🛒 No more 10% home discount'), h('li', {}, `🏠 Coming back: after 10 min, ${PARDON.toLocaleString()} ryo`)),
    h('div', { class: 'row' }, h('button', { class: 'btn small', id: 'rogueNo', onclick: () => m.close() }, 'Stay'), h('button', { class: 'btn small danger', id: 'rogueYes', onclick: () => { m.close(); goRogue(rt, app, D); } }, '🗡 Go Rogue')))); }

export function goRogue(rt, app, D) { const p = rt.p; if (!p || p.rogue) return; p.rogue = { at: Date.now(), from: p.village }; p.rogueN = (p.rogueN || 0) + 1; rt.save();
  if (app.closeMenu) app.closeMenu(); setTimeout(() => playRogueCine(app, D), 60); }

function returnHome(rt, app, refresh, D) { const p = rt.p; if (!p || !p.rogue || p.ryo < PARDON || Date.now() - p.rogue.at < ROGUE_MIN) return; const V = D.VILLAGES[p.village] || {};
  p.ryo -= PARDON; D.bus.emit('ryo'); delete p.rogue; p.rogueBack = Date.now(); rt.save(); const pl = rt.g.player; if (pl && pl.model) D.rogueUnmark(pl.model);
  D.sfx.quest(); D.bus.emit('toast', { text: `🏠 The ${V.full || 'village'} takes you back. New band, clean record.`, kind: 'good' }); refresh(); }

// villagers and guards: a light reaction line when a rogue talks to them
export function rogueLine(rt, npc) { const p = rt.p; if (!p || !p.rogue) return null; const home = rt.vid === p.rogue.from || rt.vid === p.village; const k = npc.vxDef && npc.vxDef.kage;
  if (k) return home ? 'You dare walk back in here with that cut band? Say what you came to say, then go.' : 'A rogue from another village. Behave, and my people will leave you be.';
  if (/guard|warden|watch|captain/i.test(npc.def.name || '')) return home ? 'Halt. That slash on your band... I know what it means. I have my eye on you, rogue.' : 'Rogue band. Keep your blade sheathed inside these walls.';
  const L = home ? ['You... you cut your band. Everyone here is talking about it.', 'We used to cheer for you. Now the guards follow you around.', 'A rogue in our streets. Make it quick.'] : ['A rogue ninja? Here? ...Fine, but no trouble.', 'Nice band. Who did you betray?'];
  return L[(npc.def.id || '').length % L.length]; }

// the cinematic (v2, Trae Nov 11 1:02 PM: "the line needs to go across like a straight line … your character walks out the village … more smoother
// and a bit slower"). ~12.6 s, every camera move eased: a medium 3/4 shot so the draw is readable (kunai from the hip, slow raise), a close-up
// as the blade sweeps ONE straight line across the plate in slow motion (the groove is revealed under the tip), a long hold on the cut band,
// the character turns away, a short fade, and they walk out through the village gate nearest them with the camera behind; then the card.
// The walk is staged at that gate (you are moved just inside it during the fade) and you keep control where the walk ended, outside the walls.
const WALL = { sand: 176, mist: 175, cloud: 170, stone: 177 }; // outer-village wall radii (src/ow/v_outer.js, v_sand.js)
const sm = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * x * (x * (6 * x - 15) + 10); }; // smootherstep: no jerk at either end
const seg = (t, a, b) => sm((t - a) / (b - a));
// the home village gate nearest (x, z): [gx, gz, outX, outZ]. Every gate has a road running out of it.
export function exitGate(app, D, vid, x, z) { const R = D.REG, gs = [], ow = app.game.ow && app.game.ow.on;
  if (!ow) for (const s of [-1, 1]) gs.push([0, s * D.VILLAGE_R, 0, s]);
  else if (vid === 'leaf') { const W = R.LEAF_WALL, N = W.length; for (const g of R.LEAF_GATES) { const w = W[g.i], a = W[(g.i + N - 1) % N], b = W[(g.i + 1) % N]; let nx = b[1] - a[1], nz = a[0] - b[0]; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; if (R.inLeaf(w[0] + nx * 6, w[1] + nz * 6)) { nx = -nx; nz = -nz; } gs.push([w[0], w[1], nx, nz]); } }
  else { const s = R.VSITES[vid]; if (s) for (const r of R.ROADS) for (const q of [r.pts[0], r.pts[r.pts.length - 1]]) { const dx = q[0] - s.c[0], dz = q[1] - s.c[1], L = Math.hypot(dx, dz); if (L < s.r + 40) { const W = WALL[vid] || s.r - 8; gs.push([s.c[0] + dx / L * W, s.c[1] + dz / L * W, dx / L, dz / L]); } } }
  let best = null, bd = 1e12; for (const g of gs) { const d = Math.hypot(g[0] - x, g[1] - z); if (d < bd) { bd = d; best = g; } } return best; }
// right-arm keyframes [kunai tilt, shoulder x, y, z, elbow x], solved offline on the rig so the blade TIP runs level across the plate
const HIP = [0, 0.3, 0, 0.15, -0.6], WIND = [-0.4, -1.2, -0.4, 0.5, -1.5];
const CUTK = [[-0.4, -1.35, -0.5, 0.3, -1.4], [-0.4, -1.45, -0.7, 0.35, -1.3], [-0.4, -1.75, -0.8, 0.05, -1.1], [-0.4, -2.1, -0.7, -0.4, -0.8], [-0.4, -2.3, -0.4, -0.7, -0.4], [-0.4, -2.5, -0.2, -0.85, 0]];
const mixK = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const cutPose = (u) => { const f = Math.min(CUTK.length - 1.0001, Math.max(0, u) * (CUTK.length - 1)), i = Math.floor(f); return mixK(CUTK[i], CUTK[i + 1], f - i); };
// blade progress over the sweep: quick lead-in, SLOW-MO through the plate, quick follow-through
const sweepU = (x) => x < 0 ? 0 : x < 0.2 ? x / 0.2 * 0.38 : x < 0.8 ? 0.38 + (x - 0.2) / 0.6 * 0.48 : x < 1 ? 0.86 + (x - 0.8) / 0.2 * 0.14 : 1;
export function playRogueCine(app, D) { const T = D.T3, game = app.game, pl = game.player, p = app.profile; if (!pl || !p || app.cineActive) { if (pl && pl.model) D.rogueMark(pl.model, p.appearance); return null; }
  if (!pl.model.parts.plateAt) { // no forehead plate on this look (a neck / arm / waist band, or none): put on the rogue's forehead band first, hair fitted to it, the same model a reload builds
    try { const o = pl.model, nm = D.buildCharacter({ ...p.appearance, village: p.village, rogue: 1, clanCol: ((D.CLANS || {})[p.clan] || {}).color }, { outline: game.quality === 'high' }); nm.root.position.copy(o.root.position); nm.root.rotation.y = pl.yaw; game.scene.remove(o.root); game.scene.add(nm.root); pl.model = nm; if (nm.parts.rogueG) nm.parts.rogueG.scale.x = 0.001; } catch (e) {} }
  const m = pl.model, P = m.parts, head = P.head, cam = game.camera; const vid = (p.rogue && p.rogue.from) || p.village, V = D.VILLAGES[vid] || {};
  const yaw0 = pl.yaw, fwd = new T.Vector3(Math.sin(yaw0), 0, Math.cos(yaw0)), side = new T.Vector3(Math.cos(yaw0), 0, -Math.sin(yaw0));
  const startPos = cam.position.clone(), startLook = new T.Vector3(); cam.getWorldDirection(startLook); startLook.multiplyScalar(6).add(cam.position);
  let gate = null; try { gate = exitGate(app, D, vid, pl.pos.x, pl.pos.z); } catch (e) {}
  const out = gate ? new T.Vector3(gate[2], 0, gate[3]) : fwd.clone().negate(), WALK = 2.3, W0 = 6.9, LEN = 12.6, IN = 5; // the walk starts IN m inside the gate
  const gp = gate ? new T.Vector3(gate[0], 0, gate[1]) : pl.pos.clone(), walkEnd = gp.clone().addScaledVector(out, (LEN - W0) * WALK - IN);
  let t = 0, ended = false, cut = false, moved = false;
  const top = D.h('div', { class: 'cbar top' }), bot = D.h('div', { class: 'cbar bot' }), flash = D.h('div', { class: 'rgFlash' }), fade = D.h('div', { class: 'rgFade' });
  const card = D.h('div', { class: 'rgCard' }, D.h('div', { class: 'rgBig' }, 'ROGUE NINJA'), D.h('div', { class: 'rgSmall' }, `${p.name} has left the ${V.full || 'village'}`));
  const skip = D.h('button', { class: 'btn small cSkip', id: 'rogueSkip', 'aria-label': 'Skip' }, 'Skip ▸');
  const el = D.h('div', { id: 'rogueCine', class: 'spawnCine rogueCine' }, top, bot, fade, flash, card, skip); D.$('#ui').append(el); requestAnimationFrame(() => el.classList.add('on'));
  const inp = app.input; const wasEn = inp ? inp.enabled : true; if (inp) { inp.enabled = false; inp.releaseLock(); } document.body.classList.add('cineOn');
  if (app.touchUi && app.touchUi.show) app.touchUi.show(false);
  const kunaiWas = P.kunai ? P.kunai.visible : false, kr0 = P.kunai ? P.kunai.rotation.x : 0; const arm = P.armR; const rest = arm ? [kr0, arm.sh.rotation.x, arm.sh.rotation.y, arm.sh.rotation.z, arm.el.rotation.x] : null;
  const hp = new T.Vector3(), look = new T.Vector3(), plateW = new T.Vector3(), tip = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), la = new T.Vector3(), lb = new T.Vector3();
  const plateAt = () => { const q = P.plateAt; plateW.set(q ? q.x : 0, q ? q.y : 0.19, (q ? q.z : 0.27) + 0.02); return head.localToWorld(plateW); };
  const shot = (o, f, s, y, lk) => { o.copy(hp).addScaledVector(fwd, f).addScaledVector(side, s); o.y += y; return lk; };
  let mark = null; reveal(0); // the band is on from the first frame (a model with no forehead band gets one), its cut hidden until the blade passes
  function reveal(k) { if (!mark) mark = D.rogueMark(m, p.appearance); if (mark) { k = Math.max(0.001, Math.min(1, k)); mark.scale.x = k; mark.position.x = 0.095 * (1 - k); } }
  function doCut() { if (cut) return; cut = true; reveal(1); const at = plateAt().clone();
    try { D.sfx.crit(); } catch (e) {}
    game.fx.emit(at, { n: 18, color: 0xffffff, color2: 0xffc04a, speed: 3.2, up: 0.9, life: 0.7, size: 0.08, gravity: 6, drag: 2.4 });
    game.fx.emit(at, { n: 8, color: 0xff6a3a, speed: 1.4, up: 0.4, life: 0.5, size: 0.24, drag: 3 });
    flash.classList.add('on'); setTimeout(() => flash.classList.remove('on'), 70); game.shake(0.07); game.hitstop = Math.max(game.hitstop || 0, 0.14); }
  function place(v) { pl.pos.x = v.x; pl.pos.z = v.z; try { pl.pos.y = D.groundAt(v.x, v.z); } catch (e) {} pl.vy = 0; pl.yaw = Math.atan2(out.x, out.z); moved = true; }
  function end() { if (ended) return; ended = true; doCut(); if (mark) { mark.scale.x = 1; mark.position.x = 0; }
    pl.autoWalk = null; if (gate && !moved) place(walkEnd); // skipped before the walk: you still end up where it would have ended
    el.classList.remove('on'); el.classList.add('out'); setTimeout(() => el.remove(), 700);
    if (P.kunai) { P.kunai.visible = kunaiWas; P.kunai.rotation.x = kr0; } if (rest) { arm.sh.rotation.set(rest[1], rest[2], rest[3]); arm.el.rotation.x = rest[4]; }
    document.body.classList.remove('cineOn'); app.cineActive = false; app.cine = null; game.cam.yaw = pl.yaw + Math.PI; game.cam.first = true; if (inp) inp.enabled = wasEn && !app.menuOpen; if (app.touchUi && app.touchUi.show) app.touchUi.show(!!app.isTouch);
    D.bus.emit('toast', { text: `🗡 You are now a rogue ninja. The ${V.full || 'village'} will remember.`, kind: 'warn' }); try { app.autosave && app.autosave(); } catch (e) {} }
  skip.addEventListener('click', (e) => { e.stopPropagation(); end(); });
  el.addEventListener('pointerdown', (e) => { if (e.target === skip) return; if (t > 0.4) end(); });
  addEventListener('keydown', function k(e) { if (!ended && (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); end(); } if (ended) removeEventListener('keydown', k); });
  let swung = false;
  const st = { hold: false, update(dt) { if (ended) return; if (!st.hold) t += Math.min(dt, 0.05);
    head.getWorldPosition(hp); hp.y += 0.08;
    if (t < W0) { // ---- the slash, all eased ----
      // MED 3/4 shot (head to hips, both arms in frame) → CLOSE on the plate for the cut → a slow push to an extreme close hold → WIDE as they turn away
      if (t < 2.6) { shot(b, 3.1, 1.3, -0.12); lb.copy(hp); lb.y -= 0.55; const k = seg(t, 0, 1.9); cam.position.lerpVectors(startPos, b, k); look.lerpVectors(startLook, lb, k); }
      else if (t < 4.4) { shot(a, 3.1, 1.3, -0.12); la.copy(hp); la.y -= 0.55; shot(b, 1.2, 0.48, 0.02); lb.copy(plateAt()); const k = seg(t, 2.6, 3.5); cam.position.lerpVectors(a, b, k); look.lerpVectors(la, lb, k); }
      else if (t < 5.5) { shot(a, 1.2, 0.48, 0.02); shot(b, 0.78, 0.14, 0.0); lb.copy(plateAt()); const k = seg(t, 4.4, 5.5); cam.position.lerpVectors(a, b, k); look.copy(lb); }
      else { shot(a, 0.78, 0.14, 0.0); la.copy(plateAt()); shot(b, 3.1, 1.3, 0.35); lb.copy(hp); lb.y -= 0.6; const k = seg(t, 5.5, 6.6); cam.position.lerpVectors(a, b, k); look.lerpVectors(la, lb, k); }
      // the right arm: reach to the hip and draw (0.7-1.6), a slow raise to the wind-up (1.6-3.0), set (3.0-3.4), the sweep (3.4-4.4), hold, lower (4.9-5.9)
      if (arm && rest) { let q = rest;
        if (t > 0.7) { q = mixK(rest, HIP, seg(t, 0.7, 1.5)); if (P.kunai && t > 1.3) P.kunai.visible = true; }
        if (t > 1.6) q = mixK(HIP, WIND, seg(t, 1.6, 3.0));
        if (t > 3.0) q = mixK(WIND, CUTK[0], seg(t, 3.0, 3.4));
        if (t > 3.4) { const u = sweepU((t - 3.4) / 1.0); q = cutPose(u); if (!swung) { swung = true; try { D.sfx.swing(); } catch (e) {} }
          reveal((u - 0.43) / 0.38); if (u > 0.43 && u < 0.81) { P.kunai.updateMatrixWorld(true); tip.set(0, -0.26, 0); P.kunai.localToWorld(tip); game.fx.emit(tip, { n: 2, color: 0xffffff, color2: 0xffc04a, speed: 1.2, up: 0.3, life: 0.35, size: 0.06, gravity: 3 }); }
          if (u >= 0.62) doCut(); }
        if (t > 4.9) q = mixK(CUTK[CUTK.length - 1], rest, seg(t, 4.9, 5.9));
        if (t > 5.75 && P.kunai) { P.kunai.visible = kunaiWas; }
        if (P.kunai) P.kunai.rotation.x = q[0]; arm.sh.rotation.set(q[1], q[2], q[3]); arm.el.rotation.x = q[4]; }
      // they turn their back on the village (5.6-6.6), then a short fade to black while the walk is staged at the gate
      if (t > 5.6) pl.yaw = yaw0 + Math.PI * seg(t, 5.6, 6.6);
      fade.classList.toggle('on', t > 6.45);
      if (t > 6.75 && !moved && gate) place(gp.clone().addScaledVector(out, -IN));
    } else { // ---- the walk out: camera low behind them, drifting slower than they walk so they pull away through the gate ----
      if (!moved && gate) place(gp.clone().addScaledVector(out, -IN));
      if (fade.classList.contains('on') && t > W0 + 0.15) fade.classList.remove('on');
      const w = t - W0; pl.yaw = Math.atan2(out.x, out.z); pl.autoWalk = st.hold ? null : { x: out.x * WALK, z: out.z * WALK };
      b.copy(gp).addScaledVector(out, -IN - 3.6 + w * 1.5); b.x += out.z * 0.7; b.z -= out.x * 0.7; b.y = Math.max(pl.pos.y, D.groundAt(b.x, b.z)) + 1.75 + w * 0.12;
      lb.copy(pl.pos).addScaledVector(out, 2.2); lb.y += 1.05; cam.position.copy(b); look.copy(lb); }
    cam.lookAt(look);
    card.classList.toggle('in', t > 9.9 && t < LEN - 0.35);
    if (t > LEN - 0.4) el.classList.remove('on');
    if (t >= LEN) end(); }, end, get t() { return t; }, seek(s) { t = s; } };
  app.cineActive = true; app.cine = st; return st; }

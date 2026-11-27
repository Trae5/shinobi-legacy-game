// Shared helpers for the drop-2 clan chunks (Jin-Woo, Rimuru, Anos). Bundled into each ck_<clan>.js (only one clan chunk loads per
// player). Sits in src/ck/lib/ so tools/build.mjs does not emit it as a chunk of its own. Everything visual is procedural geometry /
// canvas, every sound is a WebAudio synth patch. KC = ck_core's kit (contract in src/ck/core.js).
export function mkKit(KC) {
  const game = KC.game, D = KC.D; const { T3, h, bus, S, PG } = D; const K = { game, D, KC };
  const V = K.V = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z);
  K.Fighter = Object.getPrototypeOf(D.Enemy); // Enemy extends Fighter: soldiers and summons reuse the same physics / model sync
  K.pl = () => game.player; K.p = () => game.profile;
  K.toast = (text, kind = 'good', quiet) => bus.emit('toast', { text, kind, quiet });
  K.dmgText = (pos, text, kind = 'miss') => bus.emit('dmg', { pos: V(pos.x, pos.y + 2, pos.z), text, kind });
  K.tone = (...a) => { try { D.synth.tone(...a); } catch (e) {} }; K.noise = (...a) => { try { D.synth.noise(...a); } catch (e) {} };
  K.chest = (f, up = 1.2) => V(f.pos.x, f.pos.y + up, f.pos.z);
  K.alive = () => game.enemies.filter(e => !e.dead && !e.isDummy);
  K.near = (pos, r, all) => game.enemies.filter(e => !e.dead && (all || !e.isDummy) && Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z) < r + (e.radius || 0.5));
  K.cone = (f, r, cos) => { const fw = f.forward(); return K.near(f.pos, r, true).filter(e => { const dx = e.pos.x - f.pos.x, dz = e.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1; return d < 1.2 || (dx * fw.x + dz * fw.z) / d > cos; }); };
  K.aim = (r = 20) => { const pl = K.pl(); const t = game.nearestEnemy(pl.pos, r, pl.forward(), 0.5); if (t) pl.faceTo(t.pos.x, t.pos.z, 1); return t; };
  K.hit = (t, o) => D.applyHit(game, t, { from: K.pl(), kind: 'jutsu', ...o });
  K.isBossy = (e) => !!(e && (e.isBoss || e.ckBoss || e.rinBoss || e.celGuardian));
  // ---- materials / textures ----
  const texC = {};
  K.tex = (key, w, hh, draw) => { if (texC[key]) return texC[key]; const c = document.createElement('canvas'); c.width = w; c.height = hh; draw(c.getContext('2d'), w, hh); const t = new T3.CanvasTexture(c); t.colorSpace = 'srgb'; return (texC[key] = t); };
  K.mat = (color, op = 0.8, add = true) => new T3.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, side: T3.DoubleSide, ...(add ? { blending: T3.AdditiveBlending } : {}) });
  K.sph = (color, r, op = 0.85) => new T3.Mesh(new T3.SphereGeometry(r, 16, 12), new T3.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false }));
  K.glow = (color, size, op = 0.85) => { const s = new T3.Sprite(new T3.SpriteMaterial({ map: D.softDot(), color, blending: T3.AdditiveBlending, depthWrite: false, transparent: true, opacity: op })); s.scale.setScalar(size); return s; };
  K.ring = (at, color, r0, r1, life = 0.6, op = 0.8) => { const m = new T3.Mesh(new T3.RingGeometry(0.85, 1, 48), K.mat(color, op)); m.rotation.x = -Math.PI / 2; m.position.set(at.x, D.groundAt(at.x, at.z) + 0.08, at.z);
    game.fx.addMesh(m, life, (o, t) => { const k = t / life; o.scale.setScalar(r0 + (r1 - r0) * k); o.material.opacity = op * (1 - k); }); return m; };
  K.flash = (at, color, r, life = 0.3) => { const m = K.sph(color, 1, 0.7); m.position.copy(at); game.fx.addMesh(m, life, (o, t) => { o.scale.setScalar(r * (0.3 + t / life)); o.material.opacity = 0.7 * (1 - t / life); }); };
  K.puff = (at, color, n = 14, o = {}) => game.fx.emit(at, { n, color, speed: 3, life: 0.6, size: 0.6, ...o });
  // ---- corpses (8 s) for Extraction / Predator ----
  K.corpses = [];
  K.addCorpse = (e, color, info) => { const at = V(e.pos.x, D.groundAt(e.pos.x, e.pos.z), e.pos.z); const g = new T3.Group(); g.position.copy(at);
    const disc = new T3.Mesh(new T3.CircleGeometry(0.9, 20), K.mat(color, 0.35)); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.06; g.add(disc); game.scene.add(g);
    const c = { at, t: 8, g, color, ...info }; K.corpses.push(c); return c; };
  K.nearCorpse = (r) => { const pl = K.pl(); let b = null, bd = r; for (const c of K.corpses) { const d = Math.hypot(c.at.x - pl.pos.x, c.at.z - pl.pos.z); if (d < bd) { bd = d; b = c; } } return b; };
  K.dropCorpse = (c) => { const i = K.corpses.indexOf(c); if (i >= 0) K.corpses.splice(i, 1); if (c.g.parent) c.g.parent.remove(c.g); };
  K.updCorpses = (dt) => { for (let i = K.corpses.length - 1; i >= 0; i--) { const c = K.corpses[i]; c.t -= dt; if (Math.random() < 0.25) game.fx.emit(V(c.at.x + (Math.random() - 0.5), c.at.y + 0.2, c.at.z + (Math.random() - 0.5)), { n: 1, color: c.color, speed: 0.4, up: 1.5, life: 0.9, size: 0.5 }); if (c.t <= 0) K.dropCorpse(c); } };
  // ---- foes: an Enemy with overrides (pattern from rinPowers.spawnBoss). adminSpawn = no respawn / default loot slot ----
  K.foe = ({ at, name, color = '#ffb0a0', hp, dmg, level = 10, speed, scale = 1, boss, tint, ckKind, cls, el }) => {
    const e = new D.Enemy(game, { kind: 'rogue', home: at.clone(), level, outline: game.quality === 'high' }); e.ckKind = ckKind; e.ckCls = cls; e.ckEl = el; e.adminSpawn = true; e.radius = 0.45 * scale;
    if (hp) e.maxHp = e.hp = hp; if (dmg) e.dmg = dmg; if (speed) e.speed = speed; e.model.root.scale.setScalar(scale); KC.retag(e, name, color); e.tag.position.y = 2.3; e.name = name;
    if (tint) e.model.root.traverse(o => { if (o.isMesh && o.material && o.material.type === 'MeshToonMaterial') { o.material = o.material.clone(); o.material.color.lerp(new T3.Color(tint), 0.6); } });
    if (boss) { e.ckBoss = boss; e.aggro = true; e.isNamed = true; KC.bossIntro(name, boss); }
    game.enemies.push(e); return e; };
  K.kill = (e) => { if (e && !e.dead) { e.dead = true; e.deadT = 99; e.setState && e.setState('dead'); } };
  // ---- site NPCs and readable objects ----
  K.npc = (g, x, z, name, ap, color = '#ffe0a0') => { const m = D.buildCharacter({ body: 'female', hairstyle: 'long', hair: '#d8d0c0', eyes: '#3a3040', outfit: '#3a3446', headband: 'none', ...ap }, { outline: game.quality === 'high', npc: true }); // v1.118.1: clan quest NPCs on the Blocky body too
    const y = D.groundAt(x, z); m.root.position.set(x, y, z); m.root.rotation.y = Math.random() * 6; const tag = D.textSprite(name, { color, size: 30 }); tag.position.y = 2.3; m.root.add(tag); g.add(m.root); return { m, x, z, name }; };
  K.tablet = (g, x, z, color, stoneColor = 0x3a3640) => { const y = D.groundAt(x, z); const s = new T3.Mesh(new T3.BoxGeometry(1.1, 1.7, 0.3), D.toon(stoneColor)); s.position.set(x, y + 0.85, z); g.add(s);
    const gl = new T3.Mesh(new T3.PlaneGeometry(0.7, 0.9), K.mat(color, 0.7)); gl.position.set(x, y + 1.0, z + 0.16); g.add(gl); return { x, z, gl }; };
  K.lore = (title, body) => D.modal('ckLore', title, h('div', { class: 'ckLore' }, ...String(body).split('\n').map(t => h('p', {}, t))));
  K.say = (who, line) => K.toast(`${who}: “${line}”`, '');
  K.near2 = (pl, x, z) => Math.hypot(pl.pos.x - x, pl.pos.z - z);
  // ---- stages: p.ck[cid].st, one-time rewards through ck_core's claimStage (mark first, then pay) ----
  K.st = (cid) => K.p().ck[cid]; K.stage = (cid) => K.p().ck[cid].st || 0;
  K.done = (cid, n, reward, text) => { const ok = KC.claimStage(KC, cid, n, reward, text); if (ok && KC.p().ck.track === cid) { /* keep tracking the next stage */ } return ok; };
  K.ui = {
    tabs: (el, tabs, cur, set) => el.append(h('div', { class: 'row ckSub' }, ...tabs.map(([id, label]) => h('button', { class: 'btn small' + (cur === id ? ' primary' : ''), 'data-cksub': id, onclick: () => { D.sfx.ui(); set(id); } }, label)))),
    bar: (pct, color) => h('div', { class: 'jmBar' }, h('i', { style: { width: Math.round(Math.max(0, Math.min(1, pct)) * 100) + '%', background: color } })),
    sec: (title, ...kids) => h('div', { class: 'ckSec' }, h('h4', {}, title), ...kids),
  };

  // ---- boss kit (drop-2 questlines): health bar, telegraphs, pattern AI, phases, defeat ----
  let bbEl = null;
  K.bossBar = (e, sub) => { if (!bbEl) { bbEl = h('div', { class: 'bossbar ckBossBar', id: 'ckBossBar' }, h('div', { class: 'ckBbN' }), h('div', { class: 'bar boss', role: 'meter', 'aria-label': 'Boss health' }, h('i'), h('span')), h('div', { class: 'ckBbS' }));
      const hb = document.querySelector('.bossbar:not(.ckBossBar)'); (hb && hb.parentNode || document.getElementById('ui') || document.body).append(bbEl); }
    if (!e || e.dead) { bbEl.style.display = 'none'; return; } bbEl.style.display = 'block'; bbEl.children[0].textContent = (e.name || '').toUpperCase() + (e.ckPhaseN ? ` · PHASE ${e.ckPhaseN}` : '');
    bbEl.querySelector('i').style.transform = `scaleX(${Math.max(0, e.hp / e.maxHp)})`; bbEl.children[2].textContent = sub || e.ckBoss || ''; };
  K.teles = [];
  K.tele = (at, r, color, delay, fn) => { const m = new T3.Mesh(new T3.CircleGeometry(1, 32), K.mat(color, 0.4)); m.rotation.x = -Math.PI / 2; m.position.set(at.x, D.groundAt(at.x, at.z) + 0.09, at.z); m.scale.setScalar(0.2); game.scene.add(m);
    const rim = new T3.Mesh(new T3.RingGeometry(0.94, 1, 40), K.mat(color, 0.9)); rim.rotation.x = -Math.PI / 2; rim.position.copy(m.position); rim.scale.setScalar(r); game.scene.add(rim);
    K.teles.push({ m, rim, r, delay, t: 0, fn, at: V(at.x, at.y, at.z), color }); };
  K.teleLine = (from, dir, len, w, color, delay, fn) => { const m = new T3.Mesh(new T3.PlaneGeometry(w * 2, len), K.mat(color, 0.4)); m.rotation.set(-Math.PI / 2, 0, -Math.atan2(dir.x, dir.z)); const cx = from.x + dir.x * len / 2, cz = from.z + dir.z * len / 2;
    m.position.set(cx, D.groundAt(cx, cz) + 0.1, cz); game.scene.add(m); K.teles.push({ m, line: { from: V(from.x, 0, from.z), dir: V(dir.x, 0, dir.z), len, w }, delay, t: 0, fn, color }); };
  K.inTele = (q, pos) => { if (q.line) { const dx = pos.x - q.line.from.x, dz = pos.z - q.line.from.z; const al = dx * q.line.dir.x + dz * q.line.dir.z; return al > -0.5 && al < q.line.len && Math.abs(dx * q.line.dir.z - dz * q.line.dir.x) < q.line.w + 0.4; } return Math.hypot(pos.x - q.at.x, pos.z - q.at.z) < q.r + 0.3; };
  K.updTele = (dt) => { const pl = K.pl(); for (let i = K.teles.length - 1; i >= 0; i--) { const q = K.teles[i]; q.t += dt; const k = Math.min(1, q.t / q.delay); if (!q.line) q.m.scale.setScalar(Math.max(0.2, q.r * k)); q.m.material.opacity = 0.25 + 0.3 * k;
      if (q.t >= q.delay) { K.teles.splice(i, 1); game.scene.remove(q.m); if (q.rim) game.scene.remove(q.rim); const c = q.line ? V(q.line.from.x + q.line.dir.x * q.line.len / 2, 0, q.line.from.z + q.line.dir.z * q.line.len / 2) : q.at; K.flash(V(c.x, D.groundAt(c.x, c.z) + 0.6, c.z), q.color, q.line ? 2 : q.r * 0.8, 0.35);
        if (pl && !pl.dead && K.inTele(q, pl.pos)) { try { q.fn(pl); } catch (e) { console.warn('tele', e); } } } } };
  K.clearTele = () => { for (const q of K.teles) { game.scene.remove(q.m); if (q.rim) game.scene.remove(q.rim); } K.teles.length = 0; };
  // pattern AI: pats = [{ id, cd, min, max, w, fn(e, pl) }]; one pattern at a time with a shared gap; the base Enemy AI still chases and swings
  K.bossAI = (e, dt, pats, gap = 1.6) => { const pl = K.pl(); if (!pl || e.dead) return; e._pc = e._pc || {}; for (const k in e._pc) e._pc[k] -= dt; e._gap = (e._gap || 2) - dt;
    if (e.ckPhaseT > 0) { e.ckPhaseT -= dt; e.stunT = Math.max(e.stunT || 0, 0.1); return; } if (e._gap > 0 || e.stunT > 0.2) return; const d = Math.hypot(pl.pos.x - e.pos.x, pl.pos.z - e.pos.z);
    const ok = pats.filter(q => (e._pc[q.id] || 0) <= 0 && d >= (q.min || 0) && d <= (q.max || 99)); if (!ok.length) return; let tot = ok.reduce((s, q) => s + (q.w || 1), 0), r = Math.random() * tot, q = ok[0];
    for (const x of ok) { r -= (x.w || 1); if (r <= 0) { q = x; break; } } e._pc[q.id] = q.cd; e._gap = gap; e.ckLastPat = q.id; e.faceTo && e.faceTo(pl.pos.x, pl.pos.z, 1); try { q.fn(e, pl); } catch (er) { console.warn('pat', q.id, er); } };
  // phase gate: call with the thresholds (e.g. [0.66, 0.33]); returns the new phase number when one is crossed
  K.phaseCheck = (e, cuts, onPhase) => { e.ckPhaseN = e.ckPhaseN || 1; const n = 1 + cuts.filter(c => e.hp / e.maxHp <= c).length; if (n > e.ckPhaseN && !e.dead) { e.ckPhaseN = n; K.phaseFx(e); if (onPhase) onPhase(n); return n; } return 0; };
  K.phaseFx = (e, color = 0xffffff) => { e.ckPhaseT = 1.6; game.shake && game.shake(0.5); const c = V(e.pos.x, e.pos.y, e.pos.z); K.ring(c, color, 0.5, 12, 0.9, 0.9); K.ring(c, color, 0.5, 7, 0.6, 0.7); K.flash(V(c.x, c.y + 1.4, c.z), color, 3.5, 0.5);
    K.puff(V(c.x, c.y + 1.2, c.z), color, 40, { speed: 7, life: 0.9 }); const pl = K.pl(); if (pl && pl.pos.distanceTo(c) < 6) { const dx = pl.pos.x - c.x, dz = pl.pos.z - c.z, dd = Math.hypot(dx, dz) || 1; pl.vel && pl.vel.set ? pl.vel.set(dx / dd * 10, 6, dz / dd * 10) : null; }
    K.tone('sine', 60, 30, 1.2, 0.45); K.noise(0.9, 1200, 120, 0.7, 0.35, 'lowpass'); };
  // defeat: a light column, shards flung out and a ground ring, then the body sinks (the base death anim plays under it)
  K.defeatFx = (e, color = 0xffffff) => { const c = V(e.pos.x, D.groundAt(e.pos.x, e.pos.z), e.pos.z); const col = new T3.Mesh(new T3.CylinderGeometry(0.9, 1.4, 30, 16, 1, true), K.mat(color, 0.6)); col.position.set(c.x, c.y + 15, c.z);
    game.fx.addMesh(col, 1.6, (o, t) => { o.scale.x = o.scale.z = 1 + t * 1.5; o.material.opacity = 0.6 * (1 - t / 1.6); });
    for (let i = 0; i < 14; i++) { const s = new T3.Mesh(new T3.OctahedronGeometry(0.22 + Math.random() * 0.2, 0), K.mat(color, 0.95)); const a = Math.random() * 6.283, sp = 3 + Math.random() * 5, up = 4 + Math.random() * 5; s.position.set(c.x, c.y + 1.2, c.z);
      game.fx.addMesh(s, 1.5, (o, t) => { o.position.set(c.x + Math.cos(a) * sp * t, c.y + 1.2 + up * t - 6 * t * t, c.z + Math.sin(a) * sp * t); o.rotation.x += 0.2; o.rotation.y += 0.15; o.material.opacity = 0.95 * (1 - t / 1.5); }); }
    K.ring(c, color, 0.5, 14, 1.2, 0.9); K.flash(V(c.x, c.y + 1.5, c.z), color, 5, 0.6); game.shake && game.shake(0.6); K.tone('sine', 880, 110, 1.4, 0.2); K.tone('triangle', 440, 55, 1.6, 0.15, 0.1); K.noise(1.4, 4000, 200, 0.8, 0.3);
    const root = e.model && e.model.root; if (root) game.fx.addMesh(new T3.Group(), 1.8, (o, t) => { root.position.y -= 0.012; root.scale.multiplyScalar(0.995); }); };
  // a little quest marker (a light pillar you can see from far away)
  K.beacon = (g, x, z, color, h0 = 18) => { const y = D.groundAt(x, z); const b = new T3.Mesh(new T3.CylinderGeometry(0.25, 0.6, h0, 8, 1, true), K.mat(color, 0.35)); b.position.set(x, y + h0 / 2, z); g.add(b); return b; };
  return K;
}

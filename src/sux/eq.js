// v1.117.x Eye Awakening duels + cutscenes (lazy chunk with the Susanoo warrior). Non-graphic by design: no blood, no wounds.
// The defeated rival kneels, falls and fades out in light; the awakening is an eye-flash; the EMS ritual is a glow swap + flash.
let Q = null; function eqEye(kind, col, S) { // original awakening patterns (root steer 8:05 PM): MS = ringed star, EMS = crescent and dot; both in the player's Susanoo colour
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), R = S / 2; x.translate(R, R);
  const ir = x.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 0.96); ir.addColorStop(0, '#120814'); ir.addColorStop(0.62, '#1d0b1e'); ir.addColorStop(0.9, col); ir.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = ir; x.beginPath(); x.arc(0, 0, R * 0.96, 0, 7); x.fill(); x.shadowColor = col; x.shadowBlur = S * 0.06; x.strokeStyle = col; x.fillStyle = col;
  const ring = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); };
  if (kind === 'eternal') {
    ring(R * 0.8, S * 0.012); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.lineWidth = S * 0.01; x.beginPath(); x.moveTo(Math.cos(a) * R * 0.74, Math.sin(a) * R * 0.74); x.lineTo(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8); x.stroke(); }
    x.beginPath(); x.arc(0, 0, R * 0.6, -Math.PI * 0.75, Math.PI * 0.75); x.arc(R * 0.2, 0, R * 0.46, Math.PI * 0.68, -Math.PI * 0.68, true); x.closePath(); x.fill(); // the crescent
    x.beginPath(); x.arc(R * 0.24, 0, R * 0.13, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(R * 0.24, 0, R * 0.05, 0, 7); x.fill();
  } else {
    ring(R * 0.82, S * 0.012); ring(R * 0.3, S * 0.014);
    x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? R * 0.27 : R * 0.7; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.globalAlpha = 0.9; x.fill(); x.globalAlpha = 1; // eight-point star
    x.fillStyle = '#120814'; x.beginPath(); x.arc(0, 0, R * 0.15, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(0, 0, R * 0.07, 0, 7); x.fill();
  }
  return c;
}
export function eqInit(d) { Q = d; }
const LINES = {
  kaito: { name: 'Kaito Hayame', title: 'Bond of Loss · The Last Spar', p2: 'Kaito: \u201cGood. Now I stop holding back.\u201d',
    end: ['Kaito: \u201cYou finally caught up\u2026\u201d', 'Kaito: \u201cCarry my light with you. Don\u2019t look back.\u201d'], eye: 'mangekyo', flash: '#c4000c', banner: 'MANGEKYO SHARINGAN' },
  renji: { name: 'Renji the Hollow', title: 'Borrowed Light · The Dying Rogue', p2: 'Renji: \u201cThese eyes have seen a hundred wars. You will not take them easily.\u201d',
    end: ['Renji: \u201cTake the light, then. It was never truly mine.\u201d'], eye: 'eternal', flash: '#8a3cff', banner: 'ETERNAL MANGEKYO' },
};
export function eqDuel(g, host, who, at) {
  const { THREE, Enemy, buildCharacter, textSprite, bus, groundAt, sfx } = Q; const L = LINES[who]; const p = g.profile, pl = g.player;
  const lvl = Math.max(who === 'kaito' ? 16 : 26, (p.level || 1) + (who === 'kaito' ? 2 : 4));
  const home = new THREE.Vector3(at[0], 0, at[1]);
  const e = new Enemy(g, { kind: 'rogue', home, level: lvl, outline: g.quality === 'high' });
  // its own look (Kaito = the NPC; Renji = grey-haired rogue in a tattered cloak)
  g.scene.remove(e.model.root); const old = e.model;
  e.model = buildCharacter(who === 'kaito' ? { body: 'male', hairstyle: 'spiky', hair: '#16161c', eyes: '#c4000c', outfit: '#23304a', headband: 'neck', skin: '#e8c7a6', build: 'slim' }
    : { body: 'male', hairstyle: 'long', hair: '#9a9aa4', eyes: '#8a3cff', outfit: '#2a2230', headband: 'none', skin: '#d9b896', cloak: 'travel' }, { outline: g.quality === 'high', npc: true });
  for (const k of ['tag', 'hpBar']) { if (k === 'tag' && e.tag) { e.tag.parent && e.tag.parent.remove(e.tag); } }
  if (e.hpBar) { e.hpBar.bg.parent && e.hpBar.bg.parent.remove(e.hpBar.bg); e.model.root.add(e.hpBar.bg); }
  e.tag = textSprite(L.name, { color: who === 'kaito' ? '#ffb8b8' : '#d8c2ff', size: 30 }); e.tag.position.y = 2.4; e.model.root.add(e.tag); g.scene.add(e.model.root); void old;
  e.eqBoss = who; e.adminSpawn = true; e.aggro = true; e.name = L.name; e.maxHp = e.hp = Math.round(e.maxHp * (who === 'kaito' ? 6 : 9)); e.dmg *= who === 'kaito' ? 1.15 : 1.4; e.speed *= 1.1;
  g.enemies.push(e); host.boss = e; bus.emit('bossIntro', { name: L.name, title: L.title }); g.shake(0.5); sfx.boom && sfx.boom();
  let phase = 1, T = 0, dashCd = 3, endT = -1, aura = null, overlay = null, lost = false; const tmp = new THREE.Vector3();
  let matL = null; const mats = () => { if (matL) return matL; matL = []; e.model.root.traverse(o => { if (o.material) { o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone(); for (const m of [].concat(o.material)) matL.push(m); } }); return matL; }; // own copies: the character builder shares materials with the player and NPCs, so fading the originals faded everyone
  const finish = (won) => { if (aura) { aura.parent && aura.parent.remove(aura); aura = null; } g.enemies = g.enemies.filter(x => x !== e); g.scene.remove(e.model.root); if (overlay) { overlay.remove(); overlay = null; } host.done(who, won); };
  const cut = () => { // the awakening: dark vignette, the eye pattern blooms, a flash, the banner
    const c = eqEye(L.eye, (g.sus && g.sus.spec && g.sus.spec().core) || '#9a5cff', 220); overlay = document.createElement('div'); overlay.className = 'eqCut'; overlay.id = 'eqCut'; overlay.style.setProperty('--ef', L.flash);
    const ring = document.createElement('div'); ring.className = 'eqEye'; ring.append(c); const b = document.createElement('div'); b.className = 'eqBan'; b.textContent = L.banner;
    overlay.append(ring, b); (document.getElementById('ui') || document.body).append(overlay); g.shake(0.6); sfx.originStart && sfx.originStart(); };
  return {
    update(dt) { T += dt;
      if (endT < 0) {
        if (pl.dead && !lost) { lost = true; bus.emit('toast', { text: who === 'kaito' ? 'Kaito: \u201cGet up. Again, when you are ready.\u201d' : 'Renji: \u201cCome back when your eyes are sharper.\u201d', kind: 'warn' }); finish(false); return; }
        if (phase === 1 && e.hp < e.maxHp * 0.5) { phase = 2; e.dmg *= 1.3; e.speed *= 1.2; e.atkCD = 0; bus.emit('toast', { text: L.p2, kind: 'warn' }); g.shake(0.5);
          aura = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.05, 32), new THREE.MeshBasicMaterial({ color: who === 'kaito' ? 0xff3030 : 0x9a5cff, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
          aura.rotation.x = -Math.PI / 2; e.model.root.add(aura); }
        if (aura) { aura.rotation.z += dt * 3; aura.position.y = 0.08; }
        if (phase === 2) { dashCd -= dt; if (dashCd <= 0 && !e.stunT) { dashCd = 3.2; const dx = pl.pos.x - e.pos.x, dz = pl.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1; if (d > 3 && d < 18) { // a blur step in (afterimage), then a strike
              g.fx.emit(tmp.set(e.pos.x, e.pos.y + 1, e.pos.z), { n: 16, color: who === 'kaito' ? 0xff4040 : 0xa070ff, speed: 3, life: 0.4, size: 0.5 }); e.pos.x += dx / d * (d - 2); e.pos.z += dz / d * (d - 2); e.atkCD = 0; } } }
        // not lethal: at 5% the duel ends and the story takes over (the hit that got here never kills)
        if (e.hp <= e.maxHp * 0.05 || e.dead) { e.hp = Math.max(1, e.hp); e.dead = false; e.stunT = 99; e.aggro = false; e.eqEnd = true; g.enemies = g.enemies.filter(x => x !== e); endT = 0; bus.emit('toast', { text: L.end[0] }); }
        return; }
      endT += dt; const r = e.model.root; // kneel → fall → fade out in light
      if (endT < 1.2) { r.rotation.x = -Math.min(1, endT / 1.2) * 0.35; r.position.y = e.pos.y - Math.min(1, endT / 1.2) * 0.35; }
      else if (endT < 2.4) { const k = (endT - 1.2) / 1.2; r.rotation.x = -0.35 - k * 1.15; }
      if (endT > 2.2 && endT < 4.2) { const k = (endT - 2.2) / 2; for (const m of mats()) { m.transparent = true; m.opacity = Math.max(0, 1 - k); }
        if (Math.random() < 0.5) g.fx.emit(tmp.set(e.pos.x, e.pos.y + 0.6, e.pos.z), { n: 3, color: 0xffffff, color2: who === 'kaito' ? 0xff9090 : 0xc8a0ff, speed: 1.2, up: 2.5, life: 1, size: 0.35 }); }
      if (L.end[1] && endT > 2.6 && !this.l2) { this.l2 = 1; bus.emit('toast', { text: L.end[1] }); }
      if (endT > 4.4 && !overlay) cut();
      if (endT > 8.2) finish(true); },
    end() { finish(false); },
  };
}

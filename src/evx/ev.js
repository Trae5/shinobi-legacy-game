// v1.117 crate drops / owner events (lazy chunk site/evx.js). Everything three.js / game comes in through init(deps).
// The server decides every claim (one per player per event, same village, right next to the crate); rewards come only from its answer.
let D = null; export function init(d) { D = d; }
const VN = { leaf: 'Hidden Leaf', sand: 'Hidden Sand', mist: 'Hidden Mist', cloud: 'Hidden Cloud', stone: 'Hidden Stone' };
const AREAS = [['near', '📍 Near me'], ['Village', 'Inside the village'], ['District', 'West district'], ['Forest', 'Whispering Forest'], ['Hills', 'Hills (anywhere)'], ['Random', '🎲 Random spot']];
const TYPES = [['clanspin', '🎲 Clan Spins'], ['elementspin', '🌀 Element Spins'], ['ryo', '💰 Ryo'], ['xp', '✨ XP'], ['points', '📈 Stat Points'], ['item', '🎒 Item']];
const fmt = n => Number(n).toLocaleString('en-US');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function api(op, b = {}) {
  const ac = typeof AbortController === 'function' ? new AbortController() : null; const to = ac && setTimeout(() => ac.abort(), 9000);
  try { const r = await fetch(D.MP_URL + '/mp/event', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op, ...b }), signal: ac ? ac.signal : undefined }); clearTimeout(to);
    let j = {}; try { j = await r.json(); } catch (e) { j = { error: 'The event server gave a bad answer' }; } if (!r.ok && !j.error) j.error = 'The event server said ' + r.status; j.status = r.status; return j; }
  catch (e) { clearTimeout(to); return { error: 'The event server could not be reached', status: 0 }; }
}
const CSS = `
#evBanner{position:fixed;left:50%;top:max(64px,calc(env(safe-area-inset-top) + 56px));transform:translate(-50%,-14px);z-index:45;pointer-events:none;opacity:0;transition:opacity .35s,transform .35s;max-width:min(92vw,620px);text-align:center;padding:.7em 1.2em;border-radius:12px;background:linear-gradient(180deg,rgba(28,14,14,.94),rgba(12,8,8,.94));border:1px solid rgba(232,184,74,.55);box-shadow:0 0 22px rgba(232,184,74,.25),inset 0 0 0 1px rgba(160,24,32,.35);color:#f6e6c8;font-weight:800;font-size:clamp(.85rem,2.3vw,1.05rem);letter-spacing:.01em}
#evBanner.on{opacity:1;transform:translate(-50%,0)}#evBanner small{display:block;color:#e8b84a;font-weight:700;font-size:.78em;margin-top:.15em}
#evPill{position:fixed;left:50%;transform:translateX(-50%);top:max(14px,calc(env(safe-area-inset-top) + 8px));z-index:24;pointer-events:none;display:none;padding:.28em .8em;border-radius:999px;background:rgba(14,9,9,.82);border:1px solid rgba(232,184,74,.45);color:#f2dcae;font-size:.74rem;font-weight:800;white-space:nowrap}
#evPill.on{display:block}
#evWin{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55)}
#evWin .c{min-width:min(86vw,340px);max-width:92vw;padding:1.2em 1.4em;border-radius:16px;text-align:center;background:linear-gradient(180deg,#1c0f0f,#0d0909);border:1px solid rgba(232,184,74,.6);box-shadow:0 0 40px rgba(232,184,74,.3);color:#f6e6c8}
#evWin h2{margin:.1em 0 .4em;color:#e8b84a;font-size:1.25rem;letter-spacing:.04em}#evWin ul{list-style:none;margin:.2em 0 1em;padding:0;font-weight:800;line-height:1.7}
.evRw{display:grid;grid-template-columns:1.1fr 1.4fr .8fr auto;gap:.4rem;align-items:end;margin:.3rem 0}.evRw .x{min-width:2.4rem}
@media (max-width:560px){.evRw{grid-template-columns:1fr 1fr}.evRw .x{grid-column:auto}}
.evLive{border:1px solid rgba(232,184,74,.35);border-radius:12px;padding:.6rem .75rem;margin:.5rem 0;background:rgba(232,184,74,.05)}
.evLive h4{margin:0 0 .25rem;color:#e8b84a;font-size:.95rem}.evLive .meta{color:#c9b6a2;font-size:.78rem;margin:.15rem 0}
.evLive ol{margin:.3rem 0 .4rem;padding-left:1.3rem;font-size:.85rem}.evLive.done{opacity:.6;border-color:rgba(255,255,255,.12);background:none}
.evWhy{color:#ff9a8a;font-size:.8rem}`;
function style() { if (document.getElementById('evCss')) return; const s = document.createElement('style'); s.id = 'evCss'; s.textContent = CSS; document.head.append(s); }
const contents = (rw) => (rw || []).map(r => r.type === 'ryo' ? `${fmt(r.n)} Ryo` : r.type === 'xp' ? `${fmt(r.n)} XP` : r.type === 'points' ? `${r.n} Stat Point${r.n > 1 ? 's' : ''}` : r.type === 'clanspin' ? `${r.n} Clan Spin${r.n > 1 ? 's' : ''}` : `${r.n}× ${(D.ITEMS[r.id] && D.ITEMS[r.id].name) || r.name || r.id}`).join(' · ');
const whoOf = (p) => p ? String(p.created || 0) + ':' + String(p.name || '').slice(0, 30) : '';
const left = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---------- the world: crates, banner, pill, claim ----------
function crateMesh(g) { const T = D.T3; const root = new T.Group();
  const box = new T.Group(); root.add(box);
  const wood = D.toon(0x3b2114), gold = D.toon(0xe8b84a, { emissive: 0x4a3008 }), red = D.toon(0x9e1b24);
  const body = new T.Mesh(new T.BoxGeometry(1.1, 0.72, 0.8), wood); body.position.y = 0.36; box.add(body);
  const lid = new T.Mesh(new T.BoxGeometry(1.16, 0.2, 0.86), red); lid.position.y = 0.8; box.add(lid);
  for (const x of [-0.42, 0.42]) { const b = new T.Mesh(new T.BoxGeometry(0.1, 0.94, 0.84), gold); b.position.set(x, 0.46, 0); box.add(b); }
  const lock = new T.Mesh(new T.BoxGeometry(0.2, 0.22, 0.06), gold); lock.position.set(0, 0.62, 0.43); box.add(lock);
  const add = (c, o = 1) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 128; const x = cv.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 128);
  const bt = new T.CanvasTexture(cv); const bm = add(0xffcf5a, 0.55); bm.map = bt; const bm2 = add(0xfff3c4, 0.8); bm2.map = bt;
  const beam = new T.Mesh(new T.CylinderGeometry(0.75, 0.95, 46, 18, 1, true), bm); beam.position.y = 23.4; root.add(beam);
  const core = new T.Mesh(new T.CylinderGeometry(0.18, 0.26, 46, 10, 1, true), bm2); core.position.y = 23.4; root.add(core);
  const ring = new T.Mesh(new T.RingGeometry(1.0, 1.55, 40), add(0xe8b84a, 0.6)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; root.add(ring);
  const glow = new T.Sprite(new T.SpriteMaterial({ map: D.softDot(), color: 0xffc94a, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false })); glow.scale.set(3.4, 3.4, 1); glow.position.y = 0.6; root.add(glow);
  const sp = []; for (let i = 0; i < 16; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: D.softDot(), color: i % 3 ? 0xffe08a : 0xff6a5a, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false })); s.scale.setScalar(0.18 + Math.random() * 0.16); s.userData = { a: Math.random() * 6.28, r: 0.5 + Math.random() * 0.9, y: Math.random() * 3, v: 0.6 + Math.random() * 0.9 }; root.add(s); sp.push(s); }
  root.userData = { box, ring, glow, sp, beam, core }; return root; }
const hid = (e) => /^Hidden/.test(e.area || ''); // v1.120.20 hard-to-find crate (any spot but "Near me"): no light beam, seen only within 25 m

class World {
  constructor(game) { this.g = game; this.evs = []; this.mesh = new Map(); this.seq = -1; this.t = 0.2; this.busy = false; this.paid = new Set(); this.nearT = 0; this.anim = 0; this.vid = null; this.scene = null;
    style(); this.banner = D.h('div', { id: 'evBanner', role: 'status', 'aria-live': 'polite' }); this.pill = D.h('div', { id: 'evPill' }); document.body.append(this.banner, this.pill); this.q = []; this.bT = 0; }
  clear() { for (const m of this.mesh.values()) if (m.parent) m.parent.remove(m); this.mesh.clear(); }
  mp() { const m = this.g.mp; return m && m.id ? m : null; }
  async poll() { const p = this.g.profile; const m = this.mp(); const j = await api('list', { id: m ? m.id : '', since: Math.max(0, this.seq) });
    if (j.error) { this.t = j.status === 429 ? 4 : 8; return; }
    const first = this.seq < 0; this.seq = j.seq || 0; this.evs = j.events || []; this.skew = (j.now || Date.now()) - Date.now();
    if (first) { for (const e of this.evs) if (!e.mine) this.show(`🎁 A crate is hidden somewhere in ${e.where}!`, e.hint ? 'Hint: ' + e.hint : `${e.left} of ${e.max} left`); }
    else for (const a of j.ann || []) { const ix = a.text.indexOf(' Hint: '); this.show(ix > 0 ? a.text.slice(0, ix) : a.text, ix > 0 ? a.text.slice(ix + 1) : ''); this.chat(a.text); if (/^🎁 A crate dropped/.test(a.text)) D.sfx.quest(); }
    // a claim the server recorded but this save never got paid for (the answer was lost): pay it once
    if (p && j.mine) for (const [id, c] of Object.entries(j.mine)) if (c && c.who === whoOf(p) && !(p.evPaid && p.evPaid[id])) this.pay(id, c.rewards, true);
    this.t = this.evs.length ? 3 : 5; }
  chat(text) { const m = this.mp(); if (m && m.addLine) try { m.addLine({ name: '🎁 Event', text, owner: true }); } catch (e) {} }
  show(text, sub) { this.q.push([text, sub]); if (this.bT <= 0) this.next(); }
  next() { const n = this.q.shift(); if (!n) { this.banner.classList.remove('on'); return; } D.clear(this.banner).append(n[0], n[1] ? D.h('small', {}, n[1]) : ''); this.banner.classList.add('on'); this.bT = 6.5; }
  pay(id, rewards, quiet) { const p = this.g.profile; if (!p) return []; p.evPaid = p.evPaid || {}; if (p.evPaid[id]) return []; p.evPaid[id] = Date.now(); // mark first, then pay
    const got = []; for (const r of rewards || []) { const n = Math.max(0, Math.floor(+r.n || 0)); if (!n) continue;
      if (r.type === 'ryo') { p.ryo = (p.ryo || 0) + n; got.push(`+${fmt(n)} Ryo`); }
      else if (r.type === 'xp') { D.S.addXp(p, n, 'event'); got.push(`+${fmt(n)} XP`); }
      else if (r.type === 'points') { p.points = (p.points || 0) + n; got.push(`+${n} Stat Point${n > 1 ? 's' : ''}`); }
      else if (r.type === 'clanspin') { D.S.addItem(p, 'clanspin', n); got.push(`+${n} Clan Spin Scroll${n > 1 ? 's' : ''}`); }
      else if (r.type === 'item' && D.ITEMS[r.id]) { D.S.addItem(p, r.id, n); got.push(`+${n} ${D.ITEMS[r.id].name}`); } }
    try { D.clampStats(p); } catch (e) {} D.S.save(p); D.bus.emit('ryo'); D.bus.emit('inventory');
    if (quiet && got.length) D.bus.emit('toast', { text: '🎁 Crate rewards delivered: ' + got.join(', '), kind: 'loot' }); return got; }
  sync() { const g = this.g; if (g.scene !== this.scene || g.villageId !== this.vid) { this.clear(); this.scene = g.scene; this.vid = g.villageId; }
    const want = new Set(this.evs.filter(e => e.state === 'live' && e.village === g.villageId && !e.mine && !this.paid.has(e.id)).map(e => e.id));
    for (const [id, m] of this.mesh) if (!want.has(id)) { if (m.parent) m.parent.remove(m); this.mesh.delete(id); }
    for (const e of this.evs) if (want.has(e.id) && !this.mesh.has(e.id) && e.x != null) { const m = crateMesh(); if (hid(e)) { const u = m.userData; u.beam.visible = u.core.visible = u.ring.visible = false; u.hid = 1; } const pos = { x: e.x, y: 0, z: e.z }; for (let i = 0; i < 3; i++) D.resolveCollision(pos, 1.0); // same nudge on every client in this village
      m.position.set(pos.x, D.groundAt(pos.x, pos.z), pos.z); m.userData.ev = e.id; g.scene.add(m); this.mesh.set(e.id, m); } }
  update(dt) { const g = this.g; if (!(window.SL && window.SL.playing && g.player)) { this.pill.classList.remove('on'); return; }
    const nowMs = performance.now(), wdt = Math.min(5, Math.max(0, (nowMs - (this.lastMs || nowMs)) / 1000)); this.lastMs = nowMs; // wall clock: polls keep their pace even at low frame rates
    this.t -= wdt; if (this.polling && nowMs - this.pollAt > 15000) this.polling = false; // never stall on a lost request
    if (this.t <= 0 && !this.polling) { this.polling = true; this.pollAt = performance.now(); this.t = 5; this.poll().catch(() => { this.t = 6; }).finally(() => { this.polling = false; }); }
    if (this.bT > 0) { this.bT -= wdt; if (this.bT <= 0) this.next(); }
    this.sync(); this.anim += dt; const pl = g.player; let near = 99;
    for (const m of this.mesh.values()) { const u = m.userData; u.box.position.y = 0.12 + Math.sin(this.anim * 2.2) * 0.1; u.box.rotation.y += dt * 0.6; u.ring.rotation.z -= dt * 0.8; u.glow.material.opacity = 0.65 + Math.sin(this.anim * 3.1) * 0.2; u.beam.material.opacity = 0.42 + Math.sin(this.anim * 1.7) * 0.12;
      for (const s of u.sp) { const d = s.userData; d.y += d.v * dt; d.a += dt * 0.9; if (d.y > 3.4) d.y = 0; s.position.set(Math.cos(d.a) * d.r, d.y, Math.sin(d.a) * d.r); s.material.opacity = 0.9 * (1 - d.y / 3.4); }
      const d = Math.hypot(pl.pos.x - m.position.x, pl.pos.z - m.position.z); if (u.hid) m.visible = d < 25; near = Math.min(near, d); }
    this.nearT -= wdt; if (near < 22 && this.nearT <= 0) { D.sfx.sparkle(); this.nearT = near < 8 ? 1.6 : 3.2; }
    const live = this.evs.filter(e => e.state === 'live' && !e.mine); if (live.length) { const e = live.find(x => x.village === g.villageId) || live[0]; const now = Date.now() + (this.skew || 0);
      this.pill.textContent = `🎁 Crate hunt · ${e.where} · ${e.left} left` + (e.exp ? ` · ${left(e.exp - now)}` : '') + (live.length > 1 ? ` · +${live.length - 1} more` : ''); this.pill.classList.add('on'); } else this.pill.classList.remove('on'); }
  interactTarget(pl, bd) { let best = null; for (const [id, m] of this.mesh) { const d = Math.hypot(pl.pos.x - m.position.x, pl.pos.z - m.position.z); if (d < 2.8 && d < bd) { bd = d; best = { ev: id, type: 'crate', label: 'Open the crate 🎁', touchLabel: 'Open crate', icon: '🎁' }; } } return best; }
  interact(t) { if (this.busy) return t; const m = this.mp(), p = this.g.profile; if (!m || !m.tok) { D.bus.emit('toast', { text: 'Connecting to the multiplayer server… try again in a moment', kind: 'warn' }); return t; }
    this.busy = true; D.sfx.ui();
    api('claim', { id: m.id, tok: m.tok, ev: t.ev, home: p && p.village, who: whoOf(p) }).then(j => { this.busy = false;
      if (j.error) { D.sfx.error(); D.bus.emit('toast', { text: j.error, kind: 'warn' }); if (j.status === 409 || j.status === 410 || j.status === 404) { this.paid.add(t.ev); this.t = 0.2; } return; }
      this.paid.add(t.ev); const mesh = this.mesh.get(t.ev); if (mesh && this.g.fx) { try { this.g.fx.chakra(mesh.position, 0xffcf5a); } catch (e) {} }
      const got = this.pay(t.ev, j.rewards); D.sfx.levelup(); this.win(got, j.place, j.max); this.t = 0.3; });
    return t; }
  win(got, place, max) { const d = D.h('div', { id: 'evWin', role: 'dialog', 'aria-label': 'Crate opened' }, D.h('div', { class: 'c' }, D.h('h2', {}, '🎁 YOU FOUND THE CRATE!'), max > 1 ? D.h('p', {}, `Finder ${place} of ${max}`) : null,
      D.h('ul', {}, (got.length ? got : ['(nothing this save can hold)']).map(x => D.h('li', {}, x))), D.h('button', { class: 'btn primary', id: 'evWinOk', onclick: () => d.remove() }, 'Nice!')));
    document.body.append(d); }
}
export function boot(game) { return new World(game); }

// ---------- owner panel: 🎁 Events ----------
const F = { rewards: [{ type: 'clanspin', n: 3 }], winners: 1, hint: '', area: 'Village', village: '', minutes: 15 };
function spot(game, village, area) { const L = D.LOC, R = D.VILLAGE_R;
  const pl = game.player; const rnd = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < 300; i++) { let x, z;
    if (area === 'near') { const a = rnd(0, 6.283), r = rnd(8, 24); x = pl.pos.x + Math.cos(a) * r; z = pl.pos.z + Math.sin(a) * r; }
    else if (area === 'District') { const a = rnd(0, 6.283), r = rnd(3, 17); x = L.district[0] + Math.cos(a) * r; z = L.district[1] + Math.sin(a) * r; }
    else if (area === 'Forest') { x = rnd(-80, 80); z = rnd(-140, -56); }
    else if (area === 'Hills') { const a = rnd(0, 6.283), r = rnd(R + 12, 140); x = Math.cos(a) * r; z = Math.sin(a) * r; }
    else { const a = rnd(0, 6.283), r = rnd(6, R - 5); x = Math.cos(a) * r; z = Math.sin(a) * r; }
    if (D.inRiver(x, z)) continue; const pos = { x, y: D.groundAt(x, z), z }; D.resolveCollision(pos, 1.2); if (Math.hypot(pos.x - x, pos.z - z) > 0.01) continue;
    if (area !== 'near' && area !== 'Hills' && Math.hypot(x - L.arena[0], z - L.arena[1]) < 24) continue; return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 }; }
  return null; }
export function adminView(app, el, getCode) { style(); const { h } = D; const game = app.game;
  if (!F.village) F.village = (game && game.villageId) || 'leaf';
  const msg = h('div', { class: 'adStatus', id: 'evMsg', style: { position: 'static', margin: '.4rem 0' } }, 'Load a crate, pick where it drops, press Start. Every online player sees it.');
  const say = (t, bad) => { msg.textContent = t; msg.classList.toggle('bad', !!bad); };
  let code = getCode();
  const codeBox = h('label', { class: 'adField wide' }, h('span', {}, 'Owner code (the game\u2019s server checks it)'), h('input', { type: 'password', id: 'evCode', placeholder: 'Owner code', value: code || '', autocomplete: 'off', onkeydown: e => e.stopPropagation(), oninput: e => { code = e.target.value.trim(); try { sessionStorage.setItem('shinobi_owner_code_session', code); } catch (er) {} } }));
  const items = Object.values(D.ITEMS).filter(i => i && i.id && i.name).sort((a, b) => a.name.localeCompare(b.name));
  const rows = h('div', { id: 'evRewards' });
  const drawRows = () => { D.clear(rows); F.rewards.forEach((r, i) => {
    const sel = h('select', { 'aria-label': 'Reward type', 'data-evtype': i, onchange: e => { r.type = e.target.value; if (r.type === 'item' && !r.id) r.id = 'healpill'; drawRows(); } }, TYPES.map(([v, l]) => h('option', { value: v, selected: r.type === v ? '' : null }, l)));
    const it = r.type === 'item' ? h('select', { 'aria-label': 'Item', 'data-evitem': i, onchange: e => { r.id = e.target.value; } }, items.map(x => h('option', { value: x.id, selected: r.id === x.id ? '' : null }, `${x.icon || ''} ${x.name}`))) : h('span', { class: 'muted', style: { alignSelf: 'center', fontSize: '.8rem' } }, r.type === 'clanspin' ? 'clan rerolls' : r.type === 'elementspin' ? 'element rolls' : r.type === 'points' ? 'to spend on stats' : '');
    const n = h('input', { type: 'number', min: '1', step: '1', value: r.n, 'aria-label': 'Amount', 'data-evn': i, inputmode: 'numeric', onkeydown: e => e.stopPropagation(), oninput: e => { r.n = Math.max(1, Math.floor(+e.target.value || 1)); } });
    rows.append(h('div', { class: 'evRw' }, h('label', { class: 'adField' }, h('span', {}, 'Reward'), sel), h('label', { class: 'adField' }, h('span', {}, r.type === 'item' ? 'Which item' : '\u00a0'), it), h('label', { class: 'adField' }, h('span', {}, 'Amount'), n),
      h('button', { class: 'btn small x', 'aria-label': 'Remove reward', onclick: () => { F.rewards.splice(i, 1); drawRows(); } }, '✕'))); }); };
  drawRows();
  const chipRow = (list, cur, fn, attr) => { const w = h('div', { class: 'adChips' }); const draw = () => { D.clear(w); for (const [v, l] of list) w.append(h('button', { class: 'chip' + (cur() === v ? ' on' : ''), [attr]: v, onclick: () => { fn(v); D.sfx.ui(); draw(); } }, l)); }; draw(); return w; };
  const winnersIn = h('input', { type: 'number', min: '1', max: '50', id: 'evWinners', value: F.winners, inputmode: 'numeric', onkeydown: e => e.stopPropagation(), oninput: e => { F.winners = Math.max(1, Math.min(50, Math.floor(+e.target.value || 1))); } });
  const hintIn = h('input', { type: 'text', id: 'evHint', maxlength: '90', value: F.hint, placeholder: 'e.g. where the water stops moving', onkeydown: e => e.stopPropagation(), oninput: e => { F.hint = e.target.value; } });
  const villWrap = h('div');
  const drawVill = () => { D.clear(villWrap); if (F.area === 'Random') return; if (F.area === 'near') villWrap.append(h('p', { class: 'muted' }, `Drops 8–24 m from you in ${VN[game.villageId] || 'this village'}.`)); else villWrap.append(chipRow(Object.keys(VN).map(v => [v, VN[v]]), () => F.village, v => { F.village = v; }, 'data-evvill')); };
  drawVill();
  const start = h('button', { class: 'btn primary', id: 'evStart', onclick: async () => {
    code = code || getCode(); if (!code) { say('Type the owner code first', true); return; }
    const rw = F.rewards.filter(r => r.n > 0).map(r => r.type === 'elementspin' ? { type: 'item', id: 'elementspin', name: 'Element Spin Scroll', n: r.n } : r.type === 'item' ? { type: 'item', id: r.id, name: (D.ITEMS[r.id] || {}).name, n: r.n } : { type: r.type, n: r.n }); if (!rw.length) { say('Put at least one reward in the crate', true); return; }
    const near = F.area === 'near'; if (near && !(game && game.player)) { say('Enter the world first to drop it near you', true); return; }
    let village = near ? game.villageId : F.village, area = F.area; if (area === 'Random') { area = AREAS[1 + (Math.random() * 4 | 0)][0]; village = Object.keys(VN)[Math.random() * 5 | 0]; } const pt = spot(game, village, area); if (!pt) { say('Could not find an open spot there, try another area', true); return; }
    start.disabled = true; say('Starting…'); const j = await api('create', { ownerCode: code, village, area: near ? 'Near the owner' : 'Hidden ' + area, x: pt.x, z: pt.z, hint: F.hint.trim(), winners: F.winners, minutes: F.minutes, rewards: rw }); start.disabled = false;
    if (j.error) { say(j.error, true); D.sfx.error(); return; } try { sessionStorage.setItem('shinobi_owner_code_session', code); } catch (e) {} say(`🎁 Crate is live in ${VN[village]}! Players are being told now.`); D.sfx.quest(); refresh(); } }, '🎁 Start crate drop');
  const live = h('div', { id: 'evLiveList' }, h('p', { class: 'muted' }, 'Checking for running events…'));
  const card = (t, ...k) => h('div', { class: 'adCard' }, h('h3', {}, t), ...k);
  el.append(card('🎁 NEW CRATE DROP', h('p', { class: 'muted' }, 'What\u2019s inside (the server hands it out, nobody can fake a claim):'), rows,
      h('button', { class: 'btn small', id: 'evAdd', onclick: () => { if (F.rewards.length >= 8) return say('8 rewards max', true); F.rewards.push({ type: 'ryo', n: 1000 }); drawRows(); } }, '+ Add reward'),
      h('div', { class: 'adGrid', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: '.6rem', marginTop: '.7rem' } },
        h('label', { class: 'adField' }, h('span', {}, 'Winners (first N to find it)'), winnersIn), h('label', { class: 'adField wide' }, h('span', {}, 'Hint (optional)'), hintIn)),
      h('div', { class: 'adField wide', style: { marginTop: '.6rem' } }, h('span', {}, 'Where (not Near me = hidden <25 m)'), chipRow(AREAS, () => F.area, v => { F.area = v; drawVill(); }, 'data-evarea')), villWrap,
      h('div', { class: 'adField wide', style: { marginTop: '.4rem' } }, h('span', {}, 'Timer'), chipRow([[0, 'No timer'], [5, '5 min'], [10, '10 min'], [15, '15 min'], [30, '30 min'], [60, '1 hour']], () => F.minutes, v => { F.minutes = v; }, 'data-evmin')),
      code ? null : codeBox, h('div', { style: { marginTop: '.7rem' } }, start), msg),
    card('LIVE EVENTS', live));
  const ends = {};
  async function refresh() { if (!el.isConnected) return; const m = game && game.mp; const j = await api('list', { ownerCode: code || getCode(), id: m && m.id || '' }); if (!el.isConnected) return;
    D.clear(live); if (j.error) { live.append(h('p', { class: 'muted' }, j.error)); return; }
    const evs = j.events || []; if (!evs.length) { live.append(h('p', { class: 'muted' }, 'No crate events right now.')); return; }
    const now = Date.now() + ((j.now || Date.now()) - Date.now());
    for (const e of evs.sort((a, b) => (a.state === 'live' ? 0 : 1) - (b.state === 'live' ? 0 : 1) || b.at - a.at)) { const on = e.state === 'live';
      live.append(h('div', { class: 'evLive' + (on ? '' : ' done'), 'data-ev': e.id }, h('h4', {}, `${on ? '🟢' : '⚪'} ${e.where} · ${e.area}`),
        h('div', { class: 'meta' }, `${contents(e.rewards)}`), h('div', { class: 'meta' }, on ? `${e.left} of ${e.max} left` + (e.exp ? ` · ends in ${left(e.exp - now)}` : ' · no timer') + (e.hint ? ` · hint: “${e.hint}”` : '') : (e.why === 'claimed' ? 'Claimed out' : e.why === 'expired' ? 'Time ran out' : 'Ended by you') + ` · ${e.claimers.length} of ${e.max} found it`),
        e.claimers.length ? h('ol', { class: 'evClaimers' }, e.claimers.map(c => h('li', {}, `${c.name}${c.tag ? ` [${c.tag}]` : ''} · ${new Date(c.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}`))) : (on ? h('div', { class: 'meta' }, 'Nobody has found it yet') : null),
        on ? h('button', { class: 'btn small danger', 'data-evend': e.id, onclick: async (ev) => { if (!ends[e.id]) { ends[e.id] = 1; ev.target.textContent = 'Tap again to end it'; setTimeout(() => { ends[e.id] = 0; }, 4000); return; }
          const r = await api('end', { ownerCode: code || getCode(), ev: e.id }); say(r.error || 'Event ended', !!r.error); refresh(); } }, '🛑 End event') : null)); } }
  refresh(); const iv = setInterval(() => { if (!el.isConnected) { clearInterval(iv); return; } refresh(); }, 3000);
}

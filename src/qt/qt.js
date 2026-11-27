// v1.120.24i SHARED OBJECTIVE TRACKER (Trae, Nov 11 7:21 PM: "check the game make sure every quest and bounty and everything has a tracker and stuff").
// Lazy chunk on the assets host (qt.js). One list of EVERY active objective (board missions incl. Rin, bounty, village questlines, clan-pack chains,
// Uchiha eye quests, the Ryukami path, the next Goku form, clan missions, beast missions), each with its progress, one tracked at a time
// (p.qt.k, additive save), and the waypoint follows it. Lives inside the HUD tracker box (top-right, under the minimap); collapsible.
// If this chunk fails to load the old tracker + waypoint keep working unchanged (waypoint.js only asks SL.__qt when it exists).
import * as GK from '../gk/logic.js';
let D = null;
const dist = (a, pl) => Math.hypot(a[0] - pl.pos.x, a[1] - pl.pos.z);
const nearest = (pts, pl) => { let b = null, bd = 1e9; for (const o of pts) { const d = dist(o, pl); if (d < bd) { bd = d; b = o; } } return b; };
const pt = (a, y, label) => a ? { x: a[0], z: a[1], y, label } : null;
function rogue(g, pl, label) { const e = nearest(g.enemies.filter(e => !e.dead && !e.isDummy && !e.rinKind && !e.vxKind && !e.isBoss && !e.bountyId && !e.eqBoss && e.kind === 'rogue').map(e => [e.pos.x, e.pos.z]), pl); return pt(e || D.LOC.campA, 2.8, label); }
function boss(g, label) { const b = g.boss && !g.boss.dead ? [g.boss.pos.x, g.boss.pos.z] : D.LOC.arena; return pt(b, 3, label); }
const enemyAt = (g, f) => { const e = g.enemies.find(e => !e.dead && f(e)); return e ? [e.pos.x, e.pos.z] : null; };
// ---- the list ----
export function entries(d, p, g) { D = d || D; if (!p || !p.missions) return []; const out = []; const S = D.S;
  const add = (k, ic, t, s, n, N, way, ref) => out.push({ k, ic, t, s: s || '', n, N, way, ref });
  for (const id of Object.keys(p.missions.active || {})) { const mp = S.missionProgress(p, id); if (!mp) continue; const m = mp.m; if (m.clan && D.clanOff && D.clanOff(m.clan)) continue;
    add('m:' + id, m.clan === 'rin' ? '輪' : '📜', `${m.rank}-Rank · ${m.title}`, stepText(m, p), mp.progress, m.count, (pl, base) => missionWay(p, g, m, pl, base), id); }
  const bl = D.B.bountyLine(p); if (bl) add('b', '🎯', `${bl.def.tier} · ${bl.def.name}`, bl.def.kind === 'named' ? 'Defeat the wanted rogue' : bl.def.kind === 'boss' ? 'Defeat Kurogane' : 'Rogues defeated', bl.prog, bl.need, (pl) => bountyWay(g, bl.def, pl));
  const rt = g && g.vx && g.vx.rt; if (rt && rt.active) { try { for (const q of rt.active()) add('vx:' + q.id, '🏯', q.name, rt.objText(q), null, null, () => { const v = rt.st(); if (v.track !== q.id) v.track = q.id; return rt.wayTarget(); }, q.id); } catch (e) {} }
  const ck = g && g.ck && g.ck.rt; if (ck && ck.mods) for (const n of Object.keys(ck.mods)) { const md = ck.mods[n]; if (!md || !md.stages) continue; let st; try { st = md.stages(); } catch (e) { continue; } const a = (st || []).find(x => x.active && x.track); if (!a) continue;
    add('ck:' + a.track, '🧬', a.name, a.prog || '', null, null, () => { if (p.ck && p.ck.track !== a.track) p.ck.track = a.track; return g.ck.wayTarget(); }, a.track); }
  if (D.eqActive) for (const q of ['bl', 'br']) { if (!D.eqActive(p, q)) continue; const st = D.eqStep(p, q); if (!st) continue; const Q = D.EQ[q];
    const rj = q === 'br', s = rj ? (st.id === 'find' ? 'Find Renji in the Hollow Ruins (north-west Emberwood), follow the violet light' : 'Defeat Renji the Hollow') : st.id === 'spar' ? 'Defeat enemies' : st.id === 'duel' ? 'Talk to Kaito, then win the duel' : 'Talk to your brother Kaito';
    add('eq:' + q, Q.icon, Q.name, s, st.need > 1 ? D.eqOf(p, q).n : null, st.need > 1 ? st.need : null, (pl) => rj ? (g.eq && g.eq.boss && !g.eq.boss.dead ? pt([g.eq.boss.pos.x, g.eq.boss.pos.z], 3, 'Renji the Hollow') : pt(D.EQ_RENJI, 4, 'Renji · Hollow Ruins')) : st.id === 'spar' ? rogue(g, pl, Q.name) : pt(g.eq && g.eq.kaito ? [g.eq.kaito.pos.x, g.eq.kaito.pos.z] : D.EQ_KAITO, 2.9, 'Kaito Hayame'), rj ? D.EQ_RENJI : null); }
  { const xa = D.EX && p.exams && p.exams.active, xe = xa && D.EX.examFor(xa.to); if (xe) { const s = D.EX.STEPS[xa.step], kn = s === 'kills' ? xe.kills : s === 'task' && xe.task.n > 1 ? xe.task.n : null; // v1.120.24l rank exams: proctor, enemies, task, the duel at the training ground edge
    add('x', '🎖', xe.name, D.EX.stepLabel(xe, s), kn ? xa.n : null, kn, (pl) => { if (s === 'talk') { const n = g.npcs.find(n => n.def && n.def.id === xe.proctor); return n ? pt([n.pos.x, n.pos.z], 2.9, xe.name) : null; } if (s === 'duel') return pt(enemyAt(g, e => e.examDuel) || D.EX.DUEL_AT, 3, xe.duel.name); if (s === 'kills') return rogue(g, pl, xe.name); const t = xe.task.type; return t === 'boss' ? boss(g, xe.name) : t === 'herb' ? pt(nearest((g.herbs || []).filter(h => h.alive).map(h => [h.x, h.z]), pl), 1.2, xe.task.label) : null; }); } }
  if (D.isCel && D.isCel(p)) { const q = D.questStep(p); if (q) { const c = D.ensureCel(p); add('cel', '☀', q.name, q.desc, q.need > 1 ? c.n : null, q.need > 1 ? q.need : null, (pl) => q.id === 'light' ? rogue(g, pl, q.name) : q.id === 'stillness' ? null : pt(D.CEL_SHRINE, 3, 'Celestial Shrine')); } }
  if (GK.owns(p)) { const f = GK.highest(p) + 1; if (f <= 6) { const r = GK.reqs(p, f); const i = r.findIndex(x => !x.done); const row = r[i]; const key = row && (GK.REQ[f][i] || [])[3] || '';
    add('gk', '🐉', 'Unlock ' + GK.FORMS[f].name, row ? row.label : 'Ready: transform (T)', row ? row.have : null, row ? row.need : null, (pl) => key[0] === 'b' ? boss(g, 'Defeat a boss') : key[0] === 'k' || key[0] === 'h' ? rogue(g, pl, 'Fight') : null); } }
  if (D.clanMissions && p.clan && !['rin', 'vex', 'celestial', 'goku'].includes(p.clan) && !(D.CLANS[p.clan] || {}).ck && !(D.clanOff && D.clanOff(p.clan))) { const cp = D.cpOf(p, p.clan); const m = D.clanMissions(p.clan).find(x => !cp.done.includes(x.id));
    if (m) add('cm', '🩸', m.name, m.key === 'casts' ? 'Clan techniques used' : m.key === 'boss' ? 'Bosses defeated' : 'Enemies defeated', Math.min(cp[m.key] || 0, m.n), m.n, (pl) => m.key === 'boss' ? boss(g, m.name) : m.key === 'kills' ? rogue(g, pl, m.name) : null); }
  if (D.beastInfo && p.powers && p.powers.beast) { let bi = null; try { bi = D.beastInfo(p); } catch (e) {} const m = bi && bi.missions.find(x => !bi.bp.done.includes(x.id));
    if (m) add('bm', '🦊', m.name, m.key === 'trust' ? 'Trust (Inner Realm: R / 🔮)' : m.key === 'cloakT' ? 'Seconds in the cloak' : 'Defeated while cloaked', Math.floor(Math.min(bi.bp[m.key] || 0, m.n)), m.n, (pl) => m.key === 'kills' ? rogue(g, pl, m.name) : null); }
  for (const f of (globalThis.SL && SL.qtx) || []) try { f(add, p, g); } catch (e) {} // v1.122.2 chunks add their own rows (The Sage's Gift)
  return out; }
function stepText(m, p) { if (m.type === 'chain') { const s = p.sb || {}; return !s.beast ? 'Choose your beast (Menu → Bloodline → Beast)' : ['Talk to Kushiro', 'Cast 20 jutsu', 'Shrine Guardians', 'Seal the beast'][s.step] || 'Trial'; }
  if (m.track) return m.track; const T = { veiled: 'Veiled Sentinels defeated (Rinshōgan open)', ringuardian: 'Wake the Guardian at the altar', rinecho: 'Wake Tenshō\u2019s Echo at the altar', boss: 'Kurogane defeated', rinrecord: 'Ancient records read' };
  if (T[m.target]) return T[m.target]; return { kill: 'Rogues defeated', collect: 'Collected', train: 'Dummy hits', jutsu: 'Jutsu cast', talk: 'Find & talk', read: 'Read' }[m.type] || ''; }
function missionWay(p, g, m, pl, base) {
  if (m.target === 'rinrecord' && g.rin) { const read = (p.rin && p.rin.records) || []; const t = nearest((g.rin.tablets || []).filter(t => !read.includes(t.rec.id)).map(t => [...(t.at || t.rec.at), t.rec.title]), pl); return t ? { x: t[0], z: t[1], y: 3, label: t[2] } : null; }
  if (m.target === 'veiled') return pt(enemyAt(g, e => e.rinKind === 'veiled') || D.RIN_LOC.temple, 2.8, m.title);
  if (m.target === 'ringuardian' || m.target === 'rinecho') { const b = enemyAt(g, e => e.rinKind === m.target); return b ? pt(b, 3.2, m.title) : pt([D.RIN_LOC.altar[0], D.RIN_LOC.altar[1] + 1.6], 2.4, 'Altar of the Cycle'); }
  if (p.missions.tracked !== m.id) p.missions.tracked = m.id; return base ? base(pl) : null; }
function bountyWay(g, def, pl) { if (def.kind === 'named') return pt(enemyAt(g, e => e.bountyId === def.id) || def.at, 3, def.target || def.name); if (def.kind === 'boss') return boss(g, def.name); return rogue(g, pl, def.name); }
// ---- which one is tracked: p.qt = { k, c } (k 'none' = untracked) ----
const Q = (p) => { const q = p.qt = p.qt && typeof p.qt === 'object' ? p.qt : {}; return q; };
let L = null, lastP = null;
// follow the game's own Track buttons (Mission Board, village quests, clan pack, accepting a bounty): a change there tracks that one here
export function follow(p, g) { const q = Q(p); const now = { m: p.missions.tracked || null, b: p.bounty && p.bounty.active ? p.bounty.active.id + '#' + p.bounty.active.n : null, v: p.vx && p.vx.track || null, c: p.ck && p.ck.track || null };
  if (L && lastP === p) { if (now.b && now.b !== L.b) q.k = 'b'; else if (now.m && now.m !== L.m) q.k = 'm:' + now.m; else if (now.v && now.v !== L.v) q.k = 'vx:' + now.v; else if (now.c && now.c !== L.c) q.k = 'ck:' + now.c; }
  L = now; lastP = p; }
export function current(p, list) { const k = Q(p).k; if (k === 'none') return null; return list.find(e => e.k === k) || list.find(e => !/^(cm|bm|gk)$/.test(e.k)) || null; } // clan / beast / Goku goals are listed but only tracked when picked
export function pick(p, e, g) { const q = Q(p); if (!e || q.k === e.k) { q.k = 'none'; } else { q.k = e.k; if (e.k.startsWith('m:')) p.missions.tracked = e.ref; if (e.k.startsWith('vx:') && g && g.vx && g.vx.rt) g.vx.rt.st().track = e.ref; if (e.k.startsWith('ck:') && p.ck) p.ck.track = e.ref;
    if (e.k === 'eq:br') mapMark(p, g, e); }
  follow(p, g); }
// Renji is far out in the wilds: the Hollow Ruins also go on the world map (M) as your map waypoint, once, the first time that step is tracked
function mapMark(p, g, e) { if (!e || !Array.isArray(e.ref) || !g || !g.ow || !g.ow.setWp || (p.ow && p.ow.wpId === 'renji')) return; try { g.ow.setWp({ at: e.ref, id: 'renji', name: 'Hollow Ruins (Renji)' }, true); } catch (er) {} }
// ---- waypoint: asked by waypoint.js find(); undefined = "use the old logic" ----
function way(pl, base) { const g = D.game, p = pl && pl.profile; if (!p) return undefined; const list = entries(D, p, g); if (!list.length) return undefined; if (Q(p).k === 'none') return null; const e = current(p, list); try { return e && e.way ? e.way(pl, base) || null : null; } catch (er) { return null; } }
// ---- cancel any quest ----
export const canCancel = (e) => !!e && /^(m:|b$|vx:|ck:|eq:|x$|cel$|rn$)/.test(e.k);
export function cancel(p, e, g, d) { const ctx = d || D; if (!p || !e || !canCancel(e)) return false;
  let ok = false; const k = e.k;
  if (k.startsWith('m:')) ok = !!(ctx && ctx.S && ctx.S.abandonMission && ctx.S.abandonMission(p, e.ref || k.slice(2)));
  else if (k === 'b') ok = !!(ctx && ctx.B && ctx.B.dropBounty && ctx.B.dropBounty(p));
  else if (k.startsWith('vx:')) ok = !!(g && g.vx && g.vx.rt && g.vx.rt.cancelQuest && g.vx.rt.cancelQuest(e.ref || k.slice(3)));
  else if (k.startsWith('ck:')) ok = !!(g && g.ck && g.ck.rt && g.ck.rt.cancelQuest && g.ck.rt.cancelQuest(e.ref || k.slice(3)));
  else if (k.startsWith('eq:')) ok = !!(ctx && ctx.eqCancel && ctx.eqCancel(p, k.slice(3), g && g.eq));
  else if (k === 'x') ok = !!(ctx && ctx.EX && ctx.EX.cancelExam && ctx.EX.cancelExam(p));
  else if (k === 'cel') ok = !!(ctx && ctx.cancelCel && ctx.cancelCel(p));
  else if (k === 'rn') { const rn = globalThis.SL && globalThis.SL.__rn; ok = !!(rn && rn.cancel && rn.cancel()); }
  if (ok) { const q = Q(p); if (q.k === k) q.k = null; follow(p, g); }
  return ok; }
// ---- HUD panel ----
let box = null, key = '';
const css = `.tracker.qtOn>b,.tracker.qtOn>b+span,.tracker.qtOn>.bnTrack:not(.exTrack):not(.chalTrack),.tracker.qtOn>.vxQ>b,.tracker.qtOn>.vxQ>span:not(.vxT),.tracker.qtOn>.vxQ>.vxQx,.tracker.qtOn>.muted{display:none}
.touchUi .hudTR .tracker.qtOn{display:block}.qtP{pointer-events:auto;cursor:pointer;user-select:none;-webkit-user-select:none}.qtH{display:flex;gap:4px;align-items:center}.tracker .qtH b{flex:1;min-width:0;display:block;text-transform:none;letter-spacing:0;color:#ffb0b6;white-space:normal;line-height:1.2}.qtH i{font-style:normal;opacity:.75;font-size:.7rem}
.qtS{display:block;font-size:.74rem;opacity:.92}.qtN{color:#ffd977;font-weight:700}.qtL{margin-top:4px;border-top:1px solid rgba(255,255,255,.12);padding-top:3px;max-height:34vh;overflow:auto}.qtR{display:flex;gap:5px;padding:3px 2px;font-size:.72rem;border-radius:4px;align-items:center}
.qtR span{flex:1;min-width:0}.qtR.on{background:rgba(200,32,47,.28)}.qtR:hover{background:rgba(255,255,255,.08)}.qtR em{font-style:normal;color:#ffd977}.qtB{margin-left:6px}.qtX{flex:0 0 auto;margin-left:4px;background:rgba(170,32,42,.82);color:#fff;border:0;border-radius:5px;padding:1px 6px;font-size:.68rem;line-height:1.3;cursor:pointer;min-width:22px;min-height:20px;display:inline-flex;align-items:center;justify-content:center}.qtX:hover{background:rgba(215,44,56,.95)}.touchUi .qtX{padding:4px 8px;min-width:28px;min-height:28px;font-size:.78rem}.touchUi .qtS{font-size:.66rem}body:has(.modal.show) .wpLayer{display:none}.touchUi .qtR{padding:6px 2px}`;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const cnt = (e) => e.N ? ` <span class="qtN">${Math.min(e.n || 0, e.N)}/${e.N}</span>` : '';
const xBtn = (e) => canCancel(e) ? `<button type="button" class="qtX" data-qtx="${esc(e.k)}" title="Cancel ${esc(e.t)}" aria-label="Cancel ${esc(e.t)}">✕</button>` : '';
function draw() { const app = D.app, g = D.game, p = g.profile, tr = document.querySelector('.hudTR .tracker'); if (!tr || !p || !app.playing) return;
  follow(p, g); const list = entries(D, p, g); const cur = current(p, list); const q = Q(p); if (q.c == null) q.c = app.isTouch ? 1 : 0;
  if (cur && cur.k === 'eq:br' && cur.ref && !q.rj) { q.rj = 1; mapMark(p, g, cur); }
  if (!list.length) { if (box && box.parentNode) box.remove(); tr.classList.remove('qtOn'); key = ''; return; }
  tr.classList.add('qtOn'); const k = JSON.stringify([q.k, q.c, list.map(e => [e.k, e.t, e.s, e.n, e.N])]);
  if (box && box.parentNode === tr && tr.firstChild === box && k === key) return; key = k;
  if (!box) { box = document.createElement('div'); box.className = 'qtP'; box.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); const p2 = D.game.profile; if (!p2) return;
    const x = ev.target.closest('[data-qtx]');
    if (x) { const l2 = entries(D, p2, D.game); cancel(p2, l2.find(e => e.k === x.dataset.qtx), D.game); try { D.sfx && D.sfx.ui(); } catch (er) {} key = ''; draw(); buttons(); D.app.autosave && D.app.autosave(); return; }
    const r = ev.target.closest('[data-qt]');
    if (r) { const l2 = entries(D, p2, D.game); pick(p2, l2.find(e => e.k === r.dataset.qt), D.game); } else { Q(p2).c = Q(p2).c ? 0 : 1; } try { D.sfx && D.sfx.ui(); } catch (er) {} key = ''; draw(); D.app.autosave && D.app.autosave(); }); }
  box.dataset.k = q.k || ''; box.id = 'qtPanel';
  const head = cur ? `<div class="qtH">📍<b>${esc(cur.ic)} ${esc(cur.t)}</b>${xBtn(cur)}<i>${list.length > 1 ? (q.c ? `+${list.length - 1} ▾` : '▴') : (q.c ? '▾' : '▴')}</i></div><span class="qtS">${esc(cur.s)}${cnt(cur)}</span>`
    : `<div class="qtH">📍<b>No quest tracked</b><i>${list.length} ${q.c ? '▾' : '▴'}</i></div><span class="qtS">Mission Board in the village · or tap one below</span>`;
  const rows = q.c ? '' : `<div class="qtL">${list.map(e => `<div class="qtR${cur && e.k === cur.k ? ' on' : ''}" data-qt="${esc(e.k)}">${cur && e.k === cur.k ? '📍' : '○'}<span>${esc(e.ic)} ${esc(e.t)}${e.N || (cur && e.k === cur.k) ? '' : e.s ? ' · ' + esc(e.s) : ''}</span>${e.N ? `<em>${Math.min(e.n || 0, e.N)}/${e.N}</em>` : ''}${xBtn(e)}</div>`).join('')}</div>`;
  box.innerHTML = head + rows; if (tr.firstChild !== box) tr.prepend(box); }
// "📍 Track" buttons inside the menus that had none (bounty board, Uchiha eye quests, Celestial path)
function buttons() { const p = D.game.profile; if (!p) return; const list = entries(D, p, D.game); const cur = current(p, list);
  const put = (host, k) => { if (!host) return; const e = list.find(x => x.k === k); let b = host.querySelector(':scope > .qtB'); if (!e) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.className = 'btn small qtB'; b.addEventListener('click', (ev) => { ev.stopPropagation(); const p2 = D.game.profile; const l2 = entries(D, p2, D.game); const c2 = current(p2, l2); const e2 = l2.find(x => x.k === k); pick(p2, c2 && c2.k === k ? null : e2, D.game); key = ''; buttons(); D.app.autosave && D.app.autosave(); }); host.append(b); }
    const on = !!cur && cur.k === k; const t = on ? '📍 Tracking ✓' : '📍 Track'; if (b.textContent !== t) b.textContent = t; b.dataset.k = k; };
  put(document.querySelector('.bnActive'), 'b');
  const eqb = document.querySelector('#eqQuests > h3'); if (eqb) for (const q of ['bl', 'br']) put(eqb, 'eq:' + q);
  put(document.querySelector('#celPath > h3'), 'cel'); }
let tickT = 0;
// v1.122.2 The Sage's Gift: its chunk (rn.js, next to this one) loads for Uchiha players and the owner; slCk = the game's chunk deps (game/rnHost.js)
let rnL = 0; function rnLoad() { const g = D.game, p = g && g.profile, a = D.app; if (rnL || !p || !a.playing || !globalThis.slCk || !(p.clan === 'uchiha' || (a.admin && a.admin.unlocked))) return; rnL = 1;
  import(new URL('./rn3.js' + new URL(import.meta.url).search, import.meta.url).href).then(m => m.init({ ...globalThis.slCk(), game: g })).catch(() => setTimeout(() => { rnL = 0; }, 3e4)); }
export function init(d) { D = d; if (!document.getElementById('qtCss')) { const s = document.createElement('style'); s.id = 'qtCss'; s.textContent = css; document.head.append(s); }
  window.SL.__qt = { way, entries: () => entries(D, D.game.profile, D.game), pick: (k) => { const p = D.game.profile; const l = entries(D, p, D.game); pick(p, l.find(e => e.k === k) || null, D.game); key = ''; draw(); }, cancel: (k) => { const p = D.game.profile; const l = entries(D, p, D.game); const ok = cancel(p, l.find(e => e.k === k) || null, D.game); key = ''; draw(); buttons(); D.app.autosave && D.app.autosave(); return ok; }, draw };
  let seen = null; const mo = new MutationObserver(() => { if (tickT) return; tickT = setTimeout(() => { tickT = 0; try { draw(); } catch (e) {} }, 0); });
  setInterval(() => { try { const tr = document.querySelector('.hudTR .tracker'); if (tr && tr !== seen) { seen = tr; mo.disconnect(); mo.observe(tr, { childList: true }); }
    rnLoad(); draw(); buttons(); const p = D.game.profile; if (p && D.app.playing && Object.keys(p.missions.active).some(id => (D.S.missionById(id) || {}).type === 'read')) D.S.checkCollect(p); } catch (e) { if (!init.err) { init.err = 1; console.warn('qt', e); } } }, 300); }

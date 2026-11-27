// v1.121.0 Soul Reaper DOM: race select, HUD (rank, HP, reiatsu, Shikai bar, quest tracker), dialogue box, subtitles, banners, touch buttons.
import { RACES, RARITY_COL, rankOf, rankNeeds, QUESTS, SHIKAI, PERSONALITIES, REALMS, reiatsuMax } from './data.js';
const CSS = `
#srRace{position:fixed;inset:0;z-index:70;background:radial-gradient(ellipse at 50% 30%,#1a1a2e 0%,#06060c 75%);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#eee;font-family:system-ui,sans-serif;padding:16px;overflow:auto}
#srRace h1{font:italic 800 clamp(24px,5vw,44px) Georgia,serif;letter-spacing:.08em;margin:0 0 4px}#srRace p.sub{opacity:.75;margin:0 0 18px;text-align:center}
#srRace .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;max-width:900px;width:100%}
#srRace .rc{border:1px solid #ffffff22;border-radius:14px;padding:14px;background:#ffffff08;position:relative;text-align:left;color:#ddd;font:inherit}
#srRace .rc b{display:block;font-size:19px;margin:6px 0}#srRace .rc .ic{font-size:30px}#srRace .rc small{opacity:.75;line-height:1.35;display:block}
#srRace .rc.live{cursor:pointer;border-color:#e8d9a0;background:linear-gradient(160deg,#2a2618,#14120c);box-shadow:0 0 24px #e8d9a033}#srRace .rc.live:hover{transform:translateY(-2px)}
#srRace .rc.soon{opacity:.45;filter:grayscale(.8)}#srRace .rc .tag{position:absolute;top:10px;right:10px;font-size:11px;padding:2px 8px;border-radius:9px;background:#ffffff18;letter-spacing:.05em}
#srRace .rc.live .tag{background:#e8d9a0;color:#1a1608;font-weight:700}
#srHud{position:fixed;left:12px;bottom:12px;z-index:30;color:#fff;font:13px system-ui,sans-serif;pointer-events:none;width:min(300px,46vw);text-shadow:0 1px 2px #000}
body:not(.bwOn) #srHud,body:not(.bwOn) #srBar,body:not(.bwOn) #srTrack,body:not(.bwOn) #srTouch{display:none!important}
#srHud .rk{font-weight:800;letter-spacing:.04em;font-size:13px}#srHud .rk i{font-style:normal;opacity:.7;font-weight:500}
#srHud .bar{height:9px;border-radius:5px;background:#0008;margin-top:4px;overflow:hidden;border:1px solid #ffffff22}#srHud .bar>i{display:block;height:100%;width:50%;transition:width .12s}
#srHud .hp>i{background:linear-gradient(90deg,#c8203a,#ff6a6a)}#srHud .ra>i{background:linear-gradient(90deg,#3a7aff,#9fe0ff)}#srHud .xp>i{background:#e8d9a0}#srHud .xp{height:4px}
#srHud .zp{margin-top:5px;font-size:12px;opacity:.9}
#srBar{position:fixed;left:50%;transform:translateX(-50%);bottom:12px;z-index:30;display:flex;gap:6px;pointer-events:none}
#srBar .sl{width:46px;height:46px;border-radius:10px;background:#000a;border:1px solid #ffffff30;color:#fff;position:relative;display:flex;align-items:center;justify-content:center;font-size:20px}
#srBar .sl small{position:absolute;left:3px;top:1px;font-size:10px;opacity:.75}#srBar .sl em{position:absolute;inset:auto 0 0 0;background:#000b;font:700 12px system-ui;font-style:normal;display:flex;align-items:center;justify-content:center;border-radius:0 0 10px 10px;overflow:hidden}
#srBar .sl.off{opacity:.35}#srBar .sl.shk{border-color:var(--c);box-shadow:0 0 10px var(--c)}#srBar .sl.lock::after{content:'🔒';position:absolute;right:2px;bottom:1px;font-size:10px}
#srTrack{position:fixed;right:12px;top:150px;z-index:30;width:min(280px,42vw);color:#fff;font:12.5px system-ui,sans-serif;background:#0008;border-radius:10px;padding:8px 10px;border-left:3px solid #e8d9a0;pointer-events:none;text-shadow:0 1px 2px #000}
#srTrack b{display:flex;align-items:center;gap:4px;font-size:13px;color:#e8d9a0}#srTrack .tr{opacity:.85;margin-top:3px;display:flex;align-items:center;gap:4px}#srTrack .tr.d{text-decoration:line-through;opacity:.5}.srQx{pointer-events:auto;margin-left:auto;background:rgba(170,32,42,.85);color:#fff;border:0;border-radius:4px;padding:1px 6px;font:700 11px system-ui;cursor:pointer;flex:none;min-width:22px;min-height:20px}.srQx:hover{background:#d92c38}
#srTalk{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:65;width:min(620px,94vw);background:linear-gradient(180deg,#10101cee,#06060cf4);border:1px solid #ffffff2a;border-radius:14px;color:#eee;font:15px system-ui,sans-serif;padding:14px 16px;box-shadow:0 10px 40px #000a}
#srTalk .who{font-weight:800;letter-spacing:.06em;margin-bottom:6px}#srTalk .say{line-height:1.45;margin-bottom:10px}#srTalk .ch{display:grid;gap:6px}
#srTalk button{text-align:left;background:#ffffff0e;border:1px solid #ffffff22;color:#eee;padding:9px 11px;border-radius:9px;font:inherit;cursor:pointer}#srTalk button:hover,#srTalk button:focus{background:#ffffff22;outline:none}
#srTalk button small{opacity:.6;margin-left:6px}#srTalk .mem{font-style:italic;color:#e8d9a0;margin-bottom:10px}
#srSub{position:fixed;left:50%;bottom:22%;transform:translateX(-50%);z-index:66;color:#fff;font:700 clamp(17px,2.6vw,26px) system-ui,sans-serif;text-align:center;text-shadow:0 0 6px #000,0 2px 3px #000,0 0 18px #000;max-width:90vw;pointer-events:none;opacity:0;transition:opacity .3s}
#srSub i{display:block;font-style:normal;font-size:.62em;letter-spacing:.12em;opacity:.85;margin-bottom:2px}
#srBan{position:fixed;left:0;right:0;top:26%;z-index:66;text-align:center;color:#fff;pointer-events:none;opacity:0;transition:opacity .4s}
#srBan b{display:block;font:italic 800 clamp(30px,7vw,72px)/1.05 Georgia,serif;letter-spacing:.06em;text-shadow:0 0 20px var(--c,#fff),0 3px 6px #000}#srBan small{display:block;font:600 clamp(13px,2vw,18px) system-ui;letter-spacing:.2em;margin-top:6px;text-shadow:0 2px 4px #000}
#srBan .bars{height:2px;width:min(520px,80vw);margin:10px auto;background:linear-gradient(90deg,transparent,var(--c,#fff),transparent)}
#srBoss{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:31;width:min(560px,80vw);color:#fff;font:700 13px system-ui;text-align:center;text-shadow:0 1px 2px #000;pointer-events:none}
#srBoss .bar{height:12px;border-radius:6px;background:#000a;border:1px solid #ffffff44;overflow:hidden;margin-top:3px}#srBoss .bar i{display:block;height:100%;background:linear-gradient(90deg,var(--c),#fff);transition:width .15s}
#srBoss .ph{display:flex;justify-content:space-between;font-size:11px;opacity:.75;margin-top:2px}
#srFloat{position:fixed;inset:0;pointer-events:none;z-index:29}.srF{position:absolute;transform:translate(-50%,-50%);font:800 18px system-ui;color:#fff;text-shadow:0 0 4px #000,0 2px 2px #000;animation:srF .9s ease-out forwards}
.srF.crit{color:#ffd040;font-size:24px}.srF.hurt{color:#ff6a6a}.srF.blk{color:#bcd;font-size:15px}.srF.miss{color:#aaa;font-size:14px}.srF.perf{color:#bfe8ff;font-size:24px;letter-spacing:.08em}.srF.pur{color:#fff;font-size:15px;letter-spacing:.1em}.srF.shk{color:#ffb0f0;font-size:21px}
@keyframes srF{0%{opacity:0;margin-top:0}12%{opacity:1}100%{opacity:0;margin-top:-46px}}
#srTouch{position:fixed;right:12px;bottom:12px;z-index:32;display:none;grid-template-columns:repeat(4,58px);gap:8px}body.touchUi #srTouch{display:grid}
#srTouch button{width:58px;height:58px;border-radius:50%;border:1px solid #ffffff44;background:#000a;color:#fff;font-size:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:none;-webkit-user-select:none;user-select:none}
#srTouch button small{font-size:9px;opacity:.8}#srTouch button.down{background:#ffffff33}
body.touchUi #srBar{bottom:auto;top:58px}body.touchUi #srHud{bottom:auto;top:58px;left:auto;right:12px}body.touchUi #srTrack{top:150px}
#srCine{position:fixed;inset:0;z-index:64;pointer-events:none}#srCine::before,#srCine::after{content:'';position:absolute;left:0;right:0;height:11vh;background:#000;transition:transform .5s}#srCine::before{top:0;transform:translateY(-100%)}#srCine::after{bottom:0;transform:translateY(100%)}#srCine.on::before,#srCine.on::after{transform:none}
#srListen{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:66;color:#fff;text-align:center;font:800 clamp(30px,6vw,60px) Georgia,serif;letter-spacing:.3em;text-shadow:0 0 18px var(--c,#fff);pointer-events:none}
#srListen small{display:block;font:600 14px system-ui;letter-spacing:.1em;opacity:.8;margin-top:8px}
`;
const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'onclick') e.onclick = v; else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v); } for (const c of kids) if (c != null) e.append(c); return e; };
export function uiInit() { if (!document.getElementById('srCss')) { const s = h('style', { id: 'srCss' }); s.textContent = CSS; document.head.append(s); } }
// ---- race select ----
export function raceSelect(onPick) {
  const el = h('div', { id: 'srRace' }, h('h1', {}, 'Choose Your Path'), h('p', { class: 'sub' }, 'Your race decides your powers, your journey and where you begin.'));
  const cards = h('div', { class: 'cards' });
  for (const r of RACES) { const c = h(r.live ? 'button' : 'div', { class: 'rc ' + (r.live ? 'live' : 'soon'), 'data-race': r.id }, h('span', { class: 'tag' }, r.live ? 'PLAY' : 'Coming soon'), h('span', { class: 'ic' }, r.icon), h('b', {}, r.name), h('small', {}, r.blurb));
    if (r.live) c.onclick = () => { el.remove(); onPick(r.id); }; cards.append(c); }
  el.append(cards, h('p', { class: 'sub', style: 'margin-top:16px;font-size:12px' }, 'Phase 1: the Soul Reaper path is open. The other races arrive in later updates.'));
  document.body.append(el); return el;
}
// ---- HUD ----
let hud = null, bar = null, track = null, sub = null, ban = null, boss = null, cine = null;
export function hudBuild() {
  if (hud) return; hud = h('div', { id: 'srHud' }, h('div', { class: 'rk' }), h('div', { class: 'bar hp' }, h('i')), h('div', { class: 'bar ra' }, h('i')), h('div', { class: 'bar xp' }, h('i')), h('div', { class: 'zp' }));
  bar = h('div', { id: 'srBar' }); track = h('div', { id: 'srTrack' });
  track.addEventListener('pointerdown', (ev) => { const btn = ev.target.closest('[data-bwcancel]'); if (!btn) return; ev.preventDefault(); ev.stopPropagation(); const sr = window.__sr; if (sr && sr.qCancel) sr.qCancel(btn.dataset.bwcancel); });
  document.body.append(hud, bar, track);
}
export function hudShow(v) { for (const e of [hud, bar, track]) if (e) e.style.display = v ? '' : 'none'; }
let lastK = '';
export function hudUpdate(s) { // s: { b, zp, hp, maxHp, ra, raMax, slots: [{icon,key,cd,max,off,lock,shk,col,label}], quest }
  if (!hud) return; const R = rankOf(s.b); const nx = rankNeeds(s.b); const xpNeed = nx && nx.find(n => n.what === 'Soul XP');
  const k = R.name + s.b.xp + (s.zp ? s.zp.name : '') + s.b.named + s.b.shikai + s.b.trust + s.rel;
  if (k !== lastK) { lastK = k; hud.querySelector('.rk').innerHTML = `⚔️ ${R.name} <i>· Soul Reaper</i>`;
    hud.querySelector('.zp').textContent = s.zp ? `🗡 ${s.b.named ? s.zp.name : '???'}${s.rel ? ' · Shikai' : ''} · trust ${s.b.trust}` : ''; }
  hud.querySelector('.hp>i').style.width = Math.max(0, s.hp / s.maxHp * 100) + '%'; hud.querySelector('.ra>i').style.width = Math.max(0, s.ra / s.raMax * 100) + '%';
  hud.querySelector('.xp>i').style.width = (xpNeed ? Math.min(100, s.b.xp / xpNeed.need * 100) : 100) + '%';
  const key = s.slots.map(x => x.icon + x.off + x.lock + x.shk).join(); if (bar.dataset.k !== key) { bar.dataset.k = key; bar.innerHTML = ''; for (const x of s.slots) { const e = h('div', { class: 'sl' + (x.lock ? ' lock off' : x.off ? ' off' : '') + (x.shk ? ' shk' : ''), title: x.label, style: x.col ? '--c:' + x.col : '' }, h('small', {}, x.key), x.icon, h('em')); bar.append(e); } }
  [...bar.children].forEach((e, i) => { const x = s.slots[i]; const em = e.lastChild; const f = x.cd > 0 ? x.cd / x.max : 0; em.style.height = (f * 100) + '%'; em.textContent = x.cd > 0.05 ? Math.ceil(x.cd) : ''; e.classList.toggle('off', !!x.off || !!x.lock); });
  if (s.quest !== track.dataset.q) { track.dataset.q = s.quest || ''; track.innerHTML = s.quest || ''; track.style.display = s.quest ? '' : 'none'; }
}
export function questHtml(b) {
  const id = ['sr_entrance', 'sr_first_hollow', 'sr_whisper', 'sr_meditate', 'sr_name', 'sr_challenge', 'sr_shikai'].find(q => b.quests[q] && !b.quests[q].done);
  const tr = ['tq_parry', 'tq_shunpo', 'tq_kido'].filter(q => b.quests[q] && !b.quests[q].done);
  let s = '';
  if (id) { const Q = QUESTS[id], st = b.quests[id]; s += `<b><span>📜 ${Q.name}</span><button type="button" class="srQx" data-bwcancel="${id}" title="Cancel ${Q.name}" aria-label="Cancel ${Q.name}">✕</button></b>` + Q.steps.map((t, i) => `<div class="tr${i < st.step ? ' d' : ''}">${i < st.step ? '✓' : '•'} ${t}${i === st.step && st.need ? ` (${st.n | 0}/${st.need})` : ''}</div>`).join(''); }
  for (const q of tr) { const Q = QUESTS[q], st = b.quests[q]; s += `<div class="tr" style="margin-top:5px"><span>🎯 ${Q.name}: ${st.n | 0}/${Q.need}</span><button type="button" class="srQx" data-bwcancel="${q}" title="Cancel ${Q.name}" aria-label="Cancel ${Q.name}">✕</button></div>`; }
  const nx = rankNeeds(b); if (nx && nx.length && !id) s += `<div class="tr" style="margin-top:5px">⬆ Next rank: ${nx.slice(0, 2).map(n => n.what + (n.need > 1 ? ` ${n.have}/${n.need}` : '')).join(' · ')}</div>`;
  return s;
}
// ---- dialogue box ----
let talkEl = null;
export function talkOpen(who, color, text, choices = [], extra = '') { // choices: [{label, hint, fn}]
  talkClose(); talkEl = h('div', { id: 'srTalk' }, h('div', { class: 'who', style: 'color:' + color }, who)); if (extra) { const m = h('div', { class: 'mem' }); m.textContent = extra; talkEl.append(m); }
  const say = h('div', { class: 'say' }); say.textContent = text; talkEl.append(say); const ch = h('div', { class: 'ch' });
  choices.forEach((c, i) => { const b = h('button', { 'data-i': i }, `${i + 1}. ${c.label}`); if (c.hint) b.append(h('small', {}, c.hint)); b.onclick = () => c.fn(); ch.append(b); });
  talkEl.append(ch); document.body.append(talkEl); talkEl._choices = choices; return talkEl;
}
export function talkPick(i) { if (talkEl && talkEl._choices[i]) { talkEl._choices[i].fn(); return true; } return false; }
export function talkClose() { if (talkEl) { talkEl.remove(); talkEl = null; } }
export const talkActive = () => !!talkEl;
// ---- subtitles / banners / boss bar / letterbox ----
let subT = 0;
export function subtitle(who, text, color = '#fff', ms = 3200) { if (!sub) { sub = h('div', { id: 'srSub' }); document.body.append(sub); } sub.innerHTML = ''; if (who) { const i = h('i', { style: 'color:' + color }); i.textContent = who; sub.append(i); } sub.append(document.createTextNode(text)); sub.style.opacity = 1; clearTimeout(subT); subT = setTimeout(() => { sub.style.opacity = 0; }, ms); }
let banT = 0;
export function banner(title, small, color = '#e8d9a0', ms = 3200) { if (!ban) { ban = h('div', { id: 'srBan' }); document.body.append(ban); } ban.style.setProperty('--c', color); ban.innerHTML = ''; const b = h('b'); b.textContent = title; const s = h('small'); s.textContent = small || ''; ban.append(h('div', { class: 'bars' }), b, s, h('div', { class: 'bars' })); ban.style.opacity = 1; clearTimeout(banT); banT = setTimeout(() => { ban.style.opacity = 0; }, ms); }
export function bossBar(name, k, phase, color) { if (!boss) { boss = h('div', { id: 'srBoss' }, h('div', { class: 'nm' }), h('div', { class: 'bar' }, h('i')), h('div', { class: 'ph' })); document.body.append(boss); }
  if (name === null) { boss.style.display = 'none'; return; } boss.style.display = ''; boss.style.setProperty('--c', color); boss.querySelector('.nm').textContent = name; boss.querySelector('.bar i').style.width = Math.max(0, k * 100) + '%'; boss.querySelector('.ph').innerHTML = `<span>Phase ${phase} / 3</span><span>${Math.ceil(k * 100)}%</span>`; }
export function letterbox(on) { if (!cine) { cine = h('div', { id: 'srCine' }); document.body.append(cine); } cine.classList.toggle('on', !!on); }
let lis = null;
export function listenText(t, small, color) { if (t === null) { if (lis) { lis.remove(); lis = null; } return; } if (!lis) { lis = h('div', { id: 'srListen' }); document.body.append(lis); } lis.style.setProperty('--c', color || '#fff'); lis.innerHTML = ''; lis.append(document.createTextNode(t), h('small', {}, small || '')); }
// ---- touch buttons (same input actions as the keys) ----
export function touchBuild(input) {
  if (document.getElementById('srTouch')) return; const el = h('div', { id: 'srTouch' });
  const B = (icon, label, action, hold) => { const b = h('button', { 'data-touch': action, 'aria-label': label }, icon, h('small', {}, label)); let pid = null;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (pid !== null) return; pid = e.pointerId; b.classList.add('down'); try { b.setPointerCapture(pid); } catch (er) {} if (hold) input.hold(action, true); else input.tap(action); });
    const up = e => { if (pid === null || e.pointerId !== pid) return; pid = null; b.classList.remove('down'); if (hold) input.hold(action, false); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); b.addEventListener('contextmenu', e => e.preventDefault()); return b; };
  el.append(B('⚔️', 'Slash', 'light'), B('💥', 'Heavy', 'heavy'), B('🛡', 'Block', 'block', true), B('💨', 'Dodge', 'dodge'),
    B('⚡', 'Shunpo', 'throw'), B('🔴', 'Kido 1', 'jutsu1'), B('⚪', 'Kido 2', 'jutsu2'), B('🟡', 'Kido 3', 'jutsu3'),
    B('🗡', 'Shikai', 'formUp'), B('✨', 'Skill 1', 'jutsu4'), B('✨', 'Skill 2', 'jutsu5'), B('✨', 'Skill 3', 'jutsu6'),
    B('🧘', 'Meditate', 'realm'), B('💬', 'Talk', 'interact'), B('🌀', 'Pressure', 'sage'), B('⤒', 'Jump', 'jump'));
  document.body.append(el);
}
export const RAR = RARITY_COL;
export { h };

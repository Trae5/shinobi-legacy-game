// v1.120.28t the Bleach Clan UI (Trae Nov 11 10:40 PM: "have a different menu for the naruto and the bleach"): its own menu in the Bleach HUD's
// red / black ink theme (the HUD worker's body.bwTheme vars, with the same values as fallbacks), never the ninja clan menu.
// Tabs: Current clan · Collection (all 20 with their exact %) · Clan info · Roll. Plus the clan technique bar and the reveal cinematics.
import { CLANS, BY, TIERS, TIER_COL, ROLL_TOTAL, pctTxt, oneIn, LEVELS, XP_AT, UNLOCKS, FORMS, QUEST_HOOKS } from './data.js';
import { iconSvg, crestSvg, css as hex } from './icons.js';
import { levelInfo, perks, shortName, mrec } from './mastery.js';
import { cxOf } from './roll.js';
import { sting } from './sfx.js';
const V = (n, f) => `var(--bw-${n},${f})`;
const INK = V('ink', '#0a0506'), INK2 = V('ink2', '#170809'), RED = V('red', '#c0141c'), RHI = V('red-hi', '#ff3b2f'), RLO = V('red-lo', '#5a0a0e'), LINE = V('line', '#6d0f14'), PAPER = V('paper', '#f2ece6'), GOLD = V('gold', '#e8d9a0');
const BRUSH = `var(--bw-brush,'Kaushan Script','Yuji Syuku','Anton','Impact','Arial Black',sans-serif)`, JP = `var(--bw-jp,'Yuji Syuku','Hiragino Mincho ProN','Yu Mincho','Noto Serif JP',serif)`;
export const TCOL = { Common: '#b9b2a8', Uncommon: '#5fd068', Rare: '#4aa8ff', Epic: '#b464ff', Legendary: '#ffb02e', Mythical: '#ff3b3b' };
const KEYL = ['⇧1', '⇧2', '⇧3', '⇧4', 'T', 'B', 'N'];
let cssDone = false;
function addCss() { if (cssDone) return; cssDone = true; const s = document.createElement('style'); s.id = 'bwcCss'; s.textContent = `
#bwcP{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 30%,rgba(70,4,10,.5),rgba(0,0,0,.86));font:14px/1.4 system-ui,sans-serif;color:${PAPER}}
#bwcP .box{width:min(1180px,96vw);height:min(760px,92vh);display:flex;flex-direction:column;background:linear-gradient(160deg,#170809f8,#070304f8);border:1px solid ${LINE};border-top:4px solid ${RED};border-radius:2px;box-shadow:0 0 0 1px #000,0 24px 70px #000d;position:relative;overflow:hidden}
#bwcP .box::before{content:'';position:absolute;right:-60px;top:-80px;width:420px;height:420px;background:radial-gradient(circle,#c0141c33,transparent 65%);pointer-events:none}
#bwcP header{display:flex;align-items:center;gap:16px;padding:12px 18px;background:linear-gradient(90deg,${RLO},transparent 75%);border-bottom:1px solid ${LINE}}
#bwcP h2{font:400 30px/1 ${BRUSH};letter-spacing:.06em;text-transform:uppercase;margin:0;color:${PAPER};text-shadow:3px 3px 0 #a30f16,0 0 10px #000}
#bwcP h2 small{font:400 20px ${JP};margin-left:10px;color:${RHI};text-shadow:none}
#bwcP .tabs{display:flex;gap:6px;margin-left:auto}#bwcP button{cursor:pointer;font:600 13px system-ui;padding:8px 14px;border-radius:2px;background:linear-gradient(180deg,#1f0a0d,#0b0506);border:1px solid ${LINE};border-left:3px solid ${RED};color:${PAPER};letter-spacing:.04em}
#bwcP button:hover{border-color:${RHI};background:linear-gradient(180deg,#3a0b10,#140608);box-shadow:0 0 12px #e0261d55}#bwcP .tabs button.on{background:${RED};color:#fff;border-color:${RHI}}
#bwcP button.big{font:400 22px ${BRUSH};letter-spacing:.06em;text-transform:uppercase;padding:12px 26px;background:linear-gradient(180deg,#d0161f,#7a0b11);border-color:#ff6a5f;text-shadow:0 1px 0 #3a0006}
#bwcP button:disabled{opacity:.45;cursor:default;box-shadow:none}
#bwcP .x{position:absolute;right:10px;top:8px;border-left:1px solid ${LINE};padding:4px 10px;font-size:18px}
#bwcP .body{flex:1;overflow:auto;padding:16px 20px}
#bwcP .row{display:flex;gap:18px}#bwcP .col{display:flex;flex-direction:column;gap:10px}
#bwcP .tier{display:inline-block;font:800 11px system-ui;letter-spacing:.16em;text-transform:uppercase;padding:2px 8px;border:1px solid currentColor;border-radius:2px}
#bwcP .cName{font:400 40px/1.05 ${BRUSH};letter-spacing:.04em;text-transform:uppercase;text-shadow:3px 3px 0 #a30f16,0 0 12px #000}
#bwcP .sub{color:#d8c8c0;opacity:.9}#bwcP .lore{color:#e8dcd4;font-style:italic;max-width:560px;border-left:3px solid ${RED};padding-left:12px}
#bwcP .ab{display:flex;gap:10px;align-items:flex-start;padding:8px;background:#0a0506c0;border:1px solid #2a0c10;border-left:3px solid ${RED};border-radius:2px}
#bwcP .ab b{color:#fff}#bwcP .ab i{color:#c8a8a0;font-style:normal;font-size:12px}#bwcP .ab .k{margin-left:auto;font:700 11px system-ui;color:${GOLD};white-space:nowrap}
#bwcP .ab.lock{opacity:.5}#bwcP .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:10px}
#bwcP .cc{position:relative;padding:10px;border:1px solid #2a0c10;border-radius:2px;background:radial-gradient(circle at 30% 20%,#25090ccc,#070304);cursor:pointer;display:flex;gap:10px;align-items:center;overflow:hidden}
#bwcP .cc:hover{border-color:${RHI}}#bwcP .cc.mine{box-shadow:inset 0 0 0 2px ${RHI}}#bwcP .cc.unseen svg{filter:grayscale(.85) brightness(.6)}
#bwcP .cc .p{font:800 22px system-ui;margin-left:auto;text-align:right}#bwcP .cc .p small{display:block;font:500 11px system-ui;opacity:.7}
#bwcP .cc.r-Legendary{background:radial-gradient(circle at 30% 20%,#3a2306,#070304)}#bwcP .cc.r-Mythical{background:radial-gradient(circle at 30% 20%,#4a0608,#070304)}
#bwcP .cc.r-Mythical::after,#bwcP .cc.r-Legendary::after{content:'';position:absolute;inset:-40%;background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.14) 50%,transparent 60%);animation:bwcSh 3.2s linear infinite;pointer-events:none}
#bwcP .cc.r-Mythical{animation:bwcGl 2.4s ease-in-out infinite}
@keyframes bwcSh{from{transform:translateX(-60%)}to{transform:translateX(60%)}}@keyframes bwcGl{0%,100%{box-shadow:0 0 0 1px #ff3b3b55,0 0 10px #ff3b3b33}50%{box-shadow:0 0 0 1px #ff3b3baa,0 0 22px #ff3b3b77}}
#bwcP .bar{height:10px;background:#1a0809;border:1px solid ${LINE};border-radius:1px;overflow:hidden}#bwcP .bar i{display:block;height:100%;background:linear-gradient(90deg,${RED},${RHI})}
#bwcP .lv{display:flex;gap:4px}#bwcP .lv span{flex:1;font:700 10px system-ui;text-align:center;padding:4px 0;border:1px solid #2a0c10;color:#a08880}#bwcP .lv span.on{background:${RLO};color:#fff;border-color:${RED}}
#bwcP table{border-collapse:collapse;width:100%}#bwcP td,#bwcP th{padding:4px 8px;border-bottom:1px solid #2a0c10;text-align:left}#bwcP th{font:700 11px system-ui;letter-spacing:.14em;text-transform:uppercase;color:${RHI}}
#bwcP .odds td.n{text-align:right;font-variant-numeric:tabular-nums}
#bwcP .note{font-size:12px;color:#c8b0a8;border:1px dashed #4a1418;padding:8px 10px;border-radius:2px}
#bwcBar{position:fixed;right:14px;bottom:150px;z-index:21;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none;font:12px system-ui;color:${PAPER}}
#bwcBar .hd{display:flex;align-items:center;gap:8px;padding:4px 10px 4px 8px;background:linear-gradient(90deg,transparent,#0a0506e0 30%);border-right:3px solid ${RED};pointer-events:auto;cursor:pointer}
#bwcBar .hd b{font:400 17px ${BRUSH};letter-spacing:.05em;text-transform:uppercase;text-shadow:2px 2px 0 #a30f16}#bwcBar .hd em{font-style:normal;font-size:11px;color:${GOLD}}
#bwcBar .sl{display:flex;gap:5px;pointer-events:auto}#bwcBar .s{position:relative;width:46px;height:46px;cursor:pointer}#bwcBar .s svg{display:block}
#bwcBar .s .cd{position:absolute;inset:2px;background:conic-gradient(#000c var(--a,0deg),transparent 0);border-radius:7px}#bwcBar .s .t{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:800 15px system-ui;text-shadow:0 0 3px #000}
#bwcBar .s .kb{position:absolute;left:-2px;bottom:-4px;font:800 10px system-ui;background:#000c;border:1px solid ${LINE};padding:0 3px;border-radius:2px}#bwcBar .s.lock{opacity:.35}#bwcBar .s.u svg{filter:drop-shadow(0 0 4px #ff3b2f)}
#bwcBar .st{width:226px;height:5px;background:#1a0809;border:1px solid ${LINE}}#bwcBar .st i{display:block;height:100%;background:linear-gradient(90deg,#d9b04a,#fff2b0)}
#bwcBar .tip{position:absolute;right:0;bottom:118px;width:260px;padding:8px;background:#0a0506f0;border:1px solid ${LINE};border-left:3px solid ${RED};display:none;pointer-events:none}
body.touchUi #bwcBar{bottom:210px}body.touchUi #bwcBar .s{width:40px;height:40px}
.srF.burn{color:#ffa040;font-size:15px}
#bwcRev{position:fixed;inset:0;z-index:80;pointer-events:auto;cursor:pointer;overflow:hidden;background:#000}#bwcRev canvas{position:absolute;inset:0;width:100%;height:100%}
#bwcRev .nm{position:absolute;left:0;right:0;top:56%;text-align:center;font:400 86px/1 ${BRUSH};letter-spacing:.05em;text-transform:uppercase;color:#fff;opacity:0;transform:scale(2.4)}
#bwcRev .nm.on{animation:bwcSlam .45s cubic-bezier(.2,1.6,.4,1) forwards}#bwcRev .tr{position:absolute;left:0;right:0;top:calc(56% + 100px);text-align:center;font:800 18px system-ui;letter-spacing:.5em;text-transform:uppercase;opacity:0;transition:opacity .4s}
#bwcRev .tr.on{opacity:1}#bwcRev .kj{position:absolute;left:0;right:0;top:16%;text-align:center;font:400 180px/1 ${JP};opacity:0;transition:opacity .6s,transform 1.2s;transform:scale(.8)}#bwcRev .kj.on{opacity:.95;transform:scale(1)}
#bwcRev .sk{position:absolute;right:20px;bottom:16px;font:12px system-ui;color:#fff8;letter-spacing:.2em}
@keyframes bwcSlam{0%{opacity:0;transform:scale(2.4)}60%{opacity:1;transform:scale(.94)}100%{opacity:1;transform:scale(1)}}
#bwcRev.shake{animation:bwcShake .5s}@keyframes bwcShake{0%,100%{transform:none}20%{transform:translate(-14px,8px)}40%{transform:translate(12px,-10px)}60%{transform:translate(-8px,6px)}80%{transform:translate(6px,-4px)}}
#bwcCard{position:fixed;left:50%;top:44%;transform:translate(-50%,-50%);z-index:81;pointer-events:none;text-align:center;padding:18px 34px;background:linear-gradient(160deg,#170809f4,#070304f4);border:1px solid ${LINE};border-top:4px solid var(--c);box-shadow:0 0 40px #000,0 0 30px var(--c);animation:bwcPop .35s ease-out}
#bwcCard b{display:block;font:400 34px ${BRUSH};text-transform:uppercase;letter-spacing:.05em;color:#fff;text-shadow:2px 2px 0 #a30f16}#bwcCard span{font:800 12px system-ui;letter-spacing:.3em;color:var(--c)}
@keyframes bwcPop{from{transform:translate(-50%,-50%) scale(.6);opacity:0}to{transform:translate(-50%,-50%) scale(1);opacity:1}}
`; document.head.appendChild(s); }
const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KIND = { arc: 'Melee arc', dash: 'Dash', proj: 'Projectile', beam: 'Beam', nova: 'Area burst', strike: 'Called strike', field: 'Lasting field', shield: 'Barrier', buff: 'Empowerment', blink: 'Flash step', chain: 'Chain', leap: 'Leap', seq: 'Ultimate sequence' };
export class ClanUI {
  constructor(host, eng, ctl) { this.h = host; this.e = eng; this.c = ctl; this.tab = 'current'; this.sel = null; this.root = null; this.bar = null; this.rev = null; this.barKey = ''; addCss(); }
  get b() { return this.e.b; }
  // ---------- the panel ----------
  open(tab) { this.tab = tab || this.tab || 'current'; if (!this.root) { this.root = el('<div id="bwcP"><div class="box"><header><h2>Soul Clans<small>一族</small></h2><div class="tabs"></div></header><button class="x" title="Close">✕</button><div class="body"></div></div></div>');
      document.body.appendChild(this.root); this.root.querySelector('.x').onclick = () => this.close(); this.root.addEventListener('click', (ev) => { if (ev.target === this.root) this.close(); });
      const inp = this.h.app.input; if (inp) { this._en = inp.enabled; inp.enabled = false; inp.releaseLock && inp.releaseLock(); } }
    this.paint(); return this.root; }
  close() { if (!this.root) return; this.root.remove(); this.root = null; const inp = this.h.app.input; if (inp) inp.enabled = true; }
  get isOpen() { return !!this.root; }
  paint() { if (!this.root) return; const tabs = [['current', 'Current Clan'], ['collection', 'Collection'], ['info', 'Clan Info'], ['roll', 'Roll · ' + (this.b.cs | 0)]];
    const tb = this.root.querySelector('.tabs'); tb.innerHTML = ''; for (const [k, n] of tabs) { const bt = el(`<button data-tab="${k}" class="${this.tab === k ? 'on' : ''}">${n}</button>`); bt.onclick = () => { this.tab = k; this.paint(); }; tb.appendChild(bt); }
    const body = this.root.querySelector('.body'); body.innerHTML = ''; body.scrollTop = 0;
    body.appendChild(this.tab === 'collection' ? this.pCollection() : this.tab === 'info' ? this.pInfo(this.sel || this.b.clan || 'kurosaki') : this.tab === 'roll' ? this.pRoll() : this.pCurrent()); }
  abRow(a, c, i, tierC) { const lk = a.locked ? ' lock' : ''; const ic = iconSvg(a.ic || 'burst', c.col, c.col2, tierC, 42);
    const k = i === undefined ? '' : `<span class="k">${KEYL[i] || ''}${a.cd ? ' · ' + a.cd + 's' : ''}${a.ra ? ' · ' + a.ra + ' RA' : ''}</span>`;
    const tag = i === undefined ? 'Passive' : i === 4 ? 'Ultimate' : i === 5 ? 'Progression' : i === 6 ? 'Transformation' : KIND[a.k] || '';
    return `<div class="ab${lk}">${ic}<div><b>${esc(a.n)}</b> <i>${tag}${a.locked ? ' · 🔒 ' + a.locked : ''}</i><br><span class="sub">${esc(a.d || '')}</span></div>${k}</div>`; }
  pCurrent() { const id = this.b.clan, c = BY[id]; if (!c) return el(`<div class="col" style="align-items:center;justify-content:center;height:100%"><div class="cName">No Soul Clan yet</div><p class="sub">Roll your Bleach-world clan. Every clan's exact chance is shown before you roll.</p><button class="big" id="bwcGoRoll">Go to Roll</button></div>`);
    const tc = TCOL[c.rar], L = levelInfo(this.b, id), pk = perks(this.b, id), kit = this.e.kit();
    const lv = LEVELS.map((n, i) => `<span class="${i < L.lv ? 'on' : ''}" title="${XP_AT[i]} XP">${n}</span>`).join('');
    const titles = cxOf(this.b).titles; const nx = UNLOCKS[L.lv];
    const d = el(`<div class="row"><div class="col" style="width:330px;align-items:center">${crestSvg(c, tc, 210)}<span class="tier" style="color:${tc}">${c.rar} · ${pctTxt(id)}</span><div class="sub" style="text-align:center">${esc(c.theme)}</div>
      <div style="width:100%"><div class="sub" style="display:flex;justify-content:space-between"><span>Mastery: <b style="color:#fff">${L.name}</b></span><span>${L.xp}${L.to !== null ? ' / ' + L.to : ''} XP</span></div><div class="bar"><i style="width:${Math.round(L.k * 100)}%"></i></div><div class="lv" style="margin-top:6px">${lv}</div></div>
      <div class="note" style="width:100%">${nx ? '<b>Next (' + LEVELS[L.lv] + '):</b> ' + esc(nx.txt.replace('<clan>', shortName(id))) : '<b>Transcendent.</b> Every mastery reward is yours.'}<br>Clan damage bonus: +${Math.round(pk.dmg * 100)}% · cooldowns −${Math.round(pk.cdr * 100)}%${titles.length ? '<br>Titles: ' + titles.map(esc).join(' · ') : ''}</div></div>
      <div class="col" style="flex:1"><div class="cName">${esc(c.name)}</div><div class="lore">${esc(c.lore)}</div>
      <div class="col">${c.pas.map((p, i) => this.abRow({ n: p.n + (i === 1 && pk.pas2 ? ' ★' : ''), d: p.d + (i === 1 && pk.pas2 ? ' (strengthened ×1.5)' : '') }, c, undefined, tc)).join('')}${kit.map((a, i) => this.abRow(a, c, i, tc)).join('')}</div>
      <div class="note">Your Bleach clan works only in the Bleach world; your ninja clan stays in the ninja world. Techniques: Shift+1–4, ultimate T, progression B${FORMS[id] ? ', transformation N' : ''}. XP: Hollow kills, bosses, training on dummies (daily cap), clan quests and secrets.</div></div></div>`);
    return d; }
  pCollection() { const x = cxOf(this.b); const d = el(`<div class="col"><div class="sub">All 20 Soul Clans and their exact roll chance. Rolled clans are lit; the one you hold is outlined.</div><div class="grid"></div></div>`); const g = d.querySelector('.grid');
    for (const c of CLANS) { const tc = TCOL[c.rar], seen = !!x.seen[c.id]; const card = el(`<div class="cc r-${c.rar}${this.b.clan === c.id ? ' mine' : ''}${seen ? '' : ' unseen'}" data-id="${c.id}">${crestSvg(c, tc, 56)}<div><div style="font:700 15px system-ui;color:#fff">${esc(c.name)}</div><span class="tier" style="color:${tc}">${c.rar}</span></div><div class="p" style="color:${tc}">${pctTxt(c.id)}<small>1 in ${oneIn(c.id)}</small></div></div>`);
      card.onclick = () => { this.sel = c.id; this.tab = 'info'; this.paint(); }; g.appendChild(card); }
    return d; }
  pInfo(id) { const c = BY[id] || CLANS[0], tc = TCOL[c.rar]; const pk = { vars: [], prog: true };
    const acts = c.act.map((a, i) => this.abRow(a, c, i, tc)).join('') + this.abRow(c.ult, c, 4, tc) + this.abRow({ ...c.prog, locked: 'Advanced (mastery 4)' }, c, 5, tc) + (FORMS[id] ? this.abRow({ n: FORMS[id].n, d: 'Clan transformation for ' + FORMS[id].t + ' s.', locked: 'Transcendent (mastery 7)', cd: FORMS[id].cd }, c, 6, tc) : '');
    const q = QUEST_HOOKS[id]; const sel = CLANS.map((k) => `<option value="${k.id}"${k.id === c.id ? ' selected' : ''}>${esc(k.name)} · ${pctTxt(k.id)}</option>`).join('');
    const d = el(`<div class="row"><div class="col" style="width:300px;align-items:center"><select id="bwcSel" style="width:100%;background:#0a0506;color:#fff;border:1px solid ${LINE};padding:6px">${sel}</select>${crestSvg(c, tc, 200)}<span class="tier" style="color:${tc}">${c.rar}</span>
      <div style="font:800 34px system-ui;color:${tc}">${pctTxt(id)}</div><div class="sub">exactly ${c.w} in ${ROLL_TOTAL} · about 1 in ${oneIn(id)}</div><div class="note" style="width:100%"><b>${esc(c.theme)}</b><br>Mastery title: ${esc(c.title)}${q ? '<br><b>Clan questline (coming):</b> ' + q.stages.length + ' stages → ' + esc(q.reward) : ''}</div></div>
      <div class="col" style="flex:1"><div class="cName">${esc(c.name)}</div><div class="sub">${esc(c.desc)}</div><div class="lore">${esc(c.lore)}</div>${c.pas.map((p) => this.abRow(p, c, undefined, tc)).join('')}${acts}</div></div>`);
    d.querySelector('#bwcSel').onchange = (ev) => { this.sel = ev.target.value; this.paint(); }; return d; }
  pRoll() { const b = this.b, c = BY[b.clan]; const rows = TIERS.map((t) => { const cs = CLANS.filter((k) => k.rar === t); const sum = cs.reduce((a, k) => a + k.w, 0) / 10;
      return `<tr><th colspan="2" style="color:${TCOL[t]}">${t} · ${Number.isInteger(sum) ? sum : sum.toFixed(1)}%</th></tr>` + cs.map((k) => `<tr><td>${esc(k.name)}</td><td class="n" style="color:${TCOL[t]}">${pctTxt(k.id)}</td></tr>`).join(''); }).join('');
    const d = el(`<div class="row"><div class="col" style="flex:1;align-items:center;justify-content:center;gap:16px"><div class="sub">Current clan</div><div class="cName" style="color:${c ? TCOL[c.rar] : '#fff'}">${c ? esc(c.name) : 'None'}</div>${c ? crestSvg(c, TCOL[c.rar], 140) : ''}
      <button class="big" id="bwcRoll" ${(b.cs | 0) > 0 ? '' : 'disabled'}>Roll · 1 Clan Spin</button><div class="sub">Bleach Clan Spins: <b style="color:#fff" id="bwcSpins">${b.cs | 0}</b> · +1 every Soul Reaper rank-up</div>
      <div class="note" style="max-width:460px">Rolling replaces your current Bleach clan. The result is saved the moment it lands. These are the exact odds: no pity, no luck boost, no hidden weighting. Mastery XP you earned in a clan stays with that clan if you roll it again.</div></div>
      <div class="col" style="width:330px"><table class="odds"><tbody>${rows}<tr><th>Total</th><th class="n">100%</th></tr></tbody></table></div></div>`);
    d.querySelector('#bwcRoll').onclick = () => this.c.roll(); return d; }
  // ---------- the clan technique bar (HUD) ----------
  barUpdate() { const id = this.b.clan, c = BY[id]; const on = !!c && this.h.app.profile.bleach && this.h.app.profile.bleach.race === 'soulreaper' && !this.e.sr.inRealm;
    if (!on) { if (this.bar) this.bar.style.display = 'none'; return; }
    const kit = this.e.kit(); const key = id + ':' + kit.map((a) => a.n + (a.locked ? 'L' : '')).join('|');
    if (!this.bar) { this.bar = el('<div id="bwcBar"><div class="hd"><b></b><em></em></div><div class="sl"></div><div class="st"><i></i></div></div>'); document.body.appendChild(this.bar); this.bar.querySelector('.hd').onclick = () => this.open('current'); }
    this.bar.style.display = '';
    if (key !== this.barKey) { this.barKey = key; const tc = TCOL[c.rar]; this.bar.querySelector('.hd b').textContent = shortName(id); this.bar.querySelector('.hd b').style.color = tc; const sl = this.bar.querySelector('.sl'); sl.innerHTML = '';
      kit.forEach((a, i) => { const s = el(`<div class="s${a.locked ? ' lock' : ''}${i === 4 ? ' u' : ''}" title="${esc(a.n)}: ${esc(a.d || '')}">${iconSvg(a.ic || 'burst', c.col, c.col2, i === 4 ? '#ff3b2f' : tc, 46)}<div class="cd"></div><div class="t"></div><span class="kb">${KEYL[i]}</span></div>`);
        s.onpointerdown = (ev) => { ev.preventDefault(); ev.stopPropagation(); this.c.cast(i); }; sl.appendChild(s); }); }
    const L = levelInfo(this.b, id); this.bar.querySelector('.hd em').textContent = L.name + ' · ' + Math.round(L.k * 100) + '%';
    const sl = this.bar.querySelectorAll('.s'); kit.forEach((a, i) => { const s = sl[i]; if (!s) return; const left = this.e.cdLeft(i), tot = Math.max(1, this.e.cdTot ? this.e.cdTot[i] || a.cd : a.cd);
      s.querySelector('.cd').style.setProperty('--a', Math.round(Math.min(1, left / tot) * 360) + 'deg'); s.querySelector('.t').textContent = left > 0 ? (left >= 10 ? Math.ceil(left) : left.toFixed(1)) : ''; });
    this.bar.querySelector('.st i').style.width = Math.round(this.e.st / this.e.stMax * 100) + '%'; }
  hideBar() { if (this.bar) this.bar.style.display = 'none'; }
  // ---------- reveals ----------
  card(id, t = 1600) { const c = BY[id]; const d = el(`<div id="bwcCard" style="--c:${TCOL[c.rar]}"><span>${c.rar} · ${pctTxt(id)}</span><b>${esc(c.name)}</b></div>`); document.body.appendChild(d); sting(c.rar === 'Epic' ? 'legendary' : 'x'); setTimeout(() => d.remove(), t); return d; }
  // mythical (distinct per clan) or legendary (smaller): a full-screen canvas sequence, ~4.6 s / ~3 s; tap to skip. hold: freeze at t seconds (shots)
  reveal(id, o = {}) { const c = BY[id]; if (!c) return Promise.resolve(); const myth = c.rar === 'Mythical', kind = myth ? id : 'legendary'; const dur = myth ? 4.8 : 3.0;
    if (this.rev) this.rev.remove(); const tc = TCOL[c.rar];
    const r = el(`<div id="bwcRev" data-kind="${kind}"><canvas></canvas><div class="kj" style="color:${hex(c.col)};text-shadow:0 0 30px ${hex(c.col)}">${c.kj}</div><div class="nm" style="text-shadow:4px 4px 0 ${myth ? '#a30f16' : '#7a4a06'},0 0 30px ${tc}">${esc(c.name)}</div><div class="tr" style="color:${tc}">${c.rar} · ${pctTxt(id)}</div><div class="sk">TAP TO SKIP</div></div>`);
    if (!myth) { r.style.background = 'rgba(0,0,0,.72)'; r.querySelector('.nm').style.fontSize = '64px'; r.querySelector('.kj').style.fontSize = '120px'; }
    document.body.appendChild(r); this.rev = r; const cv = r.querySelector('canvas'), g = cv.getContext('2d'); const W = cv.width = innerWidth, H = cv.height = innerHeight; if (!o.silent) sting(kind);
    const st = { t: 0, slam: false, parts: [], seed: 1 }; const rnd = () => (st.seed = (st.seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 140; i++) st.parts.push({ x: rnd() * W, y: rnd() * H, v: 0.3 + rnd(), a: rnd() * 6.283, s: 1 + rnd() * 3 });
    return new Promise((res) => { let last = performance.now(), done = false; const end = () => { if (done) return; done = true; r.remove(); if (this.rev === r) this.rev = null; res(); };
      if (!o.hold) r.onclick = end;
      const frame = (now) => { if (done) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; st.t = o.hold ? o.hold : st.t + dt; drawReveal(g, W, H, kind, st.t, dur, c, st, rnd);
        const slamAt = myth ? 2.3 : 1.2; if (st.t >= slamAt && !st.slam) { st.slam = true; r.querySelector('.nm').classList.add('on'); r.querySelector('.tr').classList.add('on'); r.classList.add('shake'); if (o.hold) r.querySelector('.nm').style.animationDuration = '0.01s'; }
        if (st.t >= (myth ? 1.0 : 0.5)) r.querySelector('.kj').classList.add('on');
        if (!o.hold && st.t >= dur) return end(); requestAnimationFrame(frame); };
      requestAnimationFrame(frame); r._end = end; }); }
}
// ---------- the reveal painter (2D canvas) ----------
function drawReveal(g, W, H, kind, t, dur, c, st, rnd) {
  const cx = W / 2, cy = H * 0.42, R = Math.hypot(W, H) / 2, col = hex(c.col);
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  g.save(); g.globalCompositeOperation = 'source-over';
  if (kind === 'kurosaki') {
    g.fillStyle = '#050002'; g.fillRect(0, 0, W, H); const sky = g.createRadialGradient(cx, cy, 0, cx, cy, R); sky.addColorStop(0, `rgba(120,6,10,${0.25 + 0.5 * ease(t / 2)})`); sky.addColorStop(1, '#000'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // the black moon rising, crimson rim
    const mr = 160 + 40 * ease(t / 2.2); g.globalCompositeOperation = 'lighter'; const rim = g.createRadialGradient(cx, cy, mr * 0.8, cx, cy, mr * 1.6); rim.addColorStop(0, 'rgba(255,40,30,.9)'); rim.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = rim; g.beginPath(); g.arc(cx, cy, mr * 1.6, 0, 6.283); g.fill();
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, mr, 0, 6.283); g.fill();
    // three crescent slashes cut across (staggered)
    for (let i = 0; i < 3; i++) { const k = ease((t - 0.5 - i * 0.35) / 0.35); if (k <= 0) continue; const a0 = -0.9 + i * 0.55; g.save(); g.translate(cx, cy); g.rotate(a0); g.globalCompositeOperation = 'lighter';
      const len = R * 1.4 * k; const grd = g.createLinearGradient(-len / 2, 0, len / 2, 0); grd.addColorStop(0, 'rgba(255,40,30,0)'); grd.addColorStop(0.5, 'rgba(255,60,40,.95)'); grd.addColorStop(1, 'rgba(255,40,30,0)'); g.strokeStyle = grd; g.lineWidth = 26 * (1 - Math.max(0, t - 1.6 - i * 0.3) * 0.5);
      g.beginPath(); g.ellipse(0, 40 - i * 30, len / 2, 90, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4; g.stroke(); g.restore(); }
    // black-red flame wisps rising
    g.globalCompositeOperation = 'lighter'; for (const p of st.parts) { p.y -= p.v * 4; if (p.y < -10) p.y = H + 10; const a = 0.25 + 0.5 * Math.sin(t * 3 + p.a); g.fillStyle = `rgba(255,${30 + (p.s * 20) | 0},20,${a * 0.6})`; g.fillRect(p.x + Math.sin(t * 2 + p.a) * 20, p.y, p.s, p.s * 6); }
    if (t > 2.3) { const k = (t - 2.3) / 1.2; for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,${60 + i * 60},${40 + i * 40},${Math.max(0, 0.8 - k + i * 0.1)})`; g.lineWidth = 8 - i * 2; g.beginPath(); g.arc(cx, cy, 40 + k * R * (0.8 + i * 0.25), 0, 6.283); g.stroke(); } }
    if (t > 2.25 && t < 2.45) { g.fillStyle = `rgba(255,220,210,${1 - (t - 2.25) / 0.2})`; g.fillRect(0, 0, W, H); }
  } else if (kind === 'ishida') {
    g.fillStyle = '#01040a'; g.fillRect(0, 0, W, H); const sky = g.createRadialGradient(cx, cy, 0, cx, cy, R); sky.addColorStop(0, `rgba(60,140,255,${0.15 + 0.35 * ease(t / 2)})`); sky.addColorStop(1, '#000'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    // a rain of blue spirit arrows falling at an angle
    for (const p of st.parts) { const sp = 900 * p.v; const y = ((p.y + t * sp) % (H + 200)) - 100, x = p.x - (t * sp * 0.25) % W; const xx = ((x % W) + W) % W; if (t < 0.15 + p.a / 12) continue;
      g.strokeStyle = `rgba(160,220,255,${0.35 + p.s * 0.15})`; g.lineWidth = p.s * 0.8; g.beginPath(); g.moveTo(xx, y); g.lineTo(xx - 18, y - 70); g.stroke(); g.fillStyle = 'rgba(230,248,255,.9)'; g.fillRect(xx - 1.5, y - 2, 3, 6); }
    // the five-point spirit star draws itself
    const k = ease((t - 0.8) / 1.3); if (k > 0) { const r1 = 210, pts = []; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; pts.push([cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]); }
      g.strokeStyle = 'rgba(170,225,255,.95)'; g.lineWidth = 5; g.shadowColor = '#7ac8ff'; g.shadowBlur = 24; g.beginPath(); const order = [0, 2, 4, 1, 3, 0]; const segs = 5 * k;
      for (let i = 0; i < Math.ceil(segs); i++) { const a = pts[order[i]], b = pts[order[i + 1]], f = Math.min(1, segs - i); if (i === 0) g.moveTo(a[0], a[1]); g.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); } g.stroke();
      g.beginPath(); g.arc(cx, cy, r1 + 18, -Math.PI / 2, -Math.PI / 2 + 6.283 * k); g.stroke(); g.shadowBlur = 0; }
    // a single bright arrow falls through the centre at the slam
    if (t > 1.9 && t < 2.4) { const y = (t - 1.9) / 0.4 * (cy + 60); g.strokeStyle = '#fff'; g.lineWidth = 6; g.shadowColor = '#bfe8ff'; g.shadowBlur = 30; g.beginPath(); g.moveTo(cx, y - 260); g.lineTo(cx, y); g.stroke(); g.shadowBlur = 0; }
    if (t > 2.3) { const q = (t - 2.3) / 1.1; for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(150,215,255,${Math.max(0, 0.8 - q + i * 0.08)})`; g.lineWidth = 6 - i; g.beginPath(); g.arc(cx, cy, 30 + q * R * (0.6 + i * 0.22), 0, 6.283); g.stroke(); } }
    if (t > 2.25 && t < 2.42) { g.fillStyle = `rgba(220,240,255,${1 - (t - 2.25) / 0.17})`; g.fillRect(0, 0, W, H); }
  } else if (kind === 'royalsoul') {
    g.fillStyle = '#080502'; g.fillRect(0, 0, W, H); const sky = g.createRadialGradient(cx, cy, 0, cx, cy, R); sky.addColorStop(0, `rgba(255,214,110,${0.2 + 0.45 * ease(t / 2.2)})`); sky.addColorStop(0.6, 'rgba(90,50,10,.35)'); sky.addColorStop(1, '#000'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    // god rays turning slowly
    const n = 18, k = ease(t / 1.6); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t * 0.15, w = 0.06; g.fillStyle = `rgba(255,220,130,${0.12 * k})`; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - w) * R * 1.2, cy + Math.sin(a - w) * R * 1.2); g.lineTo(cx + Math.cos(a + w) * R * 1.2, cy + Math.sin(a + w) * R * 1.2); g.closePath(); g.fill(); }
    // the throne silhouette rises from below
    const ty = H * 0.95 - ease((t - 0.4) / 1.6) * H * 0.42; g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(30,18,4,.92)'; g.strokeStyle = 'rgba(255,220,130,.9)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx - 110, ty + 260); g.lineTo(cx - 110, ty + 60); g.lineTo(cx - 80, ty - 120); g.lineTo(cx - 40, ty - 40); g.lineTo(cx, ty - 170); g.lineTo(cx + 40, ty - 40); g.lineTo(cx + 80, ty - 120); g.lineTo(cx + 110, ty + 60); g.lineTo(cx + 110, ty + 260); g.closePath(); g.fill(); g.stroke();
    g.globalCompositeOperation = 'lighter';
    // the halo
    const hk = ease((t - 1.3) / 0.9); if (hk > 0) { g.strokeStyle = `rgba(255,240,190,${hk})`; g.lineWidth = 10; g.shadowColor = '#ffd870'; g.shadowBlur = 40; g.beginPath(); g.ellipse(cx, cy - 150, 150 * hk, 36 * hk, 0, 0, 6.283); g.stroke(); g.shadowBlur = 0; }
    // drifting gold motes
    for (const p of st.parts) { const y = (p.y - t * 40 * p.v + H) % H; g.fillStyle = `rgba(255,230,150,${0.3 + 0.4 * Math.sin(t * 2 + p.a)})`; g.beginPath(); g.arc(p.x, y, p.s * 0.9, 0, 6.283); g.fill(); }
    if (t > 2.3) { const q = (t - 2.3) / 1.4; for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,${220 - i * 20},${150 - i * 30},${Math.max(0, 0.75 - q + i * 0.08)})`; g.lineWidth = 7 - i * 2; g.beginPath(); g.arc(cx, cy, 30 + q * R * (0.7 + i * 0.25), 0, 6.283); g.stroke(); } }
    if (t > 2.25 && t < 2.5) { g.fillStyle = `rgba(255,248,220,${1 - (t - 2.25) / 0.25})`; g.fillRect(0, 0, W, H); }
  } else { // legendary (smaller): a gold-orange rarity pillar + one shockwave, over the dimmed game
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; const k = ease(t / 0.9); const pw = 160 * k * (t > 1.2 ? Math.max(0.3, 1 - (t - 1.2)) : 1);
    const gr = g.createLinearGradient(cx - pw, 0, cx + pw, 0); gr.addColorStop(0, 'rgba(255,176,46,0)'); gr.addColorStop(0.5, `rgba(255,${190 + 40 * Math.sin(t * 8)},90,.85)`); gr.addColorStop(1, 'rgba(255,176,46,0)'); g.fillStyle = gr; g.fillRect(cx - pw, 0, pw * 2, H);
    g.strokeStyle = col; g.lineWidth = 4; g.shadowColor = col; g.shadowBlur = 20; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t; const r0 = 120 + 30 * Math.sin(t * 3 + i); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * (r0 + 40 * k), cy + Math.sin(a) * (r0 + 40 * k)); g.stroke(); } g.shadowBlur = 0;
    if (t > 1.2) { const q = (t - 1.2) / 1.2; g.strokeStyle = `rgba(255,200,90,${Math.max(0, 0.9 - q)})`; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, 40 + q * R * 0.7, 0, 6.283); g.stroke(); }
  }
  g.restore();
}

// v1.120.2 CHARACTER CREATION v6 (Trae, Nov 11 10:17–10:19 AM: "make a new and updated character creation menu ... make the ui better and just go all out").
// Lazy chunk site/cc.js, opened through creator() in src/ui/screens.js, which hands it everything it uses (deps), so three.js and the game data are
// never bundled twice. The old creator stays in screens.js as the fallback when this chunk can't load.
// Layout: a big lit 3D stage (drag/touch to rotate, wheel/pinch to zoom, Full/Head focus, idle pose) + a panel with the name, category tabs
// (Clan · Body · Face · Hair · Outfit · Gear), swatches and live 3D thumbnails, Randomize, Undo, and the Create button. Phone: stage on top,
// the panel is a bottom sheet with the tabs and the Create button in thumb reach. Every option and save field of v5 is kept (saves unchanged).
// Anti roll-farm (Trae 10:25 AM): a new character in an EMPTY slot has no Back/Esc/close until it is created; the clan result is written to the
// pending record the moment it is drawn (a refresh mid-spin lands on the same clan, same spins left).
let D = null;
const NAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} '_.-]*$/u;
export function nameError(raw) {
  const n = String(raw || '').trim();
  if (!n) return 'Enter a name';
  if (n.length < 2) return 'At least 2 letters';
  if (n.length > 16) return '16 characters max';
  if (!NAME_RE.test(n)) return 'Letters, numbers, spaces, \' - _ . only';
  if (/\s{2,}/.test(n)) return 'One space between words';
  return '';
}
const STYLE = `
#creator.cc2{position:fixed;inset:0;display:flex;background:radial-gradient(120% 90% at 30% 25%,#2a1d12 0%,#120d0b 45%,#07060a 100%);color:#f3e9d6;z-index:20;opacity:0;transition:opacity .35s ease;font-family:inherit;overflow:hidden}
#creator.cc2.in{opacity:1}
#creator.cc2:before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(135deg,rgba(212,169,84,.035) 0 2px,transparent 2px 22px);mask:radial-gradient(90% 80% at 30% 40%,#000 30%,transparent 80%)}
.cc2 .ccStage{position:relative;flex:1 1 auto;min-width:0;min-height:0}
.cc2 .ccStage canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;outline:none}
.cc2 .ccStage canvas:active{cursor:grabbing}
.cc2 .ccTitle{position:absolute;left:28px;top:22px;pointer-events:none}
.cc2 .ccTitle small{display:block;font-size:12px;letter-spacing:.38em;color:#d4a954;text-transform:uppercase}
.cc2 .ccTitle b{display:block;font-size:30px;font-weight:900;letter-spacing:.06em;color:#fff3dc;text-shadow:0 2px 18px rgba(0,0,0,.6)}
.cc2 .ccWho{position:absolute;left:28px;bottom:26px;pointer-events:none;max-width:60%}
.cc2 .ccWho b{font-size:22px;font-weight:800;color:#fff;display:block;text-shadow:0 2px 12px #000}
.cc2 .ccWho span{font-size:13px;color:#d4a954;letter-spacing:.08em}
.cc2 .ccCam{position:absolute;right:16px;bottom:22px;display:flex;flex-direction:column;gap:8px}
.cc2 .ccCam button,.cc2 .ccTool{min-width:44px;height:44px;border-radius:12px;border:1px solid rgba(212,169,84,.45);background:rgba(18,13,10,.72);color:#f3e2bf;font-weight:700;font-size:13px;padding:0 12px;backdrop-filter:blur(6px);cursor:pointer;transition:transform .12s,background .2s,border-color .2s}
.cc2 .ccCam button.on{background:linear-gradient(180deg,#d9b25e,#a87b2c);color:#1b1206;border-color:#f3d48a}
.cc2 .ccCam button:active,.cc2 .ccTool:active{transform:scale(.94)}
.cc2 .ccHint{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);font-size:12px;color:rgba(243,233,214,.55);pointer-events:none;transition:opacity .6s}
.cc2 .ccPanel{flex:0 0 440px;width:440px;min-width:0;max-width:100%;overflow:hidden;display:flex;flex-direction:column;min-height:0;background:linear-gradient(180deg,rgba(26,19,14,.94),rgba(12,9,8,.97));border-left:1px solid rgba(212,169,84,.35);box-shadow:-20px 0 60px rgba(0,0,0,.5);transform:translateX(30px);transition:transform .45s cubic-bezier(.2,.8,.2,1)}
.cc2.in .ccPanel{transform:none}
.cc2 .ccHead{padding:18px 20px 10px}
.cc2 .ccName{position:relative}
.cc2 .ccName label{font-size:11px;letter-spacing:.3em;color:#d4a954;text-transform:uppercase}
.cc2 .ccName input{display:block;width:100%;box-sizing:border-box;margin-top:6px;height:48px;border-radius:12px;border:1px solid rgba(212,169,84,.45);background:rgba(0,0,0,.35);color:#fff;font-size:18px;font-weight:700;padding:0 54px 0 14px;outline:none;transition:border-color .2s,box-shadow .2s}
.cc2 .ccName input:focus{border-color:#f0c96e;box-shadow:0 0 0 3px rgba(240,201,110,.18)}
.cc2 .ccName input.bad{border-color:#ff6a5a;box-shadow:0 0 0 3px rgba(255,106,90,.15)}
.cc2 .ccName .cnt{position:absolute;right:12px;top:36px;font-size:12px;color:rgba(243,233,214,.5)}
.cc2 .ccErr{min-height:16px;font-size:12px;color:#ff8a7a;margin-top:4px}
.cc2 .ccTabs{display:flex;gap:6px;padding:4px 16px 10px;overflow-x:auto;scrollbar-width:none;flex:0 0 auto}
.cc2 .ccTabs::-webkit-scrollbar{display:none}
.cc2 .ccTab{flex:1 0 auto;min-width:58px;height:52px;border-radius:12px;border:1px solid rgba(212,169,84,.25);background:rgba(255,255,255,.03);color:#cdbf9f;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;transition:all .2s}
.cc2 .ccTab i{font-style:normal;font-size:18px;line-height:1}
.cc2 .ccTab.on{background:linear-gradient(180deg,rgba(217,178,94,.28),rgba(168,123,44,.18));border-color:#e2bb68;color:#fff3dc;box-shadow:inset 0 -2px 0 #e2bb68}
.cc2 .ccTab .dot{width:6px;height:6px;border-radius:50%;background:#ff6a5a;position:absolute;margin:-30px 0 0 34px}
.cc2 .ccBody{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:4px 20px 16px;position:relative}
.cc2 .ccPane{animation:ccIn .28s ease both}
@keyframes ccIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.cc2 .ccSec{margin:12px 0 16px}
.cc2 .ccSec h4{margin:0 0 8px;font-size:11px;letter-spacing:.28em;color:#d4a954;text-transform:uppercase;font-weight:700;display:flex;justify-content:space-between}
.cc2 .ccSec h4 em{font-style:normal;letter-spacing:.04em;color:#f3e9d6;text-transform:none;font-size:12px}
.cc2 .ccSw{display:flex;flex-wrap:wrap;gap:10px}
.cc2 .ccSw button{width:40px;height:40px;border-radius:50%;border:2px solid rgba(255,255,255,.18);cursor:pointer;box-shadow:inset 0 -6px 10px rgba(0,0,0,.25);transition:transform .15s,border-color .15s}
.cc2 .ccSw button.on{border-color:#f3d48a;transform:scale(1.12);box-shadow:0 0 0 3px rgba(243,212,138,.25),inset 0 -6px 10px rgba(0,0,0,.25)}
.cc2 .ccOpts{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
.cc2 .ccOpt{min-height:44px;border-radius:12px;border:1px solid rgba(212,169,84,.25);background:rgba(255,255,255,.035);color:#e9dcc0;font-size:13px;font-weight:600;padding:8px 6px;cursor:pointer;transition:all .18s;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-align:center}
.cc2 .ccOpt:active{transform:scale(.96)}
.cc2 .ccOpt.on{border-color:#e2bb68;background:linear-gradient(180deg,rgba(217,178,94,.25),rgba(168,123,44,.12));color:#fff3dc;box-shadow:0 0 0 1px #e2bb68 inset}
.cc2 .ccOpt img,.cc2 .ccOpt .ph{width:76px;height:76px;border-radius:10px;background:radial-gradient(circle at 50% 35%,#3a2c1e,#16100c);display:block}
.cc2 .ccOpts.thumbs{grid-template-columns:repeat(auto-fill,minmax(92px,1fr))}
.cc2 .ccFoot{flex:0 0 auto;padding:12px 16px calc(12px + env(safe-area-inset-bottom));border-top:1px solid rgba(212,169,84,.22);display:flex;gap:8px;align-items:center;background:rgba(8,6,5,.6)}
.cc2 .ccTool{flex:0 0 auto}
.cc2 .ccTool:disabled{opacity:.4}
.cc2 #creatorDone{flex:1 1 auto;height:54px;border-radius:14px;border:1px solid #f3d48a;background:linear-gradient(180deg,#e9c16a,#b8852f 60%,#946421);color:#1d1306;font-size:16px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;box-shadow:0 8px 24px rgba(212,169,84,.25),inset 0 1px 0 rgba(255,255,255,.4);transition:transform .12s,filter .2s}
.cc2 #creatorDone:active{transform:scale(.97)}
.cc2 #creatorDone.wait{filter:grayscale(.6) brightness(.8)}
.cc2 #creatorBack{flex:0 0 auto}
.cc2 .ccLock{font-size:11px;color:rgba(243,233,214,.6);padding:0 20px 6px;position:static}
.cc2 .ccBody,.cc2 .ccPane,.cc2 .ccSec{min-width:0}
.cc2 .reelWin{max-width:100%;overflow:hidden}
.cc2 .reelItem{font-size:.78rem;line-height:1.05;overflow:hidden;text-align:center;padding:0 4px;word-break:break-word;box-sizing:border-box}
.cc2 .rollBox{max-width:100%;box-sizing:border-box;overflow:hidden;background:rgba(0,0,0,.25);border:1px solid rgba(212,169,84,.25);border-radius:14px;padding:10px}
.cc2 .ccVill{font-size:12px;color:rgba(243,233,214,.65);margin-top:8px}
.cc2 .shake{animation:ccShake .45s}
@keyframes ccShake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
@media (max-width:899px),(max-aspect-ratio:1/1){
  #creator.cc2{flex-direction:column}
  .cc2 .ccStage{flex:0 0 38%;flex:0 0 38svh}
  .cc2 .ccTitle{left:16px;top:calc(12px + env(safe-area-inset-top))}
  .cc2 .ccTitle b{font-size:20px}.cc2 .ccTitle small{font-size:10px}
  .cc2 .ccWho{left:16px;bottom:12px}.cc2 .ccWho b{font-size:17px}
  .cc2 .ccCam{right:10px;bottom:10px;flex-direction:row}
  .cc2 .ccHint{display:none}
  .cc2 .ccPanel{flex:1 1 auto;width:auto;border-left:0;border-top:1px solid rgba(212,169,84,.4);border-radius:20px 20px 0 0;margin-top:-16px;transform:translateY(40px);box-shadow:0 -16px 40px rgba(0,0,0,.55)}
  .cc2 .ccHead{padding:12px 14px 2px}
  .cc2 .ccName{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.cc2 .ccName label{flex:0 0 auto}.cc2 .ccName input{flex:1 1 200px;width:auto;margin-top:0;height:42px;font-size:16px}
  .cc2 .ccName .cnt{top:13px}.cc2 .ccErr{flex:1 0 100%;min-height:0;margin:0}
  .cc2 .ccTabs{order:3;padding:8px 10px 6px;border-top:1px solid rgba(212,169,84,.18)}
  .cc2 .ccTab{min-width:54px;height:50px}
  .cc2 .ccBody{order:2;padding:0 14px 10px}
  .cc2 .ccFoot{order:4;padding:8px 10px calc(10px + env(safe-area-inset-bottom))}
  .cc2 .ccOpts{grid-template-columns:repeat(3,1fr)}
  .cc2 .ccOpts.thumbs{grid-template-columns:repeat(4,1fr)}
  .cc2 .ccOpt img,.cc2 .ccOpt .ph{width:100%;height:auto;aspect-ratio:1}
  .cc2 .ccSw button{width:38px;height:38px}
  .cc2 .ccLock{padding:0 14px 4px}
}
`;
function css() { if (document.getElementById('ccStyle')) return; const s = document.createElement('style'); s.id = 'ccStyle'; s.textContent = STYLE; document.head.append(s); }

export function init(deps) { D = deps; }
export function creator2(deps, { initial, mode = 'new', onDone, onBack, emptySlot = true, starterFree = true }) {
  D = deps; css(); const { THREE, h, $, clear, CLANS, VILLAGES, HAIRSTYLES, HAIR_COLORS, EYE_COLORS, OUTFIT_COLORS, HEADBANDS, LOOK, SKIN_TONES, buildCharacter, sfx, rollWidget, clanCard } = D;
  const prev = $('#creator'); if (prev) prev.remove();
  const st = initial ? JSON.parse(JSON.stringify(initial)) : { name: '', clan: null, village: 'leaf',
    appearance: { style: 'blocky', body: 'male', hairstyle: 'messy', hair: HAIR_COLORS[0], eyes: EYE_COLORS[5], outfit: OUTFIT_COLORS[5], headband: 'neck' } };
  const freeSpins = starterFree ? D.FREE_REROLLS : 0;
  const pend = mode === 'new' ? D.getPending() : null;
  if (pend) { if (pend.slot != null && pend.slot !== D.currentSlot()) { try { D.setSlot(pend.slot); } catch (e) {} } if (pend.clan) st.clan = pend.clan; if (pend.appearance) st.appearance = pend.appearance; if (pend.village) st.village = pend.village; if (pend.name) st.name = pend.name; if (pend.empty != null) emptySlot = pend.empty; }
  const locked = () => mode === 'new' && (emptySlot || !!st.clan); // empty slot: locked from the first second; replacing a slot: locked once a clan is rolled
  let roller = null;
  const savePend = (extra) => { if (mode !== 'new') return; if (!emptySlot && !st.clan && !extra) return;
    D.setPending({ slot: D.currentSlot(), clan: st.clan, spins: roller ? roller.state.spins : (pend ? pend.spins : freeSpins), appearance: st.appearance, village: st.village, name: st.name, empty: emptySlot, ...(extra || {}) }); };
  if (mode === 'new') {
    roller = rollWidget({ spins: pend && pend.spins != null ? pend.spins : freeSpins,
      onTake: (id, rs) => { st.clan = id; savePend({ clan: id, spins: rs.spins }); paintLock(); }, // written before the reel even starts spinning
      onResult: (id) => { st.clan = id; savePend(); paintLock(); rebuild(); paintWho(); paintDots(); } });
    if (pend && pend.clan) { roller.state.first = false; roller.state.result = pend.clan; roller.paint(); const rr = roller.el.querySelector('.rollResult'); if (rr && CLANS[pend.clan]) clear(rr).append(clanCard(pend.clan)); }
  }
  const a = () => st.appearance;
  // ---------- history (undo) ----------
  const hist = []; const snap = () => JSON.stringify({ ap: st.appearance, v: st.village });
  const push = () => { const s = snap(); if (hist[hist.length - 1] !== s) hist.push(s); if (hist.length > 60) hist.shift(); paintUndo(); };
  const undo = () => { const s = hist.pop(); if (!s) return; const o = JSON.parse(s); st.appearance = o.ap; st.village = o.v; sfx.ui(); savePend(); rebuild(); renderPane(); paintUndo(); thumbsDirty(); };
  const set = (k, v) => { if (a()[k] === v) return; push(); a()[k] = v; sfx.ui(); savePend(); rebuild(); renderPane(); if (k !== 'hairstyle' && k !== 'headband' && k !== 'mask' && k !== 'face') thumbsDirty(); };
  const pick = (l) => l[(Math.random() * l.length) | 0];
  const randomize = () => { push(); const ap = a(); ap.body = pick(['male', 'female']); ap.hairstyle = pick(HAIRSTYLES).id; ap.hair = pick(HAIR_COLORS); ap.eyes = pick(EYE_COLORS); ap.outfit = pick(OUTFIT_COLORS);
    ap.headband = pick(HEADBANDS).id; ap.skin = pick(SKIN_TONES); ap.build = pick(LOOK.build).id; ap.height = pick(LOOK.height).id; ap.face = pick(LOOK.face).id;
    ap.mask = Math.random() < 0.75 ? 'none' : pick(LOOK.mask).id; ap.armor = Math.random() < 0.6 ? 'none' : pick(LOOK.armor).id; ap.cloak = Math.random() < 0.65 ? 'none' : pick(LOOK.cloak).id; ap.acc = Math.random() < 0.6 ? 'none' : pick(LOOK.acc).id;
    sfx.ui(); savePend(); rebuild(true); renderPane(); thumbsDirty(); };
  // ---------- DOM ----------
  const canvas = h('canvas', { id: 'preview', tabindex: '0', 'aria-label': 'Character preview — drag to rotate, scroll or pinch to zoom' });
  const camBtns = h('div', { class: 'ccCam' });
  const who = h('div', { class: 'ccWho', id: 'ccWho' });
  const hint = h('div', { class: 'ccHint' }, 'Drag to rotate · scroll to zoom');
  const stage = h('div', { class: 'ccStage' }, canvas, h('div', { class: 'ccTitle' }, h('small', {}, mode === 'new' ? 'Shinobi Legacy' : 'Your shinobi'), h('b', {}, mode === 'new' ? 'CREATE YOUR SHINOBI' : 'CHANGE YOUR LOOK')), who, hint, camBtns);
  const nameIn = h('input', { type: 'text', id: 'cName', maxlength: 16, value: st.name || '', placeholder: 'Your shinobi name', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-describedby': 'ccErr',
    oninput: e => { st.name = e.target.value; cnt.textContent = `${st.name.length}/16`; if (nameIn.classList.contains('bad')) paintName(); savePend(); paintWho(); paintDots(); },
    onblur: () => { if (st.name) paintName(); }, onkeydown: e => { e.stopPropagation(); if (e.key === 'Enter') nameIn.blur(); } });
  const cnt = h('span', { class: 'cnt' }, `${(st.name || '').length}/16`); const err = h('div', { class: 'ccErr', id: 'ccErr', role: 'alert' });
  const paintName = () => { const e = nameError(st.name); err.textContent = e; nameIn.classList.toggle('bad', !!e); return !e; };
  const head = h('div', { class: 'ccHead' }, mode === 'new' ? h('div', { class: 'ccName' }, h('label', { for: 'cName' }, 'Name'), nameIn, cnt, err) : null);
  const TABS = [...(mode === 'new' ? [['clan', 'Clan', '⛩']] : []), ['body', 'Body', '🧍'], ['face', 'Face', '👁'], ['hair', 'Hair', '💇'], ['outfit', 'Outfit', '🥋'], ['gear', 'Gear', '🎒']];
  let tab = mode === 'new' && !st.clan ? 'clan' : 'body';
  const tabs = h('div', { class: 'ccTabs', role: 'tablist', 'aria-label': 'Categories' }, TABS.map(([k, l, i]) => h('button', { class: 'ccTab', role: 'tab', 'data-cctab': k, id: 'ccTab_' + k, onclick: () => { if (tab === k) return; sfx.ui(); go(k); } }, h('i', {}, i), l)));
  const body = h('div', { class: 'ccBody', id: 'ccBody' });
  const undoB = h('button', { class: 'ccTool', id: 'ccUndo', title: 'Undo', 'aria-label': 'Undo', onclick: undo }, '↶');
  const randB = h('button', { class: 'ccTool', id: 'ccRandom', title: 'Randomize look', 'aria-label': 'Randomize look', onclick: randomize }, '🎲');
  const backB = h('button', { class: 'ccTool', id: 'creatorBack', onclick: () => { if (locked()) return; sfx.ui(); cleanup(); onBack(); } }, 'Back');
  const doneB = h('button', { id: 'creatorDone', onclick: () => finish() }, mode === 'new' ? 'Begin your legacy' : 'Save look');
  const lockNote = h('div', { class: 'ccLock', id: 'ccLockNote' });
  const foot = h('div', { class: 'ccFoot' }, backB, randB, undoB, doneB);
  const panel = h('div', { class: 'ccPanel' }, head, lockNote, tabs, body, foot);
  const el = h('section', { id: 'creator', class: 'screen show cc2', 'aria-label': 'Character creation' }, stage, panel);
  $('#ui').append(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  function paintLock() { const L = locked(); backB.style.display = L ? 'none' : ''; lockNote.textContent = L ? '🔒 Finish this shinobi to play. No backing out of a new slot.' : ''; lockNote.style.display = L ? '' : 'none'; }
  function paintUndo() { undoB.disabled = !hist.length; }
  function paintWho() { const c = st.clan && CLANS[st.clan]; const nm = (st.name || '').trim(); clear(who).append(h('b', {}, nm ? (c ? `${nm} ${String(c.name).replace(/\s*clan$/i, '')}` : nm) : (mode === 'new' ? 'Unnamed shinobi' : '')),
    h('span', {}, [c ? c.name : (mode === 'new' ? 'Clan not rolled' : ''), VILLAGES[st.village] ? VILLAGES[st.village].full || VILLAGES[st.village].name : ''].filter(Boolean).join(' · '))); }
  function paintDots() { if (mode !== 'new') return; const t = $('#ccTab_clan', el); if (!t) return; let d = t.querySelector('.dot'); if (!st.clan && !d) t.append(h('span', { class: 'dot' })); else if (st.clan && d) d.remove(); }
  if (mode === 'new' && emptySlot && !pend) savePend({ clan: null }); // the slot is claimed the moment creation starts
  // ---------- builders ----------
  const sec = (title, val, ...kids) => h('div', { class: 'ccSec' }, h('h4', {}, title, val ? h('em', {}, val) : null), ...kids);
  const swatch = (k, list, def, lab) => h('div', { class: 'ccSw', role: 'radiogroup', 'aria-label': lab }, list.map(c => h('button', { class: (a()[k] ?? def) === c ? 'on' : '', style: { background: c }, 'aria-label': lab + ' ' + c, role: 'radio', 'aria-checked': String((a()[k] ?? def) === c), 'data-cc': k, onclick: () => set(k, c) })));
  const opts = (k, list, def, lab, thumbKey) => h('div', { class: 'ccOpts' + (thumbKey ? ' thumbs' : ''), role: 'radiogroup', 'aria-label': lab }, list.map(o => { const on = (a()[k] ?? def) === o.id;
    return h('button', { class: 'ccOpt' + (on ? ' on' : ''), role: 'radio', 'aria-checked': String(on), 'data-cc': k, 'data-ccv': String(o.id), onclick: () => set(k, o.id) }, thumbKey ? thumbEl(thumbKey, o.id) : null, o.name); }));
  const nameOf = (list, v) => { const o = list.find(x => x.id === v); return o ? o.name : ''; };
  const PANES = {
    clan: () => [sec('Bloodline', st.clan && CLANS[st.clan] ? CLANS[st.clan].name : 'Roll to discover', roller.el),
      sec('Starting village', VILLAGES[st.village] && VILLAGES[st.village].name, h('div', { class: 'ccOpts' }, Object.values(VILLAGES).map(v => h('button', { class: 'ccOpt' + (st.village === v.id ? ' on' : ''), 'data-cc': 'village', 'data-ccv': v.id, onclick: () => { if (st.village === v.id) return; push(); st.village = v.id; sfx.ui(); savePend(); rebuild(); renderPane(); paintWho(); } }, v.name))),
        h('div', { class: 'ccVill' }, `You begin in the ${VILLAGES[st.village].full}. Its colors, architecture and your spawn point follow your choice.`))],
    body: () => [sec('Model', nameOf(LOOK.style, a().style || 'classic'), opts('style', LOOK.style, 'classic', 'Model')),
      sec('Body', a().body === 'female' ? 'Female' : 'Male', opts('body', [{ id: 'male', name: 'Male' }, { id: 'female', name: 'Female' }], 'male', 'Body')),
      sec('Body type', nameOf(LOOK.build, a().build ?? 'athletic'), opts('build', LOOK.build, 'athletic', 'Body type')),
      sec('Height', nameOf(LOOK.height, a().height ?? 1), opts('height', LOOK.height, 1, 'Height')),
      sec('Skin tone', '', swatch('skin', SKIN_TONES, SKIN_TONES[0], 'Skin tone'))],
    face: () => [sec('Face', nameOf(LOOK.face, a().face ?? 'oval'), opts('face', LOOK.face, 'oval', 'Face', 'face')),
      sec('Eye color', '', swatch('eyes', EYE_COLORS, EYE_COLORS[0], 'Eye color')),
      sec('Mask', nameOf(LOOK.mask, a().mask ?? 'none'), opts('mask', LOOK.mask, 'none', 'Mask', 'mask'))],
    hair: () => [sec('Hairstyle', nameOf(HAIRSTYLES, a().hairstyle), opts('hairstyle', HAIRSTYLES, 'messy', 'Hairstyle', 'hairstyle')),
      sec('Hair color', '', swatch('hair', HAIR_COLORS, HAIR_COLORS[0], 'Hair color'))],
    outfit: () => [sec('Outfit color', '', swatch('outfit', OUTFIT_COLORS, OUTFIT_COLORS[0], 'Outfit color')),
      sec('Armour', nameOf(LOOK.armor, a().armor ?? 'none'), opts('armor', LOOK.armor, 'none', 'Armour')),
      sec('Cloak', nameOf(LOOK.cloak, a().cloak ?? 'none'), opts('cloak', LOOK.cloak, 'none', 'Cloak'))],
    gear: () => [sec('Headband', nameOf(HEADBANDS, a().headband), opts('headband', HEADBANDS, 'neck', 'Headband', 'headband')),
      sec('Accessory', nameOf(LOOK.acc, a().acc ?? 'none'), opts('acc', LOOK.acc, 'none', 'Accessory')),
      sec('Clan crest', '', opts('crest', LOOK.crest, false, 'Clan crest'))],
  };
  function renderPane() { const sc = body.scrollTop; const keepRoll = roller && roller.el.parentNode; clear(body); body.append(h('div', { class: 'ccPane', 'data-ccpane': tab }, ...PANES[tab]())); body.scrollTop = sc; if (keepRoll) {} paintThumbs(); }
  function go(k) { tab = k; tabs.querySelectorAll('.ccTab').forEach(b => { const on = b.dataset.cctab === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    body.scrollTop = 0; renderPane(); focus(k === 'hair' || k === 'face' || k === 'gear' && false ? 'head' : view === 'head' && (k === 'body' || k === 'outfit' || k === 'clan') ? 'full' : view, true); }
  // ---------- 3D stage ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x0c0907, 9, 22);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x2a2030, 1.15));
  const key = new THREE.DirectionalLight(0xffe2b8, 2.6); key.position.set(2.4, 4.2, 3.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -2; key.shadow.camera.right = 2; key.shadow.camera.top = 3; key.shadow.camera.bottom = -1; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fb4ff, 1.6); rim.position.set(-3, 2.6, -2.5); scene.add(rim);
  const fill = new THREE.PointLight(0xffb36b, 0.9, 6); fill.position.set(-1.6, 1.2, 1.8); scene.add(fill);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.1, 48), new THREE.MeshStandardMaterial({ color: 0x2b2018, roughness: 0.7, metalness: 0.1 })); dais.position.y = 0.05; dais.receiveShadow = true; scene.add(dais);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.018, 6, 72), new THREE.MeshBasicMaterial({ color: 0xd4a954 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.105; scene.add(ring);
  const glow = new THREE.Mesh(new THREE.RingGeometry(1.12, 1.6, 64), new THREE.MeshBasicMaterial({ color: 0xd4a954, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.011; scene.add(glow);
  let baseS = 1, model = null, rotY = 0.45, vel = 0, dragging = false, lx = 0, alive = true, t0 = performance.now(), idleT = 0, pop = 1;
  let view = 'full'; const VIEWS = { full: { d: 5.6, y: 1.0, ly: 0.95 }, head: { d: 1.7, y: 1.85, ly: 1.8 } }; let camD = VIEWS.full.d, camY = VIEWS.full.y, lookY = VIEWS.full.ly, tD = camD, tY = camY, tL = lookY;
  let fit = { H: 2, hy: 1.8, hs: 0.6 };
  function measure() { const b = new THREE.Box3().setFromObject(model.root); const hb = model.parts && model.parts.head ? new THREE.Box3().setFromObject(model.parts.head) : null; const hc = new THREE.Vector3(), hz = new THREE.Vector3();
    if (hb) { hb.getCenter(hc); hb.getSize(hz); } fit = { H: Math.max(1, b.max.y), hy: hb ? hc.y : b.max.y - 0.3, hs: hb ? Math.max(hz.x, hz.y, hz.z) : 0.6 }; }
  // frame the whole body between the title (top) and the name plate (bottom): S = visible height, mt/mb = the overlays' share of the stage
  function fullView() { const t = Math.tan(cam.fov * Math.PI / 360), asp = Math.max(0.4, cam.aspect || 1), small = canvas.clientHeight < 520; const mt = small ? 0.2 : 0.12, mb = small ? 0.05 : 0.07;
    const H = fit.H + 0.12; let S = H / (1 - mt - mb); S = Math.max(S, 1.5 / asp); const d = S / (2 * t); const ly = S / 2 - mb * S - 0.02; return { d, y: ly + 0.18, ly }; }
  function headView() { const t = Math.tan(cam.fov * Math.PI / 360), asp = Math.max(0.4, cam.aspect || 1); const need = Math.max(0.7, fit.hs * 1.5); const d = Math.max(need / t, need / (t * asp)) * 0.62; return { d, y: fit.hy + 0.12, ly: fit.hy + 0.02 }; }
  function headY() { if (!model || !model.parts || !model.parts.head) return 1.8; const v = new THREE.Vector3(); model.root.updateMatrixWorld(true); model.parts.head.getWorldPosition(v); return v.y + 0.1; }
  function focus(v, smooth) { view = v; const V = v === 'head' ? headView() : fullView(); tD = V.d; tY = V.y; tL = V.ly; if (!smooth) { camD = tD; camY = tY; lookY = tL; } camBtns.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.view === v)); }
  camBtns.append(h('button', { 'data-view': 'full', id: 'ccViewFull', 'aria-label': 'Full body', onclick: () => { sfx.ui(); focus('full', true); } }, 'Full'), h('button', { 'data-view': 'head', id: 'ccViewHead', 'aria-label': 'Head close-up', onclick: () => { sfx.ui(); focus('head', true); } }, 'Head'));
  function rebuild(fx) { if (model) { scene.remove(model.root); if (model.dispose) try { model.dispose(); } catch (e) {} }
    model = buildCharacter({ ...st.appearance, village: st.village, clanCol: st.clan && CLANS[st.clan] ? CLANS[st.clan].color : null }, { outline: true }); model.root.position.y = 0.1; model.root.rotation.y = rotY;
    model.root.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(model.root); baseS = model.root.scale.x; pop = fx ? 0.85 : 0.97; measure();
    const col = mode === 'new' && st.clan && CLANS[st.clan] ? CLANS[st.clan].color : '#d4a954'; ring.material.color.set(col); glow.material.color.set(col); if (view === 'head' || view === 'full') focus(view, true); }
  // drag rotate with inertia, wheel + pinch zoom
  const pts = new Map(); let pinch0 = 0, d0 = 0;
  canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, e.clientX + ',' + e.clientY); dragging = true; lx = e.clientX; vel = 0; hint.style.opacity = 0; try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
    if (pts.size === 2) { const [p1, p2] = [...pts.values()].map(s => s.split(',').map(Number)); pinch0 = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]); d0 = tD; } });
  canvas.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e.clientX + ',' + e.clientY);
    if (pts.size === 2 && pinch0) { const [p1, p2] = [...pts.values()].map(s => s.split(',').map(Number)); const d = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]); zoomTo(d0 * pinch0 / Math.max(20, d)); return; }
    if (dragging) { const dx = e.clientX - lx; rotY += dx * 0.012; vel = dx * 0.012; lx = e.clientX; } });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch0 = 0; if (!pts.size) dragging = false; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomTo(tD * (1 + Math.sign(e.deltaY) * 0.12)); }, { passive: false });
  canvas.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') rotY -= 0.2; else if (e.key === 'ArrowRight') rotY += 0.2; else if (e.key === '+' || e.key === '=') zoomTo(tD * 0.88); else if (e.key === '-') zoomTo(tD * 1.12); });
  function zoomTo(d) { const F = fullView(), Hh = headView(); d = Math.max(Hh.d * 0.85, Math.min(F.d * 1.35, d)); tD = d; const kk = Math.max(0, Math.min(1, (d - Hh.d) / Math.max(0.01, F.d - Hh.d))); tY = Hh.y + (F.y - Hh.y) * kk; tL = Hh.ly + (F.ly - Hh.ly) * kk;
    view = kk < 0.15 ? 'head' : kk > 0.9 ? 'full' : 'custom'; camBtns.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.view === view)); }
  // live 3D thumbnails (hairstyle / face / mask / headband) rendered off-screen with the same renderer, the player's own colors
  const TH = { hairstyle: HAIRSTYLES.map(o => o.id), face: LOOK.face.map(o => o.id), mask: LOOK.mask.map(o => o.id), headband: HEADBANDS.map(o => o.id) };
  const thumbs = {}; let thumbKey = '', thumbQ = [], rt = null; const tcam = new THREE.PerspectiveCamera(24, 1, 0.05, 20);
  function thumbEl(kind, v) { const u = thumbs[kind + ':' + v]; return u ? h('img', { src: u, alt: '', draggable: 'false', 'data-thumb': kind + ':' + v }) : h('span', { class: 'ph', 'data-thumb': kind + ':' + v }); }
  function thumbsDirty() { thumbKey = ''; }
  function queueThumbs() { const k = JSON.stringify(st.appearance); if (k === thumbKey) return; thumbKey = k; thumbQ = []; for (const kind of Object.keys(TH)) for (const v of TH[kind]) thumbQ.push([kind, v]); }
  function renderThumb(kind, v) { const S = 128; if (!rt) rt = new THREE.WebGLRenderTarget(S, S, { samples: 2 });
    const m = buildCharacter({ ...st.appearance, [kind]: v, village: st.village }, { outline: true }); const ts = new THREE.Scene(); ts.add(new THREE.HemisphereLight(0xfff1dc, 0x2a2030, 1.4)); const kl = new THREE.DirectionalLight(0xffe2b8, 2.4); kl.position.set(1.5, 2.5, 3); ts.add(kl);
    m.root.rotation.y = kind === 'headband' || kind === 'hairstyle' ? 0.55 : 0.25; ts.add(m.root); m.root.updateMatrixWorld(true); const hp = new THREE.Vector3(); if (m.parts && m.parts.head) m.parts.head.getWorldPosition(hp); else hp.set(0, 1.75, 0);
    const hb = m.parts && m.parts.head ? new THREE.Box3().setFromObject(m.parts.head) : null; const hz = new THREE.Vector3(1, 1, 1).multiplyScalar(0.6); if (hb) { hb.getCenter(hp); hb.getSize(hz); } const hs = Math.max(0.62, hz.x, hz.y) * 1.25; const td = hs / Math.tan(12 * Math.PI / 180) / 2 + hz.z / 2;
    tcam.position.set(0, hp.y + hs * 0.14, td); tcam.lookAt(0, hp.y + hs * 0.06, 0);
    const old = renderer.getRenderTarget(); const oc = renderer.getClearColor(new THREE.Color()), oa = renderer.getClearAlpha(); renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(ts, tcam);
    const px = new Uint8Array(S * S * 4); renderer.readRenderTargetPixels(rt, 0, 0, S, S, px); renderer.setRenderTarget(old); renderer.setClearColor(oc, oa);
    const c2 = document.createElement('canvas'); c2.width = S; c2.height = S; const g = c2.getContext('2d'); const id = g.createImageData(S, S); for (let y = 0; y < S; y++) id.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4); g.putImageData(id, 0, 0);
    if (m.dispose) try { m.dispose(); } catch (e) {} return c2.toDataURL('image/png'); }
  function paintThumbs() { body.querySelectorAll('[data-thumb]').forEach(n => { const u = thumbs[n.dataset.thumb]; if (!u) return; if (n.tagName === 'IMG') { if (n.src !== u) n.src = u; } else n.replaceWith(h('img', { src: u, alt: '', draggable: 'false', 'data-thumb': n.dataset.thumb })); }); }
  // ---------- loop ----------
  function loop() {
    if (!alive) return; requestAnimationFrame(loop);
    const w = canvas.clientWidth, hh = canvas.clientHeight; const pr = renderer.getPixelRatio(); if (w && hh && (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(hh * pr))) { renderer.setSize(w, hh, false); cam.aspect = w / Math.max(1, hh); cam.updateProjectionMatrix(); if (view !== 'custom') focus(view, false); }
    const dt = 1 / 60; if (!dragging) { rotY += vel; vel *= 0.92; if (Math.abs(vel) < 0.0005) { vel = 0; idleT += dt; if (idleT > 4) rotY += 0.0025; } else idleT = 0; } else idleT = 0;
    camD += (tD - camD) * 0.14; camY += (tY - camY) * 0.14; lookY += (tL - lookY) * 0.14; cam.position.set(0, camY, camD); cam.lookAt(0, lookY, 0);
    if (model) { pop += (1 - pop) * 0.18; model.root.scale.setScalar(pop * baseS); model.root.rotation.y = rotY; model.animate(dt, { speed: 0, state: 'idle', t: (performance.now() - t0) / 1000, grounded: true }); }
    glow.material.opacity = 0.1 + 0.05 * Math.sin(performance.now() / 600);
    if (thumbQ.length) { const t1 = performance.now(); while (thumbQ.length && performance.now() - t1 < 10) { const [k, v] = thumbQ.shift(); try { thumbs[k + ':' + v] = renderThumb(k, v); } catch (e) { thumbs[k + ':' + v] = ''; } } if (!thumbQ.length || thumbQ.length % 4 === 0) paintThumbs(); }
    else if (!dragging) queueThumbs();
    renderer.render(scene, cam);
  }
  // ---------- finish ----------
  function finish() {
    if (mode === 'new') { if (!paintName()) { sfx.error(); nameIn.classList.remove('shake'); void nameIn.offsetWidth; nameIn.classList.add('shake'); nameIn.focus(); return; }
      if (!st.clan || (roller && roller.state.rolling)) { sfx.error(); if (tab !== 'clan') go('clan'); requestAnimationFrame(() => { const b = $('#rollBtn'); if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); b.scrollIntoView({ block: 'center' }); } }); return; }
      st.spins = roller.state.spins; }
    const name = String(st.name || '').trim().replace(/\s+/g, ' ').slice(0, 16);
    if (mode === 'new' && D.load() && !emptySlot && !confirm('Starting a new shinobi replaces your current save in this slot. Continue?')) return;
    sfx.levelup(); st.name = name; if (mode === 'new') D.setPending(null); doneB.classList.add('wait'); el.classList.remove('in'); setTimeout(() => { cleanup(); onDone(st); }, 220);
  }
  // Esc / browser back can't close a locked creator (the game's own Esc handlers never reach it)
  const onKey = e => { if (e.key === 'Escape' && el.isConnected) { e.stopImmediatePropagation(); e.preventDefault(); if (!locked() && mode !== 'new') { cleanup(); onBack(); } } };
  addEventListener('keydown', onKey, true);
  function cleanup() { alive = false; removeEventListener('keydown', onKey, true); try { if (rt) rt.dispose(); renderer.dispose(); } catch (e) {} el.remove(); }
  rebuild(); go(tab); focus(tab === 'hair' || tab === 'face' ? 'head' : 'full'); paintLock(); paintUndo(); paintWho(); paintDots(); loop();
  setTimeout(() => { hint.style.opacity = 0; }, 6000);
  return { el, state: st, roller, go, focus, undo, randomize };
}

// v1.120.5 DOJUTSU panel (lazy chunk site/eyes.js, loaded by eyesView in ui/progressUi.js; it moved out of the first download).
// Trae, Nov 11: "give each eyes a represent clan and an evolution" + "you have to get a specific clan for the eyes and the quest".
// Every eye shows its home clan; your clan's eye steps form one quest line (✓ done · ▸ open now · 🔒 later). Deps come in one object,
// so this chunk shares the main bundle's modules (one save, one bus) instead of bundling its own copies.
const CSS = '.pgQl{margin-bottom:.6rem}.pgQs{padding:.45rem .6rem;margin:.3rem 0;border-radius:10px;background:rgba(18,18,22,.85);border-left:3px solid rgba(255,255,255,.12);opacity:.6}.pgQs.on{opacity:1;border-left-color:var(--cc)}.pgQs.ok{opacity:.85;border-left-color:#6ad06a}.pgQs .jmTop b{color:var(--cc)}.pgClan{color:#e8c66a}.pgOut{color:#ff8a6a} .pgEyes{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:.55rem} .pgEye{display:flex;gap:.6rem;padding:.6rem;border-radius:12px;background:rgba(18,18,22,.85);border:1px solid rgba(255,255,255,.07);opacity:.72}.pgEye.own{opacity:1;border-color:color-mix(in srgb,var(--cc) 55%,transparent);box-shadow:0 0 14px -8px var(--cc)} .pgEye .eyePrev{width:56px;height:56px;flex:0 0 56px;border-radius:50%;background:#0a0a0c;filter:drop-shadow(0 0 6px color-mix(in srgb,var(--cc) 50%,transparent))}.pgEye:not(.own) .eyePrev{filter:grayscale(.75) brightness(.7)} .pgEyeTx{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.pgEyeTx b{color:var(--cc)}.pgEyeTx .pill{align-self:flex-start}.pgNext{border-top:1px solid rgba(255,255,255,.07);margin-top:.3rem;padding-top:.3rem}'; // moved out of styles.css (first download)
export function eyesPanel(D, app, el, refresh) {
  if (!document.getElementById('pgEyeCss')) { const st = document.createElement('style'); st.id = 'pgEyeCss'; st.textContent = CSS; document.head.append(st); }
  const { h, S, PG, DOJUTSU, CLANS, JUTSU, bus, eyeCanvas, req, techRow } = D; const p = app.profile; const own = S.ownedEyes(p);
  const cname = CLANS[p.clan] ? CLANS[p.clan].name : 'No';
  const mine = (id) => (DOJUTSU[id].clans || []).includes(p.clan) || (id === 'customeye' && own.includes(id));
  const nm = (id) => id === 'customeye' && p.customEye ? p.customEye.name : DOJUTSU[id].name;
  const awaken = (e) => { const r = PG.evolve(p, e.id); bus.emit('toast', { text: r, kind: r.endsWith('unlocked') ? 'good' : 'warn' }); app.autosave(); app.game.player && app.game.player.refreshStats(false); refresh(); };
  el.append(h('p', { class: 'muted' }, 'Every dojutsu belongs to a clan: only that clan can awaken it and walk its evolution quest. Eyes grow with use: kills, evades, bosses and eye techniques give eye XP.'));
  // 1) your clan's quest line (the evolution tree)
  const steps = PG.EVOS.filter(e => mine(e.eye));
  const ql = h('div', { class: 'achSec pgQl', 'data-eyeql': p.clan || '' }, h('h3', {}, `🏯 ${cname} clan · eye quest line`));
  if (!steps.length) ql.append(h('div', { class: 'achRw' }, `The ${cname} clan has no dojutsu of its own. Eyes belong to: ` + [...new Set(Object.keys(DOJUTSU).filter(id => id !== 'customeye').map(PG.eyeClanName))].join(' · ') + '.'));
  const AW = { sharingan: [['uchiha', 2]], byakugan: [['hyuga', 2], ['otsutsuki', 3]], ketsuryugan: [['ketsuryu', 4]] }; // stage 1 from clan mastery (core/progress.js syncClanUnlocks)
  const ALSO = { ms: 'Or finish the Bond of Loss quest.', ems: 'Or finish the Borrowed Light quest.' }; const seen = new Set();
  for (const e of steps) {
    if (!seen.has(e.eye)) { seen.add(e.eye); const has = S.eyeStage(p, e.eye) >= 1;
      if (!PG.EVOS.some(x => x.eye === e.eye && x.st === 1)) { const a = (AW[e.eye] || []).find(x => x[0] === p.clan);
        ql.append(h('div', { class: 'pgQs' + (has ? ' ok' : ' on'), 'data-step': e.eye + '1', style: { '--cc': DOJUTSU[e.eye].color || '#888' } }, h('div', { class: 'jmTop' }, h('b', {}, `${has ? '✓' : '▸'} ${nm(e.eye)} awakens`), h('span', {}, has ? 'Unlocked' : 'Clan quest')),
          h('div', { class: 'achRw' }, a ? `Reach ${cname} clan mastery ${a[1]}.` : e.eye === 'sixeyes' ? 'Awaken your clan (clan awakening trial).' : e.eye === 'customeye' ? 'Made by the owner.' : 'Earned through your clan.'))); } }
    const s = PG.evoState(p, e); const R = e.req || {};
    const pre = R.own ? S.eyeStage(p, R.own[0]) >= R.own[1] : S.eyeStage(p, e.eye) >= e.st - 1;
    const open = !s.done && pre;
    ql.append(h('div', { class: 'pgQs' + (s.done ? ' ok' : open ? ' on' : ''), 'data-step': e.id, style: { '--cc': DOJUTSU[e.eye].color || '#888' } },
      h('div', { class: 'jmTop' }, h('b', {}, `${s.done ? '✓' : open ? '▸' : '🔒'} ${e.name}`), h('span', {}, s.done ? 'Unlocked' : e.ext ? 'Clan quest' : open ? (s.ready ? 'Ready' : 'In progress') : 'Later')),
      h('div', { class: 'achRw' }, e.fx + (ALSO[e.id] && !s.done ? ' ' + ALSO[e.id] : '')),
      open ? req(s.rows) : null,
      open && !e.ext ? h('button', { class: 'btn small' + (s.ready ? ' primary' : ''), 'data-evolve': e.id, disabled: s.ready ? null : 'disabled', onclick: () => awaken(e) }, s.ready ? 'Awaken' : 'Locked') : null));
  }
  el.append(ql);
  // 2) every eye, with its home clan
  const grid = h('div', { class: 'pgEyes' });
  for (const [id, d] of Object.entries(DOJUTSU)) {
    if (id === 'customeye' && !own.includes(id)) continue; const st = S.eyeStage(p, id); const has = st > 0; const ok = PG.eyeClanOk(p, id);
    const next = PG.EVOS.find(e => e.eye === id && !PG.evoState(p, e).done); const de = p.de && p.de[id];
    grid.append(h('div', { class: 'pgEye' + (has ? ' own' : ''), 'data-eye': id, style: { '--cc': (id === 'customeye' && p.customEye && p.customEye.color) || d.color || '#888' } }, eyeCanvas(id, Math.max(1, st || (d.maxStage || 1)), 64, id === 'customeye' ? p.customEye : null),
      h('div', { class: 'pgEyeTx' }, h('b', {}, nm(id)), h('span', { class: 'pill' }, has ? (d.stageNames ? d.stageNames[st - 1] : 'Awakened') : ok ? 'Locked' : `🔒 ${PG.eyeClanName(id)} clan only`),
        h('div', { class: 'achRw pgClan', 'data-clan': d.clans.join(' ') }, `Clan: ${PG.eyeClanName(id)}`),
        h('div', { class: 'd' }, d.desc || ''), has && de ? h('div', { class: 'achRw' }, `Eye XP ${Math.floor(de.xp)} · ${de.boss} bosses`) : null,
        has && !ok ? h('div', { class: 'achRw pgOut' }, 'Outside your clan: evolution locked.') : null,
        next && ok ? h('div', { class: 'achRw' }, `Next: ${next.name}${next.ext ? ' (' + next.ext + ')' : ''}`) : null,
        !next && has ? h('div', { class: 'achRw' }, 'Fully evolved.') : null)));
  }
  el.append(grid);
  const tech = ['genjutsu', 'amaterasu', 'enton', 'push', 'pull', 'tsukuyomi', 'palms64', 'tenseiorb', 'jouganrift', 'bloodstorm', 'azurepulse', 'gazeflare'];
  const tb = h('div', { class: 'achSec' }, h('h3', {}, 'Eye techniques')); for (const id of tech) if (JUTSU[id]) tb.append(techRow(p, id, `🔒 ${DOJUTSU[JUTSU[id].grant] ? DOJUTSU[JUTSU[id].grant].name : 'Evolution'}`)); el.append(tb);
}

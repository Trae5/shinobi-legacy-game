// v1.116 Keshav limited admin: applies ONLY what the server granted (/api/ka checks every permission, limit and cooldown).
import * as THREE from 'three';
import * as S from '../core/state.js';
import { bus } from '../core/events.js';
import { VILLAGES, ITEMS } from '../core/data.js';
import { createAdminOps } from './adminOps.js';
export const KA_AURAS = { ember: ['Ember Red', '#ff5a2a'], ocean: ['Ocean Blue', '#3fa4ff'], leaf: ['Leaf Green', '#4fd16a'], storm: ['Storm Violet', '#a46bff'], sakura: ['Sakura Pink', '#ff8fc8'] };
export const KA_FORMS = { surge: ['Chakra Surge', '#5ad0ff', '+10% speed and jutsu damage for 30s'], ironbody: ['Iron Body', '#c8ccd4', '+15% damage reduction for 30s'] };
export const KA_CHALLENGES = { rogues5: ['Rogue Rush', 'Defeat 5 rogues in 90 seconds'], dummy30: ['Dummy Blitz', 'Hit the training dummy as many times as you can in 30 seconds'], survive60: ['Last Shinobi Standing', 'Survive 60 seconds of rogue waves'] };
export const KA_TITLE = 'Trusted Assistant';
let ctl = null;
export function keshavWorld(app) {
  if (ctl) return ctl; const ops = createAdminOps(app); const G = () => app.game, P = () => app.profile, PL = () => app.game && app.game.player;
  let aura = null, auraSig = '', ch = null;
  function save() { if (app.autosave) app.autosave(); }
  function refresh() { const pl = PL(); if (pl) pl.refreshStats(false); bus.emit('stats'); }
  function auraColor() { const p = P(); if (!p) return null; const f = p.kbuff && p.kbuff.form; if (f && f.until > Date.now()) return KA_FORMS[f.id][1]; return p.kAura && KA_AURAS[p.kAura] ? KA_AURAS[p.kAura][1] : null; }
  function tick() {
    const p = P(), pl = PL(); if (!p || !pl || !pl.model) return; const n = Date.now(); let ch_ = false;
    if (p.kbuff) for (const [k, v] of Object.entries(p.kbuff)) if (v && v.until <= n) { delete p.kbuff[k]; ch_ = true; bus.emit('toast', { text: `🛡 ${k === 'form' ? 'Form' : k[0].toUpperCase() + k.slice(1) + ' buff'} ended`, kind: 'warn', quiet: true }); }
    if (p.kTest && p.kTest.until <= n) { const t = p.kTest; if (!t.had) p.unlocked = (p.unlocked || []).filter(j => j !== t.id); if (p.jutsuSlots[t.slot] === t.id) p.jutsuSlots[t.slot] = t.prev; delete p.kTest; ch_ = true; bus.emit('toast', { text: '🛡 Ability test ended', kind: 'warn' }); bus.emit('inventory'); }
    if (ch_) { refresh(); save(); }
    const col = auraColor(); const sig = col ? col + '|' + pl.model.root.uuid : '';
    if (sig !== auraSig) { auraSig = sig; if (aura && aura.parent) aura.parent.remove(aura); aura = null;
      if (col) { const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        aura = new THREE.Mesh(new THREE.SphereGeometry(0.75, 18, 12), m); aura.scale.set(1, 1.45, 1); aura.position.y = 1.0; pl.model.root.add(aura); } }
    if (aura) aura.material.opacity = 0.18 + Math.sin(n / 160) * 0.06;
    if (ch) chTick(n);
  }
  function chTick(n) {
    const g = G(); const left = Math.max(0, Math.ceil((ch.end - n) / 1000));
    if (ch.id === 'rogues5') { const alive = ch.foes.filter(e => !e.dead).length; ch.line = `Rogue Rush: ${5 - alive}/5 · ${left}s`; if (!alive) return endCh(true, `cleared in ${Math.round((n - ch.t0) / 1000)}s`); }
    if (ch.id === 'dummy30') { ch.line = `Dummy Blitz: ${ch.hits} hits · ${left}s`; }
    if (ch.id === 'survive60') { ch.line = `Survive: ${left}s`; if (PL().dead) return endCh(false, 'you went down'); if (n > ch.next) { for (let i = 0; i < 2; i++) ops.spawn('rogue', Math.max(1, P().level - 1)); ch.next = n + 15000; } }
    if (n >= ch.end) return endCh(ch.id !== 'rogues5', ch.id === 'dummy30' ? `${ch.hits} hits` : ch.id === 'survive60' ? 'survived 60s' : 'time ran out');
    window.__kaCh = ch.line;
  }
  function endCh(win, how) { const id = ch.id; ch = null; window.__kaCh = ''; bus.emit('toast', { text: `🛡 ${KA_CHALLENGES[id][0]}: ${win ? 'done' : 'failed'} (${how})`, kind: win ? 'good' : 'warn' }); }
  bus.on('dummyHit', () => { if (ch && ch.id === 'dummy30') ch.hits++; });
  setInterval(tick, 400);
  function apply(gr) {
    const p = P(), pl = PL(); if (!p || !pl) throw new Error('Start or continue a game first'); const n = Date.now(); let msg = '';
    switch (gr.op) {
      case 'level': p.level = gr.level; p.xp = 0; S.clampStats(p); refresh(); msg = `Level set to ${p.level}`; break;
      case 'xp': S.addXp(p, gr.xp, 'staff'); refresh(); msg = `+${gr.xp} XP`; break;
      case 'heal': pl.hp = pl.maxHp; pl.chakra = pl.maxChakra; pl.stamina = pl.maxStamina; pl.dead = false; msg = 'Health and chakra restored'; break;
      case 'speed': case 'damage': case 'defense': case 'regen': p.kbuff = p.kbuff || {}; p.kbuff[gr.op] = { pct: gr.pct, until: n + gr.secs * 1000 }; refresh(); msg = `+${gr.pct}% ${gr.op === 'regen' ? 'chakra regen' : gr.op} for ${gr.secs}s`; break;
      case 'form': p.kbuff = p.kbuff || {}; p.kbuff.form = { id: gr.id, until: n + gr.secs * 1000 }; refresh(); G().fx.smoke(pl.pos.clone().add(new THREE.Vector3(0, 1, 0)), 22); msg = `${KA_FORMS[gr.id][0]} for ${gr.secs}s`; break;
      case 'reset': ops.resetCharacter(); msg = 'Character reset to level 1'; break;
      case 'teleport': msg = VILLAGES[gr.id] ? ops.travel(gr.id) : ops.teleport(gr.id); break;
      case 'ability': { if (p.kTest) { const t = p.kTest; if (!t.had) p.unlocked = p.unlocked.filter(j => j !== t.id); if (p.jutsuSlots[t.slot] === t.id) p.jutsuSlots[t.slot] = t.prev; }
        const had = S.knownJutsu(p).includes(gr.id); const slot = p.jutsuSlots.length - 1; p.kTest = { id: gr.id, until: n + gr.secs * 1000, slot, prev: p.jutsuSlots[slot], had };
        if (!had) p.unlocked = [...(p.unlocked || []), gr.id]; p.jutsuSlots[slot] = gr.id; bus.emit('inventory'); msg = `Testing ${gr.id} on your last jutsu slot for ${Math.round(gr.secs / 60)} min`; break; }
      case 'dummy': msg = ops.spawn('dummy', 1); break;
      case 'npc': msg = ops.spawnNpc(gr.id); break;
      case 'challenge': { if (ch) throw new Error('A challenge is already running'); const c = { id: gr.id, t0: n, end: n + (gr.id === 'rogues5' ? 90 : gr.id === 'dummy30' ? 30 : 60) * 1000, hits: 0, foes: [], next: 0 };
        if (gr.id === 'rogues5') { for (let i = 0; i < 5; i++) ops.spawn('rogue', Math.max(1, p.level - 1)); c.foes = G().enemies.slice(-5); }
        if (gr.id === 'dummy30') ops.spawn('dummy', 1);
        ch = c; msg = `${KA_CHALLENGES[gr.id][0]} started: ${KA_CHALLENGES[gr.id][1]}`; break; }
      case 'cosmetic': if (gr.id === 'title') { p.titlesOwned = Array.isArray(p.titlesOwned) ? p.titlesOwned : []; if (!p.titlesOwned.includes(KA_TITLE)) p.titlesOwned.push(KA_TITLE); p.title = KA_TITLE; msg = `Title set: ${KA_TITLE}`; } else { p.kAura = gr.id === 'none' ? null : gr.id; msg = gr.id === 'none' ? 'Aura off' : `Aura: ${KA_AURAS[gr.id][0]}`; } break;
      case 'weapon': if (!ITEMS[gr.item]) throw new Error('That item was retired'); S.addItem(p, gr.item, gr.qty); msg = `Added ${gr.item} x${gr.qty}`; break;
      default: throw new Error('Unknown action');
    }
    save(); return msg;
  }
  ctl = { apply, ops, challenge: () => ch && ch.line, auraColor };
  return ctl;
}

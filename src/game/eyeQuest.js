// v1.117.x EYE AWAKENING quests (Trae, Nov 10 5:00 PM): the story path to the Mangekyo and then the Eternal Mangekyo.
// 1) "Bond of Loss" (gives MS): your rival sibling Kaito Hayame lives in your village; spar, then a real 2-phase duel. Non-graphic:
//    he falls, fades, says goodbye, and the Mangekyo awakens with an eye-flash. 2) "Borrowed Light" (gives EMS, needs MS): find the
//    dying rogue Renji the Hollow in the north-west ruins, defeat him, and a short glow-swap ritual awakens the Eternal Mangekyo.
// Only for the Sharingan line (Uchiha, or anyone who owns a Sharingan). Players who already have MS / EMS skip the matching quest.
// Save: p.eq = { bl: { s, n, done }, br: { s, n, done } } (additive). Heavy duel AI + cutscenes live in the lazy chunk (sux.js).
import { Vector3, Mesh, CylinderGeometry, RingGeometry, MeshBasicMaterial, DoubleSide } from 'three';
const THREE = { Vector3, Mesh, CylinderGeometry, RingGeometry, MeshBasicMaterial, DoubleSide }; // named imports keep three tree-shaken
import { NPC } from './npcs.js';
import { textSprite, basic } from './gfx.js';
import { bus } from '../core/events.js';
import { groundAt } from '../core/terrain.js';
import * as S from '../core/state.js';
import { eqGrant } from '../core/progress.js';
import { h } from '../ui/dom.js';
import { loadSux } from './susHost.js';
import { Enemy } from './enemies.js';
import { buildCharacter } from './character.js';
import { sfx } from './audio.js';
import { eyeCanvas } from '../ui/progressUi.js';
import { rel } from '../ow/spots.js';
export const EQ_KAITO = [9, 14], EQ_RENJI = rel('renji', -150, 150); // 1.2 open world: Renji waits in the Hollow Ruins, north-west Emberwood
export const EQ = {
  bl: { name: 'Bond of Loss', icon: '🩸', gives: 'Mangekyo Sharingan', xp: 4000, eye: 'mangekyo', steps: [
    { id: 'meet', name: 'Your rival', desc: 'Talk to your brother Kaito Hayame in the village. He has always been one step ahead of you.', need: 1 },
    { id: 'spar', name: 'Keep up with him', desc: 'Kaito wants proof you can keep up: defeat 8 enemies.', need: 8 },
    { id: 'promise', name: 'A promise', desc: 'Talk to Kaito again. He has something to ask you.', need: 1 },
    { id: 'duel', name: 'The last spar', desc: 'Talk to Kaito to begin the duel, and defeat him. He will not hold back.', need: 1 }] },
  br: { name: 'Borrowed Light', icon: '👁', gives: 'Eternal Mangekyo', xp: 8000, eye: 'eternal', needEye: 'mangekyo', steps: [
    { id: 'find', name: 'The dying rogue', desc: 'Kaito\u2019s last words named Renji the Hollow, a rogue whose eyes still burn. Find him in the Hollow Ruins, north-west Emberwood (follow the violet light).', need: 1 },
    { id: 'duel', name: 'Borrowed Light', desc: 'Defeat Renji the Hollow, then take on the light of his eyes.', need: 1 }] },
};
export const sharLine = (p) => !!p && p.clan === 'uchiha'; // v1.120.5 clan-locked eyes: the Mangekyo / Eternal quests are Uchiha only (was: any Sharingan owner)
export function eqOf(p, q) { const e = p.eq = p.eq || {}; const s = e[q] = e[q] || {}; if (s.s == null) s.s = 0; if (s.n == null) s.n = 0; return s; }
export function eqHas(p, q) { return S.eyeStage(p, EQ[q].eye) >= 1; } // already awakened (any path): the quest is skipped
export function eqActive(p, q) { if (!sharLine(p) || eqHas(p, q) || eqOf(p, q).done || eqOf(p, q).cancelled) return false; const nd = EQ[q].needEye; return !nd || S.eyeStage(p, nd) >= 1; }
export function eqCancel(p, q, host) {
  if (!sharLine(p) || !EQ[q] || eqHas(p, q)) return false;
  const s = eqOf(p, q); if (s.done || s.cancelled) return false;
  s.s = 0; s.n = 0; s.cancelled = true;
  if (host && host.cancelQuest) host.cancelQuest(q);
  bus.emit('toast', { text: `✖ ${EQ[q].name} cancelled (restart anytime in Bloodline → Clan)` });
  bus.emit('stats'); return true;
}
export function eqRestart(p, q) {
  if (!sharLine(p) || !EQ[q] || eqHas(p, q)) return false;
  const s = eqOf(p, q); if (s.done) return false;
  delete s.cancelled; s.s = 0; s.n = 0;
  bus.emit('toast', { text: `${EQ[q].icon} ${EQ[q].name} started!`, kind: 'good' });
  bus.emit('stats'); return true;
}
export function eqStep(p, q) { return EQ[q].steps[eqOf(p, q).s] || null; }
export function eqAdvance(p, q) { const s = eqOf(p, q); const st = EQ[q].steps[s.s]; if (!st) return; s.s++; s.n = 0; const nx = EQ[q].steps[s.s];
  bus.emit('toast', { text: `${EQ[q].icon} ${st.name} complete!` + (nx ? ` Next: ${nx.name}` : ''), kind: 'good' }); bus.emit('stats'); }
// the reward, claimed once: marks done first, then grants (the eye's own techniques come with it)
export function eqFinish(p, q) { const s = eqOf(p, q); if (s.done) return false; s.done = true; s.s = EQ[q].steps.length; eqGrant(p, EQ[q].eye, `${EQ[q].gives} awakened (${EQ[q].name})`); S.addXp(p, EQ[q].xp, 'mission'); return true; }

export class EqHost {
  constructor(game) { this.game = game; this.kaito = null; this.boss = null; this.beam = null; this.busy = false; this.t = 0; }
  get p() { return this.game.profile; }
  onSpawn() { this.clear(); }
  clear() { if (this.duel) { try { this.duel.end(true); } catch (e) {} this.duel = null; } this.boss = null; this.busy = false; if (this.kaito) this.dropKaito(); if (this.beam) { this.game.scene.remove(this.beam); this.beam = null; } }
  cancelQuest(q) {
    if (this.duel) { try { this.duel.end(true); } catch (e) {} this.duel = null; this.boss = null; this.busy = false; }
    if (q === 'bl' && this.kaito) this.dropKaito();
    if (q === 'br' && this.beam) { this.game.scene.remove(this.beam); this.beam = null; }
  }
  dropKaito() { const g = this.game; const k = this.kaito; this.kaito = null; if (!k) return; g.npcs = g.npcs.filter(n => n !== k); k.remove(); }
  addKaito() { const g = this.game; const [x, z] = EQ_KAITO;
    const k = this.kaito = new NPC(g, { id: 'kaito', name: 'Kaito Hayame', role: 'quest', at: [x, z], tagText: 'Kaito Hayame · Your Brother', tagColor: '#ffb8b8',
      ap: { body: 'male', hairstyle: 'spiky', hair: '#16161c', eyes: '#c4000c', outfit: '#23304a', headband: 'neck', skin: '#e8c7a6', build: 'slim' } }, g.quality === 'high');
    g.npcs.push(k); return k; }
  update(dt) { const p = this.p, g = this.game, pl = g.player; if (!p || !pl) return; this.t += dt;
    const blOn = eqActive(p, 'bl'), want = blOn && !this.busy;
    if (want && !this.kaito) this.addKaito(); else if (!want && this.kaito && !this.busy) this.dropKaito();
    if (this.kaito && this.kaito.marker) this.kaito.marker.visible = blOn;
    const brOn = eqActive(p, 'br') && eqOf(p, 'br').s === 0;
    if (brOn && !this.beam) { const [x, z] = EQ_RENJI; const b = this.beam = new THREE.Mesh(new THREE.CylinderGeometry(7, 9, 400, 12, 1, true), basic(0xc080ff, { transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, fog: false })); b.position.set(x, groundAt(x, z) + 200, z); b.frustumCulled = false; g.scene.add(b); } // v1.120.24i the violet light: thick, tall and unfogged so it shows from far away
    else if (!brOn && this.beam) { g.scene.remove(this.beam); this.beam = null; }
    if (this.beam) this.beam.material.opacity = 0.5 + 0.2 * Math.sin(this.t * 3);
    if (brOn && !this.busy) { const [x, z] = EQ_RENJI; if (Math.hypot(pl.pos.x - x, pl.pos.z - z) < 14) { eqAdvance(p, 'br'); this.startDuel('renji'); } }
    if (this.duel) this.duel.update(dt); }
  // game.interact() asks first for every NPC talk; true = handled here
  talk(npc) { const p = this.p; if (npc !== this.kaito || this.busy) return false; const st = eqStep(p, 'bl'); if (!st) return false; const say = (t) => bus.emit('toast', { text: `Kaito: \u201c${t}\u201d`, kind: 'info' });
    if (st.id === 'meet') { say('Still slower than me, little sibling. Beat 8 rogues and maybe we can spar for real.'); eqAdvance(p, 'bl'); }
    else if (st.id === 'spar') say(`${eqOf(p, 'bl').n}/8. Keep going. I am watching.`);
    else if (st.id === 'promise') { say('Promise me something. When we spar next, do not hold back. Not even for me.'); eqAdvance(p, 'bl'); }
    else if (st.id === 'duel') { say('Then show me everything you have.'); this.startDuel('kaito'); }
    S.save(p); return true; }
  onKill(e) { const p = this.p; if (!p) return false; if (e.eqBoss) return true; const st = eqActive(p, 'bl') && eqStep(p, 'bl');
    if (st && st.id === 'spar' && !e.isDummy) { const s = eqOf(p, 'bl'); s.n++; if (s.n >= st.need) eqAdvance(p, 'bl'); else if (s.n % 2 === 0) bus.emit('toast', { text: `🩸 Keep up with Kaito: ${s.n}/${st.need}` }); } return false; }
  startDuel(who) { if (this.busy) return; this.busy = true; const g = this.game; const at = who === 'kaito' ? (this.kaito ? [this.kaito.pos.x, this.kaito.pos.z] : EQ_KAITO) : EQ_RENJI;
    if (who === 'kaito' && this.kaito) this.dropKaito();
    loadSux().then(m => { m.eqInit({ THREE, Enemy, buildCharacter, textSprite, bus, groundAt, sfx, eyeCanvas }); this.duel = m.eqDuel(g, this, who, at); }).catch(() => { this.busy = false; bus.emit('toast', { text: 'The duel could not load (connection). Try again.', kind: 'warn' }); }); }
  // called by the lazy duel when it is over: won = the boss fell (reward), else the player lost (try again)
  done(who, won) { const p = this.p; this.duel = null; this.boss = null; this.busy = false;
    if (won) { const q = who === 'kaito' ? 'bl' : 'br'; if (eqFinish(p, q)) { if (q === 'br') bus.emit('toast', { text: '👁 Eternal Mangekyo awakened! SUSANOO unlocked: open ⚡ Transform (or press P).', kind: 'good' }); else bus.emit('toast', { text: '🩸 Mangekyo Sharingan awakened. Kaito\u2019s last words point to a rogue named Renji the Hollow…', kind: 'good' }); } }
    S.save(p); bus.emit('stats'); }
}

// Clan Details card (Bloodline → Clan). Shown for the Sharingan line only.
export function eqCard(app, el, refresh) { const p = app.profile; if (!sharLine(p)) return;
  const box = h('div', { class: 'achSec pgAwake', id: 'eqQuests' }, h('h3', {}, '👁 Eye Awakening'));
  for (const q of ['bl', 'br']) { const Q = EQ[q], s = eqOf(p, q), had = eqHas(p, q) && !s.done, locked = Q.needEye && S.eyeStage(p, Q.needEye) < 1, off = !s.done && !had && !locked && !!s.cancelled;
    box.append(h('div', { class: 'jmTop', style: { marginTop: '.5rem' } }, h('b', {}, `${Q.icon} ${Q.name}`), h('span', { class: 'pill' }, s.done ? 'Complete' : had ? 'Already awakened' : locked ? 'Needs the Mangekyo' : off ? 'Cancelled' : `Reward: ${Q.gives} + ${Q.xp} XP`)));
    if (had) continue;
    if (!s.done && !locked) {
      box.append(h('div', { class: 'row', style: { margin: '.25rem 0' } }, off
        ? h('button', { class: 'btn small primary', 'data-eq-restart': q, onclick: () => { eqRestart(p, q); sfx.ui(); app.autosave && app.autosave(); refresh && refresh(); } }, '▶ Start / Restart')
        : h('button', { class: 'btn small danger', 'data-eq-cancel': q, onclick: () => { eqCancel(p, q, app.game && app.game.eq); sfx.ui(); app.autosave && app.autosave(); refresh && refresh(); } }, '✖ Cancel quest')));
    }
    Q.steps.forEach((st, i) => { const d = s.done || (!off && i < s.s), cur = !s.done && !locked && !off && i === s.s;
      box.append(h('div', { class: 'achRow' + (d ? ' done' : ''), 'data-eqq': q + ':' + st.id }, h('span', { class: 'achIco' }, d ? '✅' : cur ? '▶' : '🔒'),
        h('div', { class: 'achMid' }, h('div', { class: 'jmTop' }, h('b', {}, `${i + 1}. ${st.name}`), h('span', {}, d ? 'Complete' : cur && st.need > 1 ? `${s.n}/${st.need}` : '')), h('div', { class: 'd muted' }, st.desc)))); }); }
  if (S.eyeStage(p, 'eternal') >= 1 && S.eyeStage(p, 'rinnegan') < 1 && !(p.sg && p.sg.done)) {
    const sg = p.sg || {}; const off = !!sg.cancelled;
    box.append(h('div', { class: 'jmTop', style: { marginTop: '.7rem' } }, h('b', {}, '👁 The Sage’s Gift'), h('span', { class: 'pill' }, off ? 'Cancelled' : 'Reward: Rinnegan')),
      h('div', { class: 'row', style: { margin: '.25rem 0' } }, off
        ? h('button', { class: 'btn small primary', 'data-rn-restart': '1', onclick: () => { if (app.__rn && app.__rn.restart) app.__rn.restart(); else { p.sg = p.sg || {}; delete p.sg.cancelled; p.sg.s = 0; p.sg.n = 0; p.sg.t = []; bus.emit('toast', { text: '👁 The Sage’s Gift restarted!', kind: 'good' }); } sfx.ui(); app.autosave && app.autosave(); refresh && refresh(); } }, '▶ Start / Restart')
        : h('button', { class: 'btn small danger', 'data-rn-cancel': '1', onclick: () => { if (app.__rn && app.__rn.cancel) app.__rn.cancel(); else { p.sg = p.sg || {}; p.sg.s = 0; p.sg.n = 0; p.sg.t = []; p.sg.cancelled = 1; bus.emit('toast', { text: '✖ The Sage’s Gift cancelled' }); } sfx.ui(); app.autosave && app.autosave(); refresh && refresh(); } }, '✖ Cancel quest')));
  }
  el.append(box); }

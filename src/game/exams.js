// v1.116 rank exams in the world: the proctor duel spawns at the training ground edge; game events feed the exam.
import * as THREE from 'three';
import { Enemy } from './enemies.js';
import { textSprite } from './gfx.js';
import { bus } from '../core/events.js';
import * as S from '../core/state.js';
import { ensureExams, examFor, examEvent, STEPS, DUEL_AT, stepLabel } from '../core/exams.js';

export function createExamWorld(game) {
  const P = () => game.profile;
  function current() { return game.enemies.find(e => e.examDuel && !e.dead); }
  function spawnDuel() {
    const p = P(); if (!p || !game.scene) return null; const a = ensureExams(p).active; if (!a || STEPS[a.step] !== 'duel') return null;
    const have = current(); if (have) return have; const d = examFor(a.to).duel;
    const e = new Enemy(game, { kind: 'rogue', home: new THREE.Vector3(DUEL_AT[0], 0, DUEL_AT[1]), level: d.level, outline: game.quality === 'high' });
    e.adminSpawn = true; e.examDuel = a.to; e.name = d.name; e.maxHp = e.hp = Math.round(e.maxHp * d.hp); e.dmg *= d.dmg;
    if (e.tag) { e.tag.parent && e.tag.parent.remove(e.tag); }
    e.tag = textSprite(`📝 EXAM · ${d.name} · Lv ${d.level}`, { color: '#ff8a8a', size: 30 }); e.tag.position.y = 2.45; e.model.root.add(e.tag);
    game.enemies.push(e); return e;
  }
  function despawn() { for (let i = game.enemies.length - 1; i >= 0; i--) { const e = game.enemies[i]; if (e.examDuel && !e.dead) { e.dead = true; e.remove(); game.enemies.splice(i, 1); } } }
  const feed = ev => { const p = P(); if (p) examEvent(p, ev); };
  bus.on('mission', ({ type }) => { if (type === 'complete') feed({ type: 'mission' }); });
  bus.on('bounty', ({ type }) => { if (type === 'complete') feed({ type: 'bounty' }); });
  bus.on('bossDefeated', () => feed({ type: 'boss' }));
  bus.on('exam', ({ type, to, step, xp }) => {
    const p = P(); if (!p) return; const e = to ? examFor(to) : null;
    if (type === 'start' && e) bus.emit('toast', { text: `📝 ${e.name} started. Step 1: ${stepLabel(e, 'talk')}`, kind: 'good' });
    if (type === 'step' && e) { bus.emit('toast', { text: `📝 Next: ${stepLabel(e, step)}`, kind: 'good' }); if (step === 'duel') { spawnDuel(); bus.emit('toast', { text: `⚔ ${e.duel.name} waits at the training ground edge.`, kind: 'warn' }); } }
    if (type === 'pass' && e) { S.addXp(p, e.xp, 'exam'); }
    if (type === 'quit') despawn();
    if (game.app && game.app.autosave) game.app.autosave();
  });
  return {
    spawnDuel, current, despawn,
    onKill(p, e) { examEvent(p, { type: 'kill', e }); },
    onTalk(p, id) { examEvent(p, { type: 'talk', id }); },
    onTrain(p) { examEvent(p, { type: 'train' }); },
    onCollect(p, id) { if (id === 'herb') examEvent(p, { type: 'herb' }); },
  };
}

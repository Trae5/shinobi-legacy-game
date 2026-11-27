// v1.116 Tournament arena fights: your match is a duel against your opponent's shadow clone in the Tournament Ring.
import * as THREE from 'three';
import { Enemy } from './enemies.js';
import { textSprite } from './gfx.js';
import { bus } from '../core/events.js';
import { groundAt } from '../core/terrain.js';
export const T_ARENA = [-34, 46]; // v1.116 tournament ring: just outside the south-west of the village (not the Severed Shrine boss arena)
import * as T from '../core/tourney.js';

export function createTourneyWorld(game) {
  let fight = null, pollT = 3, readyFor = ''; // fight: { round, start, foe, e }
  const P = () => game.profile;
  function current() { return fight && fight.e && !fight.e.dead ? fight.e : null; }
  let ringG = null;
  function ring(ax, az) { if (ringG && ringG.parent) return; if (!game.scene) return; ringG = new THREE.Group(); const y = groundAt(ax, az);
    const floor = new THREE.Mesh(new THREE.RingGeometry(10.6, 11.4, 48), new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0.75, side: THREE.DoubleSide })); floor.rotation.x = -Math.PI / 2; floor.position.set(ax, y + 0.08, az + 3); ringG.add(floor);
    const postM = new THREE.MeshLambertMaterial({ color: 0x8a1a1a }), capM = new THREE.MeshBasicMaterial({ color: 0xffd34a });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, px = ax + Math.cos(a) * 11, pz = az + 3 + Math.sin(a) * 11, py = groundAt(px, pz); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.6, 8), postM); post.position.set(px, py + 1.3, pz); ringG.add(post); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), capM); cap.position.set(px, py + 2.7, pz); ringG.add(cap); }
    const sign = textSprite('⚔ TOURNAMENT RING', { color: '#ffd34a', size: 44 }); sign.position.set(ax, y + 5.2, az - 8.5); ringG.add(sign); game.scene.add(ringG); }
  function despawn() { for (let i = game.enemies.length - 1; i >= 0; i--) { const e = game.enemies[i]; if (e.tourney && !e.dead) { e.remove(); game.enemies.splice(i, 1); } } }
  function start(view) {
    const p = P(), pl = game.player; if (!p || !pl || !view || !view.match || view.match.reported || view.match.decided) return 'No open match right now';
    despawn(); const foe = view.match.foe; const [ax, az] = T_ARENA; ring(ax, az);
    pl.pos.set(ax, groundAt(ax, az + 9), az + 9); pl.yaw = Math.PI; if (pl.vel) pl.vel.set(0, 0, 0); pl.hp = pl.maxHp; pl.chakra = pl.maxChakra; pl.stamina = pl.maxStamina;
    const e = new Enemy(game, { kind: 'rogue', home: new THREE.Vector3(ax, 0, az - 2), level: Math.max(1, foe.lvl), outline: game.quality === 'high' });
    const ratio = Math.max(0.6, Math.min(2.2, (foe.pw || foe.lvl * 10) / Math.max(1, T.power(p))));
    e.adminSpawn = true; e.tourney = view.id; e.name = 'Shadow of ' + foe.name; e.maxHp = e.hp = Math.round(e.maxHp * (2.2 + ratio)); e.dmg *= 0.8 + ratio * 0.4; e.aggro = true;
    if (e.tag) e.tag.parent && e.tag.parent.remove(e.tag);
    e.tag = textSprite(`🏆 ${e.name} · Lv ${foe.lvl}`, { color: '#ffd34a', size: 30 }); e.tag.position.y = 2.45; e.model.root.add(e.tag);
    game.enemies.push(e); game.fx && game.fx.smoke && game.fx.smoke(new THREE.Vector3(ax, e.pos.y + 1, az - 2), 24);
    fight = { round: view.round, start: performance.now(), foe, e, id: view.id };
    bus.emit('toast', { text: `🏆 Round ${view.round + 1}: defeat the Shadow of ${foe.name}! The faster you win, the better.`, kind: 'warn' });
    return '';
  }
  async function finish(won) {
    const f = fight; if (!f) return; fight = null; const secs = (performance.now() - f.start) / 1000; despawn();
    const j = await T.reportT(P(), f.round, won, secs);
    bus.emit('toast', { text: j.ok ? (won ? `🏆 Won in ${Math.round(secs)}s. Result sent, waiting for the bracket…` : '🏆 You were defeated. Result sent.') : '🏆 ' + (j.error || 'result not sent'), kind: j.ok && won ? 'good' : 'warn' });
  }
  return {
    start, current, despawn, get fight() { return fight; },
    onKill(e) { if (e.tourney && fight && e === fight.e) finish(true); },
    onPlayerDown() { if (fight) finish(false); },
    update(dt) { if (fight && (performance.now() - fight.start) > 225000) finish(false);
      // while you are entered, keep the bracket fresh (match ready / prizes) even with the menu closed
      pollT -= dt; const c = T.cached(); if (pollT <= 0) { pollT = c && c.joined && c.status !== 'done' ? 8 : 90; if (P()) T.fetchT(P()).then(j => { const v = j && j.t; if (v && v.match && !v.match.reported && !v.match.decided && !fight && readyFor !== v.id + ':' + v.round) { readyFor = v.id + ':' + v.round; bus.emit('toast', { text: `⚔ Your tournament match vs ${v.match.foe.name} is ready! Menu → Tournament → Fight now`, kind: 'warn' }); } }); } },
  };
}

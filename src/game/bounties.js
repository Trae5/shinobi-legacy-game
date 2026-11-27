// v1.116 bounty targets in the world: named wanted rogues spawn at their spot while their bounty is active.
import * as THREE from 'three';
import { Enemy } from './enemies.js';
import { textSprite } from './gfx.js';
import { bus } from '../core/events.js';
import { ensureBounty, bountyById, bountyKill } from '../core/bounties.js';

export function createBountyWorld(game) {
  function current() { return game.enemies.find(e => e.bountyId && !e.dead); }
  function spawnTarget() {
    const p = game.profile; if (!p || !game.scene) return null; const b = ensureBounty(p); if (!b.active) return null;
    const def = bountyById(b.active.id); if (!def || def.kind !== 'named') return null;
    const have = current(); if (have && have.bountyId === def.id) return have;
    const e = new Enemy(game, { kind: 'rogue', home: new THREE.Vector3(def.at[0], 0, def.at[1]), level: def.level, outline: game.quality === 'high' });
    e.adminSpawn = true; e.bountyId = def.id; e.name = def.target;
    e.maxHp = e.hp = Math.round(e.maxHp * def.hpMul); e.dmg *= def.dmgMul; e.speed *= 1.08;
    if (e.tag) { e.tag.parent && e.tag.parent.remove(e.tag); }
    e.tag = textSprite(`🎯 WANTED · ${def.target} · Lv ${def.level}`, { color: '#ffcf4a', size: 30 }); e.tag.position.y = 2.45; e.model.root.add(e.tag);
    game.enemies.push(e); return e;
  }
  function despawn() { for (let i = game.enemies.length - 1; i >= 0; i--) { const e = game.enemies[i]; if (e.bountyId && !e.dead) { e.dead = true; e.remove(); game.enemies.splice(i, 1); } } }
  bus.on('bounty', ({ type, id }) => {
    const def = bountyById(id);
    if (type === 'accept' && def && def.kind === 'named') { const e = spawnTarget(); if (e) bus.emit('toast', { text: `🎯 ${def.target} has been spotted. ${def.desc}`, kind: 'warn' }); }
    if (type === 'drop') despawn();
  });
  return { spawnTarget, current, despawn, onKill(p, e) { bountyKill(p, e); } };
}

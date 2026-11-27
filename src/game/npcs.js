// Village NPCs with names, simple daily wandering, dialogue and reactions.
import * as THREE from 'three';
import { Fighter } from './fighter.js';
import { buildCharacter } from './character.js';
import { textSprite } from './gfx.js';
import { groundAt } from '../core/terrain.js';

export class NPC extends Fighter {
  constructor(game, def, outline) {
    const fem = ['hoshi', 'mika', 'yuna', 'aiko'].includes(def.id);
    super(game, { model: buildCharacter(def.ap || { body: fem ? 'female' : 'male', hairstyle: fem ? (def.id === 'hoshi' ? 'bun' : 'ponytail') : (def.id === 'ren' ? 'spiky' : 'short'), hair: def.hair, eyes: '#2b2b33', outfit: def.color, headband: def.role === 'wander' && !fem ? 'neck' : 'forehead' }, { outline, npc: true, scale: def.scale || (def.id === 'ren' ? 0.85 : 1) }), team: 'neutral', name: def.name });
    this.def = def; this.lineIdx = 0;
    const at = def.at || [(Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40];
    this.home = new THREE.Vector3(at[0], 0, at[1]); this.pos.copy(this.home); this.pos.y = groundAt(at[0], at[1]);
    this.target = this.home.clone(); this.waitT = Math.random() * 3; this.yaw = Math.random() * 6;
    const label = def.tagText || (def.role === 'shop' ? `${def.name} · Shop` : def.role === 'missions' ? `${def.name} · Missions` : def.name);
    this.tag = textSprite(label, { color: def.tagColor || (def.role === 'wander' ? '#ffffff' : '#ffe27a'), size: 30 }); this.tag.position.y = 2.25; this.model.root.add(this.tag);
    this.marker = null;
    if (def.role !== 'wander' || def.id === 'hoshi') { this.marker = textSprite('!', { color: '#ffd23a', size: 44, bg: 'rgba(0,0,0,0)' }); this.marker.position.y = 2.75; this.marker.visible = false; this.model.root.add(this.marker); }
    this.barkT = 0;
  }
  bark(text) {
    if (this.barkT > 0) return; this.barkT = 2.5;
    if (this.barkSprite) this.model.root.remove(this.barkSprite);
    this.barkSprite = textSprite(text, { color: '#222', bg: 'rgba(255,255,255,0.92)', size: 28 }); this.barkSprite.position.y = 2.7; this.model.root.add(this.barkSprite);
    this.setState('hurt');
  }
  update(dt) {
    this.t += dt; this.barkT = Math.max(0, this.barkT - dt);
    if (this.barkSprite && this.barkT <= 0) { this.model.root.remove(this.barkSprite); this.barkSprite = null; }
    if (this.state === 'hurt' && this.t > 0.4) this.setState('idle');
    const pl = this.game.player; const d = pl ? this.distTo(pl) : 99;
    let vx = 0, vz = 0;
    if (d < 4 && pl && !pl.dead) { this.faceTo(pl.pos.x, pl.pos.z, dt * 5); this.setState(this.state === 'hurt' ? 'hurt' : 'idle'); }
    else if (this.def.role === 'wander') {
      const night = this.game.night > 0.6; // at night most villagers head home to the plaza lanterns
      this.waitT -= dt;
      if (this.waitT <= 0) {
        this.waitT = 4 + Math.random() * 6; const r = night ? 8 : 30; const a = Math.random() * Math.PI * 2; const rr = Math.random() * r;
        this.target.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
      }
      const dx = this.target.x - this.pos.x, dz = this.target.z - this.pos.z, dd = Math.hypot(dx, dz);
      if (dd > 0.8) { this.faceTo(this.target.x, this.target.z, dt * 4); const f = this.forward(); vx = f.x * 1.7; vz = f.z * 1.7; }
    } else {
      const dx = this.home.x - this.pos.x, dz = this.home.z - this.pos.z; if (Math.hypot(dx, dz) > 0.5) { this.faceTo(this.home.x, this.home.z, dt * 4); const f = this.forward(); vx = f.x * 1.5; vz = f.z * 1.5; }
      else this.faceTo(0, 0, dt * 2);
    }
    this.speedNow = Math.hypot(vx, vz); this.physics(dt, vx, vz);
  }
  nextLine() { const l = this.def.lines[this.lineIdx % this.def.lines.length]; this.lineIdx++; return l; }
}

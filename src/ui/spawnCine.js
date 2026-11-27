// v1.101 Play cinematic (Trae, Nov 9): pressing Play no longer drops you straight in.
// ~9.5 s in-engine: letterbox bars, a wide sweep over the village, the camera glides down to your spawn,
// you land in a puff of smoke, a name + rank card, then the camera eases into the normal follow cam and you get control.
// Skip button / tap / Esc. Settings → "Play cinematic" turns it off. Under automation it is skipped unless ?cine=1.
import * as THREE from 'three';
import { h, $ } from './dom.js';
import { VILLAGES, CLANS } from '../core/data.js';
import { rankOf, curVillage } from '../core/state.js';
import { groundAt } from '../core/terrain.js';
import { sfx } from '../game/audio.js';

export function cineWanted(settings) {
  const q = new URLSearchParams(location.search);
  if (q.get('cine') === '1') return true;
  if (navigator.webdriver) return false;
  return settings.playCine !== 'off';
}
const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;

export function playSpawnCine(app, done) {
  const game = app.game, pl = game.player, p = app.profile; if (!pl || !p) { done && done(); return null; }
  const v = VILLAGES[curVillage(p)] || VILLAGES.leaf;
  const sp = pl.pos.clone(); const yaw = pl.yaw;
  const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const centre = new THREE.Vector3(0, 0, 0);
  const LEN = 9.6; let t = 0, ended = false;
  // DOM: letterbox, village title, name card, skip
  const top = h('div', { class: 'cbar top' }), bot = h('div', { class: 'cbar bot' });
  const vt = h('div', { class: 'cVillage' }, h('div', { class: 'cvSmall' }, 'Welcome to the'), h('div', { class: 'cvBig' }, v.full));
  const clan = CLANS[p.clan] ? CLANS[p.clan].name : '';
  const card = h('div', { class: 'cCard' }, h('div', { class: 'ccName' }, p.name), h('div', { class: 'ccRank' }, `${rankOf(p)}  ·  Lv ${p.level}`), h('div', { class: 'ccClan' }, [clan && clan + ' Clan', v.name].filter(Boolean).join('  ·  ')));
  const tag = h('div', { class: 'cTag' }, p.playSeconds > 30 ? 'Your story continues…' : 'Your legend begins…');
  const skip = h('button', { class: 'btn small cSkip', id: 'cineSkip', 'aria-label': 'Skip' }, 'Skip ▸');
  const el = h('div', { id: 'spawnCine', class: 'spawnCine' }, top, bot, vt, card, tag, skip); $('#ui').append(el);
  requestAnimationFrame(() => el.classList.add('on'));
  pl.model.root.visible = false; let landed = false;
  const cam = game.camera; const look = new THREE.Vector3();
  // the follow-cam pose we hand over to
  game.cam.yaw = yaw + Math.PI; game.cam.first = true;
  function end() {
    if (ended) return; ended = true; el.classList.remove('on'); el.classList.add('out'); setTimeout(() => el.remove(), 700);
    pl.model.root.visible = true; if (!landed) { pl.pos.copy(sp); }
    app.cineActive = false; game.cam.first = true; done && done();
  }
  skip.addEventListener('click', (e) => { e.stopPropagation(); end(); });
  el.addEventListener('pointerdown', (e) => { if (e.target === skip) return; if (t > 0.6) end(); });
  addEventListener('keydown', function k(e) { if (!ended && (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter')) end(); if (ended) removeEventListener('keydown', k); });
  const st = { update(dt) {
    if (ended) return; t += dt;
    // shot 1 (0-3.4): wide high orbit over the village centre
    // shot 2 (3.4-5.8): glide down toward the spawn plaza
    // shot 3 (5.8-8.4): low hero shot in front of the player as they land
    // shot 4 (8.4-9.6): ease into the follow cam behind them
    if (t < 3.4) {
      const a = -0.9 + t * 0.22; const k = ease(t / 3.4);
      cam.position.set(centre.x + Math.sin(a) * lerp(70, 58, k), lerp(46, 38, k), centre.z + Math.cos(a) * lerp(70, 58, k));
      look.set(centre.x, 4, centre.z);
    } else if (t < 5.8) {
      const k = ease((t - 3.4) / 2.4); const a = -0.9 + 3.4 * 0.22;
      const from = new THREE.Vector3(centre.x + Math.sin(a) * 58, 38, centre.z + Math.cos(a) * 58);
      const to = sp.clone().addScaledVector(fwd, 9).add(new THREE.Vector3(fwd.z * 4, 0, -fwd.x * 4)); to.y = groundAt(to.x, to.z) + 3.2;
      cam.position.lerpVectors(from, to, k);
      look.lerpVectors(new THREE.Vector3(centre.x, 4, centre.z), sp.clone().setY(sp.y + 1.6), k);
    } else if (t < 8.4) {
      const k = ease((t - 5.8) / 2.6);
      const base = sp.clone().addScaledVector(fwd, lerp(9, 4.4, k)).add(new THREE.Vector3(fwd.z * lerp(4, 1.2, k), 0, -fwd.x * lerp(4, 1.2, k)));
      base.y = Math.max(groundAt(base.x, base.z) + 0.6, sp.y + lerp(3.2, 1.6, k)); cam.position.copy(base);
      look.copy(sp).setY(sp.y + 1.35);
    } else {
      const k = ease((t - 8.4) / 1.2);
      const a = sp.clone().addScaledVector(fwd, 4.4).add(new THREE.Vector3(fwd.z * 1.2, 0, -fwd.x * 1.2)); a.y = Math.max(groundAt(a.x, a.z) + 0.6, sp.y + 1.6);
      const cp = Math.cos(game.cam.pitch), d = game.cam.dist; const by = game.cam.yaw;
      const b = new THREE.Vector3(sp.x + Math.sin(by) * cp * d, sp.y + 1.5 + Math.sin(game.cam.pitch) * d, sp.z + Math.cos(by) * cp * d);
      cam.position.lerpVectors(a, b, k); look.copy(sp).setY(sp.y + lerp(1.35, 1.5, k));
    }
    // landing: drop from the sky into a smoke puff at 5.9 s
    if (t > 5.4 && !landed) {
      pl.model.root.visible = true; const k = Math.min(1, (t - 5.4) / 0.5);
      pl.pos.set(sp.x, sp.y + (1 - k * k) * 14, sp.z);
      if (k >= 1) { landed = true; pl.pos.copy(sp); game.fx.smoke(sp.clone().setY(sp.y + 0.4), 40); game.shake(0.35); try { sfx.land ? sfx.land() : sfx.levelup(); } catch (e) {} }
    }
    if (!landed && t <= 5.4) pl.model.root.visible = false;
    if (landed) pl.pos.copy(sp);
    cam.lookAt(look);
    vt.classList.toggle('in', t > 0.7 && t < 4.6);
    card.classList.toggle('in', t > 6.5 && t < 9.2);
    tag.classList.toggle('in', t > 7.1 && t < 9.2);
    if (t > 8.9) el.classList.remove('on');
    if (t >= LEN) end();
  }, end, get t() { return t; }, seek(s) { t = s; } };
  app.cineActive = true; app.cine = st;
  return st;
}

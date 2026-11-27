// Tailed Beast Inner Realm (v4): a walkable mindscape (water floor, giant cage, the beast behind the bars). Walk with the joystick / WASD,
// the camera follows you; walk up to the cage and Talk (E / Interact) for the trust dialogue. At trust 100 you can open the gate:
// the seal burns away, the doors swing open and the beast is free. It then roams the realm and follows you (saved: powers.unsealed).
// Trust (0-100, saved per beast) has real effects in game/powers.js: 30+ cloak drains 30% slower, 60+ stronger cloak tier (+15% damage), 90+ upgraded Tailed Beast Bomb.
import * as THREE from 'three';
import { h, $, clear } from '../ui/dom.js';
import { BEASTS } from '../core/data.js';
import { bus } from '../core/events.js';
import { basic, toon, softDot } from './gfx.js';
import { buildCharacter } from './character.js';
import { buildBeast } from './beastModel.js';
import { aoe, applyHit } from './combat.js'; // v1.122 beast takeover rampage
import { sfx, getMusicBus } from './audio.js';
import { ckDeps } from './ckHost.js'; import { assetBase } from './g3dHost.js'; import { VERSION } from '../core/version.js'; import { loadBx, lowGfx } from './fullBeast.js';
// v1.120.24f: a themed mindscape per beast lives in the lazy assets chunk realm.js (src/rx/realm.js); without it, the classic realm below
let RX = null, rxL = null, rx = null;
const rxLoad = () => rxL || (rxL = import(new URL('../realm.js?v=' + VERSION, new URL(assetBase(), location.href)).href).then(m => { m.init({ ...ckDeps(), T4: { BufferGeometry: THREE.BufferGeometry, BufferAttribute: THREE.BufferAttribute, ShaderMaterial: THREE.ShaderMaterial, Points: THREE.Points, PointsMaterial: THREE.PointsMaterial, PointLight: THREE.PointLight, HemisphereLight: THREE.HemisphereLight, Fog: THREE.Fog }, getMusicBus, loadBx, lowGfx, buildBeast }); return m.ready().then(() => { RX = m; }); }).catch(e => { rxL = null; console.warn('realm chunk', e); }));

export const REALM_COOLDOWN = 90; // seconds of play time between talks
export const TRUST_TIERS = [[30, 'Cloak drains 30% slower'], [60, 'Stronger cloak tier: +15% damage, more tails'], [90, 'Tailed Beast Bomb upgrade: +30% damage, 14 m blast']];
const TALK = {
  ninetails: [
    ['So. The brat finally visits the cage. Come to beg for my chakra?', [['I came to talk, not to beg. I want us to fight together.', 6], ['I need your power. Give it to me.', -4], ['Sit. Good fox.', -10]]],
    ['Do you know how long I have stared at these bars? Centuries. Every jailer swore they would be different.', [['I can\'t open the seal yet. But I won\'t treat you like a weapon.', 7], ['That sounds lonely. What do you even do in here?', 4], ['Not my problem. You\'re a weapon.', -9]]],
    ['Hmph. Your last fight was sloppy. You hesitated.', [['You\'re right. Teach me how you would do it.', 6], ['I won. That\'s what counts.', 1], ['Nobody asked you.', -6]]],
    ['Humans call me a monster. What do you call me?', [['Partner. If you\'ll have it.', 8], ['The Nine-Tails Fox. The strongest there is.', 5], ['A monster.', -10]]],
    ['If I lend you my power and you lose control, it is my name they curse. Why should I trust you?', [['Because I\'ll keep coming back here until you can.', 7], ['Because we\'re stuck together either way.', 3], ['You don\'t get a choice.', -8]]],
    ['...You keep coming back. Most hosts only came when they were losing.', [['I come because I want to, not because I need something.', 7], ['Habit, I guess.', 2], ['Don\'t get used to it.', -6]]],
  ],
  onetail: [
    ['HAH! A visitor! Are you here to put me to sleep again? Nobody puts ME to sleep!', [['No sleep. I promise. I just wanted to talk.', 6], ['Relax. Even you need rest.', -3], ['Calm down, raccoon.', -10]]],
    ['The sand never stops whispering in here. Do you hear it? DO YOU?!', [['I hear it. Tell me what it says.', 6], ['Maybe it\'s just the wind.', 1], ['You\'re imagining things.', -6]]],
    ['I could crush a whole fortress with one tail. ONE! Did you know that?', [['I believe it. That\'s why I want to fight beside you.', 7], ['Show me in the next fight.', 4], ['One tail is the fewest of all the beasts.', -9]]],
    ['Everyone who carried me was scared of me. Are you scared, little host?', [['A little. But I\'m not leaving.', 7], ['No.', 2], ['Of a sand spirit? Please.', -7]]],
    ['If I give you my sand armor, you won\'t just hide behind it and run?', [['I\'ll use it to protect people, and you get the credit.', 8], ['Deal.', 3], ['It\'s my armor now.', -8]]],
    ['Hehehe... you came back AGAIN. Nobody ever comes back.', [['I\'ll always come back.', 7], ['Somebody has to keep you company.', 4], ['Only because I have to.', -6]]],
  ],
  // v1.116: every beast has its own voice in the Inner Realm
  twotails: [
    ['A host who visits. How polite. Most only scream at me. Shall we talk, then?', [['Yes. I want to understand you.', 7], ['Just give me your flames.', -5], ['Make it quick, cat.', -8]]],
    ['My flames burn blue because they burn calm. Can you stay calm in battle?', [['I\'ll learn. Teach me.', 6], ['I fight better angry.', -3], ['Calm is for losers.', -7]]],
    ['You keep returning. I think I like that.', [['Then let\'s fight together.', 7], ['I\'ll keep coming.', 4], ['Don\'t get soft on me.', -2]]],
  ],
  threetails: [
    ['...You disturbed my sleep. Speak, small one.', [['Sorry. I just wanted to meet you.', 6], ['Wake up, I need your shell.', -5], ['You sleep too much.', -6]]],
    ['The sea is quiet down here. Up there, everyone wants to use me.', [['I won\'t use you. I\'ll protect you too.', 8], ['That\'s how it works.', -4], ['Get used to it.', -8]]],
    ['You came back. The tide always comes back. So do you.', [['Always.', 6], ['We\'re a team now.', 5], ['Don\'t read into it.', -4]]],
  ],
  fourtails: [
    ['HAH! You want the power of the Monkey King? Earn it!', [['Then I\'ll earn it. Watch me.', 7], ['I already own you.', -8], ['Fine, whatever.', -2]]],
    ['My lava melts steel. Do you have the guts to carry it?', [['Try me.', 6], ['I\'d rather not get burned.', -2], ['Shut up and burn.', -6]]],
    ['Not bad, kid. You keep showing up like a real warrior.', [['A warrior never quits.', 7], ['You\'re not so bad either.', 5], ['Yeah, yeah.', 0]]],
  ],
  fivetails: [
    ['Steam... rises. Do you come to gallop with me, or to cage me?', [['To run with you.', 7], ['To cage you better.', -9], ['Neither, just looking.', 1]]],
    ['Freedom is all I want. Does the seal let me feel the wind?', [['I\'ll take you everywhere I go.', 7], ['It\'s a seal, not a window.', -4], ['No.', -6]]],
    ['You speak kindly. The steam feels lighter today.', [['Then we\'re getting somewhere.', 6], ['Glad to help.', 4], ['Don\'t mention it.', 1]]],
  ],
  sixtails: [
    ['Oh! A visitor... I\'m not scary, I promise. Please don\'t run.', [['I\'m not running. Hi.', 7], ['Ew, slime.', -7], ['Stay over there.', -5]]],
    ['My bubbles melt everything. I wish they could make friends instead.', [['They just did. I\'m your friend.', 8], ['Melting is useful though.', 0], ['Friends are overrated.', -6]]],
    ['You came back! Nobody comes back for me.', [['I always will.', 7], ['You\'re easy to talk to.', 5], ['Don\'t cry about it.', -5]]],
  ],
  seventails: [
    ['Bzzz! Lucky! A visitor! Do you like flying?', [['I\'d love to fly with you.', 7], ['I prefer the ground.', 0], ['Stop buzzing.', -6]]],
    ['My wings are fast. Faster than anything. Can you keep up?', [['I\'ll keep up. Race me.', 7], ['No way.', -2], ['Slow down.', -3]]],
    ['You came back! Lucky, lucky! We\'re a good team!', [['The best team.', 7], ['Yeah, we are.', 5], ['Sure.', 1]]],
  ],
  eighttails: [
    ['Yo! A host with style? Show me your rhythm, partner!', [['We\'ll fight in rhythm together.', 7], ['I don\'t rap.', 0], ['Stop talking.', -6]]],
    ['A real partner fist-bumps through the seal. Ready?', [['Ready, partner!', 8], ['Maybe later.', 0], ['No touching.', -5]]],
    ['You keep comin\' back, that\'s respect, that\'s the vibe.', [['Respect goes both ways.', 7], ['Hah, thanks.', 4], ['Whatever.', -3]]],
  ],
  tentails: [
    ['... I am the beginning of all chakra. Why does an ant speak to me?', [['Because even the beginning can be lonely.', 8], ['Obey me.', -10], ['Sorry, wrong cage.', -3]]],
    ['The nine were torn from me. Now I am caged inside a mortal. Amusing.', [['Then let\'s make something new together.', 8], ['You\'re mine now.', -9], ['Life is unfair.', -2]]],
    ['You return without fear. Few beings have dared.', [['I\'m not afraid of you.', 6], ['Respect, not fear.', 7], ['I should be scared.', -1]]],
  ]
};
const close = { low: 'Get out of my head.', mid: 'Hmph. Come back when you have something worth saying.', high: 'Go on. I will be watching your fights, partner.' };

export function createInnerRealm(app) {
  let scene = null, cam = null, beastG = null, eyes = [], rings = [], bodyParts = null, built = '', playerM = null, doors = null, tagMesh = null, mist = null;
  const R = { active: false, t: 0, beast: null, talk: null, step: 0, gained: 0, lastLine: '', talking: false, mode: 'walk',
    pos: new THREE.Vector3(0, 0, 22), yaw: Math.PI, camYaw: 0, camPitch: 0.32, speed: 0, gateOpen: 0, opening: false, beastPos: new THREE.Vector3(0, 0, -14), beastYaw: 0, beastSpeed: 0, beastState: 'caged', beastTarget: null, beastTimer: 0, walked: 0, beastWalked: 0, near: null };
  const ui = h('div', { id: 'realmUI', style: { display: 'none' } });
  const fade = h('div', { id: 'realmFade' });
  const info = h('div', { class: 'rtInfo', id: 'realmInfo' });
  const leaveBtn = h('button', { class: 'btn rExitBig', id: 'realmExit', 'aria-label': 'Leave the Inner Realm', onclick: (e) => { e.stopPropagation(); exit(); } }, '✕ Leave Realm'); // v1.117.4b: always on screen, thumb-sized
  const top = h('div', { id: 'realmTop' }, info, leaveBtn);
  $('#ui').append(ui, fade, top);
  // v1.117.4b (Trae): answer the beast with 1-2-3…, Enter for the main button, Esc still leaves. Digits never reach the jutsu bar while
  // the realm dialog is up, nor for a beat after it closes.
  let swallowUntil = 0;
  addEventListener('keydown', (e) => { if (!R.active) return; const open = ui.style.display !== 'none' && R.talking; const dg = /^(Digit|Numpad)([1-9])$/.exec(e.code);
    if (dg && (open || performance.now() < swallowUntil)) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat || !open) return; const b = ui.querySelectorAll('.rChoices [data-choice]')[+dg[2] - 1]; if (b) b.click(); return; }
    if (open && (e.code === 'Enter' || e.code === 'NumpadEnter')) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; const b = ui.querySelector('.rRow .btn.primary') || ui.querySelector('#realmWalk'); if (b) b.click(); } }, true);
  addEventListener('keyup', (e) => { if (R.active && /^(Digit|Numpad)[1-9]$/.test(e.code) && (R.talking || performance.now() < swallowUntil)) { e.stopImmediatePropagation(); } }, true);
  const markClosed = () => { swallowUntil = performance.now() + 400; };
  const unsealed = () => { const p = app.profile; return !!(p && p.powers.unsealed && p.powers.unsealed[R.beast]); };

  function build(id) {
    const b = BEASTS[id]; const col = new THREE.Color(b.color).getHex(); built = id;
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x04060c); scene.fog = new THREE.Fog(0x04060c, 30, 95);
    cam = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 220);
    rx = null;
    if (RX) try { rx = RX.build(id, scene, app); ({ doors, tag: tagMesh, beastG, mist, rings } = rx); bodyParts = rx; eyes = rx.model.eyes; rx.act(1); return; } catch (e) { console.warn('realm', e); rx = null; scene = new THREE.Scene(); }
    scene.add(new THREE.HemisphereLight(0x8fa0d0, 0x141820, 1.1)); const pt = new THREE.PointLight(col, 60, 50, 1.4); pt.position.set(0, 9, -8); scene.add(pt);
    const amb = new THREE.PointLight(0x7fb8d8, 30, 60, 1.2); amb.position.set(0, 8, 20); scene.add(amb);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshToonMaterial({ color: 0x0a1a24, emissive: 0x03080c })); water.rotation.x = -Math.PI / 2; scene.add(water);
    rings = [];
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.66, 40), basic(0x8fc8e0, { transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.02; r.userData.ph = i / 4; scene.add(r); rings.push(r); }
    // sewer-like mindscape: big pipes along the walls, dark pillars
    const pipeM = toon(0x1c2a33); for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.9 - k * 0.2, 0.9 - k * 0.2, 90, 10), pipeM); p.rotation.x = Math.PI / 2; p.position.set(sx * (40 + k * 1.6), 1.2 + k * 2.6, 6); scene.add(p); }
    for (const [x, z] of [[-26, 30], [26, 30], [-34, 14], [34, 14]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 26, 10), toon(0x15202a)); c.position.set(x, 13, z); scene.add(c); }
    // cage: fixed bars left/right, a two-door gate in the middle, top beam, seal tag across the doors
    const barM = toon(0x2a2a30); const cage = new THREE.Group(); scene.add(cage);
    const bar = (parent, x) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 20, 8), barM); m.position.set(x, 10, 0); parent.add(m); return m; };
    for (let x = -17.6; x <= -5.5; x += 1.6) bar(cage, x); for (let x = 5.6; x <= 17.7; x += 1.6) bar(cage, x);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(37, 1.2, 1.2), barM); beam.position.set(0, 20, 0); cage.add(beam);
    doors = [];
    for (const sx of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(sx * 4.8, 0, 0); scene.add(piv); for (const dx of [0.8, 2.4, 4.0]) bar(piv, -sx * dx); for (const y of [4, 16]) { const cb = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.35, 0.35), barM); cb.position.set(-sx * 2.4, y, 0); piv.add(cb); } piv.userData.sx = sx; doors.push(piv); }
    const c = document.createElement('canvas'); c.width = 64; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 64, 160); g.fillStyle = '#9a1a1a'; g.font = 'bold 44px serif'; g.textAlign = 'center'; g.fillText('封', 32, 70); g.fillRect(14, 96, 36, 4); g.fillRect(20, 110, 24, 3); g.fillRect(14, 124, 36, 3);
    tagMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true })); tagMesh.position.set(0, 9, 0.3); scene.add(tagMesh);
    // beast: fan-made code-built rig (game/beastModel.js): huge fox / sand tanuki with poses and swishing tails
    beastG = new THREE.Group(); beastG.position.set(0, 0, -14); scene.add(beastG);
    const model = buildBeast(id); model.root.position.z = model.fox ? -3.5 : -2; beastG.add(model.root); eyes = model.eyes;
    bodyParts = { model, pt, fox: model.fox };
    // mist motes
    const mg = new THREE.BufferGeometry(); const mp = []; for (let i = 0; i < 160; i++) mp.push((Math.random() - 0.5) * 80, Math.random() * 8, (Math.random() - 0.5) * 70); mg.setAttribute('position', new THREE.Float32BufferAttribute(mp, 3));
    mist = new THREE.Points(mg, new THREE.PointsMaterial({ color: 0x9fd0e8, size: 0.35, map: softDot(), transparent: true, depthWrite: false, opacity: 0.5 })); scene.add(mist);
  }
  function buildPlayer() {
    if (playerM) scene.remove(playerM.root);
    playerM = buildCharacter({ ...app.profile.appearance, village: app.profile.village, rogue: app.profile.rogue ? 1 : 0 }, { outline: false }); scene.add(playerM.root);
  }
  function trustOf() { const p = app.profile; return (p.powers.trust && p.powers.trust[R.beast]) || 0; }
  function setTrust(v) { const p = app.profile; p.powers.trust = p.powers.trust || {}; p.powers.trust[R.beast] = Math.max(0, Math.min(100, Math.round(v))); }
  function render() { if (!R.active || !scene) return; app.renderer.render(scene, cam); renderTakeover(); }

  // ---- walking + camera ----
  function solid(x, z, r) { // returns corrected [x, z] against the cage (closed gate) and realm walls
    x = Math.max(-38, Math.min(38, x)); z = Math.max(-32, Math.min(40, z));
    const gateClear = R.gateOpen > 0.6 && Math.abs(x) < 4.2;
    if (!gateClear && Math.abs(z) < r + 0.4 && Math.abs(x) < 18.5) z = z >= 0 ? r + 0.4 : -(r + 0.4);
    return [x, z];
  }
  function updateWalk(dt, inp) {
    if (inp && !R.talking) { R.camYaw -= inp.look.x * 0.0042 * (app.settings.sensitivity || 1); R.camPitch = Math.max(-1.3, Math.min(1.1, R.camPitch + inp.look.y * 0.0035)); }
    const mx = inp && !R.talking ? inp.move.x : 0, my = inp && !R.talking ? inp.move.y : 0; const ml = Math.min(1, Math.hypot(mx, my));
    const fx = -Math.sin(R.camYaw), fz = -Math.cos(R.camYaw), rx = Math.cos(R.camYaw), rz = -Math.sin(R.camYaw);
    let wx = fx * my + rx * mx, wz = fz * my + rz * mx; const wl = Math.hypot(wx, wz);
    R.speed = 0;
    if (wl > 0.05) { wx /= wl; wz /= wl; const sp = 6.5 * ml; let nx = R.pos.x + wx * sp * dt, nz = R.pos.z + wz * sp * dt; [nx, nz] = solid(nx, nz, 0.5);
      // the beast's body is solid
      const bx = nx - R.beastPos.x, bz = nz - R.beastPos.z, bd = Math.hypot(bx, bz); const br = bodyParts.br || (bodyParts.fox ? 6.5 : 6.2); if (bd < br) { nx = R.beastPos.x + bx / bd * br; nz = R.beastPos.z + bz / bd * br; }
      R.walked += Math.hypot(nx - R.pos.x, nz - R.pos.z); R.speed = Math.hypot(nx - R.pos.x, nz - R.pos.z) / Math.max(dt, 1e-4); R.pos.x = nx; R.pos.z = nz;
      const target = Math.atan2(wx, wz); let dd = target - R.yaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); R.yaw += dd * Math.min(1, dt * 12); }
    playerM.root.position.copy(R.pos); playerM.root.rotation.y = R.yaw; playerM.animate(dt, { speed: R.speed, state: 'idle', t: R.t, grounded: true });
    // follow camera
    // v1.120.24o: near the beast the camera eases back and aims higher; pitching below 0.05 tilts the view up (look up at its head)
    const nb = R.nb = (R.nb || 0) + (Math.max(0, Math.min(1, (34 - R.pos.distanceTo(R.beastPos)) / 18)) - (R.nb || 0)) * Math.min(1, dt * 2), pp = Math.max(0.05, R.camPitch);
    const dist = (unsealed() ? 11 : 8) + nb * 4, cp = Math.cos(pp); const tx = R.pos.x, ty = 1.6 + nb * 2.4, tz = R.pos.z;
    cam.position.set(tx + Math.sin(R.camYaw) * cp * dist, ty + Math.sin(pp) * dist + 0.6 - nb * 1.6, tz + Math.cos(R.camYaw) * cp * dist); cam.lookAt(tx, ty + 0.6, tz); cam.rotateX(pp - R.camPitch);
    if (R.camOverride) { cam.position.set(...R.camOverride.pos); cam.lookAt(...R.camOverride.look); }
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  }
  // ---- the beast: caged idle, or free with real movement (roam / follow / sit) ----
  function updateBeast(dt) {
    const bp = bodyParts; const t = R.t; const tr = trustOf() / 100; const free = unsealed() && R.gateOpen >= 1;
    const toP = Math.hypot(R.pos.x - R.beastPos.x, R.pos.z - R.beastPos.z);
    let moving = 0;
    if (free) {
      R.beastTimer -= dt;
      if (R.beastState === 'caged' || R.beastState === 'emerge') { R.beastState = 'emerge'; R.beastTarget = R.beastTarget || new THREE.Vector3(0, 0, 9); if (Math.hypot(R.beastTarget.x - R.beastPos.x, R.beastTarget.z - R.beastPos.z) < 1.5) { R.beastState = 'roam'; R.beastTimer = 2; R.beastTarget = null; } }
      else if (toP > 22) { R.beastState = 'follow'; }
      else if (R.beastState === 'follow' && toP < 14) { R.beastState = 'sit'; R.beastTimer = 3 + Math.random() * 3; R.beastTarget = null; }
      else if (R.beastState === 'sit' && R.beastTimer <= 0 && Math.random() < 0.3) { R.beastState = 'rest'; R.beastTimer = 5 + Math.random() * 4; }
      else if ((R.beastState === 'sit' || R.beastState === 'roam' || R.beastState === 'rest') && R.beastTimer <= 0) { R.beastState = 'roam'; R.beastTimer = 6 + Math.random() * 5; const a = Math.random() * Math.PI * 2, d = 8 + Math.random() * 10; R.beastTarget = new THREE.Vector3(Math.max(-30, Math.min(30, R.pos.x + Math.cos(a) * d)), 0, Math.max(-24, Math.min(34, R.pos.z + Math.sin(a) * d))); }
      let tgt = R.beastState === 'follow' ? R.pos : R.beastTarget;
      if (tgt) { const dx = tgt.x - R.beastPos.x, dz = tgt.z - R.beastPos.z, d = Math.hypot(dx, dz); const stop = R.beastState === 'follow' ? 13 : 1.2;
        if (d > stop) { const sp = R.beastState === 'follow' ? 6 : R.beastState === 'emerge' ? 4.5 : 3; let nx = R.beastPos.x + dx / d * sp * dt, nz = R.beastPos.z + dz / d * sp * dt; [nx, nz] = solid(nx, nz, 3); R.beastWalked += Math.hypot(nx - R.beastPos.x, nz - R.beastPos.z); R.beastPos.x = nx; R.beastPos.z = nz; moving = sp;
          const ty = Math.atan2(dx, dz); let dd = ty - R.beastYaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); R.beastYaw += dd * Math.min(1, dt * 2.5); }
        else if (R.beastState === 'roam') R.beastTarget = null; }
      if (!moving && toP < 16) { const ty = Math.atan2(R.pos.x - R.beastPos.x, R.pos.z - R.beastPos.z); let dd = ty - R.beastYaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); R.beastYaw += dd * Math.min(1, dt * 1.5); }
      // keep the player out of its body
    }
    R.beastSpeed = moving;
    beastG.position.set(R.beastPos.x, 0, R.beastPos.z); beastG.rotation.y = R.beastYaw;
    // pose: caged = grumpy lying idle; you come close with low trust = it stands up and growls; high trust = sits up to talk.
    // free = walks/follows, sits beside you, lies down when it has roamed a while; fist bump at 100 trust.
    const m = bp.model; let pose = 'lie', rage = 0;
    if (!free) { const dG = Math.hypot(R.pos.x, R.pos.z); if (R.talking) pose = tr >= 0.6 ? 'sit' : 'stand'; else if (dG < 13) { if (tr < 0.6) { pose = 'growl'; rage = 1 - tr; } else pose = 'sit'; } }
    else if (R.beastState === 'sit') pose = 'sit'; else if (R.beastState === 'rest') pose = 'lie'; else pose = 'stand';
    if (R.forcePose) pose = R.forcePose; if (m.bumping) pose = 'bump';
    if (pose === 'growl' && R.lastPose !== 'growl' && R.t - (R.growlT || -9) > 4) { R.growlT = R.t; sfx.growl && sfx.growl(); }
    R.lastPose = pose; R.beastPose = pose; if (!m.bumping) m.setPose(pose);
    const look = Math.atan2(R.pos.x - R.beastPos.x, R.pos.z - R.beastPos.z) - R.beastYaw; const ly = Math.atan2(Math.sin(look), Math.cos(look));
    m.animate(dt, t, { speed: moving, lookYaw: toP < 40 ? ly : 0, rage });
    bp.pt.position.set(R.beastPos.x, 11, R.beastPos.z + 3); bp.pt.intensity = 18 + Math.sin(t * 2) * 4 + rage * 20;
  }
  function fistBump() {
    const m = bodyParts && bodyParts.model; if (!m || m.bumping) return; hideTalk(); R.beastState = 'sit'; R.beastTimer = 6; R.beastTarget = null;
    const ty = Math.atan2(R.pos.x - R.beastPos.x, R.pos.z - R.beastPos.z); R.beastYaw = ty; R.yaw = ty + Math.PI; m.bump(); R.bumps = (R.bumps || 0) + 1;
    setTimeout(() => { sfx.boom && sfx.boom(); bus.emit('toast', { text: `👊 ${BEASTS[R.beast].name}: "Don't make me regret this, partner."`, kind: 'good' }); }, 700);
  }

  function updateGate(dt) {
    if (R.opening) { R.gateOpen = Math.min(1, R.gateOpen + dt / 2.4); if (R.gateOpen >= 1) { R.opening = false; bus.emit('toast', { text: `The gate is open — ${BEASTS[R.beast].name} is free`, kind: 'good' }); } }
    const a = R.gateOpen * 1.75; for (const d of doors) d.rotation.y = d.userData.sx < 0 ? -a : a;
    if (tagMesh) { const k = Math.min(1, R.gateOpen * 3); tagMesh.visible = k < 1; tagMesh.material.opacity = 1 - k; tagMesh.scale.set(1, 1 - k * 0.8, 1); tagMesh.material.color.setRGB(1, 1 - k * 0.6, 1 - k); }
  }
  function update(dt, inp) {
    if (R.active && R.tk) { updateTakeover(dt); if (!R.active) return; }
    if (!R.active || !bodyParts) return; R.t += dt;
    updateGate(dt); updateWalk(dt, inp); updateBeast(dt);
    rings.forEach(r => { const k = (R.t * 0.35 + r.userData.ph) % 1; r.position.set(R.pos.x, 0.02, R.pos.z); r.scale.setScalar(R.speed > 0.5 ? 1 + k * 3 : 0.01); r.material.opacity = 0.45 * (1 - k); });
    if (mist) mist.rotation.y = R.t * 0.01;
    if (rx) rx.tick(dt, R, cam);
    // what can I interact with?
    const tv = trustOf(); const free = unsealed();
    let near = null;
    if (!R.talking) {
      const dGate = Math.hypot(R.pos.x, R.pos.z); const dBeast = Math.hypot(R.pos.x - R.beastPos.x, R.pos.z - R.beastPos.z);
      if (!free && tv >= 100 && dGate < 8 && !R.opening) near = { type: 'unseal', touchLabel: 'Open the gate', icon: '🔓', label: 'Open the gate' };
      else if ((!free && R.pos.z < 9 && Math.abs(R.pos.x) < 19) || (free && dBeast < 12)) near = { type: 'talk', touchLabel: 'Talk', icon: '💬', label: `Talk to ${BEASTS[R.beast].name}` };
    }
    R.near = near; app.realmInteract = near;
    if (inp && inp.pressed.interact && near) { if (near.type === 'unseal') unseal(); else talk(); }
    const k = app.settings.keys;
    const hint = R.talking ? '' : near ? (app.isTouch ? '' : ` · ${(k.interact || 'KeyE').replace('Key', '')}: ${near.label}`) : free ? ` · ${R.beast === 'ninetails' ? 'the fox' : R.beast === 'onetail' ? 'Shukaku' : BEASTS[R.beast].name} walks with you` : ' · walk to the cage and talk';
    const it = `${BEASTS[R.beast].name} · trust ${tv}/100${free ? ' · FREE' : ''}`; const txt = it + hint;
    if (info.dataset.k !== txt) { info.dataset.k = txt; clear(info).append(...[h('b', {}, it), hint ? h('span', {}, hint) : null].filter(Boolean)); }
  }
  function show(html) { ui.style.display = 'block'; clear(ui).append(...html); }
  function hideTalk() { markClosed(); ui.style.display = 'none'; R.talking = false; R.mode = 'walk'; app.input.enabled = true; document.body.classList.remove('realmTalk'); }
  function meter() { const tv = trustOf(); return h('div', { class: 'rTrust' }, h('span', {}, `Trust ${tv}/100`), h('div', { class: 'bar' }, h('i', { style: { transform: `scaleX(${tv / 100})` } })), h('small', { class: 'muted' }, [...TRUST_TIERS, [100, R.beast === 'ninetails' ? 'Open the gate: unseal the beast (KCM 2, SO6P, Baryon)' : 'Open the gate: unseal the beast and become true partners']].map(([n, l]) => `${tv >= n ? '✔' : '·'} ${n}: ${l}`).join('   '))); }
  const walkBtn = () => h('button', { class: 'btn small', id: 'realmWalk', onclick: () => hideTalk() }, 'Keep walking');
  const leave = (primary) => h('button', { class: 'btn small' + (primary ? ' primary' : ''), id: 'realmLeave', onclick: () => exit() }, 'Leave the realm (Esc)');
  function talk() {
    const p = app.profile; const wait = Math.ceil((p.realm.next || 0) - p.playSeconds);
    R.talking = true; R.mode = 'talk'; app.input.enabled = false; document.body.classList.add('realmTalk'); R.step = 0; R.gained = 0; app.realmInteract = null;
    if (wait > 0 && !R.forceTalk && !p.godmode) { R.step = 3; show([h('div', { class: 'rWho' }, BEASTS[R.beast].name), h('p', { class: 'rLine', id: 'realmLine' }, unsealed() ? `(It stretches and yawns.) We already talked, partner. (Come back in ${wait}s.)` : `(It turns its back on you.) …Leave me be. (Come back in ${wait}s.)`), meter(), h('div', { class: 'rRow' }, (unsealed() && trustOf() >= 100 ? h('button', { class: 'btn primary', id: 'realmBump', onclick: () => fistBump() }, '👊 Fist bump') : null), walkBtn(), leave(true))]); return; }
    R.forceTalk = false; speak();
  }
  function speak() {
    const b = BEASTS[R.beast]; const pool = TALK[R.beast] || TALK.ninetails; const p = app.profile;
    if (R.step >= 3) return finish();
    const [line, choices] = pool[(p.realm.visits * 3 + R.step) % pool.length]; R.lastLine = line;
    show([h('div', { class: 'rWho' }, b.name), h('p', { class: 'rLine', id: 'realmLine' }, line), h('div', { class: 'rChoices' }, choices.map(([text, d], i) => h('button', { class: 'btn', 'data-choice': i, onclick: () => choose(d) }, h('b', { class: 'rKey' }, `${i + 1}`), ` · ${text}`))), meter(),
      h('div', { class: 'rRow' }, walkBtn(), h('button', { class: 'btn small rLeave', id: 'realmLeave', onclick: () => exit() }, 'Leave the realm (Esc)'))]);
  }
  function choose(d) {
    const before = trustOf(); setTrust(before + d); R.gained += d; R.step++; d < 0 ? sfx.growl() : sfx.ui();
    const after = trustOf(); for (const [n, l] of TRUST_TIERS) if (before < n && after >= n) bus.emit('toast', { text: `Beast trust ${n}: ${l}`, kind: 'good' });
    if (before < 100 && after >= 100) bus.emit('toast', { text: 'Trust 100 — you can open the gate', kind: 'good' });
    app.saveNow(false); speak();
  }
  function finish() {
    const p = app.profile; const tv = trustOf(); p.realm.visits++; p.realm.next = p.playSeconds + REALM_COOLDOWN;
    if (tv >= 30) p.powers.sync = Math.min(100, (p.powers.sync || 0) + 20);
    app.saveNow(false);
    const canOpen = tv >= 100 && !unsealed();
    show([h('div', { class: 'rWho' }, BEASTS[R.beast].name), h('p', { class: 'rLine', id: 'realmLine' }, unsealed() ? 'Heh. Not bad, partner. Let\'s go.' : canOpen ? 'You keep your word. …Fine. Open the gate, and we fight as one.' : tv >= 60 ? close.high : tv >= 30 ? close.mid : close.low), meter(),
      h('p', { class: 'muted' }, `This visit: ${R.gained >= 0 ? '+' : ''}${R.gained} trust${tv >= 30 ? ' · +20 beast sync when you leave' : ''}. The beast will talk again in ${REALM_COOLDOWN}s of play.`),
      h('div', { class: 'rRow' }, canOpen ? h('button', { class: 'btn primary', id: 'realmUnseal', onclick: () => { hideTalk(); unseal(); } }, '🔓 Open the gate') : null, (unsealed() && trustOf() >= 100 ? h('button', { class: 'btn primary', id: 'realmBump', onclick: () => fistBump() }, '👊 Fist bump') : null), walkBtn(), leave(!canOpen))]);
  }
  function unseal() {
    const p = app.profile; if (trustOf() < 100 && !p.godmode) { bus.emit('toast', { text: 'The seal holds — you need 100 trust', kind: 'warn' }); return false; }
    if (unsealed()) return false;
    p.powers.unsealed = p.powers.unsealed || {}; p.powers.unsealed[R.beast] = true; setTrust(100); app.saveNow(false);
    R.opening = true; R.beastState = 'emerge'; R.beastTarget = new THREE.Vector3(0, 0, 9); sfx.realmEnter(); sfx.spiral && sfx.spiral();
    bus.emit('toast', { text: 'You tear the seal away…', kind: 'good' }); bus.emit('beastUnsealed', { beast: R.beast });
    return true;
  }

  // ---- v1.122 BEAST TAKEOVER (Trae, Nov 12): enter the realm with low beast sync and the beast may seize your body.
  // You are stuck in the realm and watch your body rampage in the world through a window, until you win it back (timer runs out).
  const TK_SYNC = 40; // below this sync there is a chance
  const tkWin = h('div', { id: 'realmTakeover', style: 'position:fixed;right:12px;top:96px;width:38vw;max-width:440px;aspect-ratio:16/10;border:3px solid #ff3a2a;border-radius:12px;box-shadow:0 0 24px rgba(255,40,20,.6);z-index:40;pointer-events:none;display:none' },
    h('div', { id: 'realmTkLbl', style: 'position:absolute;left:0;right:0;top:-30px;text-align:center;color:#fff;font:700 14px system-ui;text-shadow:0 1px 4px #000' }, ''));
  document.body.append(tkWin);
  function takeoverRoll(p) { const sync = Math.max(0, Number(p.powers.sync) || 0); if (sync >= TK_SYNC) return false; const chance = 0.25 + 0.5 * (1 - sync / TK_SYNC); return Math.random() < chance; }
  function startTakeover() { const g = app.game, b = BEASTS[R.beast]; R.tk = { t: 30, ang: Math.random() * 6.28, turn: 0, hitT: 0.6 };
    try { g.powers.enterForm('v1', true, true); g.powers.setForm('v1', Math.min(7, b.tails || 1)); } catch (e) {}
    tkWin.style.display = 'block'; bus.emit('toast', { text: `⚠ Your sync is too low! ${b.name} has taken over your body!`, kind: 'warn' }); try { sfx.boom && sfx.boom(); } catch (e) {} }
  function endTakeover(quiet) { if (!R.tk) return; R.tk = null; tkWin.style.display = 'none'; try { app.game.powers.endForm(true); } catch (e) {} if (!quiet) bus.emit('toast', { text: 'You fought your way back. Your body is yours again. Raise your beast sync so it can\u2019t happen again.', kind: 'good' }); }
  function updateTakeover(dt) { const T = R.tk; if (!T) return; const g = app.game, pl = g.player; T.t -= dt;
    const lbl = document.getElementById('realmTkLbl'); if (lbl) lbl.textContent = `👁 ${BEASTS[R.beast].name} controls your body · ${Math.max(0, Math.ceil(T.t))}s`;
    if (T.t <= 0 || !pl || pl.dead) { endTakeover(); exit(); return; }
    // steer: charge the nearest enemy, else wander
    let tgt = null, bd = 45; for (const e of g.enemies) { if (e.dead || e.isDummy) continue; const d = Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z); if (d < bd) { bd = d; tgt = e; } }
    T.turn -= dt; if (tgt) T.ang = Math.atan2(tgt.pos.x - pl.pos.x, tgt.pos.z - pl.pos.z); else if (T.turn <= 0) { T.turn = 1.5 + Math.random() * 2; T.ang += (Math.random() - 0.5) * 2.4; }
    const sp = 11; if (!tgt || bd > 3) { pl.pos.x += Math.sin(T.ang) * sp * dt; pl.pos.z += Math.cos(T.ang) * sp * dt; } pl.yaw = T.ang;
    T.hitT -= dt; if (T.hitT <= 0) { T.hitT = 0.9; const c = pl.pos; try { g.fx.fire && g.fx.fire(c, 14); g.shake(0.25); aoe(g, c, 5.5, 'player', (e) => applyHit(g, e, { dmg: 40 + (app.profile.level || 1) * 2, from: pl, knock: 14, kind: 'jutsu', launch: 5, ignoreBlock: true })); } catch (e) {} }
    try { g.update(dt, { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, zoom: 0, held: {}, pressed: {} }); } catch (e) {}
  }
  function renderTakeover() { if (!R.tk) return; const g = app.game, r = app.renderer; const rc = tkWin.getBoundingClientRect(); const H = innerHeight;
    const cam = g.camera, oa = cam.aspect; cam.aspect = rc.width / rc.height; cam.updateProjectionMatrix();
    r.setScissorTest(true); r.setScissor(rc.left, H - rc.bottom, rc.width, rc.height); r.setViewport(rc.left, H - rc.bottom, rc.width, rc.height); r.render(g.scene, cam);
    r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight); cam.aspect = oa; cam.updateProjectionMatrix(); }
  function enter(force) {
    const p = app.profile, g = app.game; if (!p || !g.player || R.active) return false;
    const id = p.powers.beast; if (!id || !BEASTS[id] || BEASTS[id].wave !== 1) { bus.emit('toast', { text: 'No tailed beast is sealed inside you', kind: 'warn' }); return false; }
    R.beast = id; R.step = 0; R.gained = 0; R.t = 0; R.forceTalk = !!force; R.talking = false; R.mode = 'walk';
    if (built !== id || (RX && !rx)) build(id); else if (rx) rx.act(1);
    buildPlayer();
    R.pos.set(0, 0, 20); R.yaw = Math.PI; R.camYaw = 0; R.camPitch = 0.3; R.walked = 0; R.beastWalked = 0;
    const free = !!(p.powers.unsealed && p.powers.unsealed[id]); R.gateOpen = free ? 1 : 0; R.opening = false;
    if (free) { R.beastPos.set(6, 0, 8); R.beastState = 'roam'; R.beastTimer = 2; R.beastTarget = null; R.beastYaw = Math.PI; } else { R.beastPos.set(0, 0, -14); R.beastState = 'caged'; R.beastYaw = 0; }
    R.active = true; app.realmOpen = true; app.input.enabled = true; app.input.releaseLock(); app.hud.show(false);
    document.body.classList.add('realmMode'); top.classList.add('show'); ui.style.display = 'none';
    fade.classList.add('on'); const fo = () => fade.classList.remove('on'); if (RX) setTimeout(fo, 450); else { setTimeout(fo, 2500); rxLoad().then(() => { if (RX && R.active && R.beast === id && !rx) { build(id); buildPlayer(); } fo(); }); } sfx.realmEnter();
    if (app.powersHud) app.powersHud.close();
    if (!force && takeoverRoll(p)) { startTakeover(); return true; } // v1.122: low sync, the beast seizes your body
    talk(); // the beast speaks as you arrive; "Keep walking" closes the dialogue and you can explore
    return true;
  }
  function exit() {
    if (!R.active) return; if (R.tk && R.tk.t > 0) { bus.emit('toast', { text: `You can’t leave! ${BEASTS[R.beast].name} has your body (${Math.ceil(R.tk.t)}s)`, kind: 'warn' }); return; } markClosed(); fade.classList.add('on'); if (rx) rx.act(0);
    setTimeout(() => { R.active = false; R.talking = false; app.realmOpen = false; app.realmInteract = null; ui.style.display = 'none'; top.classList.remove('show'); document.body.classList.remove('realmMode', 'realmTalk'); app.input.enabled = !app.menuOpen; app.hud.show(true); if (app.touchUi) app.touchUi.show(app.isTouch); fade.classList.remove('on'); bus.emit('toast', { text: 'You return to the world' }); }, 300);
  }
  return { get active() { return R.active; }, get takeover() { return R.tk ? Math.ceil(R.tk.t) : 0; }, forceTakeover: () => { if (R.active && !R.tk) startTakeover(); }, enter, exit, update, render, unseal, talk, fistBump, get model() { return bodyParts && bodyParts.model; }, trust: trustOf, setTrust: (v) => { setTrust(v); }, state: R };
}

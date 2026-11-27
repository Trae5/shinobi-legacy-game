// App controller: screens, game loop, saving. Glue between gameplay (game/, core/) and UI (ui/).
import './core/wipe.js';
import * as THREE from 'three';
import { Game } from './game/game.js'; import { createPerf, wantAA } from './game/perf.js'; // v1.120.9 performance pass
import { Input } from './game/input.js';
import { initAudio, setAudioSettings, sfx } from './game/audio.js';
import { createMusic } from './game/music.js';
import * as S from './core/state.js';
import { bus } from './core/events.js';
import { mainMenu, creator, slotPicker, getPending, credits } from './ui/screens.js';
import { createHud } from './ui/hud.js';
import { openGameMenu, openShop } from './ui/panels.js';
import { applyHud } from './ui/settingsView.js';
import { createTouch } from './ui/touch.js';
import { $ } from './ui/dom.js';
import { createAdmin } from './ui/admin.js';
import { createPowersHud } from './ui/powersHud.js';
import { createRinHud } from './ui/rinHud.js';
import { initElementRoll } from './ui/elementRollView.js'; // v1.120 element roll (rank-up Element Spin)
import { createWheel } from './ui/menuWheel.js'; // v1.117.x: Trae's two-ring menu wheel (replaces the v1.114 ring)
import { createAchievementsUi } from './ui/achievementsUi.js';
import { createProgressCards } from './ui/progressUi.js';
import { createInnerRealm } from './game/innerRealm.js';
import * as ROLL from './core/roll.js';
import { VERSION } from './core/version.js';
import { applyHit } from './game/combat.js';
import { STAT_CAPS } from './core/caps.js';
import { playIntro, introWanted, preloadIntro } from './ui/intro.js';
import { playSpawnCine, cineWanted } from './ui/spawnCine.js';
import { playVexSpeech, vexSpeechWanted } from './ui/vexSpeech.js';
import { maybeShowUpdateLog, ULOG_ALL, isBw } from './ui/updateLog.js'; import { enterBw, curWorld } from './bw/host.js'; import { wGate } from './core/world.js'; import { playRyukami, ryukamiWanted } from './ui/ryukamiCine.js';

const isTouch = (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) && navigator.maxTouchPoints > 0;
const settings = S.loadSettings(); applyHud(settings);
document.body.classList.toggle('classicMenu', settings.menuStyle === 'classic'); // v1.101 menu style setting
const effQuality = () => settings.quality === 'auto' ? (isTouch ? 'low' : 'high') : settings.quality === 'medium' ? 'high' : settings.quality; // Medium = the High build with lighter live knobs (game/perf.js)

function boot() {
  const canvas = $('#game');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: wantAA(settings, isTouch), powerPreference: 'high-performance' }); }
  catch (e) { $('#loading .tag').textContent = 'Your browser could not start WebGL, which this game needs. Try another browser or enable hardware acceleration.'; return; }
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const game = new Game(renderer);
  const input = new Input(canvas, () => settings.keys); input.isTouch = isTouch;
  const app = window.SL = { caps: STAT_CAPS, applyHit: (t, hit) => applyHit(game, t, hit), settings, input, game, renderer, isTouch, playing: false, menuOpen: false, profile: null, currentInteract: null };
  app.bwm = { L: ULOG_ALL, w: isBw, s: () => openShop(app), c: credits, p: S.load }; // v1.120.30t Bleach world menu (bwmenu.js on the assets host): the real update log (Bleach lines), shop, credits and save it shows
  let quality = effQuality(); const perf = app.perf = createPerf(app);
  function applyPixelRatio() { const cap = perf.prCap(); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, cap) * (settings.resScale || 1)); renderer.setSize(innerWidth, innerHeight, false); game.resize(innerWidth, innerHeight); }
  applyPixelRatio(); game.drawDistance = isTouch && settings.quality === 'auto' ? Math.min(settings.drawDistance, 120) : settings.drawDistance;
  const save = S.load();
  game.buildScene(save ? S.curVillage(save) : 'leaf', quality);
  const hud = createHud(app); app.hud = hud; const touch = createTouch(app); app.touchUi = touch; const powersHud = app.powersHud = createPowersHud(app); const rinHud = createRinHud(app); initElementRoll(app); app.wheel = createWheel(app); app.achievements = createAchievementsUi(app); createProgressCards(app);
  const realm = app.realm = createInnerRealm(app); game.onRealmKey = () => wGate() && realm.enter();
  // clan roll API (odds + simulation are public; forcing a result is only for the owner panel and automated tests)
  app.roll = { odds: ROLL.odds, simulate: ROLL.simulate, rollClan: ROLL.rollClan, force: (id) => { if (navigator.webdriver || (app.admin && app.admin.unlocked)) { ROLL.forceNext(id); return true; } return false; } };
  setAudioSettings(settings); app.music = createMusic(app);
  const unlockAudio = () => { initAudio(); setAudioSettings(settings); }; addEventListener('pointerdown', unlockAudio); addEventListener('keydown', unlockAudio);

  bus.on('settings', s => {
    setAudioSettings(s); game.drawDistance = s.drawDistance; perf.setMode(s.quality);
    const q = effQuality(); if (q !== quality) { quality = q; applyPixelRatio(); game.rebuild(q); } else if (s.resScale !== app.rs) applyPixelRatio(); app.rs = s.resScale;
  });
  function showMenu() { app.playing = false; hud.show(false); touch.show(false); input.releaseLock(); if (getPending()) { openCreator(); return; } mainMenu({ onPlay: play, onCreate: () => openCreator(), settings, input }); }
  function play() { const s = S.load(); if (s) { startGame(s, { cine: true }); return; } if (S.listSlots().some(Boolean)) slotPicker({ mode: 'play', onPick: (i, how) => (how === 'new' ? openCreator() : play()) }); else openCreator(); }
  function openCreator() {
    const mm = $('#mainMenu'); if (mm) mm.remove();
    creator({ mode: 'new', onBack: showMenu, onDone: st => { const p = S.newPlayer(st); S.save(p); startGame(p, { cine: true }); { const fire = () => bus.emit('toast', { text: `Welcome to the ${p.village === 'leaf' ? 'Hidden Leaf' : p.village === 'sand' ? 'Hidden Sand' : p.village === 'mist' ? 'Hidden Mist' : p.village === 'cloud' ? 'Hidden Cloud' : 'Hidden Stone'}, ${p.name}. Visit the Mission Board!`, kind: 'good' }); if (app.cineActive) { const w = setInterval(() => { if (!app.cineActive) { clearInterval(w); setTimeout(fire, 400); } }, 200); } else fire(); } } });
  }
  function startGame(p, opts = {}) {
    if (app.bw && app.bw.active) app.bw.exit(1); if (opts.cine && curWorld() === 'bleach') { opts = {}; setTimeout(() => enterBw(app), 0); } // v1.120.24g Choose World
    const mm = $('#mainMenu'); if (mm) mm.remove();
    if (game.villageId !== S.curVillage(p) || game.quality !== quality) game.buildScene(S.curVillage(p), quality);
    app.profile = p; game.spawnPlayer(p); app.playing = true; app.menuOpen = false;
    if (p.gearRefund) { const n = p.gearRefund; delete p.gearRefund; S.save(p); setTimeout(() => bus.emit('toast', { text: n > 0 ? `🧹 Some old gear was retired — refunded ${n.toLocaleString()} ryo` : '🧹 Some old gear was retired — your kunai is now the 3D Field Kunai', kind: 'good' }), 2500); } // v1.120.17
    if (opts.cine && cineWanted(settings)) {
      // v1.101 Play cinematic: HUD + controls come in after it
      hud.show(false); touch.show(false); input.enabled = false; input.releaseLock(); document.body.classList.add('cineOn');
      playSpawnCine(app, () => { document.body.classList.remove('cineOn'); if (!app.playing) return; hud.show(true); touch.show(isTouch); input.enabled = true; vexOnce(); });
      return;
    }
    hud.show(true); touch.show(isTouch); input.enabled = true; if (opts.cine) vexOnce();
    if (p.restoredFromBackup) { delete p.restoredFromBackup; setTimeout(() => bus.emit('toast', { text: '🛡 Your last save could not be read, so your backup save was loaded.', kind: 'warn' }), 1500); }
  }
  // v1.117.1 Vex speech: once per device, the first time you land in the world after pressing Play (controls wait until it ends or is skipped)
  function vexOnce() { if (!vexSpeechWanted()) return; app.vexSpeaking = true; input.enabled = false; input.releaseLock(); playVexSpeech().then(() => { app.vexSpeaking = false; if (app.playing && !app.cineActive) input.enabled = true; }); }
  app.replayVexSpeech = () => { const ms = document.querySelector('.modal.show'); if (ms && ms.close) ms.close(); playVexSpeech(); };
  app.autosave = () => { if (app.playing && app.profile) app.saveNow(false); };
  app.saveNow = (manual) => { const p = app.profile, pl = game.player; if (!p || !pl) return; if (!pl.dead) p.pos = { x: pl.pos.x, z: pl.pos.z, yaw: pl.yaw }; const ok = S.save(p); if (manual) { bus.emit('toast', { text: ok ? 'Game saved' : 'Could not save (storage blocked)', kind: ok ? 'good' : 'warn' }); ok ? sfx.coin() : sfx.error(); } return ok; };
  app.reloadSave = () => { const s = S.load(); if (!s) { bus.emit('toast', { text: 'No save found', kind: 'warn' }); return; } closeAll(); startGame(s); bus.emit('toast', { text: 'Save loaded', kind: 'good' }); };
  app.quitToMenu = () => { if (app.cineActive && app.cine) app.cine.end(); app.saveNow(false); closeAll(); if (game.player) { game.player.remove(); game.player = null; } showMenu(); };
  app.editLook = () => {
    closeAll(); app.playing = false; hud.show(false); touch.show(false); input.releaseLock();
    const p = app.profile; const keep = { hp: game.player.hp, chakra: game.player.chakra, stamina: game.player.stamina, cool: game.player.cool };
    creator({ mode: 'edit', initial: { name: p.name, clan: p.clan, village: p.village, appearance: p.appearance }, onBack: () => startGame(p),
      onDone: st => { p.appearance = st.appearance; p.pos = { x: game.player.pos.x, z: game.player.pos.z, yaw: game.player.yaw }; startGame(p); Object.assign(game.player, keep); S.save(p); bus.emit('toast', { text: 'New look saved', kind: 'good' }); } });
  };
  function closeAll() { for (const id of ['gameMenu', 'shopModal', 'slotModal']) { const m = $('#' + id); if (m) m.remove(); } if (hud.dialogOpen) hud.closeDialog(); app.menuOpen = false; input.enabled = true; }
  app.openMenu = (tab, opts) => { if (!opts && app.soloPick) opts = { solo: true }; // v1.118.3: a wheel pick opens only that panel (opts.solo)
    if (app.admin && app.admin.isOpen()) app.admin.close();
    if (tab === 'menu') tab = 'inventory';
    if (!app.playing) return; if (hud.dialogOpen) hud.closeDialog();
    const existing = $('#gameMenu.show'); if (existing && !!existing.solo === !!(opts && opts.solo)) { existing.go(tab); return; } if (existing) existing.remove();
    const sm = $('#shopModal'); if (sm) sm.remove();
    app.menuOpen = true; input.enabled = false; input.releaseLock(); sfx.ui(); openGameMenu(app, tab, opts);
  };
  app.closeMenu = () => { app.menuOpen = false; input.enabled = true; for (const id of ['gameMenu', 'shopModal', 'slotModal']) { const m = $('#' + id); if (m) setTimeout(() => m.remove(), 0); } if (game.player) game.player.refreshStats(false); };
  input.onUi(a => {
    const ms = $('.modal.show');
    if (app.bw && app.bw.active) { app.bw.ui(a); return; }
    if (realm.active) { if (a === 'escape') realm.exit(); return; }
    if (app.inside && app.inside.active) { if (a === 'escape') app.inside.esc(); return; } // v1.120.12 building interiors
    if (app.admin && app.admin.isOpen()) { if (a === 'escape') app.admin.close(); return; }
    if (a === 'escape') { if ($('#adminGate')) { $('#adminGate').remove(); input.enabled = !app.menuOpen; return; } if (ms && ms.close) ms.close(); else if (hud.dialogOpen) hud.closeDialog(); else if (app.playing) app.openMenu('inventory'); return; }
    if (!app.playing) { if (ms && ms.close && a === 'menu') ms.close(); return; }
    if (a === 'menu') { const gm = $('#gameMenu.show'); if (gm) gm.close(); else if (ms && ms.close) ms.close(); else app.openMenu('inventory'); return; }
    const gm = $('#gameMenu.show'); if (gm) { const cur = gm.querySelector('.tabs .on'); if (cur && cur.dataset.tab === a) gm.close(); else gm.go(a); return; }
    app.openMenu(a);
  });
  function kushiroExtra() { // v1.117.4b: Kushiro starts the Sealed Beast trial (before this, nothing he said started it)
    const p = app.profile; const st = S.missionStatus(p, S.missionById('sealedbeast')); if (st !== 'available' && st !== 'active') return undefined;
    const b = document.createElement('button'); b.className = 'btn small primary'; b.id = 'dlgSealedBeast';
    b.textContent = st === 'available' ? '🐉 Begin the Sealed Beast trial' : (p.sb && p.sb.beast ? '🐉 The Sealed Beast trial' : '🐉 Choose your beast');
    b.onclick = () => { sfx.ui(); if (S.missionStatus(p, S.missionById('sealedbeast')) === 'available') S.acceptMission(p, 'sealedbeast'); app.autosave(); app.openMenu('beast'); };
    return [b]; }
  function handleInteract() {
    const t = game.interact(); if (!t) return;
    if (t.type === 'herb') return;
    sfx.ui();
    if (t.type === 'shop') { app.menuOpen = true; input.enabled = false; input.releaseLock(); openShop(app); return; }
    if (t.type === 'missions') { app.openMenu('missions'); if (t.npc) bus.emit('toast', { text: `${t.npc.def.name}: "${t.npc.nextLine()}"` }); return; }
    if (t.type === 'npc') { input.releaseLock(); hud.openDialog(t.npc, t.npc.vxExtra ? t.npc.vxExtra() : t.npc.def.id === 'kushiro' ? kushiroExtra() : undefined); } // 1.2: village NPCs add their own buttons
  }
  app.startGame = startGame; app.admin = createAdmin(app);
  setInterval(() => app.autosave(), 30000);
  addEventListener('visibilitychange', () => { if (document.hidden && !window.__slNoSave) app.autosave(); });
  addEventListener('beforeunload', () => { if (!window.__slNoSave) app.autosave(); });
  window.__slOnUpdate = () => { if (!window.__slNoSave) app.autosave(); }; // v1.116: save before an update refresh
  import('./ui/serverAdmin.js').then(m => m.watchServer()).catch(() => {});
  const onResize = () => applyPixelRatio(); addEventListener('resize', onResize); addEventListener('orientationchange', () => setTimeout(onResize, 200));

  // ---- main loop ----
  const clock = new THREE.Clock(); let fpsAcc = 0, fpsN = 0; app.fps = 60;
  function frame() {
    requestAnimationFrame(frame);
    if (app.introActive) { clock.getDelta(); return; }
    const dt = Math.min(0.05, clock.getDelta()); fpsAcc += dt; fpsN++; if (fpsAcc > 1) { app.fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
    if (app.playing && app.cineActive) { const ci = input.frame(); ci.sens = settings.sensitivity; game.update(dt, ci); app.cine.update(dt); perf.frame(dt); game.render(); return; }
    if (app.playing && app.inside && app.inside.active) { const bi = input.frame(); bi.sens = settings.sensitivity; app.inside.update(dt, bi); app.inside.render(); touch.update(); return; } // v1.120.12
    if (app.playing && app.bw && app.bw.active) { app.bw.frame(dt); return; } // v1.120.24g Bleach world
    if (app.playing && realm.active) { const rin = input.frame(); rin.sens = settings.sensitivity; realm.update(dt, rin); realm.render(); touch.update(); return; }
    if (app.playing) {
      const inp = input.frame(); inp.sens = settings.sensitivity; inp.invertY = settings.invertY;
      if (!app.menuOpen) {
        if (inp.pressed.interact && !hud.dialogOpen) handleInteract();
        game.update(app.wheelOpen ? dt * 0.2 : dt, inp);
      }
      hud.update(dt); touch.update(); powersHud.update(); rinHud.update();
    } else if (!$('#creator')) { game.updateMenu(dt); }
    if (!$('#creator')) { perf.frame(dt); game.render(); }
  }
  console.log(`Shinobi Legacy ${VERSION}`); app.version = VERSION;
  app.travel = (id) => { const p = app.profile; if (!p || !app.game.player) return; p.at = id; p.pos = null; S.save(p); startGame(p); bus.emit('toast', { text: `Arrived in the ${({ leaf: 'Hidden Leaf', sand: 'Hidden Sand', mist: 'Hidden Mist', cloud: 'Hidden Cloud', stone: 'Hidden Stone' })[id]} Village`, kind: 'good' }); };
  if (game.ow && game.ow.on) { const classic = app.travel; app.travel = (id) => { const p = app.profile; if (!p || !game.player) return; if (!game.ow.travel(app, id)) return classic(id); S.save(p); bus.emit('toast', { text: `Arrived at the ${({ leaf: 'Hidden Leaf', sand: 'Hidden Sand', mist: 'Hidden Mist', cloud: 'Hidden Cloud', stone: 'Hidden Stone' })[id]} Village`, kind: 'good' }); }; } // 1.2 open world: travel = fast travel across the one world
  app.replayIntro = () => { const ms = document.querySelector('.modal.show'); if (ms && ms.close) ms.close(); playIntro(app, () => {}); };
  $('#loading').remove();
  app.replayRyukami = () => { const ms = document.querySelector('.modal.show'); if (ms && ms.close) ms.close(); playRyukami(app); };
  const afterIntro = () => { if (ryukamiWanted()) playRyukami(app, maybeShowUpdateLog); else maybeShowUpdateLog(); }; // v1.116: the Ryukami reveal plays once, after the intro and before the menu
  showMenu(); if (introWanted(settings)) /* v1.120.16: the new in-engine intro cinematic v4 (src/intro/cine.js, lazy) plays once per session */ playIntro(app, afterIntro); else afterIntro(); frame(); // C11: the original in-engine intro is back (Trae, Nov 11 8:41 AM: "remove the intro and bring back the old one")
}
try { boot(); } catch (e) { console.error(e); const l = document.querySelector('#loading .tag'); if (l) l.textContent = 'Something went wrong starting the game: ' + e.message; }

// v1.116 multiplayer upgrade: the multiplayer code (live sync, chat, duels, parties, profiles, live power visuals, cloud saves)
// is its own small download (site/mpx.js, built from src/mpx/) that loads after you enter the world. This stub hands it the pieces it needs.
import { Vector3, Group, Mesh, SphereGeometry, RingGeometry, CylinderGeometry, MeshBasicMaterial, Color, AdditiveBlending, DoubleSide } from 'three';
import { buildCharacter } from './character.js';
import { textSprite, softDot } from './gfx.js';
import { CLANS, JUTSU, BEASTS, RANKS, ELEMENTS } from '../core/data.js';
import { h, $ } from '../ui/dom.js';
import { summary } from '../core/progress.js';
import { bus } from '../core/events.js';
import { sfx } from './audio.js';
import { Fighter } from './fighter.js';
import { Powers } from './powers.js';
import { RinPowers } from './rinPowers.js'; // MP upgrade: other players' Rin origin aura
import { CelPowers } from './celPowers.js';
import { buildBeast } from './beastModel.js';
import { FB, makeFullBeast, loadBx, lowGfx, fzRemote } from './fullBeast.js';
import { susRemote, susRemoteEnd, susTearRemote, susMoveRemote } from './susHost.js'; // v1.117.x other players' Susanoo
import { eyeStage, rankOf, onKill, addXp, slotKey, currentSlot, SLOT_COUNT, rebLabel } from '../core/state.js';
import { bountyKill } from '../core/bounties.js';
import { ACHIEVEMENTS } from '../core/achievements.js';
import { createAdminOps } from './adminOps.js';
import { runCommand } from './adminConsole.js';

export const MP_URL = (typeof location !== 'undefined' && /shinobi-pubtest/.test(location.hostname)) ? 'https://shinobi-testserver.sites.tab.bot' : 'https://shinobi-server.sites.tab.bot'; /* test copy uses its own server (Trae, Nov 10) */
// v1.123.2t owner edits from the God Mode Online tab (Trae, Nov 12: "edit other player stats"): the server relays only whitelisted commands sent with the owner code
const REMOTE_OK = new Set(["setstat", "stat", "setlevel", "level", "setchakra", "givejutsu", "givebloodline", "bloodline", "givesharingan", "sharingan", "givemangekyo", "giverinnegan", "rinnegan", "givebyakugan", "byakugan", "givetailedbeast", "givebeast", "givesagemode", "sagemode", "givegates", "gates", "giveitem", "item", "givespin", "spins", "godmode", "god", "teleport", "tp", "village", "travel", "unlockall", "grantforms", "trust", "save", "heal", "setclan", "clan", "setrank", "rank", "settitle", "title", "setname", "rename", "setsync", "sync", "unsealbeast", "elementlv", "element", "setrebirth", "rebirth"]);
let rops = null;
function remoteAdmin(line) { const app = window.SL; if (!app || !app.profile) return 'not in game'; const w = String(line || '').trim().replace(/^\//, '').split(/\s+/)[0].toLowerCase(); if (!REMOTE_OK.has(w)) return 'blocked';
  if (w === 'heal') { const pl = app.game && app.game.player; if (pl) { pl.hp = pl.maxHp; if ('chakra' in pl) pl.chakra = pl.maxChakra; if ('stamina' in pl) pl.stamina = pl.maxStamina; bus.emit('stats'); } return 'healed'; }
  rops = rops || createAdminOps(app); const r = runCommand(rops, line); if (r && r.confirm) return 'skipped (needs a confirm)'; rops.save(); return String(r && r.out || 'done'); }
const deps = () => ({ MP_URL, remoteAdmin, V3: Vector3, Group, Mesh, Sphere: SphereGeometry, Ring: RingGeometry, Cyl: CylinderGeometry, MBM: MeshBasicMaterial, Color, ADD: AdditiveBlending, DS: DoubleSide,
  buildCharacter, textSprite, softDot, CLANS, JUTSU, h, $, summary, bus, sfx, Fighter, Powers, CelPowers, buildBeast, FB, makeFullBeast, loadBx, lowGfx, fzRemote, eyeStage, rankOf, onKill, addXp, slotKey, currentSlot, SLOT_COUNT, bountyKill, achTotal: ACHIEVEMENTS.length, susRemote, susRemoteEnd, susTearRemote, susMoveRemote, BEASTS, RANKS, ELEMENTS, rebLabel, RinPowers });
let mod = null, loading = null;
export function loadMpx() {
  if (mod) return Promise.resolve(mod);
  if (!loading) loading = import(new URL('mpx.js' + new URL(import.meta.url).search, import.meta.url).href).then(m => { m.init(deps()); mod = m; return m; }).catch(e => { loading = null; throw e; });
  return loading;
}
export class Multiplayer {
  constructor(game) { this.game = game; this.remotes = new Map(); this.real = null; this.t = 0; }
  update(dt) { if (this.real) return this.real.update(dt); if (!(window.SL && window.SL.playing && this.game.player)) return; this.t -= dt; if (this.t > 0) return; this.t = 5;
    loadMpx().then(m => { if (!this.real) { this.real = m.boot(deps(), this.game); this.game.mp = this.real; } }).catch(() => {}); }
  clear() { if (this.real) this.real.clear(); }
}

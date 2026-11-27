// Owner console: parses /commands into admin operations.
import { JUTSU, ITEMS, DOJUTSU, BEASTS, NPCS } from '../core/data.js';
import { SPOTS } from './adminOps.js';
import { save as saveProf, rebLabel } from '../core/state.js';

export const COMMANDS = [
  ['/help', 'List every command'],
  ['/godmode [on|off]', 'No damage, infinite chakra and stamina (toggles without an argument)'],
  ['/setlevel <n>', 'Set your level (cap 1000)'],
  ['/setrebirth <n>', 'Set rebirth rank: 0 = F, 1 = D3 … 6 = A, 7 = MAX, 8 = MAX 2 …'],
  ['/caps', 'Show every hard stat cap (values above a cap are clamped)'],
  ['/setstat <stat> <value>', 'str chk agi vit · hp chakra stamina · hpregen chakraregen staminaregen · level xp ryo points sync'],
  ['/setchakra <n>', 'Set max chakra and fill it'],
  ['/givejutsu <id|all> [slot 1-4]', 'Unlock a jutsu (and put it on a slot). ids: ' + Object.keys(JUTSU).filter(k => !JUTSU[k].custom).join(', ')],
  ['/givebloodline <eye> [stage]', 'Grant a dojutsu: ' + Object.keys(DOJUTSU).filter(k => DOJUTSU[k].wave === 1).join(', ') + ' (or a clan name to switch clan)'],
  ['/givesharingan [1-3]', 'Sharingan with 1-3 tomoe (default 3)'],
  ['/giverinnegan', 'Rinnegan + Almighty Push + Universal Pull'],
  ['/givetailedbeast <ninetails|onetail|none>', 'Seal a tailed beast in you (none = remove)'],
  ['/givefusion [off]', 'Unlock Nine-Tails Susanoo Fusion for testing (Full Beast → 🦊🛡 / P)'],
  ['/givesagemode', 'Learn Sage Mode and activate it now'],
  ['/givegates [gate 1-8]', 'Learn the Eight Gates (optionally open to a gate)'],
  ['/giveitem <id> [count]', 'Spawn any item. ids: ' + Object.keys(ITEMS).join(', ')],
  ['/spawnnpc <id|rogue|dummy|boss> [level]', 'Spawn a villager (' + NPCS.map(n => n.id).join(', ') + ') or an enemy at you'],
  ['/teleport <place | x z>', 'Places: ' + Object.keys(SPOTS).join(', ')],
  ['/village <leaf|sand|mist|cloud|stone>', 'Teleport to that village (your home village stays the same)'],
  ['/time <0-24>', 'Set the hour · /freeze toggles time'],
  ['/weather <rain|fog|clear>', 'Toggle rain or fog, or clear both'],
  ['/killall', 'Defeat every enemy in the world'],
  ['/unlockall', 'Every jutsu, every wave-1 eye, a tailed beast, Sage Mode, Eight Gates and every item'],
  ['/giverin  (also /givernin)', 'Join the Rin Clan (輪一族) yourself'],
  ['/rinstage <0-4>', 'Rinshōgan stage: 1 Awakening · 2 Ascended · 3 Perfect · 4 Divine (0 removes)'],
  ['/rintech', 'Unlock all 9 Rin techniques and fill the Rin bar (keys 5-8)'],
  ['/divineorigin [on|unlock|off]', 'Unlock Divine Origin (sets Divine eyes); "on" also activates it now'],
  ['/rineye <#hex> [#hex]', 'Rinshōgan colours (outer, Divine core) · /rineye reset'],
  ['/originstat <stat> <value>', 'Divine Origin tuning: duration cooldown dmg armor speed chakraMul chakraRegen cdMul phaseEvery'],
  ['/rinmission [next|all]', 'Complete the next (or every) Rin mission with its rewards'],
  ['/resetrin', 'Remove every Rin ability and reset Rin progress (asks to confirm)'],
  ['/forceroll <clan|off>', 'Owner: the next clan roll lands on this clan'],
  ['/rollodds [n]', 'Simulate n clan rolls and print the odds'],
  ['/givespin [n]', 'Clan Spin Scrolls (rerolls)'],
  ['/trust <0-100>', 'Inner Realm trust with your sealed beast · /realm enters the Inner Realm'],
  ['/tails <1-7>', 'Nine-Tails cloak with that many tails (4+ = Version 2)'],
  ['/kcm <1|2>', 'Kurama Chakra Mode 1 or Kurama Link Mode (KCM 2)'],
  ['/sagekcm', 'Sage Mode + KCM 2 combo'],
  ['/so6p', 'Six Paths Sage Mode (Truth-Seeking Orbs)'],
  ['/baryon', 'Baryon Mode'],
  ['/formoff', 'Release the beast form · /grantforms grants every form · /unseal frees the beast'],
  ['/resetcharacter', 'Back to level 1 (asks to confirm)'],
  ['/save', 'Save now'],
];

const onoff = (v) => v === undefined ? undefined : /^(on|1|true|yes)$/i.test(v) ? true : /^(off|0|false|no)$/i.test(v) ? false : undefined;

// Returns { out } or { confirm: 'question', run: () => out }.
export function runCommand(ops, line) {
  const raw = String(line || '').trim(); if (!raw) return { out: '' };
  const [c0, ...args] = raw.replace(/^\//, '').split(/\s+/); const c = c0.toLowerCase(); const a = args.join(' ');
  switch (c) {
    // v1.121.2 owner edits on other players (Trae, Nov 12 8:59 AM: beast sync, clan, level and other things)
    case 'setrebirth': case 'rebirth': { const n = Math.max(0, Math.min(99999, Math.floor(Number(a)))); if (!isFinite(n)) throw new Error('Usage: /setrebirth <number> (0 = F, 7 = MAX, 8 = MAX 2)'); const p = window.SL && window.SL.profile; if (!p) throw new Error('No character'); p.reb = n; saveProf(p); return { out: `Rebirth rank set to ${rebLabel(n)}` }; }
    case 'setclan': case 'clan': if (!a) throw new Error('Usage: /setclan <clan>'); return { out: ops.setClan(a) };
    case 'setrank': case 'rank': return { out: ops.setRank(a) };
    case 'settitle': case 'title': return { out: ops.setTitle(a) };
    case 'setname': case 'rename': if (!a) throw new Error('Usage: /setname <name>'); return { out: ops.setName(a) };
    case 'setsync': case 'sync': return { out: ops.setSync(args[0] ?? 100) };
    case 'unsealbeast': return { out: ops.sealBeast(null) };
    case 'elementlv': case 'element': if (args.length < 2) throw new Error('Usage: /elementlv <element> <level>'); return { out: ops.elementLv(args[0], args[1]) };
    case 'village': case 'travel': case 'goto': if (!args[0]) throw new Error('Usage: /village <leaf|sand|mist|cloud|stone>'); return { out: ops.travel(args[0]) };
    case 'caps': return { out: 'Stat caps: ' + ops.caps() };
    case 'giverin': case 'givernin': case 'rinclan': case 'giverinclan': return { out: ops.giveRinClan() };
    case 'rinstage': case 'rinshogan': case 'giverinshogan': return { out: ops.grantRinshogan(args[0] ?? 4) };
    case 'rintech': case 'rintechniques': case 'giverintech': return { out: ops.unlockRinTechniques() };
    case 'divineorigin': case 'origin': { const v = (args[0] || 'unlock').toLowerCase(); if (v === 'off' || v === 'lock') return { out: ops.unlockOrigin(false) }; if (v === 'on' || v === 'go') return { out: ops.activateOrigin() }; return { out: ops.unlockOrigin(true) }; }
    case 'rineye': if (!args[0]) throw new Error('Usage: /rineye <#hex> [#hex] | reset'); return { out: args[0].toLowerCase() === 'reset' ? ops.setRinEye(null) : ops.setRinEye(args[0], args[1]) };
    case 'originstat': if (args.length < 2) throw new Error('Usage: /originstat <stat> <value>'); return { out: ops.setOriginMod(args[0], args[1]) };
    case 'rinmission': return { out: (args[0] || '').toLowerCase() === 'all' ? ops.completeAllRin() : ops.completeRinMission(args[0] && args[0] !== 'next' ? args[0] : null) };
    case 'resetrin': return { confirm: 'Remove every Rin ability and reset all Rin progress?', run: () => ops.resetRin() };
    case 'forceroll': return { out: ops.forceRoll(args[0]) };
    case 'rollodds': return { out: ops.rollOdds(args[0] || 100000) };
    case 'givespin': case 'spins': return { out: ops.giveSpins(args[0] || 1) };
    case 'trust': return { out: ops.setTrust(args[0] ?? 100) };
    case 'tails': case 'tail': return { out: ops.activateForm('v1', args[0] ?? 1) };
    case 'kcm': return { out: ops.activateForm(String(args[0] ?? '1') === '2' ? 'kcm2' : 'kcm1') };
    case 'kcm1': return { out: ops.activateForm('kcm1') }; case 'kcm2': return { out: ops.activateForm('kcm2') };
    case 'sagekcm': case 'sagekcm2': case 'kcmsage': return { out: ops.activateForm('sagekcm') };
    case 'so6p': case 'sixpaths': return { out: ops.activateForm('so6p') };
    case 'baryon': return { out: ops.activateForm('baryon') };
    case 'formoff': case 'release': return { out: ops.releaseForm() };
    case 'grantforms': return { out: ops.grantForms(true) };
    case 'givefusion': case 'fusion': return { out: ops.grantFusion(!/^(off|no|0)$/i.test(args[0] || '')) };
    case 'unseal': return { out: ops.unsealBeast(!/^(off|no|0)$/i.test(args[0] || '')) };
    case 'realm': case 'innerrealm': return { out: ops.enterRealm() };
    case 'help': case '?': return { out: COMMANDS.map(([u, d]) => `${u} — ${d}`).join('\n') };
    case 'godmode': case 'god': return { out: ops.godmode(onoff(args[0])) };
    case 'setlevel': case 'level': return { out: ops.setLevel(args[0]) };
    case 'setstat': case 'stat': if (args.length < 2) throw new Error('Usage: /setstat <stat> <value>'); return { out: ops.setStat(args[0], args[1]) };
    case 'setchakra': return { out: ops.setChakra(args[0]) };
    case 'givejutsu': {
      if (!args[0]) throw new Error('Usage: /givejutsu <id|all> [slot]');
      if (args[0].toLowerCase() === 'all') return { out: ops.unlockAllJutsu() };
      const slot = args.length > 1 && /^[1-4]$/.test(args[args.length - 1]) ? args.pop() : null; const id = args.join(' ');
      let out = ops.unlockJutsu(id, true); if (slot) out += ' · ' + ops.assignSlot(slot, id); return { out };
    }
    case 'givebloodline': case 'bloodline': {
      if (!args[0]) throw new Error('Usage: /givebloodline <eye> [stage]');
      const stage = args[1] !== undefined ? args[1] : 99;
      try { return { out: ops.setEye(args[0], stage) }; } catch (e) { try { return { out: ops.setClan(args[0]) }; } catch (e2) { throw e; } }
    }
    case 'givesharingan': case 'sharingan': return { out: ops.setEye('sharingan', args[0] || 3) };
    case 'givemangekyo': return { out: ops.setEye('mangekyo', 1) };
    case 'giverinnegan': case 'rinnegan': return { out: ops.setEye('rinnegan', 1) };
    case 'givebyakugan': case 'byakugan': return { out: ops.setEye('byakugan', 1) };
    case 'givetailedbeast': case 'givebeast': case 'beast': {
      if (!a || /^(none|remove|off)$/i.test(a)) return { confirm: 'Unseal your tailed beast? Its sync is lost.', run: () => ops.sealBeast(null) };
      return { out: ops.sealBeast(a) };
    }
    case 'givesagemode': case 'sagemode': case 'sage': ops.grantSage(true); return { out: ops.activateSage() };
    case 'givegates': case 'gates': { let out = ops.grantGates(true); if (args[0]) out += ' · ' + ops.setGate(args[0]); return { out }; }
    case 'giveitem': case 'item': { if (!args[0]) throw new Error('Usage: /giveitem <id> [count]'); const n = args.length > 1 && /^\d+$/.test(args[args.length - 1]) ? args.pop() : 1; return { out: ops.giveItem(args.join(''), n) }; }
    case 'spawnnpc': case 'spawn': {
      const k = (args[0] || '').toLowerCase(); if (!k) throw new Error('Usage: /spawnnpc <id|rogue|dummy|boss> [level]');
      if (['rogue', 'dummy', 'boss', 'enemy'].includes(k)) return { out: ops.spawn(k === 'enemy' ? 'rogue' : k, args[1] || 3) };
      return { out: ops.spawnNpc(args.join(' ')) };
    }
    case 'teleport': case 'tp': if (!args[0]) throw new Error('Usage: /teleport <place | x z>'); return { out: args.length >= 2 && isFinite(Number(args[0])) ? ops.teleport(args[0], args[1]) : ops.teleport(a) };
    case 'time': { const h = Number(args[0]); if (!isFinite(h)) throw new Error('Usage: /time <0-24>'); return { out: ops.setTime(h / 24) }; }
    case 'freeze': return { out: ops.freeze(onoff(args[0])) };
    case 'weather': { const w = (args[0] || '').toLowerCase(); if (w === 'rain') return { out: ops.rain() }; if (w === 'fog') return { out: ops.fog() }; if (w === 'clear') { ops.rain(false); return { out: ops.fog(false) + ' · rain off' }; } throw new Error('Usage: /weather <rain|fog|clear>'); }
    case 'killall': return { out: ops.killAll() };
    case 'unlockall': return { out: ops.unlockAll() };
    case 'resetcharacter': case 'reset': return { confirm: 'Reset your character to level 1? Stats, items, jutsu, powers and missions are wiped (name, look, clan and village stay).', run: () => ops.resetCharacter() };
    case 'save': ops.save(true); return { out: 'Saved' };
    default: throw new Error(`Unknown command /${c}. Type /help`);
  }
}

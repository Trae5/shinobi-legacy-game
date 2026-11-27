// v1.120.7 (Trae, Nov 11: "all clans should have their own abilities"): every clan's own 4-technique clan bar (Shift+1-4, the crimson bar).
// Rin keeps its 4 assignable Rin slots and the pack clans (ck) keep their own bars; every other clan gets 4 bar arts here, unlocked by clan mastery.
// Bar arts are not hotbar jutsu: they are never written to the save (unlocks are read live from clan mastery), so saves stay additive.
import { CLANS, JUTSU } from './data.js';
import { tech, TIER_MUL, clanLevel } from './progress.js';
export const CBAR_LV = [1, 3, 5, 7]; // clan mastery for bar art 1-4
const MUL = [0.9, 1, 1.12, 1.4], CDM = [1, 1, 1.1, 1.6];
const ICON = { bolt: '✸', beam: '➶', nova: '✺', dash: '💨', rain: '☄', bind: '⛓', heal: '✚', ward: '🛡', clone: '👥', vortex: '🌀' }; // one glyph per shape so the 4 buttons read apart
const CB = {
  uchiha: 'Ember Talon:bolt|Crimson Gaze Lock:bind|Phoenix Wing Sweep:beam|Inferno Crown:nova',
  hyuga: 'Air Palm Shot:bolt|Vein Seal:bind|Hundred-Point Rush:dash|Clear Sky Dome:ward',
  uzumaki: 'Seal Chain Lash:bind|Spiral Lance:beam|Whirl Seal:vortex|Whirlpool Heart:heal',
  nara: 'Shade Needle:bolt|Dusk Snare:bind|Long Shadow Cut:beam|Nightfall Field:vortex',
  senju: 'Rootspear:bolt|Thorn Cage:bind|Verdant Mend:heal|Forest Wall:ward',
  kaguya: 'Marrow Bullet:bolt|Spine Lance:dash|Ivory Thicket:rain|Bone Shell:ward',
  kaze: 'Gale Cutter:beam|Wind Step:dash|Cyclone Ring:vortex|Sky Splitter:rain',
  mori: 'Leaf Dart:bolt|Moss Bind:bind|Grove Bloom:heal|Old Oak Guard:ward',
  tetsu: 'Iron Fist Rush:dash|Chain Hook:bind|Steel Skin:ward|Anvil Drop:nova',
  hoshino: 'Star Shot:bolt|Comet Dash:dash|Constellation Rain:rain|Nova Heart:nova',
  raiko: 'Spark Bolt:bolt|Static Net:bind|Arc Lance:beam|Thunderhead:rain',
  kuro: 'Night Fang:bolt|Ink Blade:dash|Shade Clones:clone|Black Mist:vortex',
  shirogane: 'Frost Shard:bolt|Rime Snare:bind|Silver Gale:beam|Glacier Heart:ward',
  arashi: 'Squall Bolt:bolt|Gust Shield:ward|Tempest Dash:dash|Hurricane Eye:vortex',
  tsukino: 'Moonbeam:beam|Lunar Veil:ward|Tide Pull:vortex|Crescent Rain:rain',
  ryujin: 'Wyrm Fire:bolt|Dragon Claw:dash|Scale Guard:ward|Sky Dragon Roar:nova',
  amateru: 'Sunspear:beam|Dawn Mend:heal|Solar Wheel:vortex|Noon Blaze:nova',
  ketsuryu: 'Blood Needle:bolt|Crimson Chain:bind|Vein Burst:nova|Red Tide:rain',
  petal: 'Thorn Petal:bolt|Rose Ward:ward|Petal Twins:clone|Garden Gale:vortex',
  venture: 'Fold Shot:bolt|Gravity Lock:bind|Phase Clones:clone|Rift Rain:rain',
  akimichi: 'Rolling Boulder:dash|Iron Belly:ward|Feast Recovery:heal|Giant Palm:nova',
  inuzuka: 'Claw Rush:dash|Scent Snare:bind|Hound Clones:clone|Pack Howl:nova',
  aburame: 'Beetle Shot:bolt|Carapace:ward|Swarm Clones:clone|Hive Cloud:vortex',
  sarutobi: 'Flame Shuriken:bolt|Smoke Ring:bind|Staff Sweep:beam|Hearth Fire:heal',
  hozuki: 'Tide Bullet:bolt|Liquid Body:ward|Riptide:vortex|Wave Crash:rain',
  yuki: 'Snow Dart:bolt|Mirror Twins:clone|Blizzard Ring:vortex|Ice Bloom:nova',
  fuma: 'Spinning Star:bolt|Blade Wire:bind|Steel Twins:clone|Kunai Rain:rain',
  otsutsuki: 'Moon Orb:bolt|Heavenly Seal:bind|Void Pull:vortex|Celestial Palm:nova',
  karma: 'Seal Spike:bolt|Mark of Ruin:bind|Portal Strike:dash|Karma Flare:nova',
  shiba: 'Spirit Rocket:bolt|Festival Ward:ward|Spark Shower:rain|Lantern Burst:nova',
  kuchiki: 'Blossom Blade:beam|Noble Step:dash|Petal Veil:ward|Sakura Gale:vortex',
  shihoin: 'Flash Kick:dash|Storm Mantle:ward|Swift Clones:clone|Thunder Palm:nova',
  shihoinroyal: 'Royal Spark:bolt|Crown Step:dash|Sovereign Mantle:ward|Throne Thunder:rain',
  kurosaki: 'Crescent Edge:beam|Void Burst:bolt|Twin Soul:clone|Black Edge Nova:nova',
  ishida: 'Light Arrow:bolt|Spirit Snare:bind|Silver Vein:ward|Arrow Storm:rain',
  royalsoul: 'Soul Lance:beam|Crown Pressure:bind|Regal Mend:heal|Royal Decree:nova',
  vex: 'Void Shard:bolt|Null Snare:bind|Void Twins:clone|Collapse:vortex',
  celestial: 'Star Dragon Fang:dash|Heaven Ward:ward|Celestial Rain:rain|Dragon Sun:nova',
};
const mix = (a, b, t) => { const x = parseInt(String(a).replace('#', ''), 16) || 0xcc2244, y = parseInt(b, 16); let o = 0; for (const s of [16, 8, 0]) o |= Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t) << s; return '#' + o.toString(16).padStart(6, '0'); };
export const CLAN_BAR = {}; // clan id -> [4 jutsu ids]
for (const [cid, row] of Object.entries(CB)) {
  const c = CLANS[cid]; if (!c) continue; const m = TIER_MUL[c.rarity] || 1; const col = c.color || '#cc2244';
  const tint = [col, mix(col, 'ffffff', 0.28), mix(col, '000000', 0.25), mix(col, 'fff2c0', 0.45)]; // clan-colored tweaks: base, light, deep, white-hot
  CLAN_BAR[cid] = row.split('|').map((s, i) => { const [n, sh] = s.split(':'); const id = tech(`cb_${cid}_${i + 1}`, n, sh, tint[i], { mul: m * MUL[i], cdMul: CDM[i], icon: ICON[sh] || (JUTSU[c.signature] || {}).icon, lead: `${c.name} clan bar art (clan mastery ${CBAR_LV[i]}):`, extra: { clan: cid, cbar: i + 1 } }); return id; });
}
// the 4 ids the clan bar shows for this profile (null = no generated bar: Rin slots / pack bars handle those)
export function clanBarIds(p) { return (p && CLAN_BAR[p.clan]) || null; }
// why a bar art cannot be cast right now (null = ok)
export function cbarWhy(p, id) { const j = JUTSU[id]; if (!j || !j.cbar) return null; if (!p || p.clan !== j.clan) return `${j.name} belongs to the ${(CLANS[j.clan] || {}).name || j.clan} clan`;
  const need = CBAR_LV[j.cbar - 1]; return p.godmode || clanLevel(p, j.clan) >= need ? null : `${j.name} unlocks at ${CLANS[j.clan].name} clan mastery ${need}`; }
// which 4 ids the bar holds: a pack clan's own bar, else the Rin slots (Rin clan or Rin blood), else this clan's bar arts
export function barSource(p, ckb, rinOn) { if (ckb) return { ids: ckb, kind: 'ck' }; const g = !rinOn && clanBarIds(p); if (g) return { ids: g, kind: 'clan' }; return p && p.rin ? { ids: p.rin.slots, kind: 'rin' } : null; }

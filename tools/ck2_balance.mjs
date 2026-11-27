// Drop-2 balance check (worker ba9e5b4b). Node, pure logic: builds Lv 50 profiles with the live derived() stat sheet and rescales the
// design's §4 paper model (shinobi_clan_pack_design.md) by what the questline actually grants at each quest. Score weights 35/20/30/15, Ryukami = 100.
import * as S from '../src/core/state.js';
import { CK_JUTSU, CK_CLANS } from '../src/core/ckData.js';
const REF = { celestial: [624, 4630, 5707, 16.0], rin: [600, 5939, 3461, 16.9], vex: [420, 4464, 1392, 16.0], toji_spear: [582, 4671, 3073, 18.0], senju: [255, 1329, 1360, 11.8] };
const score = ([dps, burst, ehp, mob]) => 35 * dps / 624 + 20 * burst / 4630 + 30 * ehp / 5707 + 15 * mob / 16;
function prof(clan, st, awake, fxOverride) { const p = S.newPlayer({ name: 'Sim', appearance: {}, clan, village: 'leaf', spins: 0 }); p.level = 50; for (const k of Object.keys(p.attrs || {})) p.attrs[k] = 40;
  S.ensureExtras(p); p.ck[clan].st = st; p.ck[clan].awake = awake; const save = CK_CLANS[clan].fx; if (fxOverride) CK_CLANS[clan].fx = fxOverride; const d = S.derived(p); CK_CLANS[clan].fx = save; return d; }
// the design's Anos row assumed: full bloodline fx from the roll (chakra 1.45, regen 1.3, jutsu 1.18, hp 1.1, melee 1.15) + True Demon King
const A0 = prof('anos', 0, true, { chakra: 1.45, chakraRegen: 1.3, jutsu: 1.18, hp: 1.1, melee: 1.15 });
const design = [280, 4072, 2386, 13.2];
const rows = [];
for (let st = 0; st <= 5; st++) { const d = prof('anos', st, st >= 5); const tdk = st >= 5 ? 1 : 0;
  const jr = d.jutsuMul / A0.jutsuMul, mr = d.meleeMul / A0.meleeMul, hr = d.maxHp / A0.maxHp, cr = Math.min(1.15, (d.maxChakra * d.chakraRegen) / (A0.maxChakra * A0.chakraRegen));
  const techs = { 0: 0.0, 1: 0.25, 2: 0.55, 3: 0.6, 4: 0.88, 5: 1 }[st]; // share of the design's ability DPS the unlocked techniques give (eyes / +authority / +regen / +Venuzdor / +TDK)
  const formK = tdk ? 1 : 1 / 1.3 * 0.92; // no True Demon King before quest 5 (its +30% at ~30% uptime in the design's DPS, full in its burst)
  const dps = design[0] * (0.38 * mr + 0.62 * techs * jr * Math.sqrt(cr)) * (tdk ? 1 : 0.9);
  const burst = design[1] * (0.25 * mr + 0.75 * techs * jr) * formK;
  const ehp = design[2] * hr * (st >= 3 ? 1 : 0.86) + (d.hpRegen - A0.hpRegen) * 30; // Source Regeneration (cheat-death) counted from quest 3
  const mob = design[3] * (tdk ? 1 : 1 / 1.06);
  rows.push([`Anos after quest ${st}`, Math.round(dps), Math.round(burst), Math.round(ehp), +mob.toFixed(1)]); }
const out = [['Ryukami (God form)', ...REF.celestial], ['Rin (Divine)', ...REF.rin], ['Toji + Spear (design)', ...REF.toji_spear], ['Vex (God of the Void)', ...REF.vex], ['Anos (design §4 row)', ...design], ...rows, ['Senju (top Legendary)', ...REF.senju]];
console.log('clan | DPS | Burst 5s | EHP | Mobility | Score');
for (const r of out) console.log(`${r[0]} | ${r[1]} | ${r[2]} | ${r[3]} | ${r[4]} | ${score(r.slice(1)).toFixed(1)}`);
const a5 = score(rows[5].slice(1)), rin = score(REF.rin), ryu = score(REF.celestial);
console.log(`CHECK Ryukami #1: ${ryu > a5 && ryu > rin} · Rin above Anos: ${rin > a5} (${rin.toFixed(1)} vs ${a5.toFixed(1)}) · Anos within 55-62: ${a5 >= 55 && a5 <= 62}`);
console.log('stat sheet (Lv 50, attrs 40):', JSON.stringify(rows.map((r, i) => { const d = prof('anos', i, i >= 5); return { q: i, hp: d.maxHp, magic: d.maxChakra, jutsu: +d.jutsuMul.toFixed(3), melee: +d.meleeMul.toFixed(3), regen: +d.hpRegen.toFixed(2) }; })));

// ---- Rimuru (worker ba9e5b4b): the design's §4 row is the awakened Demon Lord. The questline adds Q3 (+4% jutsu and melee), Q2/Q4 (cooldowns ×0.93 / ×0.88),
// Q4 (Mimic power +5%, Mimic recharge ×0.8) and Q5 (Ciela: +1 hp/s regen, Devouring Tempest 120 power / 45 s). Same scaling method as the Anos rows.
function profR(st, dl, awake) { const p = S.newPlayer({ name: 'Sim', appearance: {}, clan: 'rimuru', village: 'leaf', spins: 0 }); p.level = 50; for (const k of Object.keys(p.attrs || {})) p.attrs[k] = 40; S.ensureExtras(p); Object.assign(p.ck.rimuru, { st, dl, awake, qv: 2 }); return S.derived(p); }
const RD = [312, 1999, 2101, 12.8];
const R0 = (() => { const p = S.newPlayer({ name: 'Sim', appearance: {}, clan: 'rimuru', village: 'leaf', spins: 0 }); p.level = 50; for (const k of Object.keys(p.attrs || {})) p.attrs[k] = 40; S.ensureExtras(p); Object.assign(p.ck.rimuru, { st: 0, awake: true, qv: 2 });
  // the design row's awake: +15% Magic, +10% health only
  const d = S.derived(p); return { jutsuMul: d.jutsuMul / 1.04, meleeMul: d.meleeMul / 1.04, maxHp: d.maxHp, hpRegen: d.hpRegen - 1 }; })();
const rrows = [];
for (const [lbl, st, dl, aw] of [['after quest 0', 0, false, false], ['after quest 1', 1, false, false], ['after quest 2', 2, false, false], ['after quest 3 (Demon Lord)', 3, true, false], ['after quest 4', 4, true, false], ['after quest 5 (Ciela)', 5, true, true]]) {
  const d = profR(st, dl, aw); const jr = d.jutsuMul / R0.jutsuMul, mr = d.meleeMul / R0.meleeMul, hr = d.maxHp / R0.maxHp;
  const techs = { 0: 0.3, 1: 0.62, 2: 0.78, 3: 0.95, 4: 1, 5: 1 }[st]; // share of the design's ability DPS unlocked (Predator corpse-only + Water Blade / +Mimic / +Great Sage weakness / +Black Flame, Mimic B / +Sage Ascendant)
  const cdk = st >= 4 ? 1 / 0.88 : st >= 2 ? 1 / 0.93 : 1; const mim = st >= 4 ? 1.05 / 0.8 : 1; const formK = aw ? 1 : dl ? 0.97 : 0.9;
  const ult = aw ? 120 * d.jutsuMul / 45 * 0.8 : 0; // Devouring Tempest, 80% landed
  const dps = (RD[0] * (0.35 * mr + 0.65 * techs * jr * (0.75 * cdk + 0.25 * mim) / (1 / 0.93 * 0.75 + 0.25)) + ult * 0.35) * formK;
  const burst = (RD[1] * (0.3 * mr + 0.7 * techs * jr) + (aw ? 120 * d.jutsuMul * 0.8 * 0.55 : 0)) * formK;
  const ehp = RD[2] * hr + (d.hpRegen - R0.hpRegen) * 30; const mob = RD[3];
  rrows.push([`Rimuru ${lbl}`, Math.round(dps), Math.round(burst), Math.round(ehp), mob]); }
console.log('--- Rimuru'); console.log(`Rimuru (design §4 row) | ${RD.join(' | ')} | ${score(RD).toFixed(1)}`);
for (const r of rrows) console.log(`${r[0]} | ${r[1]} | ${r[2]} | ${r[3]} | ${r[4]} | ${score(r.slice(1)).toFixed(1)}`);
const r5 = score(rrows[5].slice(1)); console.log(`CHECK Rimuru final ${r5.toFixed(1)} (target ~49, below Anos ${a5.toFixed(1)} and Rin ${rin.toFixed(1)}): ${r5 < a5 && r5 < rin && r5 > 44 && r5 < 54}`);

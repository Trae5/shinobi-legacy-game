// Owner operations for the Rin Clan, clan roll, Inner Realm and the movement caps. Mixed into the admin ops object (game/adminOps.js).
import { CLANS, JUTSU, BEASTS, FORMS } from '../core/data.js';
import { RIN_TECH_IDS, RIN_EYE, DIVINE_ORIGIN, RIN_MISSIONS, RIN_REWARDS, CLAN_ROLL } from '../core/rinData.js';
import * as S from '../core/state.js';
import { forceNext, forcedNext, simulate } from '../core/roll.js';
import { bus } from '../core/events.js';

const num = (v) => { const n = Number(v); if (!isFinite(n)) throw new Error('Not a number: ' + v); return n; };
const HEX = /^#?[0-9a-f]{6}$/i;
export function createRinOps(app, ops) {
  const G = () => app.game, P = () => app.profile, PL = () => app.game.player;
  const need = () => { if (!P() || !PL()) throw new Error('Start or continue a game first'); };
  return {
    giveRinClan() { need(); const p = P(); S.changeClan(p, 'rin'); p.rin.heritage = true; ops.refresh(false); return 'You are now of the Rin Clan (輪一族) · Divine Perception on your bar'; },
    grantRinshogan(stage = 1) { need(); const p = P(); const st = Math.max(0, Math.min(4, Math.round(num(stage)))); if (st) { p.powers.eyes.rinshogan = st; if (p.clan !== 'rin') p.rin.adminGranted = true; } else delete p.powers.eyes.rinshogan;
      if (st && !S.knownJutsu(p).includes('rin_perception')) p.unlocked.push('rin_perception'); if (st && !p.rin.slots.includes('rin_perception')) { const f = p.rin.slots.indexOf(null); if (f >= 0) p.rin.slots[f] = 'rin_perception'; }
      ops.refresh(false); return st ? `Rinshōgan · stage ${st} ${RIN_EYE.rinshogan.stageNames[st - 1]}` : 'Rinshōgan removed'; },
    unlockRinTechniques() { need(); const p = P(); for (const id of RIN_TECH_IDS) if (!p.unlocked.includes(id)) p.unlocked.push(id);
      const order = ['rin_voidstep', 'rin_destruction', 'rin_rift', 'rin_judgment']; p.rin.slots = order.slice(); if (!p.rin.copied) p.rin.copied = 'fire'; ops.refresh(false); return `All ${RIN_TECH_IDS.length} Rin techniques unlocked · Rin bar: Void Step, Divine Destruction, Space-Time Rift, Celestial Judgment`; },
    unlockOrigin(on = true) { need(); const p = P(); p.rin.origin = !!on; if (on && S.rinStage(p) < 4) { p.powers.eyes.rinshogan = 4; if (p.clan !== 'rin') p.rin.adminGranted = true; }
      if (!on && G().rin.originT > 0) G().rin.endOrigin(); ops.refresh(false); return on ? 'Divine Origin unlocked (Rinshōgan set to Divine) · press T' : 'Divine Origin locked'; },
    activateOrigin() { need(); if (!P().rin.origin) ops.unlockOrigin(true); G().rin.originCd = 0; if (G().rin.originT > 0) return 'Divine Origin is already active'; G().rin.toggleOrigin(true); return 'DIVINE ORIGIN active'; },
    setRinEye(c1, c2) { need(); const p = P(); if (c1 === null) { p.rin.eye = null; ops.save(); return 'Rinshōgan colours reset'; }
      const fix = (c, d) => (c && HEX.test(c) ? (c[0] === '#' ? c : '#' + c) : d); p.rin.eye = { c1: fix(c1, RIN_EYE.rinshogan.color), c2: fix(c2, RIN_EYE.rinshogan.color2) }; ops.save(); return `Rinshōgan colours ${p.rin.eye.c1} / ${p.rin.eye.c2}`; },
    setOriginMod(k, v) { need(); const p = P(); if (!(k in DIVINE_ORIGIN) || typeof DIVINE_ORIGIN[k] !== 'number') throw new Error('Unknown Divine Origin stat ' + k); p.rin.mods.origin = p.rin.mods.origin || {};
      if (v === '' || v === null || v === undefined) delete p.rin.mods.origin[k]; else p.rin.mods.origin[k] = Math.max(0, num(v)); ops.save(); return `Divine Origin ${k} = ${v === '' || v === null ? 'default ' + DIVINE_ORIGIN[k] : p.rin.mods.origin[k]}`; },
    completeRinMission(id) { need(); const p = P(); const m = id ? RIN_MISSIONS.find(x => x.id === id) : RIN_MISSIONS.find(x => !p.missions.done.includes(x.id)); if (!m) return 'Every Rin mission is already complete';
      if (!S.rinBlood(p)) { S.changeClan(p, 'rin'); } delete p.missions.active[m.id]; if (!p.missions.done.includes(m.id)) p.missions.done.push(m.id); S.applyRinReward(p, m.id); ops.refresh(false); return `Completed “${m.title}”`; },
    completeAllRin() { need(); let out = ''; for (let i = 0; i < 5; i++) out = ops.completeRinMission(); return 'Every Rin mission complete · Divine Rinshōgan · Divine Origin unlocked'; },
    resetRin() { need(); const p = P(); if (G().rin.originT > 0) G().rin.endOrigin(); S.resetRin(p); p.rin.eye = null; ops.refresh(false); return 'Rin abilities removed and Rin progress reset' + (p.clan === 'rin' ? ' (still Rin clan: progress starts again from Blood That Remembers)' : ''); },
    forceRoll(id) { if (!id || id === 'off' || id === 'none') { forceNext(null); return 'Next clan roll is random again'; } const k = Object.keys(CLANS).find(c => c === String(id).toLowerCase() || CLANS[c].name.toLowerCase() === String(id).toLowerCase()); if (!k) throw new Error('Unknown clan ' + id); forceNext(k); return `Next clan roll (creator or reroll) will land on ${CLANS[k].name}`; },
    forcedRoll() { return forcedNext(); },
    rollOdds(n = 100000) { const N = Math.max(1000, Math.min(2000000, Math.round(num(n)))); const r = simulate(N); return `${N.toLocaleString()} simulated rolls:\n` + CLAN_ROLL.map(c => `${CLANS[c.id].name.padEnd(8)} ${c.tier.padEnd(9)} expected ${(c.w / 10).toFixed(1)}%  got ${(r[c.id] / N * 100).toFixed(2)}% (${r[c.id]})`).join('\n'); },
    giveSpins(n = 1) { need(); S.addItem(P(), 'clanspin', Math.max(1, Math.round(num(n)))); ops.save(); return `+${n} Clan Spin Scroll`; },
    // ---- Tailed Beast Mode ladder (v4) ----
    grantForms(on = true) { need(); const p = P(), w = p.powers; if (!on) { w.formGrant = false; if (G().powers.cloak) G().powers.endForm(); ops.save(); return 'Beast-form grant removed (normal trust / unseal / level gates again)'; }
      if (w.beast !== 'ninetails') { w.beast = 'ninetails'; G().powers.endForm(); if (!S.knownJutsu(p).includes('beastbomb')) p.unlocked.push('beastbomb'); }
      w.sync = 100; w.sage = true; w.trust = w.trust || {}; w.trust.ninetails = 100; w.unsealed = w.unsealed || {}; w.unsealed.ninetails = true; w.formGrant = true; ops.save();
      return 'Every beast form granted: Nine-Tails sealed + unsealed, trust 100, Sage Mode, sync 100 (tails 1-7, KCM 1, KCM 2, Sage+KCM2, SO6P, Baryon)'; },
    // v1.118.5 owner test switch: Susanoo Fusion without the sync / Eternal Mangekyo gates (still Nine-Tails only, still from Full Beast form)
    grantFusion(on = true) { need(); const p = P(); p.fzGrant = !!on; if (!on && G().fb && G().fb.fz) G().fb.unfuse(); ops.save(); return on ? 'Susanoo Fusion unlocked for testing (Nine-Tails only): 🐉 Full Beast, then 🦊🛡 Susanoo Fusion / P' : 'Susanoo Fusion test unlock removed'; },
    unsealBeast(on = true) { need(); const p = P(), w = p.powers; if (!w.beast) throw new Error('Seal a tailed beast first'); w.unsealed = w.unsealed || {}; w.trust = w.trust || {};
      if (on) { w.unsealed[w.beast] = true; w.trust[w.beast] = 100; } else delete w.unsealed[w.beast]; ops.save(); return on ? `${BEASTS[w.beast].name} unsealed (gate open, trust 100)` : `${BEASTS[w.beast].name} sealed behind the gate again`; },
    activateForm(id, tails) { need(); const pw = G().powers, w = P().powers; const k = String(id || '').toLowerCase().replace(/[\s+_-]/g, '');
      const map = { v1: 'v1', cloak: 'v1', tails: 'v1', kcm: 'kcm1', kcm1: 'kcm1', kcm2: 'kcm2', link: 'kcm2', sagekcm: 'sagekcm', sagekcm2: 'sagekcm', kcm2sage: 'sagekcm', so6p: 'so6p', sixpaths: 'so6p', baryon: 'baryon' };
      const f = map[k]; if (!f) throw new Error('Unknown form ' + id + ' (v1, kcm1, kcm2, sagekcm, so6p, baryon)');
      if (!w.formGrant || w.beast !== 'ninetails') ops.grantForms(true);
      w.sync = 100; pw.formCd = {}; pw.skillCd = 0;
      if (f === 'v1') { const n = Math.max(1, Math.min(7, Math.round(num(tails || 1)))); pw.setForm('v1', n); return `Tailed beast cloak · ${n} tail${n > 1 ? 's' : ''}${n >= 4 ? ' (Version 2)' : ''}`; }
      if (f === 'sagekcm') { pw.sageCd = 0; pw.sageT = 60; }
      if (pw.form === f) return `${FORMS[f].name} is already active`;
      pw.enterForm(f, true, true); return `${FORMS[f].name} active`; },
    releaseForm() { need(); const pw = G().powers; if (!pw.cloak) return 'No beast form active'; pw.endForm(); return 'Beast form released'; },
    setTrust(v, beast) { need(); const p = P(); const b = beast || p.powers.beast; if (!b || !BEASTS[b]) throw new Error('Seal a tailed beast first'); p.powers.trust = p.powers.trust || {}; p.powers.trust[b] = Math.max(0, Math.min(100, Math.round(num(v)))); ops.save(); return `${BEASTS[b].name} trust = ${p.powers.trust[b]}`; },
    enterRealm() { need(); if (app.admin && app.admin.isOpen()) app.admin.close(); P().realm.next = 0; return app.realm.enter(true) ? 'Entered the Inner Realm' : 'No tailed beast sealed'; },
  };
}

// v1.120.28t SHINOBI LEGACY Bleach World Clan Expansion, Drop 1: a lazy plugin chunk (assets_site/bwclans.js), loaded by bw.js on entering the
// Bleach world, next to bw_sr.js. Everything here is additive under profile.bleach (b.clan, b.cs from v1.120.26t; b.cx = this expansion).
import { CLANS, BY, ROLL_TOTAL, pct, FORMS, QUEST_HOOKS, NEW_IDS } from './data.js';
import { ClanEngine, SLOT_KEYS } from './engine.js';
import { ClanUI } from './ui.js';
import { doRoll, serverClient, cxOf, rollLocal, isLegendaryPlus } from './roll.js';
import { addXp, levelInfo, perks, quest, secret, mrec } from './mastery.js';
export function attach(host) { const C = new Clans(host); if (typeof window !== 'undefined') window.__bwc = C.hooks(); return C.plugin(); }
class Clans {
  constructor(h) { this.h = h; this.e = null; this.ui = null; this.active = false; this.rolling = false; this.server = null; this.queue = null; }
  get b() { const p = this.h.app.profile; return p.bleach || (p.bleach = {}); }
  get sr() { return typeof window !== 'undefined' && window.__sr ? window.__sr.sr : null; }
  // the engine needs the Soul Reaper plugin (its combat, Reiatsu, health); it is built the first frame both exist
  ensure() { if (this.e) return true; const sr = this.sr; if (!sr || !sr.cbW) return false; this.e = new ClanEngine(this.h, sr); this.ui = new ClanUI(this.h, this.e, this); cxOf(this.b);
    this.e.onLevel = (r) => { this.h.toast('🩸 Clan Mastery: ' + levelInfo(this.b, this.b.clan).name + (r.rewards.length ? ' · ' + r.rewards[r.rewards.length - 1] : ''), 'ok'); this.h.save(); };
    this.server = serverClient(this.did()); if (this.h.player && this.h.player.model) this.e.wrap(this.h.player.model); return true; }
  did() { try { const d = localStorage.getItem('sl_bug_dev') || ''; return /^[a-z0-9]{8,32}$/.test(d) ? d : ''; } catch (e) { return ''; } } // the same device id the bug panel and /api/gk use
  grantSpins() { const b = this.b; if (!b.csG) { b.csG = 1; b.cs = (b.cs | 0) + (b.clan ? 3 : 4); } } // the v1.120.26t one-time grant (same rule as bw.js clanSpins)
  plugin() { const me = this; return {
    update: (dt, inp) => me.update(dt, inp), onEnter: () => { me.active = true; me.grantSpins(); }, onExit: () => { me.active = false; me.ui && (me.ui.close(), me.ui.hideBar()); },
    ui: (a) => { if (me.ui && me.ui.isOpen && (a === 'escape' || a === 'menu')) { me.ui.close(); return true; } if (me.ui && me.ui.rev && a === 'escape') { me.ui.rev._end && me.ui.rev._end(); return true; } return false; },
    clans: me }; }
  update(dt, inp) {
    if (!this.active || !this.ensure()) return; const P = this.h.player; if (P.model && !P.model._bwc) this.e.wrap(P.model);
    const pr = (inp && inp.pressed) || {};
    if (pr.beast && !this.ui.isOpen) { this.open(); pr.beast = false; }
    if (!this.ui.isOpen && !this.ui.rev) for (let i = 0; i < SLOT_KEYS.length; i++) if (pr[SLOT_KEYS[i]]) { this.cast(i); pr[SLOT_KEYS[i]] = false; }
    try { this.e.update(dt, inp); } catch (er) { if (!this.err) { this.err = 1; console.warn('bwclans', er); } }
    this.barT = (this.barT || 0) + dt; if (this.barT > 0.1) { this.barT = 0; this.ui.barUpdate(); }
  }
  cast(i) { if (!this.ensure()) return { err: 'nosr' }; const r = this.e.cast(i); if (r.err === 'cd') this.h.toast(`⏳ ${Math.ceil(r.left * 10) / 10}s`, 'warn'); if (r.ok) this.ui.barUpdate(); return r; }
  open(tab) { if (!this.ensure()) { this.h.toast('Become a Soul Reaper first to hold a Soul Clan', 'warn'); return null; } this.grantSpins(); return this.ui.open(tab); }
  // a roll: the exact table, server first (when the host has the endpoint), saved before the reveal plays
  async roll(o = {}) { if (!this.ensure() || this.rolling) return { err: 'busy' }; this.rolling = true;
    try { const r = await doRoll(this.b, { server: o.local ? null : this.server, rng: o.rng, save: () => this.h.save() }); if (r.err) { if (r.err === 'spins') this.h.toast('No Bleach Clan Spins left · +1 every Soul Reaper rank-up', 'warn'); return r; }
      this.e.statC = null; this.e.cd = {}; this.e.buffs = []; this.e.shield = null; this.e.sr.recalc(false); this.ui.barKey = '';
      const c = BY[r.id]; this.ui.close(); if (isLegendaryPlus(r.id)) await this.ui.reveal(r.id, o); else this.ui.card(r.id); this.ui.open('current'); return r; }
    finally { this.rolling = false; } }
  hooks() { const me = this; return {
    open: (t) => me.open(t), close: () => me.ui && me.ui.close(), roll: (o) => me.roll(o), cast: (i) => me.cast(i),
    // test hooks (Playwright): force a clan (no spin spent, marked seen, saved) / play a reveal / freeze a reveal at t seconds for a screenshot
    force: (id) => { if (!BY[id]) return false; me.ensure(); me.b.clan = id; cxOf(me.b).seen[id] = (cxOf(me.b).seen[id] | 0) + 1; if (me.e) { me.e.cd = {}; me.e.sr.recalc(true); } if (me.ui) me.ui.barKey = ''; me.h.save(); return true; },
    forceRoll: async (id) => { const b = me.b; b.cs = (b.cs | 0) + 1; return me.roll({ rng: () => { let x = 0; for (const c of CLANS) { if (c.id === id) return (x + c.w / 2) / ROLL_TOTAL; x += c.w; } return 0; }, local: true }); },
    reveal: (id, o) => me.ensure() && me.ui.reveal(id, o || {}), endReveal: () => me.ui && me.ui.rev && me.ui.rev._end(),
    xp: (src, n) => addXp(me.b, me.b.clan, src, n), level: () => levelInfo(me.b, me.b.clan), perks: () => perks(me.b, me.b.clan),
    slots: () => me.e ? me.e.kit().map((a, i) => ({ i, n: a.n, k: a.k, cd: me.e.cdLeft(i), locked: !!a.locked })) : [],
    state: () => ({ clan: me.b.clan, cs: me.b.cs | 0, ready: !!me.e, st: me.e && me.e.st, casts: me.e && me.e.casts, buffs: me.e ? me.e.buffs.length : 0, shield: me.e && me.e.shield ? me.e.shield.v : 0, open: !!(me.ui && me.ui.isOpen), rev: !!(me.ui && me.ui.rev), cx: me.b.cx }),
    engine: () => me.e, data: { CLANS, BY, ROLL_TOTAL, pct, FORMS, NEW_IDS },
    // Drop 2 questline hook API (see mastery.js): quest.progress / step / complete, secret
    quest: { defs: QUEST_HOOKS, progress: (id) => quest.progress(me.b, id || me.b.clan), step: (id, s) => { const r = quest.step(me.b, id, s); if (r) me.h.save(); return r; }, complete: (id) => { const r = quest.complete(me.b, id); if (r.ok) me.h.save(); return r; } },
    secret: (id, key) => { const r = secret(me.b, id || me.b.clan, key); if (r) me.h.save(); return r; },
    remote: (pos, yaw, cid, i) => me.e && me.e.remoteCast(pos, yaw, cid, i),
  }; }
}

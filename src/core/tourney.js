// v1.116 Tournaments (client). The bracket lives on the game's own server (/api/tourney); this file talks to it and pays prizes once.
import { bus } from './events.js';
import { claim, giveTitle } from './progress.js';
export const T_API = '/api/tourney';
const ID_KEY = 'shinobi_mp_id';
export function playerId() { try { let v = localStorage.getItem(ID_KEY); if (!v) { v = 'p' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem(ID_KEY, v); } return v; } catch (e) { return 'p' + Math.random().toString(36).slice(2, 12); } }
export const T_TITLES = ['Tournament Champion', 'Arena Finalist', 'Arena Victor', 'Undefeated Champion'];
export function ensureTourney(p) { p.tourney = p.tourney || { joined: 0, wins: 0, champs: 0, finals: 0, best: 0, seen: {} }; return p.tourney; }
export function power(p) { const a = p.attrs || {}; return Math.round(p.level * 10 + (a.str || 0) + (a.chk || 0) + (a.agi || 0) + (a.vit || 0)); }
let last = null, lastAt = 0;
export function cached() { return last; }
async function req(method, body) {
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 5000);
  try { const r = await fetch(method === 'GET' ? `${T_API}?id=${playerId()}&x=${Date.now()}` : T_API, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify({ id: playerId(), ...body }) : undefined, signal: ctl.signal, cache: 'no-store' });
    const j = await r.json(); clearTimeout(to); if (j && j.t) { last = j.t; lastAt = Date.now(); if (j.hof) last.hof = j.hof; } return j; }
  catch (e) { clearTimeout(to); return { ok: false, error: 'The tournament server can\'t be reached right now', offline: true }; }
}
export async function fetchT(p) { const j = await req('GET'); if (j.ok && p) settle(p, j.t); return j; }
export async function joinT(p) { const j = await req('POST', { op: 'join', name: p.name, lvl: p.level, pw: power(p) }); if (j.ok) { const t = ensureTourney(p); if (!t.seen[j.t.id]) { t.seen[j.t.id] = 'joined'; t.joined++; } bus.emit('tourney', { type: 'join' }); } return j; }
export async function leaveT() { return req('POST', { op: 'leave' }); }
export async function reportT(p, round, won, secs) { const j = await req('POST', { op: 'report', round, won, secs: Math.round(secs) }); if (j.ok) { if (won) ensureTourney(p).wins++; settle(p, j.t); bus.emit('tourney', { type: 'report', won }); } return j; }
// prizes: marked first (claim), then paid; each tournament pays once per character
export function settle(p, t) {
  if (!p || !t || t.status !== 'done' || !t.joined) return; const tt = ensureTourney(p); const pl = t.place;
  claim(p, 'tny_' + t.id, () => { tt.seen[t.id] = 'done'; tt.best = Math.max(tt.best, pl ? 4 - pl : 0);
    const pr = t.prize && t.prize[pl]; if (pl === 1) tt.champs++; if (pl === 2) tt.finals++;
    if (pr) { p.ryo += pr.ryo; bus.emit('ryo'); if (pr.title) giveTitle(p, pr.title); }
    if (tt.wins >= 1) giveTitle(p, 'Arena Victor'); if (tt.champs >= 3) giveTitle(p, 'Undefeated Champion');
    bus.emit('toast', { text: pl === 1 ? `🏆 You WON the tournament! +${pr.ryo} ryo · title «${pr.title}»` : pl ? `🏆 Tournament over: you placed ${pl === 2 ? '2nd' : 'top 4'} · +${pr.ryo} ryo` : '🏆 Tournament over. Train up and enter the next one!', kind: pl ? 'good' : 'warn' });
    bus.emit('tourney', { type: 'settled', place: pl }); });
}
export function fmtLeft(ms) { ms = Math.max(0, ms); const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h}h ${m}m` : `${m}:${String(x).padStart(2, '0')}`; }

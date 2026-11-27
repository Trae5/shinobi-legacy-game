// v1.120.23 SECRET MYTHIC — the Goku Clan runtime (lazy chunk on the assets host, loaded by src/game/gkHost.js).
// Hidden apples, the server-judged Divine Apple, the 7 forms with real animated transformation cinematics on the player's own rig,
// a moveset per form, the Goku panel, remote form visuals (kc = 'gk<form>') and the discovery announcement.
import { FORMS, MOVES, REQ, ensureGk, owns, reqs, unlocked, tryUnlocks, highest, nextForm, formKey, GAIN, addMastery, dmgMul, defMul, appleSpots, GK_N } from './logic.js';
import { mkVis, mkHair } from './vis.js';
import { mkAudio } from './audio.js'; // v1.120.23d voices + SFX per transformation (files on the assets host)
let GA = null;
let D, game, app, V, H, T; const R = { form: 0, tr: null, mv: null, cd: {}, charge: 0, tDown: 0, hair: null, hairKey: '', aura: null, light: null, boltT: 0, ghostT: 0, pT: 0, chk: 0, q: 0, apples: null, remote: new Map(), seen: null, hud: null, inited: 0 };
const now = () => performance.now() / 1000;
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const toast = (text, kind = 'good') => D.bus.emit('toast', { text, kind });
const P_ = () => app && app.profile; const PL = () => game.player;
const ownerCode = () => { try { return sessionStorage.getItem('shinobi_owner_code_session') || localStorage.getItem('shinobi_owner_login') || ''; } catch (e) { return ''; } };
const isOwner = () => !!(app && app.admin && app.admin.unlocked);
function did() { let d = null; try { d = localStorage.getItem('sl_bug_dev'); if (!d || !/^[a-z0-9]{8,32}$/.test(d)) { d = (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 16); localStorage.setItem('sl_bug_dev', d); } } catch (e) { d = 'nostore' + Math.random().toString(36).slice(2, 10); } return d; }
async function api(body) { const r = await fetch('/api/gk', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ did: did(), ...body }), cache: 'no-store' }); let j = {}; try { j = await r.json(); } catch (e) {} j.status = r.status; return j; }

// ---------------- sound (synthesized, per form) ----------------
const S = {
  t(type, f0, f1, d, v, dl = 0) { try { D.synth.tone(type, f0, f1, d, v, dl); } catch (e) {} }, n(d, f0, f1, q, v, type, dl = 0) { try { D.synth.noise(d, f0, f1, q, v, type, dl); } catch (e) {} },
  rumble(d, v = 0.2, dl = 0) { for (let k = 0; k < d; k += 0.9) { S.n(1.1, 140, 70, 0.7, v, 'lowpass', dl + k); S.t('sine', 48, 42, 1.0, v * 0.7, dl + k); } },
  rise(d, f0, f1, v = 0.08, dl = 0) { S.t('sawtooth', f0, f1, d, v, dl); S.t('square', f0 * 0.5, f1 * 0.5, d, v * 0.5, dl); S.n(Math.min(1.4, d), 300, 3200, 1.2, v * 1.4, 'bandpass', dl + Math.max(0, d - 1.4)); },
  crackle(n, v = 0.12, dl = 0, span = 1) { for (let i = 0; i < n; i++) S.n(0.05 + Math.random() * 0.06, 6000, 2500, 0.8, v, 'highpass', dl + Math.random() * span); },
  boom(v = 0.5, dl = 0) { S.t('sine', 95, 26, 1.3, v, dl); S.n(1.2, 1400, 60, 0.6, v * 0.9, 'lowpass', dl); S.t('square', 60, 30, 0.35, v * 0.3, dl); S.n(0.4, 5000, 900, 0.5, v * 0.4, 'highpass', dl); },
  roar(d, base = 120, v = 0.05, dl = 0) { for (let k = 0; k < d; k += 0.25) S.t('sawtooth', base + Math.sin(k * 9) * 12 + k * 18, base + 30 + k * 18, 0.3, v, dl + k); },
  choir(notes, d, v = 0.05, dl = 0) { for (const f of notes) { S.t('sine', f, f, d, v, dl); S.t('triangle', f * 1.004, f * 1.004, d, v * 0.6, dl + 0.03); } },
  bells(notes, v = 0.07, dl = 0) { notes.forEach((f, i) => { S.t('sine', f, f, 1.6, v, dl + i * 0.11); S.t('sine', f * 2.01, f * 2.01, 0.9, v * 0.4, dl + i * 0.11); }); },
  beat(v = 0.25, dl = 0) { S.t('sine', 62, 38, 0.22, v, dl); S.t('sine', 58, 36, 0.2, v * 0.7, dl + 0.26); },
  whoosh(v = 0.15, dl = 0) { S.n(0.45, 400, 2400, 1.4, v, 'bandpass', dl); },
  zap(v = 0.12, dl = 0) { S.n(0.12, 7000, 1800, 2, v, 'bandpass', dl); S.t('square', 900, 220, 0.12, v * 0.4, dl); },
};
const SND = { // [time, fn] per transformation
  1: [[0.1, () => S.rumble(3.4, 0.16)], [0.5, () => S.rise(2.9, 70, 220, 0.05)], [1.6, () => S.roar(1.8, 110)], [3.35, () => { S.boom(0.55); S.choir([392, 494, 587], 1.6, 0.03, 0.05); }]],
  2: [[0.1, () => S.rumble(3.6, 0.2)], [0.6, () => { S.rise(3, 90, 300, 0.06); S.crackle(28, 0.1, 0, 3); }], [1.2, () => S.roar(2.2, 135)], [3.55, () => { S.boom(0.62); S.crackle(16, 0.16, 0, 1); }]],
  3: [[0.1, () => S.rumble(7, 0.22)], [0.8, () => S.rise(6.2, 60, 260, 0.05)], [1.5, () => S.crackle(40, 0.09, 0, 5.4)], [2.2, () => S.roar(4.6, 100, 0.045)], [6.95, () => { S.boom(0.7); S.boom(0.45, 0.35); S.choir([330, 415, 494, 659], 2.2, 0.03, 0.1); }]],
  4: [[0.2, () => S.choir([262, 330, 392], 2.6, 0.04)], [2.0, () => S.choir([294, 370, 440, 587], 2.8, 0.04)], [2.4, () => S.rise(2.3, 110, 220, 0.025)], [4.75, () => { S.boom(0.38); S.bells([784, 988, 1175, 1568], 0.06); }]],
  5: [[0.2, () => S.choir([233, 311, 392], 1.8, 0.035)], [1.8, () => { S.rumble(2.6, 0.18); S.rise(2.5, 120, 420, 0.05); S.crackle(30, 0.1, 0.4, 2.2); }], [4.35, () => { S.boom(0.62); S.bells([622, 784, 932], 0.05, 0.1); }]],
  6: [[0.3, () => S.beat(0.28)], [1.3, () => S.beat(0.3)], [2.3, () => S.beat(0.32)], [2.7, () => S.bells([1046, 1318, 1568, 2093], 0.05)], [3.3, () => S.beat(0.34)], [3.8, () => S.choir([523, 659, 784, 1046], 2.2, 0.03)], [4.6, () => S.rise(0.6, 300, 1400, 0.03)], [5.15, () => { S.boom(0.6); S.n(1.2, 9000, 2000, 0.4, 0.2, 'highpass'); S.bells([2093, 2637, 3136], 0.04, 0.2); }]],
  0: [[0, () => { S.n(0.9, 1800, 200, 0.6, 0.12, 'lowpass'); S.t('sine', 300, 90, 0.7, 0.06); }]],
};

// ---------------- the rig: poses written onto the player's real character parts (after the game animates it) ----------------
const NEU = { hipsY: 0, tilt: 0, twist: 0, headX: 0, headY: 0, lA: 0.06, lAz: 0.08, lE: -0.22, rA: 0.06, rAz: 0.08, rE: -0.22, lL: 0, lLz: 0, lK: 0.05, rL: 0, rLz: 0, rK: 0.05, float: 0 };
const POSE = {
  stand: {},
  ready: { hipsY: -0.06, tilt: 0.12, lA: -0.95, lAz: 0.15, lE: -1.6, rA: -0.55, rAz: 0.22, rE: -1.75, lL: -0.42, lLz: 0.14, lK: 0.55, rL: 0.28, rLz: 0.14, rK: 0.42 },
  crouch: { hipsY: -0.1, tilt: 0.18, headX: 0.3, lA: 0.3, lAz: 0.42, lE: -1.4, rA: 0.3, rAz: 0.42, rE: -1.4, lL: -0.36, lLz: 0.22, lK: 0.72, rL: -0.36, rLz: 0.22, rK: 0.72 },
  roar: { hipsY: -0.12, tilt: -0.34, headX: -0.6, lA: 0.6, lAz: 0.78, lE: -1.05, rA: 0.6, rAz: 0.78, rE: -1.05, lL: -0.32, lLz: 0.3, lK: 0.66, rL: -0.32, rLz: 0.3, rK: 0.66 },
  release: { hipsY: -0.05, tilt: -0.12, headX: -0.22, lA: -0.35, lAz: 1.3, lE: -0.12, rA: -0.35, rAz: 1.3, rE: -0.12, lL: -0.18, lLz: 0.26, lK: 0.32, rL: -0.18, rLz: 0.26, rK: 0.32 },
  meditate: { hipsY: -0.02, headX: 0.2, lA: -1.2, lAz: -0.42, lE: -1.45, rA: -1.2, rAz: -0.42, rE: -1.45, lK: 0.08, rK: 0.08 },
  rise: { tilt: -0.06, headX: -0.28, lA: -0.25, lAz: 0.62, lE: -0.32, rA: -0.25, rAz: 0.62, rE: -0.32, lL: 0.12, lK: 0.55, rL: -0.18, rK: 0.32, float: 0.6 },
  calm: { headX: 0.04, lA: 0.08, lAz: 0.16, lE: -0.3, rA: -1.3, rAz: 0.06, rE: -0.22, lL: -0.14, lLz: 0.12, lK: 0.24, rL: 0.1, rLz: 0.12, rK: 0.14 },
  uiIdle: { hipsY: -0.03, headX: 0.04, lA: 0.12, lAz: 0.22, lE: -0.55, rA: -0.35, rAz: 0.12, rE: -1.05, lL: -0.2, lLz: 0.12, lK: 0.3, rL: 0.14, rLz: 0.12, rK: 0.2 },
  beamCharge: { hipsY: -0.1, tilt: 0.12, twist: 0.75, lA: 0.35, lAz: -0.25, lE: -1.55, rA: 0.42, rAz: -0.1, rE: -1.35, lL: -0.5, lLz: 0.2, lK: 0.6, rL: 0.35, rLz: 0.2, rK: 0.5 },
  beamFire: { hipsY: -0.08, tilt: 0.16, lA: -1.55, lAz: -0.18, lE: -0.05, rA: -1.55, rAz: -0.18, rE: -0.05, lL: -0.55, lLz: 0.18, lK: 0.5, rL: 0.42, rLz: 0.18, rK: 0.35 },
  punchR: { tilt: 0.22, twist: -0.55, rA: -1.62, rAz: 0.02, rE: -0.02, lA: -0.7, lAz: 0.1, lE: -1.7, lL: -0.42, lK: 0.42, rL: 0.32, rK: 0.22 },
  punchL: { tilt: 0.22, twist: 0.55, lA: -1.62, lAz: 0.02, lE: -0.02, rA: -0.7, rAz: 0.1, rE: -1.7, lL: 0.32, lK: 0.22, rL: -0.42, rK: 0.42 },
  slamUp: { tilt: -0.22, headX: -0.35, lA: -2.9, lAz: 0.32, lE: -0.4, rA: -2.9, rAz: 0.32, rE: -0.4, lL: -0.1, lK: 0.2, rL: -0.1, rK: 0.2, float: 0.35 },
  slamDown: { hipsY: -0.24, tilt: 0.62, headX: 0.2, lA: -1.05, lAz: 0.42, lE: -0.25, rA: -1.05, rAz: 0.42, rE: -0.25, lL: -0.72, lLz: 0.2, lK: 1.05, rL: -0.72, rLz: 0.2, rK: 1.05 },
  dash: { tilt: 0.72, lA: 1.2, lAz: 0.18, lE: -0.3, rA: 1.2, rAz: 0.18, rE: -0.3, lL: -0.6, lK: 0.6, rL: 0.6, rK: 1.0 },
  kick: { tilt: -0.25, twist: -0.6, lA: -0.4, lAz: 0.5, rA: 0.3, rAz: 0.6, rL: -1.55, rK: 0.1, lL: 0.1, lK: 0.25 },
};
function rigOf(m) { const P = m.parts; if (P.gkRig) return P.gkRig; const v0 = new T.Vector3(), v1 = new T.Vector3(); const out = (piv, ref, rotK) => { const r0 = piv.rotation.z; piv.rotation.z = 0; ref.updateMatrixWorld(true); ref.getWorldPosition(v0); P.torso.worldToLocal(v0); piv.rotation.z = 0.6; ref.updateMatrixWorld(true); ref.getWorldPosition(v1); P.torso.worldToLocal(v1); piv.rotation.z = r0; return Math.sign(Math.abs(v1.x) - Math.abs(v0.x)) || 1; };
  let sL = 1, sLL = 1; try { sL = out(P.armL.sh, P.armL.el); sLL = out(P.legL.hp, P.legL.kn); } catch (e) {}
  return (P.gkRig = { sL, sLL, hy: P.hips.position.y }); }
const cur = {}; for (const k in NEU) cur[k] = NEU[k];
function poseMix(a, b, k) { const A = { ...NEU, ...POSE[a] }, B = { ...NEU, ...POSE[b] }, o = {}; for (const kk in NEU) o[kk] = lerp(A[kk], B[kk], k); return o; }
function track(tr, t) { let i = 0; while (i + 1 < tr.length && tr[i + 1][0] <= t) i++; const a = tr[i], b = tr[i + 1]; if (!b) return poseMix(a[1], a[1], 0); return poseMix(a[1], b[1], ease((t - a[0]) / Math.max(0.01, b[0] - a[0]))); }
// w = how much of the pose wins over the game's own animation (blends in/out smoothly), shake = body tremble while powering up
function applyPose(m, q, w, shake = 0) { const P = m.parts, rg = rigOf(m), b = m.body; const j = () => (Math.random() - 0.5) * shake;
  const L = (o, k, v) => { o[k] = lerp(o[k], v, w); };
  L(P.hips.position, 'y', rg.hy + q.hipsY + j() * 0.08); L(b.rotation, 'x', q.tilt + j() * 0.3); L(P.torso.rotation, 'y', q.twist + j() * 0.3); L(P.head.rotation, 'x', q.headX + j() * 0.4); L(P.head.rotation, 'y', q.headY);
  L(P.armL.sh.rotation, 'x', q.lA + j()); L(P.armL.sh.rotation, 'z', rg.sL * q.lAz); L(P.armL.el.rotation, 'x', q.lE + j());
  L(P.armR.sh.rotation, 'x', q.rA + j()); L(P.armR.sh.rotation, 'z', -rg.sL * q.rAz); L(P.armR.el.rotation, 'x', q.rE + j());
  L(P.legL.hp.rotation, 'x', q.lL); L(P.legL.hp.rotation, 'z', rg.sLL * q.lLz); L(P.legL.kn.rotation, 'x', q.lK); L(P.legR.hp.rotation, 'x', q.rL); L(P.legR.hp.rotation, 'z', -rg.sLL * q.rLz); L(P.legR.kn.rotation, 'x', q.rK);
  if (P.kunai) P.kunai.visible = false; if (q.float) m.root.position.y += q.float * w; }
const handPos = (m, side, out) => { const a = side ? m.parts.armR : m.parts.armL; out.set(0, -0.36, 0.02); return a.el.localToWorld(out); };

// ---------------- transformation cinematics: Preparation -> Transformation -> Completion, per form ----------------
// cam keys: [t, yaw (deg, 0 = in front of the face), dist, height, lookY]; poses: [t, pose]; rel = the completion burst
const CINE = {
  1: { len: 5.4, prep: 1.5, rel: 3.4, flick: [1.95, 2.2, 2.55, 2.75, 3.0], hairAt: 3.4, shake: [1.5, 3.4, 0.35],
    poses: [[0, 'stand'], [0.45, 'crouch'], [1.5, 'crouch'], [1.9, 'roar'], [3.3, 'roar'], [3.55, 'release'], [4.5, 'release'], [5.4, 'ready']],
    cam: [[0, 25, 4.6, 1.5, 1.1], [1.4, 35, 2.8, 0.45, 1.35], [3.25, 12, 2.5, 0.25, 1.5], [3.6, 8, 4.2, 0.9, 1.3], [5.4, 0, 4.8, 1.7, 1.25]], fov: [[0, 0], [3.3, -10], [3.5, 10], [5.4, 0]] },
  2: { len: 5.8, prep: 1.0, rel: 3.6, flick: [1.6, 1.8, 2.05], hairAt: 2.3, shake: [1.0, 3.6, 0.55], bolts: [1.0, 99],
    poses: [[0, 'stand'], [0.35, 'crouch'], [1.0, 'roar'], [2.2, 'crouch'], [2.6, 'roar'], [3.5, 'roar'], [3.7, 'release'], [4.8, 'release'], [5.8, 'ready']],
    cam: [[0, -25, 4.2, 1.3, 1.1], [0.9, -65, 2.95, 0.6, 1.3], [2, 45, 2.75, 0.35, 1.45], [3.45, 10, 2.35, 0.35, 1.5], [3.75, 0, 4.8, 1.1, 1.3], [5.8, 0, 4.8, 1.7, 1.25]], fov: [[0, 0], [3.5, -12], [3.7, 14], [5.8, 0]] },
  3: { len: 9.2, prep: 1.6, rel: 7.0, hairAt: 2.0, grow: [2.6, 6.8], shake: [1.6, 7.0, 0.6], bolts: [2.0, 99], orbit: 1,
    poses: [[0, 'stand'], [0.6, 'crouch'], [1.6, 'crouch'], [2.1, 'roar'], [4.2, 'crouch'], [4.7, 'roar'], [6.9, 'roar'], [7.15, 'release'], [8.3, 'release'], [9.2, 'ready']],
    cam: [[0, 0, 4.6, 1.4, 1.1], [1.6, 40, 3.4, 0.5, 1.3], [3, 130, 3.6, 0.8, 1.4], [4.4, 230, 3.4, 0.4, 1.5], [5.8, 320, 2.6, 0.3, 1.6], [6.9, 360, 2.65, 0.35, 1.5], [7.2, 360, 5.4, 1.5, 1.4], [9.2, 360, 5, 1.8, 1.3]], fov: [[0, 0], [6.9, -12], [7.1, 16], [9.2, 0]] },
  4: { len: 6.6, prep: 2.0, rel: 4.8, fade: [2.4, 4.6], shake: [4.4, 4.9, 0.12], float: 1,
    poses: [[0, 'stand'], [0.7, 'meditate'], [2.0, 'meditate'], [2.6, 'rise'], [4.6, 'rise'], [5.0, 'release'], [5.8, 'release'], [6.6, 'ready']],
    cam: [[0, 15, 4.6, 1.4, 1.2], [2, 40, 3.3, 1, 1.45], [4.4, 95, 2.9, 0.4, 1.9], [5, 100, 4.6, 1.2, 1.7], [6.6, 0, 4.8, 1.7, 1.25]], fov: [[0, 0], [4.6, -6], [5.0, 6], [6.6, 0]] },
  5: { len: 6.4, prep: 1.7, rel: 4.4, hairAt: 4.4, shake: [1.9, 4.4, 0.42], bolts: [2.1, 99], orbitP: 1,
    poses: [[0, 'stand'], [0.5, 'meditate'], [1.7, 'meditate'], [2.1, 'crouch'], [2.6, 'roar'], [4.3, 'roar'], [4.5, 'release'], [5.5, 'release'], [6.4, 'ready']],
    cam: [[0, -20, 4.4, 1.3, 1.2], [1.6, -55, 2.6, 0.8, 1.5], [3, 25, 2.85, 0.4, 1.45], [4.3, 0, 2.45, 0.55, 1.5], [4.6, 0, 5.2, 1.4, 1.35], [6.4, 0, 4.8, 1.7, 1.25]], fov: [[0, 0], [4.3, -12], [4.5, 14], [6.4, 0]] },
  6: { len: 7.4, prep: 2.4, rel: 5.2, eyesAt: 3.0, fade: [4.0, 5.1], shake: [5.1, 5.3, 0.15], still: 1, orbitP: 1, bolts: [5.0, 99],
    poses: [[0, 'stand'], [0.8, 'calm'], [4.8, 'calm'], [5.25, 'release'], [6.2, 'uiIdle'], [7.4, 'uiIdle']],
    cam: [[0, 10, 4.4, 1.3, 1.2], [2.2, 20, 2.85, 0.9, 1.5], [2.7, 6, 1.4, 1.62, 1.5], [3.7, 4, 1.3, 1.66, 1.5], [4.4, 40, 2.6, 0.7, 1.5], [5.15, 30, 2.45, 0.5, 1.5], [5.5, 20, 6.2, 1.8, 1.3], [7.4, 0, 4.8, 1.7, 1.25]], fov: [[0, 0], [3.5, -14], [5.1, -6], [5.3, 18], [7.4, 0]] },
};
function keyAt(keys, t) { let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= t) i++; const a = keys[i], b = keys[i + 1]; if (!b) return a.slice(1); const k = ease((t - a[0]) / Math.max(0.01, b[0] - a[0])); return a.slice(1).map((v, j) => lerp(v, b[j + 1], k)); }

// hair sets per form, cached per model (built once, then only shown / hidden / tinted)
// v1.120.23c: the key includes the head's mesh set: the 3D body (gear3d buildBody) replaces the classic head meshes after load, so a hair set
// fitted (and a baked-hair scan cached) on the old head no longer sat on the new one ("the hair is not synced to the head")
const headSig = (m) => { let n = 0; m.parts.head.traverse(o => { if (o.isMesh && !o.userData.gkOwn) { for (let q = o.parent; q && q !== m.parts.head; q = q.parent) if (q.name && q.name.startsWith('g3:')) return; n++; } }); return m.root.uuid + (m.root.userData.g3bodyOn ? ':b' : ':c') + n; };
function hairSet(m, f) { const ap = (P_() || {}).appearance || {}; const k = headSig(m); if (R.hairM !== k) { if (R.hairs) for (const h of Object.values(R.hairs)) if (h.g.parent) h.g.parent.remove(h.g); R.hairs = {}; R.hairM = k; delete m.parts.gkHair0; }
  if (!R.hairs[f]) { const hs = H.build(m, ap, f); hs.g.visible = false; m.parts.head.add(hs.g); R.hairs[f] = hs; } return R.hairs[f]; }
function showHair(m, f, grow = true) { const ap = (P_() || {}).appearance || {}; for (const k in (R.hairs || {})) if (+k !== f) R.hairs[k].g.visible = false;
  if (f === 0) { hairSet(m, 1); H.bakedHair(m, true); H.hairTint(m, owns(P_()) ? FORMS[0].hair : null); } else { const hs = hairSet(m, f); H.bakedHair(m, false); hs.g.visible = true; if (grow) R.growT = 0; hs.mat.color.set(FORMS[f].hair); hs.mat.emissive.set(FORMS[f].glow); }
  H.eyes(m, f === 6 ? FORMS[6].eyes : null); R.shownHair = f; }
function animHair(dt, intensity) { const hs = R.hairs && R.hairs[R.shownHair]; if (!hs || !hs.g.visible) return; const t = now(); R.growT = (R.growT ?? 1) + dt; const gk = 0.55 + 0.45 * ease(R.growT / 0.32);
  hs.spikes.forEach((s, i) => { s.scale.set(1, gk * (1 + Math.sin(t * 9 + i * 1.7) * 0.03 * intensity), 1); s.quaternion.copy(s.userData.q0); s.rotateX(Math.sin(t * 6 + i) * 0.035 * intensity); s.rotateZ(Math.cos(t * 5 + i * 0.7) * 0.035 * intensity); });
  hs.mane.forEach((p, i) => { p.rotation.x = 0.08 + Math.sin(t * 2.2 - i * 0.55) * 0.07 * (0.4 + intensity) + (i ? 0.05 : 0.18); p.rotation.z = Math.sin(t * 1.7 - i * 0.4) * 0.05; });
  hs.mat.emissiveIntensity = R.shownHair ? 0.45 + 0.25 * intensity + Math.sin(t * 14) * 0.05 * intensity : 0; }
// aura: two shader shells on the model root (inner white-hot, outer form colour)
function auraFor(m) { if (R.auraM === m.root.uuid && R.aura) return R.aura; if (R.aura) for (const l of R.aura) if (l.mesh.parent) l.mesh.parent.remove(l.mesh);
  R.aura = [V.auraLayer(0.82, 0.92, 1.6), V.auraLayer(1.18, 1.12, 2.2, 1)]; for (const l of R.aura) m.root.add(l.mesh); R.auraM = m.root.uuid; return R.aura; }
function setAura(m, f, inten, mix = null, fl = 1) { const A = auraFor(m), F = FORMS[f]; const t = now(); const c1 = V.col(F.aura), c2 = V.col(F.aura2); if (mix) { c1.lerp(V.col(FORMS[mix[0]].aura), 1 - mix[1]); c2.lerp(V.col(FORMS[mix[0]].aura2), 1 - mix[1]); }
  const style = f === 4 ? [0.7, 1.4, 1.0] : f === 6 ? [0.6, 1.9, 2.2] : f === 3 ? [1.35, 3.2, 3.5] : f === 0 ? [0.5, 1.8, 2.5] : [1.0, 2.6, 3.0]; // flame amount, speed, wave
  A.forEach((l, i) => { l.u.uT.value = t; l.u.uC.value.copy(i ? c1 : c2.clone().lerp(c1, 0.35)); l.u.uC2.value.copy(i ? c1.clone().lerp(c2, 0.3) : c2); l.u.uI.value = inten * (i ? 1 : 0.75); l.u.uFl.value = style[0] * fl; l.u.uSp.value = style[1]; l.u.uWv.value = style[2]; l.mesh.visible = inten > 0.01;
    const sc = (f === 3 ? 1.25 : f === 6 ? 0.92 : 1) * (1 + 0.04 * Math.sin(t * 7 + i)); l.mesh.scale.set(sc, sc * (f === 3 ? 1.12 : 1), sc); }); }
function lightFor(f, inten) { if (!R.light) R.light = V.lightAt(0xffffff, 0, 9); const pl = PL(); if (!pl) return; R.light.color.set(FORMS[f].light); R.light.intensity = inten; R.light.position.set(pl.pos.x, pl.pos.y + 1.3, pl.pos.z); }
// lightning crawling over the body (and sky strikes during some transformations)
function bodyBolts(pl, f, n, reach = 1) { if (!T) return; const out = []; const c = pl.pos; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, y0 = 0.3 + Math.random() * 1.6, r0 = 0.32 + Math.random() * 0.2;
    const A = new T.Vector3(c.x + Math.cos(a) * r0, c.y + y0, c.z + Math.sin(a) * r0), a2 = a + (Math.random() - 0.5) * 1.6, B = new T.Vector3(c.x + Math.cos(a2) * (r0 + 0.25 * reach), c.y + y0 + (Math.random() - 0.3) * 0.9 * reach, c.z + Math.sin(a2) * (r0 + 0.25 * reach));
    out.push({ pts: V.BL.jag(A, B, 6, 0.16), w: 0.012 + Math.random() * 0.01 }); }
  return out; }
function skyBolt(at, out) { const top = new T.Vector3(at.x + (Math.random() - 0.5) * 2, at.y + 9, at.z + (Math.random() - 0.5) * 2); out.push({ pts: V.BL.jag(top, at.clone(), 12, 0.9), w: 0.05 }); }

// ---------------- the transformation runner ----------------
function startTransform(to, opt = {}) { const pl = PL(), p = P_(); if (R.mv && opt.force !== 0) endMove(); if (!pl || !p || pl.dead || R.tr) return false; const g = ensureGk(p); const from = R.form; if (to === from) return false;
  if (to > 0 && !unlocked(p, to) && !opt.force) { toast(`🔒 ${FORMS[to].name} is still locked. Open the Goku panel to see what it needs.`, 'warn'); return false; }
  const F = FORMS[to]; if (to > from && g.ki < F.cost && !opt.free) { toast(`Not enough ki for ${F.name} (${F.cost} needed). Hold T to charge.`, 'warn'); try { D.sfx.error(); } catch (e) {} return false; }
  if (to > from && !opt.free) g.ki -= F.cost;
  const cine = to > 0 && CINE[to] && app.settings && app.settings.gkCine !== false && !opt.quick;
  const C = cine ? CINE[to] : (to ? { len: 1.5, prep: 0.3, rel: 0.8, hairAt: 0.8, quick: 1, shake: [0.25, 0.8, 0.3], poses: [[0, 'stand'], [0.25, 'crouch'], [0.6, 'roar'], [0.85, 'release'], [1.5, 'ready']] } : { len: 1.1, prep: 0.2, rel: 0.4, hairAt: 0.4, quick: 1, down: 1, poses: [[0, 'stand'], [0.3, 'crouch'], [1.1, 'stand']] });
  const hb = new T.Vector3(); pl.model.parts.head.getWorldPosition(hb);
  const tr = { to, from, t: 0, C, cine, fired: new Set(), yaw: pl.yaw, k: Math.max(0.7, (hb.y - pl.pos.y) / 1.75), fov0: game.camera.fov, relDone: false, rocks: [], flick: 0, bolts: [], boltT: 0 };
  tr.snd = cine ? SND[to] : to ? [[0, () => S.rise(0.8, 90, 260, 0.05)], [0.78, () => S.boom(0.4)]] : SND[0];
  try { if (GA && GA.start(tr)) tr.snd = []; } catch (e) {}
  if (cine) { tr.inp = app.input ? app.input.enabled : true; if (app.input) { app.input.enabled = false; if (app.input.releaseLock) app.input.releaseLock(); }
    const top = D.h('div', { class: 'cbar top' }), bot = D.h('div', { class: 'cbar bot' }); const skip = D.h('button', { class: 'btn small cSkip', id: 'gkSkip', onclick: (e) => { e.stopPropagation(); if (tr.t < C.rel - 0.05) tr.t = C.rel - 0.05; } }, 'Skip ▸');
    const title = D.h('div', { class: 'gkTitle', id: 'gkTitle' }, F.name.toUpperCase()); tr.el = D.h('div', { id: 'gkCine', class: 'spawnCine' }, top, bot, title, skip); D.$('#ui').append(tr.el); requestAnimationFrame(() => tr.el.classList.add('on'));
    app.cineActive = true; app.cine = { update() {}, end: () => finishTransform(), get t() { return tr.t; }, seek(s) { tr.t = s; } }; document.body.classList.add('cineOn'); if (app.touchUi && app.touchUi.show) app.touchUi.show(false); }
  R.tr = tr; R.charge = 0; return true; }
function runTransform(dt) { const tr = R.tr, C = tr.C, pl = PL(); if (!pl || pl.dead) return finishTransform(); const m = pl.model; tr.t += Math.min(dt, 0.05); const t = tr.t, to = tr.to, from = tr.from, F = FORMS[to];
  pl.setState('cast'); pl.t = 0.2; pl.pendingJutsu = null; pl.dashT = 0; pl.yaw = tr.yaw;
  for (const [st, fn] of tr.snd) if (t >= st && !tr.fired.has(st)) { tr.fired.add(st); try { fn(); } catch (e) {} }
  const w = Math.min(1, t / 0.35, Math.max(0, (C.len - t) / 0.45)); const sh = C.shake && t > C.shake[0] && t < C.shake[1] ? C.shake[2] * (0.35 + 0.65 * (t - C.shake[0]) / (C.shake[1] - C.shake[0])) : 0;
  applyPose(m, track(C.poses, t), w, sh);
  // hair: the old form until the change, gold/black flicker before it, a slow colour fade (God, Ultra Instinct), the SS3 mane growing
  if (C.flick) { const n = C.flick.filter(x => t >= x).length; if (n !== tr.flick && t < C.hairAt) { tr.flick = n; showHair(m, n % 2 ? to : from, false); if (n % 2) { V.flash(F.aura, 0.25); try { D.synth.noise(0.12, 4000, 1500, 1, 0.1, 'bandpass'); } catch (e) {} } } }
  if (C.fade && t >= C.fade[0] && !tr.faded) { tr.faded = 1; showHair(m, to, false); V.flash(0xffffff, 0.3); }
  if (C.fade && tr.faded && t < C.fade[1] + 0.2) { const k = ease((t - C.fade[0]) / (C.fade[1] - C.fade[0])); const hs = R.hairs[to]; hs.mat.color.copy(V.col(from === 0 ? 0x14141a : FORMS[from].hair).lerp(V.col(F.hair), k)); hs.mat.emissive.copy(V.col(0x000000).lerp(V.col(F.glow), k)); }
  if (C.eyesAt && t >= C.eyesAt && !tr.eyes) { tr.eyes = 1; H.eyes(m, F.eyes); V.flash(0xdfe8ff, 0.35); try { S.bells([2093, 2637], 0.05); } catch (e) {} }
  if (!C.fade && t >= C.hairAt && R.shownHair !== to && !tr.hairDone) { tr.hairDone = 1; showHair(m, to); }
  if (C.grow && R.hairs[to]) { const k = ease((t - C.grow[0]) / (C.grow[1] - C.grow[0])); const mn = R.hairs[to].mane[0]; if (mn) mn.scale.setScalar(Math.max(0.04, k)); }
  // aura + light: gathering (prep), building with flicker (transformation), the release, then the settled form
  let ai = 0, mix = null; const pre = t < C.prep, mid = t >= C.prep && t < C.rel; const flick = 0.8 + Math.random() * 0.4;
  if (C.down) ai = Math.max(0, 1 - t / 0.6); else if (C.still) ai = t < 4.0 ? 0.05 * ease(t / 2) : t < C.rel ? 0.6 * ease((t - 4.0) / 1.0) : 1.0;
  else if (pre) ai = 0.35 * ease(t / C.prep); else if (mid) ai = (0.45 + 0.55 * ease((t - C.prep) / (C.rel - C.prep))) * (to === 4 ? 1 : flick); else ai = Math.max(1, 2.3 - (t - C.rel) * 1.6);
  if (pre && from === 0) mix = [0, 0.15]; else if (t < C.hairAt && !C.fade) mix = [from, 0.35];
  setAura(m, C.down ? from : to, ai, mix, to === 4 ? 0.8 : 1); lightFor(C.down ? from : to, (C.down ? 0 : 2.4) * ai + (t >= C.rel && t < C.rel + 0.25 ? 12 : 0));
  // particles + ground: dust and rising ki in the preparation, converging energy, rocks lifting, cracks and waves in the transformation
  const at = pl.pos, foot = new T.Vector3(at.x, at.y + 0.08, at.z), chest = new T.Vector3(at.x, at.y + 1.15 * tr.k, at.z); tr.pT = (tr.pT || 0) - dt;
  if (tr.pT <= 0 && !C.down) { tr.pT = 0.045; const cA = to === 4 ? 0xff5040 : to === 6 ? 0xe8f0ff : F.aura;
    if (!C.still || t > 1.2) V.PT.emit(foot, { n: to === 3 ? 6 : 3, color: 0xb8a68a, color2: 0x7a6a58, speed: mid ? 4.5 : 2.2, flat: 1, life: 0.9, size: 0.55, sizeEnd: 1.1, drag: 1.6, spread: 0.9 });
    V.PT.emit(chest, { n: C.still ? 1 : 3, color: cA, color2: F.aura2, speed: 0.6, up: 1, rise: to === 6 ? 0.6 : 2.4, life: to === 6 ? 2.6 : 1.0, size: 0.16, spread: 1.6, spreadY: 2.2, drag: 0.4 });
    if (mid && !C.still) { const a = Math.random() * 6.283, r = 2.4; const src = new T.Vector3(at.x + Math.cos(a) * r, at.y + 0.4 + Math.random() * 2, at.z + Math.sin(a) * r); V.PT.emit(src, { n: 2, color: F.aura2, speed: 4.2, dir: new T.Vector3(-Math.cos(a), 0.15, -Math.sin(a)), life: 0.5, size: 0.12, drag: 0 }); }
    if ((C.orbitP || to === 6) && t > (to === 6 ? 1.0 : 1.2)) V.PT.emit(new T.Vector3(at.x + 1.2, at.y + 0.5 + Math.random() * 1.6, at.z), { n: 2, color: F.aura2, color2: F.aura, speed: 0.1, life: 2.2, size: 0.13, orbit: at.clone(), ow: to === 6 ? 1.2 : 3.2, spread: 0.6, drag: 0 });
    if (to === 4 && mid) V.PT.emit(new T.Vector3(at.x, at.y + 0.2, at.z), { n: 3, color: 0xff6040, color2: 0xffc070, speed: 0.4, rise: 1.6, life: 1.6, size: 0.2, spread: 1.4, drag: 0.3 }); }
  if (!tr.rocksDone && !C.quick && t > C.prep * 0.6 && to !== 4 && to !== 6) { tr.rocksDone = 1; tr.rocks = V.rocks(at, to === 3 ? 22 : 12, 3.2, C.rel - t + 0.25, to === 3 ? 2.6 : 1.6); }
  if (to === 3 && !C.quick) { for (const ct of [1.8, 4.6]) if (t >= ct && !tr['c' + ct]) { tr['c' + ct] = 1; V.cracks(at, ct < 3 ? 7 : 12, ct < 3 ? 2.6 : 4.6); game.shake(0.35); } }
  if (to === 3 && mid && !C.quick) { tr.wv = (tr.wv || 0) - dt; if (tr.wv <= 0 && t > 2.2) { tr.wv = 0.75; V.shock(at, F.aura, 0.6, 7, 0.9, 0.08 + Math.random() * 0.4, 0.3); try { S.whoosh(0.08); } catch (e) {} } }
  // lightning (SS2, SS3, Blue, UI) and the SS2 sky strikes
  if (C.bolts && t > C.bolts[0] && F.bolt) { tr.boltT -= dt; if (tr.boltT <= 0) { tr.boltT = 0.07; const B = bodyBolts(pl, to, mid ? 4 : 2, 1.2); if (to === 2 && mid && Math.random() < 0.18) { skyBolt(new T.Vector3(at.x + (Math.random() - 0.5) * 6, at.y, at.z + (Math.random() - 0.5) * 6), B); try { S.zap(0.14); } catch (e) {} } V.BL.setColor(F.bolt); V.BL.build(B); if (Math.random() < 0.3) try { S.zap(0.05); } catch (e) {} } }
  else if (!F.bolt) V.BL.clear();
  // the completion: one huge energy release
  if (!tr.relDone && t >= C.rel) { tr.relDone = 1; if (C.down) { V.PT.emit(chest, { n: 26, color: 0xe8e8e8, speed: 1.5, rise: 1.4, life: 1.2, size: 0.4, sizeEnd: 0.9, spread: 0.8 }); }
    else { const big = C.quick ? 0.55 : 1; V.flash(F.aura, C.quick ? 0.5 : 1); V.sphereBurst(chest, F.aura2, (to === 3 ? 7 : to === 6 ? 6 : 5) * big, 0.7); V.shock(at, F.aura, 0.5, 10 * big, 0.8); V.shock(at, 0xffffff, 0.3, 6 * big, 0.6, 0.6, 0.15);
      if (!C.quick) { V.shock(at, F.aura2, 0.5, 15, 1.2, 1.2, 0.4); V.cracks(at, to === 3 ? 0 : 6, 2.2); }
      V.PT.emit(foot, { n: 80 * big, color: 0xc8b496, color2: F.aura, speed: 12 * big, flat: 1, life: 1.1, size: 0.6, sizeEnd: 1.4, drag: 1.4, spread: 0.6 });
      V.PT.emit(chest, { n: 60 * big, color: F.aura2, color2: F.aura, speed: 9 * big, up: 1, life: 0.9, size: 0.22, drag: 1.2 });
      if (to === 4 && !C.quick) { const pil = new T.Mesh(new T.CylinderGeometry(1.4, 1.8, 24, 24, 1, true), new T.MeshBasicMaterial({ color: 0xff3a40, transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); pil.position.set(at.x, at.y + 12, at.z); game.fx.addMesh(pil, 1.6, (o, tt) => { o.material.opacity = 0.6 * (1 - tt / 1.6); o.scale.set(1 + tt * 0.6, 1, 1 + tt * 0.6); }); }
      if (to === 6 && !C.quick) { V.sphereBurst(chest, 0xffffff, 11, 1.0); V.shock(at, 0xdfe8ff, 0.4, 22, 1.4, 1.0, 0.25); }
      game.shake(C.quick ? 0.3 : 0.7); try { D.aoe(game, at, 6 * big, 'player', (e) => D.applyHit(game, e, { dmg: 6, from: pl, kind: 'jutsu', knock: 14, launch: 4 })); } catch (e) {} } }
  try { if (GA) GA.sync(tr, dt); beats(tr, pl, t); } catch (e) {}
  if (tr.cine) cineCam(tr, pl); V.vignette(F.aura, C.still && t < C.rel ? 0.55 : tr.cine && mid ? 0.25 : 0);
  if (C.still) { const cv = document.getElementById('game'); if (cv) cv.style.filter = t < C.rel ? `saturate(${Math.max(0.25, 1 - t / 2)})` : ''; }
  if (tr.el) { const ti = tr.el.querySelector('#gkTitle'); if (ti) ti.classList.toggle('in', t > C.rel + 0.1 && t < C.len - 0.4); }
  if (t >= C.len) finishTransform(); }
function cineCam(tr, pl) { const cam = game.camera, t = tr.t, C = tr.C; const live = cam.position.clone(); const [yaw, dist, hh, ly] = keyAt(C.cam, t); const a = tr.yaw + yaw * Math.PI / 180;
  const p = new T.Vector3(pl.pos.x + Math.sin(a) * dist, pl.pos.y + hh * tr.k, pl.pos.z + Math.cos(a) * dist); const gy = D.height(p.x, p.z) + 0.35; if (p.y < gy) p.y = gy;
  const look = new T.Vector3(pl.pos.x, pl.pos.y + ly * tr.k, pl.pos.z); const kin = ease(t / 0.6), kout = ease((C.len - t) / 0.6), k = Math.min(kin, kout);
  if (!tr.c0) { tr.c0 = live.clone(); const d = new T.Vector3(); cam.getWorldDirection(d); tr.l0 = live.clone().addScaledVector(d, 6); }
  const fromP = t < 1 ? tr.c0 : live, fromL = t < 1 ? tr.l0 : look; p.lerpVectors(fromP, p, k); const L2 = new T.Vector3().lerpVectors(fromL, look, k);
  const sh = (C.shake && t > C.shake[0] && t < C.shake[1] ? C.shake[2] * 0.06 : 0) + (t > C.rel && t < C.rel + 0.6 ? 0.18 * (1 - (t - C.rel) / 0.6) : 0); p.x += (Math.random() - 0.5) * sh; p.y += (Math.random() - 0.5) * sh; p.z += (Math.random() - 0.5) * sh;
  cam.position.copy(p); cam.lookAt(L2); const fv = C.fov ? keyAt(C.fov, t)[0] : 0; cam.fov = tr.fov0 + fv * k; cam.updateProjectionMatrix(); }
// v1.120.23d VFX hits timed to the audio track (thunder -> sky strike, rock crack -> debris, flame roar -> fire column, whoosh -> afterimages)
const BEAT = { 2: [[1.6, 'sky'], [3.5, 'sky'], [3.62, 'arcs']], 3: [[2.4, 'debris'], [4.1, 'debris'], [4.4, 'sky'], [5.8, 'debris'], [6.3, 'sky'], [7.05, 'debris'], [7.1, 'arcs']],
  4: [[2.4, 'fire'], [4.5, 'fire'], [4.85, 'fire']], 5: [[3.0, 'sky'], [4.45, 'sky'], [4.5, 'arcs']], 6: [[4.6, 'ghosts'], [4.95, 'ghosts'], [5.0, 'sky'], [5.3, 'ghosts'], [5.35, 'arcs']], 1: [[3.45, 'ring']] };
function beats(tr, pl, t) { if (!tr.cine || !BEAT[tr.to]) return; const to = tr.to, F = FORMS[to], at = pl.pos; const bc = F.bolt || 0xffffff;
  for (const [bt, kind] of BEAT[to]) { if (t < bt || tr['b' + bt]) continue; tr['b' + bt] = 1; if (t - bt > 1.1) continue;
    if (kind === 'sky') { const B = []; for (let i = 0; i < 2; i++) skyBolt(new T.Vector3(at.x + (Math.random() - 0.5) * 4, at.y, at.z + (Math.random() - 0.5) * 4), B); skyBolt(new T.Vector3(at.x, at.y + 1.2, at.z), B); tr.sky = B; tr.skyT = t + 0.22; V.flash(0xeef6ff, 0.45); game.shake(0.28); V.shock(at, bc, 0.3, 5, 0.45, 0.08, 0.12); }
    else if (kind === 'arcs') { const B = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + Math.random() * 0.5, r = 3 + Math.random() * 3; B.push({ pts: V.BL.jag(new T.Vector3(at.x, at.y + 1.1, at.z), new T.Vector3(at.x + Math.cos(a) * r, at.y + 0.1 + Math.random() * 2, at.z + Math.sin(a) * r), 10, 0.45), w: 0.035 }); } tr.sky = B; tr.skyT = t + 0.35; }
    else if (kind === 'debris') { V.rocks(at, 9, 2.6, 1.4, 2.6); V.cracks(at, 4, 2.4, 5); game.shake(0.32); V.PT.emit(new T.Vector3(at.x, at.y + 0.1, at.z), { n: 40, color: 0x8a7a66, color2: 0x4e4438, speed: 7, up: 1, life: 1.2, size: 0.32, sizeEnd: 0.5, drag: 0.8, spread: 1.4 }); V.PT.emit(new T.Vector3(at.x, at.y + 0.08, at.z), { n: 30, color: 0xb8a68a, color2: 0x7a6a58, speed: 6, flat: 1, life: 1.1, size: 0.7, sizeEnd: 1.5, drag: 1.5, spread: 0.8 }); }
    else if (kind === 'fire') { const big = bt > 4 ? 1.6 : 1; V.PT.emit(new T.Vector3(at.x, at.y + 0.2, at.z), { n: 46 * big, color: 0xfff0b0, color2: 0xff2a20, speed: 1.4, rise: 5.5 * big, life: 1.3, size: 0.42, sizeEnd: 0.08, spread: 1.1, spreadY: 0.6, drag: 0.2 }); V.PT.emit(new T.Vector3(at.x, at.y + 0.1, at.z), { n: 26 * big, color: 0xff8a30, color2: 0x501010, speed: 6 * big, flat: 1, life: 0.9, size: 0.35, sizeEnd: 0.9, drag: 1.4, spread: 0.6 });
      V.flash(0xff3a30, 0.32 * big); V.shock(at, 0xff4a30, 0.4, 6 * big, 0.6, 0.1, 0.2); if (big > 1) game.shake(0.3); }
    else if (kind === 'ghosts') { for (let i = 0; i < 3; i++) { const g = V.ghost(pl.model, 0xdfe8ff, 0.55 + i * 0.1); if (g) { const a = pl.yaw + (i - 1) * 1.1 + Math.PI / 2; g.position.x += Math.sin(a) * (0.7 + i * 0.35); g.position.z += Math.cos(a) * (0.7 + i * 0.35); } } V.flash(0xdfe8ff, 0.2); }
    else if (kind === 'ring') { V.shock(at, 0xffffff, 0.4, 12, 0.7, 1.1, 0.18); V.shock(at, F.aura, 0.3, 8, 0.5, 0.5, 0.3); } }
  if (tr.sky && t < tr.skyT) { V.BL.setColor(bc); V.BL.build((F.bolt ? bodyBolts(pl, to, 3, 1.2) : []).concat(tr.sky)); } else if (tr.sky) tr.sky = null; }
function finishTransform() { const tr = R.tr; if (!tr) return; R.tr = null; const pl = PL(), p = P_(); const to = tr.to;
  if (pl) { if (R.shownHair !== to) showHair(pl.model, to); if (to === 6) H.eyes(pl.model, FORMS[6].eyes); if (R.hairs && R.hairs[to] && R.hairs[to].mane[0]) R.hairs[to].mane[0].scale.setScalar(1); pl.setState('idle'); }
  if (R.hairs && R.hairs[to]) { R.hairs[to].mat.color.set(FORMS[to].hair); R.hairs[to].mat.emissive.set(FORMS[to].glow); }
  R.form = to; if (p) ensureGk(p).f = to; V.BL.clear(); V.vignette(0, 0); const cv = document.getElementById('game'); if (cv) cv.style.filter = '';
  if (tr.cine) { game.camera.fov = tr.fov0; game.camera.updateProjectionMatrix(); if (game.cam) game.cam.first = true; if (app.input) app.input.enabled = tr.inp && !app.menuOpen; app.cineActive = false; app.cine = { update() {}, end() {} }; document.body.classList.remove('cineOn'); if (app.touchUi && app.touchUi.show) app.touchUi.show(!!app.isTouch);
    if (tr.el) { tr.el.classList.remove('on'); tr.el.classList.add('out'); setTimeout(() => tr.el.remove(), 600); } }
  if (pl && pl.refreshStats) pl.refreshStats(false); if (to) toast(`⚡ ${FORMS[to].name}!`, 'good'); D.bus.emit('stats'); }

function endMove() { const M = R.mv; R.mv = null; if (!M) return; try { if (M.ball) game.scene.remove(M.ball); if (M.beam) game.scene.remove(M.beam.g); } catch (e) {} const pl = PL(); if (pl && !pl.dead) pl.setState('idle'); }
const oops = (where, e) => { window.__gkErr = where + ': ' + (e && e.message); if (!R.warned) { R.warned = 1; console.warn('goku', where, e); } };
// ---------------- the moveset (Shift+1-4): each kind has its own animation, VFX and hit logic ----------------
const glowMat = (c, o = 1) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false });
function orb(c, r) { const g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(r, 12, 10), glowMat(0xffffff))); g.add(new T.Mesh(new T.SphereGeometry(r * 1.9, 12, 10), glowMat(c, 0.45))); return g; }
const fwdOf = (pl) => new T.Vector3(Math.sin(pl.yaw), 0, Math.cos(pl.yaw));
function moveScale(pl) { return Math.sqrt(Math.max(0.5, (pl.d && pl.d.jutsuMul) || 1)); }
function hitFoe(e, dmg, pl, o = {}) { try { return D.applyHit(game, e, { dmg, from: pl, kind: 'jutsu', knock: o.knock ?? 6, launch: o.launch || 0, stun: o.stun || 0, crit: o.crit }); } catch (er) { return null; } }
function foes(pl, r) { return game.enemies.filter(e => !e.dead && Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z) < r).sort((a, b) => Math.hypot(a.pos.x - pl.pos.x, a.pos.z - pl.pos.z) - Math.hypot(b.pos.x - pl.pos.x, b.pos.z - pl.pos.z)); }
function castMove(i) { const pl = PL(), p = P_(); if (!pl || !p || pl.dead || R.tr || R.mv) return; const f = R.form, mv = MOVES[f][i]; if (!mv) return; const g = ensureGk(p); const key = f + ':' + i;
  if ((R.cd[key] || 0) > 0) return toast(`${mv.name} is cooling down`, 'warn');
  if (g.ki < mv.ki) { toast(`Not enough ki for ${mv.name} (${mv.ki}). Hold T to charge.`, 'warn'); try { D.sfx.error(); } catch (e) {} return; }
  g.ki -= mv.ki; R.cd[key] = mv.cd; const t0 = foes(pl, 18)[0]; if (t0) pl.faceTo(t0.pos.x, t0.pos.z, 1);
  const dur = { volley: 0.25 + (mv.n || 3) * 0.13, rush: 0.75, beam: 2.0, nova: 1.25, storm: 1.6, barrage: 0.35 + (mv.n || 8) * 0.075, fist: 1.0, pillar: 1.5, step: 0.55, sever: 0.6 + 6 * 0.2 }[mv.kind] || 1;
  R.mv = { mv, f, t: 0, dur, i, fired: 0, hit: new Set(), fwd: fwdOf(pl), tgt: t0 || null, list: mv.kind === 'sever' ? foes(pl, mv.r || 14).slice(0, 6) : null }; addMastery(p, f, 0.4);
  try { S.whoosh(0.1); } catch (e) {} }
function runMove(dt) { const M = R.mv, pl = PL(); if (!pl || pl.dead) { R.mv = null; return; } const m = pl.model, mv = M.mv, F = FORMS[M.f], c = F.aura, t = (M.t += dt), sc = moveScale(pl);
  pl.setState('cast'); pl.t = 0.2; pl.pendingJutsu = null; if (!pl.dashDir) pl.dashDir = new T.Vector3(); const hp = new T.Vector3(), hp2 = new T.Vector3(); const at = pl.pos; const fw = M.fwd; const dmg = mv.pw * sc;
  const pose = (name, w = 1) => applyPose(m, poseMix(name, name, 0), Math.min(1, w, t / 0.08, (M.dur - t) / 0.12 + 0.05));
  if (mv.kind === 'volley' || mv.kind === 'barrage') { const n = mv.n || 3, gap = mv.kind === 'barrage' ? 0.075 : 0.13; const k = Math.floor((t - 0.12) / gap); pose(k % 2 ? 'punchL' : 'punchR');
    if (t > 0.12 && M.fired < n && k >= M.fired) { M.fired++; handPos(m, k % 2 ? 0 : 1, hp); const tg = M.tgt && !M.tgt.dead ? M.tgt : foes(pl, 22)[0]; const dir = tg ? new T.Vector3(tg.pos.x - hp.x, tg.pos.y + 1 - hp.y, tg.pos.z - hp.z).normalize() : fw.clone();
      dir.x += (Math.random() - 0.5) * 0.08; dir.y += (Math.random() - 0.5) * 0.05; const r = mv.big ? 0.32 : 0.16; const mesh = orb(c, r);
      D.spawnProjectile(game, { pos: hp.clone(), vel: dir.multiplyScalar(mv.kind === 'barrage' ? 34 : 28), team: 'player', dmg: dmg, radius: r * 2.2, life: 1.1, mesh, from: pl, knock: 3,
        onEnd: (pr) => { V.sphereBurst(pr.pos, c, mv.big ? 1.6 : 0.8, 0.3); V.PT.emit(pr.pos, { n: 10, color: c, color2: 0xffffff, speed: 4, life: 0.35, size: 0.14 }); } });
      V.PT.emit(hp, { n: 5, color: 0xffffff, color2: c, speed: 3, life: 0.25, size: 0.14 }); if (mv.bolt) { V.BL.setColor(F.bolt || 0xbfe6ff); V.BL.build(bodyBolts(pl, M.f, 3)); }
      try { D.synth.tone('square', 520 + Math.random() * 80, 180, 0.12, 0.05); D.synth.noise(0.1, 3000, 900, 1, 0.08, 'bandpass'); } catch (e) {} } }
  else if (mv.kind === 'rush' || mv.kind === 'fist') { const run = mv.kind === 'fist' ? [0.15, 0.62] : [0.1, 0.42];
    if (t < run[0]) pose('ready'); else if (t < run[1]) { pose('dash'); const sp = mv.kind === 'fist' ? 30 : 26; if (!mv.blink || Math.random() < 0.5) { pl.dashT = 0.05; pl.dashDir.copy(fw); pl.dashSpeed = sp; }
      if (mv.blink && t - (M.bl || 0) > 0.09) { M.bl = t; V.ghost(m, c, 0.3); pl.pos.addScaledVector(fw, 1.2); }
      R.ghostT -= dt; if (R.ghostT <= 0) { R.ghostT = 0.04; V.ghost(m, c, 0.32); }
      if (mv.kind === 'fist') { const a = t * 30; V.PT.emit(new T.Vector3(at.x + Math.cos(a) * 0.7, at.y + 1.1 + Math.sin(a) * 0.7, at.z), { n: 4, color: c, color2: 0xffffff, speed: 0.4, life: 0.8, size: 0.28, drag: 0.5 }); }
      for (const e of foes(pl, 2.6)) if (!M.hit.has(e)) { M.hit.add(e); hitFoe(e, dmg, pl, { knock: 10, launch: 3 }); V.sphereBurst(new T.Vector3(e.pos.x, e.pos.y + 1, e.pos.z), c, 1.4, 0.3); if (mv.bolt) { const B = []; skyBolt(new T.Vector3(e.pos.x, e.pos.y, e.pos.z), B); V.BL.setColor(F.bolt); V.BL.build(B); try { S.zap(0.15); } catch (er) {} } } }
    else { pose(mv.kind === 'fist' ? 'punchR' : 'kick'); if (!M.fin) { M.fin = 1; handPos(m, 1, hp); V.shock(at, c, 0.4, mv.kind === 'fist' ? 7 : 4, 0.5, 1.0); V.sphereBurst(hp, 0xffffff, mv.kind === 'fist' ? 2.6 : 1.4, 0.35); game.shake(0.25);
        for (const e of foes(pl, mv.kind === 'fist' ? 4 : 3)) if (!M.hit.has(e)) { M.hit.add(e); hitFoe(e, dmg * (mv.kind === 'fist' ? 1 : 0.6), pl, { knock: 16, launch: 6 }); }
        if (mv.kind === 'fist') { for (let k = 0; k < 40; k++) { const a = k * 0.45, y = k * 0.18; V.PT.emit(new T.Vector3(hp.x + Math.cos(a) * 0.9, hp.y + y, hp.z + Math.sin(a) * 0.9), { n: 1, color: c, color2: 0xffffff, speed: 0.2, life: 1.2, size: 0.42, drag: 0.5 }); } try { S.boom(0.35); } catch (e) {} } } } }
  else if (mv.kind === 'beam') { const ch = 0.75, fire = 1.85; handPos(m, 0, hp); handPos(m, 1, hp2); hp.add(hp2).multiplyScalar(0.5);
    if (t < ch) { pose('beamCharge'); if (!M.ball) { M.ball = orb(c, 0.12); game.scene.add(M.ball); try { S.rise(0.75, 140, 700, 0.05); } catch (e) {} } M.ball.position.copy(hp); M.ball.scale.setScalar(0.5 + t * 2.4);
      if (Math.random() < 0.7) { const a = Math.random() * 6.28; V.PT.emit(new T.Vector3(hp.x + Math.cos(a) * 1.4, hp.y + (Math.random() - 0.5) * 1.4, hp.z + Math.sin(a) * 1.4), { n: 1, color: c, color2: 0xffffff, speed: 4, dir: new T.Vector3(-Math.cos(a), 0, -Math.sin(a)), life: 0.32, size: 0.12, drag: 0 }); } }
    else if (t < fire) { pose('beamFire'); if (M.ball) { game.scene.remove(M.ball); M.ball = null; }
      if (!M.beam) { const L = 24, wdt = (mv.w || 0.6); const g = new T.Group(); const core = new T.Mesh(new T.CylinderGeometry(wdt * 0.45, wdt * 0.45, 1, 14, 1, true), glowMat(0xffffff)); const out = new T.Mesh(new T.CylinderGeometry(wdt, wdt * 1.1, 1, 16, 1, true), glowMat(c, 0.55));
        const tip = new T.Mesh(new T.SphereGeometry(wdt * 1.5, 14, 10), glowMat(c, 0.6)); g.add(core, out, tip); for (const o of [core, out]) { o.rotation.x = Math.PI / 2; } game.scene.add(g); M.beam = { g, core, out, tip, L }; try { S.boom(0.3); S.rise(1.0, 600, 200, 0.06); S.n(1.1, 900, 400, 0.8, 0.18, 'bandpass'); } catch (e) {} game.shake(0.3); }
      const B = M.beam, k = Math.min(1, (t - ch) / 0.18), len = B.L * k; B.g.position.copy(hp); B.g.lookAt(hp.clone().add(fw)); for (const o of [B.core, B.out]) { o.scale.set(1 + Math.sin(t * 50) * 0.08, len, 1); o.position.z = len / 2; } B.tip.position.z = len; B.tip.scale.setScalar(1 + Math.sin(t * 40) * 0.12);
      B.out.material.opacity = 0.55 * Math.min(1, (fire - t) / 0.25 + 0.2); B.core.material.opacity = Math.min(1, (fire - t) / 0.25 + 0.2);
      if (Math.random() < 0.8) V.PT.emit(hp.clone().addScaledVector(fw, Math.random() * len), { n: 2, color: c, color2: 0xffffff, speed: 2, life: 0.4, size: 0.2 });
      M.tick = (M.tick || 0) - dt; if (M.tick <= 0) { M.tick = 0.16; for (const e of game.enemies) { if (e.dead) continue; const dx = e.pos.x - hp.x, dz = e.pos.z - hp.z, along = dx * fw.x + dz * fw.z, side = Math.abs(dx * fw.z - dz * fw.x); if (along > 0 && along < len && side < (mv.w || 0.6) + 0.9) hitFoe(e, dmg / 7, pl, { knock: 3 }); } }
      if (mv.bolt && Math.random() < 0.5) { const B2 = []; for (let q = 0; q < 2; q++) { const s0 = hp.clone().addScaledVector(fw, Math.random() * len); B2.push({ pts: V.BL.jag(s0, s0.clone().add(new T.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2)), 5, 0.3), w: 0.03 }); } V.BL.setColor(F.bolt || 0xbfe6ff); V.BL.build(B2); } }
    else { pose('ready', 0.6); if (M.beam) { const end = hp.clone().addScaledVector(fw, M.beam.L); V.sphereBurst(end, c, 3, 0.5); game.scene.remove(M.beam.g); M.beam.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); M.beam = null; } } }
  else if (mv.kind === 'nova' || mv.kind === 'storm') { const up = 0.55; if (t < up) { pose('slamUp'); handPos(m, 1, hp); V.PT.emit(new T.Vector3(at.x, at.y + 3.2, at.z), { n: 4, color: c, color2: 0xffffff, speed: 2.5, life: 0.4, size: 0.3 }); if (!M.ch) { M.ch = 1; try { S.rise(0.55, 80, 400, 0.06); } catch (e) {} } }
    else { pose('slamDown'); if (!M.fin) { M.fin = 1; const r = mv.r || 7; V.flash(c, 0.55); V.sphereBurst(new T.Vector3(at.x, at.y + 0.6, at.z), c, r * 0.7, 0.65); V.shock(at, c, 0.5, r * 1.4, 0.8); V.shock(at, 0xffffff, 0.4, r, 0.55, 0.3, 0.2); if (mv.crack) V.cracks(at, 12, r * 0.6);
        V.PT.emit(at, { n: 70, color: 0xc8b496, color2: c, speed: r * 1.4, flat: 1, life: 1, size: 0.55, sizeEnd: 1.3, drag: 1.4 }); game.shake(0.6); try { S.boom(0.6); } catch (e) {}
        for (const e of foes(pl, r)) hitFoe(e, dmg, pl, { knock: 18, launch: 7, stun: 0.5 }); if (mv.orbit) V.PT.emit(new T.Vector3(at.x + 2, at.y + 1, at.z), { n: 40, color: c, color2: 0xffffff, speed: 0.1, life: 1.6, size: 0.2, orbit: at.clone(), ow: 5, spread: 2.5, drag: 0 }); }
      if (mv.kind === 'storm' && t > up + 0.1 && t < M.dur - 0.1) { M.st = (M.st || 0) - dt; if (M.st <= 0) { M.st = 0.16; const L = foes(pl, mv.r || 9); const e = L[Math.floor(Math.random() * L.length)]; const B = []; const tgt = e ? new T.Vector3(e.pos.x, e.pos.y, e.pos.z) : new T.Vector3(at.x + (Math.random() - 0.5) * 12, at.y, at.z + (Math.random() - 0.5) * 12); skyBolt(tgt, B); skyBolt(tgt, B); V.BL.setColor(F.bolt || 0xbfe6ff); V.BL.build(B); V.shock(tgt, F.bolt || 0xbfe6ff, 0.2, 2.5, 0.35); if (e) hitFoe(e, dmg * 0.25, pl, { knock: 4, stun: 0.3 }); try { S.zap(0.2); } catch (er) {} } } } }
  else if (mv.kind === 'pillar') { const tg = M.tgt && !M.tgt.dead ? M.tgt.pos : at.clone().addScaledVector(fw, 6); if (!M.p) M.p = new T.Vector3(tg.x, tg.y, tg.z); pose(t < 0.4 ? 'meditate' : 'release');
    if (t > 0.4 && !M.pil) { const pil = new T.Mesh(new T.CylinderGeometry(1.6, 2.0, 14, 24, 1, true), glowMat(0xff3a40, 0.7)); pil.material.side = T.DoubleSide; pil.position.set(M.p.x, M.p.y + 7, M.p.z); M.pil = game.fx.addMesh(pil, 1.1, (o, tt) => { o.material.opacity = 0.7 * (1 - tt / 1.1); o.rotation.y = tt * 4; o.scale.set(1 + tt, 1, 1 + tt); }); V.shock(M.p, 0xff5040, 0.4, 6, 0.8); V.flash(0xff3040, 0.4); try { S.boom(0.45); S.choir([294, 440], 1, 0.04); } catch (e) {} }
    if (t > 0.4) { V.PT.emit(new T.Vector3(M.p.x, M.p.y + 0.3, M.p.z), { n: 5, color: 0xff4030, color2: 0xffc060, speed: 1, rise: 9, life: 0.9, size: 0.4, spread: 2.6, drag: 0.2 }); M.tick = (M.tick || 0) - dt; if (M.tick <= 0) { M.tick = 0.2; for (const e of game.enemies) if (!e.dead && Math.hypot(e.pos.x - M.p.x, e.pos.z - M.p.z) < (mv.r || 7) * 0.5 + 1) hitFoe(e, dmg / 5, pl, { knock: 2, launch: 3 }); } } }
  else if (mv.kind === 'step' || mv.kind === 'sever') { const list = M.list || [M.tgt && !M.tgt.dead ? M.tgt : foes(pl, 14)[0]].filter(Boolean); const per = mv.kind === 'sever' ? 0.2 : 0.4; const k = Math.floor((t - 0.1) / per);
    if (t > 0.1 && k < list.length && k >= (M.fired || 0)) { M.fired = k + 1; const e = list[k]; if (e && !e.dead) { V.ghost(m, 0xdfe8ff, 0.45); const back = new T.Vector3(Math.sin(e.yaw || 0), 0, Math.cos(e.yaw || 0)); pl.pos.set(e.pos.x - back.x * 1.3, Math.max(e.pos.y, D.height(e.pos.x - back.x * 1.3, e.pos.z - back.z * 1.3)), e.pos.z - back.z * 1.3); pl.faceTo(e.pos.x, e.pos.z, 1); M.fwd = fwdOf(pl);
        hitFoe(e, dmg / (mv.kind === 'sever' ? 2 : 1), pl, { knock: 9, launch: 2, crit: true }); V.sphereBurst(new T.Vector3(e.pos.x, e.pos.y + 1.1, e.pos.z), 0xffffff, 1.6, 0.3); const sl = new T.Mesh(new T.PlaneGeometry(3.2, 0.06), glowMat(0xffffff)); sl.position.set(e.pos.x, e.pos.y + 1.2, e.pos.z); sl.rotation.set(0, Math.random() * 3, Math.random() * 1.2 - 0.6); game.fx.addMesh(sl, 0.28, (o, tt) => { o.material.opacity = 1 - tt / 0.28; o.scale.x = 1 + tt * 3; });
        try { D.synth.noise(0.12, 9000, 3000, 2, 0.12, 'bandpass'); D.synth.tone('sine', 1800, 600, 0.12, 0.04); } catch (er) {} } }
    pose(k % 2 ? 'punchL' : 'punchR'); if (mv.kind === 'sever' && t > M.dur - 0.25 && !M.fin) { M.fin = 1; V.sphereBurst(new T.Vector3(at.x, at.y + 1, at.z), 0xffffff, 8, 0.7); V.shock(at, 0xdfe8ff, 0.4, 16, 1.0); V.flash(0xffffff, 0.6); game.shake(0.5); try { S.boom(0.5); } catch (e) {} for (const e of foes(pl, mv.r || 14)) hitFoe(e, dmg * 0.4, pl, { knock: 20, launch: 6 }); } }
  if (t >= M.dur) endMove(); }

// ---------------- apples (every pickup is judged by the server; the client never knows which one is divine) ----------------
function buildApples() { const p = P_(); if (!p || R.apples) return; const avoid = Object.values(D.LOC).filter(a => Array.isArray(a) && a.length === 2).map(a => [a[0], a[1], 26]);
  let spots = []; try { spots = appleSpots((x, z) => D.height(x, z), D.WORLD || 200, avoid); } catch (e) { spots = []; }
  const body = new T.SphereGeometry(0.2, 14, 10), stem = new T.CylinderGeometry(0.018, 0.022, 0.12, 6), leaf = new T.PlaneGeometry(0.16, 0.08);
  const mR = D.toon(0xc8102e, { unique: true, emissive: 0x2a0000 }), mS = D.toon(0x5a3a1e), mL = D.toon(0x3aa040, { side: T.DoubleSide });
  R.apples = spots.map((s, i) => { const g = new T.Group(); const b = new T.Mesh(body, mR); b.scale.set(1, 0.92, 1); b.castShadow = true; const st = new T.Mesh(stem, mS); st.position.y = 0.22; const lf = new T.Mesh(leaf, mL); lf.position.set(0.07, 0.25, 0); lf.rotation.set(0.3, 0, -0.5); g.add(b, st, lf);
    g.position.set(s[0], s[1] + 0.32, s[2]); g.visible = false; game.scene.add(g); return { i, g, x: s[0], y: s[1], z: s[2] }; }); }
// v1.120.23c: the spots are picked on the first frame, often before the open world's terrain (and its buildings) are in, so an apple could sit in the
// air, under the ground or inside a building where nobody can reach it. Near apples now re-sit on the real ground and out of colliders every second.
function seatApple(a) { const v = new T.Vector3(a.x, a.y, a.z); try { if (D.rc) D.rc(v, 0.7); } catch (e) {} a.x = v.x; a.z = v.z; let y = a.y; try { y = D.groundAt ? D.groundAt(a.x, a.z) : D.height(a.x, a.z); } catch (e) {} if (Number.isFinite(y)) a.y = y; a.g.position.x = a.x; a.g.position.z = a.z; }
function tickApples(dt) { const pl = PL(), p = P_(); if (!pl || !p || !R.apples) return; const g = ensureGk(p); const t = now(); R.seatT = (R.seatT || 0) - dt; const reseat = R.seatT <= 0; if (reseat) R.seatT = 1;
  for (const a of R.apples) { if (g.ap.includes(a.i)) { if (a.g.visible) a.g.visible = false; continue; } const d = Math.hypot(a.x - pl.pos.x, a.z - pl.pos.z); a.g.visible = d < 75;
    if (!a.g.visible) continue; if (reseat || !a.seated) { a.seated = 1; seatApple(a); } a.g.position.y = a.y + 0.36 + Math.sin(t * 2 + a.i) * 0.06; a.g.rotation.y = t * 0.8 + a.i; if (Math.random() < dt * 0.6) V.PT.emit(a.g.position, { n: 1, color: 0xfff0b0, speed: 0.3, rise: 0.4, life: 0.8, size: 0.12 });
    if (d < 1.8 && Math.abs(a.y - pl.pos.y) < 3 && !pl.dead) pickApple(a); } }
function pickApple(a) { const p = P_(); const g = ensureGk(p); if (g.ap.includes(a.i)) return; g.ap.push(a.i); a.g.visible = false; (g.q = g.q || []).push(a.i);
  V.PT.emit(a.g.position, { n: 26, color: 0xff5a5a, color2: 0xfff0b0, speed: 3, life: 0.6, size: 0.18 }); try { S.bells([880, 1175], 0.05); } catch (e) {}
  p.ryo = (p.ryo || 0) + 80; D.bus.emit('ryo'); if (owns(p)) addMastery(p, R.form, 3); toast(`🍎 Hidden apple found (${g.ap.length}/${GK_N}) · +80 ryo`, 'good'); flushApples(); try { app.autosave && app.autosave(); } catch (e) {} }
async function flushApples() { const p = P_(); if (!p || R.q) return; const g = ensureGk(p); if (!g.q || !g.q.length) return; R.q = 1;
  try { while (g.q.length) { const i = g.q[0]; const j = await api({ op: 'apple', i, name: p.name || '' }); if (j.status === 429 && j.error === 'slow') { await new Promise(r => setTimeout(r, (j.wait || 2) * 1000 + 200)); continue; } if (!j.ok && j.status >= 500) break; g.q.shift(); if (j.win && j.tok) discover(j.tok); } }
  catch (e) {} R.q = 0; }
// ---------------- the discovery ----------------
function discover(tok, opts = {}) { const p = P_(); if (!p) return; const g = ensureGk(p); g.tok = tok; g.at = g.at || Date.now(); if (p.clan !== 'goku') { g.prev = p.clan; let okc = false; try { okc = D.S.changeClan(p, 'goku'); } catch (e) { oops('clan', e); } if (!okc || p.clan !== 'goku') { p.clan = 'goku'; if (Array.isArray(p.jutsuSlots) && !p.jutsuSlots.includes('gk_ki')) p.jutsuSlots[3] = 'gk_ki'; D.bus.emit('stats'); } }
  g.un = g.un && g.un.length ? g.un : [0]; R.form = 0; try { app.saveNow && app.saveNow(false); } catch (e) {} const pl = PL(); if (pl) { pl.refreshStats(false); showHair(pl.model, 0); }
  try { localStorage.setItem('sl_gk_seen_self', String(Date.now())); } catch (e) {} announce(`${p.name || 'YOU'} HAS DISCOVERED THE SECRET MYTHIC GOKU CLAN!`, true); }
function announce(text, self) { const el = D.h('div', { id: 'gkAnn', class: 'gkAnn' + (self ? ' self' : '') }); const cv = D.h('canvas', { class: 'gkAnnFx' }); const tx = D.h('div', { class: 'gkAnnTx' }, text); const sub = D.h('div', { class: 'gkAnnSub' }, self ? 'Secret Mythic · 1 in 10,000,000 · Open the 🐉 Goku panel' : 'SECRET MYTHIC · 1 IN 10,000,000');
  el.append(cv, tx, sub); document.body.append(el); requestAnimationFrame(() => el.classList.add('on'));
  try { S.boom(0.55); S.choir([392, 494, 587, 784], 2.6, 0.045, 0.1); S.bells([1568, 1976, 2349, 3136], 0.05, 0.4); S.crackle(30, 0.1, 0.1, 2.2); } catch (e) {}
  const W = cv.width = innerWidth, Hh = cv.height = innerHeight, c = cv.getContext('2d'); const ps = []; for (let i = 0; i < 260; i++) ps.push({ x: W / 2 + (Math.random() - 0.5) * 120, y: Hh * 0.45, vx: (Math.random() - 0.5) * 14, vy: (Math.random() - 1) * 10, s: 1 + Math.random() * 3.5, l: 1 + Math.random() * 2.5 });
  let t0 = performance.now(), bolts = []; const step = (ts) => { const t = (ts - t0) / 1000; c.clearRect(0, 0, W, Hh); c.globalCompositeOperation = 'lighter';
    for (const q of ps) { if (q.l <= 0) continue; q.l -= 1 / 60; q.x += q.vx; q.y += q.vy; q.vy += 0.12; q.vx *= 0.985; c.fillStyle = `rgba(255,${190 + Math.random() * 60 | 0},60,${Math.min(1, q.l)})`; c.beginPath(); c.arc(q.x, q.y, q.s, 0, 6.283); c.fill(); }
    if (Math.random() < 0.35 && t < 3.2) { const x0 = Math.random() * W; const pts = [[x0, 0]]; let x = x0, y = 0; while (y < Hh * 0.7) { x += (Math.random() - 0.5) * 80; y += 30 + Math.random() * 40; pts.push([x, y]); } bolts.push({ pts, l: 0.18 }); }
    for (const b of bolts) { if (b.l <= 0) continue; b.l -= 1 / 60; c.strokeStyle = `rgba(255,240,170,${b.l * 5})`; c.lineWidth = 3; c.shadowColor = '#ffd84a'; c.shadowBlur = 18; c.beginPath(); b.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.shadowBlur = 0; }
    if (t < 5.6) requestAnimationFrame(step); }; requestAnimationFrame(step);
  setTimeout(() => { el.classList.remove('on'); el.classList.add('out'); setTimeout(() => el.remove(), 900); }, self ? 6200 : 5200); }
function onAnn(a) { if (!a || !a.id) return; let seen = ''; try { seen = localStorage.getItem('sl_gk_ann') || ''; } catch (e) {} if (seen === a.id) return; try { localStorage.setItem('sl_gk_ann', a.id); } catch (e) {}
  if (Math.abs(Date.now() - (a.t || 0)) > 15 * 60000) return; const mine = P_() && ensureGk(P_()).tok && Date.now() - (ensureGk(P_()).at || 0) < 120000; if (mine) return; announce(`${String(a.name || 'A SHINOBI').toUpperCase()} HAS DISCOVERED THE SECRET MYTHIC GOKU CLAN!`, false); }
async function verify() { const p = P_(); if (!p || !owns(p) || R.chk) return; R.chk = 1; if (isOwner() || p.godmode) return; const g = ensureGk(p);
  try { const j = await api({ op: 'check', tok: g.tok || '' }); if (j.ok && j.own === false) { const back = g.prev && g.prev !== 'goku' ? g.prev : 'uchiha'; D.S.changeClan(p, back); R.form = 0; const pl = PL(); if (pl) showHair(pl.model, 0); toast('The Goku Clan could not be verified on the server for this device, so it was removed.', 'warn'); try { app.saveNow(false); } catch (e) {} } } catch (e) {} }

// ---------------- UI: HUD strip, the Goku panel (silhouettes for locked forms), owner tools ----------------
const CSS = `.gkHud{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(118px + var(--safe-b,0px));z-index:12;display:flex;gap:8px;align-items:center;padding:6px 10px;border-radius:12px;background:var(--panel,rgba(17,16,20,.95));border:1px solid var(--line,rgba(232,194,106,.14));font:600 12px/1.2 inherit;color:var(--ink,#f2efe8);pointer-events:auto}
.gkHud .gkF{min-width:96px;text-align:center;letter-spacing:.04em;text-transform:uppercase;font-size:11px}.gkHud .gkKi{width:120px;height:8px;border-radius:5px;background:rgba(255,255,255,.08);overflow:hidden}.gkHud .gkKi i{display:block;height:100%;background:linear-gradient(90deg,#ffb81c,#fff2b0);transition:width .15s}
.gkHud .gkMv{display:flex;gap:4px}.gkHud .gkMv b{position:relative;width:30px;height:30px;border-radius:8px;display:grid;place-items:center;background:rgba(255,255,255,.06);border:1px solid var(--line);font-size:10px;overflow:hidden;cursor:pointer}.gkHud .gkMv b s{position:absolute;inset:auto 0 0 0;background:rgba(0,0,0,.6);text-decoration:none}
.gkHud .gkMv b u{position:absolute;top:1px;left:3px;font-size:8px;opacity:.6;text-decoration:none}.gkHud .gkBtn{cursor:pointer;border:1px solid var(--gold,#e3bf6a);border-radius:9px;background:rgba(227,191,106,.12);color:var(--gold,#e3bf6a);padding:5px 8px;font-weight:700}
#gkPanel .card{width:min(1040px,100%);background:var(--panel2,rgba(28,26,32,.96))}body:has(.modal.show) .gkHud{display:none!important}.gkTop{display:grid;grid-template-columns:200px 1fr;gap:16px;align-items:center;margin-bottom:12px}.gkBig{height:200px;border-radius:14px;background:radial-gradient(circle at 50% 60%,var(--fc,#ffb81c)33,transparent 70%),#0c0b10;border:1px solid var(--line);display:grid;place-items:center}
.gkForms{display:grid;grid-template-columns:repeat(7,1fr);gap:8px}.gkCard{border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.03);padding:8px;text-align:center;font-size:11px;position:relative}.gkCard.on{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold) inset,0 0 18px rgba(227,191,106,.25)}
.gkCard svg{width:100%;height:88px}.gkCard h4{margin:4px 0 2px;font-size:12px}.gkCard .m{height:5px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden;margin:4px 0}.gkCard .m i{display:block;height:100%;background:var(--gold)}.gkCard.lock{opacity:.85}.gkCard.lock h4{color:var(--mut)}
.gkReq{margin:10px 0 0;padding:10px;border-radius:12px;background:rgba(255,255,255,.03);border:1px solid var(--line);font-size:12px}.gkReq li{list-style:none;margin:3px 0}.gkReq li.ok{color:#9fe0a0}.gkMoves{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}.gkMoves div{padding:6px;border-radius:9px;background:rgba(255,255,255,.04);font-size:11px}
.gkRow{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.gkOwner{margin-top:12px;padding:10px;border-radius:12px;border:1px dashed var(--crim,#c8202f)}
.gkTitle{position:absolute;left:0;right:0;bottom:calc(11vh + 28px);text-align:center;font:900 clamp(26px,4.4vw,56px)/1 inherit;letter-spacing:.08em;color:#fff;text-shadow:0 0 18px var(--gold),0 0 40px #ffb81c;opacity:0;transform:scale(1.2);transition:all .5s}.gkTitle.in{opacity:1;transform:none}
.gkAnn{position:fixed;inset:0;z-index:120;pointer-events:none;display:grid;place-items:center;align-content:center;background:radial-gradient(circle at 50% 45%,rgba(255,216,74,.55),rgba(255,140,0,.18) 40%,transparent 75%);opacity:0;transition:opacity .4s}.gkAnn.on{opacity:1}.gkAnn.out{opacity:0;transition:opacity .9s}
.gkAnnFx{position:absolute;inset:0;width:100%;height:100%}.gkAnnTx{position:relative;max-width:92vw;text-align:center;font:900 clamp(22px,4vw,54px)/1.1 inherit;letter-spacing:.05em;color:#fff6d0;text-shadow:0 0 12px #ffd84a,0 0 34px #ff9a00,0 2px 0 #7a4a00;animation:gkPop .9s cubic-bezier(.2,1.4,.3,1)}.gkAnnSub{position:relative;margin-top:12px;font:800 14px/1 inherit;letter-spacing:.3em;color:#ffe9a0}
@keyframes gkPop{0%{transform:scale(2.4);opacity:0;filter:blur(8px)}100%{transform:none;opacity:1;filter:none}}`;
const HAIRP = { base: 'M30 52 L28 34 L36 40 L38 24 L46 36 L52 20 L56 36 L64 26 L64 40 L72 34 L70 52 Z', ss: 'M28 54 L18 30 L32 40 L30 12 L42 34 L50 4 L58 34 L70 12 L68 40 L82 30 L72 54 Z', ss3: 'M28 54 L20 30 L32 38 L34 14 L44 32 L50 10 L56 32 L66 14 L68 38 L80 30 L72 54 L84 96 L78 112 L66 92 L60 116 L50 96 L40 116 L34 92 L22 112 L16 96 Z', god: 'M30 54 L24 36 L34 42 L36 26 L44 36 L50 22 L56 36 L64 26 L66 42 L76 36 L70 54 Z' };
function sil(f, known) { const F = FORMS[f]; const hp = f === 0 ? HAIRP.base : f === 3 ? HAIRP.ss3 : f === 4 ? HAIRP.god : HAIRP.ss; const hc = known ? '#' + V.col(F.hair).getHexString() : '#0a0a0c', sk = known ? '#e8c3a0' : '#0a0a0c', ac = known ? '#' + V.col(F.aura).getHexString() : '#222';
  return `<svg viewBox="0 0 100 120" aria-hidden="true">${known && f ? `<ellipse cx="50" cy="70" rx="44" ry="50" fill="${ac}" opacity=".22"/>` : ''}<path d="M20 120 Q22 88 50 86 Q78 88 80 120 Z" fill="${known ? '#2b2b33' : '#0a0a0c'}"/><rect x="43" y="74" width="14" height="14" fill="${sk}"/><circle cx="50" cy="58" r="20" fill="${sk}"/><path d="${hp}" fill="${hc}"/>${known ? (f === 6 ? '<circle cx="43" cy="60" r="2.2" fill="#eef4ff"/><circle cx="57" cy="60" r="2.2" fill="#eef4ff"/>' : '<circle cx="43" cy="60" r="2" fill="#222"/><circle cx="57" cy="60" r="2" fill="#222"/>') : '<text x="50" y="66" font-size="22" text-anchor="middle" fill="#3a3a44" font-weight="900">?</text>'}</svg>`; }
function hud() { const p = P_(); const show = owns(p) && app.playing && !app.cineActive; if (!R.hud) { const el = D.h('div', { class: 'gkHud', id: 'gkHud' }); el.innerHTML = '<span class="gkF"></span><span class="gkKi"><i></i></span><span class="gkMv"></span><button class="gkBtn" id="gkOpen" title="Goku Clan panel">🐉</button>'; document.body.append(el); el.querySelector('#gkOpen').onclick = (e) => { e.stopPropagation(); openPanel(); };
    const mv = el.querySelector('.gkMv'); for (let i = 0; i < 4; i++) { const b = D.h('b', { 'data-gkmv': String(i), onclick: (e) => { e.stopPropagation(); castMove(i); } }); mv.append(b); } R.hud = el; }
  const el = R.hud; el.style.display = show ? 'flex' : 'none'; if (!show) return; const g = ensureGk(p), F = FORMS[R.form]; const f = el.querySelector('.gkF'); f.textContent = (R.charge > 0 ? '⚡ ' : '') + F.name; f.style.color = '#' + V.col(R.form ? F.hair : 0xe3bf6a).getHexString();
  el.querySelector('.gkKi i').style.width = Math.round(g.ki) + '%'; el.querySelectorAll('[data-gkmv]').forEach((b, i) => { const mv = MOVES[R.form][i]; const cd = R.cd[R.form + ':' + i] || 0; const k = cd > 0 ? cd / mv.cd : 0; const lbl = mv.name.split(' ').map(w => w[0]).join('').slice(0, 3);
    if (b.dataset.l !== lbl + k.toFixed(2)) { b.dataset.l = lbl + k.toFixed(2); b.innerHTML = `<u>⇧${i + 1}</u>${lbl}<s style="height:${Math.round(k * 100)}%"></s>`; b.title = `${mv.name} (Shift+${i + 1}) · ${mv.ki} ki`; } }); }
function openPanel() { const p = P_(); if (!p) return; try { if (GA) GA.preload(); } catch (e) {} const g = ensureGk(p); const mine = owns(p); const body = D.h('div', { class: 'gkWrap' }); const F = FORMS[R.form];
  const nextLocked = [1, 2, 3, 4, 5, 6].find(f => !unlocked(p, f));
  const big = D.h('div', { class: 'gkBig', style: { '--fc': '#' + V.col(F.aura).getHexString() } }); big.innerHTML = sil(R.form, true);
  const info = D.h('div', {}, D.h('div', { class: 'muted' }, 'SECRET MYTHIC · World Exploration · Not rollable · Not tradable'), D.h('h3', { style: { margin: '6px 0' } }, mine ? `Current form: ${F.name}` : 'The Goku Clan is not yours (yet).'),
    D.h('div', {}, mine ? `Energy (ki): ${Math.round(g.ki)} / 100 — hold T to charge, tap T to transform, Shift+1–4 for this form's moves.` : `Somewhere in the world hide ${GK_N} apples. Apples found on this save: ${g.ap.length}.`),
    D.h('div', { class: 'gkKi', style: { width: '100%', height: '10px', margin: '8px 0', borderRadius: '6px', background: 'rgba(255,255,255,.08)', overflow: 'hidden' } }, D.h('i', { style: { display: 'block', height: '100%', width: Math.round(g.ki) + '%', background: 'linear-gradient(90deg,#ffb81c,#fff2b0)' } })),
    mine ? D.h('div', { class: 'gkRow' }, ...[0, 1, 2, 3, 4, 5, 6].filter(f => unlocked(p, f)).map(f => D.h('button', { class: 'btn small' + (f === R.form ? ' primary' : ''), 'data-gkto': String(f), onclick: () => { m.close(); setTimeout(() => startTransform(f), 120); } }, f ? FORMS[f].short : 'Base'))) : D.h('span'));
  body.append(D.h('div', { class: 'gkTop' }, big, info));
  const cards = D.h('div', { class: 'gkForms' }); for (let f = 0; f < 7; f++) { const un = mine && unlocked(p, f); const known = un || f === nextLocked; const c = D.h('div', { class: 'gkCard' + (un ? '' : ' lock') + (mine && f === R.form ? ' on' : ''), 'data-gkform': String(f) }); c.innerHTML = sil(f, un) + `<h4>${known && mine ? FORMS[f].name : '???'}</h4>` + (un ? `<div class="m"><i style="width:${Math.round(g.m[f])}%"></i></div><small>Mastery ${Math.round(g.m[f])}%</small>` : `<small>${known && mine ? 'Locked · next' : 'Silhouette · undiscovered'}</small>`); cards.append(c); }
  body.append(cards);
  if (mine && nextLocked) { const L = reqs(p, nextLocked); body.append(D.h('div', { class: 'gkReq' }, D.h('b', {}, `Unlock ${FORMS[nextLocked].name}`), D.h('ul', { style: { padding: 0, margin: '6px 0 0' } }, ...L.map(r => D.h('li', { class: r.done ? 'ok' : '' }, `${r.done ? '✅' : '⬜'} ${r.label}: ${Math.min(r.have, r.need)} / ${r.need}`))))); }
  if (mine) { const mf = R.form; body.append(D.h('div', { class: 'gkReq' }, D.h('b', {}, `${FORMS[mf].name} · abilities`), D.h('div', { class: 'gkMoves' }, ...MOVES[mf].map((mv, i) => D.h('div', {}, D.h('b', {}, `⇧${i + 1} ${mv.name}${mv.ult ? ' · ULTIMATE' : ''}`), D.h('div', { class: 'muted' }, `${mv.ki} ki · ${mv.cd}s · power ${mv.pw}`)))),
      D.h('div', { class: 'muted', style: { marginTop: '6px' } }, `Light / heavy attacks in this form: ×${FORMS[mf].mul} damage (PvP ×${FORMS[mf].pvp}), −${Math.round(FORMS[mf].def * 100)}% damage taken, ${FORMS[mf].spd > 1 ? '+' + Math.round((FORMS[mf].spd - 1) * 100) + '% speed' : 'normal speed'}${mf ? ', heavy attacks release a ki shockwave' : ''}${mf === 6 ? ', 30% auto-dodge (Instinct)' : ''}.`)));
    const ci = D.h('label', { class: 'gkRow' }, D.h('input', { type: 'checkbox', id: 'gkCineT', checked: app.settings.gkCine !== false, onchange: (e) => { app.settings.gkCine = !!e.target.checked; try { localStorage.setItem('shinobi_legacy_settings_v1', JSON.stringify(app.settings)); } catch (er) {} } }), ' Cinematic transformations (camera + full sequence)'); body.append(ci); }
  if (isOwner()) { const out = D.h('div', { class: 'muted', id: 'gkOwnOut' }, ' '); const say = (t) => { out.textContent = t; };
    // v1.120.23c: the code is read when the button is pressed (a remembered device can be unlocked with no code stored in this tab), and typed here if missing
    const cin = D.h('input', { type: 'password', id: 'gkCode', placeholder: 'Owner code (only if asked)', autocomplete: 'off', style: { maxWidth: '190px' }, onkeydown: (e) => e.stopPropagation() });
    const getCode = () => { const c = (cin.value || '').trim() || ownerCode(); if (cin.value.trim()) { try { sessionStorage.setItem('shinobi_owner_code_session', cin.value.trim().toUpperCase()); } catch (e) {} } return c; };
    const need = (j) => { if (j.status === 403 || j.status === 400) { cin.focus(); return 'the server did not accept the owner code. Type it in the box and press again.'; } return j.status === 429 ? 'too many tries, wait 30 s.' : (j.error || 'server ' + j.status); };
    body.append(D.h('div', { class: 'gkOwner' }, D.h('b', {}, '👑 Owner test tools (server-checked with the owner code)'), D.h('div', { class: 'gkRow' },
      D.h('button', { class: 'btn small primary', id: 'gkGrant', onclick: async () => { const code = getCode(); if (!code) { cin.focus(); return say('Type the owner code in the box first.'); } say('Asking the server…'); let j = {}; try { j = await api({ op: 'grant', code }); } catch (e) { return say('Grant failed: no answer from the server (' + (e && e.message) + ')'); } if (j.ok && j.tok) { m.close(); discover(j.tok); } else say('Grant failed: ' + need(j)); } }, 'Grant Goku Clan (server)'),
      D.h('button', { class: 'btn small', id: 'gkForce', onclick: async () => { const code = getCode(); if (!code) { cin.focus(); return say('Type the owner code in the box first.'); } let j = {}; try { j = await api({ op: 'force', code }); } catch (e) {} say(j.ok ? 'Armed: the next apple this device picks up WINS (test only, real odds unchanged).' : 'Failed: ' + need(j)); } }, 'Arm next apple = WIN'),
      D.h('button', { class: 'btn small', id: 'gkNearest', onclick: () => { const pl = PL(); const a = (R.apples || []).filter(a => !g.ap.includes(a.i)).sort((x, y) => Math.hypot(x.x - pl.pos.x, x.z - pl.pos.z) - Math.hypot(y.x - pl.pos.x, y.z - pl.pos.z))[0]; if (a) { seatApple(a); pl.pos.set(a.x + 0.9, a.y + 0.3, a.z); if (pl.vel) pl.vel.set(0, 0, 0); m.close(); } else say('No apples left to find on this save'); } }, 'Go to nearest apple'),
      D.h('button', { class: 'btn small', id: 'gkAllForms', onclick: () => { g.un = [0, 1, 2, 3, 4, 5, 6]; g.ki = 100; say('All 7 forms unlocked on this save'); } }, 'Unlock all forms'),
      D.h('button', { class: 'btn small', onclick: () => { g.ki = 100; for (let f = 0; f < 7; f++) g.m[f] = 100; say('Ki + mastery maxed'); } }, 'Max ki + mastery'),
      D.h('button', { class: 'btn small', onclick: () => { g.ap = []; g.q = []; say('Apples reset on this save (the server still remembers this device\u2019s pickups)'); } }, 'Reset my apples')), D.h('div', { class: 'gkRow' }, cin), out)); }
  const m = D.modal('gkPanel', '🐉 Goku Clan · Secret Mythic', body, { wide: true }); R.panel = m; return m; }

// ---------------- hooks into the existing game (wrapped once at runtime; nothing in the site bundle changes for them) ----------------
const bossy = (e) => !!e && !e.isDummy && !e.tourney && !!(e.isBoss || e.ckBoss || e.rinBoss || e.celGuardian || e.eqBoss || e.bountyId || e.examDuel);
function hooks() {
  const ck = game.ck, pw = game.powers;
  const dm = ck.dmgMul.bind(ck); ck.dmgMul = (target, hit, fromPl, toPl) => { let m = dm(target, hit, fromPl, toPl); const p = P_(); if (!owns(p)) return m; const f = R.form;
    if (fromPl) { const pvp = !!(target && target.isDuel); m *= dmgMul(f, pvp) * (pvp && (hit.kind === 'jutsu' || hit.kind === 'proj') ? 0.7 : 1); }
    if (toPl) m *= defMul(f, !!(hit && hit.from && hit.from.isDuel)); return m; };
  const spd = ck.speedMul.bind(ck); ck.speedMul = () => spd() * (owns(P_()) ? FORMS[R.form].spd : 1);
  const vx = ck.vx.bind(ck); ck.vx = () => { const o = vx(); const k = owns(P_()) ? formKey(R.form, R.tr ? R.tr.to : null, R.charge > 0) : ''; if (k) o.kc = k; return o; };
  const rem = ck.remote.bind(ck); ck.remote = (rm, v, dt) => { if (v && /^gk\d/.test(String(v.kc || ''))) { remoteGk(rm, String(v.kc), dt); const c = { ...v }; delete c.kc; return rem(rm, c, dt); } if (rm.gk) remoteGk(rm, '', dt); return rem(rm, v, dt); };
  const pre = pw.preHit.bind(pw); pw.preHit = (target, hit) => { const pl = PL(); if (target === pl && owns(P_())) { if (R.tr) return 'Ki Barrier'; if (R.form === 6 && hit && hit.from && Math.random() < FORMS[6].dodge) { V.ghost(pl.model, 0xdfe8ff, 0.4); const s = new T.Vector3(Math.cos(pl.yaw), 0, -Math.sin(pl.yaw)).multiplyScalar(Math.random() < 0.5 ? 1.1 : -1.1); pl.pos.add(s); ensureGk(P_()).c.d[6]++; return 'Instinct'; } } return pre(target, hit); };
  const ev = pw.onEvade.bind(pw); pw.onEvade = (target, hit) => { ev(target, hit); if (target === PL() && owns(P_())) { ensureGk(P_()).c.d[R.form]++; unlockCheck(); } };
  const ok = game.onEnemyKilled.bind(game); game.onEnemyKilled = (e) => { ok(e); const p = P_(); if (!owns(p) || !e || e.isDummy) return; const g = ensureGk(p); g.c.k[R.form]++; addMastery(p, R.form, GAIN.kill); if (bossy(e)) { g.c.b[R.form]++; addMastery(p, R.form, GAIN.boss); } unlockCheck(); };
  const Pp = Object.getPrototypeOf(PL()); if (!Pp.__gk) { Pp.__gk = 1;
    const up = Pp.update; Pp.update = function (dt, inp, camYaw) { if (this === game.player && owns(this.profile) && inp && inp.pressed) { const pr = inp.pressed;
        for (let i = 1; i <= 4; i++) if (pr['rin' + i]) { pr['rin' + i] = false; castMove(i - 1); }
        if (pr.origin) { pr.origin = false; R.tDown = now(); }
        if (R.tDown && !(inp.held && inp.held.origin)) { const held = now() - R.tDown; R.tDown = 0; if (held < 0.32 && R.charge <= 0) startTransform(nextForm(this.profile, R.form)); R.charge = 0; }
        else if (R.tDown && now() - R.tDown >= 0.32 && !R.tr && !R.mv) R.charge = 1; }
      return up.call(this, dt, inp, camYaw); };
    const mh = Pp.meleeHit; Pp.meleeHit = function (mult, reach, arc, extra = {}) { const any = mh.call(this, mult, reach, arc, extra); if (this !== game.player || !owns(this.profile)) return any; const p = this.profile, f = R.form, F = FORMS[f]; const g = ensureGk(p);
      if (any) { g.c.h[f]++; addMastery(p, f, GAIN.hit); } const hp = new T.Vector3(); handPos(this.model, 1, hp);
      if (f) { V.PT.emit(hp, { n: 8, color: F.aura, color2: 0xffffff, speed: 4, life: 0.25, size: 0.16 }); V.ghost(this.model, F.aura, 0.18); if (F.bolt && Math.random() < 0.5) { V.BL.setColor(F.bolt); V.BL.build(bodyBolts(this, f, 2)); } }
      if (f && extra.heavy) { const at = this.pos; V.shock(at, F.aura, 0.4, 4.2, 0.45, 0.9, 0.25); V.sphereBurst(hp, F.aura2, 1.6, 0.3); try { D.aoe(game, at, 3.4, 'player', (e) => D.applyHit(game, e, { dmg: 8 * mult * 0.4 * this.d.meleeMul, from: this, kind: 'jutsu', knock: 10 })); } catch (e) {} try { S.boom(0.18); } catch (e) {} }
      if (f === 6 && any) { V.ghost(this.model, 0xdfe8ff, 0.3); } return any; }; }
  window.__slGkAnn = onAnn;
  try { globalThis.slSettingsRows && globalThis.slSettingsRows.add('game', (kit) => owns(P_()) ? kit.onoff('gkCine', '🐉 Goku cinematic transformations', 'Play the full camera cinematic when you transform (off = a quick 1.5 s version). Only shown once you own the Goku Clan.') : null); } catch (e) {}
  // owner: a 🐉 button inside the God Mode panel header
  new MutationObserver(() => { const hd = document.querySelector('#adminPanel .adHead'); if (hd && !hd.querySelector('#gkAdminBtn')) hd.prepend(D.h('button', { class: 'btn small', id: 'gkAdminBtn', title: 'Goku Clan tools', onclick: () => { try { app.admin.close(); } catch (e) {} openPanel(); } }, '🐉 Goku')); }).observe(document.getElementById('ui') || document.body, { childList: true, subtree: false });
}
function unlockCheck() { const p = P_(); const got = tryUnlocks(p); for (const f of got) { toast(`🐉 ${FORMS[f].name} UNLOCKED! Tap T to transform.`, 'good'); try { S.bells([784, 988, 1175], 0.06); } catch (e) {} } }
// other players' forms: hair + aura + a burst when they go up a form
function remoteGk(rm, kc, dt) { const m = rm.model; if (!m) return; const f = kc ? +kc[2] : -1, ch = /c$/.test(kc); let st = rm.gk;
  if (!kc) { if (st) { if (st.hair) st.hair.g.parent && st.hair.g.parent.remove(st.hair.g); H.bakedHair(m, true); H.eyes(m, null); for (const l of st.aura) l.mesh.parent && l.mesh.parent.remove(l.mesh); rm.gk = null; } return; }
  if (!st) { st = rm.gk = { f: -1, aura: [V.auraLayer(1.1, 1.08, 2.0, 1)], hair: null }; for (const l of st.aura) m.root.add(l.mesh); }
  if (st.f !== f) { const up = f > st.f; if (st.hair) st.hair.g.parent && st.hair.g.parent.remove(st.hair.g); st.hair = null; const ap = (rm.s && rm.s.ap) || {};
    if (f > 0) { st.hair = H.build(m, ap, f); m.parts.head.add(st.hair.g); H.bakedHair(m, false); } else H.bakedHair(m, true); H.eyes(m, f === 6 ? FORMS[6].eyes : null);
    if (up && f > 0 && st.f >= 0) { const at = m.root.position; V.sphereBurst(new T.Vector3(at.x, at.y + 1.1, at.z), FORMS[f].aura2, 4, 0.6); V.shock(at, FORMS[f].aura, 0.4, 8, 0.7); } st.f = f; }
  const F = FORMS[Math.max(0, f)]; const t = now(); for (const l of st.aura) { l.u.uT.value = t; l.u.uC.value.set(F.aura); l.u.uC2.value.set(F.aura2); l.u.uI.value = f > 0 ? 0.9 : ch ? 0.4 : 0; l.mesh.visible = l.u.uI.value > 0; } }
// ---------------- per frame ----------------
let lastModel = null;
export function tick(g, dt) { if (!R.inited) return; const pl = PL(), p = P_(); V.PT.update(dt); V.tickOverlay(dt); if (!pl || !p) { if (R.hud) R.hud.style.display = 'none'; return; }
  const gk = ensureGk(p); if (!R.apples && app.playing) buildApples(); tickApples(dt); R.q2 = (R.q2 || 0) - dt; if (R.q2 <= 0) { R.q2 = 20; flushApples(); }
  for (const k in R.cd) R.cd[k] = Math.max(0, R.cd[k] - dt);
  try { if (GA) { if (owns(p)) GA.preload(); GA.aura(owns(p) && !R.tr && !pl.dead && app.playing && !app.menuOpen ? R.form : 0, dt); } } catch (e) {} // v1.120.23d aura loop
  const mine = owns(p); if (pl.model !== lastModel) { lastModel = pl.model; R.hairs = null; R.hairM = null; R.aura = null; R.auraM = null; if (mine) { showHair(pl.model, R.form, false); verify(); } }
  if (mine && R.hairs && (R.sigT = (R.sigT || 0) - dt) <= 0 && !R.tr) { R.sigT = 0.5; if (R.hairM !== headSig(pl.model)) { const f = R.shownHair || 0; R.shownHair = -1; showHair(pl.model, f, false); } else if (R.shownHair > 0) H.g3hairShow(pl.model, false); } // v1.120.23c: re-fit after the 3D body loads; keep its hair hidden under a form
  if (!mine) { if (R.form || R.shownHair) { R.form = 0; R.shownHair = 0; showHair(pl.model, 0, false); H.hairTint(pl.model, null); } if (R.aura) setAura(pl.model, 0, 0); if (R.light) R.light.intensity = 0; hud(); return; }
  if (R.tr) { try { runTransform(dt); } catch (e) { oops('transform', e); finishTransform(); } hud(); return; }
  // charging ki (hold T): stance, rising aura, dust, energy mastery
  const F = FORMS[R.form]; let ai = R.form ? 1 : 0;
  if (R.charge > 0 && !R.mv && !pl.dead) { gk.ki = Math.min(100, gk.ki + 22 * dt); gk.c.cs += dt; addMastery(p, R.form, GAIN.chargeSec * dt); pl.setState('cast'); pl.t = 0.2; applyPose(pl.model, poseMix('crouch', 'roar', 0.5 + 0.5 * Math.sin(now() * 3)), 1, 0.12); ai = R.form ? 1.5 : 0.55;
    R.pT -= dt; if (R.pT <= 0) { R.pT = 0.06; V.PT.emit(new T.Vector3(pl.pos.x, pl.pos.y + 0.08, pl.pos.z), { n: 3, color: 0xb8a68a, speed: 3, flat: 1, life: 0.8, size: 0.5, sizeEnd: 1, spread: 0.8 }); V.PT.emit(new T.Vector3(pl.pos.x, pl.pos.y + 1, pl.pos.z), { n: 2, color: F.aura, color2: F.aura2, speed: 0.5, rise: 2.2, life: 0.9, size: 0.14, spread: 1.4, spreadY: 1.8 }); }
    R.cs = (R.cs || 0) - dt; if (R.cs <= 0) { R.cs = 0.9; S.rumble(0.9, 0.08); } if (gk.ki >= 100 && !R.full) { R.full = 1; toast('Ki full', 'good'); } if (gk.ki < 100) R.full = 0; unlockCheck(); }
  else if (R.form) { gk.ki = Math.max(0, gk.ki - F.drain * dt); addMastery(p, R.form, GAIN.formSec * dt); if (gk.ki <= 0 && !R.out) { R.out = 1; setTimeout(() => { R.out = 0; }, 3000); toast(`Out of ki: ${F.name} fades`, 'warn'); startTransform(0, { quick: 1, free: 1 }); } }
  else gk.ki = Math.min(100, gk.ki + 1.2 * dt);
  if (R.mv) { try { runMove(dt); } catch (e) { oops('move ' + R.mv.mv.name, e); endMove(); } }
  // the living form: aura, hair motion, light, lightning, orbiting / floating particles, Ultra Instinct afterimages + idle stance
  if (!R.tr) { setAura(pl.model, R.form, ai * (R.mv ? 1.25 : 1)); lightFor(R.form, R.form ? 1.6 + Math.sin(now() * 9) * 0.25 : R.charge > 0 ? 0.8 : 0); animHair(dt, R.charge > 0 ? 1.5 : R.form ? 0.6 : 0.2);
    if (R.form && F.bolt) { R.boltT -= dt; if (R.boltT <= 0) { R.boltT = R.form === 2 ? 0.09 : 0.16; if (Math.random() < (R.form === 2 ? 0.9 : 0.55)) { V.BL.setColor(F.bolt, 0.9); V.BL.build(bodyBolts(pl, R.form, R.form === 2 ? 2 : 1)); } else V.BL.clear(); } }
    R.pT -= dt; if (R.form && R.pT <= 0 && R.charge <= 0) { R.pT = 0.12; const at = pl.pos; V.PT.emit(new T.Vector3(at.x, at.y + 0.4 + Math.random() * 1.4, at.z), { n: 1, color: F.aura2, color2: F.aura, speed: 0.3, rise: R.form === 6 ? 0.35 : 1.2, life: R.form === 6 ? 2.2 : 0.9, size: 0.1, spread: 1.2, drag: 0.3 });
      if (F.orbit) V.PT.emit(new T.Vector3(at.x + 0.95, at.y + 0.6 + Math.random() * 1.3, at.z), { n: 1, color: F.aura2, speed: 0.05, life: 1.6, size: 0.1, orbit: at.clone(), ow: R.form === 6 ? 1.4 : 3, spread: 0.3, drag: 0 }); }
    if (R.form === 6) { if (pl.speedNow > 3) { R.ghostT -= dt; if (R.ghostT <= 0) { R.ghostT = 0.075; V.ghost(pl.model, 0xdfe8ff, 0.32); } } else if (pl.state === 'idle' && !R.mv) applyPose(pl.model, poseMix('uiIdle', 'uiIdle', 0), 0.85); } }
  if (!R.form && !R.charge && !R.tr) V.BL.clear();
  R.save = (R.save || 0) - dt; if (R.save <= 0) { R.save = 30; } hud(); }
export function init(d) { D = { ...d, T3: { ...d.T3, ...d.T4 } }; game = d.game; app = window.SL; T = D.T3; D.lowFx = !!(app && app.perf && /low/i.test(String(app.perf.label && app.perf.label()))); V = mkVis(D); H = mkHair(D, V);
  const st = document.createElement('style'); st.id = 'gkCss'; st.textContent = CSS; document.head.append(st);
  if (app.settings && app.settings.gkCine === undefined) app.settings.gkCine = true;
  try { GA = mkAudio(D); if (owns(P_())) GA.preload(); window.SL.gkAudio = GA; } catch (e) {}
  hooks(); R.inited = 1;
  window.SL.gk = { transform: (f, o) => startTransform(f, o || {}), form: () => R.form, busy: () => !!(R.tr || R.mv), cast: (i) => castMove(i), panel: openPanel, grant: (tok) => discover(tok || 'local'), state: () => ({ form: R.form, gk: P_() && ensureGk(P_()), apples: R.apples ? R.apples.length : 0, tr: R.tr ? { to: R.tr.to, t: R.tr.t, len: R.tr.C.len } : null }), seek: (s) => { if (R.tr) R.tr.t = s; }, announce: (n) => announce(`${n} HAS DISCOVERED THE SECRET MYTHIC GOKU CLAN!`, false), _R: R };
}

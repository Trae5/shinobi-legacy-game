// v1.121.0 the Soul Reaper's sword pose layer: wraps a buildCharacter model's animate() and, after the base pose, swings the arms for
// the sword moves (combo, heavy, launcher, air, slam, block, counter, cast, release, kneel, hurt) and carries the Zanpakuto in the right hand.
import { phaseAt } from './cine.js';
const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
export function wrapModel(T, D, model, sr) {
  const P = model.parts; if (!P || !P.armR) return;
  const holder = new T.Group(); holder.position.set(0, -0.33, 0.02); holder.rotation.x = 0.35; P.armR.el.add(holder);
  model.userData_sr = { holder }; const hips = P.torso.parent; const base = model.animate;
  model.animate = function (dt, pose) {
    base.call(model, dt, pose); if (P.kunai) P.kunai.visible = false;
    const on = sr.b && sr.b.race === 'soulreaper'; holder.visible = on; if (!on) return;
    const mine = sr.A && sr.A.model === model; const c = sr.ctl; const st = mine ? c.st : ''; const t = mine ? c.t : 0;
    const R = P.armR, L = P.armL; let hx = 0.35, hz = 0;
    const setR = (x, z = 0, e = -0.25) => { R.sh.rotation.x = x; R.sh.rotation.z = z; R.el.rotation.x = e; };
    const setL = (x, z = 0, e = -0.25) => { L.sh.rotation.x = x; L.sh.rotation.z = z; L.el.rotation.x = e; };
    if (st === 'atk' || st === 'air') { const C = [0.11, 0.11, 0.14, 0.2][c.n] || 0.11; const k = ease(t / C); const n = st === 'air' ? sr.ctl.airN : c.n;
      if (n % 4 === 0) { setR(lerp(-2.3, -0.7, k), lerp(-0.6, 0.5, k)); hz = lerp(0.6, -0.3, k); }
      else if (n % 4 === 1) { setR(lerp(-1.4, -1.2, k), lerp(1.1, -0.9, k)); hx = -0.6; hz = lerp(-1.2, 1.2, k); }
      else if (n % 4 === 2) { setR(lerp(-2.9, -0.4, k), 0); }
      else { setR(-1.45, lerp(1.4, -1.4, k)); hx = -0.9; hz = lerp(-1.4, 1.4, k); P.torso.rotation.y = lerp(0.8, -0.9, k); }
      setL(-0.4, -0.3); }
    else if (st === 'heavy') { const k = t < 0.34 ? 0 : ease((t - 0.34) / 0.08); setR(lerp(-3.0, -0.3, k), 0.1); setL(lerp(-3.0, -0.5, k), -0.1); hx = 0.1; P.torso.rotation.x = lerp(-0.15, 0.35, k); }
    else if (st === 'launch') { const k = ease(t / 0.12); setR(lerp(0.4, -2.9, k), 0.2); hx = 0.1; setL(0.2, -0.3); }
    else if (st === 'slam') { setR(-2.9, 0); setL(-2.9, 0); hx = 0; P.torso.rotation.x = -0.25; }
    else if (st === 'block') { setR(-1.35, 0.5, -0.5); setL(-1.2, -0.6, -0.8); hx = -0.3; hz = 1.45; }
    else if (st === 'counter') { const k = ease(t / 0.08); setR(-1.5, lerp(1.5, -1.6, k)); hx = -1; hz = lerp(-1.4, 1.4, k); P.torso.rotation.y = lerp(0.9, -1.0, k); }
    else if (st === 'cast') { setL(-1.55, 0.15, -0.05); setR(0.15, 0.25); }
    else if (st === 'release' && mine && sr.relSeq) { const { p, k } = phaseAt(sr.relSeq.tl, sr.relSeq.t); const e = ease(k);
      if (p === 'stance') { setR(lerp(-0.3, -1.15, e), lerp(0, 0.55, e), -0.6); setL(lerp(0, -1.0, e), lerp(0, -0.35, e), -0.9); hx = -0.2; hz = lerp(0.3, 1.5, e); P.torso.rotation.x = 0.12 * e; }
      else if (p === 'draw') { setR(-1.15, 0.55, -0.6); setL(-1.05, lerp(-0.35, -1.05, e), lerp(-0.9, -0.2, e)); hx = -0.2; hz = 1.5; P.torso.rotation.x = 0.12; P.torso.rotation.y = lerp(0, -0.25, e); if (P.head) P.head.rotation.x = 0.25; }
      else if (p === 'raise' || p === 'call') { const kk = p === 'raise' ? e : 1; setR(lerp(-1.15, -2.95, kk), lerp(0.55, 0.05, kk), -0.1); setL(lerp(-1.05, -0.2, kk), lerp(-1.05, -0.5, kk)); hx = lerp(-0.2, -0.15, kk); hz = lerp(1.5, 0, kk); P.torso.rotation.x = lerp(0.12, -0.18, kk); if (P.head) P.head.rotation.x = lerp(0.25, -0.35, kk); }
      else if (p === 'burst') { setR(lerp(-2.95, -1.55, e), 0.05, -0.05); setL(lerp(-0.2, 0.5, e), -0.6); hx = lerp(-0.15, -1.25, e); P.torso.rotation.x = lerp(-0.18, 0.08, e); }
      else { setR(-1.55, 0.1, -0.05); setL(0.55, -0.6); hx = -1.25; P.torso.rotation.x = 0.08; P.legL.hp.rotation.x = -0.45; P.legL.kn.rotation.x = 0.5; P.legR.hp.rotation.x = 0.5; P.legR.kn.rotation.x = 0.3; hips.position.y -= 0.12; } }
    else if (st === 'release' || (mine && sr.cine && sr.cine.step >= 3)) { setR(-1.6, 0.05, -0.15); setL(-1.45, -0.45, -0.6); hx = -1.2; }
    else if (st === 'kneel') { setR(-0.5, 0.2); setL(-0.6, -0.3); hips.position.y -= 0.42; P.legL.hp.rotation.x = -1.5; P.legL.kn.rotation.x = 1.5; P.legR.hp.rotation.x = 0.3; P.legR.kn.rotation.x = 1.9; P.torso.rotation.x = 0.15; hx = 1.2; }
    else if (st === 'hurt') { P.torso.rotation.x = -0.3; setR(0.3, 0.4); setL(0.3, -0.4); }
    else if (st === 'flash') { setR(0.6, 0.2); setL(0.6, -0.2); P.torso.rotation.x = 0.4; hx = 1.3; }
    else if (pose.speed > 6.5) { hx = 1.2; } // running: blade trails behind
    else if (pose.speed < 0.3 && pose.grounded) { R.sh.rotation.x = lerp(R.sh.rotation.x, -0.35, 1); hx = 0.6; }
    holder.rotation.set(hx, 0, hz);
  };
}

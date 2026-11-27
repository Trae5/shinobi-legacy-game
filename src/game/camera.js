// Third-person orbit camera with terrain avoidance and shake.
import * as THREE from 'three';
import { groundAt, colliders, inCollider } from '../core/terrain.js';

export class OrbitCam {
  constructor(camera) { this.camera = camera; this.yaw = Math.PI; this.pitch = 0.32; this.dist = 6.5; this.target = new THREE.Vector3(); this.shakeT = 0; this.shakeAmt = 0; this.smoothT = new THREE.Vector3(); this.first = true; }
  look(dx, dy, sens, invert) { this.yaw -= dx * 0.0042 * sens; this.pitch += dy * 0.0035 * sens * (invert ? -1 : 1); this.pitch = Math.max(-1.35, Math.min(1.25, this.pitch)); } // v1.120.24o: look up to ~80° (Trae: "look all the way up at the tailed beast")
  zoom(d) { this.dist = Math.max(3, Math.min(this.maxD || 13, this.dist + d)); }
  shake(a) { this.shakeAmt = Math.max(this.shakeAmt, a); this.shakeT = 0.25; }
  update(dt, focus) {
    if (this.first) { this.smoothT.copy(focus); this.first = false; }
    this.smoothT.lerp(focus, Math.min(1, dt * 12));
    // v1.120.24o: big = a huge creature is near (set each frame by whoever owns it): ease the camera back, lower and aimed higher
    const bk = this.bk = (this.bk || 0) + ((this.big > 0 && !this.lift ? 1 : 0) - (this.bk || 0)) * Math.min(1, dt * 2); this.big -= dt;
    const t = this.target.copy(this.smoothT); t.y += 1.5 + (this.lift || 0) + bk * 3; // v1.116b: lift = full tailed beast
    { const sl = globalThis.SL && globalThis.SL.input && globalThis.SL.input.shiftLock; const st = globalThis.SL && globalThis.SL.settings; const sd = st && st.shiftSide === 'right' ? -0.85 : 0.85; // v1.117: Settings → Game → Shift lock shoulder (left = original)
      this.side = (this.side || 0) + ((sl ? sd : 0) - (this.side || 0)) * Math.min(1, dt * 8); if (Math.abs(this.side) > 0.01) { t.x += -Math.cos(this.yaw) * this.side; t.z += Math.sin(this.yaw) * this.side; } }
    // v1.117.7 full beast: the camera stays above the roofs (never digs under the beast or into a house). v1.120.24o: the orbit position stops
    // just under the target (pit), and pitching further only tilts the view up (below) so you can look steeply up at a big beast
    const pit = Math.max(Math.min(this.pitch, 1.3 - bk * 1.1), this.lift ? 0.24 : -0.3), cp = Math.cos(pit);
    // pull the camera in front of buildings/tents between it and the player
    let dist = this.dist + bk * 9; const dx = Math.sin(this.yaw) * cp, dy = Math.sin(pit), dz = Math.cos(this.yaw) * cp;
    if (!this.lift) for (let k = 0.15; k <= 1.0001; k += 0.085) { // full beast (lift > 0): camera rides above roofs, no pull-in
      const px = t.x + dx * dist * k, py = t.y + dy * dist * k, pz = t.z + dz * dist * k; let hit = false;
      for (const c of colliders) { if (Math.abs(px - c.x) > c.r + 0.4 || Math.abs(pz - c.z) > c.r + 0.4) continue; if (inCollider(c, px, pz, 0.3) && py < groundAt(c.x, c.z) + 7) { hit = true; break; } }
      if (hit) { dist = Math.max(1.6, dist * (k - 0.09)); break; }
    }
    this.curDist = this.curDist === undefined ? dist : (dist < this.curDist ? dist : this.curDist + (dist - this.curDist) * Math.min(1, dt * 4));
    const c = this.camera.position.set(t.x + dx * this.curDist, t.y + dy * this.curDist, t.z + dz * this.curDist);
    const g = groundAt(c.x, c.z) + 0.5; if (c.y < g) c.y = g;
    if (this.shakeT > 0) { this.shakeT -= dt; const a = this.shakeAmt * (this.shakeT / 0.25); c.x += (Math.random() - 0.5) * a; c.y += (Math.random() - 0.5) * a; c.z += (Math.random() - 0.5) * a; }
    this.camera.lookAt(t); if (this.pitch < pit) this.camera.rotateX(pit - this.pitch);
  }
}

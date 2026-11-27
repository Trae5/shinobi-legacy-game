// Weather: rain (falling streaks around the camera, darker sky) and heavy fog. Driven by profile.world.
import * as THREE from 'three';

const N = 1400, BOX = 34, H = 26;
export class Weather {
  constructor(game) {
    this.game = game;
    const pos = new Float32Array(N * 6); this.pos = pos; this.seed = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { this.seed[i * 3] = (Math.random() - 0.5) * 2 * BOX; this.seed[i * 3 + 1] = Math.random() * H; this.seed[i * 3 + 2] = (Math.random() - 0.5) * 2 * BOX; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xb8c8e8, transparent: true, opacity: 0.55, depthWrite: false }));
    this.rain.frustumCulled = false; this.rain.visible = false;
    this.grey = new THREE.Color(0x4f5864); this.mist = new THREE.Color(0xc9ced3); this.raining = false; this.foggy = false;
  }
  get state() { const p = this.game.profile; return (p && p.world) || { rain: false, fog: false }; }
  update(dt) {
    const g = this.game, w = this.state; const scene = g.scene;
    if (this.rain.parent !== scene) scene.add(this.rain);
    this.raining = !!w.rain; this.foggy = !!w.fog; this.rain.visible = this.raining;
    if (this.raining) {
      const c = g.camera.position, a = this.seed, p = this.pos, fall = 30 * dt;
      for (let i = 0; i < N; i++) {
        let y = a[i * 3 + 1] - fall; if (y < 0) y += H; a[i * 3 + 1] = y;
        const x = c.x + a[i * 3], z = c.z + a[i * 3 + 2], yy = c.y - H * 0.45 + y;
        p[i * 6] = x; p[i * 6 + 1] = yy; p[i * 6 + 2] = z; p[i * 6 + 3] = x + 0.08; p[i * 6 + 4] = yy + 0.75; p[i * 6 + 5] = z;
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
      if (scene.background && scene.background.isColor) scene.background.lerp(this.grey, 0.6);
      if (scene.fog) { scene.fog.color.lerp(this.grey, 0.6); scene.fog.far = Math.min(scene.fog.far, 130); scene.fog.near = Math.min(scene.fog.near, 18); }
    }
    if (this.foggy && scene.fog) {
      scene.fog.color.lerp(this.mist, 0.75); scene.fog.near = 3; scene.fog.far = 46;
      if (scene.background && scene.background.isColor) scene.background.copy(scene.fog.color);
    }
  }
}

// Particle + transient-mesh visual effects (pooled, cheap).
import * as THREE from 'three';
import { softDot } from './gfx.js';

export function createFx(scene) {
  const MAX = 420;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), size = new Float32Array(MAX), alpha = new Float32Array(MAX);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1)); geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: softDot() }, scale: { value: 600 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; uniform float scale;
      void main(){ vC=color; vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*scale/max(-mv.z,0.1); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; varying vec3 vC; varying float vA; void main(){ vec4 t=texture2D(map, gl_PointCoord); gl_FragColor=vec4(vC*t.rgb, t.a*vA); }`,
  });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; scene.add(points);
  const parts = []; for (let i = 0; i < MAX; i++) parts.push({ life: 0, max: 1, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, g: 0, s0: 1, s1: 0, c: new THREE.Color(), drag: 0 });
  let cursor = 0, live = 0; const fxs = { scale: 1 };
  const tmpC = new THREE.Color();
  function emit(p, { n = 10, color = 0xffffff, color2 = null, speed = 3, up = 1, life = 0.6, size = 0.6, sizeEnd = 0, gravity = 0, spread = 1, drag = 1.5, dir = null }) {
    n = fxs.scale < 1 ? Math.max(1, Math.round(n * fxs.scale)) : n; live = 2; // v1.120.9: perf tiers emit fewer particles
    for (let i = 0; i < n; i++) {
      const q = parts[cursor]; cursor = (cursor + 1) % MAX;
      q.life = q.max = life * (0.6 + Math.random() * 0.6);
      q.x = p.x + (Math.random() - 0.5) * 0.3 * spread; q.y = p.y + (Math.random() - 0.5) * 0.3 * spread; q.z = p.z + (Math.random() - 0.5) * 0.3 * spread;
      const a = Math.random() * Math.PI * 2, b = Math.random() * 2 - 1, r = Math.sqrt(1 - b * b);
      let vx = Math.cos(a) * r * speed, vy = Math.abs(b) * speed * up, vz = Math.sin(a) * r * speed;
      if (dir) { vx = vx * 0.3 + dir.x * speed; vy = vy * 0.3 + dir.y * speed; vz = vz * 0.3 + dir.z * speed; }
      q.vx = vx; q.vy = vy; q.vz = vz; q.g = gravity; q.s0 = size; q.s1 = sizeEnd; q.drag = drag;
      q.c.set(color); if (color2 !== null) q.c.lerp(tmpC.set(color2), Math.random());
    }
  }
  // transient meshes (spheres, rings, crescents) with update callbacks
  const meshes = [];
  function addMesh(mesh, life, update) { scene.add(mesh); meshes.push({ mesh, life, t: 0, update }); return mesh; }
  function update(dt) {
    if (live > 0) { let any = false; // v1.120.9: idle particles cost nothing (no 420-slot loop, no buffer uploads)
    for (let i = 0; i < MAX; i++) {
      const q = parts[i];
      if (q.life > 0) {
        q.life -= dt; const k = Math.max(0, q.life / q.max);
        q.vy -= q.g * dt; const dr = Math.max(0, 1 - q.drag * dt); q.vx *= dr; q.vy *= dr; q.vz *= dr;
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z;
        col[i * 3] = q.c.r; col[i * 3 + 1] = q.c.g; col[i * 3 + 2] = q.c.b;
        size[i] = q.s1 + (q.s0 - q.s1) * k; alpha[i] = Math.min(1, k * 2); any = true;
      } else { alpha[i] = 0; size[i] = 0; }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.attributes.size.needsUpdate = true; geo.attributes.alpha.needsUpdate = true; if (!any) live--; else live = 2; } points.visible = live > 0;
    for (let i = meshes.length - 1; i >= 0; i--) {
      const m = meshes[i]; m.t += dt;
      if (m.update) m.update(m.mesh, m.t, dt);
      if (m.t >= m.life) { scene.remove(m.mesh); m.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); meshes.splice(i, 1); }
    }
  }
  function setPixelScale(h) { mat.uniforms.scale.value = h * 0.9; }
  // preset helpers
  const presets = {
    hit(p, crit) { emit(p, { n: crit ? 22 : 10, color: crit ? 0xffe040 : 0xffffff, color2: 0xffa040, speed: crit ? 7 : 4, life: 0.35, size: 0.35 }); },
    block(p) { emit(p, { n: 12, color: 0x9fd8ff, speed: 5, life: 0.3, size: 0.3 }); },
    smoke(p, n = 26) { emit(p, { n, color: 0xeeeeee, color2: 0xaaaaaa, speed: 2.2, up: 0.8, life: 0.9, size: 1.4, sizeEnd: 2.4, drag: 2 }); },
    dust(p) { emit(p, { n: 8, color: 0xc9b48a, speed: 1.6, up: 0.4, life: 0.5, size: 0.6, sizeEnd: 1.1, drag: 3 }); },
    fire(p, n = 30) { emit(p, { n, color: 0xffd040, color2: 0xff3a10, speed: 6, life: 0.7, size: 1.2, sizeEnd: 0.2, gravity: -2 }); },
    chakra(p, color) { emit(p, { n: 14, color, speed: 1.5, up: 1.5, life: 0.6, size: 0.4, gravity: -3 }); },
    sparkle(p, color = 0x9fff9f) { emit(p, { n: 2, color, speed: 0.6, up: 1, life: 0.9, size: 0.35, gravity: -0.8 }); },
    levelup(p) { emit(p, { n: 60, color: 0xffe080, color2: 0x80c0ff, speed: 4, up: 2, life: 1.3, size: 0.5, gravity: -2 }); },
  };
  const api = { emit, addMesh, update, setPixelScale, ...presets }; Object.defineProperty(api, 'scale', { get: () => fxs.scale, set: v => { fxs.scale = +v || 1; } }); return api;
}

// v1.120.23 Goku Clan visuals: Saiyan hair (own geometry, grown/animated), flame aura shader, lightning ribbons, ki particles,
// ground cracks / rocks / shockwaves, form lighting and afterimages. Everything is built on the player's real rig (character.js parts).
import { FORMS } from './logic.js';
export function mkVis(D) {
  const T = D.T3, T4 = D.T4, game = D.game;
  const col = (h) => new T.Color(h);
  // ---------- particles: own additive pool (the game's 420-slot pool stays free for combat) ----------
  function Particles(max = 1400) {
    const geo = new T4.BufferGeometry(); const pos = new Float32Array(max * 3), cl = new Float32Array(max * 3), sz = new Float32Array(max), al = new Float32Array(max);
    geo.setAttribute('position', new T4.BufferAttribute(pos, 3)); geo.setAttribute('color', new T4.BufferAttribute(cl, 3)); geo.setAttribute('size', new T4.BufferAttribute(sz, 1)); geo.setAttribute('alpha', new T4.BufferAttribute(al, 1));
    const mat = new T4.ShaderMaterial({ uniforms: { map: { value: D.softDot() }, scale: { value: 700 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; uniform float scale; void main(){ vC=color; vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*scale/max(-mv.z,0.1); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform sampler2D map; varying vec3 vC; varying float vA; void main(){ vec4 t=texture2D(map, gl_PointCoord); gl_FragColor=vec4(vC*t.rgb*1.6, t.a*vA); }' });
    const pts = new T4.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; game.scene.add(pts);
    const P = []; for (let i = 0; i < max; i++) P.push({ l: 0, m: 1, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, g: 0, s0: 0, s1: 0, r: 1, gg: 1, b: 1, dr: 1, oc: null, ow: 0 });
    let cur = 0, live = 0; const tc = new T.Color();
    function emit(p, o) { const n = Math.max(1, Math.round((o.n || 10) * (D.lowFx ? 0.45 : 1)));
      for (let i = 0; i < n; i++) { const q = P[cur]; cur = (cur + 1) % max; q.l = q.m = (o.life || 0.7) * (0.6 + Math.random() * 0.7);
        const sp = o.spread ?? 0.3; q.x = p.x + (Math.random() - 0.5) * sp; q.y = p.y + (Math.random() - 0.5) * (o.spreadY ?? sp); q.z = p.z + (Math.random() - 0.5) * sp;
        const a = Math.random() * 6.2832, b = Math.random() * 2 - 1, r = Math.sqrt(1 - b * b), s = (o.speed ?? 3) * (0.5 + Math.random() * 0.7);
        q.vx = Math.cos(a) * r * s; q.vy = (o.flat ? b * 0.15 : Math.abs(b) * (o.up ?? 1)) * s; q.vz = Math.sin(a) * r * s;
        if (o.dir) { q.vx = q.vx * 0.25 + o.dir.x * s; q.vy = q.vy * 0.25 + o.dir.y * s; q.vz = q.vz * 0.25 + o.dir.z * s; }
        if (o.rise) q.vy += o.rise * (0.6 + Math.random() * 0.8);
        q.g = o.gravity || 0; q.s0 = (o.size || 0.3) * (0.7 + Math.random() * 0.6); q.s1 = o.sizeEnd ?? 0; q.dr = o.drag ?? 1.2; q.oc = o.orbit || null; q.ow = o.ow || 0;
        tc.set(o.color ?? 0xffffff); if (o.color2 !== undefined) tc.lerp(col(o.color2), Math.random()); q.r = tc.r; q.gg = tc.g; q.b = tc.b; }
      live = 3; }
    function update(dt) { if (live <= 0) { pts.visible = false; return; } pts.visible = true; let any = false;
      for (let i = 0; i < max; i++) { const q = P[i]; if (q.l > 0) { q.l -= dt; const k = Math.max(0, q.l / q.m);
          if (q.oc) { const dx = q.x - q.oc.x, dz = q.z - q.oc.z, c = Math.cos(q.ow * dt), s = Math.sin(q.ow * dt); q.x = q.oc.x + dx * c - dz * s; q.z = q.oc.z + dx * s + dz * c; }
          q.vy -= q.g * dt; const d = Math.max(0, 1 - q.dr * dt); q.vx *= d; q.vy *= d; q.vz *= d; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
          pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z; cl[i * 3] = q.r; cl[i * 3 + 1] = q.gg; cl[i * 3 + 2] = q.b; sz[i] = q.s1 + (q.s0 - q.s1) * k; al[i] = Math.min(1, k * 2.2); any = true; }
        else if (al[i]) { al[i] = 0; sz[i] = 0; } }
      for (const k of ['position', 'color', 'size', 'alpha']) geo.attributes[k].needsUpdate = true; if (!any) live--; }
    return { emit, update, mat };
  }
  const PT = Particles();
  // ---------- flame aura (shader shell around the body) ----------
  const NOISE = 'float h3(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));} float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}';
  const auraVS = NOISE + 'uniform float uT,uFl,uSp,uH,uR,uWv; varying float vY; varying vec3 vN; varying vec3 vV; varying float vNz; void main(){ vec3 p=position; float y=p.y*0.5+0.5; float ang=atan(p.z,p.x);' +
    'float n=vn(vec3(cos(ang)*2.2,y*3.5-uT*uSp,sin(ang)*2.2)); float n2=vn(vec3(cos(ang)*5.0,y*7.0-uT*uSp*1.7,sin(ang)*5.0)); vNz=n*0.65+n2*0.35;' +
    'float w=mix(0.92,0.55,y*y)*(1.0+0.12*sin(y*6.0+uT*uWv)); float tongue=smoothstep(0.35,1.0,y)*uFl*(vNz-0.35)*1.6;' +
    'p.xz*=uR*w*(1.0+0.25*(vNz-0.5)*uFl); p.y=(y*uH)+max(0.0,tongue)*uH*0.55-0.08; vY=y; vec4 wp=modelMatrix*vec4(p,1.0); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-wp.xyz); gl_Position=projectionMatrix*viewMatrix*wp; }';
  const auraFS = 'uniform vec3 uC,uC2; uniform float uI,uT,uEdge,uNb; varying float vY; varying vec3 vN; varying vec3 vV; varying float vNz; void main(){ float fr=pow(1.0-abs(dot(normalize(vN),vV)),uEdge);' +
    'float a=fr*uI*(0.55+0.65*vNz)*smoothstep(0.0,0.12,vY)*(1.0-smoothstep(0.82,1.0,vY+0.25*(vNz-0.5))); vec3 c=mix(uC2,uC,smoothstep(0.0,0.9,vY+0.2*(vNz-0.5))); gl_FragColor=uNb>0.5?vec4(mix(c,uC,0.7),min(1.0,a*0.85)):vec4(c*a*1.5,a); }';
  function auraLayer(rs, hs, edge, nb) { const u = { uNb: { value: nb ? 1 : 0 }, uT: { value: 0 }, uFl: { value: 1 }, uSp: { value: 2.4 }, uH: { value: 2.3 * hs }, uR: { value: 0.75 * rs }, uWv: { value: 3 }, uC: { value: col(0xffcc30) }, uC2: { value: col(0xffffff) }, uI: { value: 0 }, uEdge: { value: edge } };
    const m = new T4.ShaderMaterial({ uniforms: u, vertexShader: auraVS, fragmentShader: auraFS, transparent: true, depthWrite: false, blending: nb ? T.NormalBlending : T.AdditiveBlending, side: T.DoubleSide });
    const mesh = new T.Mesh(new T.SphereGeometry(1, 28, 22), m); mesh.frustumCulled = false; mesh.renderOrder = 4; return { mesh, u }; }
  // ---------- lightning: camera-facing ribbons rebuilt a few times a second ----------
  function Bolts(maxSeg = 160) { const geo = new T4.BufferGeometry(); const p = new Float32Array(maxSeg * 6 * 3); geo.setAttribute('position', new T4.BufferAttribute(p, 3)); geo.setDrawRange(0, 0);
    const mats = [new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), new T.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })];
    const core = new T.Mesh(geo, mats[0]), glow = new T.Mesh(geo.clone(), mats[1]); for (const m of [core, glow]) { m.frustumCulled = false; m.renderOrder = 6; game.scene.add(m); }
    const pa = new T.Vector3(), pb = new T.Vector3(), dv = new T.Vector3(), sv = new T.Vector3(), cam = new T.Vector3();
    function build(paths) { let n = 0; for (const [g, wMul] of [[core.geometry, 1], [glow.geometry, 4]]) { const a = g.attributes.position.array; n = 0; game.camera.getWorldPosition(cam);
        for (const pl of paths) for (let i = 0; i + 1 < pl.pts.length && n < maxSeg; i++) { pa.copy(pl.pts[i]); pb.copy(pl.pts[i + 1]); dv.subVectors(pb, pa); sv.subVectors(pa, cam).cross(dv).normalize().multiplyScalar(pl.w * wMul * (1 - i / pl.pts.length * 0.6));
          const o = n * 18; const q = [pa.x - sv.x, pa.y - sv.y, pa.z - sv.z, pa.x + sv.x, pa.y + sv.y, pa.z + sv.z, pb.x + sv.x * 0.8, pb.y + sv.y * 0.8, pb.z + sv.z * 0.8];
          const q2 = [pa.x - sv.x, pa.y - sv.y, pa.z - sv.z, pb.x + sv.x * 0.8, pb.y + sv.y * 0.8, pb.z + sv.z * 0.8, pb.x - sv.x * 0.8, pb.y - sv.y * 0.8, pb.z - sv.z * 0.8];
          a.set(q, o); a.set(q2, o + 9); n++; }
        g.attributes.position.needsUpdate = true; g.setDrawRange(0, n * 6); } return n; }
    function jag(a, b, segs, amp) { const out = [a.clone()]; for (let i = 1; i < segs; i++) { const k = i / segs; out.push(new T.Vector3().lerpVectors(a, b, k).add(new T.Vector3((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp))); } out.push(b.clone()); return out; }
    return { build, jag, setColor(c, o = 1) { mats[0].color.set(0xffffff).lerp(col(c), 0.35); mats[1].color.set(c); mats[0].opacity = o; mats[1].opacity = 0.35 * o; }, clear() { core.geometry.setDrawRange(0, 0); glow.geometry.setDrawRange(0, 0); } };
  }
  const BL = Bolts();
  // ---------- transient ground + air effects ----------
  const add = (m, life, fn) => game.fx.addMesh(m, life, fn);
  function shock(at, color, r0, r1, life = 0.7, y = 0.06, thick = 0.22) { const m = new T.Mesh(new T.RingGeometry(0.85, 1, 48), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(at.x, at.y + y, at.z); add(m, life, (o, t) => { const k = t / life, e = 1 - (1 - k) * (1 - k); const r = r0 + (r1 - r0) * e; o.scale.set(r, r, 1); o.material.opacity = 0.95 * (1 - k); o.geometry.dispose(); o.geometry = new T.RingGeometry(Math.max(0.01, 1 - thick / Math.max(r, 0.3)), 1, 48); }); }
  function sphereBurst(at, color, r1, life = 0.6) { const m = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }));
    m.position.copy(at); add(m, life, (o, t) => { const k = t / life; o.scale.setScalar(0.2 + r1 * (1 - (1 - k) * (1 - k))); o.material.opacity = 0.85 * (1 - k) * (1 - k); }); }
  function cracks(at, n, len, life = 7) { const g = new T.Group(); const mat = new T.MeshBasicMaterial({ color: 0x1a120c, transparent: true, opacity: 0.9, depthWrite: false }); const glow = new T.MeshBasicMaterial({ color: 0xff9a30, transparent: true, opacity: 0.0, blending: T.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < n; i++) { let a = i / n * 6.283 + Math.random() * 0.5, x = 0, z = 0; const L = len * (0.6 + Math.random() * 0.6), segs = 6;
      for (let s = 0; s < segs; s++) { const l = L / segs, w = 0.14 * (1 - s / segs) + 0.03; a += (Math.random() - 0.5) * 0.7; const nx = x + Math.sin(a) * l, nz = z + Math.cos(a) * l;
        const pl = new T.Mesh(new T.PlaneGeometry(w, l), s % 2 ? mat : mat); pl.rotation.x = -Math.PI / 2; pl.rotation.z = -a; pl.position.set((x + nx) / 2, 0.035 + i * 0.0005, (z + nz) / 2); g.add(pl);
        const gl = new T.Mesh(new T.PlaneGeometry(w * 0.45, l), glow); gl.rotation.copy(pl.rotation); gl.position.copy(pl.position); gl.position.y += 0.004; g.add(gl); x = nx; z = nz; } }
    g.position.set(at.x, at.y, at.z); g.scale.setScalar(0.01); add(g, life, (o, t) => { const k = Math.min(1, t / 0.5); o.scale.setScalar(0.01 + 0.99 * (1 - (1 - k) ** 3)); mat.opacity = 0.9 * Math.min(1, (life - t) / 1.5); glow.opacity = Math.max(0, 0.8 - t * 0.35) * Math.min(1, (life - t)); }); return g; }
  function rocks(at, n, rad, life, rise) { const out = []; const mat = D.toon(0x6e6458); for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.IcosahedronGeometry(0.08 + Math.random() * 0.16, 0), mat);
      const a = Math.random() * 6.283, r = rad * (0.4 + Math.random() * 0.8), x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r, y0 = D.groundAt ? D.height(x, z) : at.y; m.position.set(x, y0, z);
      const sp = 0.4 + Math.random() * 0.9, top = 0.4 + Math.random() * rise, rx = Math.random() * 3, ry = Math.random() * 3; m.userData.k = 0;
      out.push(add(m, life, (o, t) => { const up = Math.min(1, t / (life * 0.7)); o.position.y = y0 + top * (1 - (1 - up) ** 2) + Math.sin(t * 3 + a) * 0.06; o.rotation.set(rx + t * sp, ry + t * sp * 0.7, 0); if (t > life - 0.35) o.scale.setScalar(Math.max(0.01, (life - t) / 0.35)); })); }
    return out; }
  function lightAt(color, inten, dist) { const l = new T4.PointLight(color, inten, dist, 2); game.scene.add(l); return l; }
  // ---------- screen overlay (flash, vignette, desaturate for UI) ----------
  const ov = D.h('div', { id: 'gkOv', style: { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '30', opacity: '0', transition: 'none', mixBlendMode: 'screen' } }); document.body.append(ov);
  const vg = D.h('div', { id: 'gkVg', style: { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '29', opacity: '0' } }); document.body.append(vg);
  const hex = (c) => '#' + col(c).getHexString();
  function flash(c, o = 1) { ov.style.background = `radial-gradient(circle at 50% 55%, #fff 0%, ${hex(c)} 45%, transparent 90%)`; ov.style.opacity = String(o); }
  function vignette(c, o) { vg.style.background = `radial-gradient(ellipse at 50% 50%, transparent 45%, ${hex(c)}cc 100%)`; vg.style.opacity = String(o); }
  function tickOverlay(dt) { const o = +ov.style.opacity; if (o > 0) ov.style.opacity = String(Math.max(0, o - dt * 2.4)); }
  // ---------- afterimages (Ultra Instinct, rushes) ----------
  const ghostMat = new T.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false });
  function ghost(model, color, life = 0.38) { const g = model.root.clone(true); const m = ghostMat.clone(); m.color.set(color); g.traverse(o => { if (o.isMesh) { o.material = m; o.castShadow = false; } if (o.isPoints || o.isSprite) o.visible = false; });
    game.scene.add(g); add(g, life, (o, t) => { m.opacity = 0.45 * (1 - t / life); o.scale.setScalar(model.root.scale.x * (1 + t * 0.15)); }); return g; }
  return { T, PT, auraLayer, BL, shock, sphereBurst, cracks, rocks, lightAt, flash, vignette, tickOverlay, ghost, hex, col, ov, vg };
}
// ---------- the player's hair: hide the baked hair, wear grown Saiyan hair ----------
export function mkHair(D, V) {
  const T = D.T3; const tmpM = new T.Matrix4(), inv = new T.Matrix4(), v = new T.Vector3();
  // find vertices of a colour under the head (baked meshes carry vertex colours), in head-local space
  function scan(head, hexes) { head.updateMatrixWorld(true); inv.copy(head.matrixWorld).invert(); const tgt = hexes.map(c => new T.Color(c)); const res = tgt.map(() => ({ list: [], box: new T.Box3() })); const outl = [];
    head.traverse(o => { if (!o.isMesh || o.userData.gkOwn || g3hair(o) || g3gear(o, head)) return; const ca = o.geometry.attributes.color; if (!ca) { if (o.material && o.material.side === T.BackSide && o.material.isMeshBasicMaterial) outl.push(o); return; }
      tmpM.multiplyMatrices(inv, o.matrixWorld); const pa = o.geometry.attributes.position;
      for (let i = 0; i < ca.count; i++) for (let t = 0; t < tgt.length; t++) { const c = tgt[t]; if (Math.abs(ca.getX(i) - c.r) + Math.abs(ca.getY(i) - c.g) + Math.abs(ca.getZ(i) - c.b) < 0.03) { res[t].list.push([o, i]); v.fromBufferAttribute(pa, i).applyMatrix4(tmpM); res[t].box.expandByPoint(v); break; } } });
    return { res, outl }; }
  // v1.120.23c: the 3D body (g3d gear3d buildBody) brings its own hair meshes (hair_cap / side_hair / back_hair) and hats under the head; neither is the skull
  const g3hair = (o) => !!(o.userData && o.userData.g3body && /hair/i.test(o.userData.g3body));
  const g3gear = (o, top) => { for (let q = o.parent; q && q !== top; q = q.parent) if (q.name && q.name.startsWith('g3:')) return true; return false; };
  function g3hairShow(model, show) { const head = model.parts.head; if (!head) return; head.traverse(o => { if (!g3hair(o)) return; if (!show) { if (o.userData.gkVis === undefined) o.userData.gkVis = o.visible; o.visible = false; } else if (o.userData.gkVis !== undefined) { o.visible = o.userData.gkVis; delete o.userData.gkVis; } }); }
  function headBox(head) { head.updateMatrixWorld(true); inv.copy(head.matrixWorld).invert(); const b = new T.Box3(); head.traverse(o => { if (!o.isMesh || o.userData.gkOwn || !o.geometry.attributes.color || g3hair(o) || g3gear(o, head)) return; tmpM.multiplyMatrices(inv, o.matrixWorld); const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i += 3) b.expandByPoint(v.fromBufferAttribute(pa, i).applyMatrix4(tmpM)); }); return b; }
  // one spike: a 6-sided cone whose base sits on the scalp, pointing along dir; it grows from s0 to 1
  function spike(mat, r, len, at, dir, roll = 0) { const piv = new T.Group(); piv.position.copy(at); const g = new T.ConeGeometry(r, len, 6, 1); g.translate(0, len / 2, 0); const m = new T.Mesh(g, mat); m.userData.gkOwn = 1; m.castShadow = true; piv.add(m);
    piv.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize()); piv.rotateY(roll); piv.userData.q0 = piv.quaternion.clone(); piv.userData.len = len; return piv; }
  // build the hair set for a form, fitted to this head
  function build(model, ap, form) {
    const head = model.parts.head; const F = FORMS[form]; const st = model.parts.gkHair0 || (model.parts.gkHair0 = scan(head, [ap.hair || '#1c1c24', ap.eyes || '#333333', ap.skin || '#f4cfa8']));
    const hd = st.res[2].list.length > 30 ? st.res[2].box : headBox(head); // the face/skull (skin) box, not the old hairstyle
    // v1.120.23c: the default rig is the rounded-block head (ap.style 'blocky'); a sphere cap sized for the classic head left its corners bald and the
    // spikes growing out of the middle of the block ("the hair is not synced to the head"). Block heads get a block cap that wraps the top, back and sides.
    const blk = ap.style === 'blocky', hx = (hd.max.x - hd.min.x) / 2, hz = (hd.max.z - hd.min.z) / 2, hh = hd.max.y - hd.min.y;
    const cx = (hd.min.x + hd.max.x) / 2, cz = (hd.min.z + hd.max.z) / 2 - 0.015, R = blk ? Math.min(0.5, Math.max(0.2, Math.max(hx, hz) * 0.92)) : Math.min(0.36, Math.max(0.2, hx)), cy = hd.max.y - R * (blk ? 0.8 : 0.92);
    const mat = D.toon(F.hair, { unique: true, emissive: F.glow || 0x000000 }); mat.emissiveIntensity = form ? 0.55 : 0; const C = new T.Vector3(cx, cy, cz);
    const g = new T.Group(); g.userData.gkOwn = 1; g.name = 'gkHair'; const spikes = [];
    let cap; if (blk) { cap = new T.Group(); cap.position.set(cx, hd.max.y, (hd.min.z + hd.max.z) / 2); const W = hx * 2 + 0.05, Dp = hz * 2 + 0.05, box = (w, h, d, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), mat); b.position.set(x, y, z); b.castShadow = true; b.userData.gkOwn = 1; cap.add(b); };
      box(W, hh * 0.3, Dp, 0, -hh * 0.11, 0); box(W, hh * 0.86, 0.08, 0, -hh * 0.42, -hz - 0.02); for (const s of [-1, 1]) box(0.07, hh * 0.5, Dp * 0.72, s * (hx + 0.015), -hh * 0.24, -hz * 0.28); }
    else { cap = new T.Mesh(new T.SphereGeometry(R * 1.04, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), mat); cap.position.copy(C); cap.position.y += R * 0.02; cap.scale.set(Math.max(1.06, hx * 1.1 / R), 1.0, Math.max(1.08, hz * 1.1 / R)); }
    cap.userData.gkOwn = 1; g.add(cap);
    const on = (yaw, pit) => new T.Vector3(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)); // direction from the head centre: yaw 0 = face, PI = back
    const sp = (yaw, pit, len, r, out = 0, up = 0) => { const n = on(yaw, pit); const at = C.clone().addScaledVector(n, R * 0.82); const d = n.clone().multiplyScalar(1 + out); d.y += up; const s = spike(mat, r * R, len * R, at, d, Math.random() * 0.6); g.add(s); spikes.push(s); return s; };
    const long = !!F.long, slim = !!F.slim, upF = form === 6 ? 1.6 : form === 0 ? 0.2 : 1.1;
    if (slim) { // God: the base-form shape, sleeker, flame-red
      for (let i = 0; i < 9; i++) sp(Math.PI * 0.2 + i / 8 * Math.PI * 1.6, 0.35 + Math.sin(i) * 0.2, 1.25 + (i % 3) * 0.25, 0.45, 0.4, -0.15);
      sp(0.25, 0.9, 1.1, 0.42, 0.6, 0.4); sp(-0.25, 0.9, 1.1, 0.42, 0.6, 0.4); sp(0.1, 0.25, 0.75, 0.3, -0.2, -0.9); }
    else { // Super Saiyan family: tall upward spikes, side flares, one or two bangs
      const crown = [[0, 1.25, 2.2], [0.7, 1.05, 2.0], [-0.7, 1.05, 2.0], [Math.PI, 0.9, 2.1], [2.3, 0.85, 1.9], [-2.3, 0.85, 1.9], [1.55, 0.6, 1.7], [-1.55, 0.6, 1.7], [2.8, 0.5, 1.7], [-2.8, 0.5, 1.7], [0.35, 0.85, 1.8], [-0.35, 0.85, 1.8]];
      for (const [y, p, l] of crown) sp(y, p, l * (form === 2 ? 1.12 : form === 6 ? 1.05 : 1), 0.38, 0.1, upF);
      for (const s of [-1, 1]) { sp(s * 1.25, 0.15, 1.2, 0.3, 0.6, 0.2); sp(s * 1.9, 0.05, 1.0, 0.28, 0.5, 0.1); }
      sp(0.18, 0.55, 1.05, 0.26, -0.4, -1.5); if (form === 2 || form === 1) sp(-0.22, 0.6, 0.85, 0.22, -0.3, -1.4); }
    // Super Saiyan 3: a mane down to the waist, in 7 linked segments that sway
    const mane = []; if (long) { let parent = g, base = C.clone().add(new T.Vector3(0, R * 0.2, -R * 0.75)); for (let i = 0; i < 7; i++) { const piv = new T.Group(); piv.position.copy(i ? new T.Vector3(0, -R * 0.62, 0) : base); parent.add(piv);
        const w = R * (1.25 - i * 0.12), seg = new T.Mesh(new T.CylinderGeometry(w, w * 0.88, R * 0.66, 9, 1, false, -Math.PI * 0.62, Math.PI * 1.24), mat); seg.rotation.y = Math.PI; seg.position.y = -R * 0.31; seg.userData.gkOwn = 1; piv.add(seg);
        for (let k = 0; k < 3; k++) { const s = spike(mat, R * 0.22, R * (0.7 + Math.random() * 0.3), new T.Vector3((k - 1) * w * 0.7, -R * 0.4, -w * 0.5), new T.Vector3((k - 1) * 0.8, -0.3, -1)); piv.add(s); }
        mane.push(piv); parent = piv; }
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) sp(s * (1.4 + k * 0.3), -0.1 - k * 0.15, 1.6 + k * 0.4, 0.35, 0.3, -1.2); }
    // brows (none in SS3), in the hair colour, just above the eyes
    const eb = st.res[1].list.length > 6 ? st.res[1].box : null; const brows = [];
    if (!F.nobrow && eb) for (const s of [-1, 1]) { const b = new T.Mesh(new T.BoxGeometry(R * 0.36, R * 0.06, R * 0.06), mat); b.position.set(cx + s * Math.max(0.05, (eb.max.x - eb.min.x) / 2 * 0.72), eb.max.y + R * 0.14, eb.max.z + 0.012); b.rotation.z = s * (form ? -0.28 : -0.12); b.userData.gkOwn = 1; g.add(b); brows.push(b); }
    return { g, mat, spikes, mane, cap, brows, R, C, form };
  }
  // show / hide the baked hair (vertices collapsed in place, restored exactly), recolour the eyes
  function bakedHair(model, show) { g3hairShow(model, show); const st = model.parts.gkHair0; if (!st) return; const L = st.res[0].list; if (!L.length) return; const done = new Set();
    for (const [o, i] of L) { const pa = o.geometry.attributes.position; if (!o.userData.gkPos) o.userData.gkPos = pa.array.slice(); const src = o.userData.gkPos;
      if (show) pa.setXYZ(i, src[i * 3], src[i * 3 + 1], src[i * 3 + 2]); else pa.setXYZ(i, 0, 0.02, 0); done.add(pa); }
    for (const pa of done) pa.needsUpdate = true; for (const o of st.outl) o.visible = show; }
  function eyes(model, hexCol) { const st = model.parts.gkHair0; if (!st) return; const L = st.res[1].list; const done = new Set(); const c = hexCol != null ? new T.Color(hexCol) : null;
    for (const [o, i] of L) { const ca = o.geometry.attributes.color; if (!o.userData.gkCol) o.userData.gkCol = ca.array.slice(); const s = o.userData.gkCol; if (c) ca.setXYZ(i, c.r, c.g, c.b); else ca.setXYZ(i, s[i * 3], s[i * 3 + 1], s[i * 3 + 2]); done.add(ca); }
    for (const ca of done) ca.needsUpdate = true; }
  function hairTint(model, hexCol) { const st = model.parts.gkHair0; if (!st) return; const L = st.res[0].list; const done = new Set(); const c = hexCol != null ? new T.Color(hexCol) : null;
    for (const [o, i] of L) { const ca = o.geometry.attributes.color; if (!o.userData.gkCol) o.userData.gkCol = ca.array.slice(); const s = o.userData.gkCol; if (c) ca.setXYZ(i, c.r, c.g, c.b); else ca.setXYZ(i, s[i * 3], s[i * 3 + 1], s[i * 3 + 2]); done.add(ca); }
    for (const ca of done) ca.needsUpdate = true; }
  return { scan, build, bakedHair, eyes, hairTint, g3hairShow };
}

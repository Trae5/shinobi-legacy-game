// v1.121 MAP FIX (rg): ground materials for the open world. Procedural canvas textures (no image files): a grass/soil detail
// layer for every terrain chunk + the classic hub ground, cut-stone paving for village streets, packed dirt + gravel with wheel
// ruts for the roads between villages. All tile, all have mipmaps + anisotropic filtering (the far ground no longer shimmers
// into moire stripes). Colour comes from the vertex colours / per-street tint; the textures carry light-grey detail only.
let T = null, ANISO = 4;
export function groundInit(THREE, renderer) { T = THREE; try { ANISO = Math.min(8, renderer && renderer.capabilities ? renderer.capabilities.getMaxAnisotropy() : 4) || 4; } catch (e) { ANISO = 4; } }
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function canvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
// tileable value noise into a Float32Array (n x n), period p cells
function vnoise(n, p, seed) { const r = rng(seed), g = new Float32Array(p * p); for (let i = 0; i < g.length; i++) g[i] = r(); const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = x / n * p, fy = y / n * p, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy; const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = g[(iy % p) * p + ix % p], b = g[(iy % p) * p + (ix + 1) % p], c = g[((iy + 1) % p) * p + ix % p], d = g[((iy + 1) % p) * p + (ix + 1) % p]; out[y * n + x] = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy; } return out; }
function toTex(c, rep = 1) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = ANISO; t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.needsUpdate = true; if (rep !== 1) t.repeat.set(rep, rep); return t; }
const cache = {};
// grass / soil detail: mean ~0.92 so the vertex colours keep their brightness
export function grassTex() { if (cache.grass) return cache.grass; const n = 256, c = canvas(n), x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data;
  const a = vnoise(n, 8, 11), b = vnoise(n, 32, 12), e = vnoise(n, 64, 13);
  for (let i = 0; i < n * n; i++) { const v = 0.86 + 0.07 * a[i] + 0.06 * b[i] + 0.05 * e[i]; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.min(255, v * 255); d[i * 4 + 1] = Math.min(255, v * 258); d[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); const r = rng(5); // short blade strokes + a few soil specks
  for (let k = 0; k < 1400; k++) { const px = r() * n, py = r() * n, l = 2 + r() * 4, s = r(); x.strokeStyle = s < 0.5 ? 'rgba(255,255,240,0.22)' : 'rgba(40,60,30,0.16)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 2, py - l); x.stroke();
    if (px < 3 || py < 6 || px > n - 3) { /* strokes are short; edges wrap visually */ } }
  for (let k = 0; k < 260; k++) { x.fillStyle = 'rgba(70,55,35,0.18)'; x.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 2); }
  return cache.grass = toTex(c); }
// cut-stone paving: staggered courses of flagstones with mortar joints, darker curb stones along both edges (u = 0 and 1)
export function stoneTex(curbs = true) { const ck = curbs ? 'stone' : 'stoneP'; if (cache[ck]) return cache[ck]; const n = 256, c = canvas(n), x = c.getContext('2d'); const r = rng(21);
  x.fillStyle = '#8c877e'; x.fillRect(0, 0, n, n); const rows = 8, rh = n / rows;
  for (let j = 0; j < rows; j++) { let u = (j % 2) * 18 + r() * 10 - 30; while (u < n) { const w = 34 + r() * 30; const sh = 196 + r() * 40 | 0, tint = r() * 10 - 5 | 0; x.fillStyle = `rgb(${sh + tint},${sh},${sh - 6 - tint})`;
      x.fillRect(u + 2, j * rh + 2, w - 3, rh - 3); x.fillStyle = 'rgba(255,255,255,0.10)'; x.fillRect(u + 2, j * rh + 2, w - 3, 2); x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(u + 2, j * rh + rh - 4, w - 3, 2);
      for (let s = 0; s < 6; s++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,36,30'},0.07)`; x.fillRect(u + 3 + r() * (w - 8), j * rh + 3 + r() * (rh - 8), 2 + r() * 5, 1 + r() * 3); } u += w; } }
  // wrap the courses that ran over the right edge onto the left
  const im = x.getImageData(0, 0, n, n); x.putImageData(im, 0, 0);
  if (!curbs) return cache[ck] = toTex(c);
  const curb = 14; x.fillStyle = '#77736c'; x.fillRect(0, 0, curb, n); x.fillRect(n - curb, 0, curb, n);
  for (let j = 0; j < n; j += 22) { x.fillStyle = '#a19c92'; x.fillRect(1, j + 1, curb - 3, 20); x.fillRect(n - curb + 2, j + 1, curb - 3, 20); }
  return cache[ck] = toTex(c); }
// packed dirt + gravel: two worn wheel ruts, a grassy crown in the middle, ragged darker shoulders
export function dirtTex() { if (cache.dirt) return cache.dirt; const n = 256, c = canvas(n), x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data;
  const a = vnoise(n, 16, 31), b = vnoise(n, 64, 32), e = vnoise(n, 4, 33);
  for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) { const i = py * n + px, u = px / n; const rut = Math.exp(-((u - 0.3) ** 2) / 0.0035) + Math.exp(-((u - 0.7) ** 2) / 0.0035);
    const crown = Math.exp(-((u - 0.5) ** 2) / 0.004) * (0.4 + 0.6 * e[i]); const shoulder = Math.max(0, 1 - Math.min(u, 1 - u) / (0.1 + 0.05 * a[i]));
    let v = 0.9 + 0.08 * a[i] + 0.07 * b[i] - 0.13 * rut - 0.12 * shoulder; let rr = v, gg = v, bb = v * 0.97; if (crown > 0.25) { gg += 0.05 * crown; rr -= 0.06 * crown; bb -= 0.08 * crown; }
    d[i * 4] = Math.max(0, Math.min(255, rr * 255)); d[i * 4 + 1] = Math.max(0, Math.min(255, gg * 255)); d[i * 4 + 2] = Math.max(0, Math.min(255, bb * 255)); d[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); const r = rng(9);
  for (let k = 0; k < 900; k++) { const g = 150 + r() * 100 | 0; x.fillStyle = `rgba(${g},${g - 6},${g - 14},${0.35 + r() * 0.3})`; const s = 1 + r() * 2.2; x.fillRect(r() * n, r() * n, s, s); } // gravel
  for (let k = 0; k < 300; k++) { x.fillStyle = 'rgba(50,40,28,0.25)'; x.fillRect(r() * n, r() * n, 1.5, 1.5); }
  return cache.dirt = toTex(c); }
// a toon material that samples one of the textures; decals (roads, plazas) get polygonOffset so they never z-fight the ground
export function decalMat(toon, tex, opts = {}) { const m = toon(0xffffff, Object.assign({ vertexColors: true, map: tex, unique: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }, opts)); return m; }
// world-space UVs for any ground geometry (one detail tile every `s` metres)
export function worldUV(geo, s = 7) { const p = geo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / s; uv[i * 2 + 1] = p.getZ(i) / s; } geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); return geo; }
// the terrain material gets the grass detail (one shared material: chunks + hub)
export function applyGroundDetail(mat) { if (!mat || mat.userData.rgDetail) return mat; mat.map = grassTex(); mat.userData.rgDetail = true; mat.needsUpdate = true; return mat; }

// v1.120.9 PERFORMANCE: graphics levels + Auto quality (Trae, Nov 11: "game feels a bit laggy for my friend" — a MacBook).
// Settings → Graphics: Auto / Low / Medium / High. High is exactly the look before this pass. The build stays two-way (game.quality
// 'high' | 'low', which decides outlines, shadow maps and props at scene build); Medium and the Auto steps are live knobs on top:
// pixel-ratio cap, sun shadow map size (or off), grass density + cell culling, view/fog distance on PC, character culling, particles.
// Auto starts from the device (phones Low, Retina/weak GPUs Medium, else High), then watches the frame rate: under ~45 fps for 3 s it
// steps down one tier, above ~58 fps for a while it tries one tier up (slowly, and gives up on a tier that keeps failing).
// Its last tier is kept in settings.autoLvl (additive) so the next session starts there. Debug: SL.perf (level, tier, hist).
import * as THREE from 'three';
// tier 0 is Auto's extra "lowest" step (Low knobs at 0.75 resolution); tiers 1..3 are Low / Medium / High.
const T = [
  { id: 'low', pr: 0.75, shadow: 0, every: 1, grass: 0.3, view: 520, chars: 55, fx: 0.5, frus: 1 },
  { id: 'low', pr: 1, shadow: 0, every: 1, grass: 0.35, view: 650, chars: 60, fx: 0.5, frus: 1 },
  { id: 'medium', pr: 1.25, shadow: 1024, every: 2, grass: 0.65, view: 1000, chars: 85, fx: 0.75, frus: 1 },
  { id: 'high', pr: 2, shadow: 2048, every: 1, grass: 1, view: 0, chars: 0, fx: 1, frus: 0 },
];
const NAME = { low: 'Low', medium: 'Medium', high: 'High' };
const TIER_OF = { low: 1, medium: 2, high: 3 };
function gpuString(r) { try { const gl = r.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || ''); } catch (e) { return ''; } }
const WEAK = /intel|swiftshader|llvmpipe|software|mali|adreno|powervr|microsoft basic|radeon\(tm\) (r[2-7]|vega [3-8])|uhd|hd graphics/i;
// the tier Auto starts on, before any frame is measured: phones Low, Retina / weak GPUs Medium, weak GPU on Retina Low, else High.
// (Safari names every Apple GPU "Apple GPU", Mac or iPhone, so it is not on the weak list; the touch test catches iPhones/iPads.)
export function autoStart(settings, isTouch, gpu = '') {
  if (settings && TIER_OF[settings.autoLvl]) return TIER_OF[settings.autoLvl];
  const dpr = globalThis.devicePixelRatio || 1, cores = navigator.hardwareConcurrency || 4, weak = WEAK.test(gpu) || cores <= 4;
  if (isTouch) return 1; if (weak && dpr >= 2) return 1; if (weak || dpr >= 2) return 2; return 3;
}
// antialias is fixed at renderer creation: only when the session starts on High (exactly as before for High)
export function wantAA(settings, isTouch) { if (isTouch) return false; const q = settings.quality; if (q === 'high') return true; if (q === 'low' || q === 'medium') return false; return autoStart(settings, isTouch) >= 3; }
export function createPerf(app) {
  const { renderer: R, game: g, settings: S0, isTouch } = app; const gpu = gpuString(R);
  const P = { mode: 'auto', tier: 3, level: 'high', gpu, hist: [] };
  let sc = null, suns = [], ow = null, gBase = null, frus = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere(new THREE.Vector3(), 2.2), culled = new WeakSet();
  let frame = 0, holdT = 4, lowT = 0, highT = 0, winN = 0, winT = 0, last = 0, fails = [0, 0, 0, 0], compiled = null, saveT = 0;
  const knobs = () => T[P.tier];
  // Auto's tier is written straight into the stored settings (no settings event, never touches unsaved Settings-panel edits)
  const persist = () => { for (const st of [globalThis.localStorage, globalThis.sessionStorage]) { try { const raw = st.getItem('shinobi_legacy_settings_v1'); if (!raw) continue; const o = JSON.parse(raw); o.autoLvl = S0.autoLvl; st.setItem('shinobi_legacy_settings_v1', JSON.stringify(o)); return; } catch (e) {} } };
  P.prCap = () => { const k = knobs(); return k.pr; };
  P.label = () => (P.mode === 'auto' ? 'Auto · ' : '') + NAME[P.level];
  function bindScene() { sc = g.scene; suns = []; sc.traverse(o => { if (o.isDirectionalLight && o.castShadow) suns.push(o); }); gBase = null; ow = null; compiled = null; holdT = Math.max(holdT, 4); applyLive(true); }
  function setShadow(k) { for (const l of suns) { const on = k.shadow > 0; if (l.castShadow !== on) l.castShadow = on; if (on && l.shadow.mapSize.x !== k.shadow) { l.shadow.mapSize.set(k.shadow, k.shadow); if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } } }
    R.shadowMap.autoUpdate = k.every <= 1; if (k.every > 1) R.shadowMap.needsUpdate = true; }
  function setGrass(k, force) { const gr = ow && ow.grass; if (!gr) return; if (!gBase) gBase = { dens: gr.dens }; const d = gBase.dens * k.grass; if (Math.abs(gr.dens - d) < 1e-6 && !force) return;
    gr.dens = d; for (const im of gr.cells.values()) if (im) { gr.root.remove(im); im.dispose(); } gr.cells.clear(); gr.queue = []; gr.cx = 1e9; gr.cz = 1e9; }
  function applyLive(force) { const k = knobs(); P.level = k.id; setShadow(k); setGrass(k, false); g.charCull = k.chars || 0; if (g.fx) g.fx.scale = k.fx;
    const want = Math.min(globalThis.devicePixelRatio || 1, k.pr) * (S0.resScale || 1); if (force !== 'nopr' && Math.abs(R.getPixelRatio() - want) > 1e-3) { R.setPixelRatio(want); R.setSize(innerWidth, innerHeight, false); } }
  function setTier(t, why) { t = Math.max(P.mode === 'auto' ? 0 : 1, Math.min(P.mode === 'auto' && isTouch ? 2 : 3, t)); if (t === P.tier) return; P.hist.push({ at: Math.round(performance.now() / 100) / 10, from: P.tier, to: t, why }); if (P.hist.length > 20) P.hist.shift();
    P.tier = t; holdT = 4; lowT = 0; highT = 0; applyLive(); if (P.mode === 'auto') { S0.autoLvl = T[t].id; saveT = 2; } }
  P.setMode = (m) => { m = TIER_OF[m] ? m : 'auto'; const changed = m !== P.mode; P.mode = m; if (m === 'auto') { if (changed || !P.started) P.tier = autoStart(S0, isTouch, gpu); } else P.tier = TIER_OF[m]; P.started = true; if (sc) applyLive(); else P.level = T[P.tier].id; };
  P.setMode(S0.quality);
  // per frame, after game.update and before render: view distance, chunk + character culling, shadow cadence, Auto, shader warm-up
  P.frame = (dt) => {
    if (g.scene !== sc) bindScene(); frame++; const k = knobs();
    if (!ow && g.ow && g.ow.w) { ow = g.ow.w; setGrass(k, false); }
    if (k.every > 1 && frame % k.every === 0) R.shadowMap.needsUpdate = true;
    const cam = g.camera; pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frus.setFromProjectionMatrix(pm);
    g.perfVis = k.frus ? (p) => { sph.center.set(p.x, p.y + 1, p.z); return frus.intersectsSphere(sph); } : null;
    // grass cells: real bounding spheres so cells behind the camera are skipped (same picture on every tier)
    if (ow && ow.grass) for (const im of ow.grass.cells.values()) if (im && !culled.has(im)) { culled.add(im); try { im.computeBoundingSphere(); im.boundingSphere.radius += 1.5; im.frustumCulled = true; } catch (e) {} }
    // PC open world: view distance per tier (High keeps the whole world in view, exactly as before)
    if (k.view && ow && !ow.mobile && sc.fog) { const V = k.view; if (sc.fog.far > V) { sc.fog.far = V; sc.fog.near = Math.min(sc.fog.near, V * 0.4); } if (cam.far > V + 200) { cam.far = V + 200; cam.updateProjectionMatrix(); }
      if (g.player && (frame & 7) === 0) { const px = g.player.pos.x, pz = g.player.pos.z, lim = (V + 150) ** 2; for (const c of ow.chunks.values()) { const cx = -ow.H + (c.i + 0.5) * ow.CH - px, cz = -ow.H + (c.j + 0.5) * ow.CH - pz; c.grp.visible = cx * cx + cz * cz < lim; }
        for (const m of ow.landmarkObjs || []) m.visible = Math.hypot(m.userData.lmk[0] - px, m.userData.lmk[1] - pz) < V + 250; } }
    else if (!k.view && ow && !ow.mobile && P._cut) { for (const c of ow.chunks.values()) c.grp.visible = true; for (const m of ow.landmarkObjs || []) m.visible = true; }
    P._cut = !!(k.view && ow && !ow.mobile);
    // shader warm-up: once the world is streamed in, compile every material up front (no hitch the first time a thing comes into view)
    if (ow && ow.ready && compiled !== sc) { compiled = sc; try { (R.compileAsync ? R.compileAsync(sc, cam) : Promise.resolve(R.compile(sc, cam))).catch(() => {}); } catch (e) {} }
    if (saveT > 0 && (saveT -= dt) <= 0) persist();
    // warm the big lazy chunks (beast + armor-spirit kits) in idle time on PC, so the first transform doesn't hitch on a download + parse
    if (!P.pre && ow && ow.ready && !isTouch && (P.preT = (P.preT || 0) + dt) > 6) { P.pre = 1; try { for (const f of ['bx.js', 'sux.js']) { const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = new URL(f + new URL(import.meta.url).search, import.meta.url).href; document.head.append(l); } } catch (e) {} }
    // ---- Auto ----
    const now = performance.now(), d = last ? now - last : 16.7; last = now;
    if (P.mode !== 'auto' || !app.playing || app.menuOpen || document.hidden || d > 400) { winN = 0; winT = 0; return; }
    if (holdT > 0) { holdT -= d / 1000; return; }
    winN++; winT += d; if (winT < 500) return; const fps = winN * 1000 / winT; P.fps = Math.round(fps); const w = winT / 1000; winN = 0; winT = 0;
    if (fps < 45) { lowT += w; highT = 0; } else if (fps > 58) { highT += w; lowT = 0; } else { lowT = Math.max(0, lowT - w); highT = 0; }
    if (lowT >= 3 && P.tier > 0) { fails[P.tier]++; setTier(P.tier - 1, Math.round(fps) + ' fps'); }
    else if (P.tier < (isTouch ? 2 : 3) && fails[P.tier + 1] < 2 && highT >= 12 + 12 * fails[P.tier + 1]) setTier(P.tier + 1, Math.round(fps) + ' fps');
  };
  return P;
}

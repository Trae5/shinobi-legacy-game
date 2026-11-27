// shared helpers for the four outer villages (each village chunk bundles its own copy; ~2 KB)
import * as SB from './setback.js'; // v1.121 MAP FIX (rg) HOOK
import { bdReserve } from '../bd/sites.js'; // v1.120.12 academy / hospital / armory footprints
export function setup(ctx) {
  const { site, rng } = ctx; const [cx, cz] = site.c; const rnd = rng(cx * 7 + cz * 13 + 99); const foot = [];
  const W = (lx, lz) => [cx + lx, cz + lz]; // local -> world
  const api = {
    cx, cz, rnd, foot, W, pick: a => a[Math.floor(rnd() * a.length)],
    reserve(lx, lz, r) { foot.push([lx, lz, r]); }, free(lx, lz, r) { return !foot.some(([a, b, c]) => Math.hypot(lx - a, lz - b) < c + r); },
    y(lx, lz) { return ctx.ground(cx + lx, cz + lz); },
    g(lx, lz, ry = 0, y = 0) { return ctx.gb(cx + lx, cz + lz).at(cx + lx, y, cz + lz, ry); }, gl(lx, lz, ry = 0, y = 0) { return ctx.glow(cx + lx, cz + lz).at(cx + lx, y, cz + lz, ry); },
    col(lx, lz, o) { ctx.col(Object.assign({ x: cx + lx, z: cz + lz }, o)); },
    // a ring wall (stone rampart, palisade...) around the village with gaps at the given bearings (radians, 0 = +x, PI/2 = +z)
    ringWall(R, h, th, gaps, part, step = 7) { const N = Math.ceil(2 * Math.PI * R / step); const out = [];
      for (let k = 0; k < N; k++) { const a = (k + 0.5) / N * Math.PI * 2; if (gaps.some(g => Math.abs(Math.atan2(Math.sin(a - g.a), Math.cos(a - g.a))) < g.w / R)) continue;
        const lx = Math.cos(a) * R, lz = Math.sin(a) * R, len = 2 * Math.PI * R / N + 0.12, yaw = Math.atan2(Math.cos(a), -Math.sin(a)) + Math.PI / 2; const y = api.y(lx, lz);
        part(api.g(lx, lz, -a), api.gl(lx, lz, -a), y, len, k, a); api.col(lx, lz, { hw: th / 2 + 0.2, hd: len / 2, rot: -a }); out.push([lx, lz, a]); }
      return out; },
    // streets: radial avenues + ring roads (ribbons), returns a predicate onStreet(lx, lz, pad)
    streets(rad, rings, w, col, edge, rMin = 0, rMax = 170) { const segs = [];
      for (const a of rad) segs.push([[Math.cos(a) * rMin, Math.sin(a) * rMin], [Math.cos(a) * rMax, Math.sin(a) * rMax], w]);
      for (const r of rings) { const N = Math.ceil(2 * Math.PI * r / 10); for (let k = 0; k < N; k++) { const a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2; segs.push([[Math.cos(a0) * r, Math.sin(a0) * r], [Math.cos(a1) * r, Math.sin(a1) * r], w * 0.8]); } }
      for (const [a, b, ww] of segs) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 9)); for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n; const x0 = a[0] + (b[0] - a[0]) * t0, z0 = a[1] + (b[1] - a[1]) * t0, x1 = a[0] + (b[0] - a[0]) * t1, z1 = a[1] + (b[1] - a[1]) * t1;
        const g = ctx.gb(cx + (x0 + x1) / 2, cz + (z0 + z1) / 2).at(0, 0, 0); const p0 = [cx + x0, api.y(x0, z0), cz + z0], p1 = [cx + x1, api.y(x1, z1), cz + z1]; g.ribbon([p0, p1], ww + 0.5, edge, 0.06); g.ribbon([p0, p1], ww, col, 0.085); } }
      api.segs = segs; if (ctx.world) ctx.world.streets = (ctx.world.streets || []).concat(segs.map(([a, b, ww]) => [[[cx + a[0], cz + a[1]], [cx + b[0], cz + b[1]]], ww])); /* v1.121 MAP FIX (rg) HOOK */ return (lx, lz, pad) => segs.some(([a, b, ww]) => segDist(lx, lz, a[0], a[1], b[0], b[1]) < ww + pad); },
    // buildings along every street segment, facing it
    wsegs() { return api._ws || (api._ws = api.segs.map(([a, b, ww]) => [[cx + a[0], cz + a[1]], [cx + b[0], cz + b[1]], ww]).concat(SB.roadSegs(ctx.D.HGT))); }, // v1.121 MAP FIX (rg) HOOK
    fillStreets(onStreet, inside, make, setback = 1.5) { let n = 0; bdReserve(ctx.id, api.reserve); /* v1.120.12: houses flow around the village buildings */ for (const [a, b, w] of api.segs) { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L; if (L < 9) continue;
      for (const side of [-1, 1]) { let t = 2; while (t < L - 2) { const lw = 6.5 + rnd() * 6, ld = 6.5 + rnd() * 5; const tm = t + lw / 2; if (tm > L) break; const nx = -uz * side, nz = ux * side, set = w + setback + ld / 2;
          const lx = a[0] + ux * tm + nx * set, lz = a[1] + uz * tm + nz * set, rr = Math.max(lw, ld) * 0.62; if (inside(lx, lz, rr) && api.free(lx, lz, rr) && !onStreet(lx, lz, rr * 0.7)) { const yaw = Math.atan2(-nx, -nz); const p = SB.setBack(api.wsegs(), cx + lx, cz + lz, nx, nz, lw / 2, ld / 2, yaw, SB.AWN, (px, pz) => inside(px - cx, pz - cz, rr) && api.free(px - cx, pz - cz, rr)); if (!p) { t += 2.5; continue; } const r2 = make(p[0] - cx, p[1] - cz, yaw, lw, ld); /* v1.121 MAP FIX (rg) HOOK: setback (ow/setback.js) */ if (r2) { api.reserve(lx, lz, r2); n++; t += lw + 1 + rnd() * 2; continue; } } t += 2.5; } } } return n; },
  };
  return api;
}
export function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L ? ((px - ax) * dx + (pz - az) * dz) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(px - ax - dx * t, pz - az - dz * t); }

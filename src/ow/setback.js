// v1.121 MAP FIX (rg): building setbacks (Trae, Nov 11: "houses in the way of the path, scoot it over a bit", "some of the buildings
// at crossings on top of the road, check the whole map"). A building's wall rect must sit >= WALL_GAP off the paved edge of every street,
// and its roof eaves / shop awnings must not hang over the paving. Used by the street-front placers (ow/v_leaf.js, ow/vcommon.js) and by
// the audit (test/_rgsetback.mjs). Streets are [[ax, az], [bx, bz], halfWidth]; the paved edge is halfWidth + EDGE (the ribbon's skirt).
export const EDGE = 0.5, WALL_GAP = 1.5, EAVE = 1.1, AWN = 1.8, EAVE_GAP = 0.3;
// distance from segment ab to the rect (centre x, z; half sizes hw (local x) / hd (local z); rotation rot about y, THREE convention)
export function rectSegDist(x, z, hw, hd, rot, ax, az, bx, bz) { const c = Math.cos(rot), s = Math.sin(rot);
  const loc = (px, pz) => { const dx = px - x, dz = pz - z; return [dx * c - dz * s, dx * s + dz * c]; };
  const [lax, laz] = loc(ax, az), [lbx, lbz] = loc(bx, bz); const L = Math.hypot(lbx - lax, lbz - laz), n = Math.max(1, Math.ceil(L / 0.25)); let best = 1e9;
  for (let k = 0; k <= n; k++) { const t = k / n, px = lax + (lbx - lax) * t, pz = laz + (lbz - laz) * t; const qx = Math.max(0, Math.abs(px) - hw), qz = Math.max(0, Math.abs(pz) - hd); const d = Math.hypot(qx, qz); if (d < best) best = d; if (best === 0) break; }
  return best; }
function segPt(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L ? ((px - ax) * dx + (pz - az) * dz) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(px - ax - dx * t, pz - az - dz * t); }
// worst shortfall (m) of a building against the streets: <= 0 means it clears them all. front = how far the front overhang reaches (awnings)
export function shortfall(segs, x, z, hw, hd, rot, front = EAVE, gap = WALL_GAP) { let worst = -1e9; const R0 = Math.hypot(hw, hd) + Math.max(EAVE, front) + 2;
  for (const sg of segs) { const a = sg[0], b = sg[1], w = sg[2] + EDGE; if (segPt(x, z, a[0], a[1], b[0], b[1]) > R0 + w + gap) continue;
    const s1 = w + gap - rectSegDist(x, z, hw, hd, rot, a[0], a[1], b[0], b[1]); const ov = Math.max(EAVE, front); const s2 = w + EAVE_GAP - rectSegDist(x, z, hw + EAVE, hd + ov, rot, a[0], a[1], b[0], b[1]);
    worst = Math.max(worst, s1, s2); } return worst; }
// slide a building back along (nx, nz) (away from its street) until it clears every street; null when 6 m is not enough
export function setBack(segs, x, z, nx, nz, hw, hd, rot, front, ok) { for (let k = 0; k <= 12; k++) { const px = x + nx * k * 0.5, pz = z + nz * k * 0.5; if (shortfall(segs, px, pz, hw, hd, rot, front) <= 0 && (!ok || ok(px, pz))) return [px, pz]; } return null; }
// the world roads as street segments (world coords), cached; the village placers test against these too (roads run in through the gates)
let RS = null; export function roadSegs(HG) { if (RS && RS.n === HG.roadLines.length) return RS.s; const s = []; for (const rd of HG.roadLines) for (let i = 0; i < rd.p.length - 1; i++) s.push([rd.p[i], rd.p[i + 1], rd.w]); if (s.length) RS = { n: HG.roadLines.length, s }; return s; }
// the paved streets of the classic hub area in the open world (ow/v_leaf.js draws them; game/world.js keeps its ring houses off them)
export const HUB_STREETS = [['Hokage Way', [[0, -53], [0, -12.4]], 4.2, 'main'], ['Office Steps', [[0, 12.4], [0, 21]], 4.2, 'main'], ['Plaza West', [[-44, 0], [-12.4, 0]], 3.6, 'main'], ['East Gate Road', [[12.4, 0.6], [30, 2.5], [45, 6]], 3.4, 'st']];
export const HUB_SEGS = []; for (const [, p, w] of HUB_STREETS) for (let i = 0; i < p.length - 1; i++) HUB_SEGS.push([p[i], p[i + 1], w]);

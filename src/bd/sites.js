// v1.120.12 village buildings (Trae, Nov 11 12:08 PM): where each village's Academy, Hospital and Armory stand, plus its Kage office door.
// Village-LOCAL coords [kind, x, z, yaw, w, d] (yaw: the door faces local +z turned by yaw). Chosen by a node probe of every open-world
// village (streets, roads, landmarks, the vx shops/stalls/NPCs, the training districts): every footprint is >= 2 m off the paving.
// The open-world village builders reserve these before houses fill the streets (ow/vcommon.js fillStreets, ow/v_leaf.js).
// Pure data: imported by the main bundle (bd/host.js), the ow chunk and the bd chunk.
export const BD_SITES = {
  leaf: [['academy', -74, -25, 0.0, 30, 16], ['hospital', -141, 23, 3.142, 18, 12], ['armory', -141, -23, 0.0, 15, 10], ['kage', 0, 24.0, 3.142, 0, 0]],
  sand: [['academy', -81.1, -21.7, 1.373, 20, 13], ['hospital', -56.0, -15.0, -1.768, 17, 12], ['armory', -18.8, -25.9, -2.506, 12, 9], ['kage', 0, 14.4, 3.142, 0, 0]],
  mist: [['academy', 18.1, 20.1, -1.356, 22, 14], ['hospital', 14.9, -30.6, -1.599, 17, 12], ['armory', -13.6, 27.9, -2.356, 14, 10], ['kage', 0, 7.8, 0.0, 0, 0]],
  cloud: [['academy', 1.2, -35.0, -3.031, 22, 14], ['hospital', -12.4, 30.6, 1.55, 17, 12], ['armory', 34.8, -12.7, 0.0, 14, 10], ['kage', 0, 16.9, 0.0, 0, 0]],
  stone: [['academy', -16.8, 24.9, 1.516, 22, 14], ['hospital', -22.9, -14.3, -0.077, 17, 12], ['armory', 14.5, 21.6, 2.547, 14, 10], ['kage', 0, 9.9, 0.0, 0, 0]],
};
export const BD_C = { leaf: [0, 0], sand: [-1620, 1460], mist: [1660, 540], cloud: [260, -1880], stone: [-1760, -1120] };
// world-space site: { k, x, z, yaw, w, d, door: [x, z], out: [x, z] (1.6 m outside the door) }
export function bdSite(vid, k) { const c = BD_C[vid], s = (BD_SITES[vid] || []).find(a => a[0] === k); if (!c || !s) return null; const [, lx, lz, yaw, w, d] = s; const x = c[0] + lx, z = c[1] + lz;
  const fx = Math.sin(yaw), fz = Math.cos(yaw), h = d / 2; return { k, vid, x, z, yaw, w, d, door: [x + fx * h, z + fz * h], out: [x + fx * (h + 1.6), z + fz * (h + 1.6)] }; }
export function bdReserve(vid, reserve) { for (const s of BD_SITES[vid] || []) if (s[4]) reserve(s[1], s[2], Math.hypot(s[4], s[5]) / 2 + 2); }

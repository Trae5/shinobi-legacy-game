// v4 spawn points per village: [x, z, yaw] (yaw 0 faces +z: toward the leader's tower and the village landmark)
export const V4_SPAWN = { leaf: [-4, -9, 0.08], sand: [-4, -6, 0.08], mist: [4, -8, -0.5], cloud: [-4, -8, 0.08], stone: [-4, -8, 0.08] };

// 1.2 open world: region spawns (set by src/ow/host.js; null = the classic spawn)
export const SPAWN_HOOK = { fn: null };

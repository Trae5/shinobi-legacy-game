// 1.2 OPEN WORLD lazy chunk entry (site/ow.js): the world builder, geometry kit, and every village builder.
import { World, init as winit } from './world.js';
import leafWorld from './v_leaf.js';
import sandWorld from './v_sand.js';
import { mistWorld, cloudWorld, stoneWorld } from './v_outer.js';
import { mapImage } from './mapimg.js';
import spotsWorld from './v_spots.js'; // 1.2 stage 2a
export const VB = { leaf: leafWorld, sand: sandWorld, mist: mistWorld, cloud: cloudWorld, stone: stoneWorld, spots: spotsWorld };
export function init(deps) { deps.VB = VB; winit(deps); }
export function create(game, mobile) { return new World(game, mobile); }
export { mapImage };

// v1.120.24g WORLD ISOLATION (Trae, Nov 11 8:06 PM): "you can't use naruto stuff on bleach world to get help, and same for bleach and other worlds".
// Every power, item, transform and gear belongs to one world (a tag, default 'naruto'); it only works while that world is the current one.
// Nothing is deleted: switching back restores everything. The Bleach chunk sets WORLD.id on enter/exit; future worlds plug in by id.
import { bus } from './events.js';
export const WORLD = { id: 'naruto' };
export const inWorld = (t) => (t || 'naruto') === WORLD.id;
export const wGate = (t) => inWorld(t) || (bus.emit('toast', { text: '🚫 That belongs to another world', kind: 'warn', quiet: true }), false);

// C11 (Trae, Nov 11 8:42 AM: "if you don't have the ems on, like your eyes on, you can't use susanoo"): every way into Susanoo
// (regular Susanoo and the Nine-Tails Susanoo Fusion: hotbar, key, wheel, touch) needs the eyes switched ON right now (p.eyesOff is the 👁 toggle).
// Eyes ON = the player owns the Eternal Mangekyo (susOwned, checked by can()) AND has switched the eyes on (state.js eyesOn: p.eyesOn === true; never toggled = OFF, Trae 9:13 AM).
// God Mode does NOT bypass it (Trae tests in God Mode, 9:11 AM: "it still lets me use the susanoo even without eyes on" — God Mode was the leak).
// Only the explicit owner tools force it: the God Mode Susanoo force (sus.force) and the owner panel's raise button (which turns the eyes on first).
import { bus } from '../core/events.js';
export const eyesBypass = (p, force) => !!force;
export const eyesReady = (p, force) => !p || eyesBypass(p, force) || p.eyesOn === true;
let saidAt = 0;
export function sayEyesFirst() { const t = Date.now(); if (t - saidAt < 3500) return; saidAt = t; bus.emit('toast', { text: '👁 Activate your eyes first', kind: 'warn', quiet: true }); }

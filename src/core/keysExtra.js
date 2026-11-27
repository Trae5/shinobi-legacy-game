// v1.117 extra keybinds (Trae): kept outside DEFAULT_KEYS so older saved settings pick them up without a migration.
// A default is only given when no other action already uses that key; otherwise it starts unbound (the player can bind it in Controls).
export const EXTRA_KEYS = { shiftside: 'KeyL', eyes: 'KeyO', eyec1: 'Shift+Digit5', eyec2: 'Shift+Digit6', eyec3: 'Shift+Digit7', eyec4: 'Shift+Digit8' }; // v1.120.18 Sharingan copy slots
export const EXTRA_LABELS = { shiftside: 'Shift lock: swap shoulder (left / right)', eyes: 'Toggle eyes (dojutsu on / off)', eyec1: 'Sharingan copy 1', eyec2: 'Sharingan copy 2', eyec3: 'Sharingan copy 3', eyec4: 'Sharingan copy 4' };
export function withExtra(keys) {
  if (!keys) return keys;
  for (const [a, k] of Object.entries(EXTRA_KEYS)) if (!(a in keys)) keys[a] = Object.entries(keys).some(([o, c]) => o !== a && c === k) ? '' : k;
  return keys;
}

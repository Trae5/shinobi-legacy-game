// Minimal event bus so gameplay modules never touch UI directly.
const handlers = new Map();
export const bus = {
  on(evt, fn) { if (!handlers.has(evt)) handlers.set(evt, new Set()); handlers.get(evt).add(fn); return () => handlers.get(evt).delete(fn); },
  emit(evt, data) { const hs = handlers.get(evt); if (hs) for (const fn of [...hs]) { try { fn(data); } catch (e) { console.error(e); } } },
};

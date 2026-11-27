// v1.102 (Trae, Nov 9 10:53 AM: "resets everyone now"): one-time wipe of every save slot on every device.
// Bump SAVE_EPOCH to reset everyone again in a future update. Settings and intro/log flags are kept.
export const SAVE_EPOCH = '2026-11-09-v1.103b';
try {
  const ls = localStorage;
  if (ls.getItem('shinobi_legacy_save_epoch') !== SAVE_EPOCH) {
    const kill = [];
    for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (/^shinobi_legacy_save_v1/.test(k) || k === 'shinobi_legacy_pending_create' || k === 'shinobi_legacy_slot' || k === 'shinobi_legacy_force_roll') kill.push(k); }
    kill.forEach(k => ls.removeItem(k));
    ls.setItem('shinobi_legacy_save_epoch', SAVE_EPOCH);
    if (kill.length) window.__slWiped = kill.length;
  }
} catch (e) {}

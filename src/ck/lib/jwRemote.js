// Jin-Woo remote visuals (bundled into ck_core, lazy): what OTHER players see of a Jin-Woo player.
// MP keys (vx payload, additive):  ks: [[x, z, k], ...] up to 7 deployed shadows, x/z world metres (0.5 m steps),
//   k = 0 infantry · 1 assassin · 2 tank · 3 mage · 4 elite · 5 General Ignar · 6 General Veru · 7 General Vellion
//   kc: 'jw_mon' while Monarch Form is up (crown + dark aura on the player).
// Figures hang off rm.model.root (world → local each frame), so they vanish with the remote player. Procedural only.
const COL = [0x7b4cff, 0x9a6bff, 0x5a3cc0, 0xb48cff, 0xd0b0ff, 0xff2a3c, 0x6cffc0, 0xffc850];
const SC = [1, 0.92, 1.15, 1, 1.22, 1.35, 1.25, 1.6];
let G = null;
function geo(T3) { if (G) return G; G = { body: new T3.CylinderGeometry(0.26, 0.34, 1.3, 8), head: new T3.SphereGeometry(0.22, 10, 8), eye: new T3.SphereGeometry(0.045, 6, 4), crown: new T3.TorusGeometry(0.28, 0.035, 4, 12), ring: new T3.RingGeometry(0.9, 1.25, 28), blade: new T3.BoxGeometry(0.06, 1.1, 0.02) }; return G; }
function figure(D, k) { const T3 = D.T3, g = geo(T3), c = COL[k] || COL[0]; const grp = new T3.Group();
  const ink = new T3.MeshBasicMaterial({ color: 0x0c0814 }); const rim = new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, blending: T3.AdditiveBlending, depthWrite: false });
  const b = new T3.Mesh(g.body, ink); b.position.y = 0.78; grp.add(b); const bs = new T3.Mesh(g.body, rim); bs.position.y = 0.78; bs.scale.setScalar(1.12); grp.add(bs);
  const h = new T3.Mesh(g.head, ink); h.position.y = 1.62; grp.add(h);
  const em = new T3.MeshBasicMaterial({ color: k >= 5 ? c : 0x9fd0ff }); for (const x of [-0.08, 0.08]) { const e = new T3.Mesh(g.eye, em); e.position.set(x, 1.65, 0.19); grp.add(e); }
  if (k >= 4) { const bl = new T3.Mesh(g.blade, new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, blending: T3.AdditiveBlending, depthWrite: false })); bl.position.set(0.42, 0.9, 0.12); bl.rotation.z = 0.25; grp.add(bl); }
  if (k >= 5) { const cr = new T3.Mesh(g.crown, new T3.MeshBasicMaterial({ color: c })); cr.rotation.x = Math.PI / 2; cr.position.y = 2.0; grp.add(cr); }
  grp.scale.setScalar(SC[k] || 1); grp.userData.rim = rim; return grp; }
export function jwRemote(D, rm, v, dt, u) { const root = rm.model.root, T3 = D.T3; u.jw = u.jw || { figs: [], mon: null }; const S = u.jw;
  const list = Array.isArray(v.ks) ? v.ks.slice(0, 7) : [];
  while (S.figs.length > list.length) { const f = S.figs.pop(); root.remove(f.m); }
  const t = performance.now() / 1000; root.updateMatrixWorld(true);
  for (let i = 0; i < list.length; i++) { const [x, z, k0] = list[i]; const k = Math.max(0, Math.min(7, k0 | 0)); let f = S.figs[i];
    if (!f || f.k !== k) { if (f) root.remove(f.m); f = S.figs[i] = { k, m: figure(D, k), wx: x, wz: z }; root.add(f.m); }
    const a = Math.min(1, dt * 6); const px = f.wx, pz = f.wz; f.wx += (x - f.wx) * a; f.wz += (z - f.wz) * a;
    const gy = D.groundAt ? D.groundAt(f.wx, f.wz) : rm.pos.y; const w = new T3.Vector3(f.wx, gy, f.wz); root.worldToLocal(w); f.m.position.copy(w);
    const mv = Math.hypot(f.wx - px, f.wz - pz); if (mv > 1e-3) f.m.rotation.y = Math.atan2(f.wx - px, f.wz - pz) - root.rotation.y;
    f.m.userData.rim.opacity = 0.28 + Math.sin(t * 3 + i) * 0.08; }
  const mon = v.kc === 'jw_mon';
  if (mon && !S.mon) { const g = geo(T3); const m = new T3.Group(); const cr = new T3.Mesh(g.crown, new T3.MeshBasicMaterial({ color: 0xb48cff })); cr.rotation.x = Math.PI / 2; cr.position.y = 2.05; cr.scale.setScalar(1.1); m.add(cr);
    const ring = new T3.Mesh(g.ring, new T3.MeshBasicMaterial({ color: 0x5a20d0, transparent: true, opacity: 0.45, side: T3.DoubleSide, blending: T3.AdditiveBlending, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; ring.scale.setScalar(2.2); m.add(ring); m.userData.ring = ring; root.add(m); S.mon = m; }
  if (!mon && S.mon) { root.remove(S.mon); S.mon = null; }
  if (S.mon) { S.mon.userData.ring.rotation.z += dt * 0.8; S.mon.userData.ring.material.opacity = 0.35 + Math.sin(t * 2) * 0.1; }
}

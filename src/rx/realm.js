// v1.120.24f INNER REALM UPGRADE (Trae, Nov 11 6:21 PM: "can we upgrade the inner realm for all the tailed beast ?").
// A unique mindscape per tailed beast: themed sky, fog, lights, an animated floor shader (rippling water / dunes / lava cracks /
// caustics / moss), ambient particles, set dressing, a torii-style cage gate with an animated seal that burns away when the gate opens,
// the beast's full-size model (the bx.js rigs: fox, sand spirit, flame cat, coral turtle, lava ape, steam horse, slug, beetle,
// ox-octopus, titan) with eyes that glow through the dark, an entrance/exit ripple and a cheap synthesized ambient bed per realm.
// Original art direction, code-built, no copied assets. Lazy chunk on the assets host (assets_site/realm.js), loaded by
// game/innerRealm.js when the realm opens; if it fails to load, the realm falls back to the classic v4 sewer realm.
// Three.js classes and game helpers come in through init() (one three instance).
let D, T, X, LOW = false, BX = null, AU = null, rip = null;
export function init(d) { D = d; T = d.T3; X = d.T4; }
export const ready = () => (BX ? Promise.resolve() : D.loadBx().then(m => { BX = m; }, () => {}));
const A = Math.random;
const C = (c) => new T.Color(c);
function M(g, m, p, s, r) { const o = new T.Mesh(g, m); if (p) o.position.set(p[0], p[1], p[2]); if (s) o.scale.set(s[0], s[1], s[2]); if (r) o.rotation.set(r[0], r[1], r[2]); return o; }
const sg = (n) => LOW ? Math.max(5, n >> 1) : n;
const sph = (r, w = 14, h = 10) => new T.SphereGeometry(r, sg(w), sg(h));
const cyl = (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, sg(n));
const cone = (r, h, n = 8) => new T.ConeGeometry(r, h, sg(n));
const box = (x, y, z) => new T.BoxGeometry(x, y, z);
const add = (o) => ({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, ...o });
function spr(c, s, o = 0.7, fog = true) { const m = new T.Sprite(new T.SpriteMaterial(add({ map: D.softDot(), color: c, opacity: o, fog }))); m.scale.setScalar(s); return m; }
const tm = (c, e = 0.12, o = {}) => D.toon(c, { emissive: C(c).multiplyScalar(e).getHex(), ...o });
function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return new T.CanvasTexture(c); }
const NUM = { onetail: '一', twotails: '二', threetails: '三', fourtails: '四', fivetails: '五', sixtails: '六', seventails: '七', eighttails: '八', ninetails: '九', tentails: '十' };

// ---- themes: one per beast --------------------------------------------------------------------------------------------
// fog [color, near, far] · hemi [sky, ground, intensity] · key light · floor {m: 0 water 1 dunes 2 lava 3 seabed 4 moss, a/b base, c sheen}
// gate {f frame, b bars, g glow} · part {k kind, c color, n count, s size} · props · sky · aud {f drone Hz, n noise filter Hz, ev events}
const TH = {
  ninetails: { bg: 0x0b0403, fog: [0x150604, 16, 92], hemi: [0xffa070, 0x1a0604, 0.85], key: 0xff4a14, floor: { m: 0, a: 0x0e0806, b: 0x2c140a, c: 0xff6a2a }, gate: { f: 0xc8341a, b: 0x1c1618, g: 0xff3a10 }, part: { k: 'drift', c: 0xffa070, n: 170, s: 0.28 }, props: 'sewer', aud: { f: 55, n: 420, ev: 'drip' } },
  onetail: { bg: 0x070b1e, fog: [0x0e142e, 24, 125], hemi: [0x9ab0ff, 0x4a3420, 1.0], key: 0xffd27a, floor: { m: 1, a: 0x5a4428, b: 0xc8a868, c: 0xa8c0ff }, gate: { f: 0xb08850, b: 0x3a2a18, g: 0x5a8aff }, part: { k: 'wind', c: 0xead0a0, n: 300, s: 0.16 }, props: 'desert', sky: 'moon', aud: { f: 41, n: 900, ev: 'wind' } },
  twotails: { bg: 0x03050f, fog: [0x060a1e, 15, 90], hemi: [0x6a8aff, 0x0a0a18, 0.75], key: 0x3a7bff, floor: { m: 0, a: 0x04060e, b: 0x0c1636, c: 0x4a8aff }, gate: { f: 0x14182c, b: 0x101222, g: 0x3a7bff }, part: { k: 'rise', c: 0x5a9aff, n: 220, s: 0.34 }, props: 'flame', aud: { f: 62, n: 1300, ev: 'crackle' } },
  threetails: { bg: 0x03222c, fog: [0x064450, 10, 78], hemi: [0x8af0e8, 0x0c2a30, 1.15], key: 0x4ae8c8, floor: { m: 3, a: 0x2a5a58, b: 0x7aa894, c: 0xb8ffff }, gate: { f: 0x2a7a70, b: 0x1a3e3e, g: 0x4ae8c8 }, part: { k: 'bubble', c: 0xd8ffff, n: 190, s: 0.3 }, props: 'coral', aud: { f: 48, n: 480, ev: 'bubble' } },
  fourtails: { bg: 0x0e0302, fog: [0x2c0904, 13, 85], hemi: [0xff8040, 0x1a0402, 0.85], key: 0xff4010, floor: { m: 2, a: 0x1c110d, b: 0xff5a12, c: 0xffc040 }, gate: { f: 0x2e1a14, b: 0x1a100c, g: 0xff5a10 }, part: { k: 'rise', c: 0xff8a24, n: 240, s: 0.24 }, props: 'lava', aud: { f: 36, n: 300, ev: 'crackle' } },
  fivetails: { bg: 0x2a2e36, fog: [0x9aa2ac, 8, 66], hemi: [0xfff4e8, 0x5a5a62, 1.2], key: 0xfff0dc, floor: { m: 0, a: 0x56666e, b: 0x96a6ae, c: 0xffffff }, gate: { f: 0xece4d4, b: 0x5a5450, g: 0xffe0b0 }, part: { k: 'steam', c: 0xffffff, n: 26 }, props: 'spring', aud: { f: 70, n: 2600, ev: 'hiss' } },
  sixtails: { bg: 0x0a1814, fog: [0x2c4e44, 11, 78], hemi: [0xd8fff0, 0x1a3a30, 1.05], key: 0xbfffd8, floor: { m: 0, a: 0x2a4c40, b: 0x5e9274, c: 0xe8fff4 }, gate: { f: 0x8ab8a0, b: 0x2a3a34, g: 0xbfe8d0 }, part: { k: 'bubble', c: 0xeefff6, n: 130, s: 0.62 }, props: 'slime', aud: { f: 52, n: 700, ev: 'bubble' } },
  seventails: { bg: 0x030a04, fog: [0x0c200e, 11, 80], hemi: [0xa8ff90, 0x0a1408, 0.9], key: 0x7ae06a, floor: { m: 4, a: 0x0e1e0c, b: 0x2e5a1c, c: 0x8ae86a }, gate: { f: 0x4a3218, b: 0x1c1a10, g: 0x7ae06a }, part: { k: 'swarm', c: 0xe0ff70, n: 150, s: 0.32 }, props: 'forest', aud: { f: 60, n: 4000, ev: 'chirp' } },
  eighttails: { bg: 0x07030c, fog: [0x140a20, 13, 92], hemi: [0xc890e8, 0x0a0410, 0.75], key: 0xb070b8, floor: { m: 0, a: 0x030206, b: 0x1c0c26, c: 0xd8a8ff }, gate: { f: 0x3e1c40, b: 0x140a14, g: 0xb070b8 }, part: { k: 'drift', c: 0xb890d0, n: 160, s: 0.36 }, props: 'ink', sky: 'moon2', flash: 1, aud: { f: 44, n: 360, ev: 'wave' } },
  tentails: { bg: 0x05020d, fog: [0x0f0622, 18, 150], hemi: [0xa88aff, 0x0a0414, 0.75], key: 0x8a5ac8, floor: { m: 0, a: 0x04030a, b: 0x160a2a, c: 0xe04858 }, gate: { f: 0x2c1c44, b: 0x120a1c, g: 0x9a6ae0 }, part: { k: 'drift', c: 0xc8a8ff, n: 210, s: 0.3 }, props: 'void', sky: 'eye', aud: { f: 32, n: 220, ev: 'pulse' } },
};
export const THEMES = TH;

// ---- the floor: one shader, five looks ----------------------------------------------------------------------------------
const VS = 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const FS = `uniform float uT,uM,uFn,uFf;uniform vec3 uA,uB,uC,uF,uP,uG,uE;varying vec3 vW;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+1.7;a*=.5;}return s;}
void main(){vec2 p=vW.xz;float t=uT;vec3 V=normalize(uE-vW);float d=length(p-uP.xz);vec3 col;
float w1=fb(p*.16+vec2(t*.05,t*.03)),w2=fb(p*.31-vec2(t*.04,-t*.05));
vec3 N=normalize(vec3((w1-.5)*.5,1.,(w2-.5)*.5));float rp=sin(d*3.-t*5.)*exp(-d*.2)*uP.y;N=normalize(N+vec3((p-uP.xz)/max(d,.01)*rp*.35,0.).xzy);
if(uM<.5){col=mix(uA,uB,smoothstep(.3,.8,w1));float fr=pow(1.-max(dot(N,V),0.),4.);col+=uC*fr*.35;
 vec3 R=reflect(-V,N);vec3 L=normalize(uG-vW);col+=uC*pow(max(dot(R,L),0.),24.)*1.6;col+=uC*.06*smoothstep(.55,.9,fb(p*.6+t*.1));}
else if(uM<1.5){float r=sin(p.x*.22+fb(p*.05)*9.+p.y*.08);col=mix(uA,uB,.5+.5*r);col*=.75+.35*fb(p*1.3);col+=uC*.12*(1.-abs(r))+uC*.5*step(.985,h(floor(p*9.)))*(.5+.5*sin(t*3.+p.x));}
else if(uM<2.5){float c=abs(fb(p*.09+3.)-.5);float k=smoothstep(.05,0.,c);float g=.7+.3*sin(t*1.7+p.x*.2+p.y*.13);col=uA*(.7+.5*fb(p*.8));col=mix(col,uB*g,k)+uC*smoothstep(.16,0.,c)*.25*g;}
else if(uM<3.5){col=mix(uA,uB,fb(p*.2));float ca=pow(abs(sin(p.x*.55+fb(p*.25+t*.15)*6.)*sin(p.y*.55+fb(p*.25-t*.12)*6.)),.6);col+=uC*ca*.22;}
else{col=mix(uA,uB,smoothstep(.25,.75,fb(p*.12)));col*=.8+.4*fb(p*2.);col+=uC*.15*step(.992,h(floor(p*5.)))*(.5+.5*sin(t*4.+p.y));}
col+=uC*.12*rp*(1.-step(.5,uM));
float f=smoothstep(uFn,uFf,length(uE-vW));gl_FragColor=vec4(mix(col,uF,f),1.);
#include <colorspace_fragment>
}`;

// ---- seal art -------------------------------------------------------------------------------------------------------------
function tagTex(id, glow) { return canvas(128, 320, (g, w, h) => { g.fillStyle = '#f1e8cf'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b02020'; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#9a1414'; g.textAlign = 'center'; g.font = 'bold 86px serif'; g.fillText('封', 64, 112); g.font = 'bold 58px serif'; g.fillText(NUM[id] || '印', 64, 196);
  g.fillRect(30, 222, 68, 5); for (let i = 0; i < 5; i++) g.fillRect(36 + (i % 2) * 8, 240 + i * 13, 56 - (i % 2) * 16, 3); }); }
function ringTex(col) { const c = '#' + C(col).getHexString(); return canvas(256, 256, (g) => { g.translate(128, 128); g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 4;
  for (const r of [120, 104, 60]) { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); }
  g.font = 'bold 18px serif'; g.textAlign = 'center'; const glyph = '封印解禁守縛鎮魂'; for (let i = 0; i < 16; i++) { g.save(); g.rotate(i / 16 * Math.PI * 2); g.fillText(glyph[i % 8], 0, -106); g.fillRect(-1.5, -100, 3, 30); g.restore(); }
  g.beginPath(); for (let a = 0; a < Math.PI * 6; a += 0.08) { const r = 6 + a * 2.6; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.lineWidth = 5; g.stroke(); }); }

// ---- the gate: torii frame, iron bars, two doors, seal tag, rotating seal ring --------------------------------------------
function gate(S, th, id, o) { const G = th.gate; const frame = tm(G.f, 0.18), bar = tm(G.b, 0.05, { emissive: C(G.g).multiplyScalar(0.06).getHex() }), dark = tm(0x0c0a0c, 0);
  const g = new T.Group(); S.add(g); const H = 24;
  for (const sx of [-1, 1]) { g.add(M(cyl(1.5, 1.8, H + 6, 14), frame, [sx * 20.6, (H + 6) / 2, 0])); g.add(M(cyl(2.3, 2.3, 1.4, 14), dark, [sx * 20.6, 0.7, 0])); }
  g.add(M(box(50, 1.8, 3), frame, [0, H + 5.6, 0])); g.add(M(box(54, 1.1, 3.6), dark, [0, H + 7, 0]));
  for (const sx of [-1, 1]) g.add(M(box(5, 1.1, 3.6), dark, [sx * 27.6, H + 7.6, 0], null, [0, 0, sx * 0.22]));
  g.add(M(box(44, 1.4, 2), frame, [0, H + 1.2, 0])); g.add(M(box(1.8, 4.2, 1.6), frame, [0, H + 3.4, 0.2]));
  const plq = M(new T.PlaneGeometry(3.2, 3.6), new T.MeshBasicMaterial({ map: canvas(64, 72, (c) => { c.fillStyle = '#120a08'; c.fillRect(0, 0, 64, 72); c.fillStyle = '#e8c070'; c.font = 'bold 40px serif'; c.textAlign = 'center'; c.fillText(NUM[id] || '封', 32, 50); }) }), [0, H + 3.4, 1.05]); g.add(plq);
  const bars = [];
  const B = (parent, x) => { const m = M(cyl(0.3, 0.3, H, 8), bar, [x, H / 2, 0]); parent.add(m); bars.push(m); return m; };
  for (let x = -18.6; x <= -5.5; x += 1.6) B(g, x); for (let x = 5.6; x <= 18.7; x += 1.6) B(g, x);
  g.add(M(box(40, 0.6, 0.7), bar, [0, 0.3, 0]));
  const doors = [];
  for (const sx of [-1, 1]) { const piv = new T.Group(); piv.position.set(sx * 4.8, 0, 0); S.add(piv); for (const dx of [0.8, 2.4, 4.0]) B(piv, -sx * dx);
    for (const y of [3.5, H - 3]) piv.add(M(box(4.8, 0.5, 0.5), bar, [-sx * 2.4, y, 0])); piv.userData.sx = sx; doors.push(piv); }
  const tag = M(new T.PlaneGeometry(1.9, 4.75), new T.MeshBasicMaterial({ map: tagTex(id), transparent: true, fog: false }), [0, 11, 0.45]); S.add(tag);
  const ring = M(new T.PlaneGeometry(10, 10), new T.MeshBasicMaterial(add({ map: ringTex(G.g), color: 0xffffff, opacity: 0.55, side: T.DoubleSide })), [0, 11, 0.38]); S.add(ring);
  const back = spr(G.g, 46, 0.22); back.position.set(0, 12, -9); back.scale.set(60, 30, 1); S.add(back);
  const gl = new X.PointLight(G.g, 40, 34, 1.3); gl.position.set(0, 11, 4); S.add(gl);
  Object.assign(o, { doors, tag, ring, bars, back, gl, gateG: g });
}

// ---- set dressing per realm -----------------------------------------------------------------------------------------------
function props(S, th, o) { const k = th.props, R = (a, b) => a + A() * (b - a); const flick = o.flick, sway = o.sway, bob = o.bob;
  const edge = (f, n, r0 = 30, r1 = 44) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + R(-0.15, 0.15), r = R(r0, r1); f(Math.cos(a) * r, Math.sin(a) * r * 1.1 + 4, i); } };
  if (k === 'sewer') { const wall = tm(0x1a1210, 0.04), pipe = tm(0x2a1c18, 0.06), rust = tm(0x5a2a14, 0.1);
    for (const sx of [-1, 1]) { S.add(M(box(4, 34, 90), wall, [sx * 41, 17, 4])); for (let kk = 0; kk < 3; kk++) S.add(M(cyl(1 - kk * 0.2, 1 - kk * 0.2, 90, 10), kk ? pipe : rust, [sx * (38 - kk * 0.4), 2 + kk * 3.4, 4], null, [Math.PI / 2, 0, 0]));
      for (const z of [-24, -8, 14, 30]) { S.add(M(cyl(0.7, 0.7, 30, 8), pipe, [sx * 37.2, 17, z])); S.add(M(cyl(1.1, 1.1, 0.6, 10), rust, [sx * 37.2, 30, z])); } }
    S.add(M(box(86, 2, 90), wall, [0, 34, 4]));
    for (const z of [-30, -18, 12, 24, 36]) S.add(M(new T.TorusGeometry(38, 1.3, 6, sg(28), Math.PI), wall, [0, 0, z]));
    for (const x of [-22, -9, 9, 22]) S.add(M(cyl(1.4, 1.4, 90, 10), pipe, [x, 31.5, 4], null, [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 14; i++) { const d = spr(0xffb090, 0.5, 0.9); d.position.set(R(-30, 30), R(4, 30), R(-26, 38)); d.userData.drip = R(0, 30); o.drips.push(d); S.add(d); } }
  if (k === 'desert') { const sand = tm(0x9a7a48, 0.08), stone = tm(0x7a6040, 0.06), mk = tm(0x2a4ea8, 0.4);
    edge((x, z) => S.add(M(sph(R(12, 22), 16, 8), sand, [x, -2, z], [1.4, R(0.16, 0.3), 1])), 14, 44, 62);
    for (const [x, z, h, tilt] of [[-26, 22, 9, 0.12], [24, 28, 6, -0.2], [-30, -10, 11, 0], [31, -4, 7, 0.3], [-14, 34, 5, -0.4]]) { const c = M(cyl(1.6, 1.9, h, 10), stone, [x, h / 2 - 0.5, z], null, [0, 0, tilt]); S.add(c); c.add(M(new T.TorusGeometry(1.75, 0.16, 5, 18), mk, [0, h * 0.2, 0], null, [Math.PI / 2, 0, 0])); }
    for (const [x, z] of [[-16, 14], [17, 18]]) { const u = M(sph(2.2, 14, 10), tm(0xb08a5a, 0.1), [x, 2, z], [1, 1.2, 1]); S.add(u); u.add(M(sph(1.3, 12, 8), tm(0xb08a5a, 0.1), [0, 2.4, 0])); u.add(M(new T.TorusGeometry(2.2, 0.18, 5, 20), mk, [0, 0.4, 0], null, [Math.PI / 2, 0, 0])); } }
  if (k === 'flame') { const st = tm(0x1a1c2a, 0.05); for (const sx of [-1, 1]) for (const z of [8, 20, 32]) { S.add(M(cyl(1.4, 0.9, 3, 10), st, [sx * 11, 1.5, z])); S.add(M(cyl(1.6, 1.6, 0.4, 10), st, [sx * 11, 3.1, z]));
      for (let i = 0; i < 3; i++) { const f = spr(i ? 0x3a7bff : 0xbad6ff, i ? 3.2 : 1.6, 0.85); f.position.set(sx * 11, 4.4 + i * 0.6, z); f.userData.fl = A() * 6; f.userData.s = i ? 3.2 : 1.6; flick.push(f); S.add(f); }
      const l = new X.PointLight(0x3a7bff, 14, 16, 1.4); l.position.set(sx * 11, 5, z); S.add(l); }
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const f = spr(0x2a5aff, 9, 0.35); f.position.set(sx * (26 + i * 3), 6 + i, -8 - i * 5); f.userData.fl = A() * 6; f.userData.s = 9; f.scale.set(7, 14, 1); flick.push(f); S.add(f); }
    edge((x, z) => S.add(M(new T.OctahedronGeometry(R(2, 4.5)), tm(0x101424, 0.04), [x, R(0, 1.5), z], [1, R(1.5, 3), 1], [0, R(0, 3), R(-0.2, 0.2)])), 18, 32, 46); }
  if (k === 'coral') { const cols = [0xff7a8a, 0xffa060, 0x5ae0c8, 0xd070ff, 0xffd060];
    edge((x, z, i) => { const c = tm(cols[i % 5], 0.25), g = new T.Group(); g.position.set(x, 0, z); S.add(g);
      if (i % 3 === 0) g.add(M(sph(R(2, 4), 12, 8), c, [0, 1, 0], [1, 0.7, 1])); else for (let b = 0; b < 6; b++) { const hh = R(3, 8); g.add(M(cone(R(0.4, 0.8), hh, 6), c, [R(-2, 2), hh / 2, R(-2, 2)], null, [R(-0.4, 0.4), 0, R(-0.4, 0.4)])); } }, 26, 26, 44);
    for (let i = 0; i < 16; i++) { const kp = M(box(0.5, R(10, 20), 0.12), tm(0x2a8a50, 0.15), [R(-34, 34), 0, R(-28, 38)]); kp.geometry.translate(0, kp.geometry.parameters.height / 2, 0); sway.push(kp); S.add(kp); }
    for (let i = 0; i < 6; i++) { const sh = M(new T.CylinderGeometry(1.5, 7, 46, 12, 1, true), new T.MeshBasicMaterial(add({ color: 0x9affff, opacity: 0.05, side: T.DoubleSide, fog: false })), [R(-26, 26), 23, R(-20, 34)], null, [R(-0.2, 0.2), 0, R(-0.25, 0.25)]); sway.push(sh); S.add(sh); } }
  if (k === 'lava') { const rock = tm(0x24160f, 0.04), hot = new T.MeshBasicMaterial({ color: 0xff6a1a });
    edge((x, z) => S.add(M(new T.IcosahedronGeometry(R(5, 10), 0), rock, [x, R(0, 4), z], [1, R(1, 2.2), 1], [R(0, 3), R(0, 3), 0])), 16, 36, 50);
    for (let i = 0; i < 22; i++) S.add(M(cone(R(0.8, 2.2), R(5, 14), 6), rock, [R(-36, 36), 30, R(-30, 40)], null, [Math.PI, 0, 0]));
    for (let i = 0; i < 9; i++) { const hh = R(2, 7); S.add(M(cone(R(0.8, 1.8), hh, 6), rock, [R(-34, 34), hh / 2, R(-28, 38)])); }
    S.add(M(box(90, 2, 90), rock, [0, 36, 4]));
    for (const [x, z, r] of [[-22, 12, 4], [24, 22, 3], [-12, -20, 5], [20, -16, 3.5]]) { const p = M(new T.CircleGeometry(r, sg(20)), hot, [x, 0.05, z], null, [-Math.PI / 2, 0, 0]); S.add(p); const g = spr(0xff5a10, r * 4, 0.4); g.position.set(x, 1, z); g.userData.fl = A() * 6; g.userData.s = r * 4; flick.push(g); S.add(g); } }
  if (k === 'spring') { const rock = tm(0x5a5a5e, 0.06), wood = tm(0x6a4a32, 0.08);
    edge((x, z) => S.add(M(new T.IcosahedronGeometry(R(2.5, 5), 0), rock, [x, R(0, 1), z], [1.3, R(0.5, 0.9), 1.2], [0, R(0, 3), 0])), 22, 24, 40);
    for (const sx of [-1, 1]) for (const z of [10, 26]) { const l = new T.Group(); l.position.set(sx * 13, 0, z); S.add(l); l.add(M(cyl(0.5, 0.7, 3, 8), rock, [0, 1.5, 0])); l.add(M(box(1.8, 1.6, 1.8), rock, [0, 3.8, 0])); l.add(M(cone(1.8, 1.2, 4), rock, [0, 5.2, 0], null, [0, Math.PI / 4, 0])); const w = spr(0xffc880, 3, 0.9); w.position.set(0, 3.8, 0); l.add(w); }
    for (let i = 0; i < 3; i++) S.add(M(box(14, 0.5, 2), wood, [R(-20, 20), 0.25, R(-28, -18)], null, [0, R(-1, 1), 0])); }
  if (k === 'slime') { const sl = (c) => new T.MeshToonMaterial({ color: c, transparent: true, opacity: 0.72, emissive: C(c).multiplyScalar(0.2) });
    edge((x, z, i) => { const g = new T.Group(); g.position.set(x, 0, z); S.add(g); const m = sl(i % 2 ? 0xbfe8d0 : 0xe0f0a0); for (let b = 0; b < 4; b++) g.add(M(sph(R(1.5, 4)), m, [R(-2, 2), R(0, 4) + b * 1.5, R(-2, 2)])); bob.push(g); }, 20, 26, 42);
    for (let i = 0; i < 12; i++) { const d = M(cone(R(0.5, 1.2), R(3, 8), 8), sl(0xd0f0e0), [R(-30, 30), 30, R(-26, 38)], null, [Math.PI, 0, 0]); S.add(d); }
    S.add(M(box(86, 2, 90), tm(0x1e3a32, 0.05), [0, 32, 4])); }
  if (k === 'forest') { const bark = tm(0x3a2a1a, 0.05), leaf = tm(0x1a3a14, 0.08), leaf2 = tm(0x2a5a1c, 0.1);
    edge((x, z) => { const r = R(2.5, 5); S.add(M(cyl(r * 0.8, r * 1.3, 70, 12), bark, [x, 35, z])); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; S.add(M(cone(r * 0.5, r * 3, 6), bark, [x + Math.cos(a) * r * 1.3, 0.8, z + Math.sin(a) * r * 1.3], null, [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2])); } }, 14, 32, 46);
    for (let i = 0; i < 18; i++) S.add(M(sph(R(10, 18), 12, 8), i % 2 ? leaf : leaf2, [R(-44, 44), R(32, 42), R(-36, 46)], [1, 0.45, 1]));
    for (let i = 0; i < 26; i++) S.add(M(cone(R(0.6, 1.4), R(1, 2.5), 5), leaf2, [R(-34, 34), 0.6, R(-26, 38)]));
    for (let i = 0; i < 5; i++) { const sh = M(new T.CylinderGeometry(1, 5, 44, 10, 1, true), new T.MeshBasicMaterial(add({ color: 0xc8ff8a, opacity: 0.045, side: T.DoubleSide, fog: false })), [R(-24, 24), 22, R(-16, 34)], null, [R(-0.2, 0.2), 0, R(-0.3, 0.3)]); sway.push(sh); S.add(sh); } }
  if (k === 'ink') { const rock = tm(0x2a1a30, 0.06), suck = tm(0x8a5a8a, 0.12);
    edge((x, z, i) => { let px = x, py = -1, pz = z, r = R(1.6, 2.6); const a0 = R(0, 6.3), cu = R(0.18, 0.32); for (let s = 0; s < (LOW ? 8 : 12); s++) { const a = a0 + s * 0.38; px += Math.cos(a) * r * 0.55; pz += Math.sin(a) * r * 0.25; py += r * 0.9 * (1 - s / 16); const m = M(sph(r, 10, 8), rock, [px, py, pz]); S.add(m); if (s % 3 === 1) S.add(M(sph(r * 0.35, 8, 6), suck, [px + Math.cos(a + 1.6) * r * 0.8, py, pz + Math.sin(a + 1.6) * r * 0.8])); r *= 0.88 - cu * 0.05; px += Math.cos(a + 1.6) * cu; } }, LOW ? 7 : 11, 30, 46);
    edge((x, z) => S.add(M(new T.IcosahedronGeometry(R(3, 6), 0), rock, [x, R(-1, 1), z], [1, R(0.6, 1.4), 1], [R(0, 3), R(0, 3), 0])), 10, 40, 56); }
  if (k === 'void') { const bark = tm(0x2a1e38, 0.08), glowM = new T.MeshBasicMaterial({ color: 0xd8b8ff });
    const tr = new T.Group(); tr.position.set(0, 0, -58); S.add(tr); tr.add(M(cyl(8, 16, 110, 14), bark, [0, 50, 0]));
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; tr.add(M(cone(5, 36, 6), bark, [Math.cos(a) * 18, 3, Math.sin(a) * 18], null, [Math.sin(a) * 1.35, 0, -Math.cos(a) * 1.35])); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, b = M(cyl(1.5, 4, 48, 8), bark, [Math.cos(a) * 18, 108, Math.sin(a) * 18], null, [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]); tr.add(b); }
    tr.add(M(sph(13, 16, 12), tm(0x5a2a6a, 0.3), [0, 116, 0], [1, 0.7, 1])); const bud = spr(0xff6a8a, 34, 0.35, false); bud.position.set(0, 116, 0); tr.add(bud);
    for (let i = 0; i < 16; i++) { const r = M(new T.IcosahedronGeometry(R(1, 3.2), 0), bark, [R(-36, 36), R(8, 26), R(-28, 40)], null, [A() * 3, A() * 3, 0]); r.userData.y0 = r.position.y; bob.push(r); S.add(r); }
    for (let i = 0; i < 6; i++) { const ln = M(cyl(0.05, 0.05, 40, 4), glowM, [R(-30, 30), 20, R(-30, 30)]); ln.material = new T.MeshBasicMaterial(add({ color: 0xb890ff, opacity: 0.25 })); S.add(ln); } }
}
function sky(S, th) { if (!th.sky) return; const far = th.sky === 'eye' ? [0, 78, -140] : th.sky === 'moon' ? [-58, 52, -128] : [52, 30, -128];
  const tex = canvas(256, 256, (g) => { g.translate(128, 128); const gr = g.createRadialGradient(0, 0, 10, 0, 0, 124);
    if (th.sky === 'eye') { gr.addColorStop(0, '#ff9aa8'); gr.addColorStop(1, '#b0182c'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 124, 0, 7); g.fill(); g.strokeStyle = '#2a0610'; g.lineWidth = 5; for (const r of [24, 50, 76, 102]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } g.fillStyle = '#2a0610'; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = 38 + (i % 3) * 26; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 6, 0, 7); g.fill(); } }
    else { const c = th.sky === 'moon' ? ['#fffbe8', '#d8d0b0'] : ['#f0d8ff', '#8a5aa8']; gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 124, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(Math.sin(i * 7) * 70, Math.cos(i * 5) * 70, 8 + i * 2, 0, 7); g.fill(); } } });
  const mo = M(new T.CircleGeometry(th.sky === 'eye' ? 34 : 22, 40), new T.MeshBasicMaterial({ map: tex, fog: false, transparent: true }), far); S.add(mo); mo.lookAt(0, 4, 20);
  const h = spr(th.sky === 'eye' ? 0xff3050 : th.sky === 'moon' ? 0xfff0c0 : 0xd8a0ff, th.sky === 'eye' ? 130 : 90, 0.3, false); h.position.set(...far); S.add(h);
  const n = LOW ? 120 : 260, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = A() * Math.PI * 2, e = 0.1 + A() * 1.3, r = 160; pos[i * 3] = Math.cos(a) * Math.cos(e) * r; pos[i * 3 + 1] = Math.sin(e) * r; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; }
  const sg2 = new X.BufferGeometry(); sg2.setAttribute('position', new X.BufferAttribute(pos, 3)); S.add(new X.Points(sg2, new X.PointsMaterial({ color: 0xffffff, size: 0.9, map: D.softDot(), transparent: true, depthWrite: false, fog: false, opacity: 0.85 }))); }

// ---- particles --------------------------------------------------------------------------------------------------------------
function parts(S, th, o) { const P = th.part; if (P.k === 'steam') { for (let i = 0; i < (LOW ? 14 : P.n); i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: D.softDot(), color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 })); s.userData.l = A() * 8; s.userData.x = (A() - 0.5) * 70; s.userData.z = (A() - 0.5) * 60 + 6; S.add(s); o.steam.push(s); } return; }
  const n = LOW ? P.n >> 1 : P.n, pos = new Float32Array(n * 3), sd = new Float32Array(n); for (let i = 0; i < n; i++) { pos[i * 3] = (A() - 0.5) * 76; pos[i * 3 + 1] = A() * 26; pos[i * 3 + 2] = (A() - 0.5) * 70 + 4; sd[i] = A() * 100; }
  const g = new X.BufferGeometry(); g.setAttribute('position', new X.BufferAttribute(pos, 3));
  const pt = new X.Points(g, new X.PointsMaterial(add({ color: P.c, size: P.s, map: D.softDot(), opacity: 0.85 }))); S.add(pt); Object.assign(o, { pp: pos, psd: sd, pg: g, pk: P.k, pts: pt }); }
function partTick(o, dt, t) { if (o.steam.length) { for (const s of o.steam) { const u = s.userData; u.l += dt; const k = (u.l % 8) / 8; s.position.set(u.x + Math.sin(u.l * 0.4) * 2, 0.5 + k * 16, u.z); s.scale.setScalar(5 + k * 14); s.material.opacity = Math.sin(k * Math.PI) * 0.22; } return; }
  if (!o.pp) return; const p = o.pp, sd = o.psd, n = sd.length, k = o.pk;
  for (let i = 0; i < n; i++) { const j = i * 3, s = sd[i];
    if (k === 'rise') { p[j + 1] += dt * (1.2 + (s % 7) * 0.35); p[j] += Math.sin(t * 1.3 + s) * dt * 0.6; if (p[j + 1] > 26) p[j + 1] = 0; }
    else if (k === 'bubble') { p[j + 1] += dt * (1.6 + (s % 5) * 0.4); p[j] += Math.sin(t * 3 + s) * dt * 0.5; if (p[j + 1] > 28) p[j + 1] = 0; }
    else if (k === 'wind') { p[j] += dt * (7 + (s % 6)); p[j + 1] += Math.sin(t * 2 + s) * dt * 0.8; if (p[j] > 40) { p[j] = -40; p[j + 1] = A() * 8; } }
    else if (k === 'swarm') { const a = t * (0.3 + (s % 5) * 0.08) + s; p[j] += Math.cos(a * 1.7) * dt * 1.4; p[j + 1] = 1.5 + (s % 9) + Math.sin(a * 2.3) * 1.2; p[j + 2] += Math.sin(a * 1.3) * dt * 1.4; }
    else { p[j] += Math.sin(t * 0.21 + s) * dt * 0.5; p[j + 1] += Math.sin(t * 0.37 + s * 1.3) * dt * 0.35; p[j + 2] += Math.cos(t * 0.19 + s) * dt * 0.5; } }
  o.pg.attributes.position.needsUpdate = true; if (k === 'swarm') o.pts.material.opacity = 0.6 + Math.sin(t * 7) * 0.25; }

// ---- the beast: the full-size bx rig in a realm-friendly wrapper (poses lie / sit / stand / growl / bump) -----------------------
function beast(id, th) { if (!BX) { const m = D.buildBeast(id); m.root.position.z = m.fox ? -3.5 : -2; return m; }
  const B = BX.buildBx(id, { low: LOW, scale: 1 }); const s = 17 / B.H; B.baseScale = s; B.root.scale.setScalar(s); B.root.position.z = -2;
  for (const e of B.eyes) e.traverse(q => { if (q.material) { q.material = q.material.clone(); q.material.fog = false; } }); for (const g of B.eyeGlows) g.scale.multiplyScalar(1.7);
  const lieK = B.hover || B.spine ? 0.12 : 0.26; let pose = 'lie', bumpT = 0, roarT = 0, kl = 1, ks = 0;
  const api = { root: B.root, eyes: B.eyes, head: B.head, fox: true, br: Math.min(9, 4 + B.H * s * 0.25), bx: B, id, get pose() { return pose; }, setPose(p) { pose = p; }, bump() { bumpT = 1.8; B.attack('claw'); }, get bumping() { return bumpT > 0; },
    animate(dt, t, q = {}) { if (bumpT > 0) bumpT -= dt; const sp = (q.speed || 0) / 4; const tl = pose === 'lie' && sp < 0.05 ? 1 : 0, ts = pose === 'sit' || bumpT > 0 ? 1 : 0; const kk = Math.min(1, dt * 2.4); kl += (tl - kl) * kk; ks += (ts - ks) * kk;
      if (pose === 'growl') { roarT -= dt; if (roarT <= 0) { B.attack('roar'); roarT = 5; } } else roarT = 1;
      B.animate(dt, t, { speed: sp, rage: 0.3 + (q.rage || 0) * 0.7 });
      B.body.position.y -= (kl * lieK + ks * 0.05) * B.H; B.body.rotation.x += kl * 0.06 - ks * 0.22;
      if (B.head) { B.head.rotation.y += Math.max(-0.7, Math.min(0.7, q.lookYaw || 0)) * 0.45; B.head.rotation.x += kl * 0.15; } } };
  api.animate(0.016, 0, {}); return api; }

// ---- ambient audio: a soft drone + filtered noise bed on the music bus, and themed one-shots on the sfx bus -----------------------
function audioOn(th) { audioOff(); const mb = D.getMusicBus && D.getMusicBus(); if (!mb) return; try { const { ctx, musicGain } = mb, now = ctx.currentTime, a = th.aud;
  const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(musicGain); g.gain.setTargetAtTime(0.9, now, 1.2);
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), og = ctx.createGain(); o1.type = 'sine'; o2.type = 'triangle'; o1.frequency.value = a.f; o2.frequency.value = a.f * 1.5 + 0.7; og.gain.value = 0.16; o1.connect(og); o2.connect(og); og.connect(g);
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.11; lg.gain.value = 0.07; lfo.connect(lg).connect(og.gain);
  const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * 0.97 + (A() * 2 - 1) * 0.03; d[i] = b * 6; }
  const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = a.n; const ng = ctx.createGain(); ng.gain.value = 0.22; ns.connect(f).connect(ng).connect(g);
  for (const n of [o1, o2, lfo, ns]) n.start(now); AU = { g, ctx, f, nodes: [o1, o2, lfo, ns], ev: a.ev, n: a.n, next: 1 }; } catch (e) { AU = null; } }
function audioOff() { if (!AU) return; const { g, ctx, nodes } = AU; AU = null; try { g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25); setTimeout(() => { for (const n of nodes) { try { n.stop(); } catch (e) {} } g.disconnect(); }, 1600); } catch (e) {} }
function audioTick(dt, t) { if (!AU) return; const S = D.synth; if (AU.ev === 'wind') AU.f.frequency.setTargetAtTime(AU.n * (0.7 + 0.5 * Math.sin(t * 0.3)), AU.ctx.currentTime, 0.5);
  if ((AU.next -= dt) > 0 || !S) return; const e = AU.ev; AU.next = 0.6 + A() * (e === 'chirp' ? 1.2 : e === 'crackle' ? 0.6 : 2.4);
  if (e === 'drip') S.tone('sine', 1300 + A() * 700, 480, 0.14, 0.05); else if (e === 'bubble') S.tone('sine', 260 + A() * 200, 900, 0.09, 0.04); else if (e === 'crackle') S.noise(0.05, 2600, 1400, 2, 0.05, 'bandpass');
  else if (e === 'chirp') for (let i = 0; i < 3; i++) S.tone('sine', 4200 + A() * 600, 5200, 0.04, 0.025, i * 0.07); else if (e === 'hiss') S.noise(0.9, 4000, 2600, 0.7, 0.03, 'highpass');
  else if (e === 'wave') S.noise(2.4, 320, 110, 0.8, 0.07, 'lowpass'); else if (e === 'pulse') S.tone('sine', 62, 38, 1.4, 0.1); }
function ripple(col, out) { if (!rip) { const st = document.createElement('style'); st.textContent = '#rxRip{position:fixed;inset:0;pointer-events:none;z-index:71;opacity:0;background:radial-gradient(circle at 50% 56%,transparent 0 22%,var(--rc) 23%,transparent 27% 40%,var(--rc) 41%,transparent 44% 58%,var(--rc) 59%,transparent 61%)}#rxRip.go{animation:rxr 1.25s ease-out}#rxRip.out{animation:rxo .5s ease-in}@keyframes rxr{0%{opacity:.95;transform:scale(.15)}100%{opacity:0;transform:scale(2.4)}}@keyframes rxo{0%{opacity:0;transform:scale(2)}100%{opacity:.9;transform:scale(.2)}}';
  document.head.append(st); rip = document.createElement('div'); rip.id = 'rxRip'; document.body.append(rip); }
  rip.style.setProperty('--rc', 'rgba(' + C(col).toArray().map(v => Math.round(v * 255)).join(',') + ',.35)'); rip.className = ''; void rip.offsetWidth; rip.className = out ? 'out' : 'go'; }

// ---- public: build the whole realm into the scene the host made ---------------------------------------------------------------
export function build(id, S, app) { LOW = !!(D.lowGfx && D.lowGfx(app && app.game)); const th = TH[id] || TH.ninetails;
  S.background = C(th.bg); S.fog = new X.Fog(th.fog[0], th.fog[1], th.fog[2]);
  S.add(new X.HemisphereLight(th.hemi[0], th.hemi[1], th.hemi[2]));
  const pt = new X.PointLight(th.key, 60, 52, 1.4); pt.position.set(0, 9, -8); S.add(pt);
  const fill = new X.PointLight(C(th.key).lerp(C(0xffffff), 0.5), 26, 60, 1.2); fill.position.set(0, 10, 24); S.add(fill);
  const o = { id, th, pt, fill, flick: [], sway: [], bob: [], drips: [], steam: [], rings: [], mist: null, t0: 0, burn: [] };
  const F = th.floor, U = { uT: { value: 0 }, uM: { value: F.m }, uFn: { value: th.fog[1] }, uFf: { value: th.fog[2] }, uA: { value: C(F.a) }, uB: { value: C(F.b) }, uC: { value: C(F.c) }, uF: { value: C(th.fog[0]) }, uP: { value: new T.Vector3() }, uG: { value: new T.Vector3(0, 12, -10) }, uE: { value: new T.Vector3() } };
  const floor = M(new T.PlaneGeometry(240, 240), new X.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS }), null, null, [-Math.PI / 2, 0, 0]); S.add(floor); o.U = U;
  if (F.m === 0 || F.m === 3) for (let i = 0; i < 4; i++) { const r = M(new T.RingGeometry(0.6, 0.68, 40), new T.MeshBasicMaterial({ color: F.c, transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false }), [0, 0.03, 0], null, [-Math.PI / 2, 0, 0]); r.userData.ph = i / 4; S.add(r); o.rings.push(r); }
  gate(S, th, id, o); props(S, th, o); sky(S, th); parts(S, th, o);
  const bg = new T.Group(); bg.position.set(0, 0, -14); S.add(bg); const model = beast(id, th); bg.add(model.root);
  for (let i = 0; i < 18; i++) { const e = spr(th.gate.g, 0.6, 0); e.userData.v = new T.Vector3((A() - 0.5) * 3, 2 + A() * 4, 1 + A() * 3); S.add(e); o.burn.push(e); }
  Object.assign(o, { beastG: bg, model, br: model.br, tick: (dt, R, cam) => tick(o, dt, R, cam), act: (on) => { if (on) { o.t0 = 0; audioOn(th); ripple(th.gate.g); } else { audioOff(); ripple(th.gate.g, 1); } } });
  return o; }
const V3 = () => new T.Vector3();
let _v = null;
function tick(o, dt, R, cam) { const t = R.t, th = o.th; _v = _v || V3(); o.t0 += dt;
  // entrance: the camera sweeps down from high over the water toward you while the fog parts
  const k = Math.min(1, o.t0 / 2.2), e = k * k * (3 - 2 * k); if (e < 1 && cam && !R.camOverride) { cam.position.y += (1 - e) * 11; cam.position.z += (1 - e) * 14; cam.lookAt(R.pos.x, 2 + (1 - e) * 6, R.pos.z - (1 - e) * 16); }
  const S = o.beastG.parent; if (S && S.fog) S.fog.far = th.fog[2] * (0.35 + 0.65 * e);
  const U = o.U; U.uT.value = t; U.uP.value.set(R.pos.x, Math.min(1, R.speed / 4) * 0.8 + 0.08, R.pos.z); if (cam) U.uE.value.copy(cam.position); if (S && S.fog) U.uFf.value = S.fog.far;
  const m = o.model; if (m.head) { m.head.getWorldPosition(_v); U.uG.value.copy(_v); }
  // seal: the ring turns and pulses; bars hum; the tag and ring burn away as the gate opens
  const op = R.gateOpen || 0, rage = R.beastPose === 'growl' ? 1 : 0;
  o.ring.rotation.z = t * 0.25; o.ring.visible = op < 1; o.ring.scale.setScalar(1 + op * 2.2); o.ring.material.opacity = (0.4 + Math.sin(t * 2.2) * 0.12 + rage * 0.25) * (1 - op);
  o.back.material.opacity = 0.16 + Math.sin(t * 1.4) * 0.05 + rage * 0.12 + op * 0.2; o.gl.intensity = 30 + Math.sin(t * 2) * 8 + rage * 30 + op * 40;
  if (rage) for (const d of o.doors) d.rotation.y += Math.sin(t * 38 + d.userData.sx) * 0.006;
  if (op > 0 && op < 1) for (const b of o.burn) { const u = b.userData; if (!u.on) { u.on = 1; b.position.set(0, 11, 0.6); b.material.opacity = 0.9; } b.position.addScaledVector(u.v, dt); b.material.opacity = Math.max(0, b.material.opacity - dt * 0.5); b.scale.setScalar(0.8 + A() * 0.6); }
  // scenery life
  for (const f of o.flick) { const s = f.userData.s, q = 0.8 + Math.sin(t * 9 + f.userData.fl) * 0.12 + Math.sin(t * 23 + f.userData.fl * 3) * 0.08; f.scale.set(s * q * 0.75, s * q * (f.scale.y > f.scale.x * 1.4 ? 2 : 1.25), 1); }
  for (let i = 0; i < o.sway.length; i++) o.sway[i].rotation.z = Math.sin(t * 0.6 + i) * 0.08;
  for (let i = 0; i < o.bob.length; i++) { const b = o.bob[i]; if (b.userData.y0 !== undefined) b.position.y = b.userData.y0 + Math.sin(t * 0.5 + i) * 1.2; else b.scale.y = 1 + Math.sin(t * 1.2 + i) * 0.06; }
  for (const d of o.drips) { const u = d.userData; u.drip += dt * 9; d.position.y = 30 - (u.drip % 30); if (u.drip % 30 > 29.7) { d.position.x = (A() - 0.5) * 60; d.position.z = (A() - 0.5) * 60 + 6; } }
  if (th.flash) { const f = (t % 9) > 8.7 ? 1 : 0; o.fill.intensity = 26 + f * 140; if (S) S.background.setHex(f ? 0x2a1840 : th.bg); }
  partTick(o, dt, t); audioTick(dt, t); }

// v1.120.27t Bleach-world HUD: original SVG art (drawn here, no copied assets). Every icon is a 48x48 viewBox string.
const W = (b) => `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${b}</svg>`;
const glow = (id, c) => `<defs><radialGradient id="${id}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>`;
// ability icons; c = the ability's colour, c2 = a light tint
export const ABIL = {
  orb: (c = '#ff3b2f') => W(glow('go', c) + `<path d="M6 40 C14 34 18 30 22 26" stroke="${c}" stroke-width="5" stroke-linecap="round" fill="none" opacity=".55"/><path d="M9 44 C17 37 21 33 24 29" stroke="#ffb27a" stroke-width="2" stroke-linecap="round" fill="none" opacity=".7"/><circle cx="30" cy="20" r="15" fill="url(#go)"/><circle cx="30" cy="20" r="7" fill="#fff6e8"/>`),
  rope: (c = '#ffd34a') => W(`<g fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"><ellipse cx="24" cy="15" rx="15" ry="5"/><ellipse cx="24" cy="24" rx="15" ry="5"/><ellipse cx="24" cy="33" rx="15" ry="5"/></g><path d="M9 15 L9 33 M39 15 L39 33" stroke="#7a5a10" stroke-width="2"/><circle cx="24" cy="24" r="3" fill="#fff3c0"/>`),
  bolt: (c = '#dfe9ff') => W(glow('gb', '#9fc8ff') + `<circle cx="34" cy="14" r="12" fill="url(#gb)"/><path d="M36 6 L24 21 L30 22 L14 42 L20 26 L14 25 Z" fill="${c}" stroke="#6a8cff" stroke-width="1.6" stroke-linejoin="round"/>`),
  step: (c = '#dff3ff') => W(`<g stroke-linecap="round"><path d="M4 18 H22 M2 26 H18 M6 34 H20" stroke="${c}" stroke-width="2.6" opacity=".55"/></g><path d="M26 10 C34 10 38 16 36 22 C35 26 38 30 42 32 L36 38 C30 34 27 30 27 26 C27 22 22 18 20 14 Z" fill="${c}" opacity=".95"/><path d="M28 13 C33 14 35 18 33 22" stroke="#6aa9d8" stroke-width="2" fill="none"/>`),
  flare: (c = '#b9a6ff') => W(glow('gf', c) + `<circle cx="24" cy="24" r="21" fill="url(#gf)"/><g fill="none" stroke="${c}" stroke-width="2.4"><circle cx="24" cy="24" r="9"/><circle cx="24" cy="24" r="15" stroke-dasharray="4 4"/></g><path d="M24 2 V9 M24 39 V46 M2 24 H9 M39 24 H46" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`),
  blade: (c = '#e8e8f0') => W(`<path d="M41 5 L15 31 L12 30 L39 4 Z" fill="${c}" stroke="#20232e" stroke-width="1.2"/><path d="M38 6 L15 29" stroke="#fff" stroke-width="1" opacity=".8"/><rect x="9" y="29" width="11" height="4" rx="1.5" transform="rotate(-45 14.5 31)" fill="#c8a64a"/><path d="M13 33 L6 40" stroke="#1a1a1a" stroke-width="5" stroke-linecap="round"/><path d="M12 34 L7 39" stroke="#b02020" stroke-width="1.6" stroke-dasharray="2 2"/>`),
  proj: (c = '#ff3b2f') => W(`<path d="M8 40 C10 20 24 8 42 6 C30 12 22 22 20 40 Z" fill="${c}" opacity=".9"/><path d="M12 38 C15 22 26 12 38 9" stroke="#fff" stroke-width="2" fill="none" opacity=".85"/><path d="M4 44 C6 30 12 22 18 17" stroke="${c}" stroke-width="2" fill="none" opacity=".45"/>`),
  nova: (c = '#ff6a1f') => W(glow('gn', c) + `<circle cx="24" cy="24" r="22" fill="url(#gn)"/><path d="M24 4 L27 18 L40 10 L31 22 L45 26 L30 28 L37 41 L24 32 L12 42 L18 28 L3 25 L17 21 L9 9 L21 18 Z" fill="${c}" opacity=".85"/><circle cx="24" cy="24" r="5" fill="#fff"/>`),
  dash: (c = '#9fd8ff') => W(`<path d="M6 16 H20 M3 24 H18 M6 32 H20" stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity=".6"/><path d="M20 10 L44 24 L20 38 L26 24 Z" fill="${c}"/><path d="M24 15 L38 24" stroke="#fff" stroke-width="1.6"/>`),
  beam: (c = '#ffd27a') => W(glow('gm', c) + `<circle cx="10" cy="24" r="9" fill="url(#gm)"/><path d="M10 18 L46 13 L46 35 L10 30 Z" fill="${c}" opacity=".85"/><path d="M12 22 L46 21 L46 27 L12 26 Z" fill="#fff"/>`),
  field: (c = '#2fa8ff') => W(`<path d="M24 24 m0 -3 a3 3 0 1 1 -3 3 a7 7 0 0 1 7 -7 a11 11 0 0 1 11 11 a15 15 0 0 1 -15 15 a19 19 0 0 1 -19 -19" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/><circle cx="24" cy="24" r="2.5" fill="#fff"/>`),
  buff: (c = '#ffd34a') => W(`<path d="M24 4 L36 16 L30 16 L30 22 L18 22 L18 16 L12 16 Z" fill="${c}"/><path d="M10 30 L24 22 L38 30 M10 38 L24 30 L38 38" fill="none" stroke="${c}" stroke-width="3.2" stroke-linejoin="round" opacity=".8"/><path d="M8 46 H40" stroke="${c}" stroke-width="2" opacity=".5"/>`),
  clone: (c = '#c8b6ff') => W(`<g fill="${c}"><circle cx="17" cy="13" r="6" opacity=".45"/><path d="M8 42 C8 28 12 22 17 22 C22 22 26 28 26 42 Z" opacity=".45"/><circle cx="30" cy="13" r="6"/><path d="M21 42 C21 28 25 22 30 22 C35 22 39 28 39 42 Z"/></g>`),
  warp: (c = '#7fe3ff') => W(`<ellipse cx="24" cy="24" rx="12" ry="19" fill="none" stroke="${c}" stroke-width="3.2"/><ellipse cx="24" cy="24" rx="6" ry="12" fill="${c}" opacity=".35"/><path d="M4 24 H16 M32 24 H44" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="3 3"/>`),
  rune: (c = '#ff3b2f') => W(`<path d="M24 4 L42 24 L24 44 L6 24 Z" fill="none" stroke="${c}" stroke-width="3"/><path d="M24 13 V35 M15 24 H33" stroke="${c}" stroke-width="2.4"/>`),
};
// top-left buttons and the right-side diamond list
const S = (b) => W(`<g fill="none" stroke="#f2ece6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${b}</g>`);
export const UIC = {
  menu: S(`<path d="M10 14 C18 13 30 15 38 13 M9 24 C19 25 29 23 39 24 M10 34 C18 35 30 33 38 35"/>`),
  map: S(`<path d="M8 12 L18 8 L30 13 L40 9 L40 36 L30 40 L18 35 L8 39 Z M18 8 V35 M30 13 V40"/><circle cx="34" cy="20" r="2.5" fill="#e0261d" stroke="none"/>`),
  stats: S(`<path d="M10 40 V30 M20 40 V20 M30 40 V24 M40 40 V10"/><path d="M8 42 H42" stroke-width="2"/>`),
  quest: S(`<path d="M13 8 H35 C38 8 38 12 35 12 V36 C35 40 38 40 38 40 H15 C11 40 11 36 13 36 Z"/><path d="M18 18 H30 M18 24 H30 M18 30 H26" stroke-width="2.2"/>`),
  world: S(`<circle cx="24" cy="24" r="15"/><path d="M9 24 H39 M24 9 C17 16 17 32 24 39 C31 32 31 16 24 9"/>`),
  ranks: S(`<path d="M24 6 L29 17 L41 18 L32 26 L35 38 L24 32 L13 38 L16 26 L7 18 L19 17 Z"/>`),
  zanpakuto: S(`<path d="M38 8 L16 30 M14 26 L20 34 M17 31 L9 39"/>`),
  trials: S(`<path d="M24 6 L38 12 V24 C38 33 31 39 24 42 C17 39 10 33 10 24 V12 Z"/><path d="M18 24 L22 28 L30 19"/>`),
};
// the character card portrait: an original hooded Soul Reaper silhouette with a sword over the shoulder, ink-red rim
export const PORTRAIT = `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><radialGradient id="pb" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#3a0d10"/><stop offset=".7" stop-color="#120608"/><stop offset="1" stop-color="#050203"/></radialGradient></defs>
<rect width="120" height="120" fill="url(#pb)"/><path d="M8 20 C30 10 40 30 22 34 C12 36 4 28 8 20 Z M96 8 C108 12 112 24 102 26 C94 28 90 16 96 8 Z M100 88 C114 90 116 104 104 106 C94 106 92 92 100 88 Z" fill="#b3121a" opacity=".55"/>
<path d="M98 4 L30 96" stroke="#d9d9e2" stroke-width="5"/><path d="M96 6 L32 94" stroke="#fff" stroke-width="1.4"/><rect x="24" y="92" width="18" height="6" rx="2" transform="rotate(-54 33 95)" fill="#c8a64a"/>
<path d="M60 26 C46 26 38 38 39 52 C40 62 46 70 60 72 C74 70 80 62 81 52 C82 38 74 26 60 26 Z" fill="#0a0a0d"/><path d="M42 40 L36 30 L48 34 L50 22 L58 30 L64 18 L68 30 L78 22 L76 36 L86 34 L79 44 Z" fill="#0a0a0d"/>
<path d="M50 52 L57 54 M63 54 L70 52" stroke="#ff3b2f" stroke-width="2.6" stroke-linecap="round"/>
<path d="M18 120 C20 92 36 78 60 76 C84 78 100 92 102 120 Z" fill="#0b0b10"/><path d="M60 78 L46 120 M60 78 L74 120" stroke="#e8e8f0" stroke-width="3" opacity=".85"/><path d="M40 92 C50 96 70 96 80 92" stroke="#b3121a" stroke-width="2" fill="none" opacity=".6"/></svg>`;
// a seeded ink-splatter backdrop (data URI) for panels and the banner
export function splat(seed, w, h, n, col = '#a30f16', a = 0.5) {
  let s = seed >>> 0; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); let p = '';
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, R = 2 + r() * r() * (h * 0.22); p += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${R.toFixed(1)}"/>`; if (r() < 0.35) { const dx = (r() - 0.5) * R * 5, dy = (r() - 0.5) * R * 3; p += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(dx / 2).toFixed(1)} ${(-R).toFixed(1)} ${dx.toFixed(1)} ${dy.toFixed(1)}" stroke-width="${(R * 0.5).toFixed(1)}" stroke="${col}" fill="none" stroke-linecap="round"/>`; } }
  return 'url("data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g fill="${col}" opacity="${a}">${p}</g></svg>`) + '")';
}
// the ink filters (rough brush edges on text / frames), injected once
export const FILTERS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<filter id="bwhInk" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.035 0.09" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="bwhRough" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" xChannelSelector="R" yChannelSelector="G"/></filter>
</defs></svg>`;

// a ragged horizontal brush stroke (data URI): tapered ends, dry-brush streaks and a few drops, for the banner / bars
export function stroke(seed, w, h, col = '#9e0e15', a = 0.9) {
  let s = seed >>> 0; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); const N = 28, top = [], bot = [];
  for (let i = 0; i <= N; i++) { const t = i / N, x = w * (0.02 + 0.96 * t), taper = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 0.6), th = h * 0.36 * taper;
    top.push([x, h / 2 - th - (r() - 0.5) * h * 0.08]); bot.push([x, h / 2 + th * (0.8 + r() * 0.3)]); }
  let d = 'M' + top.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L') + ' L' + bot.reverse().map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L') + 'Z';
  let streaks = ''; for (let i = 0; i < 9; i++) { const y = h * (0.3 + r() * 0.4), x0 = w * (0.05 + r() * 0.3), x1 = x0 + w * (0.3 + r() * 0.5); streaks += `<path d="M${x0.toFixed(1)} ${y.toFixed(1)} L${x1.toFixed(1)} ${(y + (r() - 0.5) * 3).toFixed(1)}" stroke="#000" stroke-opacity="${(0.15 + r() * 0.25).toFixed(2)}" stroke-width="${(0.6 + r() * 1.4).toFixed(1)}"/>`; }
  let drops = ''; for (let i = 0; i < 10; i++) { const x = w * (r() < 0.5 ? r() * 0.18 : 0.82 + r() * 0.18), y = h * (0.15 + r() * 0.7), R = 0.8 + r() * r() * h * 0.08; drops += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${R.toFixed(1)}"/>`; }
  return 'url("data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><g fill="${col}" opacity="${a}"><path d="${d}"/>${drops}</g>${streaks}</svg>`) + '")';
}

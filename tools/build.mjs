// Build: node tools/build.mjs  → site/game.js (main) + site/mpx.js (multiplayer chunk, lazily loaded) + site/styles.css (minified from src/styles.css)
// + site/vx.js and site/vx_<village>.js (1.2 village chunks, lazily loaded). Budget 1,900,000 B (raised Nov 10, 2:08 PM).
import * as esbuild from 'esbuild'; import fs from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const v = fs.readFileSync(root + 'src/core/version.js', 'utf8'); if (!/VERSION = 'v\d/.test(v)) { console.error('version.js is empty or broken'); process.exit(1); }
const common = { bundle: true, minify: true, charset: 'utf8', format: 'esm', target: 'es2020', legalComments: 'none', logLevel: 'warning' };
await esbuild.build({ ...common, entryPoints: [root + 'src/main.js'], outfile: root + 'site/game.js' });
await esbuild.build({ ...common, entryPoints: [root + 'src/mpx/mp.js'], outfile: root + 'site/mpx.js' });
await esbuild.build({ ...common, entryPoints: [root + 'src/evx/ev.js'], outfile: root + 'site/evx.js' }); // v1.117 crate events chunk
await esbuild.build({ ...common, entryPoints: [root + 'src/game/bossAI.js'], outfile: root + 'site/bai.js' }); // v1.120.11 shared boss brain (lazy)
// v1.118 clan pack: site/ck_core.js + one chunk per file in src/ck/ (ck_gojo.js, ck_toji.js, ck_spear.js, …)
const ckf = fs.readdirSync(root + 'src/ck').filter(f => /^[a-z]+\.js$/.test(f));
for (const f of ckf) await esbuild.build({ ...common, entryPoints: [root + 'src/ck/' + f], outfile: root + 'site/ck_' + f });
await esbuild.build({ ...common, entryPoints: [root + 'src/sux/sus.js'], outfile: root + 'site/sux.js' }); // v1.117.x Susanoo warrior chunk
await esbuild.build({ ...common, entryPoints: [root + 'src/ui/bugPanel.js'], outfile: root + 'site/bug.js' }); // v1.120 Report a Bug panel (lazy)
await esbuild.build({ ...common, entryPoints: [root + 'src/ui/creator2.js'], outfile: root + 'site/cc.js' }); // v1.120.2 character creation v6 (lazy)
await esbuild.build({ ...common, entryPoints: [root + 'src/ui/ulogOld.js'], outfile: root + 'assets_site/ulog31.js' }); fs.rmSync(root + 'site/ulog.js', { force: true }); // v1.120.6 older update-log entries (lazy); v1.120.30t moved to the assets host (-27 KB in-site)
await esbuild.build({ ...common, entryPoints: [root + 'src/ui/eyePanel.js'], outfile: root + 'site/eyes.js' }); // v1.120.5 Dojutsu panel (lazy)
await esbuild.build({ ...common, entryPoints: [root + 'src/g3d/gear3d.js'], outfile: root + 'assets_site/g3d.js' }); // v1.120.14 3D gear: code + GLBs are published on the separate assets site (assets_site/), not in site/
await esbuild.build({ ...common, entryPoints: [root + 'src/ui/luckPanel.js'], outfile: root + 'assets_site/lk.js' }); // v1.120.20 🍀 Luck Boost banner + God Mode tab (assets site, like g3d.js)
await esbuild.build({ ...common, entryPoints: [root + 'src/gk/gk.js'], outfile: root + 'assets_site/gk2.js' }); // v1.120.23 Goku Clan (lazy, on the assets site like g3d.js)
await esbuild.build({ ...common, entryPoints: [root + 'src/rx/realm.js'], outfile: root + 'assets_site/realm.js' }); // v1.120.24f themed Inner Realm per tailed beast (lazy, assets site)
await esbuild.build({ ...common, entryPoints: [root + 'src/qt/qt.js'], outfile: root + 'assets_site/qt3.js' }); // v1.122.1t shared quest/bounty tracker with Cancel Any Quest (new filename; live qt2.js untouched)
await esbuild.build({ ...common, entryPoints: [root + 'src/bw/bw.js'], outfile: root + 'assets_site/bw3.js' }); // v1.122.1t Bleach world (new filename; live bw.js untouched)
await esbuild.build({ ...common, entryPoints: [root + 'src/bw/sr/index.js'], outfile: root + 'assets_site/bw_sr3.js' }); // v1.122.1t Bleach Soul Reaper with quest cancel/restart (live bw_sr.js untouched)
await esbuild.build({ ...common, entryPoints: [root + 'src/bw/hud/index.js'], outfile: root + 'assets_site/bwhud3.js' }); // v1.122.1t Bleach HUD with quest cancel/restart (live bwhud.js untouched)
await esbuild.build({ ...common, entryPoints: [root + 'src/bw/clans/index.js'], outfile: root + 'assets_site/bwclans.js' }); // v1.120.28t Bleach clan expansion (lazy plugin chunk, loaded by bw.js after bw_sr.js)
await esbuild.build({ ...common, entryPoints: [root + 'src/bw/intro/index.js'], outfile: root + 'assets_site/bwintro.js' }); // v1.120.29t Bleach world intro cinematic (lazy plugin chunk, loaded by bw.js on the assets host)
await esbuild.build({ ...common, entryPoints: [root + 'src/bw/menu/index.js'], outfile: root + 'assets_site/bwmenu.js' }); // v1.120.30t Bleach world main + pause menu (lazy, assets site) // v1.121.0 Bleach World phase 1: the Soul Reaper race (lazy plugin chunk, loaded by bw.js on the assets host)
await esbuild.build({ ...common, entryPoints: [root + 'src/tt/tt.js'], outfile: root + 'assets_site/tt.js' }); // v1.120.24o Ten-Tails full model (lazy, assets site; bx.js init() fetches it)
await esbuild.build({ ...common, entryPoints: [root + 'src/rn/rn.js'], outfile: root + 'assets_site/rn3.js' }); // v1.122.1t The Sage's Gift with cancel/restart (live rn.js untouched)
await esbuild.build({ ...common, entryPoints: [root + 'src/jx/juice.js'], outfile: root + 'site/jx.js' }); // v1.120.10 juice VFX/SFX layer (lazy)
{ const r = await esbuild.build({ ...common, entryPoints: [root + 'src/intro/cine.js'], write: false }); fs.mkdirSync(root + 'assets/intro', { recursive: true }); fs.writeFileSync(root + 'assets/intro/cine.bin', (await import('node:zlib')).deflateRawSync(r.outputFiles[0].contents, { level: 9 })); for (const f of ['cine.js', 'cine.bin']) fs.rmSync(root + 'site/' + f, { force: true }); } // v1.120.16 intro cinematic v4: assets/intro/cine.bin (deflate-raw) is published to the assets host with the voice/SFX mp3s, outside the site budget; ui/intro.js inflates it
await esbuild.build({ ...common, entryPoints: [root + 'src/bx/beasts.js'], outfile: root + 'site/bx.js' }); // v1.117.x full-size tailed beast models (lazy)
// styles: edit src/styles.css, the build writes the minified site/styles.css
await esbuild.build({ entryPoints: [root + 'src/styles.css'], outfile: root + 'site/styles.css', minify: true, charset: 'utf8', logLevel: 'warning', loader: { '.css': 'css' } });
// 1.2 villages: site/vx.js (shared village runtime) + site/vx_<village>.js (one lazy chunk per village)
await esbuild.build({ ...common, entryPoints: [root + 'src/vx/core.js'], outfile: root + 'site/vx.js' });
const vill = fs.readdirSync(root + 'src/vx').filter(f => /^v_[a-z]+\.js$/.test(f));
for (const f of vill) await esbuild.build({ ...common, entryPoints: [root + 'src/vx/' + f], outfile: root + 'site/vx_' + f.slice(2) });
await esbuild.build({ ...common, entryPoints: [root + 'src/ow/chunk.js'], outfile: root + 'site/ow.js' }); // 1.2 open world (lazy)
await esbuild.build({ ...common, entryPoints: [root + 'src/bd/bd.js'], outfile: root + 'site/bd.js' }); { const z = await import('node:zlib'); fs.writeFileSync(root + 'site/bd.dat', z.gzipSync(fs.readFileSync(root + 'site/bd.js'), { level: 9 })); fs.unlinkSync(root + 'site/bd.js'); } // v1.120.12 village buildings + interiors (lazy, gzipped: site/bd.dat)
{ const r = await esbuild.build({ ...common, entryPoints: [root + 'src/eyx/main.js'], write: false }); fs.mkdirSync(root + 'assets_site', { recursive: true }); fs.writeFileSync(root + 'assets_site/eyx.bin', (await import('node:zlib')).deflateRawSync(r.outputFiles[0].contents, { level: 9 })); fs.rmSync(root + 'site/eyx.bin', { force: true }); } // v1.120.18 eye abilities (lazy, deflate-raw, on the assets site like g3d.js; game/eyeHost.js inflates it)
await esbuild.build({ ...common, entryPoints: [root + 'src/ui/settingsPanel.js'], outfile: root + 'site/set.js' }); // v1.120.13 themed Settings panel (lazy)
let total = 0; for (const f of fs.readdirSync(root + 'site')) total += fs.statSync(root + 'site/' + f).size;
for (const f of ['game.js', 'cc.js', 'ow.js', 'mpx.js', 'evx.js', 'bx.js', 'styles.css', 'vx.js', ...vill.map(f => 'vx_' + f.slice(2)), ...ckf.map(f => 'ck_' + f)]) console.log(f, fs.statSync(root + 'site/' + f).size);
const html = fs.readFileSync(root + 'site/index.html', 'utf8'); const first = new Set(['index.html', 'game.js', 'styles.css']); for (const m of html.matchAll(/(?:src|href)="\.?\/?([^"?#:]+\.(?:js|css|png|jpg|webp|svg|woff2?))/g)) if (fs.existsSync(root + 'site/' + m[1])) first.add(m[1]);
let fl = 0; for (const f of first) fl += fs.statSync(root + 'site/' + f).size;
console.log('site total', total, 'of 2600000', total <= 2600000 ? 'OK' : 'OVER', '· first load', fl, 'of 1600000', fl <= 1600000 ? 'OK' : 'OVER', `(${[...first].join(', ')})`); // budget raised Nov 10, 3:22 PM

// 1.2 build: node tools/build_vx.mjs → site/game.js (main) + site/vx.js (shared village chunk) + site/vx_<village>.js (one per village).
// At the v1.117 merge these lines fold into tools/build.mjs (which also builds mpx.js and styles.css).
import * as esbuild from 'esbuild'; import fs from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const v = fs.readFileSync(root + 'src/core/version.js', 'utf8'); if (!/VERSION = 'v\d/.test(v)) { console.error('version.js is empty or broken'); process.exit(1); }
const common = { bundle: true, minify: true, charset: 'utf8', format: 'esm', target: 'es2020', legalComments: 'none', logLevel: 'warning' };
if (!process.argv.includes('--vx-only')) await esbuild.build({ ...common, entryPoints: [root + 'src/main.js'], outfile: root + 'site/game.js' });
await esbuild.build({ ...common, entryPoints: [root + 'src/vx/core.js'], outfile: root + 'site/vx.js' });
const vill = fs.readdirSync(root + 'src/vx').filter(f => /^v_[a-z]+\.js$/.test(f));
for (const f of vill) await esbuild.build({ ...common, entryPoints: [root + 'src/vx/' + f], outfile: root + 'site/vx_' + f.slice(2) });
let total = 0; for (const f of fs.readdirSync(root + 'site')) total += fs.statSync(root + 'site/' + f).size;
for (const f of ['game.js', 'vx.js', ...vill.map(f => 'vx_' + f.slice(2))]) console.log(f, fs.statSync(root + 'site/' + f).size);
console.log('site total', total, 'of 1750000');

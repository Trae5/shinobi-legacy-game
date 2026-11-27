// Run right before every publish: gives this build a new id so every open page refreshes and the game pauses 30s.
import fs from 'node:fs';
const f = new URL('../site/_worker.js', import.meta.url); const id = 'b' + Date.now().toString(36);
let w = fs.readFileSync(f, 'utf8'); w = w.replace(/const BUILD = '[^']*';/, `const BUILD = '${id}';`); fs.writeFileSync(f, w);
const ix = new URL('../site/index.html', import.meta.url); let h = fs.readFileSync(ix, 'utf8'); h = h.replace(/styles\.css\?v=[^"']*/, 'styles.css?v=' + id); fs.writeFileSync(ix, h);
console.log('build', id);

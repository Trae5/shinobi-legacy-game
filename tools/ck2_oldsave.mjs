// Old-save check (worker ba9e5b4b): a v1.118 save made before drop 2 (no p.ck.anos / rimuru / jinwoo, no q / qv / dl fields) and a pre-questline
// drop-2 test save (Rimuru on the old 6-stage chain) must load through the real ensureExtras/derived path with no throw and keep what they earned.
import * as S from '../src/core/state.js';
const out = []; const ok = (n, v, x) => { out.push([n, !!v]); console.log(v ? 'PASS' : 'FAIL', n, x === undefined ? '' : JSON.stringify(x)); };
const mk = (clan) => { const p = S.newPlayer({ name: 'Old', appearance: {}, clan, village: 'leaf', spins: 0 }); p.level = 31; return p; };
// 1) v1.118 save: strip every drop-2 field
const p1 = JSON.parse(JSON.stringify(mk('anos'))); for (const k of ['anos', 'rimuru', 'jinwoo']) delete p1.ck[k]; delete p1.inventory.venuzdor;
let e1 = null; try { S.ensureExtras(p1); S.derived(p1); } catch (e) { e1 = e.message; }
ok('v1.118 save loads (no throw)', !e1, e1); ok('anos defaults filled', p1.ck.anos && p1.ck.anos.st === 0 && typeof p1.ck.anos.q === 'object', p1.ck.anos);
ok('rimuru defaults filled', p1.ck.rimuru && p1.ck.rimuru.st === 0 && Array.isArray(p1.ck.rimuru.lib), p1.ck.rimuru && Object.keys(p1.ck.rimuru));
ok('jinwoo defaults filled', !!p1.ck.jinwoo);
const d1 = S.derived(p1); ok('dormant Anos stats sane', d1.maxHp > 0 && d1.maxChakra > 0 && isFinite(d1.jutsuMul), { hp: d1.maxHp, magic: d1.maxChakra });
// 2) a Gojo / Toji / Rin player from v1.118 is untouched by ck2Derived
for (const c of ['gojo', 'toji', 'rin', 'senju']) { const a = mk(c), b0 = JSON.parse(JSON.stringify(a)); for (const k of ['anos', 'rimuru', 'jinwoo']) delete b0.ck[k]; S.ensureExtras(b0); const da = S.derived(a), db = S.derived(b0); ok(`${c} stats unchanged`, da.maxHp === db.maxHp && da.jutsuMul === db.jutsuMul && da.maxChakra === db.maxChakra, [da.maxHp, db.maxHp]); }
// 3) an in-progress save keeps its quest progress through a reload (JSON round trip)
const p3 = mk('anos'); S.ensureExtras(p3); p3.ck.anos.st = 2; p3.ck.anos.q = { found: 1, seals: [0, 2] }; const p3b = JSON.parse(JSON.stringify(p3)); S.ensureExtras(p3b);
ok('anos quest progress survives reload', p3b.ck.anos.st === 2 && p3b.ck.anos.q.seals.length === 2);
const p4 = mk('rimuru'); S.ensureExtras(p4); Object.assign(p4.ck.rimuru, { st: 3, dl: true, q: { found: 1 }, lib: [{ id: 'mm_flurry', m: 2, n: 5 }] }); const p4b = JSON.parse(JSON.stringify(p4)); S.ensureExtras(p4b);
ok('rimuru quest progress + library survive reload', p4b.ck.rimuru.st === 3 && p4b.ck.rimuru.dl && p4b.ck.rimuru.lib.length === 1);
const d4 = S.derived(p4b), p4c = mk('rimuru'); S.ensureExtras(p4c); const d4c = S.derived(p4c); ok('Demon Lord stats apply after reload', d4.jutsuMul > d4c.jutsuMul, [d4.jutsuMul, d4c.jutsuMul]);
console.log('SUMMARY', out.filter(x => x[1]).length + '/' + out.length);

// Measures OCR accuracy on synthetic scans. Run: TS_NODE_MODULES=... node tests/ocr.test.mjs [psm]
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); const here = path.dirname(fileURLToPath(import.meta.url));
const TS = require('../assets/core.js'); const NM = process.env.TS_NODE_MODULES;
const { createWorker } = require(path.join(NM, 'tesseract.js'));
const expected = JSON.parse(fs.readFileSync(path.join(here, 'fixtures', 'expected.json'), 'utf8'));
const psm = process.argv[2] || '11';
const worker = await createWorker('eng', 1, { langPath: path.join(NM, '@tesseract.js-data/eng/4.0.0_best_int'), gzip: true, cachePath: '/tmp/claude-0/s/497200753987/scratchpad/tesscache' });
await worker.setParameters({ tessedit_pageseg_mode: psm, preserve_interword_spaces: '1' });
const sizeOf = buf => ({ w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) });
let tot = { rows: 0, exact: 0, review: 0, wrongUnflagged: 0, missing: 0, extra: 0 };
for (const level of [0, 1, 2]) for (const name of Object.keys(expected)) {
  const base = name.replace('.pdf', ''), pages = [];
  for (let p = 1; fs.existsSync(path.join(here, 'scans', `${base}_L${level}_p${p}.png`)); p++) {
    const file = path.join(here, 'scans', `${base}_L${level}_p${p}.png`), buf = fs.readFileSync(file), { w, h } = sizeOf(buf);
    const { data } = await worker.recognize(file);
    const scale = w / 612, skew = TS.skewFromWords(data.words);
    pages.push({ items: TS.itemsFromOcrWords(data.words, h, scale, skew) });
  }
  const res = TS.extractFromPdfItems(pages, { ocr: true });
  const want = expected[name].map(e => e[0] + '|' + (Math.round(e[2] * 100) / 100).toFixed(2));
  const got = res.txns.map(t => t.date + '|' + t.amount.toFixed(2));
  let exact = 0, wrongUnflagged = 0; const pool = got.slice();
  want.forEach(k => { const i = pool.indexOf(k); if (i >= 0) { exact++; pool[i] = null; } });
  res.txns.forEach((t, i) => { if (!want.includes(got[i]) && t.check !== 'review') wrongUnflagged++; });
  const review = res.txns.filter(t => t.check === 'review').length;
  console.log(`L${level} ${base.padEnd(12)} rows ${String(got.length).padStart(3)}/${want.length}  exact ${exact}  verify ${JSON.stringify(res.verify)}  wrong-not-flagged ${wrongUnflagged}`);
  if (process.env.TS_VERBOSE && exact < want.length) console.log('   missing:', want.filter(k => !got.includes(k)).slice(0, 6), '\n   extra:', got.filter(k => !want.includes(k)).slice(0, 6));
  tot.rows += want.length; tot.exact += exact; tot.review += review; tot.wrongUnflagged += wrongUnflagged; tot.missing += Math.max(0, want.length - got.length); tot.extra += Math.max(0, got.length - want.length);
}
console.log('TOTAL', JSON.stringify(tot));
await worker.terminate();

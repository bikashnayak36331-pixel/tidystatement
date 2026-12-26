// Run: node tests/core.test.mjs   (needs pdfjs-dist and fflate resolvable; see tests/README)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const TS = require('../assets/core.js');
const NM = process.env.TS_NODE_MODULES || path.join(here, '..', 'node_modules');
const fflate = require(path.join(NM, 'fflate'));

let pass = 0, fail = 0;
function eq(name, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) pass++; else { fail++; console.log('FAIL', name, '\n   got ', a.slice(0, 400), '\n   want', b.slice(0, 400)); }
}
function ok(name, cond, extra) { if (cond) pass++; else { fail++; console.log('FAIL', name, extra || ''); } }

// --- amounts
eq('amt us', TS.parseAmount('1,234.56'), 1234.56);
eq('amt eu', TS.parseAmount('1.234,56'), 1234.56);
eq('amt neg', TS.parseAmount('-45.00'), -45);
eq('amt trailing minus', TS.parseAmount('45.00-'), -45);
eq('amt parens', TS.parseAmount('($45.00)'), -45);
eq('amt currency', TS.parseAmount('£ 1,000.00'), 1000);
eq('amt indian', TS.parseAmount('₹1,23,456.78'), 123456.78);
eq('amt comma decimal', TS.parseAmount('45,5'), 45.5);
eq('amt thousands only', TS.parseAmount('1,234'), 1234);
eq('amt swiss', TS.parseAmount("1'234.50"), 1234.5);
eq('amt text', TS.parseAmount('abc'), null);
eq('amt cr', TS.parseAmountEx('24.00 CR').cr, true);

// --- dates
const D = (s, o, y) => { const d = TS.parseDate(s, o, y); return d ? `${d.y}-${d.m}-${d.d}` : null; };
eq('date iso', D('2026-01-05'), '2026-1-5');
eq('date iso time', D('2026-01-05T10:22:00Z'), '2026-1-5');
eq('date mdy', D('01/05/2026', 'MDY'), '2026-1-5');
eq('date dmy', D('05/01/2026', 'DMY'), '2026-1-5');
eq('date forced swap', D('25/01/2026', 'MDY'), '2026-1-25');
eq('date 2-digit year', D('1/5/26', 'MDY'), '2026-1-5');
eq('date d mon y', D('05 Jan 2026'), '2026-1-5');
eq('date d-mon-yy', D('05-Jan-26'), '2026-1-5');
eq('date mon d, y', D('January 5, 2026'), '2026-1-5');
eq('date mon d no year', D('Jan 05', 'MDY', 2025), '2025-1-5');
eq('date dots', D('05.01.2026', 'DMY'), '2026-1-5');
eq('date compact', D('20260105'), '2026-1-5');
eq('date bad', D('hello'), null);
eq('date not amount', D('12.50'), null);
eq('order dmy', TS.detectDateOrder(['13/01/2026', '02/01/2026']).order, 'DMY');
eq('order mdy', TS.detectDateOrder(['01/13/2026', '01/02/2026']).order, 'MDY');
eq('order unsure', TS.detectDateOrder(['01/02/2026', '03/04/2026']).sure, false);

// --- CSV layouts
function csv(text, opts) { const rows = TS.parseCSV(text); const an = TS.analyzeTable(rows); return { an, ...TS.buildTransactions(rows, an, opts) }; }
let r = csv('Details,Posting Date,Description,Amount,Type,Balance,Check or Slip #\nDEBIT,01/05/2026,"COFFEE HOUSE, NYC",-4.75,DEBIT_CARD,1200.10,\nCREDIT,01/06/2026,PAYROLL,2000.00,ACH_CREDIT,3200.10,\n');
eq('csv signed', r.txns.map(t => [t.date, t.description, t.amount, t.balance]), [['2026-01-05', 'COFFEE HOUSE, NYC', -4.75, 1200.1], ['2026-01-06', 'PAYROLL', 2000, 3200.1]]);
r = csv('Date;Buchungstext;Betrag;Saldo\n05.01.2026;Miete Januar;-1.250,00;3.400,50\n06.01.2026;Gehalt;2.800,00;6.200,50\n');
eq('csv german', r.txns.map(t => [t.date, t.amount, t.balance]), [['2026-01-05', -1250, 3400.5], ['2026-01-06', 2800, 6200.5]]);
r = csv('Account statement\nGenerated 2026-02-01\n\nDate,Narration,Chq./Ref.No.,Value Dt,Withdrawal Amt.,Deposit Amt.,Closing Balance\n13/04/26,UPI-RAVI KUMAR,0000412345,13/04/26,1250.00,,151090.75\n14/04/26,NEFT SALARY,N1042612,14/04/26,,85000.00,236090.75\n');
eq('csv debit/credit + preamble', r.txns.map(t => [t.date, t.amount]), [['2026-04-13', -1250], ['2026-04-14', 85000]]);
eq('csv header index', r.an.headerIndex, 2);
r = csv('Date,Description,Amount,Transaction Type\n01/05/2026,Coffee,4.75,Debit\n01/06/2026,Salary,2000.00,Credit\n01/07/2026,Fuel,40.00,Debit\n');
eq('csv type column signs', r.txns.map(t => t.amount), [-4.75, 2000, -40]);
r = csv('01/05/2026,Coffee,-4.75\n01/06/2026,Salary,2000.00\n01/17/2026,Fuel,-40.00\n');
eq('csv no header', r.txns.map(t => [t.date, t.description, t.amount]), [['2026-01-05', 'Coffee', -4.75], ['2026-01-06', 'Salary', 2000], ['2026-01-17', 'Fuel', -40]]);
r = csv('Transaction Date\tPayee\tMemo\tAmount\n2026-01-05\tCoffee House\tcard 1234\t-4.75\n');
eq('csv tab + payee/memo', r.txns.map(t => [t.description, t.memo, t.amount]), [['Coffee House', 'card 1234', -4.75]]);
r = csv('Date,Description,Money Out,Money In,Balance\n05 Jan 2026,TESCO,62.18,,1142.38\n12 Jan 2026,SALARY,,2480.33,3622.71\n');
eq('csv uk', r.txns.map(t => [t.date, t.amount]), [['2026-01-05', -62.18], ['2026-01-12', 2480.33]]);
r = csv('Date,Description,Amount\n01/05/2026,Coffee,4.75\n', { flip: true });
eq('csv flip', r.txns[0].amount, -4.75);
r = csv('Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance\n2026-01-05 10:00:01,2026-01-05 10:00:03,To John,-20.00,0.00,EUR,COMPLETED,80.00\n');
eq('csv fintech', r.txns.map(t => [t.date, t.description, t.amount, t.balance]), [['2026-01-05', 'To John', -20, 80]]);

// amounts that happen to fall in the spreadsheet-serial range must never become dates
r = csv('Date,Narration,Chq./Ref.No.,Value Dt,Withdrawal Amt.,Deposit Amt.,Closing Balance\n********,****,****,****,****,****,****\n09/05/26,UPI-A,0001,09/05/26,,40000,168202.88\n19/05/26,UPI-B,0002,19/05/26,,28000,196202.88\n21/05/26,POS C,0003,21/05/26,1500,,194702.88\n');
eq('serial-range amounts', r.txns.map(t => [t.date, t.amount, t.balance]), [['2026-05-09', 40000, 168202.88], ['2026-05-19', 28000, 196202.88], ['2026-05-21', -1500, 194702.88]]);
{ const rows = TS.parseCSV('Date,Narration,Deposit Amt.,Closing Balance\n09/05/26,UPI-A,40000,168202.88\n19/05/26,UPI-B,28000,196202.88\n20/05/26,UPI-C,900,197102.88\n'), an = TS.analyzeTable(rows);
  const bad = TS.buildTransactions(rows, { headerIndex: an.headerIndex, cols: an.cols, stats: an.stats, mapping: { ...an.mapping, date: 2, credit: 0, debit: -1, amount: -1 } });
  eq('wrong date column reads nothing', bad.txns.length, 0);
  ok('structure report masks contents', !/UPI|168202/.test(TS.structureReport(rows, an)) && /aaa|AAA-A/.test(TS.structureReport(rows, an)) && TS.structureReport(rows, an).includes('Deposit Amt.')); }
eq('bare serial needs opt-in', [TS.parseDate('40000', 'MDY', 2026, false), !!TS.parseDate('46027')], [null, true]);

// --- OFX / QIF round trip
const sample = [
  { date: '2026-01-05', description: 'COFFEE & TEA <HOUSE> with a very long merchant name that goes on', memo: '', amount: -4.75, balance: 100, ref: '' },
  { date: '2026-01-06', description: 'PAYROLL', memo: 'ACME', amount: 2000, balance: 2100, ref: '' },
  { date: '2026-01-07', description: 'CHECK', memo: '', amount: -150, balance: 1950, ref: '1042' }
];
const qbo = TS.toOFX(sample, { kind: 'qbo', acctType: 'CHECKING', intuBid: '3000' });
ok('qbo header', qbo.startsWith('OFXHEADER:100\r\nDATA:OFXSGML'));
ok('qbo bid', qbo.includes('<INTU.BID>3000'));
ok('qbo escapes', qbo.includes('COFFEE &amp; TEA &lt;HOUSE&gt;'));
ok('qbo name max 32', qbo.split('\r\n').filter(l => l.startsWith('<NAME>')).every(l => l.length <= 6 + 32 + 10));
ok('qbo check', qbo.includes('<TRNTYPE>CHECK') && qbo.includes('<CHECKNUM>1042'));
ok('qbo ledger', qbo.includes('<BALAMT>1950.00'));
const back = TS.parseOFX(qbo).txns;
eq('ofx round trip', back.map(t => [t.date, t.amount]), sample.map(t => [t.date, t.amount]));
const ids = qbo.split('\r\n').filter(l => l.startsWith('<FITID>'));
ok('fitid unique', new Set(ids).size === ids.length);
ok('ofx no bid', !TS.toOFX(sample, { kind: 'ofx' }).includes('INTU.BID'));
ok('cc wrapper', TS.toOFX(sample, { kind: 'qbo', acctType: 'CREDITCARD' }).includes('<CCSTMTRS>'));
const qif = TS.toQIF(sample, {});
eq('qif round trip', TS.parseQIF(qif).txns.map(t => [t.date, t.amount, t.ref]), sample.map(t => [t.date, t.amount, t.ref]));
eq('qif quicken dates', TS.parseQIF("!Type:Bank\nD1/ 5'26\nT-4.75\nPCoffee\n^\nD1/25'26\nT10.00\nPX\n^\n").txns.map(t => t.date), ['2026-01-05', '2026-01-25']);

// --- CSV exports
ok('csv qb', TS.toCSV(sample, 'quickbooks').startsWith('Date,Description,Amount\r\n01/05/2026,'));
ok('csv xero', TS.toCSV(sample, 'xero').includes('05/01/2026,-4.75,'));
ok('csv ynab', TS.toCSV(sample, 'ynab').includes(',4.75,\r\n'));
ok('csv quoting', TS.toCSV([{ date: '2026-01-01', description: 'A, "B"', memo: '', amount: 1, balance: null, ref: '' }]).includes('"A, ""B"""'));

// --- XLSX round trip
const xbytes = TS.toXLSX(sample, fflate);
const xrows = TS.parseXLSX(xbytes, fflate);
eq('xlsx header', xrows[0].slice(0, 3), ['Date', 'Description', 'Amount']);
const xan = TS.analyzeTable(xrows), xt = TS.buildTransactions(xrows, xan).txns;
eq('xlsx round trip', xt.map(t => [t.date, t.amount, t.balance]), sample.map(t => [t.date, t.amount, t.balance]));

// --- tidy-up helpers
eq('tidy 1', TS.tidyDescription('CARD PURCHASE GROCERY MART #442 1234567890'), 'GROCERY MART #442');
eq('tidy 2', TS.tidyDescription('POS DEBIT - COFFEE HOUSE XXXX1234'), 'COFFEE HOUSE');
eq('tidy keeps plain', TS.tidyDescription('ACME PAYROLL'), 'ACME PAYROLL');
eq('tidy never empty', TS.tidyDescription('PAYMENT'), 'PAYMENT');
eq('cat groceries', TS.categorize('TESCO STORES 3344', -20), 'Groceries');
eq('cat income', TS.categorize('ACME PAYROLL', 2000), 'Income');
eq('cat income needs credit', TS.categorize('PAYROLL SERVICE FEE', -20), 'Fees and interest');
eq('cat other', TS.categorize('ZZZ', -1), 'Other spending');
eq('sort', TS.sortByDate([{ date: '2026-02-01' }, { date: '2026-01-01' }, { date: '2026-01-01', x: 1 }]).map(t => t.date + (t.x || '')), ['2026-01-01', '2026-01-011', '2026-02-01']);
const dd = TS.removeDuplicates([{ date: '2026-01-01', amount: -5, description: 'A', balance: 10, _f: 1 }, { date: '2026-01-01', amount: -5, description: 'A', balance: 10, _f: 1 }, { date: '2026-01-01', amount: -5, description: 'a', balance: 10, _f: 2 }]);
eq('dedupe only across files', [dd.txns.length, dd.removed], [2, 1]);
const st = TS.summaryTables(sample);
eq('summary months', st.months, [['2026-01', 3, 2000, 154.75, 1845.25]]);
const xs = fflate.unzipSync(TS.toXLSX(sample, fflate, { summary: true }));
ok('xlsx summary sheet', !!xs['xl/worksheets/sheet2.xml'] && fflate.strFromU8(xs['xl/workbook.xml']).includes('Summary') && fflate.strFromU8(xs['xl/worksheets/sheet2.xml']).includes('By category'));
ok('csv has category', TS.toCSV(sample).split('\r\n')[0].includes('Category'));

// --- statement proof, rules, transfers, custom export
const pr = TS.statementProof(sample, 104.75, 1950);
eq('proof printed', [pr.ok, pr.source, pr.sum], [true, 'printed', 1845.25]);
eq('proof mismatch', TS.statementProof(sample, 300, 1950).diff, 195.25);
eq('proof running', [TS.statementProof(sample, null, null).ok, TS.statementProof(sample, null, null).opening], [true, 104.75]);
eq('proof newest first', TS.statementProof(sample.slice().reverse(), null, null).ok, true);
eq('rules hit', TS.applyRules('AMZN Mktp US*2K4', [{ match: 'zzz', name: 'No' }, { match: 'amzn', name: 'Amazon', category: 'Office supplies' }]), { name: 'Amazon', category: 'Office supplies', rule: 1 });
eq('rules miss', TS.applyRules('COFFEE', [{ match: 'amzn', name: 'Amazon' }]), null);
const tf = [{ date: '2026-01-05', amount: -500, description: 'TO SAVINGS', account: 'Checking' }, { date: '2026-01-06', amount: 500, description: 'FROM CHECKING', account: 'Savings' }, { date: '2026-01-06', amount: 500, description: 'SALARY', account: 'Checking' }, { date: '2026-02-20', amount: 500, description: 'LATE', account: 'Savings' }];
const tm = TS.matchTransfers(tf);
eq('transfers', [tm.pairs, tm.total, tf.map(t => t.transfer)], [1, 500, ['Savings', 'Checking', null, null]]);
const tf2 = [{ _u: 'a', date: '2026-01-05', amount: -500, description: 'OUT', account: 'Checking', balance: 100 }, { _u: 'b', date: '2026-01-06', amount: 500, description: 'IN', account: 'Savings', balance: 900 }, { _u: 'c', date: '2026-01-20', amount: 480, description: 'IN LESS FEE', account: 'Savings', balance: 1380 }, { _u: 'd', date: '2026-01-19', amount: -500, description: 'OUT 2', account: 'Checking', balance: -400 }, { _u: 'e', date: '2026-01-21', amount: 2000, description: 'SALARY', account: 'Checking', balance: 1600 }];
eq('transfer blocked', [TS.matchTransfers(tf2, 3, { blocked: { 'a|b': 1 } }).pairs, tf2[0].transfer], [0, null]);
const tmm = TS.matchTransfers(tf2, 3, { manual: [['d', 'c']] });
eq('transfer manual + auto', [tmm.pairs, tmm.manual, tf2.map(t => t.transferHow)], [2, 1, ['auto', 'auto', 'manual', 'manual', null]]);
eq('account summary', TS.accountSummary(tf2), [{ account: 'Checking', n: 3, inn: 2000, out: 0, tIn: 0, tOut: 1000, net: 2000, closing: 1600 }, { account: 'Savings', n: 2, inn: 0, out: 0, tIn: 980, tOut: 0, net: 0, closing: 1380 }]);
const xa = fflate.strFromU8(fflate.unzipSync(TS.toXLSX(tf2.map(t => ({ ...t, memo: '', ref: '', category: t.transfer ? 'Transfer between own accounts' : 'Income' })), fflate, { summary: true }))['xl/worksheets/sheet2.xml']);
ok('xlsx by account', xa.includes('By account') && xa.includes('All accounts (transfers excluded)') && xa.includes('<v>2980</v>'), xa.slice(-600));
const insT = [
  { date: '2026-01-03', description: 'NETFLIX.COM 123456', amount: -15.99 }, { date: '2026-02-03', description: 'NETFLIX.COM 998877', amount: -15.99 }, { date: '2026-03-03', description: 'NETFLIX.COM 445566', amount: -17.99 },
  { date: '2026-01-10', description: 'TESCO STORES 3344', amount: -60 }, { date: '2026-02-11', description: 'TESCO STORES 3344', amount: -140 },
  { date: '2026-01-28', description: 'ACME PAYROLL', amount: 2000 }, { date: '2026-02-01', description: 'TO SAVINGS', amount: -500, transfer: 'Savings' }];
const ins = TS.insights(insT);
eq('insights totals', [ins.inn, ins.out, ins.net, ins.count], [2000, 249.97, 1750.03, 6]);
eq('insights months', ins.months.map(m => [m.month, m.inn, m.out]), [['2026-01', 2000, 75.99], ['2026-02', 0, 155.99], ['2026-03', 0, 17.99]]);
eq('insights categories', ins.categories.map(c => [c.name, c.total]), [['Groceries', 200], ['Subscriptions and software', 49.97]]);
eq('insights recurring', ins.recurring.map(r => [r.name, r.n, r.typical]), [['NETFLIX.COM', 3, 15.99]]);
eq('insights top payee', [ins.payees[0].name, ins.payees[0].total], ['TESCO STORES', 200]);
eq('custom csv', TS.toCustomCSV(sample.slice(0, 1), { cols: ['date', 'out', 'inn', 'description', 'type'], dateFormat: 'DMONY', delimiter: ';', decimal: ',' }).split('\r\n').slice(0, 2), ['Date;Money out;Money in;Description;Type', '05-Jan-2026;4,75;;COFFEE & TEA <HOUSE> with a very long merchant name that goes on;Debit']);
eq('custom reversed, no header', TS.toCustomCSV(sample.slice(0, 1), { cols: ['amount'], sign: 'reversed', header: false }), '4.75\r\n');
ok('account column', TS.toCSV([{ ...sample[0], account: 'Main' }]).split('\r\n')[0].endsWith('Account'));

// --- PDF layouts
const fx = path.join(here, 'fixtures');
if (fs.existsSync(path.join(fx, 'expected.json'))) {
  const pdfjs = await import(path.join(NM, 'pdfjs-dist', 'legacy', 'build', 'pdf.mjs'));
  const expected = JSON.parse(fs.readFileSync(path.join(fx, 'expected.json'), 'utf8'));
  for (const name of Object.keys(expected)) {
    const data = new Uint8Array(fs.readFileSync(path.join(fx, name)));
    const doc = await pdfjs.getDocument({ data, verbosity: 0 }).promise;
    const pages = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p), tc = await page.getTextContent();
      pages.push({ items: tc.items.map(it => ({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height })) });
    }
    const res = TS.extractFromPdfItems(pages);
    const got = res.txns.map(t => [t.date, t.description.split(' -')[0].trim(), t.amount]);
    const want = expected[name].map(e => [e[0], e[1], Math.round(e[2] * 100) / 100]);
    const gotCmp = got.map((g, i) => [g[0], want[i] && g[1].startsWith(want[i][1]) ? want[i][1] : g[1], g[2]]);
    eq('pdf ' + name, gotCmp, want);
    if (res.proof) ok('proof ' + name, res.proof.ok, JSON.stringify(res.proof));
    else if (process.env.TS_VERBOSE) console.log('no proof for', name);
    if (process.env.TS_VERBOSE) console.log(name, 'recon', res.recon, 'warnings', res.warnings, 'sample', res.txns.slice(0, 3));
  }
} else console.log('(pdf fixtures missing - run tests/make_pdfs.py first)');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

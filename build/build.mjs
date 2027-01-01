// Static site generator. Run: node build/build.mjs   Writes HTML into the repository root.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { FORMATS, TARGET_ID, IMPORT_STEPS, TARGET_BLURB, COMBOS, SOURCE_TIPS, COUNTRIES, BANKS, TYPE_COPY, GUIDES as BASE_GUIDES, MORE_GUIDES, VIEWERS } from './data.mjs';
const GUIDES = [...BASE_GUIDES, ...MORE_GUIDES];
const CFG = JSON.parse(fs.readFileSync(new URL('./site.json', import.meta.url), 'utf8'));

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = CFG.site;
const BASE = CFG.base;
// Who takes payments: 'polar' once the Polar organisation is approved, 'paypal' until then.
const POLAR = CFG.pay === 'polar';
const V = process.env.TS_VERSION || String(Date.now()).slice(0, 10);
const TODAY = new Date().toISOString().slice(0, 10);
const INDEXNOW_KEY = '7c1f4e9ab2d84f0c9e3a5b6d8f102c47';
const urls = [];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="6" fill="#0b1020"/><path d="M8 10h16M8 16h9" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M8.5 22.5l4 3.5 11-11" stroke="#6f86ff" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function write(rel, html) {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

function layout({ rel, title, desc, body, jsonld = [], noindex = false, tool = false, priority = '0.6' }) {
  const urlPath = rel.replace(/index\.html$/, '');
  const canonical = SITE + urlPath;
  if (!noindex && rel !== '404.html') urls.push({ loc: canonical, priority });
  const ld = jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n');
  return `<!doctype html>
<html lang="en" data-pay="${POLAR ? 'polar' : 'paypal'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="TidyStatement">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE}assets/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b1020">
<link rel="icon" href="${BASE}assets/icon.svg" type="image/svg+xml">
<link rel="preload" href="${BASE}assets/fonts/archivo-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${BASE}assets/style.css?v=${V}">
${ld}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap">
<a class="logo" href="${BASE}">${LOGO}<span>TidyStatement</span></a>
<nav class="nav" aria-label="Main">
<a class="hide-xs" href="${BASE}convert/">Converters</a>
<a class="hide-sm" href="${BASE}for/">Software</a>
<a class="hide-sm" href="${BASE}banks/">Banks</a>
<a class="hide-sm" href="${BASE}guides/">Guides</a>
<a href="${BASE}pricing/">Pricing</a>
<a class="btn small" href="${BASE}pricing/" data-unlock>Unlock Pro</a>
</nav></div></header>
<main id="main">
${body}
</main>
<footer class="foot"><div class="wrap">
<div class="cols">
<div><h4>Convert</h4><ul>
<li><a href="${BASE}convert/pdf-to-excel/">PDF to Excel</a></li><li><a href="${BASE}convert/pdf-to-csv/">PDF to CSV</a></li><li><a href="${BASE}convert/pdf-to-qbo/">PDF to QBO</a></li><li><a href="${BASE}convert/csv-to-qbo/">CSV to QBO</a></li><li><a href="${BASE}convert/csv-to-ofx/">CSV to OFX</a></li><li><a href="${BASE}convert/">All converters</a></li></ul></div>
<div><h4>For your software</h4><ul>
<li><a href="${BASE}convert/pdf-to-quickbooks-online/">QuickBooks Online</a></li><li><a href="${BASE}convert/pdf-to-qbo/">QuickBooks Desktop</a></li><li><a href="${BASE}convert/pdf-to-xero/">Xero</a></li><li><a href="${BASE}convert/pdf-to-qfx/">Quicken</a></li><li><a href="${BASE}convert/pdf-to-ynab/">YNAB</a></li><li><a href="${BASE}for/">All software</a></li></ul></div>
<div><h4>Learn</h4><ul>
<li><a href="${BASE}guides/">Guides</a></li><li><a href="${BASE}banks/">Supported banks</a></li><li><a href="${BASE}tools/qbo-viewer/">QBO file viewer</a></li><li><a href="${BASE}tools/ofx-viewer/">OFX file viewer</a></li><li><a href="${BASE}guides/qbo-qfx-ofx-qif-difference/">QBO vs QFX vs OFX vs QIF</a></li></ul></div>
<div><h4>TidyStatement</h4><ul>
<li><a href="${BASE}pricing/">Pricing</a></li><li><a href="${BASE}scanned-bank-statement-to-excel/">Scanned statements (OCR)</a></li><li><a href="${BASE}credit-card-statement-converter/">Credit card statements</a></li><li><a href="${BASE}use/accountants-and-bookkeepers/">For accountants</a></li><li><a href="${BASE}alternatives/online-bank-statement-converters/">Why no upload</a></li><li><a href="${BASE}contact/">Contact</a></li><li><a href="${BASE}privacy/">Privacy</a></li><li><a href="${BASE}terms/">Terms</a></li></ul></div>
</div>
<p class="legal">© ${new Date().getFullYear()} TidyStatement. Statements are converted in your browser and never uploaded. TidyStatement is an independent tool and is not affiliated with, endorsed by or sponsored by any bank or software company named on this site. All trademarks belong to their owners.</p>
</div></footer>
${tool ? `<script src="${BASE}assets/vendor/fflate.min.js?v=${V}"></script>\n<script src="${BASE}assets/core.js?v=${V}"></script>` : ''}
<script src="${BASE}assets/app.js?v=${V}"></script>
</body>
</html>
`;
}

const toolBlock = ({ to = 'xlsx', order = '', currency = '', demo = false } = {}) =>
  `<div class="tool"><div id="ts-app"${demo ? ' data-demo="1"' : ''} data-to="${to}"${order ? ` data-order="${order}"` : ''}${currency ? ` data-currency="${currency}"` : ''}><noscript><p>TidyStatement converts files inside your browser, so it needs JavaScript switched on.</p></noscript></div></div>`;
const ticks = '<ul class="ticks"><li>Nothing is uploaded</li><li>Scans and photos too</li><li>Every row checked against the balance</li><li>No account</li></ul>';
const crumbs = items => `<nav class="crumbs" aria-label="Breadcrumb">${items.map((c, i) => i < items.length - 1 ? `<a href="${BASE}${c[1]}">${esc(c[0])}</a> › ` : esc(c[0])).join('')}</nav>`;
const crumbLd = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[0], item: SITE + c[1] })) });
const faqHtml = faqs => `<div class="faq">${faqs.map(f => `<details><summary>${esc(f[0])}</summary><p>${f[1]}</p></details>`).join('')}</div>`;
const faqLd = faqs => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f[0], acceptedAnswer: { '@type': 'Answer', text: f[1].replace(/<[^>]+>/g, '') } })) });
const steps = list => `<ol class="steps">${list.map(s => `<li>${s}</li>`).join('')}</ol>`;
const comboSlug = (from, to) => `${from}-to-${to}`;
const comboName = (from, to) => `${FORMATS[from].name} to ${FORMATS[to].name}`;

const COMMON_FAQ = [
  ['Is my bank statement uploaded to a server?', 'No. The file is opened by code running inside your browser tab and converted on your own device. You can load the page, disconnect from the internet and it still works. The only things this site sends are an anonymous page count and, if you buy Pro, a licence check.'],
  ['Does it work with scanned or photographed statements?', 'Yes. Scanned PDFs and photos are read with text recognition that runs on your own device, so they are not uploaded either. Clear, straight scans work best. Where the statement prints a running balance, every row is checked against it and any row that cannot be confirmed is marked “check” so you know exactly what to compare. Text recognition currently covers English-language statements.'],
  ['What does the free version include?', 'Everything, for statements of up to 20 transactions. Longer statements are shown in full on screen so you can check the result, and the free download contains the first 20 rows. Pro removes the limit for a one-time payment of $19.'],
  ['Can I convert several statements at once?', 'Yes. Drop several files together and they are combined into one list in the order you added them, ready to download as a single file.'],
  ['My PDF is password-protected. Will it work?', 'Yes. You are asked for the password and it is used on your device only to open the file.']
];

/* ---------- home ---------- */
function home() {
  const faqs = [...COMMON_FAQ,
    ['Which formats can it read and write?', 'It reads PDF, CSV, Excel (.xlsx), OFX, QFX, QBO and QIF. It writes Excel, CSV, QBO for QuickBooks, QFX for Quicken, OFX, QIF and the CSV layouts Xero, QuickBooks Online and YNAB expect.'],
    ['How do I know the conversion is correct?', 'Every row is shown before you download. When a statement prints a running balance, each amount is checked against it and a “balances check out” badge appears when all rows agree.']];
  const body = `
<div class="wrap">
<section class="hero hero-home">
<div><p class="eyebrow"><b>✓</b> Converted on your device, never uploaded</p>
<h1>Bank statements, converted and proven.</h1></div>
<p class="lead">Drop a PDF, a scan or an export. Every row is ticked against the running balance and the totals are proven before you download a file for Excel, QuickBooks or Xero.</p>
<p class="formatline"><span>Reads</span> PDF · Scan · Photo · CSV · Excel · OFX · QFX · QBO · QIF <span>Writes</span> Excel · CSV · QBO · QFX · OFX · QIF · Xero · YNAB · Custom</p>
</section>
${toolBlock({ to: 'xlsx', demo: true })}
<section class="section">
<h2>How it works</h2>
${steps(['<strong>Drop your statement.</strong> A PDF from online banking, a scanned PDF or photo, a CSV or Excel export, or an OFX, QFX, QBO or QIF file.', '<strong>See what was verified.</strong> Each row that agrees with the statement’s running balance gets a ✓. Anything that could not be confirmed is marked “check”, so you know exactly which rows to compare.', '<strong>Download.</strong> Pick the format your software wants and save the file.'])}
</section>
<section class="section">
<h2>More than a converter</h2>
<ul class="cards">
<li class="card"><h3>Proof for the whole statement</h3><p>Opening balance plus money in, minus money out, must equal the closing balance. You see that sum for every file, and a warning if it does not add up.</p></li>
<li class="card"><h3>Several accounts at once</h3><p>Drop statements from all your accounts together and name each one. Transfers between your own accounts are linked, and you can link or unlink any pair yourself. A combined table shows real income, spending and closing balance for each account and for all of them together.</p></li>
<li class="card"><h3>Payee rules that remember</h3><p>“Contains AMZN → Amazon, Office supplies.” Set a rule once and it is applied to every statement you convert on this device.</p></li>
<li class="card"><h3>Your own export layout</h3><p>Pick the columns, their order, the date format, separator and sign convention. The layout is saved for next time.</p></li>
</ul>
</section>
<section class="section">
<h2>Why convert on your own device?</h2>
<p class="prose">A statement shows your name, address, account number, income and every payment you make. Most converters upload it to their servers to process it. TidyStatement does the work in your browser instead, so there is no copy of your statement anywhere else.</p>
<div class="scroll"><table class="cmp"><thead><tr><th></th><th>TidyStatement</th><th>Typical online converter</th></tr></thead><tbody>
<tr><td>Where the statement is processed</td><td><strong>On your device</strong></td><td>On the provider’s servers</td></tr>
<tr><td>Account needed</td><td><strong>No</strong></td><td>Usually</td></tr>
<tr><td>Works offline once loaded</td><td><strong>Yes</strong></td><td>No</td></tr>
<tr><td>Price for regular use</td><td><strong>$19 once</strong></td><td>Monthly subscription or page credits</td></tr>
<tr><td>Scanned statements and photos</td><td><strong>Yes, read on your device</strong></td><td>Yes, after upload</td></tr>
<tr><td>Rows checked against the running balance</td><td><strong>Every row</strong></td><td>Varies</td></tr>
</tbody></table></div>
</section>
<section class="section">
<h2>Popular conversions</h2>
<ul class="linkgrid">${['pdf-excel', 'pdf-csv', 'pdf-qbo', 'pdf-quickbooks-online', 'pdf-xero', 'pdf-qfx', 'csv-qbo', 'csv-ofx', 'csv-qfx', 'csv-xero', 'excel-qbo', 'qfx-qbo', 'ofx-qbo', 'qbo-csv', 'qif-csv', 'pdf-ynab'].map(c => { const [f, ...t] = c.split('-'); const to = t.join('-'); return `<li><a href="${BASE}convert/${comboSlug(f, to)}/">${comboName(f, to)}</a></li>`; }).join('')}</ul>
<p><a href="${BASE}convert/">See all converters</a> · <a href="${BASE}banks/">Browse by bank</a> · <a href="${BASE}for/">Browse by accounting software</a> · <a href="${BASE}credit-card-statement-converter/">Credit card statements</a> · <a href="${BASE}scanned-bank-statement-to-excel/">Scanned statements</a></p>
<h2>Who uses it</h2>
<ul class="linkgrid">${[['accountants-and-bookkeepers', 'Accountants and bookkeepers'], ['tax-return', 'Tax returns'], ['mortgage-and-loan-applications', 'Mortgage and loan applications'], ['landlords', 'Landlords'], ['small-business', 'Small businesses']].map(u => `<li><a href="${BASE}use/${u[0]}/">${u[1]}</a></li>`).join('')}</ul>
</section>
<section class="section">
<h2>Simple pricing</h2>
<div class="pricing">
<div class="plan"><h3>Free</h3><div class="price">$0</div><ul><li>Every input and output format</li><li>Full on-screen preview of every row</li><li>Download up to 20 transactions per conversion</li></ul></div>
<div class="plan pro"><h3>Pro</h3><div class="price">$19 <small>one-time</small></div><ul><li>Unlimited transactions and files</li><li>No subscription and no account</li><li>Excel Summary sheet: totals by month and category</li><li>Works on all your browsers with one key</li></ul><button class="btn big" data-unlock>Unlock Pro</button></div>
</div>
</section>
<section class="section">
<h2>Questions</h2>
${faqHtml(faqs)}
</section>
</div>`;
  write('index.html', layout({
    rel: 'index.html', tool: true, priority: '1.0',
    title: 'TidyStatement – Private Bank Statement Converter (PDF, Scans, CSV to Excel, QBO, OFX)',
    desc: 'Convert bank statements from PDF, scans, photos, CSV or Excel to Excel, CSV, QuickBooks QBO, Quicken QFX, OFX, QIF and Xero. Runs in your browser with every row checked against the balance. Nothing is uploaded.',
    body,
    jsonld: [{ '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'TidyStatement', applicationCategory: 'FinanceApplication', operatingSystem: 'Any (web browser)', url: SITE, description: 'Bank statement converter that runs in the browser. Converts PDF, CSV and Excel statements to Excel, CSV, QBO, QFX, OFX, QIF and Xero formats without uploading the file.', offers: [{ '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'USD' }, { '@type': 'Offer', name: 'Pro lifetime licence', price: '19', priceCurrency: 'USD' }] }, faqLd(faqs)]
  }));
}

/* ---------- converters ---------- */
function converters() {
  const all = [];
  for (const from of Object.keys(COMBOS)) for (const to of COMBOS[from]) all.push([from, to]);
  for (const [from, to] of all) {
    const F = FORMATS[from], T = FORMATS[to], slug = comboSlug(from, to), name = comboName(from, to);
    const bankish = from === 'pdf' || from === 'csv' || from === 'excel';
    const h1 = from === 'pdf' ? `Convert a PDF bank statement to ${T.name}` : `Convert ${F.name} to ${T.name}`;
    const lead = `Turn ${from === 'pdf' ? 'a PDF bank or credit card statement' : 'your ' + F.noun} into ${TARGET_BLURB[to]}. The conversion runs in your browser, so the file is never uploaded.`;
    const faqs = [
      [`How do I convert ${F.name} to ${T.name}?`, `Drop the ${F.noun} onto this page, check the preview table, choose ${T.name} and download. It takes a few seconds and nothing is installed.`],
      [`Is this ${name} converter free?`, 'Yes for statements of up to 20 transactions. Longer statements are previewed in full, and the free download contains the first 20 rows. Unlimited conversions cost $19 once.'],
      ...(to === 'qbo' ? [['Will QuickBooks accept the file?', 'The .qbo file is written in the Web Connect format with a bank ID (INTU.BID) that current QuickBooks versions recognise, an account block and a unique ID for every transaction. If your version of QuickBooks Desktop is past its supported window, Intuit blocks all Web Connect imports regardless of the file.']] : []),
      ...(to === 'qfx' ? [['Will Quicken accept the file?', 'The .qfx file is written in the Web Connect format with a bank ID (INTU.BID) and unique transaction IDs. Quicken checks the bank ID against its own list of institutions; if your accountant or bank has given you a specific ID you can enter it as a custom value.']] : []),
      ...(from === 'pdf' ? [['Which PDF statements work?', 'Text-based statements, which is what banks provide when you download a statement from online banking. Layouts with one amount column, separate money-in and money-out columns, running balances and multi-line descriptions are handled. Scanned PDFs and photos are read with on-device text recognition, and rows that cannot be confirmed against the running balance are marked for you to check.']] : []),
      ...COMMON_FAQ.slice(0, 2)
    ];
    const related = [...COMBOS[from].filter(t => t !== to).map(t => [from, t]), ...Object.keys(COMBOS).filter(f => f !== from && COMBOS[f].includes(to)).map(f => [f, to])].slice(0, 12);
    const cr = [['Home', ''], ['Converters', 'convert/'], [name, `convert/${slug}/`]];
    const body = `
<div class="wrap">
<section class="hero">${crumbs(cr)}
<h1>${esc(h1)}</h1>
<p class="lead">${lead}</p>
${ticks}
</section>
${toolBlock({ to: TARGET_ID[to] })}
<section class="section prose">
<h2>How to convert ${esc(F.name)} to ${esc(T.name)}</h2>
${steps([`<strong>Add your file.</strong> ${SOURCE_TIPS[from]}`, `<strong>Check the preview.</strong> Every transaction is listed with its date, description and amount. ${bankish ? 'Money out is negative, money in is positive. For credit card statements tick “Flip signs” so purchases are negative.' : 'Use the ± and × buttons to correct or remove individual rows.'}`, `<strong>Download ${esc(T.name)}.</strong> ${esc(T.name)} is already selected. Set the options underneath if there are any, then download.`])}
<h2>What to do with the ${esc(T.name)} file</h2>
${steps(IMPORT_STEPS[to])}
<p class="muted">Menu names can differ slightly between software versions.</p>
${fieldMap(from, to)}
<h2>About the two formats</h2>
<p><strong>${esc(F.name)}.</strong> ${F.about}</p>
<p><strong>${esc(T.name)}.</strong> ${T.about}</p>
<div class="callout"><p><strong>Private by design.</strong> This page reads your ${esc(F.noun)} with code running on your own computer. There is no upload step and no copy kept anywhere. You can check it: load the page, go offline, and the conversion still works.</p></div>
<h2>Questions</h2>
${faqHtml(faqs)}
<h2>Related converters</h2>
<ul class="linkgrid">${related.map(([f, t]) => `<li><a href="${BASE}convert/${comboSlug(f, t)}/">${comboName(f, t)}</a></li>`).join('')}</ul>
</section>
</div>`;
    const titleMain = from === 'pdf' ? `Convert PDF Bank Statement to ${T.name}` : `Convert ${F.name} to ${T.name}`;
    write(`convert/${slug}/index.html`, layout({
      rel: `convert/${slug}/index.html`, tool: true, priority: from === 'pdf' || from === 'csv' ? '0.9' : '0.7',
      title: `${titleMain} – Free, Private, In Your Browser | TidyStatement`,
      desc: `${from === 'pdf' ? `Convert a PDF bank statement to ${T.name}` : `Convert ${F.name} to ${T.name}`} in seconds. Your file is processed in your browser and never uploaded. Free for up to 20 transactions, $19 once for unlimited.`,
      body, jsonld: [crumbLd(cr), faqLd(faqs)]
    }));
  }
  const groups = Object.keys(COMBOS).map(from => `<h2>From ${esc(FORMATS[from].name)}</h2><ul class="linkgrid">${COMBOS[from].map(to => `<li><a href="${BASE}convert/${comboSlug(from, to)}/">${comboName(from, to)}</a></li>`).join('')}</ul>`).join('');
  write('convert/index.html', layout({
    rel: 'convert/index.html', priority: '0.8',
    title: 'Bank Statement Converters – PDF, CSV, Excel, QBO, QFX, OFX, QIF | TidyStatement',
    desc: 'Every TidyStatement converter in one place: PDF to Excel, CSV to QBO, QFX to QBO, OFX to CSV and more. All run in your browser without uploading your statement.',
    body: `<div class="wrap"><section class="hero">${crumbs([['Home', ''], ['Converters', 'convert/']])}<h1>All bank statement converters</h1><p class="lead">Pick what you have and what you need. Every converter runs in your browser, so your file is never uploaded.</p></section><h2>File viewers</h2><ul class="linkgrid">${Object.keys(VIEWERS).map(k => `<li><a href="${BASE}tools/${k}-viewer/">${VIEWERS[k].name} file viewer</a></li>`).join('')}</ul>${groups}</div>`
  }));
}

/* ---------- banks ---------- */
function banks() {
  const list = BANKS.map(([name, cc, type]) => ({ name, cc, type, slug: slugify(name) }));
  const softLabel = { qbo: 'QuickBooks Desktop (.qbo)', 'quickbooks-online': 'QuickBooks Online', qfx: 'Quicken (.qfx)', excel: 'Excel', ynab: 'YNAB', xero: 'Xero', ofx: 'OFX', csv: 'CSV', qif: 'QIF' };
  for (const b of list) {
    const C = COUNTRIES[b.cc], isCard = b.type === 'card';
    const what = isCard ? 'card statement' : 'statement';
    const primary = C.soft[0];
    const faqs = [
      [`How do I convert a ${b.name} ${what} to Excel?`, `Download the ${what} from ${b.name} as a PDF or CSV, drop it onto this page, check the preview and choose Excel. The conversion runs on your device.`],
      [`Is my ${b.name} statement uploaded anywhere?`, 'No. The file is read by code running in your browser and is never sent to a server. You can confirm it by going offline after the page has loaded: the conversion still works.'],
      [`Does TidyStatement work with every ${b.name} statement layout?`, `It reads the text in the PDF and looks for dated rows with amounts, so it copes with most layouts without bank-specific templates. Every row is shown before you download, and when the ${what} prints a running balance each row is checked against it. If your layout does not convert cleanly, use the contact page to tell us which one and we will look at it.`],
      [`Can I import a ${b.name} ${what} into ${softLabel[primary].replace(/ \(.*\)/, '')}?`, `Yes. After the ${what} is read, choose ${softLabel[primary]} as the download format${isCard ? ', tick “Flip signs” so purchases are negative and set the account type to Credit card' : ''}, then import the file.`],
      ['Is TidyStatement connected to my bank?', `No. TidyStatement is an independent tool. It is not affiliated with ${b.name}, never asks for your banking login and only reads the files you choose.`]
    ];
    const same = list.filter(o => o.cc === b.cc && o.slug !== b.slug).slice(0, 14);
    const cr = [['Home', ''], ['Banks', 'banks/'], [b.name, `bank/${b.slug}/`]];
    const body = `
<div class="wrap">
<section class="hero">${crumbs(cr)}
<h1>${esc(b.name)} statement converter</h1>
<p class="lead">Turn ${esc(b.name)} ${isCard ? 'card ' : ''}statements into clean Excel, CSV, QBO, QFX, OFX or QIF files. The conversion runs in your browser, so your statement is never uploaded.</p>
${ticks}
</section>
${toolBlock({ to: TARGET_ID[primary], order: C.order, currency: C.currency })}
<section class="section prose">
<h2>Converting a ${esc(b.name)} ${what}</h2>
<p>${TYPE_COPY[b.type](esc(b.name))}</p>
${steps([`<strong>Get the ${what}.</strong> Sign in to ${esc(b.name)}, open the account and look for Statements or Documents to download the PDF. If there is a Download or Export option on the transaction list, a CSV export also works and is often the cleanest source.`, `<strong>Drop it here.</strong> The file is read on your device. A PDF downloaded from online banking gives the cleanest result; scans and photos are read with on-device text recognition.`, `<strong>Check and download.</strong> Review the rows, pick ${softLabel[primary]} or any other format, and save the file.`])}
<h2>${esc(C.name === 'Worldwide' ? 'Statement details' : C.name + ' statement details')} it handles</h2>
<ul>
<li><strong>Dates</strong> written like ${C.dateEx}. Where a date such as 03/04 could be read two ways, it is read ${C.order === 'DMY' ? 'day first' : 'month first'} on this page, and you can change that under “Adjust”.</li>
<li><strong>Columns</strong> such as ${C.cols}.</li>
<li><strong>Running balances.</strong> When the statement prints a balance on each line, every amount is checked against it and the result is shown next to the file name.</li>
<li><strong>Currency.</strong> QBO, QFX and OFX files are written in ${C.currency} by default on this page. Change it in the export options if the account is in another currency.</li>
</ul>
<h2>Where the file goes next</h2>
<p>Common destinations for ${esc(b.name)} customers are ${C.softNames}. Step-by-step pages: <a href="${BASE}bank/${b.slug}/to-excel/">${esc(b.name)} statement to Excel</a> and <a href="${BASE}bank/${b.slug}/to-quickbooks/">${esc(b.name)} statement to QuickBooks</a>. Or pick a converter:</p>
<ul class="linkgrid">${C.soft.map(t => `<li><a href="${BASE}convert/${comboSlug('pdf', t)}/">PDF to ${esc(FORMATS[t].name)}</a></li>`).join('')}<li><a href="${BASE}convert/csv-to-qbo/">CSV to QBO</a></li></ul>
<h2>Questions</h2>
${faqHtml(faqs)}
${same.length ? `<h2>Other ${esc(C.name === 'Worldwide' ? 'providers' : C.name + ' banks')}</h2><ul class="linkgrid">${same.map(o => `<li><a href="${BASE}bank/${o.slug}/">${esc(o.name)}</a></li>`).join('')}</ul>` : ''}
<p class="muted">TidyStatement is not affiliated with ${esc(b.name)}. ${esc(b.name)} is a trademark of its owner and is used here only to describe compatibility.</p>
</section>
</div>`;
    write(`bank/${b.slug}/index.html`, layout({
      rel: `bank/${b.slug}/index.html`, tool: true, priority: '0.7',
      title: `${b.name} Statement Converter – PDF to Excel, CSV, ${softLabel[primary].replace(/ \(.*\)/, '')} | TidyStatement`,
      desc: `Convert ${b.name} ${isCard ? 'card ' : ''}statements from PDF or CSV to Excel, CSV, QBO, OFX or QIF. Private: runs in your browser, nothing is uploaded. Free for up to 20 transactions.`,
      body, jsonld: [crumbLd(cr), faqLd(faqs)]
    }));
  }
  const byC = {};
  list.forEach(b => (byC[b.cc] = byC[b.cc] || []).push(b));
  const groups = Object.keys(COUNTRIES).filter(c => byC[c]).map(c => `<h2>${esc(COUNTRIES[c].name)}</h2><ul class="linkgrid">${byC[c].map(b => `<li><a href="${BASE}bank/${b.slug}/">${esc(b.name)}</a></li>`).join('')}</ul>`).join('');
  write('banks/index.html', layout({
    rel: 'banks/index.html', priority: '0.8',
    title: `Bank Statement Converter by Bank – ${list.length} Banks | TidyStatement`,
    desc: `Convert statements from Chase, Bank of America, Barclays, HSBC, HDFC, Commonwealth Bank, Wise and ${list.length - 7} more banks to Excel, CSV, QBO and OFX, privately in your browser.`,
    body: `<div class="wrap"><section class="hero">${crumbs([['Home', ''], ['Banks', 'banks/']])}<h1>Convert statements from your bank</h1><p class="lead">TidyStatement does not use bank-specific templates: it reads the dated rows and amounts in any text-based statement. These pages set sensible defaults for each bank’s country, such as date order and currency. If your bank is not listed, the <a href="${BASE}">main converter</a> works the same way.</p></section><ul class="linkgrid">${Object.keys(COUNTRIES).filter(c => c !== 'GL' && byC[c]).map(c => `<li><a href="${BASE}country/${slugify(COUNTRIES[c].name)}/">${esc(COUNTRIES[c].name)}</a></li>`).join('')}</ul>${groups}</div>`
  }));
  return list.length;
}

/* ---------- guides ---------- */
function guides() {
  for (const g of GUIDES) {
    const cr = [['Home', ''], ['Guides', 'guides/'], [g.title, `guides/${g.slug}/`]];
    const others = GUIDES.filter(o => o.slug !== g.slug);
    write(`guides/${g.slug}/index.html`, layout({
      rel: `guides/${g.slug}/index.html`, priority: '0.8', title: `${g.title} | TidyStatement`, desc: g.desc,
      body: `<div class="wrap"><article class="prose"><section class="hero" style="padding-bottom:0">${crumbs([['Home', ''], ['Guides', 'guides/'], ['Guide', `guides/${g.slug}/`]])}<h1>${esc(g.title)}</h1><p class="lead">${esc(g.desc)}</p></section>${g.body.replaceAll('{BASE}', BASE)}
<div class="callout"><p><strong>Convert a statement now.</strong> <a href="${BASE}">Open the converter</a>, drop in a PDF, CSV or Excel statement and download the format you need. It runs in your browser and nothing is uploaded.</p></div>
<h2>More guides</h2><ul>${others.map(o => `<li><a href="${BASE}guides/${o.slug}/">${esc(o.title)}</a></li>`).join('')}</ul></article></div>`,
      jsonld: [crumbLd(cr), { '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.desc, datePublished: '2026-12-26', dateModified: TODAY, author: { '@type': 'Organization', name: 'TidyStatement' }, publisher: { '@type': 'Organization', name: 'TidyStatement' }, mainEntityOfPage: SITE + `guides/${g.slug}/` }]
    }));
  }
  write('guides/index.html', layout({
    rel: 'guides/index.html', priority: '0.7', title: 'Guides: Importing Bank Statements into QuickBooks, Xero, Quicken and Excel | TidyStatement',
    desc: 'Plain-language guides to bank file formats, failed imports and getting statements into QuickBooks, Xero, Quicken and Excel.',
    body: `<div class="wrap"><section class="hero">${crumbs([['Home', ''], ['Guides', 'guides/']])}<h1>Guides</h1><p class="lead">Short, practical explanations of bank file formats and how to get statements into your software.</p></section><ul class="cards">${GUIDES.map(g => `<li class="card"><h3><a href="${BASE}guides/${g.slug}/">${esc(g.title)}</a></h3><p>${esc(g.desc)}</p></li>`).join('')}</ul></div>`
  }));
}


/* ---------- what is inside each file, and where each part goes ---------- */
const OFX_SAMPLE = `<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20260314120000
<TRNAMT>-42.50
<FITID>202603140001
<NAME>CITY WATER UTILITY
<MEMO>ACCOUNT 4471 MARCH
</STMTTRN>`;
const QIF_SAMPLE = `!Type:Bank
D03/14/2026
T-42.50
N1042
PCity Water Utility
MAccount 4471 March
^`;
const READS = {
  ofxlike: { sample: OFX_SAMPLE, intro: 'one transaction is a block of tagged lines', rows: [['DTPOSTED', 'the date the transaction posted', 'date'], ['TRNAMT', 'the amount, negative for money out', 'amount'], ['NAME', 'the payee or description', 'desc'], ['MEMO', 'extra detail, when the bank supplies it', 'memo'], ['CHECKNUM', 'the cheque number, when there is one', 'ref']], note: 'TRNTYPE and FITID are not needed in a spreadsheet: the sign of the amount already says whether money came in or went out.' },
  qif: { sample: QIF_SAMPLE, intro: 'each line starts with a letter that says what it holds, and a caret (^) ends the transaction', rows: [['D', 'the date, in the order your software used (3/14/2026, 14/3/2026 or the old 3/14\'26 style)', 'date'], ['T', 'the amount, negative for money out (U is read when T is missing)', 'amount'], ['P', 'the payee', 'desc'], ['M', 'the memo', 'memo'], ['N', 'the cheque or reference number', 'ref']], note: 'QIF does not say whether dates are month-first or day-first. The order is worked out from the dates themselves, and you can set it by hand if every date in the file is ambiguous.' }
};
const LANDS = {
  csv: { date: 'Date', amount: 'Amount, and also Money out or Money in', desc: 'Description', memo: 'added to Description after the payee', ref: 'Reference', extra: 'A Category column is added as well. You can change the columns with the Custom CSV option.' },
  excel: { date: 'Date, as a real Excel date', amount: 'Amount, as a real number, and also Money out or Money in', desc: 'Description', memo: 'added to Description after the payee', ref: 'Reference', extra: 'A Category column is added, and Pro adds a Summary sheet with totals by month and by category.' },
  ofxlike: { date: 'DTPOSTED', amount: 'TRNAMT, with TRNTYPE set to DEBIT, CREDIT or CHECK from the sign', desc: 'NAME, cut to the 32 characters the format allows', memo: 'MEMO. When there is no memo, a description longer than 32 characters is kept in full here', ref: 'CHECKNUM, when it is a cheque number on a payment', extra: 'Every transaction also gets a FITID, a unique ID built from its date, amount and description. Import the same file twice and most software recognises the duplicates.' },
  qif: { date: 'D, month-first unless you choose day-first', amount: 'T', desc: 'P', memo: 'M', ref: 'N', extra: 'The file starts with !Type:Bank, or !Type:CCard for a credit card.' },
  xero: { date: '*Date, day-first unless you change it', amount: '*Amount', desc: 'Payee', memo: 'Description', ref: 'Reference', extra: 'Check Number is left empty.' },
  'quickbooks-online': { date: 'Date', amount: 'Amount', desc: 'Description', memo: 'added to Description', ref: 'not used: the three-column layout has no place for it', extra: 'This is the three-column layout QuickBooks Online asks for.' },
  ynab: { date: 'Date', amount: 'Outflow or Inflow, depending on the sign', desc: 'Payee', memo: 'Memo', ref: 'not used', extra: '' }
};
function fieldMap(from, to) {
  const R = READS[from === 'qif' ? 'qif' : ['ofx', 'qfx', 'qbo'].includes(from) ? 'ofxlike' : ''];
  const L = LANDS[['ofx', 'qfx', 'qbo'].includes(to) ? 'ofxlike' : to];
  if (!R || !L) return '';
  const F = FORMATS[from], T = FORMATS[to];
  const bid = to === 'qbo' || to === 'qfx' ? ` The ${esc(T.name)} file also carries the bank ID line (INTU.BID) that ${to === 'qbo' ? 'QuickBooks' : 'Quicken'} checks before it will import.` : '';
  return `<h2>What is inside a ${esc(F.name)} file, and where each part goes</h2>
<p>A ${esc(F.name)} file is plain text: ${R.intro}. This is one made-up transaction:</p>
<pre><code>${esc(R.sample)}</code></pre>
<div class="scroll"><table class="cmp"><thead><tr><th>In the ${esc(F.name)} file</th><th>What it holds</th><th>In the ${esc(T.name)} file</th></tr></thead><tbody>
${R.rows.map(r => `<tr><td><code>${esc(r[0])}</code></td><td>${esc(r[1])}</td><td>${esc(L[r[2]])}</td></tr>`).join('\n')}
</tbody></table></div>
<p>${esc(R.note)} ${esc(L.extra)}${bid}</p>`;
}

/* ---------- static pages ---------- */
function staticPages() {
  const pfaq = [
    ['Is it really a one-time payment?', 'Yes. You pay $19 once and Pro stays unlocked. There is no renewal and no account.'],
    ['How do I get Pro after paying?', (POLAR ? 'Payment is taken by card through Polar, our payment provider, which also adds any sales tax or VAT your country requires.' : 'Payment is taken by PayPal, by PayPal balance or card.') + ' You are returned to this site and your licence key is shown within a few seconds. The browser you paid in is unlocked automatically.'],
    ['Can I use it on more than one computer?', 'Yes. Enter the same licence key in each browser you use. The key is for one person; if a whole team needs it, each person should have their own.'],
    ['What if it does not work with my statements?', 'Try it first: the free version shows every converted row before you pay, so you can see whether your statement converts properly. If you buy Pro and it does not do what this page says, write to us within 14 days through the contact page and we will refund you.'],
    ['Do you see my statements if I buy Pro?', 'No. Pro only removes the row limit. Statements are still converted on your device and never uploaded.'],
    ['I lost my licence key.', POLAR ? 'Open “Unlock Pro”, choose “Lost your key?” and enter the email you paid with and the order or invoice number from your receipt.' : 'Open “Unlock Pro”, choose “Lost your key?” and enter the PayPal email you paid with and the transaction ID from your PayPal receipt.']
  ];
  write('pricing/index.html', layout({
    rel: 'pricing/index.html', priority: '0.8', title: 'Pricing – $19 One-Time, No Subscription | TidyStatement',
    desc: 'TidyStatement is free for statements of up to 20 transactions. Unlimited conversions cost $19 once. No subscription, no account, nothing uploaded.',
    body: `<div class="wrap"><section class="hero">${crumbs([['Home', ''], ['Pricing', 'pricing/']])}<h1>Pay once. Convert forever.</h1><p class="lead">Most statement converters charge every month or sell page credits. TidyStatement has one price.</p></section>
<div class="pricing">
<div class="plan"><h3>Free</h3><div class="price">$0</div><ul><li>All input formats: PDF, CSV, Excel, OFX, QFX, QBO, QIF</li><li>All output formats</li><li>Full preview of every row, with balance check</li><li>Tidy descriptions, categories, sort and de-duplicate</li><li>Download up to 20 transactions per conversion</li></ul><a class="btn ghost" href="${BASE}">Use the converter</a></div>
<div class="plan pro"><h3>Pro</h3><div class="price">$19 <small>one-time</small></div><ul><li><strong>Unlimited</strong> transactions and files</li><li>Combine a year of statements into one sorted file, duplicates removed</li><li>Excel Summary sheet: totals by month and by category</li><li>One key for all your browsers</li><li>All future improvements included</li><li>Still private: nothing is uploaded</li></ul><button class="btn big" data-unlock>Unlock Pro for $19</button><p class="muted" style="font-size:.88rem;margin:10px 0 0">Secure payment by PayPal or card.</p></div>
</div>
<section class="section narrow"><h2>Questions</h2>${faqHtml(pfaq)}</section></div>`,
    jsonld: [faqLd(pfaq)]
  }));

  write('thanks/index.html', layout({
    rel: 'thanks/index.html', noindex: true, title: 'Thank you | TidyStatement', desc: 'Confirming your payment.',
    body: `<div class="wrap narrow"><section class="hero center" id="ts-thanks"><h1>Confirming your payment…</h1><div class="spinner" role="status" aria-label="Waiting for confirmation"></div><p class="lead" style="margin:0 auto">This usually takes a few seconds. Please keep this page open.</p></section></div>`
  }));

  write('contact/index.html', layout({
    rel: 'contact/index.html', priority: '0.3', title: 'Contact | TidyStatement', desc: 'Get help with a conversion, a licence key or a refund.',
    body: `<div class="wrap narrow"><section class="hero">${crumbs([['Home', ''], ['Contact', 'contact/']])}<h1>Contact</h1><p class="lead">Questions about a conversion, a licence key or a refund? Send a message and we reply by email, usually within two working days.</p></section>
<form id="ts-contact" class="tool" style="display:grid;gap:14px">
<label class="f">Your email<input class="field" type="email" name="email" required autocomplete="email"></label>
<label class="f">Message<textarea class="field" name="message" rows="6" required minlength="5" placeholder="If a statement did not convert properly, tell us the bank and the country. Please do not paste account numbers."></textarea></label>
<div><button class="btn" type="submit">Send message</button></div><p class="msg" id="ts-contact-msg" role="status"></p></form>
<p class="muted">Please do not send statements or account details. We never need them to help you.</p></div>`
  }));

  write('privacy/index.html', layout({
    rel: 'privacy/index.html', priority: '0.3', title: 'Privacy | TidyStatement', desc: 'What TidyStatement does and does not collect. Statements are converted in your browser and never uploaded.',
    body: `<div class="wrap"><article class="prose"><section class="hero" style="padding-bottom:0">${crumbs([['Home', ''], ['Privacy', 'privacy/']])}<h1>Privacy</h1><p class="lead">The short version: your statements stay on your device.</p></section>
<h2>Your statements</h2><p>Files you add are opened and converted by code running in your browser. They are not uploaded, and neither the transactions nor the file names are sent anywhere. Scanned statements and photos are read by a text-recognition engine that is downloaded to your browser and runs on your device, so they are not uploaded either. Closing the tab discards them.</p>
<h2>What this site does send</h2><ul>
<li><strong>Anonymous counts.</strong> When a page loads, and when a conversion or download happens, the site adds one to a counter, for example “page /convert/pdf-to-excel/ viewed”, “a PDF was converted” or “a PDF could not be read (damaged file)”. The count records the page address and the website that linked to us. It contains no identifier, no cookie and nothing from your statement.</li>
<li><strong>Licence checks.</strong> If you enter a licence key, the key is sent to our licence service to confirm it is valid.</li>
<li><strong>Contact form.</strong> If you write to us, we receive your email address and message so we can reply.</li></ul>
<h2>Purchases</h2><p>${POLAR ? 'Payments are handled by Polar (Polar Software Inc.), which sells the licence to you as merchant of record and processes your card through Stripe. We receive the order confirmation Polar sends to sellers: your email address, country, the amount and the order number. Purchases made before we moved to Polar were handled by PayPal, and for those we hold the same details from PayPal.' : 'Payments are handled by PayPal. We receive the confirmation PayPal sends to sellers: your PayPal email address, country, the amount and the transaction ID.'} We store these with your licence key so you can recover the key later and so we can process refunds. We never see your card details.</p>
<h2>What is stored in your browser</h2><p>Your export preferences and, if you have one, your licence key are kept in your browser’s local storage. Clearing site data removes them.</p>
<h2>Hosting</h2><p>The pages are served by GitHub Pages and the licence service runs on Supabase. Like any web host, they process your IP address to deliver the page. We do not receive or keep it.</p>
<h2>Questions or deletion requests</h2><p>Use the <a href="${BASE}contact/">contact page</a>. We will delete purchase records on request where the law allows.</p>
<p class="muted">Last updated ${TODAY}.</p></article></div>`
  }));

  write('terms/index.html', layout({
    rel: 'terms/index.html', priority: '0.3', title: 'Terms | TidyStatement', desc: 'Terms of use and refund policy for TidyStatement.',
    body: `<div class="wrap"><article class="prose"><section class="hero" style="padding-bottom:0">${crumbs([['Home', ''], ['Terms', 'terms/']])}<h1>Terms of use</h1></section>
<h2>The service</h2><p>TidyStatement is a tool that converts bank statement files in your web browser. You may use the free version for personal or business purposes.</p>
<h2>Pro licence</h2><p>A Pro licence is a one-time purchase that removes the row limit. It is licensed to one person and can be used on that person’s own browsers and devices. Please do not share or publish your key; keys that are shared publicly may be disabled.</p>
<h2>Refunds</h2><p>The free version shows the full result before you pay, so please test your statements first. If Pro does not do what this site describes, contact us within 14 days of purchase and we will refund the payment through ${POLAR ? 'the payment provider you paid with' : 'PayPal'}.</p>
<h2>Check your results</h2><p>Statement layouts vary widely and automatic conversion can make mistakes. Always review the converted transactions against your statement before relying on them for accounting, tax or legal purposes. TidyStatement is provided “as is”, without warranty, and our liability is limited to the amount you paid for the licence, to the extent the law allows.</p>
<h2>Not financial advice</h2><p>TidyStatement is a file conversion tool. It is not an accounting, tax or financial advice service.</p>
<h2>Independence</h2><p>TidyStatement is not affiliated with any bank or with Intuit, Xero, Microsoft or any other company whose products are mentioned on this site. Product names are used only to describe compatibility.</p>
<h2>Contact</h2><p>Use the <a href="${BASE}contact/">contact page</a>.</p>
<p class="muted">Last updated ${TODAY}.</p></article></div>`
  }));

  write('404.html', layout({
    rel: '404.html', noindex: true, title: 'Page not found | TidyStatement', desc: 'Page not found.',
    body: `<div class="wrap narrow"><section class="hero center"><h1>Page not found</h1><p class="lead" style="margin:0 auto 20px">That page does not exist. The converter is on the home page.</p><p><a class="btn big" href="${BASE}">Open the converter</a></p></section></div>`
  }));
}


/* ---------- file viewers ---------- */
function viewers() {
  for (const k of Object.keys(VIEWERS)) {
    const v = VIEWERS[k], slug = `tools/${k}-viewer/`;
    const faqs = [
      [`How do I open a ${v.name} file without ${v.app.split(',')[0].split(' or ')[0]}?`, `Drop the .${k} file onto this page. The transactions inside are listed with date, description and amount. Nothing needs to be installed.`],
      [`Can I convert the ${v.name} file to Excel or CSV?`, 'Yes. After the file is shown, choose Excel or CSV and download. Up to 20 transactions are free; unlimited is $19 once.'],
      ['Is the file uploaded?', 'No. It is read by code running in your browser and never leaves your device.'],
      [`Why will ${v.app.split(',')[0].split(' or ')[0]} not import my ${v.name} file?`, k === 'qif' ? 'Usually the date order (day first or month first) does not match what the program expects, or the program restricts QIF imports to certain account types. Re-create the file with the other date format, or convert it to QFX or OFX.' : 'Most often the bank ID inside the file is missing or not recognised, or the same transactions were imported before and are being skipped. Load the file here and download it again in the same format to write a fresh file with a recognised bank ID.']
    ];
    const cr = [['Home', ''], ['Tools', 'convert/'], [`${v.name} viewer`, slug]];
    const body = `
<div class="wrap">
<section class="hero">${crumbs(cr)}
<h1>${v.name} file viewer: open a .${k} file online</h1>
<p class="lead">See the transactions inside a .${k} file without ${esc(v.app)}. Drop the file below to view it, check the totals and save it as Excel or CSV. The file is read on your device and is not uploaded.</p>
${ticks}
</section>
${toolBlock({ to: 'xlsx' })}
<section class="section prose">
<h2>What is inside a ${v.name} file?</h2>
<p>${v.what}</p>
<h2>How to view a .${k} file</h2>
${steps([`<strong>Drop the file.</strong> ${SOURCE_TIPS[k]}`, '<strong>Read the table.</strong> Each transaction is shown with its date, description, category and amount, with totals for money in and money out at the top.', '<strong>Save it if you need to.</strong> Choose Excel or CSV to keep a spreadsheet copy, or another bank format to use the data in different software.'])}
<h2>Convert it</h2>
<ul class="linkgrid">${COMBOS[k].map(t => `<li><a href="${BASE}convert/${comboSlug(k, t)}/">${comboName(k, t)}</a></li>`).join('')}</ul>
<h2>Questions</h2>
${faqHtml(faqs)}
<p>More background: <a href="${BASE}guides/how-to-open-qbo-qfx-ofx-file/">How to open a QBO, QFX or OFX file</a> and <a href="${BASE}guides/qbo-qfx-ofx-qif-difference/">QBO vs QFX vs OFX vs QIF</a>.</p>
</section>
</div>`;
    write(slug + 'index.html', layout({ rel: slug + 'index.html', tool: true, priority: '0.9',
      title: `${v.name} File Viewer – Open .${k} Files Online, Free and Private | TidyStatement`,
      desc: `Open and view a .${k} file in your browser without ${v.app.split(',')[0]}. See every transaction, then save as Excel or CSV. The file is never uploaded.`,
      body, jsonld: [crumbLd(cr), faqLd(faqs)] }));
  }
}

/* ---------- bank x destination ---------- */
function bankTargets() {
  const list = BANKS.map(([name, cc, type]) => ({ name, cc, type, slug: slugify(name) }));
  const T = {
    'to-excel': { to: 'excel', id: 'xlsx', label: 'Excel', h: n => `Convert a ${n} statement to Excel`, t: n => `Convert ${n} Statement to Excel (PDF or CSV) – Private | TidyStatement` },
    'to-quickbooks': { to: 'qbo', id: 'qbo', label: 'QuickBooks', h: n => `Import a ${n} statement into QuickBooks`, t: n => `Import ${n} Statement into QuickBooks – PDF or CSV to QBO | TidyStatement` }
  };
  for (const b of list) for (const key of Object.keys(T)) {
    const t = T[key], C = COUNTRIES[b.cc], isCard = b.type === 'card', what = isCard ? 'card statement' : 'statement';
    const slug = `bank/${b.slug}/${key}/`;
    const cr = [['Home', ''], ['Banks', 'banks/'], [b.name, `bank/${b.slug}/`], [t.label, slug]];
    const faqs = key === 'to-excel' ? [
      [`Can I open a ${b.name} PDF statement in Excel?`, `Not directly: a PDF has no rows or columns. Convert it first. Drop the ${what} here and download an .xlsx file in which dates are real dates and amounts are real numbers.`],
      [`Does ${b.name} offer an Excel download?`, `Many banks offer a CSV export for recent transactions but not for older statement periods, and the export often needs cleaning up. Converting the PDF ${what} works for any period you can download.`],
      ['Is my statement uploaded?', 'No. The conversion runs in your browser and the file never leaves your device.']
    ] : [
      [`Does this work with QuickBooks Desktop and QuickBooks Online?`, 'Yes. Download the .qbo file for QuickBooks Desktop (File → Utilities → Import → Web Connect Files). For QuickBooks Online you can upload the same .qbo, or choose the QuickBooks Online CSV format instead.'],
      [`${b.name} does not offer a QuickBooks download for the months I need. Will this help?`, `Yes. Bank downloads usually cover only recent months. A PDF ${what} for any period can be converted to a .qbo file here.`],
      ['Is my statement uploaded?', 'No. The conversion runs in your browser and the file never leaves your device.']
    ];
    const body = `
<div class="wrap">
<section class="hero">${crumbs(cr)}
<h1>${esc(t.h(b.name))}</h1>
<p class="lead">${key === 'to-excel' ? `Turn a ${esc(b.name)} PDF or CSV ${what} into a clean Excel workbook with real dates and amounts.` : `Turn a ${esc(b.name)} PDF or CSV ${what} into a .qbo file QuickBooks can import.`} It runs in your browser, so the statement is never uploaded.</p>
${ticks}
</section>
${toolBlock({ to: t.id, order: C.order, currency: C.currency })}
<section class="section prose">
<h2>Steps</h2>
${steps([`<strong>Download the ${what} from ${esc(b.name)}.</strong> Sign in, open the account and find Statements or Documents for the PDF. A CSV export from the transaction list also works.`, `<strong>Drop it on this page.</strong> Check the rows in the preview. ${isCard ? 'For a card statement tick “Flip signs” so purchases are negative.' : 'When the statement prints a running balance, each row is checked against it.'}`, `<strong>Download ${t.label === 'Excel' ? 'the Excel file' : 'the .qbo file'}.</strong> ${t.label} is already selected.${key === 'to-quickbooks' ? ` Set the account type to ${isCard ? 'Credit card' : 'Bank or Savings'} first.` : ''}`, ...IMPORT_STEPS[t.to].slice(0, key === 'to-excel' ? 1 : 2)])}
<h2>About ${esc(b.name)} ${what}s</h2>
<p>${TYPE_COPY[b.type](esc(b.name))}</p>
<p>Statements in ${C.name === 'Worldwide' ? 'this format' : esc(C.name)} typically show dates like ${C.dateEx} and columns such as ${C.cols}. These are detected automatically; ambiguous dates are read ${C.order === 'DMY' ? 'day first' : 'month first'} on this page.</p>
<h2>Questions</h2>
${faqHtml(faqs)}
<p>See also: <a href="${BASE}bank/${b.slug}/">${esc(b.name)} statement converter</a> · <a href="${BASE}bank/${b.slug}/${key === 'to-excel' ? 'to-quickbooks' : 'to-excel'}/">${esc(b.name)} to ${key === 'to-excel' ? 'QuickBooks' : 'Excel'}</a> · <a href="${BASE}convert/pdf-to-${t.to}/">PDF to ${t.to === 'qbo' ? 'QBO' : 'Excel'}</a></p>
<p class="muted">TidyStatement is not affiliated with ${esc(b.name)} or Intuit. Names are used only to describe compatibility.</p>
</section>
</div>`;
    write(slug + 'index.html', layout({ rel: slug + 'index.html', tool: true, priority: '0.6', title: t.t(b.name),
      desc: `${t.h(b.name)} in seconds. Works with PDF and CSV ${what}s, runs in your browser and never uploads the file. Free for up to 20 transactions.`,
      body, jsonld: [crumbLd(cr), faqLd(faqs)] }));
  }
}

/* ---------- software, use cases, alternatives, countries ---------- */
const SOFTWARE = {
  'quickbooks-online': { name: 'QuickBooks Online', accepts: 'CSV, QBO, QFX, OFX and TXT', best: ['quickbooks-online', 'qbo'], path: 'Transactions → Bank transactions → Link account → Upload from file', note: 'The CSV must have three or four columns only (Date, Description, Amount, or separate Credit and Debit). Extra columns, totals rows and currency symbols make the upload fail. A .qbo file avoids the column-mapping step entirely.' },
  'quickbooks-desktop': { name: 'QuickBooks Desktop', accepts: 'only .qbo Web Connect files', best: ['qbo'], path: 'File → Utilities → Import → Web Connect Files', note: 'QuickBooks Desktop cannot import a bank CSV or PDF. The .qbo file must carry a bank ID that QuickBooks recognises, and each transaction needs a unique ID so re-imports do not duplicate. Versions past their supported window refuse all Web Connect files.' },
  xero: { name: 'Xero', accepts: 'CSV, OFX and QIF', best: ['xero', 'ofx'], path: 'Accounting → Bank accounts → Manage account → Import a Statement', note: 'Xero wants one signed Amount column and a date in your organisation’s format. CSV lines have no unique ID, so importing overlapping periods creates duplicates; OFX avoids that.' },
  quicken: { name: 'Quicken', accepts: 'QFX (Web Connect), and QIF with restrictions', best: ['qfx', 'qif'], path: 'File → File Import → Web Connect (.QFX) File', note: 'Current Quicken for Windows only allows QIF imports into certain account types, so QFX is the reliable route for bank and card accounts. Quicken checks the bank ID inside the QFX file.' },
  wave: { name: 'Wave', accepts: 'CSV and common bank formats such as OFX, QFX and QBO', best: ['csv', 'ofx'], path: 'Accounting → Transactions → More → Upload a bank statement', note: 'Wave asks you to map the date, description and amount columns for CSV uploads. A clean file with one signed amount column maps without errors.' },
  'zoho-books': { name: 'Zoho Books', accepts: 'CSV, TSV, OFX, QIF and CAMT.053', best: ['csv', 'ofx'], path: 'Banking → select the account → Import Statement', note: 'Zoho Books lets you map columns for CSV files and choose the date format. Pick the date format in TidyStatement first so both sides agree.' },
  freeagent: { name: 'FreeAgent', accepts: 'OFX, QIF and CSV', best: ['ofx', 'csv'], path: 'Banking → Bank Accounts → select the account → Upload a Statement', note: 'FreeAgent’s CSV format is strict: three columns in a fixed order with day-first dates. OFX is the least error-prone upload.' },
  sage: { name: 'Sage Accounting', accepts: 'CSV, OFX and QIF', best: ['ofx', 'csv'], path: 'Banking → select the account → Connect Bank → Import Statement', note: 'Sage expects money out as negative amounts in a single column, or separate paid-in and paid-out columns that you map during import.' },
  myob: { name: 'MYOB', accepts: 'OFX, QFX, QBO, QIF and OFC', best: ['ofx', 'qif'], path: 'Banking → Bank transactions → Import statement', note: 'MYOB does not import a plain bank CSV as a statement, so convert to OFX or QIF first.' },
  gnucash: { name: 'GnuCash', accepts: 'OFX/QFX, QIF and CSV', best: ['ofx', 'qif'], path: 'File → Import → Import OFX/QFX', note: 'OFX imports carry transaction IDs, so GnuCash can detect rows it has already imported. CSV needs a column-mapping step every time.' },
  ynab: { name: 'YNAB', accepts: 'CSV in its own layout, OFX, QFX and QIF', best: ['ynab', 'ofx'], path: 'Open the account → File Import', note: 'YNAB’s CSV needs Date, Payee, Memo, Outflow and Inflow columns. Splitting one amount into outflow and inflow is the step most bank exports get wrong.' }
};
const USES = {
  'accountants-and-bookkeepers': { h: 'Bank statement converter for accountants and bookkeepers', lead: 'Turn the PDF statements clients send you into files your ledger imports, without uploading client data to a third party.', pts: [['Client confidentiality', 'Statements are converted inside your browser. Nothing is sent to us, so there is no extra processor to add to your engagement letter or data-protection register.'], ['Any client, any bank', 'There are no bank templates to buy. The reader finds dated rows and amounts in any text-based statement and checks them against the running balance.'], ['A year at a time', 'Drop twelve monthly statements together, sort by date, drop overlaps and export one QBO, OFX, Xero or Excel file.'], ['One fixed cost', 'A licence is $19 once per person, not per page or per client.']] },
  'tax-return': { h: 'Bank statements to a spreadsheet for your tax return', lead: 'Combine a tax year of statements into one sorted Excel file with categories, ready for you or your accountant.', pts: [['The whole year in one sheet', 'Add every statement for the year at once. Rows are sorted by date and repeated rows from overlapping statements are removed.'], ['Categories as a starting point', 'Each row gets a category such as fuel, software, rent or bank fees. With Pro, a Summary sheet totals each month and category.'], ['Private', 'Your statements stay on your device. Only the finished spreadsheet goes to your accountant.'], ['Check before you rely on it', 'Totals are shown on screen and rows are checked against the statement’s running balance where it prints one.']] },
  'mortgage-and-loan-applications': { h: 'Bank statement converter for mortgage and loan applications', lead: 'Brokers, underwriters and applicants: get statement transactions into Excel to total income, spot regular payments and answer lender questions.', pts: [['Income and outgoings at a glance', 'Money in and money out are totalled, and the Excel Summary sheet (Pro) breaks them down by month and category.'], ['Several months, one file', 'Add three, six or twelve months of statements together and export a single sorted workbook.'], ['Sensitive documents stay local', 'Applicants’ statements are not uploaded anywhere, which keeps them out of yet another system.'], ['Original PDFs still matter', 'Lenders usually want the original statements too. The spreadsheet is for analysis, not a replacement.']] },
  landlords: { h: 'Bank statement converter for landlords', lead: 'Pull rent received, repairs, insurance and mortgage payments out of your statements and into a spreadsheet for your rental accounts.', pts: [['Rent in, costs out', 'Every transaction is listed with money in and money out in separate columns, ready to filter by tenant or property.'], ['A full tax year', 'Combine the year’s statements into one file sorted by date.'], ['Works with a personal account', 'If rental payments run through a personal account, export everything and mark the rental rows. Use the × button to drop rows you do not need.'], ['No subscription', 'You need this a few times a year, so it is priced once: $19.']] },
  'small-business': { h: 'Bank statement converter for small businesses', lead: 'Catching up on bookkeeping, switching accounting software or missing a bank feed? Convert the statements and import them.', pts: [['Catch-up bookkeeping', 'Bank feeds rarely go back more than a few months. PDF statements for any period convert to QBO, OFX or CSV your software imports.'], ['Switching software', 'Read QBO, QFX, OFX or QIF exports from the old system and write the format the new one wants.'], ['Card accounts too', 'Credit card statements convert the same way. Tick “Flip signs” so purchases are negative.'], ['No one else sees your books', 'The conversion runs on your own computer.']] }
};
const ALTS = {
  docuclipper: { name: 'DocuClipper', kind: 'a cloud service that extracts data from uploaded statements using OCR, sold on subscription plans', better: 'you need invoices and receipts processed too, want team accounts and integrations, or work with very poor scans, handwriting or statements that are not in English' },
  moneythumb: { name: 'MoneyThumb', kind: 'a family of statement converters sold as separate products for specific format pairs', better: 'you want an installed desktop program' },
  propersoft: { name: 'ProperSoft', kind: 'desktop conversion software for Windows and Mac, licensed per product', better: 'you prefer an installed application and convert large batches on one machine' },
  'online-bank-statement-converters': { name: 'online bank statement converters', kind: 'websites where you upload a statement and download a spreadsheet, usually priced by page or by monthly plan', better: 'your scans are very poor quality or not in English' }
};
function morePages() {
  const softKeys = Object.keys(SOFTWARE);
  for (const k of softKeys) {
    const S = SOFTWARE[k], slug = `for/${k}/`, cr = [['Home', ''], ['Software', 'for/'], [S.name, slug]];
    const faqs = [
      [`What file formats does ${S.name} import?`, `${S.name} accepts ${S.accepts}. Check the import screen of your own version, as supported formats change between editions.`],
      [`Can ${S.name} import a PDF bank statement?`, `No. A PDF has no rows or columns to import. Convert the PDF here first, then import the resulting file.`],
      ['Is my statement uploaded?', 'No. The conversion runs in your browser and the file never leaves your device.'],
      ['What does it cost?', 'Free for statements of up to 20 transactions. Unlimited use is $19 once, with no subscription.']
    ];
    write(slug + 'index.html', layout({ rel: slug + 'index.html', tool: true, priority: '0.9',
      title: `Import a Bank Statement into ${S.name} – Convert PDF or CSV First | TidyStatement`,
      desc: `Convert a PDF or CSV bank statement into a file ${S.name} imports. Runs in your browser, nothing uploaded. Free for up to 20 transactions.`,
      jsonld: [crumbLd(cr), faqLd(faqs)],
      body: `<div class="wrap"><section class="hero">${crumbs(cr)}<h1>Import a bank statement into ${esc(S.name)}</h1><p class="lead">${esc(S.name)} accepts ${esc(S.accepts)}. Convert your PDF or CSV statement into the right file here, then import it. The conversion runs in your browser, so the statement is never uploaded.</p>${ticks}</section>
${toolBlock({ to: TARGET_ID[S.best[0]] })}
<section class="section prose"><h2>How to do it</h2>${steps(['<strong>Drop your statement above.</strong> A PDF downloaded from online banking, or a CSV or Excel export.', '<strong>Check the preview.</strong> Money out should be negative and money in positive. For credit card statements tick “Flip signs”.', `<strong>Download ${esc(FORMATS[S.best[0]].name)}.</strong> It is already selected on this page.`, `<strong>Import it.</strong> In ${esc(S.name)} go to ${esc(S.path)} and choose the file.`])}
<p class="muted">Menu names can differ slightly between versions.</p>
<h2>What ${esc(S.name)} is strict about</h2><p>${S.note}</p>
<h2>Best formats for ${esc(S.name)}</h2><ul class="linkgrid">${S.best.flatMap(t => [`<li><a href="${BASE}convert/pdf-to-${t}/">PDF to ${esc(FORMATS[t].name)}</a></li>`, `<li><a href="${BASE}convert/csv-to-${t}/">CSV to ${esc(FORMATS[t].name)}</a></li>`]).filter((x, i, a) => a.indexOf(x) === i && !x.includes('csv-to-csv')).join('')}</ul>
<h2>Questions</h2>${faqHtml(faqs)}
<h2>Other software</h2><ul class="linkgrid">${softKeys.filter(o => o !== k).map(o => `<li><a href="${BASE}for/${o}/">${esc(SOFTWARE[o].name)}</a></li>`).join('')}</ul>
<p class="muted">TidyStatement is independent and not affiliated with the maker of ${esc(S.name)}.</p></section></div>` }));
  }
  write('for/index.html', layout({ rel: 'for/index.html', priority: '0.8', title: 'Import Bank Statements into Your Accounting Software | TidyStatement', desc: 'Which file your accounting software imports, and how to convert a PDF or CSV bank statement into it: QuickBooks, Xero, Quicken, Wave, Zoho Books, FreeAgent, Sage, MYOB, GnuCash and YNAB.',
    body: `<div class="wrap"><section class="hero">${crumbs([['Home', ''], ['Software', 'for/']])}<h1>Import bank statements into your software</h1><p class="lead">Each program accepts different files. Pick yours to see what it imports and convert your statement into it.</p></section><ul class="cards">${softKeys.map(k => `<li class="card"><h3><a href="${BASE}for/${k}/">${esc(SOFTWARE[k].name)}</a></h3><p>Imports ${esc(SOFTWARE[k].accepts)}.</p></li>`).join('')}</ul><h2>By situation</h2><ul class="linkgrid">${Object.keys(USES).map(k => `<li><a href="${BASE}use/${k}/">${esc(USES[k].h.replace('Bank statement converter for ', 'For ').replace('Bank statements to a spreadsheet for your tax return', 'For your tax return'))}</a></li>`).join('')}</ul></div>` }));

  for (const k of Object.keys(USES)) {
    const Uc = USES[k], slug = `use/${k}/`, cr = [['Home', ''], [Uc.h, slug]];
    const faqs = [COMMON_FAQ[0], COMMON_FAQ[2], COMMON_FAQ[3], COMMON_FAQ[1]];
    write(slug + 'index.html', layout({ rel: slug + 'index.html', tool: true, priority: '0.8', title: `${Uc.h} | TidyStatement`, desc: `${Uc.lead} Runs in your browser; statements are never uploaded.`, jsonld: [crumbLd(cr), faqLd(faqs)],
      body: `<div class="wrap"><section class="hero">${crumbs(cr)}<h1>${esc(Uc.h)}</h1><p class="lead">${esc(Uc.lead)}</p>${ticks}</section>${toolBlock({ to: 'xlsx' })}<section class="section"><ul class="cards">${Uc.pts.map(p => `<li class="card"><h3>${esc(p[0])}</h3><p>${esc(p[1])}</p></li>`).join('')}</ul><div class="prose"><h2>How it works</h2>${steps(['<strong>Add the statements.</strong> PDF, CSV or Excel, one or many.', '<strong>Check the rows.</strong> Tick “Sort by date” and “Tidy descriptions” if you want them. Overlapping rows across files are removed.', '<strong>Download.</strong> Excel for analysis, or the format your accounting software imports.'])}<p>Related: <a href="${BASE}guides/merge-multiple-bank-statements-into-one-excel-file/">merging several statements</a> · <a href="${BASE}for/">importing into your software</a> · <a href="${BASE}pricing/">pricing</a></p><h2>Questions</h2>${faqHtml(faqs)}</div></section></div>` }));
  }

  for (const k of Object.keys(ALTS)) {
    const A = ALTS[k], slug = `alternatives/${k}/`, generic = k === 'online-bank-statement-converters';
    const title = generic ? 'A Private Alternative to Online Bank Statement Converters' : `${A.name} Alternative: Convert Statements Without Uploading Them`;
    const cr = [['Home', ''], [generic ? 'Alternative to online converters' : `${A.name} alternative`, slug]];
    write(slug + 'index.html', layout({ rel: slug + 'index.html', tool: true, priority: '0.7', title: `${title} | TidyStatement`, desc: `Looking for an alternative to ${A.name}? TidyStatement converts bank statements in your browser, with no upload, no account and a $19 one-time price.`, jsonld: [crumbLd(cr)],
      body: `<div class="wrap"><section class="hero">${crumbs(cr)}<h1>${esc(title)}</h1><p class="lead">${generic ? 'Most online converters are' : esc(A.name) + ' is'} ${esc(A.kind)}. TidyStatement takes a different approach: the statement is converted inside your browser and never leaves your device, and you pay once.</p>${ticks}</section>${toolBlock({ to: 'xlsx' })}
<section class="section prose"><h2>How TidyStatement differs</h2><div class="scroll"><table class="cmp"><thead><tr><th></th><th>TidyStatement</th></tr></thead><tbody>
<tr><td>Where your statement is processed</td><td>In your browser, on your device. No upload.</td></tr>
<tr><td>Account or installation</td><td>Neither. Open the page and drop a file.</td></tr>
<tr><td>Price</td><td>Free up to 20 transactions per conversion; $19 once for unlimited.</td></tr>
<tr><td>Formats</td><td>Reads PDF, CSV, Excel, OFX, QFX, QBO, QIF. Writes Excel, CSV, QBO, QFX, OFX, QIF, Xero, QuickBooks Online and YNAB layouts.</td></tr>
<tr><td>Accuracy check</td><td>Each row is verified against the statement’s running balance where one is printed.</td></tr>
<tr><td>Scanned statements and photos</td><td>Yes. Read with text recognition on your device (English, clear scans work best); unconfirmed rows are marked.</td></tr></tbody></table></div>
<h2>When ${generic ? 'an upload-based converter' : esc(A.name)} is the better choice</h2><p>Choose ${generic ? 'one of them' : esc(A.name)} if ${esc(A.better)}. TidyStatement’s on-device text recognition handles clear English-language scans; it is not built for handwriting or badly blurred photos.</p>
<h2>When TidyStatement is the better choice</h2><ul><li>You are not allowed, or not willing, to upload statements to a third party.</li><li>You convert statements now and then and do not want a subscription.</li><li>Your statements are PDFs downloaded from online banking, or CSV exports.</li><li>You want to see the full result before paying anything.</li></ul>
<p class="muted">Descriptions of other products are general and based on public information in December 2026. Check their websites for current features and prices. TidyStatement is not affiliated with ${generic ? 'any of them' : esc(A.name)}.</p></section></div>` }));
  }

  const CN = { US: 'the United States', UK: 'the UK', CA: 'Canada', AU: 'Australia', NZ: 'New Zealand', IN: 'India', EU: 'Europe', SG: 'Singapore', HK: 'Hong Kong', AE: 'the UAE', ZA: 'South Africa' };
  const blist = BANKS.map(([name, cc]) => ({ name, cc, slug: slugify(name) }));
  for (const cc of Object.keys(CN)) {
    const C = COUNTRIES[cc], slug = `country/${slugify(C.name)}/`, mine = blist.filter(b => b.cc === cc), cr = [['Home', ''], ['Banks', 'banks/'], [C.name, slug]];
    const faqs = [[`Which banks in ${CN[cc]} does it work with?`, `Any bank that lets you download a text-based PDF statement or a CSV export, including ${mine.slice(0, 5).map(b => b.name).join(', ')}. There are no bank-specific templates.`], COMMON_FAQ[0], COMMON_FAQ[2]];
    write(slug + 'index.html', layout({ rel: slug + 'index.html', tool: true, priority: '0.8', title: `Bank Statement Converter for ${CN[cc].replace(/^the /, '')} – PDF to Excel, CSV, ${FORMATS[C.soft[0]].name} | TidyStatement`, desc: `Convert bank statements from ${mine.slice(0, 4).map(b => b.name).join(', ')} and other banks in ${CN[cc]} to Excel, CSV and accounting formats. Private: runs in your browser.`, jsonld: [crumbLd(cr), faqLd(faqs)],
      body: `<div class="wrap"><section class="hero">${crumbs(cr)}<h1>Bank statement converter for ${esc(CN[cc])}</h1><p class="lead">Convert PDF and CSV statements from banks in ${esc(CN[cc])} to Excel, CSV and the formats ${esc(C.softNames)} import. Statements are read in your browser and never uploaded.</p>${ticks}</section>${toolBlock({ to: TARGET_ID[C.soft[0]], order: C.order, currency: C.currency })}
<section class="section prose"><h2>Set up for statements from ${esc(CN[cc])}</h2><ul><li><strong>Dates</strong> like ${C.dateEx}; ambiguous dates are read ${C.order === 'DMY' ? 'day first' : 'month first'} on this page.</li><li><strong>Columns</strong> such as ${C.cols}.</li><li><strong>Currency</strong> ${C.currency} by default for QBO, QFX and OFX files.</li></ul>
<h2>Banks</h2><ul class="linkgrid">${mine.map(b => `<li><a href="${BASE}bank/${b.slug}/">${esc(b.name)}</a></li>`).join('')}</ul>
<h2>Popular conversions</h2><ul class="linkgrid">${C.soft.map(t => `<li><a href="${BASE}convert/pdf-to-${t}/">PDF to ${esc(FORMATS[t].name)}</a></li>`).join('')}</ul><h2>Questions</h2>${faqHtml(faqs)}</section></div>` }));
  }

  const ccr = [['Home', ''], ['Credit card statement converter', 'credit-card-statement-converter/']];
  const cfaq = [['Why are the amounts the wrong way round?', 'Card statements show purchases as positive numbers. Accounting software expects purchases on a card account to be negative. Tick “Flip signs” under Adjust and they are reversed.'], ['Which account type should I choose for QBO or QFX?', 'Credit card. The file is then written with a credit card account block, which QuickBooks and Quicken need to offer your card accounts during import.'], COMMON_FAQ[0], COMMON_FAQ[2]];
  write('credit-card-statement-converter/index.html', layout({ rel: 'credit-card-statement-converter/index.html', tool: true, priority: '0.9', title: 'Credit Card Statement Converter – PDF to Excel, CSV, QBO | TidyStatement', desc: 'Convert a credit card statement PDF to Excel, CSV, QBO, QFX or OFX. Flip signs for accounting software. Runs in your browser, nothing uploaded.', jsonld: [crumbLd(ccr), faqLd(cfaq)],
    body: `<div class="wrap"><section class="hero">${crumbs(ccr)}<h1>Credit card statement converter</h1><p class="lead">Turn a credit card statement PDF into Excel, CSV, QBO, QFX or OFX. Purchases, payments and refunds are picked out, and one tick flips the signs for your accounting software. The statement is never uploaded.</p>${ticks}</section>${toolBlock({ to: 'xlsx' })}
<section class="section prose"><h2>How to convert a card statement</h2>${steps(['<strong>Drop the statement PDF.</strong> The file downloaded from your card provider gives the cleanest result; scans and photos also work.', '<strong>Flip the signs if needed.</strong> If purchases show in green as positive, open Adjust and tick “Flip signs” so spending is negative and payments are positive.', '<strong>Choose the format.</strong> For QBO, QFX or OFX set Account type to Credit card. For analysis choose Excel.'])}
<p>Statements with a transaction date and a posting date use the first date on each line. Lines marked CR are treated as credits.</p>
<p>More detail: <a href="${BASE}guides/credit-card-statement-to-quickbooks/">getting a card statement into QuickBooks or Xero</a>. Card providers: ${blist.filter(b => BANKS.find(x => x[0] === b.name)[2] === 'card').map(b => `<a href="${BASE}bank/${b.slug}/">${esc(b.name)}</a>`).join(', ')}.</p><h2>Questions</h2>${faqHtml(cfaq)}</section></div>` }));

  const scr = [['Home', ''], ['Scanned statements', 'scanned-bank-statement-to-excel/']];
  const sfaq = [
    ['How accurate is it on scanned statements?', 'On clear, straight scans it reads the large majority of rows exactly. It does not ask you to trust that: where the statement prints a running balance, every amount is checked against the change in balance. Rows that agree get a ✓. A single misread digit is corrected from the balances on either side. Anything that still cannot be confirmed is marked “check”, so you compare only those rows with the paper.'],
    ['Is my scan uploaded for text recognition?', 'No. The recognition engine is downloaded to your browser once (about 5 MB) and runs on your device. The scan itself never leaves it.'],
    ['What kinds of scans work?', 'Flatbed or scanner-app scans and sharp, well-lit photos of English-language statements, as PDF, PNG or JPG. Tilted pages are straightened automatically. Blurry or shadowed photos, handwriting and other alphabets give poor results.'],
    ['What if the statement has no running balance?', 'Then amounts cannot be proven arithmetically. Rows the engine was unsure about are still marked, and you should compare the totals with the summary printed on the statement.'],
    ['Can I fix a row myself?', 'Yes. Use the ✎ button to correct an amount, ± to flip its sign and × to remove a row before you download.']
  ];
  write('scanned-bank-statement-to-excel/index.html', layout({ rel: 'scanned-bank-statement-to-excel/index.html', tool: true, priority: '0.9', title: 'Scanned Bank Statement to Excel – OCR That Runs on Your Device | TidyStatement', desc: 'Convert a scanned bank statement or a photo to Excel, CSV or QBO. Text recognition runs in your browser, nothing is uploaded, and every row is checked against the running balance.', jsonld: [crumbLd(scr), faqLd(sfaq)],
    body: `<div class="wrap"><section class="hero">${crumbs(scr)}<h1>Convert a scanned bank statement to Excel</h1><p class="lead">Drop a scanned PDF or a photo of a statement. Text recognition runs on your own device, each row is checked against the statement’s running balance, and anything that could not be confirmed is marked for you. Nothing is uploaded.</p>${ticks}</section>${toolBlock({ to: 'xlsx' })}
<section class="section prose"><h2>How scanned statements are read</h2>${steps(['<strong>Recognise.</strong> The page is straightened and read by an OCR engine running in your browser. Common misreads such as O for 0 or l for 1 inside amounts and dates are corrected.', '<strong>Rebuild the table.</strong> Words are grouped into rows and columns by their position on the page: date, description, money out, money in and balance.', '<strong>Prove it.</strong> For each row, the amount must equal the change in the running balance. Rows that pass get a ✓. If one digit was misread, the balances on either side show what it should be and it is corrected. Rows that cannot be proven are marked “check”.', '<strong>Download.</strong> Excel, CSV, QBO for QuickBooks, QFX, OFX, QIF, or the Xero and QuickBooks Online layouts.'])}
<h2>Getting the best result</h2><ul><li>If you can sign in to online banking, download the statement as a PDF instead. A downloaded PDF contains the exact text and needs no recognition at all.</li><li>Scan at 200 dpi or more, or use your phone’s document-scan mode rather than the normal camera.</li><li>Keep the whole page in frame, flat and evenly lit.</li><li>One statement page per image.</li></ul>
<div class="callout"><p><strong>Why the balance check matters.</strong> No text recognition is perfect, and with money a row that is nearly right is wrong. Checking every amount against the statement’s own arithmetic means you do not have to proof-read every line: you look only at the rows marked “check”.</p></div>
<h2>Questions</h2>${faqHtml(sfaq)}
<p>Related: <a href="${BASE}convert/pdf-to-excel/">PDF to Excel</a> · <a href="${BASE}convert/pdf-to-qbo/">PDF to QBO</a> · <a href="${BASE}guides/convert-pdf-bank-statement-to-excel-without-uploading/">converting without uploading</a></p></section></div>` }));
}

function extras(bankCount) {
  const sm = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${u.loc}</loc><lastmod>${TODAY}</lastmod><priority>${u.priority}</priority></url>`).join('\n')}\n</urlset>\n`;
  write('sitemap.xml', sm);
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
  write(`${INDEXNOW_KEY}.txt`, INDEXNOW_KEY);
  write('assets/icon.svg', LOGO.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(' aria-hidden="true"', ''));
  write('llms.txt', `# TidyStatement

> TidyStatement is a bank statement converter that runs entirely in the web browser. It converts PDF, CSV and Excel bank or credit card statements into Excel (.xlsx), CSV, QuickBooks Web Connect (.qbo), Quicken (.qfx), OFX, QIF and the CSV layouts used by Xero, QuickBooks Online and YNAB. The statement file is processed on the user's device and is never uploaded.

- Price: free for statements of up to 20 transactions per conversion; $19 one-time for unlimited use. No subscription and no account.
- Inputs: PDF (downloaded or scanned), photos (PNG, JPG), CSV, Excel .xlsx, OFX, QFX, QBO, QIF.
- Outputs: Excel, CSV, QBO, QFX, OFX, QIF, Xero CSV, QuickBooks Online CSV, YNAB CSV.
- Accuracy check: when a statement prints a running balance, every extracted row is verified against it.
- Whole-statement proof: opening balance + money in - money out is compared with the closing balance.
- Several accounts can be converted together; transfers between the user's own accounts are detected and linked.
- Payee rules (rename and categorise) and a custom CSV export layout are saved on the device.
- Scanned statements and photos: read with OCR that runs in the browser (English); rows that cannot be confirmed against the running balance are flagged for review.

## Main pages
- [Converter](${SITE}): the tool
- [All converters](${SITE}convert/): one page per format pair, e.g. [PDF to Excel](${SITE}convert/pdf-to-excel/), [PDF to QBO](${SITE}convert/pdf-to-qbo/), [CSV to QBO](${SITE}convert/csv-to-qbo/), [CSV to OFX](${SITE}convert/csv-to-ofx/)
- [Banks](${SITE}banks/): pages with country defaults for ${bankCount} banks
- [By accounting software](${SITE}for/): what QuickBooks, Xero, Quicken, Wave, Zoho Books, FreeAgent, Sage, MYOB, GnuCash and YNAB import, and how to convert a statement for each
- [Credit card statements](${SITE}credit-card-statement-converter/)
- [File viewers](${SITE}tools/qbo-viewer/): open QBO, QFX, OFX and QIF files in the browser
- [For accountants and bookkeepers](${SITE}use/accountants-and-bookkeepers/)
- [Pricing](${SITE}pricing/)

## Guides
${GUIDES.map(g => `- [${g.title}](${SITE}guides/${g.slug}/): ${g.desc}`).join('\n')}
`);
  fs.writeFileSync(path.join(ROOT, 'build', 'urls.json'), JSON.stringify(urls.map(u => u.loc), null, 0));
}

home(); converters(); const n = banks(); viewers(); bankTargets(); morePages(); guides(); staticPages(); extras(n);
if (CFG.cname) fs.writeFileSync(path.join(ROOT, 'CNAME'), CFG.cname + '\n');
console.log(`built ${urls.length} indexable pages (${n} banks) with asset version ${V}`);

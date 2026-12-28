// Content data for the site generator.

export const FORMATS = {
  pdf: { name: 'PDF', noun: 'PDF bank statement', about: 'A PDF statement is a picture of a printed page with the text stored inside it. It is easy to read but there are no rows or columns, so spreadsheets and accounting software cannot import it directly.' },
  csv: { name: 'CSV', noun: 'CSV file', about: 'CSV is a plain text table, one transaction per line. Every bank lays it out differently: some use one signed amount column, others split money in and money out, and date formats vary by country.' },
  excel: { name: 'Excel', noun: 'Excel spreadsheet', about: 'An Excel workbook (.xlsx) keeps dates and amounts as real dates and numbers, so you can sort, filter, total and pivot without cleaning anything up first.' },
  ofx: { name: 'OFX', noun: 'OFX file', about: 'OFX (Open Financial Exchange) is the open standard for bank downloads. GnuCash, Microsoft Money, Banktivity, MoneyDance, Xero and many others import it. Each transaction carries a unique ID so re-imports do not create duplicates.' },
  qfx: { name: 'QFX', noun: 'QFX (Quicken Web Connect) file', about: 'QFX is the Quicken flavour of OFX. It is the same structure with one extra line, the bank ID (INTU.BID), that Quicken checks before it accepts the file.' },
  qbo: { name: 'QBO', noun: 'QBO (QuickBooks Web Connect) file', about: 'A .qbo file is the Web Connect format QuickBooks Desktop uses for bank feeds. It is OFX plus a bank ID (INTU.BID) that QuickBooks validates on import. QuickBooks Online accepts it too.' },
  qif: { name: 'QIF', noun: 'QIF file', about: 'QIF (Quicken Interchange Format) is an older, very simple text format. It is still the easiest way into older Quicken versions, Banktivity, GnuCash, MoneyDance and many personal finance apps.' },
  xero: { name: 'Xero CSV', noun: 'Xero import file', about: 'Xero imports bank statements from a CSV with specific columns: Date, Amount, Payee, Description, Reference and Check Number. Amounts must be signed, with money out as negative.' },
  'quickbooks-online': { name: 'QuickBooks Online CSV', noun: 'QuickBooks Online import file', about: 'QuickBooks Online accepts a simple three-column CSV: Date, Description and Amount, with money out as a negative number. Extra columns or totals rows make the upload fail.' },
  ynab: { name: 'YNAB CSV', noun: 'YNAB import file', about: 'YNAB imports a CSV with Date, Payee, Memo, Outflow and Inflow columns. Splitting the amount into outflow and inflow is what trips up most bank exports.' }
};

// app.js format id for each target
export const TARGET_ID = { excel: 'xlsx', csv: 'csv', qbo: 'qbo', qfx: 'qfx', ofx: 'ofx', qif: 'qif', xero: 'xero', 'quickbooks-online': 'qbocsv', ynab: 'ynab' };

export const IMPORT_STEPS = {
  excel: ['Open the downloaded .xlsx file in Excel, Google Sheets, Numbers or LibreOffice.', 'Dates are real dates and amounts are real numbers, so sorting, filtering and SUM work straight away.', 'Money out and money in also have their own columns, which makes pivot tables and reconciliation easier.'],
  csv: ['Open the .csv in any spreadsheet, or import it into your accounting or budgeting tool.', 'Pick the date format your software expects before downloading (ISO, month-first or day-first).', 'The file is UTF-8 with a header row: Date, Description, Amount, Money out, Money in, Balance, Reference.'],
  qbo: ['In QuickBooks Desktop choose File → Utilities → Import → Web Connect Files and pick the .qbo file.', 'Choose the existing bank or credit card account to link it to, or create a new one.', 'Open the Bank Feeds Center to review and add the transactions. In QuickBooks Online use Transactions → Bank transactions → Upload from file.'],
  qfx: ['In Quicken choose File → File Import → Web Connect (.QFX) File and pick the file.', 'Link it to an existing account or create a new one when Quicken asks.', 'Review the downloaded transactions and accept them into the register.'],
  ofx: ['In your finance app find Import → OFX (GnuCash: File → Import → Import OFX/QFX; Xero: Bank accounts → Manage account → Import a Statement).', 'Pick the .ofx file and match it to the right account.', 'Each transaction has a stable ID, so importing overlapping periods will not double up.'],
  qif: ['In your finance app choose the QIF import (Quicken: File → File Import → QIF File; GnuCash: File → Import → Import QIF).', 'Select the account the transactions belong to.', 'If dates look wrong after import, re-download with the other date format (MM/DD or DD/MM).'],
  xero: ['In Xero go to Accounting → Bank accounts, find the account, then Manage account → Import a Statement.', 'Upload the CSV. Xero should match the columns automatically because the header names follow its template.', 'Confirm the mapping and import. The transactions appear on the Reconcile tab.'],
  'quickbooks-online': ['In QuickBooks Online go to Transactions → Bank transactions.', 'Open the Link account menu and choose Upload from file, then select the CSV.', 'Pick the account, confirm the three columns (Date, Description, Amount) and import.'],
  ynab: ['Open the account in YNAB and choose File Import (or drag the CSV onto the account).', 'Check the preview: outflows and inflows are already in separate columns.', 'Import, then approve the transactions.']
};

export const TARGET_BLURB = {
  excel: 'a clean Excel workbook', csv: 'a tidy CSV', qbo: 'a QuickBooks-ready .qbo Web Connect file', qfx: 'a Quicken-ready .qfx file', ofx: 'a standard OFX file', qif: 'a QIF file',
  xero: 'a CSV in Xero’s import layout', 'quickbooks-online': 'a three-column CSV for QuickBooks Online', ynab: 'a CSV in YNAB’s layout'
};

export const COMBOS = {
  pdf: ['excel', 'csv', 'qbo', 'qfx', 'ofx', 'qif', 'xero', 'quickbooks-online', 'ynab'],
  csv: ['qbo', 'qfx', 'ofx', 'qif', 'excel', 'xero', 'quickbooks-online', 'ynab'],
  excel: ['qbo', 'qfx', 'ofx', 'qif', 'csv', 'xero'],
  qfx: ['qbo', 'csv', 'excel', 'qif'],
  ofx: ['qbo', 'qfx', 'csv', 'excel', 'qif'],
  qbo: ['csv', 'excel', 'qfx', 'ofx', 'qif'],
  qif: ['csv', 'excel', 'qbo', 'ofx', 'qfx']
};

export const SOURCE_TIPS = {
  pdf: 'The PDF you download from online banking gives the cleanest result. Scanned PDFs and photos work too: they are read with text recognition on your device. Downloaded statements contain real text, which is what makes accurate conversion possible. Password-protected PDFs are fine: you type the password on your own device.',
  csv: 'Drop the CSV exactly as your bank exported it. Header rows, notes above the table, semicolon or tab separators, split debit and credit columns and European number formats are all detected automatically.',
  excel: 'Drop the .xlsx your bank or your bookkeeper produced. The first worksheet is read, and the date, description and amount columns are detected from the header row.',
  ofx: 'Drop the .ofx file from your bank. All statement transactions inside it are read, including cheque numbers and memos.',
  qfx: 'Drop the .qfx Web Connect file. It is read the same way as OFX, so names, memos and cheque numbers come across.',
  qbo: 'Drop the .qbo Web Connect file. Useful when you need the same transactions in a spreadsheet, or in software that is not QuickBooks.',
  qif: 'Drop the .qif file. Old Quicken date styles such as 1/5\'26 are understood.'
};

export const COUNTRIES = {
  US: { name: 'United States', currency: 'USD', order: 'MDY', dateEx: '01/31/2026 or just 01/31', cols: '“Deposits and other credits”, “Withdrawals and other debits”, “Checks paid” and a daily ending balance', soft: ['qbo', 'quickbooks-online', 'qfx', 'excel', 'ynab'], softNames: 'QuickBooks, Quicken, YNAB and Excel' },
  UK: { name: 'United Kingdom', currency: 'GBP', order: 'DMY', dateEx: '31 Jan 2026 or 31/01/2026', cols: '“Paid out”, “Paid in” and “Balance”, with a “Balance brought forward” line at the top', soft: ['xero', 'quickbooks-online', 'excel', 'ofx', 'csv'], softNames: 'Xero, QuickBooks Online, FreeAgent, Sage and Excel' },
  CA: { name: 'Canada', currency: 'CAD', order: 'MDY', dateEx: 'Jan 31 or 2026-01-31', cols: '“Withdrawals”, “Deposits” and “Balance”', soft: ['qbo', 'quickbooks-online', 'qfx', 'excel', 'xero'], softNames: 'QuickBooks, Quicken, Wave, Xero and Excel' },
  AU: { name: 'Australia', currency: 'AUD', order: 'DMY', dateEx: '31 Jan 2026 or 31/01/2026', cols: '“Debit”, “Credit” and “Balance”', soft: ['xero', 'quickbooks-online', 'excel', 'ofx', 'qif'], softNames: 'Xero, MYOB, QuickBooks Online and Excel' },
  NZ: { name: 'New Zealand', currency: 'NZD', order: 'DMY', dateEx: '31 Jan 2026 or 31/01/2026', cols: '“Debit”, “Credit” and “Balance”', soft: ['xero', 'excel', 'ofx', 'qif', 'csv'], softNames: 'Xero, MYOB and Excel' },
  IN: { name: 'India', currency: 'INR', order: 'DMY', dateEx: '31/01/2026 or 31-Jan-2026', cols: '“Narration”, “Chq./Ref. No.”, “Withdrawal Amt.”, “Deposit Amt.” and “Closing Balance”, often with narrations wrapped over two or three lines', soft: ['excel', 'csv', 'quickbooks-online', 'xero', 'ofx'], softNames: 'Excel, Zoho Books, QuickBooks and Xero' },
  EU: { name: 'Europe', currency: 'EUR', order: 'DMY', dateEx: '31.01.2026 or 31-01-2026', cols: 'amounts written with a decimal comma such as 1.234,56, and semicolon-separated CSV exports', soft: ['excel', 'csv', 'ofx', 'xero', 'qif'], softNames: 'Excel, Xero, GnuCash and local accounting packages' },
  SG: { name: 'Singapore', currency: 'SGD', order: 'DMY', dateEx: '31 Jan 2026 or 31/01/2026', cols: '“Withdrawal”, “Deposit” and “Balance”', soft: ['xero', 'quickbooks-online', 'excel', 'csv', 'ofx'], softNames: 'Xero, QuickBooks Online and Excel' },
  HK: { name: 'Hong Kong', currency: 'HKD', order: 'DMY', dateEx: '31 Jan 2026 or 31/01/2026', cols: '“Withdrawal”, “Deposit” and “Balance”', soft: ['xero', 'quickbooks-online', 'excel', 'csv', 'ofx'], softNames: 'Xero, QuickBooks Online and Excel' },
  AE: { name: 'United Arab Emirates', currency: 'AED', order: 'DMY', dateEx: '31/01/2026 or 31-Jan-2026', cols: '“Debit”, “Credit” and “Balance”', soft: ['excel', 'xero', 'quickbooks-online', 'csv', 'ofx'], softNames: 'Zoho Books, Xero, QuickBooks Online and Excel' },
  ZA: { name: 'South Africa', currency: 'ZAR', order: 'DMY', dateEx: '31 Jan 2026 or 2026/01/31', cols: 'amounts with “Cr” and “Dr” markers and a running balance', soft: ['xero', 'excel', 'quickbooks-online', 'ofx', 'csv'], softNames: 'Xero, Sage, QuickBooks Online and Excel' },
  GL: { name: 'Worldwide', currency: 'USD', order: 'DMY', dateEx: '2026-01-31 or 31 Jan 2026', cols: 'multi-currency amounts, fees in their own column and ISO dates', soft: ['excel', 'csv', 'xero', 'quickbooks-online', 'ofx'], softNames: 'Xero, QuickBooks Online and Excel' }
};

// [name, country, type]   type: bank | card | neo | cu | fintech
const B = (list, c) => list.map(x => Array.isArray(x) ? [x[0], c, x[1]] : [x, c, 'bank']);
export const BANKS = [
  ...B(['Chase', 'Bank of America', 'Wells Fargo', 'Citibank', 'Capital One', 'U.S. Bank', 'PNC Bank', 'TD Bank', 'Truist', ['American Express', 'card'], ['Discover', 'card'], ['Navy Federal Credit Union', 'cu'], 'USAA', 'Charles Schwab Bank', ['Ally Bank', 'neo'], 'Citizens Bank', 'Fifth Third Bank', 'KeyBank', 'Regions Bank', 'Huntington Bank', 'M&T Bank', 'First Citizens Bank', ['Synchrony', 'card'], ['SoFi', 'neo'], ['Chime', 'neo'], ['Mercury', 'neo'], ['Relay', 'neo'], ['Novo', 'neo'], ['Bluevine', 'neo'], ['Brex', 'card'], ['Apple Card', 'card'], ['Venmo', 'fintech'], ['Cash App', 'fintech'], ['PenFed Credit Union', 'cu'], ['Alliant Credit Union', 'cu']], 'US'),
  ...B(['Barclays', 'HSBC UK', 'Lloyds Bank', 'NatWest', 'Santander UK', 'Halifax', 'Nationwide Building Society', 'TSB', 'Royal Bank of Scotland', ['Monzo', 'neo'], ['Starling Bank', 'neo'], 'Metro Bank', 'The Co-operative Bank', 'First Direct', ['Tide', 'neo'], 'Virgin Money'], 'UK'),
  ...B(['RBC Royal Bank', 'TD Canada Trust', 'Scotiabank', 'BMO Bank of Montreal', 'CIBC', 'National Bank of Canada', ['Desjardins', 'cu'], ['Tangerine', 'neo'], ['Simplii Financial', 'neo']], 'CA'),
  ...B(['Commonwealth Bank', 'Westpac', 'ANZ', 'NAB', 'Macquarie Bank', 'ING Australia', 'Bendigo Bank', 'Suncorp Bank', ['Up Bank', 'neo'], 'Bank of Queensland'], 'AU'),
  ...B(['ASB Bank', 'BNZ', 'Kiwibank', 'ANZ New Zealand', 'Westpac New Zealand'], 'NZ'),
  ...B(['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra Bank', 'Punjab National Bank', 'Bank of Baroda', 'Canara Bank', 'Union Bank of India', 'IDFC FIRST Bank', 'Yes Bank', 'IndusInd Bank', 'Federal Bank', 'Bank of India'], 'IN'),
  ...B(['Deutsche Bank', 'Commerzbank', 'ING', 'ABN AMRO', 'Rabobank', 'BNP Paribas', 'Santander', 'BBVA', 'CaixaBank', 'UniCredit', ['N26', 'neo'], ['bunq', 'neo'], 'AIB', 'Bank of Ireland', 'Sparkasse'], 'EU'),
  ...B(['DBS Bank', 'OCBC Bank', 'UOB'], 'SG'),
  ...B(['HSBC Hong Kong', 'Standard Chartered', 'Hang Seng Bank'], 'HK'),
  ...B(['Emirates NBD', 'First Abu Dhabi Bank', 'ADCB', 'Mashreq'], 'AE'),
  ...B(['FNB', 'Standard Bank', 'Absa', 'Nedbank', 'Capitec Bank'], 'ZA'),
  ...B([['Wise', 'fintech'], ['Revolut', 'neo'], ['PayPal', 'fintech'], ['Payoneer', 'fintech']], 'GL')
];

export const TYPE_COPY = {
  bank: n => `${n} gives customers a monthly PDF statement and usually a transaction export from online banking. The PDF is the official record, but it cannot be imported into anything. TidyStatement reads the transaction table out of the PDF, or tidies the export, and hands you a file your software accepts.`,
  card: n => `${n} statements list purchases as positive amounts and payments or refunds as credits. Accounting software expects the opposite for a credit card account: spending negative, payments positive. Tick “Flip signs” after loading the statement and choose “Credit card” as the account type for QBO, QFX or OFX exports.`,
  neo: n => `${n} is app-first, so statements are often downloaded from the app as PDF or CSV rather than from a full web banking site. Exports can include extra columns such as fees, categories or notes. TidyStatement keeps the date, description, amount and balance, and ignores the rest.`,
  cu: n => `${n} statements often combine several shares or accounts (savings, checking, loans) in one PDF, each with its own transaction table. TidyStatement reads every table it finds. Use the × button on rows from accounts you do not need, or export everything and filter in Excel.`,
  fintech: n => `${n} activity reports are not laid out like a traditional bank statement: they can mix currencies, list fees on separate lines and include transfers between your own balances. Convert the report, check the preview, and remove rows you do not want in your books before exporting.`
};

export const GUIDES = [
  {
    slug: 'qbo-qfx-ofx-qif-difference', title: 'QBO vs QFX vs OFX vs QIF: which bank file do you need?',
    desc: 'The four bank download formats explained in plain language, which software wants which, and how to get from one to another.',
    body: `
<p>Banks and accounting programs talk to each other with four file types that look almost identical from the outside. Picking the wrong one is the most common reason an import fails. Here is what each one is and when to use it.</p>
<div class="scroll"><table class="cmp"><thead><tr><th>Format</th><th>What it is</th><th>Use it for</th></tr></thead><tbody>
<tr><td><strong>OFX</strong></td><td>The open standard. A structured file with account details and one block per transaction, each with a unique ID.</td><td>GnuCash, Microsoft Money, Banktivity, MoneyDance, Xero, Wave, FreeAgent</td></tr>
<tr><td><strong>QFX</strong></td><td>OFX with one extra line: Intuit’s bank ID (<code>INTU.BID</code>). Also called Web Connect for Quicken.</td><td>Quicken for Windows and Mac</td></tr>
<tr><td><strong>QBO</strong></td><td>The same idea for QuickBooks: OFX plus an <code>INTU.BID</code> that QuickBooks checks.</td><td>QuickBooks Desktop bank feeds, QuickBooks Online uploads</td></tr>
<tr><td><strong>QIF</strong></td><td>The oldest and simplest: a few lines per transaction (date, amount, payee, memo). No account details, no unique IDs.</td><td>Older Quicken, Banktivity, GnuCash, most hobby budgeting tools</td></tr>
</tbody></table></div>
<h2>The two things that go wrong</h2>
<p><strong>1. The bank ID.</strong> QBO and QFX files carry a number that identifies the bank. QuickBooks and Quicken look that number up in their own list of supported banks. If it is missing or unknown, the import is refused even though the transactions are perfectly valid. A converter has to write a bank ID the program accepts.</p>
<p><strong>2. Duplicates.</strong> OFX, QFX and QBO give each transaction an ID (<code>FITID</code>). Import the same month twice and the program skips what it has already seen. QIF has no IDs, so importing an overlapping file creates duplicates. If you use QIF, import each period once.</p>
<h2>Which one should you pick?</h2>
<ul><li><strong>QuickBooks Desktop:</strong> QBO. It is the only bank file it imports.</li>
<li><strong>QuickBooks Online:</strong> QBO works, and so does a simple three-column CSV.</li>
<li><strong>Quicken:</strong> QFX for current versions, QIF for very old ones.</li>
<li><strong>Xero:</strong> OFX or Xero’s own CSV layout.</li>
<li><strong>GnuCash, MoneyDance, Banktivity:</strong> OFX first, QIF as a fallback.</li>
<li><strong>Just want to look at the numbers:</strong> Excel or CSV.</li></ul>
<h2>Converting between them</h2>
<p>Because QBO, QFX and OFX share the same skeleton, converting between them is mostly a matter of adding or changing the bank ID and the account block. TidyStatement reads any of the four, plus PDF, CSV and Excel, and writes any of the four. The conversion happens in your browser, so the file is never uploaded.</p>` },
  {
    slug: 'import-bank-statement-quickbooks-desktop', title: 'How to import a bank statement into QuickBooks Desktop when the bank only gives you a PDF or CSV',
    desc: 'QuickBooks Desktop only imports .qbo files. Here is how to turn a PDF or CSV statement into one and bring it into the Bank Feeds Center.',
    body: `
<p>QuickBooks Desktop has one way to import bank transactions from a file: a Web Connect file with the extension <code>.qbo</code>. It will not import a PDF, and it will not import a bank CSV. If your bank does not offer a QuickBooks download, or the months you need have dropped out of online banking, you need to convert the statement first.</p>
<h2>Step 1: get the statement</h2>
<p>Download the statement PDF from online banking, or export the transactions as CSV if the bank offers it. A CSV is the cleaner source when you have the choice. For PDFs, the file you downloaded is best; a scan also works and is read on your device.</p>
<h2>Step 2: convert it to QBO</h2>
<ol><li>Open the <a href="{BASE}convert/pdf-to-qbo/">PDF to QBO</a> or <a href="{BASE}convert/csv-to-qbo/">CSV to QBO</a> converter and drop the file in.</li>
<li>Check the preview. Money out should be negative and money in positive. If the statement prints a running balance, look for the “balances check out” badge: it means every row agrees with the balance on the statement.</li>
<li>Choose QuickBooks (.qbo), pick Bank or Credit card as the account type, and download.</li></ol>
<h2>Step 3: import into QuickBooks</h2>
<ol><li>In QuickBooks Desktop choose <strong>File → Utilities → Import → Web Connect Files</strong>.</li>
<li>Select the .qbo file.</li>
<li>QuickBooks asks which account the transactions belong to. Pick <strong>Use an existing QuickBooks account</strong> and choose it, or create a new one.</li>
<li>Open <strong>Banking → Bank Feeds → Bank Feeds Center</strong>, review the transactions and add them to the register.</li></ol>
<h2>If QuickBooks refuses the file</h2>
<ul><li><strong>“QuickBooks is unable to verify the Financial Institution information for this download.”</strong> The bank ID inside the file is not one your QuickBooks version recognises. See the <a href="{BASE}guides/quickbooks-unable-to-verify-financial-institution/">fix for this error</a>.</li>
<li><strong>Nothing new appears.</strong> QuickBooks skips transactions it has already imported, matched by their IDs. Importing the same file twice shows nothing the second time. That is by design.</li>
<li><strong>The account was linked to a different bank.</strong> In the Chart of Accounts, edit the account and choose <strong>Bank Feed Settings → Deactivate all online services</strong>, then import again.</li></ul>
<h2>Credit card statements</h2>
<p>Card statements show purchases as positive numbers. For QuickBooks, charges on a credit card account must be negative and payments positive. Tick <strong>Flip signs</strong> in the converter and set the account type to Credit card before downloading.</p>` },
  {
    slug: 'quickbooks-unable-to-verify-financial-institution', title: 'Fix: “QuickBooks is unable to verify the Financial Institution information for this download”',
    desc: 'Why QuickBooks rejects a .qbo Web Connect file with this message, and four ways to fix it.',
    body: `
<p>This message appears when you import a <code>.qbo</code> Web Connect file and QuickBooks Desktop cannot match the bank named inside the file to its own list of supported financial institutions. The transactions in the file are fine. The problem is one line near the top.</p>
<h2>Why it happens</h2>
<p>Every .qbo file contains a bank ID:</p>
<pre><code>&lt;INTU.BID&gt;3000</code></pre>
<p>On import, QuickBooks looks this number up in a directory of institutions it downloads from Intuit. The import is refused when:</p>
<ul><li>the ID is missing, which is common in files produced by simple converters or renamed .ofx files;</li>
<li>the ID belongs to a bank that does not offer Web Connect for QuickBooks;</li>
<li>your QuickBooks version is out of its supported window, in which case Intuit stops serving bank feeds for it altogether;</li>
<li>the local copy of the bank directory is out of date.</li></ul>
<h2>Fix 1: use a file with a bank ID QuickBooks accepts</h2>
<p>If the file came from a converter, or you renamed an .ofx to .qbo, recreate it with a valid ID. In TidyStatement, load your statement or the rejected .qbo itself with the <a href="{BASE}convert/qbo-to-qfx/">QBO converter</a>, choose QuickBooks (.qbo) as the output and keep the default bank ID. The default is an ID that current QuickBooks versions recognise. If your accountant has given you a specific ID, choose Custom and enter it.</p>
<h2>Fix 2: refresh the bank directory</h2>
<p>In QuickBooks Desktop open <strong>Banking → Bank Feeds → Bank Feeds Center</strong>, or run <strong>Help → Update QuickBooks Desktop → Update Now</strong>, then restart and import again. This pulls a fresh list of institutions.</p>
<h2>Fix 3: check whether your version is still supported</h2>
<p>Intuit ends bank feed services for each QuickBooks Desktop version roughly three years after release. After that date no .qbo file imports, whatever is inside it. Your options are upgrading, or entering the transactions another way: for example converting the statement to <a href="{BASE}convert/pdf-to-excel/">Excel</a> and using a batch-entry screen if your edition has one.</p>
<h2>Fix 4: unlink the account and try again</h2>
<p>If the QuickBooks account was previously connected to a different institution, edit the account in the Chart of Accounts, open <strong>Bank Feed Settings</strong> and deactivate online services. Then import the .qbo and link it afresh.</p>
<div class="callout"><p><strong>Tip:</strong> the bank ID only tells QuickBooks which institution the file claims to come from. It does not change where the transactions land: you still choose the account yourself during import.</p></div>` },
  {
    slug: 'convert-pdf-bank-statement-to-excel-without-uploading', title: 'How to convert a PDF bank statement to Excel without uploading it anywhere',
    desc: 'Most PDF statement converters send your statement to a server. Here is how to do the conversion on your own computer, and how to check that nothing was sent.',
    body: `
<p>A bank statement shows your name, address, account number, balance, salary and every place you spend money. Most online “PDF to Excel” converters work by uploading that file to a server you know nothing about. For a one-off conversion that may be an acceptable risk. For an accountant handling client statements it often is not: it can breach an engagement letter or data-protection rules.</p>
<p>There are three ways to get a statement into Excel without it leaving your device.</p>
<h2>Option 1: a converter that runs in the browser</h2>
<p>A web page can read a file you select and process it entirely on your computer, without sending it anywhere. TidyStatement works this way: the PDF is opened by code running in your browser tab, the transaction rows are picked out, and the Excel file is built in memory and saved to your downloads folder.</p>
<ol><li>Open the <a href="{BASE}convert/pdf-to-excel/">PDF to Excel converter</a>.</li><li>Drop the statement PDF onto the page.</li><li>Check the preview table, then download the .xlsx.</li></ol>
<h3>How to check that nothing is uploaded</h3>
<p>You do not have to take anyone’s word for it:</p>
<ul><li><strong>Go offline.</strong> Load the page, then switch off Wi-Fi or unplug the network cable. Drop your statement in. It still converts, because the work happens on your machine.</li>
<li><strong>Watch the network tab.</strong> Press F12, open the Network tab, then drop the file. You will see no request carrying your statement.</li></ul>
<h2>Option 2: Excel’s own PDF import</h2>
<p>Recent versions of Excel for Windows include <strong>Data → Get Data → From File → From PDF</strong>. It detects tables on each page and loads them through Power Query. It is local and free, but it treats each page as a separate table, splits multi-line descriptions into extra rows and leaves amounts as text when they carry currency symbols or trailing minus signs. Expect clean-up work on every statement.</p>
<h2>Option 3: copy and paste</h2>
<p>For a single page you can select the table in a PDF reader and paste it into Excel, then use <strong>Data → Text to Columns</strong>. It breaks down quickly on statements longer than a page.</p>
<h2>What about scanned statements?</h2>
<p>A scan is a photograph: there is no text inside the PDF, so it has to be recognised first. TidyStatement does that on your device as well, so a scan is not uploaded either. See <a href="{BASE}scanned-bank-statement-to-excel/">converting a scanned statement</a>. If you have online banking access, a downloaded PDF is still the better source because it contains the exact text.</p>
<h2>Check the result</h2>
<p>Whatever tool you use, compare the totals with the statement. When a statement prints a running balance, TidyStatement checks every row against it and shows a “balances check out” badge when each amount agrees.</p>` },
  {
    slug: 'import-csv-bank-statement-into-xero', title: 'How to import a bank statement into Xero from CSV or PDF',
    desc: 'The exact CSV layout Xero expects, the three mistakes that make an import fail, and a quick way to produce the file from any statement.',
    body: `
<p>When a bank feed is missing, broken, or does not go back far enough, Xero lets you import a statement file manually. It accepts OFX, QIF and CSV. CSV is the most common and the most likely to go wrong, because Xero is strict about the layout.</p>
<h2>The layout Xero expects</h2>
<div class="scroll"><table class="cmp"><thead><tr><th>Column</th><th>Required?</th><th>Notes</th></tr></thead><tbody>
<tr><td>Date</td><td>Yes</td><td>Must match your organisation’s date style, day-first in most Xero regions</td></tr>
<tr><td>Amount</td><td>Yes</td><td>One signed column. Money out is negative, money in positive</td></tr>
<tr><td>Payee</td><td>No</td><td>Who the money went to or came from</td></tr>
<tr><td>Description</td><td>No</td><td>Extra detail</td></tr>
<tr><td>Reference</td><td>No</td><td>Invoice or payment reference</td></tr>
<tr><td>Check Number</td><td>No</td><td>Cheque number where relevant</td></tr>
</tbody></table></div>
<h2>Three things that break the import</h2>
<ol><li><strong>Separate debit and credit columns.</strong> Many banks export “Paid out” and “Paid in”. Xero needs a single signed amount.</li>
<li><strong>Extra lines.</strong> Account details above the header, or a totals row at the bottom, stop the import or create junk transactions.</li>
<li><strong>Amounts stored as text.</strong> Currency symbols, thousands separators and “CR”/“DR” markers make Xero reject the column.</li></ol>
<h2>The quick way</h2>
<ol><li>Open the <a href="{BASE}convert/csv-to-xero/">CSV to Xero</a> converter (or <a href="{BASE}convert/pdf-to-xero/">PDF to Xero</a> if you only have the PDF statement).</li>
<li>Drop the file in. Split columns are merged into one signed amount, extra lines are skipped and number formats are normalised.</li>
<li>Choose Xero and download.</li></ol>
<h2>Importing into Xero</h2>
<ol><li>Go to <strong>Accounting → Bank accounts</strong>.</li>
<li>On the account choose <strong>Manage account → Import a Statement</strong>.</li>
<li>Upload the CSV, check that each column is mapped, and import.</li>
<li>The lines appear on the <strong>Reconcile</strong> tab.</li></ol>
<h2>Avoiding duplicates</h2>
<p>CSV lines have no unique ID, so Xero cannot tell that a line was imported before. Import each date range once. If you need to import overlapping periods, use <a href="{BASE}convert/csv-to-ofx/">OFX</a> instead: OFX transactions carry IDs and Xero skips ones it has already seen.</p>` },
  {
    slug: 'credit-card-statement-to-quickbooks', title: 'How to get a credit card statement into QuickBooks or Xero with the signs the right way round',
    desc: 'Credit card statements show spending as positive numbers. Accounting software wants the opposite. Here is how to convert a card statement correctly.',
    body: `
<p>Importing a credit card statement is the same job as importing a bank statement, with one trap: the signs. Get them wrong and every purchase shows up as money received.</p>
<h2>Why the signs are backwards</h2>
<p>A card statement is written from the lender’s point of view. A purchase increases what you owe, so it is printed as a positive number. A payment or refund reduces what you owe, so it is printed with a minus sign or marked “CR”.</p>
<p>Bank files (QBO, QFX, OFX) and accounting imports are written from the account holder’s point of view. Money leaving is negative. On a credit card account that means <strong>purchases must be negative and payments positive</strong>.</p>
<h2>Converting a card statement</h2>
<ol><li>Open the <a href="{BASE}convert/pdf-to-qbo/">PDF to QBO</a> converter (or the one for your target format) and drop in the card statement.</li>
<li>Look at the preview. If purchases are shown in green as positive amounts, open <strong>Adjust</strong> and tick <strong>Flip signs</strong>. Purchases turn red and negative, payments turn green.</li>
<li>For QBO, QFX or OFX set <strong>Account type</strong> to <strong>Credit card</strong>. This writes the file with a credit card account block, which QuickBooks and Quicken need in order to offer your card accounts during import.</li>
<li>Download and import as usual.</li></ol>
<h2>Statements with two dates</h2>
<p>Card statements usually list a transaction date and a posting date for each line. TidyStatement uses the first date on the line, normally the transaction date, and ignores the second.</p>
<h2>Foreign currency lines</h2>
<p>A purchase abroad often takes two lines: the purchase in your currency, then a line of detail with the foreign amount and exchange rate. The detail line has no date of its own, so it is not turned into a second transaction. If a fee is charged as its own dated line with its own amount, it is kept as a separate transaction, which is what your books need.</p>
<h2>Check the total</h2>
<p>Add up the converted purchases and compare with the “purchases” total on the statement summary. Do the same for payments and credits. Two matching totals mean the conversion is complete.</p>` },
  {
    slug: 'clean-up-bank-csv-for-accounting-software', title: 'Why your bank CSV will not import, and how to fix it',
    desc: 'Seven reasons accounting software rejects a bank CSV export, with the fix for each.',
    body: `
<p>“Export to CSV” sounds universal, but every bank writes the file its own way and every accounting package expects something different. These are the seven problems behind nearly every failed import.</p>
<h2>1. Lines above the header</h2>
<p>Many exports start with the account name, number and date range before the column headings. Importers expect the headings on line one. <em>Fix:</em> delete everything above the header row.</p>
<h2>2. Separate money-in and money-out columns</h2>
<p>“Debit” and “Credit”, “Paid out” and “Paid in”, “Withdrawal” and “Deposit”. Most importers want a single amount where money out is negative. <em>Fix:</em> add a column with <code>=credit − debit</code>.</p>
<h2>3. One amount column with a separate DR/CR marker</h2>
<p>All amounts are positive and a second column says “DR” or “CR”. <em>Fix:</em> multiply by −1 where the marker says debit.</p>
<h2>4. The wrong date order</h2>
<p>03/04/2026 is 4 March in the United States and 3 April almost everywhere else. If your software and your bank disagree, half the dates fail and the other half import wrongly without warning. <em>Fix:</em> convert to the format your software is set to, or to the unambiguous 2026-04-03.</p>
<h2>5. Amounts that are really text</h2>
<p>Currency symbols, spaces as thousands separators, brackets for negatives, trailing minus signs and decimal commas such as 1.234,56 all stop a column being read as numbers. <em>Fix:</em> strip symbols and convert to plain <code>-1234.56</code>.</p>
<h2>6. Semicolons instead of commas</h2>
<p>In countries that use a decimal comma, CSV files are usually separated by semicolons. Software expecting commas sees one giant column. <em>Fix:</em> re-save with comma separators after fixing the decimal commas.</p>
<h2>7. Totals and blank rows at the bottom</h2>
<p>A closing balance or totals line becomes a bogus transaction, or stops the import. <em>Fix:</em> delete it.</p>
<h2>Doing all seven at once</h2>
<p>TidyStatement handles each of these automatically. Drop the CSV exactly as the bank exported it and it finds the header row, works out which columns are which, merges split amounts, applies DR/CR markers, detects the date order and the number format, and skips non-transaction lines. Then pick the layout you need: <a href="{BASE}convert/csv-to-quickbooks-online/">QuickBooks Online</a>, <a href="{BASE}convert/csv-to-xero/">Xero</a>, <a href="{BASE}convert/csv-to-ynab/">YNAB</a>, <a href="{BASE}convert/csv-to-qbo/">QBO</a>, <a href="{BASE}convert/csv-to-ofx/">OFX</a> or a clean <a href="{BASE}convert/csv-to-excel/">Excel</a> file. The file never leaves your computer.</p>` }
];

export const MORE_GUIDES = [
  {
    slug: 'bank-statement-xls-file-format-and-extension-dont-match', title: 'Bank statement .xls won’t open: “file format and extension don’t match”',
    desc: 'Why Excel warns about the statement you downloaded from your bank, how to tell what the file really is, and three ways to get clean rows out of it.',
    body: `
<p>You download a statement from online banking as “Excel”, double-click it, and Excel says:</p>
<blockquote><p>The file format and extension of “AccountStatement.xls” don’t match. The file could be corrupted or unsafe. Unless you trust its source, don’t open it. Do you want to open it anyway?</p></blockquote>
<p>Or, for a file ending in .xlsx: “Excel cannot open the file because the file format or file extension is not valid.”</p>
<h2>What the message means</h2>
<p>The name of the file says one thing and its contents say another. Many banks do not produce a real Excel workbook. Their systems write something simpler and give it an Excel name so that it opens in Excel:</p>
<ul><li><strong>A web page table.</strong> The file is HTML with a table in it, named .xls.</li>
<li><strong>Plain text.</strong> Columns separated by tabs or commas, named .xls.</li>
<li><strong>An old-format workbook with a new name.</strong> A genuine Excel 97–2003 file, but named .xlsx.</li></ul>
<p>Excel notices the mismatch and warns you. If you downloaded the file yourself, just now, from your own bank’s website, a mismatch of this kind is the usual explanation. If the file arrived by email or from somewhere you do not recognise, treat the warning seriously and do not open it.</p>
<h2>Find out what the file really is</h2>
<p>Open it in a plain text editor (Notepad on Windows, TextEdit on a Mac) and look at the first line. Do not save from the editor.</p>
<div class="scroll"><table class="cmp"><thead><tr><th>The file starts with</th><th>It really is</th><th>Rename it to</th></tr></thead><tbody>
<tr><td><code>&lt;html</code>, <code>&lt;table</code> or <code>&lt;?xml</code></td><td>A web page or XML table</td><td>.html (or leave it and click Yes)</td></tr>
<tr><td>Readable words with wide gaps or commas</td><td>Tab- or comma-separated text</td><td>.txt or .csv</td></tr>
<tr><td><code>PK</code> followed by symbols</td><td>A modern workbook</td><td>.xlsx</td></tr>
<tr><td><code>ÐÏ</code> followed by symbols</td><td>An Excel 97–2003 workbook</td><td>.xls</td></tr>
</tbody></table></div>
<h2>Fix 1: open it anyway, then save it properly</h2>
<ol><li>Click <strong>Yes</strong> on the warning (only for a file you downloaded from your bank yourself).</li>
<li>Choose <strong>File → Save As</strong> and pick <strong>Excel Workbook (.xlsx)</strong>.</li></ol>
<p>The warning will not appear for the new copy. This does not work for the “not valid” error on a .xlsx file; use Fix 2 for that.</p>
<h2>Fix 2: rename the file to what it really is</h2>
<p>Use the table above. A .xlsx file that begins with <code>ÐÏ</code> opens normally once it is renamed to .xls. A text file opens cleanly through <strong>Data → From Text/CSV</strong>, where you can set each column’s type before loading.</p>
<h2>After it opens: three things to check</h2>
<ul><li><strong>Dates.</strong> A date such as 03/04/26 may be read as 4 March when the bank meant 3 April, and dates Excel cannot read stay as text, aligned left. Use <strong>Data → Text to Columns</strong> and set the column to Date with the right order (DMY for most banks outside the United States).</li>
<li><strong>Amounts.</strong> Figures with commas or a trailing “Cr” or “Dr” arrive as text and will not add up. Check with a quick SUM.</li>
<li><strong>The clutter around the table.</strong> Bank exports put the address, account details and a summary above and below the transactions. Sorting or filtering the sheet mixes those lines into your data unless you delete them first.</li></ul>
<h2>Fix 3: skip Excel for the first step</h2>
<p>TidyStatement reads the file by its contents, not its name, so it does not matter whether the “Excel” file is a web table, text or an old workbook. Drop it on the <a href="{BASE}">converter</a> and it:</p>
<ul><li>finds the transaction table and ignores the address block and summary around it;</li>
<li>turns dates into real dates and amounts into real numbers;</li>
<li>checks each row against the running balance, if the statement has one;</li>
<li>gives you a clean Excel or CSV file, or a file for QuickBooks or Xero.</li></ul>
<p>The file is read on your own device and is not uploaded. It is free for statements of up to 20 transactions; longer ones are shown in full on screen and cost $19 once to download in full. A password-protected workbook has to have its password removed in Excel first.</p>
<p>See also <a href="{BASE}convert/excel-to-csv/">Excel to CSV</a> and the page for <a href="{BASE}country/india/">banks in India</a>, where this kind of download is common.</p>` },
  {
    slug: 'upi-neft-imps-codes-in-bank-statement-explained', title: 'UPI, NEFT, IMPS and other codes in an Indian bank statement, explained',
    desc: 'How to read the narration column of an Indian bank statement: what each part of a UPI, NEFT, RTGS or IMPS entry means, and how to turn it into a payee name for your books.',
    body: `
<p>The narration column of an Indian bank statement packs several facts into one line, joined by hyphens or slashes. Once you know the pattern you can pick out who was paid, through which app, and the reference number to quote if a payment goes missing.</p>
<p>Formats differ from bank to bank and change over time, so treat the layouts below as typical, not exact. The names and numbers in the examples are made up.</p>
<h2>UPI</h2>
<p>A typical UPI entry looks like this:</p>
<p><code>UPI-RAVI KUMAR-ravikumar@okaxis-UTIB0000123-412345678901-RENT MAY</code></p>
<div class="scroll"><table class="cmp"><thead><tr><th>Part</th><th>Meaning</th></tr></thead><tbody>
<tr><td>UPI</td><td>The payment went through the Unified Payments Interface</td></tr>
<tr><td>RAVI KUMAR</td><td>The other party’s name as registered with their bank</td></tr>
<tr><td>ravikumar@okaxis</td><td>Their UPI ID (virtual payment address)</td></tr>
<tr><td>UTIB0000123</td><td>The IFSC of their bank branch</td></tr>
<tr><td>412345678901</td><td>The 12-digit UPI reference number. Quote this in any dispute</td></tr>
<tr><td>RENT MAY</td><td>The note typed when paying, or a default such as “Payment from Phone”</td></tr>
</tbody></table></div>
<p>The ending of the UPI ID usually shows the app or bank behind it. Common ones: <code>@okaxis</code>, <code>@okhdfcbank</code>, <code>@okicici</code> and <code>@oksbi</code> for Google Pay; <code>@ybl</code>, <code>@ibl</code> and <code>@axl</code> for PhonePe; <code>@paytm</code> for Paytm; <code>@upi</code> for BHIM.</p>
<h2>IFSC</h2>
<p>An IFSC has 11 characters. The first four letters name the bank (HDFC, SBIN, ICIC, UTIB for Axis), the fifth is always 0, and the last six identify the branch.</p>
<h2>NEFT, RTGS and IMPS</h2>
<div class="scroll"><table class="cmp"><thead><tr><th>Code</th><th>What it is</th><th>Reference to look for</th></tr></thead><tbody>
<tr><td>NEFT</td><td>Bank transfer settled in half-hourly batches</td><td>UTR, 16 characters</td></tr>
<tr><td>RTGS</td><td>Bank transfer for larger amounts, settled at once</td><td>UTR, 22 characters</td></tr>
<tr><td>IMPS</td><td>Instant transfer, any time of day</td><td>Reference (RRN), 12 digits</td></tr>
</tbody></table></div>
<p>The entry normally also carries the other party’s name and their bank’s IFSC. “CR” means money came in and “DR” means money went out, for example <code>NEFT CR-ICIC0000456-ACME TRADERS-YOUR NAME-ICICN26146123456</code>.</p>
<h2>Other codes you will meet</h2>
<div class="scroll"><table class="cmp"><thead><tr><th>Code</th><th>Usual meaning</th></tr></thead><tbody>
<tr><td>POS</td><td>Card payment at a shop terminal or online, followed by the masked card number and the merchant</td></tr>
<tr><td>ATW, ATM, NWD, NFS</td><td>Cash withdrawn at a cash machine. NWD and NFS usually mean another bank’s machine</td></tr>
<tr><td>ACH D, NACH, ECS</td><td>An automatic debit under a mandate you signed: a loan EMI, SIP or insurance premium</td></tr>
<tr><td>ACH C</td><td>An automatic credit, such as a dividend or refund</td></tr>
<tr><td>CC … AUTOPAY</td><td>Your credit card bill paid automatically from this account</td></tr>
<tr><td>EMI</td><td>A loan instalment</td></tr>
<tr><td>INT PD, INT. CR</td><td>Interest the bank paid you</td></tr>
<tr><td>CHQ DEP, CLG</td><td>A cheque you paid in, or a cheque cleared</td></tr>
<tr><td>IB, INB, INF, BIL</td><td>A transfer or bill payment made in internet banking</td></tr>
<tr><td>MMT</td><td>A mobile transfer, normally IMPS</td></tr>
</tbody></table></div>
<p>If a code is not listed, your bank’s statement usually has a legend on its last page.</p>
<h2>Turning narrations into payees for your books</h2>
<p>For bookkeeping you want a short payee and a category, not the whole line.</p>
<ul><li><strong>In Excel:</strong> select the narration column and use <strong>Data → Text to Columns</strong>, delimited by the hyphen. The payee lands in the second column for UPI entries. Check the rows afterwards: a name or note that itself contains a hyphen is split in two.</li>
<li><strong>In TidyStatement:</strong> convert the statement in the <a href="{BASE}">converter</a>, then add a <strong>payee rule</strong> from any row: text to match (a name or a UPI ID), the payee name to show and its category. The rule is applied to every statement you convert on that device, so regular payees are named once.</li></ul>
<p>A credit card autopay line in the bank statement and the “payment received” line in the card statement are the same money. If you load both statements together, TidyStatement lets you link the two as a transfer so the payment is not counted as spending twice.</p>
<p>Bank pages: <a href="{BASE}bank/hdfc-bank/">HDFC Bank</a>, <a href="{BASE}bank/state-bank-of-india/">State Bank of India</a>, <a href="{BASE}bank/icici-bank/">ICICI Bank</a>, <a href="{BASE}bank/axis-bank/">Axis Bank</a> and <a href="{BASE}bank/kotak-mahindra-bank/">Kotak Mahindra Bank</a>. If your download is an “Excel” file that Excel complains about, see <a href="{BASE}guides/bank-statement-xls-file-format-and-extension-dont-match/">this fix</a>.</p>` },
  {
    slug: 'convert-photo-of-bank-statement-to-excel', title: 'How to convert a photo of a bank statement to Excel',
    desc: 'Turn a phone photo or scan of a paper statement into a spreadsheet, and know which rows to double-check.',
    body: `
<p>Sometimes the only copy of a statement is on paper: an old account, a statement posted to a relative, a page handed over by a client. A photo of it can still become a spreadsheet, and you do not have to retype it or proof-read every line.</p>
<h2>Take a photo that reads well</h2>
<ul><li>Use your phone’s <strong>document scan</strong> mode (Notes on iPhone, Google Drive or Files on Android) instead of the normal camera. It flattens the page and evens out the light.</li>
<li>One page per image, with all four edges of the table in frame.</li>
<li>Lay the page flat. Folds and curled corners bend the rows.</li>
<li>Avoid shadows from your hand or phone. Daylight from the side works best.</li></ul>
<h2>Convert it</h2>
<ol><li>Open the <a href="{BASE}scanned-bank-statement-to-excel/">scanned statement converter</a> on the device that has the photo.</li>
<li>Choose the image (JPG or PNG) or the scanned PDF. Text recognition runs on your device, so the photo is not uploaded.</li>
<li>Open the <strong>Transactions</strong> tab. Rows with a blue tick agree with the statement’s running balance. Rows marked <strong>check</strong> could not be confirmed.</li>
<li>Compare only the marked rows with the paper, and fix an amount with the ✎ button if needed.</li>
<li>Download Excel, CSV or the format your accounting software imports.</li></ol>
<h2>Why you only need to check the marked rows</h2>
<p>Text recognition makes occasional mistakes: an 8 read as a 3, a missed decimal point. A bank statement carries its own answer key, though. Each line prints the balance after the transaction, so the amount must equal the change in balance from the line above. A row that passes that test is right. If one digit was misread, the balances on either side show what it should be, and it is corrected. Whatever is left is marked for you.</p>
<p>The <strong>Overview</strong> tab then shows the proof for the whole page: opening balance, plus money in, minus money out, equals the closing balance.</p>
<h2>When a photo will not work well</h2>
<ul><li>Handwritten entries, such as an old passbook.</li><li>Blurry or dim photos where you struggle to read the digits yourself.</li><li>Statements that are not in English.</li><li>Statements with no running balance: they convert, but amounts cannot be proven line by line, so compare the totals.</li></ul>
<p>If the account still has online banking, downloading the statement as a PDF is always better than photographing paper: the PDF contains the exact text.</p>` },
  {
    slug: 'bank-statement-ocr-without-uploading', title: 'Bank statement OCR without uploading your statement',
    desc: 'How on-device text recognition works for scanned statements, what it can and cannot do, and how to verify the result.',
    body: `
<p>OCR services for bank statements normally work the same way: you upload the scan, their servers read it, you download a spreadsheet. That means a copy of your statement, with your name, account number and every transaction, sits on someone else’s computer.</p>
<p>It does not have to. A modern browser can run the recognition itself.</p>
<h2>How on-device OCR works</h2>
<ol><li>The page downloads a recognition engine to your browser once, about 5 MB.</li>
<li>Your scan is opened by that engine inside the browser tab. The image is never sent anywhere.</li>
<li>The engine returns each word with its position on the page. Words are grouped into rows and columns to rebuild the statement’s table.</li></ol>
<p>You can test the claim: load the <a href="{BASE}scanned-bank-statement-to-excel/">converter</a>, convert one scan so the engine is cached, switch off your internet connection, and convert another. It still works.</p>
<h2>Accuracy: what to expect</h2>
<p>On clear, straight scans, recognition reads nearly every row exactly. On poor scans it makes mistakes, as every OCR system does. What matters with financial data is knowing <em>which</em> rows are wrong, so TidyStatement checks each one:</p>
<ul><li><strong>Tick:</strong> the amount equals the change in the running balance. It is correct.</li>
<li><strong>Corrected:</strong> one digit was misread and the balances before and after pin down the true amount.</li>
<li><strong>Check:</strong> the row could not be confirmed. A row may be missing above it, or more than one figure was misread.</li></ul>
<p>The whole statement is then proven with one sum: opening balance + money in − money out = closing balance.</p>
<h2>On-device or server OCR?</h2>
<div class="scroll"><table class="cmp"><thead><tr><th></th><th>On-device</th><th>Server-based</th></tr></thead><tbody>
<tr><td>Where the scan goes</td><td>Nowhere</td><td>The provider’s servers</td></tr>
<tr><td>Poor scans, handwriting</td><td>Weak</td><td>Often better</td></tr>
<tr><td>Languages</td><td>English here</td><td>Usually many</td></tr>
<tr><td>Cost</td><td>One-time</td><td>Usually per page or monthly</td></tr>
</tbody></table></div>
<p>If confidentiality matters more than squeezing a result out of a bad photo, on-device is the right choice. If you have hundreds of poor scans in several languages, a server service will do better, and you should read its data policy first.</p>` },
  {
    slug: 'how-to-open-qbo-qfx-ofx-file', title: 'How to open a QBO, QFX or OFX file without QuickBooks or Quicken',
    desc: 'Three ways to see what is inside a bank download file, and how to turn it into a spreadsheet.',
    body: `
<p>A .qbo, .qfx or .ofx file is what you get when you choose “Download to QuickBooks”, “Download to Quicken” or “Money” in online banking. Double-clicking it only works if the matching program is installed. If you just want to see the transactions, or get them into a spreadsheet, you do not need that program at all.</p>
<h2>Option 1: open it in a viewer</h2>
<p>Drop the file onto the <a href="{BASE}tools/qbo-viewer/">QBO viewer</a>, <a href="{BASE}tools/qfx-viewer/">QFX viewer</a> or <a href="{BASE}tools/ofx-viewer/">OFX viewer</a>. The transactions are listed with date, description and amount, with totals for money in and money out. The file is read on your own device and is not uploaded.</p>
<h2>Option 2: convert it to Excel or CSV</h2>
<p>In the same viewer choose Excel or CSV and download. Dates become real dates and amounts real numbers, so you can sort, filter and total straight away. See <a href="{BASE}convert/qbo-to-excel/">QBO to Excel</a> and <a href="{BASE}convert/ofx-to-csv/">OFX to CSV</a>.</p>
<h2>Option 3: open it in a text editor</h2>
<p>All three formats are plain text. Open the file in Notepad or TextEdit and you will see a short header followed by blocks like this:</p>
<pre><code>&lt;STMTTRN&gt;
&lt;TRNTYPE&gt;DEBIT
&lt;DTPOSTED&gt;20260105120000
&lt;TRNAMT&gt;-45.00
&lt;FITID&gt;20260105a1b2c3
&lt;NAME&gt;COFFEE HOUSE
&lt;/STMTTRN&gt;</code></pre>
<p><code>DTPOSTED</code> is the date (year, month, day), <code>TRNAMT</code> the amount with money out as negative, <code>NAME</code> the payee and <code>FITID</code> a unique ID that stops the same transaction being imported twice. Readable, but not practical for more than a handful of rows.</p>
<h2>What is the difference between the three?</h2>
<p>Very little. QBO and QFX are OFX files with one extra line that names the bank for QuickBooks or Quicken. That is why one viewer can read all of them. More detail in <a href="{BASE}guides/qbo-qfx-ofx-qif-difference/">QBO vs QFX vs OFX vs QIF</a>.</p>` },
  {
    slug: 'quicken-wont-import-qif-or-qfx', title: 'Quicken will not import your QIF or QFX file: what is going on and what to do',
    desc: 'Why Quicken greys out bank accounts for QIF imports, why a QFX file is refused, and the workarounds for each.',
    body: `
<p>Quicken accepts two kinds of bank file, and each fails in its own way.</p>
<h2>QIF: the account you want is missing from the list</h2>
<p>Modern Quicken for Windows only lets you import QIF files into certain account types, such as cash accounts. Checking, savings and credit card accounts are left out of the import list on purpose, because Quicken wants those accounts fed by Web Connect (QFX) instead.</p>
<p>Two ways round it:</p>
<ul><li><strong>Use QFX instead.</strong> Convert the same statement to QFX with the <a href="{BASE}convert/csv-to-qfx/">CSV to QFX</a>, <a href="{BASE}convert/pdf-to-qfx/">PDF to QFX</a> or <a href="{BASE}convert/qif-to-qfx/">QIF to QFX</a> converter and import with File → File Import → Web Connect (.QFX) File.</li>
<li><strong>Import into a cash account, then move.</strong> Create a temporary cash account, import the QIF into it, select all the transactions and move them to the real account.</li></ul>
<h2>QIF: dates come in wrong</h2>
<p>QIF has no fixed date format. A file written day-first and read month-first puts 3 April on 4 March and rejects anything after the 12th. Re-create the file with the date order your Quicken expects. In TidyStatement you choose MM/DD/YYYY or DD/MM/YYYY before downloading.</p>
<h2>QFX: Quicken refuses the file</h2>
<p>A QFX file names the bank it came from with an ID (<code>INTU.BID</code>). Quicken checks that ID against its list of participating institutions. If the ID is missing, unknown, or belongs to a bank that no longer supports Web Connect, the import is refused even though the transactions are fine. Files from simple converters and renamed .ofx files often have no ID at all.</p>
<p>Re-create the file with an ID Quicken recognises. In TidyStatement, load the statement (or the rejected QFX itself), choose Quicken (.qfx) and keep the default bank ID, or choose Custom and enter the ID from a QFX file your own bank has issued.</p>
<h2>QFX: imported transactions do not appear</h2>
<p>Quicken skips transactions whose IDs it has already seen for that account. Importing the same period twice shows nothing new the second time. This is the duplicate protection working, not a failure.</p>` },
  {
    slug: 'merge-multiple-bank-statements-into-one-excel-file', title: 'How to merge several bank statements into one Excel file',
    desc: 'Combine a year of monthly PDF or CSV statements into a single sorted spreadsheet, without duplicates.',
    body: `
<p>Tax returns, loan applications and year-end bookkeeping all ask for the same thing: every transaction for a period in one place. Banks hand you twelve separate monthly statements instead. Here is how to combine them.</p>
<h2>The quick way</h2>
<ol><li>Open the <a href="{BASE}convert/pdf-to-excel/">PDF to Excel converter</a>.</li>
<li>Select all the statements at once (hold Ctrl or Cmd while clicking, or drag the whole folder’s files in). PDFs, CSVs and Excel files can be mixed.</li>
<li>Tick <strong>Sort by date</strong> so the months run in order whatever order the files were added in.</li>
<li>Leave <strong>Remove duplicates across files</strong> ticked. If two statements overlap by a few days, the repeated rows are dropped and you are told how many.</li>
<li>Download Excel. You get one Transactions sheet with every row and, with Pro, a Summary sheet with totals by month and by category.</li></ol>
<p>The free version downloads the first 20 rows of the combined list, so a full year of statements needs Pro ($19 once). All rows are shown on screen first, so you can check the result before paying.</p>
<h2>Doing it by hand in Excel</h2>
<p>If you already have each month as a CSV with identical columns, put the files in one folder and use <strong>Data → Get Data → From File → From Folder</strong>, then Combine. Power Query stacks the files into one table. It only works when every file has the same layout, and it will not remove overlapping rows unless you add a Remove Duplicates step, which also deletes genuine repeat payments on the same day.</p>
<h2>Checking nothing is missing</h2>
<ul><li>The first balance of each month should equal the last balance of the month before.</li>
<li>The monthly totals on the Summary sheet should match the “total deposits” and “total withdrawals” printed on each statement.</li>
<li>Look for gaps: a month with no transactions usually means a statement was left out.</li></ul>
<h2>Accounts with different currencies or owners</h2>
<p>Keep each account in its own file. Mixing two accounts in one sheet makes balances meaningless and makes transfers between them look like income and spending.</p>` },
  {
    slug: 'bank-statement-to-excel-for-tax-return', title: 'Turning bank statements into a spreadsheet for your tax return or accountant',
    desc: 'What your accountant actually needs from your bank statements, and how to produce it in a few minutes.',
    body: `
<p>If you are self-employed, a landlord, or run a small company without bookkeeping software, tax time usually means handing over a pile of PDF statements. Accountants then charge for the hours spent typing them up. Sending a clean spreadsheet instead saves that cost and gets you answers faster.</p>
<h2>What a useful spreadsheet looks like</h2>
<ul><li><strong>One row per transaction</strong>, with the date in one column and the amount in one column.</li>
<li><strong>Money out negative, money in positive</strong>, or separate “Money out” and “Money in” columns. TidyStatement gives both.</li>
<li><strong>The whole tax year in one sheet</strong>, in date order, with no repeated rows.</li>
<li><strong>A category column</strong> so obvious items (fuel, software, rent, bank fees) are already grouped. Categories are a starting point: your accountant decides what is allowable.</li></ul>
<h2>Producing it</h2>
<ol><li>Download each statement for the tax year from online banking as PDF, or export the transactions as CSV if your bank allows a custom date range.</li>
<li>Open the <a href="{BASE}">converter</a> and add all the files together.</li>
<li>Tick <strong>Sort by date</strong> and <strong>Tidy descriptions</strong>, then check the totals against your statements.</li>
<li>Download Excel. With Pro, a Summary sheet shows totals by month and by category, which is often what the accountant asks for first.</li></ol>
<h2>Keep business and personal apart</h2>
<p>If business payments went through a personal account, do not delete the personal rows. Add a column marking each row business or personal instead. An accountant needs to see the full account to be sure nothing was missed.</p>
<h2>Privacy</h2>
<p>Statements contain everything about your finances. TidyStatement converts them inside your browser, so they are not uploaded to us or anyone else. Send the finished spreadsheet to your accountant through whatever secure channel they provide.</p>
<p class="muted">This guide is about preparing records. It is not tax advice.</p>` }
];

export const VIEWERS = {
  qbo: { name: 'QBO', app: 'QuickBooks', what: 'A .qbo file is the Web Connect download banks offer for QuickBooks. Inside are a short header, the bank ID (INTU.BID), the account number and type, and one block per transaction with its date, amount, payee, memo and unique ID.' },
  qfx: { name: 'QFX', app: 'Quicken', what: 'A .qfx file is the Web Connect download banks offer for Quicken. It holds a header, the bank ID Quicken checks (INTU.BID), the account details and one block per transaction.' },
  ofx: { name: 'OFX', app: 'Microsoft Money, GnuCash or Xero', what: 'An .ofx file is the open standard for bank downloads. It holds the account details and one block per transaction with date, amount, payee, memo and a unique ID.' },
  qif: { name: 'QIF', app: 'Quicken', what: 'A .qif file is a simple text list: for each transaction a line for the date, one for the amount, one for the payee and one for the memo, separated by a ^ line.' }
};

/* TidyStatement interface. Statements are read and converted on this device only.
   The only network calls are: an anonymous page counter, licence checks and the contact form. */
(function () {
  'use strict';
  var script = document.currentScript;
  var BASE = script.src.replace(/assets\/app\.js.*$/, '');
  var API = 'https://pkcluieclazvrswfezau.supabase.co/functions/v1/api';
  var FREE_ROWS = 20, PRICE = '$19';
  var POLAR = document.documentElement.getAttribute('data-pay') === 'polar';
  var TS = window.TS;

  var FORMATS = [
    { id: 'xlsx', label: 'Excel', sub: '.xlsx', ext: 'xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
    { id: 'csv', label: 'CSV', sub: '', ext: 'csv', mime: 'text/csv' },
    { id: 'qbo', label: 'QuickBooks', sub: '.qbo', ext: 'qbo', mime: 'application/vnd.intu.qbo' },
    { id: 'qfx', label: 'Quicken', sub: '.qfx', ext: 'qfx', mime: 'application/vnd.intu.qfx' },
    { id: 'ofx', label: 'OFX', sub: '', ext: 'ofx', mime: 'application/x-ofx' },
    { id: 'qif', label: 'QIF', sub: '', ext: 'qif', mime: 'application/qif' },
    { id: 'xero', label: 'Xero', sub: 'CSV', ext: 'csv', mime: 'text/csv' },
    { id: 'qbocsv', label: 'QuickBooks Online', sub: 'CSV', ext: 'csv', mime: 'text/csv' },
    { id: 'ynab', label: 'YNAB', sub: 'CSV', ext: 'csv', mime: 'text/csv' },
    { id: 'custom', label: 'Custom', sub: 'your layout', ext: 'csv', mime: 'text/csv' }
  ];
  var ROLES = [['date', 'Date'], ['description', 'Description'], ['payee', 'Payee'], ['amount', 'Amount (one column)'], ['debit', 'Money out'], ['credit', 'Money in'], ['balance', 'Balance'], ['type', 'Debit/credit marker'], ['ref', 'Reference / cheque no.']];

  function $(sel, el) { return (el || document).querySelector(sel); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function money(n) { return (n < 0 ? '-' : '') + Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function ping(kind, name, ref) {
    try {
      var body = JSON.stringify({ k: kind, n: name, r: ref || '' });
      if (navigator.sendBeacon) navigator.sendBeacon(API + '/hit', new Blob([body], { type: 'text/plain' }));
      else fetch(API + '/hit', { method: 'POST', body: body, keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  function isPro() { return !!store('ts_key'); }

  /* ---------- page counter ---------- */
  (function () {
    var path = location.pathname.replace(/^.*\/tidystatement/, '') || '/';
    var ref = '';
    try { if (document.referrer) { var h = new URL(document.referrer).hostname; if (h && h !== location.hostname) ref = h; } } catch (e) {}
    var src = new URLSearchParams(location.search).get('ref') || new URLSearchParams(location.search).get('utm_source');
    ping('pv', path, src || ref);
  })();

  /* ---------- licence ---------- */
  function refreshProUI() {
    document.querySelectorAll('[data-unlock]').forEach(function (b) {
      if (isPro()) { b.textContent = 'Pro ✓'; b.classList.add('ghost'); }
    });
  }
  function verifyKey(key) {
    return fetch(API + '/verify?key=' + encodeURIComponent(key)).then(function (r) { return r.json(); }).then(function (j) { return !!j.valid; });
  }
  (function recheck() {
    var key = store('ts_key'), last = +store('ts_key_checked') || 0;
    if (!key || Date.now() - last < 7 * 864e5) return;
    verifyKey(key).then(function (ok) { if (ok) store('ts_key_checked', String(Date.now())); else { store('ts_key', null); refreshProUI(); } }).catch(function () {});
  })();

  var modal;
  function openUnlock(reason) {
    if (!modal) {
      modal = document.createElement('dialog');
      modal.className = 'modal';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.close(); });
    }
    var pro = isPro();
    modal.innerHTML = '<div class="in"><button class="x" aria-label="Close" data-close>×</button>' + (pro
      ? '<h2>Pro is active on this browser</h2><p>Thank you. Your licence key:</p><div class="keybox">' + esc(store('ts_key')) + '</div><p class="muted" style="margin-top:12px">Keep this key. Enter it on any other browser to unlock Pro there too.</p><button class="btn ghost" data-close>Close</button>'
      : '<h2>Unlock every transaction</h2><p class="muted">' + esc(reason || 'The free version exports the first ' + FREE_ROWS + ' transactions of each conversion.') + '</p>' +
        '<ul><li><strong>Unlimited transactions</strong> and files</li><li>Every format: Excel, CSV, QBO, QFX, OFX, QIF, Xero, YNAB</li><li>Excel <strong>Summary sheet</strong>: totals by month and by category</li><li><strong>' + PRICE + ' once.</strong> No subscription, no account</li><li>Still 100% private: nothing is uploaded</li></ul>' +
        '<button class="btn big" style="width:100%" data-buy>Unlock Pro for ' + PRICE + (POLAR ? ' — pay by card' : ' — pay with PayPal or card') + '</button>' +
        '<p class="muted center" style="font-size:.86rem;margin:10px 0 0">' + (POLAR ? 'One-time payment through Polar, our payment provider. Sales tax or VAT is added where your country requires it.' : 'One-time payment handled by PayPal.') + ' Your key appears right after payment.</p>' +
        '<div class="sep"></div><label class="f" for="ts-key">Already have a licence key?</label><div class="rowf"><input class="field" id="ts-key" placeholder="TS-XXXXX-XXXXX-XXXXX-XXXXX" autocomplete="off" spellcheck="false"><button class="btn ghost" data-activate>Activate</button></div><p class="msg" id="ts-key-msg" role="status"></p>' +
        '<details><summary class="muted" style="cursor:pointer;font-size:.9rem">Lost your key?</summary><p class="muted" style="font-size:.9rem;margin:8px 0">' + (POLAR ? 'Enter the email you paid with and the order or invoice number from your receipt. (Paid by PayPal earlier? Use your PayPal email and transaction ID.)' : 'Enter the PayPal email you paid with and the PayPal transaction ID from your receipt.') + '</p><div class="rowf" style="flex-wrap:wrap"><input class="field" id="ts-rec-email" type="email" placeholder="Email you paid with"><input class="field" id="ts-rec-txn" placeholder="' + (POLAR ? 'Order or invoice number' : 'Transaction ID') + '"><button class="btn ghost" data-recover>Find key</button></div><p class="msg" id="ts-rec-msg" role="status"></p></details>') + '</div>';
    if (!modal.open) modal.showModal();
    ping('ev', 'unlock_open');
  }
  function activate(key, msgEl) {
    key = String(key || '').trim().toUpperCase();
    if (!/^TS(-[A-Z0-9]{5}){4}$/.test(key)) { msgEl.className = 'msg err'; msgEl.textContent = 'That does not look like a licence key.'; return; }
    msgEl.className = 'msg'; msgEl.textContent = 'Checking…';
    verifyKey(key).then(function (ok) {
      if (!ok) { msgEl.className = 'msg err'; msgEl.textContent = 'This key was not found. Check for typos.'; return; }
      store('ts_key', key); store('ts_key_checked', String(Date.now()));
      ping('ev', 'license_activated');
      refreshProUI(); if (modal && modal.open) openUnlock(); render();
    }).catch(function () { msgEl.className = 'msg err'; msgEl.textContent = 'Could not reach the licence server. Check your connection and try again.'; });
  }
  function startCheckout() {
    var token = (crypto.randomUUID ? crypto.randomUUID() : 't' + Date.now() + Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2)).toLowerCase();
    store('ts_token', token); store('ts_token_at', String(Date.now()));
    if (typeof state !== 'undefined' && state) state.leaving = true;
    ping('ev', 'checkout_click');
    location.href = API + '/checkout?t=' + encodeURIComponent(token) + '&src=' + encodeURIComponent(location.pathname.replace(/^.*\/tidystatement/, '') || '/');
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-unlock],[data-close],[data-buy],[data-activate],[data-recover]');
    if (!t) return;
    if (t.hasAttribute('data-unlock')) { e.preventDefault(); openUnlock(); }
    else if (t.hasAttribute('data-close')) modal && modal.close();
    else if (t.hasAttribute('data-buy')) startCheckout();
    else if (t.hasAttribute('data-activate')) activate($('#ts-key').value, $('#ts-key-msg'));
    else if (t.hasAttribute('data-recover')) {
      var m = $('#ts-rec-msg'); m.className = 'msg'; m.textContent = 'Looking…';
      fetch(API + '/recover', { method: 'POST', body: JSON.stringify({ email: $('#ts-rec-email').value, txn: $('#ts-rec-txn').value }) }).then(function (r) { return r.json(); }).then(function (j) {
        if (j.found) { $('#ts-key').value = j.key; activate(j.key, $('#ts-key-msg')); m.textContent = ''; }
        else { m.className = 'msg err'; m.textContent = 'No purchase matched. Check both values, or use the contact page.'; }
      }).catch(function () { m.className = 'msg err'; m.textContent = 'Could not reach the server.'; });
    }
  });

  /* ---------- thank-you page ---------- */
  var thanks = $('#ts-thanks');
  if (thanks) {
    var qs = new URLSearchParams(location.search), token = qs.get('t') || store('ts_token') || '', checkoutId = qs.get('c') || qs.get('checkout_id') || '';
    var tries = 0, payName = POLAR ? 'The payment provider' : 'PayPal';
    var poll = function () {
      tries++;
      fetch(API + '/status?t=' + encodeURIComponent(token) + (checkoutId ? '&c=' + encodeURIComponent(checkoutId) : '')).then(function (r) { return r.json(); }).then(function (j) {
        if (j.paid) {
          store('ts_key', j.key); store('ts_key_checked', String(Date.now())); ping('ev', 'purchase_confirmed'); refreshProUI();
          thanks.innerHTML = '<h1>Thank you — Pro is unlocked</h1><p class="lead">This browser is ready. Save your licence key so you can unlock other browsers too:</p><div class="keybox">' + esc(j.key) + '</div><p style="margin-top:22px"><a class="btn big" href="' + BASE + '">Start converting</a></p>';
        } else if (tries < 60) setTimeout(poll, 3000);
        else thanks.innerHTML = '<h1>Payment is taking longer than usual to confirm</h1><p class="lead">' + payName + ' has not confirmed the payment yet. This can take a few minutes. Keep this page open or come back to it later — your key will appear here.</p><p>If you have a receipt, you can also fetch your key yourself: open <a href="' + BASE + 'pricing/">Pricing</a>, choose “Unlock Pro”, then “Lost your key?”. Still stuck? <a href="' + BASE + 'contact/">Contact us</a> and we will sort it out.</p><p><button class="btn" onclick="location.reload()">Check again</button></p>';
      }).catch(function () { if (tries < 60) setTimeout(poll, 4000); });
    };
    if (token || checkoutId) poll(); else thanks.innerHTML = '<h1>Thanks for visiting</h1><p class="lead">No payment reference was found on this page. If you just paid, use “Lost your key?” in the unlock window with the email you paid with and the ' + (POLAR ? 'order number' : 'transaction ID') + ' from your receipt.</p><p><a class="btn" href="' + BASE + '">Back to the converter</a></p>';
  }

  /* ---------- contact form ---------- */
  var cform = $('#ts-contact');
  if (cform) cform.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = $('#ts-contact-msg'); msg.className = 'msg'; msg.textContent = 'Sending…';
    fetch(API + '/contact', { method: 'POST', body: JSON.stringify({ email: cform.email.value, message: cform.message.value }) }).then(function (r) { return r.json(); }).then(function (j) {
      if (j.ok) { msg.className = 'msg ok'; msg.textContent = 'Sent. We reply by email, usually within two working days.'; cform.reset(); }
      else { msg.className = 'msg err'; msg.textContent = j.error || 'Could not send. Please try again.'; }
    }).catch(function () { msg.className = 'msg err'; msg.textContent = 'Could not send. Please try again.'; });
  });

  refreshProUI();

  // A buyer who paid but never came back through the thank-you page: unlock on their next visit.
  (function pendingPurchase() {
    var tok = store('ts_token'), at = +store('ts_token_at') || 0;
    if (!tok || isPro() || thanks || Date.now() - at > 3 * 864e5) return;
    fetch(API + '/status?t=' + encodeURIComponent(tok)).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.paid) return;
      store('ts_key', j.key); store('ts_key_checked', String(Date.now())); store('ts_token', null);
      ping('ev', 'purchase_confirmed_late'); refreshProUI(); openUnlock();
      if (root && state) render();
    }).catch(function () {});
  })();

  /* ---------- converter ---------- */
  var root = $('#ts-app');
  if (!root || !TS) return;
  var preset = root.getAttribute('data-to') || 'xlsx';
  var defOrder = root.getAttribute('data-order') || (/^(en-US|en-PH|es-US|en-CA)$/i.test(navigator.language || '') ? 'MDY' : 'DMY');
  var saved = {};
  try { saved = JSON.parse(store('ts_opts') || '{}'); } catch (e) {}
  var state = {
    files: [], seq: 0, showAll: false, removed: 0,
    view: { tidy: !!saved.tidy, sort: !!saved.sort, dedupe: saved.dedupe !== false, link: saved.link !== false },
    transfers: null, manual: [], blocked: {}, linkFrom: null, uid: 0, tab: 'overview', fresh: false,
    format: FORMATS.some(function (f) { return f.id === preset; }) ? preset : 'xlsx',
    opts: { acctType: saved.acctType || 'CHECKING', currency: root.getAttribute('data-currency') || saved.currency || 'USD', acctId: '', intuBid: saved.intuBid || '3000', dateFormat: saved.dateFormat || (defOrder === 'DMY' ? 'DMY' : 'MDY'), csvDate: saved.csvDate || 'ISO' }
  };
  var rules = [], tpl = { cols: ['date', 'description', 'amount'], dateFormat: 'ISO', delimiter: ',', decimal: '.', sign: 'normal', header: true };
  try { rules = JSON.parse(store('ts_rules') || '[]') || []; } catch (e) { rules = []; }
  try { var st = JSON.parse(store('ts_tpl') || 'null'); if (st && st.cols) tpl = st; } catch (e) {}
  function saveRules() { store('ts_rules', JSON.stringify(rules)); }
  function saveTpl() { store('ts_tpl', JSON.stringify(tpl)); }
  function multi() { return state.files.filter(function (f) { return f.status === 'ok' && f.txns.length; }).length > 1; }
  function catOf(t) { if (t.transfer) return 'Transfer between own accounts'; var r = TS.applyRules(t.description, rules); return (r && r.category) || TS.categorize(t.description, t.amount); }
  var pdfjsPromise = null;
  function loadPdfjs() {
    if (!pdfjsPromise) pdfjsPromise = import(BASE + 'assets/vendor/pdf.min.mjs').then(function (m) { m.GlobalWorkerOptions.workerSrc = BASE + 'assets/vendor/pdf.worker.min.mjs'; return m; });
    return pdfjsPromise;
  }
  function readAs(file, how) {
    return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = function () { rej(new Error('Could not read the file.')); }; if (how === 'text') fr.readAsText(file); else fr.readAsArrayBuffer(file); });
  }
  function decodeText(buf) {
    var u8 = new Uint8Array(buf);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch (e) { return new TextDecoder('windows-1252').decode(u8); }
  }
  function pdfPages(buf, password) {
    return loadPdfjs().then(function (pdfjs) {
      return pdfjs.getDocument({ data: new Uint8Array(buf), password: password, verbosity: 0 }).promise.then(function (doc) {
        var pages = [], chain = Promise.resolve();
        for (var p = 1; p <= doc.numPages; p++) (function (p) {
          chain = chain.then(function () { return doc.getPage(p); }).then(function (page) { return page.getTextContent(); }).then(function (tc) {
            pages.push({ items: tc.items.map(function (it) { return { str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height }; }) });
          });
        })(p);
        return chain.then(function () { return { pages: pages, doc: doc }; });
      });
    });
  }

  /* ---------- spreadsheets: work out what the file really is ---------- */
  // Banks often give a file an .xlsx or .xls name when it is really an old binary workbook,
  // an HTML table or plain text. Look at the content, not the name.
  function sheetWorker(buf) {
    return new Promise(function (res, rej) {
      var w;
      try { w = new Worker(BASE + 'assets/xlsx-worker.js?v=2'); } catch (e) { rej(new Error('This browser could not start the spreadsheet reader.')); return; }
      w.onmessage = function (e) {
        w.terminate();
        if (e.data.error) rej(new Error(/password|encrypt/i.test(e.data.error) ? 'This workbook is password-protected. Open it in Excel, remove the password (File → Info → Protect Workbook → Encrypt with Password, clear it), save it and drop it here again.' : 'This spreadsheet could not be read (' + e.data.error.slice(0, 80) + '). Try saving it as CSV and dropping that instead.'));
        else res(e.data.rows);
      };
      w.onerror = function () { w.terminate(); rej(new Error('The spreadsheet reader could not be loaded. Check your connection and try again.')); };
      w.postMessage(buf, [buf]);
    });
  }
  function htmlTableRows(text) {
    var doc = new DOMParser().parseFromString(text, 'text/html'), best = [];
    doc.querySelectorAll('table').forEach(function (tb) {
      var rows = [];
      tb.querySelectorAll('tr').forEach(function (tr) {
        if (tr.closest('table') !== tb) return;
        var cells = []; tr.querySelectorAll('th,td').forEach(function (c) { if (c.closest('tr') === tr) cells.push(c.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()); });
        if (cells.some(function (c) { return c; })) rows.push(cells);
      });
      if (rows.length > best.length) best = rows;
    });
    return best;
  }
  function readSpreadsheet(buf, f) {
    f = f || {};
    var u8 = new Uint8Array(buf);
    var isZip = u8[0] === 0x50 && u8[1] === 0x4b, isOle = u8[0] === 0xd0 && u8[1] === 0xcf && u8[2] === 0x11 && u8[3] === 0xe0;
    if (isZip) {
      try { var rows = TS.parseXLSX(u8, window.fflate); if (rows.length) { f.source = 'xlsx'; return Promise.resolve(rows); } } catch (e) {}
      f.source = 'xlsx (fallback reader)'; return sheetWorker(buf.slice(0));
    }
    if (isOle) { f.source = 'old binary workbook'; return sheetWorker(buf.slice(0)); }
    var text = decodeText(buf), head = text.slice(0, 4000).replace(/^\uFEFF/, '');
    if (/urn:schemas-microsoft-com:office:spreadsheet|<\?mso-application/i.test(head)) { f.source = 'XML spreadsheet'; return sheetWorker(buf.slice(0)); }
    if (/^\s*<|<table|<html/i.test(head)) { var hr = htmlTableRows(text); if (hr.length) { f.source = 'HTML table'; return Promise.resolve(hr); } }
    f.source = 'delimited text'; return Promise.resolve(TS.parseCSV(text));
  }

  /* ---------- OCR for scanned statements (runs on this device) ---------- */
  var ocrWorker = null, ocrLoading = null;
  function loadOcr() {
    if (ocrWorker) return Promise.resolve(ocrWorker);
    if (!ocrLoading) ocrLoading = new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = BASE + 'assets/vendor/ocr/tesseract.min.js'; sc.onload = res; sc.onerror = function () { rej(new Error('The text-recognition engine could not be loaded. Check your connection and try again.')); }; document.head.appendChild(sc);
    }).then(function () {
      return window.Tesseract.createWorker('eng', 1, { workerPath: BASE + 'assets/vendor/ocr/worker.min.js', corePath: BASE + 'assets/vendor/ocr/', langPath: BASE + 'assets/vendor/ocr/', gzip: true, workerBlobURL: false });
    }).then(function (w) { ocrWorker = w; return w; });
    return ocrLoading;
  }
  // Reads every scanned page twice at most: a second pass with a different page layout mode
  // is run only when the first leaves rows unverified, and the better result is kept.
  function ocrFile(f, count, getCanvas, setItems) {
    f.progress = 'Loading text recognition…'; render();
    var canvases = [];
    function pass(psm, label) {
      var out = [], chain = loadOcr().then(function (w) { return w.setParameters({ tessedit_pageseg_mode: psm, preserve_interword_spaces: '1' }).then(function () { return w; }); });
      for (var k = 0; k < count; k++) (function (k) {
        chain = chain.then(function (w) {
          f.progress = label + ' page ' + (k + 1) + ' of ' + count + '…'; render();
          return (canvases[k] ? Promise.resolve(canvases[k]) : getCanvas(k).then(function (c) { canvases[k] = c; return c; })).then(function (c) {
            return w.recognize(c).then(function (r) {
              out[k] = TS.itemsFromOcrWords(r.data.words || [], c.height, c.width / 612, TS.skewFromWords(r.data.words || []));
              return w;
            });
          });
        });
      })(k);
      return chain.then(function () { return out; });
    }
    function score(pages) {
      var r = TS.extractFromPdfItems(pages, { ocr: true }), v = r.verify || {};
      return { n: r.txns.length, s: v.hasBalance ? (v.ok || 0) * 2 + (v.fixed || 0) - (v.review || 0) * 3 : r.txns.length, clean: v.hasBalance && !v.review && r.txns.length > 0 };
    }
    function assemble(items) { var pages = f.pages.map(function (p) { return p; }); var tmp = []; items.forEach(function (it, k) { setItems(k, it); }); return f.pages.slice(); }
    return pass('11', 'Reading').then(function (a) {
      var pagesA = assemble(a), sa = score(pagesA);
      if (sa.clean) return;
      return pass('6', 'Double-checking').then(function (b) {
        var pagesB = assemble(b), sb = score(pagesB);
        if (sb.s < sa.s || (sb.s === sa.s && sb.n < sa.n)) assemble(a);
      });
    }).then(function () { canvases = []; f.progress = ''; ping('ev', 'ocr_used'); });
  }

  function addFile(file, demo) {
    if (!demo) state.files = state.files.filter(function (x) { return !x.demo; });
    var f = { id: ++state.seq, demo: !!demo, name: file.name, size: file.size, status: 'reading', kind: '', txns: [], warnings: [], dateOrder: 'auto', flip: false, mapping: null };
    state.files.push(f); render();
    var ext = (/\.([a-z0-9]+)$/i.exec(file.name) || [, ''])[1].toLowerCase();
    var job;
    var pdfFromBuf = function (buf) {
      f.kind = 'pdf';
      return Promise.resolve(buf).then(function (buf) {
        var attempt = function (pw) {
          return pdfPages(buf.slice(0), pw).catch(function (err) {
            if (err && err.name === 'PasswordException') {
              var entered = window.prompt(err.code === 2 ? 'Wrong password. Try again:' : 'This PDF is password-protected. Enter its password (it stays on this device):');
              if (entered == null) throw new Error('A password is needed to open this PDF.');
              return attempt(entered);
            }
            throw err;
          });
        };
        return attempt(undefined);
      }).then(function (r) {
        f.pages = r.pages;
        var scanned = [];
        r.pages.forEach(function (pg, i) { if (pg.items.map(function (it) { return it.str; }).join('').replace(/\s/g, '').length < 12) scanned.push(i); });
        if (!scanned.length) return;
        f.ocr = scanned.length >= r.pages.length / 2;
        return ocrFile(f, scanned.length, function (k) {
          return r.doc.getPage(scanned[k] + 1).then(function (page) {
            var base = page.getViewport({ scale: 1 }), scale = Math.min(4, 2550 / base.width), vp = page.getViewport({ scale: scale });
            var c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
            return page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise.then(function () { return c; });
          });
        }, function (k, items) { f.pages[scanned[k]] = { items: items }; });
      });
    };
    if (ext === 'pdf' || file.type === 'application/pdf') {
      f.kind = 'pdf';
      job = readAs(file, 'buf').then(pdfFromBuf);
    } else if (/^(png|jpe?g|webp|bmp|gif|heic|heif|tiff?)$/.test(ext) || /^image\//.test(file.type)) {
      f.kind = 'pdf'; f.ocr = true; f.pages = [{ items: [] }];
      job = Promise.resolve().then(function () { return createImageBitmap(file, { imageOrientation: 'from-image' }); }).catch(function () {
        throw new Error(/^(heic|heif)$/.test(ext) || /hei[cf]/.test(file.type) ? 'This browser cannot open HEIC photos. On an iPhone, take a screenshot of the photo or share it as JPEG, then drop that file here.' : 'This browser could not open that image. Save it as JPEG or PNG and try again.');
      }).then(function (bmp) {
        return ocrFile(f, 1, function () {
          var scale = Math.min(3, Math.max(1, 2550 / bmp.width)), c = document.createElement('canvas');
          c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
          var ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bmp, 0, 0, c.width, c.height);
          return Promise.resolve(c);
        }, function (k, items) { f.pages[0] = { items: items }; });
      });
    } else if (/^(xlsx|xlsm|xls|xlsb|xml)$/.test(ext)) {
      f.kind = 'table';
      job = readAs(file, 'buf').then(function (buf) { return readSpreadsheet(buf, f); }).then(function (rows) {
        if (!rows || !rows.length) throw new Error('No rows were found in this spreadsheet.');
        f.rows = rows;
      });
    } else {
      job = readAs(file, 'buf').then(function (buf) {
        var text = decodeText(buf), head = text.slice(0, 2000);
        if (/OFXHEADER|<OFX>/i.test(head) || ext === 'ofx' || ext === 'qfx' || ext === 'qbo') { f.kind = 'ofx'; f.text = text; }
        else if (/^\s*!Type:/im.test(head) || ext === 'qif') { f.kind = 'qif'; f.text = text; }
        else if (/^%PDF/.test(head)) return pdfFromBuf(buf);
        else if (/^(docx?|pptx?|zip|rar|7z|pages|numbers|key|exe|dmg)$/.test(ext)) throw new Error(/^(numbers)$/.test(ext) ? 'Numbers files cannot be read. In Numbers choose File → Export To → Excel or CSV, then drop that file here.' : 'This file type cannot be read. Drop the statement as a PDF, photo, CSV, Excel, OFX, QFX, QBO or QIF file.');
        else if ((function (u) { return (u[0] === 0x50 && u[1] === 0x4B && u[2] === 3 && u[3] === 4) || (u[0] === 0xD0 && u[1] === 0xCF && u[2] === 0x11 && u[3] === 0xE0); })(new Uint8Array(buf, 0, Math.min(4, buf.byteLength)))) {
          // A workbook saved with the wrong extension.
          f.kind = 'table';
          return readSpreadsheet(buf, f).then(function (rows) { if (!rows || !rows.length) throw new Error('No rows were found in this spreadsheet.'); f.rows = rows; });
        }
        else { f.kind = 'table'; f.rows = TS.parseCSV(text); }
      });
    }
    job.then(function () { compute(f); f.status = 'ok'; if (!f.demo) ping('ev', 'file_' + (f.kind === 'table' ? (ext === 'xlsx' ? 'xlsx' : 'csv') : f.kind)); if (!f.demo) ping('ev', f.txns.length ? 'convert_ok' : 'convert_empty'); })
      .catch(function (err) {
        var msg = (err && err.message) || '', nm = (err && err.name) || '';
        // What went wrong, as a class only: no file name, no message text, nothing from the statement.
        var cls = /password/i.test(msg + nm) ? 'password' : /InvalidPDF|Invalid PDF|MissingPDF/i.test(msg + nm) ? 'badpdf' : /could not be loaded|could not start|Failed to fetch|dynamically imported|NetworkError|Importing a module|Load failed/i.test(msg) ? 'load' : /HEIC|could not open that image/i.test(msg) ? 'image' : /cannot be read|Numbers files/i.test(msg) ? 'type' : /No rows/i.test(msg) ? 'norows' : 'other';
        f.status = 'error';
        f.error = cls === 'badpdf' ? 'This file is not a readable PDF. It may be damaged or only partly downloaded. Download the statement again from your bank and retry.' : cls === 'load' && !/spreadsheet|text-recognition/.test(msg) ? 'Part of the converter could not be loaded. Check your connection, reload the page and try again.' : msg || 'Could not read this file.';
        var kindOf = /^(pdf|csv|txt|xlsx|xls|ofx|qfx|qbo|qif|png|jpg|jpeg|heic|webp)$/.test(ext) ? ext : 'x';
        ping('ev', 'convert_fail'); ping('ev', 'fail:' + kindOf + ':' + cls + (f.demo ? ':demo' : ''));
      })
      .then(function () { state.fresh = true; if (!f.txns.length) state.tab = 'tx'; render(); state.fresh = false; });
  }

  function compute(f) {
    var res, order = f.dateOrder;
    f.unsure = false;
    if (f.kind === 'pdf') {
      res = TS.extractFromPdfItems(f.pages, { dateOrder: order, ocr: !!f.ocr });
      if (order === 'auto' && res.dateOrderSure === false && defOrder !== res.dateOrder) res = TS.extractFromPdfItems(f.pages, { dateOrder: defOrder, ocr: !!f.ocr });
      f.unsure = order === 'auto' && res.dateOrderSure === false;
      if (f.flip) res.txns.forEach(function (t) { t.amount = -t.amount; });
    } else if (f.kind === 'table') {
      if (!f.analysis) f.analysis = TS.analyzeTable(f.rows);
      var an = { headerIndex: f.analysis.headerIndex, cols: f.analysis.cols, stats: f.analysis.stats, mapping: f.mapping || f.analysis.mapping };
      res = TS.buildTransactions(f.rows, an, { dateOrder: order, flip: f.flip });
      if (order === 'auto' && res.dateOrderSure === false && defOrder !== res.dateOrder) res = TS.buildTransactions(f.rows, an, { dateOrder: defOrder, flip: f.flip });
      f.unsure = order === 'auto' && res.dateOrderSure === false;
    } else if (f.kind === 'ofx') {
      res = TS.parseOFX(f.text);
      if (f.flip) res.txns.forEach(function (t) { t.amount = -t.amount; });
    } else if (f.kind === 'qif') {
      res = TS.parseQIF(f.text, order === 'auto' ? undefined : order);
      if (order === 'auto' && res.dateOrderSure === false && defOrder !== res.dateOrder) res = TS.parseQIF(f.text, defOrder);
      f.unsure = order === 'auto' && res.dateOrderSure === false;
      if (f.flip) res.txns.forEach(function (t) { t.amount = -t.amount; });
    }
    f.txns = res.txns; f.warnings = res.warnings || []; f.recon = res.recon || null; f.verify = res.verify || null; f.usedOrder = res.dateOrder;
    f.proof = res.proof || null;
    if (!f.account) f.account = (f.name.replace(/\.[^.]+$/, '').replace(/\(\d+\)/g, ' ').replace(/\d{1,2}[-.]\d{1,2}[-.]\d{2,4}/g, ' ').replace(/\d{6,}/g, ' ').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Account').slice(0, 28);
    f.txns.forEach(function (t, i) { t._f = f.id; t._i = i; t._u = 'u' + (++state.uid); t.account = f.account; });
    if (!f.txns.length && !f.warnings.length) f.warnings.push('No transactions were found in this file.');
  }
  function allTxns() {
    var out = []; state.files.forEach(function (f) { if (f.status === 'ok') out = out.concat(f.txns); });
    state.removed = 0;
    if (state.view.dedupe && state.files.length > 1) { var d = TS.removeDuplicates(out); out = d.txns; state.removed = d.removed; }
    if (state.view.sort) out = TS.sortByDate(out);
    state.transfers = null;
    if (multi() && state.view.link) state.transfers = TS.matchTransfers(out, 3, { manual: state.manual, blocked: state.blocked }); else out.forEach(function (t) { t.transfer = null; t.transferWith = null; });
    return out;
  }
  function shown(t) { var r = TS.applyRules(t.description, rules); if (r && r.name) return r.name; return state.view.tidy ? TS.tidyDescription(t.description) : t.description; }

  /* ---------- rendering ---------- */
  function dropHtml(compact) {
    var input = '<input type="file" id="ts-input" multiple hidden accept=".pdf,.csv,.tsv,.txt,.xlsx,.xlsm,.xls,.xlsb,.ofx,.qfx,.qbo,.qif,.png,.jpg,.jpeg,.webp,image/*">';
    if (compact) return '<div class="drop" id="ts-drop" tabindex="0" role="button" aria-label="Choose statement files"><h2>' + (hasDemo() ? 'Drop your statement' : 'Add another statement') + '</h2><p>PDF, scan, photo, CSV, Excel, OFX, QFX, QBO, QIF</p><button class="btn small" type="button" data-pick>Choose files</button>' + input + '</div>';
    return '<div class="drop" id="ts-drop" tabindex="0" role="button" aria-label="Choose statement files"><h2>Drop your bank statement here</h2><p>PDF (downloaded or scanned), a photo, CSV, Excel, OFX, QFX, QBO or QIF. Several files and several accounts at once.</p><div class="row"><button class="btn big" type="button" data-pick>Choose files</button><button class="btn big ghost" type="button" data-sample="pdf">Try a sample statement</button></div><p class="fine muted">Files are read on this device. Nothing is uploaded.</p>' + input + '</div>';
  }
  function progressHtml() {
    var busy = state.files.filter(function (f) { return f.status === 'reading'; });
    if (!busy.length) return '';
    return '<div class="progress" role="status" aria-live="polite"><div class="pbar"><span></span></div><span class="ptext">' + busy.map(function (f) { return esc(f.progress || 'Reading') + ' ' + esc(f.name); }).join(' · ') + '</span></div>';
  }
  function toast(msg) {
    var el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = msg; document.body.appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 2400); setTimeout(function () { el.remove(); }, 2900);
  }
  function hasDemo() { return state.files.some(function (f) { return f.demo; }); }
  function monthName(m) { var p = m.split('-'); return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+p[1] - 1] + ' ' + p[0]; }
  // Overview: where the money came from and went. Transfers between the user's own accounts are left out.
  function insightsHtml(tx) {
    var I = TS.insights(tx.map(function (t) { return { date: t.date, description: t.description, amount: t.amount, category: catOf(t), transfer: t.transfer, shown: (TS.applyRules(t.description, rules) || {}).name || '' }; }));
    if (!I.count) return '';
    var mmax = 0; I.months.forEach(function (m) { mmax = Math.max(mmax, m.inn, m.out); });
    var cmax = I.categories.length ? I.categories[0].total : 0, pct = function (v, max) { return max ? Math.max(0.5, v / max * 100).toFixed(1) : 0; };
    var h = '<div class="ins">';
    h += '<section class="wide"><h4>Money in and out by month <span class="legend"><span><i class="s1"></i>Money in</span><span><i class="s2"></i>Money out</span></span></h4>' + I.months.map(function (m) {
      return '<div class="barrow" title="' + monthName(m.month) + ': in ' + money(m.inn) + ', out ' + money(m.out) + ', net ' + money(m.net) + '"><span class="lab">' + monthName(m.month) + '</span><div class="bars"><div class="bar"><span class="s1" style="width:' + pct(m.inn, mmax) + '%"></span></div><div class="bar"><span class="s2" style="width:' + pct(m.out, mmax) + '%"></span></div></div><div class="vals"><span class="val">' + money(m.inn) + '</span><span class="val">' + money(m.out) + '</span></div></div>';
    }).join('') + '<p class="hint" style="margin:10px 0 0">Net ' + money(I.net) + ' over ' + I.days + ' day' + (I.days === 1 ? '' : 's') + ' · average spend ' + money(I.perDay) + ' a day</p></section>';
    h += '<section><h4>Where the money went</h4>' + (I.categories.length ? I.categories.slice(0, 8).map(function (c) {
      return '<div class="barrow cat" title="' + esc(c.name) + ': ' + money(c.total) + ' in ' + c.n + ' payment' + (c.n === 1 ? '' : 's') + ', ' + Math.round(c.share * 100) + '% of spending"><span class="lab">' + esc(c.name) + '</span><div class="bar"><span class="s2" style="width:' + pct(c.total, cmax) + '%"></span></div><span class="val">' + money(c.total) + '</span></div>';
    }).join('') : '<p class="hint">No spending in this period.</p>') + '</section>';
    h += '<section><h4>Biggest payees</h4>' + (I.payees.length ? '<ul class="plain">' + I.payees.map(function (p) { return '<li><span class="t">' + esc(p.name) + ' <span class="d">×' + p.n + '</span></span><span class="n">' + money(p.total) + '</span></li>'; }).join('') + '</ul>' : '<p class="hint">No payments in this period.</p>') + '</section>';
    h += '<section><h4>Repeating payments</h4>' + (I.recurring.length ? '<ul class="plain">' + I.recurring.map(function (p) { return '<li><span class="t">' + esc(p.name) + ' <span class="d">×' + p.n + '</span></span><span class="n">' + money(p.typical) + ' each</span></li>'; }).join('') + '</ul>' : '<p class="hint">None found. A payee is listed here when it is paid a similar amount in two or more months.</p>') + '</section>';
    h += '<section><h4>Largest transactions</h4><ul class="plain">' + I.largestIn.slice(0, 3).concat(I.largestOut.slice(0, 4)).map(function (t) { return '<li><span class="t"><span class="d">' + t.date + '</span>' + esc(t.name) + '</span><span class="n' + (t.amount < 0 ? ' neg' : '') + '">' + money(t.amount) + '</span></li>'; }).join('') + '</ul></section>';
    return h + '</div>';
  }
  function fileHtml(f) {
    var vf = f.verify, checked = vf && vf.hasBalance ? (vf.ok || 0) + (vf.fixed || 0) : 0, need = f.txns.filter(function (t) { return t.check === 'review'; }).length;
    var meta = f.status === 'reading' ? '<span class="meta">' + esc(f.progress || 'Reading…') + '</span>' : f.status === 'error' ? '<span class="err">' + esc(f.error) + '</span>'
      : '<span class="meta">' + f.txns.length + ' transaction' + (f.txns.length === 1 ? '' : 's') + '</span>' + (f.ocr ? ' <span class="badge neutral" title="Read from a scan on this device">scan</span>' : '') + (vf && vf.hasBalance ? (!need ? ' <span class="badge" title="Each amount agrees with the running balance printed on the statement">✓ balances check out</span>' : ' <span class="badge warn" title="Rows marked “check” could not be confirmed against the running balance">' + checked + ' verified · ' + need + ' to check</span>') : (need ? ' <span class="badge warn">' + need + ' to check</span>' : (f.recon && f.recon.total >= 2 && f.recon.matched === f.recon.total ? ' <span class="badge" title="Each amount agrees with the running balance">✓ balances check out</span>' : '')));
    var proof = '';
    if (f.status === 'ok' && f.proof) {
      var pin = 0, pout = 0; f.txns.forEach(function (t) { if (t.amount >= 0) pin += t.amount; else pout -= t.amount; });
      proof = f.proof.ok
        ? '<div class="proof ok"><strong>Proof ✓</strong> opening ' + money(f.proof.opening) + ' + in ' + money(pin) + ' − out ' + money(pout) + ' = closing ' + money(f.proof.closing) + (f.proof.source === 'printed' ? ', as printed on the statement' : ', matching the running balance') + '</div>'
        : '<div class="proof bad"><strong>Totals do not add up.</strong> Opening ' + money(f.proof.opening) + ' plus these transactions gives ' + money(f.proof.opening + f.proof.sum) + ', but the statement closes at ' + money(f.proof.closing) + ' (difference ' + money(Math.abs(f.proof.diff)) + '). A row may be missing or misread.</div>';
    }
    var acct = f.status === 'ok' && state.files.length > 1 ? ' <button class="linkbtn" type="button" data-acct="' + f.id + '" title="Rename this account">' + esc(f.account || 'Account') + ' ✎</button>' : '';
    return '<li><span class="name">' + esc(f.name) + (f.demo ? ' <span class="badge neutral">example</span>' : '') + '</span>' + acct + meta + proof + '<span class="sp"><button class="btn small ghost" type="button" data-remove="' + f.id + '">Remove</button></span></li>';
  }
  function adjustHtml(f) {
    if (f.status !== 'ok') return '';
    var h = '<details class="adjust"' + (f.open || f.unsure || !f.txns.length ? ' open' : '') + ' data-adj="' + f.id + '"><summary>Adjust how “' + esc(f.name) + '” is read</summary><div class="grid">';
    if (f.kind === 'table') {
      var map = f.mapping || f.analysis.mapping;
      ROLES.forEach(function (r) {
        h += '<label class="f">' + r[1] + '<select data-map="' + f.id + ':' + r[0] + '"><option value="-1">— none —</option>' +
          f.analysis.cols.map(function (c) { return '<option value="' + c.index + '"' + (map[r[0]] === c.index ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label>';
      });
    }
    if (f.kind !== 'ofx') h += '<label class="f">Dates like 03/04<select data-order="' + f.id + '"><option value="auto"' + (f.dateOrder === 'auto' ? ' selected' : '') + '>Auto-detect</option><option value="MDY"' + (f.dateOrder === 'MDY' ? ' selected' : '') + '>Month first (03/04 = 4 March)</option><option value="DMY"' + (f.dateOrder === 'DMY' ? ' selected' : '') + '>Day first (03/04 = 3 April)</option></select></label>';
    h += '<label class="c" style="align-self:end;padding-bottom:8px"><input type="checkbox" data-flip="' + f.id + '"' + (f.flip ? ' checked' : '') + '> Flip signs (credit card statements)</label>';
    if (f.kind === 'table') h += '<div style="grid-column:1/-1;display:flex;gap:10px;flex-wrap:wrap;align-items:center">' + (f.mapping || f.dateOrder !== 'auto' || f.flip ? '<button class="btn small" type="button" data-reset="' + f.id + '">Reset to automatic</button>' : '') + '<button class="btn small ghost" type="button" data-report="' + f.id + '">Columns look wrong? Copy a privacy-safe report</button><span class="hint">The report describes the layout only: every letter becomes “a” and every digit “9”.</span></div>';
    return h + '</div></details>';
  }
  function optsHtml() {
    var o = state.opts, f = state.format, h = '';
    var acct = '<label class="f">Account type<select data-opt="acctType"><option value="CHECKING"' + (o.acctType === 'CHECKING' ? ' selected' : '') + '>Bank / checking</option><option value="SAVINGS"' + (o.acctType === 'SAVINGS' ? ' selected' : '') + '>Savings</option><option value="CREDITCARD"' + (o.acctType === 'CREDITCARD' ? ' selected' : '') + '>Credit card</option></select></label>';
    if (f === 'qbo' || f === 'qfx' || f === 'ofx') {
      h += acct + '<label class="f">Currency<input type="text" class="field" data-opt="currency" maxlength="3" value="' + esc(o.currency) + '"></label>' +
        '<label class="f">Account number (optional)<input type="text" class="field" data-opt="acctId" value="' + esc(o.acctId) + '" placeholder="Last digits are enough"></label>';
      if (f !== 'ofx') h += '<label class="f">Bank ID for ' + (f === 'qbo' ? 'QuickBooks' : 'Quicken') + '<select data-opt="intuBid"><option value="3000"' + (o.intuBid === '3000' ? ' selected' : '') + '>Default (3000)</option><option value="10898"' + (o.intuBid === '10898' ? ' selected' : '') + '>10898</option><option value="custom"' + (o.intuBid !== '3000' && o.intuBid !== '10898' ? ' selected' : '') + '>Custom…</option></select></label>';
    } else if (f === 'qif') {
      h += acct + '<label class="f">Date format<select data-opt="dateFormat"><option value="MDY"' + (o.dateFormat === 'MDY' ? ' selected' : '') + '>MM/DD/YYYY</option><option value="DMY"' + (o.dateFormat === 'DMY' ? ' selected' : '') + '>DD/MM/YYYY</option></select></label>';
    } else if (f === 'csv') {
      h += '<label class="f">Date format<select data-opt="csvDate"><option value="ISO"' + (o.csvDate === 'ISO' ? ' selected' : '') + '>2026-01-31</option><option value="MDY"' + (o.csvDate === 'MDY' ? ' selected' : '') + '>01/31/2026</option><option value="DMY"' + (o.csvDate === 'DMY' ? ' selected' : '') + '>31/01/2026</option></select></label>';
    }
    if (f === 'custom') {
      var sel = function (k, pairs) { return '<select data-tpl="' + k + '">' + pairs.map(function (p) { return '<option value="' + p[0] + '"' + (String(tpl[k]) === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select>'; };
      return '<div class="custom"><div class="chips">' + tpl.cols.map(function (c, i) { return '<button type="button" class="chip" data-tplrm="' + i + '" title="Remove this column">' + (i + 1) + '. ' + TS.CUSTOM_COLS[c] + ' ×</button>'; }).join('') +
        '<select data-tpladd aria-label="Add a column"><option value="">+ Add column…</option>' + Object.keys(TS.CUSTOM_COLS).map(function (c) { return '<option value="' + c + '">' + TS.CUSTOM_COLS[c] + '</option>'; }).join('') + '</select></div>' +
        '<div class="opts"><label class="f">Date format' + sel('dateFormat', [['ISO', '2026-01-31'], ['MDY', '01/31/2026'], ['DMY', '31/01/2026'], ['DMONY', '31-Jan-2026']]) + '</label><label class="f">Separator' + sel('delimiter', [[',', 'Comma'], [';', 'Semicolon'], ['\t', 'Tab']]) + '</label><label class="f">Decimal mark' + sel('decimal', [['.', '1234.56'], [',', '1234,56']]) + '</label><label class="f">Amount sign' + sel('sign', [['normal', 'Money out is negative'], ['reversed', 'Money out is positive']]) + '</label><label class="f">Header row' + sel('header', [['true', 'Include'], ['false', 'Leave out']]) + '</label></div><p class="hint" style="margin:0 0 12px">This layout is remembered on this device for next time.</p></div>';
    }
    return h ? '<div class="opts">' + h + '</div>' : '';
  }
  function rulesHtml() {
    if (!allCount()) return '';
    return '<details class="adjust"' + (state.rulesOpen ? ' open' : '') + ' data-rules><summary>Payee rules (' + rules.length + ')</summary><p class="hint" style="margin:0 0 10px">Rename and categorise transactions automatically. Rules are saved on this device and applied to every statement you convert.</p>' +
      (rules.length ? '<ul class="rulelist">' + rules.map(function (r, i) { return '<li>contains <code>' + esc(r.match) + '</code> → ' + (r.name ? '<strong>' + esc(r.name) + '</strong>' : 'keep name') + (r.category ? ' · ' + esc(r.category) : '') + ' <button class="mini" type="button" data-ruledel="' + i + '" aria-label="Delete rule">×</button></li>'; }).join('') + '</ul>' : '') +
      '<div class="grid"><label class="f">When the description contains<input class="field" type="text" id="ts-rule-match" placeholder="amzn"></label><label class="f">Rename to<input class="field" type="text" id="ts-rule-name" placeholder="Amazon"></label><label class="f">Category (optional)<input class="field" type="text" id="ts-rule-cat" placeholder="Office supplies"></label><div style="align-self:end;display:flex;gap:8px;flex-wrap:wrap"><button class="btn small" type="button" data-ruleadd>Add rule</button><button class="btn small ghost" type="button" data-rulesexport>Export</button><label class="btn small ghost" style="cursor:pointer">Import<input type="file" id="ts-rules-import" accept=".json" hidden></label></div></div></details>';
  }
  function allCount() { var n = 0; state.files.forEach(function (f) { if (f.status === 'ok') n += f.txns.length; }); return n; }
  function render() {
    if (!state.files.length) { root.innerHTML = dropHtml(false); return; }
    var tx = allTxns(), sum = TS.summarize(tx), pro = isPro();
    var warnings = [];
    state.files.forEach(function (f) {
      if (f.status !== 'ok') return;
      f.warnings.forEach(function (w) { warnings.push(esc(f.name) + ': ' + esc(w)); });
      if (f.unsure && f.txns.length) warnings.push(esc(f.name) + ': dates such as 03/04 could be read two ways. They were read ' + (f.usedOrder === 'DMY' ? 'day first' : 'month first') + '. Change this under “Adjust” if that is wrong.');
    });
    var h = '', ov = '', txp = '', exp = '', bar = '';
    var side = (hasDemo() ? '<p class="demo-note">This is an example statement so you can see the result. Drop your own to replace it.</p>' : '') + dropHtml(true) + '<p class="side-label">Statements</p><ul class="filelist">' + state.files.map(fileHtml).join('') + '</ul>' + (state.files.length > 1 ? '<button class="linkbtn" type="button" data-clear style="font-size:.84rem;align-self:flex-start">Remove all statements</button>' : '');
    if (warnings.length) h += '<div class="notice" role="status"><ul><li>' + warnings.join('</li><li>') + '</li></ul></div>';
    if (tx.length && state.transfers && state.transfers.pairs) {
      var real = tx.filter(function (t) { return !t.transfer; }); sum = TS.summarize(real); sum.count = tx.length; var allS = TS.summarize(tx); sum.from = allS.from; sum.to = allS.to; sum.excl = true;
    }
    if (tx.length) {
      var needAll = tx.filter(function (t) { return t.check === 'review'; }).length, proofs = state.files.filter(function (f) { return f.status === 'ok' && f.proof; });
      var allProved = proofs.length > 0 && proofs.every(function (f) { return f.proof.ok; }) && !needAll;
      ov += '<div class="stats"><div class="stat"><div class="k">Transactions</div><div class="v">' + sum.count + '</div></div><div class="stat"><div class="k">Period</div><div class="v small">' + sum.from + '<br>' + sum.to + '</div></div><div class="stat"><div class="k">Money in' + (sum.excl ? ' (excl. transfers)' : '') + '</div><div class="v">' + money(sum.moneyIn) + '</div></div><div class="stat"><div class="k">Money out' + (sum.excl ? ' (excl. transfers)' : '') + '</div><div class="v out">' + money(sum.moneyOut) + '</div></div>' + (allProved ? '<div class="stat stampcell"><div class="stamp" title="Opening balance plus these transactions equals the closing balance">Reconciled<small>totals proven</small></div></div>' : needAll ? '<div class="stat stampcell"><div class="stamp warn">' + needAll + ' to check<small>see Transactions</small></div></div>' : '') + '</div>';
      ov += insightsHtml(tx);
    }
    if (state.transfers && state.transfers.pairs) ov += '<div class="notice ok" role="status"><strong>' + state.transfers.pairs + ' transfer' + (state.transfers.pairs === 1 ? '' : 's') + ' between your accounts linked</strong> (' + money(state.transfers.total) + ' in total). They are categorised as transfers, so they are not counted as income or spending.</div>';
    if (multi()) {
      var accts = TS.accountSummary(tx), T = { inn: 0, out: 0, tIn: 0, tOut: 0, closing: 0, has: true };
      ov += '<details class="adjust" open data-combined><summary>All accounts together</summary><div class="scroll"><table class="cmp acct"><thead><tr><th>Account</th><th class="num">Rows</th><th class="num">Money in</th><th class="num">Money out</th><th class="num">Net</th><th class="num">Transfers in</th><th class="num">Transfers out</th><th class="num">Closing balance</th></tr></thead><tbody>' +
        accts.map(function (a) { T.inn += a.inn; T.out += a.out; T.tIn += a.tIn; T.tOut += a.tOut; if (a.closing == null) T.has = false; else T.closing += a.closing; return '<tr><td>' + esc(a.account) + '</td><td class="num">' + a.n + '</td><td class="num">' + money(a.inn) + '</td><td class="num">' + money(a.out) + '</td><td class="num">' + money(a.net) + '</td><td class="num">' + money(a.tIn) + '</td><td class="num">' + money(a.tOut) + '</td><td class="num">' + (a.closing == null ? '—' : money(a.closing)) + '</td></tr>'; }).join('') +
        '<tr class="total"><td>All accounts</td><td class="num">' + tx.length + '</td><td class="num">' + money(T.inn) + '</td><td class="num">' + money(T.out) + '</td><td class="num">' + money(T.inn - T.out) + '</td><td class="num">' + money(T.tIn) + '</td><td class="num">' + money(T.tOut) + '</td><td class="num">' + (T.has ? money(T.closing) : '—') + '</td></tr></tbody></table></div><p class="hint" style="margin:0 0 12px">Money in and money out leave out transfers between your own accounts. ' + (Math.abs(T.tIn - T.tOut) > 0.005 ? 'Transfers in and out differ because some links were made by hand between unequal amounts (for example a fee was taken).' : 'Transfers in and out are equal, as they should be.') + ' Use the ⇄ button on a row to link or unlink a transfer yourself.</p></details>';
    }
    if (state.linkFrom) txp += '<div class="notice" role="status">Now click ⇄ on the matching transaction in another account. <button class="linkbtn" type="button" data-linkcancel>Cancel</button></div>';
    var cfg = state.files.map(adjustHtml).join('') + rulesHtml();
    if (tx.length) {
      var hasBal = tx.some(function (t) { return t.balance != null; }), manyAcc = multi();
      var q = (state.q || '').toLowerCase().trim(), flt = state.filt || 'all', needN = tx.filter(function (t) { return t.check === 'review'; }).length;
      var view = tx.filter(function (t) {
        if (flt === 'in' && t.amount < 0) return false;
        if (flt === 'out' && t.amount >= 0) return false;
        if (flt === 'check' && t.check !== 'review') return false;
        if (!q) return true;
        return (shown(t) + ' ' + t.description + ' ' + (t.memo || '') + ' ' + catOf(t) + ' ' + t.date + ' ' + t.amount.toFixed(2) + ' ' + (t.account || '')).toLowerCase().indexOf(q) >= 0;
      });
      var limit = state.showAll ? view.length : Math.min(view.length, 200);
      txp += '<div class="viewopts"><label class="c"><input type="checkbox" data-view="tidy"' + (state.view.tidy ? ' checked' : '') + '> Tidy descriptions</label><label class="c"><input type="checkbox" data-view="sort"' + (state.view.sort ? ' checked' : '') + '> Sort by date</label>' + (multi() ? '<label class="c"><input type="checkbox" data-view="link"' + (state.view.link ? ' checked' : '') + '> Link transfers between my accounts</label>' : '') + (state.files.length > 1 ? '<label class="c"><input type="checkbox" data-view="dedupe"' + (state.view.dedupe ? ' checked' : '') + '> Remove duplicates across files' + (state.removed ? ' <span class="badge">' + state.removed + ' removed</span>' : '') + '</label>' : '') + '</div>';
      var seg = function (id, label, n) { return '<button type="button" data-filt="' + id + '" aria-pressed="' + (flt === id) + '">' + label + (n != null ? ' <small>' + n + '</small>' : '') + '</button>'; };
      txp += '<div class="tbar"><input id="ts-q" class="field" type="search" placeholder="Search payee, category, date or amount" value="' + esc(state.q || '') + '" aria-label="Search transactions"><div class="seg" role="group" aria-label="Filter">' + seg('all', 'All', tx.length) + seg('in', 'Money in') + seg('out', 'Money out') + (needN ? seg('check', 'To check', needN) : '') + '</div><span class="count">' + (view.length === tx.length ? tx.length + ' rows' : view.length + ' of ' + tx.length + ' rows') + '</span><button class="btn small ghost" type="button" data-copy title="Copy these rows to paste into a spreadsheet">Copy</button></div>';
      txp += '<div class="tablewrap"><table class="tx"><thead><tr><th class="st"></th><th>Date</th><th>Description</th><th class="num">Amount</th>' + (hasBal ? '<th class="num">Balance</th>' : '') + '<th class="bal">Category</th><th></th></tr></thead><tbody>';
      var vsum = 0;
      view.forEach(function (t) { vsum += t.amount; });
      if (!view.length) txp += '<tr><td colspan="7" class="empty">No transactions match. <button class="linkbtn" type="button" data-clearfilter>Clear the search</button></td></tr>';
      for (var i = 0; i < limit; i++) {
        var t = view[i], key = t._f + ':' + t._i;
        txp += '<tr' + (t.check === 'review' ? ' class="rev"' : '') + '><td class="st">' + (t.check === 'ok' ? '<span class="ok" style="--i:' + Math.min(i, 16) + '" title="Agrees with the running balance">✓</span>' : t.check === 'fixed' ? '<span class="ok" title="A misread digit was corrected using the running balance">✓</span>' : t.check === 'review' ? '<span class="chk" title="Could not be confirmed. Compare this row with your statement.">check</span>' : t.check === 'edited' ? '<span class="muted" title="Edited by you">edited</span>' : '') + '</td>' +
          '<td class="date">' + t.date + '</td><td class="desc">' + esc(shown(t)) + (t.memo ? ' <span class="muted">· ' + esc(t.memo) + '</span>' : '') + (manyAcc ? '<span class="acc">' + esc(t.account || '') + (t.transfer ? ' ⇄ ' + esc(t.transfer) : '') + '</span>' : '') + '</td>' +
          '<td class="num ' + (t.amount < 0 ? 'neg' : 'pos') + '">' + money(t.amount) + '</td>' + (hasBal ? '<td class="num">' + (t.balance == null ? '' : money(t.balance)) + '</td>' : '') +
          '<td class="bal muted cat">' + esc(catOf(t)) + '</td>' +
          '<td class="act">' + (manyAcc ? '<button class="mini' + (t.transfer ? ' on' : '') + (state.linkFrom === t._u ? ' pick' : '') + '" type="button" title="' + (t.transfer ? 'Unlink this transfer' : state.linkFrom ? 'Link to the chosen transaction' : 'Link this to a transaction in another account') + '" aria-label="Link or unlink transfer" data-link="' + t._u + '">⇄</button> ' : '') +
          '<button class="mini" type="button" title="Make a payee rule from this row" aria-label="Make a rule" data-rowrule="' + key + '">＋</button> <button class="mini" type="button" title="Edit this amount" aria-label="Edit amount" data-rowedit="' + key + '">✎</button> <button class="mini" type="button" title="Flip the sign of this row" aria-label="Flip sign" data-rowflip="' + key + '">±</button> <button class="mini" type="button" title="Remove this row" aria-label="Remove row" data-rowdel="' + key + '">×</button></td></tr>';
      }
      txp += '</tbody>' + (view.length ? '<tfoot><tr class="total"><td></td><td></td><td>' + (view.length === tx.length ? 'Net of all ' + tx.length + ' rows' : 'Net of ' + view.length + ' matching rows') + '</td><td class="num ' + (vsum < 0 ? 'neg' : 'pos') + '">' + money(vsum) + '</td>' + (hasBal ? '<td></td>' : '') + '<td class="bal"></td><td></td></tr></tfoot>' : '') + '</table>' + (limit < view.length ? '<div class="more"><button class="linkbtn" type="button" data-showall>Show all ' + view.length + ' rows</button></div>' : '') + '</div>';
      var locked = !pro && tx.length > FREE_ROWS;
      var fmtNow = FORMATS.filter(function (f) { return f.id === state.format; })[0];
      exp += '<h4 style="margin:0 0 12px">Choose a format</h4><div class="formats" role="group" aria-label="Output format">' + FORMATS.map(function (f) { return '<button type="button" data-format="' + f.id + '" aria-pressed="' + (state.format === f.id) + '">' + f.label + (f.sub ? ' <small>' + f.sub + '</small>' : '') + '</button>'; }).join('') + '</div>' + optsHtml();
      bar = '<div class="go"><span class="fmt">Format: ' + esc(fmtNow.label + (fmtNow.sub ? ' ' + fmtNow.sub : '')) + ' · <button class="linkbtn" type="button" data-tab="export">change</button></span>' + (locked
          ? '<button class="btn ghost" type="button" data-download>Download first ' + FREE_ROWS + ' free</button><button class="btn" type="button" data-unlock>Unlock all ' + tx.length + ' transactions — ' + PRICE + ' once</button><p class="hint">Every row is shown on screen so you can check the result before paying. Pro removes the ' + FREE_ROWS + '-row limit and adds a Summary sheet to Excel downloads.</p>'
          : '<button class="btn" type="button" data-download>Download ' + tx.length + ' transaction' + (tx.length === 1 ? '' : 's') + '</button>' + (pro ? '<span class="probadge">Pro · unlimited</span>' : '')) + '</div>';
    }
    txp += (tx.length && cfg ? '<p class="side-label" style="margin:18px 0 10px">Reading options and rules</p>' : '') + cfg;
    var allTabs = /[?&]alltabs/.test(location.search);
    var tabs = [['overview', 'Overview', ''], ['tx', 'Transactions', tx.length ? String(tx.length) : ''], ['export', 'Export', '']];
    var main = tx.length
      ? '<div class="tabs" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (state.tab === t[0]) + '">' + t[1] + (t[2] ? '<small>' + t[2] + '</small>' : '') + '</button>'; }).join('') + '<button type="button" class="wide-toggle" data-wide title="' + (state.wide ? 'Show the statements panel' : 'Hide the statements panel to give the table more room') + '">' + (state.wide ? '◧ Show panel' : '⤢ Full width') + '</button></div><div class="wb-body">' + progressHtml() + h +
        '<div data-panel="overview"' + (state.tab === 'overview' || allTabs ? '' : ' hidden') + '>' + ov + '</div><div data-panel="tx"' + (state.tab === 'tx' || allTabs ? '' : ' hidden') + '>' + txp + '</div><div data-panel="export"' + (state.tab === 'export' || allTabs ? '' : ' hidden') + '>' + exp + '</div></div>' + bar
      : '<div class="wb-body">' + progressHtml() + h + txp + '</div>';
    var hadFocus = document.activeElement && document.activeElement.id === 'ts-q';
    root.innerHTML = '<div class="wb' + (state.fresh ? ' fresh' : '') + (state.wide ? ' wide' : '') + '"><aside class="wb-side">' + side + '</aside><div class="wb-main">' + main + '</div></div>';
    if (hadFocus) { var qEl = $('#ts-q', root); if (qEl) { qEl.focus(); try { qEl.setSelectionRange(qEl.value.length, qEl.value.length); } catch (e) {} } }
  }

  /* ---------- export ---------- */
  function download() {
    var tx = allTxns(), pro = isPro();
    if (!tx.length) return;
    var many = multi();
    var rows = (pro ? tx : tx.slice(0, FREE_ROWS)).map(function (t) { return { date: t.date, description: shown(t), memo: t.memo, amount: t.amount, balance: t.balance, ref: t.ref, category: catOf(t), account: many ? t.account : '', transfer: t.transfer || null }; });
    var fmt = FORMATS.filter(function (f) { return f.id === state.format; })[0], o = state.opts, data;
    if (fmt.id === 'xlsx') data = TS.toXLSX(rows, window.fflate, { summary: pro });
    else if (fmt.id === 'csv') data = '\uFEFF' + TS.toCSV(rows, 'generic', { dateFormat: o.csvDate });
    else if (fmt.id === 'xero') data = TS.toCSV(rows, 'xero');
    else if (fmt.id === 'qbocsv') data = TS.toCSV(rows, 'quickbooks', { dateFormat: o.dateFormat });
    else if (fmt.id === 'ynab') data = TS.toCSV(rows, 'ynab', { dateFormat: o.dateFormat });
    else if (fmt.id === 'custom') data = TS.toCustomCSV(rows, tpl);
    else if (fmt.id === 'qif') data = TS.toQIF(rows, { acctType: o.acctType, dateFormat: o.dateFormat });
    else data = TS.toOFX(rows, { kind: fmt.id, acctType: o.acctType, currency: o.currency, acctId: o.acctId, intuBid: o.intuBid });
    var first = state.files.filter(function (f) { return f.status === 'ok' && f.txns.length; })[0];
    var base = (first ? first.name.replace(/\.[^.]+$/, '') : 'statement').replace(/[^\w.-]+/g, '-').slice(0, 60);
    var blob = new Blob([data], { type: fmt.mime }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = base + '-tidy' + (fmt.id === 'xero' ? '-xero' : fmt.id === 'qbocsv' ? '-quickbooks' : fmt.id === 'ynab' ? '-ynab' : fmt.id === 'custom' ? '-custom' : '') + '.' + (fmt.id === 'custom' && tpl.delimiter === '\t' ? 'tsv' : fmt.ext);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    ping('ev', 'export_' + fmt.id + (pro ? '_pro' : tx.length > FREE_ROWS ? '_capped' : '_free'));
    toast('Saved ' + a.download + (pro || tx.length <= FREE_ROWS ? '' : ' with the first ' + FREE_ROWS + ' rows') + '.');
  }
  function saveOpts() { store('ts_opts', JSON.stringify({ tidy: state.view.tidy, sort: state.view.sort, dedupe: state.view.dedupe, link: state.view.link, acctType: state.opts.acctType, currency: state.opts.currency, intuBid: state.opts.intuBid, dateFormat: state.opts.dateFormat, csvDate: state.opts.csvDate })); }
  function fileById(id) { return state.files.filter(function (f) { return f.id === +id; })[0]; }

  /* ---------- events ---------- */
  root.addEventListener('click', function (e) {
    var t = e.target, el;
    if ((el = t.closest('[data-sample]'))) {
      e.stopPropagation();
      fetch(BASE + 'assets/sample-statement.pdf').then(function (r) { return r.blob(); }).then(function (b) { addFile(new File([b], 'sample-statement.pdf', { type: 'application/pdf' })); ping('ev', 'sample'); });
      return;
    }
    if ((el = t.closest('[data-remove]'))) { state.files = state.files.filter(function (f) { return f.id !== +el.getAttribute('data-remove'); }); render(); return; }
    if ((el = t.closest('[data-format]'))) { state.format = el.getAttribute('data-format'); state.tab = 'export'; render(); return; }
    if (t.closest('[data-download]')) { download(); return; }
    if (t.closest('[data-showall]')) { state.showAll = true; render(); return; }
    if (t.closest('[data-wide]')) { state.wide = !state.wide; render(); return; }
    if ((el = t.closest('[data-filt]'))) { state.filt = el.getAttribute('data-filt'); state.showAll = false; render(); return; }
    if (t.closest('[data-clearfilter]')) { state.q = ''; state.filt = 'all'; render(); return; }
    if (t.closest('[data-clear]')) { if (window.confirm('Remove all statements from this page?')) { state.files = []; state.manual = []; state.blocked = {}; state.dirty = false; render(); } return; }
    if (t.closest('[data-copy]')) {
      var all = allTxns(), cq = (state.q || '').toLowerCase().trim(), rowsC = all.filter(function (x) { return (!cq || (shown(x) + ' ' + x.description + ' ' + catOf(x) + ' ' + x.date + ' ' + x.amount.toFixed(2)).toLowerCase().indexOf(cq) >= 0) && (state.filt === 'in' ? x.amount >= 0 : state.filt === 'out' ? x.amount < 0 : state.filt === 'check' ? x.check === 'review' : true); });
      var capped = !isPro() && rowsC.length > FREE_ROWS; if (capped) rowsC = rowsC.slice(0, FREE_ROWS);
      var tsv = 'Date\tDescription\tAmount\tBalance\tCategory' + (multi() ? '\tAccount' : '') + '\n' + rowsC.map(function (x) { return [x.date, shown(x).replace(/\t/g, ' '), x.amount.toFixed(2), x.balance == null ? '' : x.balance.toFixed(2), catOf(x)].concat(multi() ? [x.account || ''] : []).join('\t'); }).join('\n');
      var okc = function () { toast(capped ? 'Copied the first ' + FREE_ROWS + ' rows. Pro copies them all.' : 'Copied ' + rowsC.length + ' rows. Paste into any spreadsheet.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tsv).then(okc, function () { toast('Copying is blocked in this browser.'); }); else toast('Copying is not available in this browser.');
      ping('ev', 'copy_table'); return;
    }
    if ((el = t.closest('[data-tab]'))) { state.tab = el.getAttribute('data-tab'); render(); return; }
    if ((el = t.closest('[data-reset]'))) { var fr = fileById(el.getAttribute('data-reset')); fr.mapping = null; fr.dateOrder = 'auto'; fr.flip = false; fr.open = true; compute(fr); render(); return; }
    if ((el = t.closest('[data-report]'))) {
      var fp = fileById(el.getAttribute('data-report')), rpt = 'TidyStatement layout report\nfile type: .' + (fp.name.split('.').pop() || '') + ' read as ' + (fp.source || 'table') + '\n' + TS.structureReport(fp.rows, { headerIndex: fp.analysis.headerIndex, cols: fp.analysis.cols, stats: fp.analysis.stats, mapping: fp.mapping || fp.analysis.mapping });
      var done = function () { window.prompt('Copied. Paste this report to us. It contains no names, numbers or account details:', rpt); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(rpt).then(done, done); else done();
      ping('ev', 'layout_report'); return;
    }
    if (t.closest('[data-linkcancel]')) { state.linkFrom = null; render(); return; }
    if ((el = t.closest('[data-link]'))) {
      var uid = el.getAttribute('data-link'), find = function (u) { var hit = null; state.files.forEach(function (ff) { ff.txns.forEach(function (x) { if (x._u === u) hit = x; }); }); return hit; };
      var row1 = find(uid), pk = function (a, b) { return a < b ? a + '|' + b : b + '|' + a; };
      if (!row1) return;
      if (row1.transfer) {
        var other = row1.transferWith;
        state.manual = state.manual.filter(function (m) { return m.indexOf(uid) < 0; });
        if (other) state.blocked[pk(uid, other)] = 1;
        state.linkFrom = null; ping('ev', 'transfer_unlink'); render(); return;
      }
      if (!state.linkFrom) { state.linkFrom = uid; render(); return; }
      if (state.linkFrom === uid) { state.linkFrom = null; render(); return; }
      var row0 = find(state.linkFrom);
      if (!row0 || row0.account === row1.account) { window.alert('Choose a transaction from a different account.'); return; }
      if (row0.transfer) { window.alert('The first transaction is already linked. Unlink it first.'); state.linkFrom = null; render(); return; }
      state.dirty = true; toast('Linked as a transfer between your accounts.'); state.manual.push([state.linkFrom, uid]); delete state.blocked[pk(state.linkFrom, uid)]; state.linkFrom = null; ping('ev', 'transfer_link'); render(); return;
    }
    if ((el = t.closest('[data-acct]'))) { var fa = fileById(el.getAttribute('data-acct')), nm = window.prompt('Name for this account (for example “Business checking”):', fa.account || ''); if (nm != null && nm.trim()) { fa.account = nm.trim().slice(0, 40); fa.txns.forEach(function (x) { x.account = fa.account; }); render(); } return; }
    if ((el = t.closest('[data-tplrm]'))) { tpl.cols.splice(+el.getAttribute('data-tplrm'), 1); if (!tpl.cols.length) tpl.cols = ['date']; saveTpl(); render(); return; }
    if (t.closest('[data-ruleadd]')) {
      var rm = $('#ts-rule-match', root).value.trim(), rn = $('#ts-rule-name', root).value.trim(), rc = $('#ts-rule-cat', root).value.trim();
      if (rm && (rn || rc)) { rules.push({ match: rm, name: rn, category: rc }); saveRules(); state.rulesOpen = true; ping('ev', 'rule_add'); render(); toast('Rule saved. It applies to every statement on this device.'); }
      return;
    }
    if ((el = t.closest('[data-ruledel]'))) { rules.splice(+el.getAttribute('data-ruledel'), 1); saveRules(); state.rulesOpen = true; render(); return; }
    if (t.closest('[data-rulesexport]')) { var rb = new Blob([JSON.stringify(rules, null, 1)], { type: 'application/json' }), ra = document.createElement('a'); ra.href = URL.createObjectURL(rb); ra.download = 'tidystatement-rules.json'; document.body.appendChild(ra); ra.click(); ra.remove(); return; }
    if ((el = t.closest('[data-rowrule]'))) {
      var pr = el.getAttribute('data-rowrule').split(':'), rrow = fileById(pr[0]).txns[+pr[1]];
      var guess = TS.tidyDescription(rrow.description).toLowerCase().split(/\s+/).slice(0, 2).join(' ');
      var m1 = window.prompt('Make a rule. Apply it when the description contains:', guess); if (!m1 || !m1.trim()) return;
      var n1 = window.prompt('Rename matching transactions to (leave empty to keep the name):', '') || '';
      var c1 = window.prompt('Category for matching transactions (leave empty for automatic):', '') || '';
      if (n1.trim() || c1.trim()) { rules.push({ match: m1.trim(), name: n1.trim(), category: c1.trim() }); saveRules(); state.rulesOpen = true; ping('ev', 'rule_add'); render(); }
      return;
    }
    if ((el = t.closest('[data-rowedit]'))) {
      var pe = el.getAttribute('data-rowedit').split(':'), fe = fileById(pe[0]), row = fe.txns[+pe[1]];
      var entered = window.prompt('Amount for ' + row.date + ' ' + row.description + ' (use a minus sign for money out):', row.amount.toFixed(2));
      if (entered != null) { var val = TS.parseAmount(entered); if (val != null) { row.amount = Math.round(val * 100) / 100; row.check = 'edited'; state.dirty = true; render(); } }
      return;
    }
    if ((el = t.closest('[data-rowflip]'))) { var p = el.getAttribute('data-rowflip').split(':'), f = fileById(p[0]); f.txns[+p[1]].amount = -f.txns[+p[1]].amount; f.txns[+p[1]].check = 'edited'; render(); return; }
    if ((el = t.closest('[data-rowdel]'))) { p = el.getAttribute('data-rowdel').split(':'); f = fileById(p[0]); f.txns.splice(+p[1], 1); f.txns.forEach(function (x, i) { x._i = i; }); render(); return; }
    if (t.closest('#ts-drop') && !t.closest('[data-unlock]')) { var inp = $('#ts-input', root); if (inp) inp.click(); }
  });
  root.addEventListener('input', function (e) { if (e.target.id === 'ts-q') { state.q = e.target.value; state.showAll = false; render(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && state.linkFrom) { state.linkFrom = null; render(); } });
  window.addEventListener('beforeunload', function (e) { if (state.dirty && !state.leaving) { e.preventDefault(); e.returnValue = ''; } });
  root.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.id === 'ts-drop') { e.preventDefault(); $('#ts-input', root).click(); } });
  root.addEventListener('change', function (e) {
    var t = e.target, f;
    if (t.id === 'ts-input') { Array.prototype.forEach.call(t.files, addFile); t.value = ''; return; }
    if (t.hasAttribute('data-map')) {
      var p = t.getAttribute('data-map').split(':'); f = fileById(p[0]);
      var m = Object.assign({}, f.mapping || f.analysis.mapping); m[p[1]] = +t.value;
      if (p[1] === 'amount' && +t.value >= 0) { m.debit = -1; m.credit = -1; }
      if ((p[1] === 'debit' || p[1] === 'credit') && +t.value >= 0) m.amount = -1;
      f.mapping = m; f.open = true; compute(f); render(); return;
    }
    if (t.hasAttribute('data-order')) { f = fileById(t.getAttribute('data-order')); f.dateOrder = t.value; f.open = true; compute(f); render(); return; }
    if (t.hasAttribute('data-flip')) { f = fileById(t.getAttribute('data-flip')); f.flip = t.checked; f.open = true; compute(f); render(); return; }
    if (t.hasAttribute('data-tpladd')) { if (t.value) { tpl.cols.push(t.value); saveTpl(); render(); } return; }
    if (t.hasAttribute('data-tpl')) { var tk = t.getAttribute('data-tpl'); tpl[tk] = tk === 'header' ? t.value === 'true' : t.value; saveTpl(); return; }
    if (t.id === 'ts-rules-import') { var rf = t.files[0]; if (rf) readAs(rf, 'text').then(function (txt) { try { var arr = JSON.parse(txt); if (Array.isArray(arr)) { arr.forEach(function (r) { if (r && r.match) rules.push({ match: String(r.match).slice(0, 80), name: String(r.name || '').slice(0, 80), category: String(r.category || '').slice(0, 60) }); }); saveRules(); state.rulesOpen = true; render(); } } catch (e) { window.alert('That file is not a rules file.'); } }); return; }
    if (t.hasAttribute('data-view')) { state.view[t.getAttribute('data-view')] = t.checked; saveOpts(); render(); return; }
    if (t.hasAttribute('data-opt')) {
      var k = t.getAttribute('data-opt'), v = t.value;
      if (k === 'intuBid' && v === 'custom') { v = (window.prompt('Enter the bank ID (INTU.BID) to write into the file:', '') || '3000').replace(/\D/g, '') || '3000'; }
      if (k === 'currency') v = v.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3) || 'USD';
      state.opts[k] = v; saveOpts(); if (t.tagName === 'SELECT') render();
    }
  });
  root.addEventListener('toggle', function (e) { var d = e.target; if (d.hasAttribute && d.hasAttribute('data-rules')) { state.rulesOpen = d.open; return; } if (d.hasAttribute && d.hasAttribute('data-adj')) { var f = fileById(d.getAttribute('data-adj')); if (f) f.open = d.open; } }, true);
  ['dragenter', 'dragover'].forEach(function (ev) { root.addEventListener(ev, function (e) { e.preventDefault(); var d = $('#ts-drop', root); if (d) d.classList.add('over'); root.classList.add('dragging'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { root.addEventListener(ev, function (e) { e.preventDefault(); var d = $('#ts-drop', root); if (d) d.classList.remove('over'); if (ev === 'drop' || !root.contains(e.relatedTarget)) root.classList.remove('dragging'); }); });
  root.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files) Array.prototype.forEach.call(e.dataTransfer.files, addFile); });
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) { e.preventDefault(); });

  render();
  if (root.getAttribute('data-demo') === '1' && !/[?&]nodemo/.test(location.search)) {
    var startDemo = function () { if (state.files.length) return; fetch(BASE + 'assets/sample-statement.pdf').then(function (r) { return r.blob(); }).then(function (b) { if (!state.files.length) addFile(new File([b], 'sample-statement.pdf', { type: 'application/pdf' }), true); }).catch(function () {}); };
    if ('requestIdleCallback' in window) requestIdleCallback(startDemo, { timeout: 1500 }); else setTimeout(startDemo, 400);
  }
})();

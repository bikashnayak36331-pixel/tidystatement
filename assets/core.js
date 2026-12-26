/* TidyStatement conversion engine. Runs in the browser and in Node (for tests).
   Nothing in this file talks to the network. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
    january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
    'mär': 3, mai: 5, okt: 10, dez: 12, 'fév': 2, fev: 2, avr: 4, juin: 6, juil: 7, 'aoû': 8, 'déc': 12, ene: 1, abr: 4, ago: 8, dic: 12, mrt: 3, mei: 5 };
  var MON_RE = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';

  function pad(n, w) { n = String(n); while (n.length < (w || 2)) n = '0' + n; return n; }
  function round2(n) { return Math.round((n + (n >= 0 ? 1e-9 : -1e-9)) * 100) / 100; }
  function iso(d) { return pad(d.y, 4) + '-' + pad(d.m) + '-' + pad(d.d); }
  function validYMD(y, m, d) {
    if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 1950 && y <= 2100)) return false;
    var dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }
  function fullYear(y) { y = +y; if (y < 100) return y + (y < 70 ? 2000 : 1900); return y; }

  /* ---------- amounts ---------- */
  // Returns {v, neg, cr, dr} or null. v is always >= 0; neg marks an explicit negative.
  function parseAmountEx(s, decimalHint) {
    if (s == null) return null;
    s = String(s).trim();
    if (!s) return null;
    var cr = /(^|[^a-z])cr\.?$/i.test(s) || /^cr\b/i.test(s);
    var dr = /(^|[^a-z])dr\.?$/i.test(s) || /^dr\b/i.test(s);
    var neg = false;
    if (/^\(.*\)$/.test(s) || /^-/.test(s) || /-$/.test(s) || /^[^\d]*[−–]/.test(s)) neg = true;
    if (/^\+/.test(s)) neg = false;
    var t = s.replace(/[−–]/g, '-').replace(/[^\d.,'\s-]/g, '').replace(/[\s'-]/g, '');
    if (!/\d/.test(t)) return null;
    if (/[.,]$/.test(t)) t = t.slice(0, -1);
    var lastDot = t.lastIndexOf('.'), lastCom = t.lastIndexOf(',');
    var dec = null;
    if (lastDot >= 0 && lastCom >= 0) dec = lastDot > lastCom ? '.' : ',';
    else if (lastCom >= 0) {
      if (/^\d{1,3}(,\d{3})+$/.test(t) || /^\d{1,2}(,\d{2})+,\d{3}$/.test(t)) dec = null;
      else if (/,\d{1,2}$/.test(t) || decimalHint === ',') dec = ',';
      else dec = null;
    } else if (lastDot >= 0) {
      if (/^\d{1,3}(\.\d{3})+$/.test(t) && decimalHint === ',') dec = null;
      else if ((t.match(/\./g) || []).length > 1) dec = null;
      else dec = '.';
    }
    var intPart = t, frac = '';
    if (dec) {
      var i = t.lastIndexOf(dec);
      intPart = t.slice(0, i); frac = t.slice(i + 1);
    }
    intPart = intPart.replace(/[.,]/g, '');
    if (!/^\d*$/.test(intPart) || !/^\d*$/.test(frac)) return null;
    var v = parseFloat((intPart || '0') + (frac ? '.' + frac : ''));
    if (!isFinite(v)) return null;
    return { v: v, neg: neg, cr: cr, dr: dr };
  }
  function parseAmount(s, decimalHint) {
    var a = parseAmountEx(s, decimalHint);
    if (!a) return null;
    return a.neg ? -a.v : a.v;
  }
  function looksNumeric(s) {
    s = String(s == null ? '' : s).trim();
    if (!s || !/\d/.test(s)) return false;
    return /^[\s($£€₹¥+\-−–a-z.]{0,6}[\d.,' ]+\)?-?\s?(cr|dr)?\.?$/i.test(s) && !/[a-z]{4,}/i.test(s);
  }

  /* ---------- dates ---------- */
  // order: 'MDY' | 'DMY'. Returns {y,m,d,noYear} or null.
  function parseDate(s, order, defYear, allowSerial) {
    if (s == null) return null;
    if (typeof s === 'number') return allowSerial === false ? null : excelSerial(s);
    s = String(s).trim().replace(/^["']|["']$/g, '');
    if (!s) return null;
    var m, y, mo, d;
    if ((m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?:\D|$)/.exec(s))) { y = +m[1]; mo = +m[2]; d = +m[3]; return validYMD(y, mo, d) ? { y: y, m: mo, d: d } : null; }
    if ((m = /^(\d{4})(\d{2})(\d{2})(?:\D|$)/.exec(s))) { y = +m[1]; mo = +m[2]; d = +m[3]; if (validYMD(y, mo, d)) return { y: y, m: mo, d: d }; }
    if ((m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4}|\d{2})(?:\D|$)/.exec(s))) {
      var a = +m[1], b = +m[2]; y = fullYear(m[3]);
      if (order === 'DMY') { d = a; mo = b; } else { mo = a; d = b; }
      if (!validYMD(y, mo, d)) { var t = mo; mo = d; d = t; }
      return validYMD(y, mo, d) ? { y: y, m: mo, d: d } : null;
    }
    var re1 = new RegExp('^(\\d{1,2})(?:st|nd|rd|th)?[\\s\\-\\/.]*(' + MON_RE + ')[a-z]*\\.?(?:[\\s\\-\\/.,]+(\\d{4}|\\d{2})(?!\\d|:))?', 'i');
    if ((m = re1.exec(s))) {
      d = +m[1]; mo = MONTHS[m[2].toLowerCase().slice(0, 3)];
      y = m[3] ? fullYear(m[3]) : (defYear || new Date().getFullYear());
      return validYMD(y, mo, d) ? { y: y, m: mo, d: d, noYear: !m[3] } : null;
    }
    var re2 = new RegExp('^(' + MON_RE + ')[a-z]*\\.?[\\s\\-\\/.]*(\\d{1,2})(?:st|nd|rd|th)?(?:[\\s\\-\\/.,]+(\\d{4}|\\d{2})(?!\\d|:))?', 'i');
    if ((m = re2.exec(s))) {
      mo = MONTHS[m[1].toLowerCase().slice(0, 3)]; d = +m[2];
      y = m[3] ? fullYear(m[3]) : (defYear || new Date().getFullYear());
      return validYMD(y, mo, d) ? { y: y, m: mo, d: d, noYear: !m[3] } : null;
    }
    if ((m = /^(\d{1,2})[\/](\d{1,2})(?:\D|$)/.exec(s))) {
      a = +m[1]; b = +m[2]; y = defYear || new Date().getFullYear();
      if (order === 'DMY') { d = a; mo = b; } else { mo = a; d = b; }
      if (!validYMD(y, mo, d)) { t = mo; mo = d; d = t; }
      return validYMD(y, mo, d) ? { y: y, m: mo, d: d, noYear: true } : null;
    }
    if (allowSerial !== false && /^\d{5}(\.\d+)?$/.test(s)) return excelSerial(parseFloat(s));
    return null;
  }
  function excelSerial(n) {
    if (!(n > 20000 && n < 80000)) return null;
    var dt = new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 86400000);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }
  // Looks at numeric dates and decides which part is the day.
  function detectDateOrder(samples) {
    var firstBig = 0, secondBig = 0, n = 0;
    for (var i = 0; i < samples.length; i++) {
      var m = /^\s*(\d{1,2})[-\/.](\d{1,2})(?:[-\/.]\d{2,4})?/.exec(String(samples[i]));
      if (!m) continue;
      n++;
      if (+m[1] > 12) firstBig++;
      if (+m[2] > 12) secondBig++;
    }
    if (firstBig > secondBig) return { order: 'DMY', sure: true };
    if (secondBig > firstBig) return { order: 'MDY', sure: true };
    var dotted = 0;
    for (i = 0; i < samples.length; i++) if (/^\s*\d{1,2}\.\d{1,2}\./.test(String(samples[i]))) dotted++;
    if (n && dotted >= n * 0.6) return { order: 'DMY', sure: true };
    return { order: 'MDY', sure: n === 0 };
  }

  /* ---------- CSV ---------- */
  function sniffDelimiter(text) {
    var lines = text.split(/\r\n|\n|\r/).filter(function (l) { return l.trim(); }).slice(0, 40);
    var cands = [',', ';', '\t', '|'], best = ',', bestScore = -1;
    cands.forEach(function (c) {
      var counts = lines.map(function (l) {
        var n = 0, q = false;
        for (var i = 0; i < l.length; i++) { var ch = l[i]; if (ch === '"') q = !q; else if (ch === c && !q) n++; }
        return n;
      });
      var freq = {};
      counts.forEach(function (n) { if (n > 0) freq[n] = (freq[n] || 0) + 1; });
      var top = 0, topN = 0;
      Object.keys(freq).forEach(function (k) { if (freq[k] > top || (freq[k] === top && +k > topN)) { top = freq[k]; topN = +k; } });
      var score = top * Math.min(topN, 12);
      if (score > bestScore) { bestScore = score; best = c; }
    });
    return best;
  }
  function parseCSV(text, delim) {
    text = String(text).replace(/^\uFEFF/, '');
    delim = delim || sniffDelimiter(text);
    var rows = [], row = [], cell = '', q = false, i = 0, n = text.length;
    while (i < n) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i += 2; continue; } q = false; i++; continue; }
        cell += ch; i++; continue;
      }
      if (ch === '"' && cell.trim() === '') { q = true; cell = ''; i++; continue; }
      if (ch === delim) { row.push(cell); cell = ''; i++; continue; }
      if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); cell = '';
        rows.push(row); row = []; i++; continue;
      }
      cell += ch; i++;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.map(function (r) { return r.map(function (c) { return String(c).trim(); }); })
      .filter(function (r) { return r.some(function (c) { return c !== ''; }); });
  }

  var HEAD = {
    date: ['date', 'posting date', 'posted date', 'post date', 'date posted', 'transaction date', 'trans date', 'trans. date', 'txn date', 'tran date', 'value date', 'booking date', 'effective date', 'entry date', 'process date', 'processed date', 'completed date', 'started date', 'created', 'date and time', 'datetime', 'timestamp', 'datum', 'buchungstag', 'buchungsdatum', 'valuta', 'wertstellung', 'fecha', 'fecha operacion', 'data', 'data lancamento', 'date operation', 'date de l operation', 'date comptable', 'transactiedatum', 'boekdatum', 'data operazione', 'bokforingsdag', 'bokforingsdatum', 'dato'],
    payee: ['payee', 'merchant', 'merchant name', 'name', 'counterparty', 'counter party', 'beneficiary', 'beneficiary name', 'tegenpartij', 'naam', 'empfanger', 'auftraggeber empfanger', 'beguenstigter zahlungspflichtiger', 'payer'],
    description: ['description', 'transaction description', 'original description', 'details', 'transaction details', 'narration', 'narrative', 'particulars', 'transaction remarks', 'remarks', 'transaction', 'text', 'memo', 'notes', 'note', 'verwendungszweck', 'buchungstext', 'concepto', 'descripcion', 'descricao', 'historico', 'libelle', 'omschrijving', 'mededelingen', 'descrizione', 'causale', 'label', 'message', 'reference', 'tekst', 'beskrivelse', 'transaction narrative', 'desc'],
    amount: ['amount', 'transaction amount', 'amt', 'value', 'betrag', 'umsatz', 'importe', 'montant', 'bedrag', 'valor', 'importo', 'net amount', 'billing amount', 'amount in account currency', 'belop', 'belopp', 'total'],
    debit: ['debit', 'debits', 'debit amount', 'withdrawal', 'withdrawals', 'withdrawal amt', 'withdrawal amount', 'paid out', 'money out', 'out', 'dr', 'outflow', 'payments', 'payment', 'spent', 'charge', 'charges', 'soll', 'cargo', 'cargos', 'debito', 'af', 'uscite', 'amount debit', 'debit amt', 'withdrawals dr', 'dr amount'],
    credit: ['credit', 'credits', 'credit amount', 'deposit', 'deposits', 'deposit amt', 'deposit amount', 'paid in', 'money in', 'in', 'cr', 'inflow', 'receipts', 'received', 'haben', 'abono', 'abonos', 'credito', 'bij', 'entrate', 'amount credit', 'credit amt', 'deposits cr', 'cr amount'],
    balance: ['balance', 'running balance', 'closing balance', 'available balance', 'account balance', 'ledger balance', 'saldo', 'solde', 'bal', 'running bal', 'balance amount'],
    type: ['type', 'transaction type', 'dr/cr', 'cr/dr', 'dr / cr', 'cr / dr', 'debit/credit', 'credit/debit', 'credit debit indicator', 'indicator', 'debit credit', 'd/c', 'c/d', 'af bij', 'sign'],
    ref: ['check number', 'cheque number', 'check no', 'cheque no', 'chq no', 'check #', 'check or slip #', 'chq/ref no', 'chq ref no', 'ref no', 'ref no./cheque no', 'ref no cheque no', 'reference number', 'reference no', 'transaction id', 'transaction reference', 'id', 'check', 'cheque', 'serial number', 'num', 'number', 'fitid']
  };
  function normHead(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9\/#. ]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.$/, '');
  }
  function headRole(h) {
    var n = normHead(h);
    if (!n) return null;
    var roles = Object.keys(HEAD);
    for (var i = 0; i < roles.length; i++) if (HEAD[roles[i]].indexOf(n) >= 0) return roles[i];
    if (/\bdate\b/.test(n)) return 'date';
    if (/\b(debit|withdraw|paid out|money out)/.test(n)) return 'debit';
    if (/\b(credit|deposit|paid in|money in)/.test(n) && !/card/.test(n)) return 'credit';
    if (/\bbalance\b/.test(n)) return 'balance';
    if (/\bamount\b/.test(n)) return 'amount';
    if (/\b(description|narration|particular|detail)/.test(n)) return 'description';
    return null;
  }
  var DATE_PRIORITY = ['date', 'posting date', 'posted date', 'post date', 'date posted', 'transaction date', 'trans date'];

  // Decide which column is what. Returns {headerIndex, cols:[{index,name,role}], mapping}
  function analyzeTable(rows) {
    var headerIndex = -1, best = 0, i, j;
    for (i = 0; i < Math.min(rows.length, 40); i++) {
      var roles = {}, hits = 0;
      for (j = 0; j < rows[i].length; j++) {
        var c = rows[i][j];
        if (!c || looksNumeric(c) || c.length > 40) continue;
        var r = headRole(c);
        if (r && !roles[r + j]) { roles[r + j] = 1; hits++; }
      }
      var hasDate = rows[i].some(function (c) { return headRole(c) === 'date' && !parseDate(c); });
      if (hits >= 2 && hasDate && hits > best) { best = hits; headerIndex = i; if (hits >= 3) break; }
    }
    var width = 0;
    rows.forEach(function (r) { if (r.length > width) width = r.length; });
    var body = rows.slice(headerIndex + 1);
    var sample = body.filter(function (r) { var n = 0; for (var q = 0; q < r.length; q++) if (r[q] !== '' && r[q] != null) n++; return n >= 3; }).slice(0, 300);
    if (sample.length < 3) sample = body.slice(0, 200);
    var stats = [];
    for (j = 0; j < width; j++) {
      var filled = 0, dates = 0, nums = 0, len = 0, neg = 0, serials = 0;
      sample.forEach(function (r) {
        var v = r[j];
        if (v == null || v === '') return;
        filled++;
        if (parseDate(v, 'MDY', 2000) && !/^\d{1,6}([.,]\d+)?$/.test(v) || (typeof v === 'number' && excelSerial(v))) dates++;
        else if (looksNumeric(v) && parseAmount(v) != null) { nums++; if (parseAmount(v) < 0) neg++; if (/^\d{5}(\.\d+)?$/.test(v) && excelSerial(parseFloat(v))) serials++; }
        len += String(v).length;
      });
      stats.push({ filled: filled, dates: dates, nums: nums, avgLen: filled ? len / filled : 0, neg: neg, serials: serials });
    }
    var cols = [], mapping = { date: -1, payee: -1, description: -1, amount: -1, debit: -1, credit: -1, balance: -1, type: -1, ref: -1 };
    for (j = 0; j < width; j++) cols.push({ index: j, name: headerIndex >= 0 ? (rows[headerIndex][j] || 'Column ' + (j + 1)) : 'Column ' + (j + 1), role: null });
    if (headerIndex >= 0) {
      var bestDate = 99, descCands = [];
      cols.forEach(function (col) {
        var r = headRole(col.name), n = normHead(col.name);
        if (!r) return;
        if (r === 'date') {
          var p = DATE_PRIORITY.indexOf(n); if (p < 0) p = 50;
          if (stats[col.index].filled && (stats[col.index].dates + stats[col.index].serials) / stats[col.index].filled < 0.5) return;
          if (p < bestDate) { bestDate = p; mapping.date = col.index; }
          return;
        }
        if ((r === 'amount' || r === 'debit' || r === 'credit' || r === 'balance') && stats[col.index].filled && stats[col.index].nums / stats[col.index].filled < 0.5) return;
        if (r === 'description') { descCands.push({ index: col.index, p: HEAD.description.indexOf(n) < 0 ? 99 : HEAD.description.indexOf(n) }); return; }
        if (mapping[r] < 0) mapping[r] = col.index;
      });
      descCands = descCands.filter(function (c) { return stats[c.index].filled; });
      var wordy = descCands.filter(function (c) { return stats[c.index].avgLen > 8; });
      (wordy.length ? wordy : descCands).sort(function (a, b) { return a.p - b.p; });
      var pick = (wordy.length ? wordy : descCands)[0];
      if (pick) mapping.description = pick.index;
      descCands.forEach(function (c) { if (pick && c.index !== pick.index && stats[c.index].avgLen <= 8 && mapping.type < 0) mapping.type = c.index; });
      // "reference" works as a description only when nothing better exists
      if (mapping.description < 0 && mapping.payee < 0) {
        cols.forEach(function (col) { if (mapping.description < 0 && /reference|details|type/.test(normHead(col.name)) && stats[col.index].avgLen > 6 && col.index !== mapping.type) mapping.description = col.index; });
      }
      if (mapping.amount >= 0 && mapping.debit >= 0 && mapping.credit >= 0) mapping.amount = -1;
    }
    // Fill gaps from content
    var used = function (idx) { return Object.keys(mapping).some(function (k) { return mapping[k] === idx; }); };
    if (mapping.date < 0) for (j = 0; j < width; j++) if (stats[j].filled && stats[j].dates / stats[j].filled >= 0.8) { mapping.date = j; break; }
    if (mapping.amount < 0 && mapping.debit < 0 && mapping.credit < 0) {
      var numCols = [];
      for (j = 0; j < width; j++) if (!used(j) && stats[j].filled && stats[j].nums / stats[j].filled >= 0.8 && stats[j].filled >= sample.length * 0.2) numCols.push(j);
      if (numCols.length === 1) mapping.amount = numCols[0];
      else if (numCols.length === 2) {
        var both = 0;
        sample.forEach(function (r) { if (r[numCols[0]] && r[numCols[1]] && parseAmount(r[numCols[0]]) && parseAmount(r[numCols[1]])) both++; });
        if (both < sample.length * 0.2) { mapping.debit = numCols[0]; mapping.credit = numCols[1]; }
        else { mapping.amount = numCols[0]; if (mapping.balance < 0) mapping.balance = numCols[1]; }
      } else if (numCols.length >= 3) {
        var k = numCols.length;
        mapping.debit = numCols[k - 3]; mapping.credit = numCols[k - 2]; if (mapping.balance < 0) mapping.balance = numCols[k - 1];
      }
    }
    if (mapping.description < 0 && mapping.payee < 0) {
      var bl = 0;
      for (j = 0; j < width; j++) if (!used(j) && stats[j].nums < stats[j].filled * 0.5 && stats[j].dates < stats[j].filled * 0.5 && stats[j].avgLen > bl) { bl = stats[j].avgLen; mapping.description = j; }
    }
    Object.keys(mapping).forEach(function (k) { if (mapping[k] >= 0) cols[mapping[k]].role = k; });
    return { headerIndex: headerIndex, cols: cols, mapping: mapping, stats: stats };
  }

  // Describes the shape of a table without its contents: letters become a, digits become 9.
  function maskCell(v) { v = String(v == null ? '' : v); return v.slice(0, 28).replace(/[A-Z]/g, 'A').replace(/[a-z]/g, 'a').replace(/\d/g, '9') + (v.length > 28 ? '…(' + v.length + ')' : ''); }
  function structureReport(rows, analysis) {
    var L = [], hi = analysis.headerIndex, map = analysis.mapping;
    L.push('rows: ' + rows.length + ', header row: ' + (hi + 1) + ', columns: ' + analysis.cols.length);
    L.push('headers: ' + analysis.cols.map(function (c) { return headRole(c.name) ? c.name : maskCell(c.name); }).join(' | '));
    L.push('mapping: ' + Object.keys(map).filter(function (k) { return map[k] >= 0; }).map(function (k) { return k + '=' + (map[k] + 1); }).join(', '));
    L.push('columns (filled/dates/numbers/serials/avg length): ' + (analysis.stats || []).map(function (st, i) { return (i + 1) + ':' + st.filled + '/' + st.dates + '/' + st.nums + '/' + st.serials + '/' + Math.round(st.avgLen); }).join('  '));
    L.push('rows before the header (masked):'); rows.slice(Math.max(0, hi - 3), Math.max(0, hi)).forEach(function (r) { L.push('  ' + r.map(maskCell).join(' | ')); });
    L.push('rows after the header (masked):'); rows.slice(hi + 1, hi + 11).forEach(function (r) { L.push('  ' + r.map(maskCell).join(' | ')); });
    L.push('last rows (masked):'); rows.slice(-4).forEach(function (r) { L.push('  ' + r.map(maskCell).join(' | ')); });
    return L.join('\n');
  }

  var DEBIT_WORDS = /^(d|dr|db|debit|debits|withdrawal|withdraw|payment|purchase|sale|out|af|soll|charge|fee|pos|atm|check|cheque|-)$/i;
  var CREDIT_WORDS = /^(c|cr|credit|credits|deposit|refund|in|bij|haben|interest|\+)$/i;

  // rows -> transactions. opts: {dateOrder, flip, decimal}
  function buildTransactions(rows, analysis, opts) {
    opts = opts || {};
    var map = analysis.mapping, body = rows.slice(analysis.headerIndex + 1), warnings = [], txns = [];
    if (map.date < 0) return { txns: [], warnings: ['No date column was found. Pick the date column manually.'], dateOrder: 'MDY', dateOrderSure: true };
    var dstat = analysis.stats && analysis.stats[map.date], dateHdr = analysis.cols && analysis.cols[map.date] ? headRole(analysis.cols[map.date].name) === 'date' : false;
    var serialCol = !dstat || (dstat.serials > 0 && dstat.serials >= dstat.dates && (dateHdr || (analysis.headerIndex < 0 && dstat.serials >= dstat.filled * 0.8)));
    ['amount', 'debit', 'credit', 'balance'].forEach(function (k) { if (map[k] >= 0 && map[k] === map.date) warnings.push('The same column is chosen for the date and for ' + (k === 'debit' ? 'money out' : k === 'credit' ? 'money in' : k) + '. Use “Reset to automatic” below.'); });
    var det = detectDateOrder(body.map(function (r) { return r[map.date]; }));
    var order = opts.dateOrder && opts.dateOrder !== 'auto' ? opts.dateOrder : det.order;
    var decimal = opts.decimal;
    if (!decimal) {
      var commaDec = 0, dotDec = 0;
      body.slice(0, 300).forEach(function (r) {
        [map.amount, map.debit, map.credit, map.balance].forEach(function (ci) {
          if (ci < 0) return;
          var v = String(r[ci] == null ? '' : r[ci]);
          if (/,\d{2}\s*\)?-?$/.test(v)) commaDec++;
          if (/\.\d{2}\s*\)?-?$/.test(v)) dotDec++;
        });
      });
      decimal = commaDec > dotDec ? ',' : '.';
    }
    var typeSigns = false;
    if (map.amount >= 0 && map.type >= 0) {
      var negs = 0, marks = 0, seen = 0;
      body.forEach(function (r) {
        var a = parseAmountEx(r[map.amount], decimal); if (!a) return;
        seen++; if (a.neg) negs++;
        var t = String(r[map.type] || '').trim();
        if (DEBIT_WORDS.test(t) || CREDIT_WORDS.test(t)) marks++;
      });
      typeSigns = seen > 0 && negs === 0 && marks >= seen * 0.6;
    }
    var skipped = 0;
    body.forEach(function (r) {
      var raw = r[map.date];
      var d = parseDate(raw, order, undefined, serialCol);
      if (!d) { if (r.some(function (c) { return c; })) skipped++; return; }
      var amt = null, a;
      if (map.debit >= 0 || map.credit >= 0) {
        var dv = map.debit >= 0 ? parseAmountEx(r[map.debit], decimal) : null;
        var cv = map.credit >= 0 ? parseAmountEx(r[map.credit], decimal) : null;
        if (dv && dv.v !== 0) amt = -dv.v;
        if (cv && cv.v !== 0) amt = (amt || 0) + cv.v;
        if (amt == null && (dv || cv)) amt = 0;
        if (amt == null && map.amount >= 0) amt = parseAmount(r[map.amount], decimal);
      } else if (map.amount >= 0) {
        a = parseAmountEx(r[map.amount], decimal);
        if (a) {
          amt = a.neg ? -a.v : a.v;
          if (a.dr && !a.neg) amt = -a.v;
          if (typeSigns) { var t = String(r[map.type] || '').trim(); if (DEBIT_WORDS.test(t)) amt = -a.v; else if (CREDIT_WORDS.test(t)) amt = a.v; }
        }
      }
      if (amt == null) { skipped++; return; }
      var payee = map.payee >= 0 ? String(r[map.payee] || '') : '';
      var desc = map.description >= 0 ? String(r[map.description] || '') : '';
      var bal = map.balance >= 0 ? parseAmountEx(r[map.balance], decimal) : null;
      txns.push({
        date: iso(d), description: clean(payee && desc && payee !== desc ? payee : (desc || payee)),
        memo: clean(payee && desc && payee !== desc ? desc : ''),
        amount: round2(opts.flip ? -amt : amt),
        balance: bal ? round2((bal.neg || bal.dr) ? -bal.v : bal.v) : null,
        ref: map.ref >= 0 ? clean(r[map.ref] || '') : ''
      });
    });
    if (txns.length) {
      var ys = txns.map(function (t) { return +t.date.slice(0, 4); }), yMin = Math.min.apply(null, ys), yMax = Math.max.apply(null, ys), nowY = new Date().getFullYear();
      if (yMax - yMin > 12 || yMax > nowY + 1 || yMin < 1990) warnings.push('The dates run from ' + yMin + ' to ' + yMax + ', which does not look like a bank statement. The column chosen for the date is probably wrong: use “Reset to automatic” below.');
    }
    if (skipped > 10 && txns.length < skipped / 3) warnings.push('Only ' + txns.length + ' of ' + (txns.length + skipped) + ' rows could be read. The columns chosen below are probably wrong: use “Reset to automatic”, or send us the privacy-safe report.');
    else if (skipped > Math.max(12, txns.length * 0.5)) warnings.push(skipped + ' rows had no date or amount and were left out (usually headings, totals or notes).');
    // check only: a CSV already carries its signs, so count agreement with the balance without changing anything
    var recon = null, snapshot = txns.map(function (t) { return t.amount; });
    if (!opts.flip) { recon = reconcile(txns, null); txns.forEach(function (t, i) { t.amount = snapshot[i]; }); if (recon) { var agree = 0, tot = 0; for (var q = 1; q < txns.length; q++) { var pa = txns[q - 1], cu = txns[q]; if (pa.balance == null || cu.balance == null) continue; tot++; if (Math.abs(round2(cu.balance - pa.balance) - cu.amount) < 0.011 || Math.abs(round2(pa.balance - cu.balance) - pa.amount) < 0.011) agree++; } recon = tot ? { matched: agree, total: tot } : null; } }
    return { txns: txns, warnings: warnings, dateOrder: order, dateOrderSure: det.sure, decimal: decimal, recon: recon, proof: statementProof(txns, null, null) };
  }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  /* ---------- OFX / QFX / QBO / QIF input ---------- */
  function parseOFX(text) {
    var txns = [], blocks = text.split(/<STMTTRN>/i).slice(1);
    function tag(b, t) { var m = new RegExp('<' + t + '>([^<\\r\\n]*)', 'i').exec(b); return m ? m[1].trim() : ''; }
    function unesc(s) { return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'"); }
    blocks.forEach(function (b) {
      b = b.split(/<\/STMTTRN>/i)[0];
      var dt = tag(b, 'DTPOSTED'), amt = parseFloat(tag(b, 'TRNAMT').replace(',', '.'));
      var m = /^(\d{4})(\d{2})(\d{2})/.exec(dt);
      if (!m || !isFinite(amt)) return;
      var name = unesc(tag(b, 'NAME')), memo = unesc(tag(b, 'MEMO'));
      txns.push({ date: m[1] + '-' + m[2] + '-' + m[3], description: clean(name || memo), memo: clean(name && memo && memo !== name ? memo : ''), amount: round2(amt), balance: null, ref: tag(b, 'CHECKNUM') });
    });
    return { txns: txns, warnings: [] };
  }
  function parseQIF(text, order) {
    var txns = [], recs = text.split(/^\^\s*$/m), samples = [];
    recs.forEach(function (r) { var m = /^D(.+)$/m.exec(r); if (m) samples.push(m[1].replace(/'/g, '/').replace(/\s/g, '')); });
    var det = detectDateOrder(samples);
    order = order && order !== 'auto' ? order : det.order;
    recs.forEach(function (r) {
      var f = {};
      r.split(/\r\n|\n|\r/).forEach(function (l) { if (l && !/^!/.test(l)) { var k = l[0]; if (f[k] == null) f[k] = l.slice(1).trim(); } });
      if (!f.D || (f.T == null && f.U == null)) return;
      var d = parseDate(f.D.replace(/'/g, '/').replace(/\s/g, ''), order);
      var amt = parseAmount(f.T != null ? f.T : f.U);
      if (!d || amt == null) return;
      txns.push({ date: iso(d), description: clean(f.P || f.M || ''), memo: clean(f.P && f.M ? f.M : ''), amount: round2(amt), balance: null, ref: f.N || '' });
    });
    return { txns: txns, warnings: [], dateOrder: order, dateOrderSure: det.sure };
  }

  /* ---------- XLSX input (needs fflate) ---------- */
  function xmlText(s) { return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(+n); }).replace(/&amp;/g, '&'); }
  function parseXLSX(bytes, fflate) {
    var files = fflate.unzipSync(bytes), dec = function (u) { return fflate.strFromU8(u); };
    var shared = [];
    if (files['xl/sharedStrings.xml']) {
      dec(files['xl/sharedStrings.xml']).split(/<si[\s>]/).slice(1).forEach(function (si) {
        var out = '', re = /<t[^>]*>([\s\S]*?)<\/t>/g, m;
        si = si.replace(/<rPh[\s\S]*?<\/rPh>/g, '');
        while ((m = re.exec(si))) out += m[1];
        shared.push(xmlText(out));
      });
    }
    var sheetName = Object.keys(files).filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); }).sort(function (a, b) { return parseInt(a.replace(/\D/g, ''), 10) - parseInt(b.replace(/\D/g, ''), 10); })[0];
    if (!sheetName) throw new Error('No worksheet found in this Excel file.');
    var xml = dec(files[sheetName]), rows = [];
    var rowRe = /<row[^>]*>([\s\S]*?)<\/row>/g, rm;
    while ((rm = rowRe.exec(xml))) {
      var row = [], cellRe = /<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, cm, next = 0;
      while ((cm = cellRe.exec(rm[1]))) {
        var attrs = cm[1], inner = cm[2] || '';
        var ref = /r="([A-Z]+)\d+"/.exec(attrs), idx = next;
        if (ref) { idx = 0; for (var i = 0; i < ref[1].length; i++) idx = idx * 26 + (ref[1].charCodeAt(i) - 64); idx--; }
        var t = /t="(\w+)"/.exec(attrs), v = /<v>([\s\S]*?)<\/v>/.exec(inner), val = '';
        if (t && t[1] === 's' && v) val = shared[+v[1]] || '';
        else if (t && t[1] === 'inlineStr') { var it = /<t[^>]*>([\s\S]*?)<\/t>/.exec(inner); val = it ? xmlText(it[1]) : ''; }
        else if (v) val = xmlText(v[1]);
        while (row.length < idx) row.push('');
        row[idx] = String(val).trim(); next = idx + 1;
      }
      if (row.some(function (c) { return c !== ''; })) rows.push(row);
    }
    return rows;
  }

  /* ---------- PDF text -> transactions ---------- */
  var AMT_RE = /(?:^|[\s|])([-+(]?\s?[$£€₹]?\s?(?:\d{1,3}(?:[,.']\d{3})+|\d+)[.,]\d{2}\)?-?(?:\s?(?:CR|DR|Cr|Dr|cr|dr)\b)?)(?![\d%\/])/g;
  var PDF_DATE_RES = [
    new RegExp('^(\\d{4}[-\\/.]\\d{1,2}[-\\/.]\\d{1,2})'),
    new RegExp('^(\\d{1,2}[-\\/.]\\d{1,2}[-\\/.](?:\\d{4}|\\d{2}))(?!\\d)'),
    new RegExp('^(\\d{1,2}(?:st|nd|rd|th)?[\\s\\-]?' + MON_RE + '[a-z]*\\.?(?:[\\s\\-,]+(?:\\d{4}|\\d{2}))?)(?![\\d:])', 'i'),
    new RegExp('^(' + MON_RE + '[a-z]*\\.?\\s?\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s\\d{4})?)(?![\\d:.,])', 'i'),
    new RegExp('^(\\d{1,2}\\/\\d{1,2})(?![\\d\\/.,])')
  ];
  var SKIP_RE = /\b(opening balance|closing balance|balance brought forward|balance carried forward|brought forward|carried forward|previous balance|beginning balance|ending balance|starting balance|new balance|balance forward|b\/f|c\/f)\b/i;
  var STOP_RE = /^(page \d+|continued|total|subtotal|statement|account (number|summary)|important|member fdic|www\.|https?:)/i;
  var CREDIT_SECTION = /\b(deposits?|credits?|additions?|money in|paid in|payments? (and|&) (other )?credits?|payments? received)\b/i;
  var DEBIT_SECTION = /\b(withdrawals?|debits?|subtractions?|checks? paid|purchases?|money out|paid out|fees?|charges?|atm (&|and) debit card)\b/i;

  function matchDateAt(text) {
    for (var i = 0; i < PDF_DATE_RES.length; i++) { var m = PDF_DATE_RES[i].exec(text); if (m) return m[1]; }
    return null;
  }

  // pages: [{items:[{str,x,y,w,h}]}]  (y grows upward, as in PDF space)
  function linesFromItems(pages) {
    var out = [];
    pages.forEach(function (pg, pi) {
      var items = pg.items.filter(function (it) { return it.str && it.str.trim(); }).slice();
      items.sort(function (a, b) { return b.y - a.y || a.x - b.x; });
      var lines = [], cur = null;
      items.forEach(function (it) {
        var tol = Math.max(2, (it.h || 9) * 0.45);
        if (cur && Math.abs(cur.y - it.y) <= tol) cur.items.push(it);
        else { cur = { y: it.y, items: [it], page: pi }; lines.push(cur); }
      });
      lines.forEach(function (ln) {
        ln.items.sort(function (a, b) { return a.x - b.x; });
        var text = '', xs = [], cf = [], prevEnd = null;
        ln.items.forEach(function (it) {
          var s = it.str, w = it.w || s.length * 4.5, cw = w / Math.max(1, s.length);
          if (prevEnd != null) {
            var gap = it.x - prevEnd;
            if (gap > Math.max(1.2, cw * 0.3) && !/\s$/.test(text) && !/^\s/.test(s)) { text += gap > cw * 2.5 ? '  ' : ' '; xs.push(prevEnd); cf.push(100); if (gap > cw * 2.5) { xs.push(prevEnd); cf.push(100); } }
          }
          for (var i = 0; i < s.length; i++) { text += s[i]; xs.push(it.x + cw * (i + 1)); cf.push(it.conf == null ? 100 : it.conf); }
          prevEnd = it.x + w;
        });
        ln.text = text; ln.xs = xs; ln.cf = cf; ln.x0 = ln.items[0].x;
        out.push(ln);
      });
    });
    return out;
  }

  function extractFromPdfItems(pages, opts) {
    opts = opts || {};
    var lines = linesFromItems(pages), warnings = [];
    var allText = lines.map(function (l) { return l.text; }).join('\n');
    if (allText.replace(/\s/g, '').length < 40) return { txns: [], warnings: ['This PDF has no text layer (it looks like a scan or photo). Scanned statements are not supported yet.'], scanned: true };

    // statement year
    var yearCount = {}, ym, yre = /\b(19[89]\d|20[0-4]\d)\b/g, periodYear = null;
    while ((ym = yre.exec(allText))) yearCount[ym[1]] = (yearCount[ym[1]] || 0) + 1;
    for (var pi2 = 0; pi2 < lines.length && periodYear == null; pi2++) {
      if (!/(statement period|period|through|closing date|statement date|ending|from\s*:|\bto\s*:)/i.test(lines[pi2].text)) continue;
      var ys = lines[pi2].text.match(/\b(19[89]\d|20[0-4]\d)\b/g);
      if (ys) periodYear = Math.max.apply(null, ys.map(Number));
    }
    var years = Object.keys(yearCount).sort(function (a, b) { return yearCount[b] - yearCount[a]; });
    var stmtYear = periodYear || (years.length ? +years[0] : new Date().getFullYear());

    // candidate rows
    var cands = [], section = 0, opening = null, closing = null;
    function balOf(text) { var m = lastAmounts(text); if (!m.length) return null; var a = parseAmountEx(m[m.length - 1].str); return a ? ((a.neg || a.dr) ? -a.v : a.v) : null; }
    lines.forEach(function (ln, li) {
      var text = ln.text, lead = /^\s*/.exec(text)[0].length, t = text.slice(lead);
      var dstr = matchDateAt(t), offset = lead;
      if (!dstr) {
        var pre = /^(\S{1,14}\s+)/.exec(t);
        if (pre && !/[.,]\d{2}$/.test(pre[1].trim())) { dstr = matchDateAt(t.slice(pre[1].length)); if (dstr) offset = lead + pre[1].length; }
      }
      if (!dstr) {
        if (!/\d[.,]\d{2}/.test(text) || text.length < 60) {
          if (CREDIT_SECTION.test(text) && !DEBIT_SECTION.test(text)) section = 1;
          else if (DEBIT_SECTION.test(text) && !CREDIT_SECTION.test(text)) section = -1;
        }
        if (SKIP_RE.test(text) && opening == null && /opening|previous|beginning|brought|starting|balance forward|b\/f/i.test(text) && !/carried|closing|ending|c\/f/i.test(text)) {
          var om = lastAmounts(text); if (om.length) { var oa = parseAmountEx(om[om.length - 1].str); if (oa) opening = (oa.neg || oa.dr) ? -oa.v : oa.v; }
        }
        if (SKIP_RE.test(text) && /closing|ending|carried|new balance|c\/f/i.test(text)) { var cb = balOf(text); if (cb != null) closing = cb; }
        ln.kind = 'other';
        return;
      }
      var rest = text.slice(offset + dstr.length), restOff = offset + dstr.length;
      // a second date column (posting date) right after the first
      var lead2 = /^\s*/.exec(rest)[0].length, d2 = matchDateAt(rest.slice(lead2));
      if (d2 && lead2 <= 4) { restOff += lead2 + d2.length; rest = rest.slice(lead2 + d2.length); }
      var amts = lastAmounts(rest);
      if (!amts.length) { ln.kind = 'dateonly'; ln.dstr = dstr; ln.rest = rest; return; }
      var desc = rest.slice(0, amts[0].start).trim();
      var minConf = 100, ci;
      for (ci = offset; ci < offset + dstr.length; ci++) if (ln.cf[ci] < minConf) minConf = ln.cf[ci];
      amts.forEach(function (a) {
        a.xEnd = ln.xs[Math.min(ln.xs.length - 1, restOff + a.end - 1)];
        for (ci = restOff + a.start; ci < restOff + a.end; ci++) if (ln.cf[ci] < minConf) minConf = ln.cf[ci];
      });
      ln.kind = 'txn';
      cands.push({ line: ln, li: li, dstr: dstr, desc: desc, amts: amts, section: section, conf: minConf });
    });
    if (!cands.length) return { txns: [], warnings: ['No transaction rows were found in this PDF. If it is a scan, it has no text to read.'] };

    // cluster amount columns by right edge
    var edges = [];
    cands.forEach(function (c) { c.amts.forEach(function (a) { edges.push(a.xEnd); }); });
    edges.sort(function (a, b) { return a - b; });
    var clusters = [];
    edges.forEach(function (x) {
      var last = clusters[clusters.length - 1];
      if (last && x - last.max <= 14) { last.max = x; last.sum += x; last.n++; }
      else clusters.push({ min: x, max: x, sum: x, n: 1 });
    });
    clusters = clusters.filter(function (c) { return c.n >= Math.max(1, cands.length * 0.04); });
    clusters.forEach(function (c) { c.x = c.sum / c.n; });
    function clusterOf(x) {
      var bi = -1, bd = 1e9;
      clusters.forEach(function (c, i) { var d = Math.abs(c.x - x); if (d < bd) { bd = d; bi = i; } });
      return bd <= 30 ? bi : -1;
    }

    // header row -> roles by x position
    var roles = clusters.map(function () { return null; });
    var headWords = [
      ['debit', /\b(debits?|withdrawals?|withdrawn|paid out|money out|payments?|charges?|dr)\b/i],
      ['credit', /\b(credits?|deposits?|paid in|money in|receipts?|cr)\b/i],
      ['balance', /\b(balance)\b/i],
      ['amount', /\b(amount)\b/i]
    ];
    var firstTxnLine = cands[0].li;
    for (var hi = Math.max(0, firstTxnLine - 12); hi < lines.length && hi < firstTxnLine + 200; hi++) {
      var hl = lines[hi];
      if (hl.kind === 'txn') continue;
      if (!/\bdate\b/i.test(hl.text) && !/\b(description|details|particulars|narration|transaction)\b/i.test(hl.text)) continue;
      var found = 0, tmp = roles.slice();
      headWords.forEach(function (hw) {
        var re = new RegExp(hw[1].source, 'ig'), m;
        while ((m = re.exec(hl.text))) {
          var xEnd = hl.xs[Math.min(hl.xs.length - 1, m.index + m[0].length - 1)];
          var xStart = hl.xs[Math.max(0, m.index - 1)] || hl.x0;
          var bi = -1, bd = 1e9;
          clusters.forEach(function (c, i) { var d = Math.min(Math.abs(c.x - xEnd), Math.abs(c.x - (xStart + xEnd) / 2)); if (d < bd) { bd = d; bi = i; } });
          if (bi >= 0 && bd <= 45 && !tmp[bi]) { tmp[bi] = hw[0]; found++; }
        }
      });
      if (found >= 1 && found >= roles.filter(Boolean).length) { roles = tmp; if (found >= 2) break; }
    }
    // fill unknown roles by layout
    if (!roles.some(Boolean)) {
      var n = clusters.length;
      if (n === 1) roles = ['amount'];
      else if (n === 2) {
        var both = 0;
        cands.forEach(function (c) { var s = {}; c.amts.forEach(function (a) { s[clusterOf(a.xEnd)] = 1; }); if (s[0] && s[1]) both++; });
        roles = both >= cands.length * 0.5 ? ['amount', 'balance'] : ['debit', 'credit'];
      } else if (n >= 3) { roles = clusters.map(function () { return null; }); roles[n - 3] = 'debit'; roles[n - 2] = 'credit'; roles[n - 1] = 'balance'; }
    } else {
      // balance is nearly always the right-most column when present in most rows
      var unk = roles.map(function (r, i) { return r ? -1 : i; }).filter(function (i) { return i >= 0; });
      unk.forEach(function (i) {
        if (i === clusters.length - 1 && roles.indexOf('balance') < 0 && clusters.length >= 2) roles[i] = 'balance';
        else if (roles.indexOf('amount') < 0 && roles.indexOf('debit') < 0) roles[i] = 'amount';
        else if (roles.indexOf('debit') >= 0 && roles.indexOf('credit') < 0) roles[i] = 'credit';
        else if (roles.indexOf('credit') >= 0 && roles.indexOf('debit') < 0) roles[i] = 'debit';
      });
    }

    var det = detectDateOrder(cands.map(function (c) { return c.dstr; }));
    var order = opts.dateOrder && opts.dateOrder !== 'auto' ? opts.dateOrder : det.order;

    var txns = [], spacing = [];
    for (var i = 1; i < cands.length; i++) if (cands[i].line.page === cands[i - 1].line.page) { var g = cands[i - 1].line.y - cands[i].line.y; if (g > 0) spacing.push(g); }
    spacing.sort(function (a, b) { return a - b; });
    var lineGap = spacing.length ? spacing[Math.floor(spacing.length * 0.2)] : 12;

    cands.forEach(function (c, ci) {
      if (SKIP_RE.test(c.desc) && /closing|ending|carried|new balance|c\/f/i.test(c.desc)) { var cb2 = balOf(c.amts[c.amts.length - 1].str); if (cb2 != null) closing = cb2; }
      if (SKIP_RE.test(c.desc)) {
        if (opening == null && /opening|previous|beginning|brought|starting|forward|b\/f/i.test(c.desc) && !txns.length) { var oa = parseAmountEx(c.amts[c.amts.length - 1].str); if (oa) opening = (oa.neg || oa.dr) ? -oa.v : oa.v; }
        return;
      }
      var d = parseDate(c.dstr, order, stmtYear);
      if (!d) return;
      var amount = null, balance = null, signed = false, isCr = false;
      c.amts.forEach(function (a) {
        var k = clusterOf(a.xEnd), role = k >= 0 ? roles[k] : null, p = parseAmountEx(a.str);
        if (!p) return;
        if (role === 'balance') balance = (p.neg || p.dr) ? -p.v : p.v;
        else if (role === 'debit') { amount = (amount || 0) - p.v; signed = true; }
        else if (role === 'credit') { amount = (amount || 0) + p.v; signed = true; }
        else if (role === 'amount' || role == null) {
          if (amount != null && role == null) return;
          if (p.neg || p.dr) { amount = -p.v; signed = true; }
          else if (p.cr) { amount = p.v; signed = true; isCr = true; }
          else if (/^\+/.test(a.str.trim())) { amount = p.v; signed = true; }
          else { amount = p.v; if (c.section) { amount = c.section * p.v; signed = true; } }
        }
      });
      if (amount == null && balance != null && c.amts.length === 1) { amount = balance; balance = null; }
      if (amount == null) return;
      // continuation lines
      var desc = c.desc, extra = 0, prevY = c.line.y;
      for (var j = c.li + 1; j < lines.length && extra < 3; j++) {
        var nl = lines[j];
        if (nl.page !== c.line.page || nl.kind !== 'other') break;
        if (prevY - nl.y > lineGap * 1.25 + 1) break;
        var nt = nl.text.trim();
        if (!nt || STOP_RE.test(nt) || SKIP_RE.test(nt) || lastAmounts(nl.text).length) break;
        if (nl.x0 < c.line.x0 + 8 && c.desc) break;
        desc += ' ' + nt; extra++; prevY = nl.y;
      }
      txns.push({ date: iso(d), description: clean(desc), memo: '', amount: round2(amount), balance: balance == null ? null : round2(balance), ref: '', _signed: signed, _cr: isCr, _noYear: !!d.noYear, _m: d.m, _conf: c.conf });
    });

    // year rollover for dates printed without a year
    var noYear = txns.filter(function (t) { return t._noYear; });
    if (noYear.length) {
      var hasHigh = noYear.some(function (t) { return t._m >= 11; }), hasLow = noYear.some(function (t) { return t._m <= 2; });
      if (hasHigh && hasLow) noYear.forEach(function (t) { if (t._m >= 11) t.date = (stmtYear - 1) + t.date.slice(4); });
    }

    // "CR" rows: on statements that also print minus signs (cards) CR means the same as minus;
    // otherwise CR is money in and the unmarked rows are money out.
    var crRows = txns.filter(function (t) { return t._cr; });
    if (crRows.length) {
      var explicitNeg = txns.some(function (t) { return !t._cr && t._signed && t.amount < 0; });
      if (explicitNeg) crRows.forEach(function (t) { t.amount = -Math.abs(t.amount); });
      else txns.forEach(function (t) { if (!t._cr && !t._signed) t.amount = -Math.abs(t.amount); });
    }
    // use the running balance to fix signs and to verify the extraction
    var recon = reconcile(txns, opening);
    var verify = verifyRows(txns, opening, { repair: !!opts.ocr, lowConf: opts.ocr ? 85 : null, newestFirst: recon && recon.newestFirst });
    txns.forEach(function (t) { delete t._signed; delete t._cr; delete t._noYear; delete t._m; delete t._conf; });
    if (recon && recon.total >= 3 && recon.matched < recon.total * 0.6) warnings.push('Some rows do not agree with the running balance. Check the amounts before you export.');
    if (!recon && txns.every(function (t) { return t.amount >= 0; }) && txns.length > 2) warnings.push('This statement does not mark money in and money out clearly. Check the signs and use "Flip signs" if needed.');
    if (opts.ocr && !verify.hasBalance && txns.length) warnings.push('This scan has no running balance to check against. Rows read with low confidence are marked. Compare the totals with your statement.');
    var proof = statementProof(txns, opening, closing);
    return { txns: txns, warnings: warnings, recon: recon, verify: verify, proof: proof, dateOrder: order, dateOrderSure: det.sure, opening: opening };
  }

  function lastAmounts(text) {
    var all = [], m; AMT_RE.lastIndex = 0;
    while ((m = AMT_RE.exec(text))) { var start = m.index + m[0].length - m[1].length; all.push({ str: m[1], start: start, end: start + m[1].length }); AMT_RE.lastIndex = start + m[1].length; }
    if (!all.length) return [];
    // keep the run of amounts that ends the line
    var out = [all[all.length - 1]];
    for (var i = all.length - 2; i >= 0; i--) {
      var between = text.slice(all[i].end, out[0].start);
      if (/^[\s|]*$/.test(between)) out.unshift(all[i]); else break;
    }
    var tail = text.slice(out[out.length - 1].end);
    if (tail.trim().length > 18 && all.length === out.length) return out; // amount mid-line, text after it
    return out;
  }

  // Flip unsigned amounts so each row agrees with the running balance. Returns {matched,total} or null.
  function reconcile(txns, opening) {
    var withBal = txns.filter(function (t) { return t.balance != null; });
    if (withBal.length < Math.max(2, txns.length * 0.5)) return null;
    function run(dir) {
      var matched = 0, total = 0, fixes = [];
      var seq = dir > 0 ? txns : txns.slice().reverse();
      var prev = dir > 0 ? opening : null;
      seq.forEach(function (t) {
        if (t.balance == null) { prev = null; return; }
        if (prev != null) {
          total++;
          var delta = round2(t.balance - prev);
          if (Math.abs(delta - t.amount) < 0.011) matched++;
          else if (Math.abs(delta + t.amount) < 0.011) { matched++; fixes.push(t); }
        }
        prev = t.balance;
      });
      return { matched: matched, total: total, fixes: fixes };
    }
    var f = run(1), b = run(-1), best = f.matched >= b.matched ? f : b;
    if (!best.total) return null;
    if (best.matched >= best.total * 0.6) best.fixes.forEach(function (t) { t.amount = -t.amount; });
    // first row (no previous balance): infer its sign from its neighbours' convention if it was unsigned
    return { matched: best.matched, total: best.total, newestFirst: best === b && b.matched > f.matched };
  }



  /* ---------- verification against the running balance ---------- */
  // Marks each row: 'ok' (amount agrees with the balance change), 'fixed' (a misread amount or balance
  // was rebuilt from its neighbours), 'review' (could not be confirmed). Rows without balances get null.
  // True when two amounts are the same length and differ in at most two characters:
  // a misread digit or sign, not a different number (which would mean a missing row).
  function looksMisread(read, truth) {
    var a = Math.abs(read).toFixed(2), b = Math.abs(truth).toFixed(2), diff = 0;
    if (a.length !== b.length) return a.replace(/\D/g, '') === b.replace(/\D/g, '');
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) diff++;
    return diff <= 2;
  }
  function verifyRows(txns, opening, opts) {
    opts = opts || {};
    var seq = opts.newestFirst ? txns.slice().reverse() : txns, n = seq.length, EPS = 0.011;
    var hasBalance = seq.filter(function (t) { return t.balance != null; }).length >= Math.max(2, n * 0.5);
    var out = { hasBalance: hasBalance, ok: 0, fixed: 0, review: 0, unchecked: 0 };
    if (!hasBalance) {
      seq.forEach(function (t) { t.check = opts.lowConf != null && t._conf != null && t._conf < opts.lowConf ? 'review' : null; if (t.check) out.review++; else out.unchecked++; });
      return out;
    }
    function prevBal(i) { return i === 0 ? (opts.newestFirst ? null : opening) : seq[i - 1].balance; }
    function agrees(i) { var p = prevBal(i); return p != null && seq[i].balance != null && Math.abs(round2(seq[i].balance - p) - seq[i].amount) < EPS; }
    var i, good = [];
    for (i = 0; i < n; i++) good[i] = agrees(i);
    if (opts.repair) for (i = 0; i < n; i++) {
      if (good[i]) continue;
      var t = seq[i], p = prevBal(i), nx = seq[i + 1];
      if (p == null) continue;
      var prevTrusted = i === 0 || good[i - 1];
      // the amount was misread: this balance is confirmed by the next row
      if (t.balance != null && prevTrusted && nx && nx.balance != null && Math.abs(round2(nx.balance - t.balance) - nx.amount) < EPS) {
        var truth = round2(t.balance - p);
        if (looksMisread(t.amount, truth)) { t.amount = truth; t.check = 'fixed'; good[i] = true; continue; }
      }
      // the balance was misread: the next balance confirms both amounts
      if (prevTrusted && nx && nx.balance != null && Math.abs(round2(nx.balance - p) - round2(t.amount + nx.amount)) < EPS) {
        t.balance = round2(p + t.amount); t.check = 'ok'; good[i] = true; good[i + 1] = true; continue;
      }
      // last row: a misread balance cannot be told from a misread amount, so leave it for review
    }
    for (i = 0; i < n; i++) {
      var r = seq[i];
      if (r.check === 'fixed') out.fixed++;
      else if (good[i]) { r.check = 'ok'; out.ok++; }
      else if (i === 0 && prevBal(0) == null && opts.lowConf == null) { r.check = null; out.unchecked++; }
      else { r.check = 'review'; out.review++; }
    }
    return out;
  }

  /* ---------- OCR words -> positioned items ---------- */
  function fixOcrToken(s) {
    var t = s;
    // amounts: letters that OCR confuses with digits
    if (/\d/.test(t) && /^[($£€₹+\-]?[\dOoQDIl|!SsBZz.,'’]+[)\-]?$/.test(t)) {
      var u = t.replace(/[OoQD]/g, '0').replace(/[Il|!]/g, '1').replace(/[Ss]/g, '5').replace(/B/g, '8').replace(/[Zz]/g, '2').replace(/’/g, ',');
      if (/[.,]\d{2}[)\-]?$/.test(u) || /^\d{1,2}[\/\-.]\d{1,2}/.test(u)) t = u;
    }
    var tm = /^([$£€₹]?\d{1,3}(?:,\d{3})*):(\d{2})([)\-]?)$/.exec(t);
    if (tm && (+tm[2] > 59 || +tm[1].replace(/\D/g, '') > 23)) t = tm[1] + '.' + tm[2] + tm[3];
    // dates such as O1/O5/2026
    if (/^[\dOoIl|]{1,2}[\/\-][\dOoIl|]{1,2}([\/\-][\dOoIl|]{2,4})?$/.test(t)) t = t.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1');
    return t.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/—|–/g, '-');
  }
  // words: [{text, confidence, bbox:{x0,y0,x1,y1}}] in image pixels (y down). scale = pixels per unit.
  function itemsFromOcrWords(words, pageHeightPx, scale, skewRad) {
    var cos = Math.cos(skewRad || 0), sin = Math.sin(skewRad || 0), items = [];
    words.forEach(function (w) {
      var text = fixOcrToken(String(w.text || '').trim());
      if (!text || (w.confidence != null && w.confidence < 20 && !/\d/.test(text))) return;
      var b = w.bbox, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
      var rx = cx * cos + cy * sin, ry = -cx * sin + cy * cos, width = (b.x1 - b.x0);
      items.push({ str: text, x: (rx - width / 2) / scale, y: (pageHeightPx - ry) / scale, w: width / scale, h: (b.y1 - b.y0) / scale, conf: w.confidence == null ? 100 : w.confidence });
    });
    return items;
  }
  // Finds the tilt of a scan from the word positions: the right angle is the one at which
  // words pile up most sharply into rows.
  function skewFromWords(words) {
    var pts = [], hs = [];
    (words || []).forEach(function (w) { var b = w.bbox; if (!b || !/\w/.test(w.text || '')) return; pts.push([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]); hs.push(b.y1 - b.y0); });
    if (pts.length < 12) return 0;
    hs.sort(function (a, b) { return a - b; });
    var bin = Math.max(2, hs[Math.floor(hs.length / 2)] * 0.35);
    function score(a) {
      var sin = Math.sin(a), cos = Math.cos(a), counts = {}, sc = 0, k;
      for (var i = 0; i < pts.length; i++) { k = Math.round((-pts[i][0] * sin + pts[i][1] * cos) / bin); counts[k] = (counts[k] || 0) + 1; }
      for (k in counts) sc += counts[k] * counts[k];
      return sc;
    }
    var best = 0, bestScore = score(0) * 1.02, a, sc, step = Math.PI / 180 * 0.1;
    for (a = -40; a <= 40; a++) { sc = score(a * step); if (sc > bestScore) { bestScore = sc; best = a * step; } }
    var fine = best;
    for (a = -5; a <= 5; a++) { sc = score(best + a * step / 5); if (sc > bestScore) { bestScore = sc; fine = best + a * step / 5; } }
    return fine;
  }
  // Median slope of the text lines, to undo a tilted scan before rows are grouped.
  function skewFromLines(lines, pageWidthPx) {
    var angles = [];
    (lines || []).forEach(function (l) {
      var b = l.baseline; if (!b) return;
      var dx = b.x1 - b.x0, dy = b.y1 - b.y0;
      if (dx > pageWidthPx * 0.25) angles.push(Math.atan2(dy, dx));
    });
    if (angles.length < 3) return 0;
    angles.sort(function (a, b) { return a - b; });
    var m = angles[Math.floor(angles.length / 2)];
    return Math.abs(m) > 0.12 ? 0 : m;
  }


  /* ---------- whole-statement proof ---------- */
  // opening + everything in - everything out must equal closing. Uses the balances printed on the
  // statement when found, otherwise the first and last running balances.
  function statementProof(txns, opening, closing) {
    if (!txns.length) return null;
    var sum = 0; txns.forEach(function (t) { sum += t.amount; }); sum = round2(sum);
    function mk(op, cl, source) { var diff = round2(op + sum - cl); return { opening: round2(op), closing: round2(cl), sum: sum, ok: Math.abs(diff) < 0.011, diff: diff, source: source }; }
    var first = txns[0], last = txns[txns.length - 1], hasRun = first.balance != null && last.balance != null;
    if (opening != null && closing != null) return mk(opening, closing, 'printed');
    if (opening != null && hasRun) return mk(opening, last.balance, 'printed');
    if (closing != null && hasRun) { var a = mk(round2(first.balance - first.amount), closing, 'printed'); if (a.ok) return a; }
    if (hasRun && txns.length > 1) {
      var fwd = mk(round2(first.balance - first.amount), last.balance, 'running');
      if (fwd.ok) return fwd;
      var rev = mk(round2(last.balance - last.amount), first.balance, 'running');
      return rev.ok ? rev : fwd;
    }
    return null;
  }

  /* ---------- payee rules ---------- */
  // rules: [{match, name, category}]. The first rule whose text appears in the description wins.
  function applyRules(description, rules) {
    var d = String(description || '').toLowerCase();
    for (var i = 0; i < (rules || []).length; i++) {
      var r = rules[i], m = String(r.match || '').toLowerCase().trim();
      if (m && d.indexOf(m) >= 0) return { name: r.name || null, category: r.category || null, rule: i };
    }
    return null;
  }

  /* ---------- transfers between the user's own accounts ---------- */
  // Pairs a payment out of one account with the same amount into another within a few days.
  function matchTransfers(txns, maxDays, opts) {
    maxDays = maxDays == null ? 3 : maxDays; opts = opts || {};
    function day(d) { var p = d.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000; }
    function key(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
    function link(a, b, how) { a.transfer = b.account; b.transfer = a.account; a.transferWith = b._u; b.transferWith = a._u; a.transferHow = b.transferHow = how; }
    var outs = [], ins = [], byU = {}, pairs = 0, manual = 0, total = 0, blocked = opts.blocked || {};
    txns.forEach(function (t) { t.transfer = null; t.transferWith = null; t.transferHow = null; if (t._u != null) byU[t._u] = t; });
    // links the user made by hand come first and are never undone by the matcher
    (opts.manual || []).forEach(function (m) {
      var a = byU[m[0]], b = byU[m[1]];
      if (a && b && !a.transfer && !b.transfer) { link(a, b, 'manual'); pairs++; manual++; total = round2(total + Math.max(Math.abs(a.amount), Math.abs(b.amount))); }
    });
    txns.forEach(function (t) { if (t.transfer) return; if (t.amount < 0) outs.push(t); else if (t.amount > 0) ins.push(t); });
    outs.forEach(function (o) {
      var best = null, bestGap = 1e9;
      ins.forEach(function (c) {
        if (c.transfer || c.account === o.account || Math.abs(c.amount + o.amount) > 0.005) return;
        if (o._u != null && c._u != null && blocked[key(o._u, c._u)]) return;
        var gap = Math.abs(day(c.date) - day(o.date));
        if (gap <= maxDays && gap < bestGap) { best = c; bestGap = gap; }
      });
      if (best) { link(o, best, 'auto'); pairs++; total = round2(total + best.amount); }
    });
    return { pairs: pairs, manual: manual, total: total };
  }
  // Per-account totals with transfers between the user's own accounts kept apart from real income and spending.
  function accountSummary(txns) {
    var order = [], map = {};
    txns.forEach(function (t) {
      var k = t.account || 'Account';
      if (!map[k]) { map[k] = { account: k, n: 0, inn: 0, out: 0, tIn: 0, tOut: 0, closing: null, lastDate: '' }; order.push(k); }
      var a = map[k]; a.n++;
      if (t.transfer) { if (t.amount >= 0) a.tIn += t.amount; else a.tOut -= t.amount; }
      else if (t.amount >= 0) a.inn += t.amount; else a.out -= t.amount;
      if (t.balance != null && t.date >= a.lastDate) { a.closing = t.balance; a.lastDate = t.date; }
    });
    return order.map(function (k) { var a = map[k]; return { account: a.account, n: a.n, inn: round2(a.inn), out: round2(a.out), tIn: round2(a.tIn), tOut: round2(a.tOut), net: round2(a.inn - a.out), closing: a.closing }; });
  }

  /* ---------- custom export ---------- */
  var CUSTOM_COLS = { date: 'Date', description: 'Description', memo: 'Memo', amount: 'Amount', out: 'Money out', inn: 'Money in', balance: 'Balance', category: 'Category', ref: 'Reference', account: 'Account', type: 'Type' };
  // tpl: {cols:[keys], dateFormat:'ISO'|'MDY'|'DMY'|'DMONY', delimiter:','|';'|'\t', decimal:'.'|',', sign:'normal'|'reversed', header:true}
  function toCustomCSV(txns, tpl) {
    tpl = tpl || {};
    var cols = (tpl.cols && tpl.cols.length ? tpl.cols : ['date', 'description', 'amount']).filter(function (c) { return CUSTOM_COLS[c]; });
    var delim = tpl.delimiter || ',', dec = tpl.decimal || '.', MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function num(v) { if (v == null || v === '') return ''; var s = (+v).toFixed(2); return dec === ',' ? s.replace('.', ',') : s; }
    function dt(d) { if (tpl.dateFormat === 'DMONY') { var p = d.split('-'); return p[2] + '-' + MON[+p[1] - 1] + '-' + p[0]; } return fmtDate(d, tpl.dateFormat || 'ISO'); }
    function cell(v) { v = v == null ? '' : String(v); return v.indexOf(delim) >= 0 || /["\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    var rows = [];
    if (tpl.header !== false) rows.push(cols.map(function (c) { return CUSTOM_COLS[c]; }));
    txns.forEach(function (t) {
      var amt = tpl.sign === 'reversed' ? -t.amount : t.amount;
      rows.push(cols.map(function (c) {
        if (c === 'date') return dt(t.date);
        if (c === 'description') return t.description;
        if (c === 'memo') return t.memo || '';
        if (c === 'amount') return num(amt);
        if (c === 'out') return t.amount < 0 ? num(-t.amount) : '';
        if (c === 'inn') return t.amount >= 0 ? num(t.amount) : '';
        if (c === 'balance') return t.balance == null ? '' : num(t.balance);
        if (c === 'category') return t.category || categorize(t.description, t.amount);
        if (c === 'ref') return t.ref || '';
        if (c === 'account') return t.account || '';
        if (c === 'type') return t.amount < 0 ? 'Debit' : 'Credit';
        return '';
      }));
    });
    return rows.map(function (r) { return r.map(cell).join(delim); }).join('\r\n') + '\r\n';
  }

  /* ---------- tidy-up helpers ---------- */
  var CATS = [
    ['Income', /\b(payroll|salary|wages|direct dep|dividend|pension|neft cr|salary cr|hmrc|tax refund|interest (paid|payment|earned|credit)|bacs credit)\b/i, 1],
    ['Transfers', /\b(transfer|xfer|zelle|venmo|paypal|wise|revolut|faster payment|standing order|to savings|from savings|wire)\b/i, 0],
    ['Cash', /\b(atm|cash withdrawal|cash deposit|atw|cashpoint)\b/i, 0],
    ['Fees and interest', /\b(fee|fees|service charge|overdraft|interest charge|finance charge|late charge|commission|gst on|bank charges)\b/i, 0],
    ['Taxes', /\b(irs|hmrc|ato|cra|tax payment|vat|gst payment|tds|income tax)\b/i, 0],
    ['Rent and housing', /\b(rent|mortgage|landlord|housing|apts|apartments|council tax|property tax|hoa)\b/i, 0],
    ['Utilities and bills', /\b(electric|electricity|gas co|water|sewer|utility|utilities|broadband|internet|telecom|mobile|phone bill|verizon|comcast|vodafone|airtel|jio|bt group|energy|power co)\b/i, 0],
    ['Insurance', /\b(insurance|insur|premium|lic of india|geico|allstate|aviva|axa)\b/i, 0],
    ['Groceries', /\b(grocery|groceries|supermarket|mart|tesco|sainsbury|asda|aldi|lidl|walmart|kroger|safeway|costco|whole foods|trader joe|coles|woolworths|big bazaar|dmart)\b/i, 0],
    ['Eating out', /\b(restaurant|cafe|coffee|starbucks|mcdonald|kfc|pizza|burger|doordash|uber eats|deliveroo|swiggy|zomato|bar|pub|diner|bakery)\b/i, 0],
    ['Transport and fuel', /\b(fuel|petrol|gas station|shell|bp|chevron|exxon|uber|lyft|ola|taxi|train|rail|metro|tfl|bus|airline|airways|flight|parking|toll)\b/i, 0],
    ['Subscriptions and software', /\b(netflix|spotify|subscription|streaming|adobe|microsoft|google|apple\.com|amazon prime|dropbox|github|openai|membership)\b/i, 0],
    ['Health', /\b(pharmacy|chemist|hospital|clinic|dental|doctor|medical|cvs|walgreens|boots)\b/i, 0],
    ['Shopping', /\b(amazon|ebay|store|shop|retail|target|ikea|hardware|flipkart|myntra|mall|online store)\b/i, 0]
  ];
  function categorize(description, amount) {
    var d = String(description || '');
    for (var i = 0; i < CATS.length; i++) {
      if (CATS[i][2] && amount < 0) continue;
      if (CATS[i][1].test(d)) return CATS[i][0];
    }
    return amount >= 0 ? 'Other income' : 'Other spending';
  }
  // Strips card-processor noise so payee names are readable and match better in accounting software.
  function tidyDescription(s) {
    var t = clean(s);
    t = t.replace(/^(pos|card|debit card|credit card|visa|mastercard|checkcard|check card|recurring|contactless|online|web|pending)\s+(purchase|payment|transaction|debit|withdrawal)?\s*[-:*]?\s*/i, '');
    t = t.replace(/^(purchase|payment to|card payment to|payment|ach debit|ach credit|ach|dd|direct debit|pos debit|debit)\s*[-:*]?\s+/i, '');
    t = t.replace(/^\d{2}[\/-]\d{2}\s+/, '');
    t = t.replace(/\s[#*]?\d{6,}\b/g, '').replace(/\b[xX*]{4,}\d{2,6}\b/g, '').replace(/\s+(card|crd)\s*\d{4}\b/i, '');
    t = t.replace(/\s{2,}/g, ' ').replace(/^[\s\-*:]+|[\s\-*:]+$/g, '');
    return t || clean(s);
  }
  function sortByDate(txns) {
    return txns.map(function (t, i) { return [t, i]; }).sort(function (a, b) { return a[0].date < b[0].date ? -1 : a[0].date > b[0].date ? 1 : a[1] - b[1]; }).map(function (x) { return x[0]; });
  }
  // Drops rows that repeat an earlier row from a different file (overlapping statement periods).
  function removeDuplicates(txns) {
    var seen = {}, out = [], removed = 0;
    txns.forEach(function (t) {
      var k = t.date + '|' + t.amount.toFixed(2) + '|' + clean(t.description).toLowerCase() + '|' + (t.balance == null ? '' : t.balance.toFixed(2));
      if (seen[k] != null && seen[k] !== t._f) { removed++; return; }
      if (seen[k] == null) seen[k] = t._f == null ? -1 : t._f;
      out.push(t);
    });
    return { txns: out, removed: removed };
  }
  function summaryTables(txns) {
    var months = {}, cats = {};
    txns.forEach(function (t) {
      var m = t.date.slice(0, 7), c = t.category || categorize(t.description, t.amount);
      months[m] = months[m] || { inn: 0, out: 0, n: 0 };
      cats[c] = cats[c] || { inn: 0, out: 0, n: 0 };
      [months[m], cats[c]].forEach(function (o) { o.n++; if (t.amount >= 0) o.inn += t.amount; else o.out += -t.amount; });
    });
    return {
      months: Object.keys(months).sort().map(function (k) { return [k, months[k].n, round2(months[k].inn), round2(months[k].out), round2(months[k].inn - months[k].out)]; }),
      categories: Object.keys(cats).sort(function (a, b) { return (cats[b].out + cats[b].inn) - (cats[a].out + cats[a].inn); }).map(function (k) { return [k, cats[k].n, round2(cats[k].inn), round2(cats[k].out), round2(cats[k].inn - cats[k].out)]; })
    };
  }


  /* ---------- insights for the overview ---------- */
  // txns may carry .category, .transfer and .shown (display name). Transfers between the user's
  // own accounts are left out of every figure here.
  function insights(txns) {
    var real = txns.filter(function (t) { return !t.transfer; });
    var months = {}, cats = {}, payees = {}, inn = 0, out = 0;
    function key(t) { return tidyDescription(t.shown || t.description).toLowerCase().replace(/[#*]\s*\d+/g, '').replace(/\d{3,}/g, '').replace(/\s+/g, ' ').trim().split(' ').slice(0, 3).join(' '); }
    real.forEach(function (t) {
      var m = t.date.slice(0, 7), c = t.category || categorize(t.description, t.amount);
      months[m] = months[m] || { month: m, inn: 0, out: 0, n: 0 }; months[m].n++;
      if (t.amount >= 0) { inn += t.amount; months[m].inn += t.amount; }
      else {
        out -= t.amount; months[m].out -= t.amount;
        cats[c] = cats[c] || { name: c, total: 0, n: 0 }; cats[c].total -= t.amount; cats[c].n++;
        var k = key(t); if (!k) return;
        payees[k] = payees[k] || { name: (t.shown || tidyDescription(t.description)).replace(/\s+[#*]?\d{3,}\s*$/, ""), total: 0, n: 0, amounts: [], months: {} };
        payees[k].total -= t.amount; payees[k].n++; payees[k].amounts.push(-t.amount); payees[k].months[m] = 1;
      }
    });
    var monthList = Object.keys(months).sort().map(function (k) { var x = months[k]; return { month: k, inn: round2(x.inn), out: round2(x.out), net: round2(x.inn - x.out), n: x.n }; });
    var catList = Object.keys(cats).map(function (k) { return { name: k, total: round2(cats[k].total), n: cats[k].n, share: out ? cats[k].total / out : 0 }; }).sort(function (a, b) { return b.total - a.total; });
    var payList = Object.keys(payees).map(function (k) { return payees[k]; });
    var recurring = payList.filter(function (p) {
      if (p.n < 2 || Object.keys(p.months).length < 2) return false;
      var a = p.amounts.slice().sort(function (x, y) { return x - y; }), med = a[Math.floor(a.length / 2)];
      p.typical = round2(med);
      return a.every(function (v) { return Math.abs(v - med) <= Math.max(1, med * 0.15); });
    }).map(function (p) { return { name: p.name, n: p.n, typical: p.typical, total: round2(p.total) }; }).sort(function (a, b) { return b.typical - a.typical; }).slice(0, 8);
    var top = payList.map(function (p) { return { name: p.name, total: round2(p.total), n: p.n }; }).sort(function (a, b) { return b.total - a.total; }).slice(0, 6);
    function pick(list) { return list.slice(0, 5).map(function (t) { return { date: t.date, name: t.shown || t.description, amount: t.amount }; }); }
    var days = 1;
    if (real.length) { var d = real.map(function (t) { return t.date; }).sort(); days = Math.max(1, Math.round((Date.parse(d[d.length - 1]) - Date.parse(d[0])) / 86400000) + 1); }
    return {
      inn: round2(inn), out: round2(out), net: round2(inn - out), days: days, perDay: round2(out / days), count: real.length,
      months: monthList, categories: catList, payees: top, recurring: recurring,
      largestOut: pick(real.filter(function (t) { return t.amount < 0; }).sort(function (a, b) { return a.amount - b.amount; })),
      largestIn: pick(real.filter(function (t) { return t.amount > 0; }).sort(function (a, b) { return b.amount - a.amount; }))
    };
  }

  /* ---------- exports ---------- */
  function csvCell(v) { v = v == null ? '' : String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function fmtDate(isoDate, fmt) {
    var p = isoDate.split('-');
    if (fmt === 'DMY') return p[2] + '/' + p[1] + '/' + p[0];
    if (fmt === 'MDY') return p[1] + '/' + p[2] + '/' + p[0];
    return isoDate;
  }
  function toCSV(txns, variant, opts) {
    opts = opts || {};
    var df = opts.dateFormat || 'ISO', rows = [];
    if (variant === 'quickbooks') {          // QuickBooks Online 3-column
      rows.push(['Date', 'Description', 'Amount']);
      txns.forEach(function (t) { rows.push([fmtDate(t.date, df === 'ISO' ? 'MDY' : df), full(t), t.amount.toFixed(2)]); });
    } else if (variant === 'xero') {         // Xero precoded bank statement template
      rows.push(['*Date', '*Amount', 'Payee', 'Description', 'Reference', 'Check Number']);
      txns.forEach(function (t) { rows.push([fmtDate(t.date, df === 'ISO' ? 'DMY' : df), t.amount.toFixed(2), t.description, t.memo || '', t.ref || '', '']); });
    } else if (variant === 'ynab') {
      rows.push(['Date', 'Payee', 'Memo', 'Outflow', 'Inflow']);
      txns.forEach(function (t) { rows.push([fmtDate(t.date, df === 'ISO' ? 'MDY' : df), t.description, t.memo || '', t.amount < 0 ? (-t.amount).toFixed(2) : '', t.amount >= 0 ? t.amount.toFixed(2) : '']); });
    } else {
      var hasBal = txns.some(function (t) { return t.balance != null; });
      var head = ['Date', 'Description', 'Amount', 'Money out', 'Money in'];
      if (hasBal) head.push('Balance');
      var hasAcct = txns.some(function (t) { return t.account; });
      head.push('Category', 'Reference'); if (hasAcct) head.push('Account');
      rows.push(head);
      txns.forEach(function (t) {
        var r = [fmtDate(t.date, df), full(t), t.amount.toFixed(2), t.amount < 0 ? (-t.amount).toFixed(2) : '', t.amount >= 0 ? t.amount.toFixed(2) : ''];
        if (hasBal) r.push(t.balance == null ? '' : t.balance.toFixed(2));
        r.push(t.category || categorize(t.description, t.amount), t.ref || ''); if (hasAcct) r.push(t.account || '');
        rows.push(r);
      });
    }
    return rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }
  function full(t) { return t.memo ? t.description + ' - ' + t.memo : t.description; }

  function ofxEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }
  // kind: 'qbo' | 'qfx' | 'ofx'
  function toOFX(txns, opts) {
    opts = opts || {};
    var kind = opts.kind || 'qbo', cc = opts.acctType === 'CREDITCARD';
    var cur = (opts.currency || 'USD').toUpperCase().slice(0, 3);
    var acct = (opts.acctId || '0000000001').replace(/[^\w-]/g, '').slice(0, 22) || '0000000001';
    var bankId = (opts.bankId || '123456789').replace(/\D/g, '').slice(0, 9) || '123456789';
    var bid = String(opts.intuBid || '3000').replace(/\D/g, '') || '3000';
    var org = ofxEsc(opts.org || 'Bank').slice(0, 32) || 'Bank';
    var dates = txns.map(function (t) { return t.date; }).sort();
    var now = new Date(), stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + '120000';
    function dt(isoDate) { return isoDate.replace(/-/g, '') + '120000'; }
    var L = [];
    L.push('OFXHEADER:100', 'DATA:OFXSGML', 'VERSION:102', 'SECURITY:NONE', 'ENCODING:USASCII', 'CHARSET:1252', 'COMPRESSION:NONE', 'OLDFILEUID:NONE', 'NEWFILEUID:NONE', '');
    L.push('<OFX>', '<SIGNONMSGSRSV1>', '<SONRS>', '<STATUS>', '<CODE>0', '<SEVERITY>INFO', '</STATUS>', '<DTSERVER>' + stamp, '<LANGUAGE>ENG');
    if (kind !== 'ofx') L.push('<FI>', '<ORG>' + org, '<FID>' + bid, '</FI>', '<INTU.BID>' + bid);
    L.push('</SONRS>', '</SIGNONMSGSRSV1>');
    L.push(cc ? '<CREDITCARDMSGSRSV1>' : '<BANKMSGSRSV1>', cc ? '<CCSTMTTRNRS>' : '<STMTTRNRS>', '<TRNUID>1', '<STATUS>', '<CODE>0', '<SEVERITY>INFO', '</STATUS>', cc ? '<CCSTMTRS>' : '<STMTRS>', '<CURDEF>' + cur);
    if (cc) L.push('<CCACCTFROM>', '<ACCTID>' + acct, '</CCACCTFROM>');
    else L.push('<BANKACCTFROM>', '<BANKID>' + bankId, '<ACCTID>' + acct, '<ACCTTYPE>' + (opts.acctType === 'SAVINGS' ? 'SAVINGS' : 'CHECKING'), '</BANKACCTFROM>');
    L.push('<BANKTRANLIST>', '<DTSTART>' + dt(dates[0] || '2000-01-01'), '<DTEND>' + dt(dates[dates.length - 1] || '2000-01-01'));
    var seen = {};
    txns.forEach(function (t) {
      var name = ofxEsc(t.description) || 'Transaction';
      var memo = ofxEsc(t.memo || (name.length > 32 ? name : ''));
      var id = t.date.replace(/-/g, '') + hash(t.date + '|' + t.amount.toFixed(2) + '|' + name + '|' + (t.ref || ''));
      seen[id] = (seen[id] || 0) + 1;
      if (seen[id] > 1) id += '-' + seen[id];
      var isCheck = t.ref && /^\d{1,8}$/.test(t.ref) && t.amount < 0;
      L.push('<STMTTRN>', '<TRNTYPE>' + (isCheck ? 'CHECK' : t.amount < 0 ? 'DEBIT' : 'CREDIT'), '<DTPOSTED>' + dt(t.date), '<TRNAMT>' + t.amount.toFixed(2), '<FITID>' + id);
      if (isCheck) L.push('<CHECKNUM>' + t.ref);
      L.push('<NAME>' + name.slice(0, 32));
      if (memo) L.push('<MEMO>' + memo.slice(0, 255));
      L.push('</STMTTRN>');
    });
    L.push('</BANKTRANLIST>');
    var lastBal = null;
    for (var i = txns.length - 1; i >= 0; i--) if (txns[i].balance != null && txns[i].date === dates[dates.length - 1]) { lastBal = txns[i].balance; break; }
    if (lastBal == null && opts.closingBalance != null) lastBal = opts.closingBalance;
    L.push('<LEDGERBAL>', '<BALAMT>' + (lastBal == null ? 0 : lastBal).toFixed(2), '<DTASOF>' + dt(dates[dates.length - 1] || '2000-01-01'), '</LEDGERBAL>');
    L.push(cc ? '</CCSTMTRS>' : '</STMTRS>', cc ? '</CCSTMTTRNRS>' : '</STMTTRNRS>', cc ? '</CREDITCARDMSGSRSV1>' : '</BANKMSGSRSV1>', '</OFX>');
    return L.join('\r\n') + '\r\n';
  }
  function toQIF(txns, opts) {
    opts = opts || {};
    var L = ['!Type:' + (opts.acctType === 'CREDITCARD' ? 'CCard' : 'Bank')];
    txns.forEach(function (t) {
      L.push('D' + fmtDate(t.date, opts.dateFormat === 'DMY' ? 'DMY' : 'MDY'), 'T' + t.amount.toFixed(2));
      if (t.ref) L.push('N' + t.ref);
      L.push('P' + clean(t.description).replace(/\^/g, ' '));
      if (t.memo) L.push('M' + clean(t.memo));
      L.push('^');
    });
    return L.join('\r\n') + '\r\n';
  }
  function xmlEsc(s) { return String(s == null ? '' : s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function colName(i) { var s = ''; i++; while (i > 0) { var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; }
  function toXLSX(txns, fflate, opts) {
    opts = opts || {};
    var hasBal = txns.some(function (t) { return t.balance != null; });
    var head = ['Date', 'Description', 'Amount', 'Money out', 'Money in'];
    if (hasBal) head.push('Balance');
    var hasAcct = txns.some(function (t) { return t.account; });
    head.push('Category', 'Reference'); if (hasAcct) head.push('Account');
    function serial(isoDate) { var p = isoDate.split('-'); return Math.round((Date.UTC(+p[0], +p[1] - 1, +p[2]) - Date.UTC(1899, 11, 30)) / 86400000); }
    var rowsXml = '<row r="1">' + head.map(function (h, i) { return '<c r="' + colName(i) + '1" t="inlineStr" s="1"><is><t>' + xmlEsc(h) + '</t></is></c>'; }).join('') + '</row>';
    txns.forEach(function (t, idx) {
      var r = idx + 2, c = 0, cells = '';
      function num(v, s) { if (v !== '' && v != null) cells += '<c r="' + colName(c) + r + '" s="' + s + '"><v>' + v + '</v></c>'; c++; }
      function str(v) { if (v) cells += '<c r="' + colName(c) + r + '" t="inlineStr"><is><t xml:space="preserve">' + xmlEsc(v) + '</t></is></c>'; c++; }
      num(serial(t.date), 2); str(full(t)); num(t.amount, 3); num(t.amount < 0 ? -t.amount : '', 3); num(t.amount >= 0 ? t.amount : '', 3);
      if (hasBal) num(t.balance, 3);
      str(t.category || categorize(t.description, t.amount)); str(t.ref || ''); if (hasAcct) str(t.account || '');
      rowsXml += '<row r="' + r + '">' + cells + '</row>';
    });
    var widths = [12, 48, 14, 14, 14]; if (hasBal) widths.push(14); widths.push(24, 16); if (hasAcct) widths.push(22);
    var sumXml = '';
    if (opts.summary) {
      var st = summaryTables(txns), rn = 0;
      var srow = function (vals, bold) {
        rn++;
        sumXml += '<row r="' + rn + '">' + vals.map(function (v, i) {
          if (v === '' || v == null) return '';
          return typeof v === 'number' ? '<c r="' + colName(i) + rn + '" s="' + (i === 1 ? 0 : 3) + '"><v>' + v + '</v></c>' : '<c r="' + colName(i) + rn + '" t="inlineStr"' + (bold ? ' s="1"' : '') + '><is><t>' + xmlEsc(v) + '</t></is></c>';
        }).join('') + '</row>';
      };
      srow(['By month', 'Transactions', 'Money in', 'Money out', 'Net'], true);
      st.months.forEach(function (m) { srow(m); });
      srow([]); srow(['By category', 'Transactions', 'Money in', 'Money out', 'Net'], true);
      st.categories.forEach(function (c) { srow(c); });
      if (hasAcct) {
        var accts = accountSummary(txns), tot = { n: 0, inn: 0, out: 0, tIn: 0, tOut: 0, closing: 0, hasClose: true };
        srow([]); srow(['By account', 'Transactions', 'Money in', 'Money out', 'Net', 'Transfers in', 'Transfers out', 'Closing balance'], true);
        accts.forEach(function (a) {
          srow([a.account, a.n, a.inn, a.out, a.net, a.tIn, a.tOut, a.closing == null ? '' : a.closing]);
          tot.n += a.n; tot.inn += a.inn; tot.out += a.out; tot.tIn += a.tIn; tot.tOut += a.tOut; if (a.closing == null) tot.hasClose = false; else tot.closing += a.closing;
        });
        srow(['All accounts (transfers excluded)', tot.n, round2(tot.inn), round2(tot.out), round2(tot.inn - tot.out), round2(tot.tIn), round2(tot.tOut), tot.hasClose ? round2(tot.closing) : ''], true);
      }
    }
    var cols = '<cols>' + widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>';
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    var files = {
      '[Content_Types].xml': X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + (sumXml ? '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' : '') + '</Types>',
      '_rels/.rels': X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml': X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Transactions" sheetId="1" r:id="rId1"/>' + (sumXml ? '<sheet name="Summary" sheetId="2" r:id="rId3"/>' : '') + '</sheets></workbook>',
      'xl/_rels/workbook.xml.rels': X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' + (sumXml ? '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>' : '') + '</Relationships>',
      'xl/styles.xml': X + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>',
      'xl/worksheets/sheet1.xml': X + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' + cols + '<sheetData>' + rowsXml + '</sheetData></worksheet>'
    };
    if (sumXml) files['xl/worksheets/sheet2.xml'] = X + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="34" customWidth="1"/><col min="2" max="8" width="16" customWidth="1"/></cols><sheetData>' + sumXml + '</sheetData></worksheet>';
    var zipIn = {};
    Object.keys(files).forEach(function (k) { zipIn[k] = fflate.strToU8(files[k]); });
    return fflate.zipSync(zipIn, { level: 6 });
  }

  function summarize(txns) {
    var inn = 0, out = 0, dates = txns.map(function (t) { return t.date; }).sort();
    txns.forEach(function (t) { if (t.amount >= 0) inn += t.amount; else out += -t.amount; });
    return { count: txns.length, from: dates[0] || null, to: dates[dates.length - 1] || null, moneyIn: round2(inn), moneyOut: round2(out), net: round2(inn - out) };
  }

  return {
    parseAmount: parseAmount, parseAmountEx: parseAmountEx, parseDate: parseDate, detectDateOrder: detectDateOrder,
    parseCSV: parseCSV, sniffDelimiter: sniffDelimiter, analyzeTable: analyzeTable, structureReport: structureReport, buildTransactions: buildTransactions,
    parseOFX: parseOFX, parseQIF: parseQIF, parseXLSX: parseXLSX,
    linesFromItems: linesFromItems, extractFromPdfItems: extractFromPdfItems, reconcile: reconcile,
    toCSV: toCSV, toOFX: toOFX, toQIF: toQIF, toXLSX: toXLSX, summarize: summarize, fmtDate: fmtDate,
    statementProof: statementProof, applyRules: applyRules, matchTransfers: matchTransfers, accountSummary: accountSummary, insights: insights, toCustomCSV: toCustomCSV, CUSTOM_COLS: CUSTOM_COLS,
    verifyRows: verifyRows, fixOcrToken: fixOcrToken, itemsFromOcrWords: itemsFromOcrWords, skewFromLines: skewFromLines, skewFromWords: skewFromWords,
    categorize: categorize, tidyDescription: tidyDescription, sortByDate: sortByDate, removeDuplicates: removeDuplicates, summaryTables: summaryTables
  };
});

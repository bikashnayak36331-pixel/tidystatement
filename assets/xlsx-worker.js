/* Reads spreadsheet files that are not plain .xlsx (old .xls, .xlsb, XML Spreadsheet) in a worker,
   so the parsing library stays isolated from the page. Nothing here touches the network. */
importScripts('vendor/xlsx.full.min.js');
self.onmessage = function (e) {
  try {
    var wb = XLSX.read(new Uint8Array(e.data), { type: 'array', cellDates: true, cellText: true });
    var best = [], pad = function (n) { return (n < 10 ? '0' : '') + n; };
    wb.SheetNames.forEach(function (name) {
      var rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: true, defval: '', blankrows: false });
      if (rows.length > best.length) best = rows;
    });
    var out = best.map(function (r) {
      return r.map(function (v) {
        if (v instanceof Date) { var d = new Date(v.getTime() + 43200000); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
        if (typeof v === 'number') return String(Math.round(v * 1e6) / 1e6);
        return String(v == null ? '' : v).trim();
      });
    }).filter(function (r) { return r.some(function (c) { return c !== ''; }); });
    self.postMessage({ rows: out });
  } catch (err) {
    self.postMessage({ error: String((err && err.message) || err) });
  }
};

/* LISTING STUDIO ROW (30 Dec 2026). The portal sends one research row of a new listing: 22 values in the order of the
   tab "CPC New Listing Critera" of the owner's own Central sheet. The accounts' tabs do not all have the same columns
   (three carry "Listing Update" first, one has no peak-months column), so every value is placed by its column's HEADING,
   never by its position. A value whose heading the tab does not have is left out. An empty value never clears a cell.
   The row is found again by the note "studio <file>" on its date cell; otherwise it is added under the last filled row.
   body: {sheet, tab, file, row} -> {row, added, placed, skipped} */
var LS_COLS = [
  ['date', /^date\b/i], ['item', /item\s*id/i], ['link', /competitor\s*link/i], ['sellers', /total\s*seller/i], ['peak', /peak\s*month/i],
  ['mains', /5\s*main\s*keyword/i], ['results', /search\s*result/i], ['str', /sell\s*through/i], ['avg30', /average\s*price.*30/i], ['avg90', /average\s*price.*90/i],
  ['sold1', /sold\s*history\s*1\s*day/i], ['sold7', /sold\s*history\s*7\s*day/i], ['title', /main\s*listing\s*title/i], ['imgrule', /image\s*cri/i], ['img1', /product\s*main\s*image/i],
  ['img23', /360/i], ['vidimg', /video\s*creation/i], ['video', /20\s*second/i], ['script', /video\s*script/i], ['vars', /variation/i],
  ['rest', /suggested\s*keyword/i], ['checked', /check\s*through/i]
];
function lsColsOf_(head) {
  var h = head.map(function (x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim(); }), at = {}, used = {};
  LS_COLS.forEach(function (c) { for (var i = 0; i < h.length; i++) { if (!used[i] && h[i] && c[1].test(h[i])) { at[c[0]] = i; used[i] = 1; break; } } });
  /* two columns carry no heading on some tabs: the date stands just left of Item ID, the number of sellers just right of Competitor Link */
  if (at.date == null && at.item > 0 && !h[at.item - 1] && !used[at.item - 1]) { at.date = at.item - 1; used[at.date] = 1; }
  if (at.sellers == null && at.link != null && at.link + 1 < h.length && !h[at.link + 1] && !used[at.link + 1]) { at.sellers = at.link + 1; }
  return at;
}
function lsCell_(v) { var s = String(v == null ? '' : v); return /^[=+]/.test(s) ? "'" + s : s; }
function lsRow_(body) {
  var id = String(body.sheet || ''), file = String(body.file || ''), row = body.row;
  if (!/^[A-Za-z0-9_-]{30,60}$/.test(id) || !/^[A-Za-z0-9_-]{4,40}$/.test(file) || !Array.isArray(row) || row.length !== LS_COLS.length) { throw new Error('lsrow: sheet, file and a row of ' + LS_COLS.length + ' values are needed'); }
  var sh = SpreadsheetApp.openById(id).getSheetByName(String(body.tab || 'CPC New Listing Critera'));
  if (!sh) { throw new Error('lsrow: the tab "' + (body.tab || 'CPC New Listing Critera') + '" is not in that sheet'); }
  var wide = Math.max(1, sh.getLastColumn()), at = lsColsOf_(sh.getRange(1, 1, 1, wide).getValues()[0]);
  if (at.item == null || at.title == null || at.mains == null) { throw new Error('lsrow: the headings Item ID, 5 Main Keywords and Main Listing Title were not found in row 1'); }
  var anchor = at.date != null ? at.date : at.item, last = Math.max(1, sh.getLastRow()), mark = 'studio ' + file, r = 0, added = false;
  if (last > 1) { var notes = sh.getRange(2, anchor + 1, last - 1, 1).getNotes(); for (var i = 0; i < notes.length; i++) { if (String(notes[i][0]).trim() === mark) { r = i + 2; break; } } }
  if (!r) {                                   /* under the last row that carries a real entry in one of the row's own columns */
    var keys = ['item', 'link', 'mains', 'title'].filter(function (k) { return at[k] != null; }), end = 1;
    if (last > 1) { keys.forEach(function (k) { var v = sh.getRange(2, at[k] + 1, last - 1, 1).getValues(); for (var j = v.length - 1; j >= 0; j--) { if (String(v[j][0]).trim()) { end = Math.max(end, j + 2); break; } } }); }
    r = end + 1; added = true;
  }
  var placed = [], skipped = [];
  LS_COLS.forEach(function (c, i) {
    var v = row[i] == null ? '' : String(row[i]); if (!v) { return; }
    if (at[c[0]] == null) { skipped.push(c[0]); return; }
    sh.getRange(r, at[c[0]] + 1).setValue(lsCell_(v)); placed.push(c[0]);
  });
  sh.getRange(r, anchor + 1).setNote(mark);
  return { row: r, added: added, placed: placed.length, skipped: skipped };
}

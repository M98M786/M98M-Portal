/* ==================================================================================== 17 Dec 2026 (owner) —
 * THE BOOKS' REFUNDS. The morning rebuild writes every Sales Analysis book with Returns = 0.00, so profit reads
 * too high. This job puts the truth back, and puts it back again after every rebuild:
 *   · Returns (U): the exact money eBay took (Finances), on the day the ORDER was placed. Never a cancellation.
 *   · a sale cancelled after its day was closed leaves Sold, fees and AliExpress cost.
 *   · AliExpress refunds (the team's "M98M Aliexpress Refunds Sheet") are added to that eBay order's own day.
 *   · Monthly Sheet, the Dashboard and the saved Overall Reports follow the day tabs.
 * The Engine decides (booksRefundFeed); this file only writes, checks what it wrote, and reports (booksRefundPut).
 * Modes live in the Engine: off · backup (copies only) · dry (reads and reports, writes nothing) · test (writes into a
 * copy made for the purpose, never the portal) · apply.
 * Trigger: booksRefundTick, every 5 minutes from HEAD; each book is looked at about once an hour. */
/* the team's AliExpress refunds sheet: its id is kept in the Engine (books_refund_alisheet), not in this public file */
const BR_ALI_TABS = { 'azhar bhai': 'Azhar Bhai', 'azhar abrt': 'AZHAR ABRT', 'abrt': 'AZHAR ABRT', 'amna saif': 'Amna Baji', 'amna baji': 'Amna Baji',
  'saif bhai': 'Saif Bhai', 'hafiza sadia': 'HAFIZA BHAJI', 'hafiza bhaji': 'HAFIZA BHAJI', 'sir hasib': 'Sir Hasib', 'rabia masood': 'Rabia Masood', 'yaseen bhai': 'Yaseen Bhai' };
const BR_ROLL_BOOKS = ['Azhar Bhai'];            // books whose Dashboard the morning rebuild does not move to the new month
const BR_RECOVERY_TAB = 'AliExpress Refund Recovery';
const BR_ALI_HEAD = 'AliExpress Refund';
const BR_LIMIT_MS = 250000;

function brN_(v) { if (typeof v === 'number') return isFinite(v) ? v : 0; const n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; }
function br2_(v) { return Math.round((Number(v) || 0) * 100) / 100; }
function brNear_(a, b, tol) { return Math.abs((Number(a) || 0) - (Number(b) || 0)) <= (tol || 0.011); }
function brNorm_(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function brWrites_(mode) { return mode === 'apply' || mode === 'test'; }
function brMonthName_(ym) { return shMonths_()[Number(String(ym).slice(5, 7)) - 1]; }
/* the Engine, with two more tries: a busy minute there must not cost a whole book */
function brPost_(action, payload) {
  for (let i = 0; ; i++) { try { return enginePost_(action, payload); } catch (e) { if (i >= 2) throw e; Utilities.sleep(4000 * (i + 1)); } }
}
function brLog_(account, kind, body) { try { brPost_('booksRefundPut', { account: account, kind: kind, log: body }); } catch (e) {} }

/* ---------- the tick ---------- */
function booksRefundTick() {
  const props = PropertiesService.getScriptProperties();
  if (Date.now() - Number(props.getProperty('BOOKS_RF_BUSY') || 0) < 7 * 60000) return 'busy';
  props.setProperty('BOOKS_RF_BUSY', String(Date.now()));
  const t0 = Date.now();
  try {
    const cfg = brPost_('booksRefundMode', {});
    if (cfg.mode === 'off') return 'off';
    if (cfg.mode !== 'dry' && !bridgeWriteEnabled_()) return 'sheet writes are OFF';
    let books = truthMoneyBooks_();
    if (cfg.only && cfg.only.length) books = books.filter(function (b) { return cfg.only.indexOf(b.account) >= 0; });
    if (cfg.mode === 'backup') return brBackup_(books, props, cfg.ali_sheet);
    if (cfg.mode === 'test') books = books.filter(function () { return cfg.only && cfg.only.length; }).map(function (b) { return { account: b.account, id: brTestCopy_(b, props) }; });
    let seen = {};
    try { seen = JSON.parse(props.getProperty('BOOKS_RF_SEEN') || '{}') || {}; } catch (e) { seen = {}; }
    if (seen.gen !== cfg.gen) seen = { gen: cfg.gen };                  // the Engine asked for a fresh look at every book
    books.sort(function (a, b) { return (seen[a.account + cfg.mode] || 0) - (seen[b.account + cfg.mode] || 0); });
    if (cfg.ali_sheet && Date.now() - Number(seen['ali' + cfg.mode] || 0) > 50 * 60000) {
      try { brReadAli_(cfg.ali_sheet, cfg.mode); seen['ali' + cfg.mode] = Date.now(); } catch (e) { brLog_('', 'error', 'AliExpress sheet: ' + String(e && e.stack || e).slice(0, 600)); }
    }
    const out = [];
    for (let i = 0; i < books.length; i++) {
      const b = books[i];
      if (Date.now() - t0 > BR_LIMIT_MS - 60000) break;
      const last = Number(seen[b.account + cfg.mode] || 0);
      if (Date.now() - last < 50 * 60000 && !(cfg.mode === 'apply' && Date.now() - last > 8 * 60000 && brTouched_(b.id, last))) continue;
      let r;
      try { r = brBook_(b, cfg.mode, t0); } catch (e) { r = { done: false, error: String(e && e.stack || e).slice(0, 1500) }; brLog_(b.account, 'error', r.error); seen[b.account + cfg.mode] = Date.now() - 40 * 60000; }
      if (r.done) seen[b.account + cfg.mode] = Date.now();
      out.push(b.account + ': ' + (r.error ? 'ERROR' : r.days + ' day(s)' + (r.done ? '' : ', more to do')));
      props.setProperty('BOOKS_RF_SEEN', JSON.stringify(seen));
    }
    props.setProperty('BOOKS_RF_SEEN', JSON.stringify(seen));
    return out.join(' · ') || 'nothing due';
  } catch (e) {
    brLog_('', 'error', String(e && e.stack || e).slice(0, 1500));
    return 'error';
  } finally { props.deleteProperty('BOOKS_RF_BUSY'); }
}
/* somebody wrote in the book after our last pass (the morning machine puts Returns back to 0.00) and has been quiet for two minutes */
function brTouched_(id, last) {
  try { const u = DriveApp.getFileById(id).getLastUpdated().getTime(); return u > last + 60000 && Date.now() - u > 2 * 60000; } catch (e) { return false; }
}
function installBooksRefundTrigger_() {
  if (ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'booksRefundTick'; })) return 'already';
  ScriptApp.newTrigger('booksRefundTick').timeBased().everyMinutes(5).create();
  return 'installed';
}
/* called by the order-book mirror, whose 15-minute trigger already runs the saved code */
function booksRefundEnsureTrigger_() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('BOOKS_RF_TRIGGER') === '1') return;
  const r = installBooksRefundTrigger_();
  props.setProperty('BOOKS_RF_TRIGGER', '1');
  brLog_('', 'trigger', r);
}
function brTestCopy_(b, props) {
  const k = 'BOOKS_RF_TEST_' + b.account; let id = props.getProperty(k);
  if (!id) { const c = DriveApp.getFileById(b.id).makeCopy('TEST COPY refunds - ' + b.account); id = c.getId(); props.setProperty(k, id); brLog_(b.account, 'test', JSON.stringify({ id: id })); }
  return id;
}
function brBackup_(books, props, aliSheet) {
  let done = {};
  try { done = JSON.parse(props.getProperty('BOOKS_RF_BACKUP') || '{}') || {}; } catch (e) { done = {}; }
  const stamp = Utilities.formatDate(new Date(), 'Europe/London', 'd MMM yyyy HH:mm');
  books.concat(aliSheet ? [{ account: 'AliExpress refunds', id: aliSheet }] : []).forEach(function (b) {
    if (done[b.account]) return;
    try {
      const f = DriveApp.getFileById(b.id), c = f.makeCopy('BACKUP ' + stamp + ' before refunds - ' + f.getName());
      done[b.account] = c.getId();
      props.setProperty('BOOKS_RF_BACKUP', JSON.stringify(done));
      brLog_(b.account, 'backup', JSON.stringify({ id: c.getId(), name: c.getName() }));
    } catch (e) { brLog_(b.account, 'error', 'backup: ' + String(e && e.message || e).slice(0, 400)); }
  });
  return 'backed up ' + Object.keys(done).length;
}

/* ---------- the team's AliExpress refunds sheet ---------- */
function brReadAli_(id, mode) {
  const ss = SpreadsheetApp.openById(id);
  let sheets = ss.getSheets();
  const acctOf = function (sh) { return BR_ALI_TABS[brNorm_(sh.getName())] || ''; };
  if (mode === 'apply' && !sheets.some(function (s) { return acctOf(s) === 'AZHAR ABRT'; })) {
    const src = sheets.filter(function (s) { return acctOf(s) === 'Azhar Bhai'; })[0];
    if (src) {
      const ns = src.copyTo(ss); ns.setName('Azhar ABRT');
      if (ns.getMaxRows() > 1) ns.getRange(2, 1, ns.getMaxRows() - 1, ns.getMaxColumns()).clearContent();
      ss.setActiveSheet(ns); ss.moveActiveSheet(src.getIndex() + 1);
      SpreadsheetApp.flush();
      brLog_('AZHAR ABRT', 'ali', 'tab "Azhar ABRT" added to the AliExpress refunds sheet');
      sheets = ss.getSheets();
    }
  }
  const sum = {};
  sheets.forEach(function (sh) {
    const a = acctOf(sh); if (!a) return;
    const lr = sh.getLastRow(), lc = sh.getLastColumn(), rows = [];
    if (lr > 1 && lc > 0) {
      const v = sh.getRange(1, 1, lr, lc).getValues(), d = sh.getRange(1, 1, lr, lc).getDisplayValues();
      const h = v[0].map(brNorm_);
      const iD = h.indexOf('date'), iE = h.indexOf('ebay order number'), iA = h.indexOf('aliexpress order number'), iR = h.indexOf('refund amount');
      if (iR < 0 || iE < 0) { brLog_(a, 'error', 'AliExpress sheet headers changed: ' + h.join(' | ')); return; }
      for (let r = 1; r < v.length; r++) {
        const e = (String(d[r][iE]).match(/\d{2}-\d{5}-\d{5}/) || [''])[0], ali = iA >= 0 ? String(truthCellText_(v[r][iA])).replace(/[^0-9]/g, '') : '', amt = br2_(brN_(v[r][iR]));
        if (!e && !ali && !amt) continue;
        const dt = iD >= 0 ? v[r][iD] : '';
        rows.push({ row: r + 1, date: dt instanceof Date ? Utilities.formatDate(dt, ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd') : ((shDateCellDays_(dt) || [])[0] || ''), ebay: e, ali: ali, amount: amt });
      }
    }
    brPost_('booksAliRefunds', { account: a, rows: rows });
    sum[a] = rows.length;
  });
  const k = JSON.stringify(sum), props = PropertiesService.getScriptProperties();
  if (props.getProperty('BOOKS_RF_ALI') !== k) { props.setProperty('BOOKS_RF_ALI', k); brLog_('', 'ali', 'rows read: ' + k); }
}

/* ---------- one book ---------- */
function brBook_(b, mode, t0) {
  const feed = brPost_('booksRefundFeed', { account: b.account });
  const ss = SpreadsheetApp.openById(b.id);
  const tabs = {};
  ss.getSheets().forEach(function (sh) {
    const d = /^\d{1,2}(st|nd|rd|th) [A-Za-z]+ \d{4}$/.test(sh.getName().trim()) ? shDateCellDays_(sh.getName().trim()) : [];
    if (d.length === 1 && d[0] >= feed.from) tabs[d[0]] = sh;
  });
  const M = brMonthlyRead_(ss);
  const todo = [], noTab = [];
  Object.keys(feed.days).sort().forEach(function (k) {
    const f = feed.days[k];
    if (!tabs[k] && (f.refunds.length || f.ali.length)) noTab.push({ day: k, refunds: f.refunds, ali: f.ali });
  });
  Object.keys(tabs).sort().forEach(function (k) {
    const st = feed.state[k], f = feed.days[k] || brEmptyDay_(), m = M.byDay[k];
    const fits = st && st.mode === mode && st.gt && st.hash === String(f.h || '0');
    const monthlyOk = mode === 'dry' || !m || (fits && brNear_(m.sold, st.gt.B, 0.02) && brNear_(m.t, st.gt.T, 0.02) && brNear_(m.u, st.gt.U, 0.02) && brNear_(m.v, st.gt.V, 0.02));
    if (!fits || !monthlyOk) todo.push(k);
  });
  const res = [], log = { mode: mode, changed: [], problems: [] };
  let i = 0;
  for (; i < todo.length; i++) {
    if (Date.now() - t0 > BR_LIMIT_MS - 45000) break;
    const k = todo[i], was = feed.state[k] && feed.state[k].gt;
    const r = brDay_(tabs[k], k, feed.days[k] || brEmptyDay_(), mode);
    feed.state[k] = { gt: r.gt, mode: mode, hash: r.hash };
    res.push(r);
    if (r.changed) {
      log.changed.push([k, r.changed]);
    }
    /* the portal re-reads only the last four days by itself: a day whose totals moved later (ad fees settling) goes across here */
    if (mode === 'apply' && (r.changed || !was || !r.gt || !['B', 'T', 'U', 'V'].every(function (c) { return brNear_(was[c], r.gt[c], 0.004); }))) truthPushTab_(ss, b.id, b.account, tabs[k].getName(), k);
    if (r.problems.length) log.problems.push([k, r.problems]);
    if (res.length >= 25) { brPost_('booksRefundPut', { account: b.account, days: res.splice(0, res.length) }); }
  }
  if (res.length) brPost_('booksRefundPut', { account: b.account, days: res });
  const done = i >= todo.length;
  if (done) {
    log.noTab = noTab;
    log.monthly = brMonthlyWrite_(M, feed, mode);
    log.dash = brDashboards_(b, ss, M, feed, mode, todo);
    if (brWrites_(mode)) log.recovery = brRecovery_(ss, b.account, feed.ali, mode);
  }
  log.todo = todo.length; log.did = i; log.sec = Math.round((Date.now() - t0) / 1000);
  if (todo.length || log.monthly || (log.dash && log.dash.length) || log.recovery) brLog_(b.account, 'run', JSON.stringify(log));
  return { days: i, done: done };
}
function brEmptyDay_() { return { total: { s: 0, q: 0, n: 0, f: 0 }, refunds: [], cancels: [], ali: [], items: {}, h: '0' }; }

/* ---------- one day tab ---------- */
function brDay_(sh, day, f, mode) {
  const out = { day: day, tab: sh.getName(), mode: mode, hash: String(f.h || '0'), problems: [], changed: '' };
  const lr = sh.getLastRow(), lc = sh.getLastColumn();
  const v = sh.getRange(1, 1, lr, Math.max(lc, 22)).getValues();
  const head = v[0].map(function (h) { return String(h).trim(); });
  const C = { A: head.indexOf('Item Title'), B: head.indexOf('Total Sales/Sold For'), D: head.indexOf('Final Value Fee-eBay'), E: head.indexOf('Regulatory Fee-eBay'), F: head.indexOf('Final Value+Regulatory incl VAT'),
    H: head.indexOf('eBay Order Earning'), I: head.indexOf('Total AliExpress Cost incl VAT'), K: head.indexOf('Qty Via Promoting'), L: head.indexOf('Priority Fees Dashboard'), N: head.indexOf('Total Priority incl VAT'),
    O: head.indexOf('Qty Sold Via General'), P: head.indexOf('General Fees incl VAT'), T: head.indexOf('Raw Profit'), U: head.indexOf('Returns'), V: head.indexOf('Actual Profit'), W: head.indexOf(BR_ALI_HEAD) };
  let gr = -1;
  for (let r = v.length - 1; r > 0; r--) if (/^GRAND TOTAL/i.test(String(v[r][0]).trim())) { gr = r; break; }
  if (gr < 1 || ['A', 'B', 'D', 'E', 'F', 'H', 'I', 'K', 'L', 'N', 'O', 'P', 'T', 'U', 'V'].some(function (k) { return C[k] < 0; })) { out.problems.push('layout not recognised, left alone'); out.gt = null; return out; }
  const read = function (vv) {
    const g = {}; ['B', 'H', 'I', 'N', 'P', 'T', 'U', 'V', 'K', 'O'].forEach(function (k) { g[k] = br2_(brN_(vv[gr][C[k]])); });
    const w = C.W >= 0 ? C.W : -1; g.W = w >= 0 ? br2_(brN_(vv[gr][w])) : 0;
    const rows = [];
    for (let r = 1; r < gr; r++) { if (String(vv[r][0]).trim() === '') continue; rows.push([String(vv[r][0]), brN_(vv[r][C.K]) + brN_(vv[r][C.O]), br2_(brN_(vv[r][C.B])), Math.round(brN_(vv[r][C.V]) * 1e4) / 1e4, Math.round((brN_(vv[r][C.N]) + 1.2 * brN_(vv[r][C.P])) * 1e4) / 1e4, br2_(brN_(vv[r][C.U]))]); }
    return { gt: g, rows: rows };
  };
  const before = read(v); out.before = before;

  /* the item rows, and which row each refunded or cancelled item is */
  const R = [];
  for (let r = 1; r < gr; r++) { if (String(v[r][0]).trim() === '') continue; R.push({ r: r, n: brNorm_(v[r][0]), B: brN_(v[r][C.B]), q: brN_(v[r][C.K]) + brN_(v[r][C.O]) }); }
  const cancBy = {}; f.cancels.forEach(function (c) { (cancBy[c.i] = cancBy[c.i] || []).push(c); });
  const rowOf = {}, used = {}, how = {};
  const items = Object.keys(f.items);
  items.forEach(function (i) {                                          // 1. the title, as far as the sheet keeps it
    const ts = (f.items[i].t || []).map(brNorm_).filter(String);
    const c = R.filter(function (x) { return x.n.length > 12 && ts.some(function (t) { return t === x.n || t.indexOf(x.n) === 0 || x.n.indexOf(t) === 0 || (x.n.length >= 60 && t.slice(0, 60) === x.n.slice(0, 60)); }); });
    if (c.length) { c.sort(function (a, b) { return Math.abs(a.B - f.items[i].s) - Math.abs(b.B - f.items[i].s); }); rowOf[i] = c[0].r; used[c[0].r] = 1; how[i] = 'title'; }
  });
  items.forEach(function (i) {                                          // 2. the day's sales of that item: same money, same units
    if (rowOf[i] != null) return;
    const it = f.items[i], cs = cancBy[i] || [];
    const sums = [[it.s, it.q]]; let s = it.s, q = it.q; cs.forEach(function (c) { s += c.s; q += c.q; sums.push([it.s + c.s, it.q + c.q]); }); sums.push([s, q]);
    const c = R.filter(function (x) { return !used[x.r] && x.B > 0 && sums.some(function (y) { return brNear_(x.B, y[0], 0.011) && x.q === y[1]; }); });
    if (c.length === 1) { rowOf[i] = c[0].r; used[c[0].r] = 1; how[i] = 'sales'; }
  });
  items.forEach(function (i) {                                          // 3. most of the words
    if (rowOf[i] != null) return;
    let best = null, second = 0;
    R.forEach(function (x) {
      if (used[x.r]) return;
      let s = 0; (f.items[i].t || []).forEach(function (t) { s = Math.max(s, brWords_(x.n, brNorm_(t))); });
      if (!best || s > best.s) { second = best ? best.s : 0; best = { r: x.r, s: s }; } else if (s > second) second = s;
    });
    if (best && best.s >= 0.6 && best.s - second >= 0.1) { rowOf[i] = best.r; used[best.r] = 1; how[i] = 'words'; }
  });

  /* 1 · sales cancelled after the day was closed */
  const edits = [], chg = [];
  const extra = br2_(before.gt.B - f.total.s);
  let gone = [], outside = {};
  if (f.cancels.length && extra > 0.011) {
    gone = brSubset_(f.cancels, extra, R, rowOf) || [];
    if (!gone.length) out.problems.push('Sold is £' + extra.toFixed(2) + ' above eBay and the cancelled orders do not explain it');
  } else if (extra < -0.02 && f.refunds.length) {
    /* an order refunded in full that this book never counted as a sale: the sale is not in Sold, so its refund is no loss here */
    const never = brSubset_(f.refunds.filter(function (x) { return x.k === 'full'; }), -extra, null, null);
    if (never) { never.forEach(function (x) { outside[x.o] = 1; }); out.problems.push('never counted as sold, so the refund is left out too: ' + never.map(function (x) { return x.o + ' (£' + x.r + ')'; }).join(', ')); }
    else out.problems.push('Sold is £' + extra.toFixed(2) + ' away from eBay');
  } else if (Math.abs(extra) > 0.02) out.problems.push('Sold is £' + extra.toFixed(2) + ' away from eBay');
  const oF = gone.length ? sh.getRange(1, C.O + 1, gr + 1, 1).getFormulas() : null;
  const delta = { B: 0, F: 0, I: 0, P: 0 }, rowDelta = {};
  gone.forEach(function (c) {
    const r = rowOf[c.i];
    if (r == null) { out.problems.push('cancelled order ' + c.o + ' (£' + c.s + ') has no row'); return; }
    const row = v[r], B = brN_(row[C.B]), q = brN_(row[C.K]) + brN_(row[C.O]);
    if (B + 0.011 < c.s) { out.problems.push('cancelled order ' + c.o + ' (£' + c.s + ') does not fit its row (£' + B + ')'); return; }
    const whole = brNear_(B, c.s, 0.011);
    const D = brN_(row[C.D]), E = brN_(row[C.E]), I = brN_(row[C.I]), P = brN_(row[C.P]);
    const reg = whole ? E : br2_(E * c.s / B), fvf = whole ? D : br2_(Math.min(D, Math.max(0, c.f - reg)));
    const cost = whole ? I : br2_(Math.min(I, c.c || 0)), gen = whole ? P : 0;
    const k0 = brN_(row[C.K]), nq = Math.max(0, q - c.q), nk = Math.min(k0, nq);
    row[C.B] = br2_(B - c.s); row[C.D] = br2_(D - fvf); row[C.E] = br2_(E - reg); row[C.I] = br2_(I - cost); row[C.P] = br2_(P - gen); row[C.K] = nk; row[C.O] = nq - nk;
    edits.push([r, C.B, row[C.B]], [r, C.D, row[C.D]], [r, C.E, row[C.E]], [r, C.I, row[C.I]]);
    if (gen) edits.push([r, C.P, 0]);
    if (nk !== k0) edits.push([r, C.K, nk]);
    edits.push([r, C.O, /^=/.test(String(oF[r][0])) ? '=' + nq + '-' + brCol_(C.K) + (r + 1) : nq - nk]);
    edits.push([r, C.B, null, 'Order ' + c.o + ' was cancelled after this day closed: £' + c.s.toFixed(2) + ' taken out of Sold' + (cost ? ', AliExpress cost £' + cost.toFixed(2) + ' taken out' : '') + '.']);
    const df = { B: c.s, F: fvf + reg, I: cost, P: gen }; Object.keys(df).forEach(function (k) { delta[k] += df[k]; });
    const dT = -(0.8 * (df.B - df.F - df.I) + 0.2 * df.P); rowDelta[r] = (rowDelta[r] || 0) + dT;
    chg.push('cancelled ' + c.o + ' -£' + c.s.toFixed(2) + (c.a ? ' (AliExpress order placed)' : '') + (whole ? '' : ' fees£' + br2_(fvf + reg) + '/' + c.f) + (cost ? ' cost£' + cost : ''));
  });

  /* 2 · refunds: what every row must hold, and what has no row */
  const want = {}, notes = {}, loose = [], how2 = {};
  f.refunds.forEach(function (x) {
    if (outside[x.o]) return;
    const r = rowOf[x.i], nt = 'eBay refund £' + x.r.toFixed(2) + ' (' + x.k + ') · order ' + x.o + (x.at ? ' · refunded ' + x.at : '');
    if (r == null) { loose.push([x.r, nt]); return; }
    want[r] = br2_((want[r] || 0) + x.r); (notes[r] = notes[r] || []).push(nt); how2[how[x.i]] = (how2[how[x.i]] || 0) + 1;
  });
  if (loose.length) out.problems.push(loose.length + ' refund(s) have no product row, put in the GRAND TOTAL: ' + loose.map(function (l) { return l[1]; }).join('; '));
  const uNew = [], nNew = []; let uDiff = false;
  for (let r = 1; r < gr; r++) { const w = want[r] || 0, o = brN_(v[r][C.U]); uNew.push([w]); nNew.push([(notes[r] || []).join('\n')]); if (!brNear_(w, o, 0.004)) uDiff = true; }
  const looseSum = br2_(loose.reduce(function (t, l) { return t + l[0]; }, 0));
  const uTot = br2_(uNew.reduce(function (t, x) { return t + x[0]; }, 0) + looseSum);
  if (!brNear_(before.gt.U, uTot, 0.004)) uDiff = true;
  if (uDiff) chg.push('returns £' + before.gt.U.toFixed(2) + ' -> £' + uTot.toFixed(2));

  /* 3 · AliExpress refunds received: a column of their own, only on a day that has one */
  const aWant = {}; let aLoose = 0, aTot = 0;
  f.ali.forEach(function (x) { aTot += x.r; const r = rowOf[x.i]; if (r == null) aLoose += x.r; else aWant[r] = br2_((aWant[r] || 0) + x.r); });
  aTot = br2_(aTot); aLoose = br2_(aLoose);
  let aDiff = !brNear_(before.gt.W, aTot, 0.004);
  if (C.W >= 0) for (let r = 1; r < gr; r++) if (!brNear_(aWant[r] || 0, brN_(v[r][C.W]), 0.004)) aDiff = true;
  if (aDiff) chg.push('AliExpress refunds £' + before.gt.W.toFixed(2) + ' -> £' + aTot.toFixed(2));

  /* what the day must read afterwards */
  const dT = -(0.8 * (delta.B - delta.F - delta.I) + 0.2 * delta.P);
  const exp = { B: br2_(before.gt.B - delta.B), T: before.gt.T + dT, U: uTot, W: aTot }; exp.V = exp.T - uTot + aTot;
  out.changed = chg.join(' · '); out.how = how2;
  if (!brWrites_(mode) || !chg.length) {
    const g = JSON.parse(JSON.stringify(before.gt)); let rows = before.rows;
    if (chg.length) {
      g.B = exp.B; g.H = br2_(g.H - delta.B + delta.F); g.I = br2_(g.I - delta.I); g.P = br2_(g.P - delta.P); g.T = br2_(exp.T); g.U = uTot; g.V = br2_(exp.V); g.W = aTot;
      rows = []; for (let r = 1; r < gr; r++) { if (String(v[r][0]).trim() === '') continue; const b0 = before.rows[rows.length];
        rows.push([b0[0], brN_(v[r][C.K]) + brN_(v[r][C.O]), br2_(brN_(v[r][C.B])), Math.round((b0[3] + b0[5] + (rowDelta[r] || 0) - (want[r] || 0) + (aWant[r] || 0)) * 1e4) / 1e4, b0[4], want[r] || 0]); }
    }
    out.gt = g; out.rows = rows; out.note = JSON.stringify({ c: out.changed, p: out.problems, h: how2 });
    return out;
  }

  /* write, then read it back */
  edits.forEach(function (e) {
    const cell = sh.getRange(e[0] + 1, e[1] + 1);
    if (e[3]) cell.setNote(e[3]); else if (typeof e[2] === 'string') cell.setFormula(e[2]); else cell.setValue(e[2]);
  });
  if (uDiff) {
    const rg = sh.getRange(2, C.U + 1, gr - 1, 1); rg.setValues(uNew); rg.setNotes(nNew);
    const u = brCol_(C.U), gc = sh.getRange(gr + 1, C.U + 1);
    gc.setFormula('=SUM(' + u + '2:' + u + gr + ')' + loose.map(function (l) { return '+' + l[0]; }).join(''));
    gc.setNote(loose.map(function (l) { return l[1]; }).join('\n'));
  }
  if (aDiff) brAliColumn_(sh, gr, C, aWant, aLoose, aTot);
  SpreadsheetApp.flush();
  const v2 = sh.getRange(1, 1, lr, sh.getLastColumn()).getValues();
  C.W = v2[0].map(function (h) { return String(h).trim(); }).indexOf(BR_ALI_HEAD);
  const after = read(v2);
  ['B', 'T', 'U', 'V', 'W'].forEach(function (k) { if (!brNear_(after.gt[k], exp[k], 0.03)) out.problems.push('CHECK FAILED ' + k + ': reads ' + after.gt[k] + ', expected ' + br2_(exp[k])); });
  out.gt = after.gt; out.rows = after.rows; out.note = JSON.stringify({ c: out.changed, p: out.problems, h: how2 });
  return out;
}
function brCol_(i) { let s = '', n = i + 1; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - m - 1) / 26; } return s; }
function brWords_(a, b) {
  const A = {}, B = {}; a.split(' ').forEach(function (w) { if (w.length > 1) A[w] = 1; }); b.split(' ').forEach(function (w) { if (w.length > 1) B[w] = 1; });
  const ka = Object.keys(A), hit = ka.filter(function (w) { return B[w]; }).length; return ka.length ? hit / ka.length : 0;
}
/* which cancelled orders are still inside Sold: the set that adds up to exactly the difference */
function brSubset_(cs, extra, R, rowOf) {
  const list = cs.filter(function (c) { return c.s > 0 && (!rowOf || rowOf[c.i] != null); }).slice(0, 14);
  let best = null;
  const fits = function (set) { if (!rowOf) return true; const by = {}; return set.every(function (c) { const r = rowOf[c.i]; by[r] = (by[r] || 0) + c.s; const x = R.filter(function (y) { return y.r === r; })[0]; return x && x.B + 0.011 >= by[r]; }); };
  for (let m = 1; m < (1 << list.length); m++) {
    let s = 0; const set = [];
    for (let i = 0; i < list.length; i++) if (m & (1 << i)) { s += list[i].s; set.push(list[i]); }
    if (brNear_(s, extra, 0.011) && fits(set) && (!best || set.length < best.length)) best = set;
  }
  return best;
}
function brAliColumn_(sh, gr, C, aWant, aLoose, aTot) {
  const isNew = C.W < 0;
  if (isNew) {
    if (!(aTot > 0)) return;
    C.W = C.V + 1;
    if (sh.getMaxColumns() <= C.W) sh.insertColumnAfter(sh.getMaxColumns());
    sh.getRange(1, C.V + 1, gr + 1, 1).copyTo(sh.getRange(1, C.W + 1, gr + 1, 1), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    sh.getRange(1, C.W + 1).setValue(BR_ALI_HEAD).setBackground('#00B0F0');
    sh.setColumnWidth(C.W + 1, 80);
  }
  const w = brCol_(C.W), u = brCol_(C.U), t = brCol_(C.T), val = [], fv = [];
  for (let r = 1; r < gr; r++) { val.push([aWant[r] || 0]); fv.push(['=' + t + (r + 1) + '-' + u + (r + 1) + '+' + w + (r + 1)]); }
  sh.getRange(2, C.W + 1, gr - 1, 1).setValues(val);
  sh.getRange(gr + 1, C.W + 1).setFormula('=SUM(' + w + '2:' + w + gr + ')' + (aLoose ? '+' + aLoose : ''));
  sh.getRange(2, C.V + 1, gr - 1, 1).setFormulas(fv);
  sh.getRange(gr + 1, C.V + 1).setFormula('=' + t + (gr + 1) + '-' + u + (gr + 1) + '+' + w + (gr + 1));
  sh.getRange(2, C.W + 1, gr, 1).setNumberFormat('0.00');
}

/* ---------- Monthly Sheet ---------- */
function brMonthlyRead_(ss) {
  const sh = ss.getSheetByName('Monthly Sheet'), M = { sh: sh, byDay: {}, rows: [] };
  if (!sh) return M;
  const lr = sh.getLastRow(), lc = sh.getLastColumn();
  const v = sh.getRange(1, 1, lr, lc).getValues();
  const h = v[0].map(function (x) { return String(x).trim(); });
  const ix = function (n) { return h.indexOf(n); };
  M.c = { date: ix('Date'), orders: ix('Orders'), units: ix('Units'), sold: ix('Sold (B)'), earn: ix('Earning (H)'), ali: ix('AliExpress (I)'), n: ix('All Priority incl VAT (N)'), gen: ix('General fees'), waste: ix('Ad Waste'), t: ix('Raw Profit (T)'), u: ix('Returns (U)'), v: ix('Actual Profit (V)'), ratio: ix('Ratio N/T'), trend: ix('Trend'), w: ix(BR_ALI_HEAD) };
  M.ok = ['date', 'sold', 'earn', 'ali', 'n', 't', 'u', 'v'].every(function (k) { return M.c[k] >= 0; });
  M.lc = lc;
  for (let r = 1; r < v.length; r++) {
    const d = shDateCellDays_(v[r][M.c.date]);
    const o = { r: r, day: d.length === 1 ? d[0] : '', label: String(v[r][M.c.date]) };
    ['orders', 'units', 'sold', 'earn', 'ali', 'n', 'gen', 'waste', 't', 'u', 'v', 'ratio', 'w'].forEach(function (k) { o[k] = M.c[k] >= 0 ? brN_(v[r][M.c[k]]) : 0; });
    M.rows.push(o); if (o.day) M.byDay[o.day] = o;
  }
  return M;
}
function brMonthlyWrite_(M, feed, mode) {
  const state = feed.state;
  if (!M.sh || !M.ok) return 'Monthly Sheet not recognised';
  const ch = []; let aliAny = false;
  M.rows.forEach(function (o, i) {
    const g = o.day && state[o.day] && state[o.day].mode === mode ? state[o.day].gt : null;
    if (!g) return;
    if (g.W) aliAny = true;
    const tMoved = !brNear_(o.t, g.T, 0.011), soldMoved = !brNear_(o.sold, g.B, 0.011);
    const set = {};
    if (soldMoved || tMoved) {
      set.sold = g.B; set.earn = g.H; set.ali = g.I; set.t = g.T;
      if (brNear_(o.n, g.N, 0.02) && g.T) set.ratio = br2_(o.n / g.T);
      const f = feed.days[o.day];
      if (soldMoved && f && brNear_(f.total.s, g.B, 0.02)) { set.units = f.total.q; set.orders = f.total.n; }
    }
    if (!brNear_(o.u, g.U, 0.004)) set.u = g.U;
    if (!brNear_(o.v, g.V, 0.004)) set.v = g.V;
    if (!brNear_(o.w, g.W, 0.004)) set.w = g.W;
    if (Object.keys(set).length) { Object.keys(set).forEach(function (k) { o[k] = set[k]; }); ch.push([o, set]); }
  });
  if (!ch.length) return '';
  const sum = ch.length + ' row(s)';
  if (!brWrites_(mode)) return sum;
  if (aliAny && M.c.w < 0) {
    M.c.w = M.lc;
    if (M.sh.getMaxColumns() <= M.lc) M.sh.insertColumnAfter(M.sh.getMaxColumns());
    M.sh.getRange(1, M.c.u + 1, M.rows.length + 1, 1).copyTo(M.sh.getRange(1, M.c.w + 1, M.rows.length + 1, 1), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    M.sh.getRange(1, M.c.w + 1).setValue(BR_ALI_HEAD);
  }
  const keys = {}; ch.forEach(function (x) { Object.keys(x[1]).forEach(function (k) { if (M.c[k] >= 0) keys[k] = 1; }); });
  Object.keys(keys).forEach(function (k) {                               // whole column once: values only, never over a formula
    const rg = M.sh.getRange(2, M.c[k] + 1, M.rows.length, 1), fm = rg.getFormulas(), cur = rg.getValues();
    const any = fm.some(function (x) { return x[0]; });
    if (any) { ch.forEach(function (x) { if (k in x[1] && !fm[x[0].r - 1][0]) M.sh.getRange(x[0].r + 1, M.c[k] + 1).setValue(x[1][k]); }); return; }
    ch.forEach(function (x) { if (k in x[1]) cur[x[0].r - 1][0] = x[1][k]; });
    rg.setValues(cur);
  });
  /* trend text of a day whose raw profit moved, and of the day after it */
  if (M.c.trend >= 0) {
    ch.forEach(function (x) { if (!('t' in x[1])) return; [x[0].r, x[0].r + 1].forEach(function (r) {
      const a = M.rows[r - 2], b = M.rows[r - 1]; if (!a || !b || !b.day || !a.t) return;
      const p = Math.round((b.t - a.t) / Math.abs(a.t) * 100);
      M.sh.getRange(r + 1, M.c.trend + 1).setValue((p >= 0 ? '▲ +' : '▼ ') + p + '%').setFontColor(p >= 0 ? '#0a8f2c' : '#cc0000');
    }); });
  }
  /* the traffic light on Actual Profit, the book's own rule */
  const avg = M.rows.reduce(function (t, o) { return t + o.v; }, 0) / Math.max(1, M.rows.length), lo = Math.min(avg * 0.7, avg - 0.01);
  M.sh.getRange(2, M.c.v + 1, M.rows.length, 1).setBackgrounds(M.rows.map(function (o) { return [o.v >= avg * 1.15 ? '#D9EAD3' : (o.v <= lo ? '#F4CCCC' : '#FFF6DE')]; }));
  SpreadsheetApp.flush();
  return sum;
}

/* ---------- the Dashboard and the saved Overall Reports ---------- */
function brDashFind_(sh) {
  const lr = sh.getLastRow(), v = sh.getRange(1, 1, lr, 12).getValues(), D = { sh: sh, v: v, lr: lr };
  const t = String(v[0][0]).match(/([A-Z]+) (\d{4})/g) || [];
  D.title = String(v[0][0]);
  t.forEach(function (x) { const m = shMonths_().map(function (y) { return y.toUpperCase(); }).indexOf(x.split(' ')[0]); if (m >= 0) D.ym = x.split(' ')[1] + '-' + ('0' + (m + 1)).slice(-2); });
  for (let r = 0; r < lr; r++) {
    const a = String(v[r][0]);
    if (a === 'Day' && String(v[r][1]) === 'Sold') D.period = r;
    if (a.indexOf('TOP EARNERS') >= 0) D.win = r;
    if (a.indexOf('LOSING PRODUCTS') >= 0) D.lose = r;
    if (a.indexOf('WATCH LIST') >= 0) D.watch = r;
    if (a.indexOf('AD WASTE') >= 0) D.waste = r;
  }
  D.kpiL = v[2] || []; D.kpiV = v[3] || [];
  D.ok = D.ym && D.period != null && D.win != null && D.lose != null && D.watch != null && D.kpiL.some(function (x) { return String(x).indexOf('ACTUAL PROFIT') >= 0; });
  return D;
}
function brDashboards_(b, ss, M, feed, mode, todo) {
  const out = [], months = {};
  M.rows.forEach(function (o) { if (o.day >= feed.from && feed.state[o.day]) (months[o.day.slice(0, 7)] = months[o.day.slice(0, 7)] || []).push(o); });
  const cur = ss.getSheetByName('📊 Dashboard');
  const yms = Object.keys(months).sort(), last = yms[yms.length - 1];
  if (cur && brWrites_(mode) && BR_ROLL_BOOKS.indexOf(b.account) >= 0) { const r = brRoll_(ss, cur, last); if (r) out.push(r); }
  const list = [];
  ss.getSheets().forEach(function (sh) { if (sh.getName() === '📊 Dashboard' || / Overall Report$/.test(sh.getName().trim())) list.push(sh); });
  list.forEach(function (sh) {
    const D = brDashFind_(sh), live = sh.getName() === '📊 Dashboard';
    /* a saved report is the month its tab is named after; one that holds another month's figures is rebuilt from the book */
    const want = live ? D.ym : brNameYm_(sh.getName(), feed.today);
    if (want && want < feed.from.slice(0, 7)) return;
    if (!D.ok || !want) { out.push(sh.getName() + ': layout not recognised'); return; }
    const wrong = D.ym !== want ? D.ym : ''; D.ym = want;
    if (!months[D.ym]) return;
    const days = months[D.ym];
    const PT = brPost_('booksRefundMonth', { account: b.account, month: D.ym, before: mode === 'dry' });
    const r = brDashWrite_(sh, D, days, PT, mode, !!wrong || (live && BR_ROLL_BOOKS.indexOf(b.account) >= 0));
    if (r) out.push(sh.getName() + (wrong ? ' (held ' + wrong + ')' : '') + ': ' + r);
  });
  return out;
}
function brNameYm_(name, today) {
  const m = shMonths_().indexOf(String(name).trim().split(' ')[0]); if (m < 0) return '';
  const y = Number(String(today).slice(0, 4)), k = '-' + ('0' + (m + 1)).slice(-2);
  return (y + k) <= String(today).slice(0, 7) ? y + k : (y - 1) + k;
}
function brDayLabel_(k) { return shYmdToOrd_(k).replace(/ \d{4}$/, ''); }
function brDashWrite_(sh, D, days, PT, mode, grow) {
  const charts = brWrites_(mode) ? brCharts_(sh) : [];
  const sum = function (k) { return br2_(days.reduce(function (t, o) { return t + o[k]; }, 0)); };
  const mon = brMonthName_(D.ym), sold = sum('sold'), act = sum('v'), ret = sum('u');
  const K = {}; D.kpiL.forEach(function (x, i) { const s = String(x); if (!s) return; if (s === 'Sold') K.sold = i; else if (s.indexOf('ACTUAL PROFIT') >= 0) K.act = i; else if (s.indexOf('AliExpress') >= 0) K.ali = i; else if (s.indexOf('All Ads') >= 0) K.ads = i; else if (s.indexOf('RETURNS') >= 0) K.ret = i; else if (s === 'Margin') K.mar = i; });
  /* dry: does the same arithmetic on the untouched day tabs give the dashboard as it stands? */
  if (mode === 'dry') {
    const same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
    const tb = function (at, w) { const o = []; for (let r = at + 2; r < D.lr && String(D.v[r][0]).trim(); r++) { if (/LOSING|WATCH|WASTE/.test(String(D.v[r][0]))) break; o.push(D.v[r].slice(0, w).map(function (x, i) { return i && i < 5 ? br2_(x) : x; })); } return o; };
    return JSON.stringify({ ym: D.ym, days: days.length, kpi: D.kpiV.filter(String), label: D.kpiL[K.ret], now: { sold: sold, act: act, ret: ret, ali: sum('ali'), ads: br2_(sum('n') + 1.2 * sum('gen')) },
      win: same(tb(D.win, 5), PT.before.win) || [tb(D.win, 5), PT.before.win], lose: same(tb(D.lose, 6), PT.before.lose) || [tb(D.lose, 6), PT.before.lose], watch: same(tb(D.watch, 6), PT.before.watch) || [tb(D.watch, 6), PT.before.watch], after: PT.now });
  }
  let did = 0;
  const put = function (r, c, val) { const o = D.v[r] ? D.v[r][c] : ''; if (typeof val === 'number' ? (typeof o === 'number' && brNear_(o, val, 0.0049)) : String(o) === String(val)) return; sh.getRange(r + 1, c + 1).setValue(val); did++; };
  put(3, K.sold, sold); put(3, K.act, act); put(3, K.ali, sum('ali')); put(3, K.ret, ret);
  if (grow) put(3, K.ads, br2_(sum('n') + 1.2 * sum('gen')));
  put(2, K.ret, 'RETURNS — ' + ret.toFixed(2) + ' ' + mon + ' + 0.00 old');
  const mar = D.kpiV[K.mar], mv = sold > 0 ? act / sold : 0;
  if (typeof mar === 'number') { const m = Math.round(mv * 1000) / 1000; if (!brNear_(mar, m, 0.00049)) { sh.getRange(4, K.mar + 1).setValue(m); did++; } }
  else put(3, K.mar, (Math.round(mv * 1000) / 10).toFixed(1) + '%');
  /* day by day; from the bottom up is not needed: tables below are rewritten after any row is added */
  let have = 0; for (let r = D.period + 1; r < D.win && String(D.v[r][0]).trim(); r++) have++;
  if (grow && days.length !== have) {
    if (days.length > have) { const at = D.period + 1 + Math.max(1, have - 1); sh.insertRowsAfter(at, days.length - have); }
    else sh.deleteRows(D.period + 3, have - days.length);
    const n = days.length, top = D.period + 2;
    if (n > 1) sh.getRange(top, 1, 1, 6).copyTo(sh.getRange(top, 1, n, 6), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    SpreadsheetApp.flush(); D = brDashFind_(sh); have = n; did++;
  }
  if (grow) {
    const vals = days.map(function (o) { return [brDayLabel_(o.day), br2_(o.sold), br2_(o.v), br2_(o.n), br2_(o.waste), br2_(o.u)]; });
    const curV = D.v.slice(D.period + 1, D.period + 1 + vals.length).map(function (x) { return [x[0], br2_(x[1]), br2_(x[2]), br2_(x[3]), br2_(x[4]), br2_(x[5])]; });
    if (JSON.stringify(curV) !== JSON.stringify(vals)) { sh.getRange(D.period + 2, 1, vals.length, 6).setValues(vals); did++; }
    const ttl = D.title.replace(/· [A-Z]+ \d{4} \(to [^)]*\)/, '· ' + mon.toUpperCase() + ' ' + D.ym.slice(0, 4) + ' (to ' + brDayLabel_(days[days.length - 1].day) + ')');
    if (ttl !== D.title) { sh.getRange(1, 1).setValue(ttl); did++; }
  } else {
    const by = {}; days.forEach(function (o) { by[brDayLabel_(o.day)] = o; });
    for (let r = D.period + 1; r < D.period + 1 + have; r++) { const o = by[String(D.v[r][0]).trim()]; if (!o) continue; put(r, 1, br2_(o.sold)); put(r, 2, br2_(o.v)); put(r, 5, br2_(o.u)); }
  }
  did += brDashTable_(sh, 'watch', PT.now.watch, 6);
  did += brDashTable_(sh, 'lose', PT.now.lose, 6);
  did += brDashTable_(sh, 'win', PT.now.win, 5);
  if (did) { SpreadsheetApp.flush(); brChartsBack_(sh, charts); }
  return did ? did + ' change(s)' : '';
}
/* added or removed rows push the charts about: each goes back to where it stood */
function brCharts_(sh) { return sh.getCharts().map(function (c) { const p = c.getContainerInfo(); return [p.getAnchorRow(), p.getAnchorColumn(), p.getOffsetX(), p.getOffsetY()]; }); }
function brChartsBack_(sh, was) {
  sh.getCharts().forEach(function (c, i) {
    const p = c.getContainerInfo(), w = was[i]; if (!w || (p.getAnchorRow() === w[0] && p.getAnchorColumn() === w[1])) return;
    sh.updateChart(c.modify().setPosition(w[0], w[1], w[2], w[3]).build());
  });
}
/* one product table, in its own place: rows are added or removed so the blocks below keep their gap */
function brDashTable_(sh, which, rows, w) {
  const D = brDashFind_(sh); if (D[which] == null) return 0;
  const at = D[which];                                                   // 0-based row of the block's title
  const next = which === 'win' ? D.lose : (which === 'lose' ? D.watch : (D.waste != null ? D.waste : D.lr + 2));
  let n = 0; while (at + 2 + n < Math.min(next, D.lr) && String(D.v[at + 2 + n][0]).trim()) n++;
  const cur = D.v.slice(at + 2, at + 2 + n).map(function (x) { return x.slice(0, w).map(function (y, i) { return i && i < 5 ? br2_(y) : String(y); }); });   // a title made of digits is kept by the sheet as a number
  if (JSON.stringify(cur) === JSON.stringify(rows)) return 0;
  if (which === 'win' && n === 1 && /^No sales/.test(String(cur[0][0]))) return 0;
  const first = at + 3;                                                  // 1-based first data row
  const bg = which === 'win' ? '#F0F9EE' : (which === 'lose' ? '#FDF3F3' : '#FEF9F3');
  if (rows.length && String(D.v[at + 1][0]).trim() !== 'Product') {      // a block that was empty carries no header
    sh.getRange(at + 2, 1, 1, 6).setValues([['Product', 'Units', 'Sold', 'Profit £', 'ACOS %', 'ACTION']]).setFontWeight('bold').setBackground(which === 'lose' ? '#F4CCCC' : '#FCE5CD').setFontSize(9);
  }
  const gap = next - (at + 2);                                           // rows between the header and the next block
  const need = rows.length + 1;
  if (need > gap) sh.insertRowsAfter(first + Math.max(0, n - 1), need - gap);
  const span = Math.max(n, rows.length, 1);
  sh.getRange(first, 1, span, 6).clearContent().setBackground(null).setFontColor(null).setFontWeight('normal');
  if (rows.length) {
    const rg = sh.getRange(first, 1, rows.length, w); rg.setValues(rows).setFontSize(9).setBackground(bg).setNumberFormat('General');
    if (which === 'lose') { sh.getRange(first, 6, rows.length, 1).setFontWeight('bold').setFontColor('#CC0000'); sh.getRange(first, 4, rows.length, 1).setFontColor('#CC0000'); }
  }
  SpreadsheetApp.flush();
  return 1;
}
/* a new month has started and the Dashboard still shows the old one: keep it as "<Month> Overall Report" and start the new one */
function brRoll_(ss, cur, ym) {
  const D = brDashFind_(cur);
  if (!D.ok || !ym || D.ym >= ym) return '';
  const name = brMonthName_(D.ym) + ' Overall Report';
  if (ss.getSheetByName(name)) return 'Dashboard is on ' + D.ym + ' but "' + name + '" already exists, left alone';
  const ns = cur.copyTo(ss);
  cur.setName(name); ns.setName('📊 Dashboard');
  ss.setActiveSheet(ns); ss.moveActiveSheet(1);
  ns.getRange(1, 1).setValue(D.title.replace(/· [A-Z]+ \d{4} \(to [^)]*\)/, '· ' + brMonthName_(ym).toUpperCase() + ' ' + ym.slice(0, 4) + ' (to 1st ' + brMonthName_(ym) + ')'));
  if (D.waste != null && D.lr > D.waste + 1) ns.getRange(D.waste + 2, 1, D.lr - D.waste - 1, 6).clearContent();
  SpreadsheetApp.flush();
  return name + ' saved, ' + brMonthName_(ym) + ' dashboard started';
}

/* ---------- what AliExpress paid back, in every book ---------- */
function brRecovery_(ss, account, ali, mode) {
  const list = (ali || []).slice().sort(function (a, b) { return String(b.day || b.date) < String(a.day || a.date) ? -1 : 1; });
  const tot = br2_(list.reduce(function (t, x) { return t + x.amount; }, 0)), okT = br2_(list.filter(function (x) { return x.ok; }).reduce(function (t, x) { return t + x.amount; }, 0));
  const by = {}; const now = Utilities.formatDate(new Date(), 'Europe/London', 'yyyy-MM');
  for (let y = 2026, m = 8; ; m++) { if (m > 12) { m = 1; y++; } const k = y + '-' + ('0' + m).slice(-2); if (k > now) break; by[k] = [0, 0]; }
  list.forEach(function (x) { if (x.ok && by[x.day.slice(0, 7)]) { by[x.day.slice(0, 7)][0]++; by[x.day.slice(0, 7)][1] += x.amount; } });
  const W = 8, pad = function (a) { while (a.length < W) a.push(''); return a; };
  const G = [pad([account + ' · AliExpress refunds recovered']), pad(['Recovered in total £', tot, '', 'Added to profit £', okT, '', 'Refunds', list.length]),
    pad(['The team types each refund in the M98M Aliexpress Refunds Sheet. It is added to profit on the day its eBay order was placed.']), pad([]), pad(['Month of the order', 'Refunds', 'Recovered £'])];
  Object.keys(by).forEach(function (k) { G.push(pad([brMonthName_(k) + ' ' + k.slice(0, 4), by[k][0], br2_(by[k][1])])); });
  G.push(pad([])); const hr = G.length + 1;
  G.push(['Order date', 'eBay order', 'AliExpress order', 'AliExpress refund date', 'Refund £', 'Product', 'Buyer', 'In the profit?']);
  list.forEach(function (x) { G.push([x.day || '', x.ebay_order, x.ali_order, x.date, x.amount, String(x.title || '').slice(0, 80), x.buyer, x.ok ? 'Yes' : 'No: ' + x.why]); });
  if (!list.length) G.push(pad(['No AliExpress refund has been typed for this account yet.']));
  const props = PropertiesService.getScriptProperties(), pk = 'BOOKS_RF_REC_' + mode + account, sig = brSig_(JSON.stringify(G));
  let sh = ss.getSheetByName(BR_RECOVERY_TAB);
  if (sh && props.getProperty(pk) === sig) return '';
  if (!sh) { sh = ss.insertSheet(BR_RECOVERY_TAB, Math.min(ss.getSheets().length, (ss.getSheetByName('Monthly Sheet') ? ss.getSheetByName('Monthly Sheet').getIndex() : 1))); }
  sh.clear();
  sh.getRange(1, 1, Math.max(G.length, hr), W).setNumberFormat('@');
  [[2, 2], [2, 5]].forEach(function (c) { sh.getRange(c[0], c[1]).setNumberFormat('£#,##0.00'); });
  sh.getRange(2, 8).setNumberFormat('0'); sh.getRange(6, 2, hr - 7, 1).setNumberFormat('0'); sh.getRange(6, 3, hr - 7, 1).setNumberFormat('£#,##0.00');
  if (G.length > hr) sh.getRange(hr + 1, 5, G.length - hr, 1).setNumberFormat('£#,##0.00');
  sh.getRange(1, 1, G.length, W).setValues(G).setFontFamily('Calibri').setFontSize(10);
  sh.getRange(1, 1, 1, W).setBackground('#1F3864').setFontColor('#FFFFFF').setFontWeight('bold').setFontSize(13);
  sh.getRange(2, 1, 1, W).setFontWeight('bold').setBackground('#D9EAD3');
  [5, hr].forEach(function (r) { sh.getRange(r, 1, 1, r === 5 ? 3 : W).setBackground('#1F3864').setFontColor('#FFFFFF').setFontWeight('bold'); });
  [150, 130, 170, 150, 110, 420, 140, 260].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  sh.setFrozenRows(2);
  SpreadsheetApp.flush();
  props.setProperty(pk, sig);
  return 'recovery tab written (' + list.length + ' refund(s), £' + okT.toFixed(2) + ' in profit)';
}
function brSig_(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s, Utilities.Charset.UTF_8)); }

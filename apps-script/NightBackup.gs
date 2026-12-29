/** NightBackup.gs — R5 (21 Aug): Hasib's off-site insurance + the Ali order-number sweep.
 *
 *  "at any day portal dies , we need backup data" — so every night this file PULLS the Engine's
 *  tables (backupDump, key-authed, credential-free whitelist) and writes them into four Google
 *  backup spreadsheets in the owner's Drive. Pull, not push: each page is its own Engine
 *  invocation, so the Worker's subrequest budget is never in the picture, and these functions
 *  run on HEAD — no /exec redeploy is ever needed to change what gets backed up.
 *
 *  The hourly aliSweep reads the day tabs' processor columns (the AliExpress 'Order Number' and
 *  'New Ali Link') and pours them into the Engine, which is what lets the portal answer
 *  "which orders are still not processed" from its own tables.
 *
 *  NO TRIGGERS OF THEIR OWN — this project deliberately never calls ScriptApp (the scriptapp
 *  scope forces a re-consent that blocks every function). Both jobs RIDE the two triggers that
 *  already exist, the same way alertsRefresh and dispatchOverdueSweep do:
 *    · aliSweep        rides runMissedCheckpointSweep (hourly, Setup.gs)
 *    · nightBackupPull rides nightlyBackup            (nightly, Integrity.gs)
 *    · nightBackupResume rides runLossEscalationSweep (every 5 minutes, Signals.gs)
 *
 *  IN PARTS (29 Dec 2026). The whole backup needs about seven minutes and Google ends a run at six, so
 *  the end of the fixed order (listings, the office tabs, people and system) was missed every night.
 *  A run is now a queue kept in Script Properties (BACKUP_RUN): each part works until its time is up,
 *  notes the table and the row it reached, and the next 5-minute sweep carries on from there.
 *  First-run bootstrap: until the backup files exist (no BACKUP_SS_MONEY property), the hourly
 *  sweep runs the backup once itself, so night one has an off-site copy without waiting a day.
 */

/* One backup spreadsheet PER DEPARTMENT (Hasib: "backup spreadsheet of each and every single
 * department… to keep backup of every single line written in it"). `tables` pull from the
 * Engine (backupDump); `portalTabs` copy line-for-line from the Portal DB spreadsheet the
 * office actually types into. BACKUP_SS_MONEY doubles as the first-run bootstrap marker. */
var NB_FILES = {
  BACKUP_SS_MONEY: { title: 'M98M Backup — Money & Daily Books',
    tables: ['sales_daily', 'daily_health', 'account_summary'] },
  BACKUP_SS_ORDERS: { title: 'M98M Backup — Orders Department',
    tables: ['orders', 'trackings', 'late_marks'] },
  BACKUP_SS_ADVERT: { title: 'M98M Backup — Advertising Department',
    tables: ['campaigns', 'campaign_ads', 'ads_daily', 'ads_today', 'promotions', 'promo_members'] },
  BACKUP_SS_CSDEPT: { title: 'M98M Backup — Customer Service Department',
    tables: ['cases', 'cs_metrics', 'cs_standards', 'violations', 'feedback', 'feedback_summary'] },
  BACKUP_SS_LISTINGS: { title: 'M98M Backup — Listings & Sourcing Department',
    tables: ['items_api', 'items_facts', 'sourcing', 'listing_decisions', 'traffic_daily'] },
  BACKUP_SS_OFFICE: { title: 'M98M Backup — Office, Tasks & Departments',
    tables: [],
    portalTabs: ['USERS', 'TASKS', 'SCHEDULES', 'ATTENDANCE', 'MEETINGS', 'DAILY_AGENDA', 'MESSAGES',
      'NOTICES', 'SOPS', 'RULES', 'SIGNALS', 'STAFF_REVIEWS', 'STAFF_EVAL', 'HUNTING_DB',
      'POTENTIAL_CPC', 'IDEAS', 'REPORTS_2H', 'CAMPAIGN_LOG', 'CONNECTIONS', 'CONFIG'] },
  BACKUP_SS_SYSTEM: { title: 'M98M Backup — People & System',
    tables: ['users', 'users_snapshot', 'accounts', 'alert_log', 'audit', 'sync_state'] },
};

/* A Portal DB tab is copied whole — header and every written line — capped at the LAST 4000
 * rows for the two unbounded logs so one giant log can never eat the night's budget. */
var NB_TAB_ROW_CAP = { REPORTS_2H: 4000, ACTIVITY_LOG: 4000 };

/** Create-once: each backup file lives in the owner's Drive, its id pinned in Script Properties. */
function nbFile_(propKey) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(propKey);
  if (id) {
    try { return SpreadsheetApp.openById(id); } catch (e) { /* deleted? recreate below */ }
  }
  var ss = SpreadsheetApp.create(NB_FILES[propKey].title);
  props.setProperty(propKey, ss.getId());
  return ss;
}

function nbLog_(ss, row) {
  var sh = ss.getSheetByName('LOG') || ss.insertSheet('LOG');
  if (sh.getLastRow() === 0) sh.appendRow(['at', 'table', 'rows', 'seconds', 'note']);
  sh.appendRow(row);
  var extra = sh.getLastRow() - 500;                      // the log never grows without bound
  if (extra > 0) sh.deleteRows(2, extra);
}

var NB_PAGE = 2500;
/* A table is never cut short silently: past this it is reported as failed. (It was 200,000, stopping without
 * a word, with ads_daily at 159,344 and growing by some 2,300 rows a day.) */
var NB_ROW_LIMIT = 600000;
var NB_MAX_PARTS = 15;                                     // a night takes two or three

function nbCell_(c) {
  if (c === null || c === undefined) return '';
  if (typeof c === 'number') return c;
  var s = String(c);
  return s.length > 45000 ? s.slice(0, 45000) : s;         // cell cap
}

/** One table, page by page, straight into its tab. Yesterday's rows are overwritten from the top and never
 *  cleared first, so an interrupted table still holds a full copy. st.off is the row reached and is saved
 *  after every page. Returns true when the table is finished, false when the time is up. */
function nbPullTable_(ss, table, st, until) {
  var sh = ss.getSheetByName(table) || ss.insertSheet(table);
  var t0 = Date.now(), before = Number(st.ms) || 0, width = 0;
  for (;;) {
    var d = enginePost_('backupDump', { table: table, offset: st.off, limit: NB_PAGE });
    var rows = d.rows || [], header = d.header || [];
    if (header.length) width = header.length;
    if (rows.length) {
      var need = st.off + rows.length + 1 - sh.getMaxRows();
      if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need);
      if (st.off === 0) sh.getRange(1, 1, 1, width).setValues([header]);
      sh.getRange(st.off + 2, 1, rows.length, width).setValues(rows.map(function (r) { return r.map(nbCell_); }));
      st.off += rows.length;
    }
    st.ms = before + (Date.now() - t0);
    if (d.done || !rows.length) break;
    if (st.off >= NB_ROW_LIMIT) throw new Error('over ' + NB_ROW_LIMIT + ' rows');
    SpreadsheetApp.flush();                                // the rows first, then the note that they are there
    nbSave_(st);
    if (Date.now() > until) return false;
  }
  if (!st.off) {
    sh.clearContents();
    sh.getRange(1, 1).setValue('(empty on ' + new Date().toISOString() + ')');
  } else {
    /* what the last copy held beyond this one: rows below, columns to the right */
    var last = sh.getLastRow(), cols = sh.getLastColumn();
    if (last > st.off + 1) sh.getRange(st.off + 2, 1, last - st.off - 1, cols).clearContent();
    if (width && cols > width) sh.getRange(1, width + 1, st.off + 1, cols - width).clearContent();
  }
  nbLog_(ss, [new Date().toISOString(), table, st.off, Math.round(st.ms / 100) / 10, '']);
  return true;
}

/** One Portal DB tab, line for line, into the department backup file. */
function nbCopyPortalTab_(ss, db, name) {
  var t0 = Date.now();
  var src = db.getSheetByName(name);
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (!src || src.getLastRow() === 0) { sh.clearContents(); sh.getRange(1, 1).setValue('(no such tab or empty on ' + new Date().toISOString() + ')'); return 0; }
  var vals = src.getDataRange().getValues();
  var cap = NB_TAB_ROW_CAP[name];
  if (cap && vals.length > cap + 1) vals = [vals[0]].concat(vals.slice(vals.length - cap));  // header + newest lines
  vals = vals.map(function (row) {
    return row.map(function (c) {
      if (c === null || c === undefined) return '';
      if (typeof c === 'number' || c instanceof Date) return c;
      var s = String(c);
      return s.length > 45000 ? s.slice(0, 45000) : s;
    });
  });
  sh.clearContents();                                      // only once the new copy is in hand
  for (var r = 0; r < vals.length; r += 2000) {
    var chunk = vals.slice(r, r + 2000);
    sh.getRange(r + 1, 1, chunk.length, chunk[0].length).setValues(chunk);
  }
  nbLog_(ss, [new Date().toISOString(), 'portal:' + name, vals.length - 1, Math.round((Date.now() - t0) / 100) / 10, '']);
  return vals.length - 1;
}

/** Hasib: "create minimum 3 backups of all this portal". Copy 1 = the live backup files
 *  (rewritten nightly). Copy 2 = a dated file-copy of each into the Drive backup folder
 *  (30-day history, pruned by the same prune the DB copy uses). Copy 3 = the Night Watch's
 *  local .xlsx exports on the office Mac. Plus the untouched nightly Portal DB copy. */
function nbGenerationCopy_(propKey) {
  var id = PropertiesService.getScriptProperties().getProperty(propKey);
  if (!id) return;
  SpreadsheetApp.flush();
  var stamp = Utilities.formatDate(new Date(), 'Asia/Karachi', 'yyyy-MM-dd');
  DriveApp.getFileById(id).makeCopy(NB_FILES[propKey].title + ' — ' + stamp, backupFolder_());
}

/** Hasib: "create every sheet i gave you at the back end for which ebay is not putting data,
 *  but create sheets that are representable." The account_report books whose eBay-side agents
 *  went quiet get a clean ENGINE REPORT tab, rewritten nightly from the Engine's own truth:
 *  the 30-day summary block plus that account's daily book lines. The agents' own tabs are
 *  never touched — this adds a tab that is always alive. */
function nbRefreshReportBooks_(fails) {
  var conns = readTab_('CONNECTIONS').filter(function (c) {
    return String(c.sheet_kind) === 'account_report' && String(c.status || '').toLowerCase() !== 'off';
  });
  if (!conns.length) return 0;
  var sum, daily;
  try {
    sum = enginePost_('backupDump', { table: 'account_summary', limit: 100 });
    daily = enginePost_('backupDump', { table: 'sales_daily', limit: 4000 });
  } catch (e) { fails.push('reportBooks: ' + String(e).slice(0, 60)); return 0; }
  var accCol = daily.header.indexOf('account'), dateCol = daily.header.indexOf('date');
  var done = 0;
  conns.forEach(function (c) {
    var acct = String(c.account_name || '').trim();
    try {
      var ss = SpreadsheetApp.openById(String(c.spreadsheet_id));
      var sh = ss.getSheetByName('ENGINE REPORT') || ss.insertSheet('ENGINE REPORT', 0);
      sh.clearContents();
      var out = [['M98M ENGINE REPORT — ' + acct], ['always alive: rewritten nightly from the portal engine (eBay API truth), ' + new Date().toISOString()], ['']];
      out.push(['30-DAY SUMMARY']);
      var mine = (sum.rows || []).filter(function (r) { return String(r[sum.header.indexOf('account')]).trim() === acct; });
      if (mine.length) {
        for (var i = 0; i < sum.header.length; i++) out.push([sum.header[i], mine[0][i]]);
      } else { out.push(['no orders in the last 30 days', '']); }
      out.push(['']);
      out.push(['DAILY BOOKS (newest first)']);
      out.push(daily.header);
      var rowsAcct = (daily.rows || []).filter(function (r) { return String(r[accCol]).trim() === acct; })
        .sort(function (a, b) { return String(b[dateCol]).localeCompare(String(a[dateCol])); }).slice(0, 60);
      rowsAcct.forEach(function (r) { out.push(r); });
      var width = Math.max.apply(null, out.map(function (r) { return r.length; }));
      var rect = out.map(function (r) { while (r.length < width) r.push(''); return r.map(function (x) { return x === null || x === undefined ? '' : x; }); });
      sh.getRange(1, 1, rect.length, width).setValues(rect);
      sh.getRange(1, 1).setFontWeight('bold');
      done++;
    } catch (e) { fails.push('report:' + acct + ' ' + String(e).slice(0, 50)); }
  });
  return done;
}

/** The run's own notebook. q = what is still to do, in order: 'T|file|table' (an Engine table),
 *  'P|file|tab' (a Portal DB tab), 'G|file' (the dated copy) and 'R' (the report books). */
function nbSave_(st) { PropertiesService.getScriptProperties().setProperty('BACKUP_RUN', JSON.stringify(st)); }
function nbLoad_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('BACKUP_RUN') || 'null'); } catch (e) { return null; }
}
function nbQueue_() {
  var q = [], keys = Object.keys(NB_FILES);
  keys.forEach(function (k) {
    NB_FILES[k].tables.forEach(function (t) { q.push('T|' + k + '|' + t); });
    (NB_FILES[k].portalTabs || []).forEach(function (t) { q.push('P|' + k + '|' + t); });
  });
  keys.forEach(function (k) { q.push('G|' + k); });
  q.push('R');
  return q;
}
function nbName_(job) { var p = job.split('|'); return p[0] === 'T' ? p[2] : p[0] === 'P' ? 'portal:' + p[2] : p[0] === 'G' ? 'copy:' + p[1] : 'reportBooks'; }

/** Take the run for this part, or null when there is nothing to do or another part is still working. The
 *  script lock is held only for this moment: the staff's own saves use the same lock. */
function nbClaim_(start) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return null;
  try {
    var st = nbLoad_(), now = Date.now();
    var open = !!(st && st.q && st.q.length);
    if (open && Number(st.busy) > now) return null;
    /* last night's never finished, or it stops at the same place every time: say so in the letter and close it */
    if (open && ((start && now - Number(st.at) > 12 * 3600000) || st.parts >= NB_MAX_PARTS)) {
      st.q.forEach(function (j) { st.fails.push('UNFINISHED:' + nbName_(j)); });
      st.q = [];
      nbSave_(st);
      nbStamp_(st);
      open = false;
    }
    if (!open) {
      if (!start) return null;
      st = { at: now, q: nbQueue_(), off: 0, ms: 0, tables: 0, rows: 0, copies: 0, books: 0, parts: 0, again: [], fails: [] };
    }
    st.busy = now + 390000;                                            // a part Google kills is picked up after this
    st.parts++;
    nbSave_(st);
    return st;
  } finally { lock.releaseLock(); }
}

function nbStamp_(st) {
  var stamp = { ok: st.fails.length === 0, tables: st.tables, rows: st.rows, fails: st.fails, copies: st.copies, report_books: st.books,
    parts: st.parts, secs: Math.round((Date.now() - Number(st.at)) / 1000) };
  try { enginePost_('backupStamp', stamp); } catch (e) { stamp.stampError = String(e).slice(0, 120); }
  PropertiesService.getScriptProperties().setProperty('BACKUP_LAST', JSON.stringify({ at: new Date().toISOString(), tables: st.tables, rows: st.rows, copies: st.copies, parts: st.parts, fails: st.fails }));
  return stamp;
}

/** One part of the run: jobs off the front of the queue until the time is up. A job that fails goes back once,
 *  ahead of the dated copies; failing twice puts it in the letter. The Engine is stamped only at the end, so
 *  "backed up" always means every table. */
function nbPart_(start, until) {
  var st = nbClaim_(start);
  if (!st) return { idle: true };
  var db = null, open = {};
  while (st.q.length && Date.now() < until) {
    var job = st.q[0], p = job.split('|'), finished = true;
    try {
      if (p[0] === 'T' || p[0] === 'P') {
        var ss = open[p[1]] || (open[p[1]] = nbFile_(p[1]));
        if (p[0] === 'T') {
          finished = nbPullTable_(ss, p[2], st, until);
          if (finished) { st.rows += st.off; st.tables++; }
        } else {
          db = db || getPortalDb_(false);
          st.rows += nbCopyPortalTab_(ss, db, p[2]); st.tables++;
        }
      } else if (p[0] === 'G') { nbGenerationCopy_(p[1]); st.copies++; }
      else { st.books = nbRefreshReportBooks_(st.fails); }
      if (!finished) break;
      st.q.shift();
    } catch (e) {
      st.q.shift();
      if (st.again.indexOf(job) < 0) {
        st.again.push(job);
        var at = 0;
        while (at < st.q.length && /^[TP]/.test(st.q[at]) && p[0] !== 'G') at++;
        st.q.splice(p[0] === 'G' ? st.q.length : at, 0, job);
      } else st.fails.push(nbName_(job) + ': ' + String(e && e.message || e).slice(0, 60));
    }
    SpreadsheetApp.flush();
    st.off = 0; st.ms = 0;
    nbSave_(st);
  }
  st.busy = 0;
  nbSave_(st);
  if (!st.q.length) return nbStamp_(st);
  return { more: st.q.length, next: nbName_(st.q[0]), row: st.off, parts: st.parts };
}

/** The nightly pull (rides nightlyBackup; first run rides the hourly sweep via the bootstrap). Starts the
 *  night's run, or carries on with one already open. */
function nightBackupPull() { return nbPart_(true, Date.now() + 240000); }

/** Carries on with an open run, from the 5-minute sweep. sweepStart = when that sweep began: a part ends four
 *  and a half minutes after it, before the next sweep. Returns null when no backup is waiting (one property read). */
function nightBackupResume(sweepStart) {
  var st = nbLoad_();
  if (!st || !st.q || !st.q.length || Number(st.busy) > Date.now()) return null;
  var until = Number(sweepStart) + 270000;
  if (until - Date.now() < 45000) return null;
  return nbPart_(false, until);
}

/* ------------------------------------------------------------------------------------------ */
/* The hourly Ali sweep: day tabs → Engine. Reads TODAY plus 3 days back per account, pulls the
 * eBay order id (first 'Order number' column), the AliExpress order number (the second — the
 * sheet's own capital-N 'Order Number'), and 'New Ali Link'; only filled values travel. */

function nbHeaderCols_(headers) {
  var ebayCol = -1, aliNumCol = -1, linkCol = -1, aliLinkCol = -1, seen = 0;
  for (var i = 0; i < headers.length; i++) {
    var n = bridgeNormalizeHeader_(String(headers[i] || ''));
    if (n === 'order number') { if (seen === 0) ebayCol = i; else if (aliNumCol < 0) aliNumCol = i; seen++; }
    /* 25 Aug: the sweep only ever looked for 'New Ali Link' — but TWO of the four order books
     * (AZHAR ABRT, Amna Baji) have no such column; they carry 'Ali Express Link' instead, and
     * that is the column processors actually fill. Accept either, preferring 'New Ali Link'
     * when a book has both. */
    if (n === 'new ali link' && linkCol < 0) linkCol = i;
    if (n === 'ali express link' && aliLinkCol < 0) aliLinkCol = i;
  }
  /* Return BOTH link columns. Preferring one is wrong: HAFIZA BHAJI has an empty 'New Ali Link'
   * and 8 filled rows in 'Ali Express Link' — the processors' real work was invisible because
   * the sweep looked only at the preferred-but-empty column. Each ROW takes whichever is set. */
  return { ebayCol: ebayCol, aliNumCol: aliNumCol, linkCol: linkCol, altLinkCol: aliLinkCol };
}

function aliSweep(deadline) {
  /* 28 Sept (owner forwarded a 'Exceeded maximum execution time' email for the hourly rider):
     this full sweep walks every order book × 7 days with no clock of its own, so a busy hour —
     or the 6-hour forced-full-read boundary — could run the 6-minute trigger to an OS kill,
     losing the whole hour's sweep AND the tail flush. A hard deadline lets it stop cleanly:
     the end-of-function engine flush then always runs, and any book not fully swept keeps its
     old fingerprint so the next hour resweeps it. Default 4 min for standalone/editor runs. */
  var swDeadline = (typeof deadline === 'number' && deadline > 0) ? deadline : (Date.now() + 240000);
  var conns = readTab_('CONNECTIONS').filter(function (c) {
    return String(c.sheet_kind) === 'order_processing' && String(c.status || '').toLowerCase() !== 'off';
  });
  var out = [], opened = 0, swDeferred = 0;
  /* 13 Sept (owner: "make the speed fast"): this hourly full sweep opened every order book and
     read EVERY column of seven day tabs each — 290 s at the top of every hour, exactly when the
     hourly users/cost push also runs, so staff clicks queued behind both. Two cuts: a book whose
     Drive lastUpdated has not moved since the last sweep is skipped (full read forced every 6 h),
     and a tab is read only across the columns the sweep uses, like the 5-minute fast path. */
  var swProps = PropertiesService.getScriptProperties();
  var swMap = {};
  try { swMap = JSON.parse(swProps.getProperty('ALI_SWEEP_FP') || '{}') || {}; } catch (e) { swMap = {}; }
  var swSkipped = 0;
  conns.forEach(function (c) {
    if (Date.now() > swDeadline) { swDeferred++; return; }   // out of budget — leave this book, its fingerprint untouched so next hour resweeps it
    var bookId = String(c.spreadsheet_id);
    var stamp = '';
    try { stamp = String(DriveApp.getFileById(bookId).getLastUpdated().getTime()); } catch (e) { stamp = ''; }
    var prev = swMap[bookId] || {};
    if (stamp && prev.stamp === stamp && (Date.now() - Number(prev.at || 0)) < 6 * 3600000) { swSkipped++; return; }
    var ss;
    try { ss = SpreadsheetApp.openById(bookId); } catch (e) { return; }
    var sheets = ss.getSheets();
    var bookDone = true;
    for (var back = 0; back <= 6; back++) {
      if (Date.now() > swDeadline) { bookDone = false; break; }   // partial book — do NOT fingerprint it, so it is reswept next hour
      /* UK day, like the tabs themselves — see aliSweepFast. Asking Karachi put the window a
         day ahead, so back=0 hunted a tab that does not exist yet and the far end of the range
         lost a real day off the bottom. */
      var ymd = Utilities.formatDate(new Date(Date.now() - back * 86400000), 'Europe/London', 'yyyy-MM-dd');
      var candidates = ordersDayTabCandidates_(ymd);
      for (var s = 0; s < sheets.length; s++) {
        if (!ordersTabIsCandidate_(sheets[s].getName(), candidates)) continue;
        opened++;
        /* DISPLAY values, not raw: a 16-digit Ali order number in a numeric cell loses its last
         * digit to float precision through getValues — the display string is what was typed.
         * 13 Sept: column-limited — header row first, then only the span the sweep uses. */
        var sheet0 = sheets[s];
        var lastRow0 = sheet0.getLastRow(), lastCol0 = sheet0.getLastColumn();
        if (lastRow0 < 2 || lastCol0 < 1) continue;
        var head0 = sheet0.getRange(1, 1, 1, lastCol0).getDisplayValues()[0];
        var cols = nbHeaderCols_(head0);
        var idx0 = [cols.ebayCol, cols.aliNumCol, cols.linkCol, cols.altLinkCol].filter(function (i) { return i >= 0; });
        var values = [head0];
        if (idx0.length) {
          var minC0 = Math.min.apply(null, idx0), maxC0 = Math.max.apply(null, idx0);
          var body0 = sheet0.getRange(2, minC0 + 1, lastRow0 - 1, maxC0 - minC0 + 1).getDisplayValues();
          for (var bi = 0; bi < body0.length; bi++) {
            var full = new Array(lastCol0);
            for (var ci = 0; ci < body0[bi].length; ci++) full[minC0 + ci] = body0[bi][ci];
            values.push(full);
          }
        }
        if (values.length < 2) continue;
        /* altLinkCol belongs in this gate. nbHeaderCols_ returns it precisely so the per-row
           fallback below can reach 'Ali Express Link' when a book has no 'New Ali Link' column —
           but leaving it out here skipped the whole TAB before a single row was read, cancelling
           that fix for exactly the books it was written for. Passes today only because every live
           book still carries a second 'Order Number'; it fires the moment one is renamed. */
        if (cols.ebayCol < 0 || (cols.aliNumCol < 0 && cols.linkCol < 0 && cols.altLinkCol < 0)) continue;
        for (var r = 1; r < values.length; r++) {
          var id = String(values[r][cols.ebayCol] || '').trim();
          if (!/^\d{2}-\d{5}-\d{5}$/.test(id)) continue;
            var num = cols.aliNumCol >= 0 ? String(values[r][cols.aliNumCol] || '').replace(/\D/g, '') : '';
          var link = cols.linkCol >= 0 ? String(values[r][cols.linkCol] || '').trim() : '';
          if (!link && cols.altLinkCol >= 0) link = String(values[r][cols.altLinkCol] || '').trim();
          if (num.length < 8) num = '';
          if (link.indexOf('https://') !== 0) link = '';
          if (num || link) out.push({ order_id: id, ali_order: num, ali_link: link });
        }
        break;                                             // one tab per date is enough
      }
    }
    if (bookDone) swMap[bookId] = { stamp: stamp, at: Date.now() };   // fingerprint a fully-swept book only
  });
  var written = 0;
  for (var i = 0; i < out.length; i += 400) {
    var res = enginePost_('syncAliOrders', { rows: out.slice(i, i + 400) });
    written += Number(res.written) || 0;
  }
  try { swProps.setProperty('ALI_SWEEP_FP', JSON.stringify(swMap).slice(0, 8000)); } catch (e) {}
  PropertiesService.getScriptProperties().setProperty('ALI_SWEEP_LAST',
    JSON.stringify({ at: new Date().toISOString(), tabs: opened, found: out.length, written: written, skipped_books: swSkipped, deferred_books: swDeferred }));
  return { accounts: conns.length, tabs: opened, found: out.length, written: written, skipped_books: swSkipped, deferred_books: swDeferred };
}

/* ------------------------------------------------------------------------------------------ */

/** The hourly ride (called from runMissedCheckpointSweep): the Ali sweep every hour, plus the
 *  one-time first backup — until the backup files exist, night one must not wait for the nightly
 *  trigger to come around. After the first run the property exists and this is sweep-only. */
/** One-shot: until the backup files exist, run the whole first cycle (sweep + backup) from
 *  whichever trigger reaches here first — the 5-minute loss sweep carries it so night one
 *  starts within minutes, not at the hourly trigger's leisure. Pure no-op ever after. */
function nightWatchBootstrapOnce_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('BACKUP_SS_MONEY')) return;
  if (props.getProperty('NW_BOOT_LOCK')) return;                    // a 6-min run must not double-start
  props.setProperty('NW_BOOT_LOCK', new Date().toISOString());
  try {
    try { aliSweep(); }
    catch (e) { logActivity_('trigger', 'ERROR:aliSweep', '', '', '', String(e && e.stack || e).slice(0, 300)); }
    try { nightBackupPull(); }
    catch (e) { logActivity_('trigger', 'ERROR:firstBackup', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  } finally {
    props.deleteProperty('NW_BOOT_LOCK');
  }
}

/** R8 (Hasib 25 Aug: "make speed fast of the working of tracking and other things").
 * The full aliSweep walks 7 days × every account — far too heavy for a 5-minute trigger. This
 * one reads ONLY today's tab per account, so an Ali number typed by a processor reaches the
 * portal within ~5 minutes instead of up to an hour. The hourly full sweep still backfills
 * anything this misses (a late edit on an older tab). */
function aliSweepFast() {
  var conns = readTab_('CONNECTIONS').filter(function (c) {
    return String(c.sheet_kind) === 'order_processing' && String(c.status || '').toLowerCase() !== 'off';
  });
  /* The day tabs are named on the UK trading day, not Pakistan's. Asking Karachi for "today"
     put this four hours ahead: between 19:00 and 23:00 UTC it hunted for a tab that does not
     exist yet and pushed nothing, every night. The hourly full sweep backfilled it, so this cost
     latency rather than data — but the 5-minute sweep was dead for a third of the evening. Try
     the UK day first and keep the Karachi day as a fallback, so a book named either way is read. */
  var ymd = Utilities.formatDate(new Date(), 'Europe/London', 'yyyy-MM-dd');
  var ymdPkt = Utilities.formatDate(new Date(), 'Asia/Karachi', 'yyyy-MM-dd');
  var candidates = ordersDayTabCandidates_(ymd);
  if (ymdPkt !== ymd) {
    ordersDayTabCandidates_(ymdPkt).forEach(function (c) {
      if (candidates.indexOf(c) < 0) candidates.push(c);
    });
  }
  var out = [], tabs = 0;
  /* Hard budget: this shares the 5-minute trigger with the loss sweep, and Apps Script kills a
   * run at 6 minutes. Whatever is read by the cutoff is pushed; the rest catches the next tick
   * (5 minutes) or the hourly full sweep. Never let the fast path starve its neighbours. */
  var deadline = Date.now() + 90000;
  /* 13 Sept (owner: "make the speed fast"): this opened EVERY order book every five minutes —
     the heaviest recurring cost in the project (30–60 s per tick, all day). Drive's lastUpdated
     is one metadata call per book: a book nobody edited since the last fast sweep is skipped;
     every book is still read at least every 30 minutes as a safety net. */
  var fpProps = PropertiesService.getScriptProperties();
  var fpMap = {};
  try { fpMap = JSON.parse(fpProps.getProperty('ALI_FAST_FP') || '{}') || {}; } catch (e) { fpMap = {}; }
  var skipped = 0;
  conns.forEach(function (c) {
    if (Date.now() > deadline) return;
    var bookId = String(c.spreadsheet_id);
    var stamp = '';
    try { stamp = String(DriveApp.getFileById(bookId).getLastUpdated().getTime()); } catch (e) { stamp = ''; }
    var prev = fpMap[bookId] || {};
    if (stamp && prev.stamp === stamp && (Date.now() - Number(prev.at || 0)) < 1800000) { skipped++; return; }
    var ss;
    try { ss = SpreadsheetApp.openById(bookId); } catch (e) { return; }
    fpMap[bookId] = { stamp: stamp, at: Date.now() };
    var sheets = ss.getSheets();
    for (var s = 0; s < sheets.length; s++) {
      if (!ordersTabIsCandidate_(sheets[s].getName(), candidates)) continue;
      tabs++;
      /* COLUMN-LIMITED read (25 Aug): getDataRange() pulls every column of a populated day tab —
       * it cost 3s on empty tabs at dawn but 102s once the team filled them, and this rides the
       * 5-minute trigger. Read the header row, then ONLY the span of columns actually needed. */
      var sheet = sheets[s];
      var lastRow = sheet.getLastRow(), lastCol = sheet.getLastColumn();
      if (lastRow < 2 || lastCol < 1) break;
      var cols = nbHeaderCols_(sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0]);
      if (cols.ebayCol < 0 || (cols.aliNumCol < 0 && cols.linkCol < 0 && cols.altLinkCol < 0)) break;   // altLinkCol: see aliSweep
      var idxs = [cols.ebayCol, cols.aliNumCol, cols.linkCol, cols.altLinkCol].filter(function (i) { return i >= 0; });
      var minC = Math.min.apply(null, idxs), maxC = Math.max.apply(null, idxs);
      var span = sheet.getRange(2, minC + 1, lastRow - 1, maxC - minC + 1).getDisplayValues();
      for (var r = 0; r < span.length; r++) {
        var row = span[r];
        var id = String(row[cols.ebayCol - minC] || '').trim();
        if (!/^\d{2}-\d{5}-\d{5}$/.test(id)) continue;
        var num = cols.aliNumCol >= 0 ? String(row[cols.aliNumCol - minC] || '').replace(/\D/g, '') : '';
        var link = cols.linkCol >= 0 ? String(row[cols.linkCol - minC] || '').trim() : '';
        if (!link && cols.altLinkCol >= 0) link = String(row[cols.altLinkCol - minC] || '').trim();
        if (num.length < 8) num = '';
        if (link.indexOf('https://') !== 0) link = '';
        if (num || link) out.push({ order_id: id, ali_order: num, ali_link: link });
      }
      break;                                               // today's tab only
    }
  });
  var written = 0;
  for (var i = 0; i < out.length; i += 400) {
    var res = enginePost_('syncAliOrders', { rows: out.slice(i, i + 400) });
    written += Number(res.written) || 0;
  }
  try { fpProps.setProperty('ALI_FAST_FP', JSON.stringify(fpMap).slice(0, 8000)); } catch (e) {}
  return { tabs: tabs, found: out.length, written: written };
}

function nightWatchHourlyRide(t0) {
  /* 28 Sept: budgeted against the 6-minute trigger clock. The Ali sweep (the one Order
     Processors wait on) gets the first 4 minutes and stops itself cleanly; the cheaper riders
     run only while under 5 minutes, so the trigger always finishes on its own instead of being
     killed. Anything skipped a busy hour is picked up next hour (all are hourly + idempotent). */
  var rideStart = (typeof t0 === 'number' && t0 > 0) ? t0 : Date.now();
  var underBudget = function () { return (Date.now() - rideStart) < 300000; };
  try { aliSweep(rideStart + 240000); }
  catch (e) { logActivity_('trigger', 'ERROR:aliSweep', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  /* R8 rides: link-request sweep hourly; the weekly review nudge is a cheap no-op most hours. */
  if (typeof orderLinkSweep === 'function' && underBudget()) {
    try { orderLinkSweep(); }
    catch (e) { logActivity_('trigger', 'ERROR:orderLinkSweep', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  }
  if (typeof reviewWatch === 'function' && underBudget()) {
    try { reviewWatch(); }
    catch (e) { logActivity_('trigger', 'ERROR:reviewWatch', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  }
  if (underBudget() && !PropertiesService.getScriptProperties().getProperty('BACKUP_SS_MONEY')) {
    try { nightBackupPull(); }
    catch (e) { logActivity_('trigger', 'ERROR:firstBackup', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  }
}

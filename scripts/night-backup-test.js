/* The nightly backup in parts (apps-script/NightBackup.gs), run against stand-ins for Google and the Engine with a clock
   of its own.  node scripts/night-backup-test.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'NightBackup.gs'), 'utf8');
let ok = 0, bad = 0;
const t = (name, pass, more) => { if (pass) ok++; else { bad++; console.log('FAIL', name, more === undefined ? '' : JSON.stringify(more)); } };

function world(opt) {
  opt = opt || {};
  const w = { now: Date.parse('2026-12-29T23:05:55Z'), props: {}, files: {}, stamps: [], copies: [], calls: 0, killAt: Infinity, failing: {}, locked: false };
  /* once Google has ended a part nothing it does counts any more, a caught error included */
  const tick = ms => { w.now += ms; if (w.now > w.killAt) { w.now = Math.min(w.now, w.killAt + 1); const e = new Error('KILLED'); e.killed = true; throw e; } };
  class Sheet {
    constructor(n) { this.n = n; this.g = []; this.max = 1000; }
    getMaxRows() { return this.max; }
    insertRowsAfter(a, n) { this.max += n; }
    getLastRow() { for (let i = this.g.length; i > 0; i--) if ((this.g[i - 1] || []).some(c => c !== '' && c !== undefined)) return i; return 0; }
    getLastColumn() { return this.g.reduce((m, r) => { let k = 0; (r || []).forEach((c, i) => { if (c !== '' && c !== undefined) k = i + 1; }); return Math.max(m, k); }, 0); }
    clearContents() { this.g = []; }
    appendRow(r) { this.g.push(r.slice()); }
    deleteRows(a, n) { this.g.splice(a - 1, n); }
    getDataRange() { return { getValues: () => this.g.map(r => r.slice()) }; }
    getRange(r, c, h, wd) {
      const S = this;
      return {
        setValue(v) { (S.g[r - 1] = S.g[r - 1] || [])[c - 1] = v; },
        setValues(v) {
          if (v.length !== h || v.some(x => x.length !== wd)) throw new Error('shape');
          if (r + h - 1 > S.max) throw new Error('outside the sheet');
          tick(h * 0.75);   /* measured: ads_daily 95 s, orders 80 s */
          v.forEach((x, i) => { const row = S.g[r - 1 + i] = S.g[r - 1 + i] || []; x.forEach((y, j) => { row[c - 1 + j] = y; }); });
        },
        clearContent() { for (let i = 0; i < h; i++) { const row = S.g[r - 1 + i]; if (row) for (let j = 0; j < wd; j++) row[c - 1 + j] = ''; } },
        setFontWeight() {},
      };
    }
  }
  class Book { constructor(id) { this.id = id; this.s = {}; } getId() { return this.id; } getSheetByName(n) { return this.s[n] || null; } insertSheet(n) { return (this.s[n] = new Sheet(n)); } }
  const portal = new Book('portal');
  w.engine = Object.assign({ orders: 49855, ads_daily: 159344, trackings: 45817, feedback: 32471, alert_log: 33858, audit: 30419, violations: 0 }, opt.engine);
  w.portal = portal; w.tick = tick;
  const ctx = {
    console, JSON, Math, Number, String, Object, Array, Error, isFinite,
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(w.now); } static now() { return w.now; } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in w.props ? w.props[k] : null), setProperty: (k, v) => { tick(0); if (String(v).length > 9000) throw new Error('property too long'); w.props[k] = String(v); }, deleteProperty: k => { delete w.props[k]; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => !w.locked, releaseLock() {} }) },
    SpreadsheetApp: { flush() {}, create: n => { const b = new Book('id' + Object.keys(w.files).length); w.files[b.id] = b; b.title = n; return b; }, openById: id => { if (!w.files[id]) throw new Error('gone'); return w.files[id]; } },
    DriveApp: { getFileById: id => ({ makeCopy: n => { tick(5000); if (w.failing['copy']) throw new Error('drive'); w.copies.push(n); } }) },
    Utilities: { formatDate: () => '2026-12-30' },
    backupFolder_: () => ({}), getPortalDb_: () => portal, readTab_: () => [], logActivity_() {},
    enginePost_: (a, p) => {
      if (a === 'backupStamp') { w.stamps.push(p); return {}; }
      w.calls++; tick(700);
      const f = w.failing[p.table]; if (f > 0) { w.failing[p.table]--; throw new Error('engine 503'); }
      const n = p.table in w.engine ? w.engine[p.table] : 40, rows = [];
      for (let i = p.offset; i < Math.min(n, p.offset + p.limit); i++) rows.push([p.table + i, i, w.gen || 'a']);
      return { header: rows.length ? ['id', 'n', 'v'] : [], rows, done: rows.length < p.limit };
    },
  };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  ctx.NB_FILES.BACKUP_SS_OFFICE.portalTabs.forEach(n => { const s = portal.insertSheet(n); for (let i = 0; i < 31; i++) s.appendRow(['h' + i, i]); });
  w.ctx = ctx; w.st = () => JSON.parse(w.props.BACKUP_RUN || 'null');
  w.tab = name => { for (const b of Object.values(w.files)) if (b.s[name]) return b.s[name]; return null; };
  /* the 5-minute sweeps, until the run is closed */
  w.sweeps = max => { let n = 0; while (n < max && w.st() && w.st().q.length) { n++; const a = w.now; try { ctx.nightBackupResume(w.now - 10000); } catch (e) { if (!e.killed) throw e; } w.longest = Math.max(w.longest || 0, w.now - a); w.killAt = Infinity; w.now = Math.max(a + 300000, w.now); } return n; };
  return w;
}

{ // a whole night
  const w = world(), a = w.now;
  const first = w.ctx.nightBackupPull();
  t('the first part stops inside its time', w.now - a < 260000, w.now - a);
  t('and leaves the rest open', first.more > 0 && w.stamps.length === 0, first);
  w.now += 60000;
  const n = w.sweeps(20);
  t('finished within a few sweeps', n >= 1 && n <= 4, n);
  t('no part outlives the next sweep', w.longest < 290000, w.longest);
  const s = w.stamps[0];
  t('one stamp, clean, every table and tab', w.stamps.length === 1 && s.ok && s.tables === 49 && !s.fails.length, s);
  t('seven dated copies', w.copies.length === 7, w.copies);
  t('the big table is whole', w.tab('ads_daily').getLastRow() === 159345, w.tab('ads_daily').getLastRow());
  const g = w.tab('ads_daily').g; t('no gap, no row twice', g.slice(1).every((r, i) => r[1] === i));
  t('an empty table says so', /^\(empty on/.test(w.tab('violations').g[0][0]));
  t('the last ones are there', w.tab('sync_state').getLastRow() === 41 && w.tab('CONFIG').getLastRow() === 31);
  t('nothing more to do afterwards', w.ctx.nightBackupResume(w.now) === null);
}
{ // a table that shrank, a column that went
  const w = world({ engine: { orders: 300 } });
  w.ctx.nightBackupPull(); w.sweeps(20);
  w.tab('orders').g[0][3] = 'old'; w.tab('orders').g[5][3] = 'x'; w.engine.orders = 120; w.gen = 'b'; w.now += 23 * 3600000;
  w.ctx.nightBackupPull(); w.sweeps(20);
  const s = w.tab('orders');
  t('rows and columns of the old copy are gone', s.getLastRow() === 121 && s.getLastColumn() === 3 && s.g[120][2] === 'b', [s.getLastRow(), s.getLastColumn()]);
  t('a second clean stamp', w.stamps.length === 2 && w.stamps[1].ok, w.stamps);
}
{ // a table that fails once, one that always fails
  const w = world(); w.failing = { cases: 1, sourcing: 99 };
  w.ctx.nightBackupPull(); w.sweeps(20);
  t('once is retried, twice is reported, the rest is saved', w.stamps[0].tables === 48 && w.stamps[0].fails.length === 1 && /^sourcing/.test(w.stamps[0].fails[0]) && !w.stamps[0].ok, w.stamps[0]);
}
{ // Google ends a part in the middle of a table
  const w = world(); w.killAt = w.now + 150000;
  try { w.ctx.nightBackupPull(); } catch (e) { /* killed */ }
  w.killAt = Infinity;
  t('not touched while the dead part could still be working', w.ctx.nightBackupResume(w.now) === null);
  w.sweeps(20);
  t('picked up after it and finished', w.stamps.length === 1 && w.stamps[0].ok && w.stamps[0].tables === 49, w.stamps);
  t('whole after the kill', w.tab('ads_daily').g.slice(1).every((r, i) => r[1] === i));
}
{ // two at once, and the lock held by staff
  const w = world(); w.ctx.nightBackupPull(); const st = w.st(); st.busy = w.now + 60000; w.props.BACKUP_RUN = JSON.stringify(st);
  t('a second part does not start beside the first', w.ctx.nightBackupPull().idle === true);
  st.busy = 0; w.props.BACKUP_RUN = JSON.stringify(st); w.locked = true;
  t('nor while the lock is held', w.ctx.nightBackupPull().idle === true);
}
{ // a run that can never finish
  const w = world(); w.ctx.nightBackupPull(); const st = w.st(); st.parts = 15; w.props.BACKUP_RUN = JSON.stringify(st);
  t('closed and named after fifteen parts', w.ctx.nightBackupResume(w.now).idle === true && w.stamps.length === 1 && !w.stamps[0].ok && /^UNFINISHED:/.test(w.stamps[0].fails[0]) && !w.st().q.length, w.stamps);
}
{ // yesterday's run left open
  const w = world(); w.ctx.nightBackupPull(); w.now += 24 * 3600000;
  w.ctx.nightBackupPull();
  t('yesterday is reported and tonight begins again', w.stamps.length === 1 && !w.stamps[0].ok && w.st().parts === 1 && w.st().q.length > 40, w.st());
}
console.log('night backup: ' + ok + ' passed, ' + bad + ' failed');
process.exit(bad ? 1 : 0);

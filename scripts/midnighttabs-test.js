/* midnighttabs-test.js — the two month tabs of Midnight Return Tasks (2 Jan 2027). `node scripts/midnighttabs-test.js` from the repo root.
   The helpers run as they stand in the worker, against a pretend sheet; nothing leaves this machine. */
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'engine', 'worker.js'), 'utf8');
const i = src.indexOf('/* MIDTABS-PURE-BEGIN */'), j = src.indexOf('/* MIDTABS-PURE-END */'); if (i < 0 || j < 0) { console.log('FAIL: markers'); process.exit(1); }
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
let book = {}, down = {}, wrote = [];
async function bridge(cfg, q) {
  if (down[q.tab]) throw new Error('bridge: ' + down[q.tab]);
  const t = book[q.tab]; if (!t) throw new Error('bridge: no tab ' + q.tab);
  if (q.action === 'rows') return { headers: t.h.slice(), rows: t.r.map((c, n) => ({ _row: n + 2, cells: c.slice() })) };
  const row = t.r[q.row - 2] || [];
  if (q.guard && String(row[q.guard.col - 1] || '') !== String(q.guard.value)) return { ok: false, note: 'guard: another row' };
  wrote.push(q.tab + ':' + q.row + ':' + Object.keys(q.cells).join(',')); return { ok: true };
}
const A = new Function('returnsBridge', src.slice(i, j) + '\nreturn { midnightTabs, midnightRows, midnightRowset, midCol };')(bridge);
const cfg = { midnightTab: 'JANUARY' }, H = ['ACCOUNT', 'ID NUMBER', 'APPROVAL', 'SYSTEM RESULT'];
const no = async (f) => { try { await f(); return ''; } catch (e) { return String(e.message); } };
(async () => {
  ok(A.midnightTabs(cfg).join() === 'JANUARY,DECEMBER' && A.midnightTabs({ midnightTab: 'FEBRUARY' }).join() === 'FEBRUARY,JANUARY', 'this month, then the one before, over the new year too');
  ok(A.midnightTabs({ midnightTab: 'Main Sheet' }).join() === 'Main Sheet', 'a tab that is no month stands alone');
  /* this month empty, last month with rows still waiting: the fault of 1-2 January */
  book = { JANUARY: { h: H, r: [] }, DECEMBER: { h: H, r: [['a', '11', '', ''], ['b', '12', '', '']] } };
  let s = await A.midnightRows(cfg);
  ok(s.rows.length === 2 && s.rows.every(r => r._tab === 'DECEMBER') && s.label === 'DECEMBER + JANUARY', 'an empty new tab hides no row of the old one');
  /* this month's tab not made yet */
  delete book.JANUARY; s = await A.midnightRows(cfg);
  ok(s.rows.length === 2 && s.missing.join() === 'JANUARY' && !s.errors.length, 'a missing tab is named, the other is still read');
  /* a tab that did not answer is not "missing" */
  book.JANUARY = { h: H, r: [['c', '21', '', '']] }; down = { DECEMBER: 'timed out' }; s = await A.midnightRows(cfg);
  ok(s.rows.length === 1 && s.errors.length === 1 && !s.missing.length, 'a tab that did not answer is an error');
  down.JANUARY = 'timed out'; ok(/timed out/.test(await no(() => A.midnightRows(cfg))), 'no tab read at all throws'); down = {};
  /* columns in another order on the old tab */
  book.DECEMBER = { h: ['ID NUMBER', 'NOTE', 'account ', 'SYSTEM RESULT', 'APPROVAL'], r: [['11', 'n', 'a', 'res', 'yes']] };
  s = await A.midnightRows(cfg); const d = s.rows[1];
  ok(d.cells.slice(0, 4).join() === 'a,11,yes,res' && s.headers[4] === 'NOTE' && d.cells[4] === 'n', 'cells are laid under the right headers');
  ok(A.midCol(d, 1) === 1 && A.midCol(d, 2) === 5 && A.midCol(d, 3) === 4 && A.midCol(s.rows[0], 2) === 3 && A.midCol(d, -1) === 0, 'a write goes to the column of the row\u2019s own tab');
  book.DECEMBER = { h: ['ACCOUNT', 'ID NUMBER'], r: [['a', '11']] }; s = await A.midnightRows(cfg);
  ok(A.midCol(s.rows[1], 2) === 0, 'a column the old tab does not have is never written');
  /* writes */
  book = { JANUARY: { h: H, r: [['c', '21', '', '']] }, DECEMBER: { h: H, r: [['a', '11', '', '']] } };
  const body = (v) => ({ row: 2, cells: { 4: 'x' }, guard: { col: 2, value: v } });
  await A.midnightRowset(cfg, 'DECEMBER', body('11')); await A.midnightRowset(cfg, '', body('11')); await A.midnightRowset(cfg, '', body('21'));
  ok(wrote.join(' ') === 'DECEMBER:2:4 DECEMBER:2:4 JANUARY:2:4', 'each answer on its own tab, known or found by its ID: ' + wrote.join(' '));
  wrote = []; ok(/another row/.test(await no(() => A.midnightRowset(cfg, 'DECEMBER', body('21')))) && !wrote.length, 'a row that is not that ID is refused, and said');
  ok(/another row/.test(await no(() => A.midnightRowset(cfg, '', body('99')))) && !wrote.length, 'an ID on neither tab is refused');
  delete book.JANUARY; await A.midnightRowset(cfg, '', body('11')); ok(wrote.join() === 'DECEMBER:2:4', 'a missing new tab does not stop a write on the old one');
  console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'PASS midnight tabs'); process.exit(fails.length ? 1 : 0);
})();

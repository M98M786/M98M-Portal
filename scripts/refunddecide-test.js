/* refunddecide-test.js — Approve / Disapprove on the refund box, against a busy sheet (2 Jan 2027). `node scripts/refunddecide-test.js`
   from the repo root (node 22 or later, for its own SQLite). A pretend sheet and a database in memory; nothing leaves this machine. */
'use strict';
const fs = require('fs'), path = require('path');
let DatabaseSync; try { ({ DatabaseSync } = require('node:sqlite')); } catch (e) { console.log('SKIP: this node has no node:sqlite'); process.exit(0); }
const src = fs.readFileSync(path.join(__dirname, '..', 'engine', 'worker.js'), 'utf8');
const cut = (n) => { const i = src.indexOf('/* ' + n + '-PURE-BEGIN */'), j = src.indexOf('/* ' + n + '-PURE-END */'); if (i < 0 || j < 0) { console.log('FAIL: markers ' + n); process.exit(1); } return src.slice(i, j); };
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const sq = new DatabaseSync(':memory:');
sq.exec("CREATE TABLE portal_config (key TEXT PRIMARY KEY, value TEXT, updated_at TEXT); CREATE TABLE audit (actor TEXT, action TEXT, target TEXT, old TEXT, new TEXT, at TEXT)");
/* D1's shape over SQLite: ?1, ?2 … bound by number */
const DB = { prepare(sql) { let a = []; const st = () => sq.prepare(sql), arg = () => { const o = {}; a.forEach((v, i) => { o['?' + (i + 1)] = v; }); return a.length ? [o] : []; };
  return { bind(...x) { a = x; return this; }, async run() { return { meta: { changes: Number(st().run(...arg()).changes) } }; }, async all() { return { results: st().all(...arg()) }; }, async first() { return st().get(...arg()) || null; } }; } };
const env = { DB }, H = ['ACCOUNT', 'ID NUMBER', 'APPROVAL', 'SYSTEM RESULT'];
let book, busy = 0, reads = 0, onWrite = null;
const BUSY = () => Object.assign(new Error('bridge: the sheet is busy with another job'), { busy: true });
async function bridge(cfg, q) {
  if (busy > 0) { busy--; throw BUSY(); }
  const t = book[q.tab]; if (!t) throw new Error('bridge: no tab ' + q.tab);
  if (q.action === 'rows') { reads++; return { headers: H, rows: t.map((c, n) => ({ _row: n + 2, cells: c.slice() })) }; }
  const row = t[q.row - 2]; if (!row || row[q.guard.col - 1] !== q.guard.value) return { ok: false, note: 'guard' };
  for (const k of Object.keys(q.cells)) { const v = q.cells[k]; row[k - 1] = v && v.value ? v.value : v; }
  if (onWrite) await onWrite(q); return { ok: true, notes: [] };
}
const A = new Function('returnsBridge', 'returnsCfg', 'csAutoUk', 'CS_AUTO_APPROVAL_COL', 'CS_AUTO_RESULT_COL', cut('BRIDGEWORDS') + cut('MIDTABS') + cut('DECIDE') + '\nreturn { bridgeWords, BRIDGE_BUSY_RE, ensureRefundDecide, csRefundDecideRunner };')(bridge, async () => ({ midnightTab: 'JANUARY' }), () => 'now', 'APPROVAL', 'SYSTEM RESULT');
const press = (id, dec, tab, row, at) => sq.prepare("INSERT OR REPLACE INTO cs_refund_decide (id, decision, mgmt, who, row_no, tab, at) VALUES (?, ?, 1, 'Someone', ?, ?, ?)").run(id, dec, row, tab, at || new Date().toISOString());
const list = (rows) => sq.prepare("INSERT OR REPLACE INTO portal_config (key, value) VALUES ('cs_refund_sheet', ?)").run(JSON.stringify({ rows }));
const box = (id) => JSON.parse(sq.prepare("SELECT value FROM portal_config").get().value).rows.find(r => r.id === id);
const left = () => sq.prepare('SELECT * FROM cs_refund_decide').all(), due = () => sq.exec("UPDATE cs_refund_decide SET next_at = ''");
(async () => {
  /* the words */
  const ar = '\u0645\u0647\u0644\u0629 \u0627\u0644\u062A\u0623\u0645\u064A\u0646: \u0643\u0627\u0646\u062A \u0647\u0646\u0627\u0643 \u0639\u0645\u0644\u064A\u0629';
  ok(A.bridgeWords(ar) === 'the sheet is busy with another job' && A.bridgeWords('bridge: ' + ar) === 'the sheet is busy with another job', 'the Arabic lock message');
  ok(/busy/.test(A.bridgeWords('Time-out van vergrendeling')) && /busy/.test(A.bridgeWords('Lock timeout: another process was holding the lock for too long.')), 'Dutch and English');
  ok(A.bridgeWords('\u062E\u0637\u0623 \u0622\u062E\u0631') === 'Google Sheets answered with an error of its own' && !A.BRIDGE_BUSY_RE.test('\u062E\u0637\u0623'), 'another foreign error is not called busy');
  ok(A.bridgeWords('no tab JANUARY') === 'no tab JANUARY' && A.bridgeWords('row 5 \u2014 \u00A33 \u2019') === 'row 5 \u2014 \u00A33 \u2019', 'English stays as it is');
  await A.ensureRefundDecide(env);
  const fresh = () => { book = { JANUARY: [], DECEMBER: [['a', '11', '', ''], ['b', '12', '', ''], ['c', '13', '', 'REFUNDED \u00A35.00']] }; list([{ id: '11', row: 2, state: 'PENDING' }, { id: '12', row: 3, state: 'PENDING' }, { id: '13', row: 4, state: 'PENDING' }]); sq.exec('DELETE FROM cs_refund_decide; DELETE FROM audit'); reads = 0; busy = 0; onWrite = null; };
  /* two presses, one reading of the sheet */
  fresh(); press('11', 'APPROVE', '', 2); press('12', 'DISAPPROVE', 'DECEMBER', 3); await A.csRefundDecideRunner(env, 0);
  ok(book.DECEMBER[0][2] === 'Approved by M98M' && /^APPROVED in the portal by Someone/.test(book.DECEMBER[0][3]) && book.DECEMBER[1][2] === 'Disapproved' && !left().length && reads === 2, 'both written, each on its own row, the sheet read once: ' + reads);
  ok(box('11').state === 'APPROVED' && box('11').tab === 'DECEMBER' && box('12').state === 'DISAPPROVED' && sq.prepare('SELECT COUNT(*) AS n FROM audit').get().n === 2, 'the page and the audit know');
  /* busy: kept, no error on the page, written later */
  fresh(); busy = 2; press('11', 'APPROVE', '', 2); await A.csRefundDecideRunner(env, 0);
  ok(left().length === 1 && left()[0].tries === 1 && left()[0].run_at === '' && !box('11').err && !book.DECEMBER[0][2], 'a busy sheet keeps the decision');
  await A.csRefundDecideRunner(env, 0); ok(!book.DECEMBER[0][2], 'not hammered: it waits its seconds');
  due(); await A.csRefundDecideRunner(env, 0); ok(book.DECEMBER[0][2] === 'Approved by M98M' && !left().length, 'written when the sheet is free');
  /* only last month's tab was busy: not "gone", later */
  fresh(); press('11', 'APPROVE', 'DECEMBER', 2); const B = book.DECEMBER; let n = 0; Object.defineProperty(book, 'DECEMBER', { get() { if (!n++) throw BUSY(); return B; } });
  await A.csRefundDecideRunner(env, 0); ok(left().length === 1 && !box('11').err, 'half a reading never says the row is gone');
  /* real reasons end it, said on the row */
  fresh(); press('13', 'APPROVE', '', 4); await A.csRefundDecideRunner(env, 0); ok(!left().length && /already refunded/.test(box('13').err) && !book.DECEMBER[2][2], 'an already refunded row is not touched');
  fresh(); busy = 2; press('11', 'APPROVE', '', 2, new Date(Date.now() - 46 * 60000).toISOString()); await A.csRefundDecideRunner(env, 0); ok(!left().length && /press again/.test(box('11').err), 'after 45 minutes it says so');
  /* another pass at work is left alone; a dead one is taken over */
  fresh(); press('11', 'APPROVE', '', 2); press('12', 'APPROVE', '', 3); sq.prepare("UPDATE cs_refund_decide SET run_at = ? WHERE id = '12'").run(new Date().toISOString() + '#x'); await A.csRefundDecideRunner(env, 0); ok(left().length === 2 && !reads, 'one pass at a time');
  sq.prepare("UPDATE cs_refund_decide SET run_at = ? WHERE id = '12'").run(new Date(Date.now() - 80000).toISOString() + '#x'); await A.csRefundDecideRunner(env, 0); ok(!left().length && book.DECEMBER[1][2] === 'Approved by M98M', 'a pass that died is finished by the next');
  /* the newer press wins */
  fresh(); press('11', 'APPROVE', '', 2); let once = 0; onWrite = async () => { if (!once++) press('11', 'DISAPPROVE', '', 2, new Date(Date.now() + 5).toISOString()); };
  await A.csRefundDecideRunner(env, 0); await A.csRefundDecideRunner(env, 0); ok(book.DECEMBER[0][2] === 'Disapproved' && !left().length, 'a change of mind while the first was being written is written too');
  console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'PASS refund decide'); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('FAIL: ' + (e && e.stack || e)); process.exit(1); });

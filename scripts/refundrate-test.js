/* refundrate-test.js — Refund rate by product and the ads map (owner, 1 Jan 2027). `node scripts/refundrate-test.js` from the repo root. */
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'engine', 'worker.js'), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) { console.log('FAIL: not found: ' + a); process.exit(1); } return src.slice(i, j); };
const api = new Function('const pagN = v => Number(v) || 0, pagR2 = v => Math.round(pagN(v) * 100) / 100;\n' + cut('function returnReasonWords(', '/* every supplier link') +
  cut('/* REFRATE-PURE-BEGIN */', '/* REFRATE-PURE-END */') + cut('function pagMapPoints(', 'async function pagMap(') + '\nreturn { rrFold, pagMapPoints, returnReasonWords, RR_MIN };')();
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const row = (item_id, account, title, orders, refunded, amount) => ({ item_id, account, title, orders, refunded, amount });
const f = api.rrFold([row('1', 'A', 'Bottle', 20, 4, 30), row('2', 'B', 'Bottle', 14, 2, 23), row('3', 'A', 'Case', 1000, 20, 90), row('4', 'A', 'Few', 19, 9, 50), row('5', 'A', 'Clean', 50, 0, 0), row('6', 'A', '', 20, 1, 5)],
  { '1|A': ['Arrived damaged', 'Arrived damaged'], '2|B': ['Item not received'] });
ok(f.list.map(x => x.key).join() === 'Bottle,6,Case', 'highest rate first, under 20 orders and no refunds left out: ' + f.list.map(x => x.key));
ok(f.list[0].rate === 17.6 && f.list[0].orders === 34 && f.list[0].refunded === 6 && f.list[0].amount === 53, 'two accounts fold into 6 of 34 = 17.6%');
ok(JSON.stringify(f.list[0].reasons) === '[["Arrived damaged",2],["Item not received",1]]', 'reasons add up: ' + JSON.stringify(f.list[0].reasons));
ok(f.totals.orders === 1123 && f.totals.refunded === 36 && f.totals.amount === 198, 'the totals hold every product, the small ones too');
ok(f.small.products === 1 && f.small.refunded === 9 && f.judged === 4 && f.high === 1, 'small, judged and high counts');
ok(api.rrFold([], {}).totals.rate === 0, 'no orders = no rate, not NaN');
ok(api.returnReasonWords('NOT_AS_DESCRIBED') === "Doesn't match description or photos" && api.returnReasonWords('') === 'Other', 'reason wording');
const L = (item_id, p0, ad_all, month) => ({ item_id, account: 'A', title: 'T' + item_id, p0, nums: { ad_all, month } });
const m = api.pagMapPoints([L('1', 3, 10, -4), L('2', null, 7, 0), L('3', 2, 0, 12), L('4', 5, 20, 30)], { 4: [3, 25] });
ok(m.pts.length === 2 && m.pts[0].length === 5 && m.pts[1][5] === 3 && m.pts[1][6] === 25, 'points: spend and a known cost; the refund mark only where it is high');
ok(m.left.A.nocost === 1 && m.left.A.nocost_spend === 7 && m.left.A.noads === 1, 'a missing cost is counted, never drawn at £0');
if (fails.length) { console.log('FAIL (' + fails.length + ')'); fails.forEach(x => console.log('  - ' + x)); process.exit(1); }
console.log('PASS refundrate: rates, folding, reasons and the ads map points');

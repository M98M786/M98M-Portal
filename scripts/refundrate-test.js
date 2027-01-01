/* refundrate-test.js — Refund rate by product and the ads map (owner, 1 Jan 2027). `node scripts/refundrate-test.js` from the repo root. */
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'engine', 'worker.js'), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) { console.log('FAIL: not found: ' + a); process.exit(1); } return src.slice(i, j); };
const api = new Function('const pagN = v => Number(v) || 0, pagR2 = v => Math.round(pagN(v) * 100) / 100;\n' + cut('function returnReasonWords(', '/* every supplier link') +
  cut('/* REFRATE-PURE-BEGIN */', '/* REFRATE-PURE-END */') + cut('const PAG_AGES =', 'async function pagBorn(') + cut('function pagMapPoints(', 'async function pagMap(') + '\nreturn { pagAgeKey, pagAgeSum, rrFold, pagMapPoints, returnReasonWords, RR_MIN };')();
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
const m = api.pagMapPoints([L('1', 3, 10, -4), L('2', null, 7, 0), L('3', 2, 0, 12), L('4', 5, 20, 30)], { 4: [3, 25] }, id => ({ 1: 9 }[id] || -1));
ok(m.pts.length === 2 && m.pts[0].length === 7 && m.pts[0][6] === 9 && m.pts[1][6] === -1 && m.pts[1][7] === 3 && m.pts[1][8] === 25, 'points: spend and a known cost; the refund mark only where it is high');
ok(m.left.A.nocost === 1 && m.left.A.nocost_spend === 7 && m.left.A.noads === 1, 'a missing cost is counted, never drawn at £0');
/* launch ages: both edges of every box, on the Engine and on the page's own copy */
const edge = { 0: 'w1', 7: 'w1', 8: 'w2', 14: 'w2', 15: 'w3', 21: 'w3', 22: 'm1', 30: 'm1', 31: 'm2', 60: 'm2', 61: 'm3', 90: 'm3', 91: 'old', 900: 'old', '-1': 'none' };
const page = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'view-profitAds.js'), 'utf8'), pk = new Function(page.match(/function ageKey\(n\) \{.*\}/)[0] + '\nreturn ageKey;')();
for (const d of Object.keys(edge)) ok(api.pagAgeKey(Number(d)) === edge[d] && pk(Number(d)) === edge[d], d + ' days is ' + edge[d] + ': ' + api.pagAgeKey(Number(d)) + '/' + pk(Number(d)));
const ag = api.pagAgeSum([L('1', 3, 10, -4), L('2', 3, 5, -1.5), L('3', 3, 2, -2)], id => ({ 1: 3, 2: 7, 3: 200 }[id]));
ok(ag.length === 8 && ag[0].n === 2 && ag[0].month === -5.5 && ag[0].spend === 15 && ag[6].n === 1 && ag.reduce((s, a) => s + a.n, 0) === 3, 'the boxes add up to the group: ' + JSON.stringify(ag));
if (fails.length) { console.log('FAIL (' + fails.length + ')'); fails.forEach(x => console.log('  - ' + x)); process.exit(1); }
console.log('PASS refundrate: rates, folding, reasons and the ads map points');

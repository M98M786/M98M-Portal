/* returnsboard-test.js — Product Returns, the decision page (owner, 2 Jan 2027). `node scripts/returnsboard-test.js` from the repo root. */
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'engine', 'worker.js'), 'utf8');
const i = src.indexOf('/* RETBOARD-PURE-BEGIN */'), j = src.indexOf('/* RETBOARD-PURE-END */'); if (i < 0 || j < 0) { console.log('FAIL: markers'); process.exit(1); }
const A = new Function(src.slice(i, j) + '\nreturn { rbWhy, rbTail, rbLimit, rbThemes, rbListing, rbChecks, rbPattern, rbMonth, rbVerdict, rbFold, rbSpare, rbSpares, rbDecide, rbMeter, rmWd, rmLostWhy, rmLate, rmFold, RM };')();
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
/* chance: against the exact sum */
const exact = (k, n, p) => { let t = 0; for (let x = k; x <= n; x++) { let c = 1; for (let a = 0; a < x; a++) c = c * (n - a) / (a + 1); t += c * Math.pow(p, x) * Math.pow(1 - p, n - x); } return t; };
for (const [k, n] of [[4, 30], [3, 16], [9, 129], [3, 400]]) ok(Math.abs(A.rbTail(k, n, .0182) - exact(k, n, .0182)) < 1e-8, 'chance ' + k + ' of ' + n);
ok(A.rbTail(0, 10, .1) === 1 && A.rbTail(11, 10, .1) === 0, 'the edges of chance');
ok(A.rbLimit(30, .0182, .01) > A.rbLimit(300, .0182, .01) && A.rbLimit(300, .0182, .01) > 1.82, 'the limit falls towards the normal rate as orders grow');
/* who can fix it */
ok(A.rbWhy('DEFECTIVE_ITEM \u2014 "dead"').c === 's' && A.rbWhy('NOT_AS_DESCRIBED').c === 'l' && A.rbWhy('').c === 'b', 'causes');
ok(A.rbWhy('ORDERED_DIFFERENT_ITEM \u2014 "Accidentally bought the brown one"').c === 'b' && A.rbWhy('ORDERED_DIFFERENT_ITEM \u2014 "they sent the brown one"').c === 's', 'a buyer\u2019s own mistake is not the supplier\u2019s');
/* the owner's supplier rules */
const F = o => Object.assign({ pid: '1', on_sale: 1, price: 5, rating: 4.7, sold_text: '500+', ship_uk: 1, ship_kind: 'choice', ship: 2, store_id: '9' }, o), V = o => Object.assign({ n_read: 100, n_total: 1000, recent: 40, deliv: 0, qual: 0, recent_deliv: 0, recent_qual: 0 }, o);
const T = o => Object.assign({ pos: 95, sold: 20000, n_rev: 2000, recent: 100, deliv: 2, qual: 2, recent_deliv: 0, recent_qual: 0, hist: '' }, o), res = (f, v, t) => A.rbChecks(f, v, t);
ok(res(F(), V()).ok === 1 && res(F(), V()).by === 'rule', 'Choice, 4.7, 500+ and clean reviews pass');
ok(res(F({ rating: 4.5 }), V()).ok === 1 && res(F({ rating: 4.4 }), V()).res === 'n', '4.5 passes, 4.4 does not');
ok(res(F({ sold_text: '499' }), V()).res === 'n' && res(F({ sold_text: '1.2K' }), V()).ok === 1, 'at least 500 sold');
ok(res(F({ ship_kind: 'paid' }), V()).res === 'n' && res(F({ ship_kind: 'paid', price: 8.5 }), V()).ok === 1, 'charged delivery: only when the product costs \u00a38 or more');
ok(res(F({ ship_kind: '', ship: 2 }), V()).res === 'u' && res(F({ ship_kind: '', ship: 0 }), V()).ok === 1, 'an old reading without its kind is not judged');
ok(res(F({ ship_uk: 0, price: 20 }), V(), T()).res === 'n', 'no delivery to the UK is out, whatever the seller');
ok(res(F()).res === 'u' && res(F()).ok === 0, 'never offered before its reviews are read');
ok(res(F(), V({ deliv: 31 })).res === 'n' && res(F(), V({ deliv: 30 })).ok === 1, 'delivery complaints over 3% are a pattern');
ok(res(F(), V({ qual: 3, recent_qual: 3 })).res === 'n' && res(F(), V({ qual: 1, recent_qual: 1 })).ok === 1, 'recent quality complaints weigh more, one is not a pattern');
ok(res(F({ on_sale: 0 }), V()).gone === 1 && res(null).res === '', 'gone and unread');
ok(res(F({ mark_desc: 4.7, mark_ship: 4.8 })).ok === 1 && res(F({ mark_desc: 4.7, mark_ship: 4.8 })).by === 'marks' && /marks/.test(res(F({ mark_desc: 4.7, mark_ship: 4.8 })).say), 'the shop\u2019s marks stand in while the reviews are unread');
ok(res(F({ mark_desc: 4.4, mark_ship: 4.8 })).res === 'u' && res(F({ mark_desc: 4.9, mark_ship: 4.9 }), V({ qual: 60 })).res === 'n', 'a low mark keeps the question open, and read reviews outrank the marks');
/* the seller's way in */
const W = F({ sold_text: '120' }), g = res(W, V(), T());
ok(g.ok === 1 && g.by === 'seller' && /Outside your first rules \(120 sold\)/.test(g.why) && g.seller.length === 4 && /Still open: steady sales/.test(g.why), 'qualifies by its seller, with the reason: ' + g.why);
ok(res(W, V(), T({ pos: 91.9 })).res === 'n' && res(W, V(), T({ sold: 9999 })).res === 'n' && res(W, V(), T({ recent_deliv: 6 })).res === 'n', 'seller under 92%, under 10,000 sold, or with recent complaints: no');
ok(res(W, V(), T({ hist: '26-12-01:20000;26-12-31:29000;' })).seller[2][1] === 'y' && res(W, V(), T({ hist: '26-12-01:20000;26-12-31:21000;' })).res === 'n' && A.rbMonth('26-12-01:5;26-12-03:9;') === null, 'monthly sales from two readings a week apart');
ok(res(W, V({ qual: 60 }), T()).res === 'n' && res(W, V(), T({ n_rev: 0 })).seller[3][1] === 'u', 'a product buyers complain about is out even with a good seller');
ok(res(W, null, T()).res === 'u', 'by the seller too: never before the product\u2019s reviews are read');
/* spare suppliers: the cheapest first */
const a = (pid, price, src) => A.rbSpare({ pid, src: src || 'same photo as another link', title: 't', note: '' }, F({ pid, price }), V());
const l = A.rbSpares([a('3', 6), a('1', 4), a('2', 5), A.rbSpare({ pid: '4', src: 'x', note: 'pack of 2, ours is 1' }, F({ pid: '4', price: 1 }), V()), A.rbSpare({ pid: '5', src: 'same photo' }, F({ pid: '5', price: 2 }), null)]);
ok(l.map(x => x.p).join() === '1,2,3,5,4', 'the cheapest passing first, unread next, another pack size last: ' + l.map(x => x.p));
ok(a('6', 3, 'looks 82% alike').same === 0 && a('6', 3, 'looks 82% alike').like === 82, 'a look-alike keeps its likeness');
ok(A.rbSpare({ pid: '7', src: '', free_ship: 0, choice: 0, ship_uk: 1, rating: 4.8, sold: 900, price: '\u00a33.00' }, null, V()).c.res === 'n', 'a charged delivery is never read as free');
/* the board */
const items = { 11: { title: 'Case', account: 'A', status: 'ACTIVE', qty: 5, image: 'i', price: 9 }, 12: { title: 'Case', account: 'B', status: 'ACTIVE', qty: 5 }, 13: { title: 'Cup', account: 'A', status: 'ENDED', qty: 0 } };
const O = (item_id, account, pid, n, first, last) => ({ item_id, account, pid, n, ripe: n, first: first || '2026-10-01', last: last || '2026-12-30' }), R = (item_id, pid, reason) => ({ item_id, account: 'A', pid, reason, opened: '2026-12-20', created: '2026-12-01T10:00:00Z', refunded: 5 });
const I = { today: '2027-01-02', orders: [O('11', 'A', '100', 30), O('12', 'B', '200', 200), O('13', 'A', '300', 30, '2026-10-01', '2026-11-01'), O('99', 'A', '400', 3000)], returns: [], items, facts: { 100: F({ pid: '100' }) }, reviews: {}, stores: {}, alts: {}, lost: [{ item_id: '11', pid: '100' }], late: [{ item_id: '12', pid: '200', n: 4 }] };
for (let n = 0; n < 6; n++) I.returns.push(R('11', '100', 'DEFECTIVE_ITEM \u2014 "does not work, call 07700 900123"')); I.returns.push(R('12', '200', 'NO_LONGER_NEED_ITEM')); for (let n = 0; n < 4; n++) I.returns.push(R('13', '300', 'ARRIVED_DAMAGED')); for (let n = 0; n < 20; n++) I.returns.push(R('99', '400', 'NO_LONGER_NEED_ITEM'));
const B = A.rbFold(I), c = B.P.find(p => p.key === 'Case');
ok(B.N === 3260 && B.R === 31 && c.n === 230 && c.r === 7 && c.acc.join() === 'A,B', 'two accounts fold into one product');
ok(c.st === 'clear' && c.rec[0] === 'sup' && /\u2026100/.test(c.rec[1]) && /6 of its 30/.test(c.rec[2]), 'the one bad supplier is named: ' + c.rec.join(' | '));
ok(c.s.find(s => s.p === '100').lost === 1 && c.s.find(s => s.p === '200').late === 4, 'lost and late parcels sit with their supplier');
ok(B.P.find(p => p.key === 'Cup').st === 'done' && B.P.find(p => p.key === '99').st === 'ok', 'off sale is done; a big seller at the normal rate is not called');
ok(!c.q.some(q => /07700/.test(q[2])), 'no telephone number is shown');
const Z = A.rbFold(Object.assign({}, I, { facts: { 100: F({ pid: '100', rating: 4.4 }) }, orders: [O('11', 'A', '100', 76), O('99', 'A', '400', 3000)], returns: I.returns.slice(7 + 4).concat([R('11', '100', 'NOT_AS_DESCRIBED \u2014 "very poor quality"'), R('11', '100', 'NOT_AS_DESCRIBED \u2014 "it broke in a day"'), R('11', '100', 'NOT_AS_DESCRIBED'), R('11', '100', 'NOT_AS_DESCRIBED'), R('11', '100', 'DEFECTIVE_ITEM'), R('11', '100', 'NO_LONGER_NEED_ITEM')]) })).P.find(p => p.key === 'Case');
ok(Z.st === 'clear' && Z.rec[0] === 'sup' && /4\.4 stars/.test(Z.rec[2]), 'poor-quality words and a supplier under the rules: ' + Z.rec.join(' | '));
/* the owner's rules come first, and one we already use that passes is named */
const good = { pid: '200', rating: 4.9, sold_text: '2000+' }, Y = A.rbFold(Object.assign({}, I, { facts: { 100: F({ pid: '100', rating: 4.4 }), 200: F(good) }, reviews: { 200: V() }, orders: [O('11', 'A', '100', 32), O('12', 'B', '200', 3), O('99', 'A', '400', 3000)], returns: I.returns.filter(r => r.item_id === '99').concat([R('11', '100', 'DEFECTIVE_ITEM'), R('11', '100', 'DEFECTIVE_ITEM'), R('11', '100', 'DEFECTIVE_ITEM'), R('11', '100', 'DEFECTIVE_ITEM')]) })).P.find(p => p.key === 'Case');
ok(Y.rec[0] === 'sup' && /to \u2026200/.test(Y.rec[1]) && /4\.4 stars/.test(Y.rec[2]), 'the supplier that passes is named: ' + Y.rec.join(' | '));
const X3 = A.rbFold(Object.assign({}, I, { facts: {}, orders: [O('11', 'A', '100', 15), O('99', 'A', '400', 3000)], returns: I.returns.filter(r => r.item_id === '99').concat([R('11', '100', 'DEFECTIVE_ITEM'), R('11', '100', 'NOT_AS_DESCRIBED'), R('11', '100', 'NO_LONGER_NEED_ITEM')]) })).P.find(p => p.key === 'Case');
ok(X3.rec[0] === 'watch', 'three returns for three reasons are watched: ' + X3.rec.join(' | '));
/* a new supplier: two returns in its first thirty orders, first used inside 45 days */
const E = (first) => A.rbFold(Object.assign({}, I, { orders: I.orders.concat([O('11', 'A', '700', 9, first)]), returns: I.returns.concat([R('11', '700', 'DEFECTIVE_ITEM'), R('11', '700', 'DEFECTIVE_ITEM')]) })).early.filter(x => x.p === '700').length;
ok(E('2026-12-01') === 1 && E('2026-10-01') === 0, 'an early warning is for a supplier that is really new');
const M = (rating) => A.rbMeter([{ account: 'A', metric_type: 'x', json: JSON.stringify({ dimensionMetrics: [{ dimension: { name: 'C' }, metrics: [{ metricKey: 'RATE', value: '23.81', benchmark: { rating } }] }] }) }])[0];
ok(M('NOT_APPLICABLE').none === 1 && M('AVERAGE').none === 0 && M('VERY_HIGH').very === 1, 'where eBay gives no judgement, none is shown');
/* a decision and what came after */
const d = { id: 1, choice: 'sup', at: '2026-12-20T10:00:00Z', n0: 230, r0: 7 };
ok(A.rbDecide(c, d, { n: 40, ripe: 0, r: 0 }, B.p0, '2027-01-02').st === 'done' && A.rbDecide(c, d, { n: 40, ripe: 40, r: 6 }, B.p0, '2027-01-02').st === 'clear', 'a decided product leaves the list and comes back when returns do');
ok(A.rbDecide(c, { id: 2, choice: 'watch', at: '2026-11-20T10:00:00Z' }, { n: 9, ripe: 0, r: 0 }, B.p0, '2027-01-02').st === 'clear', '30 days of watching end by themselves');
ok(A.rbListing([{ k: 'material', t: 'x', n: 2 }], { title: 'Metal stand', specs: [['Material', 'ABS plastic']], desc: '<p>Nice</p>' })[0].title === 'Metal', 'our own listing is read for the same thing');
/* refunds, and the products with one or two returns (the old "Every return" and "Refund rate") */
const Q = A.rbFold(Object.assign({}, I, { orders: I.orders.concat([O('55', 'A', '900', 9), O('56', 'A', '901', 20)]), returns: I.returns.concat([R('55', '900', 'DEFECTIVE_ITEM')]), refunds: [{ item_id: '11', amount: 5, k: 'r' }, { item_id: '11', amount: 7.5, k: 'l' }, { item_id: '56', amount: 2, k: 'o' }, { item_id: '56', amount: 3, k: 'o' }] }));
ok(Q.P.find(p => p.key === '55').st === 'few' && Q.P.find(p => p.key === '55').rec[1] === 'Too few to judge.', 'one return is listed, not judged');
ok(Q.P.find(p => p.key === '56').r === 0 && Q.P.find(p => p.key === '56').st === 'few' && Q.P.find(p => p.key === '56').m.o[1] === 5, 'two refunds without a return are listed too');
ok(Q.money.r[1] === 5 && Q.money.l[0] === 1 && Q.money.o[1] === 5 && Q.P.find(p => p.key === 'Case').m.l[1] === 7.5, 'refunds are split by what stood behind them: ' + JSON.stringify(Q.money));
ok(Q.newest.length === 12 && Q.newest.every(x => !/07700/.test(x.q)), 'the newest returns carry no telephone number');
/* working days */
const H = { '2026-12-25': 1, '2026-12-28': 1, '2027-01-01': 1 };
ok(A.rmWd('2026-12-23', '2026-12-29', H) === 2 && A.rmWd('2026-12-18', '2026-12-21', H) === 1 && A.rmWd('2026-12-19', '2026-12-19', H) === 0, 'weekends and bank holidays do not count');
/* late tracking: who took the time */
const lt = o => A.rmLate(Object.assign({ d: '2026-12-14', tracked: '', bought: 1, placed: '2026-12-14' }, o), '2026-12-31', H);
ok(lt({ tracked: '2026-12-16' }).late === 0 && lt({ tracked: '2026-12-17' }).late === 1, 'the second working day is on time, the third is late');
ok(lt({ tracked: '2026-12-17' }).c[0] === 's' && lt({ tracked: '2026-12-17', placed: '2026-12-16' }).c[0] === 'l', 'bought in time = the supplier; bought on the second day = us');
ok(lt({ d: '2026-12-30', placed: '' }).wait === 1 && lt({ d: '2026-12-30', placed: '' }).late === 0, 'still inside the two days is not late');
ok(lt({ placed: '', bought: 0 }).c[1] === 'Not bought yet' && lt({ placed: '', bought: 1 }).c[0] === 'u' && lt({}).c[1] === 'Supplier has not sent it', 'waiting orders say who holds them');
/* not received: where the parcel was on the day of the case */
const lw = o => A.rmLostWhy(Object.assign({ oid: '1', opened: '2026-12-20T09:00:00Z', tracking: 'X', traced: true, scan: '2026-12-05', uk: '', delivered: '' }, o))[0];
ok(lw({ delivered: '2026-12-19' }) === 'b' && lw({ uk: '2026-12-18', delivered: '2026-12-22' }) === 'l' && lw({ uk: '2026-12-22' }) === 's' && lw({ oid: '' }) === 'u' && lw({ tracking: '', traced: false, scan: '' }) === 's' && lw({ traced: false, scan: '' }) === 'u', 'what happened afterwards does not change where it was');
/* the fold of the two boards */
const bad = (id, pid, n, c, t) => Array(n).fill(0).map(() => ({ item_id: id, account: 'A', pid, created: '2026-12-10', c, t, f: 1, open: 0 }));
const lo = A.rmFold('lost', { today: '2027-01-02', items, orders: [O('11', 'A', '100', 30), O('12', 'B', '200', 100), O('99', 'A', '400', 3000)], bad: bad('11', '100', 6, 's', 'Still on its way to the UK').concat(bad('99', '400', 20, 'l', 'In the UK, not delivered')) }), lc = lo.P.find(p => p.key === 'Case');
ok(lc.st === 'clear' && lc.rec[0] === 'sup' && /\u2026100/.test(lc.rec[1]) && lo.P.find(p => p.key === '99').st === 'ok' && lc.f === 6, 'not received: the supplier is named: ' + [lc.st, lc.f, lo.P.find(p => p.key === '99').st].concat(lc.rec).join(' | '));
ok(A.rmFold('lost', { today: '2027-01-02', items, orders: [O('11', 'A', '100', 30), O('99', 'A', '400', 3000)], bad: bad('11', '100', 6, 'b', 'Already marked delivered') }).P[0].rec[0] === 'watch', 'parcels that were delivered do not blame the supplier');
const la = A.rmFold('late', { today: '2027-01-02', items, orders: [O('11', 'A', '100', 400), O('12', 'B', '200', 40), O('99', 'A', '400', 3000)], bad: bad('11', '100', 105, 's', 'Supplier sent it late').concat(bad('99', '400', 640, 's', 'Supplier sent it late')) });
ok(la.P.find(p => p.key === 'Case').st !== 'clear', 'late: a little above a common rate is not called, however many orders');
const lb = A.rmFold('late', { today: '2027-01-02', items, orders: [O('11', 'A', '100', 40), O('99', 'A', '400', 3000)], bad: bad('11', '100', 25, 'l', 'Bought late').concat(bad('99', '400', 300, 's', 'x')) }).P.find(p => p.key === 'Case');
ok(lb.st === 'clear' && lb.rec[0] === 'fix' && /sooner/.test(lb.rec[1]), 'late: bought late is ours to fix: ' + lb.rec.join(' | '));
if (fails.length) { console.log('FAIL (' + fails.length + ')'); fails.forEach(x => console.log('  - ' + x)); process.exit(1); }
console.log('PASS returnsboard: chance, causes, the supplier rules, the seller\u2019s way in, folding, decisions');

/* 2 Jan 2027: the page went live with its actions missing from the shell's list, so every call went to Apps Script
   ("unknown action"). Every action the page asks for must stand there, and the ones that save must be writes. */
{
  const fs2 = require('fs'), path2 = require('path'), root2 = path2.join(__dirname, '..');
  const shell = fs2.readFileSync(path2.join(root2, 'src', 'shell.html'), 'utf8');
  const list = (n) => new Function('return [' + shell.match(new RegExp('var ' + n + ' = \\[([\\s\\S]*?)\\];'))[1] + ']')();
  const acts = list('ENGINE_ACTIONS'), writes = list('ENGINE_WRITE_ACTIONS');
  const asked = [...fs2.readFileSync(path2.join(root2, 'frontend', 'view-returnsBoard.js'), 'utf8').matchAll(/api\('(\w+)'/g)].map((m) => m[1]);
  const gone = asked.filter((a) => !acts.includes(a)).concat(['returnsDecide', 'returnsFind', 'returnsUse'].filter((a) => !writes.includes(a)));
  if (!asked.length || gone.length) { console.log('FAIL returnsboard: not on the shell lists: ' + gone.join(', ')); process.exit(1); }
  console.log('PASS returnsboard: every action of the page stands on the shell lists');
}

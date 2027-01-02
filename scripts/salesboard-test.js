/* salesboard-test.js — Sales analysis, the decision page (owner, 2 Jan 2027). `node scripts/salesboard-test.js` from the repo root. */
'use strict';
const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r/g, '');
const src = read('engine/worker.js'), page = read('frontend/view-zz-salesBoard.js');
const i = src.indexOf('/* SALESBOARD-PURE-BEGIN */'), j = src.indexOf('/* SALESBOARD-PURE-END */'); if (i < 0 || j < 0) { console.log('FAIL: markers'); process.exit(1); }
const A = new Function(src.slice(i, j) + '\nreturn { sabDays, sabItems, sabProof, sabProfit, SAB_ACT };')();
const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, near = (a, b, e) => Math.abs(a - b) <= (e || 0.02);
/* account-days */
const bk = (account, day, sold, o) => Object.assign({ account, day, src: 'books', src_row: 'T', sold, ali: sold * .4, ads: sold * .25, ads_items: sold * .15, vat: sold * .05, returns: 0, actual: sold * .1 }, o);
const D = A.sabDays([bk('A', '2026-12-02', 200), bk('A', '2026-12-01', 100), bk('A', '2026-12-03', 100, { src_row: 'I' }), { account: 'A', day: '2026-12-04', src: 'live', sold: 100, ali: 40, vat: 5, actual: 10, ads: 60, returns: 2 }]);
ok(D.map(d => d[1]).join() === '2026-12-01,2026-12-02,2026-12-03,2026-12-04', 'in order of day');
ok(D[1][9] === 20 && D[2][9] === -1 && D[3][9] === -1, 'ads on no-sale days: the day total less its item rows; not known without a total row or books');
const fee = d => d[2] - d[3] - d[4] - d[5] - d[6] - d[7];
ok(D[3][8] === 1 && near(fee(D[3]), 20) && near(D[3][7], 10), 'an estimated day carries the usual fee share (20%), its kept untouched: ' + JSON.stringify(D[3]));
/* products against the books */
const P = (item_id, account, units, spend, d, o) => Object.assign({ item_id, account, units, spend, dry_spend: 0, out: {}, d: d ? Object.assign({ known_units: units, nocost_units: 0, refunds: 0, sell: 10, ali: units * 3 }, d) : null }, o);
const R = A.sabItems([P('1', 'A', 10, 20, { before: 40, refunds: 5 }, { dry_spend: 4 }), P('2', 'A', 5, 30, { before: 20 }), P('3', 'A', 0, 10), P('4', 'B', 2, 1, { before: 6 })], { A: -2, B: 5 });
const kept = x => x[1] - x[2] - x[3], tot = (r, a) => Object.keys(r.items).filter(k => r.who[k] === a).reduce((s, k) => s + kept(r.items[k]), 0) - r.accounts[a].idle - r.accounts[a].open;
ok(near(tot(R, 'A'), -2) && near(tot(R, 'B'), 5), 'earned less lost less idle ads less open = the books: ' + tot(R, 'A'));
ok(near(R.accounts.A.k, 57 / 60, .001) && near(R.accounts.A.open, 0) && R.accounts.A.idle_n === 1 && near(R.accounts.A.idle, 9.5), 'one factor an account, nothing left open: ' + JSON.stringify(R.accounts.A));
ok(R.items['1'][0] === 10 && R.items['1'][5] === 3 && near(R.items['1'][6], 3.8), 'supplier price a unit and the ads of its dry days');
const Q = A.sabItems([P('1', 'A', 2, 10, { before: 40 })], { A: 100 });
ok(Q.accounts.A.k === .8 && near(Q.accounts.A.open, 32 - 100) && near(tot(Q, 'A'), 100), 'the factor stops at 0.8 and the rest is open, never on a product');
const W = A.sabItems([P('1', 'A', 2, 4, { before: 8 }, { out: { wait: 2 } }), P('2', 'A', 0, 6, null, { out: { nosheet: 1 } }), P('3', 'A', 1, 2, { before: null, known_units: 0, nocost_units: 1 }), P('4', 'A', 0, 1, null, { out: { yellow: 1 } })], { A: 3 });
ok(W.items['1'][0] === 4 && near(W.items['1'][1], 16) && W.items['1'][7] === 2, 'orders still to buy count like the bought ones');
ok(!W.items['2'] && !W.items['3'] && W.accounts.A.open_n === 2 && W.accounts.A.idle_n === 1 && near(tot(W, 'A'), 3), 'nothing bought yet or no cost = open; only cancelled = sold nothing: ' + JSON.stringify(W.accounts.A));
ok(A.sabItems([], { A: 7 }).accounts.A.open === -7 && A.sabItems(null, null).who, 'books without products, and nothing at all');
/* the proof of a decision */
const day = (d, ap, cpc, spend, units) => ({ day: d, ap, cpc, spend, units });
const F = [day('2026-11-30', 99, 0, 0, 9), day('2026-12-01', 5, 5, 6, 1), day('2026-12-30', 2, 0, 1, 1), day('2026-12-31', 50, 0, 0, 7), day('2027-01-01', 4, 0, 1, 2), day('2027-01-30', 3, 0, 0, 1), day('2027-01-31', 77, 0, 0, 7)];
const z = A.sabProof(F, '2026-12-31', '2027-01-10'), z2 = A.sabProof(F, '2026-12-31', '2027-02-20');
ok(z.days === 10 && !z.done && z.before.kept === 6 && z.before.units === 2 && z.after.kept === 3, '30 days before, the decision day left out, ten days since: ' + JSON.stringify(z));
ok(z2.done && z2.days === 30 && z2.after.kept === 6 && A.sabProof(F, '2026-12-31', '2026-12-31').after === null, 'it stops at 30 days; nothing on the day itself');
/* the green bars of the graph are the page's own profit */
const G = [['A', '2026-06-30', 5, 0, 0, 0, 0, 3, 1, -1], ['A', '2026-07-01', 9, 0, 0, 0, 0, 4, 0, 1], ['B', '2026-07-01', 9, 0, 0, 0, 0, -1, 0, 1], ['R', '2026-07-01', 9, 0, 0, 0, 0, 50, 1, -1], ['A', '2026-07-02', 9, 0, 0, 0, 0, 6, 1, -1]], lo = a => a === 'R';
const g0 = A.sabProfit(G, '', lo), g1 = A.sabProfit(G, 'B', lo), g2 = A.sabProfit(G, 'R', lo);
ok(g0.first === '2026-07-01' && JSON.stringify(g0.by) === '{"2026-07-01":3,"2026-07-02":6}' && JSON.stringify(g1.by) === '{"2026-07-01":-1}' && g2.by['2026-07-01'] === 50 && A.sabProfit([], '', lo).first === '', 'every account with a book, or one; nothing before the first book: ' + JSON.stringify(g0));
ok(page.indexOf("profit: 'books'") > 0 && read('frontend/view-overview.js').indexOf('p.profit = cfg.profit') > 0, 'the graph asks for the books');
/* the page's periods */
const fn = page.slice(page.indexOf("  const M = ['Jan'"), page.indexOf('  const P = () => period(')).replace(/const el = i[\s\S]*?cap = /, "const dt = s => +s.slice(8) + ' ' + M[+s.slice(5, 7) - 1], ml = s => ML[+s.slice(5, 7) - 1], cap = ");
const per = new Function(fn + '\nreturn { period, BOX };')(), p = (k, t, o) => { const x = per.period(k, t, o); return x && [x.f, x.t, x.pf, x.pt].map(d => d.slice(2)).join(' '); };
ok(per.BOX.map(b => b[1]).join('|') === 'Yesterday|3 days|4 days|5 days|6 days|7 days|30 days|This week|Last week|This month|Last month|Own dates', 'the owner\u2019s day boxes, in his order');
ok(p('yd', '2027-01-02') === '27-01-01 27-01-01 26-12-31 26-12-31' && p('d3', '2027-01-02') === '26-12-30 27-01-01 26-12-27 26-12-29' && p('d7', '2027-01-02') === '26-12-26 27-01-01 26-12-19 26-12-25', 'days end yesterday, against as many before: ' + p('d3', '2027-01-02'));
for (const n of [3, 4, 5, 6, 7, 30]) { const x = per.period('d' + n, '2027-03-02'); ok(x.days === n && x.t === '2027-03-01', n + ' days'); }
ok(p('tw', '2027-01-02') === '26-12-28 27-01-01 26-12-21 26-12-25' && per.period('tw', '2027-01-04') === null && p('lw', '2027-01-04') === '26-12-28 27-01-03 26-12-21 26-12-27', 'weeks: the same weekdays, and no week on its Monday');
ok(p('lm', '2027-01-02') === '26-12-01 26-12-31 26-11-01 26-11-30' && p('tm', '2027-01-02') === '27-01-01 27-01-01 26-12-01 26-12-01' && per.period('tm', '2027-01-01') === null && p('tm', '2027-03-31') === '27-03-01 27-03-30 27-02-01 27-02-28', 'months: whole against whole, running against the same days');
ok(p('own', '2027-01-02', ['2026-12-10', '2026-12-12']) === '26-12-10 26-12-12 26-12-07 26-12-09' && per.period('own', '2027-01-02', null) === null, 'own dates');
/* the choices are the same five on both sides, and both routes keep to their roles */
ok(Object.keys(A.SAB_ACT).every(k => page.indexOf(k + ": '" + A.SAB_ACT[k] + "'") > 0), 'the five choices read the same');
ok(/salesDecide: \{\s*auth: 'any', fn: async \(p, ctx\) => \{\s*if \(!pagCanSee\(ctx\.user\)\) throw/.test(src) && /salesBoard: \{\s*auth: 'any', fn: async \(p, ctx\) => \{\s*if \(!sabOk\(ctx\.user\)\) throw/.test(src) && src.indexOf('if (!can.products) return head;') > 0, 'products and choices are Management only');
if (fails.length) { console.log('FAIL (' + fails.length + ')'); fails.forEach(x => console.log('  - ' + x)); process.exit(1); }
console.log('PASS salesboard: days, products against the books, decisions and periods');

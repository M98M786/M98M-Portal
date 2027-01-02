/* adsone-test.js — Advertising overview 1 (owner, 2 Jan 2027). `node scripts/adsone-test.js` from the repo root. */
'use strict';
const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r/g, '');
const src = read('engine/worker.js'), page = read('frontend/view-zz-adsOne.js'), shell = read('src/shell.html'), old = read('frontend/view-adtool-overview.js');
const i = src.indexOf('/* ADSONE-PURE-BEGIN */'), j = src.indexOf('/* ADSONE-PURE-END */'); if (i < 0 || j < 0) { console.log('FAIL: markers'); process.exit(1); }
const A = new Function(src.slice(i, j) + '\nreturn { aoLast, aoProof, aoRow, AO_ACT };')();
const win = {}, VIEWS = {}; new Function('window', 'VIEWS', 'VIEW_CSS', page)(win, VIEWS, []); const P = win.M98M_ADS_ONE;
const fails = [], ok = (c, m) => { if (!c) fails.push(m); }, near = (a, b, e) => Math.abs(a - b) <= (e || 0.005);
/* the last day with ad figures */
const back = (d, k) => new Date(Date.parse(d + 'T12:00:00Z') - k * 864e5).toISOString().slice(0, 10), wk = last => { const o = []; for (let k = 0; k < 9; k++) o.push(['A', back('2027-01-01', k), k ? 100 : last, 0, 0, 0, 0, 0]); return o; };
ok(A.aoLast(wk(90), '2027-01-01') === '2027-01-01' && A.aoLast(wk(3), '2027-01-01') === '2026-12-31' && A.aoLast(wk(0), '2027-01-01') === '2026-12-31', 'a day still being written is not the last day');
ok(A.aoLast([], '2027-01-01') === '2027-01-01', 'no days at all');
/* the proof of a choice */
const F = [['2026-12-24', 99, 99], ['2026-12-25', 10, 20], ['2026-12-31', 10, 30], ['2027-01-01', 50, 500], ['2027-01-02', 4, 20], ['2027-01-08', 6, 40], ['2027-01-09', 77, 0]].map(x => ({ day: x[0], spend: x[1], sales: x[2] }));
const z = A.aoProof(F, '2027-01-01', '2027-01-20'), z2 = A.aoProof(F, '2027-01-01', '2027-01-03'), z3 = A.aoProof(F, '2027-01-01', '2026-12-31');
ok(z.days === 7 && z.before.join() === '20,50' && z.after.join() === '10,60', 'seven days each side, the day itself left out: ' + JSON.stringify(z));
ok(z2.days === 2 && z2.after.join() === '4,20' && z3.days === 0 && z3.after === null, 'two days in, and nothing yet');
/* a listing's row */
const o = (be, tg, p0, d30, d7) => ({ p0, roas: { breakeven: be, target: tg, d30: { spend: d30[0], sales: d30[1] }, d7: { spend: d7[0], sales: d7[1] } }, nums: { cpc_spend: 8, cpc_clicks: 50, cpc_orders: 2, orders: 6 } }), L = { item_id: 1, account: 'A', title: 'T', where: [{ kind: 'CPC' }] };
ok(A.aoRow(L, o(3, 5, 4, [0, 0], [0, 0])) === null && A.aoRow(L, o(3, 5, 4, [10, 40], [2, 0])).join() === '1,A,T,,3,5,10,40,2,0,8,50,2,6,1,0', 'no ad money, no row');
ok(A.aoRow(L, o(null, null, -1, [10, 40], [2, 0]))[15] === 1 && A.aoRow(L, o(null, null, null, [10, 40], [2, 0]))[15] === 0, 'losing before any ad is not the same as no cost on record');
/* the page: where the money went */
const R = (be, tg, s30, r30, s7, r7, x) => Object.assign(P.X(['1', 'A', 'T', '', be, tg, s30, r30, s7, r7, 0, 0, 0, 0, 1, 0]), x), c = r => P.cls(r, 'd7');
ok([R(3, 5, 9, 99, 10, 50), R(3, 5, 9, 99, 10, 30), R(3, 5, 9, 99, 10, 29), R(3, 5, 9, 99, 10, 0), R(0, 0, 9, 99, 10, 50), R(0, 0, 9, 9, 10, 50, { bad: 1 }), R(3, 5, 9, 99, 0, 0)].map(c).join() === 't,k,b,n,u,b,', 'each listing in one box');
const sp = P.split([R(4, 6, 0, 0, 10, 20), R(2, 3, 0, 0, 10, 40), R(3, 5, 0, 0, 5, 0), R(0, 0, 0, 0, 7, 9)], 'd7');
ok(near(sp.over, 5 + 5) && near(sp.be, 60 / (5 + 20)) && sp.u[1] === 7 && sp.b[1] === 10 && sp.t[1] === 10 && sp.n[1] === 5, 'money above what the ads could carry, and the line of all of them: ' + JSON.stringify(sp));
/* the suggestion */
const ad = (r, p) => P.advise(r, p || 'd7');
ok(ad(R(3, 5, 40, 100, 10, 10)).k === 'pause' && ad(R(3, 5, 40, 200, 10, 10)).h === 'A weak week, not a bad ad', 'a weak week is not stopped');
ok(ad(R(3, 5, 40, 90, 6, 30), 'd30').h === 'It pays again now' && ad(R(3, 5, 40, 90, .5, 0), 'd30').h === 'Already stopped', 'nothing to stop where it has turned or ended');
const lo = ad(R(3, 5, 40, 90, 10, 10, { cs: 40, cc: 200 })); ok(lo.k === 'low' && near(lo.can, 90 / 200 / 3) && near(lo.pay, .2), 'the bid a click can carry: ' + JSON.stringify(lo));
ok(ad(R(3, 5, 40, 90, 10, 10, { ad: 0 })).h === 'No click ad to stop' && ad(R(0, 0, 40, 90, 10, 10, { bad: 1 })).k === 'pause' && ad(R(0, 0, 40, 90, 10, 10)).h === 'No cost on record yet', 'pay per sale, no price for any ad, no cost');
ok(ad(R(3, 5, 40, 200, 10, 60)).k === 'up' && ad(R(3, 5, 40, 100, 10, 60)).k === 'keep' && ad(R(3, 5, 40, 200, 10, 35)).k === 'keep', 'more only where both the week and the month pay');
/* why it changed: three reasons that add up to the change */
const a1 = { s: 4184.12, r: 18626.23, c: 28856, u: 1910 }, b1 = { s: 4000, r: 11960, c: 30000, u: 1311 }, w = P.reasons(a1, b1); ok(near(w[0] + w[1] + w[2], a1.r / a1.s - b1.r / b1.s), 'the steps add up: ' + w); ok(w[0] > 0 && w[2] < 0, 'more buyers, dearer clicks');
ok(near(P.reasons(b1, b1)[0], 0), 'no change, no reasons');
/* the night's money is dealt back whole */
const od = Array(24).fill(0).map((_, h) => h); ok(near(P.spread([[8, 100], [3, 50]], od).reduce((x, y) => x + y, 0), 150) && P.spread([[8, 100]], od).slice(8).every(v => !v) && near(P.spread([[8, 80]], Array(24).fill(0))[2], 10), 'all of it, only before its reading');
/* the same four choices on both sides; Management only; known to the shell; the hour graph first; the old page as it was */
ok(Object.keys(A.AO_ACT).every(k => P.ACT[k] === A.AO_ACT[k]) && Object.keys(P.ACT).length === 4, 'the choices read the same');
ok((src.match(/adsOne(Decide)?: \{\n    auth: 'any', fn: async \(p, ctx\) => \{\n      if \(!pagCanSee\(ctx\.user\)\) throw new AuthError/g) || []).length === 2 && VIEWS.adsOverview1.roles.join() === 'Management', 'both routes and the page are Management only');
ok(!/ebayRestCall|ebayCall/.test(src.slice(src.indexOf('  adsOneDecide: {'), src.indexOf('  adsOneDecide: {') + 1600)), 'a choice sends nothing to eBay');
ok(shell.indexOf("'adsOne','adsOneDecide'") > 0 && shell.indexOf("'adsOneDecide'") !== shell.lastIndexOf("'adsOneDecide'") && shell.indexOf("'adtoolOverview', 'adsOverview1', 'dashboard'") > 0, 'on the shell lists, right under the first overview');
const esc = s => s, html = new Function('window', 'VIEWS', 'VIEW_CSS', 'esc', page + '\nreturn VIEWS.adsOverview1.render();')({}, {}, [], esc), at = k => html.indexOf('id="ao_' + k + '"');
ok(at('hc') > 0 && ['big', 'wht', 'wot', 'tt', 'acc'].reduce((m, k) => at(k) > m ? at(k) : Infinity, at('hc')) < Infinity, 'the hour graph on top, the rest in order');
ok(/VIEWS\.adtoolOverview = \{/.test(old) && old.indexOf('adsOne') < 0, 'the first overview does not know this page');
ok(/if \(w\.unread\) throw/.test(src) && /catch\(\(\) => \{ unread = true; return null; \}\)/.test(src), 'money that could not be read is said, not shown as nought');
if (fails.length) { console.log('FAIL (' + fails.length + ')'); fails.forEach(x => console.log('  - ' + x)); process.exit(1); }
console.log('PASS adsone: the last day, the proof, where the money went, the suggestion, the reasons and the night');

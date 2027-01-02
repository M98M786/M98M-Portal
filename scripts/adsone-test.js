/* adsone-test.js — Advertising overview 1 (owner, 2 Jan 2027). `node scripts/adsone-test.js` from the repo root. */
'use strict';
const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r/g, '');
const src = read('engine/worker.js'), page = read('frontend/view-zz-adsOne.js'), shell = read('src/shell.html'), old = read('frontend/view-adtool-overview.js');
const i = src.indexOf('/* ADSONE-PURE-BEGIN */'), j = src.indexOf('/* ADSONE-PURE-END */'); if (i < 0 || j < 0) { console.log('FAIL: markers'); process.exit(1); }
const A = new Function(src.slice(i, j) + '\nreturn { aoLast, aoProof, aoRow, aoPair, AO_ACT };')();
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
ok(A.aoRow(L, o(3, 5, 4, [0, 0], [0, 0]), 1).join() === '1,A,T,,3,5,0,0,0,0,8,50,2,6,1,0', 'an older period can hold a listing with no ad money in the last 30 days');
/* today beside yesterday at the same time */
const pr = A.aoPair([{ account: 'A', item_id: 7, spend: 3.1, sales: 9, clicks: 5, au: 1, orders: 2, units: 3, at: 'x' }, { account: 'A', item_id: 8, spend: 0, sales: 0, clicks: 0, au: 0, orders: 1, units: 1 }], [{ account: 'A', item_id: 7, spend: 2, sales: 4, clicks: 3, au: 1 }, { account: 'A', item_id: 7, orders: 5, units: 6 }, { account: 'B', item_id: 9, spend: 1, sales: 0, clicks: 1, au: 0 }]);
ok(JSON.stringify(pr) === '{"rows":[["7",3.1,9,5,1,2,2,4],["9",0,0,0,0,0,1,0]],"acc":{"now":[["A",3.1,9,5,1,3,4]],"was":[["A",2,4,3,1,5,6],["B",1,0,1,0,0,0]]}}', 'listings and accounts of both days: ' + JSON.stringify(pr));
/* the thirteen period boxes and their days */
ok(P.PS.map(P.LB).join() === 'Today,Yesterday,3 days,4 days,5 days,6 days,7 days,2 weeks,3 weeks,4 weeks,30 days,31 days,Last month', 'his thirteen boxes, in his order');
P.S.D = { today: '2027-01-02', to: '2027-01-01', days: [] }; const wn = k => [P.win(k), P.win(k, 1)].map(x => x.f + '>' + x.t).join(' ');
ok(wn('today') === '2027-01-02>2027-01-02 2027-01-01>2027-01-01' && wn('d1') === '2027-01-01>2027-01-01 2026-12-31>2026-12-31' && wn('d3') === '2026-12-30>2027-01-01 2026-12-27>2026-12-29', 'today, yesterday, 3 days');
ok(wn('d14') === '2026-12-19>2027-01-01 2026-12-05>2026-12-18' && wn('d31') === '2026-12-02>2027-01-01 2026-11-01>2026-12-01' && wn('lm') === '2026-12-01>2026-12-31 2026-11-01>2026-11-30', 'weeks, 31 days, last month');
P.S.D.today = '2027-03-31'; ok(wn('lm') === '2027-02-01>2027-02-28 2027-01-01>2027-01-31' && P.L('lm').join() === 'February,January,28,in February', 'a short month against the month before');
P.S.D = { today: '2027-01-02', to: '2026-12-31', days: [] }; ok(P.L('d1')[0] === '31 Dec', 'a day is not called yesterday when yesterday is not in'); P.S.D = null;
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
/* the chosen period is what a listing is judged by, whatever its 7 and 30 days say */
const per = R(3, 5, 40, 200, 10, 60, { P: [4, 2], B: [5, 30] }); ok(P.cls(per, 'd1') === 'b' && P.advise(per, 'd1').h === 'One weak day, not a bad ad' && near(P.split([per], 'lm').over, 4 - 2 / 3), 'judged on the box pressed');
ok(!/i > 6 && v !== null/.test(page) && /Night money, estimated/.test(page) && /part: 'hours', k: td \? 'today'/.test(page), 'the night hours are drawn, and today has its own hours');
/* the order of the page and where its figures come from */
ok(/api\('adtoolCommand', \{\}\)/.test(page) && /B\.byAccount\(d\)/.test(page) && /part: 'earn'/.test(page), 'today by account is the first overview\u2019s own block');
/* the same four choices on both sides; Management only; known to the shell; the owner's order; the old page as it was */
ok(Object.keys(A.AO_ACT).every(k => P.ACT[k] === A.AO_ACT[k]) && Object.keys(P.ACT).length === 4, 'the choices read the same');
ok((src.match(/adsOne(Decide)?: \{\n    auth: 'any', fn: async \(p, ctx\) => \{\n      if \(!pagCanSee\(ctx\.user\)\) throw new AuthError/g) || []).length === 2 && VIEWS.adsOverview1.roles.join() === 'Management', 'both routes and the page are Management only');
ok(!/ebayRestCall|ebayCall/.test(src.slice(src.indexOf('  adsOneDecide: {'), src.indexOf('  adsOneDecide: {') + 1600)), 'a choice sends nothing to eBay');
ok(shell.indexOf("'adsOne','adsOneDecide'") > 0 && shell.indexOf("'adsOneDecide'") !== shell.lastIndexOf("'adsOneDecide'") && shell.indexOf("'businessOne', 'adsOverview1', 'dashboard'") > 0, 'on the shell lists, right under Business overview');
const esc = s => s, html = new Function('window', 'VIEWS', 'VIEW_CSS', 'esc', page + '\nreturn VIEWS.adsOverview1.render();')({}, {}, [], esc), at = k => html.indexOf('id="ao_' + k + '"');
ok(at('tba') > 0 && ['pe', 'tr', 'hc', 'big', 'wht', 'wot', 'acc'].reduce((m, k) => at(k) > m ? at(k) : Infinity, at('tba')) < Infinity, 'today by account on top, the day graph, the hours, the rest in order');
ok(/VIEWS\.adtoolOverview = \{/.test(old) && old.indexOf('adsOne') < 0, 'the first overview does not know this page');
ok(/if \(w\.unread\) throw/.test(src) && /catch\(\(\) => \{ unread = true; return null; \}\)/.test(src), 'money that could not be read is said, not shown as nought');
if (fails.length) { console.log('FAIL (' + fails.length + ')'); fails.forEach(x => console.log('  - ' + x)); process.exit(1); }
console.log('PASS adsone: the last day, the proof, where the money went, the suggestion, the reasons, the night and the thirteen periods');

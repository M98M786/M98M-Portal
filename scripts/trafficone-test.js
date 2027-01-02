/* Accounts traffic page: the engine's pure half, the page's arithmetic, its words, and where it stands. node scripts/trafficone-test.js */
const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const src = R('engine/worker.js'), page = R('frontend/view-zz-trafficOne.js'), shell = R('src/shell.html'), old = R('frontend/view-traffic.js');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL ' + m); } }, near = (a, b) => Math.abs(a - b) < 1e-6;

/* ---- engine ---- */
const cut = src.slice(src.indexOf('/* TRAFONE-PURE-BEGIN */'), src.indexOf('/* TRAFONE-PURE-END */'));
const E = new Function(cut + '\nreturn { toUpTo, toRows, toHours, TO_ACT, TO_ROLES };')();
const hr = (h, i) => ({ account: 'A', hour: h, impressions: i, views: i / 10, transactions: 1 });
const u = E.toUpTo([hr(7, 999), hr(8, 100), hr(9, 100), hr(10, 100), hr(11, 999), { account: 'B', hour: 8, impressions: 5 }], { A: [8, 10, .5] });
ok(u.A[0] === 250 && u.A[1] === 25 && near(u.A[2], 2.5), 'the other day is counted from eBay\'s start hour up to the minute of the reading');
ok(!u.B, 'an account not read today has nothing to be set against');
const rw = (d, x) => Object.assign({ item_id: '1', account: 'A', range_days: d, impressions: 10 * d, views: d, transactions: 1, title: 'T', price: 9.99, qty: 4, status: 'ACTIVE', start_time: '2026-10-01T00:00:00Z' }, x);
let r = E.toRows([rw(7), rw(30), rw(30, { item_id: '2', status: 'ENDED' })], { 1: 33 }, { 1: 1 });
ok(r.length === 2 && r[0][2][0] === 70 && r[0][3][0] === 300 && r[0][10] === 33 && r[0][11] === 1 && r[0][8] === '2026-10-01', 'the 7 and 30 day rows of a listing become one');
ok(r[1][2] === 0 && r[1][9] === 0 && r[1][11] === 0, 'a listing outside the 7-day list, and an ended one, are told apart');
ok(E.toRows([rw(7)], {}, {})[0][11] === null, 'no click ad list read means not known, never "no ad"');
const hs = E.toHours([{ hour: 0, impressions: 5, views: 1 }, { hour: 2, impressions: 7, views: 2 }], [{ hour: 2, units: 3 }], 4);
ok(hs.length === 24 && hs[1][0] === 0 && hs[2][2] === 3 && hs[3][0] === null && hs[4][2] === 0 && hs[5][2] === null, 'an hour not recorded yet is empty, never nought');
const routes = src.slice(src.indexOf('  trafficOne: {'), src.indexOf("/* the box's Update now button: orders from eBay"));
ok(routes.length > 500 && (routes.match(/if \(!toOk\(ctx\.user\)\) throw new AuthError/g) || []).length === 2, 'both routes ask for one of the four roles');
ok(!/ebayRestCall|ebayCall|trafficRead/.test(routes), 'neither route reaches eBay');
ok(!/spend|profit|d\[2\]|d\[3\]/.test(routes), 'no ad money or profit leaves the route');
const block = src.slice(src.indexOf('/* ---- ACCOUNTS TRAFFIC PAGE'), src.indexOf("/* one period's losses, kept as sums only"));
ok(!/SUM\([^)]*spend|ad_spend|profit FROM/i.test(block), 'no ad money is read for it');
ok(src.indexOf("traffic_decisions: 'SELECT * FROM traffic_decisions'") > 0 && /ADTOOL_SCHEMA_VERSION = '2027-01-02\.\d+'.*2027-01-02\.7: traffic_decisions/.test(src), 'the choices are in the backup and the schema version moved');

/* ---- page: numbers ---- */
const els = {}, doc = { getElementById: i => els[i] || null, querySelector: () => null }, win = {}, VIEWS = {}, CSS = [];
new Function('window', 'VIEWS', 'VIEW_CSS', 'document', 'safeUrl', page)(win, VIEWS, CSS, doc, x => x);
const P = win.M98M_TRAFFIC, S = P.S, day = i => new Date(Date.UTC(2026, 9, 1 + i, 12)).toISOString().slice(0, 10);
const rows = []; for (let i = 0; i < 94; i++) { const d = day(i), x = i + 1; rows.push(['Sir Hasib', d, 1000 * x, 10 * x, x]); rows.push(['AZHAR ABRT', d, i < 60 ? 20000 : 100, i < 60 ? 100 : 1, i < 60 ? 2 : 0]); }
const data = { days: rows, clicks: [['Sir Hasib', day(0), 5]], today: '2027-01-02', yday: '2027-01-01', hour: 12, was: { b: { 'Sir Hasib': [400, 4, 1] }, m: {} }, read: '2027-01-02 09:00:00' };
const D = P.set(data); const i = s => P.ix(s);
ok(P.iso(D.LAST) === '2027-01-01' && P.iso(D.TOD) === '2027-01-02' && D.A[0] === 'AZHAR ABRT', 'yesterday, today and his account order');
S.p = 'd7'; S.c = 'b'; P.days(); let w = P.win();
ok(P.iso(S.f) === '2026-12-26' && w[4] === 7 && P.iso(w[2]) === '2026-12-19' && P.iso(w[3]) === '2026-12-25', '7 days are seven finished days, set against the seven before');
S.c = 'm'; w = P.win(); ok(P.iso(w[2]) === '2026-11-26' && P.iso(w[3]) === '2026-12-02', 'the same dates last month begin on the same date');
S.p = 'd31'; P.days(); w = P.win(); ok(P.iso(P.back(i('2026-12-31'))) === '2026-11-30' && w[3] - w[2] === 30, 'a month back of 31 December is 30 November, and the days stay 31 different days');
let s = 0; for (let k = w[2]; k <= w[3]; k++) { s += P.sum('Sir Hasib', k, k).s; } ok(s === P.sum('Sir Hasib', w[2], w[3]).s, 'no day counted twice');
S.p = 'today'; S.c = 'b'; P.days(); ok(S.f === D.TOD && P.prev('Sir Hasib').i === 400 && P.prev('').s === 1, 'today is set against the other day up to the same time');
P.set(Object.assign({}, data, { days: rows.filter(q => q[1] !== '2027-01-02') })); P.days(); ok(P.iso(S.f) === '2027-01-01', 'before eBay counts today, Today shows the last full day');
P.set(data); S.p = 'd7'; P.days();
const q = P.split({ i: 900, ctr: .02, cvr: .05, s: .9 }, { i: 1000, ctr: .01, cvr: .04, s: .4 }); ok(near(q[0] + q[1] + q[2], .5) && q[0] < 0 && q[1] > 0, 'the three steps add up to the whole change');
ok(P.split({ i: 1, ctr: 1, cvr: 0, s: 0 }, { i: 1, ctr: 1, cvr: 1, s: 1 }) === null, 'no split without sales');
ok(P.iso(P.dark('AZHAR ABRT')) === day(60) && P.dark('Sir Hasib') === -1, 'an account hardly shown is found with the day it began');

/* ---- page: groups ---- */
const usual = [.01, .05, 700], L = o => Object.assign({ on: 1, stock: 50, w: [7000, 70, 2], m: [30000, 300, 14], t: 'Lamp', id: '1', ad: 1, ck: 0, price: 5 }, o), G = o => P.sort1(L(o), usual, false);
ok(G({}) === '', 'a normal listing is in no group'); ok(G({ stock: 3, w: [7000, 70, 3] }) === 's' && G({ stock: 4, w: [7000, 70, 3] }) === '', 'stock running out');
ok(G({ w: [2000, 20, 1] }) === 'p' && G({ w: 0 }) === 'p', 'lost its place, in the 7-day list or out of it'); ok(G({ m: [30000, 300, 5] }) === 'b', 'opened, not bought');
ok(G({ m: [30000, 150, 7] }) === 'o', 'seen, not opened'); ok(G({ w: [1800, 15, 2], m: [8000, 60, 8] }) === 'm', 'sells when opened'); ok(G({ on: 0, w: 0 }) === '' && P.sort1(L({ w: 0 }), usual, true) === '', 'ended listings and a hardly shown account are left out');
ok(P.advice(L({ g: 'p', id: '407402727045', stock: 0 }), usual, 0)[2] === 'leave' && P.advice(L({ g: 'p', stock: 0 }), usual, 0)[2] === 'stock', 'the bottles taken off sale on purpose are not asked for again');
ok(P.advice(L({ g: 'p', t: 'Christmas lights' }), usual, 0)[2] === 'leave' && P.advice(L({ g: 'p', t: 'Christmas lights' }), usual, 9)[2] !== 'leave', 'a season that is over, and one that is coming');
ok(P.advice(L({ g: 'p', ad: null }), usual, 0)[2] === 'search' && P.advice(L({ g: 'p', ad: 0 }), usual, 0)[2] === 'ad', 'an ad that could not be read is never called missing');
const keys = new Set(Object.values(P.acts).flat()); ok([...keys].every(k => P.ACT[k] && E.TO_ACT[k] === P.ACT[k]) && Object.keys(E.TO_ACT).length === Object.keys(P.ACT).length, 'page and engine know the same choices');

/* ---- page: the face ---- */
const html = VIEWS.trafficAccounts.render(), css = CSS.join(''), pos = k => html.indexOf('id="tf_' + k + '"');
ok(['g3', 'big', 'wf', 'acc', 'fl', 'rb', 'hc', 'tr', 'lt'].every((k, j, a) => pos(k) > 0 && (!j || pos(k) > pos(a[j - 1]))), 'his graph on top, then the parts in the agreed order');
ok((html.match(/data-p="/g) || []).length === 10 && !/<select/.test(html), 'ten day boxes and no drop-down for a choice');
ok(!/undefined|NaN/.test(html) && !/—/.test(html), 'clean text'); ok(!/profit|ROAS|break-even|ad spend/i.test(html), 'no money words: four roles read it');
ok(css.replace(/@container[^{]*\{/g, '').split('}').every(x => !x.trim() || x.split('{')[0].split(',').every(y => /^(\.tf|\[data-theme="ivory"\] \.tf|#tfTip)/.test(y.trim()))), 'no rule reaches another page');
ok((css.match(/\{/g) || []).length === (css.match(/\}/g) || []).length, 'the rules close');
ok(VIEWS.trafficAccounts.roles.join() === E.TO_ROLES.join() && VIEWS.trafficAccounts.label === 'Accounts traffic page', 'same four roles on both sides, his title');
ok(/label: 'Old traffic page'/.test(old) && /Old <span class="goldtext">traffic page/.test(old), 'the page before it is kept under the name he gave');
ok(shell.indexOf("'trafficOne','trafficOneDecide'") > 0 && (shell.match(/'trafficOneDecide'/g) || []).length === 2 && /keys: \['trafficAccounts', 'businessOne'/.test(shell) && /'adtoolOverview', 'traffic', 'overview'\] \}/.test(shell), 'on the shell lists; new page first, old page last');
console.log(bad ? bad + ' of ' + n + ' FAILED' : 'ALL CHECKS PASS (' + n + ')'); process.exit(bad ? 1 : 0);

/* Business overview (businessOne): the engine's pure half, the page's arithmetic, the decision lines, and where it stands. node scripts/bizone-test.js */
const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const src = R('engine/worker.js'), page = R('frontend/view-zz-businessOne.js'), shell = R('src/shell.html'), old = R('frontend/view-overview.js'), inst = R('frontend/view-instructions.js');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL ' + m); } }, near = (a, b) => Math.abs(a - b) < 1e-6;

/* ---- engine ---- */
const E = new Function(src.slice(src.indexOf('/* BIZONE-PURE-BEGIN */'), src.indexOf('/* BIZONE-PURE-END */')) + '\nreturn { BO_MARK, boMove, boStd, boRows, boToday };')();
ok(E.boMove('OPEN') === 1 && E.boMove('CANCEL_REQUESTED') === 1 && E.boMove('ITEM_DELIVERED') === 2 && E.boMove('ITEM_READY_TO_SHIP') === 0 && E.boMove('ITEM_SHIPPED') === 0 && E.boMove('WAITING_BUYER_RESPONSE') === 0, 'whose move a case is');
ok(E.boMove('SOMETHING_NEW') === 1, 'a word eBay has not used before is shown to us, never hidden');
const st = E.boStd(JSON.stringify([{ standardsLevel: 'ABOVE_STANDARD', cycle: { evaluationDate: '2026-12-21T07:00:00Z' }, metrics: [{ name: 'Transaction defect rate', value: { value: '0.15' } }, { name: 'Late shipment rate', value: { value: '6.31' } }] }]));
ok(st.join('|') === 'ABOVE_STANDARD|0.15|6.31||2026-12-21' && st[3] === null, 'standards; a rate eBay did not send is empty, not nought'); ok(E.boStd('not json')[0] === '', 'a broken reading has no level');
const rw = E.boRows([{ account: 'A', d: '2027-01-01', came: 3, bought: 2, half: 1, sold: 30 }], [{ account: 'A', d: '2027-01-01', sold: 28 }, { account: 'B', d: '2027-01-01', sold: 9 }], [{ account: 'A', d: '2027-01-01', cpc: 12, dyn: 4 }], [['A', '2027-01-01', 5, 11]]);
ok(rw.length === 2 && rw[0].join() === 'A,2027-01-01,3,2,1,30,12,4,5,11' && rw[1][5] === 9, 'sold is the larger of the day book and the ledger');
const td = E.boToday([{ account: 'A', created_at: 8, sold: 5, cost: 2, ali_order: 'x' }, { account: 'A', created_at: 9, sold: 6, cost: 2, ali_order: '' }, { account: 'A', created_at: 9, sold: 1, cost: 0, ali_order: 'x' }], h => h);
ok(td.A.slice(0, 4).join() === '3,1,1,12' && td.A[4][9] === 2, 'bought needs the cost and the AliExpress order number');
const rt = src.slice(src.indexOf('  bizOne: {'), src.indexOf("/* the box's Update now button: orders from eBay"));
ok(rt.length > 500 && (rt.match(/sabOk\(ctx\.user\)/g) || []).length >= 2, 'both routes ask for the two roles'); ok(!/ebayRestCall|ebayCall/.test(rt + src.slice(src.indexOf('/* BIZONE-PURE-END */'), src.indexOf('/* ---- ACCOUNTS TRAFFIC PAGE'))), 'nothing here reaches eBay');
ok(src.indexOf("biz_marks: 'SELECT * FROM biz_marks'") > 0 && /ADTOOL_SCHEMA_VERSION = '2027-01-02\.\d+'.*biz_marks/.test(src), 'the marks are in the backup and the schema version moved'); ok(src.indexOf("'Management|businessOne|") > 0, 'its last update is followed');

/* ---- page: numbers ---- */
const win = {}, VIEWS = {}, CSS = []; new Function('window', 'VIEWS', 'VIEW_CSS', 'document', 'safeUrl', 'api', page)(win, VIEWS, CSS, { getElementById: () => null }, x => x, () => Promise.reject(new Error('x')));
const P = win.M98M_BIZ, S = P.S, day = i => new Date(Date.UTC(2027, 0, 1 - i, 12)).toISOString().slice(0, 10), T = '2027-01-02';
const core = [], books = [], traf = []; for (let i = 0; i < 120; i++) { core.push(['Sir Hasib', day(i), 10, 9, 1, 100, i === 2 ? 130 : 70, 20, 20, 90]); if (i < 30) { core.push(['Yaseen Bhai', day(i), 1, 0, 0, 10, 0, 9, 1, 9]); } books.push(['Sir Hasib', day(i), 100, 40, 24, 6, i > 20 ? 2 : 0, i > 20 ? 8 : 10, i < 2 ? 1 : 0, 0]); traf.push(['Sir Hasib', day(i), 1000, 100, 10]); }
P.put('core', { days: core, hrs: [], from: day(119), yday: day(0), today: T, can: { products: true }, bad: [] }); P.put('books', { days: books, yday: day(0), today: T }); P.put('traf', { days: traf });
P.put('live', { today: T, at: T + 'T10:50:00Z', hour: 10, min: 50, acc: { 'Sir Hasib': [5, 3, 1, 50, Array(24).fill(0)] }, old: [['Sir Hasib', '1', '2', 'Lamp', 9, day(1)]], ads: [['Sir Hasib', 4, 20]], fam: [['Sir Hasib', 1, 30], ['Sir Hasib', 0, 30]] });
S.p = '7'; let w = P.win(), b = P.bef(w); ok(w.f === day(6) && w.t === day(0) && b.f === day(13) && b.t === day(7), '7 days end yesterday and are set against the 7 before');
S.p = 'today'; ok(P.win().f === T && P.win().t === T, 'today is today'); S.p = 'yday'; ok(P.win().f === day(0) && P.bef(P.win()).f === day(1), 'yesterday against the day before');
let l = P.led('Sir Hasib', day(6), day(0)); ok(l.ord === 70 && l.bo === 63 && l.sold === 700 && l.cpc === 70 * 6 + 100 && near(l.cpc + l.dyn + l.org, 700) && l.org >= 0, 'an ad sale is never more than the day, and the three kinds add up');
const all = P.led('', day(6), day(0)); ok(all.ord === 77 && near(all.sold, 770) && near(all.cpc + all.dyn + all.org, 770), 'the accounts add up to the company');
l = P.led('', T, T); ok(l.ord === 5 && l.bo === 3 && l.half === 1 && l.cpc === 30 && l.dyn === 20 && l.org === 0, 'today comes from the reading of this minute'); ok(P.led('', day(0), T).ord === 16, 'own days that end today have it in them');
const k = P.bk('Sir Hasib', day(6), day(0)); ok(k.sold === 700 && k.kept === 70 && k.en === 2 && k.est === 20 && near(k.sold - k.fee - k.ali - k.ads - k.vat - k.ret, k.kept) && near(k.mg, 10), 'every £100 adds up to what was kept, and the estimated part is known');
ok(P.bk('', T, T).n === 0, 'today has no books yet'); ok(P.adv('', day(0), day(0)).s === 21 && P.adv('', T, T).r === 20, 'ad spend by day and today');
ok(P.mon(T, -1).f === '2026-12-01' && P.mon(T, -1).t === '2026-12-31' && P.mon('2026-03-31', -1).t === '2026-02-28' && P.mon(T, -2).n === 'November', 'the months');
const q = P.LINE('Sir Hasib'); ok(near(q.m, (q.b.kept + q.b.ads) / q.b.sold) && near(q.need * q.m, q.b.ads / 30) && q.rows.length === 30, 'the line is where the ads are paid for');
const nr = P.norm([...Array(12).fill(0).map((_, i) => ({ v: 110 + i % 2 })), { v: 300 }, ...Array(9).fill(0).map(() => ({ v: 80 }))]); ok(nr.out.some(x => x.v === 300) && nr.run.some(x => x.length === 9 && x[0].v === 80), 'a day outside the range, and eight days or more on one side'); ok(P.norm([{ v: 1 }, { v: 9 }, { v: 1 }]).lo === 0, 'the range never goes under nought for sales');
P.put('adsi', { rows: [['1', 'Sir Hasib', 'A', '', 3, 4, 0, 0, 30, 60, 0, 0, 0, 0, 1, 0], ['2', 'Sir Hasib', 'B', '', 0, 0, 0, 0, 7, 50, 0, 0, 0, 0, 1, 1], ['3', 'Sir Hasib', 'C', '', 0, 0, 0, 0, 9, 1, 0, 0, 0, 0, 1, 0], ['4', 'Sir Hasib', 'D', '', 2, 4, 0, 0, 10, 50, 0, 0, 0, 0, 1, 0]] });
ok(P.waste('').L.length === 2 && near(P.waste('').s, 17), 'ads past what they earned back: no break-even known, no judgement');

const vf = s => ({ verify: { status: s } }), ck = P.chk({ LATE_NOW: vf('PASS'), ACTUAL_PROFIT: vf('STALE'), MARGIN: vf('UNVERIFIED') }); ok(/1 agrees, 1 waits for/.test(ck) && !/not</.test(ck) && P.chk({ MARGIN: vf('UNVERIFIED') }) === '' && /1 does not/.test(P.chk({ MARGIN: vf('FAIL') })), 'a figure with no second count is never called wrong');

/* ---- the decision lines ---- */
const cs = (id, mv, due) => ['RETURN', 'Sir Hasib', '1', 'Lamp', 'b', 'r', mv === 2 ? 'ITEM_DELIVERED' : 'OPEN', due || '', mv, day(3), 5, id, 'o'];
const desk = { cases: [cs('c1', 1, '2026-12-30'), cs('c2', 1, '2027-01-05'), cs('c3', 2), cs('c4', 0)], waiting: [['Sir Hasib', 'bob', '1', 'Lamp', T + 'T08:00:00Z', 'q', 'hi']], open: { late: 1, due: 0, wait: 4, rows: [['Sir Hasib', 'o1', 9, '2026-12-30']], by: [] }, loss: [], std: [], health: [], counts: [], refunds: [], ads: { all: { active: 9, none: 1 }, by: {}, none: [['Sir Hasib', '77', 'N']], multi: [['Sir Hasib', '5', 'M', 'X and Y', 1], ['Sir Hasib', '6', 'M', 'X and Z', 0]] }, pulse: {}, marks: {}, bad: [] };
P.put('desk', desk); const ids = () => P.NEED('').map(x => x.id), find = i => P.NEED('').find(x => x.id === i);
ok(ids().slice(0, 2).join() === 'od,lt' && ['us', 'rp', 'rt', 'ol', 'vt', 'nc', 'yb'].every(i => ids().indexOf(i) > 0), 'past its date first, then today, then this week: ' + ids()); ok(find('dp').v === 1, 'two campaigns count after 90 minutes'); ok(find('us').v === 1 && find('rt').v === 1 && find('yb').k === 'Yaseen Bhai' && find('yb').v === 30, 'each line counts its own'); ok(find('vt').v === '£186', 'last month\'s VAT: ' + find('vt').v);
desk.marks = { 'us:': { mark: 'done', sig: 'c2', by: 'H', day: day(0) }, 'rt:': { mark: 'later', sig: 'c3', by: 'H', day: day(0) }, 'nc:': { mark: 'later', sig: '77', by: 'H', day: T } };
ok(find('us').mk && !find('rt').mk && find('nc').mk, 'done stands, tomorrow is only for its own day'); desk.cases.push(cs('c9', 1, '2027-01-06')); ok(!find('us').mk, 'a new case brings the line back');

/* ---- the face ---- */
const html = VIEWS.businessOne.render(), css = CSS.join(''), pos = i => html.indexOf('id="bo_p' + i + '"'); ok(pos(1) > 0 && pos(1) < html.indexOf('id="bo_pe"') && Array.from({ length: 23 }, (_, i) => i + 2).every(i => pos(i) > pos(i - 1)), 'the dispatch clock is the first thing on the page, above the boxes, then 2 to 24');
ok(P.NAME[1] === 'Orders and dispatch clock' && P.NAME.length === 25 && Object.keys(P.NEEDS).length === 24 && Object.keys(P.R).length === 24, 'twenty-four parts, each with its readings'); ok(!/<select/.test(html + page), 'named boxes, no drop-down'); ok(!/undefined|NaN|—/.test(html) && !/#(e0|f0|ff)[0-5]/i.test(css), 'clean text, no red');
ok((html.match(/class="([^"]*)"/g) || []).every(c => c.slice(7, -1).split(' ').every(x => /^bo(-|$)/.test(x) || ['hgroup', 'enter', 'd1', 'goldtext', 'minibtn'].includes(x))), 'its classes are its own');
ok(css.replace(/@container[^{]*\{/g, '').split('}').every(x => !x.trim() || x.split('{')[0].split(',').every(y => /^(\.bo[ [:]?|\.bo$|\[data-theme="ivory"\] (\.bo|#boTip)|#boTip)/.test(y.trim()))) && (css.match(/\{/g) || []).length === (css.match(/\}/g) || []).length, 'no rule reaches another page');
ok(VIEWS.businessOne.label === 'Business overview' && VIEWS.businessOne.roles.join() === 'Management,Ops Head' && /label: 'Old business overview'/.test(old) && /Old business <span class="goldtext">overview/.test(old), 'the new page has the name, the old one is kept as Old business overview');
ok(/keys: \['trafficAccounts', 'businessOne', 'adsOverview1'/.test(shell) && /'adtoolOverview', 'traffic', 'overview'\] \}/.test(shell) && /canSee\(VIEWS\.businessOne\)\)\?'businessOne'/.test(shell) && (shell.match(/'bizOneMark'/g) || []).length === 2 && /bizOne: 45000/.test(shell), 'on the shell lists; new page in its place, old one last, and it is the page you land on');
ok(/\{ key: 'businessOne', label: 'Business overview'/.test(inst) && /\{ key: 'overview', label: 'Old business overview'/.test(inst) && /'businessOne', 'overview'/.test(inst), 'both are in All instructions');
console.log(bad ? bad + ' of ' + n + ' FAILED' : 'ALL CHECKS PASS (' + n + ')'); process.exit(bad ? 1 : 0);

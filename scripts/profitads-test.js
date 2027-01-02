/* profitads-test.js — the "Profit per order after ads" reading, held by a test (owner, 30 Dec 2026).
   `node scripts/profitads-test.js` from the repo root. It lifts the PAG-PURE block out of the engine and checks
   the owner's own example from his graph, the Management-only gate, and one listing of every kind. */
'use strict';
const fs = require('fs');
const src = fs.readFileSync(require('path').join(__dirname, '..', 'engine', 'worker.js'), 'utf8');
const a = '/* PAG-PURE-BEGIN */', b = '/* PAG-PURE-END */';
const i = src.indexOf(a), j = src.indexOf(b);
if (i < 0 || j < 0) { console.log('FAIL: markers not found'); process.exit(1); }
const fails = [];
const ok = (c, m) => { if (!c) fails.push(m); };
const api = new Function(src.slice(i + a.length, j) + '\nreturn { pagJudge, pagCanSee, pagSort, PAG_GEN_KEEP, pagOrdersRow, pagDayRow, pagDaySum, PAGD_SORTS, pagLeftOut, PAGD_LEFT_OUT, pagOrderState, pagBookFold, pagOutSum, pagLossSum, pagLossPeriods };')();
const R = { general_pct: 10, split: 15 };
const base = { price: 20, paid: 20, ali: 8, ali_source: 'sheet', target: 3, deduct: 4.5, span: 'the 30 days to 29 Dec', where: [] };
const J = (x) => api.pagJudge(Object.assign({}, base, x), R);

/* the gate: Management and nobody else */
ok(api.pagCanSee({ role: 'Management' }) === true, 'Management must see it');
ok(api.pagCanSee({ role: 'Ops Head' }) === false, 'Ops Head must not see it');
ok(api.pagCanSee({ role: 'Advertising Manager' }) === false, 'Advertising Manager must not see it');
ok(api.pagCanSee({ role: 'Team Lead' }) === false, 'Team Lead must not see it');
ok(api.pagCanSee({ role: 'Team Lead', super: true }) === true, 'the owner (super) must see it');
ok(api.pagCanSee(null) === false, 'nobody signed in must not see it');

/* losses month by month and week by week (owner, 2 Jan 2027) */
{
  const add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10), wd = d => (new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7;
  const m = api.pagLossPeriods('month', '2027-01-02', add, wd), w = api.pagLossPeriods('week', '2027-01-02', add, wd), one = api.pagLossPeriods('month', '2027-01-01', add, wd);
  ok(m.map(x => x.from + '>' + x.to + (x.done ? '' : '*') + (x.late ? '!' : '')).join(' ') === '2026-08-13>2026-08-31! 2026-09-01>2026-09-30 2026-10-01>2026-10-31 2026-11-01>2026-11-30 2026-12-01>2026-12-31 2027-01-01>2027-01-01*', 'the months, August from the first day of ad records, January so far: ' + JSON.stringify(m));
  ok(one[one.length - 1].to === '2026-12-31' && one[one.length - 1].done, 'on the 1st the running month has no finished day, so December is the last bar');
  ok(w.length === 13 && w.every(x => wd(x.from) === 0) && w[12].from === '2026-12-28' && w[12].to === '2027-01-01' && !w[12].done && w[11].to === '2026-12-27' && w[11].done, 'thirteen weeks, Monday first, the running one to yesterday: ' + JSON.stringify(w.slice(-2)));
  ok(api.pagLossPeriods('week', '2026-09-02', add, wd)[0].from === '2026-08-17', 'weeks begin with the first whole one on record');
  const sold = (id, account, spend, list) => Object.assign({ item_id: id, account, spend, cpc_spend: spend, ad_sales: 0, ad_units: 0 }, api.pagOrdersRow(list, {}));
  const o = { qty: 1, sold: 20, cost: 8, fees: 4, refunded: 0, out: '' };   /* keeps 0.8 x 8 = 6.40 before ads */
  const rows = [sold('1', 'A', 10, [o]), sold('2', 'A', 2, [o, o]), sold('3', 'A', 5, []), sold('4', 'B', 0, [Object.assign({}, o, { refunded: 20 })]), sold('5', 'B', 0, [Object.assign({}, o, { out: 'wait' })]), sold('6', 'Yaseen Bhai', 50, [o])];
  const L = api.pagLossSum(rows, {});
  ok(L.A.lost_sold === 5.6 && L.A.lose_n === 1, '£6.40 before £12 of ads (VAT in) loses £5.60: ' + JSON.stringify(L.A));
  ok(L.A.lost_idle === 6 && L.A.idle_n === 1, '£5 of ads with no sale is a £6 loss');
  ok(L.A.kept === 10.4 && L.A.keep_n === 1, 'a winner is never netted into the loss');
  ok(L.B.lost_sold === 13.6 && L.B.wait === 1, 'a refund makes a loss without any ad; an order not bought is counted, not judged: ' + JSON.stringify(L.B));
  ok(!L['Yaseen Bhai'], 'the accounts left out stay out');
  ok(L.A.top.map(r => r.id + ':' + r.lost + ':' + r.ads + ':' + r.units).join(' ') === '3:6:6:0 1:5.6:12:1' && L.B.top.length === 1 && L.B.top[0].id === '4', 'the period names its losers, the biggest first, and never a winner: ' + JSON.stringify(L.A.top));
  const many = api.pagLossSum(Array.from({ length: 25 }, (x, n) => sold('m' + n, 'A', n + 1, [])), {});
  ok(many.A.top.length === 10 && many.A.top[0].lost === 30 && many.A.idle_n === 25, 'ten names an account, every loser still counted');
  const day = rows.filter(r => r.units > 0 && !api.pagLeftOut(r.account)).map(r => api.pagDayRow(r, null)), sum = api.pagDaySum(day, { spend: 5, cpc_spend: 5, ad_sales: 0, listings: 1 });
  ok(Math.abs(L.A.kept + L.B.kept - L.A.lost_sold - L.A.lost_idle - L.B.lost_sold - sum.left) < 0.011, 'kept less lost is the true profit left of Sold listings ROAS: ' + sum.left);
  ok(/profitAdsLosses: \{\n    auth: 'any', fn: async \(p, ctx\) => \{\n      if \(!pagCanSee\(ctx\.user\)\) throw/.test(src.replace(/\r/g, '')), 'the losses answer Management only');
}
/* the owner's pinned order (2 Jan 2027), and the box off the Advertising overview */
{
  const rd = f => fs.readFileSync(require('path').join(__dirname, '..', f), 'utf8').replace(/\r/g, ''), sh = rd('src/shell.html'), ov = rd('frontend/view-adtool-overview.js');
  const k = /look: 1,\n\s*keys: \[([^\]]*)\]/.exec(sh), got = k ? k[1].replace(/[\s']/g, '') : '';
  ok(got === 'trafficAccounts,businessOne,adsOverview1,dashboard,soldRoas,profitAds,adsCentre,mktDesk,activeListings,goLive,adtoolListingRevisions,tracking,csShadow,huntQueue,approvedArchive,orderProcessing,itemRisk,adtoolApproval,instructions,adtoolOverview,traffic,overview', 'the pins stand in the owner\'s order: ' + got);
  ok(sh.indexOf("'profitAdsLosses'") > 0, 'the shell knows the losses action');
  ok(ov.indexOf('SOLD_ROAS') < 0 && ov.indexOf('ovSold') < 0, 'no ROAS box on the Advertising overview');
}

/* PRODUCT HISTORY OPENS IN PLACE, everywhere (owner, 2 Jan 2027) */
{
  const path = require('path'), dir = path.join(__dirname, '..', 'frontend'), rd = f => fs.readFileSync(f, 'utf8').replace(/\r/g, '');
  const files = fs.readdirSync(dir).filter(f => /^view-.*\.js$/.test(f)).map(f => path.join(dir, f)).concat(path.join(__dirname, '..', 'src', 'shell.html'));
  const away = [], arrow = [];
  for (const f of files) for (const line of rd(f).split('\n')) {
    if (/href="#adtoolProduct\//.test(line) && /target="_blank"/.test(line.slice(line.indexOf('href="#adtoolProduct/'), line.indexOf('href="#adtoolProduct/') + 160)) && !/data-ph-full/.test(line)) away.push(path.basename(f));
    if (/(<a|<button)[^\n]*[Hh]istory (↗|\\u2197)/.test(line)) arrow.push(path.basename(f));
  }
  ok(!away.length && !arrow.length, 'no history link leaves the page: ' + away.concat(arrow).join(', '));
  const ph = rd(path.join(dir, 'view-adtool-product.js')), inner = ph.slice(ph.indexOf('function page(ROOT, BODY) {'), ph.indexOf("page(function () { return document.querySelector('.at-main'); }, 'atBody');"));
  ok(inner.length > 50000 && !/document\.(getElementById|querySelector)/.test(inner), 'a drawn history never looks outside its own element, so two can stand open');
  ok(/\.ph \.at-tbl th,\.ph \.at-tbl td\{text-align:left;white-space:normal/.test(ph) && /if \(n\.clientWidth\) \{ w = Math\.min\(w, n\.clientWidth\); \}/.test(ph), 'a history box keeps its own table style and never outgrows the card it opens in');
  /* the three the owner wrapped up: last on the page, closed until pressed (2 Jan 2027) */
  const dr = ph.slice(ph.indexOf('  function draw() {')), at = ['at-grid2', 'h += ppcPanel(D)', "fold('weeks'", "fold('pattern'", '>Computed '].map(x => dr.indexOf(x));
  ok(at.every((x, n) => x > 0 && (!n || x > at[n - 1])), 'PPC rules, Week-to-week behaviour, Pattern changes, in that order at the bottom: ' + at.join(','));
  ok(/fold: \{\} \};/.test(ph) && /AT\.fold\[key\] \? ' open' : ''/.test(ph), 'the three start closed');
  ok((rd(path.join(dir, 'view-priceDesk.js')).match(/adtHistBtn\(/g) || []).length === 4 && /adtHistBtn\(r\.item_id\)/.test(rd(path.join(dir, 'view-profitability.js'))), 'Price revision and Profitability carry the history button');
  ok(/document\.addEventListener\('click'[\s\S]{0,900}canSee\(VIEWS\.adtoolProduct\)[\s\S]{0,200}\}, true\);/.test(ph), 'one listener for the whole portal, and only for those who may open the page');
  /* both files run while the portal starts: one name that is not there stops the whole portal, which a syntax check does not see */
  for (const f of ['view-profitAds.js', 'view-adtool-product.js']) {
    const V = {}, el = { addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null }, W = { addEventListener() {}, innerWidth: 1200 };
    let bad = '';
    try { new Function('VIEWS', 'VIEW_CSS', 'window', 'document', 'STATE', 'MutationObserver', 'esc', 'api', rd(path.join(dir, f)))(V, [], W, el, {}, class { observe() {} disconnect() {} }, String, () => Promise.resolve({})); } catch (e) { bad = e.message; }
    ok(!bad && Object.keys(V).length === 1, f + ' starts: ' + bad);
  }
  const pa = rd(path.join(dir, 'view-profitAds.js')), r = pa.slice(pa.lastIndexOf('render: function'));
  ok(r.indexOf('id="pagTop"') > 0 && r.indexOf('id="pagTop"') < r.indexOf('id="pagLossD"') && r.indexOf('id="pagLossD"') < r.indexOf('id="pagMapD"') && r.indexOf('id="pagMapD"') < r.indexOf('id="pagBody"') && !/<details class="pgf[^>]* open/.test(r), 'the boxes, then the two closed graphs, then the listings');
}

/* the owner's example: £20 ads, 100 clicks, 5 orders, £100 sales = £4 of ads an order */
const ex = { cpc_spend: 20, cpc_clicks: 100, cpc_orders: 5, cpc_sales: 100, units: 5, orders: 5, units7: 2, where: [{ kind: 'CPC', live: true, ad_status: 'ACTIVE' }] };
const six = J(Object.assign({ p0: 6, target: 2 }, ex)), three = J(Object.assign({ p0: 3 }, ex));
ok(six.marks.cpc.x === 4 && six.marks.cpc.y === 2, 'a £6 item at £4 of ads keeps £2, got ' + JSON.stringify(six.marks.cpc));
ok(three.marks.cpc.x === 4 && three.marks.cpc.y === -1, 'a £3 item at £4 of ads loses £1, got ' + JSON.stringify(three.marks.cpc));
ok(six.nums.cpc_roas === 5, 'ROAS is 5 in the example');
ok(six.nums.cpc_conv_pct === 5, 'conversion is 5% in the example');
ok(three.state === 'cpc_loss' && three.group === 'loss' && three.worth === 'no', 'the £3 item is a loss on click ads: ' + three.state + '/' + three.group);
ok(/Take it out of CPC/.test(three.decision), 'the £3 item is told to leave CPC');
ok(six.place === 'CPC' && six.tone !== 'bad', 'the £6 item stays in CPC');
ok(six.marks.all.y === 2 && three.marks.all.y === -1, 'the all-orders mark sits on the line');

/* the ROAS box (owner, 30 Dec, second word): break-even, target, current, all time, 7 days, 3 days */
const rs = J(Object.assign({ p0: 6, target: 2, gen_fee: 5, gen_orders: 2, gen_sales: 40, ad_spend7: 10, ad_sales7: 25, ad_spend3: 4, ad_sales3: 0, ad_spend_all: 200, ad_sales_all: 1300, ad_first: '2026-03-14' }, ex));
ok(rs.roas.breakeven === 3.33 && rs.roas.target === 5, 'a £20 sale earning £6 breaks even at 3.33 and keeps a £2 target from 5: ' + JSON.stringify([rs.roas.breakeven, rs.roas.target]));
ok(rs.roas.d30.roas === 5.6 && rs.roas.d30.spend === 25, 'current ROAS counts click ads and General together: ' + JSON.stringify(rs.roas.d30));
ok(rs.roas.d7.roas === 2.5 && rs.roas.d3.roas === 0 && rs.roas.all.roas === 6.5 && rs.roas.all.since === '2026-03-14', 'the 7-day, 3-day and all-time ROAS: ' + JSON.stringify([rs.roas.d7, rs.roas.d3, rs.roas.all]));
ok(rs.roas.cpc30 === 5 && rs.roas.gen30 === 8, 'the 30 days by kind of ad');
ok(/pay from 3\.33×/.test(rs.roas.line) && /From 5\.00×/.test(rs.roas.line) && /ran at 5\.60×/.test(rs.roas.line), 'the ROAS line: ' + rs.roas.line);
const rsNo = J({ p0: 6, target: 2, units: 2, orders: 2 });
ok(rsNo.roas.d30.roas === null && rsNo.roas.d7.roas === null && /no ad spend/.test(rsNo.roas.line), 'no ad spend = no ROAS, said plainly: ' + rsNo.roas.line);
const rsLow = J(Object.assign({ p0: 3 }, ex));
ok(rsLow.roas.breakeven === 6.67 && rsLow.roas.target === null && /below break-even/.test(rsLow.roas.line) && /cannot keep the calculator/.test(rsLow.roas.line), 'ROAS 5 under a break-even of 6.67, target out of reach: ' + rsLow.roas.line);
const rsNc = J({ ali: 0, p0: null, target: null, units: 4, orders: 4, cpc_spend: 3, cpc_sales: 9 });
ok(rsNc.roas.breakeven === null && rsNc.roas.d30.roas === 3 && /No cost is on record/.test(rsNc.roas.line), 'no cost = no break-even, the ROAS itself still shown');
const rsLb = J({ p0: -0.6, units: 6, orders: 6, gen_fee: 2, gen_orders: 2, gen_sales: 40 });
ok(rsLb.roas.breakeven === null && /loses money before any advert/.test(rsLb.roas.line), 'a loss before ads has no break-even ROAS');
ok(J(Object.assign({ p0: 6, roas_ok: false }, ex)).roas.d7.unread === true, 'a failed read is marked, never shown as nought');
for (const r of [rs, rsNo, rsLow, rsNc, rsLb]) ok(!/undefined|NaN|null/.test(r.roas.line), 'clean ROAS wording: ' + r.roas.line);

/* a listing in the £2 to £3 band (owner: test a judging reading there before it ships) */
const band = J({ p0: 2.5, target: 1.5, ali: 4, cpc_spend: 8, cpc_clicks: 70, cpc_orders: 10, cpc_sales: 130, units: 14, orders: 14, units7: 3, where: [{ kind: 'CPC', live: true }] });
ok(band.marks.cpc.x === 0.8 && band.marks.cpc.y === 1.7, '£2.50 before ads at 80p of clicks keeps £1.70');
ok(band.state === 'cpc_ok' && band.group === 'ok', 'at or above the £1.50 target it is worth running: ' + band.state);
const bandThin = J({ p0: 2.5, target: 2, cpc_spend: 15, cpc_clicks: 120, cpc_orders: 10, cpc_sales: 130, units: 10, orders: 10, where: [{ kind: 'CPC', live: true }] });
ok(bandThin.state === 'cpc_thin' && bandThin.tone === 'warn', 'keeps £1 against a £2 target = thin: ' + bandThin.state);

/* no cost on record: no line, never a guess */
const nc = J({ ali: 0, p0: null, target: null, units: 4, orders: 4, cpc_spend: 3 });
ok(nc.state === 'nocost' && nc.p0 === null && nc.marks.all !== undefined, 'cost missing draws no line');
ok(!/keeps|loses/.test(nc.decision), 'cost missing says nothing about keeping or losing');

/* loses before any advert */
const lb = J({ p0: -0.6, required: 23.5, units: 6, orders: 6, gen_fee: 2, gen_orders: 2, gen_sales: 40 });
ok(lb.state === 'loss_before' && lb.group === 'loss' && /23\.50/.test(lb.decision), 'a loss before ads names the price it needs');

/* click ads with no order, spent more than one order earns */
const no = J({ p0: 2, target: 1.5, cpc_spend: 5, cpc_clicks: 40, cpc_orders: 0, units: 3, orders: 3, where: [{ kind: 'CPC', live: true }] });
ok(no.state === 'cpc_no_order' && no.place === 'General' && /Take it out of CPC/.test(no.decision), 'clicks with no order past one order\'s profit leave CPC: ' + no.state);
ok(/General at 10%/.test(no.decision) && /£15/.test(no.decision), 'a £20 listing is sent to General at 10%');
const noCheap = api.pagJudge(Object.assign({}, base, { price: 9, paid: 9, p0: 1.2, target: 1.5, ali: 3, cpc_spend: 4, cpc_clicks: 30, cpc_orders: 0, units: 2, orders: 2 }), R);
ok(/General Dynamic/.test(noCheap.decision), 'a £9 listing is sent to General Dynamic');
const early = J({ p0: 4, cpc_spend: 1.2, cpc_clicks: 9, cpc_orders: 0, units: 5, orders: 5, where: [{ kind: 'CPC', live: true }] });
ok(early.state === 'cpc_early' && early.place === 'CPC', 'a little click spend with no order yet is too early to say');

/* General only: the fee falls 96p in the pound */
const gen = J({ p0: 4, gen_fee: 10, gen_orders: 5, gen_sales: 100, units: 8, orders: 8, where: [{ kind: 'General', live: true, bid_pct: 10 }] });
ok(gen.marks.gen.x === 1.92 && gen.marks.gen.y === 2.08 && gen.marks.gen.est === false, 'General: £2 of fee an order counts £1.92: ' + JSON.stringify(gen.marks.gen));
ok(gen.state === 'gen_thin' || gen.state === 'gen_ok', 'General listing judged in General');
ok(gen.nums.organic === 3, 'three of the eight sold with no advert credited');
const genRate = J({ p0: 4, units: 2, orders: 2, where: [{ kind: 'Dynamic', live: true, bid_pct: 8 }] });
ok(genRate.marks.gen.est === true && genRate.marks.gen.x === 1.54, 'no General order yet: the mark is the rate on the price, marked as an estimate');

/* nothing sold */
const quiet = J({ p0: 4 });
ok(quiet.state === 'no_sale' && quiet.group === 'quiet', 'no sale and no spend is quiet');
const sns = J({ p0: 4, cpc_spend: 6, cpc_clicks: 50, where: [{ kind: 'CPC', live: true }] });
ok(sns.state === 'spend_no_sale' && sns.group === 'loss' && sns.nums.month === -6, 'spending with no sale is a loss of the spend');

/* loss-makers lead the page, the biggest monthly loss first */
const list = [six, three, band, nc, lb, quiet, sns].map((r, k) => Object.assign({ title: 't' + k }, r)).sort(api.pagSort);
ok(list[0].group === 'loss' && list[list.length - 1].group === 'nocost', 'loss first, cost missing last');
ok(list.filter(r => r.group === 'loss').every((r, k, arr) => !k || arr[k - 1].nums.month <= r.nums.month), 'bigger loss before smaller');

/* every sentence is a sentence: no "undefined", no NaN, no double minus */
for (const r of [six, three, band, bandThin, nc, lb, no, noCheap, early, gen, genRate, quiet, sns]) {
  const t = [r.head, r.decision].concat(r.say).join(' ');
  ok(!/undefined|NaN|null|\u2212\u2212|-\u00a3|\u00a3-/.test(t), 'bad wording in ' + r.state + ': ' + t);
}
/* the listings that sold (owner, 31 Dec 2026): each on its own break-even, every ad with its 20% VAT, and every order on its
   OWN figures: what the buyer paid, the fee eBay charged, the AliExpress cost typed when it was bought */
const cal = { price: 20, paid: 20, ali: 8, target: 3 };
const O = (x) => Object.assign({ qty: 1, sold: 20, cost: 8, fees: 5.75, refunded: 0, v: '' }, x);   /* 0.8 x (20 - 5.75 - 8) = 5 */
const D = (orders, ads, c, est) => api.pagDayRow(Object.assign({}, ads, api.pagOrdersRow(orders, est)), c === undefined ? cal : c);
const one = D([O()], { spend: 1, cpc_spend: 1, ad_sales: 12 });
ok(one.ad_cost === 1.2 && one.roas === 10, 'his example: £1 of ads is £1.20, so £12 of sales is a ROAS of 10: ' + JSON.stringify(one));
const under = D([O()], { spend: 5, cpc_spend: 5, ad_sales: 20, ad_units: 1 });
ok(under.breakeven === 4 && under.target === 10 && under.roas === 3.33 && under.group === 'below' && under.keep === -1 && under.p0 === 5 && under.sell === 20, 'one £20 sale on £5 of clicks costs £6 and loses £1: ' + JSON.stringify(under));
const even = D([O()], { spend: 4.1666667, cpc_spend: 4.1666667, ad_sales: 20 });
ok(even.roas === 4 && even.keep === 0, 'at break-even ROAS nothing is left and nothing is lost');
const midd = D([O()], { spend: 3, cpc_spend: 3, ad_sales: 20 }), goodd = D([O()], { spend: 1.5, cpc_spend: 1.5, ad_sales: 20 });
ok(midd.group === 'mid' && midd.keep === 1.4 && goodd.group === 'good' && goodd.keep === 3.2, 'under target, and at target');
const gend = D([O()], { spend: 2, cpc_spend: 0, ad_sales: 20 });
ok(gend.gen_fee === 2 && gend.keep === 2.6, 'a General fee carries its VAT too: ' + gend.keep);
const refd = D([O(), O({ refunded: 6.5 })], { spend: 1, cpc_spend: 1, ad_sales: 20 });
ok(refd.keep === 2.3, 'a refund comes off: ' + refd.keep);
/* processed orders only (owner, 31 Dec): what is not bought brings nothing in and is counted by its reason */
const St = (o, b, a) => api.pagOrderState(Object.assign({ status: 'NOT_STARTED', sold: 20, fees: 5.75, cost: 0, refunded: 0, ali: '' }, o), b === undefined ? null : b, a);
const Y = { cost: 0, ali: '', cancelled: 1, mark: 'yellow #ffff00 x14' }, G = { cost: 0, ali: '', cancelled: 1, mark: 'orange \u00b7 Engine accepted' }, W = { cost: 0, ali: '', cancelled: 0, mark: '' };
ok(St({}, Y).out === 'yellow' && St({}, G).out === 'orange' && St({}, W).out === 'wait' && St({}).out === 'nosheet' && St({ status: 'CANCELLED' }, W).out === 'ebay' && St({ cancel_state: 'CANCELED' }, W).out === 'ebay' && St({}, W, true).out === 'ask' && St({ refunded: 20 }, W).out === 'refund', 'every reason an order was not processed');
ok(St({ cost: 4, ali: '12345678' }).out === '' && St({ cost: 4, ali: '12345678' }, Object.assign({}, Y, { cost: 4, ali: '12345678' })).out === '' && !St({ cost: 4, ali: '12345678' }, Y).dead, 'a yellow row that was bought is processed');
ok(St({ cost: 4 }, W).out === '' && St({ ali: '12345678' }, W).out === '' && St({ cost: 4 }, Object.assign({}, Y, { cost: 4 })).out === 'yellow' && St({ cost: 4, status: 'CANCELLED' }, W).out === 'ebay', 'a cost with no number is a purchase in progress, never on a cancelled order');
ok(St({ cost: 4, ali: '12345678', status: 'CANCELLED' }, Y).dead === true && St({ cost: 4, ali: '12345678', status: 'CANCELLED' }, Y).out === '', 'bought, then cancelled');
const outd = D([O(), O({ cost: 0, out: 'wait', qty: 2 }), O({ cost: 0, out: 'yellow', refunded: 20 })], { spend: 1, cpc_spend: 1, ad_sales: 20 });
ok(outd.before === 5 && outd.keep === 3.8 && outd.units === 1 && outd.orders === 1 && outd.refunds === 0 && outd.out_units === 3, 'not processed: no sale, no cost, no refund: ' + JSON.stringify(outd));
const none0 = api.pagOrdersRow([O({ out: 'wait' }), O({ out: 'orange', repl_wait: 1 })]), osum = api.pagOutSum([none0, api.pagOrdersRow([O({ out: 'wait', qty: 2 }), O()])]);
ok(none0.units === 0 && none0.revenue === 0 && osum.units === 4 && osum.orders === 3 && osum.why.wait === 3 && osum.why.orange === 1 && osum.repl_wait === 1, 'counted by reason: ' + JSON.stringify(osum));
/* the box closes on the dispatch clock, in orders (owner, 31 Dec: "I have above 300 orders, why fewer?") */
const osl = api.pagOutSum([none0, api.pagOrdersRow([O({ out: 'wait', qty: 2 }), O(), O({ out: 'ebay', gone: true })])], [api.pagOrdersRow([O({ out: 'wait' }), O({ gone: true })])]);
ok(osl.came === 7 && osl.processed === 1 && osl.orders === 4 && osl.left === 2 && osl.gone === 2 && osl.why_n.wait === 2 && osl.why.wait === 3 && osl.came === osl.processed + osl.orders + osl.left, 'orders came = bought + not bought + accounts left out: ' + JSON.stringify(osl));
const deadd = D([O(), O({ dead: true, refunded: 20, cost: 4 })], {});
ok(deadd.before === 1.8 && deadd.refunds === 0 && deadd.sales === 20 && deadd.fees === 5.75 && deadd.units === 2 && deadd.dead_units === 1 && deadd.dead_cost === 4 && deadd.fee_real === 1, 'bought, then cancelled: the cost is lost and nothing else: ' + JSON.stringify(deadd));
ok(D([O({ dead: true, cost: 4 })], {}).head === 'Bought, then cancelled' && D([O({ dead: true, cost: 4 })], {}).keep === -3.2, 'a listing whose only order was cancelled after buying');
const repd = D([O({ repl_cost: 8.5, repl_n: 1 })], {});
ok(repd.ali === 16.5 && repd.before === -1.8 && repd.repl_n === 1 && repd.repl_cost === 8.5 && repd.cost_real === 1, 'a replacement is a second cost on the same sale: ' + JSON.stringify(repd));
/* the sheet's rows of one order */
const nu = (v) => Number(v) || 0, di = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.length >= 8 ? d : ''; };
const Rw = (tab, title, cost, ali, x) => Object.assign({ workbook_id: 'b', tab, title, cost, ali_order: ali, cancelled: 0, mark: '' }, x);
const bf = api.pagBookFold([Rw('7 December', 'Lamp', '2.11', '1111111111'), Rw('17 December', 'REPLACEMENT ORDER \u2014 Lamp', '2.21', '2222222222'), Rw('23 December', 'REPLACEMENT ORDER \u2014 Lamp', '2.25', '3333333333'), Rw('24 December', 'REPLACEMENT ORDER \u2014 Lamp', '2.25', '3333333333'), Rw('31 December', 'REPLACEMENT ORDER \u2014 Lamp', '', '')], nu, di);
ok(bf.own.cost === 2.11 && bf.repl_cost === 4.46 && bf.repl_n === 2 && bf.repl_wait === 1, 'the first cost, both replacements bought, one still pink, a copied row once: ' + JSON.stringify(bf));
const bf2 = api.pagBookFold([Rw('1', 'Lamp', '2', '1111111111'), Rw('1', 'Lamp', '3', '1111111111'), Rw('2', 'Lamp', '4', '1111111111', { cancelled: 1, mark: 'yellow' })], nu, di);
ok(bf2.own.cost === 5 && bf2.own.cancelled === 1 && bf2.repl_n === 0 && api.pagBookFold(null, nu, di).own === null, 'rows of one tab add up, a second tab is the same purchase: ' + JSON.stringify(bf2));
const freed = D([O(), O()], { spend: 0, ad_sales: 0 }), zero = D([O()], { spend: 1, cpc_spend: 1, ad_sales: 0 });
ok(freed.group === 'free' && freed.roas === null && freed.keep === 10, 'sold with no ad spend');
ok(zero.group === 'below' && zero.roas === 0 && zero.keep === 3.8, 'ad spend with no ad sale is below break-even even when the listing keeps money');
/* the £2-£3 band: £10 price, £2.40 before ads, £1.50 target */
const bandd = D([O({ sold: 10, fees: 3, cost: 4 })], { spend: 1, cpc_spend: 1, ad_sales: 10 }, { price: 10, paid: 10, ali: 4, target: 1.5 });
ok(bandd.breakeven === 4.17 && bandd.target === 11.11 && bandd.roas === 8.33 && bandd.group === 'mid' && bandd.keep === 1.2, 'a £2.40 listing is above break-even, not a loss: ' + JSON.stringify(bandd));
const thin = D([O({ sold: 10, fees: 4.25, cost: 4 })], { spend: 0.5, cpc_spend: 0.5, ad_sales: 10 }, { price: 10, paid: 10, ali: 4, target: 1.5 });
ok(thin.p0 === 1.4 && thin.target === null && thin.group === 'mid', 'an order that earns less than the target is never shown as at target');
const nocost = D([O({ sold: 12, cost: 0 })], { spend: 3, cpc_spend: 3, ad_sales: 18 }, { price: 12, paid: 12, ali: 0, target: null });
ok(nocost.group === 'nocost' && nocost.roas === 5 && nocost.keep === null && nocost.breakeven === null && nocost.nocost_units === 1, 'no paid cost anywhere keeps its ROAS and nothing is guessed');
const gone = D([O()], { spend: 1, cpc_spend: 1, ad_sales: 20 }, null);
ok(gone.live === false && gone.keep === 3.8 && gone.breakeven === 4 && gone.target === null && gone.group === 'good', 'a listing no longer live is still judged on its own orders: ' + JSON.stringify(gone));
const lossd = D([O({ sold: 9, fees: 0.75, cost: 9 })], { spend: 0, ad_sales: 0 }, { price: 9, paid: 9, ali: 9, target: 1.5 });
ok(lossd.group === 'below' && lossd.breakeven === null && lossd.keep === -0.6, 'loses before any advert');
/* the real figures first; only what does not exist yet is filled, and it is counted */
const twoCosts = D([O({ cost: 6 }), O({ cost: 11 })], { spend: 0, ad_sales: 0 });
ok(twoCosts.before === 9.2 && twoCosts.cost_real === 2 && twoCosts.cost_est === 0 && twoCosts.ali === 17, 'two options at two prices paid: each order on its own cost: ' + JSON.stringify(twoCosts));
const wait = D([O({ v: 'red' }), O({ cost: 0, v: 'blue', qty: 2, sold: 40, fees: 11.5 })], { spend: 0, ad_sales: 0 }, cal, { by: { blue: 6, red: 8 }, any: 7, fee: 0.2 });
ok(wait.cost_real === 1 && wait.cost_est === 2 && wait.ali === 20 && wait.before === 18.2, 'not bought yet: the last price paid for that same option, counted as waiting: ' + JSON.stringify(wait));
const waitAny = D([O({ cost: 0, v: 'green' })], {}, cal, { by: { blue: 6 }, any: 7, fee: 0.2 });
ok(waitAny.ali === 7 && waitAny.cost_est === 1, 'no price paid for that option: the item\'s own average paid');
const waitCalc = D([O({ cost: 0 })], {}, cal, { by: {}, any: 0, fee: 0 });
ok(waitCalc.ali === 8 && waitCalc.cost_est === 1 && waitCalc.nocost_units === 0, 'never bought before: the calculator\'s cost, counted as waiting');
const feeWait = D([O(), O({ fees: 0, sold: 40, cost: 16 })], {}, cal);
ok(feeWait.fees === 17.25 && feeWait.fee_real === 1 && feeWait.fee_est === 1, 'fee not posted yet: that listing\'s own fee share (5.75 of 20): ' + JSON.stringify(feeWait));
const feeFleet = D([O({ fees: 0 })], {}, cal, { by: {}, any: 0, fee: 0.25 });
ok(feeFleet.fees === 5 && feeFleet.fee_est === 1, 'no fee on any order of it yet: the share handed in');
const boughtRef = D([O({ cost: 0, refunded: 20 })], {}, cal, { by: {}, any: 8, fee: 0.2 });
ok(boughtRef.refunds === 20 && boughtRef.keep === -15, 'bought, cost not typed yet, refunded: the refund and the cost both count');
/* the box: everything inside, the ads of unsold listings and of the unknown cost too */
const mix = api.pagDaySum([under, bandd, freed, nocost, refd], { spend: 5, ad_sales: 2, listings: 3 });
ok(mix.counts.sold === 5 && mix.counts.below === 1 && mix.counts.mid === 1 && mix.counts.good === 0 + (refd.group === 'good' ? 1 : 0) && mix.counts.free === 1 && mix.counts.nocost === 1, 'counts');
ok(mix.ads === 15 && mix.ads_vat === 3 && mix.ad_cost === 18 && mix.ad_sales === 70 && mix.roas === 3.89, 'every ad with its VAT: ' + JSON.stringify(mix));
ok(mix.before === 27.4 && mix.refunds === 6.5 && mix.left === 2.9, 'profit before ads less refunds less every ad: ' + mix.left);
ok(mix.breakeven === 4.03 && mix.tone === 'bad', 'the mix against its break-even: ' + mix.breakeven);
ok(mix.firm.cost_real === 6 && mix.firm.cost_est === 0 && mix.firm.fee_real === 6 && mix.nocost_units === 1 && mix.pic.items === 6, 'how much of it is real: ' + JSON.stringify(mix.firm));
ok(api.pagDaySum([], null).roas === null && api.pagDaySum([], null).tone === 'none' && api.pagDaySum([], null).left === 0, 'nothing sold');
ok(api.pagDaySum([], { spend: 10, listings: 4 }).left === -12 && api.pagDaySum([], { spend: 10, listings: 4 }).tone === 'bad', '£10 of ads and no sale is a £12 loss');
/* the full picture: every line adds up to the box's own totals, whatever sold, bought or not */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let k = 0; k < 400; k++) {
  const rowsR = []; let unitsAll = 0;
  for (let q = 0; q < Math.floor(rnd() * 40); q++) {
    const S = 4 + rnd() * 26, sp = rnd() * 9, list = [];
    for (let z = 0; z < 1 + Math.floor(rnd() * 4); z++) {
      const n = 1 + Math.floor(rnd() * 3), kind = rnd();
      list.push({ qty: n, sold: S * n, cost: kind < 0.75 ? S * n * (0.2 + rnd() * 0.5) : 0, out: kind > 0.9 ? 'wait' : '', dead: rnd() < 0.05, repl_cost: rnd() < 0.05 ? S * 0.4 : 0, fees: rnd() < 0.85 ? S * n * 0.18 : 0, refunded: rnd() < 0.1 ? S * n * (rnd() < 0.5 ? 1 : 0.4) : 0, v: rnd() < 0.5 ? 'a' : 'b' });
      if (!list[list.length - 1].out) unitsAll += n;
    }
    rowsR.push(D(list, { spend: sp, cpc_spend: sp * rnd(), ad_sales: rnd() * 40 }, rnd() < 0.15 ? null : { ali: rnd() < 0.85 ? S * 0.4 : 0, target: rnd() < 0.8 ? 1.5 : null }, rnd() < 0.6 ? { by: { a: S * 0.35 }, any: rnd() < 0.7 ? S * 0.38 : 0, fee: 0.17 } : null));
  }
  const m = api.pagDaySum(rowsR, { spend: rnd() * 50, cpc_spend: rnd() * 5, listings: 3 }), p = m.pic, near = (a, b, t) => Math.abs(a - b) < (t || 0.0051);
  ok(near(p.sales - p.fees - p.ali - p.hmrc, m.before) && near(p.cpc + p.gen, m.ads) && near(m.ads + m.ads_vat, m.ad_cost) && near(m.before - m.refunds - m.ad_cost, m.left), 'the list adds up: ' + JSON.stringify(m));
  ok(near(p.hmrc, 0.25 * m.before, 0.0051 * (rowsR.length + 1)), 'VAT to HMRC is a fifth of what is left after fees and cost: ' + p.hmrc + ' / ' + m.before);
  ok(m.units === unitsAll && p.items === m.units - m.nocost_units && (p.items > 0) === !!p.per, 'items on the graph');
  ok(m.firm.cost_real + m.firm.cost_est === p.items, 'every item is on a paid cost or waiting for its cost to be typed: ' + JSON.stringify(m.firm) + ' / ' + p.items);
  if (p.per) ok(near(p.per.p0 - p.per.all, p.per.left) && near(p.per.left * p.items, m.left, 0.0101 * p.items + 0.01) && p.per.sold <= p.per.all + 0.0051, 'one item stands for the whole: ' + JSON.stringify(p.per));
}
/* the two hand-worked accounts are left out until their paid costs are recorded (owner, 31 Dec 2026) */
ok(api.pagLeftOut('Yaseen Bhai') && api.pagLeftOut(' rabia masood ') && !api.pagLeftOut('Sir Hasib') && !api.pagLeftOut('') && !api.pagLeftOut(null) && api.PAGD_LEFT_OUT.length === 2, 'Yaseen Bhai and Rabia Masood are left out, nobody else');
const srt = [freed, nocost, under].sort(api.PAGD_SORTS.worst);
ok(srt[0] === under && srt[2] === nocost, 'biggest loss first, unknown last');

if (fails.length) { console.log('FAIL (' + fails.length + ')'); for (const f of fails) console.log('  - ' + f); process.exit(1); }
console.log('PASS profitads: gate, the owner\'s example, the £2-£3 band and every kind of listing');
if (process.argv[2] === 'show') for (const r of [six, three, band, no, gen, lb]) console.log('\n[' + r.state + '] ' + r.head + '\n  ' + r.decision + '\n  · ' + r.say.join('\n  · '));

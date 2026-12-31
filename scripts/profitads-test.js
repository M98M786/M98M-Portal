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
const api = new Function(src.slice(i + a.length, j) + '\nreturn { pagJudge, pagCanSee, pagSort, PAG_GEN_KEEP, pagDayRow, pagDaySum, PAGD_SORTS };')();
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
/* the listings that sold (owner, 31 Dec 2026): each on its own break-even, every ad with its 20% VAT */
const cal = { price: 20, paid: 20, ali: 8, p0: 5, target: 3 };
const D = (d, c) => api.pagDayRow(d, c === undefined ? cal : c);
const one = D({ units: 1, spend: 1, cpc_spend: 1, ad_sales: 12 });
ok(one.ad_cost === 1.2 && one.roas === 10, 'his example: £1 of ads is £1.20, so £12 of sales is a ROAS of 10: ' + JSON.stringify(one));
const under = D({ units: 1, orders: 1, revenue: 20, spend: 5, cpc_spend: 5, ad_sales: 20, ad_units: 1 });
ok(under.breakeven === 4 && under.target === 10 && under.roas === 3.33 && under.group === 'below' && under.keep === -1, 'one £20 sale on £5 of clicks costs £6 and loses £1: ' + JSON.stringify(under));
const even = D({ units: 1, spend: 4.1666667, cpc_spend: 4.1666667, ad_sales: 20 });
ok(even.roas === 4 && even.keep === 0, 'at break-even ROAS nothing is left and nothing is lost');
const midd = D({ units: 1, spend: 3, cpc_spend: 3, ad_sales: 20 }), goodd = D({ units: 1, spend: 1.5, cpc_spend: 1.5, ad_sales: 20 });
ok(midd.group === 'mid' && midd.keep === 1.4 && goodd.group === 'good' && goodd.keep === 3.2, 'under target, and at target');
const gend = D({ units: 1, spend: 2, cpc_spend: 0, ad_sales: 20 });
ok(gend.gen_fee === 2 && gend.keep === 2.6, 'a General fee carries its VAT too: ' + gend.keep);
const refd = D({ units: 2, spend: 1, cpc_spend: 1, ad_sales: 20, refunds: 6.5 });
ok(refd.keep === 2.3, 'a refund comes off: ' + refd.keep);
const voidd = D({ units: 2, spend: 1, cpc_spend: 1, ad_sales: 20, void_units: 1 });
ok(voidd.before === 5 && voidd.keep === 3.8, 'refunded and never bought: that item earns nothing: ' + voidd.keep);
const freed = D({ units: 2, spend: 0, ad_sales: 0 }), zero = D({ units: 1, spend: 1, cpc_spend: 1, ad_sales: 0 });
ok(freed.group === 'free' && freed.roas === null && freed.keep === 10, 'sold with no ad spend');
ok(zero.group === 'below' && zero.roas === 0 && zero.keep === 3.8, 'ad spend with no ad sale is below break-even even when the listing keeps money');
/* the £2-£3 band: £10 price, £2.40 before ads, £1.50 target */
const bandd = D({ units: 1, spend: 1, cpc_spend: 1, ad_sales: 10 }, { price: 10, paid: 10, ali: 4, p0: 2.4, target: 1.5 });
ok(bandd.breakeven === 4.17 && bandd.target === 11.11 && bandd.roas === 8.33 && bandd.group === 'mid' && bandd.keep === 1.2, 'a £2.40 listing is above break-even, not a loss: ' + JSON.stringify(bandd));
const thin = D({ units: 1, spend: 0.5, cpc_spend: 0.5, ad_sales: 10 }, { price: 10, paid: 10, ali: 4, p0: 1.4, target: 1.5 });
ok(thin.target === null && thin.group === 'mid', 'an order that earns less than the target is never shown as at target');
const nocost = D({ units: 1, spend: 3, cpc_spend: 3, ad_sales: 18 }, { price: 12, paid: 12, ali: 0, p0: null, target: null }), gone = D({ units: 1, spend: 1, ad_sales: 9 }, null);
ok(nocost.group === 'nocost' && nocost.roas === 5 && nocost.keep === null && nocost.breakeven === null, 'cost missing keeps its ROAS and nothing is guessed');
ok(gone.group === 'nocost' && gone.head === 'Not live now', 'a listing no longer live');
const lossd = D({ units: 1, spend: 0, ad_sales: 0 }, { price: 9, paid: 9, ali: 9, p0: -0.6, target: 1.5 });
ok(lossd.group === 'below' && lossd.breakeven === null && lossd.keep === -0.6, 'loses before any advert');
/* the box: everything inside, the ads of unsold listings and of the unknown cost too */
const mix = api.pagDaySum([under, bandd, freed, nocost, refd], { spend: 5, ad_sales: 2, listings: 3 });
ok(mix.counts.sold === 5 && mix.counts.below === 1 && mix.counts.mid === 1 && mix.counts.good === 0 + (refd.group === 'good' ? 1 : 0) && mix.counts.free === 1 && mix.counts.nocost === 1, 'counts');
ok(mix.ads === 15 && mix.ads_vat === 3 && mix.ad_cost === 18 && mix.ad_sales === 70 && mix.roas === 3.89, 'every ad with its VAT: ' + JSON.stringify(mix));
ok(mix.before === 27.4 && mix.refunds === 6.5 && mix.left === 2.9, 'profit before ads less refunds less every ad: ' + mix.left);
ok(mix.breakeven === 4.03 && mix.tone === 'bad', 'the mix against its break-even: ' + mix.breakeven);
ok(api.pagDaySum([], null).roas === null && api.pagDaySum([], null).tone === 'none' && api.pagDaySum([], null).left === 0, 'nothing sold');
ok(api.pagDaySum([], { spend: 10, listings: 4 }).left === -12 && api.pagDaySum([], { spend: 10, listings: 4 }).tone === 'bad', '£10 of ads and no sale is a £12 loss');
/* the full picture: every line adds up to the box's own totals, whatever sold */
const calF = (S, ali, ded, t) => ({ price: S, paid: S, ali, deduct: ded, p0: Math.round(80 * (S - ded - ali)) / 100, target: t });
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let k = 0; k < 400; k++) {
  const rowsR = [];
  for (let q = 0; q < Math.floor(rnd() * 40); q++) {
    const S = 4 + rnd() * 26, u = 1 + Math.floor(rnd() * 5), sp = rnd() * 9;
    rowsR.push(D({ units: u, spend: sp, cpc_spend: sp * rnd(), ad_sales: rnd() * 40, refunds: rnd() < 0.1 ? S * 0.8 : 0, void_units: rnd() < 0.05 ? 1 : 0 }, rnd() < 0.1 ? null : calF(S, S * (0.2 + rnd() * 0.5), S * 0.18, rnd() < 0.8 ? 1.5 : null)));
  }
  const m = api.pagDaySum(rowsR, { spend: rnd() * 50, cpc_spend: rnd() * 5, listings: 3 }), p = m.pic, near = (a, b, t) => Math.abs(a - b) < (t || 0.0051);
  ok(near(p.sales - p.fees - p.ali - p.hmrc, m.before) && near(p.cpc + p.gen, m.ads) && near(m.ads + m.ads_vat, m.ad_cost) && near(m.before - m.refunds - m.ad_cost, m.left), 'the list adds up: ' + JSON.stringify(m));
  ok(p.items === m.units - m.nocost_units && (p.items > 0) === !!p.per, 'items on the graph');
  if (p.per) ok(near(p.per.p0 - p.per.all, p.per.left) && near(p.per.left * p.items, m.left, 0.0101 * p.items + 0.01) && p.per.sold <= p.per.all + 0.0051, 'one item stands for the whole: ' + JSON.stringify(p.per));
}
const srt = [freed, nocost, under].sort(api.PAGD_SORTS.worst);
ok(srt[0] === under && srt[2] === nocost, 'biggest loss first, unknown last');

if (fails.length) { console.log('FAIL (' + fails.length + ')'); for (const f of fails) console.log('  - ' + f); process.exit(1); }
console.log('PASS profitads: gate, the owner\'s example, the £2-£3 band and every kind of listing');
if (process.argv[2] === 'show') for (const r of [six, three, band, no, gen, lb]) console.log('\n[' + r.state + '] ' + r.head + '\n  ' + r.decision + '\n  · ' + r.say.join('\n  · '));

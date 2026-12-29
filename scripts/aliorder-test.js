/* aliorder-test.js — AliExpress orders by hand, Method 1 (29 Dec 2026), held by a test. `node scripts/aliorder-test.js` from the repo
   root. The real code of engine/worker.js runs against a made-up eBay, order book and AliExpress: nothing leaves this machine. */
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'engine', 'worker.js'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('not found: ' + a); return src.slice(i, j); };
const fn = name => { const m = new RegExp('^(async )?function ' + name + '\\(', 'm').exec(src); const one = src.slice(m.index, src.indexOf('\n', m.index)); return /\}\s*$/.test(one) ? one : src.slice(m.index, src.indexOf('\n}\n', m.index) + 3); };
let n = 0; const fails = []; const ok = (c, m) => { n++; if (!c) fails.push(m); };
const block = cut('const AE_ORDER_METHOD', '/* hourly, and normally one small read: an access token');
const build = new Function('X', 'const { ebayAccessToken, returnsCfg, csAutoOrderRow, aePost, aeShip, aeCall, aeGate, aeRenew, aeApp, aeAudit, secret, fetch } = X;\n' +
  cut('/* AE-PURE-BEGIN */', '/* AE-PURE-END */') + ['aeB64', 'aeUnB64', 'aeSealKey', 'aeSeal', 'aePut', 'aeOpen', 'aeAccounts', 'csLineVariation'].map(fn).join('\n') +
  "\nconst round2 = v => Math.round((Number(v) || 0) * 100) / 100, AE_API = '', AE_G = { n: 0 };\n" + block + '\nreturn { aeOrdPlan, aeOrdPlace, aeOrdCheck, aeOrdSettle, aeOrdAddress, aeOrdAnswer, aeOrdParams, aeOrdSums, aeOrdVerdict, aeOrdHold, aeOrdMove, aePut };');
const EB = '12-34567-89012', REAL = '1005000000000001', CAR = '1005000000000002';
function world() {
  const kv = {}, sent = [], audit = [], W = { kv, sent, audit, real: 4.21, car: 120, stock: 50, sheet: { found: true, row: 14, tab: '29 December', aCol: 12, cCol: 11, ali: '', cost: '' }, pay: 'PAID', cancel: 'NONE_REQUESTED', street: '1 Test Road', lines: 1, qty: 1, fee: 1.99,
    answer: { aliexpress_ds_order_create_response: { result: { is_success: true, order_list: { number: [3079160000000001, 3079160000000002] } } } } };
  const env = { DB: { prepare(q) { let b = []; const s = { bind(...x) { b = x; return s; },
    async first() { if (/engine_config/.test(q)) return kv[b[0]] ? { v: kv[b[0]] } : null; if (/FROM orders/.test(q)) return { account: 'Test', item_id: '1', sold: 12, ebay_fees: 2, variation: '' }; if (/sourcing/.test(q)) return { s1: 'https://www.aliexpress.com/item/' + REAL + '.html' }; return null; },
    async all() { return { results: Object.keys(kv).filter(k => k.startsWith('ae_acct:')).map(k => ({ k, v: kv[k] })) }; },
    async run() { let c = 0; if (/DO NOTHING/.test(q)) { if (!kv[b[0]]) { kv[b[0]] = b[1]; c = 1; } } else if (/^UPDATE/.test(q)) { if (kv[b[0]] === b[2]) { kv[b[0]] = b[1]; c = 1; } } else { kv[b[0]] = b[1]; c = 1; } return { meta: { changes: c } }; } }; return s; } } };
  W.orders = {
    3079160000000001: { order_status: 'PLACE_ORDER_SUCCESS', user_order_amount: { amount: '4.28', currency_code: 'GBP' }, pay_timeout_second: '7200', child_order_list: { d: [{ product_id: Number(REAL), product_count: 1, actual_shipping_fee: { amount: '0.07' } }] } },
    3079160000000002: { order_status: 'PLACE_ORDER_SUCCESS', user_order_amount: { amount: '121.92', currency_code: 'GBP' }, child_order_list: { d: [{ product_id: Number(CAR), product_count: 1, actual_shipping_fee: { amount: '1.92' } }] } } };
  const sku = (price, id) => ({ sku_id: id, sku_attr: '14:' + id, offer_sale_price: String(price), sku_available_stock: W.stock, currency_code: 'GBP' });
  const X = { secret: async () => 'k', ebayAccessToken: async () => 't', returnsCfg: async () => ({}), csAutoOrderRow: async () => W.sheet, aeGate: async () => {}, aeRenew: async () => true, aeApp: async () => ({}), aeAudit: async (...a) => { audit.push(a); },
    aeShip: async () => ({ list: W.fee === null ? [] : [{ code: 'CAINIAO_FULFILLMENT_PRE', choice: true, fee: W.fee }] }),
    aeCall: async (e, m, p) => { if (/product/.test(m)) { const r = p.product_id === REAL; return { x_response: { result: { ae_item_base_info_dto: { product_id: p.product_id, subject: r ? 'Case' : 'Car', product_status_type: 'onSelling' }, ae_item_sku_info_dtos: { d: r ? [sku(W.real, '11'), sku(9, '12')] : [sku(W.car, '21')] } } } }; } return { x_response: { result: W.orders[JSON.parse(p.single_order_query).order_id] } }; },
    aePost: async (u, a, q, p) => { sent.push(p); await new Promise(r => setTimeout(r, 5)); if (W.answer === 'throw') throw new Error('gone'); return W.answer; },
    fetch: async () => ({ ok: true, json: async () => ({ orderPaymentStatus: W.pay, orderFulfillmentStatus: 'NOT_STARTED', cancelStatus: { cancelState: W.cancel }, lineItems: Array.from({ length: W.lines }, () => ({ legacyItemId: '1', title: 'Case', quantity: W.qty })),
      fulfillmentStartInstructions: [{ shippingStep: { shipTo: { fullName: 'A Buyer', primaryPhone: { phoneNumber: '+44 7700 900123' }, contactAddress: { addressLine1: W.street, addressLine2: 'ebayab12cd3', city: 'Leeds', stateOrProvince: 'West Yorkshire', postalCode: 'LS1 1AA', countryCode: 'GB' } } } }] }) }) };
  const T = build(X); W.T = T; W.env = env; W.ready = T.aePut(env, 'ae_acct:1', { id: '1', label: 'S', access: 'a', access_to: Date.now() + 1e9, refresh_to: Date.now() + 1e9 }); return W;
}
const ASK = { order_id: EB, row: 14, sku_id: '11', car: CAR, car_tag: true };
const plan = (W, x) => W.T.aeOrdPlan(W.env, Object.assign({}, ASK, x), 'me'), place = (W, id) => W.T.aeOrdPlace(W.env, { order_id: EB, plan_id: id }, 'me');
const err = async p => { try { await p; return ''; } catch (e) { return String(e.message); } };
const fresh = async over => { const W = Object.assign(world(), over); await W.ready; return W; };
(async () => {
  let W = await fresh(), P = await plan(W);
  ok(P.ready && P.plan.sums.expect === 4.28 && W.sent.length === 0, 'a good plan, nothing sent: ' + JSON.stringify(P.stops));
  ok(!JSON.stringify(P.plan.address).includes('ebayab12cd3') && P.plan.address.mobile_no === '7700900123' && P.plan.address.province === 'England' && P.plan.address.city === 'West Yorkshire' && P.plan.address.address2 === 'Leeds', 'the address is clean, in AliExpress\'s form');
  ok(['BT92 7JS', 'G21 3PF', 'CF10 1AA', 'PE22 7AA', 'SW16 6QX', 'TD15 1AA'].map(z => W.T.aeOrdAddress({ contactAddress: { postalCode: z } }).to.province).join() === 'Northern Ireland,Scotland,Wales,England,England,', 'the nation from the postcode, none for a border area');
  let R = await place(W, P.plan_id); const body = JSON.parse(W.sent[0].param_place_order_request4_open_api_d_t_o), ext = JSON.parse(W.sent[0].ds_extend_request);
  ok(R.placed && R.kept && R.ali.length === 2 && W.sent.length === 1, 'placed once');
  ok(ext.payment.try_to_pay === 'false' && body.product_items.length === 2 && body.product_items[0].sku_attr === '14:11' && body.product_items[1].product_count === 1 && body.out_order_id === EB + '-1', 'the request');
  ok(/no open plan/.test(await err(place(W, P.plan_id))) && /already placed/.test(await err(plan(W))) && W.sent.length === 1, 'never a second time');
  ok(!JSON.stringify(W.audit).includes('Buyer') && !JSON.stringify(W.kv).includes('Buyer'), 'no name in the audit or in clear in the store');
  let C = await W.T.aeOrdCheck(W.env, { order_id: EB }); ok(C.ok && C.real === '3079160000000001' && C.ship === 0.07, 'check: may be paid ' + JSON.stringify(C.notes));
  W.orders[3079160000000001].child_order_list.d[0].actual_shipping_fee.amount = '0.00'; W.orders[3079160000000001].user_order_amount.amount = '4.21'; C = await W.T.aeOrdCheck(W.env, { order_id: EB }); ok(!C.ok && /tied/.test(C.notes.join()), 'no postage = tied, do not pay');
  Object.assign(W.orders[3079160000000001], { order_status: 'FINISH' }); W.orders[3079160000000001].child_order_list.d[0].end_reason = 'buyer_confirm_goods'; await W.T.aeOrdCheck(W.env, { order_id: EB }); ok(/already placed/.test(await err(plan(W))), 'a delivered order never opens again');
  W.orders[3079160000000001].child_order_list.d[0].end_reason = 'pay_timeout'; await W.T.aeOrdCheck(W.env, { order_id: EB }); P = await plan(W); R = await place(W, P.plan_id); ok(R.placed && JSON.parse(W.sent[1].param_place_order_request4_open_api_d_t_o).out_order_id === EB + '-2', 'an expired one can be placed again, under a new number');
  /* two presses at the same moment */
  W = await fresh(); P = await plan(W); const two = await Promise.allSettled([place(W, P.plan_id), place(W, P.plan_id)]); ok(W.sent.length === 1 && two.filter(x => x.status === 'fulfilled').length === 1, 'two presses, one order: ' + W.sent.length);
  /* lost and unclear answers lock it */
  for (const a of ['throw', { error_response: { code: 'NoAnswer', msg: 'did not answer' } }, { error_response: { code: 'ServiceTimeout', msg: 'rpc timeout' } }, { x_response: { result: { is_success: true, order_list: {} } } }, { x_response: { result: { is_success: false, error_code: 'REPEATED_ORDER_ERROR' } } }, { x_response: { result: { is_success: true, order_list: [99999999999999999] } } }, {}]) {
    W = await fresh({ answer: a }); P = await plan(W); R = await place(W, P.plan_id); ok(R.state === 'unknown' && /already unknown/.test(await err(plan(W))) && W.sent.length === 1, 'unknown locks: ' + JSON.stringify(a) + ' ' + R.state);
    ok(/give the AliExpress numbers/.test(await err(W.T.aeOrdSettle(W.env, { order_id: EB }, 'me'))), 'settling needs a word'); await W.T.aeOrdSettle(W.env, { order_id: EB, none: true }, 'me'); ok((await plan(W)).ready, 'settled: free again');
  }
  W = await fresh({ answer: { x_response: { result: { is_success: false, error_code: 'B_DROPSHIPPER_DELIVERY_ADDRESS_VALIDATE_FAIL', error_msg: 'address' } } } }); P = await plan(W); R = await place(W, P.plan_id); ok(R.state === 'refused' && (await plan(W)).ready, 'a plain no can be planned again');
  /* something moved between plan and place */
  for (const [k, v] of [['real', 4.5], ['car', 119], ['street', '2 Other Road'], ['qty', 2], ['cancel', 'CANCEL_REQUESTED'], ['stock', 0], ['sheet', { found: true, row: 14, aCol: 12, cCol: 11, ali: '3079', cost: '4' }]]) { W = await fresh(); P = await plan(W); W[k] = v; R = await place(W, P.plan_id); ok(!R.placed && W.sent.length === 0, 'moved: ' + k); }
  /* refused at the plan */
  for (const [over, x, why] of [[{ pay: 'PENDING' }, {}, /not PAID/], [{ cancel: 'CANCELED' }, {}, /cancellation/], [{ lines: 2 }, {}, /2 lines/], [{ real: 8 }, {}, /needs no car/], [{ real: 4, qty: 2 }, {}, /needs no car/], [{ car: 130 }, {}, /over £134.50/], [{ car: 20 }, {}, /of £70/], [{ fee: 0 }, {}, /not £1.99/], [{ fee: null }, {}, /no Choice delivery/],
    [{}, { row: 15 }, /not in row 15/], [{}, { sku_id: '' }, /choose the exact option/], [{}, { car_tag: false }, /own page/], [{}, { car: REAL, car_sku_id: '11' }, /same listing/], [{}, { car: '' }, /car: not on AliExpress/], [{ sheet: { found: false, why: 'x' } }, {}, /order book/], [{ sheet: { found: true, row: 14, aCol: 0, cCol: 11, ali: '', cost: '' } }, {}, /not recognised/], [{ stock: 0 }, {}, /in stock/]]) {
    W = await fresh(over); P = await plan(W, x); ok(!P.ready && why.test(P.stops.join(' | ')) && !W.kv['ae_ord:' + EB], 'stops ' + why + ': ' + P.stops.join(' | ')); }
  W = await fresh(); P = await plan(W, { car_tag: false, free_car_test: true }); R = await place(W, P.plan_id); C = await W.T.aeOrdCheck(W.env, { order_id: EB }); ok(P.ready && R.placed && !C.ok && /pay nothing/.test(C.notes.join()), 'the free-car test: placed, never payable');
  W = await fresh({ car: 130 }); ok(!(await plan(W, { car_tag: false, free_car_test: true })).ready, 'the test lifts one check only');
  const T = W.T, st = (o, ph) => ({ fullName: 'A B', primaryPhone: { phoneNumber: ph === undefined ? '07700900123' : ph }, contactAddress: Object.assign({ addressLine1: '1 Road ebayq1w2e3r', city: 'X', stateOrProvince: 'Kent', postalCode: 'ct1 1aa', countryCode: 'GB' }, o) });
  ok(T.aeOrdAddress(st()).to.address === '1 Road' && T.aeOrdAddress(st()).miss.length === 0, 'code at the end of a line'); ok(T.aeOrdAddress(st({}, '')).miss.length === 1, 'no phone'); ok(T.aeOrdAddress(st({ stateOrProvince: '' })).miss.length === 1 && T.aeOrdAddress(st({ stateOrProvince: '' }), 'Kent').miss.length === 0, 'county by hand'); ok(T.aeOrdAddress(st({ countryCode: 'JE' })).miss.length === 1, 'UK only');
  /* the block itself: one sender, never paying; aeCall still reads only */
  const all = src.replace(/\/\*[\s\S]*?\*\//g, ''); ok((all.match(/aeOrdSend\(/g) || []).length === 2 && (all.match(/AE_ORDER_METHOD/g) || []).length === 2 && (all.match(/ds\.order\.create/g) || []).length === 1, 'one way out'); ok(!/afterpay|try_to_pay: 'true'/.test(all), 'no payment'); ok(!/order\.create/.test(cut('const AE_READS', '];')), 'aeCall reads only');
  const sh = fs.readFileSync(path.join(__dirname, '..', 'src', 'shell.html'), 'utf8'); for (const a of ['aeOrdPlan', 'aeOrdPlace', 'aeOrdCheck', 'aeOrdSettle']) { ok(new RegExp("ENGINE_WRITE_ACTIONS = \\[[^\\n]*'" + a + "'").test(sh), 'never re-sent: ' + a); ok(new RegExp(a + ": \\{ auth: 'any', fn: async \\(p, ctx\\) => \\{ if \\(!aeCan\\(ctx.user\\)\\) throw").test(src), 'Management only: ' + a); }
  console.log((fails.length ? 'FAIL\n  ' + fails.join('\n  ') + '\n' : 'PASS ') + (n - fails.length) + '/' + n); process.exit(fails.length ? 1 : 0);
})();

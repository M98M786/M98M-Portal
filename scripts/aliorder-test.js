/* aliorder-test.js — AliExpress orders by hand, Method 1 (29 Dec 2026), held by a test. `node scripts/aliorder-test.js` from the repo
   root. The real code of engine/worker.js runs against a made-up eBay, order book and AliExpress: nothing leaves this machine. */
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'engine', 'worker.js'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('not found: ' + a); return src.slice(i, j); };
const fn = name => { const m = new RegExp('^(async )?function ' + name + '\\(', 'm').exec(src); const one = src.slice(m.index, src.indexOf('\n', m.index)); return /\}\s*$/.test(one) ? one : src.slice(m.index, src.indexOf('\n}\n', m.index) + 3); };
let n = 0; const fails = []; const ok = (c, m) => { n++; if (!c) fails.push(m); };
const block = cut('const AE_ORDER_METHOD', '/* hourly, and normally one small read: an access token');
const build = new Function('X', 'const { ebayAccessToken, returnsCfg, csAutoOrderRow, aePost, aeShip, aeCall, aeGate, aeRenew, aeApp, aeAudit, aeTest, aeFindPic, secret, fetch } = X;\n' +
  cut('/* AE-PURE-BEGIN */', '/* AE-PURE-END */') + ['aeB64', 'aeUnB64', 'aeSealKey', 'aeSeal', 'aePut', 'aeOpen', 'aeAccounts', 'csLineVariation'].map(fn).join('\n') +
  "\nconst round2 = v => Math.round((Number(v) || 0) * 100) / 100, AE_API = '', AE_G = { n: 0 };\n" + block + '\nreturn { aeOrdPlan, aeOrdPlace, aeOrdCheck, aeOrdSettle, aeOrdAddress, aeOrdAnswer, aeOrdParams, aeOrdSums, aeOrdVerdict, aeOrdHold, aeOrdMove, aePut, aeDoor, aeDoorKeyOk, aeDoorKeySet, aeDoorHash, aeOrdPickSku, aeFillWhy, aeFillGet };');
const EB = '12-34567-89012', REAL = '1005000000000001', CAR = '1005000000000002';
function world() {
  const kv = {}, sent = [], audit = [], W = { kv, sent, audit, real: 4.21, car: 120, stock: 50, sheet: { found: true, row: 14, tab: '29 December', aCol: 12, cCol: 11, ali: '', cost: '' }, pay: 'PAID', cancel: 'NONE_REQUESTED', street: '1 Test Road', lines: 1, qty: 1, fee: 1.99,
    answer: { aliexpress_ds_order_create_response: { result: { is_success: true, order_list: { number: [3079160000000001, 3079160000000002] } } } } };
  const env = { DB: { prepare(q) { let b = []; const s = { bind(...x) { b = x; return s; },
    async first() { if (/engine_config/.test(q)) return kv[b[0]] ? { v: kv[b[0]] } : null; if (/FROM orders/.test(q)) return { account: 'Test', item_id: '1', sold: 12, ebay_fees: 2, variation: W.vari || '' }; if (/sourcing/.test(q)) return { s1: 'https://www.aliexpress.com/item/' + REAL + '.html' }; return null; },
    async all() { return { results: Object.keys(kv).filter(k => k.startsWith('ae_acct:')).map(k => ({ k, v: kv[k] })) }; },
    async run() { let c = 0; if (/DO NOTHING/.test(q)) { if (!kv[b[0]]) { kv[b[0]] = b[1]; c = 1; } } else if (/^UPDATE/.test(q)) { if (kv[b[0]] === b[2]) { kv[b[0]] = b[1]; c = 1; } } else { kv[b[0]] = b[1]; c = 1; } return { meta: { changes: c } }; } }; return s; } } };
  W.orders = {
    3079160000000001: { order_status: 'PLACE_ORDER_SUCCESS', user_order_amount: { amount: '4.28', currency_code: 'GBP' }, pay_timeout_second: '7200', child_order_list: { d: [{ product_id: Number(REAL), product_count: 1, actual_shipping_fee: { amount: '0.07' } }] } },
    3079160000000002: { order_status: 'PLACE_ORDER_SUCCESS', user_order_amount: { amount: '121.92', currency_code: 'GBP' }, child_order_list: { d: [{ product_id: Number(CAR), product_count: 1, actual_shipping_fee: { amount: '1.92' } }] } } };
  const sku = (price, id) => ({ sku_id: id, sku_attr: '14:' + id, offer_sale_price: String(price), sku_available_stock: W.stock, currency_code: 'GBP' });
  const X = { secret: async () => 'k', aeTest: async (e, p) => ({ product: { id: p.product }, delivery: [{ fee: 1.99 }], notes: [], raw: { all: 1 }, picture: p.picture, order: p.order }), ebayAccessToken: async () => 't', returnsCfg: async () => ({}), csAutoOrderRow: async (e, c, i, a, uk) => { W.uk = uk; return W.sheet; }, aeGate: async () => {}, aeRenew: async () => true, aeApp: async () => ({}), aeAudit: async (...a) => { audit.push(a); },
    aeShip: async (e, a, pid) => ({ list: W.fee === null ? [] : [{ code: 'CAINIAO_FULFILLMENT_PRE', choice: true, fee: W.fee, over: pid === REAL ? 8 : (W.carOver || null) }] }),
    aeFindPic: async () => W.found || [],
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
  /* the product alone (29 Dec 2026): one line, its own full postage, no car anywhere */
  const ALONE = { car: undefined, car_tag: undefined, alone: true }, one = (total, ship) => ({ answer: { aliexpress_ds_order_create_response: { result: { is_success: true, order_list: { number: [3079160000000003] } } } }, total, ship });
  const lone = async over => { const V = await fresh(over); V.orders[3079160000000003] = { order_status: 'PLACE_ORDER_SUCCESS', user_order_amount: { amount: over.total, currency_code: 'GBP' }, pay_timeout_second: '7200', child_order_list: { d: [{ product_id: Number(REAL), product_count: V.qty, actual_shipping_fee: { amount: over.ship } }] } }; return V; };
  W = await lone(one('6.20', '1.99')); P = await plan(W, ALONE); ok(P.ready && P.plan.sums.expect === 6.2 && P.plan.sums.share === 1.99 && P.plan.car === null && P.plan.left === 3.8, 'alone: planned at price + postage: ' + JSON.stringify([P.stops, P.plan && P.plan.sums]));
  R = P.ready ? await place(W, P.plan_id) : {}; const solo = W.sent.length ? JSON.parse(W.sent[0].param_place_order_request4_open_api_d_t_o) : { product_items: [] };
  ok(R.placed && W.sent.length === 1 && solo.product_items.length === 1 && solo.product_items[0].product_id === Number(REAL) && solo.product_items[0].sku_attr === '14:11' && JSON.parse(W.sent[0].ds_extend_request).payment.try_to_pay === 'false', 'alone: one line, unpaid');
  C = R.placed ? await W.T.aeOrdCheck(W.env, { order_id: EB }) : { notes: [] }; ok(C.ok && C.real === '3079160000000003' && C.total === 6.2 && !C.notes.length, 'alone: may be paid ' + JSON.stringify(C.notes));
  ok(/already placed/.test(await err(plan(W, ALONE))) && W.sent.length === 1, 'alone: never a second time');
  W = await lone(one('7.20', '2.99')); P = await plan(W, ALONE); if (P.ready) { await place(W, P.plan_id); C = await W.T.aeOrdCheck(W.env, { order_id: EB }); } ok(P.ready && !C.ok && /look before paying/.test(C.notes.join()), 'alone: another total = look first');
  W = await lone(Object.assign(one('8.42', '0.00'), { qty: 2 })); P = await plan(W, ALONE); if (P.ready) { await place(W, P.plan_id); C = await W.T.aeOrdCheck(W.env, { order_id: EB }); } ok(P.ready && P.plan.sums.expect === 8.42 && C.ok, 'alone: from the free limit no postage is planned, and none is no alarm: ' + JSON.stringify([P.stops, C.notes]));
  W = await lone(one('6.20', '1.99')); P = await plan(W, ALONE); W.fee = 3.49; R = P.ready ? await place(W, P.plan_id) : { placed: true }; ok(!R.placed && W.sent.length === 0, 'alone: the postage moved = no order');
  for (const [over, x, why] of [[{ sheet: { found: true, row: 14, aCol: 12, cCol: 11, ali: '3079', cost: '' } }, {}, /already filled/], [{ sheet: { found: false, why: 'x' } }, {}, /order book/], [{ stock: 0 }, {}, /in stock/], [{ fee: null }, {}, /no Choice delivery/], [{ fee: undefined }, {}, /did not say the postage/], [{ real: 140 }, {}, /over £134.50/], [{ cancel: 'CANCELED' }, {}, /cancellation/], [{}, { sku_id: '' }, /choose the exact option/]]) { W = await fresh(over); P = await plan(W, Object.assign({}, ALONE, x)); ok(!P.ready && why.test(P.stops.join(' | ')) && !/car/.test(P.stops.join(' | ')), 'alone stops ' + why + ': ' + P.stops.join(' | ')); }
  W = await fresh(); ok(/not both/.test(await err(plan(W, { alone: true }))) && W.sent.length === 0, 'a car and alone together: refused');
  W = await fresh(); ok(!(await plan(W, { car: undefined, car_tag: undefined, alone: 'yes' })).ready, 'only a plain true means alone');
  /* the row is looked for on the order's UK day; the cancellation round, which shares the look-up, keeps its own list */
  const look = async (at, uk) => { const asked = [], F = new Function('X', 'const { returnsBridge, csOrderBookFor } = X;\n' + cut('const ORDER_BOOK_MONTHS', '/* how the CS kinds read') + fn('ttUkParts') + '\n' + fn('csAutoOrderRow') + '\nreturn csAutoOrderRow;')({ csOrderBookFor: async () => 'book', returnsBridge: async (c, p) => { asked.push(p.tab); return p.tab === '29 December' ? { headers: ['EBAY ORDER NUMBER', 'COST', 'ALIEXPRESS ORDER NUMBER'], rows: [{ _row: 54, cells: [EB, '', ''] }] } : { headers: [], rows: [] }; } });
    const r = await F({ DB: { prepare: q => ({ bind: () => ({ first: async () => /order_book_rows/.test(q) ? null : { created_at: at } }) }) } }, {}, EB, 'Test', uk); return { r, asked }; };
  let K = await look('2026-12-29T20:32:29.000Z', true); ok(K.r.found && K.r.row === 54 && K.r.tab === '29 December' && K.r.aCol === 3 && K.r.cCol === 2 && K.asked.length === 1, 'an evening sale stands on its UK day: ' + JSON.stringify(K.asked));
  K = await look('2026-07-10T22:30:00.000Z', true); const early = K.asked[0]; K = await look('2026-07-10T23:30:00.000Z', true); ok(early === '10 July' && K.asked[0] === '11 July' && new Set(K.asked).size === K.asked.length, 'summer time turns the day at 23:00 UTC, and no tab is read twice: ' + early + ' ' + JSON.stringify(K.asked));
  K = await look('2026-12-29T20:32:29.000Z'); ok(!K.r.found && K.asked.join() === '30 December,29-30 December,30-31 December', 'without the word its list is as before: ' + JSON.stringify(K.asked));
  W = await fresh(); await plan(W); ok(W.uk === true, 'the order path asks for the UK day');
  const T = W.T, st = (o, ph) => ({ fullName: 'A B', primaryPhone: { phoneNumber: ph === undefined ? '07700900123' : ph }, contactAddress: Object.assign({ addressLine1: '1 Road ebayq1w2e3r', city: 'X', stateOrProvince: 'Kent', postalCode: 'ct1 1aa', countryCode: 'GB' }, o) });
  ok(T.aeOrdAddress(st()).to.address === '1 Road' && T.aeOrdAddress(st()).miss.length === 0, 'code at the end of a line'); ok(T.aeOrdAddress(st({}, '')).miss.length === 1, 'no phone'); ok(T.aeOrdAddress(st({ stateOrProvince: '' })).miss.length === 1 && T.aeOrdAddress(st({ stateOrProvince: '' }), 'Kent').miss.length === 0, 'county by hand'); ok(T.aeOrdAddress(st({ countryCode: 'JE' })).miss.length === 1, 'UK only');
  /* the order door (29 Dec 2026): a key of its own, of which the Engine keeps only the SHA-256; it opens the order actions and nothing else */
  W = await fresh(); const KEY = 'k'.repeat(48), H = await T.aeDoorHash(KEY);
  ok(/^[0-9a-f]{64}$/.test(H) && H !== await T.aeDoorHash(KEY + 'x'), 'door: the hash');
  ok(!await W.T.aeDoorKeyOk(W.env, KEY), 'door: no key set, shut');
  ok(/SHA-256/.test(await err(W.T.aeDoorKeySet(W.env, { hash: KEY }, 'me'))) && !W.kv.ae_door_key, 'door: the key itself is never taken');
  await W.T.aeDoorKeySet(W.env, { hash: H.toUpperCase() }, 'me');
  ok(W.kv.ae_door_key === H && !JSON.stringify(W.kv).includes(KEY), 'door: only the hash is kept');
  ok(await W.T.aeDoorKeyOk(W.env, KEY) && !await W.T.aeDoorKeyOk(W.env, KEY + 'x') && !await W.T.aeDoorKeyOk(W.env, '') && !await W.T.aeDoorKeyOk(W.env, H) && !await W.T.aeDoorKeyOk(W.env, 'short'), 'door: the right key opens, nothing else does');
  let D = await W.T.aeDoor(W.env, Object.assign({ do: 'plan' }, ASK)); ok(D.ready && W.sent.length === 0, 'door: plan');
  D = await W.T.aeDoor(W.env, { do: 'place', order_id: EB, plan_id: D.plan_id }); ok(D.placed && W.sent.length === 1, 'door: place, once');
  D = await W.T.aeDoor(W.env, { do: 'check', order_id: EB }); ok(D.ok === true && D.real === '3079160000000001', 'door: check');
  ok(/order-door/.test(JSON.stringify(W.audit)), 'door: it signs its own name');
  D = await W.T.aeDoor(W.env, { do: 'read', product: REAL, picture: 'x', order: '1' }); ok(D.product.id === REAL && D.delivery[0].fee === 1.99 && !('raw' in D) && D.picture === undefined && D.order === undefined, 'door: read gives a product and its delivery only');
  ok(/plan, place, check, settle or read/.test(await err(W.T.aeDoor(W.env, { do: 'aeForget' }))) && /plan, place/.test(await err(W.T.aeDoor(W.env, {}))), 'door: nothing else');
  await W.T.aeDoorKeySet(W.env, { off: true }, 'me'); ok(!await W.T.aeDoorKeyOk(W.env, KEY) && !W.kv.ae_door_key, 'door: off shuts it');
  ok(/aeDoor: \{ auth: 'aekey', fn/.test(src) && /route\.auth === 'aekey'\) \{[^}]*aeDoorKeyOk\(env, body\.key\)/.test(src) && /aeDoorKeySet: \{ auth: 'any', fn: async \(p, ctx\) => \{ if \(!aeCan\(ctx\.user\)\)/.test(src), 'door: the routes');
  /* the filler pool and the batch (29 Dec 2026, owner: "one call that fills in a good many orders and places them") */
  ok(T.aeOrdPickSku('[Colour:Blue,Phone Model:For iPhone 15 Pro]', [{ sku_id: 'a', name: 'Blue / iPhone 15 Pro' }, { sku_id: 'b', name: 'Blue / iPhone 15 Pro Max' }]) === 'a', 'pick: colour and model');
  ok(T.aeOrdPickSku('[Color:59PCS Pink]', [{ sku_id: 'a', name: 'Pink-59PCS' }, { sku_id: 'b', name: 'Green-59PCS' }]) === 'a', 'pick: the words in another order');
  ok(T.aeOrdPickSku('[Colour:Purple,Phone Model:For iPhone 12 Pro]', [{ sku_id: 'a', name: 'Plum / iPhone 12 Pro' }, { sku_id: 'b', name: 'Dark Purple / iPhone 12 Pro' }]) === '' && T.aeOrdPickSku('', [{ sku_id: 'a', name: 'x' }, { sku_id: 'b', name: 'y' }]) === '' && T.aeOrdPickSku('[C:Red]', [{ sku_id: 'a', name: 'Red' }, { sku_id: 'b', name: 'red' }]) === '', 'pick: no guess, and never one of two');
  const fl = o => Object.assign({ exists: true, sku: { price: 96.19, stock: 5, cur: 'GBP', sku_id: '1' }, way: { fee: 1.99, over: null, choice: true } }, o);
  ok(T.aeFillWhy(fl()) === '' && /tied/.test(T.aeFillWhy(fl({ way: { fee: 1.99, over: 8 } }))) && /1\.99/.test(T.aeFillWhy(fl({ way: { fee: 0, over: null } }))) && /under/.test(T.aeFillWhy(fl({ sku: { price: 51, stock: 5, cur: 'GBP' } }))) && /over/.test(T.aeFillWhy(fl({ sku: { price: 130, stock: 5, cur: 'GBP' } }))) && /stock/.test(T.aeFillWhy(fl({ sku: { price: 96, stock: 0, cur: 'GBP' } }))) && T.aeFillWhy(fl({ way: null })) !== '' && T.aeFillWhy(null) !== '', 'filler: only the kind that charges 1.99 whatever the basket holds');
  const stc = c => ({ contactAddress: c }); ok(T.aeOrdAddress(stc({ stateOrProvince: 'Co. Antrim', postalCode: 'BT36 1AA' })).to.city === 'County Antrim' && T.aeOrdAddress(stc({ stateOrProvince: 'Cornwall' })).to.city === 'Cornwall' && T.aeOrdAddress(stc({ stateOrProvince: 'Conwy' })).to.city === 'Conwy', 'address: Co. is written out, as AliExpress asks');
  W = await fresh(); W.carOver = 8; P = await plan(W); ok(!P.ready && /ties it/.test(P.stops.join()) && W.sent.length === 0, 'a car that ships free from an amount is refused: ' + JSON.stringify(P.stops)); P = await plan(W, { free_car_test: true }); ok(P.ready, 'the marked test may still take one');
  W = await fresh(); const C2 = '1005000000000003', C3 = '1005000000000004', EB2 = '12-34567-89013', door = x => W.T.aeDoor(W.env, x);
  let A = await door({ do: 'fill_add', products: [CAR, 'https://www.aliexpress.com/item/' + C2 + '.html', REAL] });
  ok(A.added.length === 2 && A.refused.length === 1 && A.refused[0].pid === REAL && A.pool === 2, 'pool: two cars in, the small product refused: ' + JSON.stringify(A));
  W.carOver = 8; A = await door({ do: 'fill_add', products: [C3] }); W.carOver = null; ok(A.added.length === 0 && /tied/.test(A.refused[0].why) && A.pool === 2, 'pool: the tied kind stays out');
  A = await door({ do: 'fill_list' }); ok(A.n === 2 && A.fit === 2 && A.items.every(i => i.price === 120 && i.sku === '21' && !i.bad), 'pool: list');
  ok(/at most/.test(await err(door({ do: 'batch', orders: Array.from({ length: 7 }, () => ({ order_id: EB })) }))) && /orders/.test(await err(door({ do: 'batch' }))), 'batch: a few at a time');
  let B = await door({ do: 'batch', orders: [{ order_id: EB, sku_id: '11' }, { order_id: EB2, sku_id: '11' }] });
  ok(B.orders.length === 2 && B.orders.every(r => r.state === 'planned' && r.plan.sums.expect === 4.28) && B.orders[0].plan.filler !== B.orders[1].plan.filler && W.sent.length === 0, 'batch: plans only unless told to place: ' + JSON.stringify(B));
  B = await door({ do: 'batch', place: true, orders: [{ order_id: EB, sku_id: '11' }, { order_id: EB2, sku_id: '11' }] });
  ok(B.orders.every(r => r.state === 'placed' && r.ali.length === 2) && W.sent.length === 2 && B.placed === 2, 'batch: places each once, unpaid: ' + JSON.stringify(B)); ok(W.sent.every(q => /"try_to_pay":"false"|try_to_pay/.test(JSON.stringify(q)) && !/"try_to_pay":"true"/.test(JSON.stringify(q))), 'batch: never pays');
  A = await door({ do: 'fill_list' }); ok(A.items.every(i => i.n === 1 && i.last), 'pool: a used filler is marked');
  B = await door({ do: 'batch', place: true, orders: [{ order_id: EB, sku_id: '11' }] }); ok(/already placed/.test(B.orders[0].err || '') && W.sent.length === 2 && B.placed === 0, 'batch: never twice: ' + JSON.stringify(B));
  B = await door({ do: 'checks', orders: [EB] }); ok(B.orders[0].order_id === EB && B.orders[0].ok === true && B.orders[0].real === '3079160000000001', 'checks: ' + JSON.stringify(B));
  W = await fresh(); await door({ do: 'fill_add', products: [CAR, C2] }); W.carOver = 8; B = await door({ do: 'batch', place: true, orders: [{ order_id: EB, sku_id: '11' }] }); W.carOver = null;
  A = await door({ do: 'fill_list' }); ok(B.orders[0].state !== 'placed' && W.sent.length === 0 && A.fit === 0 && A.items.every(i => /ties it/.test(i.bad)), 'batch: a filler that changed is set aside and nothing is ordered: ' + JSON.stringify(B));
  A = await door({ do: 'fill_add', products: [CAR] }); ok(A.added.length === 1 && (await door({ do: 'fill_list' })).fit === 1, 'pool: read again, it is back'); A = await door({ do: 'fill_drop', pid: C2 }); ok(A.pool === 1, 'pool: drop');
  W.vari = '[X:14 11]'; B = await door({ do: 'batch', orders: [{ order_id: EB }] }); ok(B.orders[0].state === 'planned' && B.orders[0].plan.opt === '14:11' && B.orders[0].plan.picked === true, 'batch: the option is taken from the buyer\'s own words: ' + JSON.stringify(B));
  W.vari = '[X:nothing like it]'; B = await door({ do: 'batch', orders: [{ order_id: EB2 }] }); ok(B.orders[0].state !== 'planned' && /choose the exact option/.test(B.orders[0].stops.join()) && B.orders[0].options.length === 2, 'batch: no match, a person chooses'); W.vari = '[X:14 11]'; P = await W.T.aeOrdPlan(W.env, { order_id: EB2, car: CAR, car_tag: true }, 'me'); ok(!P.ready && /choose the exact option/.test(P.stops.join()), 'a plan by hand never picks by itself');
  W.found = [{ pid: C2, price: 80, cur: 'GBP', title: 'c' }, { pid: C3, price: 20, cur: 'GBP', title: 'd' }, { pid: CAR, price: 90, cur: 'GBP', title: 'e' }, { pid: C2, price: 80, cur: 'GBP', title: 'c' }];
  A = await door({ do: 'find', picture: 'https://ae01.alicdn.com/kf/x.jpg' }); ok(A.found.length === 1 && A.found[0].pid === C2, 'find: in the price band, once, and not in the pool already: ' + JSON.stringify(A));
  /* the block itself: one sender, never paying; aeCall still reads only */
  const all = src.replace(/\/\*[\s\S]*?\*\//g, ''); ok((all.match(/aeOrdSend\(/g) || []).length === 2 && (all.match(/AE_ORDER_METHOD/g) || []).length === 2 && (all.match(/ds\.order\.create/g) || []).length === 1, 'one way out'); ok(!/afterpay|try_to_pay: 'true'/.test(all), 'no payment'); ok(!/order\.create/.test(cut('const AE_READS', '];')), 'aeCall reads only');
  const sh = fs.readFileSync(path.join(__dirname, '..', 'src', 'shell.html'), 'utf8'); for (const a of ['aeOrdPlan', 'aeOrdPlace', 'aeOrdCheck', 'aeOrdSettle']) { ok(new RegExp("ENGINE_WRITE_ACTIONS = \\[[^\\n]*'" + a + "'").test(sh), 'never re-sent: ' + a); ok(new RegExp(a + ": \\{ auth: 'any', fn: async \\(p, ctx\\) => \\{ if \\(!aeCan\\(ctx.user\\)\\) throw").test(src), 'Management only: ' + a); }
  console.log((fails.length ? 'FAIL\n  ' + fails.join('\n  ') + '\n' : 'PASS ') + (n - fails.length) + '/' + n); process.exit(fails.length ? 1 : 0);
})();

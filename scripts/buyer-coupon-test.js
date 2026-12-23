/* buyer-coupon-test.js — the coupon rules, pure: `node scripts/buyer-coupon-test.js [repo-root]`.
   Slices the BUYER-COUPON-PURE block out of engine/worker.js and asserts the owner's two hard rules (23 Dec 2026):
   nothing over £15, nothing in a sale event — plus PRIVATE, the bands, the code shape, and buyer-only audiences. */
const fs = require('fs'), vm = require('vm');
const root = (process.argv[2] || '.').replace(/\/$/, '');
const src = fs.readFileSync(root + '/engine/worker.js', 'utf8');
const i = src.indexOf('/* BUYER-COUPON-PURE-BEGIN */'), j = src.indexOf('/* BUYER-COUPON-PURE-END */');
if (i < 0 || j < 0) { console.log('FAIL: block markers not found'); process.exit(1); }
const ctx = {}; vm.createContext(ctx); vm.runInContext(src.slice(i, j), ctx);
let n = 0, bad = 0;
const t = (name, cond) => { n++; if (!cond) { bad++; console.log('  FAIL ' + name); } };
const throws = (fn, re) => { try { fn(); return false; } catch (e) { return re ? re.test(String(e.message)) : true; } };

const items = [
  { item_id: '100000000001', price: 7.5, status: 'ACTIVE', qty: 10, sold_30d: 50, title: 'A', image: 'https://i.ebayimg.com/images/g/aaa/s-l140.jpg' },
  { item_id: '100000000002', price: 15, status: 'ACTIVE', qty: 3, sold_30d: 5, title: 'B' },       /* exactly £15 stays in */
  { item_id: '100000000003', price: 15.01, status: 'ACTIVE', qty: 3, sold_30d: 500, title: 'C' },  /* a penny over: out, however well it sells */
  { item_id: '100000000004', price: 9, status: 'ACTIVE', qty: 3, sold_30d: 9, title: 'D' },        /* in the markdown sale: out */
  { item_id: '100000000005', price: 9, status: 'ENDED', qty: 0, sold_30d: 90, title: 'E' },        /* ended: out */
  { item_id: '100000000006', price: 9, status: 'ACTIVE', qty: 0, sold_30d: 1, title: 'F' },        /* in stock 0: kept, counted */
  { item_id: '100000000007', price: 9, status: 'ACTIVE', qty: 5, sold_30d: 20, title: 'G' },       /* in a multi-buy ladder: kept unless asked */
  { item_id: '100000000008', price: 9, status: 'ACTIVE', qty: 5, sold_30d: 2, title: 'H' },        /* in a SCHEDULED sale seen only at eBay: out */
  { item_id: '100000000009', price: 0, status: 'ACTIVE', qty: 5, sold_30d: 2, title: 'I' },        /* no price: out */
];
const promos = [
  { type: 'MARKDOWN_SALE', status: 'RUNNING', criterion_type: 'INVENTORY_BY_VALUE', listing_ids: '100000000004,100000000003', source: 'mirror' },
  { type: 'VOLUME_DISCOUNT', status: 'RUNNING', criterion_type: 'INVENTORY_BY_VALUE', listing_ids: '', member_ids: ['100000000007'], source: 'mirror' },
  { type: 'MARKDOWN_SALE', status: 'SCHEDULED', criterion_type: 'INVENTORY_BY_VALUE', listing_ids: '100000000008', source: 'ebay' },
  { type: 'MARKDOWN_SALE', status: 'ENDED', criterion_type: 'INVENTORY_BY_VALUE', listing_ids: '100000000001', source: 'mirror' },  /* an ended sale frees the item */
  { type: 'CODED_COUPON', status: 'RUNNING', criterion_type: 'INVENTORY_BY_VALUE', listing_ids: '100000000002', source: 'ebay' },  /* another coupon is no bar */
];
const el = ctx.buyerCouponEligible(items, promos, {});
t('eligible set', el.ids.join(',') === '100000000001,100000000007,100000000002,100000000006');
t('sorted by 30-day sales', el.ids[0] === '100000000001');
t('£15 exactly stays', el.ids.indexOf('100000000002') >= 0);
t('£15.01 is out', el.ids.indexOf('100000000003') < 0 && el.excluded.over_price === 1);
t('sale member out', el.ids.indexOf('100000000004') < 0 && el.excluded.in_sale === 2);
t('scheduled sale from eBay out', el.ids.indexOf('100000000008') < 0);
t('ended out', el.excluded.not_active === 1);
t('no price out', el.excluded.no_price === 1);
t('multi-buy kept and counted', el.kept_in_multibuy === 1 && el.rows.find((r) => r.item_id === '100000000007').multibuy === true);
t('no-stock kept and counted', el.kept_no_stock === 1);
t('no whole-shop sale', el.whole_shop_sale === null);
const el2 = ctx.buyerCouponEligible(items, promos, { exclude_multibuy: true });
t('exclude_multibuy drops the ladder item', el2.ids.indexOf('100000000007') < 0 && el2.excluded.in_multibuy === 1);
const el3 = ctx.buyerCouponEligible(items, promos.concat([{ type: 'MARKDOWN_SALE', status: 'RUNNING', criterion_type: 'INVENTORY_ANY', listing_ids: '', name: 'Whole shop', end_at: '2026-12-31' }]), {});
t('whole-shop sale: nothing eligible', el3.ids.length === 0 && el3.whole_shop_sale && el3.whole_shop_sale.name === 'Whole shop');
const el4 = ctx.buyerCouponEligible(items, promos, { max_price: 10 });
t('max_price honoured', el4.ids.indexOf('100000000002') < 0 && el4.ids.indexOf('100000000001') >= 0);

/* codes */
const c = ctx.buyerCouponCode('AZHAR ABRT', 10, 'seed');
t('code shape', /^DEC10-AZHA[A-Z2-9]{5}$/.test(c) && c.length <= 15 && ctx.buyerCouponCodeOk(c));
t('code for Sir Hasib', /^DEC10-SIRH/.test(ctx.buyerCouponCode('Sir Hasib', 10, 'x')));
t('code refuses 3 dashes', !ctx.buyerCouponCodeOk('A-B-C-DEFGH'));
t('code refuses short', !ctx.buyerCouponCodeOk('ABC1234'));
t('code refuses lowercase/space', !ctx.buyerCouponCodeOk('abc defghij'));
t('code accepts 15', ctx.buyerCouponCodeOk('DEC10-ABRT7KQ2M'));

/* the coupon body */
const base = { pct: 10, code: 'DEC10-ABRT7KQ2M', listing_ids: ['100000000001', '100000000002'], start_at: '2026-12-23T20:00:00Z', end_at: '2027-01-06T20:00:00Z', image_url: 'https://i.ebayimg.com/images/g/k-8AAeSwfhRrI89Y/s-l1600.jpg' };
const b = ctx.buyerCouponBody(base);
t('PRIVATE always', b.couponConfiguration.couponType === 'PRIVATE_SINGLE_SELLER_COUPON');
t('CODED_COUPON, SCHEDULED, GB', b.promotionType === 'CODED_COUPON' && b.promotionStatus === 'SCHEDULED' && b.marketplaceId === 'EBAY_GB');
t('10% as a string on the order', b.discountRules[0].discountBenefit.percentageOffOrder === '10' && b.discountRules[0].discountSpecification.minQuantity === 1 && b.discountRules[0].ruleOrder === 1);
t('cap £5 per order default, inside the rule, whole pounds', b.discountRules[0].maxDiscountAmount.value === '5' && b.discountRules[0].maxDiscountAmount.currency === 'GBP');
t('budget £100 default', b.budget.value === '100' && b.budget.currency === 'GBP');
t('one use per buyer default', b.couponConfiguration.maxCouponRedemptionPerUser === 1);
t('listing ids by value', b.inventoryCriterion.inventoryCriterionType === 'INVENTORY_BY_VALUE' && b.inventoryCriterion.listingIds.length === 2);
t('description ≤ 50', b.description.length <= 50 && b.name.length <= 90);
t('image carried', b.promotionImageUrl === base.image_url);
t('pct 12 refused', throws(() => ctx.buyerCouponBody(Object.assign({}, base, { pct: 12 })), /5, 10 or 15/));
t('pct 20 refused', throws(() => ctx.buyerCouponBody(Object.assign({}, base, { pct: 20 }))));
t('pct 5 and 15 allowed', ctx.buyerCouponBody(Object.assign({}, base, { pct: 5 })).discountRules[0].discountBenefit.percentageOffOrder === '5' && ctx.buyerCouponBody(Object.assign({}, base, { pct: 15 })).discountRules[0].discountBenefit.percentageOffOrder === '15');
t('budget under £100 refused', throws(() => ctx.buyerCouponBody(Object.assign({}, base, { budget: 50 })), /100/));
t('bad code refused', throws(() => ctx.buyerCouponBody(Object.assign({}, base, { code: 'x' }))));
t('no listings refused', throws(() => ctx.buyerCouponBody(Object.assign({}, base, { listing_ids: [] }))));
t('501 listings refused', throws(() => ctx.buyerCouponBody(Object.assign({}, base, { listing_ids: Array.from({ length: 501 }, (x, k) => String(100000000000 + k)) })), /500/));
t('end before start refused', throws(() => ctx.buyerCouponBody(Object.assign({}, base, { end_at: '2026-12-23T19:00:00Z' }))));
t('thumbnail image refused', throws(() => ctx.buyerCouponBody(Object.assign({}, base, { image_url: 'https://i.ebayimg.com/images/g/k-8AAeSwfhRrI89Y/s-l140.jpg' }))));
t('foreign image refused', throws(() => ctx.buyerCouponBody(Object.assign({}, base, { image_url: 'https://example.com/x.jpg' }))));
t('per_user 11 refused', throws(() => ctx.buyerCouponBody(Object.assign({}, base, { per_user: 11 }))));
t('cap 7.4 rounds to whole pounds', ctx.buyerCouponBody(Object.assign({}, base, { max_discount: 7.4 })).discountRules[0].maxDiscountAmount.value === '7');
t('cap over budget refused', throws(() => ctx.buyerCouponBody(Object.assign({}, base, { max_discount: 200 }))));

/* audiences */
const auds = [
  { name: 'All subscribers', code: 'ALL_SUBSCRIBERS', audienceType: 'ALL_SUBSCRIBERS' },
  { name: 'First time buyers', code: 'FIRST_TIME_BUYERS', audienceType: 'FIRST_TIME_BUYERS' },
  { name: 'Recent buyers', code: 'RECENT_BUYERS', audienceType: 'RECENT_BUYERS' },
  { name: 'Most recent buyers', code: 'MOST_RECENT_BUYERS', audienceType: 'MOST_RECENT_BUYERS' },
  { name: 'Interested buyers', code: 'INTERESTED_BUYERS', audienceType: 'INTERESTED_BUYERS' },
  { name: 'Followers', code: 'FOLLOWERS', audienceType: 'FOLLOWERS' },
];
const a1 = ctx.buyerCouponAudiences(auds, 'Buyers till December', {});
t('no group: the three buyer audiences', a1.group_found === false && a1.codes.slice().sort().join(',') === 'FIRST_TIME_BUYERS,MOST_RECENT_BUYERS,RECENT_BUYERS');
t('never subscribers or followers', a1.allowed.every((a) => a.type !== 'ALL_SUBSCRIBERS' && a.type !== 'FOLLOWERS'));
t('interested not by default', a1.codes.indexOf('INTERESTED_BUYERS') < 0 && a1.allowed.every((a) => a.type !== 'INTERESTED_BUYERS'));
const a2 = ctx.buyerCouponAudiences(auds.concat([{ name: 'Buyers Till December ', code: '15575482369', audienceType: 'BUYER_GROUP' }]), 'buyers till december', {});
t('the owner\'s group wins by name', a2.group_found && a2.codes.join(',') === '15575482369' && a2.groups.length === 1);
const a3 = ctx.buyerCouponAudiences(auds, '', { include_interested: true });
t('interested only when asked', a3.codes.indexOf('INTERESTED_BUYERS') >= 0 && a3.codes.length === 4);

/* the email */
const e = ctx.buyerCouponEmail({ promotion_id: '123@EBAY_GB', audience_codes: ['FIRST_TIME_BUYERS'], item_ids: ['100000000001'], pct: '10', code: 'DEC10-ABRT7KQ2M', end_at: '2027-01-06T20:00:00Z' });
t('COUPON campaign, manual promotion, manual items', e.emailCampaignType === 'COUPON' && e.promotionSelectModeEnum === 'MANUAL' && e.itemSelectMode === 'MANUAL' && e.promotionId === '123@EBAY_GB');
t('subject ≤ 70, message ≤ 1000, code in message', e.subject.length <= 70 && e.personalizedMessage.length <= 1000 && e.personalizedMessage.indexOf('DEC10-ABRT7KQ2M') >= 0 && /6 January/.test(e.personalizedMessage));
t('no scheduleDate unless asked', !('scheduleDate' in e));
t('5 items refused', throws(() => ctx.buyerCouponEmail({ promotion_id: '123@EBAY_GB', audience_codes: ['X'], item_ids: ['100000000001', '100000000002', '100000000003', '100000000004', '100000000005'] }), /1 to 4/));
t('no audience refused', throws(() => ctx.buyerCouponEmail({ promotion_id: '123@EBAY_GB', audience_codes: [], item_ids: ['100000000001'] })));
t('bad promotion id refused', throws(() => ctx.buyerCouponEmail({ promotion_id: '123', audience_codes: ['X'], item_ids: ['100000000001'] })));
t('long subject trimmed', ctx.buyerCouponEmail({ promotion_id: '123@EBAY_GB', audience_codes: ['X'], item_ids: ['100000000001'], subject: 'x'.repeat(200) }).subject.length === 70);

console.log((bad ? 'FAIL ' : 'PASS ') + (n - bad) + '/' + n);
process.exit(bad ? 1 : 0);

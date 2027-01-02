/* view-zz-adsOne.js — Advertising overview 1 (owner, 2 Jan 2027: "keep the old Advertising overview as it is; develop Option 1, show it under it as
 * Advertising overview 1, and put the hour graph, the last part, at the very top; everything else in order beneath it").
 * The order of the page is his (second word, the same day): Today by account exactly as on the first overview, the day graph with its bars of spend,
 * ad sales and difference, ad cost by the hour, what £1 brought back and why, where the money went, the ads to decide, accounts.
 * The thirteen period boxes (owner, 2 Jan 2027, second word of the day) move every part: nothing on the page stands on other days than the box pressed.
 * Figures: adsOne. part days = every account-day of 92 days, added up here; part items = the listings exactly as Profit after ads holds them; part
 * range = every listing over the chosen days and as many days before (today: against yesterday at the same time); part hours = the period's hours.
 * The night's ad money reaches the portal in one sum at about 08:05 and is drawn over the hours before it as an estimate, as on the first overview.
 *  Choices: adsOneDecide, which changes nothing on eBay.
 * Money is the ads' own sales against their cost before VAT. No red: gold = below the line it needs. It wears the Sales analysis page's classes
 * (.sb, view-zz-salesBoard.js) and adds only its own parts under .ao. */
(function () {
  'use strict';
  VIEW_CSS.push(
    '.ao-gg{position:relative;height:74px;margin:22px 8px 4px}.ao-gg i{position:absolute;left:0;top:34px;height:10px;border-radius:5px}.ao-gg .mk{top:26px;width:2px;height:26px;border-radius:0;background:var(--t)}.ao-gg .mk.d{background:none;border-left:2px dashed var(--t2)}.ao-gg span{position:absolute;font-size:13px;color:var(--t2);white-space:nowrap;transform:translateX(-50%)}.ao-gg b{color:var(--t)}' +
    '.ao-dr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 16px;border-top:1px solid var(--ln);padding:13px 0}.ao-dr:first-child{border:0}.ao-dr b{font-size:17px}.ao-dr p{color:var(--t2);font-size:14px;grid-column:1}.ao-dr .v{grid-column:2;grid-row:1/3;text-align:right;font-weight:700;font-size:20px;align-self:center}.ao-dr .v small{display:block;font-weight:400;font-size:13px;color:var(--t3)}' +
    '.ao .sb-stk.bg{height:46px}.ao .sb-stk.bg i{line-height:46px;font-size:14px}.ao-wh .sb-stk{height:26px}.ao-wh .sb-stk i{line-height:26px}.ao .sb-stk i[data-c]{cursor:pointer}.ao .sb-stk i[data-c]:hover{filter:brightness(1.12)}' +
    '.ao-wh{display:grid;grid-template-columns:120px minmax(0,1fr) 96px;gap:9px 14px;align-items:center;font-size:14px;color:var(--t2)}.ao-wh b{color:var(--t);text-align:right;font-size:15px}.ao-wh b.h{font-weight:400;font-size:13px;color:var(--t3)}' +
    '.ao-cl{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:14px 0 20px}.ao-cl button{font:14px/1.35 inherit;font-family:inherit;text-align:left;color:var(--t2);background:var(--in);border:1px solid transparent;border-top:3px solid;border-radius:8px;padding:11px 13px;cursor:pointer}.ao-cl button:hover,.ao-cl button[aria-pressed=true]{border-right-color:var(--g2);border-left-color:var(--g2);border-bottom-color:var(--g2)}.ao-cl b{display:block;font-size:23px;line-height:1.2;color:var(--t)}' +
    '.ao-rg{position:relative;height:30px;min-width:200px}.ao-rg:before{content:"";position:absolute;left:0;right:0;top:14px;height:2px;background:var(--gr)}.ao-rg i{position:absolute;top:8px;width:14px;height:14px;border-radius:7px;margin-left:-7px}.ao-rg .o{background:none;border:2px solid var(--t3)}.ao-rg .b{height:4px;top:13px;border-radius:2px;margin:0;width:auto;opacity:.45}.ao-rg .n{width:2px;height:24px;top:3px;margin-left:-1px;border-radius:0;background:var(--t)}' +
    '.ao-4{display:flex;flex-wrap:wrap;gap:10px 40px;margin:14px 0 16px}.ao-4 span{font-size:14px;color:var(--t2)}.ao-4 i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:7px}.ao-4 b{display:block;font-size:23px;line-height:1.3;color:var(--t)}.ao-4 b.sb-dn{color:var(--gd)}#ao_tba .ov-panel{margin:0 0 18px}' +
    '.ao-sc{overflow-x:auto;scrollbar-width:thin}.sb.ao svg.ao-sm text{font-size:11.5px}.sb-lg i.ao-es{background:none;border:1px dashed var(--t2)}.ao .sb-it small b{color:var(--t2);font-weight:600}.ao .sb-ln b.sb-up{color:var(--up)}.ao .sb-ln b.sb-dn{color:var(--gd)}.ao .sb-c details{margin:10px 0 0}' +
    '.sb.ao th:nth-child(n),.sb.ao td:nth-child(n){width:auto;text-align:right}.sb.ao th:nth-child(-n+2),.sb.ao td:nth-child(-n+2){text-align:left}.sb.ao td:nth-child(2){width:34%}' +
    '@container (max-width:900px){.ao-cl{grid-template-columns:1fr 1fr}}' +
    '@container (max-width:620px){.ao .sb-big{font-size:54px}.ao-wh{grid-template-columns:84px minmax(0,1fr) 58px;gap:9px}.ao-wh b{font-size:14px}.ao .sb-stk.bg i{font-size:12px}.sb.ao tr{display:grid;grid-template-columns:1fr 1fr;gap:2px 12px}.sb.ao td:nth-child(n){text-align:left;width:auto;grid-column:auto;order:0;padding:0;border:0}.sb.ao td:nth-child(2){grid-column:1/-1;order:9;padding:6px 0}.sb.ao td:nth-child(n)::before{content:attr(data-h) " ";color:var(--t3);font-weight:400}.sb.ao td:nth-child(n)::after{content:none}}'
  );

  const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], TARGET = 5;
  const el = i => document.getElementById('ao_' + i), put = (i, h) => { const e = el(i); if (e) { e.innerHTML = h; } }, dt = s => +s.slice(8) + ' ' + M[+s.slice(5, 7) - 1], cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
  const gb = (v, d = 0) => (+(+v).toFixed(d) < 0 ? '\u2212' : '') + '\u00a3' + Math.abs(v).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d }), nf = v => Math.round(v).toLocaleString('en-GB'), pn = v => (v * 100).toFixed(v < .1 ? 1 : 0) + 'p', hh = i => (i < 10 ? '0' : '') + i;
  const add = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }, mon = s => add(s, -((new Date(s + 'T12:00:00Z').getUTCDay() + 6) % 7));
  const an = a => String(a || '').replace(/\b[A-Z]{2,}\b/g, w => w === 'ABRT' ? w : w[0] + w.slice(1).toLowerCase());
  const ORDER = ['Azhar Bhai', 'Sir Hasib', 'Saif Bhai', 'Amna Baji', 'HAFIZA BHAJI', 'AZHAR ABRT', 'Yaseen Bhai', 'Rabia Masood'];
  const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const PS = ['today', 'd1', 'd3', 'd4', 'd5', 'd6', 'd7', 'd14', 'd21', 'd28', 'd30', 'd31', 'lm'], WK = { d14: '2', d21: '3', d28: '4' };
  const LB = k => k === 'today' ? 'Today' : k === 'd1' ? 'Yesterday' : k === 'lm' ? 'Last month' : WK[k] ? WK[k] + ' weeks' : k.slice(1) + ' days';
  const S = { p: 'd7', a: '', f: 'bad', id: '', q: '', n: 20, g: 'p', D: null, I: null, R: {}, V: null, H: {}, E: {}, T: '', A: [], err: '', herr: '', eerr: '', busy: '', msg: '' };
  const btn = (at, l, on) => '<button type="button" class="sb-b" ' + at + (on === undefined ? '' : ' aria-pressed="' + !!on + '"') + '>' + l + '</button>';
  const arr = (d, t) => '<span class="' + (d < 0 ? 'sb-dn' : 'sb-up') + '">' + (d < 0 ? '\u25bc' : '\u25b2') + ' ' + t + '</span>', pct = (a, b) => Math.abs((a / b - 1) * 100).toFixed(0) + '%';

  /* ---- the sums: a day is [account, day, spend, ad sales, clicks, items from ads, orders, items] ---- */
  const end = () => S.D.to;   /* the last day with ad figures */
  function win(k, before) {
    if (k === 'today') { const d = before ? add(S.D.today, -1) : S.D.today; return { f: d, t: d }; }
    if (k === 'lm') { let t = add(S.D.today.slice(0, 8) + '01', -1); if (before) { t = add(t.slice(0, 8) + '01', -1); } return { f: t.slice(0, 8) + '01', t }; }
    const n = +k.slice(1), t = before ? add(end(), -n) : end(); return { f: add(t, 1 - n), t };
  }
  /* the words of a period: [the days, the days before, their number, "in ..."] */
  function L(k) {
    if (k === 'today') { return ['today so far', 'yesterday by this time', 1, 'today']; }
    if (k === 'd1') { const late = S.D && end() !== add(S.D.today, -1) ? dt(end()) : ''; return [late || 'yesterday', 'the day before', 1, late ? 'on ' + late : 'yesterday']; }
    if (k === 'lm') { const a = win(k).t, b = win(k, 1).t, m = d => MN[+d.slice(5, 7) - 1]; return [m(a), m(b), +a.slice(8), 'in ' + m(a)]; }
    const n = +k.slice(1), w = WK[k] ? WK[k] + ' weeks' : n + ' days'; return ['the last ' + w, 'the ' + w + ' before', n, 'in the last ' + w];
  }
  const rkey = () => { const w = win(S.p); return S.p === 'today' ? 'today' : w.f + w.t; }, cr = () => S.R[rkey()], rdy = () => !!(S.I && cr() && cr().m);
  /* the sum of a period, or of the days before it. Today comes from its own reading, against yesterday at the same time. */
  function sum(k, before, a) {
    const o = { s: 0, r: 0, c: 0, u: 0, o: 0, all: 0 }, w = win(k, before), put2 = (d, i) => { o.s += d[i]; o.r += d[i + 1]; o.c += d[i + 2]; o.u += d[i + 3]; o.o += d[i + 4]; o.all += d[i + 5]; };
    if (k === 'today') { const c = S.R.today; if (c && c.acc) { for (const d of c.acc[before ? 'was' : 'now']) { if (!a || d[0] === a) { put2(d, 1); } } } return o; }
    for (const d of S.D.days) { if (d[1] >= w.f && d[1] <= w.t && (!a || d[0] === a)) { put2(d, 2); } } return o;
  }
  const ro = x => x.s > 0 ? x.r / x.s : 0;

  /* ---- the listings: every one has its own break-even, the figure of Profit after ads ---- */
  const X = q => ({ id: q[0], a: q[1], t: q[2], img: q[3], be: q[4], tg: q[5], s30: q[6], r30: q[7], s7: q[8], r7: q[9], cs: q[10], cc: q[11], co: q[12], o: q[13], ad: q[14], bad: q[15] });
  /* P = the chosen period [spend, sales], B = the days before it */
  const cur = (r, p) => r.P ? r.P : p === 'd7' ? [r.s7, r.r7] : [r.s30, r.r30], rat = (r, p) => { const c = cur(r, p); return c[0] > 0 ? c[1] / c[0] : 0; };
  /* t = reached its profit target, k = paid its way, b = sold but cost too much, n = sold nothing, u = no cost on record */
  function cls(r, p) { const c = cur(r, p), x = rat(r, p); return !(c[0] > 0) ? '' : !(c[1] > 0) ? 'n' : r.bad ? 'b' : !r.be ? 'u' : r.tg && x >= r.tg ? 't' : x >= r.be ? 'k' : 'b'; }
  function split(rows, p) {
    const o = { t: [0, 0], k: [0, 0], b: [0, 0], n: [0, 0], u: [0, 0], over: 0, be: 0 }; let need = 0, ks = 0;
    for (const r of rows) { const g = cls(r, p); if (!g) { continue; } const c = cur(r, p); o[g][0]++; o[g][1] += c[0]; if (r.be && c[1] > 0) { need += c[1] / r.be; ks += c[1]; } if (g === 'b' || g === 'n') { o.over += Math.max(0, c[0] - (r.be ? c[1] / r.be : 0)); } }
    o.be = need ? ks / need : 0; return o;
  }
  const ACT = { pause: 'Pause its click ad', low: 'Lower the bid', up: 'Raise the bid', keep: 'Leave it running' }, SG = { pause: 'pause', low: 'lower the bid', up: 'raise the bid', keep: 'leave it' };
  /* the suggestion for one ad. R = 30 days, x = the chosen period; pay = what a click costs, can = what a click earns enough to carry */
  function advise(r, p) {
    const R = r.s30 > 0 ? r.r30 / r.s30 : 0, c = cur(r, p), x = rat(r, p), cl = r.cc >= 40 && r.cs / r.s30 > .5 && r.be > 0, pay = cl ? r.cs / r.cc : 0, can = cl ? r.r30 * (r.cs / r.s30) / r.cc / r.be : 0, z = { pay, can }, W = L(p), per = W[3], n = W[2], A = (k, h, t) => Object.assign(z, { k, h, t });
    if (!r.ad && (r.bad || !(c[1] > 0) || (r.be && x < r.be))) { return A('keep', 'No click ad to stop', 'Its ad money is pay per sale, charged only when it sells.'); }
    if (r.bad) { return c[0] < 1 ? A('keep', 'Almost no ad money here', 'It spent ' + gb(c[0], 2) + ' ' + per + '. The product loses money on every order before any ad.') : A('pause', 'No ad can pay for this product', 'It loses money on every order before any ad. Pause its click ad until its price or its supplier changes.'); }
    if (!r.be) { return A('keep', 'No cost on record yet', 'Without its product cost, the page cannot say if this ad pays.'); }
    if (x < r.be) {
      if (R >= r.be) { return A('keep', n === 1 ? 'One weak day, not a bad ad' : n < 7 ? 'A few weak days, not a bad ad' : n === 7 ? 'A weak week, not a bad ad' : 'It pays over the last 30 days', 'Over 30 days \u00a31 brought back ' + gb(R, 2) + ', above the ' + gb(r.be, 2) + ' it needs. Look again in a week.'); }
      if (n >= 14 && r.s7 >= 5 && r.r7 / r.s7 >= r.be) { return A('keep', 'It pays again now', 'In the last 7 days \u00a31 brought back ' + gb(r.r7 / r.s7, 2) + '. It needs ' + gb(r.be, 2) + '.'); }
      if (n >= 14 && r.s7 < 1) { return A('keep', 'Already stopped', 'It spent ' + gb(r.s7, 2) + ' in the last 7 days, so there is nothing left to stop.'); }
      if (cl && can >= .1 && can < pay) { return A('low', 'Lower the bid to about ' + pn(can), 'It pays ' + pn(pay) + ' a click, but a click only earns enough to carry ' + pn(can) + '.'); }
      return A('pause', 'Pause its click ad', c[1] > 0 ? '\u00a31 brought back ' + gb(x, 2) + ' ' + per + '. It needs ' + gb(r.be, 2) + '.' : 'It spent ' + gb(c[0], 2) + ' ' + per + ' and sold nothing through ads.');
    }
    if (r.tg && x >= r.tg && R >= r.be) { return cl && can > pay * 1.15 ? A('up', 'Room for more', 'It pays ' + pn(pay) + ' a click and a click can carry ' + pn(can) + '. A higher bid or budget can bring more sales and still pay.') : A('up', 'Room for more', '\u00a31 brought back ' + gb(x, 2) + '. It reaches its profit target at ' + gb(r.tg, 2) + '.'); }
    return A('keep', 'This ad pays its way', '\u00a31 brought back ' + gb(x, 2) + '. It needs ' + gb(r.be, 2) + '.');
  }
  /* why £1 brought back more or less: buyers in every click, the worth of a sale and the price of a click. The three add up to the change. */
  function reasons(n, q) {
    const f = z => [z.u / z.c, z.r / z.u, z.s / z.c], a = f(n), b = f(q), R = ro(n), Q = ro(q), lg = Math.log(R / Q), k = Math.abs(lg) > 1e-6 ? (R - Q) / lg : R;
    return [Math.log(a[0] / b[0]) * k, Math.log(a[1] / b[1]) * k, -Math.log(a[2] / b[2]) * k];
  }
  /* the night's money reaches the portal in one lump with the first reading of the day: dealt back over the hours before it, half evenly, half by orders */
  function spread(ar, od) { const e = Array(24).fill(0); for (const q of ar || []) { const H = Math.min(23, Math.round(q[0])), A = q[1]; if (!(A > 0) || H < 1) { continue; } let s = 0; for (let h = 0; h < H; h++) { s += od[h]; } for (let h = 0; h < H; h++) { e[h] += A * ((s > 0 ? .5 * od[h] / s : 0) + (s > 0 ? .5 : 1) / H); } } return e; }

  /* ---- the hour graph ---- */
  const hkey = () => { const w = win(S.p); return S.p + w.f + w.t + S.a; };
  const m0 = v => v >= 1000 ? gb(v / 1000, 1) + 'k' : gb(v, v < 10 ? 2 : 0);
  function hours() {
    const box = el('hc'), W = box ? box.clientWidth : 0, w = S.H[hkey()], lg = el('hl'); if (!W) { return; }
    if (!w) { lg.hidden = true; put('hs', ''); put('ht', S.herr ? 'The hours did not load' : 'Ad money and orders, hour by hour'); put('hc', S.herr ? '<p class="sb-sub">' + esc(S.herr) + '</p>' + btn('data-again="h"', 'Try again') : '<p class="sb-wait">Reading the hours\u2026</p>'); put('hn', ''); return; }
    const s = Array(24).fill(0), o = Array(24).fill(0); for (const h of w.h) { s[h[0]] = h[1]; o[h[0]] = h[2]; }
    const td = S.p === 'today', up = td ? w.upto : 23, e = spread(w.arr, o), t = s.map((v, i) => v + e[i]), T = t.reduce((a, q) => a + q, 0), N = o.reduce((a, q) => a + q, 0), night = e.reduce((a, q) => a + q, 0), noads = !(T > 0);
    if (!w.h.length && noads) { lg.hidden = true; put('hs', ''); put('ht', td ? 'No orders and no ad figures yet today' : 'No hours recorded for this account'); put('hc', ''); put('hn', td ? 'eBay sends the first ad figures of a day at about 08:05.' : ''); return; }
    const c = t.map((v, i) => o[i] && v > 0 ? v / o[i] : null), mk = e.map((v, i) => v > .05 && v >= .02 * t[i]), ix = o.map((v, i) => i).filter(i => i > 7 && i <= up && c[i] !== null && o[i] >= Math.max(5, N * .015)), av = N ? T / N : 0;
    const wd = Math.max(980, W), l = 4, bw = (wd - l) / 24, tiny = bw < 46, A = [36, 168], B = [226, 326], O = [384, 452], H = 490, big = ix.length ? ix : c.map((v, i) => i).filter(i => c[i] !== null);
    const mc = Math.max.apply(null, big.map(i => c[i]).concat(.01)), ms = Math.max.apply(null, t.concat(.01)), mo = Math.max.apply(null, o.concat(1)), ht = (v, m, q) => Math.max(v > 0 ? 2 : 0, Math.min(1, v / m) * (q[1] - q[0]));
    const hi = ix.length > 3 ? ix.reduce((a, i) => c[i] > c[a] ? i : a, ix[0]) : -1, lo = hi < 0 ? -1 : ix.reduce((a, i) => c[i] < c[a] ? i : a, ix[0]);
    put('ht', hi >= 0 ? 'Ads cost most per order at ' + hh(hi) + ':00, least at ' + hh(lo) + ':00' : td && noads ? nf(N) + ' order' + (N === 1 ? '' : 's') + ' so far, no ad figures yet' : 'Ad money and orders, hour by hour');
    put('hs', noads ? '' : '<b>' + gb(T, T < 100 ? 2 : 0) + '</b> of ads' + (night > .5 ? ', of it about <b>' + gb(night, night < 100 ? 2 : 0) + '</b> from the night, spread over its hours' : '') + '. <b>' + nf(N) + '</b> order' + (N === 1 ? '' : 's') + (N ? ', <b>' + gb(av, 2) + '</b> of ads on each' : '') + '.');
    const cap3 = (y, q) => '<text class="k" x="' + l + '" y="' + y + '">' + q + '</text>', base = q => '<line x1="' + l + '" x2="' + wd + '" y1="' + q[1] + '" y2="' + q[1] + '" stroke="var(--t3)"/>';
    put('hc', '<svg class="' + (tiny ? 'ao-sm' : '') + '" style="width:' + wd + 'px" height="' + H + '" role="img" aria-label="Ad cost of an order, ad money and orders, by hour"><rect x="' + l + '" y="0" width="' + bw * 7 + '" height="' + (O[1] + 2) + '" rx="8" fill="var(--in)"/>' + cap3(16, 'Ad cost of one order') + cap3(206, 'Ad money spent') + cap3(364, 'Orders') + o.map((n, i) => {
      const x = l + i * bw, X0 = x + bw * .15, w2 = bw * .7, mid = x + bw / 2, fut = i > up, v = c[i], hot = ix.indexOf(i) >= 0 && v > av * 1.15, hc = v === null ? 0 : ht(v, mc, A), hr = ht(s[i], ms, B), he = mk[i] ? ht(e[i], ms, B) : 0, est = 'stroke-width="1" stroke-dasharray="3 2"', q = mk[i] ? '\u2248' : '';
      const tx = (y, z) => '<text class="k" x="' + mid + '" y="' + y + '" text-anchor="middle">' + z + '</text>', top = Math.min(B[1] - 2, B[1] - hr - he);
      return '<g data-sbt="' + (fut ? hh(i) + ':00<br>This hour has not come yet' : '<b>' + hh(i) + ':00</b><br>Ad cost of an order ' + q + '<b>' + (v === null ? n ? 'no ad money' : 'no orders' : gb(v, 2)) + '</b><br>' + (mk[i] ? 'About ' + gb(t[i], 2) + ' spent: ' + gb(s[i], 2) + ' read in the hour, about ' + gb(e[i], 2) + ' estimated' : gb(t[i], 2) + ' spent') + '<br>' + nf(n) + ' order' + (n === 1 ? '' : 's') + (w.days > 1 ? '<br>A day on average: ' + gb(t[i] / w.days, 2) + ', ' + (n / w.days).toFixed(1) + ' orders' : '')) + '"><rect x="' + x + '" y="0" width="' + bw + '" height="' + H + '" fill="transparent"/>' +
        (fut ? '' : (v === null ? '' : '<rect x="' + X0 + '" y="' + (A[1] - hc) + '" width="' + w2 + '" height="' + hc + '" rx="4" fill="' + (hot ? 'var(--g2)' : 'var(--s)') + '"' + (mk[i] ? ' fill-opacity=".3" stroke="var(--s)" ' + est : '') + '/>' + tx(A[1] - hc - 6, q + gb(v, v < 100 ? 2 : 0))) +
          (noads ? '' : (hr ? '<rect x="' + X0 + '" y="' + (B[1] - hr) + '" width="' + w2 + '" height="' + hr + '" rx="3" fill="var(--f)"/>' : '') + (he ? '<rect x="' + X0 + '" y="' + (B[1] - hr - he) + '" width="' + w2 + '" height="' + he + '" rx="3" fill="var(--f)" fill-opacity=".3" stroke="var(--f)" ' + est + '/>' : '') + tx(top - 6, t[i] > 0 ? q + m0(t[i]) : '\u00a30')) +
          '<rect x="' + X0 + '" y="' + (O[1] - ht(n, mo, O)) + '" width="' + w2 + '" height="' + ht(n, mo, O) + '" rx="3" fill="var(--k)"/>' + tx(O[1] - ht(n, mo, O) - 6, nf(n))) +
        '<text x="' + mid + '" y="' + (H - 14) + '" text-anchor="middle">' + hh(i) + '</text></g>';
    }).join('') + (av > 0 && av < mc ? '<line x1="' + l + '" x2="' + wd + '" y1="' + (A[1] - av / mc * (A[1] - A[0])) + '" y2="' + (A[1] - av / mc * (A[1] - A[0])) + '" stroke="var(--t2)" stroke-dasharray="6 5" opacity=".6"/>' : '') + base(A) + base(B) + base(O) + '</svg>');
    lg.hidden = false; const gap = (w.pub || 0) - T;
    put('hn', (td && noads ? 'eBay sends the first ad figures of a day at about 08:05. They appear here by themselves. ' : '') + (td && !noads && !night ? 'The night\u2019s money has not arrived yet. ' : '') + (gap > Math.max(5, .02 * T) ? gb(gap) + ' more is on eBay\u2019s own day totals and has no hour. ' : '') + (hi >= 0 ? 'The dashed line is the average. Gold is 15% dearer than that or more.' : ''));
  }

  /* ---- 2. what £1 brought back, and why ---- */
  function boxes() {
    put('pe', PS.map(k => btn('data-p="' + k + '"', LB(k), S.p === k)).join(''));
    put('ac', S.D ? [''].concat(S.A).map(a => btn('data-a="' + esc(a) + '"', a ? esc(an(a)) : 'All accounts', S.a === a)).join('') : '');
  }
  /* every listing with its figures of the chosen period and of the days before it, built once for a reading */
  function rows(a) {
    if (!rdy()) { return []; } const c = cr();
    if (!S.V || S.V.c !== c || S.V.i !== S.I) { const z = [0, 0, 0, 0, 0, 0, 0]; S.V = { c, i: S.I, x: S.I.X.concat(c.X.filter(r => !S.I.X.some(q => q.id === r.id))).map(r => { const q = c.m[r.id] || z; return Object.assign({}, r, { P: [q[0], q[1]], B: [q[5], q[6]], n: [q[2], q[3], q[4]] }); }) }; }
    return a ? S.V.x.filter(r => r.a === a) : S.V.x;
  }
  function top() {
    const Y = L(S.p), td = S.p === 'today', w = win(S.p), b = win(S.p, 1), n = sum(S.p, 0, S.a), q = sum(S.p, 1, S.a), g = rdy() ? split(rows(S.a), S.p) : null, R = ro(n), Q = ro(q), who = S.a ? an(S.a) + ', ' : '', had = q.s > 0, D1 = x => x.f === x.t ? dt(x.f) : dt(x.f) + ' to ' + dt(x.t);
    put('st', td ? 'Today, ' + dt(w.f) + (cr() && cr().at ? ', ads read at ' + cr().at.slice(11) : '') + ', against yesterday at the same time. It reads itself again every 5 minutes. <a href="#adtoolVideos">Videos</a>' : D1(w) + ', against ' + D1(b) + '. Ad figures are in up to ' + dt(end()) + '. <a href="#adtoolVideos">Videos</a>');
    const T = S.D.now.filter(d => !S.a || d[0] === S.a).reduce((o, d) => [o[0] + d[1], o[1] + d[2], o[2] + (d[3] || 0), o[3] + d[4], o[4] || d[3] !== null], [0, 0, 0, 0, false]);
    put('tod', td ? '<b>' + nf(n.o) + ' order' + (n.o === 1 ? '' : 's') + ' so far, yesterday ' + nf(q.o) + ' by this time.</b> eBay can still add sales to today\u2019s ads, so \u00a31 often ends the day higher.' : '<b>Today: ' + nf(T[0]) + ' order' + (T[0] === 1 ? '' : 's') + ' so far, ' + nf(T[1]) + ' item' + (T[1] === 1 ? '' : 's') + '.</b> ' + (T[4] && T[2] > 0 ? 'Ads have cost ' + gb(T[2], 2) + ' and \u00a31 has brought back ' + gb(T[3] / T[2], 2) + ' up to now.' : 'eBay sends the first ad figures of a day at about 08:05.'));
    const none = (h, t) => { put('h1t', h); ['big', 'chg', 'gg', 'kp', 'why'].forEach(i => put(i, '')); put('wt', t); };
    if (td && !(cr() && cr().acc)) { none('Today so far', S.err ? 'Today did not load' : 'Reading today\u2026'); put('tod', ''); return; }
    if (!(n.s > 0)) { none(esc(cap(who + (td ? 'no ad figures yet today' : 'no ads ' + Y[3]))), td ? 'eBay sends the first ad figures at about 08:05' : 'No ad money was spent'); return; }
    put('h1t', esc(cap(who + '\u00a31 of ads brought back, ' + Y[0]))); put('big', gb(R, 2));
    put('chg', had ? arr(R - Q, gb(Math.abs(R - Q), 2) + (R < Q ? ' less' : ' more')) + ' than ' + Y[1] + ' (' + gb(Q, 2) + ')' : td ? 'Yesterday had no ad figures by this time.' : 'No ads ran in the days before.');
    const mx = Math.max(6, R * 1.1, g ? g.be * 1.1 : 0), x = v => v / mx * 100, be = g && g.be;
    put('gg', '<i style="width:100%;background:var(--mute)"></i><i style="width:' + x(R) + '%;background:' + (be && R < be ? 'var(--g2)' : 'var(--k)') + '"></i>' + (be ? '<i class="mk" style="left:' + x(be) + '%"></i><span style="left:' + x(be) + '%;top:2px">Pays for itself <b>' + gb(be, 2) + '</b></span>' : '') + '<i class="mk d" style="left:' + x(TARGET) + '%"></i><span style="left:' + x(TARGET) + '%;top:56px">Your target <b>' + gb(TARGET) + '</b></span>');
    const one = z => z.u ? z.s / z.u : 0, ch = (i, j, good) => j ? '<small class="' + (good ? (i < j ? 'sb-dn' : 'sb-up') : '') + '">' + (i < j ? '\u25bc' : '\u25b2') + ' ' + pct(i, j) + '</small>' : '<small>none before</small>';
    put('kp', '<div><span>Ad spend</span><b>' + gb(n.s) + '</b>' + ch(n.s, q.s) + '</div><div><span>Sales from ads</span><b>' + gb(n.r) + '</b>' + ch(n.r, q.r, 1) + '</div><div><span>Ad cost of one item sold</span><b>' + (n.u ? gb(one(n), 2) : 'none sold') + '</b>' + (q.u && n.u ? '<small class="' + (one(n) > one(q) ? 'sb-dn' : 'sb-up') + '">was ' + gb(one(q), 2) + '</small>' : '') + '</div><div><span>Items sold by ads</span><b>' + nf(n.u) + '</b>' + ch(n.u, q.u, 1) + '</div>');
    const full = had && q.u > 0 && n.u > 0 && q.c > 0 && n.c > 0 && Q > 0 && R > 0, c = full ? reasons(n, q) : [0, 0, 0], up = R >= Q, i = c.indexOf(up ? Math.max.apply(null, c) : Math.min.apply(null, c));
    put('wt', !full ? 'What one click costs and brings' : Math.abs(R - Q) < .1 ? 'Little changed' : [up ? 'More clicks turned into buyers' : 'Fewer clicks turned into buyers', up ? 'Each sale was worth more' : 'Each sale was worth less', up ? 'Clicks got cheaper' : 'Clicks got dearer'][i]);
    const V = z => [z.c ? (z.u / z.c * 100).toFixed(1) : '0', z.u ? gb(z.r / z.u, 2) : 'none', z.c ? (z.s / z.c * 100).toFixed(1) + 'p' : 'none'], a1 = V(n), b1 = V(q);
    put('why', ['Buyers from every 100 clicks', 'Value of each item sold', 'Price of one click'].map((t, k) => '<div class="ao-dr"><b>' + t + ': ' + a1[k] + '</b><p>' + (full ? 'It was ' + b1[k] + '.' : 'No days before to compare.') + '</p>' + (full ? '<span class="v ' + (Math.abs(c[k]) < .005 ? '' : c[k] < 0 ? 'sb-dn' : 'sb-up') + '">' + (c[k] >= .005 ? '+' : '') + gb(c[k], 2) + '<small>on every \u00a31</small></span>' : '') + '</div>').join('') + (full ? '<div id="ao_wf" style="margin-top:12px"></div>' : ''));
    if (full) { fall(Q, c, R); }
  }
  function fall(Q, c, R) {
    const box = el('wf'), W = box ? box.clientWidth : 0; if (!W) { return; } const H = 210, b = 34, bw = W / 5, st = [['Before', 0, Q, 'var(--mute)', gb(Q, 2)]]; let t = Q;
    ['Buyers', 'Sale value', 'Click price'].forEach((l, i) => { st.push([l, t, t + c[i], c[i] < 0 ? 'var(--g2)' : 'var(--k)', (c[i] >= 0 ? '+' : '') + gb(c[i], 2)]); t += c[i]; }); st.push(['Now', 0, R, 'var(--s)', gb(R, 2)]);
    const mx = Math.max.apply(null, st.map(s => Math.max(s[1], s[2]))) * 1.12, mi = Math.min.apply(null, st.map(s => Math.min(s[1], s[2])).concat(0)), y = v => 18 + (mx - v) / (mx - mi) * (H - 18 - b);
    put('wf', '<svg height="' + H + '" role="img" aria-label="From the days before to now">' + st.map((s, i) => { const a = y(Math.max(s[1], s[2])), z = y(Math.min(s[1], s[2])), x = i * bw + bw * .16, w = bw * .68; return (i < 4 ? '<line x1="' + x + '" x2="' + (x + bw + w) + '" y1="' + y(s[2]) + '" y2="' + y(s[2]) + '" stroke="var(--t3)" stroke-dasharray="3 3"/>' : '') + '<rect x="' + x + '" y="' + a + '" width="' + w + '" height="' + Math.max(2, z - a) + '" rx="3" fill="' + s[3] + '"/><text class="k" x="' + (x + w / 2) + '" y="' + (a - 6) + '" text-anchor="middle">' + s[4] + '</text><text x="' + (x + w / 2) + '" y="' + (H - 12) + '" text-anchor="middle">' + s[0] + '</text>'; }).join('') + '<line x1="0" x2="' + W + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="var(--t3)"/></svg>');
  }

  /* ---- 3. where the ad money went ---- */
  const CL = [['t', 'Earned well', 'var(--k)'], ['k', 'Paid its way', 'var(--s)'], ['b', 'Cost too much', 'var(--a)'], ['n', 'Sold nothing', 'var(--f)']];
  function bar(g, big, px) { const T = CL.reduce((s, c) => s + g[c[0]][1], 0); return T ? '<div class="sb-stk' + (big ? ' bg' : '') + '">' + CL.filter(c => g[c[0]][1] / T > .002).map(c => { const x = g[c[0]][1] / T * 100, w = x / 100 * px; return '<i data-c="' + c[0] + '" style="width:' + x + '%;background:' + c[2] + '" data-sbt="' + c[1] + ': <b>' + gb(g[c[0]][1]) + '</b><br>' + x.toFixed(0) + '% of the ad money">' + (big && w > c[1].length * 7.4 + 12 ? c[1] : w > 36 ? x.toFixed(0) + '%' : '') + '</i>'; }).join('') + '</div>' : '<span></span>'; }
  const wait = id => { put(id, S.err ? '<p class="sb-sub">' + esc(S.err) + '</p>' + btn('data-again="i"', 'Try again') : '<p class="sb-wait">Reading every listing and what its ads need to earn\u2026</p>'); };
  function where() {
    if (!rdy()) { put('wht', 'Where the ad money went'); put('whs', ''); wait('whb'); put('whc', ''); put('wha', ''); put('whn', ''); return; }
    const g = split(rows(S.a), S.p), n = sum(S.p, 0, S.a), W = (el('whb').clientWidth || 800), nar = el('root').clientWidth <= 620, lost = n.s - CL.reduce((s, c) => s + g[c[0]][1], 0);
    put('wht', !(n.s > 0) ? 'No ad money ' + (S.p === 'today' ? 'read yet today' : L(S.p)[3]) : gb(g.over) + ' of ' + gb(n.s) + ' was more than the ads could earn back'); put('whs', esc(cap((S.a ? an(S.a) + ', ' : '') + L(S.p)[0])) + '. Press a colour or a box to open those listings below.');
    put('whb', bar(g, 1, W)); put('whc', CL.map(c => '<button type="button" data-c="' + c[0] + '" aria-pressed="' + (S.f === c[0] && !S.q) + '" style="border-top-color:' + c[2] + '"><b>' + gb(g[c[0]][1]) + '</b>' + c[1] + '<br>' + nf(g[c[0]][0]) + ' listing' + (g[c[0]][0] === 1 ? '' : 's') + '</button>').join(''));
    put('wha', S.a ? '' : S.A.filter(a => sum(S.p, 0, a).s > (L(S.p)[2] === 1 ? .5 : 5)).map(a => { const q = split(rows(a), S.p); return '<span>' + esc(an(a)) + '</span>' + bar(q, 0, W - (nar ? 160 : 244)) + '<b data-sbt="Spent above what it could earn back">' + gb(q.over) + '</b>'; }).join('') + '<span></span><span></span><b class="h">too much</b>');
    put('whn', lost > 1 ? gb(lost) + ' of this period\u2019s ad money is not placed: those listings have ended, or have no cost recorded.' : '');
  }

  /* ---- 4. the ads to decide ---- */
  const least = () => { const n = L(S.p)[2]; return n <= 7 ? Math.max(2, n) : Math.round(7 + (n - 7) * 19 / 23); };   /* \u00a31 a day up to a week, \u00a326 for 30 days */
  const pb = r => r.B[0] > .004 ? r.B[1] / r.B[0] : null, low = (r, x) => r.bad || (r.be && x < r.be), act = r => /pause|low/.test(advise(r, S.p).k) ? 1 : 0, tooM = r => { const c = cur(r, S.p); return c[0] - (r.be ? c[1] / r.be : 0); };
  const moved = r => r.be && r.P[0] >= least() && r.B[0] >= least(), all = (a, b) => cur(b, S.p)[0] - cur(a, S.p)[0];
  const FL = {
    bad: ['Costs too much', r => cur(r, S.p)[0] >= least() && low(r, rat(r, S.p)), (a, b) => act(b) - act(a) || tooM(b) - tooM(a)],
    fell: ['Stopped paying', r => moved(r) && pb(r) >= r.be && rat(r, S.p) < r.be, all],
    back: ['Paying again', r => moved(r) && pb(r) < r.be && rat(r, S.p) >= r.be, (a, b) => b.P[1] - a.P[1]],
    more: ['Room for more', r => r.tg && cur(r, S.p)[0] >= least() && rat(r, S.p) >= r.tg && r.r30 / r.s30 >= r.be, (a, b) => rat(b, S.p) / b.tg - rat(a, S.p) / a.tg],
    all: ['All', r => cur(r, S.p)[0] > 0, all],
    dec: ['My decisions', r => S.I.dec[r.id], (a, b) => S.I.dec[a.id].at < S.I.dec[b.id].at ? 1 : -1]
  };
  const pic = u => { const s = u ? safeUrl(u) : ''; return s ? '<img class="sb-ph" alt="" loading="lazy" src="' + esc(s) + '">' : '<span class="sb-ph no"></span>'; };
  function cols(c, cap2) { const mx = Math.max.apply(null, c.map(x => Math.min(x[1] || 0, cap2)).concat(1)); return '<div class="sb-cols">' + c.map(x => '<div><em style="height:104px;justify-content:flex-end"><b class="' + (x[2] === 'g' ? 'sb-dn' : '') + '">' + (x[1] === null ? 'no ads' : gb(x[1], 2)) + '</b><i style="height:' + Math.min(x[1] || 0, mx) / mx * 74 + 'px;background:' + (x[2] === 'm' ? 'var(--mute)' : x[2] === 'g' ? 'var(--g2)' : 'var(--k)') + '"></i></em><span>' + x[0] + '</span></div>').join('') + '</div>'; }
  /* did the choice work: no verdict before seven whole days */
  function proof(d, r) {
    const b = d.before, a = d.after, x = z => z && z[0] > .004 ? z[1] / z[0] : null, B = x(b), A = x(a), ok = a && d.days >= 7;
    return '<div style="margin-top:20px"><h3>Did it work?</h3><p class="sb-sub" style="margin-top:0!important">' + (!ok ? 'Too early to say. ' + d.days + ' of 7 days have passed.' : A === null ? '<b class="sb-up">Stopped.</b> Its ads cost ' + gb(b[0], 2) + ' in the 7 days before, and nothing in the 7 days since.' : B === null ? 'It had no ad money in the 7 days before.' : Math.abs(A - B) < .1 ? 'No real change: \u00a31 brings back ' + gb(A, 2) + ', as before. Spend went from ' + gb(b[0], 2) + ' to ' + gb(a[0], 2) + '.' : (A > B ? '<b class="sb-up">Better.</b>' : '<b class="sb-dn">Worse.</b>') + ' \u00a31 brings back ' + gb(A, 2) + ', against ' + gb(B, 2) + ' before. Spend went from ' + gb(b[0], 2) + ' to ' + gb(a[0], 2) + '.') + '</p>' +
      (ok ? cols([['7 days before', B, r.be && B !== null && B < r.be ? 'g' : ''], ['7 days since', A, r.be && A !== null && A < r.be ? 'g' : '']].concat(r.be ? [['Needs', r.be, 'm']] : []), r.be * 3 || 9) : '') + '</div>';
  }
  function work() {
    const f = el('find'); if (!f) { return; } f.hidden = !rdy(); if (!rdy()) { put('wot', 'Ads that need a decision'); put('wos', ''); put('fl', ''); put('li', ''); put('de', ''); return; }
    const A = rows(S.a), bad = A.filter(FL.bad[1]), Y0 = L(S.p);
    put('wot', bad.length ? bad.filter(act).length + ' of ' + bad.length + ' ads that cost too much need a change' : 'No ad cost too much ' + Y0[3]);
    put('wos', 'Ads that spent ' + gb(least()) + ' or more ' + Y0[3] + '.' + (bad.length ? ' Together these ' + bad.length + ' spent ' + gb(bad.reduce((s, r) => s + cur(r, S.p)[0], 0)) + '.' + (bad.some(r => !act(r)) ? (Y0[2] < 14 ? ' The others were weak in these days but paid over 30 days, or have no click ad.' : ' The others pay again now, have stopped spending, or have no click ad.') : '') : ''));
    put('fl', Object.keys(FL).map(k => btn('data-f="' + k + '"', FL[k][0] + ' (' + A.filter(FL[k][1]).length + ')', S.f === k && !S.q)).join(''));
    const q = S.q.toLowerCase().trim(), cf = CL.filter(c => c[0] === S.f)[0], Y = (q ? A.filter(r => (r.t + ' ' + r.id).toLowerCase().indexOf(q) >= 0) : cf ? A.filter(r => cls(r, S.p) === S.f) : A.filter(FL[S.f][1])).sort(q || cf ? all : FL[S.f][2]);
    if (!Y.some(r => r.id === S.id)) { S.id = Y[0] ? Y[0].id : ''; }
    put('li', (cf && !q ? '<p class="sb-sub" style="margin:0 0 4px!important">' + cf[1] + ', ' + Y.length + ' listing' + (Y.length === 1 ? '' : 's') + '</p>' : '') + (Y.slice(0, S.n).map(r => { const d = S.I.dec[r.id]; return '<button type="button" class="sb-it" data-id="' + r.id + '" aria-pressed="' + (r.id === S.id) + '">' + pic(r.img) + '<span><span class="sb-n">' + esc(r.t || r.id) + '</span><small>' + esc(an(r.a)) + ', spent ' + gb(cur(r, S.p)[0], 2) + '<br>' + (d ? 'You chose: <b>' + SG[d.choice] : 'Suggestion: <b>' + SG[advise(r, S.p).k]) + '</b></small></span><span class="sb-v"><span class="' + (low(r, rat(r, S.p)) ? 'sb-dn' : '') + '">' + gb(rat(r, S.p), 2) + '</span><small>' + (r.be ? 'needs ' + gb(r.be, 2) : r.bad ? 'cannot pay' : 'no cost') + '</small></span></button>'; }).join('') || '<p class="sb-sub">' + (S.f === 'dec' && !q ? 'Nothing decided yet. Press a choice on an ad and it is kept here.' : 'Nothing here for this choice.') + '</p>') + (Y.length > S.n ? btn('data-more="1"', 'Show more (' + (Y.length - S.n) + ')') : ''));
    const r = Y.filter(z => z.id === S.id)[0]; if (!r) { put('de', ''); return; }
    const a = advise(r, S.p), d = S.I.dec[r.id], ch = d && d.choice, bz = S.busy === r.id, e = pb(r), w7 = r.P[0] > .004 ? r.P[1] / r.P[0] : null, mth = S.p !== 'd30', g = v => r.bad || (r.be && v !== null && v < r.be) ? 'g' : '';
    put('de', '<div class="sb-hd">' + pic(r.img) + '<div><h3>' + esc(r.t || r.id) + '</h3><p class="sb-sub" style="margin:0!important">' + esc(an(r.a)) + '. <a href="https://www.ebay.co.uk/itm/' + r.id + '" target="_blank" rel="noopener noreferrer">Open on eBay</a> \u00b7 <a href="#adtoolProduct/' + r.id + '">Product history</a></p></div></div>' +
      '<div class="sb-box"><b>' + a.h + '</b><p>' + a.t + '</p><div class="sb-act">' + Object.keys(ACT).map(k => btn('data-k="' + k + '" data-rec="' + (a.k === k ? 1 : 0) + '"' + (bz ? ' disabled' : ''), ACT[k], ch === k)).join('') + '</div><p class="sb-note">' + (bz ? 'Saving\u2026' : S.msg ? esc(S.msg) : ch ? 'Chosen on ' + dt(d.at) + (d.by ? ' by ' + esc(d.by) : '') + '. Press it again to take it off. Nothing on eBay was changed by this.' : 'The gold outline is the suggestion. Pressing a choice saves it and measures it for 7 days; it changes nothing on eBay.') + '</p></div>' + (d ? proof(d, r) : '') +
      '<div class="sb-duo"><div><h3>What \u00a31 of its ads brought back</h3>' + cols([[esc(cap(Y0[1].replace(/^the /, ''))), e, g(e)], [esc(cap(Y0[0].replace(/^the /, ''))), w7, g(w7)]].concat(r.be ? [['Needs', r.be, 'm']] : []), r.be * 3 || 9) + '</div><div><h3>The figures</h3><div class="sb-ln"><span>Spent ' + Y0[3] + '</span><b>' + gb(r.P[0], 2) + '</b><span>Sales from ads</span><b>' + gb(r.P[1], 2) + '</b><span>Clicks</span><b>' + nf(r.n[0]) + '</b><span>All orders</span><b>' + nf(r.n[2]) + '</b><span>Spent, ' + esc(Y0[1].replace(/^the /, '')) + '</span><b>' + gb(r.B[0], 2) + '</b><span>Sales from ads then</span><b>' + gb(r.B[1], 2) + '</b>' + (mth ? '<span class="e">\u00a31 brought back, 30 days</span><b class="e">' + (r.s30 > .004 ? gb(r.r30 / r.s30, 2) : 'no ads') + '</b>' : '') + '' + (a.pay ? '<span class="e">One click costs, 30 days</span><b class="e">' + pn(a.pay) + '</b><span>One click can carry</span><b class="' + (a.can < a.pay ? 'sb-dn' : 'sb-up') + '">' + pn(a.can) + '</b>' : '') + '</div></div></div>');
  }

  /* ---- the day graph, second from the top (owner, 2 Jan 2027: what the ads sold and what is left after them belong in it, as in the first overview's
     chart). The line is ad sales against spend before VAT; the bars are adsEarnSeries' own: spend with VAT, those sales after eBay fees, the difference. ---- */
  function trend() {
    const box = el('tr'), W = box ? box.clientWidth : 0; if (!W) { return; } const E = S.E[S.a], wk = S.g === 'w', w9 = win(S.p), td = S.p === 'today', n9 = L(S.p)[2], now = S.D.today;
    if (!E) { put('tt', S.eerr ? 'This graph did not load' : 'What the ads sold, day by day'); put('ts', ''); put('tl', ''); put('tr', S.eerr ? '<p class="sb-sub">' + esc(S.eerr) + '</p>' + btn('data-again="e"', 'Try again') : '<p class="sb-wait">Reading what the ads sold and what was left\u2026</p>'); return; }
    const by = {}, f0 = n9 >= 14 ? w9.f : add(w9.t, -13), z9 = S.p === 'lm' ? w9.t : now, inP = k => wk || (k >= w9.f && k <= w9.t);
    for (const d of E.rows) { if (wk ? d[0] < now : d[0] >= f0 && d[0] <= z9) { const k = wk ? mon(d[0]) : d[0], o = by[k] = by[k] || [0, 0, 0, 0, 0, 0]; for (let i = 1; i < 6; i++) { o[i - 1] += d[i]; } o[5]++; } }   /* with VAT, before VAT, sales, earned, left, days */
    const ks = Object.keys(by).sort().filter(k => !wk || by[k][5] >= 5).slice(wk ? -13 : 0), be = rdy() ? split(rows(S.a), S.p).be : 0, v = ks.map(k => by[k][1] > .5 ? by[k][2] / by[k][1] : null), z0 = ks.map((k, i) => [k, v[i]]).filter(q => q[1] !== null), z = z0.filter(q => inP(q[0]));
    if (!z.length) { put('tt', td ? 'No ad figures yet today' : 'No ads in this time'); put('ts', td ? 'eBay sends the first ad figures of a day at about 08:05.' : ''); put('tr', ''); put('tl', ''); return; }
    const l = 46, r = 8, wd = Math.max(W, l + r + ks.length * 35), bw = (wd - l - r) / ks.length, flat = bw >= 64, H1 = 180, gap = 20, hd = flat ? 22 : 42, H2 = 190 + hd, H = H1 + gap + H2 + 28, mx = Math.min(12, Math.max(6, Math.ceil(Math.max.apply(null, z0.map(q => q[1]))))), y = q => 14 + (mx - Math.min(mx, q)) / mx * (H1 - 14), x = i => l + (i + .5) * bw, g = [];
    const hiB = Math.max.apply(null, ks.map(k => Math.max(by[k][0], by[k][3])).concat(1)), loB = Math.min.apply(null, ks.map(k => by[k][4]).concat(0)), low1 = loB < 0 ? hd : 0, u = (H2 - hd - low1) / (hiB - loB), y0 = H1 + gap + hd + hiB * u, yB = H1 + gap + H2, w = Math.min(34, bw * .76 / 3);
    for (let q = 0; q <= mx; q += 2) { g.push('<line x1="' + l + '" x2="' + (wd - r) + '" y1="' + y(q) + '" y2="' + y(q) + '" stroke="var(--gr)"/><text x="' + (l - 8) + '" y="' + (y(q) + 4) + '" text-anchor="end">\u00a3' + q + '</text>'); }
    const line = (q, t, d) => '<line x1="' + l + '" x2="' + (wd - r) + '" y1="' + y(q) + '" y2="' + y(q) + '" stroke="var(--t2)" stroke-width="1.5"' + (d ? ' stroke-dasharray="6 5"' : '') + '/><text class="k" x="' + (l + 6) + '" y="' + (y(q) + (d ? -6 : 17)) + '">' + t + '</text>', kf = q => Math.abs(q) >= 1000 ? gb(q / 1000, 1) + 'k' : gb(q);
    const i0 = ks.findIndex(inP), i1 = ks.reduce((a, k, i) => inP(k) ? i : a, 0), BR = [[0, 'var(--a)', 'end'], [3, 'var(--k)', 'middle'], [4, 'var(--s)', 'start']];
    put('tr', '<svg class="' + (bw < 84 ? 'ao-sm' : '') + '" style="width:' + wd + 'px" height="' + H + '" role="img" aria-label="What one pound of ads brought back, ad spend, what the ad sales earned and the difference">' + (wk ? '' : '<rect x="' + (x(i0) - bw / 2) + '" y="0" width="' + (i1 - i0 + 1) * bw + '" height="' + yB + '" rx="8" fill="var(--in)"/>') + g.join('') + (be ? line(be, 'Pays for itself ' + gb(be, 2)) : '') + line(TARGET, 'Your target ' + gb(TARGET), 1) + '<path d="' + v.map((q, i) => q === null ? '' : (i && v[i - 1] !== null ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(q).toFixed(1)).join('') + '" fill="none" stroke="var(--t)" stroke-width="2" stroke-linejoin="round" opacity=".75"/>' + ks.map((k, i) => {
      const o = by[k], q = v[i], un = q !== null && be && q < be, sofar = !wk && k === now;
      return '<g' + (inP(k) ? '' : ' opacity=".5"') + ' data-sbt="<b>' + (wk ? 'Week of ' : '') + dt(k) + (sofar ? ', so far' : '') + '</b><br>\u00a31 brought back <b>' + (q === null ? 'no ads' : gb(q, 2)) + '</b><br>Sales from ads ' + gb(o[2]) + '<br>After eBay fees <b>' + gb(o[3]) + '</b><br>Ad spend with VAT <b>' + gb(o[0]) + '</b>, before VAT ' + gb(o[1]) + '<br>Difference <b>' + gb(o[4]) + '</b>, before product cost"><rect x="' + (x(i) - bw / 2) + '" y="0" width="' + bw + '" height="' + yB + '" fill="transparent"/>' +
        (q === null ? '' : '<circle cx="' + x(i) + '" cy="' + y(q) + '" r="5" fill="' + (un ? 'var(--g2)' : 'var(--k)') + '"/><text class="k" x="' + x(i) + '" y="' + (y(q) + (un || Math.abs(y(q) - 15 - y(TARGET)) < 10 ? 21 : -11)) + '" text-anchor="middle"' + (bw < 44 ? ' style="font-size:10.5px"' : '') + '>' + gb(q, 2) + '</text>') +
        BR.map((b, m) => { const a = o[b[0]], X = x(i) + (m - 1.5) * w + 1, h = Math.max(1, Math.abs(a) * u), neg = a < 0, ty = neg ? y0 + h + 5 : y0 - h - 5, tx = flat ? (m === 0 ? X + w - 2 : m === 2 ? X : X + w / 2 - 1) : X + w / 2 + 2.5; return '<rect x="' + X + '" y="' + (neg ? y0 : y0 - h) + '" width="' + (w - 2) + '" height="' + h + '" rx="' + Math.min(3, w / 4) + '" fill="' + b[1] + '"' + (neg ? ' fill-opacity=".55"' : '') + '/><text class="k" x="' + tx + '" y="' + (flat && neg ? ty + 9 : ty) + '" text-anchor="' + (flat ? b[2] : neg ? 'end' : 'start') + '"' + (flat ? '' : ' transform="rotate(-90 ' + tx + ' ' + ty + ')" style="font-size:10.5px"') + '>' + kf(a) + '</text>'; }).join('') + '</g>' +
        (bw >= 42 || (i1 - i) % 2 === 0 ? '<text x="' + Math.min(wd - 20, x(i)) + '" y="' + (H - 6) + '" text-anchor="middle">' + (sofar && bw > 60 ? 'Today' : dt(k)) + '</text>' : '');
    }).join('') + '<line x1="' + l + '" x2="' + (wd - r) + '" y1="' + y0 + '" y2="' + y0 + '" stroke="var(--t3)"/></svg>'); box.scrollLeft = 1e5;
    const T = ks.filter(inP).reduce((t, k) => t.map((q, i) => q + by[k][i]), [0, 0, 0, 0, 0, 0]), F = (c, t, q, cl) => '<div><span><i style="background:' + c + '"></i>' + t + '</span><b class="' + (cl || '') + '">' + q + '</b></div>';
    put('tl', F('var(--a)', 'Ad spend, with VAT', gb(T[0])) + F('var(--k)', 'Ad sales, after eBay fees', gb(T[3])) + F('var(--s)', 'Difference', gb(T[4]), T[4] < 0 ? 'sb-dn' : '') + F('var(--t);height:3px;vertical-align:middle', '\u00a31 of ads brought back', gb(T[2] / T[1], 2)));
    const un = wk ? 'week' : 'day', lo = be ? z.filter(q => q[1] < be).length : 0, hi = z.reduce((a, b) => b[1] > a[1] ? b : a, z[0]), wr = z.reduce((a, b) => b[1] < a[1] ? b : a, z[0]), old = z0.filter(q => q[0] < w9.f), one = z.length === 1 && !wk, bet = old.filter(q => q[1] > z[0][1]).length, nm = q => (wk ? 'week of ' : '') + dt(q[0]) + ', ' + gb(q[1], 2), pale = !wk && z0.some(q => !inP(q[0]));
    put('tt', one ? cap(L(S.p)[0]) + ': \u00a31 brought back ' + gb(z[0][1], 2) + (old.length ? ', ' + (bet ? bet + ' of the ' + old.length + ' days before were better' : 'better than each of the ' + old.length + ' days before') : '') : !be ? 'What the ads sold, ' + un + ' by ' + un : lo ? 'Ads failed to pay for themselves ' + (wk ? 'in ' : 'on ') + lo + ' of ' + z.length + ' ' + un + 's' : 'Ads paid for themselves every ' + un);
    put('ts', (one ? '' : 'Best: ' + nm(hi) + '. Weakest: ' + nm(wr) + '. ') + 'The difference is before product cost.' + (wk ? ' All weeks on record, whichever box is pressed.' : pale ? ' Pale days are outside the chosen time' + (!td && ks.indexOf(now) >= 0 ? '; today is not over' : '') + '.' : ''));
  }

  /* ---- 6. the accounts ---- */
  function accts() {
    if (!rdy()) { put('at', 'Accounts'); put('acc', ''); wait('acc'); return; }
    const sh = L(S.p)[2] === 1, R = S.A.map(a => [a, sum(S.p, 0, a), sum(S.p, 1, a), split(rows(a), S.p)]).filter(z => z[1].s > (sh ? .5 : 5)).sort((p, q) => q[1].s - p[1].s), x = v => Math.min(100, v / 9 * 100), bad = R.filter(z => z[3].be && ro(z[1]) < z[3].be), cl = R.filter(z => z[1].s > (sh ? 10 : 100) && z[3].be).sort((p, q) => ro(p[1]) / p[3].be - ro(q[1]) / q[3].be)[0];
    put('at', !R.length ? 'No ads in this period' : bad.length ? bad.length + ' account' + (bad.length > 1 ? 's do' : ' does') + ' not pay for its ads' : 'Every account pays for its ads' + (cl ? '. ' + esc(an(cl[0])) + ' is closest to the line' : ''));
    put('acc', '<table><thead><tr><th>Account</th><th>What \u00a31 of ads brought back, \u00a30 to \u00a39</th><th>Now</th><th>Before</th><th>Needs</th><th>Spend</th><th>Spent too much</th></tr></thead><tbody>' + R.map(z => { const N = ro(z[1]), had = z[2].s > 0, Q = ro(z[2]), g = z[3], ok = !g.be || N >= g.be; return '<tr' + (S.a === z[0] ? ' class="tt"' : '') + '><td><button type="button" data-a="' + esc(z[0]) + '">' + esc(an(z[0])) + '</button></td><td><div class="ao-rg" data-sbt="Now <b>' + gb(N, 2) + '</b>, before ' + (had ? gb(Q, 2) : 'none') + (g.be ? ', needs ' + gb(g.be, 2) : '') + '">' + (had ? '<i class="b" style="left:' + x(Math.min(N, Q)) + '%;width:' + Math.abs(x(N) - x(Q)) + '%;background:' + (N < Q ? 'var(--g2)' : 'var(--k)') + '"></i><i class="o" style="left:' + x(Q) + '%"></i>' : '') + (g.be ? '<i class="n" style="left:' + x(g.be) + '%"></i>' : '') + '<i style="left:' + x(N) + '%;background:' + (ok ? 'var(--k)' : 'var(--g2)') + '"></i></div></td><td data-h="now"><b>' + gb(N, 2) + '</b></td><td data-h="before">' + (had ? gb(Q, 2) : 'none') + '</td><td data-h="needs">' + (g.be ? gb(g.be, 2) : 'no cost') + '</td><td data-h="spend">' + gb(z[1].s) + '</td><td data-h="too much">' + gb(g.over) + '</td></tr>'; }).join('') + '</tbody></table>');
  }

  /* ---- Today by account, on top of everything: the first overview's own block and its own answer, all accounts, not touched here ---- */
  function readCmd() {
    const B = window.adtOverviewBlocks; if (!B) { return Promise.resolve(); } const bad = m => { if (!S.T) { put('tba', '<div class="ov-panel"><h3>Today by account did not load</h3><div class="ov-sub">' + esc(m) + '</div><button type="button" class="minibtn">Try again</button></div>'); } };
    return api('adtoolCommand', {}).then(d => { const h = B.byAccount(d); if (h) { S.T = h; put('tba', h); } else { bad('The portal gave no accounts.'); } }).catch(e => bad((e && e.message) || 'no answer'));
  }
  function readEarn(fresh) {
    const a = S.a, c = S.E[a]; S.eerr = ''; if (!fresh && c && Date.now() - c.got < 150000) { return Promise.resolve(); }
    return api('adsOne', { part: 'earn', account: a, fresh: fresh ? 1 : undefined }).then(d => { d.got = Date.now(); S.E[a] = d; }).catch(e => { if (!S.E[a] && S.a === a) { S.eerr = (e && e.message) || 'The portal gave no answer.'; } }).then(() => { if (on() && S.D && S.a === a) { trend(); } });
  }

  /* ---- load and paint: the days first, then the listings, then the hours, so a busy database is asked one thing at a time ---- */
  const on = () => !!el('body');
  function all2() { boxes(); if (!S.D || !on()) { return; } el('body').hidden = false; trend(); hours(); top(); where(); work(); accts(); }
  function charts() { if (S.D && on() && !el('body').hidden) { trend(); hours(); top(); where(); } }
  function readHours(fresh) {
    const k = hkey(), w = win(S.p), c = S.H[k], td = S.p === 'today'; S.herr = ''; if (!fresh && c && Date.now() - c.got < (td ? 150000 : 900000)) { hours(); return Promise.resolve(); } hours();
    return api('adsOne', { part: 'hours', k: td ? 'today' : undefined, from: w.f, to: w.t, account: S.a, fresh: fresh ? 1 : undefined }).then(d => { d.got = Date.now(); S.H[k] = d; }).catch(e => { if (hkey() === k && !S.H[k]) { S.herr = (e && e.message) || 'The portal gave no answer.'; } }).then(() => { if (on() && hkey() === k) { hours(); } });
  }
  function readItems(fresh) {
    S.err = ''; return api('adsOne', { part: 'items', fresh: fresh ? 1 : undefined }).then(d => { d.X = (d.rows || []).map(X); d.dec = d.dec || {}; d.got = Date.now(); S.I = d; }).catch(e => { if (!S.I) { S.err = 'The listings did not load: ' + ((e && e.message) || 'no answer'); } }).then(() => { if (on()) { all2(); } });
  }
  /* every listing over the chosen days: read once for a period, kept while the page is open */
  function readRange(fresh) {
    const k = rkey(), w = win(S.p), b = win(S.p, 1), c = S.R[k], td = S.p === 'today'; if (!fresh && c && Date.now() - c.got < (td ? 150000 : 900000)) { return Promise.resolve(); } S.err = '';
    return api('adsOne', { part: 'range', k: td ? 'today' : undefined, from: w.f, to: w.t, before: b.f, fresh: fresh ? 1 : undefined }).then(d => { const m = {}; (d.rows || []).forEach(q => { m[q[0]] = q.slice(1); }); S.R[k] = { m, X: (d.more || []).map(X), acc: d.acc, at: d.at, got: Date.now() }; }).catch(e => { if (rkey() === k && !S.R[k]) { S.err = 'The figures of these days did not load: ' + ((e && e.message) || 'no answer'); } }).then(() => { if (on() && rkey() === k) { keep(all2); } });
  }
  function pick() {   /* a period box: paint what is held, then read what is not; today reads itself again every 5 minutes */
    all2(); adtPollStop('ao_body'); if (S.p === 'today') { adtPoll('ao_body', 300000, () => S.p === 'today' ? Promise.all([readHours(1), readRange(1), readEarn()]) : null); } return Promise.all([readEarn(), readHours(), readRange()]);
  }
  function load(fresh) {
    return api('adsOne', { part: 'days', fresh: fresh ? 1 : undefined }).then(d => {
      const have = {}; d.days.forEach(x => { if (x[2] > 0) { have[x[0]] = 1; } }); d.got = Date.now(); S.D = d; S.A = ORDER.filter(a => have[a]).concat(Object.keys(have).filter(a => ORDER.indexOf(a) < 0).sort()); if (S.a && !have[S.a]) { S.a = ''; }
      if (!on()) { return; } const go = pick(); readItems(fresh); return go;
    }).catch(e => { put('st', 'The figures did not load: ' + esc((e && e.message) || 'no answer') + ' ' + btn('data-again="d"', 'Try again')); });
  }
  function keep(fn) { const l = el('li'), y = l ? l.scrollTop : 0; fn(); const m = el('li'); if (m) { m.scrollTop = y; } }
  function choose(k) {
    const r = S.I && rows('').filter(x => x.id === S.id)[0]; if (!r || S.busy) { return; } const d0 = S.I.dec[r.id], ch = d0 && d0.choice === k ? '' : k; S.busy = r.id; S.msg = ''; keep(work);
    api('adsOneDecide', { item_id: r.id, choice: ch, account: r.a }).then(d => { if (d.dec) { S.I.dec[r.id] = d.dec; } else { delete S.I.dec[r.id]; } }).catch(e => { S.msg = 'Not saved: ' + ((e && e.message) || 'no answer'); }).then(() => { S.busy = ''; if (on()) { keep(work); } });
  }
  function click(e) {
    const b = e.target.closest ? e.target.closest('button,i[data-c]') : null; if (!b || b.disabled) { return; } const d = b.dataset, set = () => { S.n = 20; S.id = ''; S.msg = ''; };
    if (d.again) { if (d.again === 'd') { put('st', 'Reading the ad figures\u2026'); load(1); } else if (d.again === 'e') { S.eerr = ''; trend(); readEarn(1); } else if (d.again === 'h') { S.herr = ''; readHours(); } else { S.err = ''; all2(); Promise.all([S.I ? null : readItems(), readRange()]); } }
    else if (!S.D) { return; }
    else if (d.p) { S.p = d.p; S.err = ''; set(); pick(); }
    else if (d.a !== undefined) { const tb = b.closest('table'); S.a = d.a; set(); S.eerr = ''; all2(); readEarn(); readHours(); if (tb) { el('ac').scrollIntoView({ block: 'start' }); } }
    else if (d.c) { S.f = d.c; S.q = ''; el('find').value = ''; set(); where(); work(); el('work').scrollIntoView({ block: 'start' }); }
    else if (d.f) { S.f = d.f; S.q = ''; el('find').value = ''; set(); where(); work(); }
    else if (d.id) { S.id = d.id; S.msg = ''; keep(work); if (el('root').clientWidth < 900) { el('de').scrollIntoView(); } }
    else if (d.more) { S.n += 20; keep(work); }
    else if (d.k) { choose(d.k); }
    else if (d.g) { S.g = d.g; Array.prototype.forEach.call(el('gr').children, c => c.setAttribute('aria-pressed', c === b)); trend(); }
  }
  /* the history opens full width under the list and the ad, below what is on screen: bring it into view (view-adtool-product.js opens it) */
  function hist(e) { const a = e.target.closest ? e.target.closest('a[href^="#adtoolProduct/"]') : null; if (a && !e.button && !a.closest('.ph') && !e.ctrlKey && !e.metaKey && !e.shiftKey) { setTimeout(() => { const x = document.querySelector('#ao_work .ph'); if (x) { x.scrollIntoView({ block: 'start' }); } }, 60); } }
  function tips() {   /* one tooltip for both pages: whichever is opened first makes it */
    if (document.getElementById('sbTip')) { return; } const t = document.createElement('div'); t.id = 'sbTip'; t.setAttribute('role', 'status'); document.body.appendChild(t);
    document.addEventListener('pointermove', e => { const g = e.target.closest ? e.target.closest('[data-sbt]') : null; if (!g) { if (t.style.opacity !== '0') { t.style.opacity = 0; } return; } t.innerHTML = g.getAttribute('data-sbt'); t.style.opacity = 1; t.style.left = Math.max(4, Math.min(innerWidth - t.offsetWidth - 8, e.clientX + 14)) + 'px'; t.style.top = Math.max(8, e.clientY - t.offsetHeight - 12) + 'px'; });
  }

  VIEWS.adsOverview1 = {
    label: 'Advertising overview', hidden: true, icon: '<path d="M3 20h18"/><path d="M4 14l5-5 4 4 7-8"/>', roles: ['Management'], order: 62.1,
    render: function () {
      const sec = (t, s, b) => '<section class="sb-c"><h2 id="ao_' + t + '">\u2026</h2><p class="sb-sub" id="ao_' + s + '"></p>' + b + '</section>', dot = (c, t) => '<span><i style="' + c + ';border-radius:7px"></i>' + t + '</span>';
      return '<div class="hgroup enter d1"><h1>Advertising <span class="goldtext">overview</span></h1><button class="minibtn" id="ao_re" style="margin-left:auto">Refresh</button></div>' +
        '<div id="ao_tba">' + (S.T || '<div class="ov-panel"><h3>Today by account</h3><div class="ov-sub">Reading\u2026</div></div>') + '</div><div class="sb ao" id="ao_root"><div class="sb-ctl"><div class="sb-bx" id="ao_pe"></div><div class="sb-bx" id="ao_ac"></div></div><p class="sb-st" id="ao_st">Reading the ad figures\u2026</p><div id="ao_body" hidden>' +
        '<section class="sb-c"><div class="sb-row"><h2 id="ao_tt">\u2026</h2><div class="sb-bx" id="ao_gr">' + [['p', 'These days'], ['w', 'All weeks']].map(g => btn('data-g="' + g[0] + '"', g[1], S.g === g[0])).join('') + '</div></div><p class="sb-sub" id="ao_ts"></p><div class="ao-4" id="ao_tl"></div><div class="ao-sc" id="ao_tr"></div><details><summary>How these bars are made</summary>The same figures as on Advertising overview 1. Ad spend has its VAT in. The green bar is the sales eBay credits to the ads, after that day\u2019s share of eBay fees. The difference is the green bar less the ad spend; the products still have to be paid out of it. The line sets the same sales, before fees, against ad spend before VAT. \u201cPays for itself\u201d also counts product cost.</details></section>' +
        '<section class="sb-c"><h2 id="ao_ht">\u2026</h2><p class="sb-sub" id="ao_hs"></p><div class="ao-sc" id="ao_hc"></div><div class="sb-lg" id="ao_hl" hidden><span><i class="ao-es"></i>\u2248 Night money, estimated</span><span><i style="background:var(--s)"></i>Ad cost of one order</span><span><i style="background:var(--g2)"></i>A dear hour</span><span><i style="background:var(--f)"></i>Ad money spent</span><span><i style="background:var(--k)"></i>Orders</span></div><p class="sb-note" id="ao_hn"></p><details><summary>How the night is estimated</summary>eBay does not report a day before about 08:05. What was spent from midnight until then arrives in one sum. It is spread over those hours, half evenly and half by each hour\u2019s orders, the same way as on Advertising overview 1. Click ads are off from 00:01 to 07:01, so the night hours are not compared with the day. A click in one hour can bring its order later, so read the graph as a pattern.</details></section>' +
        '<section class="sb-c sb-hero"><div><h2 id="ao_h1t"></h2><div class="sb-big" id="ao_big"></div><p class="sb-ch" id="ao_chg"></p><div class="ao-gg" id="ao_gg"></div><div class="sb-kp" id="ao_kp"></div><div class="sb-late" id="ao_tod"></div></div><div><h2 id="ao_wt"></h2><p class="sb-sub">Three things decide what an ad brings back.</p><div id="ao_why"></div></div></section>' +
        sec('wht', 'whs', '<div id="ao_whb"></div><div class="ao-cl" id="ao_whc"></div><div class="ao-wh" id="ao_wha"></div><details><summary>How a listing is placed</summary>Each listing has its own line: what \u00a31 of ads must bring back after product cost and eBay fees, the same figure as on Profit after ads. \u201cEarned well\u201d also reached the profit target of the company calculator. <span id="ao_whn"></span></details>') +
        '<section class="sb-c" id="ao_work"><h2 id="ao_wot">\u2026</h2><p class="sb-sub" id="ao_wos"></p><div class="sb-fi"><div class="sb-bx" id="ao_fl"></div><input class="sb-in" id="ao_find" type="search" placeholder="Find a product" aria-label="Find a product"></div><div class="sb-work" data-ph-after><div><div class="sb-list" id="ao_li"></div></div><div id="ao_de"></div></div></section>' +
        '<section class="sb-c"><h2 id="ao_at">\u2026</h2><p class="sb-sub">Press a name to see the whole page for that account.</p><div id="ao_acc"></div><div class="sb-lg">' + dot('background:var(--k)', 'This period, paying') + dot('background:var(--g2)', 'This period, not paying') + dot('border:2px solid var(--t3)', 'The days before') + '<span><i style="background:var(--t);width:2px"></i>Needed to pay for itself</span></div></section>' +
        '<details><summary>How these figures are made</summary><ul><li>Ad spend is before VAT, click ads and pay per sale together. Sales are the ones eBay credits to the ads.</li><li>The days end on the last day eBay has reported, usually yesterday from about 08:05.</li><li>\u201cSpent too much\u201d is the ad money above what the listing\u2019s own ad sales could carry. An ad that sold nothing counts in full.</li><li>Each box is set against as many days just before it, last month against the month before, and today against yesterday at the same time of day.</li><li>Listings are judged by their break-even of today, also for older days.</li><li><a href="#adtoolOverview">The first Advertising overview is unchanged.</a></li></ul></details></div></div>';
    },
    init: function () {
      const r = el('root'); if (!r) { return; } r.onclick = click; r.addEventListener('mouseup', hist); tips();
      el('find').oninput = function () { S.q = this.value; S.n = 20; S.id = ''; if (S.I) { work(); } };
      el('re').onclick = () => { S.H = {}; S.R = {}; S.E = {}; S.err = ''; readCmd(); put('st', 'Reading the ad figures again\u2026'); load(1); };
      let lw = 0; const ob = new ResizeObserver(() => { const w = r.clientWidth; if (w && w !== lw) { lw = w; charts(); } }); ob.observe(r);
      el('tba').onclick = e => { if (e.target.closest('button')) { readCmd(); } }; readCmd(); adtPoll('ao_tba', 300000, () => Promise.all([readCmd(), S.D && S.p !== 'today' ? readEarn() : null]));
      if (S.D && S.I && Date.now() - S.D.got < 300000) { S.q = ''; pick(); } else { boxes(); load(); }
    }
  };
  window.M98M_ADS_ONE = { cls, split, advise, reasons, spread, X, ACT, PS, LB, L, win, S };   /* read by scripts/adsone-test.js */
})();

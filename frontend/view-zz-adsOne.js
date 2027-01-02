/* view-zz-adsOne.js — Advertising overview 1 (owner, 2 Jan 2027: "keep the old Advertising overview as it is; develop Option 1, show it under it as
 * Advertising overview 1, and put the hour graph, the last part, at the very top; everything else in order beneath it").
 * The order of the page is his: ad cost by the hour, what £1 brought back and why, where the money went, the ads to decide, week by week, accounts.
 * Figures: adsOne. part days = every account-day of 92 days, added up here, so an account or a period box needs no new reading; part items = the
 * listings exactly as Profit after ads holds them; part hours = one period's hours. Choices: adsOneDecide, which changes nothing on eBay.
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
    '.ao-sc{overflow-x:auto;scrollbar-width:thin}.ao .sb-it small b{color:var(--t2);font-weight:600}.ao .sb-ln b.sb-up{color:var(--up)}.ao .sb-ln b.sb-dn{color:var(--gd)}.ao .sb-c details{margin:10px 0 0}' +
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
  const PN = { d7: ['7 days', 'the last 7 days', 'the 7 days before', 7], d30: ['30 days', 'the last 30 days', 'the 30 days before', 30] };
  const S = { p: 'd7', a: '', f: 'bad', id: '', q: '', n: 20, g: 'w', D: null, I: null, H: {}, A: [], err: '', herr: '', busy: '', msg: '' };
  const btn = (at, l, on) => '<button type="button" class="sb-b" ' + at + (on === undefined ? '' : ' aria-pressed="' + !!on + '"') + '>' + l + '</button>';
  const arr = (d, t) => '<span class="' + (d < 0 ? 'sb-dn' : 'sb-up') + '">' + (d < 0 ? '\u25bc' : '\u25b2') + ' ' + t + '</span>', pct = (a, b) => Math.abs((a / b - 1) * 100).toFixed(0) + '%';

  /* ---- the sums: a day is [account, day, spend, ad sales, clicks, items from ads, orders, items] ---- */
  const end = () => S.I && S.I.to < S.D.to ? S.I.to : S.D.to;   /* both readings stop at the same day, the last with ad figures */
  function win(k, before) { const n = PN[k][3], t = before ? add(end(), -n) : end(); return { f: add(t, 1 - n), t }; }
  function sum(w, a) { const o = { s: 0, r: 0, c: 0, u: 0, o: 0, all: 0 }; for (const d of S.D.days) { if (d[1] >= w.f && d[1] <= w.t && (!a || d[0] === a)) { o.s += d[2]; o.r += d[3]; o.c += d[4]; o.u += d[5]; o.o += d[6]; o.all += d[7]; } } return o; }
  const ro = x => x.s > 0 ? x.r / x.s : 0;

  /* ---- the listings: every one has its own break-even, the figure of Profit after ads ---- */
  const X = q => ({ id: q[0], a: q[1], t: q[2], img: q[3], be: q[4], tg: q[5], s30: q[6], r30: q[7], s7: q[8], r7: q[9], cs: q[10], cc: q[11], co: q[12], o: q[13], ad: q[14], bad: q[15] });
  const cur = (r, p) => p === 'd7' ? [r.s7, r.r7] : [r.s30, r.r30], rat = (r, p) => { const c = cur(r, p); return c[0] > 0 ? c[1] / c[0] : 0; };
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
    const R = r.s30 > 0 ? r.r30 / r.s30 : 0, c = cur(r, p), x = rat(r, p), cl = r.cc >= 40 && r.cs / r.s30 > .5 && r.be > 0, pay = cl ? r.cs / r.cc : 0, can = cl ? r.r30 * (r.cs / r.s30) / r.cc / r.be : 0, z = { pay, can }, per = PN[p][1], A = (k, h, t) => Object.assign(z, { k, h, t });
    if (!r.ad && (r.bad || !(c[1] > 0) || (r.be && x < r.be))) { return A('keep', 'No click ad to stop', 'Its ad money is pay per sale, charged only when it sells.'); }
    if (r.bad) { return c[0] < 1 ? A('keep', 'Almost no ad money here', 'It spent ' + gb(c[0], 2) + ' in ' + per + '. The product loses money on every order before any ad.') : A('pause', 'No ad can pay for this product', 'It loses money on every order before any ad. Pause its click ad until its price or its supplier changes.'); }
    if (!r.be) { return A('keep', 'No cost on record yet', 'Without its product cost, the page cannot say if this ad pays.'); }
    if (x < r.be) {
      if (R >= r.be) { return A('keep', 'A weak week, not a bad ad', 'Over 30 days \u00a31 brought back ' + gb(R, 2) + ', above the ' + gb(r.be, 2) + ' it needs. Look again in a week.'); }
      if (p === 'd30' && r.s7 >= 5 && r.r7 / r.s7 >= r.be) { return A('keep', 'It pays again now', 'In the last 7 days \u00a31 brought back ' + gb(r.r7 / r.s7, 2) + '. It needs ' + gb(r.be, 2) + '.'); }
      if (p === 'd30' && r.s7 < 1) { return A('keep', 'Already stopped', 'It spent ' + gb(r.s7, 2) + ' in the last 7 days, so there is nothing left to stop.'); }
      if (cl && can >= .1 && can < pay) { return A('low', 'Lower the bid to about ' + pn(can), 'It pays ' + pn(pay) + ' a click, but a click only earns enough to carry ' + pn(can) + '.'); }
      return A('pause', 'Pause its click ad', c[1] > 0 ? '\u00a31 brought back ' + gb(x, 2) + ' in ' + per + '. It needs ' + gb(r.be, 2) + '.' : 'It spent ' + gb(c[0], 2) + ' in ' + per + ' and sold nothing through ads.');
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

  /* ---- 1. the hour graph, on top by the owner's word ---- */
  const hkey = () => { const w = win(S.p); return w.f + w.t + S.a; };
  function hours() {
    const box = el('hc'), W = box ? box.clientWidth : 0, w = S.H[hkey()]; if (!W) { return; }
    if (!w) { put('ht', S.herr ? 'The hours did not load' : 'Ad cost of an order, hour by hour'); put('hc', S.herr ? '<p class="sb-sub">' + esc(S.herr) + '</p>' + btn('data-again="h"', 'Try again') : '<p class="sb-wait">Reading the hours\u2026</p>'); put('hn', ''); return; }
    const s = Array(24).fill(0), o = Array(24).fill(0); for (const h of w.h) { s[h[0]] = h[1]; o[h[0]] = h[2]; }
    const e = spread(w.arr, o), t = s.map((v, i) => v + e[i]), c = t.map((v, i) => o[i] ? v / o[i] : null), ix = o.map((v, i) => i).filter(i => i > 7 && o[i] >= Math.max(5, w.t[1] * .015));
    if (ix.length < 4) { put('ht', w.h.length ? 'Too few orders here to compare the hours' : 'No hours recorded for this account'); put('hc', ''); put('hn', ''); return; }
    const wd = Math.max(1000, W), H = 236, l = 8, b = 42, bw = (wd - l) / 24, mx = Math.max.apply(null, ix.map(i => c[i]).concat(.01)) * 1.16, y = v => 18 + (mx - Math.min(mx, v)) / mx * (H - 18 - b), av = t.reduce((a, q) => a + q, 0) / Math.max(1, w.t[1]), hi = ix.reduce((a, i) => c[i] > c[a] ? i : a, ix[0]), lo = ix.reduce((a, i) => c[i] < c[a] ? i : a, ix[0]);
    put('ht', 'Ads cost most per order at ' + hh(hi) + ':00, least at ' + hh(lo) + ':00');
    put('hc', '<svg style="width:' + wd + 'px" height="' + H + '" role="img" aria-label="Ad cost of an order, by hour"><rect x="' + l + '" y="10" width="' + bw * 7 + '" height="' + (H - b - 10) + '" fill="var(--in)"/><text x="' + (l + 8) + '" y="28">Click ads off 00:01 to 07:01</text>' + c.map((v, i) => {
      const x = l + i * bw, hot = v > av * 1.15; return '<g data-sbt="' + hh(i) + ':00<br>' + (i < 7 ? 'Mostly money from the night before, estimated<br>' : '') + 'Ad cost of an order <b>' + (v === null ? 'no orders' : gb(v, 2)) + '</b><br>' + gb(t[i]) + ' spent, ' + nf(o[i]) + ' orders"><rect x="' + x + '" y="0" width="' + bw + '" height="' + H + '" fill="transparent"/>' + (i > 6 && v !== null ? '<rect x="' + (x + bw * .15) + '" y="' + y(v) + '" width="' + bw * .7 + '" height="' + Math.max(2, y(0) - y(v)) + '" rx="4" fill="' + (hot ? 'var(--g2)' : 'var(--a)') + '" opacity="' + (hot ? 1 : .62) + '"/><text class="k" x="' + (x + bw / 2) + '" y="' + (y(v) - 5) + '" text-anchor="middle">' + gb(v, 2) + '</text>' : '') + '<text class="k" x="' + (x + bw / 2) + '" y="' + (H - 24) + '" text-anchor="middle">' + hh(i) + '</text><text x="' + (x + bw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + o[i] + '</text></g>';
    }).join('') + '<line x1="' + l + '" x2="' + wd + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="var(--t3)"/></svg>');
    put('hn', 'Average ' + gb(av, 2) + ' an order. Brighter bars are dearer than that by 15% or more. A click in one hour can bring its order later, so read this as a pattern.');
    if (wd > W && !box.scrollLeft) { box.scrollLeft = bw * 7 - 10; }
  }

  /* ---- 2. what £1 brought back, and why ---- */
  function boxes() {
    put('pe', Object.keys(PN).map(k => btn('data-p="' + k + '"', PN[k][0], S.p === k)).join(''));
    put('ac', S.D ? [''].concat(S.A).map(a => btn('data-a="' + esc(a) + '"', a ? esc(an(a)) : 'All accounts', S.a === a)).join('') : '');
  }
  const rows = a => S.I ? S.I.X.filter(r => !a || r.a === a) : [];
  function top() {
    const L = PN[S.p], w = win(S.p), b = win(S.p, 1), n = sum(w, S.a), q = sum(b, S.a), g = S.I ? split(rows(S.a), S.p) : null, R = ro(n), Q = ro(q), who = S.a ? an(S.a) + ', ' : '', had = q.s > 0;
    put('st', dt(w.f) + ' to ' + dt(w.t) + ', against ' + dt(b.f) + ' to ' + dt(b.t) + '. Ad figures are in up to ' + dt(end()) + '. <a href="#adtoolVideos">Videos</a>');
    const T = S.D.now.filter(d => !S.a || d[0] === S.a).reduce((o, d) => [o[0] + d[1], o[1] + d[2], o[2] + (d[3] || 0), o[3] + d[4], o[4] || d[3] !== null], [0, 0, 0, 0, false]);
    put('tod', '<b>Today: ' + nf(T[0]) + ' order' + (T[0] === 1 ? '' : 's') + ' so far, ' + nf(T[1]) + ' item' + (T[1] === 1 ? '' : 's') + '.</b> ' + (T[4] && T[2] > 0 ? 'Ads have cost ' + gb(T[2], 2) + ' and \u00a31 has brought back ' + gb(T[3] / T[2], 2) + ' up to now.' : 'eBay sends the first ad figures of a day at about 08:05.'));
    if (!(n.s > 0)) { put('h1t', esc(cap(who + 'no ads in ' + L[1]))); ['big', 'chg', 'gg', 'kp', 'why'].forEach(i => put(i, '')); put('wt', 'No ad money was spent'); return; }
    put('h1t', esc(cap(who + '\u00a31 of ads brought back, ' + L[1]))); put('big', gb(R, 2));
    put('chg', had ? arr(R - Q, gb(Math.abs(R - Q), 2) + (R < Q ? ' less' : ' more')) + ' than ' + L[2] + ' (' + gb(Q, 2) + ')' : 'No ads ran in the days before.');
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
    if (!S.I) { put('wht', 'Where the ad money went'); put('whs', ''); wait('whb'); put('whc', ''); put('wha', ''); put('whn', ''); return; }
    const w = win(S.p), g = split(rows(S.a), S.p), n = sum(w, S.a), W = (el('whb').clientWidth || 800), nar = el('root').clientWidth <= 620, lost = n.s - CL.reduce((s, c) => s + g[c[0]][1], 0);
    put('wht', gb(g.over) + ' of ' + gb(n.s) + ' was more than the ads could earn back'); put('whs', esc(cap((S.a ? an(S.a) + ', ' : '') + PN[S.p][1])) + '. Press a colour or a box to open those listings below.');
    put('whb', bar(g, 1, W)); put('whc', CL.map(c => '<button type="button" data-c="' + c[0] + '" aria-pressed="' + (S.f === c[0] && !S.q) + '" style="border-top-color:' + c[2] + '"><b>' + gb(g[c[0]][1]) + '</b>' + c[1] + '<br>' + nf(g[c[0]][0]) + ' listing' + (g[c[0]][0] === 1 ? '' : 's') + '</button>').join(''));
    put('wha', S.a ? '' : S.A.filter(a => sum(w, a).s > 5).map(a => { const q = split(rows(a), S.p); return '<span>' + esc(an(a)) + '</span>' + bar(q, 0, W - (nar ? 160 : 244)) + '<b data-sbt="Spent above what it could earn back">' + gb(q.over) + '</b>'; }).join('') + '<span></span><span></span><b class="h">too much</b>');
    put('whn', lost > 1 ? gb(lost) + ' of this period\u2019s ad money is not placed: those listings have ended, or have no cost recorded.' : '');
  }

  /* ---- 4. the ads to decide ---- */
  const least = () => S.p === 'd7' ? 7 : 26, early = r => r.s30 - r.s7 > .004 ? (r.r30 - r.r7) / (r.s30 - r.s7) : null, low = (r, x) => r.bad || (r.be && x < r.be), act = r => /pause|low/.test(advise(r, S.p).k) ? 1 : 0, tooM = r => { const c = cur(r, S.p); return c[0] - (r.be ? c[1] / r.be : 0); };
  const moved = r => r.be && r.s7 >= 7 && r.s30 - r.s7 >= 8, all = (a, b) => cur(b, S.p)[0] - cur(a, S.p)[0];
  const FL = {
    bad: ['Costs too much', r => cur(r, S.p)[0] >= least() && low(r, rat(r, S.p)), (a, b) => act(b) - act(a) || tooM(b) - tooM(a)],
    fell: ['Stopped paying', r => moved(r) && early(r) >= r.be && r.r7 / r.s7 < r.be, (a, b) => b.s7 - a.s7],
    back: ['Paying again', r => moved(r) && early(r) < r.be && r.r7 / r.s7 >= r.be, (a, b) => b.r7 - a.r7],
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
    const f = el('find'); if (!f) { return; } f.hidden = !S.I; if (!S.I) { put('wot', 'Ads that need a decision'); put('wos', ''); put('fl', ''); put('li', ''); put('de', ''); return; }
    const A = rows(S.a), bad = A.filter(FL.bad[1]), L = PN[S.p];
    put('wot', bad.length ? bad.filter(act).length + ' of ' + bad.length + ' ads that cost too much need a change' : 'No ad cost too much in this period');
    put('wos', 'Ads that spent ' + gb(least()) + ' or more in ' + L[1] + '.' + (bad.length ? ' Together these ' + bad.length + ' spent ' + gb(bad.reduce((s, r) => s + cur(r, S.p)[0], 0)) + '.' + (bad.some(r => !act(r)) ? (S.p === 'd7' ? ' The others had a weak week but paid over 30 days, or have no click ad.' : ' The others pay again now, have stopped spending, or have no click ad.') : '') : ''));
    put('fl', Object.keys(FL).map(k => btn('data-f="' + k + '"', FL[k][0] + ' (' + A.filter(FL[k][1]).length + ')', S.f === k && !S.q)).join(''));
    const q = S.q.toLowerCase().trim(), cf = CL.filter(c => c[0] === S.f)[0], Y = (q ? A.filter(r => (r.t + ' ' + r.id).toLowerCase().indexOf(q) >= 0) : cf ? A.filter(r => cls(r, S.p) === S.f) : A.filter(FL[S.f][1])).sort(q || cf ? all : FL[S.f][2]);
    if (!Y.some(r => r.id === S.id)) { S.id = Y[0] ? Y[0].id : ''; }
    put('li', (cf && !q ? '<p class="sb-sub" style="margin:0 0 4px!important">' + cf[1] + ', ' + Y.length + ' listing' + (Y.length === 1 ? '' : 's') + '</p>' : '') + (Y.slice(0, S.n).map(r => { const d = S.I.dec[r.id]; return '<button type="button" class="sb-it" data-id="' + r.id + '" aria-pressed="' + (r.id === S.id) + '">' + pic(r.img) + '<span><span class="sb-n">' + esc(r.t || r.id) + '</span><small>' + esc(an(r.a)) + ', spent ' + gb(cur(r, S.p)[0], 2) + '<br>' + (d ? 'You chose: <b>' + SG[d.choice] : 'Suggestion: <b>' + SG[advise(r, S.p).k]) + '</b></small></span><span class="sb-v"><span class="' + (low(r, rat(r, S.p)) ? 'sb-dn' : '') + '">' + gb(rat(r, S.p), 2) + '</span><small>' + (r.be ? 'needs ' + gb(r.be, 2) : r.bad ? 'cannot pay' : 'no cost') + '</small></span></button>'; }).join('') || '<p class="sb-sub">' + (S.f === 'dec' && !q ? 'Nothing decided yet. Press a choice on an ad and it is kept here.' : 'Nothing here for this choice.') + '</p>') + (Y.length > S.n ? btn('data-more="1"', 'Show more (' + (Y.length - S.n) + ')') : ''));
    const r = Y.filter(z => z.id === S.id)[0]; if (!r) { put('de', ''); return; }
    const a = advise(r, S.p), d = S.I.dec[r.id], ch = d && d.choice, bz = S.busy === r.id, e = early(r), w7 = r.s7 > .004 ? r.r7 / r.s7 : null, g = v => r.bad || (r.be && v !== null && v < r.be) ? 'g' : '';
    put('de', '<div class="sb-hd">' + pic(r.img) + '<div><h3>' + esc(r.t || r.id) + '</h3><p class="sb-sub" style="margin:0!important">' + esc(an(r.a)) + '. <a href="https://www.ebay.co.uk/itm/' + r.id + '" target="_blank" rel="noopener noreferrer">Open on eBay</a> \u00b7 <a href="#adtoolProduct/' + r.id + '">Product history</a></p></div></div>' +
      '<div class="sb-box"><b>' + a.h + '</b><p>' + a.t + '</p><div class="sb-act">' + Object.keys(ACT).map(k => btn('data-k="' + k + '" data-rec="' + (a.k === k ? 1 : 0) + '"' + (bz ? ' disabled' : ''), ACT[k], ch === k)).join('') + '</div><p class="sb-note">' + (bz ? 'Saving\u2026' : S.msg ? esc(S.msg) : ch ? 'Chosen on ' + dt(d.at) + (d.by ? ' by ' + esc(d.by) : '') + '. Press it again to take it off. Nothing on eBay was changed by this.' : 'The gold outline is the suggestion. Pressing a choice saves it and measures it for 7 days; it changes nothing on eBay.') + '</p></div>' + (d ? proof(d, r) : '') +
      '<div class="sb-duo"><div><h3>What \u00a31 of its ads brought back</h3>' + cols([['23 days before', e, g(e)], ['Last 7 days', w7, g(w7)]].concat(r.be ? [['Needs', r.be, 'm']] : []), r.be * 3 || 9) + '</div><div><h3>The figures</h3><div class="sb-ln"><span>Spent, 7 days</span><b>' + gb(r.s7, 2) + '</b><span>Sales from ads, 7 days</span><b>' + gb(r.r7, 2) + '</b><span>Spent, 30 days</span><b>' + gb(r.s30, 2) + '</b><span>Sales from ads, 30 days</span><b>' + gb(r.r30, 2) + '</b><span>All orders, 30 days</span><b>' + nf(r.o) + '</b>' + (a.pay ? '<span class="e">One click costs</span><b class="e">' + pn(a.pay) + '</b><span>One click can carry</span><b class="' + (a.can < a.pay ? 'sb-dn' : 'sb-up') + '">' + pn(a.can) + '</b>' : '') + '</div></div></div>');
  }

  /* ---- 5. week by week ---- */
  function trend() {
    const box = el('tr'), W = box ? box.clientWidth : 0; if (!W) { return; } const by = {}, t0 = end(), wk = S.g === 'w';
    for (const d of S.D.days) { if (d[1] <= t0 && (!S.a || d[0] === S.a)) { const k = wk ? mon(d[1]) : d[1], o = by[k] = by[k] || [0, 0, {}]; o[0] += d[2]; o[1] += d[3]; o[2][d[1]] = 1; } }
    const nd = k => Object.keys(by[k][2]).length, ks = Object.keys(by).sort().filter(k => !wk || nd(k) >= 5).slice(wk ? -13 : -60), be = S.I ? split(rows(S.a), 'd30').be : 0, v = ks.map(k => by[k][0] > .5 ? by[k][1] / by[k][0] : null), z = ks.map((k, i) => [k, v[i]]).filter(q => q[1] !== null);
    if (!z.length) { put('tt', 'No ads in this time'); put('ts', ''); put('tr', ''); put('tl', ''); return; }
    const l = 46, r = 8, H1 = 190, H2 = 96, gap = 26, H = H1 + gap + H2 + 26, bw = (W - l - r) / ks.length, mx = Math.min(12, Math.max(6, Math.ceil(Math.max.apply(null, z.map(q => q[1]))))), y = q => 14 + (mx - Math.min(mx, q)) / mx * (H1 - 14), ms = Math.max.apply(null, ks.map(k => by[k][0]).concat(1)), x = i => l + (i + .5) * bw, y0 = H1 + gap + H2, g = [];
    for (let q = 0; q <= mx; q += 2) { g.push('<line x1="' + l + '" x2="' + (W - r) + '" y1="' + y(q) + '" y2="' + y(q) + '" stroke="var(--gr)"/><text x="' + (l - 8) + '" y="' + (y(q) + 4) + '" text-anchor="end">\u00a3' + q + '</text>'); }
    const line = (q, t, d) => '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + y(q) + '" y2="' + y(q) + '" stroke="var(--t2)" stroke-width="1.5"' + (d ? ' stroke-dasharray="6 5"' : '') + '/><text class="k" x="' + (l + 6) + '" y="' + (y(q) + (d ? -6 : 17)) + '">' + t + '</text>', ev = Math.ceil(ks.length / Math.max(3, Math.floor((W - l) / (wk ? 64 : 58)))), w = Math.max(2, Math.min(bw * .72, 46)), sh = i => bw > 44 || (ks.length - 1 - i) % ev === 0;
    put('tr', '<svg height="' + H + '" role="img" aria-label="What one pound of ads brought back, and ad spend">' + g.join('') + (be ? line(be, 'Pays for itself ' + gb(be, 2)) : '') + line(TARGET, 'Your target ' + gb(TARGET), 1) + '<path d="' + v.map((q, i) => q === null ? '' : (i && v[i - 1] !== null ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(q).toFixed(1)).join('') + '" fill="none" stroke="var(--k)" stroke-width="2.5" stroke-linejoin="round"/>' + ks.map((k, i) => {
      const h = by[k][0] / ms * (H2 - 18), q = v[i], un = q !== null && be && q < be; return '<g data-sbt="' + (wk ? 'Week of ' : '') + dt(k) + '<br>\u00a31 brought back <b>' + (q === null ? 'no ads' : gb(q, 2)) + '</b><br>Spent ' + gb(by[k][0]) + '<br>Sales from ads ' + gb(by[k][1]) + '"><rect x="' + (x(i) - bw / 2) + '" y="0" width="' + bw + '" height="' + y0 + '" fill="transparent"/>' + (q === null ? '' : '<circle cx="' + x(i) + '" cy="' + y(q) + '" r="' + (wk ? 5 : 3) + '" fill="' + (un ? 'var(--g2)' : 'var(--k)') + '"/>') + (wk && q !== null && sh(i) ? '<text class="k" x="' + x(i) + '" y="' + (y(q) + (un || Math.abs(y(q) - 15 - y(TARGET)) < 10 ? 21 : -11)) + '" text-anchor="middle">' + gb(q, 2) + '</text>' : '') + '<rect x="' + (x(i) - w / 2) + '" y="' + (y0 - h) + '" width="' + w + '" height="' + Math.max(1, h) + '" rx="3" fill="var(--a)"/>' + (wk && sh(i) ? '<text x="' + x(i) + '" y="' + (y0 - h - 5) + '" text-anchor="middle">' + (by[k][0] >= 1000 ? gb(by[k][0] / 1000, 1) + 'k' : gb(by[k][0])) + '</text>' : '') + '</g>' + ((ks.length - 1 - i) % ev === 0 ? '<text x="' + Math.min(W - 24, x(i)) + '" y="' + (H - 6) + '" text-anchor="middle">' + dt(k) + '</text>' : '');
    }).join('') + '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + y0 + '" y2="' + y0 + '" stroke="var(--t3)"/></svg>');
    const un = wk ? 'week' : 'day', lo = be ? z.filter(q => q[1] < be).length : 0, la = z[z.length - 1], hi = z.reduce((a, b) => b[1] > a[1] ? b : a, z[0]);
    put('tt', !be ? 'What \u00a31 of ads brought back, ' + un + ' by ' + un : lo ? 'Ads failed to pay for themselves in ' + lo + ' of ' + z.length + ' ' + un + 's' : 'Ads paid for themselves every ' + un);
    put('ts', (hi === la ? 'The latest ' + un + ' is the best so far: ' + gb(la[1], 2) + '.' : 'Best ' + un + ': ' + (wk ? 'week of ' : '') + dt(hi[0]) + ', ' + gb(hi[1], 2) + '. Latest: ' + gb(la[1], 2) + '.') + (wk && nd(la[0]) < 7 ? ' The last week has ' + nd(la[0]) + ' days so far.' : ''));
    put('tl', '<span><i style="background:var(--k);height:3px;vertical-align:middle"></i>What \u00a31 of ads brought back</span>' + (lo ? '<span><i style="background:var(--g2);border-radius:7px"></i>Below the line it needs</span>' : '') + '<span><i style="background:var(--a)"></i>Ad spend</span>');
  }

  /* ---- 6. the accounts ---- */
  function accts() {
    if (!S.I) { put('at', 'Accounts'); put('acc', ''); wait('acc'); return; }
    const w = win(S.p), b = win(S.p, 1), R = S.A.map(a => [a, sum(w, a), sum(b, a), split(rows(a), S.p)]).filter(z => z[1].s > 5).sort((p, q) => q[1].s - p[1].s), x = v => Math.min(100, v / 9 * 100), bad = R.filter(z => z[3].be && ro(z[1]) < z[3].be), cl = R.filter(z => z[1].s > 100 && z[3].be).sort((p, q) => ro(p[1]) / p[3].be - ro(q[1]) / q[3].be)[0];
    put('at', !R.length ? 'No ads in this period' : bad.length ? bad.length + ' account' + (bad.length > 1 ? 's do' : ' does') + ' not pay for its ads' : 'Every account pays for its ads' + (cl ? '. ' + esc(an(cl[0])) + ' is closest to the line' : ''));
    put('acc', '<table><thead><tr><th>Account</th><th>What \u00a31 of ads brought back, \u00a30 to \u00a39</th><th>Now</th><th>Before</th><th>Needs</th><th>Spend</th><th>Spent too much</th></tr></thead><tbody>' + R.map(z => { const N = ro(z[1]), had = z[2].s > 0, Q = ro(z[2]), g = z[3], ok = !g.be || N >= g.be; return '<tr' + (S.a === z[0] ? ' class="tt"' : '') + '><td><button type="button" data-a="' + esc(z[0]) + '">' + esc(an(z[0])) + '</button></td><td><div class="ao-rg" data-sbt="Now <b>' + gb(N, 2) + '</b>, before ' + (had ? gb(Q, 2) : 'none') + (g.be ? ', needs ' + gb(g.be, 2) : '') + '">' + (had ? '<i class="b" style="left:' + x(Math.min(N, Q)) + '%;width:' + Math.abs(x(N) - x(Q)) + '%;background:' + (N < Q ? 'var(--g2)' : 'var(--k)') + '"></i><i class="o" style="left:' + x(Q) + '%"></i>' : '') + (g.be ? '<i class="n" style="left:' + x(g.be) + '%"></i>' : '') + '<i style="left:' + x(N) + '%;background:' + (ok ? 'var(--k)' : 'var(--g2)') + '"></i></div></td><td data-h="now"><b>' + gb(N, 2) + '</b></td><td data-h="before">' + (had ? gb(Q, 2) : 'none') + '</td><td data-h="needs">' + (g.be ? gb(g.be, 2) : 'no cost') + '</td><td data-h="spend">' + gb(z[1].s) + '</td><td data-h="too much">' + gb(g.over) + '</td></tr>'; }).join('') + '</tbody></table>');
  }

  /* ---- load and paint: the days first, then the listings, then the hours, so a busy database is asked one thing at a time ---- */
  const on = () => !!el('body');
  function all2() { boxes(); if (!S.D || !on()) { return; } el('body').hidden = false; hours(); top(); where(); work(); trend(); accts(); }
  function charts() { if (S.D && on() && !el('body').hidden) { hours(); top(); where(); trend(); } }
  function readHours() {
    const k = hkey(), w = win(S.p), c = S.H[k]; S.herr = ''; if (c && Date.now() - c.got < 900000) { hours(); return Promise.resolve(); } hours();
    return api('adsOne', { part: 'hours', from: w.f, to: w.t, account: S.a }).then(d => { d.got = Date.now(); S.H[k] = d; }).catch(e => { if (hkey() === k && !S.H[k]) { S.herr = (e && e.message) || 'The portal gave no answer.'; } }).then(() => { if (on() && hkey() === k) { hours(); } });
  }
  function readItems(fresh) {
    S.err = ''; return api('adsOne', { part: 'items', fresh: fresh ? 1 : undefined }).then(d => { d.X = (d.rows || []).map(X); d.dec = d.dec || {}; d.got = Date.now(); S.I = d; }).catch(e => { if (!S.I) { S.err = 'The listings did not load: ' + ((e && e.message) || 'no answer'); } }).then(() => { if (on()) { all2(); } });
  }
  function load(fresh) {
    return api('adsOne', { part: 'days', fresh: fresh ? 1 : undefined }).then(d => {
      const have = {}; d.days.forEach(x => { if (x[2] > 0) { have[x[0]] = 1; } }); d.got = Date.now(); S.D = d; S.A = ORDER.filter(a => have[a]).concat(Object.keys(have).filter(a => ORDER.indexOf(a) < 0).sort()); if (S.a && !have[S.a]) { S.a = ''; }
      if (!on()) { return; } all2(); const k = hkey(); readItems(fresh).then(() => { if (on()) { return readHours(); } }); return k;
    }).catch(e => { put('st', 'The figures did not load: ' + esc((e && e.message) || 'no answer') + ' ' + btn('data-again="d"', 'Try again')); });
  }
  function keep(fn) { const l = el('li'), y = l ? l.scrollTop : 0; fn(); const m = el('li'); if (m) { m.scrollTop = y; } }
  function choose(k) {
    const r = S.I && rows('').filter(x => x.id === S.id)[0]; if (!r || S.busy) { return; } const d0 = S.I.dec[r.id], ch = d0 && d0.choice === k ? '' : k; S.busy = r.id; S.msg = ''; keep(work);
    api('adsOneDecide', { item_id: r.id, choice: ch, account: r.a }).then(d => { if (d.dec) { S.I.dec[r.id] = d.dec; } else { delete S.I.dec[r.id]; } }).catch(e => { S.msg = 'Not saved: ' + ((e && e.message) || 'no answer'); }).then(() => { S.busy = ''; if (on()) { keep(work); } });
  }
  function click(e) {
    const b = e.target.closest ? e.target.closest('button,i[data-c]') : null; if (!b || b.disabled) { return; } const d = b.dataset, set = () => { S.n = 20; S.id = ''; S.msg = ''; };
    if (d.again) { if (d.again === 'd') { put('st', 'Reading the ad figures\u2026'); load(1); } else if (d.again === 'h') { S.herr = ''; readHours(); } else { S.err = ''; where(); accts(); readItems(); } }
    else if (!S.D) { return; }
    else if (d.p) { S.p = d.p; set(); all2(); readHours(); }
    else if (d.a !== undefined) { const tb = b.closest('table'); S.a = d.a; set(); all2(); readHours(); if (tb) { el('ac').scrollIntoView({ block: 'start' }); } }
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
    label: 'Advertising overview 1', hidden: true, icon: '<path d="M3 20h18"/><path d="M4 14l5-5 4 4 7-8"/>', roles: ['Management'], order: 62.1,
    render: function () {
      const sec = (t, s, b) => '<section class="sb-c"><h2 id="ao_' + t + '">\u2026</h2><p class="sb-sub" id="ao_' + s + '"></p>' + b + '</section>', dot = (c, t) => '<span><i style="' + c + ';border-radius:7px"></i>' + t + '</span>';
      return '<div class="hgroup enter d1"><h1>Advertising <span class="goldtext">overview 1</span></h1><button class="minibtn" id="ao_re" style="margin-left:auto">Refresh</button></div>' +
        '<div class="sb ao" id="ao_root"><div class="sb-ctl"><div class="sb-bx" id="ao_pe"></div><div class="sb-bx" id="ao_ac"></div></div><p class="sb-st" id="ao_st">Reading the ad figures\u2026</p><div id="ao_body" hidden>' +
        '<section class="sb-c"><h2 id="ao_ht">\u2026</h2><p class="sb-sub">Ad money of the hour, divided by all orders of that hour. The small figure is the number of orders.</p><div class="ao-sc" id="ao_hc"></div><p class="sb-note" id="ao_hn"></p></section>' +
        '<section class="sb-c sb-hero"><div><h2 id="ao_h1t"></h2><div class="sb-big" id="ao_big"></div><p class="sb-ch" id="ao_chg"></p><div class="ao-gg" id="ao_gg"></div><div class="sb-kp" id="ao_kp"></div><div class="sb-late" id="ao_tod"></div></div><div><h2 id="ao_wt"></h2><p class="sb-sub">Three things decide what an ad brings back.</p><div id="ao_why"></div></div></section>' +
        sec('wht', 'whs', '<div id="ao_whb"></div><div class="ao-cl" id="ao_whc"></div><div class="ao-wh" id="ao_wha"></div><details><summary>How a listing is placed</summary>Each listing has its own line: what \u00a31 of ads must bring back after product cost and eBay fees, the same figure as on Profit after ads. \u201cEarned well\u201d also reached the profit target of the company calculator. <span id="ao_whn"></span></details>') +
        '<section class="sb-c" id="ao_work"><h2 id="ao_wot">\u2026</h2><p class="sb-sub" id="ao_wos"></p><div class="sb-fi"><div class="sb-bx" id="ao_fl"></div><input class="sb-in" id="ao_find" type="search" placeholder="Find a product" aria-label="Find a product"></div><div class="sb-work" data-ph-after><div><div class="sb-list" id="ao_li"></div></div><div id="ao_de"></div></div></section>' +
        '<section class="sb-c"><div class="sb-row"><h2 id="ao_tt">\u2026</h2><div class="sb-bx" id="ao_gr">' + [['w', 'Weeks'], ['d', 'Days']].map(g => btn('data-g="' + g[0] + '"', g[1], S.g === g[0])).join('') + '</div></div><p class="sb-sub" id="ao_ts"></p><div id="ao_tr"></div><div class="sb-lg" id="ao_tl"></div></section>' +
        '<section class="sb-c"><h2 id="ao_at">\u2026</h2><p class="sb-sub">Press a name to see the whole page for that account.</p><div id="ao_acc"></div><div class="sb-lg">' + dot('background:var(--k)', 'This period, paying') + dot('background:var(--g2)', 'This period, not paying') + dot('border:2px solid var(--t3)', 'The days before') + '<span><i style="background:var(--t);width:2px"></i>Needed to pay for itself</span></div></section>' +
        '<details><summary>How these figures are made</summary><ul><li>Ad spend is before VAT, click ads and pay per sale together. Sales are the ones eBay credits to the ads.</li><li>The days end on the last day eBay has reported, usually yesterday from about 08:05.</li><li>\u201cSpent too much\u201d is the ad money above what the listing\u2019s own ad sales could carry. An ad that sold nothing counts in full.</li><li>From 00:01 to 07:01 the click ads are off. Money shown there is from the evening before and is estimated, so those hours are not compared.</li><li><a href="#adtoolOverview">The first Advertising overview is unchanged.</a></li></ul></details></div></div>';
    },
    init: function () {
      const r = el('root'); if (!r) { return; } r.onclick = click; r.addEventListener('mouseup', hist); tips();
      el('find').oninput = function () { S.q = this.value; S.n = 20; S.id = ''; if (S.I) { work(); } };
      el('re').onclick = () => { S.H = {}; put('st', 'Reading the ad figures again\u2026'); load(1); };
      let lw = 0; const ob = new ResizeObserver(() => { const w = r.clientWidth; if (w && w !== lw) { lw = w; charts(); } }); ob.observe(r);
      if (S.D && S.I && Date.now() - S.D.got < 300000) { S.q = ''; all2(); readHours(); } else { boxes(); load(); }
    }
  };
  window.M98M_ADS_ONE = { cls, split, advise, reasons, spread, X, ACT };   /* read by scripts/adsone-test.js */
})();

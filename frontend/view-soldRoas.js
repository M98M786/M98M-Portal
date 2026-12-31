/* view-soldRoas.js — owner, 31 Dec 2026: "the way ROAS shows here, show a performance-based ROAS too: every listing that sold,
 * on that day's own figures, what its ROAS is and what that is worth by its profitability; build its box here. And a page of
 * every listing that sold that day, with that day's ROAS beside it."
 *   window.SOLD_ROAS.mount(el, period, account) — the box on the Advertising overview, under the six tiles.
 *   VIEWS.soldRoas — the page: every listing that sold in the days picked.
 * One Engine answer (soldRoasBoard) feeds both. MANAGEMENT ONLY, like the graph (30 Dec): the Engine refuses everybody else
 * and this file draws nothing for them. It only draws; it changes no ad, price or campaign. */
(function () {
  'use strict';
  VIEW_CSS.push(
    '.sr-box{border:1px solid var(--gold-a);border-radius:13px;background:rgba(233,169,60,.09);padding:13px 16px;margin:0 0 14px;color:var(--text-2);font-size:12px}' +
    '.sr-top{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:9px}.sr-top b{color:var(--text);font-size:13.5px;font-weight:800}.sr-top span{font-size:11.5px;color:var(--text-3)}' +
    '.sr-top a{margin-left:auto;font-weight:800;color:var(--gold-a);text-decoration:none;font-size:12.5px}' +
    '.sr-big{display:flex;flex-wrap:wrap;gap:12px 28px}.sr-big>div{flex:0 1 auto;min-width:128px}' +
    '.sr-k{display:block;font-size:10.5px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.05em}' +
    '.sr-v{display:block;font-size:28px;font-weight:800;line-height:1.15;color:var(--text);font-variant-numeric:tabular-nums}.sr-d{display:block;font-size:11.5px;color:var(--text-2);line-height:1.4;max-width:230px}' +
    '.sr-ok{color:var(--ok)!important}.sr-warn{color:var(--warn)!important}.sr-bad{color:var(--bad)!important}' +
    '.sr-cnt{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;padding-top:11px;border-top:1px solid var(--gold-line)}' +
    '.sr-c{display:inline-flex;align-items:center;gap:7px;padding:6px 11px;border:1px solid var(--gold-line);border-radius:10px;background:var(--panel);color:var(--text-2);font:inherit;font-size:12px;font-weight:700;cursor:pointer}' +
    '.sr-c b{color:var(--text);font-size:14px;font-variant-numeric:tabular-nums}.sr-c i{width:8px;height:8px;border-radius:50%;background:var(--text-3);flex:0 0 auto}.sr-c i.ok{background:var(--ok)}.sr-c i.warn{background:var(--warn)}.sr-c i.bad{background:var(--bad)}' +
    '.sr-c.on{border-color:var(--gold-a);background:rgba(233,169,60,.14);color:var(--text)}.sr-c:hover{border-color:var(--gold-a)}' +
    '.sr-note{margin-top:9px;font-size:12px;color:var(--text-2);line-height:1.5}.sr-say{font-size:13.5px;color:var(--text)}' +
    '.sr-bar{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px;align-items:center}.sr-bar em{font-style:normal;font-size:11.5px;color:var(--text-3);font-weight:700}' +
    '.sr-q{padding:8px 11px;border:1px solid var(--gold-line);border-radius:10px;background:var(--panel);color:var(--text);font:inherit;font-size:12.5px;min-width:230px}' +
    '.sr-scroll{overflow-x:auto;border:1px solid var(--gold-line);border-radius:12px;background:var(--panel)}' +
    '.sr-t{width:100%;border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums;min-width:980px}' +
    '.sr-t th{text-align:right;font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:var(--text-3);padding:9px 10px;border-bottom:1px solid var(--gold-line);font-weight:800;white-space:nowrap}' +
    '.sr-t td{text-align:right;padding:9px 10px;border-bottom:1px solid var(--gold-line);color:var(--text);vertical-align:middle;white-space:nowrap}.sr-t th:first-child,.sr-t td:first-child{text-align:left;white-space:normal;min-width:300px}' +
    '.sr-t tr:last-child td{border-bottom:0}.sr-t td em{display:block;font-style:normal;font-size:11px;color:var(--text-3)}.sr-ro{font-size:18px;font-weight:800}' +
    '.sr-pill{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;border:1px solid var(--gold-line);font-size:11.5px;font-weight:800;color:var(--text);white-space:nowrap}' +
    '.sr-pill i{width:8px;height:8px;border-radius:50%;background:var(--text-3)}.sr-pill i.ok{background:var(--ok)}.sr-pill i.warn{background:var(--warn)}.sr-pill i.bad{background:var(--bad)}' +
    '.sr-g{margin-top:5px;padding:2px 9px;border-radius:999px;border:1px solid var(--gold-line);background:transparent;color:var(--text-2);font:inherit;font-size:11px;font-weight:700;cursor:pointer}.sr-g:hover{border-color:var(--gold-a);color:var(--text)}' +
    '.sr-rules{border:1px solid var(--gold-line);border-radius:11px;background:var(--panel);padding:8px 13px;margin-bottom:12px;font-size:12.5px;color:var(--text-2)}.sr-rules summary{cursor:pointer;font-weight:800;color:var(--text)}.sr-rules ul{margin:8px 0 2px;padding-left:18px;line-height:1.6}'
  );
  var GROUPS = [['below', 'Below break-even', 'bad'], ['mid', 'Above break-even, under target', 'warn'], ['good', 'At or above target', 'ok'], ['free', 'Sold without ad spend', ''], ['nocost', 'Cost missing', '']];
  var SORTS = [['worst', 'Biggest loss first'], ['best', 'Biggest profit first'], ['sold', 'Most sold first'], ['spend', 'Most ad spend first']];

  function can() { var u = (typeof STATE !== 'undefined' && STATE && STATE.user) || null; return !!(u && (u.role === 'Management' || u.super)); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function gbp(v) { if (v === null || v === undefined) { return '\u2014'; } var n = num(v); return (n < -0.004 ? '\u2212' : '') + '\u00a3' + Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function rx(v) { return v === null || v === undefined ? '\u2014' : Number(v).toFixed(2) + '\u00d7'; }
  function many(n, w) { return num(n) + ' ' + w + (num(n) === 1 ? '' : 's'); }
  function toneOf(g) { return g === 'below' ? 'bad' : g === 'mid' ? 'warn' : g === 'good' ? 'ok' : ''; }
  function ukTime(t) { var d = t ? new Date(t) : null; return d && !isNaN(d) ? d.toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' }) + ' UK' : ''; }
  function when(P) { return P ? (P.key === 'today' ? 'today' : P.key === 'yesterday' ? 'yesterday' : String(P.label || '').replace(/^./, function (c) { return c.toLowerCase(); })) : ''; }

  /* the figures: one drawing for the Overview's box and the head of the page. Everything is inside them (owner, 31 Dec): every
     ad with its 20% VAT, the ads on listings that sold nothing, and refunds */
  function figures(d) {
    var s = d.summary || {}, c = s.counts || {}, left = num(s.left);
    var one = function (k, v, cls, t) { return '<div><span class="sr-k">' + k + '</span><span class="sr-v' + (cls ? ' ' + cls : '') + '">' + v + '</span><span class="sr-d">' + t + '</span></div>'; };
    var h = '<div class="sr-big">';
    h += one('True ROAS', rx(s.roas), s.tone && s.tone !== 'none' ? 'sr-' + s.tone : '', gbp(s.ad_sales) + ' of ad sales \u00f7 ' + gbp(s.ad_cost) + ' of ads, 20% VAT in');
    h += one('Break-even ROAS', rx(s.breakeven), '', 'under this, the ads lose money');
    if (s.target !== null && s.target !== undefined) { h += one('Target ROAS', rx(s.target), '', 'keeps the calculator\u2019s target profit'); }
    h += one('True profit left', gbp(s.left), left < -0.004 ? 'sr-bad' : 'sr-ok', many(s.units, 'item') + ' sold; product cost, fees, VAT, refunds and every ad taken off');
    return h + '</div>';
  }
  function countBoxes(d, on, all) {
    var c = (d.summary || {}).counts || {};
    return (all ? '<button type="button" class="sr-c' + (on === '' ? ' on' : '') + '" data-sr-group="">Every listing sold <b>' + num(c.sold) + '</b></button>' : '') +
      GROUPS.map(function (g) { return '<button type="button" class="sr-c' + (on === g[0] ? ' on' : '') + '" data-sr-group="' + g[0] + '"><i class="' + g[2] + '"></i>' + g[1] + ' <b>' + num(c[g[0]]) + '</b></button>'; }).join('');
  }
  /* the real picture, in words */
  function noteLine(d) {
    var s = d.summary || {}, c = s.counts || {}, P = d.period || {}, so = P.includes_today ? ' so far' : '', t = [], left = num(s.left);
    if (s.roas === null || s.roas === undefined) { t.push(num(c.sold) ? 'No ad money was spent' + so + '.' : 'Nothing has sold and no ad money was spent' + so + '.'); }
    else {
      t.push('Every \u00a31 of ads, VAT included, brought back <b>' + gbp(s.roas) + '</b> in sales.');
      if (s.breakeven !== null && s.breakeven !== undefined) { t.push('It needs ' + gbp(s.breakeven) + ' to break even, so the ads <b class="sr-' + (s.roas < s.breakeven ? 'bad">are losing money' : 'ok">are paying for themselves') + '</b>' + (s.roas >= s.breakeven && s.tone === 'warn' ? ', but under target' : '') + '.'); }
    }
    if (num(c.sold) || num(s.ad_cost) > 0.004) { t.push('After every cost, ' + (left < -0.004 ? 'the loss is <b class="sr-bad">' + gbp(-left) + '</b>' : '<b class="sr-ok">' + gbp(left) + '</b> is left') + so + '.'); }
    if (num(c.nocost)) { t.push(many(c.nocost, 'sold listing') + (num(c.nocost) === 1 ? ' has' : ' have') + ' no cost on record: the ads are counted, the profit is not.'); }
    return '<div class="sr-note sr-say">' + t.join(' ') + '</div>';
  }

  /* ---------- the box on the Advertising overview ---------- */
  function boxHtml(d) {
    var P = d.period || {};
    return '<div class="sr-box"><div class="sr-top"><b>Profit-based ROAS</b><span>everything counted, ' + esc(when(P)) + (d.account && d.account !== 'all' ? ' \u00b7 ' + esc(d.account) : '') + ' \u00b7 read ' + esc(ukTime(d.at)) + ' \u00b7 Management only</span>' +
      '<a href="#soldRoas" data-sr-go="">See every listing sold \u2192</a></div>' + figures(d) + noteLine(d) + '<div class="sr-cnt">' + countBoxes(d, null, false) + '</div></div>';
  }
  /* the calculator reading can be an older copy with a new one being built behind it: ask once more, quietly, when it is */
  function oldCalc(d) { var t = d && d.calc_at ? Date.parse(d.calc_at) : 0; return !!t && Date.now() - t > 1200000; }
  var SEQ = 0, TRIES = 0, AGAIN = 0;
  function mount(el, period, account, quiet) {
    if (!el) { return; }
    if (!can()) { el.innerHTML = ''; return; }
    var my = ++SEQ, p = adtPeriodParams(period); p.limit = 0; if (account) { p.account = account; }
    if (!quiet) { el.innerHTML = '<div class="sr-box"><div class="sr-top" style="margin:0"><b>Profit-based ROAS</b><span>reading the listings that sold\u2026</span></div></div>'; }
    api('soldRoasBoard', p).then(function (d) {
      if (my !== SEQ || !document.body.contains(el)) { return; }
      el.innerHTML = boxHtml(d); TRIES = 0;
      if (oldCalc(d) && Date.now() - AGAIN > 300000) { AGAIN = Date.now(); setTimeout(function () { if (my === SEQ && document.body.contains(el)) { mount(el, period, account, true); } }, 20000); }
      var go = function (g) { return function (e) { if (e) { e.preventDefault(); } S.group = g; S.account = account || ''; S.q = ''; S.keepPick = true; adtPeriodSave('soldRoas', period || { key: 'today' }); location.hash = 'soldRoas'; }; };
      var a = el.querySelector('[data-sr-go]'); if (a) { a.onclick = go(''); }
      el.querySelectorAll('[data-sr-group]').forEach(function (b) { b.onclick = go(b.getAttribute('data-sr-group')); });
    })['catch'](function (e) {
      if (my !== SEQ || !document.body.contains(el) || el.querySelector('.sr-big')) { return; }   /* figures already on screen stay */
      var again = TRIES < 4 && !/^auth$/i.test(String(e && e.message));
      el.innerHTML = '<div class="sr-box"><div class="sr-top" style="margin:0"><b>Profit-based ROAS</b><span>' + (again ? 'still reading, it fills by itself in a moment\u2026' : 'could not be read: ' + esc((e && e.message) || 'no answer')) + '</span></div></div>';
      if (again) { TRIES++; setTimeout(function () { if (my === SEQ && document.body.contains(el)) { mount(el, period, account, true); } }, 8000); }
    });
  }
  window.SOLD_ROAS = { can: can, mount: mount };

  /* ---------- the page: every listing that sold ---------- */
  var S = { period: null, account: '', group: '', sort: 'worst', q: '', rows: [], d: null, seq: 0 };
  function load(more, quiet) {
    var my = ++S.seq, p = adtPeriodParams(S.period || { key: 'today' });
    p.group = S.group; p.sort = S.sort; p.limit = 50; if (S.q) { p.q = S.q; } if (S.account) { p.account = S.account; }
    p.offset = more ? S.rows.length : 0;
    if (quiet && S.rows.length > 50) { p.limit = Math.min(100, S.rows.length); }
    return api('soldRoasBoard', p).then(function (d) {
      if (my !== S.seq) { return; }
      S.d = d; S.rows = more ? S.rows.concat(d.rows || []) : (d.rows || []);
      adtPeriodEcho('srBar', d.period);
      paint();
      if (oldCalc(d) && !more && Date.now() - AGAIN > 300000) { AGAIN = Date.now(); setTimeout(function () { if (my === S.seq && $('srBody')) { load(false, true)['catch'](function () {}); } }, 20000); }
      if (d.period && d.period.includes_today) { adtPoll('srBody', 300000, function () { return load(false, true); }); } else { adtPollStop('srBody'); }
    })['catch'](function (e) {
      if (my !== S.seq) { return; }
      var b = $('srBody'); if (b && !quiet) { b.innerHTML = '<div class="card"><div class="bd">' + esc(/auth/i.test(String(e && e.message)) ? 'This page is open to Management only.' : 'The page could not be read: ' + ((e && e.message) || 'no answer')) + '</div></div>'; }
      throw e;
    });
  }
  function rowHtml(r) {
    var t = toneOf(r.group), cell = adtProductCell(r, { pag: false });
    return '<tr><td>' + cell + '</td><td>' + num(r.units) + '<em>' + many(r.orders, 'order') + '</em></td>' +
      '<td><span class="sr-ro' + (t && r.roas !== null ? ' sr-' + t : '') + '">' + rx(r.roas) + '</span><em>' + (r.roas === null ? 'no ad spend' : gbp(r.ad_sales) + ' \u00f7 ' + gbp(r.ad_cost)) + '</em></td>' +
      '<td>' + rx(r.breakeven) + '</td><td>' + rx(r.target) + '</td><td>' + rx(r.roas30) + '</td>' +
      '<td>' + (r.keep === null || r.keep === undefined ? '\u2014' : '<b' + (r.keep < -0.004 ? ' class="sr-bad"' : '') + '>' + gbp(r.keep) + '</b>') + '</td>' +
      '<td><span class="sr-pill"><i class="' + t + '"></i>' + esc(r.head || '') + '</span>' + (window.PAG && r.head !== 'Not live now' ? '<br><button type="button" class="sr-g" data-sr-graph="' + esc(r.item_id) + '">Open its graph</button>' : '') + '</td></tr>';
  }
  function paint() {
    var box = $('srBody'), d = S.d; if (!box || !d) { return; }
    var h = '<div class="sr-bar">' + [''].concat(d.accounts || []).map(function (a) { return '<button type="button" class="sr-c' + (S.account === a ? ' on' : '') + '" data-sr-acct="' + esc(a) + '">' + esc(a || 'Every account') + '</button>'; }).join('') + '</div>';
    h += '<div class="sr-box"><div class="sr-top"><b>Profit-based ROAS</b><span>everything counted, ' + esc(when(d.period)) + '</span></div>' + figures(d) + noteLine(d) + '</div>';
    h += '<div class="sr-bar">' + countBoxes(d, S.group, true) + '</div>';
    h += '<div class="sr-bar">' + SORTS.map(function (x) { return '<button type="button" class="sr-c' + (S.sort === x[0] ? ' on' : '') + '" data-sr-sort="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
      '<input class="sr-q" id="srQ" type="search" placeholder="Item id or part of a title, then Enter" value="' + esc(S.q) + '"></div>';
    if (S.rows.length) {
      var one = !d.period || num(d.period.days) <= 1;
      h += '<div class="sr-scroll"><table class="sr-t"><thead><tr><th>Listing</th><th>Sold</th><th>ROAS ' + (one ? 'that day' : 'those days') + ', VAT in</th><th>Break-even ROAS</th><th>Target ROAS</th><th>30 days, VAT in</th><th>True profit</th><th>Where it stands</th></tr></thead><tbody>' + S.rows.map(rowHtml).join('') + '</tbody></table></div>';
      h += '<div class="sr-note">Showing ' + S.rows.length + ' of ' + num(d.total) + '.</div>';
      if (S.rows.length < num(d.total)) { h += '<button type="button" class="sr-c" id="srMore">Show 50 more</button>'; }
    } else { h += '<div class="card"><div class="bd">' + (num(((d.summary || {}).counts || {}).sold) ? 'No listing is in this group.' : 'Nothing has sold in these days' + (d.period && d.period.includes_today ? ' yet' : '') + '.') + '</div></div>'; }
    /* a five-minute refresh must not take the search box away from somebody typing in it */
    var typing = document.activeElement && document.activeElement.id === 'srQ' ? document.activeElement.value : null;
    box.innerHTML = h;
    var st = $('srStamp'); if (st) { st.textContent = 'every listing that sold, with its own ROAS \u00b7 read ' + ukTime(d.at) + (d.period && d.period.includes_today ? ' \u00b7 today is still updating' : ''); }
    var on = function (sel, attr, key) { box.querySelectorAll('[' + sel + ']').forEach(function (b) { b.onclick = function () { S[key] = b.getAttribute(attr); go(); }; }); };
    on('data-sr-acct', 'data-sr-acct', 'account'); on('data-sr-group', 'data-sr-group', 'group'); on('data-sr-sort', 'data-sr-sort', 'sort');
    box.querySelectorAll('[data-sr-graph]').forEach(function (b) { b.onclick = function () { window.PAG.open(b.getAttribute('data-sr-graph')); }; });
    var q = $('srQ'); if (q) { if (typing !== null) { q.value = typing; q.focus(); } q.onkeydown = function (e) { if (e.key === 'Enter') { S.q = q.value.trim(); go(); } }; q.onsearch = function () { if (q.value.trim() !== S.q) { S.q = q.value.trim(); go(); } }; }
    var m = $('srMore'); if (m) { m.onclick = function () { load(true)['catch'](function () {}); }; }
  }
  function go() { load(false)['catch'](function () {}); }
  VIEWS.soldRoas = {
    label: 'Sold listings ROAS',
    icon: '<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/><circle cx="19" cy="6" r="1.6"/>',
    roles: ['Management'],
    order: 10.36,
    render: function () {
      return '<div class="hgroup enter d1"><h1>Sold listings <span class="goldtext">ROAS</span></h1><span class="sub" id="srStamp">reading the listings that sold</span></div>' +
        '<details class="sr-rules enter d2"><summary>Rules of this page</summary><ul>' +
        '<li>Management only for now. It is the same answer as the Profit-based ROAS box on the Advertising overview.</li>' +
        '<li>A listing is here when at least one item of it sold in the days picked, by any channel, counted by UK day from the order book. Cancelled orders are out.</li>' +
        '<li>ROAS = the sales eBay credits to its ads \u00f7 what those ads cost <b>with the 20% VAT eBay adds</b> (\u00a31 of ads is \u00a31.20), click ads and General together, in those days only. No ad spend shows a dash.</li>' +
        '<li>Break-even ROAS = the price buyers pay \u00f7 the profit for one order before ads, by the company calculator. Target ROAS is the same with the calculator\u2019s target taken off the profit first. Both use today\u2019s cost and the price paid over the last 30 days, also for past days.</li>' +
        '<li>Red is below break-even, amber is above break-even but under target, green is at or above target.</li>' +
        '<li>True profit = items sold \u00d7 profit before ads, less refunds, less the ads of those days with their VAT. A refund counts on the day of its sale, whenever it was paid; an item refunded in full and never bought from the supplier earns nothing. Every item sold counts, also those that came without an ad, so a listing can be below break-even on its ads and still keep money.</li>' +
        '<li>The calculator and Sales analysis claim the VAT on ads back from HMRC. Here it is a full cost, so profit reads lower here. The six tiles and the graph on Product history show ads without VAT.</li>' +
        '<li>The box counts every ad of those days, also on listings that sold nothing, against one break-even ROAS for the mix that sold. A sold listing with no cost on record: its ads are counted, its profit is not, and nothing is guessed.</li>' +
        '<li>One day is a small sample: the 30-day ROAS stands beside it, and \u201cOpen its graph\u201d shows the full reading of that listing.</li>' +
        '<li>Today moves all day and eBay credits some ad sales late. Nothing here changes an ad, a price or a campaign.</li></ul></details>' +
        '<div id="srBar"></div><div id="srBody" class="enter d2"><div class="spinner"></div></div>';
    },
    init: function () {
      if (!S.keepPick) { S.group = ''; S.q = ''; }
      S.keepPick = false; S.rows = []; S.d = null;
      S.period = adtPeriodBar('srBar', { page: 'soldRoas', def: 'today', onChange: function (v) { S.period = v; go(); } });
      go();
    }
  };
})();

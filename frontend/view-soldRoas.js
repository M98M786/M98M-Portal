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
    '.sr-up{appearance:none;border:1px solid var(--gold-a);border-radius:8px;background:rgba(233,169,60,.14);color:var(--gold-a);font:inherit;font-size:12px;font-weight:800;padding:6px 12px;cursor:pointer}.sr-up:disabled{opacity:.6;cursor:default}.sr-top .sr-up+a{margin-left:0}.sr-top .sr-up{margin-left:auto}' +
    '.sr-big{display:flex;flex-wrap:wrap;gap:12px 28px}.sr-big>div{flex:0 1 auto;min-width:128px}' +
    '.sr-k{display:block;font-size:10.5px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.05em}' +
    '.sr-v{display:block;font-size:28px;font-weight:800;line-height:1.15;color:var(--text);font-variant-numeric:tabular-nums}' +
    '.sr-ok{color:var(--ok)!important}.sr-warn{color:var(--warn)!important}.sr-bad{color:var(--bad)!important}' +
    '.sr-cnt{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;padding-top:11px;border-top:1px solid var(--gold-line)}' +
    '.sr-c{display:inline-flex;align-items:center;gap:7px;padding:6px 11px;border:1px solid var(--gold-line);border-radius:10px;background:var(--panel);color:var(--text-2);font:inherit;font-size:12px;font-weight:700;cursor:pointer}' +
    '.sr-c b{color:var(--text);font-size:14px;font-variant-numeric:tabular-nums}.sr-c i{width:8px;height:8px;border-radius:50%;background:var(--text-3);flex:0 0 auto}.sr-c i.ok{background:var(--ok)}.sr-c i.warn{background:var(--warn)}.sr-c i.bad{background:var(--bad)}' +
    '.sr-c.on{border-color:var(--gold-a);background:rgba(233,169,60,.14);color:var(--text)}.sr-c:hover{border-color:var(--gold-a)}' +
    '.sr-out{display:flex;flex-wrap:wrap;gap:5px 16px;margin-top:10px;font-size:12px;color:var(--text-2)}.sr-out b{color:var(--text);font-variant-numeric:tabular-nums}.sr-out i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px;box-sizing:border-box}' +
    '.sr-note{margin-top:9px;font-size:12px;color:var(--text-2);line-height:1.5}' +
    '.sr-pic{margin-top:12px;border:1px solid var(--gold-line);border-radius:11px;background:var(--panel)}.sr-pic>summary{cursor:pointer;padding:10px 14px;font-size:13px;font-weight:800;color:var(--text)}.sr-pic[open]>summary{border-bottom:1px solid var(--gold-line)}' +
    '.sr-pg{display:flex;flex-wrap:wrap;gap:16px 26px;padding:14px;align-items:flex-start}.sr-gr{flex:1 1 430px;min-width:0;max-width:780px}.sr-li{flex:1 1 330px;min-width:0;max-width:560px}' +
    '.sr-leg{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:6px;font-size:11.5px;color:var(--text-2)}.sr-leg b{color:var(--text)}.sr-leg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:-1px}.sr-leg i.ring{border:2px solid var(--text);width:6px;height:6px}.sr-none{padding:26px 0;color:var(--text-2)}' +
    '.sr-li h5{margin:14px 0 2px;font-size:10.5px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.05em}.sr-li h5:first-child{margin-top:0}.sr-l{display:flex;justify-content:space-between;gap:14px;padding:6px 0;border-bottom:1px solid var(--gold-line);font-size:12.5px;color:var(--text-2)}' +
    '.sr-l em{font-style:normal;font-size:11px;color:var(--text-3)}.sr-l b{color:var(--text);font-variant-numeric:tabular-nums;white-space:nowrap}.sr-l.sum span{color:var(--text);font-weight:800}.sr-l.sum b{font-size:14.5px}' +
    '.sr-days{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:12px 14px 0}.sr-days .sr-c{padding:5px 10px;font-size:11.5px}.sr-days em{font-style:normal;font-size:11.5px;color:var(--text-3);margin-left:4px}' +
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

  /* the figures: one drawing for the Overview's box and the head of the page. Figures only (owner, 31 Dec: "remove that
     explanation"); everything is inside them: every ad with its 20% VAT, the ads on listings that sold nothing, and refunds */
  function figures(d) {
    var s = d.summary || {}, left = num(s.left);
    var one = function (k, v, cls) { return '<div><span class="sr-k">' + k + '</span><span class="sr-v' + (cls ? ' ' + cls : '') + '">' + v + '</span></div>'; };
    return '<div class="sr-big">' + one('True ROAS', rx(s.roas), s.tone && s.tone !== 'none' ? 'sr-' + s.tone : '') + one('Break-even ROAS', rx(s.breakeven), '') +
      (s.target !== null && s.target !== undefined ? one('Target ROAS', rx(s.target), '') : '') + one('True profit left', gbp(s.left), left < -0.004 ? 'sr-bad' : 'sr-ok') + '</div>';
  }
  function countBoxes(d, on, all) {
    var c = (d.summary || {}).counts || {};
    return (all ? '<button type="button" class="sr-c' + (on === '' ? ' on' : '') + '" data-sr-group="">Every listing sold <b>' + num(c.sold) + '</b></button>' : '') +
      GROUPS.map(function (g) { return '<button type="button" class="sr-c' + (on === g[0] ? ' on' : '') + '" data-sr-group="' + g[0] + '"><i class="' + g[2] + '"></i>' + g[1] + ' <b>' + num(c[g[0]]) + '</b></button>'; }).join('');
  }
  /* THE FULL PICTURE (owner, 31 Dec: "a drop-down box with the graph and every cost, the whole picture"): one average item on the
     same graph as Profit after ads, and every cost in pounds beside it. Closed until pressed; a refresh leaves it as it was. */
  var OPEN = false;
  /* the days the picture can be asked for (owner, 31 Dec: "today, yesterday, 3, 4, 5, 6, 7 days, or 2, 3, 4 weeks"). A count of
     days is that many finished days ending yesterday, as on every other page; the dates stand beside the boxes */
  var DAYS = [['today', 'Today'], ['yesterday', 'Yesterday'], ['d3', '3 days'], ['d4', '4 days'], ['d5', '5 days'], ['d6', '6 days'], ['d7', '7 days'], ['d14', '2 weeks'], ['d21', '3 weeks'], ['d28', '4 weeks']];
  function dm(ymd) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(ymd || '')); return m ? Number(m[3]) + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m[2]) - 1] : ''; }
  function dayBoxes(P) {
    P = P || {};
    return '<div class="sr-days">' + DAYS.map(function (x) { return '<button type="button" class="sr-c' + (P.key === x[0] ? ' on' : '') + '" data-sr-day="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
      '<em>' + esc(P.from ? (P.from === P.to ? dm(P.from) : dm(P.from) + ' to ' + dm(P.to)) + (P.includes_today ? ', still filling' : '') : '') + '</em></div>';
  }
  function picture(d) {
    var s = d.summary || {}, p = s.pic, c = s.counts || {}; if (!p) { return ''; }
    var e = p.per, h = '', left = num(s.left);
    var share = function (v) { return num(p.sales) > 0.004 ? (num(v) / num(p.sales) * 100).toFixed(1) + '% of sales' : ''; };
    var row = function (l, sub, v, cls, sum) { return '<div class="sr-l' + (sum ? ' sum' : '') + '"><span>' + l + (sub ? ' <em>' + sub + '</em>' : '') + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</b></div>'; };
    var off = function (v) { return gbp(num(v) > 0.004 ? -num(v) : 0); }, tone = function (v) { return num(v) < -0.004 ? 'sr-bad' : 'sr-ok'; };
    if (e && window.PAG && window.PAG.svg) {
      var same = Math.abs(num(e.all) - num(e.sold)) < 0.005;
      h += window.PAG.svg({ p0: e.p0, target: e.target, nums: {}, words: { unit: 'item', all: 'All ads', sold: 'Ads on listings that sold' },
        marks: { all: { x: e.all, y: e.left }, sold: same ? null : { x: e.sold, y: num(e.p0) - num(e.sold) } } });
      h += '<div class="sr-leg"><span><i style="background:var(--text)"></i>One average item, falls \u00a31 for each \u00a31 of ads</span>' +
        (same ? '' : '<span><i style="background:#4F9CE8"></i>Ads on listings that sold: <b>' + gbp(e.sold) + '</b> an item</span>') +
        '<span><i class="ring"></i>All ads: <b>' + gbp(e.all) + '</b> an item, <b class="' + tone(e.left) + '">' + (num(e.left) < -0.004 ? 'loses ' : 'keeps ') + gbp(Math.abs(num(e.left))) + '</b></span></div>';
    } else { h += '<div class="sr-none">No item with a known cost has sold in these days, so there is no graph yet.</div>'; }
    var t = '<h5>What sold</h5>' + row('Sales', many(p.items, 'processed item') + ', what the buyers paid', gbp(p.sales)) + row('eBay fees with VAT', share(p.fees), off(p.fees)) + row('AliExpress cost paid', share(p.ali), off(p.ali)) +
      row('VAT to HMRC', share(p.hmrc), num(p.hmrc) >= 0 ? off(p.hmrc) : gbp(-num(p.hmrc))) + row('Profit before ads', share(s.before), gbp(s.before), '', true) + (num(s.refunds) > 0.004 ? row('Refunds', share(s.refunds), off(s.refunds)) : row('Refunds', 'none yet on these sales', gbp(0)));
    t += '<h5>The ads</h5>' + row('Click ads (CPC)', '', off(p.cpc)) + row('General ads', '', off(p.gen)) + row('20% VAT on the ads', '', off(s.ads_vat)) + row('All ads', share(s.ad_cost), off(s.ad_cost), '', true) +
      row('Part of it on listings with no processed order', many(s.idle_listings, 'listing'), off(p.idle_cost));
    t += '<h5>What is left</h5>' + row('True profit left', share(s.left), gbp(s.left), tone(left), true);
    if (e) { t += row('One item before ads', 'refunds off', gbp(e.p0)) + row('Ads for one item', '', off(e.all)) + row('One item after ads', '', gbp(e.left), tone(e.left)); }
    t += '<h5>ROAS</h5>' + row('Sales from ads', '', gbp(s.ad_sales)) + row('True ROAS', 'sales from ads \u00f7 all ads', rx(s.roas), s.tone && s.tone !== 'none' ? 'sr-' + s.tone : '') + row('Break-even ROAS', '', rx(s.breakeven)) + (s.target !== null && s.target !== undefined ? row('Target ROAS', '', rx(s.target)) : '');
    var f = s.firm || {}, items = num(f.cost_real) + num(f.cost_est), ords = num(f.fee_real) + num(f.fee_est);
    t += '<h5>Real, or still waiting</h5>' + row('On the AliExpress cost really paid', '', num(f.cost_real) + ' of ' + many(items, 'item')) +
      (num(f.cost_est) ? row('Bought, cost not typed yet', 'at the last price paid for that item', many(f.cost_est, 'item')) : '') +
      row('On the fee eBay really charged', '', num(f.fee_real) + ' of ' + many(ords, 'order')) +
      (num(f.fee_est) ? row('Fee not posted by eBay yet', 'at that listing\u2019s own fee share', many(f.fee_est, 'order')) : '') +
      (num(f.repl_n) ? row('Replacements bought', 'in the AliExpress cost', many(f.repl_n, 'item') + ' \u00b7 ' + gbp(f.repl_cost)) : '') +
      (num(f.dead_units) ? row('Bought, then cancelled', 'cost kept, no sale', many(f.dead_units, 'item') + ' \u00b7 ' + gbp(f.dead_cost)) : '') +
      (num(s.nocost_units) ? row('No paid cost on record anywhere', 'ads counted, profit not', many(s.nocost_units, 'item')) : '') +
      ((d.left_out || []).length ? row('Left out, sales and ads', 'their paid costs are not on record', esc(d.left_out.join(', '))) : '');
    return '<details class="sr-pic"' + (OPEN ? ' open' : '') + '><summary>The full picture</summary>' + dayBoxes(d.period) + '<div class="sr-pg"><div class="sr-gr">' + h + '</div><div class="sr-li">' + t + '</div></div></details>';
  }
  /* NOT PROCESSED, LEFT OUT (owner, 31 Dec: "tell me how many, and in the box why you did not pick them"). The dot is the row's
     own colour on the order sheet */
  var OUT = [['wait', 'Not bought yet', ''], ['nosheet', 'Not in the order sheet yet', ''], ['yellow', 'Cancelled, yellow in the sheet', '#ffff00'], ['orange', 'Cancelled, orange in the sheet', '#ff9900'], ['ebay', 'Cancelled on eBay, no colour in the sheet', ''], ['ask', 'Buyer asked to cancel', ''], ['refund', 'Refunded before it was bought', '']];
  function dot(c) { return '<i style="background:' + (c || 'transparent') + (c ? '' : ';border:1px solid var(--text-3)') + '"></i>'; }
  function outBox(d) {
    var o = (d.summary || {}).out; if (!o) { return ''; }
    var w = o.why_n || {}, h = OUT.filter(function (x) { return num(w[x[0]]); }).map(function (x) { return '<span>' + dot(x[2]) + x[1] + ' <b>' + num(w[x[0]]) + '</b></span>'; }).join('') +
      (num(o.repl_wait) ? '<span>' + dot('#ff69b4') + 'Replacement not bought yet, pink <b>' + num(o.repl_wait) + '</b></span>' : '');
    /* every count here is in ORDERS and adds up to the dispatch clock (owner, 31 Dec: "I have above 300, why fewer?") */
    var gone = num(o.gone), out = (d.left_out || []).join(' and ');
    return '<div class="sr-out"><b>' + many(o.came, 'order') + ' came</b><span>Bought, counted here <b>' + num(o.processed) + '</b></span><span>Not bought, left out <b>' + num(o.orders) + '</b></span>' +
      (num(o.left) ? '<span>' + esc(out) + ', left out <b>' + num(o.left) + '</b></span>' : '') + (gone ? '<span>Of these, cancelled on eBay <b>' + gone + '</b></span>' : '') + '</div>' +
      (h ? '<div class="sr-out"><b>Why not bought</b>' + h + '</div>' : '');
  }
  /* UPDATE NOW: the Engine reads eBay's new orders and the order sheets' costs at once, then the figures are drawn afresh.
     again = draws them, and is handed what to say beside the button */
  var UP = false, SAID = '';
  function upBtn() { return '<button type="button" class="sr-up" data-sr-up=""' + (UP ? ' disabled' : '') + '>' + (UP ? 'Updating\u2026' : 'Update now') + '</button>'; }
  function wireUp(el, again) {
    var b = el.querySelector('[data-sr-up]'); if (!b) { return; }
    b.onclick = function () {
      if (UP) { return; }
      UP = true; SAID = ''; b.disabled = true; b.textContent = 'Updating\u2026';
      api('soldRoasRefresh', {}).then(function (r) {
        var o = (r && r.orders) || {}, c = (r && r.costs) || {}, w = [];
        if (o.late || c.late) { w.push((o.late && c.late ? 'orders and costs are' : o.late ? 'orders are' : 'costs are') + ' still being read, press again in a minute'); }
        if ((o.bad || []).length) { w.push('eBay orders not read' + (o.bad.filter(Boolean).length ? ': ' + o.bad.filter(Boolean).join(', ') : '')); }
        if ((c.bad || []).length) { w.push('some order sheets not read'); }
        SAID = w.join(' \u00b7 ');
      }, function (e) { SAID = 'the update did not finish: ' + ((e && e.message) || 'no answer'); }).then(function () { UP = false; toast(SAID ? 'Profit-based ROAS: ' + SAID : 'Orders and costs read again. Figures updating\u2026'); again(); });
    };
  }
  /* said only when some item is NOT on its paid cost yet */
  function firmWords(d) { var f = (d.summary || {}).firm || {}, n = num(f.cost_real) + num(f.cost_est); return n && num(f.cost_est) ? num(f.cost_real) + ' of ' + many(n, 'item') + ' on the cost really paid' : ''; }
  function wirePicture(el, pick) {
    var x = el.querySelector('.sr-pic'); if (!x) { return; }
    x.addEventListener('toggle', function () { OPEN = x.open; });
    x.querySelectorAll('[data-sr-day]').forEach(function (b) { b.onclick = function () {
      x.querySelectorAll('[data-sr-day]').forEach(function (o) { o.classList.toggle('on', o === b); });
      OPEN = true; if (pick) { pick({ key: b.getAttribute('data-sr-day') }); }
    }; });
  }

  /* ---------- the box on the Advertising overview ---------- */
  function boxHtml(d) {
    var P = d.period || {};
    return '<div class="sr-box"><div class="sr-top"><b>Profit-based ROAS</b><span>everything counted, ' + esc(when(P)) + (d.account && d.account !== 'all' ? ' \u00b7 ' + esc(d.account) : '') + ' \u00b7 read ' + esc(ukTime(d.at)) + (firmWords(d) ? ' \u00b7 ' + esc(firmWords(d)) : '') + ' \u00b7 Management only</span>' +
      upBtn() + '<a href="#soldRoas" data-sr-go="">See every listing sold \u2192</a></div>' + figures(d) + '<div class="sr-cnt">' + countBoxes(d, null, false) + '</div>' + outBox(d) + picture(d) + '</div>';
  }
  /* the calculator reading can be an older copy with a new one being built behind it: ask once more, quietly, when it is */
  function oldCalc(d) { var t = d && d.calc_at ? Date.parse(d.calc_at) : 0; return !!t && Date.now() - t > 1200000; }
  var SEQ = 0, TRIES = 0, AGAIN = 0, PICK = null, PICK_BASE = '';
  function mount(el, period, account, quiet, fresh) {
    if (!el) { return; }
    if (!can()) { el.innerHTML = ''; return; }
    /* days picked inside the picture stand until the Overview's own days or account change */
    var base = JSON.stringify(adtPeriodParams(period)) + '|' + (account || '');
    if (PICK && PICK_BASE !== base) { PICK = null; }
    var bar = period; period = PICK || period;
    var my = ++SEQ, p = adtPeriodParams(period); p.limit = 0; if (account) { p.account = account; } if (fresh) { p._fresh = 1; }
    if (!quiet) { el.innerHTML = '<div class="sr-box"><div class="sr-top" style="margin:0"><b>Profit-based ROAS</b><span>reading the listings that sold\u2026</span></div></div>'; }
    api('soldRoasBoard', p).then(function (d) {
      if (my !== SEQ || !document.body.contains(el)) { return; }
      el.innerHTML = boxHtml(d); wirePicture(el, function (v) { PICK = v; PICK_BASE = base; mount(el, bar, account, true); }); wireUp(el, function () { if (document.body.contains(el)) { mount(el, bar, account, true, true); } }); TRIES = 0;
      if (oldCalc(d) && Date.now() - AGAIN > 300000) { AGAIN = Date.now(); setTimeout(function () { if (my === SEQ && document.body.contains(el)) { mount(el, bar, account, true); } }, 20000); }
      var go = function (g) { return function (e) { if (e) { e.preventDefault(); } S.group = g; S.account = account || ''; S.q = ''; S.keepPick = true; adtPeriodSave('soldRoas', period || { key: 'today' }); location.hash = 'soldRoas'; }; };
      var a = el.querySelector('[data-sr-go]'); if (a) { a.onclick = go(''); }
      el.querySelectorAll('[data-sr-group]').forEach(function (b) { b.onclick = go(b.getAttribute('data-sr-group')); });
    })['catch'](function (e) {
      if (my !== SEQ || !document.body.contains(el) || el.querySelector('.sr-big')) { return; }   /* figures already on screen stay */
      var again = TRIES < 4 && !/^auth$/i.test(String(e && e.message));
      el.innerHTML = '<div class="sr-box"><div class="sr-top" style="margin:0"><b>Profit-based ROAS</b><span>' + (again ? 'still reading, it fills by itself in a moment\u2026' : 'could not be read: ' + esc((e && e.message) || 'no answer')) + '</span></div></div>';
      if (again) { TRIES++; setTimeout(function () { if (my === SEQ && document.body.contains(el)) { mount(el, bar, account, true); } }, 8000); }
    });
  }
  window.SOLD_ROAS = { can: can, mount: mount };

  /* ---------- the page: every listing that sold ---------- */
  var S = { period: null, account: '', group: '', sort: 'worst', q: '', rows: [], d: null, seq: 0 };
  function load(more, quiet, fresh) {
    var my = ++S.seq, p = adtPeriodParams(S.period || { key: 'today' });
    p.group = S.group; p.sort = S.sort; p.limit = 50; if (S.q) { p.q = S.q; } if (S.account) { p.account = S.account; }
    p.offset = more ? S.rows.length : 0; if (fresh) { p._fresh = 1; }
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
    return '<tr><td>' + cell + '</td><td>' + num(r.units) + '<em>' + many(r.orders, 'order') + '</em>' + (num(r.out_units) ? '<em>+ ' + num(r.out_units) + ' not processed</em>' : '') + '</td>' +
      '<td><span class="sr-ro' + (t && r.roas !== null ? ' sr-' + t : '') + '">' + rx(r.roas) + '</span><em>' + (r.roas === null ? 'no ad spend' : gbp(r.ad_sales) + ' \u00f7 ' + gbp(r.ad_cost)) + '</em></td>' +
      '<td>' + rx(r.breakeven) + '</td><td>' + rx(r.target) + '</td><td>' + rx(r.roas30) + '</td>' +
      '<td>' + (r.keep === null || r.keep === undefined ? '\u2014' : '<b' + (r.keep < -0.004 ? ' class="sr-bad"' : '') + '>' + gbp(r.keep) + '</b>') +
      (num(r.cost_est) ? '<em>' + many(r.cost_est, 'item') + ' bought, cost not typed yet</em>' : '') + (num(r.nocost_units) ? '<em>' + many(r.nocost_units, 'item') + ' with no cost</em>' : '') + '</td>' +
      '<td><span class="sr-pill"><i class="' + t + '"></i>' + esc(r.head || '') + '</span>' + (window.PAG && r.live !== false ? '<br><button type="button" class="sr-g" data-sr-graph="' + esc(r.item_id) + '">Open its graph</button>' : '') + '</td></tr>';
  }
  function paint() {
    var box = $('srBody'), d = S.d; if (!box || !d) { return; }
    var h = '<div class="sr-bar">' + [''].concat(d.accounts || []).map(function (a) { return '<button type="button" class="sr-c' + (S.account === a ? ' on' : '') + '" data-sr-acct="' + esc(a) + '">' + esc(a || 'Every account') + '</button>'; }).join('') + '</div>';
    h += '<div class="sr-box"><div class="sr-top"><b>Profit-based ROAS</b><span>everything counted, ' + esc(when(d.period)) + ' \u00b7 read ' + esc(ukTime(d.at)) + (firmWords(d) ? ' \u00b7 ' + esc(firmWords(d)) : '') + '</span>' + upBtn() + '</div>' + figures(d) + outBox(d) + picture(d) + '</div>';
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
    box.innerHTML = h; wirePicture(box, function (v) { S.period = adtPeriodBar('srBar', { page: 'soldRoas', def: 'today', value: v, onChange: function (n) { S.period = n; go(); } }); adtPeriodSave('soldRoas', v); go(); }); wireUp(box, function () { if ($('srBody')) { load(false, true, true)['catch'](function () {}); } });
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
        '<li><b>Yaseen Bhai and Rabia Masood are left out</b>, their sales and their ads alike, until what they pay AliExpress is on record. So the ads here are a little under the Overview\u2019s six tiles, which count every account.</li>' +
        '<li>A listing is here when at least one order of it from the days picked was <b>processed</b>, that is bought on AliExpress, by any channel, counted by UK day from the order book.</li>' +
        '<li>An order that was not processed brings nothing in. It is counted beside the figures with its reason, read from the order sheet\u2019s colour and from eBay: <b>yellow</b> = the team cancelled it, <b>orange</b> = the system accepted the cancellation, <b>pink</b> = a replacement still to be bought (the row goes white once it is). Peach, light blue and green speak of tracking only. A yellow row that was bought all the same counts as processed.</li>' +
        '<li>A replacement that was bought is a second cost on its first order, on that order\u2019s day. An order bought and then cancelled keeps its AliExpress cost and has no sale.</li>' +
        '<li>ROAS = the sales eBay credits to its ads \u00f7 what those ads cost <b>with the 20% VAT eBay adds</b> (\u00a31 of ads is \u00a31.20), click ads and General together, in those days only. No ad spend shows a dash.</li>' +
        '<li>Every order stands on its own figures: what the buyer paid, the fee eBay really charged on it, and the AliExpress cost typed in the order book when it was bought. Profit before ads = 0.8 \u00d7 (sold \u2212 eBay fee \u2212 cost), the company calculator\u2019s sum.</li>' +
        '<li>An order that is bought but whose cost is not typed yet takes the last price paid for that same item, its own option first. A fee eBay has not posted yet (it posts within the hour) takes that listing\u2019s own fee share. Both are counted under <b>Real, or still waiting</b> in the full picture.</li>' +
        '<li>Break-even ROAS = the sales of those days \u00f7 their profit before ads. Target ROAS is the same with the calculator\u2019s target taken off the profit first.</li>' +
        '<li>Red is below break-even, amber is above break-even but under target, green is at or above target.</li>' +
        '<li>True profit = the profit before ads of every order, less refunds, less the ads of those days with their VAT. A refund counts on the day of its sale, whenever it was paid. Every processed item counts, also those that came without an ad, so a listing can be below break-even on its ads and still keep money.</li>' +
        '<li>The calculator and Sales analysis claim the VAT on ads back from HMRC. Here it is a full cost, so profit reads lower here. The six tiles and the graph on Product history show ads without VAT.</li>' +
        '<li>The box counts every ad of those days, also on listings with no processed order, so early in the day, before the buying is done, the profit reads low and climbs as orders are bought. It stands against one break-even ROAS for the mix that sold. An item with no paid cost on record anywhere: its ads are counted, its profit is not, and nothing is guessed.</li>' +
        '<li><b>The full picture</b> opens the graph and every cost. The graph is one average item of everything sold with a known cost: it starts at the profit before ads (refunds off) and falls \u00a31 for every \u00a31 of ads. The blue mark counts the ads of the listings with a processed order, the ring counts all ads. Sales, fees and AliExpress cost there are the orders\u2019 own. The boxes above the graph pick its days: a count of days is that many finished days ending yesterday.</li>' +
        '<li>One day is a small sample: the 30-day ROAS stands beside it, and \u201cOpen its graph\u201d shows the full reading of that listing.</li>' +
        '<li>Today moves all day: orders every 5 minutes, typed costs every 2, ad spend every 2 to 5, eBay\u2019s fees and refunds every hour. A finished day is firm once every order of it is bought; eBay credits some ad sales late and a refund can still come.</li>' +
        '<li>Nothing here changes an ad, a price or a campaign.</li></ul></details>' +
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

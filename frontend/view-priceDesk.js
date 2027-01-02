/* view-priceDesk.js — Price revision (31 Oct, Zaid's brief: "every single product running in the
 * system — calculate its profit the way the calculator does, identify what needs revising, give me
 * revise / don't revise / end per item, item-ID search with the AliExpress cost and the order link,
 * and tier the supplier's price moves 10p / 20p / 30p / 50p / £1 with a formal assessment").
 * Owner, same day, "two rules": a NEUTRAL view with no CPC at all — does the price itself meet the
 * minimum profit criterion (whether to run CPC is his call afterwards) — and a WITH-ADS view that
 * charges the last 14 days' advertising per unit. One engine read (priceRevisionBoard) judges every
 * ACTIVE listing both ways at the price buyers actually paid; priceItemDetail is the item-ID search;
 * a verdict goes to Apps Script's decisionAct (the listing task, exactly as Listing decisions raises
 * it) and is recorded by priceDecide, which also settles the item's open supplier alert. Roles:
 * Management, Ops Head, Pricing — per-unit profit sits on every row, so Team Lead stays out. */
(function () {
  'use strict';

  /* 10 Nov (owner): the desk is pinned into Husnain's portal — "make them properly working ... go
     with the privacy of calculation breakdown in profit in his portal". A Team Lead may work the
     desk: which listings to revise, what to list them at, what sold, which supplier costs moved.
     He is never sent an earning — the engine strips every one and sets spend_only, and prSpendOnly
     below takes the profit columns, the calculator chain and the profit sorts off the screen so the
     page reads as a complete page rather than one full of dashes. */
  var PR_ROLES = ['Management', 'Ops Head', 'Pricing', 'Team Lead'];
  function prSpendOnly() { return !!(PR.data && PR.data.spend_only); }
  var PR = { varOpen: null, data: null, acct: '', tab: 'revise', q: '', seg: 'all', sort: 'gap', dir: 1, supSort: 'verdict', supDir: 1, decSort: 'at', decDir: -1, showKept: false, onlySold: true, detail: null, mode: prLoadMode() };
  var PR_SEG = {
    raise: ['Raise price', 'bad'], ads_high: ['Ads too high', 'warn'], reduce: ['Room to reduce', 'gold'], on_target: ['On target', 'ok'],
    dormant: ['No sales · 14d', 'mute'], spending_no_sales: ['Spending, no sales', 'bad'], cost_missing: ['Cost missing', 'warn']
  };
  var PR_TIER = { critical: ['Critical alert', 'bad'], red: ['Red alert', 'bad'], serious: ['Serious risk', 'warn'], moderate: ['Moderate risk', 'gold'], low: ['Low risk', 'mute'], '': ['Under 10p', 'mute'] };
  var PR_VERDICT = { downgrade: ['Downgrade — change supplier', 'bad'], watch: ['Watch', 'warn'], continue: ['Continue', 'ok'] };
  /* 1 Nov (owner: "there are no options for sorting of numbers in price revision tab"): EVERY column
     on every table here sorts — click a header to sort by it, click it again to reverse. A blank
     ("—": no cost, no target, nothing sold) always sits at the bottom whichever way the arrow points,
     so an unjudgeable listing never heads the list. The chips above the table stay as one-click
     presets and light up when the sort matches one. */
  var PR_SEG_RANK = { raise: 0, ads_high: 1, spending_no_sales: 2, cost_missing: 3, reduce: 4, on_target: 5, dormant: 6 };
  var PR_TIER_RANK = { critical: 0, red: 1, serious: 2, moderate: 3, low: 4, '': 5 };
  var PR_VERDICT_RANK = { downgrade: 0, watch: 1, continue: 2 };
  var PR_SRC = { sheet: '', orders: 'cost from orders', 'orders 180d': 'cost from older orders', hunt: 'cost from the hunt', link: 'cost from the link' };

  VIEW_CSS.push(
    '.pr-tiles{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(138px,1fr));margin-bottom:14px}' +
    '.pr-t{border:1px solid var(--gold-line);border-radius:12px;padding:12px 14px;background:var(--panel-2)}' +
    '.pr-t .k{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800}' +
    '.pr-t b{display:block;font-size:22px;font-weight:800;margin-top:4px;font-variant-numeric:tabular-nums}' +
    '.pr-t .s{font-size:10.5px;color:var(--text-3);font-weight:700;margin-top:3px}' +
    '.pr-t.bad b{color:var(--bad)}.pr-t.ok b{color:var(--ok)}.pr-t.gold b{color:var(--gold-a)}.pr-t.warn b{color:var(--warn)}' +
    '.pr-mode{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}' +
    '.pr-modebtn{flex:1;min-width:240px;text-align:left;border:1px solid var(--gold-line);background:var(--panel-2);color:var(--text-2);border-radius:12px;padding:10px 14px;font:inherit;cursor:pointer}' +
    '.pr-modebtn b{display:block;font-size:13px;color:var(--text)}.pr-modebtn span{display:block;font-size:11px;font-weight:600;color:var(--text-3);margin-top:2px}' +
    '.pr-modebtn.on{border-color:var(--gold-a);box-shadow:inset 0 0 0 1px var(--gold-a)}.pr-modebtn.on b{color:var(--gold-a)}' +
    '.pr-tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}' +
    '.pr-chip{border:1px solid var(--gold-line);background:var(--panel);color:var(--text-2);border-radius:99px;padding:5px 12px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer}' +
    '.pr-chip.on{border-color:var(--gold-a);color:var(--gold-a)}.pr-chip b{font-variant-numeric:tabular-nums}' +
    '.pr-in{padding:8px 11px;border-radius:9px;border:1px solid var(--gold-line-hi);background:var(--panel);color:var(--text);font:inherit;font-weight:600;min-width:200px}' +
    '.pr-tag{display:inline-block;font-size:10px;font-weight:800;border-radius:99px;padding:1px 8px;margin:2px 3px 0 0;border:1px solid var(--gold-line);color:var(--text-2);white-space:nowrap}' +
    '.pr-tag.bad{border-color:rgba(240,96,90,.55);color:var(--bad)}.pr-tag.warn{border-color:rgba(255,159,67,.55);color:var(--warn)}' +
    '.pr-tag.ok{border-color:rgba(72,199,142,.5);color:var(--ok)}.pr-tag.gold{border-color:var(--gold-a);color:var(--gold-a)}.pr-tag.mute{color:var(--text-3)}' +
    /* 29 Nov (owner): the new-price suggestion in a box of its own colour, wherever the desk gives one */
    '.pr-newp{display:inline-block;margin-top:3px;padding:3px 9px;border-radius:8px;border:1px solid rgba(138,180,255,.6);background:rgba(138,180,255,.12);color:#9fc1ff;font-weight:800;font-size:11.5px;white-space:nowrap}' +
    '.pr-newp small{font-weight:600;color:#c9dbff;opacity:.85;margin-left:4px}.pr-newp.same{border-color:var(--gold-line);background:transparent;color:var(--text-2)}' +
    '.pr-tag.sale{border-color:rgba(155,106,230,.5);color:#9B6AE6}' +
    '.pr-tbl{width:100%;border-collapse:collapse;font-size:12px}.pr-tbl th{font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-3);font-weight:800;padding:7px 8px;text-align:right;border-bottom:1px solid var(--gold-line);white-space:nowrap}' +
    '.pr-tbl td{padding:8px;border-bottom:1px solid var(--gold-line);text-align:right;font-variant-numeric:tabular-nums;vertical-align:top;white-space:nowrap}' +
    '.pr-tbl th.l,.pr-tbl td.l{text-align:left}.pr-tbl td.w{white-space:normal}.pr-tbl tr.hot td{background:var(--bad-soft)}' +
    '.pr-tbl th.s{cursor:pointer;user-select:none}.pr-tbl th.s:hover{color:var(--text-2)}.pr-tbl th.s.on{color:var(--gold-a)}' +
    '.pr-ar{display:inline-block;width:9px;font-size:8px;margin-left:3px;vertical-align:1px}' +
    /* 29 Nov (owner): "make the inner page one with the outer page" — the table scrolls with the page */
    '.pr-scroll{overflow:visible}' +
    '.pr-t.click{cursor:pointer;transition:border-color .12s,transform .12s}.pr-t.click:hover{border-color:var(--gold-a);transform:translateY(-1px)}.pr-t.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.pf-t.click{cursor:pointer;transition:border-color .12s,transform .12s}.pf-t.click:hover{border-color:var(--gold-a);transform:translateY(-1px)}.pf-t.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}' +
    /* the Profit & ads tab fits the page: the four buttons stand in a column, cells sit closer, the verdict flags wrap */
    '#prProfit .pr-acts{display:flex;flex-direction:column;gap:4px;min-width:108px}#prProfit .pr-acts .minibtn{width:100%;text-align:center}' +
    '#prProfit .ir-tbl th,#prProfit .ir-tbl td{padding-left:5px;padding-right:5px}#prProfit .ir-tbl td .pf-flag{white-space:normal}' +
    '#prProfit .pr-item{max-width:300px}' +
    '.minibtn.pr-done{border-color:rgba(138,180,255,.75);color:#9fc1ff;background:rgba(138,180,255,.10)}.pr-tag.blue{border-color:rgba(138,180,255,.6);color:#9fc1ff}' +
    '.pr-item{display:flex;gap:9px;align-items:flex-start;min-width:260px;max-width:360px;white-space:normal}' +
    '.pr-item img{width:40px;height:40px;border-radius:8px;object-fit:cover;flex:none;background:var(--panel-2)}' +
    '.pr-item .t{font-weight:800;font-size:12.5px;line-height:1.3}.pr-item .t a{color:inherit}' +
    '.pr-item .m{font-size:10.5px;color:var(--text-3);font-weight:700;margin-top:2px;line-height:1.5}' +
    '.pr-item .m a{color:var(--gold-a);cursor:pointer;text-decoration:none}' +
    '.pr-neg{color:var(--bad);font-weight:800}.pr-pos{color:var(--ok);font-weight:800}.pr-sub{font-size:10px;color:var(--text-3);font-weight:700}' +
    '.pr-acts{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end}' +
    '.pr-acts .minibtn{padding:4px 9px;font-size:11px}' +
    '.pr-box{border:1px solid var(--gold-line-hi);border-radius:10px;padding:10px 12px;margin:6px 0 2px;background:var(--panel-2);text-align:left;white-space:normal}' +
    '.pr-box .f{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin-bottom:8px}' +
    '.pr-box label{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-3);font-weight:800;margin-bottom:3px}' +
    '.pr-box input,.pr-box textarea{width:100%;box-sizing:border-box;padding:7px 9px;border-radius:8px;border:1px solid var(--gold-line-hi);background:var(--panel);color:var(--text);font:inherit;font-weight:600}' +
    '.pr-box textarea{min-height:58px;resize:vertical}' +
    '.pr-alert{border:1px solid var(--gold-line);border-radius:12px;padding:12px 14px;margin-top:10px;background:var(--panel)}' +
    '.pr-alert.open{background:var(--bad-soft);border-color:rgba(240,96,90,.4)}.pr-alert.open.low,.pr-alert.open.moderate{background:var(--panel);border-color:var(--gold-line-hi)}' +
    '.pr-alert .h{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.pr-alert .h .t{font-weight:800;font-size:13px}.pr-alert .h .t a{color:inherit}' +
    '.pr-alert .nums{display:flex;gap:14px;flex-wrap:wrap;margin-top:7px;font-size:12px;font-weight:700}' +
    '.pr-alert .sug{margin-top:7px;font-size:12px;font-weight:700;color:var(--text-2)}.pr-alert .sug b{color:var(--gold-a)}' +
    '.pr-det{border:1px solid var(--gold-a);border-radius:14px;padding:14px 16px;margin-bottom:14px;background:var(--panel)}' +
    '.pr-det h2{font-size:15px;margin:0 0 4px}.pr-det h2 a{color:inherit}' +
    '.pr-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));margin-top:10px}' +
    '.pr-blk{border:1px solid var(--gold-line);border-radius:10px;padding:10px 12px;background:var(--panel-2)}' +
    '.pr-blk.on{border-color:var(--gold-a)}' +
    '.pr-blk h3{font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);margin:0 0 6px;font-weight:800}' +
    '.pr-blk .r{display:flex;justify-content:space-between;gap:10px;padding:3px 0;font-size:12px;font-weight:600}.pr-blk .r b{font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.pr-blk .r.tot{border-top:1px solid var(--gold-line);padding-top:5px;margin-top:3px;font-weight:800}.pr-blk .r.big b{color:var(--gold-a)}' +
    '.pr-blk .r em{font-style:normal;color:var(--text-3);font-size:10.5px;display:block}' +
    '.pr-blk a{color:var(--gold-a);word-break:break-all}' +
    '.pr-note{font-size:11px;color:var(--text-3);font-weight:600;margin-top:8px;line-height:1.55}'
  );

  function prS(v) { return String(v == null ? '' : v); }
  function prN(v) { return Number(v) || 0; }
  function prM(v) {
    if (v === null || v === undefined || v === '') { return '—'; }
    var n = Number(v) || 0;
    return (n < 0 ? '-£' : '£') + Math.abs(n).toFixed(2);
  }
  function prTone(v) { if (v === null || v === undefined || v === '') { return ''; } return Number(v) < 0 ? 'pr-neg' : Number(v) > 0 ? 'pr-pos' : ''; }
  function prP(v) { var p = Math.round(prN(v) * 100); return (p > 0 ? '+' : '') + p + 'p'; }
  function prTag(def, key) { var d = def[key] || [key, 'mute']; return '<span class="pr-tag ' + d[1] + '">' + esc(d[0]) + '</span>'; }
  function prWhen(iso) { return esc(fmtPkt(iso, true) || prS(iso).slice(0, 16) || '—'); }
  function prMe() { return STATE.user ? prS(STATE.user.email) : ''; }
  function prCan() { return !!(PR.data && PR.data.can_act); }
  /* 1 Dec (owner): "neither neutral nor the last 14 days is any use to me for deciding a revision —
     I need the default-CPC calculation in front of me so I can revise straight away." A third
     reading of the whole desk: every listing judged carrying a flat advertising cost a unit (the
     engine's ad_default, £2), the same reading the By-variation table already uses. It is what the page
     opens on when nobody has chosen otherwise, because it is the one a revision is decided from. */
  var PR_MODES = { neutral: 'n_', ads: 'a_', 'default': 'd_' };
  function prLoadMode() { try { var v = localStorage.getItem('m98m_price_mode'); return PR_MODES[v] ? v : 'default'; } catch (e) { return 'default'; } }
  function prSetMode(m) { PR.mode = PR_MODES[m] ? m : 'default'; try { localStorage.setItem('m98m_price_mode', PR.mode); } catch (e) { /* private window */ } prPaint(); if (PR.detail) { prPaintDetail(); } }
  function prAdDefault() { return Number(PR.data && PR.data.ad_default) || 0; }
  function prPfx() { return PR_MODES[PR.mode] || 'n_'; }
  /* the column that shows the other reading beside the one in force: against the default it is the
     neutral figure, so the gap the advertising opens is visible on the row */
  function prOtherPfx() { return PR.mode === 'ads' ? 'n_' : PR.mode === 'default' ? 'n_' : 'a_'; }
  function F(r, k) { return r[prPfx() + k]; }
  function prModeLabel(short) {
    if (PR.mode === 'ads') { return short ? 'after 14-day ads' : 'with ads · last 14 days'; }
    if (PR.mode === 'default') { var a = prAdDefault(); return short ? ('carrying ' + prM(a) + ' ads') : ('carrying ' + prM(a) + ' of ads a unit'); }
    return short ? 'neutral' : 'neutral · no ads';
  }
  function prSupHtml(s) {
    s = prS(s).trim();
    if (!s) { return ''; }
    if (/^https?:\/\//i.test(s)) { return '<a href="' + esc(s) + '" target="_blank" rel="noopener noreferrer" title="' + esc(s) + '">supplier link</a>'; }
    return esc(s.slice(0, 28));
  }

  VIEWS.priceDesk = {
    label: 'Price revision',
    icon: '<path d="M12 3v18"/><path d="M17 7H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6"/>',
    roles: PR_ROLES,
    order: 12.5,
    prefetch: function () { return api('priceRevisionBoard', {}); },
    render: function () {
      return '<div class="hgroup enter d1"><h1>Price <span class="goldtext">revision</span></h1>' +
          '<span class="sub">every live listing judged by the Order earning calculator — neutral (no ads) and after the last 14 days\' ads — what it must sell at, which supplier costs are moving, and what was decided</span>' +
          '<span style="margin-left:auto;display:flex;gap:6px;align-items:center;flex-wrap:wrap">' +
          '<input class="pr-in" id="prQ" placeholder="Item ID → full card · or search titles" value="' + esc(PR.q) + '">' +
          '<button class="minibtn" id="prLookup">Look up</button>' +
          '<select id="prAcct" class="minibtn" style="padding:6px 8px"><option value="">All accounts</option></select>' +
          '<button class="minibtn" id="prRefresh">Refresh</button></span></div>' +
        '<div id="prDetail"></div>' +
        '<div id="prMode" class="enter d1"></div>' +
        '<div id="prTiles" class="enter d1"></div>' +
        '<div class="card enter d2"><div class="bd" id="prBody"><div class="spinner"></div></div></div>';
    },
    init: function () {
      var sa = $('prAcct');
      if (sa) { fillAccountSelect(sa, PR.acct, function () { PR.acct = sa.value; PR.data = null; prLoad(); }); }
      $('prRefresh').onclick = function () { PR.data = null; prLoad(); };
      var q = $('prQ');
      var go = function () {
        var v = prS(q.value).trim();
        if (/^\d{9,14}$/.test(v)) { prLookup(v); return; }
        PR.q = v; prPaint();
      };
      q.oninput = function () { var v = prS(this.value).trim(); if (!/^\d{9,14}$/.test(v)) { PR.q = v; prPaint(); } };
      q.onkeydown = function (ev) { if (ev.key === 'Enter') { go(); } };
      $('prLookup').onclick = go;
      prLoad();
    }
  };

  function prLoad(quiet) {
    /* the profitability counts ride with every desk load, for the second row of boxes and the tab's count */
    if (window.PROFIT_BOARD) { window.PROFIT_BOARD.load(PR.acct || '').then(function (d) { PR.pfCounts = (d && d.counts) || null; prTilesPf(); prTilesSync(); var ch = document.querySelector('[data-pr-tab="profit"] b'); if (ch && PR.pfCounts) ch.textContent = prN(PR.pfCounts.items); })['catch'](function () {}); }
    var box = $('prBody');
    if (!box) { return; }
    if (!PR.data && !quiet) { box.innerHTML = '<div class="spinner"></div>'; }
    api('priceRevisionBoard', PR.acct ? { account: PR.acct } : {}).then(function (d) {
      PR.data = d || {};
      /* the board opens sorted by the gap to target; with no earnings on it there is no gap, so it
         opens on what sells instead */
      if (prSpendOnly() && (PR.sort === 'gap' || PR.sort === 'short' || PR.sort === 'actual')) { PR.sort = 'units30'; PR.dir = -1; }
      prPaint();
    })
      .catch(function (e) { if (!quiet) { box.innerHTML = '<div class="empty">The desk did not answer — ' + esc(e.message) + '</div>'; } });
  }

  /* ---------- mode switch + tiles ---------- */
  function prModeBar() {
    setHTML('prMode', '<div class="pr-mode">' +
      '<button class="pr-modebtn' + (PR.mode === 'neutral' ? ' on' : '') + '" data-pr-mode="neutral"><b>Neutral · no ads</b><span>no advertising cost at all — does the price itself meet the minimum profit? Whether to run CPC on it is decided after.</span></button>' +
      '<button class="pr-modebtn' + (PR.mode === 'ads' ? ' on' : '') + '" data-pr-mode="ads"><b>With ads · last 14 days</b><span>the last 14 days\' CPC (incl VAT) and General spend charged per unit sold in those 14 days.</span></button>' +
      '<button class="pr-modebtn' + (PR.mode === 'default' ? ' on' : '') + '" data-pr-mode="default"><b>Default ads · ' + prM(prAdDefault()) + ' a unit</b><span>every listing charged a flat ' + prM(prAdDefault()) + ' of advertising a unit, whatever it actually spent — the reading a revision is decided from.</span></button></div>');
    var box = $('prMode');
    if (box) { box.querySelectorAll('[data-pr-mode]').forEach(function (b) { b.onclick = function () { prSetMode(this.getAttribute('data-pr-mode')); }; }); }
  }
  function prTiles() {
    var d = PR.data, c = d.counts || {}, m = (PR.mode === 'ads' ? c.ads : PR.mode === 'default' ? c['default'] : c.neutral) || {}, bt = c.alerts_by_tier || {}, cs = c.cost_sources || {};
    var tierLine = ['critical', 'red', 'serious', 'moderate', 'low'].filter(function (k) { return bt[k]; })
      .map(function (k) { return bt[k] + ' ' + PR_TIER[k][0].toLowerCase(); }).join(' · ');
    var srcLine = ['orders', 'orders 180d', 'hunt', 'link'].filter(function (k) { return cs[k]; }).map(function (k) { return cs[k] + ' from ' + (k === 'orders 180d' ? 'older orders' : k === 'link' ? 'the link' : k === 'hunt' ? 'the hunt' : 'orders'); }).join(' · ');
    var h = '<div class="pr-tiles">' +
      '<div class="pr-t"><span class="k">Live listings</span><b>' + prN(c.items) + '</b><span class="s">' + prN(c.selling_30d) + ' sold in 30 days · ' + prN(c.selling_14d) + ' in 14</span></div>';
    if (PR.mode === 'ads') {
      h += '<div class="pr-t bad"><span class="k">Raise price</span><b>' + prN(m.raise) + '</b><span class="s">under target after ads, CPC under £2 a unit</span></div>' +
        '<div class="pr-t warn"><span class="k">Ads too high</span><b>' + prN(m.ads_high) + '</b><span class="s">CPC £2+ a unit, under target</span></div>' +
        '<div class="pr-t bad"><span class="k">Losing money after ads</span><b>' + prN(m.loss) + '</b><span class="s">14-day ads per unit take it below zero</span></div>' +
        '<div class="pr-t bad"><span class="k">Spending, no sales</span><b>' + prN(m.spending_no_sales) + '</b><span class="s">ads in 14 days, nothing sold</span></div>';
    } else if (PR.mode === 'default') {
      h += '<div class="pr-t bad"><span class="k">Revise the price</span><b>' + prN(m.raise) + '</b><span class="s">' + prN(m.raise_sold) + ' of them sold in 30 days · under target once they carry ' + prM(prAdDefault()) + ' of ads</span></div>' +
        '<div class="pr-t bad"><span class="k">Losing money</span><b>' + prN(m.loss) + '</b><span class="s">below zero once the ads are carried</span></div>' +
        '<div class="pr-t gold"><span class="k">Room to reduce</span><b>' + prN(m.reduce) + '</b><span class="s">£1+ above tier and 20%+ margin, ads included</span></div>';
    } else {
      h += '<div class="pr-t bad"><span class="k">Below minimum profit</span><b>' + prN(m.raise) + '</b><span class="s">' + prN(m.raise_sold) + ' of them sold in 30 days</span></div>' +
        '<div class="pr-t bad"><span class="k">Losing money</span><b>' + prN(m.loss) + '</b><span class="s">below zero before any advertising</span></div>' +
        '<div class="pr-t gold"><span class="k">Room to reduce</span><b>' + prN(m.reduce) + '</b><span class="s">£1+ above tier and 20%+ margin</span></div>';
    }
    h += '<div class="pr-t ok"><span class="k">On target</span><b>' + prN(m.on_target) + '</b><span class="s">' + (PR.mode === 'ads' ? prN(m.reduce) + ' with room to reduce' : 'within 5p or above') + '</span></div>' +
      '<div class="pr-t warn"><span class="k">Cost missing</span><b>' + prN(c.cost_missing) + '</b><span class="s">' + (srcLine ? 'filled: ' + esc(srcLine) : 'no Ali cost anywhere — cannot judge') + '</span></div>' +
      '<div class="pr-t' + (prN(c.alerts_open) ? ' bad' : '') + '"><span class="k">Supplier cost alerts</span><b>' + prN(c.alerts_open) + '</b><span class="s">' + esc(tierLine || 'nothing open') + '</span></div>' +
      '<div class="pr-t' + (prN(c.suppliers_downgrade) ? ' bad' : prN(c.suppliers_watch) ? ' warn' : '') + '"><span class="k">Suppliers</span><b>' + prN(c.suppliers_downgrade) + ' <span style="font-size:13px">downgrade</span></b><span class="s">' + prN(c.suppliers_watch) + ' to watch · ' + prN(c.suppliers) + ' assessed</span></div>' +
      (prSpendOnly() ? '' : '<div class="pr-t gold"><span class="k">Short of target · month</span><b>' + prM(m.gap_month) + '</b><span class="s">' + esc(prModeLabel(true)) + ', at today\'s volume</span></div>') +
    '</div>';
    setHTML('prTiles', h);
    /* 29 Nov (owner): "make these boxes interactive: a click produces their respective data" — every
       box is a button to the tab and the chip that hold exactly its listings */
    var GO = { 'live listings': ['all', 'all'], 'raise price': ['revise', 'all'], 'below minimum profit': ['revise', 'all'], 'ads too high': ['all', 'ads_high'], 'losing money after ads': ['all', 'loss'], 'losing money': ['all', 'loss'], 'spending, no sales': ['all', 'spending_no_sales'], 'room to reduce': ['all', 'reduce'], 'on target': ['all', 'on_target'], 'cost missing': ['all', 'cost_missing'], 'supplier cost alerts': ['alerts', 'all'], 'suppliers': ['suppliers', 'all'], 'short of target \u00b7 month': ['revise', 'all'] };
    Array.prototype.forEach.call(document.querySelectorAll('#prTiles .pr-t'), function (t) {
      var k = String((t.querySelector('.k') || {}).textContent || '').trim().toLowerCase(), go = GO[k];
      if (!go) return;
      t.classList.add('click'); t.setAttribute('data-pr-go', go[0] + '|' + go[1]); t.title = 'show these listings below';
      t.onclick = function () {
        PR.tab = go[0]; PR.seg = go[1]; prPaint();
        var b = document.querySelector('[data-pr-tab]'); if (b) { try { b.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
      };
    });
    prTilesPf();
    prTilesSync();
  }
  /* 29 Nov (owner): the profitability page's own boxes, as a second row under the desk's, each a button
     to the Profit & ads tab on its own chip. "Active items" is the desk's Live listings and is not repeated. */
  function prTilesPf() {
    var host = $('prTiles'); if (!host) return;
    var old = host.querySelector('.pr-tiles-pf'); if (old) old.parentNode.removeChild(old);
    var c = PR.pfCounts; if (!c) return;
    var T = [['revise', 'Need a price revision', c.revise, 'bad', 'profit under \u00a31 a unit or CPC over \u00a32.10 a unit, 7 days'], ['loss', 'Loss after ads \u00b7 7 days', c.loss_7d, 'bad', 'the ads take it below zero'], ['sale', 'In a sale event', c.in_sale, 'gold', 'with the margin after the sale'],
      ['cpc', 'On CPC campaigns', c.cpc_items, '', 'cost-per-click ads'], ['selling', 'Selling \u00b7 7 days', c.selling_7d, 'ok', 'sold at least once'], ['rises', 'Open cost rises', c.cost_rises, c.cost_rises ? 'bad' : '', 'supplier cost rose']];
    var h = '<div class="pf-tiles pr-tiles-pf" style="margin-top:10px">' + T.map(function (t) {
      var on = PR.tab === 'profit' && (PR.pfOnly || 'all') === t[0];
      return '<div class="pf-t click' + (t[3] ? ' ' + t[3] : '') + (on ? ' on' : '') + '" data-pr-pf="' + t[0] + '" title="' + esc(t[4]) + ' \u00b7 click to show them"><span class="k">' + esc(t[1]) + '</span><b>' + prN(t[2]) + '</b></div>';
    }).join('') + '</div>';
    host.insertAdjacentHTML('beforeend', h);
    Array.prototype.forEach.call(host.querySelectorAll('[data-pr-pf]'), function (t) {
      t.onclick = function () { PR.tab = 'profit'; PR.pfOnly = this.getAttribute('data-pr-pf'); prPaint(); var b = document.querySelector('[data-pr-tab]'); if (b) { try { b.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} } };
    });
  }
  /* the box whose list is showing is lit */
  function prTilesSync() {
    Array.prototype.forEach.call(document.querySelectorAll('#prTiles .pr-t[data-pr-go]'), function (t) {
      var p = String(t.getAttribute('data-pr-go') || '').split('|');
      t.classList.toggle('on', PR.tab === p[0] && (p[0] !== 'all' || PR.seg === p[1]));
    });
    Array.prototype.forEach.call(document.querySelectorAll('#prTiles [data-pr-pf]'), function (t) {
      t.classList.toggle('on', PR.tab === 'profit' && (PR.pfOnly || 'all') === t.getAttribute('data-pr-pf'));
    });
  }

  /* ---------- the shared listing cell + verdict ---------- */
  function prItemCell(r) {
    var cmp = r.campaign, dec = r.decision;
    return '<div class="pr-item">' + (r.image ? '<img src="' + esc(prS(r.image)).replace(/"/g, '&quot;') + '" alt="" loading="lazy">' : '') +
      '<div><div class="t"><a href="https://www.ebay.co.uk/itm/' + esc(prS(r.item_id)) + '" target="_blank" rel="noopener noreferrer">' + esc(prS(r.title).slice(0, 80) || prS(r.item_id)) + '</a></div>' +
      '<div class="m"><a data-pr-open="' + esc(prS(r.item_id)) + '" class="mono" title="open the full card">' + esc(prS(r.item_id)) + '</a> · ' + esc(prS(r.account)) +
      (window.PAG ? window.PAG.chip(r.item_id) : '') +
      (r.supplier ? ' · ' + prSupHtml(r.supplier) : '') +
      (r.band ? ' · ' + esc(prS(r.band).replace(/\s*\(.*\)$/, '').slice(0, 30)) + ' ' + prN(r.band_rate) + '%' + (r.band_source === 'unmatched' || r.band_source === 'none' ? ' (assumed)' : '') : '') +
      (cmp ? ' · ' + esc(prS(cmp.name).slice(0, 26)) + (cmp.is_cpc ? ' · CPC' : ' · general') : ' · no campaign') + '</div>' +
      /* 29 Nov (owner): "along with the title, for all listings, their new estimated price" — the card's
         own New list price figure (the list price scaled by the ratio that clears both targets), on
         every row; a row already on target says its present price needs no change */
      prNewListLine(r) +
      '<div style="margin:5px 0 3px">' + adtHistBtn(r.item_id) + '</div>' +
      '<div>' + (F(r, 'loss') ? '<span class="pr-tag bad">LOSING MONEY</span>' : '') +
      (r.sale ? '<span class="pr-tag sale" title="' + esc(prS(r.sale.name)) + '">sale ' + esc(prS(r.sale.discount) || prS(r.sale.type)) + '</span>' : '') +
      (r.cost_changes_30d ? '<span class="pr-tag ' + (r.cost_drift_30d > 0 ? 'warn' : 'mute') + '">cost moved ' + r.cost_changes_30d + '× in 30d' + (r.cost_changed_yesterday ? ' · yesterday too' : '') + '</span>' : '') +
      (PR_SRC[r.ali_source] ? '<span class="pr-tag mute" title="the Main Sheet has no cost for this item">' + esc(PR_SRC[r.ali_source]) + '</span>' : '') +
      (dec ? '<span class="pr-tag ' + (dec.verdict === 'end' ? 'bad' : dec.verdict === 'revise' ? 'gold' : dec.verdict === 'done' ? 'blue' : 'mute') + '">' + esc(prS(dec.verdict)) + (dec.verdict === 'done' && dec.price_target ? ' at ' + prM(dec.price_target) : '') + ' · ' + esc(prS(dec.by).split('@')[0]) + ' · ' + esc(prS(dec.at).slice(0, 10)) + '</span>' : '') +
      '</div></div></div>';
  }
  function prNewListLine(r) {
    if (prSpendOnly()) return '';
    var nl = F(r, 'new_list'), req = F(r, 'required'), seg = F(r, 'segment');
    if (nl) {
      return '<div class="m" style="margin-top:2px">' + prNewPriceBox(nl, req, 'New list price', r.sale) + ' <span style="color:var(--text-3)">\u00b7 from the Order earning calculator' + (r.sale ? ', before the sale discount' : '') + '</span></div>';
    }
    if (seg === 'cost_missing' || !r.price) return '';
    return '<div class="m" style="margin-top:2px"><span class="pr-newp same">New list price ' + prM(r.price) + '</span> <span style="color:var(--text-3)">\u00b7 no change needed at today\u2019s cost</span></div>';
  }
  /* the one box for a new-price suggestion: the list price, and what buyers must pay where the two differ */
  function prNewPriceBox(nl, req, lead, sale) {
    var diff = req && Math.abs(prN(nl) - prN(req)) > 0.01;
    var pct = sale ? String(prS(sale.discount) || '').match(/(\d+(?:\.\d+)?)\s*%/) : null;
    var why = diff ? (pct ? ' so buyers pay ' + prM(req) + ' after the ' + pct[1] + '% sale' : ' \u00b7 buyers must pay ' + prM(req)) : '';
    return '<span class="pr-newp" title="' + esc('the list price the calculator asks for: buyers must pay ' + prM(req) + ' to clear both targets' + (diff && pct ? '; the list price is that figure before the ' + pct[1] + '% sale discount' : '')) + '">' + esc(lead) + ' ' + prM(nl) + (diff ? '<small>' + esc(why.trim()) + '</small>' : '') + '</span>';
  }
  function prVerdictCell(r) {
    var seg = F(r, 'segment'), h = prTag(PR_SEG, seg);
    var nl = F(r, 'new_list'), req = F(r, 'required');
    if (seg === 'raise' && nl) { h += '<div>' + prNewPriceBox(nl, req, 'list at', r.sale) + '</div>'; }
    else if (seg === 'ads_high') { h += '<div class="pr-sub">' + (prSpendOnly() ? (nl ? prNewPriceBox(nl, req, 'list at', r.sale) : 'the CPC is too high for this price') : 'CPC may be at most ' + prM(F(r, 'cpc_max')) + ' a unit at this price' + (nl ? '<br>' + prNewPriceBox(nl, req, 'or list at', r.sale) : '')) + '</div>'; }
    else if (seg === 'reduce' && !prSpendOnly()) { h += '<div class="pr-sub">' + prM(F(r, 'gap')) + ' above target</div>'; }
    else if (seg === 'spending_no_sales') { h += '<div class="pr-sub">' + prM(r.spend_14d) + ' ads · 14d · ' + prN(r.clicks_14d) + ' clicks</div>'; }
    else if (seg === 'cost_missing') { h += '<div class="pr-sub">add the cost on the Main Sheet</div>'; }
    return h;
  }
  function prActions(r, kind) {
    if (!PR.data) { return ''; }
    var id = esc(prS(r.item_id));
    if (!prCan()) { return '<div class="pr-acts"><button class="minibtn" data-pr-act="flag" data-id="' + id + '" data-k="' + kind + '">Flag for management</button></div>'; }
    return '<div class="pr-acts">' +
      '<button class="minibtn" data-pr-act="revise" data-id="' + id + '" data-k="' + kind + '" style="border-color:var(--gold-a);color:var(--gold-a)">Revise price</button>' +
      '<button class="minibtn" data-pr-act="keep" data-id="' + id + '" data-k="' + kind + '">' + (kind === 'alert' ? 'Absorb it' : 'Keep') + '</button>' +
      '<button class="minibtn" data-pr-act="end" data-id="' + id + '" data-k="' + kind + '" style="border-color:var(--bad);color:var(--bad)">End listing</button>' +
      /* 29 Nov (owner): Done — the revision was carried out; the row leaves the list until the rules fail it again */
      '<button class="minibtn pr-done" data-pr-act="done" data-id="' + id + '" data-k="' + kind + '" title="the suggested change was made; the row leaves the Revise list until the rules fail this listing again">Done</button></div>';
  }
  /* a row marked Done stays off the Revise list while the same suggestion stands; a suggestion 5p or
     more away from the one that was done means the rules have failed it again, and it comes back */
  function prIsDone(r) {
    var dec = r && r.decision; if (!dec || dec.verdict !== 'done') return false;
    var nl = prN(F(r, 'new_list')), tgt = prN(dec.price_target);
    if (tgt && nl && Math.abs(nl - tgt) >= 0.05) return false;
    return true;
  }

  /* ---------- paint ---------- */
  function prRow(r) { var d = PR.data; return (d.rows || []).filter(function (x) { return String(x.item_id) === String(r); })[0] || null; }
  function prFiltered(rows) {
    var out = rows.slice();
    if (PR.q) { var q = PR.q.toLowerCase(); out = out.filter(function (r) { return prS(r.title).toLowerCase().indexOf(q) >= 0 || prS(r.item_id).indexOf(q) >= 0 || prS(r.supplier).toLowerCase().indexOf(q) >= 0; }); }
    return out;
  }
  /* The three tables' columns. `get` returns the value to sort on (null/'' = blank, always last);
     `dir` is the direction a first click uses — money and counts open biggest-first, a gap or a
     profit opens worst-first, words open A→Z. `text` compares as words, not numbers. */
  var PR_COLS = {
    item: { label: 'Listing', cls: 'l', text: true, dir: 1, get: function (r) { return prS(r.title) || prS(r.item_id); } },
    paid: { label: 'Buyers pay', dir: -1, get: function (r) { return r.paid; } },
    ali: { label: 'Ali cost', dir: -1, get: function (r) { return r.ali || null; } },
    actual: { label: 'Actual / unit', dir: 1, sub: function () { return prModeLabel(true); }, get: function (r) { return F(r, 'actual'); } },
    target: { label: 'Target', dir: -1, get: function (r) { return r.target; } },
    gap: { label: 'Gap', dir: 1, get: function (r) { return F(r, 'gap'); } },
    units30: { label: 'Sold 30d', dir: -1, get: function (r) { return r.units_30d || null; } },
    units14: { label: 'Sold 14d', dir: -1, get: function (r) { return r.units_14d || null; } },
    cpc: { label: 'CPC / unit 14d', dir: -1, get: function (r) { return r.units_14d ? r.cpc_per_unit_14d : null; } },
    spend14: { label: 'Ads 14d', dir: -1, get: function (r) { return prN(r.spend_14d) || null; } },
    verdict: { label: 'Verdict', cls: 'l', dir: 1, get: function (r) { var v = PR_SEG_RANK[F(r, 'segment')]; return v === undefined ? null : v; } },
    /* chip-only: the money the gap is costing a month at today's volume */
    short: { dir: -1, get: function (r) { var g = F(r, 'gap'); return (g === null || g === undefined) ? null : Math.max(0, -prN(g)) * prN(r.units_30d); } }
  };
  var PR_SUP_COLS = {
    supplier: { label: 'Supplier', cls: 'l', text: true, dir: 1, get: function (s) { return prS(s.supplier); } },
    verdict: { label: 'Verdict', cls: 'l', dir: 1, get: function (s) { var v = PR_VERDICT_RANK[s.verdict]; return v === undefined ? null : v; } },
    items: { label: 'Items', dir: -1, get: function (s) { return s.items; } },
    changes: { label: 'Moves 30d', dir: -1, get: function (s) { return s.changes_30d; } },
    rises: { label: 'Rises / drops', dir: -1, get: function (s) { return s.rises_30d; } },
    drift: { label: 'Drift / item', dir: -1, get: function (s) { return prN(s.drift_30d) || null; } },
    worst: { label: 'Worst', cls: 'l', dir: 1, get: function (s) { var v = PR_TIER_RANK[s.worst_tier]; return v === undefined ? null : v; } },
    days: { label: 'Days moved', dir: -1, get: function (s) { return s.days_changed_30d; } },
    streak: { label: 'Streak', dir: -1, get: function (s) { return s.streak > 1 ? s.streak : null; } },
    last: { label: 'Last move', cls: 'l', text: true, dir: -1, get: function (s) { return prS(s.last_change); } }
  };
  var PR_DEC_COLS = {
    at: { label: 'When', cls: 'l', text: true, dir: -1, get: function (x) { return prS(x.at); } },
    listing: { label: 'Listing', cls: 'l', text: true, dir: 1, get: function (x) { var r = prRow(x.item_id); return prS(r && r.title) || prS(x.item_id); } },
    verdict: { label: 'Verdict', cls: 'l', text: true, dir: 1, get: function (x) { return prS(x.verdict); } },
    price_now: { label: 'Price then', dir: -1, get: function (x) { return x.price_now; } },
    price_target: { label: 'Aimed at', dir: -1, get: function (x) { return x.price_target; } },
    note: { label: 'Note', cls: 'l', text: true, dir: 1, get: function (x) { return prS(x.note); } },
    by: { label: 'By', cls: 'l', text: true, dir: 1, get: function (x) { return prS(x.by_email); } },
    task: { label: 'Task', cls: 'l', text: true, dir: 1, get: function (x) { return prS(x.task_id); } }
  };
  function prBlank(v) { return v === null || v === undefined || v === '' || (typeof v === 'number' && !isFinite(v)); }
  function prSortRows(rows, reg, key, dir) {
    var col = reg[key];
    if (!col) { return rows.slice(); }
    return rows.slice().sort(function (x, y) {
      var a = col.get(x), b = col.get(y), ab = prBlank(a), bb = prBlank(b);
      if (ab || bb) { return ab && bb ? 0 : ab ? 1 : -1; }      // blanks last, whichever way the arrow points
      return col.text ? dir * String(a).localeCompare(String(b)) : dir * (prN(a) - prN(b));
    });
  }
  /* the header row: a clickable <th> per column, the sorted one carrying its arrow */
  function prHead(reg, keys, key, dir, attr) {
    return keys.map(function (k) {
      var col = reg[k], on = key === k;
      return '<th class="s' + (col.cls ? ' ' + col.cls : '') + (on ? ' on' : '') + '" data-' + attr + '="' + k + '"' +
        ' title="Sort by ' + esc(col.label) + (on ? (dir === 1 ? ' — now lowest first, click to reverse' : ' — now highest first, click to reverse') : '') + '">' +
        esc(col.label) + '<span class="pr-ar">' + (on ? (dir === 1 ? '▲' : '▼') : '') + '</span>' +
        (col.sub ? '<div class="pr-sub">' + esc(col.sub()) + '</div>' : '') + '</th>';
    }).join('');
  }
  /* a header click: the same column reverses, a new one opens the way that column reads best */
  function prSortClick(key, reg, sKey, dKey) {
    if (PR[sKey] === key) { PR[dKey] = -PR[dKey]; }
    else { PR[sKey] = key; PR[dKey] = (reg[key] && reg[key].dir) || 1; }
    prPaint();
  }
  var PR_PRESETS = { gap: ['gap', 1], short: ['short', -1], actual: ['actual', 1], units: ['units30', -1], cpc: ['cpc', -1] };
  function prSorted(rows) { return prSortRows(rows, PR_COLS, PR.sort, PR.dir); }
  function prTable(rows, withActions, kind) {
    var ads = PR.mode === 'ads';
    var money = !prSpendOnly();
    var keys = ['item', 'paid', 'ali'].concat(money ? ['actual', 'target', 'gap'] : []).concat(['units30', 'units14']).concat(ads ? ['cpc'] : []).concat(['spend14', 'verdict']);
    var h = '<div class="pr-scroll"><table class="pr-tbl"><thead><tr>' + prHead(PR_COLS, keys, PR.sort, PR.dir, 'pr-col') +
      (withActions ? '<th></th>' : '') + '</tr></thead><tbody>';
    var cols = keys.length + (withActions ? 1 : 0);
    if (!rows.length) { h += '<tr><td colspan="' + cols + '" class="l"><div class="empty">Nothing here.</div></td></tr>'; }
    rows.slice(0, 700).forEach(function (r) {
      var actual = F(r, 'actual'), other = r[prOtherPfx() + 'actual'];
      h += '<tr' + (F(r, 'loss') ? ' class="hot"' : '') + ' data-pr-row="' + esc(prS(r.item_id)) + '"><td class="l w">' + prItemCell(r) + '</td>' +
        '<td>' + prM(r.paid) + (Math.abs(prN(r.paid) - prN(r.price)) > 0.01 ? '<div class="pr-sub">list ' + prM(r.price) + '</div>' : '') + '</td>' +
        '<td>' + (r.ali ? prM(r.ali) : '<span class="pr-sub">—</span>') + '</td>' +
        (money ? '<td class="' + prTone(actual) + '">' + prM(actual) + (other !== null && other !== undefined && r.ali ? '<div class="pr-sub">' + (ads ? 'neutral ' : 'after ads ') + prM(other) + '</div>' : '') + '</td>' +
        '<td>' + prM(r.target) + (r.target !== null && r.target !== undefined ? '<div class="pr-sub">tier ' + prM(r.target_tier) + ' · 15% ' + prM(r.target_pct) + '</div>' : '') + '</td>' +
        '<td class="' + prTone(F(r, 'gap')) + '">' + prM(F(r, 'gap')) + '</td>' : '') +
        '<td>' + (r.units_30d || '—') + '</td><td>' + (r.units_14d || '—') + '</td>' +
        (ads ? '<td' + (prN(r.cpc_per_unit_14d) >= 2 ? ' class="pr-neg"' : '') + '>' + (r.units_14d ? prM(r.cpc_per_unit_14d) : '—') + '</td>' : '') +
        '<td>' + (prN(r.spend_14d) ? prM(r.spend_14d) : '—') + '</td>' +
        '<td class="l w" style="max-width:220px">' + prVerdictCell(r) + '</td>' +
        (withActions ? '<td>' + prActions(r, kind) + '</td>' : '') + '</tr>' +
        '<tr class="pr-boxrow hidden" data-pr-box="' + esc(prS(r.item_id)) + '"><td colspan="' + cols + '" class="l"></td></tr>';
    });
    return h + '</tbody></table></div>';
  }

  function prPaint() {
    var d = PR.data, box = $('prBody');
    if (!d || !box) { return; }
    prModeBar();
    prTiles();
    var c = d.counts || {}, m = (PR.mode === 'ads' ? c.ads : c.neutral) || {};
    var chip = function (k, l, cur, attr, n) { return '<button class="pr-chip' + (cur === k ? ' on' : '') + '" data-' + attr + '="' + k + '">' + l + (n !== undefined ? ' <b>' + n + '</b>' : '') + '</button>'; };
    var h = '<div class="pr-tools">' +
      chip('revise', 'Revise', PR.tab, 'pr-tab', prN(m.raise) + prN(m.ads_high) + prN(m.spending_no_sales)) +
      chip('alerts', 'Supplier risk', PR.tab, 'pr-tab', prN(c.alerts_open)) +
      chip('suppliers', 'Suppliers', PR.tab, 'pr-tab', prN(c.suppliers)) +
      chip('all', 'All listings', PR.tab, 'pr-tab', prN(c.items)) +
      /* 29 Nov (owner): Product profitability merged here: margin now, the sale event and the margin after it,
         profit after ads over 7 and 30 days, CPC a unit and the verdict flags, on every active listing */
      chip('profit', 'Profit & ads', PR.tab, 'pr-tab', PR.pfCounts ? prN(PR.pfCounts.items) : '\u2026') +
      chip('decisions', 'Decisions', PR.tab, 'pr-tab', (d.decisions || []).length) +
      '<span class="pr-sub" style="margin-left:auto">' + esc(prModeLabel()) + ' · as of ' + prWhen(d.as_of) + '</span></div>';
    if (PR.tab === 'revise') { h += prTabRevise(); }
    else if (PR.tab === 'alerts') { h += prTabAlerts(); }
    else if (PR.tab === 'suppliers') { h += prTabSuppliers(); }
    else if (PR.tab === 'profit') { h += '<div id="prProfit"><div class="spinner"></div></div>'; }
    else if (PR.tab === 'all') { h += prTabAll(); }
    else { h += prTabDecisions(); }
    h += '<p class="pr-note">' + esc(prS(d.note)) + ' Supplier cost moves: +10p low · +20p moderate · +30p serious · +50p red alert · +£1 critical alert; every move, up or down, is kept so a supplier is judged on its pattern. A verdict here raises the listing task (revise → the item\'s lister, end → the Team Lead) and settles the item\'s open cost alert.</p>';
    box.innerHTML = h;
    box.querySelectorAll('[data-pr-tab]').forEach(function (x) { x.onclick = function () { PR.tab = this.getAttribute('data-pr-tab'); PR.seg = 'all'; prPaint(); }; });
    box.querySelectorAll('[data-pr-seg]').forEach(function (x) { x.onclick = function () { PR.seg = this.getAttribute('data-pr-seg'); prPaint(); }; });
    if (PR.tab === 'profit' && $('prProfit')) {
      if (window.PROFIT_BOARD) {
        window.PROFIT_BOARD.mount($('prProfit'), {
          account: PR.acct || '', only: PR.pfOnly || 'all', flat: true,
          itemCell: function (r) { var row = prRow(r.item_id); return prItemCell(row || { item_id: r.item_id, account: r.account, title: r.title, image: r.image || '', campaign: r.campaign, sale: r.sale }); },
          actions: function (r) { var row = prRow(r.item_id); return row ? prActions(row, 'row') : ''; },
          onPaint: function (root) { prWire(root); },
          onOnly: function (k) { PR.pfOnly = k; prTilesSync(); }
        });
      } else { $('prProfit').innerHTML = '<div class="empty">The profitability block is not on this build.</div>'; }
    }
    box.querySelectorAll('[data-pr-sort]').forEach(function (x) {
      x.onclick = function () { var p = PR_PRESETS[this.getAttribute('data-pr-sort')]; if (p) { PR.sort = p[0]; PR.dir = p[1]; prPaint(); } };
    });
    box.querySelectorAll('[data-pr-col]').forEach(function (x) { x.onclick = function () { prSortClick(this.getAttribute('data-pr-col'), PR_COLS, 'sort', 'dir'); }; });
    box.querySelectorAll('[data-pr-scol]').forEach(function (x) { x.onclick = function () { prSortClick(this.getAttribute('data-pr-scol'), PR_SUP_COLS, 'supSort', 'supDir'); }; });
    box.querySelectorAll('[data-pr-dcol]').forEach(function (x) { x.onclick = function () { prSortClick(this.getAttribute('data-pr-dcol'), PR_DEC_COLS, 'decSort', 'decDir'); }; });
    var kept = $('prKept');
    if (kept) { kept.onclick = function () { PR.showKept = !PR.showKept; prPaint(); }; }
    var dn = $('prDone');
    if (dn) { dn.onclick = function () { PR.showDone = !PR.showDone; prPaint(); }; }
    prTilesSync();
    var sold = $('prSold');
    if (sold) { sold.onclick = function () { PR.onlySold = !PR.onlySold; prPaint(); }; }
    prWire(box);
  }

  function prTabRevise() {
    var d = PR.data;
    var rows = (d.rows || []).filter(function (r) { var s = F(r, 'segment'); return s === 'raise' || s === 'ads_high' || s === 'spending_no_sales' || F(r, 'loss'); });
    var hidden = rows.filter(function (r) { return r.held; }).length;
    if (!PR.showKept) { rows = rows.filter(function (r) { return !r.held; }); }
    var doneN = rows.filter(prIsDone).length;
    if (!PR.showDone) { rows = rows.filter(function (r) { return !prIsDone(r); }); }
    var unsold = rows.filter(function (r) { return !r.units_30d && F(r, 'segment') !== 'spending_no_sales'; }).length;
    if (PR.onlySold) { rows = rows.filter(function (r) { return r.units_30d > 0 || F(r, 'segment') === 'spending_no_sales'; }); }
    rows = prSorted(prFiltered(rows));
    var chip = function (k, l) { var p = PR_PRESETS[k]; return '<button class="pr-chip' + (PR.sort === p[0] && PR.dir === p[1] ? ' on' : '') + '" data-pr-sort="' + k + '">' + l + '</button>'; };
    return '<div class="pr-tools"><span class="pr-sub">sort</span>' + (prSpendOnly() ? '' : chip('gap', 'Furthest from target') + chip('short', 'Most money short') + chip('actual', 'Lowest profit')) + chip('units', 'Most sold') + (PR.mode === 'ads' ? chip('cpc', 'Highest CPC') : '') +
      (unsold ? '<button class="pr-chip' + (PR.onlySold ? ' on' : '') + '" id="prSold">' + (PR.onlySold ? 'sold in 30 days only · ' + unsold + ' unsold hidden' : 'showing ' + unsold + ' unsold too') + '</button>' : '') +
      (hidden ? '<button class="pr-chip' + (PR.showKept ? ' on' : '') + '" id="prKept">' + (PR.showKept ? 'hide' : 'show') + ' ' + hidden + ' kept in the last 14 days</button>' : '') +
      (doneN ? '<button class="pr-chip' + (PR.showDone ? ' on' : '') + '" id="prDone" title="marked Done; they come back on their own if the rules fail them again">' + (PR.showDone ? 'hide' : 'show') + ' ' + doneN + ' done</button>' : '') +
      '<span class="pr-sub" style="margin-left:auto">' + rows.length + ' listings</span></div>' +
      prTable(rows, true, 'row');
  }

  function prTabAll() {
    var d = PR.data;
    var rows = d.rows || [];
    var counts = {};
    rows.forEach(function (r) { var s = F(r, 'segment'); counts[s] = (counts[s] || 0) + 1; });
    if (PR.seg !== 'all') { rows = rows.filter(function (r) { return PR.seg === 'loss' ? F(r, 'loss') : F(r, 'segment') === PR.seg; }); }
    rows = prSorted(prFiltered(rows));
    var chip = function (k, l, n) { return '<button class="pr-chip' + (PR.seg === k ? ' on' : '') + '" data-pr-seg="' + k + '">' + l + (n !== undefined ? ' <b>' + n + '</b>' : '') + '</button>'; };
    var schip = function (k, l) { var p = PR_PRESETS[k]; return '<button class="pr-chip' + (PR.sort === p[0] && PR.dir === p[1] ? ' on' : '') + '" data-pr-sort="' + k + '">' + l + '</button>'; };
    var segs = PR.mode === 'ads' ? ['raise', 'ads_high', 'reduce', 'on_target', 'spending_no_sales', 'dormant', 'cost_missing'] : ['raise', 'reduce', 'on_target', 'cost_missing'];
    var lossN = rows.length ? (d.rows || []).filter(function (r) { return F(r, 'loss'); }).length : 0;
    return '<div class="pr-tools">' + chip('all', 'All', (d.rows || []).length) +
      segs.map(function (k) { return chip(k, PR.mode === 'neutral' && k === 'raise' ? 'Below minimum profit' : PR_SEG[k][0], counts[k] || 0); }).join('') +
      chip('loss', 'Losing money', lossN) +
      '<span class="pr-sub" style="margin-left:8px">sort</span>' + (prSpendOnly() ? '' : schip('gap', 'Gap') + schip('actual', 'Profit')) + schip('units', 'Sold') + (PR.mode === 'ads' ? schip('cpc', 'CPC') : '') +
      '<span class="pr-sub" style="margin-left:auto">' + rows.length + ' of ' + (d.rows || []).length + '</span></div>' +
      prTable(rows, true, 'row');
  }

  function prTabAlerts() {
    var d = PR.data, alerts = d.alerts || [];
    var open = alerts.filter(function (a) { return a.open; }), done = alerts.filter(function (a) { return !a.open; });
    var card = function (a) {
      var r = prRow(a.item_id);
      var sug = a.suggestion || null;
      return '<div class="pr-alert' + (a.open ? ' open ' + esc(prS(a.tier)) : '') + '" data-pr-row="' + esc(prS(a.item_id)) + '">' +
        '<div class="h">' + prTag(PR_TIER, a.tier) + '<span class="t"><a href="https://www.ebay.co.uk/itm/' + esc(prS(a.item_id)) + '" target="_blank" rel="noopener noreferrer">' + esc(prS(a.title).slice(0, 80) || prS(a.item_id)) + '</a></span>' +
          '<span class="pr-sub"><a data-pr-open="' + esc(prS(a.item_id)) + '" class="mono" style="color:var(--gold-a);cursor:pointer">' + esc(prS(a.item_id)) + '</a> · ' + esc(prS(a.account)) + (a.supplier ? ' · ' + prSupHtml(a.supplier) : '') + ' · seen ' + prWhen(a.alerted_at) + '</span>' +
          (a.changed_yesterday || a.changes_30d > 1 ? '<span class="pr-tag warn">moved ' + a.changes_30d + '× in 30 days' + (a.changed_yesterday ? ' · yesterday too' : '') + (a.changed_today ? ' · and today' : '') + '</span>' : '') +
          (r ? prTag(PR_SEG, r.n_segment) : '') + adtHistBtn(a.item_id) + '</div>' +
        '<div class="nums"><span>cost <span class="pr-neg">' + prM(a.old_cost) + ' → ' + prM(a.new_cost) + '</span> (' + prP(a.delta) + ')</span>' +
          (a.paid !== null ? '<span>buyers pay ' + prM(a.paid) + '</span>' : '') +
          (a.before !== null ? '<span>neutral profit a unit ' + prM(a.before) + ' → <span class="' + prTone(a.after) + '">' + prM(a.after) + '</span>' + (a.target !== null ? ' (target ' + prM(a.target) + ')' : '') + '</span>' : '') +
          (a.units_30d !== null ? '<span>' + a.units_30d + ' sold · 30d</span>' : '') + '</div>' +
        (sug ? '<div class="sug">' + (sug.kind === 'absorb' ? '✅ <b>Can absorb</b> — ' : sug.kind === 'revise' ? '✏️ <b>Revise</b> — ' : sug.kind === 'end' ? '⛔ <b>Consider ending</b> — ' : '') + esc(prS(sug.text)) + '</div>' : '') +
        (a.open ? (r ? prActions(r, 'alert') : '<div class="pr-acts"><button class="minibtn" data-pr-ack="' + esc(prS(a.item_id)) + '|' + esc(prS(a.alerted_at)) + '">Handled — with a note</button></div>')
          : '<div class="pr-sub" style="margin-top:6px">handled by ' + esc(prS(a.acked_by).split('@')[0]) + ' · ' + prWhen(a.acked_at) + (a.note ? ' — ' + esc(prS(a.note)) : '') + '</div>') +
        '<div class="pr-boxrow hidden" data-pr-box="' + esc(prS(a.item_id)) + '"></div></div>';
    };
    var h = '<div class="pr-sub" style="margin-bottom:4px">' + open.length + ' open · the Main Sheet\'s AliExpress cost is read every hour; a rise of 10p or more on a live listing lands here with its tier, and a cost that keeps climbing escalates the same alert instead of ringing twice. Profit here is neutral — a cost rise is a pricing matter whatever the ads do.</div>';
    if (!open.length) { h += '<div class="hu-hint">No open supplier cost alerts.</div>'; }
    h += open.map(card).join('');
    if (done.length) { h += '<div class="pr-sub" style="margin-top:16px">Handled in the last 30 days</div>' + done.slice(0, 40).map(card).join(''); }
    return h;
  }

  function prTabSuppliers() {
    var d = PR.data, sups = d.suppliers || [];
    if (!sups.length) { return '<div class="hu-hint">No supplier cost moves recorded yet. From today every change the Main Sheet shows is kept, and suppliers are assessed on their last 30 days here.</div>'; }
    var h = '<div class="pr-sub" style="margin-bottom:6px">Assessed on the last 30 days of cost moves (90 days kept): <b>downgrade</b> = a red or critical rise, four rises, or moves on three days running · <b>watch</b> = two rises, a moderate-or-worse rise, or 20p+ drift per item · otherwise <b>continue</b>. A supplier the Main Sheet names only by its link is grouped by that link.</div>' +
      '<div class="pr-scroll"><table class="pr-tbl"><thead><tr>' +
      prHead(PR_SUP_COLS, ['supplier', 'verdict', 'items', 'changes', 'rises', 'drift', 'worst', 'days', 'streak', 'last'], PR.supSort, PR.supDir, 'pr-scol') +
      '<th class="l">Listings</th></tr></thead><tbody>';
    prSortRows(sups, PR_SUP_COLS, PR.supSort, PR.supDir).forEach(function (s) {
      h += '<tr' + (s.verdict === 'downgrade' ? ' class="hot"' : '') + '><td class="l w" style="max-width:220px"><b>' + (/^https?:\/\//i.test(prS(s.supplier)) ? prSupHtml(s.supplier) : esc(prS(s.supplier).slice(0, 60))) + '</b><div class="pr-sub">' + esc((s.accounts || []).join(', ')) + '</div></td>' +
        '<td class="l w" style="max-width:240px">' + prTag(PR_VERDICT, s.verdict) + '<div class="pr-sub">' + esc(prS(s.why)) + '</div></td>' +
        '<td>' + s.items + '</td><td>' + s.changes_30d + '<div class="pr-sub">' + s.changes_90d + ' in 90d</div></td><td>' + s.rises_30d + ' / ' + s.drops_30d + '</td>' +
        '<td class="' + prTone(s.drift_30d) + '">' + (s.drift_30d ? prM(s.drift_30d) : '—') + '</td>' +
        '<td class="l">' + (s.worst_tier ? prTag(PR_TIER, s.worst_tier) : '<span class="pr-sub">—</span>') + '</td>' +
        '<td>' + s.days_changed_30d + (s.changed_yesterday ? '<div class="pr-sub">yesterday' + (s.changed_today ? ' + today' : '') + '</div>' : s.changed_today ? '<div class="pr-sub">today</div>' : '') + '</td>' +
        '<td>' + (s.streak > 1 ? s.streak + ' days' : '—') + '</td><td class="l">' + prWhen(s.last_change) + '</td>' +
        '<td class="l w" style="max-width:220px">' + (s.item_ids || []).map(function (id) { return '<a data-pr-open="' + esc(prS(id)) + '" class="mono" style="color:var(--gold-a);cursor:pointer;margin-right:6px">' + esc(prS(id)) + '</a>'; }).join('') + '</td></tr>';
    });
    return h + '</tbody></table></div>';
  }

  function prTabDecisions() {
    var d = PR.data, decs = d.decisions || [];
    if (!decs.length) { return '<div class="hu-hint">No decisions recorded yet.</div>'; }
    var h = '<div class="pr-scroll"><table class="pr-tbl"><thead><tr>' +
      prHead(PR_DEC_COLS, ['at', 'listing', 'verdict', 'price_now', 'price_target', 'note', 'by', 'task'], PR.decSort, PR.decDir, 'pr-dcol') + '</tr></thead><tbody>';
    prSortRows(decs, PR_DEC_COLS, PR.decSort, PR.decDir).forEach(function (x) {
      var r = prRow(x.item_id);
      h += '<tr><td class="l">' + prWhen(x.at) + '</td><td class="l w" style="max-width:300px"><a data-pr-open="' + esc(prS(x.item_id)) + '" class="mono" style="color:var(--gold-a);cursor:pointer">' + esc(prS(x.item_id)) + '</a> · ' + esc(prS(x.account)) + (r ? '<div class="pr-sub">' + esc(prS(r.title).slice(0, 70)) + '</div>' : '') + '<div style="margin-top:4px">' + adtHistBtn(x.item_id) + '</div></td>' +
        '<td class="l"><span class="pr-tag ' + (x.verdict === 'end' ? 'bad' : x.verdict === 'revise' ? 'gold' : x.verdict === 'flag' ? 'warn' : 'mute') + '">' + esc(prS(x.verdict)) + '</span>' + (x.segment ? '<div class="pr-sub">' + esc((PR_SEG[x.segment] || [x.segment])[0]) + '</div>' : '') + '</td>' +
        '<td>' + prM(x.price_now) + '</td><td>' + prM(x.price_target) + '</td><td class="l w" style="max-width:320px">' + esc(prS(x.note)) + '</td><td class="l">' + esc(prS(x.by_email).split('@')[0]) + '</td><td class="l mono">' + esc(prS(x.task_id)) + '</td></tr>';
    });
    return h + '</tbody></table></div>';
  }

  /* ---------- actions: revise / keep / end / flag ---------- */
  function prWire(root) {
    root.querySelectorAll('[data-pr-open]').forEach(function (a) { a.onclick = function () { prLookup(this.getAttribute('data-pr-open')); }; });
    root.querySelectorAll('[data-pr-act]').forEach(function (b) {
      b.onclick = function () {
        var id = this.getAttribute('data-id'), act = this.getAttribute('data-pr-act'), kind = this.getAttribute('data-k');
        var r = prRow(id) || (PR.detail && String(PR.detail.item.item_id) === String(id) ? prDetailRow() : null);
        if (!r) { toast('Refresh the desk — the listing is not loaded.'); return; }
        if (act === 'done') {
          var nl0 = F(r, 'new_list');
          if (!confirm('Mark this listing as done?\n\nIt leaves the Revise list now and stays off it until the rules fail it again: a new price suggestion 5p or more away from ' + (nl0 ? prM(nl0) : 'today\u2019s') + ', or a fresh loss.')) return;
          var btn = this; btn.disabled = true;
          prDecide(r, 'done', { note: 'done on the portal', price: nl0 }).then(function () { toast('Done. It comes back only if the rules fail it again.'); PR.data = null; prLoad(); })
            .catch(function (e) { btn.disabled = false; toast(e.message); });
          return;
        }
        prOpenBox(root, r, act, kind);
      };
    });
    root.querySelectorAll('[data-pr-ack]').forEach(function (b) {
      b.onclick = function () {
        var parts = this.getAttribute('data-pr-ack').split('|'), note = prompt('What was done about it? (goes on the record)') || '';
        if (note.trim().length < 3) { toast('Write what you did — a cost alert needs real feedback.'); return; }
        var btn = this; btn.disabled = true;
        api('priceAck', { item_id: parts[0], alerted_at: parts[1], note: note.trim() }).then(function () { toast('Handled.'); PR.data = null; prLoad(); })
          .catch(function (e) { btn.disabled = false; toast(e.message); });
      };
    });
  }
  function prDetailRow() {
    var d = PR.detail; if (!d) { return null; }
    return Object.assign({ item_id: d.item.item_id, account: d.item.account, title: d.item.title, image: d.item.image, supplier: d.item.supplier }, d.judge || {});
  }
  function prBoxHtml(r, act) {
    var ps = function (v) { return v === null || v === undefined ? '' : Number(v).toFixed(2); };
    var noteDefault = '', nl = F(r, 'new_list'), actual = F(r, 'actual');
    if (act === 'revise') {
      noteDefault = 'Price revision (' + prModeLabel(true) + '): set the list price to £' + ps(nl || r.price) + '. Calculator at £' + ps(r.paid) + ' paid: £' + ps(actual) + ' actual a unit against a £' + ps(r.target) + ' target (Ali £' + ps(r.ali) +
        (PR.mode === 'ads' && r.cpc_per_unit_14d ? ', CPC £' + ps(r.cpc_per_unit_14d) + ' a unit over 14 days' : '') + ').';
    } else if (act === 'end') {
      noteDefault = F(r, 'loss') ? 'Losing £' + ps(Math.abs(prN(actual))) + ' a unit at £' + ps(r.paid) + ' (' + prModeLabel(true) + ') — not viable at this cost.' : '';
    }
    var h = '<div class="pr-box"><div class="f">';
    if (act === 'revise') {
      h += '<div><label>New list price £</label><input data-pr-f="price" type="number" step="0.01" min="0.5" value="' + esc(ps(nl || r.price)) + '"></div>' +
        '<div><label>Lister\'s deadline (days)</label><input data-pr-f="days" type="number" min="1" max="14" value="2"></div>';
    }
    h += '<div style="grid-column:1/-1"><label>' + (act === 'revise' ? 'Instruction to the lister' : act === 'end' ? 'Why end it (goes to the Team Lead)' : act === 'flag' ? 'Note for management' : 'Note (optional)') + '</label>' +
      '<textarea data-pr-f="note">' + esc(noteDefault) + '</textarea></div></div>' +
      '<div class="pr-acts" style="justify-content:flex-start"><button class="minibtn" data-pr-go="' + act + '" style="border-color:var(--gold-a);color:var(--gold-a)">' +
      (act === 'revise' ? 'Send the revision to the lister' : act === 'end' ? 'Send the end command' : act === 'flag' ? 'Flag it' : 'Keep the price — record it') + '</button>' +
      '<button class="minibtn" data-pr-cancel="1">Cancel</button></div></div>';
    return h;
  }
  function prOpenBox(root, r, act, kind) {
    var slots = root.querySelectorAll('[data-pr-box="' + prS(r.item_id).replace(/"/g, '') + '"]');
    var slot = slots[0];
    if (!slot) { return; }
    root.querySelectorAll('.pr-boxrow').forEach(function (x) { if (x !== slot) { x.classList.add('hidden'); } });
    var cell = slot.tagName === 'TR' ? slot.firstChild : slot;
    cell.innerHTML = prBoxHtml(r, act);
    slot.classList.remove('hidden');
    var ta = cell.querySelector('[data-pr-f="note"]');
    if (ta) { ta.focus(); }
    cell.querySelector('[data-pr-cancel]').onclick = function () { slot.classList.add('hidden'); cell.innerHTML = ''; };
    cell.querySelector('[data-pr-go]').onclick = function () {
      var btn = this;
      var note = prS((cell.querySelector('[data-pr-f="note"]') || {}).value).trim();
      var price = Number((cell.querySelector('[data-pr-f="price"]') || {}).value) || 0;
      var days = Math.max(1, Math.min(14, Number((cell.querySelector('[data-pr-f="days"]') || {}).value) || 2));
      if (act === 'revise' && !(price > 0)) { toast('Type the new list price.'); return; }
      if (act !== 'keep' && note.length < 3) { toast('A short note is needed — it goes on the record.'); return; }
      if (act === 'revise' && note.indexOf('£' + price.toFixed(2)) < 0) { note = 'Set the list price to £' + price.toFixed(2) + '. ' + note; }
      btn.disabled = true;
      prDecide(r, act, { note: note, price: price, days: days }).then(function (res) {
        toast(act === 'revise' ? 'Revision sent to ' + (prS(res && res.assigned_to).split('@')[0] || 'the lister') + ' — recorded.'
          : act === 'end' ? 'End command sent to ' + (prS(res && res.assigned_to).split('@')[0] || 'the Team Lead') + ' — recorded.'
          : act === 'flag' ? 'Flagged for management.' : 'Kept — recorded.');
        var stamp = new Date().toISOString();
        (PR.data.rows || []).forEach(function (x) {
          if (String(x.item_id) !== String(r.item_id)) { return; }
          x.decision = { verdict: act, note: note, by: prMe(), at: stamp, task_id: res && res.task_id || '', price_target: act === 'revise' ? price : null };
          x.held = act === 'keep';
        });
        (PR.data.alerts || []).forEach(function (a) { if (String(a.item_id) === String(r.item_id) && a.open) { a.open = false; a.acked_by = prMe(); a.acked_at = stamp; a.note = act + (note ? ': ' + note : ''); } });
        (PR.data.decisions = PR.data.decisions || []).unshift({ id: 0, item_id: r.item_id, account: r.account, verdict: act, note: note, price_now: r.paid, price_target: act === 'revise' ? price : null, segment: F(r, 'segment'), by_email: prMe(), at: stamp, task_id: res && res.task_id || '' });
        prPaint();
        if (PR.detail && String(PR.detail.item.item_id) === String(r.item_id)) { prLookup(r.item_id); }
        prLoad(true);
      }).catch(function (e) { btn.disabled = false; toast(e.message); });
    };
  }
  /* The task first (Apps Script — the lister's or Team Lead's board), then the desk's record. A failed
     task raises nothing and records nothing; a failed record after a sent task says so plainly. */
  function prDecide(r, act, o) {
    var rec = function (taskId) {
      return api('priceDecide', { item_id: r.item_id, account: r.account, verdict: act, note: o.note, price_now: r.paid, price_target: (act === 'revise' || act === 'done') ? o.price : null, segment: F(r, 'segment'), task_id: taskId || '' });
    };
    if (act === 'keep' || act === 'flag' || act === 'done') { return rec('').then(function () { return {}; }); }
    var reason = act === 'revise' ? 'price revision' : 'price revision — not viable';
    return api('decisionAct', { item_id: r.item_id, kind: act === 'end' ? 'end' : 'revise', account: r.account, title: r.title, deadline_days: o.days, reason: reason, note: o.note })
      .then(function (t) {
        return rec(t && t.task_id).then(function () { return t; }, function (e) { throw new Error('task sent (' + prS(t && t.task_id) + ') but the desk record failed: ' + e.message + ' — press Refresh'); });
      });
  }

  /* ---------- item-ID search: the full card ---------- */
  function prLookup(id) {
    var box = $('prDetail');
    if (!box) { return; }
    box.innerHTML = '<div class="pr-det"><div class="spinner"></div></div>';
    api('priceItemDetail', { item_id: id }).then(function (d) { PR.detail = d; prPaintDetail(); window.scrollTo({ top: 0, behavior: 'smooth' }); })
      .catch(function (e) { box.innerHTML = '<div class="pr-det"><b>' + esc(e.message) + '</b> <button class="minibtn" id="prDetClose" style="margin-left:8px">Close</button></div>'; var c = $('prDetClose'); if (c) { c.onclick = function () { box.innerHTML = ''; }; } });
  }
  function prChainBlock(title, ch, j, pfx, on) {
    var row = function (l, v, cls, hint) { return '<div class="r ' + (cls || '') + '"><span>' + esc(l) + (hint ? '<em>' + esc(hint) + '</em>' : '') + '</span><b>' + v + '</b></div>'; };
    if (!ch) { return '<div class="pr-blk' + (on ? ' on' : '') + '"><h3>' + esc(title) + '</h3><div class="pr-sub">No price on the listing — nothing to judge.</div></div>'; }
    var gap = j[pfx + 'gap'], req = j[pfx + 'required'], nl = j[pfx + 'new_list'], cm = j[pfx + 'cpc_max'];
    return '<div class="pr-blk' + (on ? ' on' : '') + '"><h3>' + esc(title) + '</h3>' +
      row('Buyers pay', prM(ch.price), 'tot') +
      row('Final value fee', '−' + prM(ch.fvf), '', prN(j.band_rate) + '% banded') + row('Per-order fee', '−' + prM(ch.per_order)) + row('Regulatory 0.35%', '−' + prM(ch.reg)) +
      (ch.ad_fee ? row('General ads ' + prN(j.ad_rate_14d_pct) + '%', '−' + prM(ch.ad_fee), '', '14-day General spend as a share of the sale') : '') + row('VAT on eBay fees 20%', '−' + prM(ch.fee_vat)) +
      row('eBay order earning', prM(ch.earn), 'tot big') + row('AliExpress cost', '−' + prM(j.ali)) + (ch.cpc_incl ? row('CPC a unit + 20% VAT', '−' + prM(ch.cpc_incl), '', prM(j.cpc_per_unit_14d) + ' ex VAT — 14-day CPC ÷ 14-day units') : '') +
      row('Net profit', prM(ch.net), 'tot') + row('VAT to HMRC', '−' + prM(ch.vat_hmrc)) + row('Actual profit a unit', '<span class="' + prTone(ch.actual) + '">' + prM(ch.actual) + '</span>', 'tot big') +
      row('Target a unit', prM(j.target), '', 'tier ' + prM(j.target_tier) + ' · 15% = ' + prM(j.target_pct)) + row('Gap', '<span class="' + prTone(gap) + '">' + prM(gap) + '</span>', 'tot') +
      (req ? row('Buyers must pay', prM(req), '', 'to clear both targets') + row('New list price', '<span class="pr-newp" style="font-size:14px">' + prM(nl) + '</span>', 'big', Math.abs(prN(nl) - prN(req)) > 0.01 ? 'that figure before the sale discount in force' : 'the same figure: no sale discount in force') : '') +
      (cm !== null && cm !== undefined ? row('CPC the price can carry', prM(cm), '', 'per unit at today\'s price') : '') +
      '<div style="margin-top:6px">' + prTag(PR_SEG, j[pfx + 'segment']) + (j[pfx + 'loss'] ? '<span class="pr-tag bad">LOSING MONEY</span>' : '') + '</div></div>';
  }
  function prPaintDetail() {
    var d = PR.detail, box = $('prDetail');
    if (!d || !box) { return; }
    var it = d.item, j = d.judge || {}, cost = d.cost || {}, fl = d.fluctuation || {}, b = d.band || {};
    var row = function (l, v, cls, hint) { return '<div class="r ' + (cls || '') + '"><span>' + esc(l) + (hint ? '<em>' + esc(hint) + '</em>' : '') + '</span><b>' + v + '</b></div>'; };
    var r = prDetailRow();
    var h = '<div class="pr-det"><div style="display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap">' +
      (it.image ? '<img src="' + esc(prS(it.image)).replace(/"/g, '&quot;') + '" alt="" style="width:72px;height:72px;border-radius:10px;object-fit:cover">' : '') +
      '<div style="flex:1;min-width:240px"><h2><a href="https://www.ebay.co.uk/itm/' + esc(prS(it.item_id)) + '" target="_blank" rel="noopener noreferrer">' + esc(prS(it.title) || prS(it.item_id)) + '</a></h2>' + '<div style="margin:4px 0">' + adtHistBtn(it.item_id) + '</div>' +
      '<div class="pr-sub"><span class="mono">' + esc(prS(it.item_id)) + '</span> · ' + esc(prS(it.account)) + ' · ' + esc(prS(it.status)) + (it.supplier ? ' · supplier <b>' + prSupHtml(it.supplier) + '</b>' : ' · no supplier named on the Main Sheet') +
      ' · ' + esc(prS(b.name)) + ' ' + prN(b.rate) + '%' + (b.source === 'unmatched' || b.source === 'none' ? ' (assumed — no category known)' : b.source === 'sheet' ? ' (Main Sheet)' : '') +
      (it.category_path ? ' · ' + esc(prS(it.category_path).slice(0, 80)) : '') +
      (it.hunter ? ' · hunted by ' + esc(prS(it.hunter).split('@')[0]) : '') + (it.lister ? ' · listed by ' + esc(prS(it.lister).split('@')[0]) : '') + (it.live_at ? ' · live ' + esc(prS(it.live_at).slice(0, 10)) : '') + '</div>' +
      '<div style="margin-top:6px"><span class="pr-sub">neutral </span>' + prTag(PR_SEG, j.n_segment) + '<span class="pr-sub"> · after 14-day ads </span>' + prTag(PR_SEG, j.a_segment) + (d.sale ? '<span class="pr-tag sale">sale ' + esc(prS(d.sale.discount)) + '</span>' : '') +
      (fl.changes_30d ? '<span class="pr-tag warn">cost moved ' + fl.changes_30d + '× in 30 days' + (fl.changed_yesterday ? ' · yesterday too' : '') + (fl.changed_today ? ' · today' : '') + '</span>' : '') + '</div></div>' +
      '<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">' + (r ? prActions(r, 'detail') : '') + '<button class="minibtn" id="prDetClose">Close</button></div></div>' +
      '<div class="pr-boxrow hidden" data-pr-box="' + esc(prS(it.item_id)) + '"></div>' +
      /* 30 Dec 2026 (owner): profit per order after ads for this listing, opening with its card. Management only. */
      (window.PAG ? window.PAG.box(it.item_id) : '') +
      '<div class="pr-grid">';
    h += '<div class="pr-blk"><h3>AliExpress cost · from the system</h3>' +
      row('Main Sheet cost', cost.sheet ? prM(cost.sheet) : '<span class="pr-sub">none</span>', cost.source === 'sheet' ? 'big' : '', it.facts_at ? 'read ' + (fmtPkt(it.facts_at, true) || it.facts_at) : '') +
      row('Paid on orders · 30d avg', cost.paid_avg_30d ? prM(cost.paid_avg_30d) : '<span class="pr-sub">none typed</span>', cost.source === 'orders' ? 'big' : '') +
      (cost.paid_avg_180d ? row('Paid on orders · 180d avg', prM(cost.paid_avg_180d), cost.source === 'orders 180d' ? 'big' : '') : '') +
      ((cost.paid_costs_seen || []).length ? row('Costs actually paid', (cost.paid_costs_seen || []).map(function (x) { return prM(x.cost) + '×' + x.orders; }).join(', '), '', 'per unit, last 30 days of orders') : '') +
      (cost.hunt_source_price ? row('Hunter\'s source price', esc(prS(cost.hunt_source_price)), cost.source === 'hunt' ? 'big' : '', 'from the hunt form') : '') +
      (cost.link_price ? row('AliExpress price now', prM(cost.link_price), cost.source === 'link' ? 'big' : '', 'supplier 1, read from AliExpress') : '') +
      row('Used for the verdict', cost.used ? prM(cost.used) : '—', 'tot', cost.source ? 'source: ' + cost.source : '') + '</div>';
    h += '<div class="pr-blk"><h3>Order (sourcing) links</h3>' +
      ((d.links || []).length ? (d.links || []).map(function (l, i) { return '<div class="r"><span>Supplier ' + (i + 1) + '<em>' + esc(prS(l.src)) + '' + '</em></span><b><a href="' + esc(prS(l.url)) + '" target="_blank" rel="noopener noreferrer">open link</a></b></div>'; }).join('') : '<div class="pr-sub">no link anywhere — not on the Main Sheet, the go-live record or the hunt</div>') +
      (d.hunt && d.hunt.temu ? '<div class="r"><span>Temu</span><b><a href="' + esc(prS(d.hunt.temu)) + '" target="_blank" rel="noopener noreferrer">open link</a></b></div>' : '') +
      (d.sourcing_saved_by ? '<div class="pr-sub" style="margin-top:4px">portal links saved by ' + esc(prS(d.sourcing_saved_by).split('@')[0]) + ' · ' + prWhen(d.sourcing_saved_at) + '</div>' : '') +
      (it.sheet_campaign || it.sheet_campaign_type ? '<div class="pr-sub" style="margin-top:4px">Main Sheet campaign: ' + esc(prS(it.sheet_campaign_type)) + (it.sheet_campaign ? ' · ' + esc(prS(it.sheet_campaign)) : '') + '</div>' : '') +
      '<div class="pr-sub" style="margin-top:6px">Sold 30 days: ' + (j.units_30d || 0) + ' units · ' + prM(j.revenue_30d) + ' · 14 days: ' + (j.units_14d || 0) + ' units · 7 days: ' + (j.units_7d || 0) + '</div>' +
      '<div class="pr-sub">Ads 14 days: CPC ' + prM(j.cpc_14d) + ' · general ' + prM(j.gen_14d) + ' · ' + prN(j.clicks_14d) + ' clicks · 30 days ' + prM(prN(j.cpc_30d) + prN(j.gen_30d)) + '</div>' +
      (d.campaign ? '<div class="pr-sub">Campaign: ' + esc(prS(d.campaign.name).slice(0, 40)) + ' · ' + esc(prS(d.campaign.status)) + (d.campaign.is_cpc ? ' · CPC' : ' · general') + (d.campaign.bid_pct ? ' · ' + esc(prS(d.campaign.bid_pct)) + '%' : '') + '</div>' : '<div class="pr-sub">Campaign: none</div>') +
      (j.fee_share_observed !== null && j.fee_share_observed !== undefined ? '<div class="pr-sub">eBay actually took ' + j.fee_share_observed + '% of the sale on the orders in 30 days (incl VAT)</div>' : '') + '</div>';
    if (d.spend_only) {
      /* the owner's instruction for this portal, said in the page rather than left as a blank card */
      h += '<div class="pr-note">The Order earning calculator breakdown is not shown on this portal. ' +
        'Everything this listing costs and sells is above; what it earns is kept to management.</div>';
    } else {
      /* the owner's own order: the reading he revises from first */
      if (d.chain_default) { h += prChainBlock('With ' + prM(d.ad_default) + ' of ads a unit · default', d.chain_default, j, 'd_', PR.mode === 'default'); }
      h += prChainBlock('Neutral · no ads', d.chain_neutral, j, 'n_', PR.mode === 'neutral');
      h += prChainBlock('With ads · last 14 days', d.chain_ads, j, 'a_', PR.mode === 'ads');
    }
    /* 27 Nov (owner): "never compare the 120cm light's cost with the 80cm" — the listing the way
       eBay shows it: the item, then each variation on its OWN paid price and its OWN paid cost,
       judged by the same calculator. Click a variation to open its chain. */
    var vr = (d.variations || {}).rows || [];
    if (vr.length && (vr.length > 1 || (d.variations || {}).multi)) {
      /* 1 Dec (owner): "in the By variation box I need the item price calculated with £2 default
         advertising cost — this box is showing data without advertising cost calculation." This
         table no longer follows the page's neutral/with-ads switch: every variation is read with a
         flat advertising cost a unit (the engine's ad_default, £2), because every one of these
         items is advertised sooner or later and a no-ads reading flatters the price. The two
         switch readings are still there, under the row, when a variation is opened. */
      var adDef = Number((d.variations || {}).ad_default) || 0;
      var pfxV = adDef > 0 ? 'd_' : prPfx();
      h += '<div class="pr-blk" style="grid-column:1/-1"><h3>By variation <span class="pr-sub">· ' + ((d.variations || {}).variations_n || vr.length) + ' sold · each on the cost paid for that variation · ' + esc(adDef > 0 ? 'carrying ' + prM(adDef) + ' of ads a unit' : prModeLabel(true)) + '</span></h3>' +
        '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr>' +
        ['Variation', 'Sold 30d', 'Buyers pay', 'Ali cost', 'Source'].concat(d.spend_only ? [] : ['Actual', 'Target', 'Gap', 'Verdict', 'Must sell at']).map(function (t, k) { return '<th style="text-align:' + (k === 0 || k === 4 || k === 8 ? 'left' : 'right') + ';font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-3);font-weight:800;padding:6px 8px;border-bottom:1px solid var(--gold-line);white-space:nowrap">' + t + '</th>'; }).join('') + '</tr></thead><tbody>';
      vr.forEach(function (r, i) {
        var jv = r.judge || {}, on = PR.varOpen === i;
        var tdL = 'padding:5px 8px;border-bottom:1px solid var(--gold-line);vertical-align:top', tdR = tdL + ';text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap';
        h += '<tr data-pr-var="' + i + '" style="cursor:pointer' + (on ? ';background:rgba(233,169,60,.10)' : '') + '"><td style="' + tdL + '">' + esc(prS(r.label).slice(0, 64)) + '</td><td style="' + tdR + '">' + r.units_30d + '</td><td style="' + tdR + '">' + (r.paid ? prM(r.paid) : '—') + '</td><td style="' + tdR + '">' + (jv.ali ? prM(jv.ali) : '—') + '</td><td style="' + tdL + '" class="pr-sub">' + esc(prS(jv.ali_source) || 'none') + '</td>';
        if (!d.spend_only) {
          h += '<td style="' + tdR + '"><span class="' + prTone(jv[pfxV + 'actual']) + '">' + (jv[pfxV + 'actual'] === null || jv[pfxV + 'actual'] === undefined ? '—' : prM(jv[pfxV + 'actual'])) + '</span></td><td style="' + tdR + '">' + (jv.target ? prM(jv.target) : '—') + '</td>' +
            '<td style="' + tdR + '"><span class="' + prTone(jv[pfxV + 'gap']) + '">' + (jv[pfxV + 'gap'] === null || jv[pfxV + 'gap'] === undefined ? '—' : prM(jv[pfxV + 'gap'])) + '</span></td><td style="' + tdL + '">' + prTag(PR_SEG, jv[pfxV + 'segment']) + (jv[pfxV + 'loss'] ? '<span class="pr-tag bad">LOSS</span>' : '') + '</td><td style="' + tdR + '">' + (jv[pfxV + 'required'] ? prM(jv[pfxV + 'required']) : '—') + '</td>';
        }
        h += '</tr>';
        if (on && !d.spend_only) {
          h += '<tr><td colspan="10" style="padding:0 0 8px"><div class="pr-grid" style="margin:6px 0">' +
            (adDef > 0 && r.chain_default ? prChainBlock('With ' + prM(adDef) + ' of ads a unit · ' + prS(r.label).slice(0, 40), r.chain_default, jv, 'd_', true) : '') +
            prChainBlock('Neutral · no ads · ' + prS(r.label).slice(0, 40), r.chain_neutral, jv, 'n_', false) +
            prChainBlock('With ads · last 14 days · ' + prS(r.label).slice(0, 40), r.chain_ads, jv, 'a_', false) + '</div></td></tr>';
        }
      });
      h += '</tbody></table></div><div class="pr-sub" style="margin-top:4px">' + esc(prS((d.variations || {}).note)) + '</div></div>';
    }
    h += '<div class="pr-blk"><h3>Supplier cost history</h3>' +
      '<div class="pr-sub" style="margin-bottom:5px">30 days: ' + prN(fl.changes_30d) + ' moves (' + prN(fl.rises_30d) + ' up, ' + prN(fl.drops_30d) + ' down), drift ' + prM(fl.drift_30d) + (fl.worst_tier_30d ? ', worst ' + esc((PR_TIER[fl.worst_tier_30d] || [''])[0].toLowerCase()) : '') + '</div>' +
      ((d.history || []).length ? (d.history || []).slice(0, 15).map(function (x) {
        return '<div class="r"><span>' + esc(prS(x.seen_day) || prS(x.seen_at).slice(0, 10)) + (x.supplier ? '<em>' + prSupHtml(x.supplier) + '</em>' : '') + '</span><b>' + prM(x.old_cost) + ' → ' + prM(x.new_cost) + ' <span class="' + (prN(x.delta_p) > 0 ? 'pr-neg' : 'pr-pos') + '">' + prP(prN(x.delta_p) / 100) + '</span>' + (x.tier ? ' ' + prTag(PR_TIER, x.tier) : '') + '</b></div>';
      }).join('') : '<div class="pr-sub">no cost move recorded yet — the Main Sheet cost is compared every hour</div>') + '</div>';
    h += '<div class="pr-blk"><h3>Alerts & decisions</h3>' +
      ((d.alerts || []).slice(0, 6).map(function (a) { return '<div class="r"><span>' + prTag(PR_TIER, a.tier || '') + '<em>' + prWhen(a.alerted_at) + (a.acked_at ? ' · handled by ' + esc(prS(a.acked_by).split('@')[0]) + (a.note ? ' — ' + esc(prS(a.note).slice(0, 80)) : '') : ' · OPEN') + '</em></span><b>' + prM(a.old_cost) + ' → ' + prM(a.new_cost) + '</b></div>'; }).join('')) +
      ((d.decisions || []).slice(0, 6).map(function (x) { return '<div class="r"><span><span class="pr-tag ' + (x.verdict === 'end' ? 'bad' : x.verdict === 'revise' ? 'gold' : 'mute') + '">' + esc(prS(x.verdict)) + '</span><em>' + prWhen(x.at) + ' · ' + esc(prS(x.by_email).split('@')[0]) + (x.note ? ' — ' + esc(prS(x.note).slice(0, 100)) : '') + '</em></span><b>' + (x.price_target ? '→ ' + prM(x.price_target) : '') + '</b></div>'; }).join('')) +
      (!(d.alerts || []).length && !(d.decisions || []).length ? '<div class="pr-sub">nothing yet</div>' : '') + '</div>';
    if ((d.recent_orders || []).length) {
      h += '<div class="pr-blk"><h3>Recent orders</h3>' + (d.recent_orders || []).slice(0, 10).map(function (o) { return '<div class="r"><span>' + esc(prS(o.date)) + ' · ' + o.qty + '×</span><b>' + prM(o.sold) + ' · cost ' + (o.cost ? prM(o.cost) : '—') + ' · fees ' + (o.fees ? prM(o.fees) : '—') + (o.refunded ? ' · refund ' + prM(o.refunded) : '') + '</b></div>'; }).join('') + '</div>';
    }
    h += '</div></div>';
    box.innerHTML = h;
    $('prDetClose').onclick = function () { PR.detail = null; box.innerHTML = ''; };
    var vrs = box.querySelectorAll('tr[data-pr-var]');
    for (var vi = 0; vi < vrs.length; vi++) { vrs[vi].onclick = function () { var k = Number(this.getAttribute('data-pr-var')); PR.varOpen = PR.varOpen === k ? null : k; prPaintDetail(); }; }
    prWire(box);
  }

})();

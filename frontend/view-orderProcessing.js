/* view-orderProcessing.js — ORDER PROCESSING (owner, 20 Dec 2026): "ek pura naya page — mere orders
 * proceed ho gaye hain ya nahi; jiska AliExpress cost aur order number add ho gaya wo proceed, jiska
 * nahi wo not processed; day to day; jiska link nahi aaya; koi error — har 5 minute update."
 *
 * One UK day of orders (the day tabs hold UK days), each judged by the owner's 12 Oct rule:
 * bought = the AliExpress COST and the AliExpress ORDER NUMBER are both written on it. The engine
 * (ordersProcessing) reads the day tab's mirror first and eBay's order list behind it, so the page
 * shows what the processors have actually written, not what eBay thinks. Hero count, one card per
 * account, the buckets as buttons that filter the table, a 14-day strip for the day-to-day read,
 * and every row with a one-word state. Two-minute poll on today only (21 Dec); a past day is history.
 * 22 Dec 2026 (owner): the AliExpress cost stands beside every count (hero, account cards, tiles, day strip) and
 * grows with it: it is the cost of exactly the orders counted as processed.
 * CSS prefix `op-` (shared-view-file law). */
(function () {
  /* 22 Dec 2026 (owner): opened whole to the Order Processors; nothing on it is hidden from them */
  var OP_ROLES = ['Management', 'Ops Head', 'Team Lead', 'Order Processor'];
  var OP = { day: '', account: '', filter: '', buy: '', data: null, err: '', loading: false, key: 0 };

  VIEW_CSS.push(
    '.op-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 12px}' +
    '.op-top .sp{flex:1}' +
    '.op-day{display:flex;gap:6px;align-items:center}.op-day input{padding:6px 8px;border-radius:8px;border:1px solid var(--gold-line);background:var(--panel);color:var(--text);font:inherit}' +
    '.op-chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}' +
    '.op-chip{border:1px solid var(--gold-line);background:var(--panel);color:var(--text);border-radius:99px;padding:6px 13px;font:inherit;font-size:12px;font-weight:800;cursor:pointer}' +
    '.op-chip.on{border-color:var(--gold-a);color:var(--gold-a);background:rgba(242,176,53,.08)}' +
    '.op-hero{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;margin:2px 0 6px}' +
    '.op-hero b{font-size:46px;line-height:1;font-weight:900;font-variant-numeric:tabular-nums}' +
    '.op-hero span{font-size:20px;font-weight:700;color:var(--text-2)}' +
    '.op-sub{font-size:12px;color:var(--text-3);font-weight:700;margin:0 0 10px}' +
    '.op-bar{height:8px;border-radius:99px;background:var(--panel-2);overflow:hidden;border:1px solid var(--gold-line)}' +
    '.op-bar i{display:block;height:100%;background:var(--ok);transition:width .3s}' +
    '.op-bar i.warn{background:var(--warn)}.op-bar{display:flex}.op-why{display:flex;gap:7px;align-items:baseline;font-size:11px;line-height:1.35;color:var(--text-2);font-weight:700;margin-top:4px}.op-why i{flex:none;width:8px;height:8px;border-radius:2px}.op-why b{color:var(--text)}' +
    '.op-bt button{all:unset;cursor:pointer;border-radius:6px;padding:2px 5px;margin:-2px -5px}.op-bt button:hover,.op-bt button.on{background:rgba(242,176,53,.16)}.op-bt button:focus-visible{outline:2px solid var(--gold-a)}' +
    '.op-cards{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));margin:14px 0}' +
    '.op-card{border:1px solid var(--gold-line);border-radius:12px;padding:11px 13px;background:var(--panel-2);cursor:pointer}' +
    '.op-card.on{border-color:var(--gold-a)}' +
    '.op-card .h{display:flex;justify-content:space-between;gap:8px;font-weight:800;font-size:12.5px}' +
    '.op-card .n{font-size:24px;font-weight:900;margin:4px 0 6px;font-variant-numeric:tabular-nums}.op-card .n small{font-size:12px;color:var(--text-3);font-weight:700;margin-left:4px}' +
    '.op-money{margin-left:auto;min-width:330px;border:1px solid var(--gold-line);border-radius:12px;padding:9px 14px;background:var(--panel-2)}' +
    '.op-money div{display:flex;justify-content:space-between;align-items:baseline;gap:18px;padding:3px 0}.op-hero .op-money span{font-size:12.5px;font-weight:700;color:var(--text-2)}.op-hero .op-money b{font-size:19px;color:var(--gold-a)}' +
    '.op-hero .op-money .x b{color:var(--bad)}.op-hero .op-money .t{border-top:1px solid var(--gold-line);margin-top:4px;padding-top:7px}.op-hero .op-money .t span{color:var(--text);font-weight:900;font-size:13.5px}.op-hero .op-money .t b{font-size:28px}' +
    '.op-c{display:flex;justify-content:space-between;gap:8px;align-items:baseline;margin-top:8px;padding-top:7px;border-top:1px solid var(--gold-line);font-size:11px;color:var(--text-3);font-weight:700}.op-c b{font-size:15px;font-weight:900;color:var(--gold-a);font-variant-numeric:tabular-nums}.op-c + .op-c{border-top:0;margin-top:0;padding-top:4px}.op-c.x b{color:var(--bad)}.op-c.t span{color:var(--text);font-weight:900}' +
    '.op-tile .c{display:block;font-size:12.5px;font-weight:900;color:var(--gold-a);margin-top:2px;font-variant-numeric:tabular-nums}.op-dayb .cc{font-size:11px;font-weight:800;color:var(--gold-a);margin-top:2px;font-variant-numeric:tabular-nums}' +
    '.op-card .d{font-size:11px;color:var(--text-3);font-weight:700;margin-top:6px}' +
    '.op-buy{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel-2);padding:12px 14px;margin:0 0 14px}.op-buy h3{margin:0 0 9px;font-size:13.5px;font-weight:900}.op-buy h3 small{font-size:11.5px;color:var(--text-3);font-weight:700;margin-left:8px}' +
    '.op-bt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.op-bt th{font-size:11px;color:var(--text-3);font-weight:800;text-align:right;padding:6px 10px;border-bottom:1px solid var(--gold-line);white-space:nowrap}.op-bt th:first-child,.op-bt td:first-child{text-align:left}.op-bt th em{display:block;font-style:normal;font-size:12.5px;color:var(--text)}' +
    '.op-bt td{text-align:right;padding:6px 10px;border-bottom:1px solid var(--gold-line);font-size:12px;font-weight:700;white-space:nowrap}.op-bt td b{display:inline-block;min-width:74px;color:var(--gold-a);font-weight:900}.op-bt td i{font-style:normal;color:var(--text-3)}.op-bt .sum td{font-size:14px;font-weight:900;border-bottom:0;padding-top:10px}.op-bt .sum td b{font-size:17px;min-width:92px}.op-bt .tot{background:rgba(242,176,53,.06)}' +
    '.op-tiles{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin:0 0 14px}' +
    '.op-tile{border:1px solid var(--gold-line);border-radius:12px;padding:11px 13px;background:var(--panel);cursor:pointer;text-align:left;font:inherit;color:var(--text)}' +
    '.op-tile.on{border-color:var(--gold-a);background:rgba(242,176,53,.06)}' +
    '.op-tile b{display:block;font-size:24px;font-weight:900;font-variant-numeric:tabular-nums}' +
    '.op-tile .k{font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);font-weight:800}' +
    '.op-tile .d{font-size:10.5px;color:var(--text-3);font-weight:700;margin-top:3px}' +
    '.op-tile.ok b{color:var(--ok)}.op-tile.bad b{color:var(--bad)}.op-tile.warn b{color:var(--warn)}' +
    '.op-strip{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;margin:0 0 10px}' +
    '.op-dayb{min-width:84px;border:1px solid var(--gold-line);border-radius:10px;padding:7px 9px;background:var(--panel);cursor:pointer;font:inherit;color:var(--text);text-align:left}' +
    '.op-dayb.on{border-color:var(--gold-a)}' +
    '.op-dayb .dd{font-size:10.5px;color:var(--text-3);font-weight:800}.op-dayb .nn{font-size:15px;font-weight:900;font-variant-numeric:tabular-nums}' +
    '.op-dayb .nn small{font-size:10.5px;color:var(--text-3);font-weight:700}' +
    '.op-dayb .mb{height:4px;border-radius:99px;background:var(--panel-2);margin-top:5px;overflow:hidden}.op-dayb .mb i{display:block;height:100%;background:var(--ok)}' +
    '.op-tbl{width:100%;border-collapse:collapse;font-size:12px;min-width:980px}' +
    '.op-tbl th{font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);text-align:left;padding:8px;border-bottom:1px solid var(--gold-line);cursor:pointer;white-space:nowrap}' +
    '.op-tbl td{padding:8px;border-bottom:1px solid var(--gold-line);vertical-align:top}' +
    '.op-tbl .r{text-align:right;font-variant-numeric:tabular-nums}' +
    '.op-t{max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}' +
    '.op-ss{font-size:10.5px;color:var(--text-3);font-weight:700;margin-top:2px}' +
    '.op-st{display:inline-block;border-radius:99px;padding:2px 9px;font-size:10.5px;font-weight:800;letter-spacing:.03em;border:1px solid var(--gold-line);white-space:nowrap}' +
    '.op-st.processed{color:var(--ok);border-color:rgba(47,177,112,.5)}' +
    '.op-st.pending{color:var(--warn);border-color:rgba(242,176,53,.5)}' +
    '.op-st.half{color:var(--warn);border-color:rgba(242,176,53,.5);border-style:dashed}' +
    '.op-st.no_link,.op-st.not_in_book{color:var(--bad);border-color:rgba(224,86,63,.5)}' +
    '.op-st.cancelled{color:var(--text-3);text-decoration:line-through}' +
    '.op-flag{display:inline-block;margin-left:5px;font-size:10px;font-weight:800;color:var(--bad)}' +
    '.op-flag.soft{color:var(--text-3)}' +
    '.op-copy{border:1px solid var(--gold-line);background:var(--panel-2);color:var(--text);border-radius:8px;padding:2px 8px;font:inherit;font-size:11px;font-weight:800;cursor:pointer}' +
    '.op-empty{padding:16px 0;color:var(--text-2);font-weight:700}' +
    '.op-note{font-size:11.5px;color:var(--text-3);font-weight:700;margin:10px 0 0}'
  );

  function opS(v) { return String(v == null ? '' : v).trim(); }
  function opGBP(v) { var n = Number(v); return isFinite(n) && n ? '£' + n.toFixed(2) : '—'; }
  function opPct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  /* the shift's day: the second shift works until 03:00 UK, so until then it is still yesterday (owner, 21 Dec) */
  function opToday() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date(Date.now() - 3 * 3600000)); }
  function opMoney(v) { return '£' + (Number(v) || 0).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function opEach(cost, n) { return n ? opMoney(cost / n) + ' an order' : ''; }
  function opUkTime(iso, withDay) {
    var d = new Date(iso || ''); if (isNaN(d.getTime())) return '';
    var o = { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
    if (withDay) { o.day = 'numeric'; o.month = 'short'; }
    return d.toLocaleString('en-GB', o);
  }
  var OP_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function opDayLabel(d) { d = opS(d); return d.length >= 10 ? Number(d.slice(8, 10)) + ' ' + (OP_MON[Number(d.slice(5, 7)) - 1] || '') : d; }
  function opShift(d, n) { return new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10); }

  /* one word a manager reads at a glance; the tooltip says what it rests on */
  var OP_STATE = {
    processed:   ['Processed', 'cost and AliExpress order number are both written'],
    pending:     ['Not processed', 'nothing bought yet — the buying link is there'],
    half:        ['Half done', 'one of cost / AliExpress order number is written, the other is not'],
    no_link:     ['No link', 'no AliExpress link anywhere — cannot be started until sourcing adds one'],
    not_in_book: ['Not in the book', 'eBay has this order, the day tab does not — the book is behind or the row was missed'],
    cancelled:   ['Cancelled', 'cancelled on eBay or drawn yellow in the book — out of every count']
  };
  var OP_TILES = [
    ['processed', 'Processed', 'ok', 'cost + order number written'],
    ['remaining', 'Not processed', 'bad', 'still to buy or still to write'],
    ['half', 'Half done', 'warn', 'cost or number, not both'],
    ['no_link', 'No link', 'bad', 'no buying link anywhere'],
    ['not_in_book', 'Not in the book', 'bad', 'eBay has it, the day tab does not'],
    ['late', 'Over 24 h', 'bad', 'not processed a day after it came'],
    ['tracked_unwritten', 'Tracked, not written', 'warn', 'tracking exists, cost/number missing'],
    ['unpaid', 'Buyer not paid', '', 'eBay says payment pending — do not buy yet'],
    ['cancel_request', 'Cancel request', 'warn', 'asked on eBay, so not processed'],
    ['cancelled', 'Cancelled', '', 'out of every count']
  ];
  function opMatches(r, f) {
    if (!f) return true;
    if (f === 'remaining') return r.state !== 'processed' && r.state !== 'cancelled';
    if (f === 'late') return !!r.late;
    if (f === 'cancel_request') return r.why === 'cancel_request';
    if (f === 'tracked_unwritten') return !!r.tracked && r.state !== 'processed' && r.state !== 'cancelled';
    if (f === 'unpaid') return !!r.unpaid && r.state !== 'processed';
    return r.state === f;
  }

  VIEWS.orderProcessing = {
    label: 'Order processing',
    icon: '<path d="M4 7h16l-1.5 11h-13z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/><path d="m9 13 2 2 4-4"/>',
    roles: OP_ROLES,
    order: 3.4,
    prefetch: function () { return api('ordersProcessing', {}); },
    render: function () {
      return '<div class="hgroup enter d1"><h1>Order <span class="goldtext">processing</span></h1>' +
          '<span class="sub">which orders are bought and written into the books, and what they cost on AliExpress · UK day · costs refreshed every 2 minutes</span>' +
          '<button class="minibtn" id="opRefresh" style="margin-left:auto">Refresh</button></div>' +
        '<div class="card enter d2"><div class="bd">' +
          '<div class="op-top">' +
            '<div class="op-day"><button class="minibtn" id="opPrev" title="the day before">‹</button>' +
              '<input type="date" id="opDate" autocomplete="off"><button class="minibtn" id="opNext" title="the day after">›</button>' +
              '<button class="minibtn" id="opToday">Today</button></div>' +
            '<span class="sp"></span><span class="op-sub" id="opAsOf" style="margin:0"></span></div>' +
          '<div class="op-chips" id="opAccts"></div>' +
          '<div id="opBody"><div class="spinner"></div></div>' +
        '</div></div>';
    },
    init: function () {
      OP.day = OP.day || opToday(); OP.filter = '';
      var di = $('opDate'); if (di) { di.value = OP.day; di.max = ukToday(); di.onchange = function () { if (this.value) { opGo(this.value); } }; }
      var b;
      if ((b = $('opPrev'))) b.onclick = function () { opGo(opShift(OP.day, -1)); };
      if ((b = $('opNext'))) b.onclick = function () { opGo(opShift(OP.day, 1)); };
      if ((b = $('opToday'))) b.onclick = function () { opGo(opToday()); };
      if ((b = $('opRefresh'))) b.onclick = function () { opLoad(true); };
      opLoad(true);
      /* the costs reach the engine every two minutes; today is live, a past day is history and needs no clock */
      adtPoll('opBody', 120000, function () { return OP.day >= opShift(opToday(), -1) ? opLoad(false) : Promise.resolve(); });
    }
  };

  function opGo(day) {
    var t = ukToday(); if (!day) return; if (day > t) day = t;
    OP.day = day; OP.filter = '';
    var di = $('opDate'); if (di) di.value = day;
    opLoad(true);
  }

  function opLoad(loud) {
    var box = $('opBody'); if (!box) return Promise.resolve();
    var key = ++OP.key;
    if (loud && !OP.data) box.innerHTML = '<div class="spinner"></div>';
    var pay = { day: OP.day }; if (OP.account) pay.account = OP.account;
    return api('ordersProcessing', pay).then(function (d) {
      if (key !== OP.key || !$('opBody')) return;
      OP.data = d || {}; OP.err = '';
      if (d && d.day && d.day !== OP.day) { OP.day = d.day; var di = $('opDate'); if (di) di.value = d.day; }
      opPaint();
    }).catch(function (e) {
      if (key !== OP.key || !$('opBody')) return;
      if (typeof navGone === 'function' && navGone(e)) return;
      OP.err = (e && e.message) || 'The board could not load.';
      if (!OP.data) { box.innerHTML = '<div class="op-empty">The board could not load: ' + esc(OP.err) + '</div>'; }
      else if (loud) { toast('Could not refresh — showing the last answer. ' + OP.err); }
    });
  }

  function opAcctChips(d) {
    var host = $('opAccts'); if (!host) return;
    var names = (d && d.all_accounts) || [];
    var h = '<button class="op-chip' + (OP.account ? '' : ' on') + '" data-op-acct="">All accounts</button>' +
      names.map(function (a) { return '<button class="op-chip' + (OP.account === a ? ' on' : '') + '" data-op-acct="' + esc(a) + '">' + esc(a) + '</button>'; }).join('');
    host.innerHTML = h;
    host.querySelectorAll('[data-op-acct]').forEach(function (bt) {
      bt.onclick = function () { OP.account = this.getAttribute('data-op-acct') || ''; OP.filter = ''; opLoad(true); };
    });
  }

  function opPaint() {
    var box = $('opBody'), d = OP.data; if (!box || !d) return;
    var T = d.totals || {}, rows = d.rows || [], today = d.day === (d.today || opToday());
    opAcctChips(d);
    var asOf = $('opAsOf');
    if (asOf) {
      asOf.textContent = 'updated ' + opUkTime(d.as_of) + ' UK' +
        (d.freshness && d.freshness.book_synced_at ? ' · books read ' + opUkTime(d.freshness.book_synced_at) : ' · books not mirrored for this day') +
        (d.freshness && d.freshness.cost_read_at ? ' · costs read ' + opUkTime(d.freshness.cost_read_at) : '') +
        (OP.err ? ' · last refresh failed' : '');
    }
    var pct = opPct(T.processed || 0, T.total || 0), money = T.cost_processed !== undefined;
    var h = '<div class="op-hero"><b>' + (T.processed || 0) + '</b><span>of ' + (T.total || 0) + ' orders processed' +
        (d.account ? ' · ' + esc(d.account) : ' · all accounts') + ' · ' + esc(opDayLabel(d.day)) + (today ? ' (today)' : '') + '</span>' +
        (money ? '<div class="op-money">' +
          '<div title="the Cost column of the processed orders, added up"><span>Order cost · ' + (T.processed || 0) + ' orders' + (T.processed ? ' · ' + opEach(T.cost_processed, T.processed) : '') + '</span><b>' + opMoney(T.cost_processed) + '</b></div>' +
          '<div class="x" title="cancelled orders that were already bought on AliExpress"><span>Cancelled order cost · ' + (T.cancelled_paid || 0) + ' already paid</span><b>' + opMoney(T.cost_cancelled) + '</b></div>' +
          '<div class="t" title="order cost + cancelled order cost"><span>Total cost · ' + ((T.processed || 0) + (T.cancelled_paid || 0)) + ' orders</span><b>' + opMoney(T.cost_total) + '</b></div></div>' : '') + '</div>' +
      opBar(T, pct < 50 && today) +
      '<div class="op-sub">' + pct + '% · ' + (T.remaining || 0) + ' not processed' + (T.cancelled ? ' · ' + T.cancelled + ' cancelled, out of the count' : '') +
        (T.value ? ' · ' + opMoney(T.value_processed) + ' of ' + opMoney(T.value) + ' eBay sales value processed' : '') + '</div>';

    /* one card per account — press it to narrow the page to that book */
    var accts = d.accounts || [];
    if (accts.length) {
      h += '<div class="op-cards">' + accts.map(function (a) {
        var p2 = opPct(a.processed, a.total), on = OP.account === a.account;
        return '<div class="op-card' + (on ? ' on' : '') + '" data-op-card="' + esc(a.account) + '" title="' + (on ? 'press again for all accounts' : 'only ' + esc(a.account)) + '">' +
          '<div class="h"><span>' + esc(a.account) + '</span><span style="color:var(--text-3)">' + p2 + '%</span></div>' +
          '<div class="n">' + a.processed + '<small>of ' + a.total + ' processed</small></div>' +
          opBar(a) +
          '<div class="d">' + (a.remaining ? a.remaining + ' not yet' : 'all done') + '</div>' + opWhy(a) +
          (money ? '<div class="op-c" title="AliExpress cost of the processed orders"><span>Ali cost' + (a.processed ? ' · ' + opEach(a.cost_processed, a.processed) : '') + '</span><b>' + opMoney(a.cost_processed) + '</b></div>' +
            (a.cancelled_paid ? '<div class="op-c x" title="cancelled orders that were already bought on AliExpress"><span>Cancelled cost · ' + a.cancelled_paid + ' paid</span><b>' + opMoney(a.cost_cancelled) + '</b></div>' +
              '<div class="op-c t"><span>Total cost</span><b>' + opMoney(a.cost_total) + '</b></div>' : '') : '') + '</div>';
      }).join('') + '</div>';
    }

    if (money && d.bought) h += opBuyBox(d, T);

    /* the buckets, every one a button that filters the table */
    h += '<div class="op-tiles">' + OP_TILES.filter(function (t) { return t[0] === 'processed' || t[0] === 'remaining' || (T[t[0]] || 0) > 0 || t[0] === 'no_link' || t[0] === 'not_in_book' || t[0] === 'half'; })
      .map(function (t) {
        var n = T[t[0]] || 0, cls = n ? t[2] : '';
        var tc = !money ? '' : t[0] === 'processed' ? opMoney(T.cost_processed) + ' Ali cost' : (t[0] === 'cancelled' && T.cancelled_paid) ? T.cancelled_paid + ' paid · ' + opMoney(T.cost_cancelled) : (t[0] === 'half' && T.cost_half) ? opMoney(T.cost_half) + ' cost, no number yet' : '';
        return '<button class="op-tile ' + cls + (OP.filter === t[0] ? ' on' : '') + '" data-op-f="' + t[0] + '" title="' + esc(t[3]) + '"><span class="k">' + esc(t[1]) + '</span><b>' + n + '</b>' + (tc ? '<span class="c">' + tc + '</span>' : '') + '<span class="d">' + esc(t[3]) + '</span></button>';
      }).join('') + '</div>';

    /* day to day: the last 14 days by the same rule */
    var strip = d.strip || [];
    if (strip.length) {
      h += '<div class="op-sub" style="margin:0 0 4px">Day to day · press a day to open it</div><div class="op-strip">' + strip.map(function (s) {
        var p3 = opPct(s.processed, s.came);
        return '<button class="op-dayb' + (s.day === d.day ? ' on' : '') + '" data-op-day="' + esc(s.day) + '" title="' + s.processed + ' of ' + s.came + ' processed">' +
          '<div class="dd">' + esc(opDayLabel(s.day)) + (s.day === d.today ? ' · today' : '') + '</div>' +
          '<div class="nn">' + s.processed + '<small> / ' + s.came + '</small></div>' +
          (s.cost !== undefined ? '<div class="cc" title="AliExpress cost of the processed orders">' + opMoney(s.cost) + '</div>' : '') +
          '<div class="mb"><i style="width:' + p3 + '%;' + (p3 < 100 && s.day !== d.today ? 'background:var(--warn)' : '') + '"></i></div></button>';
      }).join('') + '</div>';
    }

    /* the rows */
    var list = rows.filter(function (r) { return opMatches(r, OP.filter); });
    var hasBuyer = rows.some(function (r) { return r.buyer !== undefined; }), hasCost = rows.some(function (r) { return r.cost !== undefined; });
    var fdef = OP.filter ? OP_TILES.filter(function (t) { return t[0] === OP.filter; })[0] : null;
    h += '<div class="op-sub" style="margin:6px 0 8px">' + (fdef ? '<b>' + esc(fdef[1]) + '</b> · ' + list.length + ' of ' + rows.length + ' orders · <a href="#orderProcessing" data-op-f="">show all</a>' : rows.length + ' orders on ' + esc(opDayLabel(d.day)) + ' · problems first, then the rest, oldest first') +
      (hasCost ? ' · AliExpress cost of these ' + opMoney(list.reduce(function (t, r) { return t + (r.state === 'cancelled' && !r.ali_order ? 0 : Number(r.cost) || 0); }, 0)) : '') + '</div>';
    if (!list.length) {
      h += '<div class="op-empty">' + (rows.length ? 'Nothing in this bucket.' : (today ? 'No orders yet today' : 'No orders on this day') + (d.account ? ' for ' + esc(d.account) : '') + '.') + '</div>';
    } else {
      h += '<div class="scroll"><table class="op-tbl ir-tbl"><thead><tr>' +
        '<th>Status</th><th>Order</th><th>Account</th><th>Item</th>' + (hasBuyer ? '<th>Buyer</th>' : '') +
        '<th class="r">Value</th><th>Came (UK)</th>' + (hasCost ? '<th class="r">Ali cost</th>' : '') + '<th>Ali order</th><th>Book row</th><th>Link</th></tr></thead><tbody>' +
        list.map(opRow.bind(null, hasBuyer, hasCost)).join('') + '</tbody></table></div>';
    }
    h += '<div class="op-note">' + esc(d.rule || '') + ' · eBay orders every 5 min · AliExpress costs and order numbers every 2 min (every 10 min from 03:00 to 09:00 UK) · the books’ full rows every 15 min.</div>';
    box.innerHTML = h;

    box.querySelectorAll('[data-op-f]').forEach(function (bt) {
      bt.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); var f = this.getAttribute('data-op-f') || ''; OP.filter = (OP.filter === f) ? '' : f; opPaint(); };
    });
    box.querySelectorAll('[data-op-b]').forEach(function (bt) {
      bt.onclick = function () { var k = this.getAttribute('data-op-b') || ''; OP.buy = OP.buy === k ? '' : k; opPaint(); };
    });
    box.querySelectorAll('[data-op-card]').forEach(function (c) {
      c.onclick = function () { var a = this.getAttribute('data-op-card') || ''; OP.account = (OP.account === a) ? '' : a; OP.filter = ''; opLoad(true); };
    });
    box.querySelectorAll('[data-op-day]').forEach(function (bt) { bt.onclick = function () { opGo(this.getAttribute('data-op-day')); }; });
    box.querySelectorAll('[data-op-copy]').forEach(function (bt) {
      bt.onclick = function () {
        var txt = this.getAttribute('data-op-copy') || '', me = this;
        var ok = function () { me.textContent = 'copied ✓'; setTimeout(function () { me.textContent = '📋 ' + txt; }, 1200); };
        try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(ok, function () { toast('Copy failed'); }); } else { toast(txt); } } catch (e) { toast(txt); }
      };
    });
  }

  function opBuyLabel(k) { return String(k).split('/').map(opDayLabel).join(' or '); }
  /* the bar: bought in green, then the orders left because of a cancellation in the sheet's own colours, the rest open */
  function opBar(c, warn) {
    var w = c.why || {}, y = w.cancelled_yellow || 0, o = (w.cancelled_orange || 0) + (w.cancel_request || 0);
    var all = (c.total || 0) + y + (w.cancelled_orange || 0);
    var seg = function (n, css, tip) { return n ? '<i style="width:' + (100 * n / all) + '%;' + css + '" title="' + tip + '"></i>' : ''; };
    return '<div class="op-bar">' + (c.processed ? '<i class="' + (warn ? 'warn' : '') + '" style="width:' + (100 * c.processed / all) + '%"></i>' : '') +
      seg(o, 'background:#ff9900', o + ' left: cancellation') + seg(y, 'background:#ffff00', y + ' left: cancelled, yellow in the sheet') + '</div>';
  }
  /* why the rest were left, one line a reason */
  function opWhy(c) {
    var w = c.why || {}, L = function (n, col, t) { return n ? '<div class="op-why"><i style="background:' + col + '"></i><span><b>' + n + '</b> ' + t + '</span></div>' : ''; };
    return L(w.cancel_request, '#ff9900', 'cancel request on eBay, so not processed') +
      L(w.cancelled_orange, '#ff9900', 'cancelled, so not processed') +
      L(w.cancelled_yellow, '#ffff00', 'cancelled (yellow in the sheet), so not processed') +
      L(w.open, 'var(--text-3)', 'still to buy: link is there, no cancel request') +
      L(w.no_link, 'var(--bad)', 'no buying link') + L(w.not_in_book, 'var(--bad)', 'not in the order sheet') +
      L(w.half, 'var(--warn)', 'half done: cost or number missing') + L(w.unpaid, 'var(--text-3)', 'buyer has not paid yet');
  }
  /* everything bought on this day, whatever day the order came: one column an order day, then the day's total. Every number
     opens its orders. A purchase whose day is not certain stands in its own column, outside the total. */
  function opBuyBox(d, T) {
    var B = d.bought, today = d.today || opToday(), days = B.days.slice(), U = B.unsure;
    var need = function (k) { if (!days.some(function (g) { return g.day === k; })) days.push({ day: k, orders: 0, cost: 0, accounts: {} }); };
    need(d.day); need(opShift(d.day, -1));
    days.sort(function (a, b) { return a.day < b.day ? 1 : -1; });
    var old = function (k) {
      var n = Math.round((Date.parse(d.day + 'T12:00:00Z') - Date.parse(k + 'T12:00:00Z')) / 86400000);
      return n < 0 ? 'came after midnight' : n === 0 ? 'same day' : n + (n === 1 ? ' day old' : ' days old');
    };
    var cell = function (x, a, k) { return x && x.orders ? '<button data-op-b="' + esc(a + '|' + k) + '"' + (OP.buy === a + '|' + k ? ' class="on"' : '') + ' title="show these orders">' + x.orders + ' order' + (x.orders === 1 ? '' : 's') + ' <b>' + opMoney(x.cost) + '</b></button>' : '<i>—</i>'; };
    var left = function (n) { return n ? '<span style="color:var(--bad)">' + n + '</span>' : '<i>0</i>'; };
    var rem = {}, names = [];
    (d.accounts || []).forEach(function (a) { rem[a.account] = a.remaining; names.push(a.account); });
    (d.account ? [d.account] : d.all_accounts || []).concat(Object.keys(B.accounts), Object.keys(U.accounts)).forEach(function (a) { if (a && names.indexOf(a) < 0) names.push(a); });
    names.sort(function (a, b) { return ((B.accounts[b] || {}).cost || 0) - ((B.accounts[a] || {}).cost || 0) || a.localeCompare(b); });
    var line = function (name, key, get, un, r) {
      return '<td>' + esc(name) + '</td>' + days.map(function (g) { return '<td>' + cell(get(g), key, g.day) + '</td>'; }).join('') + '<td class="tot">' + cell(get(B), key, 'all') + '</td>' +
        (U.orders ? '<td>' + cell(un, key, 'unsure') + '</td>' : '') + '<td>' + left(r) + '</td>';
    };
    var lab = opDayLabel(d.day);
    var h = '<div class="op-buy"><h3>Everything bought on ' + esc(lab) + (d.day === today ? ' (today)' : '') + ', by the day the order came<small>bought 3 am to 3 am UK · orders of any day' +
      (B.cancelled ? ' · includes ' + B.cancelled + ' cancelled, already paid' : '') + ' · press a number to see its orders</small></h3><div class="scroll"><table class="op-bt"><thead><tr><th>Account</th>' +
      days.map(function (g) { return '<th><em>Orders of ' + esc(opDayLabel(g.day)) + '</em>' + old(g.day) + '</th>'; }).join('') +
      '<th class="tot"><em>Total spent on ' + esc(lab) + '</em>orders of all days</th>' + (U.orders ? '<th><em>Buying day not certain</em>not in the total</th>' : '') +
      '<th><em>Still to buy</em>of ' + esc(lab) + ' orders</th></tr></thead><tbody>' +
      names.map(function (a) { return '<tr>' + line(a, a, function (g) { return g.accounts[a]; }, U.accounts[a], rem[a] || 0) + '</tr>'; }).join('') +
      '<tr class="sum">' + line(d.account || 'All accounts', '', function (g) { return g; }, U, T.remaining) + '</tr></tbody></table></div>';
    var pick = opS(OP.buy).split('|');
    if (OP.buy) {
      var L = B.rows.filter(function (r) { return (!pick[0] || r.account === pick[0]) && (pick[1] === 'unsure' ? r.unsure : !r.unsure && (pick[1] === 'all' || r.came === pick[1])); });
      if (L.length) h += '<h3 style="margin-top:14px">' + esc(pick[0] || 'All accounts') + '<small>' + (pick[1] === 'all' ? 'orders of all days' : pick[1] === 'unsure' ? 'buying day not certain' : 'orders of ' + esc(opDayLabel(pick[1]))) +
        ' · ' + L.length + ' · ' + opMoney(L.reduce(function (t, r) { return t + r.cost; }, 0)) + '</small> <button class="minibtn" data-op-b="">Close</button></h3>' +
        '<div class="scroll" style="max-height:420px;overflow:auto"><table class="op-tbl"><thead><tr><th>Order</th><th>Account</th><th>Item</th><th>Came (UK)</th><th>Bought (UK)</th><th class="r">Ali cost</th><th>Ali order</th></tr></thead><tbody>' +
        L.map(function (r) {
          return '<tr><td>' + esc(r.order_id) + (r.cancelled ? '<div class="op-ss" style="color:#ff9900">cancelled, already paid</div>' : '') + '</td><td>' + esc(r.account) + '</td><td><div class="op-t" title="' + esc(r.title) + '">' + esc(r.title) + '</div></td><td>' + opUkTime(r.created_at, true) +
            '</td><td>' + (r.placed_at ? opUkTime(r.placed_at, true) : esc(opBuyLabel(r.placed_day)) + '<div class="op-ss">time not recorded</div>') + '</td><td class="r">' + opMoney(r.cost) + '</td><td>' + esc(r.ali_order) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    return h + '</div>';
  }

  function opRow(hasBuyer, hasCost, r) {
    var st = OP_STATE[r.state] || [r.state, ''];
    var flags = '';
    if (r.why === 'cancel_request') flags += '<div class="op-ss" style="color:#ff9900">cancel request' + (r.cancel_asked_by ? ' by the ' + esc(r.cancel_asked_by) : '') + (r.cancel_asked_at ? ' · ' + opUkTime(r.cancel_asked_at, true) : '') + '</div>';
    if (r.late && r.state !== 'processed' && r.state !== 'cancelled') flags += '<span class="op-flag" title="not processed ' + r.hours_open + ' hours after it came">' + r.hours_open + ' h</span>';
    if (r.tracked && r.state !== 'processed' && r.state !== 'cancelled') flags += '<span class="op-flag" title="a tracking number exists, but cost / order number were never written">tracked</span>';
    if (r.unpaid && r.state !== 'processed') flags += '<span class="op-flag soft" title="eBay: ' + esc(r.payment_status) + ' — the buyer has not paid; do not buy yet">unpaid</span>';
    var item = r.item_id
      ? '<a href="https://www.ebay.co.uk/itm/' + esc(r.item_id) + '" target="_blank" rel="noopener noreferrer" style="color:inherit"><div class="op-t" title="' + esc(r.title) + '">' + esc(r.title || r.item_id) + '</div></a>'
      : '<div class="op-t" title="' + esc(r.title) + '">' + esc(r.title || '—') + '</div>';
    var ali = r.ali_order
      ? '<button class="op-copy" data-op-copy="' + esc(r.ali_order) + '" title="copy the AliExpress order number">📋 ' + esc(r.ali_order) + '</button>'
      : '<span style="color:var(--text-3)">—</span>';
    var link = r.ali_link ? '<a href="' + esc(safeUrl(r.ali_link)) + '" target="_blank" rel="noopener noreferrer">Ali link</a>'
      : (r.sup_link ? '<a href="' + esc(safeUrl(r.sup_link)) + '" target="_blank" rel="noopener noreferrer" title="' + esc(r.current_sup || 'the sourcing link') + '">buying link</a>'
      : '<span style="color:var(--bad);font-weight:800">none</span>');
    var book = r.in_book ? '<span class="mono">' + esc(r.book_tab) + (r.book_row ? ' · row ' + r.book_row : '') + '</span>' + (r.book_status ? '<div class="op-ss">' + esc(r.book_status) + '</div>' : '')
      : '<span style="color:var(--bad);font-weight:800">not in the book</span>';
    return '<tr>' +
      '<td><span class="op-st ' + esc(r.state) + '" title="' + esc(st[1]) + '">' + esc(st[0]) + '</span>' + flags + '</td>' +
      '<td class="mono"><a href="https://www.ebay.co.uk/sh/ord/details?orderid=' + encodeURIComponent(r.order_id) + '" target="_blank" rel="noopener noreferrer" style="color:inherit">' + esc(r.order_id) + '</a>' +
        (r.ebay_status ? '<div class="op-ss">' + esc(r.ebay_status) + '</div>' : '') + '</td>' +
      '<td>' + esc(r.account) + '</td>' +
      '<td>' + item + (r.qty > 1 ? '<div class="op-ss">× ' + r.qty + '</div>' : '') + '</td>' +
      (hasBuyer ? '<td>' + esc(r.buyer || '') + '</td>' : '') +
      '<td class="r mono">' + opGBP(r.sold) + '</td>' +
      '<td>' + esc(opUkTime(r.created_at, true) || '—') + '</td>' +
      (hasCost ? '<td class="r mono">' + (r.cost ? opGBP(r.cost) : '<span style="color:var(--text-3)">—</span>') + '</td>' : '') +
      '<td>' + ali + (r.placed_day ? '<div class="op-ss">bought ' + esc(opBuyLabel(r.placed_day)) + '</div>' : '') + '</td>' +
      '<td>' + book + '</td>' +
      '<td>' + link + '</td></tr>';
  }
})();

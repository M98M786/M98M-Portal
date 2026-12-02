/* view-tracking.js — Orders · Tracking (owner, 2 Dec 2026).
 *
 * "Build a Tracking page: the day's orders, how many left China, arrived in the UK, are with the
 * national courier, the local courier, out for delivery, delivered, refused — each and every detail
 * in boxes. Check all trackings three times a day and update the system: where each order is, which
 * is lost, which has an issue, with its description. Today, yesterday, the last ten days, back a
 * month, and account to account."
 *
 * The page is the team's ORDER CHECK SHEET done by the engine: each row of that sheet was a day's
 * orders rechecked by hand at the China / UK / courier / delivered stage. Here the engine reads the
 * global tracking for every tracking number the accounts' eBay fulfilments carry, every eight hours
 * until the parcel is delivered, and this page counts what it found, by order day and by account.
 *
 * Everything is a box the reader presses: window boxes, account boxes, the stage boxes and the
 * trouble boxes. Nothing is listed until a box is pressed; pressing a lit box puts the list away.
 * Every figure comes from one engine answer (trackingBoard); nothing is added up in this file. */
(function () {
  'use strict';
  var TK_ROLES = ['Order Processor', 'Management', 'Ops Head', 'Team Lead', 'Customer Service', 'Admin'];
  var TK = { win: 'd10', from: '', to: '', account: '', box: '', day: '', data: null, busy: false, err: '', open: {}, timer: null };
  function q(id) { return document.getElementById(id); }
  function n0(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function cnt(v) { return String(n0(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function pct(a, b) { return b ? Math.round(n0(a) / n0(b) * 100) + '%' : '—'; }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function niceDay(ymd) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || '')); return m ? (Number(m[3]) + ' ' + MON[Number(m[2]) - 1]) : String(ymd || ''); }
  function niceAt(iso) {
    if (!iso) return '';
    var d = new Date(iso); if (isNaN(d)) return String(iso).slice(0, 16);
    try {
      var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d), g = {};
      p.forEach(function (x) { g[x.type] = x.value; });
      return g.day + ' ' + g.month + ' ' + g.hour + ':' + g.minute;
    } catch (e) { return d.toISOString().slice(0, 16).replace('T', ' '); }
  }
  function ago(iso) { if (!iso) return 'never'; var m = Math.round((Date.now() - Date.parse(iso)) / 60000); if (!isFinite(m)) return ''; if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; var h = Math.floor(m / 60); if (h < 48) return h + ' h ' + (m % 60) + ' min ago'; return Math.floor(h / 24) + ' days ago'; }

  VIEW_CSS.push(
    '.tk-fresh{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:12px;color:var(--text-2);margin:0 0 12px}.tk-fresh b{color:var(--text-1)}.tk-fresh .tk-dot{width:8px;height:8px;border-radius:50%;background:var(--ok,#5cb85c);display:inline-block;margin-right:4px}.tk-fresh .tk-dot.warn{background:var(--warn,#e0a800)}.tk-fresh .tk-dot.bad{background:var(--bad,#d9534f)}',
    '.tk-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px}.tk-chip{border:1px solid var(--gold-line);background:var(--panel);color:var(--text-2);border-radius:99px;padding:5px 12px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer}.tk-chip.on{border-color:var(--gold-a);color:var(--gold-a);background:rgba(212,175,55,.08)}.tk-chip .k{opacity:.7;font-weight:700;margin-left:4px}',
    '.tk-chips input[type=date]{background:var(--panel);border:1px solid var(--gold-line);color:var(--text-1);border-radius:8px;padding:4px 8px;font:inherit;font-size:12px}.tk-chips .tk-lbl{font-size:11px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.04em;margin-right:2px}',
    '.tk-sec{font-size:11px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.06em;margin:14px 0 8px}',
    '.tk-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-bottom:6px}',
    '.tk-tile{border:1px solid var(--gold-line);background:var(--panel);border-radius:12px;padding:10px 12px;cursor:pointer;text-align:left;font:inherit;color:inherit;position:relative;transition:border-color .15s}.tk-tile:hover{border-color:var(--gold-a)}.tk-tile.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}',
    '.tk-tile .t{font-size:10.5px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.04em;line-height:1.2}.tk-tile .v{font-size:22px;font-weight:900;color:var(--text-1);margin:4px 0 2px;letter-spacing:-.02em}.tk-tile .s{font-size:10.5px;color:var(--text-3);line-height:1.3}',
    '.tk-tile.bad .v{color:var(--bad,#e5533d)}.tk-tile.bad{border-color:rgba(229,83,61,.45)}.tk-tile.warn .v{color:var(--warn,#e0a800)}.tk-tile.warn{border-color:rgba(224,168,0,.4)}.tk-tile.ok .v{color:var(--ok,#4fbf6a)}.tk-tile.zero .v{color:var(--text-3)}.tk-tile.zero{opacity:.75}',
    '.tk-table{width:100%;border-collapse:collapse;font-size:12px}.tk-table th{font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--text-3);font-weight:800;text-align:right;padding:6px 8px;border-bottom:1px solid var(--gold-line);white-space:nowrap}.tk-table th:first-child,.tk-table td:first-child{text-align:left}.tk-table td{padding:7px 8px;border-bottom:1px solid rgba(255,255,255,.05);text-align:right;white-space:nowrap}.tk-table tr.tk-row{cursor:pointer}.tk-table tr.tk-row:hover td{background:rgba(212,175,55,.06)}.tk-table tr.on td{background:rgba(212,175,55,.12)}.tk-table td.bad{color:var(--bad,#e5533d);font-weight:800}.tk-table td.warn{color:var(--warn,#e0a800);font-weight:800}.tk-table td.dim{color:var(--text-3)}',
    '.tk-wrap{overflow:auto}',
    '.tk-list{display:flex;flex-direction:column;gap:8px}.tk-o{border:1px solid var(--gold-line);background:var(--panel);border-radius:12px;padding:10px 12px}.tk-o.bad{border-color:rgba(229,83,61,.5)}.tk-o.warn{border-color:rgba(224,168,0,.45)}.tk-o.ok{border-color:rgba(79,191,106,.35)}',
    '.tk-o .tk-h{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;font-size:12px}.tk-o .tk-h b{font-size:12.5px;color:var(--text-1)}.tk-o .tk-h .mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11.5px;color:var(--text-2)}.tk-o .tk-h .dim{color:var(--text-3)}',
    '.tk-pill{display:inline-block;border-radius:99px;padding:2px 9px;font-size:10.5px;font-weight:800;border:1px solid var(--gold-line);color:var(--text-2)}.tk-pill.st{border-color:rgba(138,180,255,.5);color:#9fc1ff}.tk-pill.ok{border-color:rgba(79,191,106,.5);color:#6fd98a}.tk-pill.bad{border-color:rgba(229,83,61,.55);color:#ff8a76}.tk-pill.warn{border-color:rgba(224,168,0,.55);color:#f1c54a}',
    '.tk-o .tk-s{font-size:12px;color:var(--text-2);margin-top:5px;line-height:1.45}.tk-o .tk-s .late{color:var(--bad,#e5533d);font-weight:800}',
    '.tk-o .tk-ev{margin-top:6px;border-top:1px dashed var(--gold-line);padding-top:6px;display:none}.tk-o.open .tk-ev{display:block}.tk-ev table{font-size:11.5px;border-collapse:collapse}.tk-ev td{padding:2px 10px 2px 0;vertical-align:top;color:var(--text-2)}.tk-ev td:first-child{white-space:nowrap;color:var(--text-3)}.tk-ev td.mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:10.5px;color:var(--text-3)}',
    '.tk-o .tk-tog{background:none;border:0;color:var(--gold-a);font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;padding:0;margin-left:auto}',
    '.tk-rules{font-size:12px;color:var(--text-2);line-height:1.5}.tk-rules b{color:var(--text-1)}.tk-rules .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:4px 16px;margin-top:6px}',
    '.tk-empty{font-size:12.5px;color:var(--text-3);padding:14px 4px}.tk-err{border:1px solid rgba(229,83,61,.5);border-radius:10px;padding:10px 12px;font-size:12.5px;color:var(--text-2);margin-bottom:10px}'
  );

  var WINS = [['today', 'Today'], ['yesterday', 'Yesterday'], ['d10', 'Last 10 days'], ['d30', 'Last 30 days'], ['custom', 'Custom']];
  var STAGE_TILES = [
    ['orders', 'Orders', 'the day’s orders, cancellations left out', ''],
    ['no_tracking', 'No tracking yet', 'no tracking number on the order', 'warn'],
    ['unchecked', 'Not read yet', 'number known, the engine has not read it from the global tracking yet', ''],
    ['no_scan', 'Not scanned yet', 'number known and read, no scan recorded by the global tracking', ''],
    ['in_china', 'In China', 'scanned, not yet left the departure country', ''],
    ['left_china', 'Left China', 'in the air or at sea, not yet arrived in the UK', ''],
    ['arrived_uk', 'Arrived in UK', 'arrived, in import customs or waiting for the courier scan', ''],
    ['customs_cleared', 'Cleared customs', 'departed from customs, not yet with a courier', ''],
    ['national', 'National courier', 'received by the delivery company (Evri, Yodel, InPost, DHL…)', ''],
    ['local', 'Local courier', 'at the local delivery depot or parcel shop', ''],
    ['out_for_delivery', 'Out for delivery', 'with the driver today', ''],
    ['delivered', 'Delivered', 'signed, delivered or collected', 'ok']
  ];
  var FLAG_TILES = [
    ['problems', 'Needs eyes', 'every order with any problem below', 'bad'],
    ['late', 'Late vs rule', 'behind the day rule for its stage', 'bad'],
    ['customs_stuck', 'Customs stuck', 'import clearance started and not finished', 'bad'],
    ['attempt_failed', 'Delivery failed', 'attempt unsuccessful, not at home, no access', 'warn'],
    ['address', 'Address problem', 'wrong, incomplete or queried address', 'warn'],
    ['refused', 'Refused', 'the buyer refused the parcel', 'bad'],
    ['returned', 'Returned', 'going back to the sender', 'bad'],
    ['awaiting_collection', 'Awaiting collection', 'at a parcel shop or locker for the buyer', 'warn'],
    ['delayed', 'Delayed', 'the courier reports a delay or a redirect', 'warn'],
    ['customs_hold', 'Held at customs', 'customs inspection, duty or query', 'bad'],
    ['no_move', 'No movement', 'no new scan for days', 'warn'],
    ['lost', 'Possibly lost', 'no scan for a long time, not delivered', 'bad'],
    ['exception', 'Exception', 'abnormal, damaged, lost or cancelled by the courier', 'bad']
  ];
  var STAGE_SHORT = { no_tracking: 'No trk', no_scan: 'No scan', in_china: 'China', left_china: 'Left CN', arrived_uk: 'In UK', customs_cleared: 'Customs ok', national: 'National', local: 'Local', out_for_delivery: 'OFD', delivered: 'Delivered' };

  VIEWS.tracking = {
    label: 'Tracking',
    icon: '<path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2"/>',
    roles: TK_ROLES,
    order: 11.5,
    render: function () {
      return '<div class="hgroup enter d1"><h1>Tracking</h1>' +
        '<span class="sub">Where every order’s parcel is — China, the UK, the courier, the door — read from the global tracking three times a day</span>' +
        '<button class="minibtn" id="tkRefresh" style="margin-left:auto">Refresh</button></div>' +
        '<div class="tk-fresh" id="tkFresh"><span class="spinner" style="width:14px;height:14px"></span> reading…</div>' +
        '<div class="card enter d1" style="margin-bottom:14px"><div class="bd">' +
          '<div class="tk-chips" id="tkWins"></div>' +
          '<div class="tk-chips" id="tkAccts"></div>' +
          '<div id="tkErr"></div>' +
          '<div class="tk-sec">Where the parcels are <span class="hint" id="tkScope"></span></div>' +
          '<div class="tk-tiles" id="tkStages"></div>' +
          '<div class="tk-sec">Needs eyes</div>' +
          '<div class="tk-tiles" id="tkFlags"></div>' +
        '</div></div>' +
        '<div class="card enter d1" style="margin-bottom:14px"><div class="hd">Day by day <span class="hint">each order day, as the check sheet counts it · press a day to look at that day alone</span></div><div class="bd tk-wrap" id="tkDays"></div></div>' +
        '<div class="card enter d1" style="margin-bottom:14px"><div class="hd">Account to account <span class="hint">the same window, one line per account</span></div><div class="bd tk-wrap" id="tkByAcct"></div></div>' +
        '<div class="card enter d1" style="margin-bottom:14px"><div class="hd" id="tkListHd">Orders</div><div class="bd" id="tkList"><div class="tk-empty">Press a box above to see those orders here.</div></div></div>' +
        '<div class="card enter d1"><div class="hd">How this page is made</div><div class="bd tk-rules" id="tkRules"></div></div>';
    },
    init: function () {
      TK.data = null; TK.err = ''; TK.box = ''; TK.day = ''; TK.open = {};
      try { var saved = JSON.parse(localStorage.getItem('tk.win') || '{}'); if (saved.win) { TK.win = saved.win; TK.from = saved.from || ''; TK.to = saved.to || ''; } if (saved.account !== undefined) TK.account = saved.account; } catch (e) {}
      drawWins(); drawAccts([]);
      q('tkRefresh').onclick = function () { load(true); };
      load(false);
      if (TK.timer) clearInterval(TK.timer);
      TK.timer = setInterval(function () {
        if (String(location.hash || '').replace(/^#/, '').split('?')[0] !== 'tracking') { clearInterval(TK.timer); TK.timer = null; return; }
        if (document.hidden) return;
        load(false, true);
      }, 300000);
    }
  };

  function remember() { try { localStorage.setItem('tk.win', JSON.stringify({ win: TK.win, from: TK.from, to: TK.to, account: TK.account })); } catch (e) {} }
  function payload(fresh) {
    var p = { window: TK.win, account: TK.account, box: TK.box, day: TK.day };
    if (TK.win === 'custom') { p.from = TK.from; p.to = TK.to; }
    if (fresh) p._fresh = 1;
    return p;
  }
  function load(fresh, quiet) {
    if (TK.busy) return Promise.resolve();
    TK.busy = true;
    if (!quiet) { var f = q('tkFresh'); if (f && !TK.data) f.innerHTML = '<span class="spinner" style="width:14px;height:14px"></span> reading…'; }
    return api('trackingBoard', payload(fresh)).then(function (d) {
      TK.data = d; TK.err = ''; TK.busy = false; paint();
    })['catch'](function (e) {
      TK.busy = false; TK.err = String((e && e.message) || e || 'request failed');
      var el = q('tkErr'); if (el) el.innerHTML = '<div class="tk-err"><b>The engine did not answer.</b> ' + esc(TK.err) + ' — press Refresh.</div>';
      var f = q('tkFresh'); if (f && !TK.data) f.innerHTML = '';
    });
  }
  function pick(changes) {
    Object.keys(changes).forEach(function (k) { TK[k] = changes[k]; });
    remember(); drawWins();
    load(false);
  }

  function drawWins() {
    var el = q('tkWins'); if (!el) return;
    var h = '<span class="tk-lbl">Order days</span>';
    WINS.forEach(function (w) { h += '<button class="tk-chip' + (TK.win === w[0] ? ' on' : '') + '" data-tkwin="' + w[0] + '">' + esc(w[1]) + '</button>'; });
    if (TK.win === 'custom') {
      h += '<input type="date" id="tkFrom" value="' + esc(TK.from) + '"> <span class="tk-lbl">to</span> <input type="date" id="tkTo" value="' + esc(TK.to) + '"> <button class="minibtn" id="tkApply">Apply</button>';
    }
    if (TK.day) h += '<button class="tk-chip on" data-tkday-clear="1" title="back to the whole window">Day: ' + esc(niceDay(TK.day)) + ' ×</button>';
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkwin]'), function (b) {
      b.onclick = function () {
        var w = this.getAttribute('data-tkwin');
        if (w === 'custom') { TK.win = 'custom'; if (!TK.from) { var t = new Date(); TK.to = t.toISOString().slice(0, 10); t.setUTCDate(t.getUTCDate() - 29); TK.from = t.toISOString().slice(0, 10); } drawWins(); return; }
        pick({ win: w, day: '', box: TK.box });
      };
    });
    var ap = q('tkApply'); if (ap) ap.onclick = function () { var f = q('tkFrom').value, t = q('tkTo').value; if (!f || !t) return; pick({ win: 'custom', from: f, to: t, day: '' }); };
    var dc = el.querySelector('[data-tkday-clear]'); if (dc) dc.onclick = function () { pick({ day: '' }); };
  }
  function drawAccts(list) {
    var el = q('tkAccts'); if (!el) return;
    var names = {}; (list || []).forEach(function (a) { names[a.account] = a.orders; });
    if (TK.account && names[TK.account] === undefined) names[TK.account] = null;
    var keys = Object.keys(names).sort();
    var h = '<span class="tk-lbl">Account</span><button class="tk-chip' + (!TK.account ? ' on' : '') + '" data-tkacct="">All accounts</button>';
    keys.forEach(function (a) { h += '<button class="tk-chip' + (TK.account === a ? ' on' : '') + '" data-tkacct="' + esc(a) + '">' + esc(a) + (names[a] !== null ? '<span class="k">' + cnt(names[a]) + '</span>' : '') + '</button>'; });
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkacct]'), function (b) { b.onclick = function () { pick({ account: this.getAttribute('data-tkacct') }); }; });
  }

  function tile(key, label, sub, tone, v, total) {
    var z = !n0(v);
    return '<button class="tk-tile' + (tone ? ' ' + tone : '') + (z ? ' zero' : '') + (TK.box === key ? ' on' : '') + '" data-tkbox="' + key + '">' +
      '<div class="t">' + esc(label) + '</div><div class="v">' + cnt(v) + (key !== 'orders' && total ? '<span style="font-size:11px;font-weight:700;color:var(--text-3);margin-left:6px">' + pct(v, total) + '</span>' : '') + '</div>' +
      '<div class="s">' + esc(sub) + '</div></button>';
  }
  function paint() {
    var d = TK.data; if (!d) return;
    var err = q('tkErr'); if (err) err.innerHTML = '';
    /* the freshness line: when the global tracking was last read and how much is waiting */
    var F = d.fresh || {}, lr = F.last_run || null, td = F.today || null;
    var tone = !lr ? 'bad' : (Date.now() - Date.parse(lr.at) > 3 * 3600000 ? 'bad' : (Date.now() - Date.parse(lr.at) > 40 * 60000 ? 'warn' : ''));
    var fh = '<span><span class="tk-dot ' + tone + '"></span>Last read of the global tracking <b>' + (lr ? esc(ago(lr.at)) : 'never') + '</b>' + (lr ? ' (' + cnt(lr.answered) + ' answered, ' + cnt(lr.changed) + ' moved' + (n0(lr.errors) ? ', <b style="color:var(--bad)">' + cnt(lr.errors) + ' not answered</b>' : '') + ')' : '') + '</span>';
    fh += '<span>Today: <b>' + cnt(td && td.runs) + '</b> runs, <b>' + cnt(td && td.answered) + '</b> parcels read</span>';
    fh += '<span>Open parcels being watched: <b>' + cnt(F.open) + '</b> · read in the last ' + esc(String(d.rules && d.rules.recheck_hours || 8)) + ' h: <b>' + cnt(F.fresh8) + '</b> · waiting for a read: <b>' + cnt(F.due) + '</b>' + (n0(F.never) ? ' (' + cnt(F.never) + ' never read yet)' : '') + '</span>';
    if (lr && lr.note) fh += '<span style="color:var(--warn)">' + esc(lr.note) + '</span>';
    q('tkFresh').innerHTML = fh;
    drawAccts(d.accounts || []);
    var sc = q('tkScope'); if (sc) sc.textContent = (TK.day ? 'orders of ' + niceDay(TK.day) : (d.from === d.to ? 'orders of ' + niceDay(d.from) : 'orders from ' + niceDay(d.from) + ' to ' + niceDay(d.to))) + (d.account ? ' · ' + d.account : ' · all accounts') + (n0(d.boxes && d.boxes.cancelled) ? ' · ' + cnt(d.boxes.cancelled) + ' cancelled left out' : '');
    /* the boxes count the picked day when one is pressed, else the window */
    var B = (TK.day && d.day_row) ? d.day_row : (d.boxes || {});
    var tot = n0(B.orders);
    var h = '';
    STAGE_TILES.forEach(function (t) { h += tile(t[0], t[1], t[2], t[3], B[t[0]], tot); });
    q('tkStages').innerHTML = h;
    h = '';
    FLAG_TILES.forEach(function (t) { h += tile(t[0], t[1], t[2], n0(B[t[0]]) ? t[3] : '', B[t[0]], tot); });
    q('tkFlags').innerHTML = h;
    Array.prototype.forEach.call(document.querySelectorAll('[data-tkbox]'), function (b) {
      b.onclick = function () { var k = this.getAttribute('data-tkbox'); TK.box = (TK.box === k) ? '' : k; TK.open = {}; paintBoxes(); load(false); };
    });
    paintDays(); paintAccts(); paintList(); paintRules();
  }
  function paintBoxes() { Array.prototype.forEach.call(document.querySelectorAll('[data-tkbox]'), function (b) { b.classList.toggle('on', b.getAttribute('data-tkbox') === TK.box); }); }

  function paintDays() {
    var d = TK.data, el = q('tkDays'); if (!el) return;
    var days = d.days || [];
    if (!days.length) { el.innerHTML = '<div class="tk-empty">No orders in this window.</div>'; return; }
    var cols = [['orders', 'Orders'], ['no_tracking', 'No trk'], ['unchecked', 'Not read'], ['no_scan', 'No scan'], ['in_china', 'In China'], ['left_china', 'Left China'], ['arrived_uk', 'In UK'], ['customs_cleared', 'Customs ok'], ['national', 'National'], ['local', 'Local'], ['out_for_delivery', 'OFD'], ['delivered', 'Delivered'], ['late', 'Late'], ['problems', 'Problems']];
    var h = '<table class="tk-table"><thead><tr><th>Order day</th>' + cols.map(function (c) { return '<th>' + esc(c[1]) + '</th>'; }).join('') + '<th>Delivered %</th></tr></thead><tbody>';
    days.forEach(function (r) {
      h += '<tr class="tk-row' + (TK.day === r.day ? ' on' : '') + '" data-tkday="' + esc(r.day) + '"><td><b>' + esc(niceDay(r.day)) + '</b> <span class="dim" style="color:var(--text-3)">' + esc(r.day) + '</span></td>';
      cols.forEach(function (c) {
        var v = n0(r[c[0]]), cls = '';
        if ((c[0] === 'late' || c[0] === 'problems') && v) cls = 'bad';
        else if (c[0] === 'no_tracking' && v) cls = 'warn';
        else if (!v) cls = 'dim';
        h += '<td class="' + cls + '">' + (v ? cnt(v) : '·') + '</td>';
      });
      h += '<td>' + pct(r.delivered, r.orders) + '</td></tr>';
    });
    h += '</tbody></table>';
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkday]'), function (tr) {
      tr.onclick = function () { var dd = this.getAttribute('data-tkday'); TK.day = (TK.day === dd) ? '' : dd; TK.open = {}; drawWins(); load(false); };
    });
  }
  function paintAccts() {
    var d = TK.data, el = q('tkByAcct'); if (!el) return;
    var rows = (TK.day && d.day_accounts) ? d.day_accounts : (d.accounts || []);
    if (!rows.length) { el.innerHTML = '<div class="tk-empty">Nothing here.</div>'; return; }
    var h;
    if (TK.day && d.day_accounts) {
      h = '<table class="tk-table"><thead><tr><th>Account</th><th>Orders</th><th>No trk</th><th>No scan</th><th>In China</th><th>Left China</th><th>In UK</th><th>Delivered</th><th>Late</th><th>Problems</th><th>Delivered %</th></tr></thead><tbody>';
      rows.forEach(function (a) {
        h += '<tr class="tk-row" data-tkacct2="' + esc(a.account) + '"><td><b>' + esc(a.account) + '</b></td><td>' + cnt(a.orders) + '</td><td class="' + (a.no_tracking ? 'warn' : 'dim') + '">' + cnt(a.no_tracking) + '</td><td class="dim">' + cnt(a.no_scan) + '</td><td>' + cnt(a.in_china) + '</td><td>' + cnt(a.left_china) + '</td><td>' + cnt(a.in_uk) + '</td><td>' + cnt(a.delivered) + '</td><td class="' + (a.late ? 'bad' : 'dim') + '">' + cnt(a.late) + '</td><td class="' + (a.problems ? 'bad' : 'dim') + '">' + cnt(a.problems) + '</td><td>' + pct(a.delivered, a.orders) + '</td></tr>';
      });
    } else {
      h = '<table class="tk-table"><thead><tr><th>Account</th><th>Orders</th><th>No trk</th><th>In China</th><th>Left China</th><th>In UK</th><th>National</th><th>Local</th><th>OFD</th><th>Delivered</th><th>Late</th><th>Problems</th><th>Delivered %</th></tr></thead><tbody>';
      rows.forEach(function (a) {
        var inUk = n0(a.arrived_uk) + n0(a.customs_cleared);
        h += '<tr class="tk-row" data-tkacct2="' + esc(a.account) + '"><td><b>' + esc(a.account) + '</b></td><td>' + cnt(a.orders) + '</td><td class="' + (a.no_tracking ? 'warn' : 'dim') + '">' + cnt(a.no_tracking) + '</td><td>' + cnt(n0(a.in_china) + n0(a.no_scan)) + '</td><td>' + cnt(a.left_china) + '</td><td>' + cnt(inUk) + '</td><td>' + cnt(a.national) + '</td><td>' + cnt(a.local) + '</td><td>' + cnt(a.out_for_delivery) + '</td><td>' + cnt(a.delivered) + '</td><td class="' + (a.late ? 'bad' : 'dim') + '">' + cnt(a.late) + '</td><td class="' + (a.problems ? 'bad' : 'dim') + '">' + cnt(a.problems) + '</td><td>' + pct(a.delivered, a.orders) + '</td></tr>';
      });
    }
    h += '</tbody></table>';
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkacct2]'), function (tr) { tr.onclick = function () { var a = this.getAttribute('data-tkacct2'); pick({ account: TK.account === a ? '' : a }); }; });
  }

  function stagePill(r, d) {
    var lab = (d.stage_label && d.stage_label[r.stage]) || r.stage;
    var cls = r.stage === 'delivered' ? 'ok' : (r.stage === 'no_tracking' ? 'warn' : 'st');
    return '<span class="tk-pill ' + cls + '">' + esc(lab) + '</span>';
  }
  function flagPills(r, d) {
    return (r.flags || []).map(function (f) {
      var lab = (d.flag_label && d.flag_label[f]) || f;
      var cls = (f === 'late' || f === 'lost' || f === 'refused' || f === 'returned' || f === 'customs_stuck' || f === 'customs_hold' || f === 'exception') ? 'bad' : 'warn';
      return '<span class="tk-pill ' + cls + '">' + esc(lab) + '</span>';
    }).join(' ');
  }
  function paintList() {
    var d = TK.data, el = q('tkList'), hd = q('tkListHd'); if (!el) return;
    if (!TK.box) { hd.textContent = 'Orders'; el.innerHTML = '<div class="tk-empty">Press a box above to see those orders here.</div>'; return; }
    var name = '';
    STAGE_TILES.concat(FLAG_TILES).forEach(function (t) { if (t[0] === TK.box) name = t[1]; });
    hd.innerHTML = esc(name || TK.box) + ' <span class="hint">' + cnt(d.list_total) + ' order' + (n0(d.list_total) === 1 ? '' : 's') + (n0(d.list_total) > (d.list || []).length ? ', the first ' + cnt((d.list || []).length) + ' shown, worst first' : '') + (TK.day ? ' · ' + esc(niceDay(TK.day)) : '') + (d.account ? ' · ' + esc(d.account) : '') + '</span>';
    var list = d.list || [];
    if (!list.length) { el.innerHTML = '<div class="tk-empty">No orders in this box.</div>'; return; }
    var h = '<div class="tk-list">';
    list.forEach(function (r, i) {
      var tone = r.flags && r.flags.length ? ((r.flags.indexOf('late') >= 0 || r.flags.indexOf('lost') >= 0 || r.flags.indexOf('refused') >= 0 || r.flags.indexOf('returned') >= 0) ? 'bad' : 'warn') : (r.stage === 'delivered' ? 'ok' : '');
      var key = r.order_id;
      h += '<div class="tk-o ' + tone + (TK.open[key] ? ' open' : '') + '" data-tko="' + esc(key) + '">' +
        '<div class="tk-h"><b>' + esc(r.account) + '</b><span class="mono">' + esc(r.order_id) + '</span><span class="dim">ordered ' + esc(niceDay(r.day)) + ' · ' + cnt(r.age) + ' day' + (r.age === 1 ? '' : 's') + ' ago</span>' +
          (r.tracking ? '<span class="mono">' + esc(r.tracking) + '</span>' + (r.courier ? '<span class="dim">' + esc(r.courier) + '</span>' : '') : '') +
          stagePill(r, d) + ' ' + flagPills(r, d) +
          (r.tracking ? '<button class="tk-tog" data-tktog="' + esc(key) + '">' + (TK.open[key] ? 'hide scans' : 'scans (' + cnt((r.events || []).length) + ')') + '</button>' : '') + '</div>' +
        (r.title ? '<div class="tk-s" style="color:var(--text-3)">' + esc(r.title) + '</div>' : '') +
        '<div class="tk-s">' + esc(r.sentence || '').replace(/ Late: ([^.]*\.)/, ' <span class="late">Late: $1</span>') + (r.last_error ? ' <span style="color:var(--warn)">(' + esc(r.last_error) + ')</span>' : '') + (r.tracking && !r.checks ? ' <span style="color:var(--text-3)">Not read yet — it is in the queue.</span>' : '') + '</div>' +
        (r.tracking ? '<div class="tk-ev">' + evTable(r) + '</div>' : '') +
      '</div>';
    });
    h += '</div>';
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-tktog]'), function (b) {
      b.onclick = function () { var k = this.getAttribute('data-tktog'); TK.open[k] = !TK.open[k]; var box = el.querySelector('[data-tko="' + k.replace(/"/g, '\\"') + '"]'); if (box) box.classList.toggle('open', !!TK.open[k]); this.textContent = TK.open[k] ? 'hide scans' : 'scans'; };
    });
  }
  function evTable(r) {
    var ev = (r.events || []).slice().reverse();
    if (!ev.length) return '<div class="tk-empty" style="padding:4px 0">No scans recorded' + (r.status_desc ? ' · status "' + esc(r.status_desc) + '"' : '') + '.</div>';
    var h = (r.status_desc ? '<div style="font-size:11px;color:var(--text-3);margin-bottom:4px">Global tracking status: <b>' + esc(r.status_desc) + '</b>' + (r.dest ? ' · destination ' + esc(r.dest) : '') + ' · last read ' + esc(ago(r.last_checked_at)) + ' · ' + cnt(r.checks) + ' read' + (r.checks === 1 ? '' : 's') + '</div>' : '') + '<table>';
    ev.forEach(function (e) { h += '<tr><td>' + esc(niceAt(e.t)) + '</td><td>' + esc(e.d) + '</td><td class="mono">' + esc(e.c || '') + '</td></tr>'; });
    return h + '</table>';
  }
  function paintRules() {
    var d = TK.data, el = q('tkRules'); if (!el || !d) return;
    var R = d.rules || {};
    el.innerHTML = '<div>' + esc(d.source || '') + ' A parcel is read on enrolment, then every ' + esc(String(R.recheck_hours)) + ' hours until it is delivered; once delivered it is read no more. Orders older than ' + esc(String(R.horizon_days)) + ' days are let go.</div>' +
      '<div class="g">' +
      '<div><b>No tracking</b> — late after day ' + esc(String(R.no_tracking_days)) + '</div>' +
      '<div><b>Left China</b> — expected by day ' + esc(String(R.left_china_days)) + ' (the sheet’s CHINA check)</div>' +
      '<div><b>In the UK</b> — expected by day ' + esc(String(R.uk_days)) + ' (UK First / Second check)</div>' +
      '<div><b>With a UK courier</b> — expected by day ' + esc(String(R.courier_days)) + '</div>' +
      '<div><b>Delivered</b> — expected by day ' + esc(String(R.delivered_days)) + ' (UK 3rd check)</div>' +
      '<div><b>Customs stuck</b> — clearance started, not finished for ' + esc(String(R.customs_stuck_days)) + ' days</div>' +
      '<div><b>No movement</b> — no new scan for ' + esc(String(R.no_move_days)) + ' days</div>' +
      '<div><b>Possibly lost</b> — no new scan for ' + esc(String(R.lost_days)) + ' days and not delivered</div>' +
      '</div>' +
      '<div style="margin-top:8px">The stage boxes split every order of the window into exactly one place; the trouble boxes can overlap (one parcel can be late and stuck in customs). "Needs eyes" is every order with at least one trouble. Days are order days, as on the check sheet, so a day’s figures keep changing until its parcels are delivered.</div>';
  }
})();

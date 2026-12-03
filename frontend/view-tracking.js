/* view-tracking.js — Orders · Tracking (owner, 2–3 Dec 2026).
 *
 * "Build a Tracking page: the day's orders, how many left China, arrived in the UK, are with the
 * national courier, the local courier, out for delivery, delivered, refused — each and every detail
 * in boxes. Days as 13 days … 1 day (1 day = today's orders, 13 days = the orders placed thirteen days
 * ago), rolling forward each midnight; spans of 15, 20, 25, 30 days and a custom span; the account-by-
 * account table with the days above it; the books are the basis — every order and its tracking is in
 * each account's order processing book; no 'late', no 'any issue' — say where the parcel is on its day."
 *
 * The page is the team's ORDER CHECK SHEET done by the engine. The books' day tabs (Pakistan-clock
 * days) are mirrored into the engine every 15 minutes; the engine reads the global tracking for every
 * number four times a day until the parcel is delivered; this page counts what it found, by order day
 * and by account, next to the team's own Delivery Status column from the same books.
 *
 * Everything is a box the reader presses. Nothing is listed until a box is pressed; pressing a lit box
 * puts the list away. Every figure comes from one engine answer (trackingBoard); nothing is added up
 * in this file. */
(function () {
  'use strict';
  var TK_ROLES = ['Order Processor', 'Management', 'Ops Head', 'Team Lead', 'Customer Service', 'Admin'];
  var TK = { win: 'd13', from: '', to: '', account: '', box: '', day: '', data: null, busy: false, err: '', open: {}, timer: null, acctDay: ['', ''] };
  function q(id) { return document.getElementById(id); }
  function n0(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function cnt(v) { return String(n0(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function pct(a, b) { return b ? Math.round(n0(a) / n0(b) * 100) + '%' : '—'; }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function niceDay(ymd) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || '')); return m ? (Number(m[3]) + ' ' + MON[Number(m[2]) - 1]) : String(ymd || ''); }
  function dowOf(ymd) { var d = new Date(ymd + 'T12:00:00Z'); return isNaN(d) ? '' : DOW[d.getUTCDay()]; }
  function shiftDay(ymd, n) { var d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function daysBetween(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000); }
  /* the owner's day numbering: 1 day = today's orders, 2 days = yesterday's, 13 days = thirteen days back */
  function dayNo(ymd, today) { return daysBetween(ymd, today) + 1; }
  function dayTitle(ymd, today) { var n = dayNo(ymd, today); return n === 1 ? '1 day' : n + ' days'; }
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
  function ukHM(iso) { try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso)); } catch (e) { return ''; } }

  VIEW_CSS.push(
    '.tk-fresh{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:12px;color:var(--text-2);margin:0 0 12px}.tk-fresh b{color:var(--text-1)}.tk-fresh .tk-dot{width:8px;height:8px;border-radius:50%;background:var(--ok,#5cb85c);display:inline-block;margin-right:4px}.tk-fresh .tk-dot.warn{background:var(--warn,#e0a800)}.tk-fresh .tk-dot.bad{background:var(--bad,#d9534f)}',
    '.tk-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px}.tk-chip{border:1px solid var(--gold-line);background:var(--panel);color:var(--text-2);border-radius:99px;padding:5px 12px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer}.tk-chip.on{border-color:var(--gold-a);color:var(--gold-a);background:rgba(212,175,55,.08)}.tk-chip .k{opacity:.7;font-weight:700;margin-left:4px}',
    '.tk-chips input[type=date]{background:var(--panel);border:1px solid var(--gold-line);color:var(--text-1);border-radius:8px;padding:4px 8px;font:inherit;font-size:12px}.tk-chips .tk-lbl{font-size:11px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.04em;margin-right:2px}',
    '.tk-sec{font-size:11px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.06em;margin:14px 0 8px}.tk-note{font-size:12px;color:var(--text-2);line-height:1.5;margin:-4px 0 10px}.tk-note b{color:var(--text-1)}',
    '.tk-daybar{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:6px;margin:0 0 6px}.tk-daybar.sm{grid-template-columns:repeat(auto-fill,minmax(92px,1fr))}',
    '.tk-day{border:1px solid var(--gold-line);background:var(--panel);border-radius:10px;padding:8px 9px;cursor:pointer;text-align:left;font:inherit;color:inherit;transition:border-color .15s}.tk-day:hover{border-color:var(--gold-a)}.tk-day.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset;background:rgba(212,175,55,.08)}',
    '.tk-day .n{font-size:13px;font-weight:900;color:var(--text-1);letter-spacing:-.01em}.tk-day .d{font-size:10.5px;color:var(--text-3);font-weight:700;margin-top:1px}.tk-day .o{font-size:17px;font-weight:900;color:var(--text-1);margin-top:4px}.tk-day .o small{font-size:10px;font-weight:700;color:var(--text-3);margin-left:4px}.tk-day .m{font-size:10px;color:var(--text-3);line-height:1.35;margin-top:3px}.tk-day .m b{color:var(--text-2)}.tk-day .m .i{color:var(--warn,#e0a800);font-weight:800}.tk-day .m .ok{color:var(--ok,#4fbf6a);font-weight:800}.tk-day.zero{opacity:.55}.tk-day .tag{display:inline-block;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--gold-a);margin-top:2px}',
    '.tk-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-bottom:6px}',
    '.tk-tile{border:1px solid var(--gold-line);background:var(--panel);border-radius:12px;padding:10px 12px;cursor:pointer;text-align:left;font:inherit;color:inherit;position:relative;transition:border-color .15s}.tk-tile:hover{border-color:var(--gold-a)}.tk-tile.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}',
    '.tk-tile .t{font-size:10.5px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.04em;line-height:1.2}.tk-tile .v{font-size:22px;font-weight:900;color:var(--text-1);margin:4px 0 2px;letter-spacing:-.02em}.tk-tile .s{font-size:10.5px;color:var(--text-3);line-height:1.3}',
    '.tk-tile.bad .v{color:var(--bad,#e5533d)}.tk-tile.bad{border-color:rgba(229,83,61,.45)}.tk-tile.warn .v{color:var(--warn,#e0a800)}.tk-tile.warn{border-color:rgba(224,168,0,.4)}.tk-tile.ok .v{color:var(--ok,#4fbf6a)}.tk-tile.zero .v{color:var(--text-3)}.tk-tile.zero{opacity:.75}',
    '.tk-table{width:100%;border-collapse:collapse;font-size:12px}.tk-table th{font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--text-3);font-weight:800;text-align:right;padding:6px 8px;border-bottom:1px solid var(--gold-line);white-space:nowrap}.tk-table th:first-child,.tk-table td:first-child{text-align:left}.tk-table td{padding:7px 8px;border-bottom:1px solid rgba(255,255,255,.05);text-align:right;white-space:nowrap}.tk-table tr.tk-row{cursor:pointer}.tk-table tr.tk-row:hover td{background:rgba(212,175,55,.06)}.tk-table tr.on td{background:rgba(212,175,55,.12)}.tk-table tr.tot td{font-weight:800;border-top:2px solid var(--gold-line)}.tk-table td.bad{color:var(--bad,#e5533d);font-weight:800}.tk-table td.warn{color:var(--warn,#e0a800);font-weight:800}.tk-table td.ok{color:var(--ok,#4fbf6a);font-weight:800}.tk-table td.dim{color:var(--text-3)}.tk-table td.hi,.tk-table th.hi{background:rgba(212,175,55,.08);color:var(--gold-a)}',
    '.tk-wrap{overflow:auto}',
    '.tk-list{display:flex;flex-direction:column;gap:8px}.tk-o{border:1px solid var(--gold-line);background:var(--panel);border-radius:12px;padding:10px 12px}.tk-o.bad{border-color:rgba(229,83,61,.5)}.tk-o.warn{border-color:rgba(224,168,0,.45)}.tk-o.ok{border-color:rgba(79,191,106,.35)}',
    '.tk-o .tk-h{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;font-size:12px}.tk-o .tk-h b{font-size:12.5px;color:var(--text-1)}.tk-o .tk-h .mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11.5px;color:var(--text-2)}.tk-o .tk-h .dim{color:var(--text-3)}.tk-o .tk-h a{color:var(--gold-a);text-decoration:none;font-weight:800;font-size:11.5px}.tk-o .tk-h a:hover{text-decoration:underline}',
    '.tk-pill{display:inline-block;border-radius:99px;padding:2px 9px;font-size:10.5px;font-weight:800;border:1px solid var(--gold-line);color:var(--text-2)}.tk-pill.st{border-color:rgba(138,180,255,.5);color:#9fc1ff}.tk-pill.ok{border-color:rgba(79,191,106,.5);color:#6fd98a}.tk-pill.bad{border-color:rgba(229,83,61,.55);color:#ff8a76}.tk-pill.warn{border-color:rgba(224,168,0,.55);color:#f1c54a}.tk-pill.sh{border-color:rgba(212,175,55,.5);color:var(--gold-a)}',
    '.tk-o .tk-s{font-size:12px;color:var(--text-2);margin-top:5px;line-height:1.45}',
    '.tk-o .tk-ev{margin-top:6px;border-top:1px dashed var(--gold-line);padding-top:6px;display:none}.tk-o.open .tk-ev{display:block}.tk-ev table{font-size:11.5px;border-collapse:collapse}.tk-ev td{padding:2px 10px 2px 0;vertical-align:top;color:var(--text-2)}.tk-ev td:first-child{white-space:nowrap;color:var(--text-3)}.tk-ev td.mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:10.5px;color:var(--text-3)}',
    '.tk-o .tk-tog{background:none;border:0;color:var(--gold-a);font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;padding:0;margin-left:auto}',
    '.tk-help{margin:-2px 0 10px;font-size:12px;color:var(--text-2);line-height:1.5}.tk-help summary{cursor:pointer;font-weight:700;color:var(--text-1);list-style:none;display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid var(--gold-line);border-radius:999px;background:var(--panel)}.tk-help summary::-webkit-details-marker{display:none}.tk-help summary::before{content:"?";display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;background:var(--gold-soft);color:var(--gold-a);font-size:11px;font-weight:900}.tk-help[open] summary{border-radius:12px 12px 0 0}.tk-help .bx{border:1px solid var(--gold-line);border-top:0;border-radius:0 12px 12px 12px;background:var(--panel);padding:10px 12px;overflow-x:auto}.tk-help table{width:100%;min-width:760px;border-collapse:collapse;font-size:12px}.tk-help td:first-child{white-space:normal;min-width:120px}.tk-help th{text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:var(--text-3);padding:4px 8px 4px 0;border-bottom:1px solid var(--gold-line)}.tk-help td{padding:6px 8px 6px 0;border-bottom:1px solid var(--gold-line);vertical-align:top}.tk-help td:first-child{white-space:nowrap;font-weight:700;color:var(--text-1)}.tk-help i{color:var(--text-3)}.tk-help .grp{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--gold-a);padding:10px 0 2px}.tk-why{font-size:12px;line-height:1.5;margin-top:4px;padding:6px 8px;border-radius:8px;background:rgba(224,168,0,.08);border:1px solid rgba(224,168,0,.3)}.tk-why.bad{background:rgba(229,83,61,.08);border-color:rgba(229,83,61,.35)}.tk-why b{color:var(--text-1)}',
    '.tk-rules{font-size:12px;color:var(--text-2);line-height:1.5}.tk-rules b{color:var(--text-1)}.tk-rules .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:4px 16px;margin-top:6px}',
    '.tk-empty{font-size:12.5px;color:var(--text-3);padding:14px 4px}.tk-err{border:1px solid rgba(229,83,61,.5);border-radius:10px;padding:10px 12px;font-size:12.5px;color:var(--text-2);margin-bottom:10px}'
  );

  var WINS = [['d13', '13 days'], ['d15', '15 days'], ['d20', '20 days'], ['d25', '25 days'], ['d30', '30 days'], ['custom', 'Custom']];
  var STAGE_TILES = [
    ['orders', 'Orders', 'the day’s orders in the books', ''],
    ['no_tracking', 'No tracking in the book yet', 'the order’s row has no tracking number yet (the books fill it within 48 hours)', 'warn'],
    ['no_scan', 'Not scanned yet', 'number on the row, no scan recorded by the global tracking yet', ''],
    ['in_china', 'In China', 'scanned, not yet left the departure country', ''],
    ['left_china', 'Left China', 'in the air or at sea, not yet arrived in the UK', ''],
    ['arrived_uk', 'Arrived in UK', 'arrived, in import customs or waiting for the courier scan', ''],
    ['customs_cleared', 'Cleared customs', 'departed from customs, not yet with a courier', ''],
    ['national', 'National courier', 'received by the delivery company (Evri, Yodel, InPost, DHL…)', ''],
    ['local', 'Local courier', 'at the local delivery depot or parcel shop', ''],
    ['out_for_delivery', 'Out for delivery', 'with the driver today', ''],
    ['delivered', 'Delivered', 'signed, delivered or collected', 'ok']
  ];
  /* what the courier itself reports on its latest scan (plus three clocks: customs stuck, no movement, possibly lost) */
  var FLAG_TILES = [
    ['attempt_failed', 'Delivery failed', 'the courier tried: not at home, no access, could not deliver', 'warn'],
    ['address', 'Address problem', 'the courier reports a wrong, incomplete or queried address', 'warn'],
    ['refused', 'Refused', 'the buyer refused the parcel at the door', 'bad'],
    ['returned', 'Returned', 'the parcel is going back to the sender', 'bad'],
    ['awaiting_collection', 'Awaiting collection', 'left at a parcel shop or locker, waiting for the buyer', 'warn'],
    ['delayed', 'Delayed', 'the courier reports a delay or a redirect', 'warn'],
    ['customs_hold', 'Held at customs', 'customs inspection, duty to pay or a query', 'bad'],
    ['customs_stuck', 'Customs stuck', 'import clearance started and not finished for 3 days', 'bad'],
    ['no_move', 'No movement', 'no new scan for 5 days', 'warn'],
    ['lost', 'Possibly lost', 'no scan for 15 days and not delivered', 'bad'],
    ['exception', 'Exception', 'the courier reports abnormal, damaged, lost or cancelled', 'bad']
  ];
  function tileName(key) {
    var n = '';
    STAGE_TILES.concat(FLAG_TILES).forEach(function (t) { if (t[0] === key) n = t[1]; });
    if (!n && key && key.indexOf('sheet:') === 0) n = 'Team’s sheet: ' + key.slice(6);
    if (!n && key === 'problems') n = 'Courier alerts';
    if (!n && key === 'with_tracking') n = 'With tracking';
    return n || key;
  }

  VIEWS.tracking = {
    label: 'Tracking',
    icon: '<path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2"/>',
    roles: TK_ROLES,
    order: 11.5,
    render: function () {
      return '<div class="hgroup enter d1"><h1>Tracking</h1>' +
        '<span class="sub">Where every order’s parcel is — China, the UK, the courier, the door — from the books’ tracking numbers, read four times a day</span>' +
        '<button class="minibtn" id="tkRefresh" style="margin-left:auto">Refresh</button></div>' +
        '<div class="tk-fresh" id="tkFresh"><span class="spinner" style="width:14px;height:14px"></span> reading…</div>' +
        '<div class="card enter d1" style="margin-bottom:14px"><div class="bd">' +
          '<div class="tk-chips" id="tkWins"></div>' +
          '<div class="tk-sec" style="margin-top:4px">Order days <span class="hint">1 day = today’s orders, 2 days = yesterday’s … each midnight every day moves one place · press a day to look at that day alone</span></div>' +
          '<div class="tk-daybar" id="tkDayBar"></div>' +
          '<div class="tk-sec">Account</div>' +
          '<div class="tk-chips" id="tkAccts"></div>' +
          '<div id="tkErr"></div>' +
          '<div class="tk-sec">Where the parcels are <span class="hint" id="tkScope"></span></div>' +
          '<div class="tk-tiles" id="tkStages"></div>' +
          '<div class="tk-sec">What the courier reports</div>' +
          '<div class="tk-note">Only what the carrier itself says on the latest scan, plus three clocks (customs not cleared for 3 days, no new scan for 5 days, no scan for 15 days). Press a box: its orders are listed at the bottom with the account, the order number, the whole scan history and the eBay order link.</div>' +
          '<div class="tk-tiles" id="tkFlags"></div>' +
          '<details class="tk-help" id="tkHelp"><summary>What a courier alert is, and how the page notices one</summary><div class="bx" id="tkHelpBody"></div></details>' +
          '<div class="tk-sec">The team’s own Delivery Status <span class="hint">the Delivery Status column of the same books, as the team filled it</span></div>' +
          '<div class="tk-tiles" id="tkSheet"></div>' +
        '</div></div>' +
        '<div class="card enter d1" style="margin-bottom:14px"><div class="hd">Day by day <span class="hint">each order day, oldest first, as the check sheet counts it · press a day to look at that day alone</span></div><div class="bd tk-wrap" id="tkDays"></div></div>' +
        '<div class="card enter d1" style="margin-bottom:14px"><div class="hd">Account to account <span class="hint">press a day above the table: every account’s orders of that day · opens at 9 days, one day before the 10-day delivery rule runs out</span></div><div class="bd"><div class="tk-daybar sm" id="tkAcctBar0"></div><div class="tk-wrap" id="tkByAcct0"></div></div></div>' +
        '<div class="card enter d1" style="margin-bottom:14px"><div class="hd">Account to account — final day of delivery <span class="hint">the same table, opening at 10 days: the orders that must be delivered today</span></div><div class="bd"><div class="tk-daybar sm" id="tkAcctBar1"></div><div class="tk-wrap" id="tkByAcct1"></div></div></div>' +
        '<div class="card enter d1" style="margin-bottom:14px"><div class="hd" id="tkListHd">Orders</div><div class="bd" id="tkList"><div class="tk-empty">Press a box above to see those orders here.</div></div></div>' +
        '<div class="card enter d1"><div class="hd">How this page is made</div><div class="bd tk-rules" id="tkRules"></div></div>';
    },
    init: function () {
      TK.data = null; TK.err = ''; TK.box = ''; TK.day = ''; TK.open = {}; TK.acctDay = ['', ''];
      try { var saved = JSON.parse(localStorage.getItem('tk.win') || '{}'); if (saved.win && /^(d\d{1,2}|custom)$/.test(saved.win) && saved.win !== 'd10') { TK.win = saved.win; TK.from = saved.from || ''; TK.to = saved.to || ''; } if (saved.account !== undefined) TK.account = saved.account; } catch (e) {}
      drawWins(); drawAccts();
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
    var h = '<span class="tk-lbl">Span</span>';
    WINS.forEach(function (w) { h += '<button class="tk-chip' + (TK.win === w[0] ? ' on' : '') + '" data-tkwin="' + w[0] + '">' + esc(w[1]) + '</button>'; });
    if (TK.win === 'custom') {
      h += '<input type="date" id="tkFrom" value="' + esc(TK.from) + '"> <span class="tk-lbl">to</span> <input type="date" id="tkTo" value="' + esc(TK.to) + '"> <button class="minibtn" id="tkApply">Apply</button>';
    }
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkwin]'), function (b) {
      b.onclick = function () {
        var w = this.getAttribute('data-tkwin');
        if (w === 'custom') { TK.win = 'custom'; if (!TK.from) { var t = new Date(Date.now() + 5 * 3600000); TK.to = t.toISOString().slice(0, 10); t.setUTCDate(t.getUTCDate() - 12); TK.from = t.toISOString().slice(0, 10); } drawWins(); return; }
        pick({ win: w, day: '' });
      };
    });
    var ap = q('tkApply'); if (ap) ap.onclick = function () { var f = q('tkFrom').value, t = q('tkTo').value; if (!f || !t) return; pick({ win: 'custom', from: f, to: t, day: '' }); };
  }

  /* the span's days, oldest first: 13 days … 1 day (today) */
  function spanDays(d) {
    var out = [], from = d.from, n = daysBetween(from, d.to); if (n > 61) n = 61;
    for (var i = 0; i <= n; i++) out.push(shiftDay(from, i));
    return out;
  }
  function dayMetaHtml(r, box) {
    if (!r || !n0(r.orders)) return 'no orders';
    if (box && box !== 'orders') { var v = n0(r[box]); return '<b>' + cnt(v) + '</b> ' + esc(tileName(box).toLowerCase()); }
    var inUk = n0(r.arrived_uk) + n0(r.customs_cleared) + n0(r.national) + n0(r.local) + n0(r.out_for_delivery);
    return '<span class="ok">' + cnt(r.delivered) + '</span> delivered · <b>' + cnt(inUk) + '</b> in UK · <b>' + cnt(r.left_china) + '</b> flying · <b>' + cnt(n0(r.in_china) + n0(r.no_scan)) + '</b> China' + (n0(r.problems) ? ' · <span class="i">' + cnt(r.problems) + ' courier alert' + (n0(r.problems) === 1 ? '' : 's') + '</span>' : '');
  }
  /* one day strip; `sel` is the selected day ('' = all, when allowed) */
  function dayBarHtml(d, sel, withAll, attr) {
    var byDay = {}; (d.days || []).forEach(function (r) { byDay[r.day] = r; });
    var today = d.today, days = spanDays(d), R = d.rules || {};
    var h = '';
    if (withAll) {
      var B = d.boxes || {};
      h += '<button class="tk-day' + (!sel ? ' on' : '') + '" ' + attr + '=""><div class="n">All ' + days.length + ' days</div><div class="d">' + esc(niceDay(d.from)) + ' – ' + esc(niceDay(d.to)) + '</div><div class="o">' + cnt(B.orders) + '<small>orders</small></div><div class="m">' + dayMetaHtml(B, TK.box) + '</div></button>';
    }
    days.forEach(function (day) {
      var r = byDay[day] || null, o = r ? n0(r.orders) : 0, n = dayNo(day, today);
      var tag = n === n0(R.delivered_days) ? 'final day of delivery' : (n === n0(R.delivered_days) - 1 ? 'deadline tomorrow' : '');
      h += '<button class="tk-day' + (sel === day ? ' on' : '') + (o ? '' : ' zero') + '" ' + attr + '="' + esc(day) + '">' +
        '<div class="n">' + esc(dayTitle(day, today)) + '</div><div class="d">' + esc(dowOf(day) + ' ' + niceDay(day)) + (day === today ? ' · today' : '') + '</div>' +
        '<div class="o">' + cnt(o) + '<small>orders</small></div><div class="m">' + dayMetaHtml(r, TK.box) + '</div>' + (tag ? '<div class="tag">' + tag + '</div>' : '') + '</button>';
    });
    return h;
  }
  function drawDayBar() {
    var d = TK.data, el = q('tkDayBar'); if (!el || !d) return;
    el.innerHTML = dayBarHtml(d, TK.day, true, 'data-tkday');
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkday]'), function (b) {
      b.onclick = function () { var dd = this.getAttribute('data-tkday'); TK.day = (TK.day === dd) ? '' : dd; TK.open = {}; load(false); };
    });
  }

  /* the account boxes: every account the engine knows, whether or not it has orders in the span */
  function drawAccts() {
    var el = q('tkAccts'); if (!el) return;
    var d = TK.data || {};
    var counts = {}; (d.accounts || []).forEach(function (a) { counts[a.account] = a; });
    var names = (d.all_accounts || []).slice();
    (d.accounts || []).forEach(function (a) { if (names.indexOf(a.account) < 0) names.push(a.account); });
    if (TK.account && names.indexOf(TK.account) < 0) names.push(TK.account);
    names.sort();
    var key = (TK.box && TK.box !== 'orders') ? TK.box : 'orders';
    var h = '<button class="tk-chip' + (!TK.account ? ' on' : '') + '" data-tkacct="">All accounts' + (d.boxes ? '<span class="k">' + cnt(d.boxes[key]) + '</span>' : '') + '</button>';
    names.forEach(function (a) {
      var c = counts[a];
      h += '<button class="tk-chip' + (TK.account === a ? ' on' : '') + '" data-tkacct="' + esc(a) + '">' + esc(a) + (c ? '<span class="k">' + cnt(c[key]) + '</span>' : (d.accounts ? '<span class="k">0</span>' : '')) + '</button>';
    });
    if (!names.length) h += '<span class="hint">accounts appear with the first mirror of the books</span>';
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkacct]'), function (b) { b.onclick = function () { pick({ account: this.getAttribute('data-tkacct') }); }; });
  }

  function tile(key, label, sub, tone, v, total) {
    var z = !n0(v);
    return '<button class="tk-tile' + (tone ? ' ' + tone : '') + (z ? ' zero' : '') + (TK.box === key ? ' on' : '') + '" data-tkbox="' + esc(key) + '">' +
      '<div class="t">' + esc(label) + '</div><div class="v">' + cnt(v) + (key !== 'orders' && total ? '<span style="font-size:11px;font-weight:700;color:var(--text-3);margin-left:6px">' + pct(v, total) + '</span>' : '') + '</div>' +
      '<div class="s">' + esc(sub) + '</div></button>';
  }
  function paint() {
    var d = TK.data; if (!d) return;
    var err = q('tkErr'); if (err) err.innerHTML = '';
    /* the freshness line: the books' mirror, the rounds, and how much is waiting for a read */
    var F = d.fresh || {}, lr = F.last_run || null, R = d.round || {}, M = d.mirror || null;
    var tone = !lr ? 'bad' : (Date.now() - Date.parse(lr.at) > 4 * 3600000 ? 'bad' : (Date.now() - Date.parse(lr.at) > 70 * 60000 ? 'warn' : ''));
    var fh = '<span><span class="tk-dot ' + tone + '"></span>Global tracking last read <b>' + (lr ? esc(ago(lr.at)) : 'never') + '</b>' + (lr ? ' (' + cnt(lr.answered) + ' parcels)' : '') + '</span>';
    fh += '<span>Reads at <b>' + esc((R.hours || [8, 11, 14, 17]).map(function (x) { return (x < 10 ? '0' : '') + x + ':00'; }).join(', ')) + '</b> UK · next <b>' + (R.next_start ? esc(ukHM(R.next_start)) : '—') + '</b></span>';
    fh += '<span>Open parcels: <b>' + cnt(F.open) + '</b> · read this round: <b>' + cnt(F.fresh8) + '</b>' + (n0(F.never) ? ' · <b>' + cnt(F.never) + '</b> new numbers waiting for their first read' : '') + '</span>';
    if (M && M.rows) fh += '<span>Books mirrored <b>' + esc(ago(M.at)) + '</b> (' + cnt(M.books) + ' books, ' + cnt(M.rows) + ' order rows, ' + esc(niceDay(M.first_day)) + ' – ' + esc(niceDay(M.last_day)) + ')</span>';
    if (M && M.books_list && M.books_list.length) fh += '<span>' + M.books_list.map(function (b) { return '<a href="https://docs.google.com/spreadsheets/d/' + esc(b.workbook_id) + '/edit" target="_blank" rel="noopener">' + esc(b.account) + '</a> to ' + esc(niceDay(b.last_day)); }).join(' · ') + '</span>';
    else fh += '<span style="color:var(--warn)">The books are not mirrored yet — counting eBay orders on the books’ day clock until the first mirror lands.</span>';
    q('tkFresh').innerHTML = fh;
    drawDayBar(); drawAccts();
    var sc = q('tkScope'); if (sc) sc.textContent = (TK.day ? dayTitle(TK.day, d.today) + ' · orders of ' + dowOf(TK.day) + ' ' + niceDay(TK.day) : 'orders from ' + niceDay(d.from) + ' to ' + niceDay(d.to)) + (d.account ? ' · ' + d.account : ' · all accounts');
    /* the boxes count the picked day when one is pressed, else the span */
    var B = TK.day ? (d.day_row || { orders: 0 }) : (d.boxes || {});
    var tot = n0(B.orders);
    var h = '';
    STAGE_TILES.forEach(function (t) { h += tile(t[0], t[1], t[2], t[3], B[t[0]], tot); });
    q('tkStages').innerHTML = h;
    h = '';
    FLAG_TILES.forEach(function (t) { h += tile(t[0], t[1], t[2], n0(B[t[0]]) ? t[3] : '', B[t[0]], tot); });
    q('tkFlags').innerHTML = h;
    /* the team's own statuses, one box per spelling seen in the span, biggest first */
    var sk = d.sheet_keys || {}, keys = Object.keys(sk).sort(function (a, b) { return n0(B[b]) - n0(B[a]) || (a < b ? -1 : 1); });
    h = '';
    keys.forEach(function (k) {
      var lab = sk[k], tn = /delivered/i.test(lab) ? 'ok' : (/late|stuck|cancel/i.test(lab) ? 'warn' : '');
      h += tile(k, lab === '(blank)' ? 'Status not filled' : lab, lab === '(blank)' ? 'the Delivery Status cell is empty' : 'as written in the books’ Delivery Status column', n0(B[k]) ? tn : '', B[k], tot);
    });
    q('tkSheet').innerHTML = h || '<div class="tk-empty">No Delivery Status values in this span.</div>';
    Array.prototype.forEach.call(document.querySelectorAll('[data-tkbox]'), function (b) {
      b.onclick = function () { var k = this.getAttribute('data-tkbox'); TK.box = (TK.box === k) ? '' : k; TK.open = {}; paintBoxes(); load(false); };
    });
    paintDays(); paintAcctCard(0); paintAcctCard(1); paintList(); paintRules(); paintHelp();
  }
  function paintBoxes() { Array.prototype.forEach.call(document.querySelectorAll('[data-tkbox]'), function (b) { b.classList.toggle('on', b.getAttribute('data-tkbox') === TK.box); }); }

  var DAY_COLS = [['orders', 'Orders'], ['book_rows', 'Rows in book'], ['with_tracking', 'With trk'], ['no_tracking', 'No trk'], ['no_scan', 'No scan'], ['in_china', 'In China'], ['left_china', 'Left China'], ['arrived_uk', 'Arrived UK'], ['customs_cleared', 'Customs ok'], ['national', 'National'], ['local', 'Local'], ['out_for_delivery', 'OFD'], ['delivered', 'Delivered'], ['problems', 'Courier alerts'], ['sheet:Delivered', 'Sheet: delivered'], ['sheet:Contact Customer / Late', 'Sheet: contact/late']];
  function colsFor() {
    var cols = DAY_COLS.slice();
    if (TK.box && TK.box !== 'orders' && !cols.some(function (c) { return c[0] === TK.box; })) cols.push([TK.box, tileName(TK.box)]);
    return cols;
  }
  function cellCls(key, v) {
    if (key === TK.box) return 'hi';
    if (key === 'problems' && v) return 'warn';
    if (key === 'no_tracking' && v) return 'warn';
    if (key === 'delivered' && v) return 'ok';
    return v ? '' : 'dim';
  }
  function tableHtml(d, rows, firstHead, rowAttr, rowKey, total, selKey) {
    var cols = colsFor();
    var h = '<table class="tk-table"><thead><tr><th>' + esc(firstHead) + '</th>' + cols.map(function (c) { return '<th' + (c[0] === TK.box ? ' class="hi"' : '') + '>' + esc(c[1]) + '</th>'; }).join('') + '<th>Delivered %</th></tr></thead><tbody>';
    var all = rows.slice(); if (total && rows.length > 1) all.push(total);
    all.forEach(function (a) {
      var isT = a === total;
      h += '<tr class="' + (isT ? 'tot' : 'tk-row') + (!isT && selKey && rowKey(a) === selKey ? ' on' : '') + '"' + (isT ? '' : ' ' + rowAttr + '="' + esc(rowKey(a)) + '"') + '><td><b>' + (isT ? 'All accounts' : esc(a._label || rowKey(a))) + '</b>' + (a._sub ? ' <span class="dim" style="color:var(--text-3)">' + esc(a._sub) + '</span>' : '') + '</td>';
      cols.forEach(function (c) { var v = n0(a[c[0]]); h += '<td class="' + cellCls(c[0], v) + '">' + (v ? cnt(v) : '·') + '</td>'; });
      h += '<td>' + pct(a.delivered, a.orders) + '</td></tr>';
    });
    return h + '</tbody></table>';
  }
  function paintDays() {
    var d = TK.data, el = q('tkDays'); if (!el) return;
    var days = (d.days || []).slice().sort(function (a, b) { return a.day < b.day ? -1 : 1; });
    if (!days.length) { el.innerHTML = '<div class="tk-empty">No orders in this span.</div>'; return; }
    days.forEach(function (r) { r._label = dayTitle(r.day, d.today); r._sub = dowOf(r.day) + ' ' + niceDay(r.day); });
    el.innerHTML = tableHtml(d, days, 'Order day', 'data-tkday2', function (r) { return r.day; }, Object.assign({ account: 'All' }, d.boxes || {}), TK.day);
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkday2]'), function (tr) {
      tr.onclick = function () { var dd = this.getAttribute('data-tkday2'); TK.day = (TK.day === dd) ? '' : dd; TK.open = {}; load(false); };
    });
  }
  /* the two account cards: a day strip above the table, opening at 9 days and at 10 days */
  /* the owner tallies the page with the book: an order on two rows of a tab counts once, so say so */
  function rowsNote(t) { return n0(t && t.book_rows) > n0(t && t.orders) ? ' (' + cnt(t.book_rows) + ' rows in the books — an order on two rows counts once)' : ''; }
  /* an account with no row on a day has no tab for that day in its book (the sync that makes the tabs has not made it) */
  function missingHtml(d, cut) {
    var have = {}; ((cut && cut.accounts) || []).forEach(function (a) { have[a.account] = 1; });
    var miss = (d.all_accounts || []).filter(function (a) { return !have[a]; });
    if (!miss.length || !d.mirror || !d.mirror.rows) return '';
    return '<div class="tk-note" style="margin:0 0 6px;color:var(--warn)">No tab for this day in the book of <b>' + esc(miss.join(', ')) + '</b> — nothing to count until the book has the day’s tab.</div>';
  }
  function paintAcctCard(i) {
    var d = TK.data, bar = q('tkAcctBar' + i), el = q('tkByAcct' + i); if (!bar || !el || !d) return;
    var R = d.rules || {}, want = n0(R.delivered_days) - (i === 0 ? 1 : 0);
    var days = spanDays(d), today = d.today;
    if (!TK.acctDay[i] || days.indexOf(TK.acctDay[i]) < 0) { TK.acctDay[i] = ''; days.forEach(function (day) { if (dayNo(day, today) === want) TK.acctDay[i] = day; }); if (!TK.acctDay[i]) TK.acctDay[i] = days[0]; }
    var sel = TK.acctDay[i];
    bar.innerHTML = dayBarHtml(d, sel, false, 'data-tkab' + i);
    Array.prototype.forEach.call(bar.querySelectorAll('[data-tkab' + i + ']'), function (b) { b.onclick = function () { TK.acctDay[i] = this.getAttribute('data-tkab' + i); paintAcctCard(i); }; });
    var cut = (d.cuts || {})[sel];
    if (!cut || !cut.accounts || !cut.accounts.length) { el.innerHTML = '<div class="tk-empty">No orders on ' + esc(dowOf(sel) + ' ' + niceDay(sel)) + ' (' + esc(dayTitle(sel, today)) + ').</div>'; return; }
    var rows = cut.accounts.slice().sort(function (a, b) { return a.account < b.account ? -1 : 1; });
    el.innerHTML = '<div class="tk-note" style="margin:8px 0 6px"><b>' + esc(dayTitle(sel, today)) + '</b> · orders of ' + esc(dowOf(sel) + ' ' + niceDay(sel)) + ' · ' + cnt(cut.total.orders) + ' orders' + rowsNote(cut.total) + ', <b>' + cnt(cut.total.delivered) + '</b> delivered (' + pct(cut.total.delivered, cut.total.orders) + '), <b>' + cnt(cut.total.in_uk) + '</b> in the UK not yet delivered, <b>' + cnt(n0(cut.total.left_china)) + '</b> flying, <b>' + cnt(n0(cut.total.in_china) + n0(cut.total.no_scan)) + '</b> still in China' + (n0(cut.total.problems) ? ', <b>' + cnt(cut.total.problems) + '</b> with a courier alert' : '') + ' · press an account to open that day and account above</div>' + missingHtml(d, cut) +
      tableHtml(d, rows, 'Account', 'data-tkfa' + i, function (a) { return a.account; }, cut.total, TK.day === sel ? TK.account : '');
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkfa' + i + ']'), function (tr) {
      tr.onclick = function () { var a = this.getAttribute('data-tkfa' + i); TK.day = sel; TK.open = {}; pick({ account: a }); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} };
    });
  }

  function stagePill(r, d) {
    var lab = (d.stage_label && d.stage_label[r.stage]) || r.stage;
    var cls = r.stage === 'delivered' ? 'ok' : (r.stage === 'no_tracking' ? 'warn' : 'st');
    return '<span class="tk-pill ' + cls + '">' + esc(lab) + '</span>';
  }
  function flagPills(r, d) {
    var h = (r.flags || []).map(function (f) {
      var lab = (d.flag_label && d.flag_label[f]) || f;
      var cls = (f === 'lost' || f === 'refused' || f === 'returned' || f === 'customs_stuck' || f === 'customs_hold' || f === 'exception') ? 'bad' : 'warn';
      return '<span class="tk-pill ' + cls + '">' + esc(lab) + '</span>';
    }).join(' ');
    if (r.sheet_status) h += ' <span class="tk-pill sh" title="the team’s Delivery Status cell">Sheet: ' + esc(r.sheet_status) + '</span>';
    return h;
  }
  function paintList() {
    var d = TK.data, el = q('tkList'), hd = q('tkListHd'); if (!el) return;
    if (!TK.box) { hd.textContent = 'Orders'; el.innerHTML = '<div class="tk-empty">Press a box above to see those orders here.</div>'; return; }
    hd.innerHTML = esc(tileName(TK.box)) + ' <span class="hint">' + cnt(d.list_total) + ' order' + (n0(d.list_total) === 1 ? '' : 's') + (n0(d.list_total) > (d.list || []).length ? ', the first ' + cnt((d.list || []).length) + ' shown' : '') + (TK.day ? ' · ' + esc(dayTitle(TK.day, d.today) + ' · ' + niceDay(TK.day)) : '') + (d.account ? ' · ' + esc(d.account) : '') + '</span>';
    var list = d.list || [];
    if (!list.length) { el.innerHTML = '<div class="tk-empty">No orders in this box.</div>'; return; }
    var h = '<div class="tk-list">';
    list.forEach(function (r) {
      var tone = r.flags && r.flags.length ? ((r.flags.indexOf('lost') >= 0 || r.flags.indexOf('refused') >= 0 || r.flags.indexOf('returned') >= 0) ? 'bad' : 'warn') : (r.stage === 'delivered' ? 'ok' : '');
      var key = r.order_id;
      h += '<div class="tk-o ' + tone + (TK.open[key] ? ' open' : '') + '" data-tko="' + esc(key) + '">' +
        '<div class="tk-h"><b>' + esc(r.account) + '</b>' +
          '<a href="https://www.ebay.co.uk/sh/ord/details?orderid=' + encodeURIComponent(r.order_id) + '" target="_blank" rel="noopener noreferrer" class="mono" title="open this order in eBay Seller Hub (sign in to ' + esc(r.account) + ' first)">' + esc(r.order_id) + ' ↗</a>' +
          '<span class="dim">' + esc(dayTitle(r.day, d.today)) + ' · ordered ' + esc(dowOf(r.day) + ' ' + niceDay(r.day)) + (r.tab ? ' · tab ' + esc(r.tab) : '') + '</span>' +
          (r.tracking ? '<a href="https://global.cainiao.com/newDetail.htm?mailNoList=' + encodeURIComponent(r.tracking) + '" target="_blank" rel="noopener noreferrer" class="mono" title="open in the global tracking">' + esc(r.tracking) + ' ↗</a>' + (r.courier ? '<span class="dim">' + esc(r.courier) + '</span>' : '') : '') +
          stagePill(r, d) + ' ' + flagPills(r, d) +
          (r.tracking ? '<button class="tk-tog" data-tktog="' + esc(key) + '">' + (TK.open[key] ? 'hide scans' : 'scans (' + cnt((r.events || []).length) + ')') + '</button>' : '') + '</div>' +
        (r.title ? '<div class="tk-s" style="color:var(--text-3)">' + esc(r.title) + '</div>' : '') +
        '<div class="tk-s">' + esc(r.sentence || '') + (r.last_error && !r.unchecked ? ' <span style="color:var(--warn)">(' + esc(r.last_error) + ')</span>' : '') + '</div>' +
        alertWhy(r, d) +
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
  /* 4 Dec (owner): "explain what a courier alert is, its nature, how you noted it" — one table, the same words
     the engine's rules match on, so anyone can hold the latest scan against it and see why the box lit */
  var ALERT_HELP = [
    ['courier', 'From the courier’s own words', 'the page reads the LATEST scan of the parcel; when its wording matches one of these, the parcel gets that alert. An earlier scan that was followed by a newer one no longer counts — a failed attempt three scans ago that was then delivered is not an alert.'],
    ['attempt_failed', 'the courier came and could not hand the parcel over', '“delivery attempt unsuccessful”, “delivery failed”, “not at home”, “no one to receive”, “unable to deliver”, “no access”, “business closed”, “we missed you”, “card left”', 'usually a second attempt or a collection follows; two failed attempts and the courier returns it'],
    ['address', 'the courier says the address does not work', '“address is incorrect”, “wrong address”, “insufficient / incomplete address”, “address query”, “not deliverable as addressed”, “provide the correct details”', 'compare the eBay address with the book’s address; the courier holds the parcel a few days, then returns it'],
    ['refused', 'the buyer turned the parcel away at the door', '“refused”, “rejected by the recipient”, “recipient declined”, “goods not ordered”', 'stands even after a later “delivered to sender” line'],
    ['returned', 'the parcel is travelling back', '“return to sender”, “returned to shipper / origin / warehouse”, “delivered to sender”, “being returned”, “RTS”, “returned to China”, or the tracking’s own status RETURNED / RETURNING', 'stands even after a later “delivered” line (it was delivered back to the sender, not to the buyer)'],
    ['awaiting_collection', 'the parcel waits for the buyer at a shop, locker, post office or depot', '“ready for collection”, “awaiting collection”, “available for collection”, “collect from the parcel shop / locker / post office / depot”, “please collect”', 'the buyer has a few days to collect before it goes back'],
    ['delayed', 'the courier itself says the parcel is held up or sent the wrong way', '“delay”, “held”, “retention”, “bad weather”, “road closure”, “vehicle breakdown”, “being redirected”, “misrouted / mis-sorted / rerouted”, “returned to the depot”', 'normally clears on its own within a day or two'],
    ['customs_hold', 'customs is holding the parcel for inspection, duty or a question', '“customs hold / inspection / detained / exception”, “held by customs”, “duty payment / unpaid”, “tax due”, “awaiting payment / clearance”, “clearance failed / delay / exception”', 'different from Customs stuck below: here the courier SAYS it is held; below it is only silence'],
    ['exception', 'the courier reports something abnormal', '“lost”, “missing”, “damaged”, “destroyed”, “disposed”, “abnormal”, “exception”, “cancelled”, “investigation”, or the tracking’s own status EXPIRED', 'read the scan history — the word tells what happened'],
    ['clocks', 'From the page’s own three clocks', 'the courier has not said anything is wrong; the page counts the days since the last scan and raises its hand when the silence is too long. These are not courier words — they are the engine’s arithmetic on the scan dates.'],
    ['customs_stuck', 'import clearance started and has not finished', 'a scan said “import customs clearance started” (or arrived at customs) {CS} days ago or more, and no scan since says it cleared', 'the courier has not reported a hold; the parcel is simply still in customs'],
    ['no_move', 'nothing new from the courier for {NM} days', 'the latest scan is {NM} days old or older, the parcel is not delivered, and it has at least one scan', 'most often a parcel that is moving but whose courier does not scan every step; it clears when any new scan lands'],
    ['lost', 'nothing new from the courier for {LS} days', 'the latest scan is {LS} days old or older and the parcel is not delivered', 'the strongest clock — by now the parcel is usually lost, not just unscanned; replaces No movement when it fires']
  ];
  function paintHelp() {
    var d = TK.data, el = q('tkHelpBody'); if (!el || !d) return;
    var R = d.rules || {}, fill = function (t) { return String(t).replace(/\{CS\}/g, String(R.customs_stuck_days || 3)).replace(/\{NM\}/g, String(R.no_move_days || 5)).replace(/\{LS\}/g, String(R.lost_days || 15)); };
    var h = '<div>A <b>courier alert</b> is the page’s word for “the courier’s latest scan says something other than normal movement”, or “the courier has gone quiet for too long”. It is not a judgement about the team or about lateness: a parcel on day 12 with normal scans has <b>no</b> alert; a parcel on day 3 whose courier says “address incorrect” has one. An alert never hides the parcel’s stage — it sits on top of it (a parcel can be “National courier” <i>and</i> “Delivery failed”). Delivered parcels carry no alert, except Refused and Returned, which stand.</div>';
    h += '<table><tr><th>Alert</th><th>What it means</th><th>How the page notices it</th><th>What usually follows</th></tr>';
    ALERT_HELP.forEach(function (a) {
      if (a[0] === 'courier' || a[0] === 'clocks') { h += '<tr><td colspan="4"><div class="grp">' + esc(a[1]) + '</div>' + esc(fill(a[2])) + '</td></tr>'; return; }
      var lab = (d.flag_label && d.flag_label[a[0]]) || tileName(a[0]);
      h += '<tr><td>' + esc(lab) + '</td><td>' + esc(fill(a[1])) + '</td><td>' + esc(fill(a[2])) + '</td><td><i>' + esc(fill(a[3] || '')) + '</i></td></tr>';
    });
    h += '</table><div style="margin-top:8px">Press any alert box and every order in it is listed below with a line that says <b>which words</b> of the courier, or <b>which clock</b>, raised the alert — so the alert can be checked against the scan history on the spot.</div>';
    el.innerHTML = h;
  }
  /* the one line under a flagged order that says WHY: the courier's words that matched, or the clock that ran out */
  function alertWhy(r, d) {
    var fl = r.flags || []; if (!fl.length) return '';
    var R = d.rules || {}, now = Date.now(), lab = function (f) { return (d.flag_label && d.flag_label[f]) || f; };
    var bad = fl.some(function (f) { return f === 'lost' || f === 'refused' || f === 'returned' || f === 'customs_stuck' || f === 'customs_hold' || f === 'exception'; });
    var parts = fl.map(function (f) {
      if (f === 'no_move' || f === 'lost') { var days = r.latest_at ? Math.floor((now - Date.parse(r.latest_at)) / 86400000) : 0; return '<b>' + esc(lab(f)) + '</b>: the page’s clock — the courier’s last scan was ' + esc(niceAt(r.latest_at)) + ', ' + days + ' days ago, and the rule is ' + (f === 'lost' ? n0(R.lost_days) : n0(R.no_move_days)) + ' days without a new scan.'; }
      if (f === 'customs_stuck') { var cd = r.customs_in_at ? Math.floor((now - Date.parse(r.customs_in_at)) / 86400000) : 0; return '<b>' + esc(lab(f)) + '</b>: the page’s clock — clearance started ' + esc(niceAt(r.customs_in_at)) + ', ' + cd + ' days ago, no scan since says it cleared (rule ' + n0(R.customs_stuck_days) + ' days).'; }
      return '<b>' + esc(lab(f)) + '</b>: the courier’s latest scan says “' + esc(r.flag_desc || r.latest_desc || '') + '” (' + esc(niceAt(r.latest_at)) + ').';
    });
    return '<div class="tk-why' + (bad ? ' bad' : '') + '">Courier alert — ' + parts.join(' ') + '</div>';
  }
  function paintRules() {
    var d = TK.data, el = q('tkRules'); if (!el || !d) return;
    var R = d.rules || {}, hrs = (d.round && d.round.hours) || [8, 11, 14, 17];
    el.innerHTML = '<div>' + esc(d.source || '') + '</div>' +
      '<div class="g" style="margin-top:8px">' +
      '<div><b>Days</b> — the books’ day tabs (Pakistan clock), numbered the owner’s way: 1 day = today’s orders, 13 days = thirteen days back; each midnight every day moves one place</div>' +
      '<div><b>Rounds</b> — every open parcel is read once per round; rounds start at ' + esc(hrs.map(function (x) { return x + ':00'; }).join(', ')) + ' UK and the engine works through the list in the hour that follows, 40 numbers a call; a delivered parcel is read no more</div>' +
      '<div><b>Delivery rule</b> — ' + esc(String(R.delivered_days)) + ' days; day ' + esc(String(n0(R.delivered_days) - 1)) + ' is one day before the deadline, day ' + esc(String(R.delivered_days)) + ' the final day</div>' +
      '<div><b>Customs stuck</b> — clearance started, not finished for ' + esc(String(R.customs_stuck_days)) + ' days</div>' +
      '<div><b>No movement</b> — no new scan for ' + esc(String(R.no_move_days)) + ' days</div>' +
      '<div><b>Possibly lost</b> — no new scan for ' + esc(String(R.lost_days)) + ' days and not delivered</div>' +
      '</div>' +
      '<div style="margin-top:8px">The stage boxes split every order into exactly one place. The courier boxes hold only what the carrier itself reports (one parcel can sit in two). The team’s own Delivery Status boxes are the books’ column as filled, so the page and the books can be read side by side. A day’s figures keep changing until its parcels are delivered.</div>';
  }
})();

/* view-overview.js — THE Management Business overview, rebuilt to Hasib's own pixel reference
 * (docs/reference-v2/m98m-management-overview.html): date engine with presets + custom range,
 * alert strip, collective KPI hero, today/yesterday strips, the live-listings table with
 * search, the profitability split (chart + account ranking + mini tiles), advertising with the
 * ROAS gauge, returns & cases, and the account-health grid. Every number is served by a live
 * feed (Engine reads); the two sections whose feeds are not wired yet (staff, SOPs) say so in
 * the reference's own style instead of showing invented numbers. Management/Ops only. */
(function () {

  VIEW_CSS.push(
    /* 10 Oct (owner): the dispatch clock — came · processed · remaining, refreshed every minute */
    '.o2d{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}' +
    '.o2d-t{border:1px solid var(--gold-line);border-radius:14px;padding:14px 16px;background:var(--panel-2)}' +
    '.o2d-t .k{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800}' +
    '.o2d-t b{display:block;font-size:26px;font-weight:800;margin-top:5px;font-variant-numeric:tabular-nums}' +
    '.o2d-t .s{display:block;font-size:11px;color:var(--text-3);font-weight:700;margin-top:3px}' +
    '.o2d-t.ok b{color:var(--ok)}.o2d-t.warn b{color:var(--warn)}.o2d-t.bad b{color:var(--bad)}' +
    '.o2d-tbl{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:12px}' +
    '.o2d-tbl th{font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);font-weight:800;text-align:right;padding:6px 10px;border-bottom:1px solid var(--gold-line)}' +
    '.o2d-tbl th:first-child{text-align:left}' +
    '.o2d-tbl td{padding:7px 10px;border-bottom:1px solid var(--gold-line);text-align:right;font-variant-numeric:tabular-nums;font-weight:700}' +
    '.o2d-tbl td:first-child{text-align:left}' +
    '.o2d-bar{height:7px;border-radius:99px;background:var(--panel);border:1px solid var(--gold-line);overflow:hidden;min-width:90px}' +
    '.o2d-bar i{display:block;height:100%;background:var(--ok);border-radius:99px}' +
    '.o2d-sub{font-size:11px;color:var(--text-3);font-weight:600;margin-top:8px}' +
    '.o2d-day{padding:14px 0 6px;border-top:1px solid var(--gold-line)}.o2d-day:first-of-type{border-top:0;padding-top:4px}' +
    '.o2d-dayh{font-size:14px;font-weight:800;margin:0 0 10px}.o2d-dayh .o2d-dayd{font-size:11px;color:var(--text-3);font-weight:600;margin-left:6px}' +
    '.o2d-rem{color:var(--warn)}td.o2d-zero{color:var(--text-3)}' +

    '.ov2 .sec{margin-bottom:26px}' +
    '.ov2 .sec-h{display:flex;align-items:baseline;gap:12px;margin-bottom:12px;flex-wrap:wrap}' +
    '.ov2 .sec-h h2{font-size:15px;font-weight:800;letter-spacing:.02em}' +
    '.ov2 .sec-h .hint{font-size:11.5px;color:var(--text-3);font-weight:600}' +
    '.ov2 .sec-h .tools{margin-left:auto;display:flex;gap:6px}' +
    '.ov2 .o-card{background:linear-gradient(180deg,var(--panel-2),var(--panel));border:1px solid var(--gold-line);border-radius:14px;padding:16px}' +
    '.ov2 .dates{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:20px;background:var(--panel);border:1px solid var(--gold-line);border-radius:14px;padding:10px 12px}' +
    '.ov2 .seg{display:flex;gap:4px;flex-wrap:wrap}' +
    '.ov2 .seg button{padding:7px 13px;border-radius:9px;font-weight:700;font-size:12px;color:var(--text-2);border:1px solid transparent;transition:all .16s}' +
    '.ov2 .seg button.on{color:var(--gold-a);background:rgba(233,169,60,.12);border-color:var(--gold-line-hi)}' +
    '.ov2 .custom{display:flex;align-items:center;gap:7px;margin-left:auto;flex-wrap:wrap}' +
    '.ov2 .custom label{font-size:11px;font-weight:700;color:var(--text-3);letter-spacing:.06em}' +
    '.ov2 .custom input[type=date]{background:var(--panel-2);border:1px solid var(--gold-line-hi);border-radius:8px;padding:6px 9px;font-size:12.5px;color:var(--text);color-scheme:dark}' +
    '.ov2 .btn-p{padding:7px 14px;border-radius:9px;font-weight:800;font-size:12px;color:var(--gold-ink);background:linear-gradient(135deg,var(--gold-a),var(--gold-b) 55%,var(--gold-c))}' +
    '.ov2 .range-label{width:100%;font-size:11.5px;color:var(--text-3);font-weight:600;padding:2px 4px 0}' +
    '.ov2 .alerts{border:1px solid rgba(240,96,90,.4);background:var(--bad-soft);border-radius:14px;padding:12px 14px;margin-bottom:20px;font-size:12.5px}' +
    '.ov2 .alerts a{font-weight:800}' +
    /* R7-8 organic vs promoted split bar */
    '.ov2 .ov-splitbar{height:16px;border-radius:8px;overflow:hidden;background:var(--ok,#2fb170);margin-top:8px}' +
    '.ov2 .ov-splitbar i{display:block;height:100%;background:var(--gold-a);border-right:2px solid var(--panel-2)}' +
    '.ov2 .ov-splitlg{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin-top:9px;font-size:12.5px;font-weight:700}' +
    '.ov2 .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:12px}' +
    '.ov2 .kpi{background:linear-gradient(180deg,var(--panel-2),var(--panel));border:1px solid var(--gold-line);border-radius:14px;padding:14px 15px;position:relative;overflow:hidden}' +
    '.ov2 .kpi::after{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:var(--tone,var(--gold-b));opacity:.65}' +
    '.ov2 .kpi-l{font-size:10px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:var(--text-3)}' +
    '.ov2 .kpi-v{font-size:clamp(19px,1.8vw,24px);font-weight:800;margin-top:6px;font-variant-numeric:tabular-nums}' +
    '.ov2 .kpi-v.gold{background:linear-gradient(120deg,var(--gold-c),var(--gold-a) 40%,var(--gold-b) 60%,var(--gold-c));-webkit-background-clip:text;background-clip:text;color:transparent}' +
    '.ov2 .kpi-d{font-size:11.5px;font-weight:700;margin-top:5px}' +
    '.ov2 .kpi-d.up{color:var(--ok)}.ov2 .kpi-d.dn{color:var(--bad)}.ov2 .kpi-d.mut{color:var(--text-3)}' +
    '.ov2 .kpi-s{font-size:10.5px;color:var(--text-3);font-weight:600;margin-top:2px}' +
    '.ov2 .today{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}' +
    '.ov2 .mini-rows{display:flex;flex-direction:column;gap:6px;margin-top:9px}' +
    '.ov2 .mini-row{display:flex;align-items:center;gap:9px;font-size:12.5px}' +
    '.ov2 .mini-row .n{width:96px;font-weight:700;color:var(--text-2);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.ov2 .mini-row .b{flex:1;height:6px;border-radius:99px;background:rgba(255,255,255,.06);overflow:hidden}' +
    '.ov2 .mini-row .b i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--gold-c),var(--gold-a))}' +
    '.ov2 .mini-row.blue .b i{background:linear-gradient(90deg,#2E5E96,var(--blue))}' +
    '.ov2 .mini-row .v{font-weight:700;min-width:70px;text-align:right;font-variant-numeric:tabular-nums}' +
    '.ov2 .card-t{font-size:11px;letter-spacing:.07em;color:var(--text-3);font-weight:800;text-transform:uppercase}' +
    '.ov2 .ll-tools{display:flex;gap:9px;flex-wrap:wrap;align-items:center;margin-bottom:11px}' +
    '.ov2 .ll-tools input{flex:1;min-width:200px;background:var(--panel);border:1px solid var(--gold-line-hi);border-radius:10px;padding:9px 13px;font-size:12.5px;color:var(--text)}' +
    '.ov2 .acct-chips{display:flex;gap:6px;flex-wrap:wrap}' +
    '.ov2 .acct-chips button{padding:6px 12px;border-radius:99px;font-weight:700;font-size:12px;color:var(--text-2);border:1px solid var(--gold-line-hi);transition:all .15s}' +
    '.ov2 .acct-chips button.on{color:var(--blue-2);border-color:var(--blue);background:var(--blue-soft)}' +
    '.ov2 .ll{width:100%;border-collapse:collapse;font-size:12.5px;min-width:900px}' +
    '.ov2 .ll th{font-size:9.5px;letter-spacing:.09em;text-transform:uppercase;color:var(--text-3);text-align:left;padding:9px 11px;border-bottom:1px solid var(--gold-line);font-weight:800;white-space:nowrap}' +
    '.ov2 .ll td{padding:10px 11px;border-bottom:1px solid var(--gold-line);vertical-align:middle}' +
    '.ov2 .ll tbody tr:hover{background:rgba(233,169,60,.05)}' +
    '.ov2 .campchip{padding:3px 10px;border-radius:99px;font-size:10.5px;font-weight:800;background:var(--blue-soft);color:var(--blue-2)}' +
    '.ov2 .primary-tag{font-size:9.5px;letter-spacing:.1em;font-weight:800;color:var(--gold-a);background:rgba(233,169,60,.12);border:1px solid var(--gold-line-hi);padding:3px 10px;border-radius:99px}' +
    '.ov2 .split{display:grid;grid-template-columns:1.6fr 1fr;gap:14px}' +
    '@media(max-width:1000px){.ov2 .split{grid-template-columns:1fr}}' +
    '.ov2 .mode{display:flex;gap:4px;background:var(--panel);border:1px solid var(--gold-line);border-radius:10px;padding:3px}' +
    '.ov2 .mode button{padding:6px 13px;border-radius:8px;font-weight:700;font-size:12px;color:var(--text-2)}' +
    '.ov2 .mode button.on{color:var(--gold-ink);background:linear-gradient(135deg,var(--gold-a),var(--gold-b))}' +
    '.ov2 .rank{display:flex;flex-direction:column;gap:8px}' +
    '.ov2 .rank-row{display:flex;align-items:center;gap:11px;padding:9px 11px;border-radius:11px;background:var(--panel-2);border:1px solid var(--gold-line)}' +
    '.ov2 .rank-row.top{background:linear-gradient(135deg,rgba(233,169,60,.12),transparent);border-color:var(--gold-line-hi)}' +
    '.ov2 .rank-n{font-weight:800;font-size:13px;width:22px;color:var(--text-3);text-align:center}' +
    '.ov2 .rank-row.top .rank-n{color:var(--gold-a)}' +
    '.ov2 .rank-name{font-weight:700;font-size:13px;min-width:90px}' +
    '.ov2 .rank-bar{flex:1;height:7px;border-radius:99px;background:rgba(255,255,255,.06);overflow:hidden;min-width:60px}' +
    '.ov2 .rank-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--gold-c),var(--gold-a))}' +
    '.ov2 .rank-row:not(.top) .rank-bar i{background:linear-gradient(90deg,#2E5E96,var(--blue))}' +
    '.ov2 .rank-v{font-weight:700;font-size:12.5px;min-width:78px;text-align:right;font-variant-numeric:tabular-nums}' +
    '.ov2 .rank-d{font-size:11px;font-weight:700;min-width:56px;text-align:right}' +
    '.ov2 .up{color:var(--ok)}.ov2 .dn{color:var(--bad)}' +
    '.ov2 .tiles-mini{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:9px;margin-top:12px}' +
    '.ov2 .tile{background:var(--panel-2);border:1px solid var(--gold-line);border-radius:11px;padding:10px 11px}' +
    '.ov2 .tile b{display:block;font-size:9.5px;letter-spacing:.08em;color:var(--text-3);font-weight:800;text-transform:uppercase}' +
    '.ov2 .tile span{display:block;font-weight:800;font-size:15.5px;margin-top:4px;font-variant-numeric:tabular-nums}' +
    '.ov2 .legend{display:flex;gap:14px;flex-wrap:wrap;font-size:11px;font-weight:700;color:var(--text-3);margin-top:8px}' +
    '.ov2 .legend i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:6px}' +
    '.ov2 .gauge-wrap{display:flex;align-items:center;gap:18px;flex-wrap:wrap}' +
    '.ov2 .g-side b{display:block;font-size:10px;letter-spacing:.08em;color:var(--text-3);text-transform:uppercase;font-weight:800}' +
    '.ov2 .g-side span{font-weight:800;font-size:18px}' +
    '.ov2 .cases-table{width:100%;border-collapse:collapse;font-size:12.5px;min-width:720px}' +
    '.ov2 .cases-table th{font-size:9.5px;letter-spacing:.09em;text-transform:uppercase;color:var(--text-3);text-align:left;padding:8px 10px;border-bottom:1px solid var(--gold-line);font-weight:800}' +
    '.ov2 .cases-table td{padding:9px 10px;border-bottom:1px solid var(--gold-line)}' +
    '.ov2 .tag{padding:2px 9px;border-radius:99px;font-weight:800;font-size:10.5px}' +
    '.ov2 .tag.inad{background:var(--bad-soft);color:var(--bad)}.ov2 .tag.ret{background:var(--warn-soft);color:var(--warn)}.ov2 .tag.open{background:var(--blue-soft);color:var(--blue-2)}' +
    '.ov2 .health{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}' +
    '.ov2 .h-card{background:var(--panel-2);border:1px solid var(--gold-line);border-radius:12px;padding:13px}' +
    '.ov2 .h-card .hn{display:flex;align-items:center;gap:8px;font-weight:700;font-size:13px}' +
    '.ov2 .h-dot{width:9px;height:9px;border-radius:50%}' +
    '.ov2 .h-ok{background:var(--ok);box-shadow:0 0 8px rgba(63,207,142,.5)}' +
    '.ov2 .h-warn{background:var(--warn);box-shadow:0 0 8px rgba(255,159,67,.5)}' +
    '.ov2 .h-bad{background:var(--bad);box-shadow:0 0 8px rgba(240,96,90,.5)}' +
    '.ov2 .h-rows{margin-top:9px;display:flex;flex-direction:column;gap:5px;font-size:11.5px}' +
    '.ov2 .h-rows div{display:flex;justify-content:space-between;color:var(--text-2)}' +
    '.ov2 .h-rows b{color:var(--text);font-weight:700;font-variant-numeric:tabular-nums}' +
    '.ov2 .empty{padding:18px;text-align:center;color:var(--text-3);font-size:12.5px;font-weight:600}' +
    '.ov2 .axis{font-size:9.5px;fill:var(--text-3)}' +
    '.ov2 .gridln{stroke:rgba(255,255,255,.05)}'
  );

  function oS(v) { return String(v == null ? '' : v).trim(); }
  function oN(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function oGBP(v) { return '£' + oN(v).toFixed(2); }
  function oGBP0(v) { var n = oN(v); return '£' + (Math.abs(n) >= 1000 ? (n / 1000).toFixed(1) + 'k' : n.toFixed(2)); }
  function ukToday() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date()); }
  function dShift(iso, days) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); }

  var O = { days: null, ov: null, listings: null, cs: null, extras: null, truthY: null, mode: 'd7', from: '', to: '', llQ: '', llAcc: '', pMode: 'all', pAcc: '', acct: '',
    /* 21 Nov (owner): "I want both individual days' performance when clicking a days chip and the
       collective combined data too — an option to select either". `view` is that switch: collective
       is the page as it was (one figure per window); individual lays the same window out day by day. */
    view: 'collective',
    /* 26 Nov (owner): the sales bar chart above Right now — its own grain and account */
    ss: { grain: 'day', acct: '', pick: '', data: null, key: '', dataKey: '' } };
  var O_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], O_DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function oGBPs(v) { var n = oN(v); return (n < 0 ? '\u2212\u00a3' : '\u00a3') + Math.abs(n).toFixed(2); }
  function oGBP0s(v) { var n = oN(v), a = Math.abs(n); return (n < 0 ? '\u2212\u00a3' : '\u00a3') + (a >= 1000 ? (a / 1000).toFixed(1) + 'k' : a.toFixed(2)); }
  function oDayLbl(iso) { var d = new Date(iso + 'T12:00:00Z'); return O_DOW[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + O_MON[d.getUTCMonth()]; }
  /* the days of a window, newest first, so today or yesterday heads the list */
  function oDayList(from, to) { var out = []; for (var d = from; d <= to; d = dShift(d, 1)) { out.push(d); if (out.length > 92) { break; } } return out.reverse(); }
  VIEW_CSS.push(
    '.ov2 .o-dt{width:100%;border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums}' +
    '.ov2 .o-dt th{font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);text-align:right;padding:7px 10px;border-bottom:1px solid var(--gold-line);font-weight:800;white-space:nowrap}' +
    '.ov2 .o-dt th:first-child,.ov2 .o-dt td:first-child{text-align:left}' +
    '.ov2 .o-dt td{padding:7px 10px;border-bottom:1px solid var(--gold-line);text-align:right;white-space:nowrap}' +
    '.ov2 .o-dt tr.tot td{font-weight:800;border-top:2px solid var(--gold-line-hi);background:var(--panel-2)}' +
    '.ov2 .o-dt tr.live td{background:rgba(242,176,53,.06)}' +
    '.ov2 .o-dt .o-dt-d{display:block;font-size:10px;color:var(--text-3);font-weight:600}' +
    '.ov2 .o-dt .o-dt-live{display:inline-block;margin-left:6px;padding:0 6px;border-radius:6px;font-size:9px;letter-spacing:.05em;text-transform:uppercase;font-weight:800;color:var(--gold-a);border:1px solid rgba(242,176,53,.45);vertical-align:1px}' +
    '.ov2 .o-dt .o-dt-none{color:var(--text-3);font-weight:600}' +
    '.ov2 .o-dt .pos{color:var(--ok,#2fb170)}.ov2 .o-dt .neg{color:var(--bad)}' +
    '.ov2 .o-dt-wrap{overflow-x:auto}' +
    '.ov2 .o-pending{box-shadow:0 0 0 2px rgba(242,176,53,.55);animation:oPend 1.2s ease-in-out infinite}' +
    '@keyframes oPend{0%,100%{box-shadow:0 0 0 2px rgba(242,176,53,.55)}50%{box-shadow:0 0 0 2px rgba(242,176,53,.15)}}'
  );
  /* Page-level account filter (owner, 6 Sept: "update the whole page with a selection option,
     account to account by name, and an all-accounts option which is the default"). O.acct === ''
     means ALL ACCOUNTS — every section then behaves EXACTLY as before (zero change, zero risk to
     the numbers). When an account is chosen, each section that can be made correct for one account
     is filtered — the money truth (pageMetrics), item P&L, live listings and this-month tiles take
     the account server-side; funds, VAT, ratings, health and the day books are per-account rows we
     slice client-side. The "Right now" pulse and "Staff performance" are cross-cutting by nature
     and stay all-accounts (they say so on the tin). */
  function oAcctParam(base) { base = base || {}; if (O.acct) { base.account = O.acct; } return base; }
  function oAcctRows(rows) { return O.acct ? (rows || []).filter(function (r) { return oS(r.account) === O.acct; }) : (rows || []); }
  function oScopeLabels() {
    var sub = $('o2Sub');
    if (sub) { sub.textContent = 'Management · ' + (O.acct || 'all accounts') + ' · every number has a live feed behind it'; }
    var ch = $('o2CollH');
    if (ch) { ch.textContent = (O.view === 'individual' ? 'Day by day — ' : 'Collective — ') + (O.acct ? O.acct + (O.view === 'individual' ? '' : ' — this account') : 'all accounts'); }
  }

  function oRange() {
    var t = ukToday();
    if (O.mode === 'today') { return { from: t, to: t, label: 'Today' }; }
    if (O.mode === 'yday') { var y = dShift(t, -1); return { from: y, to: y, label: 'Yesterday' }; }
    if (O.mode === 'custom' && O.from && O.to) { return { from: O.from, to: O.to, label: O.from + ' → ' + O.to }; }
    /* 20 Nov (owner): "after Yesterday I want 3, 4, 5, 6 and 14 days". Any dN chip is the last N
       UK days ending today — the same window law the 7- and 30-day chips always had, so every
       section (dispatch clock, Collective, Profitability, Advertising, the prior-window deltas)
       takes the new ones through the same path. The books feed carries 62 days, enough for the
       30-day window and its prior window. */
    var dn = /^d(\d+)$/.exec(String(O.mode || ''));
    var n = dn ? Math.max(1, Math.min(31, Number(dn[1]) || 7)) : 7;
    return { from: dShift(t, -(n - 1)), to: t, label: 'Last ' + n + ' days' };
  }
  function oRows(from, to) {
    /* the day books for the range — scoped to the chosen account when the page is filtered, so the
       Profitability chart, per-account ranking and totals all read that one account's books */
    return oAcctRows(O.days || []).filter(function (r) { return r.date >= from && r.date <= to; });
  }
  function oSum(rows) {
    var t = { sold: 0, oe: 0, cost: 0, ads: 0, profit: 0 };
    rows.forEach(function (r) { t.sold += oN(r.sold); t.oe += oN(r.oe); t.cost += oN(r.cost); t.ads += oN(r.ads); t.profit += oN(r.profit); });
    t.net = t.profit - t.ads;               // the min-to-max truth: what is left AFTER advertising
    return t;
  }

  /* One honest failure panel, reused. It names the feed, quotes the server, and offers a retry —
     never a spinner that never stops. */
  function oFeedFailed(boxId, label, err) {
    var b = $(boxId);
    if (!b) { return; }
    var msg = (err && err.message) ? String(err.message) : 'no answer from the server';
    b.innerHTML = '<div class="o-card"><div class="empty">Could not load ' + esc(label) + '.' +
      '<div style="margin-top:6px;color:var(--text-3);font-weight:600;font-size:12px">' + esc(msg) + '</div>' +
      '<button class="minibtn" id="' + boxId + 'Retry" style="margin-top:10px">Try again</button></div></div>';
    var r = $(boxId + 'Retry');
    if (r) { r.onclick = function () { b.innerHTML = '<div class="spinner"></div>'; oFetchAll(); }; }
  }

  // ---------- fetches (each section paints as its feed lands) ----------
  /* 4 Nov (owner: cards reading "did not answer" / "Loading…" after a page open): one feed
     reader for this page. A refused read — D1 says "overloaded" at a cron tick, a cold worker —
     gets ONE more try 15 s later before its card says so, so the page heals itself within half
     a minute instead of waiting for the 5-minute tick. `delayMs` staggers the first-load burst
     so a dozen reads do not land on the database inside the same ten seconds. The generation
     guard stops a late answer painting over a newer Refresh or account change. */
  O.fetchGen = 0;
  function oFeed(action, payload, delayMs) {
    var gen = O.fetchGen;
    var alive = function () { return gen === O.fetchGen; };
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        if (!alive()) { return; }
        api(action, payload).then(function (d) { if (alive()) { resolve(d); } }, function () {
          if (!alive()) { return; }
          setTimeout(function () {
            if (!alive()) { return; }
            api(action, payload).then(function (d) { if (alive()) { resolve(d); } }, function (e2) { if (alive()) { reject(e2); } });
          }, 15000);
        });
      }, delayMs || 0);
    });
  }
  function oFetchAll() {
    /* Every feed here used to end in an empty catch, so a failure left its panel spinning on
       "Loading…" for ever — indistinguishable from a slow network, and the reason this screen
       looked dead rather than broken. A feed that fails now says so, in its own panel, with a
       way back. */
    O.fetchGen = (O.fetchGen || 0) + 1;
    if ($('o2Sales') && O.ss.dataKey) { oSalesLoad(true); }
    oFeed('dailyReport', {}, 0).then(function (d) {
      O.days = (d && d.rows) || [];
      /* Night-list fix ("wrong stats"): the nightly book knows nothing of today — merge the
         server's LIVE overlay in: real revenue/cost from orders, INTRADAY ad spend, and order
         earning from fee-landed orders only. Larger value wins so a late rollup never shrinks. */
      var live = (d && d.today_live) || [], today = (d && d.today) || ukToday();
      O.todayLive = live;
      var by = {};
      O.days.forEach(function (r) { if (r.date === today) { by[r.account] = r; } });
      live.forEach(function (l) {
        var b = by[l.account];
        if (!b) { b = { account: l.account, date: today, sold: 0, oe: 0, cost: 0, ads: 0, profit: 0 }; by[l.account] = b; O.days.push(b); }
        b.sold = Math.max(oN(b.sold), oN(l.sold));
        b.cost = Math.max(oN(b.cost), oN(l.cost));
        b.ads = Math.max(oN(b.ads), oN(l.ads));
        if (!oN(b.oe)) { b.oe = oN(l.oe_known); }
        b.profit = oN(b.oe) - oN(b.cost);
      });
      oPaintDated();
      oPaintToday();          // the ad-spend · ROAS card reads these book rows — repaint once they land
      oPaintAds();            // 4 Nov: the advertising card sums the books over the chosen range
    })
      .catch(function (e) { O.days = []; oPaintDated(); oFeedFailed('o2Kpis', 'the daily book', e); });
    oFeed('mgmtOverview', {}, 1500).then(function (d) {
      O.ov = d || {};
      /* R8 Wave 3: the delay Hasib saw was invisible, which made it feel broken. Now every
         refresh stamps when these numbers were built, and says what lags and why. */
      try {
        var st = $('o2Stamp');
        if (st && O.ov.as_of) {
          st.textContent = 'live pulse per account · as of ' + (fmtPkt(O.ov.as_of, true) || '') +
            (O.ov.freshness_note ? ' · ' + O.ov.freshness_note : '');
        }
      } catch (e) {}
      oPaintAlerts(); oPaintToday(); oPaintAds(); oPaintHealth();
      oPaintDated();          // the live "today" tile rides on this feed, not on dailyReport
    }).catch(function (e) { oFeedFailed('o2Today', 'today\u2019s live figures', e); });
    oFeed('csDesk', {}, 5500).then(function (d) { O.cs = d || {}; oPaintCases(); })
      .catch(function (e) { oFeedFailed('o2Cases', 'returns and cases', e); });
    /* the plain headline numbers (traffic, advertised count, CS load, returns) — one Engine read,
       account-scoped when a single account is chosen */
    oFeed('bizExtras', oAcctParam({}), 2500).then(function (d) { O.extras = d || null; oPaintExtras(); })
      .catch(function (e) { var b = $('o2Extras'); if (b) { b.innerHTML = '<div class="empty">These headline numbers could not load: ' + esc((e && e.message) || 'no answer') + '</div>'; } });
    oFeed('fundsSummary', {}, 3000).then(function (d) { O.funds = d || {}; oPaintMoney(); })
      .catch(function () { O.funds = { accounts: [] }; oPaintMoney(); });
    /* 4 Nov: register reads queue one at a time per tab (shell truthPage). The chosen-range read
       feeds the Collective block, highest on the page, so it goes into the lane FIRST — month
       (VAT card) and yesterday (profit strip) follow. */
    oPaintKpis(oRange());
    /* 4 Nov: the ratings strip reads accountHealth — it used to wait on the month register read
       and vanished with it ("Loading…" for ever). It loads on its own now. */
    oPaintRatings();
    oTruthMonth(0);
    /* Owner (18 Oct, both screenshots side by side): "yesterday's profit per account is showing a
       wrong number — fix it, take it from Sales analysis." One day, the same scope, the SAME
       truthPage call Sales analysis makes for its Yesterday chip; oPaintToday sums it exactly the
       way sxAcctAgg does. The month-wide call above is not reused for this: on the 1st of a month
       it does not contain yesterday at all. */
    oTruthYday(0);
  }

  /* 4 Nov: the two register reads the page depends on, each with ONE retry a few seconds later
     (the shell now queues register reads, so a retry lands on a quieter database) and an honest
     message on the card when the retry fails too — never a "filling…" that fills nothing. */
  function oTruthMonth(attempt) {
    truthPage(oAcctParam({ from: pkDayStr(0).slice(0, 8) + '01', to: pkDayStr(0) }))
      .then(function (d) { O.truth = d || null; O.truthErr = ''; oPaintMoney(); oPaintKpis(oRange()); })
      .catch(function (e) {
        if (!attempt) { setTimeout(function () { oTruthMonth(1); }, 12000); return; }
        O.truth = null; O.truthErr = String((e && e.message) || 'no answer from the Engine'); oPaintMoney();
      });
  }
  function oTruthYday(attempt) {
    var ydY = dShift(ukToday(), -1);
    truthPage(oAcctParam({ from: ydY, to: ydY }))
      .then(function (d) { O.truthY = d || { failed: true }; oPaintToday(); })
      .catch(function () {
        if (!attempt) { setTimeout(function () { oTruthYday(1); }, 15000); return; }
        O.truthY = { failed: true }; oPaintToday();
      });
  }

  /* 30 Aug (owner): "show the amount currently in the account — your funds" + "VAT I need to
     pay ... for that specific account". Two cards: eBay's own seller funds per account, and the
     calculator's VAT-to-HMRC line per account, month to date. */
  /* 4 Sept (owner): "common man" headline tiles — the numbers a non-technical owner scans first.
     Traffic (eBay's own impressions/views, a day behind), how many listings are actually being
     advertised, the customer-service reply backlog, and returns this month vs last. One bizExtras
     read; each tile deep-links to the board that owns it. */
  function oPaintExtras() {
    var box = $('o2Extras');
    if (!box) { return; }
    var d = O.extras;
    if (!d) { return; }
    var fmtK = function (n) { n = oN(n); return n >= 10000 ? (n / 1000).toFixed(1) + 'k' : n.toLocaleString('en-GB'); };
    var tr = d.traffic || {}, trTm = tr.tm || {}, trLm = tr.lm || {};
    var ads = d.ads || {}, adsTot = oN(ads.advertised) + oN(ads.unadvertised);
    var cs = d.cs || {}, ret = d.returns || {}, rTm = ret.tm || {}, rLm = ret.lm || {};
    var tile = function (view, label, val, sub, bad) {
      return '<a href="#' + view + '" style="text-decoration:none;color:inherit">' +
        '<div class="ac-tile' + (bad ? ' bad' : '') + '"><div class="k">' + label + '</div>' +
        '<div class="v">' + val + '</div>' +
        (sub ? '<div style="font-size:10.5px;color:var(--text-3);font-weight:700;margin-top:4px">' + sub + '</div>' : '') +
        '</div></a>';
    };
    box.innerHTML = '<div class="ac-tiles">' +
      tile('trafficAccounts', 'Shop views · this month', fmtK(trTm.views),
        fmtK(trTm.imp) + ' impressions · ' + fmtK(trLm.views) + ' views last month') +
      tile('adsCentre', 'Listings advertised', fmtK(ads.advertised),
        'of ' + fmtK(adsTot) + ' live · ' + fmtK(ads.unadvertised) + ' not advertised') +
      tile('csDesk', 'Replies needed', oN(cs.replies_required).toLocaleString('en-GB'),
        oN(cs.resolved).toLocaleString('en-GB') + ' cases resolved to date', oN(cs.replies_required) > 0) +
      tile('csDesk', 'Returns · this month', oN(rTm.n).toLocaleString('en-GB'),
        oGBP0(rTm.gbp) + ' refunded · ' + oN(rLm.n) + ' last month (' + oGBP0(rLm.gbp) + ')') +
    '</div>';
  }

  function oPaintMoney() {
    var box = $('o2Money');
    if (!box) { return; }
    var f = O.funds, v = O.vat;
    if (!f && !v) { return; }
    var h = '';
    var fa = oAcctRows((f && f.accounts) || []);   // one account when the page is scoped, else all
    var okF = fa.filter(function (a) { return !a.error; });
    var tAvail = 0, tHold = 0, tProc = 0, tTot = 0;
    okF.forEach(function (a) { tAvail += oN(a.available); tHold += oN(a.on_hold); tProc += oN(a.processing); tTot += oN(a.total); });
    h += '<div class="o-card"><div class="card-t">Your funds — live from eBay</div>' +
      (okF.length
        ? '<div style="font-size:24px;font-weight:800;margin-top:8px" class="kpi-v gold">' + oGBP0(tTot) + '</div>' +
          '<div style="font-size:11.5px;color:var(--text-3);font-weight:700;margin-top:2px">available ' + oGBP0(tAvail) + ' · processing ' + oGBP0(tProc) + ' · on hold ' + oGBP0(tHold) + '</div>' +
          '<div class="mini-rows">' + fa.map(function (a) {
            return '<div class="mini-row"><span class="n">' + esc(oS(a.account)) + '</span>' +
              '<span class="b"><i style="width:' + (tTot ? Math.round(oN(a.total) / tTot * 100) : 0) + '%"></i></span>' +
              '<span class="v">' + (a.error ? '<span style="color:var(--text-3)" title="' + esc(oS(a.error)).replace(/"/g, '&quot;') + '">—</span>'
                : oGBP0(a.total) + (a.stale ? ' <span style="color:var(--warn);font-size:10px" title="eBay refused the latest read (' + esc(oS(a.stale_reason)).replace(/"/g, '&quot;') + ') — this is the last good figure' + (a.as_of ? ', from ' + esc(String(a.as_of).slice(0, 16).replace('T', ' ')) + ' UTC' : '') + '">⏳</span>' : '')) + '</span></div>';
          }).join('') + '</div>'
        : '<div class="empty" style="padding:14px 0">' + (fa.length ? 'eBay\u2019s Finances API refused every account just now (' + esc(oS((fa[0] || {}).error)) + ') — it retries within a minute.' : 'Loading…') + '</div>') +
      (okF.some(function (a) { return a.stale; }) ? '<div class="kpi-s" style="margin-top:8px">⏳ = eBay refused the latest read for that account; its last good figure is shown and it is re-asked within a minute.</div>' : '') +
      '</div>';
    /* TRUTH v2 WO-03 (money LIVE): VAT to pay = Σ the day tabs' own 'VAT to HMRC' column,
       month to date, per account — the calculator writes it, the portal reads it. */
    var vm = (O.truth && O.truth.metrics) || null;
    var byA = vm ? (vm.MONEY_BY_ACCOUNT.value || {}) : {};
    var vaNames = Object.keys(byA).filter(function (a) { return !O.acct || a === O.acct; }).sort();
    var vatTotal = vaNames.reduce(function (t2, a) { return t2 + oN(byA[a].vat); }, 0);
    h += '<div class="o-card"><div class="card-t">VAT to pay — Σ VAT to HMRC · month to date</div>' +
      (vaNames.length
        ? '<div style="font-size:24px;font-weight:800;margin-top:8px" class="kpi-v gold">' + oGBP0(vatTotal) + '</div>' +
          '<div style="font-size:11.5px;color:var(--text-3);font-weight:700;margin-top:2px">the money workbook\u2019s own column, row by row ' + (vm ? mChip(vm.VAT_TO_HMRC) : '') + '</div>' +
          '<div class="mini-rows">' + vaNames.map(function (a) {
            var mx = vaNames.reduce(function (m, x) { return Math.max(m, oN(byA[x].vat)); }, 1);
            return '<div class="mini-row blue"><span class="n">' + esc(a) + '</span>' +
              '<span class="b"><i style="width:' + Math.max(2, Math.round(oN(byA[a].vat) / mx * 100)) + '%"></i></span>' +
              '<span class="v">' + oGBP0(byA[a].vat) + '</span></div>';
          }).join('') + '</div>' +
          '<div style="font-size:11px;color:var(--text-3);font-weight:600;margin-top:8px">rows written this month: ' + vaNames.reduce(function (t2, a) { return t2 + oN(byA[a].rows); }, 0) + ' — a missing row is missing VAT, not zero VAT.</div>'
        : '<div class="empty" style="padding:14px 0">' + (O.truthErr ? 'The books register did not answer: ' + esc(O.truthErr) + ' — press Refresh.' : 'The books mirror is filling…') + '</div>') +
      '</div>';
    box.innerHTML = h;
  }

  /* TRUTH v2 WO-03 step 5: the rating strip — RATING per account from eBay's Analytics API. */
  function oPaintRatings() {
    var host = $('o2Ratings');
    if (!host) { return; }
    oFeed('accountHealth', {}, 2000).then(function (d) {
      var stds = oAcctRows((d && d.standards) || []);   // scope to the chosen account when one is set
      if (!stds.length) { host.innerHTML = '<div class="empty">' + (O.acct ? 'No standards row for ' + esc(O.acct) + ' yet.' : 'The standards sync has not landed yet.') + '</div>'; return; }
      host.innerHTML = stds.map(function (r) {
        var p = (r.profiles || [])[0] || {};
        var lv = String(p.standardsLevel || '');
        var tone = /TOP_RATED|ABOVE/.test(lv) ? 'ok' : /BELOW/.test(lv) ? 'bad' : 'warn';
        var mets = p.metrics || [];
        var pick = function (re) {
          var m = null;
          mets.some(function (x) { if (re.test(String(x.name || x.metricKey || ''))) { m = x; return true; } return false; });
          if (!m) { return '—'; }
          var v = (m.value && (m.value.value !== undefined ? m.value.value : m.value));
          return String(v == null ? '—' : v);
        };
        return '<div class="tile"><b>' + esc(oS(r.account)) + '</b>' +
          '<span style="display:block;font-weight:800;color:var(--' + tone + ');font-size:12px;margin:3px 0">' + esc(lv.replace(/_/g, ' ') || '—') + '</span>' +
          '<div style="font-size:10.5px;color:var(--text-3);font-weight:700;line-height:1.7">defects ' + esc(pick(/defect/i)) +
          ' · late ' + esc(pick(/late/i)) + ' · cases w/o res. ' + esc(pick(/without seller|resolution/i)) + '</div>' +
          (p.cycle && p.cycle.evaluationDate ? '<div style="font-size:9.5px;color:var(--text-3);margin-top:3px">evaluated ' + esc(String(p.cycle.evaluationDate).slice(0, 10)) + '</div>' : '') +
          '</div>';
      }).join('');
    }).catch(function () { host.innerHTML = '<div class="empty">Standards feed did not answer twice — press Refresh.</div>'; });
  }

  /* The reference's staff section, fed by the portal's own activity ledger (teamPerformance —
   * the same numbers the Team performance desk shows). Top producer gets the hero band. */
  function oPaintStaff(d) {
    var box = $('o2Staff');
    if (!box) { return; }
    var people = null;
    if (d) {
      ['people', 'staff', 'rows', 'members', 'team'].some(function (k) {
        if (Object.prototype.toString.call(d[k]) === '[object Array]' && d[k].length) { people = d[k]; return true; }
        return false;
      });
      if (!people) {
        Object.keys(d).some(function (k) {
          var v = d[k];
          if (Object.prototype.toString.call(v) === '[object Array]' && v.length && typeof v[0] === 'object' && (v[0].name || v[0].email)) { people = v; return true; }
          return false;
        });
      }
    }
    if (!people || !people.length) {
      box.innerHTML = '<div class="o-card"><div class="empty">No staff activity recorded for this week yet — <a href="#" data-o2-nav="team" style="font-weight:800">Team performance</a> has the full desk.</div></div>';
      return;
    }
    var score = function (p) { return oN(p.tasks_completed) + oN(p.listings) + oN(p.orders_processed) + oN(p.replies_sent) + oN(p.hunts) + oN(p.revisions_done); };
    people = people.slice().sort(function (a, b) { return score(b) - score(a); });
    var top = people[0];
    var initials = oS(top.name || top.email).split(/[\s@.]+/).map(function (w) { return (w[0] || '').toUpperCase(); }).slice(0, 2).join('');
    var h = '<div class="o-card" style="background:linear-gradient(135deg,rgba(233,169,60,.12),transparent 60%);border-color:var(--gold-line-hi);display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-bottom:12px">' +
      '<div style="width:52px;height:52px;border-radius:50%;flex:none;display:grid;place-items:center;font-weight:800;font-size:16px;color:var(--gold-ink);background:linear-gradient(135deg,var(--gold-a),var(--gold-c))">' + esc(initials) + '</div>' +
      '<div><h3 style="font-size:16px;font-weight:800">' + esc(oS(top.name || top.email)) + '</h3><div style="font-size:12px;color:var(--text-2);font-weight:600">' + esc(oS(top.role)) + ' · the week\'s highest recorded output</div></div>' +
      '<div style="margin-left:auto;display:flex;gap:18px;flex-wrap:wrap">' +
        '<div><b style="display:block;font-size:9.5px;letter-spacing:.08em;color:var(--gold-a);font-weight:800;text-transform:uppercase">Tasks done</b><span style="font-weight:800;font-size:16px">' + oN(top.tasks_completed) + '</span></div>' +
        '<div><b style="display:block;font-size:9.5px;letter-spacing:.08em;color:var(--gold-a);font-weight:800;text-transform:uppercase">On time</b><span style="font-weight:800;font-size:16px">' + (top.on_time_pct !== undefined && top.on_time_pct !== '' ? oN(top.on_time_pct) + '%' : '—') + '</span></div>' +
      '</div></div>';
    h += '<div class="o-card scroll" style="padding:10px"><table class="cases-table" style="min-width:860px"><thead><tr>' +
      '<th>Person</th><th>Tasks</th><th>On time</th><th>Listings</th><th>Revisions</th><th>Hunts</th><th>Orders</th><th>CS replies</th><th>Wrong orders caused</th></tr></thead><tbody>';
    people.forEach(function (p) {
      h += '<tr><td><b>' + esc(oS(p.name || p.email)) + '</b><div style="font-size:10.5px;color:var(--text-3)">' + esc(oS(p.role)) + '</div></td>' +
        '<td class="num">' + oN(p.tasks_completed) + '</td>' +
        '<td class="num">' + (p.on_time_pct !== undefined && p.on_time_pct !== '' ? oN(p.on_time_pct) + '%' : '—') + '</td>' +
        '<td class="num">' + oN(p.listings) + '</td>' +
        '<td class="num">' + oN(p.revisions_done) + '</td>' +
        '<td class="num">' + oN(p.hunts) + '</td>' +
        '<td class="num">' + oN(p.orders_processed) + '</td>' +
        '<td class="num">' + oN(p.replies_sent) + '</td>' +
        '<td class="num" style="' + (oN(p.wrong_orders_caused) ? 'color:var(--bad);font-weight:800' : '') + '">' + oN(p.wrong_orders_caused) + '</td></tr>';
    });
    h += '</tbody></table></div>';
    box.innerHTML = h;
  }

  // ---------- date-driven block: KPIs + profitability ----------
  /* 4 Nov: everything the chips drive, in one place — the dated block (KPIs + profitability), the
     dispatch clock (its own engine read) and the advertising card (the books, client-side). */
  function oRangeChanged() { oPaintDated(); oDispatchLoad(); oPaintAds(); }
  function oPaintDated() {
    var r = oRange();
    var lbl = $('o2RangeLbl');
    if (lbl) { lbl.innerHTML = 'Showing <b>' + esc(r.label) + '</b> · ' + esc(r.from) + ' → ' + esc(r.to) + ' · <b>' + (O.view === 'individual' ? 'individual days' : 'collective') + '</b> · UK business days · drives the dispatch clock, Collective, Profitability and Advertising'; }
    oPaintKpis(r); oPaintProfit(r); oPaintRefundHist(r);
  }
  /* one read per chosen range and account: oPaintDated runs several times as the feeds land */
  function oPaintRefundHist(r) {
    var el = $('o2RefundHist'), key = r.from + '|' + r.to + '|' + (O.acct || '') + '|' + (O.fetchGen || 0);
    if (!el || !window.M98M_REFUND_HISTORY || el.getAttribute('data-key') === key) { return; }
    el.setAttribute('data-key', key);
    window.M98M_REFUND_HISTORY.mount(el, { from: r.from, to: r.to, account: O.acct || '', by: 'refund' });
  }

  /* INDIVIDUAL DAYS (owner, 21 Nov): the window laid out one row per UK day, newest first, from
     the daily books — sold, order earning, AliExpress cost, ads, profit before ads, the sheet's own
     Actual (after ads and returns) and the margin — with the whole window summed underneath, which
     is the collective figure. Today is the live overlay and has no Actual until the books roll. */
  function oPaintDays(box, r) {
    if (O.days === null) { box.innerHTML = '<div class="empty" style="grid-column:1/-1">Loading the daily books…</div>'; return; }
    /* 21 Nov (owner): "the data for each individual day shown as the dispatch block is — its sold
       and so on for that day, by each account". One block per UK day of the window, newest first:
       the day's money tiles, then the account table for that day. The window's total is one line
       above the blocks. All from the daily books; today is the live overlay and has no settled
       Actual until the books roll. */
    var t = ukToday(), rows = oRows(r.from, r.to), tot = oSum(rows);
    var byDay = {};
    rows.forEach(function (x) { (byDay[x.date] = byDay[x.date] || []).push(x); });
    var days = oDayList(r.from, r.to);
    var cls = function (v) { return v < 0 ? ' style="color:var(--bad)"' : ''; };
    var tile = function (k, v, s, tone) { return '<div class="o2d-t' + (tone ? ' ' + tone : '') + '"><span class="k">' + k + '</span><b' + (String(v).charAt(0) === '\u2212' ? ' style="color:var(--bad)"' : '') + '>' + v + '</b><span class="s">' + s + '</span></div>'; };
    var h = '<div class="o2d-sub" style="margin:0 0 10px">All ' + esc(r.label.toLowerCase()) + ' together: sold <b>' + oGBPs(tot.sold) + '</b> · order earning <b>' + oGBPs(tot.oe) + '</b> · Ali cost <b>' + oGBPs(tot.cost) + '</b> · ads <b>' + oGBPs(tot.ads) + '</b> · profit before ads <b>' + oGBPs(tot.profit) + '</b> · ' + esc(r.from + ' \u2192 ' + r.to) + ' · ' + (O.acct ? esc(O.acct) : 'all accounts') + '</div>';
    h += days.map(function (d) {
      var live = d === t, list = (byDay[d] || []).slice().sort(function (p, q) { return oN(q.sold) - oN(p.sold); });
      var blk = '<div class="o2d-dayh">' + oDayLbl(d) + (live ? ' <span style="color:var(--gold-a)">\u00b7 today, live</span>' : '') + ' <span class="o2d-dayd">' + d + '</span></div>';
      if (!list.length) { return '<div class="o2d-day">' + blk + '<div class="empty" style="padding:4px 0 6px">' + (d > t ? 'Not reached yet.' : 'No day book held for ' + esc(d) + ' yet.') + '</div></div>'; }
      /* a day book nobody has filled yet carries ads from eBay's report and nothing else: its profit
         and actual are not nought, they are not written yet, and the row and the tile say so */
      var filled = function (x) { return !!(oN(x.sold) || oN(x.oe) || oN(x.cost)); };
      var nFilled = list.filter(filled).length;
      var s = oSum(list), act = 0, actN = 0;
      list.forEach(function (x) { if (!live && filled(x) && x.actual != null && x.actual !== '') { act += oN(x.actual); actN++; } });
      var actV = (!live && actN) ? act : null;
      var m = s.sold ? ((actV != null ? actV : s.profit - s.ads) / s.sold * 100) : null;
      var dayWord = live ? 'today' : oDayLbl(d);
      blk += '<div class="o2d">' +
        tile('Sold ' + esc(dayWord), oGBPs(s.sold), 'the books\u2019 sold · ' + (nFilled < list.length ? nFilled + ' of ' + list.length + ' account books filled' : list.length + ' account' + (list.length === 1 ? '' : 's'))) +
        tile('Order earning', oGBPs(s.oe), 'after eBay fees') +
        tile('Ali cost', oGBPs(s.cost), 'paid cost on the day tab') +
        tile('Ads', oGBPs(s.ads), live ? 'intraday, both families' : 'eBay\u2019s reports, both families') +
        tile('Profit before ads', oGBPs(s.profit), '0.8 × (order earning − Ali cost)', s.profit < 0 ? 'warn' : 'ok') +
        tile('Actual · after ads &amp; returns', actV == null ? '\u2014' : oGBPs(actV), actV == null ? (live ? 'settles tonight' : 'not in the books yet') : 'the sheet\u2019s own column' + (actN < list.length ? ' · ' + actN + ' of ' + list.length + ' accounts settled' : ''), actV != null && actV < 0 ? 'warn' : 'ok') +
        tile('Margin', m == null ? '\u2014' : m.toFixed(1) + '%', actV != null ? 'actual ÷ sold' : 'profit less ads ÷ sold') +
        '</div>';
      blk += '<div class="scroll"><table class="o2d-tbl"><thead><tr><th>Account</th><th>Sold</th><th>Order earning</th><th>Ali cost</th><th>Ads</th><th>Profit before ads</th><th>Actual</th><th>Margin</th></tr></thead><tbody>' +
        list.map(function (x) {
          if (!filled(x)) {
            return '<tr><td>' + esc(oS(x.account)) + '</td><td class="o2d-zero" colspan="3" style="text-align:left;padding-left:16px">' + (live ? 'no order yet today' : 'day book not filled in yet') + '</td><td>' + oGBPs(x.ads) + '</td><td class="o2d-zero" colspan="3" style="text-align:left;padding-left:16px">' + (live ? 'settles tonight' : 'not written yet — ads are already on eBay’s report') + '</td></tr>';
          }
          var xa = (!live && x.actual != null && x.actual !== '') ? oN(x.actual) : null;
          var xm = oN(x.sold) ? ((xa != null ? xa : oN(x.profit) - oN(x.ads)) / oN(x.sold) * 100) : null;
          return '<tr><td>' + esc(oS(x.account)) + '</td><td>' + oGBPs(x.sold) + '</td><td>' + oGBPs(x.oe) + '</td><td>' + oGBPs(x.cost) + '</td><td>' + oGBPs(x.ads) + '</td>' +
            '<td' + cls(oN(x.profit)) + '>' + oGBPs(x.profit) + '</td>' +
            '<td' + (xa == null ? ' class="o2d-zero"' : cls(xa)) + '>' + (xa == null ? (live ? 'settles tonight' : '\u2014') : oGBPs(xa)) + '</td>' +
            '<td>' + (xm == null ? '\u2014' : xm.toFixed(1) + '%') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      return '<div class="o2d-day">' + blk + '</div>';
    }).join('');
    h += '<div class="o2d-sub">From the daily books (the Sales Analysis day tabs, rolled nightly). Profit before ads = 0.8 × (order earning − Ali cost); Actual is the sheet\u2019s own column after ads and returns. Today rides the live overlay. The Collective view reads the money register instead, so its figures can differ by the days the books have not caught up on.</div>';
    box.innerHTML = '<div style="grid-column:1/-1">' + h + '</div>';
  }
  function oPaintKpis(r) {
    var box = $('o2Kpis');
    if (!box) { return; }
    if (O.view === 'individual') { oPaintDays(box, r); return; }
    /* TRUTH v2 WO-03 (money LIVE): the money tiles read the register for the CHOSEN RANGE —
       Σ Raw Profit, Σ VAT to HMRC, Σ True Order Earning, sheet Sold with the eBay sub-line and
       rows coverage. Ads-family tiles keep the old path until the ads module flips (Phase 4). */
    var tKey = 't:' + r.from + '|' + r.to + '|' + O.acct;
    if (O.truthRangeKey !== tKey) {
      /* 4 Nov: the register is the headline and the ONLY path until it has genuinely failed
         twice. The old code fired the P&L brain's two heavy scans at the same moment as the
         register read, which tipped D1 into "overloaded", and a failed register read was never
         asked again — the block then sat on an error for the rest of the visit. */
      O.truthRangeKey = tKey; O.truthRange = null; O.truthRangeFailed = '';
      O.pnlKey = ''; O.pnlCur = null; O.pnlPrev = null;
      box.innerHTML = '<div class="empty">Reading the money register for ' + esc(r.label) + '…</div>';
      var askRegister = function (attempt) {
        truthPage(oAcctParam({ from: r.from, to: r.to })).then(function (d) {
          if (O.truthRangeKey !== tKey) { return; }
          O.truthRange = d;
          oPaintKpis(r);
        }).catch(function () {
          if (O.truthRangeKey !== tKey) { return; }
          if (!attempt) { setTimeout(function () { askRegister(1); }, 10000); return; }
          O.truthRangeFailed = tKey;   // the P&L brain takes over below
          oPaintKpis(r);
        });
      };
      askRegister(0);
      return;
    }
    if (O.truthRange && O.truthRange.metrics) {
      var M = O.truthRange.metrics;
      var cov = M.ROWS_COVERAGE.value || {};
      var sApi = (M.SOLD_API.value || {}).all;
      /* 2 Sept (owner): headline UP-TO-DATE money — books where the sheet is filled, the eBay
         API pushed through the sheet's own formula for the days staff have not filled yet. */
      var LAG = (M.BOOKS_LAG && M.BOOKS_LAG.value) || {};
      var lagN = LAG.lagging_account_days || 0;
      var U = lagN > 0 ? {
        sold: M.SOLD_UPTODATE && M.SOLD_UPTODATE.value, te: M.TE_UPTODATE && M.TE_UPTODATE.value,
        vat: M.VAT_UPTODATE && M.VAT_UPTODATE.value, actual: M.ACTUAL_UPTODATE && M.ACTUAL_UPTODATE.value,
        ali: M.ALI_UPTODATE && M.ALI_UPTODATE.value, margin: M.MARGIN_UPTODATE && M.MARGIN_UPTODATE.value
      } : null;
      var lagChip = lagN > 0
        ? ' <span class="pill" style="background:rgba(80,160,255,.14);color:var(--blue,#69b7ff);font-weight:800">LIVE · ' + lagN + ' day-book' + (lagN === 1 ? '' : 's') + ' filling</span>'
        : '';
      var lagSub = lagN > 0
        ? 'books ' + oGBP0(M.SOLD_SHEET.value) + ' + eBay API for ' + lagN + ' unfilled day-book' + (lagN === 1 ? '' : 's') + ' (' + (LAG.rows_filled || 0) + ' of ' + (LAG.orders_expected || 0) + ' rows filled there)' + (LAG.estimates_used ? ' · profit family estimated from each account\'s own last-14-day books ratios' : '')
        : null;
      var mkT = function (label, val, sub, tone) {
        return '<div class="kpi" style="--tone:var(--' + (tone || 'gold-b') + ')"><div class="kpi-l">' + label + '</div>' +
          '<div class="kpi-v' + (tone === 'gold-b' ? ' gold' : '') + '">' + val + '</div>' +
          '<div class="kpi-s">' + sub + '</div></div>';
      };
      box.innerHTML =
        (U
          ? mkT('SOLD — UP TO DATE', oGBP0(U.sold), lagSub + lagChip + ' ' + mChip(M.SOLD_SHEET), 'gold-b') +
            mkT('ACTUAL PROFIT — UP TO DATE', oGBP0(U.actual), 'each account\'s own books ratio on live eBay sold · books alone: ' + oGBP0((M.ACTUAL_AFTER_RETURNS || M.ACTUAL_PROFIT).value) + lagChip, 'gold-b') +
            mkT('VAT TO HMRC — UP TO DATE', oGBP0(U.vat), 'books VAT ratio on live sold · books alone: ' + oGBP0(M.VAT_TO_HMRC.value) + lagChip, 'blue') +
            mkT('TRUE ORDER EARNING', oGBP0(U.te), 'books TE ratio on live sold · books: ' + oGBP0(M.TRUE_EARNING.value) + lagChip, 'blue') +
            mkT('ALIEXPRESS COST', oGBP0(U.ali), 'books Ali-cost ratio on live sold · books: ' + oGBP0(M.ALI_COST.value), 'warn') +
            mkT('MARGIN', U.margin == null ? '—' : U.margin + '%', 'actual ÷ sold, up to date', 'ok')
          : mkT('SOLD (BOOKS)', oGBP0(M.SOLD_SHEET.value), 'eBay: ' + oGBP0(sApi || 0) + ' · rows ' + (cov.rows || 0) + ' of ' + (cov.orders || 0) + ' ' + mChip(M.SOLD_SHEET), 'gold-b') +
            mkT('ACTUAL PROFIT', oGBP0((M.ACTUAL_AFTER_RETURNS || M.ACTUAL_PROFIT).value), 'Σ Actual Profit — the sheet\'s own column (raw − returns) ' + mChip(M.ACTUAL_PROFIT), 'gold-b') +
            mkT('VAT TO HMRC', oGBP0(M.VAT_TO_HMRC.value), 'Σ VAT to HMRC · True Earning − VAT = Raw ' + mChip(M.VAT_TO_HMRC), 'blue') +
            mkT('TRUE ORDER EARNING', oGBP0(M.TRUE_EARNING.value), 'Σ True Order Earning', 'blue') +
            mkT('ALIEXPRESS COST', oGBP0(M.ALI_COST.value), 'Σ Total AliExpress Cost incl VAT', 'warn') +
            mkT('MARGIN', M.MARGIN.value == null ? '—' : M.MARGIN.value + '%', 'actual ÷ sold (books)', 'ok')) +
        mkT('OPEN ORDERS', String(M.AWAITING_DISPATCH.value), 'late ' + M.LATE_NOW.value.n + ' · due ' + (M.DUE_3D.value.n !== undefined ? M.DUE_3D.value.n : M.DUE_3D.value) + ' · awaiting ' + (M.AWAITING_ONLY.value.n !== undefined ? M.AWAITING_ONLY.value.n : M.AWAITING_ONLY.value) + ' ' + mChip(M.AWAITING_DISPATCH), 'bad');
      /* WO-03 steps 7–8: campaign gaps + the leaks strip, from the same register answer */
      var sp = M.ADS_SPLIT && M.ADS_SPLIT.value;
      if (sp) {
        box.innerHTML += mkT('CAMPAIGN GAPS', String(sp.none), 'no campaign · both-live ' + sp.both + ' · multi ' + sp.multi + ' — Wrong advertising has the rows', sp.none || sp.both || sp.multi ? 'warn' : 'ok');
      }
      var lk = [];   /* LEAKS strip removed from Business overview on the owner's request (6 Sept) */
      if (lk.length) {
        var aSum = 0, rSum = 0, mx = 1;
        lk.forEach(function (d2) { aSum += d2.ads; rSum += d2.refunds; mx = Math.max(mx, d2.ads + d2.refunds); });
        var bars = lk.map(function (d2, i) {
          var X = 8 + i * (804 / lk.length), bw2 = Math.max(2, 804 / lk.length - 2);
          var hA = 54 * (d2.ads / mx), hR = 54 * (d2.refunds / mx);
          return '<rect x="' + X.toFixed(1) + '" y="' + (62 - hA).toFixed(1) + '" width="' + bw2.toFixed(1) + '" height="' + hA.toFixed(1) + '" fill="var(--warn)" opacity=".75"><title>' + d2.day + ' — ads £' + d2.ads.toFixed(2) + '</title></rect>' +
            '<rect x="' + X.toFixed(1) + '" y="' + (62 - hA - hR).toFixed(1) + '" width="' + bw2.toFixed(1) + '" height="' + hR.toFixed(1) + '" fill="var(--bad)" opacity=".8"><title>' + d2.day + ' — refunds £' + d2.refunds.toFixed(2) + '</title></rect>';
        }).join('');
        box.innerHTML += '<div class="kpi" style="grid-column:1/-1;--tone:var(--bad)"><div class="kpi-l">LEAKS — ADS SPEND + REFUNDS PER DAY</div>' +
          '<svg viewBox="0 0 820 66" style="width:100%;height:52px;margin-top:6px">' + bars + '</svg>' +
          '<div class="kpi-s">range: ads £' + aSum.toFixed(2) + ' (ads_daily, both families) · refunds £' + rSum.toFixed(2) + ' (shown on the order\u2019s sale day — eBay stores no refund date here)</div></div>';
      }
      return;
    }
    /* the register has not answered yet (or its retry is pending): keep the placeholder */
    if (O.truthRangeFailed !== tKey) { return; }
    /* fallback path — the P&L brain — only once the register has failed twice · the key carries
       the account so switching accounts re-computes rather than showing the previous scope's P&L */
    var key = r.from + '|' + r.to + '|' + O.acct;
    if (O.pnlKey !== key) {
      O.pnlKey = key; O.pnlCur = null; O.pnlPrev = null;
      box.innerHTML = '<div class="empty">The money register did not answer — computing with the P&L brain…</div>';
      var span0 = Math.round((new Date(r.to + 'T12:00:00Z') - new Date(r.from + 'T12:00:00Z')) / 86400000) + 1;
      api('itemPnl', oAcctParam({ from: r.from, to: r.to })).then(function (d) {
        if (O.pnlKey !== key) { return; }
        O.pnlCur = (d && d.total) || {};
        oPaintKpis(r);
      }).catch(function (e) { if (O.pnlKey === key && !(O.truthRange && O.truthRange.metrics)) { oFeedFailed('o2Kpis', 'the P&L brain', e); } });
      api('itemPnl', oAcctParam({ from: dShift(r.from, -span0), to: dShift(r.from, -1) })).then(function (d) {
        if (O.pnlKey !== key) { return; }
        O.pnlPrev = (d && d.total) || {};
        oPaintKpis(r);
      }).catch(function () {});
      return;
    }
    var cur = O.pnlCur;
    if (!cur) { return; }
    var prev = O.pnlPrev || {};
    var span = Math.round((new Date(r.to + 'T12:00:00Z') - new Date(r.from + 'T12:00:00Z')) / 86400000) + 1;
    function delta(c, p) {
      p = oN(p);
      if (!p) { return '<div class="kpi-d mut">prior: —</div>'; }
      var d = Math.round((oN(c) - p) / Math.abs(p) * 100);
      return '<div class="kpi-d ' + (d >= 0 ? 'up' : 'dn') + '">' + (d >= 0 ? '▲' : '▼') + Math.abs(d) + '% vs prior ' + span + 'd</div>';
    }
    /* ads = both families ex VAT from the books, PLUS today's intraday when the range reaches
       today (the daily report for today only lands overnight) */
    var ads = oN(cur.pri_fees) + oN(cur.gen_ex);
    var adsPrev = oN(prev.pri_fees) + oN(prev.gen_ex);
    if (r.to >= ukToday()) {
      (O.todayLive || []).forEach(function (l) { ads += oN(l.ads); });
    }
    var feesNote = oN(cur.fees_n) < oN(cur.orders_n)
      ? oN(cur.fees_n) + ' of ' + oN(cur.orders_n) + ' orders have real fees so far'
      : 'real eBay fees on every order';
    /* PROFIT INTELLIGENCE — his sheet's exact tiles and vocabulary. All Ads incl VAT = both
       families × 1.2 (the sheet shows ads VAT-inclusive, waste inside); Actual Profit follows
       the central-sheet law: 0.8 × (OE − Ali) − net-of-VAT ads − returns. */
    var adsIncl = ads * 1.2;
    var adsInclPrev = adsPrev * 1.2;
    var margin = oN(cur.revenue) ? (oN(cur.actual_profit) / oN(cur.revenue) * 100) : 0;
    var marginPrev = oN(prev.revenue) ? (oN(prev.actual_profit) / oN(prev.revenue) * 100) : 0;
    var todayLive = O.ov && O.ov.kpis && O.ov.kpis.today;
    /* ROAS (review 3): eBay-attributed ad revenue over ad spend, from the books' ads_rev —
       blended (all revenue ÷ ads) shown beside it so a thin attribution day still reads. */
    var rr = { rev: 0, ads2: 0 };
    var pr = { rev: 0, ads2: 0 };
    var pFrom = dShift(r.from, -span), pTo = dShift(r.from, -1);
    (O.days || []).forEach(function (d0) {
      if (d0.date >= r.from && d0.date <= r.to) { rr.rev += oN(d0.ads_rev); rr.ads2 += oN(d0.ads); }
      if (d0.date >= pFrom && d0.date <= pTo) { pr.rev += oN(d0.ads_rev); pr.ads2 += oN(d0.ads); }
    });
    var roasCur = rr.ads2 > 0.005 ? rr.rev / rr.ads2 : 0;
    var roasPrev = pr.ads2 > 0.005 ? pr.rev / pr.ads2 : 0;
    var blended = rr.ads2 > 0.005 ? oN(cur.revenue) / rr.ads2 : 0;
    box.innerHTML =
      '<div class="kpi" style="--tone:var(--gold-b)"><div class="kpi-l">Sold</div><div class="kpi-v gold">' + oGBP0(cur.revenue) + '</div>' + delta(cur.revenue, prev.revenue) + '<div class="kpi-s">' + oN(cur.orders_n) + ' order(s) in the range</div></div>' +
      '<div class="kpi" style="--tone:var(--ok)"><div class="kpi-l">Actual profit</div><div class="kpi-v' + (oN(cur.actual_profit) < 0 ? '" style="color:var(--bad)' : '') + '">' + oGBP0(cur.actual_profit) + '</div>' + delta(cur.actual_profit, prev.actual_profit) + '<div class="kpi-s">0.8 × (OE − Ali) − ads net − returns — the sheet law</div></div>' +
      '<div class="kpi" style="--tone:var(--blue)"><div class="kpi-l">AliExpress cost</div><div class="kpi-v">' + oGBP0(cur.ali_cost) + '</div>' + delta(cur.ali_cost, prev.ali_cost) + '<div class="kpi-s">the day tabs\u2019 real paid cost</div></div>' +
      '<div class="kpi" style="--tone:var(--warn)"><div class="kpi-l">All ads incl VAT</div><div class="kpi-v">' + oGBP0(adsIncl) + '</div>' + delta(adsIncl, adsInclPrev) + '<div class="kpi-s">waste inside · both families · today intraday included</div></div>' +
      '<div class="kpi" style="--tone:var(--bad)"><div class="kpi-l">Returns</div><div class="kpi-v' + (oN(cur.returns) > 0 ? '" style="color:var(--bad)' : '') + '">' + oGBP0(cur.returns) + '</div>' + delta(cur.returns, prev.returns) + '<div class="kpi-s">real refunds from eBay finances</div></div>' +
      '<div class="kpi" style="--tone:var(--gold-a)"><div class="kpi-l">Margin</div><div class="kpi-v">' + margin.toFixed(2) + '%</div>' + delta(margin, marginPrev) + '<div class="kpi-s">actual profit ÷ sold</div></div>' +
      '<div class="kpi" style="--tone:var(--gold-b)"><div class="kpi-l">ROAS</div><div class="kpi-v' + (roasCur && roasCur < 5 ? '" style="color:var(--warn)' : '') + '">' + (roasCur ? roasCur.toFixed(1) + '×' : '—') + '</div>' + delta(roasCur, roasPrev) + '<div class="kpi-s">eBay-attributed ad £ ÷ ad spend · blended ' + (blended ? blended.toFixed(1) + '×' : '—') + ' · SOP target ≥ 5</div></div>' +
      '<div class="kpi" style="--tone:var(--blue)"><div class="kpi-l">Order earning</div><div class="kpi-v">' + oGBP0(cur.oe) + '</div>' + delta(cur.oe, prev.oe) + '<div class="kpi-s">' + feesNote + '</div></div>' +
      (todayLive ? '<div class="kpi" style="--tone:var(--gold-a)"><div class="kpi-l">Today · live</div><div class="kpi-v gold">' + oGBP0(todayLive.revenue) + '</div><div class="kpi-d mut">' + oN(todayLive.orders) + ' order(s) so far</div><div class="kpi-s">straight from the order feed</div></div>' : '');
  }

  // ---------- alert strip ----------
  function oPaintAlerts() {
    var box = $('o2Alerts');
    if (!box || !O.ov) { return; }
    var dups = oAcctRows(O.ov.duplicates || []), losses = oAcctRows(O.ov.loss_items || []);
    if (!dups.length && !losses.length) { box.innerHTML = ''; box.style.display = 'none'; return; }
    var h = '';
    losses.slice(0, 2).forEach(function (l) {
      h += '<div>🔻 <b>Selling at a loss:</b> ' + esc(oS(l.title).slice(0, 48) || l.item_id) + ' · ' + esc(oS(l.account)) + ' · <span class="mono">' + esc(oS(l.item_id)) + '</span> · ' + oGBP(l.profit) + ' per unit</div>';
    });
    dups.forEach(function (d) {
      h += '<div>🔴 <b>' + oN(d.n) + ' item(s) in more than one ACTIVE campaign</b> on ' + esc(oS(d.account)) + ' — double ad fees</div>';
    });
    h += '<div style="margin-top:6px"><a href="#" data-o2-nav="adtoolItemCampaigns">Where each listing advertises →</a> · <a href="#" data-o2-nav="activeListings">Active listings →</a></div>';
    box.innerHTML = h; box.style.display = '';
  }

  // ---------- today & yesterday strips ----------
  function oPaintToday() {
    var box = $('o2Today');
    if (!box || !O.ov) { return; }
    function rows(list, val, blue, fmt) {
      var mx = 0;
      list.forEach(function (a) { mx = Math.max(mx, oN(val(a))); });
      if (!list.length) { return '<div class="empty">nothing yet</div>'; }
      var h = '<div class="mini-rows">';
      list.forEach(function (a) {
        var v = oN(val(a));
        h += '<div class="mini-row' + (blue ? ' blue' : '') + '"><span class="n">' + esc(oS(a.account)) + '</span>' +
          '<span class="b"><i style="width:' + (mx ? Math.round(v / mx * 100) : 0) + '%"></i></span>' +
          '<span class="v">' + fmt(v) + '</span></div>';
      });
      return h + '</div>';
    }
    var t = oAcctRows(O.ov.today_by_account || []);
    /* Owner (11 Sept: "yesterday's profit is a wrong number — take it from Sales analysis"):
       this strip speaks ONLY the books' brain — the same sales_daily rows Sales analysis reads
       (Actual = T − CPC − returns). The old fallback painted the overview's own order-math when
       the rollup had not landed yet; that is exactly where a £-171.03 came from. An account with
       no books row yet says "rolling up" — a pending number is honest, an invented one is not. */
    var yd = dShift(ukToday(), -1);
    var booksY = oAcctRows(O.days || []).filter(function (r0) { return r0.date === yd; });
    /* Column choice (owner, 11 Sept): the raw books 'actual' turns to garbage when a day's costs
       are not yet entered (Sir Hasib: sold £700, cost 0 → actual −171). Sales analysis speaks the
       money-law 'profit' column (ratio-estimated where costs are missing).
       18 Oct (owner, both screenshots side by side: £212.09 here against £55.32 there for the same
       account and day): sales_daily.profit was STILL not the number Sales analysis shows. That page
       reads the register's DAYS_UPTODATE series — the books where the day is written, the eBay API
       through the books' own ratios where it is not — and sums it per account (sxAcctAgg). This is
       now that same series, from the same one-day truthPage call, summed the same way. Whatever
       Sales analysis shows for yesterday, this shows; nothing is computed here any more. */
    var y = [], liveAccts = [];
    var TY = (O.truthY && !O.truthY.failed) ? (O.truthY.metrics || {}) : null;
    if (TY) {
      var agg = {};
      var ser = TY.DAYS_UPTODATE && TY.DAYS_UPTODATE.value;
      if (ser && ser.length) {
        ser.forEach(function (r0) {
          if (oS(r0.day) !== yd) { return; }
          var acc0 = oS(r0.account);
          if (!acc0) { return; }
          var b0 = agg[acc0] = agg[acc0] || { profit: 0, live: false };
          b0.profit += oN(r0.actual);
          if (r0.src === 'live') { b0.live = true; }
        });
      } else {
        var byA = (TY.MONEY_BY_ACCOUNT && TY.MONEY_BY_ACCOUNT.value) || {};
        Object.keys(byA).forEach(function (a0) {
          var m0 = byA[a0] || {};
          agg[a0] = { profit: oN(m0.actual_after_returns != null ? m0.actual_after_returns : m0.actual), live: false };
        });
      }
      y = Object.keys(agg).map(function (a0) { return { account: a0, profit: agg[a0].profit, live: agg[a0].live }; })
        .sort(function (a, b) { return b.profit - a.profit; });
      liveAccts = y.filter(function (a) { return a.live; }).map(function (a) { return a.account; });
    }
    var yNote = !O.truthY
      ? '<div class="empty" style="margin-top:6px">Reading the Sales analysis register…</div>'
      : (O.truthY.failed
        ? '<div class="empty" style="margin-top:6px">Sales analysis did not answer — press Refresh.</div>'
        : (liveAccts.length
          ? '<div class="empty" style="margin-top:6px">' + esc(liveAccts.join(', ')) + ' — book not written yet · eBay API through the books\' own ratios, exactly as on Sales analysis</div>'
          : ''));
    var ad = booksY.map(function (r0) { return { account: r0.account, spend: oN(r0.ads), roas: oN(r0.ads) > 0.005 ? oN(r0.ads_rev) / oN(r0.ads) : 0 }; })
      .filter(function (a) { return a.spend > 0; })
      .sort(function (a, b) { return b.spend - a.spend; });
    box.innerHTML =
      '<div class="o-card"><span class="card-t">Today\'s sales — ' + esc(O.acct || 'all accounts') + ' · live</span>' + rows(t, function (a) { return a.revenue; }, false, oGBP) + '</div>' +
      '<div class="o-card"><span class="card-t">Yesterday\'s profit — per account · actual profit, the same number as Sales analysis</span>' +
        (y.length ? rows(y, function (a) { return a.profit; }, true, oGBP)
          : (TY ? '<div class="empty">No account has rows for ' + esc(yd) + ' yet.</div>' : '')) + yNote + '</div>' +
      '<div class="o-card"><span class="card-t">Yesterday\'s ad spend · ROAS — per account</span>' + rows(ad, function (a) { return a.spend; }, true, function (v) {
        var a0 = null;
        ad.forEach(function (x) { if (Math.abs(oN(x.spend) - v) < 0.005 && !a0) { a0 = x; } });
        return oGBP(v) + (a0 && a0.roas ? ' <span style="color:' + (a0.roas < 5 ? 'var(--warn)' : 'var(--ok)') + '">· ' + a0.roas.toFixed(1) + '×</span>' : '');
      }) + '</div>';
  }

  // ---------- live listings ----------
  function oPaintListings() {
    var box = $('o2LL');
    if (!box) { return; }
    if (O.listings === null) { box.innerHTML = '<div class="empty">Loading listings…</div>'; return; }
    var accs = {};
    O.listings.forEach(function (r) { accs[oS(r.account)] = 1; });
    var chips = '<div class="acct-chips" id="o2LLChips"><button class="' + (!O.llAcc ? 'on' : '') + '" data-o2-acc="">All</button>' +
      Object.keys(accs).sort().map(function (a) {
        return '<button class="' + (O.llAcc === a ? 'on' : '') + '" data-o2-acc="' + esc(a).replace(/"/g, '&quot;') + '">' + esc(a) + '</button>';
      }).join('') + '</div>';
    var q = O.llQ.toLowerCase();
    var rows = O.listings.filter(function (r) {
      if (O.llAcc && oS(r.account) !== O.llAcc) { return false; }
      if (q && (oS(r.title) + ' ' + oS(r.item_id)).toLowerCase().indexOf(q) < 0) { return false; }
      return true;
    }).slice(0, 60);
    var h = '<div class="ll-tools"><input id="o2LLQ" placeholder="Search by item ID or title…" value="' + esc(O.llQ).replace(/"/g, '&quot;') + '">' + chips + '</div>' +
      '<div class="o-card scroll" style="padding:0"><table class="ll"><thead><tr><th>Listing</th><th>Account</th><th>Sale price</th><th>AliExpress cost</th><th>Order earning</th><th>Profit</th><th>Ads 14d</th><th>Campaign</th></tr></thead><tbody>';
    if (!rows.length) { h += '<tr><td colspan="8"><div class="empty">No listing matches this filter.</div></td></tr>'; }
    rows.forEach(function (r) {
      h += '<tr><td style="max-width:330px"><div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(oS(r.title) || '(title syncing)') + '</div><div class="mono" style="font-size:10.5px;color:var(--text-3)">' + esc(oS(r.item_id)) + '</div></td>' +
        '<td>' + esc(oS(r.account)) + '</td>' +
        '<td class="num">' + oGBP(r.price) + '</td>' +
        '<td class="num">' + (r.ali_cost !== undefined ? oGBP(r.ali_cost) : '—') + '</td>' +
        '<td class="num">' + (r.oe !== undefined && oN(r.oe) ? oGBP(r.oe) : '—') + '</td>' +
        '<td class="num" style="' + (oN(r.profit) < 0 ? 'color:var(--bad);font-weight:800' : 'color:var(--ok);font-weight:700') + '">' + (r.profit !== undefined ? oGBP(r.profit) : '—') + '</td>' +
        '<td class="num">' + (r.ad_spend_14d !== undefined ? oGBP(r.ad_spend_14d) : '—') + '</td>' +
        '<td>' + (oS(r.campaign_type) ? '<span class="campchip">' + esc(oS(r.campaign_type)) + '</span>' : '—') + '</td></tr>';
    });
    h += '</tbody></table></div>';
    box.innerHTML = h;
    var qi = $('o2LLQ');
    if (qi) {
      qi.oninput = function () { O.llQ = this.value; oPaintListings(); var el = $('o2LLQ'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
    }
  }

  // ---------- profitability: chart + ranking + tiles ----------
  function oChart(rows, from, to) {
    var days = [];
    for (var d = from; d <= to; d = dShift(d, 1)) { days.push(d); if (days.length > 92) { break; } }
    var byDate = {};
    rows.forEach(function (r) {
      var b = (byDate[r.date] = byDate[r.date] || { sold: 0, profit: 0 });
      b.sold += oN(r.sold);
      /* the green line is ACTUAL (T − ads − returns), the sheet graph's own line — the pre-ads
         profit painted a rosier day than the books ever did. Live today has no actual yet:
         fall back to its running oe − cost. */
      b.profit += (r.actual !== undefined && r.actual !== null && !r._live) ? oN(r.actual) : oN(r.profit);
    });
    var W = 640, H = 190, P = 30;
    var mx = 1;
    days.forEach(function (d) { var b = byDate[d]; if (b) { mx = Math.max(mx, b.sold); } });
    function X(i) { return P + i * (W - P - 8) / Math.max(1, days.length - 1); }
    function Y(v) { return H - 22 - (v / mx) * (H - 40); }
    var pRev = '', pProf = '', revPts = [], profPts = [];
    days.forEach(function (d, i) {
      var b = byDate[d] || { sold: 0, profit: 0 };
      pRev += (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(b.sold).toFixed(1) + ' ';
      pProf += (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(Math.max(0, b.profit)).toFixed(1) + ' ';
      revPts.push({ x: X(i), y: Y(b.sold), label: chartMoney(b.sold), title: d + ' · revenue ' + oGBP0(b.sold) });
      profPts.push({ x: X(i), y: Y(Math.max(0, b.profit)), label: chartMoney(Math.max(0, b.profit)), title: d + ' · actual profit ' + oGBP0(b.profit) });
    });
    var grid = '';
    for (var g = 1; g <= 3; g++) {
      var gy = H - 22 - g * (H - 40) / 4;
      grid += '<line class="gridln" x1="' + P + '" y1="' + gy.toFixed(1) + '" x2="' + (W - 8) + '" y2="' + gy.toFixed(1) + '"/>' +
        '<text class="axis" x="2" y="' + (gy + 3).toFixed(1) + '">' + oGBP0(mx * g / 4) + '</text>';
    }
    var ticks = '';
    [0, Math.floor(days.length / 2), days.length - 1].forEach(function (i) {
      if (days[i]) { ticks += '<text class="axis" x="' + X(i).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + days[i].slice(5) + '</text>'; }
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '">' + grid + ticks +
      '<path d="' + pRev + 'L' + X(days.length - 1).toFixed(1) + ' ' + (H - 22) + ' L' + P + ' ' + (H - 22) + ' Z" fill="rgba(233,169,60,.12)"/>' +
      '<path d="' + pRev + '" fill="none" stroke="var(--gold-a)" stroke-width="2"/>' +
      '<path d="' + pProf + '" fill="none" stroke="var(--ok)" stroke-width="2" stroke-dasharray="1 0"/>' +
      chartValueDots(revPts, { color: 'var(--gold-a)', ink: '#1a1205', fontSize: 9, minGap: 44, nudge: -9 }) +
      chartValueDots(profPts, { color: 'var(--ok)', ink: '#04120b', fontSize: 9, minGap: 44, nudge: 10 }) +
      '</svg>' +
      '<div class="legend"><span><i style="background:var(--gold-a)"></i>Revenue / day</span><span><i style="background:var(--ok)"></i>Actual profit / day</span></div>';
  }

  function oPaintProfit(r) {
    var box = $('o2Profit');
    if (!box) { return; }
    if (O.days === null) { box.innerHTML = '<div class="empty">Loading…</div>'; return; }
    var rows = oRows(r.from, r.to);
    if (O.pMode === 'acct' && O.pAcc) { rows = rows.filter(function (x) { return oS(x.account) === O.pAcc; }); }
    var span = Math.round((new Date(r.to + 'T12:00:00Z') - new Date(r.from + 'T12:00:00Z')) / 86400000) + 1;
    var prevRows = oRows(dShift(r.from, -span), dShift(r.from, -1));
    var accs = {};
    oRows(r.from, r.to).forEach(function (x) {
      var a = (accs[oS(x.account)] = accs[oS(x.account)] || { cur: 0, prev: 0, profit: 0 });
      a.cur += oN(x.sold); a.profit += oN(x.profit);
    });
    prevRows.forEach(function (x) { var a = accs[oS(x.account)]; if (a) { a.prev += oN(x.sold); } });
    var names = Object.keys(accs).sort(function (a, b) { return accs[b].cur - accs[a].cur; });
    var mx = names.length ? accs[names[0]].cur : 1;
    var chips = '<div class="acct-chips" style="margin-bottom:12px;' + (O.pMode === 'acct' ? '' : 'display:none') + '" id="o2PChips">' +
      names.map(function (a) { return '<button class="' + (O.pAcc === a ? 'on' : '') + '" data-o2-pacc="' + esc(a).replace(/"/g, '&quot;') + '">' + esc(a) + '</button>'; }).join('') + '</div>';
    var rank = '<div class="rank">' + names.map(function (a, i) {
      var d = accs[a], pct = d.prev ? Math.round((d.cur - d.prev) / d.prev * 100) : null;
      return '<div class="rank-row' + (i === 0 ? ' top' : '') + '"><span class="rank-n">' + (i + 1) + '</span>' +
        '<span class="rank-name">' + esc(a) + '</span>' +
        '<span class="rank-bar"><i style="width:' + (mx ? Math.round(d.cur / mx * 100) : 0) + '%"></i></span>' +
        '<span class="rank-v">' + oGBP0(d.cur) + '</span>' +
        '<span class="rank-d ' + (pct === null ? '' : pct >= 0 ? 'up' : 'dn') + '">' + (pct === null ? '—' : (pct >= 0 ? '▲' : '▼') + Math.abs(pct) + '%') + '</span></div>';
    }).join('') + '</div>';
    var t = oSum(rows);
    var tiles = '<div class="tiles-mini">' +
      '<div class="tile"><b>Revenue</b><span>' + oGBP0(t.sold) + '</span></div>' +
      '<div class="tile"><b>Profit est</b><span>' + oGBP0(t.profit) + '</span></div>' +
      '<div class="tile"><b>Ads</b><span>' + oGBP0(t.ads) + '</span></div>' +
      '<div class="tile"><b>Ali cost</b><span>' + oGBP0(t.cost) + '</span></div>' +
      '<div class="tile"><b>Margin est</b><span>' + (t.sold ? (t.profit / t.sold * 100).toFixed(1) + '%' : '—') + '</span></div></div>';
    if (O.view === 'individual') {
      /* 21 Nov (owner): individual days — every account's revenue and actual profit on every day of
         the window, newest day first, with the day's total in the last column. Today has no settled
         Actual, so its running profit before ads less its ads stands in, as the chart does. */
      var t0 = ukToday(), accNames = (O.pMode === 'acct' && O.pAcc) ? [O.pAcc] : names, cell = {};
      oRows(r.from, r.to).forEach(function (x) { cell[x.date + '|' + oS(x.account)] = x; });
      var pOf = function (x, d) { return (x.actual != null && x.actual !== '' && d !== t0) ? oN(x.actual) : oN(x.profit) - oN(x.ads); };
      var th = '<tr><th>Day</th>' + accNames.map(function (a) { return '<th>' + esc(a) + '<span class="o-dt-d">revenue · actual</span></th>'; }).join('') + (accNames.length > 1 ? '<th>All<span class="o-dt-d">revenue · actual</span></th>' : '') + '</tr>';
      var trs = oDayList(r.from, r.to).map(function (d) {
        var rs = 0, rp = 0, live = d === t0;
        var tds = accNames.map(function (a) {
          var x = cell[d + '|' + a]; if (!x) { return '<td><span class="o-dt-none">—</span></td>'; }
          var p = pOf(x, d); rs += oN(x.sold); rp += p;
          return '<td>' + oGBP0s(x.sold) + ' <span class="' + (p < 0 ? 'neg' : 'pos') + '">' + oGBP0s(p) + '</span></td>';
        }).join('');
        return '<tr' + (live ? ' class="live"' : '') + '><td>' + oDayLbl(d) + (live ? '<span class="o-dt-live">today · live</span>' : '') + '</td>' + tds +
          (accNames.length > 1 ? '<td><b>' + oGBP0s(rs) + '</b> <span class="' + (rp < 0 ? 'neg' : 'pos') + '">' + oGBP0s(rp) + '</span></td>' : '') + '</tr>';
      }).join('');
      box.innerHTML = chips + '<div class="o-card"><div class="chart-wrap">' + oChart(rows, r.from, r.to) + '</div></div>' +
        '<div class="o-card o-dt-wrap" style="margin-top:12px"><span class="card-t">Account to account, day by day · revenue · actual profit (after ads &amp; returns)</span><table class="o-dt"><thead>' + th + '</thead><tbody>' + trs + '</tbody></table></div>' + tiles;
      return;
    }
    box.innerHTML = chips + '<div class="split"><div class="o-card"><div class="chart-wrap">' + oChart(rows, r.from, r.to) + '</div></div>' +
      '<div class="o-card">' + rank + '</div></div>' + tiles;
  }

  // ---------- advertising: gauge + rows ----------
  function oGauge(roas) {
    var W = 190, H = 110, cx = 95, cy = 100, R = 78;
    var frac = roas === null ? 0 : Math.max(0, Math.min(1, roas / 10));
    var ang = Math.PI * (1 - frac);
    var nx = cx + R * 0.82 * Math.cos(ang), ny = cy - R * 0.82 * Math.sin(ang);
    function arc(f0, f1, color) {
      var a0 = Math.PI * (1 - f0), a1 = Math.PI * (1 - f1);
      return '<path d="M' + (cx + R * Math.cos(a0)).toFixed(1) + ' ' + (cy - R * Math.sin(a0)).toFixed(1) +
        ' A' + R + ' ' + R + ' 0 0 1 ' + (cx + R * Math.cos(a1)).toFixed(1) + ' ' + (cy - R * Math.sin(a1)).toFixed(1) +
        '" fill="none" stroke="' + color + '" stroke-width="12" stroke-linecap="round"/>';
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="max-width:210px">' +
      arc(0, 0.3, 'var(--bad)') + arc(0.32, 0.5, 'var(--warn)') + arc(0.52, 1, 'var(--ok)') +
      '<line x1="' + cx + '" y1="' + cy + '" x2="' + nx.toFixed(1) + '" y2="' + ny.toFixed(1) + '" stroke="var(--text)" stroke-width="3"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="5" fill="var(--text)"/>' +
      '<text class="axis" x="10" y="' + (H - 2) + '">0</text><text class="axis" x="' + (cx - 6) + '" y="14">5</text><text class="axis" x="' + (W - 22) + '" y="' + (H - 2) + '">10+</text></svg>';
  }

  function oPaintAds() {
    var box = $('o2Ads');
    if (!box || !O.ov) { return; }
    /* 4 Nov (owner): the card follows the date chips. Yesterday keeps the engine's own
       ads_yesterday rows (unchanged). Any other window sums the day books per account over the
       range — spend = ads_daily both families, revenue = that account's sold on those days —
       the SAME blended definition the engine uses for yesterday's ROAS. Today's row carries the
       intraday spend overlay, so a window reaching today is live on spend. */
    var r = oRange(), yd = dShift(ukToday(), -1);
    var isYday = r.from === yd && r.to === yd;
    var winLabel = isYday ? 'Yesterday' : r.label;
    var ads;
    if (isYday) {
      ads = oAcctRows(O.ov.ads_yesterday || []);
    } else {
      if (O.days === null) { box.innerHTML = '<div class="empty">Loading…</div>'; return; }
      var by = {};
      oRows(r.from, r.to).forEach(function (d0) {
        var a = (by[oS(d0.account)] = by[oS(d0.account)] || { account: oS(d0.account), spend: 0, revenue: 0 });
        a.spend += oN(d0.ads); a.revenue += oN(d0.sold);
      });
      ads = Object.keys(by).map(function (k) { return by[k]; })
        .filter(function (a) { return a.spend > 0.005; })
        .sort(function (a, b) { return b.spend - a.spend; });
      ads.forEach(function (a) { a.spend = Math.round(a.spend * 100) / 100; a.roas = a.spend > 0 ? Math.round(a.revenue / a.spend * 100) / 100 : null; });
    }
    var perDay = false;
    if (O.view === 'individual' && !isYday) {
      /* 21 Nov (owner): individual days — one row per day of the window, newest first: the day's
         real spend across the chosen scope, its revenue, its ROAS */
      if (O.days === null) { box.innerHTML = '<div class="empty">Loading…</div>'; return; }
      var byD = {};
      oRows(r.from, r.to).forEach(function (d0) { var a = (byD[d0.date] = byD[d0.date] || { date: d0.date, account: oDayLbl(d0.date), spend: 0, revenue: 0 }); a.spend += oN(d0.ads); a.revenue += oN(d0.sold); });
      ads = oDayList(r.from, r.to).map(function (d) { return byD[d] || { date: d, account: oDayLbl(d), spend: 0, revenue: 0 }; });
      ads.forEach(function (a) { a.spend = Math.round(a.spend * 100) / 100; a.roas = a.spend > 0 ? Math.round(a.revenue / a.spend * 100) / 100 : null; if (a.date === ukToday()) { a.account += ' · today, live'; } });
      perDay = true;
    }
    var spend = 0, rev = 0;
    ads.forEach(function (a) { spend += oN(a.spend); rev += oN(a.revenue); });
    var roas = spend > 0 ? rev / spend : null;
    var rows = ads.map(function (a) {
      return '<div class="mini-row blue"><span class="n">' + esc(oS(a.account)) + '</span>' +
        '<span class="b"><i style="width:' + (spend ? Math.round(oN(a.spend) / spend * 100) : 0) + '%"></i></span>' +
        '<span class="v">' + oGBP(a.spend) + '</span>' +
        '<span class="rank-d ' + (a.roas === null ? '' : a.roas >= 5 ? 'up' : 'dn') + '" style="min-width:64px">ROAS ' + (a.roas === null ? '—' : oN(a.roas).toFixed(1)) + '</span></div>';
    }).join('');
    /* 27 Nov (owner): the settled-days organic-versus-promoted card moved to the Extras page
       (oSplitCardHtml below); the Business overview carries the CPC / Dynamic / organic chart */
    var splitCard = '';
    box.innerHTML = '<div class="split"><div class="o-card"><span class="card-t">' + esc(winLabel) + (perDay ? ' day by day' : ' per account') + ' · real spend</span>' +
      '<div class="mini-rows">' + (rows || '<div class="empty">No spend recorded ' + (isYday ? 'yesterday' : 'in this window') + (isYday ? ' — two accounts still need the marketing re-consent.' : '.') + '</div>') + '</div>' +
      (!isYday && r.to >= ukToday() ? '<div class="kpi-s" style="margin-top:8px">today\u2019s spend is the intraday figure; its revenue settles with the nightly books</div>' : '') + '</div>' +
      '<div class="o-card"><div class="gauge-wrap">' + oGauge(roas) +
      '<div class="g-side"><b>Blended ROAS · ' + esc(winLabel.toLowerCase()) + '</b><span>' + (roas === null ? '—' : roas.toFixed(1)) + '</span>' +
      '<b style="margin-top:8px">SOP target</b><span>≥ 5</span></div></div>' +
      '<div class="kpi-s" style="margin-top:10px">revenue ÷ real ad spend · per-item attribution lands with the fee feed</div></div></div>' + splitCard;
  }

  /* R7-8 (Hasib): organic vs promoted sales "everywhere" — the settled-days split, promoted being
     what eBay attributes to the ads in the nightly books. 27 Nov (owner): it lives on the Extras
     page now. split_7d is a pre-summed all-accounts aggregate, so it is always the fleet's figure. */
  function oSplitCardHtml(sp) {
    sp = sp || {};
    if (!(oN(sp.total_rev) > 0)) { return '<div class="o-card"><div class="empty">No settled days to split yet.</div></div>'; }
    var pPct = Math.max(0, Math.min(100, oN(sp.promoted_pct)));
    var spThrough = sp.through ? ' \u00b7 through ' + esc(String(sp.through)) : '';
    return '<div class="o-card"><span class="card-t">Organic vs promoted sales \u00b7 settled days' + spThrough + '</span>' +
      '<div class="ov-splitbar"><i style="width:' + pPct + '%"></i></div>' +
      '<div class="ov-splitlg"><span><b style="color:var(--gold-a)">Promoted</b> ' + oGBP(sp.promoted_rev) + ' · ' + pPct.toFixed(1) + '%</span>' +
      '<span><b style="color:var(--ok,#2fb170)">Organic</b> ' + oGBP(sp.organic_rev) + ' · ' + (100 - pPct).toFixed(1) + '%</span>' +
      '<span style="margin-left:auto;color:var(--text-3);font-weight:800">Total ' + oGBP(sp.total_rev) + '</span></div>' +
      '<div class="kpi-s" style="margin-top:8px">promoted = eBay-attributed ad revenue; organic is the rest' +
        (sp.basis ? ' \u00b7 ' + esc(String(sp.basis)) : '') + '</div></div>';
  }

  // ---------- returns & cases ----------
  function oPaintCases() {
    var box = $('o2Cases');
    if (!box || !O.cs) { return; }
    var open = O.cs.open || [];
    var per = {};
    open.forEach(function (c) {
      var p = (per[oS(c.account)] = per[oS(c.account)] || { n: 0 });
      p.n++;
    });
    var names = Object.keys(per).sort(function (a, b) { return per[b].n - per[a].n; });
    var mx = names.length ? per[names[0]].n : 1;
    var rows = names.map(function (a) {
      return '<div class="mini-row"><span class="n">' + esc(a) + '</span>' +
        '<span class="b"><i style="width:' + Math.round(per[a].n / mx * 100) + '%"></i></span>' +
        '<span class="v">' + per[a].n + ' open</span></div>';
    }).join('');
    var table = '<table class="cases-table"><thead><tr><th>Kind</th><th>Account</th><th>Item / buyer</th><th>What eBay records</th><th>Respond by</th></tr></thead><tbody>' +
      open.slice(0, 8).map(function (c) {
        var kind = oS(c.kind);
        var due = '';
        try { due = oS((JSON.parse(c.payload_json || '{}').respondByDate || {}).value || '').slice(0, 10); } catch (e) {}
        return '<tr><td><span class="tag ' + (kind === 'CASE' ? 'inad' : kind === 'RETURN' ? 'ret' : 'open') + '">' + esc(kind) + '</span></td>' +
          '<td>' + esc(oS(c.account)) + '</td>' +
          '<td><span class="mono">' + esc(oS(c.item_id)) + '</span><div style="font-size:10.5px;color:var(--text-3)">' + esc(oS(c.buyer)) + '</div></td>' +
          '<td style="max-width:300px">' + esc(oS(c.reason).slice(0, 90)) + '</td>' +
          '<td class="num">' + (due || '—') + '</td></tr>';
      }).join('') + '</tbody></table>';
    box.innerHTML = '<div class="split"><div class="o-card"><span class="card-t">Open per account · live from eBay</span><div class="mini-rows">' + (rows || '<div class="empty">Nothing open ✓</div>') + '</div>' +
      '<div style="margin-top:10px"><a href="#" data-o2-nav="csDesk" class="primary-tag">OPEN THE CS DESK →</a></div></div>' +
      '<div class="o-card scroll" style="padding:10px">' + table + '</div></div>';
  }

  // ---------- health ----------
  function oPaintHealth() {
    var box = $('o2Health');
    if (!box || !O.ov) { return; }
    var h = '<div class="health">';
    oAcctRows(O.ov.health || []).forEach(function (a) {
      var quiet = !oN(a.orders_7d);
      var dot = oN(a.loss_items) ? 'h-bad' : quiet ? 'h-warn' : 'h-ok';
      h += '<div class="h-card"><div class="hn"><span class="h-dot ' + dot + '"></span>' + esc(oS(a.account)) + '</div><div class="h-rows">' +
        '<div><span>Active listings</span><b>' + oN(a.listings) + '</b></div>' +
        '<div><span>Orders 7d</span><b>' + oN(a.orders_7d) + '</b></div>' +
        '<div><span>Revenue 7d</span><b>' + oGBP0(a.revenue_7d) + '</b></div>' +
        '<div><span>Campaigns running</span><b>' + oN(a.campaigns_running) + ' / ' + oN(a.campaigns_total) + '</b></div>' +
        (oN(a.loss_items) ? '<div><span style="color:var(--bad)">Loss items</span><b style="color:var(--bad)">' + oN(a.loss_items) + '</b></div>' : '') +
        (quiet ? '<div><span style="color:var(--warn)">No orders this week</span><b style="color:var(--warn)">check it</b></div>' : '') +
        '</div></div>';
    });
    h += '</div>';
    box.innerHTML = h;
  }

  /* ---------- the dispatch clock (10 Oct, owner) ----------
     "Orders came today and orders processed yet, and orders remaining — updated every minute —
     how my staff is working and how much needs dispatching in the day."
     Primary feed: the engine's ordersPulse (memoized server-side, so the minute poll is cheap).
     Until that engine build is live, the SAME card derives its numbers from ordersBoard — came
     from its today block, remaining from the needs_processing rows — so the clock works either
     way and upgrades itself the moment the engine ships. */
  function oDispatchIsToday(r) { var t = ukToday(); return r.from === t && r.to === t; }
  function oDispatchLoad() {
    if (!$('o2Dispatch')) { return; }
    /* 4 Nov (owner: "Yesterday / 7 days / 30 days clicking doesn't reflect any result"): the
       date chips drive this clock too. Today is the live minute clock exactly as before; any
       other window asks the engine for the orders that came on those UK days and how many of
       them have been bought. The key guards a slow answer from painting over a newer click. */
    var r = oRange(), today = oDispatchIsToday(r);
    var key = r.from + '|' + r.to;
    O.dispKey = key;
    var h = $('o2DispH');
    if (h) { h.textContent = today ? 'Today\u2019s orders \u2014 the dispatch clock' : 'Orders \u2014 ' + r.label + (O.view === 'individual' ? ', day by day' : '') + ' \u2014 the dispatch clock'; }
    engineCall('ordersPulse', today ? {} : { from: r.from, to: r.to }, 20000).then(function (d) {
      if (O.dispKey !== key) { return; }
      if (!today && !(d && d.from)) {
        /* an engine build from before this window support answers today's numbers whatever
           was asked — say so rather than show today's count under a 7-day heading */
        oDispatchErr(new Error('the engine update that counts a date window is still rolling out (a few minutes) \u2014 Today works now'));
        return;
      }
      oDispatchPaint(d, false, r);
    }).catch(function (e) {
      if (O.dispKey !== key) { return; }
      if (!today || !/unknown action/i.test(String((e && e.message) || ''))) { oDispatchErr(e); return; }
      engineCall('ordersBoard', { bucket: 'needs_processing' }, 25000)
        .then(function (d) { if (O.dispKey === key) { oDispatchPaint(oDispatchFromBoard(d), true, r); } })
        .catch(oDispatchErr);
    });
  }

  /** ordersBoard → the pulse shape: came per account from its today block; remaining = its
   *  needs_processing rows that were created today (its own UTC-today convention); backlog =
   *  the older rows plus whatever sits beyond the 150-row page. */
  function oDispatchFromBoard(d) {
    var today = String((d && d.as_of) || new Date().toISOString()).slice(0, 10);
    var rows = (d && d.rows) || [];
    var remToday = {}, older = {}, olderN = 0;
    rows.forEach(function (r) {
      var a = oS(r.account);
      if (String(r.created_at || '').slice(0, 10) === today) { remToday[a] = (remToday[a] || 0) + 1; }
      else { older[a] = (older[a] || 0) + 1; olderN++; }
    });
    var overflow = Math.max(0, (((d || {}).counts || {}).needs_processing || 0) - rows.length);
    var accounts = (((d || {}).today || {}).by_account || []).map(function (b) {
      var came = Number(b.orders) || 0, rem = Math.min(came, remToday[oS(b.account)] || 0);
      return { account: oS(b.account), came: came, processed: came - rem, remaining: rem,
        dispatched: null, backlog: older[oS(b.account)] || 0 };
    });
    Object.keys(older).forEach(function (a) {
      if (!accounts.some(function (x) { return x.account === a; })) {
        accounts.push({ account: a, came: 0, processed: 0, remaining: 0, dispatched: null, backlog: older[a] });
      }
    });
    var tot = { came: 0, processed: 0, remaining: 0, dispatched: null, backlog: olderN + overflow };
    accounts.forEach(function (a) { tot.came += a.came; tot.processed += a.processed; tot.remaining += a.remaining; });
    return { day: today, as_of: (d && d.as_of) || '', totals: tot, accounts: accounts,
      note: 'Processed = the AliExpress cost and order number are both on the order (owner, 12 Oct).' };
  }

  function oDispatchErr(e) {
    var box = $('o2Dispatch');
    if (!box) { return; }
    if (box.querySelector('.o2d')) {
      var st = $('o2DispStamp');
      if (st) { st.textContent = 'last update failed (' + oS((e && e.message) || 'no answer') + ') — showing the previous minute; retrying'; }
      return;   // keep the last good numbers on screen rather than blanking the card
    }
    var again = O.dispRetried !== O.dispKey;
    if (again) {
      O.dispRetried = O.dispKey;
      setTimeout(function () { var b2 = $('o2Dispatch'); if (b2 && !b2.querySelector('.o2d')) { oDispatchLoad(); } }, 15000);
    }
    box.innerHTML = '<div class="empty">The dispatch clock did not answer — ' + esc(oS((e && e.message) || 'try Refresh')) + (again ? ' · trying again in 15 s' : ' · it tries again every minute') + '</div>';
  }

  /* 26 Nov (owner: "why not showing all accounts — Hafiza and Sir Hasib missing"): the table used to
     drop an account with no order yet and no backlog, which early in the day is most of them. Every
     account the portal knows is listed, zeros included, in the order of what came in. */
  O.acctNames = O.acctNames || null;
  function oAcctNames(cb) {
    if (O.acctNames) { cb(O.acctNames); return; }
    if (typeof cachedCall !== 'function') { cb([]); return; }
    cachedCall('accountList', {}, function (d) { O.acctNames = ((d && d.accounts) || []).map(function (a) { return String(a.account || '').trim(); }).filter(Boolean); cb(O.acctNames); });
  }
  function oAllAccounts(list, names) {
    var out = (list || []).slice(), have = {};
    out.forEach(function (a) { have[oS(a.account)] = 1; });
    (names || []).forEach(function (n) { if (!have[n]) { out.push({ account: n, came: 0, processed: 0, remaining: 0, dispatched: null, backlog: 0 }); } });
    return out.sort(function (a, b) { return (b.came - a.came) || ((b.backlog || 0) - (a.backlog || 0)) || oS(a.account).localeCompare(oS(b.account)); });
  }
  function oDispatchPaint(d, approx, r) {
    var box = $('o2Dispatch');
    if (!box || !d) { return; }
    if (!O.acctNames) { oAcctNames(function () { if (O.dispKey === (r ? r.from + '|' + r.to : O.dispKey)) { oDispatchPaint(d, approx, r); } }); }
    r = r || oRange();
    var today = oDispatchIsToday(r);
    var win = today ? 'today' : r.label.toLowerCase();
    var t = d.totals || {};
    var pct = t.came ? Math.round((t.processed / t.came) * 100) : 0;
    var h = '<div class="o2d">' +
      '<div class="o2d-t"><span class="k">Orders came ' + esc(win) + '</span><b>' + (t.came || 0) + '</b><span class="s">' + (today ? 'UK trading day' : esc(r.from + ' \u2192 ' + r.to) + ' · UK trading days') + ' · all accounts</span></div>' +
      '<div class="o2d-t ok"><span class="k">Processed &amp; bought</span><b>' + (t.processed || 0) + '</b><span class="s">' + pct + '% of ' + esc(win) + ' · AliExpress cost + order number' +
        (t.half_done ? ' · ' + t.half_done + ' started (cost, no order no.)' : '') + '</span></div>' +
      '<div class="o2d-t' + (t.remaining ? ' warn' : ' ok') + '"><span class="k">Remaining to buy</span><b>' + (t.remaining || 0) + '</b><span class="s">not yet bought on AliExpress</span></div>' +
      (t.backlog ? '<div class="o2d-t bad"><span class="k">Older &amp; unprocessed</span><b>' + t.backlog + '</b><span class="s">from before today — dispatch these first</span></div>' : '') +
      '</div>';
    var accts = oAllAccounts(d.accounts || [], O.acctNames || []);
    if (!today && O.view === 'individual') {
      /* 21 Nov (owner): "the details shown the same way as the Today block for the individual days
         too — no change in the format". One block per UK day of the window, newest first: the same
         three tiles and the same account table as Today, each over that one day. The window's
         own totals are the one line above them. */
      var dl = d.days;
      h = '<div class="o2d-sub" style="margin:0 0 10px">All ' + esc(win) + ' together: <b>' + (t.came || 0) + '</b> came · <b>' + (t.processed || 0) + '</b> processed (' + pct + '%) · <b>' + (t.remaining || 0) + '</b> remaining · ' + esc(r.from + ' \u2192 ' + r.to) + ' · UK trading days · all accounts</div>';
      if (!dl) {
        h += '<div class="empty" style="padding:12px 0 0">The day-by-day split of these orders arrives with the engine update that is rolling out \u2014 it tries again in a minute.</div>';
      } else {
        var byDay = {}; dl.forEach(function (x) { byDay[String(x.day)] = x; });
        var tUk = ukToday();
        h += oDayList(r.from, r.to).map(function (day) {
          var x = byDay[day] || { came: 0, processed: 0, remaining: 0, accounts: [] };
          var p = x.came ? Math.round((x.processed / x.came) * 100) : 0;
          var isT = day === tUk, dayWord = isT ? 'today' : oDayLbl(day);
          var blk = '<div class="o2d-dayh">' + oDayLbl(day) + (isT ? ' <span style="color:var(--gold-a)">\u00b7 today, live</span>' : '') + ' <span class="o2d-dayd">' + day + '</span></div>' +
            '<div class="o2d">' +
            '<div class="o2d-t"><span class="k">Orders came ' + esc(dayWord) + '</span><b>' + x.came + '</b><span class="s">UK trading day · all accounts</span></div>' +
            '<div class="o2d-t ok"><span class="k">Processed &amp; bought</span><b>' + x.processed + '</b><span class="s">' + p + '% of ' + esc(dayWord) + ' · AliExpress cost + order number' + (x.half_done ? ' · ' + x.half_done + ' started (cost, no order no.)' : '') + '</span></div>' +
            '<div class="o2d-t' + (x.remaining ? ' warn' : ' ok') + '"><span class="k">Remaining to buy</span><b>' + x.remaining + '</b><span class="s">not yet bought on AliExpress</span></div>' +
            '</div>';
          var acc = oAllAccounts(x.accounts || [], O.acctNames || []);
          if (acc.length) {
            blk += '<div class="scroll"><table class="o2d-tbl"><thead><tr><th>Account</th><th>Came</th><th>Processed</th><th>Remaining</th><th style="text-align:left;padding-left:16px">Progress</th></tr></thead><tbody>' +
              acc.map(function (a2) {
                var p2 = a2.came ? Math.round((a2.processed / a2.came) * 100) : 100;
                return '<tr><td>' + esc(a2.account || '(none)') + '</td><td>' + a2.came + '</td><td>' + a2.processed + '</td>' +
                  '<td class="' + (a2.remaining ? 'o2d-rem' : 'o2d-zero') + '">' + a2.remaining + '</td>' +
                  '<td style="text-align:left;padding-left:16px"><div class="o2d-bar" title="' + p2 + '% processed"><i style="width:' + p2 + '%"></i></div></td></tr>';
              }).join('') + '</tbody></table></div>';
          } else {
            blk += '<div class="empty" style="padding:10px 0 0">No orders came in on ' + esc(day) + '.</div>';
          }
          return '<div class="o2d-day">' + blk + '</div>';
        }).join('');
      }
    } else if (accts.length) {
      h += '<div class="scroll"><table class="o2d-tbl"><thead><tr><th>Account</th><th>Came</th><th>Processed</th><th>Remaining</th>' +
        (today ? '<th>Older unprocessed</th>' : '') + '<th style="text-align:left;padding-left:16px">Progress</th></tr></thead><tbody>' +
        accts.map(function (a) {
          var p = a.came ? Math.round((a.processed / a.came) * 100) : 100;
          return '<tr><td>' + esc(a.account || '(none)') + '</td><td' + (a.came ? '' : ' class="o2d-zero"') + '>' + a.came + '</td>' +
            '<td>' + a.processed + '</td>' +
            '<td class="' + (a.remaining ? 'o2d-rem' : 'o2d-zero') + '">' + a.remaining + '</td>' +
            (today ? '<td class="' + (a.backlog ? 'o2d-rem' : 'o2d-zero') + '">' + (a.backlog || 0) + '</td>' : '') +
            '<td style="text-align:left;padding-left:16px"><div class="o2d-bar" title="' + p + '% processed"><i style="width:' + p + '%"></i></div></td></tr>';
        }).join('') + '</tbody></table></div>';
    } else if (!today) {
      h += '<div class="empty" style="padding:12px 0 0">No orders came in on ' + esc(r.from === r.to ? r.from : r.from + ' \u2192 ' + r.to) + '.</div>';
    }
    /* 12 Oct: cost and the AliExpress order number are read from each account's ORDER BOOK, so a
       purchase that has not been written into today's tab yet still counts as remaining. Showing
       yesterday beside today makes that plain instead of looking like a broken number. */
    var y = d.yesterday;
    if (y && y.came) {
      var ypct = Math.round((y.processed / y.came) * 100);
      h += '<div class="o2d-sub">Yesterday for comparison: <b>' + y.processed + ' of ' + y.came + '</b> bought (' + ypct + '%)' +
        (ypct > pct + 25 ? ' — today trails yesterday, which usually means the order books have not been filled in yet rather than that nothing was bought.' : '') + '</div>';
    }
    h += '<div class="o2d-sub">' + esc(oS(d.note)) + (approx ? ' Interim figures via the orders board — the engine update sharpens them on its next deploy.' : '') + '</div>';
    box.innerHTML = h;
    var st = $('o2DispStamp');
    if (st) {
      var at = d.as_of ? new Date(d.as_of) : new Date();
      st.textContent = 'updated ' + at.toTimeString().slice(0, 8) + ' · refreshes every minute' + (today ? '' : ' · ' + r.label + ' · pick Today for the live clock and backlog') + (approx ? ' · interim' : '');
    }
  }

  VIEWS.overview = {
    label: 'Old business overview',
    order: 2,
    roles: ['Management', 'Ops Head'],
    icon: '<path d="M3 3v18h18"/><path d="M7 14l4-4 3 3 5-6"/>',
    prefetch: function () { return api('dailyReport', {}).then(function (d) { if (typeof cacheWrite === 'function') { cacheWrite('dailyReport', {}, d); } }); },
    render: function () {
      return '<div class="ov2">' +
        '<div class="hgroup enter d1"><h1>Old business <span class="goldtext">overview</span></h1>' +
          '<span class="sub" id="o2Sub">Management · all accounts · every number has a live feed behind it</span>' +
          '<span style="margin-left:auto;display:flex;gap:8px;align-items:center">' +
            /* 21 Nov (owner): "change Refresh to Apply, so when clicked the page is exclusively the
               account selected". Choosing an account no longer reloads by itself: Apply does, and
               with the account unchanged it is the refresh it always was. */
            '<select class="alx-sel" id="o2Acct" style="min-width:150px"><option value="">All accounts</option></select>' +
            '<button class="btn-p" id="o2AcctApply" title="load every section for the account chosen (all accounts when none is)">Apply</button></span></div>' +
        '<div class="dates enter d1"><div class="seg" id="o2Seg">' +
          /* chips render FROM O.mode — the state survives navigation, so static markup lies */
          [['today', 'Today'], ['yday', 'Yesterday'], ['d3', '3 days'], ['d4', '4 days'], ['d5', '5 days'], ['d6', '6 days'], ['d7', '7 days'], ['d14', '14 days'], ['d30', '30 days']].map(function (p) {
            return '<button data-o2-mode="' + p[0] + '"' + (O.mode === p[0] ? ' class="on"' : '') + '>' + p[1] + '</button>';
          }).join('') + '</div>' +
          '<div class="seg" id="o2View" style="margin-left:4px;padding-left:10px;border-left:1px solid var(--gold-line)" title="Collective: one figure for the whole window. Individual days: the same window laid out day by day.">' +
            [['collective', 'Collective'], ['individual', 'Individual days']].map(function (p) {
              return '<button data-o2-view="' + p[0] + '"' + (O.view === p[0] ? ' class="on"' : '') + '>' + p[1] + '</button>';
            }).join('') + '</div>' +
          '<div class="custom"><label>FROM</label><input type="date" id="o2From"><label>TO</label><input type="date" id="o2To">' +
          '<button class="btn-p" id="o2Apply">Apply</button></div>' +
          '<div class="range-label" id="o2RangeLbl"></div></div>' +
        '<div class="alerts enter d1" id="o2Alerts" style="display:none"></div>' +
        '<div class="sec enter d1"><div class="sec-h"><h2 id="o2DispH">Today\u2019s orders — the dispatch clock</h2>' +
          '<span class="hint" id="o2DispStamp">came in · processed · remaining — refreshes every minute</span></div>' +
          '<div id="o2Dispatch"><div class="empty">Loading…</div></div></div>' +
        /* 26 Nov (owner): "before Right now, a bar chart of one month's sold, all accounts, green sales
           and blue orders side by side; on top an individual-account option and 12-month and 52-week
           views" */
        '<div class="sec enter d1"><div class="sec-h"><h2>Sales — sold and orders</h2><span class="hint" id="o2SsHint">green = sold £ from the daily books · blue = orders on the UK trading day</span>' +
          '<div class="tools" style="gap:6px;flex-wrap:wrap;align-items:center"><select class="alx-sel" id="o2SsAcct" autocomplete="off" style="min-width:140px"><option value="">All accounts</option></select>' +
          '<div class="mode" id="o2SsMode">' + [['day', 'One month · days'], ['week', '52 weeks'], ['month', '12 months']].map(function (p) { return '<button data-o2-ss="' + p[0] + '"' + (O.ss.grain === p[0] ? ' class="on"' : '') + '>' + p[1] + '</button>'; }).join('') + '</div>' +
          /* the week or month picker: Week 1 to 52, or January to December, of this year; the first entry is the whole span */
          '<select class="alx-sel" id="o2SsPick" autocomplete="off" style="min-width:170px;display:none" title="pick one week or one month to see it day by day"></select></div></div>' +
          '<div class="o-card"><div id="o2Sales" style="width:100%;height:340px"><div class="empty">Loading…</div></div></div></div>' +
        '<div class="sec enter d1"><div class="sec-h"><h2>Right now — everything combined</h2><span class="hint">live today, whatever the date range · one pulse across every board · click a tile to open its board</span></div><div id="o2Pulse"><div class="empty">Loading…</div></div></div>' +
        /* 27 Nov (owner): the organic-versus-promoted block, moved here from the Ads command centre
           and given the sales chart's controls; promoted split into CPC (red) and Dynamic (yellow),
           organic green, and the per-account table under the bars */
        '<div class="sec enter d1"><div class="sec-h"><h2>Organic vs promoted sales</h2><span class="hint">CPC sales red · Dynamic sales yellow · organic green · what eBay credits to each ad family, the rest of the day\u2019s sold is organic</span></div>' +
          '<div id="o2Split"></div><div id="o2SplitTbl"></div></div>' +
        '<div class="sec enter d1"><div class="sec-h"><h2>This month at a glance</h2><span class="hint">the plain headline numbers — traffic, adverts, customer service and returns · click a tile to open its board</span></div><div id="o2Extras"><div class="empty">Loading…</div></div></div>' +
        '<div class="sec enter d2"><div class="sec-h"><h2 id="o2CollH">Collective — all accounts</h2><span class="hint">recomputed for the chosen range · deltas vs the prior window</span></div><div class="kpis" id="o2Kpis"></div></div>' +
        '<div class="sec enter d2"><div class="sec-h"><h2>Account ratings</h2><span class="hint">eBay\u2019s own seller standards · defect rate · late shipment · cases without seller resolution</span></div><div class="tiles-mini" id="o2Ratings" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))"><div class="empty">Loading…</div></div></div>' +
        '<div class="sec enter d2"><div class="sec-h"><h2>Money — funds &amp; VAT</h2><span class="hint">your funds live from eBay\u2019s own Finances · VAT by the calculator\u2019s HMRC line, month to date</span></div><div class="today" id="o2Money"><div class="empty">Loading…</div></div></div>' +
        '<div class="sec enter d2"><div class="sec-h"><h2>Today &amp; yesterday</h2><span class="hint" id="o2Stamp">live pulse per account · these two days, whatever the date range</span></div><div class="today" id="o2Today"><div class="empty">Loading…</div></div></div>' +
        /* 27 Nov (owner): the Profitability section is gone */
        '<div class="sec enter d3"><div class="sec-h"><h2>Advertising dashboard</h2><span class="hint">the chosen range · judged against the SOP main target — ROAS ≥ 5</span></div><div id="o2Ads"><div class="empty">Loading…</div></div></div>' +
        '<div class="sec enter d3"><div class="sec-h"><h2>Returns, refunds &amp; cases</h2><span class="hint">live from eBay via the Engine</span></div><div id="o2Cases"><div class="empty">Loading…</div></div></div>' +
        /* 17 Dec (owner): the refund history on the main dashboard — buyer, full or partial, how much */
        '<div class="sec enter d3"><div class="sec-h"><h2>Refund history</h2><span class="hint">refunds paid in the chosen dates · the exact money eBay took back</span></div><div class="o-card" id="o2RefundHist"></div></div>' +
        '<div class="sec enter d3"><div class="sec-h"><h2>Account health</h2><span class="hint">live Engine numbers · loss items red · quiet accounts amber</span></div><div id="o2Health"><div class="empty">Loading…</div></div></div>' +
        /* 26 Nov (owner): "at the bottom, after Account health, merge Account KPIs" — the Account KPIs
           page's own body, painted by its own module through K2_MOUNT */
        '<div class="sec enter d3"><div class="sec-h"><h2>Account KPIs</h2><span class="hint">one register · every account, every number with its verification chip · the Account KPIs page, here</span><div class="tools" id="o2K2Tools" style="gap:6px;flex-wrap:wrap"></div></div><div id="k2Body"><div class="empty">Loading…</div></div></div>' +
        '</div>';
    },
    init: function () {
      /* "graphs are not getting updated" (owner, 30 Aug): the screen fetched ONCE and then sat
         still all day. It re-pulls every feed every 5 minutes while this view is on screen and
         the tab is visible; navigation away stops it. */
      clearInterval(O.tick);
      O.tick = setInterval(function () {
        if (!document.querySelector('.ov2') || document.hidden) { return; }
        oFetchAll();
      }, 300000);
      /* 10 Oct (owner): the dispatch clock ticks every MINUTE — its own interval, same visibility
         law as O.tick, and a tab coming back to the front repaints at once instead of waiting. */
      clearInterval(O.dispTick);
      O.dispTick = setInterval(function () {
        if (!document.querySelector('.ov2') || document.hidden) { return; }
        oDispatchLoad();
      }, 60000);
      if (!O.dispVisWired) {
        O.dispVisWired = true;
        document.addEventListener('visibilitychange', function () {
          if (!document.hidden && document.querySelector('.ov2') && $('o2Dispatch')) { oDispatchLoad(); }
        });
      }
      oDispatchLoad();
      var root = document.querySelector('.ov2');
      if (root) {
        root.onclick = function (ev) {
          var t = ev.target;
          var nav = t && t.closest ? t.closest('[data-o2-nav]') : null;
          if (nav) { ev.preventDefault(); var all = document.querySelectorAll('.nav a'); for (var j = 0; j < all.length; j++) { all[j].classList.toggle('on', all[j].dataset.key === nav.getAttribute('data-o2-nav')); } renderView(nav.getAttribute('data-o2-nav')); return; }
          var seg = t && t.closest ? t.closest('[data-o2-mode]') : null;
          if (seg) {
            O.mode = seg.getAttribute('data-o2-mode');
            var bs = document.querySelectorAll('#o2Seg button');
            for (var i = 0; i < bs.length; i++) { bs[i].classList.toggle('on', bs[i] === seg); }
            oRangeChanged(); return;
          }
          var ssb = t && t.closest ? t.closest('[data-o2-ss]') : null;
          if (ssb) {
            O.ss.grain = ssb.getAttribute('data-o2-ss') || 'day'; O.ss.pick = '';
            var sb = document.querySelectorAll('#o2SsMode button');
            for (var q2 = 0; q2 < sb.length; q2++) { sb[q2].classList.toggle('on', sb[q2] === ssb); }
            oSalesPickFill(); oSalesLoad(true); return;
          }
          var vw = t && t.closest ? t.closest('[data-o2-view]') : null;
          if (vw) {
            O.view = vw.getAttribute('data-o2-view') === 'individual' ? 'individual' : 'collective';
            var vb = document.querySelectorAll('#o2View button');
            for (var q = 0; q < vb.length; q++) { vb[q].classList.toggle('on', vb[q] === vw); }
            oScopeLabels(); oRangeChanged(); return;
          }
          var pm = t && t.closest ? t.closest('[data-o2-pmode]') : null;
          if (pm) {
            O.pMode = pm.getAttribute('data-o2-pmode');
            var ms = document.querySelectorAll('#o2Mode button');
            for (var k = 0; k < ms.length; k++) { ms[k].classList.toggle('on', ms[k] === pm); }
            if (O.pMode === 'acct' && !O.pAcc && O.days && O.days.length) { O.pAcc = oS(O.days[0].account); }
            oPaintDated(); return;
          }
          var pa = t && t.closest ? t.closest('[data-o2-pacc]') : null;
          if (pa) { O.pAcc = pa.getAttribute('data-o2-pacc'); oPaintDated(); return; }
          var la = t && t.closest ? t.closest('[data-o2-acc]') : null;
          if (la) { O.llAcc = la.getAttribute('data-o2-acc'); oPaintListings(); return; }
        };
      }
      var ap = $('o2Apply');
      if (ap) {
        ap.onclick = function () {
          var f = $('o2From'), t2 = $('o2To');
          if (f && t2 && f.value && t2.value) {
            O.mode = 'custom'; O.from = f.value; O.to = t2.value;
            var bs = document.querySelectorAll('#o2Seg button');
            for (var i = 0; i < bs.length; i++) { bs[i].classList.remove('on'); }
            oRangeChanged();
          } else { toast('Pick both dates first.'); }
        };
      }
      if (O.mode === 'custom') { /* returning to a custom range: show its dates in the pickers */
        var f0 = $('o2From'), t0 = $('o2To');
        if (f0 && O.from) f0.value = O.from;
        if (t0 && O.to) t0.value = O.to;
      }
      var acctSel = $('o2Acct'), acctAp = $('o2AcctApply');
      if (acctSel) {
        /* picking an account only arms the Apply button; nothing reloads until it is pressed */
        fillAccountSelect(acctSel, O.acct, function () { if (acctAp) { acctAp.classList.toggle('o-pending', (acctSel.value || '') !== O.acct); } });
      }
      if (acctAp) {
        acctAp.onclick = function () {
          O.acct = acctSel ? (acctSel.value || '') : O.acct;
          acctAp.classList.remove('o-pending');
          oScopeLabels();
          /* drop everything cached for the previous scope so no all-accounts number lingers
             (truthPage's own cache is keyed by {from,to,account}, so it never crosses accounts) */
          O.days = null; O.ov = null; O.listings = null; O.cs = null; O.funds = null; O.truth = null; O.truthY = null; O.extras = null; O.truthRangeKey = '';
          oFetchAll(); oPulse(); oDispatchLoad(); oSalesSync(); oSplitMount(); oK2Mount();
          toast(O.acct ? 'Loading every section for ' + O.acct + ' only' : 'Loading every section for all accounts');
        };
      }
      oScopeLabels();
      oFetchAll();
      oPulse();
      oSalesInit();
      oSplitMount();
      oK2Mount();
    }
  };

  /* 21 Nov (owner): "remove the listings from the Business overview, show them under an Extras title
     at the end of the portal; the staff performance moves to my tasks page". The Live listings table
     stands here unchanged, on a page of its own in the sidebar's last group — same painter, same
     feed, its own account chips and search. Staff performance is drawn on My tasks through
     renderStaffPerformance below. */
  window.renderStaffPerformance = function () {
    var sb = $('o2Staff'); if (!sb) { return; }
    sb.innerHTML = '<div class="empty">Loading…</div>';
    oFeed('teamPerformance', { period: 'week' }, 0).then(oPaintStaff).catch(function () {
      var b = $('o2Staff');
      if (b) { b.innerHTML = '<div class="o-card"><div class="empty">The staff ledger did not answer just now — <a href="#staffPerformance" style="font-weight:800">Staff performance</a> has the weekly evaluations.</div></div>'; }
    });
  };
  VIEWS.overviewExtras = {
    label: 'Live listings',
    order: 99,
    roles: ['Management', 'Ops Head'],
    icon: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    render: function () {
      return '<div class="ov2">' +
        '<div class="hgroup enter d1"><h1>Extras</h1><span class="sub">what left the Business overview: the live listings table and the settled-days sales split</span>' +
          '<button class="minibtn" id="o2XRefresh" style="margin-left:auto">Refresh</button></div>' +
        '<div class="sec enter d1"><div class="sec-h"><h2>Live listings — current data</h2><span class="primary-tag">THE PORTAL\'S PRIMARY PURPOSE</span><span class="hint">profit · price · AliExpress cost · per-item ads — role-scoped server-side</span></div><div id="o2LL"><div class="empty">Loading…</div></div></div>' +
        /* 27 Nov (owner): the settled-days organic-versus-promoted card, moved here from the Business overview */
        /* 27 Nov (owner): the two notes from Where each listing advertises, moved here */
        '<div class="sec enter d2"><div class="sec-h"><h2>Where each listing advertises — the notes</h2><span class="hint">what counts as being in a campaign, what is live on that page, and the figures by period under its rows</span></div><div id="o2XWla" class="wla-wrap" style="max-width:none"></div></div>' +
        '<div class="sec enter d2"><div class="sec-h"><h2>Organic vs promoted sales — settled days</h2><span class="hint">all accounts · the nightly books only, today lands after tonight\u2019s rollup</span></div><div id="o2XSplit"><div class="o-card"><div class="empty">Loading…</div></div></div></div>' +
        '</div>';
    },
    init: function () {
      var root = document.querySelector('.ov2');
      if (root) {
        root.onclick = function (ev) {
          var t = ev.target, la = t && t.closest ? t.closest('[data-o2-acc]') : null;
          if (la) { O.llAcc = la.getAttribute('data-o2-acc'); oPaintListings(); }
        };
      }
      var load = function () {
        O.fetchGen = (O.fetchGen || 0) + 1;
        O.listings = null; oPaintListings();
        oFeed('activeListings', {}, 0).then(function (d) { O.listings = (d && d.rows) || []; oPaintListings(); })
          .catch(function (e) { var b = $('o2LL'); if (b) { b.innerHTML = '<div class="o-card"><div class="empty">Could not load the live listings. <span style="color:var(--text-3);font-size:12px">' + esc((e && e.message) || 'no answer') + '</span></div></div>'; } });
        if (window.WLA_NOTES && $('o2XWla')) { window.WLA_NOTES.mount($('o2XWla')); }
        oFeed('mgmtOverview', {}, 0).then(function (d) { var b = $('o2XSplit'); if (b) { b.innerHTML = oSplitCardHtml(d && d.split_7d); } })
          .catch(function (e) { var b = $('o2XSplit'); if (b) { b.innerHTML = '<div class="o-card"><div class="empty">Could not load the split. <span style="color:var(--text-3);font-size:12px">' + esc((e && e.message) || 'no answer') + '</span></div></div>'; } });
      };
      var rf = $('o2XRefresh'); if (rf) { rf.onclick = load; }
      load();
    }
  };

  /* Hasib's closing line: "management home shows everything combined". One Engine read, every
     headline across every board — each tile deep-links to the board that owns the number. */
  /* ── 26 Nov (owner): the sales bar chart. The engine sums the books per day, week or month and
     counts the orders on the UK trading day; the chart is ECharts through the product page's loader,
     sold £ in green on the left scale and orders in blue on the right, every bar carrying its figure. ── */
  var O_MON_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  /* the Monday of ISO week `w` of year `y`: 4 January is always in week 1 */
  function oIsoMonday(y, w) { var j4 = new Date(Date.UTC(y, 0, 4)); var dow = (j4.getUTCDay() + 6) % 7; return new Date(j4.getTime() - dow * 86400000 + (w - 1) * 7 * 86400000).toISOString().slice(0, 10); }
  function oSalesPickFill() {
    var sel = $('o2SsPick'); if (!sel) { return; }
    var g = O.ss.grain, t = ukToday(), y = Number(t.slice(0, 4)), opts = [];
    if (g === 'day') { sel.style.display = 'none'; sel.innerHTML = ''; return; }
    if (g === 'week') {
      opts.push(['', 'All 52 weeks']);
      for (var w = 1; w <= 52; w++) { var mon = oIsoMonday(y, w); opts.push([String(w), 'Week ' + w + ' · ' + oDayLbl(mon).slice(4) + ' – ' + oDayLbl(dShift(mon, 6)).slice(4) + (mon > t ? ' (not yet)' : '')]); }
    } else {
      opts.push(['', 'All 12 months']);
      for (var m = 1; m <= 12; m++) { var first = y + '-' + (m < 10 ? '0' : '') + m + '-01'; opts.push([String(m), O_MON_FULL[m - 1] + ' ' + y + (first > t ? ' (not yet)' : '')]); }
    }
    sel.innerHTML = opts.map(function (o) { return '<option value="' + o[0] + '"' + (O.ss.pick === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('');
    sel.style.display = '';
  }
  /* what to ask the engine for: the whole span, or the chosen week or month as a day window */
  function oSalesParams() {
    var p = { grain: O.ss.grain }; if (O.ss.acct) { p.account = O.ss.acct; }
    var y = Number(ukToday().slice(0, 4));
    if (O.ss.grain === 'week' && O.ss.pick) { var mon = oIsoMonday(y, Number(O.ss.pick)); p.grain = 'day'; p.from = mon; p.to = dShift(mon, 6); }
    if (O.ss.grain === 'month' && O.ss.pick) { var m = Number(O.ss.pick); p.grain = 'day'; p.from = y + '-' + (m < 10 ? '0' : '') + m + '-01'; p.to = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); }
    return p;
  }
  function oSalesInit() {
    var sel = $('o2SsAcct');
    if (sel) { fillAccountSelect(sel, O.ss.acct, function () { O.ss.acct = sel.value || ''; oSalesLoad(true); }); }
    var pk = $('o2SsPick');
    if (pk) { pk.onchange = function () { O.ss.pick = pk.value || ''; oSalesLoad(true); }; }
    /* 26 Nov (owner: "selecting an account doesn't show specific data"): after a reload the browser
       put the dropdown back on its last choice while the chart's own state had reset to all accounts.
       The chart now follows whatever the dropdown shows once the options are in. */
    setTimeout(function () { var s2 = $('o2SsAcct'); if (s2 && (s2.value || '') !== (O.ss.acct || '')) { O.ss.acct = s2.value || ''; oSalesLoad(true); } }, 2500);
    oSalesPickFill();
    if (!O.ssResize) {
      O.ssResize = true;
      window.addEventListener('resize', function () { var el = $('o2Sales'), ec = window.echarts; if (el && ec) { var i = ec.getInstanceByDom(el); if (i) { i.resize(); } } });
    }
    oSalesLoad(true);
  }
  /* Apply at the top of the page moves this chart onto the same account */
  function oSalesSync() { O.ss.acct = O.acct; var sel = $('o2SsAcct'); if (sel) { sel.value = O.acct; } oSalesLoad(true); }
  function oSalesLoad(force) {
    var el = $('o2Sales'); if (!el) { return; }
    var key = O.ss.grain + '|' + O.ss.acct + '|' + O.ss.pick;
    if (!force && O.ss.dataKey === key && O.ss.data) { oSalesPaint(); return; }
    O.ss.key = key;
    if (O.ss.dataKey !== key) {
      /* the placeholder replaces the canvas, so the chart instance bound to this box must go with
         it — a stale instance would draw the next answer into a canvas no longer on the page */
      var ecOld = window.echarts, instOld = ecOld && ecOld.getInstanceByDom(el); if (instOld) { instOld.dispose(); }
      el.innerHTML = '<div class="empty">Loading…</div>';
    }
    api('bizSalesSeries', oSalesParams()).then(function (d) {
      if (O.ss.key !== key) { return; }
      O.ss.data = d || {}; O.ss.dataKey = key; oSalesPaint();
    })['catch'](function (e) { var b = $('o2Sales'); if (b && O.ss.key === key) { b.innerHTML = '<div class="empty">The sales series did not answer — ' + esc((e && e.message) || 'no answer') + '</div>'; } });
  }
  function oSalesPaint() {
    var el = $('o2Sales'); if (!el) { return; }
    var d = O.ss.data; if (!d) { return; }
    var rows = d.rows || [], T = d.totals || {};
    var hint = $('o2SsHint');
    if (hint) {
      var pickWord = O.ss.pick ? (O.ss.grain === 'week' ? 'week ' + O.ss.pick : O_MON_FULL[Number(O.ss.pick) - 1]) + ' · ' : '';
      hint.innerHTML = pickWord + '<b style="color:var(--bad,#e0563f)">sold ' + oGBPs(T.sold) + '</b> · <b style="color:var(--ok,#2fb170)">' + (T.orders || 0) + ' orders</b> · ' + esc(d.from + ' → ' + d.to) + ' · ' + (d.account ? esc(d.account) : 'all accounts') +
        (d.books_from && d.books_from > d.from ? ' · the books begin ' + esc(d.books_from) + ', so earlier bars carry orders only' : '') + ' · red = sold £ from the daily books, green = orders on the UK trading day';
    }
    if (!rows.length) { var ec0 = window.echarts, i0 = ec0 && ec0.getInstanceByDom(el); if (i0) { i0.dispose(); } el.innerHTML = '<div class="empty">' + (d.note && /not started/.test(d.note) ? 'That window has not started yet.' : 'Nothing in this window.') + '</div>'; return; }
    var draw = function () {
      var ec = window.echarts; if (!ec) { el.innerHTML = '<div class="empty">The chart library did not load.</div>'; return; }
      var inst = ec.getInstanceByDom(el);
      if (!inst || !el.querySelector('canvas')) { if (inst) { inst.dispose(); } el.innerHTML = ''; inst = ec.init(el, null, { renderer: 'canvas' }); }
      var n = rows.length, up = n > 16;
      var labels = rows.map(function (r) { return r.label; }), sold = rows.map(function (r) { return Math.round((Number(r.sold) || 0) * 100) / 100; }), orders = rows.map(function (r) { return Number(r.orders) || 0; });
      var kfmt = function (v) { return v >= 10000 ? '£' + (v / 1000).toFixed(0) + 'k' : v >= 1000 ? '£' + (v / 1000).toFixed(1) + 'k' : '£' + Math.round(v); };
      inst.setOption({
        backgroundColor: 'transparent', animation: false,
        tooltip: { trigger: 'axis', backgroundColor: 'rgba(4,6,10,.92)', borderColor: 'rgba(255,255,255,.14)', textStyle: { color: '#fff', fontSize: 12 },
          formatter: function (ps) { var i = ps && ps.length ? ps[0].dataIndex : 0, r = rows[i]; return r ? esc(String(r.tip)) + '<br>sold £' + sold[i].toFixed(2) + '<br>' + orders[i] + ' order' + (orders[i] === 1 ? '' : 's') : ''; } },
        legend: { top: 0, right: 0, textStyle: { color: '#9aa4b1', fontSize: 11 }, data: ['Sold £', 'Orders'] },
        grid: { left: 64, right: 56, top: 44, bottom: up ? 64 : 30 },
        xAxis: { type: 'category', data: labels, axisLabel: { color: '#66707c', fontSize: 10, interval: 0, rotate: up ? 45 : 0 }, axisTick: { show: false }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.15)' } } },
        yAxis: [
          { type: 'value', axisLabel: { color: '#66707c', fontSize: 10, formatter: function (v) { return kfmt(v); } }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } }, max: function (v) { return Math.ceil(v.max * 1.25) || 1; } },
          { type: 'value', axisLabel: { color: '#66707c', fontSize: 10 }, splitLine: { show: false }, minInterval: 1, max: function (v) { return Math.ceil(v.max * 1.25) || 1; } }
        ],
        series: [
          /* 26 Nov (owner): sold in red, orders in green */
          { name: 'Sold £', type: 'bar', data: sold, itemStyle: { color: '#e0563f', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 26, barGap: '15%',
            label: { show: true, position: 'top', color: '#ff8a73', fontSize: 9, fontWeight: 700, rotate: up ? 90 : 0, align: up ? 'left' : 'center', verticalAlign: 'middle', distance: 4, formatter: function (p) { return p.value ? kfmt(p.value) : ''; } } },
          { name: 'Orders', type: 'bar', yAxisIndex: 1, data: orders, itemStyle: { color: '#2fb170', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 26,
            label: { show: true, position: 'top', color: '#5fd49a', fontSize: 9, fontWeight: 700, rotate: up ? 90 : 0, align: up ? 'left' : 'center', verticalAlign: 'middle', distance: 4, formatter: function (p) { return p.value || ''; } } }
        ]
      }, true);
      inst.resize();
    };
    var A = window.ADT_DAILY;
    if (A && A.ensure) { A.ensure().then(draw)['catch'](function () { el.innerHTML = '<div class="empty">The chart library did not load.</div>'; }); } else { draw(); }
  }
  /* ── 26 Nov (owner): "a new graph with order earning, AliExpress cost and actual profit, from the
     Sales Analysis sheet, one month at first, with the same bar on top". One mount any page can
     call: it draws the sales chart's control bar (account, One month · days, 52 weeks, 12 months and
     the week or month picker) over a paired-bar chart of whichever book columns the caller names.
     Every figure is the daily books' own, through bizSalesSeries. ── */
  window.M98M_BARS = { mount: function (host, cfg) {
    if (!host) { return; }
    cfg = cfg || {};
    var st = { grain: cfg.grain || 'day', acct: cfg.acct || '', pick: '', data: null, key: '', dataKey: '' };
    var uid = 'bars' + Math.random().toString(36).slice(2, 8);
    /* the bar's styles live under .ov2 (the overview's scope); the mount brings that scope with it
       so the bar dresses the same on any page */
    host.innerHTML = '<div class="ov2"><div class="dates" style="margin:0 0 10px;padding:8px 10px;gap:6px">' +
      '<select class="alx-sel" id="' + uid + 'A" autocomplete="off" style="min-width:140px"><option value="">All accounts</option></select>' +
      '<div class="seg" id="' + uid + 'M">' + [['day', 'One month \u00b7 days'], ['week', '52 weeks'], ['month', '12 months']].map(function (p) { return '<button data-g="' + p[0] + '"' + (st.grain === p[0] ? ' class="on"' : '') + '>' + p[1] + '</button>'; }).join('') + '</div>' +
      '<select class="alx-sel" id="' + uid + 'P" autocomplete="off" style="min-width:170px;display:none"></select>' +
      '<span class="range-label" id="' + uid + 'H" style="flex-basis:100%"></span></div>' +
      '<div id="' + uid + 'C" style="width:100%;height:' + (cfg.height || 340) + 'px"><div class="empty">Loading\u2026</div></div></div>';
    var $$ = function (s) { return document.getElementById(uid + s); };
    /* the account list may be filled twice (a cached answer, then a fresh one): one option per account */
    var dedupe = function (sel) { if (!sel) { return; } var was = sel.value, seen = {}; for (var i = sel.options.length - 1; i >= 0; i--) { var v = sel.options[i].value; if (seen[v]) { sel.remove(i); } else { seen[v] = 1; } } if (sel.value !== was) { sel.value = was; } };   /* 2 Jan 2027: taking out the chosen copy put the box back on All accounts */
    var pickFill = function () {
      var sel = $$('P'); if (!sel) { return; }
      var t = ukToday(), y = Number(t.slice(0, 4)), opts = [];
      if (st.grain === 'day') { sel.style.display = 'none'; sel.innerHTML = ''; return; }
      if (st.grain === 'week') { opts.push(['', 'All 52 weeks']); for (var w = 1; w <= 52; w++) { var mon = oIsoMonday(y, w); opts.push([String(w), 'Week ' + w + ' \u00b7 ' + oDayLbl(mon).slice(4) + ' \u2013 ' + oDayLbl(dShift(mon, 6)).slice(4) + (mon > t ? ' (not yet)' : '')]); } }
      else { opts.push(['', 'All 12 months']); for (var m = 1; m <= 12; m++) { var first = y + '-' + (m < 10 ? '0' : '') + m + '-01'; opts.push([String(m), O_MON_FULL[m - 1] + ' ' + y + (first > t ? ' (not yet)' : '')]); } }
      sel.innerHTML = opts.map(function (o) { return '<option value="' + o[0] + '"' + (st.pick === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('');
      sel.style.display = '';
    };
    var params = function () {
      var p = { grain: st.grain }; if (st.acct) { p.account = st.acct; } if (cfg.profit) { p.profit = cfg.profit; }
      var y = Number(ukToday().slice(0, 4));
      if (st.grain === 'week' && st.pick) { var mon = oIsoMonday(y, Number(st.pick)); p.grain = 'day'; p.from = mon; p.to = dShift(mon, 6); }
      if (st.grain === 'month' && st.pick) { var m = Number(st.pick); p.grain = 'day'; p.from = y + '-' + (m < 10 ? '0' : '') + m + '-01'; p.to = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); }
      return p;
    };
    var series = cfg.series || [];
    var paint = function () {
      var el = $$('C'); if (!el) { return; }
      var d = st.data; if (!d) { return; }
      var rows = d.rows || [], T = d.totals || {};
      var hint = $$('H');
      if (hint) {
        hint.innerHTML = (st.pick ? (st.grain === 'week' ? 'week ' + st.pick : O_MON_FULL[Number(st.pick) - 1]) + ' \u00b7 ' : '') +
          series.map(function (s) { return '<b style="color:' + s.color + '">' + s.name + ' ' + (s.count ? (T[s.key] || 0) : oGBPs(T[s.key])) + '</b>'; }).join(' \u00b7 ') +
          ' \u00b7 ' + esc(d.from + ' \u2192 ' + d.to) + ' \u00b7 ' + (d.account ? esc(d.account) : 'all accounts') +
          (d.books_from && d.books_from > d.from ? ' \u00b7 the books begin ' + esc(d.books_from) : '') + (cfg.note ? ' \u00b7 ' + cfg.note : '');
      }
      if (!rows.length) { var ec0 = window.echarts, i0 = ec0 && ec0.getInstanceByDom(el); if (i0) { i0.dispose(); } el.innerHTML = '<div class="empty">' + (d.note && /not started/.test(d.note) ? 'That window has not started yet.' : 'Nothing in this window.') + '</div>'; return; }
      var draw = function () {
        var ec = window.echarts; if (!ec) { el.innerHTML = '<div class="empty">The chart library did not load.</div>'; return; }
        var inst = ec.getInstanceByDom(el);
        if (!inst || !el.querySelector('canvas')) { if (inst) { inst.dispose(); } el.innerHTML = ''; inst = ec.init(el, null, { renderer: 'canvas' }); }
        var n = rows.length, up = n > 16 || series.length > 2 && n > 10;
        var kfmt = function (v) { var a = Math.abs(v); return (v < 0 ? '\u2212' : '') + (a >= 10000 ? '\u00a3' + (a / 1000).toFixed(0) + 'k' : a >= 1000 ? '\u00a3' + (a / 1000).toFixed(1) + 'k' : '\u00a3' + Math.round(a)); };
        var twoAxes = series.some(function (s) { return s.axis === 1; });
        inst.setOption({
          backgroundColor: 'transparent', animation: false,
          tooltip: { trigger: 'axis', backgroundColor: 'rgba(4,6,10,.92)', borderColor: 'rgba(255,255,255,.14)', textStyle: { color: '#fff', fontSize: 12 },
            formatter: function (ps) { var i = ps && ps.length ? ps[0].dataIndex : 0, r = rows[i]; if (!r) { return ''; } return esc(String(r.tip)) + series.map(function (s) { return '<br>' + s.name + ' ' + (s.count ? (r[s.key] || 0) : oGBPs(r[s.key])); }).join(''); } },
          legend: { top: 0, right: 0, textStyle: { color: '#9aa4b1', fontSize: 11 }, data: series.map(function (s) { return s.name; }) },
          grid: { left: 64, right: twoAxes ? 56 : 20, top: 44, bottom: up ? 64 : 30 },
          xAxis: { type: 'category', data: rows.map(function (r) { return r.label; }), axisLabel: { color: '#66707c', fontSize: 10, interval: 0, rotate: up ? 45 : 0 }, axisTick: { show: false }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.15)' } } },
          yAxis: [
            { type: 'value', axisLabel: { color: '#66707c', fontSize: 10, formatter: function (v) { return kfmt(v); } }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } }, max: function (v) { return Math.ceil(v.max * 1.25) || 1; }, min: function (v) { return v.min < 0 ? Math.floor(v.min * 1.25) : 0; } },
            { type: 'value', show: twoAxes, axisLabel: { color: '#66707c', fontSize: 10 }, splitLine: { show: false }, minInterval: 1, max: function (v) { return Math.ceil(v.max * 1.25) || 1; } }
          ],
          series: series.map(function (s, si) {
            return { name: s.name, type: 'bar', yAxisIndex: s.axis || 0, barMaxWidth: 24, barGap: si === 0 ? '15%' : undefined,
              data: rows.map(function (r) { var v = Number(r[s.key]) || 0; return s.signed && v < 0 ? { value: v, itemStyle: { color: '#e0563f', opacity: .6, borderRadius: [3, 3, 0, 0] } } : v; }),
              itemStyle: { color: s.color, borderRadius: [3, 3, 0, 0] },
              label: { show: true, position: 'top', color: s.label || s.color, fontSize: 9, fontWeight: 700, rotate: up ? 90 : 0, align: up ? 'left' : 'center', verticalAlign: 'middle', distance: 4,
                formatter: function (p) { var v = p.value && p.value.value !== undefined ? p.value.value : p.value; return v ? (s.count ? String(v) : kfmt(v)) : ''; } } };
          })
        }, true);
        inst.resize();
      };
      var A = window.ADT_DAILY;
      if (A && A.ensure) { A.ensure().then(draw)['catch'](function () { el.innerHTML = '<div class="empty">The chart library did not load.</div>'; }); } else { draw(); }
      if (typeof cfg.onData === 'function') { try { cfg.onData(d, st); } catch (e) {} }
    };
    var load = function () {
      var el = $$('C'); if (!el) { return; }
      var key = st.grain + '|' + st.acct + '|' + st.pick; st.key = key;
      if (st.dataKey !== key) { var ecOld = window.echarts, instOld = ecOld && ecOld.getInstanceByDom(el); if (instOld) { instOld.dispose(); } el.innerHTML = '<div class="empty">Loading\u2026</div>'; }
      api('bizSalesSeries', params()).then(function (d) { if (st.key !== key) { return; } st.data = d || {}; st.dataKey = key; paint(); })
        ['catch'](function (e) { var b = $$('C'); if (b && st.key === key) { b.innerHTML = '<div class="empty">The series did not answer \u2014 ' + esc((e && e.message) || 'no answer') + '</div>'; } });
    };
    var selA = $$('A');
    if (selA) { fillAccountSelect(selA, st.acct, function () { st.acct = selA.value || ''; load(); }); setTimeout(function () { dedupe(selA); if ((selA.value || '') !== (st.acct || '')) { st.acct = selA.value || ''; load(); } }, 2500); setTimeout(function () { dedupe(selA); }, 7000); }
    var selP = $$('P'); if (selP) { selP.onchange = function () { st.pick = selP.value || ''; load(); }; }
    var mode = $$('M');
    if (mode) { mode.onclick = function (ev) { var b = ev.target && ev.target.closest ? ev.target.closest('[data-g]') : null; if (!b) { return; } st.grain = b.getAttribute('data-g') || 'day'; st.pick = ''; var bs = mode.querySelectorAll('button'); for (var i = 0; i < bs.length; i++) { bs[i].classList.toggle('on', bs[i] === b); } pickFill(); load(); }; }
    window.addEventListener('resize', function () { var e2 = $$('C'), ec2 = window.echarts; if (e2 && ec2) { var i2 = ec2.getInstanceByDom(e2); if (i2) { i2.resize(); } } });
    pickFill(); load();
    return { reload: load, state: st };
  } };
  function oSplitTable(d) {
    var box = $('o2SplitTbl'); if (!box) { return; }
    var rows = (d && d.by_account) || [], T = (d && d.totals) || {};
    var tot = Number(T.sold) || 0, prom = (Number(T.cpc_rev) || 0) + (Number(T.dyn_rev) || 0);
    var pct = function (p, w) { return w > 0 ? (p / w * 100).toFixed(1) + '%' : '\u2014'; };
    var bar = tot > 0 ? '<div class="ac-split" style="margin:10px 0 0"><div class="ac-split-h">The split \u00b7 ' + esc((d.from || '') + ' \u2192 ' + (d.to || '')) + '</div>' +
      '<div class="ac-bar" style="background:var(--ok,#2fb170)"><span style="display:block;height:100%;background:#e0563f;width:' + (Number(T.cpc_rev) / tot * 100).toFixed(2) + '%;float:left"></span><span style="display:block;height:100%;background:#f2b035;width:' + (Number(T.dyn_rev) / tot * 100).toFixed(2) + '%;float:left"></span></div>' +
      '<div class="ac-bar-lg"><span><b style="color:#ff8a73">CPC</b> ' + oGBPs(T.cpc_rev) + ' \u00b7 ' + pct(Number(T.cpc_rev), tot) + '</span><span><b style="color:#f2b035">Dynamic</b> ' + oGBPs(T.dyn_rev) + ' \u00b7 ' + pct(Number(T.dyn_rev), tot) + '</span><span><b style="color:var(--ok,#2fb170)">Organic</b> ' + oGBPs(T.organic) + ' \u00b7 ' + pct(Number(T.organic), tot) + '</span><span class="ac-bar-tot">Total ' + oGBPs(tot) + ' \u00b7 promoted ' + pct(prom, tot) + '</span></div>' : '';
    if (!rows.length) { box.innerHTML = bar; return; }
    box.innerHTML = bar + '<div class="o-dt-wrap" style="margin-top:10px"><table class="o-dt"><thead><tr><th>Account</th><th>Total</th><th>CPC sales</th><th>Dynamic sales</th><th>Organic</th><th>Promoted %</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td>' + esc(r.account) + '</td><td>' + oGBPs(r.sold) + '</td><td style="color:#ff8a73">' + oGBPs(r.cpc_rev) + '</td><td style="color:#f2b035">' + oGBPs(r.dyn_rev) + '</td><td style="color:var(--ok,#2fb170)">' + oGBPs(r.organic) + '</td><td style="font-weight:800;color:' + (Number(r.promoted_pct) > 60 ? 'var(--warn)' : 'var(--text)') + '">' + (Number(r.promoted_pct) || 0).toFixed(1) + '%</td></tr>'; }).join('') +
      '</tbody></table></div><div class="kpi-s" style="margin-top:8px">Promoted is what eBay credits to each ad family in its own report (today from the five-minute readings); organic is the rest of the day\u2019s sold, the larger of the books and the order ledger. A sale credited to an ad can never exceed the day\u2019s sold.</div>';
  }
  function oSplitMount() {
    var h = $('o2Split'); if (!h || !window.M98M_BARS) { return; }
    window.M98M_BARS.mount(h, { acct: O.acct, series: [
      { key: 'cpc_rev', name: 'CPC sales', color: '#e0563f', label: '#ff8a73' },
      { key: 'dyn_rev', name: 'Dynamic sales', color: '#f2b035', label: '#f7c96a' },
      { key: 'organic', name: 'Organic sales', color: '#2fb170', label: '#5fd49a' }
    ], note: 'organic = the day\u2019s sold less what eBay credits to the ads', onData: oSplitTable });
  }
  function oK2Mount() { var t = $('o2K2Tools'); if (t && typeof window.K2_MOUNT === 'function') { window.K2_MOUNT(t, { acct: O.acct }); } }

  function oPulse() {
    var box = $('o2Pulse');
    if (!box) { return; }
    oFeed('mgmtPulse', {}, 500).then(function (d) {
      d = d || {};
      var gbp = function (v) { return '£' + (Number(v) || 0).toFixed(2); };
      var t = function (view, label, val, sub, bad) {
        return '<a href="#' + view + '" style="text-decoration:none;color:inherit">' +
          '<div class="ac-tile' + (bad ? ' bad' : '') + '"><div class="k">' + label + '</div>' +
          '<div class="v">' + val + '</div>' +
          (sub ? '<div style="font-size:10.5px;color:var(--text-3);font-weight:700;margin-top:3px">' + sub + '</div>' : '') +
          '</div></a>';
      };
      box.innerHTML = '<div class="ac-tiles">' +
        t('ordersBoard', 'Orders today', d.orders_today, gbp(d.revenue_today) + ' revenue') +
        t('ordersBoard', 'Overdue dispatch', d.overdue, d.awaiting + ' open orders', Number(d.overdue) > 0) +
        t('adsCentre', 'Ad spend today', gbp(d.ad_spend_today), d.ad_sold_today + ' sold via ads') +
        t('adsCentre', 'Wasting £3+ today', d.waste_n, 'no order yet', Number(d.waste_n) > 0) +
        t('trafficAccounts', 'Impressions · ' + (d.traffic_date ? esc(String(d.traffic_date).slice(5)) : 'latest'), (Number(d.impressions_today) >= 10000 ? (d.impressions_today / 1000).toFixed(1) + 'k' : d.impressions_today), d.views_today + ' listing views · eBay trails a day') +
        t('adtoolItemCampaigns', 'Campaign gaps', (Number(d.uncampaigned) || 0) + ' / ' + (Number(d.duplicates) || 0), 'no campaign / duplicated', Number(d.duplicates) > 0) +
        t('mgmtDesk', 'Letters · 48h', d.letters_open,
          Number(d.letters_backlog) > Number(d.letters_open)
            ? Number(d.letters_backlog).toLocaleString('en-GB') + ' unread in total'
            : 'the Engine’s own bells', Number(d.letters_open) > 0) +
        t('activeListings', 'All Account Listings', d.active_listings, 'all accounts') +
      '</div>';
    }).catch(function (e) {
      box.innerHTML = '<div class="empty">The pulse could not load: ' + esc(e.message) + '</div>';
    });
  }
})();

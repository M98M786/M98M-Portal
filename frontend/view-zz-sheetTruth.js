/* view-zz-sheetTruth.js — 2 Sept, the owner's law: EVERY money number follows the Sales
 * Analysis sheets' own columns. VAT breakdown — the sheet's five VAT columns per account,
 * S = C − G − J − M − Q. Source: pageMetrics.MONEY_BY_ACCOUNT (the D1 mirror of the books).
 * Sales analysis left this file on 2 Jan 2027: view-zz-salesBoard.js. */
(function () {
  'use strict';

  VIEW_CSS.push(
    '.sx-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:14px;background:var(--panel);border:1px solid var(--gold-line);border-radius:12px;padding:9px 11px}' +
    '.sx-bar .minibtn.on{border-color:var(--gold);color:var(--gold)}' +
    '.sx-bar input[type=date]{padding:6px 9px;border-radius:8px;border:1px solid var(--gold-line);background:var(--panel-2);color:var(--text);font:inherit;font-size:11.5px}' +
    '.sx-tbl{width:100%;border-collapse:collapse;font-size:12.5px;min-width:720px}' +
    '.sx-tbl th{font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);text-align:right;padding:8px 10px;border-bottom:1px solid var(--gold-line);font-weight:800;white-space:nowrap}' +
    '.sx-tbl th:first-child{text-align:left}' +
    '.sx-tbl td{padding:7px 10px;border-bottom:1px solid var(--gold-line);text-align:right;font-variant-numeric:tabular-nums}' +
    '.sx-tbl td:first-child{text-align:left;font-weight:700}' +
    '.sx-tbl tr.tot td{font-weight:800;border-top:2px solid var(--gold-line-hi)}' +
    '.sx-note{font-size:11px;color:var(--text-3);font-weight:600;margin-top:8px}'
  );

  function sxGBP(v) { var n = Number(v) || 0; return (n < 0 ? '−£' + Math.abs(n).toFixed(2) : '£' + n.toFixed(2)); }

  /* ————— PKT range presets ————— */
  function sxD(off) { return pkDayStr(off); }
  function sxShift(pk, days) {
    var t = new Date(pk + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + days);
    return t.toISOString().slice(0, 10);
  }
  function sxRanges() {
    var today = sxD(0);
    var dow = (new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7;   // Mon=0
    var thisMon = sxShift(today, -dow);
    var monthStart = today.slice(0, 8) + '01';
    var lastMonthEnd = sxShift(monthStart, -1);
    var lastMonthStart = lastMonthEnd.slice(0, 8) + '01';
    /* 3 Sept (owner): NO "Today" in Sales Analysis — today's book is not written, so yesterday
       is the newest day. Ranges end at yesterday, never today. */
    var yday = sxD(-1);
    return {
      yday: { label: 'Yesterday', from: yday, to: yday },
      d7: { label: '7 days', from: sxD(-7), to: yday },
      d30: { label: '30 days', from: sxD(-30), to: yday },
      d60: { label: '60 days', from: sxD(-60), to: yday },
      tw: { label: 'This week', from: thisMon, to: yday },
      lw: { label: 'Last week', from: sxShift(thisMon, -7), to: sxShift(thisMon, -1) },
      tm: { label: 'This month', from: (monthStart <= yday ? monthStart : yday), to: yday },
      lm: { label: 'Last month', from: lastMonthStart, to: lastMonthEnd },
    };
  }
  function sxBarHtml(idp, cur) {
    var R = sxRanges();
    return '<div class="sx-bar">' + Object.keys(R).map(function (k) {
      return '<button class="minibtn' + (cur === k ? ' on' : '') + '" data-' + idp + '-r="' + k + '">' + R[k].label + '</button>';
    }).join('') +
      '<span style="margin-left:auto;display:flex;gap:6px;align-items:center;flex-wrap:wrap">' +
      '<input type="date" id="' + idp + 'From"><span style="color:var(--text-3);font-size:11px;font-weight:700">to</span><input type="date" id="' + idp + 'To">' +
      '<button class="minibtn" id="' + idp + 'Apply">Apply</button></span></div>';
  }
  function sxWireBar(idp, onRange) {
    document.querySelectorAll('[data-' + idp + '-r]').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('[data-' + idp + '-r]').forEach(function (x) { x.classList.remove('on'); });
        this.classList.add('on');
        var R = sxRanges()[this.getAttribute('data-' + idp + '-r')];
        onRange(R.from, R.to, this.getAttribute('data-' + idp + '-r'));
      };
    });
    var ap = $(idp + 'Apply');
    if (ap) {
      ap.onclick = function () {
        var f = ($(idp + 'From') || {}).value, t = ($(idp + 'To') || {}).value;
        if (!f || !t) { toast('Pick both dates first.'); return; }
        if (f > t) { var x = f; f = t; t = x; }
        document.querySelectorAll('[data-' + idp + '-r]').forEach(function (b2) { b2.classList.remove('on'); });
        onRange(f, t, 'custom');
      };
    }
  }

  function sxMergeDays(byA, acct) {
    var m = {};
    Object.keys(byA || {}).forEach(function (a) {
      if (acct && a !== acct) { return; }
      (byA[a].days || []).forEach(function (r) {
        var b = (m[r.day] = m[r.day] || { day: r.day, sold: 0, actual: 0, ap: 0, vat: 0, ads: 0, ret: 0, ali: 0, rows: 0 });
        b.sold += r.sold; b.actual += r.actual; b.ap += (r.actual_after_returns || 0); b.vat += r.vat;
        b.ads += (r.ads || 0); b.ret += (r.returns || 0); b.ali += (r.ali || 0); b.rows += r.rows;
      });
    });
    return Object.keys(m).sort().map(function (k) { return m[k]; });
  }

  /* 3 Sept (owner: "graphs of sales analysis all fucked up") — the charts used to draw only
     BOOK-WRITTEN days, so the newest days collapsed to nothing while the tiles showed live
     figures. This merges the register's blended per-day series instead: filled days are the
     books; unfilled days carry the eBay-API figure through the books' own ratios and are drawn
     hatched, labeled live. */
  function sxMergeDaysUp(metrics, acct) {
    var series = metrics && metrics.DAYS_UPTODATE && metrics.DAYS_UPTODATE.value;
    if (!series || !series.length) { return sxMergeDays((metrics.MONEY_BY_ACCOUNT || {}).value || {}, acct); }
    var m = {};
    series.forEach(function (r) {
      if (acct && r.account !== acct) { return; }
      var b = (m[r.day] = m[r.day] || { day: r.day, sold: 0, ap: 0, actual: 0, vat: 0, ads: 0, ret: 0, ali: 0, rows: 0, live: false });
      b.sold += (r.sold || 0); b.ap += (r.actual || 0); b.actual += (r.actual || 0); b.vat += (r.vat || 0);
      b.ads += (r.ads || 0); b.ret += (r.returns || 0); b.ali += (r.ali || 0); b.rows += (r.rows || 0);
      if (r.src === 'live') { b.live = true; }
    });
    return Object.keys(m).sort().map(function (k) { return m[k]; });
  }

  function sxCoverageNote(d, from, to) {
    var cov = (d.metrics.ROWS_COVERAGE.value || {});
    var days = sxMergeDaysUp(d.metrics, VX.acct);
    var span = Math.round((new Date(to + 'T12:00:00Z') - new Date(from + 'T12:00:00Z')) / 86400000) + 1;
    return '<p class="sx-note">' + days.length + ' of ' + span + ' day(s) in this range have book rows (' + (cov.rows || 0) + ' rows · ' + (cov.orders || 0) + ' eBay orders in the same window). ' +
      'A missing day means its tab has no rows yet — staff write the day tabs during shifts; nothing is invented. ' + mChip(d.metrics.SOLD_SHEET) + '</p>';
  }

  /* ————————————— VAT BREAKDOWN ————————————— */
  var VX = { key: 'tm', from: sxD(0).slice(0, 8) + '01', to: sxD(0), acct: '' };

  function vxLoad() {
    var body = $('vxBody');
    if (!body) { return; }
    body.innerHTML = '<div class="spinner"></div>';
    truthPage({ from: VX.from, to: VX.to }).then(function (d) {
      if (!$('vxBody')) { return; }
      var byA = d.metrics.MONEY_BY_ACCOUNT.value || {};
      var accts = Object.keys(byA).sort();
      var T2 = { sold: 0, sale: 0, fvf: 0, ali: 0, pri: 0, gen: 0, vat: 0 };
      var rows = '';
      accts.forEach(function (a) {
        if (VX.acct && a !== VX.acct) { return; }
        var b = byA[a], p = b.vat_parts || {};
        T2.sold += b.sold; T2.sale += (p.sale || 0); T2.fvf += (p.fvf || 0); T2.ali += (p.ali || 0); T2.pri += (p.pri20 || 0); T2.gen += (p.gen20 || 0); T2.vat += b.vat;
        rows += '<tr><td>' + esc(a) + '</td><td>' + sxGBP(b.sold) + '</td><td>' + sxGBP(p.sale) + '</td><td>' + sxGBP(p.fvf) + '</td><td>' + sxGBP(p.ali) + '</td><td>' + sxGBP(p.pri20) + '</td><td>' + sxGBP(p.gen20) + '</td><td style="font-weight:800;color:var(--gold)">' + sxGBP(b.vat) + '</td></tr>';
      });
      var h = '<div class="card"><div class="hd">VAT to pay — ' + esc(VX.from) + ' → ' + esc(VX.to) +
        '<span class="hint">‘VAT to HMRC’ = Sale HMRC VAT − FVF&amp;Reg VAT − AliExpress VAT − Priority 20% − General −20% — the sheet’s own columns, checked per row every 15 min</span></div>' +
        '<div class="bd"><div class="scroll"><table class="sx-tbl"><thead><tr>' +
        '<th>Account</th><th>Sold</th><th>Sale HMRC VAT</th><th>FVF &amp; Reg VAT paid</th><th>AliExpress VAT paid</th><th>Priority +20%</th><th>General −20%</th><th>VAT to pay</th></tr></thead><tbody>' +
        rows +
        '<tr class="tot"><td>ALL ACCOUNTS</td><td>' + sxGBP(T2.sold) + '</td><td>' + sxGBP(T2.sale) + '</td><td>' + sxGBP(T2.fvf) + '</td><td>' + sxGBP(T2.ali) + '</td><td>' + sxGBP(T2.pri) + '</td><td>' + sxGBP(T2.gen) + '</td><td style="color:var(--gold)">' + sxGBP(T2.vat) + '</td></tr>' +
        '</tbody></table></div>' +
        '<p class="sx-note">Check: ' + sxGBP(T2.sale) + ' − ' + sxGBP(T2.fvf) + ' − ' + sxGBP(T2.ali) + ' − ' + sxGBP(T2.pri) + ' − ' + sxGBP(T2.gen) + ' = ' + sxGBP(T2.sale - T2.fvf - T2.ali - T2.pri - T2.gen) + ' (column sum ' + sxGBP(T2.vat) + ') ' + mChip(d.metrics.VAT_TO_HMRC) + '</p>' +
        '</div></div>';
      h += sxCoverageNote(d, VX.from, VX.to);

      /* per-day VAT table for the range */
      var days = sxMergeDays(byA, VX.acct);
      if (days.length) {
        h += '<div class="card" style="margin-top:14px"><div class="hd">VAT per day</div><div class="bd"><div class="scroll"><table class="sx-tbl" style="min-width:420px"><thead><tr><th>Day</th><th>Sold</th><th>VAT to HMRC</th><th>Rows</th></tr></thead><tbody>' +
          days.slice().reverse().map(function (r) { return '<tr><td>' + esc(r.day) + '</td><td>' + sxGBP(r.sold) + '</td><td>' + sxGBP(r.vat) + '</td><td>' + r.rows + '</td></tr>'; }).join('') +
          '</tbody></table></div></div></div>';
      }
      body.innerHTML = h;
    }).catch(function (e) { body.innerHTML = '<div class="alx-empty">The register did not answer — ' + esc(e.message) + '</div>'; });
  }

  VIEWS.vatBreakdown = {
    label: 'VAT breakdown',
    icon: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h4"/>',
    roles: ['Management', 'Ops Head'],
    order: 9.8,
    render: function () {
      return '<div class="hgroup enter d1"><h1>VAT <span class="goldtext">breakdown</span></h1>' +
        '<span class="sub">the Sales Analysis sheets’ own VAT columns — no portal formula anywhere</span>' +
        '<select class="alx-sel" id="vxAcct" style="margin-left:auto"><option value="">All accounts</option></select></div>' +
        sxBarHtml('vx', VX.key) +
        '<div id="vxBody"><div class="spinner"></div></div>';
    },
    init: function () {
      fillAccountSelect($('vxAcct'), VX.acct, function () { VX.acct = $('vxAcct').value; vxLoad(); });
      sxWireBar('vx', function (f, t, k) { VX.from = f; VX.to = t; VX.key = k; vxLoad(); });
      vxLoad();
    }
  };

  /* dailyReport page retired 7 Dec 2026 (owner) — its numbers live on other screens */
})();

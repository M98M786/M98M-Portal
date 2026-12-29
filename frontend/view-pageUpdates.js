/* view-pageUpdates.js — owner, 29 Dec 2026: "on every page in the portal show an update column, confirm the updates run
 * smoothly, when each last updated, and that every page updates by its own process". Management and Ops Head.
 * The map and the judging are the Engine's (pageUpdates); the same answer feeds the small box above every page (shell, PG). */
(function () {
  'use strict';
  VIEW_CSS.push(
    '.pu-boxes{display:flex;flex-wrap:wrap;gap:9px;margin-bottom:12px}' +
    '.pu-box{padding:9px 14px;border:1px solid var(--gold-line);border-radius:11px;background:var(--panel);color:var(--text-2);font:inherit;font-weight:700;font-size:12.5px;cursor:pointer;display:flex;align-items:center;gap:8px}' +
    '.pu-box b{color:var(--text);font-size:15px;font-variant-numeric:tabular-nums}.pu-box.on{border-color:var(--gold-a);background:rgba(233,169,60,.12);color:var(--text)}' +
    '.pu-tbl{width:100%;border-collapse:collapse;font-size:12.5px;min-width:760px}' +
    '.pu-tbl th{font-size:11px;color:var(--text-3);text-align:left;padding:9px 10px;border-bottom:1px solid var(--gold-line);font-weight:800;white-space:nowrap}' +
    '.pu-tbl td{padding:9px 10px;border-bottom:1px solid var(--gold-line);vertical-align:top}.pu-tbl td.t{white-space:nowrap;font-variant-numeric:tabular-nums;font-weight:700}' +
    '.pu-tbl tr.r{cursor:pointer}.pu-tbl tr.r:hover td{background:rgba(120,132,152,.08)}.pu-tbl tr.d td{background:var(--panel);padding:4px 16px 10px}' +
    '.pu-tbl a{color:var(--text);font-weight:800}.pu-st{display:inline-flex;align-items:center;gap:7px;font-weight:700}.pu-f{color:var(--text-3)}'
  );
  var ORDER = ['Management', 'Orders', 'Listings', 'Hunting', 'Customer Service', 'Advertising', 'My desk', 'Library', 'Extras'];
  var KINDS = [['all', 'All pages'], ['ok', 'On time'], ['live', 'Read on opening'], ['bad', 'Late'], ['wait', 'First reading awaited']];
  var S = { kind: 'all', dept: '', open: {} };

  function kindOf(p) { return p.st === 'part' || p.st === 'late' ? 'bad' : p.st; }
  /* the pages a person can reach: off the sidebar or folded into another page is left out */
  function list(d) {
    return Object.keys(d.pages).filter(function (k) { return VIEWS[k] && !d.pages[k].x; }).map(function (k) {
      return { k: k, label: String(VIEWS[k].label || k).replace(/\s*\(ads\)\s*$/, ''), p: d.pages[k] };
    }).sort(function (a, b) { return ORDER.indexOf(a.p.d) - ORDER.indexOf(b.p.d); });
  }
  function paint() {
    var box = $('puBody'), d = PG.d; if (!box || !d) { return; }
    var all = list(d), n = { all: all.length, ok: 0, live: 0, bad: 0, wait: 0 };
    all.forEach(function (r) { n[kindOf(r.p)]++; });
    var depts = ORDER.filter(function (x) { return all.some(function (r) { return r.p.d === x; }); });
    var rows = all.filter(function (r) { return (S.kind === 'all' || kindOf(r.p) === S.kind) && (!S.dept || r.p.d === S.dept); });
    var h = '<div class="pu-boxes">' + KINDS.filter(function (x) { return x[0] !== 'wait' || n.wait; }).map(function (x) {
      return '<button type="button" class="pu-box' + (S.kind === x[0] ? ' on' : '') + '" data-pu-kind="' + x[0] + '">' + x[1] + ' <b>' + n[x[0]] + '</b></button>';
    }).join('') + '</div><div class="pu-boxes">' + [''].concat(depts).map(function (x) {
      return '<button type="button" class="pu-box' + (S.dept === x ? ' on' : '') + '" data-pu-dept="' + esc(x) + '">' + esc(x || 'Every department') + '</button>';
    }).join('') + '</div>';
    h += '<div class="card"><div class="bd"><div class="scroll"><table class="pu-tbl"><thead><tr><th>Page</th><th>Department</th><th>Last update (UK)</th><th>Updates</th><th>Status</th><th>What updates it</th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (r) {
        var p = r.p, live = p.st === 'live';
        return '<tr class="r" data-pu-row="' + r.k + '"><td><a href="#' + r.k + '">' + esc(r.label) + '</a></td><td>' + esc(p.d) + '</td><td class="t">' + (live ? 'When opened' : esc(pgWhen(p.at) || '\u2014')) + '</td><td style="white-space:nowrap">' + (live ? 'every opening' : esc(pgEvery(p.every))) + '</td>' +
          '<td><span class="pu-st"><i class="pg-dot pg-' + p.st + '"></i>' + esc(pgPageState(p, d.feeds)) + '</span></td><td class="pu-f">' + (live ? 'Saved records' : esc(p.f.map(function (k) { return d.feeds[k].n; }).join(' \u00b7 '))) + '</td></tr>' +
          (S.open[r.k] ? '<tr class="d"><td colspan="6">' + pgFeedRows(p, d.feeds) + '</td></tr>' : '');
      }).join('') : '<tr><td colspan="6">No page is in this state.</td></tr>') + '</tbody></table></div></div></div>';
    box.innerHTML = h;
    var st = $('puStamp'); if (st) { st.textContent = 'checked ' + pgWhen(PG.at) + ' \u00b7 checks itself every minute'; }
    box.querySelectorAll('[data-pu-kind]').forEach(function (b) { b.onclick = function () { S.kind = b.getAttribute('data-pu-kind'); paint(); }; });
    box.querySelectorAll('[data-pu-dept]').forEach(function (b) { b.onclick = function () { S.dept = b.getAttribute('data-pu-dept'); paint(); }; });
    box.querySelectorAll('[data-pu-row]').forEach(function (b) {
      b.onclick = function (e) { if (e.target.closest('a')) { return; } var k = b.getAttribute('data-pu-row'); S.open[k] = !S.open[k]; paint(); };
    });
  }

  VIEWS.pageUpdates = {
    label: 'Page updates',
    icon: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/><path d="M12 7v5l3 2"/>',
    roles: ['Management', 'Ops Head'],
    order: 10.4,
    render: function () {
      return '<div class="hgroup enter d1"><h1>Page <span class="goldtext">updates</span></h1><span class="sub" id="puStamp">reading every page\u2019s last update</span>' +
        '<button class="minibtn" id="puRefresh" style="margin-left:auto">Check now</button></div>' +
        '<details class="card" style="margin-bottom:14px"><summary style="padding:12px 16px;cursor:pointer;font-weight:800">Rules of this page</summary><div class="bd"><ul style="margin:0;padding-left:18px;line-height:1.7">' +
        '<li><b>Last update</b> is the last time the page\u2019s main feed finished, in UK time. Press a row for every feed behind that page.</li>' +
        '<li><b>On time</b>: every feed of the page kept its own rhythm. <b>Late</b>: a feed missed three turns in a row (at least 30 minutes), or a daily one is over 3 hours behind. If only one account is behind, the account is named.</li>' +
        '<li><b>Read on opening</b>: the page has no feed to wait for. It reads its saved records each time it is opened.</li>' +
        '<li>The same box stands above every page, for everybody who can open that page.</li></ul></div></details>' +
        '<div id="puBody"><div class="spinner"></div></div>';
    },
    init: function () {
      var fail = function (e) { var b = $('puBody'); if (b && !PG.d) { b.innerHTML = '<div class="card"><div class="bd">The page updates did not answer: ' + esc(e.message) + '</div></div>'; } };
      PG.onData = paint;
      if (PG.d) { paint(); }
      pgFetch(true).catch(fail);
      var r = $('puRefresh'); if (r) { r.onclick = function () { r.disabled = true; pgFetch(true).then(function () { r.disabled = false; }, function (e) { r.disabled = false; toast('Could not check: ' + e.message); }); }; }
    }
  };
})();

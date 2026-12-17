/* view-refundHistory.js — 17 Dec (owner): the refund history on the main dashboard: which buyer got a partial
 * refund and how much, which buyer got a full refund and how much, and what AliExpress paid back per account.
 * Same basis as the Sales Analysis books: the exact money eBay took, on the day the order was placed, cancelled
 * orders left out. by:'refund' reads it by the day eBay paid the refund instead (Business overview, whose range is the
 * last few days). One block, mounted by the Sales analysis page and by Business overview.
 * Backend: refundLedger (engine). No staff name, email or account name lives in this public file. */
(function () {
  'use strict';

  VIEW_CSS.push(
    '.rfh-tiles{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin-bottom:12px}' +
    '.rfh-t{border:1px solid var(--gold-line);border-radius:12px;padding:12px 14px;background:var(--panel-2)}' +
    '.rfh-t .k{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800}' +
    '.rfh-t b{display:block;font-size:21px;font-weight:800;margin-top:4px;font-variant-numeric:tabular-nums}' +
    '.rfh-t .s{font-size:11px;color:var(--text-3);font-weight:700;margin-top:2px}' +
    '.rfh-t.bad b{color:var(--bad)}.rfh-t.ok b{color:var(--ok)}' +
    '.rfh-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:14px 0 8px}' +
    '.rfh-chip{border:1px solid var(--gold-line);background:var(--panel);color:var(--text-2);border-radius:99px;padding:5px 12px;font:inherit;font-size:12px;font-weight:800;cursor:pointer}' +
    '.rfh-chip.on{border-color:var(--gold-a);color:var(--gold-a)}' +
    '.rfh-tbl{width:100%;border-collapse:collapse;font-size:12.5px;min-width:820px}' +
    '.rfh-tbl.rfh-slim{min-width:560px}' +
    '.rfh-tbl th{font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);text-align:left;padding:8px 10px;border-bottom:1px solid var(--gold-line);font-weight:800;white-space:nowrap}' +
    '.rfh-tbl td{padding:8px 10px;border-bottom:1px solid var(--gold-line);font-variant-numeric:tabular-nums;vertical-align:top}' +
    '.rfh-tbl .n{text-align:right;white-space:nowrap}' +
    '.rfh-tbl .d{white-space:nowrap}' +
    '.rfh-tbl .sub{font-size:11px;color:var(--text-3);font-weight:600;margin-top:2px}' +
    '.rfh-tbl tr.tot td{font-weight:800;border-top:2px solid var(--gold-line-hi)}' +
    '.rfh-k{font-size:10px;font-weight:800;padding:2px 9px;border-radius:7px;border:1px solid var(--gold-line);white-space:nowrap}' +
    '.rfh-k.full{color:var(--bad)}.rfh-k.partial{color:var(--warn)}.rfh-k.yes{color:var(--ok)}.rfh-k.no{color:var(--warn)}' +
    '.rfh-more{margin-top:10px}' +
    '.rfh-empty{padding:14px 4px;color:var(--text-3);font-weight:600;font-size:13px}'
  );

  function m(v) { var n = Number(v) || 0; return (n < 0 ? '-£' : '£') + Math.abs(n).toFixed(2); }
  function s(v) { return esc(String(v == null ? '' : v)); }
  function day(v) {
    var p = String(v || '').split('-'); if (p.length !== 3) { return '—'; }
    return Number(p[2]) + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(p[1]) - 1] + ' ' + p[0];
  }
  function n1(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  function list(st) {
    var rows = (st.d.rows || []).filter(function (r) { return st.kind === 'all' || r.kind === st.kind; });
    if (!rows.length) { return '<div class="rfh-empty">No ' + (st.kind === 'all' ? '' : st.kind + ' ') + 'refunds ' + (st.d.by === 'refund' ? 'paid in these dates.' : 'for orders placed in these dates.') + '</div>'; }
    var show = st.all ? rows : rows.slice(0, 25);
    return '<div class="scroll"><table class="rfh-tbl"><thead><tr><th>Buyer</th><th>Refund</th><th class="n">Refunded</th><th class="n">Sold for</th><th>Product</th><th>Account</th><th>Ordered</th><th>Refunded on</th></tr></thead><tbody>' +
      show.map(function (r) {
        return '<tr><td><b>' + (r.buyer ? s(r.buyer) : '—') + '</b><div class="sub">' + s(r.order_id) + '</div></td>' +
          '<td><span class="rfh-k ' + (r.kind === 'full' ? 'full' : 'partial') + '">' + (r.kind === 'full' ? 'Full' : 'Partial') + '</span></td>' +
          '<td class="n"><b>' + m(r.refunded) + '</b></td><td class="n">' + m(r.sold) + '</td>' +
          '<td>' + s(r.title || 'Item ' + r.item_id) + '</td><td class="d">' + s(r.account) + '</td><td class="d">' + day(r.ordered) + '</td><td class="d">' + day(r.refunded_on) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      (rows.length > show.length ? '<button class="minibtn rfh-more" data-rfh-all="1">Show all ' + rows.length + '</button>' : '');
  }

  function paint(el, st) {
    var d = st.d, A = d.accounts || [];
    var h = '<div class="rfh-tiles">' +
      '<div class="rfh-t bad"><span class="k">eBay refunds</span><b>' + m(d.total) + '</b><div class="s">' + n1(Number(d.count) || 0, 'order', 'orders') + ', cancellations not counted</div></div>' +
      '<div class="rfh-t"><span class="k">Full refunds</span><b>' + m(d.full) + '</b><div class="s">' + n1(Number(d.full_n) || 0, 'buyer', 'buyers') + '</div></div>' +
      '<div class="rfh-t"><span class="k">Partial refunds</span><b>' + m(d.partial) + '</b><div class="s">' + n1(Number(d.partial_n) || 0, 'buyer', 'buyers') + '</div></div>' +
      '<div class="rfh-t ok"><span class="k">AliExpress paid back</span><b>' + m(d.ali_total) + '</b><div class="s">added to profit</div></div></div>';
    if (A.length > 1) {
      var t = { f: 0, p: 0, x: 0, a: 0 };
      h += '<div class="scroll"><table class="rfh-tbl rfh-slim"><thead><tr><th>Account</th><th class="n">Full refunds</th><th class="n">Partial refunds</th><th class="n">Total refunded</th><th class="n">AliExpress paid back</th></tr></thead><tbody>' +
        A.map(function (a) { t.f += a.full; t.p += a.partial; t.x += a.total; t.a += a.ali;
          return '<tr><td><b>' + s(a.account) + '</b></td><td class="n">' + m(a.full) + '<div class="sub">' + a.full_n + '</div></td><td class="n">' + m(a.partial) + '<div class="sub">' + a.partial_n + '</div></td><td class="n"><b>' + m(a.total) + '</b></td><td class="n">' + m(a.ali) + '</td></tr>'; }).join('') +
        '<tr class="tot"><td>All accounts</td><td class="n">' + m(t.f) + '</td><td class="n">' + m(t.p) + '</td><td class="n">' + m(t.x) + '</td><td class="n">' + m(t.a) + '</td></tr></tbody></table></div>';
    }
    h += '<div class="rfh-bar">' + [['all', 'All refunds'], ['full', 'Full'], ['partial', 'Partial']].map(function (k) {
      return '<button class="rfh-chip' + (st.kind === k[0] ? ' on' : '') + '" data-rfh-kind="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>' + list(st);
    var ali = d.ali || [];
    if (ali.length) {
      h += '<div class="rfh-bar"><b>AliExpress refunds received</b></div><div class="scroll"><table class="rfh-tbl"><thead><tr><th>Account</th><th>eBay order</th><th>AliExpress order</th><th class="n">Paid back</th><th>Product</th><th>Order day</th><th>Added to profit</th></tr></thead><tbody>' +
        ali.map(function (x) { return '<tr><td><b>' + s(x.account) + '</b></td><td class="d">' + (x.ebay_order ? s(x.ebay_order) : '—') + '</td><td class="d">' + (x.ali_order ? s(x.ali_order) : '—') + '</td><td class="n"><b>' + m(x.amount) + '</b></td><td>' + s(x.title) + '</td><td class="d">' + day(x.day) + '</td><td><span class="rfh-k ' + (x.ok ? 'yes' : 'no') + '">' + (x.ok ? 'Yes' : 'No') + '</span>' + (x.ok ? '' : '<div class="sub">' + s(x.why) + '</div>') + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
    }
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-rfh-kind]'), function (b) { b.onclick = function () { st.kind = b.getAttribute('data-rfh-kind'); st.all = false; paint(el, st); }; });
    var more = el.querySelector('[data-rfh-all]'); if (more) { more.onclick = function () { st.all = true; paint(el, st); }; }
  }

  window.M98M_REFUND_HISTORY = {
    mount: function (el, o) {
      if (!el) { return; }
      var seq = (el._rfhSeq = (el._rfhSeq || 0) + 1);
      el.innerHTML = '<div class="spinner"></div>';
      api('refundLedger', { from: o.from, to: o.to, account: o.account || '', by: o.by || 'order' }).then(function (d) {
        if (el._rfhSeq !== seq || !document.body.contains(el)) { return; }
        paint(el, { d: d || {}, kind: 'all', all: false });
      }).catch(function (e) {
        if (el._rfhSeq !== seq) { return; }
        el.innerHTML = '<div class="rfh-empty">The refund history could not load: ' + s(e && e.message) + ' <button class="minibtn">Try again</button></div>';
        el.querySelector('button').onclick = function () { window.M98M_REFUND_HISTORY.mount(el, o); };
      });
    }
  };
})();

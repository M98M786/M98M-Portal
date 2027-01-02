/* view-itemRisk.js — Product Returns (owner, 2 Jan 2027: "modern, with graphs, easier to act on, and remove the red background"). Three boards of one
 * kind, drawn by view-returnsBoard.js (window.RETB) with the words of view-returnsMore.js (window.RETV): what came back, what did not arrive, and
 * what got its tracking number late. Six titles became three the same day: "Every return" and "Refund rate" are parts of Returns now, and the
 * "2-day marks" are in Late tracking. */
(function () {
  /* the plain table of several other pages (Hunting, Feedback) */
  VIEW_CSS.push(
    '.ir-tbl{width:100%;border-collapse:collapse;font-size:12.5px;min-width:820px}' +
    '.ir-tbl th{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);text-align:right;padding:8px 12px;border-bottom:1px solid var(--gold-line);font-weight:800;white-space:nowrap}' +
    '.ir-tbl th:first-child{text-align:left}' +
    '.ir-tbl td{padding:8px 12px;border-bottom:1px solid var(--gold-line);text-align:right;font-variant-numeric:tabular-nums}' +
    '.ir-tbl td:first-child{text-align:left}' +
    '.ir-alert{border:1px solid var(--gold-line-hi);border-radius:12px;background:var(--panel-2);padding:12px 14px;margin-bottom:14px;font-size:12.5px}' +
    '.ir-hot td:first-child{box-shadow:inset 3px 0 0 var(--gold-b)}'
  );
  var TABS = [['', 'Returns'], ['lost', 'Not received'], ['late', 'Late tracking']], tab = '';
  VIEWS.itemRisk = {
    /* 26 Nov (owner): "first change the name to Product Returns" */
    label: 'Product Returns',
    order: 8.5,
    roles: ['Management', 'Ops Head', 'CS', 'Team Lead', 'Product Hunter', 'Order Processor'],
    icon: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    prefetch: function () { return api('returnsBoard', {}); },
    render: function () {
      return '<div class="hgroup enter d1"><h1>Product <span class="goldtext">Returns</span></h1>' +
        '<span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">' +
        TABS.map(function (t) { return '<button type="button" class="minibtn' + (tab === t[0] ? ' on' : '') + '" aria-pressed="' + (tab === t[0]) + '" data-ir-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') +
        '<button type="button" class="minibtn" id="irRefresh">Refresh</button></span></div>' +
        '<div class="enter d2" id="irBoard"><div class="spinner"></div></div>';
    },
    init: function () {
      var show = function (fresh) { window.RETB.load($('irBoard'), fresh === true, tab); };
      document.querySelectorAll('[data-ir-t]').forEach(function (b) {
        b.onclick = function () {
          tab = this.getAttribute('data-ir-t');
          document.querySelectorAll('[data-ir-t]').forEach(function (x) { var on = x.getAttribute('data-ir-t') === tab; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
          show();
        };
      });
      var rf = $('irRefresh'); if (rf) { rf.onclick = function () { show(true); }; }
      show();
    }
  };
})();

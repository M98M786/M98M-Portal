/* view-aa-marketBox.js — 27 Dec 2026 (owner: "Decision brief, The market, Demand Insights, Life cycle,
 * competition and room: all of it under the listing on one click. Make it a drop-down box, take the search box
 * away, make it automatic. For a live listing: take our listing, catch its best competitor, take that listing's
 * history for the demand and the Terapeak data, so a solid decision can be made. On Product history, All account
 * listings and the Ads command centre too").
 * ONE box, shared by every page that shows a live listing. Nothing is typed: opening the box is the whole request.
 * The Engine (mkMarket) finds the best competitor of OUR listing (the same product sold by somebody else on eBay UK,
 * the one that has sold the most), and the brief is the Product Hunt page's own (window.HB_PANE in view-hunting.js),
 * worked on that competitor: their price, their purchase history, Terapeak for the keyword, our cost, our price.
 * Loads first (aa-) so every page can call it.
 *   MKT_BOX.btn(itemId)            the small "Market data" click box for a row or a header. That is all a page needs:
 *                                  with no host of its own on the page, the box opens in a row of its own right under
 *                                  the table row the button sits in (or under the button's own block outside a table)
 *   MKT_BOX.host(itemId)           a place of the page's own choosing for the box to open into (hidden until opened)
 *   MKT_BOX.row(itemId, colspan)   the same, as a table row to put under the listing's row
 *   MKT_BOX.sync(rootEl)           call after a page repaints: boxes a person opened are drawn again as they stood
 * A box a person opened stays open through the page's own refreshes; what it showed is kept and not asked again.
 * Engine: mkMarket. */
(function () {
  'use strict';

  VIEW_CSS.push(
    '.mkb-btn{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:8px;border:1px solid var(--gold-line);background:transparent;color:var(--text-2);font-weight:800;font-size:11px;cursor:pointer;white-space:nowrap;line-height:1.3}' +
    '.mkb-btn:hover{color:var(--text);border-color:var(--gold-a)}.mkb-btn i{font-style:normal;font-size:9px;transition:transform .15s}' +
    '.mkb-btn.on{color:var(--gold-a);border-color:var(--gold-a);background:rgba(212,175,55,.12)}.mkb-btn.on i{transform:rotate(180deg)}' +
    '.mkb-host{display:none;min-width:0;text-align:left;white-space:normal}.mkb-host.on{display:block;border:1px solid var(--gold-line);border-radius:14px;padding:12px 14px;margin:8px 0 10px;background:var(--panel)}' +
    'tr.mkb-tr>td{padding:0 8px !important;border:0 !important;background:transparent !important}' +
    /* 28 Dec 2026, night (owner: "the data turns yellowish; show it in the normal screen colour"): All Account Listings
       colours the row under the pointer (its own row rule, on the row itself), and the box is a row of that table, so
       the whole box went yellow whenever the pointer was on it. The box's row takes no row colour from any page. */
    'tr.mkb-tr,tr.mkb-tr:hover{background:transparent !important;box-shadow:none !important}' +
    '.mkb-comp{display:flex;gap:12px;align-items:flex-start;min-width:0}' +
    '.mkb-img{flex:0 0 64px;width:64px;height:64px;border-radius:10px;overflow:hidden;border:1px solid var(--gold-line);background:rgba(127,127,127,.08);display:block}.mkb-img img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.mkb-ci{min-width:0;flex:1 1 auto}' +
    '.mkb-k{font-size:11px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:var(--gold-a)}.mkb-k span{letter-spacing:0;text-transform:none;font-weight:600;color:var(--text-3)}' +
    '.mkb-t{display:block;margin:3px 0 5px;font-weight:700;font-size:13px;color:var(--text);text-decoration:none;overflow-wrap:anywhere}.mkb-t:hover{text-decoration:underline}' +
    '.mkb-facts{display:flex;flex-wrap:wrap;gap:6px}.mkb-facts span{font-size:11.5px;color:var(--text-2);border:1px solid rgba(127,127,127,.28);border-radius:8px;padding:3px 8px}.mkb-facts b{color:var(--text)}' +
    '.mkb-others{margin-top:9px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.mkb-others>em{font-style:normal;font-size:11px;color:var(--text-3);font-weight:700;margin-right:2px}' +
    '.mkb-o{font-size:11px;border:1px solid rgba(127,127,127,.3);border-radius:8px;padding:3px 8px;color:var(--text-2);cursor:pointer;background:transparent;font-weight:700}.mkb-o:hover{border-color:var(--gold-a);color:var(--text)}' +
    '.mkb-foot{margin-top:8px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:11px;color:var(--text-3);font-weight:600}' +
    '.mkb-foot details{flex:1 1 100%}.mkb-foot summary{cursor:pointer;color:var(--text-2);font-weight:700;list-style:none}.mkb-foot summary::-webkit-details-marker{display:none}.mkb-foot details>div{margin-top:5px;line-height:1.5;color:var(--text-2)}' +
    '.mkb-msg{font-size:11.5px;color:var(--text-2);font-weight:600;line-height:1.5}.mkb-msg>div{margin:8px 0 0}.mkb-msg .w{color:var(--warn)}' +
    '.mkb-msg .spinner{width:15px;height:15px;display:inline-block;vertical-align:middle;margin-right:8px}' +
    '.mkb-brief{margin-top:10px;min-width:0}'
  );

  var S = {};                       /* one state a listing: kept while the portal is open, so a repaint loses nothing */
  var WAIT_MS = 300000;             /* more of a brief (Terapeak, the purchase history) is waited for over five minutes */

  function idOf(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }
  function st(id) { return S[id] || (S[id] = { open: false, ans: null, err: '', loading: false, until: 0, seq: 0, t: null, period: 'r90', col: '', pct: 5, at: 0 }); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function money(v) { var n = Number(v); return isFinite(n) ? '\u00a3' + n.toFixed(2) : ''; }
  function num(v) { var n = Number(v) || 0; return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function ago(iso) {
    var t = Date.parse(iso || ''); if (!t) { return ''; }
    var d = Math.floor((Date.now() - t) / 86400000);
    return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago';
  }
  function waiting(d) { return !!(d && window.HB_PANE && typeof window.HB_PANE.waiting === 'function' && window.HB_PANE.waiting(d)); }

  function compHtml(ans) {
    var c = ans.comp, h = '';
    if (c) {
      var url = c.url || ('https://www.ebay.co.uk/itm/' + idOf(c.id));
      h += '<div class="mkb-comp">' +
        '<a class="mkb-img" href="' + esc(url) + '" target="_blank" rel="noopener">' + (c.image ? '<img src="' + esc(c.image) + '" alt="" loading="lazy">' : '') + '</a>' +
        '<div class="mkb-ci"><div class="mkb-k">' + (c.how === 'terapeak' ? 'Closest best seller for the keyword, from Terapeak <span>\u00b7 not confirmed as the same product: ' + (ans.unsearched ? (ans.queued ? 'eBay is searched for it tonight' : 'eBay has not been searched for it yet') : 'eBay UK was searched and nobody sells it under a matching title or photograph') + '</span>'
          : c.how === 'photo' ? 'Best competitor of this listing <span>\u00b7 the same product by its photograph, sold by somebody else on eBay UK</span>'
          : c.how === 'words' ? 'Closest seller found <span>\u00b7 its title shares ' + esc(c.sim) + '% of our words and its photograph is not ours: check it is the same product</span>'
          : 'Best competitor of this listing <span>\u00b7 the same product, sold by somebody else on eBay UK</span>') + '</div>' +
        '<a class="mkb-t" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(c.title || ('item ' + c.id)) + '</a>' +
        '<div class="mkb-facts">' +
          '<span><b>' + money(c.price) + '</b>' + (Number(c.ship) > 0 ? ' + ' + money(c.ship) + ' delivery' : ' \u00b7 free delivery') + '</span>' +
          '<span><b>' + num(c.sold) + '</b> sold</span>' +
          (c.seller ? '<span>seller <b>' + esc(c.seller) + '</b></span>' : '') +
          (c.how === 'photo' ? '<span><b>same photograph</b></span>' : c.sim ? '<span>' + (c.how === 'words' || c.how === 'terapeak' ? 'words shared' : 'title match') + ' <b>' + esc(c.sim) + '%</b></span>' : '') +
          '<span>our price <b>' + money(ans.ours && ans.ours.price) + '</b></span>' +
          (ans.total ? '<span><b>' + num(ans.total) + '</b> listings for \u201c' + esc(ans.keyword) + '\u201d</span>' : '') +
        '</div></div></div>';
      if ((ans.others || []).length) {
        h += '<div class="mkb-others"><em>Other sellers of this product \u00b7 click one to measure against it instead</em>' + ans.others.map(function (o) {
          return '<button type="button" class="mkb-o" data-mkb-pick="' + esc(idOf(o.id)) + '" data-mkb-of="' + esc(ans.item_id) + '" title="' + esc(o.title || '') + '">' + money(o.price) + ' \u00b7 ' + num(o.sold) + ' sold' + (o.seller ? ' \u00b7 ' + esc(o.seller) : '') + '</button>';
        }).join('') + '</div>';
      }
    } else {
      h += '<div class="mkb-k">No other seller of this same product was found <span>\u00b7 ' + (ans.unsearched ? (ans.queued ? 'eBay is searched for it tonight, after midnight UK' : 'eBay has not been searched for it yet') : 'eBay UK was searched' + (ans.looked ? ' (' + num(ans.looked) + ' listings read' + (ans.photos ? ', ' + num(ans.photos) + ' photographs compared' : '') + ')' : '') + ' and nobody else sells it under a matching title or photograph') + '</span></div>' +
        '<div class="mkb-msg"><div>What follows is the market for the keyword \u201c' + esc(ans.keyword || '') + '\u201d, with our own price (' + money(ans.ours && ans.ours.price) + ').</div></div>';
    }
    h += '<div class="mkb-foot">' + (ans.found_at ? '<span>Competitor ' + (ans.picked_by ? 'chosen by a person' : 'found') + ' ' + esc(ago(ans.found_at)) + '</span>' : '') +
      '<button type="button" class="mkb-o" data-mkb-again="' + esc(ans.item_id) + '">Look for the competitor again</button>' +
      '<details><summary title="click to read">\u24d8 How this box works</summary><div>The portal searches eBay UK for our listing\u2019s own title inside its category, leaves out every listing of our own shops, keeps the listings whose title matches ours, opens the closest ones and takes the one that has sold the most. When nobody words the product our way it searches the product\u2019s own two or three words and compares the photographs: the same photograph is the same product. When eBay cannot be searched (the day\u2019s allowance is used) or nobody is found, the closest best seller Terapeak lists for the keyword stands in, named as such, and the listing is searched after midnight UK. The decision graphs under the brief are worked from this listing\u2019s own price, cost, orders and adverts. Its price, its purchase history and Terapeak\u2019s figures for the main keyword are then put through the Product Hunt page\u2019s decision brief, with our supplier cost and our price. The competitor is looked for again after a week, or when you press \u201cLook for the competitor again\u201d. Terapeak and the purchase history are read by the Terapeak Chrome on the Hafiza account and land here by themselves, usually inside a minute.</div></details></div>';
    return h;
  }

  function draw(id) {
    var s = st(id), ans = s.ans, d = ans && ans.brief;
    all('[data-mkb-btn="' + id + '"]').forEach(function (b) { b.classList.toggle('on', s.open); });
    all('[data-mkb-tr="' + id + '"]').forEach(function (tr) { tr.style.display = s.open ? '' : 'none'; });
    all('[data-mkb-host="' + id + '"]').forEach(function (host) {
      host.classList.toggle('on', s.open);
      if (!s.open) { return; }
      if (!host.firstChild) { host.innerHTML = '<div class="mkb-top"></div><div class="mkb-msg"></div><div class="mkb-brief"></div>'; }
      var top = host.children[0], msg = host.children[1], br = host.children[2], m = '';
      var topHtml = ans ? compHtml(ans) : '';
      if (top.__sig !== topHtml) { top.innerHTML = topHtml; top.__sig = topHtml; }
      if (s.loading && !ans) { m += '<div><span class="spinner"></span>Finding the best competitor of this listing, then reading eBay UK and Terapeak for it. The first reading takes 10 to 30 seconds.</div>'; }
      if (s.err) { m += '<div class="w">' + (ans ? 'The last reading did not arrive (' + esc(s.err) + '). This is the reading before it.' : 'The market data could not be fetched: ' + esc(s.err) + '.') + ' <button type="button" class="mkb-o" data-mkb-retry="' + esc(id) + '">Try again</button></div>'; }
      if (ans && ans.note) { m += '<div class="w">' + esc(ans.note) + '</div>'; }
      if (ans && ans.lane) { m += '<div class="w">' + esc(ans.lane) + '</div>'; }
      if (ans && !d && !ans.note) { m += '<div class="w">The brief could not be worked just now.</div>'; }
      if (d && waiting(d) && s.until > Date.now() && !(ans && ans.lane)) { m += '<div>More of this brief (Terapeak, the purchase history) is on its way and lands here by itself.</div>'; }
      if (d && !(window.HB_PANE && typeof window.HB_PANE.draw === 'function')) { m += '<div class="w">The decision brief cannot be drawn on this screen. Open the listing on the Marketing strategy page of the main portal to see it.</div>'; }
      if (msg.__sig !== m) { msg.innerHTML = m; msg.__sig = m; }
      if (d && window.HB_PANE && typeof window.HB_PANE.draw === 'function') {
        try {
          window.HB_PANE.draw(br, d, { period: s.period, col: s.col,
            onPeriod: function (p) { s.period = p; draw(id); },
            onCol: function (c) { s.col = c; draw(id); },
            onPct: function (n) { s.pct = Number(n) || 5; load(id, {}); } });
        } catch (e) { br.innerHTML = '<div class="mkb-msg"><div class="w">The decision brief could not be drawn. The rest of this page still works.</div></div>'; }
      }
    });
  }

  function load(id, extra) {
    var s = st(id), seq = ++s.seq, p = { item_id: id, sale_pct: s.pct }, k;
    extra = extra || {};
    for (k in extra) { if (Object.prototype.hasOwnProperty.call(extra, k)) { p[k] = extra[k]; } }
    if (!extra.quiet || !s.until) { s.until = Date.now() + WAIT_MS; }
    delete p.quiet;
    clearTimeout(s.t); s.t = null;
    s.loading = true; if (!extra.quiet) { s.err = ''; }
    draw(id);
    api('mkMarket', p).then(function (ans) {
      if (seq !== s.seq) { return; }
      s.loading = false; s.err = ''; s.ans = ans || {}; s.at = Date.now();
    }, function (e) {
      if (seq !== s.seq) { return; }
      s.loading = false; s.err = String((e && e.message) || 'no answer');
    }).then(function () {
      if (seq !== s.seq) { return; }
      draw(id);
      var d = s.ans && s.ans.brief;
      /* the rest of the brief is asked for again by itself, and only while the box is open and on the screen */
      if (s.open && d && waiting(d) && Date.now() < s.until && document.querySelector('[data-mkb-host="' + id + '"]')) {
        s.t = setTimeout(function () { s.t = null; if (s.open && document.querySelector('[data-mkb-host="' + id + '"]')) { load(id, { quiet: 1 }); } },
          (document.hidden || (s.ans && s.ans.lane)) ? 30000 : 6000);
      }
    });
  }

  /* a button with no host on the page gets one: a row under its own table row, or a block under its own block */
  function ensureHost(btn, id) {
    if (!btn || document.querySelector('[data-mkb-host="' + id + '"]')) { return; }
    var tr = btn.closest ? btn.closest('tr') : null, i, n = 0;
    if (tr && tr.parentNode) {
      for (i = 0; i < tr.cells.length; i++) { n += tr.cells[i].colSpan || 1; }
      var row = document.createElement('tr');
      row.className = 'mkb-tr'; row.setAttribute('data-mkb-tr', id);
      row.innerHTML = '<td colspan="' + (n || 1) + '"><div class="mkb-host" data-mkb-host="' + id + '"></div></td>';
      tr.parentNode.insertBefore(row, tr.nextSibling);
      return;
    }
    var at = btn.parentNode, d = document.createElement('div');
    if (!at || !at.parentNode) { return; }
    d.className = 'mkb-host'; d.setAttribute('data-mkb-host', id);
    at.parentNode.insertBefore(d, at.nextSibling);
  }
  function toggle(id, btn) {
    var s = st(id);
    s.open = !s.open;
    if (!s.open) { clearTimeout(s.t); s.t = null; draw(id); return; }
    ensureHost(btn, id);
    draw(id);
    /* what the box showed inside the last ten minutes is shown again as it stood; a brief still on its way is asked for */
    if (!s.ans || Date.now() - s.at > 600000 || (s.ans.brief && waiting(s.ans.brief))) { load(id, s.ans ? { quiet: 1 } : {}); }
  }

  document.addEventListener('click', function (e) {
    var t = e.target, el = t && t.closest ? t.closest('[data-mkb-btn],[data-mkb-pick],[data-mkb-again],[data-mkb-retry]') : null, id;
    if (!el) { return; }
    if (el.hasAttribute('data-mkb-btn')) { e.preventDefault(); e.stopPropagation(); toggle(idOf(el.getAttribute('data-mkb-btn')), el); return; }
    if (el.hasAttribute('data-mkb-pick')) { e.preventDefault(); e.stopPropagation(); id = idOf(el.getAttribute('data-mkb-of')); load(id, { pick: idOf(el.getAttribute('data-mkb-pick')) }); return; }
    if (el.hasAttribute('data-mkb-again')) { e.preventDefault(); e.stopPropagation(); id = idOf(el.getAttribute('data-mkb-again')); st(id).ans = null; load(id, { again: 1 }); return; }
    if (el.hasAttribute('data-mkb-retry')) { e.preventDefault(); e.stopPropagation(); load(idOf(el.getAttribute('data-mkb-retry')), {}); }
  }, true);

  window.MKT_BOX = {
    btn: function (itemId, label) {
      var id = idOf(itemId); if (!id) { return ''; }
      return '<button type="button" class="mkb-btn' + (st(id).open ? ' on' : '') + '" data-mkb-btn="' + id + '" title="The market of this product: its best competitor on eBay UK, that listing\u2019s sales and Terapeak. One click, nothing to type.">' + esc(label || 'Market data') + ' <i>\u25be</i></button>';
    },
    host: function (itemId) { var id = idOf(itemId); return id ? '<div class="mkb-host' + (st(id).open ? ' on' : '') + '" data-mkb-host="' + id + '"></div>' : ''; },
    row: function (itemId, colspan) {
      var id = idOf(itemId); if (!id) { return ''; }
      return '<tr class="mkb-tr" data-mkb-tr="' + id + '"' + (st(id).open ? '' : ' style="display:none"') + '><td colspan="' + (Number(colspan) || 1) + '">' + this.host(id) + '</td></tr>';
    },
    isOpen: function (itemId) { var id = idOf(itemId); return !!(id && S[id] && S[id].open); },
    /* after a page has painted itself again: every box a person had open is drawn into the new elements */
    sync: function (root) {
      var seen = {};
      all('[data-mkb-btn]', root || document).forEach(function (b) {
        var id = idOf(b.getAttribute('data-mkb-btn')), open = !!(id && S[id] && S[id].open);
        b.classList.toggle('on', open);
        if (open) { ensureHost(b, id); }
      });
      all('[data-mkb-host]', root || document).forEach(function (h) {
        var id = idOf(h.getAttribute('data-mkb-host'));
        if (!id || seen[id]) { return; }
        seen[id] = 1;
        if (S[id] && S[id].open) {
          draw(id);
          var s = S[id];
          if (!s.loading && (!s.ans || (s.ans.brief && waiting(s.ans.brief) && Date.now() < s.until && !s.t))) { load(id, s.ans ? { quiet: 1 } : {}); }
        }
      });
    }
  };
})();

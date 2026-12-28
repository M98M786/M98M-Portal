/* view-activeListings.js — V2 second-module req 2/3: the live Active Listings database,
 * served by the ENGINE (D1, ~150ms) with the /exec fallback built into api(). Columns are
 * whatever the server sent AFTER its role stripping — profit and campaign fields simply do not
 * arrive for roles outside the §6 matrix, so this file renders what exists and derives nothing.
 * Source chip per row: API (eBay, refreshed on the 15-minute cron) or SHEET (Sir Hasib / facts
 * from the workbooks). Read-only in this version; Zain's inline campaign edit is Phase C. */
(function () {

  var ALX_ROLES = ['Management', 'Ops Head', 'Team Lead', 'Advertising Manager', 'CS', 'Order Processor', 'Listing Manager'];

  VIEW_CSS.push(
    '.alx-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px}' +
    '.alx-q{min-width:270px;font-weight:600}' +
    '.alx-sel{padding:9px 12px;border-radius:10px;border:1px solid var(--gold-line-hi);background:var(--panel);color:var(--text);font:inherit;font-weight:700;font-size:12.5px}' +
    '.alx-tbl{width:100%;border-collapse:collapse;font-size:12.5px;min-width:0}' +
    '.alx-tbl th{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);text-align:left;padding:9px 12px;border-bottom:1px solid var(--gold-line);font-weight:800;white-space:nowrap}' +
    '.alx-tbl td{padding:9px 12px;border-bottom:1px solid var(--gold-line);vertical-align:middle}' +
    '.alx-tbl tbody tr:hover{background:var(--blue-soft)}' +
    '.alx-img{width:38px;height:38px;border-radius:8px;object-fit:cover;background:var(--panel-2);border:1px solid var(--gold-line)}' +
    '.alx-title{font-weight:700;max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.alx-src{font-size:10px;font-weight:800;letter-spacing:.06em;padding:2px 8px;border-radius:99px}' +
    '.alx-src.api{background:var(--ok-soft);color:var(--ok)}' +
    '.alx-src.sheet{background:var(--warn-soft);color:var(--warn)}' +
    '.alx-num{font-variant-numeric:tabular-nums;font-weight:700}' +
    '.alx-neg{color:var(--bad)}.alx-pos{color:var(--ok)}' +
    '.alx-empty{color:var(--text-2);font-weight:700;padding:18px 0}' +
    '.alx-empty span{display:block;color:var(--text-3);font-weight:600;font-size:12.5px;margin-top:5px}' +
    '.alx-count{margin-left:auto;font-size:11.5px;color:var(--text-3);font-weight:700}' +
    '.alx-supcur{font-weight:700;font-size:12px;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.alx-suprow{display:flex;gap:4px;margin-top:3px}' +
    '.alx-sup{font-size:10px;font-weight:800;padding:1px 7px;border-radius:99px;background:var(--panel-2);color:var(--text-3);border:1px solid var(--gold-line)}' +
    '.alx-suplink{color:var(--gold-a);border-color:var(--gold-line-hi);text-decoration:none}' +
    '.alx-suplink:hover{background:var(--gold-soft, var(--blue-soft))}' +
    /* 31 Oct (owner): the campaign column — live in CPC / Dynamic / General, the campaign's name
       as its eBay link — and the item-ID campaign finder above the table */
    '.alx-kind{display:inline-block;font-size:10px;font-weight:800;letter-spacing:.05em;padding:2px 8px;border-radius:99px;border:1px solid var(--gold-line);color:var(--text-2);white-space:nowrap}' +
    '.alx-kind.cpc{border-color:var(--gold-a);color:var(--gold-a)}.alx-kind.dyn{border-color:rgba(155,106,230,.6);color:#9B6AE6}.alx-kind.gen{border-color:rgba(72,199,142,.5);color:var(--ok)}' +
    '.alx-kind.paused{border-color:rgba(255,159,67,.55);color:var(--warn)}.alx-kind.none{color:var(--text-3)}' +
    '.alx-camp{font-size:11.5px;font-weight:700;margin-top:3px;white-space:normal;max-width:300px;line-height:1.35;overflow-wrap:anywhere}.alx-camp .adt-camplink{color:var(--gold-a)}' +
    '.alx-tbl td:last-child{white-space:normal;max-width:320px}' +
    '.alx-sheetlbl{white-space:normal;overflow-wrap:anywhere}' +
    '.alx-camp.off{color:var(--text-3)}.alx-camp.off .adt-camplink{color:var(--text-3)}' +
    '.alx-sheetlbl{font-size:10px;color:var(--text-3);font-weight:600;margin-top:2px}' +
    '.alx-finder{border:1px solid var(--gold-a);border-radius:12px;padding:12px 14px;margin-bottom:12px;background:var(--panel-2)}' +
    '.alx-finder h3{font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);margin:0 0 8px;font-weight:800}' +
    '.alx-finder .row{display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--gold-line)}.alx-finder .row:first-of-type{border-top:0}' +
    '.alx-finder .camps{flex:1 1 320px;font-size:12.5px;font-weight:700;line-height:1.7}' +
    '.alx-finder .camps .adt-camplink{color:var(--gold-a);font-weight:800}' +
    '.alx-finder .hint{font-size:10.5px;color:var(--text-3);font-weight:600;margin-top:6px;line-height:1.5}'
  );

  /* The campaign cell: eBay's own answer (live membership, every 15 minutes) first, the sheet's
     label underneath when there is one. The campaign name IS its eBay link (the shell's
     adtCampaignLink → sh/ads/dashboard/campaign/<id>): open it in that account's browser, pull the
     search-query report and download the keywords — the owner's workflow. */
  function alxKindTag(kind) {
    var k = axStr(kind);
    var cls = k === 'CPC' ? 'cpc' : k === 'Dynamic' ? 'dyn' : k === 'General' ? 'gen' : k === 'paused' ? 'paused' : 'none';
    var lbl = k === 'paused' ? 'PAUSED' : k === 'none' || !k ? 'NOT ADVERTISED' : k.toUpperCase();
    return '<span class="alx-kind ' + cls + '">' + esc(lbl) + '</span>';
  }
  function alxCampLink(c) {
    var name = axStr(c.name) || axStr(c.campaign_id);
    return typeof adtCampaignLink === 'function' ? adtCampaignLink(c.campaign_id, name) : esc(name);
  }
  function alxCampaignCell(r) {
    if (r.live_kind === undefined) {
      return esc(axStr(r.campaign_type) || '—') + (axStr(r.campaign_name) ? '<div class="alx-sheetlbl">' + esc(axStr(r.campaign_name)) + '</div>' : '');
    }
    var camps = r.live_campaigns || [];
    var h = alxKindTag(r.live_kind);
    camps.slice(0, 3).forEach(function (c) {
      h += '<div class="alx-camp' + (c.live ? '' : ' off') + '" title="' + esc(c.kind + ' campaign · ' + (c.live ? 'this ad is live' : 'this ad is ' + (axStr(c.ad_status).toLowerCase() || 'not live')) + ' · ' + axStr(c.campaign_status)) + '">' +
        alxCampLink(c) + ' <span style="color:var(--text-3);font-weight:600">· ' + esc(c.kind) + (c.rate ? ' ' + esc(c.rate) + '%' : '') + (c.live ? '' : ' · ' + esc(axStr(c.ad_status).toLowerCase() || 'not live')) + ' ↗</span></div>';
    });
    if (camps.length > 3) { h += '<div class="alx-sheetlbl">+ ' + (camps.length - 3) + ' more</div>'; }
    if (axStr(r.campaign_type) || axStr(r.campaign_name)) { h += '<div class="alx-sheetlbl">sheet: ' + esc([axStr(r.campaign_type), axStr(r.campaign_name)].filter(Boolean).join(' · ')) + '</div>'; }
    return h;
  }
  /* Update 1 — "they enter the item ID and the system tells them which campaign the product sits
     in, with the campaign's link": an item-number search answers with this card above the table. */
  function alxFinder(rows) {
    var h = '<div class="alx-finder"><h3>Where this listing is advertised</h3>';
    rows.forEach(function (r) {
      var camps = r.live_campaigns || [], live = camps.filter(function (c) { return c.live; }), off = camps.filter(function (c) { return !c.live; });
      h += '<div class="row"><div style="flex:0 1 360px">' + (typeof adtProductCell === 'function'
          ? adtProductCell({ item_id: axStr(r.item_id), account: axStr(r.account), title: axStr(r.title), image: axStr(r.image) }, { open: alxCanHistory() })
          : esc(axStr(r.title)) + ' · ' + esc(axStr(r.item_id))) + '</div>' +
        '<div class="camps">' + alxKindTag(r.live_kind) + ' ' +
        (live.length ? live.map(function (c) { return 'live in <b>' + esc(c.kind) + '</b> campaign ' + alxCampLink(c) + ' ↗' + (c.rate ? ' <span style="color:var(--text-3)">· ' + esc(c.rate) + '%</span>' : ''); }).join('<br>')
          : (r.live_kind === undefined ? '<span style="color:var(--text-3)">campaign membership is not shown for your role</span>' : '<span style="color:var(--text-3)">not in any running campaign right now</span>')) +
        (off.length ? '<br><span style="color:var(--text-3);font-weight:600">also in ' + off.map(function (c) { return alxCampLink(c) + ' (' + esc(c.kind) + ' · ' + esc(axStr(c.ad_status).toLowerCase() || 'not live') + ')'; }).join(', ') + '</span>' : '') +
        (camps.length ? '<div class="hint">Open the campaign in the <b>' + esc(axStr(r.account)) + '</b> eBay browser session (the link follows whichever account is signed in), then Search query report → download the keywords.</div>' : '') + '</div></div>';
    });
    return h + '</div>';
  }

  function axStr(v) { return String(v == null ? '' : v).trim(); }
  function axGBP(v) { var n = Number(v); return isFinite(n) && n !== 0 ? '£' + n.toFixed(2) : '—'; }

  /* 26 Nov (owner): "7, 14, 30 — make it a dropdown selection" — `win` is the sold window the one
     Sold column shows; the Suppliers and Source columns are gone (the supplier links ride on the
     listing cell now) */
  /* 29 Dec (owner): "jab bhi All Account Listings kholta hoon, pura portal stuck kar deta hai." The
     page painted EVERY listing in one string — 2,418 rows since the cap was lifted, and for anyone
     who can see Product history a second row under each one, so roughly 4,800 rows and tens of
     thousands of nodes parsed by the browser in a single synchronous go. That is the freeze, and it
     is the whole tab that freezes, not just this page. The DATA is still every listing — the chips,
     the search, the counts and the CSV all cover the fleet — only the DOM is paged. */
  var ALX_PAGE = 150;
  var ALX = { account: '', rows: [], q: '', tab: 'all', kind: '', win: 7, hist: '', show: ALX_PAGE };
  /* 30 Nov (owner): "two boxes at the very top — Items with product history and Items without.
     Click the first and every item carries its Product history graph underneath, the way the
     command centre and the Product history page embed it; everything below stays as it is."
     A listing HAS a Product history when the engine's day ledger holds at least one day for it
     (hist_days on the row). The graph is the command centre's own box (window.M98M_productBoxes),
     read one listing at a time and only as its row scrolls into view, so fifteen hundred rows do
     not ask for fifteen hundred histories at once. */
  function alxHistKnown() { return ALX.rows.some(function (r) { return r.hist_days !== undefined; }); }
  function alxHasHist(r) { return r.hist_days === undefined ? true : (Number(r.hist_days) || 0) > 0; }
  var ALX_IO = null, ALX_IO_PEND = [], ALX_IO_T = null;
  function alxBoxesWatch(box) {
    if (ALX_IO) { try { ALX_IO.disconnect(); } catch (e) {} ALX_IO = null; }
    var P = window.M98M_productBoxes;
    if (!P || !('IntersectionObserver' in window)) { if (P) { P.load(box); } return; }
    var flush = function () {
      ALX_IO_T = null;
      var ids = ALX_IO_PEND.splice(0); if (!ids.length) { return; }
      P.load(box, ids, function (el) { return { intro: el.getAttribute('data-ac-intro') || '', sections: 'periods' }; });
    };
    /* the rows at the top are on screen the moment the page opens: their histories are asked for at
       once rather than waiting on a scroll event (which a background tab never raises) */
    var eager = [];
    Array.prototype.forEach.call(box.querySelectorAll('[data-ac-det]'), function (el, i) { if (i < 6) { eager.push(el.getAttribute('data-ac-det')); } });
    if (eager.length) { P.load(box, eager, function (el) { return { intro: el.getAttribute('data-ac-intro') || '', sections: 'periods' }; }); }
    ALX_IO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) { return; }
        var el = en.target, id = el.getAttribute('data-ac-det');
        ALX_IO.unobserve(el);
        if (P.has(id)) { el.innerHTML = P.html(id, el.getAttribute('data-ac-intro') || '', 'periods'); return; }
        if (ALX_IO_PEND.indexOf(id) < 0) { ALX_IO_PEND.push(id); }
        if (!ALX_IO_T) { ALX_IO_T = setTimeout(flush, 250); }
      });
    }, { root: null, rootMargin: '400px 0px' });
    Array.prototype.forEach.call(box.querySelectorAll('[data-ac-det]'), function (el, i) { if (i >= 6) { ALX_IO.observe(el); } });
  }
  /* today's ROAS in its colour, the spend and credited sales underneath; a dash where nothing was spent today */
  function alxRoasCell(r) {
    var sp = Number(r.ad_spend_today) || 0;
    if (!(sp > 0.005) || r.roas_today == null) { return '<span style="color:var(--text-3)" title="no ad spend today">\u2014</span>'; }
    var n = Number(r.roas_today) || 0, col = n >= 5 ? 'var(--ok)' : n >= 3 ? 'var(--warn)' : 'var(--bad)';
    return '<b style="color:' + col + '">' + n.toFixed(1) + '\u00d7</b><div style="font-size:10px;color:var(--text-3);white-space:nowrap">' + axGBP(sp) + ' spent \u00b7 ' + (Number(r.ad_rev_today) ? axGBP(r.ad_rev_today) : '\u00a30.00') + ' back</div>';
  }
  /* 28 Dec (owner): "top sold in last 30 / 60 / 90 days and 6 months" — the Sold column and the
     Top sold lens read the same number, so whatever the dropdown says is what is ranked. A window
     an older engine release does not carry answers null, never a silent nought. */
  var ALX_WINS = [7, 14, 30, 60, 90, 180];
  function alxWinLabel(n) { return n === 180 ? 'Sold \u00b7 6 months' : 'Sold \u00b7 ' + n + ' days'; }
  function alxWinShort(n) { return n === 180 ? '6 months' : n + 'd'; }
  function alxSoldWin(r) {
    if (ALX.win === 14) { return Number(r.sold_14d) || 0; }
    if (ALX.win === 30) { return r.sold_30d_live !== undefined ? Number(r.sold_30d_live) : (Number(r.sold_30d) || 0); }
    if (ALX.win === 60) { return r.sold_60d === undefined ? null : Number(r.sold_60d) || 0; }
    if (ALX.win === 90) { return r.sold_90d === undefined ? null : Number(r.sold_90d) || 0; }
    if (ALX.win === 180) { return r.sold_180d === undefined ? null : Number(r.sold_180d) || 0; }
    return Number(r.sold_7d) || 0;
  }
  function alxSoldWinN(r) { var v = alxSoldWin(r); return v === null ? 0 : v; }

  /* 31 Oct (owner, showing the ad tool's row): "I need these kind of listings page" — every row is the
     portal's standard listing cell (image, title → Product history, item number, account, eBay ↗,
     History ↗), the cell Account traffic took the same day. The Product history link is drawn only for
     the roles the ad tool admits; everyone else gets the title as text and the eBay link. */
  var ALX_HISTORY_ROLES = ['Management', 'Ops Head', 'Advertising Manager'];
  function alxCanHistory() { var u = STATE.user || {}; return ALX_HISTORY_ROLES.indexOf(String(u.role || '')) >= 0 || !!u.super; }

  /* 30 Aug (owner): "in active listings ... 'New listings' (listed in last 7 days), 'No sales
     in 7 days', 'Top items' (sales history of more than 30 units)". One fleet, four lenses.
     7 Nov (owner): "with No sales in 7 days we also need No sales in 14 days and 30 days". */
  var ALX_TABS = [
    { key: 'all', label: 'All listings' },
    { key: 'new7', label: 'New listings · 7d', fresh: 7 },
    /* 28 Dec (owner): "create a new listings 14 days page here too" — the same lens, two weeks wide */
    { key: 'new14', label: 'New listings · 14d', fresh: 14 },
    { key: 'nosale7', label: 'No sales in 7 days', days: 7, sold: 'sold_7d' },
    { key: 'nosale14', label: 'No sales in 14 days', days: 14, sold: 'sold_14d' },
    { key: 'nosale30', label: 'No sales in 30 days', days: 30, sold: 'sold_30d_live' },
    { key: 'topsold', label: function () { return 'Top sold \u00b7 ' + alxWinShort(ALX.win); } },
    { key: 'top', label: 'Top items · 30+ sold' },
    { key: 'rate', label: 'Best weekly average' }   // 18 Oct (owner): weekly average across all weeks
  ];
  function alxBornMs(r) { var t = Date.parse(axStr(r.born)); return isFinite(t) ? t : 0; }
  /* The sold count a no-sales window reads. sold_30d_live is the engine's own order count over
     the last 30 days; the older sold_30d column (eBay's figure) stands in only for a row from an
     engine release without it, so an old row is never read as "no sales" for want of a field. */
  function alxSoldIn(r, t) {
    var v = r[t.sold];
    if (v === undefined && t.sold === 'sold_30d_live') { v = r.sold_30d; }
    return Number(v) || 0;
  }
  function alxTabFilter(rows, tab) {
    var now = Date.now(), fresh = null;
    ALX_TABS.forEach(function (t) { if (t.key === tab && t.fresh) { fresh = t.fresh * 86400000; } });
    if (fresh) {
      /* listed within the window, newest first — the 7-day lens since 30 Aug, the 14-day one since 28 Dec */
      return rows.filter(function (r) { var b = alxBornMs(r); return b && (now - b) <= fresh; })
        .sort(function (a, b) { return alxBornMs(b) - alxBornMs(a); });
    }
    var win = null;
    ALX_TABS.forEach(function (t) { if (t.key === tab && t.days) { win = t; } });
    if (win) {
      /* a listing younger than the window never had that long to sell — it is not "no sales in
         14 days" after 5 days live. The 7-day case has always sent those rows to New. */
      var span = win.days * 86400000;
      return rows.filter(function (r) { var b = alxBornMs(r); return !(alxSoldIn(r, win) > 0) && (!b || (now - b) > span); });
    }
    if (tab === 'topsold') {
      /* every listing that sold at least one unit inside the chosen window, best first */
      return rows.filter(function (r) { return alxSoldWinN(r) > 0; })
        .sort(function (a, b) { return alxSoldWinN(b) - alxSoldWinN(a) || (Number(b.sold_qty) || 0) - (Number(a.sold_qty) || 0); });
    }
    if (tab === 'top') {
      return rows.filter(function (r) { return (Number(r.sold_qty) || 0) >= 30; })
        .sort(function (a, b) { return (Number(b.sold_qty) || 0) - (Number(a.sold_qty) || 0); });
    }
    if (tab === 'rate') {
      return rows.filter(function (r) { return Number(r.avg_week) > 0; })
        .sort(function (a, b) { return (Number(b.avg_week) || 0) - (Number(a.avg_week) || 0); });
    }
    return rows;
  }
  function alxDate(r) {
    var t = alxBornMs(r);
    if (!t) { return '—'; }
    var d = new Date(t);
    var days = Math.max(0, Math.floor((Date.now() - t) / 86400000));
    return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()] + ' ' + d.getDate() +
      '<div style="font-size:10px;color:var(--text-3)">' + (days === 0 ? 'today' : days + 'd live') + '</div>';
  }

  /* 18 Oct (owner): "weekly average sales of all items in active listings — across all weeks".
     The engine does the arithmetic: our own orders for the item over the weeks it has been live
     within the order history (eBay's sold_qty resets on a quantity revision, so it is not the
     base). Under the rate: how many units that is, over how many weeks. */
  function alxAvgWeek(r) {
    if (r.avg_week === undefined) { return '<span style="color:var(--text-3)" title="The engine release carrying this column has not landed yet">—</span>'; }
    var v = Number(r.avg_week), wk = Number(r.weeks_covered) || 0, tot = Number(r.sold_all) || 0;
    var main = (r.avg_week === null || !isFinite(v)) ? '—' : (v >= 10 ? String(Math.round(v)) : v.toFixed(1));
    return '<span' + (v > 0 ? '' : ' class="alx-neg"') + ' title="' + tot + ' unit(s) in our orders since ' + esc(axStr(r.rate_since) || 'the listing went live') + '">' + main + '</span>' +
      '<div style="font-size:10px;color:var(--text-3);font-weight:600;white-space:nowrap">' + tot + ' sold · ' + (wk >= 1.05 ? Math.round(wk) + ' wks' : '1 wk') + '</div>';
  }

  function alxFetch() {
    var payload = {};
    if (ALX.account) { payload.account = ALX.account; }
    if (axStr(ALX.q)) { payload.q = axStr(ALX.q); }   // searched in D1 — the fleet is bigger than one page
    return api('activeListings', payload).then(function (d) {
      if (typeof cacheWrite === 'function') { cacheWrite('activeListings', payload, d); }
      return d;
    });
  }

  /* The Main Sheet carries a working supplier plus up to three AliExpress links (its own headers
     are 'Current Supplier Working', 'Ali Express Link 1', 'Suuplier 2' and 'Supplier 3'). All of
     them are shown: a buyer's item goes out of stock at one supplier and the next is what the
     processor needs, and until now this column showed a single blank. */
  function alxSupLink(url, label) {
    var u = axStr(url);
    if (!u) { return ''; }
    var safe = typeof safeUrl === 'function' ? safeUrl(u) : '';
    if (!safe) { return '<span class="alx-sup">' + esc(label) + '</span>'; }
    return '<a class="alx-sup alx-suplink" href="' + esc(safe) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + '</a>';
  }

  /* 26 Nov (owner): "along the eBay hyperlink show the supplier-specific product links 1, 2 and 3 the
     same way" — the three AliExpress links ride on the listing cell's own meta line, beside eBay ↗
     and History ↗, in the same dress */
  function alxWithSup(cell, r) {
    var links = [['sup1_link', 'Supplier 1'], ['sup2_link', 'Supplier 2'], ['sup3_link', 'Supplier 3']].map(function (p) {
      var u = axStr(r[p[0]]); if (!u) { return ''; }
      var safe = typeof safeUrl === 'function' ? safeUrl(u) : '';
      return safe ? '<a class="adt-pc-e" href="' + esc(safe) + '" target="_blank" rel="noopener noreferrer" title="' + esc(p[1] + ' · ' + u) + '">' + p[1] + ' ↗</a>' : '';
    }).filter(Boolean).join('');
    if (!links) { return cell; }
    var i = cell.lastIndexOf('</div></div></div>');
    return i < 0 ? cell + links : cell.slice(0, i) + links + cell.slice(i);
  }
  function alxSuppliers(r) {
    var cur = axStr(r.current_sup);
    var links = [alxSupLink(r.sup1_link, '1'), alxSupLink(r.sup2_link, '2'), alxSupLink(r.sup3_link, '3')].filter(Boolean);
    /* 26 Nov (owner): "remove the hyperlink text everywhere, I only need a link to click" — the
       current-supplier field is often the working link itself; a link is drawn as one (and not twice
       when it is already among the three), only a name is printed */
    var curUrl = /https?:\/\/\S+/i.exec(cur);
    if (curUrl) {
      if ([axStr(r.sup1_link), axStr(r.sup2_link), axStr(r.sup3_link)].indexOf(curUrl[0]) < 0) { links.unshift(alxSupLink(curUrl[0], 'Current')); }
      cur = cur.replace(curUrl[0], '').replace(/[\s:\-\u00b7|,]+$/, '').trim();
    }
    if (!cur && !links.length) { return '<span style="color:var(--text-3)">—</span>'; }
    var head = cur ? '<div class="alx-supcur">' + esc(cur) + '</div>' : '';
    return head + (links.length ? '<div class="alx-suprow">' + links.join('') + '</div>' : '');
  }

  function alxPaint(d) {
    var box = $('alxBody');
    if (!box) { return; }
    if (d) {
      ALX.rows = d.rows || [];
      ALX.show = ALX_PAGE;
      /* 28 Dec (owner): the engine now says how many listings actually MATCHED, so the page can
         never again report the size of a truncated reply as if it were the fleet. */
      ALX.total = Number(d.items_total) || 0;
      ALX.cap = Number(d.items_cap) || 0;
      ALX.rows.forEach(function (r) {
        if (r.live_campaigns) { r.live_campaign_names = r.live_campaigns.map(function (c) { return c.kind + ': ' + c.name + (c.live ? '' : ' (' + (axStr(c.ad_status).toLowerCase() || 'not live') + ')'); }).join(' | '); }
      });
    }
    var hasLive = ALX.rows.some(function (r) { return r.live_kind !== undefined; });
    var hb = $('alxHist');
    if (hb) {
      var known = alxHistKnown(), nWith = ALX.rows.filter(alxHasHist).length, nWithout = ALX.rows.length - nWith;
      var tile = function (key, label, n, sub) {
        return '<div class="alx-htile' + (ALX.hist === key ? ' on' : '') + '" data-alx-hist="' + key + '" role="button" tabindex="0">' +
          '<div class="k">' + esc(label) + '</div><b>' + (known ? n : '\u2014') + '</b><div class="s">' + esc(sub) + '</div></div>';
      };
      hb.innerHTML = tile('with', 'Items with product history', nWith, ALX.hist === 'with' ? 'showing \u2014 each item carries its graph below \u00b7 click to let go' : 'click: every item with its Product history graph underneath') +
        tile('without', 'Items without product history', nWithout, ALX.hist === 'without' ? 'showing \u2014 click to let go' : (known ? 'no day held for these yet' : 'the engine has not said which'));
      Array.prototype.forEach.call(hb.querySelectorAll('[data-alx-hist]'), function (t) {
        var go = function () { var k = t.getAttribute('data-alx-hist'); ALX.hist = ALX.hist === k ? '' : k; ALX.show = ALX_PAGE; alxPaint(); };
        t.onclick = go; t.onkeydown = function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } };
      });
    }
    var chips = $('alxTabs');
    if (chips) {
      var kindN = function (k) { return ALX.rows.filter(function (r) { return r.live_kind === k; }).length; };
      chips.innerHTML = ALX_TABS.map(function (t) {
        var n = alxTabFilter(ALX.rows, t.key).length;
        return '<button class="minibtn' + (ALX.tab === t.key ? ' on' : '') + '" data-alx-tab="' + t.key + '">' +
          esc(typeof t.label === 'function' ? t.label() : t.label) + ' <span style="opacity:.7">' + n + '</span></button>';
      }).join('') +
      (hasLive ? '<span style="width:100%"></span>' + [['CPC', 'Live in CPC'], ['Dynamic', 'Live in Dynamic'], ['General', 'Live in General'], ['paused', 'Paused'], ['none', 'Not advertised']].map(function (k) {
        return '<button class="minibtn' + (ALX.kind === k[0] ? ' on' : '') + '" data-alx-kind="' + k[0] + '">' + esc(k[1]) + ' <span style="opacity:.7">' + kindN(k[0]) + '</span></button>';
      }).join('') : '');
      Array.prototype.forEach.call(chips.querySelectorAll('[data-alx-tab]'), function (b) {
        b.onclick = function () { ALX.tab = this.getAttribute('data-alx-tab'); ALX.show = ALX_PAGE; alxPaint(); };
      });
      Array.prototype.forEach.call(chips.querySelectorAll('[data-alx-kind]'), function (b) {
        b.onclick = function () { var k = this.getAttribute('data-alx-kind'); ALX.kind = ALX.kind === k ? '' : k; ALX.show = ALX_PAGE; alxPaint(); };
      });
    }
    var all = alxTabFilter(ALX.rows, ALX.tab);
    if (ALX.kind) { all = all.filter(function (r) { return r.live_kind === ALX.kind; }); }
    if (ALX.hist === 'with') { all = all.filter(alxHasHist); }
    else if (ALX.hist === 'without') { all = all.filter(function (r) { return !alxHasHist(r); }); }
    var q = axStr(ALX.q).toLowerCase();
    if (q) {
      all = all.filter(function (r) {
        return (axStr(r.item_id) + ' ' + axStr(r.title) + ' ' + axStr(r.campaign_type) + ' ' + axStr(r.campaign_name)).toLowerCase().indexOf(q) >= 0;
      });
    }
    var cnt = $('alxCount');
    if (cnt) {
      var narrowed = q || ALX.tab !== 'all' || ALX.kind || ALX.hist;
      var fleet = ALX.total || ALX.rows.length;
      var short = ALX.total && ALX.rows.length < ALX.total;   /* the reply was cut: say it, never hide it */
      cnt.textContent = all.length + (narrowed ? ' of ' + ALX.rows.length : '') + ' listing(s)' +
        (!narrowed && fleet !== all.length ? ' · ' + fleet + ' live in all' : '');
      cnt.title = short
        ? 'The engine holds ' + ALX.total + ' live listings and sent ' + ALX.rows.length + ' — tell Claude, the row ceiling is biting.'
        : ALX.total ? ALX.total + ' live listings across every account' : '';
      cnt.style.color = short ? 'var(--bad)' : '';
    }
    var finder = (/^\d{9,14}$/.test(axStr(ALX.q)) && all.length && all.length <= 5) ? alxFinder(all) : '';
    if (!all.length) {
      box.innerHTML = q
        ? '<div class="alx-empty">No listing matches “' + esc(ALX.q) + '”.<span>Item numbers, titles and campaign names are all searched, across every account you can see.</span></div>'
        : '<div class="alx-empty">Nothing here yet for this filter.' +
          '<span>The Engine refreshes listings on a rolling 15-minute cycle — a freshly connected account fills up over the first hour.</span></div>';
      return;
    }
    // Optional columns exist only when the server sent them for this role (§6).
    var hasProfit = ALX.rows.some(function (r) { return r.profit !== undefined; });
    var hasCampaign = ALX.rows.some(function (r) { return r.campaign_type !== undefined || r.live_kind !== undefined; });
    var hasOE = ALX.rows.some(function (r) { return r.oe !== undefined && Number(r.oe) !== 0; });
    var hasAds = ALX.rows.some(function (r) { return r.ad_spend_14d !== undefined; });
    /* 27 Nov (owner): "show ROAS today also in All Account Listings" — present only when the engine
       sent the revenue for this role; the same live figure as the Ads command centre's column */
    var hasRoas = ALX.rows.some(function (r) { return r.roas_today !== undefined; });
    var canHistory = alxCanHistory();
    var embed = ALX.hist === 'with' && canHistory && !!window.M98M_productBoxes;
    var ncols = 7 + (hasOE ? 1 : 0) + (hasProfit ? 1 : 0) + (hasAds ? 1 : 0) + (hasRoas ? 1 : 0) + (hasCampaign ? 1 : 0);
    var h = '<div class="scroll"><table class="alx-tbl"><thead><tr>' +
      '<th>Listing</th><th>Listed</th><th>Price</th><th>Qty</th><th>Sold yet</th><th title="Average units per week across every week the listing has been live in our order history">Avg / week</th><th title="units sold in the window picked above">Sold · ' + alxWinShort(ALX.win) + '</th>' +
      (hasOE ? '<th>Order earning</th>' : '') +
      (hasProfit ? '<th>Profit</th>' : '') +
      (hasAds ? '<th>Ads 14d</th>' : '') +
      (hasRoas ? '<th title="today\u2019s sales eBay credits to the ad, over today\u2019s ad spend \u00b7 live \u00b7 green at the 5\u00d7 target, amber under it, red under 3\u00d7">ROAS today</th>' : '') +
      (hasCampaign ? '<th>Campaign</th>' : '') +
      '</tr></thead><tbody>';
    var shown = all.slice(0, ALX.show);
    shown.forEach(function (r) {
      var img = axStr(r.image);
      /* The chip answers "where did this ROW come from": a row eBay itself synced is API, even
       * though its sheet facts ride along. Only a row with no API sync at all is SHEET (Sir
       * Hasib's bridge). Reading items_facts.source here made every listing claim SHEET. */
      var src = axStr(r.api_synced_at) ? 'API' : 'SHEET';
      h += '<tr>' +
        '<td>' + (typeof adtProductCell === 'function'
          ? alxWithSup(adtProductCell({ item_id: axStr(r.item_id), account: axStr(r.account), title: axStr(r.title), image: img }, { open: canHistory }), r)
          : '<a class="alx-title" style="display:block;color:inherit;text-decoration:none" href="https://www.ebay.co.uk/itm/' + esc(axStr(r.item_id)) + '" target="_blank" rel="noopener noreferrer">' + esc(axStr(r.title) || '(no title)') + '</a><div class="mono" style="font-size:10.5px;color:var(--text-3)">' + esc(axStr(r.item_id)) + ' · ' + esc(axStr(r.account)) + '</div>') +
          /* 27 Dec 2026 (owner): the market of this product on one click: its best competitor, that listing's sales, Terapeak */
          (window.MKT_BOX && /^\d{9,15}$/.test(axStr(r.item_id)) ? '<div style="margin-top:5px">' + window.MKT_BOX.btn(axStr(r.item_id)) + '</div>' : '') + '</td>' +
        '<td style="white-space:nowrap;font-size:11.5px;font-weight:700">' + alxDate(r) + '</td>' +
        '<td class="alx-num">' + axGBP(r.price) + '</td>' +
        '<td class="alx-num">' + (Number(r.qty) || 0) + '</td>' +
        '<td class="alx-num" style="font-weight:800">' + (Number(r.sold_qty) || 0) + '</td>' +
        '<td class="alx-num" style="font-weight:800">' + alxAvgWeek(r) + '</td>' +
        '<td class="alx-num' + (alxSoldWin(r) ? '' : ' alx-neg') + '">' + alxSoldWin(r) + '</td>' +
        (hasOE ? '<td class="alx-num">' + axGBP(r.oe) + '</td>' : '') +
        (hasProfit ? '<td class="alx-num ' + (Number(r.profit) < 0 ? 'alx-neg' : 'alx-pos') + '">' + axGBP(r.profit) + '</td>' : '') +
        (hasAds ? '<td class="alx-num">' + (r.ad_spend_14d !== undefined ? axGBP(r.ad_spend_14d) + (Number(r.ad_units_14d) ? '<div style="font-size:10px;color:var(--text-3)">' + Number(r.ad_units_14d) + ' sold via ads</div>' : '') : '—') + '</td>' : '') +
        (hasRoas ? '<td class="alx-num">' + alxRoasCell(r) + '</td>' : '') +
        (hasCampaign ? '<td>' + alxCampaignCell(r) + '</td>' : '') +

      '</tr>';
      /* the embedded Product history: the command centre's own box under the row, filled as it
         scrolls into view; only for the roles the Product history page admits */
      if (embed && /^\d{9,13}$/.test(axStr(r.item_id))) {
        h += '<tr class="ac-sub"><td colspan="' + ncols + '"><div class="ac-d" data-ac-det="' + esc(axStr(r.item_id)) + '" data-ac-intro="' + esc('By period \u2014 today so far, yesterday, the last 7 and 30 days, and all time:') + '">' +
          '<div class="ac-dwait">Its Product history is read when this row comes into view\u2026</div></div></td></tr>';
      }
    });
    /* the rest of the fleet is one press away — never a silent cut */
    var more = all.length - shown.length;
    h += '</tbody></table></div>';
    if (more > 0) {
      h += '<div style="display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;padding:14px 0 4px">' +
        '<button class="minibtn" id="alxMore">Show ' + Math.min(ALX_PAGE, more) + ' more</button>' +
        '<button class="minibtn" id="alxAll">Show all ' + all.length + '</button>' +
        '<span style="font-size:11.5px;color:var(--text-3);font-weight:700">' + shown.length + ' of ' + all.length + ' drawn \u00b7 searching, sorting and the CSV still cover every one</span></div>';
    }
    box.innerHTML = finder + h;
    var mb = $('alxMore'); if (mb) { mb.onclick = function () { ALX.show += ALX_PAGE; alxPaint(); }; }
    var ab = $('alxAll'); if (ab) { ab.onclick = function () { ALX.show = all.length; alxPaint(); }; }
    if (window.MKT_BOX) { window.MKT_BOX.sync(box); }   /* a Market data box a person opened is drawn again as it stood */
    if (embed) { alxBoxesWatch(box); }
  }

  function alxLoad() {
    var box = $('alxBody');
    if (!box) { return; }
    var payload = {};
    if (ALX.account) { payload.account = ALX.account; }
    if (axStr(ALX.q)) { payload.q = axStr(ALX.q); }
    var had = (typeof cacheRead === 'function') ? cacheRead('activeListings', payload) : null;
    if (had) { try { alxPaint(had); } catch (e) { had = null; } }
    if (!had) { box.innerHTML = '<div class="spinner"></div>'; }
    alxFetch().then(alxPaint).catch(function (e) {
      if (had) { toast('Showing the last listings — could not refresh just now.'); return; }
      box.innerHTML = '<div class="alx-empty">Could not load the listings.<span>' + esc(e.message) + '</span></div>';
    });
  }

  VIEW_CSS.push(
    '.alx-hist{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin:0 0 12px}' +
    '.alx-htile{border:1px solid var(--gold-line);border-radius:12px;padding:12px 14px;background:var(--panel-2);cursor:pointer;transition:border-color .12s,transform .12s}' +
    '.alx-htile:hover{border-color:var(--gold-line-hi);transform:translateY(-1px)}' +
    '.alx-htile.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.alx-htile .k{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800}' +
    '.alx-htile b{display:block;font-size:22px;margin-top:4px}.alx-htile.on b{color:var(--gold-a)}' +
    '.alx-htile .s{font-size:10.5px;color:var(--text-3);font-weight:700;margin-top:4px}' +
    '.alx-tbl tr.ac-sub > td{padding:0 0 10px;background:transparent}'
  );
  VIEWS.activeListings = {
    /* 26 Nov (owner): "change the name from Active listings to All Account Listings" */
    label: 'All Account Listings',
    order: 6,
    roles: ALX_ROLES,
    icon: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/><path d="M8 13h4M8 16h7"/>',
    /* 29 Dec (owner: "pura portal stuck kar deta hai"): NO prefetch. The sign-in warm-up fires
       every view's prefetch at once, and this one is the heaviest read in the portal — eight
       queries over the order book, the ads tables and the campaign map, then 2,418 rows down the
       wire — so every sign-in, for every member of staff, paid for a page they had not opened.
       The page loads its own data when it is opened, which is the only time it is wanted. */
    render: function () {
      return '<div class="hgroup enter d1"><h1>All Account <span class="goldtext">Listings</span></h1>' +
          '<span class="sub">Live from eBay every 15 minutes · joined with the sheet facts · what you may see is decided server-side</span></div>' +
        '<div class="card enter d2"><div class="bd">' +
          '<div class="alx-hist" id="alxHist"></div><div class="alx-bar" id="alxTabs" style="margin-bottom:8px"></div>' +
          '<div class="alx-bar"><select class="alx-sel" id="alxAcc"><option value="">All accounts</option></select>' +
          '<select class="alx-sel" id="alxWin" title="the window the Sold column counts — and the period Top sold ranks by">' + ALX_WINS.map(function (n) { return '<option value="' + n + '"' + (ALX.win === n ? ' selected' : '') + '>' + alxWinLabel(n) + '</option>'; }).join('') + '</select>' +
          '<input class="alx-sel alx-q" id="alxQ" type="search" autocomplete="off" placeholder="Item ID → its campaign · or search title / campaign…">' +
          '<button class="minibtn" id="alxRefresh">Refresh</button>' +
          '<button class="minibtn" id="alxExport">⬇ Export CSV</button>' +
          '<span class="alx-count" id="alxCount"></span></div>' +
          '<div id="alxBody"><div class="spinner"></div></div>' +
        '</div></div>';
    },
    init: function () {
      var sw = $('alxWin');
      if (sw) { sw.onchange = function () { ALX.win = Number(sw.value) || 7; ALX.show = ALX_PAGE; alxPaint(); }; }
      cachedCall('accountList', {}, function (d) {
        var sel = $('alxAcc');
        if (!sel) { return; }
        var keep = sel.value;
        sel.innerHTML = '<option value="">All accounts</option>' + ((d && d.accounts) || []).map(function (a) {
          var n = axStr(a.account);
          return n ? '<option' + (n === keep ? ' selected' : '') + '>' + esc(n) + '</option>' : '';
        }).join('');
      });
      var sel = $('alxAcc');
      if (sel) { sel.onchange = function () { ALX.account = axStr(this.value); alxLoad(); }; }
      /* The search reaches the server, so an item number finds its listing wherever it sits in the
         fleet rather than only within the rows already on screen. Typing is debounced so a full
         item number is one query, not twelve. */
      var qbox = $('alxQ');
      if (qbox) {
        var qTimer = null;
        qbox.value = ALX.q || '';
        qbox.oninput = function () {
          var v = this.value;
          if (qTimer) { clearTimeout(qTimer); }
          qTimer = setTimeout(function () { ALX.q = axStr(v); alxLoad(); }, 300);
        };
        qbox.onkeydown = function (e) {
          if (e.key === 'Enter') { if (qTimer) { clearTimeout(qTimer); } ALX.q = axStr(this.value); alxLoad(); }
        };
      }
      var rf = $('alxRefresh');
      if (rf) { rf.onclick = alxLoad; }
      var ex = $('alxExport');
      if (ex) {
        ex.onclick = function () {
          // export exactly what the server sent this role — the strip law rides along
          var rows = ALX.rows || [];
          if (!rows.length) { toast('Nothing to export for this filter.'); return; }
          var cols = ['item_id', 'account', 'title', 'born', 'price', 'qty', 'sold_qty', 'avg_week', 'weeks_covered', 'sold_all', 'sold_7d', 'sold_14d', 'sold_30d_live', 'sold_60d', 'sold_90d', 'sold_180d', 'oe', 'ali_cost', 'profit', 'ad_spend_14d', 'ad_spend_today', 'ad_rev_today', 'roas_today', 'live_kind', 'live_campaign_names', 'campaign_type', 'campaign_name', 'current_sup', 'sup1_link', 'sup2_link', 'sup3_link', 'category', 'source'];
          cols = cols.filter(function (c) { return rows.some(function (r) { return r[c] !== undefined; }); });
          var esc1 = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
          var out = cols.join(',') + '\n';
          rows.forEach(function (r) { out += cols.map(function (c) { return esc1(r[c]); }).join(',') + '\n'; });
          var a = document.createElement('a');
          a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(out);
          a.download = 'active-listings-' + new Date().toISOString().slice(0, 10) + '.csv';
          document.body.appendChild(a); a.click(); a.remove();
          toast(rows.length + ' listing(s) exported.');
        };
      }
      alxLoad();
    }
  };
})();

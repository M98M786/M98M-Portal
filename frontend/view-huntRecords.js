/* view-huntRecords.js — the hunting archive (26 Aug, owner). "Hunting gets three pages:
 * Products not approved · Approved · Pending approval, each with archive access." Three tabs over
 * the whole HUNTING_DB, by outcome, newest first — so a hunter can see what was approved, read
 * every rejection reason before hunting the next product, and check what is still in the pipeline.
 * Read-only: this page decides nothing (reviewers still decide on Hunt approvals). Backend:
 * huntRecords (status = pending | approved | not approved). Profit/PII stripped per role server-side. */
(function () {
  'use strict';

  var HR_ROLES = ['Product Hunter', 'Team Lead', 'Ops Head', 'Management', 'Order Processor',
    'Advertising Manager', 'Listing Manager', 'Sales Operations', 'Item Lister'];   // owner 11 Sept: listers see the hunting archive

  /* The three pages, in the owner's spoken order: what's waiting, what got in, what got turned away. */
  var HR_TABS = [
    { key: 'pending', label: 'Pending approval', status: 'pending', cls: 'hr-pend', count: 'pending' },
    { key: 'approved', label: 'Approved', status: 'approved', cls: 'hr-ok', count: 'approved' },
    { key: 'rejected', label: 'Not approved', status: 'not approved', cls: 'hr-no', count: 'not_approved' }
  ];

  VIEW_CSS.push(
    '.hr-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}' +
    '.hr-tab{padding:9px 15px;border-radius:10px;border:1px solid var(--gold-line);background:var(--panel-2);' +
      'color:var(--text-2);font-weight:800;font-size:12.5px;cursor:pointer;display:flex;align-items:center;gap:8px;transition:all .15s}' +
    '.hr-tab:hover{border-color:var(--gold-line-hi);color:var(--text)}' +
    '.hr-tab.on{background:var(--gold-a);color:#1a1204;border-color:var(--gold-a)}' +
    '.hr-tab .n{font-variant-numeric:tabular-nums;font-size:11px;padding:1px 7px;border-radius:999px;' +
      'background:var(--panel);border:1px solid var(--gold-line);color:var(--text-2)}' +
    '.hr-tab.on .n{background:rgba(0,0,0,.16);border-color:transparent;color:#1a1204}' +
    '.hr-links a{margin-right:8px;font-size:11px;font-weight:700;white-space:nowrap}' +
    '.hr-kind{font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;padding:2px 7px;' +
      'border-radius:7px;background:var(--panel);border:1px solid var(--gold-line);color:var(--text-3)}'
  );

  function hrStr(v) { return String(v == null ? '' : v).replace(/^\s+|\s+$/g, ''); }
  function hrAttr(v) { return esc(hrStr(v)).replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }

  function hrPill(rec) {
    var s = hrStr(rec.approval_status);
    if (s === 'APPROVED') { return '<span class="pill hu-ok">Approved</span>'; }
    if (s === 'NOT APPROVED') { return '<span class="pill hu-no">Not approved</span>'; }
    if (s === 'REVISION REQUIRED') { return '<span class="pill hu-rev">Revision</span>'; }
    return '<span class="pill">Pending</span>';
  }

  /* a bare link cell — the supplier / eBay URLs, shown as small labelled links, never as raw text */
  function hrLink(url, label) {
    var u = hrStr(url);
    if (!/^https?:\/\//i.test(u)) { return ''; }
    return '<a href="' + hrAttr(u) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + '</a>';
  }

  var HR = { tab: 'pending', cache: {}, counts: null, query: '', seq: 0, load: null, loadErr: '', lst: null };

  /* Owner (18 Oct): "Product Hunting — which date listings were assigned, to which date." An
     approved hunt's own listing task: assigned on → due → listed on, from the same engine feed
     Hunt approvals uses (listingLoad: every open listing_new task plus 60 days of finished ones). */
  function hrDay(d) {
    d = hrStr(d);
    if (d.length < 10) { return '—'; }
    var m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(d.slice(5, 7)) - 1] || '';
    return Number(d.slice(8, 10)) + ' ' + m;
  }
  function hrLoadTasks() {
    HR.load = null; HR.loadErr = '';
    engineCall('listingLoad', {}, 20000).then(function (d) {
      var map = {};
      /* newest first from the server, so a hunt approved twice keeps its latest task */
      ((d && d.tasks) || []).forEach(function (t) { var h = hrStr(t.hunt_id); if (h && !map[h]) { map[h] = t; } });
      HR.load = map;
      if (HR.tab === 'approved') { hrPaint(HR.tab); }
    }).catch(function (e) {
      HR.loadErr = String((e && e.message) || 'no answer');
      HR.load = {};
      if (HR.tab === 'approved') { hrPaint(HR.tab); }
    });
  }
  /* Owner (29 Dec): "Jab hunters upload karte hain tab ek different title hota hai. Jab aage jaake
     wo list hoti hai tab ek different title ho jata hai aur uski ek item ID ho jati hai … hunters ke
     paas DONO title rakho, naya bhi aur purana bhi." So the hunter's own title stays in the Product
     column and the live eBay title arrives beside it, with the item number, from provenance. */
  function hrLoadListings() {
    HR.lst = null;
    engineCall('huntListings', {}, 20000).then(function (d) {
      HR.lst = (d && d.by_hunt) || {};
      hrPaint(HR.tab);
    }).catch(function () { HR.lst = {}; hrPaint(HR.tab); });
  }
  function hrListing(r) {
    if (!HR.lst) { return null; }
    return HR.lst[hrStr(r.hunt_id)] || undefined;
  }
  function hrTaskCells(r) {
    var dim = 'style="text-align:left;color:var(--text-3);font-size:11.5px"';
    if (HR.load === null) { return '<td ' + dim + '>…</td><td ' + dim + '></td>'; }
    var t = HR.load[hrStr(r.hunt_id)];
    if (!t) {
      return '<td ' + dim + '>—</td><td ' + dim + '>' + (HR.loadErr ? 'feed unavailable' : 'listed more than 60 days ago') + '</td>';
    }
    var st;
    if (!t.open) { st = '<span class="pill hu-ok">Listed' + (t.done_at ? ' · ' + hrDay(t.done_at) : '') + '</span>'; }
    else if (t.overdue) { st = '<span class="pill hu-no">Overdue · ' + esc(hrStr(t.status)) + '</span>'; }
    else if (t.status === 'Submitted — awaiting approval') { st = '<span class="pill">Submitted · awaiting approval</span>'; }
    else { st = '<span class="pill hu-rev">' + esc(hrStr(t.status) || 'Pending') + '</span>'; }
    return '<td style="text-align:left;white-space:nowrap;font-size:11.5px;font-weight:700">' + hrDay(t.assigned_day) + ' → ' + hrDay(t.due_day) +
      '<div style="font-size:10.5px;color:var(--text-3);font-weight:600">' + esc(hrStr(t.lister) || hrStr(t.assigned_to) || '—') + '</div></td>' +
      '<td style="text-align:left;white-space:nowrap">' + st + '</td>';
  }

  VIEWS.huntRecords = {
    label: 'Hunt records',
    icon: '<path d="M4 4h13l3 3v13H4z"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    roles: HR_ROLES,
    order: 16.5,
    render: function () {
      return '<div class="hgroup enter d1"><h1>Hunt <span class="goldtext">records</span></h1>' +
          '<span class="sub">every hunt by outcome, newest first — the full archive, read-only</span>' +
          '<button class="minibtn" id="hrRefresh" style="margin-left:auto">Refresh</button></div>' +
        '<div class="hr-tabs enter d1" id="hrTabs"></div>' +
        '<div class="card enter d2"><div class="hd" id="hrHd">Records' +
          '<input class="hu-in" id="hrFind" placeholder="Search title · hunter · reason · account · id" ' +
            'style="width:min(340px,55%);margin-left:auto;padding:7px 11px;font-size:12.5px"></div>' +
          '<div class="bd" id="hrBody"><div class="spinner"></div></div></div>';
    },
    init: function () {
      $('hrRefresh').onclick = function () { HR.cache = {}; HR.counts = null; HR.lst = null; hrLoadListings(); hrLoad(HR.tab, true); hrLoadTasks(); };
      var find = $('hrFind');
      if (find) { find.value = HR.query; find.oninput = function () { HR.query = this.value; hrPaint(HR.tab); }; }
      hrRenderTabs();
      hrLoad(HR.tab, false);
      hrLoadTasks();
      hrLoadListings();   /* the listing each hunt became — title and item number (29 Dec) */
    }
  };

  function hrRenderTabs() {
    var box = $('hrTabs');
    if (!box) { return; }
    box.innerHTML = HR_TABS.map(function (t) {
      var n = HR.counts ? HR.counts[t.count] : null;
      return '<div class="hr-tab' + (t.key === HR.tab ? ' on' : '') + '" data-hrtab="' + t.key + '">' +
        esc(t.label) + '<span class="n" data-hrn="' + t.key + '">' + (n == null ? '·' : n) + '</span></div>';
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('[data-hrtab]'), function (el) {
      el.onclick = function () {
        HR.tab = this.getAttribute('data-hrtab');
        hrRenderTabs();
        hrLoad(HR.tab, false);
      };
    });
  }

  function hrLoad(tabKey, force) {
    var body = $('hrBody');
    if (!body) { return; }
    if (!force && HR.cache[tabKey]) { hrPaint(tabKey); return; }
    body.innerHTML = '<div class="spinner"></div>';
    var tab = HR_TABS.filter(function (t) { return t.key === tabKey; })[0];
    /* Race guard (26 Aug): on a cold boot the view's first fetch is queued behind the sign-in
       warm-up mega-batch, so it can land many seconds AFTER a Refresh the user pressed in the
       meantime. Without this, that stale response repainted the screen — overwriting good rows
       with an empty state. Every load takes a monotonic ticket; only the latest may paint. The
       result is still cached whatever the ticket, so switching tabs stays instant. */
    var seq = ++HR.seq;
    api('huntRecords', { status: tab.status }).then(function (d) {
      HR.cache[tabKey] = d || {};                        // cache regardless — a later tab switch reuses it
      if (d && d.counts) { HR.counts = d.counts; hrRenderTabs(); }
      if (seq !== HR.seq || HR.tab !== tabKey) { return; }   // a newer load (or tab) superseded this one
      hrPaint(tabKey);
    }).catch(function (e) {
      if (seq === HR.seq && $('hrBody') && HR.tab === tabKey) {
        $('hrBody').innerHTML = '<div class="hu-hint" style="margin-top:0">Could not load — the backend is slow right now. Press Refresh. (' + esc(e.message) + ')</div>';
      }
    });
  }

  function hrPaint(tabKey) {
    var body = $('hrBody');
    if (!body) { return; }
    var d = HR.cache[tabKey] || {};
    var rows = (d.hunts || []).slice();
    var q = hrStr(HR.query).toLowerCase();
    if (q) {
      rows = rows.filter(function (r) {
        return (hrStr(r['Title']) + ' ' + hrStr(r.hunter_name) + ' ' + hrStr(r.hunter_email) + ' ' +
          hrStr(r['Comments']) + ' ' + hrStr(r['Account Selected']) + ' ' + hrStr(r.hunt_id) + ' ' +
          /* the live eBay title and item number too, so a processor's new title finds the old hunt */
          (function () { var L = hrListing(r); return L ? (L.ebay_title + ' ' + L.item_id) : ''; })()).toLowerCase().indexOf(q) >= 0;
      });
    }
    var tab = HR_TABS.filter(function (t) { return t.key === tabKey; })[0];
    var hd = $('hrHd');
    if (hd) { hd.firstChild.nodeValue = tab.label + ' '; }

    if (!rows.length) {
      body.innerHTML = '<div class="hu-hint" style="margin-top:0">' +
        (q ? 'Nothing matches that search in ' + esc(tab.label.toLowerCase()) + '.'
           : 'No hunts are ' + esc(tab.label.toLowerCase()) + ' yet.') + '</div>';
      return;
    }

    var showAcct = tabKey === 'approved';
    var html = '<div class="scroll"><table class="ir-tbl" style="min-width:840px"><thead><tr>' +
      '<th style="text-align:left">Status</th><th style="text-align:left">Product</th>' +
      '<th style="text-align:left">Type</th><th style="text-align:left">Hunter</th>' +
      (showAcct ? '<th style="text-align:left">Account</th><th style="text-align:left" title="The listing task: the day it was assigned → its deadline, and the lister">Assigned → due</th><th style="text-align:left">Listing</th>' : '') +
      '<th style="text-align:left">' + (tabKey === 'rejected' ? 'Why it was turned away' : 'Comment') + '</th>' +
      '<th style="text-align:left" title="The title and number the listing carries on eBay now — the hunter\'s own title stays in the Product column">Listed as \u00b7 item number</th>' +
      '<th style="text-align:left">Links</th><th style="text-align:left">Submitted</th></tr></thead><tbody>' +
      rows.map(function (r) {
        var c = hrStr(r['Comments']);
        var kind = hrStr(r['Seasonal']);
        var links = hrLink(r['Product Link 1 Main supplier'], 'Supplier') + hrLink(r['Ebay Link'], 'eBay');
        var L = hrListing(r), listedCell;
        if (L === null) { listedCell = '<td style="text-align:left;color:var(--text-3)">\u2026</td>'; }
        else if (!L) { listedCell = '<td style="text-align:left;color:var(--text-3);font-size:11.5px">not listed yet</td>'; }
        else {
          var et = hrStr(L.ebay_title);
          listedCell = '<td style="text-align:left;max-width:260px">' +
            '<div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px" title="' + hrAttr(et) + '">' +
              esc(et ? (et.length > 110 ? et.slice(0, 110) + '\u2026' : et) : '(no title on file)') + '</div>' +
              '<a class="mono" style="font-size:10.5px;font-weight:700" target="_blank" rel="noopener noreferrer" href="https://www.ebay.co.uk/itm/' +
                esc(hrStr(L.item_id)) + '">' + esc(hrStr(L.item_id)) + '</a>' +
              (hrStr(L.ebay_status) && hrStr(L.ebay_status) !== 'ACTIVE'
                ? '<span style="font-size:10.5px;color:var(--text-3);margin-left:6px">' + esc(hrStr(L.ebay_status).toLowerCase()) + '</span>' : '') +
            '</td>';
        }
        return '<tr>' +
          '<td style="text-align:left;white-space:nowrap">' + hrPill(r) + '</td>' +
          '<td style="text-align:left;max-width:250px"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' +
            hrAttr(r['Title']) + '">' + esc(hrStr(r['Title']) || hrStr(r.hunt_id)) + '</div>' +
            '<span class="mono" style="font-size:10.5px;color:var(--text-3)">' + esc(hrStr(r.hunt_id)) + '</span>' +
            /* 22 Nov (owner): "show Source Price / E-Bey Caluclator + £4 to item listers" — the two
               prices every hunt carries, under the product, exactly as the hunt form holds them.
               Both are in the §8.2 lister set already; this page just never drew them. */
            ((hrStr(r['Source Price']) || hrStr(r['E-Bey Caluclator + \u00a34'])) ?
              '<div style="font-size:11px;font-weight:700;color:var(--text-2);margin-top:3px;white-space:nowrap">' +
                (hrStr(r['Source Price']) ? '<span style="color:var(--text-3)">Source Price</span> ' + esc(hrStr(r['Source Price'])) : '') +
                (hrStr(r['Source Price']) && hrStr(r['E-Bey Caluclator + \u00a34']) ? ' \u00b7 ' : '') +
                (hrStr(r['E-Bey Caluclator + \u00a34']) ? '<span style="color:var(--text-3)">E-Bey Caluclator + \u00a34</span> ' + esc(hrStr(r['E-Bey Caluclator + \u00a34'])) : '') +
              '</div>' : '') + '</td>' +
          '<td style="text-align:left">' + (kind ? '<span class="hr-kind">' + esc(kind) + '</span>' : '<span style="color:var(--text-3)">—</span>') + '</td>' +
          '<td style="text-align:left">' + esc(hrStr(r.hunter_name) || hrStr(r.hunter_email) || '—') + '</td>' +
          (showAcct ? '<td style="text-align:left">' + esc(hrStr(r['Account Selected']) || '—') + '</td>' + hrTaskCells(r) : '') +
          '<td style="text-align:left;max-width:300px;font-size:12px" title="' + hrAttr(c) + '">' +
            esc(c ? (c.length > 150 ? c.slice(0, 150) + '…' : c) : '—') + '</td>' +
          listedCell +
          '<td style="text-align:left" class="hr-links">' + (links || '<span style="color:var(--text-3)">—</span>') + '</td>' +
          '<td style="text-align:left;white-space:nowrap;font-size:11.5px;color:var(--text-3)">' +
            esc(fmtPkt(r.ts, true) || hrStr(r['Date Added']) || '—') + '</td></tr>';
      }).join('') + '</tbody></table></div>';

    if (d.capped) {
      html += '<div class="hu-hint">Showing the newest ' + (d.shown || rows.length) + ' of ' + d.total +
        ' ' + esc(tab.label.toLowerCase()) + ' hunts — search to reach older ones.</div>';
    } else if (q) {
      html += '<div class="hu-hint">' + rows.length + ' of ' + (d.total || rows.length) + ' match.</div>';
    }
    body.innerHTML = html;
  }

})();

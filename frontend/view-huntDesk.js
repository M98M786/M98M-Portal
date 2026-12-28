/* view-huntDesk.js — R8-2: the Product Hunting dashboard (Irfan and every hunter, plus a
 * fleet view for Management/Team Lead). Backend: huntDesk · huntReasons · huntReasonAdd (AS)
 * + missing-link tasks arrive as normal tasks. Design: docs/R8-DESIGN.md §2.
 * 24 Dec 2026 (owner: "My desk, the AliExpress API tab and Criteria are for management; the hunters see
 * Opportunities, New & selling, Deep research, Seasons, Keywords, Watchers and Outcomes & KPIs"): the My desk
 * box is drawn for Management, Ops Head and Team Lead only. A hunter's own revisions and supplier-link
 * requests still reach them: the nav badge stays, and a strip above the tabs names what waits and opens it. */
(function () {
  'use strict';

  var HD_MGMT_ROLES = ['Management', 'Ops Head', 'Team Lead'];
  var HD_ROLES = ['Product Hunter', 'Management', 'Ops Head', 'Team Lead'];

  VIEW_CSS.push(
    '.hd-tiles{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:14px}' +
    '.hd-tile{border:1px solid var(--gold-line);border-radius:12px;padding:13px 15px;background:var(--panel-2)}' +
    '.hd-tile .k{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800}' +
    '.hd-tile b{display:block;font-size:23px;font-weight:800;margin-top:5px;font-variant-numeric:tabular-nums}' +
    '.hd-tile .s{font-size:10.5px;color:var(--text-3);font-weight:700}' +
    '.hd-tile.gold b{color:var(--gold-a)}.hd-tile.ok b{color:var(--ok)}.hd-tile.warn b{color:var(--warn)}.hd-tile.bad b{color:var(--bad)}' +
    '.hd-task{border:1px solid var(--gold-line);border-radius:11px;padding:11px 13px;margin-top:9px;background:var(--panel)}' +
    '.hd-task.warn{border-color:rgba(255,159,67,.45);background:var(--warn-soft)}' +
    '.hd-task .t{font-weight:800;font-size:13px}' +
    '.hd-task .m{font-size:11.5px;color:var(--text-3);font-weight:700;margin-top:3px}' +
    '.hd-task .d{font-size:12px;color:var(--text-2);font-weight:600;margin-top:6px;white-space:pre-wrap;word-break:break-word}' +
    '.hd-rsn{display:flex;align-items:center;gap:10px;padding:7px 0;font-size:12.5px;font-weight:700;border-bottom:1px solid var(--gold-line)}' +
    '.hd-rsn .bar{flex:1;height:9px;border-radius:5px;background:rgba(120,132,152,.15);overflow:hidden}' +
    '.hd-rsn .bar i{display:block;height:100%;background:var(--bad);border-radius:5px}' +
    '.hd-rsn b{min-width:26px;text-align:right}' +
    '.hd-add{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}' +
    '.hd-add input{flex:1;min-width:200px;padding:9px 12px;border-radius:9px;border:1px solid var(--gold-line-hi);background:var(--panel);color:var(--text);font:inherit;font-weight:600}' +
    '.hd-wait{display:flex;gap:10px;align-items:center;flex-wrap:wrap;border:1px solid rgba(255,159,67,.5);background:var(--warn-soft);border-radius:12px;padding:9px 13px;margin:0 0 12px;font-size:12.5px;font-weight:700}' +
    '.hd-wait b{font-weight:800}' +
    '.hd-flow{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 12px;font-size:11.5px;font-weight:700;color:var(--text-3)}' +
    '.hd-flow span{border:1px solid var(--gold-line);border-radius:99px;padding:3px 10px;background:var(--panel-2);color:var(--text-2)}' +
    '.hd-flow i{font-style:normal;opacity:.6}'
  );

  function hdS(v) { return String(v == null ? '' : v).trim(); }
  function hdMgmt() { return !!(STATE.user && (STATE.user.super || HD_MGMT_ROLES.indexOf(STATE.user.role) >= 0)); }
  /* 28 Dec 2026, night (owner, asked whether My desk's team table should open for the wide view too: "yes, open them").
     A hunter Management switched on has the My desk box as the Team Lead has it. The Google side (huntDesk) answers a
     hunter with their own line only, so the team's lines and the team's rejection reasons come from the Engine's own copy
     of the Hunting sheet (hiTeamDesk), counted the same way, and are drawn in when they land. What waits on the hunter
     (their own revisions and link requests) still comes from the Google side, and the strip above the tabs stays. */
  function hdWide() { return !hdMgmt() && !!(window.HI_PANE && window.HI_PANE.wide && window.HI_PANE.wide()); }
  function hdDeskOk() { return hdMgmt() || hdWide(); }
  function hdWithTeam(d, t) {
    if (!t) { return d; }
    var o = {}; Object.keys(d || {}).forEach(function (k) { o[k] = d[k]; });
    o.hunters = t.hunters || []; o.rejection_reasons = t.rejection_reasons || [];
    return o;
  }
  function hdTeamAsk() {
    if (HD.teamAt && Date.now() - HD.teamAt < 5000) { return; }   /* the desk's answer comes twice (kept copy, then fresh): one ask */
    HD.teamAt = Date.now();
    api('hiTeamDesk', {}).then(function (t) {
      HD.team = t || null; HD.teamErr = '';
      if (HD.tab === 'desk' && HD.own) { hdDeskPaint(hdWithTeam(HD.own, HD.team)); }
    }).catch(function (e) {
      HD.teamErr = String((e && e.message) || 'no answer');
      if (HD.tab === 'desk' && HD.own) { hdDeskPaint(hdWithTeam(HD.own, HD.team)); }
    });
  }
  /* what waits on a hunter, above the tabs (they have no My desk box): revisions sent back and link requests */
  function hdWaitPaint(d) {
    var el = $('hdWait'); if (!el) { return; }
    if (hdMgmt() || !d) { el.innerHTML = ''; return; }
    var m = d.mine || {}, tasks = d.open_tasks || [];
    var links = tasks.filter(function (t) { return t.type === 'sourcing_link'; }).length, other = tasks.length - links, rev = Number(m.revision) || 0;
    if (!rev && !tasks.length) { el.innerHTML = ''; return; }
    el.innerHTML = '<div class="hd-wait"><span>Waiting on you:</span>' +
      (rev ? '<span><b>' + rev + '</b> hunt(s) sent back for revision</span><button class="minibtn" data-hd-go="hunting" data-hd-mine="1">Open My hunts</button>' : '') +
      (links ? '<span><b>' + links + '</b> supplier-link request(s)</span><button class="minibtn" data-hd-go="sourcing">Open Sourcing</button>' : '') +
      (other ? '<span><b>' + other + '</b> task(s)</span><button class="minibtn" data-hd-go="tasks">Open My tasks</button>' : '') + '</div>';
    el.querySelectorAll('[data-hd-go]').forEach(function (b) {
      b.onclick = function () { var k = this.getAttribute('data-hd-go'); if (this.getAttribute('data-hd-mine')) { window.__huOpenMine = 1; } try { location.hash = k; renderView(k); } catch (e) {} };
    });
  }

  /* 19 Dec 2026 (owner: "Merge them"): the Hunting dashboard and Hunting intelligence are one page. "My desk" is
     the old dashboard (opens first, fast, keeps the badge); the other tabs are the intelligence module
     (view-huntIntel.js, painted through window.HI_PANE). Tabs are click boxes, never a dropdown. */
  var HD = { tab: 'opps' };   /* 22 Dec (owner): the page opens on Opportunities; My desk is the last box */
  function hdTabsPaint() {
    var row = $('hdTabs'); if (!row) { return; }
    var items = (window.HI_PANE ? window.HI_PANE.tabs() : []);
    if (hdDeskOk()) { items = items.concat([['desk', 'My desk', (STATE.counts && STATE.counts.huntDesk) || null]]); }
    var boxes = window.HI_PANE ? window.HI_PANE.boxes(items, HD.tab, 'hdtab')
      : items.map(function (it) { return '<button class="minibtn" data-hdtab="' + esc(it[0]) + '">' + esc(it[1]) + '</button>'; }).join('');
    row.innerHTML = '<span class="lab">View</span>' + boxes;
    row.querySelectorAll('[data-hdtab]').forEach(function (b) {
      b.onclick = function () { hdShow(b.getAttribute('data-hdtab')); };
    });
  }
  window.HD_TABS_PAINT = hdTabsPaint;

  function hdShow(tab) {
    var pane = $('hdPane'); if (!pane) { return; }
    var wasDesk = HD.tab === 'desk';
    HD.tab = tab || 'opps';
    if (HD.tab === 'desk' && !hdDeskOk()) { HD.tab = 'opps'; }   /* My desk is management's, and a wide-view hunter's */
    hdTabsPaint();
    if (HD.tab === 'desk') {
      pane.innerHTML =
        '<div id="hdTiles" class="enter d1"><div class="spinner"></div></div>' +
        '<div class="card enter d2"><div class="hd">Needs your hand now ' +
          '<span class="hint">revisions sent back to you and supplier-link requests \u2014 oldest first</span></div>' +
          '<div class="bd" id="hdTasks"><div class="spinner"></div></div></div>' +
        '<div class="card enter d2" style="margin-top:14px"><div class="hd">Why products get rejected ' +
          '<span class="hint">last 30 days</span></div>' +
          '<div class="bd" id="hdReasons"><div class="spinner"></div></div></div>' +
        '<div class="hu-hint" style="margin-top:10px">Your KPIs against target and the hunter-to-hunter table are under <b>Outcomes &amp; KPIs</b>.</div>';
      hdLoad();
      return;
    }
    if (!window.HI_PANE) { pane.innerHTML = '<div class="hu-hint">The intelligence tabs did not load \u2014 refresh the page.</div>'; return; }
    if (wasDesk) { pane.innerHTML = ''; }   /* coming from the desk: the intelligence frame is drawn fresh */
    window.HI_PANE.mount(pane, HD.tab);
  }

  VIEWS.huntDesk = {
    label: 'Hunting dashboard & intelligence',
    icon: '<path d="M4 19V5"/><path d="M4 15l4-4 4 3 5-6 3 3"/><path d="M4 19h16"/>',
    roles: HD_ROLES,
    order: 14.5,
    /* R8: the badge is the Irfan fix made visible \u2014 a revision or a link request sent to a
       hunter shows on the nav the moment they sign in, without opening anything. */
    prefetch: function () { return hdCount(); },
    badge: function () { return (STATE.counts && STATE.counts.huntDesk) || 0; },
    render: function () {
      /* 25 Dec 2026 (owner: "the tagline and the strip of steps are an eyesore — wrap them into a small icon"): the
         page's one-line description and its six steps sit behind a small "i" beside the title, closed until asked for */
      return '<div class="hgroup enter d1" style="flex-wrap:wrap"><h1>Hunting <span class="goldtext">dashboard &amp; intelligence</span></h1>' +
          '<details class="hi-i" style="margin-left:10px"><summary title="what this page does, in six steps \u2014 click to read">\u24d8 How it works</summary><div>UK drop-ship winners found, matched to their identical supplier by picture, and costed by the company calculator.' +
            '<div class="hd-flow" style="margin:8px 0 0"><span>1 \u00b7 eBay UK scanned every hour</span><i>\u2192</i><span>2 \u00b7 sold counts read twice an hour, every option added up</span><i>\u2192</i><span>3 \u00b7 30 in 15 days or 60 in 30 = winner</span><i>\u2192</i><span>4 \u00b7 its photo searched on AliExpress: the identical product only</span><i>\u2192</i><span>5 \u00b7 actual profit by the company calculator, CPC and General</span><i>\u2192</i><span>6 \u00b7 Finalise &amp; hunt</span></div></div></details>' +
          '<button class="minibtn" id="hdRefresh" style="margin-left:auto">Refresh</button></div>' +
        '<div id="hdWait"></div>' +
        '<div class="hi-row" id="hdTabs" style="margin-bottom:12px"></div>' +
        '<div id="hdPane"></div>';
    },
    init: function () {
      var t = window.__hdTab || HD.tab || 'opps'; window.__hdTab = '';
      HD.tab = 'desk';   /* the pane starts empty: hdShow draws the chosen tab from scratch */
      $('hdRefresh').onclick = function () { if (HD.tab === 'desk') { hdLoad(); } else if (window.HI_PANE) { window.HI_PANE.refresh(); } };
      hdShow(t);
      /* a hunter's strip: from the copy the badge feed keeps, then fresh */
      if (!hdMgmt()) {
        try { var had = typeof cacheRead === 'function' ? cacheRead('huntDesk', {}) : null; if (had) { hdWaitPaint(had); } } catch (e) {}
        hdCount().then(hdWaitPaint).catch(function () {});
      }
    }
  };

  /** Badge feed: what waits on THIS person — revisions sent back plus supplier-link requests. */
  function hdCount() {
    return api('huntDesk', {}).then(function (d) {
      var m = (d && d.mine) || {};
      var n = (Number(m.revision) || 0) + (((d && d.open_tasks) || []).length);
      try { cacheWrite('huntDesk', {}, d); } catch (e) {}   // warms the instant paint below
      try { STATE.counts.huntDesk = n; if (typeof refreshBadges === 'function') { refreshBadges(); } } catch (e) {}
      return d;
    });
  }

  function hdLoad() {
    var hc = cachedCall('huntDesk', {}, function (d) {
      try {
        var m0 = d.mine || {};
        STATE.counts.huntDesk = (Number(m0.revision) || 0) + ((d.open_tasks || []).length);
        if (typeof refreshBadges === 'function') { refreshBadges(); }
      } catch (e) {}
      d = d || {};
      HD.own = d;
      if (hdWide()) { d = hdWithTeam(d, HD.team); hdTeamAsk(); }
      hdDeskPaint(d);
    }).done.catch(function (e) {
      setHTML('hdTiles', '<div class="hu-hint">The dashboard could not load: ' + esc(e.message) + '</div>');
      setHTML('hdTasks', ''); setHTML('hdReasons', '');
    });
  }

  /* the desk drawn from one answer: the tiles, each hunter, what waits on this person, why products get rejected */
  function hdDeskPaint(d) {
      try { hdTabsPaint(); } catch (e) {}   /* the My desk box carries the badge count */
      if (!$('hdTasks')) { return; }        /* another tab is on screen now */
      var m = d.mine || { hunted: 0, hunted_month: 0, approved: 0, approved_month: 0, pending: 0, revision: 0, rejected_30d: 0 };
      var linkTasks = (d.open_tasks || []).filter(function (t) { return t.type === 'sourcing_link'; });
      var revTasks = (d.open_tasks || []).filter(function (t) { return t.type !== 'sourcing_link'; });
      /* 20 Dec 2026 (owner: "build all 10"): Management saw only their own hunts here (zeros). The engine already
         sends every hunter's line to Management — the tiles now total the team and a table shows each hunter. */
      var hs = (d.hunters || []).filter(function (x) { return x && x.hunter; });
      var keys = ['hunted', 'hunted_month', 'approved', 'approved_month', 'pending', 'revision', 'rejected_30d'];
      var tm = m, who = 'your';
      if (hs.length) { tm = {}; keys.forEach(function (k) { tm[k] = hs.reduce(function (a, x) { return a + (Number(x[k]) || 0); }, 0); }); who = 'team'; }
      var pct = function (a, b) { return b ? Math.round(a / b * 100) + '%' : '—'; };
      setHTML('hdTiles', '<div class="hd-tiles">' +
        '<div class="hd-tile gold"><span class="k">' + (hs.length ? 'Team hunted' : 'Hunted') + ' · this month</span><b>' + (tm.hunted_month || 0) + '</b><span class="s">' + (tm.hunted || 0) + ' all time</span></div>' +
        '<div class="hd-tile ok"><span class="k">Approved · this month</span><b>' + (tm.approved_month || 0) + '</b><span class="s">' + (tm.approved || 0) + ' all time · ' + pct(tm.approved_month || 0, tm.hunted_month || 0) + ' of this month\u2019s hunts</span></div>' +
        '<div class="hd-tile"><span class="k">Awaiting approval</span><b>' + (tm.pending || 0) + '</b><span class="s">' + who + ' hunts not yet decided</span></div>' +
        '<div class="hd-tile warn"><span class="k">Revision required</span><b>' + ((tm.revision || 0) + revTasks.length) + '</b><span class="s">sent back by Management</span></div>' +
        '<div class="hd-tile bad"><span class="k">Link requests</span><b>' + linkTasks.length + '</b><span class="s">orders waiting on your links</span></div>' +
        '<div class="hd-tile"><span class="k">Rejected · 30 days</span><b>' + (tm.rejected_30d || 0) + '</b></div>' +
      '</div>' +
      (hs.length ? '<div class="card" style="margin:0 0 14px"><div class="hd">Each hunter <span class="hint">this month first \u00b7 from the Hunting sheet</span></div><div class="bd"><div class="scroll"><table class="hi-tbl" style="min-width:720px"><thead><tr><th>Hunter</th><th class="num">Hunted (month)</th><th class="num">Approved (month)</th><th class="num">Approval rate</th><th class="num">Awaiting</th><th class="num">Revision</th><th class="num">Rejected 30 d</th><th class="num">All time</th></tr></thead><tbody>' +
        hs.map(function (x) { return '<tr><td><b>' + esc(String(x.hunter).split('@')[0]) + '</b></td><td class="num">' + (x.hunted_month || 0) + '</td><td class="num">' + (x.approved_month || 0) + '</td><td class="num">' + pct(x.approved_month || 0, x.hunted_month || 0) + '</td><td class="num">' + (x.pending || 0) + '</td><td class="num">' + (x.revision || 0) + '</td><td class="num">' + (x.rejected_30d || 0) + '</td><td class="num">' + (x.hunted || 0) + ' hunted · ' + (x.approved || 0) + ' approved</td></tr>'; }).join('') +
        '</tbody></table></div></div></div>'
        : (hdWide() && !HD.team ? '<div class="hu-hint" style="margin:0 0 14px">' + (HD.teamErr ? 'The team\u2019s lines could not be read (' + esc(HD.teamErr) + ') \u2014 press Refresh.' : 'Reading the team\u2019s lines\u2026') + '</div>' : '')));

      var tb = $('hdTasks');
      if (!(d.open_tasks || []).length && !(m.revision || 0)) {
        tb.innerHTML = '<div class="hu-hint" style="margin-top:0">Nothing waits on you — clear. New revisions and link requests land here with a bell.</div>';
      } else {
        var h = '';
        if (m.revision) {
          h += '<div class="hd-task warn"><div class="t">🟡 ' + m.revision + ' hunt(s) sent back for revision</div>' +
            '<div class="m">Open <b>Product Hunt Page → My hunts → Sent back to fix</b> — each card carries what is missing and a Revise &amp; resubmit button.</div></div>';
        }
        (d.open_tasks || []).forEach(function (t) {
          h += '<div class="hd-task' + (t.type === 'sourcing_link' ? ' warn' : '') + '">' +
            '<div class="t">' + (t.type === 'sourcing_link' ? '🔗 ' : '🔧 ') + esc(hdS(t.title)) + '</div>' +
            '<div class="m">' + esc(t.type) + (hdS(t.item_id) ? ' · item <span class="mono">' + esc(hdS(t.item_id)) + '</span>' : '') +
              ' · due ' + esc(fmtPkt(t.deadline_pkt, true) || '—') + ' · ' + esc(hdS(t.status)) + '</div>' +
            (hdS(t.details) ? '<div class="d">' + esc(hdS(t.details).slice(0, 260)) + '</div>' : '') +
            '<div class="hu-btns" style="margin-top:8px">' +
              (t.type === 'sourcing_link' ? '<button class="minibtn" data-hd-go="sourcing">Open Sourcing → add the link</button>' : '<button class="minibtn" data-hd-go="tasks">Open My tasks</button>') +
            '</div></div>';
        });
        tb.innerHTML = h;
        tb.querySelectorAll('[data-hd-go]').forEach(function (b) {
          b.onclick = function () {
            var k = this.getAttribute('data-hd-go');
            try { location.hash = k; renderView(k); } catch (e) {}
          };
        });
      }

      var rb = $('hdReasons');
      var rs = d.rejection_reasons || [];
      if (!rs.length) {
        rb.innerHTML = '<div class="hu-hint" style="margin-top:0">No rejections recorded in the last 30 days.</div>';
      } else {
        var mx = rs[0].n || 1;
        rb.innerHTML = rs.map(function (r) {
          return '<div class="hd-rsn"><span style="flex:0 0 min(46%,300px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(hdS(r.reason)) + '">' + esc(hdS(r.reason)) + '</span>' +
            '<span class="bar"><i style="width:' + Math.max(4, Math.round(r.n / mx * 100)) + '%"></i></span><b>' + r.n + '</b></div>';
        }).join('') + '<div class="hu-hint">Read these before the next hunt — they are the fastest way to raise your approval rate.</div>';
      }
  }

})();

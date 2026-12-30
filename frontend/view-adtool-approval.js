/* view-adtool-approval.js — Advertising Tool · New item approval (owner, 28 Dec 2026).
 * "The system creates new campaigns on its own, on whatever listing it likes. Make a page, New item approval: every new
 * item in the system that has no PPC campaign yet is shown here for Management's approval, with the market research under
 * the item the way Product history sits under it, and Approve / Disapprove buttons. What I approve gets its campaign the
 * next morning and goes into the SQR work; what I do not approve never enters a PPC campaign. Every item comes from
 * Management, so Management approves it looking at its current standing, and only then PPC runs on it."
 * The engine's two doors: adtoolApprovalBoard (a read) and adtoolApprovalDecide (Management's word, written down). The
 * market research is the shared Market data box (MKT_BOX, view-aa-marketBox.js) opened under the row. Galaxy tokens; this
 * file's own prefix is apv-. */
(function () {
  var ROLES = ['Management', 'Ops Head'];
  var AP = { data: null, err: '', focus: 'pending', q: '', days: 30, acct: '', busy: {}, timer: null };
  VIEW_CSS.push(
    '.apv-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:0 0 14px}' +
    '.apv-tile{border:1px solid var(--gold-line);border-radius:12px;padding:12px 14px;background:var(--panel-2);cursor:pointer}' +
    '.apv-tile:hover{border-color:var(--gold-line-hi)}.apv-tile.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.apv-tile .k{font-size:10px;letter-spacing:.07em;text-transform:uppercase;color:var(--text-3);font-weight:800}' +
    '.apv-tile .v{font-size:26px;font-weight:800;margin-top:4px;font-variant-numeric:tabular-nums}.apv-tile.hot .v{color:#f0b46a}.apv-tile.ok .v{color:#78d3a6}.apv-tile.off .v{color:#f08d8f}' +
    '.apv-tile .s{font-size:11px;color:var(--text-2);font-weight:600;margin-top:2px}' +
    '.apv-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 10px}.apv-bar input,.apv-bar select{font:inherit;font-size:13px;padding:7px 10px;border:1px solid var(--gold-line);border-radius:8px;background:var(--panel-2);color:var(--text)}' +
    '.apv-wrap{overflow:auto;max-height:72vh;border:1px solid var(--gold-line);border-radius:10px}' +
    '.apv-tbl{width:100%;border-collapse:collapse;font-size:12.5px}.apv-tbl th{position:sticky;top:0;text-align:left;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-3);background:var(--panel);padding:8px;border-bottom:1px solid var(--gold-line);z-index:1}' +
    '.apv-tbl td{padding:8px;border-bottom:1px solid rgba(255,255,255,.05);vertical-align:top}.apv-tbl .mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums}' +
    '.apv-sub{font-size:11px;color:var(--text-3);font-weight:600;margin-top:2px}.apv-num{font-weight:800;font-variant-numeric:tabular-nums}' +
    '.apv-pill{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.03em;padding:3px 8px;border-radius:999px;border:1px solid var(--gold-line);white-space:nowrap}' +
    '.apv-pill.pending{color:#f0b46a;border-color:rgba(232,161,90,.5)}.apv-pill.approved{color:#78d3a6;border-color:rgba(120,211,166,.5)}.apv-pill.declined{color:#f08d8f;border-color:rgba(240,141,143,.5)}.apv-pill.built{color:#8dc6f2;border-color:rgba(141,198,242,.5)}' +
    '.apv-act{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.apv-btn{font:inherit;font-size:12px;font-weight:800;padding:6px 11px;border-radius:8px;border:1px solid var(--gold-line);background:transparent;color:var(--text);cursor:pointer}' +
    '.apv-btn.yes{border-color:rgba(120,211,166,.6);color:#78d3a6}.apv-btn.yes:hover{background:rgba(120,211,166,.12)}.apv-btn.no{border-color:rgba(240,141,143,.6);color:#f08d8f}.apv-btn.no:hover{background:rgba(240,141,143,.12)}' +
    '.apv-btn:disabled{opacity:.5;cursor:default}.apv-empty{padding:18px;color:var(--text-2);font-weight:600}.apv-note{font-size:11px;color:var(--text-3);margin:6px 0 12px;font-weight:600}' +
    '.apv-mkt{font-size:12px;color:var(--text-2);margin-top:6px;line-height:1.45}.apv-mkt .k{font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--gold-a);font-weight:800;margin-right:4px}.apv-mkt a{color:var(--text)}.apv-mkt.wait,.apv-mkt.none{color:var(--text-3);font-weight:600}'
  );
  var FOCUS = {
    pending: ['Awaiting approval', 'new listings with no PPC campaign; nothing is built until you approve'],
    approved: ['Approved', 'handed to the revision agent at 00:05; the keyword campaign goes live in the next 09:00–13:00 window'],
    built: ['Built', 'the campaign the agent built after your approval, running under the rules'],
    declined: ['Disapproved', 'these never enter a PPC campaign; General Dynamic / General only'],
    all: ['Everything on the list', '']
  };
  function kindOf(r) {
    var s = String(r.status || 'pending');
    if (s === 'approved' && r.built) return 'built';
    return s;
  }
  function pick(r) {
    if (AP.focus !== 'all' && kindOf(r) !== AP.focus) return false;
    if (AP.acct && String(r.account) !== AP.acct) return false;
    if (AP.q) { var q = AP.q.toLowerCase(); if ((String(r.title || '') + ' ' + String(r.item_id) + ' ' + String(r.account || '')).toLowerCase().indexOf(q) < 0) return false; }
    return true;
  }
  function money(v) { return v == null || v === '' || isNaN(Number(v)) ? '—' : '£' + Number(v).toFixed(2); }
  function days(d) { if (!d) return ''; var ms = Date.now() - Date.parse(String(d).slice(0, 10) + 'T00:00:00Z'); if (isNaN(ms)) return ''; var n = Math.max(0, Math.floor(ms / 86400000)); return n === 0 ? 'today' : n === 1 ? '1 day' : n + ' days'; }
  function statusCell(r) {
    var k = kindOf(r), who = r.decided_by ? '<div class="apv-sub">' + esc(String(r.decided_by).split('@')[0]) + (r.decided_at ? ' · ' + esc(String(r.decided_at).slice(0, 16)) + ' UTC' : '') + '</div>' : '';
    var label = k === 'pending' ? 'awaiting approval' : k === 'approved' ? (r.handed_at ? 'approved · with the agent' : 'approved · builds tonight') : k === 'built' ? 'built · ' + esc(String(r.own_campaign_id || '')) : 'disapproved';
    var h = '<span class="apv-pill ' + k + '">' + label + '</span>' + who;
    if (r.protected) h += '<div class="apv-sub">protected top seller</div>';
    if (r.blacklisted) h += '<div class="apv-sub">CPC blacklisted by a person</div>';
    var b = AP.busy[r.item_id] ? ' disabled' : '';
    h += '<div class="apv-act">';
    if (k !== 'approved' && k !== 'built') h += '<button class="apv-btn yes" data-apv="approve" data-id="' + esc(r.item_id) + '"' + b + ' title="the revision agent builds its keyword campaign; live in the next morning’s 09:00–13:00 window">Approve</button>';
    if (k !== 'declined') h += '<button class="apv-btn no" data-apv="decline" data-id="' + esc(r.item_id) + '"' + b + ' title="never enters a PPC campaign">Disapprove</button>';
    if (k !== 'pending' && !r.built) h += '<button class="apv-btn" data-apv="pending" data-id="' + esc(r.item_id) + '"' + b + ' title="back to awaiting approval">Undo</button>';
    h += '</div>';
    return h;
  }
  /* the best competitor, already looked for by the engine ahead of the page (the pre-read), on the row itself */
  function marketLine(r) {
    var m = r.market;
    if (!m) return '<div class="apv-mkt wait">competitor being looked for by the engine · opens the moment it lands</div>';
    if (!m.comp) return '<div class="apv-mkt none">' + (m.unsearched ? 'eBay could not be searched yet; looked for again' : 'no other seller of this same product found' + (m.total ? ' · ' + Number(m.total).toLocaleString() + ' listings for “' + esc(m.keyword) + '”' : '')) + '</div>';
    var c = m.comp, dp = (Number(c.price) + Number(c.ship || 0));
    return '<div class="apv-mkt"><span class="k">Best competitor</span> ' + (c.url ? '<a href="' + esc(c.url) + '" target="_blank" rel="noopener">' : '') + esc(c.title) + (c.url ? '</a>' : '') +
      ' <span class="mono">£' + dp.toFixed(2) + '</span>' + (c.ship > 0 ? ' <span class="apv-sub">(£' + Number(c.ship).toFixed(2) + ' delivery)</span>' : '') +
      ' · <b class="mono">' + Number(c.sold).toLocaleString() + '</b> sold · ' + esc(c.seller || '') + (c.sim ? ' · match ' + c.sim + '%' : '') +
      (m.total ? ' · ' + Number(m.total).toLocaleString() + ' listings for “' + esc(m.keyword) + '”' : '') + (m.others ? ' · ' + m.others + ' more seller' + (m.others === 1 ? '' : 's') : '') + '</div>';
  }
  function listingCell(r) {
    var cell = typeof adtProductCell === 'function' ? adtProductCell({ item_id: String(r.item_id), account: String(r.account || ''), title: String(r.title || ''), image: String(r.image || '') }, { open: true })
      : '<b>' + esc(r.title || r.item_id) + '</b><div class="apv-sub mono">' + esc(r.item_id) + '</div>';
    var mk = (typeof MKT_BOX !== 'undefined' && MKT_BOX && typeof MKT_BOX.btn === 'function') ? '<div style="margin-top:6px">' + MKT_BOX.btn(String(r.item_id)) + ' <span class="apv-sub">Terapeak, purchase history and the decision brief</span></div>' : '';
    return cell + marketLine(r) + mk;
  }
  function paint() {
    var el = $('apvBody'); if (!el) return;
    if (AP.err) { el.innerHTML = '<div class="apv-empty">' + esc(AP.err) + '</div>'; return; }
    var d = AP.data; if (!d) { el.innerHTML = '<div class="spinner"></div>'; return; }
    var C = d.counts || {}, rows = (d.rows || []).filter(pick);
    var tiles = ['pending', 'approved', 'built', 'declined', 'all'].map(function (k) {
      var n = k === 'all' ? (d.rows || []).length : Number(C[k] || 0), cls = k === 'pending' ? 'hot' : k === 'built' || k === 'approved' ? 'ok' : k === 'declined' ? 'off' : '';
      return '<div class="apv-tile ' + cls + (AP.focus === k ? ' on' : '') + '" data-apvf="' + k + '"><div class="k">' + esc(FOCUS[k][0]) + '</div><div class="v">' + n + '</div><div class="s">' + esc(FOCUS[k][1]) + '</div></div>';
    }).join('');
    var accts = {}; (d.rows || []).forEach(function (r) { accts[String(r.account || '')] = 1; });
    var opts = '<option value="">every account</option>' + Object.keys(accts).sort().map(function (a) { return '<option value="' + esc(a) + '"' + (AP.acct === a ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('');
    var h = '<div class="apv-tiles">' + tiles + '</div>' +
      '<div class="apv-note">' + (d.from_day ? 'Listings live from ' + esc(d.from_day) + ' onward (the owner\u2019s date); older listings are not judged here. ' : '') + (d.gate_on ? 'The gate is on: no new listing gets a PPC campaign until it is approved here. ' : 'The gate is OFF (adtool_ppc_approval_gate): the old automatic path is minting campaigns. ') +
      'Approved at any hour → handed to the revision agent at 00:05 UK → live inside the next 09:00–13:00 UK window, all day, under the rules. General Dynamic / General (cost per sale) is not PPC and is untouched by this page.' +
      (d.computed_at ? ' Read ' + esc(String(d.computed_at).slice(11, 16)) + ' UTC' + (d.ms != null ? ' in ' + (d.memo ? 'a moment' : (Number(d.ms) / 1000).toFixed(1) + ' s') : '') + '.' : '') +
      (C.market_ready != null ? ' Competitors already found for ' + Number(C.market_ready) + ' of ' + (d.rows || []).length + '; the rest are being looked for by the engine, four every quarter hour and twenty at 00:05.' : '') + '</div>' +
      '<div class="apv-bar"><input id="apvQ" placeholder="title, item id…" value="' + esc(AP.q) + '"><select id="apvAcct">' + opts + '</select>' +
      '<select id="apvDays">' + [14, 30, 60, 90].map(function (n) { return '<option value="' + n + '"' + (AP.days === n ? ' selected' : '') + '>live in the last ' + n + ' days</option>'; }).join('') + '</select>' +
      '<span class="apv-sub">' + rows.length + ' of ' + (d.rows || []).length + ' shown</span></div>';
    if (!rows.length) h += '<div class="apv-empty">Nothing here' + (AP.focus === 'pending' ? ': every new listing has been decided.' : '.') + '</div>';
    else {
      h += '<div class="apv-wrap"><table class="apv-tbl"><thead><tr><th>Listing · Market data</th><th>Account</th><th>Price</th><th>Live</th><th>Units 7d / 30d</th><th>Advertised in</th><th>Decision</th></tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr data-apvrow="' + esc(r.item_id) + '"><td style="min-width:320px">' + listingCell(r) + '</td>' +
            '<td>' + esc(r.account || '') + (r.source === 'peak list' ? '<div class="apv-sub">on the peak list, no CPC ad</div>' : '') + '</td>' +
            '<td class="mono">' + money(r.price) + '</td>' +
            '<td>' + esc(String(r.live_day || '').slice(0, 10)) + '<div class="apv-sub">' + esc(days(r.live_day)) + '</div></td>' +
            '<td class="mono"><span class="apv-num">' + Number(r.units7 || 0) + '</span> / <span class="apv-num">' + Number(r.units30 || 0) + '</span></td>' +
            '<td>' + (r.cps && r.cps.length ? esc(r.cps.join(', ')) + '<div class="apv-sub">cost per sale, not PPC</div>' : '<span class="apv-sub">nowhere yet</span>') + '</td>' +
            '<td style="min-width:200px">' + statusCell(r) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    el.innerHTML = h;
    el.querySelectorAll('[data-apvf]').forEach(function (t) { t.onclick = function () { AP.focus = t.getAttribute('data-apvf'); paint(); }; });
    var q = $('apvQ'); if (q) { q.oninput = function () { AP.q = q.value; var pos = q.selectionStart; paint(); var q2 = $('apvQ'); if (q2) { q2.focus(); try { q2.setSelectionRange(pos, pos); } catch (e) {} } }; }
    var a = $('apvAcct'); if (a) a.onchange = function () { AP.acct = a.value; paint(); };
    var dd = $('apvDays'); if (dd) dd.onchange = function () { AP.days = Number(dd.value) || 30; load(); };
    el.querySelectorAll('[data-apv]').forEach(function (b) { b.onclick = function () { decide(b.getAttribute('data-id'), b.getAttribute('data-apv')); }; });
    if (typeof MKT_BOX !== 'undefined' && MKT_BOX && typeof MKT_BOX.sync === 'function') { try { MKT_BOX.sync(el); } catch (e) {} }
  }
  function decide(id, decision) {
    if (!id || AP.busy[id]) return;
    var r = (AP.data && AP.data.rows || []).filter(function (x) { return String(x.item_id) === String(id); })[0];
    var name = r ? (String(r.title || '').slice(0, 60) || id) : id;
    if (decision === 'decline' && !confirm('Disapprove ' + name + '?\n\nIt never enters a PPC campaign (General Dynamic / General stays as it is). You can undo this here later.')) return;
    if (decision === 'approve' && !confirm('Approve ' + name + '?\n\nThe revision agent builds its keyword campaign at 00:05 UK and makes it live inside the next 09:00–13:00 UK window (£3 a day, all day, under the rules).')) return;
    /* the word is shown at once and written behind it; a refusal puts the row back as it was */
    var before = r ? Object.assign({}, r) : null, status = decision === 'approve' ? 'approved' : decision === 'decline' ? 'declined' : 'pending';
    if (r) { r.status = status; r.decided_by = 'you'; r.decided_at = new Date().toISOString().slice(0, 19).replace('T', ' '); if (status !== 'approved') r.handed_at = ''; recount(); }
    AP.busy[id] = true; paint();
    toast(decision === 'approve' ? 'Approved: the campaign is built tonight and goes live in the morning window' : decision === 'decline' ? 'Disapproved: no PPC campaign for it' : 'Back to awaiting approval');
    api('adtoolApprovalDecide', { item_id: id, decision: decision }).then(function (res) {
      delete AP.busy[id];
      if (res && res.row && AP.data) {
        var rows = AP.data.rows || [], hit = false;
        for (var i = 0; i < rows.length; i++) if (String(rows[i].item_id) === String(id)) { rows[i] = Object.assign({}, rows[i], res.row); hit = true; }
        if (!hit) rows.push(res.row);
        recount();
      }
      paint();
    }).catch(function (e) {
      delete AP.busy[id];
      if (before && AP.data) { var rows2 = AP.data.rows || []; for (var j = 0; j < rows2.length; j++) if (String(rows2[j].item_id) === String(id)) rows2[j] = before; recount(); }
      toast('Not written: ' + ((e && e.message) || 'the engine refused') + ' — the row is back as it was'); paint();
    });
  }
  function recount() {
    if (!AP.data) return;
    var c = { pending: 0, approved: 0, built: 0, declined: 0 };
    (AP.data.rows || []).forEach(function (r) { var k = kindOf(r); if (c[k] != null) c[k]++; });
    AP.data.counts = Object.assign({}, AP.data.counts || {}, c);
  }
  function load(fresh) {
    api('adtoolApprovalBoard', { days: AP.days, fresh: fresh ? 1 : 0 }).then(function (d) { AP.data = d; AP.err = ''; paint(); }).catch(function (e) { AP.err = (e && e.message) || 'could not read'; paint(); });
    if (AP.timer) clearTimeout(AP.timer);
    AP.timer = setTimeout(function () { if ($('apvBody')) load(); }, 5 * 60 * 1000);
  }
  VIEWS.adtoolApproval = {
    label: 'New item approval', order: 52.6, roles: ROLES,
    icon: '<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/>',
    render: function () {
      return '<div class="hgroup enter d1"><h1>New item <span class="goldtext">approval</span></h1><span class="sub">every new listing with no PPC campaign waits here; what you approve is built by the revision agent for the next morning, what you disapprove never enters PPC. Open Market data under a listing to judge it.</span>' +
        '<button class="minibtn" id="apvRefresh" style="margin-left:auto">Refresh</button></div><div id="apvBody" class="enter d2"><div class="spinner"></div></div>';
    },
    init: function () { AP.data = null; AP.err = ''; var b = $('apvRefresh'); if (b) b.onclick = function () { load(true); }; load(); }
  };
})();

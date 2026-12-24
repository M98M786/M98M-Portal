/* view-adtool-listingrevisions.js — Advertising Tool · Listing revisions (owner, 24 Dec 2026).
 * "Whatever revisions you do, all of it is on record: which item ids you were given, how many you did today, yesterday
 * and this month, when the first revision was done, when the second, and the ones you were given and did not revise,
 * with the reason." The revision agent's track record, in two parts:
 *   OLD listings  the lists the owner gives the agent; the agent writes them down itself (adsListingRevisionsPush)
 *   NEW listings  the portal's own hand-overs: the keyword campaign at launch, 72 hours, 7 days
 * Everything here is the engine's answer (adtoolListingRevisions). Read-only: the page sends nothing to eBay and
 * changes nothing. Management and Ops Head. This file's own prefix is lrv-. */
(function () {
  var ROLES = ['Management', 'Ops Head'];
  var LR = { data: null, err: '', part: 'old', q: '', timer: null, lists: {}, openList: '', panel: null, openTab: 'not_revised', pick: 'all', jump: '' };
  VIEW_CSS.push(
    '.lrv-top{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin:0 0 14px}.lrv-top.four{grid-template-columns:repeat(4,minmax(0,1fr))}' +
    '@media(max-width:1250px){.lrv-top{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:900px){.lrv-top,.lrv-top.four{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
    '.lrv-tile{border:1px solid var(--gold-line);border-radius:12px;padding:12px 14px;background:var(--panel-2)}' +
    '.lrv-tile .k{font-size:10px;letter-spacing:.07em;text-transform:uppercase;color:var(--text-3);font-weight:800}' +
    '.lrv-tile .v{font-size:26px;font-weight:800;margin-top:4px;font-variant-numeric:tabular-nums}' +
    '.lrv-tile .s{font-size:11px;color:var(--text-2);font-weight:600;margin-top:2px;line-height:1.35}' +
    '.lrv-tile.ok .v{color:var(--ok)}.lrv-tile.hot .v{color:var(--bad)}.lrv-tile.gold .v{color:var(--gold-a)}.lrv-tile.go{cursor:pointer}.lrv-tile.go:hover{border-color:var(--gold-line-hi)}' +
    '.lrv-seg{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0 12px}' +
    '.lrv-segb{flex:1 1 300px;text-align:left;border:1px solid var(--gold-line);border-radius:12px;padding:12px 16px;background:var(--panel-2);color:var(--text);cursor:pointer;font:inherit}' +
    '.lrv-segb b{display:block;font-size:15px}.lrv-segb span{display:block;font-size:11.5px;color:var(--text-2);margin-top:3px;font-weight:600;line-height:1.35}' +
    '.lrv-segb.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.lrv-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 10px}' +
    '.lrv-bar input{font:inherit;font-size:13px;padding:7px 10px;border:1px solid var(--gold-line);border-radius:9px;background:var(--panel-2);color:var(--text);min-width:290px}' +
    '.lrv-panel{border:1px solid var(--gold-line);border-radius:12px;padding:14px 16px;background:var(--panel);margin-top:14px}' +
    '.lrv-panel h3{margin:0 0 4px;font-size:14px}.lrv-lead{font-size:11.5px;color:var(--text-2);font-weight:600;margin:0 0 10px;line-height:1.4}' +
    '.lrv-focus{border-color:var(--gold-a)}' +
    '.lrv-wrap{overflow:auto;max-height:72vh;border:1px solid var(--gold-line);border-radius:10px;scrollbar-width:thin;scrollbar-color:rgba(128,128,128,.5) transparent}.lrv-wrap.short{max-height:46vh}' +
    '.lrv-tbl{width:100%;border-collapse:collapse;font-size:12px}' +
    '.lrv-tbl th{position:sticky;top:0;z-index:1;text-align:left;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-2);font-weight:800;padding:7px 8px;border-bottom:1px solid var(--gold-line);background:linear-gradient(var(--panel),var(--panel)),var(--bg0);white-space:normal;vertical-align:bottom;line-height:1.3}' +
    '.lrv-tbl td{padding:7px 8px;border-bottom:1px solid rgba(128,128,128,.14);vertical-align:top}' +
    /* the shared product cell asks for 220px; these tables also carry the title in a column of its own, so it may be narrower here */
    '.lrv-tbl .adt-pc{min-width:196px}.lrv-when{white-space:nowrap}.lrv-mid{min-width:210px}.lrv-from{margin-top:5px;font-size:11.5px;line-height:1.4}' +
    '.lrv-mono{font-family:var(--mono);font-size:11.5px}.lrv-num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.lrv-pill{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.03em;padding:3px 8px;border-radius:999px;border:1px solid var(--gold-line);white-space:nowrap}' +
    '.lrv-pill.ok{color:var(--ok);border-color:var(--ok);background:var(--ok-soft)}.lrv-pill.bad{color:var(--bad);border-color:var(--bad);background:var(--bad-soft)}' +
    '.lrv-pill.wait{color:var(--warn);border-color:var(--warn);background:var(--warn-soft)}.lrv-pill.blue{color:var(--blue-2);border-color:var(--blue);background:var(--blue-soft)}.lrv-pill.off{color:var(--text-3);border-style:dashed}' +
    '.lrv-sub{font-size:11px;color:var(--text-3);font-weight:600;line-height:1.4}' +
    '.lrv-t{font-size:12px;line-height:1.4;max-width:460px}.lrv-was{color:var(--text-3)}.lrv-was s{text-decoration-color:var(--bad)}.lrv-now b{color:var(--ok);font-weight:800}' +
    '.lrv-why{max-width:520px;line-height:1.45;font-size:12px}.lrv-why b{color:var(--warn)}' +
    '.lrv-h{font-size:11.5px;line-height:1.5}.lrv-h .w{white-space:nowrap}.lrv-h b{display:inline-block;min-width:28px;color:var(--gold-a)}' +
    '.lrv-chart{display:flex;align-items:flex-end;gap:3px;height:150px;padding:6px 0 0}' +
    '.lrv-col{flex:1 1 0;min-width:14px;display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;height:100%;cursor:pointer}' +
    '.lrv-col .n{font-size:9.5px;text-align:center;color:var(--text-2);font-weight:700;line-height:1.3;min-height:12px}' +
    '.lrv-col .st{display:flex;flex-direction:column-reverse;gap:2px;border-radius:4px 4px 0 0;overflow:hidden;min-height:1px}.lrv-col .st i{display:block}' +
    /* the three series keep their own colours in every theme: the galaxy theme turns --blue into gold, which made two of the
       three read as one. Each set passed the palette check on its own surface (lightness band, colour-blind separation, contrast). */
    '.lrv-sa{background:#d28e05}.lrv-sb{background:#338ced}.lrv-sc{background:#00a888}' +
    '[data-theme="ivory"] .lrv-sa{background:#b9821f}[data-theme="ivory"] .lrv-sb{background:#1f6fc0}[data-theme="ivory"] .lrv-sc{background:#008f76}' +
    '.lrv-col .d{font-size:9.5px;text-align:center;color:var(--text-3);font-weight:700;padding-top:3px;border-top:1px solid var(--gold-line);margin-top:1px}' +
    '.lrv-col.sun .d{color:var(--bad)}.lrv-col.today .d{color:var(--gold-a)}.lrv-col:hover .st{filter:brightness(1.25)}.lrv-col:hover .d{color:var(--text)}' +
    '.lrv-leg{display:flex;gap:16px;flex-wrap:wrap;font-size:11px;color:var(--text-2);font-weight:600;margin-top:8px}.lrv-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}' +
    '.lrv-prog{height:6px;border-radius:999px;background:rgba(128,128,128,.2);overflow:hidden;display:flex;min-width:96px;margin-top:5px}.lrv-prog i{display:block;height:100%}.lrv-prog .a{background:var(--ok)}.lrv-prog .b{background:var(--bad)}.lrv-prog .c{background:var(--warn)}' +
    '.lrv-row{cursor:pointer}.lrv-row:hover td{background:rgba(128,128,128,.07)}.lrv-row.on td{background:rgba(128,128,128,.07)}' +
    '.lrv-in>td{background:rgba(128,128,128,.05);padding:10px 12px 14px}' +
    '.lrv-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:14px}' +
    '.lrv-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}' +
    '.lrv-chip{font:inherit;font-size:11.5px;font-weight:700;padding:5px 11px;border-radius:999px;border:1px solid var(--gold-line);background:var(--panel-2);color:var(--text-2);cursor:pointer}' +
    '.lrv-chip.on{border-color:var(--gold-a);color:var(--text)}.lrv-chip b{color:var(--text);margin-left:4px}.lrv-chip.still{cursor:default}' +
    '.lrv-a{color:var(--gold-a);cursor:pointer;text-decoration:none;font-weight:700}.lrv-a:hover{text-decoration:underline}' +
    '.lrv-foot{font-size:11px;color:var(--text-3);font-weight:600;margin-top:12px;line-height:1.5}'
  );

  /* ---- small words ---- */
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
  var ROAD = { list: 'from a list', '72h': 'new listing, 72 hours', '7d': 'new listing, 7 days' };
  var ROAD_SHORT = { '72h': 'at 72 hours', '7d': 'at 7 days' };
  var WHAT = { 'title+description': 'title and description', title: 'title', description: 'description only' };
  function cnt(v) { v = Number(v); return isNaN(v) ? '—' : Math.round(v).toLocaleString('en-GB'); }
  function pl(n, one, many) { return cnt(n) + ' ' + (Number(n) === 1 ? one : many); }
  function dayTxt(ymd) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(ymd || '')); return m ? Number(m[3]) + ' ' + MON[Number(m[2]) - 1] + ' ' + m[1] : '—'; }
  function dayShort(ymd) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(ymd || '')); return m ? Number(m[3]) + ' ' + MON[Number(m[2]) - 1] : '—'; }
  function monthTxt(ym) { var m = /^(\d{4})-(\d\d)/.exec(String(ym || '')); return m ? MON[Number(m[2]) - 1] + ' ' + m[1] : '—'; }
  var FMT = null;
  function ukParts(stamp) {
    /* a UTC stamp from the engine → the UK day and clock time, whatever the season */
    var s = String(stamp || '').trim().replace('T', ' ').slice(0, 19);
    if (!/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(s)) return null;
    var d = new Date(s.replace(' ', 'T') + (s.length === 16 ? ':00' : '') + 'Z');
    if (isNaN(d.getTime())) return null;
    try {
      FMT = FMT || new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
      var p = {}; FMT.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
      var hh = Number(p.hour) % 24;
      return { ymd: p.year + '-' + p.month + '-' + p.day, hm: (hh < 10 ? '0' : '') + hh + ':' + p.minute };
    } catch (e) { return { ymd: s.slice(0, 10), hm: s.slice(11, 16) }; }
  }
  function when(stamp) { var p = ukParts(stamp); return p ? dayTxt(p.ymd) + ', ' + p.hm : '—'; }
  function whenShort(stamp) { var p = ukParts(stamp); return p ? dayShort(p.ymd) + ', ' + p.hm : '—'; }
  /* the lists run before 24 Dec 2026 were written from the agent's log, which holds the day and not the time they were given */
  function givenTxt(r) { return r && r.given_at ? when(r.given_at) : (r && r.given_day ? dayTxt(r.given_day) + ', time not recorded' : '—'); }
  function hoursTxt(h) { h = Number(h); return isNaN(h) ? '' : (h < 48 ? (Math.round(h * 10) / 10) + ' h' : Math.round(h / 24) + ' days'); }
  function words(s) { return String(s || '').split(/\s+/).filter(Boolean); }
  function link(u, text) { var s = (typeof safeUrl === 'function') ? safeUrl(u) : ''; return s && /^https:\/\//i.test(s) ? '<a class="lrv-a" href="' + esc(s) + '" target="_blank" rel="noopener">' + esc(text) + '</a>' : ''; }
  function tile(label, v, sub, cls, jump) {
    return '<div class="lrv-tile ' + (cls || '') + (jump ? ' go' : '') + '"' + (jump ? ' data-lrv="jump" data-v="' + esc(jump) + '"' : '') + '><div class="k">' + esc(label) + '</div><div class="v">' + v + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') + '</div>';
  }
  function hit(text) { var q = LR.q.trim().toLowerCase(); return !q || String(text || '').toLowerCase().indexOf(q) >= 0; }

  /* ---- cells ---- */
  function recordLink(id) { return '<div class="lrv-sub"><a class="lrv-a" data-lrv="item" data-v="' + esc(id) + '">whole record</a></div>'; }
  function itemCell(r, bare) {
    /* bare: the row has a column of this listing's revisions, and the link to its whole record sits there */
    var o = { item_id: r.item_id, account: r.account, title: r.title || r.title_after || r.title_before || '', image: r.image || null };
    var cell = (typeof adtProductCell === 'function') ? adtProductCell(o, {}) : '<span class="lrv-mono">' + esc(r.item_id) + '</span> ' + esc(o.title);
    return cell + (r.listing_status && r.listing_status !== 'ACTIVE' ? ' <span class="lrv-pill off">not active on eBay now</span>' : '') + (bare ? '' : recordLink(r.item_id));
  }
  function titleCell(before, after) {
    before = String(before || ''); after = String(after || '');
    if (!before && !after) return '<span class="lrv-sub">title not recorded</span>';
    if (!after || !before || before === after) return '<div class="lrv-t">' + esc(after || before) + '</div>' + (before && after ? '<div class="lrv-sub">title unchanged</div>' : '');
    var had = {}, has = {};
    words(before).forEach(function (w) { had[w.toLowerCase()] = 1; }); words(after).forEach(function (w) { has[w.toLowerCase()] = 1; });
    return '<div class="lrv-t lrv-was">' + words(before).map(function (w) { return has[w.toLowerCase()] ? esc(w) : '<s>' + esc(w) + '</s>'; }).join(' ') + '</div>' +
      '<div class="lrv-t lrv-now">' + words(after).map(function (w) { return had[w.toLowerCase()] ? esc(w) : '<b>' + esc(w) + '</b>'; }).join(' ') + '</div>';
  }
  function whyCell(reason) {
    var s = String(reason || '').trim(); if (!s) return '<span class="lrv-sub">no reason written</span>';
    var i = s.indexOf(':');
    return '<div class="lrv-why">' + (i > 0 && i <= 60 ? '<b>' + esc(s.slice(0, i)) + '</b>' + esc(s.slice(i)) : esc(s)) + '</div>';
  }
  function histCell(id, H, full) {
    /* full: the long words (the whole record of one listing). In a table column a revision that came from a list is the
       plain case and is left unmarked; the two new-listing revisions are named. The tooltip always says which. */
    var h = (H || {})[id] || [];
    if (!h.length) return '<span class="lrv-sub">no revision on record</span>';
    return h.slice(0, 6).map(function (x, i) {
      var road = ROAD[x[1]] || x[1], tag = full ? road : (ROAD_SHORT[x[1]] || '');
      return '<div class="lrv-h" title="' + esc(ORD[i] + ' revision, ' + road) + '"><span class="w"><b>' + ORD[i] + '</b> ' + esc(when(x[0])) + '</span>' + (tag ? ' <span class="lrv-sub">' + esc(tag) + '</span>' : '') + '</div>';
    }).join('') + (h.length > 6 ? '<div class="lrv-sub">and ' + (h.length - 6) + ' more</div>' : '');
  }
  function resultCell(r) {
    if (r.outcome === 'revised') return '<span class="lrv-pill ok">Revised</span><div class="lrv-sub">' + esc(WHAT[r.what] || 'what changed was not recorded') + '</div>';
    if (r.outcome === 'not_revised') return '<span class="lrv-pill bad">Not revised</span>';
    return '<span class="lrv-pill wait">Waiting</span>';
  }
  function campCell(r) {
    var out = '';
    if (r.campaign_action === 'sqr_built') out = '<span class="lrv-pill blue" title="Moved into a keyword (SQR) campaign of its own">New campaign</span>' + (r.campaign_id ? '<div class="lrv-sub lrv-mono">' + esc(r.campaign_id) + '</div>' : '') + ((r.keywords || r.negatives) ? '<div class="lrv-sub">' + pl(r.keywords, 'keyword', 'keywords') + ', ' + pl(r.negatives, 'negative', 'negatives') + '</div>' : '');
    else if (r.campaign_action === 'kept') out = '<span class="lrv-pill" title="Kept in the campaign it was in">Same campaign</span>' + (r.campaign_id ? '<div class="lrv-sub lrv-mono">' + esc(r.campaign_id) + '</div>' : '');
    else if (r.campaign_action === 'none') out = '<span class="lrv-sub">no campaign work</span>';
    else out = '<span class="lrv-sub">—</span>';
    if (r.ads_removed) out += '<div class="lrv-sub">' + pl(r.ads_removed, 'old ad', 'old ads') + ' taken out</div>';
    return out;
  }
  function listName(id, titles) { return esc((titles || {})[id] || id); }
  /* the table every OLD-part answer uses: latest revisions, a list's listings, a day's revisions, one listing's record */
  function givenCell(r) { return r.given_at ? esc(when(r.given_at)) : (r.given_day ? esc(dayTxt(r.given_day)) + '<div class="lrv-sub">time not recorded</div>' : '—'); }
  function oldTable(rows, H, o) {
    o = o || {};
    var S = o.sales || null, titles = o.titles || {};
    if (!rows.length) return '<div class="lrv-sub" style="padding:8px 2px">' + esc(o.none || 'Nothing here.') + '</div>';
    /* o.list: the rows come from more than one list, so each names its list. o.one: the table is about ONE listing (its
       whole record), so the listing and its revisions are said once above it. With the order counts on, they take the
       place of the revisions column: the table has to fit the page beside the side menu. */
    var listLink = function (r) { return '<a class="lrv-a" data-lrv="list" data-v="' + esc(r.list_id) + '">' + listName(r.list_id, titles) + '</a>'; };
    var head = '<th>' + (o.one ? 'List, and what was asked' : o.list ? 'Listing, its list, and what was asked' : 'Listing, and what was asked') + '</th><th>Result</th><th>When (UK time)</th><th>Title before and after, or the reason</th><th>Campaign</th>' +
      (S ? '<th class="lrv-num">Orders, ' + S.days + ' days before</th><th class="lrv-num">Orders after</th>' : (o.one ? '' : '<th title="A revision at 72 hours or at 7 days was a new-listing revision; the others came from a list">Every revision of this listing</th>'));
    var body = rows.map(function (r) {
      var mid = r.outcome === 'revised' ? titleCell(r.title_before, r.title_after) : r.outcome === 'not_revised' ? whyCell(r.reason) : '<span class="lrv-sub">given, not started yet</span>';
      var given = r.given_at ? when(r.given_at) : (r.given_day ? dayTxt(r.given_day) : '');
      var at = (r.outcome === 'revised' ? esc(when(r.revised_at)) : '') + (given ? '<div class="lrv-sub">given ' + esc(given) + '</div>' : '') +
        (r.rest_until ? '<div class="lrv-sub">title rests until ' + esc(dayTxt(r.rest_until)) + '</div>' : '') + (r.review_due ? '<div class="lrv-sub">review due ' + esc(dayTxt(r.review_due)) + '</div>' : '');
      var first = o.one ? listLink(r) + (r.ask ? '<div class="lrv-sub">Asked: ' + esc(r.ask) + '</div>' : '')
        : itemCell(r, !S) + '<div class="lrv-from">' + (o.list ? '<div>' + listLink(r) + '</div>' : '') + (r.ask ? '<div class="lrv-sub">' + esc(r.ask) + '</div>' : '') + '</div>';
      var s = S ? (S.items || {})[r.item_id] : null;
      return '<tr><td>' + first + '</td><td>' + resultCell(r) + '</td><td class="lrv-when">' + at + '</td><td class="lrv-mid">' + mid + (r.note ? '<div class="lrv-sub">' + esc(r.note) + '</div>' : '') + '</td><td>' + campCell(r) + '</td>' +
        (S ? (s ? '<td class="lrv-num">' + cnt(s.before_orders) + '<div class="lrv-sub">' + pl(s.before_units, 'unit', 'units') + '</div></td><td class="lrv-num">' + (s.after_days ? cnt(s.after_orders) + '<div class="lrv-sub">' + pl(s.after_units, 'unit', 'units') + ' in ' + pl(s.after_days, 'day', 'days') + '</div>' : '<span class="lrv-sub">no whole day yet</span>') + '</td>' : '<td class="lrv-num">—</td><td class="lrv-num">—</td>')
          : (o.one ? '' : '<td>' + histCell(r.item_id, H) + recordLink(r.item_id) + '</td>')) + '</tr>';
    }).join('');
    return '<div class="lrv-wrap"><table class="lrv-tbl"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>';
  }
  function stageCell(x, which) {
    if (!x) return '<span class="lrv-sub">' + (which === 'launch' ? 'not handed over for a campaign' : 'not handed over') + '</span>';
    var d = x.detail, out = '';
    if (x.state === 'done') {
      if (which === 'launch') out = '<span class="lrv-pill ok">Campaign built</span>';
      else if (d && d.outcome === 'not_revised') out = '<span class="lrv-pill off">Handed back, listing unchanged</span>';
      else if (d && d.outcome === 'revised') out = '<span class="lrv-pill ok">Revised</span> <span class="lrv-sub">' + esc(WHAT[d.what] || '') + '</span>';
      else out = '<span class="lrv-pill ok">Handed back</span> <span class="lrv-sub">what changed was not recorded</span>';
      out += '<div class="lrv-sub">given ' + esc(whenShort(x.handed_at)) + ' → back ' + esc(whenShort(x.back_at)) + '</div>';
    } else if (x.state === 'waiting') out = '<span class="lrv-pill wait">Waiting' + (x.hours != null ? ' ' + esc(hoursTxt(x.hours)) : '') + '</span><div class="lrv-sub">given ' + esc(whenShort(x.handed_at)) + '</div>';
    else if (x.state === 'not_revised') out = '<span class="lrv-pill bad">Not revised</span>' + whyCell(x.reason) + '<div class="lrv-sub">given ' + esc(whenShort(x.handed_at)) + '</div>';
    else out = '<span class="lrv-pill off">Closed, no revision</span><div class="lrv-sub">' + esc(x.reason) + '</div><div class="lrv-sub">given ' + esc(whenShort(x.handed_at)) + '</div>';
    if (d) {
      if (d.outcome === 'revised' && (d.title_before || d.title_after)) out += titleCell(d.title_before, d.title_after);
      if (d.outcome === 'not_revised' && d.reason) out += whyCell(d.reason);
      if (d.campaign_action === 'sqr_built') out += '<div class="lrv-sub">keyword campaign <span class="lrv-mono">' + esc(d.campaign_id || x.campaign_id || '') + '</span>' + ((d.keywords || d.negatives) ? ': ' + pl(d.keywords, 'keyword', 'keywords') + ', ' + pl(d.negatives, 'negative', 'negatives') : '') + '</div>';
      else if (x.campaign_id) out += '<div class="lrv-sub">campaign <span class="lrv-mono">' + esc(x.campaign_id) + '</span></div>';
      if (d.note) out += '<div class="lrv-sub">' + esc(d.note) + '</div>';
    } else {
      if (x.campaign_id) out += '<div class="lrv-sub">campaign <span class="lrv-mono">' + esc(x.campaign_id) + '</span></div>';
      if (x.note && x.state === 'done') out += '<div class="lrv-sub">' + esc(x.note) + '</div>';
    }
    return out;
  }
  function freshTable(rows, o) {
    o = o || {};
    if (!rows.length) return '<div class="lrv-sub" style="padding:8px 2px">' + esc(o.none || 'Nothing here.') + '</div>';
    return '<div class="lrv-wrap"><table class="lrv-tbl"><thead><tr><th>Listing</th><th>Live since</th><th>Keyword campaign at launch</th><th>First revision, 72 hours</th><th>Second revision, 7 days</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>' + itemCell(r) + (r.protected ? ' <span class="lrv-pill">protected top seller</span>' : '') + '</td><td>' + (r.live_day ? esc(dayTxt(r.live_day)) : '<span class="lrv-sub">—</span>') + '</td><td>' + stageCell(r.launch, 'launch') + '</td><td>' + stageCell(r.rev1, 'rev1') + '</td><td>' + stageCell(r.rev2, 'rev2') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  /* ---- the top: both parts together ---- */
  function paintTop(D) {
    var A = D.all || {}, O = (D.old || {}).totals || {}, N = (D.fresh || {}).totals || {};
    var freshNot = (N.not_revised || 0) + (N.closed || 0) + (N.rev1_unchanged || 0) + (N.rev2_unchanged || 0);
    var notDone = (O.not_revised || 0) + freshNot, waiting = (O.pending || 0) + (N.waiting || 0);
    var split = function (a, b) { return cnt(a) + ' old listings · ' + cnt(b) + ' new listings'; };
    return '<div class="lrv-top">' +
      tile('Revised today', cnt(A.revised_today), split(O.revised_today, N.revised_today), 'ok') +
      tile('Revised yesterday', cnt(A.revised_yesterday), split(O.revised_yesterday, N.revised_yesterday)) +
      tile('Revised this month', cnt(A.revised_month), (A.per_working_day == null ? '' : esc(String(A.per_working_day)) + ' a working day · ') + pl(D.working_days_month, 'working day', 'working days') + ' so far', 'gold') +
      tile('Listings revised', cnt(A.listings_revised), 'different listings, all on record · ' + cnt(A.revised_twice) + ' revised twice or more' + (O.first_at ? ' · since ' + esc(dayTxt((ukParts(O.first_at) || {}).ymd)) : '')) +
      tile('Given, not revised', cnt(notDone), notDone ? split(O.not_revised, freshNot) + ' · each with its reason' : 'none', notDone ? 'hot' : 'ok', 'why') +
      tile('Waiting now', cnt(waiting), split(O.pending, N.waiting) + (N.waiting_over_24h ? ' · <b style="color:var(--bad)">' + cnt(N.waiting_over_24h) + ' over 24 hours</b>' : ''), waiting ? '' : 'ok', 'waiting') +
      '</div>';
  }
  function paintChart(D) {
    var days = D.days || [], max = 1;
    days.forEach(function (d) { var t = d.old + d.rev1 + d.rev2; if (t > max) max = t; });
    var px = function (v) { return v ? Math.max(2, Math.round(v / max * 104)) : 0; };
    var cols = days.map(function (d) {
      var t = d.old + d.rev1 + d.rev2;
      var tip = dayTxt(d.day) + (d.sunday ? ' (Sunday)' : '') + ': ' + d.old + ' old listings, ' + d.rev1 + ' at 72 hours, ' + d.rev2 + ' at 7 days' + (d.built ? '; ' + d.built + ' keyword campaigns built' : '') + (d.given ? '; ' + d.given + ' given in lists' : '');
      return '<div class="lrv-col' + (d.sunday ? ' sun' : '') + (d.day === D.today ? ' today' : '') + '" data-lrv="day" data-v="' + esc(d.day) + '" title="' + esc(tip) + '"><div class="n">' + (t || '') + '</div><div class="st">' +
        (d.old ? '<i class="lrv-sa" style="height:' + px(d.old) + 'px"></i>' : '') + (d.rev1 ? '<i class="lrv-sb" style="height:' + px(d.rev1) + 'px"></i>' : '') + (d.rev2 ? '<i class="lrv-sc" style="height:' + px(d.rev2) + 'px"></i>' : '') + '</div><div class="d">' + Number(String(d.day).slice(8, 10)) + '</div></div>';
    }).join('');
    return '<div class="lrv-panel"><h3>Revisions a day, the last 35 days</h3><div class="lrv-lead">Press a day to see every listing revised on it. Sundays are in red: not a working day.</div><div class="lrv-chart">' + cols + '</div>' +
      '<div class="lrv-leg"><span><i class="lrv-sa"></i>Old listings, from the lists given</span><span><i class="lrv-sb"></i>New listings, first revision (72 hours)</span><span><i class="lrv-sc"></i>New listings, second revision (7 days)</span></div></div>';
  }

  /* ---- the panel a search, a day or a month opens ---- */
  function paintPanel(D) {
    var P = LR.panel; if (!P) return '';
    var close = '<button class="minibtn" data-lrv="close" style="float:right">Close</button>';
    if (P.loading) return '<div class="lrv-panel lrv-focus" id="lrvPanel">' + close + '<h3>' + esc(P.title) + '</h3><div class="spinner"></div></div>';
    if (P.err) return '<div class="lrv-panel lrv-focus" id="lrvPanel">' + close + '<h3>' + esc(P.title) + '</h3><div class="empty">' + esc(P.err) + '</div></div>';
    var X = P.data || {}, h = '<div class="lrv-panel lrv-focus" id="lrvPanel">' + close;
    if (P.kind === 'item') {
      var L = X.listing || {}, n = ((X.history || {})[X.item_id] || []).length;
      h += '<h3>The whole record of ' + esc(X.item_id) + '</h3><div class="lrv-lead">' + (X.listing ? esc(L.title) + ' · ' + esc(L.account) + (L.status && L.status !== 'ACTIVE' ? ' · not active on eBay now' : '') : 'The portal does not hold this listing.') + '</div>';
      if (!(X.rows || []).length && !X.fresh) h += '<div class="empty">Nothing on record for this item id: it was on no list given to the agent, and the portal never handed it over as a new listing.</div>';
      else {
        h += '<div class="lrv-lead"><b>' + pl(n, 'revision', 'revisions') + ' on record.</b></div>' + histCell(X.item_id, X.history, true);
        if ((X.rows || []).length) h += '<h3 style="margin-top:12px">Each time it was given in a list</h3>' + oldTable(X.rows, X.history, { list: true, one: true, titles: X.list_titles });
        if (X.fresh) h += '<h3 style="margin-top:12px">As a new listing</h3>' + freshTable([X.fresh]);
      }
    } else {
      var o = (X.rows || []).length, f = (X.fresh || []).length;
      h += '<h3>' + esc(P.title) + '</h3><div class="lrv-lead">' + pl(o, 'old listing', 'old listings') + ' revised from the lists given' + (X.capped ? ' (the first ' + o + ' shown)' : '') + ' · ' + pl(f, 'new listing', 'new listings') + ' handed back by the agent.</div>';
      h += '<h3 style="margin-top:6px">Old listings</h3>' + oldTable(X.rows || [], X.history, { list: true, titles: X.list_titles, none: 'No old listing was revised in these days.' });
      h += '<h3 style="margin-top:12px">New listings handed back</h3>' + freshTable(X.fresh || [], { none: 'No new listing was handed back in these days.' });
    }
    return h + '</div>';
  }

  /* ---- OLD listings ---- */
  function paintOld(D) {
    var O = D.old || {}, T = O.totals || {}, H = D.history || {}, titles = D.list_titles || {};
    var h = '<div class="lrv-top four">' +
      tile('Given to the agent', cnt(T.given), 'on ' + pl(T.lists, 'list', 'lists') + ' · ' + cnt(T.items) + ' different listings<br>today ' + cnt(T.given_today) + ' · yesterday ' + cnt(T.given_yesterday) + ' · this month ' + cnt(T.given_month)) +
      tile('Revised', cnt(T.revised), 'today ' + cnt(T.revised_today) + ' · yesterday ' + cnt(T.revised_yesterday) + ' · this month ' + cnt(T.revised_month) + '<br>' + cnt(T.title_changed) + ' with a new title · ' + cnt(T.description_only) + ' description only', 'ok') +
      tile('Not revised', cnt(T.not_revised), T.not_revised ? 'each one with its reason' : 'none', T.not_revised ? 'hot' : 'ok', 'why') +
      tile('Waiting', cnt(T.pending), 'given, not started yet', T.pending ? '' : 'ok', 'waiting') +
      tile('Keyword campaigns built', cnt(T.campaigns_built), 'a listing moved into its own keyword (SQR) campaign<br>' + cnt(T.kept_in_campaign) + ' kept in the campaign they were in') +
      tile('Old ads taken out', cnt(T.ads_removed), 'one listing, one campaign: a listing that gets its keyword campaign leaves the old ones') +
      tile('Titles resting', cnt(T.resting), 'a revised title is left alone for 30 days') +
      tile('Given to revised', T.hours_median == null ? '—' : esc(hoursTxt(T.hours_median)), 'the middle listing, where both times are on record') +
      '</div>';
    /* the lists */
    var lists = O.lists || [];
    h += '<div class="lrv-panel"><h3>The lists given to the agent</h3><div class="lrv-lead">Newest first. Press a list to see every listing on it: what was asked, what was done and when, and the reason where nothing was done.</div>';
    if (!lists.length) h += '<div class="empty">No list is on record yet.</div>';
    else {
      h += '<div class="lrv-wrap short"><table class="lrv-tbl"><thead><tr><th>Given (UK time)</th><th>List</th><th>Accounts</th><th class="lrv-num">Given</th><th class="lrv-num">Revised</th><th class="lrv-num">Not revised</th><th class="lrv-num">Waiting</th><th>Done</th><th>First and last revision</th><th>Result page</th></tr></thead><tbody>';
      lists.forEach(function (L) {
        var on = LR.openList === L.list_id, tot = L.n || 0;
        var w = function (v) { return tot ? (v / tot * 100).toFixed(1) : 0; };
        h += '<tr class="lrv-row' + (on ? ' on' : '') + '" data-lrv="list" data-v="' + esc(L.list_id) + '"><td class="lrv-when">' + (L.given_at ? esc(when(L.given_at)) : esc(dayTxt(L.given_day)) + '<div class="lrv-sub">time not recorded</div>') + '</td><td style="min-width:220px"><b>' + esc(L.title || L.list_id) + '</b>' + (L.asked ? '<div class="lrv-sub">' + esc(L.asked) + '</div>' : '') + '</td><td style="min-width:108px">' + esc(L.accounts || '—') + '</td>' +
          '<td class="lrv-num">' + cnt(L.items_given || tot) + (L.items_given && tot !== L.items_given ? '<div class="lrv-sub">' + cnt(tot) + ' on record</div>' : '') + '</td><td class="lrv-num">' + cnt(L.revised) + '</td><td class="lrv-num">' + (L.not_revised ? '<b style="color:var(--bad)">' + cnt(L.not_revised) + '</b>' : '0') + '</td><td class="lrv-num">' + (L.pending ? '<b style="color:var(--warn)">' + cnt(L.pending) + '</b>' : '0') + '</td>' +
          '<td>' + (L.status === 'done' && !L.pending ? '<span class="lrv-pill ok">Finished</span>' : '<span class="lrv-pill wait">Open</span>') + '<div class="lrv-prog" title="' + esc(L.revised + ' revised, ' + L.not_revised + ' not revised, ' + L.pending + ' waiting') + '"><i class="a" style="width:' + w(L.revised) + '%"></i><i class="b" style="width:' + w(L.not_revised) + '%"></i><i class="c" style="width:' + w(L.pending) + '%"></i></div></td>' +
          '<td class="lrv-when">' + (L.first_at ? esc(whenShort(L.first_at)) + (L.last_at && L.last_at !== L.first_at ? '<div>→ ' + esc(whenShort(L.last_at)) + '</div>' : '') : '<span class="lrv-sub">—</span>') + '</td><td class="lrv-when">' + (link(L.page_url, 'Open ↗') || '<span class="lrv-sub">—</span>') + '</td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '</div>';
    /* the list that is open: every listing on it, in its own panel so no table sits inside another */
    if (LR.openList) {
      var cur = lists.filter(function (L) { return L.list_id === LR.openList; })[0] || { list_id: LR.openList, title: titles[LR.openList] || LR.openList }, st = LR.lists[LR.openList] || { loading: true };
      h += '<div class="lrv-panel lrv-focus" id="lrvList"><button class="minibtn" data-lrv="shut" style="float:right">Close</button><h3>' + esc(cur.title || cur.list_id) + '</h3>' +
        '<div class="lrv-lead">Given ' + esc(givenTxt(cur)) + (cur.asked ? ' · ' + esc(cur.asked) : '') + (cur.note ? '<br>' + esc(cur.note) : '') + '</div>';
      if (st.loading) h += '<div class="spinner"></div>';
      else if (st.err) h += '<div class="empty">' + esc(st.err) + '</div>';
      else h += '<div class="lrv-bar"><b>' + pl((st.data.rows || []).length, 'listing', 'listings') + ' on this list</b>' +
        (st.sales ? '<span class="lrv-sub">Orders are counted over ' + st.sales.days + ' whole days before the revision day and the whole days after it, up to ' + esc(dayTxt(st.sales.upto)) + '. Other things moved in those days too, so this is a count, not a cause.</span>'
          : '<button class="minibtn" data-lrv="sales" data-v="' + esc(cur.list_id) + '">' + (st.salesLoading ? 'Counting…' : 'Count orders before and after') + '</button>') +
        (st.salesErr ? '<span class="lrv-sub" style="color:var(--bad)">' + esc(st.salesErr) + '</span>' : '') + '</div>' + oldTable(st.data.rows || [], st.data.history, { sales: st.sales, titles: titles });
      h += '</div>';
    }
    /* given, not revised or still waiting */
    var open = O.open || [], nr = open.filter(function (r) { return r.outcome === 'not_revised'; }), pe = open.filter(function (r) { return r.outcome !== 'not_revised'; });
    var tab = LR.openTab === 'pending' ? 'pending' : 'not_revised', shown = (tab === 'pending' ? pe : nr).filter(function (r) { return hit(r.item_id + ' ' + r.account + ' ' + r.title + ' ' + r.reason + ' ' + (titles[r.list_id] || '')); });
    h += '<div class="lrv-panel" id="lrvOpen"><h3>Given, and not revised</h3><div class="lrv-lead">Every listing that was on a list and was not revised, with the reason the agent wrote. Nothing is dropped from a list quietly.</div>' +
      '<div class="lrv-chips"><button class="lrv-chip' + (tab === 'not_revised' ? ' on' : '') + '" data-lrv="tab" data-v="not_revised">Not revised<b>' + cnt(T.not_revised) + '</b></button><button class="lrv-chip' + (tab === 'pending' ? ' on' : '') + '" data-lrv="tab" data-v="pending">Waiting<b>' + cnt(T.pending) + '</b></button>' +
      (tab === 'not_revised' ? (O.reasons || []).map(function (x) { return '<span class="lrv-chip still">' + esc(x.kind) + '<b>' + cnt(x.n) + '</b></span>'; }).join('') : '') + '</div>';
    if (!shown.length) h += '<div class="lrv-sub" style="padding:8px 2px">' + (tab === 'pending' ? 'Nothing is waiting.' : 'Every listing given so far was revised.') + '</div>';
    else h += '<div class="lrv-wrap"><table class="lrv-tbl"><thead><tr><th>Listing, its list, and what was asked</th><th>Given (UK time)</th><th>' + (tab === 'pending' ? 'State' : 'Why it was not revised') + '</th><th>Campaign</th><th title="A revision at 72 hours or at 7 days was a new-listing revision; the others came from a list">Every revision of this listing</th></tr></thead><tbody>' +
      shown.map(function (r) { return '<tr><td>' + itemCell(r, true) + '<div class="lrv-from"><div><a class="lrv-a" data-lrv="list" data-v="' + esc(r.list_id) + '">' + listName(r.list_id, titles) + '</a></div>' + (r.ask ? '<div class="lrv-sub">' + esc(r.ask) + '</div>' : '') + '</div></td><td class="lrv-when">' + givenCell(r) + '</td><td class="lrv-mid">' + (tab === 'pending' ? '<span class="lrv-pill wait">Waiting</span>' : whyCell(r.reason)) + (r.note ? '<div class="lrv-sub">' + esc(r.note) + '</div>' : '') + '</td><td>' + campCell(r) + '</td><td>' + histCell(r.item_id, H) + recordLink(r.item_id) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    h += '</div>';
    /* latest revisions */
    var recent = (O.recent || []).filter(function (r) { return hit(r.item_id + ' ' + r.account + ' ' + r.title + ' ' + r.title_before + ' ' + r.title_after + ' ' + (titles[r.list_id] || '')); });
    h += '<div class="lrv-panel"><h3>The latest revisions</h3><div class="lrv-lead">Newest first' + ((O.recent || []).length >= ((D.limits || {}).recent || 200) ? ', the last ' + (O.recent || []).length + '. Older ones are under their list, under their day in the chart, or under the item id in the find box' : '') + '. Words added to a title are in green; words taken out are struck through.</div>' +
      oldTable(recent, H, { list: true, titles: titles, none: LR.q ? 'No revision here matches the find box.' : 'No revision is on record yet.' }) + '</div>';
    /* by account, by month */
    h += '<div class="lrv-two"><div class="lrv-panel"><h3>By account</h3><div class="lrv-wrap"><table class="lrv-tbl"><thead><tr><th>Account</th><th class="lrv-num">Given</th><th class="lrv-num">Revised</th><th class="lrv-num">New title</th><th class="lrv-num">Not revised</th><th class="lrv-num">Waiting</th><th class="lrv-num">Campaigns built</th></tr></thead><tbody>' +
      ((O.by_account || []).map(function (a) { return '<tr><td><b>' + esc(a.account || '—') + '</b></td><td class="lrv-num">' + cnt(a.given) + '</td><td class="lrv-num">' + cnt(a.revised) + '</td><td class="lrv-num">' + cnt(a.title_changed) + '</td><td class="lrv-num">' + cnt(a.not_revised) + '</td><td class="lrv-num">' + cnt(a.pending) + '</td><td class="lrv-num">' + cnt(a.campaigns_built) + '</td></tr>'; }).join('') || '<tr><td colspan="7" class="lrv-sub">Nothing yet.</td></tr>') + '</tbody></table></div></div>' +
      '<div class="lrv-panel"><h3>By month</h3><div class="lrv-lead">Press a month to see its revisions.</div><div class="lrv-wrap"><table class="lrv-tbl"><thead><tr><th>Month</th><th class="lrv-num">Given</th><th class="lrv-num">Revised</th><th class="lrv-num">New title</th><th class="lrv-num">Not revised</th></tr></thead><tbody>' +
      ((O.months || []).map(function (m) { return '<tr class="lrv-row" data-lrv="month" data-v="' + esc(m.month) + '"><td><b>' + esc(monthTxt(m.month)) + '</b></td><td class="lrv-num">' + cnt(m.given) + '</td><td class="lrv-num">' + cnt(m.revised) + '</td><td class="lrv-num">' + cnt(m.title_changed) + '</td><td class="lrv-num">' + cnt(m.not_revised) + '</td></tr>'; }).join('') || '<tr><td colspan="5" class="lrv-sub">Nothing yet.</td></tr>') + '</tbody></table></div></div></div>';
    /* coming up */
    var rvLine = function (x) { return '<div class="lrv-h"><b style="min-width:92px">' + esc(dayTxt(x.day)) + '</b> <a class="lrv-a" data-lrv="list" data-v="' + esc(x.list_id) + '">' + listName(x.list_id, titles) + '</a> <span class="lrv-sub">' + pl(x.n, 'listing', 'listings') + '</span></div>'; };
    var rvNext = (O.reviews || []).filter(function (x) { return String(x.day) >= String(D.today || ''); }), rvPast = (O.reviews || []).filter(function (x) { return String(x.day) < String(D.today || ''); });
    h += '<div class="lrv-two"><div class="lrv-panel"><h3>Reviews coming up</h3><div class="lrv-lead">The agent looks at a revised listing again about 14 days after the revision. These are the days each list falls due: ' + cnt(T.reviews_due_14d) + ' listings in the next 14 days. Whether a review was carried out is not on record here.</div>' +
      (rvNext.map(rvLine).join('') || '<div class="lrv-sub">None coming up.</div>') + (rvPast.length ? '<div class="lrv-sub" style="margin:10px 0 4px">Fell due in the last 7 days</div>' + rvPast.map(rvLine).join('') : '') + '</div>' +
      '<div class="lrv-panel"><h3>Titles free to change again</h3><div class="lrv-lead">A revised title rests for 30 days. These are the days the resting titles come free.</div>' +
      ((O.rest_free || []).map(function (x) { return '<div class="lrv-h"><b style="min-width:92px">' + esc(dayTxt(x.day)) + '</b> <span class="lrv-sub">' + pl(x.n, 'title', 'titles') + '</span></div>'; }).join('') || '<div class="lrv-sub">No title is resting.</div>') + '</div></div>';
    return h;
  }

  /* ---- NEW listings ---- */
  function freshPick(r, f) {
    var st = [r.rev1, r.rev2], any = function (fn) { return st.some(function (x) { return !!x && fn(x); }); };
    if (f === 'waiting') return any(function (x) { return x.state === 'waiting'; }) || (!!r.launch && r.launch.state === 'waiting');
    if (f === 'not_revised') return any(function (x) { return x.state === 'not_revised' || x.state === 'closed'; });
    if (f === 'unchanged') return any(function (x) { return x.state === 'done' && !!x.detail && x.detail.outcome === 'not_revised'; });
    if (f === 'revised') return any(function (x) { return x.state === 'done' && !(x.detail && x.detail.outcome === 'not_revised'); });
    return true;
  }
  function paintFresh(D) {
    var F = D.fresh || {}, N = F.totals || {}, rows = F.rows || [];
    var h = '<div class="lrv-top">' +
      tile('New listings', cnt(N.listings), 'handed over by the portal · ' + pl(N.handed, 'hand-over', 'hand-overs') + ' in all') +
      tile('Campaigns built', cnt((N.built || 0) + (N.campaigns_at_revision || 0)), 'keyword campaigns: ' + cnt(N.built) + ' at launch (' + cnt(N.built_today) + ' today) · ' + cnt(N.campaigns_at_revision) + ' at a 72-hour or 7-day revision · ' + cnt(N.to_build) + ' to build', 'ok') +
      tile('First revision', cnt(N.rev1_revised), 'at 72 hours · of ' + cnt(N.rev1_given) + ' given · ' + cnt(N.rev1_unchanged) + ' handed back unchanged', 'ok') +
      tile('Second revision', cnt(N.rev2_revised), 'at 7 days · of ' + cnt(N.rev2_given) + ' given · ' + cnt(N.rev2_unchanged) + ' handed back unchanged', 'ok') +
      tile('Not revised', cnt((N.not_revised || 0) + (N.closed || 0)), cnt(N.not_revised) + ' left by the agent with a reason · ' + cnt(N.closed) + ' closed because the listing or the rules moved on', N.not_revised ? 'hot' : '') +
      tile('Waiting now', cnt(N.waiting), N.waiting_over_24h ? '<b style="color:var(--bad)">' + cnt(N.waiting_over_24h) + ' waiting over 24 hours</b>' : 'none over 24 hours', N.waiting ? '' : 'ok') +
      '</div>';
    var picks = [['all', 'Every listing'], ['waiting', 'Waiting'], ['revised', 'Revised'], ['unchanged', 'Handed back unchanged'], ['not_revised', 'Not revised']];
    var shown = rows.filter(function (r) { return freshPick(r, LR.pick) && hit(r.item_id + ' ' + r.account + ' ' + r.title); });
    h += '<div class="lrv-panel"><h3>New listings, hand-over by hand-over</h3><div class="lrv-lead">The portal hands a new listing to the agent three times: at launch for its keyword campaign, at 72 hours for the first revision, and at 7 days for the second. ' +
      'Showing the ' + cnt(rows.length) + ' with the newest activity of ' + cnt(N.listings) + '; find any other by its item id. The live queue is on <a class="lrv-a" href="#adtoolRevisions">Revision updates</a>.</div>' +
      '<div class="lrv-chips">' + picks.map(function (p) { return '<button class="lrv-chip' + (LR.pick === p[0] ? ' on' : '') + '" data-lrv="pick" data-v="' + p[0] + '">' + esc(p[1]) + '<b>' + cnt(rows.filter(function (r) { return freshPick(r, p[0]); }).length) + '</b></button>'; }).join('') + '</div>' +
      freshTable(shown, { none: LR.q ? 'No listing here matches the find box.' : 'No new listing has been handed over yet.' }) + '</div>';
    return h;
  }

  /* ---- paint, load, act ---- */
  function paint() {
    var box = $('lrvBody'); if (!box) return;
    if (LR.err && !LR.data) { box.innerHTML = '<div class="empty">The record could not load: ' + esc(LR.err) + '</div>'; return; }
    var D = LR.data; if (!D) { box.innerHTML = '<div class="spinner"></div>'; return; }
    var O = (D.old || {}).totals || {}, N = (D.fresh || {}).totals || {}, q = LR.q.trim(), isId = /^\d{9,14}$/.test(q.replace(/\s/g, ''));
    var h = paintTop(D) + paintChart(D) +
      '<div class="lrv-bar" style="margin-top:14px"><input id="lrvQ" type="search" placeholder="Find an item id, a title or an account" value="' + esc(LR.q) + '">' +
      (isId ? '<button class="minibtn" data-lrv="item" data-v="' + esc(q.replace(/\s/g, '')) + '">Open the whole record of ' + esc(q.replace(/\s/g, '')) + '</button>' : '<span class="lrv-sub">Type an item id and press Enter for its whole record: every time it was given and every revision.</span>') +
      '<span class="lrv-sub" style="margin-left:auto">Engine time ' + esc(D.now_uk || '') + ' UK · refreshes every 5 minutes</span></div>' +
      paintPanel(D) +
      '<div class="lrv-seg"><button class="lrv-segb' + (LR.part === 'old' ? ' on' : '') + '" data-lrv="part" data-v="old"><b>Old listing revisions</b><span>The lists given to the agent · ' + cnt(O.revised) + ' revised of ' + cnt(O.given) + ' given · ' + cnt(O.not_revised) + ' not revised · ' + cnt(O.pending) + ' waiting</span></button>' +
      '<button class="lrv-segb' + (LR.part === 'new' ? ' on' : '') + '" data-lrv="part" data-v="new"><b>New listing revisions</b><span>Handed over by the portal at 72 hours and 7 days · ' + cnt((N.rev1_revised || 0) + (N.rev2_revised || 0)) + ' revised of ' + cnt((N.rev1_given || 0) + (N.rev2_given || 0)) + ' given · ' + cnt((N.rev1_unchanged || 0) + (N.rev2_unchanged || 0)) + ' handed back unchanged · ' + cnt(N.waiting) + ' waiting</span></button></div>' +
      (LR.part === 'new' ? paintFresh(D) : paintOld(D)) +
      '<div class="lrv-foot">' + esc((D.rules || {}).old || '') + '. ' + esc((D.rules || {}).fresh || '') + '. ' + esc((D.rules || {}).day || '') + '; ' + esc((D.rules || {}).month || '') + '. ' + esc((D.rules || {}).ebay || '') + '.' + (LR.err ? ' <span style="color:var(--bad)">The last refresh failed (' + esc(LR.err) + '); this is the answer before it.</span>' : '') + '</div>';
    box.innerHTML = h;
    var inp = $('lrvQ');
    if (inp) {
      inp.oninput = function () { LR.q = this.value; paint(); var again = $('lrvQ'); if (again) { again.focus(); try { again.setSelectionRange(again.value.length, again.value.length); } catch (e) {} } };
      inp.onkeydown = function (e) { if (e.key === 'Enter') { var id = String(this.value || '').replace(/\D/g, ''); if (/^\d{9,14}$/.test(id)) openItem(id); } };
    }
    if (LR.jump) { var el = $(LR.jump); LR.jump = ''; if (el && el.scrollIntoView) { try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { el.scrollIntoView(); } } }
  }
  function ask(payload) { return api('adtoolListingRevisions', payload); }
  function fail(e) { return (e && e.message) || 'could not read'; }
  function openItem(id) {
    LR.panel = { kind: 'item', title: 'The whole record of ' + id, loading: true }; LR.jump = 'lrvPanel'; paint();
    ask({ what: 'item', item_id: id }).then(function (d) { if (!LR.panel || LR.panel.kind !== 'item') return; LR.panel = { kind: 'item', title: 'The whole record of ' + id, data: d }; paint(); })
      .catch(function (e) { LR.panel = { kind: 'item', title: 'The whole record of ' + id, err: fail(e) }; paint(); });
  }
  function openRange(from, to, title) {
    LR.panel = { kind: 'range', title: title, loading: true }; LR.jump = 'lrvPanel'; paint();
    ask({ what: 'range', from: from, to: to }).then(function (d) { if (!LR.panel || LR.panel.title !== title) return; LR.panel = { kind: 'range', title: title, data: d }; paint(); })
      .catch(function (e) { LR.panel = { kind: 'range', title: title, err: fail(e) }; paint(); });
  }
  function toggleList(id, fromLink, quiet) {
    /* a list's name elsewhere on the page always OPENS the list and brings it into view; its own row opens and shuts it */
    if (LR.openList === id && !fromLink) { LR.openList = ''; paint(); return; }
    LR.openList = id; LR.part = 'old'; LR.jump = quiet ? '' : 'lrvList';
    var st = LR.lists[id];
    if (st && (st.data || st.loading)) { paint(); return; }
    LR.lists[id] = { loading: true }; paint();
    ask({ what: 'list', list_id: id }).then(function (d) { LR.lists[id] = { data: d }; paint(); }).catch(function (e) { LR.lists[id] = { err: fail(e) }; paint(); });
  }
  function loadSales(id) {
    var st = LR.lists[id]; if (!st || !st.data || st.salesLoading) return;
    st.salesLoading = true; st.salesErr = ''; paint();
    ask({ what: 'sales', list_id: id }).then(function (d) { st.salesLoading = false; st.sales = d; paint(); }).catch(function (e) { st.salesLoading = false; st.salesErr = fail(e); paint(); });
  }
  function act(kind, v, el) {
    if (kind === 'part') { LR.part = v === 'new' ? 'new' : 'old'; paint(); }
    else if (kind === 'tab') { LR.openTab = v; paint(); }
    else if (kind === 'pick') { LR.pick = v; paint(); }
    else if (kind === 'close') { LR.panel = null; paint(); }
    else if (kind === 'shut') { LR.openList = ''; paint(); }
    else if (kind === 'item') openItem(String(v).replace(/\D/g, ''));
    else if (kind === 'list') toggleList(v, !!(el && el.tagName === 'A'));
    else if (kind === 'sales') loadSales(v);
    else if (kind === 'day') openRange(v, v, 'Revised on ' + dayTxt(v));
    else if (kind === 'month') { var y = Number(v.slice(0, 4)), m = Number(v.slice(5, 7)), last = new Date(Date.UTC(y, m, 0)).getUTCDate(); openRange(v + '-01', v + '-' + (last < 10 ? '0' : '') + last, 'Revised in ' + monthTxt(v)); }
    else if (kind === 'jump') { LR.part = 'old'; LR.openTab = v === 'waiting' ? 'pending' : 'not_revised'; LR.jump = 'lrvOpen'; paint(); }
  }
  function load() {
    if (!$('lrvBody')) return;
    ask({}).then(function (d) { LR.data = d; LR.err = ''; paint(); }).catch(function (e) { LR.err = fail(e); paint(); });
    if (LR.timer) clearTimeout(LR.timer);
    LR.timer = setTimeout(function () { if ($('lrvBody')) load(); }, 5 * 60 * 1000);
  }
  VIEWS.adtoolListingRevisions = {
    label: 'Listing revisions', order: 52.6, roles: ROLES,
    icon: '<path d="M9 4h6v3H9z"/><path d="M9 5.5H6v14.5h12V5.5h-3"/><path d="M9 13l2 2 4-4.5"/>',
    render: function () {
      return '<div class="hgroup enter d1"><h1>Listing <span class="goldtext">revisions</span></h1><span class="sub" style="flex:1 1 320px;min-width:0">the revision agent’s track record: every listing it was given, what it did and when, the first and the second revision of each, and the reason for every one it did not revise</span>' +
        '<button class="minibtn" id="lrvRefresh" style="margin-left:auto;flex:none">Refresh</button></div><div id="lrvBody" class="enter d2"><div class="spinner"></div></div>';
    },
    init: function () {
      LR.data = null; LR.err = ''; LR.lists = {}; LR.openList = ''; LR.panel = null; LR.q = '';
      /* Refresh reads the board again, and the open list with it, without moving the page */
      var b = $('lrvRefresh'); if (b) b.onclick = function () { var id = LR.openList; LR.lists = {}; load(); if (id) toggleList(id, true, true); };
      var box = $('lrvBody');
      if (box) box.onclick = function (e) {
        var t = e.target; while (t && t !== box && !(t.getAttribute && t.getAttribute('data-lrv'))) t = t.parentNode;
        if (!t || t === box) return;
        /* a link or a button inside a row acts for itself, not for the row behind it */
        var inner = e.target; while (inner && inner !== t) { if (inner.tagName === 'A' || inner.tagName === 'BUTTON') return; inner = inner.parentNode; }
        act(t.getAttribute('data-lrv'), t.getAttribute('data-v') || '', t);
      };
      load();
    }
  };
})();

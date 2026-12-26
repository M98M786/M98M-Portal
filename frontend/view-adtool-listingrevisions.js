/* view-adtool-listingrevisions.js — Advertising Tool · Listing update (owner, 24 Dec 2026; reworked 26 Dec 2026).
 * 24 Dec: "Whatever revisions you do, all of it is on record: which item ids you were given, how many you did today,
 * yesterday and this month, when the first revision was done, when the second, and the ones you were given and did not
 * revise, with the reason."
 * 26 Dec: "Name it Listing Update. Make two of it, one SQR campaign and one Smart, and show the ones you revised in each
 * separately: what was given, when it was given, and what is next. And the main thing: which revisions are coming on
 * which day; in the next 3, 4 or 5 days, on which day how many listings come for revision, and of which type."
 *   COMING UP     on top: one count per day and type for seven days, what waits now, and the listings behind each count
 *   SQR CAMPAIGN  revised with its keyword campaign: the rows of a list marked SQR, a new listing's campaign at launch
 *                 and its second revision at 7 days
 *   SMART         revised and kept in the campaign it is in: the rows of a list marked "keep it", and a new listing's
 *                 first revision at 72 hours
 * Everything here is the engine's answer (adtoolListingRevisions); the kind of a row is the engine's (adtLrKind).
 * Read-only: the page sends nothing to eBay and changes nothing. Management and Ops Head. This file's own prefix is lrv-. */
(function () {
  var ROLES = ['Management', 'Ops Head'];
  var LR = { data: null, err: '', part: 'sqr', q: '', timer: null, lists: {}, openList: '', panel: null, openTab: 'not_revised', pick: 'all', jump: '', up: { when: 'now', type: '' }, upAll: false };
  VIEW_CSS.push(
    '.lrv-top{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin:0 0 14px}.lrv-top.four{grid-template-columns:repeat(4,minmax(0,1fr))}.lrv-top.five{grid-template-columns:repeat(5,minmax(0,1fr))}' +
    '@media(max-width:1250px){.lrv-top,.lrv-top.five{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:900px){.lrv-top,.lrv-top.four,.lrv-top.five{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
    '.lrv-tile{border:1px solid var(--gold-line);border-radius:12px;padding:12px 14px;background:var(--panel-2)}' +
    '.lrv-tile .k{font-size:10px;letter-spacing:.07em;text-transform:uppercase;color:var(--text-3);font-weight:800}' +
    '.lrv-tile .v{font-size:26px;font-weight:800;margin-top:4px;font-variant-numeric:tabular-nums}' +
    '.lrv-tile .s{font-size:11px;color:var(--text-2);font-weight:600;margin-top:2px;line-height:1.35}' +
    '.lrv-tile.ok .v{color:var(--ok)}.lrv-tile.hot .v{color:var(--bad)}.lrv-tile.gold .v{color:var(--gold-a)}.lrv-tile.go{cursor:pointer}.lrv-tile.go:hover{border-color:var(--gold-line-hi)}' +
    '.lrv-tile.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.lrv-seg{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0 12px}' +
    '.lrv-segb{flex:1 1 300px;text-align:left;border:1px solid var(--gold-line);border-radius:12px;padding:12px 16px;background:var(--panel-2);color:var(--text);cursor:pointer;font:inherit}' +
    '.lrv-segb b{display:block;font-size:15px}.lrv-segb span{display:block;font-size:11.5px;color:var(--text-2);margin-top:3px;font-weight:600;line-height:1.35}' +
    '.lrv-segb.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.lrv-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 10px}' +
    '.lrv-bar input{font:inherit;font-size:13px;padding:7px 10px;border:1px solid var(--gold-line);border-radius:9px;background:var(--panel-2);color:var(--text);min-width:290px}' +
    '.lrv-panel{border:1px solid var(--gold-line);border-radius:12px;padding:14px 16px;background:var(--panel);margin-top:14px}' +
    '.lrv-panel h3{margin:0 0 4px;font-size:14px}.lrv-lead{font-size:11.5px;color:var(--text-2);font-weight:600;margin:0 0 10px;line-height:1.4}' +
    '.lrv-panel.main{border-color:var(--gold-a);margin-top:0}.lrv-panel.main>h3{font-size:16px}' +
    '.lrv-focus{border-color:var(--gold-a)}' +
    /* the shared class "empty" is styled only inside the advertising portal: this page is also opened from the main portal's pin */
    '.lrv-empty{color:var(--text-2);font-weight:700;padding:16px 0;font-size:12.5px}' +
    '.lrv-wrap{overflow:auto;max-height:72vh;border:1px solid var(--gold-line);border-radius:10px;scrollbar-width:thin;scrollbar-color:rgba(128,128,128,.5) transparent}.lrv-wrap.short{max-height:46vh}.lrv-wrap.free{max-height:none}' +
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
    '.lrv-next{font-size:11.5px;line-height:1.45;font-weight:700;max-width:230px}.lrv-next+.lrv-next{margin-top:3px}.lrv-nextb{margin-top:6px;padding-top:5px;border-top:1px dashed rgba(128,128,128,.3)}' +
    /* coming up: one row per type, one column per day */
    '.lrv-up{width:100%;border-collapse:collapse;font-size:12.5px}' +
    '.lrv-up th,.lrv-up td{padding:6px 6px;text-align:center;border-bottom:1px solid rgba(128,128,128,.14)}' +
    '.lrv-up th:first-child,.lrv-up td:first-child{text-align:left;min-width:238px}' +
    '.lrv-up thead th{font-size:10px;letter-spacing:.05em;text-transform:uppercase;color:var(--text-2);font-weight:800;vertical-align:bottom;line-height:1.35;border-bottom:1px solid var(--gold-line);white-space:nowrap}' +
    '.lrv-up thead th b{display:block;font-size:12.5px;color:var(--text);letter-spacing:0;text-transform:none}' +
    '.lrv-up .today{background:rgba(128,128,128,.09)}.lrv-up th.sun,.lrv-up th.sun b{color:var(--bad)}' +
    '.lrv-up th.go{cursor:pointer}.lrv-up th.go:hover b{text-decoration:underline}.lrv-up th.on b{color:var(--gold-a)}' +
    '.lrv-up tr.sec td{font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;font-weight:800;color:var(--gold-a);padding-top:13px;text-align:left;border-bottom:1px solid var(--gold-line)}' +
    '.lrv-up tr.sec td span{color:var(--text-3);text-transform:none;letter-spacing:0;font-weight:600;margin-left:8px}' +
    '.lrv-up tr.tot td{font-weight:800;border-top:2px solid var(--gold-line);border-bottom:2px solid var(--gold-line)}' +
    '.lrv-up td .lrv-sub{display:inline;margin-left:6px}' +
    '.lrv-n{font:inherit;font-weight:800;font-size:13px;min-width:36px;padding:3px 8px;border-radius:8px;border:1px solid var(--gold-line);background:var(--panel-2);color:var(--text);cursor:pointer;font-variant-numeric:tabular-nums}' +
    '.lrv-n:hover{border-color:var(--gold-line-hi)}.lrv-n.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.lrv-z{color:var(--text-3);font-weight:600}.lrv-nb{font-weight:800;font-variant-numeric:tabular-nums}' +
    '.lrv-chart{display:flex;align-items:flex-end;gap:3px;height:150px;padding:6px 0 0}' +
    '.lrv-col{flex:1 1 0;min-width:14px;display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;height:100%;cursor:pointer}' +
    '.lrv-col .n{font-size:9.5px;text-align:center;color:var(--text-2);font-weight:700;line-height:1.3;min-height:12px}' +
    '.lrv-col .st{display:flex;flex-direction:column-reverse;gap:2px;border-radius:4px 4px 0 0;overflow:hidden;min-height:1px}.lrv-col .st i{display:block}' +
    /* the two series keep their own colours in every theme: the galaxy theme turns --blue into gold, which would make the
       two read as one. Each pair passed the palette check on its own surface (lightness band, colour-blind separation, contrast). */
    '.lrv-sa{background:#d28e05}.lrv-sb{background:#338ced}' +
    '[data-theme="ivory"] .lrv-sa{background:#b9821f}[data-theme="ivory"] .lrv-sb{background:#1f6fc0}' +
    '.lrv-col .d{font-size:9.5px;text-align:center;color:var(--text-3);font-weight:700;padding-top:3px;border-top:1px solid var(--gold-line);margin-top:1px}' +
    '.lrv-col.sun .d{color:var(--bad)}.lrv-col.today .d{color:var(--gold-a)}.lrv-col:hover .st{filter:brightness(1.25)}.lrv-col:hover .d{color:var(--text)}' +
    '.lrv-leg{display:flex;gap:16px;flex-wrap:wrap;font-size:11px;color:var(--text-2);font-weight:600;margin-top:8px}.lrv-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}' +
    '.lrv-prog{height:6px;border-radius:999px;background:rgba(128,128,128,.2);overflow:hidden;display:flex;min-width:96px;margin-top:5px}.lrv-prog i{display:block;height:100%}.lrv-prog .a{background:var(--ok)}.lrv-prog .b{background:var(--bad)}.lrv-prog .c{background:var(--warn)}' +
    '.lrv-row{cursor:pointer}.lrv-row:hover td{background:rgba(128,128,128,.07)}.lrv-row.on td{background:rgba(128,128,128,.07)}' +
    '.lrv-in>td{background:rgba(128,128,128,.05);padding:10px 12px 14px}' +
    '.lrv-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:14px}' +
    '.lrv-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}' +
    '.lrv-chip{font:inherit;font-size:11.5px;font-weight:700;padding:5px 11px;border-radius:999px;border:1px solid var(--gold-line);background:var(--panel-2);color:var(--text-2);cursor:pointer}' +
    '.lrv-chip.on{border-color:var(--gold-a);color:var(--text)}.lrv-chip b{color:var(--text);margin-left:4px}.lrv-chip.still{cursor:default;background:transparent;border-style:dashed}' +
    '.lrv-a{color:var(--gold-a);cursor:pointer;text-decoration:none;font-weight:700}.lrv-a:hover{text-decoration:underline}' +
    '.lrv-hd{margin:22px 0 0;font-size:13px;letter-spacing:.05em;text-transform:uppercase;color:var(--text-2);font-weight:800}' +
    '.lrv-foot{font-size:11px;color:var(--text-3);font-weight:600;margin-top:12px;line-height:1.5}'
  );

  /* ---- small words ---- */
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var WDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
  var ROAD = { list: 'from a list', '72h': 'new listing, 72 hours', '7d': 'new listing, 7 days' };
  var ROAD_SHORT = { '72h': 'at 72 hours', '7d': 'at 7 days' };
  var WHAT = { 'title+description': 'title and description', title: 'title', description: 'description only' };
  var KIND = { sqr: 'SQR campaign', smart: 'Smart' };
  var KIND_IS = { sqr: 'revised with its keyword campaign from the search report', smart: 'revised, and kept in the campaign it is in' };
  /* what can be coming, in the words of the page */
  var TYPE = { build: 'Campaign to build', rev1: 'First revision, 72 hours', rev2: 'Second revision, 7 days', list_smart: 'Given in a list, marked keep it', list_sqr: 'Given in a list, marked SQR', review_smart: 'Review due, 14 days after its revision', review_sqr: 'Review due, 14 days after its revision' };
  var STAGE = { launch: 'no pay-per-click ad yet: it waits for its campaign', new1: 'running, before its first revision', wait_rev1: 'paused, waiting for its first revision', new2: 'running, after its first revision', wait_rev2: 'paused, waiting for its second revision' };
  function cnt(v) { v = Number(v); return isNaN(v) ? '—' : Math.round(v).toLocaleString('en-GB'); }
  function num(v) { v = Number(v); return isNaN(v) ? 0 : v; }
  function pl(n, one, many) { return cnt(n) + ' ' + (Number(n) === 1 ? one : many); }
  function dayTxt(ymd) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(ymd || '')); return m ? Number(m[3]) + ' ' + MON[Number(m[2]) - 1] + ' ' + m[1] : '—'; }
  function dayShort(ymd) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(ymd || '')); return m ? Number(m[3]) + ' ' + MON[Number(m[2]) - 1] : '—'; }
  function wday(ymd) { var d = new Date(String(ymd || '').slice(0, 10) + 'T12:00:00Z'); return isNaN(d.getTime()) ? '' : WDAY[d.getUTCDay()]; }
  function dayLong(ymd) { var w = wday(ymd); return (w ? w + ' ' : '') + dayTxt(ymd); }
  function monthTxt(ym) { var m = /^(\d{4})-(\d\d)/.exec(String(ym || '')); return m ? MON[Number(m[2]) - 1] + ' ' + m[1] : '—'; }
  /* a due time of the rules is already UK clock time ("2026-12-26 06:00"): it is shown as it stands */
  function ukClock(s) { s = String(s || ''); var t = /^\d{4}-\d\d-\d\d[ T](\d\d:\d\d)/.exec(s); return /^\d{4}-\d\d-\d\d/.test(s) ? dayLong(s) + (t ? ', ' + t[1] : '') : '—'; }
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
    return '<div class="lrv-tile ' + (cls || '') + (jump ? ' go' : '') + '"' + (jump ? ' data-lrv="' + esc(jump.split(':')[0]) + '" data-v="' + esc(jump.split(':').slice(1).join(':')) + '"' : '') + '><div class="k">' + esc(label) + '</div><div class="v">' + v + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') + '</div>';
  }
  function hit(text) { var q = LR.q.trim().toLowerCase(); return !q || String(text || '').toLowerCase().indexOf(q) >= 0; }
  function today() { return String((LR.data && LR.data.today) || ''); }
  /* the kind is the engine's word (adtLrKind); the same rule here only for an answer that came without it */
  function kindOf(r) {
    if (r && (r.kind === 'sqr' || r.kind === 'smart')) return r.kind;
    var ask = String((r && r.ask) || '').toLowerCase(), act = String((r && r.campaign_action) || '');
    if (r && r.part === 'new') return ask === 'rev1' ? 'smart' : 'sqr';
    if (act === 'sqr_built') return 'sqr';
    if (act === 'kept') return 'smart';
    return /\bsqr\b|keyword campaign/.test(ask) ? 'sqr' : 'smart';
  }
  function kindPill(k) { return '<span class="lrv-pill' + (k === 'sqr' ? ' blue' : '') + '" title="' + esc(KIND_IS[k] || '') + '">' + esc(KIND[k] || '') + '</span>'; }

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
  function resultCell(r, withKind) {
    var k = withKind ? '<div style="margin-top:5px">' + kindPill(kindOf(r)) + '</div>' : '';
    if (r.outcome === 'revised') return '<span class="lrv-pill ok">Revised</span><div class="lrv-sub">' + esc(WHAT[r.what] || 'what changed was not recorded') + '</div>' + k;
    if (r.outcome === 'not_revised') return '<span class="lrv-pill bad">Not revised</span>' + k;
    return '<span class="lrv-pill wait">Waiting</span>' + k;
  }
  function campCell(r) {
    var out = '';
    if (r.campaign_action === 'sqr_built') out = '<span class="lrv-pill blue" title="Moved into a keyword (SQR) campaign of its own">New campaign</span>' + (r.campaign_id ? '<div class="lrv-sub lrv-mono">' + esc(r.campaign_id) + '</div>' : '') + ((r.keywords || r.negatives) ? '<div class="lrv-sub">' + pl(r.keywords, 'keyword', 'keywords') + ', ' + pl(r.negatives, 'negative', 'negatives') + '</div>' : '');
    else if (r.campaign_action === 'kept') out = '<span class="lrv-pill" title="Kept in the campaign it was in">Same campaign</span>' + (r.campaign_id ? '<div class="lrv-sub lrv-mono">' + esc(r.campaign_id) + '</div>' : '');
    else if (r.campaign_action === 'none') out = '<span class="lrv-sub">no campaign work</span>';
    else out = '<span class="lrv-sub">' + (r.outcome === 'revised' ? 'no campaign work on record' : '—') + '</span>';
    if (r.ads_removed) out += '<div class="lrv-sub">' + pl(r.ads_removed, 'old ad', 'old ads') + ' taken out</div>';
    return out;
  }
  function listName(id, titles) { return esc((titles || {})[id] || id); }
  function givenCell(r) { return r.given_at ? esc(when(r.given_at)) : (r.given_day ? esc(dayTxt(r.given_day)) + '<div class="lrv-sub">time not recorded</div>' : '—'); }
  /* what is next for a listing that came in a list: the look again 14 days on, and the day its title may be revised again */
  function nextOld(r) {
    var t = today(), out = [];
    if (r.outcome === 'revised') {
      if (r.review_due) out.push((t && r.review_due < t ? 'Review fell due ' : 'Review due ') + dayTxt(r.review_due));
      if (r.rest_until) out.push(t && r.rest_until < t ? 'Title free to revise again since ' + dayTxt(r.rest_until) : 'Title rests until ' + dayTxt(r.rest_until));
      if (!out.length) out.push('Nothing dated on record');
    } else if (r.outcome === 'not_revised') out.push('Nothing planned: it can be given again');
    else out.push('To be revised: given, not started yet');
    return out.map(function (x) { return '<div class="lrv-next">' + esc(x) + '</div>'; }).join('');
  }
  /* the table every answer about the lists uses: a kind's latest revisions, a list's listings, a day's revisions, one listing's record */
  function oldTable(rows, H, o) {
    o = o || {};
    var S = o.sales || null, titles = o.titles || {};
    if (!rows.length) return '<div class="lrv-sub" style="padding:8px 2px">' + esc(o.none || 'Nothing here.') + '</div>';
    /* o.list: the rows come from more than one list, so each names its list. o.one: the table is about ONE listing (its
       whole record), so the listing and its revisions are said once above it. o.kinds: the rows are of both kinds, so each
       says its own. With the order counts on, they take the place of the last column: the table has to fit the page. */
    var listLink = function (r) { return '<a class="lrv-a" data-lrv="list" data-k="' + esc(kindOf(r)) + '" data-v="' + esc(r.list_id) + '">' + listName(r.list_id, titles) + '</a>'; };
    var head = '<th>' + (o.one ? 'List, and what was asked' : o.list ? 'Listing, its list, and what was asked' : 'Listing, and what was asked') + '</th><th>Result</th><th>Given, and revised (UK time)</th><th>Title before and after, or the reason</th><th>Campaign</th>' +
      (S ? '<th class="lrv-num">Orders, ' + S.days + ' days before</th><th class="lrv-num">Orders after</th>' : '<th title="A revision at 72 hours or at 7 days was a new-listing revision; the others came from a list">' + (o.one ? 'What is next' : 'Its revisions, and what is next') + '</th>');
    var body = rows.map(function (r) {
      var mid = r.outcome === 'revised' ? titleCell(r.title_before, r.title_after) : r.outcome === 'not_revised' ? whyCell(r.reason) : '<span class="lrv-sub">given, not started yet</span>';
      var given = r.given_at ? when(r.given_at) : (r.given_day ? dayTxt(r.given_day) + ', time not recorded' : '');
      var at = (given ? '<div><span class="lrv-sub">given</span> ' + esc(given) + '</div>' : '') + (r.outcome === 'revised' ? '<div><span class="lrv-sub">revised</span> <b>' + esc(when(r.revised_at)) + '</b></div>' : '') + (S ? nextOld(r) : '');
      var first = o.one ? listLink(r) + (r.ask ? '<div class="lrv-sub">Asked: ' + esc(r.ask) + '</div>' : '')
        : itemCell(r, !S) + '<div class="lrv-from">' + (o.list ? '<div>' + listLink(r) + '</div>' : '') + (r.ask ? '<div class="lrv-sub">' + esc(r.ask) + '</div>' : '') + '</div>';
      var s = S ? (S.items || {})[r.item_id] : null;
      return '<tr><td>' + first + '</td><td>' + resultCell(r, !!o.kinds) + '</td><td class="lrv-when">' + at + '</td><td class="lrv-mid">' + mid + (r.note ? '<div class="lrv-sub">' + esc(r.note) + '</div>' : '') + '</td><td>' + campCell(r) + '</td>' +
        (S ? (s ? '<td class="lrv-num">' + cnt(s.before_orders) + '<div class="lrv-sub">' + pl(s.before_units, 'unit', 'units') + '</div></td><td class="lrv-num">' + (s.after_days ? cnt(s.after_orders) + '<div class="lrv-sub">' + pl(s.after_units, 'unit', 'units') + ' in ' + pl(s.after_days, 'day', 'days') + '</div>' : '<span class="lrv-sub">no whole day yet</span>') + '</td>' : '<td class="lrv-num">—</td><td class="lrv-num">—</td>')
          : '<td>' + (o.one ? nextOld(r) : histCell(r.item_id, H) + recordLink(r.item_id) + '<div class="lrv-nextb">' + nextOld(r) + '</div>') + '</td>') + '</tr>';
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
  /* what comes next for a new listing: the engine says where the rules hold it now (adtLrFreshNext) */
  function nextFresh(r) {
    var n = r.next || {}, c = n.code || '', out = [];
    if (c === 'build_waiting') out.push('Waits for its campaign: the 72 hours start when it is built');
    else if (c === 'rev1_due') out.push('First revision due ' + ukClock(n.at));
    else if (c === 'rev1_waiting') { out.push('First revision handed over: it waits'); if (n.at) out.push('Second revision due ' + ukClock(n.at)); }
    else if (c === 'rev2_due') out.push('Second revision due ' + ukClock(n.at));
    else if (c === 'rev2_waiting') out.push('Second revision handed over: it waits');
    else if (c === 'last5') out.push('Both revision times are past: it runs on its last £5');
    else if (c === 'done') out.push('Testing over: it sold on its last £5 and runs on');
    else if (c === 'out') out.push('Taken out of pay-per-click by the rules');
    else if (c === 'ended') out.push('The listing is no longer active on eBay');
    else if (c === 'protected') out.push('Protected top seller: the rules leave it alone');
    else if (c === 'rules') out.push('Under the running rules now');
    else out.push('Nothing planned');
    if (r.exempt_rev1) out.push('First revision passed over: its own campaign returned 5 or more');
    if (r.exempt_rev2) out.push('Second revision passed over: its own campaign returned 5 or more');
    return out.map(function (x) { return '<div class="lrv-next">' + esc(x) + '</div>'; }).join('');
  }
  /* a new listing, hand-over by hand-over. o.stages: which of launch, rev1 and rev2 the table shows */
  function freshTable(rows, o) {
    o = o || {};
    var st = o.stages || ['launch', 'rev1', 'rev2'], HEAD = { launch: 'Keyword campaign at launch', rev1: 'First revision, 72 hours', rev2: 'Second revision, 7 days' };
    if (!rows.length) return '<div class="lrv-sub" style="padding:8px 2px">' + esc(o.none || 'Nothing here.') + '</div>';
    return '<div class="lrv-wrap"><table class="lrv-tbl"><thead><tr><th>Listing</th><th>Live since</th>' + st.map(function (s) { return '<th>' + HEAD[s] + '</th>'; }).join('') + '<th>What is next</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>' + itemCell(r) + (r.protected ? ' <span class="lrv-pill">protected top seller</span>' : '') + '</td><td class="lrv-when">' + (r.live_day ? esc(dayTxt(r.live_day)) : '<span class="lrv-sub">—</span>') + '</td>' + st.map(function (s) { return '<td>' + stageCell(r[s], s) + '</td>'; }).join('') + '<td>' + nextFresh(r) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  /* ---- COMING UP: the main thing. One count per day and type, what waits now, and the listings behind a count ---- */
  function upMatch(r, f, t) {
    var review = /^review_/.test(r.type);
    if (f.when === 'reviews') return review;
    if (f.type) { if (r.type !== f.type) return false; }
    else if (review && (f.when === 'now' || f.when === 'all')) return false;
    if (f.when === 'now') return r.when === 'waiting' || r.day === t;
    if (f.when === 'waiting') return r.when === 'waiting';
    if (f.when === 'all') return true;
    return r.day === f.when;
  }
  function upTitle(f, t) {
    var ty = f.type ? TYPE[f.type] + (/_sqr$/.test(f.type) || f.type === 'rev2' || f.type === 'build' ? ' (SQR campaign)' : ' (Smart)') : '';
    var wh = f.when === 'now' ? 'Waiting now, and due today' : f.when === 'waiting' ? 'Waiting now' : f.when === 'all' ? 'Waiting now, and the 7 days' : f.when === 'reviews' ? 'Reviews due in the 7 days' : (f.when === t ? 'Today, ' : '') + dayLong(f.when);
    return wh + (ty ? ': ' + ty : '');
  }
  function upTable(rows, titles, t) {
    if (!rows.length) return '<div class="lrv-sub" style="padding:8px 2px">Nothing here.</div>';
    return '<div class="lrv-wrap short"><table class="lrv-tbl"><thead><tr><th>Listing</th><th>What comes</th><th>When (UK time)</th><th>Where it stands</th></tr></thead><tbody>' + rows.map(function (r) {
      var isList = /^list_/.test(r.type), isReview = /^review_/.test(r.type), w, where;
      if (r.when === 'waiting') w = '<span class="lrv-pill wait">Waiting now</span><div class="lrv-sub">' + (isList ? 'given ' : 'handed over ') + esc(/\d\d:\d\d/.test(r.handed_at) ? when(r.handed_at) : dayTxt(r.handed_at)) + '</div>';
      else {
        var late = r.due && String(r.due).slice(0, 10) < r.day;
        w = '<b>' + esc(r.day === t ? 'Today' : dayLong(r.day)) + '</b>' + (/\d\d:\d\d/.test(r.due) && !late ? '<span class="lrv-sub"> ' + esc(String(r.due).slice(11, 16)) + '</span>' : '') +
          (late ? '<div class="lrv-sub">fell due ' + esc(ukClock(r.due)) + ': the rules hand it over at their next pass</div>' : '');
      }
      if (isList) where = '<a class="lrv-a" data-lrv="list" data-k="' + esc(r.kind) + '" data-v="' + esc(r.list_id) + '">' + listName(r.list_id, titles) + '</a><div class="lrv-sub">not started yet</div>';
      else if (isReview) where = '<a class="lrv-a" data-lrv="list" data-k="' + esc(r.kind) + '" data-v="' + esc(r.list_id) + '">' + listName(r.list_id, titles) + '</a><div class="lrv-sub">revised ' + esc(r.revised_at ? when(r.revised_at) : 'on a day not recorded') + '</div>';
      else if (r.type === 'build' && r.when !== 'waiting') where = 'Went live today<div class="lrv-sub">the portal hands it over at 00:05 for its keyword campaign</div>';
      else where = (r.live_day ? 'Live since ' + esc(dayTxt(r.live_day)) : '') + '<div class="lrv-sub">' + esc(STAGE[r.stage] || '') + (r.after_first ? '; its first revision comes before this one' : '') + '</div>';
      return '<tr><td>' + itemCell(r) + '</td><td><b>' + esc(TYPE[r.type] || r.type) + '</b><div style="margin-top:4px">' + kindPill(r.kind) + '</div></td><td class="lrv-when">' + w + '</td><td>' + where + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function paintUp(D) {
    var U = D.upcoming;
    if (!U || !U.days) return '';
    var days = U.days || [], W = U.waiting || {}, LT = U.later || {}, t = D.today, f = LR.up, B = U.build || {};
    var sum = function (k) { return days.reduce(function (a, d) { return a + num(d[k]); }, 0); };
    var say = function (c) { var out = []; if (c.build) out.push(pl(c.build, 'campaign to build', 'campaigns to build')); if (c.rev1) out.push(pl(c.rev1, 'first revision', 'first revisions') + ' (Smart)'); if (c.rev2) out.push(pl(c.rev2, 'second revision', 'second revisions') + ' (SQR campaign)'); return out.join(' · ') || 'nothing falls due'; };
    var t0 = days[0] || {}, t1 = days[1] || {}, all = { build: sum('build'), rev1: sum('rev1'), rev2: sum('rev2') };
    var wsay = []; if (W.build) wsay.push(pl(W.build, 'campaign to build', 'campaigns to build')); if (W.rev1) wsay.push(pl(W.rev1, 'first revision', 'first revisions')); if (W.rev2) wsay.push(pl(W.rev2, 'second revision', 'second revisions')); if (num(W.list_sqr) + num(W.list_smart)) wsay.push(cnt(num(W.list_sqr) + num(W.list_smart)) + ' given in a list (' + cnt(W.list_sqr) + ' SQR campaign, ' + cnt(W.list_smart) + ' Smart)');
    var on = function (wh, ty) { return f.when === wh && (f.type || '') === (ty || ''); };
    var h = '<div class="lrv-panel main" id="lrvUp"><h3>Coming up: what falls due for revision, and on which day</h3>' +
      '<div class="lrv-lead">UK days. Press a number, a day or a tile to see the listings behind it. A new listing falls due 72 hours and 7 days after 06:00 of its first morning.</div>' +
      '<div class="lrv-top four" style="margin-bottom:12px">' +
      tile('Waiting now', cnt(W.total), wsay.join(' · ') || 'nothing is waiting', (W.total ? 'hot' : 'ok') + (on('waiting') ? ' on' : ''), 'up:waiting|') +
      tile('Today, ' + dayLong(t).replace(/ \d{4}$/, ''), cnt(t0.total), say(t0), 'gold' + (on(t) ? ' on' : ''), 'up:' + t + '|') +
      tile('Tomorrow, ' + dayLong(t1.day).replace(/ \d{4}$/, ''), cnt(t1.total), say(t1) + (t1.sunday ? ' · Sunday' : ''), on(t1.day) ? 'on' : '', 'up:' + t1.day + '|') +
      tile('The ' + days.length + ' days', cnt(sum('total')), say(all) + (LT.total ? ' · ' + cnt(LT.total) + ' more after them' : ''), on('all') ? 'on' : '', 'up:all|') +
      '</div>';
    /* the matrix */
    var cell = function (n, wh, ty, cls) {
      n = num(n);
      return '<td' + (cls ? ' class="' + cls + '"' : '') + '>' + (n ? '<button class="lrv-n' + (on(wh, ty) ? ' on' : '') + '" data-lrv="up" data-v="' + esc(wh + '|' + (ty || '')) + '">' + cnt(n) + '</button>' : '<span class="lrv-z">·</span>') + '</td>';
    };
    var plain = function (n, cls) { n = num(n); return '<td' + (cls ? ' class="' + cls + '"' : '') + '>' + (n ? '<span class="lrv-nb">' + cnt(n) + '</span>' : '<span class="lrv-z">·</span>') + '</td>'; };
    var none = function (cls, tip) { return '<td' + (cls ? ' class="' + cls + '"' : '') + (tip ? ' title="' + esc(tip) + '"' : '') + '><span class="lrv-z">—</span></td>'; };
    var dcls = function (d) { return d.day === t ? 'today' : ''; };
    var line = function (label, sub, ty, w, key, later) {
      var out = '<tr><td>' + esc(label) + (sub ? '<span class="lrv-sub">' + esc(sub) + '</span>' : '') + '</td>' + (w === null ? none('', 'Nothing of this kind waits: it falls due by its day') : cell(w, 'waiting', ty));
      days.forEach(function (d, i) {
        if (key === null) out += none(dcls(d), 'A list is given by hand: it has no day until it is given');
        else if (ty === 'build' && (i > 1 || (i === 1 && !B.on))) out += none(dcls(d), i === 1 ? 'The portal is not handing new listings over: ' + (B.why || '') : 'Known one day ahead: these are the listings that went live the day before');
        else out += cell(d[key], d.day, ty, dcls(d));
      });
      return out + (key === null ? none('') : (ty === 'build' ? none('', 'Known one day ahead') : plain(later))) + '</tr>';
    };
    var sec = function (name, sub) { return '<tr class="sec"><td colspan="' + (days.length + 3) + '">' + esc(name) + '<span>' + esc(sub) + '</span></td></tr>'; };
    h += '<div class="lrv-wrap free"><table class="lrv-up"><thead><tr><th>What comes</th><th class="go' + (on('waiting') ? ' on' : '') + '" data-lrv="up" data-v="waiting|"><b>Waiting now</b>not done yet</th>' +
      days.map(function (d, i) { return '<th class="go ' + dcls(d) + (d.sunday ? ' sun' : '') + (on(d.day) ? ' on' : '') + '" data-lrv="up" data-v="' + esc(d.day) + '|"><b>' + esc(wday(d.day) + ' ' + dayShort(d.day)) + '</b>' + (i === 0 ? 'today' : i === 1 ? 'tomorrow' : d.sunday ? 'Sunday' : '&nbsp;') + '</th>'; }).join('') +
      '<th title="Counted, not listed"><b>Later</b>after ' + esc(dayShort(U.to)) + '</th></tr></thead><tbody>' +
      sec('SQR campaign', KIND_IS.sqr) +
      line('Campaign to build', 'new listing', 'build', W.build, 'build', LT.build) +
      line('Second revision, 7 days', 'new listing', 'rev2', W.rev2, 'rev2', LT.rev2) +
      line('From your lists, marked SQR', '', 'list_sqr', W.list_sqr, null, null) +
      sec('Smart', KIND_IS.smart) +
      line('First revision, 72 hours', 'new listing', 'rev1', W.rev1, 'rev1', LT.rev1) +
      line('From your lists, marked keep it', '', 'list_smart', W.list_smart, null, null) +
      '<tr class="tot"><td>All coming for revision</td>' + cell(W.total, 'waiting', '') + days.map(function (d) { return cell(d.total, d.day, '', dcls(d)); }).join('') + plain(LT.total) + '</tr>' +
      sec('After a revision from a list', 'counted beside the revisions, never in them') +
      line('Review due, 14 days on: SQR campaign', '', 'review_sqr', null, 'review_sqr', LT.review_sqr) +
      line('Review due, 14 days on: Smart', '', 'review_smart', null, 'review_smart', LT.review_smart) +
      '<tr><td>Titles free to revise again<span class="lrv-sub">after 30 days of rest</span></td>' + none('') + days.map(function (d) { return plain(d.rest_free, dcls(d)); }).join('') + plain(LT.rest_free) + '</tr>' +
      '</tbody></table></div>';
    h += '<div class="lrv-lead" style="margin-top:10px">A listing can come earlier than its day: the rules hand it over as soon as the £5 of its stage is used up. One whose own campaign returns 5 or more is not handed over at all. A listing that ends, or is protected as a top seller, drops out. ' +
      (B.on ? 'Campaigns to build are known one day ahead: they are the listings that went live the day before, handed over at 00:05.' : '<b style="color:var(--warn)">The portal is not handing new listings over for a campaign now: ' + esc(B.why || 'no reason given') + '.</b>') +
      ' Sunday is not a working day; what falls due on it waits for Monday.</div>';
    /* the listings behind the count that is open */
    var rows = (U.rows || []).filter(function (r) { return upMatch(r, f, t) && hit(r.item_id + ' ' + r.account + ' ' + r.title); });
    var acct = {}; rows.forEach(function (r) { acct[r.account || '—'] = (acct[r.account || '—'] || 0) + 1; });
    var shown = LR.upAll ? rows : rows.slice(0, 60);
    h += '<h3 style="margin-top:14px">' + esc(upTitle(f, t)) + ': ' + pl(rows.length, 'listing', 'listings') + '</h3>' +
      '<div class="lrv-chips"><button class="lrv-chip' + (on('now') ? ' on' : '') + '" data-lrv="up" data-v="now|">Waiting now, and today</button><button class="lrv-chip' + (on('all') ? ' on' : '') + '" data-lrv="up" data-v="all|">The ' + days.length + ' days</button><button class="lrv-chip' + (on('reviews') ? ' on' : '') + '" data-lrv="up" data-v="reviews|">Reviews due<b>' + cnt(sum('reviews')) + '</b></button>' +
      Object.keys(acct).sort(function (a, b) { return acct[b] - acct[a] || (a < b ? -1 : 1); }).map(function (a) { return '<span class="lrv-chip still">' + esc(a) + '<b>' + cnt(acct[a]) + '</b></span>'; }).join('') + '</div>' +
      upTable(shown, D.list_titles || {}, t) +
      (rows.length > shown.length ? '<div style="margin-top:8px"><button class="minibtn" data-lrv="upall" data-v="1">Show all ' + cnt(rows.length) + '</button></div>' : '') +
      (U.rows_capped ? '<div class="lrv-sub" style="margin-top:6px">The counts are whole; of the reviews only the first are listed here.</div>' : '');
    return h + '</div>';
  }

  /* ---- what was done: both kinds together ---- */
  function paintTop(D) {
    var A = D.all || {}, O = (D.old || {}).totals || {}, K = D.kinds || {}, Q = K.sqr || {}, M = K.smart || {}, U = D.upcoming || {};
    var split = function (a, b) { return cnt(a) + ' SQR campaign · ' + cnt(b) + ' Smart'; };
    var notQ = num(Q.not_revised), notM = num(M.not_revised), notDone = notQ + notM, same = num(Q.unchanged) + num(M.unchanged);
    var waiting = U.waiting ? num(U.waiting.total) : num(Q.waiting) + num(M.waiting);
    return '<h3 class="lrv-hd">What was done</h3><div class="lrv-top" style="margin-top:10px">' +
      tile('Revised today', cnt(A.revised_today), split(Q.revised_today, M.revised_today), 'ok') +
      tile('Revised yesterday', cnt(A.revised_yesterday), split(Q.revised_yesterday, M.revised_yesterday)) +
      tile('Revised this month', cnt(A.revised_month), split(Q.revised_month, M.revised_month) + '<br>' + (A.per_working_day == null ? '' : esc(String(A.per_working_day)) + ' a working day · ') + pl(D.working_days_month, 'working day', 'working days') + ' so far', 'gold') +
      tile('Listings revised', cnt(A.listings_revised), 'different listings, all on record · ' + cnt(A.revised_twice) + ' revised twice or more' + (O.first_at ? ' · since ' + esc(dayTxt((ukParts(O.first_at) || {}).ymd)) : '')) +
      tile('Given, not revised', cnt(notDone), (notDone ? split(notQ, notM) + ' · each with its reason' : 'none') + (same ? '<br>' + cnt(same) + ' more were handed back with the listing unchanged' : ''), notDone ? 'hot' : 'ok', 'jump:why') +
      tile('Waiting now', cnt(waiting), waiting ? 'given or handed over, not done yet' : 'nothing is waiting', waiting ? '' : 'ok', 'up:waiting|') +
      '</div>';
  }
  function paintChart(D) {
    var days = D.days || [], max = 1;
    var q = function (d) { return d.sqr == null ? num(d.old) + num(d.rev2) : num(d.sqr); }, m = function (d) { return d.smart == null ? num(d.rev1) : num(d.smart); };
    days.forEach(function (d) { var t = q(d) + m(d); if (t > max) max = t; });
    var px = function (v) { return v ? Math.max(2, Math.round(v / max * 104)) : 0; };
    var cols = days.map(function (d) {
      var a = q(d), b = m(d), t = a + b;
      var tip = dayTxt(d.day) + (d.sunday ? ' (Sunday)' : '') + ': ' + a + ' SQR campaign, ' + b + ' Smart' + (d.built ? '; ' + d.built + ' keyword campaigns built at launch' : '') + (d.given ? '; ' + d.given + ' given in lists' : '');
      return '<div class="lrv-col' + (d.sunday ? ' sun' : '') + (d.day === D.today ? ' today' : '') + '" data-lrv="day" data-v="' + esc(d.day) + '" title="' + esc(tip) + '"><div class="n">' + (t || '') + '</div><div class="st">' +
        (a ? '<i class="lrv-sa" style="height:' + px(a) + 'px"></i>' : '') + (b ? '<i class="lrv-sb" style="height:' + px(b) + 'px"></i>' : '') + '</div><div class="d">' + Number(String(d.day).slice(8, 10)) + '</div></div>';
    }).join('');
    return '<div class="lrv-panel"><h3>Revisions a day, the last 35 days</h3><div class="lrv-lead">Press a day to see every listing revised on it. Sundays are in red: not a working day.</div><div class="lrv-chart">' + cols + '</div>' +
      '<div class="lrv-leg"><span><i class="lrv-sa"></i>SQR campaign: ' + esc(KIND_IS.sqr) + '</span><span><i class="lrv-sb"></i>Smart: ' + esc(KIND_IS.smart) + '</span></div></div>';
  }

  /* ---- the panel a search, a day or a month opens ---- */
  function paintPanel(D) {
    var P = LR.panel; if (!P) return '';
    var close = '<button class="minibtn" data-lrv="close" style="float:right">Close</button>';
    if (P.loading) return '<div class="lrv-panel lrv-focus" id="lrvPanel">' + close + '<h3>' + esc(P.title) + '</h3><div class="spinner"></div></div>';
    if (P.err) return '<div class="lrv-panel lrv-focus" id="lrvPanel">' + close + '<h3>' + esc(P.title) + '</h3><div class="lrv-empty">' + esc(P.err) + '</div></div>';
    var X = P.data || {}, h = '<div class="lrv-panel lrv-focus" id="lrvPanel">' + close;
    if (P.kind === 'item') {
      var L = X.listing || {}, n = ((X.history || {})[X.item_id] || []).length;
      h += '<h3>The whole record of ' + esc(X.item_id) + '</h3><div class="lrv-lead">' + (X.listing ? esc(L.title) + ' · ' + esc(L.account) + (L.status && L.status !== 'ACTIVE' ? ' · not active on eBay now' : '') : 'The portal does not hold this listing.') + '</div>';
      if (!(X.rows || []).length && !X.fresh) h += '<div class="lrv-empty">Nothing on record for this item id: it was on no list given to the agent, and the portal never handed it over as a new listing.</div>';
      else {
        h += '<div class="lrv-lead"><b>' + pl(n, 'revision', 'revisions') + ' on record.</b></div>' + histCell(X.item_id, X.history, true);
        if ((X.rows || []).length) h += '<h3 style="margin-top:12px">Each time it was given in a list</h3>' + oldTable(X.rows, X.history, { list: true, one: true, kinds: true, titles: X.list_titles });
        if (X.fresh) h += '<h3 style="margin-top:12px">As a new listing</h3>' + freshTable([X.fresh]);
      }
    } else {
      var rows = X.rows || [], q = rows.filter(function (r) { return kindOf(r) === 'sqr'; }), m = rows.filter(function (r) { return kindOf(r) !== 'sqr'; }), f = (X.fresh || []).length;
      h += '<h3>' + esc(P.title) + '</h3><div class="lrv-lead">From the lists: ' + pl(q.length, 'SQR campaign revision', 'SQR campaign revisions') + ' and ' + pl(m.length, 'Smart revision', 'Smart revisions') + (X.capped ? ' (the first ' + rows.length + ' shown)' : '') + ' · ' + pl(f, 'new listing', 'new listings') + ' handed back by the agent.</div>';
      h += '<h3 style="margin-top:6px">SQR campaign, from the lists</h3>' + oldTable(q, X.history, { list: true, titles: X.list_titles, none: 'No SQR campaign revision from a list in these days.' });
      h += '<h3 style="margin-top:12px">Smart, from the lists</h3>' + oldTable(m, X.history, { list: true, titles: X.list_titles, none: 'No Smart revision from a list in these days.' });
      h += '<h3 style="margin-top:12px">New listings handed back</h3><div class="lrv-lead">The first revision at 72 hours is a Smart one; the campaign at launch and the second revision at 7 days are SQR campaign ones.</div>' + freshTable(X.fresh || [], { none: 'No new listing was handed back in these days.' });
    }
    return h + '</div>';
  }

  /* ---- one kind: SQR campaign, or Smart. What was given, when, what was done, and what is next ---- */
  function listNext(L, kind) {
    var t = today(), out = [], pend = num(L[kind + '_pending']);
    if (pend) out.push('<span class="lrv-pill wait">' + pl(pend, 'listing', 'listings') + ' to revise</span>');
    else out.push(L.status === 'done' ? '<span class="lrv-pill ok">Finished</span>' : '<span class="lrv-pill wait">Open</span>');
    if (L.review_to) out.push('<div class="lrv-next">' + esc((t && L.review_to < t ? 'Review fell due ' : 'Review due ') + (L.review_from && L.review_from !== L.review_to ? dayShort(L.review_from) + ' to ' : '') + dayTxt(L.review_to)) + '</div>');
    if (L.rest_to && (!t || L.rest_to >= t)) out.push('<div class="lrv-next">' + esc('Titles rest until ' + dayTxt(L.rest_to)) + '</div>');
    return out.join('');
  }
  function freshPick(r, f, st) {
    var x = r[st], b = st === 'rev2' ? r.launch : null;
    if (f === 'waiting') return (!!x && x.state === 'waiting') || (!!b && b.state === 'waiting');
    if (f === 'not_revised') return !!x && (x.state === 'not_revised' || x.state === 'closed');
    if (f === 'unchanged') return !!x && x.state === 'done' && !!x.detail && x.detail.outcome === 'not_revised';
    if (f === 'revised') return !!x && x.state === 'done' && !(x.detail && x.detail.outcome === 'not_revised');
    return true;
  }
  function paintPart(D, kind) {
    var sq = kind === 'sqr', other = sq ? 'smart' : 'sqr', O = D.old || {}, H = D.history || {}, titles = D.list_titles || {};
    var K = (D.kinds || {})[kind] || {}, KL = K.lists || {}, KF = K.fresh || {}, F = D.fresh || {};
    var st = sq ? 'rev2' : 'rev1', stName = sq ? 'second revision at 7 days' : 'first revision at 72 hours';
    var h = '<div class="lrv-top five">' +
      tile('Given', cnt(K.given), 'in your lists ' + cnt(KL.given) + ' · at the ' + (sq ? '7-day' : '72-hour') + ' hand-over ' + cnt(KF.given) + (sq && num(KF.launch_given) ? ' · campaigns to build ' + cnt(KF.launch_given) : '') + '<br>given today ' + cnt(KL.given_today) + ' · this month ' + cnt(KL.given_month) + ' (lists)') +
      tile('Revised', cnt(K.revised), 'today ' + cnt(K.revised_today) + ' · yesterday ' + cnt(K.revised_yesterday) + ' · this month ' + cnt(K.revised_month) + '<br>' + cnt(KL.title_changed) + ' list revisions with a new title', 'ok') +
      (sq ? tile('Keyword campaigns built', cnt(K.campaigns_built), 'from your lists ' + cnt(KL.campaigns_built) + ' · at the 7-day revision ' + cnt(KF.campaigns_at_revision) + ' · at launch ' + cnt(KF.built) + '<br>' + cnt(KL.ads_removed) + ' old ads taken out: one listing, one campaign')
          : tile('Handed back unchanged', cnt(K.unchanged), 'a first revision where the agent left the listing as it was, with its reason')) +
      tile('Not revised', cnt(K.not_revised), (num(K.not_revised) ? 'each one with its reason' : 'none') + (sq && num(K.unchanged) ? '<br>' + cnt(K.unchanged) + ' second revisions were handed back with the title unchanged' : ''), num(K.not_revised) ? 'hot' : '', 'jump:why') +
      tile('Waiting', cnt(num(K.waiting) + (sq ? num(KF.to_build) : 0)), 'in your lists ' + cnt(KL.pending) + ' · handed over ' + cnt(KF.waiting) + (sq && num(KF.to_build) ? ' · campaigns to build ' + cnt(KF.to_build) : ''), (num(K.waiting) + (sq ? num(KF.to_build) : 0)) ? '' : 'ok', 'up:waiting|') +
      '</div>';
    /* the lists that carry this kind */
    var lists = (O.lists || []).filter(function (L) { return L[kind + '_n'] == null ? true : num(L[kind + '_n']) > 0; });
    h += '<div class="lrv-panel"><h3>' + esc(KIND[kind]) + ': from the lists you gave</h3><div class="lrv-lead">Newest first: when each list was given, how many of its listings were marked ' + (sq ? 'SQR' : 'keep it') + ', what was done, and what is next. Press a list to see those listings one by one.</div>';
    if (!lists.length) h += '<div class="lrv-empty">No list with a listing of this kind is on record yet.</div>';
    else {
      h += '<div class="lrv-wrap short"><table class="lrv-tbl"><thead><tr><th>Given (UK time)</th><th>List</th><th>Accounts</th><th class="lrv-num">Given</th><th class="lrv-num">Revised</th><th class="lrv-num">Not revised</th><th class="lrv-num">Waiting</th><th>What is next</th><th>First and last revision</th><th>Result page</th></tr></thead><tbody>';
      lists.forEach(function (L) {
        var on = LR.openList === L.list_id, has = L[kind + '_n'] != null;
        var n = has ? num(L[kind + '_n']) : num(L.n), rv = has ? num(L[kind + '_revised']) : num(L.revised), nr = has ? num(L[kind + '_not_revised']) : num(L.not_revised), pe = has ? num(L[kind + '_pending']) : num(L.pending);
        var w = function (v) { return n ? (v / n * 100).toFixed(1) : 0; };
        h += '<tr class="lrv-row' + (on ? ' on' : '') + '" data-lrv="list" data-v="' + esc(L.list_id) + '"><td class="lrv-when">' + (L.given_at ? esc(when(L.given_at)) : esc(dayTxt(L.given_day)) + '<div class="lrv-sub">time not recorded</div>') + '</td><td style="min-width:200px"><b>' + esc(L.title || L.list_id) + '</b>' + (L.asked ? '<div class="lrv-sub">' + esc(L.asked) + '</div>' : '') + '</td><td style="min-width:104px">' + esc(L.accounts || '—') + '</td>' +
          '<td class="lrv-num">' + cnt(n) + (num(L.n) !== n ? '<div class="lrv-sub">of ' + cnt(L.n) + ' on the list</div>' : '') + '</td><td class="lrv-num">' + cnt(rv) + '</td><td class="lrv-num">' + (nr ? '<b style="color:var(--bad)">' + cnt(nr) + '</b>' : '0') + '</td><td class="lrv-num">' + (pe ? '<b style="color:var(--warn)">' + cnt(pe) + '</b>' : '0') + '</td>' +
          '<td>' + listNext(L, kind) + '<div class="lrv-prog" title="' + esc(rv + ' revised, ' + nr + ' not revised, ' + pe + ' waiting') + '"><i class="a" style="width:' + w(rv) + '%"></i><i class="b" style="width:' + w(nr) + '%"></i><i class="c" style="width:' + w(pe) + '%"></i></div></td>' +
          '<td class="lrv-when">' + (L.first_at ? esc(whenShort(L.first_at)) + (L.last_at && L.last_at !== L.first_at ? '<div>→ ' + esc(whenShort(L.last_at)) + '</div>' : '') : '<span class="lrv-sub">—</span>') + '</td><td class="lrv-when">' + (link(L.page_url, 'Open ↗') || '<span class="lrv-sub">—</span>') + '</td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '</div>';
    /* the list that is open: its listings of this kind, in a panel of its own so no table sits inside another */
    if (LR.openList) {
      var cur = (O.lists || []).filter(function (L) { return L.list_id === LR.openList; })[0] || { list_id: LR.openList, title: titles[LR.openList] || LR.openList }, ls = LR.lists[LR.openList] || { loading: true };
      h += '<div class="lrv-panel lrv-focus" id="lrvList"><button class="minibtn" data-lrv="shut" style="float:right">Close</button><h3>' + esc(cur.title || cur.list_id) + ': ' + esc(KIND[kind]) + '</h3>' +
        '<div class="lrv-lead">Given ' + esc(givenTxt(cur)) + (cur.asked ? ' · ' + esc(cur.asked) : '') + (cur.note ? '<br>' + esc(cur.note) : '') + '</div>';
      if (ls.loading) h += '<div class="spinner"></div>';
      else if (ls.err) h += '<div class="lrv-empty">' + esc(ls.err) + '</div>';
      else {
        var all = ls.data.rows || [], mine = all.filter(function (r) { return kindOf(r) === kind; }), rest = all.length - mine.length;
        h += '<div class="lrv-bar"><b>' + pl(mine.length, 'listing', 'listings') + ' of this kind on the list</b>' +
          (rest ? '<span class="lrv-sub">' + pl(rest, 'other is', 'others are') + ' ' + esc(KIND[other]) + ': <a class="lrv-a" data-lrv="part" data-v="' + other + '">show ' + (rest === 1 ? 'it' : 'them') + '</a></span>' : '') +
          (ls.sales ? '<span class="lrv-sub">Orders are counted over ' + ls.sales.days + ' whole days before the revision day and the whole days after it, up to ' + esc(dayTxt(ls.sales.upto)) + '. Other things moved in those days too, so this is a count, not a cause.</span>'
            : '<button class="minibtn" data-lrv="sales" data-v="' + esc(cur.list_id) + '">' + (ls.salesLoading ? 'Counting…' : 'Count orders before and after') + '</button>') +
          (ls.salesErr ? '<span class="lrv-sub" style="color:var(--bad)">' + esc(ls.salesErr) + '</span>' : '') + '</div>' + oldTable(mine, ls.data.history, { sales: ls.sales, titles: titles, none: 'No listing of this kind on this list.' });
      }
      h += '</div>';
    }
    /* the new listings of this kind: the portal's own hand-overs */
    var rowsAll = (F.rows || []).filter(function (r) { return sq ? (r.rev2 || r.launch) : r.rev1; }), anyLaunch = sq && rowsAll.some(function (r) { return !!r.launch; });
    var picks = [['all', 'Every listing'], ['waiting', 'Waiting'], ['revised', 'Revised'], ['unchanged', 'Handed back unchanged'], ['not_revised', 'Not revised']];
    var shown = rowsAll.filter(function (r) { return freshPick(r, LR.pick, st) && hit(r.item_id + ' ' + r.account + ' ' + r.title); });
    h += '<div class="lrv-panel"><h3>' + esc(KIND[kind]) + ': new listings, the ' + stName + '</h3><div class="lrv-lead">' +
      (sq ? 'The portal hands a new listing over 7 days after its first morning for its second revision, with the search report. ' + (anyLaunch ? 'The keyword campaign built for it at launch is beside it. ' : '')
          : 'The portal hands a new listing over 72 hours after its first morning for its first revision; it stays in the campaign it is in. ') +
      'Given ' + cnt(KF.given) + ' · handed back ' + cnt(KF.back) + ' (' + cnt(KF.revised) + ' revised, ' + cnt(KF.unchanged) + ' unchanged) · waiting ' + cnt(KF.waiting) + '. Showing the ' + cnt(rowsAll.length) + ' with the newest activity; find any other by its item id. The live queue is on <a class="lrv-a" href="#adtoolRevisions">Revision updates</a>.</div>' +
      '<div class="lrv-chips">' + picks.map(function (p) { return '<button class="lrv-chip' + (LR.pick === p[0] ? ' on' : '') + '" data-lrv="pick" data-v="' + p[0] + '">' + esc(p[1]) + '<b>' + cnt(rowsAll.filter(function (r) { return freshPick(r, p[0], st); }).length) + '</b></button>'; }).join('') + '</div>' +
      freshTable(shown, { stages: anyLaunch ? ['launch', st] : [st], none: LR.q ? 'No listing here matches the find box.' : 'No new listing of this kind has been handed over yet.' }) + '</div>';
    /* given in a list, and not revised or still waiting */
    var open = (O.open || []).filter(function (r) { return kindOf(r) === kind; }), nrr = open.filter(function (r) { return r.outcome === 'not_revised'; }), pen = open.filter(function (r) { return r.outcome !== 'not_revised'; });
    var tab = LR.openTab === 'pending' ? 'pending' : 'not_revised', list = (tab === 'pending' ? pen : nrr).filter(function (r) { return hit(r.item_id + ' ' + r.account + ' ' + r.title + ' ' + r.reason + ' ' + (titles[r.list_id] || '')); });
    var reasons = ((O.reasons_kind || {})[kind]) || [];
    h += '<div class="lrv-panel" id="lrvOpen"><h3>' + esc(KIND[kind]) + ': given in a list, and not revised</h3><div class="lrv-lead">Every listing of this kind that was on a list and was not revised, with the reason the agent wrote. Nothing is dropped from a list quietly.</div>' +
      '<div class="lrv-chips"><button class="lrv-chip' + (tab === 'not_revised' ? ' on' : '') + '" data-lrv="tab" data-v="not_revised">Not revised<b>' + cnt(KL.not_revised == null ? nrr.length : KL.not_revised) + '</b></button><button class="lrv-chip' + (tab === 'pending' ? ' on' : '') + '" data-lrv="tab" data-v="pending">Waiting<b>' + cnt(KL.pending == null ? pen.length : KL.pending) + '</b></button>' +
      (tab === 'not_revised' ? reasons.map(function (x) { return '<span class="lrv-chip still">' + esc(x.kind) + '<b>' + cnt(x.n) + '</b></span>'; }).join('') : '') + '</div>';
    if (!list.length) h += '<div class="lrv-sub" style="padding:8px 2px">' + (tab === 'pending' ? 'Nothing of this kind is waiting.' : 'Every listing of this kind given so far was revised.') + '</div>';
    else h += '<div class="lrv-wrap"><table class="lrv-tbl"><thead><tr><th>Listing, its list, and what was asked</th><th>Given (UK time)</th><th>' + (tab === 'pending' ? 'State' : 'Why it was not revised') + '</th><th>Campaign</th><th title="A revision at 72 hours or at 7 days was a new-listing revision; the others came from a list">Its revisions, and what is next</th></tr></thead><tbody>' +
      list.map(function (r) { return '<tr><td>' + itemCell(r, true) + '<div class="lrv-from"><div><a class="lrv-a" data-lrv="list" data-k="' + kind + '" data-v="' + esc(r.list_id) + '">' + listName(r.list_id, titles) + '</a></div>' + (r.ask ? '<div class="lrv-sub">' + esc(r.ask) + '</div>' : '') + '</div></td><td class="lrv-when">' + givenCell(r) + '</td><td class="lrv-mid">' + (tab === 'pending' ? '<span class="lrv-pill wait">Waiting</span>' : whyCell(r.reason)) + (r.note ? '<div class="lrv-sub">' + esc(r.note) + '</div>' : '') + '</td><td>' + campCell(r) + '</td><td>' + histCell(r.item_id, H) + recordLink(r.item_id) + '<div class="lrv-nextb">' + nextOld(r) + '</div></td></tr>'; }).join('') + '</tbody></table></div>';
    h += '</div>';
    /* the latest revisions of this kind, from the lists */
    var recentAll = O.recent || [], recent = recentAll.filter(function (r) { return kindOf(r) === kind && hit(r.item_id + ' ' + r.account + ' ' + r.title + ' ' + r.title_before + ' ' + r.title_after + ' ' + (titles[r.list_id] || '')); });
    h += '<div class="lrv-panel"><h3>' + esc(KIND[kind]) + ': the latest revisions from your lists</h3><div class="lrv-lead">Newest first' + (recentAll.length >= ((D.limits || {}).recent || 200) ? ', those of this kind among the last ' + recentAll.length + ' of both. Older ones are under their list, under their day in the chart, or under the item id in the find box' : '') + '. Words added to a title are in green; words taken out are struck through.</div>' +
      oldTable(recent, H, { list: true, titles: titles, none: LR.q ? 'No revision here matches the find box.' : 'No revision of this kind is on record yet.' }) + '</div>';
    return h;
  }

  /* ---- the whole record: both kinds, by account and by month; the reviews and the resting titles, list by list ---- */
  function paintWhole(D) {
    var O = D.old || {}, T = O.totals || {}, titles = D.list_titles || {};
    var h = '<h3 class="lrv-hd">The whole record of the lists</h3><div class="lrv-top four" style="margin-top:10px">' +
      tile('Given in lists', cnt(T.given), 'on ' + pl(T.lists, 'list', 'lists') + ' · ' + cnt(T.items) + ' different listings') +
      tile('Revised from lists', cnt(T.revised), cnt(T.title_changed) + ' with a new title · ' + cnt(T.description_only) + ' description only', 'ok') +
      tile('Titles resting', cnt(T.resting), 'a revised title is left alone for 30 days') +
      tile('Given to revised', T.hours_median == null ? '—' : esc(hoursTxt(T.hours_median)), 'the middle listing, where both times are on record') +
      '</div>';
    h += '<div class="lrv-two"><div class="lrv-panel"><h3>By account</h3><div class="lrv-wrap"><table class="lrv-tbl"><thead><tr><th>Account</th><th class="lrv-num">Given</th><th class="lrv-num">Revised</th><th class="lrv-num">SQR campaign</th><th class="lrv-num">Smart</th><th class="lrv-num">Not revised</th><th class="lrv-num">Waiting</th></tr></thead><tbody>' +
      ((O.by_account || []).map(function (a) { return '<tr><td><b>' + esc(a.account || '—') + '</b></td><td class="lrv-num">' + cnt(a.given) + '</td><td class="lrv-num">' + cnt(a.revised) + '</td><td class="lrv-num">' + (a.sqr == null ? '—' : cnt(a.sqr)) + '</td><td class="lrv-num">' + (a.smart == null ? '—' : cnt(a.smart)) + '</td><td class="lrv-num">' + cnt(a.not_revised) + '</td><td class="lrv-num">' + cnt(a.pending) + '</td></tr>'; }).join('') || '<tr><td colspan="7" class="lrv-sub">Nothing yet.</td></tr>') + '</tbody></table></div><div class="lrv-sub" style="margin-top:6px">SQR campaign and Smart are the revised listings of each kind.</div></div>' +
      '<div class="lrv-panel"><h3>By month</h3><div class="lrv-lead">Press a month to see its revisions.</div><div class="lrv-wrap"><table class="lrv-tbl"><thead><tr><th>Month</th><th class="lrv-num">Given</th><th class="lrv-num">Revised</th><th class="lrv-num">SQR campaign</th><th class="lrv-num">Smart</th><th class="lrv-num">Not revised</th></tr></thead><tbody>' +
      ((O.months || []).map(function (m) { return '<tr class="lrv-row" data-lrv="month" data-v="' + esc(m.month) + '"><td><b>' + esc(monthTxt(m.month)) + '</b></td><td class="lrv-num">' + cnt(m.given) + '</td><td class="lrv-num">' + cnt(m.revised) + '</td><td class="lrv-num">' + (m.sqr == null ? '—' : cnt(m.sqr)) + '</td><td class="lrv-num">' + (m.smart == null ? '—' : cnt(m.smart)) + '</td><td class="lrv-num">' + cnt(m.not_revised) + '</td></tr>'; }).join('') || '<tr><td colspan="6" class="lrv-sub">Nothing yet.</td></tr>') + '</tbody></table></div></div></div>';
    var rvLine = function (x) { return '<div class="lrv-h"><b style="min-width:92px">' + esc(dayTxt(x.day)) + '</b> <a class="lrv-a" data-lrv="list" data-v="' + esc(x.list_id) + '">' + listName(x.list_id, titles) + '</a> <span class="lrv-sub">' + pl(x.n, 'listing', 'listings') + (x.sqr == null ? '' : ': ' + cnt(x.sqr) + ' SQR campaign, ' + cnt(x.smart) + ' Smart') + '</span></div>'; };
    var rvNext = (O.reviews || []).filter(function (x) { return String(x.day) >= String(D.today || ''); }), rvPast = (O.reviews || []).filter(function (x) { return String(x.day) < String(D.today || ''); });
    h += '<div class="lrv-two"><div class="lrv-panel"><h3>Reviews coming up, list by list</h3><div class="lrv-lead">The agent looks at a revised listing again about 14 days after the revision. These are the days each list falls due: ' + cnt(T.reviews_due_14d) + ' listings in the next 14 days. Whether a review was carried out is not on record here.</div>' +
      (rvNext.map(rvLine).join('') || '<div class="lrv-sub">None coming up.</div>') + (rvPast.length ? '<div class="lrv-sub" style="margin:10px 0 4px">Fell due in the last 7 days</div>' + rvPast.map(rvLine).join('') : '') + '</div>' +
      '<div class="lrv-panel"><h3>Titles free to change again</h3><div class="lrv-lead">A revised title rests for 30 days. These are the days the resting titles come free.</div>' +
      ((O.rest_free || []).map(function (x) { return '<div class="lrv-h"><b style="min-width:92px">' + esc(dayTxt(x.day)) + '</b> <span class="lrv-sub">' + pl(x.n, 'title', 'titles') + '</span></div>'; }).join('') || '<div class="lrv-sub">No title is resting.</div>') + '</div></div>';
    return h;
  }

  /* ---- paint, load, act ---- */
  function paint() {
    var box = $('lrvBody'); if (!box) return;
    if (LR.err && !LR.data) { box.innerHTML = '<div class="lrv-empty">The record could not load: ' + esc(LR.err) + '</div>'; return; }
    var D = LR.data; if (!D) { box.innerHTML = '<div class="spinner"></div>'; return; }
    var K = D.kinds || {}, Q = K.sqr || {}, M = K.smart || {}, q = LR.q.trim(), isId = /^\d{9,14}$/.test(q.replace(/\s/g, '')), R = D.rules || {};
    var seg = function (k, X, sub) { return '<button class="lrv-segb' + (LR.part === k ? ' on' : '') + '" data-lrv="part" data-v="' + k + '"><b>' + esc(KIND[k]) + '</b><span>' + esc(sub) + '</span><span>' + cnt(X.revised) + ' revised of ' + cnt(X.given) + ' given · ' + cnt(X.not_revised) + ' not revised' + (num(X.unchanged) ? ' · ' + cnt(X.unchanged) + ' handed back unchanged' : '') + ' · ' + cnt(X.waiting) + ' waiting</span></button>'; };
    var h = paintUp(D) + paintTop(D) + paintChart(D) +
      '<div class="lrv-bar" style="margin-top:14px"><input id="lrvQ" type="search" placeholder="Find an item id, a title or an account" value="' + esc(LR.q) + '">' +
      (isId ? '<button class="minibtn" data-lrv="item" data-v="' + esc(q.replace(/\s/g, '')) + '">Open the whole record of ' + esc(q.replace(/\s/g, '')) + '</button>' : '<span class="lrv-sub">Type an item id and press Enter for its whole record: every time it was given and every revision.</span>') +
      '<span class="lrv-sub" style="margin-left:auto">Engine time ' + esc(D.now_uk || '') + ' UK · refreshes every 5 minutes</span></div>' +
      paintPanel(D) +
      '<h3 class="lrv-hd" id="lrvParts">The record, in two parts</h3>' +
      '<div class="lrv-seg" style="margin-top:10px">' + seg('sqr', Q, 'Revised with its keyword campaign: the rows you mark SQR, a new listing’s campaign at launch, and its second revision at 7 days') +
      seg('smart', M, 'Revised and kept in the campaign it is in: the rows you mark keep it, and a new listing’s first revision at 72 hours') + '</div>' +
      paintPart(D, LR.part === 'smart' ? 'smart' : 'sqr') + paintWhole(D) +
      '<div class="lrv-foot">' + [R.sqr, R.smart, R.upcoming, R.old, R.fresh, R.day ? R.day + '; ' + (R.month || '') : '', R.ebay].filter(Boolean).map(function (x) { return esc(String(x).charAt(0).toUpperCase() + String(x).slice(1)) + '.'; }).join(' ') + (LR.err ? ' <span style="color:var(--bad)">The last refresh failed (' + esc(LR.err) + '); this is the answer before it.</span>' : '') + '</div>';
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
  function toggleList(id, fromLink, quiet, kind) {
    /* a list's name elsewhere on the page always OPENS the list and brings it into view; its own row opens and shuts it.
       kind: the part the link belongs to. A list with no listing of the part that is open is shown in the other part. */
    if (LR.openList === id && !fromLink) { LR.openList = ''; paint(); return; }
    if (kind === 'sqr' || kind === 'smart') LR.part = kind;
    else {
      var L = (((LR.data || {}).old || {}).lists || []).filter(function (x) { return x.list_id === id; })[0];
      if (L && L[LR.part + '_n'] != null && !num(L[LR.part + '_n'])) LR.part = LR.part === 'sqr' ? 'smart' : 'sqr';
    }
    LR.openList = id; LR.jump = quiet ? '' : 'lrvList';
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
    if (kind === 'part') { LR.part = v === 'smart' ? 'smart' : 'sqr'; LR.pick = 'all'; if (el && el.tagName === 'A') LR.jump = 'lrvList'; paint(); }
    else if (kind === 'up') { var i = String(v).indexOf('|'); LR.up = { when: i < 0 ? String(v) : String(v).slice(0, i), type: i < 0 ? '' : String(v).slice(i + 1) }; LR.upAll = false; var inUp = false, n = el; while (n) { if (n.id === 'lrvUp') { inUp = true; break; } n = n.parentNode; } if (!inUp) LR.jump = 'lrvUp'; paint(); }
    else if (kind === 'upall') { LR.upAll = true; paint(); }
    else if (kind === 'tab') { LR.openTab = v; paint(); }
    else if (kind === 'pick') { LR.pick = v; paint(); }
    else if (kind === 'close') { LR.panel = null; paint(); }
    else if (kind === 'shut') { LR.openList = ''; paint(); }
    else if (kind === 'item') openItem(String(v).replace(/\D/g, ''));
    else if (kind === 'list') toggleList(v, !!(el && el.tagName === 'A'), false, el && el.getAttribute ? el.getAttribute('data-k') : '');
    else if (kind === 'sales') loadSales(v);
    else if (kind === 'day') openRange(v, v, 'Revised on ' + dayTxt(v));
    else if (kind === 'month') { var y = Number(v.slice(0, 4)), m = Number(v.slice(5, 7)), last = new Date(Date.UTC(y, m, 0)).getUTCDate(); openRange(v + '-01', v + '-' + (last < 10 ? '0' : '') + last, 'Revised in ' + monthTxt(v)); }
    else if (kind === 'jump') { LR.openTab = v === 'waiting' ? 'pending' : 'not_revised'; LR.jump = 'lrvOpen'; paint(); }
  }
  function load() {
    if (!$('lrvBody')) return;
    ask({}).then(function (d) { LR.data = d; LR.err = ''; paint(); }).catch(function (e) { LR.err = fail(e); paint(); });
    if (LR.timer) clearTimeout(LR.timer);
    LR.timer = setTimeout(function () { if ($('lrvBody')) load(); }, 5 * 60 * 1000);
  }
  VIEWS.adtoolListingRevisions = {
    label: 'Listing update', order: 52.6, roles: ROLES,
    icon: '<path d="M9 4h6v3H9z"/><path d="M9 5.5H6v14.5h12V5.5h-3"/><path d="M9 13l2 2 4-4.5"/>',
    render: function () {
      return '<div class="hgroup enter d1"><h1>Listing <span class="goldtext">update</span></h1><span class="sub" style="flex:1 1 320px;min-width:0">what is coming for revision and on which day; and the revision agent’s record in two parts, SQR campaign and Smart: what was given, when, what was done, and what is next</span>' +
        '<button class="minibtn" id="lrvRefresh" style="margin-left:auto;flex:none">Refresh</button></div><div id="lrvBody" class="enter d2"><div class="spinner"></div></div>';
    },
    init: function () {
      LR.data = null; LR.err = ''; LR.lists = {}; LR.openList = ''; LR.panel = null; LR.q = ''; LR.up = { when: 'now', type: '' }; LR.upAll = false; LR.pick = 'all';
      /* Refresh reads the board again, and the open list with it, without moving the page */
      var b = $('lrvRefresh'); if (b) b.onclick = function () { var id = LR.openList; LR.lists = {}; load(); if (id) toggleList(id, true, true, LR.part); };
      var box = $('lrvBody');
      if (box) box.onclick = function (e) {
        var t = e.target; while (t && t !== box && !(t.getAttribute && t.getAttribute('data-lrv'))) t = t.parentNode;
        if (!t || t === box) return;
        /* a link or a button inside a row or a tile acts for itself, not for what is behind it */
        var inner = e.target; while (inner && inner !== t) { if (inner.tagName === 'A' || inner.tagName === 'BUTTON') return; inner = inner.parentNode; }
        act(t.getAttribute('data-lrv'), t.getAttribute('data-v') || '', t);
      };
      load();
    }
  };
})();

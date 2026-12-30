/* view-adsCentre.js — Hasib items 10/18/22: the advertising command centre. Combined tiles →
 * per-account cards → per-item board in eBay's own vocabulary, fed by the intraday snapshot.
 * The waste rows (£3+ today, zero orders) lead the table, red, exactly per his rule. */
(function () {

  /* review 4: ad revenue = earnings. 10 Nov (owner): the centre is pinned into Husnain's portal,
     so a Team Lead may open it — spend, clicks, CPC, which campaigns are live, and the waste alarm,
     which is a loss alert and his to act on. Ad revenue is still earnings: the engine strips every
     one and sets spend_only, and acSpendOnly below removes the blocks that were only ever revenue
     (the organic/promoted split, the ad-revenue and ROAS columns) rather than drawing them empty. */
  var AC_ROLES = ['Advertising Manager', 'Management', 'Ops Head', 'Team Lead'];
  function acSpendOnly(d) { return !!(d && d.spend_only); }
  /* sort: {key:'', dir:-1} means "nothing chosen", which is the board's own order — the waste rows
     first, then the biggest spend today. A choice is remembered per browser under AC_SORT_KEY. */
  var AC = { timer: null, days: 14, period: '', acct: '', from: '', to: '', items: [], lastDays: 14, win: '14d', landNote: '', sort: { key: '', dir: -1 },
    /* 20 Nov (owner): the went-negative signals, read from the Signals feed and drawn here instead */
    neg: [], negAt: 0, negLoading: null, negDate: '', negProv: [], negAcks: {}, negAckDay: '', negActed: {}, negDays: [], bridged: {},
    /* 22 Nov (owner): a tile, clicked, narrows the board to exactly the listings it counts */
    focus: '',
    /* 19 Dec (owner): the Product history boxes under a tile's rows are a choice per tile, pressed on the list's bar */
    hist: {} };
  /* the tiles that narrow the board: which rows each one means, and the sentence over them */
  var AC_FOCUS = {
    spend:  { pick: function (r) { return (acNum(r.spend_today) || 0) > 0; },  sortKey: 'spend_today',  what: 'spent on ads today' },
    clicks: { pick: function (r) { return (acNum(r.clicks_today) || 0) > 0; }, sortKey: 'clicks_today', what: 'were clicked today' },
    sold:   { pick: function (r) { return (acNum(r.sold_today) || 0) > 0; },   sortKey: 'sold_today',   what: 'sold through their ads today' },
    waste:  { pick: function (r) { return !!r.waste; },                        sortKey: 'spend_today',  what: 'have spent \u00a33 or more today without a single order' },
    /* 27 Nov (owner): "a box showing ROAS, the listings giving under 3 in red, the same as the
       \u00a33 waste box" — the window's ROAS under 3\u00d7 on \u00a33 or more of spend, worst first.
       19 Dec (owner): "the way it shows ROAS under 3, keep ROAS under 2, under 4 and under 5 the same
       way, each its own page like the others" — one entry per line, added below from AC_ROAS_LINES. */
    window: { pick: function (r) { return (acNum(r.spend_14d) || 0) > 0; },    sortKey: 'spend_14d',    what: function () { return 'spent on ads over ' + acWinWords(); } },
    neg:    { pick: function () { return false; },                             sortKey: '',             what: 'went negative and nobody has acted on them' }
  };
  /* the ROAS lines, each a tile and a list of its own; the rule under all four is the 27 Nov one:
     \u00a33 or more spent over the window and under N\u00d7 of credited sales for each \u00a31 of it */
  var AC_ROAS_LINES = [2, 3, 4, 5];
  AC_ROAS_LINES.forEach(function (n) {
    AC_FOCUS['roas' + n] = { line: n, pick: function (r) { return acUnderRoas(r, n) && acRunning(r); }, sortKey: 'roas_14d', asc: true,
      what: function () { return 'bring back under ' + n + '\u00d7 what they spent on ads over ' + acWinWords() + ' (\u00a33 or more spent)'; } };
  });
  /* 31 Dec (owner): "a separate option to see the history of Morning peak time and Evening peak time listings — boxes for
     both, one click shows only those". Membership is the peak list's open rows (the engine puts each row's hours on the
     item), split as the peak pages split them (the engine's adPeakHomeBand rule); an all-day row (a stretch of 12 hours or
     more, the new listings' 07-00) belongs to neither box. */
  function acPeakBand(hours) {
    var parts = String(hours == null ? '' : hours).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!parts.length) { return ''; }
    var rs = parts.map(function (p) { var m = /^(\d{1,2})\s*-\s*(\d{1,2})$/.exec(p); return m ? [Number(m[1]), Number(m[2])] : null; });
    if (rs.some(function (r) { return !r; })) { return 'mixed'; }
    if (rs.some(function (r) { var len = r[1] > r[0] ? r[1] - r[0] : (r[1] + 24 - r[0]); return len >= 12; })) { return 'allday'; }
    if (rs.every(function (r) { return r[0] < 15 && r[1] > r[0] && r[1] <= 15; })) { return 'morning'; }
    if (rs.every(function (r) { return r[0] >= 15; })) { return 'evening'; }
    return rs[0][0] >= 15 ? 'evening' : 'morning';
  }
  AC_FOCUS.peakMorning = { peak: 'morning', pick: function (r) { return acPeakBand(r.peak_hours) === 'morning'; }, sortKey: 'spend_14d', what: 'are on the Morning peak time list' };
  AC_FOCUS.peakEvening = { peak: 'evening', pick: function (r) { return acPeakBand(r.peak_hours) === 'evening'; }, sortKey: 'spend_14d', what: 'are on the Evening peak time list' };
  function acUnderRoas(r, n) { var sp = acNum(r.spend_14d) || 0, ro = r.roas_14d; return sp >= 3 && ro != null && Number(ro) < n; }
  /* 20 Dec (owner, PPC Final Rules, Rule 19): the under-ROAS lists carry RUNNING items only — a listing whose
     CPC ad is paused is already stopped and belongs in the box of stops, not in a list of things to act on.
     An engine answer without the flag (older) filters nothing, so a row is never hidden on a guess. */
  function acRunning(r) { return r.cpc_live === undefined || r.cpc_live === null ? true : !!r.cpc_live; }
  /* the ROAS line of the tile in focus, or 0 when the tile in focus is not a ROAS one */
  function acFocusLine() { var f = AC_FOCUS[AC.focus]; return f && f.line ? f.line : 0; }
  /* 19 Dec (owner): "if I press the Product history button, every one of those listings' history comes;
     if I do not press it, the items come as they are, the simple figures". The boxes under the rows are
     therefore a choice per tile: OFF on the four ROAS tiles until the button is pressed, ON behind the
     Wasting tile as it has been since 20 Nov, and the button turns either the other way. */
  function acHistCan() { var f = AC_FOCUS[AC.focus]; return !!(f && (AC.focus === 'waste' || f.line || f.peak)); }
  function acHistOn() {
    var f = AC.focus;
    if (!f || !AC_FOCUS[f]) { return false; }
    if (Object.prototype.hasOwnProperty.call(AC.hist, f)) { return !!AC.hist[f]; }
    return f === 'waste';
  }
  function acFocusRows(rows) { var f = AC_FOCUS[AC.focus]; return f ? rows.filter(f.pick) : rows; }
  function acWinWords() { return AC.win === 'today' ? 'today' : AC.win === 'yesterday' ? 'yesterday' : 'the last ' + AC.lastDays + ' days'; }
  /* the ROAS rule: \u00a33 or more spent over the window and under \u00a33 of credited sales for each \u00a31 of it */
  function acLowRoas(r) { return acUnderRoas(r, 3); }
  function acLowIntro(r, n) {
    var line = Number(n) || acFocusLine() || 3;
    return { intro: 'This row is red: ROAS ' + (Number(r.roas_14d) || 0).toFixed(1) + '\u00d7 over ' + acWinWords() + ' \u2014 ' + acGBP(r.rev_14d) + ' of sales credited to the ad against ' + acGBP(r.spend_14d) + ' spent, under the ' + line + '\u00d7 line. Its Product history, in the page\u2019s own order:' };
  }
  var AC_NEG_TYPE = 'WENT NEGATIVE YESTERDAY';
  /* the window in words, for every heading that names it: today, yesterday, the dates picked, or the last N days */
  function acWin(d) {
    d = d || {};
    if (d.period === 'today') { return 'today'; }
    if (d.period === 'yesterday') { return 'yesterday'; }
    if (AC.from && AC.to && d.from && d.to) { return String(d.from) + ' \u2192 ' + String(d.to); }
    return 'last ' + (d.days || 14) + ' days';
  }
  var AC_SORT_KEY = 'm98m:adsCentre:sort';

  /* `acc-tbl`, not `ac-tbl`: view-adtool-campaigns.js declares its OWN `.ac-tbl` with a different
   body. VIEW_CSS is one array joined in splice order, and the two portals splice these files in a
   different order, so sharing the name made the same class resolve differently in each portal. That
   is precisely the drift the shared-shell design exists to prevent. Do not rename it back. */
VIEW_CSS.push(
    '.ac-tiles{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin-bottom:16px}' +
    '.ac-tile{border:1px solid var(--gold-line);border-radius:12px;padding:14px 16px;background:var(--panel-2)}' +
    '.ac-tile .k{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800}' +
    '.ac-tile .v{font-size:24px;font-weight:800;margin-top:5px;font-variant-numeric:tabular-nums}' +
    '.ac-tile.bad .v{color:var(--bad)}.ac-tile.gold .v{color:var(--gold-a)}' +
    '.ac-tile[data-ac-tile]{cursor:pointer;transition:border-color .12s,transform .12s;position:relative}' +
    '.ac-tile[data-ac-tile]:hover{border-color:var(--gold-line-hi);transform:translateY(-1px)}' +
    '.ac-tile.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.ac-tile .s{font-size:10.5px;color:var(--text-3);font-weight:700;margin-top:4px}' +
    '.ac-tile .go{font-size:10px;color:var(--text-3);font-weight:800;letter-spacing:.06em;margin-top:7px}.ac-tile.on .go{color:var(--gold-a)}' +
    '.ac-focus{display:flex;align-items:center;gap:10px;flex-wrap:wrap;border:1px solid var(--gold-a);border-radius:10px;padding:8px 12px;margin:0 0 10px;background:var(--panel-2);font-size:12px;font-weight:700}' +
    '.ac-focus b{color:var(--gold-a)}.ac-focus .minibtn{margin-left:auto}.ac-focus .minibtn+.minibtn{margin-left:0}' +
    '.ac-accs{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px}' +
    '.ac-acc{border:1px solid var(--gold-line);border-radius:11px;padding:10px 14px;background:var(--panel);font-size:12px;font-weight:700}' +
    '.ac-acc b{display:block;font-size:15px;font-variant-numeric:tabular-nums}' +
    '.ac-acc .w{color:var(--bad);font-size:10.5px;font-weight:800}' +
    /* 27 Nov (owner): "the gap between listing details and the rest of the data should be lessened"
       — the item column takes a fixed share of the width instead of every spare pixel, so the
       figures sit closer to it and there is room for the two ROAS columns */
    '.acc-tbl{width:100%;border-collapse:collapse;font-size:12px;min-width:960px;table-layout:auto}' +
    '.acc-tbl th:first-child,.acc-tbl > tbody > tr > td:first-child{width:31%;max-width:420px}' +
    '.acc-tbl th{font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);text-align:right;padding:8px 10px;border-bottom:1px solid var(--gold-line);font-weight:800;white-space:nowrap}' +
    '.acc-tbl th:first-child{text-align:left}' +
    /* every heading of the per-item board sorts it (owner, 22 Oct) */
    '.acc-tbl th.acc-s{cursor:pointer;user-select:none}' +
    '.acc-tbl th.acc-s:hover{color:var(--gold-a)}' +
    '.acc-tbl th .acc-ar{color:var(--gold-a);margin-left:3px}' +
    '.acc-tbl td{padding:7px 8px;border-bottom:1px solid var(--gold-line);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.acc-tbl td:first-child{text-align:left;white-space:normal;min-width:240px}' +
    '.ac-roas{font-weight:800}.ac-roas.ok{color:var(--ok)}.ac-roas.warn{color:var(--warn)}.ac-roas.bad{color:var(--bad)}.ac-roas.none{color:var(--text-3);font-weight:600}' +
    '.ac-waste td{background:var(--bad-soft,rgba(255,80,80,.08))}' +
    '.ac-waste td:first-child{border-left:3px solid var(--bad)}' +
    /* the two links under an item: eBay, and this listing\'s own Product history in a new tab */
    '.ac-eb{color:var(--text-3);font-weight:800;text-decoration:none}' +
    '.ac-eb:hover{color:var(--gold-a)}' +
    /* R7-8 organic vs promoted split */
    '.ac-split{border:1px solid var(--gold-line);border-radius:12px;padding:14px 16px;background:var(--panel-2);margin-bottom:16px}' +
    '.ac-split-h{font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);font-weight:800;margin-bottom:9px}' +
    '.ac-bar{height:16px;border-radius:8px;overflow:hidden;background:var(--ok,#2fb170);display:flex}' +
    '.ac-bar-p{display:block;height:100%;background:var(--gold-a);border-right:2px solid var(--panel-2)}' +
    '.ac-bar-lg{display:flex;flex-wrap:wrap;gap:14px;margin-top:9px;font-size:12.5px;font-weight:700;align-items:center}' +
    '.ac-bar-lg b{font-weight:800}' +
    '.ac-lg-p b{color:var(--gold-a)}.ac-lg-o b{color:var(--ok,#2fb170)}' +
    '.ac-bar-tot{margin-left:auto;color:var(--text-3);font-weight:800}' +
    '.ac-split-note{font-size:11px;color:var(--text-3);font-weight:600;margin-top:9px;line-height:1.5}' +
    /* 20 Nov (owner): under every RED row, the listing's own Product history blocks — By period,
       All-time daily, Where its ads sit — drawn small enough to sit in one box with the row. */
    /* the outer board's cell rules are written for ITS cells; the child combinator keeps them off the
       small tables inside the box, which would otherwise inherit the red wash, the red left border and
       the 240px first column */
    '.acc-tbl > tbody > tr.ac-sub > td{padding:0 10px 12px;text-align:left;white-space:normal;background:var(--bad-soft,rgba(255,80,80,.05))}' +
    '.acc-tbl > tbody > tr.ac-sub > td:first-child{border-left:3px solid var(--bad);min-width:0}' +
    '.acc-tbl > tbody > tr.ac-sub:hover > td{background:var(--bad-soft,rgba(255,80,80,.05))}' +
    '.ac-d{width:0;min-width:100%;box-sizing:border-box;overflow:hidden;border:1px solid var(--gold-line);border-radius:12px;background:var(--panel-2);padding:10px 12px;font-size:11px;color:var(--text-2);line-height:1.45}' +
    /* one campaign = one short card: who/what/status on a line, then its money by window underneath,
       so the eighteen columns of the Product history table fit the box without a sideways scroll */
    '.ac-dcamp{border:1px solid var(--gold-line);border-radius:10px;padding:8px 10px;margin:6px 0 0;background:var(--panel)}' +
    '.ac-dch{display:flex;gap:6px 16px;flex-wrap:wrap;align-items:center;font-size:10.5px;margin:0 0 6px;color:var(--text)}' +
    '.ac-dch .ac-dkv{font-size:8.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--text-3);font-weight:800;margin-right:4px}' +
    '.ac-dt.ac-dwin{min-width:0;width:auto}' +
    '.ac-d h4{margin:0 0 3px;font-size:11.5px;font-weight:800;color:var(--text);display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}' +
    '.ac-dsrc{font-size:8.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--text-3);font-weight:800;border:1px solid var(--gold-line);border-radius:6px;padding:1px 6px;white-space:nowrap}' +
    '.ac-dsrc.on{color:var(--gold-a);border-color:rgba(242,176,53,.5)}' +
    '.ac-dsub{font-size:10px;color:var(--text-3);line-height:1.5;margin:0 0 6px}' +
    '.ac-dsec{padding:8px 0 2px;border-top:1px solid var(--gold-line)}.ac-dsec:first-child{border-top:0;padding-top:0}' +
    '.ac-dopen{margin-left:auto;font-size:10px;font-weight:800;color:var(--gold-a);text-decoration:underline;text-underline-offset:2px;white-space:nowrap}' +
    '.ac-dt{width:auto;min-width:640px;border-collapse:collapse;font-size:10.5px;font-variant-numeric:tabular-nums}' +
    '.ac-dt th,.ac-dt td{background:transparent;border-left:0;min-width:0}' +
    '.ac-dt th{font-size:8.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--text-3);font-weight:800;padding:3px 6px;border-bottom:1px solid var(--gold-line);text-align:right;white-space:nowrap}' +
    '.ac-dt th:first-child,.ac-dt td:first-child{text-align:left}' +
    '.ac-dt td{padding:3px 6px;border-bottom:1px solid rgba(255,255,255,.05);text-align:right;white-space:nowrap;color:var(--text-2)}' +
    '.ac-dt td:first-child{color:var(--text);font-weight:700;white-space:nowrap;min-width:0}' +
    '.ac-dt td .ac-dsm{display:block;font-size:9px;color:var(--text-3);font-weight:600;white-space:normal}' +
    /* 24 Dec (owner): the By period numbers under a row were too small to read — this table alone is drawn larger */
    '.ac-dt.ac-dper{font-size:12.5px}.ac-dt.ac-dper th{font-size:9.5px;padding:4px 8px}.ac-dt.ac-dper td{padding:5px 8px}.ac-dt.ac-dper td .ac-dsm{font-size:10.5px}' +
    '.ac-dmov{display:inline-block;margin-left:5px;padding:0 5px;border-radius:5px;font-size:8px;letter-spacing:.05em;text-transform:uppercase;font-weight:800;color:var(--gold-a);border:1px solid rgba(242,176,53,.4);vertical-align:1px}' +
    '.ac-dpill{display:inline-block;padding:1px 7px;border-radius:9px;font-size:9.5px;font-weight:800;border:1px solid rgba(242,176,53,.5);color:var(--gold-a)}' +
    '.ac-dchart{max-width:1100px}.ac-dchart svg{width:100%;height:auto;display:block}' +
    '.ac-dchart-ec{width:100%;min-height:200px}' +
    '.ac-d .at-dtabs{margin:0 0 6px}.ac-d .at-dtabs button{padding:4px 9px;font-size:11px}' +
    '.ac-dleg{display:flex;gap:12px;flex-wrap:wrap;font-size:9.5px;color:var(--text-3);font-weight:700;margin:0 0 4px}.ac-dleg i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:4px;vertical-align:-1px}' +
    '.ac-dwait{color:var(--text-3);font-size:11px;padding:4px 0}' +
    /* 20 Nov (owner): the product's picture on every row, and the WENT NEGATIVE rows in their own
       colour (amber), before today's red rows, each with the same box underneath */
    '.ac-item{display:flex;gap:9px;align-items:flex-start;min-width:0}' +
    '.ac-item .adt-pc-img{width:42px;height:42px;border-radius:8px;flex:none}' +
    '.ac-item > div{min-width:0}' +
    '.ac-nline{font-size:9.5px;font-weight:800;color:var(--warn);margin-top:3px;white-space:normal;line-height:1.4}' +
    '.ac-nline span{color:var(--text-3);font-weight:700}' +
    '.ac-negh{display:flex;gap:8px;flex-wrap:wrap;align-items:baseline;font-size:11px;color:var(--text-2);font-weight:700;margin:0 0 6px}' +
    '.ac-negh b{color:var(--warn);text-transform:uppercase;letter-spacing:.06em;font-size:10.5px}' +
    '.ac-negsep{height:14px}' +
    '.acc-tbl > tbody > tr.ac-negd > td{padding:9px 10px 4px;text-align:left;font-size:10px;letter-spacing:.07em;text-transform:uppercase;font-weight:800;color:var(--warn);background:transparent;border-bottom:1px solid var(--gold-line);white-space:nowrap}' +
    '.acc-tbl > tbody > tr.ac-negd > td span{color:var(--text-3);letter-spacing:0;text-transform:none;font-weight:700;margin-left:8px}' +
    '.ac-neg td{background:rgba(242,176,53,.11)}' +
    '.ac-neg td:first-child{border-left:3px solid var(--warn)}' +
    '.acc-tbl > tbody > tr.ac-sub.ac-subn > td{background:rgba(242,176,53,.06)}' +
    '.acc-tbl > tbody > tr.ac-sub.ac-subn > td:first-child{border-left:3px solid var(--warn)}' +
    '.acc-tbl > tbody > tr.ac-sub.ac-subn:hover > td{background:rgba(242,176,53,.06)}' +
    /* 27 Nov (owner): the three Peak pages draw their listings in these rows, plainly: no red */
    '.acc-tbl > tbody > tr.ac-sub.ac-subp > td{background:rgba(255,255,255,.025)}' +
    '.acc-tbl > tbody > tr.ac-sub.ac-subp > td:first-child{border-left:3px solid var(--gold-line)}' +
    '.acc-tbl > tbody > tr.ac-sub.ac-subp:hover > td{background:rgba(255,255,255,.025)}' +
    '.ac-nacts{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 0 8px}' +
    '.ac-nacts .minibtn{padding:4px 9px;font-size:10.5px}' +
    '.ac-nackb{margin-left:auto;border-color:var(--gold-line-hi)}' +
    '.ac-nform{margin:0 0 8px}' +
    '.ac-nform textarea{width:100%;box-sizing:border-box;min-height:44px;border:1px solid var(--gold-line);border-radius:8px;background:var(--panel);color:var(--text);padding:6px 8px;font:inherit;font-size:11px}'
  );
  /* ── the went-negative signals, read from the same feed as the Signals page ──
     "Present that data before today's negative-going product, only those products on which no action is
     taken" (owner, 20 Nov). A signal counts as acted on the moment anyone acknowledges it; until then it
     sits here, newest day first, the biggest loss first within a day. */
  function acNegLoad(force) {
    var now = Date.now();
    if (!force && AC.negAt && now - AC.negAt < 60000) { return Promise.resolve(AC.neg); }
    if (AC.negLoading) { return AC.negLoading; }
    AC.negLoading = api('mySignals', {}).then(function (d) {
      AC.neg = ((d && d.signals) || []).filter(function (s) { return s && String(s.type || '') === AC_NEG_TYPE; });
      AC.negDate = String((d && d.date) || '');
      AC.negAt = Date.now(); AC.negLoading = null;
      if ($('acItems')) { acPaintItems(); }
      /* 21 Nov (owner): yesterday's negatives before the Sales Analysis tab exists — when the feed
         holds no card dated yesterday (UK), the engine's own day ledger stands in, marked provisional */
      var yd = acUkDay(-1);
      var cardDays = {}; AC.neg.forEach(function (s) { cardDays[String(s.date)] = true; });
      /* 22 Nov (owner): "if you have the confirmation that no action was executed on it yesterday,
         show it the next day". The engine's ledger is read for a RUN of days, newest first: for every
         day the Signals feed holds no card for, its rows stand in; a row the engine has seen an
         action on (an acknowledgement here, an action logged on the listing, an ad change made
         through the portal) is dropped and remembered, so the same day-and-listing is hidden on the
         Signals card too; everything else carries forward until somebody acts. The engine's
         acknowledgements apply either way (an acknowledged provisional row stays acknowledged when
         the Signals card for it is raised, and the card is told so). */
      api('adsNegativeDay', { day: yd, days: 4 }).then(function (r) {
        var days = (r && r.days && r.days.length) ? r.days : [{ day: yd, acks: (r && r.acks) || {}, rows: (r && r.rows) || [] }];
        AC.negAcks = {}; AC.negActed = {}; AC.negAckDay = yd; AC.negDays = days.map(function (d) { return String(d.day); });
        var prov = [];
        days.forEach(function (d) {
          var day = String(d.day);
          AC.negAcks[day] = d.acks || {};
          (d.rows || []).forEach(function (x) {
            if (x.acted) { (AC.negActed[day] = AC.negActed[day] || {})[String(x.item_id)] = x.acted; return; }
            if (cardDays[day]) { return; }
            prov.push({ type: AC_NEG_TYPE, date: day, item_id: String(x.item_id), account: x.account, title: x.title, image: x.image, provisional: true,
              'Actual Profit': x.actual_profit, value: x.actual_profit, ad_spend: x.spend, orders: x.orders, units: x.units, pending_cost_orders: x.pending_cost_orders,
              actions: ['open record', 'create revision task', 'flag to advertising'], acked_by_me: false, acknowledged_by_others: [] });
          });
        });
        AC.negProv = prov;
        acNegBridge();
        if ($('acItems')) { acPaintItems(); }
      })['catch'](function () { AC.negProv = []; });
      return AC.neg;
    })['catch'](function () { AC.negLoading = null; AC.negAt = Date.now(); return AC.neg; });
    return AC.negLoading;
  }
  /* a Signals card raised for a day and listing that was acknowledged here while provisional: the
     card is acknowledged on the Signals side too, once, with the comment given here */
  function acNegBridge() {
    (AC.neg || []).forEach(function (s) {
      if (s.acked_by_me) { return; }
      var a = acNegAckOf(s); if (!a) { return; }
      var key = acNegKey(s); if (AC.bridged[key]) { return; }
      AC.bridged[key] = true;
      api('acknowledgeSignal', { account: s.account, type: s.type, date: s.date, item_id: s.item_id, note: 'Acknowledged on the Ads command centre ' + String(a.at).replace('T', ' ').slice(0, 16) + (a.email ? ' by ' + a.email.split('@')[0] : '') + ': ' + a.note })
        .then(function () { s.acked_by_me = true; })['catch'](function () { delete AC.bridged[key]; });
    });
  }
  /* the engine's own acknowledgement for a day and listing, if any */
  function acNegAckOf(s) { var d = AC.negAcks[String(s.date)]; return d ? d[String(s.item_id)] : null; }
  function acNegActedOf(s) { var d = AC.negActed[String(s.date)]; return d ? d[String(s.item_id)] : null; }
  function acUkDay(off) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date(Date.now() + (off || 0) * 86400000)); }
  function acNegKey(s) { return [s.account, s.type, s.date, s.item_id].map(function (v) { return String(v == null ? '' : v); }).join('|'); }
  function acNegAll() { return (AC.neg || []).concat(AC.negProv || []); }
  function acNegFind(key) { var all = acNegAll(); for (var i = 0; i < all.length; i++) { if (acNegKey(all[i]) === key) { return all[i]; } } return null; }
  function acNegVal(s) { var v = s['Actual Profit']; if (v == null || v === '') { v = s.value; } return Number(v) || 0; }
  function acNorm(v) { return String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function acNegRows() {
    return acNegAll().filter(function (s) {
      if (s.acked_by_me || (s.acknowledged_by_others && s.acknowledged_by_others.length) || (s.ack_history && s.ack_history.length)) { return false; }
      if (acNegAckOf(s) || acNegActedOf(s)) { return false; }   // acknowledged here, or acted on in the tool
      if (!String(s.item_id || '').trim()) { return false; }
      if (AC.acct) { var a = acNorm(s.account), w = acNorm(AC.acct); if (!(a === w || (a && w && (a.indexOf(w) >= 0 || w.indexOf(a) >= 0)))) { return false; } }
      return true;
    }).sort(function (a, b) { if (String(a.date) !== String(b.date)) { return String(a.date) < String(b.date) ? 1 : -1; } return acNegVal(a) - acNegVal(b); });
  }
  function acNegWhen(s) { var d = dDay(s.date); return String(s.date) === AC.negDate ? 'yesterday, ' + d : 'on ' + d; }
  /* the signal's own figures, as the card printed them: actual profit, then whichever of order earning,
     raw profit and ad fees the feed sent */
  function acNegBits(s) {
    var bits = [];
    if (s['Order Earning'] != null && s['Order Earning'] !== '') { bits.push('order earning ' + dGbp(s['Order Earning'])); }
    if (s['Raw Profit'] != null && s['Raw Profit'] !== '') { bits.push('raw profit ' + dGbp(s['Raw Profit'])); }
    if (s.ad_fees != null && s.ad_fees !== '') { bits.push('ad fees incl VAT ' + dGbp(s.ad_fees)); }
    if (s.provisional) {
      if (s.ad_spend != null) { bits.push('ad spend ' + dGbp(s.ad_spend)); }
      bits.push((s.orders || 0) + ' order' + (s.orders === 1 ? '' : 's') + (s.pending_cost_orders ? ', ' + s.pending_cost_orders + ' not costed yet' : ''));
    }
    return bits;
  }
  function acNegLine(s) {
    var who = String(s.owner_name || s.owner_email || '').trim();
    return 'WENT NEGATIVE ' + esc(String(s.date) === AC.negDate ? 'YESTERDAY' : dDay(s.date).toUpperCase()) + ' \u00b7 ACTUAL PROFIT ' + esc(dGbp(acNegVal(s))) +
      (acNegBits(s).length ? ' <span>\u00b7 ' + esc(acNegBits(s).join(' \u00b7 ')) + '</span>' : '') +
      (who ? ' <span>\u00b7 listed by ' + esc(who) + '</span>' : '') +
      (s.provisional ? ' <span>\u00b7 provisional, from the engine\u2019s ledger</span>' : '');
  }
  function acNegIntro(s) {
    var bits = acNegBits(s);
    if (s.provisional) {
      return 'This listing went negative ' + esc(acNegWhen(s)) + ', on the engine\u2019s own ledger: actual profit <b style="color:var(--warn)">' + esc(dGbp(acNegVal(s))) + '</b>' +
        (bits.length ? ' (' + esc(bits.join(', ')) + ')' : '') + '. The day\u2019s Sales Analysis tab has not been built yet, so this is provisional; acknowledging it here is recorded by the engine and carried onto the Signals card when the tab lands. Nobody has acted on it yet. Its Product history, in the page\u2019s own order:';
    }
    return 'This listing went negative ' + esc(acNegWhen(s)) + ': actual profit <b style="color:var(--warn)">' + esc(dGbp(acNegVal(s))) + '</b>' +
      (bits.length ? ' (' + esc(bits.join(', ')) + ')' : '') + '. Nobody has acted on it yet. Its Product history, in the page\u2019s own order:';
  }
  /* the card's one-tap actions and the acknowledge-with-a-comment form, as the Signals page had them */
  function acNegActs(s) {
    var k = esc(acNegKey(s));
    var acts = (s.actions || []).map(function (a) { return String(a || '').trim(); }).filter(Boolean);
    return '<div class="ac-nacts">' + acts.map(function (a) { return '<button class="minibtn" data-ac-nact="go" data-ac-nkey="' + k + '" data-ac-nlabel="' + esc(a) + '">' + esc(a) + '</button>'; }).join('') +
      '<button class="minibtn ac-nackb" data-ac-nact="ackopen" data-ac-nkey="' + k + '">Acknowledge\u2026</button></div>' +
      '<div class="ac-nform hidden" data-ac-nform="' + k + '"><textarea rows="2" placeholder="What did you find or do about this? (required)"></textarea>' +
      '<div class="ac-nacts" style="margin-top:6px"><button class="minibtn ac-nackb" style="margin-left:0" data-ac-nact="ack" data-ac-nkey="' + k + '">Acknowledge with this comment</button>' +
      '<button class="minibtn" data-ac-nact="ackcancel" data-ac-nkey="' + k + '">Cancel</button></div></div>';
  }
  function acNegForm(box, key) {
    var fs = box.querySelectorAll('[data-ac-nform]');
    for (var i = 0; i < fs.length; i++) { if (fs[i].getAttribute('data-ac-nform') === key) { return fs[i]; } }
    return null;
  }
  function acNegAck(s, form, btn) {
    var ta = form ? form.querySelector('textarea') : null, note = ta ? String(ta.value || '').trim() : '';
    if (!note) { toast('Write a comment first \u2014 what did you find or do about this listing?'); if (ta) { ta.focus(); } return; }
    if (s._busy) { return; }
    s._busy = true; btn.disabled = true; btn.textContent = 'Clearing\u2026';
    var call = s.provisional
      ? api('adsNegativeAck', { day: s.date, item_id: s.item_id, account: s.account, note: note }).then(function (r) { (AC.negAcks[String(s.date)] = AC.negAcks[String(s.date)] || {})[String(s.item_id)] = { at: (r && r.at) || new Date().toISOString(), note: note, email: (r && r.email) || '' }; })
      : api('acknowledgeSignal', { account: s.account, type: s.type, date: s.date, item_id: s.item_id, note: note });
    call.then(function () {
      var key = acNegKey(s);
      AC.neg = (AC.neg || []).filter(function (x) { return acNegKey(x) !== key; });
      AC.negProv = (AC.negProv || []).filter(function (x) { return acNegKey(x) !== key; });
      toast('Acknowledged \u00b7 ' + String(s.title || s.item_id) + ' \u2014 off this list and logged.');
      acPaintItems();
    })['catch'](function (e) {
      s._busy = false; btn.disabled = false; btn.textContent = 'Acknowledge with this comment';
      toast('Not acknowledged: ' + ((e && e.message) || 'no answer'));
    });
  }
  function acNegWire(box) {
    box.onclick = function (ev) {
      var el = ev.target && ev.target.closest ? ev.target.closest('[data-ac-nact]') : null;
      if (!el || !box.contains(el)) { return; }
      var act = el.getAttribute('data-ac-nact'), key = el.getAttribute('data-ac-nkey'), s = acNegFind(key), form = acNegForm(box, key);
      if (!s) { return; }
      if (act === 'ackopen' || act === 'ackcancel') {
        if (form) { form.classList.toggle('hidden', act === 'ackcancel'); if (act === 'ackopen') { var ta = form.querySelector('textarea'); if (ta) { ta.focus(); } } }
        return;
      }
      if (act === 'go') {
        var lab = el.getAttribute('data-ac-nlabel') || '';
        if (typeof window.sgSignalGo === 'function' && window.sgSignalGo(lab)) { toast(lab + ' \u00b7 ' + String(s.item_id) + ' \u2014 it stays on the command centre until someone acknowledges it.'); }
        else { toast('That screen is not part of your version \u2014 ask Management to action \u201c' + lab + '\u201d.'); }
        return;
      }
      if (act === 'ack') { acNegAck(s, form, el); }
    };
  }
  /* the box's opening line and its action strip: a went-negative box carries the signal's own words
     and its actions; a red row's box carries the waste sentence */
  function acIntroFor(el) {
    var key = el && el.getAttribute ? el.getAttribute('data-ac-neg') : '', s = key ? acNegFind(key) : null;
    if (s) { return { intro: acNegIntro(s), acts: acNegActs(s) }; }
    if (el && el.getAttribute && el.getAttribute('data-ac-low')) {
      var id = String(el.getAttribute('data-ac-det') || ''), r = null;
      AC.items.forEach(function (x) { if (String(x.item_id) === id) { r = x; } });
      return r ? acLowIntro(r, Number(el.getAttribute('data-ac-low')) || 0) : null;
    }
    /* a box another page mounted carries its own opening line */
    if (el && el.getAttribute && el.getAttribute('data-ac-intro') != null) { return { intro: esc(String(el.getAttribute('data-ac-intro') || '')), acts: '' }; }
    return null;
  }
  /* ── 27 Nov (owner): THE CENTRE'S ROWS FOR OTHER PAGES. The three Peak pages show their listings
     "with the presentation of the Ads command centre": the same columns, the same Product history
     box under every row, read from the same board and the same listing answer, without the red.
     opts: { ids, account, days, meta: {id: {account,title,image}}, line(id,row) -> html under the
     title, intro(id,row) -> the box's opening sentence, extra(id,row) -> html after the box,
     empty, after(host, rows) }. A listing with no ad activity in the window still gets its row. ── */
  window.ADS_CENTRE_ROWS = { redrawDaily: function (host, mode) {
    /* every box under `host` takes this daily mode and redraws from the answer it already holds */
    AC_DEF_MODE = mode || 'day';
    Array.prototype.forEach.call((host || document).querySelectorAll('[data-ac-det]'), function (el) {
      var id = el.getAttribute('data-ac-det'), e = AC_DET[id];
      if (e) { e.mode = AC_DEF_MODE; }
      if (e && e.data) { el.innerHTML = acDetailHtml(id, acIntroFor(el)); acDailyMount(el, id); }
    });
  }, mount: function (host, opts) {
    if (!host) { return; }
    opts = opts || {};
    var ids = (opts.ids || []).map(String), want = {}; ids.forEach(function (i) { want[i] = 1; });
    host.innerHTML = '<div class="ac-split-note">Reading the board\u2026</div>';
    var days = Math.min(60, Math.max(3, Number(opts.days) || 14));
    var pay = { days: days }; if (opts.account) { pay.account = opts.account; }
    api('adsBoard', pay).then(function (d) {
      if (!document.body.contains(host)) { return; }
      var so = acSpendOnly(d), by = {}, meta = opts.meta || {};
      ((d && d.items) || []).forEach(function (r) { if (r && want[String(r.item_id)]) { by[String(r.item_id)] = r; } });
      var rows = ids.map(function (id) {
        if (by[id]) { return by[id]; }
        var m = meta[id] || {};
        return { item_id: id, account: m.account || '', title: m.title || '', image: m.image || null, spend_today: 0, clicks_today: 0, cpc_today: 0, sold_today: 0, spend_14d: 0, clicks_14d: 0, sold_14d: 0, roas_today: null, roas_14d: null, rev_today: 0, rev_14d: 0, quiet: true };
      });
      /* the page's own order, kept as the answer to "nothing chosen": biggest spend today, then
         biggest spend over the window so the long tail of nought-today rows does not tie */
      rows.sort(function (a, b) { return ((acNum(b.spend_today) || 0) - (acNum(a.spend_today) || 0)) || ((acNum(b.spend_14d) || 0) - (acNum(a.spend_14d) || 0)); });
      var cols = AC_COLS.filter(function (c) { return !(c.money && so); });
      var landing = (d && d.ads_landing) ? '<div class="ac-split-note">' + esc(String(d.landing_note || '')) + '</div>' : '';
      /* 9 Dec (owner): the headings sort, and sorting repaints from the rows already in hand —
         pressing a column never asks the board for the figures a second time. */
      var paint = function () {
        var list = acSortByCol(rows, AC_MSORT) || rows;
        var saveWin = AC.win, saveLast = AC.lastDays; AC.win = days + 'd'; AC.lastDays = days;
        var head = '<thead><tr>' + cols.map(function (c) {
          var on = AC_MSORT.key === c.key;
          return '<th class="acc-s" data-acm-k="' + esc(c.key) + '" title="' + esc('Sort by ' + c.sorts) + '">' +
            esc(acLabel(c)) + (on ? '<span class="acc-ar">' + (AC_MSORT.dir < 0 ? '\u25bc' : '\u25b2') + '</span>' : '') + '</th>';
        }).join('') + '</tr></thead>';
        var h = '';
        if (!list.length) {
          h = '<div class="ac-split-note">' + esc(opts.empty || 'Nothing to show.') + '</div>';
        } else {
          h = '<div class="scroll"><table class="acc-tbl">' + head + '<tbody>';
          list.forEach(function (r) {
            var id = String(r.item_id);
            var line = typeof opts.line === 'function' ? (opts.line(id, r) || '') : '';
            h += '<tr>' + cols.map(function (c, i) { return '<td>' + (i === 0 ? acItemCell(r, line) : c.cell(r)) + '</td>'; }).join('') + '</tr>';
            if (/^\d{9,13}$/.test(id)) {
              var intro = typeof opts.intro === 'function' ? String(opts.intro(id, r) || '') : 'Its Product history, in the page\u2019s own order:';
              h += '<tr class="ac-sub ac-subp"><td colspan="' + cols.length + '"><div class="ac-d" data-ac-det="' + esc(id) + '" data-ac-intro="' + esc(intro) + '">' + acDetailHtml(id, { intro: esc(intro) }) + '</div>' +
                (typeof opts.extra === 'function' ? (opts.extra(id, r) || '') : '') + '</td></tr>';
            }
          });
          h += '</tbody></table></div>';
        }
        AC.win = saveWin; AC.lastDays = saveLast;
        host.innerHTML = landing + h;
        Array.prototype.forEach.call(host.querySelectorAll('[data-ac-det]'), function (el) { acDailyMount(el, el.getAttribute('data-ac-det')); });
        acDetailsLoad(host);          /* a box already read keeps its answer — a repaint costs no call */
        var ths = host.querySelectorAll('th[data-acm-k]'), i;
        for (i = 0; i < ths.length; i++) {
          ths[i].onclick = function () {
            var k = this.getAttribute('data-acm-k'), col = acCol(k);
            if (!col) { return; }
            if (AC_MSORT.key === k) { AC_MSORT.dir = -AC_MSORT.dir; }
            else { AC_MSORT = { key: k, dir: col.text ? 1 : -1 }; }   /* a name reads A→Z, a figure biggest first */
            acMSortSave();
            paint();
          };
        }
        if (typeof opts.after === 'function') { try { opts.after(host, list); } catch (e) {} }
      };
      paint();
    })['catch'](function (e) { host.innerHTML = '<div class="ac-split-note">The board did not answer \u2014 ' + esc((e && e.message) || 'no answer') + '</div>'; });
  } };
  /* ── 27 Nov (owner): "build and present this graph on the Advertising overview and the Ads command
     centre after Today by account: ad spend red, the order earning from the advertised sales green,
     and a third bar, the difference, blue; numbers on every bar; updated through the API every five
     minutes". One mount both pages call; the figures come from adsEarnSeries. ── */
  window.ADS_EARN = { mount: function (host, opts) {
    if (!host) { return; }
    opts = opts || {};
    /* 27 Nov, later (owner): the Advertising money page's bar — 3d to 60d, the account, two dates and
       Apply — is this chart's own, and the ROAS line with its pills and the dashed 5x target ride
       over the bars. The state lives on the host, so the page's five-minute redraw keeps the window
       and the account the reader picked. */
    var ST = (window.__adsEarnState = window.__adsEarnState || {});
    var key = host.id || 'adsEarn';
    var st = ST[key] || (ST[key] = { days: Math.min(92, Math.max(3, Number(opts.days) || 14)), acct: opts.account || '', from: '', to: '', touched: false });
    if (!st.touched && opts.account !== undefined) { st.acct = opts.account || ''; }
    var uid = 'ae' + Math.random().toString(36).slice(2, 8);
    var chip = function (n) { return '<button class="minibtn' + (!st.from && st.days === n ? ' on' : '') + '" data-ae-d="' + n + '">' + n + 'd</button>'; };
    host.innerHTML = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 6px"><h3 style="margin:0;font-size:15px;font-weight:800;flex:1 1 320px">Ad spend against what the advertised sales earned</h3>' +
      '<span style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' + [3, 7, 14, 30, 60].map(chip).join('') +
      '<select class="alx-sel" id="' + uid + 'A" autocomplete="off" style="min-width:130px;padding:6px 8px"><option value="">All accounts</option></select>' +
      '<input type="date" id="' + uid + 'F" class="minibtn" autocomplete="off" style="padding:5px 6px" value="' + esc(st.from) + '"><input type="date" id="' + uid + 'T" class="minibtn" autocomplete="off" style="padding:5px 6px" value="' + esc(st.to) + '">' +
      '<button class="minibtn" id="' + uid + 'P">Apply</button></span></div>' +
      '<div class="ac-split-note" id="' + uid + 'H" style="margin:0 0 8px">Loading\u2026</div>' +
      '<div id="' + uid + 'C" style="width:100%;height:' + (opts.height || 340) + 'px"></div>';
    var el = document.getElementById(uid + 'C'), hint = document.getElementById(uid + 'H');
    var $$ = function (s) { return document.getElementById(uid + s); };
    var gbp = function (v) { var n = Number(v) || 0; return (n < 0 ? '\u2212\u00a3' : '\u00a3') + Math.abs(n).toFixed(2); };
    var kfmt = function (v) { var a = Math.abs(v); return (v < 0 ? '\u2212' : '') + (a >= 10000 ? '\u00a3' + (a / 1000).toFixed(0) + 'k' : a >= 1000 ? '\u00a3' + (a / 1000).toFixed(1) + 'k' : '\u00a3' + Math.round(a)); };
    var remount = function () { window.ADS_EARN.mount(host, opts); };
    /* the bar */
    var selA = $$('A');
    if (selA) { fillAccountSelect(selA, st.acct, function () { st.acct = selA.value || ''; st.touched = true; remount(); }); setTimeout(function () { var seen = {}; for (var i = selA.options.length - 1; i >= 0; i--) { var v = selA.options[i].value; if (seen[v]) { selA.remove(i); } else { seen[v] = 1; } } }, 2500); }
    host.querySelectorAll('[data-ae-d]').forEach(function (b) { b.onclick = function () { st.days = Number(this.getAttribute('data-ae-d')) || 14; st.from = ''; st.to = ''; st.touched = true; remount(); }; });
    var ap = $$('P'); if (ap) { ap.onclick = function () { var f = $$('F'), t = $$('T'); if (f && t && f.value && t.value && f.value <= t.value) { st.from = f.value; st.to = t.value; st.touched = true; remount(); } else { toast('Pick both dates first, the earlier one first.'); } }; }
    /* the figures */
    var payload = st.from ? { from: st.from, to: st.to } : { days: st.days }; if (st.acct) { payload.account = st.acct; }
    api('adsEarnSeries', payload).then(function (d) {
      if (!document.body.contains(el)) { return; }
      var rows = (d && d.rows) || [], T = (d && d.totals) || {};
      var spendEx = rows.reduce(function (s, r) { return s + (Number(r.spend_ex_vat) || 0); }, 0);
      var roasAll = spendEx > 0 ? (Number(T.ad_rev) || 0) / spendEx : null;
      hint.innerHTML = '<b style="color:#ff8a73">spend ' + gbp(T.spend) + '</b> \u00b7 <b style="color:#5fd49a">ad order earning ' + gbp(T.ad_oe) + '</b> \u00b7 <b style="color:#8ab4ff">difference ' + gbp(T.diff) + '</b> \u00b7 <b style="color:#f2b035">ROAS ' + (roasAll == null ? '\u2014' : roasAll.toFixed(2) + '\u00d7') + '</b> against the 5\u00d7 target \u00b7 ' + esc((d.from || '') + ' \u2192 ' + (d.to || '')) + ' \u00b7 ' + (st.acct ? esc(st.acct) : 'all accounts') +
        ' \u00b7 eBay credits ' + gbp(T.ad_rev) + ' of sales to the ads; the earning is that revenue through each day\u2019s own order-earning ratio (window ' + Math.round((Number(d.ratio_window) || 0) * 100) + '%) \u00b7 spend incl VAT, ROAS on spend ex VAT as the money page counts it \u00b7 today is live, refreshed every five minutes';
      if (!rows.length) { el.innerHTML = '<div class="empty">Nothing in this window.</div>'; return; }
      var roas = rows.map(function (r) { var s = Number(r.spend_ex_vat) || 0; return s > 0 ? Math.round((Number(r.ad_rev) || 0) / s * 100) / 100 : null; });
      var draw = function () {
        var ec = window.echarts; if (!ec) { el.innerHTML = '<div class="empty">The chart library did not load.</div>'; return; }
        var inst = ec.getInstanceByDom(el); if (inst) { inst.dispose(); }
        el.innerHTML = ''; inst = ec.init(el, null, { renderer: 'canvas' });
        var up = rows.length > 14;
        var lab = function (color) { return { show: true, position: 'top', color: color, fontSize: 9, fontWeight: 700, rotate: up ? 90 : 0, align: up ? 'left' : 'center', verticalAlign: 'middle', distance: 4, formatter: function (p) { var v = p.value && p.value.value !== undefined ? p.value.value : p.value; return v ? kfmt(v) : ''; } }; };
        var roasMax = Math.max(6, Math.ceil(Math.max.apply(null, [0].concat(roas.filter(function (v) { return v != null; }))) * 1.15));
        inst.setOption({
          backgroundColor: 'transparent', animation: false,
          tooltip: { trigger: 'axis', backgroundColor: 'rgba(4,6,10,.92)', borderColor: 'rgba(255,255,255,.14)', textStyle: { color: '#fff', fontSize: 12 },
            formatter: function (ps) { var i = ps && ps.length ? ps[0].dataIndex : 0, r = rows[i]; if (!r) { return ''; } return r.day + (r.live ? ' \u00b7 live' : '') + (r.missing ? ' \u00b7 not published yet' : '') + '<br>ad spend incl VAT ' + gbp(r.spend) + ' (ex VAT ' + gbp(r.spend_ex_vat) + ')<br>sales credited to the ads ' + gbp(r.ad_rev) + ' \u00b7 ' + (r.units || 0) + ' units<br>ROAS ' + (roas[i] == null ? '\u2014' : roas[i].toFixed(2) + '\u00d7') + '<br>ad order earning ' + gbp(r.ad_oe) + ' (ratio ' + Math.round((r.ratio || 0) * 100) + '%' + (r.ratio_own ? '' : ', the window\u2019s') + ')<br>difference ' + gbp(r.diff); } },
          legend: { top: 0, right: 0, textStyle: { color: '#9aa4b1', fontSize: 11 }, data: ['Ad spend incl VAT', 'Ad order earning', 'Difference', 'ROAS \u00b7 dashed red = the 5\u00d7 target'] },
          grid: { left: 64, right: 56, top: 54, bottom: up ? 60 : 30 },
          xAxis: { type: 'category', data: rows.map(function (r) { return r.label; }), axisLabel: { color: '#66707c', fontSize: 10, interval: 0, rotate: up ? 45 : 0 }, axisTick: { show: false }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.15)' } } },
          yAxis: [
            { type: 'value', axisLabel: { color: '#66707c', fontSize: 10, formatter: function (v) { return v < 0 ? '' : kfmt(v); } }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } }, max: function (v) { return Math.ceil(v.max * 1.95) || 1; }, min: function (v) { return v.min < 0 ? Math.floor(v.min * 1.25) : 0; } },
            { type: 'value', min: -roasMax * 1.25, max: roasMax, axisLabel: { color: '#f2b035', fontSize: 10, formatter: function (v) { return v < 0 ? '' : v + '\u00d7'; } }, splitLine: { show: false } }
          ],
          series: [
            { name: 'Ad spend incl VAT', type: 'bar', data: rows.map(function (r) { return r.spend; }), itemStyle: { color: '#e0563f', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 22, barGap: '12%', label: lab('#ff8a73') },
            { name: 'Ad order earning', type: 'bar', data: rows.map(function (r) { return r.ad_oe; }), itemStyle: { color: '#2fb170', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 22, label: lab('#5fd49a') },
            { name: 'Difference', type: 'bar', data: rows.map(function (r) { return r.diff < 0 ? { value: r.diff, itemStyle: { color: '#4f8df7', opacity: .55, borderRadius: [0, 0, 3, 3] } } : r.diff; }), itemStyle: { color: '#4f8df7', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 22, label: lab('#8ab4ff') },
            { name: 'ROAS \u00b7 dashed red = the 5\u00d7 target', type: 'line', yAxisIndex: 1, data: roas, smooth: false, symbol: 'circle', symbolSize: 6, lineStyle: { color: '#f2b035', width: 2 }, itemStyle: { color: '#f2b035' }, z: 10,
              label: { show: true, position: 'top', distance: 6, formatter: function (p) { return p.value == null ? '' : Number(p.value).toFixed(1) + '\u00d7'; }, color: '#1a1205', fontSize: 10, fontWeight: 800, backgroundColor: '#f2b035', borderRadius: 9, padding: [2, 6] },
              markLine: { silent: true, symbol: 'none', lineStyle: { color: '#e0563f', type: 'dashed', width: 1.5 }, label: { show: true, position: 'end', formatter: '5\u00d7', color: '#e0563f', fontSize: 10, fontWeight: 800 }, data: [{ yAxis: 5 }] } }
          ]
        }, true);
        inst.resize();
      };
      var A = window.ADT_DAILY;
      if (A && A.ensure) { A.ensure().then(draw)['catch'](function () { el.innerHTML = '<div class="empty">The chart library did not load.</div>'; }); } else { draw(); }
    })['catch'](function (e) { if (hint) { hint.textContent = 'This chart did not answer \u2014 ' + ((e && e.message) || 'no answer'); } });
    if (!window.__adsEarnResize) { window.__adsEarnResize = true; window.addEventListener('resize', function () { var ec = window.echarts; if (!ec) { return; } document.querySelectorAll('[id^="ae"][id$="C"]').forEach(function (e2) { var i2 = ec.getInstanceByDom(e2); if (i2) { i2.resize(); } }); }); }
    /* every five minutes, as long as the box is still on the page */
    if (st.tick) { clearInterval(st.tick); }
    st.tick = setInterval(function () { if (!document.body.contains(host)) { clearInterval(st.tick); st.tick = null; return; } if (!document.hidden) { clearInterval(st.tick); st.tick = null; remount(); } }, 300000);
  } };
  /* ── 27 Nov (owner): the account-to-account spend / revenue / ROAS table, at the end of the
     Advertising overview. The same table the command centre carried, from the same board read. ── */
  window.ADS_ACCT_ROAS = { mount: function (host, opts) {
    if (!host) { return; }
    opts = opts || {};
    var days = Math.min(60, Math.max(3, Number(opts.days) || 14));
    host.innerHTML = '<h3 style="margin:0 0 4px;font-size:15px;font-weight:800">Account to account \u00b7 spend / revenue / ROAS per day \u00b7 last ' + days + ' days</h3><div class="ac-split-note" style="margin:0 0 8px">Loading\u2026</div>';
    var payload = { days: days }; if (opts.account) { payload.account = opts.account; }
    api('adsBoard', payload).then(function (d) {
      if (!document.body.contains(host)) { return; }
      var sba = (d && d.series_by_account) || [];
      if (!sba.length) { host.querySelector('.ac-split-note').textContent = 'Nothing recorded for this window.'; return; }
      var byA = {};
      sba.forEach(function (r) { (byA[r.account] = byA[r.account] || []).push(r); });
      var h = '<div class="scroll" style="max-height:320px"><table class="acc-tbl" style="min-width:560px"><thead><tr>' +
        '<th style="text-align:left">Account</th><th>Days</th><th>Spend</th><th>Ad revenue</th><th>ROAS</th><th>Worst day</th><th>Best day</th></tr></thead><tbody>';
      Object.keys(byA).sort(function (x, y) { var sx = byA[x].reduce(function (s, r) { return s + (Number(r.spend) || 0); }, 0), sy = byA[y].reduce(function (s, r) { return s + (Number(r.spend) || 0); }, 0); return sy - sx; }).forEach(function (a2) {
        var list = byA[a2];
        var sp = 0, rv = 0, worst = null, best = null;
        list.forEach(function (r) {
          sp += Number(r.spend) || 0; rv += Number(r.rev) || 0;
          var ro = Number(r.spend) > 0.005 ? Number(r.rev) / Number(r.spend) : null;
          if (ro !== null) {
            if (!worst || ro < worst.ro) { worst = { d: r.date, ro: ro }; }
            if (!best || ro > best.ro) { best = { d: r.date, ro: ro }; }
          }
        });
        h += '<tr><td style="text-align:left;font-weight:800">' + esc(a2) + '</td><td>' + list.length + '</td>' +
          '<td>' + acGBP(sp) + '</td><td>' + acGBP(rv) + '</td>' +
          '<td style="font-weight:800;color:' + (sp > 0.005 && rv / sp < 5 ? 'var(--warn)' : 'var(--ok)') + '">' + acROAS(rv, sp) + '</td>' +
          '<td>' + (worst ? esc(String(worst.d).slice(5)) + ' \u00b7 ' + worst.ro.toFixed(1) + '\u00d7' : '\u2014') + '</td>' +
          '<td>' + (best ? esc(String(best.d).slice(5)) + ' \u00b7 ' + best.ro.toFixed(1) + '\u00d7' : '\u2014') + '</td></tr>';
      });
      h += '</tbody></table></div>';
      host.querySelector('.ac-split-note').textContent = 'eBay\u2019s own report figures, ex VAT \u00b7 ' + esc(String((d && d.from) || '') + ' \u2192 ' + String((d && d.to) || '')) + ' \u00b7 ROAS under 5\u00d7 in amber';
      host.insertAdjacentHTML('beforeend', h);
    })['catch'](function (e) { var n = host.querySelector('.ac-split-note'); if (n) { n.textContent = 'This table did not answer \u2014 ' + ((e && e.message) || 'no answer'); } });
  } };
  /* the Product history answers, per listing, for the red rows' boxes; {data, err, at} */
  var AC_DET = {}, AC_DET_TTL = 10 * 60 * 1000, AC_DET_MAX = 80;
  /* 30 Nov (owner): the daily chart's mode for boxes that have not chosen their own — the Peak pages
     set it from the picker on every listing's bar, so one pick shows that graph the same way everywhere */
  var AC_DEF_MODE = 'day';
  function dNum(v) { return v == null || v === '' || isNaN(Number(v)) ? null : Number(v); }
  function dGbp(v, dp) { var n = dNum(v); if (n == null) { return '\u2014'; } var a = Math.abs(n); return (n < 0 ? '\u2212\u00a3' : '\u00a3') + (dp === 0 ? Math.round(a).toLocaleString('en-GB') : a.toFixed(2)); }
  function dCnt(v) { var n = dNum(v); return n == null ? '\u2014' : Math.round(n).toLocaleString('en-GB'); }
  function dRoas(v) { var n = dNum(v); return n == null ? '\u2014' : n.toFixed(2) + '\u00d7'; }
  function dDay(s) { s = String(s || '').slice(0, 10); return /^\d{4}-\d\d-\d\d$/.test(s) ? s.slice(8) + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(s.slice(5, 7)) - 1] : '\u2014'; }
  function dProfit(v) { return typeof adtProfitCell === 'function' ? adtProfitCell(v, 0, 0) : dGbp(v); }
  function dSrc(t, on) { return '<span class="ac-dsrc' + (on ? ' on' : '') + '">' + esc(t) + '</span>'; }
  function dTypeTxt(f) { f = String(f || ''); return f === 'COST_PER_CLICK' ? 'CPC (Advanced)' : f === 'COST_PER_SALE' ? 'Cost per sale' : (f || '?'); }
  function dStamp(s) { s = String(s || ''); return s ? s.replace('T', ' ').slice(0, 16) : '\u2014'; }
  /* 1 · By period — the Product history table, the same rows and columns, smaller */
  function dPeriods(D) {
    var K = D.kpis || {}, so = !!D.spend_only;
    var firstDay = (D.days && D.days.length && D.days[0] && D.days[0].day) ? dDay(D.days[0].day) : '';
    var w = [['Yesterday', K.yesterday || {}], ['Last 7 days', K.d7 || {}], ['Last 30 days', K.d30 || {}], ['All time' + (firstDay ? ' (from ' + firstDay + ')' : ''), K.all || {}]];
    if (K.today && typeof K.today === 'object') { w.unshift(['Today so far', K.today]); }
    var pcOf = function (s) { return Number(s.pending_cost_orders !== undefined ? s.pending_cost_orders : s.pending) || 0; };
    var pfOf = function (s) { return Number(s.pending_fee_orders !== undefined ? s.pending_fee_orders : s.pending_fee) || 0; };
    var h = '<div class="ac-dsec"><h4>By period ' + dSrc('eBay ads report') + dSrc('orders') + '</h4>' +
      '<div class="ac-dsub">' + (so ? 'Today so far, yesterday, the last 7 and 30 days, and all time: what this listing spent on ads and what it sold.' : 'Today so far, yesterday, the last 7 and 30 days, and all time. Profit after eBay fees, product cost, ad spend and returns, the same way the Sales Analysis sheet works it out. Orders we cannot cost yet are left out and counted separately.') + '</div>' +
      '<div><table class="ac-dt ac-dwin ac-dper"><thead><tr><th>Period</th><th>Ad spend</th><th>Units from ads</th>' + (so ? '' : '<th>ROAS</th>') + '<th>Orders</th><th>Units</th><th>Units not from ads</th>' + (so ? '' : '<th>Profit</th>') + '</tr></thead><tbody>' +
      w.map(function (x) {
        var s = x[1] || {}, pc = pcOf(s), pf = pfOf(s);
        var notAds = Math.max(0, (Number(s.units) || 0) - (Number(s.attr_units) || 0));
        var moving = x[0] === 'Today so far' || !!s.includes_today;
        var lab = esc(x[0]) + (moving ? '<span class="ac-dmov">still updating</span>' : '');
        if (s.ads_landing && Number(s.landed_days) > 0) {
          /* 24 Dec (owner): the landed days' figures, the gap named */
          var ldA = s.landing_days || [], roL = s.landed_roas != null ? s.landed_roas : (Number(s.landed_spend) > 0 && s.landed_attr_revenue != null ? Number(s.landed_attr_revenue) / Number(s.landed_spend) : null);
          return '<tr><td>' + lab + '<span class="ac-dsm" title="' + esc(String(s.landing_note || '')) + '">' + esc(ldA.length === 1 ? ldA[0] : ldA.length + ' days') + ' not in from eBay yet \u00b7 ' + (Number(s.landed_days) || 0) + ' days counted</span></td><td>' + dGbp(s.landed_spend) + '</td><td>' + dCnt(s.landed_attr_units || 0) + '</td>' + (so ? '' : '<td>' + dRoas(roL) + '</td>') +
            '<td>' + dCnt(s.orders || 0) + '</td><td>' + dCnt(s.units || 0) + '</td><td>' + dCnt(Math.max(0, (Number(s.units) || 0) - (Number(s.landed_attr_units) || 0))) + '</td>' + (so ? '' : '<td>' + dProfit(s.landed_profit) + '</td>') + '</tr>';
        }
        if (s.ads_landing) {
          var ln = esc(String(s.landing_note || 'eBay has not published this day yet'));
          return '<tr><td>' + lab + '</td><td colspan="' + (so ? 2 : 3) + '"><span class="ac-dsm">' + ln + '</span></td><td>' + dCnt(s.orders || 0) + '</td><td>' + dCnt(s.units || 0) + '</td><td>\u2014</td>' + (so ? '' : '<td><span class="ac-dsm">' + ln + '</span></td>') + '</tr>';
        }
        var ro = s.roas != null ? s.roas : (Number(s.spend) > 0 && s.attr_revenue != null ? Number(s.attr_revenue) / Number(s.spend) : null);
        return '<tr><td>' + lab + '</td><td>' + dGbp(s.spend) + '</td><td>' + dCnt(s.attr_units || 0) + '</td>' + (so ? '' : '<td>' + dRoas(ro) + '</td>') +
          '<td>' + dCnt(s.orders || 0) + '</td><td>' + dCnt(s.units || 0) + '</td><td>' + dCnt(notAds) + '</td>' +
          (so ? '' : '<td>' + dProfit(s.actual_profit !== undefined ? s.actual_profit : s.actual) + (pc + pf > 0 ? '<span class="ac-dsm">' + (pc + pf) + ' order' + (pc + pf === 1 ? '' : 's') + ' not costed yet</span>' : '') + '</td>') + '</tr>';
      }).join('') + '</tbody></table></div></div>';
    return h;
  }
  /* 2 · All-time daily — the Product history chart, drawn as inline SVG so the box needs no chart
     library: ad spend as faint bars on a right-hand £ scale, units from all channels as the gold line
     with its band, the 7-day average in white, units from ads as gold dots. */
  /* 2 · All-time daily — THE PRODUCT HISTORY CHART ITSELF (owner, 20 Nov: "exactly how it is reflected
     in the Product history page, for this and all products"). The drawing is the product page's own
     function, shared through window.ADT_DAILY, with the same Day / Week / Month tabs; the box only
     provides the element and remembers which tab each listing is on. */
  function dDaily(D, id) {
    var A = window.ADT_DAILY, mode = (AC_DET[id] && AC_DET[id].mode) || AC_DEF_MODE;
    var days = A && A.withToday ? A.withToday(D) : (D.days || []).filter(function (d) { return d && d.day; });
    var h = '<div class="ac-dsec"><h4>All-time daily ' + dSrc('orders') + dSrc('eBay ads report') + '</h4>' +
      '<div class="ac-dsub">' + esc(A && A.sub ? A.sub : 'Units sold (green), ad spend (red) and the average ad spend (white).') + '</div>';
    if (!days.length) { return h + '<div class="ac-dwait">No day held for this listing yet.</div></div>'; }
    if (!A) { return h + '<div class="ac-dwait">The chart could not be drawn: the Product history module is not loaded.</div></div>'; }
    return h + A.tabs(mode, 'ac-dtabs') + '<div class="ac-dchart-ec" data-ac-daily="' + esc(id) + '"></div></div>';
  }
  /* wire the tabs and draw, once the box's HTML is in the page */
  function acDailyMount(root, id) {
    var A = window.ADT_DAILY, e = AC_DET[id];
    if (!A || !e || !e.data) { return; }
    var el = root.querySelector('[data-ac-daily="' + id + '"]'); if (!el) { return; }
    var days = A.withToday ? A.withToday(e.data) : (e.data.days || []).filter(function (d) { return d && d.day; });
    var tabs = root.querySelectorAll('.ac-dtabs button');
    var draw = function () { A.ensure().then(function () { A.draw(el, days, e.mode || AC_DEF_MODE); })['catch'](function (err) { el.innerHTML = '<div class="ac-dwait">' + esc((err && err.message) || 'The chart library did not load.') + '</div>'; }); };
    for (var i = 0; i < tabs.length; i++) tabs[i].onclick = function () { e.mode = this.getAttribute('data-dmode') || 'day'; for (var j = 0; j < tabs.length; j++) tabs[j].classList.toggle('on', tabs[j] === this); draw(); };
    draw();
  }
  /* 3 · Where its ads sit — the campaign rows as the Product history prints them */
  function dWhere(D) {
    var Wr = D.where && D.where.rows ? D.where.rows : null, C = D.campaigns || [], so = !!D.spend_only;
    var live = Wr ? Wr.filter(function (c) { return !(c && c.gone); }) : null;
    var nLive = live ? live.filter(function (c) { return c.campaign_running !== false && String(c.campaign_status || '').toUpperCase() !== 'ENDED'; }).length : 0;
    var h = '<div class="ac-dsec"><h4>Where its ads sit ' + dSrc('ad status, read per campaign') + (live ? dSrc(nLive === 1 ? 'in one campaign' : 'in ' + nLive + ' campaigns', true) : '') + '</h4>' +
      '<div class="ac-dsub">Which campaigns this listing is in, and what its own ad said when that campaign\u2019s ads were last read. Each status is a reading, not a live check, so the date of the reading is on every row.' +
      (D.where && D.where.dup && D.where.dup.why ? ' <b>' + esc(String(D.where.dup.why)) + '</b>' : '') +
      /* the eBay read is an object: when it was asked, and the engine's own note on what it found */
      (D.ebay_read && typeof D.ebay_read === 'object' && D.ebay_read.at ? ' <b>Read from eBay ' + esc(String(D.ebay_read.at).replace('T', ' ').slice(11, 19)) + '.</b>' + (D.ebay_read.note ? ' ' + esc(String(D.ebay_read.note)) : '') : '') +
      (Wr && D.where.note ? ' ' + esc(String(D.where.note)) + '.' : '') + '</div>';
    var nk = function (v, f) { return v == null ? '<span class="ac-dsm">no row</span>' : f(v); };
    if (live) {
      if (!live.length) { return h + '<div class="ac-dwait">Not in any campaign that is still on eBay.</div></div>'; }
      h += live.map(function (c) {
        var state = String(c.ad_state || c.ad_status || '?');
        var kv = function (k, v) { return '<span><span class="ac-dkv">' + k + '</span>' + v + '</span>'; };
        var head = '<div class="ac-dch">' +
          '<span style="font-weight:800">' + (typeof adtCampaignLink === 'function' ? adtCampaignLink(c.campaign_id, c.name) : esc(String(c.name || c.campaign_id))) + '</span>' +
          kv('Type', esc(dTypeTxt(c.funding))) + kv('Campaign status', esc(c.campaign_status || '?')) +
          kv('This ad, when last read', '<span class="ac-dpill">' + esc(state) + (c.live ? ' \u00b7 live' : '') + '</span>' + (c.ads_synced_at || c.synced_at ? ' <span class="ac-dsm" style="display:inline">read ' + esc(dStamp(c.ads_synced_at || c.synced_at)) + '</span>' : '')) +
          kv('Ad rate', esc(c.ad_bid ? c.ad_bid + '%' : (c.campaign_bid ? c.campaign_bid + '% (campaign)' : '\u2014'))) +
          kv('Daily budget', c.budget != null ? dGbp(c.budget, 0) : '\u2014') +
          kv('Last change', esc(dStamp(c.last_change))) + '</div>';
        /* 20 Nov (owner): on this page the card stops at this line — the money by window and the
           status-change history stay on the Product history page, which the box links to */
        return '<div class="ac-dcamp" style="margin-top:6px">' + head.replace('margin:0 0 6px', 'margin:0') + '</div>';
      }).join('');
      return h + '</div>';
    }
    if (!C.length) { return h + '<div class="ac-dwait">Not in any campaign we know about.</div></div>'; }
    return h + '<div><table class="ac-dt ac-dwin"><thead><tr><th>Campaign</th><th>Type</th><th>Campaign status</th><th>Ad status, when last read</th><th>Ad rate</th><th>Daily budget</th></tr></thead><tbody>' +
      C.map(function (c) { var st = c.funding === 'COST_PER_SALE' ? (c.ad_status === 'ARCHIVED' ? 'archived' : 'exists (live)') : (c.ad_status || 'unknown'); return '<tr><td>' + (typeof adtCampaignLink === 'function' ? adtCampaignLink(c.campaign_id || c.id, c.name) : esc(String(c.name || ''))) + '</td><td>' + esc(dTypeTxt(c.funding)) + '</td><td>' + esc(c.status || '?') + '</td><td>' + esc(st) + '</td><td>' + esc(c.bid ? c.bid + '%' : '\u2014') + '</td><td>' + (c.budget != null ? dGbp(c.budget, 0) : '\u2014') + '</td></tr>'; }).join('') +
      '</tbody></table></div></div>';
  }
  function acDetailHtml(id, o) {
    var e = AC_DET[id];
    var open = '<a class="ac-dopen" href="#adtoolProduct/' + esc(id) + '" target="_blank" rel="noopener">the full Product history \u2197</a>';
    var intro = o && o.intro ? o.intro : 'This row is red: \u00a33+ spent today with no order. Its Product history, in the page\u2019s own order:';
    var acts = o && o.acts ? o.acts : '';
    var top = '<div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;margin:0 0 6px"><span class="ac-dsub" style="margin:0">' + intro + '</span>' + open + '</div>' + acts;
    if (!e || (!e.data && !e.err)) { return top + '<div class="ac-dwait">Reading this listing\u2019s Product history\u2026</div>'; }
    if (e.err) { return top + '<div class="ac-dwait">The Product history could not be read: ' + esc(e.err) + '</div>'; }
    var D = e.data;
    /* 30 Nov (owner, All Account Listings): "not the all-time daily graph — only the small By period
       one: all time, last 30, last 7, yesterday, today so far; the big one makes the page huge" — a
       caller may ask for the By period table alone */
    if (o && o.sections === 'periods') { return top + dPeriods(D); }
    /* 30 Dec 2026 (owner): the profit-per-order-after-ads graph opens with the product's history, on this listing's own
       figures. Management only: PAG.box answers '' for everybody else. */
    return top + (window.PAG ? window.PAG.box(id, 'compact') : '') + dPeriods(D) + dDaily(D, id) + dWhere(D);
  }
  /* the red rows' Product histories are read one after another, never all at once, and kept for ten
     minutes so the two-minute board refresh does not re-ask for every one of them */
  function acDetailsLoad(box, opts) {
    /* 30 Nov: a caller may name the ids it wants (the All Account Listings page feeds the ones that
       scrolled into view) and its own intro reader; without them this is the centre's own pass */
    opts = opts || {};
    var introOf = typeof opts.introOf === 'function' ? opts.introOf : acIntroFor;
    var want = opts.ids ? opts.ids.slice() : null;
    var els = box.querySelectorAll('[data-ac-det]'), ids = [], now = Date.now();
    for (var i = 0; i < els.length && ids.length < AC_DET_MAX; i++) {
      var id = els[i].getAttribute('data-ac-det'), e = AC_DET[id];
      if (want && want.indexOf(id) < 0) { continue; }
      if (ids.indexOf(id) >= 0) { continue; }
      if (!e || (!e.loading && (!e.at || now - e.at > AC_DET_TTL))) { ids.push(id); }
    }
    var next = function () {
      var id = ids.shift(); if (!id) { return; }
      AC_DET[id] = AC_DET[id] || {}; AC_DET[id].loading = true;
      /* 24 Dec (owner): a box that failed is tried again twice, after a pause — a D1 "overloaded" window lasts seconds —
         and a failure that stands is remembered for 45 seconds, not ten minutes, so the next look reads it afresh */
      var attempt = function (n) {
        return api('adtoolListing', { item_id: id }).then(function (d) {
          AC_DET[id] = { data: d || {}, err: '', at: Date.now() };
        })['catch'](function (err) {
          if (n < 2) { return new Promise(function (res) { setTimeout(res, n === 0 ? 1500 : 3500); }).then(function () { return attempt(n + 1); }); }
          AC_DET[id] = { data: null, err: ((err && err.message) || 'no answer') + ' \u2014 tried three times; it is read again on the next look', at: Date.now() - AC_DET_TTL + 45000 };
        });
      };
      attempt(0).then(function () {
        /* the same listing can be a went-negative row AND a red row: every box asking for it is filled */
        var els2 = box.querySelectorAll('[data-ac-det="' + id + '"]');
        for (var j = 0; j < els2.length; j++) { els2[j].innerHTML = acDetailHtml(id, introOf(els2[j])); acDailyMount(els2[j], id); }
        next();
      });
    };
    next();
  }
  /* 30 Nov (owner): "under every item, its Product history graph, like the command centre has" —
     the All Account Listings page draws the same box with the same reader; shared here, like the
     task Details card is. A box already read is filled at once from the ten-minute memory. */
  window.M98M_productBoxes = {
    html: function (id, intro, sections) { return acDetailHtml(id, (intro || sections) ? { intro: intro || '', sections: sections || '' } : null); },
    load: function (box, ids, introOf) { return acDetailsLoad(box, { ids: ids, introOf: introOf }); },
    mount: function (root, id) { return acDailyMount(root, id); },
    has: function (id) { var e = AC_DET[id]; return !!(e && (e.data || e.err)); }
  };

  function acGBP(v) { var n = Number(v) || 0; return '£' + n.toFixed(2); }
  function acROAS(rev, sp) { return Number(sp) > 0.005 ? (Number(rev) / Number(sp)).toFixed(1) + '\u00d7' : '\u2014'; }
  /* a ROAS figure in its colour: green at the 5\u00d7 target or better, amber under it, red under 3\u00d7 */
  function acRoasColor(ro) { var n = Number(ro); return ro == null || isNaN(n) ? 'var(--text-3)' : n >= 5 ? 'var(--ok)' : n >= 3 ? 'var(--warn)' : 'var(--bad)'; }
  function acNum(v) { return v == null || v === '' || isNaN(Number(v)) ? null : Number(v); }

  /* \u2500\u2500 the per-item board, sortable on every column (owner, 22 Oct: "add sort option on data in ad
     commands center"). The rows are already in hand, so a sort never asks the engine again. Each
     column heading says what it sorts by; numbers sort numerically, text alphabetically, and an
     empty cell sinks to the bottom whichever way the column is pointed. \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  /* Owner's Change Spec, 28 Oct 2026: "Ads Command Centre (product click opens Product History in a
     new tab)". The title used to be the eBay link, so a click left the portal; it now opens this
     listing's own Product history in a tab of its own, and the eBay link keeps its place beside the
     item number. The hash carries the item, so a second tab shows ITS listing and not this one's. */
  var AC_COLS = [
    { key: 'title', label: 'Item', text: true, sorts: 'the listing title, A to Z',
      val: function (r) { return String(r.title || r.item_id || ''); },
      cell: function (r) { return acItemCell(r, ''); } },
    { key: 'spend_today', label: 'Spend today', sorts: 'what the listing has spent on ads today',
      val: function (r) { return acNum(r.spend_today); }, cell: function (r) { return acGBP(r.spend_today); } },
    { key: 'clicks_today', label: 'Clicks', sorts: 'clicks on the ad today',
      val: function (r) { return acNum(r.clicks_today); }, cell: function (r) { return r.clicks_today || 0; } },
    { key: 'cpc_today', label: 'Avg CPC', sorts: 'the average cost of a click today',
      val: function (r) { return acNum(r.cpc_today); }, cell: function (r) { return r.cpc_today ? acGBP(r.cpc_today) : '\u2014'; } },
    { key: 'sold_today', label: 'Sold via ads', sorts: 'units eBay credits to the ad today',
      val: function (r) { return acNum(r.sold_today); }, cell: function (r) { return r.sold_today || 0; } },
    /* 27 Nov (owner): "all listings should show their respective ROAS" — today's from the live
       readings of eBay's running total, the window's from eBay's published report; money, so a
       spend-only reader never gets the column */
    { key: 'roas_today', label: 'ROAS today', money: true, sorts: 'today\u2019s sales credited to the ad for each \u00a31 spent',
      val: function (r) { return r.roas_today == null ? -1 : acNum(r.roas_today); }, cell: function (r) { return acRoasCell(r.roas_today, r.rev_today, r.spend_today); } },
    { key: 'spend_14d', label: function () { return 'Spend ' + AC.win; }, sorts: 'ad spend over the window',
      val: function (r) { return acNum(r.spend_14d); }, cell: function (r) { return acGBP(r.spend_14d); } },
    { key: 'clicks_14d', label: function () { return 'Clicks ' + AC.win; }, sorts: 'clicks over the window',
      val: function (r) { return acNum(r.clicks_14d); }, cell: function (r) { return r.clicks_14d || 0; } },
    { key: 'sold_14d', label: function () { return 'Sold ' + AC.win; }, sorts: 'units from ads over the window',
      val: function (r) { return acNum(r.sold_14d); }, cell: function (r) { return r.sold_14d || 0; } },
    { key: 'roas_14d', label: function () { return 'ROAS ' + AC.win; }, money: true, sorts: 'the window\u2019s sales credited to the ad for each \u00a31 spent',
      val: function (r) { return r.roas_14d == null ? -1 : acNum(r.roas_14d); }, cell: function (r) { return acRoasCell(r.roas_14d, r.rev_14d, r.spend_14d); } },
    /* 31 Dec (owner): "add the raw profit of the item along with the ROAS numbers" — what ONE order earns before any ad
       cost (the listings table's margin_before_ads, the one calculator chain), with the break-even ROAS under it: the ROAS
       the listing needs just to cover its ads. Red where the window's ROAS sits under break-even on real spend. */
    { key: 'profit_order', label: 'Profit before ads', money: true, sorts: 'what one order earns before any ad cost (cost missing sorts last)',
      val: function (r) { return r.profit_order == null ? -999 : acNum(r.profit_order); }, cell: function (r) { return acProfitCell(r); } }
  ];
  function acProfitCell(r) {
    if (r.profit_order == null || r.profit_order === '') { return '<span class="ac-roas none" title="' + esc(r.margin_source === 'orders' ? 'no costed order yet' : 'cost not known: no AliExpress cost on the sheet and no costed order') + '">\u2014 <small>cost not known</small></span>'; }
    var p = Number(r.profit_order) || 0, be = r.breakeven_roas == null ? null : Number(r.breakeven_roas), ro = r.roas_14d == null ? null : Number(r.roas_14d), sp = Number(r.spend_14d) || 0;
    var under = be != null && ro != null && sp > 0.005 && ro < be, cls = p <= 0 ? 'bad' : under ? 'warn' : 'ok';
    return '<span class="ac-roas ' + cls + '" title="' + esc('one order earns ' + acGBP(p) + ' before ads (' + (r.margin_source === 'orders' ? 'from costed orders' : 'from the sheet cost') + ')' + (be != null ? '; break-even ROAS ' + be.toFixed(1) + '\u00d7 \u2014 the ROAS this listing needs just to cover its ads' : '')) + '">' + acGBP(p) +
      (be != null ? '<br><small style="font-weight:600;color:' + (under ? 'var(--bad)' : 'var(--text-3)') + '">break-even ' + be.toFixed(1) + '\u00d7' + (under ? ' \u00b7 under it' : '') + '</small>' : '') + '</span>';
  }
  /* a listing's ROAS: green at the 5\u00d7 target or better, amber under it, red where the ad
     brought nothing back, a dash where it spent nothing; the credited revenue sits in the tooltip */
  function acRoasCell(ro, rev, sp) {
    if (ro == null || !(Number(sp) > 0.005)) { return '<span class="ac-roas none" title="no ad spend, so no ROAS">\u2014</span>'; }
    var n = Number(ro) || 0, cls = n >= 5 ? 'ok' : n > 0 ? 'warn' : 'bad';
    return '<span class="ac-roas ' + cls + '" title="' + esc('eBay credits ' + acGBP(rev) + ' of sales to this ad against ' + acGBP(sp) + ' spent') + '">' + n.toFixed(1) + '\u00d7</span>';
  }

  /* the Item cell: the product's picture (20 Nov, owner), the title opening its Product history, the
     number, the account, the two links, the waste verdict, and, on a went-negative row, the signal's line */
  function acItemCell(r, extra) {
    var id = String(r.item_id == null ? '' : r.item_id).trim();
    var known = /^\d{9,13}$/.test(id);
    var title = esc(String(r.title || r.item_id || '').slice(0, 80));
    var img = typeof safeUrl === 'function' ? safeUrl(r.image) : '';
    var pic = img ? '<img class="adt-pc-img" src="' + esc(img) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="adt-pc-img adt-pc-none" aria-hidden="true">\ud83d\udce6</span>';
    return '<div class="ac-item">' + pic + '<div>' + (known
          ? '<a href="#adtoolProduct/' + esc(id) + '" target="_blank" rel="noopener" style="color:inherit" title="open this listing\u2019s Product history in a new tab">' + title + '</a>'
          : title) +
          '<div class="mono" style="font-size:9.5px;color:var(--text-3)">' + esc(id) + ' \u00b7 ' + esc(String(r.account)) +
          (known ? ' \u00b7 <a class="ac-eb" href="https://www.ebay.co.uk/itm/' + esc(id) + '" target="_blank" rel="noopener noreferrer" title="open on eBay">eBay \u2197</a>' +
            ' \u00b7 <a class="ac-eb" href="#adtoolProduct/' + esc(id) + '" target="_blank" rel="noopener" title="open this listing\u2019s Product history in a new tab">History \u2197</a>' : '') +
          (known && window.PAG ? window.PAG.chip(id) : '') +
          (r.waste ? ' \u00b7 <b style="color:var(--bad)">\u00a33+ TODAY, NO ORDER \u2014 PAUSE OR FIX</b>'
            : acFocusLine() && acUnderRoas(r, acFocusLine()) ? ' \u00b7 <b style="color:var(--bad)">ROAS UNDER ' + acFocusLine() + '\u00d7 \u2014 FIX OR PAUSE</b>' : '') + '</div>' +
          (extra ? '<div class="ac-nline">' + extra + '</div>' : '') +
          /* 27 Dec 2026 (owner): the market of this product on one click: its best competitor, that listing's sales, Terapeak */
          (known && window.MKT_BOX ? '<div style="margin-top:4px">' + window.MKT_BOX.btn(id) + '</div>' : '') + '</div></div>';
  }
  function acCol(key) {
    for (var i = 0; i < AC_COLS.length; i++) { if (AC_COLS[i].key === key) { return AC_COLS[i]; } }
    return null;
  }
  function acLabel(c) { return typeof c.label === 'function' ? c.label() : c.label; }
  function acSortRestore() {
    try {
      var raw = localStorage.getItem(AC_SORT_KEY);
      if (!raw) { return; }
      var s = JSON.parse(raw);
      if (s && acCol(s.key)) { AC.sort = { key: s.key, dir: Number(s.dir) < 0 ? -1 : 1 }; }
    } catch (e) {}
  }
  function acSortSave() { try { localStorage.setItem(AC_SORT_KEY, JSON.stringify(AC.sort)); } catch (e) {} }
  function acSortRows(rows) {
    var out = rows.slice();
    var col = AC.sort.key ? acCol(AC.sort.key) : null;
    if (!col && AC.focus && AC_FOCUS[AC.focus] && AC_FOCUS[AC.focus].sortKey) {
      var fk = acCol(AC_FOCUS[AC.focus].sortKey);
      if (fk) { var fd = AC_FOCUS[AC.focus].asc ? -1 : 1; return out.sort(function (a, b) { var wa = a.waste ? 1 : 0, wb = b.waste ? 1 : 0; if (wa !== wb) { return wb - wa; } return fd * ((fk.val(b) || 0) - (fk.val(a) || 0)); }); }
    }
    if (!col) {
      /* Nothing chosen: the board's own order, reproduced key for key — waste rows first, then the
         biggest spend today, then the biggest spend over the window. That third key is not decoration:
         every listing on the board for its window spend alone has nought spend today, so without it a
         long tail of rows ties and their order depends on the sort being a stable one. */
      return out.sort(function (a, b) {
        var wa = a.waste ? 1 : 0, wb = b.waste ? 1 : 0;
        if (wa !== wb) { return wb - wa; }
        var sa = acNum(a.spend_today) || 0, sb = acNum(b.spend_today) || 0;
        if (sa !== sb) { return sb - sa; }
        return (acNum(b.spend_14d) || 0) - (acNum(a.spend_14d) || 0);
      });
    }
    return acSortByCol(out, AC.sort);
  }
  /* The column sort itself, on any rows and any chosen column: the board sorts with its own choice
     above, and ADS_CENTRE_ROWS.mount — the Morning, Evening and All-day Peak time listings — with
     theirs. Returns null when nothing is chosen, so each caller keeps its own default order.
     Comparing col.val(r) and not the printed cell is the point: ROAS prints as '3.0×' and spend as
     '£4.29', and a figure that is not there at all must sink rather than read as nought. */
  function acSortByCol(rows, sort) {
    var col = sort && sort.key ? acCol(sort.key) : null;
    if (!col) { return null; }
    var dir = Number(sort.dir) < 0 ? -1 : 1;
    return rows.slice().sort(function (a, b) {
      var va = col.val(a), vb = col.val(b);
      if (col.text) {
        va = String(va == null ? '' : va).toLowerCase(); vb = String(vb == null ? '' : vb).toLowerCase();
        if (!va && vb) { return 1; }
        if (va && !vb) { return -1; }                          /* an empty name sinks either way */
        return va < vb ? -dir : (va > vb ? dir : 0);
      }
      if (va == null && vb == null) { return 0; }
      if (va == null) { return 1; }
      if (vb == null) { return -1; }                           /* nulls sink whichever way we sort */
      return (va - vb) * dir;
    });
  }
  /* 9 Dec (owner): "in morning peak time listings and evening peak time listings add options to
     sort it with numbers." Those pages draw their rows through ADS_CENTRE_ROWS.mount, which built a
     plain <thead> — so the one table on the portal that looked exactly like the Ads command centre's
     was the one table whose headings did nothing. It now carries the centre's own sortable headings.
     Its choice is remembered apart from the board's, so sorting the peak listings never reorders the
     command centre and the reader's choice survives moving between Morning and Evening. */
  var AC_MSORT_KEY = 'm98m:acMountSort';
  var AC_MSORT = (function () {
    try {
      var s = JSON.parse(localStorage.getItem(AC_MSORT_KEY) || 'null');
      if (s && s.key) { return { key: String(s.key), dir: Number(s.dir) < 0 ? -1 : 1 }; }
    } catch (e) {}
    return { key: '', dir: -1 };
  })();
  function acMSortSave() { try { localStorage.setItem(AC_MSORT_KEY, JSON.stringify(AC_MSORT)); } catch (e) {} }
  /* the went-negative tile's figure: yesterday's un-acted listings, and how many older ones still wait */
  function acNegTile(neg) {
    var n = $('acNegN'), s = $('acNegS');
    if (!n) { return; }
    var yd = acUkDay(-1), y = 0, older = 0;
    neg.forEach(function (x) { if (String(x.date) === yd) { y++; } else { older++; } });
    n.textContent = String(y);
    var t = n.closest ? n.closest('.ac-tile') : null;
    if (t) { t.classList.toggle('bad', y + older > 0); }
    if (s) { s.textContent = older ? '+ ' + older + ' older still waiting' : (AC.negDays.length > 1 ? 'nothing older waiting' : ''); }
  }
  /* 22 Dec (owner): the changes report panel — one engine read per open, the PDF on its own button */
  function acRepOpen(day, btn) {
    var host = $('acRep'); if (!host) { return; }
    if (day === 'pick') { var typed = prompt('Which day? (YYYY-MM-DD, UK)', acUkDay(-1)); if (!typed || !/^\d{4}-\d{2}-\d{2}$/.test(typed.trim())) { return; } day = typed.trim(); }
    if (btn) { btn.disabled = true; }
    host.innerHTML = '<div class="ac-split-note">Reading the report for ' + esc(day) + '\u2026</div>';
    api('adtoolPpcDayReport', { day: day }).then(function (r) {
      if (btn) { btn.disabled = false; }
      var R = r && r.report; if (!R) { host.innerHTML = '<div class="ac-split-note">No report for ' + esc(day) + '.</div>'; return; }
      var h = '<div class="ac-split-note" style="margin-bottom:6px"><b>Changes report \u00b7 ' + esc(R.day) + (R.partial ? ' (so far)' : '') + '</b> \u00b7 ' + R.events + ' actions \u00b7 ' + R.ticks + ' tick runs \u00b7 ' + (R.errors && R.errors.length ? '<b style="color:var(--bad)">' + R.errors.length + ' job error(s)</b>' : 'no job in error') + ' \u00b7 ' + R.switches_on + ' of 17 rules on \u00b7 revision queue ' + R.revision_queue +
        ' <button class="minibtn" data-ac-reppdf="' + esc(R.day) + '" style="margin-left:8px">Download PDF</button> <button class="minibtn" data-ac-repall="1">' + (AC.repAll ? 'Hide every listing' : 'Show every listing') + '</button></div>';
      h += '<div style="overflow-x:auto;margin-bottom:10px"><table class="ac-tbl" style="font-size:12px"><thead><tr><th>Action</th><th>Listings</th><th>Sent</th><th>Not sent</th><th>Spent since</th><th>Orders after</th><th>By account</th></tr></thead><tbody>' +
        (R.summary || []).map(function (s) { return '<tr><td>' + esc(s.name) + '</td><td>' + s.listings + '</td><td>' + s.sent + '</td><td>' + s.not_sent + '</td><td>' + (s.spend_since == null ? '\u2014' : acGBP(s.spend_since)) + '</td><td>' + s.orders_after + '</td><td>' + esc((s.by_account || []).map(function (x) { return x[0] + ' ' + x[1]; }).join(', ')) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      if (R.night && Number(R.night.ads)) { h += '<div class="ac-split-note">Night ' + esc(R.day) + ': ' + R.night.ads + ' CPC ads on ' + R.night.listings + ' listings stored at 21:59, ' + (R.night.paused || 0) + ' paused, ' + (R.night.restored || 0) + ' restored so far.</div>'; }
      h += '<div class="ac-split-note">Runs: ' + (R.runs || []).map(function (x) { return esc(x.at + ' ' + x.job.replace('adtoolPpc', '') + ' ' + x.status); }).join(' \u00b7 ') + '</div>';
      if (AC.repAll) {
        (R.summary || []).forEach(function (s) {
          var rows = (R.lists || {})[s.key] || [];
          h += '<div class="ac-split-note" style="margin-top:8px"><b>' + esc(s.name) + ' \u2014 ' + rows.length + '</b></div><div style="overflow-x:auto;margin-bottom:8px"><table class="ac-tbl" style="font-size:11.5px"><thead><tr><th>UTC</th><th>Listing</th><th>Account</th><th>eBay</th><th>Since</th><th>Reason</th></tr></thead><tbody>' +
            rows.map(function (x) { return '<tr><td>' + esc(x.at) + '</td><td>' + esc(x.item_id) + (x.title ? ' \u00b7 ' + esc(String(x.title).slice(0, 48)) : '') + '</td><td>' + esc(x.account) + '</td><td>' + (x.sent ? 'sent \u00b7 ' + x.http : esc(x.mode || 'recorded')) + '</td><td>' + (x.since == null ? '\u2014' : acGBP(x.since)) + (x.order_after ? ' \u00b7 order after' : '') + '</td><td>' + esc(x.reason) + '</td></tr>'; }).join('') + '</tbody></table></div>';
        });
      }
      host.innerHTML = h;
      var pb = host.querySelector('[data-ac-reppdf]');
      if (pb) { pb.onclick = function () { var b = this; b.disabled = true; api('adtoolPpcDayReport', { day: b.getAttribute('data-ac-reppdf'), pdf: 1 }).then(function (q) { var bin = atob(q.pdf_base64); var arr = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) { arr[k] = bin.charCodeAt(k); } var url = URL.createObjectURL(new Blob([arr], { type: 'application/pdf' })); var a = document.createElement('a'); a.href = url; a.download = 'ppc-changes-' + q.day + '.pdf'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000); b.disabled = false; }).catch(function (e) { b.disabled = false; toast(e.message); }); }; }
      var ab = host.querySelector('[data-ac-repall]');
      if (ab) { ab.onclick = function () { AC.repAll = !AC.repAll; acRepOpen(R.day, null); }; }
    }).catch(function (e) { if (btn) { btn.disabled = false; } host.innerHTML = '<div class="ac-split-note">The report could not be read: ' + esc(e.message) + '</div>'; });
  }
  function acFocus(key) {
    if (key === 'roas') { key = 'roas3'; }   /* the one ROAS tile this was until 19 Dec */
    AC.focus = AC.focus === key ? '' : (AC_FOCUS[key] ? key : '');
    document.querySelectorAll('[data-ac-tile]').forEach(function (t) {
      var on = t.getAttribute('data-ac-tile') === AC.focus, g = t.querySelector('.go');
      t.classList.toggle('on', on);
      if (g) { g.textContent = on ? 'SHOWING BELOW \u00b7 CLICK TO SHOW ALL' : 'SHOW THESE \u2193'; }
    });
    acPaintItems();
    var tgt = $('acFocus') || $('acItems');
    if (AC.focus && tgt && tgt.scrollIntoView) { tgt.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }
  function acFocusWire(box) {
    var b = box.querySelector('[data-ac-unfocus]');
    if (b) { b.onclick = function () { acFocus(''); }; }
    /* the Product history button: the choice is kept per tile for the session, and the repaint
       draws the boxes (or takes them away) from the rows already in hand — no second board read */
    var hb = box.querySelector('[data-ac-hist]');
    if (hb) { hb.onclick = function () { AC.hist[AC.focus] = !acHistOn(); acPaintItems(); }; }
  }
  function acPaintItems() {
    var box = $('acItems');
    if (!box) { return; }
    var all = AC.items || [], negAll = acNegRows();
    acNegTile(negAll);
    /* a tile in focus: only the listings it counts (the waste tile = the red rows, exactly as many as
       the tile says), or only the went-negative block; the sentence above says which and lets go.
       23 Nov (owner): "the plain board is for sorting every listing at once — no Product history
       pushed in between the rows, and no went-negative block unless I click its tile". So with no
       tile pressed the board is rows only; the Product history boxes come only behind the Wasting
       tile, and the went-negative block only behind its own tile. */
    var rows = AC.focus === 'neg' ? [] : acFocusRows(all), neg = AC.focus === 'neg' ? negAll : [];
    var roasLine = acFocusLine(), lowOn = !!roasLine, boxes = acHistOn();
    var focusBar = '';
    if (AC.focus) {
      var F = AC_FOCUS[AC.focus], n = AC.focus === 'neg' ? neg.length : rows.length;
      var what = typeof F.what === 'function' ? F.what() : F.what;
      focusBar = '<div class="ac-focus" id="acFocus"><b>' + n + '</b> listing' + (n === 1 ? '' : 's') + ' ' + esc(what) + (AC.acct ? ' \u00b7 ' + esc(AC.acct) : '') +
        (acHistCan() ? '<button class="minibtn" data-ac-hist="1" title="' + (acHistOn() ? 'back to the plain rows' : 'read every listing here and draw its Product history under its row') + '">' + (acHistOn() ? 'Hide Product history' : 'Show Product history') + '</button>' : '') +
        '<button class="minibtn" data-ac-unfocus="1">Show everything</button></div>';
      if (!n) {
        box.innerHTML = focusBar + '<div style="color:var(--text-2);font-weight:700;padding:12px 0">' +
          (AC.focus === 'neg' ? 'Nothing went negative that is still waiting for action.' : 'No listing matches this tile right now.') + '</div>';
        acFocusWire(box);
        return;
      }
    }
    if (!rows.length && !neg.length) {
      /* "Nothing is recorded" and "eBay has not sent it" are different answers and a reader acts on
         them differently: the first reads as a quiet day. Where the engine says the report for the
         day has not landed, its own sentence is what goes here. */
      box.innerHTML = '<div style="color:var(--text-2);font-weight:700;padding:12px 0">' +
        (AC.landNote ? esc(AC.landNote) + '.'
          : AC.period === 'yesterday' ? 'Nothing is recorded for yesterday yet.'
          : 'No ad activity recorded yet today \u2014 eBay produces the first same-day report at about 08:05 UK, so nothing can be read before then.') + '</div>';
      return;
    }
    /* with Today chosen the window IS today, so the three window columns would repeat the three
       beside them; they are left out rather than printed twice */
    var cols = (AC.win === 'today' ? AC_COLS.filter(function (c) { return !/_14d$/.test(c.key); }) : AC_COLS)
      .filter(function (c) { return !(c.money && AC.spendOnly); });
    var head = '<thead><tr>' + cols.map(function (c) {
      var on = AC.sort.key === c.key;
      return '<th class="acc-s" data-ac-k="' + esc(c.key) + '" title="' + esc('Sort by ' + c.sorts) + '">' +
        esc(acLabel(c)) + (on ? '<span class="acc-ar">' + (AC.sort.dir < 0 ? '\u25bc' : '\u25b2') + '</span>' : '') + '</th>';
    }).join('') + '</tr></thead>';
    var h = focusBar;
    /* 20 Nov (owner): the WENT NEGATIVE listings nobody has acted on, before today's red rows, in
       their own colour, each with the same Product history box underneath; the board's own figures
       fill the other columns where the listing is on today's board */
    if (neg.length) {
      var byId = {}; rows.forEach(function (r) { byId[String(r.item_id)] = r; });
      h += '<div class="ac-negh"><b>Went negative</b><span>' + neg.length + ' listing' + (neg.length === 1 ? '' : 's') + ' lost money on the day named and nobody has acted on ' + (neg.length === 1 ? 'it' : 'them') + ' yet \u00b7 from the Signals feed \u00b7 acknowledging one, with a comment, takes it off this list</span></div>' +
        '<div class="scroll"><table class="acc-tbl">' + head + '<tbody>';
      var lastDay = null, perDay = {}; neg.forEach(function (s) { perDay[String(s.date)] = (perDay[String(s.date)] || 0) + 1; });
      neg.forEach(function (s) {
        var id = String(s.item_id), known = /^\d{9,13}$/.test(id), r = known ? byId[id] : null;
        if (String(s.date) !== lastDay) {
          lastDay = String(s.date);
          h += '<tr class="ac-negd"><td colspan="' + cols.length + '">Went negative ' + esc(acNegWhen(s).replace(/^on /, '')) + '<span>' + perDay[lastDay] + ' listing' + (perDay[lastDay] === 1 ? '' : 's') + (s.provisional ? ' \u00b7 provisional, from the engine\u2019s ledger until the day\u2019s Sales Analysis tab is built' : ', not acted on') + '</span></td></tr>';
        }
        var cell = { item_id: known ? id : '', account: (r && r.account) || s.account, title: (r && r.title) || s.title || id, image: (r && r.image) || s.image || null, waste: !!(r && r.waste) };
        h += '<tr class="ac-neg">' + cols.map(function (c, i) {
          return '<td>' + (i === 0 ? acItemCell(cell, acNegLine(s)) : (r ? c.cell(r) : '<span style="color:var(--text-3)">\u2014</span>')) + '</td>';
        }).join('') + '</tr>';
        if (known) {
          h += '<tr class="ac-sub ac-subn"><td colspan="' + cols.length + '"><div class="ac-d" data-ac-det="' + esc(id) + '" data-ac-neg="' + esc(acNegKey(s)) + '">' + acDetailHtml(id, { intro: acNegIntro(s), acts: acNegActs(s) }) + '</div></td></tr>';
        } else {
          /* the Main Sheet knew this listing only by its title, so there is no number to fetch a
             Product history with: the signal's own words and its actions, and nothing invented */
          h += '<tr class="ac-sub ac-subn"><td colspan="' + cols.length + '"><div class="ac-d" data-ac-neg="' + esc(acNegKey(s)) + '">' +
            '<div class="ac-dsub" style="margin:0 0 6px">' + acNegIntro(s).replace(/ Its Product history.*$/, '') + ' The Main Sheet carries no eBay number for it, so no Product history can be drawn here.</div>' + acNegActs(s) + '</div></td></tr>';
        }
      });
      h += '</tbody></table></div>' + (rows.length ? '<div class="ac-negsep"></div>' : '');
    }
    if (rows.length) {
      h += '<div class="scroll"><table class="acc-tbl">' + head + '<tbody>';
      acSortRows(rows).forEach(function (r) {
        var low = lowOn && acUnderRoas(r, roasLine) && !r.waste;
        h += '<tr' + (r.waste || low ? ' class="ac-waste"' : '') + '>' +
          cols.map(function (c) { return '<td>' + c.cell(r) + '</td>'; }).join('') + '</tr>';
        /* 20 Nov (owner): a red row carries its Product history underneath, in one box — 23 Nov:
           only on the Wasting tile's own view, never on the plain board */
        var did = String(r.item_id == null ? '' : r.item_id).trim();
        if (boxes && (r.waste || low) && /^\d{9,13}$/.test(did)) {
          h += '<tr class="ac-sub"><td colspan="' + cols.length + '"><div class="ac-d" data-ac-det="' + esc(did) + '"' + (low ? ' data-ac-low="' + roasLine + '"' : '') + '>' + acDetailHtml(did, low ? acLowIntro(r, roasLine) : null) + '</div></td></tr>';
        }
      });
      h += '</tbody></table></div>';
    } else {
      h += '<div style="color:var(--text-2);font-weight:700;padding:12px 0">' +
        (AC.landNote ? esc(AC.landNote) + '.'
          : AC.period === 'yesterday' ? 'Nothing is recorded for yesterday yet.'
          : 'No ad activity recorded yet today \u2014 eBay produces the first same-day report at about 08:05 UK, so nothing can be read before then.') + '</div>';
    }
    box.innerHTML = h;
    if (window.MKT_BOX) { window.MKT_BOX.sync(box); }   /* a Market data box a person opened is drawn again as it stood */
    acFocusWire(box);
    /* boxes already holding their answer draw their chart now; the rest draw when it lands */
    Array.prototype.forEach.call(box.querySelectorAll('[data-ac-det]'), function (d) { acDailyMount(d, d.getAttribute('data-ac-det')); });
    acDetailsLoad(box);
    acNegWire(box);
    var ths = box.querySelectorAll('th[data-ac-k]');
    for (var i = 0; i < ths.length; i++) ths[i].onclick = function () {
      var k = this.getAttribute('data-ac-k'), col = acCol(k);
      if (!col) { return; }
      if (AC.sort.key === k) { AC.sort.dir = -AC.sort.dir; }
      else { AC.sort = { key: k, dir: col.text ? 1 : -1 }; }
      acSortSave();
      acPaintItems();
    };
  }

  function acLoad(after) {
    var box = $('acBody');
    if (!box) { return; }
    var payload = AC.period ? { period: AC.period } : { days: AC.days };
    if (AC.acct) { payload.account = AC.acct; }
    if (!AC.period && AC.from && AC.to) { payload.from = AC.from; payload.to = AC.to; }
    acNegLoad();
    /* 23 Nov (owner: "every page takes so long to open"): a board you have opened before is drawn
       from the last answer AT ONCE and replaced the moment the fresh one lands, instead of leaving
       you on a spinner every single time. The same rule the Active listings page has had since
       September. Nothing here decides or writes, so a last answer on screen is never acted on. */
    var paintBoard = function (d) {
      d = d || {};
      var c = d.combined || {};
      /* 22 Nov (owner): "when I click the 9, send me exactly to where the 9 items are" — every tile
         is a button that narrows the board below to the listings it counts, and a sixth tile counts
         what went negative yesterday with nobody acting on it yet (filled when that feed lands). */
      var tile = function (key, cls, k, v, sub) {
        return '<div class="ac-tile' + (cls ? ' ' + cls : '') + (AC.focus === key ? ' on' : '') + '" data-ac-tile="' + key + '" role="button" tabindex="0" title="Show only these listings">' +
          '<div class="k">' + k + '</div><div class="v">' + v + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') +
          '<div class="go">' + (AC.focus === key ? 'SHOWING BELOW \u00b7 CLICK TO SHOW ALL' : 'SHOW THESE \u2193') + '</div></div>';
      };
      /* 19 Dec (owner): four ROAS tiles, under 2\u00d7, 3\u00d7, 4\u00d7 and 5\u00d7, each counting the window's
         listings under its line on \u00a33 or more of spend, each opening its own list below like the others.
         Spend-only readers see no ROAS, so they see none of the four. */
      var roasTiles = acSpendOnly(d) ? '' : AC_ROAS_LINES.map(function (n) {
        var cnt = (d.items || []).filter(function (r) { return r && acUnderRoas(r, n) && acRunning(r); }).length;
        return tile('roas' + n, cnt ? 'bad' : '', 'ROAS under ' + n + '\u00d7 \u00b7 ' + esc(acWin(d)), cnt, 'on \u00a33+ of ad spend');
      }).join('');
      /* 31 Dec (owner): the Morning and Evening peak time boxes — one click shows only those listings, their Product history on the button */
      var peakTiles = ['peakMorning', 'peakEvening'].map(function (k) {
        var F = AC_FOCUS[k], cnt = (d.items || []).filter(F.pick).length;
        return tile(k, cnt ? 'gold' : '', (F.peak === 'morning' ? 'Morning' : 'Evening') + ' peak time listings', cnt, (F.peak === 'morning' ? '09-13' : '17-22') + ' \u00b7 on the peak list and on this board');
      }).join('');
      /* 27 Nov (owner): "a box with the overall ROAS of all accounts" — today's live figure, the
         sales eBay credits to every ad over every ad's spend; a figure, so no narrowing behind it */
      var roasTile = '';
      if (!acSpendOnly(d) && c.roas_today !== undefined) {
        var roT = c.roas_today == null ? null : Number(c.roas_today);
        roasTile = '<div class="ac-tile" title="today\u2019s sales eBay credits to the ads, over today\u2019s ad spend, all accounts">' +
          '<div class="k">ROAS today · all accounts</div><div class="v" style="color:' + acRoasColor(roT) + '">' + (roT == null ? '\u2014' : roT.toFixed(1) + '\u00d7') + '</div>' +
          '<div class="s">' + acGBP(c.rev_today) + ' credited sales \u00b7 target 5\u00d7 \u00b7 live</div></div>';
      }
      var h = '<div class="ac-tiles">' +
        tile('spend', 'gold', 'Spend today · all accounts', acGBP(c.spend_today), '') + roasTile +
        tile('clicks', '', 'Clicks today', (c.clicks_today || 0), '') +
        tile('sold', '', 'Sold via ads today', (c.sold_today || 0), '') +
        tile('waste', c.waste_n ? 'bad' : '', 'Wasting £3+ · no order', (c.waste_n || 0), '') +
        roasTiles + peakTiles +
        tile('neg', '', 'Went negative yesterday · not acted on', '<span id="acNegN">\u2026</span>', '<span id="acNegS"></span>') +
        tile('window', '', 'Spend · ' + esc(acWin(d)), acGBP(c.spend_14d), '') +
      '</div>';
      if (d.window_source) { h += '<div class="ac-split-note" style="margin:-4px 0 10px">Window figures from ' + esc(String(d.window_source)) + '.</div>'; }
      /* A DAY IN THIS WINDOW EBAY'S REPORT HAS NOT LANDED FOR (owner, 11 Nov: the whole portal read
         yesterday as 0.00). This board reads eBay's own daily table, so such a day has no row at all
         and every figure below would be a nought nobody earned. The engine names the day and writes
         the sentence, so this line and every By period table in the tool say the same thing. */
      if (d.ads_landing) {
        h += '<div class="ac-split-note" style="margin:-4px 0 10px;color:var(--bad);font-weight:800">' +
          esc(String(d.landing_note || '')) + ', so the spend and the sales for ' +
          (Number((d.landing_days || []).length) === 1 ? 'that day' : 'those days') + ' are not in these figures.</div>';
      }
      /* THE PEAK LIST'S DAY-STOPS (owner, 10 Nov): one line, and the figure that matters is the last
         one — what those listings have spent SINCE they were stopped, which on a stop that reached eBay
         should read nothing at all. Drawn only where the answer carries the count, because null is not
         nought: an older engine says nothing here rather than "none stopped". */
      var PS = d.peak_stops_today;
      if (PS && acNum(PS.count) != null) {
        h += '<div class="ac-split-note" style="margin:-4px 0 10px">Peak list, today: ' +
          (Number(PS.count) === 0
            ? 'nothing stopped by the spend rule'
            : '<b>' + PS.count + '</b> ' + (Number(PS.count) === 1 ? 'listing' : 'listings') + ' stopped for spending without selling' +
              (acNum(PS.spend_at_stop) == null ? '' : ', ' + acGBP(PS.spend_at_stop) + ' spent by then') +
              (acNum(PS.spend_since) == null ? ' · what they have spent since is not in this answer'
                : ' · <b>' + acGBP(PS.spend_since) + '</b> spent since')) +
          (PS.problem ? ' · ' + esc(String(PS.problem)) : '') + '.</div>';
      }
      /* 20 Dec (owner, PPC Final Rules, Rule 19): ADS STOPPED BY THE SYSTEM TODAY — item, day and the exact
         reason, from the rules' own history. Drawn only where the engine answers with it (null is not nought). */
      var SS = d.ppc_stops_today;
      if (SS && acNum(SS.count) != null) {
        h += '<div class="ac-split-note" style="margin:-4px 0 10px"><b>Ads stopped by the system today: ' + SS.count + '</b>' +
          (Number(SS.count) === 0 ? ' \u2014 none.' : ' <button class="minibtn" data-ac-stops="1" style="margin-left:8px">' + (AC.showStops ? 'Hide the list' : 'Show the list') + '</button>') + '</div>';
        if (AC.showStops && (SS.rows || []).length) {
          h += '<div style="overflow-x:auto;margin:-4px 0 12px"><table class="ac-tbl" style="font-size:12px"><thead><tr><th>When (UTC)</th><th>Listing</th><th>Account</th><th>Rule</th><th>What</th><th>Exact reason</th><th>Sent</th></tr></thead><tbody>' +
            SS.rows.map(function (r) {
              return '<tr><td>' + esc(String(r.at || '').slice(11, 16)) + '</td><td>' + esc(String(r.item_id)) + (r.title ? ' \u00b7 ' + esc(String(r.title).slice(0, 48)) : '') + '</td><td>' + esc(String(r.account || '')) + '</td>' +
                '<td>' + esc(String(r.rule || '')) + (r.session ? ' \u00b7 ' + esc(String(r.session)) : '') + '</td><td>' + esc(String(r.event || '')) + '</td><td>' + esc(String(r.reason || '')) + '</td>' +
                '<td>' + (r.sent ? 'sent' : esc(String(r.mode || 'not sent'))) + '</td></tr>';
            }).join('') + '</tbody></table></div>';
        }
      }
      /* 22 Dec (owner): THE NIGHTLY CHANGES REPORT — every action the rules took in a day, item by item, composed by
         the engine at 22:11 UK and stored; today's is composed on demand while the day runs. Read on request only,
         so the board itself stays as light as it was. */
      h += '<div class="ac-split-note" style="margin:-4px 0 10px"><b>Changes report</b> (every night at 22:11 UK, and today so far): ' +
        '<button class="minibtn" data-ac-rep="' + esc(acUkDay(0)) + '" style="margin-left:6px">Today so far</button>' +
        '<button class="minibtn" data-ac-rep="' + esc(acUkDay(-1)) + '">Last night</button>' +
        '<button class="minibtn" data-ac-rep="pick">Pick a day</button></div><div id="acRep"></div>';
      /* 27 Nov (owner): the organic-versus-promoted block moved to the Business overview, before
         This month at a glance, where it carries the sales chart's own controls */
      /* 27 Nov (owner): the Day-by-day table is gone; the account-to-account spend / revenue / ROAS
         table moved to the end of the Advertising overview (ADS_ACCT_ROAS below) */
      h += '<div class="ac-accs">' + (d.accounts || []).map(function (a) {
        var aro = a.roas === undefined ? undefined : (a.roas == null ? null : Number(a.roas));
        return '<div class="ac-acc">' + esc(String(a.account)) + '<b>' + acGBP(a.spend) + ' today</b>' +
          a.clicks + ' clicks · ' + a.sold + ' sold' +
          (aro === undefined ? '' : '<div title="' + esc('today\u2019s sales eBay credits to this account\u2019s ads: ' + acGBP(a.rev)) + '">ROAS <b style="display:inline;font-size:12px;color:' + acRoasColor(aro) + '">' + (aro == null ? '\u2014' : aro.toFixed(1) + '\u00d7') + '</b></div>') +
          (a.waste_n ? '<div class="w">' + a.waste_n + ' wasting</div>' : '') + '</div>';
      }).join('') + '</div>';
      /* the per-item board is painted on its own so a sort can redraw it without asking the engine again */
      AC.items = (d.items || []).filter(function (r) { return r && typeof r === 'object'; });
      AC.items.forEach(function (r) { r.low_roas = acLowRoas(r); });
      AC.lastDays = Number(d.days) || 14;
      /* the sentence travels with the board so the per-item table, which is painted on its own when
         a sort redraws it, says the same thing as the line above it */
      AC.landNote = d.ads_landing ? String(d.landing_note || '') : '';
      AC.spendOnly = acSpendOnly(d);
      AC.win = d.period === 'today' ? 'today' : d.period === 'yesterday' ? 'yesterday' : AC.lastDays + 'd';
      h += '<div id="acItems"></div>';
      h += '<p style="font-size:11px;color:var(--text-3);font-weight:600;margin-top:8px">Snapshot ' +
        esc(String(d.updated_at || '—')) + ' UTC · ' + esc(String(d.note || '')) + '</p>';
      box.innerHTML = h;
      if (typeof after === 'function') { try { after(); requestAnimationFrame(after); } catch (e) {} }
      /* 20 Dec (PPC Final Rules): the box of system stops opens and closes from the answer in hand, no second read */
      Array.prototype.forEach.call(box.querySelectorAll('[data-ac-rep]'), function (b) { b.onclick = function () { acRepOpen(this.getAttribute('data-ac-rep'), this); }; });
      var sbt = box.querySelector('[data-ac-stops]');
      if (sbt) { sbt.onclick = function () { AC.showStops = !AC.showStops; paintBoard(d); }; }
      Array.prototype.forEach.call(box.querySelectorAll('[data-ac-tile]'), function (t) {
        var go = function () { acFocus(t.getAttribute('data-ac-tile')); };
        t.onclick = go;
        t.onkeydown = function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } };
      });
      acPaintItems();
    };
    var had = (typeof cacheRead === 'function') ? cacheRead('adsBoard', payload) : null;
    if (had) { try { paintBoard(had); } catch (e) { had = null; } }
    api('adsBoard', payload).then(function (d) {
      if (typeof cacheWrite === 'function') { try { cacheWrite('adsBoard', payload, d); } catch (e) {} }
      paintBoard(d);
    }).catch(function (e) {
      var msg = String((e && e.message) || '');
      if (msg === 'navigated away') { return; }          // the screen that asked is gone
      if (had) { toast('Showing the last board \u2014 could not refresh just now.'); return; }
      box.innerHTML = '<div style="color:var(--text-2);font-weight:700;padding:12px 0">Could not load the board.<span style="display:block;color:var(--text-3);font-weight:600;font-size:12px;margin-top:4px">' + esc(msg) + '</span></div>';
    });
  }

  VIEWS.adsCentre = {
    label: 'Ads command centre',
    order: 7.5,
    roles: AC_ROLES,
    icon: '<path d="M3 11l18-8-8 18-2-8-8-2z"/>',
    prefetch: function () { return api('adsBoard', {}); },
    render: function () {
      return '<div class="hgroup enter d1"><h1>Ads <span class="goldtext">command centre</span></h1>' +
          '<span class="sub">every advertised item, live CPC, the waste alarm, and every previous day, combined: per account, per item</span>' +
          '<span style="margin-left:auto;display:flex;gap:6px">' +
            '<button class="minibtn" data-ac-p="today">Today</button>' +
            '<button class="minibtn" data-ac-p="yesterday">Yesterday</button>' +
            '<button class="minibtn" data-ac-d="3">3d</button>' +
            '<button class="minibtn" data-ac-d="7">7d</button>' +
            '<button class="minibtn on" data-ac-d="14">14d</button>' +
            '<button class="minibtn" data-ac-d="30">30d</button>' +
            '<button class="minibtn" data-ac-d="60">60d</button>' +
            '<select id="acAcct" class="minibtn" style="padding:6px 8px"><option value="">All accounts</option></select>' +
            '<input type="date" id="acFrom" class="minibtn" style="padding:5px 6px"><input type="date" id="acTo" class="minibtn" style="padding:5px 6px">' +
            '<button class="minibtn" id="acApply">Apply</button>' +
            '<button class="minibtn" id="acRefresh">Refresh</button></span></div>' +
        '<div class="card enter d2"><div class="bd" id="acBody"><div class="spinner"></div></div></div>';
    },
    init: function () {
      acSortRestore();
      var rf = $('acRefresh');
      /* Refresh re-reads the window on screen; it no longer throws the picked dates away */
      if (rf) { rf.onclick = function () { acLoad(); }; }
      var chipsOff = function () { document.querySelectorAll('[data-ac-d],[data-ac-p]').forEach(function (x) { x.classList.remove('on'); }); };
      var chipOn = function (sel) { var b = document.querySelector(sel); if (b) { b.classList.add('on'); } };
      if (AC.period) { chipsOff(); chipOn('[data-ac-p="' + AC.period + '"]'); }
      else if (!(AC.from && AC.to)) { chipsOff(); chipOn('[data-ac-d="' + AC.days + '"]'); }
      else { chipsOff(); }
      var sel = $('acAcct');
      if (sel) {
        fillAccountSelect(sel, AC.acct || '', function () { AC.acct = sel.value; acLoad(); });
      }
      var ap = $('acApply');
      if (ap) {
        ap.onclick = function () {
          var f = $('acFrom'), t = $('acTo');
          if (f && t && f.value && t.value) { AC.from = f.value; AC.to = t.value; AC.period = ''; chipsOff(); acLoad(); }
          else { toast('Pick both dates first.'); }
        };
      }
      document.querySelectorAll('[data-ac-d]').forEach(function (b) {
        b.onclick = function () {
          chipsOff(); this.classList.add('on');
          AC.days = Number(this.getAttribute('data-ac-d')) || 14;
          AC.period = ''; AC.from = ''; AC.to = '';     /* a day chip is a whole window; picked dates no longer override it */
          acLoad();
        };
      });
      document.querySelectorAll('[data-ac-p]').forEach(function (b) {
        b.onclick = function () {
          chipsOff(); this.classList.add('on');
          AC.period = this.getAttribute('data-ac-p') || ''; AC.from = ''; AC.to = '';
          acLoad();
        };
      });
      acLoad();
      if (AC.timer) { clearInterval(AC.timer); }
      /* 22 Nov (owner): "every two minutes the page reloads on a working person — stop it". The
         refresh still comes every two minutes, but never while the page was used in the last
         minute, never while an acknowledge form is open, never in a hidden tab — and it keeps the
         scroll where it was. (It also ran only with a Google token; a portal session is enough.) */
      AC.timer = setInterval(function () {
        if (!$('acBody') || !(STATE.idToken || STATE.session)) { clearInterval(AC.timer); AC.timer = null; return; }
        if (document.hidden) { return; }
        if (typeof userBusy === 'function' && userBusy(60000)) { return; }
        var a = document.activeElement; if (a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT')) { return; }
        if (document.querySelector('.ac-nform:not(.hidden)')) { return; }
        var mv = $('mainView'), top = mv ? mv.scrollTop : 0;
        acLoad(function () { if (mv && Math.abs(mv.scrollTop - top) > 2) { mv.scrollTop = top; } });
      }, 120000);
    }
  };
})();

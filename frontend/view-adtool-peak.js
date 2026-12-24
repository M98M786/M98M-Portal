/* view-adtool-peak.js — Advertising · Peak time listings (owner's Change Spec, 28 Oct 2026:
 * "Peak Time Listings — adtoolPeak: the system switches management's peak list on/off").
 *
 * One page, two tabs. "System suggested" is every advertised listing whose units land mostly in one
 * part of the day, with the money it spends outside that part. "Management's list" is the list the
 * team keeps by hand, and THAT is the list the system now switches: at the start of a listing's
 * hours its ad goes ACTIVE, at the end it goes PAUSED.
 *
 * Switching an ad is a write to eBay, so it goes through the only sanctioned path there is: the
 * per-account live-apply switch. On an account whose switch is off nothing is sent — the change is
 * written down as what WOULD have been sent — and every row on this page says which of the two it
 * is, in plain words, rather than leaving a reader to assume.
 *
 * The hours are picked, never typed: each range is a pair of dropdowns, and the page shows the
 * exact text it will send. The thresholds behind the suggestions are printed from the live config
 * the answer carries, never typed in here.
 *
 * 31 Oct: a listing's hours now say WHICH CAMPAIGN they switch (owner: "give option in peak
 * listings to select campaign, in which campaign we need to run this product?"). The picker offers
 * the running pay-per-click campaigns that listing has an ad in, read from the engine so the page
 * can never offer one the save would turn down, and left alone it means every pay-per-click
 * campaign the listing is in, which is what this list has always done.
 *
 * 31 Oct, section 2 of the owner's brief: a PEAK-TIME OVERVIEW sits at the top of this page.
 * "Our Overview already exists. We need a replica of it on a smaller level, where the only focus
 * is the listings that are playing on peak time." It is not a second Overview: it draws the
 * Overview's own blocks (window.adtOverviewBlocks, from view-adtool-overview.js, which both builds
 * splice before this file) from the same two engine actions asked for one cohort, so there is one
 * code path, one set of tiles and one set of graphs. Under them sits one row of tiles that belong
 * to this list and to nothing else, each with the stamp of the read it stands on.
 * The account chips at the top of the page drive BOTH halves. Two account controls on one page is
 * the exact fault the Overview's own notes record: a reader picks an account, one half follows and
 * the other goes on answering for the whole fleet with nothing saying so.
 *
 * 2 Nov: every row on the by-hand list now carries ITS OWN BY PERIOD FIGURES inside its details
 * block (owner: "in these details of peak time listings, make a bar of product history along with
 * the product details"). It is the same table Product history draws at the top of a listing's own
 * page, with the same columns, the same wording and the same order, and the same numbers: the
 * engine builds the five windows from the arithmetic that page uses, column for column, so the two
 * can never disagree about one listing. Nothing on this page adds a figure up for itself, and the
 * heading links through to the full Product history for the listing the reader is looking at.
 *
 * Engine actions: adtoolPeak, adtoolPeakAdd, adtoolPeakRemove, adtoolPeakCampaigns, and
 * adtoolPlan / adtoolCommand with cohort:'peak' for the section at the top.
 * Own class prefix: .pkt-  (the blocks above carry .ov-, which is their own file's and travels
 * with them; nothing here borrows a class from a file either build does not splice.)
 */
(function () {
  var ROLES = ['Management', 'Ops Head', 'Advertising Manager'];
  var LOSS = '#e0563f';
  /* `item`, `note` and `pick` are the ADD FORM's own state. They live here and not in the DOM
     because every control on the hours picker redraws the whole form, and a form rebuilt from the
     DOM loses the item number somebody typed a moment ago. `camps` is the campaign list for
     `campFor`, and nothing else: a list read for one listing is never shown against another. */
  /* 27 Nov (owner): THREE MORE PAGES on this same code — Morning Peak time (the list's morning-hour
     rows, plus the new listings in no campaign waiting to join them), Evening Peak time (the evening
     rows) and All day Peak Time (every advertised listing NOT on the list). `band` says which page
     this is; '' is Peak time listings as it was. Each page asks the Overview actions for its own
     cohort, so the tiles at the top count that page's listings and nothing else. */
  var PK_BANDS = {
    morning: { key: 'adtoolPeakMorning', label: 'Morning Peak time', sub: 'The listings whose peak hours are in the morning; every listing made live joins here at 09-13 the night after, by rule, in a pay-per-click campaign of its own (£5 a day at most) that starts at 09:00', order: 93.1, cohort: 'peak_morning', ranges: [{ from: 9, to: 13 }], hours: '09-13' },
    evening: { key: 'adtoolPeakEvening', label: 'Evening Peak time', sub: 'The listings whose peak hours are in the evening', order: 93.2, cohort: 'peak_evening', ranges: [{ from: 17, to: 22 }], hours: '17-22' },
    allday:  { key: 'adtoolPeakAllDay',  label: 'All day Peak Time',  sub: 'The CPC listings not playing in the Morning or Evening peak \u2014 their data only; no rule acts on them', order: 93.3, cohort: 'all_day', ranges: [{ from: 17, to: 22 }], hours: '' }
  };
  /* which part of the day a row's hours belong to — the engine's adPeakBandOf, rule for rule */
  function pkBandOf(hours) {
    var parts = String(hours == null ? '' : hours).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!parts.length) return 'none';
    var rs = parts.map(function (p) { var m = /^(\d{1,2})\s*-\s*(\d{1,2})$/.exec(p); return m ? [Number(m[1]), Number(m[2])] : null; });
    if (rs.some(function (r) { return !r; })) return 'mixed';
    if (rs.every(function (r) { return r[0] < 15 && r[1] > r[0] && r[1] <= 15; })) return 'morning';
    if (rs.every(function (r) { return r[0] >= 15; })) return 'evening';
    return 'mixed';
  }
  /* 11 Dec (owner): the Peak time listings page is gone, so every row needs a page of its own. A row
     whose hours cross both parts of the day (12-17, 09-13,17-22) lives on the page of its FIRST
     stretch; a row with no hours readable lives on Morning, marked, until somebody gives it hours.
     The engine's adPeakHomeBand is this rule, so the cohort and the page agree. */
  function pkHomeBand(hours) {
    var b = pkBandOf(hours);
    if (b === 'morning' || b === 'evening') return b;
    var m = /(\d{1,2})\s*-\s*\d{1,2}/.exec(String(hours == null ? '' : hours));
    return m && Number(m[1]) >= 15 ? 'evening' : 'morning';
  }
  var PK = { band: '', nocamp: null, nocampErr: '', allMode: 'all', h24: {}, h24Busy: false, view: '', gview: 'none', tab: 'suggested', account: '', data: null, busy: false, edit: null, ranges: [],
    item: '', note: '', pick: '', pickName: '', camps: null, campFor: '', campNote: '', campErr: '', campBusy: false,
    /* CHANGING THE CAMPAIGN FROM THE ROW (owner, 2 Nov): the listing whose campaign is open for
       changing, which is not `edit` (the hours) and never both at once. It is the row's own control,
       so a manager can set or clear the campaign without going through Change hours. */
    campEdit: null,
    /* the Peak-time overview's own state: the window its period bar is on, the two cohort answers,
       and which tile the reader has opened the listings behind. */
    pkoPeriod: null, pkoPlan: null, pkoCmd: null, pkoList: '',
    /* the 24-hour pattern's own state (owner's brief, 31 Oct, §3). `cell` is the one hour somebody
       has clicked, as 'item|day|hour', so its reason stays on the page instead of living in a
       tooltip nobody can read on a touch screen. `dataFor` is the listing whose data is expanded.
       `holdBy` remembers who set a hold FROM THE WRITE'S OWN ANSWER, because the list read does not
       carry it: a name is shown only where this page watched it being set. */
    cell: '', dataFor: '', holdBy: {}, holdBusy: '',
    /* THE REAL HOURS BEHIND THE DECISION (31 Oct, §3's last open item). The peak list's own answer
       carries the planner's conclusion and not the readings behind it, so the panel asks for them
       the moment it is opened: `prof` keeps one listing's answer by item number, `profBusy` is the
       listing being read, and `profErr` is what to say when the read was refused. Kept by item
       number so re-opening a listing does not ask again. */
    prof: {}, profBusy: '', profErr: {} };
  try { PK.histOnly = localStorage.getItem('m98m:pkHistOnly') === '1'; } catch (e) { PK.histOnly = false; }
  var campTimer = null;

  VIEW_CSS.push([
    '.pkt-wrap{max-width:1420px}',
    '.pkt-top{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:0 0 12px;font-size:12px;color:var(--text-2);font-weight:600}',
    '.pkt-banner{border:1px solid var(--gold-b);border-radius:14px;padding:13px 16px;margin-bottom:12px;background:rgba(242,176,53,.08);color:var(--text);font-size:12.5px;line-height:1.6}',
    '.pkt-banner b{color:var(--text)}',
    '.pkt-banner.off{border-color:rgba(224,86,63,.5);background:rgba(224,86,63,.09)}',
    '.pkt-rules{background:var(--panel-2);border:1px dashed var(--gold-line);border-radius:12px;padding:11px 14px;margin-bottom:12px;color:var(--text-2);font-size:12px;line-height:1.6}',
    '.pkt-rules b{color:var(--text)}',
    '.pkt-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}',
    '.pkt-tab{background:var(--panel);border:1px solid var(--gold-line);border-radius:99px;padding:6px 16px;font:inherit;font-size:12.5px;color:var(--text-2);font-weight:700;cursor:pointer;white-space:nowrap}',
    '.pkt-tab.on{color:var(--gold-ink);background:var(--gold-b);border-color:var(--gold-b);font-weight:800}',
    '.pkt-tab .n{opacity:.75;margin-left:7px;font-variant-numeric:tabular-nums}',
    '.pkt-chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}',
    '.pkt-chip{background:var(--panel);border:1px solid var(--gold-line);border-radius:99px;padding:4px 12px;font:inherit;font-size:11.5px;color:var(--text-2);font-weight:700;cursor:pointer;white-space:nowrap}',
    '.pkt-chip.on{color:var(--gold-ink);background:var(--gold-b);border-color:var(--gold-b);font-weight:800}',
    '.pkt-panel{background:var(--panel);border:1px solid var(--gold-line);border-radius:14px;padding:14px 16px;margin-bottom:12px}',
    '.pkt-panel h3{margin:0 0 4px;font-size:15px;font-weight:800;color:var(--text)}',
    '.pkt-sub{font-size:12px;color:var(--text-2);margin:0 0 10px;line-height:1.55}',
    '.pkt-tbl{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums}',
    '.pkt-tbl th{text-align:left;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-3);font-weight:800;padding:6px 8px;border-bottom:1px solid var(--gold-line);white-space:nowrap}',
    '.pkt-tbl th.r{text-align:right}',
    '.pkt-tbl td{padding:9px 8px;border-bottom:1px solid rgba(255,255,255,.05);color:var(--text);vertical-align:top}',
    '.pkt-tbl td.r{text-align:right;white-space:nowrap}',
    '.pkt-scroll{overflow-x:auto}',
    '.pkt-why{max-width:360px;min-width:220px;font-size:11.5px;color:var(--text-2);line-height:1.55}',
    '.pkt-slot{font-weight:800;color:var(--text)}',
    '.pkt-sm{font-size:11px;color:var(--text-2);line-height:1.5}.pkt-sm b{color:var(--text)}',
    '.pkt-sm2{font-size:10.5px;color:var(--text-3);line-height:1.45}',
    '.pkt-tag{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;border:1px solid var(--gold-line);color:var(--text-2);white-space:nowrap}',
    '.pkt-tag.live{color:var(--gold-a);border-color:rgba(242,176,53,.45)}',
    '.pkt-tag.off{color:' + LOSS + ';border-color:rgba(224,86,63,.5)}',
    '.pkt-tag.quiet{color:var(--text-3);border-style:dashed}',
    '.pkt-acts{margin-top:6px;display:flex;gap:6px;flex-wrap:wrap}.pkt-mark{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:6px;font-size:10px;font-weight:800;letter-spacing:.04em;border:1px solid var(--gold-line-hi);color:var(--gold-a);white-space:nowrap}',
    '.pkt-neg{color:' + LOSS + ';font-weight:800}.pkt-pos{color:var(--gold-a);font-weight:700}',
    '.pkt-btn{background:var(--gold-b);color:var(--gold-ink);border:0;border-radius:8px;padding:6px 13px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;white-space:nowrap}',
    /* 27 Nov (owner): the 24-hour box under every listing on the three band pages */
    '.pk-h24{margin:10px 0 2px;padding:10px 12px;border:1px solid var(--gold-line);border-radius:10px;background:var(--panel)}',
    '.pk-h24 .t{font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--text-3);margin-bottom:6px}',
    '.pk-h24 .g{display:grid;grid-template-columns:repeat(24,1fr);gap:2px;align-items:end;height:64px}',
    '.pk-h24 .g .b{position:relative;height:100%;display:flex;align-items:flex-end;gap:1px;border-radius:3px}',
    '.pk-h24 .g .b.in{background:rgba(242,176,53,.12)}',
    '.pk-h24 .g .b.now{outline:1px solid var(--gold-a)}',
    '.pk-h24 .g .b i{display:block;flex:1;border-radius:2px 2px 0 0;min-height:1px}',
    '.pk-h24 .g .b i.u{background:#2fb170}.pk-h24 .g .b i.s{background:#e0563f}',
    '.pk-h24 .l{display:grid;grid-template-columns:repeat(24,1fr);gap:2px;font-size:9px;color:var(--text-3);margin-top:3px;text-align:center}',
    '.pk-h24 .k{font-size:10.5px;color:var(--text-3);margin-top:5px}',
    '.pk-h24-bar{display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin:4px 0 6px}.pk-h24-bar .pkt-chip{padding:3px 9px;font-size:10.5px}.pk-h24-c{width:100%;min-height:40px}',
    /* 30 Nov (owner): three buttons on every listing's bar; the graphs stay away until one is pressed */
    '.pk-gbar{display:inline-flex;gap:4px;margin-left:4px}.pk-gbtn{border-color:rgba(138,180,255,.5);color:#9fc1ff}.pk-gbtn.on{background:rgba(138,180,255,.16);border-color:#9fc1ff;color:#dbe7ff}',
    '#pktRows.pk-g-none .pk-h24,#pktRows.pk-g-daily .pk-h24{display:none}',
    /* 24 Dec (owner): "if I open the product history I want only the product history" — the switch hides every row control (hold bar, chips, change hours / campaign, move, remove, graph buttons) and draws the By period table larger */
    '#pktRows.pk-hist-only .pk-rline{display:none}',
    '#pktRows.pk-hist-only .ac-d{font-size:12.5px}#pktRows.pk-hist-only .ac-dt.ac-dper{font-size:14px}#pktRows.pk-hist-only .ac-dt.ac-dper th{font-size:10px}#pktRows.pk-hist-only .ac-dt.ac-dper td{padding:6px 9px}',
    '.pk-hbtn.on{background:rgba(242,193,78,.2);border-color:var(--gold-a);color:#fff}',
    '#pktRows.pk-g-none .ac-dsec:has([data-ac-daily]),#pktRows.pk-g-h24 .ac-dsec:has([data-ac-daily]){display:none}',
    '.pk-rline{font-size:10.5px;color:var(--text-2);margin-top:3px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}',
    '.pk-rline .minibtn{padding:2px 8px;font-size:10px}',
    '.pk-holdbar{display:inline-flex;gap:0;border-radius:6px;overflow:hidden}.pk-holdbar .minibtn{border-radius:0;margin:0}.pk-holdbar .minibtn.on{background:rgba(242,193,78,.2);border-color:var(--gold-a);color:#fff;opacity:1}',
    '.pk-box{border-color:rgba(242,176,53,.45)}',
    '.pk-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin:0 0 12px}',
    '.pk-tiles .pkt-kpi.on{border-color:var(--gold-b);box-shadow:0 0 0 1px var(--gold-b) inset}',
    '.pk-tiles .v.pk-bad{color:var(--bad)}.pk-tiles .v.pk-warn{color:var(--warn)}',
    '.pkt-rngrow.off{opacity:.65}.pkt-rngrow .sl{display:inline-block;min-width:52px;font-size:10.5px;color:var(--text-3);font-weight:800;letter-spacing:.05em;text-transform:uppercase}',
    '.pkt-btn.ghost{background:transparent;color:var(--text-2);border:1px solid var(--gold-line)}',
    '.pkt-btn[disabled]{opacity:.5;cursor:default}',
    '.pkt-form{border:1px solid var(--gold-line);border-radius:12px;padding:12px 14px;margin-bottom:12px;background:var(--panel-2)}',
    '.pkt-form h4{margin:0 0 8px;font-size:13px;font-weight:800;color:var(--text)}',
    '.pkt-add{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end}',
    '.pkt-add label{display:flex;flex-direction:column;gap:4px;font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);font-weight:800}',
    '.pkt-add input{background:var(--bg0);border:1px solid var(--gold-line);border-radius:8px;color:var(--text);font:inherit;font-size:12px;padding:6px 9px;min-width:150px}',
    '.pkt-add select{background:var(--bg0);border:1px solid var(--gold-line);border-radius:8px;color:var(--text);font:inherit;font-size:12px;padding:6px 9px;min-width:250px;max-width:420px}',
    '.pkt-add select[disabled]{color:var(--text-3)}',
    '.pkt-rng{display:flex;flex-direction:column;gap:7px;margin:8px 0}',
    '.pkt-rngrow{display:flex;gap:7px;align-items:center;flex-wrap:wrap;font-size:12px;color:var(--text-2);font-weight:700}',
    '.pkt-rngrow select{background:var(--bg0);border:1px solid var(--gold-line);border-radius:8px;color:var(--text);font:inherit;font-size:12px;padding:5px 8px}',
    '.pkt-rngrow .x{background:transparent;border:1px solid var(--gold-line);color:var(--text-3);border-radius:7px;padding:3px 9px;font:inherit;font-size:11px;font-weight:800;cursor:pointer}',
    '.pkt-preset{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 2px}',
    '.pkt-preset button{background:var(--panel);border:1px solid var(--gold-line);border-radius:99px;padding:3px 11px;font:inherit;font-size:11px;color:var(--text-2);font-weight:700;cursor:pointer}',
    '.pkt-preset button:hover{color:var(--gold-a);border-color:var(--gold-line-hi)}',
    '.pkt-out{font-size:12px;color:var(--text-2);line-height:1.6;margin-top:6px}',
    '.pkt-out b{color:var(--text)}',
    '.pkt-out code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:var(--gold-a);background:rgba(242,176,53,.1);border-radius:6px;padding:1px 6px}',
    '.pkt-bad{color:' + LOSS + ';font-weight:700}',
    '.pkt-empty{color:var(--text-3);font-size:13px;padding:10px 0}',
    '.pkt-reg{font-size:9.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-3);font-weight:800;border:1px solid var(--gold-line);border-radius:6px;padding:1px 6px;margin-left:6px;white-space:nowrap}',
    /* the Peak-time overview's own row of tiles. This file's prefix, this file's rules: the blocks
       above it bring their own .ov- styling with them from the file they live in. */
    '.pkt-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:10px;margin:12px 0 8px}',
    '.pkt-kpi{background:var(--panel-2);border:1px solid var(--gold-line);border-radius:12px;padding:10px 12px}',
    '.pkt-kpi.click{cursor:pointer}',
    '.pkt-kpi.click:hover{border-color:var(--gold-line-hi)}',
    '.pkt-kpi .k{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800}',
    '.pkt-kpi .v{font-size:20px;font-weight:800;font-variant-numeric:tabular-nums;margin-top:2px;color:var(--text)}',
    '.pkt-kpi .v.gold{color:var(--gold-a)}',
    '.pkt-kpi .d{font-size:11.5px;color:var(--text-2);margin-top:3px;line-height:1.5}',
    '.pkt-asof{margin-top:7px;font-size:10px;letter-spacing:.05em;text-transform:uppercase;color:var(--text-3);font-weight:800}',
    '.pkt-badge{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;font-size:10px;font-weight:800;border:1px solid var(--gold-line);color:var(--text-3)}',
    '.pkt-badge.amber{color:var(--gold-a);border-color:rgba(242,176,53,.5)}',
    '.pkt-badge.red{color:' + LOSS + ';border-color:rgba(224,86,63,.55)}',
    '.pkt-recon{font-size:12px;color:var(--text-2);margin:2px 0 10px;line-height:1.55}',
    '.pkt-recon.bad{color:' + LOSS + ';font-weight:700}',
    '.pkt-row{padding:7px 0;border-bottom:1px solid rgba(255,255,255,.05)}',
    /* ── the 24-hour pattern (owner's brief, 31 Oct, §3). This file's own prefix throughout. ── */
    '.pkt-sched{display:flex;gap:18px;flex-wrap:wrap;align-items:flex-start;padding:2px 0 2px}',
    '.pkt-schedb{flex:0 1 430px;min-width:290px}',
    '.pkt-dayk{font-size:9.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--text-3);font-weight:800;margin:0 0 4px}',
    '.pkt-strip{display:grid;grid-template-columns:repeat(24,1fr);gap:2px}',
    '.pkt-strip .c{height:17px;border-radius:3px;background:rgba(255,255,255,.07);border:1px solid transparent;padding:0;font:inherit;cursor:pointer}',
    '.pkt-strip .c.on{background:var(--gold-b)}',
    '.pkt-strip .c.dead{background:rgba(224,86,63,.45);border-color:rgba(224,86,63,.65)}',
    '.pkt-strip .c.held{background:rgba(255,255,255,.3)}',
    '.pkt-strip .c.now{border-color:var(--text);border-width:2px}',
    '.pkt-strip .c.pick{outline:2px solid var(--gold-a);outline-offset:1px}',
    '.pkt-strip .l{font-size:8.5px;color:var(--text-3);text-align:center;font-variant-numeric:tabular-nums;line-height:1.5}',
    '.pkt-legend{display:flex;gap:9px;flex-wrap:wrap;margin-top:5px;font-size:10px;color:var(--text-3);font-weight:700}',
    '.pkt-legend i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:3px;vertical-align:-1px}',
    '.pkt-legend i.on{background:var(--gold-b)}.pkt-legend i.off{background:rgba(255,255,255,.07)}',
    '.pkt-legend i.dead{background:rgba(224,86,63,.45)}.pkt-legend i.held{background:rgba(255,255,255,.3)}',
    '.pkt-pick{margin-top:5px;font-size:11px;color:var(--text);line-height:1.5;border-left:2px solid var(--gold-b);padding-left:7px}',
    '.pkt-hold{display:flex;gap:5px;flex-wrap:wrap;margin-top:6px}',
    '.pkt-hold button{background:var(--panel);border:1px solid var(--gold-line);border-radius:99px;padding:3px 11px;font:inherit;font-size:11px;color:var(--text-2);font-weight:700;cursor:pointer;white-space:nowrap}',
    '.pkt-hold button.on{color:var(--gold-ink);background:var(--gold-b);border-color:var(--gold-b);font-weight:800}',
    '.pkt-hold button[disabled]{opacity:.5;cursor:default}',
    '.pkt-link{background:transparent;border:0;padding:0;font:inherit;font-size:11px;font-weight:800;color:var(--gold-a);cursor:pointer;text-decoration:underline;text-underline-offset:2px}',
    '.pkt-data{margin-top:8px;border:1px solid var(--gold-line);border-radius:12px;padding:10px 12px;background:var(--panel-2)}',
    '.pkt-data h5{margin:0 0 6px;font-size:12px;font-weight:800;color:var(--text)}',
    '.pkt-htbl{width:100%;border-collapse:collapse;font-size:11px;font-variant-numeric:tabular-nums}',
    '.pkt-htbl th{text-align:left;font-size:9.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--text-3);font-weight:800;padding:4px 6px;border-bottom:1px solid var(--gold-line);white-space:nowrap}',
    '.pkt-htbl td{padding:4px 6px;border-bottom:1px solid rgba(255,255,255,.05);color:var(--text-2)}',
    '.pkt-htbl td.hr{color:var(--text);font-weight:700;white-space:nowrap}',
    '.pkt-htbl tr.nowrow td{background:rgba(242,176,53,.08)}',
    '.pkt-htbl th.r,.pkt-htbl td.r{text-align:right;white-space:nowrap}',
    /* the listing's own By period table, at the top of its details block (2 Nov) */
    '.pkt-per{border:1px solid var(--gold-line);border-radius:12px;padding:9px 11px;margin:0 0 9px;background:var(--panel-2)}',
    '.pkt-perhead{display:flex;gap:10px;flex-wrap:wrap;align-items:baseline;justify-content:space-between;margin:0 0 6px}',
    '.pkt-open{font-size:10.5px;font-weight:800;color:var(--gold-a);text-decoration:underline;text-underline-offset:2px;white-space:nowrap}',
    '.pkt-moving{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:6px;font-size:9.5px;letter-spacing:.05em;text-transform:uppercase;font-weight:800;color:var(--gold-a);border:1px solid rgba(242,176,53,.4);white-space:nowrap}',
    /* the two blocks a reader opens the details for, side by side: what the listing earns, and where
       it is running (2 Nov). They wrap under one another on a narrow screen rather than squeezing. */
    '.pkt-perwrap{display:flex;gap:9px;align-items:stretch;flex-wrap:wrap;margin:0 0 9px}',
    '.pkt-perwrap>.pkt-per{flex:1 1 560px;margin:0;min-width:0}',
    '.pkt-now{flex:1 1 250px;min-width:0;border:1px solid var(--gold-line);border-radius:12px;padding:9px 11px;background:var(--panel-2)}',
    '.pkt-nowl{list-style:none;padding:0;margin:0}',
    '.pkt-nowl li{padding:5px 0;border-top:1px solid rgba(255,255,255,.05)}.pkt-nowl li:first-child{border-top:0}',
    '.pkt-sub2{background:rgba(255,255,255,.015)}'
  ].join(''));

  /* adtSlot in the engine: 0 night 00-06, 1 morning 06-12, 2 afternoon 12-17, 3 evening 17-24, UK hours */
  var SLOT_NAMES = ['night', 'morning', 'afternoon', 'evening'];
  var SLOT_HOURS = ['00:00 to 06:00', '06:00 to 12:00', '12:00 to 17:00', '17:00 to midnight'];

  function num(n) { return n == null || n === '' || isNaN(Number(n)) ? null : Number(n); }
  function gbp(n) { var v = num(n); if (v == null) return '—'; return (v < 0 ? '−£' : '£') + Math.abs(v).toFixed(2); }
  function cnt(n) { var v = num(n); return v == null ? '—' : Math.round(v).toLocaleString('en-GB'); }
  function n0(n) { var v = num(n); return v == null ? 0 : v; }
  function plural(n, one, many) { return Math.round(n0(n)) === 1 ? one : many; }
  /* A SHARE IS A FRACTION on every field that carries one: rules.share is 0.5 and peak_share is 0.71.
     The engine also sends the whole number beside the row's own share, as peak_share_pct, and that is
     the one to print where it is there, so the percentage on the page and the percentage inside the
     sentence beside it can never be worked out two different ways and disagree. */
  function shareTxt(n) {
    var v = num(n); if (v == null) return '—';
    return Math.round(v * 100) + '%';
  }
  function shareOf(r) {
    var pct = num(r && r.peak_share_pct);
    return pct == null ? shareTxt(r && r.peak_share) : Math.round(pct) + '%';
  }
  /* the explainer hook. Only these labels have a pattern of their own in the register map. */
  function reg(label, shown) {
    return '<span class="pkt-reg" data-adtreg="' + esc(label) + '" title="how is this worked out">' + esc(shown || label) + '</span>';
  }
  function slotName(r) {
    var n = String((r && r.peak_slot_name) || '').trim();
    if (n) return n;
    var s = num(r && r.peak_slot);
    return s != null && SLOT_NAMES[s] ? SLOT_NAMES[s] : 'one part of the day';
  }
  function slotHours(r) {
    var bands = (r && r.run) || [];
    if (bands.length) {
      var t = adtHourBandText({ run: bands, avoid: (r && r.avoid) || [] });
      if (t && t.run) return t.run;
    }
    var s = num(r && r.peak_slot);
    return s != null && SLOT_HOURS[s] ? SLOT_HOURS[s] : '';
  }
  function liveTag(v) {
    if (v == null) return '<span class="pkt-sm2">not known</span>';
    return '<span class="pkt-tag ' + (v ? 'live' : 'off') + '">' + (v ? 'live now' : 'not live') + '</span>';
  }
  function campCell(r) {
    var name = String((r && (r.campaign_name || r.campaign_id)) || '');
    if (!name) return '<span class="pkt-sm2">no campaign recorded</span>';
    return adtCampaignLink(r.campaign_id, name);
  }
  function whenTxt(at) {
    var s = String(at == null ? '' : at);
    if (!s) return '';
    var d = new Date(s.replace(' ', 'T') + (/[Zz]|[+-]\d\d:?\d\d$/.test(s) ? '' : 'Z'));
    if (isNaN(d.getTime())) return s.slice(0, 16);
    try {
      return d.toLocaleDateString('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short' }) + ' ' +
        d.toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return s.slice(0, 16); }
  }

  /* ── THE HOURS. Picked from dropdowns, never typed, and the page shows the exact text it sends.
     hh(n) is the two-digit hour the engine's parser reads; a range whose end is at or before its
     start runs past midnight and is said so in words, which is the one case a reader gets wrong. ── */
  function hh(n) { n = Math.max(0, Math.min(23, Math.round(Number(n) || 0))); return (n < 10 ? '0' : '') + n; }
  function clock(n) { return hh(n) + ':00'; }
  /* the END of a stretch, which the engine writes as the hour the ad stops and so may be 24. hh()
     clamps to 23, which would print a window running to midnight as one ending an hour early. */
  function clockTo(n) { var v = Math.round(Number(n) || 0); return v >= 24 ? 'midnight' : clock(v); }
  function rangesText(ranges) {
    return (ranges || []).filter(function (r) { return r && r.from != null && r.to != null; })
      .map(function (r) { return hh(r.from) + '-' + hh(r.to); }).join(',');
  }
  function rangesWords(ranges) {
    var list = (ranges || []).filter(function (r) { return r && r.from != null && r.to != null; });
    if (!list.length) return '';
    return list.map(function (r) {
      var over = Number(r.to) <= Number(r.from);
      return 'on at ' + clock(r.from) + ', off at ' + clock(r.to) + (over ? ' the next morning' : '');
    }).join('; ');
  }
  var PK_SLOTS = 5;
  /* a pick in a slot that was not in use brings that slot alive: the other end four hours away */
  function pkSlotPick(n, side, v) {
    if (v === '' || v == null) return;
    var val = Number(v);
    if (PK.ranges[n]) { PK.ranges[n][side] = val; return; }
    while (PK.ranges.length < n) PK.ranges.push({ from: 9, to: 13 });
    PK.ranges.push(side === 'from' ? { from: val, to: (val + 4) % 24 } : { from: (val + 20) % 24, to: val });
  }
  function rangesBad(ranges) {
    var list = (ranges || []).filter(function (r) { return r && r.from != null && r.to != null; });
    if (!list.length) return 'Pick at least one range, or leave the hours out altogether.';
    for (var i = 0; i < list.length; i++) {
      if (Number(list[i].from) === Number(list[i].to)) return 'A range cannot start and end on the same hour.';
    }
    return '';
  }
  /* the engine sends hours_parsed for a row it understood; where it did not, the row says so rather
     than showing the text as though it were in force */
  function parsedRanges(r) {
    var p = r && r.hours_parsed;
    if (!Array.isArray(p)) return null;
    return p.map(function (x) { return Array.isArray(x) && x.length >= 2 ? { from: Number(x[0]), to: Number(x[1]) } : null; })
      .filter(Boolean);
  }
  function hourOptions(sel) {
    var out = '';
    for (var i = 0; i < 24; i++) out += '<option value="' + i + '"' + (Number(sel) === i ? ' selected' : '') + '>' + clock(i) + '</option>';
    return out;
  }
  /* the four parts of the day the rest of the tool already talks in, offered as a starting point */
  var PRESETS = [
    ['Evening', [{ from: 17, to: 22 }]],
    ['Afternoon', [{ from: 12, to: 17 }]],
    ['Morning', [{ from: 9, to: 13 }]],
    ['Late evening into the night', [{ from: 22, to: 2 }]],
    ['Lunch and evening', [{ from: 11, to: 14 }, { from: 18, to: 22 }]]
  ];

  var PK_ICON = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/><path d="M4 4l2 2M20 4l-2 2"/>';
  function pkRender(title, sub) {
    /* the account chips come first and drive BOTH halves of the page. Then the Peak-time overview,
       then the page as it was. */
    return '<div class="pkt-wrap">' +
      adtHgroup(title, sub, 'pktFresh') +
      '<div id="pktAcct" class="pkt-chips"></div>' +
      pkoHead() +
      '<div id="pkoHero"><div class="pkt-empty">Loading…</div></div>' +
      '<div id="pktTiles"></div>' +
      '<div id="pkoToday"><div class="pkt-empty">Loading…</div></div>' +
      '<div id="pkoExtra"></div>' +
      '<div id="pktBody"><div class="pkt-empty">Loading…</div></div></div>';
  }
  VIEWS.adtoolPeak = {
    label: 'Peak time listings',
    /* NOT hidden. Every other advertising-tool page is hidden here and lives only in the /ads/
       portal, but the owner asked for this one "on portal" as well, so it is carried by both builds
       and appears in both sidebars. */
    /* 27 Nov (owner): "remove Peak time listings first shown on the top" — hidden from the sidebar;
       the three band pages carry the list now, and this route still answers a copied link */
    /* 11 Dec (owner): RETIRED. Everything it did is on the Morning, Evening and All day pages (the
       hold, new hours, the campaign, the suggestions, the both-peaks rows), so the page is gone and
       an old link to it lands on Morning Peak time. */
    hidden: true, order: 93, roles: ROLES,
    icon: PK_ICON,
    render: function () { return '<div class="hgroup enter d1"><h1>Peak time listings</h1><span class="sub">This page has been folded into Morning, Evening and All day Peak Time. Opening Morning Peak time…</span></div>'; },
    init: function () { setTimeout(function () { location.hash = 'adtoolPeakMorning'; }, 0); }
  };
  Object.keys(PK_BANDS).forEach(function (b) {
    var B = PK_BANDS[b];
    VIEWS[B.key] = {
      label: B.label, hidden: false, order: B.order, roles: ROLES, icon: PK_ICON,
      render: function () { PK.band = b; return pkRender(B.label, B.sub); },
      init: function () { pkInit(b); }
    };
  });
  function pkInit(band) {
      PK.band = band || ''; PK.nocamp = null; PK.nocampErr = ''; PK.view = '';
      PK.data = null; PK.edit = null; PK.ranges = PK.band && PK_BANDS[PK.band] ? PK_BANDS[PK.band].ranges.slice() : [{ from: 17, to: 22 }];
      PK.item = ''; PK.note = ''; PK.pick = ''; PK.pickName = '';
      PK.camps = null; PK.campFor = ''; PK.campNote = ''; PK.campErr = ''; PK.campBusy = false;
      PK.cell = ''; PK.dataFor = ''; PK.holdBy = {}; PK.holdBusy = '';
      /* #adtoolPeak?tab=manual opens on the hand-kept list, so a link can point at either tab and a
         second tab of the browser keeps its own. A band page has the hand-kept list and nothing else. */
      var q = (window.adtRoute ? (adtRoute().query || {}) : {}).tab;
      if (q === 'manual' || q === 'suggested') PK.tab = q;
      if (PK.band) PK.tab = 'manual';
      acctChips();
      load(false).catch(function () {});
      if (PK.band === 'morning') loadNoCamp();
      /* the Peak-time overview. Its own remembered window, under its own page key, so changing it
         here does not move the Overview's and the other way round. */
      PK.pkoPlan = null; PK.pkoCmd = null; PK.pkoList = '';
      PK.pkoPeriod = adtPeriodBar('pkoBar', { page: 'adtoolPeakOverview', def: 'd30', onChange: function (v) { PK.pkoPeriod = v; loadPkoPlan(false).catch(function () {}); } });
      loadPkoPlan(false).catch(function () {});
      loadPkoCmd(false).catch(function () {});
      /* today moves every 5 minutes. adtPoll skips hidden tabs and stops for good on an 'auth'
         refusal, which is the session-expiry law every live page in this portal follows. */
      adtPoll('pkoToday', 300000, function () { return loadPkoCmd(true); });
  }

  /* 27 Nov (owner): "all new listings not in any campaign will be selected for the morning peak time"
     — the Morning page reads them from Where each listing advertises' own state (in no campaign) and
     offers each one a one-click add at the morning hours. Nothing is added by itself: a listing with
     no campaign has no ad for the hours to switch yet, so the team puts it on the list and into a
     campaign knowingly. */
  function loadNoCamp() {
    var p = { state: 'none' }; if (PK.account) p.account = PK.account;
    return api('adtoolItemCampaigns', p).then(function (D) {
      PK.nocamp = ((D && D.items) || []).filter(function (r) { return r && typeof r === 'object'; }); PK.nocampErr = '';
      if ($('pktBody')) draw();
    }).catch(function (e) { PK.nocamp = []; PK.nocampErr = (e && e.message) || 'could not be read'; if ($('pktBody')) draw(); });
  }
  function noCampPanel() {
    var B = PK_BANDS.morning;
    var h = '<div class="pkt-panel"><h3>New listings in no campaign \u00b7 picked for the morning peak</h3>' +
      '<div class="pkt-sub">Every active listing that is in no campaign at all, from Where each listing advertises. ' +
      'Each one can be put on the list at ' + esc(B.hours) + ' with one click; it starts switching once it has a pay-per-click ad in a running campaign.</div>';
    if (PK.nocamp == null) return h + '<div class="pkt-empty">Reading the listings in no campaign\u2026</div></div>';
    if (PK.nocampErr) return h + '<div class="pkt-empty">' + esc(PK.nocampErr) + '</div></div>';
    var on = {}; manualAll().forEach(function (r) { on[String(r.item_id)] = 1; });
    blacklistRows().forEach(function (r) { on[String(r.item_id)] = 1; });
    var rows = PK.nocamp.filter(function (r) { return !on[String(r.item_id)]; });
    if (!rows.length) return h + '<div class="pkt-empty">Every listing in no campaign is already on the list' + (PK.account ? ' for ' + esc(PK.account) : '') + '.</div></div>';
    h += '<div class="pkt-sub2">' + cnt(rows.length) + ' ' + plural(rows.length, 'listing', 'listings') + ' not yet on the list' + (PK.account ? ' \u00b7 ' + esc(PK.account) : '') + '</div>';
    h += '<div class="pkt-scroll"><table class="pkt-tbl"><thead><tr><th>Listing</th><th class="r">Price</th><th class="r">Sold 30 d</th><th class="r">Spend 7 d</th><th></th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>' + adtProductCell(r) + '</td><td class="r">' + gbp(r.price) + '</td><td class="r">' + cnt(r.sold_30d) + '</td><td class="r">' + gbp(r.spend_7d) + '</td>' +
          '<td><button class="pkt-btn" data-pkaddband="' + esc(String(r.item_id)) + '" title="put this listing on the list at ' + esc(B.hours) + '">Add at ' + esc(B.hours) + '</button></td></tr>';
      }).join('') + '</tbody></table></div>';
    return h + '</div>';
  }
  /* 27 Nov (owner): the All day page's list — every advertised listing that is not on the peak list */
  function allDayPanel() {
    var D = PK.data || {}, all = (D.all_day || []).filter(function (r) { return r && typeof r === 'object'; });
    var minU = num(D.all_day_best_units) == null ? 50 : num(D.all_day_best_units);
    var best = all.filter(function (r) { return r.best; });
    var rows = PK.allMode === 'best' ? best : all;
    var h = '<div class="pkt-panel"><h3>Advertised all day \u00b7 not on the peak list</h3>' +
      '<div class="pkt-sub">Every listing with a live ad right now that nobody has put on the peak list, so nothing switches it and its ad runs all day. ' +
      '<b>The best performing ones</b> \u2014 ' + cnt(minU) + ' or more units sold through a cost-per-click campaign, with a CPC ad still live \u2014 come first and are what this page shows by default. Add one to the list to give it hours.</div>';
    if (!PK.data) return h + '<div class="pkt-empty">Loading\u2026</div></div>';
    h += '<div class="pkt-chips" style="margin:0 0 10px">' +
      '<button class="pkt-chip' + (PK.allMode === 'best' ? ' on' : '') + '" data-pkall="best">Best performing \u00b7 ' + cnt(minU) + '+ sold in CPC<span class="n" style="margin-left:6px">' + cnt(best.length) + '</span></button>' +
      '<button class="pkt-chip' + (PK.allMode === 'all' ? ' on' : '') + '" data-pkall="all">Every all-day listing<span class="n" style="margin-left:6px">' + cnt(all.length) + '</span></button></div>';
    if (!all.length) return h + '<div class="pkt-empty">Every advertised listing' + (PK.account ? ' on ' + esc(PK.account) : '') + ' is on the peak list.</div></div>';
    if (!rows.length) return h + '<div class="pkt-empty">No all-day listing has sold ' + cnt(minU) + ' or more units through a live cost-per-click campaign' + (PK.account ? ' on ' + esc(PK.account) : '') + '.</div></div>';
    var tot = num(D.all_day_total);
    h += '<div class="pkt-sub2">' + cnt(rows.length) + (PK.allMode === 'all' && tot != null && tot > rows.length ? ' of ' + cnt(tot) : '') + ' ' + plural(rows.length, 'listing', 'listings') + (PK.account ? ' \u00b7 ' + esc(PK.account) : ' \u00b7 all accounts') + '</div>';
    h += '<div class="pkt-scroll"><table class="pkt-tbl"><thead><tr><th>Listing</th><th>Campaign</th><th class="r">Sold via CPC</th><th class="r">Spend 7 d</th><th class="r">Units 28 d</th><th></th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr' + (r.best ? ' class="pkt-best"' : '') + '><td>' + adtProductCell(r) + (r.best ? '<div style="margin-top:4px"><span class="pkt-mark" title="' + esc(cnt(r.cpc_units) + ' units sold through a cost-per-click campaign, CPC ad live') + '">best performing</span></div>' : '') + '</td>' +
          '<td>' + (r.campaign_name ? esc(String(r.campaign_name)) + (num(r.campaigns) > 1 ? ' <span class="pkt-sm">+ ' + cnt(r.campaigns - 1) + ' more</span>' : '') : '<span class="pkt-sm">\u2014</span>') + '</td>' +
          '<td class="r"' + (r.best ? ' style="font-weight:800;color:var(--ok)"' : '') + '>' + cnt(r.cpc_units) + (r.cpc_live ? '' : ' <span class="pkt-sm" title="no cost-per-click ad live now">no CPC live</span>') + '</td>' +
          '<td class="r">' + gbp(r.spend_7d) + '</td><td class="r">' + cnt(r.units_28d) + '</td>' +
          '<td><button class="pkt-btn" data-pkadd="' + esc(String(r.item_id)) + '" title="put this listing on the peak list; the hours are picked on the list">Add to the list</button></td></tr>';
      }).join('') + '</tbody></table></div>';
    return h + '</div>';
  }

  function load(quiet) {
    var pay = {}; if (PK.account) pay.account = PK.account; if (PK.band === 'allday') pay.band = 'allday';
    return api('adtoolPeak', pay).then(function (D) {
      PK.data = D || {};
      if (!$('pktBody')) return;
      acctChips();
      draw();
      adtFreshShow('pktFresh', PK.data.fresh);
    }).catch(function (e) {
      if (!quiet && $('pktBody')) {
        $('pktBody').innerHTML = '<div class="pkt-panel"><h3>Not available</h3><div class="pkt-sub">' +
          esc((e && e.message) || 'This page could not load.') + '</div></div>';
      }
      throw e;
    });
  }

  function suggested() { return ((PK.data && PK.data.suggested) || []).filter(function (r) { return r && typeof r === 'object'; }); }
  function manualAll() { return ((PK.data && PK.data.manual) || []).filter(function (r) { return r && typeof r === 'object'; }); }
  function manual() {
    var all = manualAll();
    if (PK.band === 'morning' || PK.band === 'evening') { return all.filter(function (r) { return pkHomeBand(r.hours) === PK.band; }); }
    return all;
  }

  function accountNames() {
    var A = ((PK.data && PK.data.accounts) || []).map(function (a) { return typeof a === 'string' ? a : (a && a.account); }).filter(Boolean);
    if (!A.length) {
      var seen = {};
      suggested().concat(manual()).forEach(function (r) { if (r.account && !seen[r.account]) { seen[r.account] = 1; A.push(r.account); } });
      A.sort();
    }
    return A;
  }
  function acctChips() {
    var el = $('pktAcct'); if (!el) return;
    el.innerHTML = '<button class="pkt-chip' + (PK.account ? '' : ' on') + '" data-pka="">All accounts</button>' +
      accountNames().map(function (a) {
        return '<button class="pkt-chip' + (PK.account === a ? ' on' : '') + '" data-pka="' + esc(a) + '">' + esc(a) + '</button>';
      }).join('');
    var bs = el.querySelectorAll('[data-pka]');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function () {
      PK.account = this.getAttribute('data-pka') || '';
      PK.edit = null; PK.campEdit = null;
      PK.pkoList = '';
      acctChips();
      load(false).catch(function () {});
      /* ONE chip for the whole page: both halves are re-asked, so the section and the lists under it
         can never be answering for different accounts. */
      loadPkoPlan(false).catch(function () {});
      loadPkoCmd(false).catch(function () {});
    };
  }

  /* ── which accounts the system may actually send on ───────────────────────────────────────── */
  function liveSwitchOf(r) {
    if (r && r.live_switch_on != null) return !!r.live_switch_on;
    return null;
  }
  /* `live_switches` is adtoolPeak's own read of portal_config adtool_apply_live_<account>, for the
     whole fleet and not only the accounts on the list below, and `accounts_live` is the same thing
     as a list of the ones that are on. Where either is present the page may speak for the fleet,
     and an account the engine names but the map does not carry has no switch row at all, which is
     off. With neither, all the page has is the `live_switch_on` carried by the rows in front of it,
     and it may only speak for the accounts on this list — which is what `fleet` is for. */
  function switchMap() {
    var map = {}, D = PK.data || {}, fleet = false;
    var sent = D.live_switches || D.live_switch_by_account || null;
    if (sent && typeof sent === 'object' && !Array.isArray(sent)) {
      fleet = true;
      Object.keys(sent).forEach(function (a) { map[a] = !!sent[a]; });
    } else if (Array.isArray(sent)) {
      fleet = true;
      sent.forEach(function (x) { if (x && x.account) map[String(x.account)] = !!(x.live_switch_on != null ? x.live_switch_on : x.on); });
    }
    if (Array.isArray(D.accounts_live)) {
      fleet = true;
      D.accounts_live.forEach(function (a) { if (a) map[String(a)] = true; });
    }
    if (fleet) {
      accountNames().forEach(function (a) { if (map[a] === undefined) map[a] = false; });
    }
    manual().forEach(function (r) {
      var v = liveSwitchOf(r);
      if (v != null && r.account) map[String(r.account)] = v;
    });
    return { map: map, fleet: fleet };
  }
  function switchOf(a) { return switchMap().map[String(a)]; }
  function switchWords() {
    var M = switchMap(), map = M.map, names = Object.keys(map);
    if (!names.length) return null;
    var on = names.filter(function (a) { return map[a]; });
    return { names: names, on: on, off: names.filter(function (a) { return !map[a]; }), fleet: M.fleet };
  }

  /* ── the banner, and the live thresholds ──────────────────────────────────────────────────── */
  /* the ceiling and how often it runs come from the answer, never from this file: a number typed
     here would go on being printed after somebody changed it */
  function capWords() {
    var C = (PK.data && PK.data.switch_caps) || null;
    if (!C || typeof C !== 'object') return '';
    var n = num(C.per_account_per_day), runs = String(C.runs == null ? '' : C.runs).trim();
    if (n == null && !runs) return '';
    return ' It is checked ' + esc(runs || 'on a timer') +
      (n == null ? '.' : ', and an account is held to <b>' + cnt(n) + '</b> ' + plural(n, 'switch', 'switches') + ' a day; past that the change waits for tomorrow.');
  }
  function banner() {
    var s = switchWords();
    var allOff = s && !s.on.length;
    return '<div class="pkt-banner' + (allOff ? ' off' : '') + '">' +
      '<b>The system switches these listings itself.</b> At the start of a listing\'s hours its ad is put back on; ' +
      'at the end it is paused. That is a change on eBay, so it only happens on an account whose live-apply switch ' +
      'is on. <b>Where that switch is off nothing is sent:</b> the change is written down as what would have been ' +
      'sent, and the row says so.' +
      /* the one sentence the brief asks for, in plain words. The hours somebody typed stay the
         envelope, so the worst a wrong pattern can do is leave an ad paused in an hour that has
         never sold: it can never put an ad into an hour nobody asked for. */
      ' <b>Inside those hours the system now reads each listing\'s own 24 hours' + reg('the 24-hour pattern', 'how') +
      '</b> and keeps the ad paused through the stretches it has never sold in, so the hours somebody typed are the ' +
      'most a listing can run and never more.' +
      (s
        ? ' ' + (s.fleet ? '' : 'For the accounts on this list, ') + (s.on.length
          ? (s.fleet ? 'Live apply is on for <b>' : 'live apply is on for <b>') + esc(s.on.join(', ')) + '</b>' + (s.off.length ? ' and off for ' + esc(s.off.join(', ')) + '.' : '.')
          : (s.fleet ? 'Live apply is off on every account, so nothing on this page reaches eBay at all.'
            : 'live apply is off on every one of them, so nothing on this page reaches eBay. The page cannot say here what the other accounts are set to.'))
        : ' Which accounts have that switch on is not in this answer, so the page cannot say here.') +
      capWords() +
      '</div>';
  }
  function rulesLine() {
    var R = (PK.data && PK.data.rules) || {};
    var share = num(R.share), minU = num(R.min_units), win = num(R.window_days);
    if (share == null && minU == null && win == null) {
      return '<div class="pkt-rules">The thresholds behind the suggestions are not in this answer, so none is shown here.</div>';
    }
    return '<div class="pkt-rules"><b>What the system suggests.</b> A listing is suggested when it is advertised now, ' +
      'has sold at least <b>' + cnt(minU) + ' ' + plural(minU, 'unit', 'units') + '</b> over the last <b>' + cnt(win) + ' ' +
      plural(win, 'day', 'days') + '</b>, and at least <b>' + shareTxt(share) + '</b> of those units land in one part of the day.</div>';
  }
  /* HOW THE PATTERN DECIDES, in the engine's own sentence. Every figure in it is read out of the
     answer: `plan_rules_text` is built by the engine from the six settings a manager can change, so
     changing one in Management changes these words too. Nothing here is typed, and a figure the
     answer does not carry says so rather than standing in for one. */
  function patternLine() {
    var D = PK.data || {}, R = D.plan_rules || null, C = D.counts || {};
    var txt = String(D.plan_rules_text == null ? '' : D.plan_rules_text).trim();
    var note = String(D.plan_note == null ? '' : D.plan_note).trim();
    var h = '<div class="pkt-rules"><b>How it decides' + reg('dead hours', 'how') + '</b> ';
    h += txt ? esc(txt) + '.' : 'The figures behind the pattern are not in this answer, so none is shown here.';
    if (R && R.plan_time) h += ' The day ahead is worked out at <b>' + esc(String(R.plan_time)) + '</b> UK, and again at each cut between two parts of the day for any listing whose shape has moved.';
    if (note) h += '<br>' + esc(note) + '.';
    /* the same rules counted over the rows in front of the reader, so the sentence above has a tally
       beside it. Each of the five is the engine's own count over this account's rows. */
    var bits = [];
    if (num(C.on_schedule) != null) bits.push('<b>' + cnt(C.on_schedule) + '</b> on a schedule');
    if (num(C.on_pattern) != null) bits.push('<b>' + cnt(C.on_pattern) + '</b> narrowed by the pattern');
    if (num(C.pattern_proposed) != null) bits.push('<b>' + cnt(C.pattern_proposed) + '</b> with dead hours put forward and not acted on');
    if (num(C.held) != null) bits.push('<b>' + cnt(C.held) + '</b> held by hand' + reg('held on or off', 'how'));
    if (num(C.not_tracking) != null) bits.push('<b>' + cnt(C.not_tracking) + '</b> no longer playing on their own pattern');
    if (bits.length) h += '<br>On the hand-kept list: ' + bits.join(' · ') + '.';
    return h + '</div>';
  }

  /* ══ THE 24-HOUR PATTERN, PER ROW (owner's brief, 31 Oct, §3) ═══════════════════════════════
     The planner writes each listing's day and this prints what it wrote. Nothing here works a
     schedule out for itself: reading four weeks of hours for every row on an open page is not a
     page, and two answers to one question is how a screen comes to disagree with the job that
     actually switches the ad. Where the planner has written nothing the row says so, which is a
     listing running on its typed hours exactly as it did before any of this existed. ══ */
  function ukHourNow() {
    try {
      var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', hour12: false }).formatToParts(new Date());
      var v = Number((p.filter(function (x) { return x.type === 'hour'; })[0] || {}).value);
      return isFinite(v) ? (v % 24) : null;
    } catch (e) { return null; }
  }
  /* the words for each source the planner can write, and the sentence behind them. 'hold' carries
     which way somebody held it, so the two holds never read as one. */
  function srcWords(s, hold) {
    var k = String(s == null ? '' : s);
    if (k === 'hold') {
      var w = String(hold || '') === 'off' ? 'held off' : 'held on';
      return [w, 'somebody has held this listing, so neither its hours nor its pattern decides anything today'];
    }
    if (k === 'pattern') return ['from its pattern', 'inside its own hours, with the hours it has never sold in switched off'];
    if (k === 'typed') return ['typed hours', 'its own hours, with nothing taken off them by the pattern'];
    if (k === 'proposal') return ['proposal: not enough days observed yet', 'today runs on the hours somebody typed, and the dead hours the pattern found are put forward for somebody to look at'];
    if (k === 'none') return ['no hours the system can read', 'there is nothing to schedule for this listing, so nothing is switched'];
    return null;
  }
  /* which class an hour's cell wears. The reason the planner wrote beside the hour is what decides
     it, so a cell can never disagree with the line under the strip. */
  function cellKind(state, reason) {
    var r = String(reason == null ? '' : reason);
    if (r.indexOf('held ') === 0) return 'held';
    if (r.indexOf('dead window') === 0) return 'dead';
    return String(state) === 'ON' ? 'on' : '';
  }
  var CELL_WORDS = { on: 'the ad runs', dead: 'the ad is paused: a dead hour', held: 'held by hand', '': 'the ad is paused' };
  function hourStrip(id, sch, label) {
    if (!sch || !Array.isArray(sch.states) || sch.states.length !== 24) {
      return '<div class="pkt-schedb"><div class="pkt-dayk">' + esc(label) + '</div>' +
        '<div class="pkt-sm2">The system has written no schedule for this day, so this listing runs on the hours somebody typed for it.</div></div>';
    }
    var reasons = Array.isArray(sch.reasons) ? sch.reasons : [];
    var day = String(sch.day || '');
    var nowH = day && day === adtUkDay() ? ukHourNow() : null;
    var i, h = '<div class="pkt-schedb"><div class="pkt-dayk">' + esc(label) + (day ? ' · ' + esc(day) : '') + '</div><div class="pkt-strip">';
    for (i = 0; i < 24; i++) {
      var kind = cellKind(sch.states[i], reasons[i]);
      var why = String(reasons[i] == null ? '' : reasons[i]);
      h += '<button type="button" class="c ' + kind + (nowH === i ? ' now' : '') +
        (PK.cell === id + '|' + day + '|' + i ? ' pick' : '') + '" data-pkcell="' + esc(id + '|' + day + '|' + i) + '"' +
        ' title="' + esc(clock(i) + ' UK · ' + CELL_WORDS[kind] + (why ? ' · ' + why : '')) + '"' +
        ' aria-label="' + esc(clock(i) + ' ' + CELL_WORDS[kind]) + '"></button>';
    }
    for (i = 0; i < 24; i++) h += '<div class="l">' + (i % 6 === 0 ? i : '') + '</div>';
    h += '</div>';
    h += '<div class="pkt-legend"><span><i class="on"></i>runs</span><span><i class="off"></i>paused</span>' +
      '<span><i class="dead"></i>dead hour</span><span><i class="held"></i>held</span>' +
      (nowH == null ? '' : '<span>the hour outlined is the one running now</span>') + '</div>';
    /* the clicked hour's reason, kept on the page. A tooltip cannot be read on a touch screen and
       cannot be copied into a message to whoever keeps the list. */
    var key = String(PK.cell || ''), parts = key.split('|');
    if (parts.length === 3 && parts[0] === id && parts[1] === day) {
      var n = Number(parts[2]);
      if (isFinite(n) && n >= 0 && n <= 23) {
        h += '<div class="pkt-pick"><b>' + esc(clock(n)) + ' to ' + esc(clockTo(n + 1)) + ' UK</b> · ' +
          esc(CELL_WORDS[cellKind(sch.states[n], reasons[n])]) +
          (reasons[n] ? '<br>' + esc(String(reasons[n])) : '') + '</div>';
      }
    }
    return h + '</div>';
  }
  /* WHO SET A HOLD. The list read does not carry it, so a name is shown only where this page watched
     the hold being set: the write's own answer names who did it. Anything else would be a guess. */
  function holdByLine(id, hold) {
    if (hold !== 'on' && hold !== 'off') return '';
    var b = PK.holdBy[String(id)];
    if (!b || !b.by) return '<div class="pkt-sm2">Who set this hold is not in this answer.</div>';
    return '<div class="pkt-sm2">Held ' + esc(hold) + ' by <b>' + esc(String(b.by)) + '</b>' + (b.at ? ' · ' + esc(whenTxt(b.at)) : '') + '</div>';
  }
  function holdControl(r) {
    var id = String(r.item_id || '');
    var hold = String(r.hold == null ? '' : r.hold);
    if (!hold) {
      return '<div class="pkt-sm2">This answer does not say whether anybody is holding this listing, so the hold cannot be set from here.</div>';
    }
    var busy = PK.holdBusy === id;
    var opts = [['auto', 'Automatic'], ['on', 'Hold on'], ['off', 'Hold off']];
    return '<div class="pkt-dayk">Hold' + reg('held on or off', 'how') + '</div>' +
      '<div class="pkt-hold">' + opts.map(function (o) {
        return '<button type="button" class="' + (hold === o[0] ? 'on' : '') + '" data-pkhold="' + esc(id + '|' + o[0]) + '"' +
          (busy || hold === o[0] ? ' disabled' : '') + '>' + esc(o[1]) + '</button>';
      }).join('') + '</div>' +
      '<div class="pkt-sm2">Automatic leaves the day to the schedule. A hold keeps the ad running, or paused, all day whatever the hours and the pattern say.' +
      (Number(r.auto) ? '' : ' This listing is not set to switch itself, so a hold is written down and nothing switches it.') + '</div>' +
      holdByLine(id, hold);
  }
  /* THE READINGS BEHIND THE DECISION, asked for one listing when the panel is opened (31 Oct, §3's
     last open item). adtoolPeakProfile hands back what the evidence probe hands back for one
     listing, out of the same assembling function, so this panel and that probe cannot show
     different hours for one listing. It reads and it decides nothing. */
  function loadProfile(id) {
    var key = String(id || '');
    if (!key || PK.prof[key] || PK.profBusy === key) return;
    PK.profBusy = key;
    var done = function () { if (PK.profBusy === key) PK.profBusy = ''; if (PK.dataFor === key) draw(); };
    api('adtoolPeakProfile', { item_id: key, days: 3 }).then(function (D) {
      PK.prof[key] = D || {}; delete PK.profErr[key]; done();
    })['catch'](function (e) {
      PK.profErr[key] = (e && e.message) || 'the hours behind this could not be read';
      done();
    });
  }
  /* the four parts of the day, the SAME 24 readings added up: it is the hours above grouped, and
     the heading says so, rather than a second figure from a second source. */
  var PROF_SLOTS = [['Night', 0, 6], ['Morning', 6, 12], ['Afternoon', 12, 17], ['Evening', 17, 24]];
  function profSlotRow(hours) {
    if (!Array.isArray(hours) || hours.length !== 24) return '';
    var cells = PROF_SLOTS.map(function (s) {
      var sp = 0, cl = 0, or_ = 0, un = 0, i;
      for (i = s[1]; i < s[2]; i++) {
        var h = hours[i] || {};
        sp += num(h.spend_raw) || 0; cl += num(h.clicks_raw) || 0;
        or_ += num(h.orders_raw) || 0; un += num(h.units_raw) || 0;
      }
      return '<td><b>' + esc(s[0]) + '</b> ' + esc(hh(s[1])) + '-' + esc(s[2] >= 24 ? '24' : hh(s[2])) +
        '<div class="pkt-sm2">' + gbp(sp) + ' · ' + cnt(cl) + ' clicks · ' + cnt(or_) + ' orders, ' + cnt(un) + ' units</div></td>';
    }).join('');
    return '<table class="pkt-htbl" style="margin-top:8px"><thead><tr><th colspan="4">The same hours added into the four parts of the day</th></tr></thead>' +
      '<tbody><tr>' + cells + '</tr></tbody></table>';
  }
  /* an hour of the profile, in the words the rest of this page uses. Every figure is the REAL sum
     over the real days, not the weighted pattern: a threshold is a threshold on real money, and a
     weighted figure has counted some days twice. */
  function profRows(P, T, M, tr, mr, nowH) {
    var hours = (P && P.profile && P.profile.hours) || null;
    var dead = {};
    if (P && P.dead_hours && Array.isArray(P.dead_hours.windows)) {
      P.dead_hours.windows.forEach(function (w) {
        if (!w || w.from == null || w.to == null) return;
        for (var k = Number(w.from); k !== Number(w.to); k = (k + 1) % 24) dead[k] = 1;
      });
    }
    var h = '';
    for (var i = 0; i < 24; i++) {
      var hr = hours ? (hours[i] || {}) : null;
      var ts = T && T.states ? String(T.states[i]) : '', ms = M && M.states ? String(M.states[i]) : '';
      h += '<tr' + (nowH === i ? ' class="nowrow"' : '') + '><td class="hr">' + esc(clock(i)) + (nowH === i ? ' · now' : '') + '</td>' +
        (hours
          ? '<td>' + gbp(hr.spend_raw) + '</td><td>' + cnt(hr.clicks_raw) + '</td>' +
            '<td>' + cnt(hr.orders_raw) + (num(hr.units_raw) != null ? ' <span class="pkt-sm2">· ' + cnt(hr.units_raw) + ' units</span>' : '') + '</td>' +
            '<td>' + cnt(hr.days_observed) + (num(hr.days_with_sales) != null ? ' <span class="pkt-sm2">· sold on ' + cnt(hr.days_with_sales) + '</span>' : '') + '</td>' +
            '<td>' + (dead[i] ? '<b>dead</b>' : '<span class="pkt-sm2">no</span>') + '</td>'
          : '<td colspan="5"><span class="pkt-sm2">not read yet</span></td>') +
        '<td>' + (ts ? esc(CELL_WORDS[cellKind(ts, tr[i])]) : '<span class="pkt-sm2">no schedule</span>') + '</td>' +
        '<td>' + (tr[i] ? esc(String(tr[i])) : '<span class="pkt-sm2">not recorded</span>') + '</td>' +
        '<td>' + (ms ? esc(CELL_WORDS[cellKind(ms, mr[i])]) + (mr[i] ? ' <span class="pkt-sm2">· ' + esc(String(mr[i])) + '</span>' : '') : '<span class="pkt-sm2">no schedule yet</span>') + '</td></tr>';
    }
    return h;
  }
  /* the finished days the answer carries, each one's hours summed beside the day eBay published */
  function profDays(P) {
    var L = (P && Array.isArray(P.daily_totals)) ? P.daily_totals : null;
    if (!L || !L.length) return '';
    return '<div class="pkt-scroll" style="margin-top:8px"><table class="pkt-htbl"><thead><tr><th>Finished day</th>' +
      '<th>Its hours added up</th><th>The day eBay published</th><th>Hours with a reading</th></tr></thead><tbody>' +
      L.map(function (d) {
        var s = d.hours_sum || {}, t = d.daily_total || null;
        return '<tr><td class="hr">' + esc(String(d.day || '')) + '</td>' +
          '<td>' + gbp(s.spend) + ' · ' + cnt(s.clicks) + ' clicks · ' + cnt(s.orders) + ' orders</td>' +
          '<td>' + (t ? gbp(t.spend) + ' · ' + cnt(t.clicks) + ' clicks · ' + cnt(t.orders) + ' orders' : '<span class="pkt-sm2">eBay has published no day row for this listing</span>') + '</td>' +
          '<td>' + cnt(d.hours_with_a_reading) + ' of 24' +
          (d.spend_difference != null && Math.abs(num(d.spend_difference)) >= 0.01
            ? '<div class="pkt-sm2">' + gbp(Math.abs(num(d.spend_difference))) + ' apart on spend</div>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  /* ══ THE LISTING'S OWN BY PERIOD FIGURES (owner, 2 Nov) ═══════════════════════════════════
     "In these details of peak time listings, make a bar of product history along with the product
     details." This is Product history's By period table, drawn under the row it belongs to: the
     same columns in the same order, the same wording, and the same numbers. The engine builds the
     five windows out of the arithmetic that page uses, so nothing here adds anything up: every
     figure is printed as the answer carries it.
     Today and all time are marked as still updating, because today's ad spend is a part-day reading
     and all time has today spliced into it. A window the answer has nothing for says so, rather
     than printing noughts nobody earned. ══ */
  var PERIODS = [['today', 'Today so far'], ['yesterday', 'Yesterday'], ['d7', 'Last 7 days'], ['d30', 'Last 30 days'], ['all', 'All time']];
  /* Product history's own ROAS print, to the same two places, so one listing reads the same on both */
  function roas(v) { return v == null ? '—' : Number(v).toFixed(2) + '×'; }
  /* which rows are still moving: today, and any window the engine says today is spliced into */
  function perMoving(key, p) { return key === 'today' || !!(p && p.includes_today); }
  function perRow(key, label, p) {
    var mark = perMoving(key, p) ? ' <span class="pkt-moving">still updating</span>' : '';
    if (!p || typeof p !== 'object') {
      return '<tr><td class="hr">' + esc(label) + mark + '</td><td colspan="7"><span class="pkt-sm2">not available yet</span></td></tr>';
    }
    /* A WINDOW HOLDING A DAY EBAY'S REPORT HAS NOT LANDED FOR (owner, 11 Nov). No ad spend, no units
       from ads, no return on the spend, and no profit either, because the profit is worked out after
       the click fee and the click fee is the half that has not arrived. The engine's own sentence
       goes across the three ad columns and again in the profit column; the orders and the units are
       the order book's and are printed as ever. */
    if (p.ads_landing) {
      var lnote = String(p.landing_note || '');
      return '<tr><td class="hr">' + esc(label) + mark + '</td>' +
        '<td class="r" colspan="3"><span class="pkt-sm2">' + esc(lnote) + '</span></td>' +
        '<td class="r">' + cnt(p.orders) + '</td>' +
        '<td class="r">' + cnt(p.units) + '</td>' +
        '<td class="r"><span class="pkt-sm2">not known</span></td>' +
        '<td class="r"><span class="pkt-sm2">' + esc(lnote) + '</span></td></tr>';
    }
    /* the orders the profit could not price: the Ali cost not typed in yet, or eBay's fee not landed.
       Counted beside the figure and never folded into it, which is how the law works everywhere else. */
    var pc = n0(p.pending_cost_orders), pf = n0(p.pending_fee_orders), un = pc + pf;
    return '<tr><td class="hr">' + esc(label) + mark + '</td>' +
      '<td class="r">' + gbp(p.spend) + '</td>' +
      '<td class="r">' + cnt(p.attr_units) + '</td>' +
      '<td class="r">' + roas(num(p.roas)) + '</td>' +
      '<td class="r">' + cnt(p.orders) + '</td>' +
      '<td class="r">' + cnt(p.units) + '</td>' +
      '<td class="r">' + cnt(p.units_not_from_ads) + '</td>' +
      '<td class="r">' + adtProfitCell(p.actual_profit, 0, 0) +
      (un > 0 ? '<div class="pkt-sm2" title="' + esc(pc + ' without a cost, ' + pf + ' without fees') + '">' +
        cnt(un) + ' ' + plural(un, 'order', 'orders') + ' not costed yet</div>' : '') + '</td></tr>';
  }
  function periodsBlock(r) {
    var id = String(r.item_id || ''), P = r.periods;
    var h = '<div class="pkt-per"><div class="pkt-perhead"><span class="pkt-dayk">By period</span>' +
      (id ? '<a class="pkt-open" href="#adtoolProduct/' + esc(id) + '" target="_blank" rel="noopener"' +
        ' title="open this listing&#39;s full Product history in a new tab">the full Product history ↗</a>' : '') +
      '</div>';
    if (!P || typeof P !== 'object') {
      return h + '<div class="pkt-sm2">This answer carries no figures by period for this listing, so none is shown.</div></div>';
    }
    var any = PERIODS.filter(function (x) { return P[x[0]] && typeof P[x[0]] === 'object'; }).length;
    if (!any) {
      return h + '<div class="pkt-sm2">We hold no day and no sales for this listing yet, so there is nothing to show by period.</div></div>';
    }
    return h + '<div class="pkt-scroll"><table class="pkt-htbl"><thead><tr><th>Period</th>' +
      '<th class="r">Ad spend</th><th class="r">Units from ads</th><th class="r">ROAS</th>' +
      '<th class="r">Orders</th><th class="r">Units</th><th class="r">Units not from ads</th>' +
      '<th class="r">Profit</th></tr></thead><tbody>' +
      PERIODS.map(function (x) { return perRow(x[0], x[1], P[x[0]]); }).join('') +
      '</tbody></table></div></div>';
  }
  /* WHERE THOSE FIGURES COME FROM, said ONCE for the whole list and not under each of five hundred
     rows. The sentence is the engine's, so it cannot drift from what the engine actually read. */
  function periodsNote() {
    var t = String((PK.data && PK.data.periods_note) || '').trim();
    var bad = String((PK.data && PK.data.periods_problem) || '').trim();
    if (!t && !bad) return '';
    return '<div class="pkt-rules"><b>The figures by period under each row.</b> ' + (t ? esc(t) + '.' : '') +
      (bad ? ' <span class="pkt-bad">' + esc(bad) + '.</span>' : '') + '</div>';
  }

  /* ══ THE CAMPAIGNS THE LISTING IS IN RIGHT NOW (owner, 2 Nov) ═══════════════════════════════
     "In peak listings also show the current campaign of the item along with the product history."
     It sits BESIDE the By period table, in the same details block, because those are the pair of
     questions a reader opens that block with: what is this listing earning, and where is it
     running. The engine builds the list out of the same read the switch itself is judged on, so the
     page can never offer a campaign the switch does not see, and there is no second query behind it.
     EVERY STATUS HERE IS A READING, NOT A LIVE CHECK. The portal re-reads a campaign's ads on a
     rotation and a campaign that is not running is not re-read at all, so the date of the reading
     rides under the status on every row. Nothing is worked out here: each line is printed as the
     answer carries it. ══ */
  function fundWords(f) {
    var v = String(f == null ? '' : f).toUpperCase();
    if (v === 'COST_PER_CLICK') return 'pay-per-click';
    if (v === 'COST_PER_SALE') return 'cost per sale';
    return v ? v.toLowerCase().replace(/_/g, ' ') : 'type not recorded';
  }
  /* what the ad itself said when it was last read. An empty status is NOT a state: a pay-per-click
     ad eBay has never stamped is one eBay is serving, which is the rule the switch goes by too. */
  function adWords(c) {
    var v = String((c && c.ad_status) || '').toUpperCase();
    if (v === 'ACTIVE') return 'its ad was running';
    if (v === 'PAUSED') return 'its ad was paused';
    if (v === 'ARCHIVED') return 'its ad was archived';
    if (v) return 'its ad read ' + v.toLowerCase().replace(/_/g, ' ');
    return 'eBay has never stamped this ad, so it is being served';
  }
  function statusWords(v) {
    var t = String(v == null ? '' : v).trim();
    return t ? t.toLowerCase().replace(/_/g, ' ') : '';
  }
  function campaignsNowBlock(r) {
    var L = r && r.campaigns_now;
    var h = '<div class="pkt-now"><div class="pkt-dayk">In these campaigns now</div>';
    if (!Array.isArray(L)) {
      return h + '<div class="pkt-sm2">This answer does not say which campaigns this listing is in.</div></div>';
    }
    if (!L.length) {
      return h + '<div class="pkt-sm2">' + (r && r.live_now
        ? 'No live pay-per-click campaign holds an ad for this listing, so its hours have nothing to switch.'
        : 'This listing has no live ad at all just now, so its hours have nothing to switch.') + '</div></div>';
    }
    return h + '<ul class="pkt-nowl">' + L.map(function (c) {
      var when = whenTxt(c && c.ad_read_at), st = statusWords(c && c.campaign_status);
      return '<li>' + campCell({ campaign_id: c && c.campaign_id, campaign_name: c && c.campaign_name }) +
        (c && c.chosen ? ' <span class="pkt-tag live">its hours switch this one</span>' : '') +
        '<div class="pkt-sm2">' + esc(fundWords(c && c.funding_model)) + (st ? ' · campaign ' + esc(st) : '') + '</div>' +
        '<div class="pkt-sm2">' + esc(adWords(c)) +
        (when ? ', read ' + esc(when) + ' UK' : ', and we do not hold when that reading was taken') + '</div></li>';
    }).join('') + '</ul></div>';
  }
  /* WHAT THAT LIST COVERS, said ONCE for the whole page in the engine's own words, so it cannot
     drift from what the engine actually read. */
  function campaignsNowNote() {
    var t = String((PK.data && PK.data.campaigns_now_note) || '').trim();
    if (!t) return '';
    return '<div class="pkt-rules"><b>The campaigns under each row.</b> ' + esc(t) + '.</div>';
  }

  /* THE DATA BEHIND THE DECISION. What the planner wrote, hour by hour, for today and tomorrow, and
     the readings it stands on. Until 31 Oct the readings were not here at all: the peak list's own
     answer carries the planner's conclusion and nothing else, so the panel could only print the
     conclusion and name the gap. It now asks adtoolPeakProfile for the one listing it is open on,
     which hands back what the evidence probe hands back, out of the same assembling function. */
  function dataPanel(r, sugg) {
    var id = String(r.item_id || '');
    if (PK.dataFor !== id) return '';
    var T = r.schedule_today, M = r.schedule_tomorrow;
    var tr = Array.isArray(T && T.reasons) ? T.reasons : [], mr = Array.isArray(M && M.reasons) ? M.reasons : [];
    var nowH = T && String(T.day || '') === adtUkDay() ? ukHourNow() : null;
    var P = PK.prof[id] || null, pErr = PK.profErr[id] || '';
    var h = '<div class="pkt-data"><h5>The data behind this' + reg('the 24-hour pattern', 'how') + '</h5>';
    h += '<div class="pkt-sm2" style="margin-bottom:8px">Every hour of the day for this listing: the money that went out in it, ' +
      'the clicks, the orders and the units, on how many days we hold a reading for it and on how many of those it sold, ' +
      'beside what the planner wrote for that hour and why. ' +
      'eBay publishes no ad figures by hour: the hourly money is the portal\'s own reading of eBay\'s running total every few ' +
      'minutes, each difference booked to the hour it arrived in, and a day\'s first reading belongs to no hour of trading ' +
      'and is left out. Today is kept out of the pattern, because a part day reads as quiet in every hour the clock has not reached.</div>';
    if (pErr) h += '<div class="pkt-sm2" style="margin-bottom:8px">The hours behind this could not be read: ' + esc(pErr) + '</div>';
    else if (!P) h += '<div class="pkt-sm2" style="margin-bottom:8px">Reading the hours behind this…</div>';
    h += '<div class="pkt-scroll"><table class="pkt-htbl"><thead><tr><th>Hour, UK</th>' +
      '<th>Spend</th><th>Clicks</th><th>Sales</th><th>Days observed</th><th>Dead?</th>' +
      '<th>Today' + (T && T.day ? ' · ' + esc(String(T.day)) : '') + '</th><th>Why today</th>' +
      '<th>Tomorrow' + (M && M.day ? ' · ' + esc(String(M.day)) : '') + '</th></tr></thead><tbody>' +
      profRows(P, T, M, tr, mr, nowH) + '</tbody></table></div>';
    if (P && P.profile) h += profSlotRow(P.profile.hours);
    if (!T && !M) h += '<div class="pkt-sm2" style="margin-top:6px">The system has written no schedule for this listing, for today or for tomorrow, so the last three columns are empty.</div>';
    h += profDays(P);
    /* ONE "days observed" on this panel. The list row carries it and so does the hourly answer, and
       they are the same figure read twice, so the row's is printed and the answer's is only used to
       say when they disagree, which would mean the planner and this read are not on the same rows. */
    var days = num(r.profile_days), ca = T && T.computed_at ? String(T.computed_at) : '';
    var seen = P && P.profile ? num(P.profile.days_observed) : null;
    h += '<div class="pkt-sm" style="margin-top:8px"><b>Days of hours the pattern was read over:</b> ' +
      (days == null ? (seen == null ? 'not available yet' : cnt(seen) + ' ' + plural(seen, 'day', 'days')) : cnt(days) + ' ' + plural(days, 'day', 'days')) +
      (P && P.rules && P.rules.lookback_days != null ? ' · looked back over ' + cnt(P.rules.lookback_days) + ' ' + plural(P.rules.lookback_days, 'day', 'days') : '') +
      (ca ? ' · <b>worked out</b> ' + esc(whenTxt(ca)) : '') +
      (days != null && seen != null && days !== seen ? ' · <b>the hours read now give ' + cnt(seen) + '</b>, so the schedule was written over a different set of days' : '') + '</div>';
    if (P && P.profile && P.profile.note) h += '<div class="pkt-sm2">' + esc(String(P.profile.note)) + '</div>';
    if (P && P.dead_hours && P.dead_hours.note) h += '<div class="pkt-sm2">' + esc(String(P.dead_hours.note)) + '</div>';
    if (P && P.tracking && P.tracking.note) h += '<div class="pkt-sm2">' + esc(String(P.tracking.note)) + '</div>';
    if (P && P.note) h += '<div class="pkt-sm2">' + esc(String(P.note)) + '</div>';
    /* THE SPEND RULE'S OWN TWO SETTINGS, printed from the answer and never typed: whether the rule is
       running, and the limit it runs on. They belong here because this panel is where a reader comes to
       ask what the figures beside a listing were decided on. */
    var SR = stopRules();
    h += '<div class="pkt-sm" style="margin-top:6px"><b>The spend rule:</b> ' +
      (!SR ? 'not in this answer'
        : (String(SR.on) === 'on' ? 'running' : 'switched off') +
          ' · <b>limit</b> ' + (stopLimit() || 'not in this answer') +
          (num(SR.stopped_today) == null ? '' : ' · <b>stopped today</b> ' + cnt(SR.stopped_today))) + '</div>' +
      (SR && SR.note ? '<div class="pkt-sm2">' + esc(String(SR.note)) + '</div>' : '');
    h += windowsLine('Switched off today by the pattern', r.dead_windows, 'nothing today');
    h += windowsLine('Put forward and not acted on', r.dead_proposal, 'nothing put forward');
    /* the four parts of the day, where the suggestion list has judged this listing: that row carries
       the part of the day its units land in and the hours its money was sampled over, and this list's
       own rows do not. Where it is not on that list there is nothing to show and the panel says so. */
    if (sugg) {
      h += '<div class="pkt-sm" style="margin-top:6px"><b>The part of the day its units land in:</b> ' +
        esc(slotName(sugg)) + ' · ' + shareOf(sugg) + ' of ' + cnt(sugg.units_28d) + ' ' + plural(sugg.units_28d, 'unit', 'units') +
        (slotHours(sugg) ? ' · ' + esc(slotHours(sugg)) : '') + '</div>' +
        '<div style="margin-top:4px">' + adtHourStrip({ run: sugg.run || [], avoid: sugg.avoid || [], basis: String(sugg.hour_basis || '') }) + '</div>';
    } else {
      h += '<div class="pkt-sm2" style="margin-top:6px">The four parts of the day are not worked out for this listing in this answer: it is not on the suggested list.</div>';
    }
    return h + '<div style="margin-top:8px"><button type="button" class="pkt-btn ghost" data-pkdataclose="1">Close</button></div></div>';
  }
  function windowsLine(label, list, empty) {
    var L = Array.isArray(list) ? list.filter(function (w) { return w && w.from != null && w.to != null; }) : null;
    if (!L) return '<div class="pkt-sm2">' + esc(label) + ': not in this answer</div>';
    if (!L.length) return '<div class="pkt-sm2">' + esc(label) + ': ' + esc(empty) + '</div>';
    return '<div class="pkt-sm"><b>' + esc(label) + ':</b> ' + L.map(function (w) {
      return esc(clock(w.from) + ' to ' + clockTo(w.to));
    }).join(', ') + '</div>';
  }
  /* the whole block that sits under one listing row: the two strips, where the day came from, how
     many days it was read over, the data link, and the hold. */
  function patternBlock(r, sugg) {
    var id = String(r.item_id || '');
    var T = r.schedule_today, M = r.schedule_tomorrow;
    var src = T ? srcWords(T.source, r.hold) : null;
    var days = num(r.profile_days);
    /* the By period table FIRST, beside the product details in the row above it and before the hour
       strips: it is what the listing earns, which is the question a reader opens this block with. */
    var h = '<div class="pkt-perwrap">' + periodsBlock(r) + campaignsNowBlock(r) + '</div>';
    h += '<div class="pkt-sched">' + hourStrip(id, T, 'Today') + hourStrip(id, M, 'Tomorrow') +
      '<div class="pkt-schedb">' + holdControl(r) + '</div></div>';
    h += '<div class="pkt-sm" style="margin-top:6px">';
    h += src ? '<b>' + esc(src[0]) + '</b> · ' + esc(src[1]) : (T ? '<b>' + esc(String(T.source || 'not recorded')) + '</b>' : '<b>no schedule written</b> · this listing runs on the hours somebody typed for it');
    h += ' · <b>days observed:</b> ' + (days == null ? 'not available yet' : cnt(days) + ' ' + plural(days, 'day', 'days'));
    h += '</div>';
    /* whether the listing is still playing on the shape the pattern was read from, in the engine's
       own words: a listing that has stopped goes back to its typed hours, and that is the difference
       between "typed hours" and "from its pattern" above. */
    var tk = r.tracking;
    if (tk && typeof tk === 'object' && tk.tracking != null) {
      h += '<div class="pkt-sm2">' + (tk.tracking ? 'Still playing on its pattern' : 'No longer playing on its pattern') +
        (tk.note ? ': ' + esc(String(tk.note)) : '') + '</div>';
    } else {
      h += '<div class="pkt-sm2">Whether it is still playing on its pattern is not in this answer.</div>';
    }
    h += nextSwitchLine(r);
    h += '<div style="margin-top:5px"><button type="button" class="pkt-link" data-pkdata="' + esc(id) + '">' +
      (PK.dataFor === id ? 'Hide the data behind this' : 'Data behind this') + '</button></div>';
    h += dataPanel(r, sugg);
    return h;
  }
  /* THE NEXT TIME THE SCHEDULE CHANGES THIS LISTING, which is not the same question as the next time
     its typed hours do: a dead stretch inside those hours changes state where the hours alone would
     not. The Next change column keeps the hours' own answer, and this is the schedule's. */
  function nextSwitchLine(r) {
    var N = r.next_switch;
    if (!N || typeof N !== 'object' || !N.at) {
      return '<div class="pkt-sm2">The schedule has nothing further to change for this listing in the next two days, or there is no schedule to read it from.</div>';
    }
    var to = String(N.to || '').toUpperCase();
    var hrs = num(N.hours_from_now);
    return '<div class="pkt-sm"><b>Next change on the schedule:</b> ' +
      (to === 'ON' ? 'back on' : to === 'OFF' ? 'paused' : esc(to || 'changed')) + ' at <b>' + esc(String(N.at)) + '</b> UK' +
      (hrs == null ? '' : ', in ' + cnt(hrs) + ' ' + plural(hrs, 'hour', 'hours')) +
      (N.reason ? '<div class="pkt-sm2">' + esc(String(N.reason)) + '</div>' : '') + '</div>';
  }

  /* ── tabs ─────────────────────────────────────────────────────────────────────────────────── */
  function counts() {
    var C = (PK.data && PK.data.counts) || {};
    var s = suggested(), m = manual();
    var both = num(C.both);
    if (both == null) {
      var ids = {}; m.forEach(function (r) { if (r.item_id) ids[String(r.item_id)] = 1; });
      both = s.filter(function (r) { return r.already_manual || ids[String(r.item_id)]; }).length;
    }
    return {
      suggested: num(C.suggested) == null ? s.length : num(C.suggested),
      manual: num(C.manual) == null ? m.length : num(C.manual),
      both: both,
      /* the three campaign buckets, straight off the answer and never worked out here. Null where
         this answer does not carry them, because nought rows naming a campaign is a figure a reader
         would act on and an older answer has no opinion at all. */
      campaign_named: num(C.campaign_named),
      campaign_all: num(C.campaign_all),
      campaign_none: num(C.campaign_none)
    };
  }
  /* ONE LINE AT THE TOP OF THE LIST (owner, 2 Nov, item 3). The three counts are exclusive and add
     up to the list, so the sentence can say "of N rows" without adding anything up itself. */
  function campaignLine(C) {
    if (C.campaign_named == null || C.campaign_all == null || C.campaign_none == null) return '';
    var tot = C.campaign_named + C.campaign_all + C.campaign_none;
    /* an empty list says so in its own words a line below, and "0 of 0 rows" says nothing */
    if (tot <= 0) return '';
    return '<div class="pkt-recon"><b>' + cnt(C.campaign_named) + '</b> of ' + cnt(tot) + ' ' +
      plural(tot, 'row', 'rows') + ' name the campaign their hours switch, <b>' + cnt(C.campaign_all) +
      '</b> switch every pay-per-click campaign they are in, and <b>' + cnt(C.campaign_none) +
      '</b> have no pay-per-click campaign to switch.</div>';
  }
  function tabs(C) {
    return '<div class="pkt-tabs">' +
      '<button class="pkt-tab' + (PK.tab === 'suggested' ? ' on' : '') + '" data-pkt="suggested">System suggested<span class="n">' +
      cnt(C.suggested) + '</span></button>' +
      '<button class="pkt-tab' + (PK.tab === 'manual' ? ' on' : '') + '" data-pkt="manual">Management\'s list<span class="n">' +
      cnt(C.manual) + '</span></button>' +
      (n0(C.both) > 0 ? '<span class="pkt-sm" style="align-self:center">' + cnt(C.both) + ' ' +
        plural(C.both, 'listing is', 'listings are') + ' on both lists</span>' : '') + '</div>';
  }

  /* ── tab 1 · system suggested, the biggest spend outside the peak first ───────────────────── */
  function suggestedRows() {
    var ids = {};
    manual().forEach(function (r) { if (r.item_id) ids[String(r.item_id)] = 1; });
    return suggested().slice().map(function (r) {
      if (r.already_manual == null && ids[String(r.item_id)]) { r.already_manual = true; }
      return r;
    }).sort(function (a, b) { return n0(b.spend_off_peak_7d) - n0(a.spend_off_peak_7d); });
  }
  function suggestedPanel() {
    var rows = suggestedRows();
    var D = PK.data || {};
    var held = num(D.suggested_held_back), tot = num(D.suggested_total);
    var h = '<div class="pkt-panel"><h3>System suggested</h3>' +
      '<div class="pkt-sub">Listings whose units land mostly in one part of the day, with the money they spend ' +
      'outside it over the last 7 days. The biggest spend outside the peak comes first.' +
      /* the engine caps this list. Two hundred rows with nothing said about it reads as all of them. */
      (held != null && held > 0
        ? ' <b>' + cnt(tot) + ' ' + plural(tot, 'listing is', 'listings are') + ' suggested in all and the ' +
          cnt(rows.length) + ' with the most units in their peak are shown; choose one account to see more of them.</b>'
        : '') + '</div>';
    if (!rows.length) {
      return h + '<div class="pkt-empty">No listing meets the thresholds above' +
        (PK.account ? ' on ' + esc(PK.account) : '') + ' yet.</div></div>';
    }
    var R = (PK.data && PK.data.rules) || {}, win = num(R.window_days);
    h += '<div class="pkt-scroll"><table class="pkt-tbl"><thead><tr>' +
      '<th>Listing</th><th>Live now</th><th>Campaign</th><th>Peak hours</th>' +
      '<th class="r">Share in the peak' + reg('one part of the day', 'how') + '</th>' +
      '<th class="r">Units' + (win == null ? '' : ' in ' + cnt(win) + ' days') + '</th>' +
      '<th class="r" title="of the sampled hours of the last 7 days, the money that fell outside the hours it sells in">Spend outside the peak' + reg('spend outside the peak', 'how') + '</th>' +
      '<th class="r" title="ad spend over the last 7 finished days, all hours, from the day figures">Spend, 7 days</th>' +
      '<th>Why</th><th></th>' +
      '</tr></thead><tbody>' + rows.map(function (r) {
        var off = num(r.spend_off_peak_7d), hoursTxt = slotHours(r), judged = num(r.hours_judged);
        /* THREE DIFFERENT BASES, and the page must not read one as a share of another. The money
           outside the peak sits inside the SAMPLED hours of the last 7 days; the day figure is the
           whole of those days and is always the larger, so it gets its own column rather than being
           printed under the first where it reads as its denominator. Where no hour was sampled at
           all, both of the first two are nothing-known, and saying so beats printing £0.00. */
        var samp = num(r.spend_sampled_7d), seen = num(r.hours_sampled_7d);
        return '<tr><td>' + adtProductCell(r) +
          (r.already_manual ? '<div style="margin-top:4px"><span class="pkt-mark" title="this listing is on the hand-kept list as well">on the list</span></div>' : '') + '</td>' +
          '<td>' + liveTag(r.live_now) + '</td>' +
          '<td>' + campCell(r) + '</td>' +
          '<td><div class="pkt-slot">' + esc(slotName(r)) + '</div>' +
          (hoursTxt ? '<div class="pkt-sm">' + esc(hoursTxt) + '</div>' : '') +
          (judged == null ? '' : '<div class="pkt-sm2">' + cnt(judged) + ' ' + plural(judged, 'hour', 'hours') + ' judged</div>') +
          '<div style="margin-top:4px">' + adtHourStrip({ run: r.run || [], avoid: r.avoid || [], basis: String(r.hour_basis || '') }, { text: false }) + '</div></td>' +
          '<td class="r"><b>' + shareOf(r) + '</b><div class="pkt-sm2">' + cnt(r.units_in_peak) + ' ' +
          plural(r.units_in_peak, 'unit', 'units') + '</div></td>' +
          '<td class="r">' + cnt(r.units_28d) + '</td>' +
          '<td class="r">' + (off == null
            ? '<span class="pkt-sm2">no hours sampled</span>'
            : '<span class="' + (off > 0 ? 'pkt-neg' : '') + '">' + gbp(off) + '</span>' +
              '<div class="pkt-sm2">of ' + gbp(samp) + ' in the ' + (seen == null ? 'hours' : cnt(seen) + ' ' + plural(seen, 'hour', 'hours')) + ' we can see</div>') + '</td>' +
          '<td class="r">' + gbp(r.spend_7d) + '<div class="pkt-sm2">all hours</div></td>' +
          '<td class="pkt-why">' + esc(String(r.why || '')) + '</td>' +
          '<td><button class="pkt-btn" data-pkadd="' + esc(String(r.item_id || '')) + '"' +
          (r.already_manual ? ' disabled title="already on the hand-kept list"' : '') + '>' +
          (r.already_manual ? 'On the list' : 'Add to the list') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>';
    /* the same figure as the Spend outside the peak column, drawn so the worst rows read at a glance */
    var bars = rows.filter(function (r) { return n0(r.spend_off_peak_7d) > 0; }).slice(0, 12).map(function (r) {
      return {
        label: String(r.item_id || '').slice(-4), value: n0(r.spend_off_peak_7d),
        title: String(r.title || r.item_id || '') + ': ' + gbp(r.spend_off_peak_7d) + ' outside the ' + slotName(r) + ' over 7 days'
      };
    });
    if (bars.length > 1) {
      h += '<div class="pkt-sub" style="margin:12px 0 4px">Spend outside the peak, last 7 days, worst ' + bars.length + '</div>' +
        chartBars(bars, { height: 150, everyNth: 1 });
    }
    return h + '</div>';
  }

  /* ── WHICH CAMPAIGN. The listing's own pay-per-click campaigns, read from the engine so the page
     can only ever offer one the save would accept, and the default is the behaviour this list has
     always had: every pay-per-click campaign the listing is in.
     The picker REDRAWS ITSELF rather than being redrawn by the form. Somebody is typing in the box
     above it, and rebuilding the form under their hands would take away both what they had typed
     and the button they were about to press. ── */
  /* WHICH LISTING THE PICKER IS FOR. The campaign form on a row comes first, then the hours form on
     a row, then the add form's own box: only one of the three is ever open, and the picker belongs
     to whichever it is. */
  function formItem() {
    if (PK.campEdit && PK.campEdit !== '') return String(PK.campEdit);
    return (PK.edit && PK.edit !== '') ? String(PK.edit) : String(PK.item || '');
  }
  function adStatusWords(v) {
    var t = String(v == null ? '' : v).toUpperCase().trim();
    if (t === 'PAUSED') return 'ad paused';
    /* a pay-per-click ad eBay has not stamped is one eBay is serving, which is how the switching
       itself reads an unstamped ad: the two must not say different things about one ad */
    if (t === 'ACTIVE' || t === '') return 'ad running';
    return 'ad ' + t.toLowerCase();
  }
  /* the campaign's own state, said only where it is something other than plain running: every
     campaign on this list is a running one, so printing "running" against all of them adds nothing,
     while an ending campaign is worth knowing before somebody ties a listing's hours to it. */
  function campWords(v) {
    var t = String(v == null ? '' : v).toUpperCase().trim();
    if (!t || t.indexOf('RUNNING') >= 0) return '';
    return ' · campaign ' + t.toLowerCase().replace(/_/g, ' ');
  }
  /* the campaign this form is set to, where it is NOT one of the ones on offer. The engine offers
     the campaigns the listing has a running pay-per-click ad in, and a listing switched off outside
     its own hours has none in the campaign it runs in until the hours bring it back. The choice is
     kept and said plainly rather than dropped: dropping it would send the next save as every
     campaign, which would silently widen what somebody narrowed on purpose. */
  function campaignKnown() {
    if (!PK.pick) return true;
    return (PK.camps || []).filter(function (c) { return String((c && c.campaign_id) || '') === PK.pick; }).length > 0;
  }
  function campaignSelect(forItem) {
    if (!forItem) return '<select disabled><option>type the item number first</option></select>';
    if (PK.campErr) return '<select disabled><option>' + esc(PK.campErr) + '</option></select>';
    if (PK.campFor !== forItem) {
      return '<select disabled><option>' + (PK.campBusy ? 'reading its campaigns…' : 'type the item number first') + '</option></select>';
    }
    var L = PK.camps || [];
    /* in none of them, and set to none either: the engine says why in its own words */
    if (!L.length && campaignKnown()) return '<select disabled><option>' + esc(PK.campNote || 'it has no pay-per-click campaign to choose from') + '</option></select>';
    return '<select data-pkcamp="1"><option value=""' + (PK.pick ? '' : ' selected') + '>every pay-per-click campaign it is in</option>' +
      (campaignKnown() ? '' : '<option value="' + esc(PK.pick) + '" selected>' +
        esc(String(PK.pickName || PK.pick) + ' · no ad running in it just now') + '</option>') +
      L.map(function (c) {
        var cid = String((c && c.campaign_id) || '');
        return '<option value="' + esc(cid) + '"' + (PK.pick === cid ? ' selected' : '') + '>' +
          esc(String((c && c.campaign_name) || cid) + ' · ' + adStatusWords(c && c.ad_status) + campWords(c && c.status)) + '</option>';
      }).join('') + '</select>';
  }
  function campaignInner(forItem) {
    return '<div class="pkt-add" style="margin-bottom:4px"><label>Which campaign' + reg('which campaign', 'how') +
      campaignSelect(forItem) + '</label></div>' +
      '<div class="pkt-sm2">The hours switch the ad in this campaign only. Its ads in other campaigns are left as they are.' +
      (PK.pick ? '' : ' Left as it is, they switch every pay-per-click campaign it is in.') +
      (campaignKnown() ? '' : '<br><span class="pkt-bad">This listing has no pay-per-click ad running in that campaign just now, so a save will be turned down until you choose another. The row is left as it is either way.</span>') +
      '</div>';
  }
  /* ONE PICKER, in one container, put on three forms: the add form, the hours form and the row's own
     Change campaign form. The container's id is written HERE AND ONCE, because paintCamp repaints by
     that id and a second container carrying it would leave whichever it found second stale. */
  function campWrapHtml() { return '<div id="pktCampWrap">' + campaignInner(formItem()) + '</div>'; }
  function paintCamp() {
    var el = $('pktCampWrap'); if (!el) return;
    el.innerHTML = campaignInner(formItem());
    wireCamp();
  }
  function wireCamp() {
    var el = $('pktCampWrap'); if (!el) return;
    var ss = el.querySelectorAll('[data-pkcamp]');
    for (var i = 0; i < ss.length; i++) ss[i].onchange = function () {
      PK.pick = String(this.value || '');
      var hit = (PK.camps || []).filter(function (c) { return String((c && c.campaign_id) || '') === PK.pick; })[0];
      if (hit) PK.pickName = String(hit.campaign_name || '');
      paintCamp();
    };
  }
  function loadCampaigns(id) {
    var want = String(id || '');
    if (!want || PK.campFor === want) { paintCamp(); return; }
    PK.campBusy = true; PK.campErr = ''; PK.camps = null; PK.campNote = '';
    paintCamp();
    api('adtoolPeakCampaigns', { item_id: want }).then(function (D) {
      PK.campBusy = false; PK.campFor = want;
      PK.camps = (D && D.campaigns) || [];
      PK.campNote = String((D && D.note) || '');
      paintCamp();
    }).catch(function (e) {
      PK.campBusy = false; PK.campFor = ''; PK.camps = null;
      PK.campErr = (e && e.message) || 'its campaigns could not be read';
      paintCamp();
    });
  }
  function loadCampaignsSoon(id) {
    if (campTimer) { clearTimeout(campTimer); campTimer = null; }
    campTimer = setTimeout(function () { campTimer = null; loadCampaigns(id); }, 350);
  }

  /* ── the hours picker, shared by the add form and the per-row edit ────────────────────────── */
  function pickerHtml(title, idPrefix, withItem, withNote) {
    var bad = rangesBad(PK.ranges), txt = rangesText(PK.ranges);
    var h = '<div class="pkt-form"><h4>' + esc(title) + '</h4>';
    if (withItem) {
      h += '<div class="pkt-add" style="margin-bottom:8px">' +
        '<label>Item number<input type="text" id="' + idPrefix + 'Item" inputmode="numeric" placeholder="item number" value="' + esc(String(PK.item || '')) + '"></label>' +
        (withNote ? '<label>Note, optional<input type="text" id="' + idPrefix + 'Note" placeholder="why it belongs on the list" value="' + esc(String(PK.note || '')) + '"></label>' : '') +
        '</div>';
    } else if (withNote) {
      h += '<div class="pkt-add" style="margin-bottom:8px">' +
        '<label>Note, optional<input type="text" id="' + idPrefix + 'Note" placeholder="why it belongs on the list" value="' + esc(String(PK.note || '')) + '"></label></div>';
    }
    /* the campaign sits with the item number and above the hours, because it is the same question:
       which ad do these hours belong to */
    h += campWrapHtml();
    h += '<div class="pkt-preset">' + PRESETS.map(function (p, i) {
      return '<button type="button" data-pkpreset="' + i + '">' + esc(p[0]) + '</button>';
    }).join('') + '</div>';
    /* 28 Nov (owner): "four more slots, so the running-time choice is in one place on all three peak
       pages" — five On at / off at rows always on show; an unused row says so and comes alive the
       moment an hour is picked in it */
    h += '<div class="pkt-rng">';
    for (var si = 0; si < PK_SLOTS; si++) {
      var rr = PK.ranges[si] || null;
      var blank = '<option value="" selected>not used</option>' + hourOptions(-1);
      h += '<div class="pkt-rngrow' + (rr ? '' : ' off') + '"><span class="sl">Slot ' + (si + 1) + '</span> On at <select data-pkfrom="' + si + '">' + (rr ? hourOptions(rr.from) : blank) + '</select>' +
        ' off at <select data-pkto="' + si + '">' + (rr ? hourOptions(rr.to) : blank) + '</select>' +
        (rr && PK.ranges.length > 1 ? ' <button type="button" class="x" data-pkdel="' + si + '">Clear</button>' : '') + '</div>';
    }
    h += '</div>';
    h += '<div class="pkt-out">' + (bad
      ? '<span class="pkt-bad">' + esc(bad) + '</span>'
      : 'The system will be told <code>' + esc(txt) + '</code>, which means <b>' + esc(rangesWords(PK.ranges)) + '</b>, UK time.') + '</div>';
    h += '<div class="pkt-add" style="margin-top:10px">' +
      '<button class="pkt-btn" id="' + idPrefix + 'Save"' + (bad ? ' disabled' : '') + '>' + (withItem ? 'Add to the list' : 'Save these hours') + '</button>' +
      (withItem ? '' : '<button class="pkt-btn ghost" id="' + idPrefix + 'Cancel">Cancel</button>') + '</div>';
    return h + '</div>';
  }

  /* ── tab 2 · management's list, the one the system switches ───────────────────────────────── */
  /* "the system switches it" has to be true, not armed. Three things have to hold: the row is set to
     switch itself, its hours could be read, and there is a pay-per-click ad on it to switch at all.
     The engine sends all three (`auto`, `hours_parsed`, `switchable`), and a row with no switchable
     ad would otherwise have read as switching itself while nothing ever happened to it. */
  function autoCell(r) {
    var a = r.auto;
    if (a == null) return '<span class="pkt-sm2">the system has not recorded this yet</span>';
    if (!Number(a)) return '<span class="pkt-tag quiet">left to a person</span>';
    var p = parsedRanges(r);
    if (!p || !p.length) return '<span class="pkt-tag quiet">set to switch itself</span>' +
      '<div class="pkt-sm2">but its hours cannot be read, so nothing is switched</div>';
    if (r.switchable === false) {
      /* two different reasons, and they are not interchangeable: a listing with no pay-per-click ad
         at all, and a listing whose ad is in other campaigns but not in the one this row names */
      return '<span class="pkt-tag quiet">set to switch itself</span>' +
        '<div class="pkt-sm2">' + (r.campaign_missing
          /* 2 Nov: the campaign moved out of this cell and into its own column, so the reason no
             longer points at it by position: it names what it is talking about instead */
          ? 'but it has no pay-per-click ad in the campaign this row names, so nothing happens'
          : 'but it has no pay-per-click ad to switch, so nothing happens') + '</div>';
    }
    var onAcct = liveSwitchOf(r);
    if (onAcct === false) {
      return '<span class="pkt-tag quiet">the system writes it down</span>' +
        '<div class="pkt-sm2">it switches this listing once live apply is on for this account</div>';
    }
    return '<span class="pkt-tag live">the system switches it</span>';
  }
  /* WHICH CAMPAIGN this row runs in. One named, and its hours switch that campaign's ad alone; none
     named, and they switch every pay-per-click campaign the listing is in, which is what every row
     on this list did before the choice existed. */
  function campChosen(r) {
    var cid = String((r && r.campaign_id) || '').trim();
    if (!cid) return '<div class="pkt-sm2">all its pay-per-click campaigns</div>';
    return '<div class="pkt-sm">' + adtCampaignLink(cid, String((r && r.campaign_name) || '') || cid) + '</div>';
  }
  /* THE CAMPAIGNS THE LISTING IS IN, each named once. The row carries one entry per ad reading and
     eBay returns several readings of one campaign, so the list is narrowed by campaign id before
     anything is counted or printed off it. */
  function campsIn(r) {
    var L = (r && r.campaigns_now), seen = {}, out = [];
    if (!Array.isArray(L)) return out;
    L.forEach(function (c) {
      var cid = String((c && c.campaign_id) || '');
      if (!cid || seen[cid]) return;
      seen[cid] = 1; out.push(c);
    });
    return out;
  }
  /* HOW MANY, and the engine's own figure first: that count is the one its fill rule decides on, so
     the number beside the campaign is never a second tally of the same thing. Null where this
     answer carries neither the count nor the list, because nought campaigns is a figure a reader
     would act on. */
  function campsN(r) {
    var n = num(r && r.campaigns_n);
    if (n != null) return n;
    return Array.isArray(r && r.campaigns_now) ? campsIn(r).length : null;
  }
  function campsNamed(r) {
    return campsIn(r).map(function (c) { return String((c && c.campaign_name) || (c && c.campaign_id) || ''); })
      .filter(function (s) { return !!s; });
  }
  /* ── THE CAMPAIGN CELL (owner, 2 Nov, item 2) ──────────────────────────────────────────────
     On the row itself and not only in the block under it: the campaign the hours switch, how many
     campaigns the listing is actually in, and the control that changes it. A row naming none
     switches every pay-per-click campaign the listing is in, so where that is more than one the row
     says so plainly and names them: "all its pay-per-click campaigns" on its own reads as a setting
     when it is in fact several ads being switched together. */
  function campaignCell(r) {
    var id = String((r && r.item_id) || '');
    var cid = String((r && r.campaign_id) || '').trim();
    var n = campsN(r), names = campsNamed(r);
    var h = campChosen(r);
    if (n == null) {
      h += '<div class="pkt-sm2">this answer does not say how many campaigns it is in</div>';
    } else if (n === 0) {
      h += '<div class="pkt-sm2">it is in no pay-per-click campaign just now, so its hours have nothing to switch</div>';
    } else {
      h += '<div class="pkt-sm2">in ' + cnt(n) + ' pay-per-click ' + plural(n, 'campaign', 'campaigns') + ' just now</div>';
    }
    if (!cid && n != null && n > 1) {
      h += '<div class="pkt-sm"><b>Its hours switch every one of them</b>' +
        (names.length ? ': ' + esc(names.join(', ')) : '') + '.</div>';
    }
    if (cid && r && r.campaign_missing) {
      h += '<div class="pkt-sm2 pkt-bad">It has no pay-per-click ad in that campaign just now, so its hours switch nothing.</div>';
    }
    return h + '<div class="pkt-acts"><button class="pkt-btn ghost" data-pkcampedit="' + esc(id) + '">Change campaign</button></div>';
  }
  /* CHANGING IT FROM THE ROW. The same picker the add form uses, filled by the same action
     (adtoolPeakCampaigns) and saved by the same one (adtoolPeakAdd), so a manager can set or clear
     the campaign without going through Change hours. Clearing it is every pay-per-click campaign
     again, and the form says so before anybody saves it.
     THE REST OF THE ROW TRAVELS WITH THE SAVE. adtoolPeakAdd writes the whole row, so the hours, the
     note and the switch are sent back as they are: a save that left the hours out would wipe them,
     and one that left the switch out would start the system switching a listing somebody had taken
     off the schedule. */
  function campaignForm(id, row) {
    var hrs = String((row && row.hours) || '').trim();
    var armed = autoForSave(row);
    return '<div class="pkt-form"><h4>Which campaign for ' + esc(String(id)) + '</h4>' +
      campWrapHtml() +
      '<div class="pkt-out">' +
      (hrs ? 'Its hours stay as they are: <code>' + esc(hrs) + '</code>.'
        : 'This row has no hours, so nothing is switched for it either way.') +
      (armed ? '' : ' It is left to a person, and this does not change that.') +
      ' Clearing the campaign puts its hours back across every pay-per-click campaign it is in.</div>' +
      '<div class="pkt-add" style="margin-top:10px">' +
      '<button class="pkt-btn" id="pktCmSave">Save this campaign</button>' +
      '<button class="pkt-btn ghost" id="pktCmCancel">Cancel</button></div></div>';
  }
  function hoursCell(r) {
    var txt = String(r.hours || '').trim();
    if (!txt) return '<span class="pkt-sm2">no hours set, so nothing is switched</span>';
    var p = parsedRanges(r);
    if (p && p.length) {
      return '<b>' + esc(txt) + '</b><div class="pkt-sm">' + esc(rangesWords(p)) + ', UK time</div>';
    }
    if (r.hours_parsed === null) {
      /* the engine says in plain words WHY it could not read them (hours_problem); printing the
         reason is the difference between a row somebody can fix and a row somebody re-types */
      var why = String(r.hours_problem == null ? '' : r.hours_problem).trim();
      return '<b>' + esc(txt) + '</b><div class="pkt-sm2 pkt-bad">The system could not read these hours, so it switches nothing for this listing.' +
        (why ? ' ' + esc(why) + '. Change them above.' : '') + '</div>';
    }
    return '<b>' + esc(txt) + '</b><div class="pkt-sm2">the system has not said whether it can read these yet</div>';
  }
  /* ── THE SPEND RULE (owner, 10 Nov) ──────────────────────────────────────────
     "Every listing that is in peak time, and crosses 3 pounds without a sale at that specific day,
     automatically stop it via system." Every figure here comes off the record the rule wrote, and the
     limit is printed from the settings the answer carries: not one of these sentences types it. */
  function stopRules() { var R = PK.data && PK.data.stoploss_rules; return R && typeof R === 'object' ? R : null; }
  function stopLimit() {
    var R = stopRules();
    if (!R) return '';
    var t = String(R.threshold_text || '').trim();
    if (t) return t;
    var n = num(R.threshold);
    return n == null ? '' : gbp(n);
  }
  /* WHAT THE STOP WAS: live, written down, or held at the ceiling. Said in the live-apply cell, which
     is where a reader already looks to find out whether anything was really sent. */
  function stopModeWords(S) {
    if (!S) return '';
    if (String(S.mode) === 'live' && Number(S.sent)) return 'the stop went to eBay through live apply';
    if (String(S.mode) === 'live') return 'the stop was sent and eBay did not accept it' + (num(S.http_status) ? ' (HTTP ' + cnt(S.http_status) + ')' : '');
    if (String(S.mode) === 'blocked') return 'the stop was held at this account\u2019s daily ceiling, so nothing was sent';
    if (String(S.mode)) return 'the stop was written down only, because live apply is off for this account';
    return 'how the stop was handled was not recorded';
  }
  /* THE ROW'S OWN LINE: when it was stopped, what it had spent, and what has gone out since — which on
     a stop that reached eBay should read nothing at all. Null is never nought: a figure the answer does
     not carry says so instead of printing a pound sign and a zero. */
  function stoppedLine(r) {
    var S = r && r.stopped_today;
    if (!S || typeof S !== 'object') return '';
    var at = String(S.at_uk || '').trim(), sp = num(S.spend), since = num(S.spend_since);
    return '<div class="pkt-sm" style="margin-top:4px"><span class="pkt-tag off">stopped today</span> ' +
      (at ? '<b>' + esc(at) + '</b>' : '<span class="pkt-sm2">time not recorded</span>') +
      (sp == null ? ' · <span class="pkt-sm2">what it had spent was not recorded</span>' : ' · <b>' + gbp(sp) + '</b> spent with no sale') + '</div>' +
      '<div class="pkt-sm2">' + (since == null ? 'what it has spent since is not in this answer' : gbp(since) + ' spent since') + '</div>';
  }
  /* ONE LINE AT THE TOP OF THE LIST: how many the rule stopped today, and the limit it ran on. The
     count is the engine's own, over the record, so a listing taken off the list after it was stopped is
     still counted — it happened. */
  function stopLine() {
    var R = stopRules();
    if (!R) return '';
    var lim = stopLimit(), n = num(R.stopped_today);
    if (String(R.on) !== 'on') {
      return '<div class="pkt-rules"><b>' + reg('stopped by the spend rule', 'The spend rule is off') + '.</b> ' +
        'Nothing on this list is stopped for spending' + (lim ? ' ' + esc(lim) : '') + ' on ads in a day without selling; the hours alone decide.</div>';
    }
    var h = '<div class="pkt-recon"><b>' + reg('stopped by the spend rule', 'Stopped today by the rule') + ': ' +
      (n == null ? 'not in this answer' : cnt(n)) + '</b>. ';
    h += 'A listing inside its own hours that has spent' + (lim ? ' <b>' + esc(lim) + '</b>' : ' its limit') +
      ' on ads today with nothing sold is paused for the rest of the UK day, once a day at most.';
    var since = num(R.spend_since), sentN = num(R.sent_today), only = num(R.written_only_today);
    if (n != null && n > 0) {
      var parts = [];
      if (sentN != null && sentN > 0) { parts.push(cnt(sentN) + ' went to eBay'); }
      if (only != null && only > 0) { parts.push(cnt(only) + ' ' + plural(only, 'was', 'were') + ' written down only'); }
      if (parts.length) { h += ' ' + parts.join(' and ') + '.'; }
      h += since == null ? ' What they have spent since is not in this answer.' : ' <b>' + gbp(since) + '</b> has gone out on them since.';
    }
    if (R.problem) { h += ' <span class="pkt-bad">' + esc(String(R.problem)) + '.</span>'; }
    return h + '</div>';
  }
  function nextCell(r) {
    var t = String(r.next_change == null ? '' : r.next_change).trim();
    if (!t) return '<span class="pkt-sm2">nothing due</span>';
    return '<span class="pkt-sm"><b>' + esc(t) + '</b></span>';
  }
  function lastCell(r) {
    var L = r.last_switch;
    /* a stop is a change too, so the line goes on the row whether or not the apply record has caught
       up with it yet: the two readings come from different tables and the row must not look untouched */
    if (!L || typeof L !== 'object') return '<span class="pkt-sm2">never switched</span>' + stoppedLine(r);
    var to = String(L.to || '').toUpperCase(), mode = String(L.mode || '').toLowerCase();
    /* a would-send row changed nothing on eBay, so it cannot be reported in the past tense: the
       row used to read "switched on 2 Nov 17:01" for an account whose switch is off (owner, 3 Nov) */
    var done = mode === 'live';
    var word = to === 'ACTIVE' ? (done ? 'switched on' : 'would have switched on')
      : to === 'PAUSED' ? (done ? 'switched off' : 'would have switched off')
      : (done ? 'changed' : 'would have changed');
    if (L.refused) {
      /* eBay answered the request with a refusal: nothing changed, and the job will not ask again until the hours change */
      return '<span class="pkt-sm2">eBay refused ' + (to === 'ACTIVE' ? 'switching on' : 'switching off') + ' (HTTP ' + esc(String(L.http_status || '')) + ')' + (L.at ? ' at ' + esc(String(L.at).slice(11, 16)) + ' UTC' : '') + '; not asked again until the hours change</span>';
    }
    var how = mode === 'live' ? 'sent to eBay'
      : mode === 'blocked' ? 'held back, so nothing was sent'
      : mode ? 'written down, not sent to eBay' : 'mode not recorded';
    return '<div class="pkt-sm"><b>' + esc(word) + '</b> ' + esc(whenTxt(L.at)) + '</div>' +
      '<div class="pkt-sm2">' + esc(how) + '</div>' + stoppedLine(r);
  }
  /* THE ACCOUNT SWITCH IS NOT THE WHOLE ANSWER. `switch_state` is what this row would actually do
     on this tick, and it has a third value the account switch on its own cannot show: 'blocked', an
     account that IS live whose own daily ceiling of peak switches is used up. A blocked row printed
     as "on, so changes are sent" says the opposite of what is happening, and the change is still
     owed rather than done. The engine's `switch_note` says why in its own words. */
  /* 3 Nov (owner: "products are live on eBay in campaigns but showing off, so nothing is sent"): this
     chip is about the ACCOUNT'S live-apply switch and never about the listing's ad. Read beside a
     listing that is running on eBay, "off, so nothing is sent" was taken to mean the ad was off. It
     now says whose switch it is and what it does to the hours, and the ad's own state is printed
     beside it, so the two can no longer be confused for one another. */
  var SWITCH_STATE = {
    'live': ['pkt-tag live', 'live apply is on: the hours are sent to eBay'],
    'would-send': ['pkt-tag off', 'live apply is off: the hours are written down only'],
    'blocked': ['pkt-tag quiet', 'held at this account\'s daily ceiling']
  };
  /* the listing's own ad state, said in the same cell as the account switch so nobody reads one for
     the other: the switch governs whether we SEND, the ad state is what eBay is doing right now. */
  function adStateLine(r) {
    if (!r || r.live_now == null) return '';
    return '<div class="pkt-sm2">' + (r.live_now ? 'its ad is running on eBay now' : 'its ad is not running on eBay now') + '</div>';
  }
  function switchCell(r) {
    var st = String((r && r.switch_state) || '').toLowerCase().trim();
    var acct = String((r && r.account) || '').trim();
    var who = acct ? '<div class="pkt-sm2">' + esc(acct) + '</div>' : '';
    /* and where the spend rule stopped this listing today, whether that stop really went through live
       apply or was only written down: the same question this chip answers for the hours. */
    var S = (r && r.stopped_today) || null;
    if (S) { who += '<div class="pkt-sm2">' + esc(stopModeWords(S)) + '</div>'; }
    var S = SWITCH_STATE[st];
    if (S) {
      var note = String((r && r.switch_note) || '').trim();
      return '<span class="' + S[0] + '">' + esc(S[1]) + '</span>' + who +
        (note ? '<div class="pkt-sm2">' + esc(note) + '</div>' : '') + adStateLine(r);
    }
    var v = liveSwitchOf(r);
    if (v == null && r && r.account) { var m = switchOf(r.account); if (m !== undefined) v = !!m; }
    if (v == null) return '<span class="pkt-sm2">not in this answer</span>' + adStateLine(r);
    return v ? '<span class="pkt-tag live">live apply is on: the hours are sent to eBay</span>'
      : '<span class="pkt-tag off">live apply is off: the hours are written down only</span>';
  }

  function manualPanel() {
    var rows = manual(), sugg = {};
    suggested().forEach(function (r) { if (r.item_id) sugg[String(r.item_id)] = r; });
    var h = '<div class="pkt-panel"><h3>Management\'s list' + reg('the peak hours work list', 'how') + '</h3>' +
      '<div class="pkt-sub">The list the team keeps by hand, and the one the system switches. A removal keeps the ' +
      'row as a record, so the list stays a history of what was decided.</div>' +
      campaignLine(counts()) + stopLine() + periodsNote() + campaignsNowNote();
    /* ONE PICKER ON THE PAGE AT A TIME. The add form stands down while a row's campaign form is
       open, exactly as it does while a row's hours form is open: both forms carry the same picker
       container, and two of that container on one page would leave whichever repainted second
       showing another listing's campaigns. */
    h += (PK.edit === '' || PK.edit == null) && !PK.campEdit ? pickerHtml('Add a listing to the list', 'pktAdd', true, true) : '';
    if (!rows.length) {
      return h + '<div class="pkt-empty">Nothing on the list' + (PK.account ? ' for ' + esc(PK.account) : '') +
        ' yet. Add an item above, or add one from the suggested tab.</div></div>';
    }
    h += '<div class="pkt-scroll"><table class="pkt-tbl"><thead><tr>' +
      '<th>Listing</th><th>Hours, UK time' + reg('the hours for this listing', 'how') + '</th><th>Who switches it' + reg('who switches it', 'how') + '</th>' +
      '<th>Campaign' + reg('which campaign', 'how') + '</th><th>Next change</th><th>Last change</th>' +
      '<th>Live apply on this account</th><th>Note</th><th>Added by</th><th>Live now</th>' +
      '<th class="r">Spend, 7 days</th>' +
      '</tr></thead><tbody>' + rows.map(function (r) {
        var id = String(r.item_id || '');
        var editing = PK.edit === id;
        if (editing) {
          return '<tr><td colspan="11">' + pickerHtml('New hours for ' + id, 'pktEd', false, false) + '</td></tr>';
        }
        var s = sugg[id];
        /* the row's two actions live under the listing, in the first column: at the far right of an eleven-column
           table they sat behind the horizontal scroll on an ordinary window, and the owner read that as the
           remove option having been taken away (30 Oct). */
        return '<tr><td>' + adtProductCell(r) +
          (s ? '<div style="margin-top:4px"><span class="pkt-mark" title="the system suggests this one too">system suggested</span></div>' : '') +
          '<div class="pkt-acts"><button class="pkt-btn ghost" data-pkedit="' + esc(id) + '">Change hours</button><button class="pkt-btn ghost" data-pkrm="' + esc(id) + '">Remove</button></div></td>' +
          '<td>' + hoursCell(r) + '</td>' +
          '<td>' + autoCell(r) + '</td>' +
          '<td>' + campaignCell(r) + '</td>' +
          '<td>' + nextCell(r) + '</td>' +
          '<td>' + lastCell(r) + '</td>' +
          '<td>' + switchCell(r) + '</td>' +
          '<td class="pkt-why">' + (r.note ? esc(String(r.note)) : '<span class="pkt-sm2">no note</span>') + '</td>' +
          '<td><div class="pkt-sm">' + esc(String(r.added_by || 'not recorded')) + '</div>' +
          '<div class="pkt-sm2">' + esc(whenTxt(r.added_at)) + '</div></td>' +
          '<td>' + liveTag(r.live_now) + '</td>' +
          '<td class="r">' + gbp(r.spend_7d) + '</td></tr>' +
          /* the campaign form opens UNDER THE ROW and leaves it standing, so the campaign the row
             names and the count beside it stay readable while somebody changes them */
          (PK.campEdit === id ? '<tr class="pkt-sub2"><td colspan="11">' + campaignForm(id, r) + '</td></tr>' : '') +
          /* THE DAY THE PLANNER WROTE, under the row it belongs to. A second row rather than a
             twelfth column: two 24-cell strips, where the day came from, the hold and the data
             behind it do not fit in a cell, and the listing above keeps its own History link. */
          '<tr class="pkt-sub2"><td colspan="11">' + patternBlock(r, s) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    return h + '</div>';
  }

  /* ══ THE PEAK-TIME OVERVIEW ════════════════════════════════════════════════════════════════
     The Overview's own blocks, drawn from the Overview's own two actions asked for one cohort:
     every listing on the by-hand peak list, each counting from the day it joined and stopping on
     the day it was taken off. The engine does the narrowing, with one item filter on the queries it
     already runs, so nothing here adds anything up for itself. ══ */

  /* window.adtOverviewBlocks is view-adtool-overview.js's one set of blocks. Both builds splice that
     file, and both splice it before this one, so it is there; a page that says so when it is not is
     better than a page that throws. */
  function OVB() { return (window.adtOverviewBlocks && typeof window.adtOverviewBlocks.hero === 'function') ? window.adtOverviewBlocks : null; }
  function pkoHead() {
    var who = PK.band === 'allday' ? 'the advertised listings that are NOT on the peak list' : PK.band === 'morning' ? 'the peak list\u2019s morning-hour listings' : PK.band === 'evening' ? 'the peak list\u2019s evening-hour listings' : 'the listings on the peak list';
    return '<div class="pkt-panel"><h3>Peak-time overview' + reg('listings on peak', 'how') + '</h3>' +
      '<div class="pkt-sub">The same figures as the Overview, over ' + who + ' and nothing else. ' +
      (PK.band === 'allday'
        /* 10 Dec (owner): the all-day cohort is counted day by day (engine adAllDayCohortRead) */
        ? 'A listing counts on every day its CPC ad ran and it was not on the Morning or Evening list: today that is every live CPC ad off the peak lists, and on past days it includes listings that ran all day then and have since moved to a peak list or stopped. '
        : 'A listing counts from the day somebody put it on the list and stops counting on the day it was taken off, ' +
          'so its history before that stays. ') +
      'The account chips above choose the account for this section and for the ' +
      'lists further down.</div>' +
      '<div id="pkoBar"></div></div>';
  }
  /* listing-hours, to one decimal: one listing switched on for one hour is one. */
  function hrs(v) { var n = num(v); return n == null ? '—' : n.toFixed(1) + ' h'; }
  /* the freshness badge. Both thresholds are read off the answer, so nothing here goes stale when
     somebody changes them, and a stamp nobody could read says so rather than reading as fresh. */
  function pkoFreshBadge(at, rules) {
    if (!at) return '<span class="pkt-badge">not read yet</span>';
    var d = new Date(String(at).replace(' ', 'T') + (/[Zz]|[+-]\d\d:?\d\d$/.test(String(at)) ? '' : 'Z'));
    if (isNaN(d.getTime())) return '<span class="pkt-badge">reading time not understood</span>';
    var mins = Math.round((Date.now() - d.getTime()) / 60000);
    var amber = num(rules && rules.amber_min), red = num(rules && rules.red_min);
    if (red != null && mins > red) return '<span class="pkt-badge red">' + cnt(mins) + ' min old</span>';
    if (amber != null && mins > amber) return '<span class="pkt-badge amber">' + cnt(mins) + ' min old</span>';
    return '';
  }
  /* `label` is what the reader sees; `regLabel` is the LOOKUP the explainer box matches on and must
     stay as it is when the wording changes. `listKey` opens the listings behind the figure. */
  function pkoTile(label, value, detail, regLabel, asOf, asOfAt, rules, listKey) {
    return '<div class="pkt-kpi' + (listKey ? ' click' : '') + '"' +
      (listKey ? ' data-pkolist="' + esc(listKey) + '" title="show the listings behind this figure"' : '') + '>' +
      '<div class="k">' + esc(label) + reg(regLabel, 'how') + '</div>' +
      '<div class="v">' + value + '</div>' +
      '<div class="d">' + detail + '</div>' +
      '<div class="pkt-asof">' + (asOf ? 'as of ' + esc(String(asOf)) + ' UK' : 'no reading yet') +
      pkoFreshBadge(asOfAt, rules) + '</div></div>';
  }

  function pkoParams() {
    var q = adtPeriodParams(PK.pkoPeriod);
    q.cohort = PK.band && PK_BANDS[PK.band] ? PK_BANDS[PK.band].cohort : 'peak';
    if (PK.account) q.account = PK.account;
    return q;
  }
  function loadPkoPlan(quiet) {
    return api('adtoolPlan', pkoParams()).then(function (D) {
      PK.pkoPlan = D || {};
      var B = OVB();
      if (!$('pkoHero')) return;
      $('pkoHero').innerHTML = B ? B.hero(PK.pkoPlan) : '<div class="pkt-empty">The Overview blocks are not loaded, so this section cannot draw them.</div>';
      adtPeriodEcho('pkoBar', D && D.period);
    }).catch(function (e) {
      if (!quiet && $('pkoHero')) $('pkoHero').innerHTML = '<div class="pkt-panel"><h3>Not available</h3><div class="pkt-sub">' + esc((e && e.message) || 'This block could not load.') + '</div></div>';
      throw e;
    });
  }
  function loadPkoCmd(quiet) {
    var co = PK.band && PK_BANDS[PK.band] ? PK_BANDS[PK.band].cohort : 'peak';
    return api('adtoolCommand', PK.account ? { account: PK.account, cohort: co } : { cohort: co }).then(function (D) {
      PK.pkoCmd = D || {};
      var B = OVB();
      if ($('pkoToday')) {
        $('pkoToday').innerHTML = B
          ? (B.today(PK.pkoCmd) + B.byAccount(PK.pkoCmd) + B.slots(PK.pkoCmd) + (PK.band ? '' : B.hourly(PK.pkoCmd)) + B.foot(PK.pkoCmd))
          : '<div class="pkt-empty">The Overview blocks are not loaded, so this section cannot draw them.</div>';
      }
      pkoPaintExtras();
      if (PK.band) pkHoursMount();
    }).catch(function (e) {
      if (!quiet && $('pkoToday')) $('pkoToday').innerHTML = '<div class="pkt-panel"><h3>Not available</h3><div class="pkt-sub">' + esc((e && e.message) || 'Today could not load.') + '</div></div>';
      throw e;
    });
  }
  function pkoPaintExtras() {
    var el = $('pkoExtra'); if (!el) return;
    /* the four peak-list figures are about typed hours and a switch; the all-day listings have neither */
    if (PK.band === 'allday') { el.innerHTML = ''; return; }
    el.innerHTML = pkoExtras(PK.pkoCmd || {});
    pkoWire();
  }

  /* ONE extra row of tiles: the four figures that mean something for this list and for nothing else. */
  function pkoExtras(D) {
    var X = D && D.peak_extras;
    if (!X) return '<div class="pkt-panel"><h3>The peak list in figures</h3><div class="pkt-empty">This answer carries no figures of its own for the list, so none is shown.</div></div>';
    var RU = X.freshness_rules || D.freshness_rules || null;
    var L = X.listings || {}, H = X.hours_today || {}, A = X.spend_avoided_off_hours || {}, S = X.sales_in_vs_out || {};
    var W = S.windows || {};
    var byAcct = (L.by_account || []).map(function (a) { return esc(String(a && a.account)) + ' ' + cnt(a && a.n); }).join(' · ');
    var inOut = function (k) { var w = W[k]; return w ? cnt(w.in_orders) + ' in / ' + cnt(w.out_orders) + ' out' : '—'; };
    var inOutUnits = function (k) { var w = W[k]; return w ? cnt(w.in_units) + ' units in / ' + cnt(w.out_units) + ' out' : ''; };
    return '<div class="pkt-panel"><h3>The peak list in figures</h3>' +
      '<div class="pkt-sub">Four figures that belong to this list alone. Each says when it was last read, and a tile ' +
      'opens the listings behind it.</div>' +
      '<div class="pkt-kpis">' +
      pkoTile('Listings on peak', cnt(L.total),
        (byAcct || 'no account on the rows') +
        (L.switching == null ? '' : '<br>' + cnt(L.switching) + ' set to switch ' + plural(L.switching, 'itself', 'themselves') + ' with hours we can read') +
        (n0(L.without_readable_hours) > 0 ? '<br>' + cnt(L.without_readable_hours) + ' with hours we cannot read' : '') +
        (n0(L.taken_off_and_kept) > 0 ? '<br>' + cnt(L.taken_off_and_kept) + ' taken off and kept as a record' : ''),
        'listings on peak', L.as_of, L.as_of_at, RU, 'all') +
      pkoTile('Hours on and off today', hrs(H.on_elapsed) + ' on',
        hrs(H.off_elapsed) + ' off so far, across ' + cnt(H.listings) + ' ' + plural(H.listings, 'listing', 'listings') +
        '<br>' + hrs(H.on_planned) + ' on and ' + hrs(H.off_planned) + ' off still to come' +
        (n0(H.listings_left_to_a_person) > 0 ? '<br>' + cnt(H.listings_left_to_a_person) + ' left to a person, so not counted' : ''),
        'hours on and off', H.as_of, H.as_of_at, RU, 'switching') +
      pkoTile('Spend avoided in off hours', A.avoided_per_day == null ? '—' : gbp(A.avoided_per_day) + ' a day',
        pkoAvoidedDetail(A), 'spend avoided', A.as_of, A.as_of_at, RU, 'avoided') +
      pkoTile('Sales in and out of the peak', inOut('today'),
        (inOutUnits('today') ? inOutUnits('today') + ' today<br>' : '') +
        '7 days ' + inOut('d7') + '<br>28 days ' + inOut('d28') +
        (n0(S.listings_without_readable_hours) > 0 ? '<br>' + cnt(S.listings_without_readable_hours) + ' left out: hours we cannot read' : ''),
        'sales in and out of the peak', S.as_of, S.as_of_at, RU, 'sales') +
      '</div>' +
      pkoRecon(D.reconcile) + pkoNotFromEbay(X) + pkoListPanel() + '</div>';
  }
  function pkoAvoidedDetail(A) {
    var bits = [];
    if (A.before_per_day != null && A.now_per_day_compared != null) {
      bits.push(gbp(A.before_per_day) + ' a day before they joined against ' + gbp(A.now_per_day_compared) + ' a day now');
    }
    if (A.now_per_day != null) bits.push(gbp(A.now_per_day) + ' a day outside their hours across the whole list');
    if (A.today && A.today.off_spend != null) bits.push(gbp(A.today.off_spend) + ' outside their hours today');
    if (A.listings_with_before_data != null && A.listings != null) {
      bits.push(cnt(A.listings_with_before_data) + ' of the ' + cnt(A.listings) + ' we can see hours for have figures from before they joined' +
        (n0(A.days_observed_before) > 0 ? ', up to ' + cnt(A.days_observed_before) + ' ' + plural(A.days_observed_before, 'day', 'days') + ' of them' : ''));
    }
    if (A.note) bits.push('<span class="pkt-sm2">' + esc(String(A.note)) + '</span>');
    return bits.length ? bits.join('<br>') : '<span class="pkt-sm2">Nothing has been read for these listings yet.</span>';
  }
  /* THE CHECK, in one line. The section's claim is that it is the Overview over fewer listings, so
     the same listings' own rows have to come to the same money. The engine works it out; this
     prints it, and prints the difference when there is one rather than only saying no. */
  function pkoRecon(R) {
    if (!R || typeof R !== 'object') return '';
    if (R.equal == null || R.equal2 == null) {
      return '<div class="pkt-recon">These totals could not be checked against the same listings’ figures on the Overview: one of the two reads is not available.</div>';
    }
    var ok = R.equal === true && R.equal2 === true;
    var diff = R.equal === true ? R.difference_period : R.difference;
    return '<div class="pkt-recon' + (ok ? '' : ' bad') + '">These totals equal the same listings’ figures on the Overview: <b>' +
      (ok ? 'yes (to the penny)' : 'no (difference ' + esc(gbp(Math.abs(n0(diff)))) + ')') + '</b>' +
      (R.period && R.period.from ? ' <span class="pkt-sm2">today, and ' + esc(String(R.period.label || 'the window')).toLowerCase() + ' ' + esc(String(R.period.from)) + ' to ' + esc(String(R.period.to)) + '</span>' : '') +
      '</div>';
  }
  /* WHERE eBay GIVES US NOTHING, the page says so rather than letting a figure stand for something
     it is not. The lines come from the engine, so they cannot drift from what it actually did. */
  function pkoNotFromEbay(X) {
    var L = X && X.not_from_ebay;
    if (!Array.isArray(L) || !L.length) return '';
    return '<div class="pkt-rules"><b>What eBay does not give us.</b> ' +
      L.map(function (t) { return esc(String(t)); }).join(' ') + '</div>';
  }
  /* THE LISTINGS BEHIND A FIGURE. The rows are the page's own peak-list rows, narrowed by the same
     condition the engine counted on, and each one is the portal's standard listing cell, so the
     hand-off to a listing is the one route handler every listing row in this tool uses and every
     row keeps its History link. */
  var PKO_LISTS = {
    all: ['Every listing on the list now', function () { return true; }],
    switching: ['The listings set to switch themselves, with hours we can read', function (r) { var p = parsedRanges(r); return !!Number(r.auto) && !!(p && p.length); }],
    avoided: ['The listings whose off-hour money we can see, which needs hours we can read', function (r) { var p = parsedRanges(r); return !!(p && p.length); }],
    sales: ['The listings whose orders we can place inside or outside their hours', function (r) { var p = parsedRanges(r); return !!(p && p.length); }]
  };
  function pkoListPanel() {
    var key = String(PK.pkoList || '');
    var spec = PKO_LISTS[key];
    if (!spec) return '';
    var rows = manual().filter(spec[1]);
    return '<div class="pkt-form"><h4>' + esc(spec[0]) + '</h4>' +
      (rows.length
        ? rows.map(function (r) { return '<div class="pkt-row">' + adtProductCell(r) + '</div>'; }).join('')
        : '<div class="pkt-empty">No listing on the list meets that just now.</div>') +
      '<div style="margin-top:10px"><button type="button" class="pkt-btn ghost" data-pkoclose="1">Close</button></div></div>';
  }
  function pkoWire() {
    var box = $('pkoExtra'); if (!box) return;
    var i, ts = box.querySelectorAll('[data-pkolist]');
    for (i = 0; i < ts.length; i++) ts[i].onclick = function () {
      var k = this.getAttribute('data-pkolist') || '';
      PK.pkoList = (PK.pkoList === k) ? '' : k;
      pkoPaintExtras();
    };
    var cs = box.querySelectorAll('[data-pkoclose]');
    for (i = 0; i < cs.length; i++) cs[i].onclick = function () { PK.pkoList = ''; pkoPaintExtras(); };
  }

  /* ══ 27 Nov (owner): THE RULE ON EACH BAND PAGE, THE RERUN BOX, THE CENTRE-STYLE ROWS ═══════
     "In the Morning Peak time any listing that goes over £2.00 without generating a sale is paused;
     the same listing is rerun the second and third day, each time paused after it crosses £2.00
     without sales; after the third day those listings are put under the Rerun box, where Management
     only can decide to run them again the next day." Evening £3.00, All day £5.00. The engine judges
     and pauses (adtPeakStopLossRun); these blocks print what it did and carry Management's one
     decision (adtoolPeakRerun). ══ */
  function mayDecide() { var u = (typeof STATE !== 'undefined' && STATE && STATE.user) || {}; var r = String(u.role || ''); return r === 'Management' || r === 'Ops Head' || !!u.super; }
  function bandLimit(b) { var L = (PK.data && PK.data.band_limits) || {}; var v = num(L[b]); return v == null ? null : v; }
  function bandRuleLine(B) {
    if (PK.band === 'allday') {
      return '<div class="pkt-rules"><b>Information only.</b> These are the listings with a live cost-per-click ad that are not on the Morning or Evening peak list, so their CPC runs all day. ' +
        'Nothing here is decided by the system: no spending limit, no pause, no rerun. The Morning and Evening rules apply only to the listings on those lists.</div>';
    }
    var lim = bandLimit(PK.band), mx = num(PK.data && PK.data.strikes_max) || 3;
    var R = stopRules();
    var on = !R || String(R.on) === 'on';
    return '<div class="pkt-rules"><b>' + esc(B.label) + ' rule.</b> ' +
      (on ? 'A listing here that spends ' + (lim == null ? 'its limit' : '<b>\u00a3' + lim.toFixed(2) + '</b>') + ' on ads in a day without a sale is paused by the system' +
        (PK.band === 'allday' ? ' and put back on the next day' : ' and goes on again at the start of its hours the next day') +
        '. It is run again the second and third day the same way. On its ' + cnt(mx) + (mx === 3 ? 'rd' : 'th') + ' stop it goes into the <b>Rerun box</b> below, held off, where Management alone decides that it runs again on the next day.' +
        ' The pause and the rerun go to eBay only on an account whose live-apply switch is on; elsewhere they are written down.'
        : 'The spend rule is switched off in Management, so nothing here is paused for spending.') +
      (PK.data && PK.data.band_limits_text ? ' <span class="pkt-sm">Limits in force: ' + esc(PK.data.band_limits_text) + '.</span>' : '') +
      (PK.band === 'morning' ? ' <b>New listings join by rule.</b> Every night at midnight UK the listings made live the day before are put on this list at 09-13, switching themselves; one already on the list, one a person took off, one CPC blacklisted, and the hand-worked accounts are left alone.' : '') + '</div>';
  }
  function rerunBoxPanel(B) {
    var all = ((PK.data && PK.data.rerun_box) || []).filter(function (r) { return r && String(r.band || '') === PK.band; });
    var h = '<div class="pkt-panel pk-box"><h3>Rerun box \u00b7 ' + esc(B.label) + '<span class="pkt-sm" style="margin-left:8px">' + cnt(all.length) + '</span></h3>' +
      '<div class="pkt-sub">Listings the rule has stopped on ' + cnt(num(PK.data && PK.data.strikes_max) || 3) + ' days. They stay off until Management says they run again on the next day; then their stops are counted afresh.' +
      (mayDecide() ? '' : ' Only Management can decide here.') + '</div>';
    if (!PK.data) return h + '<div class="pkt-empty">Loading\u2026</div></div>';
    if (!all.length) return h + '<div class="pkt-empty">Nothing is waiting in the Rerun box' + (PK.account ? ' for ' + esc(PK.account) : '') + '.</div></div>';
    h += '<div class="pkt-scroll"><table class="pkt-tbl"><thead><tr><th>Listing</th><th>Stopped on</th><th class="r">Strikes</th><th>State</th><th></th></tr></thead><tbody>' +
      all.map(function (r) {
        var S = r.rule || {}, days = (S.all_days || S.days || []);
        return '<tr><td>' + adtProductCell(r) + (r.hours ? '<div class="pkt-sm2">hours ' + esc(r.hours) + ' UK</div>' : '<div class="pkt-sm2">advertised all day</div>') + '</td>' +
          '<td>' + (days.length ? days.map(function (d) { return esc(String(d).slice(5)); }).join(', ') : '\u2014') + '</td>' +
          '<td class="r"><b>' + cnt(S.strikes) + '</b> of ' + cnt(S.max) + '</td>' +
          '<td>' + (S.waiting ? '<span class="pkt-mark">runs again on ' + esc(S.run_day) + '</span>' + (S.decided_by ? '<div class="pkt-sm2">decided by ' + esc(S.decided_by) + '</div>' : '') : '<span class="pkt-badge amber">held off \u00b7 waiting for Management</span>') + '</td>' +
          '<td>' + (mayDecide() && !S.waiting ? '<button class="pkt-btn" data-pkrerun="' + esc(String(r.item_id)) + '" title="run this listing again tomorrow; its stops are counted again from then">Run again tomorrow</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    return h + '</div>';
  }
  /* the page's listings: the morning or evening rows of the list, or the all-day ones */
  function bandRowsBase() {
    if (PK.band === 'allday') {
      var D = PK.data || {}, all = (D.all_day || []).filter(function (r) { return r && typeof r === 'object'; });
      return PK.allMode === 'best' ? all.filter(function (r) { return r.best; }) : all;
    }
    return manual();
  }
  /* the system's suggestions, by listing, for the All day rows (they were the old page's first tab) */
  function suggestedById() {
    var o = {}; suggested().forEach(function (r) { if (r.item_id) o[String(r.item_id)] = r; }); return o;
  }
  /* the suggestion's hours in the form a save takes (17-22): run bands are inclusive hours */
  function pkSuggestHours(r) {
    var pad = function (n) { n = Number(n); return (n < 10 ? '0' : '') + n; };
    var run = ((r && r.run) || []).filter(function (p) { return Array.isArray(p) && p.length >= 2; }).slice(0, 3);
    if (run.length) return run.map(function (p) { return pad(p[0]) + '-' + pad(Math.min(24, Number(p[1]) + 1)); }).join(',');
    var s = num(r && r.peak_slot);
    return s == null ? '' : (['00-06', '06-12', '12-17', '17-24'][s] || '');
  }
  function blacklistRows() { return ((PK.data && PK.data.blacklist) || []).filter(function (r) { return r && typeof r === 'object'; }); }
  function bandRows() {
    if (PK.view === 'stopped') return bandRowsBase().filter(function (r) { return !!r.stopped_today; });
    if (PK.view === 'blacklist') return blacklistRows();
    if (PK.view === 'held_off' || PK.view === 'held_on') { var hv = PK.view.slice(5); return bandRowsBase().filter(function (r) { return String(r.hold || '') === hv; }); }
    if (PK.view === 'suggested') { var sg = suggestedById(); return bandRowsBase().filter(function (r) { return !!sg[String(r.item_id)]; }); }
    return bandRowsBase();
  }
  /* 28 Nov (owner): two boxes after the overview tiles — the listings paused today by the spend rule,
     and the CPC blacklist — each a button that brings exactly those listings up below */
  function pkTilesPaint() {
    var host = $('pktTiles'); if (!host) return;
    if (!PK.band) { host.innerHTML = ''; return; }
    var stopped = bandRowsBase().filter(function (r) { return !!r.stopped_today; }).length, bl = blacklistRows().length;
    var heldOff = bandRowsBase().filter(function (r) { return String(r.hold || '') === 'off'; }).length;
    var heldOn = bandRowsBase().filter(function (r) { return String(r.hold || '') === 'on'; }).length;
    var sgm = suggestedById(), suggN = bandRowsBase().filter(function (r) { return !!sgm[String(r.item_id)]; }).length;
    var tile = function (key, k, v, d, cls) {
      var on = PK.view === key;
      return '<div class="pkt-kpi click' + (on ? ' on' : '') + '" data-pkview="' + key + '" title="' + (on ? 'show every listing again' : 'show these listings below') + '">' +
        '<div class="k">' + k + '</div><div class="v ' + (cls || '') + '">' + v + '</div><div class="d">' + d + (on ? ' \u00b7 <b>showing below \u00b7 click to show all</b>' : ' \u00b7 click to show them') + '</div></div>';
    };
    host.innerHTML = '<div class="pk-tiles">' +
      (PK.band === 'allday' ? '' : tile('stopped', 'Paused today by the spend rule', cnt(stopped), 'spent the limit on ads today without a sale', stopped ? 'pk-bad' : '')) +
      (PK.band === 'allday' ? '' : tile('held_off', 'Held off', cnt(heldOff), 'paused all day by a person, whatever its hours say', heldOff ? 'pk-warn' : '')) +
      (PK.band === 'allday' ? '' : tile('held_on', 'Held on', cnt(heldOn), 'running all day by a person, whatever its hours say', heldOn ? 'pk-warn' : '')) +
      (PK.band === 'allday' ? tile('suggested', 'System suggests peak hours', cnt(suggN), 'their units sell mostly in one part of the day; each row offers the suggested hours', '') : '') +
      tile('blacklist', 'CPC blacklisted', cnt(bl), 'never turned on in any CPC campaign, never picked by automation, until a person takes it off', bl ? 'pk-warn' : '') + '</div>';
    var ts = host.querySelectorAll('[data-pkview]');
    for (var i = 0; i < ts.length; i++) ts[i].onclick = function () {
      var k = this.getAttribute('data-pkview'); PK.view = PK.view === k ? '' : k; draw();
      var p = $('pktRows'); if (p && PK.view) { try { p.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
    };
  }
  function bandRowsPanel(B) {
    var D = PK.data || {}, rows = bandRows();
    var h = '<div class="pkt-panel"><h3>' + esc(B.label) + ' \u00b7 ' + (PK.view === 'stopped' ? 'paused today by the spend rule' : PK.view === 'blacklist' ? 'the CPC blacklist' : PK.view === 'held_off' ? 'held off by a person' : PK.view === 'held_on' ? 'held on by a person' : PK.view === 'suggested' ? 'the system suggests peak hours for these' : 'the listings') + '</h3>' +
      '<div class="pkt-sub">' + (PK.band === 'allday'
        ? 'Every listing with a live cost-per-click ad that is not on the Morning or Evening peak list, so its CPC runs all day (it is, in effect, held on). No hours rule switches these. Each row can be put on the Morning or Evening list (or at the hours the system suggests), and the <b>CPC blacklist</b> button pauses its CPC ads for good, which is how an all-day listing is held off. <b>Best performing</b> marks the ones with ' + cnt(num(D.all_day_best_units) == null ? 50 : num(D.all_day_best_units)) + ' or more units sold through a CPC campaign.'
        : 'The listings on the list whose hours fall in the ' + PK.band + (PK.band === 'morning' ? ', plus any row whose hours cross both peaks or have no hours yet' : ', plus any row whose hours start in the evening and cross both peaks') + '. Each row carries its controls: <b>Automatic / Hold on / Hold off</b>, Change hours, Change campaign, Move to the other peak, Remove, and CPC blacklist. Each is drawn as the Ads command centre draws it, with its Product history and its 24-hour box.') + '</div>';
    if (PK.band === 'allday' && PK.data) {
      var all = (D.all_day || []), best = all.filter(function (r) { return r && r.best; });
      h += '<div class="pkt-chips" style="margin:0 0 10px">' +
        '<button class="pkt-chip' + (PK.allMode === 'best' ? ' on' : '') + '" data-pkall="best">Best performing<span class="n" style="margin-left:6px">' + cnt(best.length) + '</span></button>' +
        '<button class="pkt-chip' + (PK.allMode === 'all' ? ' on' : '') + '" data-pkall="all">Every all-day listing<span class="n" style="margin-left:6px">' + cnt(all.length) + '</span></button></div>';
    }
    if (!PK.data) return h + '<div class="pkt-empty">Loading\u2026</div></div>';
    h += '<div class="pkt-sub2" id="pktCount">' + bandCountText() + '</div>';
    return h + '<div id="pktRows"><div class="pkt-empty">Reading the board\u2026</div></div></div>';
  }
  /* the line under a listing's title: its hours, its limit, its strikes, what happened today, and the controls */
  function bandRowLine(m) {
    var S = m.rule || {}, lim = num(S.limit_gbp), parts = [];
    parts.push(PK.band === 'allday' ? 'CPC all day \u00b7 not on the Morning or Evening peak' : 'hours <b>' + esc(String(m.hours || '')) + '</b> UK');
    if (lim != null && PK.band !== 'allday') parts.push('limit \u00a3' + lim.toFixed(2) + ' without a sale');
    if (m.stopped_today) { var st = m.stopped_today; parts.push('<b style="color:var(--bad)">stopped today</b>' + (num(st.spend) != null ? ' at \u00a3' + Number(st.spend).toFixed(2) : '') + (st.mode === 'live' ? ' \u00b7 sent to eBay' : st.mode ? ' \u00b7 ' + esc(st.mode) : '')); }
    if (S.why && PK.band !== 'allday') parts.push((S.boxed ? '<b style="color:var(--warn)">Rerun box</b> \u00b7 ' : '') + esc(S.why));
    /* 20 Dec (owner, PPC Final Rules): the rules' own state for this row — Waiting for revision and the rest */
    if (m.ppc && m.ppc.label) parts.push('<b style="color:' + (m.ppc.kind ? 'var(--warn)' : 'var(--text-2)') + '" title="' + esc(String(m.ppc.reason || '')) + '">PPC rules \u00b7 ' + esc(String(m.ppc.label)) + '</b>' + (m.ppc.rev1_due && !m.ppc.kind && /^new/.test(String(m.ppc.stage)) ? ' \u00b7 first revision due ' + esc(String(m.ppc.rev1_due)) : ''));
    if (m.best) parts.push('<span class="pkt-mark">best performing \u00b7 ' + cnt(m.cpc_units) + ' sold via CPC</span>');
    var bl = m.cpc_blacklisted ? (m.blacklist || { by: m.added_by, at: m.added_at, note: m.note }) : null;
    if (bl) parts.push('<b style="color:var(--warn)">CPC BLACKLISTED</b>' + (bl.by ? ' by ' + esc(String(bl.by).split('@')[0]) : '') + (bl.at ? ' on ' + esc(String(bl.at).slice(0, 10)) : '') + (bl.note ? ' \u00b7 ' + esc(bl.note) : ''));
    var acts = '';
    acts += bl ? '<button class="minibtn" data-pkunbl="' + esc(String(m.item_id)) + '" title="a person taking it off: its hours, schedule and the rules apply again">Take off the blacklist</button>'
      : '<button class="minibtn" data-pkbl="' + esc(String(m.item_id)) + '" title="pause every live CPC ad now and never turn it on again in any CPC campaign until a person takes it off">CPC blacklist</button>';
    var mid = esc(String(m.item_id));
    if (PK.band !== 'allday') {
      /* 11 Dec (owner): everything the old Peak time listings page did for a row is on the row now —
         the hold, new hours, the campaign, and moving it to the other part of the day */
      if (pkBandOf(m.hours) !== PK.band) parts.push('<b style="color:var(--warn)">' + (pkBandOf(m.hours) === 'none' ? 'no hours yet · press Change hours' : 'hours cross both peaks · listed under its first stretch') + '</b>');
      var hold = String(m.hold == null ? '' : m.hold);
      if (hold === 'on' || hold === 'off') parts.push('<b style="color:var(--warn)">HELD ' + hold.toUpperCase() + '</b>' + (PK.holdBy[String(m.item_id)] ? ' by ' + esc(String(PK.holdBy[String(m.item_id)].by).split('@')[0]) : ''));
      if (hold) {
        acts += '<span class="pk-holdbar" title="Automatic: its hours switch it. Hold on: runs all day. Hold off: paused all day.">' +
          [['auto', 'Automatic'], ['on', 'Hold on'], ['off', 'Hold off']].map(function (o) {
            return '<button class="minibtn' + (hold === o[0] ? ' on' : '') + '" data-pkhold="' + esc(String(m.item_id) + '|' + o[0]) + '"' + (hold === o[0] || PK.holdBusy === String(m.item_id) ? ' disabled' : '') + '>' + o[1] + '</button>';
          }).join('') + '</span>';
      }
      acts += '<button class="minibtn" data-pkedit="' + mid + '">Change hours</button>';
      acts += '<button class="minibtn" data-pkcampedit="' + mid + '">Change campaign</button>';
      var other = PK.band === 'morning' ? PK_BANDS.evening : PK_BANDS.morning;
      acts += '<button class="minibtn" data-pkmove="' + mid + '" title="save it at ' + other.hours + ', the ' + other.label + ' hours, keeping its campaign and note">Move to ' + (PK.band === 'morning' ? 'Evening' : 'Morning') + ' ' + other.hours + '</button>';
      acts += '<button class="minibtn" data-pkrm="' + mid + '">Remove</button>';
    } else {
      var sg = suggestedById()[String(m.item_id)], sgh = sg ? pkSuggestHours(sg) : '';
      if (sg) parts.push('<span class="pkt-mark">system suggests ' + esc(sgh || slotName(sg)) + ' UK · ' + shareOf(sg) + ' of its units sell then</span>');
      if (sgh) acts += '<button class="minibtn" data-pkaddh="' + esc(String(m.item_id) + '|' + sgh) + '" title="put it on the peak list at the hours its own sales point to">Add at suggested ' + esc(sgh) + '</button>';
      acts += '<button class="minibtn" data-pkaddh="' + esc(String(m.item_id) + '|' + PK_BANDS.morning.hours) + '" title="put it on the Morning peak list, switched by the system">Add to Morning ' + PK_BANDS.morning.hours + '</button>';
      acts += '<button class="minibtn" data-pkaddh="' + esc(String(m.item_id) + '|' + PK_BANDS.evening.hours) + '" title="put it on the Evening peak list, switched by the system">Add to Evening ' + PK_BANDS.evening.hours + '</button>';
    }
    if (S.boxed && !S.waiting && mayDecide()) acts += '<button class="minibtn" data-pkrerun="' + esc(String(m.item_id)) + '">Run again tomorrow</button>';
    acts += pkGraphButtons();
    return '<div class="pk-rline">' + parts.join(' \u00b7 ') + acts + '</div>';
  }
  /* 24 Dec (owner): the history-only switch, remembered in this browser */
  function pkHistApply(host) { host = host || $('pktRows'); if (!host) return; host.classList.toggle('pk-hist-only', !!PK.histOnly); var b = $('pktHistOnly'); if (b) { b.classList.toggle('on', !!PK.histOnly); b.textContent = PK.histOnly ? 'Product history only \u00b7 on' : 'Product history only'; } }
  function pkHistToggle() { PK.histOnly = !PK.histOnly; try { localStorage.setItem('m98m:pkHistOnly', PK.histOnly ? '1' : '0'); } catch (e) {} pkHistApply(); }
  function bandRowsMount(B) {
    var host = $('pktRows'); if (!host) return;
    var hb = $('pktHistOnly'); if (hb) hb.onclick = pkHistToggle;
    if (!window.ADS_CENTRE_ROWS) { host.innerHTML = '<div class="pkt-empty">The Ads command centre\u2019s rows are not loaded on this build.</div>'; return; }
    var rows = bandRows(), byId = {}, meta = {};
    rows.forEach(function (m) { var id = String(m.item_id); byId[id] = m; meta[id] = { account: m.account, title: m.title, image: m.image }; });
    window.ADS_CENTRE_ROWS.mount(host, {
      ids: rows.map(function (m) { return String(m.item_id); }), account: PK.account || '', days: 14, meta: meta,
      line: function (id) { return byId[id] ? bandRowLine(byId[id]) : ''; },
      intro: function (id) { var m = byId[id] || {}; return 'Its Product history, in the page\u2019s own order' + (m.rule && m.rule.boxed ? ' \u2014 this listing waits in the Rerun box' : '') + ':'; },
      extra: function (id) { return '<div class="pk-h24" data-pk24="' + esc(id) + '"></div>'; },
      empty: PK.band === 'allday' ? 'No all-day listing matches.' : 'Nothing on the list with ' + PK.band + ' hours' + (PK.account ? ' for ' + PK.account : '') + '.',
      after: function (h2) { wireBandRows(h2); pkHistApply(h2); }
    });
  }
  function wireBandRows(box) {
    var i, rs = box.querySelectorAll('[data-pkrm]');
    for (i = 0; i < rs.length; i++) rs[i].onclick = function () { var id = this.getAttribute('data-pkrm'); if (confirm('Take this listing off the peak list? The row stays as a record.')) remove(id, this); };
    var ad = box.querySelectorAll('[data-pkadd]');
    for (i = 0; i < ad.length; i++) ad[i].onclick = function () { add({ item_id: this.getAttribute('data-pkadd') }, this); };
    var rr = box.querySelectorAll('[data-pkrerun]');
    for (i = 0; i < rr.length; i++) rr[i].onclick = function () { decideRerun(this.getAttribute('data-pkrerun'), this); };
    var bl1 = box.querySelectorAll('[data-pkbl]');
    for (i = 0; i < bl1.length; i++) bl1[i].onclick = function () { blacklistSet(this.getAttribute('data-pkbl'), true, this); };
    var bl0 = box.querySelectorAll('[data-pkunbl]');
    for (i = 0; i < bl0.length; i++) bl0[i].onclick = function () { blacklistSet(this.getAttribute('data-pkunbl'), false, this); };
    /* 11 Dec (owner): the old Peak time listings page's row controls, now on every band row */
    var hs = box.querySelectorAll('[data-pkhold]');
    for (i = 0; i < hs.length; i++) hs[i].onclick = function () { var p = String(this.getAttribute('data-pkhold') || '').split('|'); if (p[0] && p[1]) setHold(p[0], p[1], this); };
    var eds = box.querySelectorAll('[data-pkedit]');
    for (i = 0; i < eds.length; i++) eds[i].onclick = function () { pkOpenEdit(this.getAttribute('data-pkedit')); };
    var ces = box.querySelectorAll('[data-pkcampedit]');
    for (i = 0; i < ces.length; i++) ces[i].onclick = function () { pkOpenCamp(this.getAttribute('data-pkcampedit')); };
    var mv = box.querySelectorAll('[data-pkmove]');
    for (i = 0; i < mv.length; i++) mv[i].onclick = function () { pkMove(this.getAttribute('data-pkmove'), this); };
    var ah = box.querySelectorAll('[data-pkaddh]');
    for (i = 0; i < ah.length; i++) ah[i].onclick = function () { var p = String(this.getAttribute('data-pkaddh') || '').split('|'); pkAddAt(p[0], p[1], this); };
    var gb = box.querySelectorAll('[data-pkg]');
    for (i = 0; i < gb.length; i++) gb[i].onclick = function () { pkGraphPick(this.getAttribute('data-pkg')); };
    /* the page's standing choice applies to rows drawn after it was made */
    pkGraphApply($('pktRows'));
  }
  function blacklistSet(id, on, el) {
    if (!id) return;
    var note = '';
    if (on) { note = prompt('CPC blacklist this listing? Every live cost-per-click ad is paused now, and nothing turns it on again in any CPC campaign until a person takes it off.\n\nA short reason (optional):'); if (note === null) return; }
    else if (!confirm('Take this listing off the CPC blacklist? Its hours, its schedule and the rules apply to it again from the next tick.')) return;
    if (el) { el.disabled = true; el.textContent = '\u2026'; }
    api('adtoolCpcBlacklist', { item_id: id, on: !!on, note: String(note || '').slice(0, 300) }).then(function (R) {
      toast((R && R.note_to_reader) || (on ? 'CPC blacklisted.' : 'Taken off the blacklist.'));
      return load(true);
    }).catch(function (e) { if (el) { el.disabled = false; el.textContent = on ? 'CPC blacklist' : 'Take off the blacklist'; } toast((e && e.message) || 'That did not go through.'); });
  }
  function decideRerun(id, el) {
    if (!id) return;
    if (!confirm('Run this listing again tomorrow? It stays off today; from tomorrow its stops are counted afresh.')) return;
    if (el) { el.disabled = true; el.textContent = '\u2026'; }
    api('adtoolPeakRerun', { item_id: id, band: PK.band }).then(function (R) {
      toast((R && R.note_to_reader) || 'Decided: it runs again tomorrow.');
      return load(true);
    }).catch(function (e) { if (el) { el.disabled = false; el.textContent = 'Run again tomorrow'; } toast((e && e.message) || 'The decision did not go through.'); });
  }
  /* THE 24-HOUR CHART (30 Nov, owner): "present it the same way as the All-time daily chart, but every
     figure the reflection of the 24 hours, with Today / Yesterday / one week / week / month on offer".
     The same bars as the daily chart — units sold green, ad spend red, the average per day white, the
     figure on every bar — over the 24 UK hours, summed across the window chosen on the chips. Read per
     listing from the hourly roll-up (adtoolHourWindow with item_id), one listing after another, kept
     while the page is open; the listing's own hours are shaded. */
  var H24_WINS = [['today', 'Today'], ['yesterday', 'Yesterday'], ['d7', 'One week'], ['last_week', 'Last week'], ['d30', 'One month'], ['this_month', 'This month']];
  function h24Win(id) { PK.h24Win = PK.h24Win || {}; return PK.h24Win[id] || PK.h24WinAll || 'd7'; }
  /* 30 Nov (owner, in his words): "three boxes, named for the two bars and a third for both. Nothing shows
     until I press one; press All-time daily and that bar shows, press 24 hours and that one shows, press
     the third and I see both at once." The graphs keep their own window chips inside them. */
  var PK_GVIEWS = [['daily', 'All-time daily'], ['h24', '24 hours'], ['both', 'Both graphs']];
  function pkGraphButtons() {
    return '<span class="pk-gbar">' + PK_GVIEWS.map(function (g) { return '<button class="minibtn pk-gbtn' + (PK.gview === g[0] ? ' on' : '') + '" data-pkg="' + g[0] + '" title="' + (g[0] === 'both' ? 'show both graphs under every listing' : 'show the ' + g[1] + ' graph under every listing') + '">' + esc(g[1]) + '</button>'; }).join('') + '</span>';
  }
  function pkGraphApply(host) {
    host = host || $('pktRows'); if (!host) return;
    var v = PK.gview || 'none';
    host.classList.toggle('pk-g-none', v === 'none');
    host.classList.toggle('pk-g-daily', v === 'daily');
    host.classList.toggle('pk-g-h24', v === 'h24');
    host.classList.toggle('pk-g-both', v === 'both');
    Array.prototype.forEach.call(host.querySelectorAll('[data-pkg]'), function (b) { b.classList.toggle('on', b.getAttribute('data-pkg') === v); });
    /* the 24-hour charts are read only once they are on show; a chart drawn while hidden has no width */
    if (v === 'h24' || v === 'both') { h24Load(host); }
    if (v === 'daily' || v === 'both') { try { if (window.echarts) Array.prototype.forEach.call(host.querySelectorAll('[data-ac-daily]'), function (el) { var i2 = window.echarts.getInstanceByDom(el); if (i2) i2.resize(); }); } catch (e) {} }
  }
  function pkGraphPick(v) {
    PK.gview = (v === PK.gview) ? 'none' : v;   /* pressing the lit one puts the graphs away again */
    pkGraphApply();
  }
  function h24Shell(id) {
    var w = h24Win(id);
    return '<div class="t">24 hours \u00b7 <span style="color:#5fd49a">units sold</span>, <span style="color:#ff8a73">ad spend</span> and the <span style="color:#d7dde6">average per day</span> by UK hour \u00b7 its hours shaded</div>' +
      '<div class="pk-h24-bar">' + H24_WINS.map(function (x) { return '<button type="button" class="pkt-chip' + (w === x[0] ? ' on' : '') + '" data-pk24win="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<span class="k" data-pk24-lab style="margin:0 0 0 8px"></span></div>' +
      '<div class="pk-h24-c" data-pk24-c="' + esc(id) + '"><div class="k">Reading the hours\u2026</div></div><div class="k" data-pk24-note></div>';
  }
  function h24Rows(m) {
    var inH = {}, rs = m && m.hours ? String(m.hours).split(',') : [];
    rs.forEach(function (p) { var mm = /^(\d{1,2})\s*-\s*(\d{1,2})$/.exec(p.trim()); if (!mm) return; var a = Number(mm[1]), b = Number(mm[2]), x = a, guard = 0; while (x !== b && guard++ < 24) { inH[x] = 1; x = (x + 1) % 24; } });
    return inH;
  }
  function h24Draw(box, id, W, m) {
    var c = box.querySelector('[data-pk24-c]'), lab = box.querySelector('[data-pk24-lab]'), note = box.querySelector('[data-pk24-note]');
    if (!c) return;
    var hs = Array.isArray(W && W.hours) ? W.hours : [], by = {};
    hs.forEach(function (h) { by[Number(h.hour_uk)] = h; });
    var days = Math.max(1, num(W && W.days_with_data) || 0), per = (W && W.period) || {};
    if (lab) lab.textContent = (per.label || '') + (per.from ? ' \u00b7 ' + (per.from === per.to ? per.from : per.from + ' \u2192 ' + per.to) : '') + (days > 1 ? ' \u00b7 ' + days + ' days with hours' : '');
    var units = [], spend = [], avg = [], x = [], tu = 0, ts = 0, i;
    for (i = 0; i < 24; i++) { var h = by[i] || {}; var u = num(h.units) || 0, s = num(h.spend) || 0; units.push(u); spend.push(Math.round(s * 100) / 100); avg.push(Math.round(s / days * 100) / 100); x.push(clock(i)); tu += u; ts += s; }
    if (!hs.length) { c.innerHTML = '<div class="k">Nothing is recorded by the hour for this listing over ' + esc(String(per.label || 'this window').toLowerCase()) + '.</div>'; if (note) note.textContent = ''; return; }
    var inH = h24Rows(m), areas = [], start = null;
    for (i = 0; i <= 24; i++) { var on = i < 24 && inH[i]; if (on && start === null) start = i; if (!on && start !== null) { areas.push([{ xAxis: clock(start) }, { xAxis: clock(i - 1) }]); start = null; } }
    var A = window.ADT_DAILY;
    var draw = function () {
      if (!window.echarts) { c.innerHTML = '<div class="k">The chart library did not load.</div>'; return; }
      c.innerHTML = ''; c.style.height = '230px';
      var inst = window.echarts.getInstanceByDom(c) || window.echarts.init(c, null, { renderer: 'canvas' });
      var money = function (v) { return v > 0 ? '\u00a3' + Number(v).toFixed(2) : ''; };
      var lbl = function (f, color) { return { show: true, position: 'top', color: color, fontSize: 9, fontWeight: 700, formatter: function (p2) { return f(p2.value); } }; };
      inst.setOption({
        backgroundColor: 'transparent', animation: false,
        grid: { left: 44, right: 50, top: 34, bottom: 26 },
        tooltip: { trigger: 'axis', backgroundColor: 'rgba(4,6,10,.92)', borderColor: 'rgba(255,255,255,.14)', textStyle: { color: '#fff', fontSize: 12 }, formatter: function (ps) { var k = ps && ps.length ? ps[0].dataIndex : 0; return clock(k) + ' UK' + (inH[k] ? ' \u00b7 inside its hours' : '') + '<br>' + units[k] + ' unit' + (units[k] === 1 ? '' : 's') + ' sold<br>ad spend \u00a3' + spend[k].toFixed(2) + '<br>average per day \u00a3' + avg[k].toFixed(2); } },
        legend: { top: 0, right: 0, textStyle: { color: '#9aa4b1', fontSize: 10 }, itemWidth: 10, itemHeight: 10, data: ['Units sold', 'Ad spend', 'Average per day'] },
        xAxis: { type: 'category', data: x, axisLine: { lineStyle: { color: 'rgba(255,255,255,.18)' } }, axisTick: { show: false }, axisLabel: { color: '#66707c', fontSize: 9, interval: 2 } },
        yAxis: [{ type: 'value', minInterval: 1, max: Math.max(2, Math.ceil(Math.max.apply(null, [0].concat(units)) * 1.25)), splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } }, axisLabel: { color: '#66707c', fontSize: 9 } },
          { type: 'value', max: Math.max(1, Math.ceil(Math.max.apply(null, [0].concat(spend, avg)) * 1.3 * 100) / 100), splitLine: { show: false }, axisLabel: { color: '#66707c', fontSize: 9, formatter: '\u00a3{value}' } }],
        series: [
          { name: 'Units sold', type: 'bar', data: units, itemStyle: { color: '#2fb170', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 9, barGap: '15%', barCategoryGap: '35%', label: lbl(function (v) { return v > 0 ? String(v) : ''; }, '#5fd49a'),
            markArea: areas.length ? { silent: true, itemStyle: { color: 'rgba(242,176,53,.12)' }, data: areas } : undefined },
          { name: 'Ad spend', type: 'bar', yAxisIndex: 1, data: spend, itemStyle: { color: '#e0563f', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 9, label: lbl(money, '#ff8a73') },
          { name: 'Average per day', type: 'bar', yAxisIndex: 1, data: avg, itemStyle: { color: 'rgba(230,236,245,.85)', borderRadius: [3, 3, 0, 0] }, barMaxWidth: 9, label: lbl(days > 1 ? money : function () { return ''; }, 'rgba(255,255,255,.85)') }
        ]
      }, true);
      inst.resize();
    };
    if (A && A.ensure) { A.ensure().then(draw)['catch'](function () { c.innerHTML = '<div class="k">The chart library did not load.</div>'; }); } else { draw(); }
    if (note) note.textContent = cnt(tu) + ' unit' + (tu === 1 ? '' : 's') + ' and \u00a3' + ts.toFixed(2) + ' of ad spend over ' + String(per.label || 'the window').toLowerCase() + (days > 1 ? ' \u00b7 average per day \u00a3' + (ts / days).toFixed(2) : '') + (W.published && W.published.before_first_reading ? ' \u00b7 \u00a3' + Number(W.published.before_first_reading).toFixed(2) + ' of overnight money has no hour and is not on the chart' : '');
  }
  function h24Fetch(box, id, m, done) {
    var win = h24Win(id), key = id + '|' + win;
    var c = PK.h24[key];
    if (c && c.data) { h24Draw(box, id, c.data, m); if (done) done(); return; }
    var p = adtPeriodParams({ key: win }); p.item_id = id;
    api('adtoolHourWindow', p).then(function (W) { PK.h24[key] = { data: W || {} }; })
      ['catch'](function (e) { PK.h24[key] = { data: null, err: (e && e.message) || 'no answer' }; })
      .then(function () {
        /* `box` is usually the chart box itself; on the first pass it may be the table around it */
        var el2 = (box.getAttribute && box.getAttribute('data-pk24') === id) ? box : box.querySelector('[data-pk24="' + id + '"]');
        if (el2 && h24Win(id) === win) {
          var r = PK.h24[key];
          if (r.data) h24Draw(el2, id, r.data, m);
          else { var cc = el2.querySelector('[data-pk24-c]'); if (cc) cc.innerHTML = '<div class="k">The hours could not be read: ' + esc(r.err || '') + '</div>'; }
        }
        if (done) done();
      });
  }
  function h24Row(id) { return manualAll().concat(((PK.data || {}).all_day) || []).concat(blacklistRows()).filter(function (x) { return String(x.item_id) === id; })[0]; }
  function h24Load(box) {
    var els = box.querySelectorAll('[data-pk24]'), ids = [], i;
    for (i = 0; i < els.length && ids.length < 80; i++) {
      var id = els[i].getAttribute('data-pk24');
      if (els[i].getAttribute('data-pk24-ready')) { var cc0 = els[i].querySelector('[data-pk24-c]'); try { var i0 = cc0 && window.echarts && window.echarts.getInstanceByDom(cc0); if (i0) i0.resize(); } catch (e) {} continue; }
      els[i].setAttribute('data-pk24-ready', '1');
      els[i].innerHTML = h24Shell(id);
      ids.push(id);
    }
    /* the chips: one listing's window at a time, and the chart redraws from the read it already holds */
    Array.prototype.forEach.call(box.querySelectorAll('[data-pk24win]'), function (b) {
      b.onclick = function () {
        var wrap = this.closest('[data-pk24]'), id2 = wrap && wrap.getAttribute('data-pk24'); if (!id2) return;
        PK.h24Win = PK.h24Win || {}; PK.h24Win[id2] = this.getAttribute('data-pk24win');
        Array.prototype.forEach.call(wrap.querySelectorAll('[data-pk24win]'), function (x) { x.classList.toggle('on', x === b); });
        var cc = wrap.querySelector('[data-pk24-c]'); if (cc) { try { var inst = window.echarts && window.echarts.getInstanceByDom(cc); if (inst) inst.dispose(); } catch (e) {} cc.innerHTML = '<div class="k">Reading the hours\u2026</div>'; }
        h24Fetch(wrap, id2, h24Row(id2));
      };
    });
    var next = function () {
      var id = ids.shift(); if (!id) return;
      var wrap = box.querySelector('[data-pk24="' + id + '"]'); if (!wrap) { next(); return; }
      h24Fetch(wrap, id, h24Row(id), next);
    };
    next();
  }

  /* the Hour by hour block, with its own 30-day picker and account chips, over this page's cohort alone */
  function pkHoursMount(tries) {
    var host = $('pktHours'); if (!host) return;
    var B = OVB(), Bd = PK_BANDS[PK.band]; if (!Bd) return;
    /* 30 Nov (owner): "the graph is not showing on a different computer" — the Overview's blocks are
       another file's; where they have not finished loading yet the block waits for them instead of
       staying blank, and says so if they never come */
    if (!B || !B.hourly) {
      var n = Number(tries || 0);
      if (n < 12) { host.innerHTML = '<div class="pkt-panel"><h3>Hour by hour</h3><div class="pkt-empty">Loading the chart\u2026</div></div>'; setTimeout(function () { pkHoursMount(n + 1); }, 700); }
      else { host.innerHTML = '<div class="pkt-panel"><h3>Hour by hour</h3><div class="pkt-empty">The chart could not load on this browser. Press Refresh; if it stays blank, reload the page.</div></div>'; }
      return;
    }
    host.innerHTML = B.hourly(PK.pkoCmd || {}, { picker: true, cohort: Bd.cohort, account: PK.account || '', accounts: accountNames(), pageKey: 'adtoolPeakHours', def: 'd30' });
    if (B.wireHour) B.wireHour();
  }

  /* ── draw and wire ────────────────────────────────────────────────────────────────────────── */
  function draw() {
    var box = $('pktBody'); if (!box) return;
    var D = PK.data || {}, C = counts(), B = PK.band && PK_BANDS[PK.band] ? PK_BANDS[PK.band] : null;
    var h = '<div class="pkt-top"><span><b>' + esc(B ? B.label : 'Peak time listings') + '</b></span><span>·</span>' +
      '<span>' + esc(PK.account || 'all accounts') + '</span><span>·</span>' +
      '<span id="pktTopN">' + topCountText() + '</span>' +
      (B ? '<span>\u00b7</span><button class="minibtn pk-hbtn' + (PK.histOnly ? ' on' : '') + '" id="pktHistOnly" title="Show only each listing\u2019s Product history under its row: the hold bar, CPC blacklist, change hours / campaign, move, remove and the graph buttons are hidden while this is on">' + (PK.histOnly ? 'Product history only \u00b7 on' : 'Product history only') + '</button>' : '') +
      (D.computed_at ? '<span>·</span><span>worked out at ' + esc(String(D.computed_at).slice(11, 16)) + ' UTC</span>' : '') + '</div>';
    if (B) {
      /* 27 Nov (owner): a band page is the rule in force, the Rerun box, the add form, and the page's
         listings drawn as the Ads command centre draws its rows, each with its Product history and
         its 24-hour box; nothing red */
      h += bandRuleLine(B);
      if (PK.band !== 'allday') h += rerunBoxPanel(B);
      if (PK.band !== 'allday') {
        /* 11 Dec: a row's Change hours / Change campaign opens HERE, in the add form's place, so one
           picker is on the page at a time (the rule the old list page kept) */
        var er = PK.edit ? pkRowOf(PK.edit) : PK.campEdit ? pkRowOf(PK.campEdit) : null;
        var who = er ? ' · ' + esc(String(er.title || '').slice(0, 70)) : '';
        h += '<div id="pktFormTop">' + (PK.edit
          ? '<div class="pkt-panel">' + pickerHtml('New hours for ' + PK.edit + who, 'pktEd', false, false) + '</div>'
          : PK.campEdit ? '<div class="pkt-panel">' + campaignForm(PK.campEdit, er) + '</div>'
          : pickerHtml('Add a listing to the ' + B.label + ' list', 'pktAdd', true, true)) + '</div>';
      }
      /* 28 Nov (owner): "build the Hour by hour graph on all peak pages, before the listings, for the
         listings in play in that peak time only" — the Overview's own block, asked for this page's cohort */
      h += '<div id="pktHours"></div>';
      h += bandRowsPanel(B);
      if (PK.band === 'morning') h += noCampPanel();
      box.innerHTML = h;
      wire();
      pkTilesPaint();
      pkHoursMount();
      bandRowsMount(B);
      return;
    }
    h += banner();
    h += rulesLine();
    h += patternLine();
    h += tabs(C);
    h += PK.tab === 'manual' ? manualPanel() : suggestedPanel();
    box.innerHTML = h;
    wire();
  }

  function wire() {
    var box = $('pktBody'); if (!box) return;
    var i;
    var ts = box.querySelectorAll('[data-pkt]');
    for (i = 0; i < ts.length; i++) ts[i].onclick = function () { PK.tab = this.getAttribute('data-pkt'); PK.edit = null; PK.campEdit = null; draw(); };

    var am = box.querySelectorAll('[data-pkall]');
    for (i = 0; i < am.length; i++) am[i].onclick = function () { PK.allMode = this.getAttribute('data-pkall') === 'all' ? 'all' : 'best'; draw(); };
    var rb = box.querySelectorAll('.pk-box [data-pkrerun]');
    for (i = 0; i < rb.length; i++) rb[i].onclick = function () { decideRerun(this.getAttribute('data-pkrerun'), this); };
    var ab = box.querySelectorAll('[data-pkaddband]');
    for (i = 0; i < ab.length; i++) ab[i].onclick = function () {
      var id = this.getAttribute('data-pkaddband'), B = PK_BANDS[PK.band] || PK_BANDS.morning;
      if (!id) { toast('This row has no item number.'); return; }
      add({ item_id: id, hours: B.hours, note: 'new listing in no campaign \u00b7 picked for the morning peak' }, this);
    };
    var as = box.querySelectorAll('[data-pkadd]');
    for (i = 0; i < as.length; i++) as[i].onclick = function () {
      var id = this.getAttribute('data-pkadd');
      if (!id) { toast('This row has no item number.'); return; }
      /* a listing added from the suggested tab arrives with no hours: the team picks them on the
         list, where the hours picker is, rather than having a guess written for them */
      add({ item_id: id }, this);
    };

    /* the hours picker: every control redraws the picker from PK.ranges, so the text the page shows
       and the text it sends are the same string */
    var froms = box.querySelectorAll('[data-pkfrom]');
    for (i = 0; i < froms.length; i++) froms[i].onchange = function () {
      var n = Number(this.getAttribute('data-pkfrom'));
      pkSlotPick(n, 'from', this.value); draw();
    };
    var tos = box.querySelectorAll('[data-pkto]');
    for (i = 0; i < tos.length; i++) tos[i].onchange = function () {
      var n = Number(this.getAttribute('data-pkto'));
      pkSlotPick(n, 'to', this.value); draw();
    };
    var dels = box.querySelectorAll('[data-pkdel]');
    for (i = 0; i < dels.length; i++) dels[i].onclick = function () {
      var n = Number(this.getAttribute('data-pkdel'));
      if (PK.ranges.length > 1) { PK.ranges.splice(n, 1); draw(); }
    };
    var more = box.querySelectorAll('[data-pkmore]');
    for (i = 0; i < more.length; i++) more[i].onclick = function () { PK.ranges.push({ from: 9, to: 13 }); draw(); };
    var pres = box.querySelectorAll('[data-pkpreset]');
    for (i = 0; i < pres.length; i++) pres[i].onclick = function () {
      var p = PRESETS[Number(this.getAttribute('data-pkpreset'))];
      if (p) { PK.ranges = p[1].map(function (r) { return { from: r.from, to: r.to }; }); draw(); }
    };

    /* the item number and the note are kept in PK as they are typed, so the next redraw of the
       hours shows them back rather than wiping them, and a whole item number asks the engine for
       that listing's campaigns a moment after the typing stops */
    var itEl = $('pktAddItem');
    if (itEl) itEl.oninput = function () {
      PK.item = String(this.value || '').replace(/\s+/g, '');
      if (/^\d{9,13}$/.test(PK.item)) { loadCampaignsSoon(PK.item); return; }
      if (PK.campFor || PK.campErr || PK.campBusy) {
        PK.campFor = ''; PK.camps = null; PK.campNote = ''; PK.campErr = ''; PK.campBusy = false;
        PK.pick = ''; PK.pickName = '';
        paintCamp();
      }
    };
    var ntEl = $('pktAddNote');
    if (ntEl) ntEl.oninput = function () { PK.note = String(this.value || ''); };
    wireCamp();

    var save = $('pktAddSave');
    if (save) save.onclick = function () {
      var it = $('pktAddItem'), nt = $('pktAddNote');
      var id = it ? String(it.value || '').replace(/\s+/g, '') : '';
      if (!/^\d{9,13}$/.test(id)) { toast('Type the item number first.'); return; }
      var bad = rangesBad(PK.ranges);
      if (bad) { toast(bad); return; }
      add({ item_id: id, hours: rangesText(PK.ranges), note: nt ? String(nt.value || '').trim() : '', campaign_id: campForSave(id, null) }, this);
    };
    var edSave = $('pktEdSave');
    if (edSave) edSave.onclick = function () {
      var id = PK.edit;
      var bad = rangesBad(PK.ranges);
      if (bad) { toast(bad); return; }
      var row = pkRowOf(id);
      add({ item_id: id, hours: rangesText(PK.ranges), note: row ? String(row.note || '') : '', auto: autoForSave(row), campaign_id: campForSave(id, row) }, this);
    };
    var edCancel = $('pktEdCancel');
    if (edCancel) edCancel.onclick = function () { PK.edit = null; draw(); };

    var eds = box.querySelectorAll('[data-pkedit]');
    for (i = 0; i < eds.length; i++) eds[i].onclick = function () { pkOpenEdit(this.getAttribute('data-pkedit')); };
    var ces = box.querySelectorAll('[data-pkcampedit]');
    for (i = 0; i < ces.length; i++) ces[i].onclick = function () { pkOpenCamp(this.getAttribute('data-pkcampedit')); };
    var cmSave = $('pktCmSave');
    if (cmSave) cmSave.onclick = function () {
      var id = String(PK.campEdit || '');
      var row = pkRowOf(id);
      if (!row) { toast('That listing is not on the list any more.'); return; }
      /* the whole row goes back, because the save writes the whole row: its hours as they stand, its
         note, and its own switch, so changing a campaign can never arm a listing or wipe its hours */
      var want = campForSave(id, row);
      add({ item_id: id, hours: String(row.hours || ''), note: String(row.note || ''),
        auto: autoForSave(row), campaign_id: want }, this,
        want ? 'Saved: its hours switch its ad in that campaign only'
          : 'Saved: its hours switch every pay-per-click campaign it is in');
    };
    var cmCancel = $('pktCmCancel');
    if (cmCancel) cmCancel.onclick = function () { PK.campEdit = null; draw(); };
    var hs = box.querySelectorAll('[data-pkhold]');
    for (i = 0; i < hs.length; i++) hs[i].onclick = function () {
      var p = String(this.getAttribute('data-pkhold') || '').split('|');
      if (p.length < 2 || !p[0]) { toast('This row has no item number.'); return; }
      setHold(p[0], p[1], this);
    };

    var rs = box.querySelectorAll('[data-pkrm]');
    for (i = 0; i < rs.length; i++) rs[i].onclick = function () {
      var id = this.getAttribute('data-pkrm');
      if (!id) { toast('This row has no item number.'); return; }
      if (!confirm('Take ' + id + ' off the peak times list?\n\nThe row is kept as a record of what was decided, and the system stops switching it.')) return;
      remove(id, this);
    };
  }
  /* 11 Dec: the row buttons' own work, shared by the band pages' rows (drawn after wire() runs) */
  function pkRowOf(id) { var row = null; manualAll().forEach(function (r) { if (String(r.item_id || '') === String(id)) row = r; }); return row; }
  function pkFormIntoView() { setTimeout(function () { var f = $('pktFormTop'); if (f) { try { f.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} } }, 60); }
  function pkOpenEdit(id) {
    if (!id) { toast('This row has no item number.'); return; }
    var row = pkRowOf(id);
    var p = row ? parsedRanges(row) : null;
    PK.ranges = (p && p.length) ? p : [{ from: 17, to: 22 }];
    /* the change form opens on the campaign the row already runs in, so saving new hours keeps it
       rather than quietly putting the listing back across every campaign */
    PK.pick = String((row && row.campaign_id) || '');
    PK.pickName = String((row && row.campaign_name) || '');
    PK.campFor = ''; PK.camps = null; PK.campNote = ''; PK.campErr = ''; PK.campBusy = false;
    PK.edit = String(id); PK.campEdit = null;
    draw(); pkFormIntoView();
    loadCampaigns(id);
  }
  /* ── CHANGING THE CAMPAIGN FROM THE ROW (owner, 2 Nov, item 2) ── the form opens ON THE CAMPAIGN
     THE ROW ALREADY NAMES, so a save with nothing touched changes nothing at all */
  function pkOpenCamp(id) {
    if (!id) { toast('This row has no item number.'); return; }
    var row = pkRowOf(id);
    PK.pick = String((row && row.campaign_id) || '');
    PK.pickName = String((row && row.campaign_name) || '');
    PK.campFor = ''; PK.camps = null; PK.campNote = ''; PK.campErr = ''; PK.campBusy = true;
    PK.edit = null; PK.campEdit = String(id);
    draw(); pkFormIntoView();
    loadCampaigns(id);
  }
  /* 11 Dec (owner): move a row to the other part of the day at that page's hours, keeping its
     campaign, note and its own switch — the same whole-row save Change hours makes */
  function pkMove(id, el) {
    var row = pkRowOf(id); if (!row) { toast('That listing is not on the list any more.'); return; }
    var to = pkHomeBand(row.hours) === 'morning' ? PK_BANDS.evening : PK_BANDS.morning;
    if (!confirm('Move ' + id + ' to the ' + to.label + ' list at ' + to.hours + ' UK?\n\nIts campaign and note stay. Its hold stays as it is. Nothing is sent to eBay by this on its own: the next quarter-hourly tick switches it at the new hours, on an account whose live-apply switch is on.')) return;
    add({ item_id: id, hours: to.hours, note: String(row.note || ''), auto: autoForSave(row), campaign_id: String(row.campaign_id || '') }, el,
      'Moved to the ' + to.label + ' list at ' + to.hours);
  }
  /* 11 Dec (owner): an All day row put on a peak list at the hours pressed, switched by the system */
  function pkAddAt(id, hours, el) {
    if (!id || !hours) return;
    var bnd = pkHomeBand(hours), B = PK_BANDS[bnd];
    if (!confirm('Put ' + id + ' on the ' + B.label + ' list at ' + hours + ' UK?\n\nFrom then on its CPC ad is switched on inside those hours and off outside them, on an account whose live-apply switch is on. It leaves this All day page.')) return;
    add({ item_id: id, hours: hours, note: 'added from All day Peak Time' }, el, 'Added to the ' + B.label + ' list at ' + hours);
  }

  /* HOLDING A LISTING ON OR OFF BY HAND. It sends nothing itself: a hold is a wanted state in a
     column, and the only thing that reaches eBay is the quarter-hourly switch, on an account whose
     own live switch is on. The confirm says which of the two it will be, in the engine's own words
     after the write, so the page cannot promise something the engine did not do. */
  var HOLD_ASK = {
    auto: 'Put this listing back on the schedule?\n\nIts own hours decide the day again, with the hours it has never sold in switched off.',
    on: 'Keep this listing running all day?\n\nIts hours and its pattern stop deciding anything for it until somebody puts it back on the schedule.',
    off: 'Keep this listing paused all day?\n\nIts ad stays off whatever its hours and its pattern say, until somebody puts it back on the schedule.'
  };
  function setHold(id, hold, el) {
    var ask = HOLD_ASK[String(hold)];
    if (!ask) { toast('That is not a hold this page can set.'); return; }
    if (PK.holdBusy) return;
    if (!confirm(ask + '\n\nListing ' + id + '. Nothing is sent to eBay by this on its own: the next quarter-hourly ' +
      'tick puts the ad right, and only on an account whose live-apply switch is on.')) return;
    PK.holdBusy = String(id);
    if (el) el.disabled = true;
    api('adtoolPeakHold', { item_id: id, hold: hold }).then(function (R) {
      PK.holdBusy = '';
      /* who set it comes back on the write and nowhere else, so it is kept here for the rest of this
         visit and shown against the row */
      if (R && R.set_by) PK.holdBy[String(id)] = { by: String(R.set_by), at: new Date().toISOString() };
      toast((R && R.note_to_reader) ? String(R.note_to_reader)
        : (hold === 'auto' ? 'Back on the schedule' : 'Held ' + hold));
      /* a listing nobody armed is not switched by a hold either, and the engine says so in its own
         words rather than leaving somebody to wonder why nothing happened */
      if (R && R.takes_effect === false && R.takes_effect_note) toast(String(R.takes_effect_note));
      return load(false);
    }).catch(function (e) {
      PK.holdBusy = '';
      if (el) el.disabled = false;
      toast((e && e.message) || 'That hold could not be set.');
    });
  }

  /* THE CAMPAIGN A SAVE MAY SEND, which is only ever one the picker was showing FOR THIS LISTING.
     Where its campaigns could not be read, a change keeps the campaign the row already had and an
     add sends none: neither one invents a campaign, and a change never silently puts a listing back
     across every campaign because one read failed. */
  function campForSave(id, row) {
    if (PK.campFor === String(id || '')) return String(PK.pick || '');
    return String((row && row.campaign_id) || '');
  }
  /* THE ROW'S OWN SWITCH, sent back with a save that is only about the campaign. The engine writes
     the whole row and arms anything it is handed with readable hours unless it is told otherwise,
     so a row somebody had left to a person has to say so on the way back: without this, changing a
     campaign would start the system switching a listing nobody armed, which on a fleet with live
     apply on for every account means real ads at 17:00. Armed is the answer where the row does not
     say, which is what every row on this list is. */
  function autoForSave(row) {
    return !(row && row.auto != null && !Number(row.auto));
  }
  function add(payload, el, said) {
    if (PK.busy) return;
    PK.busy = true;
    if (el) el.disabled = true;
    api('adtoolPeakAdd', payload).then(function () {
      /* `said` is for a save that is only about the campaign: "the system will switch it at these
         hours" is the wrong thing to say when the hours were not what changed */
      toast(said || ((payload.hours ? 'Saved: the system will switch it at ' + payload.hours : 'Added to the peak times list') +
        (payload.campaign_id ? ', in one campaign only' : '')));
      PK.tab = 'manual';
      PK.edit = null; PK.campEdit = null;
      PK.item = ''; PK.note = ''; PK.pick = ''; PK.pickName = '';
      PK.camps = null; PK.campFor = ''; PK.campNote = ''; PK.campErr = ''; PK.campBusy = false;
      PK.busy = false;
      return load(false);
    }).catch(function (e) {
      PK.busy = false;
      if (el) el.disabled = false;
      /* the engine refuses hours it cannot read, with its own words: show them rather than a
         general failure, because the reader can act on them */
      toast((e && e.message) || 'That could not be saved.');
    });
  }
  /* The two lines that say how many listings the page is showing. One source, so taking a row off
     can refresh them without redrawing anything around them. */
  function topCountText() {
    var D = PK.data || {}, C = counts(), B = PK.band && PK_BANDS[PK.band] ? PK_BANDS[PK.band] : null;
    return PK.band === 'allday' ? cnt(((D.all_day || [])).length) + ' advertised all day'
      : B ? cnt(manual().length) + ' on the list with ' + PK.band + ' hours'
      : cnt(C.suggested) + ' suggested \u00b7 ' + cnt(C.manual) + ' on the list';
  }
  function bandCountText() {
    var rows = bandRows();
    return cnt(rows.length) + ' ' + plural(rows.length, 'listing', 'listings') + (PK.account ? ' \u00b7 ' + esc(PK.account) : ' \u00b7 all accounts');
  }
  function pkCountsRefresh() {
    var t = $('pktTopN'); if (t) { t.innerHTML = topCountText(); }
    var c = $('pktCount'); if (c) { c.innerHTML = bandCountText(); }
    try { pkTilesPaint(); } catch (e) {}      /* the two tiles count from PK.data — no read either */
  }
  /* 9 Dec (owner): "jab main remove karta hoon … poora page dobara load hone lag jata hai · ye page
     waise ka waisa hi rahe, bas remove ho jaye." Remove answered with load(false) — a fresh
     adtoolPeak read and then draw(), which re-mounts the hour-by-hour chart AND asks the board again
     for every listing on the page: 73 products, their Product history boxes and their 24-hour charts
     all read and redrawn to delete one row, with the reader's place on the page lost. The row simply
     leaves now and the write runs behind it. A refusal puts the row back exactly where it was.
     A listing's Product history box is a row of one cell spanning the table, so it travels with its
     listing — the same rule the portal's sorter uses — and so do the timetable's own sub-rows. */
  function pkDetachRow(el) {
    var tr = el && el.closest ? el.closest('tr') : null;
    if (!tr || !tr.parentNode) { return null; }
    var nodes = [tr], n = tr.nextSibling;
    while (n) {
      if (n.nodeType !== 1 || String(n.tagName).toUpperCase() !== 'TR') { break; }
      var attached = /\bac-sub\b|\bpkt-sub2\b/.test(n.className || '') ||
        (n.children.length === 1 && Number(n.children[0].colSpan) > 1);
      if (!attached) { break; }
      nodes.push(n); n = n.nextSibling;
    }
    var u = { parent: tr.parentNode, before: nodes[nodes.length - 1].nextSibling, nodes: nodes };
    nodes.forEach(function (x) { u.parent.removeChild(x); });
    return u;
  }
  function pkReattachRow(u) {
    if (!u || !u.parent) { return; }
    u.nodes.forEach(function (x) { u.parent.insertBefore(x, u.before); });
  }
  /* and the page's own copy of the list agrees, so nothing puts the row back on the next repaint */
  function pkForgetRow(id) {
    var D = PK.data || {}, undo = [];
    ['manual', 'all_day'].forEach(function (k) {
      var list = D[k];
      if (!Array.isArray(list)) { return; }
      for (var i = list.length - 1; i >= 0; i--) {
        if (list[i] && String(list[i].item_id) === String(id)) { undo.push({ list: list, at: i, row: list[i] }); list.splice(i, 1); }
      }
    });
    return function () { undo.forEach(function (u) { u.list.splice(u.at, 0, u.row); }); };
  }
  function remove(id, el) {
    /* no page-wide busy latch any more: the row is gone from the screen with its button, so it
       cannot be pressed twice, and one removal must never make the next one feel dead */
    if (el) el.disabled = true;
    var undoRow = pkDetachRow(el), undoData = pkForgetRow(id);
    pkCountsRefresh();
    toast('Taken off the list');
    PK.edit = null; PK.campEdit = null;
    api('adtoolPeakRemove', { item_id: id }).then(function () {
    })['catch'](function (e) {
      undoData();
      pkReattachRow(undoRow);
      pkCountsRefresh();
      if (el) el.disabled = false;
      toast((e && e.message) || 'That could not be removed \u2014 the listing is back on the list.');
    });
  }
})();

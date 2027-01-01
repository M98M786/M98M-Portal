/* view-huntIntel.js — M98M Hunting Intelligence (19 Dec 2026, owner: "build the system in the portal,
 * robust, second to none"). The hunters' 38-point list as one page: an eBay market scanner that runs by
 * itself (Browse API, the engine's own budget), a sold-count tracker that turns listings into real
 * velocities, a 1–100 AI Opportunity Score under two presets (General / Strict), supplier matching
 * from the fleet and the office-PC reader, watchers (stock, search changes, seasonal calendar, bundles),
 * the outcome loop (what our hunted listings actually sold) and the hunters' four KPIs.
 * 24 Dec 2026 (owner: "revamp the whole page — a state-of-the-art hunter's page; sorting on every column;
 * the supplier must be the IDENTICAL product, found by picture; the profit must equal the company
 * calculator; target the drop shippers, 30 sold in 15 days or 60 in 30; stronger seasons, keywords first;
 * the API, Criteria and My desk tabs are for management"): every list sorts by a click on its heading,
 * Opportunities opens on the drop-ship winners, each row shows the eBay photo beside the supplier's photo
 * with what the match is, the profit is the calculator's own sum (and opens it pre-filled), a Sellers tab
 * follows the drop-ship stores, and the Seasons tab counts down to the UK selling dates.
 * 25 Dec 2026 (owner: "the AliExpress item must be the SAME item, anything else is worthless; increase the data
 * multifold; hunters see what their calculator shows, management both routes; fold the text away; the table must
 * fit at 90% and 100% with its headings in view; one click to finalise a hunt"): a supplier counts only when it is
 * the identical product (same photo, or confirmed by eye — "Same product / Not the same" buttons and
 * a Proof check tab); every selling product is listed, proven or not, and an unproven one shows no cost; the profit
 * is the calculator's ACTUAL profit by CPC and by General; fee lines reach management only; £2–£3 with demand is an
 * Idea; sellers carry a drop-ship profile and the locked ones are read first; Demand building groups the young
 * listings that already sell; the tables are fixed columns that wrap, with a pinned heading row; explanations sit
 * behind a small "i" and the page's rules in one box; Finalise & hunt hands a product to the hunt form, which runs
 * its research and submits by itself when every required box is full.
 * Engine: hiBoard · hiWinners · hiCandidate · hiKeywordAdd · hiKeywordSet · hiDecide · hiRulesSave ·
 * hiKpis · hiWatchers · hiOutcomeBoard · hiSellers · hiSellerSet · hiSeasons · hiRunNow · hiVerdict ·
 * hiProofQueue · hiStatus · hiDemand. */
(function () {
  'use strict';

  var HI_ROLES = ['Product Hunter', 'Team Lead', 'Ops Head', 'Management'];
  var HI_MGMT = ['Management', 'Ops Head', 'Team Lead'];
  var HI_OWNER = ['Management', 'Ops Head'];
  var HI = { preset: 'general', tab: 'opps', view: 'done', day: '', done: null, own: {}, picks: null, pkBusy: {}, pkV: {}, pkNote: {}, idn: {}, lastRej: null, data: null, f: { status: 'all', score: 0, kw: '', q: '', sup: 'all', c: {} }, watch: 'stock', open: {}, busy: {}, mk: {}, now: {} };

  VIEW_CSS.push(
    '.hi-tiles{display:grid;gap:11px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin:12px 0 14px}' +
    '.hi-tile{border:1px solid var(--gold-line);border-radius:12px;padding:12px 14px;background:var(--panel-2);min-width:0}' +
    '.hi-tile .k{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800}' +
    '.hi-tile b{display:block;font-size:22px;font-weight:800;margin-top:4px;font-variant-numeric:tabular-nums}' +
    '.hi-tile .s{font-size:10.5px;color:var(--text-3);font-weight:700;line-height:1.35}' +
    '.hi-tile.gold b{color:var(--gold-a)}.hi-tile.ok b{color:var(--ok)}.hi-tile.warn b{color:var(--warn)}.hi-tile.bad b{color:var(--bad)}' +
    '.hi-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px}' +
    '.hi-row .lab{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin-right:2px}' +
    '.hi-box{border:1px solid var(--gold-line);border-radius:10px;padding:7px 13px;background:var(--panel);color:var(--text);font:inherit;font-weight:800;font-size:12.5px;cursor:pointer;transition:all .15s}' +
    '.hi-box:hover{border-color:var(--blue)}.hi-box.on{border-color:var(--gold-a);background:linear-gradient(135deg,rgba(233,169,60,.2),rgba(233,169,60,.05));box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.hi-box b{color:var(--gold-a);margin-left:4px}.hi-box.sm{padding:5px 10px;font-size:11.5px}' +
    '.hi-box.big{padding:10px 16px;font-size:13.5px;border-radius:12px}.hi-box.big small{display:block;font-size:10.5px;font-weight:700;color:var(--text-3);margin-top:2px}' +
    '.hi-in{padding:8px 12px;border-radius:9px;border:1px solid var(--gold-line-hi);background:var(--panel);color:var(--text);font:inherit;font-weight:600;font-size:12.5px;min-width:200px}' +
    '.hi-ta{width:100%;min-height:90px;border:1px solid var(--gold-line-hi);border-radius:10px;background:var(--panel-2);color:var(--text);padding:10px 12px;font:inherit;font-size:13px;line-height:1.5;resize:vertical}' +
    '.hi-tbl{width:100%;border-collapse:collapse;font-size:12.5px;min-width:1180px}' +
    '.hi-tbl th{font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);text-align:left;padding:8px 9px;border-bottom:1px solid var(--gold-line);font-weight:800;white-space:nowrap;cursor:pointer;user-select:none}' +
    /* 24 Dec: every heading sorts — a faint two-way arrow until it is the sorted one, then a gold arrow for its direction */
    '.hi-tbl th::after{content:"\\2195";opacity:.32;margin-left:4px;font-size:10px}.hi-tbl th:hover{color:var(--text)}.hi-tbl th:hover::after{opacity:.8}' +
    '.hi-tbl th.s-asc,.hi-tbl th.s-desc{color:var(--gold-a)}.hi-tbl th.s-asc::after{content:"\\25B2";opacity:1}.hi-tbl th.s-desc::after{content:"\\25BC";opacity:1}' +
    '.hi-tbl th[data-nosort],.hi-tbl th:empty{cursor:default}.hi-tbl th[data-nosort]::after,.hi-tbl th:empty::after{content:none}' +
    '.hi-tbl td{padding:9px 9px;border-bottom:1px solid var(--gold-line);vertical-align:top}' +
    '.hi-tbl tbody tr:hover>td{background:rgba(233,169,60,.035)}' +
    '.hi-tbl td.num,.hi-tbl th.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.hi-tbl tr.sl td{background:rgba(233,169,60,.06)}.hi-tbl tr.skip td{opacity:.55}' +
    '.hi-prod{display:flex;gap:10px;min-width:270px;max-width:400px}.hi-prod img{width:54px;height:54px;object-fit:contain;border-radius:9px;border:1px solid var(--gold-line);background:#fff;flex:0 0 auto}' +
    '.hi-prod .t{font-weight:800;font-size:12.5px;line-height:1.3;cursor:pointer}.hi-prod .t:hover{color:var(--gold-a)}.hi-prod .m{font-size:11px;color:var(--text-3);font-weight:700;margin-top:3px}' +
    '.hi-score{display:inline-grid;place-items:center;width:42px;height:42px;border-radius:50%;font-weight:900;font-size:14px;border:2px solid var(--gold-line-hi);color:var(--text)}' +
    '.hi-score.g{border-color:var(--ok);color:var(--ok)}.hi-score.a{border-color:var(--gold-a);color:var(--gold-a)}.hi-score.r{border-color:var(--bad);color:var(--bad)}' +
    '.hi-pill{display:inline-block;padding:2px 9px;border-radius:99px;font-size:10.5px;font-weight:800;border:1px solid var(--gold-line-hi);color:var(--text-2);white-space:nowrap}' +
    '.hi-pill.ok{color:var(--ok);border-color:var(--ok)}.hi-pill.warn{color:var(--warn);border-color:var(--warn)}.hi-pill.bad{color:var(--bad);border-color:var(--bad)}.hi-pill.api{color:#c084fc;border-color:#c084fc}' +
    /* badges: what a row is, at a glance */
    '.hi-bdg{display:inline-block;padding:2px 8px;border-radius:6px;font-size:10px;font-weight:900;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;margin:4px 4px 0 0;background:rgba(120,132,152,.14);color:var(--text-2)}' +
    '.hi-bdg.win{background:rgba(16,185,129,.16);color:var(--ok)}.hi-bdg.rise{background:rgba(255,159,67,.16);color:var(--warn)}.hi-bdg.ds{background:rgba(59,130,246,.14);color:var(--blue)}.hi-bdg.big{background:rgba(239,68,68,.12);color:var(--bad)}.hi-bdg.gold{background:rgba(233,169,60,.16);color:var(--gold-a)}' +
    '.hi-sup{display:flex;gap:8px;align-items:flex-start;min-width:170px}.hi-sup img{width:44px;height:44px;border-radius:8px;object-fit:cover;border:1px solid var(--gold-line);background:#fff;flex:0 0 auto}' +
    '.hi-gate{font-size:10.5px;color:var(--warn);font-weight:700;line-height:1.35;margin-top:4px}' +
    '.hi-acts{display:flex;gap:5px;flex-wrap:wrap}.hi-acts .minibtn{padding:4px 9px;font-size:11px}' +
    '.hi-detail{background:var(--panel-2);border:1px solid var(--gold-line);border-radius:14px;padding:14px 16px;margin:4px 0 8px}' +
    '.hi-dcol{display:grid;gap:12px;align-content:start;min-width:0}.hi-day td{padding:14px 6px 6px!important;border-bottom:2px solid var(--blue)!important;background:transparent!important}.hi-day .d{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}.hi-day b{font-size:15px}.hi-day span{color:var(--text-3);font-size:12px}' +
    '.hi-own{display:flex;gap:4px;margin-top:6px}.hi-own input{flex:1;min-width:0;border:1px solid var(--gold-line);border-radius:7px;background:var(--panel);color:var(--text);font:inherit;font-size:11px;padding:4px 7px}.hi-own .minibtn{padding:3px 8px;font-size:11px}' +
    '.hi-dgrid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));margin-top:12px}' +
    '.hi-card{border:1px solid var(--gold-line);border-radius:12px;padding:11px 13px;background:var(--panel);min-width:0}' +
    '.hi-card>.k{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin-bottom:7px}' +
    '.hi-proof{display:flex;gap:10px;flex-wrap:wrap;align-items:stretch}' +
    '.hi-pk{margin-top:10px}.hi-pk .ln{display:flex;gap:10px;align-items:center;border-top:1px solid var(--gold-line);padding:8px 0;flex-wrap:wrap}.hi-pk .ln:first-of-type{border-top:0}.hi-pk .ln img,.hi-pk .ln .no{width:46px;height:46px;object-fit:contain;background:#fff;border-radius:8px;flex:none}.hi-pk .ln .no{background:var(--panel-2)}' +
    '.hi-pk .ln .w{width:96px;font-weight:800;font-size:12.5px;flex:none}.hi-pk .ln .d{flex:1 1 220px;min-width:0;font-size:12px;line-height:1.4;overflow-wrap:anywhere}.hi-pk .hi-own{flex:1 1 260px;margin:0}.hi-pk textarea{width:100%;min-height:72px;border:1px solid var(--gold-line);border-radius:9px;background:var(--panel);color:var(--text);font:inherit;font-size:12.5px;padding:8px 10px;resize:vertical;box-sizing:border-box}' +
    '.hi-pkb{display:flex;gap:5px;margin-top:5px}.hi-pkb .minibtn{flex:1;padding:4px 5px;font-size:10.5px;white-space:normal;line-height:1.2}.hi-pkb .minibtn.on{border-color:var(--ok);color:var(--ok);font-weight:800}' +
    '.hi-shot{border:1px solid var(--gold-line);border-radius:12px;padding:8px;background:var(--panel);width:168px;font-size:11.5px;line-height:1.35}.hi-shot.me{border-color:var(--gold-a)}' +
    '.hi-shot img{width:100%;height:150px;object-fit:contain;background:#fff;border-radius:8px;display:block;margin-bottom:6px}.hi-shot .h{font-size:10px;text-transform:uppercase;letter-spacing:.07em;font-weight:900;color:var(--text-3);margin-bottom:5px}' +
    '.hi-sum .r{display:flex;justify-content:space-between;gap:10px;font-size:12px;padding:3px 0;color:var(--text-2);font-weight:600}.hi-sum .r b{font-variant-numeric:tabular-nums;color:var(--text)}' +
    '.hi-sum .r.t{border-top:1px solid var(--gold-line);margin-top:4px;padding-top:6px;font-weight:800;color:var(--text)}.hi-sum .r.big b{font-size:16px}' +
    '.hi-mini{width:100%;border-collapse:collapse;font-size:11.5px}.hi-mini th{font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-3);text-align:right;padding:3px 6px;font-weight:800}.hi-mini td{text-align:right;padding:4px 6px;border-top:1px solid var(--gold-line);font-variant-numeric:tabular-nums}.hi-mini th:first-child,.hi-mini td:first-child{text-align:left}' +
    '.hi-mini th{cursor:default;border-bottom:0;white-space:nowrap}.hi-mini th::after{content:none!important}.hi-mini td{border-bottom:0;vertical-align:middle}' +
    '.hi-spark{display:flex;align-items:flex-end;gap:3px;height:46px;margin-top:4px}.hi-spark i{flex:1;max-width:16px;min-height:2px;background:var(--gold-a);border-radius:3px 3px 0 0;opacity:.85}' +
    '.hi-parts{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}' +
    '.hi-part{border:1px solid var(--gold-line);border-radius:10px;padding:8px 10px;background:var(--panel)}.hi-part .k{font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);font-weight:800}' +
    '.hi-part .bar{height:6px;border-radius:4px;background:rgba(120,132,152,.15);margin:5px 0;overflow:hidden}.hi-part .bar i{display:block;height:100%;background:var(--gold-a)}' +
    '.hi-part .w{font-size:11.5px;color:var(--text-2);font-weight:600;line-height:1.4}' +
    '.hi-kw{display:inline-block;padding:3px 9px;border-radius:99px;border:1px solid var(--gold-line);font-size:11px;font-weight:700;color:var(--text-2);cursor:pointer;margin:0 5px 5px 0}.hi-kw.on{border-color:var(--gold-a);color:var(--gold-a)}' +
    '.hi-chip{border:1px dashed var(--gold-line-hi);border-radius:99px;padding:5px 12px;background:transparent;color:var(--text-2);font:inherit;font-weight:800;font-size:11.5px;cursor:pointer}.hi-chip:hover{border-color:var(--blue);color:var(--text)}.hi-chip.on{border-style:solid;border-color:var(--ok);color:var(--ok);background:rgba(16,185,129,.1)}.hi-chip b{margin-left:4px}' +
    '.hi-hint{font-size:11.5px;color:var(--text-3);font-weight:600;line-height:1.5;margin-top:6px}' +
    '.hi-heat{display:inline-block;min-width:26px;text-align:center;border-radius:5px;padding:2px 3px;font-size:10.5px;font-weight:800}' +
    '.hi-rules{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}.hi-rules label{display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);font-weight:800;margin-bottom:4px}.hi-rules input{width:100%;box-sizing:border-box}' +
    /* the day's brief: one line of figures above the list (the list still comes first) */
    '.hi-brief{display:flex;gap:8px;flex-wrap:wrap;align-items:stretch;margin:0 0 12px}' +
    '.hi-stat{border:1px solid var(--gold-line);border-radius:11px;padding:7px 12px;background:var(--panel-2);font-size:11px;font-weight:700;color:var(--text-3);line-height:1.3;cursor:default}' +
    '.hi-stat b{display:block;font-size:17px;font-weight:900;color:var(--text);font-variant-numeric:tabular-nums}.hi-stat.go{cursor:pointer}.hi-stat.go:hover{border-color:var(--gold-a)}.hi-stat.ok b{color:var(--ok)}.hi-stat.gold b{color:var(--gold-a)}.hi-stat.warn b{color:var(--warn)}' +
    '.hi-evs{display:flex;gap:10px;overflow-x:auto;padding:2px 0 8px;margin:0 0 12px}' +
    '.hi-ev{flex:0 0 232px;border:1px solid var(--gold-line);border-radius:13px;padding:11px 13px;background:var(--panel-2);font-size:11.5px;line-height:1.4;color:var(--text-2)}' +
    '.hi-ev.hunt{border-color:var(--ok);box-shadow:0 0 0 1px var(--ok) inset}.hi-ev.list{border-color:var(--warn)}.hi-ev.late{opacity:.6}' +
    '.hi-ev .n{font-weight:800;font-size:12.5px;color:var(--text)}.hi-ev .d{font-size:24px;font-weight:900;color:var(--gold-a);font-variant-numeric:tabular-nums;line-height:1.1;margin:4px 0 2px}.hi-ev .d small{font-size:11px;color:var(--text-3);font-weight:700}' +
    /* 25 Dec 2026 (owner: "at 90% the table is cut off — everything must show at 90% and 100%, nothing overlapping,
       it may grow downward; the headings stay in view"): the product tables are columns of a fixed share that wrap
       inside themselves, so a table can never be wider than the page, and the heading row stays pinned to the top of
       the page while the list scrolls. Child selectors only: the small tables inside a detail must not inherit it. */
    '.hi-ptbl,.hi-ftbl{table-layout:fixed;min-width:0}.hi-nw,.hi-m b,.hi-cap b{white-space:nowrap}' +
    '.hi-ptbl>thead>tr>th,.hi-ftbl>thead>tr>th{white-space:normal;padding:7px 6px;line-height:1.35;vertical-align:bottom;position:sticky;top:var(--hi-top,-26px);z-index:6;background:linear-gradient(var(--panel-2),var(--panel-2)),var(--bg0);box-shadow:0 1px 0 var(--gold-line-hi);border-bottom:0}' +
    '.hi-ptbl>tbody>tr>td,.hi-ftbl>tbody>tr>td{padding:8px 6px;overflow-wrap:anywhere;min-width:0}' +
    '.hi-ptbl>tbody>tr>td.num,.hi-ptbl>thead>tr>th.num,.hi-ftbl>tbody>tr>td.num,.hi-ftbl>thead>tr>th.num{white-space:normal}' +
    '.hi-ptbl>thead>tr>th.multi{cursor:default}.hi-ptbl>thead>tr>th.multi::after{content:none}' +
    '.hi-hs{display:inline-block;cursor:pointer;margin:0 9px 0 0;white-space:nowrap}.hi-ptbl th.num .hi-hs{margin:0 0 0 9px}.hi-hs:hover{color:var(--text)}' +
    '.hi-hs::after{content:"\\2195";opacity:.32;margin-left:3px;font-size:10px}.hi-hs:hover::after{opacity:.8}.hi-hs.s-asc,.hi-hs.s-desc{color:var(--gold-a)}.hi-hs.s-asc::after{content:"\\25B2";opacity:1}.hi-hs.s-desc::after{content:"\\25BC";opacity:1}' +
    '.hi-ptbl .hi-prod{min-width:0;max-width:none;gap:8px}.hi-ptbl .hi-prod>div{min-width:0}.hi-pic{flex:0 0 auto;text-align:center}.hi-ptbl .hi-prod img{width:50px;height:50px;display:block}.hi-n{display:block;font-size:9.5px;font-weight:800;color:var(--text-3);margin-top:2px}' +
    '.hi-ptbl .hi-sup{min-width:0;gap:6px}.hi-ptbl .hi-sup>div{min-width:0}.hi-ptbl .hi-sup img{width:38px;height:38px}.hi-ptbl .hi-pill,.hi-ptbl .hi-bdg,.hi-ftbl .hi-bdg{white-space:normal}' +
    '.hi-ptbl>tbody>tr>td>.hi-score{width:36px;height:36px;font-size:13px}' +
    '.hi-ptbl .hi-acts,.hi-ftbl .hi-acts{flex-direction:column;gap:4px}.hi-ptbl .hi-acts .minibtn,.hi-ftbl .hi-acts .minibtn{white-space:normal;width:100%;padding:4px 4px;line-height:1.25;font-size:10.5px}' +
    '.hi-m{display:flex;justify-content:space-between;gap:6px;font-size:11.5px;line-height:1.5}.hi-m span{color:var(--text-3);font-weight:700}.hi-m b{font-variant-numeric:tabular-nums}.hi-m.on span{color:var(--gold-a)}' +
    '.hi-cap{font-size:11px;color:var(--text-2);font-weight:700;margin-top:3px}.hi-cap b{color:var(--text)}' +
    '.hi-mb{border:1px dashed var(--gold-line);border-radius:8px;padding:4px 7px;margin-top:4px}.hi-mb .t{font-size:10px;line-height:1.3;color:var(--text-3);font-weight:800;margin-bottom:2px}' +
    '.hi-mkt{margin-top:10px}.hi-mkt .hb{margin-top:8px}' +
    '.hi-toptiles{margin:0 0 12px}.hi-toptiles .hi-tiles{margin-bottom:0}details.hi-stallf{margin-top:8px}details.hi-stallf.bad>summary{color:var(--bad);border-color:rgba(239,68,68,.45)}' +
    /* 26 Dec 2026: the profit at both ends of our price band, side by side; the day's growth beside a figure; a stopped part */
    '.hi-lad{display:grid;grid-template-columns:auto 1fr 1fr;gap:1px 6px;font-size:11.5px;line-height:1.5;align-items:baseline;margin-top:2px}.hi-lad span{color:var(--text-3);font-weight:700;text-align:left}.hi-lad .c{font-size:10px}.hi-lad .p{text-align:right;font-size:10.5px;color:var(--text-2);font-variant-numeric:tabular-nums;white-space:nowrap}.hi-lad b{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.hi-lad .l.on{color:var(--gold-a)}' +
    '.hi-up{display:inline-block;margin-left:7px;font-style:normal;font-size:10.5px;font-weight:800;color:var(--ok);vertical-align:middle}' +
    '.hi-live{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;margin:-4px 0 12px;font-size:12px;color:var(--text-2);line-height:1.5}.hi-live b{color:var(--text);font-weight:700}.hi-live .dot{width:8px;height:8px;border-radius:50%;background:var(--ok);display:inline-block;margin-right:5px}.hi-live .dot.off{background:var(--bad)}' +
    '.hi-stall{flex:1 1 100%;border:1px solid rgba(239,68,68,.45);background:rgba(239,68,68,.08);border-radius:11px;padding:9px 13px;font-size:12px;line-height:1.5;color:var(--text);font-weight:600}.hi-stall b{color:var(--bad);display:block;margin-bottom:2px}' +
    '.hi-bdg.viol{background:var(--bad);color:#fff}.hi-bdg.vcare{background:rgba(255,159,67,.18);color:var(--warn)}.hi-chip.risk{border-color:var(--bad);color:var(--bad)}.hi-chip.risk.on{background:var(--bad);color:#fff}' +
    '.hi-bdg.idea{background:rgba(233,169,60,.2);color:var(--gold-a)}.hi-bdg.lock{background:rgba(192,132,252,.18);color:#c084fc}' +
    '.hi-tbl tr.open>td{background:rgba(233,169,60,.07)}.hi-tbl tr.hi-drow:hover>td{background:transparent}' +
    /* the open product: a strip of its figures, each under its heading, stays in view while the detail is read */
    '.hi-dstrip{position:sticky;top:calc(var(--hi-top,-26px) + var(--hi-headh,40px));z-index:5;display:flex;flex-wrap:wrap;gap:5px 16px;align-items:flex-end;background:linear-gradient(var(--panel),var(--panel)),var(--bg0);border:1px solid var(--gold-a);border-radius:10px;padding:7px 11px}' +
    '.hi-dstrip .v{min-width:0}.hi-dstrip .v>span{display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);font-weight:800}.hi-dstrip .v b{font-size:12.5px;font-variant-numeric:tabular-nums}' +
    '.hi-dstrip .v .tt{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;max-width:330px;white-space:normal;overflow:hidden;line-height:1.3}.hi-dstrip .act{margin-left:auto;display:flex;gap:6px}' +
    '.hi-dwrap{display:grid;gap:12px;grid-template-columns:minmax(0,1fr) minmax(250px,300px);margin-top:12px;align-items:start}' +
    '.hi-dwrap .hi-dgrid{grid-template-columns:repeat(2,minmax(0,1fr));margin-top:0}' +
    '.hi-dside{border:1px solid var(--gold-line);border-radius:12px;padding:11px 12px;background:var(--panel);min-width:0}.hi-dside>.k{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin-bottom:2px}.hi-dside .hi-part{margin-top:7px;padding:7px 9px}.hi-dside>.k,.hi-dside .hi-part .k{display:flex;justify-content:space-between;gap:2px 10px;flex-wrap:wrap}' +
    '.hi-leadsep{flex:1 1 100%;font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin-top:4px}' +
    '.hi-vd{display:flex;gap:5px;margin-top:7px}.hi-vd .minibtn{flex:1;padding:4px 5px;font-size:10.5px;white-space:normal;line-height:1.2}.hi-vd .minibtn.ok{border-color:var(--ok);color:var(--ok)}.hi-vd .minibtn.bad{border-color:var(--bad);color:var(--bad)}' +
    '.hi-signs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:8px}.hi-signs div{font-size:10px;color:var(--text-3);font-weight:700;text-align:center;border:1px solid var(--gold-line);border-radius:8px;padding:5px 2px;line-height:1.3}.hi-signs b{display:block;font-size:14px;color:var(--text)}' +
    /* 25 Dec 2026 (owner: "fold the strips and explanations into a small icon"): an explanation is a small "i" that
       opens on a click; a long list is a closed box */
    'details.hi-i{display:inline-block;vertical-align:middle}details.hi-i>summary{cursor:pointer;list-style:none;color:var(--text-3);font-weight:800;font-size:11px;border:1px solid var(--gold-line);border-radius:99px;padding:3px 10px;display:inline-block;user-select:none}' +
    'details.hi-i>summary::-webkit-details-marker{display:none}details.hi-i>summary:hover{color:var(--text);border-color:var(--blue)}details.hi-i[open]{display:block;flex:1 1 100%;order:99}details.hi-i[open]>summary{color:var(--gold-a);border-color:var(--gold-a)}' +
    'details.hi-i>div{margin-top:7px;border:1px solid var(--gold-line);border-radius:10px;padding:9px 13px;background:var(--panel-2);font-size:12px;line-height:1.55;color:var(--text-2);font-weight:600;text-transform:none;letter-spacing:0;text-align:left}details.hi-i>div b{color:var(--text)}' +
    'details.hi-fold{margin-top:10px;border:1px solid var(--gold-line);border-radius:10px;background:var(--panel)}details.hi-fold>summary{cursor:pointer;padding:8px 12px;font-size:11.5px;font-weight:800;color:var(--text-2);user-select:none}details.hi-fold[open]>summary{border-bottom:1px solid var(--gold-line)}details.hi-fold>div{padding:8px 12px}' +
    '.hi-ul{margin:0;padding-left:18px}.hi-ul li{margin:3px 0;font-size:12px;line-height:1.5;color:var(--text-2);font-weight:600}.hi-ul li b{color:var(--text)}' +
    '.hi-pq{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(320px,1fr))}.hi-pqc{border:1px solid var(--gold-line);border-radius:12px;padding:9px;background:var(--panel-2);min-width:0}.hi-pqc .ph{display:grid;grid-template-columns:1fr 1fr;gap:8px}.hi-pqc .ph a{display:block;min-width:0;color:inherit;text-decoration:none}' +
    '.hi-pqc img{width:100%;height:150px;object-fit:contain;background:#fff;border-radius:8px;display:block;margin:4px 0}.hi-pqc .h{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.06em;font-weight:900;color:var(--text-3)}.hi-pqc .t{display:block;font-size:11px;line-height:1.3;color:var(--text-2);font-weight:600;overflow-wrap:anywhere}' +
    /* a narrow window: the tables scroll sideways rather than squeeze (the pinned heading needs the wide layout) */
    '@media (max-width:1240px){.hi-pwrap{overflow-x:auto}.hi-ptbl,.hi-ftbl{min-width:960px}.hi-dwrap{grid-template-columns:1fr}}' +
    '@media (max-width:900px){.hi-tbl{min-width:900px}.hi-dwrap .hi-dgrid{grid-template-columns:1fr}}'
  );

  function hiS(v) { return String(v == null ? '' : v).trim(); }
  function hiA(v) { return esc(v).replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function hiGbp(v) { var n = Number(v); if (!isFinite(n)) return '—'; return (n < 0 ? '−£' : '£') + Math.abs(n).toFixed(2); }
  function hiInt(v) { var n = Number(v); return isFinite(n) && n >= 0 ? n.toLocaleString('en-GB') : '—'; }
  function hiAgo(iso) {
    if (!iso) return '—';
    var d = (Date.now() - Date.parse(iso)) / 3600000;
    if (!isFinite(d)) return '—';
    if (d < 1) return Math.max(1, Math.round(d * 60)) + ' min ago';
    if (d < 48) return Math.round(d) + ' h ago';
    return Math.round(d / 24) + ' d ago';
  }
  function hiDays(iso) { if (!iso) return null; var d = (Date.now() - Date.parse(iso)) / 86400000; return isFinite(d) ? Math.round(d) : null; }
  function hiRole() { return (STATE.user && STATE.user.role) || ''; }
  function hiCan(list) { return !!(STATE.user && (STATE.user.super || list.indexOf(hiRole()) >= 0)); }
  /* 28 Dec 2026, evening (owner: "give Jahanzaib everything my page shows, except the working of the calculation"):
     THE WIDE VIEW. A hunter Management switched on (Criteria tab) sees this page as the Team Lead does. The Engine says
     so with every status (mgmt_view) and checks every action itself; the fee lines, the Criteria and the Engine's
     speed boxes are not part of it. */
  function hiWideOn() { return hiCan(HI_MGMT) || !!HI.wide; }
  /* 28 Dec 2026, night (owner: "yes, open them"): the Engine names the wide view in the identity it sends at sign-in
     (STATE.user.wide), so the page knows it before the first status lands; every status after that is the word that
     counts (the line in hiAutoTick sets it either way). */
  function hiWideSeed() { if (!HI.wideSeeded) { HI.wideSeeded = 1; if (STATE.user && STATE.user.wide) { HI.wide = true; } } }
  /* 28 Dec 2026, evening (owner: "target only the suppliers that give free delivery in Choice, or free delivery outside it"):
     what a reading's delivery to the UK is, in AliExpress's own terms. It is the supplier's fact, so it carries no colour. */
  function hiShipKind(r) { return !r ? '' : String(r.ship_kind || '') || (r.ship_uk === 0 ? 'none' : Number(r.free_ship) ? 'free' : Number(r.choice) ? 'choice' : ''); }
  function hiShipTxt(r, cut) {
    var k = hiShipKind(r), d = String((r && r.delivery) || '');
    if (d && /delivery|deliver/i.test(d) && !/could not be read/.test(d)) return cut ? d.slice(0, cut) : d;
    return k === 'choice' ? 'Choice delivery' : k === 'free' ? 'free delivery' : k === 'paid' ? 'delivery charged, not Choice' : k === 'none' ? 'no UK delivery' : 'delivery not read yet';
  }
  /* 29 Dec 2026: the supplier facts AliExpress's own connection gives (r.ae, from ae_products) */
  var HI_LANDS = { GB: 'UK', CN: 'China', ES: 'Spain', PL: 'Poland', FR: 'France', DE: 'Germany', CZ: 'Czechia', BE: 'Belgium', IT: 'Italy', US: 'USA', RU: 'Russia', TR: 'Turkey', AU: 'Australia' };
  function hiLandTxt(a) { return String((a && a.lands) || '').split(',').filter(Boolean).map(function (x) { return HI_LANDS[x] || x; }).join(', '); }
  function hiStockTxt(r) {
    var a = r.ae;
    if (a && Number(a.opts) > 1) return hiInt(a.stock) + ' in ' + a.opts + ' options \u00b7 ' + (Number(a.opts_out) ? a.opts_out + ' out' : 'none out') + (Number(a.opts_low) ? ' \u00b7 ' + a.opts_low + ' under 5' : '') + ' \u00b7 lowest ' + hiInt(a.opt_min);
    var n = a && Number(a.opts) === 1 ? Number(a.stock) : Number(r.qty);
    return n > 0 ? hiInt(n) + ' in stock' : n === 0 ? 'out of stock' : '\u2014';
  }
  function hiStoreTxt(r) { return r.ae && Number(r.ae.store_rate) > 0 ? 'store ' + Number(r.ae.store_rate).toFixed(1) + ' / 5' : r.store_fb ? r.store_fb + '% positive' : ''; }
  function hiTrendTxt(r) {
    var t = r.ae && r.ae.trend; if (!t || !(t.pts || []).length) return '\u2014';
    if (!(t.days > 0)) return 'first reading ' + t.pts[0].day.slice(8) + '/' + t.pts[0].day.slice(5, 7);
    return t.moved ? '+' + hiInt(t.up) + ' sold in ' + t.days + (t.days === 1 ? ' day' : ' days') : 'no change in ' + t.days + (t.days === 1 ? ' day' : ' days');
  }
  function hiTrendTip(r) { return (((r.ae || {}).trend || {}).pts || []).slice(-14).map(function (p) { return p.day.slice(8) + '/' + p.day.slice(5, 7) + ': ' + (p.sold ? hiInt(p.sold) + ' sold' : 'no sold count') + ', ' + (p.price ? hiGbp(p.price) : 'not on sale') + ', stock ' + hiInt(p.stock); }).join('\n'); }
  /* what changed at the proven supplier in the last seven days */
  function hiChgPill(c) {
    if (!c) return '';
    var up = c.now > c.was, bad = c.gone || c.k === 'out' || (c.k === 'price' && up);
    var t = c.gone ? 'Supplier gone from AliExpress' : c.k === 'out' ? 'Supplier out of stock' : c.k === 'back' ? 'Supplier back in stock' : 'Supplier price ' + (up ? 'up' : 'down') + ' ' + hiGbp(c.was) + ' \u2192 ' + hiGbp(c.now);
    return '<span class="hi-pill ' + (bad ? 'bad' : 'ok') + '" title="' + hiA('read ' + hiAgo(c.at)) + '">' + t + '</span>';
  }
  function hiScoreCls(s) { return s >= 70 ? 'g' : s >= 50 ? 'a' : 'r'; }
  function hiBoxes(items, cur, attr) {
    return items.map(function (it) {
      return '<button class="hi-box sm' + (cur === it[0] ? ' on' : '') + '" data-' + attr + '="' + hiA(it[0]) + '">' + esc(it[1]) + (it[2] != null ? ' <b>' + esc(String(it[2])) + '</b>' : '') + '</button>';
    }).join('');
  }
  function hiDate(ymd) { var t = Date.parse(String(ymd || '') + 'T12:00:00Z'); return isFinite(t) ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' }) : ''; }

  /* ===================== sorting (24 Dec 2026, owner: "sorting everywhere — click a heading, an arrow, highest to
     lowest and lowest to highest, on every one") =====================
     The big lists (Opportunities, New & selling, Deep research, Keywords) are sorted in their data, so a sort reaches
     every row and not only the 60 on screen: a heading carries data-sort, the choice is kept per list (and across
     visits). Every other table on the Hunting page is sorted where it stands by the one listener below. The first
     click on a heading goes the way a person wants that column: Price, Cost, Fees, Ads, Listed and Competitors start
     from the lowest; Sold, Pace, Profit and Score from the highest; names from A. A second click reverses it. */
  var HI_SORT = {};
  try { HI_SORT = JSON.parse(localStorage.getItem('m98m:hiSort') || '{}') || {}; } catch (e) { HI_SORT = {}; }
  function hiSortSave() { try { localStorage.setItem('m98m:hiSort', JSON.stringify(HI_SORT)); } catch (e) {} }
  function hiNone(v) { return v == null || v === '' || (typeof v === 'number' && !isFinite(v)); }
  function hiCmp(a, b, dir) {
    var an = hiNone(a.v), bn = hiNone(b.v);
    if (an || bn) return an && bn ? a.i - b.i : (an ? 1 : -1);               /* no value: always last */
    if (typeof a.v === 'number' && typeof b.v === 'number') return (a.v - b.v) * dir || a.i - b.i;
    return String(a.v).localeCompare(String(b.v)) * dir || a.i - b.i;
  }
  function hiTh(tid, col) {
    if (col.nosort) return '<th data-nosort="1"' + (col.num ? ' class="num"' : '') + '>' + col.label + '</th>';
    var st = HI_SORT[tid] || {};
    var on = col.k ? st.k === col.k : !st.k;
    return '<th class="' + (col.num ? 'num ' : '') + (col.k && on ? (st.dir > 0 ? 's-asc' : 's-desc') : '') + '" data-sort="' + hiA(col.k) + '" data-tid="' + hiA(tid) + '" title="' + hiA(col.title || (col.k ? 'click to sort; click again to reverse' : 'click for the board\u2019s own order')) + '">' + col.label + '</th>';
  }
  function hiSorted(tid, rows, cols) {
    var st = HI_SORT[tid]; if (!st || !st.k) return rows;
    var col = cols.filter(function (c) { return c.k === st.k; })[0]; if (!col || !col.get) return rows;
    var dir = st.dir > 0 ? 1 : -1;
    return rows.map(function (r, i) { return { r: r, i: i, v: col.get(r) }; }).sort(function (a, b) { return hiCmp(a, b, dir); }).map(function (x) { return x.r; });
  }
  function hiSortBind(box, tid, cols, repaint) {
    box.querySelectorAll('[data-sort][data-tid="' + tid + '"]').forEach(function (th) {
      th.onclick = function () {
        var k = th.getAttribute('data-sort'), st = HI_SORT[tid] || {}, col = cols.filter(function (c) { return c.k === k; })[0] || {};
        if (!k) delete HI_SORT[tid];
        else if (st.k === k) HI_SORT[tid] = { k: k, dir: -st.dir };
        else HI_SORT[tid] = { k: k, dir: col.asc ? 1 : -1 };
        hiSortSave(); repaint();
      };
    });
  }
  /* what a cell is worth: data-v when the painter gave one, else its text read as money, a count, "3 h ago" or words */
  function hiDomVal(td) {
    if (!td) return null;
    var dv = td.getAttribute('data-v');
    if (dv != null) { if (dv === '') return null; var n0 = Number(dv); return isFinite(n0) ? n0 : dv.toLowerCase(); }
    var t = (td.textContent || '').replace(/\s+/g, ' ').trim();
    if (!t || t === '\u2014' || /^(waiting|not yet)$/i.test(t)) return null;
    var ago = t.match(/^(\d+)\s*(min|h|d) ago/);
    if (ago) return Number(ago[1]) * (ago[2] === 'min' ? 1 : ago[2] === 'h' ? 60 : 1440);
    if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(0, 10);
    var m = t.replace(/,/g, '').match(/^[#+]?\s*([\u2212-]?)\s*\u00a3?\s*(\d+(?:\.\d+)?)/);
    if (m) return (m[1] ? -1 : 1) * Number(m[2]);
    return t.toLowerCase();
  }
  if (!window.__hiDomSort) {
    window.__hiDomSort = 1;
    document.addEventListener('click', function (ev) {
      var th = ev.target && ev.target.closest ? ev.target.closest('th') : null;
      if (!th || th.hasAttribute('data-sort') || th.hasAttribute('data-nosort') || !hiS(th.textContent)) return;
      var table = th.closest('table'); if (!table || !table.classList.contains('hi-tbl') || !table.tBodies[0] || th.parentNode.parentNode.tagName !== 'THEAD') return;
      var idx = Array.prototype.indexOf.call(th.parentNode.children, th);
      var rows = Array.prototype.slice.call(table.tBodies[0].rows).map(function (tr, i) { return { tr: tr, i: i, v: hiDomVal(tr.cells[idx]) }; });
      var numeric = rows.some(function (x) { return typeof x.v === 'number'; });
      var lowFirst = !numeric || /price|cost|fees|ads|listed|competitors|left|rank|min \/ hunt|was/i.test(th.textContent);
      var dir = th.classList.contains('s-asc') ? -1 : th.classList.contains('s-desc') ? 1 : (lowFirst ? 1 : -1);
      Array.prototype.forEach.call(th.parentNode.children, function (x) { x.classList.remove('s-asc'); x.classList.remove('s-desc'); });
      th.classList.add(dir > 0 ? 's-asc' : 's-desc');
      rows.sort(function (a, b) { return hiCmp(a, b, dir); }).forEach(function (x) { table.tBodies[0].appendChild(x.tr); });
    });
  }

  /* 19 Dec 2026 (owner: "Merge them"): Hunting intelligence is no longer a page of its own. Its tabs sit on the one
     Hunting page (view-huntDesk.js), which hands this module a pane to paint in. The old #huntIntel route redirects.
     24 Dec 2026 (owner): "Criteria & weights" is for management (29 Dec: the tab of what the AliExpress connection
     would add is gone, everything on it is at work); hunters see
     Opportunities, New & selling, Deep research, Seasons, Keywords, Sellers, Watchers and Outcomes & KPIs. */
  window.HI_PANE = {
    /* a hunter with the wide view (never a role that has the view by itself): My desk and its team table open for them */
    wide: function () { hiWideSeed(); return !hiCan(HI_MGMT) && !!HI.wide; },
    tabs: function () {
      hiWideSeed();
      var d = HI.data || {};
      var t = [['opps', 'Opportunities', HI.view === 'done' ? (HI.done && !HI.day ? (HI.done.rows || []).filter(function (r) { return !hiRisk(r); }).length : null) : (HI.view !== 'all' && HI.win && HI.win.rows) ? HI.win.rows.filter(function (r) { return !hiRisk(r); }).length : (d.rows ? d.rows.filter(function (r) { return !hiRisk(r); }).length : null)], ['viol', 'Violations', HI.viol && HI.viol.counts ? HI.viol.counts.notices : null], ['fresh', 'New & selling', HI.fresh ? HI.fresh.rows.filter(function (r) { return !hiRisk(r); }).length : null], ['deep', 'Deep research'], ['seasons', 'Seasons'],
        ['keywords', 'Keywords', d.keywords ? d.keywords.length : null], ['sellers', 'Sellers', HI.sellers ? HI.sellers.sellers.length : null], ['watch', 'Watchers'], ['outcomes', 'Outcomes & KPIs']];
      if (hiWideOn()) t.push(['proof', 'Proof check', HI.proof ? (HI.proof.rows || []).filter(function (r) { return !r._done; }).length : null]);
      if (hiCan(HI_OWNER)) t.push(['rules', 'Criteria & weights']);
      return t;
    },
    boxes: function (items, cur, attr) { return hiBoxes(items, cur, attr); },
    mount: function (pane, tab) {
      if ((tab === 'proof' && !hiWideOn()) || (tab === 'rules' && !hiCan(HI_OWNER))) tab = 'opps';
      HI.tab = tab;
      /* a look filed on the Proof check tab changed what the lists say: they are asked for again on the way back */
      if ($('hiBody')) { if (HI.stale && tab !== 'proof') { HI.stale = 0; hiLoad(true); } hiPaintBody(); return; }   /* already on an intelligence tab: switch without a reload */
      hiPin();
      /* 22 Dec (owner: "the page starts with the data"): the list comes first, the summary tiles sit under it.
         24 Dec: one line of the day's figures sits above the list; each figure is a click into that view. */
      /* 30 Dec 2026 (owner: "show this on top, and to Management only"): the figures of the machine are the first thing Management
         and the Ops Head see; nobody else is shown them. The growth and status boxes stay under the list. */
      pane.innerHTML =
        (hiFeeView() ? '<div id="hiTiles" class="hi-toptiles"></div>' : '') +
        '<div class="hi-brief" id="hiBrief"></div>' +
        '<div class="hi-live" id="hiLive"></div>' +
        '<div class="card enter d2"><div class="bd" style="padding-top:12px">' +
          '<div class="hi-row"><span class="lab">Criteria</span>' +
            '<button class="hi-box' + (HI.preset === 'general' ? ' on' : '') + '" data-preset="general">General</button>' +
            '<button class="hi-box' + (HI.preset === 'strict' ? ' on' : '') + '" data-preset="strict">Strict</button>' +
            '<details class="hi-i" id="hiRulesFold" style="margin-left:6px"><summary title="the rules this page runs on \u2014 click to read">\u24d8 Rules of this page</summary><div id="hiRulesBox"></div></details></div>' +
          '<div id="hiBody"><div class="spinner"></div></div>' +
        '</div></div>' +
        '<div id="hiFolds" style="margin-top:14px"></div>';
      pane.querySelectorAll('[data-preset]').forEach(function (b) {
        b.onclick = function () { HI.preset = b.getAttribute('data-preset'); pane.querySelectorAll('[data-preset]').forEach(function (x) { x.classList.toggle('on', x === b); }); HI.data = null; HI.done = null; HI.next = null; HI.win = null; HI.fresh = null; hiLoad(false); };
      });
      hiPaintRulesBox();
      hiPaintTiles();
      if (HI.data) { hiPaintAll(); }   /* instant from memory, then refreshed */
      hiLoad(false);
      hiAutoStart();
    },
    refresh: function () { HI.data = null; HI.done = null; HI.next = null; HI.win = null; HI.fresh = null; HI.sellers = null; HI.demand = null; HI.proof = null; HI.viol = null; HI.seasons = {}; hiLoad(true); if (['fresh', 'viol', 'seasons', 'sellers', 'proof'].indexOf(HI.tab) >= 0) hiPaintBody(); }
  };

  VIEWS.huntIntel = {
    label: 'Hunting intelligence',
    icon: '<path d="M12 3l2.2 5.2L20 9l-4.3 3.8L17 19l-5-3-5 3 1.3-6.2L4 9l5.8-.8z"/>',
    roles: HI_ROLES,
    order: 14.7,
    hidden: true,
    render: function () {
      window.__hdTab = 'opps';
      setTimeout(function () { try { location.hash = 'huntDesk'; } catch (e) {} }, 30);
      return '<div class="hgroup enter d1"><h1>Hunting intelligence</h1><span class="sub">now the Opportunities tab of the Hunting page \u2014 taking you there\u2026</span></div>';
    },
    init: function () {}
  };

  /* 20 Dec 2026 (owner: "build all 10"): a typed phrase (3+ letters) or a keyword chip asks the engine across EVERY
     candidate on record, not the 400 on screen; the answer carries d.search. Typing waits 450 ms before asking. */
  var HI_SEQ = 0, HI_QT = null, HI_PT = null, HI_N = 60;
  function hiParams() {
    var p = { preset: HI.preset }, q = hiS(HI.f.q).trim();
    if (HI.f.kw) p.kw = HI.f.kw;
    if (HI.day && HI.view === 'all') p.day = HI.day;
    if (q.length >= 3) p.q = q;
    return p;
  }
  function hiLoad(force) {
    var p = hiParams(), seq = ++HI_SEQ; HI.boardErr = '';
    if (!HI.picksAt || force || Date.now() - HI.picksAt > 300000) { HI.picksAt = Date.now(); hiPicksLoad().catch(function () { HI.picksAt = 0; }); }
    /* 24 Dec (measured live: the page waited 5 s for the whole board before it drew anything): the winners kept on
       this device are on screen at once, the fresh winners replace them in about a second, and the board's own
       figures fill in when it lands — nothing waits for the slowest answer any more */
    if (!force && !HI.win && typeof cacheRead === 'function') { var hw = cacheRead('hiWinners', { preset: HI.preset }); if (hw && hw.rows) { HI.win = hw; HI.winPreset = HI.preset; HI.winAt = 0; HI.winErr = ''; } }
    var had = !force && typeof cacheRead === 'function' ? cacheRead('hiBoard', p) : null;
    if (had) { HI.data = had; hiPaintAll(); }
    else if (HI.data && (p.q || p.kw)) { HI.loading = true; hiPaintBody(); }
    else if (!HI.data && (HI.win || HI.view === 'done')) hiPaintAll();
    /* 24 Dec (measured live: 7 s for the first answer on a fresh engine, because both questions arrived together and
       each did the engine's start-up work): while the winners are the view on screen the board is asked for when
       they have answered, so a fresh engine starts up once; on any other view, or in a search, the board goes at once */
    var winAsk = HI.view === 'done' ? hiLoadDone(force) : hiLoadWin(force);
    if (HI.view === 'done') { var winLater = function () { hiLoadWin(force); }; if (winAsk) winAsk.then(winLater, winLater); else winLater(); }
    var askBoard = function () {
     if (seq !== HI_SEQ) return;                        /* a newer search has started while the winners were on their way */
     api('hiBoard', p).then(function (d) {
      if (seq !== HI_SEQ) return;                       /* a newer search is on its way */
      var wasLoading = HI.loading; HI.loading = false; HI.boardErr = '';
      if (typeof cacheWrite === 'function') { try { cacheWrite('hiBoard', p, d); } catch (e) {} }
      /* 21 Dec: the same board again (same build time, same search) is not repainted — a repaint threw away clicks */
      var same = !wasLoading && HI.data && d && HI.data.at && d.at === HI.data.at && JSON.stringify(HI.data.search || null) === JSON.stringify(d.search || null);
      HI.data = d; if (!same) hiPaintAll(); else { hiPaintTiles(); hiPaintBrief(); }
    }).catch(function (e) {
      HI.loading = false;
      if (HI.data) { toast('Showing the last board — could not refresh: ' + e.message); return; }
      HI.boardErr = e.message;
      setHTML('hiTiles', '');
      /* the winners are on screen: they stay; the board's failure is said once, and again where the board is asked for */
      if (hiOwnView() && HI.tab === 'opps' && $('hiAllN')) { toast('This list is shown. The full board could not load: ' + e.message); return; }
      hiPaintBody();
     });
    };
    if (winAsk && HI.tab === 'opps' && HI.view !== 'all' && !p.q && !p.kw) winAsk.then(askBoard, askBoard); else askBoard();
  }
  /* the drop-ship winners (the view Opportunities opens on): its own answer, kept two minutes */
  /* 30 Dec 2026 (owner: "a date selection; the newest on top; today, yesterday, the day before, with a line between them"):
     the finished products (the engine's hiFinish: proven supplier with free delivery or Choice, up to three links, the market
     data, a profit) are the list the page opens on; a day given = that UK day alone */
  function hiLoadDone(force) {
    var preset = HI.preset, day = HI.day || '', key = preset + '|' + day;
    if (!force && HI.done && HI.doneKey === key && Date.now() - (HI.doneAt || 0) < 120000) { hiLoadNext(false); return null; }
    if (!force && (!HI.done || HI.doneKey !== key) && typeof cacheRead === 'function') { var had = cacheRead('hiDone', { preset: preset, day: day }); HI.done = had && had.rows ? had : (HI.doneKey === key ? HI.done : null); HI.doneKey = key; HI.doneAt = 0; }
    HI.doneErr = '';
    return api('hiDone', { preset: preset, day: day }).then(function (d) {
      if (preset !== HI.preset || day !== (HI.day || '')) return;
      var same = !!(HI.done && HI.doneKey === key && HI.painted === 'opps' && JSON.stringify(HI.done.rows) === JSON.stringify(d.rows) && JSON.stringify(HI.done.days) === JSON.stringify(d.days));
      HI.done = d; HI.doneKey = key; HI.doneAt = Date.now();
      if (typeof cacheWrite === 'function') { try { cacheWrite('hiDone', { preset: preset, day: day }, d); } catch (e) {} }
      hiPaintBrief(); hiPaintTabs();
      if (!same && HI.tab === 'opps' && HI.view === 'done' && $('hiBody')) { HI.painted = 'opps'; hiPaintOpps($('hiBody')); }
      hiLoadNext(force);
    }).catch(function (e) { HI.doneErr = e.message; if (HI.tab === 'opps' && HI.view === 'done' && !HI.done && $('hiBody')) hiPaintOpps($('hiBody')); });
  }
  /* 30 Dec 2026 (owner: "at the end there is no next page"): after the finished products the list goes on with the ones next in line:
     a proven supplier and a profit, only their market data still to come. Asked for once the finished ones are on screen. */
  function hiLoadNext(force) {
    if (HI.day || HI.nextBusy) return;
    var preset = HI.preset;
    if (!force && HI.next && HI.nextPreset === preset && Date.now() - HI.nextAt < 300000) return;
    HI.nextBusy = 1;
    api('hiDone', { preset: preset, part: 'next' }).then(function (d) {
      HI.nextBusy = 0;
      if (preset !== HI.preset) return;
      var same = !!(HI.next && HI.nextPreset === preset && JSON.stringify(HI.next.rows) === JSON.stringify(d.rows));
      HI.next = { rows: (d && d.rows) || [], n: Number(d && d.n) || 0 }; HI.nextPreset = preset; HI.nextAt = Date.now(); HI.nextErr = '';
      if (!same && HI.tab === 'opps' && HI.view === 'done' && !HI.day && $('hiBody')) { HI.painted = 'opps'; hiPaintOpps($('hiBody')); }
    }, function (e) { HI.nextBusy = 0; HI.nextErr = hiS(e && e.message) || 'no answer'; });
  }
  function hiNextRows() {
    if (HI.view !== 'done' || HI.day || !HI.next || HI.nextPreset !== HI.preset) return [];
    var on = {}; ((HI.done || {}).rows || []).forEach(function (r) { on[r.item_id] = 1; });
    return HI.next.rows.filter(function (r) { return !on[r.item_id]; });
  }
  /* the view on screen has its own answer already (it does not wait for the whole board) */
  function hiOwnView() { return (HI.view === 'win' && !!HI.win) || HI.view === 'done'; }
  function hiLoadWin(force) {
    if (!force && HI.win && HI.winPreset === HI.preset && Date.now() - (HI.winAt || 0) < 120000) return null;
    var preset = HI.preset;
    return api('hiWinners', { preset: preset }).then(function (d) {
      if (preset !== HI.preset) return;
      /* the same winners again (the device's copy was already on screen) are not redrawn: a redraw closes an open row */
      var same = !!(HI.win && HI.winPreset === preset && HI.painted === 'opps' && $('hiAllN') && JSON.stringify(HI.win.rows) === JSON.stringify(d.rows));
      HI.win = d; HI.winAt = Date.now(); HI.winPreset = preset; HI.winErr = '';
      if (typeof cacheWrite === 'function') { try { cacheWrite('hiWinners', { preset: preset }, d); } catch (e) {} }
      hiPaintBrief(); hiPaintTabs();
      if (!same && HI.tab === 'opps' && HI.view === 'win' && $('hiBody')) { HI.painted = 'opps'; hiPaintOpps($('hiBody')); }
    }).catch(function (e) { HI.winErr = e.message; if (HI.tab === 'opps' && HI.view === 'win' && !HI.win && $('hiBody')) hiPaintOpps($('hiBody')); });
  }

  /* the board refresh repaints the tiles; the tabs that load their own data are not redrawn by it (a redraw would
     wipe keywords being typed) */
  function hiPaintAll() {
    hiPaintTiles(); hiPaintBrief(); hiPaintTabs();
    if (['fresh', 'viol', 'deep', 'seasons', 'sellers', 'proof'].indexOf(HI.tab) >= 0 && HI.painted === HI.tab && $('hiBody')) return;
    /* the winners list is already on screen: the board that lands under it fills in its own count and redraws nothing */
    if (HI.tab === 'opps' && hiOwnView() && HI.data && HI.painted === 'opps' && $('hiAllN')) { $('hiAllN').textContent = hiInt((HI.data.rows || []).filter(function (r) { return !hiRisk(r); }).length); return; }
    hiPaintBody();
  }

  /* 25 Dec 2026 (owner: "the strips and explanations are an eyesore — fold them into a small icon; one box with the
     rules of this page, kept up to date"): one small "i" that opens an explanation only when someone asks for it, and
     the page's rules as bullets, written from the figures the engine runs on so they cannot drift from it */
  function hiInfo(label, html) { return '<details class="hi-i"><summary title="click to read">\u24d8 ' + esc(label) + '</summary><div>' + html + '</div></details>'; }
  function hiRulesHtml() {
    var d = HI.data || HI.done || HI.win || HI.fresh || {}, r = (d.rules || {})[HI.preset] || {}, b = d.brief || (HI.win || {}).brief || {}, big = b.seller_max || 50000;
    var minP = Number(r.min_profit) || 3, ideaP = Number(r.idea_profit) > 0 ? Number(r.idea_profit) : 2, gr = r.general_rate != null ? r.general_rate : 10, slow = ((HI.sellers || {}).slow_days) || 4, up = hiUp();
    var L = [
      'UK listings only, and never a product one of our accounts already lists.',
      'A product is shown once it has sold ' + (b.board_sold || 5) + ' or more. Winner = ' + (b.win15 || 30) + ' sold in 15 days or ' + (b.win30 || 60) + ' in 30. Rising = listed under 30 days ago and on that pace.',
      'A seller with ' + hiInt(big) + ' feedback or more is a big store, not a drop shipper.',
      'A drop shipper\u2019s signs: sells across several top categories, lists hundreds of products, promises delivery from ' + slow + ' or more working days. A seller showing them on a read of their own shop is locked in, and their listings are read first.',
      'A supplier counts only when it is the identical product: the same photo, or confirmed by eye. A picture match (first six places of AliExpress\u2019s search by picture and the titles agree) is the likeliest supplier but only a lead: it gives no cost until someone has looked at both photos. A look-alike is a lead too.',
      'No identical supplier = no cost and no profit. The row then says what the supplier may cost at most.',
      'We never sell under the competitor. Our price is their price + \u00a3' + up.min + (up.max > up.min ? ' to + \u00a3' + up.max : '') + ' (theirs \u00a35.00 \u2192 ours \u00a3' + (5 + up.min).toFixed(2) + (up.max > up.min ? ' to \u00a3' + (5 + up.max).toFixed(2) : '') + '). Their price is what the buyer pays them: the item, and their postage where they charge one. Every profit on this page is worked at our price, never at theirs.',
      'Profit = actual profit, the last line of the company calculator (the hunters\u2019 Order Earning Calculator), to the penny, by both routes: CPC (click ads) and General (' + gr + '% promoted fee)' + (hiFeeView() && r.ad_cost != null ? '; the click cost is \u00a3' + Number(r.ad_cost).toFixed(2) + ' an order before VAT' : '') + '.',
      'The profit bar is \u00a3' + minP + ', judged at their price + \u00a3' + up.max + '.' + (up.max > up.min ? ' \u201cPays at + \u00a3' + up.min + '\u201d means the bar is reached already at the bottom of our band.' : '') + ' \u00a3' + ideaP + ' to \u00a3' + minP + ' on a product with proven demand is shown as an Idea.',
      'The fee category comes from eBay\u2019s own category of the listing. Where eBay gave none it is read from the title, and the row says \u201ccategory assumed\u201d.',
      'A product is finished when it has a proven supplier with free delivery or Choice, up to three AliExpress links, its market data and an actual profit of \u00a3' + ideaP + ' or more at our price. Finished products come first, under the UK day they were finished. The same product from another seller is not counted again.',
      'Three AliExpress links are enough: with three, nothing more is searched for that product. A photo is searched once and a pair of photos is compared once. A finished product\u2019s supplier is read again every three days, its market data when it is a week old and somebody opens it.',
      'Your own link: paste an AliExpress link in the Supplier cell. The row is costed from it, more sellers of the same thing are looked for from it, and the market data under the row follows it.',
      'Reject takes a product out of the system for good, with every other seller of the same thing. Skip only puts it aside. A wrong Reject is taken back with Undo above the list.',
      'Supplier photos are compared three times an hour by the automatic photo check on the office PC, a listing with up to four look-alikes at a time, only where a match would pay. \u201cSame\u201d is filed only when two separate looks agree; any doubt waits for a person. It tests itself once a day on pairs whose answer is known.',
      'The AliExpress picture searches go first to the products with the most room for profit at our price, then by how they sell.',
      'When a part stops (picture searches, photo check, hourly reads) a red strip shows here and Management gets one alert a day, 08:00 to 22:00.',
      'Every product is judged against the notices eBay has sent us. \u26D4 Violation risk = like something eBay removed (knives, recalled goods, police lights, counterfeits, brands): kept out of every list, never read again, never sent by one click. \u26A0 Care = a protected word, or goods that need safety papers. A new notice joins by itself within the hour.',
      'New listings that already sell are grouped under Demand building: several sellers starting the same product is the early sign.',
      'Finalise & hunt sends a product to the hunt form with its identical suppliers. The form submits itself only when every required box is full and no warning stands; otherwise it stops and names what is missing.',
      'A supplier gives a cost only when its delivery to the UK is free, or it is AliExpress Choice (\u00a31.99, free in one basket from \u00a38). A supplier that charges delivery outside Choice gives no cost and is never put in as link 2 or 3. The delivery charge is not added to the cost. A supplier whose delivery is not read yet keeps its cost until the reading comes; every reading shows its delivery as AliExpress states it.',
      'Every time and every day on this page is UK time.'
    ];
    return '<ul class="hi-ul">' + L.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
  }
  function hiPaintRulesBox() { var el = $('hiRulesBox'); if (el) el.innerHTML = hiRulesHtml(); }

  /* the day in one line: each figure opens the view it counts */
  function hiPaintBrief() {
    var el = $('hiBrief'); if (!el) return;
    hiPaintRulesBox();
    var d = HI.data || {}, w = (HI.win || {}).brief || null, b = d.brief || {}, pl = d.pipeline || {}, evs = (d.events || []).filter(function (e) { return !e.supply; }), ev = evs.filter(function (e) { return e.stage === 'hunt now' || e.stage === 'list now'; })[0] || evs.filter(function (e) { return e.stage === 'coming'; })[0] || null, sup = (d.events || []).filter(function (e) { return e.supply && e.days_left <= 45; })[0] || null;
    if (!HI.data && !HI.win) { el.innerHTML = ''; return; }
    var has = !!HI.data;
    var stat = function (cls, n, label, go, tip, plus) { return '<div class="hi-stat ' + cls + (go ? ' go' : '') + '"' + (go ? ' data-go="' + go + '"' : '') + (tip ? ' title="' + hiA(tip) + '"' : '') + '><b>' + n + (plus > 0 ? '<i class="hi-up" title="in the last 24 hours">+' + hiInt(plus) + ' in 24 h</i>' : '') + '</b>' + label + '</div>'; };
    var up = hiUp();
    el.innerHTML =
      stat('gold', has ? hiInt((d.rows || []).filter(hiReady).length) : '\u2026', 'ready to hunt', 'ready', 'identical supplier proven, \u00a3' + hiMinProfit() + '+ actual profit at our price, no violation flag, not hunted or skipped yet \u2014 best profit at the lower price first') +
      stat('ok', w ? hiInt(w.winners) : '\u2026', 'drop-ship winners', 'win', (b.win15 || (w || {}).win15 || 30) + ' sold in 15 days or ' + (b.win30 || (w || {}).win30 || 60) + ' in 30, from sellers under the big-store ceiling') +
      stat('warn', w ? hiInt(w.rising) : '\u2026', 'rising', 'rising', 'listed under 30 days ago and already on the winning pace') +
      stat('', has ? hiInt(Number((d.counts || {}).selling) > 0 ? d.counts.selling : b.rows) : '\u2026', 'selling products', 'all', 'every UK listing that sells (' + (b.board_sold || 5) + '+ sold), not ours. The list below shows the best ' + hiInt(b.rows) + ' of them: the proven ones first, then by how they sell', has ? (Number((d.counts || {}).selling_24h) > 0 ? d.counts.selling_24h : b.new_24h) : 0) +
      stat('gold', has ? hiInt(b.identical) : '\u2026', 'identical supplier proven', 'ident', 'the same photo, or confirmed by eye \u2014 only these carry a cost', has ? b.proven_24h : 0) +
      stat('ok', has ? hiInt(b.profit_ok) : '\u2026', 'pay \u00a3' + hiMinProfit() + '+ at our price', 'profit', 'proven supplier and actual profit at the bar by the better route, selling \u00a3' + up.max + ' above their price') +
      (up.max > up.min ? stat('ok', has ? hiInt(b.pays_lo) : '\u2026', 'pay already at + \u00a3' + up.min, 'paylo', 'the strongest: the bar is reached at the bottom of our price band, only \u00a3' + up.min + ' above their price') : '') +
      stat('', has ? hiInt(b.ideas) : '\u2026', 'ideas \u00a3' + hiIdeaProfit() + '\u2013\u00a3' + hiMinProfit(), 'idea', 'proven supplier, actual profit under the bar at our price, demand proven') +
      stat('', has ? hiInt(b.maybe_pays) : '\u2026', 'would pay if the picture match is confirmed', 'maybe', 'no supplier proven yet, and the cheapest picture match that delivers to the UK would leave \u00a3' + hiMinProfit() + '+ at our price if it is the same product. ' + (has ? hiInt(b.maybe_n) : '\u2026') + ' rows have such a match. Open one and press Same product or Not the same.') +
      stat('', has ? hiInt(pl.pictured_24h) : '\u2026', 'picture searches in 24 h', '', (has ? hiInt(pl.waiting) : '\u2026') + ' selling listings queued for their AliExpress search by picture') +
      (ev ? stat(ev.stage === 'hunt now' ? 'ok' : ev.stage === 'list now' ? 'warn' : '', ev.days_left + ' d', esc(ev.name), 'seasons', ev.stage + ' \u00b7 live by ' + hiDate(ev.live_by)) : '') +
      (sup ? stat('warn', sup.days_left + ' d', 'Chinese New Year', 'seasons', 'suppliers close: check stock') : '');
    el.querySelectorAll('[data-go]').forEach(function (x) {
      x.onclick = function () {
        var go = x.getAttribute('data-go');
        if (go === 'seasons') { var tb = document.querySelector('[data-hdtab="seasons"]'); if (tb) tb.click(); return; }
        HI.f.c = {}; HI.f.status = 'all'; HI.f.score = 0; HI.f.kw = ''; HI.f.q = '';
        if (go === 'win') HI.view = 'win';
        else if (go === 'rising') { HI.view = 'win'; HI.f.c.rising = 1; }
        else if (go === 'all') HI.view = 'all';
        else if (go === 'ident') { HI.view = 'all'; HI.f.c.ident = 1; }
        else if (go === 'profit') { HI.view = 'all'; HI.f.c.profit = 1; }
        else if (go === 'paylo') { HI.view = 'all'; HI.f.c.paylo = 1; }
        else if (go === 'ready') { HI.view = 'all'; HI.f.c.ready = 1; HI_SORT.opps = { k: 'plo', dir: -1 }; }
        else if (go === 'idea') { HI.view = 'all'; HI.f.c.idea = 1; }
        else if (go === 'maybe') { HI.view = 'all'; HI.f.c.maybe = 1; }
        HI_N = 60;
        var ob = document.querySelector('[data-hdtab="opps"]');
        if (HI.tab !== 'opps' && ob) ob.click(); else if ($('hiBody')) hiPaintOpps($('hiBody'));
      };
    });
  }

  /* who used the day's eBay calls: every page a person works on, then every job that runs by itself */
  function hiCallsBy(c) {
    var by = c.by || []; if (!by.length) { return ''; }
    var was = by.some(function (x) { return Number(x.before) > 0; }), two = function (h) { return was ? h : ''; };
    var part = function (p, name) {
      var l = by.filter(function (x) { return Number(x.person) === p; }); if (!l.length) { return ''; }
      var sum = function (k) { return l.reduce(function (a, x) { return a + (Number(x[k]) || 0); }, 0); };
      return '<tr><th style="text-align:left;padding:5px 14px 2px 0;color:var(--text)">' + name + '</th><th style="text-align:right;padding:5px 14px 2px 0;color:var(--text)">' + hiInt(sum('today')) + '</th>' + two('<th style="text-align:right;padding:5px 0 2px 0;color:var(--text)">' + hiInt(sum('before')) + '</th>') + '</tr>' +
        l.map(function (x) { return '<tr><td style="padding:1px 14px 1px 10px">' + esc(x.label) + '</td><td style="text-align:right;padding:1px 14px 1px 0">' + hiInt(x.today) + '</td>' + two('<td style="text-align:right;padding:1px 0">' + hiInt(x.before) + '</td>') + '</tr>'; }).join('');
    };
    return hiInfo('Who used them', '<table style="border-collapse:collapse;font-size:12px"><tr><td></td><td style="text-align:right;padding:0 14px 0 0">since ' + esc(hiClock(c.since)) + '</td>' + two('<td style="text-align:right">the day before</td>') + '</tr>' + part(1, 'People') + part(0, 'Jobs that run by themselves') + '</table>');
  }
  /* what the research did today and when each part last ran: asked for only when the box is opened */
  function hiStatusHtml(s) {
    var c = s.calls || {}, p = s.proof || {}, se = s.sellers || {}, rh = s.rhythm || {}, li = function (a, b) { return '<li><b>' + a + '</b> ' + b + '</li>'; };
    var run = function (r) { return r ? esc(hiAgo(r.at)) + ' \u00b7 ' + hiInt(r.read) + ' read' + (r.note ? ' \u00b7 ' + esc(r.note) : '') : 'not yet since this build'; };
    return '<ul class="hi-ul">' +
      li('eBay calls today:', hiInt(c.used) + ' used of eBay\u2019s ' + hiInt(c.ebay) + (Number(c.left) >= 0 ? ' \u00b7 ' + hiInt(c.left) + ' left by eBay\u2019s own count (read ' + esc(hiAgo(c.read_at)) + ')' : ' by our count (eBay\u2019s own was not read in the last three hours)') +
        '. eBay\u2019s day turns at ' + esc(hiClock(c.reset)) + ' UK. People may go on to ' + hiInt(c.people) + '. ' + hiInt(c.kept) + ' are kept for the team now; the hourly jobs take about ' + hiInt(c.hour) + ' an hour from the rest. ' + hiCallsBy(c)) +
      li('Listings:', hiInt(s.held) + ' UK listings held \u00b7 ' + hiInt(s.read_n) + ' with a sold count \u00b7 ' + hiInt(s.selling) + ' selling (' + (rh.board_sold || 5) + '+) \u00b7 ' + hiInt(s.vel_n) + ' with a measured pace \u00b7 ' + hiInt(s.reads_today) + ' sold counts read today.') +
      li('Every hour:', 'the keyword scan (up to ' + rh.scan_kws + ' keywords), sold counts at 13 minutes past (up to ' + rh.reads_13 + ') and at 47 past (up to ' + rh.reads_47 + '), ' + rh.shops + ' seller shops. Seller profiles four times a day.') +
      li('How well the reads are spent:', (s.track && s.track.first ? hiInt((Number(s.track.sells) || 0) + (Number((s.more || {}).sells) || 0)) + ' of ' + hiInt((Number(s.track.read) || 0) + (Number((s.more || {}).read) || 0)) + ' listings read in the last two runs sold 5 or more. eBay\u2019s own search ranking decides what is read first.' : 'shown after the next run')) +
      li('Last sold-count runs:', ':13 \u2014 ' + run(s.track) + ' \u00b7 :47 \u2014 ' + run(s.more) + (s.scan && s.scan.at ? ' \u00b7 last scan ' + esc(hiAgo(s.scan.at)) + ', ' + hiInt(s.scan.new_24h) + ' new listings in 24 h' : '')) +
      li('Sellers:', hiInt(se.profiled) + ' profiled \u00b7 ' + hiInt(se.locked) + ' locked drop shippers \u00b7 ' + hiInt(se.shops) + ' shops read (' + hiInt(se.shops_24h) + ' in 24 h).') +
      li('Supplier proof:', hiInt(p.proven) + ' products with an identical supplier \u00b7 ' + hiInt(p.pictured_24h) + ' picture searches in 24 h (' + hiInt(p.pictured) + ' in all) \u00b7 ' + hiInt(p.waiting) + ' queued \u00b7 ' + hiInt(p.to_check) + ' picture matches waiting for a look by eye \u00b7 by eye so far: ' + hiInt(p.eye_same) + ' same, ' + hiInt(p.eye_diff) + ' not the same.') +
      li('AliExpress reader:', s.reader ? esc(hiAgo(s.reader.at)) + ' \u2014 ' + esc(s.reader.note) : 'has not asked for a listing yet') +
      li('Automatic photo check (office PC, three times an hour):', s.eye ? esc(hiAgo(s.eye.at)) + ' \u2014 looked at ' + (s.eye.listings ? hiInt(s.eye.listings) + ' listing(s), ' : '') + hiInt(s.eye.seen) + ' look-alike(s): ' + hiInt(s.eye.same) + ' the same product, ' + hiInt(s.eye.diff) + ' different, ' + hiInt(s.eye.unsure) + ' left for a person' + (s.eye.note ? ' \u00b7 ' + esc(s.eye.note) : '') : (s.agent ? esc(hiAgo(s.agent.at)) + ' \u2014 ' + esc(s.agent.note) : 'no check filed yet')) +
      (s.eye_check ? li('Its own daily test:', esc(hiAgo(s.eye_check.at)) + ' \u2014 on ' + hiInt(s.eye_check.n) + ' pair(s) whose answer is known it agrees on ' + hiInt(s.eye_check.agree) + (Number(s.eye_check.wrong_same) > 0 ? ' and called ' + hiInt(s.eye_check.wrong_same) + ' different product(s) the same: it files no \u201csame\u201d until a test passes' : ' and called no different product the same')) : '') +
      (s.ae ? li('Picture searches through the AliExpress connection:', hiInt(s.ae.hour) + ' listing(s) this hour, ' + hiInt(s.ae.hour_before) + ' the hour before \u00b7 ' + (s.ae.pace > 0 ? hiInt(s.ae.pace) + ' a minute' : '<span style="color:var(--bad)">resting (pace 0)</span>') + ', every minute \u00b7 ' + (s.ae.queue >= 0 ? hiInt(s.ae.queue) + ' next in line' : 'queue not built yet') +
        ' \u00b7 AliExpress calls today: ' + hiInt(s.ae.calls) + ', ' + hiInt(s.ae.refused) + ' refused for coming too fast (asked again)' + (s.ae.hold ? ' \u00b7 <span style="color:var(--bad)">AliExpress has paused the reads until ' + esc(hiClock(s.ae.hold)) + '</span>' : s.ae.slow ? ' \u00b7 going at half speed until ' + esc(hiClock(s.ae.slow)) + ', after a pause by AliExpress' : '') +
        (hiCan(HI_MGMT) ? '<div style="margin-top:5px"><span class="lab" style="margin-right:6px">Listings a minute</span>' + [0, 2, 4, 6, 8].map(function (n) { return '<button type="button" class="hi-box' + (Number(s.ae.pace) === n ? ' on' : '') + '" data-pace="' + n + '">' + (n === 0 ? 'Rest' : n) + '</button>'; }).join('') + '</div>' : '')) : '') +
      (s.api ? li('AliExpress connection:', 'last round ' + esc(hiAgo(s.api.at)) + ': ' + hiInt(s.api.searched) + ' listing(s) searched by photo, ' + hiInt(s.api.proven) + ' with an identical supplier, ' + hiInt(s.api.reread) + ' supplier(s) read again' + (Number(s.api.unanswered) > 0 ? ', ' + hiInt(s.api.unanswered) + ' not answered' : '')) : li('AliExpress on the office PC:', s.guest ? (s.guest.v === '1' ? '<span style="color:var(--bad)">signed OUT</span> when it last read (' + esc(hiAgo(s.guest.at)) + '): prices read are a guest\u2019s prices. Sign in to AliExpress in that Chrome.' : 'signed in when it last read (' + esc(hiAgo(s.guest.at)) + ')') : 'not known yet \u2014 said by the next picture search')) +
      (s.done ? li('Finished products:', '<b>' + hiInt(s.done.today) + '</b> today of ' + hiInt(s.done.target) + (s.done.last ? ' \u00b7 ' + hiInt(s.done.last.waiting) + ' have a proven supplier and a profit and wait: ' + hiInt(s.done.last.need_tp) + ' for Terapeak, ' + hiInt(s.done.last.need_hist) + ' for the listing\u2019s own sales, ' + hiInt(s.done.last.need_links) + ' for more links' + (Number(s.done.last.twins) > 0 ? ' \u00b7 ' + hiInt(s.done.last.twins) + ' are the same product from another seller' : '') : '') +
        (hiCan(HI_MGMT) ? '<div style="margin-top:5px"><span class="lab" style="margin-right:6px">Finished products a day</span>' + [0, 200, 300, 450, 600].map(function (n) { return '<button type="button" class="hi-box' + (Number(s.done.target) === n ? ' on' : '') + '" data-target="' + n + '">' + (n === 0 ? 'Off' : n) + '</button>'; }).join('') + '</div>' : '')) : '') +
      (s.tp ? li('Terapeak today:', hiInt(s.tp.used) + ' requests since 08:00 UK' + (s.tp.n ? ' \u00b7 ' + hiInt(s.tp.n.td) + ' reads, ' + hiInt(s.tp.n.bd) + ' of them the portal\u2019s own (at most ' + hiInt(s.tp.max.bg_day) + ' a day and ' + hiInt(s.tp.max.bg_hour) + ' an hour, so eBay keeps the Chrome signed in; a person\u2019s read always goes first)' : '') + '.' + (s.tp.until ? ' <span style="color:var(--bad)">' + (s.tp.why === 'limit' ? 'eBay has closed it for the day' : 'eBay has signed the Chrome out') + '; next try at ' + esc(hiClock(s.tp.until)) + ' UK.</span>' : '')) : '') +
      (s.night ? li('Market data read ahead by night:', (s.night.set > 0 ? 'up to ' + hiInt(s.night.set) + ' listings a night, 00:10 to 06:50 UK, inside the portal\u2019s own share of Terapeak above' : '<span style="color:var(--bad)">off</span>') + ' \u00b7 ' + hiInt(s.night.last) + ' queued in the last 24 hours' + (s.night.waiting ? ', ' + hiInt(s.night.waiting) + ' waiting for the Terapeak reader' : '') +
        hiInfo('What this is', 'Terapeak and the listing\u2019s own sales history are read ahead for the Opportunities rows, then for the competitors already found for our own listings, then for the rest of what sells, so the market data under a row shows at once. A market read in the last three days is not read again. It costs no eBay call; the reads run on the Claude plan signed in on the office PC, like every Terapeak read.') +
        (hiCan(HI_MGMT) ? '<div style="margin-top:5px"><span class="lab" style="margin-right:6px">Listings a night</span>' + [0, 60, 150, 300, 600].map(function (n) { return '<button type="button" class="hi-box' + (Number(s.night.set) === n ? ' on' : '') + '" data-night="' + n + '">' + (n === 0 ? 'Off' : n) + '</button>'; }).join('') + '</div>' : '')) : '') +
      (s.bulk ? li('eBay\u2019s read of twenty listings in one call:', (s.bulk.ok ? 'answered ' + hiInt(s.bulk.items) + ' of ' + hiInt(s.bulk.asked) + ' listings, ' + hiInt(s.bulk.with_sold) + ' with a sold count' : 'refused' + (s.bulk.status ? ' (' + esc(String(s.bulk.status)) + ')' : '') + ': ' + esc(s.bulk.error || '')) + ' \u00b7 asked ' + esc(hiAgo(s.bulk.at))) : '') +
      (hiFeeView() ? li('Stopped parts:', s.stalls && (s.stalls.list || []).length ? s.stalls.list.map(function (x) { return esc(x.msg); }).join(' \u00b7 ') : 'none' + (s.stalls && s.stalls.at ? ' (checked ' + esc(hiAgo(s.stalls.at)) + ')' : '')) : '') +
      li('eBay fee page:', s.fees ? 'compared ' + esc(hiAgo(s.fees.at)) + ' \u2014 ' + esc(s.fees.note) : 'no comparison filed yet') + '</ul>';
  }
  function hiClock(iso) { var t = Date.parse(iso); return isFinite(t) ? new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) : ''; }
  /* the status box, and its pace boxes (Management): how many listings a minute the picture searches take */
  function hiStatusPaint(s) {
    var el = $('hiStatusBody'); if (!el) return;
    el.innerHTML = hiStatusHtml(s);
    el.querySelectorAll('[data-night]').forEach(function (b) {
      b.onclick = function () {
        var n = Number(b.getAttribute('data-night'));
        api('hiNightSet', { n: n }).then(function () { toast(n ? 'The night reads ' + n + ' markets ahead, from tonight' : 'The night\u2019s market pre-read is off'); return api('hiStatus', {}); })
          .then(function (s2) { hiStatusPaint(s2); HI.live = s2; hiPaintLive(); }).catch(function (e) { toast('Could not change it: ' + e.message); });
      };
    });
    el.querySelectorAll('[data-target]').forEach(function (b) {
      b.onclick = function () {
        var n = Number(b.getAttribute('data-target'));
        api('hiDoneSet', { n: n }).then(function () { toast(n ? 'Up to ' + n + ' finished products a day' : 'No new products are finished until this is switched on again'); return api('hiStatus', {}); })
          .then(function (s2) { hiStatusPaint(s2); HI.live = s2; hiPaintLive(); }).catch(function (e) { toast('Could not change it: ' + e.message); });
      };
    });
    el.querySelectorAll('[data-pace]').forEach(function (b) {
      b.onclick = function () {
        var n = Number(b.getAttribute('data-pace'));
        api('hiApiPace', { pace: n }).then(function () { toast(n ? 'Picture searches: ' + n + ' listings a minute from the next round' : 'Picture searches are resting'); return api('hiStatus', {}); })
          .then(function (s2) { hiStatusPaint(s2); HI.live = s2; hiPaintLive(); }).catch(function (e) { toast('Could not change the pace: ' + e.message); });
      };
    });
  }
  /* 28 Dec 2026 (owner: "why is it not updating constantly"): the page had no clock of its own, so it showed what stood
     when it was opened until somebody pressed Refresh. It now asks every two minutes while it is on screen: the live line
     (one light question, hiStatus), the winners, and the whole board whenever a supplier was proven or judged since the
     last look, and at least every ten minutes. Nothing is redrawn under a hand: a row that stands open, a box being
     typed in, marked text or a search keeps the list as it is until that is done. A page nobody has touched for half an
     hour asks every ten minutes. */
  var HI_AUTO = { t: 0, act: Date.now(), n: 0, mark: '', board: Date.now(), asked: 0 };
  function hiAutoBusy() {
    var a = document.activeElement, tag = a && a.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (Object.keys(HI.open || {}).length) return true;
    try { if (window.getSelection && String(window.getSelection()) !== '') return true; } catch (e) {}
    return false;
  }
  function hiPaintLive() {
    var el = $('hiLive'), s = HI.live; if (!el) return;
    if (!s) { el.innerHTML = ''; return; }
    var p = s.proof || {}, ae = s.ae || null, on = ae && ae.pace > 0 && !ae.hold;
    el.innerHTML = '<span title="this page asks again by itself every two minutes"><span class="dot' + (ae && !on ? ' off' : '') + '"></span>Live \u00b7 ' + esc(hiClock(s.at)) + '</span>' +
      (ae ? '<span>Picture searches: <b>' + hiInt(ae.hour) + '</b> this hour \u00b7 <b>' + hiInt(p.pictured_24h) + '</b> in 24 h' + (ae.hold ? ' \u00b7 <span style="color:var(--bad)">paused by AliExpress until ' + esc(hiClock(ae.hold)) + '</span>' : ae.pace > 0 ? ' \u00b7 ' + hiInt(ae.pace) + ' a minute' : ' \u00b7 <span style="color:var(--bad)">resting</span>') + '</span>' : '<span>Picture searches: <b>' + hiInt(p.pictured_24h) + '</b> in 24 h</span>') +
      (s.done ? '<span title="a product is finished when it has a proven supplier with free delivery or Choice, up to three AliExpress links, its market data and a profit of \u00a3' + hiIdeaProfit() + ' or more"><b style="color:var(--ok)">' + hiInt(s.done.today) + '</b> finished today of ' + hiInt(s.done.target) + (s.done.waiting ? ' \u00b7 <b>' + hiInt(s.done.waiting) + '</b> waiting for their market data' : '') + '</span>' : '') +
      '<span><b>' + hiInt(p.waiting) + '</b> queued</span>' +
      '<span><b>' + hiInt(p.proven) + '</b> products with a proven supplier</span>' +
      '<span><b>' + hiInt(p.to_check) + '</b> look-alikes waiting for the photo check</span>' +
      (p.ship_free == null ? '' : '<span title="every AliExpress reading on record, by what its delivery to the UK is. Only free delivery or Choice gives a cost.">Delivery: <b>' + hiInt(p.ship_free) + '</b> free or Choice \u00b7 <b>' + hiInt(p.ship_paid) + '</b> charged \u00b7 <b>' + hiInt(p.ship_unread) + '</b> not read yet</span>');
  }
  function hiAutoTick(first) {
    if (!$('hiBody') || document.hidden) return;
    if (!first && Date.now() - HI_AUTO.act > 1800000 && (++HI_AUTO.n % 5)) return;
    if (Date.now() - HI_AUTO.asked < 30000) return;
    HI_AUTO.asked = Date.now();
    api('hiStatus', {}).then(function (s) {
      HI.live = s; hiPaintLive();
      if (!!s.mgmt_view !== !!HI.wide) { HI.wide = !!s.mgmt_view; hiPaintTabs(); }   /* the wide view: its tabs appear with the first status */
      if ($('hiStatusFold') && $('hiStatusFold').open) hiStatusPaint(s);
      var p = s.proof || {}, mark = [p.proven, p.eye_same, p.eye_diff, (s.done || {}).today].join('|'), changed = !!HI_AUTO.mark && mark !== HI_AUTO.mark;
      HI_AUTO.mark = mark;
      if (first || !$('hiBody') || HI.tab !== 'opps' || HI.loading || hiAutoBusy()) return;
      var q = hiParams(); if (q.q || q.kw) return;
      if (changed || Date.now() - HI_AUTO.board > 600000) { HI_AUTO.board = Date.now(); hiLoad(true); }
      else if (HI.view === 'done') hiLoadDone(true); else hiLoadWin(true);
    }).catch(function () { /* asked again in two minutes */ });
  }
  function hiAutoStart() {
    HI_AUTO.act = Date.now(); HI_AUTO.board = Date.now();
    if (!HI_AUTO.t) {
      HI_AUTO.t = setInterval(function () { hiAutoTick(false); }, 120000);
      var touch = function () { HI_AUTO.act = Date.now(); };
      ['pointerdown', 'keydown', 'wheel'].forEach(function (ev) { document.addEventListener(ev, touch, { passive: true }); });
      document.addEventListener('visibilitychange', function () { if (!document.hidden) hiAutoTick(false); });
    }
    /* the first question waits until the winners and the board have been asked for: a fresh engine does its start-up work
       once, not three times side by side (seen live after the deploy: the board timed out behind them) */
    hiPaintLive(); setTimeout(function () { hiAutoTick(true); }, 7000);
  }
  function hiStatusBind() {
    var box = $('hiStatusFold'); if (!box || box.__b) return; box.__b = 1;
    box.addEventListener('toggle', function () {
      if (!box.open) return;
      var el = $('hiStatusBody'); if (!el) return;
      el.innerHTML = '<div class="spinner"></div>';
      api('hiStatus', {}).then(function (s) { hiStatusPaint(s); HI.live = s; hiPaintLive(); }).catch(function (e) { if ($('hiStatusBody')) $('hiStatusBody').innerHTML = '<div class="hi-hint">Could not load: ' + esc(e.message) + '</div>'; });
    });
  }

  function hiPaintTiles() {
    if (!$('hiBody')) return;
    hiPaintFolds();
    if (!hiFeeView() || !$('hiTiles')) return;
    if (!HI.data) { setHTML('hiTiles', '<div class="hi-tiles">' + ['UK listings tracked', 'Identical supplier proven', 'Waiting for the picture search', 'Shortlisted \u00b7 hunted', 'Keywords', 'eBay calls today', 'AliExpress reader'].map(function (k) { return '<div class="hi-tile"><span class="k">' + k + '</span><b>\u2026</b><span class="s">&nbsp;</span></div>'; }).join('') + '</div>'); return; }
    var d = HI.data || {}, c = d.counts || {}, b = d.budget || {}, kws = d.keywords || [], br = d.brief || {};
    var active = kws.filter(function (k) { return Number(k.active) === 1; }).length;
    var pl = d.pipeline || {};
    var stOpen = !!document.querySelector('#hiTiles .hi-stallf[open]');
    setHTML('hiTiles', '<div class="hi-tiles">' +
      '<div class="hi-tile gold"><span class="k">UK listings tracked</span><b>' + hiInt(c.n) + '</b><span class="s">' + hiInt(c.read_n) + ' with a sold count \u00b7 ' + hiInt(c.ours) + ' ours (hidden)</span></div>' +
      '<div class="hi-tile ok"><span class="k">Identical supplier proven</span><b>' + hiInt(br.identical) + '</b><span class="s">of the ' + hiInt(br.rows) + ' shown \u00b7 ' + hiInt(Number(c.selling) > 0 ? c.selling : br.rows) + ' sell in all</span></div>' +
      '<div class="hi-tile"><span class="k">Waiting for the picture search</span><b>' + hiInt(pl.waiting) + '</b><span class="s">' + hiInt(pl.pictured_24h) + ' searched in 24 h</span></div>' +
      '<div class="hi-tile"><span class="k">Shortlisted \u00b7 hunted</span><b>' + hiInt(c.shortlisted) + ' \u00b7 ' + hiInt(c.hunted) + '</b><span class="s">your picks, and the hunts made</span></div>' +
      '<div class="hi-tile"><span class="k">Keywords</span><b>' + active + '</b><span class="s">' + (kws.length - active) + ' paused</span></div>' +
      '<div class="hi-tile' + (b.used >= b.cap ? ' bad' : '') + '"><span class="k">eBay calls today</span><b>' + hiInt(b.used) + '<span style="font-size:12px;color:var(--text-3)"> / ' + hiInt(b.cap) + '</span></b><span class="s">since ' + esc(b.start ? hiClock(new Date(b.start).toISOString()) : '08:00') + ' UK, when eBay\u2019s day turns</span></div>' +
      '<div class="hi-tile' + (d.reader ? '' : ' warn') + '"><span class="k">AliExpress reader</span><b style="font-size:14px;margin-top:8px">' + (d.reader ? esc(hiAgo(d.reader.at)) : 'not yet') + '</b><span class="s"></span></div>' +
      '</div>' + hiStallHtml(d.stalls));
    if (stOpen) { var so = document.querySelector('#hiTiles .hi-stallf'); if (so) so.open = true; }
    hiTpCheckBind();
  }
  /* 1 Jan 2027: the click box under "eBay has signed the Terapeak Chrome out" (the same as on the Product Hunt page) */
  var HI_TP_SAID = '';
  function hiTpCheckBind() {
    var b = document.querySelector('#hiTiles [data-tpcheck]'); if (!b) return;
    b.onclick = function () { window.m98mTpCheck(b, b.parentNode.querySelector('.hi-tpsaid'), function (lanes, said) {
      HI_TP_SAID = said; var s = document.querySelector('#hiTiles .hi-tpsaid'), x = document.querySelector('#hiTiles [data-tpcheck]');
      if (s) s.textContent = said || 'Terapeak reads again.'; if (x) x.disabled = !said;
    }); };
  }
  /* a part that stopped: one small closed line under the tiles, Management and the Ops Head only; the sentence with what to do opens on a click */
  function hiStallHtml(list) {
    list = (list || []).filter(function (s) { return s && s.msg; });
    if (!list.length) return '';
    var hard = list.filter(function (s) { return !s.wait; }).length;
    return '<details class="hi-i hi-stallf' + (hard ? ' bad' : '') + '"><summary title="click to read">' + (hard ? '\u26A0 ' + (hard === 1 ? 'One part has stopped' : hard + ' parts have stopped') : 'Terapeak opens again at about 08:00 UK') + '</summary><div>' + list.map(function (s) { return '<div>' + esc(s.msg) + (s.act === 'tpcheck' ? '<div style="margin-top:6px"><button type="button" class="hi-box" data-tpcheck="1">I have signed in</button> <span class="hi-tpsaid">' + esc(HI_TP_SAID) + '</span></div>' : '') + '</div>'; }).join('') + '</div></details>';
  }
  function hiPaintFolds() {
    if (!$('hiFolds') || $('hiStatusFold')) return;   /* drawn once: an open box is not redrawn under the reader */
    setHTML('hiFolds', '<details class="hi-fold" id="hiGrowthFold"><summary>Growth, day by day \u2014 new selling products, suppliers proven, products that pay</summary><div id="hiGrowthBody"></div></details>' +
      '<details class="hi-fold" id="hiStatusFold"><summary>Research status \u2014 what ran today, how often each part runs</summary><div id="hiStatusBody"></div></details>');
    hiStatusBind();
    hiGrowthBind();
  }
  /* 26 Dec 2026 (owner: "the growth of new ideas and new products must keep evolving"): one line a UK day, written by
     the engine every hour — whether the machine found more than yesterday is read off a table, not guessed */
  function hiGrowthHtml(s) {
    var g = s.growth || [], minP = hiMinProfit(), n = function (v) { return hiInt(Number(v) || 0); };
    if (!g.length) return '<div class="hi-hint">The first line is written within the hour. One line is kept for each UK day from 26 Dec 2026.</div>';
    var sum = function (k) { return g.slice(0, 7).reduce(function (a, r) { return a + (Number(r[k]) || 0); }, 0); };
    var head = [['Finished products', 'products completed that day: proven supplier, up to three links, market data, a profit'], ['New selling products', 'UK listings first seen that day that already sell, not ours'], ['Picture searches', 'AliExpress searches by picture filed that day'], ['Photo looks', 'photo pairs judged that day, by the automatic check or a person'], ['Suppliers proven', 'products whose identical supplier was proven that day for the first time'], ['Pay \u00a3' + minP + '+', 'of those, the ones that reach the profit bar at our price'], ['Ideas', 'of those, the ones in the idea band with proven demand']];
    return '<table class="hi-mini" style="margin:8px 12px 10px;width:calc(100% - 24px)"><thead><tr><th style="text-align:left">UK day</th>' + head.map(function (x) { return '<th title="' + hiA(x[1]) + '">' + esc(x[0]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      g.map(function (r, i) { return '<tr' + (i === 0 ? ' style="font-weight:800"' : '') + '><td style="text-align:left">' + esc(hiDate(r.day)) + (i === 0 ? ' \u00b7 so far' : '') + '</td><td>' + (r.done == null ? '\u2014' : n(r.done)) + '</td><td>' + n(r['new']) + '</td><td>' + n(r.pictured) + '</td><td>' + n(r.looks) + '</td><td>' + n(r.proven) + '</td><td style="color:var(--ok)">' + n(r.pays) + '</td><td>' + n(r.ideas) + '</td></tr>'; }).join('') +
      (g.length > 1 ? '<tr style="border-top:1px solid var(--gold-line);font-weight:800"><td style="text-align:left">Last ' + Math.min(7, g.length) + ' days</td><td>' + n(sum('done')) + '</td><td>' + n(sum('new')) + '</td><td>' + n(sum('pictured')) + '</td><td>' + n(sum('looks')) + '</td><td>' + n(sum('proven')) + '</td><td style="color:var(--ok)">' + n(sum('pays')) + '</td><td>' + n(sum('ideas')) + '</td></tr>' : '') +
      '</tbody></table>';
  }
  function hiGrowthBind() {
    var box = $('hiGrowthFold'); if (!box || box.__b) return; box.__b = 1;
    box.addEventListener('toggle', function () {
      if (!box.open) return;
      var el = $('hiGrowthBody'); if (!el) return;
      el.innerHTML = '<div class="spinner"></div>';
      api('hiStatus', {}).then(function (s) { if ($('hiGrowthBody')) $('hiGrowthBody').innerHTML = hiGrowthHtml(s); }).catch(function (e) { if ($('hiGrowthBody')) $('hiGrowthBody').innerHTML = '<div class="hi-hint">Could not load: ' + esc(e.message) + '</div>'; });
    });
  }

  /* the tab row belongs to the Hunting page now: it repaints there so the counts follow the data */
  function hiPaintTabs() { if (typeof window.HD_TABS_PAINT === 'function') { window.HD_TABS_PAINT(); } }

  function hiPaintBody() {
    var box = $('hiBody'); if (!box) return;
    HI.painted = HI.tab;
    if (HI.tab === 'fresh') { hiPaintFresh(box); return; }     /* these six need no board */
    if (HI.tab === 'viol') { hiPaintViol(box); return; }
    if (HI.tab === 'deep') { hiPaintDeep(box); return; }
    if (HI.tab === 'seasons') { hiPaintSeasons(box); return; }
    if (HI.tab === 'sellers') { hiPaintSellers(box); return; }
    if (HI.tab === 'proof' && hiWideOn()) { hiPaintProof(box); return; }
    if (!HI.data && !(HI.tab === 'opps' && hiOwnView())) { HI.painted = ''; box.innerHTML = HI.boardErr ? '<div class="hu-empty">The board could not load.<span>' + esc(HI.boardErr) + '</span></div>' : '<div class="spinner"></div>'; return; }
    if (HI.tab === 'opps') hiPaintOpps(box);
    else if (HI.tab === 'keywords') hiPaintKeywords(box);
    else if (HI.tab === 'watch') hiPaintWatch(box);
    else if (HI.tab === 'outcomes') hiPaintOutcomes(box);
    else if (HI.tab === 'rules' && hiCan(HI_OWNER)) hiPaintRules(box);
    else hiPaintOpps(box);
  }

  /* ============================== THE PRODUCT TABLE (every list of listings) ============================== */
  /* 24 Dec 2026: Opportunities, New & selling and Deep research draw the same row, so a hunter reads one layout:
     the eBay photo and title with what the row IS (winner, rising, drop-ship seller, big seller, options), the
     owner's bar (sold in 15 and in 30 days and how that is known), the supplier's own photo with what the match is,
     and the profit by the company calculator. Every heading sorts. */
  function hiPace(r) { var v = Number(r.vel7) >= 0 ? Number(r.vel7) : Number(r.vel_all); return v >= 0 ? v : null; }
  function hiMinProfit() { var d = HI.data || HI.done || HI.win || HI.fresh || {}; return (d.rules && d.rules[HI.preset] && Number(d.rules[HI.preset].min_profit)) || 3; }
  function hiIdeaProfit() { var d = HI.data || HI.done || HI.win || HI.fresh || {}, v = d.rules && d.rules[HI.preset] ? Number(d.rules[HI.preset].idea_profit) : 0; return v > 0 ? v : 2; }
  /* 25 Dec 2026 (owner: "hunters see what their calculator shows — the price, the supplier's cost, the profit; the
     detail is for management"): the fee lines reach Management and the Ops Head only (the engine does not send them
     to anyone else) */
  function hiFeeView() { return hiCan(HI_OWNER); }
  /* 26 Dec 2026 (owner: "we never play below the competitor — we compete \u00a32 to \u00a33 higher"): how far above their
     price we list, from the Criteria (their price + min … + max) */
  function hiUp() {
    var d = HI.data || HI.done || HI.win || HI.fresh || {}, r = (d.rules && d.rules[HI.preset]) || {};
    var mn = Number(r.price_up_min) >= 0 && r.price_up_min != null && r.price_up_min !== '' ? Number(r.price_up_min) : 2, mx = Number(r.price_up_max) >= 0 && r.price_up_max != null && r.price_up_max !== '' ? Number(r.price_up_max) : 3;
    return { min: mn, max: Math.max(mn, mx) };
  }
  function hiProfitCol(v) { return v >= hiMinProfit() ? 'var(--ok)' : v >= hiIdeaProfit() ? 'var(--warn)' : 'var(--bad)'; }
  /* 25 Dec 2026 (owner: "the AliExpress item must be the SAME item — anything else is worthless"): a supplier counts
     only when it is the identical product, and the pill says how that is known. Anything else is a lead to check by
     eye and never carries a cost. */
  var HI_PROOF = {
    eye: ['Confirmed by eye', 'ok', 'a person or the checking agent looked at both photos and confirmed the same product'],
    photo: ['Same photo', 'ok', 'the supplier\u2019s photo and the eBay photo are the same picture'],
    picture: ['Picture match', 'warn', 'found in the first six places of AliExpress\u2019s search by picture and the titles agree; not yet looked at by eye']
  };
  var HI_MATCH = {
    identical: ['Picture match', 'warn', 'found by AliExpress\u2019s search by picture and the titles agree'],
    check: ['Picture match \u00b7 to check', 'warn', 'found in the first six places of AliExpress\u2019s search by picture and the titles agree \u2014 the likeliest supplier, but not costed until someone has looked at both photos'],
    close: ['Look-alike \u00b7 lead', '', 'found by picture; the titles agree only in part \u2014 a lead to check, never costed'],
    title: ['Found by words \u00b7 lead', '', 'found by a search in words; the photos are not compared \u2014 a lead to check, never costed'],
    different: ['Different product', 'bad', 'the title disagrees, or someone marked it not the same']
  };
  function hiMatchPill(b) {
    if (b.own || b.src === 'own-link') return '<span class="hi-pill ok" title="a person put this link in: it is the standard for this product">Your own link</span>' + (b.pack ? ' <span class="hi-pill warn" title="the supplier\u2019s page does not name the pack this listing sells">Pack size to check</span>' : '');
    var p = b.match === 'identical' || b.proof ? (HI_PROOF[b.proof] || ((b.pd >= 0 && b.pd <= 12) ? HI_PROOF.photo : HI_PROOF.picture)) : (HI_MATCH[b.match] || HI_MATCH.title);
    return '<span class="hi-pill ' + p[1] + '" title="' + hiA(p[2]) + (b.img_rank ? ' \u00b7 place ' + b.img_rank + ' in the picture search' : '') + (b.pd >= 0 ? ' \u00b7 photos ' + b.pd + '% apart' : '') + '">' + p[0] + '</span>' +
      (b.pack ? ' <span class="hi-pill warn" title="the eBay listing sells a pack and the supplier\u2019s page does not name that pack: the price read there is not the price of what the listing sells, so it gives no cost \u2014 open the page and read the price of the same pack">Pack size to check</span>' : '');
  }
  /* 0 confirmed by eye · 1 the same photo · 2 a picture match to check · 3 another lead · 4 searched, none · 5 search queued */
  function hiSupRank(r) {
    var s = r.sup || {}, b = (s.reader || [])[0], l = (s.lead || [])[0];
    if (b) return b.proof === 'eye' ? 0 : 1;
    if (l && l.match === 'check') return 2;
    if (l || (s.matches || []).length) return 3;
    return r.pic_at ? 4 : 5;
  }
  /* 30 Dec 2026 (owner: "a box where I put my own link: its whole research is built from AliExpress"): one box on every row */
  function hiOwnBox(r) {
    var o = HI.own[r.item_id] || {}, id = hiA(r.item_id);
    if (o.busy) return '<div class="hi-hint" style="margin:6px 0 0"><span class="spinner" style="width:13px;height:13px;display:inline-block;vertical-align:middle;margin-right:6px"></span>Reading your link on AliExpress and looking for two more sellers\u2026</div>';
    return '<div class="hi-own"><input data-own="' + id + '" placeholder="Your own link" value="' + hiA(o.v || '') + '" aria-label="Your own AliExpress link for this product"><button class="minibtn" data-ownb="' + id + '" title="read this product on AliExpress, cost the row from it, and look for more sellers of the same thing">Use</button></div>' +
      (o.note ? '<div class="hi-hint" style="margin:3px 0 0' + (o.bad ? ';color:var(--bad)' : '') + '">' + esc(o.note) + '</div>' : '');
  }
  function hiOwnGo(id, v, repaint) {
    v = hiS(v).trim(); if (!v) { toast('Paste an AliExpress product link first.'); return; }
    if ((HI.own[id] || {}).busy) return;
    HI.own[id] = { busy: 1, v: v }; if (repaint) repaint();
    api('hiOwnLink', { item_id: id, url: v }).then(function (a) {
      HI.own[id] = { v: '', note: a.no_cost ? 'Your link is first now. It gives no cost: ' + a.no_cost + '.' : 'Your link is first now' + (a.found ? ', with ' + a.found + ' more seller(s) of the same product.' : '. No further seller with the same photo delivers free.'), bad: a.no_cost ? 1 : 0 };
      /* the row, its detail and the market data under it are worked again from this link */
      delete HI.mk[id]; HI.open[id] = 1; HI.stale = 1;
      if (repaint) repaint();
      if ($('hiDet_' + id)) hiLoadDetail(id, true);
    }).catch(function (e) { HI.own[id] = { v: v, note: e.message, bad: 1 }; if (repaint) repaint(); });
  }
  function hiSupPill(r) { return hiSupPill1(r) + '<div data-pkl="' + hiA(r.item_id) + '">' + hiPkLines(r.item_id) + '</div>' + hiOwnBox(r); }

  /* ---- 1 Jan 2027 (owner: "three suppliers behind every listing: let me choose Supplier 2 and 3 from the ones below, or feed
     them in by hand, and a box for what the lister has to know; all of it goes with the submission"). Kept on the engine per
     listing, so every hunter sees the same choice. The main supplier stays what it was: the first proven one. ---- */
  function hiPkPid(x) { if (!x) return ''; if (x.pid) return String(x.pid); var m = String(x.url || '').match(/\/item\/(\d{8,})/); return m ? m[1] : ''; }
  function hiPkOf(id) { return (HI.picks || {})[id] || {}; }
  /* the identical suppliers that can be used: they deliver, and free or by Choice (the order of the list is the engine's) */
  function hiPkIdn(rows) {
    var l = (rows || []).filter(function (c) { return c.ship_uk !== 0 && c.match === 'identical' && c.url && hiShipKind(c) !== 'paid'; }), p = l.filter(function (c) { return Number(c.price_gbp) > 0; });
    return p.length ? p : l;
  }
  /* what goes with the hunt: the main one, then the chosen ones; a box nobody chose for takes the next identical supplier */
  function hiPkSlots(id, idn) {
    var k = hiPkOf(id), main = idn[0] || null, mp = hiPkPid(main), out = { main: main, 2: null, 3: null }, used = {};
    [2, 3].forEach(function (n) { var p = k['s' + n]; if (p && p.url && !(mp && hiPkPid(p) === mp)) { out[n] = { x: p, hand: 1 }; used[hiPkPid(p) || p.url] = 1; } });
    var rest = idn.slice(1).filter(function (r) { return !used[hiPkPid(r) || r.url]; });
    [2, 3].forEach(function (n) { if (!out[n] && rest.length) out[n] = { x: rest.shift(), hand: 0 }; });
    return out;
  }
  function hiPkLines(id) {
    var k = hiPkOf(id);
    return [2, 3].map(function (n) { var p = k['s' + n]; return p && p.url ? '<div class="hi-hint" style="margin:4px 0 0"><b style="color:var(--ok)">Supplier ' + n + '</b> <a class="hu-link" href="' + hiA(p.url) + '" target="_blank" rel="noopener noreferrer">' + (p.price_gbp > 0 ? hiGbp(p.price_gbp) : 'open') + ' \u2197</a></div>' : ''; }).join('') +
      (k.note ? '<div class="hi-hint" style="margin:4px 0 0" title="' + hiA(k.note) + '">\u270E a note for the lister</div>' : '');
  }
  function hiPkFacts(x) { return [x.rating > 0 ? x.rating + '\u2605' : '', Number(x.sold) > 0 ? hiInt(x.sold) + ' sold' : '', hiPkPid(x) ? (x.title || x.match ? esc(hiShipTxt(x)) : 'AliExpress has not been read') : 'not an AliExpress link, so not read'].filter(Boolean).join(' \u00b7 '); }
  function hiPkPanel(id) {
    var idn = HI.idn[id] || [], s = hiPkSlots(id, idn), k = hiPkOf(id), busy = HI.pkBusy[id] || '', have = (s.main ? 1 : 0) + (s[2] ? 1 : 0) + (s[3] ? 1 : 0);
    var line = function (name, x, tail) {
      return '<div class="ln">' + (x && x.img ? '<a href="' + hiA(x.url) + '" target="_blank" rel="noopener noreferrer"><img src="' + hiA(x.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></a>' : '<span class="no"></span>') + '<span class="w">' + name + '</span>' +
        (x ? '<span class="d"><a class="hu-link" href="' + hiA(x.url) + '" target="_blank" rel="noopener noreferrer"><b>' + (x.price_gbp > 0 ? hiGbp(x.price_gbp) : 'Open') + '</b>' + (hiPkPid(x) ? ' on AliExpress' : ' the page') + ' \u2197</a>' + (hiPkFacts(x) ? '<br>' + hiPkFacts(x) : '') + '</span>' : '') + tail + '</div>';
    };
    var h = '<div class="k">Suppliers for this hunt <span class="hi-pill ' + (have === 3 ? 'ok' : '') + '">' + have + ' of 3</span> ' +
      hiInfo('How the three are chosen', 'The <b>main supplier</b> is the first proven one: the same photo, or confirmed by eye, with free or Choice delivery. It gives the cost. <b>Supplier 2</b> and <b>Supplier 3</b> are the backups: press the box under any supplier below, or paste a link here. A box nobody chose for takes the next supplier with the same photo by itself. All three go with the hunt as Product Link 1, 2 and 3, and the note goes to the lister.') + '</div>';
    h += line('Main supplier', s.main, s.main ? '' : '<span class="d hi-hint" style="margin:0">None proven yet. Press <b>Same product</b> under a supplier below, or put your own link in the row\u2019s Supplier box.</span>');
    [2, 3].forEach(function (n) {
      var z = s[n], wait = busy === String(n);
      h += line('Supplier ' + n, z ? z.x : null, wait ? '<span class="d hi-hint" style="margin:0"><span class="spinner" style="width:13px;height:13px;display:inline-block;vertical-align:middle;margin-right:6px"></span>Saving\u2026</span>'
        : (z ? (z.hand ? '<span class="hi-pill ok">Chosen' + (z.x.by ? ' by ' + esc(z.x.by) : '') + '</span><button class="minibtn" data-pkx="' + n + '">Remove</button>' : '<span class="hi-pill" title="nobody chose for this box, so the next supplier with the same photo goes">Goes by itself</span>') : '') +
          (z && z.hand ? '' : '<div class="hi-own"><input data-pki="' + n + '" value="' + hiA(HI.pkV[id + ':' + n] || '') + '" placeholder="' + (z ? 'Or paste another link' : 'Paste the link of Supplier ' + n) + '" aria-label="Link of Supplier ' + n + '"><button class="minibtn" data-pka="' + n + '">Add</button></div>'));
    });
    var dn = HI.pkNote[id], t = dn != null ? dn : (k.note || '');
    h += '<div class="k" style="margin-top:10px">Note for the lister</div><textarea data-pkn="1" maxlength="1500" aria-label="Note for the lister" placeholder="What the lister has to know: which options to list or leave out, sizes and colours, what the pictures must show, anything you saw about this product.">' + esc(t) + '</textarea>' +
      '<div class="hi-row" style="margin:6px 0 0"><button class="hi-box sm" data-pks="1">Save note</button><span class="hi-hint" data-pkt="1" style="margin:0">' + hiPkNoteTxt(id) + '</span></div>';
    return h;
  }
  function hiPkNoteTxt(id) {
    var k = hiPkOf(id), dn = HI.pkNote[id];
    return HI.pkBusy[id] === 'note' ? 'Saving\u2026' : dn != null && hiS(dn) !== hiS(k.note) ? 'Not saved yet. It saves by itself when you leave the box.' : k.note ? 'Saved' + (k.note_by ? ' by ' + esc(k.note_by) : '') + '. It goes with the hunt to the lister.' : 'It goes with the hunt to the lister.';
  }
  /* the boxes under one supplier of the photo proof */
  function hiPkBtns(id, r) {
    if (r.match === 'different') return '';
    var pid = hiPkPid(r), main = (HI.idn[id] || [])[0];
    if (main && hiPkPid(main) === pid) return '<div class="hi-pkb"><span class="hi-pill ok">Main supplier</span></div>';
    var k = hiPkOf(id);
    return '<div class="hi-pkb">' + [2, 3].map(function (n) { var on = k['s' + n] && hiPkPid(k['s' + n]) === pid; return '<button class="minibtn' + (on ? ' on' : '') + '" data-pk="' + n + '" data-pid="' + hiA(pid) + '" title="' + (on ? 'press again to take it out' : 'keep this one as Supplier ' + n + '; it goes with the hunt') + '">' + (on ? '\u2713 ' : '') + 'Supplier ' + n + '</button>'; }).join('') + '</div>';
  }
  function hiPkPaint(id, all) {
    document.querySelectorAll('[data-pkl="' + id + '"]').forEach(function (e) { e.innerHTML = hiPkLines(id); });
    var el = $('hiPk_' + id); if (!el) return;
    el.innerHTML = hiPkPanel(id); hiPkBind(id, el);
    var det = $('hiDet_' + id); if (!det || all === false) return;
    det.querySelectorAll('[data-pkc]').forEach(function (c) { c.innerHTML = hiPkBtns(id, { pid: c.getAttribute('data-pkc'), match: 'x' }); });
    hiPkBindBtns(id, det);
  }
  function hiPkBindBtns(id, det) {
    det.querySelectorAll('[data-pk]').forEach(function (b) { b.onclick = function () {
      var n = Number(b.getAttribute('data-pk')), pid = b.getAttribute('data-pid'), p = hiPkOf(id)['s' + n];
      hiPkSave(id, p && hiPkPid(p) === pid ? { slot: n, clear: 1 } : { slot: n, pid: pid }, String(n));
    }; });
  }
  function hiPkBind(id, el) {
    el.querySelectorAll('[data-pkx]').forEach(function (b) { b.onclick = function () { var n = Number(b.getAttribute('data-pkx')); hiPkSave(id, { slot: n, clear: 1 }, String(n)); }; });
    var add = function (n) {
      var i = el.querySelector('[data-pki="' + n + '"]'), v = hiS(i && i.value); if (!v) { toast('Paste the supplier\u2019s product link first.'); if (i) i.focus(); return; }
      hiPkSave(id, { slot: n, url: v }, String(n));
    };
    el.querySelectorAll('[data-pka]').forEach(function (b) { b.onclick = function () { add(Number(b.getAttribute('data-pka'))); }; });
    el.querySelectorAll('[data-pki]').forEach(function (i) { var n = Number(i.getAttribute('data-pki')); i.oninput = function () { HI.pkV[id + ':' + n] = i.value; }; i.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); add(n); } }; });
    var t = el.querySelector('[data-pkn]'), say = function () { var s = el.querySelector('[data-pkt]'); if (s) s.innerHTML = hiPkNoteTxt(id); };
    if (t) { t.oninput = function () { HI.pkNote[id] = t.value; say(); }; t.onchange = function () { hiPkNoteSave(id).catch(function () {}); }; }
    var sb = el.querySelector('[data-pks]'); if (sb) sb.onclick = function () { hiPkNoteSave(id).catch(function () {}); };
  }
  function hiPkNoteSave(id) {
    var v = HI.pkNote[id]; if (v == null || hiS(v) === hiS(hiPkOf(id).note)) return Promise.resolve();
    return hiPkSave(id, { note: v }, 'note');
  }
  function hiPkSave(id, ask, what) {
    if (HI.pkBusy[id] && what !== 'note') { toast('One moment, the last choice is still being saved.'); return Promise.resolve(); }
    var mine = what !== 'note' || !HI.pkBusy[id]; if (mine) HI.pkBusy[id] = what;
    var main = (HI.idn[id] || [])[0], note = ask.note;
    var txt = function () { var el = $('hiPk_' + id), s = el && el.querySelector('[data-pkt]'); if (s) s.innerHTML = hiPkNoteTxt(id); };
    if (what === 'note') txt(); else hiPkPaint(id, false);
    return api('hiPickSet', Object.assign({ item_id: id, main: hiPkPid(main) }, ask)).then(function (a) {
      if (mine) delete HI.pkBusy[id];
      HI.picks = HI.picks || {}; HI.picks[id] = a.pick || {};
      if (what === 'note') { if (HI.pkNote[id] === note) delete HI.pkNote[id]; txt(); document.querySelectorAll('[data-pkl="' + id + '"]').forEach(function (e) { e.innerHTML = hiPkLines(id); }); return; }
      if (ask.url) delete HI.pkV[id + ':' + ask.slot];
      hiPkPaint(id);
      toast(a.said || (ask.clear ? 'Supplier ' + ask.slot + ' is taken out.' : 'Kept as Supplier ' + ask.slot + '.'));
    }).catch(function (e) { if (mine) delete HI.pkBusy[id]; if (what === 'note') txt(); else hiPkPaint(id); toast('Not saved: ' + e.message); if (what === 'note') throw e; });
  }
  /* asked with the page, and again for one product at the moment it is finalised */
  function hiPicksLoad(id) {
    return api('hiPicks', id ? { item_id: id } : {}).then(function (a) {
      var got = a.picks || {}, was = HI.picks || {};
      if (id) { HI.picks = was; if (got[id]) was[id] = got[id]; else delete was[id]; }
      else { HI.picks = got; Object.keys(got).forEach(function (x) { document.querySelectorAll('[data-pkl="' + x + '"]').forEach(function (e) { e.innerHTML = hiPkLines(x); }); var p = $('hiPk_' + x); if (p && !p.contains(document.activeElement)) hiPkPaint(x); }); }
    });
  }
  function hiSupPill1(r) { var c = hiChgPill((r.sup || {}).chg); return hiSupPill0(r) + (c ? '<div style="margin:4px 0 0">' + c + '</div>' : ''); }
  function hiSupPill0(r) {
    var s = r.sup || {}, b = (s.reader || [])[0];
    if (b) return '<div class="hi-sup">' + (b.img ? '<a href="' + hiA(b.url) + '" target="_blank" rel="noopener noreferrer"><img src="' + hiA(b.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></a>' : '') +
      '<div><a class="hu-link" href="' + hiA(b.url) + '" target="_blank" rel="noopener noreferrer">AliExpress <span class="hi-nw">' + hiGbp(b.price_gbp) + '</span></a>' +
      '<div class="hi-hint" style="margin:0">' + [b.rating ? b.rating + '\u2605' : '', b.sold ? hiInt(b.sold) + ' sold' : '', esc(hiShipTxt(b, 60))].filter(Boolean).join(' \u00b7 ') + '</div></div></div>' +
      '<div style="margin:4px 0 0">' + hiMatchPill(b) + ((s.reader || []).length > 1 ? '<span class="hi-hint" style="margin:0 0 0 5px;display:inline">+' + (s.reader.length - 1) + ' more identical</span>' : '') + '</div>';
    var l = (s.lead || [])[0], m = (s.matches || [])[0], mb = r.maybe || null, nw = HI.now[r.item_id] || null;
    /* 28 Dec 2026 (owner: "I do not want rows that say their picture search is queued"): a row not searched yet is
       searched the moment it is opened, and the rounds now take the rows of this list first */
    var ran = '<div class="hi-hint" style="margin:2px 0 0">' + (r.pic_at ? 'picture search ran ' + esc(hiAgo(r.pic_at)) : nw && !nw.done ? 'searching AliExpress by its photo now\u2026' : nw && nw.note ? esc(nw.note) : 'not searched by picture yet \u00b7 open the row and it is searched at once') + '</div>';
    /* the cheapest picture match that fits (delivers to the UK, the same pack): shown with its price, never as proven */
    if (mb) return '<div class="hi-sup">' + (mb.img ? '<a href="' + hiA(mb.url) + '" target="_blank" rel="noopener noreferrer"><img src="' + hiA(mb.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></a>' : '') +
      '<div><a class="hu-link" href="' + hiA(mb.url) + '" target="_blank" rel="noopener noreferrer">AliExpress <span class="hi-nw">' + hiGbp(mb.cost) + '</span></a>' +
      '<div class="hi-hint" style="margin:0">' + [mb.rating ? mb.rating + '\u2605' : '', mb.sold ? hiInt(mb.sold) + ' sold' : '', esc(hiShipTxt(mb, 60))].filter(Boolean).join(' \u00b7 ') + '</div></div></div>' +
      '<div style="margin:4px 0 0"><span class="hi-pill warn" title="found on AliExpress by the listing\u2019s photo and not yet confirmed as the same product. It gives no cost and no profit until the photo check or a person confirms it: open the row and press Same product or Not the same.">Picture match \u00b7 not confirmed</span>' +
      (mb.n > 1 ? '<span class="hi-hint" style="margin:0 0 0 5px;display:inline">+' + (mb.n - 1) + ' more</span>' : '') + '</div>' + ran;
    return '<span class="hi-pill" title="only the identical product gives a cost \u2014 nothing else is costed">No identical supplier yet</span>' +
      (l ? '<div class="hi-hint" style="margin:3px 0 0">lead: <a class="hu-link" href="' + hiA(l.url) + '" target="_blank" rel="noopener noreferrer">AliExpress <span class="hi-nw">' + hiGbp(l.price_gbp) + '</span></a> \u00b7 ' + (l.match === 'check' ? 'picture match, to check by eye' : l.match === 'close' ? 'look-alike' : 'found by words') + '</div>'
        : m ? '<div class="hi-hint" style="margin:3px 0 0">lead: <a class="hu-link" href="' + hiA(m.url) + '" target="_blank" rel="noopener noreferrer">a supplier we use</a> for a similar product</div>' : '') +
      ran;
  }
  /* the supplier's cost and the ACTUAL profit by both routes, the way the hunters' calculator ends its sum.
     26 Dec 2026 (owner: "we never play below the competitor: \u00a32 to \u00a33 higher — then see whether we are
     profitable against him"): the profit is shown at OUR price, at both ends of the band (their price + \u00a32 and
     + \u00a33), and one plain verdict says whether the product pays and from which price. */
  function hiPaysBadge(sc) {
    var px = sc.px || {}, minP = hiMinProfit(), one = !(px.up_max > px.up_min);
    if (sc.pays === 'lo') return '<span class="hi-bdg win" title="\u00a3' + minP + ' actual profit or more already at ' + hiGbp(px.lo) + ', only \u00a3' + px.up_min + ' above their price">\u2713 Pays' + (one ? '' : ' at + \u00a3' + px.up_min) + '</span>';
    if (sc.pays === 'hi') return '<span class="hi-bdg rise" title="\u00a3' + minP + ' actual profit is reached only towards the top of our band' + (sc.need ? ': from ' + hiGbp(sc.need) : '') + '">' + (sc.need && Number(sc.need) > Number(px.lo) ? 'Pays from ' + hiGbp(sc.need) : 'Pays only at + \u00a3' + px.up_max) + '</span>';
    if (sc.pays === 'idea') return '<span class="hi-bdg idea" title="actual profit between \u00a3' + hiIdeaProfit() + ' and \u00a3' + minP + ' at our price, on a product with proven demand: an idea for the owner">Idea \u00a3' + hiIdeaProfit() + '\u2013\u00a3' + minP + '</span>';
    if (sc.pays === 'no') return '<span class="hi-bdg big" title="under the bar even at ' + hiGbp(px.hi) + (sc.need ? ' \u2014 \u00a3' + minP + ' would need ' + hiGbp(sc.need) + ', \u00a3' + (Number(sc.need) - Number(px.their)).toFixed(2) + ' above their price' : '') + '">Does not pay' + (sc.need ? ' \u00b7 needs ' + hiGbp(sc.need) : '') + '</span>';
    return sc.idea ? '<span class="hi-bdg idea">Idea \u00a3' + hiIdeaProfit() + '\u2013\u00a3' + minP + '</span>' : '';
  }
  function hiMoneyCell(r) {
    var sc = r.sc || {}, px = sc.px || null, ld = sc.ladder || null;
    /* 28 Dec 2026 (owner: "take the lowest-priced picture matches that meet our criteria, work the calculations on them and
       present them"): the sum the row WOULD have if its cheapest fitting picture match is the same product. It stands in
       a dashed box under its own heading, in plain figures, and is counted nowhere as a product that pays. */
    var mb = r.maybe || null;
    if (!sc.proven && mb && px) return '<div class="hi-mb" title="worked by the company calculator at the cost of the cheapest picture match that delivers to the UK and sells the same pack. Not a proven supplier: confirm the match first (open the row)."><div class="t">If the picture match is the same product</div>' +
      '<div class="hi-m"><span>AliExpress</span><b>' + hiGbp(mb.cost) + '</b></div>' +
      (px.hi > px.lo ? '<div class="hi-m"><span>at ' + hiGbp(px.lo) + '</span><b>' + hiGbp(mb.lo) + '</b></div>' : '') +
      '<div class="hi-m"><span>at ' + hiGbp(px.hi) + '</span><b>' + hiGbp(mb.profit) + '</b></div>' +
      '<div class="hi-hint" style="margin:0;text-align:right">' + (mb.route === 'general' ? 'General' : 'CPC') + ' is the better route \u00b7 ' + (mb.pays === 'lo' || mb.pays === 'hi' ? 'reaches \u00a3' + hiMinProfit() : mb.pays === 'idea' ? 'between \u00a3' + hiIdeaProfit() + ' and \u00a3' + hiMinProfit() : 'under \u00a3' + hiIdeaProfit()) + '</div></div>';
    if (!sc.proven) return '<span class="hi-hint" style="margin:0">' + ((r.sup || {}).pack_check ? 'no cost yet: the supplier\u2019s price is not for the same pack' : (r.sup || {}).ship_check ? 'no cost yet: the identical supplier charges delivery and is not Choice' : 'no cost until the identical supplier is proven') + '</span>' +
      (sc.cost_cap > 0 ? '<div class="hi-cap" title="what the supplier may cost at most, delivered, for \u00a3' + hiMinProfit() + ' actual profit by the better route' + (px ? ', selling at ' + hiGbp(px.hi) + ' (their price + \u00a3' + px.up_max + ')' : '') + '">supplier up to <b>' + hiGbp(sc.cost_cap) + '</b>' + (px && px.hi > px.their ? '<div class="hi-hint" style="margin:0">selling at ' + hiGbp(px.hi) + '</div>' : '') + '</div>' : '');
    var h = '<div class="hi-m"><span>AliExpress</span><b>' + hiGbp(sc.cost) + '</b></div>' +
      (Number(sc.cost_max) > Number(sc.cost_min) ? '<div class="hi-hint" style="margin:0;text-align:right" title="the cheapest and the dearest identical supplier read">' + hiGbp(sc.cost_min) + ' to ' + hiGbp(sc.cost_max) + '</div>' : '');
    var gr = sc.gen_rate != null ? sc.gen_rate : 10;
    if (ld && px && px.hi > px.lo) {
      /* two prices side by side: the bottom and the top of our band */
      h += '<div class="hi-lad" title="actual profit at our price: their ' + hiGbp(px.their) + ' + \u00a3' + px.up_min + ' and + \u00a3' + px.up_max + '. At their own price it would leave ' + hiGbp(ld.their.best) + '.">' +
        '<span class="c">we sell at</span><span class="p">' + hiGbp(px.lo) + '</span><span class="p">' + hiGbp(px.hi) + '</span>' +
        '<span class="l' + (sc.route === 'cpc' ? ' on' : '') + '">CPC</span><b style="color:' + hiProfitCol(ld.lo.cpc) + '">' + hiGbp(ld.lo.cpc) + '</b><b style="color:' + hiProfitCol(ld.hi.cpc) + '">' + hiGbp(ld.hi.cpc) + '</b>' +
        '<span class="l' + (sc.route === 'general' ? ' on' : '') + '" title="General promoted listings at ' + gr + '%">General</span><b style="color:' + hiProfitCol(ld.lo.gen) + '">' + hiGbp(ld.lo.gen) + '</b><b style="color:' + hiProfitCol(ld.hi.gen) + '">' + hiGbp(ld.hi.gen) + '</b></div>';
    } else {
      h += (px && px.hi > px.their ? '<div class="hi-m" title="their price + \u00a3' + px.up_max + '"><span>we sell at</span><b>' + hiGbp(px.hi) + '</b></div>' : '') +
        '<div class="hi-m' + (sc.route === 'cpc' ? ' on' : '') + '" title="actual profit if it sells through click ads (CPC)"><span>CPC</span><b style="color:' + hiProfitCol(sc.p_cpc) + '">' + hiGbp(sc.p_cpc) + '</b></div>' +
        '<div class="hi-m' + (sc.route === 'general' ? ' on' : '') + '" title="actual profit if it sells through General promoted listings at ' + gr + '%"><span>General</span><b style="color:' + hiProfitCol(sc.p_gen) + '">' + hiGbp(sc.p_gen) + '</b></div>';
    }
    h += '<div style="margin-top:3px">' + hiPaysBadge(sc) + '</div>';
    if (sc.cat_by && sc.cat_by !== 'eBay category') h += '<div class="hi-hint" style="margin:2px 0 0;text-align:right;color:var(--warn)" title="eBay gave no category for this listing, so the fee category (' + hiA(sc.cat || '') + ') was read from the ' + (sc.cat_by === 'title' ? 'title' : 'default') + ': check it in the calculator before hunting">category assumed</div>';
    if (hiFeeView() && sc.calc) h += '<div class="hi-hint" style="margin:2px 0 0;text-align:right" title="management only, at ' + hiGbp(px ? px.hi : r.price) + ': every eBay fee with VAT, and the click cost with VAT">fees ' + hiGbp(sc.fees) + ' \u00b7 ads ' + hiGbp(sc.calc.ads) + '</div>';
    return h;
  }
  /* 25 Dec 2026 (owner: "at 90% the table is cut off — tighten it so everything shows at 90% and 100%, let it grow
     downward, nothing overlapping; the headings stay in view"): ten columns of fixed share that wrap inside their own
     width (no sideways scroll), several figures to a cell, each with its own sort word in the heading; the heading row
     stays pinned while the list scrolls. */
  var HI_COLS = [
    { k: 'title', label: 'Product', asc: 1, w: 22, get: function (r) { return String(r.title || '').toLowerCase(); } },
    { k: 'price', label: 'Their price', num: 1, asc: 1, w: 7, get: function (r) { var t = hiTheir(r); return t > 0 ? t : null; }, title: 'what the buyer pays the competitor on eBay, with their postage where they charge one \u2014 we list above it, never under' },
    { label: 'Sales', num: 1, w: 11, subs: [
      { k: 'sold', label: 'Sold', get: function (r) { return Number(r.sold) >= 0 ? Number(r.sold) : null; }, title: 'eBay\u2019s own sold counter, every option added up' },
      { k: 's30', label: '30 d', get: function (r) { return r.win && r.win.s30 >= 0 ? r.win.s30 : null; }, title: 'sold in 15 and in 30 days \u2014 the bar is 30 in 15 days or 60 in 30; sorts by the 30-day figure' },
      { k: 'pace', label: 'Pace', get: hiPace, title: 'sold per day' }] },
    { label: 'Market', num: 1, w: 9, subs: [
      { k: 'age', label: 'Listed', asc: 1, get: function (r) { return hiDays(r.created); }, title: 'days since it was listed \u2014 newest first' },
      { k: 'comp', label: 'Competitors', asc: 1, get: function (r) { return Number(r.competitors) >= 0 ? Number(r.competitors) : null; }, title: 'UK listings for its keyword \u2014 fewest first' }] },
    { label: 'Seller', w: 10, subs: [
      { k: 'seller', label: 'Seller', asc: 1, get: function (r) { return Number(r.seller_score) >= 0 ? Number(r.seller_score) : null; }, title: 'the seller\u2019s feedback count \u2014 smallest sellers first' },
      { k: 'ds', label: 'Drop-ship', get: function (r) { return r.ds && !r.ds.big ? r.ds.ds : null; }, title: 'how much the seller looks like a drop shipper, 0\u2013100 \u2014 highest first' }] },
    { k: 'sup', label: 'Supplier', asc: 1, w: 13, get: hiSupRank, title: 'confirmed by eye first, then the same photo, picture matches to check, other leads' },
    { label: 'Cost & profit', num: 1, w: 14, subs: [
      { k: 'cost', label: 'Cost', asc: 1, get: function (r) { return r.sc && r.sc.proven ? r.sc.cost : null; }, title: 'the identical supplier\u2019s price on AliExpress \u2014 lowest first' },
      { k: 'profit', label: 'Profit', get: function (r) { return r.sc && r.sc.proven ? r.sc.profit : null; }, title: 'actual profit at the top of our price band by the better route (CPC or General), as the calculator works it \u2014 highest first' },
      { k: 'plo', label: 'At + min', get: function (r) { return r.sc && r.sc.proven && r.sc.ladder ? r.sc.ladder.lo.best : null; }, title: 'actual profit at the bottom of our price band (their price + the smaller step) \u2014 highest first: the safest products' },
      { k: 'room', label: 'Room', get: function (r) { return r.sc && Number(r.sc.cost_cap) > 0 ? Number(r.sc.cost_cap) : null; }, title: 'what the supplier may cost at most for the profit bar at our price \u2014 the most room first: where a supplier is easiest to find' }] },
    { k: 'score', label: 'Score', num: 1, w: 5, get: function (r) { return r.score; } },
    { label: 'Decide', nosort: 1, w: 9 }
  ];
  /* every sortable key of a column list, the sub-headings included */
  function hiFlatCols(cols) { var out = []; cols.forEach(function (c) { if (c.subs) c.subs.forEach(function (s) { out.push(s); }); else out.push(c); }); return out; }
  function hiBadges(r) {
    var w = r.win || {}, h = hiViolPill(r.sc && r.sc.viol);
    if (w.win) h += '<span class="hi-bdg win" title="on the owner\u2019s bar: ' + hiInt(w.s15) + ' in 15 days, ' + hiInt(w.s30) + ' in 30 (' + hiA(w.basis) + ')">Winner</span>';
    else if (w.rising) h += '<span class="hi-bdg rise" title="listed under 30 days ago and already on the winning pace">Rising</span>';
    if (Number(r.vars) > 1) h += '<span class="hi-bdg" title="a listing with ' + r.vars + ' options: the sold count adds every option up">' + r.vars + ' options</span>';
    if (Number(r.is_new) === 1) h += '<span class="hi-bdg gold">new on eBay</span>';
    if (String(r.kw || '').indexOf('seller:') === 0) h += '<span class="hi-bdg" title="found by reading this seller\u2019s shop">from the seller\u2019s shop</span>';
    if (r.status === 'hunted') h += '<span class="hi-bdg win">hunted' + (r.hunt_id ? ' ' + esc(r.hunt_id) : '') + '</span>';
    if (r.our_match) h += '<span class="hi-bdg big" title="one of our accounts already lists this">we sell it</span>';
    return h;
  }
  function hiSellerBadges(r) {
    var ds = r.ds || {}, why = hiA((ds.why || []).join(' \u00b7 '));
    if (ds.big) return '<span class="hi-bdg big" title="' + why + '">Big seller</span>';
    return (ds.locked ? '<span class="hi-bdg lock" title="a locked-in drop-ship seller: their listings are read first \u00b7 ' + why + '">Locked drop shipper</span>' : '') +
      (ds.is || ds.locked ? '<span class="hi-bdg ds" title="' + why + '">Drop-ship ' + ds.ds + '</span>' : (ds.ds != null ? '<span class="hi-bdg" title="' + why + '">Drop-ship ' + ds.ds + '</span>' : ''));
  }
  function hiProdRow(r, n, weak) {
    var sc = r.sc || {}, age = hiDays(r.created), w = r.win || {}, pace = hiPace(r);
    /* 20 Dec: the real pace needs a second sold-count read 6+ days after the first — say when it lands */
    var firstPace = r.sold_first_at ? new Date(Date.parse(r.sold_first_at) + 6.5 * 86400000) : null;
    var paceDue = firstPace && !isNaN(firstPace) ? 'measured from ' + firstPace.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' }) : 'measured after the next read';
    var basis = w.basis === 'measured' ? 'measured between two reads of eBay\u2019s sold counter' : w.basis === 'counted' ? 'counted: listed ' + (age != null ? age : '?') + ' days ago' : w.basis === 'average' ? 'an average since it was listed \u00b7 ' + paceDue : '';
    var cls = (r.status === 'shortlist' ? 'sl' : (r.status === 'skip' || weak ? 'skip' : '')) + (HI.open[r.item_id] ? ' open' : '');
    var kwTxt = String(r.kw || '').indexOf('seller:') === 0 || String(r.kw || '').indexOf('prime:') === 0 ? '' : r.kw;
    var dd = Number(r.deliv_days);
    return '<tr' + (cls.trim() ? ' class="' + cls.trim() + '"' : '') + ' data-row="' + hiA(r.item_id) + '" data-n="' + hiA(n) + '">' +
      '<td><div class="hi-prod"><div class="hi-pic">' + (r.image ? '<img src="' + hiA(r.image) + '" alt="" loading="lazy" data-open="' + hiA(r.item_id) + '" style="cursor:pointer">' : '') + '<span class="hi-n">' + esc(n) + '</span></div>' +
        '<div><div class="t" data-open="' + hiA(r.item_id) + '" title="open the detail: photo proof, the profit, the seller">' + esc(r.title) + '</div>' +
        '<div class="m">' + (r.alike ? '<span title="near-identical listings folded into this one">+' + r.alike + ' alike</span> \u00b7 ' : '') + '<a class="hu-link" href="' + hiA(r.url || ('https://www.ebay.co.uk/itm/' + r.item_id)) + '" target="_blank" rel="noopener noreferrer">eBay \u2197</a>' + (kwTxt ? ' \u00b7 ' + esc(kwTxt) : '') + '</div>' +
        '<div>' + hiBadges(r) + '</div></div></div></td>' +
      '<td class="num"><b>' + hiGbp(hiTheir(r)) + '</b>' + (Number(r.free_ship) === 1 ? '<div class="hi-hint" style="margin:0">free post</div>' : (Number(r.ship_cost) > 0 ? '<div class="hi-hint" style="margin:0" title="what the buyer pays them: the item and their postage. Our price stands on this total.">' + hiGbp(r.price) + ' + ' + hiGbp(r.ship_cost) + ' post</div>' : '')) +
        (r.alike_hi > 0 && (r.alike_hi !== Number(r.price) || r.alike_lo !== Number(r.price)) ? '<div class="hi-hint" style="margin:0" title="what the ' + r.alike + ' near-identical listing(s) folded into this row ask">alike ' + hiGbp(Math.min(r.alike_lo, Number(r.price) || r.alike_lo)) + '\u2013' + hiGbp(Math.max(r.alike_hi, Number(r.price) || 0)) + '</div>' : '') + '</td>' +
      '<td class="num" title="' + hiA(basis) + '">' + (Number(r.sold) >= 0 ? '<b style="font-size:14px">' + hiInt(r.sold) + '</b> sold' : '\u2014') +
        (w.s30 >= 0 ? '<div style="font-weight:800;color:' + (w.win ? 'var(--ok)' : 'var(--text)') + '">' + hiInt(w.s15) + ' / ' + hiInt(w.s30) + '</div>' : '') +
        '<div class="hi-hint" style="margin:0">' + [pace != null ? pace.toFixed(pace >= 1 ? 1 : 2) + ' a day' : '', w.basis === 'average' ? 'average' : (w.basis || ''), Number(r.qty_avail) >= 0 ? r.qty_avail + ' left' : ''].filter(Boolean).join(' \u00b7 ') + '</div></td>' +
      '<td class="num">' + (age != null ? '<b>' + age + ' d</b>' : '\u2014') + '<div class="hi-hint" style="margin:0">' + (Number(r.competitors) >= 0 ? hiInt(r.competitors) + ' rivals' : '') + (Number(r.new_7d) >= 0 ? '<br>' + r.new_7d + ' new / 7 d' : '') + '</div></td>' +
      '<td><span style="font-weight:800">' + esc(r.seller || '\u2014') + '</span><div class="hi-hint" style="margin:0">' + [Number(r.seller_score) >= 0 ? hiInt(r.seller_score) + ' feedback' : '', dd >= 0 ? 'delivers from ' + Math.max(1, Math.round(dd)) + ' working days' : ''].filter(Boolean).join(' \u00b7 ') + '</div>' + hiSellerBadges(r) + '</td>' +
      '<td>' + hiSupPill(r) + '</td>' +
      '<td class="num">' + hiMoneyCell(r) + '</td>' +
      '<td class="num"><span class="hi-score ' + hiScoreCls(r.score) + '">' + r.score + '</span>' + ((sc.gates || []).length ? '<div class="hi-gate" title="' + hiA((sc.gates || []).join(' \u00b7 ')) + '">' + sc.gates.length + ' flag' + (sc.gates.length === 1 ? '' : 's') + '</div>' : '') + '</td>' +
      '<td><div class="hi-acts">' +
        '<button class="minibtn" style="border-color:var(--gold-a);color:var(--gold-a)" data-hunt="' + hiA(r.item_id) + '" title="one click: everything known about this product goes to the hunt form, the research runs by itself and the hunt is submitted when every box is full">Finalise &amp; hunt</button>' +
        (r.status === 'shortlist' ? '<button class="minibtn" data-dec="" data-id="' + hiA(r.item_id) + '">Unshortlist</button>' : '<button class="minibtn" data-dec="shortlist" data-id="' + hiA(r.item_id) + '" title="its picture search goes first and it is re-read daily">Shortlist</button>') +
        (r.status === 'skip' ? '<button class="minibtn" data-dec="" data-id="' + hiA(r.item_id) + '">Bring back</button>' : '<button class="minibtn" data-dec="skip" data-id="' + hiA(r.item_id) + '" title="put aside; it may come back after 90 days">Skip</button>') +
        '<button class="minibtn" style="color:var(--bad)" data-dec="reject" data-id="' + hiA(r.item_id) + '" title="take this product out of the system for good: it, and other sellers of the same product, are not shown or read again">Reject</button>' +
      '</div></td></tr>';
  }
  function hiThead(tid) {
    var st = HI_SORT[tid] || {};
    return '<colgroup>' + HI_COLS.map(function (c) { return '<col style="width:' + c.w + '%">'; }).join('') + '</colgroup><thead><tr>' + HI_COLS.map(function (c) {
      if (!c.subs) return hiTh(tid, c);
      return '<th data-nosort="1" class="multi' + (c.num ? ' num' : '') + '">' + c.subs.map(function (s) {
        return '<span class="hi-hs' + (st.k === s.k ? (st.dir > 0 ? ' s-asc' : ' s-desc') : '') + '" data-sort="' + hiA(s.k) + '" data-tid="' + hiA(tid) + '" title="' + hiA((s.title || s.label) + ' \u2014 click to sort; click again to reverse') + '">' + s.label + '</span>';
      }).join('') + '</th>';
    }).join('') + '</tr></thead>';
  }
  /* ---- 30 Dec 2026: the days. A list in its own order has the newest UK day on top and a line with the day's name above each
     day's rows; a list a person sorted by a heading has neither */
  function hiUkDay(iso) { var t = Date.parse(iso || ''); return isFinite(t) ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t)) : ''; }
  function hiDayBack(n) { return new Date(Date.parse(hiUkDay(new Date().toISOString()) + 'T12:00:00Z') - n * 86400000).toISOString().slice(0, 10); }
  function hiDayName(d) {
    var t = Date.parse(d + 'T12:00:00Z'), txt = isFinite(t) ? new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }) : '';
    return d === hiDayBack(0) ? ['Today', txt] : d === hiDayBack(1) ? ['Yesterday', txt] : [txt || 'No date', ''];
  }
  /* the day a product came to this page: finished, else the day its sold count was first read */
  function hiDoneDay(r) { return r.done_at ? hiUkDay(r.done_at) : '0'; }   /* '0' = next in line: under every day */
  function hiCameDay(r) { return hiUkDay(r.sold_first_at || r.first_seen); }
  function hiByDay(rows, day) { return rows.map(function (r, i) { return { r: r, i: i, d: day(r) }; }).sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : a.i - b.i; }).map(function (x) { return x.r; }); }
  function hiDayRow(d, whole, list, opts) {
    var nm = d === '0' ? ['Next in line', 'a proven supplier and a profit; the market data is still to come'] : hiDayName(d), here = list.filter(function (r) { return opts.day(r) === d; }).length;
    return '<tr class="hi-day"><td colspan="' + HI_COLS.length + '"><div class="d"><b>' + esc(nm[0]) + '</b>' + (nm[1] ? '<span>' + esc(nm[1]) + '</span>' : '') + '<span>' + hiInt(here) + ' product(s)' + (whole != null && whole > here ? ' of ' + hiInt(whole) + ' that day' : '') + '</span></div></td></tr>';
  }
  /* one table of listings: sorted by the list's own choice, the first `limit` drawn, a "show more" under it */
  function hiProdTable(tid, rows, opts) {
    opts = opts || {};
    if (!rows.length) return '<div class="hi-hint">' + esc(opts.empty || 'Nothing yet.') + '</div>';
    var flat = hiFlatCols(HI_COLS), max = opts.max || 1000;
    var list = hiSorted(tid, opts.day ? hiByDay(rows, opts.day) : rows, flat), lim = Math.min(opts.limit || 60, max, list.length);
    var st = HI_SORT[tid], sortTxt = st && st.k ? ((flat.filter(function (c) { return c.k === st.k; })[0] || {}).label || st.k) + (st.dir > 0 ? ', lowest first' : ', highest first') : '';
    return (opts.bar === false ? '' : '<div class="hi-row" style="margin:0 0 6px"><span class="hi-hint" style="margin:0">' + hiInt(list.length) + ' product(s)' + (sortTxt ? ' \u00b7 sorted by <b>' + esc(sortTxt) + '</b>' : ' \u00b7 click a heading word to sort') + '</span>' +
        (sortTxt ? '<button class="hi-box sm" data-sort="" data-tid="' + hiA(tid) + '" title="back to the list\u2019s own order">List order</button>' : '') +
        '<button class="hi-box sm" data-csv="' + hiA(tid) + '" style="margin-left:auto" title="the whole list as it is sorted and filtered now, as a spreadsheet file">Download this list</button></div>') +
      '<div class="hi-pwrap"><table class="hi-tbl hi-ptbl">' + hiThead(tid) + '<tbody>' +
      list.slice(0, lim).map(function (r, i) {
        var dk = opts.day && !(st && st.k) ? opts.day(r) : '', line = dk && (i === 0 || opts.day(list[i - 1]) !== dk) ? hiDayRow(dk, opts.dayN ? opts.dayN(dk) : null, list, opts) : '';
        return line + hiProdRow(r, i + 1, opts.weak && opts.weak(r)) + (HI.open[r.item_id] ? '<tr class="hi-drow"><td colspan="' + HI_COLS.length + '" style="padding:0 2px 8px"><div class="hi-detail" id="hiDet_' + hiA(r.item_id) + '"><div class="spinner"></div></div></td></tr>' : '');
      }).join('') + '</tbody></table></div>' +
      (list.length > lim ? ((opts.limit || 60) < max ? '<div style="text-align:center;margin:8px 0"><button class="hi-box" data-more="' + hiA(tid) + '">Show 100 more \u00b7 ' + hiInt(Math.min(list.length, max) - lim) + ' to go</button></div>' : '<div class="hi-hint">Showing the first ' + lim + ' of ' + list.length + ' \u2014 narrow with a box above, or sort to bring others up.</div>') : '');
  }
  function hiCsv(tid, rows) {
    var q = function (v) { v = v == null ? '' : String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var fv = hiFeeView();
    var up = hiUp();
    var head = ['eBay item', 'Title', 'eBay link', 'Their price (with their postage)', 'Their postage', 'Our price from (+' + up.min + ')', 'Our price to (+' + up.max + ')', 'Sold', 'Sold 15 days', 'Sold 30 days', 'How known', 'Pace per day', 'Days listed', 'Competitors', 'Keyword', 'Seller', 'Seller feedback', 'Drop-ship score', 'Locked drop shipper', 'Delivery from (working days)', 'Options', 'Alike listings folded in', 'Alike price lowest', 'Alike price highest',
      'Identical supplier link', 'How proven', 'Proven on', 'AliExpress cost', 'Cost min', 'Cost max',
      'Actual profit CPC at +' + up.max, 'Actual profit General at +' + up.max, 'Actual profit CPC at +' + up.min, 'Actual profit General at +' + up.min, 'Actual profit at their price (better route)', 'Better route', 'Verdict', 'Price that reaches the bar', 'Idea', 'Supplier may cost at most', 'Fee category', 'Category from', 'Score', 'Status'].concat(fv ? ['eBay fees incl VAT', 'Click cost incl VAT', 'Order earning CPC', 'Order earning General'] : []);
    var verdict = { lo: 'pays at +' + up.min, hi: 'pays only at +' + up.max, idea: 'idea', no: 'does not pay' };
    var lines = [head.join(',')].concat(hiSorted(tid, rows, hiFlatCols(HI_COLS)).map(function (r) {
      var sc = r.sc || {}, w = r.win || {}, b = ((r.sup || {}).reader || [])[0] || {}, pace = hiPace(r), ds = r.ds || {}, px = sc.px || {}, ld = (sc.proven && sc.ladder) || null;
      return [r.item_id, r.title, r.url, hiTheir(r), Number(r.ship_cost) > 0 ? r.ship_cost : 0, px.lo != null ? px.lo : '', px.hi != null ? px.hi : '', r.sold, w.s15 >= 0 ? w.s15 : '', w.s30 >= 0 ? w.s30 : '', w.basis || '', pace != null ? pace.toFixed(2) : '', hiDays(r.created), Number(r.competitors) >= 0 ? r.competitors : '', r.kw, r.seller, Number(r.seller_score) >= 0 ? r.seller_score : '', ds.ds, ds.locked ? 'yes' : '', Number(r.deliv_days) >= 0 ? r.deliv_days : '', r.vars || '', r.alike || '', r.alike_lo > 0 ? r.alike_lo : '', r.alike_hi > 0 ? r.alike_hi : '',
        b.url || '', b.url ? (b.proof === 'eye' ? 'confirmed by eye' : 'same photo') + (b.pack ? ' (pack size to check)' : '') : '', sc.proven && (r.sup || {}).proved_at ? String(r.sup.proved_at).slice(0, 10) : '', sc.proven ? sc.cost : '', sc.proven ? sc.cost_min : '', sc.proven ? sc.cost_max : '',
        sc.proven ? sc.p_cpc : '', sc.proven ? sc.p_gen : '', ld ? ld.lo.cpc : '', ld ? ld.lo.gen : '', ld ? ld.their.best : '', sc.proven ? sc.route : '', sc.proven ? (verdict[sc.pays] || '') : '', sc.proven && sc.need ? sc.need : '', sc.idea ? 'yes' : '', sc.cost_cap, sc.cat || '', sc.cat_by || '', r.score, r.status || '']
        .concat(fv ? [sc.fees, sc.calc ? sc.calc.ads : '', sc.calc ? sc.calc.earn : '', sc.calc_g ? sc.calc_g.earn : ''] : []).map(q).join(',');
    }));
    try {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      a.download = 'hunting-' + tid + '-' + new Date().toISOString().slice(0, 10) + '.csv';
      document.body.appendChild(a); a.click(); setTimeout(function () { try { URL.revokeObjectURL(a.href); a.remove(); } catch (e) {} }, 500);
    } catch (e) { toast('The file could not be made: ' + e.message); }
  }
  function hiOwnBind(box, repaint) {
    box.querySelectorAll('[data-own]').forEach(function (i) { var id = i.getAttribute('data-own'); i.oninput = function () { (HI.own[id] = HI.own[id] || {}).v = i.value; }; i.onkeydown = function (ev) { if (ev.key === 'Enter') { i.blur(); hiOwnGo(id, i.value, repaint); } }; });
    box.querySelectorAll('[data-ownb]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-ownb'), i = box.querySelector('[data-own="' + id + '"]'); hiOwnGo(id, i ? i.value : '', repaint); }; });
  }
  /* the clicks every product table shares: sort, more, download, open the detail, decide, finalise */
  function hiProdBind(box, tid, rowsFn, repaint, more) {
    hiSortBind(box, tid, hiFlatCols(HI_COLS), repaint);
    box.querySelectorAll('[data-more="' + tid + '"]').forEach(function (b) { b.onclick = function () { if (more) more(); repaint(); }; });
    box.querySelectorAll('[data-csv="' + tid + '"]').forEach(function (b) { b.onclick = function () { hiCsv(tid, rowsFn()); }; });
    box.querySelectorAll('[data-dec]').forEach(function (b) { b.onclick = function () { hiDecide(b.getAttribute('data-id'), b.getAttribute('data-dec'), b, repaint); }; });
    hiOwnBind(box, repaint);
    var ub = box.querySelector('[data-unrej]'); if (ub) ub.onclick = function () { hiUnreject(ub, repaint); };
    box.querySelectorAll('[data-hunt]').forEach(function (b) { b.onclick = function () { hiFinalise(b.getAttribute('data-hunt'), b); }; });
    box.querySelectorAll('[data-open]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-open'); if (HI.open[id]) delete HI.open[id]; else HI.open[id] = 1; repaint(); }; });
    Object.keys(HI.open).forEach(function (id) { if ($('hiDet_' + id)) hiLoadDetail(id); });
    hiPin();
  }
  /* The pinned headings sit flush with the top of the page's own scroll area: its padding is above them, so they are
     pulled up by exactly that padding, and an open product's strip sits right under the heading's measured height.
     Both are measured again whenever the window's size or zoom changes (the padding and the heading's height move). */
  function hiPin() {
    try {
      var m = $('mainView'); if (!m) return;
      m.style.setProperty('--hi-top', '-' + (parseFloat(getComputedStyle(m).paddingTop) || 0) + 'px');
      m.querySelectorAll('.hi-ptbl').forEach(function (t) { var h = t.tHead && t.tHead.offsetHeight; if (h) t.style.setProperty('--hi-headh', h + 'px'); });
    } catch (e) {}
  }
  if (!window.__hiPinOn) {
    window.__hiPinOn = 1;
    window.addEventListener('resize', function () { clearTimeout(window.__hiPinT); window.__hiPinT = setTimeout(hiPin, 120); });
  }
  /* Deep research and the season tables call this: one shared sort for all of a tab's tables */
  function hiIdeaTable(rows, opts) { opts = opts || {}; return hiProdTable(opts.tid || 'deep', rows, { empty: opts.empty, weak: opts.weak, limit: opts.limit || 40, max: 250, bar: opts.bar }); }
  function hiBindHunt(box, repaint, rowsFn, tid) { hiProdBind(box, tid || 'deep', rowsFn || function () { return []; }, repaint || function () {}, null); }

  /* ============================== OPPORTUNITIES ============================== */
  /* 24 Dec 2026 (owner: "target the drop shippers… 30 sold in 15 days or 60 in 30… present the product promptly"):
     two views, as click boxes. "Drop-ship winners" (opens first) is every UK listing on that bar from a seller under
     the big-seller ceiling. 25 Dec 2026 (owner: "hundreds and thousands, not just a few… if you can't prove the
     supplier, at least present the product"): "All selling products" is every UK listing that sells (5+ sold) and is
     not ours — the proven ones first, then by how they sell — whether its identical supplier is proven yet or not.
     The narrowing boxes work on both. */
  var HI_CHIPS = [
    ['ident', 'Supplier proven', function (r) { return hiSupRank(r) <= 1; }],
    ['await', 'Awaiting supplier', function (r) { return hiSupRank(r) >= 2; }],
    ['eye', 'Picture match to check', function (r) { return hiSupRank(r) === 2; }],
    ['maybe', 'Match would pay', function (r) { return !!(r.maybe && (r.maybe.pays === 'lo' || r.maybe.pays === 'hi')); }],
    /* 26 Dec 2026 (owner: "make decision making easier"): one box for what can be hunted now — the identical supplier
       proven for the pack the listing sells, the profit bar reached at our price, no violation flag, not decided yet */
    ['ready', 'Ready to hunt', hiReady],
    ['profit', 'Profit at the bar', function (r) { return r.sc && r.sc.proven && r.sc.profit >= hiMinProfit(); }],
    ['paylo', 'Pays at the lower price', function (r) { return !!(r.sc && r.sc.proven && r.sc.pays === 'lo'); }],
    ['proven24', 'Proven in 24 h', function (r) { return !!(r.sc && r.sc.proven && r.sup && r.sup.proved_at && (Date.now() - Date.parse(r.sup.proved_at)) < 86400000); }],
    /* 29 Dec 2026: the proven supplier's price moved, or its stock ran out or came back, in the last seven days */
    ['chg', 'Supplier changed', function (r) { return !!(r.sup && r.sup.chg); }],
    ['new24', 'New in 24 h', function (r) { return !!(r.first_seen && (Date.now() - Date.parse(r.first_seen)) < 86400000); }],
    ['idea', 'Ideas', function (r) { return !!(r.sc && r.sc.idea); }],
    ['cpc', 'Pays on CPC', function (r) { return r.sc && r.sc.proven && r.sc.p_cpc >= hiMinProfit(); }],
    ['gen', 'Pays on General', function (r) { return r.sc && r.sc.proven && r.sc.p_gen >= hiMinProfit(); }],
    ['lock', 'Locked drop shipper', function (r) { return !!(r.ds && r.ds.locked); }],
    ['ds', 'Drop-ship seller', function (r) { return !!(r.ds && !r.ds.big && (r.ds.is || r.ds.locked)); }],
    ['winner', 'Winner', function (r) { return !!(r.win && r.win.win); }],
    ['rising', 'Rising', function (r) { return !!(r.win && r.win.rising); }],
    ['young', 'Listed in 30 days', function (r) { var a = hiDays(r.created); return a != null && a <= 30; }],
    ['lowcomp', 'Under 5,000 competitors', function (r) { return Number(r.competitors) >= 0 && Number(r.competitors) < 5000; }],
    ['week', 'Found this week', function (r) { var a = hiDays(r.first_seen); return a != null && a <= 7; }],
    ['clean', 'No violation flag', function (r) { return !(r.sc && r.sc.viol); }],
    ['care', 'Needs care', hiCare],
    ['risk', '\u26D4 Violation risk', hiRisk]
  ];
  function hiChipLabel(c) { return c[0] === 'profit' ? 'Pays \u00a3' + hiMinProfit() + '+ at our price' : c[0] === 'paylo' ? 'Pays already at + \u00a3' + hiUp().min : c[0] === 'idea' ? 'Ideas \u00a3' + hiIdeaProfit() + '\u2013\u00a3' + hiMinProfit() : c[1]; }
  /* 25 Dec 2026 (owner: "stay as far as possible from violation risk"): a product the violation study says to keep away
     from is not a suggestion: it leaves every list and stands only in the red "Violation risk" box */
  function hiRisk(r) { return !!(r && r.sc && r.sc.viol && r.sc.viol.lvl === 'high'); }
  /* what the buyer pays the competitor: the item and their postage where they charge one (the engine's own figure) */
  function hiTheir(r) { var px = r && r.sc && r.sc.px; if (px && px.their > 0) return Number(px.their); var p = Number(r && r.price) || 0, s = Number(r && r.ship_cost); return Math.round((p + (s > 0 ? s : 0)) * 100) / 100; }
  function hiReady(r) { return !!(r && r.sc && r.sc.proven && (r.sc.pays === 'lo' || r.sc.pays === 'hi') && !r.sc.viol && r.status !== 'hunted' && r.status !== 'skip' && !r.our_match); }
  function hiCare(r) { return !!(r && r.sc && r.sc.viol && r.sc.viol.lvl !== 'high'); }
  function hiViewAll() { var a = (HI.view === 'win' ? HI.win : HI.view === 'done' ? HI.done : HI.data) || {}; a = a.rows || []; if (HI.view === 'done') { var nx = hiNextRows(); if (nx.length) a = a.concat(nx); } return HI.day && HI.view === 'win' ? a.filter(function (r) { return hiCameDay(r) === HI.day; }) : a; }
  function hiViewRows() { var on = !!HI.f.c.risk; return hiViewAll().filter(function (r) { return hiRisk(r) === on; }); }
  function hiRiskN() { return hiViewAll().filter(hiRisk).length; }
  /* the day boxes: All days, Today, Yesterday and the five before, and any other date; the counts are the engine's own */
  function hiDayBar() {
    var src = (HI.done || {}).days || (HI.win || {}).days || (HI.data || {}).days || {}, by = (HI.view === 'done' ? src.done : src.came) || {}, h = '', back = [0, 1, 2, 3, 4, 5, 6].map(hiDayBack);
    if (HI.day && back.indexOf(HI.day) < 0) back.push(HI.day);
    back.forEach(function (d) { var nm = hiDayName(d); h += '<button class="hi-box sm' + (HI.day === d ? ' on' : '') + '" data-day="' + d + '" title="' + hiA(nm[1] || nm[0]) + '">' + esc(nm[0]) + (HI.view === 'win' ? '' : ' <b>' + hiInt(by[d] || 0) + '</b>') + '</button>'; });
    return '<div class="hi-row"><span class="lab">Day</span><button class="hi-box sm' + (!HI.day ? ' on' : '') + '" data-day="">All days</button>' + h + '<label class="hi-hint" style="margin:0 0 0 6px">Any date <input type="date" class="hi-in" id="hiDay" value="' + hiA(HI.day) + '" max="' + hiDayBack(0) + '" style="padding:5px 8px"></label></div>';
  }
  function hiViolPill(v) {
    if (!v) return '';
    var hi = v.lvl === 'high';
    return '<span class="hi-bdg ' + (hi ? 'viol' : 'vcare') + '" title="' + hiA((hi ? 'Keep away: ' : 'Take care: ') + v.t + ' \u2014 found \u201c' + v.hit + '\u201d' + (v.of ? ' (' + (v.of.title || v.of) + ')' : '')) + '">' + (hi ? '\u26D4 Violation risk: ' : '\u26A0 Care: ') + esc(v.t) + '</span>';
  }
  function hiFilterRows(skipChip) {
    var d = HI.data || {}, rows = hiViewRows(), f = HI.f, q = hiS(f.q).toLowerCase(), all = HI.view === 'all';
    return rows.filter(function (r) {
      if (f.status === 'shortlist' && r.status !== 'shortlist') return false;
      if (f.status === 'skip' && r.status !== 'skip') return false;
      if (f.status === 'hunted' && r.status !== 'hunted') return false;
      if (f.status === 'open' && (r.status === 'skip' || r.status === 'hunted')) return false;
      if (f.score && r.score < f.score) return false;
      for (var i = 0; i < HI_CHIPS.length; i++) { if (f.c[HI_CHIPS[i][0]] && HI_CHIPS[i][0] !== skipChip && !HI_CHIPS[i][2](r)) return false; }
      if (all && f.kw && !d.search && String(r.kws || '').indexOf('|' + f.kw + '|') < 0 && r.kw !== f.kw) return false;
      /* a short phrase (under 3 letters) filters what is on screen; longer ones were searched by the engine (the
         winners are few enough to be searched where they stand) */
      if (q && (!all || !(d.search && d.search.q)) && (String(r.title || '') + ' ' + String(r.seller || '') + ' ' + String(r.category || '') + ' ' + String(r.kw || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function hiPaintOpps(box) {
    var d = HI.data || {}, has = !!HI.data, f = HI.f, all = HI.view === 'all', fin = HI.view === 'done', dn = HI.done || {}, ds = dn.state || {};
    var rows = hiViewRows(), notRisk = function (r) { return !hiRisk(r); }, wn = HI.win ? HI.win.rows.filter(notRisk).length : null;
    var cnt = function (fn) { return rows.filter(fn).length; };
    var list = hiFilterRows();
    var typing = document.activeElement && document.activeElement.id === 'hiQ';
    var sr = all ? (d.search || null) : null, qNow = hiS(f.q).trim();
    var big = (d.brief || {}).seller_max || ((HI.win || {}).brief || {}).seller_max || 50000, bs = (d.brief || {}).board_sold || 5;
    var h = '<div class="hi-row"><span class="lab">Show</span>' +
        '<button class="hi-box' + (fin ? ' on' : '') + '" data-view="done" title="a proven AliExpress supplier with free delivery or Choice, up to three links, the market data read, and a profit">Finished products' + (HI.done && !HI.day ? ' <b>' + hiInt((dn.rows || []).filter(notRisk).length) + '</b>' : '') + '</button>' +
        '<button class="hi-box' + (HI.view === 'win' ? ' on' : '') + '" data-view="win" title="30 sold in 15 days or 60 in 30, or young and on that pace \u00b7 sellers under ' + hiInt(big) + ' feedback">Drop-ship winners' + (wn != null ? ' <b>' + hiInt(wn) + '</b>' : '') + '</button>' +
        '<button class="hi-box' + (all ? ' on' : '') + '" data-view="all" title="every UK listing with ' + bs + '+ sold that is not ours: the proven ones first, then by how they sell">All selling products <b id="hiAllN">' + (has ? hiInt((d.rows || []).filter(notRisk).length) : '\u2026') + '</b></button>' +
        '<input class="hi-in" id="hiQ" placeholder="' + (all ? 'search all ' + hiInt((d.counts || {}).n) + ' UK listings, or type a new keyword' : 'find in this list, or type a new keyword') + '" value="' + hiA(f.q) + '" style="margin-left:auto;min-width:260px;flex:0 1 340px"></div>' + hiDayBar() + hiRejLine() +
      (fin && HI.done && Number(ds.waiting) > 0 ? '<div class="hi-hint" style="margin:0 0 8px"><b style="color:var(--text)">' + hiInt(ds.waiting) + '</b> more have a proven supplier and a profit and wait for their market data' + (HI.day ? '. Press \u201cAll days\u201d to see them at the end of the list.' : '; they stand under the finished ones, as \u201cNext in line\u201d.') + ((dn.tp || {}).until ? (dn.tp.why === 'limit' ? ' New Terapeak readings start again at about 08:00 UK.' : ' New Terapeak readings are on hold.') : '') + '</div>' : '') +
      '<div class="hi-row"><span class="lab">Status</span>' + hiBoxes([
        ['all', 'All', rows.length], ['open', 'Undecided', cnt(function (r) { return r.status !== 'skip' && r.status !== 'hunted'; })],
        ['shortlist', 'Shortlisted', cnt(function (r) { return r.status === 'shortlist'; })],
        ['hunted', 'Hunted', cnt(function (r) { return r.status === 'hunted'; })],
        ['skip', 'Skipped', cnt(function (r) { return r.status === 'skip'; })]], f.status, 'st') +
        '<span class="lab" style="margin-left:10px">Score</span>' + hiBoxes([[0, 'Any'], [50, '50+', cnt(function (r) { return r.score >= 50; })], [70, '70+', cnt(function (r) { return r.score >= 70; })], [85, '85+', cnt(function (r) { return r.score >= 85; })]], f.score, 'sc') + '</div>' +
      '<div class="hi-row"><span class="lab">Narrow</span>' + HI_CHIPS.map(function (c) {
        var n = c[0] === 'risk' ? hiRiskN() : hiFilterRows(c[0]).filter(c[2]).length;
        return '<button class="hi-chip' + (c[0] === 'risk' ? ' risk' : '') + (f.c[c[0]] ? ' on' : '') + '" data-chip="' + c[0] + '"' + (c[0] === 'risk' ? ' title="products like the ones eBay removed from us, kept out of every list: do not hunt these"' : '') + '>' + esc(hiChipLabel(c)) + ' <b>' + hiInt(n) + '</b></button>';
      }).join('') + (Object.keys(f.c).length || f.status !== 'all' || f.score ? '<button class="hi-box sm" id="hiClear">Clear all</button>' : '') + '</div>';
    /* the keyword chips belong to the whole board (a chip asks the engine for ALL that keyword's rows) */
    if (all) {
      var saveKw = f.kw; f.kw = ''; var forChips = hiFilterRows(); f.kw = saveKw;
      var kwCounts = {};
      forChips.forEach(function (r) { var k = r.kw; if (!k || String(k).indexOf('prime:') === 0 || String(k).indexOf('seller:') === 0) return; kwCounts[k] = (kwCounts[k] || 0) + 1; });
      var kwList = Object.keys(kwCounts).sort(function (a, b) { return kwCounts[b] - kwCounts[a]; }).slice(0, 36);
      if (f.kw && kwList.indexOf(f.kw) < 0) { kwList.unshift(f.kw); kwCounts[f.kw] = list.length; }
      if (kwList.length) h += '<div style="margin:0 0 8px;display:flex;gap:6px;align-items:center;overflow-x:auto;white-space:nowrap;padding-bottom:4px"><span class="hi-hint" style="margin:0 6px 0 0;display:inline;flex:none">Keywords:</span><span class="hi-kw' + (!f.kw ? ' on' : '') + '" data-kw="">All</span>' + kwList.map(function (k) { return '<span class="hi-kw' + (f.kw === k ? ' on' : '') + '" data-kw="' + hiA(k) + '">' + esc(k) + ' <b>' + kwCounts[k] + '</b></span>'; }).join('') + '</div>';
    }
    /* research a phrase on eBay now: shown for any typed phrase of 3+ letters that is not freshly scanned */
    if (qNow.length >= 3) {
      var fresh = sr && sr.kw_known && sr.kw_last_scan && (Date.now() - Date.parse(sr.kw_last_scan)) < 6 * 3600000;
      h += '<div class="hu-box" style="margin:0 0 10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
        '<span style="font-size:12.5px">' + (all ? (HI.loading ? 'Searching all listings for \u201c' + esc(qNow) + '\u201d\u2026' : (sr ? '<b>' + hiInt(sr.matched) + '</b> listing(s) on record match \u201c' + esc(qNow) + '\u201d' + (sr.matched >= 600 ? ' (best 600 shown)' : '') + '.' : '')) : '<b>' + list.length + '</b> product(s) here match \u201c' + esc(qNow) + '\u201d.') + '</span>' +
        (fresh ? '<span class="hi-hint" style="margin:0">\u201c' + esc(qNow) + '\u201d was researched on eBay ' + esc(hiAgo(sr.kw_last_scan)) + '.</span>' :
          '<button class="btn-gold" id="hiResearch" style="margin-left:auto">Research \u201c' + esc(qNow) + '\u201d on eBay now</button>') + '</div>';
    }
    var foot = hiInfo('How to read this list', fin
      ? 'A product is <b>finished</b> when it has a supplier proven to be the same product that delivers free or by Choice, up to three AliExpress links, its market data (Terapeak and the listing\u2019s own sales) and an actual profit of ' + hiGbp(hiIdeaProfit()) + ' or more at our price. It stands under the UK day it was finished, the newest first. Its supplier is read again every three days, its market data every week. The same product from another seller is not counted again. Finishing began on 28 Dec 2026, so no earlier day exists. Under the finished products stand the ones <b>next in line</b>: a proven supplier and a profit, and only their market data still to come.'
      : all
      ? 'Every UK listing that sells (' + bs + '+ sold on eBay\u2019s own counter, every option added up), never a product we list or have hunted. Rows with a proven identical supplier come first, best score first; the rest follow by how they sell. A row without a proven supplier shows no cost and no profit \u2014 only what the supplier may cost at most. ' + hiInt((d.pipeline || {}).waiting) + ' selling listings are queued for their AliExpress search by picture.'
      : 'UK listings that sold <b>30+ in 15 days or 60+ in 30</b> (or are young and on that pace: Rising), from sellers under ' + hiInt(big) + ' feedback, any category, never a product we list. \u201c15 / 30 days\u201d is <b>counted</b> (the listing is younger than the window), <b>measured</b> (between two readings of eBay\u2019s sold counter) or an <b>average</b> since it was listed until the second reading lands. A winner\u2019s AliExpress search by picture runs first in the queue.');
    if (fin && !HI.done) h += HI.doneErr ? '<div class="hu-empty">The finished products could not load.<span>' + esc(HI.doneErr) + '</span></div>' : '<div class="spinner"></div>';
    else if (fin && !rows.length) h += '<div class="hu-empty">' + (HI.day ? 'No product was finished on this day.' : 'No product is finished yet.') + '<span>New ones land here by themselves, day and night.</span></div>';
    else if (!has && all && HI.boardErr) h += '<div class="hu-empty">The board could not load.<span>' + esc(HI.boardErr) + '</span></div>';
    else if ((HI.loading || !has) && all) h += '<div class="spinner"></div>';
    else if (HI.view === 'win' && !HI.win) h += HI.winErr ? '<div class="hu-empty">The winners could not load.<span>' + esc(HI.winErr) + '</span></div>' : '<div class="spinner"></div>';
    else if (!rows.length && all && (sr || qNow.length >= 3)) h += '<div class="hu-empty">Nothing on record matches yet.<span>Press \u201cResearch on eBay now\u201d above \u2014 the listings arrive in about 10 seconds.</span></div>';
    else if (!rows.length && all) h += '<div class="hu-empty">No selling listing is on record yet.<span>The tracker reads sold counts twice an hour; every listing that sells appears here.</span></div>';
    else if (!rows.length) h += '<div class="hu-empty">No listing is on the bar yet.<span>Winners appear here as their sold counts are read. \u201cAll selling products\u201d shows every listing that sells meanwhile.</span></div>';
    else if (!list.length) h += '<div class="hi-hint">Nothing matches these boxes \u2014 ' + rows.length + ' listing(s) in this view. Press \u201cClear all\u201d.</div>';
    else { var dN = ((dn.days || (HI.win || {}).days || d.days || {})[fin ? 'done' : 'came']) || {}, plain = !(all && (sr || f.kw)); h += hiProdTable(fin ? 'done' : all ? 'opps' : 'win', list, { limit: HI_N, max: 1000, day: plain ? (fin ? hiDoneDay : hiCameDay) : null, dayN: HI.view === 'win' || Object.keys(f.c).length || f.score || f.status !== 'all' || qNow ? null : function (x) { return dN[x] == null ? null : dN[x]; } }); }
    /* the end of a list says so and leads on */
    if (fin && HI.done && list.length <= HI_N) h += '<div class="hi-row hi-end"><span class="hi-hint" style="margin:0">' + (HI.nextBusy && !HI.day ? 'The products next in line are on their way.' : HI.nextErr && !HI.day && !HI.next ? 'The products next in line could not load.' : 'This is the end of the list.') + ' Go on with</span>' +
      (HI.day ? '<button class="hi-box sm" data-day="">All days</button>' : '') + '<button class="hi-box sm" data-view="win" data-top="1">Drop-ship winners' + (wn != null ? ' <b>' + hiInt(wn) + '</b>' : '') + '</button><button class="hi-box sm" data-view="all" data-top="1">All selling products' + (has ? ' <b>' + hiInt((d.rows || []).filter(notRisk).length) + '</b>' : '') + '</button></div>';
    h += '<div style="margin-top:8px">' + foot + '</div>';
    box.innerHTML = h;
    var repaint = function () { hiPaintOpps(box); };
    box.querySelectorAll('[data-view]').forEach(function (b) { b.onclick = function () { var wasV = HI.view; HI.view = b.getAttribute('data-view'); HI_N = 60; if (HI.view === 'win') hiLoadWin(false); else if (HI.view === 'done') hiLoadDone(false); else if (HI.day && wasV !== 'all') { HI.loading = true; hiLoad(false); } else if (hiS(HI.f.q).trim().length >= 3 && !((HI.data || {}).search || {}).q) hiLoad(false); repaint(); if (b.getAttribute('data-top')) { try { $('hiBody').scrollIntoView({ block: 'start' }); } catch (e) {} } }; });
    var setDay = function (v) {
      HI.day = /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''; HI_N = 60;
      if (HI.view === 'done') hiLoadDone(false); else if (HI.view === 'all') { HI.loading = true; hiLoad(false); }
      repaint();
    };
    box.querySelectorAll('[data-day]').forEach(function (b) { b.onclick = function () { setDay(b.getAttribute('data-day')); }; });
    var di = $('hiDay'); if (di) di.onchange = function () { setDay(di.value); };
    box.querySelectorAll('[data-st]').forEach(function (b) { b.onclick = function () { HI.f.status = b.getAttribute('data-st'); HI_N = 60; repaint(); }; });
    box.querySelectorAll('[data-sc]').forEach(function (b) { b.onclick = function () { HI.f.score = Number(b.getAttribute('data-sc')) || 0; HI_N = 60; repaint(); }; });
    box.querySelectorAll('[data-chip]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-chip'); if (HI.f.c[k]) delete HI.f.c[k]; else if (k === 'risk') HI.f.c = { risk: 1 }; else { delete HI.f.c.risk; HI.f.c[k] = 1; } HI_N = 60; repaint(); }; });
    var clr = $('hiClear'); if (clr) clr.onclick = function () { HI.f.c = {}; HI.f.status = 'all'; HI.f.score = 0; HI_N = 60; repaint(); };
    box.querySelectorAll('[data-kw]').forEach(function (b) { b.onclick = function () { HI.f.kw = b.getAttribute('data-kw'); HI_N = 60; hiLoad(false); repaint(); }; });
    var q = $('hiQ');
    if (q) {
      q.oninput = function () {
        var before = hiS(HI.f.q).trim(); HI.f.q = q.value; var now = hiS(q.value).trim();
        clearTimeout(HI_QT);
        if (HI.view === 'all' && (now.length >= 3 || before.length >= 3)) { HI_QT = setTimeout(function () { hiLoad(false); }, 450); HI.loading = now.length >= 3; }
        HI_N = 60; clearTimeout(HI_PT); HI_PT = setTimeout(repaint, 180);   /* not a full redraw per letter */
      };
      q.onkeydown = function (ev) { if (ev.key === 'Enter' && HI.view === 'all') { clearTimeout(HI_QT); hiLoad(false); } };
      if (typing) { q.focus(); try { q.setSelectionRange(q.value.length, q.value.length); } catch (e) {} }
    }
    var rb = $('hiResearch');
    if (rb) rb.onclick = function () { hiResearch(hiS(HI.f.q).trim(), rb); };
    hiProdBind(box, fin ? 'done' : all ? 'opps' : 'win', hiFilterRows, repaint, function () { HI_N += 100; });
  }

  /* every list that holds full rows: a decision or a hunt shows on all of them at once */
  function hiPools() {
    var pools = [(HI.data || {}).rows || [], (HI.done || {}).rows || [], (HI.next || {}).rows || [], (HI.win || {}).rows || [], (HI.fresh || {}).rows || []];
    Object.keys(HI.deepRes || {}).forEach(function (k) { pools.push((HI.deepRes[k] || {}).rows || []); });
    return pools;
  }
  function hiDecide(id, status, btn, repaint) {
    if (HI.busy[id]) return;
    HI.busy[id] = 1; if (btn) btn.disabled = true;
    var was = hiRowById(id);
    api('hiDecide', { item_id: id, status: status }).then(function (ans) {
      if (status === 'reject') {
        var out = {}; ((ans && ans.ids) || [id]).forEach(function (x) { out[x] = 1; }); out[id] = 1;
        HI.lastRej = { id: id, title: hiS(was && was.title).slice(0, 80), n: Object.keys(out).length, at: Date.now() };
        var keep = function (o) { if (o && o.rows) o.rows = o.rows.filter(function (r) { return !out[r.item_id]; }); };
        keep(HI.data); keep(HI.done); keep(HI.next); keep(HI.win); keep(HI.fresh); Object.keys(HI.deepRes || {}).forEach(function (k) { keep(HI.deepRes[k]); });
        delete HI.open[id]; delete HI.busy[id];
        toast('Rejected. It is out of the system and does not come back.');
        if (repaint) repaint(); else if ($('hiBody')) hiPaintBody();
        hiPaintTiles(); return;
      }
      hiPools().forEach(function (rows) { rows.forEach(function (r) { if (r.item_id === id) { r.status = status; r.status_at = new Date().toISOString(); } }); });
      delete HI.busy[id];
      toast(status === 'shortlist' ? 'Shortlisted — the tracker now re-reads it daily and its picture search goes first.' : status === 'skip' ? 'Skipped — it comes back for re-discovery in 90 days.' : 'Back on the board.');
      if (repaint) repaint(); else if ($('hiBody')) hiPaintBody();
      hiPaintTiles();
    }).catch(function (e) { delete HI.busy[id]; if (btn) btn.disabled = false; toast('Not saved: ' + e.message); });
  }
  /* a wrong press on Reject is taken back from the line above the list, for ten minutes */
  function hiRejLine() { var x = HI.lastRej; return x && Date.now() - x.at < 600000 ? '<div class="hi-row" style="margin:0 0 8px"><span class="hi-hint" style="margin:0">Rejected: ' + esc(x.title) + (x.n > 1 ? ' and ' + (x.n - 1) + ' other seller(s) of it' : '') + '</span><button class="hi-box sm" data-unrej="1">Undo</button></div>' : ''; }
  function hiUnreject(btn, repaint) {
    var x = HI.lastRej; if (!x) return; if (btn) btn.disabled = true;
    api('hiDecide', { item_id: x.id, status: 'unreject' }).then(function () { HI.lastRej = null; toast('Back on the board.'); if (repaint) repaint(); hiLoad(true); }).catch(function (e) { if (btn) btn.disabled = false; toast('Not saved: ' + e.message); });
  }
  /* 20 Dec 2026: research one phrase now — the engine saves it as a keyword, searches eBay UK, reads the sold
     counts of its top 20 listings and answers with those listings scored. */
  function hiResearch(kw, btn) {
    if (!kw || kw.length < 3) return;
    /* 22 Dec: a typed phrase is researched on the Deep research tab — eBay's side at once, Terapeak and the supplier
       following — instead of replacing the complete-rows board */
    kw = kw.toLowerCase().replace(/\s+/g, ' ').trim();
    HI.deepKws = [kw].concat((HI.deepKws || []).filter(function (k) { return k !== kw; })).slice(0, 15); hiDeepSave();
    var tb = document.querySelector('[data-hdtab="deep"]');
    if (tb) { tb.click(); var go = $('hiDeepGo'); if (go) { go.click(); return; } }
    if (btn) { btn.disabled = true; btn.textContent = 'Researching “' + kw + '” on eBay…'; }
    var t0 = Date.now();
    api('hiResearch', { kw: kw, preset: HI.preset }).then(function (r) {
      var b = r.board || {}, n = (b.rows || []).length, s = r.scan || {}, tr = r.track || {};
      HI.f.q = ''; HI.f.kw = r.kw; HI.f.status = 'all'; HI.f.score = 0; HI.f.c = {}; HI.view = 'all';
      b.search = b.search || { q: '', kw: r.kw, matched: n };
      HI.data = b; HI_SEQ++; HI.loading = false;
      try { if (typeof cacheWrite === 'function') cacheWrite('hiBoard', hiParams(), b); } catch (e) {}
      hiPaintAll();
      toast('“' + r.kw + '” researched in ' + Math.round((Date.now() - t0) / 1000) + ' s: ' + (r.scanned ? hiInt(s.new_items) + ' new listing(s) found, ' : '') + hiInt(tr.read) + ' sold count(s) read' + (s.note || tr.note ? ' · ' + (s.note || tr.note) : '') + '. It is now a keyword: rescanned daily while it scores.');
    }).catch(function (e) {
      if (btn) { btn.disabled = false; btn.textContent = 'Research “' + kw + '” on eBay now'; }
      toast('Research failed: ' + e.message);
    });
  }
  /* 25 Dec 2026 (owner: "one more option everywhere — finalise a product with a click: all its information goes to
     the hunt page by itself and is submitted per the hunting submission criteria"). Finalise & hunt hands the hunt
     form everything known (title, keyword, category, the prime listing and its price, the competitor count, the
     photo, and the IDENTICAL suppliers only — a look-alike never travels), puts both links into its Auto-fill, which
     then runs by itself, and the form submits itself once every required box is full and no warning stands. With no
     identical supplier proven yet, or fewer than the form requires, it stops there and names what is missing. */
  function hiRowById(id) {
    var pools = hiPools();
    for (var i = 0; i < pools.length; i++) { var hit = pools[i].filter(function (x) { return x.item_id === id; })[0]; if (hit) return hit; }
    return null;
  }
  function hiFinalise(id, btn) {
    var r = hiRowById(id);
    if (!r) { toast('Open it from a list to finalise it.'); return; }
    /* a product the violation study keeps away from is not sent to the form by one click */
    if (hiRisk(r)) { toast('Not sent: violation risk \u2014 ' + r.sc.viol.t + ' (\u201c' + r.sc.viol.hit + '\u201d). If you are certain it is safe, fill the Product Hunt Page by hand and say why.'); return; }
    if (HI.pkBusy[id] && HI.pkBusy[id] !== 'note') { toast('Supplier ' + HI.pkBusy[id] + ' is still being saved. Press it again in a moment.'); return; }
    var typed = [2, 3].filter(function (n) { return hiS(HI.pkV[id + ':' + n]); });
    if (typed.length) { toast('A link is typed for Supplier ' + typed.join(' and ') + ' but not added. Press Add, or empty the box.'); return; }
    if (btn) btn.disabled = true;
    /* the note still in the box is saved first, and the choice is read again: another hunter may have made it */
    hiPkNoteSave(id).then(function () { return hiPicksLoad(id); }).then(function () { hiFinaliseGo(r, id); }, function (e) { if (btn) btn.disabled = false; toast('Not sent: the chosen suppliers could not be read (' + e.message + '). Press it again.'); });
  }
  function hiFinaliseGo(r, id) {
    var sup = r.sup || {}, sc = r.sc || {}, w = r.win || {}, idn = hiPkIdn(sup.reader), sl = hiPkSlots(id, idn), pk = hiPkOf(id);
    var links = idn.map(function (c) { return { url: c.url, price: c.price_gbp > 0 && !c.pack ? c.price_gbp : '', proof: c.proof }; });
    var two = sl[2] ? sl[2].x.url : '', three = sl[3] ? sl[3].x.url : '', note = hiS(pk.note), hand = [2, 3].filter(function (n) { return sl[n] && sl[n].hand; });
    var rl = (((HI.data || HI.done || HI.win || HI.fresh || {}).rules || {})[HI.preset] || {}).label || HI.preset, top = links[0] || null;
    var kw = String(r.kw || '').indexOf('seller:') === 0 || String(r.kw || '').indexOf('prime:') === 0 ? '' : r.kw;
    var fill = {
      item_id: id, auto: 1, at: Date.now(),
      columns: {
        'Title': r.title, 'Main Keyword Terapeak link': kw, 'Category': r.category || '', 'Ebay Link': r.url, 'Prime Competitor Selling Price': Number(r.price) ? Number(r.price).toFixed(2) : '',
        'Total Competitors on main keyword': Number(r.competitors) >= 0 ? String(r.competitors) : '', 'E-Bey Caluclator + £4': Number(r.price) ? Number(r.price).toFixed(2) : '',
        'Product Link 1 Main supplier': links[0] ? links[0].url : '', 'Product Link 2': two, 'Product Link 3': three, 'Source Price': top && top.price ? String(top.price) : '', 'Image Link': r.image || '',
        'Comment': (note ? '[For the lister] ' + note + '\n\n[Portal note] ' : '') + 'Finalised on the Hunting page: score ' + r.score + '/100 (' + rl + ') · eBay item ' + id + (Number(r.sold) >= 0 ? ' · ' + r.sold + ' sold' : '') + (w.s30 >= 0 ? ' · ' + w.s15 + ' in 15 days, ' + w.s30 + ' in 30 (' + w.basis + ')' : '') +
          (top ? ' · identical supplier: ' + (top.proof === 'eye' ? 'confirmed by eye' : 'same photo') + (links.length > 1 ? ' (' + links.length + ' identical)' : '') : ' · no identical supplier proven yet') + (hand.length ? ' · Supplier ' + hand.join(' and ') + ' chosen by the hunter' : '') +
          (sc.proven ? ' · our price ' + (sc.px && sc.px.hi > sc.px.lo ? hiGbp(sc.px.lo) + ' to ' + hiGbp(sc.px.hi) : hiGbp(sc.px ? sc.px.hi : r.price)) + ' (theirs ' + hiGbp(hiTheir(r)) + ') · actual profit at ' + hiGbp(sc.px ? sc.px.hi : r.price) + ': CPC ' + hiGbp(sc.p_cpc) + ', General ' + hiGbp(sc.p_gen) + (sc.ladder && sc.px.hi > sc.px.lo ? ' · at ' + hiGbp(sc.px.lo) + ': CPC ' + hiGbp(sc.ladder.lo.cpc) + ', General ' + hiGbp(sc.ladder.lo.gen) : '') : '')
      }
    };
    fill.autofill_ebay = r.url || ('https://www.ebay.co.uk/itm/' + id);
    fill.autofill_ali = links[0] ? links[0].url : '';
    fill.identical = (links.length ? 1 : 0) + (two ? 1 : 0) + (three ? 1 : 0);
    fill.hand = hand.map(function (n) { return 'Product Link ' + n; });   /* a person chose these: the research does not replace them */
    /* a clean start on the hunt form: nothing left of another product's research or typing */
    try { localStorage.removeItem('m98m:huAf'); if (typeof draftClear === 'function') draftClear('hunting'); localStorage.setItem('m98m:hiPrefill', JSON.stringify(fill)); } catch (e) {}
    location.hash = 'hunting';
    try { renderView('hunting'); } catch (e) {}
  }

  /* ============================== THE DETAIL PANEL ============================== */
  /* 24 Dec 2026: one click on a product opens its whole case — the photo proof (the eBay photo beside each
     supplier's own photo, and what the match is), the profit worked by the company calculator (and re-worked here by
     the calculator's own function, so the two can be seen to agree), what it would earn at other prices, the demand
     day by day, and the seller (watch them, or open their shop for more of their winners).
     25 Dec 2026 (owner): a strip of the row's figures under their headings stays in view while the detail is read;
     the photo proof shows identical suppliers (each can be confirmed or thrown out by eye) and, apart, the leads;
     the profit box is the calculator's — the price, the supplier's cost, the actual profit by CPC and by General —
     with every fee line for management only; the seven score boxes sit at the side of the four boxes. */
  function hiOpenCalc(price, ali, cpc, title, catI, note) {
    try { localStorage.setItem('m98m:ocPrefill', JSON.stringify({ price: price, ali: ali, cpc: cpc, title: title, cat_i: catI, note: note || '', at: Date.now() })); } catch (e) {}
    location.hash = 'calculator';
    try { renderView('calculator'); } catch (e) {}
  }
  function hiSellerAct(name, status, mine, btn, then) {
    if (btn) btn.disabled = true;
    api('hiSellerSet', { seller: name, status: status, mine: mine ? 1 : 0 }).then(function (r) {
      var m = r.mined || null;
      toast(mine ? (m && m.note ? 'The shop could not be opened now: ' + m.note : 'Shop of ' + r.seller + ' opened: ' + hiInt(m ? m.new_items : 0) + ' listing(s) we did not hold joined the tracker — their sold counts are read next.')
        : status === 'watch' ? r.seller + ' is watched: their shop is opened every week and their listings are read first.' : status === 'ignore' ? r.seller + ' is ignored: their shop is not opened again.' : r.seller + ' is back to normal.');
      HI.sellers = null; HI.sellersFresh = Date.now() + 900000;   /* the next reads skip the engine's 10-minute copy */
      if (btn) btn.disabled = false;
      if (then) then(r);
    }).catch(function (e) { if (btn) btn.disabled = false; toast('Not saved: ' + e.message); });
  }
  /* a look at the two photos, filed: 'same' proves the supplier (by eye), 'diff' removes it for good, '' takes it back */
  function hiVerdict(id, pid, vd, btn, then) {
    if (btn) btn.disabled = true;
    api('hiVerdict', { item_id: id, pid: pid, verdict: vd }).then(function () {
      toast(vd === 'same' ? 'Confirmed as the same product \u2014 it is costed from this supplier now.' : vd === 'diff' ? 'Marked not the same \u2014 it is never shown or costed for this listing again.' : 'Your look is taken back.');
      HI.stale = 1;                                   /* the lists are asked for again when next opened */
      if (then) { then(); return; }
      HI.proof = null;
      if ($('hiDet_' + id)) hiLoadDetail(id, true);
    }).catch(function (e) { if (btn) btn.disabled = false; toast('Not saved: ' + e.message); });
  }
  /* the row a detail belongs to takes the detail's fresh figures (after a look at the photos, a re-read) */
  function hiRowPatch(id, d) {
    var sc = (d.scores || {})[HI.preset] || (d.scores || {}).general; if (!sc) return;
    var paid = function (r) { var k = hiShipKind(r); return k === 'paid' || k === 'none'; };
    var idn = (d.reader || []).filter(function (r) { return r.match === 'identical' && r.ship_uk !== 0 && Number(r.price_gbp) > 0 && !paid(r); });
    var idnPaid = (d.reader || []).some(function (r) { return r.match === 'identical' && r.ship_uk !== 0 && Number(r.price_gbp) > 0 && !r.pack && paid(r); });
    var lead = (d.reader || []).filter(function (r) { return (r.match === 'check' || r.match === 'close' || r.match === 'title') && r.ship_uk !== 0 && Number(r.price_gbp) > 0; });
    hiPools().forEach(function (rows) { rows.forEach(function (r) {
      if (r.item_id !== id) return;
      r.sc = sc; r.score = sc.score; r.complete = !!sc.proven; r.ds = d.ds || r.ds; r.win = d.win || r.win; r.maybe = d.maybe || null; if (d.pic_at) r.pic_at = d.pic_at;
      r.sup = Object.assign({}, r.sup || {}, { reader: idn.slice(0, 3), lead: lead.slice(0, 2), identical: idn.length, pack_check: (!sc.proven && idn.some(function (x) { return x.pack; })) ? 1 : 0, ship_check: (!sc.proven && idnPaid && !idn.some(function (x) { return !x.pack; })) ? 1 : 0 });
    }); });
  }
  function hiLoadDetail(id, repaintRow) {
    var el = $('hiDet_' + id); if (!el) return;
    api('hiCandidate', { item_id: id }).then(function (d) {
      var el2 = $('hiDet_' + id); if (!el2) return;
      var c = d.cand || {}, sup = d.sup || {}, sc = d.scores[HI.preset] || d.scores.general, w = d.win || {}, ds = d.ds || {}, sp = d.seller_profile || null;
      var mgmt = hiFeeView() && !!sc.calc, minP = Number(sc.min_profit) || Number(d.min_profit) || 3, ideaP = Number(sc.idea_profit) || Number(d.idea_profit) || 2;
      /* 26 Dec 2026: the price the profit is worked at is OURS — their price + the Criteria's step — never theirs.
         Their price is what the buyer pays them: the item with their postage where they charge one. */
      var px = sc.px || null, ld = sc.ladder || null;
      var price = px && px.their > 0 ? Number(px.their) : (Number(c.price) || 0), age = hiDays(c.created);
      var theirTxt = hiGbp(price) + (px && px.post > 0 ? ' <span style="font-weight:500;color:var(--text-3)">(' + hiGbp(px.item) + ' + ' + hiGbp(px.post) + ' post)</span>' : '');
      var S = px && px.hi > 0 ? px.hi : price, band = px && px.hi > px.lo;
      var readers = (d.reader || []).filter(function (r) { return r.title; });
      var idn = readers.filter(function (r) { return r.match === 'identical'; }), leads = readers.filter(function (r) { return r.match === 'check' || r.match === 'close' || r.match === 'title'; }), diff = readers.filter(function (r) { return r.match === 'different'; });
      if (repaintRow) { hiRowPatch(id, d); var tr = document.querySelector('tr[data-row="' + id + '"]'), row = hiRowById(id); if (tr && row) { var tmp = document.createElement('tbody'); tmp.innerHTML = hiProdRow(row, tr.getAttribute('data-n') || ''); var fresh = tmp.firstChild; if (fresh) { tr.parentNode.replaceChild(fresh, tr); fresh.querySelectorAll('[data-hunt]').forEach(function (b) { b.onclick = function () { hiFinalise(id, b); }; }); fresh.querySelectorAll('[data-open]').forEach(function (b) { b.onclick = function () { delete HI.open[id]; if ($('hiBody')) hiPaintBody(); }; }); fresh.querySelectorAll('[data-dec]').forEach(function (b) { b.onclick = function () { hiDecide(id, b.getAttribute('data-dec'), b, null); }; }); hiOwnBind(fresh, function () { if ($('hiBody')) hiPaintBody(); }); } } }
      var money = function (v) { return v == null ? '\u2014' : hiGbp(v); };
      var val = function (label, html) { return '<div class="v"><span>' + label + '</span><b>' + html + '</b></div>'; };
      /* the strip that stays in view while the detail is read: every figure of the row under its own heading */
      var h = '<div class="hi-dstrip">' +
        val('Product', '<span class="tt" title="' + hiA(c.title) + '">' + esc(c.title) + '</span>') +
        val('Their price', theirTxt) + (px && S > price ? val('Our price', band ? hiGbp(px.lo) + '\u2013' + hiGbp(px.hi) : hiGbp(S)) : '') + val('Sold', hiInt(c.sold)) + val('15 / 30 days', (w.s30 >= 0 ? hiInt(w.s15) + ' / ' + hiInt(w.s30) : '\u2014')) + val('Pace', (w.pace >= 0 ? Number(w.pace).toFixed(1) + ' a day' : '\u2014')) +
        val('Listed', (age != null ? age + ' d' : '\u2014')) + val('Seller', esc(c.seller || '\u2014')) +
        val('AliExpress cost', sc.proven ? hiGbp(sc.cost) : 'not proven') +
        (!sc.proven && d.maybe ? val('If the picture match is the same', hiGbp(d.maybe.cost) + ' \u2192 ' + hiGbp(d.maybe.profit) + (S > price ? ' at ' + hiGbp(S) : '')) : '') +
        val('Profit CPC' + (S > price ? ' at ' + hiGbp(S) : ''), sc.proven ? '<span style="color:' + hiProfitCol(sc.p_cpc) + '">' + hiGbp(sc.p_cpc) + '</span>' : '\u2014') +
        val('Profit General' + (S > price ? ' at ' + hiGbp(S) : ''), sc.proven ? '<span style="color:' + hiProfitCol(sc.p_gen) + '">' + hiGbp(sc.p_gen) + '</span>' : '\u2014') +
        val('Score', String(sc.score)) +
        '<div class="v act"><button class="hi-box sm" data-dhunt="' + hiA(id) + '" style="border-color:var(--gold-a);color:var(--gold-a)">Finalise &amp; hunt</button><button class="hi-box sm" data-dclose="1" title="close this detail">Close</button></div></div>';
      h += '<div class="hi-row" style="margin:8px 0 0"><a class="hi-box sm" href="' + hiA(c.url || ('https://www.ebay.co.uk/itm/' + c.item_id)) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none">Open on eBay \u2197</a>' +
          (d.pic_url ? '<a class="hi-box sm" href="' + hiA(d.pic_url) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none" title="AliExpress\u2019s own results for this photo, as the reader saw them">AliExpress picture results \u2197</a>' : '') +
          '<a class="hi-box sm" href="https://www.ebay.co.uk/sch/i.html?_nkw=' + encodeURIComponent(String(c.title || '').split(/\s+/).slice(0, 6).join(' ')) + '&LH_Sold=1&LH_Complete=1&LH_PrefLoc=1" target="_blank" rel="noopener noreferrer" style="text-decoration:none" title="eBay UK sold listings for the first words of this title">Sold on eBay UK \u2197</a>' +
          hiInfo('About this listing', 'eBay item ' + esc(c.item_id) + ' \u00b7 first seen ' + esc(hiAgo(c.first_seen)) + ' \u00b7 last seen in a scan ' + esc(hiAgo(c.last_seen)) + ' \u00b7 sold count read ' + (c.reads || 0) + '\u00d7 (last ' + esc(hiAgo(c.sold_at)) + ')' + (c.cat_path ? ' \u00b7 ' + esc(String(c.cat_path).replace(/\|/g, ' \u203a ')) : '') +
            ((d.sightings || []).length ? '<br>Search positions: ' + d.sightings.slice(0, 12).map(function (s) { return esc(s.kw) + ' #' + s.rank + ' (' + esc(s.day.slice(5)) + ')'; }).join(' \u00b7 ') : '')) + '</div>';

      if (sc.viol && window.HU_PV) h += window.HU_PV.note(sc.viol);
      /* 1. photo proof: the identical suppliers, then the leads; each can be confirmed or thrown out by eye */
      var shot = function (r) {
        var looked = r.verdict === 'same' ? '<div class="hi-hint" style="margin:4px 0 0;color:var(--ok)">confirmed by ' + esc(r.verdict_by || 'eye') + ' <button class="minibtn" style="padding:1px 6px;font-size:10px" data-vd="" data-pid="' + hiA(r.pid) + '">undo</button></div>' : '';
        return '<div class="hi-shot"><div class="h">' + hiMatchPill(r) + '</div>' + (r.img ? '<a href="' + hiA(r.url) + '" target="_blank" rel="noopener noreferrer"><img src="' + hiA(r.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></a>' : '<div style="height:150px;display:grid;place-items:center;color:var(--text-3);font-size:11px;background:var(--panel-2);border-radius:8px;margin-bottom:6px;text-align:center">no photo kept<br>(found by words)</div>') +
          '<a class="hu-link" href="' + hiA(r.url) + '" target="_blank" rel="noopener noreferrer"><b>' + (r.price_gbp > 0 ? hiGbp(r.price_gbp) : esc(r.price || 'open')) + '</b> on AliExpress \u2197</a><br>' + [r.rating ? r.rating + '\u2605' : '', hiInt(r.sold) + ' sold', esc(hiShipTxt(r))].filter(Boolean).join(' \u00b7 ') +
          '<div class="hi-hint" style="margin:2px 0 0" title="' + hiA(hiTrendTip(r)) + '">' + [hiStockTxt(r), hiLandTxt(r.ae) ? 'from ' + esc(hiLandTxt(r.ae)) : '', esc(hiStoreTxt(r)), hiTrendTxt(r) === '\u2014' ? '' : hiTrendTxt(r)].filter(function (x) { return x && x !== '\u2014'; }).join(' \u00b7 ') + '</div>' +
          looked + (r.verdict === 'same' ? '' : '<div class="hi-vd"><button class="minibtn ok" data-vd="same" data-pid="' + hiA(r.pid) + '" title="you looked at both photos: it is the same product">\u2713 Same product</button><button class="minibtn bad" data-vd="diff" data-pid="' + hiA(r.pid) + '" title="it is not the same product: never show or cost it for this listing">\u2717 Not the same</button></div>') + '<div data-pkc="' + hiA(r.pid) + '">' + hiPkBtns(id, r) + '</div></div>';
      };
      HI.idn[id] = hiPkIdn(d.reader);
      h += '<div class="hi-card hi-pk" id="hiPk_' + hiA(id) + '">' + hiPkPanel(id) + '</div>';
      h += '<div class="hi-card" style="margin-top:10px"><div class="k">Photo proof \u2014 the identical product only ' + hiInfo('How a supplier is proven', '<b>Same photo</b> = the supplier\u2019s picture and the eBay picture are the same image. <b>Confirmed by eye</b> = a person or the checking agent looked at both photos. Only these two give a cost. <b>Picture match \u00b7 to check</b> = found in the first six places of AliExpress\u2019s search by picture and the titles agree: the likeliest supplier, but a lead. A <b>lead</b> (a picture match, a look-alike, or a page found by words) is never costed until someone presses \u201cSame product\u201d. <b>Pack size to check</b> = the listing sells a pack the supplier\u2019s page does not name, so its price gives no cost. \u201cNot the same\u201d removes a page for good.') + '</div><div class="hi-proof">' +
        '<div class="hi-shot me"><div class="h">eBay listing</div>' + (c.image ? '<a href="' + hiA(String(c.image).replace(/s-l\d+\./, 's-l1600.')) + '" target="_blank" rel="noopener noreferrer"><img src="' + hiA(String(c.image).replace(/s-l\d+\./, 's-l500.')) + '" alt="" loading="lazy"></a>' : '') + '<b>' + hiGbp(price) + '</b> \u00b7 ' + hiInt(c.sold) + ' sold<br><span style="color:var(--text-3)">' + esc(c.seller || '') + '</span></div>' +
        idn.slice(0, 4).map(shot).join('') +
        (!idn.length ? '<div class="hi-hint" style="max-width:300px;margin:0;align-self:center"><b style="color:var(--text)">No identical supplier proven yet.</b><br>' + (d.pic_at ? 'The picture search ran ' + esc(hiAgo(d.pic_at)) + '.' : '<span id="hiNow_' + hiA(id) + '">' + hiNowText(id) + '</span>') + '</div>' : '') +
        (leads.length ? '<div class="hi-leadsep">Leads to check \u2014 not costed</div>' + leads.slice(0, 4).map(shot).join('') : '') +
        '</div>' + (diff.length ? '<div class="hi-hint">' + diff.length + ' other page(s) were a different product and are left out.</div>' : '') + '</div>';

      h += '<div class="hi-dwrap"><div class="hi-dgrid">';
      /* 2. the profit, as the hunters' calculator shows it: the price, the supplier's cost, the actual profit by both routes */
      var rg = d.range || null, gr = sc.gen_rate != null ? sc.gen_rate : 10;
      h += '<div class="hi-card"><div class="k">Profit \u2014 by the company calculator</div>';
      if (!sc.proven) {
        h += '<div class="hi-sum"><div class="r"><span>Their price</span><b>' + theirTxt + '</b></div>' + (S > price ? '<div class="r"><span>Our price (theirs + \u00a3' + px.up_min + (band ? ' to + \u00a3' + px.up_max : '') + ')</span><b>' + (band ? hiGbp(px.lo) + ' to ' + hiGbp(px.hi) : hiGbp(S)) + '</b></div>' : '') + '<div class="r"><span>AliExpress cost</span><b>not proven yet</b></div></div>' +
          '<div class="hi-hint">A cost and a profit are worked only from the identical product. ' + (sc.cost_cap > 0 ? 'For ' + hiGbp(minP) + ' actual profit selling at ' + hiGbp(S) + ' the supplier may cost at most <b style="color:var(--text)">' + hiGbp(sc.cost_cap) + '</b> delivered.' : '') + '</div>' +
          (d.maybe ? '<div class="hi-mb" style="margin-top:8px"><div class="t">If the picture match is the same product \u00b7 not confirmed yet</div>' +
            '<div class="hi-m"><span><a class="hu-link" href="' + hiA(d.maybe.url) + '" target="_blank" rel="noopener noreferrer">The cheapest match that fits \u2197</a></span><b>' + hiGbp(d.maybe.cost) + '</b></div>' +
            (band ? '<div class="hi-m"><span>Actual profit at ' + hiGbp(px.lo) + '</span><b>' + hiGbp(d.maybe.lo) + '</b></div>' : '') +
            '<div class="hi-m"><span>Actual profit at ' + hiGbp(S) + ' \u00b7 ' + (d.maybe.route === 'general' ? 'General' : 'CPC') + '</span><b>' + hiGbp(d.maybe.profit) + '</b></div>' +
            '<div class="hi-hint" style="margin:4px 0 0">' + [d.maybe.rating ? d.maybe.rating + '\u2605' : '', d.maybe.sold ? hiInt(d.maybe.sold) + ' sold' : '', esc(hiShipTxt(d.maybe)), d.maybe.n > 1 ? d.maybe.n + ' matches fit' : ''].filter(Boolean).join(' \u00b7 ') +
            '. Worked by the company calculator on the match\u2019s item price. It becomes the row\u2019s cost only when the photos are confirmed: press <b>Same product</b> under the match above.</div></div>' : '');
      } else {
        h += '<table class="hi-mini"><thead><tr><th style="text-align:left"></th><th>CPC</th><th>General ' + gr + '%</th></tr></thead><tbody>' +
          '<tr style="color:var(--text-3)"><td style="text-align:left">Their price</td><td colspan="2">' + theirTxt + '</td></tr>' +
          '<tr style="font-weight:800"><td style="text-align:left">Our price' + (S > price ? ' \u00b7 theirs + \u00a3' + px.up_max : '') + '</td><td colspan="2">' + hiGbp(S) + '</td></tr>' +
          (mgmt ? '<tr><td style="text-align:left">Final value fee \u00b7 ' + esc(sc.rate || '') + '</td><td>\u2212' + hiGbp(sc.calc.fvf) + '</td><td>\u2212' + hiGbp(sc.calc.fvf) + '</td></tr>' +
            '<tr><td style="text-align:left">Per-order + regulatory fee</td><td>\u2212' + hiGbp(Number(sc.calc.per_order) + Number(sc.calc.reg)) + '</td><td>\u2212' + hiGbp(Number(sc.calc.per_order) + Number(sc.calc.reg)) + '</td></tr>' +
            '<tr><td style="text-align:left">Promoted listing fee ' + gr + '%</td><td>\u2014</td><td>\u2212' + hiGbp(sc.calc_g.ad_fee) + '</td></tr>' +
            '<tr><td style="text-align:left">VAT on the fees</td><td>\u2212' + hiGbp(sc.calc.vat) + '</td><td>\u2212' + hiGbp(sc.calc_g.vat) + '</td></tr>' +
            '<tr style="font-weight:800"><td style="text-align:left">eBay order earning</td><td>' + hiGbp(sc.calc.earn) + '</td><td>' + hiGbp(sc.calc_g.earn) + '</td></tr>' : '') +
          '<tr><td style="text-align:left">AliExpress cost' + (rg && rg.max.cost > rg.min.cost ? ' (minimum)' : '') + '</td><td colspan="2">\u2212' + hiGbp(sc.cost) + '</td></tr>' +
          (mgmt ? '<tr><td style="text-align:left">Click cost + VAT</td><td>\u2212' + hiGbp(sc.calc.ads) + '</td><td>\u2014</td></tr>' +
            '<tr><td style="text-align:left">Net profit</td><td>' + money(sc.calc.net) + '</td><td>' + money(sc.calc_g.net) + '</td></tr>' +
            '<tr><td style="text-align:left">VAT due to HMRC</td><td>\u2212' + money(sc.calc.vat_hmrc) + '</td><td>\u2212' + money(sc.calc_g.vat_hmrc) + '</td></tr>' : '') +
          '<tr style="font-weight:800;font-size:13px"><td style="text-align:left">Actual profit at ' + hiGbp(S) + '</td><td style="color:' + hiProfitCol(sc.p_cpc) + '">' + hiGbp(sc.p_cpc) + '</td><td style="color:' + hiProfitCol(sc.p_gen) + '">' + hiGbp(sc.p_gen) + '</td></tr>' +
          (rg && rg.max.cost > rg.min.cost ? '<tr><td style="text-align:left">\u2026at the maximum cost ' + hiGbp(rg.max.cost) + '</td><td style="color:' + hiProfitCol(rg.max.cpc) + '">' + hiGbp(rg.max.cpc) + '</td><td style="color:' + hiProfitCol(rg.max.gen) + '">' + hiGbp(rg.max.gen) + '</td></tr>' : '') +
          (ld && band ? '<tr><td style="text-align:left">\u2026at the bottom of our band, ' + hiGbp(px.lo) + '</td><td style="color:' + hiProfitCol(ld.lo.cpc) + '">' + hiGbp(ld.lo.cpc) + '</td><td style="color:' + hiProfitCol(ld.lo.gen) + '">' + hiGbp(ld.lo.gen) + '</td></tr>' : '') +
          (ld && S > price ? '<tr style="color:var(--text-3)"><td style="text-align:left">\u2026at their own price (we do not list there)</td><td>' + hiGbp(ld.their.cpc) + '</td><td>' + hiGbp(ld.their.gen) + '</td></tr>' : '') +
          '</tbody></table>' +
          '<div style="margin-top:6px">' + hiPaysBadge(sc) + (sc.route ? '<span class="hi-bdg ' + (sc.profit >= minP ? 'win' : 'rise') + '">Better route: ' + (sc.route === 'general' ? 'General' : 'CPC') + '</span>' : '') + '</div>' +
          (sc.need ? '<div class="hi-hint" style="margin:6px 0 0">' + hiGbp(minP) + ' actual profit is reached from <b style="color:var(--text)">' + hiGbp(sc.need) + '</b>' + (Number(sc.need) > price ? ' \u2014 ' + hiGbp(Number(sc.need) - price) + ' above their price' : ' \u2014 already at their own price') + ' (the calculator\u2019s own price-for-profit).</div>' : '') +
          '<div class="hi-hint">Category: <b>' + esc(sc.cat || '') + '</b>' + (sc.rate ? ' \u00b7 ' + esc(sc.rate) : '') + (sc.cat_by && sc.cat_by !== 'eBay category' ? ' \u00b7 <b style="color:var(--warn)">assumed from the ' + (sc.cat_by === 'title' ? 'title' : 'default') + '</b>: eBay gave no category for this listing, so check it in the calculator before hunting' : ' \u00b7 from eBay\u2019s own category of the listing') + '. ' + (sc.cost_cap > 0 ? 'For ' + hiGbp(minP) + ' actual profit at ' + hiGbp(S) + ' the supplier may cost at most <b>' + hiGbp(sc.cost_cap) + '</b>.' : '') +
            (mgmt ? ' Click cost = the Criteria figure ' + hiGbp(sc.ad_cost) + ' ex VAT' + ((((HI.data || HI.win || {}).ctx) && Number((HI.data || HI.win).ctx.ad_cost_fleet) > 0) ? '; our own campaigns paid ' + hiGbp((HI.data || HI.win).ctx.ad_cost_fleet) + ' an order in 60 days' : '') + '.' : '') + '</div>';
        /* the calculator in Tools works the same sum here, so the two can be seen to agree (management: it needs the click cost) */
        var OC = window.OC_CALC || null, cat = OC && OC.cats[sc.cat_i] ? OC.cats[sc.cat_i] : null;
        if (mgmt && cat) {
          /* the calculator's own rounding, to the penny: the two figures must be EQUAL, not merely close */
          var r2 = OC.r2 || function (v) { return Math.round((Number(v) + Number.EPSILON) * 100) / 100; };
          var mine = OC.sum(S, cat, sc.cost, sc.ad_cost, 0), mineG = OC.sum(S, cat, sc.cost, 0, gr);
          var agree = mine.actual != null && r2(mine.actual) === Number(sc.p_cpc) && r2(mineG.actual) === Number(sc.p_gen);
          h += agree ? '<div class="hi-hint" style="color:var(--ok)">\u2713 Re-worked here by the calculator in Tools at ' + hiGbp(S) + ': the same two figures, to the penny.</div>' : (mine.actual != null ? '<div class="hi-gate">The calculator in Tools gives ' + hiGbp(mine.actual) + ' (CPC) and ' + hiGbp(mineG.actual) + ' (General) for these figures \u2014 tell Hasib, they must agree.</div>' : '');
        }
        h += '<div class="hi-row" style="margin:8px 0 0"><button class="hi-box sm" data-dcalc="1">Open in the calculator</button></div>';
      }
      h += '</div>';

      /* 3. what if: other prices */
      /* 30 Dec 2026 (owner): the demand and the seller stand under this box, in the space beside the profit */
      h += '<div class="hi-dcol">';
      if (sc.proven && (d.whatif || []).length) {
        h += '<div class="hi-card"><div class="k">What each price leaves</div><table class="hi-mini"><thead><tr><th style="text-align:left">Price</th>' + (mgmt ? '<th>Earning</th>' : '') + '<th>CPC</th><th>General</th></tr></thead><tbody>' +
          d.whatif.map(function (x) {
            var theirs = Number(x.up) === 0;
            return '<tr' + (x.ours ? ' style="font-weight:800;background:rgba(233,169,60,.08)"' : theirs ? ' style="color:var(--text-3)"' : '') + '><td style="text-align:left">' + hiGbp(x.price) + (theirs ? ' \u00b7 theirs' : ' \u00b7 + \u00a3' + x.up + (x.ours ? ' \u00b7 ours' : '')) + '</td>' + (mgmt ? '<td>' + money(x.earn) + '</td>' : '') + '<td style="color:' + hiProfitCol(x.cpc) + '">' + hiGbp(x.cpc) + '</td><td style="color:' + hiProfitCol(x.gen) + '">' + hiGbp(x.gen) + '</td></tr>';
          }).join('') + '</tbody></table><div class="hi-hint">Actual profit at each price, from their own price upward \u2014 we never list under it. The marked rows are our band; the cost stays ' + hiGbp(sc.cost) + '.</div></div>';
      } else h += '<div class="hi-card"><div class="k">What each price leaves</div><div class="hi-hint" style="margin:0">Shown once the identical supplier is proven.</div></div>';

      /* 4. demand */
      var snaps = (d.snaps || []).filter(function (s) { return s.sold >= 0; }), bars = [];
      for (var i = 1; i < snaps.length; i++) { var gap = Math.max(1, Math.round((Date.parse(snaps[i].day) - Date.parse(snaps[i - 1].day)) / 86400000)); bars.push({ day: snaps[i].day, n: Math.max(0, (snaps[i].sold - snaps[i - 1].sold) / gap) }); }
      var bmax = bars.reduce(function (a, b) { return Math.max(a, b.n); }, 0) || 1;
      h += '<div class="hi-card"><div class="k">Demand</div>' +
        '<div style="display:flex;gap:14px;flex-wrap:wrap"><div><b style="font-size:20px">' + (w.s15 >= 0 ? hiInt(w.s15) : '\u2014') + '</b><div class="hi-hint" style="margin:0">in 15 days \u00b7 bar 30</div></div><div><b style="font-size:20px">' + (w.s30 >= 0 ? hiInt(w.s30) : '\u2014') + '</b><div class="hi-hint" style="margin:0">in 30 days \u00b7 bar 60</div></div><div><b style="font-size:20px">' + (w.pace >= 0 ? Number(w.pace).toFixed(1) : '\u2014') + '</b><div class="hi-hint" style="margin:0">a day</div></div><div><b style="font-size:20px">' + hiInt(c.sold) + '</b><div class="hi-hint" style="margin:0">sold in all' + (age != null ? ' \u00b7 ' + age + ' d listed' : '') + '</div></div></div>' +
        '<div style="margin-top:4px">' + (w.win ? '<span class="hi-bdg win">Winner</span>' : w.rising ? '<span class="hi-bdg rise">Rising</span>' : '<span class="hi-bdg">under the bar</span>') + '<span class="hi-hint" style="margin:0;display:inline"> ' + esc(w.basis === 'measured' ? 'measured between two readings' : w.basis === 'counted' ? 'counted \u2014 younger than the window' : w.basis === 'average' ? 'an average until the second reading' : 'no sold count read yet') + '</span></div>' +
        (bars.length ? '<div class="hi-spark">' + bars.slice(-24).map(function (b) { return '<i style="height:' + Math.max(4, Math.round(b.n / bmax * 100)) + '%" title="' + hiA(b.day + ': ' + b.n.toFixed(1) + ' a day') + '"></i>'; }).join('') + '</div><div class="hi-hint" style="margin:2px 0 0">sold per day between readings, best ' + bmax.toFixed(1) + '</div>' : '') +
        ((Number(c.vars) > 1 || Number(c.qty_avail) >= 0) ? '<div class="hi-hint">' + [Number(c.vars) > 1 ? c.vars + ' options added up' : '', Number(c.qty_avail) >= 0 ? c.qty_avail + ' left in stock' : ''].filter(Boolean).join(' \u00b7 ') + '</div>' : '') + '</div>';

      /* 5. the seller, with the drop shipper's three signs */
      var sname = hiS(c.seller), nl = sp ? Math.max(Number(sp.mined_n) || 0, Number(sp.held) || 0) : 0;
      h += '<div class="hi-card"><div class="k">The seller</div><div style="font-weight:800;font-size:14px;overflow-wrap:anywhere">' + esc(sname || '\u2014') + '</div>' +
        '<div class="hi-hint" style="margin:2px 0 6px">' + [Number(c.seller_score) >= 0 ? hiInt(c.seller_score) + ' feedback' : 'feedback not read', Number(c.seller_fb) >= 0 ? c.seller_fb + '% positive' : '', c.brand ? 'brand: ' + esc(c.brand) : '', Number(c.top_rated) === 1 ? 'Top Rated' : '', Number(c.deliv_days) >= 0 ? 'delivers from ' + Math.max(1, Math.round(c.deliv_days)) + ' working day(s)' : ''].filter(Boolean).join(' \u00b7 ') + '</div>' +
        '<div>' + (ds.big ? '<span class="hi-bdg big">Big seller</span>' : (ds.locked ? '<span class="hi-bdg lock">Locked drop shipper</span>' : '') + '<span class="hi-bdg' + (ds.is ? ' ds' : '') + '">Drop-ship ' + (ds.ds != null ? ds.ds : '\u2014') + ' / 100</span>') + '</div>' +
        (sp && Number(sp.ds_score) >= 0 ? '<div class="hi-signs"><div><b>' + (nl ? hiInt(nl) : '\u2014') + '</b>listings</div><div><b>' + (Number(sp.cats) >= 0 ? sp.cats : '\u2014') + '</b>top categories</div><div><b>' + (Number(sp.slow_pct) >= 0 ? sp.slow_pct + '%' : '\u2014') + '</b>slow delivery</div><div><b>' + sp.ds_score + '</b>seller score</div></div>' : '') +
        ((ds.why || []).length ? hiInfo('Why', esc(ds.why.join(' \u00b7 '))) : '') +
        (sname ? '<div class="hi-row" style="margin:8px 0 0"><button class="hi-box sm" data-dsell="mine" title="reads this seller\u2019s other UK listings now (one eBay call)">Open their shop now</button><button class="hi-box sm" data-dsell="watch">Watch</button><a class="hi-box sm" href="https://www.ebay.co.uk/usr/' + encodeURIComponent(sname) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none">eBay shop \u2197</a></div>' : '') + '</div>';
      h += '</div></div>';

      /* the score, part by part — at the side of the four boxes */
      h += '<div class="hi-dside"><div class="k">Score ' + sc.score + ' / 100 \u00b7 ' + esc(sc.preset) + '<span style="font-weight:700">General ' + d.scores.general.score + ' \u00b7 Strict ' + d.scores.strict.score + '</span></div>' + (sc.parts || []).map(function (p) {
        return '<div class="hi-part"><div class="k"><span>' + esc(p.label) + '</span><span>' + Number(p.pts).toFixed(1) + ' / ' + p.max + '</span></div><div class="bar"><i style="width:' + Math.round(p.pts / (p.max || 1) * 100) + '%"></i></div><div class="w">' + esc(p.k === 'margin' && !mgmt ? (sc.proven ? 'actual profit ' + hiGbp(sc.profit) + ' by the better route' : 'identical supplier not proven yet') : p.why) + '</div></div>';
      }).join('') + ((sc.gates || []).length ? '<div class="hi-gate" style="margin-top:6px">Flags: ' + esc(sc.gates.join(' \u00b7 ')) + '</div>' : '') + '</div>';
      h += '</div>';

      /* every supplier page read, and the fleet's own look-alikes: closed until asked for */
      if (readers.length) {
        h += '<details class="hi-fold"><summary>Every AliExpress page read for this listing (' + readers.length + ')</summary><div class="scroll"><table class="hi-tbl" style="min-width:1060px"><thead><tr><th>Supplier page</th><th>Match</th><th class="num">Price</th><th class="num">Rating</th><th class="num">Sold</th><th class="num">Trend</th><th class="num">Stock by option</th><th>Store</th><th>UK delivery</th><th>Leaves from</th><th>Bar</th></tr></thead><tbody>' +
          readers.map(function (r) { return '<tr' + (r.match === 'different' ? ' class="skip"' : '') + '><td><a class="hu-link" href="' + hiA(r.url) + '" target="_blank" rel="noopener noreferrer">' + esc(r.title || r.pid) + '</a>' + (r.choice ? ' <span class="hi-pill ok">Choice</span>' : '') + '</td><td data-v="' + (r.match === 'identical' ? (r.proof === 'eye' ? 0 : r.proof === 'photo' ? 1 : 2) : r.match === 'close' ? 3 : r.match === 'title' ? 4 : 5) + '">' + hiMatchPill(r) + '</td><td class="num">' + esc(r.price || '\u2014') + '</td><td class="num">' + (r.rating || '\u2014') + '</td><td class="num">' + hiInt(r.sold) + '</td><td class="num" data-v="' + (((r.ae || {}).trend || {}).a_day || 0) + '" title="' + hiA(hiTrendTip(r)) + '">' + hiTrendTxt(r) + '</td><td class="num" data-v="' + (r.ae ? Number(r.ae.stock) : Number(r.qty)) + '">' + hiStockTxt(r) + '</td><td data-v="' + (Number((r.ae || {}).store_rate) || 0) + '">' + esc(r.store || '\u2014') + (hiStoreTxt(r) ? '<div class="hi-hint" style="margin:0">' + esc(hiStoreTxt(r)) + '</div>' : '') + '</td><td>' + (r.ship_uk === 1 ? '<span class="hi-pill ok">ships</span>' : r.ship_uk === 0 ? '<span class="hi-pill bad">no</span>' : '\u2014') + (r.ship_uk === 0 ? '' : '<div class="hi-hint" style="margin:0">' + esc(hiShipTxt(r)) + '</div>') + '</td><td>' + (esc(hiLandTxt(r.ae)) || '\u2014') + '</td><td>' + (r.passes ? '<span class="hi-pill ok">4.3+ \u00b7 300+</span>' : '<span class="hi-pill">below</span>') + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
      }
      if ((sup.matches || []).length) {
        h += '<details class="hi-fold"><summary>Leads from our own accounts: products we source that read like this one (' + sup.matches.length + ') \u2014 never costed</summary>' +
          sup.matches.map(function (m) { return '<div style="font-size:12px;margin:3px 0">' + (m.kind === 'fleet' ? '<span class="hi-pill ok">' + esc(m.account || 'fleet') + ' \u00b7 ' + esc(m.item_id) + (m.d28 ? ' \u00b7 ' + m.d28 + ' sold/28d' : '') + '</span>' : '<span class="hi-pill">hunt ' + esc(m.hunt_id) + '</span>') + ' ' + esc(m.title) + ' <span class="hi-hint" style="margin:0;display:inline">(' + m.sim + '% alike)</span> \u2192 <a class="hu-link" href="' + hiA(m.url) + '" target="_blank" rel="noopener noreferrer">link ' + m.slot + '</a>' + (m.price ? ' \u00b7 ' + esc(m.price) : '') + (m.state ? ' \u00b7 ' + esc(m.state) : '') + '</div>'; }).join('') + '</details>';
      }
      /* 28 Dec 2026 (owner: "under every product, all its marketing data: the demand, Terapeak, the competitors"): the
         Product Hunt page's own decision brief, from the copies the night keeps; drawn by hiMkDraw below */
      h += '<div class="hi-card hi-mkt"><div class="k">Market data \u2014 Terapeak, this listing\u2019s own sales, the competition ' + hiInfo('Where this comes from', 'The same decision brief the Product Hunt page draws: Terapeak for the keyword (30 days, 90 days, 2 years), this listing\u2019s own sales from eBay\u2019s purchase history, where the product is in its life, how crowded the keyword is, and what each way to sell would leave. A reading up to a week old is shown at once; an older one is read again while you look, and the night reads the Opportunities rows ahead (00:10 to 06:50 UK). It costs no eBay call.') + '</div><div id="hiMkMsg_' + hiA(id) + '"></div><div id="hiMkHost_' + hiA(id) + '"></div></div>';
      if (sup.our_match) h += '<div class="hi-gate" style="margin-top:6px">We already sell this: ' + esc(sup.our_account || '') + ' \u00b7 ' + esc(sup.our_match) + ' \u00b7 "' + esc(sup.our_title || '') + '"' + (sup.our_d28 ? ' \u00b7 ' + sup.our_d28 + ' sold in 28 days' : '') + ' \u2014 a Duplicated-department hunt at most.</div>';
      el2.innerHTML = h;
      var hb = el2.querySelector('[data-dhunt]'); if (hb) hb.onclick = function () { hiFinalise(id, hb); };
      var xb = el2.querySelector('[data-dclose]'); if (xb) xb.onclick = function () { delete HI.open[id]; if ($('hiBody')) hiPaintBody(); };
      var cb = el2.querySelector('[data-dcalc]'); if (cb) cb.onclick = function () { hiOpenCalc(price, sc.cost, mgmt ? sc.ad_cost : null, c.title, sc.cat_i, 'eBay item ' + c.item_id); };
      hiPkBind(id, $('hiPk_' + id)); hiPkBindBtns(id, el2);
      el2.querySelectorAll('[data-vd]').forEach(function (b) { b.onclick = function () { hiVerdict(id, b.getAttribute('data-pid'), b.getAttribute('data-vd'), b); }; });
      el2.querySelectorAll('[data-dsell]').forEach(function (b) {
        b.onclick = function () { var what = b.getAttribute('data-dsell'); hiSellerAct(sname, what === 'watch' ? 'watch' : '', what === 'mine', b, function () { if (what === 'mine') { HI.win = null; hiLoadWin(true); } }); };
      });
      hiMkLoad(id, sc.proven ? sc.cost : 0, false);
      if (!d.pic_at && !idn.length) hiNowSearch(id);
    }).catch(function (e) { var el3 = $('hiDet_' + id); if (el3) el3.innerHTML = '<div class="hi-hint">Could not load: ' + esc(e.message) + '</div>'; });
  }

  /* ---------- a row that was never searched by picture is searched the moment it is opened ---------- */
  function hiNowText(id) {
    var nw = HI.now[id] || null;
    if (nw && !nw.done) return '<span class="spinner" style="width:14px;height:14px;display:inline-block;vertical-align:middle;margin-right:6px"></span>Searching AliExpress by this photo now. The finds land here in about 20 seconds.';
    return nw && nw.note ? esc(nw.note) : 'Its AliExpress search by picture starts now.';
  }
  function hiNowSearch(id) {
    id = String(id);
    var nw = HI.now[id];
    if (nw && (!nw.done || Date.now() - nw.at < 300000)) return;   /* at work, or tried in the last five minutes */
    HI.now[id] = { at: Date.now(), done: 0, note: '' };
    var sp = $('hiNow_' + id); if (sp) sp.innerHTML = hiNowText(id);
    api('hiSupNow', { item_id: id }).then(function (r) {
      r = r || {};
      var note = r.searched ? '' : r.already ? '' : r.no_photo ? 'eBay gave no photo for this listing, so it cannot be searched by picture.' : r.off ? 'The AliExpress connection is not signed in, so no picture search can run. Management can connect it on the AliExpress connection page.'
        : r.held ? 'AliExpress has asked for a short pause. The search runs by itself in the next round.' : r.busy ? 'This listing is being searched now by someone else. Open the row again in a minute.' : 'AliExpress did not answer this time. The next round tries it again.';
      HI.now[id] = { at: Date.now(), done: 1, note: note };
      if ((r.searched || r.already) && HI.open[id] && $('hiDet_' + id)) { hiLoadDetail(id, true); return; }
      var sp2 = $('hiNow_' + id); if (sp2) sp2.innerHTML = hiNowText(id);
    }, function (e) {
      HI.now[id] = { at: Date.now(), done: 1, note: 'The picture search could not be started (' + hiS(e && e.message).slice(0, 90) + '). The next round tries it again.' };
      var sp3 = $('hiNow_' + id); if (sp3) sp3.innerHTML = hiNowText(id);
    });
  }

  /* ---------- the market data of the open row: the Product Hunt page's own brief (window.HB_PANE in view-hunting.js) ---------- */
  function hiMkWaiting(d) { return !!(d && ((!d.tp && d.keyword) || (d.item_id && !d.hist && !d.hist_err))); }
  function hiMkDraw(id) {
    var host = $('hiMkHost_' + id), msg = $('hiMkMsg_' + id), b = HI.mk[id] || {}, ans = b.ans || null, d = ans && ans.brief;
    if (!host || !msg) return;
    var retry = function () { var rb = msg.querySelector('[data-mkretry]'); if (rb) rb.onclick = function () { delete HI.mk[id]; hiMkLoad(id, b.cost || 0, false); }; };
    if (!d) {
      host.innerHTML = '';
      if (b.loading && !b.err) { msg.innerHTML = '<div class="hi-hint" style="margin:6px 0 0"><span class="spinner" style="width:14px;height:14px;display:inline-block;vertical-align:middle;margin-right:6px"></span>Fetching the market data kept for this product\u2026</div>'; return; }
      msg.innerHTML = '<div class="hi-hint" style="margin:6px 0 0;color:var(--warn)">' + (b.err ? 'The market data could not be fetched: ' + esc(b.err) + '.' : esc((ans && hiS(ans.note)) || 'No market data came back.')) + ' <button type="button" class="minibtn" data-mkretry="1" style="margin-left:6px">Try again</button></div>';
      retry(); return;
    }
    var on = b.until > Date.now(), wait = hiMkWaiting(d), fresh = !!b.fresh && on;
    var facts = [ans.keyword ? 'Keyword read on Terapeak: <b style="color:var(--text)">\u201c' + esc(ans.keyword) + '\u201d</b>' : '', ans.tp_at ? 'Terapeak read ' + esc(hiAgo(ans.tp_at)) : (ans.brief && ans.brief.tp ? 'Terapeak read earlier' : 'Terapeak not read yet'), ans.hist_at ? 'this listing\u2019s own sales read ' + esc(hiAgo(ans.hist_at)) : 'this listing\u2019s own sales not read yet'].filter(Boolean).join(' \u00b7 ');
    var state = ans.lane ? '<div class="hi-hint" style="margin:4px 0 0;color:var(--warn)">' + esc(ans.lane) + (ans.tp_at || ans.hist_at ? ' What is shown is the reading kept from before.' : '') + '</div>'
      : (wait || fresh) && on ? '<div class="hi-hint" style="margin:4px 0 0"><span class="spinner" style="width:13px;height:13px;display:inline-block;vertical-align:middle;margin-right:6px"></span>' + (wait ? 'The rest is being read on Terapeak now and lands here by itself, usually inside a minute.' : 'A fresh reading is on its way and replaces this one by itself.') + '</div>'
      : wait ? '<div class="hi-hint" style="margin:4px 0 0;color:var(--warn)">The reading did not arrive in five minutes. <button type="button" class="minibtn" data-mkretry="1" style="margin-left:6px">Read it again</button></div>' : '';
    msg.innerHTML = '<div class="hi-hint" style="margin:6px 0 0">' + facts + '</div>' + state + (b.err ? '<div class="hi-hint" style="margin:4px 0 0;color:var(--warn)">The last look did not answer (' + esc(b.err) + '). This is the reading before it.</div>' : '');
    retry();
    if (!window.HB_PANE || typeof window.HB_PANE.draw !== 'function') { host.innerHTML = '<div class="hi-hint">The decision brief cannot be drawn on this screen. Press Finalise &amp; hunt to see it on the Product Hunt page.</div>'; return; }
    try {
      window.HB_PANE.draw(host, d, { period: b.period || 'r90', col: b.col || '',
        onPeriod: function (p) { b.period = p; hiMkDraw(id); },
        onCol: function (c) { b.col = c; hiMkDraw(id); },
        onPct: function (n) { b.pct = Number(n) || 5; hiMkLoad(id, b.cost || 0, true); } });
    } catch (e) { host.innerHTML = '<div class="hi-hint" style="color:var(--warn)">The decision brief could not be drawn. The rest of this row still works.</div>'; }
  }
  /* again = the page looking once more for a read that is on its way (it queues nothing) */
  function hiMkLoad(id, cost, again) {
    id = String(id);
    var b = HI.mk[id] || (HI.mk[id] = { ans: null, err: '', loading: false, until: 0, seq: 0, period: 'r90', col: '', pct: 5, cost: 0, fresh: 0, t: 0 });
    if (Number(cost) > 0) b.cost = Number(cost);
    /* the detail was drawn again (the list repaints): what is already here is shown at once, and a look that is on its way is left alone */
    if (!again && b.ans && Date.now() - b.at < 600000) { hiMkDraw(id); if (b.t || b.loading) return; if (!(hiMkWaiting(b.ans.brief) || b.fresh) || b.until < Date.now()) return; }
    var seq = ++b.seq, poll = !!again && !!b.ans;
    if (!poll && (!b.first || Date.now() - b.first > 600000)) { b.until = Date.now() + 300000; b.first = Date.now(); }   /* a read on its way is looked for over five minutes, then no longer */
    clearTimeout(b.t); b.t = 0; b.loading = true; if (!again) b.err = '';
    hiMkDraw(id);
    api('hiMarket', { item_id: id, cost: b.cost || '', sale_pct: b.pct, poll: poll ? 1 : 0 }).then(function (ans) {
      if (seq !== b.seq) return;
      ans = ans || {};
      /* a fresh read was asked for behind a kept copy: it has landed when either reading time moves */
      if (!poll) { b.fresh = ans.asked && ans.brief && !hiMkWaiting(ans.brief) ? 1 : 0; b.was = hiS(ans.tp_at) + '|' + hiS(ans.hist_at); }
      else if (b.fresh && hiS(ans.tp_at) + '|' + hiS(ans.hist_at) !== b.was) b.fresh = 0;
      b.loading = false; b.err = ''; b.ans = ans; b.at = Date.now();
    }, function (e) {
      if (seq !== b.seq) return;
      b.loading = false; b.err = hiS(e && e.message) || 'no answer';
    }).then(function () {
      if (seq !== b.seq) return;
      hiMkDraw(id);
      var d = b.ans && b.ans.brief;
      if (HI.open[id] && $('hiMkHost_' + id) && b.until > Date.now() && (!d || hiMkWaiting(d) || b.fresh) && !(b.ans && b.ans.lane)) {
        b.t = setTimeout(function () { b.t = 0; if (HI.open[id] && $('hiMkHost_' + id)) hiMkLoad(id, b.cost, true); }, document.hidden ? 20000 : Date.now() - b.first < 60000 ? 4000 : 8000);
      }
    });
  }

  /* Terapeak for one keyword: the figures, then the five graphs (30 d, 60 d, 90 d, 12 months, 2 years) — click opens */
  function hiTpBlock(kw, tp, compact) {
    if (!tp || !(tp.r30 || tp.r90 || tp.r730)) return '<div class="hi-hint" style="margin:4px 0">Terapeak: read queued for \u201c' + esc(kw) + '\u201d \u2014 the Terapeak reader takes it within minutes (a hunter\u2019s paste goes first).</div>';
    var a = tp.r30 || {}, y = tp.r365 || {}, c = tp.r730 || {};
    var fig = '<div class="hi-hint" style="margin:4px 0;color:var(--text-2)"><b>Terapeak</b> (eBay UK, read ' + esc(hiAgo(tp.at)) + '): 30 d <b>' + hiInt(a.sold) + '</b> sold' + (a.avg != null ? ' at avg ' + hiGbp(a.avg) : '') + (a.sellers != null ? ' by ' + hiInt(a.sellers) + ' sellers' : '') + (a.str != null ? ' · sell-through ' + Number(a.str).toFixed(1) + '%' : '') +
      (tp.r90 && tp.r90.sold != null ? ' · 90 d ' + hiInt(tp.r90.sold) : '') + (y.sold != null ? ' · 12 months ' + hiInt(y.sold) : '') + (c.sold != null ? ' · 2 years ' + hiInt(c.sold) : '') + '</div>';
    var g = [['r30', '30 days'], ['r60', '60 days'], ['r90', '90 days'], ['r365', '12 months'], ['r730', '2 years']].filter(function (x) { return tp[x[0]] && tp[x[0]].img; });
    if (!g.length) return fig;
    return fig + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 8px">' + g.map(function (x) {
      return '<a href="' + hiA(tp[x[0]].img) + '" target="_blank" rel="noopener noreferrer" title="Terapeak \u00b7 ' + hiA(kw) + ' \u00b7 ' + x[1] + ' (open full size)" style="display:block;text-align:center;font-size:10.5px;color:var(--text-3);font-weight:700">' +
        '<img src="' + hiA(tp[x[0]].img) + '" alt="" loading="lazy" style="width:' + (compact ? 150 : 210) + 'px;height:auto;border:1px solid var(--gold-line);border-radius:8px;background:#fff;display:block">' + x[1] + '</a>';
    }).join('') + '</div>';
  }

  /* ============================== NEW & SELLING ============================== */
  /* 22 Dec (owner: "every day, the new eBay products with 50+ sold, and the promising ones with 10–20+"): UK listings
     under 60 days old already selling — eBay's side complete; their supplier searches run first.
     24 Dec: every heading sorts; a "drop-ship sellers only" box leaves the big stores out.
     25 Dec 2026 (owner: "the new listings developing now tell which product's demand rises in the coming 2-4, 6, 8
     weeks — include that"): a third box, "Demand building" — the young listings (42 days) that already sell, grouped
     by product: how many different sellers started it, what they sold between them, and how many were listed in the
     last two weeks. Signs read off eBay's own counts, not a forecast. */
  function hiPaintDemand(box, head) {
    var d = HI.demand;
    if (!d) { box.innerHTML = head + '<div class="spinner"></div>'; }
    else {
      var gs = d.groups || [];
      var h = head + '<div class="hi-row" style="margin:0 0 6px"><span class="hi-hint" style="margin:0">' + hiInt(gs.length) + ' product group(s) from ' + hiInt(d.young) + ' young listings that sell</span>' +
        hiInfo('How to read this', 'UK listings first listed in the last ' + d.days + ' days that already sold 3 or more, from sellers under the big-store ceiling, never ours \u2014 grouped by the keyword that found them. A group counts when two or more young listings sell. <b>Sellers</b> = how many different sellers started the same product: the strongest early sign. <b>Listed in 14 d</b> = how many of them are under two weeks old. <b>Pace</b> = what the group sells a day between them. Click a heading to sort.') + '</div>';
      if (!gs.length) h += '<div class="hu-empty">No group yet.<span>Groups appear as the scan finds young listings and their sold counts are read.</span></div>';
      else h += '<div class="hi-pwrap"><table class="hi-tbl hi-ftbl"><colgroup><col style="width:19%"><col style="width:25%"><col style="width:7%"><col style="width:8%"><col style="width:8%"><col style="width:8%"><col style="width:8%"><col style="width:9%"><col style="width:8%"></colgroup><thead><tr><th>Product group</th><th data-nosort="1">Young listings that sell</th><th class="num" title="different sellers who started this product in the last ' + d.days + ' days">Sellers</th><th class="num" title="young listings in the group \u00b7 how many were listed in the last 14 days">Listed in 14 d</th><th class="num" title="sold by the group in all">Sold</th><th class="num" title="sold a day by the group between them">Pace</th><th class="num">Price</th><th class="num" title="UK listings for this keyword \u00b7 new ones in 7 days">Competitors</th><th data-nosort="1"></th></tr></thead><tbody>' +
        gs.map(function (g) {
          return '<tr><td data-v="' + hiA(g.kw) + '"><b>' + esc(g.kw) + '</b>' + (g.category ? '<div class="hi-hint" style="margin:0">' + esc(g.category) + '</div>' : '') + (g.slow ? '<span class="hi-bdg ds" title="listings in the group that promise slow delivery: a drop shipper\u2019s sign">' + g.slow + ' slow delivery</span>' : '') + '</td>' +
            '<td><div style="display:flex;gap:5px;flex-wrap:wrap">' + (g.top || []).map(function (p) {
              return '<a href="' + hiA(p.url || ('https://www.ebay.co.uk/itm/' + p.item_id)) + '" target="_blank" rel="noopener noreferrer" title="' + hiA(String(p.title || '') + ' \u2014 ' + hiGbp(p.price) + ' \u00b7 ' + hiInt(p.sold) + ' sold \u00b7 listed ' + p.age + ' d ago \u00b7 ' + (p.seller || '')) + '" style="display:block">' +
                (p.image ? '<img src="' + hiA(p.image) + '" alt="" loading="lazy" style="width:46px;height:46px;object-fit:contain;background:#fff;border-radius:8px;border:1px solid var(--gold-line);display:block">' : '<span class="hi-pill">' + hiGbp(p.price) + '</span>') +
                '<span style="display:block;text-align:center;font-size:9.5px;font-weight:800;color:var(--text-3)">' + hiInt(p.sold) + ' \u00b7 ' + p.age + 'd</span></a>';
            }).join('') + '</div></td>' +
            '<td class="num" data-v="' + g.sellers + '"><b style="font-size:14px;color:' + (g.sellers >= 3 ? 'var(--ok)' : 'var(--text)') + '">' + g.sellers + '</b></td>' +
            '<td class="num" data-v="' + g.d14 + '"><b>' + g.d14 + '</b> of ' + g.n + '<div class="hi-hint" style="margin:0">youngest ' + g.youngest + ' d</div></td>' +
            '<td class="num" data-v="' + g.sold + '">' + hiInt(g.sold) + '</td>' +
            '<td class="num" data-v="' + g.pace + '"><b>' + Number(g.pace).toFixed(1) + '</b> a day<div class="hi-hint" style="margin:0">\u2248 ' + hiInt(g.s30) + ' in 30 d</div></td>' +
            '<td class="num" data-v="' + g.pmin + '">' + hiGbp(g.pmin) + (g.pmax > g.pmin ? '<div class="hi-hint" style="margin:0">to ' + hiGbp(g.pmax) + '</div>' : '') + '</td>' +
            '<td class="num" data-v="' + (g.listings >= 0 ? g.listings : '') + '">' + (g.listings >= 0 ? hiInt(g.listings) : '\u2014') + (g.new_7d >= 0 ? '<div class="hi-hint" style="margin:0">' + g.new_7d + ' new / 7 d</div>' : '') + '</td>' +
            '<td><div class="hi-acts" style="flex-direction:column"><button class="minibtn" data-dkw="' + hiA(g.kw) + '" title="every listing of this keyword on the board">On the board</button><button class="minibtn" data-ddeep="' + hiA(g.kw) + '" title="research this keyword deep down: eBay, Terapeak, suppliers">Research</button></div></td></tr>';
        }).join('') + '</tbody></table></div>';
      box.innerHTML = h;
      box.querySelectorAll('[data-dkw]').forEach(function (b) {
        b.onclick = function () { HI.view = 'all'; HI.f.c = {}; HI.f.status = 'all'; HI.f.score = 0; HI.f.q = ''; HI.f.kw = b.getAttribute('data-dkw'); HI_N = 60; hiLoad(false); var ob = document.querySelector('[data-hdtab="opps"]'); if (ob) ob.click(); };
      });
      box.querySelectorAll('[data-ddeep]').forEach(function (b) { b.onclick = function () { hiResearch(b.getAttribute('data-ddeep'), b); }; });
    }
    if (!HI.demand || Date.now() - (HI.demandAt || 0) > 300000) {
      var asked = HI.demandAsk = Date.now();
      api('hiDemand', {}).then(function (r) { if (asked !== HI.demandAsk) return; HI.demand = r; HI.demandAt = Date.now(); if (HI.tab === 'fresh' && HI.freshBand === 'demand' && $('hiBody')) hiPaintFresh($('hiBody')); })
        .catch(function (e) { HI.demandAt = Date.now(); if (HI.tab === 'fresh' && HI.freshBand === 'demand' && !HI.demand) box.innerHTML = head + '<div class="hu-empty">Could not load.<span>' + esc(e.message) + '</span></div>'; });
    }
  }
  function hiPaintFresh(box) {
    HI.freshBand = HI.freshBand || 50; HI.freshN = HI.freshN || 60;
    var rowsNow = function () {
      var all = ((HI.fresh || {}).rows || []).filter(function (r) { return !hiRisk(r); });
      var rows = all.filter(function (r) { return HI.freshBand === 50 ? r.sold >= 50 : (r.sold >= 10 && r.sold < 50); });
      if (HI.freshDs) rows = rows.filter(function (r) { return r.ds && !r.ds.big; });
      if (HI.freshWin) rows = rows.filter(function (r) { return r.win && (r.win.win || r.win.rising); });
      return rows;
    };
    var bind = function () {
      box.querySelectorAll('[data-fb]').forEach(function (b) { b.onclick = function () { var v = b.getAttribute('data-fb'); HI.freshBand = v === 'demand' ? 'demand' : Number(v); HI.freshN = 60; paint(); }; });
    };
    var paint = function () {
      var all = ((HI.fresh || {}).rows || []).filter(function (r) { return !hiRisk(r); });
      var hi = all.filter(function (r) { return r.sold >= 50; }), mid = all.filter(function (r) { return r.sold >= 10 && r.sold < 50; });
      var boxes = '<span class="lab">Show</span>' + hiBoxes([[50, '50+ sold', HI.fresh ? hi.length : null], [10, '10\u201349 sold (promising)', HI.fresh ? mid.length : null], ['demand', 'Demand building', HI.demand ? (HI.demand.groups || []).length : null]], HI.freshBand, 'fb');
      if (HI.freshBand === 'demand') { hiPaintDemand(box, '<div class="hi-row">' + boxes + '</div>'); bind(); return; }
      if (!HI.fresh) { box.innerHTML = '<div class="hi-row">' + boxes + '</div><div class="spinner"></div>'; bind(); return; }
      var band = HI.freshBand === 50 ? hi : mid;
      box.innerHTML = '<div class="hi-row">' + boxes +
          '<span class="lab" style="margin-left:10px">Narrow</span><button class="hi-chip' + (HI.freshDs ? ' on' : '') + '" data-fchip="ds">Drop-ship sellers only <b>' + band.filter(function (r) { return r.ds && !r.ds.big; }).length + '</b></button>' +
          '<button class="hi-chip' + (HI.freshWin ? ' on' : '') + '" data-fchip="win">On the winning pace <b>' + band.filter(function (r) { return r.win && (r.win.win || r.win.rising); }).length + '</b></button>' +
          hiInfo('What this list is', 'UK listings first listed in the last 60 days that already sell \u2014 found by the scan of every keyword and of the drop-ship sellers\u2019 shops; sold counts read from eBay (every option added up). None of them is ours. The list\u2019s own order is most sold first; click a heading word for another.') + '</div>' +
        hiProdTable('fresh', rowsNow(), { empty: 'None in this band yet \u2014 the scanner adds new listings every hour.', limit: HI.freshN, max: 600 });
      bind();
      box.querySelectorAll('[data-fchip]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-fchip') === 'ds' ? 'freshDs' : 'freshWin'; HI[k] = !HI[k]; HI.freshN = 60; paint(); }; });
      hiProdBind(box, 'fresh', rowsNow, paint, function () { HI.freshN += 100; });
    };
    paint();
    if (!HI.fresh || Date.now() - (HI.freshAt || 0) > 120000) {
      api('hiFresh', { preset: HI.preset }).then(function (d) { HI.fresh = d; HI.freshAt = Date.now(); hiPaintTabs(); if (HI.tab === 'fresh' && HI.freshBand !== 'demand' && $('hiBody')) paint(); })
        .catch(function (e) { if (HI.tab === 'fresh' && HI.freshBand !== 'demand' && !HI.fresh) box.innerHTML = '<div class="hu-empty">Could not load.<span>' + esc(e.message) + '</span></div>'; });
    }
  }

  /* ============================== VIOLATIONS ============================== */
  /* 25 Dec 2026 (owner: "include the violation archive here and on the hunting page; make every case part of the study;
     always keep monitoring"): the same panel as on the Product Hunt Page (window.HU_PV, view-hunting.js) */
  function hiPaintViol(box) {
    var paint = function () { box.innerHTML = HI.viol ? (window.HU_PV ? window.HU_PV.html(HI.viol) : '') : '<div class="spinner"></div>'; };
    paint();
    api('policyArchive', {}).then(function (d) { HI.viol = d; hiPaintTabs(); if (HI.tab === 'viol' && $('hiBody')) paint(); })
      .catch(function (e) { if (HI.tab === 'viol' && !HI.viol) box.innerHTML = '<div class="hu-empty">Could not load.<span>' + esc(e.message) + '</span></div>'; });
  }

  /* ============================== DEEP RESEARCH ============================== */
  /* 22 Dec (owner: "a hunter gives 8–10 keywords; research each deep down; at least 10 products each, no upper limit;
     only those that sell and can grow"): each keyword is searched on eBay UK, the sold counts of its best 40 listings
     read, its Terapeak read queued, and its listings lead the AliExpress queue for 3 days. Two keywords at a time. */
  function hiDeepSave() { try { localStorage.setItem('m98m:hiDeep', JSON.stringify({ kws: HI.deepKws || [], at: Date.now() })); } catch (e) {} }
  function hiPaintDeep(box) {
    if (!HI.deepKws) { try { var sv = JSON.parse(localStorage.getItem('m98m:hiDeep') || 'null'); HI.deepKws = sv && Date.now() - sv.at < 3 * 86400000 ? sv.kws : []; } catch (e) { HI.deepKws = []; } }
    HI.deepRes = HI.deepRes || {}; HI.deepState = HI.deepState || {};
    var h = '<div class="hu-box" style="margin:0 0 12px"><div style="font-weight:800;font-size:13px;margin-bottom:6px">Deep research \u2014 type 8 to 10 keywords (one per line or comma-separated)</div>' +
      '<textarea class="hi-ta" id="hiDeepIn" placeholder="e.g.\nled rose lamp\ngalaxy projector\nbbq grill mat">' + esc((HI.deepKws || []).join('\n')) + '</textarea>' +
      '<div class="hi-row" style="margin:8px 0 0"><button class="btn-gold" id="hiDeepGo">Research all</button><button class="hi-box sm" id="hiDeepClear">Clear</button>' +
      '<span class="hi-hint" style="margin:0">Each keyword: eBay UK searched, the best 40 listings\u2019 sold counts read (about 10 s each, two at a time), its Terapeak graphs queued, and its listings\u2019 AliExpress picture searches run first. Only UK sellers; nothing we already list. Every heading sorts every keyword\u2019s table.</span></div></div><div id="hiDeepOut"></div>';
    box.innerHTML = h;
    var out = $('hiDeepOut');
    var shown = function (res) {
      /* sells and can grow: sold 3+ or a pace of 0.1+/day; when fewer than 10 do, the next best fill to 10 (faded) */
      var good = res.rows.filter(function (r) { return r.sold >= 3 || (hiPace(r) || 0) >= 0.1; });
      return { good: good, show: good.length >= 10 ? good : good.concat(res.rows.filter(function (r) { return good.indexOf(r) < 0; }).slice(0, 10 - good.length)) };
    };
    var allShown = function () { var a = []; (HI.deepKws || []).forEach(function (kw) { if (HI.deepRes[kw]) a = a.concat(shown(HI.deepRes[kw]).show); }); return a; };
    var paintOut = function () {
      if (!out || !$('hiDeepOut')) return;
      var kws = HI.deepKws || [];
      if (!kws.length) { out.innerHTML = '<div class="hi-hint">Type keywords above and press Research all.</div>'; return; }
      var first = true;
      out.innerHTML = kws.map(function (kw) {
        var st = HI.deepState[kw] || '', res = HI.deepRes[kw];
        var head = '<div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin:14px 0 4px"><h3 style="font-size:14px;margin:0">' + esc(kw) + '</h3><span class="hi-hint" style="margin:0">' +
          (st === 'run' ? 'researching on eBay\u2026' : st === 'wait' ? 'queued' : st && st.indexOf('err:') === 0 ? '<span style="color:var(--bad)">' + esc(st.slice(4)) + '</span>' : res ? hiInt(res.rows.length) + ' UK listings that sell · ' + res.rows.filter(function (r) { return r.win && r.win.win && r.ds && !r.ds.big; }).length + ' drop-ship winner(s) · researched ' + esc(hiAgo(res.at)) : '') + '</span></div>';
        if (!res) return head + (st === 'run' || st === 'wait' ? '<div class="spinner"></div>' : '');
        var s = shown(res), bar = first; first = false;
        return head + hiTpBlock(kw, res.tp, true) + hiIdeaTable(s.show, { tid: 'deep', bar: bar, limit: 250, empty: 'eBay UK shows no selling listing for this phrase \u2014 try the words a buyer types.', weak: function (r) { return s.good.indexOf(r) < 0; } });
      }).join('');
      hiBindHunt(out, paintOut, allShown, 'deep');
    };
    paintOut();
    var run = function (kws) {
      var queue = kws.filter(function (k) { return !(HI.deepRes[k] && Date.now() - HI.deepRes[k].atMs < 3600000); });
      queue.forEach(function (k) { HI.deepState[k] = 'wait'; });
      paintOut();
      var next = function () {
        var kw = queue.shift(); if (!kw) return Promise.resolve();
        HI.deepState[kw] = 'run'; paintOut();
        return api('hiResearch', { kw: kw, preset: HI.preset, deep: 1 }).then(function (r) {
          HI.deepRes[kw] = { rows: (r.board || {}).rows || [], tp: r.tp || null, at: new Date().toISOString(), atMs: Date.now() };
          HI.deepState[kw] = '';
        }).catch(function (e) { HI.deepState[kw] = 'err:' + e.message; }).then(function () { paintOut(); return next(); });
      };
      return Promise.all([next(), next()]).then(function () { hiDeepPollTp(paintOut); });
    };
    $('hiDeepGo').onclick = function () {
      var kws = hiS($('hiDeepIn').value).toLowerCase().split(/\r?\n|,|;/).map(function (s) { return s.replace(/\s+/g, ' ').trim(); }).filter(function (s) { return s.length >= 3; });
      var seen = {}; kws = kws.filter(function (k) { if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 15);
      if (!kws.length) { toast('Type at least one keyword of three letters or more.'); return; }
      HI.deepKws = kws; hiDeepSave();
      var b = $('hiDeepGo'); b.disabled = true; b.textContent = 'Researching ' + kws.length + ' keyword(s)\u2026';
      run(kws).then(function () { var b2 = $('hiDeepGo'); if (b2) { b2.disabled = false; b2.textContent = 'Research all'; } toast('Deep research done: ' + kws.length + ' keyword(s).'); });
    };
    $('hiDeepClear').onclick = function () { HI.deepKws = []; HI.deepRes = {}; HI.deepState = {}; hiDeepSave(); hiPaintDeep(box); };
    /* keywords researched in another visit: their results are fetched again (no eBay calls) */
    var missing = (HI.deepKws || []).filter(function (k) { return !HI.deepRes[k] && !HI.deepState[k]; });
    missing.forEach(function (kw) {
      HI.deepState[kw] = 'wait';
      api('hiBoard', { preset: HI.preset, kw: kw, mode: 'deep' }).then(function (b) {
        HI.deepRes[kw] = { rows: b.rows || [], tp: null, at: b.at, atMs: Date.now() - 3600000 }; HI.deepState[kw] = ''; paintOut(); hiDeepPollTp(paintOut);
      }).catch(function () { HI.deepState[kw] = ''; paintOut(); });
    });
    paintOut();
  }
  /* Terapeak reads land within minutes: ask every 20 s (up to 5 minutes) for the keywords still without one */
  function hiDeepPollTp(paint) {
    clearTimeout(HI.deepTpT);
    var tries = 0;
    var tick = function () {
      var need = (HI.deepKws || []).filter(function (k) { return HI.deepRes[k] && !(HI.deepRes[k].tp && (HI.deepRes[k].tp.r30 || HI.deepRes[k].tp.r730)); });
      if (!need.length || tries++ > 15) return;
      api('hiTpGet', { kws: need, queue: tries === 1 ? 1 : 0 }).then(function (d) {
        var got = 0; need.forEach(function (k) { if (d.tp && d.tp[k]) { HI.deepRes[k].tp = d.tp[k]; got++; } });
        if (got && HI.tab === 'deep') paint();
      }).catch(function () {}).then(function () { HI.deepTpT = setTimeout(tick, 20000); });
    };
    tick();
  }

  /* keywords handed to Deep research (a season, an event, a segment): they lead the list and the research starts */
  function hiToDeep(kws) {
    kws = (kws || []).map(function (k) { return hiS(k).toLowerCase(); }).filter(function (k) { return k.length >= 3; });
    if (!kws.length) return;
    HI.deepKws = kws.concat((HI.deepKws || []).filter(function (k) { return kws.indexOf(k) < 0; })).slice(0, 15); hiDeepSave();
    var tb = document.querySelector('[data-hdtab="deep"]'); if (tb) tb.click(); else { HI.tab = 'deep'; hiPaintBody(); }
    var go = $('hiDeepGo'); if (go) go.click();
  }

  /* ============================== SEASONS ============================== */
  /* 22 Dec (owner: "12 months, the UK calendar, its buying habits; under each season its data, related products and
     Terapeak graphs"): click a month; the "hunt now" month is two ahead (China delivery + ranking time).
     24 Dec (owner: "seasons stronger — more strength, more diversity, more range; keywords first"): a countdown to
     every UK selling date with the day a listing must be live by, more segments in every month, the season's own
     keywords scanned like any other, and the winners among each keyword's listings marked. */
  function hiPaintSeasons(box) {
    var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var paint = function (d) {
      var hm = d.hunt_now, evs = d.events || [];
      var h = '';
      if (evs.length) {
        h += '<div class="hi-row" style="margin:0 0 6px"><span class="lab">UK selling dates</span><span class="hi-hint" style="margin:0">A listing needs to be live by the “list by” day: China delivery plus the time a new listing takes to rank. Green = hunt for it now.</span></div><div class="hi-evs">' +
          evs.slice(0, 14).map(function (e, i) {
            var cls = e.stage === 'hunt now' ? 'hunt' : e.stage === 'list now' || e.stage === 'plan now' ? 'list' : e.stage === 'too late for China' ? 'late' : '';
            var bd = e.stage === 'hunt now' ? 'win' : e.stage === 'list now' || e.stage === 'plan now' ? 'rise' : e.stage === 'too late for China' ? 'big' : '';
            return '<div class="hi-ev ' + cls + '"><div class="n">' + esc(e.name) + '</div><div class="d">' + e.days_left + ' <small>days · ' + (e.about ? 'about ' : '') + esc(hiDate(e.date)) + '</small></div>' +
              '<span class="hi-bdg ' + bd + '">' + esc(e.stage) + '</span>' +
              (e.supply ? '' : '<div style="margin-top:5px">List by <b>' + esc(hiDate(e.live_by)) + '</b> ' + (e.days_to_live_by >= 0 ? '(in ' + e.days_to_live_by + ' days)' : '(' + (-e.days_to_live_by) + ' days ago)') + '</div>') +
              (e.note ? '<div class="hi-hint" style="margin:4px 0 0">' + esc(e.note) + '</div>' : '') +
              ((e.kws || []).length && !e.supply ? '<div style="margin-top:7px"><button class="hi-box sm" data-evdeep="' + i + '" title="' + hiA(e.kws.join(', ')) + '">Research its ' + e.kws.length + ' keywords</button></div>' : '') + '</div>';
          }).join('') + '</div>';
      }
      h += '<div class="hi-row"><span class="lab">Month</span>' + d.months.map(function (x) {
        return '<button class="hi-box sm' + (x.m === d.m ? ' on' : '') + '" data-sm="' + x.m + '" title="' + hiA(x.title + ': ' + x.segs.join(', ') + (x.kws ? ' — ' + x.kws + ' keywords' : '')) + '">' + M[x.m - 1] + (x.m === d.current ? ' \u00b7 now' : x.m === hm ? ' \u00b7 hunt now' : '') + '</button>';
      }).join('') + '</div>' +
        '<div class="hu-box" style="margin:0 0 10px"><div style="font-weight:800;font-size:14px">' + esc(d.title) + '</div><div class="hi-hint" style="margin:4px 0 0;color:var(--text-2)">' + esc(d.habits) + '</div>' +
        '<div class="hi-hint" style="margin:4px 0 0">Hunt a season 6\u20138 weeks before its peak: our China delivery takes 7\u201310 days and a new listing needs time to rank. ' + (d.m === hm ? '<b>This is the month to hunt for now.</b>' : 'Hunt now for <b>' + M[hm - 1] + '</b>.') +
        ' ' + d.segs.length + ' product ranges, ' + d.segs.reduce(function (a, g) { return a + g.items.length; }, 0) + ' keywords' + (d.winners ? ', <b style="color:var(--ok)">' + d.winners + ' drop-ship winner(s)</b> among their listings' : '') + '. Every keyword here is scanned on eBay like a hunter\u2019s own.</div></div>';
      d.segs.forEach(function (g, gi) {
        h += '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:16px 0 6px"><h3 style="font-size:14px;margin:0">' + esc(g.name) + '</h3><span class="hi-hint" style="margin:0">' + g.items.length + ' keywords</span><button class="hi-box sm" data-segdeep="' + gi + '" style="margin-left:auto">Deep research this range</button></div>';
        g.items.forEach(function (it) {
          h += '<div class="hi-part" style="margin:0 0 10px"><div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap"><b style="font-size:13px">' + esc(it.kw) + '</b><span class="hi-hint" style="margin:0">' +
            (it.competitors >= 0 ? hiInt(it.competitors) + ' UK listings on eBay' : 'first eBay scan within the day') + (it.new_7d > 0 ? ' · ' + it.new_7d + ' new in 7 days' : '') + (it.best >= 0 ? ' · best score ' + it.best : '') + '</span>' +
            '<button class="minibtn" data-sdeep="' + hiA(it.kw) + '" style="margin-left:auto">Deep research this</button></div>' +
            hiTpBlock(it.kw, it.tp ? Object.assign({ at: it.tp.at }, it.tp) : null, true) +
            ((it.products || []).length ? '<div style="display:flex;gap:8px;flex-wrap:wrap">' + it.products.map(function (p) {
              return '<a href="' + hiA(p.url || ('https://www.ebay.co.uk/itm/' + p.item_id)) + '" target="_blank" rel="noopener noreferrer" style="display:flex;gap:6px;align-items:center;border:1px solid ' + (p.win && !p.big ? 'var(--ok)' : 'var(--gold-line)') + ';border-radius:8px;padding:4px 8px;max-width:270px;text-decoration:none;color:var(--text)" title="' + hiA((p.seller || '') + (Number(p.seller_score) >= 0 ? ' · ' + hiInt(p.seller_score) + ' feedback' : '')) + '">' +
                (p.image ? '<img src="' + hiA(p.image) + '" alt="" loading="lazy" style="width:38px;height:38px;object-fit:contain;background:#fff;border-radius:6px">' : '') +
                '<span style="font-size:11px;line-height:1.3"><b>' + hiGbp(p.price) + ' · ' + hiInt(p.sold) + ' sold</b>' + (p.win && !p.big ? ' <span class="hi-bdg win" style="margin:0">winner</span>' : p.rising && !p.big ? ' <span class="hi-bdg rise" style="margin:0">rising</span>' : p.big ? ' <span class="hi-bdg big" style="margin:0">big seller</span>' : '') + '<br>' + esc(String(p.title || '').slice(0, 60)) + '</span></a>';
            }).join('') + '</div>' : '<div class="hi-hint" style="margin:0">UK listings that sell appear here after the keyword\u2019s first eBay scan.</div>') + '</div>';
        });
      });
      box.innerHTML = h;
      box.querySelectorAll('[data-sm]').forEach(function (b) { b.onclick = function () { HI.seasonM = Number(b.getAttribute('data-sm')); hiPaintSeasons(box); }; });
      box.querySelectorAll('[data-sdeep]').forEach(function (b) { b.onclick = function () { hiToDeep([b.getAttribute('data-sdeep')]); }; });
      box.querySelectorAll('[data-segdeep]').forEach(function (b) { b.onclick = function () { var g = d.segs[Number(b.getAttribute('data-segdeep'))]; if (g) hiToDeep(g.items.map(function (it) { return it.kw; })); }; });
      box.querySelectorAll('[data-evdeep]').forEach(function (b) { b.onclick = function () { var e = evs[Number(b.getAttribute('data-evdeep'))]; if (e) hiToDeep(e.kws); }; });
    };
    var key = HI.seasonM || 0;
    HI.seasons = HI.seasons || {};
    if (HI.seasons[key]) paint(HI.seasons[key]); else box.innerHTML = '<div class="spinner"></div>';
    api('hiSeasons', { m: key }).then(function (d) { HI.seasons[key] = d; if (HI.tab === 'seasons' && (HI.seasonM || 0) === key && $('hiBody')) paint(d); })
      .catch(function (e) { if (!HI.seasons[key]) box.innerHTML = '<div class="hu-empty">Could not load.<span>' + esc(e.message) + '</span></div>'; });
  }

  /* ============================== KEYWORDS ============================== */
  /* 24 Dec (owner: "keywords are the prime focus"): where each keyword came from (a hunter, the season calendar,
     mined from winners' titles, an approved hunt), its best score, click boxes for each kind, and every heading
     sorts the WHOLE list (not only the 100 on screen). */
  var HI_KN = 100, HI_KQ = '', HI_KT = null, HI_KF = 'all';
  var HI_KW_SRC = { hunter: 'a hunter', season: 'season calendar', mined: 'mined from winners', seed: 'approved hunts', hunt: 'approved hunts', prime: 'prime competitor' };
  function hiKwDelta(k) { return (Number(k.prev_results) >= 0 && Number(k.total_results) >= 0) ? Number(k.total_results) - Number(k.prev_results) : null; }
  var HI_KW_COLS = [
    { k: 'kw', label: 'Keyword', asc: 1, get: function (k) { return String(k.kw || '').toLowerCase(); } },
    { k: 'cat', label: 'Category', asc: 1, get: function (k) { return String(k.category || '').toLowerCase() || null; } },
    { k: 'src', label: 'From', asc: 1, get: function (k) { return HI_KW_SRC[k.source] || String(k.source || '') || null; } },
    { k: 'state', label: 'State', asc: 1, get: function (k) { return Number(k.active) ? 0 : 1; } },
    { k: 'comp', label: 'Competitors', num: 1, asc: 1, get: function (k) { return Number(k.total_results) >= 0 ? Number(k.total_results) : null; } },
    { k: 'delta', label: 'vs last scan', num: 1, get: hiKwDelta },
    { k: 'new7', label: 'New in 7 days', num: 1, get: function (k) { return Number(k.new_7d) >= 0 ? Number(k.new_7d) : null; } },
    { k: 'best', label: 'Best score', num: 1, get: function (k) { return Number(k.best) > 0 ? Number(k.best) : null; }, title: 'the best score among the listings this keyword found' },
    { k: 'scans', label: 'Scans', num: 1, get: function (k) { return Number(k.scans) || 0; } },
    { k: 'last', label: 'Last scan', get: function (k) { return k.last_scan ? Date.parse(k.last_scan) : null; }, title: 'most recent first; click again for the longest waiting' },
    { k: 'by', label: 'Added by', asc: 1, get: function (k) { return String(k.added_by || '').toLowerCase() || null; } }
  ];
  function hiPaintKeywords(box) {
    var d = HI.data, kws = d.keywords || [], mgmt = hiWideOn(), owner = hiCan(HI_OWNER);
    var h = '<div class="hu-box" style="margin:0 0 12px"><div class="k">Add keywords to scan</div>' +
      '<div class="hi-hint" style="margin:0 0 8px">One per line (or comma-separated): the 2–4 word phrase a buyer types — "milk frother", "car boot organiser". Up to 3 at a time are researched on eBay at once (about 10 s each); more join the front of the hourly queue. Keywords that produce a 50+ score are rescanned daily, the rest weekly. Each night the winners\u2019 titles are also read for the phrases buyers use, and the new ones join by themselves (“mined from winners”).</div>' +
      '<textarea class="hi-ta" id="hiKwAdd" placeholder="milk frother\ncar boot organiser\nkitchen drawer organiser"></textarea>' +
      '<div class="hi-row" style="margin-top:8px"><input class="hi-in" id="hiKwCat" placeholder="category label (optional) — kitchen, car, pet…" style="min-width:260px"><button class="btn-gold" id="hiKwGo">Add keywords</button>' +
        (owner ? '<button class="minibtn" id="hiSeed" title="every main keyword our hunters typed on an approved hunt in the last year">Seed from our approved hunts</button><button class="minibtn" id="hiScanNow">Scan now (next 20 keywords)</button><button class="minibtn" id="hiMineNow" title="read the winners\u2019 titles for new buyer phrases now (it also runs by itself every night)">Mine keywords from winners now</button>' : '') + '</div></div>';
    if (!kws.length) h += '<div class="hu-empty">No keywords yet.<span>Type the first ones above — everything else runs by itself.</span></div>';
    else {
      /* 21 Dec: 1,100+ keyword rows drawn at once froze the tab ~1 s; now a find box and 100 at a time */
      var all = kws, n = function (fn) { return all.filter(fn).length; };
      var kinds = {
        all: function () { return true; }, hunter: function (k) { return k.source === 'hunter'; }, season: function (k) { return k.source === 'season'; }, mined: function (k) { return k.source === 'mined'; },
        hot: function (k) { return Number(k.best) >= 50; }, fresh: function (k) { return !k.last_scan; }, paused: function (k) { return !Number(k.active); }
      };
      if (!kinds[HI_KF]) HI_KF = 'all';
      var kq = hiS(HI_KQ).trim().toLowerCase();
      kws = all.filter(kinds[HI_KF]);
      if (kq) kws = kws.filter(function (k) { return (String(k.kw) + ' ' + String(k.category || '')).toLowerCase().indexOf(kq) >= 0; });
      kws = hiSorted('kw', kws, HI_KW_COLS);
      var kTotal = kws.length; kws = kws.slice(0, HI_KN);
      h += '<div class="hi-row"><span class="lab">Show</span>' + hiBoxes([['all', 'All', all.length], ['hunter', 'From hunters', n(kinds.hunter)], ['season', 'Season calendar', n(kinds.season)], ['mined', 'Mined from winners', n(kinds.mined)], ['hot', 'Scoring 50+', n(kinds.hot)], ['fresh', 'Not scanned yet', n(kinds.fresh)], ['paused', 'Paused', n(kinds.paused)]], HI_KF, 'kf') + '</div>';
      h += '<div class="hi-row" style="margin:0 0 8px"><input class="hi-in" id="hiKwFind" placeholder="find a keyword among ' + hiInt(all.length) + '" value="' + hiA(HI_KQ) + '" style="min-width:280px"><span class="hi-hint" style="margin:0">' + (kq || HI_KF !== 'all' ? kTotal + ' match' : 'showing ' + kws.length + ' of ' + all.length) + ' · click any heading to sort the whole list</span></div>';
      h += '<div class="scroll"><table class="hi-tbl" style="min-width:1040px"><thead><tr>' + HI_KW_COLS.map(function (c) { return hiTh('kw', c); }).join('') + (mgmt ? '<th data-nosort="1"></th>' : '') + '</tr></thead><tbody>' +
        kws.map(function (k) {
          var delta = hiKwDelta(k);
          return '<tr' + (Number(k.active) ? '' : ' class="skip"') + '><td><b>' + esc(k.kw) + '</b></td><td>' + esc(k.category || '—') + '</td>' +
            '<td><span class="hi-bdg' + (k.source === 'mined' ? ' gold' : k.source === 'season' ? ' rise' : k.source === 'hunter' ? ' ds' : '') + '" style="margin:0">' + esc(HI_KW_SRC[k.source] || k.source || '—') + '</span></td>' +
            '<td>' + (Number(k.active) ? '<span class="hi-pill ok">scanning</span>' : '<span class="hi-pill">paused</span>') + (k.note ? '<div class="hi-gate">' + esc(k.note) + '</div>' : '') + '</td>' +
            '<td class="num">' + (Number(k.total_results) >= 0 ? hiInt(k.total_results) : '—') + '</td>' +
            '<td class="num" style="color:' + (delta > 0 ? 'var(--warn)' : delta < 0 ? 'var(--ok)' : 'var(--text-3)') + '">' + (delta == null ? '—' : (delta > 0 ? '+' : delta < 0 ? '−' : '') + hiInt(Math.abs(delta))) + '</td>' +
            '<td class="num">' + (Number(k.new_7d) >= 0 ? hiInt(k.new_7d) : '—') + '</td>' +
            '<td class="num" style="font-weight:800;color:' + (Number(k.best) >= 70 ? 'var(--ok)' : Number(k.best) >= 50 ? 'var(--gold-a)' : 'var(--text-3)') + '">' + (Number(k.best) > 0 ? k.best : '—') + '</td>' +
            '<td class="num">' + (k.scans || 0) + '</td><td>' + esc(k.last_scan ? hiAgo(k.last_scan) : 'waiting') + '</td><td style="font-size:11.5px">' + esc(String(k.added_by || '').split('@')[0] || '—') + '</td>' +
            (mgmt ? '<td><div class="hi-acts">' + (Number(k.active) ? '<button class="minibtn" data-kwset="off" data-kw="' + hiA(k.kw) + '">Pause</button>' : '<button class="minibtn" data-kwset="on" data-kw="' + hiA(k.kw) + '">Resume</button>') + '<button class="minibtn" data-kwset="rescan" data-kw="' + hiA(k.kw) + '">Rescan</button>' + (owner ? '<button class="minibtn" data-kwset="remove" data-kw="' + hiA(k.kw) + '">Remove</button>' : '') + '</div></td>' : '') + '</tr>';
        }).join('') + '</tbody></table></div>' +
        (kTotal > kws.length ? '<div style="text-align:center;margin:8px 0"><button class="hi-box" id="hiKwMore">Show 100 more \u00b7 ' + (kTotal - kws.length) + ' not shown yet</button></div>' : '');
    }
    if ((d.log || []).length) h += '<div class="hi-hint" style="margin-top:10px">Scanner log: ' + d.log.slice(0, 8).map(function (l) { return esc(hiAgo(l.at)) + ' ' + esc(l.kw || l.job) + (l.results >= 0 ? ' → ' + hiInt(l.results) + ' listings, ' + l.new_items + ' new' : '') + (l.note ? ' (' + esc(l.note) + ')' : ''); }).join(' · ') + '</div>';
    box.innerHTML = h;
    var repaint = function () { hiPaintKeywords(box); };
    hiSortBind(box, 'kw', HI_KW_COLS, function () { HI_KN = 100; repaint(); });
    box.querySelectorAll('[data-kf]').forEach(function (b) { b.onclick = function () { HI_KF = b.getAttribute('data-kf'); HI_KN = 100; repaint(); }; });
    var kf = $('hiKwFind');
    if (kf) { kf.oninput = function () { HI_KQ = kf.value; HI_KN = 100; clearTimeout(HI_KT); HI_KT = setTimeout(function () { hiPaintKeywords(box); var k2 = $('hiKwFind'); if (k2) { k2.focus(); try { k2.setSelectionRange(k2.value.length, k2.value.length); } catch (e) {} } }, 200); }; }
    var km = $('hiKwMore'); if (km) km.onclick = function () { HI_KN += 100; repaint(); };
    $('hiKwGo').onclick = function () {
      var ta = $('hiKwAdd'), cat = $('hiKwCat');
      var kws = hiS(ta.value).split(/\r?\n|,|;/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (!kws.length) { toast('Type at least one keyword.'); return; }
      this.disabled = true; var self = this;
      api('hiKeywordAdd', { kws: kws, category: hiS(cat.value) }).then(function (r) {
        /* 20 Dec: up to 3 keywords are researched on the spot (~10 s each); more go to the front of the hourly queue */
        var now = kws.length <= 3 ? kws : [];
        toast(r.added + ' keyword(s) added' + (r.already ? ', ' + r.already + ' already there' : '') + (now.length ? ' — researching on eBay now…' : ' — hunters\u2019 keywords go first: the next scans (minute 13 of each hour) take 20.'));
        self.textContent = now.length ? 'Researching…' : self.textContent;
        var chain = Promise.resolve(), done = [];
        now.forEach(function (k) { chain = chain.then(function () { return api('hiResearch', { kw: k, preset: HI.preset }).then(function (x) { done.push(x.kw + ': ' + ((x.board || {}).rows || []).length + ' listings'); }).catch(function (e) { done.push(k + ': ' + e.message); }); }); });
        return chain.then(function () {
          if (done.length) toast('Researched — ' + done.join(' · ') + '. Open Deep research to see each one.');
          HI.data = null; hiLoad(true);
        });
      }).catch(function (e) { self.disabled = false; toast('Not added: ' + e.message); });
    };
    var sd = $('hiSeed');
    if (sd) sd.onclick = function () {
      sd.disabled = true;
      api('hiRunNow', { job: 'hiSeed' }).then(function (r) { var x = r.result || {}; toast(x.added + ' keyword(s) seeded from ' + x.from_hunts + ' approved hunts' + (x.already ? ' (' + x.already + ' already there)' : '') + '.'); HI.data = null; hiLoad(true); })
        .catch(function (e) { sd.disabled = false; toast('Seeding failed: ' + e.message); });
    };
    var sn = $('hiScanNow');
    if (sn) sn.onclick = function () {
      sn.disabled = true; sn.textContent = 'Scanning…';
      api('hiRunNow', { job: 'hiScan' }).then(function (r) {
        var x = r.result || {};
        toast('Scanned ' + (x.kws || 0) + ' keyword(s): ' + (x.new_items || 0) + ' new candidates' + (x.note ? ' · ' + x.note : '') + '. Reading sold counts next…');
        return api('hiRunNow', { job: 'hiTrack' });
      }).then(function (r) { var x = (r && r.result) || {}; toast('Sold counts read for ' + (x.read || 0) + ' candidate(s)' + (x.note ? ' · ' + x.note : '')); HI.data = null; hiLoad(true); })
        .catch(function (e) { sn.disabled = false; sn.textContent = 'Scan now (next 20 keywords)'; toast('Scan failed: ' + e.message); });
    };
    var mn = $('hiMineNow');
    if (mn) mn.onclick = function () {
      mn.disabled = true;
      api('hiRunNow', { job: 'hiMineKeywords' }).then(function (r) { var x = r.result || {}; toast((x.added || 0) + ' new keyword(s) mined from ' + hiInt(x.titles || 0) + ' winning listing(s)' + (x.retired ? ' · ' + x.retired + ' that never scored switched off' : '') + (x.note ? ' · ' + x.note : '') + '.'); HI.data = null; HI_KF = 'mined'; hiLoad(true); })
        .catch(function (e) { mn.disabled = false; toast('Mining failed: ' + e.message); });
    };
    box.querySelectorAll('[data-kwset]').forEach(function (b) {
      b.onclick = function () {
        var kw = b.getAttribute('data-kw'), what = b.getAttribute('data-kwset');
        if (what === 'remove' && !confirm('Remove "' + kw + '" from the scan list? Its candidates stay on the board.')) return;
        b.disabled = true;
        api('hiKeywordSet', what === 'remove' ? { kw: kw, remove: true } : what === 'rescan' ? { kw: kw, active: true, rescan: true } : { kw: kw, active: what === 'on' }).then(function () { HI.data = null; hiLoad(true); }).catch(function (e) { b.disabled = false; toast(e.message); });
      };
    });
  }

  /* ============================== SELLERS ============================== */
  /* 24 Dec 2026 (owner: "target the drop shippers, not the huge sellers — the products they sold in the window"):
     the drop-ship-size UK sellers that hold a winner. A hunter can watch a seller (opened weekly, read first), open a
     shop at once, ignore a seller, or add one by name or shop link.
     25 Dec 2026 (owner: "they are not focused on one category, they have several hundred listings, and their delivery
     is 5-7 or 7-10 days or more — identify and lock in as many drop shippers as possible and build their details"):
     every seller carries a profile — listings, top categories, the share of listings with slow delivery — and a
     drop-ship score; a seller showing the signs on a read of their own shop is LOCKED: listed here winner or not, and
     their listings are read first. */
  function hiPaintSellers(box) {
    var paint = function () {
      var d = HI.sellers;
      if (!d) { box.innerHTML = '<div class="spinner"></div>'; return; }
      var q = hiS(HI.sellerQ).toLowerCase(), list = d.sellers.filter(function (s) { return !q || String(s.seller).toLowerCase().indexOf(q) >= 0; });
      if (HI.sellerF === 'watch') list = list.filter(function (s) { return s.status === 'watch'; });
      if (HI.sellerF === 'multi') list = list.filter(function (s) { return s.winners >= 2; });
      if (HI.sellerF === 'unopened') list = list.filter(function (s) { return !s.mined_at; });
      if (HI.sellerF === 'locked') list = list.filter(function (s) { return s.locked; });
      var typing = document.activeElement && document.activeElement.id === 'hiSelQ', t = d.tally || {}, slow = d.slow_days || 4;
      var h = '<div class="hi-row"><input class="hi-in" id="hiSelAdd" placeholder="follow a seller: their eBay name, or the link of their shop" style="min-width:260px;flex:0 1 380px"><button class="btn-gold" id="hiSelWatch">Watch and open their shop</button>' +
          hiInfo('How sellers are found and locked', 'UK sellers under ' + hiInt(d.seller_max) + ' feedback with a listing on the bar (' + d.win15 + ' sold in 15 days or ' + d.win30 + ' in 30) or rising towards it, and every locked drop shipper. A seller\u2019s profile is built from their listings: how many they list, across how many top categories, and what share promise delivery from ' + slow + ' or more working days. A seller who shows those signs on a read of their own shop is <b>locked</b>: their listings are read first, and their shop is read page by page. The engine opens ' + d.per_hour + ' shops an hour by itself; a watched seller\u2019s shop is opened every week.') + '</div>' +
        '<div class="hi-row"><span class="lab">Show</span>' + hiBoxes([['', 'All', d.sellers.length], ['locked', 'Locked drop shippers', d.sellers.filter(function (s) { return s.locked; }).length], ['multi', '2+ winners', d.sellers.filter(function (s) { return s.winners >= 2; }).length], ['watch', 'Watched', d.sellers.filter(function (s) { return s.status === 'watch'; }).length], ['unopened', 'Shop not read yet', d.sellers.filter(function (s) { return !s.mined_at; }).length]], HI.sellerF || '', 'sf') +
          '<span class="hi-hint" style="margin:0 0 0 6px">' + hiInt(t.profiled) + ' sellers profiled \u00b7 ' + hiInt(t.locked) + ' locked \u00b7 ' + hiInt(t.shops) + ' shops read</span>' +
          '<input class="hi-in" id="hiSelQ" placeholder="find a seller" value="' + hiA(HI.sellerQ || '') + '" style="margin-left:auto;min-width:160px"></div>';
      if (!list.length) h += '<div class="hu-empty">No seller here yet.<span>' + (d.sellers.length ? 'Nothing matches \u2014 clear the boxes above.' : 'Sellers appear as their winners are found; add one by name above to start at once.') + '</span></div>';
      else h += '<div class="hi-pwrap"><table class="hi-tbl hi-ftbl"><colgroup><col style="width:14%"><col style="width:7%"><col style="width:7%"><col style="width:8%"><col style="width:8%"><col style="width:8%"><col style="width:6%"><col style="width:6%"><col style="width:7%"><col style="width:9%"><col style="width:11%"><col style="width:9%"></colgroup><thead><tr><th>Seller</th><th class="num">Feedback</th><th class="num" title="how many listings their shop holds (or how many of theirs we hold)">Listings</th><th class="num" title="how many different top categories they sell in">Categories</th><th class="num" title="share of their listings that promise delivery from ' + slow + ' or more working days">Slow delivery</th><th class="num" title="how much the seller looks like a drop shipper, 0\u2013100">Drop-ship</th><th class="num">Winners</th><th class="num">Rising</th><th class="num" title="what their winning listings sold in 30 days, added up">Sold in 30 d</th><th title="when the engine last read their shop">Shop read</th><th data-nosort="1">Best products</th><th data-nosort="1"></th></tr></thead><tbody>' +
        list.slice(0, 300).map(function (s) {
          var br = s.unbranded + s.branded, mined = s.mined_at ? Math.round((Date.now() - Date.parse(s.mined_at)) / 60000) : null, nl = Math.max(Number(s.mined_n) || 0, Number(s.held) || 0);
          return '<tr><td data-v="' + hiA(String(s.seller).toLowerCase()) + '"><a class="hu-link" href="https://www.ebay.co.uk/usr/' + encodeURIComponent(s.seller) + '" target="_blank" rel="noopener noreferrer" style="font-weight:800">' + esc(s.seller) + ' \u2197</a><div>' + (s.locked ? '<span class="hi-bdg lock" title="' + hiA(s.ds_why || '') + '">Locked</span>' : '') + (s.status === 'watch' ? '<span class="hi-bdg gold">watched</span>' : '') + '</div>' + (br ? '<div class="hi-hint" style="margin:0">' + Math.round(s.unbranded / br * 100) + '% unbranded</div>' : '') + (s.note ? '<div class="hi-gate">' + esc(s.note) + '</div>' : '') + '</td>' +
            '<td class="num" data-v="' + (Number(s.fb_score) >= 0 ? s.fb_score : '') + '">' + (Number(s.fb_score) >= 0 ? hiInt(s.fb_score) : '\u2014') + (Number(s.fb_pct) >= 0 ? '<div class="hi-hint" style="margin:0">' + s.fb_pct + '%</div>' : '') + '</td>' +
            '<td class="num" data-v="' + (nl || '') + '">' + (nl ? '<b>' + hiInt(nl) + '</b>' : '\u2014') + (s.prof_src ? '<div class="hi-hint" style="margin:0">' + (s.prof_src === 'shop' ? 'their shop' : 'held by us') + '</div>' : '') + '</td>' +
            '<td class="num" data-v="' + (s.cats >= 0 ? s.cats : '') + '">' + (s.cats >= 0 ? s.cats : '\u2014') + '</td>' +
            '<td class="num" data-v="' + (s.slow_pct >= 0 ? s.slow_pct : '') + '">' + (s.slow_pct >= 0 ? s.slow_pct + '%' : '\u2014') + '</td>' +
            '<td class="num" data-v="' + (s.ds_score >= 0 ? s.ds_score : '') + '" title="' + hiA(s.ds_why || '') + '">' + (s.ds_score >= 0 ? '<b style="color:' + (s.ds_score >= 65 ? 'var(--ok)' : s.ds_score >= 45 ? 'var(--warn)' : 'var(--text)') + '">' + s.ds_score + '</b>' : '\u2014') + '</td>' +
            '<td class="num" data-v="' + s.winners + '"><b style="color:var(--ok)">' + s.winners + '</b></td><td class="num" data-v="' + s.rising + '">' + s.rising + '</td><td class="num" data-v="' + s.s30 + '"><b>' + hiInt(s.s30) + '</b></td>' +
            '<td data-v="' + (mined == null ? '' : mined) + '">' + (s.mined_at ? esc(hiAgo(s.mined_at)) + '<div class="hi-hint" style="margin:0">' + s.mined_new + ' new to us' + (s.page ? ' \u00b7 page ' + (s.page + 1) + ' next' : '') + '</div>' : '<span class="hi-hint" style="margin:0">not yet</span>') + '</td>' +
            '<td><div style="display:flex;gap:4px;flex-wrap:wrap">' + ((s.products || []).length ? s.products.slice(0, 4).map(function (p) {
              return '<a href="' + hiA(p.url || ('https://www.ebay.co.uk/itm/' + p.item_id)) + '" target="_blank" rel="noopener noreferrer" title="' + hiA(String(p.title || '') + ' \u2014 ' + hiGbp(p.price) + ' \u00b7 ' + hiInt(p.sold) + ' sold \u00b7 ' + p.s15 + ' in 15 days, ' + p.s30 + ' in 30 (' + p.basis + ')') + '" style="display:block">' +
                (p.image ? '<img src="' + hiA(p.image) + '" alt="" loading="lazy" style="width:40px;height:40px;object-fit:contain;background:#fff;border-radius:7px;border:1px solid ' + (p.win ? 'var(--ok)' : 'var(--gold-line)') + ';display:block">' : '<span class="hi-pill">' + hiGbp(p.price) + '</span>') +
                '<span style="display:block;text-align:center;font-size:9.5px;font-weight:800;color:var(--text-3)">' + hiInt(p.s30) + '/30d</span></a>';
            }).join('') : '<span class="hi-hint" style="margin:0">no listing on the bar yet</span>') + '</div></td>' +
            '<td><div class="hi-acts" style="flex-direction:column"><button class="minibtn" data-sboard="' + hiA(s.seller) + '" title="their listings on the Opportunities tab">On the board</button><button class="minibtn" data-sact="mine" data-s="' + hiA(s.seller) + '" title="reads their shop now (one eBay call)">Open shop now</button>' +
              (s.status === 'watch' ? '<button class="minibtn" data-sact="unwatch" data-s="' + hiA(s.seller) + '">Unwatch</button>' : '<button class="minibtn" data-sact="watch" data-s="' + hiA(s.seller) + '">Watch</button>') +
              '<button class="minibtn" data-sact="ignore" data-s="' + hiA(s.seller) + '" title="a big brand store or a seller not worth following: their shop is not opened again">Ignore</button></div></td></tr>';
        }).join('') + '</tbody></table></div>' + (list.length > 300 ? '<div class="hi-hint">Showing the first 300 of ' + list.length + ' \u2014 narrow with a box above.</div>' : '');
      if ((d.ignored || []).length) h += '<div class="hi-hint" style="margin-top:12px">Ignored sellers: ' + d.ignored.map(function (g) { return esc(g.seller) + ' <button class="minibtn" style="padding:1px 7px;font-size:10.5px" data-sact="back" data-s="' + hiA(g.seller) + '">bring back</button>'; }).join(' \u00b7 ') + '</div>';
      box.innerHTML = h;
      var reload = function () { HI.sellers = null; HI.sellersAt = 0; hiPaintSellers(box); };
      box.querySelectorAll('[data-sf]').forEach(function (b) { b.onclick = function () { HI.sellerF = b.getAttribute('data-sf'); paint(); }; });
      var sq = $('hiSelQ');
      if (sq) { sq.oninput = function () { HI.sellerQ = sq.value; clearTimeout(HI.sellerT); HI.sellerT = setTimeout(paint, 200); }; if (typing) { sq.focus(); try { sq.setSelectionRange(sq.value.length, sq.value.length); } catch (e) {} } }
      var sw = $('hiSelWatch');
      if (sw) sw.onclick = function () { var v = hiS($('hiSelAdd').value); if (!v) { toast('Type the seller\u2019s eBay name or paste the link of their shop.'); return; } hiSellerAct(v, 'watch', true, sw, reload); };
      box.querySelectorAll('[data-sact]').forEach(function (b) {
        b.onclick = function () {
          var what = b.getAttribute('data-sact'), name = b.getAttribute('data-s');
          if (what === 'mine') { var cur = (d.sellers.filter(function (x) { return x.seller === name; })[0] || {}).status || ''; hiSellerAct(name, cur, true, b, reload); }
          else hiSellerAct(name, what === 'watch' ? 'watch' : what === 'ignore' ? 'ignore' : '', false, b, reload);
        };
      });
      box.querySelectorAll('[data-sboard]').forEach(function (b) {
        b.onclick = function () { HI.view = 'all'; HI.f.c = {}; HI.f.status = 'all'; HI.f.score = 0; HI.f.kw = ''; HI.f.q = b.getAttribute('data-sboard'); HI_N = 60; hiLoad(false); var ob = document.querySelector('[data-hdtab="opps"]'); if (ob) ob.click(); };
      });
    };
    paint();
    if (!HI.sellers || Date.now() - (HI.sellersAt || 0) > 120000) {
      api('hiSellers', Date.now() < (HI.sellersFresh || 0) ? { fresh: 1 } : {}).then(function (d) { HI.sellers = d; HI.sellersAt = Date.now(); hiPaintTabs(); if (HI.tab === 'sellers' && $('hiBody')) paint(); })
        .catch(function (e) { if (HI.tab === 'sellers' && !HI.sellers) box.innerHTML = '<div class="hu-empty">Could not load.<span>' + esc(e.message) + '</span></div>'; });
    }
  }

  /* ============================== PROOF CHECK (management) ============================== */
  /* 25 Dec 2026 (owner: "confirm that the information presented is absolutely perfect"): the picture matches nobody
     has looked at yet — found in the first six places of AliExpress's search by picture and agreeing on the title —
     best sellers first, each with both photos side by side. One click files the look: "Same product" proves the
     supplier by eye; "Not the same" removes it for good. The checking agent works through this list several times a
     day; a person can too. */
  function hiPaintProof(box) {
    var paint = function () {
      var d = HI.proof;
      if (!d) { box.innerHTML = '<div class="spinner"></div>'; return; }
      var rows = (d.rows || []).filter(function (r) { return !r._done; });
      var h = '<div class="hi-row"><span class="hi-stat"><b>' + hiInt(rows.length) + '</b>picture matches to look at</span><span class="hi-stat ok"><b>' + hiInt(d.checked_same) + '</b>confirmed the same</span><span class="hi-stat warn"><b>' + hiInt(d.checked_diff) + '</b>not the same</span>' +
        hiInfo('What this is', 'A picture match sat in the first six places of AliExpress\u2019s search by picture and its title agrees with the eBay title. It is the likeliest supplier, but it gives no cost until someone has looked at both photos \u2014 this list is that look. <b>Same product</b> marks the supplier \u201cconfirmed by eye\u201d and the row is costed from then on. <b>Not the same</b> removes it from the listing for good. The best-selling listings come first; 60 at a time.') + '</div>';
      if (!rows.length) h += '<div class="hu-empty">Nothing waits for a look.<span>New picture matches join as the AliExpress reader works through the queue.</span></div>';
      else h += '<div class="hi-pq">' + rows.map(function (r) {
        return '<div class="hi-pqc" data-pq="' + hiA(r.item_id + '|' + r.pid) + '"><div class="ph">' +
          '<a href="' + hiA(r.ebay_url || ('https://www.ebay.co.uk/itm/' + r.item_id)) + '" target="_blank" rel="noopener noreferrer"><span class="h">eBay \u00b7 ' + hiGbp(r.price) + ' \u00b7 ' + hiInt(r.sold) + ' sold</span>' + (r.image ? '<img src="' + hiA(String(r.image).replace(/s-l\d+\./, 's-l500.')) + '" alt="" loading="lazy">' : '') + '<span class="t">' + esc(r.title) + '</span></a>' +
          '<a href="' + hiA(r.url) + '" target="_blank" rel="noopener noreferrer"><span class="h">AliExpress \u00b7 ' + hiGbp(r.price_gbp) + ' \u00b7 place ' + r.img_rank + '</span><img src="' + hiA(r.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer"><span class="t">' + esc(r.sup_title) + '</span></a></div>' +
          '<div class="hi-hint" style="margin:6px 0 0">titles agree ' + (r.sim >= 0 ? r.sim + '%' : '\u2014') + (r.pd >= 0 ? ' \u00b7 photos ' + r.pd + '% apart' : '') + ' \u00b7 ' + esc(r.seller || '') + '</div>' +
          '<div class="hi-vd"><button class="minibtn ok" data-pv="same">\u2713 Same product</button><button class="minibtn bad" data-pv="diff">\u2717 Not the same</button></div></div>';
      }).join('') + '</div>';
      box.innerHTML = h;
      box.querySelectorAll('[data-pv]').forEach(function (b) {
        b.onclick = function () {
          var card = b.closest('[data-pq]'), key = card.getAttribute('data-pq').split('|'), vd = b.getAttribute('data-pv');
          hiVerdict(key[0], key[1], vd, b, function () {
            (HI.proof.rows || []).forEach(function (r) { if (r.item_id === key[0] && String(r.pid) === key[1]) r._done = 1; });
            if (vd === 'same') HI.proof.checked_same++; else HI.proof.checked_diff++;
            HI.data = null; HI.done = null; HI.next = null; HI.win = null;          /* the lists are asked for again when next opened */
            if (HI.tab === 'proof' && $('hiBody')) paint();
          });
        };
      });
    };
    paint();
    if (!HI.proof || Date.now() - (HI.proofAt || 0) > 120000) {
      api('hiProofQueue', HI.proof ? { fresh: 1 } : {}).then(function (d) { HI.proof = d; HI.proofAt = Date.now(); if (HI.tab === 'proof' && $('hiBody')) paint(); })
        .catch(function (e) { if (HI.tab === 'proof' && !HI.proof) box.innerHTML = '<div class="hu-empty">Could not load.<span>' + esc(e.message) + '</span></div>'; });
    }
  }

  /* ============================== WATCHERS ============================== */
  function hiPaintWatch(box) {
    box.innerHTML = '<div class="hi-row"><span class="lab">Watch</span>' + hiBoxes([['stock', 'Competitor stock & pace'], ['changes', 'Search-result changes'], ['seasonal', 'Seasonal calendar'], ['bundles', 'Bundle ideas']], HI.watch, 'wk') + '</div><div id="hiWatchBody"><div class="spinner"></div></div>';
    box.querySelectorAll('[data-wk]').forEach(function (b) { b.onclick = function () { HI.watch = b.getAttribute('data-wk'); hiPaintWatch(box); }; });
    api('hiWatchers', { kind: HI.watch }).then(function (d) {
      var el = $('hiWatchBody'); if (!el) return;
      var h = '';
      var prod = function (r) { return '<div class="hi-prod">' + (r.image ? '<img src="' + hiA(r.image) + '" alt="" loading="lazy">' : '') + '<div><div class="t" style="cursor:default">' + esc(r.title || r.item_id) + '</div><div class="m">' + esc(r.kw || '') + ' · <a class="hu-link" href="' + hiA(r.url || ('https://www.ebay.co.uk/itm/' + r.item_id)) + '" target="_blank" rel="noopener noreferrer">eBay ↗</a></div></div></div>'; };
      var paceV = function (r) { return Number(r.pace != null ? r.pace : r.vel7); };
      var paceTd = function (r, strong) { return '<td class="num" data-v="' + paceV(r) + '"' + (strong ? ' style="font-weight:800;color:var(--ok)"' : '') + '>' + paceV(r).toFixed(1) + '/day' + (r.pace_src === 'since listed' ? ' <span title="sold ÷ days listed until the second read" style="color:var(--text-3);font-size:10.5px">avg</span>' : '') + '</td>'; };
      if (HI.watch === 'stock') {
        h += '<div class="hi-hint" style="margin:0 0 10px">' + esc(d.note || '') + ' Click any heading to sort.</div>';
        h += '<h3 style="font-size:13px;margin:6px 0">Competitors running low while still selling <span class="hi-pill warn">' + (d.low_stock || []).length + '</span></h3>';
        h += (d.low_stock || []).length ? '<div class="scroll"><table class="hi-tbl" style="min-width:760px"><thead><tr><th>Product</th><th class="num">Price</th><th class="num">Left</th><th class="num">Sold</th><th class="num">Pace</th></tr></thead><tbody>' + d.low_stock.map(function (r) { return '<tr><td data-v="' + hiA(String(r.title || '').toLowerCase()) + '">' + prod(r) + '</td><td class="num">' + hiGbp(r.price) + '</td><td class="num" style="color:var(--bad);font-weight:800">' + r.qty_avail + '</td><td class="num">' + hiInt(r.sold) + '</td>' + paceTd(r) + '</tr>'; }).join('') + '</tbody></table></div>' : '<div class="hi-hint">None right now.</div>';
        h += '<h3 style="font-size:13px;margin:14px 0 6px">Fastest movers (2+ a day) <span class="hi-pill ok">' + (d.fast || []).length + '</span></h3>';
        h += (d.fast || []).length ? '<div class="scroll"><table class="hi-tbl" style="min-width:760px"><thead><tr><th>Product</th><th class="num">Price</th><th class="num">Sold</th><th class="num">Pace</th><th class="num">Left</th><th>Status</th></tr></thead><tbody>' + d.fast.map(function (r) { return '<tr><td data-v="' + hiA(String(r.title || '').toLowerCase()) + '">' + prod(r) + '</td><td class="num">' + hiGbp(r.price) + '</td><td class="num">' + hiInt(r.sold) + '</td>' + paceTd(r, true) + '<td class="num">' + (r.qty_avail >= 0 ? r.qty_avail : '—') + '</td><td>' + esc(r.status || 'undecided') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="hi-hint">The tracker needs a few days of readings before a pace shows.</div>';
      } else if (HI.watch === 'changes') {
        if (!d.before) h += '<div class="hu-empty">The change tracker needs two scan days.<span>It compares each keyword\u2019s top 40 against the previous scan: who entered, who dropped out, who climbed, whose price moved.</span></div>';
        else {
          h += '<div class="hi-hint" style="margin:0 0 10px">Top-40 search positions on ' + esc(d.today) + ' against ' + esc(d.before) + '. Click any heading to sort.</div>';
          var sec = function (title, rows, cols) { return '<h3 style="font-size:13px;margin:12px 0 6px">' + title + ' <span class="hi-pill">' + rows.length + '</span></h3>' + (rows.length ? '<div class="scroll"><table class="hi-tbl" style="min-width:760px"><thead><tr>' + cols.map(function (c) { return '<th' + (c[2] ? ' class="num"' : '') + '>' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + cols.map(function (c) { return '<td' + (c[2] ? ' class="num"' : '') + (c[3] ? ' data-v="' + hiA(c[3](r)) + '"' : '') + '>' + c[1](r) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '<div class="hi-hint">None.</div>'); };
          var pv = function (r) { return String(r.title || '').toLowerCase(); };
          h += sec('Entered the top 40', d.entered || [], [['Keyword', function (r) { return esc(r.kw); }], ['Product', function (r) { return prod(r); }, 0, pv], ['Rank', function (r) { return '#' + r.rank; }, 1], ['Price', function (r) { return hiGbp(r.price); }, 1], ['Sold', function (r) { return hiInt(r.sold); }, 1]]);
          h += sec('Climbed 8+ places', d.climbed || [], [['Keyword', function (r) { return esc(r.kw); }], ['Product', function (r) { return prod(r); }, 0, pv], ['Was → now', function (r) { return '#' + r.was + ' → #' + r.rank; }, 1, function (r) { return r.was - r.rank; }], ['Price', function (r) { return hiGbp(r.price); }, 1]]);
          h += sec('Price moved 10%+', d.price_moves || [], [['Keyword', function (r) { return esc(r.kw); }], ['Product', function (r) { return prod(r); }, 0, pv], ['Was → now', function (r) { return hiGbp(r.was_price) + ' → ' + hiGbp(r.price); }, 1, function (r) { return Math.round((Number(r.price) - Number(r.was_price)) * 100) / 100; }], ['Rank', function (r) { return '#' + r.rank; }, 1]]);
          h += sec('Dropped out of the top 40', d.dropped || [], [['Keyword', function (r) { return esc(r.kw); }], ['Item', function (r) { return '<a class="hu-link" href="https://www.ebay.co.uk/itm/' + hiA(r.item_id) + '" target="_blank" rel="noopener noreferrer">' + esc(r.item_id) + '</a>'; }], ['Was rank', function (r) { return '#' + r.rank; }, 1], ['Price', function (r) { return hiGbp(r.price); }, 1]]);
        }
      } else if (HI.watch === 'seasonal') {
        h += '<div class="hi-hint" style="margin:0 0 10px">' + esc(d.note || '') + ' Click a month to bring its strongest categories up.</div>';
        var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        h += (d.categories || []).length ? '<div class="scroll"><table class="hi-tbl" style="min-width:900px"><thead><tr><th>Category</th><th class="num">Orders</th>' + M.map(function (m) { return '<th class="num">' + m + '</th>'; }).join('') + '<th>Peak</th></tr></thead><tbody>' +
          d.categories.map(function (c) { return '<tr><td><b>' + esc(c.category) + '</b>' + (c.seasonal ? ' <span class="hi-pill warn">seasonal</span>' : '') + '</td><td class="num">' + hiInt(c.total) + '</td>' + c.share.map(function (s) { var a = Math.min(1, s / 25); return '<td class="num" data-v="' + s + '"><span class="hi-heat" style="background:rgba(233,169,60,' + (0.08 + a * 0.6).toFixed(2) + ')">' + s + '%</span></td>'; }).join('') + '<td data-v="' + c.peak_month + '">' + M[c.peak_month - 1] + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="hi-hint">No categorised orders yet.</div>';
      } else if (HI.watch === 'bundles') {
        h += '<div class="hi-hint" style="margin:0 0 10px">' + esc(d.note || '') + '</div>';
        h += (d.pairs || []).length ? '<div class="scroll"><table class="hi-tbl" style="min-width:760px"><thead><tr><th>Bought together</th><th>and</th><th class="num">Buyers</th><th>Account</th></tr></thead><tbody>' + d.pairs.map(function (p) { return '<tr><td>' + esc(p.a_title || p.a_item) + '<div class="hi-hint" style="margin:0">' + esc(p.a_item) + '</div></td><td>' + esc(p.b_title || p.b_item) + '<div class="hi-hint" style="margin:0">' + esc(p.b_item) + '</div></td><td class="num"><b>' + p.n + '</b></td><td>' + esc(p.account || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="hi-hint">No repeated pairs yet.</div>';
      }
      el.innerHTML = h;
    }).catch(function (e) { var el = $('hiWatchBody'); if (el) el.innerHTML = '<div class="hi-hint">Could not load: ' + esc(e.message) + '</div>'; });
  }

  /* ============================== OUTCOMES & KPIs ============================== */
  function hiPaintOutcomes(box) {
    box.innerHTML = '<div id="hiKpiBox"><div class="spinner"></div></div><div id="hiOcBox"></div>';
    /* 28 Dec 2026, night: the Google side (huntDesk) answers a hunter with their own line only. For a hunter with the wide
       view the team's waiting, sent-back and rejected counts come from the Engine's own copy of the Hunting sheet (hiTeamDesk) */
    var wideHunter = !hiCan(HI_MGMT) && !!HI.wide;
    Promise.all([api('hiKpis', {}), api('huntDesk', {}).catch(function () { return null; }), wideHunter ? api('hiTeamDesk', {}).catch(function () { return null; }) : null]).then(function (res) {
      var k = res[0] || {}, desk = res[1] || {};
      if (res[2] && (res[2].hunters || []).length) { desk = { hunters: res[2].hunters }; }
      var el = $('hiKpiBox'); if (!el) return;
      var f = k.fleet || {}, t = k.targets || {};
      var me = hiS(STATE.user && STATE.user.email).toLowerCase();
      var mine = hiRole() === 'Product Hunter' ? ((k.hunters || []).filter(function (h) { return hiS(h.hunter).toLowerCase() === me; })[0] || null) : null;
      var tile = function (label, val, target, sub, good) { return '<div class="hi-tile ' + (good == null ? '' : good ? 'ok' : 'warn') + '"><span class="k">' + label + '</span><b>' + val + '<span style="font-size:12px;color:var(--text-3)"> / ' + target + '</span></b><span class="s">' + sub + '</span></div>'; };
      var hunted = mine ? mine.hunted : f.hunts_per_hunter, appr = mine ? mine.approval_rate : f.approval_rate, mins = mine ? mine.avg_min : f.avg_min, oc = mine ? mine.outcome_rate : f.outcome_rate, ocn = mine ? mine.outcome_n : f.outcome_n;
      var h = '<div class="hi-hint" style="margin:0 0 4px">' + (mine ? 'Your' : 'The hunters\u2019') + ' four KPIs, ' + esc(k.month || '') + (mine ? ' \u2014 fleet average beside each' : ' \u2014 fleet line, then every hunter below') + '.</div><div class="hi-tiles">' +
        tile(mine ? 'Your hunts this month' : 'Hunts per hunter', hunted || 0, t.hunts_per_hunter + '/mo', mine ? 'fleet average ' + (f.hunts_per_hunter || 0) : (f.hunted || 0) + ' hunts by ' + (f.hunters || 0) + ' hunter(s) this month', (hunted || 0) >= t.hunts_per_hunter) +
        tile('Approval rate', appr == null ? '\u2014' : appr + '%', t.approval_rate + '%', 'approved of decided, this month' + (mine && f.approval_rate != null ? ' \u00b7 fleet ' + f.approval_rate + '%' : ''), appr == null ? null : appr >= t.approval_rate) +
        tile('Minutes per hunt', mins == null ? '\u2014' : mins, '\u2264 ' + t.minutes_per_hunt, (mine ? '' : (f.time_n || 0) + ' timed hunts \u00b7 ') + 'form opened \u2192 submitted, last 30 days', mins == null ? null : mins <= t.minutes_per_hunt) +
        tile('Outcome rate', oc == null ? '\u2014' : oc + '%', t.outcome_rate + '%', (ocn || 0) + ' hunted listings live 30+ days \u00b7 ' + esc(k.definition || 'selling 3+ in the first 30 days'), oc == null ? null : oc >= t.outcome_rate) + '</div>';
      /* one hunter table: the desk's month figures and the KPI columns side by side, joined on the hunter's address */
      var rows = {}, order = [];
      var row = function (em) { var key = hiS(em).toLowerCase(); if (!rows[key]) { rows[key] = { hunter: hiS(em) }; order.push(key); } return rows[key]; };
      (desk.hunters || []).forEach(function (p) { var r = row(p.hunter); r.hunted_month = p.hunted_month; r.approved_month = p.approved_month; r.pending = p.pending; r.revision = p.revision; r.rejected_30d = p.rejected_30d; r.my = p.my; });
      (k.hunters || []).forEach(function (p) { var r = row(p.hunter); r.kpi = p; });
      var n = function (v) { return v == null ? '\u2014' : v; };
      if (order.length) h += '<div class="scroll"><table class="hi-tbl" style="min-width:980px"><thead><tr><th>Hunter</th><th class="num">Hunted \u00b7 month</th><th class="num">Approved \u00b7 month</th><th class="num">Pending</th><th class="num">In revision</th><th class="num">Rejected \u00b7 30 d</th><th class="num">Approval</th><th class="num">Min / hunt</th><th class="num">Outcome rate</th></tr></thead><tbody>' +
        order.map(function (key) {
          var r = rows[key], p = r.kpi || {};
          return '<tr' + (r.my || key === me ? ' style="background:var(--blue-soft)"' : '') + '><td><b>' + esc(r.hunter.split('@')[0]) + '</b></td>' +
            '<td class="num">' + n(r.hunted_month != null ? r.hunted_month : p.hunted) + '</td><td class="num" style="color:var(--ok)">' + n(r.approved_month != null ? r.approved_month : p.approved) + '</td>' +
            '<td class="num">' + n(r.pending) + '</td><td class="num"' + (r.revision ? ' style="color:var(--warn);font-weight:800"' : '') + '>' + n(r.revision) + '</td>' +
            '<td class="num"' + (r.rejected_30d ? ' style="color:var(--bad)"' : '') + '>' + n(r.rejected_30d) + '</td>' +
            '<td class="num">' + (p.approval_rate == null ? '\u2014' : p.approval_rate + '%') + '</td><td class="num">' + (p.avg_min == null ? '\u2014' : p.avg_min) + '</td>' +
            '<td class="num">' + (p.outcome_rate == null ? '\u2014' : p.outcome_rate + '% of ' + p.outcome_n) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      el.innerHTML = h;
    }).catch(function (e) { var el = $('hiKpiBox'); if (el) el.innerHTML = '<div class="hi-hint">KPIs could not load: ' + esc(e.message) + '</div>'; });
    api('hiOutcomeBoard', {}).then(function (d) {
      var el = $('hiOcBox'); if (!el) return;
      var h = '<h3 style="font-size:13px;margin:14px 0 6px">Category success rate <span class="hi-hint" style="display:inline;margin:0">' + esc(d.definition || '') + (d.computed_at ? ' · computed ' + esc(hiAgo(d.computed_at)) : '') + '</span></h3>';
      h += (d.categories || []).length ? '<div class="scroll"><table class="hi-tbl" style="min-width:700px"><thead><tr><th>Category</th><th class="num">Hunted listings</th><th class="num">Succeeded</th><th class="num">Rate</th><th class="num">Orders in 30 d</th><th class="num">Revenue 90 d</th></tr></thead><tbody>' + d.categories.map(function (c) { return '<tr><td><b>' + esc(c.category) + '</b></td><td class="num">' + c.listed + '</td><td class="num">' + c.success + '</td><td class="num" style="font-weight:800;color:' + (c.rate >= 25 ? 'var(--ok)' : 'var(--warn)') + '">' + c.rate + '%</td><td class="num">' + c.d30 + '</td><td class="num">' + hiGbp(c.rev90) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="hi-hint">The outcome loop runs nightly at 02:xx UK; nothing computed yet' + (hiCan(HI_OWNER) ? ' — <button class="minibtn" id="hiOcRun">compute now</button>' : '') + '.</div>';
      if ((d.rows || []).length) h += '<h3 style="font-size:13px;margin:14px 0 6px">Hunted listings, newest first <span class="hi-hint" style="display:inline;margin:0">click any heading to sort</span></h3><div class="scroll"><table class="hi-tbl" style="min-width:900px"><thead><tr><th>Listing</th><th>Account</th><th>Hunter</th><th>Live since</th><th class="num">7 d</th><th class="num">30 d</th><th class="num">60 d</th><th class="num">90 d</th><th class="num">Revenue 90 d</th></tr></thead><tbody>' + d.rows.slice(0, 150).map(function (r) { return '<tr><td data-v="' + hiA(String(r.title || r.item_id).toLowerCase()) + '"><a class="hu-link" href="https://www.ebay.co.uk/itm/' + hiA(r.item_id) + '" target="_blank" rel="noopener noreferrer">' + esc(r.title || r.item_id) + '</a><div class="hi-hint" style="margin:0">' + esc(r.hunt_id) + ' · ' + esc(r.category || '') + '</div></td><td>' + esc(r.account) + '</td><td>' + esc(String(r.hunter_email || '').split('@')[0]) + '</td><td data-v="' + hiA(String(r.listed_at || '').slice(0, 10)) + '">' + esc(String(r.listed_at || '').slice(0, 10)) + ' (' + r.age_days + ' d)</td><td class="num">' + r.d7 + '</td><td class="num" style="font-weight:800;color:' + (r.d30 >= 3 ? 'var(--ok)' : r.age_days < 30 ? 'var(--text-3)' : 'var(--bad)') + '">' + r.d30 + '</td><td class="num">' + r.d60 + '</td><td class="num">' + r.d90 + '</td><td class="num">' + hiGbp(r.rev90) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      el.innerHTML = h;
      var b = $('hiOcRun'); if (b) b.onclick = function () { b.disabled = true; api('hiRunNow', { job: 'hiOutcomes' }).then(function () { hiPaintOutcomes(box); }).catch(function (e) { b.disabled = false; toast(e.message); }); };
    }).catch(function (e) { var el = $('hiOcBox'); if (el) el.innerHTML = '<div class="hi-hint">Outcomes could not load: ' + esc(e.message) + '</div>'; });
  }

  /* ============================== CRITERIA & WEIGHTS (Management) ============================== */
  function hiWideLoad() {
    api('hiWideGet', {}).then(function (d) { hiWidePaint(d.hunters || []); }).catch(function (e) { var el = $('hiWideBoxes'); if (el) el.innerHTML = '<span class="hi-hint" style="margin:0">Could not load: ' + esc(e.message) + '</span>'; });
  }
  function hiWidePaint(list) {
    var el = $('hiWideBoxes'); if (!el) return;
    el.innerHTML = list.length ? list.map(function (u) { return '<button type="button" class="hi-box' + (u.on ? ' on' : '') + '" data-wide="' + hiA(u.email) + '" data-name="' + hiA(u.name) + '" data-on="' + (u.on ? 1 : 0) + '">' + esc(u.name) + (u.on ? ' \u00b7 on' : '') + '</button>'; }).join('') : '<span class="hi-hint" style="margin:0">No Product Hunter on the staff list.</span>';
    el.querySelectorAll('[data-wide]').forEach(function (b) {
      b.onclick = function () {
        var on = b.getAttribute('data-on') === '1' ? 0 : 1, name = b.getAttribute('data-name'); b.disabled = true;
        api('hiWideSet', { email: b.getAttribute('data-wide'), on: on }).then(function () { toast(on ? 'The wide view is on for ' + name + ', from their next look at the page' : 'The wide view is off for ' + name); hiWideLoad(); }).catch(function (e) { b.disabled = false; toast(e.message); });
      };
    });
  }
  function hiPaintRules(box) {
    var d = HI.data, rules = d.rules || {}, b = d.brief || {};
    var fields = [['price_min', 'Price min £'], ['price_max', 'Price max £'], ['sweet_lo', 'Sweet spot from £'], ['sweet_hi', 'Sweet spot to £'], ['competitors_max', 'Competitors max'], ['vel_target', 'Target pace (sold/day)'], ['min_profit', 'Profit bar £ (actual profit)'], ['idea_profit', 'Idea from £ (actual profit, with demand)'], ['price_up_min', 'Our price: their price + £ (from)'], ['price_up_max', 'Our price: their price + £ (to)'], ['ad_cost', 'Click cost £/order (CPC, ex VAT)'], ['general_rate', 'General promoted rate %'], ['seller_fb_min', 'Competitor feedback min %'], ['str_min', 'Sell-through min % (Strict)'], ['suppliers_min', 'Suppliers at 4.3+ needed'], ['seller_score_max', 'Big seller above (feedback count)']];
    var weights = [['demand', 'Demand'], ['margin', 'Margin'], ['competition', 'Competition'], ['price', 'Price band'], ['trend', 'Trend'], ['supplier', 'Supplier confidence'], ['risk', 'Risk']];
    var h = '<div class="hi-hint" style="margin:0 0 10px">The two presets every score is computed on. Weights are relative (they are normalised to 100); the thresholds are the gates that raise a flag. <b>Fees and profit are the company calculator\u2019s</b> (Tools → Order earning calculator): the category\u2019s banded final value fee, the per-order fee, 0.35% regulatory, 20% VAT on all of it, and then VAT due to HMRC, to the calculator\u2019s last line: the ACTUAL profit. It is worked twice \u2014 CPC (the click cost per order × 1.2, no promoted fee) and General (the promoted rate, no click cost) \u2014 and the better of the two is the row\u2019s profit. From the Idea figure up to the bar a product with proven demand is shown as an Idea. There is no fee setting here. ' +
      'The sales bar (' + (b.win15 || 30) + ' sold in 15 days or ' + (b.win30 || 60) + ' in 30) is the owner\u2019s own. “Big seller above” is the feedback count over which a seller is not treated as a drop shipper (General\u2019s figure is used everywhere).</div>';
    ['general', 'strict'].forEach(function (p) {
      var r = rules[p] || {};
      h += '<div class="hu-box" style="margin:0 0 12px"><div class="k">' + esc(r.label || p) + ' criteria' + (r.updated_at ? ' · last saved ' + esc(hiAgo(r.updated_at)) + ' by ' + esc(String(r.updated_by || '').split('@')[0]) : ' · defaults') + '</div>' +
        '<div class="hi-hint" style="margin:0 0 8px">' + esc(r.note || '') + '</div><div class="hi-rules">' +
        fields.map(function (f) { return '<div><label>' + f[1] + '</label><input class="hi-in" type="number" step="any" data-rule="' + p + '" data-k="' + f[0] + '" value="' + hiA(r[f[0]] == null ? '' : r[f[0]]) + '"></div>'; }).join('') + '</div>' +
        '<div class="k" style="margin-top:10px">Weights</div><div class="hi-rules">' + weights.map(function (w) { return '<div><label>' + w[1] + '</label><input class="hi-in" type="number" step="1" min="0" max="50" data-rule="' + p + '" data-w="' + w[0] + '" value="' + hiA(r.weights ? r.weights[w[0]] : '') + '"></div>'; }).join('') + '</div>' +
        '<div class="hi-row" style="margin-top:10px"><button class="btn-gold" data-save="' + p + '">Save ' + esc(r.label || p) + '</button><button class="minibtn" data-reset="' + p + '">Back to defaults</button></div></div>';
    });
    /* 28 Dec 2026, evening: the wide view, one click box per hunter (the Engine keeps the names, hiWideSet) */
    h += '<div class="hu-box" style="margin:0 0 12px"><div class="k">The wide view for a hunter</div><div class="hi-hint" style="margin:0 0 8px">A Product Hunter switched on here sees the Hunting page as the Team Lead does: the Proof check tab, every hunter\u2019s line in Outcomes & KPIs, and the keyword Pause / Activate buttons. The fee lines, these Criteria and the Engine\u2019s speed boxes stay with Management and the Ops Head.</div><div class="hi-row" id="hiWideBoxes"><span class="hi-hint" style="margin:0">Loading\u2026</span></div></div>';
    box.innerHTML = h;
    hiWideLoad();
    box.querySelectorAll('[data-save]').forEach(function (b2) {
      b2.onclick = function () {
        var p = b2.getAttribute('data-save'), o = { weights: {} };
        box.querySelectorAll('input[data-rule="' + p + '"]').forEach(function (i) { if (i.getAttribute('data-k')) o[i.getAttribute('data-k')] = i.value; else o.weights[i.getAttribute('data-w')] = i.value; });
        b2.disabled = true;
        api('hiRulesSave', { preset: p, rules: o }).then(function () { toast('Saved — every score now follows the new ' + p + ' criteria.'); HI.data = null; HI.done = null; HI.next = null; HI.win = null; HI.fresh = null; HI.sellers = null; hiLoad(true); }).catch(function (e) { b2.disabled = false; toast('Not saved: ' + e.message); });
      };
    });
    box.querySelectorAll('[data-reset]').forEach(function (b2) {
      b2.onclick = function () { var p = b2.getAttribute('data-reset'); b2.disabled = true; api('hiRulesSave', { preset: p, reset: true }).then(function () { toast('Defaults restored.'); HI.data = null; HI.done = null; HI.next = null; HI.win = null; HI.fresh = null; HI.sellers = null; hiLoad(true); }).catch(function (e) { b2.disabled = false; toast(e.message); }); };
    });
  }
})();

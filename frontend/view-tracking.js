/* view-tracking.js — Orders · Tracking (owner, 2–4 Dec 2026).
 *
 * "Build a Tracking page: the day's orders, how many left China, arrived in the UK, are with the
 * national courier, the local courier, out for delivery, delivered, refused — each and every detail
 * in boxes. Days as 13 days … 1 day (1 day = today's orders, 13 days = the orders placed thirteen days
 * ago), rolling forward each midnight; spans of 15, 20, 25, 30 days and a custom span; the account-by-
 * account table with the days above it; the books are the basis — every order and its tracking is in
 * each account's order processing book; no 'late', no 'any issue' — say where the parcel is on its day."
 *
 * 4 Dec (owner): "press a day and under it show me everything — the delivered with all their trackings,
 * the ones in the UK, in China, customs stuck, each under its own heading, collective and account by
 * account. A yellow row (or, since 16 Dec 2026, an orange one the Engine accepted) in the book is a cancelled order: take it out. The day's total must be absolute:
 * tally it with eBay through the API. Delivered is what YOU confirm from the tracking, not what the sheet
 * says. Add a 20:00 read. Make it presentable — charts, like the overview pages."
 *
 * The page is the team's ORDER CHECK SHEET done by the engine. The books' day tabs (Pakistan-clock
 * days) are mirrored into the engine every 15 minutes (row colours included); the engine reads the
 * global tracking for every number five times a day until the parcel is delivered; this page counts
 * what it found, by order day and by account, and tallies the book against eBay's own order list.
 *
 * Everything is a box the reader presses. Nothing is listed until a box is pressed; pressing a lit box
 * puts the list away. Every figure comes from one engine answer (trackingBoard); nothing is added up
 * in this file except the delivery curve, which is drawn from the delivered list the engine sends.
 *
 * 5 Dec (owner): "every number in the boxes and tables must be clickable and open exactly its orders, in place";
 * "on what basis do you speculate a parcel will miss? explain each reason on the page itself"; "the title is
 * eBay Live Tracking"; "update every hour"; "the numbers must be exactly right — a self-check with every refresh".
 * So: numBtn() wraps every figure, openDrill() lists its orders right under the card it sits in; the deadline card
 * is followed by the rules and the measured evidence behind each will-miss reason; an audit card at the top shows
 * the engine's reconciliation (every check, its figures, ok / warn / bad) — see ttAudit / ttEvidence in the engine. */
(function () {
  'use strict';
  var TK_ROLES = ['Order Processor', 'Management', 'Ops Head', 'Team Lead', 'Customer Service', 'CS', 'Admin'];   // 7 Dec (owner): the CS department (role 'CS') reads this page
  var TK = { win: 'd14', from: '', to: '', account: '', box: '', day: '', data: null, busy: false, err: '', open: {}, timer: null, acctDay: ['', ''], grp: {}, lists: {}, loading: {}, cum: 0, cumAcct: '', jday: '', jrows: {}, jbusy: '', iss: '', drill: null, auditOpen: false };
  function q(id) { return document.getElementById(id); }
  function n0(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function cnt(v) { return String(n0(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function pct(a, b) { return b ? Math.round(n0(a) / n0(b) * 100) + '%' : '—'; }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function niceDay(ymd) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || '')); return m ? (Number(m[3]) + ' ' + MON[Number(m[2]) - 1]) : String(ymd || ''); }
  function dowOf(ymd) { var d = new Date(ymd + 'T12:00:00Z'); return isNaN(d) ? '' : DOW[d.getUTCDay()]; }
  function shiftDay(ymd, n) { var d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function daysBetween(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000); }
  /* the owner's day numbering: 1 day = today's orders, 2 days = yesterday's, 13 days = thirteen days back */
  function dayNo(ymd, today) { return daysBetween(ymd, today) + 1; }
  function dayTitle(ymd, today) { var n = dayNo(ymd, today); return n < 1 ? 'tonight' : n === 1 ? '1 day' : n + ' days'; }
  function niceAt(iso) {
    if (!iso) return '';
    var d = new Date(iso); if (isNaN(d)) return String(iso).slice(0, 16);
    try {
      var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d), g = {};
      p.forEach(function (x) { g[x.type] = x.value; });
      return g.day + ' ' + g.month + ' ' + g.hour + ':' + g.minute;
    } catch (e) { return d.toISOString().slice(0, 16).replace('T', ' '); }
  }
  /* the UK calendar day of an instant, for "delivered on day N" */
  function ukYmd(iso) {
    if (!iso) return '';
    try {
      var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(iso)), g = {};
      p.forEach(function (x) { g[x.type] = x.value; });
      return g.year + '-' + g.month + '-' + g.day;
    } catch (e) { return String(iso).slice(0, 10); }
  }
  function ago(iso) { if (!iso) return 'never'; var m = Math.round((Date.now() - Date.parse(iso)) / 60000); if (!isFinite(m)) return ''; if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; var h = Math.floor(m / 60); if (h < 48) return h + ' h ' + (m % 60) + ' min ago'; return Math.floor(h / 24) + ' days ago'; }
  function ukHM(iso) { try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso)); } catch (e) { return ''; } }

  /* the colours of the places, one set for the tiles, the bars, the pills and the legend */
  var C = { delivered: 'var(--ok,#4fbf6a)', uk: '#5b9cf6', flying: '#b48cff', china: '#f1c54a', none: '#7c8694', cancelled: '#4a5059', alert: 'var(--warn,#e0a800)', bad: 'var(--bad,#e5533d)' };

  VIEW_CSS.push(
    '.tk-fcard>summary{list-style:none;cursor:pointer;flex-wrap:nowrap!important;align-items:center!important}.tk-fcard>summary::-webkit-details-marker{display:none}.tk-fcard:not([open])>summary{border-bottom:0}.tk-fcard>summary .hint{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1;font-weight:500}.tk-fcard>summary .tk-car::before{content:"▸";color:var(--text-2)}.tk-fcard[open]>summary .tk-car::before{content:"▾"}.tk-fcard>summary #tkListHd{display:flex;gap:10px;align-items:center;min-width:0;overflow:hidden;white-space:nowrap}' +
    '.tk-about{position:relative}.tk-about>summary{list-style:none;cursor:pointer;font-size:11.5px;font-weight:700;color:var(--text-2);border:1px solid var(--gold-line);border-radius:999px;padding:3px 10px;white-space:nowrap}.tk-about>summary::-webkit-details-marker{display:none}.tk-about[open]>summary{color:var(--gold,#d4a94a)}.tk-aboutp{position:absolute;left:0;top:calc(100% + 6px);z-index:60;width:min(520px,80vw);padding:10px 12px;background:#14171d;border:1px solid var(--gold-line);border-radius:10px;font-size:12.5px;line-height:1.55;color:var(--text-2);box-shadow:0 8px 24px rgba(0,0,0,.45)}' +
    '.hgroup .fold-bar.tk-hbar{margin:0;gap:6px}.hgroup .tk-hbar .fold-box{padding:5px 12px;font-size:12px}' +
    '.tk-jfold>summary{cursor:pointer;list-style:none;display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;font-size:12.5px;padding:2px 0 8px}.tk-jfold>summary::-webkit-details-marker{display:none}.tk-jfold .tk-car{color:var(--text-2);width:10px}.tk-jfold .tk-jt{font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:11.5px;color:var(--text-2)}' +
    '.tk-jfold .tk-jsum{color:var(--text-2)}.tk-jfold .tk-jsum b{color:var(--text-1)}.tk-jfold .tk-jsum i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px}.tk-jfold .tk-jsum small{opacity:.75}.tk-jfold .tk-foldh{margin-left:auto;color:var(--gold,#d4a94a);font-size:11.5px}.tk-jfold[open]>summary{margin-bottom:6px}' +
    '.tk-winrow{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin:0 0 10px}.tk-winrow>.tk-chips{flex:0 1 auto;margin:0;gap:4px}.tk-winrow .tk-chip{padding:4px 8px;font-size:11px;white-space:nowrap}.tk-winrow .tk-chip .k{margin-left:4px}.tk-winrow>.tk-lbl{font-size:11px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.04em}.tk-rowsep{width:1px;height:22px;background:var(--gold-line,#3a3326);margin:0 4px}.tk-freshbox{font-size:12px;color:var(--text-2);position:relative;z-index:60}.tk-vclock .tk-fresh{width:min(420px,86vw);line-height:1.7}' +
    '.tk-fold{position:relative;font-size:12px;color:var(--text-2)}.tk-fold>summary{cursor:pointer;list-style:none;display:inline-flex;gap:4px;align-items:center;padding:3px 10px;border:1px solid var(--gold-line,#3a3326);border-radius:999px}.tk-fold>summary::-webkit-details-marker{display:none}.tk-fold>summary b{color:var(--text-1)}.tk-fold .tk-foldh{color:var(--gold,#d4a94a);margin-left:6px}.tk-fold>summary .tk-dot{width:8px;height:8px;border-radius:50%;background:var(--ok,#5cb85c);display:inline-block}.tk-fold>summary .tk-dot.warn{background:var(--warn,#e0a800)}.tk-fold>summary .tk-dot.bad{background:var(--bad,#d9534f)}.tk-fold .tk-fresh{position:absolute;right:0;top:calc(100% + 6px);z-index:40;width:min(760px,86vw);margin:0;padding:10px 12px;background:#14171d;border:1px solid var(--gold-line,#3a3326);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.45)}' +
    '.tk-fresh{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:12px;color:var(--text-2);margin:0 0 12px}.tk-fresh b{color:var(--text-1)}.tk-fresh .tk-dot{width:8px;height:8px;border-radius:50%;background:var(--ok,#5cb85c);display:inline-block;margin-right:4px}.tk-fresh .tk-dot.warn{background:var(--warn,#e0a800)}.tk-fresh .tk-dot.bad{background:var(--bad,#d9534f)}',
    '.tk-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px}.tk-chip{border:1px solid var(--gold-line);background:var(--panel);color:var(--text-2);border-radius:99px;padding:5px 12px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer}.tk-chip.on{border-color:var(--gold-a);color:var(--gold-a);background:rgba(212,175,55,.08)}.tk-chip .k{opacity:.7;font-weight:700;margin-left:4px}',
    '.tk-chips input[type=date]{background:var(--panel);border:1px solid var(--gold-line);color:var(--text-1);border-radius:8px;padding:4px 8px;font:inherit;font-size:12px}.tk-chips .tk-lbl{font-size:11px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.04em;margin-right:2px}',
    '.tk-sec{font-size:11px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.06em;margin:14px 0 8px}.tk-note{font-size:12px;color:var(--text-2);line-height:1.5;margin:-4px 0 10px}.tk-note b{color:var(--text-1)}',
    '.tk-daybar{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:6px;margin:0 0 6px}.tk-daybar.sm{grid-template-columns:repeat(auto-fill,minmax(92px,1fr))}',
    '.tk-day{border:1px solid var(--gold-line);background:var(--panel);border-radius:10px;padding:8px 9px;cursor:pointer;text-align:left;font:inherit;color:inherit;transition:border-color .15s;position:relative}.tk-day:hover{border-color:var(--gold-a)}.tk-day.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset;background:rgba(212,175,55,.08)}',
    '.tk-day .n{font-size:13px;font-weight:900;color:var(--text-1);letter-spacing:-.01em}.tk-day .d{font-size:10.5px;color:var(--text-3);font-weight:700;margin-top:1px}.tk-day .o{font-size:17px;font-weight:900;color:var(--text-1);margin-top:4px}.tk-day .o small{font-size:10px;font-weight:700;color:var(--text-3);margin-left:4px}.tk-day .m{font-size:10px;color:var(--text-3);line-height:1.35;margin-top:3px}.tk-day .m b{color:var(--text-2)}.tk-day .m .i{color:var(--warn,#e0a800);font-weight:800}.tk-day .m .ok{color:var(--ok,#4fbf6a);font-weight:800}.tk-day.zero{opacity:.55}.tk-day .tag{display:inline-block;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--gold-a);margin-top:2px}',
    '.tk-day .mini{display:flex;height:4px;border-radius:2px;overflow:hidden;margin-top:6px;background:rgba(255,255,255,.06)}.tk-day .mini i{display:block;height:100%}',
    '.tk-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-bottom:6px}',
    '.tk-tile{border:1px solid var(--gold-line);background:var(--panel);border-radius:12px;padding:10px 12px;cursor:pointer;text-align:left;font:inherit;color:inherit;position:relative;transition:border-color .15s}.tk-tile:hover{border-color:var(--gold-a)}.tk-tile.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}',
    '.tk-tile .t{font-size:10.5px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.04em;line-height:1.2}.tk-tile .v{font-size:22px;font-weight:900;color:var(--text-1);margin:4px 0 2px;letter-spacing:-.02em}.tk-tile .s{font-size:10.5px;color:var(--text-3);line-height:1.3}',
    '.tk-tile.bad .v{color:var(--bad,#e5533d)}.tk-tile.bad{border-color:rgba(229,83,61,.45)}.tk-tile.warn .v{color:var(--warn,#e0a800)}.tk-tile.warn{border-color:rgba(224,168,0,.4)}.tk-tile.ok .v{color:var(--ok,#4fbf6a)}.tk-tile.zero .v{color:var(--text-3)}.tk-tile.zero{opacity:.75}',
    '.tk-table{width:100%;border-collapse:collapse;font-size:12px}.tk-table th{font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--text-3);font-weight:800;text-align:right;padding:6px 8px;border-bottom:1px solid var(--gold-line);white-space:nowrap}.tk-table th:first-child,.tk-table td:first-child{text-align:left}.tk-table td{padding:7px 8px;border-bottom:1px solid rgba(255,255,255,.05);text-align:right;white-space:nowrap}.tk-table tr.tk-row{cursor:pointer}.tk-table tr.tk-row:hover td{background:rgba(212,175,55,.06)}.tk-table tr.on td{background:rgba(212,175,55,.12)}.tk-table tr.tot td{font-weight:800;border-top:2px solid var(--gold-line)}.tk-table td.bad{color:var(--bad,#e5533d);font-weight:800}.tk-table td.warn{color:var(--warn,#e0a800);font-weight:800}.tk-table td.ok{color:var(--ok,#4fbf6a);font-weight:800}.tk-table td.dim{color:var(--text-3)}.tk-table td.hi,.tk-table th.hi{background:rgba(212,175,55,.08);color:var(--gold-a)}.tk-table th.grp{text-align:center;color:var(--gold-a);border-bottom:1px solid var(--gold-line)}',
    '.tk-wrap{overflow:auto}',
    '.tk-list{display:flex;flex-direction:column;gap:8px}.tk-o{border:1px solid var(--gold-line);background:var(--panel);border-radius:12px;padding:10px 12px}.tk-o.bad{border-color:rgba(229,83,61,.5)}.tk-o.warn{border-color:rgba(224,168,0,.45)}.tk-o.ok{border-color:rgba(79,191,106,.35)}',
    '.tk-o .tk-h{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;font-size:12px}.tk-o .tk-h b{font-size:12.5px;color:var(--text-1)}.tk-o .tk-h .mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11.5px;color:var(--text-2)}.tk-o .tk-h .dim{color:var(--text-3)}.tk-o .tk-h a{color:var(--gold-a);text-decoration:none;font-weight:800;font-size:11.5px}.tk-o .tk-h a:hover{text-decoration:underline}',
    '.tk-pill{display:inline-block;border-radius:99px;padding:2px 9px;font-size:10.5px;font-weight:800;border:1px solid var(--gold-line);color:var(--text-2)}.tk-pill.st{border-color:rgba(138,180,255,.5);color:#9fc1ff}.tk-pill.ok{border-color:rgba(79,191,106,.5);color:#6fd98a}.tk-pill.bad{border-color:rgba(229,83,61,.55);color:#ff8a76}.tk-pill.warn{border-color:rgba(224,168,0,.55);color:#f1c54a}.tk-pill.sh{border-color:rgba(212,175,55,.5);color:var(--gold-a)}.tk-pill.x{border-color:rgba(255,255,255,.18);color:var(--text-3);text-decoration:line-through}',
    '.tk-o .tk-s{font-size:12px;color:var(--text-2);margin-top:5px;line-height:1.45}',
    '.tk-o .tk-ev{margin-top:6px;border-top:1px dashed var(--gold-line);padding-top:6px;display:none}.tk-o.open .tk-ev{display:block}.tk-ev table{font-size:11.5px;border-collapse:collapse}.tk-ev td{padding:2px 10px 2px 0;vertical-align:top;color:var(--text-2)}.tk-ev td:first-child{white-space:nowrap;color:var(--text-3)}.tk-ev td.mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:10.5px;color:var(--text-3)}',
    '.tk-o .tk-tog{background:none;border:0;color:var(--gold-a);font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;padding:0;margin-left:auto}',
    '.tk-help{margin:-2px 0 10px;font-size:12px;color:var(--text-2);line-height:1.5}.tk-help summary{cursor:pointer;font-weight:700;color:var(--text-1);list-style:none;display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid var(--gold-line);border-radius:999px;background:var(--panel)}.tk-help summary::-webkit-details-marker{display:none}.tk-help summary::before{content:"?";display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;background:var(--gold-soft);color:var(--gold-a);font-size:11px;font-weight:900}.tk-help[open] summary{border-radius:12px 12px 0 0}.tk-help .bx{border:1px solid var(--gold-line);border-top:0;border-radius:0 12px 12px 12px;background:var(--panel);padding:10px 12px;overflow-x:auto}.tk-help table{width:100%;min-width:760px;border-collapse:collapse;font-size:12px}.tk-help th{text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:var(--text-3);padding:4px 8px 4px 0;border-bottom:1px solid var(--gold-line)}.tk-help td{padding:6px 8px 6px 0;border-bottom:1px solid var(--gold-line);vertical-align:top}.tk-help td:first-child{white-space:normal;min-width:120px;font-weight:700;color:var(--text-1)}.tk-help i{color:var(--text-3)}.tk-help .grp{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:var(--gold-a);padding:10px 0 2px}.tk-why{font-size:12px;line-height:1.5;margin-top:4px;padding:6px 8px;border-radius:8px;background:rgba(224,168,0,.08);border:1px solid rgba(224,168,0,.3)}.tk-why.bad{background:rgba(229,83,61,.08);border-color:rgba(229,83,61,.35)}.tk-why b{color:var(--text-1)}',
    '.tk-help.sh summary::before{content:"≠"}',
    '.tk-rules{font-size:12px;color:var(--text-2);line-height:1.5}.tk-rules b{color:var(--text-1)}.tk-rules .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:4px 16px;margin-top:6px}',
    '.tk-empty{font-size:12.5px;color:var(--text-3);padding:14px 4px}.tk-err{border:1px solid rgba(229,83,61,.5);border-radius:10px;padding:10px 12px;font-size:12.5px;color:var(--text-2);margin-bottom:10px}',
    /* the day panel: opens under the day strip when a day is pressed */
    '.tk-panel{border:1px solid var(--gold-a);border-radius:14px;background:linear-gradient(180deg,rgba(212,175,55,.07),rgba(212,175,55,.02));padding:14px 14px 10px;margin:4px 0 12px}.tk-panel .ph{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline}.tk-panel .ph h3{margin:0;font-size:17px;font-weight:900;color:var(--text-1)}.tk-panel .ph .d{font-size:12px;color:var(--text-3);font-weight:700}.tk-panel .ph .x{margin-left:auto;background:none;border:1px solid var(--gold-line);color:var(--text-2);border-radius:99px;padding:4px 10px;font:inherit;font-size:11px;font-weight:800;cursor:pointer}',
    '.tk-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px;margin:10px 0}.tk-kpi{border:1px solid var(--gold-line);border-radius:10px;padding:8px 10px;background:var(--panel)}.tk-kpi .v{font-size:20px;font-weight:900;color:var(--text-1);letter-spacing:-.02em;line-height:1.1}.tk-kpi .t{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--text-3);margin-top:3px}.tk-kpi .s{font-size:10.5px;color:var(--text-3);margin-top:2px}.tk-kpi.ok .v{color:var(--ok,#4fbf6a)}.tk-kpi.warn .v{color:var(--warn,#e0a800)}.tk-kpi.bad .v{color:var(--bad,#e5533d)}.tk-kpi.dim .v{color:var(--text-3)}',
    '.tk-stack{display:flex;height:14px;border-radius:7px;overflow:hidden;background:rgba(255,255,255,.06);margin:4px 0 6px}.tk-stack i{display:block;height:100%;min-width:0}.tk-legend{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11px;color:var(--text-2);margin:0 0 8px}.tk-legend i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px;vertical-align:-1px}.tk-legend b{color:var(--text-1)}',
    '.tk-split{display:grid;grid-template-columns:1.4fr 1fr;gap:12px;margin:6px 0 10px}@media(max-width:900px){.tk-split{grid-template-columns:1fr}}.tk-cbox{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel);padding:10px 12px}.tk-cbox .ct{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--text-3);margin-bottom:6px}.tk-cbox svg{width:100%;height:auto;display:block}.tk-cbox .axis{font-size:9.5px;fill:#66707c}.tk-cbox .gridln{stroke:rgba(255,255,255,.08);stroke-width:1}',
    '.tk-grps{display:flex;flex-direction:column;gap:6px;margin-top:8px}.tk-grp{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel);overflow:hidden}.tk-grp .gh{display:flex;align-items:center;gap:10px;padding:9px 12px;cursor:pointer;font:inherit;color:inherit;background:none;border:0;width:100%;text-align:left}.tk-grp .gh:hover{background:rgba(212,175,55,.05)}.tk-grp .gh .sw{width:10px;height:10px;border-radius:3px;flex:none}.tk-grp .gh .gl{font-size:12.5px;font-weight:800;color:var(--text-1)}.tk-grp .gh .gs{font-size:11px;color:var(--text-3)}.tk-grp .gh .gn{margin-left:auto;font-size:15px;font-weight:900;color:var(--text-1);font-variant-numeric:tabular-nums}.tk-grp .gh .gp{font-size:10.5px;color:var(--text-3);font-weight:700;min-width:34px;text-align:right}.tk-grp .gh .car{color:var(--text-3);font-size:11px;transition:transform .15s}.tk-grp.open .gh .car{transform:rotate(90deg)}.tk-grp.zero{opacity:.55}.tk-grp.zero .gh{cursor:default}',
    '.tk-grp .gb{display:none;border-top:1px solid var(--gold-line);padding:6px 10px 10px}.tk-grp.open .gb{display:block}.tk-grp .gsub{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--gold-a);margin:8px 0 4px}',
    '.tk-at{width:100%;border-collapse:collapse;font-size:11.5px}.tk-at th{font-size:9.5px;text-transform:uppercase;letter-spacing:.05em;color:var(--text-3);font-weight:800;text-align:right;padding:3px 6px;border-bottom:1px solid var(--gold-line);white-space:nowrap}.tk-at th:first-child,.tk-at td:first-child{text-align:left}.tk-at td{padding:5px 6px;border-bottom:1px solid rgba(255,255,255,.05);text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.tk-at td b{color:var(--text-1)}.tk-at td.dim{color:var(--text-3)}.tk-at tr.tot td{font-weight:800;border-top:2px solid var(--gold-line)}.tk-at .bar{display:inline-block;width:64px;height:7px;border-radius:4px;background:rgba(255,255,255,.07);vertical-align:middle;margin-right:6px;overflow:hidden}.tk-at .bar i{display:block;height:100%;background:var(--ok,#4fbf6a)}.tk-at td.ok{color:var(--ok,#4fbf6a)}.tk-at td.mute{color:var(--text-3)}.tk-sp tr.sp-row td{border-left:3px solid transparent}.tk-sp tr.sp-row.red>td:first-child{border-left-color:var(--bad,#e5533d)}.tk-sp tr.sp-row.amber>td:first-child{border-left-color:var(--warn,#e0a800)}.tk-sp tr.sp-row.green>td:first-child{border-left-color:var(--ok,#4fbf6a)}.tk-sp tr.sp-row.green td{background:rgba(79,191,106,.07)}.tk-sp tr.sp-row.red td{background:rgba(229,83,61,.05)}.tk-sp tr.sp-row:hover td{filter:brightness(1.08)}.tk-sp tr.sp-row.on td{background:rgba(241,197,74,.08)}.sp-lk{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}.sp-lk a{color:inherit;text-decoration:none;border-bottom:1px dotted var(--text-3)}.sp-lk .hint{font-size:10px}.tk-fast tr.tk-frow:hover td{background:rgba(255,255,255,.03)}.tk-fast tr.tk-frow.on td{background:rgba(241,197,74,.08)}.tk-fdet>td{padding:10px 8px 14px;text-align:left}.tk-flegs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:8px}.tk-fleg{border:1px solid var(--gold-line);border-radius:10px;padding:7px 10px}.tk-fleg .l{font-size:9px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--text-3)}.tk-fleg .v{font-size:15px;font-weight:900;margin-top:2px}.tk-fleg .s{font-size:10.5px;color:var(--text-3);margin-top:1px}.tk-at td.warn{color:var(--warn,#e0a800);font-weight:800}.tk-at td.bad{color:var(--bad,#e5533d);font-weight:800}.tk-at tr.pick{cursor:pointer}.tk-at tr.pick:hover td{background:rgba(212,175,55,.06)}.tk-at tr.on td{background:rgba(212,175,55,.12)}',
    '.tk-cum .tk-chip.n{min-width:60px;text-align:center}.tk-cum .tk-chip.n .k{display:block;margin:0;font-size:10px}.tk-cum .pick{font-size:12.5px;color:var(--text-3);padding:16px 4px}',
    '.tk-journey{display:flex;flex-direction:column;gap:3px;margin:0 0 10px}.tk-j{display:grid;grid-template-columns:150px 1fr 110px;gap:10px;align-items:center;border:1px solid transparent;border-radius:9px;padding:4px 8px;cursor:pointer;background:none;font:inherit;color:inherit;text-align:left;width:100%}.tk-j:hover{border-color:var(--gold-line);background:rgba(212,175,55,.04)}.tk-j.on{border-color:var(--gold-a);background:rgba(212,175,55,.08)}.tk-j .jl{font-size:12px;font-weight:800;color:var(--text-1);line-height:1.15}.tk-j .jl small{display:block;font-size:10px;font-weight:700;color:var(--text-3);margin-top:1px}.tk-j .jb{height:18px;border-radius:5px;background:rgba(255,255,255,.05);overflow:hidden;position:relative}.tk-j .jb i{display:block;height:100%;border-radius:5px;min-width:0;transition:width .25s}.tk-j .jn{font-size:13px;font-weight:900;color:var(--text-1);text-align:right;font-variant-numeric:tabular-nums}.tk-j .jn small{font-size:10.5px;font-weight:700;color:var(--text-3);margin-left:6px}.tk-j.zero .jl,.tk-j.zero .jn{color:var(--text-3)}.tk-j.zero .jl small{color:var(--text-3);opacity:.7}.tk-jg{font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);padding:6px 8px 1px;display:flex;align-items:center;gap:8px}.tk-jg::after{content:"";flex:1;height:1px;background:var(--gold-line)}.tk-jg i{width:8px;height:8px;border-radius:2px;display:inline-block}',
    '.tk-iss{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:2px 0 8px;padding:8px 10px;border-radius:10px;border:1px solid var(--gold-line);background:var(--panel)}.tk-iss .lbl{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--text-3);margin-right:4px}.tk-iss.calm{border-style:dashed}.tk-iss .calm-t{font-size:12px;color:var(--text-2)}.tk-iss .calm-t b{color:var(--ok,#4fbf6a)}.tk-ib{border:1px solid rgba(224,168,0,.45);background:rgba(224,168,0,.08);border-radius:9px;padding:5px 10px;font:inherit;color:inherit;cursor:pointer;text-align:left;display:flex;align-items:baseline;gap:8px}.tk-ib.bad{border-color:rgba(229,83,61,.5);background:rgba(229,83,61,.08)}.tk-ib.info{border-color:var(--gold-line);background:transparent;cursor:default}.tk-ib.on{box-shadow:0 0 0 1px var(--gold-a) inset;border-color:var(--gold-a)}.tk-ib .n{font-size:15px;font-weight:900;color:var(--warn,#e0a800)}.tk-ib.bad .n{color:var(--bad,#e5533d)}.tk-ib.info .n{color:var(--text-1)}.tk-ib .t{font-size:12px;font-weight:800;color:var(--text-1)}.tk-ib .d{font-size:10.5px;color:var(--text-3)}',
    '.tk-jpick{margin-left:auto;display:flex;align-items:center;gap:8px;font-size:12px;font-weight:800;color:var(--text-2)}.tk-jpick .jl{color:var(--gold-a);text-transform:uppercase;letter-spacing:.05em;font-size:10.5px}.tk-jpick input[type=date]{border:1px solid var(--gold-line-hi);border-radius:8px;background:var(--panel-2);color:var(--text-1);padding:5px 9px;font:inherit;font-size:12.5px;font-weight:800;color-scheme:dark}.tk-jpick input[type=date]:focus{border-color:var(--gold-a);outline:none}.tk-jx{border:1px solid var(--gold-line-hi);border-radius:8px;background:transparent;color:var(--text-2);padding:5px 10px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer}.tk-jx:hover{border-color:var(--gold-a);color:var(--text-1)}' +
    '.tk-jsum{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline;font-size:12.5px;color:var(--text-2);margin:0 0 8px}.tk-jsum b{color:var(--text-1);font-size:14px}.tk-jsum .ok{color:var(--ok,#4fbf6a)}.tk-jsum .warn{color:var(--warn,#e0a800)}.tk-jsum .bad{color:var(--bad,#e5533d)}.tk-jsum .hint{margin-left:auto}' +
    '.tk-isspanel{border:1px solid var(--gold-a);border-radius:10px;padding:10px 12px;margin:0 0 10px;background:rgba(212,175,55,.04)}.tk-isspanel .ih{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:baseline;margin-bottom:6px;font-size:12.5px;color:var(--text-2)}.tk-isspanel .ih b{color:var(--text-1);font-size:14px}.tk-isspanel .ih .x{margin-left:auto;border:1px solid var(--gold-line-hi);border-radius:8px;background:transparent;color:var(--text-2);padding:4px 10px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer}.tk-isspanel .ih .x:hover{border-color:var(--gold-a);color:var(--text-1)}' +
    '.tk-dl{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media(max-width:980px){.tk-dl{grid-template-columns:1fr}}.tk-dlc{border:1px solid var(--gold-line);border-radius:12px;padding:10px 12px;background:var(--panel)}.tk-dlc.today{border-color:var(--gold-a)}.tk-dlc .h{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:baseline;margin-bottom:8px}.tk-dlc .h b{font-size:15px;color:var(--text-1)}.tk-dlc .h .w{font-size:12px;color:var(--text-2)}.tk-dlc .h .w i{font-style:normal;font-weight:800;color:var(--text-1)}.tk-dlc .h .w .bad{color:var(--bad,#e5533d);font-weight:800}.tk-dlc .h .w .ok{color:var(--ok,#4fbf6a);font-weight:800}' +
    '.tk-dla{display:grid;grid-template-columns:150px 1fr 56px 110px;gap:10px;align-items:center;border:1px solid transparent;border-radius:9px;padding:5px 8px;cursor:pointer;background:none;font:inherit;color:inherit;text-align:left;width:100%}.tk-dla:hover{border-color:var(--gold-line);background:rgba(212,175,55,.04)}.tk-dla.on{border-color:var(--gold-a)}.tk-dla .nm{font-size:12.5px;font-weight:800;color:var(--text-1)}.tk-dla .nm small{display:block;font-size:10.5px;font-weight:700;color:var(--text-3)}.tk-dla .bar{height:14px;border-radius:5px;background:rgba(255,255,255,.05);overflow:hidden;display:flex}.tk-dla .bar i{display:block;height:100%}.tk-dla .pc{font-size:13px;font-weight:900;text-align:right;color:var(--ok,#4fbf6a);font-variant-numeric:tabular-nums}.tk-dla .pc.low{color:var(--warn,#e0a800)}.tk-dla .st{font-size:11px;font-weight:800;color:var(--text-2);text-align:right;line-height:1.3}.tk-dla .st .bad{color:var(--bad,#e5533d)}.tk-dla .st .dim{color:var(--text-3);font-weight:700}' +
    /* 5 Dec: every figure is a button — a dotted underline says so; the pressed one is ringed in gold */
    '.tk-n{background:none;border:0;padding:0 3px;margin:0 -1px;font:inherit;font-weight:inherit;color:inherit;cursor:pointer;border-radius:4px;border-bottom:1px dotted currentColor;line-height:inherit}.tk-n:hover{background:rgba(212,175,55,.14)}.tk-n.on{box-shadow:0 0 0 1px var(--gold-a) inset;background:rgba(212,175,55,.12);border-bottom-color:transparent}.tk-n.z{cursor:default;border-bottom:0;opacity:.75}.tk-n.z:hover{background:none}.tk-kpi.tk-n{display:block;width:100%;text-align:left;padding:8px 10px;margin:0;border-bottom:0;border:1px solid var(--gold-line)}.tk-kpi.tk-n:hover{border-color:var(--gold-a)}.tk-kpi.tk-n.on{border-color:var(--gold-a)}' +
    '.tk-drill{margin:6px 0 10px}.tk-drill .tk-isspanel{margin:0}' +
    '.tk-audit{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel);padding:8px 12px;margin:0 0 12px}.tk-audit.ok{border-color:rgba(79,191,106,.45)}.tk-audit.warn{border-color:rgba(224,168,0,.5)}.tk-audit.bad{border-color:rgba(229,83,61,.6)}.tk-audit .ah{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:12.5px;color:var(--text-2);cursor:pointer}.tk-audit .ah b{color:var(--text-1)}.tk-audit .pill{display:inline-flex;align-items:center;gap:6px;border-radius:99px;padding:3px 10px;font-size:11.5px;font-weight:800;border:1px solid var(--gold-line)}.tk-audit .pill.ok{color:var(--ok,#4fbf6a);border-color:rgba(79,191,106,.5)}.tk-audit .pill.warn{color:var(--warn,#e0a800);border-color:rgba(224,168,0,.55)}.tk-audit .pill.bad{color:var(--bad,#e5533d);border-color:rgba(229,83,61,.6)}.tk-audit .ah .car{margin-left:auto;color:var(--text-3);font-size:11px}' +
    '.tk-audit table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}.tk-audit td{padding:5px 8px 5px 0;border-top:1px solid rgba(255,255,255,.05);vertical-align:top;color:var(--text-2)}.tk-audit td.k{white-space:nowrap;font-weight:800;color:var(--text-1)}.tk-audit td.v{white-space:nowrap;font-variant-numeric:tabular-nums}.tk-audit td.d{color:var(--text-3);font-size:11.5px}.tk-audit .dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px;vertical-align:-1px;background:var(--ok,#4fbf6a)}.tk-audit .dot.warn{background:var(--warn,#e0a800)}.tk-audit .dot.bad{background:var(--bad,#e5533d)}.tk-audit .showb{border:1px solid var(--gold-line);border-radius:7px;background:transparent;color:var(--gold-a);padding:2px 8px;font:inherit;font-size:11px;font-weight:800;cursor:pointer}' +
    '.tk-why{}.tk-w10{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin:8px 0}.tk-w10 .r{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel);padding:10px 12px;font-size:12px;color:var(--text-2);line-height:1.5}.tk-w10 .r.bad{border-color:rgba(229,83,61,.45)}.tk-w10 .r.warn{border-color:rgba(224,168,0,.45)}.tk-w10 .r .t{display:flex;align-items:baseline;gap:10px;margin-bottom:4px}.tk-w10 .r .t b{font-size:13px;color:var(--text-1)}.tk-w10 .r .t .n{margin-left:auto;font-size:20px;font-weight:900;color:var(--bad,#e5533d)}.tk-w10 .r.warn .t .n{color:var(--warn,#e0a800)}.tk-w10 .r .ev{margin-top:6px;padding-top:6px;border-top:1px dashed var(--gold-line);color:var(--text-3);font-size:11.5px}.tk-w10 .r .ev b{color:var(--text-1)}.tk-w10 .r .ru{color:var(--text-2)}.tk-w10 .r .ru b{color:var(--text-1)}' +
    '.tk-mbar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:4px 0 8px;padding:8px 10px;border:1px solid var(--gold-line);border-radius:10px;background:rgba(212,175,55,.05);font-size:12px}.tk-mbar label{display:inline-flex;align-items:center;gap:5px;cursor:pointer;color:var(--text-2);font-weight:700}.tk-mbar .mn{color:var(--text-3);font-weight:700}.tk-mbar .mn b{color:var(--gold-a)}.tk-mopt{border:1px solid var(--gold-line);background:transparent;color:var(--text-2);border-radius:8px;padding:4px 10px;font-size:11.5px;font-weight:800;cursor:pointer}.tk-mopt.on{background:var(--gold-a);color:#111;border-color:var(--gold-a)}.tk-mopt.empty{opacity:.45}.tk-msend{border:0;background:#2f6fde;color:#fff;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:800;cursor:pointer}.tk-msend:disabled{opacity:.5;cursor:default}.tk-medit{color:var(--gold-a);font-weight:700;cursor:pointer;text-decoration:underline;font-size:11.5px;background:none;border:0}.tk-mck{width:15px;height:15px;cursor:pointer;accent-color:#2f6fde}.tk-mconf{flex-basis:100%;margin-top:4px;padding:8px 10px;border-radius:8px;border:1px solid rgba(47,111,222,.55);background:rgba(47,111,222,.08);color:var(--text-2);font-size:12px;line-height:1.5}.tk-mconf pre{white-space:pre-wrap;font-family:inherit;margin:6px 0;padding:8px;border-radius:6px;background:rgba(0,0,0,.25);color:var(--text-1)}.tk-mconf .row{display:flex;gap:8px;margin-top:6px;flex-wrap:wrap}.tk-mconf .bad{color:#ff8a76}.tk-mconf .ok{color:#6fd98a}.tk-tpls{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}.tk-tpl{border:1px solid var(--gold-line);border-radius:10px;padding:10px}.tk-tpl input{width:100%;box-sizing:border-box;margin-bottom:6px;background:rgba(0,0,0,.2);border:1px solid var(--gold-line);color:var(--text-1);border-radius:6px;padding:5px 8px;font-weight:800}.tk-tpl textarea{width:100%;box-sizing:border-box;min-height:150px;background:rgba(0,0,0,.2);border:1px solid var(--gold-line);color:var(--text-1);border-radius:6px;padding:8px;font:inherit;font-size:12.5px;line-height:1.45;resize:vertical}.tk-tpl .k{font-size:10.5px;color:var(--text-3);font-weight:800;text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px}.tk-cl{font-size:10.5px;color:var(--text-3);margin-left:4px;font-weight:700}.tk-cl a{color:var(--text-3)!important;font-weight:700}.tk-hint2{display:block;color:#9fc1ff;font-size:11px;margin-top:2px}',
    '.tk-rows{width:100%;border-collapse:collapse;font-size:12px}.tk-rows th{text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.04em;color:var(--text-3);padding:4px 8px 4px 0;border-bottom:1px solid var(--gold-line);white-space:nowrap}.tk-rows td{padding:5px 8px 5px 0;border-bottom:1px solid rgba(255,255,255,.05);vertical-align:top}.tk-rows td.mono,.tk-rows a.mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11.5px}.tk-rows a{color:var(--gold-a);text-decoration:none;font-weight:700}.tk-rows a:hover{text-decoration:underline}.tk-rows td.w{white-space:nowrap}.tk-rows td.dim{color:var(--text-3)}.tk-rows .ti{color:var(--text-3);font-size:11px;display:block;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tk-rows .sc{color:var(--text-2);font-size:11.5px}.tk-rows .sc small{color:var(--text-3)}',
    /* 9 Dec (owner): copy lines under the tracking link, the four scan replies under each row, the 1-4 pick beside the tick */
    '.tk-cp{display:flex;align-items:center;gap:5px;font-size:10.5px;color:var(--text-3);margin-top:3px;white-space:nowrap}.tk-cp code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px;color:var(--text-1);user-select:all}.tk-cp .dim{color:var(--text-3)}.tk-cpb{border:1px solid var(--gold-line);background:transparent;color:var(--gold-a);border-radius:5px;padding:0 6px;font-size:10px;font-weight:800;cursor:pointer;line-height:16px}.tk-cpb:hover{border-color:var(--gold-a)}.tk-cpb.ok{color:#6fd98a;border-color:rgba(79,191,106,.5)}' +
    '.tk-rows tr.tk-rx td{padding:0 0 10px 0;border-bottom:1px solid rgba(255,255,255,.09)}.tk-rxk{font-size:10.5px;color:var(--text-3);margin:0 0 4px}.tk-rxk b{color:var(--text-1)}.tk-rxw{display:grid;grid-template-columns:repeat(4,minmax(210px,1fr));gap:6px}@media(max-width:1200px){.tk-rxw{grid-template-columns:repeat(2,minmax(210px,1fr))}}' +
    '.tk-rxo{border:1px solid var(--gold-line);border-radius:8px;padding:6px 8px;background:rgba(0,0,0,.14)}.tk-rxo.on{border-color:#2f6fde;box-shadow:0 0 0 1px #2f6fde inset;background:rgba(47,111,222,.10)}.tk-rxo .h{font-size:10.5px;font-weight:800;color:var(--gold-a);margin-bottom:3px;cursor:pointer}.tk-rxo .h:hover{text-decoration:underline}.tk-rxo.on .h{color:#8fb4ff}.tk-rxo .x{white-space:pre-wrap;font-size:11.5px;line-height:1.42;color:var(--text-2);max-height:10.5em;overflow:auto}.tk-o .tk-rxc{margin-top:8px}' +
    '.tk-rxo .hr{display:flex;align-items:flex-start;justify-content:space-between;gap:6px}.tk-rxt{display:inline-flex;gap:3px;flex:none}.tk-rxt button{border:1px solid var(--gold-line);background:transparent;color:var(--gold-a);border-radius:5px;padding:0 6px;font-size:10px;font-weight:800;cursor:pointer;line-height:16px}.tk-rxt button:hover{border-color:var(--gold-a)}.tk-rxt button.sv{background:#2f6fde;border-color:#2f6fde;color:#fff}.tk-rxs{font-size:10px;color:#6fd98a;margin:0 0 3px}.tk-rxs.dim{color:var(--text-3)}.tk-rxo.ed{border-color:#e0b252}.tk-rxta{width:100%;box-sizing:border-box;min-height:13em;resize:vertical;font:11.5px/1.42 inherit;font-family:inherit;color:var(--text-1);background:rgba(0,0,0,.3);border:1px solid var(--gold-line);border-radius:6px;padding:6px}' +
    '.tk-pk{display:inline-flex;gap:2px;margin-left:5px;vertical-align:middle}.tk-pk button{width:19px;height:19px;border:1px solid var(--gold-line);background:transparent;color:var(--text-2);border-radius:4px;font-size:10.5px;font-weight:800;cursor:pointer;padding:0;line-height:17px}.tk-pk button:hover{border-color:#2f6fde}.tk-pk button.on{background:#2f6fde;border-color:#2f6fde;color:#fff}'
  );

  var WINS = [['d14', '14 days'], ['d15', '15 days'], ['d20', '20 days'], ['d25', '25 days'], ['d30', '30 days'], ['custom', 'Custom']];
  var STAGE_TILES = [
    ['orders', 'Orders', 'the day’s orders in the books (cancelled rows taken out)', ''],
    ['no_tracking', 'No tracking in the book yet', 'the order’s row has no tracking number yet (the books fill it within 48 hours)', 'warn'],
    ['no_scan', 'Not scanned yet', 'number on the row, no scan recorded by the global tracking yet', ''],
    ['in_china', 'In China', 'scanned, not yet left the departure country', ''],
    ['left_china', 'Left China', 'in the air or at sea, not yet arrived in the UK', ''],
    ['arrived_uk', 'Arrived in UK', 'arrived, in import customs or waiting for the courier scan', ''],
    ['customs_cleared', 'Cleared customs', 'departed from customs, not yet with a courier', ''],
    ['national', 'National courier', 'received by the delivery company (Evri, Yodel, InPost, DHL…)', ''],
    ['local', 'Local courier', 'at the local delivery depot or parcel shop', ''],
    ['out_for_delivery', 'Out for delivery', 'with the driver today', ''],
    ['delivered', 'Delivered', 'the courier’s scan says delivered, signed for or collected', 'ok']
  ];
  /* what the courier itself reports on its latest scan (plus three clocks: customs stuck, no movement, possibly lost) */
  var FLAG_TILES = [
    ['attempt_failed', 'Delivery failed', 'the courier tried: not at home, no access, could not deliver', 'warn'],
    ['address', 'Address problem', 'the courier reports a wrong, incomplete or queried address', 'warn'],
    ['refused', 'Refused', 'the buyer refused the parcel at the door', 'bad'],
    ['returned', 'Returned', 'the parcel is going back to the sender', 'bad'],
    ['awaiting_collection', 'Awaiting collection', 'left at a parcel shop or locker, waiting for the buyer', 'warn'],
    ['delayed', 'Delayed', 'the courier reports a delay or a redirect', 'warn'],
    ['customs_hold', 'Held at customs', 'customs inspection, duty to pay or a query', 'bad'],
    ['customs_stuck', 'Customs stuck', 'import clearance started and not finished for 3 days', 'bad'],
    ['no_move', 'No movement', 'no new scan for 5 days', 'warn'],
    ['lost', 'Possibly lost', 'no scan for 15 days and not delivered', 'bad'],
    ['exception', 'Exception', 'the courier reports abnormal, damaged, lost or cancelled', 'bad']
  ];
  /* the owner's "will not clear in the 10 days" box: three reasons, one count */
  var LATE_TILES = [
    ['late_risk', 'Will miss the 10-day rule', 'all four reasons together — press to list them', 'bad'],
    ['late_past', 'Past the rule, not delivered', 'day 11 or more and still no delivery scan', 'bad'],
    ['late_not_uk', 'Day 9 or later, not in the UK', 'no UK scan with two days or fewer left — almost none of these made the door in the last 45 days', 'bad'],
    ['late_no_courier', 'In the UK, no courier has it (day 10, or day 9 afternoon)', 'arrived or cleared customs, but no courier scan — almost none of these made it', 'bad'],
    ['late_day10', 'Final day, not delivered by 20:00', 'with a courier on day 10 and still not delivered by 20:00 UK', 'bad']
  ];
  /* 5 Dec: the amber tier — not called "will miss" because a real share of these still arrive */
  var RISK_TILES = [
    ['risk', 'At risk', 'the three reasons together — a real share of these still arrive, so they are not counted as will miss', 'warn'],
    ['risk_not_uk', 'Day 7 or 8, not in the UK', 'no UK scan yet with three or four days left — a real share of these still make it', 'warn'],
    ['risk_no_courier', 'Day 8 or 9 morning, in the UK, no courier yet', 'arrived or cleared customs, no courier scan — some of these still make it', 'warn'],
    ['risk_national', 'Final day, national courier after 12:00', 'a real share still arrive the same day', 'warn']
  ];
  /* the book and eBay side by side */
  var CHECK_TILES = [
    ['cancelled', 'Cancelled in the book', 'yellow rows (the team) and orange rows (cancellations the Engine accepted on eBay) in the day tab — cancelled orders, taken out of every count', ''],
    ['ebay_cancelled', 'Cancelled on eBay, still counted in the book', 'the eBay record says cancelled but the row is not yellow', 'warn'],
    ['ebay_missing', 'Not found in eBay', 'the order number is in the book but not in the engine’s eBay order list', 'warn']
  ];
  /* the groups of the day panel, in the order a parcel travels — backwards, from the door */
  var GROUPS = [
    ['delivered', 'Delivered', C.delivered, 'the courier’s scan says delivered, signed for or collected'],
    ['out_for_delivery', 'Out for delivery', C.uk, 'with the driver'],
    ['local', 'Local courier', C.uk, 'at the local depot or parcel shop'],
    ['national', 'National courier', C.uk, 'received by Evri, Royal Mail, InPost, Yodel, DHL…'],
    ['customs_cleared', 'Cleared customs', C.uk, 'departed from customs, no courier scan yet'],
    ['arrived_uk', 'Arrived in UK', C.uk, 'in import customs or waiting for the courier'],
    ['left_china', 'Left China', C.flying, 'in the air or at sea'],
    ['in_china', 'In China', C.china, 'scanned, not yet left'],
    ['no_scan', 'Not scanned yet', C.china, 'number on the row, nothing recorded yet'],
    ['no_tracking', 'No tracking in the book yet', C.none, 'the row has no tracking number'],
    ['problems', 'Courier alerts', C.alert, 'what the courier reports, and the three clocks — grouped by alert'],
    ['late_risk', 'Will miss the 10-day rule', C.bad, 'past the rule · day 9+ not in the UK · in the UK with no courier on day 10 · final day not delivered by 20:00 — grouped by reason'],
    ['risk', 'At risk', C.alert, 'day 7-8 not in the UK · day 8-9 in the UK with no courier · final day with the national courier after noon — grouped by reason'],
    ['cancelled', 'Cancelled in the book', C.cancelled, 'yellow / orange rows — not counted as orders'],
    ['ebay_cancelled', 'Cancelled on eBay, not yellow in the book', C.bad, 'the row should probably be drawn yellow'],
    ['ebay_missing', 'Not found in eBay', C.bad, 'the engine’s eBay order list has no such order']
  ];
  function tileName(key) {
    var n = '';
    STAGE_TILES.concat(FLAG_TILES).concat(CHECK_TILES).concat(LATE_TILES).concat(RISK_TILES).forEach(function (t) { if (t[0] === key) n = t[1]; });
    if (!n && key === 'not_uk') n = 'Not in the UK';
    if (!n && key === 'not_in_book') n = 'eBay orders in no day tab';
    if (!n && key === 'ebay_ok') n = 'Found in eBay, live';
    if (!n && key === 'ebay_orders') n = 'eBay orders of the day';
    if (!n && key === 'open') n = 'Not yet delivered';
    if (!n && key && key.indexOf('sheet:') === 0) n = 'Team’s sheet: ' + key.slice(6);
    if (!n && key === 'problems') n = 'Courier alerts';
    if (!n && key === 'with_tracking') n = 'With tracking';
    if (!n && key === 'in_uk') n = 'In the UK';
    return n || key;
  }

  VIEWS.tracking = {
    label: 'eBay Live Tracking',
    icon: '<path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2"/>',
    roles: TK_ROLES,
    order: 11.5,
    render: function () {
      return '<div class="hgroup enter d1"><h1>eBay Live Tracking</h1>' +
        /* 12 Dec (owner): the long line folds into a small 'About' drop-down; the three tabs sit beside the title (moved in init) */
        '<details class="tk-about"><summary>About this page ▾</summary><div class="tk-aboutp">Where every order’s parcel is — China, the UK, the courier, the door — from the books’ tracking numbers, read every hour and tallied with eBay · press any number: its orders open right there</div></details>' +
        /* 12 Dec (owner): the read / books pill sits beside Refresh at the top; its drop-down opens under it */
        '<span id="tkFresh" class="tk-freshbox" style="margin-left:auto"><span class="spinner" style="width:14px;height:14px"></span> reading…</span>' +
        '<button class="minibtn" id="tkRefresh">Refresh</button></div>' +
        /* 11 Dec (owner): messages eBay's API would not deliver wait here for a one-touch Seller Hub send */
        '<div id="tkHeld" data-hm-mount data-hm-src="tracking"></div>' +
        '<div class="card enter d1" style="margin-bottom:14px"><div class="bd">' +
          /* 12 Dec (owner): the read / books pill sits in the free space at the end of the Span row and opens as a drop-down */
          /* 12 Dec (owner): Span and Account on one line */
          '<div class="tk-winrow"><div class="tk-chips" id="tkWins"></div><span class="tk-rowsep"></span><span class="tk-lbl">Account</span><div class="tk-chips" id="tkAccts"></div></div>' +
          '<div class="tk-sec">Order days <span class="hint">1 day = today’s orders, 2 days = yesterday’s … each midnight every day moves one place · press a day: everything about that day opens underneath</span></div>' +
          '<div class="tk-daybar" id="tkDayBar"></div>' +
          '<div class="tk-drill" id="tkDrill_day"></div>' +
          '<div id="tkPanel"></div>' +
          '<div id="tkErr"></div>' +
        '</div></div>' +
        /* 5 Dec (owner, morning): the deadline card goes straight after the order-day boxes, above the chart */
        '<div class="card enter d1" style="margin-bottom:14px"><div class="hd">The 10-day deadline <span class="hint">the orders whose ten days end today, and tomorrow’s · each account: delivered, still to deliver and where, will miss · press an account to open that day and account</span></div><div class="bd"><div id="tkDeadline"></div><div class="tk-drill" id="tkDrill_dl"></div></div></div>' +
        /* 5 Dec (owner): one chart element — the date on the side, the accounts beside it, the day numbers inside,
           today on the left and 13 days on the right, the 13-day trajectory under it */
        '<div class="card enter d1 tk-cum" style="margin-bottom:14px"><div class="hd" style="flex-wrap:wrap;gap:8px 14px;align-items:center"><span id="tkChartTitle">Where each day’s parcels are <span class="hint">today on the left, 14 days on the right · four bars a day and the delivered line · press a day to open it</span></span>' +
          '<span class="tk-jpick"><span class="jl">One order date</span><input type="date" id="tkJDate" max="' + new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10) + '"><button class="tk-jx" id="tkJClear" style="display:none">✕ back to the span</button></span>' +
          '<span class="tk-chips" id="tkCumAccts" style="margin:0"></span></div>' +
          '<div class="bd"><div class="tk-chips" id="tkCumDays"></div><div id="tkChart"></div><div id="tkCum"></div><div class="tk-drill" id="tkDrill_cum"></div></div></div>' +
        '<div class="card enter d1" style="margin-bottom:14px"><div class="bd">' +
          /* 12 Dec (owner): the journey bars fold into ONE line (each stage's count and share) with an arrow; press it to see the bars */
          '<details class="tk-jfold" id="tkJFold"><summary><span class="tk-car">▸</span><span class="tk-jt">Where the parcels are</span> <span class="hint" id="tkScope"></span><span class="tk-jsum" id="tkJSum"></span><span class="tk-foldh">see the bars</span></summary>' +
          '<div class="tk-journey" id="tkJourney"></div>' +
          '<div class="tk-drill" id="tkDrill_j"></div></details>' +
          '<div id="tkIssues"></div>' +
        '</div></div>' +
        '<div class="card enter d1" style="margin-bottom:14px"><div class="hd">Day by day <span class="hint">each order day, oldest first, as the check sheet counts it · press a day to open it</span></div><div class="bd"><div class="tk-wrap" id="tkDays"></div><div class="tk-drill" id="tkDrill_days"></div></div></div>' +
        /* 17 Dec (owner): the listings that reach the buyer fastest */
        '<div class="card enter d1" style="margin-bottom:14px" id="tkFastCard"><div class="hd" style="display:flex;align-items:center;gap:10px;overflow:visible">Fastest and slowest listings <details class="tk-about" style="font-weight:400"><summary>How it works ▾</summary><div class="tk-aboutp"><div>A listing’s tier is <b>the day by which EVERY finished order was delivered</b>.</div><div><b>Fastest:</b> all by day 7 / 8 / 9 / 10.</div><div><b>Slowest:</b> all by day 11 / 12 / 13 / 14–15, or not all by day 15.</div><div>Day 1 = the order day · only finished order days (day 15 over).</div><div>Press a listing for its own curve.</div><div>Re-valued every day at 00:00, 12:00 and 17:00 UK.</div></div></details></div><div class="bd"><div id="tkFast"><div class="tk-empty">reading…</div></div></div></div>' +
        /* 17 Dec (owner, fifth word): listings that sell while their AliExpress supplier is gone */
        '<div class="card enter d1" style="margin-bottom:14px" id="tkSupCard"><div class="hd">Supplier problems <span class="hint">every listing that sold in the last 28 days, with its supplier links 1 / 2 / 3 · each link is read from AliExpress\u2019s own connection once a day, a dead one every 2 hours (there or gone, comes to the UK, stock, price, rating, sold) · a link that comes back turns its row green and rings a bell, with the link number and the stock it came back with · for a listing whose supplier is gone the same product is looked for by its photo; those that pass the bar (rating 4.9+, 5,000+ sold, 500+ reviews, ships to the UK) stand first and Management picks one</span></div><div class="bd"><div id="tkSup"><div class="tk-empty">reading…</div></div></div></div>' +
        /* 12 Dec (owner): every card from here down is a one-line drop-down, folded until pressed */
        '<details class="card enter d1 tk-fcard" id="tkListCard" style="margin-bottom:14px"><summary class="hd"><span class="tk-car"></span><span id="tkListHd">Orders</span></summary><div class="bd" id="tkList"><div class="tk-empty">Press a box above to see those orders here.</div></div></details>' +
        '<details class="card enter d1 tk-fcard" id="tkAllBoxes" style="margin-bottom:14px"><summary class="hd"><span class="tk-car"></span>Every box <span class="hint">the full grids — courier alerts, the 10-day rule, the book against eBay, the team’s column · folded away; what matters surfaces next to Delivered above</span></summary><div class="bd"><div class="bx">' +
          '<div class="tk-sec" style="margin-top:0">Where the parcels are — as boxes</div>' +
          '<div class="tk-tiles" id="tkStages"></div>' +
          '<div class="tk-sec">What the courier reports</div>' +
          '<div class="tk-note">Only what the carrier itself says on the latest scan, plus three clocks (customs not cleared for 3 days, no new scan for 5 days, no scan for 15 days). Press a box: its orders are listed at the bottom with the account, the order number, the whole scan history and the eBay order link.</div>' +
          '<div class="tk-tiles" id="tkFlags"></div>' +
          '<div class="tk-sec">Will miss the 10-day rule</div>' +
          '<div class="tk-note">The parcels that will not clear in the ten days — every reason measured on the last 45 days (the card “Why a parcel is called will miss” has the figures): <b>past the rule</b>; <b>day 9 or later and not in the UK</b>; <b>in the UK but no courier has it</b> on day 10 (or day 9 afternoon); <b>final day, not delivered by 20:00</b>. Then the amber <b>at risk</b> tier. Press a box: the orders are listed at the bottom.</div>' +
          '<div class="tk-tiles" id="tkLate"></div>' +
          '<details class="tk-help" id="tkHelp"><summary>What a courier alert is, and how the page notices one</summary><div class="bx" id="tkHelpBody"></div></details>' +
          '<div class="tk-sec">The book against eBay <span class="hint">every row of the day tab checked against the engine’s eBay order record</span></div>' +
          '<div class="tk-tiles" id="tkCheck"></div>' +
          '<details class="tk-help sh" id="tkSheetBox"><summary>Compare with the team’s Delivery Status column (not used for any count)</summary><div class="bx"><div class="tk-note" style="margin:0 0 8px">The column as the team filled it, box by box. Delivered on this page means the courier’s scan says so — these boxes only show where the book agrees or lags.</div><div class="tk-tiles" id="tkSheet"></div></div></details>' +
        '</div></div></details>' +
        /* 7 Dec (owner): the three buyer messages, kept here; every list of parcels on the page can send one */
        '<details class="card enter d1 tk-fcard" style="margin-bottom:14px" id="tkTplCard"><summary class="hd"><span class="tk-car"></span>Buyer messages <span class="hint">on any list of parcels on this page, under each row are four replies written from that parcel’s latest scan — pick 1–4 for each buyer (or one number for all ticked); a ticked row with no pick gets your saved option below (Option 1 is the default) · then Submit to eBay customer service: the engine sends each buyer its message through eBay</span></summary><div class="bd" id="tkTpls"><div class="tk-empty">reading…</div></div></details>' +
        '<details class="card enter d1 tk-fcard" style="margin-bottom:14px"><summary class="hd"><span class="tk-car"></span>How this page is made <span class="hint">where every figure comes from, and what each word on the page means</span></summary><div class="bd tk-rules" id="tkRules"></div></details>' +
        /* 5 Dec (owner): the self-check goes to the END of the page */
        '<div id="tkAudit"></div>' +
        /* 17 Dec (owner): moved to the very end of the page; Fastest listings took its place above the folded cards */
        /* 5 Dec (owner): "on what basis do you speculate the parcel will not deliver? explain it on the page" */
        '<div class="card enter d1" style="margin-bottom:14px"><div class="hd">Why a parcel is called “will miss the 10-day rule” <span class="hint">each reason, its threshold, and what the last 45 days of delivered parcels say about it · press a number: those orders open here</span></div><div class="bd"><div id="tkWhy10"></div><div class="tk-drill" id="tkDrill_why"></div></div></div>';
    },
    init: function () {
      /* 7 Dec (owner): Order rechecking and Wrong orders are sections of this page now */
      FOLDBAR('tkRefresh', 'tk', [['Live tracking'], ['recheck', 'Order rechecking'], ['wrongOrders', 'Wrong orders']]);
      /* 12 Dec (owner): title · About · the three tabs · (corner) reads pill · Refresh — one line */
      (function () { var rb = q('tkRefresh'), hg = rb && rb.closest ? rb.closest('.hgroup') : null; if (!hg || !hg.parentNode) return; var fb = null; Array.prototype.forEach.call(hg.parentNode.children, function (c) { if (!fb && c.classList && c.classList.contains('fold-bar')) fb = c; }); if (!fb) return; fb.classList.add('tk-hbar'); var ab = hg.querySelector('.tk-about'); hg.insertBefore(fb, ab ? ab.nextSibling : (hg.children[1] || null)); })();
      TK.data = null; TK.err = ''; TK.box = ''; TK.day = ''; TK.open = {}; TK.acctDay = ['', '']; TK.grp = {}; TK.lists = {}; TK.loading = {}; TK.cum = 0; TK.cumAcct = ''; TK.jday = ''; TK.jrows = {}; TK.iss = ''; TK.drill = null;
      try { var saved = JSON.parse(localStorage.getItem('tk.win') || '{}'); if (saved.win && /^(d\d{1,2}|custom)$/.test(saved.win) && saved.win !== 'd10' && saved.win !== 'd13') { TK.win = saved.win; TK.from = saved.from || ''; TK.to = saved.to || ''; } if (saved.account !== undefined) TK.account = saved.account; } catch (e) {}
      drawWins(); drawAccts();
      q('tkRefresh').onclick = function () { TK.lists = {}; TK.jrows = {}; TK.rx = {}; load(true); if (window.HeldMsgs) window.HeldMsgs.refresh(); };
      if (window.HeldMsgs) window.HeldMsgs.mount(q('tkHeld'));
      TK.rx = TK.rx || {}; TK.pick = TK.pick || {};
      if (TK.rxTimer) clearInterval(TK.rxTimer);
      TK.rxTimer = setInterval(function () {
        if (String(location.hash || '').replace(/^#/, '').split('?')[0] !== 'tracking') { clearInterval(TK.rxTimer); TK.rxTimer = null; return; }
        rxTick();
      }, 400);
      if (!TK.msgBound) { document.addEventListener('click', msgClick); TK.msgBound = true; }
      TK.mopt = TK.mopt || 1; loadTpl(function () { if (TK.data) paint(); });
      load(false);
      TF.data = null; TF.open = ''; setTimeout(function () { fastLoad(false); }, 1500);   /* 17 Dec: the fastest-listings box, after the board */
      SP.data = null; SP.open = ''; setTimeout(function () { spLoad(false); }, 2500);   /* 17 Dec: supplier problems (the office-PC reader files readings every hour; the card re-reads every 10 minutes while open) */
      clearInterval(SP.timer); SP.timer = setInterval(function () { if (q('tkSup') && /^#tracking/.test(String(location.hash || '')) && !SP.open) spLoad(true); }, 600000);
      if (TK.timer) clearInterval(TK.timer);
      TK.timer = setInterval(function () {
        if (String(location.hash || '').replace(/^#/, '').split('?')[0] !== 'tracking') { clearInterval(TK.timer); TK.timer = null; return; }
        if (document.hidden) return;
        /* 7 Dec: never repaint under someone ticking buyers to message */
        if (document.querySelector('input[data-tkmo]:checked') || document.querySelector('[data-tkmconf][style*="block"]') || TK.rxEdit) return;
        TK.lists = {}; TK.rx = {};
        load(false, true);
      }, 300000);
    }
  };

  function remember() { try { localStorage.setItem('tk.win', JSON.stringify({ win: TK.win, from: TK.from, to: TK.to, account: TK.account })); } catch (e) {} }
  function payload(fresh) {
    var p = { window: TK.win, account: TK.account, box: TK.box, day: TK.day };
    if (TK.win === 'custom') { p.from = TK.from; p.to = TK.to; }
    if (fresh) p._fresh = 1;
    return p;
  }
  function load(fresh, quiet) {
    /* 7 Dec: a press while a read is under way used to be dropped; now it runs as soon as that read lands */
    if (TK.busy) { TK.again = [fresh, quiet]; return TK.busyP || Promise.resolve(); }
    TK.busy = true;
    if (!quiet) { var f = q('tkFresh'); if (f && !TK.data) f.innerHTML = '<span class="spinner" style="width:14px;height:14px"></span> reading…'; }
    return (TK.busyP = api('trackingBoard', payload(fresh)).then(function (d) {
      /* 5 Dec: ages, "N days" labels and the deadline card count on the UK calendar (d.today_uk), as the engine judges;
         the span itself (from/to, the day tabs) stays on the books' Pakistan-clock day */
      if (d.today_uk) d.today = d.today_uk;
      applyDay(d); TK.tries = 0;
      TK.data = d; TK.err = ''; TK.busy = false; paint();
      if (TK.again) { var a = TK.again; TK.again = null; load(a[0], a[1]); }
    })['catch'](function (e) {
      TK.busy = false; TK.err = String((e && e.message) || e || 'request failed');
      /* 7 Dec: a cold board is finished behind the answer — ask again shortly instead of showing an error */
      if (/being built|taking long/i.test(TK.err) && (TK.tries || 0) < 6) {
        TK.tries = (TK.tries || 0) + 1;
        var f0 = q('tkFresh'); if (f0 && !TK.data) f0.innerHTML = '<span class="spinner" style="width:14px;height:14px"></span> building the board… (' + TK.tries + ')';
        setTimeout(function () { load(false, quiet); }, 4000);
        if (TK.again) { TK.again = null; }
        return;
      }
      var el = q('tkErr'); if (el) el.innerHTML = '<div class="tk-err"><b>The engine did not answer.</b> ' + esc(TK.err) + ' — press Refresh.</div>';
      var f = q('tkFresh'); if (f && !TK.data) f.innerHTML = '';
      if (TK.again) { var a2 = TK.again; TK.again = null; load(a2[0], a2[1]); }
    }));
  }
  function pick(changes) {
    Object.keys(changes).forEach(function (k) { TK[k] = changes[k]; });
    if ('account' in changes) { TK.jrows = {}; TK.cumAcct = ''; }
    remember(); drawWins();
    load(false);
  }
  /* one group's orders for the day panel: lean (no scan history), cached per day + account + box */
  function fetchList(box, done) {
    var key = TK.day + '|' + TK.account + '|' + box;
    if (TK.lists[key]) { done(TK.lists[key]); return; }
    if (TK.loading[key]) return;
    TK.loading[key] = 1;
    var p = payload(false); p.box = box; p.lean = 1;
    api('trackingBoard', p).then(function (d) { TK.loading[key] = 0; TK.lists[key] = { list: d.list || [], total: n0(d.list_total) }; done(TK.lists[key]); })['catch'](function () { TK.loading[key] = 0; done({ list: [], total: 0, err: 1 }); });
  }

  /* ---------------- 5 Dec: every number is a box ----------------
     numBtn(box, value, ctx) draws a figure as a button; ctx says WHICH orders stand behind it: the days (from..to),
     the account ('' = all) and the section the drill opens under (day · panel · cum · j · days · dl · why · audit).
     openDrill() fetches exactly those rows (trackingBoard, custom window, lean) and lists them under that section. */
  function numBtn(box, v, ctx, extra) {
    v = n0(v);
    if (!v || !box) return '<span class="tk-n z">' + cnt(v) + '</span>';
    var spec = { sec: ctx.sec, from: ctx.from, to: ctx.to, account: ctx.account || '', box: box, label: ctx.label || '' };
    var on = TK.drill && drillKey(TK.drill) === drillKey(spec);
    return '<button type="button" class="tk-n' + (on ? ' on' : '') + (extra ? ' ' + extra : '') + '" data-tkn="' + esc(JSON.stringify(spec)) + '" title="' + esc('press: the ' + cnt(v) + ' orders behind this number') + '">' + cnt(v) + '</button>';
  }
  function drillKey(sp) { return [sp.from, sp.to, sp.account || '', sp.box].join('|'); }
  function bindNums(root) {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('[data-tkn]'), function (b) {
      b.onclick = function (e) { if (e) { e.stopPropagation(); e.preventDefault(); } var sp; try { sp = JSON.parse(this.getAttribute('data-tkn')); } catch (x) { return; } openDrill(sp); };
    });
  }
  function openDrill(sp) {
    if (TK.drill && drillKey(TK.drill) === drillKey(sp) && TK.drill.sec === sp.sec) TK.drill = null; else TK.drill = sp;
    Array.prototype.forEach.call(document.querySelectorAll('[data-tkn]'), function (b) { var k = ''; try { var o = JSON.parse(b.getAttribute('data-tkn')); k = drillKey(o) + '|' + o.sec; } catch (x) {} b.classList.toggle('on', !!TK.drill && k === drillKey(TK.drill) + '|' + TK.drill.sec); });
    paintDrill();
  }
  function scopeWords(sp) {
    var d = TK.data || {}, t = d.today;
    var days = sp.from === sp.to ? (dayTitle(sp.from, t) + ' · ' + dowOf(sp.from) + ' ' + niceDay(sp.from)) : (niceDay(sp.from) + ' – ' + niceDay(sp.to) + ' (' + (daysBetween(sp.from, sp.to) + 1) + ' days)');
    return days + ' · ' + (sp.account || 'all accounts');
  }
  function paintDrill() {
    ['day', 'panel', 'cum', 'j', 'days', 'dl', 'why', 'audit'].forEach(function (sec) { var h = q('tkDrill_' + sec); if (h && !(TK.drill && TK.drill.sec === sec)) h.innerHTML = ''; });
    var sp = TK.drill; if (!sp) return;
    var host = q('tkDrill_' + sp.sec); if (!host) return;
    var d = TK.data || {};
    var head = function (n, extraWords) { return '<div class="ih"><b>' + (n === '…' ? '…' : cnt(n)) + '</b> ' + esc(sp.label || tileName(sp.box)) + '<span>' + esc(scopeWords(sp)) + (extraWords ? ' · ' + esc(extraWords) : '') + '</span><button class="x" data-tkdx="1">✕ close</button></div>'; };
    var wireX = function () { var x = host.querySelector('[data-tkdx]'); if (x) x.onclick = function () { openDrill(sp); }; };
    if (sp.box === 'not_in_book') {
      /* eBay's own orders that sit in no day tab: the engine lists their ids per day in the cuts */
      var ids = [];
      Object.keys(d.cuts || {}).sort().forEach(function (day) { if (day < sp.from || day > sp.to) return; var c = d.cuts[day]; if (!c || !c.total) return; (c.total.not_in_book_ids || []).forEach(function (x) { var id = typeof x === 'string' ? x : x.id, ac = typeof x === 'string' ? '' : x.account; if (sp.account && ac && ac !== sp.account) return; ids.push({ id: id, account: ac, day: day }); }); });
      host.innerHTML = '<div class="tk-isspanel">' + head(ids.length, 'eBay’s order list on the Pakistan-clock day, not found in that day’s tab or the two beside it') +
        (ids.length ? '<div class="tk-wrap"><table class="tk-rows"><thead><tr><th>Account</th><th>eBay order</th><th>Order day</th></tr></thead><tbody>' + ids.map(function (x) { return '<tr><td class="w"><b>' + esc(x.account || '—') + '</b></td><td class="w"><a class="mono" href="https://www.ebay.co.uk/sh/ord/details?orderid=' + encodeURIComponent(x.id) + '" target="_blank" rel="noopener noreferrer">' + esc(x.id) + ' ↗</a></td><td class="w">' + esc(dayTitle(x.day, d.today) + ' · ' + dowOf(x.day) + ' ' + niceDay(x.day)) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="tk-empty">None in this scope.</div>') + '</div>';
      wireX(); return;
    }
    host.innerHTML = '<div class="tk-isspanel">' + head('…') + '<div class="tk-empty" style="padding:8px 0"><span class="spinner" style="width:12px;height:12px"></span> reading the orders…</div></div>';
    wireX();
    var key = 'D|' + drillKey(sp), done = function (L) {
      if (!TK.drill || drillKey(TK.drill) !== drillKey(sp)) return;
      var h2 = q('tkDrill_' + sp.sec); if (!h2) return;
      h2.innerHTML = '<div class="tk-isspanel tk-mscope">' + head(L.total) + (L.err ? '<div class="tk-err"><b>The engine did not answer.</b> ' + esc(L.err) + '</div>' : ((L.list || []).length ? msgBar() : '') + groupHtml(sp.box, L, d)) + '</div>';
      var x = h2.querySelector('[data-tkdx]'); if (x) x.onclick = function () { openDrill(sp); };
      try { h2.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
    };
    if (TK.lists[key]) { done(TK.lists[key]); return; }
    api('trackingBoard', { window: 'custom', from: sp.from, to: sp.to, account: sp.account || '', box: sp.box, lean: 1 }).then(function (r) {
      TK.lists[key] = { list: r.list || [], total: n0(r.list_total) }; done(TK.lists[key]);
    })['catch'](function (e) { done({ list: [], total: 0, err: String((e && e.message) || e) }); });
  }

  function drawWins() {
    var el = q('tkWins'); if (!el) return;
    var h = '<span class="tk-lbl">Span</span>';
    WINS.forEach(function (w) { h += '<button class="tk-chip' + (TK.win === w[0] ? ' on' : '') + '" data-tkwin="' + w[0] + '">' + esc(w[1]) + '</button>'; });
    if (TK.win === 'custom') {
      h += '<input type="date" id="tkFrom" value="' + esc(TK.from) + '"> <span class="tk-lbl">to</span> <input type="date" id="tkTo" value="' + esc(TK.to) + '"> <button class="minibtn" id="tkApply">Apply</button>';
    }
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkwin]'), function (b) {
      b.onclick = function () {
        var w = this.getAttribute('data-tkwin');
        if (w === 'custom') { TK.win = 'custom'; if (!TK.from) { var t = new Date(Date.now() + 5 * 3600000); TK.to = t.toISOString().slice(0, 10); t.setUTCDate(t.getUTCDate() - 13); TK.from = t.toISOString().slice(0, 10); } drawWins(); return; }
        pick({ win: w, day: '' });
      };
    });
    var ap = q('tkApply'); if (ap) ap.onclick = function () { var f = q('tkFrom').value, t = q('tkTo').value; if (!f || !t) return; pick({ win: 'custom', from: f, to: t, day: '' }); };
  }

  /* the span's days, oldest first: 13 days … 1 day (today) */
  function spanDays(d) {
    var out = [], from = d.from, n = daysBetween(from, d.to); if (n > 61) n = 61;
    for (var i = 0; i <= n; i++) out.push(shiftDay(from, i));
    return out;
  }
  function inUkOf(r) { return n0(r.arrived_uk) + n0(r.customs_cleared) + n0(r.national) + n0(r.local) + n0(r.out_for_delivery); }
  function chinaOf(r) { return n0(r.in_china) + n0(r.no_scan); }
  function dayMetaHtml(r, box, ctx) {
    if (!r || !n0(r.orders)) return 'no orders';
    var N = function (k, v) { return ctx ? numBtn(k, v, ctx) : cnt(v); };
    if (box && box !== 'orders') { var v = n0(r[box]); return '<b>' + N(box, v) + '</b> ' + esc(tileName(box).toLowerCase()); }
    return '<span class="ok">' + N('delivered', r.delivered) + '</span> delivered · <b>' + N('in_uk', inUkOf(r)) + '</b> in UK · <b>' + N('left_china', r.left_china) + '</b> flying · <b>' + N('in_china', n0(r.in_china)) + '</b> China' + (n0(r.no_scan) ? ' · <b>' + N('no_scan', r.no_scan) + '</b> no scan' : '') + (n0(r.no_tracking) ? ' · <b>' + N('no_tracking', r.no_tracking) + '</b> no trk' : '') + (n0(r.problems) ? ' · <span class="i">' + N('problems', r.problems) + ' alert' + (n0(r.problems) === 1 ? '' : 's') + '</span>' : '') + (n0(r.late_risk) ? ' · <span style="color:var(--bad,#e5533d);font-weight:800">' + N('late_risk', r.late_risk) + ' will miss</span>' : '') + (n0(r.risk) ? ' · <span class="i">' + N('risk', r.risk) + ' at risk</span>' : '') + (n0(r.cancelled) ? ' · <span style="color:var(--text-3)">' + N('cancelled', r.cancelled) + ' cancelled</span>' : '');
  }
  function miniBar(r) {
    var o = n0(r && r.orders); if (!o) return '';
    var seg = [[r.delivered, C.delivered], [inUkOf(r), C.uk], [r.left_china, C.flying], [chinaOf(r), C.china], [r.no_tracking, C.none]];
    return '<div class="mini">' + seg.map(function (s) { return n0(s[0]) ? '<i style="width:' + (n0(s[0]) / o * 100).toFixed(1) + '%;background:' + s[1] + '"></i>' : ''; }).join('') + '</div>';
  }
  /* one day strip; `sel` is the selected day ('' = all, when allowed) */
  function dayBarHtml(d, sel, withAll, attr) {
    var byDay = {}; (d.days || []).forEach(function (r) { byDay[r.day] = r; });
    var today = d.today, days = spanDays(d), R = d.rules || {};
    var h = '';
    var sec = attr === 'data-tkday' ? 'day' : '';
    if (withAll) {
      var B = d.boxes || {}, cA = sec ? { sec: sec, from: d.from, to: d.to, account: TK.account } : null;
      h += '<div role="button" tabindex="0" class="tk-day' + (!sel ? ' on' : '') + '" ' + attr + '=""><div class="n">All ' + days.length + ' days</div><div class="d">' + esc(niceDay(d.from)) + ' – ' + esc(niceDay(d.to)) + '</div><div class="o">' + (cA ? numBtn('orders', B.orders, cA) : cnt(B.orders)) + '<small>orders</small></div><div class="m">' + dayMetaHtml(B, TK.box, cA) + '</div>' + miniBar(B) + '</div>';
    }
    days.forEach(function (day) {
      var r = byDay[day] || null, o = r ? n0(r.orders) : 0, n = dayNo(day, today), cD = sec ? { sec: sec, from: day, to: day, account: TK.account } : null;
      var tag = n === n0(R.delivered_days) ? 'final day of delivery' : (n === n0(R.delivered_days) - 1 ? 'deadline tomorrow' : '');
      h += '<div role="button" tabindex="0" class="tk-day' + (sel === day ? ' on' : '') + (o ? '' : ' zero') + '" ' + attr + '="' + esc(day) + '">' +
        '<div class="n">' + esc(dayTitle(day, today)) + '</div><div class="d">' + esc(dowOf(day) + ' ' + niceDay(day)) + (day === today ? ' · today' : '') + '</div>' +
        '<div class="o">' + (cD ? numBtn('orders', o, cD) : cnt(o)) + '<small>orders</small></div><div class="m">' + dayMetaHtml(r, TK.box, cD) + '</div>' + miniBar(r) + (tag ? '<div class="tag">' + tag + '</div>' : '') + '</div>';
    });
    return h;
  }
  /* 7 Dec (owner: "pressing a day is slow"): the board already holds every day's figures (cuts), so a day opens from
     them at once; only the order list of a picked box needs the engine, and that follows behind */
  function applyDay(d) {
    if (!d) return;
    var c = TK.day && d.cuts ? d.cuts[TK.day] : null;
    d.day = TK.day; d.day_row = c ? c.total : null; d.day_accounts = c ? c.accounts : null;
  }
  function openDay(dd) {
    TK.day = (TK.day === dd) ? '' : dd; TK.open = {}; TK.grp = {};
    if (!TK.data) { load(false); return; }
    applyDay(TK.data); paint();
    var p = q('tkPanel'); if (TK.day && p) { try { p.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
    if (TK.box) load(false, true);
  }
  function drawDayBar() {
    var d = TK.data, el = q('tkDayBar'); if (!el || !d) return;
    el.innerHTML = dayBarHtml(d, TK.day, true, 'data-tkday');
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkday]'), function (b) {
      b.onclick = function () { openDay(this.getAttribute('data-tkday')); };
      b.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDay(this.getAttribute('data-tkday')); } };
    });
    bindNums(el);
  }

  /* the account boxes: every account the engine knows, whether or not it has orders in the span */
  function acctNames(d) {
    var names = (d.all_accounts || []).slice();
    (d.accounts || []).forEach(function (a) { if (names.indexOf(a.account) < 0) names.push(a.account); });
    if (TK.account && names.indexOf(TK.account) < 0) names.push(TK.account);
    names.sort();
    return names;
  }
  function drawAccts() {
    var el = q('tkAccts'); if (!el) return;
    var d = TK.data || {};
    var counts = {}; (d.accounts || []).forEach(function (a) { counts[a.account] = a; });
    var names = acctNames(d);
    var key = (TK.box && TK.box !== 'orders') ? TK.box : 'orders';
    var h = '<button class="tk-chip' + (!TK.account ? ' on' : '') + '" data-tkacct="">All accounts' + (d.boxes ? '<span class="k">' + cnt(d.boxes[key]) + '</span>' : '') + '</button>';
    names.forEach(function (a) {
      var c = counts[a];
      h += '<button class="tk-chip' + (TK.account === a ? ' on' : '') + '" data-tkacct="' + esc(a) + '">' + esc(a) + (c ? '<span class="k">' + cnt(c[key]) + '</span>' : (d.accounts ? '<span class="k">0</span>' : '')) + '</button>';
    });
    if (!names.length) h += '<span class="hint">accounts appear with the first mirror of the books</span>';
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkacct]'), function (b) { b.onclick = function () { TK.grp = {}; pick({ account: this.getAttribute('data-tkacct') }); }; });
  }

  function tile(key, label, sub, tone, v, total) {
    var z = !n0(v);
    return '<button class="tk-tile' + (tone ? ' ' + tone : '') + (z ? ' zero' : '') + (TK.box === key ? ' on' : '') + '" data-tkbox="' + esc(key) + '">' +
      '<div class="t">' + esc(label) + '</div><div class="v">' + cnt(v) + (key !== 'orders' && total ? '<span style="font-size:11px;font-weight:700;color:var(--text-3);margin-left:6px">' + pct(v, total) + '</span>' : '') + '</div>' +
      '<div class="s">' + esc(sub) + '</div></button>';
  }
  function paint() {
    var d = TK.data; if (!d) return;
    var err = q('tkErr'); if (err) err.innerHTML = '';
    /* the freshness line: the books' mirror, the rounds, and how much is waiting for a read */
    var F = d.fresh || {}, lr = F.last_run || null, R = d.round || {}, M = d.mirror || null;
    var tone = !lr ? 'bad' : (Date.now() - Date.parse(lr.at) > 150 * 60000 ? 'bad' : (Date.now() - Date.parse(lr.at) > 70 * 60000 ? 'warn' : ''));
    var fh = '<span><span class="tk-dot ' + tone + '"></span>Global tracking last read <b>' + (lr ? esc(ago(lr.at)) : 'never') + '</b>' + (lr ? ' (' + cnt(lr.answered) + ' parcels)' : '') + '</span>';
    var hrs = R.hours || [7, 21];
    fh += '<span>Read <b>every hour</b>, ' + esc((hrs[0] < 10 ? '0' : '') + hrs[0] + ':00 – ' + hrs[hrs.length - 1] + ':00') + ' UK · next <b>' + (R.next_start ? esc(ukHM(R.next_start)) : '—') + '</b></span>';
    fh += '<span>Open parcels: <b>' + cnt(F.open) + '</b> · read this round: <b>' + cnt(F.fresh8) + '</b>' + (n0(F.never) ? ' · <b>' + cnt(F.never) + '</b> new numbers waiting for their first read' : '') + '</span>';
    if (M && M.rows) {
      var mt = Date.now() - Date.parse(M.at) > 50 * 60000 ? ' style="color:var(--warn)"' : '';
      fh += '<span' + mt + '>Books mirrored <b>' + esc(ago(M.at)) + '</b> (' + cnt(M.books) + ' books, ' + cnt(M.rows) + ' order rows, ' + esc(niceDay(M.first_day)) + ' – ' + esc(niceDay(M.last_day)) + ')</span>';
    }
    if (M && M.books_list && M.books_list.length) fh += '<span title="the newest day tab the mirror has copied from each book">' + M.books_list.map(function (b) { return '<a href="https://docs.google.com/spreadsheets/d/' + esc(b.workbook_id) + '/edit" target="_blank" rel="noopener">' + esc(b.account) + '</a> to ' + esc(niceDay(b.last_day)); }).join(' · ') + '</span>';
    else fh += '<span style="color:var(--warn)">The books are not mirrored yet — counting eBay orders on the books’ day clock until the first mirror lands.</span>';
    /* 12 Dec (owner): the read / books lines fold into one small box — only the dot and the last-read age show until it is
       pressed; a late read or a stale mirror still shows on the folded line */
    var mOld = M && M.at && Date.now() - Date.parse(M.at) > 50 * 60000;
    var fx = q('tkFresh');
    fx.innerHTML = '<details class="tk-fold"' + (TK.freshOpen ? ' open' : '') + '><summary><span class="tk-dot ' + tone + '"></span>Reads &amp; books · last read <b>' + (lr ? esc(ago(lr.at)) : 'never') + '</b>' +
      (mOld ? ' · <span style="color:var(--warn)">books mirror ' + esc(ago(M.at)) + '</span>' : '') + ' <span class="tk-foldh">' + (TK.freshOpen ? 'fold' : 'details') + '</span></summary><div class="tk-fresh">' + fh + '</div></details>';
    if (!fx.__tkf) { fx.__tkf = 1; fx.addEventListener('toggle', function (ev) { var dt = ev.target; if (!dt || !dt.classList || !dt.classList.contains('tk-fold')) return; TK.freshOpen = dt.open; var h = dt.querySelector('.tk-foldh'); if (h) h.textContent = dt.open ? 'fold' : 'details'; }, true); }
    paintAudit();
    drawDayBar(); drawAccts(); paintPanel();
    var sc = q('tkScope'); if (sc) sc.textContent = (TK.day ? dayTitle(TK.day, d.today) + ' · orders of ' + dowOf(TK.day) + ' ' + niceDay(TK.day) : 'orders from ' + niceDay(d.from) + ' to ' + niceDay(d.to)) + (d.account ? ' · ' + d.account : ' · all accounts');
    /* the boxes count the picked day when one is pressed, else the span */
    var B = TK.day ? (d.day_row || { orders: 0 }) : (d.boxes || {});
    var tot = n0(B.orders);
    var h = '';
    STAGE_TILES.forEach(function (t) { h += tile(t[0], t[1], t[2], t[3], B[t[0]], tot); });
    q('tkStages').innerHTML = h;
    h = '';
    FLAG_TILES.forEach(function (t) { h += tile(t[0], t[1], t[2], n0(B[t[0]]) ? t[3] : '', B[t[0]], tot); });
    q('tkFlags').innerHTML = h;
    h = '';
    LATE_TILES.forEach(function (t) { h += tile(t[0], t[1], t[2], n0(B[t[0]]) ? t[3] : '', B[t[0]], tot); });
    RISK_TILES.forEach(function (t) { h += tile(t[0], t[1], t[2], n0(B[t[0]]) ? t[3] : '', B[t[0]], tot); });
    q('tkLate').innerHTML = h;
    h = tile('ebay_ok', 'Found in eBay, live', 'the order number is in the engine’s eBay order list and not cancelled there', n0(B.ebay_ok) ? 'ok' : '', B.ebay_ok, tot);
    CHECK_TILES.forEach(function (t) { h += tile(t[0], t[1], t[2], n0(B[t[0]]) ? t[3] : '', B[t[0]], t[0] === 'cancelled' ? 0 : tot); });
    h += '<div class="tk-tile zero" style="cursor:default"><div class="t">eBay orders of the day' + (TK.day ? '' : 's') + '</div><div class="v" style="color:var(--text-1)">' + cnt(B.ebay_orders) + '</div><div class="s">eBay’s own order list, Pakistan-clock day' + (n0(B.not_in_book) ? ' · <b style="color:var(--warn)">' + cnt(B.not_in_book) + ' in no day tab of the books</b>' : ' · all of them are in the books') + '</div></div>';
    q('tkCheck').innerHTML = h;
    /* the team's own statuses, one box per spelling seen in the span, biggest first — a comparison only */
    var sk = d.sheet_keys || {}, keys = Object.keys(sk).sort(function (a, b) { return n0(B[b]) - n0(B[a]) || (a < b ? -1 : 1); });
    h = '';
    keys.forEach(function (k) {
      var lab = sk[k], tn = /delivered/i.test(lab) ? 'ok' : (/late|stuck|cancel/i.test(lab) ? 'warn' : '');
      h += tile(k, lab === '(blank)' ? 'Status not filled' : lab, lab === '(blank)' ? 'the Delivery Status cell is empty' : 'as written in the books’ Delivery Status column', n0(B[k]) ? tn : '', B[k], tot);
    });
    q('tkSheet').innerHTML = h || '<div class="tk-empty">No Delivery Status values in this span.</div>';
    paintJourney(B, tot); paintIssues(B, tot);
    Array.prototype.forEach.call(document.querySelectorAll('[data-tkbox]'), function (b) {
      b.onclick = function () { var k = this.getAttribute('data-tkbox'); TK.box = (TK.box === k) ? '' : k; TK.open = {}; paintBoxes(); load(false); };
    });
    paintCum(); paintDays(); paintDeadline(); paintWhy10(); paintList(); paintRules(); paintHelp();
    paintDrill();
  }
  /* the journey graph: every stage as a horizontal bar in travel order, from the door back to China.
     Each bar is a box — press it and the orders list at the bottom. */
  var JOURNEY = [
    ['door', 'At the door', C.delivered, [['delivered', 'the courier’s scan says delivered, signed for or collected']]],
    ['uk', 'In the UK', C.uk, [['out_for_delivery', 'with the driver'], ['local', 'local depot or parcel shop'], ['national', 'Evri, Royal Mail, InPost, Yodel, DHL…'], ['customs_cleared', 'departed from customs, no courier scan yet'], ['arrived_uk', 'in import customs or waiting for the courier']]],
    ['air', 'In the air', C.flying, [['left_china', 'left the departure country, not yet arrived']]],
    ['china', 'In China', C.china, [['in_china', 'scanned, not yet left'], ['no_scan', 'number on the row, no scan recorded yet']]],
    ['book', 'In the book only', C.none, [['no_tracking', 'no tracking number on the row yet']]]
  ];
  function paintJourney(B, tot) {
    var el = q('tkJourney'), d = TK.data; if (!el) return;
    /* 5 Dec: a bar opens its orders right under the graph (the drill), not at the foot of the page */
    var ctx = { sec: 'j', from: TK.day || d.from, to: TK.day || d.to, account: TK.account };
    var on = function (k) { return TK.drill && TK.drill.sec === 'j' && TK.drill.box === k ? ' on' : ''; };
    var JG = { uk: 'in_uk', air: 'left_china', china: 'not_uk' };
    var h = '<button type="button" class="tk-j' + on('orders') + '" data-tkn="' + esc(JSON.stringify(Object.assign({ box: 'orders' }, ctx))) + '"><span class="jl">All orders<small>cancelled rows taken out</small></span><span class="jb"><i style="width:100%;background:linear-gradient(90deg,var(--gold-a),rgba(212,175,55,.35))"></i></span><span class="jn">' + cnt(tot) + '</span></button>';
    JOURNEY.forEach(function (g) {
      var sum = 0; g[3].forEach(function (st) { sum += n0(B[st[0]]); });
      var gk = g[0] === 'door' ? 'delivered' : (g[0] === 'book' ? 'no_tracking' : JG[g[0]]);
      h += '<div class="tk-jg"><i style="background:' + g[2] + '"></i>' + esc(g[1]) + ' · ' + (g[3].length > 1 ? numBtn(gk, sum, Object.assign({ label: g[1] }, ctx)) : cnt(sum)) + ' · ' + pct(sum, tot) + '</div>';
      g[3].forEach(function (st) {
        var v = n0(B[st[0]]), w = tot ? Math.max(v ? 0.6 : 0, v / tot * 100) : 0;
        h += '<button type="button" class="tk-j' + (v ? '' : ' zero') + on(st[0]) + '" data-tkn="' + esc(JSON.stringify(Object.assign({ box: st[0] }, ctx))) + '"><span class="jl">' + esc(tileName(st[0])) + '<small>' + esc(st[1]) + '</small></span><span class="jb"><i style="width:' + w.toFixed(1) + '%;background:' + g[2] + '"></i></span><span class="jn">' + cnt(v) + '<small>' + pct(v, tot) + '</small></span></button>';
      });
    });
    el.innerHTML = h;
    bindNums(el);
    var js = q('tkJSum');
    if (js) {
      var bits = ['<b>' + cnt(tot) + '</b> orders'];
      JOURNEY.forEach(function (g) { var sm = 0; g[3].forEach(function (st) { sm += n0(B[st[0]]); }); if (sm || g[0] === 'door') bits.push('<i style="background:' + g[2] + '"></i>' + esc(g[1]) + ' <b>' + cnt(sm) + '</b> <small>' + pct(sm, tot) + '</small>'); });
      js.innerHTML = bits.join(' · ');
    }
    var jf = q('tkJFold');
    if (jf && !jf.__tk) { jf.__tk = 1; jf.addEventListener('toggle', function () { var c = jf.querySelector('.tk-car'), f = jf.querySelector('.tk-foldh'); if (c) c.textContent = jf.open ? '▾' : '▸'; if (f) f.textContent = jf.open ? 'fold' : 'see the bars'; }); }
  }
  /* the issues strip: only the boxes that are lit, with the order days they fall on — the rest stays folded at the end */
  function paintIssues(B, tot) {
    var el = q('tkIssues'), d = TK.data; if (!el || !d) return;
    var days = (d.days || []).slice().sort(function (a, b) { return a.day < b.day ? -1 : 1; });
    function where(key) {
      if (TK.day) return dowOf(TK.day) + ' ' + niceDay(TK.day);
      var p = []; days.forEach(function (r) { if (n0(r[key])) p.push(niceDay(r.day) + (n0(r[key]) > 1 ? ' ×' + cnt(r[key]) : '')); });
      return p.length > 6 ? p.slice(0, 5).join(', ') + ' +' + (p.length - 5) + ' more days' : p.join(', ');
    }
    var items = [];
    LATE_TILES.slice(1).forEach(function (t) { if (n0(B[t[0]])) items.push({ key: t[0], tone: 'bad', label: t[1], n: B[t[0]] }); });
    if (n0(B.risk)) items.push({ key: 'risk', tone: 'warn', label: 'At risk of missing the 10-day rule', n: B.risk });
    FLAG_TILES.forEach(function (t) { if (n0(B[t[0]])) items.push({ key: t[0], tone: t[3] === 'bad' ? 'bad' : 'warn', label: t[1], n: B[t[0]] }); });
    if (n0(B.ebay_cancelled)) items.push({ key: 'ebay_cancelled', tone: 'warn', label: 'Cancelled on eBay, not yellow in the book', n: B.ebay_cancelled });
    if (n0(B.ebay_missing)) items.push({ key: 'ebay_missing', tone: 'warn', label: 'Not found in eBay', n: B.ebay_missing });
    if (n0(B.not_in_book)) items.push({ key: 'not_in_book', tone: 'warn', label: 'eBay orders in no day tab of the books', n: B.not_in_book, ebay: true });
    if (n0(B.cancelled)) items.push({ key: 'cancelled', tone: 'warn', label: 'Cancelled (yellow / orange) rows taken out', n: B.cancelled });
    var h = '<div class="tk-iss' + (items.length ? '' : ' calm') + '"><span class="lbl">Issues</span>';
    if (!items.length) h += '<span class="calm-t"><b>None.</b> No courier alert, nothing set to miss the 10-day rule, and the book agrees with eBay' + (TK.day ? ' on this day' : ' across the span') + '.</span>';
    items.forEach(function (it) {
      var w = where(it.key);
      h += '<button class="tk-ib ' + it.tone + (it.key && TK.iss === it.key ? ' on' : '') + '"' + (it.key ? ' data-tkiss="' + it.key + '"' : '') + '><span class="n">' + cnt(it.n) + '</span><span class="t">' + esc(it.label) + '</span>' + (w ? '<span class="d">' + esc(w) + '</span>' : '') + '</button>';
    });
    h += '<span class="hint" style="margin-left:auto">press one: its orders open right here · the full grids are folded at the end of the page</span></div>';
    if (TK.iss && !items.some(function (it) { return it.key === TK.iss; })) TK.iss = '';
    if (TK.iss) h += '<div class="tk-isspanel" id="tkIssPanel"><div class="tk-empty" style="padding:8px 0"><span class="spinner" style="width:12px;height:12px"></span> reading…</div></div>';
    el.innerHTML = h;
    /* 5 Dec (owner): "make these interactive — press one and its data comes up in front of me" */
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkiss]'), function (b) {
      b.onclick = function () { var k = this.getAttribute('data-tkiss'); TK.iss = TK.iss === k ? '' : k; paintIssues(B, tot); };
    });
    if (TK.iss) {
      var k0 = TK.iss, it0 = items.filter(function (it) { return it.key === k0; })[0];
      if (it0.ebay) {
        /* eBay's own orders of the day(s) that sit in no day tab of any book: the engine lists their ids per day */
        var p0 = q('tkIssPanel'), ids = [];
        (TK.day ? [TK.day] : Object.keys(d.cuts || {})).sort().forEach(function (day) { var c = (d.cuts || {})[day]; if (!c || !c.total) return; (c.total.not_in_book_ids || []).forEach(function (x) { ids.push({ id: typeof x === 'string' ? x : x.id, account: typeof x === 'string' ? '' : x.account, day: day }); }); });
        var rowsH = ids.map(function (x) { return '<tr><td class="w"><b>' + esc(x.account || '—') + '</b></td><td class="w"><a class="mono" href="https://www.ebay.co.uk/sh/ord/details?orderid=' + encodeURIComponent(x.id) + '" target="_blank" rel="noopener noreferrer">' + esc(x.id) + ' ↗</a></td><td class="w">' + esc(dayTitle(x.day, d.today) + ' · ' + dowOf(x.day) + ' ' + niceDay(x.day)) + '</td></tr>'; }).join('');
        p0.innerHTML = '<div class="ih"><b>' + cnt(it0.n) + '</b> ' + esc(it0.label) + '<span>' + esc(TK.day ? dowOf(TK.day) + ' ' + niceDay(TK.day) : 'across the span') + (TK.account ? ' · ' + esc(TK.account) : ' · all accounts') + ' · eBay’s order list on the Pakistan-clock day, not found in that day’s tab or the two beside it</span><button class="x" data-tkissx="1">✕ close</button></div>' +
          (ids.length ? '<div class="tk-wrap"><table class="tk-rows"><thead><tr><th>Account</th><th>eBay order</th><th>Order day</th></tr></thead><tbody>' + rowsH + '</tbody></table></div>' + (ids.length < n0(it0.n) ? '<div class="tk-empty">The first ' + cnt(ids.length) + ' of ' + cnt(it0.n) + ' are listed.</div>' : '') : '<div class="tk-empty">The engine kept no ids for these.</div>');
        var xb0 = p0.querySelector('[data-tkissx]'); if (xb0) xb0.onclick = function () { TK.iss = ''; paintIssues(B, tot); };
        return;
      }
      fetchList(k0, function (L) {
        var p = q('tkIssPanel'); if (!p || TK.iss !== k0) return;
        var head = '<div class="ih"><b>' + cnt(it0.n) + '</b> ' + esc(it0.label) + '<span>' + esc(TK.day ? dowOf(TK.day) + ' ' + niceDay(TK.day) : 'across the span') + (TK.account ? ' · ' + esc(TK.account) : ' · all accounts') + '</span><button class="x" data-tkissx="1">✕ close</button></div>';
        /* 9 Dec: the issue lists (delivery failed, address problem…) carry the message bar too, so their buyers can be sent the scan replies */
        p.className = 'tk-isspanel tk-mscope';
        p.innerHTML = head + ((L.list || []).length && !L.err ? msgBar() : '') + groupHtml(k0, L, TK.data);
        var xb = p.querySelector('[data-tkissx]'); if (xb) xb.onclick = function () { TK.iss = ''; paintIssues(B, tot); };
      });
    }
  }
  function paintBoxes() { Array.prototype.forEach.call(document.querySelectorAll('[data-tkbox]'), function (b) { b.classList.toggle('on', b.getAttribute('data-tkbox') === TK.box); }); }

  /* ---------------- the day panel ---------------- */
  function kpi(v, t, s, tone, spec) {
    /* 5 Dec: a KPI with a spec is a button — the whole box opens its orders under the panel */
    if (spec && spec.box && n0(spec.n)) { var on = TK.drill && drillKey(TK.drill) === drillKey(spec) && TK.drill.sec === spec.sec; return '<button type="button" class="tk-kpi tk-n' + (tone ? ' ' + tone : '') + (on ? ' on' : '') + '" data-tkn="' + esc(JSON.stringify({ sec: spec.sec, from: spec.from, to: spec.to, account: spec.account || '', box: spec.box, label: t })) + '" title="press: these orders open below"><div class="v">' + v + '</div><div class="t">' + esc(t) + '</div>' + (s ? '<div class="s">' + s + '</div>' : '') + '</button>'; }
    return '<div class="tk-kpi' + (tone ? ' ' + tone : '') + '"><div class="v">' + v + '</div><div class="t">' + esc(t) + '</div>' + (s ? '<div class="s">' + s + '</div>' : '') + '</div>';
  }
  function paintPanel() {
    var d = TK.data, el = q('tkPanel'); if (!el) return;
    if (!TK.day || !d) { el.innerHTML = ''; return; }
    var T = d.day_row || { orders: 0 }, today = d.today, R = d.rules || {};
    var n = dayNo(TK.day, today);
    var h = '<div class="tk-panel"><div class="ph"><h3>' + esc(dayTitle(TK.day, today)) + '</h3><span class="d">' + esc(dowOf(TK.day) + ' ' + niceDay(TK.day)) + (TK.day === today ? ' · today' : '') + (n === n0(R.delivered_days) ? ' · final day of the ' + n0(R.delivered_days) + '-day rule' : (n > n0(R.delivered_days) ? ' · past the ' + n0(R.delivered_days) + '-day rule' : ' · day ' + n + ' of ' + n0(R.delivered_days))) + (TK.account ? ' · ' + esc(TK.account) : ' · all accounts') + '</span><button class="x" id="tkPanelX">close ✕</button></div>';
    /* the tally */
    var rowsNoteS = n0(T.book_rows) > n0(T.orders) + n0(T.cancelled) ? (cnt(T.book_rows) + ' rows in the tab' + (n0(T.book_rows) - n0(T.orders) - n0(T.cancelled) ? ', an order on two rows counts once' : '')) : (cnt(T.book_rows) + ' rows in the tab');
    var PX = { sec: 'panel', from: TK.day, to: TK.day, account: TK.account }, S = function (box, n) { return Object.assign({ box: box, n: n }, PX); };
    h += '<div class="tk-kpis">' +
      kpi(cnt(T.orders), 'orders of the day', rowsNoteS + (n0(T.cancelled) ? ' · <b>' + cnt(T.cancelled) + '</b> yellow / orange (cancelled) taken out' : ''), '', S('orders', T.orders)) +
      kpi(cnt(T.ebay_orders), 'eBay orders of the day', (n0(T.ebay_orders) ? (n0(T.not_in_book) ? '<b style="color:var(--warn)">' + cnt(T.not_in_book) + '</b> in no day tab of the books' : 'every one is in the books') : 'the engine has no eBay orders for this day'), n0(T.ebay_orders) && !n0(T.not_in_book) ? 'ok' : (n0(T.not_in_book) ? 'warn' : 'dim'), S('not_in_book', T.not_in_book)) +
      kpi(cnt(T.ebay_ok) + '<span style="font-size:11px;color:var(--text-3);font-weight:700;margin-left:5px">' + pct(T.ebay_ok, T.orders) + '</span>', 'book rows found in eBay', (n0(T.ebay_cancelled) ? '<b style="color:var(--warn)">' + cnt(T.ebay_cancelled) + '</b> cancelled on eBay, not yellow' : '') + (n0(T.ebay_missing) ? (n0(T.ebay_cancelled) ? ' · ' : '') + '<b style="color:var(--warn)">' + cnt(T.ebay_missing) + '</b> not in eBay' : ''), n0(T.ebay_cancelled) || n0(T.ebay_missing) ? 'warn' : 'ok', S(n0(T.ebay_missing) ? 'ebay_missing' : (n0(T.ebay_cancelled) ? 'ebay_cancelled' : 'ebay_ok'), n0(T.ebay_missing) || n0(T.ebay_cancelled) || n0(T.ebay_ok))) +
      kpi(cnt(T.delivered) + '<span style="font-size:11px;color:var(--text-3);font-weight:700;margin-left:5px">' + pct(T.delivered, T.orders) + '</span>', 'delivered', 'the courier’s scan says so', 'ok', S('delivered', T.delivered)) +
      kpi(cnt(T.in_uk), 'in the UK, not yet delivered', cnt(T.out_for_delivery) + ' out for delivery · ' + cnt(T.local) + ' local · ' + cnt(T.national) + ' national', '', S('in_uk', T.in_uk)) +
      kpi(cnt(n0(T.left_china) + chinaOf(T)), 'not in the UK yet', cnt(T.left_china) + ' flying · ' + cnt(chinaOf(T)) + ' in China', n0(T.left_china) + chinaOf(T) ? 'warn' : 'dim', S('not_uk', n0(T.left_china) + chinaOf(T))) +
      kpi(cnt(T.problems), 'courier alerts', n0(T.problems) ? FLAG_TILES.filter(function (f) { return n0(T[f[0]]); }).map(function (f) { return cnt(T[f[0]]) + ' ' + f[1].toLowerCase(); }).join(' · ') : 'none', n0(T.problems) ? 'warn' : 'dim', S('problems', T.problems)) +
      kpi(cnt(T.no_tracking), 'no tracking in the book', n0(T.no_tracking) ? 'rows still without a number' : 'every order has a number', n0(T.no_tracking) ? 'warn' : 'dim', S('no_tracking', T.no_tracking)) +
      kpi(cnt(T.late_risk), 'will miss the 10-day rule', n0(T.late_risk) ? lateWhy(T) : 'none', n0(T.late_risk) ? 'bad' : 'dim', S('late_risk', T.late_risk)) +
      kpi(cnt(T.risk), 'at risk', n0(T.risk) ? riskWhy(T) : 'none', n0(T.risk) ? 'warn' : 'dim', S('risk', T.risk)) +
    '</div><div class="tk-drill" id="tkDrill_panel"></div>';
    /* the stage bar */
    var o = n0(T.orders);
    var seg = [['Delivered', T.delivered, C.delivered], ['In the UK', T.in_uk, C.uk], ['Flying', T.left_china, C.flying], ['In China', chinaOf(T), C.china], ['No tracking', T.no_tracking, C.none]];
    h += '<div class="tk-stack">' + seg.map(function (s) { return n0(s[1]) && o ? '<i style="width:' + (n0(s[1]) / o * 100).toFixed(1) + '%;background:' + s[2] + '" title="' + esc(s[0] + ' ' + cnt(s[1])) + '"></i>' : ''; }).join('') + '</div>' +
      '<div class="tk-legend">' + seg.map(function (s) { return '<span><i style="background:' + s[2] + '"></i><b>' + cnt(s[1]) + '</b> ' + esc(s[0]) + ' ' + pct(s[1], o) + '</span>'; }).join('') + '</div>';
    /* account chips of the day */
    var DA = d.day_accounts || [], names = acctNames(d), byA = {}; DA.forEach(function (a) { byA[a.account] = a; });
    h += '<div class="tk-chips" style="margin:2px 0 8px"><span class="tk-lbl">Account</span><button class="tk-chip' + (!TK.account ? ' on' : '') + '" data-tkpa="">All accounts<span class="k">' + cnt(T.orders) + '</span></button>' +
      names.map(function (a) { var c = byA[a]; return '<button class="tk-chip' + (TK.account === a ? ' on' : '') + '" data-tkpa="' + esc(a) + '">' + esc(a) + '<span class="k">' + (c ? cnt(c.orders) + (n0(c.delivered) ? ' · ' + cnt(c.delivered) + ' ✓' : '') : '0') + '</span></button>'; }).join('') + '</div>';
    if (!TK.account) h += missingHtml(d, { accounts: DA });
    /* the charts of the day */
    h += '<div class="tk-split"><div class="tk-cbox"><div class="ct">Delivered by day — of the day’s ' + cnt(T.orders) + ' orders, how many had reached the door by each day</div><div id="tkCurve"><div class="tk-empty" style="padding:6px 0">drawing…</div></div></div>' +
      '<div class="tk-cbox"><div class="ct">Account to account — where the day’s parcels are <span class="hint">press a number: those orders open under the KPIs</span></div>' + acctTable(DA, T, 'data-tkpa2', '', PX) + '</div></div>';
    /* the groups */
    h += '<div class="tk-sec" style="margin-top:4px">Every order of the day, by where its parcel is <span class="hint">press a group: its orders open with their trackings · press an order’s number to open it in eBay, the tracking to open the courier page</span></div><div class="tk-grps">';
    GROUPS.forEach(function (g) {
      var v = n0(T[g[0]]), z = !v;
      h += '<div class="tk-grp' + (z ? ' zero' : '') + (TK.grp[g[0]] ? ' open' : '') + '" data-tkg="' + g[0] + '"><button class="gh" data-tkgh="' + g[0] + '"><span class="sw" style="background:' + g[2] + '"></span><span class="gl">' + esc(g[1]) + '</span><span class="gs">' + esc(g[3]) + '</span><span class="gn">' + cnt(v) + '</span><span class="gp">' + (g[0] === 'cancelled' || g[0] === 'ebay_cancelled' || g[0] === 'ebay_missing' ? '' : pct(v, o)) + '</span><span class="car">▶</span></button><div class="gb" id="tkg_' + g[0] + '"></div></div>';
    });
    h += '</div></div>';
    el.innerHTML = h;
    bindNums(el);
    q('tkPanelX').onclick = function () { openDay(TK.day); };
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkpa],[data-tkpa2]'), function (b) { b.onclick = function () { TK.grp = {}; pick({ account: this.getAttribute('data-tkpa') !== null ? this.getAttribute('data-tkpa') : this.getAttribute('data-tkpa2') }); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkgh]'), function (b) {
      b.onclick = function () {
        var k = this.getAttribute('data-tkgh'), box = el.querySelector('[data-tkg="' + k + '"]');
        if (box.classList.contains('zero')) return;
        TK.grp[k] = !TK.grp[k]; box.classList.toggle('open', !!TK.grp[k]);
        if (TK.grp[k]) fillGroup(k);
      };
    });
    GROUPS.forEach(function (g) { if (TK.grp[g[0]] && n0(T[g[0]])) fillGroup(g[0]); });
    /* the curve needs the delivered list */
    if (n0(T.delivered)) fetchList('delivered', function (L) { var c = q('tkCurve'); if (c) c.innerHTML = curveSvg(L.list, T, d); }); else { var c0 = q('tkCurve'); if (c0) c0.innerHTML = '<div class="tk-empty" style="padding:6px 0">Nothing delivered yet.</div>'; }
  }
  function lateWhy(T) { var p = []; if (n0(T.late_past)) p.push(cnt(T.late_past) + ' past the rule'); if (n0(T.late_not_uk)) p.push(cnt(T.late_not_uk) + ' not in the UK on day 9+'); if (n0(T.late_no_courier)) p.push(cnt(T.late_no_courier) + ' in the UK, no courier'); if (n0(T.late_day10)) p.push(cnt(T.late_day10) + ' final day, not delivered by 20:00'); return p.join(' · '); }
  function riskWhy(T) { var p = []; if (n0(T.risk_not_uk)) p.push(cnt(T.risk_not_uk) + ' day 7-8, not in the UK'); if (n0(T.risk_no_courier)) p.push(cnt(T.risk_no_courier) + ' in the UK, no courier yet'); if (n0(T.risk_national)) p.push(cnt(T.risk_national) + ' final day, national after noon'); return p.join(' · '); }
  function notUkOf(r) { return n0(r.left_china) + chinaOf(r); }
  /* one account per row, the same eight figures everywhere (the day panel and the combined card) */
  function acctTable(rows, total, attr, sel, ctx) {
    if (!rows || !rows.length) return '<div class="tk-empty" style="padding:6px 0">No accounts here.</div>';
    var list = rows.slice().sort(function (a, b) { return n0(b.orders) - n0(a.orders) || (a.account < b.account ? -1 : 1); });
    /* 5 Dec: every cell is a button for exactly that account and column (ctx = the days and the section) */
    function N(box, v, a, isT) { if (!ctx) return cnt(v); return numBtn(box, v, { sec: ctx.sec, from: ctx.from, to: ctx.to, account: isT ? (ctx.account || '') : a.account }); }
    function tr(a, isT) {
      var o = n0(a.orders), dp = o ? Math.round(n0(a.delivered) / o * 100) : 0;
      return '<tr class="' + (isT ? 'tot' : (attr ? 'pick' : '')) + (!isT && sel && sel === a.account ? ' on' : '') + '"' + (attr && !isT ? ' ' + attr + '="' + esc(a.account) + '"' : '') + '><td><b>' + esc(isT ? 'All accounts' : a.account) + '</b></td>' +
        '<td><b>' + N('orders', o, a, isT) + '</b></td>' +
        '<td class="' + (o ? 'ok' : 'dim') + '"><span class="bar"><i style="width:' + dp + '%"></i></span>' + N('delivered', a.delivered, a, isT) + ' <span style="color:var(--text-3);font-weight:700">' + (o ? dp + '%' : '—') + '</span></td>' +
        '<td class="' + (inUkOf(a) ? '' : 'dim') + '">' + N('in_uk', inUkOf(a), a, isT) + '</td>' +
        '<td class="' + (notUkOf(a) ? 'warn' : 'dim') + '">' + N('not_uk', notUkOf(a), a, isT) + '</td>' +
        '<td class="' + (n0(a.no_tracking) ? 'warn' : 'dim') + '">' + N('no_tracking', a.no_tracking, a, isT) + '</td>' +
        '<td class="' + (n0(a.problems) ? 'warn' : 'dim') + '">' + N('problems', a.problems, a, isT) + '</td>' +
        '<td class="' + (n0(a.risk) ? 'warn' : 'dim') + '">' + N('risk', a.risk, a, isT) + '</td>' +
        '<td class="' + (n0(a.late_risk) ? 'bad' : 'dim') + '">' + N('late_risk', a.late_risk, a, isT) + '</td></tr>';
    }
    return '<div class="tk-wrap"><table class="tk-at"><thead><tr><th>Account</th><th>Orders</th><th>Delivered</th><th>In the UK</th><th>Not in UK</th><th>No trk</th><th>Alerts</th><th>At risk</th><th>Will miss</th></tr></thead><tbody>' +
      list.map(function (a) { return tr(a, false); }).join('') + (total && list.length > 1 ? tr(total, true) : '') + '</tbody></table></div>' +
      '<div class="tk-note" style="margin:6px 0 0;font-size:11px">Delivered = the courier’s scan · In the UK = arrived, customs, national, local, out for delivery · Not in UK = flying, in China, no scan yet · Alerts = courier alerts · At risk = may miss the 10-day rule · Will miss = will not clear it' + (ctx ? ' · press a number: exactly those orders open' : '') + (attr ? ' · press an account name to open it' : '') + '</div>';
  }
  /* ---------------- 17 Dec (owner): Fastest listings ----------------
     every listing's delivered-by-day curve over finished order days; best / second best tiers; account and tier boxes;
     a press opens that listing's curve (against the fleet's) and how long each leg takes */
  var TF = { days: 60, acct: '', side: 'fast', tier: 'all', min: 5, move: 'any', data: null, busy: false, open: '', err: '' };
  /* 17 Dec (owner, second + third word): the tier is the day by which EVERY finished order of the listing was delivered.
     Fastest: best = all by day 7, second = 8, third = 9, fourth = 10. Slowest: all by day 11, 12, 13, 14–15, and 'later'
     = not all delivered by day 15 (some past day 15, or never). The owner picks Fastest, Slowest or Both. */
  var TF_FAST = [['best', 'Best · all by day 7', 'best'], ['second', 'Second · all by day 8', 'second'], ['third', 'Third · all by day 9', 'third'], ['fourth', 'Fourth · all by day 10', 'fourth']];
  var TF_SLOW = [['slow11', 'Slow · all by day 11', 'day 11'], ['slow12', 'Slower · all by day 12', 'day 12'], ['slow13', 'Slower still · all by day 13', 'day 13'], ['slow15', 'Worst · all by day 14–15', 'day 14–15'], ['later', 'Not all by day 15', 'later']];
  var TF_FAST_KEYS = { best: 1, second: 1, third: 1, fourth: 1 };
  function tfTiers() { return TF.side === 'fast' ? TF_FAST : TF.side === 'slow' ? TF_SLOW : TF_FAST.concat(TF_SLOW); }
  function tfPill(t) {
    var m = { best: 'pill ok', second: 'pill ok', third: 'pill warn', fourth: 'pill warn', slow11: 'pill warn', slow12: 'pill bad', slow13: 'pill bad', slow15: 'pill bad', later: 'pill bad' };
    var lbl = { best: 'best', second: 'second', third: 'third', fourth: 'fourth', slow11: 'slow', slow12: 'slower', slow13: 'slower still', slow15: 'worst', later: 'not all by 15' };
    return '<span class="' + (m[t] || 'pill') + '">' + (lbl[t] || t) + '</span>';
  }
  function fmtDay(ymd) { try { var dt = new Date(ymd + 'T12:00:00Z'); return dt.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', timeZone: 'UTC' }); } catch (e) { return ymd; } }
  function fastValuedLine(d) {
    var v = d.valued || {};
    var last = v.last_at ? new Date(v.last_at).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) + ' UK' : 'not yet';
    var fr = new Date(d.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) + ' UK';
    /* 17 Dec (owner): the valuation clock folded into a small drop-down at the side; the summary is one short line */
    return '<details class="tk-fold tk-vclock"' + (TF.clockOpen ? ' open' : '') + '><summary><span class="tk-dot"></span>Valuation · next <b>' + esc(v.next || '—') + '</b><span class="tk-foldh">' + (TF.clockOpen ? 'fold' : 'details') + '</span></summary>' +
      '<div class="tk-fresh"><div><b>Re-valued</b> every day at 00:00, 12:00 and 17:00 UK</div><div><b>Last valued</b> ' + esc(last) + '</div>' + (v.next ? '<div><b>Next</b> ' + esc(v.next) + '</div>' : '') +
      '<div><b>Figures refreshed</b> ' + fr + ' <span class="hint">(between valuations the figures refresh every 10 minutes)</span></div></div></details>';
  }
  function tfMove(x) {
    var was = function () { return x.prev_tier === 'later' ? 'not all by 15' : 'day ' + x.prev_all_by; };
    if (x.move === 'new') return '<span class="pill" style="color:var(--gold-a);border-color:var(--gold-a)">new</span>';
    if (x.move === 'up') return '<span class="pill ok">▲ improved</span> <span class="hint">was ' + was() + '</span>';
    if (x.move === 'down') return '<span class="pill bad">▼ worsened</span> <span class="hint">was ' + was() + '</span>';
    return '<span class="hint">same' + (x.prev_n != null && x.prev_n !== x.n ? ' · ' + (x.n - x.prev_n > 0 ? '+' : '') + (x.n - x.prev_n) + ' orders' : '') + '</span>';
  }
  function fastLoad(fresh) {
    var el = q('tkFast'); if (!el) return;
    if (TF.busy) return; TF.busy = true;
    if (!TF.data) el.innerHTML = '<div class="tk-empty"><span class="spinner" style="width:12px;height:12px"></span> reading every listing’s deliveries…</div>';
    api('trackingListingSpeed', { days: TF.days, _fresh: fresh ? 1 : 0 }).then(function (d) { TF.busy = false; TF.data = d; TF.err = ''; fastPaint(); })
      ['catch'](function (e) {
        TF.busy = false; TF.err = String((e && e.message) || e);
        /* a first-ever read is finished behind the answer: ask again shortly instead of showing an error */
        if (/being read|taking long/i.test(TF.err) && (TF.tries || 0) < 6) { TF.tries = (TF.tries || 0) + 1; setTimeout(function () { fastLoad(false); }, 4000); return; }
        fastPaint();
      });
  }
  function fastCurveSvg(pct, fleet, side) {
    var W = 560, H = 180, L = 34, Rr = 14, Tt = 20, B = 26, maxD = 16;
    function X(a) { return L + (a - 1) * (W - L - Rr) / (maxD - 1); }
    function Y(v) { return H - B - (v / 100) * (H - B - Tt); }
    var grid = '';
    [25, 50, 75, 100].forEach(function (p) { var gy = Y(p); grid += '<line class="gridln" x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - Rr) + '" y2="' + gy.toFixed(1) + '"/><text class="axis" x="2" y="' + (gy + 3).toFixed(1) + '">' + p + '%</text>'; });
    var fastDay = function (t) { return t >= 7 && t <= 10; }, slowDay = function (t) { return t >= 11 && t <= 15; };
    var ticks = ''; for (var t = 1; t <= maxD; t++) ticks += '<text class="axis" x="' + X(t).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle"' + (fastDay(t) ? ' style="fill:var(--gold-a);font-weight:800"' : slowDay(t) ? ' style="fill:' + C.bad + ';font-weight:800"' : '') + '>' + t + '</text>';
    var ln = function (d, lbl, col) { return '<line x1="' + X(d).toFixed(1) + '" y1="' + Tt + '" x2="' + X(d).toFixed(1) + '" y2="' + (H - B) + '" stroke="' + col + '" stroke-width="1" stroke-dasharray="3 3" opacity=".7"/><text class="axis" x="' + (X(d) + 3).toFixed(1) + '" y="' + (Tt + 8) + '" style="fill:' + col + '">' + lbl + '</text>'; };
    var marks = side === 'slow' ? ln(11, '11', C.bad) + ln(12, '12', C.bad) + ln(13, '13', C.bad) + ln(15, '15', C.bad)
      : side === 'fast' ? ln(7, 'best', 'var(--gold-a)') + ln(8, '2nd', 'var(--gold-a)') + ln(9, '3rd', 'var(--gold-a)') + ln(10, '4th', 'var(--gold-a)')
      : ln(7, 'best', 'var(--gold-a)') + ln(10, '4th', 'var(--gold-a)') + ln(15, '15', C.bad);
    var pts = []; for (var a = 1; a <= maxD; a++) pts.push({ x: X(a), y: Y(pct[a - 1] || 0), label: Math.round(pct[a - 1] || 0) + '%', title: 'by day ' + a + ': ' + (pct[a - 1] || 0) + '% delivered' });
    var fl = fleet ? '<path d="M' + fleet.slice(0, maxD).map(function (v, i) { return X(i + 1).toFixed(1) + ',' + Y(v).toFixed(1); }).join(' L') + '" fill="none" stroke="var(--text-3)" stroke-width="1.4" stroke-dasharray="4 3"/>' : '';
    var area = 'M' + pts.map(function (p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' L') + ' L' + pts[pts.length - 1].x.toFixed(1) + ',' + (H - B) + ' L' + pts[0].x.toFixed(1) + ',' + (H - B) + ' Z';
    var col = side === 'slow' ? C.bad : C.delivered, fill = side === 'slow' ? 'rgba(229,83,61,.14)' : 'rgba(79,191,106,.14)';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '">' + grid + marks + ticks + fl + '<path d="' + area + '" fill="' + fill + '"/>' +
      (typeof chartLineSeries === 'function' ? chartLineSeries(pts, { color: col, ink: side === 'slow' ? '#fff' : '#04120b', fontSize: 9, minGap: 30, nudge: -11, width: 2.2 }) : '') + '</svg>' +
      '<div class="tk-legend" style="margin-top:4px"><span><i style="background:' + col + '"></i>this listing: delivered by day N (day 1 = the order day)</span>' + (fleet ? '<span><i style="background:var(--text-3)"></i>every listing (dashed)</span>' : '') + '</div>';
  }
  function fastPaint() {
    var el = q('tkFast'); if (!el) return;
    var d = TF.data;
    if (!d) { el.innerHTML = TF.err ? '<div class="tk-err"><b>Not read.</b> ' + esc(TF.err) + ' <button class="minibtn" id="tkFastRe">Try again</button></div>' : ''; var r0 = q('tkFastRe'); if (r0) r0.onclick = function () { fastLoad(true); }; return; }
    var tiers = tfTiers(), tierOk = {}; tiers.forEach(function (t) { tierOk[t[0]] = 1; });
    if (TF.tier !== 'all' && !tierOk[TF.tier]) TF.tier = 'all';
    var sideOf = function (x) { return TF_FAST_KEYS[x.tier] ? 'fast' : 'slow'; };
    var all = (d.list || []).filter(function (x) { return x.n >= TF.min && x.tier; });
    var pool = all.filter(function (x) { return tierOk[x.tier]; });
    var inAcct = pool.filter(function (x) { return !TF.acct || x.account === TF.acct; });
    var shown = inAcct.filter(function (x) { return (TF.tier === 'all' || x.tier === TF.tier) && (TF.move === 'any' || (x.move || 'same') === TF.move); });
    var nM = {}; inAcct.forEach(function (x) { var m = x.move || 'same'; nM[m] = (nM[m] || 0) + 1; });
    /* fastest first on the fast side; the worst first on the slow side; both: fastest down to the worst */
    var rank = function (x) { return x.tier === 'later' ? 99 : x.all_by; };
    shown.sort(function (a, b) { return TF.side === 'slow' ? (rank(b) - rank(a)) || (a.pct[14] - b.pct[14]) || (b.n - a.n) : (rank(a) - rank(b)) || (b.pct[6] - a.pct[6]) || (b.n - a.n); });
    var nT = {}; inAcct.forEach(function (x) { nT[x.tier] = (nT[x.tier] || 0) + 1; });
    var nFast = all.filter(function (x) { return TF_FAST_KEYS[x.tier] && (!TF.acct || x.account === TF.acct); }).length, nSlow = all.filter(function (x) { return !TF_FAST_KEYS[x.tier] && (!TF.acct || x.account === TF.acct); }).length;
    var chip = function (on, attr, label) { return '<button class="tk-chip' + (on ? ' on' : '') + '" ' + attr + '>' + label + '</button>'; };
    var accts = {}; pool.forEach(function (x) { accts[x.account] = (accts[x.account] || 0) + 1; });
    var h = '<div class="tk-chips" style="flex-wrap:wrap;gap:6px;margin-bottom:6px"><span class="tk-lbl">Show</span>' +
      chip(TF.side === 'fast', 'data-tf-side="fast"', 'Fastest · all delivered by day 7–10 <b>' + nFast + '</b>') +
      chip(TF.side === 'slow', 'data-tf-side="slow"', 'Slowest · all delivered by day 11–15 or later <b>' + nSlow + '</b>') +
      chip(TF.side === 'both', 'data-tf-side="both"', 'Both <b>' + (nFast + nSlow) + '</b>') + '</div>' +
      '<div class="tk-chips" style="flex-wrap:wrap;gap:6px;margin-bottom:6px"><span class="tk-lbl">' + (TF.side === 'slow' ? 'Slowness' : 'Speed') + '</span>' +
      tiers.map(function (t) { return chip(TF.tier === t[0], 'data-tf-tier="' + t[0] + '"', t[1] + ' <b>' + (nT[t[0]] || 0) + '</b>'); }).join('') +
      chip(TF.tier === 'all', 'data-tf-tier="all"', 'All <b>' + inAcct.length + '</b>') + '</div>' +
      '<div class="tk-chips" style="flex-wrap:wrap;gap:6px;margin-bottom:6px"><span class="tk-lbl">Account</span>' + chip(!TF.acct, 'data-tf-acct=""', 'All accounts <b>' + pool.length + '</b>') +
      Object.keys(accts).sort().map(function (a) { return chip(TF.acct === a, 'data-tf-acct="' + esc(a) + '"', esc(a) + ' <b>' + accts[a] + '</b>'); }).join('') + '</div>' +
      /* 17 Dec (owner, fourth word): what moved since the last valued day; the valuation clock */
      (d.since ? '<div class="tk-chips" style="flex-wrap:wrap;gap:6px;margin-bottom:6px"><span class="tk-lbl">Since ' + esc(fmtDay(d.since)) + '</span>' +
        chip(TF.move === 'any', 'data-tf-move="any"', 'Any <b>' + inAcct.length + '</b>') + chip(TF.move === 'new', 'data-tf-move="new"', 'New <b>' + (nM['new'] || 0) + '</b>') +
        chip(TF.move === 'up', 'data-tf-move="up"', 'Improved <b>' + (nM.up || 0) + '</b>') + chip(TF.move === 'down', 'data-tf-move="down"', 'Worsened <b>' + (nM.down || 0) + '</b>') +
        chip(TF.move === 'same', 'data-tf-move="same"', 'Unchanged <b>' + (nM.same || 0) + '</b>') + '</div>' : '') +
      '<div class="tk-chips" style="flex-wrap:wrap;gap:6px;margin-bottom:8px"><span class="tk-lbl">Order days</span>' + [30, 60, 90].map(function (n) { return chip(TF.days === n, 'data-tf-days="' + n + '"', 'last ' + n); }).join('') +
      '<span class="tk-lbl" style="margin-left:10px">At least</span>' + [3, 5, 10, 20].map(function (n) { return chip(TF.min === n, 'data-tf-min="' + n + '"', n + ' orders'); }).join('') +
      '<span class="tk-freshbox" style="margin-left:auto">' + fastValuedLine(d) + '</span>' +
      '</div>' +
      /* 17 Dec (owner): the span / every-listing line folded into a drop-down, opened only when he wants it */
      '<details class="tk-fcard" style="margin:0 0 8px;border:1px solid var(--gold-line);border-radius:10px;padding:0 10px"><summary class="hd" style="padding:6px 0;font-size:11.5px"><span class="tk-car"></span>About these figures <span class="hint">orders placed ' + esc(d.from) + ' to ' + esc(d.to) + ' · every listing together</span></summary>' +
      '<div style="padding:4px 0 10px"><div class="hint" style="margin-bottom:6px">Every listing together, ' + Number(d.fleet.n).toLocaleString('en-GB') + ' finished orders with a tracking number, placed ' + esc(d.from) + ' to ' + esc(d.to) + ' (day 1 = the order day, UK; only order days whose day 15 is over). Cancelled orders are left out. A listing’s tier is the day by which every one of its orders was delivered; an order never delivered counts as “not all by day 15”.</div>' +
      '<div class="tk-wrap"><table class="tk-at"><thead><tr>' + [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(function (i) { return '<th>By day ' + i + '</th>'; }).join('') + '</tr></thead><tbody><tr>' + [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(function (i) { return '<td>' + Math.round(d.fleet.pct[i - 1] || 0) + '%</td>'; }).join('') + '</tr></tbody></table></div></div></details>';
    var dropped = (d.dropped || []).filter(function (x) { return x.n >= TF.min && (!TF.acct || x.account === TF.acct); });
    if (dropped.length) {
      h += '<details class="tk-fcard" style="margin:0 0 8px;border:1px solid var(--gold-line);border-radius:10px;padding:0 10px"><summary class="hd" style="padding:6px 0;font-size:11.5px"><span class="tk-car"></span>Dropped since ' + esc(fmtDay(d.since)) + ' <b>' + dropped.length + '</b> <span class="hint">listings that were valued then but have no finished order in the window now</span></summary>' +
        '<div style="padding:4px 0 10px"><div class="tk-wrap"><table class="tk-at"><thead><tr><th style="text-align:left">Listing</th><th>Account</th><th>Orders then</th><th>Was</th></tr></thead><tbody>' +
        dropped.slice(0, 100).map(function (x) { return '<tr><td style="text-align:left">' + esc(x.title || ('item ' + x.item_id)) + ' <span class="hint">' + esc(x.item_id) + '</span></td><td>' + esc(x.account) + '</td><td>' + x.n + '</td><td>' + tfPill(x.tier) + '</td></tr>'; }).join('') + '</tbody></table></div></div></details>';
    }
    var cols = TF.side === 'slow' ? [10, 11, 12, 13, 14, 15] : TF.side === 'fast' ? [5, 6, 7, 8, 9, 10] : [7, 8, 9, 10, 11, 13, 15];
    if (!shown.length) { h += '<div class="tk-empty">No listing with ' + TF.min + '+ finished orders falls in this tier' + (TF.acct ? ' on ' + esc(TF.acct) : '') + '. Lower “At least”, pick another tier, or a longer span.</div>'; }
    else {
      h += '<div class="tk-wrap"><table class="tk-at tk-fast"><thead><tr><th></th><th style="text-align:left">Listing</th><th>Account</th><th>Orders</th>' + cols.map(function (i) { return '<th>Day ' + i + '</th>'; }).join('') + '<th>Typical day</th><th>Every order by</th><th>Tier</th>' + (d.since ? '<th>Since ' + esc(fmtDay(d.since)) + '</th>' : '') + '</tr></thead><tbody>';
      shown.slice(0, 300).forEach(function (x) {
        var pc = function (i) { var v = x.pct[i - 1] || 0; return '<td class="' + (v >= 100 ? 'ok' : v >= 50 ? '' : 'mute') + '">' + Math.round(v) + '%</td>'; };
        var isOpen = TF.open === x.item_id, sd = sideOf(x);
        var everyBy = x.tier === 'later' ? (x.undelivered ? x.undelivered + ' never' + (x.max_day > 15 ? ', last day ' + x.max_day : '') : 'day ' + x.max_day) : 'day ' + x.all_by;
        h += '<tr class="tk-frow' + (isOpen ? ' on' : '') + '" data-tf-open="' + esc(x.item_id) + '" style="cursor:pointer"><td>' + (x.image ? '<img src="' + esc(x.image) + '" alt="" style="width:34px;height:34px;object-fit:cover;border-radius:6px">' : '') + '</td>' +
          '<td style="text-align:left;max-width:380px"><div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(x.title || ('item ' + x.item_id)) + '</div><div class="hint">' + esc(x.item_id) + (x.status && !/active/i.test(x.status) ? ' · ' + esc(x.status) : '') + '</div></td>' +
          '<td>' + esc(x.account) + '</td><td>' + x.n + '</td>' + cols.map(pc).join('') +
          '<td>' + (x.med_delivered != null ? 'day ' + x.med_delivered : '–') + '</td>' +
          '<td><b' + (sd === 'slow' ? ' style="color:' + C.bad + '"' : '') + '>' + everyBy + '</b></td>' +
          '<td>' + tfPill(x.tier) + '</td>' + (d.since ? '<td>' + tfMove(x) + '</td>' : '') + '</tr>';
        if (isOpen) {
          var leg = function (l, v, s) { return '<div class="tk-fleg"><div class="l">' + l + '</div><div class="v">' + (v != null ? 'day ' + v : '–') + '</div><div class="s">' + s + '</div></div>'; };
          var days16 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
          h += '<tr class="tk-fdet"><td colspan="' + (cols.length + 8) + '"><div class="tk-split"><div class="tk-cbox"><div class="ct">Delivered by day — of this listing’s ' + x.n + ' finished orders, how many had reached the door by each day</div>' + fastCurveSvg(x.pct, d.fleet.pct, sd) + '</div>' +
            '<div class="tk-cbox"><div class="ct">How long each leg takes · typical (median) day, day 1 = the order day</div><div class="tk-flegs">' +
            leg('Dispatched on eBay', x.med_dispatch, 'tracking number uploaded') + leg('First courier scan', x.med_first_scan, 'the parcel is with the courier') + leg('Arrived in the UK', x.med_uk, 'landed / with the UK courier') + leg('Delivered', x.med_delivered, x.delivered + ' of ' + x.n + ' delivered' + (x.undelivered ? ', ' + x.undelivered + ' never' : '')) + '</div>' +
            '<div class="tk-wrap"><table class="tk-at" style="margin-top:10px"><thead><tr>' + days16.map(function (i) { return '<th>Day ' + i + '</th>'; }).join('') + '</tr></thead><tbody><tr>' + days16.map(function (i) { return '<td>' + Math.round(x.pct[i - 1] || 0) + '%</td>'; }).join('') + '</tr></tbody></table></div>' +
            (x.late_n ? '<div class="tk-note" style="margin-top:8px">Not delivered by day 10: ' + x.late_n + ' order' + (x.late_n === 1 ? '' : 's') + (x.undelivered ? ' (' + x.undelivered + ' never delivered)' : '') + ' — ' + x.late.map(esc).join(', ') + (x.late_n > x.late.length ? ' …' : '') + '</div>' : '<div class="tk-note" style="margin-top:8px">Every finished order of this listing was delivered by day 10.</div>') +
            '<div class="tk-note"><a href="https://www.ebay.co.uk/itm/' + esc(x.item_id) + '" target="_blank" rel="noopener">Open the listing on eBay</a></div></div></div></td></tr>';
        }
      });
      h += '</tbody></table></div>' + (shown.length > 300 ? '<div class="tk-note">First 300 of ' + shown.length + ' shown.</div>' : '');
    }
    el.innerHTML = h;
    if (!el.__tfc) { el.__tfc = 1; el.addEventListener('toggle', function (ev) { var dt = ev.target; if (!dt || !dt.classList || !dt.classList.contains('tk-vclock')) return; TF.clockOpen = dt.open; var hh = dt.querySelector('.tk-foldh'); if (hh) hh.textContent = dt.open ? 'fold' : 'details'; }, true); }
    Array.prototype.forEach.call(el.querySelectorAll('[data-tf-side]'), function (b) { b.onclick = function () { TF.side = this.getAttribute('data-tf-side'); TF.tier = 'all'; TF.open = ''; fastPaint(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-tf-tier]'), function (b) { b.onclick = function () { TF.tier = this.getAttribute('data-tf-tier'); fastPaint(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-tf-move]'), function (b) { b.onclick = function () { TF.move = this.getAttribute('data-tf-move'); fastPaint(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-tf-acct]'), function (b) { b.onclick = function () { TF.acct = this.getAttribute('data-tf-acct'); fastPaint(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-tf-min]'), function (b) { b.onclick = function () { TF.min = Number(this.getAttribute('data-tf-min')); fastPaint(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-tf-days]'), function (b) { b.onclick = function () { TF.days = Number(this.getAttribute('data-tf-days')); TF.data = null; fastLoad(false); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-tf-open]'), function (b) { b.onclick = function () { var id = this.getAttribute('data-tf-open'); TF.open = TF.open === id ? '' : id; fastPaint(); }; });
  }
  /* ---------------- 17 Dec (owner, fifth word): Supplier problems ----------------
     every listing that sold in the last 28 days, its three supplier links and what each link is doing: live, gone
     (page deleted), nouk (page exists but cannot ship to the UK — only Chrome can see that), other (not AliExpress),
     or not read yet. A gone link that reads live again = BACK: the row turns green for a week, and the card says which
     link and with what stock (when the Chrome extension read it). */
  var SP = { kind: 'problem', acct: '', min: 1, data: null, busy: false, open: '', err: '', eyesBusy: false, eyesNote: '' };
  function spLoad(fresh) {
    var el = q('tkSup'); if (!el) return;
    if (SP.busy) return; SP.busy = true;
    if (!SP.data) el.innerHTML = '<div class="tk-empty"><span class="spinner" style="width:12px;height:12px"></span> reading every selling listing’s supplier links…</div>';
    api('supplierProblems', { _fresh: fresh ? 1 : 0 }).then(function (d) { SP.busy = false; SP.data = d; SP.err = ''; spPaint(); })
      ['catch'](function (e) { SP.busy = false; SP.err = String((e && e.message) || e); spPaint(); });
  }
  function spWhen(iso) { if (!iso) return '–'; try { return new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }); } catch (e) { return iso; } }
  function spState(l) {
    var st = l.state || '';
    /* live on Chrome's word is LIVE; live on the engine's word only means the page exists (AliExpress keeps the head of removed / not-for-UK products) */
    var pill = st === 'live' ? (l.state_by === 'eyes' ? '<span class="pill ok" title="AliExpress was read: the product is there and comes to the UK">live</span>' : '<span class="pill" style="border-color:var(--ok,#4fbf6a);color:var(--ok,#4fbf6a);opacity:.75" title="the engine sees the page; the reader has not opened it yet — AliExpress keeps the page of removed products, so this is not yet proof">page exists</span>') : st === 'gone' ? '<span class="pill bad">gone</span>' : st === 'nouk' ? '<span class="pill bad">no UK</span>' : st === 'other' ? '<span class="pill">not AliExpress</span>' : st === 'blocked' ? '<span class="pill warn" title="AliExpress rate-limited the engine; the reader opens this one in Chrome">rate-limited</span>' : '<span class="pill" style="opacity:.6">not read</span>';
    var extra = '';
    if (l.eyes_at) extra += '<span class="hint" title="read by the reader ' + esc(spWhen(l.eyes_at)) + '">' + (l.eyes_qty >= 0 ? ' · ' + l.eyes_qty + ' in stock' : '') + (l.eyes_ship_uk === 0 ? ' · no UK' : l.eyes_ship_uk === 1 ? ' · UK ✓' : '') + '</span>';
    if (l.src === 'pick') extra += ' <span class="pill" style="border-color:var(--gold,#d4af37);color:var(--gold,#d4af37)" title="an alternative Management picked on this card">picked</span>';
    if (l.back_at && Date.now() - Date.parse(l.back_at) < 7 * 86400000) extra += ' <span class="pill ok" title="came back ' + esc(spWhen(l.back_at)) + '">▲ back' + (l.back_qty >= 0 ? ' · ' + l.back_qty : '') + '</span>';
    return '<span class="sp-lk">' + (l.url ? '<a href="' + esc(l.url) + '" target="_blank" rel="noopener" title="' + esc(l.url) + '">' + l.slot + '</a>' : l.slot) + ' ' + pill + extra + '</span>';
  }
  function spPaint() {
    var el = q('tkSup'); if (!el) return;
    var d = SP.data;
    if (!d) { el.innerHTML = SP.err ? '<div class="tk-err"><b>Not read.</b> ' + esc(SP.err) + ' <button class="minibtn" id="tkSupRe">Try again</button></div>' : ''; var r0 = q('tkSupRe'); if (r0) r0.onclick = function () { spLoad(true); }; return; }
    var all = (d.list || []).filter(function (x) { return x.d28 >= SP.min; });
    var inAcct = all.filter(function (x) { return !SP.acct || x.account === SP.acct; });
    var isBack = function (x) { return !!x.back; };
    var KINDS = [['problem', 'Supplier gone · no live link', function (x) { return x.kind === 'problem' || x.kind === 'problem_part'; }], ['switched', 'Link switched · 30 days', function (x) { return (x.swaps || []).some(function (w) { return w.state === 'switched' && Date.now() - Date.parse(w.at) < 30 * 86400000; }); }], ['alts', 'Alternative found · not switched', function (x) { return x.alts_ok > 0; }], ['main_gone', 'Main link gone · a spare is live', function (x) { return x.kind === 'main_gone'; }], ['back', 'Came back · 7 days', isBack], ['ok', 'Live · read by the reader', function (x) { return x.kind === 'ok'; }], ['page_only', 'Page exists · reader not there yet', function (x) { return x.kind === 'page_only'; }], ['nolink', 'No link on record', function (x) { return x.kind === 'nolink'; }], ['unchecked', 'Not read yet', function (x) { return x.kind === 'unchecked'; }], ['all', 'All selling', function () { return true; }]];
    var kindFn = {}; KINDS.forEach(function (k) { kindFn[k[0]] = k[2]; });
    var shown = inAcct.filter(kindFn[SP.kind] || kindFn.problem);
    shown.sort(function (a, b) { return (isBack(b) - isBack(a)) || (b.d28 - a.d28) || (b.d90 - a.d90); });
    var chip = function (on, attr, label) { return '<button class="tk-chip' + (on ? ' on' : '') + '" ' + attr + '>' + label + '</button>'; };
    var accts = {}; all.forEach(function (x) { accts[x.account] = (accts[x.account] || 0) + 1; });
    var h = '<div class="tk-chips" style="flex-wrap:wrap;gap:6px;margin-bottom:6px"><span class="tk-lbl">Show</span>' + KINDS.map(function (k) { return chip(SP.kind === k[0], 'data-sp-kind="' + k[0] + '"', k[1] + ' <b>' + inAcct.filter(k[2]).length + '</b>'); }).join('') + '</div>' +
      '<div class="tk-chips" style="flex-wrap:wrap;gap:6px;margin-bottom:6px"><span class="tk-lbl">Account</span>' + chip(!SP.acct, 'data-sp-acct=""', 'All accounts <b>' + all.length + '</b>') +
      Object.keys(accts).sort().map(function (a) { return chip(SP.acct === a, 'data-sp-acct="' + esc(a) + '"', esc(a) + ' <b>' + accts[a] + '</b>'); }).join('') + '</div>' +
      '<div class="tk-chips" style="flex-wrap:wrap;gap:6px;margin-bottom:8px"><span class="tk-lbl">Sold in 28 days, at least</span>' + [1, 2, 5, 10].map(function (n) { return chip(SP.min === n, 'data-sp-min="' + n + '"', n + ' order' + (n > 1 ? 's' : '')); }).join('') +
      '<span class="hint" style="margin-left:auto">' + d.links + ' links on ' + (d.list || []).length + ' selling listings · the reader has opened ' + d.eyes + (d.last_eyes ? ' (last ' + esc(spWhen(d.last_eyes)) + ')' : '') + ' · engine page check ' + d.checked + ' · set re-collected ' + esc(spWhen(d.collected_at)) + '</span></div>' +
      '<div class="tk-note" style="margin-bottom:8px">' + spReaderLine(d.reader) + '</div>' + spSwitchLine(d);
    if (!shown.length) h += '<div class="tk-empty">Nothing here' + (SP.acct ? ' for ' + esc(SP.acct) : '') + ' at this threshold.</div>';
    else {
      h += '<div class="tk-wrap"><table class="tk-at tk-sp"><thead><tr><th></th><th style="text-align:left">Listing</th><th>Account</th><th>7D</th><th>28D</th><th>Per week</th><th>90D</th><th style="text-align:left">Link 1</th><th style="text-align:left">Link 2</th><th style="text-align:left">Link 3</th><th style="text-align:left">Came back</th><th>Last read</th></tr></thead><tbody>';
      shown.slice(0, 300).forEach(function (x) {
        var cls = isBack(x) ? 'green' : (x.kind === 'problem' || x.kind === 'problem_part') ? 'red' : x.kind === 'main_gone' ? 'amber' : '';
        if (SP.kind === 'ok' && x.kind === 'ok') cls = 'green';   /* on the Live view, a Chrome-confirmed row reads green too */
        var lk = function (slot) { var l = (x.links || []).filter(function (y) { return y.slot === slot; })[0]; return '<td style="text-align:left">' + (l ? spState(l) : (slot === 1 && x.kind === 'nolink' && x.last_ali_order ? '<span class="hint">last AliExpress order ' + esc(x.last_ali_order) + '</span>' : '<span class="hint">–</span>')) + '</td>'; };
        var lastRead = (x.links || []).reduce(function (m, l) { return (l.checked_at > m ? l.checked_at : m); }, '');
        var isOpen = SP.open === x.item_id;
        h += '<tr class="sp-row ' + cls + (isOpen ? ' on' : '') + '" data-sp-open="' + esc(x.item_id) + '" style="cursor:pointer"><td>' + (x.image ? '<img src="' + esc(x.image) + '" alt="" style="width:34px;height:34px;object-fit:cover;border-radius:6px">' : '') + '</td>' +
          '<td style="text-align:left;max-width:340px"><div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(x.title || ('item ' + x.item_id)) + '</div><div class="hint">' + esc(x.item_id) + (x.status && !/active/i.test(x.status) ? ' · ' + esc(x.status) : '') +
            (x.alts_ok > 0 ? ' · <b style="color:var(--gold,#d4af37)">' + x.alts_ok + ' alternative' + (x.alts_ok === 1 ? '' : 's') + ' you can use</b> — press to pick' : (x.alts && x.alts.length && x.alts[0].pid !== '0' ? ' · ' + x.alts.length + ' candidates read, none usable' : '')) + '</div></td>' +
          '<td>' + esc(x.account) + '</td><td>' + x.d7 + '</td><td><b>' + x.d28 + '</b></td><td>' + x.per_week + '</td><td>' + x.d90 + '</td>' + lk(1) + lk(2) + lk(3) +
          '<td style="text-align:left">' + (x.back ? '<b style="color:var(--ok,#4fbf6a)">link ' + x.back.slot + '</b> · ' + esc(spWhen(x.back.at)) + (x.back.qty >= 0 ? ' · <b>' + x.back.qty + '</b> in stock' : ' · stock not read yet') : '<span class="hint">–</span>') + '</td>' +
          '<td>' + esc(lastRead ? spWhen(lastRead) : '–') + '</td></tr>';
        if (isOpen) {
          h += '<tr class="tk-fdet"><td colspan="12"><div class="tk-split" style="grid-template-columns:1fr 1fr"><div class="tk-cbox"><div class="ct">The three links · what each read said</div>' +
            ((x.links || []).length ? '<table class="tk-at"><thead><tr><th>Link</th><th style="text-align:left">Address</th><th>From</th><th>State</th><th>Since</th><th>Engine read</th><th>AliExpress read</th><th>Stock</th><th>Ships UK</th><th>Note</th></tr></thead><tbody>' +
              (x.links || []).map(function (l) { return '<tr><td>' + l.slot + '</td><td style="text-align:left;max-width:300px;overflow:hidden;text-overflow:ellipsis"><a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.url) + '</a>' + (l.page_title ? '<div class="hint">' + esc(l.page_title) + '</div>' : '') + '</td><td>' + esc(l.src) + '</td><td>' + spState(Object.assign({}, l, { url: '' })) + '</td><td>' + esc(spWhen(l.since)) + '</td><td>' + esc(spWhen(l.checked_at)) + (l.checks ? ' <span class="hint">×' + l.checks + '</span>' : '') + '</td><td>' + esc(spWhen(l.eyes_at)) + '</td><td>' + (l.eyes_qty >= 0 ? l.eyes_qty : '–') + '</td><td>' + (l.eyes_ship_uk === 1 ? 'yes' : l.eyes_ship_uk === 0 ? 'no' : '–') + '</td><td class="hint">' + esc(l.eyes_note || l.last_error || '') + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="tk-note">No supplier link on record for this listing' + (x.last_ali_order ? ' — last AliExpress order number ' + esc(x.last_ali_order) : '') + '.</div>') +
            '<div class="tk-note" style="margin-top:6px"><a href="https://www.ebay.co.uk/itm/' + esc(x.item_id) + '" target="_blank" rel="noopener">Open the listing on eBay</a> · <a href="#productSourcing" >Sourcing page</a></div></div>' +
            '<div class="tk-cbox"><div class="ct">What happened · last 14 days</div>' + ((x.events || []).length ? '<table class="tk-at"><thead><tr><th>When</th><th>Link</th><th style="text-align:left">Change</th><th>Stock</th><th>Seen by</th></tr></thead><tbody>' +
              x.events.map(function (e) { return '<tr><td>' + esc(spWhen(e.at)) + '</td><td>' + e.slot + '</td><td style="text-align:left">' + esc((e.from_state || 'unread') + ' → ' + e.to_state) + (e.note ? ' <b>' + esc(e.note) + '</b>' : '') + '</td><td>' + (e.qty >= 0 ? e.qty : '–') + '</td><td>' + esc(e.by === 'eyes' ? 'the reader' : e.by === 'pick' ? 'Management' : e.by === 'auto' ? 'automatic switch' : 'engine') + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="tk-note">No change recorded yet.</div>') + '</div>' +
            spSwapBox(x) + spAltsBox(x) + '</div></td></tr>';
        }
      });
      h += '</tbody></table></div>' + (shown.length > 300 ? '<div class="tk-note">First 300 of ' + shown.length + ' shown.</div>' : '');
    }
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-sp-kind]'), function (b) { b.onclick = function () { SP.kind = this.getAttribute('data-sp-kind'); spPaint(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-sp-acct]'), function (b) { b.onclick = function () { SP.acct = this.getAttribute('data-sp-acct'); spPaint(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-sp-min]'), function (b) { b.onclick = function () { SP.min = Number(this.getAttribute('data-sp-min')); spPaint(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-sp-open]'), function (b) { b.onclick = function (ev) { if (ev.target && ev.target.closest && ev.target.closest('a')) return; var id = this.getAttribute('data-sp-open'); SP.open = SP.open === id ? '' : id; spPaint(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-sp-pick]'), function (b) { b.onclick = function (ev) { ev.stopPropagation(); spPick(this.getAttribute('data-sp-item'), this.getAttribute('data-sp-pick'), Number(this.getAttribute('data-sp-slot')), this); }; });
    var act = function (sel, make) { Array.prototype.forEach.call(el.querySelectorAll(sel), function (b) { b.onclick = function (ev) { ev.stopPropagation(); var me = this; me.disabled = true; api('supSwap', make(me)).then(function () { spLoad(true); })['catch'](function (e) { me.disabled = false; alert('Not saved: ' + String((e && e.message) || e)); }); }; }); };
    act('[data-sp-switch]', function (b) { return { set: b.getAttribute('data-sp-switch') }; });
    act('[data-sp-undo]', function (b) { return { undo: Number(b.getAttribute('data-sp-undo')) }; });
  }
  /* dead links that switch by themselves: on or off (Management), and every switch with the link that was there */
  function spSwitchLine(d) {
    var on = d.auto_switch === true, mg = !!(STATE.user && STATE.user.super) || String(STATE.user && STATE.user.role || '') === 'Management';
    return '<div class="tk-chips" style="flex-wrap:wrap;gap:6px;margin-bottom:8px"><span class="tk-lbl">Dead links switch by themselves</span>' +
      (mg ? [['on', 'On'], ['off', 'Off']].map(function (o) { return '<button class="tk-chip' + ((o[0] === 'on') === on ? ' on' : '') + '" data-sp-switch="' + o[0] + '">' + o[1] + '</button>'; }).join('') : '<b>' + (on ? 'On' : 'Off') + '</b>') + '</div>';
  }
  function spSwapBox(x) {
    var sw = x.swaps || [], held = x.held || []; if (!sw.length && !held.length) return '';
    var ST = { switched: 'in use', undone: 'put back', by_hand: 'a link was written by hand', changed: 'changed since' };
    return '<div class="tk-cbox" style="grid-column:1/-1"><div class="ct">Links that switched by themselves · the old link is kept here</div>' +
      held.map(function (h) { return '<div class="tk-note">Link ' + h.slot + ' was not switched ' + esc(spWhen(h.at)) + ': ' + esc(h.say) + '.</div>'; }).join('') +
      (sw.length ? '<table class="tk-at"><thead><tr><th>When</th><th>Link</th><th style="text-align:left">Old link</th><th>Its last price</th><th style="text-align:left">Why</th><th style="text-align:left">New link</th><th>Price</th><th>Now</th>' + (spCanPick() ? '<th></th>' : '') + '</tr></thead><tbody>' + sw.map(function (w) {
        return '<tr><td>' + esc(spWhen(w.at)) + '</td><td>' + w.slot + '</td><td style="text-align:left"><a href="' + esc(w.old_url) + '" target="_blank" rel="noopener">' + esc(w.old_pid) + '</a></td><td>' + esc(w.old_price || '–') + '</td><td style="text-align:left">' + esc(w.say) + '</td>' +
          '<td style="text-align:left;max-width:300px;overflow:hidden;text-overflow:ellipsis"><a href="' + esc(w.new_url) + '" target="_blank" rel="noopener">' + esc(w.new_title || w.new_pid) + '</a><div class="hint">' + esc(w.new_store) + '</div></td><td>' + esc(w.new_price) + '</td><td>' + esc(ST[w.state] || w.state) + '</td>' +
          (spCanPick() ? '<td>' + (w.state === 'switched' ? '<button class="minibtn" data-sp-undo="' + w.id + '" title="the listing gets its old link again, and that link is not switched by itself any more">Put back</button>' : '') + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table>' : '') + '</div>';
  }
  /* the reader's own line: when it last ran, what it did, and whether it is paused on a robot check */
  function spReaderLine(r) {
    if (!r) return 'Reader: no word yet.';
    var byApi = r.last_run && r.last_run.version === 'AliExpress connection';
    if (!byApi && !r.key_set) return '<b>Reader not connected yet:</b> its key has not been set on the engine (Management does this once).';
    if (!r.last_run) return 'Reader connected · no run has reported yet · it runs every hour from the office PC.';
    var l = r.last_run, when = spWhen(l.ended || l.started);
    var s = byApi ? 'Read from AliExpress ' : (l.ended ? 'Reader last ran ' : 'Reader running since ') + esc(when) + ' UK';
    if (l.ended) s += (byApi ? ' · ' : ' · opened ') + (l.read || 0) + ' link' + (l.read === 1 ? '' : 's') + (l.back ? ' · <b>' + l.back + ' came back</b>' : '') + (l.alts ? ' · hunted alternatives for ' + l.alts + ' listing' + (l.alts === 1 ? '' : 's') : '');
    s += ' · ' + (r.runs_24h || 0) + ' run' + (r.runs_24h === 1 ? '' : 's') + ' and ' + (r.read_24h || 0) + ' links in the last 24 hours';
    if (l.paused) s += '<br><b style="color:var(--warn,#e0a800)">Paused: AliExpress asked the reader for a human check.</b> On the office PC open <code>C:\\Users\\mrhas\\m98m-supplier-reader\\open_window.cmd</code>, tick the box AliExpress shows in the reader’s own Chrome, close it; the next hourly run carries on.';
    else if (l.note && /error/i.test(l.note)) s += '<br><span style="color:var(--bad,#e5533d)">Last run ended with an error: ' + esc(l.note) + '</span>';
    return s;
  }
  function spCanPick() { var r = String(STATE.user && STATE.user.role || ''); return !!(STATE.user && STATE.user.super) || ['Management', 'Ops Head', 'Admin', 'Team Lead'].indexOf(r) >= 0; }
  /* the alternatives the reader found for this listing: the ones that pass the bar first, each with a pick button per slot */
  function spAltsBox(x) {
    var alts = (x.alts || []).filter(function (a) { return a.pid !== '0'; });
    var hunted = (x.alts || []).length > 0;
    var dead = (x.links || []).some(function (l) { return l.state === 'gone' || l.state === 'nouk'; });
    var h = '<div class="tk-cbox" style="grid-column:1/-1"><div class="ct">Alternative suppliers from AliExpress · the bar: rating 4.9+, 5,000+ sold, 500+ reviews, ships to the UK</div>';
    if (!alts.length) h += '<div class="tk-note">' + (hunted ? 'The reader searched and read ' + esc(((x.alts || [])[0] || {}).note || 'candidates') + ' · looked for again after 3 days.' : dead ? 'Not looked for yet: four listings every 15 minutes, those with no live supplier first.' : 'Only listings whose supplier is gone get a hunt.') + '</div></div>';
    else {
      h += '<table class="tk-at"><thead><tr><th>Bar</th><th style="text-align:left">Product</th><th>Choice</th><th>Rating</th><th>Reviews</th><th>Sold</th><th>Price</th><th>Stock</th><th style="text-align:left">Delivery</th><th style="text-align:left">Store</th><th>Found</th>' + (spCanPick() ? '<th style="text-align:left">Use as</th>' : '') + '</tr></thead><tbody>';
      alts.forEach(function (a) {
        var dim = a.passes ? '' : ' style="opacity:.6"';
        var picked = !!a.picked_at;
        h += '<tr' + dim + '><td>' + (a.passes ? '<span class="pill ok">passes</span>' : '<span class="pill" style="opacity:.7">below</span>') + '</td>' +
          '<td style="text-align:left;max-width:360px;overflow:hidden;text-overflow:ellipsis"><a href="' + esc(a.url) + '" target="_blank" rel="noopener">' + esc(a.title || a.pid) + '</a><div class="hint">' + esc(a.src || '') + (a.ship_uk === 0 ? ' · <b>cannot ship to the UK</b>' : '') + (a.exists === 0 ? ' · page gone' : '') + '</div></td>' +
          '<td>' + (a.choice ? '<span class="pill ok">Choice</span>' : '–') + '</td><td' + (a.rating >= 4.9 ? ' class="ok"' : '') + '>' + (a.rating ? a.rating.toFixed(1) : '–') + '</td><td' + (a.reviews >= 500 ? ' class="ok"' : '') + '>' + (a.reviews || '–') + '</td><td' + (a.sold >= 5000 ? ' class="ok"' : '') + '>' + (a.sold ? a.sold.toLocaleString('en-GB') + (a.sold_plus ? '+' : '') : '–') + '</td>' +
          '<td>' + esc(a.price || '–') + '</td><td>' + (a.qty >= 0 ? a.qty : '–') + '</td><td style="text-align:left">' + esc(a.delivery || (a.free_ship ? 'free shipping' : '–')) + '</td><td style="text-align:left">' + esc(a.store || '–') + (a.store_fb ? ' <span class="hint">' + a.store_fb + '% positive</span>' : '') + '</td><td>' + esc(spWhen(a.found_at)) + '</td>' +
          (spCanPick() ? '<td style="text-align:left">' + (picked ? '<span class="pill ok">picked ' + esc(spWhen(a.picked_at)) + '</span>' : [1, 2, 3].map(function (s) { return '<button class="minibtn" data-sp-pick="' + esc(a.pid) + '" data-sp-item="' + esc(x.item_id) + '" data-sp-slot="' + s + '" title="put this product in link ' + s + ' of this listing (the card’s record; the reader keeps watching it)">link ' + s + '</button>'; }).join(' ')) + '</td>' : '') + '</tr>';
      });
      h += '</tbody></table>';
      if (spCanPick()) h += '<div class="tk-note" style="margin-top:6px">Pressing <b>link 1 / 2 / 3</b> makes the product that link of the listing on every portal page (replacing what was there), and it is watched from then on. The sheets are not changed.</div>';
      h += '</div>';
    }
    return h;
  }
  function spPick(item, pid, slot, btn) {
    if (!item || !pid || !slot) return;
    if (btn) { btn.disabled = true; btn.textContent = 'saving…'; }
    api('supplierAltPick', { item_id: item, pid: pid, slot: slot }).then(function () { spLoad(true); })
      ['catch'](function (e) { if (btn) { btn.disabled = false; btn.textContent = 'link ' + slot; } alert('Not saved: ' + String((e && e.message) || e)); });
  }
  /* 17 Dec (owner): the browser-extension eyes were retired the same evening — the office-PC reader (reader.py, hourly) is the card's eyes now */
  /* the delivery curve: cumulative delivered by day N of the order (day 1 = the order day) */
  function curveSvg(list, T, d) {
    var o = n0(T.orders), R = d.rules || {}, rule = n0(R.delivered_days) || 10;
    var ages = {}; var maxAge = Math.max(rule + 2, dayNo(TK.day, d.today));
    list.forEach(function (r) { if (!r.delivered_at) return; var a = daysBetween(TK.day, ukYmd(r.delivered_at)) + 1; if (a < 1) a = 1; if (a > 30) a = 30; ages[a] = (ages[a] || 0) + 1; if (a > maxAge) maxAge = a; });
    if (maxAge > 20) maxAge = 20;
    var W = 560, H = 170, L = 34, Rr = 14, Tt = 18, B = 26, cum = 0, pts = [];
    function X(a) { return L + (a - 1) * (W - L - Rr) / Math.max(1, maxAge - 1); }
    function Y(v) { return H - B - (o ? v / o : 0) * (H - B - Tt); }
    var today = dayNo(TK.day, d.today);
    for (var a = 1; a <= maxAge; a++) { cum += (ages[a] || 0); if (a > today) break; pts.push({ x: X(a), y: Y(cum), label: o ? Math.round(cum / o * 100) + '%' : '0', title: 'day ' + a + ' · ' + cnt(cum) + ' of ' + cnt(o) + ' delivered' + (ages[a] ? ' · ' + cnt(ages[a]) + ' that day' : '') }); }
    var grid = '';
    [25, 50, 75, 100].forEach(function (p) { var gy = Y(o * p / 100); grid += '<line class="gridln" x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - Rr) + '" y2="' + gy.toFixed(1) + '"/><text class="axis" x="2" y="' + (gy + 3).toFixed(1) + '">' + p + '%</text>'; });
    var ticks = '';
    for (var t = 1; t <= maxAge; t++) ticks += '<text class="axis" x="' + X(t).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle"' + (t === rule ? ' style="fill:var(--gold-a);font-weight:800"' : '') + '>' + t + '</text>';
    var ruleLn = '<line x1="' + X(rule).toFixed(1) + '" y1="' + Tt + '" x2="' + X(rule).toFixed(1) + '" y2="' + (H - B) + '" stroke="var(--gold-a)" stroke-width="1" stroke-dasharray="3 3"/><text class="axis" x="' + (X(rule) + 4).toFixed(1) + '" y="' + (H - B - 5) + '" style="fill:var(--gold-a)">' + rule + '-day rule</text>';
    var area = pts.length ? 'M' + pts.map(function (p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' L') + ' L' + pts[pts.length - 1].x.toFixed(1) + ',' + (H - B) + ' L' + pts[0].x.toFixed(1) + ',' + (H - B) + ' Z' : '';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '">' + grid + ruleLn + ticks + (area ? '<path d="' + area + '" fill="rgba(79,191,106,.14)"/>' : '') + (typeof chartLineSeries === 'function' ? chartLineSeries(pts, { color: C.delivered, ink: '#04120b', fontSize: 9, minGap: 34, nudge: -11, width: 2.2 }) : '') + '</svg>' +
      '<div class="tk-legend" style="margin-top:4px"><span><i style="background:' + C.delivered + '"></i>delivered by day N (day 1 = the order day · ' + cnt(T.delivered) + ' of ' + cnt(o) + ' so far)</span>' + (L && list.length < n0(T.delivered) ? '<span style="color:var(--text-3)">first ' + cnt(list.length) + ' of ' + cnt(T.delivered) + ' drawn</span>' : '') + '</div>';
  }
  /* one group's orders, compact rows: account, order, item, tracking, courier, where, latest scan */
  function fillGroup(k) {
    var el = q('tkg_' + k); if (!el) return;
    el.innerHTML = '<div class="tk-empty" style="padding:8px 0"><span class="spinner" style="width:12px;height:12px"></span> reading…</div>';
    fetchList(k, function (L) {
      var el2 = q('tkg_' + k); if (!el2) return;
      el2.innerHTML = '<div class="tk-mscope">' + ((L.list || []).length ? msgBar() : '') + groupHtml(k, L, TK.data) + '</div>';
    });
  }
  /* one group's rows as HTML: alerts grouped by alert, will-miss by reason, delivered by the day they arrived, else one table */
  function groupHtml(k, L, d) {
      var list = L.list || [];
      if (L.err) return '<div class="tk-empty">The engine did not answer — press the group again.</div>';
      if (!list.length) return '<div class="tk-empty">No orders in this group.</div>';
      var h = '';
      if (k === 'problems') {
        /* grouped by alert, the worst first */
        var by = {}; list.forEach(function (r) { (r.flags || ['other']).forEach(function (f) { (by[f] = by[f] || []).push(r); }); });
        var order = ['lost', 'refused', 'returned', 'exception', 'customs_hold', 'customs_stuck', 'address', 'attempt_failed', 'awaiting_collection', 'delayed', 'no_move'];
        Object.keys(by).sort(function (a, b) { return (order.indexOf(a) < 0 ? 99 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 99 : order.indexOf(b)); }).forEach(function (f) {
          h += '<div class="gsub">' + esc((d.flag_label && d.flag_label[f]) || f) + ' · ' + cnt(by[f].length) + '</div>' + rowsTable(by[f], d, k);
        });
      } else if (k === 'late_risk') {
        var byL = {}; list.forEach(function (r) { (byL[r.late || 'other'] = byL[r.late || 'other'] || []).push(r); });
        var LN = { past: 'Past the 10-day rule — not delivered', not_uk: 'Day 9 or later — no UK scan at all', no_courier: 'In the UK, but no courier has taken it — day 10, or day 9 after 12:00', day10: 'Final day — with a courier, and not delivered by 20:00 UK' };
        ['past', 'not_uk', 'no_courier', 'day10', 'other'].forEach(function (f) { if (!byL[f]) return; h += '<div class="gsub">' + esc(LN[f] || f) + ' · ' + cnt(byL[f].length) + '</div>' + rowsTable(byL[f], d, k); });
      } else if (k === 'risk') {
        var byR = {}; list.forEach(function (r) { (byR[r.risk || 'other'] = byR[r.risk || 'other'] || []).push(r); });
        var RN = { not_uk: 'Day 7 or 8 — no UK scan yet', no_courier: 'Day 8 or day 9 morning — in the UK, no courier has taken it yet', national: 'Final day — still with the national courier after 12:00' };
        ['not_uk', 'no_courier', 'national', 'other'].forEach(function (f) { if (!byR[f]) return; h += '<div class="gsub">' + esc(RN[f] || f) + ' · ' + cnt(byR[f].length) + '</div>' + rowsTable(byR[f], d, k); });
      } else if (k === 'delivered') {
        /* delivered: grouped by the day they reached the door */
        var byDay = {}; list.forEach(function (r) { var a = r.delivered_at ? daysBetween(r.day, ukYmd(r.delivered_at)) + 1 : 0; (byDay[a] = byDay[a] || []).push(r); });
        Object.keys(byDay).map(Number).sort(function (a, b) { return a - b; }).forEach(function (a) {
          h += '<div class="gsub">' + (a ? 'delivered on day ' + a + (TK.day ? ' (' + esc(dowOf(shiftDay(TK.day, a - 1)) + ' ' + niceDay(shiftDay(TK.day, a - 1))) + ')' : ' of the order') : 'delivered, date not given') + ' · ' + cnt(byDay[a].length) + '</div>' + rowsTable(byDay[a], d, k);
        });
      } else h += rowsTable(list, d, k);
      if (L.total > list.length) h += '<div class="tk-empty">The first ' + cnt(list.length) + ' of ' + cnt(L.total) + ' are shown.</div>';
      return h;
  }
  /* 7 Dec (owner): until the parcel reaches the UK courier the global tracking is the page to open; once the courier has it
     (national, local, out for delivery, delivered) the number opens THAT courier's own page with the number filled in.
     The courier is the one the global tracking names (dest_cp), else the one eBay holds for the upload. */
  var HANDED = { national: 1, local: 1, out_for_delivery: 1, delivered: 1 };
  function courierKey(r) {
    var s = String((r && (r.dest_cp || r.courier)) || '').toLowerCase();
    if (/inpost/.test(s)) return 'inpost';
    if (/evri|hermes/.test(s)) return 'evri';
    if (/parcelforce/.test(s)) return 'parcelforce';
    if (/royal ?mail/.test(s)) return 'royalmail';
    if (/yodel/.test(s)) return 'yodel';
    if (/dhl/.test(s)) return 'dhl';
    return '';
  }
  var COURIER = {
    inpost: ['InPost', function (n) { return 'https://inpost.co.uk/tracking?number=' + n; }],
    evri: ['Evri', function (n) { return 'https://www.evri.com/track/parcel/' + n + '/details'; }],
    royalmail: ['Royal Mail', function (n) { return 'https://www.royalmail.com/track-your-item#/tracking-results/' + n; }],
    parcelforce: ['Parcelforce', function (n) { return 'https://www.parcelforce.com/track-trace?trackNumber=' + n; }],
    yodel: ['Yodel', function (n) { return 'https://www.yodel.co.uk/tracking/' + n; }],
    dhl: ['DHL', function (n) { return 'https://www.dhl.com/gb-en/home/tracking/tracking-parcel.html?submit=1&tracking-id=' + n; }]
  };
  function globalHref(n) { return 'https://global.cainiao.com/newDetail.htm?mailNoList=' + encodeURIComponent(n); }
  function trkLink(r) {
    if (!r.tracking) return '<span class="dim">—</span>';
    var n = encodeURIComponent(r.tracking), ck = HANDED[r.stage] ? courierKey(r) : '';
    if (ck && COURIER[ck]) return '<a class="mono" href="' + esc(COURIER[ck][1](n)) + '" target="_blank" rel="noopener noreferrer" title="' + esc('open on ' + COURIER[ck][0] + '’s own tracking page (the UK courier has it)') + '">' + esc(r.tracking) + ' ↗</a><span class="tk-cl">' + esc(COURIER[ck][0]) + ' · <a href="' + globalHref(r.tracking) + '" target="_blank" rel="noopener noreferrer" title="the global tracking (China leg)">global ↗</a></span>' + copyLines(r);
    return '<a class="mono" href="' + globalHref(r.tracking) + '" target="_blank" rel="noopener noreferrer" title="open in the global tracking (the parcel has not reached the UK courier yet)">' + esc(r.tracking) + ' ↗</a>' + copyLines(r);
  }
  /* InPost's own scans after its depot do not reach the global tracking (checked 7 Dec: last global line "arrived at depot"
     while InPost's page moved on), and InPost's site does not let a machine read it — so the row says so */
  function quietHint(r) {
    if (!r.tracking || !HANDED[r.stage] || r.stage === 'delivered' || courierKey(r) !== 'inpost') return '';
    var t = Date.parse(r.latest_at || ''); if (!t || Date.now() - t < 36 * 3600000) return '';
    return '<span class="tk-hint2">InPost’s later scans do not reach the global tracking — press the number for InPost’s own page</span>';
  }
  /* ---- 7 Dec (owner): message the buyers of any list of parcels ---- */
  function msgPill(r) {
    if (!r.msg) return '';
    var sc = Number(r.msg[0]) > 10, lab = sc ? 'reply ' + (Number(r.msg[0]) - 10) : 'msg ' + r.msg[0];
    return ' <span class="tk-pill sh" title="' + esc((sc ? 'Scan reply Option ' + (Number(r.msg[0]) - 10) : 'Saved Option ' + r.msg[0]) + ' sent ' + niceAt(r.msg[1])) + '">' + esc(lab) + ' · ' + esc(niceAt(r.msg[1]).split(' ').slice(0, 2).join(' ')) + '</span>';
  }
  function canMsg() { return !!(TK.tpl && TK.tpl.can_send); }
  function msgCk(r) { return canMsg() && r.order_id && !r.cancelled ? '<input type="checkbox" class="tk-mck" data-tkmo="' + esc(r.order_id) + '" title="tick to message this buyer">' + pickerHtml(r) : ''; }
  function msgBar() {
    if (!canMsg()) return '';
    var T = (TK.tpl && TK.tpl.templates) || [], o = TK.mopt || 1;
    return '<div class="tk-mbar"><label><input type="checkbox" class="tk-mck" data-tkmall="1"> select all</label><span class="mn" data-tkmn="1"><b>0</b> ticked</span>' +
      '<span class="tk-lbl" style="margin-left:6px">Reply for all ticked</span>' +
      [1, 2, 3, 4].map(function (n) { return '<button type="button" class="tk-mopt" data-tkpall="' + n + '" title="' + esc('give every ticked buyer reply Option ' + n + ' — the four replies are written under each row from that parcel’s latest scan') + '">' + n + '</button>'; }).join('') +
      '<span class="tk-lbl" style="margin-left:6px" title="sent to ticked rows that have no reply picked">or saved message</span>' +
      [1, 2, 3].map(function (i) { var t = T[i - 1] || {}; return '<button type="button" class="tk-mopt' + (o === i ? ' on' : '') + (String(t.text || '').trim() ? '' : ' empty') + '" data-tkmopt="' + i + '" title="' + esc(String(t.text || '(no text yet)').slice(0, 300)) + '">' + esc(t.name || ('Option ' + i)) + '</button>'; }).join('') +
      '<button type="button" class="tk-msend" data-tkmsend="1">Submit to eBay customer service</button>' +
      '<button type="button" class="tk-medit" data-tkmedit="1">edit the options</button>' +
      (TK.tpl && TK.tpl.live === false ? '<span class="mn" style="color:var(--warn)">sending is switched off (tk_notify_live)</span>' : '') +
      '<div class="tk-mconf" data-tkmconf="1" style="display:none"></div></div>';
  }
  function scopeOf(el) { while (el && !(el.classList && el.classList.contains('tk-mscope'))) el = el.parentNode; return el; }
  function ticked(sc) { return Array.prototype.map.call(sc.querySelectorAll('input[data-tkmo]:checked'), function (c) { return c.getAttribute('data-tkmo'); }); }
  function countTicks(sc) { var n = ticked(sc).length, m = sc.querySelector('[data-tkmn] b'); if (m) m.textContent = String(n); }
  function markSent(ids, opt, at) {
    var set = {}; ids.forEach(function (i) { set[i] = 1; });
    Object.keys(TK.lists || {}).forEach(function (k) { ((TK.lists[k] || {}).list || []).forEach(function (r) { if (set[r.order_id]) r.msg = [opt, at]; }); });
    ((TK.data || {}).list || []).forEach(function (r) { if (set[r.order_id]) r.msg = [opt, at]; });
    Array.prototype.forEach.call(document.querySelectorAll('input[data-tkmo]'), function (c) {
      if (!set[c.getAttribute('data-tkmo')]) return;
      c.checked = false;
      var tr = c.closest ? c.closest('tr,.tk-o') : null, cell = tr ? tr.querySelector('[data-tkeb]') : null;
      if (cell && !cell.querySelector('.tk-pill.sh')) cell.insertAdjacentHTML('beforeend', msgPill({ msg: [opt, at] }));
    });
  }
  function msgClick(e) {
    var t = e.target; if (!t || !t.getAttribute) return;
    var sc;
    if (t.getAttribute('data-tkcopy')) { copyText(t.getAttribute('data-tkcopy'), t); return; }
    if (rxEditClick(t)) return;
    if (t.getAttribute('data-tkpick')) { var pp = String(t.getAttribute('data-tkpick')).split('|'), pn = Number(pp[1]) || 0; setPick(pp[0], ((TK.pick || {})[pp[0]] === pn) ? 0 : pn, true); return; }
    if (t.getAttribute('data-tkpall')) {
      sc = scopeOf(t); if (!sc) return;
      var ids0 = ticked(sc), pa = Number(t.getAttribute('data-tkpall')) || 0, bx0 = sc.querySelector('[data-tkmconf]');
      if (!ids0.length) { if (bx0) { bx0.style.display = 'block'; bx0.innerHTML = 'Tick the orders first (or “select all”), then press the reply number for all of them.'; } return; }
      ids0.forEach(function (id) { setPick(id, pa, false); });
      if (bx0) { bx0.style.display = 'block'; bx0.innerHTML = 'Reply Option ' + pa + ' picked for the <b>' + cnt(ids0.length) + '</b> ticked buyer' + (ids0.length === 1 ? '' : 's') + ' — each one’s own text is under its row. Change any row’s pick with its 1–4 boxes, then press Submit.'; }
      return;
    }
    if (t.getAttribute('data-tkmopt')) {
      TK.mopt = Number(t.getAttribute('data-tkmopt')) || 1;
      Array.prototype.forEach.call(document.querySelectorAll('[data-tkmopt]'), function (b) { b.classList.toggle('on', Number(b.getAttribute('data-tkmopt')) === TK.mopt); });
      return;
    }
    if (t.getAttribute('data-tkmedit')) { var c = q('tkTplCard'); if (c) c.open = true; if (c) try { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) {} return; }
    if (t.getAttribute('data-tkmall')) { sc = scopeOf(t); if (!sc) return; Array.prototype.forEach.call(sc.querySelectorAll('input[data-tkmo]'), function (c) { c.checked = t.checked; }); countTicks(sc); return; }
    if (t.getAttribute('data-tkmo')) { sc = scopeOf(t); if (sc) countTicks(sc); return; }
    if (t.getAttribute('data-tkmsend')) { sc = scopeOf(t); if (sc) msgAsk(sc); return; }
    if (t.getAttribute('data-tkmgo')) { sc = scopeOf(t); if (sc) msgGo(sc); return; }
    if (t.getAttribute('data-tkmno')) { sc = scopeOf(t); var bx = sc && sc.querySelector('[data-tkmconf]'); if (bx) { bx.style.display = 'none'; bx.innerHTML = ''; } return; }
  }
  /* first a preview of the exact text for the first ticked buyer of each kind, then Send now. 9 Dec (owner): a ticked row
     with a reply picked (1-4) gets that reply, written from its own latest scan; a ticked row with no pick gets the saved option */
  function prevMsg(id) {
    var hit = null;
    Object.keys(TK.lists || {}).forEach(function (k) { ((TK.lists[k] || {}).list || []).forEach(function (rr) { if (rr.order_id === id && rr.msg) hit = rr.msg; }); });
    ((TK.data || {}).list || []).forEach(function (rr) { if (rr.order_id === id && rr.msg) hit = rr.msg; });
    return hit;
  }
  function msgAsk(sc) {
    var ids = ticked(sc), bx = sc.querySelector('[data-tkmconf]'), o = TK.mopt || 1, T = ((TK.tpl || {}).templates || [])[o - 1] || {};
    if (!bx) return;
    bx.style.display = 'block';
    if (!ids.length) { bx.innerHTML = 'Tick the orders whose buyers should get a message first (or “select all”).'; return; }
    var P = TK.pick || {}, scan = ids.filter(function (id) { return P[id]; }), tpl = ids.filter(function (id) { return !P[id]; });
    if (tpl.length && !String(T.text || '').trim()) { bx.innerHTML = '<span class="bad">' + cnt(tpl.length) + ' ticked order' + (tpl.length === 1 ? ' has' : 's have') + ' no reply picked (1–4), and the saved ' + esc(T.name || ('Option ' + o)) + ' has no text.</span> Pick a reply for ' + (tpl.length === 1 ? 'it' : 'them') + ' with the 1–4 boxes, or write the saved option in “Buyer messages” and save.'; return; }
    bx.innerHTML = '<span class="spinner" style="width:12px;height:12px"></span> preparing the messages…';
    var p1 = scan.length ? api('trackingNotifySend', { scan: 1, picks: [{ order_id: scan[0], opt: P[scan[0]] }] }) : Promise.resolve(null);
    p1.then(function (r1) {
      var p2 = tpl.length ? api('trackingNotifySend', { opt: o, order_ids: tpl.slice(0, 1) }) : Promise.resolve(null);
      return p2.then(function (r2) { return [r1, r2]; });
    }).then(function (rr) {
      var x1 = rr[0] && (rr[0].results || [])[0], x2 = rr[1] && (rr[1].results || [])[0];
      var tally = {}; scan.forEach(function (id) { tally[P[id]] = (tally[P[id]] || 0) + 1; });
      var already = ids.filter(function (id) { var m = prevMsg(id); return m && Number(m[0]) === (P[id] ? 10 + P[id] : o); }).length;
      var h = 'Send to <b>' + cnt(ids.length) + '</b> buyer' + (ids.length === 1 ? '' : 's') + ' through eBay?<ul style="margin:4px 0 0 18px;padding:0">' +
        (scan.length ? '<li><b>' + cnt(scan.length) + '</b> get the reply picked for them, written from their own latest scan (' + Object.keys(tally).sort().map(function (n) { return 'Option ' + n + ' × ' + tally[n]; }).join(', ') + ')</li>' : '') +
        (tpl.length ? '<li><b>' + cnt(tpl.length) + '</b> have no reply picked and get the saved <b>' + esc(T.name || ('Option ' + o)) + '</b></li>' : '') + '</ul>';
      if (x1) h += x1.ok ? '<div>The first picked reply (' + esc(x1.buyer || '') + ', ' + esc(x1.account || '') + ', ' + esc(x1.opt_name || '') + ') reads exactly:</div><pre>' + esc(x1.preview || '') + '</pre>' : '<div class="bad">' + esc(x1.why || 'the first picked order could not be prepared') + '</div>';
      if (x2) h += x2.ok ? '<div>The first saved message (' + esc(x2.buyer || '') + ', ' + esc(x2.account || '') + ') reads exactly:</div><pre>' + esc(x2.preview || '') + '</pre>' : '<div class="bad">' + esc(x2.why || 'the first order could not be prepared') + '</div>';
      if (already) h += '<div>' + cnt(already) + ' of them already had exactly this message — they are skipped.</div>';
      h += '<div class="row"><button type="button" class="tk-msend" data-tkmgo="1">Send now</button><button type="button" class="tk-mopt" data-tkmno="1">Cancel</button></div>';
      bx.innerHTML = h;
      sc.setAttribute('data-tkmids', JSON.stringify({ scan: scan.map(function (id) { return [id, P[id]]; }), tpl: tpl, o: o }));
    })['catch'](function (e) { bx.innerHTML = '<span class="bad">' + esc(String((e && e.message) || e)) + '</span>'; });
  }
  function msgGo(sc) {
    var J = {}; try { J = JSON.parse(sc.getAttribute('data-tkmids') || '{}'); } catch (x) { J = {}; }
    var bx = sc.querySelector('[data-tkmconf]'), SC = J.scan || [], TP = J.tpl || [], o = J.o || TK.mopt || 1, total = SC.length + TP.length;
    if (!bx || !total) return;
    /* 10 Dec (owner): "4 sent, 10 not sent — the Engine is taking long". Ten buyers in one call meant ten eBay
       calls in a row behind one answer, and the screen gave up at 12 s while the Engine was still sending.
       Now ONE buyer per call, in turn: each answer comes back in a second or two, every buyer is reached, and
       a buyer whose call did fail is retried once before being reported. The Engine's own "already sent"
       guard makes a retry safe (the same option is never sent twice). */
    var jobs = [], i;
    for (i = 0; i < SC.length; i++) jobs.push({ ids: [SC[i][0]], body: { scan: 1, send: 1, picks: [{ order_id: SC[i][0], opt: SC[i][1] }] }, tries: 0 });
    for (i = 0; i < TP.length; i++) jobs.push({ ids: [TP[i]], body: { opt: o, send: 1, order_ids: [TP[i]] }, tries: 0 });
    var okN = 0, fails = [], held = [], done = 0, k = 0;
    var step = function () {
      if (k >= jobs.length) {
        if (held.length && window.HeldMsgs) window.HeldMsgs.refresh();
        bx.innerHTML = '<span class="ok"><b>' + cnt(okN) + '</b> sent.</span>' +
          (held.length ? ' <span style="color:var(--warn,#e0a800)"><b>' + cnt(held.length) + '</b> waiting for Seller Hub</span> — eBay did not take ' + (held.length === 1 ? 'it' : 'them') + ' (' + held.map(function (x) { return esc(x.order_id) + ': ' + esc(String(x.why || '').replace(/ — waiting in .*$/, '')); }).join('; ') + '). Nothing is lost: ' + (held.length === 1 ? 'it is' : 'they are') + ' in “Held for Seller Hub” at the top of this page — one press copies the message and opens the order.' : '') +
          (fails.length ? ' <span class="bad"><b>' + cnt(fails.length) + '</b> not sent:</span><ul style="margin:4px 0 0 18px;padding:0">' + fails.map(function (f) { return '<li>' + esc(f.order_id) + ' — ' + esc(f.why || '') + (f.link ? ' <a href="' + esc(f.link) + '" target="_blank" rel="noopener">open the order on eBay (Contact buyer)</a>' : '') + '</li>'; }).join('') + '</ul>' : '') + '<div class="row"><button type="button" class="tk-mopt" data-tkmno="1">Close</button></div>';
        countTicks(sc); loadTpl();
        return;
      }
      var jb = jobs[k];
      bx.innerHTML = '<span class="spinner" style="width:12px;height:12px"></span> sending… ' + cnt(done) + ' of ' + cnt(total) + (jb.tries ? ' (retrying ' + esc(jb.ids[0]) + ')' : '');
      api('trackingNotifySend', jb.body).then(function (r) {
        var pend = [];
        (r.results || []).forEach(function (x) { if (x.ok) { okN++; markSent([x.order_id], x.opt || o, x.at || new Date().toISOString()); setPick(x.order_id, 0, false); } else if (x.held) { held.push(x); setPick(x.order_id, 0, false); } else if (x.pending) pend.push(x.order_id); else fails.push(x); });
        if (pend.length && jb.tries < 4) { jb.tries++; step(); return; }
        pend.forEach(function (id) { fails.push({ order_id: id, why: 'the Engine did not reach this buyer in time — press Send again' }); });
        done += jb.ids.length; k++; step();
      })['catch'](function (e) {
        if (jb.tries < 1) { jb.tries++; setTimeout(step, 1500); return; }
        /* 12 Dec: the page lost the Engine's answer — if the Engine had started the send and eBay did not take it, the
           message moves into Held for Seller Hub by itself within 5 minutes; if it never started, the tick stays here */
        jb.ids.forEach(function (id) { fails.push({ order_id: id, why: String((e && e.message) || e) + ' — the tick stays; if the Engine had begun the send it appears in “Held for Seller Hub” within 5 minutes, otherwise press Send again' }); }); done += jb.ids.length; k++; step();
      });
    };
    step();
  }
  /* ---- 9 Dec (owner): copy lines, the four scan replies under each row, and a pick of 1-4 per buyer ----
     "Evri will not open the details without the buyer's postcode — show it under the link with a copy button; Royal Mail
     and InPost: the number again as text with a copy button; under each row the replies Option 1, 2, 3 (and 4) built from
     the nature of the latest scan; beside the tick a box to pick which option that buyer is sent." The replies and the
     postcode come from the engine (trackingReplyOptions), forty rows at a time, only for rows on or near the screen. */
  var PC_NEED = { evri: 1, yodel: 1 };
  function copyBtn(v, what) { return '<button type="button" class="tk-cpb" data-tkcopy="' + esc(v) + '" title="copy the ' + esc(what) + '">copy</button>'; }
  function copyText(v, btn) {
    var done = function () { btn.textContent = 'copied'; btn.classList.add('ok'); setTimeout(function () { btn.textContent = 'copy'; btn.classList.remove('ok'); }, 1500); };
    var fb = function () { try { var ta = document.createElement('textarea'); ta.value = v; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); } catch (x) {} done(); };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(done, fb); else fb(); } catch (x) { fb(); }
  }
  function copyLines(r) {
    if (!r.tracking) return '';
    var h = '<div class="tk-cp"><span>No.</span><code>' + esc(r.tracking) + '</code>' + copyBtn(r.tracking, 'tracking number') + '</div>';
    if (r.order_id && PC_NEED[courierKey(r)]) {
      var x = (TK.rx || {})[r.order_id];
      h += '<div class="tk-cp" data-tkpc="' + esc(r.order_id) + '"' + (x && x.addr_tried ? ' data-rxd="1"' : '') + '>' + pcHtml(x && x.addr_tried ? x : null) + '</div>';
    }
    return h;
  }
  function pcHtml(x) {
    if (!x) return '<span>Postcode</span><span class="dim">reading…</span>';
    if (x.postcode) return '<span>Postcode</span><code>' + esc(x.postcode) + '</code>' + copyBtn(x.postcode, 'postcode');
    return '<span>Postcode</span><span class="dim">' + esc(x.addr_err ? 'not read — ' + x.addr_err : (x.ok === false ? 'not read' : 'not given')) + '</span>';
  }
  function pickerHtml(r) {
    var pk = (TK.pick || {})[r.order_id] || 0;
    return '<span class="tk-pk" title="which reply this buyer gets — the four are written under the row">' + [1, 2, 3, 4].map(function (n) { return '<button type="button" class="' + (pk === n ? 'on' : '') + '" data-tkpick="' + esc(r.order_id) + '|' + n + '" title="' + esc('send this buyer reply Option ' + n) + '">' + n + '</button>'; }).join('') + '</span>';
  }
  function rxHtml(id) {
    var x = (TK.rx || {})[id];
    if (!x) return '<div class="tk-rxk"><span class="spinner" style="width:10px;height:10px"></span> writing the replies for this buyer…</div>';
    if (!x.ok) return '<div class="tk-rxk">No replies for this order: ' + esc(x.why || '') + '</div>';
    var pk = (TK.pick || {})[id] || 0;
    var ce = !!TK.rxCanEdit, E = TK.rxEdit || {};
    /* 10 Dec (owner): the four boxes are independent — Save makes that box's text THE standard Option n for every parcel, whatever its
       scan; Clear empties the box (not offered); "scan text" brings the scan-built wording back. The owner's words are kept as written. */
    var hidden = [1, 2, 3, 4].filter(function (n) { return !(x.options || []).some(function (op) { return op.n === n; }); });
    return '<div class="tk-rxk">Replies for this buyer · latest scan read as <b>' + esc(x.kind_label || x.kind) + '</b>' + (x.scan ? ' — “' + esc(x.scan) + '”' : '') + ' · press an option’s heading (or its number beside the tick) to pick it' + (ce ? ' · <b>Edit</b> + Save makes that box the standard message for every parcel; <b>Clear</b> empties it' : '') + '</div><div class="tk-rxw">' +
      (x.options || []).map(function (op) {
        var ed = E.id === id && E.n === op.n, key = esc(id) + '|' + op.n;
        var tools = ce ? '<span class="tk-rxt">' + (ed ? '<button type="button" class="sv" data-tkrxsave="' + key + '">Save</button><button type="button" data-tkrxcancel="' + key + '">Cancel</button>'
          : (TK.rxReset === id + '|' + op.n ? '<button type="button" class="sv" data-tkrxreset2="' + key + '">Yes, scan text</button><button type="button" data-tkrxno="' + key + '">No</button>'
            : (TK.rxClear === id + '|' + op.n ? '<button type="button" class="sv" data-tkrxclear2="' + key + '">Yes, empty it</button><button type="button" data-tkrxno="' + key + '">No</button>'
            : '<button type="button" data-tkrxedit="' + key + '" title="edit this message; Save keeps it as Option ' + op.n + ' for every parcel">Edit</button><button type="button" data-tkrxclear="' + key + '" title="empty Option ' + op.n + ' so it is not offered on any parcel">Clear</button>' + (op.saved ? '<button type="button" data-tkrxreset="' + key + '" title="go back to the wording built from each parcel’s own scan">scan text</button>' : '')))) + '</span>' : '';
        var badge = op.saved ? '<div class="tk-rxs">✓ ' + (op.saved.all ? 'standard message for every parcel' : 'saved text for this kind of scan') + (op.saved.at ? ' · ' + esc(niceAt(op.saved.at)) : '') + (op.saved.by ? ' · ' + esc(String(op.saved.by).split('@')[0]) : '') + '</div>' : (op.saved_skip ? '<div class="tk-rxs dim">' + esc(op.saved_skip) + '</div>' : '');
        return '<div class="tk-rxo' + (pk === op.n ? ' on' : '') + (ed ? ' ed' : '') + '"><div class="hr"><div class="h" data-tkpick="' + key + '" title="pick this reply for this buyer">' + (pk === op.n ? '✓ ' : '') + 'Option ' + op.n + ' · ' + esc(op.name) + '</div>' + tools + '</div>' + badge +
          (ed ? '<input type="text" class="tk-rxnm" maxlength="60" data-tkrxnm="' + key + '" value="' + esc(op.name) + '" placeholder="name of this option" style="width:100%;margin:4px 0;font:inherit;padding:4px 6px;background:#0b0e14;color:inherit;border:1px solid #2a3140;border-radius:6px"><textarea class="tk-rxta" data-tkrxta="' + key + '">' + esc(op.text) + '</textarea><div class="tk-rxs dim">' + (E.msg ? esc(E.msg) : 'Save keeps this as Option ' + op.n + ' for every parcel. {name}, {item}, {tracking}, {courier}, {scan}, {when} are filled in for each buyer; this buyer’s own values are turned into those words when you save.') + '</div>' : '<div class="x">' + esc(op.text) + '</div>') + '</div>';
      }).join('') + (hidden.length && ce ? '<div class="tk-rxo" style="opacity:.7"><div class="hr"><div class="h">Option ' + hidden.join(', Option ') + ' · empty (not offered)</div><span class="tk-rxt">' + hidden.map(function (n) { return '<button type="button" data-tkrxreset2="' + esc(id) + '|' + n + '" title="bring Option ' + n + ' back with the scan-built wording">bring back ' + n + '</button>'; }).join('') + '</span></div></div>' : '') + '</div>';
  }
  /* 9 Dec (owner): Edit / Save on every reply option — what is saved becomes the reply for every parcel of that scan kind */
  function rxEditClick(t) {
    var a = function (k) { return t.getAttribute(k); };
    var k = a('data-tkrxedit') || a('data-tkrxsave') || a('data-tkrxcancel') || a('data-tkrxreset') || a('data-tkrxreset2') || a('data-tkrxno') || a('data-tkrxclear') || a('data-tkrxclear2');
    if (!k) return false;
    var pp = String(k).split('|'), id = pp[0], n = Number(pp[1]) || 0, x = (TK.rx || {})[id];
    if (!x || !n) return true;
    if (a('data-tkrxedit')) { TK.rxEdit = { id: id, n: n }; TK.rxClear = ''; TK.rxReset = ''; paintRx(id); var ta = document.querySelector('textarea[data-tkrxta="' + cssq(k) + '"]'); if (ta) ta.focus(); return true; }
    if (a('data-tkrxcancel')) { TK.rxEdit = null; paintRx(id); return true; }
    /* "scan text" and "Clear" ask once, in place: Yes / No */
    if (a('data-tkrxreset')) { TK.rxReset = id + '|' + n; TK.rxClear = ''; paintRx(id); return true; }
    if (a('data-tkrxclear')) { TK.rxClear = id + '|' + n; TK.rxReset = ''; paintRx(id); return true; }
    if (a('data-tkrxno')) { TK.rxReset = ''; TK.rxClear = ''; paintRx(id); return true; }
    /* 10 Dec (owner): every save is for every parcel (all: 1) — the four boxes are independent standards */
    var reset = !!a('data-tkrxreset2'), blank = !!a('data-tkrxclear2'), body = { kind: x.kind, n: n, order_id: id, all: 1 };
    if (reset) { TK.rxReset = ''; body.reset = 1; t.disabled = true; t.textContent = 'saving…'; }
    else if (blank) { TK.rxClear = ''; body.blank = 1; t.disabled = true; t.textContent = 'saving…'; }
    else {
      var ta2 = document.querySelector('textarea[data-tkrxta="' + cssq(k) + '"]'); if (!ta2) return true;
      body.text = ta2.value;
      var nm = document.querySelector('input[data-tkrxnm="' + cssq(k) + '"]'); if (nm) body.name = nm.value;
      t.disabled = true; t.textContent = 'saving…';
    }
    api('trackingReplyTplSave', body).then(function (r) {
      TK.rxEdit = null;
      /* every open parcel is written again: a standard option applies to all of them */
      Object.keys(TK.rx || {}).forEach(function (oid) { if (oid !== id) { delete TK.rx[oid]; Array.prototype.forEach.call(document.querySelectorAll('[data-tkrx="' + cssq(oid) + '"]'), function (el) { el.removeAttribute('data-rxd'); }); } });
      x.options = r.options || x.options; paintRx(id); rxTick();
      if (r.note) { var nt = document.querySelector('[data-tkrx="' + cssq(id) + '"] .tk-rxk'); if (nt) nt.innerHTML += ' <span style="color:var(--warn)">Note: ' + esc(r.note) + '</span>'; }
    })['catch'](function (e) {
      var keep2 = (document.querySelector('textarea[data-tkrxta="' + cssq(k) + '"]') || {}).value;
      TK.rxEdit = { id: id, n: n, msg: (reset ? 'Not put back to the scan text: ' : blank ? 'Not emptied: ' : 'Not saved: ') + String((e && e.message) || e) };
      paintRx(id);
      var t4 = document.querySelector('textarea[data-tkrxta="' + cssq(k) + '"]'); if (t4 && keep2 != null) t4.value = keep2;
    });
    return true;
  }
  function cssq(v) { return String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"'); }
  function setPick(id, n, tick) {
    TK.pick = TK.pick || {};
    if (n) TK.pick[id] = n; else delete TK.pick[id];
    Array.prototype.forEach.call(document.querySelectorAll('[data-tkpick^="' + cssq(id) + '|"]'), function (b) {
      var m = Number(String(b.getAttribute('data-tkpick')).split('|')[1]);
      b.classList.toggle('on', m === n);
      if (b.classList.contains('h')) { b.textContent = (m === n ? '✓ ' : '') + b.textContent.replace(/^✓ /, ''); var cd = b.closest ? b.closest('.tk-rxo') : null; if (cd) cd.classList.toggle('on', m === n); }
    });
    if (tick && n) Array.prototype.forEach.call(document.querySelectorAll('input[data-tkmo="' + cssq(id) + '"]'), function (c) { if (!c.checked) { c.checked = true; var s2 = scopeOf(c); if (s2) countTicks(s2); } });
  }
  /* 9 Dec (owner: "instant"): every open list's replies are read ahead, forty at a time, before the person scrolls to them */
  function rxNear(el) { return !!el.offsetParent; }
  function paintRx(id) {
    var x = TK.rx[id];
    Array.prototype.forEach.call(document.querySelectorAll('[data-tkrx="' + cssq(id) + '"]'), function (el) { el.innerHTML = rxHtml(id); el.setAttribute('data-rxd', '1'); });
    if (x && x.addr_tried) Array.prototype.forEach.call(document.querySelectorAll('[data-tkpc="' + cssq(id) + '"]'), function (el) { el.innerHTML = pcHtml(x); el.setAttribute('data-rxd', '1'); });
  }
  function rxTick() {
    if (TK.rxBusy || document.hidden || !canMsg() || Date.now() < (TK.rxWait || 0)) return;
    TK.rx = TK.rx || {};
    var want = [], addr = [], seen = {};
    Array.prototype.forEach.call(document.querySelectorAll('[data-tkrx]:not([data-rxd]),[data-tkpc]:not([data-rxd])'), function (el) {
      var isPc = el.hasAttribute('data-tkpc'), id = el.getAttribute(isPc ? 'data-tkpc' : 'data-tkrx'), x = TK.rx[id];
      if (x && (!isPc || x.addr_tried)) { paintRx(id); return; }
      if (seen[id] || want.length >= 40 || !rxNear(el)) return;
      seen[id] = 1; want.push(id);
      if (isPc || document.querySelector('[data-tkpc="' + cssq(id) + '"]')) addr.push(id);
    });
    if (!want.length) return;
    TK.rxBusy = true;
    api('trackingReplyOptions', { order_ids: want, addr: addr }).then(function (r) {
      TK.rxBusy = false; TK.rxCanEdit = !!r.can_edit;
      setTimeout(rxTick, 0);
      (r.results || []).forEach(function (x) { if (addr.indexOf(x.order_id) >= 0) x.addr_tried = 1; TK.rx[x.order_id] = x; paintRx(x.order_id); });
    })['catch'](function () { TK.rxBusy = false; TK.rxWait = Date.now() + 20000; });
  }
  /* the three options: Management writes them, everyone who may send reads them */
  function loadTpl(cb) {
    api('trackingNotifyTemplates', {}).then(function (r) { TK.tpl = r; paintTpl(); if (cb) cb(); })['catch'](function (e) { var el = q('tkTpls'); if (el) el.innerHTML = '<div class="tk-err">' + esc(String((e && e.message) || e)) + '</div>'; });
  }
  function paintTpl() {
    var el = q('tkTpls'), R = TK.tpl; if (!el || !R) return;
    var T = R.templates || [], ed = !!R.can_edit;
    var ex = 'Hi {name}, thank you for your order of {item}. Your parcel is in the UK with {courier} and is running a few days later than we planned. Please allow a few more days — it is on its way to you. Thank you for your patience.';
    var h = '<div class="tk-note" style="margin:0 0 10px">Write each message once; it is kept by the engine and used every time you press Submit. <b>Option 1</b> is picked by default — press another option on the list to use it instead. ' +
      'Words in braces are filled in for each buyer: <b>{name}</b> first name · <b>{item}</b> the item · <b>{order}</b> the order number · <b>{tracking}</b> the tracking number · <b>{courier}</b> the UK courier. ' +
      'The engine will not message an order cancelled on eBay or older than 30 days, and never sends the same option twice to one order. ' +
      (R.sent_total ? 'Sent so far: <b>' + cnt(R.sent_total) + '</b>, the last ' + esc(niceAt(R.last_sent)) + '.' : 'Nothing sent from this page yet.') +
      (R.updated_at ? ' Options last saved ' + esc(String(R.updated_at).slice(0, 16)) + ' UTC.' : '') + '</div><div class="tk-tpls">';
    [0, 1, 2].forEach(function (i) {
      var t = T[i] || {};
      h += '<div class="tk-tpl"><div class="k">Option ' + (i + 1) + (i === 0 ? ' · the default' : '') + '</div>' +
        '<input type="text" id="tkTplN' + i + '" maxlength="60" value="' + esc(t.name || ('Option ' + (i + 1))) + '"' + (ed ? '' : ' readonly') + '>' +
        '<textarea id="tkTplT' + i + '" maxlength="2000" placeholder="' + esc(i === 0 ? 'e.g. ' + ex : 'the text of this option') + '"' + (ed ? '' : ' readonly') + '>' + esc(t.text || '') + '</textarea></div>';
    });
    h += '</div>' + (ed ? '<div style="display:flex;gap:10px;align-items:center;margin-top:10px"><button class="minibtn" id="tkTplSave">Save the three options</button><span class="tk-note" id="tkTplMsg" style="margin:0"></span></div>' : '<div class="tk-note" style="margin-top:8px">Only Management can change these.</div>');
    el.innerHTML = h;
    var sv = q('tkTplSave');
    if (sv) sv.onclick = function () {
      var arr = [0, 1, 2].map(function (i) { return { name: q('tkTplN' + i).value, text: q('tkTplT' + i).value }; });
      /* 10 Dec 2026 (owner): the courier-confirmed lost-in-transit message may name the remedy (replacement or full refund, the buyer's choice); every other option keeps it unnamed */
      var warn = arr.some(function (a) { return /refund|replace(ment)?/i.test(a.text) && !/lost in transit/i.test(a.text); });
      var m = q('tkTplMsg'); if (m) m.textContent = 'saving…';
      api('trackingNotifyTemplates', { save: 1, templates: arr }).then(function (r) {
        TK.tpl = r; paintTpl();
        var m2 = q('tkTplMsg'); if (m2) m2.innerHTML = 'Saved.' + (warn ? ' <span style="color:var(--warn)">Note: an option names a refund or replacement — the customer-service policy keeps those unnamed, except in the courier-confirmed lost-in-transit message.</span>' : '');
        Array.prototype.forEach.call(document.querySelectorAll('[data-tkmopt]'), function (b) { var t = (r.templates || [])[Number(b.getAttribute('data-tkmopt')) - 1] || {}; b.textContent = t.name || ('Option ' + b.getAttribute('data-tkmopt')); b.classList.toggle('empty', !String(t.text || '').trim()); b.title = String(t.text || '(no text yet)').slice(0, 300); });
      })['catch'](function (e) { var m3 = q('tkTplMsg'); if (m3) m3.innerHTML = '<span style="color:var(--warn)">' + esc(String((e && e.message) || e)) + '</span>'; });
    };
  }
  function rowsTable(list, d, k) {
    var showStage = !(STAGE_TILES.some(function (t) { return t[0] === k; }) && k !== 'orders');
    var h = '<div class="tk-wrap"><table class="tk-rows"><thead><tr>' + (canMsg() ? '<th></th>' : '') + '<th>Account</th><th>Order</th><th>Tracking</th><th>Courier</th>' + (showStage ? '<th>Where</th>' : '') + '<th>' + (k === 'delivered' ? 'Delivered' : 'Latest scan') + '</th><th>eBay</th></tr></thead><tbody>';
    list.forEach(function (r) {
      var eb = r.cancelled ? '<span class="tk-pill x">' + esc(r.mark || 'yellow') + '</span>' : (r.ebay === 'ok' ? '<span class="tk-pill ok">live</span>' : (r.ebay === 'cancelled' ? '<span class="tk-pill bad">cancelled</span>' : '<span class="tk-pill warn">not found</span>'));
      var scan = k === 'delivered' ? '<span class="sc">' + esc(niceAt(r.delivered_at)) + '</span>'
        : (r.tracking ? '<span class="sc">' + (r.latest_desc ? '“' + esc(r.latest_desc) + '” <small>' + esc(niceAt(r.latest_at)) + '</small>' : (r.unchecked ? '<small>first read in the queue</small>' : '<small>no scan yet · ' + cnt(r.checks) + ' read' + (r.checks === 1 ? '' : 's') + '</small>')) + '</span>' : '<span class="sc"><small>no number in the book</small></span>');
      h += '<tr>' + (canMsg() ? '<td class="w">' + msgCk(r) + '</td>' : '') + '<td class="w"><b>' + esc(r.account) + '</b></td>' +
        '<td class="w"><a class="mono" href="https://www.ebay.co.uk/sh/ord/details?orderid=' + encodeURIComponent(r.order_id) + '" target="_blank" rel="noopener noreferrer" title="open in eBay Seller Hub (sign in to ' + esc(r.account) + ' first)">' + esc(r.order_id) + ' ↗</a>' + (r.title ? '<span class="ti" title="' + esc(r.title) + '">' + esc(r.title) + '</span>' : '') + '</td>' +
        '<td class="w">' + trkLink(r) + '</td>' +
        '<td class="w dim">' + esc(r.dest_cp && courierKey({ dest_cp: r.dest_cp }) !== courierKey({ courier: r.courier }) ? r.dest_cp : (r.courier || r.dest_cp || '')) + '</td>' +
        (showStage ? '<td class="w">' + stagePill(r, d) + '</td>' : '') +
        '<td>' + scan + quietHint(r) + (k === 'problems' || k === 'late_risk' || k === 'risk' || k === 'in_uk' || k === 'not_uk' || k === 'open' || k === 'orders' ? '<div class="sc" style="margin-top:2px"><span class="tk-pill">day ' + esc(String(r.age || '')) + '</span> ' + flagPills(r, d) + '</div>' : '') + '</td>' +
        '<td class="w" data-tkeb="1">' + eb + msgPill(r) + '</td></tr>' +
        (canMsg() && r.order_id && !r.cancelled ? '<tr class="tk-rx"><td colspan="' + ((canMsg() ? 1 : 0) + 6 + (showStage ? 1 : 0)) + '" data-tkrx="' + esc(r.order_id) + '"' + (TK.rx && TK.rx[r.order_id] ? ' data-rxd="1"' : '') + '>' + rxHtml(r.order_id) + '</td></tr>' : '');
    });
    return h + '</tbody></table></div>';
  }

  /* ---------------- the charts: four bars a day, side by side, and the delivered line ----------------
     4 Dec (owner): "the stacked graph is simplistic — align each day's bars next to each other, make it dynamic,
     make its meaning plain". Per order day: delivered · in the UK · not in the UK yet · no tracking, as four bars
     from the same baseline, the delivered share as a line on the right axis, the 10-day rule as a wall, today
     marked, and the "will miss" count flagged in red above the day. */
  function groupedSvg(days, rowOf, today, opt) {
    opt = opt || {};
    var R = (TK.data && TK.data.rules) || {}, rule = n0(R.delivered_days) || 10;
    var W = 980, H = opt.height || 260, L = 42, Rr = 58, Tt = 38, B = 44, n = Math.max(1, days.length), slot = (W - L - Rr) / n, gap = Math.min(14, slot * 0.22), bw = (slot - gap) / 4;
    var mx = 1, rows = {};
    days.forEach(function (d) { var r = rowOf(d); rows[d] = r; if (r) mx = Math.max(mx, n0(r.delivered), inUkOf(r), notUkOf(r), n0(r.no_tracking)); });
    mx = Math.ceil(mx / 5) * 5 || 5;
    function Y(v) { return H - B - v / mx * (H - B - Tt); }
    function Yp(p) { return H - B - p / 100 * (H - B - Tt); }
    var g = '';
    [0.25, 0.5, 0.75, 1].forEach(function (f) { var gy = Y(mx * f); g += '<line class="gridln" x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - Rr) + '" y2="' + gy.toFixed(1) + '"/><text class="axis" x="' + (L - 6) + '" y="' + (gy + 3).toFixed(1) + '" text-anchor="end">' + Math.round(mx * f) + '</text>'; });
    [0, 50, 100].forEach(function (p) { g += '<text class="axis" x="' + (W - Rr + 6) + '" y="' + (Yp(p) + 3).toFixed(1) + '" style="fill:var(--gold-a)">' + p + '%</text>'; });
    g += '<text class="axis" x="' + (L - 6) + '" y="' + (Tt - 14) + '" text-anchor="end">orders</text><text class="axis" x="' + (W - Rr + 6) + '" y="' + (Tt - 14) + '" style="fill:var(--gold-a)">delivered</text>';
    var pts = [], bars = '', wall = '';
    if (opt.cum) bars += '<rect x="' + L + '" y="' + (Tt - 2) + '" width="' + (slot * Math.min(opt.cum, n)).toFixed(1) + '" height="' + (H - B - Tt + 4) + '" rx="6" fill="rgba(212,175,55,.07)" stroke="var(--gold-a)" stroke-width="1" stroke-dasharray="3 3"/><text class="axis" x="' + (L + 6) + '" y="' + (Tt + 10) + '" style="fill:var(--gold-a);font-weight:800">' + (opt.cum === 1 ? '1 day' : opt.cum + ' days') + ' added together ↓</text>';
    days.forEach(function (day, i) {
      var r = rows[day], x0 = L + i * slot + gap / 2, cx = L + i * slot + slot / 2, nd = opt.journey ? daysBetween(opt.journey, day) + 1 : dayNo(day, today), o = r ? n0(r.orders) : 0;
      var ndWord = opt.journey ? 'day ' + nd : nd + (nd === 1 ? ' day' : ' days'), clickDay = opt.journey ? opt.journey : day;
      if (day === today) bars += '<rect x="' + (L + i * slot).toFixed(1) + '" y="' + Tt + '" width="' + slot.toFixed(1) + '" height="' + (H - B - Tt) + '" fill="rgba(212,175,55,.06)"/>';
      if (TK.day === day && !opt.noSel) bars += '<rect x="' + (L + i * slot + 1).toFixed(1) + '" y="' + (Tt - 2) + '" width="' + (slot - 2).toFixed(1) + '" height="' + (H - B - Tt + 4) + '" fill="none" stroke="var(--gold-a)" stroke-width="1.2" rx="6"/>';
      if (nd === rule) {
        /* 5 Dec: the span runs today-left, 13 days-right, and a journey runs day 1-left: in both, the days past the rule are to the right of day 10's slot */
        var wx = L + (i + 1) * slot;
        wall = '<line x1="' + wx.toFixed(1) + '" y1="' + (Tt - 4) + '" x2="' + wx.toFixed(1) + '" y2="' + (H - B) + '" stroke="var(--bad,#e5533d)" stroke-width="1.2" stroke-dasharray="4 3"/>' +
          '<text class="axis" x="' + (wx - 5).toFixed(1) + '" y="' + (Tt - 6) + '" text-anchor="end" style="fill:var(--gold-a);font-weight:800">within the ' + rule + '-day rule ←</text><text class="axis" x="' + (wx + 5).toFixed(1) + '" y="' + (Tt - 6) + '" style="fill:var(--bad,#e5533d);font-weight:800">→ past the rule</text>';
      }
      var lab = '<text class="axis" x="' + cx.toFixed(1) + '" y="' + (H - 24) + '" text-anchor="middle" font-size="11"' + (TK.day === day && !opt.noSel ? ' style="fill:var(--gold-a);font-weight:800"' : ' style="fill:#aab2bd;font-weight:800"') + '>' + ndWord + '</text><text class="axis" x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + esc(dowOf(day).slice(0, 3) + ' ' + niceDay(day)) + (day === today ? ' · today' : '') + '</text>';
      if (!o) { bars += '<g data-tkcd="' + esc(clickDay) + '" style="cursor:pointer"><rect x="' + (L + i * slot).toFixed(1) + '" y="' + Tt + '" width="' + slot.toFixed(1) + '" height="' + (H - Tt) + '" fill="transparent"/>' + lab + '<text class="axis" x="' + cx.toFixed(1) + '" y="' + (H - B - 6) + '" text-anchor="middle">no orders</text></g>'; return; }
      var ser = [['delivered', n0(r.delivered), C.delivered], ['in the UK, not yet delivered', inUkOf(r), C.uk], ['not in the UK yet', notUkOf(r), C.china], ['no tracking in the book', n0(r.no_tracking), C.none]];
      var top = Y(Math.max.apply(null, ser.map(function (q) { return q[1]; })));
      var gg = '<g data-tkcd="' + esc(clickDay) + '" style="cursor:pointer"><title>' + esc((opt.journey ? 'day ' + nd + ' of the journey' : dayTitle(day, today)) + ' · ' + dowOf(day) + ' ' + niceDay(day) + ' · ' + cnt(o) + ' orders · ' + ser.map(function (q) { return cnt(q[1]) + ' ' + q[0]; }).join(' · ') + (n0(r.problems) ? ' · ' + cnt(r.problems) + ' courier alerts' : '') + (n0(r.late_risk) ? ' · ' + cnt(r.late_risk) + ' will miss the rule' : '')) + '</title>';
      gg += '<rect x="' + (L + i * slot).toFixed(1) + '" y="' + Tt + '" width="' + slot.toFixed(1) + '" height="' + (H - Tt) + '" fill="transparent"/>';
      ser.forEach(function (q, j) { var hh = q[1] / mx * (H - B - Tt); if (hh < 1.5 && q[1]) hh = 1.5; gg += '<rect x="' + (x0 + j * bw).toFixed(1) + '" y="' + (H - B - hh).toFixed(1) + '" width="' + Math.max(2, bw - 1.5).toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="2" fill="' + q[2] + '"' + (q[1] ? '' : ' opacity=".25"') + '/>' + (q[1] && bw > 11 ? '<text x="' + (x0 + j * bw + (bw - 1.5) / 2).toFixed(1) + '" y="' + (H - B - hh - 3).toFixed(1) + '" text-anchor="middle" font-size="9" font-weight="800" fill="#c9ced6">' + cnt(q[1]) + '</text>' : ''); });
      gg += '<text x="' + cx.toFixed(1) + '" y="' + (Math.min(top, H - B) - 16).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="900" fill="#e8ebef">' + cnt(o) + '</text>';
      if (n0(r.late_risk)) gg += '<text x="' + cx.toFixed(1) + '" y="' + (Math.min(top, H - B) - 28).toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--bad,#e5533d)">' + cnt(r.late_risk) + ' will miss</text>';
      else if (n0(r.problems)) gg += '<text x="' + cx.toFixed(1) + '" y="' + (Math.min(top, H - B) - 28).toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--warn,#e0a800)">' + cnt(r.problems) + ' alert' + (n0(r.problems) === 1 ? '' : 's') + '</text>';
      bars += gg + lab + '</g>';
      pts.push({ x: cx, y: Yp(o ? n0(r.delivered) / o * 100 : 0), label: '', title: Math.round(n0(r.delivered) / o * 100) + '% delivered' });
    });
    var line = pts.length > 1 ? '<path d="M' + pts.map(function (p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' L') + '" fill="none" stroke="var(--gold-a)" stroke-width="2" stroke-linejoin="round" stroke-dasharray="1 0" opacity=".9"/>' : '';
    line += pts.map(function (p) { return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="3.4" fill="var(--panel)" stroke="var(--gold-a)" stroke-width="2"><title>' + esc(p.title) + '</title></circle>'; }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '">' + g + wall + bars + line + '</svg>' +
      '<div class="tk-legend" style="margin-top:6px"><span><i style="background:' + C.delivered + '"></i>delivered (courier scan)</span><span><i style="background:' + C.uk + '"></i>in the UK, not yet delivered</span><span><i style="background:' + C.china + '"></i>not in the UK yet (flying, China, no scan)</span><span><i style="background:' + C.none + '"></i>no tracking in the book</span><span><i style="background:var(--gold-a);border-radius:50%"></i>delivered share, right axis</span><span><i style="background:var(--bad,#e5533d);border-radius:50%"></i>will miss the 10-day rule</span><span style="color:var(--text-3)">cancelled (yellow / orange) rows are not in the bars</span></div>';
  }
  /* 5 Dec (owner): "next to the first date I want a date option: I pick any calendar date and the chart shows
     that date's orders and their 13-day journey so far — the same bars, but day 1 … day 13 from the order date".
     The rows of that one day come from the engine (every row carries its milestone times: first scan, left China,
     arrived UK, delivered), and each day's bar is where every parcel stood by the END of that day (UK clock):
     delivered by then · in the UK by then · not yet in the UK · no tracking number on the row (as it is today) */
  function journeyRows(D, rows, today) {
    var R = (TK.data && TK.data.rules) || {}, rule = n0(R.delivered_days) || 10;
    var live = rows.filter(function (r) { return !r.cancelled; });
    var n = Math.min(Math.max(rule + 4, 14), dayNo(D, today)), out = [];
    for (var i = 0; i < n; i++) {
      var day = shiftDay(D, i), row = { day: day, orders: live.length, delivered: 0, arrived_uk: 0, left_china: 0, in_china: 0, no_tracking: 0, problems: 0, late_risk: 0, cancelled: rows.length - live.length };
      live.forEach(function (r) {
        var by = function (ts) { return ts && ukYmd(ts) <= day; };
        if (!r.tracking) row.no_tracking++;
        else if (by(r.delivered_at)) row.delivered++;
        else if (by(r.arrived_uk_at)) row.arrived_uk++;
        else if (by(r.left_china_at)) row.left_china++;
        else row.in_china++;
        if (day === today) { if (r.flags && r.flags.length) row.problems++; if (r.late) row.late_risk++; }
      });
      out.push(row);
    }
    return out;
  }
  function journeyFetch(D, done) {
    var key = D + '|' + cumAcct();
    if (TK.jrows[key]) { done(TK.jrows[key]); return; }
    if (TK.jbusy === key) return;
    TK.jbusy = key;
    api('trackingBoard', { window: 'custom', from: D, to: D, account: cumAcct(), box: 'orders', lean: 1 }).then(function (d) {
      TK.jbusy = ''; TK.jrows[key] = { list: d.list || [], total: n0(d.list_total), today: d.today_uk || d.today }; done(TK.jrows[key]);
    })['catch'](function (e) { TK.jbusy = ''; done({ list: [], total: 0, err: String((e && e.message) || e) }); });
  }
  function paintJourneyChart() {
    var d = TK.data, el = q('tkChart'), D = TK.jday; if (!el || !d || !D) return;
    var title = q('tkChartTitle'); if (title) title.innerHTML = 'The journey of ' + esc(dowOf(D) + ' ' + niceDay(D)) + '’s orders <span class="hint">day 1 = the order day · each bar is where the parcels stood by the end of that day · ' + esc(cumAcct() || 'all accounts') + '</span>';
    el.innerHTML = '<div class="tk-empty" style="padding:14px 0"><span class="spinner" style="width:12px;height:12px"></span> reading the orders of ' + esc(niceDay(D)) + '…</div>';
    journeyFetch(D, function (L) {
      var el2 = q('tkChart'); if (!el2 || TK.jday !== D) return;
      if (L.err) { el2.innerHTML = '<div class="tk-err"><b>The engine did not answer.</b> ' + esc(L.err) + '</div>'; return; }
      var today = L.today || d.today, rows = journeyRows(D, L.list, today);
      if (!L.list.length) { el2.innerHTML = '<div class="tk-empty" style="padding:14px 0">No orders on ' + esc(dowOf(D) + ' ' + niceDay(D)) + (cumAcct() ? ' for ' + esc(cumAcct()) : '') + ' — nothing in the books or in eBay for that day.</div>'; return; }
      var last = rows[rows.length - 1], o = n0(last.orders), age = dayNo(D, today), R = d.rules || {}, rule = n0(R.delivered_days) || 10;
      var sum = '<div class="tk-jsum"><span><b>' + cnt(o) + '</b> orders' + (last.cancelled ? ' <span style="color:var(--text-3)">(' + cnt(last.cancelled) + ' cancelled, out)</span>' : '') + '</span>' +
        '<span>today is <b>day ' + age + '</b>' + (age > rule ? ' <span class="bad">· past the ' + rule + '-day rule</span>' : ' of ' + rule) + '</span>' +
        '<span class="ok"><b>' + cnt(last.delivered) + '</b> delivered · ' + pct(last.delivered, o) + '</span>' +
        '<span><b>' + cnt(last.arrived_uk) + '</b> in the UK, not yet delivered</span>' +
        '<span class="warn"><b>' + cnt(last.left_china + last.in_china) + '</b> not in the UK yet</span>' +
        '<span><b>' + cnt(last.no_tracking) + '</b> no tracking</span>' +
        (last.late_risk ? '<span class="bad"><b>' + cnt(last.late_risk) + '</b> will miss the rule</span>' : '') +
        (last.problems ? '<span class="warn"><b>' + cnt(last.problems) + '</b> courier alerts</span>' : '') +
        (L.total > L.list.length ? '<span style="color:var(--text-3)">first ' + cnt(L.list.length) + ' of ' + cnt(L.total) + ' drawn</span>' : '') +
        '<span class="hint">press any bar: the day panel of ' + esc(niceDay(D)) + ' opens above with every group</span></div>';
      var byDay = {}; rows.forEach(function (r) { byDay[r.day] = r; });
      el2.innerHTML = sum + '<div class="tk-cbox" style="border:0;padding:0">' + groupedSvg(rows.map(function (r) { return r.day; }), function (day) { return byDay[day] || null; }, today, { journey: D, noSel: true }) + '</div>';
      Array.prototype.forEach.call(el2.querySelectorAll('[data-tkcd]'), function (g) { g.onclick = function () { var dd = this.getAttribute('data-tkcd'); if (TK.day !== dd) openDay(dd); var p = q('tkPanel'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
    });
  }
  function wireJourney() {
    var inp = q('tkJDate'), x = q('tkJClear'); if (!inp) return;
    inp.value = TK.jday; x.style.display = TK.jday ? '' : 'none';
    inp.onchange = function () { var v = String(inp.value || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return; TK.jday = v; x.style.display = ''; paintCum(); };
    x.onclick = function () { TK.jday = ''; inp.value = ''; x.style.display = 'none'; paintCum(); };
  }
  function paintChart() {
    var d = TK.data, el = q('tkChart'); if (!el || !d) return;
    wireJourney();
    if (TK.jday) { paintJourneyChart(); return; }
    var title = q('tkChartTitle'); if (title) title.innerHTML = 'Where each day’s parcels are <span class="hint">today on the left, ' + esc(String(spanDays(d).length)) + ' days on the right · four bars a day and the delivered line · ' + esc(cumAcct() || 'all accounts') + ' · press a day to open it</span>';
    var days = spanDays(d).slice().reverse();
    el.innerHTML = '<div class="tk-cbox" style="border:0;padding:0">' + groupedSvg(days, function (day) { return cutRow(d, day, cumAcct()); }, d.today, { cum: TK.cum }) + '</div>';
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkcd]'), function (g) { g.onclick = function () { openDay(this.getAttribute('data-tkcd')); }; });
  }
  /* ---------------- the combined card: 1 day … N days added together, all accounts or one ----------------
     4 Dec (owner): "press 1 day → one day; press 2 days → two days combined; … up to 14; and account by account" */
  var CUM_KEYS = ['orders', 'book_rows', 'cancelled', 'ebay_orders', 'not_in_book', 'ebay_ok', 'ebay_cancelled', 'ebay_missing', 'delivered', 'in_uk', 'not_uk', 'out_for_delivery', 'local', 'national', 'customs_cleared', 'arrived_uk', 'left_china', 'in_china', 'no_scan', 'no_tracking', 'problems', 'late_risk', 'late_day10', 'late_not_uk', 'late_past', 'late_no_courier', 'risk', 'risk_not_uk', 'risk_no_courier', 'risk_national'];
  function cutRow(d, day, account) {
    var c = (d.cuts || {})[day]; if (!c) return null;
    if (!account) return c.total || null;
    var f = null; (c.accounts || []).forEach(function (a) { if (a.account === account) f = a; });
    return f;
  }
  function sumRows(rows, label) { var o = { account: label }; CUM_KEYS.forEach(function (k) { o[k] = 0; }); rows.forEach(function (r) { if (!r) return; CUM_KEYS.forEach(function (k) { o[k] += n0(r[k]); }); }); return o; }
  /* the merged chart card (5 Dec): account chips in the header, the day numbers under them, the chart with today on the
     left, and — once a number is pressed — the N days added together under the chart. The account chips are the chart's
     own: they read the engine's per-account cuts, no reload. */
  function cumAcct() { return TK.cumAcct || TK.account || ''; }
  function paintCum() {
    var d = TK.data, dc = q('tkCumDays'), ac = q('tkCumAccts'), el = q('tkCum'); if (!dc || !ac || !el || !d) return;
    var days = spanDays(d).slice().reverse(), today = d.today, N = Math.min(days.length, 31), names = acctNames(d);
    var h = '<span class="tk-lbl">Days</span>';
    for (var k = 1; k <= N; k++) {
      var day = days[k - 1], r = cutRow(d, day, cumAcct());
      h += '<button class="tk-chip n' + (TK.cum === k ? ' on' : '') + '" data-tkcum="' + k + '" title="' + esc('today back to ' + dowOf(day) + ' ' + niceDay(day) + ' added together') + '">' + k + (k === 1 ? ' day' : ' days') + '<span class="k">' + (r ? cnt(r.orders) : '0') + '</span></button>';
    }
    h += '<span class="hint" style="margin-left:6px">press a number: today back to that day, added together, under the chart</span>';
    dc.innerHTML = h;
    ac.innerHTML = '<button class="tk-chip' + (!TK.cumAcct ? ' on' : '') + '" data-tkcuma="">' + (TK.account ? esc(TK.account) : 'All accounts') + '</button>' + names.filter(function (a) { return a !== TK.account; }).map(function (a) { return '<button class="tk-chip' + (TK.cumAcct === a ? ' on' : '') + '" data-tkcuma="' + esc(a) + '">' + esc(a) + '</button>'; }).join('');
    Array.prototype.forEach.call(dc.querySelectorAll('[data-tkcum]'), function (b) { b.onclick = function () { var k = Number(this.getAttribute('data-tkcum')); TK.cum = TK.cum === k ? 0 : k; paintCum(); }; });
    Array.prototype.forEach.call(ac.querySelectorAll('[data-tkcuma]'), function (b) { b.onclick = function () { TK.cumAcct = this.getAttribute('data-tkcuma'); paintCum(); }; });
    paintChart();
    if (!TK.cum || TK.jday) { el.innerHTML = ''; return; }
    var inc = days.slice(0, TK.cum), rows = inc.map(function (day) { return cutRow(d, day, cumAcct()); }), T = sumRows(rows, cumAcct() || 'All accounts');
    var first = inc[inc.length - 1], o = n0(T.orders);
    var out = '<div class="tk-note" style="margin:10px 0 8px"><b>' + (TK.cum === 1 ? '1 day' : TK.cum + ' days') + '</b> · every order from ' + esc(dowOf(first) + ' ' + niceDay(first)) + ' to today (' + esc(niceDay(today)) + ') added together · ' + esc(cumAcct() || 'all accounts') + '</div>';
    var CX = { sec: 'cum', from: first, to: today, account: cumAcct() }, S2 = function (box, n) { return Object.assign({ box: box, n: n }, CX); };
    out += '<div class="tk-kpis">' +
      kpi(cnt(T.orders), 'orders', cnt(T.book_rows) + ' rows in the books' + (n0(T.cancelled) ? ' · <b>' + cnt(T.cancelled) + '</b> yellow / orange taken out' : ''), '', S2('orders', T.orders)) +
      kpi(cnt(T.ebay_orders), 'eBay orders', n0(T.not_in_book) ? '<b style="color:var(--warn)">' + cnt(T.not_in_book) + '</b> in no day tab' : 'all in the books', n0(T.not_in_book) ? 'warn' : (n0(T.ebay_orders) ? 'ok' : 'dim'), S2('not_in_book', T.not_in_book)) +
      kpi(cnt(T.delivered) + '<span style="font-size:11px;color:var(--text-3);font-weight:700;margin-left:5px">' + pct(T.delivered, o) + '</span>', 'delivered', 'the courier’s scan says so', 'ok', S2('delivered', T.delivered)) +
      kpi(cnt(T.in_uk), 'in the UK, not yet delivered', cnt(T.out_for_delivery) + ' out for delivery · ' + cnt(T.local) + ' local · ' + cnt(T.national) + ' national', '', S2('in_uk', T.in_uk)) +
      kpi(cnt(notUkOf(T)), 'not in the UK yet', cnt(T.left_china) + ' flying · ' + cnt(chinaOf(T)) + ' in China / no scan', notUkOf(T) ? 'warn' : 'dim', S2('not_uk', notUkOf(T))) +
      kpi(cnt(T.no_tracking), 'no tracking in the book', '', n0(T.no_tracking) ? 'warn' : 'dim', S2('no_tracking', T.no_tracking)) +
      kpi(cnt(T.problems), 'courier alerts', '', n0(T.problems) ? 'warn' : 'dim', S2('problems', T.problems)) +
      kpi(cnt(T.late_risk), 'will miss the 10-day rule', n0(T.late_risk) ? lateWhy(T) : 'none', n0(T.late_risk) ? 'bad' : 'dim', S2('late_risk', T.late_risk)) +
      kpi(cnt(T.risk), 'at risk', n0(T.risk) ? riskWhy(T) : 'none', n0(T.risk) ? 'warn' : 'dim', S2('risk', T.risk)) +
    '</div>';
    var seg = [['Delivered', T.delivered, C.delivered], ['In the UK', T.in_uk, C.uk], ['Not in the UK yet', notUkOf(T), C.china], ['No tracking', T.no_tracking, C.none]];
    out += '<div class="tk-stack">' + seg.map(function (s2) { return n0(s2[1]) && o ? '<i style="width:' + (n0(s2[1]) / o * 100).toFixed(1) + '%;background:' + s2[2] + '" title="' + esc(s2[0] + ' ' + cnt(s2[1])) + '"></i>' : ''; }).join('') + '</div>' +
      '<div class="tk-legend">' + seg.map(function (s2) { return '<span><i style="background:' + s2[2] + '"></i><b>' + cnt(s2[1]) + '</b> ' + esc(s2[0]) + ' ' + pct(s2[1], o) + '</span>'; }).join('') + '</div>';
    if (!cumAcct()) {
      var per = {}; inc.forEach(function (day) { var c = (d.cuts || {})[day]; if (!c) return; (c.accounts || []).forEach(function (a) { (per[a.account] = per[a.account] || []).push(a); }); });
      var prow = Object.keys(per).map(function (a) { return sumRows(per[a], a); });
      out += '<div class="tk-cbox" style="margin-top:10px"><div class="ct">Account to account, the same ' + (TK.cum === 1 ? 'day' : TK.cum + ' days') + '</div>' + acctTable(prow, T, 'data-tkcumpick', '', CX) + '</div>';
    }
    el.innerHTML = out;
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkcumpick]'), function (tr) { var td = tr.querySelector('td'); if (td) td.onclick = function () { TK.cumAcct = tr.getAttribute('data-tkcumpick'); paintCum(); }; });
    bindNums(el);
  }
  /* 5 Dec (owner): the two account-to-account tables, replaced — the orders whose ten days end today and tomorrow,
     account by account, as bars: delivered · in the UK · not in the UK · no tracking, the delivered share, what is
     still to come and how many will miss. Press an account: that day and account open at the top. */
  function paintDeadline() {
    var d = TK.data, el = q('tkDeadline'); if (!el || !d) return;
    var R = d.rules || {}, rule = n0(R.delivered_days) || 10, today = d.today;
    var cols = [[rule, 'Final day today', 'their ' + rule + ' days end today'], [rule - 1, 'Final day tomorrow', 'one day left after today']];
    var h = '<div class="tk-dl">';
    cols.forEach(function (c, ci) {
      var day = shiftDay(today, -(c[0] - 1)), cut = (d.cuts || {})[day], T = cut ? cut.total : null, o = T ? n0(T.orders) : 0;
      h += '<div class="tk-dlc' + (ci === 0 ? ' today' : '') + '"><div class="h"><b>' + esc(c[1]) + '</b><span class="w">' + esc(c[0] + ' days · ' + dowOf(day) + ' ' + niceDay(day)) + ' · ' + esc(c[2]) + '</span>';
      var DX = { sec: 'dl', from: day, to: day, account: TK.account };
      if (T && o) {
        var left = o - n0(T.delivered);
        h += '<span class="w" style="flex-basis:100%"><i>' + numBtn('orders', o, DX) + '</i> orders · <span class="ok">' + numBtn('delivered', T.delivered, DX) + ' delivered (' + pct(T.delivered, o) + ')</span> · <i>' + numBtn('open', left, DX) + '</i> still to deliver: ' + numBtn('in_uk', T.in_uk, DX) + ' in the UK, ' + numBtn('not_uk', notUkOf(T), DX) + ' not in the UK, ' + numBtn('no_tracking', T.no_tracking, DX) + ' no tracking' + (n0(T.late_risk) ? ' · <span class="bad">' + numBtn('late_risk', T.late_risk, DX) + ' will miss</span>' : '') + (n0(T.risk) ? ' · <span style="color:var(--warn,#e0a800);font-weight:800">' + numBtn('risk', T.risk, DX) + ' at risk</span>' : '') + (n0(T.problems) ? ' · ' + numBtn('problems', T.problems, DX) + ' courier alerts' : '') + '</span>';
      }
      h += '</div>';
      if (!T || !o) { h += '<div class="tk-empty" style="padding:6px 0">No orders on ' + esc(dowOf(day) + ' ' + niceDay(day)) + '.</div></div>'; return; }
      var rows = (cut.accounts || []).filter(function (a) { return n0(a.orders); }).sort(function (a, b) { return n0(b.late_risk) - n0(a.late_risk) || (n0(a.delivered) / n0(a.orders)) - (n0(b.delivered) / n0(b.orders)) || n0(b.orders) - n0(a.orders); });
      rows.forEach(function (a) {
        var ao = n0(a.orders), dp = Math.round(n0(a.delivered) / ao * 100), left = ao - n0(a.delivered);
        var seg = [[a.delivered, C.delivered, 'delivered'], [a.in_uk, C.uk, 'in the UK'], [notUkOf(a), C.china, 'not in the UK'], [a.no_tracking, C.none, 'no tracking']];
        var AX = { sec: 'dl', from: day, to: day, account: a.account };
        h += '<div role="button" tabindex="0" class="tk-dla' + (TK.day === day && TK.account === a.account ? ' on' : '') + '" data-tkdl="' + esc(day + '|' + a.account) + '"><span class="nm">' + esc(a.account) + '<small>' + numBtn('orders', ao, AX) + ' orders · ' + numBtn('delivered', a.delivered, AX) + ' delivered · ' + numBtn('in_uk', a.in_uk, AX) + ' in UK · ' + numBtn('not_uk', notUkOf(a), AX) + ' not in UK' + (n0(a.no_tracking) ? ' · ' + numBtn('no_tracking', a.no_tracking, AX) + ' no trk' : '') + '</small></span>' +
          '<span class="bar">' + seg.map(function (sg) { return n0(sg[0]) ? '<i style="width:' + (n0(sg[0]) / ao * 100).toFixed(1) + '%;background:' + sg[1] + '" title="' + esc(cnt(sg[0]) + ' ' + sg[2]) + '"></i>' : ''; }).join('') + '</span>' +
          '<span class="pc' + (dp < 80 ? ' low' : '') + '">' + dp + '%</span>' +
          '<span class="st">' + (left ? numBtn('open', left, AX) + ' to go' : '<span class="dim">all delivered</span>') + (n0(a.late_risk) ? '<br><span class="bad">' + numBtn('late_risk', a.late_risk, AX) + ' will miss</span>' : '') + (n0(a.risk) ? '<br><span style="color:var(--warn,#e0a800)">' + numBtn('risk', a.risk, AX) + ' at risk</span>' : '') + (!n0(a.late_risk) && !n0(a.risk) && n0(a.problems) ? '<br><span class="dim">' + numBtn('problems', a.problems, AX) + ' alert' + (n0(a.problems) === 1 ? '' : 's') + '</span>' : '') + '</span></div>';
      });
      h += '</div>';
    });
    h += '</div>';
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkdl]'), function (b) {
      b.onclick = function () { var p = this.getAttribute('data-tkdl').split('|'); TK.day = p[0]; TK.open = {}; TK.grp = {}; pick({ account: p[1] }); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} };
    });
    bindNums(el);
  }
  /* 5 Dec (owner): "on what basis do you speculate the parcel will not deliver? if it has reached the UK, why would
     it not deliver in 2-3 days?" — the rules, their thresholds, the counts right now, and the measured record of the
     last 45 days behind each one (engine ttEvidence: every delivered parcel, where it stood on each day, and
     whether it still made the door by day 10). */
  function paintWhy10() {
    var d = TK.data, el = q('tkWhy10'); if (!el || !d) return;
    var E = d.evidence || null, R = d.rules || {}, rule = n0(R.delivered_days) || 10, FH = n0(R.final_hour) || 20;
    var B = TK.day ? (d.day_row || {}) : (d.boxes || {});
    var WX = { sec: 'why', from: TK.day || d.from, to: TK.day || d.to, account: TK.account };
    var pc = function (t) { var n = n0(t && t.made) + n0(t && t.missed); return n ? Math.round(n0(t.made) / n * 100) : null; };
    var rec = function (t, what) { if (!t) return 'no record yet'; var n = n0(t.made) + n0(t.missed); if (!n) return 'no such parcel in the last 45 days'; return '<b>' + cnt(t.made) + ' of ' + cnt(n) + '</b> ' + what + ' still reached the door by day ' + rule + ' (' + pc(t) + '%)'; };
    var ukLeg = E && E.uk_leg ? E.uk_leg : null, ukN = 0, ukLe2 = 0, ukLe3 = 0;
    if (ukLeg) Object.keys(ukLeg).forEach(function (k) { ukN += n0(ukLeg[k]); if (Number(k) <= 2) ukLe2 += n0(ukLeg[k]); if (Number(k) <= 3) ukLe3 += n0(ukLeg[k]); });
    var row = function (box, tone, name, ruleTxt, evTxt) { return '<div class="r ' + tone + '"><div class="t"><b>' + esc(name) + '</b><span class="n">' + numBtn(box, B[box], Object.assign({ label: name }, WX)) + '</span></div><div class="ru">' + ruleTxt + '</div>' + (evTxt ? '<div class="ev">' + evTxt + '</div>' : '') + '</div>'; };
    var h = '<div class="tk-note" style="margin:0 0 8px">The page never guesses from a feeling. A parcel is <b>will miss</b> only for a reason that, in the engine’s own record of the last 45 days, missed every time or as near as makes no difference — the exact figures stand beside each reason' + (E ? ' (<b>' + cnt(E.n) + '</b> parcels ordered ' + esc(niceDay(E.since)) + ' – ' + esc(niceDay(E.until)) + ', <b>' + cnt(E.delivered) + '</b> delivered, <b>' + pct(E.by_rule, E.delivered) + '</b> of them within the ' + rule + ' days)' : '') + '. Everything softer is <b>at risk</b> (amber) and is not counted as will miss. “In the UK” on its own is never a reason: a parcel that arrived in the UK takes <b>' + (ukN ? pct(ukLe2, ukN) : '…') + '</b> of the time 2 days or less to the door and <b>' + (ukN ? pct(ukLe3, ukN) : '…') + '</b> of the time 3 days or less — so it only matters when the days left are fewer than that. The counts below are for ' + esc(TK.day ? dayTitle(TK.day, d.today) + ' (' + niceDay(TK.day) + ')' : 'the whole span') + (TK.account ? ', ' + esc(TK.account) : '') + '; press one and the orders open here. Days are counted on the UK calendar: day 1 is the order’s day tab, day ' + rule + ' the final day, and the hours named here are UK hours of that same day (the books’ Pakistan clock runs five hours ahead and is not used for this).</div>';
    h += '<div class="tk-sec" style="margin:4px 0 6px">Will miss — counted in red</div><div class="tk-w10">' +
      row('late_past', 'bad', 'Past the rule', 'Day <b>' + (rule + 1) + ' or more</b> and no delivered scan. A fact, not a forecast: the ten days are over.', '') +
      row('late_not_uk', 'bad', 'Day 9 or later, not in the UK', 'From <b>day ' + (rule - 1) + '</b> (two days left including today) the parcel has no scan in the UK at all: still in China, in the air, or no scan. Arrival, customs and a courier cannot all happen in the days left. (Day 8 was measured too and is amber, not red: some couriers’ first UK scan is the delivery itself, so a parcel with no UK scan on day 8 still arrives more often than a red label allows.)', E ? rec(E.not_uk_day9, 'parcels with no UK scan at the start of day 9') + ' · day 8: ' + rec(E.not_uk_day8, '') : '') +
      row('late_no_courier', 'bad', 'In the UK, no courier has it', 'Arrived or cleared customs, but no courier scan yet, on <b>day ' + rule + '</b> or on <b>day ' + (rule - 1) + ' after 12:00</b>. A courier that has not collected the parcel by then cannot deliver it in the day left.', E ? rec(E.no_courier_day10, 'parcels in that state at the start of day 10') + ' · ' + rec(E.no_courier_day9_noon, 'at 12:00 on day 9') : '') +
      row('late_day10', 'bad', 'Final day, not delivered by ' + FH + ':00', 'Day <b>' + rule + '</b>, the parcel is with a courier (national, local or out for delivery) and still has no delivered scan at <b>' + FH + ':00 UK</b>. Deliveries run 08:00–21:00; after ' + FH + ':00 almost nothing more arrives. Before that hour a parcel with a courier is never called will miss — it is at risk at most.', E && E.courier_day10 ? ('of final-day parcels with a courier and not yet delivered: at 12:00 <b>' + (pc(E.courier_day10[12]) === null ? '…' : pc(E.courier_day10[12]) + '%') + '</b> still arrived that day · at 14:00 <b>' + (pc(E.courier_day10[14]) === null ? '…' : pc(E.courier_day10[14]) + '%') + '</b> · at 16:00 <b>' + (pc(E.courier_day10[16]) === null ? '…' : pc(E.courier_day10[16]) + '%') + '</b> · at 18:00 <b>' + (pc(E.courier_day10[18]) === null ? '…' : pc(E.courier_day10[18]) + '%') + '</b> · at ' + FH + ':00 <b>' + (pc(E.courier_day10[FH]) === null ? '…' : pc(E.courier_day10[FH]) + '%') + '</b> (' + rec(E.courier_day10[FH], '') + ')') : '') +
    '</div>';
    h += '<div class="tk-sec" style="margin:10px 0 6px">At risk — amber, not counted as will miss</div><div class="tk-w10">' +
      row('risk_not_uk', 'warn', 'Day 7 or 8, not in the UK', 'Three or four days left including today and no UK scan yet. Most of these miss, but a real share still arrive, so it is a warning, not a verdict; it turns red on day 9.', E ? rec(E.not_uk_day7, 'parcels with no UK scan at the start of day 7') + ' · ' + rec(E.not_uk_day8, 'at the start of day 8') : '') +
      row('risk_no_courier', 'warn', 'Day 8 or 9 morning, in the UK, no courier yet', 'Arrived or cleared customs, no courier scan, with two or three days left. Becomes will miss at 12:00 on day 9.', E ? rec(E.no_courier_day8, 'at the start of day 8') + ' · ' + rec(E.no_courier_day9, 'at the start of day 9') : '') +
      row('risk_national', 'warn', 'Final day, national courier after 12:00', 'Day ' + rule + ', the parcel is with the national courier (not yet at the local depot or out for delivery) after 12:00. About a quarter still arrive the same day, so it is amber until ' + FH + ':00.', E ? rec(E.national_day10_noon, 'parcels still “national” at 12:00 on day 10') + ' · local depot or out for delivery at 12:00: ' + rec(E.local_day10_noon, '') : '') +
    '</div>';
    if (E) h += '<div class="tk-note" style="margin:8px 0 0;font-size:11.5px">The record is re-measured every six hours from the engine’s own scans (parcels at least ' + (rule + 2) + ' days old, so each had its chance); the rules only use what the couriers’ own scans say. Scan times are read in the courier’s own clock (the global tracking labels UK scans in China time — corrected on 5 Dec 2026).</div>';
    el.innerHTML = h;
    bindNums(el);
  }
  /* 5 Dec (owner): "the numbers must be exactly right — a self-check with every refresh that shows any mismatch".
     The engine's audit (ttAudit) rides every answer: reconciliation across the day boxes, the accounts and the
     tables, the eBay tally, cancelled rows, and the freshness of the reads and the mirror. Green when all pass;
     a failing check is shown with its figures and, where it has orders behind it, a button that lists them. */
  function paintAudit() {
    var d = TK.data, el = q('tkAudit'); if (!el || !d) return;
    var A = d.audit; if (!A) { el.innerHTML = ''; return; }
    var lvlWord = A.level === 'ok' ? 'All checks pass' : (A.level === 'warn' ? 'Checks pass, with warnings' : 'A check FAILED');
    var h = '<div class="tk-audit ' + A.level + '"><div class="ah" id="tkAuditHd"><span class="pill ' + A.level + '"><span class="dot ' + A.level + '"></span>Self-check · ' + esc(lvlWord) + '</span>' +
      '<span><b>' + cnt(A.n_ok) + '</b> ok' + (n0(A.n_warn) ? ' · <b style="color:var(--warn,#e0a800)">' + cnt(A.n_warn) + '</b> warning' + (n0(A.n_warn) === 1 ? '' : 's') : '') + (n0(A.n_bad) ? ' · <b style="color:var(--bad,#e5533d)">' + cnt(A.n_bad) + '</b> failed' : '') + ' · of ' + cnt(A.n) + ' checks</span>' +
      '<span>the figures of this page reconcile with each other and with eBay; checked <b>' + esc(ago(A.at)) + '</b>' + (d.computed_at ? ', page data from ' + esc(ago(d.computed_at)) : '') + '</span>' +
      '<span class="car">' + (TK.auditOpen ? '▾ fold' : '▸ see the checks') + '</span></div>';
    /* 12 Dec (owner): folded to the one line until pressed; the pill's colour still says warn / failed */
    var show = TK.auditOpen ? (A.checks || []) : [];
    if (show.length) {
      h += '<table>' + show.map(function (c) {
        var sp = c.box ? { sec: 'audit', from: d.from, to: d.to, account: TK.account, box: c.box, label: c.label } : null;
        return '<tr><td class="k"><span class="dot ' + c.level + '"></span>' + esc(c.label) + '</td><td class="v">' + esc(c.value) + '</td><td class="d">' + esc(c.detail) + '</td><td class="v">' + (sp && n0((d.boxes || {})[c.box]) ? '<button type="button" class="showb" data-tkn="' + esc(JSON.stringify(sp)) + '">show the orders</button>' : '') + '</td></tr>';
      }).join('') + '</table>';
    }
    h += '<div class="tk-drill" id="tkDrill_audit"></div></div>';
    el.innerHTML = h;
    q('tkAuditHd').onclick = function () { TK.auditOpen = !TK.auditOpen; paintAudit(); if (TK.drill && TK.drill.sec === 'audit') paintDrill(); };
    bindNums(el);
  }

  var DAY_COLS = [['orders', 'Orders'], ['book_rows', 'Rows in book'], ['cancelled', 'Cancelled'], ['ebay_orders', 'eBay orders'], ['not_in_book', 'Not in book'], ['ebay_cancelled', 'eBay cancelled'], ['ebay_missing', 'Not in eBay'], ['with_tracking', 'With trk'], ['no_tracking', 'No trk'], ['no_scan', 'No scan'], ['in_china', 'In China'], ['left_china', 'Left China'], ['arrived_uk', 'Arrived UK'], ['customs_cleared', 'Customs ok'], ['national', 'National'], ['local', 'Local'], ['out_for_delivery', 'OFD'], ['delivered', 'Delivered'], ['problems', 'Courier alerts'], ['risk', 'At risk'], ['late_risk', 'Will miss']];
  /* columns with no order list of their own (a row count, eBay's own tally) are not buttons */
  var NO_DRILL = { book_rows: 1, ebay_orders: 1 };
  function colsFor() {
    var cols = DAY_COLS.slice();
    if (TK.box && TK.box !== 'orders' && !cols.some(function (c) { return c[0] === TK.box; })) cols.push([TK.box, tileName(TK.box)]);
    return cols;
  }
  function cellCls(key, v) {
    if (key === TK.box) return 'hi';
    if (key === 'late_risk' && v) return 'bad';
    if ((key === 'problems' || key === 'no_tracking' || key === 'not_in_book' || key === 'ebay_cancelled' || key === 'ebay_missing' || key === 'risk') && v) return 'warn';
    if (key === 'delivered' && v) return 'ok';
    return v ? '' : 'dim';
  }
  function tableHtml(d, rows, firstHead, rowAttr, rowKey, total, selKey) {
    var cols = colsFor();
    var h = '<table class="tk-table"><thead><tr><th></th><th class="grp" colspan="3">The book</th><th class="grp" colspan="4">eBay tally</th><th class="grp" colspan="' + (cols.length - 7) + '">Where the parcels are (from the tracking)</th><th></th></tr><tr><th>' + esc(firstHead) + '</th>' + cols.map(function (c) { return '<th' + (c[0] === TK.box ? ' class="hi"' : '') + '>' + esc(c[1]) + '</th>'; }).join('') + '<th>Delivered %</th></tr></thead><tbody>';
    var all = rows.slice(); if (total && rows.length > 1) all.push(total);
    all.forEach(function (a) {
      var isT = a === total, ctx = { sec: 'days', from: isT ? d.from : rowKey(a), to: isT ? d.to : rowKey(a), account: TK.account };
      h += '<tr class="' + (isT ? 'tot' : 'tk-row') + (!isT && selKey && rowKey(a) === selKey ? ' on' : '') + '"' + (isT ? '' : ' ' + rowAttr + '="' + esc(rowKey(a)) + '"') + '><td><b>' + (isT ? 'All days' : esc(a._label || rowKey(a))) + '</b>' + (a._sub ? ' <span class="dim" style="color:var(--text-3)">' + esc(a._sub) + '</span>' : '') + '</td>';
      cols.forEach(function (c) { var v = n0(a[c[0]]); h += '<td class="' + cellCls(c[0], v) + '">' + (v ? (NO_DRILL[c[0]] ? cnt(v) : numBtn(c[0], v, ctx)) : '·') + '</td>'; });
      h += '<td>' + pct(a.delivered, a.orders) + '</td></tr>';
    });
    return h + '</tbody></table>';
  }
  function paintDays() {
    var d = TK.data, el = q('tkDays'); if (!el) return;
    var days = (d.days || []).slice().sort(function (a, b) { return a.day < b.day ? -1 : 1; });
    if (!days.length) { el.innerHTML = '<div class="tk-empty">No orders in this span.</div>'; return; }
    days.forEach(function (r) { r._label = dayTitle(r.day, d.today); r._sub = dowOf(r.day) + ' ' + niceDay(r.day); });
    el.innerHTML = tableHtml(d, days, 'Order day', 'data-tkday2', function (r) { return r.day; }, Object.assign({ account: 'All' }, d.boxes || {}), TK.day);
    Array.prototype.forEach.call(el.querySelectorAll('[data-tkday2]'), function (tr) {
      /* the day opens from its name cell; the figures are their own buttons */
      var td = tr.querySelector('td'); if (td) { td.style.cursor = 'pointer'; td.onclick = function () { openDay(tr.getAttribute('data-tkday2')); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} }; }
    });
    bindNums(el);
  }
  /* the owner tallies the page with the book: an order on two rows of a tab counts once, so say so */
  function rowsNote(t) { return n0(t && t.book_rows) > n0(t && t.orders) + n0(t && t.cancelled) ? ' (' + cnt(t.book_rows) + ' rows in the books — an order on two rows counts once' + (n0(t.cancelled) ? ', ' + cnt(t.cancelled) + ' cancelled (yellow / orange) rows taken out' : '') + ')' : (n0(t && t.cancelled) ? ' (' + cnt(t.cancelled) + ' cancelled (yellow / orange) rows taken out)' : ''); }
  /* an account with no row on a day has no tab for that day in its book (the sync that makes the tabs has not made it) */
  function missingHtml(d, cut) {
    var have = {}; ((cut && cut.accounts) || []).forEach(function (a) { if (n0(a.book_rows) || n0(a.orders)) have[a.account] = 1; });
    var miss = (d.all_accounts || []).filter(function (a) { return !have[a]; });
    if (!miss.length || !d.mirror || !d.mirror.rows) return '';
    return '<div class="tk-note" style="margin:0 0 6px;color:var(--warn)">No tab for this day in the book of <b>' + esc(miss.join(', ')) + '</b> — nothing to count until the book has the day’s tab.</div>';
  }
  function stagePill(r, d) {
    if (r.cancelled) return '<span class="tk-pill x">cancelled in the book</span>';
    var lab = (d.stage_label && d.stage_label[r.stage]) || r.stage;
    var cls = r.stage === 'delivered' ? 'ok' : (r.stage === 'no_tracking' ? 'warn' : 'st');
    return '<span class="tk-pill ' + cls + '">' + esc(lab) + '</span>';
  }
  function flagPills(r, d) {
    var h = (r.flags || []).map(function (f) {
      var lab = (d.flag_label && d.flag_label[f]) || f;
      var cls = (f === 'lost' || f === 'refused' || f === 'returned' || f === 'customs_stuck' || f === 'customs_hold' || f === 'exception') ? 'bad' : 'warn';
      return '<span class="tk-pill ' + cls + '">' + esc(lab) + '</span>';
    }).join(' ');
    if (r.late) h += ' <span class="tk-pill bad" title="will not clear the 10-day rule">' + (r.late === 'day10' ? 'Final day, not delivered by 20:00' : (r.late === 'not_uk' ? 'Not in the UK on day ' + esc(String(r.age || '')) : (r.late === 'no_courier' ? 'In the UK, no courier yet (day ' + esc(String(r.age || '')) + ')' : 'Past the 10-day rule'))) + '</span>';
    else if (r.risk) h += ' <span class="tk-pill warn" title="may miss the 10-day rule">' + (r.risk === 'not_uk' ? 'At risk: not in the UK on day ' + esc(String(r.age || '')) : (r.risk === 'no_courier' ? 'At risk: no courier yet, day ' + esc(String(r.age || '')) : 'At risk: national courier after noon on the final day')) + '</span>';
    if (r.ebay === 'cancelled' && !r.cancelled) h += ' <span class="tk-pill bad" title="eBay says this order is cancelled, but the book’s row is not yellow">eBay: cancelled</span>';
    if (r.ebay === 'missing') h += ' <span class="tk-pill warn" title="the engine’s eBay order list has no such order">eBay: not found</span>';
    if (r.sheet_status) h += ' <span class="tk-pill sh" title="the team’s Delivery Status cell — a comparison, not a count">Sheet: ' + esc(r.sheet_status) + '</span>';
    return h;
  }
  function paintList() {
    var d = TK.data, el = q('tkList'), hd = q('tkListHd'); if (!el) return;
    var lc = q('tkListCard'); if (lc && TK.box && !lc.open) lc.open = true;
    if (!TK.box) { hd.textContent = 'Orders'; el.innerHTML = '<div class="tk-empty">Press a box above to see those orders here.</div>'; return; }
    hd.innerHTML = esc(tileName(TK.box)) + ' <span class="hint">' + cnt(d.list_total) + ' order' + (n0(d.list_total) === 1 ? '' : 's') + (n0(d.list_total) > (d.list || []).length ? ', the first ' + cnt((d.list || []).length) + ' shown' : '') + (TK.day ? ' · ' + esc(dayTitle(TK.day, d.today) + ' · ' + niceDay(TK.day)) : '') + (d.account ? ' · ' + esc(d.account) : '') + '</span>';
    var list = d.list || [];
    if (!list.length) { el.innerHTML = '<div class="tk-empty">No orders in this box.</div>'; return; }
    var h = '<div class="tk-mscope">' + msgBar() + '<div class="tk-list">';
    list.forEach(function (r) {
      var tone = r.flags && r.flags.length ? ((r.flags.indexOf('lost') >= 0 || r.flags.indexOf('refused') >= 0 || r.flags.indexOf('returned') >= 0) ? 'bad' : 'warn') : (r.stage === 'delivered' ? 'ok' : '');
      var key = r.order_id;
      h += '<div class="tk-o ' + tone + (TK.open[key] ? ' open' : '') + '" data-tko="' + esc(key) + '">' +
        '<div class="tk-h" data-tkeb="1">' + msgCk(r) + '<b>' + esc(r.account) + '</b>' +
          '<a href="https://www.ebay.co.uk/sh/ord/details?orderid=' + encodeURIComponent(r.order_id) + '" target="_blank" rel="noopener noreferrer" class="mono" title="open this order in eBay Seller Hub (sign in to ' + esc(r.account) + ' first)">' + esc(r.order_id) + ' ↗</a>' +
          '<span class="dim">' + esc(dayTitle(r.day, d.today)) + ' · ordered ' + esc(dowOf(r.day) + ' ' + niceDay(r.day)) + (r.tab ? ' · tab ' + esc(r.tab) : '') + '</span>' +
          (r.tracking ? trkLink(r) + (r.courier ? '<span class="dim">' + esc(r.courier) + '</span>' : '') : '') +
          stagePill(r, d) + ' ' + flagPills(r, d) + msgPill(r) +
          (r.tracking ? '<button class="tk-tog" data-tktog="' + esc(key) + '">' + (TK.open[key] ? 'hide scans' : 'scans (' + cnt((r.events || []).length) + ')') + '</button>' : '') + '</div>' +
        (r.title ? '<div class="tk-s" style="color:var(--text-3)">' + esc(r.title) + '</div>' : '') +
        '<div class="tk-s">' + esc(r.sentence || '') + (r.last_error && !r.unchecked ? ' <span style="color:var(--warn)">(' + esc(r.last_error) + ')</span>' : '') + quietHint(r) + '</div>' +
        alertWhy(r, d) +
        (canMsg() && r.order_id && !r.cancelled ? '<div class="tk-rxc" data-tkrx="' + esc(r.order_id) + '"' + (TK.rx && TK.rx[r.order_id] ? ' data-rxd="1"' : '') + '>' + rxHtml(r.order_id) + '</div>' : '') +
        (r.tracking ? '<div class="tk-ev">' + evTable(r) + '</div>' : '') +
      '</div>';
    });
    h += '</div></div>';
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-tktog]'), function (b) {
      b.onclick = function () { var k = this.getAttribute('data-tktog'); TK.open[k] = !TK.open[k]; var box = el.querySelector('[data-tko="' + k.replace(/"/g, '\\"') + '"]'); if (box) box.classList.toggle('open', !!TK.open[k]); this.textContent = TK.open[k] ? 'hide scans' : 'scans'; };
    });
  }
  function evTable(r) {
    var ev = (r.events || []).slice().reverse();
    if (!ev.length) return '<div class="tk-empty" style="padding:4px 0">No scans recorded' + (r.status_desc ? ' · status "' + esc(r.status_desc) + '"' : '') + '.</div>';
    var h = (r.status_desc ? '<div style="font-size:11px;color:var(--text-3);margin-bottom:4px">Global tracking status: <b>' + esc(r.status_desc) + '</b>' + (r.dest ? ' · destination ' + esc(r.dest) : '') + ' · last read ' + esc(ago(r.last_checked_at)) + ' · ' + cnt(r.checks) + ' read' + (r.checks === 1 ? '' : 's') + '</div>' : '') + '<table>';
    ev.forEach(function (e) { h += '<tr><td>' + esc(niceAt(e.t)) + '</td><td>' + esc(e.d) + '</td><td class="mono">' + esc(e.c || '') + '</td></tr>'; });
    return h + '</table>';
  }
  /* 4 Dec (owner): "explain what a courier alert is, its nature, how you noted it" — one table, the same words
     the engine's rules match on, so anyone can hold the latest scan against it and see why the box lit */
  var ALERT_HELP = [
    ['courier', 'From the courier’s own words', 'the page reads the LATEST scan of the parcel; when its wording matches one of these, the parcel gets that alert. An earlier scan that was followed by a newer one no longer counts — a failed attempt three scans ago that was then delivered is not an alert.'],
    ['attempt_failed', 'the courier came and could not hand the parcel over', '“delivery attempt unsuccessful”, “delivery failed”, “not at home”, “no one to receive”, “unable to deliver”, “no access”, “business closed”, “we missed you”, “card left”', 'usually a second attempt or a collection follows; two failed attempts and the courier returns it'],
    ['address', 'the courier says the address does not work', '“address is incorrect”, “wrong address”, “insufficient / incomplete address”, “address query”, “not deliverable as addressed”, “provide the correct details”', 'compare the eBay address with the book’s address; the courier holds the parcel a few days, then returns it'],
    ['refused', 'the buyer turned the parcel away at the door', '“refused”, “rejected by the recipient”, “recipient declined”, “goods not ordered”', 'stands even after a later “delivered to sender” line'],
    ['returned', 'the parcel is travelling back', '“return to sender”, “returned to shipper / origin / warehouse”, “delivered to sender”, “being returned”, “RTS”, “returned to China”, or the tracking’s own status RETURNED / RETURNING', 'stands even after a later “delivered” line (it was delivered back to the sender, not to the buyer)'],
    ['awaiting_collection', 'the parcel waits for the buyer at a shop, locker, post office or depot', '“ready for collection”, “awaiting collection”, “available for collection”, “collect from the parcel shop / locker / post office / depot”, “please collect”', 'the buyer has a few days to collect before it goes back'],
    ['delayed', 'the courier itself says the parcel is held up or sent the wrong way', '“delay”, “held”, “retention”, “bad weather”, “road closure”, “vehicle breakdown”, “being redirected”, “misrouted / mis-sorted / rerouted”, “returned to the depot”', 'normally clears on its own within a day or two'],
    ['customs_hold', 'customs is holding the parcel for inspection, duty or a question', '“customs hold / inspection / detained / exception”, “held by customs”, “duty payment / unpaid”, “tax due”, “awaiting payment / clearance”, “clearance failed / delay / exception”', 'different from Customs stuck below: here the courier SAYS it is held; below it is only silence'],
    ['exception', 'the courier reports something abnormal', '“lost”, “missing”, “damaged”, “destroyed”, “disposed”, “abnormal”, “exception”, “cancelled”, “investigation”, or the tracking’s own status EXPIRED', 'read the scan history — the word tells what happened'],
    ['clocks', 'From the page’s own three clocks', 'the courier has not said anything is wrong; the page counts the days since the last scan and raises its hand when the silence is too long. These are not courier words — they are the engine’s arithmetic on the scan dates.'],
    ['customs_stuck', 'import clearance started and has not finished', 'a scan said “import customs clearance started” (or arrived at customs) {CS} days ago or more, and no scan since says it cleared', 'the courier has not reported a hold; the parcel is simply still in customs'],
    ['no_move', 'nothing new from the courier for {NM} days', 'the latest scan is {NM} days old or older, the parcel is not delivered, and it has at least one scan', 'most often a parcel that is moving but whose courier does not scan every step; it clears when any new scan lands'],
    ['lost', 'nothing new from the courier for {LS} days', 'the latest scan is {LS} days old or older and the parcel is not delivered', 'the strongest clock — by now the parcel is usually lost, not just unscanned; replaces No movement when it fires']
  ];
  function paintHelp() {
    var d = TK.data, el = q('tkHelpBody'); if (!el || !d) return;
    var R = d.rules || {}, fill = function (t) { return String(t).replace(/\{CS\}/g, String(R.customs_stuck_days || 3)).replace(/\{NM\}/g, String(R.no_move_days || 5)).replace(/\{LS\}/g, String(R.lost_days || 15)); };
    var h = '<div>A <b>courier alert</b> is the page’s word for “the courier’s latest scan says something other than normal movement”, or “the courier has gone quiet for too long”. It is not a judgement about the team or about lateness: a parcel on day 12 with normal scans has <b>no</b> alert; a parcel on day 3 whose courier says “address incorrect” has one. An alert never hides the parcel’s stage — it sits on top of it (a parcel can be “National courier” <i>and</i> “Delivery failed”). Delivered parcels carry no alert, except Refused and Returned, which stand.</div>';
    h += '<table><tr><th>Alert</th><th>What it means</th><th>How the page notices it</th><th>What usually follows</th></tr>';
    ALERT_HELP.forEach(function (a) {
      if (a[0] === 'courier' || a[0] === 'clocks') { h += '<tr><td colspan="4"><div class="grp">' + esc(a[1]) + '</div>' + esc(fill(a[2])) + '</td></tr>'; return; }
      var lab = (d.flag_label && d.flag_label[a[0]]) || tileName(a[0]);
      h += '<tr><td>' + esc(lab) + '</td><td>' + esc(fill(a[1])) + '</td><td>' + esc(fill(a[2])) + '</td><td><i>' + esc(fill(a[3] || '')) + '</i></td></tr>';
    });
    h += '</table><div style="margin-top:8px">Press any alert box and every order in it is listed below with a line that says <b>which words</b> of the courier, or <b>which clock</b>, raised the alert — so the alert can be checked against the scan history on the spot.</div>';
    el.innerHTML = h;
  }
  /* the one line under a flagged order that says WHY: the courier's words that matched, or the clock that ran out */
  function alertWhy(r, d) {
    var fl = r.flags || []; if (!fl.length) return '';
    var R = d.rules || {}, now = Date.now(), lab = function (f) { return (d.flag_label && d.flag_label[f]) || f; };
    var bad = fl.some(function (f) { return f === 'lost' || f === 'refused' || f === 'returned' || f === 'customs_stuck' || f === 'customs_hold' || f === 'exception'; });
    var parts = fl.map(function (f) {
      if (f === 'no_move' || f === 'lost') { var days = r.latest_at ? Math.floor((now - Date.parse(r.latest_at)) / 86400000) : 0; return '<b>' + esc(lab(f)) + '</b>: the page’s clock — the courier’s last scan was ' + esc(niceAt(r.latest_at)) + ', ' + days + ' days ago, and the rule is ' + (f === 'lost' ? n0(R.lost_days) : n0(R.no_move_days)) + ' days without a new scan.'; }
      if (f === 'customs_stuck') { var cd = r.customs_in_at ? Math.floor((now - Date.parse(r.customs_in_at)) / 86400000) : 0; return '<b>' + esc(lab(f)) + '</b>: the page’s clock — clearance started ' + esc(niceAt(r.customs_in_at)) + ', ' + cd + ' days ago, no scan since says it cleared (rule ' + n0(R.customs_stuck_days) + ' days).'; }
      return '<b>' + esc(lab(f)) + '</b>: the courier’s latest scan says “' + esc(r.flag_desc || r.latest_desc || '') + '” (' + esc(niceAt(r.latest_at)) + ').';
    });
    return '<div class="tk-why' + (bad ? ' bad' : '') + '">Courier alert — ' + parts.join(' ') + '</div>';
  }
  function paintRules() {
    var d = TK.data, el = q('tkRules'); if (!el || !d) return;
    var R = d.rules || {}, hrs = (d.round && d.round.hours) || [8, 11, 14, 17, 20];
    el.innerHTML = '<div>' + esc(d.source || '') + '</div>' +
      '<div class="g" style="margin-top:8px">' +
      '<div><b>Days</b> — the books’ day tabs (Pakistan clock), numbered the owner’s way: 1 day = today’s orders, 14 days = fourteen days back; each midnight every day moves one place</div>' +
      '<div><b>Cancelled rows</b> — a yellow row (the team’s mark) or an orange row (a cancellation the Engine accepted on eBay) in a day tab is a cancelled order; the mirror reads the row colour, the Engine its own record, and the page leaves it out of every count (it is listed under “Cancelled in the book”)</div>' +
      '<div><b>The eBay tally</b> — every book row is looked up in the engine’s eBay order list (found and live / cancelled on eBay / not found), and every eBay order of the day is checked for a row in some day tab of the books</div>' +
      '<div><b>Rounds</b> — every open parcel is read once an hour, ' + esc(hrs[0] + ':00') + ' to ' + esc(hrs[hrs.length - 1] + ':00') + ' UK (a round starts on the hour and the engine works through the list in the minutes that follow, 40 numbers a call, never in parallel); a delivered parcel is read no more</div>' +
      '<div><b>Delivered</b> — the courier’s own scan says delivered, signed for or collected; the team’s Delivery Status column is never the source of a count</div>' +
      '<div><b>Delivery rule</b> — ' + esc(String(R.delivered_days)) + ' days; day ' + esc(String(n0(R.delivered_days) - 1)) + ' is one day before the deadline, day ' + esc(String(R.delivered_days)) + ' the final day</div>' +
      '<div><b>Will miss the rule</b> — past the rule; or day 9+ and not in the UK; or in the UK with no courier on day 10 (day 9 after noon); or final day with a courier and not delivered by ' + esc(String(R.final_hour || 20)) + ':00 — each measured, see the card “Why a parcel is called will miss”</div>' +
      '<div><b>At risk</b> — day 7-8 not in the UK; day 8-9 morning in the UK with no courier; final day with the national courier after noon — amber, not counted as will miss</div>' +
      '<div><b>Self-check</b> — with every answer the engine reconciles the day boxes, the accounts and the tables with the total, the stages with the orders, the will-miss reasons with the count, the cancelled rows, the eBay tally, and the age of the reads and the mirror; the card at the top shows every check</div>' +
      '<div><b>Customs stuck</b> — clearance started, not finished for ' + esc(String(R.customs_stuck_days)) + ' days</div>' +
      '<div><b>No movement</b> — no new scan for ' + esc(String(R.no_move_days)) + ' days</div>' +
      '<div><b>Possibly lost</b> — no new scan for ' + esc(String(R.lost_days)) + ' days and not delivered</div>' +
      '</div>' +
      '<div style="margin-top:8px">The stage boxes split every order into exactly one place. The courier boxes hold only what the carrier itself reports (one parcel can sit in two). A day’s figures keep changing until its parcels are delivered.</div>';
  }
})();

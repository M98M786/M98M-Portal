/* view-huntIntel.js — M98M Hunting Intelligence (19 Dec 2026, owner: "build the system in the portal,
 * robust, second to none"). The hunters' 38-point list as one page: an eBay market scanner that runs by
 * itself (Browse API, the engine's own budget), a sold-count tracker that turns listings into real
 * velocities, a 1–100 AI Opportunity Score under two presets (General / Strict), supplier matching
 * from the fleet and the office-PC reader, watchers (stock, search changes, seasonal calendar, bundles),
 * the outcome loop (what our hunted listings actually sold) and the hunters' four KPIs. Every element
 * that waits for the AliExpress API is named, with its deficiency today. Engine: hiBoard · hiCandidate ·
 * hiKeywordAdd · hiKeywordSet · hiDecide · hiRulesSave · hiKpis · hiWatchers · hiOutcomeBoard · hiRunNow. */
(function () {
  'use strict';

  var HI_ROLES = ['Product Hunter', 'Team Lead', 'Ops Head', 'Management'];
  var HI_MGMT = ['Management', 'Ops Head', 'Team Lead'];
  var HI_OWNER = ['Management', 'Ops Head'];
  var HI = { preset: 'general', tab: 'opps', data: null, f: { status: 'all', score: 0, kw: '', q: '', sup: 'all' }, watch: 'stock', open: {}, busy: {} };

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
    '.hi-in{padding:8px 12px;border-radius:9px;border:1px solid var(--gold-line-hi);background:var(--panel);color:var(--text);font:inherit;font-weight:600;font-size:12.5px;min-width:200px}' +
    '.hi-ta{width:100%;min-height:90px;border:1px solid var(--gold-line-hi);border-radius:10px;background:var(--panel-2);color:var(--text);padding:10px 12px;font:inherit;font-size:13px;line-height:1.5;resize:vertical}' +
    '.hi-tbl{width:100%;border-collapse:collapse;font-size:12.5px;min-width:1180px}' +
    '.hi-tbl th{font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);text-align:left;padding:8px 9px;border-bottom:1px solid var(--gold-line);font-weight:800;white-space:nowrap}' +
    '.hi-tbl td{padding:9px 9px;border-bottom:1px solid var(--gold-line);vertical-align:top}' +
    '.hi-tbl td.num,.hi-tbl th.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.hi-tbl tr.sl td{background:rgba(233,169,60,.06)}.hi-tbl tr.skip td{opacity:.55}' +
    '.hi-prod{display:flex;gap:10px;min-width:260px;max-width:380px}.hi-prod img{width:46px;height:46px;object-fit:contain;border-radius:8px;border:1px solid var(--gold-line);background:#fff;flex:0 0 auto}' +
    '.hi-prod .t{font-weight:800;font-size:12.5px;line-height:1.3;cursor:pointer}.hi-prod .t:hover{color:var(--gold-a)}.hi-prod .m{font-size:11px;color:var(--text-3);font-weight:700;margin-top:3px}' +
    '.hi-score{display:inline-grid;place-items:center;width:42px;height:42px;border-radius:50%;font-weight:900;font-size:14px;border:2px solid var(--gold-line-hi);color:var(--text)}' +
    '.hi-score.g{border-color:var(--ok);color:var(--ok)}.hi-score.a{border-color:var(--gold-a);color:var(--gold-a)}.hi-score.r{border-color:var(--bad);color:var(--bad)}' +
    '.hi-pill{display:inline-block;padding:2px 9px;border-radius:99px;font-size:10.5px;font-weight:800;border:1px solid var(--gold-line-hi);color:var(--text-2);white-space:nowrap}' +
    '.hi-pill.ok{color:var(--ok);border-color:var(--ok)}.hi-pill.warn{color:var(--warn);border-color:var(--warn)}.hi-pill.bad{color:var(--bad);border-color:var(--bad)}.hi-pill.api{color:#c084fc;border-color:#c084fc}' +
    '.hi-gate{font-size:10.5px;color:var(--warn);font-weight:700;line-height:1.35;margin-top:4px}' +
    '.hi-acts{display:flex;gap:5px;flex-wrap:wrap}.hi-acts .minibtn{padding:4px 9px;font-size:11px}' +
    '.hi-detail{background:var(--panel-2);border:1px solid var(--gold-line);border-radius:12px;padding:12px 14px;margin:4px 0 8px}' +
    '.hi-parts{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}' +
    '.hi-part{border:1px solid var(--gold-line);border-radius:10px;padding:8px 10px;background:var(--panel)}.hi-part .k{font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);font-weight:800}' +
    '.hi-part .bar{height:6px;border-radius:4px;background:rgba(120,132,152,.15);margin:5px 0;overflow:hidden}.hi-part .bar i{display:block;height:100%;background:var(--gold-a)}' +
    '.hi-part .w{font-size:11.5px;color:var(--text-2);font-weight:600;line-height:1.4}' +
    '.hi-api{border:1px solid #c084fc55;border-radius:12px;padding:12px 14px;background:var(--panel);margin-top:10px}.hi-api .t{font-weight:800;font-size:13px}.hi-api .d{font-size:12px;color:var(--text-2);margin-top:5px;line-height:1.5}.hi-api .d b{color:var(--text)}' +
    '.hi-def{display:inline-block;padding:2px 9px;border-radius:99px;font-size:10.5px;font-weight:800;margin-left:8px}.hi-def.minor{background:rgba(16,185,129,.15);color:var(--ok)}.hi-def.moderate{background:rgba(255,159,67,.15);color:var(--warn)}.hi-def.major{background:rgba(239,68,68,.15);color:var(--bad)}' +
    '.hi-kw{display:inline-block;padding:3px 9px;border-radius:99px;border:1px solid var(--gold-line);font-size:11px;font-weight:700;color:var(--text-2);cursor:pointer;margin:0 5px 5px 0}.hi-kw.on{border-color:var(--gold-a);color:var(--gold-a)}' +
    '.hi-hint{font-size:11.5px;color:var(--text-3);font-weight:600;line-height:1.5;margin-top:6px}' +
    '.hi-heat{display:inline-block;min-width:26px;text-align:center;border-radius:5px;padding:2px 3px;font-size:10.5px;font-weight:800}' +
    '.hi-rules{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}.hi-rules label{display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);font-weight:800;margin-bottom:4px}.hi-rules input{width:100%;box-sizing:border-box}' +
    '@media (max-width:900px){.hi-tbl{min-width:900px}}'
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
  function hiScoreCls(s) { return s >= 70 ? 'g' : s >= 50 ? 'a' : 'r'; }
  function hiBoxes(items, cur, attr) {
    return items.map(function (it) {
      return '<button class="hi-box sm' + (cur === it[0] ? ' on' : '') + '" data-' + attr + '="' + hiA(it[0]) + '">' + esc(it[1]) + (it[2] != null ? ' <b>' + esc(String(it[2])) + '</b>' : '') + '</button>';
    }).join('');
  }

  /* 19 Dec 2026 (owner: "Merge them"): Hunting intelligence is no longer a page of its own. Its tabs sit beside
     "My desk" on the one Hunting page (view-huntDesk.js), which hands this module a pane to paint in. Data, state
     and every painter below are unchanged; only the frame moved. The old #huntIntel route redirects. */
  window.HI_PANE = {
    tabs: function () {
      var d = HI.data || {};
      /* 22 Dec 2026 (owner): UK only, complete rows only; New & selling, Deep research and Seasons are tabs of their own */
      var t = [['opps', 'Opportunities', d.rows ? d.rows.length : null], ['fresh', 'New & selling', HI.fresh ? HI.fresh.rows.length : null], ['deep', 'Deep research'], ['seasons', 'Seasons'],
        ['keywords', 'Keywords', d.keywords ? d.keywords.length : null], ['watch', 'Watchers'], ['outcomes', 'Outcomes & KPIs'], ['api', 'What the AliExpress API adds']];
      if (hiCan(HI_OWNER)) t.push(['rules', 'Criteria & weights']);
      return t;
    },
    boxes: function (items, cur, attr) { return hiBoxes(items, cur, attr); },
    mount: function (pane, tab) {
      HI.tab = tab;
      if ($('hiBody')) { hiPaintBody(); return; }   /* already on an intelligence tab: switch without a reload */
      /* 22 Dec (owner: "the page starts with the data"): the list comes first, the summary tiles sit under it */
      pane.innerHTML =
        '<div class="card enter d2"><div class="bd" style="padding-top:12px">' +
          '<div class="hi-row"><span class="lab">Criteria</span>' +
            '<button class="hi-box' + (HI.preset === 'general' ? ' on' : '') + '" data-preset="general">General</button>' +
            '<button class="hi-box' + (HI.preset === 'strict' ? ' on' : '') + '" data-preset="strict">Strict</button>' +
            '<span class="hi-hint" id="hiPresetNote" style="margin:0 0 0 6px"></span></div>' +
          '<div id="hiBody"><div class="spinner"></div></div>' +
        '</div></div>' +
        '<div id="hiTiles" style="margin-top:14px"></div>';
      pane.querySelectorAll('[data-preset]').forEach(function (b) {
        b.onclick = function () { HI.preset = b.getAttribute('data-preset'); pane.querySelectorAll('[data-preset]').forEach(function (x) { x.classList.toggle('on', x === b); }); HI.data = null; hiLoad(false); };
      });
      if (HI.data) { hiPaintAll(); }   /* instant from memory, then refreshed */
      hiLoad(false);
    },
    refresh: function () { HI.data = null; hiLoad(true); }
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
    if (q.length >= 3) p.q = q;
    return p;
  }
  function hiLoad(force) {
    var p = hiParams(), seq = ++HI_SEQ;
    var had = !force && typeof cacheRead === 'function' ? cacheRead('hiBoard', p) : null;
    if (had) { HI.data = had; hiPaintAll(); }
    else if (HI.data && (p.q || p.kw)) { HI.loading = true; hiPaintBody(); }
    api('hiBoard', p).then(function (d) {
      if (seq !== HI_SEQ) return;                       /* a newer search is on its way */
      var wasLoading = HI.loading; HI.loading = false;
      if (typeof cacheWrite === 'function') { try { cacheWrite('hiBoard', p, d); } catch (e) {} }
      /* 21 Dec: the same board again (same build time, same search) is not repainted — a repaint threw away clicks */
      var same = !wasLoading && HI.data && d && HI.data.at && d.at === HI.data.at && JSON.stringify(HI.data.search || null) === JSON.stringify(d.search || null);
      HI.data = d; if (!same) hiPaintAll(); else hiPaintTiles();
    }).catch(function (e) {
      HI.loading = false;
      if (HI.data) { toast('Showing the last board — could not refresh: ' + e.message); return; }
      setHTML('hiTiles', '');
      setHTML('hiBody', '<div class="hu-empty">The board could not load.<span>' + esc(e.message) + '</span></div>');
    });
  }

  /* the board refresh repaints the tiles; New & selling, Deep research and Seasons load their own data and are not
     redrawn by it (a redraw would wipe keywords being typed) */
  function hiPaintAll() { hiPaintTiles(); hiPaintTabs(); if (!(['fresh', 'deep', 'seasons'].indexOf(HI.tab) >= 0 && HI.painted === HI.tab && $('hiBody'))) hiPaintBody(); }

  function hiPaintTiles() {
    var d = HI.data || {}, c = d.counts || {}, b = d.budget || {}, kws = d.keywords || [];
    var active = kws.filter(function (k) { return Number(k.active) === 1; }).length;
    var scanned = kws.filter(function (k) { return k.last_scan; }).length;
    var rows = d.rows || [], hot = rows.filter(function (r) { return r.score >= 70 && r.status !== 'skip'; }).length;
    var note = $('hiPresetNote'); if (note && d.rules && d.rules[HI.preset]) note.textContent = d.rules[HI.preset].note || '';
    var pl = d.pipeline || {};
    setHTML('hiTiles', '<div class="hi-tiles">' +
      '<div class="hi-tile gold"><span class="k">UK listings tracked</span><b>' + hiInt(c.n) + '</b><span class="s">' + hiInt(c.read_n) + ' with a sold count · ' + hiInt(c.ours) + ' are ours (hidden)</span></div>' +
      '<div class="hi-tile ok"><span class="k">Complete, score 70+</span><b>' + hot + '</b><span class="s">of ' + rows.length + ' complete rows (UK, sold read, supplier read)</span></div>' +
      '<div class="hi-tile"><span class="k">Waiting for a supplier</span><b>' + hiInt(pl.waiting) + '</b><span class="s">selling UK listings queued for their AliExpress search · ' + hiInt(pl.searched_24h) + ' searched in 24 h</span></div>' +
      '<div class="hi-tile"><span class="k">Shortlisted · hunted</span><b>' + hiInt(c.shortlisted) + ' · ' + hiInt(c.hunted) + '</b><span class="s">your picks, and the ones already turned into hunts</span></div>' +
      '<div class="hi-tile"><span class="k">Keywords</span><b>' + active + '</b><span class="s">' + scanned + ' scanned so far · ' + (kws.length - active) + ' paused</span></div>' +
      '<div class="hi-tile' + (b.used >= b.cap ? ' bad' : '') + '"><span class="k">eBay calls today</span><b>' + hiInt(b.used) + '<span style="font-size:12px;color:var(--text-3)"> / ' + hiInt(b.cap) + '</span></b><span class="s">Browse API budget, UK day ' + esc(b.day || '') + '</span></div>' +
      '<div class="hi-tile' + (d.reader ? '' : ' warn') + '"><span class="k">AliExpress reader</span><b style="font-size:14px;margin-top:8px">' + (d.reader ? esc(hiAgo(d.reader.at)) : 'not yet') + '</b><span class="s">' + (d.reader ? esc(d.reader.note) : 'the office-PC reader has not asked for candidates yet') + '</span></div>' +
      '</div>');
  }

  /* the tab row belongs to the Hunting page now: it repaints there so the counts follow the data */
  function hiPaintTabs() { if (typeof window.HD_TABS_PAINT === 'function') { window.HD_TABS_PAINT(); } }

  function hiPaintBody() {
    var box = $('hiBody'); if (!box) return;
    HI.painted = HI.tab;
    if (HI.tab === 'fresh') { hiPaintFresh(box); return; }     /* these three need no board */
    if (HI.tab === 'deep') { hiPaintDeep(box); return; }
    if (HI.tab === 'seasons') { hiPaintSeasons(box); return; }
    if (!HI.data) { HI.painted = ''; box.innerHTML = '<div class="spinner"></div>'; return; }
    if (HI.tab === 'opps') hiPaintOpps(box);
    else if (HI.tab === 'keywords') hiPaintKeywords(box);
    else if (HI.tab === 'watch') hiPaintWatch(box);
    else if (HI.tab === 'outcomes') hiPaintOutcomes(box);
    else if (HI.tab === 'api') hiPaintApi(box);
    else if (HI.tab === 'rules') hiPaintRules(box);
    else if (HI.tab === 'fresh') hiPaintFresh(box);
    else if (HI.tab === 'deep') hiPaintDeep(box);
    else if (HI.tab === 'seasons') hiPaintSeasons(box);
  }

  /* ============================== OPPORTUNITIES ============================== */
  /* 22 Dec (owner: "no half-baked rows"): the supplier cell shows the AliExpress page that was read — price, rating,
     sold, a link. A row without one is not on the Opportunities board; on New & selling and Deep research the cell
     says the search is queued first. */
  function hiSupPill(r) {
    var s = r.sup || {}, b = (s.reader || [])[0];
    if (b) return '<a class="hu-link" href="' + hiA(b.url) + '" target="_blank" rel="noopener noreferrer">AliExpress ' + hiGbp(b.price_gbp) + '</a>' +
      '<div class="hi-hint" style="margin:0">' + (b.rating ? b.rating + '\u2605 · ' : '') + (b.sold ? hiInt(b.sold) + ' sold' : '') + (b.choice ? ' · Choice' : '') + (s.suppliers_ok ? ' · ' + s.suppliers_ok + ' pass 4.3/300' : '') + '</div>';
    var m = (s.matches || [])[0];
    if (m && (s.cost_src === 'fleet' || s.cost_src === 'hunt')) return '<a class="hu-link" href="' + hiA(m.url) + '" target="_blank" rel="noopener noreferrer">Supplier ' + esc(m.price || '') + '</a><div class="hi-hint" style="margin:0">a supplier our team already uses for a similar product</div>';
    return '<span class="hi-hint" style="margin:0">AliExpress search queued first</span>';
  }
  function hiFilterRows() {
    var d = HI.data || {}, rows = d.rows || [], f = HI.f, q = hiS(f.q).toLowerCase();
    return rows.filter(function (r) {
      if (f.status === 'new' && !(hiDays(r.first_seen) != null && hiDays(r.first_seen) <= 7)) return false;
      if (f.status === 'shortlist' && r.status !== 'shortlist') return false;
      if (f.status === 'skip' && r.status !== 'skip') return false;
      if (f.status === 'hunted' && r.status !== 'hunted') return false;
      if (f.status === 'open' && (r.status === 'skip' || r.status === 'hunted')) return false;
      if (f.status === 'fresh' && Number(r.is_new) !== 1) return false;
      if (f.score && r.score < f.score) return false;
      if (f.kw && !d.search && String(r.kws || '').indexOf('|' + f.kw + '|') < 0 && r.kw !== f.kw) return false;
      /* a short phrase (under 3 letters) filters what is on screen; longer ones were searched by the engine */
      if (q && !(d.search && d.search.q) && (String(r.title || '') + ' ' + String(r.seller || '') + ' ' + String(r.category || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function hiPaintOpps(box) {
    var d = HI.data, rows = d.rows || [], f = HI.f;
    var cnt = function (fn) { return rows.filter(fn).length; };
    /* 22 Dec (owner: "click a keyword, then 70+, and nothing shows"): the chips are built from the rows that pass the
       Show and Score boxes right now, each with its count — a chip never leads to an empty table. A chip asks the
       engine for ALL that keyword's complete rows. Prime competitors ("prime:<hunt id>") are not chips. */
    var fk = { status: f.status, score: f.score, kw: '', q: f.q };
    var saveF = HI.f; HI.f = fk; var forChips = hiFilterRows(); HI.f = saveF;
    var kwCounts = {};
    forChips.forEach(function (r) { var k = r.kw; if (!k || String(k).indexOf('prime:') === 0) return; kwCounts[k] = (kwCounts[k] || 0) + 1; });
    var kwList = Object.keys(kwCounts).sort(function (a, b) { return kwCounts[b] - kwCounts[a]; }).slice(0, 36);
    if (f.kw && kwList.indexOf(f.kw) < 0) { kwList.unshift(f.kw); kwCounts[f.kw] = hiFilterRows().length; }
    var list = hiFilterRows();
    var typing = document.activeElement && document.activeElement.id === 'hiQ';
    var sr = d.search || null, qNow = hiS(f.q).trim();
    var h = '<div class="hi-row"><span class="lab">Show</span>' + hiBoxes([
        ['all', 'All', rows.length], ['open', 'Undecided', cnt(function (r) { return r.status !== 'skip' && r.status !== 'hunted'; })],
        ['new', 'Found this week', cnt(function (r) { return hiDays(r.first_seen) != null && hiDays(r.first_seen) <= 7; })],
        ['fresh', 'Newly listed on eBay', cnt(function (r) { return Number(r.is_new) === 1; })],
        ['shortlist', 'Shortlisted', cnt(function (r) { return r.status === 'shortlist'; })],
        ['hunted', 'Hunted', cnt(function (r) { return r.status === 'hunted'; })],
        ['skip', 'Skipped', cnt(function (r) { return r.status === 'skip'; })]], f.status, 'st') + '</div>' +
      '<div class="hi-row"><span class="lab">Score</span>' + hiBoxes([[0, 'Any', rows.length], [50, '50+', cnt(function (r) { return r.score >= 50; })], [70, '70+', cnt(function (r) { return r.score >= 70; })], [85, '85+', cnt(function (r) { return r.score >= 85; })]], f.score, 'sc') +
        '<input class="hi-in" id="hiQ" placeholder="search all ' + hiInt((d.counts || {}).n) + ' UK listings, or type a new keyword" value="' + hiA(f.q) + '" style="margin-left:auto;min-width:300px"></div>' +
      (kwList.length ? '<div style="margin:0 0 8px;display:flex;gap:6px;align-items:center;overflow-x:auto;white-space:nowrap;padding-bottom:4px"><span class="hi-hint" style="margin:0 6px 0 0;display:inline;flex:none">Keywords with rows at this score:</span><span class="hi-kw' + (!f.kw ? ' on' : '') + '" data-kw="">All keywords</span>' + kwList.map(function (k) { return '<span class="hi-kw' + (f.kw === k ? ' on' : '') + '" data-kw="' + hiA(k) + '">' + esc(k) + ' <b>' + kwCounts[k] + '</b></span>'; }).join('') + '</div>' : '');
    var foot = '<div class="hi-hint" style="margin:0 0 10px">Only complete rows: UK sellers, eBay\u2019s sold count read, an AliExpress supplier read with its price, and nothing we already list or have hunted. ' + hiInt((d.pipeline || {}).waiting) + ' more selling UK listings are queued for their supplier search and join this board once it is read.' + (sr && sr.waiting_supplier ? ' For this search: ' + hiInt(sr.waiting_supplier) + ' waiting for a supplier.' : '') + '</div>';
    /* research a phrase on eBay now: shown for any typed phrase of 3+ letters that is not freshly scanned */
    if (qNow.length >= 3) {
      var fresh = sr && sr.kw_known && sr.kw_last_scan && (Date.now() - Date.parse(sr.kw_last_scan)) < 6 * 3600000;
      h += '<div class="hu-box" style="margin:0 0 10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
        '<span style="font-size:12.5px">' + (HI.loading ? 'Searching all listings for “' + esc(qNow) + '”…' : (sr ? '<b>' + hiInt(sr.matched) + '</b> listing(s) on record match “' + esc(qNow) + '”' + (sr.matched >= 600 ? ' (best 600 shown)' : '') + '.' : '')) + '</span>' +
        (fresh ? '<span class="hi-hint" style="margin:0">“' + esc(qNow) + '” was researched on eBay ' + esc(hiAgo(sr.kw_last_scan)) + '.</span>' :
          '<button class="btn-gold" id="hiResearch" style="margin-left:auto">Research “' + esc(qNow) + '” on eBay now</button><span class="hi-hint" style="margin:0">searches eBay UK and reads the top 20 sold counts — about 10 s</span>') + '</div>';
    }
    if (HI.loading) {
      h += '<div class="spinner"></div>';
    } else if (!rows.length && (sr || qNow.length >= 3)) {
      h += '<div class="hu-empty">Nothing on record matches yet.<span>Press “Research on eBay now” above — the listings arrive scored in about 10 seconds.</span></div>';
    } else if (!rows.length) {
      h += '<div class="hu-empty">No complete rows yet.<span>' + hiInt((d.pipeline || {}).waiting) + ' selling UK listings are queued for their AliExpress supplier search (the office-PC readers search them in Hasib\u2019s Chrome around the clock). Each one appears here the moment its supplier is read. New & selling and Deep research show eBay\u2019s side at once.</span></div>';
    } else if (!list.length) {
      h += '<div class="hi-hint">Nothing matches these filters — ' + rows.length + ' candidates on the board.</div>';
    } else {
      foot = '<div class="hi-hint" style="margin:0 0 8px">' + list.length + ' of ' + rows.length + (sr ? ' matching' : ' best-scored of ' + hiInt((d.counts || {}).n)) + ' · board updated ' + esc(hiAgo(d.at)) + ' · scored on the <b>' + esc(d.rules[HI.preset].label) + '</b> criteria · cost = a real supplier price where known, else ' + Math.round((d.ctx.cost_ratio || 0.42) * 100) + '% of the eBay price (the median of our own ' + (d.ctx.cost_ratio_n || 0) + ' approved hunts) · ad cost per order from our own campaigns (fleet £' + Number(d.ctx.ad_cost_fleet || 2).toFixed(2) + ')</div>' + foot;
      h += '<div class="scroll"><table class="hi-tbl"><thead><tr><th>#</th><th>Product</th><th class="num">Price</th><th class="num">Competitors</th><th class="num">Sold · pace</th><th class="num">Listed</th><th>Category</th><th class="num">Fees</th><th class="num">Ads</th><th class="num">Cost</th><th class="num">Profit</th><th>Score</th><th>Supplier</th><th>Decide</th></tr></thead><tbody>' +
        list.slice(0, Math.min(HI_N, 250)).map(function (r, i) { return hiOppRow(r, i + 1) + (HI.open[r.item_id] ? '<tr><td colspan="14" style="padding:0 6px 8px"><div class="hi-detail" id="hiDet_' + hiA(r.item_id) + '"><div class="spinner"></div></div></td></tr>' : ''); }).join('') +
        '</tbody></table></div>' + (list.length > Math.min(HI_N, 250) ? (HI_N < 250 ? '<div style="text-align:center;margin:8px 0"><button class="hi-box" id="hiMore">Show 60 more \u00b7 ' + (Math.min(list.length, 250) - HI_N) + ' more of the best 250</button></div>' : '<div class="hi-hint">Showing the best 250 of ' + list.length + ' — narrow with a keyword or a score.</div>') : '');
    }
    h += foot;
    box.innerHTML = h;
    box.querySelectorAll('[data-st]').forEach(function (b) { b.onclick = function () { HI.f.status = b.getAttribute('data-st'); HI_N = 60; hiPaintOpps(box); }; });
    box.querySelectorAll('[data-sc]').forEach(function (b) { b.onclick = function () { HI.f.score = Number(b.getAttribute('data-sc')) || 0; HI_N = 60; hiPaintOpps(box); }; });
    box.querySelectorAll('[data-sp]').forEach(function (b) { b.onclick = function () { HI.f.sup = b.getAttribute('data-sp'); HI_N = 60; hiPaintOpps(box); }; });
    box.querySelectorAll('[data-kw]').forEach(function (b) { b.onclick = function () { HI.f.kw = b.getAttribute('data-kw'); HI_N = 60; hiLoad(false); hiPaintOpps(box); }; });
    var more = $('hiMore'); if (more) more.onclick = function () { HI_N += 60; hiPaintOpps(box); };
    var q = $('hiQ');
    if (q) {
      q.oninput = function () {
        var before = hiS(HI.f.q).trim(); HI.f.q = q.value; var now = hiS(q.value).trim();
        clearTimeout(HI_QT);
        if (now.length >= 3 || before.length >= 3) { HI_QT = setTimeout(function () { hiLoad(false); }, 450); HI.loading = now.length >= 3; }
        HI_N = 60; clearTimeout(HI_PT); HI_PT = setTimeout(function () { hiPaintOpps(box); }, 180);   /* not a full redraw per letter */
      };
      q.onkeydown = function (ev) { if (ev.key === 'Enter') { clearTimeout(HI_QT); hiLoad(false); } };
      if (typing) { q.focus(); try { q.setSelectionRange(q.value.length, q.value.length); } catch (e) {} }
    }
    var rb = $('hiResearch');
    if (rb) rb.onclick = function () { hiResearch(hiS(HI.f.q).trim(), rb); };
    box.querySelectorAll('[data-dec]').forEach(function (b) { b.onclick = function () { hiDecide(b.getAttribute('data-id'), b.getAttribute('data-dec'), b); }; });
    box.querySelectorAll('[data-hunt]').forEach(function (b) { b.onclick = function () { hiHuntThis(b.getAttribute('data-hunt')); }; });
    box.querySelectorAll('[data-open]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-open'); if (HI.open[id]) delete HI.open[id]; else HI.open[id] = 1; hiPaintOpps(box); if (HI.open[id]) hiLoadDetail(id); }; });
    Object.keys(HI.open).forEach(function (id) { if ($('hiDet_' + id)) hiLoadDetail(id); });
  }
  function hiOppRow(r, n) {
    var sc = r.sc || {}, age = hiDays(r.created);
    /* 20 Dec: the real pace needs a second sold-count read 6+ days after the first — say when it lands */
    var firstPace = r.sold_first_at ? new Date(Date.parse(r.sold_first_at) + 6.5 * 86400000) : null;
    var paceDue = firstPace && !isNaN(firstPace) ? 'real pace ' + firstPace.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' }) : 'real pace after the next read';
    var pace = Number(r.vel7) >= 0 ? Number(r.vel7).toFixed(1) + '/day' : (Number(r.vel_all) >= 0 ? Number(r.vel_all).toFixed(2) + '/day avg · ' + paceDue : (Number(r.sold) >= 0 ? paceDue : 'not read yet'));
    var cls = r.status === 'shortlist' ? ' class="sl"' : (r.status === 'skip' ? ' class="skip"' : '');
    return '<tr' + cls + ' data-row="' + hiA(r.item_id) + '">' +
      '<td class="num" style="color:var(--text-3)">' + n + '</td>' +
      '<td><div class="hi-prod">' + (r.image ? '<img src="' + hiA(r.image) + '" alt="" loading="lazy">' : '<span style="width:46px"></span>') +
        '<div><div class="t" data-open="' + hiA(r.item_id) + '" title="open the detail">' + esc(r.title) + '</div>' +
        '<div class="m">' + esc(r.seller || '—') + (Number(r.seller_fb) >= 0 ? ' · ' + r.seller_fb + '%' : '') + (r.alike ? ' · <span title="near-identical listings folded into this one">+' + r.alike + ' alike</span>' : '') + ' · <a class="hu-link" href="' + hiA(r.url) + '" target="_blank" rel="noopener noreferrer">eBay ↗</a>' +
        (Number(r.is_new) === 1 ? ' · <span class="hi-pill warn">new on eBay</span>' : '') + (r.our_match ? ' · <span class="hi-pill bad" title="one of our accounts already lists this">we sell it</span>' : '') +
        (r.status === 'hunted' ? ' · <span class="hi-pill ok">hunted' + (r.hunt_id ? ' ' + esc(r.hunt_id) : '') + '</span>' : '') + '</div></div></div></td>' +
      '<td class="num"><b>' + hiGbp(r.price) + '</b>' + (Number(r.free_ship) === 1 ? '<div class="hi-hint" style="margin:0">free post</div>' : (Number(r.ship_cost) > 0 ? '<div class="hi-hint" style="margin:0">+' + hiGbp(r.ship_cost) + ' post</div>' : '')) + '</td>' +
      '<td class="num">' + (Number(r.competitors) >= 0 ? hiInt(r.competitors) : '—') + '<div class="hi-hint" style="margin:0">' + esc(r.kw) + (Number(r.new_7d) >= 0 ? ' · ' + r.new_7d + ' new/7d' : '') + '</div></td>' +
      '<td class="num">' + (Number(r.sold) >= 0 ? '<b>' + hiInt(r.sold) + '</b>' : '—') + '<div class="hi-hint" style="margin:0">' + esc(pace) + (Number(r.qty_avail) >= 0 ? ' · ' + r.qty_avail + ' left' : '') + '</div></td>' +
      '<td class="num">' + (age != null ? age + ' d' : '—') + '</td>' +
      '<td style="max-width:150px;font-size:11.5px">' + esc(r.category || '—') + '</td>' +
      '<td class="num">' + hiGbp(sc.fees) + '</td>' +
      '<td class="num">' + hiGbp(sc.ad_cost) + '</td>' +
      '<td class="num">' + hiGbp(sc.cost) + '<div class="hi-hint" style="margin:0">' + esc(sc.cost_src === 'estimate' ? 'estimated' : sc.cost_src) + '</div></td>' +
      '<td class="num" style="color:' + (sc.profit >= (HI.data.rules[HI.preset].min_profit || 3) ? 'var(--ok)' : (sc.profit > 0 ? 'var(--warn)' : 'var(--bad)')) + ';font-weight:800">' + hiGbp(sc.profit) + '</td>' +
      '<td><span class="hi-score ' + hiScoreCls(r.score) + '">' + r.score + '</span>' + ((sc.gates || []).length ? '<div class="hi-gate" title="' + hiA((sc.gates || []).join(' · ')) + '">' + (sc.gates.length === 1 ? esc(sc.gates[0]) : sc.gates.length + ' flags') + '</div>' : '') + '</td>' +
      '<td>' + hiSupPill(r) + '</td>' +
      '<td><div class="hi-acts">' +
        (r.status === 'shortlist' ? '<button class="minibtn" data-dec="" data-id="' + hiA(r.item_id) + '">Unshortlist</button>' : '<button class="minibtn" data-dec="shortlist" data-id="' + hiA(r.item_id) + '">Shortlist</button>') +
        (r.status === 'skip' ? '<button class="minibtn" data-dec="" data-id="' + hiA(r.item_id) + '">Bring back</button>' : '<button class="minibtn" data-dec="skip" data-id="' + hiA(r.item_id) + '">Skip</button>') +
        '<button class="minibtn" style="border-color:var(--gold-a);color:var(--gold-a)" data-hunt="' + hiA(r.item_id) + '">Hunt this</button>' +
      '</div></td></tr>';
  }
  function hiDecide(id, status, btn) {
    if (HI.busy[id]) return;
    HI.busy[id] = 1; if (btn) btn.disabled = true;
    api('hiDecide', { item_id: id, status: status }).then(function () {
      (HI.data.rows || []).forEach(function (r) { if (r.item_id === id) { r.status = status; r.status_at = new Date().toISOString(); } });
      delete HI.busy[id];
      toast(status === 'shortlist' ? 'Shortlisted — the tracker now re-reads it daily.' : status === 'skip' ? 'Skipped — it comes back for re-discovery in 90 days.' : 'Back on the board.');
      hiPaintOpps($('hiBody')); hiPaintTiles();
    }).catch(function (e) { delete HI.busy[id]; if (btn) btn.disabled = false; toast('Not saved: ' + e.message); });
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
      HI.f.q = ''; HI.f.kw = r.kw; HI.f.status = 'all'; HI.f.score = 0;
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
  /* Hunt this: the candidate pre-fills the hunting form (the hunter completes Terapeak and the rest) */
  function hiRowById(id) {
    var pools = [(HI.data || {}).rows || [], (HI.fresh || {}).rows || []];
    Object.keys(HI.deepRes || {}).forEach(function (k) { pools.push((HI.deepRes[k] || {}).rows || []); });
    for (var i = 0; i < pools.length; i++) { var hit = pools[i].filter(function (x) { return x.item_id === id; })[0]; if (hit) return hit; }
    return null;
  }
  function hiHuntThis(id) {
    var r = hiRowById(id);
    if (!r) return;
    var sup = r.sup || {}, link1 = '', link2 = '', link3 = '', srcPrice = '';
    var links = [];
    (sup.reader || []).filter(function (c) { return c.ship_uk !== 0; }).forEach(function (c) { links.push({ url: c.url, price: c.price_gbp > 0 ? c.price_gbp : '' }); });
    (sup.matches || []).forEach(function (m) { if (m.url && !links.some(function (l) { return l.url === m.url; })) links.push({ url: m.url, price: m.price || '' }); });
    if (links[0]) { link1 = links[0].url; srcPrice = links[0].price ? String(links[0].price) : ''; }
    if (links[1]) link2 = links[1].url;
    if (links[2]) link3 = links[2].url;
    var fill = {
      item_id: id,
      columns: {
        'Title': r.title, 'Main Keyword Terapeak link': r.kw, 'Category': r.category || '', 'Ebay Link': r.url, 'Prime Competitor Selling Price': Number(r.price) ? Number(r.price).toFixed(2) : '',
        'Total Competitors on main keyword': Number(r.competitors) >= 0 ? String(r.competitors) : '', 'E-Bey Caluclator + £4': Number(r.price) ? Number(r.price).toFixed(2) : '',
        'Product Link 1 Main supplier': link1, 'Product Link 2': link2, 'Product Link 3': link3, 'Source Price': srcPrice, 'Image Link': r.image || '',
        'Comment': 'From Hunting intelligence: score ' + r.score + '/100 (' + String(((HI.data || {}).rules || {})[HI.preset] ? HI.data.rules[HI.preset].label : HI.preset) + ') · eBay item ' + id + (Number(r.sold) >= 0 ? ' · ' + r.sold + ' sold' : '') + (Number(r.vel7) >= 0 ? ' · ' + Number(r.vel7).toFixed(1) + '/day' : '') + (r.sc && r.sc.cost_src === 'estimate' ? ' · supplier cost estimated — confirm on AliExpress' : '')
      }
    };
    /* 20 Dec (owner: "build all 10"): Hunt this opens Product hunting 2 — the form pre-filled and the eBay link
       pasted into Auto-fill, which researches the eBay side at once; the hunter adds the AliExpress link */
    fill.autofill_ebay = r.url || ('https://www.ebay.co.uk/itm/' + id);
    try { localStorage.setItem('m98m:hiPrefill2', JSON.stringify(fill)); } catch (e) {}
    api('hiDecide', { item_id: id, status: 'hunted' }).catch(function () {});
    r.status = 'hunted';
    ((HI.data || {}).rows || []).forEach(function (x) { if (x.item_id === id) x.status = 'hunted'; });
    location.hash = 'hunting2';
    try { renderView('hunting2'); } catch (e) {}
  }
  function hiLoadDetail(id) {
    var el = $('hiDet_' + id); if (!el) return;
    api('hiCandidate', { item_id: id }).then(function (d) {
      var el2 = $('hiDet_' + id); if (!el2) return;
      var c = d.cand || {}, sup = d.sup || {}, sc = d.scores[HI.preset] || d.scores.general;
      var h = '<div class="hi-row" style="margin-bottom:8px"><b style="font-size:13px">' + esc(c.title) + '</b><span class="hi-hint" style="margin:0">' + esc(c.item_id) + ' · first seen ' + esc(hiAgo(c.first_seen)) + ' · last seen in a scan ' + esc(hiAgo(c.last_seen)) + ' · sold count read ' + (c.reads || 0) + '× (last ' + esc(hiAgo(c.sold_at)) + ')</span></div>';
      h += '<div class="hi-parts">' + (sc.parts || []).map(function (p) {
        return '<div class="hi-part"><div class="k">' + esc(p.label) + ' <span style="float:right">' + Number(p.pts).toFixed(1) + ' / ' + p.max + (p.waiting_api ? ' <span class="hi-pill api" style="margin-left:4px">API</span>' : '') + '</span></div><div class="bar"><i style="width:' + Math.round(p.pts / (p.max || 1) * 100) + '%"></i></div><div class="w">' + esc(p.why) + '</div></div>';
      }).join('') + '</div>';
      if ((sc.gates || []).length) h += '<div class="hi-gate" style="margin-top:8px">Flags on the ' + esc(sc.preset) + ' criteria: ' + esc(sc.gates.join(' · ')) + '</div>';
      h += '<div class="hi-hint">General ' + d.scores.general.score + ' · Strict ' + d.scores.strict.score + ' · fees ' + hiGbp(sc.fees) + ' · ad cost ' + hiGbp(sc.ad_cost) + ' · cost ' + hiGbp(sc.cost) + ' (' + esc(sc.cost_src) + ') · profit ' + hiGbp(sc.profit) + '</div>';
      /* the sold-count history */
      if ((d.snaps || []).length) {
        h += '<div style="margin-top:10px"><div class="hi-part" style="display:inline-block;min-width:280px"><div class="k">Sold count by day (eBay\u2019s own counter)</div><div class="w">' + d.snaps.map(function (s) { return esc(s.day.slice(5)) + ': <b>' + (s.sold >= 0 ? s.sold : '—') + '</b>' + (s.qty >= 0 ? ' (' + s.qty + ' left)' : ''); }).join(' · ') + '</div></div></div>';
      }
      /* suppliers */
      h += '<div style="margin-top:10px"><div class="k" style="font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin-bottom:5px">Supplier picture</div>';
      if ((sup.reader || []).length) {
        h += '<div class="hi-hint" style="margin:0 0 6px">AliExpress pages the office-PC reader opened for this candidate:</div><div class="scroll"><table class="hi-tbl" style="min-width:700px"><thead><tr><th>Supplier page</th><th class="num">Price</th><th class="num">Rating</th><th class="num">Reviews</th><th class="num">Sold</th><th>Store</th><th>UK</th><th>Bar</th></tr></thead><tbody>' +
          sup.reader.map(function (r) { return '<tr><td><a class="hu-link" href="' + hiA(r.url) + '" target="_blank" rel="noopener noreferrer">' + esc(r.title || r.pid) + '</a>' + (r.choice ? ' <span class="hi-pill ok">Choice</span>' : '') + (r.delivery ? '<div class="hi-hint" style="margin:0">' + esc(r.delivery) + '</div>' : '') + '</td><td class="num">' + esc(r.price || '—') + '</td><td class="num">' + (r.rating || '—') + '</td><td class="num">' + hiInt(r.reviews) + '</td><td class="num">' + hiInt(r.sold) + '</td><td>' + esc(r.store || '—') + (r.store_fb ? ' ' + r.store_fb + '%' : '') + '</td><td>' + (r.ship_uk === 1 ? '<span class="hi-pill ok">ships</span>' : r.ship_uk === 0 ? '<span class="hi-pill bad">no</span>' : '—') + '</td><td>' + (r.passes ? '<span class="hi-pill ok">4.3+ · 300+</span>' : '<span class="hi-pill">below</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
      }
      if ((sup.matches || []).length) {
        h += '<div class="hi-hint" style="margin:8px 0 6px">Products the fleet already sources that read like this one (title match):</div>' +
          sup.matches.map(function (m) { return '<div style="font-size:12px;margin:3px 0">' + (m.kind === 'fleet' ? '<span class="hi-pill ok">' + esc(m.account || 'fleet') + ' · ' + esc(m.item_id) + (m.d28 ? ' · ' + m.d28 + ' sold/28d' : '') + '</span>' : '<span class="hi-pill">hunt ' + esc(m.hunt_id) + '</span>') + ' ' + esc(m.title) + ' <span class="hi-hint" style="margin:0;display:inline">(' + m.sim + '% alike)</span> → <a class="hu-link" href="' + hiA(m.url) + '" target="_blank" rel="noopener noreferrer">link ' + m.slot + '</a>' + (m.price ? ' · ' + esc(m.price) : '') + (m.state ? ' · ' + esc(m.state) : '') + (m.read_at ? ' · read ' + esc(hiAgo(m.read_at)) : '') + '</div>'; }).join('');
      }
      if (!(sup.reader || []).length && !(sup.matches || []).length) h += '<div class="hi-hint" style="margin:0">The AliExpress search for this listing is queued first; its suppliers appear here once read.</div>';
      if (sup.our_match) h += '<div class="hi-gate" style="margin-top:6px">We already sell this: ' + esc(sup.our_account || '') + ' · ' + esc(sup.our_match) + ' · "' + esc(sup.our_title || '') + '"' + (sup.our_d28 ? ' · ' + sup.our_d28 + ' sold in 28 days' : '') + ' — a Duplicated-department hunt at most.</div>';
      h += '</div>';
      if ((d.sightings || []).length) h += '<div class="hi-hint" style="margin-top:8px">Search positions: ' + d.sightings.slice(0, 12).map(function (s) { return esc(s.kw) + ' #' + s.rank + ' (' + esc(s.day.slice(5)) + ')'; }).join(' · ') + '</div>';
      el2.innerHTML = h;
    }).catch(function (e) { var el3 = $('hiDet_' + id); if (el3) el3.innerHTML = '<div class="hi-hint">Could not load: ' + esc(e.message) + '</div>'; });
  }

  /* ===================== shared: idea rows and Terapeak panels (22 Dec 2026) ===================== */
  function hiPace(r) { var v = Number(r.vel7) >= 0 ? Number(r.vel7) : Number(r.vel_all); return v >= 0 ? v : null; }
  function hiIdeaTable(rows, opts) {
    opts = opts || {};
    if (!rows.length) return '<div class="hi-hint">' + esc(opts.empty || 'Nothing yet.') + '</div>';
    return '<div class="scroll"><table class="hi-tbl" style="min-width:1000px"><thead><tr><th>#</th><th>Product</th><th class="num">Price</th><th class="num">Sold</th><th class="num">Pace</th><th class="num">Listed</th><th class="num">Competitors</th><th class="num">Profit</th><th>Score</th><th>Supplier</th><th></th></tr></thead><tbody>' +
      rows.map(function (r, i) {
        var age = hiDays(r.created), pace = hiPace(r), sc = r.sc || {};
        return '<tr' + (opts.weak && opts.weak(r) ? ' class="skip"' : '') + '><td class="num" style="color:var(--text-3)">' + (i + 1) + '</td>' +
          '<td><div class="hi-prod">' + (r.image ? '<img src="' + hiA(r.image) + '" alt="" loading="lazy">' : '<span style="width:46px"></span>') +
          '<div><div class="t">' + esc(r.title) + '</div><div class="m">' + esc(r.seller || '') + (r.alike ? ' · +' + r.alike + ' alike' : '') + ' · <a class="hu-link" href="' + hiA(r.url || ('https://www.ebay.co.uk/itm/' + r.item_id)) + '" target="_blank" rel="noopener noreferrer">eBay ↗</a>' + (r.status === 'hunted' ? ' · <span class="hi-pill ok">hunted</span>' : '') + '</div></div></div></td>' +
          '<td class="num"><b>' + hiGbp(r.price) + '</b></td>' +
          '<td class="num"><b>' + hiInt(r.sold) + '</b></td>' +
          '<td class="num">' + (pace != null ? pace.toFixed(pace >= 1 ? 1 : 2) + '/day' : '—') + '<div class="hi-hint" style="margin:0">' + (Number(r.vel7) >= 0 ? 'last reads' : 'since listed') + '</div></td>' +
          '<td class="num">' + (age != null ? age + ' d' : '—') + '</td>' +
          '<td class="num">' + (Number(r.competitors) >= 0 ? hiInt(r.competitors) : '—') + '</td>' +
          '<td class="num" style="font-weight:800;color:' + (sc.profit >= 3 ? 'var(--ok)' : sc.profit > 0 ? 'var(--warn)' : 'var(--bad)') + '">' + hiGbp(sc.profit) + '<div class="hi-hint" style="margin:0">' + (sc.cost_src === 'estimate' ? 'cost estimated' : 'real cost') + '</div></td>' +
          '<td><span class="hi-score ' + hiScoreCls(r.score) + '">' + r.score + '</span></td>' +
          '<td style="min-width:150px">' + hiSupPill(r) + '</td>' +
          '<td><button class="minibtn" style="border-color:var(--gold-a);color:var(--gold-a)" data-hunt="' + hiA(r.item_id) + '">Hunt this</button></td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function hiBindHunt(box) { box.querySelectorAll('[data-hunt]').forEach(function (b) { b.onclick = function () { hiHuntThis(b.getAttribute('data-hunt')); }; }); }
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
     under 60 days old already selling — eBay's side complete; their supplier searches run first */
  function hiPaintFresh(box) {
    HI.freshBand = HI.freshBand || 50;
    var paint = function () {
      var all = (HI.fresh || {}).rows || [];
      var hi = all.filter(function (r) { return r.sold >= 50; }), mid = all.filter(function (r) { return r.sold >= 10 && r.sold < 50; });
      var rows = HI.freshBand === 50 ? hi : mid;
      box.innerHTML = '<div class="hi-row"><span class="lab">Sold</span>' + hiBoxes([[50, '50+ sold', hi.length], [10, '10\u201349 sold (promising)', mid.length]], HI.freshBand, 'fb') + '</div>' +
        '<div class="hi-hint" style="margin:0 0 8px">UK listings first listed in the last 60 days that already sell \u2014 found by the daily scan of every keyword, sold counts read from eBay. None of them is ours. Sorted by sold. Pace = sold per day since listed until a second read gives the live pace.</div>' +
        hiIdeaTable(rows, { empty: HI.fresh ? 'None in this band yet \u2014 the scanner adds new listings every hour.' : 'Loading\u2026' });
      box.querySelectorAll('[data-fb]').forEach(function (b) { b.onclick = function () { HI.freshBand = Number(b.getAttribute('data-fb')); paint(); }; });
      hiBindHunt(box);
    };
    paint();
    if (!HI.fresh || Date.now() - (HI.freshAt || 0) > 120000) {
      if (!HI.fresh) box.innerHTML = '<div class="spinner"></div>';
      api('hiFresh', { preset: HI.preset }).then(function (d) { HI.fresh = d; HI.freshAt = Date.now(); hiPaintTabs(); if (HI.tab === 'fresh' && $('hiBody')) paint(); })
        .catch(function (e) { if (HI.tab === 'fresh') box.innerHTML = '<div class="hu-empty">Could not load.<span>' + esc(e.message) + '</span></div>'; });
    }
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
      '<span class="hi-hint" style="margin:0">Each keyword: eBay UK searched, the best 40 listings\u2019 sold counts read (about 10 s each, two at a time), its Terapeak graphs queued, and its listings\u2019 AliExpress suppliers searched first. Only UK sellers; nothing we already list.</span></div></div><div id="hiDeepOut"></div>';
    box.innerHTML = h;
    var out = $('hiDeepOut');
    var paintOut = function () {
      if (!out || !$('hiDeepOut')) return;
      var kws = HI.deepKws || [];
      if (!kws.length) { out.innerHTML = '<div class="hi-hint">Type keywords above and press Research all.</div>'; return; }
      out.innerHTML = kws.map(function (kw) {
        var st = HI.deepState[kw] || '', res = HI.deepRes[kw];
        var head = '<div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin:14px 0 4px"><h3 style="font-size:14px;margin:0">' + esc(kw) + '</h3><span class="hi-hint" style="margin:0">' +
          (st === 'run' ? 'researching on eBay\u2026' : st === 'wait' ? 'queued' : st && st.indexOf('err:') === 0 ? '<span style="color:var(--bad)">' + esc(st.slice(4)) + '</span>' : res ? hiInt(res.rows.length) + ' UK listings that sell · researched ' + esc(hiAgo(res.at)) : '') + '</span></div>';
        if (!res) return head + (st === 'run' || st === 'wait' ? '<div class="spinner"></div>' : '');
        /* sells and can grow: sold 3+ or a pace of 0.1+/day; when fewer than 10 do, the next best fill to 10 (faded) */
        var good = res.rows.filter(function (r) { return r.sold >= 3 || (hiPace(r) || 0) >= 0.1; });
        var show = good.length >= 10 ? good : good.concat(res.rows.filter(function (r) { return good.indexOf(r) < 0; }).slice(0, 10 - good.length));
        return head + hiTpBlock(kw, res.tp, true) + hiIdeaTable(show, { empty: 'eBay UK shows no selling listing for this phrase \u2014 try the words a buyer types.', weak: function (r) { return good.indexOf(r) < 0; } });
      }).join('');
      hiBindHunt(out);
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
          HI.deepRes[r.kw === kw ? kw : kw] = { rows: (r.board || {}).rows || [], tp: r.tp || null, at: new Date().toISOString(), atMs: Date.now() };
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

  /* ============================== SEASONS ============================== */
  /* 22 Dec (owner: "12 months, the UK calendar, its buying habits; under each season its data, related products and
     Terapeak graphs"): click a month; the "hunt now" month is two ahead (China delivery + ranking time) */
  function hiPaintSeasons(box) {
    var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var paint = function (d) {
      var hm = d.hunt_now;
      var h = '<div class="hi-row"><span class="lab">Month</span>' + d.months.map(function (x) {
        return '<button class="hi-box sm' + (x.m === d.m ? ' on' : '') + '" data-sm="' + x.m + '" title="' + hiA(x.title + ': ' + x.segs.join(', ')) + '">' + M[x.m - 1] + (x.m === d.current ? ' \u00b7 now' : x.m === hm ? ' \u00b7 hunt now' : '') + '</button>';
      }).join('') + '</div>' +
        '<div class="hu-box" style="margin:0 0 10px"><div style="font-weight:800;font-size:14px">' + esc(d.title) + '</div><div class="hi-hint" style="margin:4px 0 0;color:var(--text-2)">' + esc(d.habits) + '</div>' +
        '<div class="hi-hint" style="margin:4px 0 0">Hunt a season 6\u20138 weeks before its peak: our China delivery takes 7\u201310 days and a new listing needs time to rank. ' + (d.m === hm ? '<b>This is the month to hunt for now.</b>' : 'Hunt now for <b>' + M[hm - 1] + '</b>.') + '</div></div>';
      d.segs.forEach(function (g) {
        h += '<h3 style="font-size:14px;margin:16px 0 6px">' + esc(g.name) + '</h3>';
        g.items.forEach(function (it) {
          h += '<div class="hi-part" style="margin:0 0 10px"><div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap"><b style="font-size:13px">' + esc(it.kw) + '</b><span class="hi-hint" style="margin:0">' +
            (it.competitors >= 0 ? hiInt(it.competitors) + ' UK listings on eBay' : 'first eBay scan within the day') + (it.best >= 0 ? ' · best score ' + it.best : '') + '</span>' +
            '<button class="minibtn" data-sdeep="' + hiA(it.kw) + '" style="margin-left:auto">Deep research this</button></div>' +
            hiTpBlock(it.kw, it.tp ? Object.assign({ at: it.tp.at }, it.tp) : null, true) +
            ((it.products || []).length ? '<div style="display:flex;gap:8px;flex-wrap:wrap">' + it.products.map(function (p) {
              return '<a href="' + hiA(p.url || ('https://www.ebay.co.uk/itm/' + p.item_id)) + '" target="_blank" rel="noopener noreferrer" style="display:flex;gap:6px;align-items:center;border:1px solid var(--gold-line);border-radius:8px;padding:4px 8px;max-width:260px;text-decoration:none;color:var(--text)">' +
                (p.image ? '<img src="' + hiA(p.image) + '" alt="" loading="lazy" style="width:34px;height:34px;object-fit:contain;background:#fff;border-radius:6px">' : '') +
                '<span style="font-size:11px;line-height:1.3"><b>' + hiGbp(p.price) + ' · ' + hiInt(p.sold) + ' sold</b><br>' + esc(String(p.title || '').slice(0, 60)) + '</span></a>';
            }).join('') + '</div>' : '<div class="hi-hint" style="margin:0">UK listings that sell appear here after the keyword\u2019s first eBay scan.</div>') + '</div>';
        });
      });
      box.innerHTML = h;
      box.querySelectorAll('[data-sm]').forEach(function (b) { b.onclick = function () { HI.seasonM = Number(b.getAttribute('data-sm')); hiPaintSeasons(box); }; });
      box.querySelectorAll('[data-sdeep]').forEach(function (b) { b.onclick = function () { var kw = b.getAttribute('data-sdeep'); HI.deepKws = [kw].concat((HI.deepKws || []).filter(function (k) { return k !== kw; })).slice(0, 15); hiDeepSave(); var tb = document.querySelector('[data-hdtab="deep"]'); if (tb) tb.click(); else { HI.tab = 'deep'; hiPaintBody(); } var go = $('hiDeepGo'); if (go) go.click(); }; });
    };
    var key = HI.seasonM || 0;
    HI.seasons = HI.seasons || {};
    if (HI.seasons[key]) paint(HI.seasons[key]); else box.innerHTML = '<div class="spinner"></div>';
    api('hiSeasons', { m: key }).then(function (d) { HI.seasons[key] = d; if (HI.tab === 'seasons' && $('hiBody')) paint(d); })
      .catch(function (e) { if (!HI.seasons[key]) box.innerHTML = '<div class="hu-empty">Could not load.<span>' + esc(e.message) + '</span></div>'; });
  }

  /* ============================== KEYWORDS ============================== */
  var HI_KN = 100, HI_KQ = '', HI_KT = null;
  function hiPaintKeywords(box) {
    var d = HI.data, kws = d.keywords || [], mgmt = hiCan(HI_MGMT), owner = hiCan(HI_OWNER);
    var h = '<div class="hu-box" style="margin:0 0 12px"><div class="k">Add keywords to scan</div>' +
      '<div class="hi-hint" style="margin:0 0 8px">One per line (or comma-separated): the 2–4 word phrase a buyer types — "milk frother", "car boot organiser". Up to 3 at a time are researched on eBay at once (about 10 s each); more join the front of the hourly queue. Keywords that produce a 50+ score are rescanned daily, the rest weekly.</div>' +
      '<textarea class="hi-ta" id="hiKwAdd" placeholder="milk frother\ncar boot organiser\nkitchen drawer organiser"></textarea>' +
      '<div class="hi-row" style="margin-top:8px"><input class="hi-in" id="hiKwCat" placeholder="category label (optional) — kitchen, car, pet…" style="min-width:260px"><button class="btn-gold" id="hiKwGo">Add keywords</button>' +
        (owner ? '<button class="minibtn" id="hiSeed" title="every main keyword our hunters typed on an approved hunt in the last year">Seed from our approved hunts</button><button class="minibtn" id="hiScanNow">Scan now (next 20 keywords)</button>' : '') + '</div></div>';
    if (!kws.length) h += '<div class="hu-empty">No keywords yet.<span>Type the first ones above — everything else runs by itself.</span></div>';
    else {
      /* 21 Dec: 1,100+ keyword rows drawn at once froze the tab ~1 s; now a find box and 100 at a time */
      var kq = hiS(HI_KQ).trim().toLowerCase(), all = kws;
      kws = kq ? all.filter(function (k) { return (String(k.kw) + ' ' + String(k.category || '')).toLowerCase().indexOf(kq) >= 0; }) : all;
      var kTotal = kws.length; kws = kws.slice(0, HI_KN);
      h += '<div class="hi-row" style="margin:0 0 8px"><input class="hi-in" id="hiKwFind" placeholder="find a keyword among ' + hiInt(all.length) + '" value="' + hiA(HI_KQ) + '" style="min-width:280px"><span class="hi-hint" style="margin:0">' + (kq ? kTotal + ' match' : 'showing ' + kws.length + ' of ' + all.length) + '</span></div>';
      h += '<div class="scroll"><table class="hi-tbl" style="min-width:900px"><thead><tr><th>Keyword</th><th>Category</th><th>State</th><th class="num">Competitors</th><th class="num">vs last scan</th><th class="num">New in 7 days</th><th class="num">Scans</th><th>Last scan</th><th>Added by</th>' + (mgmt ? '<th></th>' : '') + '</tr></thead><tbody>' +
        kws.map(function (k) {
          var delta = (Number(k.prev_results) >= 0 && Number(k.total_results) >= 0) ? Number(k.total_results) - Number(k.prev_results) : null;
          return '<tr' + (Number(k.active) ? '' : ' class="skip"') + '><td><b>' + esc(k.kw) + '</b></td><td>' + esc(k.category || '—') + '</td>' +
            '<td>' + (Number(k.active) ? '<span class="hi-pill ok">scanning</span>' : '<span class="hi-pill">paused</span>') + (k.note ? '<div class="hi-gate">' + esc(k.note) + '</div>' : '') + '</td>' +
            '<td class="num">' + (Number(k.total_results) >= 0 ? hiInt(k.total_results) : '—') + '</td>' +
            '<td class="num" style="color:' + (delta > 0 ? 'var(--warn)' : delta < 0 ? 'var(--ok)' : 'var(--text-3)') + '">' + (delta == null ? '—' : (delta > 0 ? '+' : '') + hiInt(Math.abs(delta)).replace(/^/, delta < 0 ? '−' : '')) + '</td>' +
            '<td class="num">' + (Number(k.new_7d) >= 0 ? hiInt(k.new_7d) : '—') + '</td><td class="num">' + (k.scans || 0) + '</td><td>' + esc(k.last_scan ? hiAgo(k.last_scan) : 'waiting') + '</td><td style="font-size:11.5px">' + esc(String(k.added_by || k.source || '').split('@')[0]) + '</td>' +
            (mgmt ? '<td><div class="hi-acts">' + (Number(k.active) ? '<button class="minibtn" data-kwset="off" data-kw="' + hiA(k.kw) + '">Pause</button>' : '<button class="minibtn" data-kwset="on" data-kw="' + hiA(k.kw) + '">Resume</button>') + '<button class="minibtn" data-kwset="rescan" data-kw="' + hiA(k.kw) + '">Rescan</button>' + (owner ? '<button class="minibtn" data-kwset="remove" data-kw="' + hiA(k.kw) + '">Remove</button>' : '') + '</div></td>' : '') + '</tr>';
        }).join('') + '</tbody></table></div>' +
        (kTotal > kws.length ? '<div style="text-align:center;margin:8px 0"><button class="hi-box" id="hiKwMore">Show 100 more \u00b7 ' + (kTotal - kws.length) + ' not shown yet</button></div>' : '');
    }
    if ((d.log || []).length) h += '<div class="hi-hint" style="margin-top:10px">Scanner log: ' + d.log.slice(0, 8).map(function (l) { return esc(hiAgo(l.at)) + ' ' + esc(l.kw || l.job) + (l.results >= 0 ? ' → ' + hiInt(l.results) + ' listings, ' + l.new_items + ' new' : '') + (l.note ? ' (' + esc(l.note) + ')' : ''); }).join(' · ') + '</div>';
    box.innerHTML = h;
    var kf = $('hiKwFind');
    if (kf) { kf.oninput = function () { HI_KQ = kf.value; HI_KN = 100; clearTimeout(HI_KT); HI_KT = setTimeout(function () { hiPaintKeywords(box); var k2 = $('hiKwFind'); if (k2) { k2.focus(); try { k2.setSelectionRange(k2.value.length, k2.value.length); } catch (e) {} } }, 200); }; }
    var km = $('hiKwMore'); if (km) km.onclick = function () { HI_KN += 100; hiPaintKeywords(box); };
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
          if (done.length) toast('Researched — ' + done.join(' · ') + '. Open Opportunities and pick the keyword chip.');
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
    box.querySelectorAll('[data-kwset]').forEach(function (b) {
      b.onclick = function () {
        var kw = b.getAttribute('data-kw'), what = b.getAttribute('data-kwset');
        if (what === 'remove' && !confirm('Remove "' + kw + '" from the scan list? Its candidates stay on the board.')) return;
        b.disabled = true;
        api('hiKeywordSet', what === 'remove' ? { kw: kw, remove: true } : what === 'rescan' ? { kw: kw, active: true, rescan: true } : { kw: kw, active: what === 'on' }).then(function () { HI.data = null; hiLoad(true); }).catch(function (e) { b.disabled = false; toast(e.message); });
      };
    });
  }

  /* ============================== WATCHERS ============================== */
  function hiPaintWatch(box) {
    box.innerHTML = '<div class="hi-row"><span class="lab">Watch</span>' + hiBoxes([['stock', 'Competitor stock & pace'], ['changes', 'Search-result changes'], ['seasonal', 'Seasonal calendar'], ['bundles', 'Bundle ideas']], HI.watch, 'wk') + '</div><div id="hiWatchBody"><div class="spinner"></div></div>';
    box.querySelectorAll('[data-wk]').forEach(function (b) { b.onclick = function () { HI.watch = b.getAttribute('data-wk'); hiPaintWatch(box); }; });
    api('hiWatchers', { kind: HI.watch }).then(function (d) {
      var el = $('hiWatchBody'); if (!el) return;
      var h = '';
      var prod = function (r) { return '<div class="hi-prod">' + (r.image ? '<img src="' + hiA(r.image) + '" alt="" loading="lazy">' : '') + '<div><div class="t">' + esc(r.title || r.item_id) + '</div><div class="m">' + esc(r.kw || '') + ' · <a class="hu-link" href="' + hiA(r.url || ('https://www.ebay.co.uk/itm/' + r.item_id)) + '" target="_blank" rel="noopener noreferrer">eBay ↗</a></div></div></div>'; };
      if (HI.watch === 'stock') {
        h += '<div class="hi-hint" style="margin:0 0 10px">' + esc(d.note || '') + '</div>';
        h += '<h3 style="font-size:13px;margin:6px 0">Competitors running low while still selling <span class="hi-pill warn">' + (d.low_stock || []).length + '</span></h3>';
        h += (d.low_stock || []).length ? '<div class="scroll"><table class="hi-tbl" style="min-width:760px"><thead><tr><th>Product</th><th class="num">Price</th><th class="num">Left</th><th class="num">Sold</th><th class="num">Pace</th></tr></thead><tbody>' + d.low_stock.map(function (r) { return '<tr><td>' + prod(r) + '</td><td class="num">' + hiGbp(r.price) + '</td><td class="num" style="color:var(--bad);font-weight:800">' + r.qty_avail + '</td><td class="num">' + hiInt(r.sold) + '</td><td class="num">' + Number(r.pace != null ? r.pace : r.vel7).toFixed(1) + '/day' + (r.pace_src === 'since listed' ? ' <span title="sold ÷ days listed until the second read" style="color:var(--text-3);font-size:10.5px">avg</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="hi-hint">None right now.</div>';
        h += '<h3 style="font-size:13px;margin:14px 0 6px">Fastest movers (2+ a day) <span class="hi-pill ok">' + (d.fast || []).length + '</span></h3>';
        h += (d.fast || []).length ? '<div class="scroll"><table class="hi-tbl" style="min-width:760px"><thead><tr><th>Product</th><th class="num">Price</th><th class="num">Sold</th><th class="num">Pace</th><th class="num">Left</th><th>Status</th></tr></thead><tbody>' + d.fast.map(function (r) { return '<tr><td>' + prod(r) + '</td><td class="num">' + hiGbp(r.price) + '</td><td class="num">' + hiInt(r.sold) + '</td><td class="num" style="font-weight:800;color:var(--ok)">' + Number(r.pace != null ? r.pace : r.vel7).toFixed(1) + '/day' + (r.pace_src === 'since listed' ? ' <span title="sold ÷ days listed until the second read" style="color:var(--text-3);font-size:10.5px">avg</span>' : '') + '</td><td class="num">' + (r.qty_avail >= 0 ? r.qty_avail : '—') + '</td><td>' + esc(r.status || 'undecided') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="hi-hint">The tracker needs a few days of readings before a pace shows.</div>';
      } else if (HI.watch === 'changes') {
        if (!d.before) h += '<div class="hu-empty">The change tracker needs two scan days.<span>It compares each keyword\u2019s top 40 against the previous scan: who entered, who dropped out, who climbed, whose price moved.</span></div>';
        else {
          h += '<div class="hi-hint" style="margin:0 0 10px">Top-40 search positions on ' + esc(d.today) + ' against ' + esc(d.before) + '.</div>';
          var sec = function (title, rows, cols) { return '<h3 style="font-size:13px;margin:12px 0 6px">' + title + ' <span class="hi-pill">' + rows.length + '</span></h3>' + (rows.length ? '<div class="scroll"><table class="hi-tbl" style="min-width:760px"><thead><tr>' + cols.map(function (c) { return '<th' + (c[2] ? ' class="num"' : '') + '>' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + cols.map(function (c) { return '<td' + (c[2] ? ' class="num"' : '') + '>' + c[1](r) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '<div class="hi-hint">None.</div>'); };
          h += sec('Entered the top 40', d.entered || [], [['Keyword', function (r) { return esc(r.kw); }], ['Product', function (r) { return prod(r); }], ['Rank', function (r) { return '#' + r.rank; }, 1], ['Price', function (r) { return hiGbp(r.price); }, 1], ['Sold', function (r) { return hiInt(r.sold); }, 1]]);
          h += sec('Climbed 8+ places', d.climbed || [], [['Keyword', function (r) { return esc(r.kw); }], ['Product', function (r) { return prod(r); }], ['Was → now', function (r) { return '#' + r.was + ' → #' + r.rank; }, 1], ['Price', function (r) { return hiGbp(r.price); }, 1]]);
          h += sec('Price moved 10%+', d.price_moves || [], [['Keyword', function (r) { return esc(r.kw); }], ['Product', function (r) { return prod(r); }], ['Was → now', function (r) { return hiGbp(r.was_price) + ' → ' + hiGbp(r.price); }, 1], ['Rank', function (r) { return '#' + r.rank; }, 1]]);
          h += sec('Dropped out of the top 40', d.dropped || [], [['Keyword', function (r) { return esc(r.kw); }], ['Item', function (r) { return '<a class="hu-link" href="https://www.ebay.co.uk/itm/' + hiA(r.item_id) + '" target="_blank" rel="noopener noreferrer">' + esc(r.item_id) + '</a>'; }], ['Was rank', function (r) { return '#' + r.rank; }, 1], ['Price', function (r) { return hiGbp(r.price); }, 1]]);
        }
      } else if (HI.watch === 'seasonal') {
        h += '<div class="hi-hint" style="margin:0 0 10px">' + esc(d.note || '') + '</div>';
        var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        h += (d.categories || []).length ? '<div class="scroll"><table class="hi-tbl" style="min-width:900px"><thead><tr><th>Category</th><th class="num">Orders</th>' + M.map(function (m) { return '<th class="num">' + m + '</th>'; }).join('') + '<th>Peak</th></tr></thead><tbody>' +
          d.categories.map(function (c) { return '<tr><td><b>' + esc(c.category) + '</b>' + (c.seasonal ? ' <span class="hi-pill warn">seasonal</span>' : '') + '</td><td class="num">' + hiInt(c.total) + '</td>' + c.share.map(function (s) { var a = Math.min(1, s / 25); return '<td class="num"><span class="hi-heat" style="background:rgba(233,169,60,' + (0.08 + a * 0.6).toFixed(2) + ')">' + s + '%</span></td>'; }).join('') + '<td>' + M[c.peak_month - 1] + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="hi-hint">No categorised orders yet.</div>';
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
    Promise.all([api('hiKpis', {}), api('huntDesk', {}).catch(function () { return null; })]).then(function (res) {
      var k = res[0] || {}, desk = res[1] || {};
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
      if ((d.rows || []).length) h += '<h3 style="font-size:13px;margin:14px 0 6px">Hunted listings, newest first</h3><div class="scroll"><table class="hi-tbl" style="min-width:900px"><thead><tr><th>Listing</th><th>Account</th><th>Hunter</th><th>Live since</th><th class="num">7 d</th><th class="num">30 d</th><th class="num">60 d</th><th class="num">90 d</th><th class="num">Revenue 90 d</th></tr></thead><tbody>' + d.rows.slice(0, 150).map(function (r) { return '<tr><td><a class="hu-link" href="https://www.ebay.co.uk/itm/' + hiA(r.item_id) + '" target="_blank" rel="noopener noreferrer">' + esc(r.title || r.item_id) + '</a><div class="hi-hint" style="margin:0">' + esc(r.hunt_id) + ' · ' + esc(r.category || '') + '</div></td><td>' + esc(r.account) + '</td><td>' + esc(String(r.hunter_email || '').split('@')[0]) + '</td><td>' + esc(String(r.listed_at || '').slice(0, 10)) + ' (' + r.age_days + ' d)</td><td class="num">' + r.d7 + '</td><td class="num" style="font-weight:800;color:' + (r.d30 >= 3 ? 'var(--ok)' : r.age_days < 30 ? 'var(--text-3)' : 'var(--bad)') + '">' + r.d30 + '</td><td class="num">' + r.d60 + '</td><td class="num">' + r.d90 + '</td><td class="num">' + hiGbp(r.rev90) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      el.innerHTML = h;
      var b = $('hiOcRun'); if (b) b.onclick = function () { b.disabled = true; api('hiRunNow', { job: 'hiOutcomes' }).then(function () { hiPaintOutcomes(box); }).catch(function (e) { b.disabled = false; toast(e.message); }); };
    }).catch(function (e) { var el = $('hiOcBox'); if (el) el.innerHTML = '<div class="hi-hint">Outcomes could not load: ' + esc(e.message) + '</div>'; });
  }

  /* ============================== WAITING FOR THE ALIEXPRESS API ============================== */
  function hiPaintApi(box) {
    var d = HI.data, rows = d.rows || [];
    var none = rows.filter(function (r) { return !r.sup || r.sup.source === 'none'; }).length, fleet = rows.filter(function (r) { return r.sup && r.sup.source === 'fleet'; }).length, rd = rows.filter(function (r) { return r.sup && r.sup.source === 'reader'; }).length;
    var h = '<div class="hi-hint" style="margin:0 0 10px">Everything on the eBay side runs now. These are the elements the AliExpress API will make exact; each says how it works today and how much that leaves wanting. ' +
      'On today\u2019s board: <b>' + fleet + '</b> candidates have a fleet supplier match, <b>' + rd + '</b> have AliExpress pages read by the office-PC reader, <b>' + none + '</b> wait (cost estimated at ' + Math.round((d.ctx.cost_ratio || 0.42) * 100) + '% of the eBay price, the median of ' + (d.ctx.cost_ratio_n || 0) + ' approved hunts).</div>';
    var cl = d.chrome_last || {};
    h += '<div class="hi-hint" style="margin:0 0 10px"><b>Supplier pages are now read in Hasib\u2019s own signed-in Chrome</b>, 12 links an hour' + (cl.t ? ' \u2014 last read ' + esc(String(cl.t).replace('T', ' ').slice(0, 16)) + ', ' + Number(cl.n || 0).toLocaleString('en-GB') + ' links read so far' : '') + '.</div>';
    h += (d.waiting || []).map(function (w) {
      return '<div class="hi-api"><div class="t">' + esc(w.label) + '<span class="hi-def ' + esc(w.deficiency) + '">deficiency today: ' + esc(w.deficiency) + '</span></div>' +
        (w.chrome ? '<div class="d"><b>Hasib\u2019s Chrome:</b> <span class="hi-def ' + (w.chrome === 'covered' ? 'minor' : w.chrome === 'partly' ? 'moderate' : 'major') + '" style="margin-left:0">' + esc(w.chrome === 'covered' ? 'covered' : w.chrome === 'partly' ? 'partly covered' : 'blocked by a robot check') + '</span> ' + esc(w.chrome_note || '') + '</div>' : '') +
        '<div class="d"><b>Before Chrome (reader):</b> ' + esc(w.today) + '</div><div class="d"><b>With the API:</b> ' + esc(w.after) + '</div></div>';
    }).join('');
    h += '<div class="hi-hint" style="margin-top:12px">Not on this list because no API changes it: Terapeak (no API, no automation by house policy — the hunter still pastes the two screenshots), competitor revenue and supplier identity (eBay does not expose them), eBay-wide basket data (bundle ideas come from our own orders).</div>';
    box.innerHTML = h;
  }

  /* ============================== CRITERIA & WEIGHTS (Management) ============================== */
  function hiPaintRules(box) {
    var d = HI.data, rules = d.rules || {};
    var fields = [['price_min', 'Price min £'], ['price_max', 'Price max £'], ['sweet_lo', 'Sweet spot from £'], ['sweet_hi', 'Sweet spot to £'], ['competitors_max', 'Competitors max'], ['vel_target', 'Target pace (sold/day)'], ['min_profit', 'Min profit £ (after fees + ads)'], ['ad_cost', 'Ad cost fallback £/order'], ['seller_fb_min', 'Competitor feedback min %'], ['str_min', 'Sell-through min % (Strict)'], ['suppliers_min', 'Suppliers at 4.3+ needed'], ['fvf_default', 'eBay FVF (0.128 = 12.8%)']];
    var weights = [['demand', 'Demand'], ['margin', 'Margin'], ['competition', 'Competition'], ['price', 'Price band'], ['trend', 'Trend'], ['supplier', 'Supplier confidence'], ['risk', 'Risk']];
    var h = '<div class="hi-hint" style="margin:0 0 10px">The two presets every score is computed on. Weights are relative (they are normalised to 100); the thresholds are the gates that raise a flag. Fees follow the Brain formula: (FVF × price + £0.10/£0.30 per order + 0.35%) × 1.2 VAT.</div>';
    ['general', 'strict'].forEach(function (p) {
      var r = rules[p] || {};
      h += '<div class="hu-box" style="margin:0 0 12px"><div class="k">' + esc(r.label || p) + ' criteria' + (r.updated_at ? ' · last saved ' + esc(hiAgo(r.updated_at)) + ' by ' + esc(String(r.updated_by || '').split('@')[0]) : ' · defaults') + '</div>' +
        '<div class="hi-hint" style="margin:0 0 8px">' + esc(r.note || '') + '</div><div class="hi-rules">' +
        fields.map(function (f) { return '<div><label>' + f[1] + '</label><input class="hi-in" type="number" step="any" data-rule="' + p + '" data-k="' + f[0] + '" value="' + hiA(r[f[0]] == null ? '' : r[f[0]]) + '"></div>'; }).join('') + '</div>' +
        '<div class="k" style="margin-top:10px">Weights</div><div class="hi-rules">' + weights.map(function (w) { return '<div><label>' + w[1] + '</label><input class="hi-in" type="number" step="1" min="0" max="50" data-rule="' + p + '" data-w="' + w[0] + '" value="' + hiA(r.weights ? r.weights[w[0]] : '') + '"></div>'; }).join('') + '</div>' +
        '<div class="hi-row" style="margin-top:10px"><button class="btn-gold" data-save="' + p + '">Save ' + esc(r.label || p) + '</button><button class="minibtn" data-reset="' + p + '">Back to defaults</button></div></div>';
    });
    box.innerHTML = h;
    box.querySelectorAll('[data-save]').forEach(function (b) {
      b.onclick = function () {
        var p = b.getAttribute('data-save'), o = { weights: {} };
        box.querySelectorAll('input[data-rule="' + p + '"]').forEach(function (i) { if (i.getAttribute('data-k')) o[i.getAttribute('data-k')] = i.value; else o.weights[i.getAttribute('data-w')] = i.value; });
        b.disabled = true;
        api('hiRulesSave', { preset: p, rules: o }).then(function () { toast('Saved — every score now follows the new ' + p + ' criteria.'); HI.data = null; hiLoad(true); }).catch(function (e) { b.disabled = false; toast('Not saved: ' + e.message); });
      };
    });
    box.querySelectorAll('[data-reset]').forEach(function (b) {
      b.onclick = function () { var p = b.getAttribute('data-reset'); b.disabled = true; api('hiRulesSave', { preset: p, reset: true }).then(function () { toast('Defaults restored.'); HI.data = null; hiLoad(true); }).catch(function (e) { b.disabled = false; toast(e.message); }); };
    });
  }
})();

/* view-staffPerformance.js — 9 Dec 2026 (owner): "develop a page in the portal named Staff performance;
 * reproduce my staff evaluation workbook (ALL YEAR STAFF PERFORMANCE SHEET FOR ZAID) with all its options,
 * adopt the practical best practices, present it beautifully and modern." Weekly, and the old weekly
 * Staff reviews (1-5 stars) are merged in here.
 *
 * What it is: one evaluation per person per week, filled by Management or the Team Lead with click boxes
 * (never dropdowns — owner's rule). Every answer carries points (0-10); the week's score is the average
 * (x10 → 0-100) in three groups: Discipline · Work · Attitude & conduct. The page shows the team's week,
 * the trend over weeks, a Work-vs-conduct grid, and per person a card with the history. Staff do not see
 * their own evaluation (the same rule the workbook kept). Backend: engine staffEvalBoard / staffEvalSave;
 * the workbook's own rows are read on demand through the Apps Script `evaluations` action.
 *
 * Best practices adopted (practical for a small office team): a weekly cadence; the same rubric for
 * everyone; anchored answers instead of free marks; a number AND a trend, never one alone; a comment is
 * required whenever a concerning answer is picked (evidence before judgement); strengths and concerns are
 * named, not just a total; the evaluator is recorded. */
(function () {
  'use strict';

  var SP_ROLES = ['Management', 'Ops Head', 'Team Lead'];

  /* ---------- the rubric: Zaid's columns with their answers, points attached ---------- */
  var GROUPS = [
    { key: 'discipline', label: 'Discipline', hint: 'punctuality · breaks · absence · desk · phone', fields: [
      { key: 'punctuality', label: 'Punctuality', opts: [['On time', 10], ['Up to 15 min late', 6], ['15–30 min late', 3], ['Over 30 min late', 0]],
        extra: { key: 'late_reason', label: 'Late reason', when: function (v) { return v && v !== 'On time'; }, ph: 'why late (traffic, family, no reason given…)' } },
      { key: 'breaks', label: 'Breaks', opts: [['Within limit', 10], ['10–20 min extra', 5], ['25–40 min extra', 1]] },
      { key: 'absence', label: 'Absence', opts: [['None', 10], ['Informed leave', 7], ['Uninformed', 0]] },
      { key: 'desk_cleaning', label: 'Desk cleaning', opts: [['Yes', 10], ['No', 0]] },
      { key: 'mobile_usage_during_work', label: 'Mobile usage during work', opts: [['Rarely', 10], ['With permission', 8], ['Frequently', 3], ['Without permission', 0]] }
    ] },
    { key: 'work', label: 'Work', hint: 'tasks sheet · turnaround · pressure · ideas', fields: [
      { key: 'tasks_sheet', label: 'Tasks sheet', opts: [['Completed', 10], ['Explanation given', 6], ['Not completed', 0]] },
      { key: 'task_turnaround_time', label: 'Task turnaround time', opts: [['On time', 10], ['Late', 4], ['Concerning', 0]] },
      { key: 'work_pressure_handling', label: 'Work pressure handling', opts: [['Calm', 10], ['Confident', 10], ['Nervous', 3]] },
      { key: 'idea_generation', label: 'Idea generation', text: true, ph: 'any idea or improvement they brought this week (optional)' }
    ] },
    { key: 'attitude', label: 'Attitude & conduct', hint: 'communication · learning · criticism · ethics · teamwork', fields: [
      { key: 'verbal_non_verbal', label: 'Verbal & non-verbal', opts: [['Excellent', 10], ['Good', 8], ['Somewhat', 5], ['Little concerning', 2], ['Very concerning', 0]] },
      { key: 'willing_to_learn', label: 'Willing to learn', opts: [['Yes', 10], ['Improvises', 10], ['Follows instruction', 7], ['Somewhat', 5], ['No', 0]] },
      { key: 'reaction_to_criticism', label: 'Reaction to criticism', opts: [['Positive', 10], ['Neutral', 6], ['Debate', 3], ['Negative', 0]] },
      { key: 'office_ethics', label: 'Office ethics', opts: [['Professional', 10], ['Decent', 6], ['Non-professional', 0]] },
      { key: 'helping_teammates', label: 'Helping teammates', opts: [['Always', 10], ['Detailed', 9], ['Brief', 7], ['Only when asked', 5], ['Not needed', null]] }
    ] }
  ];
  var FIELD = {}; GROUPS.forEach(function (g) { g.fields.forEach(function (f) { f.group = g.key; FIELD[f.key] = f; }); });
  var CONCERN_AT = 3;    // an answer worth 3 points or fewer is a concern → comment required

  function pointsOf(f, v) {
    if (!f || !f.opts) { return null; }
    for (var i = 0; i < f.opts.length; i++) { if (f.opts[i][0] === v) { return f.opts[i][1]; } }
    return null;
  }
  /* 0-100 per group and overall from an answer map; null where nothing counted */
  function scoreOf(vals) {
    var g = {}, all = [], out = {};
    GROUPS.forEach(function (grp) {
      var pts = [];
      grp.fields.forEach(function (f) { var p = pointsOf(f, vals[f.key]); if (p !== null && p !== undefined) { pts.push(p); all.push(p); } });
      g[grp.key] = pts.length ? Math.round(pts.reduce(function (a, b) { return a + b; }, 0) / pts.length * 10) : null;
    });
    out.score = all.length ? Math.round(all.reduce(function (a, b) { return a + b; }, 0) / all.length * 10) : null;
    out.s_discipline = g.discipline; out.s_work = g.work; out.s_attitude = g.attitude;
    return out;
  }
  function concernsOf(vals) {
    var out = [];
    Object.keys(vals || {}).forEach(function (k) { var f = FIELD[k], p = pointsOf(f, vals[k]); if (f && p !== null && p !== undefined && p <= CONCERN_AT) { out.push({ key: k, label: f.label, value: vals[k] }); } });
    return out;
  }
  function strengthsOf(vals) {
    var out = [];
    Object.keys(vals || {}).forEach(function (k) { var f = FIELD[k], p = pointsOf(f, vals[k]); if (f && p !== null && p !== undefined && p >= 10) { out.push({ key: k, label: f.label, value: vals[k] }); } });
    return out;
  }
  function band(s) {
    if (s === null || s === undefined) { return { k: 'none', t: 'Not evaluated', c: 'var(--text-3)' }; }
    if (s >= 85) { return { k: 'ok', t: 'Excellent', c: 'var(--ok)' }; }
    if (s >= 70) { return { k: 'gold', t: 'Good', c: 'var(--gold-a)' }; }
    if (s >= 50) { return { k: 'warn', t: 'Needs attention', c: 'var(--warn)' }; }
    return { k: 'bad', t: 'Concerning', c: 'var(--bad)' };
  }
  /* the old 1-5 stars, derived so the merged history reads in one language */
  function stars(n) { n = Math.max(0, Math.min(5, Math.round(Number(n) || 0))); return '<span class="sp-star">' + '★'.repeat(n) + '<span style="opacity:.22">' + '★'.repeat(5 - n) + '</span></span>'; }
  function toStars(score) { return score === null || score === undefined ? 0 : Math.max(1, Math.min(5, Math.round(score / 20))); }

  /* ---------- weeks (Monday-start, local calendar) ---------- */
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parseYmd(s) { var p = String(s || '').split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
  function mondayOf(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); var dow = (x.getDay() + 6) % 7; x.setDate(x.getDate() - dow); return x; }
  function addDays(s, n) { var d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dLbl(s) { var d = parseYmd(s); return d.getDate() + ' ' + MON[d.getMonth()]; }
  function weekLbl(w, short) {
    var thisW = ymd(mondayOf(new Date()));
    if (w === thisW) { return 'This week'; }
    if (w === addDays(thisW, -7)) { return 'Last week'; }
    return short ? dLbl(w) : dLbl(w) + ' – ' + dLbl(addDays(w, 6));
  }
  function weekList(n) { var out = [], w = ymd(mondayOf(new Date())); for (var i = 0; i < n; i++) { out.push(addDays(w, -7 * i)); } return out; }

  /* ---------- state ---------- */
  var SP = { data: null, week: ymd(mondayOf(new Date())), open: null, mode: '', draft: null, hist: {}, charts: [] };

  function S(v) { return v === null || v === undefined ? '' : String(v); }
  function first(n) { return S(n).split(' ')[0]; }
  function mayEval() { return !!(SP.data && SP.data.may_evaluate); }
  function rowsForWeek(w) { return (SP.data && SP.data.rows || []).filter(function (r) { return r.week === w; }); }
  function rowOf(email, w) { var rs = rowsForWeek(w); for (var i = 0; i < rs.length; i++) { if (rs[i].email === email) { return rs[i]; } } return null; }
  function histOf(email) { return (SP.data && SP.data.rows || []).filter(function (r) { return r.email === email; }).sort(function (a, b) { return a.week < b.week ? 1 : -1; }); }
  function avg(list) { var xs = list.filter(function (x) { return x !== null && x !== undefined; }); return xs.length ? Math.round(xs.reduce(function (a, b) { return a + b; }, 0) / xs.length) : null; }

  /* ---------- CSS ---------- */
  VIEW_CSS.push(
    '.spf{--spf-r:14px}' +
    '.spf .sp-weeks{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:4px 0 16px}' +
    '.spf .sp-box{padding:8px 14px;border-radius:10px;border:1px solid var(--gold-line);font-weight:800;font-size:12.5px;cursor:pointer;color:var(--text-2);background:transparent;user-select:none;transition:all .15s;position:relative}' +
    '.spf .sp-box:hover{color:var(--text);border-color:var(--gold-line-hi)}' +
    '.spf .sp-box.on{color:var(--gold-ink);background:linear-gradient(135deg,var(--gold-a),var(--gold-b) 55%,var(--gold-c));border-color:transparent}' +
    '.spf .sp-box .n{display:inline-block;margin-left:7px;font-size:10.5px;padding:1px 7px;border-radius:99px;background:rgba(255,255,255,.14);color:inherit}' +
    '.spf .sp-box.dim .n{background:var(--panel-2);color:var(--text-3)}' +
    '.spf .sp-tiles{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(168px,1fr));margin-bottom:16px}' +
    '.spf .sp-tile{background:linear-gradient(180deg,var(--panel-2),var(--panel));border:1px solid var(--gold-line);border-radius:var(--spf-r);padding:14px 16px;position:relative;overflow:hidden}' +
    '.spf .sp-tile:before{content:"";position:absolute;inset:0 0 auto 0;height:3px;background:var(--tile-c,var(--gold-a));opacity:.85}' +
    '.spf .sp-tile .l{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.09em;color:var(--text-3)}' +
    '.spf .sp-tile .v{font-size:27px;font-weight:800;line-height:1.1;margin-top:7px;letter-spacing:-.01em;font-variant-numeric:tabular-nums}' +
    '.spf .sp-tile .s{font-size:11.5px;font-weight:700;color:var(--text-3);margin-top:6px;min-height:15px}' +
    '.spf .sp-grid2{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));margin-bottom:16px}' +
    '.spf .sp-card{background:var(--panel);border:1px solid var(--gold-line);border-radius:var(--spf-r);padding:14px 16px}' +
    '.spf .sp-card .hd{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}' +
    '.spf .sp-card .hd h3{font-size:14px;font-weight:800;margin:0}' +
    '.spf .sp-card .hd .hint{font-size:11.5px;color:var(--text-3);font-weight:600}' +
    '.spf .sp-chart{height:240px;width:100%}' +
    '.spf .sp-chart.tall{height:320px}' +
    /* the team board */
    '.spf .sp-tbl{width:100%;border-collapse:collapse;font-size:13px}' +
    '.spf .sp-tbl th{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);text-align:left;padding:9px 10px;border-bottom:1px solid var(--gold-line);font-weight:800;white-space:nowrap}' +
    '.spf .sp-tbl td{padding:11px 10px;border-bottom:1px solid var(--gold-line);vertical-align:middle}' +
    '.spf .sp-tbl tbody tr.sp-row{transition:background .12s;cursor:pointer}' +
    '.spf .sp-tbl tbody tr.sp-row:hover{background:var(--blue-soft)}' +
    '.spf .sp-tbl tbody tr.sp-row.open{background:rgba(233,169,60,.07)}' +
    '.spf .sp-who b{font-weight:800;font-size:13.5px}' +
    '.spf .sp-who span{display:block;font-size:11px;color:var(--text-3);font-weight:700;margin-top:2px}' +
    '.spf .sp-ring{--p:0;--c:var(--gold-a);width:52px;height:52px;border-radius:50%;background:conic-gradient(var(--c) calc(var(--p)*1%),rgba(120,132,152,.18) 0);display:grid;place-items:center;flex:none}' +
    '.spf .sp-ring>i{width:40px;height:40px;border-radius:50%;background:var(--panel);display:grid;place-items:center;font-style:normal;font-weight:800;font-size:13.5px;font-variant-numeric:tabular-nums}' +
    '.spf .sp-ring.big{width:84px;height:84px}.spf .sp-ring.big>i{width:66px;height:66px;font-size:22px}' +
    '.spf .sp-score{display:flex;align-items:center;gap:10px}' +
    '.spf .sp-band{font-size:11px;font-weight:800;padding:2px 9px;border-radius:99px;border:1px solid currentColor;white-space:nowrap}' +
    '.spf .sp-bars{display:grid;gap:5px;min-width:150px}' +
    '.spf .sp-bar{display:grid;grid-template-columns:62px 1fr 30px;gap:7px;align-items:center;font-size:10.5px;font-weight:700;color:var(--text-3)}' +
    '.spf .sp-bar .t{height:6px;border-radius:99px;background:rgba(120,132,152,.18);overflow:hidden}' +
    '.spf .sp-bar .t>i{display:block;height:100%;border-radius:99px;background:var(--c,var(--gold-a))}' +
    '.spf .sp-bar .n{text-align:right;color:var(--text-2);font-variant-numeric:tabular-nums}' +
    '.spf .sp-spark{display:block}' +
    '.spf .sp-chips{display:flex;flex-wrap:wrap;gap:5px;max-width:300px}' +
    '.spf .sp-chip{font-size:10.5px;font-weight:700;border-radius:99px;padding:2px 9px;white-space:nowrap;border:1px solid var(--gold-line);color:var(--text-2);background:var(--panel-2)}' +
    '.spf .sp-chip.bad{color:var(--bad);border-color:rgba(240,96,90,.4);background:var(--bad-soft)}' +
    '.spf .sp-chip.ok{color:var(--ok);border-color:rgba(63,207,142,.4);background:var(--ok-soft)}' +
    '.spf .sp-ctx{font-size:11.5px;font-weight:700;color:var(--text-3);line-height:1.6;white-space:nowrap}' +
    '.spf .sp-ctx b{color:var(--text-2)}.spf .sp-ctx .bad{color:var(--bad)}' +
    '.spf .sp-acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}' +
    '.spf .sp-btn{padding:7px 12px;border-radius:9px;border:1px solid var(--gold-line);font-weight:800;font-size:12px;cursor:pointer;color:var(--text-2);background:transparent;white-space:nowrap}' +
    '.spf .sp-btn:hover{color:var(--text);border-color:var(--gold-line-hi)}' +
    '.spf .sp-btn.gold{color:var(--gold-ink);background:linear-gradient(135deg,var(--gold-a),var(--gold-b) 55%,var(--gold-c));border-color:transparent}' +
    '.spf .sp-btn.on{color:var(--gold-a);border-color:var(--gold-line-hi);background:rgba(233,169,60,.12)}' +
    '.spf .sp-btn[disabled]{opacity:.5;cursor:default}' +
    /* the panel under a row */
    '.spf tr.sp-panel>td{padding:0 10px 18px;background:rgba(233,169,60,.04)}' +
    '.spf .sp-form{border:1px solid var(--gold-line-hi);border-radius:var(--spf-r);padding:16px 18px;background:var(--panel)}' +
    '.spf .sp-form .top{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-bottom:12px}' +
    '.spf .sp-form .top h4{margin:0;font-size:15px;font-weight:800}' +
    '.spf .sp-grp{border-top:1px solid rgba(120,132,152,.14);padding:12px 0 4px;margin-top:6px}' +
    '.spf .sp-grp>.gl{display:flex;align-items:baseline;gap:10px;margin-bottom:9px}' +
    '.spf .sp-grp>.gl b{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--gold-a)}' +
    '.spf .sp-grp>.gl span{font-size:11px;color:var(--text-3);font-weight:700}' +
    '.spf .sp-grp>.gl .gs{margin-left:auto;font-size:12px;font-weight:800;font-variant-numeric:tabular-nums}' +
    '.spf .sp-f{display:grid;grid-template-columns:190px 1fr;gap:10px;align-items:start;padding:7px 0}' +
    '.spf .sp-f>label{font-size:12.5px;font-weight:800;color:var(--text-2);padding-top:7px}' +
    '.spf .sp-opts{display:flex;gap:6px;flex-wrap:wrap}' +
    '.spf .sp-opt{padding:7px 12px;border-radius:9px;border:1px solid var(--gold-line);font-weight:700;font-size:12px;cursor:pointer;color:var(--text-2);background:transparent;transition:all .12s}' +
    '.spf .sp-opt:hover{border-color:var(--gold-line-hi);color:var(--text)}' +
    '.spf .sp-opt.on{color:var(--gold-ink);background:linear-gradient(135deg,var(--gold-a),var(--gold-b) 55%,var(--gold-c));border-color:transparent}' +
    '.spf .sp-opt.on.bad{background:var(--bad);color:#fff}' +
    '.spf .sp-opt.on.warn{background:var(--warn);color:#241A06}' +
    '.spf .sp-opt.on.ok{background:var(--ok);color:#06241A}' +
    '.spf .sp-in,.spf .sp-ta{width:100%;padding:9px 12px;border-radius:9px;border:1px solid var(--gold-line-hi);background:var(--panel-2);color:var(--text);font:inherit;font-weight:600}' +
    '.spf .sp-ta{min-height:72px;resize:vertical}' +
    '.spf .sp-in:focus,.spf .sp-ta:focus{outline:none;border-color:var(--blue);box-shadow:var(--glow-blue)}' +
    '.spf .sp-live{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:12px;padding-top:12px;border-top:1px solid rgba(120,132,152,.14)}' +
    '.spf .sp-live .m{font-size:12px;font-weight:700;color:var(--text-3)}' +
    '.spf .sp-live .m b{color:var(--text);font-size:13px}' +
    '.spf .sp-err{color:var(--bad);font-weight:700;font-size:12.5px;margin-left:auto}' +
    /* history */
    '.spf .sp-hist{display:grid;gap:9px}' +
    '.spf .sp-h{border:1px solid var(--gold-line);border-radius:12px;padding:11px 14px;background:var(--panel)}' +
    '.spf .sp-h .hw{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12.5px;font-weight:800}' +
    '.spf .sp-h .hb{font-size:11.5px;color:var(--text-3);font-weight:700;margin-top:5px;line-height:1.5}' +
    '.spf .sp-h .kv{display:grid;gap:4px 14px;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));margin-top:8px;font-size:12px;font-weight:600;color:var(--text-2)}' +
    '.spf .sp-h .kv b{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);font-weight:800}' +
    '.spf .sp-star{color:var(--gold-a);letter-spacing:1px}' +
    '.spf .sp-note{font-size:12px;color:var(--text-3);font-weight:600;line-height:1.55}' +
    '.spf .sp-how{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}' +
    '.spf .sp-how div{font-size:12.5px;font-weight:600;color:var(--text-2);line-height:1.5;border:1px solid var(--gold-line);border-radius:10px;padding:10px 12px}' +
    '.spf .sp-how b{display:block;color:var(--gold-a);font-weight:800;margin-bottom:3px}' +
    '@media(max-width:760px){.spf .sp-f{grid-template-columns:1fr}.spf .sp-grid2{grid-template-columns:1fr}}'
  );

  /* ---------- the view ---------- */
  VIEWS.staffPerformance = {
    label: 'Staff performance',
    order: 26.5,
    roles: SP_ROLES,
    icon: '<path d="M12 3l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L4.2 8.7l5.4-.8z"/>',
    render: function () {
      return '<div class="spf">' +
        '<div class="hgroup enter d1"><h1>Staff <span class="goldtext">performance</span></h1>' +
          '<span class="sub">weekly evaluation of every staff member — discipline, work and conduct, scored from Zaid’s rubric with click boxes</span>' +
          '<button class="minibtn" id="spRefresh" style="margin-left:auto">Refresh</button></div>' +
        '<div class="sp-weeks enter d1" id="spWeeks"></div>' +
        '<div class="sp-tiles enter d1" id="spTiles"></div>' +
        '<div class="sp-grid2 enter d2">' +
          '<div class="sp-card"><div class="hd"><h3>Team average, week by week</h3><span class="hint">0–100 · the last 12 weeks · bars = people evaluated</span></div><div class="sp-chart" id="spTrend"></div></div>' +
          '<div class="sp-card"><div class="hd"><h3>This week, person by person</h3><span class="hint" id="spWeekHint"></span></div><div class="sp-chart" id="spPeople"></div></div>' +
        '</div>' +
        '<div class="sp-card enter d2" style="margin-bottom:16px"><div class="hd"><h3>Work vs conduct</h3><span class="hint">where each person stands this week: Work across, Discipline + Attitude up · the top-right box is where everyone should be</span></div><div class="sp-chart tall" id="spGrid"></div></div>' +
        '<div class="sp-card enter d3"><div class="hd"><h3>Team board</h3><span class="hint" id="spBoardHint">press a person to evaluate or to read the history</span></div><div id="spBoard"><div class="spinner"></div></div></div>' +
        '<div class="sp-card enter d3" style="margin-top:16px"><div class="hd"><h3>How the score works</h3></div><div class="sp-how">' +
          '<div><b>Every answer is a click box with points</b>0–10 behind each option (On time 10 · Up to 15 min late 6 · Over 30 min 0). The week’s score is the average × 10, so 0–100.</div>' +
          '<div><b>Three groups</b>Discipline (punctuality, breaks, absence, desk, phone) · Work (tasks sheet, turnaround, pressure) · Attitude &amp; conduct (communication, learning, criticism, ethics, teamwork).</div>' +
          '<div><b>Bands</b>85+ Excellent · 70–84 Good · 50–69 Needs attention · under 50 Concerning. A concern = any answer worth 3 points or less; it needs a comment before saving.</div>' +
          '<div><b>One row per person per week</b>Saving the same week again replaces it. The old 1–5 star reviews and Zaid’s workbook rows sit in each person’s history.</div>' +
        '</div></div>' +
      '</div>';
    },
    init: function () {
      var rf = $('spRefresh'); if (rf) { rf.onclick = function () { spLoad(true); }; }
      var root = document.querySelector('.spf');
      if (root) {
        root.onclick = function (ev) {
          var t = ev.target, el;
          if (!t || !t.closest) { return; }
          if ((el = t.closest('[data-sp-week]'))) { SP.week = el.getAttribute('data-sp-week'); SP.open = null; paintAll(); return; }
          if ((el = t.closest('[data-sp-act]'))) { ev.stopPropagation(); act(el.getAttribute('data-sp-act'), el.getAttribute('data-sp-email'), el); return; }
          if ((el = t.closest('[data-sp-opt]'))) { pick(el.getAttribute('data-sp-f'), el.getAttribute('data-sp-opt')); return; }
          if ((el = t.closest('tr.sp-row'))) { var e = el.getAttribute('data-sp-row'); if (SP.open === e) { SP.open = null; SP.mode = ''; } else { SP.open = e; SP.mode = rowOf(e, SP.week) || !mayEval() ? 'history' : 'eval'; SP.draft = null; } paintBoard(); return; }
        };
      }
      if (!SP.resize) {
        SP.resize = true;
        window.addEventListener('resize', function () { var ec = window.echarts; if (!ec) { return; } ['spTrend', 'spPeople', 'spGrid'].forEach(function (id) { var el = $(id); var i = el && ec.getInstanceByDom(el); if (i) { i.resize(); } }); });
      }
      /* 9 Dec (owner): the Reports grid (per person · per checkpoint, one day) lives on as a click box here */
      if (typeof window.FOLDBAR === 'function') { window.FOLDBAR('spRefresh', 'spf', [['Staff performance'], ['reportsGrid', 'Reports grid · per checkpoint']]); }
      spLoad(false);
    }
  };
  if (VIEWS.reportsGrid) { VIEWS.reportsGrid.hidden = true; }

  function repOf(email, w) { var r = SP.data && SP.data.reports && SP.data.reports[email]; return (r && r[w]) || null; }
  function repLine(email, w) {
    var r = repOf(email, w); if (!r || !r.expected) { return ''; }
    var pct = Math.round(r.filed / r.expected * 100), col = pct >= 90 ? 'var(--ok)' : pct >= 70 ? 'var(--warn)' : 'var(--bad)';
    return '<span style="color:' + col + '"><b style="color:' + col + '">' + r.filed + '/' + r.expected + '</b> reports filed</span>' + (r.late ? ' · <span class="bad">' + r.late + ' late</span>' : '');
  }

  function spLoad(fresh) {
    if (!SP.data || fresh) { if ($('spBoard')) { $('spBoard').innerHTML = '<div class="spinner"></div>'; } }
    api('staffEvalBoard', { weeks: 12 }).then(function (d) {
      SP.data = d || { roster: [], rows: [], ctx: {}, legacy: [] };
      paintAll();
    }).catch(function (e) {
      if ($('spBoard')) { $('spBoard').innerHTML = '<div class="sp-note">Could not load the staff board: ' + esc((e && e.message) || 'no answer') + '</div>'; }
    });
  }

  function paintAll() { paintWeeks(); paintTiles(); paintBoard(); paintCharts(); }

  /* ---------- week boxes ---------- */
  function paintWeeks() {
    var host = $('spWeeks'); if (!host) { return; }
    var n = (SP.data && SP.data.roster || []).length;
    host.innerHTML = weekList(8).map(function (w) {
      var k = rowsForWeek(w).length;
      return '<span class="sp-box' + (w === SP.week ? ' on' : '') + (k ? '' : ' dim') + '" data-sp-week="' + esc(w) + '" title="' + esc(dLbl(w) + ' – ' + dLbl(addDays(w, 6))) + '">' + esc(weekLbl(w, true)) + '<span class="n">' + k + '/' + n + '</span></span>';
    }).join('');
    var wh = $('spWeekHint'); if (wh) { wh.textContent = dLbl(SP.week) + ' – ' + dLbl(addDays(SP.week, 6)); }
  }

  /* ---------- tiles ---------- */
  function tile(l, v, s, c) { return '<div class="sp-tile" style="--tile-c:' + (c || 'var(--gold-a)') + '"><div class="l">' + l + '</div><div class="v">' + v + '</div><div class="s">' + (s || '') + '</div></div>'; }
  function paintTiles() {
    var host = $('spTiles'); if (!host || !SP.data) { return; }
    var roster = SP.data.roster || [], rows = rowsForWeek(SP.week), prev = rowsForWeek(addDays(SP.week, -7));
    var a = avg(rows.map(function (r) { return r.score; })), pa = avg(prev.map(function (r) { return r.score; }));
    var b = band(a);
    var delta = (a !== null && pa !== null) ? (a - pa) : null;
    var top = rows.slice().sort(function (x, y) { return (y.score || 0) - (x.score || 0); })[0];
    var attn = rows.filter(function (r) { return r.score !== null && r.score < 70; }).length;
    var onTime = rows.filter(function (r) { return r.vals && r.vals.punctuality === 'On time'; }).length;
    var tasksOk = rows.filter(function (r) { return r.vals && r.vals.task_turnaround_time === 'On time'; }).length;
    var concerns = 0; rows.forEach(function (r) { concerns += concernsOf(r.vals).length; });
    var rexp = 0, rfiled = 0, rlate = 0;
    roster.forEach(function (u) { var r = repOf(u.email, SP.week); if (r) { rexp += r.expected; rfiled += r.filed; rlate += r.late; } });
    var rpct = rexp ? Math.round(rfiled / rexp * 100) : null;
    host.innerHTML =
      tile('Team score · ' + esc(weekLbl(SP.week, true)), a === null ? '<span style="color:var(--text-3);font-size:19px">not yet</span>' : a, a === null ? 'no evaluation saved for this week' : b.t + (delta === null ? '' : ' · ' + (delta >= 0 ? '+' : '') + delta + ' vs last week'), b.c) +
      tile('Evaluated', rows.length + ' <span style="font-size:15px;color:var(--text-3)">/ ' + roster.length + '</span>', rows.length < roster.length ? (roster.length - rows.length) + ' still to evaluate' : 'everyone covered ✓', rows.length < roster.length ? 'var(--warn)' : 'var(--ok)') +
      tile('Top this week', top ? esc(first(top.name)) : '—', top ? top.score + ' · ' + band(top.score).t : '', 'var(--ok)') +
      tile('Needs attention', attn, attn ? 'under 70 this week' : 'nobody under 70', attn ? 'var(--bad)' : 'var(--ok)') +
      tile('On time', rows.length ? Math.round(onTime / rows.length * 100) + '%' : '—', rows.length ? onTime + ' of ' + rows.length + ' punctual' : '', 'var(--blue)') +
      tile('Tasks on time', rows.length ? Math.round(tasksOk / rows.length * 100) + '%' : '—', rows.length ? tasksOk + ' of ' + rows.length + ' turnaround on time' : '', 'var(--blue)') +
      tile('Concerns raised', concerns, concerns ? 'answers worth 3 points or less' : 'none this week', concerns ? 'var(--warn)' : 'var(--ok)') +
      tile('Reports filed', rpct === null ? '—' : rpct + '%', rexp ? rfiled + ' of ' + rexp + ' checkpoints to date' + (rlate ? ' · ' + rlate + ' late' : '') : 'no checkpoints due this week', rpct === null ? 'var(--text-3)' : rpct >= 90 ? 'var(--ok)' : rpct >= 70 ? 'var(--warn)' : 'var(--bad)');
  }

  /* ---------- charts ---------- */
  function ensureEcharts() {
    if (window.echarts) { return Promise.resolve(window.echarts); }
    if (window.ADT_DAILY && typeof window.ADT_DAILY.ensure === 'function') { return window.ADT_DAILY.ensure(); }
    return Promise.reject(new Error('no chart library'));
  }
  function chart(id) { var el = $(id), ec = window.echarts; if (!el || !ec) { return null; } var i = ec.getInstanceByDom(el); if (!i) { i = ec.init(el, null, { renderer: 'canvas' }); } return i; }
  var AX = { axisLine: { lineStyle: { color: 'rgba(120,132,152,.35)' } }, axisLabel: { color: '#9aa4b5', fontWeight: 700, fontSize: 11 }, splitLine: { lineStyle: { color: 'rgba(120,132,152,.12)' } } };
  function bandColor(s) { var b = band(s); return b.k === 'ok' ? '#3FCF8E' : b.k === 'gold' ? '#E9A93C' : b.k === 'warn' ? '#FF9F43' : b.k === 'bad' ? '#F0605A' : '#6b7483'; }
  function paintCharts() {
    if (!SP.data) { return; }
    ensureEcharts().then(function () {
      var weeks = weekList(12).reverse();
      var avgs = weeks.map(function (w) { return avg(rowsForWeek(w).map(function (r) { return r.score; })); });
      var cnts = weeks.map(function (w) { return rowsForWeek(w).length; });
      var c1 = chart('spTrend');
      if (c1) {
        c1.setOption({
          grid: { left: 40, right: 40, top: 28, bottom: 28 },
          tooltip: { trigger: 'axis' },
          legend: { top: 0, textStyle: { color: '#9aa4b5', fontWeight: 700 }, data: ['Team score', 'Evaluated'] },
          xAxis: { type: 'category', data: weeks.map(function (w) { return dLbl(w); }), axisLine: AX.axisLine, axisLabel: AX.axisLabel },
          yAxis: [
            { type: 'value', min: 0, max: 100, axisLabel: AX.axisLabel, splitLine: AX.splitLine },
            { type: 'value', min: 0, minInterval: 1, axisLabel: AX.axisLabel, splitLine: { show: false } }
          ],
          series: [
            { name: 'Evaluated', type: 'bar', yAxisIndex: 1, data: cnts, barWidth: 14, itemStyle: { color: 'rgba(61,155,240,.28)', borderRadius: [4, 4, 0, 0] } },
            { name: 'Team score', type: 'line', data: avgs, smooth: true, connectNulls: true, symbol: 'circle', symbolSize: 9, lineStyle: { width: 3, color: '#E9A93C' },
              itemStyle: { color: function (p) { return bandColor(p.value); }, borderColor: '#0f1218', borderWidth: 2 },
              areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(233,169,60,.28)' }, { offset: 1, color: 'rgba(233,169,60,0)' }] } },
              label: { show: true, position: 'top', color: '#F6D06B', fontWeight: 800, fontSize: 11 },
              markLine: { silent: true, symbol: 'none', data: [{ yAxis: 70, lineStyle: { type: 'dashed', color: 'rgba(255,159,67,.6)' }, label: { formatter: 'Good 70', color: '#FF9F43', fontWeight: 700 } }] } }
          ]
        }, true);
      }
      var rows = rowsForWeek(SP.week).slice().sort(function (a, b) { return (b.score || 0) - (a.score || 0); });
      var c2 = chart('spPeople');
      if (c2) {
        c2.setOption({
          grid: { left: 90, right: 40, top: 10, bottom: 24 },
          tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: function (ps) { var p = ps[0]; var r = rows[p.dataIndex]; return '<b>' + esc(r.name) + '</b><br>Score ' + r.score + ' · ' + band(r.score).t + '<br>Discipline ' + S(r.s_discipline) + ' · Work ' + S(r.s_work) + ' · Attitude ' + S(r.s_attitude); } },
          xAxis: { type: 'value', min: 0, max: 100, axisLabel: AX.axisLabel, splitLine: AX.splitLine },
          yAxis: { type: 'category', inverse: true, data: rows.map(function (r) { return first(r.name); }), axisLine: AX.axisLine, axisLabel: { color: '#cfd6e2', fontWeight: 800, fontSize: 12 } },
          series: [{ type: 'bar', data: rows.map(function (r) { return { value: r.score, itemStyle: { color: bandColor(r.score), borderRadius: [0, 6, 6, 0] } }; }), barMaxWidth: 22,
            label: { show: true, position: 'right', color: '#cfd6e2', fontWeight: 800 },
            markLine: { silent: true, symbol: 'none', data: [{ xAxis: 70, lineStyle: { type: 'dashed', color: 'rgba(255,159,67,.6)' }, label: { show: false } }] } }],
          graphic: rows.length ? [] : [{ type: 'text', left: 'center', top: 'middle', style: { text: 'No evaluation saved for this week yet', fill: '#6b7483', fontWeight: 700, fontSize: 13 } }]
        }, true);
      }
      var c3 = chart('spGrid');
      if (c3) {
        var pts = rows.filter(function (r) { return r.s_work !== null && (r.s_discipline !== null || r.s_attitude !== null); }).map(function (r) {
          var conduct = avg([r.s_discipline, r.s_attitude]);
          return { name: first(r.name), value: [r.s_work, conduct, r.score], itemStyle: { color: bandColor(r.score) } };
        });
        var box = function (x0, x1, y0, y1, text, col) { return { type: 'rect', shape: { x: 0, y: 0, width: 1, height: 1 }, _cell: [x0, x1, y0, y1, text, col] }; };
        c3.setOption({
          grid: { left: 60, right: 30, top: 24, bottom: 40 },
          tooltip: { formatter: function (p) { return '<b>' + esc(p.name) + '</b><br>Work ' + p.value[0] + ' · Conduct ' + p.value[1] + '<br>Score ' + p.value[2]; } },
          xAxis: { type: 'value', min: 0, max: 100, name: 'Work →', nameLocation: 'middle', nameGap: 26, nameTextStyle: { color: '#9aa4b5', fontWeight: 800 }, axisLabel: AX.axisLabel, splitLine: { show: false } },
          yAxis: { type: 'value', min: 0, max: 100, name: 'Discipline + Attitude →', nameLocation: 'middle', nameGap: 40, nameTextStyle: { color: '#9aa4b5', fontWeight: 800 }, axisLabel: AX.axisLabel, splitLine: { show: false } },
          series: [{ type: 'scatter', data: pts, symbolSize: 26, label: { show: true, formatter: '{b}', position: 'top', color: '#eef1f6', fontWeight: 800, fontSize: 11.5 }, itemStyle: { borderColor: '#0f1218', borderWidth: 2 },
            markLine: { silent: true, symbol: 'none', lineStyle: { type: 'dashed', color: 'rgba(120,132,152,.45)' }, label: { show: false }, data: [{ xAxis: 50 }, { xAxis: 80 }, { yAxis: 50 }, { yAxis: 80 }] },
            markArea: { silent: true, data: [
              [{ xAxis: 80, yAxis: 80, itemStyle: { color: 'rgba(63,207,142,.10)' } }, { xAxis: 100, yAxis: 100 }],
              [{ xAxis: 0, yAxis: 0, itemStyle: { color: 'rgba(240,96,90,.10)' } }, { xAxis: 50, yAxis: 50 }],
              [{ xAxis: 80, yAxis: 0, itemStyle: { color: 'rgba(255,159,67,.08)' } }, { xAxis: 100, yAxis: 50 }],
              [{ xAxis: 0, yAxis: 80, itemStyle: { color: 'rgba(255,159,67,.08)' } }, { xAxis: 50, yAxis: 100 }]
            ] },
            markPoint: { silent: true, symbol: 'rect', symbolSize: [1, 1], label: { color: 'rgba(154,164,181,.9)', fontWeight: 800, fontSize: 11 }, data: [
              { coord: [90, 97], value: 'Stars' }, { coord: [25, 97], value: 'Good conduct, weak work' }, { coord: [90, 6], value: 'Strong work, weak conduct' }, { coord: [25, 6], value: 'Needs a talk' }
            ] } }],
          graphic: pts.length ? [] : [{ type: 'text', left: 'center', top: 'middle', style: { text: 'Nobody placed yet for this week', fill: '#6b7483', fontWeight: 700, fontSize: 13 } }]
        }, true);
        void box;
      }
    }).catch(function () {
      ['spTrend', 'spPeople', 'spGrid'].forEach(function (id) { var el = $(id); if (el && !el.innerHTML) { el.innerHTML = '<div class="sp-note" style="padding:20px">Charts are not available on this screen right now.</div>'; } });
    });
  }

  /* ---------- the team board ---------- */
  function spark(hist) {
    /* oldest → newest, last 10 weeks, 100 wide */
    var pts = hist.slice(0, 10).reverse().filter(function (r) { return r.score !== null; });
    if (pts.length < 2) { return '<span class="sp-note">' + (pts.length ? '1 week held' : 'no history') + '</span>'; }
    var w = 110, h = 30, step = w / (pts.length - 1);
    var d = pts.map(function (r, i) { return (i ? 'L' : 'M') + (i * step).toFixed(1) + ',' + (h - 2 - (r.score / 100) * (h - 4)).toFixed(1); }).join(' ');
    var last = pts[pts.length - 1];
    return '<svg class="sp-spark" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><path d="' + d + '" fill="none" stroke="rgba(233,169,60,.85)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<circle cx="' + ((pts.length - 1) * step).toFixed(1) + '" cy="' + (h - 2 - (last.score / 100) * (h - 4)).toFixed(1) + '" r="3" fill="' + bandColor(last.score) + '"/></svg>' +
      '<span class="sp-note" style="display:block;font-size:10.5px">' + pts.length + ' weeks</span>';
  }
  function bar(l, v, c) { return '<div class="sp-bar"><span>' + l + '</span><div class="t"><i style="width:' + (v === null || v === undefined ? 0 : v) + '%;--c:' + c + '"></i></div><span class="n">' + (v === null || v === undefined ? '—' : v) + '</span></div>'; }
  function ring(score, big) { var b = band(score); return '<div class="sp-ring' + (big ? ' big' : '') + '" style="--p:' + (score || 0) + ';--c:' + b.c + '"><i>' + (score === null || score === undefined ? '—' : score) + '</i></div>'; }

  function paintBoard() {
    var host = $('spBoard'); if (!host || !SP.data) { return; }
    var roster = (SP.data.roster || []).slice(), rows = rowsForWeek(SP.week);
    if (!roster.length) { host.innerHTML = '<div class="sp-note">No approved staff on the roster.</div>'; return; }
    roster.sort(function (a, b) {
      var ra = rowOf(a.email, SP.week), rb = rowOf(b.email, SP.week);
      if (!!ra !== !!rb) { return ra ? -1 : 1; }
      if (ra && rb && ra.score !== rb.score) { return (rb.score || 0) - (ra.score || 0); }
      return S(a.name).localeCompare(S(b.name));
    });
    var hint = $('spBoardHint'); if (hint) { hint.textContent = rows.length + ' of ' + roster.length + ' evaluated for ' + weekLbl(SP.week, false).toLowerCase() + (mayEval() ? ' · press a person to evaluate or to read the history' : ' · reading only'); }
    var h = '<div style="overflow-x:auto"><table class="sp-tbl"><thead><tr><th>Staff member</th><th>Week score</th><th>Groups</th><th>Trend</th><th>What stood out</th><th>Work context</th><th></th></tr></thead><tbody>';
    roster.forEach(function (u) {
      var r = rowOf(u.email, SP.week), hist = histOf(u.email), c = (SP.data.ctx || {})[u.email] || {};
      var b = band(r ? r.score : null), open = SP.open === u.email;
      var cons = r ? concernsOf(r.vals) : [], strs = r ? strengthsOf(r.vals) : [];
      var chips = '';
      if (r) {
        cons.slice(0, 3).forEach(function (x) { chips += '<span class="sp-chip bad" title="' + esc(x.label) + '">' + esc(x.label) + ': ' + esc(x.value) + '</span>'; });
        if (!cons.length) { strs.slice(0, 3).forEach(function (x) { chips += '<span class="sp-chip ok">' + esc(x.label) + '</span>'; }); if (strs.length > 3) { chips += '<span class="sp-chip ok">+' + (strs.length - 3) + ' more</span>'; } }
        else if (cons.length > 3) { chips += '<span class="sp-chip bad">+' + (cons.length - 3) + ' more</span>'; }
        if (r.vals && r.vals.idea_generation) { chips += '<span class="sp-chip" style="color:var(--blue-2)">💡 idea</span>'; }
      } else { chips = '<span class="sp-note">not evaluated this week</span>'; }
      h += '<tr class="sp-row' + (open ? ' open' : '') + '" data-sp-row="' + esc(u.email) + '">' +
        '<td class="sp-who"><b>' + esc(u.name) + '</b><span>' + esc(u.role) + (u.shift ? ' · ' + esc(u.shift) : '') + '</span></td>' +
        '<td><div class="sp-score">' + ring(r ? r.score : null) + '<span class="sp-band" style="color:' + b.c + '">' + b.t + '</span></div></td>' +
        '<td><div class="sp-bars">' + bar('Discipline', r ? r.s_discipline : null, 'var(--blue)') + bar('Work', r ? r.s_work : null, 'var(--gold-a)') + bar('Attitude', r ? r.s_attitude : null, 'var(--ok)') + '</div></td>' +
        '<td>' + spark(hist) + '</td>' +
        '<td><div class="sp-chips">' + chips + '</div></td>' +
        '<td class="sp-ctx"><b>' + (c.done_7d || 0) + '</b> tasks done · 7d<br>' + (c.overdue ? '<span class="bad"><b style="color:var(--bad)">' + c.overdue + '</b> overdue now</span>' : '<b>' + (c.open || 0) + '</b> open now') + (repLine(u.email, SP.week) ? '<br>' + repLine(u.email, SP.week) : '') + '</td>' +
        '<td><div class="sp-acts">' +
          (mayEval() ? '<button class="sp-btn' + (open && SP.mode === 'eval' ? ' on' : (r ? '' : ' gold')) + '" data-sp-act="eval" data-sp-email="' + esc(u.email) + '">' + (r ? 'Edit' : 'Evaluate') + '</button>' : '') +
          '<button class="sp-btn' + (open && SP.mode === 'history' ? ' on' : '') + '" data-sp-act="history" data-sp-email="' + esc(u.email) + '">History</button>' +
        '</div></td></tr>';
      if (open) { h += '<tr class="sp-panel"><td colspan="7">' + (SP.mode === 'eval' ? formHtml(u, r) : histHtml(u)) + '</td></tr>'; }
    });
    h += '</tbody></table></div>';
    host.innerHTML = h;
    if (SP.open && SP.mode === 'eval') { wireForm(); }
    if (SP.open && SP.mode === 'history') { loadLegacyHist(SP.open); }
  }

  function act(what, email, el) {
    if (what === 'eval' || what === 'history') {
      if (SP.open === email && SP.mode === what) { SP.open = null; SP.mode = ''; }
      else { SP.open = email; SP.mode = what; SP.draft = null; }
      paintBoard();
      if (SP.open) { var tr = document.querySelector('tr.sp-row[data-sp-row="' + email.replace(/"/g, '') + '"]'); if (tr && tr.scrollIntoView) { tr.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
      return;
    }
    if (what === 'cancel') { SP.open = null; SP.mode = ''; SP.draft = null; paintBoard(); return; }
    if (what === 'save') { save(email, el); return; }
    if (what === 'workbook') { loadWorkbook(email, el); return; }
  }

  /* ---------- the evaluation form ---------- */
  function draftFor(u, r) {
    if (SP.draft && SP.draft.email === u.email) { return SP.draft; }
    var d = { email: u.email, name: u.name, week: SP.week, date: '', vals: {}, comments: '' };
    var today = ymd(new Date()), wEnd = addDays(SP.week, 6);
    d.date = r && r.date ? r.date : (today >= SP.week && today <= wEnd ? today : wEnd);
    if (r) { Object.keys(r.vals || {}).forEach(function (k) { d.vals[k] = r.vals[k]; }); d.comments = r.comments || ''; }
    SP.draft = d; return d;
  }
  function optClass(f, v, on) { if (!on) { return ''; } var p = pointsOf(f, v); if (p === null || p === undefined) { return ''; } return p <= CONCERN_AT ? ' bad' : p < 7 ? ' warn' : ''; }
  function formHtml(u, r) {
    var d = draftFor(u, r), sc = scoreOf(d.vals);
    var h = '<div class="sp-form"><div class="top">' + ring(sc.score, true) +
      '<div><h4>' + esc(u.name) + ' <span style="color:var(--text-3);font-weight:700;font-size:12.5px">' + esc(u.role) + '</span></h4>' +
        '<div class="sp-note" style="margin-top:3px">' + (r ? 'Editing the saved evaluation for ' : 'New evaluation for ') + esc(weekLbl(SP.week, false).toLowerCase()) + ' (' + esc(dLbl(SP.week) + ' – ' + dLbl(addDays(SP.week, 6))) + ')' + (r && r.filled_by ? ' · last saved by ' + esc(S(r.filled_by).split('@')[0]) : '') + '</div>' +
        (function () { var c = (SP.data.ctx || {})[u.email] || {}, rl = repLine(u.email, SP.week); return '<div class="sp-ctx" style="margin-top:4px;white-space:normal">The portal says: <b>' + (c.done_7d || 0) + '</b> tasks done in 7 days · ' + (c.overdue ? '<span class="bad"><b style="color:var(--bad)">' + c.overdue + '</b> overdue</span>' : '<b>' + (c.open || 0) + '</b> open') + (rl ? ' · ' + rl : '') + '</div>'; })() + '</div>' +
      '<div style="margin-left:auto;display:flex;gap:8px;align-items:center"><label class="sp-note" style="font-weight:800">Date</label><input type="date" class="sp-in" id="spDate" value="' + esc(d.date) + '" min="' + esc(SP.week) + '" max="' + esc(addDays(SP.week, 6)) + '" style="width:auto"></div></div>';
    GROUPS.forEach(function (g) {
      var gs = sc['s_' + g.key];
      h += '<div class="sp-grp"><div class="gl"><b>' + esc(g.label) + '</b><span>' + esc(g.hint) + '</span><span class="gs" data-sp-gs="' + g.key + '" style="color:' + band(gs).c + '">' + (gs === null ? '—' : gs) + '</span></div>';
      g.fields.forEach(function (f) {
        h += '<div class="sp-f"><label>' + esc(f.label) + '</label><div>';
        if (f.text) {
          h += '<input class="sp-in" data-sp-text="' + f.key + '" value="' + esc(d.vals[f.key] || '') + '" placeholder="' + esc(f.ph || '') + '" maxlength="300">';
        } else {
          h += '<div class="sp-opts">' + f.opts.map(function (o) { var on = d.vals[f.key] === o[0]; return '<span class="sp-opt' + (on ? ' on' : '') + optClass(f, o[0], on) + '" data-sp-f="' + f.key + '" data-sp-opt="' + esc(o[0]) + '" title="' + (o[1] === null ? 'not counted' : o[1] + ' points') + '">' + esc(o[0]) + '</span>'; }).join('') + '</div>';
          if (f.extra) {
            var show = f.extra.when(d.vals[f.key]);
            h += '<div data-sp-extra="' + f.key + '" style="margin-top:7px' + (show ? '' : ';display:none') + '"><input class="sp-in" data-sp-text="' + f.extra.key + '" value="' + esc(d.vals[f.extra.key] || '') + '" placeholder="' + esc(f.extra.ph || '') + '" maxlength="300"></div>';
          }
        }
        h += '</div></div>';
      });
      h += '</div>';
    });
    var cons = concernsOf(d.vals);
    h += '<div class="sp-grp"><div class="gl"><b>Comments</b><span id="spCmtHint">' + (cons.length ? 'required — ' + cons.length + ' concern' + (cons.length > 1 ? 's' : '') + ' picked' : 'optional · what stood out, good or bad') + '</span></div>' +
      '<textarea class="sp-ta" id="spComments" placeholder="e.g. Playing PUBG during office timings; task turnaround on time." maxlength="1000">' + esc(d.comments) + '</textarea></div>';
    h += '<div class="sp-live"><span class="m">Week score <b id="spLiveScore" style="color:' + band(sc.score).c + '">' + (sc.score === null ? '—' : sc.score) + '</b> <span id="spLiveBand">' + band(sc.score).t + '</span></span>' +
      '<span class="m">Stars <span id="spLiveStars">' + stars(toStars(sc.score)) + '</span></span>' +
      '<span class="m" id="spLiveCons">' + (cons.length ? '<span style="color:var(--bad)">' + cons.length + ' concern' + (cons.length > 1 ? 's' : '') + '</span>' : 'no concerns') + '</span>' +
      '<span class="sp-err" id="spErr"></span>' +
      '<button class="sp-btn" data-sp-act="cancel" data-sp-email="' + esc(u.email) + '">Cancel</button>' +
      '<button class="sp-btn gold" data-sp-act="save" data-sp-email="' + esc(u.email) + '">' + (r ? 'Save changes' : 'Save evaluation') + '</button></div></div>';
    return h;
  }
  function wireForm() {
    var d = SP.draft; if (!d) { return; }
    var dt = $('spDate'); if (dt) { dt.onchange = function () { d.date = dt.value; }; }
    document.querySelectorAll('[data-sp-text]').forEach(function (el) { el.oninput = function () { d.vals[el.getAttribute('data-sp-text')] = el.value; }; });
    var cm = $('spComments'); if (cm) { cm.oninput = function () { d.comments = cm.value; }; }
  }
  function pick(fkey, value) {
    var d = SP.draft, f = FIELD[fkey]; if (!d || !f) { return; }
    if (d.vals[fkey] === value) { delete d.vals[fkey]; } else { d.vals[fkey] = value; }
    if (f.extra && !f.extra.when(d.vals[fkey])) { delete d.vals[f.extra.key]; }
    /* repaint just the option row + the live figures, so the typed text is never lost */
    document.querySelectorAll('[data-sp-f="' + fkey + '"]').forEach(function (el) { var on = el.getAttribute('data-sp-opt') === d.vals[fkey]; el.className = 'sp-opt' + (on ? ' on' : '') + optClass(f, el.getAttribute('data-sp-opt'), on); });
    if (f.extra) { var ex = document.querySelector('[data-sp-extra="' + fkey + '"]'); if (ex) { ex.style.display = f.extra.when(d.vals[fkey]) ? '' : 'none'; } }
    liveUpdate();
  }
  function liveUpdate() {
    var d = SP.draft; if (!d) { return; }
    var sc = scoreOf(d.vals), cons = concernsOf(d.vals);
    GROUPS.forEach(function (g) { var el = document.querySelector('[data-sp-gs="' + g.key + '"]'); var v = sc['s_' + g.key]; if (el) { el.textContent = v === null ? '—' : v; el.style.color = band(v).c; } });
    var s = $('spLiveScore'); if (s) { s.textContent = sc.score === null ? '—' : sc.score; s.style.color = band(sc.score).c; }
    var b = $('spLiveBand'); if (b) { b.textContent = band(sc.score).t; }
    var st = $('spLiveStars'); if (st) { st.innerHTML = stars(toStars(sc.score)); }
    var c = $('spLiveCons'); if (c) { c.innerHTML = cons.length ? '<span style="color:var(--bad)">' + cons.length + ' concern' + (cons.length > 1 ? 's' : '') + '</span>' : 'no concerns'; }
    var ch = $('spCmtHint'); if (ch) { ch.textContent = cons.length ? 'required — ' + cons.length + ' concern' + (cons.length > 1 ? 's' : '') + ' picked' : 'optional · what stood out, good or bad'; }
    var ring1 = document.querySelector('.sp-form .sp-ring.big'); if (ring1) { ring1.style.setProperty('--p', sc.score || 0); ring1.style.setProperty('--c', band(sc.score).c); ring1.querySelector('i').textContent = sc.score === null ? '—' : sc.score; }
  }
  function save(email, btn) {
    var d = SP.draft; if (!d || d.email !== email) { return; }
    var err = $('spErr'); if (err) { err.textContent = ''; }
    var sc = scoreOf(d.vals), cons = concernsOf(d.vals);
    if (sc.score === null) { if (err) { err.textContent = 'Pick at least one answer first.'; } return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date || '')) { if (err) { err.textContent = 'Set the date this evaluation covers.'; } return; }
    if (cons.length && !S(d.comments).trim()) { if (err) { err.textContent = 'A concern was picked — write a comment saying what happened.'; } var cm = $('spComments'); if (cm) { cm.focus(); } return; }
    btn.disabled = true; var was = btn.textContent; btn.textContent = 'Saving…';
    var vals = {}; Object.keys(d.vals).forEach(function (k) { if (S(d.vals[k]).trim()) { vals[k] = S(d.vals[k]).trim(); } });
    api('staffEvalSave', { email: d.email, week: d.week, date: d.date, vals: vals, comments: S(d.comments).trim(), score: sc.score, s_discipline: sc.s_discipline, s_work: sc.s_work, s_attitude: sc.s_attitude })
      .then(function () {
        toast('Evaluation saved for ' + first(d.name) + ' · ' + sc.score + ' · ' + band(sc.score).t);
        SP.draft = null; SP.open = email; SP.mode = 'history';
        return api('staffEvalBoard', { weeks: 12 }).then(function (dd) { SP.data = dd || SP.data; paintAll(); });
      })
      .catch(function (e) { btn.disabled = false; btn.textContent = was; if (err) { err.textContent = (e && e.message) || 'Not saved — please try again.'; } toast('Evaluation not saved'); });
  }

  /* ---------- history ---------- */
  function histHtml(u) {
    var hist = histOf(u.email), h = '<div class="sp-form" style="border-color:var(--gold-line)"><div class="top">';
    var latest = hist[0] || null;
    h += ring(latest ? latest.score : null, true) + '<div><h4>' + esc(u.name) + ' <span style="color:var(--text-3);font-weight:700;font-size:12.5px">' + esc(u.role) + '</span></h4>' +
      '<div class="sp-note" style="margin-top:3px">' + (hist.length ? hist.length + ' weekly evaluation' + (hist.length > 1 ? 's' : '') + ' held · average ' + avg(hist.map(function (r) { return r.score; })) + ' · best ' + Math.max.apply(null, hist.map(function (r) { return r.score || 0; })) : 'no weekly evaluation saved yet') + '</div></div>' +
      '<div style="margin-left:auto;display:flex;gap:8px">' + (mayEval() ? '<button class="sp-btn gold" data-sp-act="eval" data-sp-email="' + esc(u.email) + '">' + (rowOf(u.email, SP.week) ? 'Edit this week' : 'Evaluate this week') + '</button>' : '') + '<button class="sp-btn" data-sp-act="cancel" data-sp-email="' + esc(u.email) + '">Close</button></div></div>';
    h += '<div class="sp-hist">';
    hist.forEach(function (r) {
      var b = band(r.score), cons = concernsOf(r.vals), strs = strengthsOf(r.vals);
      var kv = '';
      GROUPS.forEach(function (g) { g.fields.forEach(function (f) {
        var v = S(r.vals[f.key]).trim(); if (!v) { return; }
        var p = pointsOf(f, v), col = p === null || p === undefined ? 'var(--text-2)' : p <= CONCERN_AT ? 'var(--bad)' : p >= 10 ? 'var(--ok)' : 'var(--text-2)';
        kv += '<div><b>' + esc(f.label) + '</b><span style="color:' + col + '">' + esc(v) + '</span>' + (f.extra && r.vals[f.extra.key] ? ' <span class="sp-note">— ' + esc(r.vals[f.extra.key]) + '</span>' : '') + '</div>';
      }); });
      h += '<div class="sp-h"><div class="hw"><span style="min-width:130px">' + esc(weekLbl(r.week, false)) + '</span>' +
        '<span style="color:' + b.c + '">' + (r.score === null ? '—' : r.score) + ' · ' + b.t + '</span>' + stars(toStars(r.score)) +
        '<span class="sp-note">D ' + S(r.s_discipline) + ' · W ' + S(r.s_work) + ' · A ' + S(r.s_attitude) + '</span>' +
        (repLine(u.email, r.week) ? '<span class="sp-ctx">' + repLine(u.email, r.week) + '</span>' : '') +
        (cons.length ? '<span class="sp-chip bad">' + cons.length + ' concern' + (cons.length > 1 ? 's' : '') + '</span>' : (strs.length ? '<span class="sp-chip ok">' + strs.length + ' top marks</span>' : '')) +
        (r.filled_by ? '<span class="sp-note" style="margin-left:auto">by ' + esc(S(r.filled_by).split('@')[0]) + (r.date ? ' · dated ' + esc(dLbl(r.date)) : '') + '</span>' : '') + '</div>' +
        (r.comments ? '<div class="hb"><b style="color:var(--text-2)">Comments:</b> ' + esc(r.comments) + '</div>' : '') +
        (kv ? '<div class="kv">' + kv + '</div>' : '') + '</div>';
    });
    h += '<div id="spLegacy"></div>';
    h += '<div class="sp-h" style="border-style:dashed"><div class="hw"><span>Zaid’s workbook rows (April – May 2026 and later months)</span>' +
      '<button class="sp-btn" style="margin-left:auto" data-sp-act="workbook" data-sp-email="' + esc(u.email) + '">Load from the workbook</button></div><div id="spWorkbook"></div></div>';
    h += '</div></div>';
    return h;
  }
  function loadLegacyHist(email) {
    var host = $('spLegacy'); if (!host || !SP.data) { return; }
    var rows = (SP.data.legacy || []).filter(function (r) { return r.email === email; });
    if (!rows.length) { host.innerHTML = ''; return; }
    host.innerHTML = '<div class="sp-note" style="margin:4px 0 2px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:10.5px">Earlier star reviews (the old Staff reviews page)</div>' +
      rows.slice(0, 26).map(function (r) {
        var n = {}; try { n = S(r.notes).charAt(0) === '{' ? JSON.parse(r.notes) : { bn: r.notes }; } catch (e) { n = { bn: r.notes }; }
        var chips = [].concat(n.bt || [], n.wt || []).map(function (t) { return '<span class="sp-chip">' + esc(t) + '</span>'; }).join('');
        return '<div class="sp-h"><div class="hw"><span style="min-width:130px">' + esc(r.week) + '</span><span>Behaviour ' + stars(r.behavior) + '</span><span>Working ' + stars(r.working) + '</span>' +
          (r.rated_by ? '<span class="sp-note" style="margin-left:auto">by ' + esc(S(r.rated_by).split('@')[0]) + '</span>' : '') + '</div>' +
          (chips ? '<div class="sp-chips" style="margin-top:6px">' + chips + '</div>' : '') +
          (n.bn || n.wn ? '<div class="hb">' + esc([n.bn, n.wn].filter(Boolean).join(' · ')) + '</div>' : '') + '</div>';
      }).join('');
  }
  function loadWorkbook(email, btn) {
    var host = $('spWorkbook'); if (!host) { return; }
    var u = (SP.data.roster || []).filter(function (x) { return x.email === email; })[0];
    btn.disabled = true; btn.textContent = 'Reading the workbook…';
    host.innerHTML = '<div class="spinner"></div>';
    api('evaluations', { staff: u ? u.name : '' }).then(function (d) {
      var rows = (d && d.rows) || [], cols = (d && d.columns) || [];
      if (!rows.length) { host.innerHTML = '<div class="sp-note" style="margin-top:8px">No row for ' + esc(u ? u.name : email) + ' in the workbook' + (d && d.sheet && d.sheet.reason ? ' (' + esc(d.sheet.reason) + ')' : '') + '.</div>'; btn.textContent = 'Nothing found'; return; }
      host.innerHTML = rows.slice(0, 30).map(function (r) {
        var kv = '';
        cols.forEach(function (c) { var k = c.key || c; var lbl = c.label || k; if (k === 'date' || k === 'staff_name' || k === 'filled_by') { return; } var v = S(r[k]).trim(); if (v) { kv += '<div><b>' + esc(lbl) + '</b>' + esc(v) + '</div>'; } });
        return '<div class="sp-h" style="margin-top:8px"><div class="hw"><span>' + esc(S(r.date)) + '</span><span class="sp-chip">' + esc(S(r.tab) || 'portal') + '</span>' + (r.filled_by ? '<span class="sp-note" style="margin-left:auto">by ' + esc(S(r.filled_by).split('@')[0]) + '</span>' : '') + '</div>' + (kv ? '<div class="kv">' + kv + '</div>' : '') + '</div>';
      }).join('');
      btn.textContent = rows.length + ' row' + (rows.length > 1 ? 's' : '') + ' read';
    }).catch(function (e) { host.innerHTML = '<div class="sp-note" style="margin-top:8px">' + esc((e && e.message) || 'The workbook did not answer.') + '</div>'; btn.disabled = false; btn.textContent = 'Try again'; });
  }

})();

/* view-staffPerformance.js — Staff performance, rebuilt 10 Dec 2026 on the owner's verdict of the first cut
 * ("daily as well as weekly; late arrivals, absences and sickness documents must be recorded; graphs at the
 * bottom, behind a click; use the highest standard in the market").
 *
 * The system in one line: a DAY LOG (who came, when, how late, who was absent and why, with the sick note or
 * leave letter attached) + a WEEKLY REVIEW (Zaid's rubric as click boxes, with the week's attendance and the
 * portal's own output figures beside it) + a PEOPLE file per person (score, trend, attendance record,
 * documents, warnings and praise) + RECORDS (late register, absence register, documents, warnings) + CHARTS
 * last, folded behind a click box.
 *
 * Score (0-100), the way serious small companies do it: three parts, each shown separately and combined with
 * stated weights — Rubric (manager's judgement, 50%), Attendance (from the day log, 25%), Output (from the
 * portal: tasks on time, reports filed, hunts approved — 25%). A missing part never drags the score down; the
 * weights re-balance over what is known. Every answer is a click box, never a dropdown. Staff never see their
 * own file. Backend: engine staffEvalBoard · staffEvalSave · staffDaySave · staffDocUpload · staffDocGet ·
 * staffNoteSave; the clock-ins come from the Apps Script attendanceGrid (the "Start office working" button). */
(function () {
  'use strict';

  var SP_ROLES = ['Management', 'Ops Head', 'Team Lead'];

  /* ---------- Zaid's rubric: columns → click boxes with points ---------- */
  var GROUPS = [
    { key: 'discipline', label: 'Discipline', hint: 'breaks · desk · phone · tasks sheet', fields: [
      { key: 'breaks', label: 'Breaks', opts: [['Within limit', 10], ['10–20 min extra', 5], ['25–40 min extra', 1]] },
      { key: 'desk_cleaning', label: 'Desk cleaning', opts: [['Yes', 10], ['No', 0]] },
      { key: 'mobile_usage_during_work', label: 'Mobile usage during work', opts: [['Rarely', 10], ['With permission', 8], ['Frequently', 3], ['Without permission', 0]] },
      { key: 'tasks_sheet', label: 'Tasks sheet', opts: [['Completed', 10], ['Explanation given', 6], ['Not completed', 0]] }
    ] },
    { key: 'work', label: 'Work', hint: 'turnaround · pressure · ideas', fields: [
      { key: 'task_turnaround_time', label: 'Task turnaround time', opts: [['On time', 10], ['Late', 4], ['Concerning', 0]] },
      { key: 'work_pressure_handling', label: 'Work pressure handling', opts: [['Calm', 10], ['Confident', 10], ['Nervous', 3]] },
      { key: 'work_quality', label: 'Work quality', opts: [['Excellent', 10], ['Good', 8], ['Acceptable', 5], ['Poor', 1]] },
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
  var CONCERN_AT = 3;
  var WEIGHTS = { rubric: 50, attend: 25, output: 25 };

  /* the day log vocabulary */
  var DAY_STATUS = [['present', 'Present'], ['late', 'Late'], ['half', 'Half day'], ['absent', 'Absent'], ['off', 'Off day']];
  var ABS_KIND = [['informed', 'Informed'], ['uninformed', 'Uninformed'], ['sick', 'Sick'], ['leave', 'Leave']];
  var DAY_FLAGS = [['phone', 'Phone misuse'], ['breaks', 'Breaks over'], ['desk', 'Desk untidy'], ['sheet', 'Task sheet missing'], ['conduct', 'Conduct issue'], ['praise', 'Praise']];
  var NOTE_KIND = [['note', 'Note'], ['praise', 'Praise'], ['warning', 'Warning'], ['meeting', '1-to-1']];
  var DOC_KIND = [['sick', 'Sick note'], ['leave', 'Leave letter'], ['warning', 'Warning letter'], ['other', 'Other']];

  function pointsOf(f, v) { if (!f || !f.opts) { return null; } for (var i = 0; i < f.opts.length; i++) { if (f.opts[i][0] === v) { return f.opts[i][1]; } } return null; }
  function rubricOf(vals) {
    var all = [], out = {};
    GROUPS.forEach(function (grp) {
      var pts = [];
      grp.fields.forEach(function (f) { var p = pointsOf(f, vals[f.key]); if (p !== null && p !== undefined) { pts.push(p); all.push(p); } });
      out['s_' + grp.key] = pts.length ? Math.round(pts.reduce(function (a, b) { return a + b; }, 0) / pts.length * 10) : null;
    });
    out.s_rubric = all.length ? Math.round(all.reduce(function (a, b) { return a + b; }, 0) / all.length * 10) : null;
    return out;
  }
  function concernsOf(vals) { var out = []; Object.keys(vals || {}).forEach(function (k) { var f = FIELD[k], p = pointsOf(f, vals[k]); if (f && p !== null && p !== undefined && p <= CONCERN_AT) { out.push({ key: k, label: f.label, value: vals[k] }); } }); return out; }
  function strengthsOf(vals) { var out = []; Object.keys(vals || {}).forEach(function (k) { var f = FIELD[k], p = pointsOf(f, vals[k]); if (f && p !== null && p !== undefined && p >= 10) { out.push({ key: k, label: f.label, value: vals[k] }); } }); return out; }
  function band(s) {
    if (s === null || s === undefined) { return { k: 'none', t: 'No score', c: 'var(--text-3)', hex: '#6b7483' }; }
    if (s >= 85) { return { k: 'ok', t: 'Excellent', c: 'var(--ok)', hex: '#3FCF8E' }; }
    if (s >= 70) { return { k: 'gold', t: 'Good', c: 'var(--gold-a)', hex: '#E9A93C' }; }
    if (s >= 50) { return { k: 'warn', t: 'Needs attention', c: 'var(--warn)', hex: '#FF9F43' }; }
    return { k: 'bad', t: 'Concerning', c: 'var(--bad)', hex: '#F0605A' };
  }
  function stars(n) { n = Math.max(0, Math.min(5, Math.round(Number(n) || 0))); return '<span class="sp-star">' + '★'.repeat(n) + '<span style="opacity:.22">' + '★'.repeat(5 - n) + '</span></span>'; }

  /* ---------- dates (local calendar = the office's) ---------- */
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parseYmd(s) { var p = String(s || '').split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
  function mondayOf(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); var dow = (x.getDay() + 6) % 7; x.setDate(x.getDate() - dow); return x; }
  function addDays(s, n) { var d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
  function today() { return ymd(new Date()); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function dLbl(s) { var d = parseYmd(s); return d.getDate() + ' ' + MON[d.getMonth()]; }
  function dLblFull(s) { var d = parseYmd(s); return DOW[(d.getDay() + 6) % 7] + ' ' + d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); }
  function weekOfDay(s) { return ymd(mondayOf(parseYmd(s))); }
  function weekLbl(w, short) {
    var thisW = ymd(mondayOf(new Date()));
    if (w === thisW) { return 'This week'; }
    if (w === addDays(thisW, -7)) { return 'Last week'; }
    return short ? dLbl(w) : dLbl(w) + ' – ' + dLbl(addDays(w, 6));
  }
  function weekList(n) { var out = [], w = ymd(mondayOf(new Date())); for (var i = 0; i < n; i++) { out.push(addDays(w, -7 * i)); } return out; }
  function monthList(n) { var out = [], d = new Date(); for (var i = 0; i < n; i++) { var x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(ymd(x).slice(0, 7)); } return out; }
  function monthLbl(m) { var p = m.split('-'); return MON[Number(p[1]) - 1] + ' ' + p[0]; }
  function tLbl(iso) { if (!iso) { return ''; } var d = new Date(iso); if (isNaN(d)) { return iso; } return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }

  /* ---------- state ---------- */
  var SP = { data: null, tab: 'day', day: today(), week: ymd(mondayOf(new Date())), month: today().slice(0, 7),
    person: '', open: null, draft: null, dayDraft: {}, dayClock: null, dayClockFor: '', chartsOpen: false, busy: {} };

  function S(v) { return v === null || v === undefined ? '' : String(v); }
  function first(n) { return S(n).split(' ')[0]; }
  function who(e) { return S(e).split('@')[0]; }
  function mayEval() { return !!(SP.data && SP.data.may_evaluate); }
  function roster() { return (SP.data && SP.data.roster) || []; }
  function person(email) { var r = roster(); for (var i = 0; i < r.length; i++) { if (r[i].email === email) { return r[i]; } } return null; }
  function evalsOf(email) { return ((SP.data && SP.data.rows) || []).filter(function (r) { return r.email === email; }).sort(function (a, b) { return a.week < b.week ? 1 : -1; }); }
  function evalRow(email, w) { var rs = (SP.data && SP.data.rows) || []; for (var i = 0; i < rs.length; i++) { if (rs[i].email === email && rs[i].week === w) { return rs[i]; } } return null; }
  function daysOf(email) { return ((SP.data && SP.data.days) || []).filter(function (r) { return r.email === email; }); }
  function dayRow(email, d) { var rs = (SP.data && SP.data.days) || []; for (var i = 0; i < rs.length; i++) { if (rs[i].email === email && rs[i].day === d) { return rs[i]; } } return null; }
  function weekDays(email, w) { var end = addDays(w, 6); return daysOf(email).filter(function (r) { return r.day >= w && r.day <= end; }); }
  function notesOf(email) { return ((SP.data && SP.data.notes) || []).filter(function (n) { return n.email === email; }); }
  function docsOf(email) { return ((SP.data && SP.data.docs) || []).filter(function (n) { return n.email === email; }); }
  function docById(id) { var ds = (SP.data && SP.data.docs) || []; for (var i = 0; i < ds.length; i++) { if (ds[i].doc_id === id) { return ds[i]; } } return null; }
  function avg(list) { var xs = list.filter(function (x) { return x !== null && x !== undefined && isFinite(x); }); return xs.length ? Math.round(xs.reduce(function (a, b) { return a + b; }, 0) / xs.length) : null; }
  function pct(a, b) { return b ? Math.round(a / b * 100) : null; }

  /* ---------- the three parts of the score ---------- */
  /* attendance: from the day log. present 100 · late ≤15 min 75 · ≤30 50 · over 30 25 · half day 50 · uninformed absence 0;
     informed / sick / leave absences and off days are left out (they are not a fault), and are listed beside the score. */
  function dayPoints(r) {
    if (!r) { return null; }
    if (r.status === 'present') { return 100; }
    if (r.status === 'late') { var m = r.minutes_late || 0; return m <= 15 ? 75 : m <= 30 ? 50 : 25; }
    if (r.status === 'half') { return 50; }
    if (r.status === 'absent') { return r.absence_kind === 'uninformed' || !r.absence_kind ? 0 : null; }
    return null;
  }
  function attendOf(rows) {
    var o = { logged: rows.length, present: 0, late: 0, half: 0, absent: 0, off: 0, minutes: 0, excused: 0, sick: 0, docs: 0, flags: 0, score: null }, pts = [];
    rows.forEach(function (r) {
      if (r.status === 'present') { o.present++; } else if (r.status === 'late') { o.late++; o.minutes += r.minutes_late || 0; }
      else if (r.status === 'half') { o.half++; } else if (r.status === 'absent') { o.absent++; if (r.absence_kind === 'sick') { o.sick++; } if (r.absence_kind && r.absence_kind !== 'uninformed') { o.excused++; } }
      else if (r.status === 'off') { o.off++; }
      if (r.doc_ids && r.doc_ids.length) { o.docs += r.doc_ids.length; }
      o.flags += (r.flags || []).filter(function (f) { return f !== 'praise'; }).length;
      var p = dayPoints(r); if (p !== null) { pts.push(p); }
    });
    o.score = pts.length ? Math.round(pts.reduce(function (a, b) { return a + b; }, 0) / pts.length) : null;
    return o;
  }
  /* output: what the portal itself counted that week */
  function outputOf(email, w) {
    var d = SP.data || {}, t = (d.tasks && d.tasks[email] && d.tasks[email][w]) || null, rp = (d.reports && d.reports[email] && d.reports[email][w]) || null, h = (d.hunts && d.hunts[email] && d.hunts[email][w]) || null;
    var parts = [], o = { tasks: t, reports: rp, hunts: h, score: null, lines: [] };
    if (t && t.done) { parts.push(pct(t.ontime, t.done)); o.lines.push(t.done + ' tasks done · ' + pct(t.ontime, t.done) + '% on time'); }
    if (rp && rp.expected) { parts.push(pct(rp.filed, rp.expected)); o.lines.push(rp.filed + '/' + rp.expected + ' reports filed' + (rp.late ? ' · ' + rp.late + ' late' : '')); }
    if (h && h.sent) { var dec = h.approved + h.rejected; if (dec) { parts.push(pct(h.approved, dec)); } o.lines.push(h.sent + ' hunts sent · ' + h.approved + ' approved' + (h.rejected ? ' · ' + h.rejected + ' rejected' : '')); }
    o.score = parts.length ? avg(parts) : null;
    return o;
  }
  function composite(rub, att, out) {
    var num = 0, den = 0;
    if (rub !== null && rub !== undefined) { num += rub * WEIGHTS.rubric; den += WEIGHTS.rubric; }
    if (att !== null && att !== undefined) { num += att * WEIGHTS.attend; den += WEIGHTS.attend; }
    if (out !== null && out !== undefined) { num += out * WEIGHTS.output; den += WEIGHTS.output; }
    return den ? Math.round(num / den) : null;
  }
  /* the week's full picture for one person — saved evaluation or live parts */
  function weekPicture(email, w) {
    var ev = evalRow(email, w), att = attendOf(weekDays(email, w)), out = outputOf(email, w);
    var rub = ev ? (ev.s_rubric !== null && ev.s_rubric !== undefined ? ev.s_rubric : rubricOf(ev.vals).s_rubric) : null;
    return { ev: ev, att: att, out: out, rubric: rub, score: composite(rub, att.score, out.score) };
  }

  /* ---------- CSS ---------- */
  VIEW_CSS.push(
    '.spf{--r:14px}' +
    '.spf .sp-tabs{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:2px 0 16px}' +
    '.spf .sp-box{padding:9px 16px;border-radius:11px;border:1px solid var(--gold-line);font-weight:800;font-size:12.5px;cursor:pointer;color:var(--text-2);background:transparent;user-select:none;transition:all .15s;display:inline-flex;align-items:center;gap:7px}' +
    '.spf .sp-box:hover{color:var(--text);border-color:var(--gold-line-hi)}' +
    '.spf .sp-box.on{color:var(--gold-ink);background:linear-gradient(135deg,var(--gold-a),var(--gold-b) 55%,var(--gold-c));border-color:transparent}' +
    '.spf .sp-box .n{font-size:10.5px;padding:1px 7px;border-radius:99px;background:rgba(255,255,255,.16)}' +
    '.spf .sp-box.dim .n{background:var(--panel-2);color:var(--text-3)}' +
    '.spf .sp-box.sm{padding:7px 12px;font-size:12px;border-radius:9px}' +
    '.spf .sp-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px}' +
    '.spf .sp-bar .sep{width:1px;height:22px;background:var(--gold-line);margin:0 4px}' +
    '.spf .sp-card{background:var(--panel);border:1px solid var(--gold-line);border-radius:var(--r);padding:14px 16px;margin-bottom:14px}' +
    '.spf .sp-card>.hd{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}' +
    '.spf .sp-card>.hd h3{font-size:14px;font-weight:800;margin:0}' +
    '.spf .sp-card>.hd .hint{font-size:11.5px;color:var(--text-3);font-weight:600}' +
    '.spf .sp-strip{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:14px}' +
    '.spf .sp-tile{background:linear-gradient(180deg,var(--panel-2),var(--panel));border:1px solid var(--gold-line);border-radius:var(--r);padding:12px 14px;position:relative;overflow:hidden;cursor:default}' +
    '.spf .sp-tile:before{content:"";position:absolute;inset:0 0 auto 0;height:3px;background:var(--tc,var(--gold-a));opacity:.9}' +
    '.spf .sp-tile .l{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3)}' +
    '.spf .sp-tile .v{font-size:24px;font-weight:800;line-height:1.1;margin-top:6px;font-variant-numeric:tabular-nums}' +
    '.spf .sp-tile .s{font-size:11.5px;font-weight:700;color:var(--text-3);margin-top:5px;min-height:14px}' +
    '.spf .sp-in,.spf .sp-ta{padding:8px 11px;border-radius:9px;border:1px solid var(--gold-line-hi);background:var(--panel-2);color:var(--text);font:inherit;font-weight:600;font-size:12.5px}' +
    '.spf .sp-in:focus,.spf .sp-ta:focus{outline:none;border-color:var(--blue);box-shadow:var(--glow-blue)}' +
    '.spf .sp-ta{width:100%;min-height:64px;resize:vertical}' +
    '.spf .sp-btn{padding:8px 13px;border-radius:9px;border:1px solid var(--gold-line);font-weight:800;font-size:12px;cursor:pointer;color:var(--text-2);background:transparent;white-space:nowrap}' +
    '.spf .sp-btn:hover{color:var(--text);border-color:var(--gold-line-hi)}' +
    '.spf .sp-btn.gold{color:var(--gold-ink);background:linear-gradient(135deg,var(--gold-a),var(--gold-b) 55%,var(--gold-c));border-color:transparent}' +
    '.spf .sp-btn.on{color:var(--gold-a);border-color:var(--gold-line-hi);background:rgba(233,169,60,.12)}' +
    '.spf .sp-btn[disabled]{opacity:.5;cursor:default}' +
    '.spf .sp-opts{display:flex;gap:6px;flex-wrap:wrap}' +
    '.spf .sp-opt{padding:6px 11px;border-radius:9px;border:1px solid var(--gold-line);font-weight:700;font-size:12px;cursor:pointer;color:var(--text-2);background:transparent;transition:all .12s;white-space:nowrap;user-select:none}' +
    '.spf .sp-opt:hover{border-color:var(--gold-line-hi);color:var(--text)}' +
    '.spf .sp-opt.on{color:var(--gold-ink);background:linear-gradient(135deg,var(--gold-a),var(--gold-b) 55%,var(--gold-c));border-color:transparent}' +
    '.spf .sp-opt.on.bad{background:var(--bad);color:#fff}.spf .sp-opt.on.warn{background:var(--warn);color:#241A06}.spf .sp-opt.on.ok{background:var(--ok);color:#06241A}.spf .sp-opt.on.blue{background:var(--blue);color:#fff}' +
    '.spf .sp-chip{font-size:10.5px;font-weight:700;border-radius:99px;padding:2px 9px;white-space:nowrap;border:1px solid var(--gold-line);color:var(--text-2);background:var(--panel-2);display:inline-block}' +
    '.spf .sp-chip.bad{color:var(--bad);border-color:rgba(240,96,90,.4);background:var(--bad-soft)}' +
    '.spf .sp-chip.ok{color:var(--ok);border-color:rgba(63,207,142,.4);background:var(--ok-soft)}' +
    '.spf .sp-chip.warn{color:var(--warn);border-color:rgba(255,159,67,.4);background:var(--warn-soft)}' +
    '.spf .sp-chip.blue{color:var(--blue-2);border-color:rgba(61,155,240,.4);background:var(--blue-soft)}' +
    '.spf .sp-chip.doc{cursor:pointer}.spf .sp-chip.doc:hover{color:var(--text)}' +
    '.spf .sp-note{font-size:12px;color:var(--text-3);font-weight:600;line-height:1.55}' +
    '.spf .sp-ring{--p:0;--c:var(--gold-a);width:54px;height:54px;border-radius:50%;background:conic-gradient(var(--c) calc(var(--p)*1%),rgba(120,132,152,.18) 0);display:grid;place-items:center;flex:none}' +
    '.spf .sp-ring>i{width:42px;height:42px;border-radius:50%;background:var(--panel);display:grid;place-items:center;font-style:normal;font-weight:800;font-size:14px;font-variant-numeric:tabular-nums}' +
    '.spf .sp-ring.big{width:92px;height:92px}.spf .sp-ring.big>i{width:72px;height:72px;font-size:25px}' +
    '.spf .sp-band{font-size:11px;font-weight:800;padding:2px 9px;border-radius:99px;border:1px solid currentColor;white-space:nowrap}' +
    '.spf .sp-parts{display:grid;gap:5px;min-width:170px}' +
    '.spf .sp-part{display:grid;grid-template-columns:74px 1fr 34px;gap:7px;align-items:center;font-size:10.5px;font-weight:700;color:var(--text-3)}' +
    '.spf .sp-part .t{height:6px;border-radius:99px;background:rgba(120,132,152,.18);overflow:hidden}' +
    '.spf .sp-part .t>i{display:block;height:100%;border-radius:99px;background:var(--c,var(--gold-a))}' +
    '.spf .sp-part .n{text-align:right;color:var(--text-2);font-variant-numeric:tabular-nums}' +
    /* the day log table */
    '.spf .sp-tbl{width:100%;border-collapse:collapse;font-size:13px}' +
    '.spf .sp-tbl th{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);text-align:left;padding:9px 10px;border-bottom:1px solid var(--gold-line);font-weight:800;white-space:nowrap}' +
    '.spf .sp-tbl td{padding:10px 10px;border-bottom:1px solid var(--gold-line);vertical-align:top}' +
    '.spf .sp-tbl tbody tr:last-child td{border-bottom:0}' +
    '.spf .sp-tbl tr.dirty td:first-child{box-shadow:inset 3px 0 0 var(--warn)}' +
    '.spf .sp-tbl tr.saved td:first-child{box-shadow:inset 3px 0 0 var(--ok)}' +
    '.spf .sp-who b{font-weight:800;font-size:13.5px;display:block}' +
    '.spf .sp-who span{font-size:11px;color:var(--text-3);font-weight:700}' +
    '.spf .sp-sub{margin-top:7px;display:flex;gap:6px;flex-wrap:wrap;align-items:center}' +
    '.spf .sp-time{width:92px}.spf .sp-min{width:76px}' +
    '.spf .sp-row-note{width:100%;margin-top:7px}' +
    '.spf .sp-state{font-size:11px;font-weight:700;color:var(--text-3);white-space:nowrap}' +
    '.spf .sp-state.ok{color:var(--ok)}.spf .sp-state.warn{color:var(--warn)}' +
    /* week strip */
    '.spf .sp-wk{display:inline-grid;grid-template-columns:repeat(7,18px);gap:3px;vertical-align:middle}' +
    '.spf .sp-wk i{display:block;height:18px;border-radius:4px;background:rgba(120,132,152,.16);font-style:normal;font-size:8.5px;font-weight:800;color:#fff;text-align:center;line-height:18px}' +
    '.spf .sp-wk i.present{background:#3FCF8E;color:#06241A}.spf .sp-wk i.late{background:#FF9F43;color:#241A06}.spf .sp-wk i.half{background:#E9A93C;color:#241A06}.spf .sp-wk i.absent{background:#F0605A}.spf .sp-wk i.excused{background:#3D9BF0}.spf .sp-wk i.off{background:rgba(120,132,152,.3)}' +
    /* person rows in weekly / people */
    '.spf .sp-person{border:1px solid var(--gold-line);border-radius:var(--r);padding:13px 15px;margin-bottom:10px;background:var(--panel)}' +
    '.spf .sp-person.open{border-color:var(--gold-line-hi);box-shadow:var(--glow-gold)}' +
    '.spf .sp-phead{display:flex;gap:14px;align-items:center;flex-wrap:wrap;cursor:pointer}' +
    '.spf .sp-phead .ctx{font-size:11.5px;font-weight:700;color:var(--text-3);line-height:1.6}' +
    '.spf .sp-phead .ctx b{color:var(--text-2)}' +
    '.spf .sp-chips{display:flex;flex-wrap:wrap;gap:5px}' +
    '.spf .sp-pbody{margin-top:14px;padding-top:14px;border-top:1px solid rgba(120,132,152,.14)}' +
    '.spf .sp-grp{border-top:1px solid rgba(120,132,152,.14);padding:12px 0 4px;margin-top:6px}' +
    '.spf .sp-grp>.gl{display:flex;align-items:baseline;gap:10px;margin-bottom:9px}' +
    '.spf .sp-grp>.gl b{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--gold-a)}' +
    '.spf .sp-grp>.gl span{font-size:11px;color:var(--text-3);font-weight:700}' +
    '.spf .sp-grp>.gl .gs{margin-left:auto;font-size:12px;font-weight:800;font-variant-numeric:tabular-nums}' +
    '.spf .sp-f{display:grid;grid-template-columns:200px 1fr;gap:10px;align-items:start;padding:6px 0}' +
    '.spf .sp-f>label{font-size:12.5px;font-weight:800;color:var(--text-2);padding-top:6px}' +
    '.spf .sp-live{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:12px;padding-top:12px;border-top:1px solid rgba(120,132,152,.14)}' +
    '.spf .sp-live .m{font-size:12px;font-weight:700;color:var(--text-3)}.spf .sp-live .m b{color:var(--text);font-size:13px}' +
    '.spf .sp-err{color:var(--bad);font-weight:700;font-size:12.5px;margin-left:auto}' +
    '.spf .sp-kv{display:grid;gap:4px 14px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin-top:8px;font-size:12px;font-weight:600;color:var(--text-2)}' +
    '.spf .sp-kv b{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);font-weight:800}' +
    '.spf .sp-star{color:var(--gold-a);letter-spacing:1px}' +
    /* people */
    '.spf .sp-people{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}' +
    '.spf .sp-pchip{display:inline-flex;align-items:center;gap:8px;padding:7px 12px 7px 8px;border-radius:99px;border:1px solid var(--gold-line);cursor:pointer;font-weight:800;font-size:12.5px;color:var(--text-2);background:var(--panel)}' +
    '.spf .sp-pchip:hover{border-color:var(--gold-line-hi);color:var(--text)}' +
    '.spf .sp-pchip.on{border-color:var(--gold-a);color:var(--text);background:rgba(233,169,60,.1)}' +
    '.spf .sp-pchip i{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:800;color:#0f1218;background:var(--c,#6b7483)}' +
    '.spf .sp-prof{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(330px,1fr))}' +
    '.spf .sp-prof .wide{grid-column:1/-1}' +
    '.spf .sp-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;max-width:360px}' +
    '.spf .sp-cal i{display:block;height:30px;border-radius:7px;background:rgba(120,132,152,.14);font-style:normal;font-size:10.5px;font-weight:800;color:var(--text-3);text-align:center;line-height:30px;cursor:default}' +
    '.spf .sp-cal i.h{height:auto;line-height:1;background:none;font-size:9.5px;letter-spacing:.06em}' +
    '.spf .sp-cal i.present{background:#3FCF8E;color:#06241A}.spf .sp-cal i.late{background:#FF9F43;color:#241A06}.spf .sp-cal i.half{background:#E9A93C;color:#241A06}.spf .sp-cal i.absent{background:#F0605A;color:#fff}.spf .sp-cal i.excused{background:#3D9BF0;color:#fff}.spf .sp-cal i.off{background:rgba(120,132,152,.3)}.spf .sp-cal i.future{opacity:.35}' +
    '.spf .sp-tl{display:grid;gap:8px}' +
    '.spf .sp-tli{display:grid;grid-template-columns:84px 1fr;gap:10px;align-items:start;font-size:12.5px;font-weight:600;color:var(--text-2);border-left:2px solid var(--gold-line);padding:2px 0 2px 10px}' +
    '.spf .sp-tli .d{font-size:11px;font-weight:800;color:var(--text-3);padding-top:2px}' +
    '.spf .sp-tli.warning{border-left-color:var(--bad)}.spf .sp-tli.praise{border-left-color:var(--ok)}.spf .sp-tli.meeting{border-left-color:var(--blue)}' +
    '.spf .sp-spark{display:block}' +
    '.spf .sp-legend{display:flex;gap:12px;flex-wrap:wrap;font-size:11px;font-weight:700;color:var(--text-3)}' +
    '.spf .sp-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:middle}' +
    '.spf .sp-chart{height:300px;width:100%}' +
    '.spf .sp-how{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}' +
    '.spf .sp-how div{font-size:12.5px;font-weight:600;color:var(--text-2);line-height:1.5;border:1px solid var(--gold-line);border-radius:10px;padding:10px 12px}' +
    '.spf .sp-how b{display:block;color:var(--gold-a);font-weight:800;margin-bottom:3px}' +
    '@media(max-width:760px){.spf .sp-f{grid-template-columns:1fr}}'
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
          '<span class="sub">the day log, the weekly review, every person’s file and the records — late arrivals, absences and documents included</span>' +
          '<button class="minibtn" id="spRefresh" style="margin-left:auto">Refresh</button></div>' +
        '<div class="sp-tabs enter d1" id="spTabs"></div>' +
        '<div id="spBody"><div class="spinner"></div></div>' +
      '</div>';
    },
    init: function () {
      var rf = $('spRefresh'); if (rf) { rf.onclick = function () { spLoad(true); }; }
      var root = document.querySelector('.spf');
      if (root) {
        root.onclick = function (ev) {
          var t = ev.target, el;
          if (!t || !t.closest) { return; }
          if ((el = t.closest('[data-sp-tab]'))) { SP.tab = el.getAttribute('data-sp-tab'); SP.open = null; paintAll(); return; }
          if ((el = t.closest('[data-sp-day]'))) { setDay(el.getAttribute('data-sp-day')); return; }
          if ((el = t.closest('[data-sp-week]'))) { SP.week = el.getAttribute('data-sp-week'); SP.open = null; SP.draft = null; paintBody(); return; }
          if ((el = t.closest('[data-sp-month]'))) { SP.month = el.getAttribute('data-sp-month'); paintBody(); return; }
          if ((el = t.closest('[data-sp-person]'))) { SP.person = el.getAttribute('data-sp-person'); SP.open = null; paintBody(); return; }
          if ((el = t.closest('[data-sp-act]'))) { ev.stopPropagation(); act(el.getAttribute('data-sp-act'), el.getAttribute('data-sp-email') || '', el); return; }
          if ((el = t.closest('[data-sp-dopt]'))) { dayPick(el.getAttribute('data-sp-email'), el.getAttribute('data-sp-dkey'), el.getAttribute('data-sp-dopt')); return; }
          if ((el = t.closest('[data-sp-opt]'))) { pick(el.getAttribute('data-sp-f'), el.getAttribute('data-sp-opt')); return; }
          if ((el = t.closest('[data-sp-doc]'))) { openDoc(el.getAttribute('data-sp-doc')); return; }
          if ((el = t.closest('.sp-phead'))) { var e = el.getAttribute('data-sp-head'); if (e) { if (SP.open === e) { SP.open = null; } else { SP.open = e; SP.draft = null; } paintBody(); } return; }
        };
        root.onchange = function (ev) {
          var t = ev.target; if (!t || !t.getAttribute) { return; }
          if (t.getAttribute('data-sp-file')) { fileChosen(t); }
        };
      }
      if (!SP.resize) { SP.resize = true; window.addEventListener('resize', function () { var ec = window.echarts; if (!ec) { return; } ['spChartA', 'spChartB', 'spChartC'].forEach(function (id) { var el = $(id); var i = el && ec.getInstanceByDom(el); if (i) { i.resize(); } }); }); }
      if (typeof window.FOLDBAR === 'function') { window.FOLDBAR('spRefresh', 'spf', [['Staff performance'], ['reportsGrid', 'Reports grid · per checkpoint']]); }
      spLoad(false);
    }
  };
  if (VIEWS.reportsGrid) { VIEWS.reportsGrid.hidden = true; }

  function spLoad(fresh) {
    if (fresh) { SP.dayClock = null; SP.dayClockFor = ''; }
    api('staffEvalBoard', { weeks: 16 }).then(function (d) {
      SP.data = d || { roster: [], rows: [], days: [], notes: [], docs: [] };
      SP.dayDraft = {};
      paintAll();
    }).catch(function (e) {
      if ($('spBody')) { $('spBody').innerHTML = '<div class="sp-note">Could not load the staff board: ' + esc((e && e.message) || 'no answer') + '</div>'; }
    });
  }
  function paintAll() { paintTabs(); paintBody(); }
  function paintTabs() {
    var host = $('spTabs'); if (!host || !SP.data) { return; }
    var tabs = [['day', 'Daily log'], ['week', 'Weekly review'], ['people', 'People'], ['records', 'Records'], ['charts', 'Charts']];
    var n = roster().length, dlog = daysOf('').length;
    host.innerHTML = tabs.map(function (t) {
      var extra = '';
      if (t[0] === 'day') { var k = roster().filter(function (u) { return !!dayRow(u.email, SP.day); }).length; extra = '<span class="n">' + k + '/' + n + '</span>'; }
      if (t[0] === 'week') { var k2 = roster().filter(function (u) { return !!evalRow(u.email, SP.week); }).length; extra = '<span class="n">' + k2 + '/' + n + '</span>'; }
      return '<span class="sp-box' + (SP.tab === t[0] ? ' on' : ' dim') + '" data-sp-tab="' + t[0] + '">' + t[1] + extra + '</span>';
    }).join('');
    void dlog;
  }
  function paintBody() {
    var host = $('spBody'); if (!host || !SP.data) { return; }
    paintTabs();
    if (SP.tab === 'day') { host.innerHTML = dayTabHtml(); wireDayTab(); }
    else if (SP.tab === 'week') { host.innerHTML = weekTabHtml(); if (SP.open && SP.draft) { wireForm(); } }
    else if (SP.tab === 'people') { host.innerHTML = peopleTabHtml(); wirePeople(); }
    else if (SP.tab === 'records') { host.innerHTML = recordsTabHtml(); }
    else if (SP.tab === 'charts') { host.innerHTML = chartsTabHtml(); if (SP.chartsOpen) { drawCharts(); } }
    host.insertAdjacentHTML('beforeend', howHtml());
  }

  /* ---------- shared bits ---------- */
  function ring(score, big) { var b = band(score); return '<div class="sp-ring' + (big ? ' big' : '') + '" style="--p:' + (score || 0) + ';--c:' + b.c + '"><i>' + (score === null || score === undefined ? '—' : score) + '</i></div>'; }
  function tile(l, v, s, c) { return '<div class="sp-tile" style="--tc:' + (c || 'var(--gold-a)') + '"><div class="l">' + l + '</div><div class="v">' + v + '</div><div class="s">' + (s || '') + '</div></div>'; }
  function part(l, v, c) { return '<div class="sp-part"><span>' + l + '</span><div class="t"><i style="width:' + (v === null || v === undefined ? 0 : v) + '%;--c:' + c + '"></i></div><span class="n">' + (v === null || v === undefined ? '—' : v) + '</span></div>'; }
  function partsHtml(p) { return '<div class="sp-parts">' + part('Rubric', p.rubric, 'var(--gold-a)') + part('Attendance', p.att.score, 'var(--ok)') + part('Output', p.out.score, 'var(--blue)') + '</div>'; }
  function dayClass(r) { if (!r) { return ''; } if (r.status === 'absent') { return r.absence_kind && r.absence_kind !== 'uninformed' ? 'excused' : 'absent'; } return r.status; }
  function dayShort(r) { if (!r) { return ''; } return { present: 'P', late: 'L', half: 'H', absent: r.absence_kind === 'sick' ? 'S' : r.absence_kind === 'leave' ? 'Lv' : r.absence_kind === 'informed' ? 'I' : 'A', off: '·' }[r.status] || ''; }
  function dayTitle(r) { if (!r) { return 'not logged'; } var t = { present: 'Present', late: 'Late ' + (r.minutes_late || 0) + ' min', half: 'Half day', absent: 'Absent' + (r.absence_kind ? ' · ' + r.absence_kind : ''), off: 'Off day' }[r.status] || r.status; if (r.late_reason) { t += ' — ' + r.late_reason; } if (r.doc_ids && r.doc_ids.length) { t += ' · document attached'; } return t; }
  function weekStrip(email, w) {
    var h = '<span class="sp-wk">';
    for (var i = 0; i < 7; i++) { var d = addDays(w, i), r = dayRow(email, d); h += '<i class="' + dayClass(r) + (d > today() ? ' future' : '') + '" title="' + esc(dLblFull(d) + ' · ' + dayTitle(r)) + '">' + (r ? dayShort(r) : DOW[i].charAt(0)) + '</i>'; }
    return h + '</span>';
  }
  function docChip(id) { var d = docById(id); if (!d) { return '<span class="sp-chip doc" data-sp-doc="' + esc(id) + '">document</span>'; } return '<span class="sp-chip doc blue" data-sp-doc="' + esc(id) + '" title="' + esc(d.name + ' · ' + Math.round(d.size / 1024) + ' KB · ' + tLbl(d.at)) + '">📎 ' + esc(kindLbl(DOC_KIND, d.kind)) + '</span>'; }
  function kindLbl(list, k) { for (var i = 0; i < list.length; i++) { if (list[i][0] === k) { return list[i][1]; } } return k || ''; }
  function spark(hist, key) {
    var pts = hist.slice(0, 12).reverse().map(function (r) { return r[key]; }).filter(function (v) { return v !== null && v !== undefined; });
    if (pts.length < 2) { return '<span class="sp-note">' + (pts.length ? '1 week held' : 'no trend yet') + '</span>'; }
    var w = 120, h = 32, step = w / (pts.length - 1);
    var d = pts.map(function (v, i) { return (i ? 'L' : 'M') + (i * step).toFixed(1) + ',' + (h - 2 - (v / 100) * (h - 4)).toFixed(1); }).join(' ');
    var last = pts[pts.length - 1];
    return '<svg class="sp-spark" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><path d="' + d + '" fill="none" stroke="rgba(233,169,60,.85)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="' + ((pts.length - 1) * step).toFixed(1) + '" cy="' + (h - 2 - (last / 100) * (h - 4)).toFixed(1) + '" r="3" fill="' + band(last).hex + '"/></svg><span class="sp-note" style="display:block;font-size:10.5px">' + pts.length + ' weeks</span>';
  }
  function howHtml() {
    return '<div class="sp-card" style="margin-top:4px"><div class="hd"><h3>How the score is built</h3><span class="hint">three parts, shown separately, combined with stated weights</span></div><div class="sp-how">' +
      '<div><b>Rubric · 50%</b>Zaid’s columns as click boxes, each answer carrying 0–10 points; the manager’s judgement of the week. A concern (3 points or less) needs a comment.</div>' +
      '<div><b>Attendance · 25%</b>From the day log: present 100 · late up to 15 min 75 · up to 30 min 50 · over 30 min 25 · half day 50 · uninformed absence 0. Informed, sick (with document) and leave days are not a fault — they are listed, not scored.</div>' +
      '<div><b>Output · 25%</b>What the portal counted itself that week: tasks done on time, 4-hourly reports filed, hunts approved (hunters). Nothing typed by hand.</div>' +
      '<div><b>Bands</b>85+ Excellent · 70–84 Good · 50–69 Needs attention · under 50 Concerning. A missing part never drags the score down: the weights re-balance over what is known.</div>' +
    '</div></div>';
  }

  /* ====================================================================== DAILY LOG */
  function setDay(d) { if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { return; } SP.day = d; SP.dayDraft = {}; paintBody(); }
  function dayTabHtml() {
    var d = SP.day, rs = roster(), logged = rs.filter(function (u) { return !!dayRow(u.email, d); });
    var att = attendOf(rs.map(function (u) { return dayRow(u.email, d); }).filter(Boolean));
    var h = '<div class="sp-bar">' +
      '<span class="sp-box sm" data-sp-day="' + addDays(d, -1) + '">‹ ' + esc(dLbl(addDays(d, -1))) + '</span>' +
      '<input type="date" class="sp-in" id="spDayPick" value="' + esc(d) + '" max="' + esc(today()) + '" style="font-weight:800">' +
      '<span class="sp-box sm" data-sp-day="' + addDays(d, 1) + '"' + (d >= today() ? ' style="opacity:.4;pointer-events:none"' : '') + '>' + esc(dLbl(addDays(d, 1))) + ' ›</span>' +
      (d !== today() ? '<span class="sp-box sm" data-sp-day="' + today() + '">Today</span>' : '') +
      '<span class="sep"></span>' +
      '<span class="sp-note"><b style="color:var(--text)">' + esc(dLblFull(d)) + '</b> · ' + logged.length + ' of ' + rs.length + ' logged</span>' +
      (mayEval() ? '<button class="sp-btn" data-sp-act="clock" style="margin-left:auto">Pull clock-ins</button><button class="sp-btn gold" data-sp-act="saveday">Save the day</button>' : '') +
    '</div>';
    h += '<div class="sp-strip">' +
      tile('Present', att.present, 'on time', 'var(--ok)') +
      tile('Late', att.late, att.late ? att.minutes + ' min in all' : 'nobody late', att.late ? 'var(--warn)' : 'var(--ok)') +
      tile('Absent', att.absent, att.absent ? (att.excused + ' excused · ' + (att.absent - att.excused) + ' uninformed') : 'nobody absent', att.absent - att.excused ? 'var(--bad)' : 'var(--ok)') +
      tile('Sick notes', att.docs, att.docs ? 'documents attached' : 'none attached', 'var(--blue)') +
      tile('Conduct marks', att.flags, att.flags ? 'phone · breaks · desk · sheet · conduct' : 'none today', att.flags ? 'var(--warn)' : 'var(--ok)') +
      tile('Not logged', rs.length - logged.length, rs.length - logged.length ? 'press Pull clock-ins, then Save' : 'everyone logged ✓', rs.length - logged.length ? 'var(--text-3)' : 'var(--ok)') +
    '</div>';
    h += '<div class="sp-card"><div class="hd"><h3>The day, person by person</h3><span class="hint" id="spClockHint">' + (SP.dayClockFor === d && SP.dayClock ? 'clock-ins pulled from the office clock · edit anything, then Save the day' : 'status · arrival · reason · documents · conduct marks · note') + '</span></div>' +
      '<div style="overflow-x:auto"><table class="sp-tbl"><thead><tr><th>Staff member</th><th>Status</th><th>Arrival &amp; reason</th><th>Conduct marks</th><th>Note</th><th></th></tr></thead><tbody>';
    rs.forEach(function (u) { h += dayRowHtml(u); });
    h += '</tbody></table></div>' + (mayEval() ? '<div style="display:flex;justify-content:flex-end;margin-top:12px"><button class="sp-btn gold" data-sp-act="saveday">Save the day</button></div>' : '') + '</div>';
    return h;
  }
  function dayDraftOf(u) {
    var d = SP.dayDraft[u.email];
    if (d) { return d; }
    var r = dayRow(u.email, SP.day);
    d = r ? { email: u.email, day: SP.day, status: r.status, arrival: r.arrival, minutes_late: r.minutes_late, late_reason: r.late_reason, absence_kind: r.absence_kind, flags: (r.flags || []).slice(), note: r.note, doc_ids: (r.doc_ids || []).slice(), saved: true, source: r.source }
          : { email: u.email, day: SP.day, status: '', arrival: '', minutes_late: 0, late_reason: '', absence_kind: '', flags: [], note: '', doc_ids: [], saved: false, dirty: false };
    SP.dayDraft[u.email] = d; return d;
  }
  function dayRowHtml(u) {
    var d = dayDraftOf(u), r = dayRow(u.email, SP.day), ro = !mayEval();
    var cls = d.dirty ? 'dirty' : (d.saved ? 'saved' : '');
    var h = '<tr class="' + cls + '" data-sp-drow="' + esc(u.email) + '"><td class="sp-who"><b>' + esc(u.name) + '</b><span>' + esc(u.role) + (u.shift ? ' · ' + esc(u.shift) : '') + '</span>' +
      (r ? '<div class="sp-state ok" style="margin-top:5px">saved by ' + esc(who(r.filled_by)) + ' · ' + esc(tLbl(r.filled_at)) + (r.source === 'clock' ? ' · from the clock' : '') + '</div>' : '<div class="sp-state" style="margin-top:5px">not logged</div>') + '</td>';
    h += '<td><div class="sp-opts">' + DAY_STATUS.map(function (o) { var on = d.status === o[0]; var cc = o[0] === 'present' ? ' ok' : o[0] === 'late' || o[0] === 'half' ? ' warn' : o[0] === 'absent' ? ' bad' : ''; return '<span class="sp-opt' + (on ? ' on' + cc : '') + '" data-sp-email="' + esc(u.email) + '" data-sp-dkey="status" data-sp-dopt="' + o[0] + '">' + o[1] + '</span>'; }).join('') + '</div></td>';
    h += '<td>';
    if (d.status === 'present' || d.status === 'late' || d.status === 'half') {
      h += '<div class="sp-sub"><span class="sp-note">Arrived</span><input type="time" class="sp-in sp-time" data-sp-dtext="arrival" data-sp-email="' + esc(u.email) + '" value="' + esc(d.arrival) + '"' + (ro ? ' disabled' : '') + '>' +
        (d.status === 'late' ? '<span class="sp-note">late by</span><input type="number" min="0" max="720" class="sp-in sp-min" data-sp-dtext="minutes_late" data-sp-email="' + esc(u.email) + '" value="' + esc(d.minutes_late || '') + '" placeholder="min"' + (ro ? ' disabled' : '') + '><span class="sp-note">min</span>' : '') + '</div>';
      if (d.status === 'late' || d.status === 'half') { h += '<div class="sp-sub"><input class="sp-in" style="width:100%" data-sp-dtext="late_reason" data-sp-email="' + esc(u.email) + '" value="' + esc(d.late_reason) + '" placeholder="' + (d.status === 'half' ? 'why a half day' : 'late reason — traffic, family, no reason given…') + '" maxlength="300"' + (ro ? ' disabled' : '') + '></div>'; }
    }
    if (d.status === 'absent' || d.status === 'half') {
      h += '<div class="sp-sub">' + ABS_KIND.map(function (o) { var on = d.absence_kind === o[0]; var cc = o[0] === 'uninformed' ? ' bad' : o[0] === 'sick' ? ' blue' : ' ok'; return '<span class="sp-opt' + (on ? ' on' + cc : '') + '" data-sp-email="' + esc(u.email) + '" data-sp-dkey="absence_kind" data-sp-dopt="' + o[0] + '">' + o[1] + '</span>'; }).join('') + '</div>';
      if (d.status === 'absent') { h += '<div class="sp-sub"><input class="sp-in" style="width:100%" data-sp-dtext="late_reason" data-sp-email="' + esc(u.email) + '" value="' + esc(d.late_reason) + '" placeholder="reason given (optional)" maxlength="300"' + (ro ? ' disabled' : '') + '></div>'; }
    }
    if (d.status && d.status !== 'off') {
      h += '<div class="sp-sub">' + (d.doc_ids || []).map(docChip).join('') +
        (ro ? '' : '<label class="sp-btn" style="padding:5px 10px;font-size:11.5px">📎 Attach document<input type="file" accept="image/*,application/pdf" data-sp-file="' + esc(u.email) + '" style="display:none"></label>') +
        (SP.busy['doc:' + u.email] ? '<span class="sp-note">uploading…</span>' : '') + '</div>';
    }
    h += '</td>';
    h += '<td><div class="sp-opts">' + DAY_FLAGS.map(function (o) { var on = d.flags.indexOf(o[0]) >= 0; return '<span class="sp-opt' + (on ? ' on' + (o[0] === 'praise' ? ' ok' : ' warn') : '') + '" data-sp-email="' + esc(u.email) + '" data-sp-dkey="flag" data-sp-dopt="' + o[0] + '">' + o[1] + '</span>'; }).join('') + '</div></td>';
    h += '<td style="min-width:200px"><input class="sp-in sp-row-note" style="margin-top:0" data-sp-dtext="note" data-sp-email="' + esc(u.email) + '" value="' + esc(d.note) + '" placeholder="anything worth remembering today" maxlength="600"' + (ro ? ' disabled' : '') + '></td>';
    h += '<td>' + (ro ? '' : '<button class="sp-btn' + (d.dirty ? ' gold' : '') + '" data-sp-act="saverow" data-sp-email="' + esc(u.email) + '">' + (d.dirty ? 'Save' : (d.saved ? 'Saved ✓' : 'Save')) + '</button>') + '</td></tr>';
    return h;
  }
  function wireDayTab() {
    var dp = $('spDayPick'); if (dp) { dp.onchange = function () { setDay(dp.value); }; }
    document.querySelectorAll('[data-sp-dtext]').forEach(function (el) {
      el.oninput = function () { var d = SP.dayDraft[el.getAttribute('data-sp-email')]; if (!d) { return; } var k = el.getAttribute('data-sp-dtext'); d[k] = k === 'minutes_late' ? Math.max(0, Number(el.value) || 0) : el.value; markDirty(d); };
    });
    if (mayEval() && SP.dayClockFor !== SP.day && !SP.dayClock && roster().some(function (u) { return !dayRow(u.email, SP.day); })) { pullClock(true); }
  }
  function markDirty(d) {
    if (d.dirty) { return; }
    d.dirty = true;
    var tr = document.querySelector('tr[data-sp-drow="' + d.email.replace(/"/g, '') + '"]');
    if (tr) { tr.className = 'dirty'; var b = tr.querySelector('[data-sp-act="saverow"]'); if (b) { b.textContent = 'Save'; b.classList.add('gold'); } }
  }
  function repaintDayRow(email) {
    var u = person(email), tr = document.querySelector('tr[data-sp-drow="' + email.replace(/"/g, '') + '"]');
    if (!u || !tr) { return; }
    var tmp = document.createElement('tbody'); tmp.innerHTML = dayRowHtml(u);
    tr.parentNode.replaceChild(tmp.firstChild, tr);
    document.querySelectorAll('tr[data-sp-drow="' + email.replace(/"/g, '') + '"] [data-sp-dtext]').forEach(function (el) {
      el.oninput = function () { var d = SP.dayDraft[email]; if (!d) { return; } var k = el.getAttribute('data-sp-dtext'); d[k] = k === 'minutes_late' ? Math.max(0, Number(el.value) || 0) : el.value; markDirty(d); };
    });
  }
  function dayPick(email, key, value) {
    if (!mayEval()) { return; }
    var u = person(email); if (!u) { return; }
    var d = dayDraftOf(u);
    if (key === 'status') { if (d.status === value) { return; } d.status = value; if (value !== 'late') { d.minutes_late = 0; } if (value !== 'absent' && value !== 'half') { d.absence_kind = ''; } if (value === 'off') { d.arrival = ''; d.late_reason = ''; } }
    else if (key === 'absence_kind') { d.absence_kind = d.absence_kind === value ? '' : value; }
    else if (key === 'flag') { var i = d.flags.indexOf(value); if (i >= 0) { d.flags.splice(i, 1); } else { d.flags.push(value); } }
    d.dirty = true;
    repaintDayRow(email);
  }
  /* the office clock: attendanceGrid is the Apps Script read behind the Management home's Attendance card */
  function pullClock(quiet) {
    if (!quiet) { toast('Reading the office clock…'); }
    var hint = $('spClockHint'); if (hint) { hint.textContent = 'reading the office clock for ' + dLbl(SP.day) + '…'; }
    var day = SP.day;
    api('attendanceGrid', { date: day, days: 1 }).then(function (g) {
      if (SP.day !== day) { return; }
      SP.dayClock = g || {}; SP.dayClockFor = day;
      var n = 0;
      ((g && g.rows) || []).forEach(function (row) {
        var u = person(String(row.email || '').toLowerCase()); if (!u) { return; }
        var d = dayDraftOf(u); if (d.saved || d.dirty) { return; }
        var st = String(row.status || ''), ci = String(row.clock_in || ''), m = /(\d{1,2}):(\d{2})/.exec(ci);
        var lateM = /(\d+)\s*m/.exec(String(row.late_flag || ''));
        if (st === 'off' || row.working_day === false) { d.status = 'off'; }
        else if (st === 'absent') { d.status = 'absent'; }
        else if (st === 'present' || st === 'working' || st === 'not concluded') { d.status = row.late_flag ? 'late' : 'present'; if (m) { d.arrival = String(m[1]).padStart(2, '0') + ':' + m[2]; } if (lateM) { d.minutes_late = Number(lateM[1]); } }
        else { return; }
        d.source = 'clock'; d.dirty = true; n++;
      });
      if (hint) { hint.textContent = n ? n + ' row' + (n > 1 ? 's' : '') + ' pre-filled from the office clock — check them, add reasons and documents, then Save the day' : 'the office clock had nothing new for this day'; }
      roster().forEach(function (u) { repaintDayRow(u.email); });
    }).catch(function (e) { if (hint) { hint.textContent = 'the office clock did not answer (' + ((e && e.message) || 'no answer') + ') — fill the day by hand'; } });
  }
  function dayPayload(d) { return { email: d.email, day: d.day, status: d.status, arrival: d.arrival, minutes_late: d.minutes_late, late_reason: d.late_reason, absence_kind: d.absence_kind, flags: d.flags, note: d.note, doc_ids: d.doc_ids, source: d.source || 'manual' }; }
  function saveDay(emails, btn) {
    var rows = [];
    emails.forEach(function (e) { var d = SP.dayDraft[e]; if (d && d.status && (d.dirty || !d.saved)) { rows.push(dayPayload(d)); } });
    if (!rows.length) { toast('Nothing to save — set a status first'); return; }
    if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
    api('staffDaySave', { rows: rows }).then(function (r) {
      toast('Day log saved · ' + (r && r.saved) + ' row' + (r && r.saved > 1 ? 's' : ''));
      return api('staffEvalBoard', { weeks: 16 }).then(function (dd) { SP.data = dd || SP.data; SP.dayDraft = {}; paintBody(); });
    }).catch(function (e) { if (btn) { btn.disabled = false; btn.textContent = 'Save'; } toast('Not saved: ' + ((e && e.message) || 'no answer')); });
  }
  /* documents: pictures shrunk to 1400 px JPEG, PDFs as they are (under ~650 KB) */
  function readFile(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onerror = function () { rej(new Error('could not read ' + file.name)); };
      fr.onload = function () {
        if (!/^image\//.test(file.type)) { if (String(fr.result).length > 900000) { rej(new Error('the PDF is over 650 KB — scan it smaller')); } else { res(fr.result); } return; }
        var img = new Image();
        img.onerror = function () { rej(new Error(file.name + ' is not a picture')); };
        img.onload = function () {
          var k = Math.min(1, 1400 / Math.max(img.width, img.height));
          var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          var q = 0.82, out = c.toDataURL('image/jpeg', q);
          while (out.length > 880000 && q > 0.4) { q -= 0.12; out = c.toDataURL('image/jpeg', q); }
          res(out);
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function fileChosen(input) {
    var email = input.getAttribute('data-sp-file'), file = input.files && input.files[0]; if (!file || !email) { return; }
    var kindAttr = input.getAttribute('data-sp-dockind') || '';
    var u = person(email); if (!u) { return; }
    var d = SP.tab === 'day' ? dayDraftOf(u) : null;
    var kind = kindAttr || (d && d.absence_kind === 'sick' ? 'sick' : d && d.absence_kind === 'leave' ? 'leave' : d && d.status === 'absent' ? 'sick' : 'other');
    var day = SP.tab === 'day' ? SP.day : (SP.noteDay || today());
    SP.busy['doc:' + email] = true; if (SP.tab === 'day') { repaintDayRow(email); } else { toast('Uploading ' + file.name + '…'); }
    readFile(file).then(function (data) { return api('staffDocUpload', { email: email, day: day, kind: kind, name: file.name, data: data }); })
      .then(function (r) {
        delete SP.busy['doc:' + email];
        SP.data.docs = SP.data.docs || []; SP.data.docs.unshift({ doc_id: r.doc_id, email: email, day: day, kind: kind, name: r.name, mime: r.mime, size: r.size, by: r.by, at: r.at });
        if (d) { d.doc_ids.push(r.doc_id); d.dirty = true; repaintDayRow(email); saveDay([email], null); }
        else { SP.noteDoc = r.doc_id; var lab = $('spNoteDoc'); if (lab) { lab.innerHTML = docChip(r.doc_id); } toast('Document attached'); }
      })
      .catch(function (e) { delete SP.busy['doc:' + email]; if (d) { repaintDayRow(email); } toast('Not attached: ' + ((e && e.message) || 'no answer')); });
  }
  function openDoc(id) {
    toast('Opening the document…');
    api('staffDocGet', { doc_id: id }).then(function (r) {
      var m = /^data:([^;]+);base64,(.*)$/.exec(String(r.data || '')); if (!m) { throw new Error('bad document'); }
      var bin = atob(m[2]), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) { arr[i] = bin.charCodeAt(i); }
      var url = URL.createObjectURL(new Blob([arr], { type: m[1] }));
      var w = window.open(url, '_blank'); if (!w) { var a = document.createElement('a'); a.href = url; a.download = r.name || 'document'; a.click(); }
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    }).catch(function (e) { toast('Could not open: ' + ((e && e.message) || 'no answer')); });
  }

  /* ====================================================================== WEEKLY REVIEW */
  function weekTabHtml() {
    var w = SP.week, rs = roster();
    var pics = rs.map(function (u) { return { u: u, p: weekPicture(u.email, w) }; });
    var done = pics.filter(function (x) { return !!x.p.ev; }).length;
    var scores = pics.map(function (x) { return x.p.score; }), teamAvg = avg(scores);
    var prev = avg(rs.map(function (u) { return weekPicture(u.email, addDays(w, -7)).score; }));
    var late = 0, absent = 0, concerns = 0, flags = 0;
    pics.forEach(function (x) { late += x.p.att.late; absent += x.p.att.absent - x.p.att.excused; flags += x.p.att.flags; if (x.p.ev) { concerns += concernsOf(x.p.ev.vals).length; } });
    var h = '<div class="sp-bar">' + weekList(8).map(function (wk) { var k = rs.filter(function (u) { return !!evalRow(u.email, wk); }).length; return '<span class="sp-box sm' + (wk === w ? ' on' : ' dim') + '" data-sp-week="' + wk + '" title="' + esc(dLbl(wk) + ' – ' + dLbl(addDays(wk, 6))) + '">' + esc(weekLbl(wk, true)) + '<span class="n">' + k + '/' + rs.length + '</span></span>'; }).join('') + '</div>';
    h += '<div class="sp-strip">' +
      tile('Team score · ' + esc(weekLbl(w, true).toLowerCase()), teamAvg === null ? '<span style="color:var(--text-3);font-size:18px">not yet</span>' : teamAvg, teamAvg === null ? 'nothing scored for this week' : band(teamAvg).t + (prev !== null ? ' · ' + (teamAvg - prev >= 0 ? '+' : '') + (teamAvg - prev) + ' vs last week' : ''), band(teamAvg).c) +
      tile('Reviewed', done + ' <span style="font-size:14px;color:var(--text-3)">/ ' + rs.length + '</span>', done < rs.length ? (rs.length - done) + ' still to review' : 'everyone reviewed ✓', done < rs.length ? 'var(--warn)' : 'var(--ok)') +
      tile('Late days', late, late ? 'this week, from the day log' : 'nobody late', late ? 'var(--warn)' : 'var(--ok)') +
      tile('Uninformed absences', absent, absent ? 'this week' : 'none', absent ? 'var(--bad)' : 'var(--ok)') +
      tile('Conduct marks', flags, flags ? 'from the day log' : 'none', flags ? 'var(--warn)' : 'var(--ok)') +
      tile('Concerns', concerns, concerns ? 'rubric answers worth 3 or less' : 'none picked', concerns ? 'var(--warn)' : 'var(--ok)') +
    '</div>';
    pics.sort(function (a, b) { if (!!a.p.ev !== !!b.p.ev) { return a.p.ev ? 1 : -1; } return (b.p.score || 0) - (a.p.score || 0); });
    h += '<div class="sp-card"><div class="hd"><h3>' + esc(weekLbl(w, false)) + '</h3><span class="hint">press a person: the week’s attendance and output are already there, the rubric is yours to fill</span></div>';
    pics.forEach(function (x) { h += personWeekHtml(x.u, x.p); });
    h += '</div>';
    return h;
  }
  function personWeekHtml(u, p) {
    var open = SP.open === u.email, b = band(p.score);
    var chips = '';
    if (p.att.late) { chips += '<span class="sp-chip warn">' + p.att.late + ' late · ' + p.att.minutes + ' min</span>'; }
    if (p.att.absent) { chips += '<span class="sp-chip ' + (p.att.absent - p.att.excused ? 'bad' : 'blue') + '">' + p.att.absent + ' absent' + (p.att.sick ? ' · ' + p.att.sick + ' sick' : '') + (p.att.docs ? ' · 📎' + p.att.docs : '') + '</span>'; }
    if (p.att.flags) { chips += '<span class="sp-chip warn">' + p.att.flags + ' conduct mark' + (p.att.flags > 1 ? 's' : '') + '</span>'; }
    if (p.ev) { concernsOf(p.ev.vals).slice(0, 2).forEach(function (c) { chips += '<span class="sp-chip bad">' + esc(c.label) + ': ' + esc(c.value) + '</span>'; }); if (!concernsOf(p.ev.vals).length) { strengthsOf(p.ev.vals).slice(0, 2).forEach(function (c) { chips += '<span class="sp-chip ok">' + esc(c.label) + '</span>'; }); } }
    if (!chips) { chips = '<span class="sp-note">' + (p.att.logged ? 'clean week so far' : 'no day logged this week') + '</span>'; }
    var h = '<div class="sp-person' + (open ? ' open' : '') + '"><div class="sp-phead" data-sp-head="' + esc(u.email) + '">' + ring(p.score) +
      '<div style="min-width:150px"><b style="font-size:14px">' + esc(u.name) + '</b><div class="sp-note">' + esc(u.role) + '</div><span class="sp-band" style="color:' + b.c + ';margin-top:4px;display:inline-block">' + b.t + '</span></div>' +
      partsHtml(p) +
      '<div>' + weekStrip(u.email, SP.week) + '<div class="sp-note" style="font-size:10.5px;margin-top:3px">' + p.att.present + ' on time · ' + p.att.late + ' late · ' + p.att.absent + ' absent</div></div>' +
      '<div class="ctx">' + (p.out.lines.length ? p.out.lines.map(esc).join('<br>') : '<span class="sp-note">no output counted this week</span>') + '</div>' +
      '<div class="sp-chips" style="max-width:260px">' + chips + '</div>' +
      '<div style="margin-left:auto;display:flex;gap:6px">' + (mayEval() ? '<button class="sp-btn' + (p.ev ? '' : ' gold') + '" data-sp-act="eval" data-sp-email="' + esc(u.email) + '">' + (p.ev ? 'Edit review' : 'Review') + '</button>' : '') + '<button class="sp-btn" data-sp-act="file" data-sp-email="' + esc(u.email) + '">Open file</button></div>' +
    '</div>';
    if (open) { h += '<div class="sp-pbody">' + (mayEval() ? formHtml(u, p) : savedReviewHtml(p.ev)) + '</div>'; }
    return h + '</div>';
  }
  function savedReviewHtml(ev) {
    if (!ev) { return '<div class="sp-note">No review saved for this week.</div>'; }
    var kv = '';
    GROUPS.forEach(function (g) { g.fields.forEach(function (f) { var v = S(ev.vals[f.key]).trim(); if (!v) { return; } var p = pointsOf(f, v), col = p === null || p === undefined ? 'var(--text-2)' : p <= CONCERN_AT ? 'var(--bad)' : p >= 10 ? 'var(--ok)' : 'var(--text-2)'; kv += '<div><b>' + esc(f.label) + '</b><span style="color:' + col + '">' + esc(v) + '</span></div>'; }); });
    return (ev.comments ? '<div class="sp-note"><b style="color:var(--text-2)">Comments:</b> ' + esc(ev.comments) + '</div>' : '') + '<div class="sp-kv">' + kv + '</div><div class="sp-note" style="margin-top:8px">by ' + esc(who(ev.filled_by)) + ' · ' + esc(tLbl(ev.filled_at)) + '</div>';
  }
  function draftFor(u, p) {
    if (SP.draft && SP.draft.email === u.email && SP.draft.week === SP.week) { return SP.draft; }
    var r = p.ev, d = { email: u.email, name: u.name, week: SP.week, date: '', vals: {}, comments: '' };
    var wEnd = addDays(SP.week, 6);
    d.date = r && r.date ? r.date : (today() >= SP.week && today() <= wEnd ? today() : wEnd);
    if (r) { Object.keys(r.vals || {}).forEach(function (k) { d.vals[k] = r.vals[k]; }); d.comments = r.comments || ''; }
    SP.draft = d; return d;
  }
  function optClass(f, v, on) { if (!on) { return ''; } var p = pointsOf(f, v); if (p === null || p === undefined) { return ''; } return p <= CONCERN_AT ? ' bad' : p < 7 ? ' warn' : ''; }
  function formHtml(u, p) {
    var d = draftFor(u, p), sc = rubricOf(d.vals), total = composite(sc.s_rubric, p.att.score, p.out.score);
    var h = '<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-bottom:6px">' + ring(total, true) +
      '<div><b style="font-size:15px">' + (p.ev ? 'Editing the review' : 'New review') + ' · ' + esc(weekLbl(SP.week, false)) + '</b>' +
        '<div class="sp-note" style="margin-top:3px">Attendance ' + (p.att.score === null ? '— (no day logged)' : p.att.score) + ' · Output ' + (p.out.score === null ? '— (nothing counted)' : p.out.score) + ' · Rubric <span id="spLiveRub">' + (sc.s_rubric === null ? '—' : sc.s_rubric) + '</span> → week score <b id="spLiveScore" style="color:' + band(total).c + '">' + (total === null ? '—' : total) + '</b> <span id="spLiveBand">' + band(total).t + '</span></div>' +
        (p.ev && p.ev.filled_by ? '<div class="sp-note">last saved by ' + esc(who(p.ev.filled_by)) + ' · ' + esc(tLbl(p.ev.filled_at)) + '</div>' : '') + '</div>' +
      '<div style="margin-left:auto;display:flex;gap:8px;align-items:center"><label class="sp-note" style="font-weight:800">Dated</label><input type="date" class="sp-in" id="spDate" value="' + esc(d.date) + '" min="' + esc(SP.week) + '" max="' + esc(addDays(SP.week, 6)) + '"></div></div>';
    /* the day log's own verdicts for the week sit above the rubric so the manager judges with the facts in view */
    var wk = weekDays(u.email, SP.week);
    if (wk.length) {
      h += '<div class="sp-note" style="margin:6px 0 2px"><b style="color:var(--text-2)">The week from the day log:</b> ' + wk.sort(function (a, b) { return a.day < b.day ? -1 : 1; }).map(function (r) { return esc(DOW[(parseYmd(r.day).getDay() + 6) % 7]) + ' ' + esc(dayTitle(r)) + (r.doc_ids && r.doc_ids.length ? ' ' + r.doc_ids.map(docChip).join('') : ''); }).join(' · ') + '</div>';
    }
    GROUPS.forEach(function (g) {
      var gs = sc['s_' + g.key];
      h += '<div class="sp-grp"><div class="gl"><b>' + esc(g.label) + '</b><span>' + esc(g.hint) + '</span><span class="gs" data-sp-gs="' + g.key + '" style="color:' + band(gs).c + '">' + (gs === null ? '—' : gs) + '</span></div>';
      g.fields.forEach(function (f) {
        h += '<div class="sp-f"><label>' + esc(f.label) + '</label><div>';
        if (f.text) { h += '<input class="sp-in" style="width:100%" data-sp-text="' + f.key + '" value="' + esc(d.vals[f.key] || '') + '" placeholder="' + esc(f.ph || '') + '" maxlength="300">'; }
        else { h += '<div class="sp-opts">' + f.opts.map(function (o) { var on = d.vals[f.key] === o[0]; return '<span class="sp-opt' + (on ? ' on' : '') + optClass(f, o[0], on) + '" data-sp-f="' + f.key + '" data-sp-opt="' + esc(o[0]) + '" title="' + (o[1] === null ? 'not counted' : o[1] + ' points') + '">' + esc(o[0]) + '</span>'; }).join('') + '</div>'; }
        h += '</div></div>';
      });
      h += '</div>';
    });
    var cons = concernsOf(d.vals);
    h += '<div class="sp-grp"><div class="gl"><b>Comments</b><span id="spCmtHint">' + (cons.length ? 'required — ' + cons.length + ' concern' + (cons.length > 1 ? 's' : '') + ' picked' : 'optional · what stood out, good or bad') + '</span></div>' +
      '<textarea class="sp-ta" id="spComments" placeholder="e.g. Playing PUBG during office timings; task turnaround on time." maxlength="1000">' + esc(d.comments) + '</textarea></div>';
    h += '<div class="sp-live"><span class="m">Stars <span id="spLiveStars">' + stars(total === null ? 0 : Math.max(1, Math.min(5, Math.round(total / 20)))) + '</span></span>' +
      '<span class="m" id="spLiveCons">' + (cons.length ? '<span style="color:var(--bad)">' + cons.length + ' concern' + (cons.length > 1 ? 's' : '') + '</span>' : 'no concerns') + '</span>' +
      '<span class="sp-err" id="spErr"></span>' +
      '<button class="sp-btn" data-sp-act="cancel" data-sp-email="' + esc(u.email) + '">Cancel</button>' +
      '<button class="sp-btn gold" data-sp-act="save" data-sp-email="' + esc(u.email) + '">' + (p.ev ? 'Save changes' : 'Save review') + '</button></div>';
    return h;
  }
  function wireForm() {
    var d = SP.draft; if (!d) { return; }
    var dt = $('spDate'); if (dt) { dt.onchange = function () { d.date = dt.value; }; }
    document.querySelectorAll('[data-sp-text]').forEach(function (el) { el.oninput = function () { d.vals[el.getAttribute('data-sp-text')] = el.value; }; });
    var cm = $('spComments'); if (cm) { cm.oninput = function () { d.comments = cm.value; }; }
  }
  function pick(fkey, value) {
    var d = SP.draft, f = FIELD[fkey]; if (!d || !f || !mayEval()) { return; }
    if (d.vals[fkey] === value) { delete d.vals[fkey]; } else { d.vals[fkey] = value; }
    document.querySelectorAll('[data-sp-f="' + fkey + '"]').forEach(function (el) { var on = el.getAttribute('data-sp-opt') === d.vals[fkey]; el.className = 'sp-opt' + (on ? ' on' : '') + optClass(f, el.getAttribute('data-sp-opt'), on); });
    liveUpdate();
  }
  function liveUpdate() {
    var d = SP.draft; if (!d) { return; }
    var p = weekPicture(d.email, d.week), sc = rubricOf(d.vals), cons = concernsOf(d.vals), total = composite(sc.s_rubric, p.att.score, p.out.score);
    GROUPS.forEach(function (g) { var el = document.querySelector('[data-sp-gs="' + g.key + '"]'); var v = sc['s_' + g.key]; if (el) { el.textContent = v === null ? '—' : v; el.style.color = band(v).c; } });
    var e1 = $('spLiveRub'); if (e1) { e1.textContent = sc.s_rubric === null ? '—' : sc.s_rubric; }
    var s = $('spLiveScore'); if (s) { s.textContent = total === null ? '—' : total; s.style.color = band(total).c; }
    var b = $('spLiveBand'); if (b) { b.textContent = band(total).t; }
    var st = $('spLiveStars'); if (st) { st.innerHTML = stars(total === null ? 0 : Math.max(1, Math.min(5, Math.round(total / 20)))); }
    var c = $('spLiveCons'); if (c) { c.innerHTML = cons.length ? '<span style="color:var(--bad)">' + cons.length + ' concern' + (cons.length > 1 ? 's' : '') + '</span>' : 'no concerns'; }
    var ch = $('spCmtHint'); if (ch) { ch.textContent = cons.length ? 'required — ' + cons.length + ' concern' + (cons.length > 1 ? 's' : '') + ' picked' : 'optional · what stood out, good or bad'; }
    var r1 = document.querySelector('.sp-pbody .sp-ring.big'); if (r1) { r1.style.setProperty('--p', total || 0); r1.style.setProperty('--c', band(total).c); r1.querySelector('i').textContent = total === null ? '—' : total; }
  }
  function saveReview(email, btn) {
    var d = SP.draft; if (!d || d.email !== email) { return; }
    var err = $('spErr'); if (err) { err.textContent = ''; }
    var p = weekPicture(email, d.week), sc = rubricOf(d.vals), cons = concernsOf(d.vals), total = composite(sc.s_rubric, p.att.score, p.out.score);
    if (sc.s_rubric === null) { if (err) { err.textContent = 'Pick at least one rubric answer first.'; } return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date || '')) { if (err) { err.textContent = 'Set the date.'; } return; }
    if (cons.length && !S(d.comments).trim()) { if (err) { err.textContent = 'A concern was picked — write what happened in Comments.'; } var cm = $('spComments'); if (cm) { cm.focus(); } return; }
    btn.disabled = true; var was = btn.textContent; btn.textContent = 'Saving…';
    var vals = {}; Object.keys(d.vals).forEach(function (k) { if (S(d.vals[k]).trim()) { vals[k] = S(d.vals[k]).trim(); } });
    api('staffEvalSave', { email: d.email, week: d.week, date: d.date, vals: vals, comments: S(d.comments).trim(), score: total, s_discipline: sc.s_discipline, s_work: sc.s_work, s_attitude: sc.s_attitude, s_rubric: sc.s_rubric, s_attend: p.att.score, s_output: p.out.score })
      .then(function () {
        toast('Review saved · ' + first(d.name) + ' · ' + total + ' · ' + band(total).t);
        SP.draft = null; SP.open = null;
        return api('staffEvalBoard', { weeks: 16 }).then(function (dd) { SP.data = dd || SP.data; paintBody(); });
      })
      .catch(function (e) { btn.disabled = false; btn.textContent = was; if (err) { err.textContent = (e && e.message) || 'Not saved — please try again.'; } toast('Review not saved'); });
  }

  /* ====================================================================== PEOPLE */
  function peopleTabHtml() {
    var rs = roster(); if (!rs.length) { return '<div class="sp-note">No approved staff on the roster.</div>'; }
    if (!SP.person || !person(SP.person)) { SP.person = rs[0].email; }
    var h = '<div class="sp-people">' + rs.map(function (u) { var p = latestScore(u.email); return '<span class="sp-pchip' + (SP.person === u.email ? ' on' : '') + '" data-sp-person="' + esc(u.email) + '"><i style="--c:' + band(p).hex + '">' + (p === null ? '—' : p) + '</i>' + esc(u.name) + '</span>'; }).join('') + '</div>';
    h += profileHtml(person(SP.person));
    return h;
  }
  function latestScore(email) { var ev = evalsOf(email); for (var i = 0; i < ev.length; i++) { if (ev[i].score !== null && ev[i].score !== undefined) { return ev[i].score; } } return null; }
  function profileHtml(u) {
    var evs = evalsOf(u.email), m = SP.month, days = daysOf(u.email), mdays = days.filter(function (r) { return r.day.slice(0, 7) === m; });
    var att = attendOf(mdays), last12 = attendOf(days.filter(function (r) { return r.day >= addDays(today(), -84); }));
    var scoreNow = latestScore(u.email), avg12 = avg(evs.slice(0, 12).map(function (r) { return r.score; }));
    var thisW = weekPicture(u.email, ymd(mondayOf(new Date())));
    var notes = notesOf(u.email), docs = docsOf(u.email), warn = notes.filter(function (n) { return n.kind === 'warning'; }).length, praise = notes.filter(function (n) { return n.kind === 'praise'; }).length;
    var h = '<div class="sp-card"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">' + ring(scoreNow, true) +
      '<div><b style="font-size:18px">' + esc(u.name) + '</b><div class="sp-note">' + esc(u.role) + (u.shift ? ' · ' + esc(u.shift) : '') + ' · ' + esc(u.email) + '</div>' +
        '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap"><span class="sp-band" style="color:' + band(scoreNow).c + '">' + band(scoreNow).t + '</span>' +
          (avg12 !== null ? '<span class="sp-chip">12-week average ' + avg12 + '</span>' : '') + (warn ? '<span class="sp-chip bad">' + warn + ' warning' + (warn > 1 ? 's' : '') + '</span>' : '') + (praise ? '<span class="sp-chip ok">' + praise + ' praise</span>' : '') + (docs.length ? '<span class="sp-chip blue">📎 ' + docs.length + ' document' + (docs.length > 1 ? 's' : '') + '</span>' : '') + '</div></div>' +
      '<div style="margin-left:auto">' + spark(evs, 'score') + '</div></div></div>';
    h += '<div class="sp-strip">' +
      tile('This week', thisW.score === null ? '—' : thisW.score, thisW.ev ? 'reviewed' : 'not reviewed yet', band(thisW.score).c) +
      tile('Late days · 12 wk', last12.late, last12.late ? last12.minutes + ' min in all' : 'never late', last12.late ? 'var(--warn)' : 'var(--ok)') +
      tile('Absences · 12 wk', last12.absent, last12.absent ? (last12.absent - last12.excused) + ' uninformed · ' + last12.sick + ' sick' : 'none', last12.absent - last12.excused ? 'var(--bad)' : 'var(--ok)') +
      tile('Conduct marks · 12 wk', last12.flags, last12.flags ? 'from the day log' : 'none', last12.flags ? 'var(--warn)' : 'var(--ok)') +
      tile('Reviews held', evs.length, evs.length ? 'newest ' + weekLbl(evs[0].week, true).toLowerCase() : 'none yet', 'var(--blue)') +
    '</div>';
    h += '<div class="sp-prof">';
    /* attendance calendar for the month */
    h += '<div class="sp-card" style="margin:0"><div class="hd"><h3>Attendance · ' + esc(monthLbl(m)) + '</h3><span class="hint">' + att.present + ' on time · ' + att.late + ' late · ' + att.absent + ' absent · ' + att.off + ' off</span></div>' +
      '<div class="sp-bar">' + monthList(6).map(function (mm) { return '<span class="sp-box sm' + (mm === m ? ' on' : '') + '" data-sp-month="' + mm + '">' + esc(monthLbl(mm)) + '</span>'; }).join('') + '</div>' + calHtml(u.email, m) +
      '<div class="sp-legend" style="margin-top:10px"><span><i style="background:#3FCF8E"></i>Present</span><span><i style="background:#FF9F43"></i>Late</span><span><i style="background:#E9A93C"></i>Half</span><span><i style="background:#F0605A"></i>Absent</span><span><i style="background:#3D9BF0"></i>Informed / sick / leave</span><span><i style="background:rgba(120,132,152,.3)"></i>Off</span></div>' +
      (mdays.filter(function (r) { return r.status === 'late' || r.status === 'absent' || r.status === 'half'; }).length ? '<div class="sp-tl" style="margin-top:12px">' + mdays.filter(function (r) { return r.status === 'late' || r.status === 'absent' || r.status === 'half'; }).sort(function (a, b) { return a.day < b.day ? 1 : -1; }).map(function (r) { return '<div class="sp-tli"><span class="d">' + esc(dLbl(r.day)) + '</span><span>' + esc(dayTitle(r)) + (r.note ? ' — ' + esc(r.note) : '') + ' ' + (r.doc_ids || []).map(docChip).join('') + '</span></div>'; }).join('') + '</div>' : '') +
    '</div>';
    /* notes & warnings */
    h += '<div class="sp-card" style="margin:0"><div class="hd"><h3>Warnings, praise &amp; notes</h3><span class="hint">the formal record · newest first</span></div>' +
      (mayEval() ? '<div style="border:1px solid var(--gold-line);border-radius:10px;padding:10px;margin-bottom:10px"><div class="sp-opts" id="spNoteKind">' + NOTE_KIND.map(function (k) { return '<span class="sp-opt' + ((SP.noteKind || 'note') === k[0] ? ' on' + (k[0] === 'warning' ? ' bad' : k[0] === 'praise' ? ' ok' : k[0] === 'meeting' ? ' blue' : '') : '') + '" data-sp-act="notekind" data-sp-email="' + k[0] + '">' + k[1] + '</span>'; }).join('') +
        '<input type="date" class="sp-in" id="spNoteDay" value="' + esc(SP.noteDay || today()) + '" max="' + esc(today()) + '" style="margin-left:auto"></div>' +
        '<textarea class="sp-ta" id="spNoteText" style="margin-top:8px" placeholder="what happened, what was agreed, what is expected next" maxlength="1000"></textarea>' +
        '<div style="display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap"><label class="sp-btn" style="padding:6px 10px;font-size:11.5px">📎 Attach<input type="file" accept="image/*,application/pdf" data-sp-file="' + esc(u.email) + '" data-sp-dockind="' + ((SP.noteKind || 'note') === 'warning' ? 'warning' : 'other') + '" style="display:none"></label><span id="spNoteDoc">' + (SP.noteDoc ? docChip(SP.noteDoc) : '') + '</span><button class="sp-btn gold" style="margin-left:auto" data-sp-act="notesave" data-sp-email="' + esc(u.email) + '">Add to the record</button></div></div>' : '') +
      (notes.length ? '<div class="sp-tl">' + notes.slice(0, 40).map(function (n) { return '<div class="sp-tli ' + esc(n.kind) + '"><span class="d">' + esc(dLbl(n.day)) + '<br><span style="font-weight:700;color:' + (n.kind === 'warning' ? 'var(--bad)' : n.kind === 'praise' ? 'var(--ok)' : n.kind === 'meeting' ? 'var(--blue-2)' : 'var(--text-3)') + '">' + esc(kindLbl(NOTE_KIND, n.kind)) + '</span></span><span>' + esc(n.text) + (n.doc_id ? ' ' + docChip(n.doc_id) : '') + '<div class="sp-note" style="font-size:10.5px">by ' + esc(who(n.by)) + ' · ' + esc(tLbl(n.at)) + '</div></span></div>'; }).join('') + '</div>' : '<div class="sp-note">Nothing on the record yet.</div>') +
    '</div>';
    /* documents */
    h += '<div class="sp-card" style="margin:0"><div class="hd"><h3>Documents</h3><span class="hint">sick notes, leave letters, warning letters — press to open</span></div>' +
      (docs.length ? '<div class="sp-tl">' + docs.map(function (dc) { return '<div class="sp-tli"><span class="d">' + esc(dc.day ? dLbl(dc.day) : tLbl(dc.at)) + '</span><span>' + docChip(dc.doc_id) + ' ' + esc(dc.name) + ' <span class="sp-note">' + Math.round(dc.size / 1024) + ' KB · by ' + esc(who(dc.by)) + '</span></span></div>'; }).join('') + '</div>' : '<div class="sp-note">No document held.</div>') + '</div>';
    /* review history */
    h += '<div class="sp-card wide" style="margin:0"><div class="hd"><h3>Weekly reviews</h3><span class="hint">score · parts · what stood out · comments</span></div>';
    if (!evs.length) { h += '<div class="sp-note">No weekly review saved yet.</div>'; }
    evs.forEach(function (r) {
      var b = band(r.score), cons = concernsOf(r.vals), strs = strengthsOf(r.vals), kv = '';
      GROUPS.forEach(function (g) { g.fields.forEach(function (f) { var v = S(r.vals[f.key]).trim(); if (!v) { return; } var p = pointsOf(f, v), col = p === null || p === undefined ? 'var(--text-2)' : p <= CONCERN_AT ? 'var(--bad)' : p >= 10 ? 'var(--ok)' : 'var(--text-2)'; kv += '<div><b>' + esc(f.label) + '</b><span style="color:' + col + '">' + esc(v) + '</span></div>'; }); });
      h += '<div class="sp-person" style="margin-bottom:8px"><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">' + ring(r.score) + '<div><b>' + esc(weekLbl(r.week, false)) + '</b><div class="sp-note">' + b.t + ' · rubric ' + S(r.s_rubric === null ? '—' : r.s_rubric) + ' · attendance ' + S(r.s_attend === null || r.s_attend === undefined ? '—' : r.s_attend) + ' · output ' + S(r.s_output === null || r.s_output === undefined ? '—' : r.s_output) + '</div></div>' + weekStrip(u.email, r.week) +
        '<div class="sp-chips">' + cons.map(function (c) { return '<span class="sp-chip bad">' + esc(c.label) + ': ' + esc(c.value) + '</span>'; }).join('') + (!cons.length ? strs.slice(0, 4).map(function (c) { return '<span class="sp-chip ok">' + esc(c.label) + '</span>'; }).join('') : '') + '</div>' +
        '<span class="sp-note" style="margin-left:auto">by ' + esc(who(r.filled_by)) + ' · ' + esc(tLbl(r.filled_at)) + '</span></div>' +
        (r.comments ? '<div class="sp-note" style="margin-top:8px"><b style="color:var(--text-2)">Comments:</b> ' + esc(r.comments) + '</div>' : '') + '<div class="sp-kv">' + kv + '</div></div>';
    });
    var legacy = ((SP.data && SP.data.legacy) || []).filter(function (r) { return r.email === u.email; });
    if (legacy.length) { h += '<div class="sp-note" style="margin:10px 0 6px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:10.5px">Earlier star reviews</div><div class="sp-tl">' + legacy.slice(0, 20).map(function (r) { var n = {}; try { n = S(r.notes).charAt(0) === '{' ? JSON.parse(r.notes) : { bn: r.notes }; } catch (e) { n = { bn: r.notes }; } return '<div class="sp-tli"><span class="d">' + esc(r.week) + '</span><span>Behaviour ' + stars(r.behavior) + ' · Working ' + stars(r.working) + (n.bn || n.wn ? ' — ' + esc([n.bn, n.wn].filter(Boolean).join(' · ')) : '') + '</span></div>'; }).join('') + '</div>'; }
    h += '<div style="margin-top:10px"><button class="sp-btn" data-sp-act="workbook" data-sp-email="' + esc(u.email) + '">Load Zaid’s workbook rows (April – May 2026)</button><div id="spWorkbook"></div></div>';
    h += '</div></div>';
    return h;
  }
  function calHtml(email, m) {
    var first = parseYmd(m + '-01'), n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
    var h = '<div class="sp-cal">' + DOW.map(function (d) { return '<i class="h">' + d.toUpperCase() + '</i>'; }).join('');
    for (var i = 0; i < lead; i++) { h += '<i style="background:none"></i>'; }
    for (var d = 1; d <= n; d++) { var ds = m + '-' + String(d).padStart(2, '0'), r = dayRow(email, ds); h += '<i class="' + dayClass(r) + (ds > today() ? ' future' : '') + '" title="' + esc(dLblFull(ds) + ' · ' + dayTitle(r)) + '">' + d + '</i>'; }
    return h + '</div>';
  }
  function wirePeople() {
    var nd = $('spNoteDay'); if (nd) { nd.onchange = function () { SP.noteDay = nd.value; }; }
    var nt = $('spNoteText'); if (nt) { nt.oninput = function () { SP.noteText = nt.value; }; if (SP.noteText) { nt.value = SP.noteText; } }
  }
  function saveNote(email, btn) {
    var text = S(SP.noteText).trim(); if (!text) { toast('Write the note first'); return; }
    btn.disabled = true; btn.textContent = 'Saving…';
    api('staffNoteSave', { email: email, day: SP.noteDay || today(), kind: SP.noteKind || 'note', text: text, doc_id: SP.noteDoc || '' }).then(function (r) {
      SP.data.notes = SP.data.notes || []; SP.data.notes.unshift({ note_id: r.note_id, email: email, day: r.day, kind: r.kind, text: r.text, doc_id: r.doc_id, by: r.by, at: r.at });
      SP.noteText = ''; SP.noteDoc = ''; toast('Added to ' + first((person(email) || {}).name) + '’s record'); paintBody();
    }).catch(function (e) { btn.disabled = false; btn.textContent = 'Add to the record'; toast('Not saved: ' + ((e && e.message) || 'no answer')); });
  }
  function loadWorkbook(email, btn) {
    var host = $('spWorkbook'); if (!host) { return; }
    var u = person(email); btn.disabled = true; btn.textContent = 'Reading the workbook…'; host.innerHTML = '<div class="spinner"></div>';
    api('evaluations', { staff: u ? u.name : '' }).then(function (d) {
      var rows = (d && d.rows) || [], cols = (d && d.columns) || [];
      if (!rows.length) { host.innerHTML = '<div class="sp-note" style="margin-top:8px">No row for ' + esc(u ? u.name : email) + ' in the workbook' + (d && d.sheet && d.sheet.reason ? ' (' + esc(d.sheet.reason) + ')' : '') + '.</div>'; btn.textContent = 'Nothing found in the workbook'; return; }
      host.innerHTML = rows.slice(0, 30).map(function (r) { var kv = ''; cols.forEach(function (c) { var k = c.key || c, lbl = c.label || k; if (k === 'date' || k === 'staff_name' || k === 'filled_by') { return; } var v = S(r[k]).trim(); if (v) { kv += '<div><b>' + esc(lbl) + '</b>' + esc(v) + '</div>'; } }); return '<div class="sp-person" style="margin-top:8px"><b>' + esc(S(r.date)) + '</b> <span class="sp-chip">' + esc(S(r.tab) || 'portal') + '</span>' + (kv ? '<div class="sp-kv">' + kv + '</div>' : '') + '</div>'; }).join('');
      btn.textContent = rows.length + ' workbook row' + (rows.length > 1 ? 's' : '') + ' read';
    }).catch(function (e) { host.innerHTML = '<div class="sp-note" style="margin-top:8px">' + esc((e && e.message) || 'The workbook did not answer.') + '</div>'; btn.disabled = false; btn.textContent = 'Try again'; });
  }

  /* ====================================================================== RECORDS */
  function recordsTabHtml() {
    var m = SP.month, rs = roster(), names = {}; rs.forEach(function (u) { names[u.email] = u.name; });
    var inM = function (d) { return S(d).slice(0, 7) === m; };
    var days = ((SP.data && SP.data.days) || []).filter(function (r) { return inM(r.day); });
    var lates = days.filter(function (r) { return r.status === 'late'; }).sort(function (a, b) { return a.day < b.day ? 1 : -1; });
    var abs = days.filter(function (r) { return r.status === 'absent' || r.status === 'half'; }).sort(function (a, b) { return a.day < b.day ? 1 : -1; });
    var flagged = days.filter(function (r) { return (r.flags || []).filter(function (f) { return f !== 'praise'; }).length; }).sort(function (a, b) { return a.day < b.day ? 1 : -1; });
    var docs = ((SP.data && SP.data.docs) || []).filter(function (d) { return inM(d.day || d.at); });
    var notes = ((SP.data && SP.data.notes) || []).filter(function (n) { return inM(n.day); });
    var byP = {}; lates.forEach(function (r) { byP[r.email] = (byP[r.email] || 0) + 1; });
    var repeat = Object.keys(byP).filter(function (e) { return byP[e] >= 3; });
    var h = '<div class="sp-bar">' + monthList(6).map(function (mm) { return '<span class="sp-box sm' + (mm === m ? ' on' : '') + '" data-sp-month="' + mm + '">' + esc(monthLbl(mm)) + '</span>'; }).join('') + '</div>';
    h += '<div class="sp-strip">' +
      tile('Late arrivals', lates.length, lates.length ? lates.reduce(function (a, r) { return a + (r.minutes_late || 0); }, 0) + ' min in all · ' + Object.keys(byP).length + ' people' : 'none this month', lates.length ? 'var(--warn)' : 'var(--ok)') +
      tile('Repeat latecomers', repeat.length, repeat.length ? repeat.map(function (e) { return first(names[e] || e); }).join(', ') : 'nobody late 3+ times', repeat.length ? 'var(--bad)' : 'var(--ok)') +
      tile('Absences', abs.length, abs.length ? abs.filter(function (r) { return r.absence_kind === 'uninformed' || !r.absence_kind; }).length + ' uninformed · ' + abs.filter(function (r) { return r.absence_kind === 'sick'; }).length + ' sick' : 'none', abs.length ? 'var(--warn)' : 'var(--ok)') +
      tile('Documents', docs.length, docs.length ? 'sick notes, leave and warning letters' : 'none filed', 'var(--blue)') +
      tile('Warnings issued', notes.filter(function (n) { return n.kind === 'warning'; }).length, notes.filter(function (n) { return n.kind === 'praise'; }).length + ' praise · ' + notes.filter(function (n) { return n.kind === 'meeting'; }).length + ' 1-to-1s', 'var(--bad)') +
    '</div>';
    var reg = function (title, hint, rows, fn) { return '<div class="sp-card"><div class="hd"><h3>' + title + '</h3><span class="hint">' + hint + '</span></div>' + (rows.length ? '<div style="overflow-x:auto"><table class="sp-tbl"><tbody>' + rows.map(fn).join('') + '</tbody></table></div>' : '<div class="sp-note">Nothing in ' + esc(monthLbl(m)) + '.</div>') + '</div>'; };
    h += reg('Late register', 'every late arrival, minutes and the reason given', lates, function (r) { return '<tr><td style="white-space:nowrap">' + esc(dLblFull(r.day)) + '</td><td><b>' + esc(names[r.email] || r.email) + '</b></td><td>' + (r.arrival ? 'arrived ' + esc(r.arrival) : '') + '</td><td><span class="sp-chip warn">' + (r.minutes_late || 0) + ' min</span></td><td>' + esc(r.late_reason || '—') + '</td><td class="sp-note">by ' + esc(who(r.filled_by)) + '</td></tr>'; });
    h += reg('Absence register', 'absences and half days, with the kind and the document', abs, function (r) { var k = r.absence_kind; return '<tr><td style="white-space:nowrap">' + esc(dLblFull(r.day)) + '</td><td><b>' + esc(names[r.email] || r.email) + '</b></td><td><span class="sp-chip ' + (k === 'uninformed' || !k ? 'bad' : k === 'sick' ? 'blue' : 'ok') + '">' + esc(r.status === 'half' ? 'Half day' : (kindLbl(ABS_KIND, k) || 'Uninformed')) + '</span></td><td>' + esc(r.late_reason || r.note || '—') + '</td><td>' + ((r.doc_ids || []).map(docChip).join('') || (k === 'sick' ? '<span class="sp-chip bad">no sick note</span>' : '')) + '</td><td class="sp-note">by ' + esc(who(r.filled_by)) + '</td></tr>'; });
    h += reg('Conduct marks', 'phone, breaks, desk, task sheet, conduct — from the day log', flagged, function (r) { return '<tr><td style="white-space:nowrap">' + esc(dLblFull(r.day)) + '</td><td><b>' + esc(names[r.email] || r.email) + '</b></td><td><div class="sp-chips">' + (r.flags || []).filter(function (f) { return f !== 'praise'; }).map(function (f) { return '<span class="sp-chip warn">' + esc(kindLbl(DAY_FLAGS, f)) + '</span>'; }).join('') + '</div></td><td>' + esc(r.note || '—') + '</td></tr>'; });
    h += reg('Warnings, praise & 1-to-1s', 'the formal record for the month', notes, function (n) { return '<tr><td style="white-space:nowrap">' + esc(dLblFull(n.day)) + '</td><td><b>' + esc(names[n.email] || n.email) + '</b></td><td><span class="sp-chip ' + (n.kind === 'warning' ? 'bad' : n.kind === 'praise' ? 'ok' : n.kind === 'meeting' ? 'blue' : '') + '">' + esc(kindLbl(NOTE_KIND, n.kind)) + '</span></td><td>' + esc(n.text) + (n.doc_id ? ' ' + docChip(n.doc_id) : '') + '</td><td class="sp-note">by ' + esc(who(n.by)) + '</td></tr>'; });
    h += reg('Documents', 'press one to open it', docs, function (dc) { return '<tr><td style="white-space:nowrap">' + esc(dc.day ? dLblFull(dc.day) : tLbl(dc.at)) + '</td><td><b>' + esc(names[dc.email] || dc.email) + '</b></td><td>' + docChip(dc.doc_id) + '</td><td>' + esc(dc.name) + ' <span class="sp-note">' + Math.round(dc.size / 1024) + ' KB</span></td><td class="sp-note">by ' + esc(who(dc.by)) + ' · ' + esc(tLbl(dc.at)) + '</td></tr>'; });
    return h;
  }

  /* ====================================================================== CHARTS (last, behind a click) */
  function chartsTabHtml() {
    return '<div class="sp-bar"><span class="sp-box' + (SP.chartsOpen ? ' on' : '') + '" data-sp-act="charts">' + (SP.chartsOpen ? 'Hide the charts' : 'Show the charts') + '</span><span class="sp-note">three pictures: who was in when (this month), how each person’s score moved (12 weeks), and the team’s week-by-week parts</span></div>' +
      (SP.chartsOpen ? '<div class="sp-card"><div class="hd"><h3>Attendance · ' + esc(monthLbl(SP.month)) + '</h3><span class="hint">one row per person, one column per day — green on time, amber late, red absent, blue excused</span><span style="margin-left:auto" class="sp-bar">' + monthList(4).map(function (mm) { return '<span class="sp-box sm' + (mm === SP.month ? ' on' : '') + '" data-sp-month="' + mm + '">' + esc(monthLbl(mm)) + '</span>'; }).join('') + '</span></div><div class="sp-chart" id="spChartA" style="height:' + (60 + roster().length * 30) + 'px"></div></div>' +
        '<div class="sp-card"><div class="hd"><h3>Week scores, person by person</h3><span class="hint">the last 12 weeks · one line each · dashed line = Good (70)</span></div><div class="sp-chart" id="spChartB" style="height:340px"></div></div>' +
        '<div class="sp-card"><div class="hd"><h3>The team, week by week</h3><span class="hint">average rubric, attendance and output across everyone reviewed</span></div><div class="sp-chart" id="spChartC"></div></div>' : '');
  }
  function ensureEcharts() { if (window.echarts) { return Promise.resolve(window.echarts); } if (window.ADT_DAILY && typeof window.ADT_DAILY.ensure === 'function') { return window.ADT_DAILY.ensure(); } return Promise.reject(new Error('no chart library')); }
  function chart(id) { var el = $(id), ec = window.echarts; if (!el || !ec) { return null; } var i = ec.getInstanceByDom(el); if (!i) { i = ec.init(el, null, { renderer: 'canvas' }); } return i; }
  var AX = { axisLine: { lineStyle: { color: 'rgba(120,132,152,.35)' } }, axisLabel: { color: '#9aa4b5', fontWeight: 700, fontSize: 11 }, splitLine: { lineStyle: { color: 'rgba(120,132,152,.12)' } } };
  var PALETTE = ['#F6D06B', '#3FCF8E', '#3D9BF0', '#FF9F43', '#F0605A', '#B98BFF', '#5BD1D7', '#E9A93C', '#9ad66b', '#f08bb5', '#8fa3ff', '#d4a373'];
  function drawCharts() {
    ensureEcharts().then(function () {
      var rs = roster(), m = SP.month, first = parseYmd(m + '-01'), n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      var dayLabels = []; for (var d = 1; d <= n; d++) { dayLabels.push(String(d)); }
      var VAL = { present: 4, late: 3, half: 2.5, excused: 2, absent: 1, off: 0.5 };
      var data = [];
      rs.forEach(function (u, yi) { for (var d2 = 1; d2 <= n; d2++) { var ds = m + '-' + String(d2).padStart(2, '0'), r = dayRow(u.email, ds); if (r) { data.push([d2 - 1, yi, VAL[dayClass(r)] || 0, dayTitle(r)]); } } });
      var c1 = chart('spChartA');
      if (c1) {
        c1.setOption({
          tooltip: { formatter: function (p) { return '<b>' + esc(rs[p.value[1]].name) + '</b> · ' + esc(dLbl(m + '-' + String(p.value[0] + 1).padStart(2, '0'))) + '<br>' + esc(p.value[3]); } },
          grid: { left: 120, right: 20, top: 10, bottom: 30 },
          xAxis: { type: 'category', data: dayLabels, axisLabel: AX.axisLabel, axisLine: AX.axisLine, splitArea: { show: false } },
          yAxis: { type: 'category', data: rs.map(function (u) { return first_(u.name); }), inverse: true, axisLabel: { color: '#cfd6e2', fontWeight: 800, fontSize: 12 }, axisLine: AX.axisLine },
          visualMap: { show: false, min: 0, max: 4, type: 'piecewise', pieces: [{ value: 0.5, color: 'rgba(120,132,152,.3)' }, { value: 1, color: '#F0605A' }, { value: 2, color: '#3D9BF0' }, { value: 2.5, color: '#E9A93C' }, { value: 3, color: '#FF9F43' }, { value: 4, color: '#3FCF8E' }] },
          series: [{ type: 'heatmap', data: data, itemStyle: { borderColor: '#0f1218', borderWidth: 2, borderRadius: 4 }, emphasis: { itemStyle: { shadowBlur: 6, shadowColor: 'rgba(0,0,0,.5)' } } }]
        }, true);
      }
      var weeks = weekList(12).reverse();
      var c2 = chart('spChartB');
      if (c2) {
        c2.setOption({
          tooltip: { trigger: 'axis' }, legend: { type: 'scroll', top: 0, textStyle: { color: '#9aa4b5', fontWeight: 700 } },
          grid: { left: 40, right: 20, top: 40, bottom: 28 },
          xAxis: { type: 'category', data: weeks.map(function (w) { return dLbl(w); }), axisLine: AX.axisLine, axisLabel: AX.axisLabel },
          yAxis: { type: 'value', min: 0, max: 100, axisLabel: AX.axisLabel, splitLine: AX.splitLine },
          series: rs.map(function (u, i) { return { name: first_(u.name), type: 'line', smooth: true, connectNulls: true, symbol: 'circle', symbolSize: 7, lineStyle: { width: 2.5, color: PALETTE[i % PALETTE.length] }, itemStyle: { color: PALETTE[i % PALETTE.length] }, data: weeks.map(function (w) { var p = weekPicture(u.email, w); return p.ev ? p.score : null; }),
            markLine: i === 0 ? { silent: true, symbol: 'none', data: [{ yAxis: 70, lineStyle: { type: 'dashed', color: 'rgba(255,159,67,.6)' }, label: { formatter: 'Good 70', color: '#FF9F43', fontWeight: 700 } }] } : undefined }; })
        }, true);
      }
      var c3 = chart('spChartC');
      if (c3) {
        var series = [['Rubric', '#F6D06B', 'rubric'], ['Attendance', '#3FCF8E', 'att'], ['Output', '#3D9BF0', 'out'], ['Week score', '#ffffff', 'score']];
        c3.setOption({
          tooltip: { trigger: 'axis' }, legend: { top: 0, textStyle: { color: '#9aa4b5', fontWeight: 700 } },
          grid: { left: 40, right: 20, top: 36, bottom: 28 },
          xAxis: { type: 'category', data: weeks.map(function (w) { return dLbl(w); }), axisLine: AX.axisLine, axisLabel: AX.axisLabel },
          yAxis: { type: 'value', min: 0, max: 100, axisLabel: AX.axisLabel, splitLine: AX.splitLine },
          series: series.map(function (s) { return { name: s[0], type: s[2] === 'score' ? 'line' : 'bar', barMaxWidth: 18, smooth: true, symbol: 'circle', symbolSize: 8, lineStyle: { width: 3, color: s[1] }, itemStyle: { color: s[1], borderRadius: [4, 4, 0, 0] }, label: s[2] === 'score' ? { show: true, position: 'top', color: '#fff', fontWeight: 800, fontSize: 11 } : undefined,
            data: weeks.map(function (w) { var vals = rs.map(function (u) { var p = weekPicture(u.email, w); if (!p.ev) { return null; } return s[2] === 'rubric' ? p.rubric : s[2] === 'att' ? p.att.score : s[2] === 'out' ? p.out.score : p.score; }); return avg(vals); }) }; })
        }, true);
      }
    }).catch(function () { ['spChartA', 'spChartB', 'spChartC'].forEach(function (id) { var el = $(id); if (el) { el.innerHTML = '<div class="sp-note" style="padding:20px">Charts are not available on this screen right now.</div>'; } }); });
  }
  function first_(n) { return first(n); }

  /* ---------- actions ---------- */
  function act(what, email, el) {
    if (what === 'clock') { pullClock(false); return; }
    if (what === 'saveday') { saveDay(roster().map(function (u) { return u.email; }), el); return; }
    if (what === 'saverow') { saveDay([email], el); return; }
    if (what === 'eval') { SP.tab = 'week'; if (SP.open === email) { SP.open = null; } else { SP.open = email; SP.draft = null; } paintAll(); return; }
    if (what === 'file') { SP.tab = 'people'; SP.person = email; SP.open = null; paintAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (what === 'cancel') { SP.open = null; SP.draft = null; paintBody(); return; }
    if (what === 'save') { saveReview(email, el); return; }
    if (what === 'workbook') { loadWorkbook(email, el); return; }
    if (what === 'notekind') { SP.noteKind = email; var nt = $('spNoteText'); if (nt) { SP.noteText = nt.value; } paintBody(); return; }
    if (what === 'notesave') { saveNote(email, el); return; }
    if (what === 'charts') { SP.chartsOpen = !SP.chartsOpen; paintBody(); return; }
  }

})();

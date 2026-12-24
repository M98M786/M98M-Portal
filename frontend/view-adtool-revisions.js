/* view-adtool-revisions.js — Advertising Tool · Revision updates (owner, 23 Dec 2026).
 * "When the item went live, how many sit in the 72-hour revision, how many are coming, how many in the 7-day revision,
 * how many archived — and the agent updates the portal as it works, so we see the work live."
 * Everything here is the engine's one answer (adtoolRevisionBoard): the rules' states, the hand-over rows and the agent's
 * own steps. Read-only; it sends nothing anywhere. Galaxy tokens; this file's own prefix is rv-. */
(function () {
  var ROLES = ['Advertising Manager', 'Management', 'Ops Head', 'Team Lead'];
  var RV = { data: null, err: '', focus: 'rev1_waiting', q: '', timer: null };
  VIEW_CSS.push(
    '.rv-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin:0 0 14px}' +
    '.rv-tile{border:1px solid var(--gold-line);border-radius:12px;padding:12px 14px;background:var(--panel-2);cursor:pointer;position:relative}' +
    '.rv-tile:hover{border-color:var(--gold-line-hi)}.rv-tile.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.rv-tile .k{font-size:10px;letter-spacing:.07em;text-transform:uppercase;color:var(--text-3);font-weight:800}' +
    '.rv-tile .v{font-size:26px;font-weight:800;margin-top:4px;font-variant-numeric:tabular-nums}.rv-tile.hot .v{color:#f08d8f}.rv-tile.ok .v{color:#78d3a6}' +
    '.rv-tile .s{font-size:11px;color:var(--text-2);font-weight:600;margin-top:2px}' +
    '.rv-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 10px}.rv-bar input{font:inherit;font-size:13px;padding:7px 10px;border:1px solid var(--gold-line);border-radius:9px;background:var(--panel-2);color:var(--text);min-width:260px}' +
    '.rv-tbl{width:100%;border-collapse:collapse;font-size:12px}.rv-tbl th{position:sticky;top:0;text-align:left;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-3);font-weight:800;padding:7px 8px;border-bottom:1px solid var(--gold-line);background:var(--panel);white-space:nowrap}' +
    '.rv-tbl td{padding:7px 8px;border-bottom:1px solid rgba(255,255,255,.05);vertical-align:top}.rv-tbl .mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px}' +
    '.rv-pill{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.03em;padding:3px 8px;border-radius:999px;border:1px solid var(--gold-line);white-space:nowrap}' +
    '.rv-pill.wait{color:#f0b46a;border-color:rgba(232,161,90,.5)}.rv-pill.work{color:#8dc6f2;border-color:rgba(141,198,242,.5)}.rv-pill.done{color:#78d3a6;border-color:rgba(79,192,141,.4)}.rv-pill.out{color:var(--text-3);border-style:dashed}.rv-pill.prot{color:var(--gold-a);border-color:rgba(242,176,53,.5)}' +
    '.rv-sub{font-size:11px;color:var(--text-3);font-weight:600}.rv-log{font-size:12px}.rv-log div{padding:4px 0;border-bottom:1px solid rgba(255,255,255,.04)}' +
    '.rv-wrap{overflow:auto;max-height:70vh;border:1px solid var(--gold-line);border-radius:10px}'
  );
  var FOCUS = {
    to_build: ['To be built', 'new listings handed to the revision agent to build their keyword campaign; no CPC ad until it hands back'],
    launched: ['Built by the agent', 'keyword campaigns built and handed back; running all day under the rules'],
    rev1_waiting: ['In the 72-hour revision now', 'handed to the agent, ad paused, Waiting for revision'],
    rev1_coming: ['Coming to 72 hours', 'new listings under their first £5; the due time is 06:00 on day 4'],
    rev2_waiting: ['In the 7-day revision now', 'second revision + SQR campaign; handed to the agent'],
    rev2_coming: ['Coming to 7 days', 'back from the first revision, running on a fresh £5'],
    done: ['Revised', 'revisions handed back by the agent'],
    skipped: ['Left paused by the agent', 'the agent chose not to revise and said why'],
    out: ['Out after the last £5', 'paused in CPC, moved to General Dynamic / General'],
    archived: ['Archived', 'listings no longer active on eBay'],
    protected: ['Protected top sellers', 'the rules never hand these over'],
    exempt: ['Left alone · ROAS 5 or more', 'selling so well in their own campaign that the rules skip the revision'],
    all: ['Every listing the rules know', '']
  };
  function pick(r, f) {
    if (f === 'all') return true;
    if (f === 'done') return !!((r.rev1 && r.rev1.status === 'back') || (r.rev2 && r.rev2.status === 'back'));
    if (f === 'protected') return !!r.protected;
    if (f === 'launched') return !!(r.launch && r.launch.status === 'back');
    if (f === 'exempt') return !!(r.exempt_rev1 || r.exempt_rev2);
    return r.where === f;
  }
  function when(s) { s = String(s || ''); return s ? esc(s.slice(0, 16)) : '—'; }
  function stagePill(r) {
    var w = r.where;
    if (w === 'rev1_waiting' || w === 'rev2_waiting') { var st = (w === 'rev1_waiting' ? r.rev1 : r.rev2) || {}; var working = st.status && st.status !== 'due'; return '<span class="rv-pill ' + (working ? 'work' : 'wait') + '">' + (w === 'rev1_waiting' ? '72 h' : '7 d') + ' · ' + esc(working ? 'agent: ' + st.status : 'waiting') + '</span>'; }
    if (w === 'to_build') { var l = r.launch || {}; var working = l.status && l.status !== 'due' && l.status !== 'back'; return '<span class="rv-pill ' + (working ? 'work' : 'wait') + '">to be built · ' + esc(working ? 'agent: ' + l.status : 'waiting since ' + String(l.handed_at || r.stage_since || '').slice(5, 16)) + '</span>'; }
    if (w === 'rev1_coming') return '<span class="rv-pill">stage 1 · 72 h due ' + when(r.rev1_due) + '</span>';
    if (w === 'rev2_coming') return '<span class="rv-pill">stage 2 · 7 d due ' + when(r.rev2_due) + '</span>';
    if (w === 'out') return '<span class="rv-pill out">out of CPC</span>';
    if (w === 'archived') return '<span class="rv-pill out">archived · ' + esc(r.listing_status || 'not active') + '</span>';
    if (w === 'skipped') return '<span class="rv-pill wait">left paused</span>';
    if (w === 'protected') return '<span class="rv-pill prot">protected</span>';
    if (w === 'last5') return '<span class="rv-pill">stage 3 · last £5</span>';
    if (w === 'done') return '<span class="rv-pill done">testing over · stays listed</span>';
    var NAMES = { morning_test: 'on the morning test', transition: 'passed the morning test · moved on', allday: 'all-day campaign', new1: 'stage 1 · first £5', new2: 'stage 2 · fresh £5', new3: 'stage 3 · last £5' };
    return '<span class="rv-pill">' + esc(NAMES[r.stage] || r.stage || '—') + '</span>';
  }
  function revCell(x, which, r) {
    if (!x) { var due = which === 'rev1' ? r.rev1_due : r.rev2_due; var ex = which === 'rev1' ? r.exempt_rev1 : r.exempt_rev2; return ex ? '<span class="rv-pill done">left alone · ROAS 5+</span>' : (due ? '<span class="rv-sub">due ' + when(due) + '</span>' : '—'); }
    if (x.status === 'back') return '<span class="rv-pill done">revised ' + when(x.back_at) + '</span>' + (x.campaign_id ? '<div class="rv-sub">SQR campaign ' + esc(x.campaign_id) + '</div>' : '') + (x.note ? '<div class="rv-sub">' + esc(x.note) + '</div>' : '');
    if (x.status === 'skipped') return '<span class="rv-pill wait">left paused</span>' + (x.note ? '<div class="rv-sub">' + esc(x.note) + '</div>' : '');
    return '<span class="rv-pill ' + (x.status === 'due' ? 'wait' : 'work') + '">' + esc(x.status === 'due' ? 'waiting since ' + String(x.handed_at || '').slice(5, 16) : 'agent: ' + x.status) + '</span>' + (x.note ? '<div class="rv-sub">' + esc(x.note) + '</div>' : '');
  }
  function itemCell(r) {
    var cell = (typeof adtProductCell === 'function') ? adtProductCell({ item_id: r.item_id, account: r.account, title: r.title, image: null }, {}) : '<span class="mono">' + esc(r.item_id) + '</span> ' + esc(r.title);
    return cell + (r.qty === 0 ? ' <span class="rv-pill out">qty 0</span>' : '');
  }
  function paint() {
    var box = $('rvBody'); if (!box) return;
    if (RV.err) { box.innerHTML = '<div class="empty">The board could not load: ' + esc(RV.err) + '</div>'; return; }
    var D = RV.data; if (!D) { box.innerHTML = '<div class="spinner"></div>'; return; }
    var C = D.counts || {};
    var tile = function (key, label, v, sub, cls) { return '<div class="rv-tile ' + (cls || '') + (RV.focus === key ? ' on' : '') + '" data-rv="' + key + '"><div class="k">' + esc(label) + '</div><div class="v">' + v + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') + '</div>'; };
    var h = '<div class="rv-tiles">' +
      tile('to_build', 'To be built', C.to_build || 0, (C.to_build_over_24h ? '<b style="color:#f08d8f">' + C.to_build_over_24h + ' waiting over 24 h</b>' : 'handed at 00:05, no CPC ad until built'), C.to_build_over_24h ? 'hot' : '') +
      tile('launched', 'Built by the agent', C.launched || 0, (C.launched_today || 0) + ' today · running all day under the rules', 'ok') +
      tile('rev1_waiting', 'In 72-hour revision now', C.rev1_waiting || 0, (C.agent_working ? C.agent_working + ' with the agent · ' : '') + (C.overdue_24h ? '<b style="color:#f08d8f">' + C.overdue_24h + ' waiting over 24 h</b>' : 'none waiting over 24 h'), C.overdue_24h ? 'hot' : '') +
      tile('rev1_coming', 'Coming to 72 hours', C.rev1_coming || 0, (C.rev1_coming_24h || 0) + ' due in the next 24 h') +
      tile('rev2_waiting', 'In 7-day revision now', C.rev2_waiting || 0, 'second revision + SQR campaign') +
      tile('rev2_coming', 'Coming to 7 days', C.rev2_coming || 0, (C.rev2_coming_24h || 0) + ' due in the next 24 h') +
      tile('done', 'Revised', (C.rev1_done || 0) + (C.rev2_done || 0), (C.rev1_done || 0) + ' at 72 h · ' + (C.rev2_done || 0) + ' at 7 d · ' + (C.done_today || 0) + ' today', 'ok') +
      tile('skipped', 'Left paused by the agent', C.skipped || 0, 'with a reason', C.skipped ? 'hot' : '') +
      tile('out', 'Out after the last £5', C.out || 0, 'no more revisions') +
      tile('archived', 'Archived', C.archived || 0, 'ended or not active on eBay any more') +
      tile('exempt', 'Left alone · ROAS 5+', C.exempt || 0, 'skip the revision, keep selling', 'ok') +
      tile('protected', 'Protected top sellers', D.protected_total || 0, (C.protected_in_rules || 0) + ' taken out of the rules', '') +
      '</div>';
    var F = FOCUS[RV.focus] || FOCUS.all;
    var rows = (D.rows || []).filter(function (r) { return pick(r, RV.focus); });
    if (RV.q) { var q = RV.q.toLowerCase(); rows = rows.filter(function (r) { return (r.item_id + ' ' + r.account + ' ' + r.title).toLowerCase().indexOf(q) >= 0; }); }
    h += '<div class="rv-bar"><b>' + esc(F[0]) + '</b> <span class="rv-sub">' + esc(F[1]) + ' · ' + rows.length + ' listing' + (rows.length === 1 ? '' : 's') + '</span><input id="rvQ" type="search" placeholder="Find a listing, title or account" value="' + esc(RV.q) + '">' +
      '<button class="minibtn" data-rv="all">Show every listing</button><span class="rv-sub" style="margin-left:auto">Engine time ' + esc(D.now_uk || '') + ' UK · refreshes every 5 minutes</span></div>';
    h += '<div class="rv-wrap"><table class="rv-tbl"><thead><tr><th>Listing</th><th>Account</th><th>Live</th><th>Campaign</th><th>Day 1</th><th>72-hour revision</th><th>7-day revision</th><th>Now</th><th>Agent, last step</th><th>Last revision</th></tr></thead><tbody>' +
      rows.slice(0, 600).map(function (r) {
        return '<tr><td>' + itemCell(r) + '</td><td>' + esc(r.account) + '</td><td class="mono">' + esc(r.live_day || '—') + '</td><td>' + (r.launch ? (r.launch.status === 'back' ? '<span class="rv-pill done">built ' + when(r.launch.back_at) + '</span>' + (r.launch.campaign_id ? '<div class="rv-sub mono">' + esc(r.launch.campaign_id) + '</div>' : '') : '<span class="rv-pill wait">to build</span>') : (r.own_campaign_id ? '<span class="rv-sub mono">' + esc(r.own_campaign_id) + '</span>' : '')) + '</td><td class="mono">' + when(r.day1_at) + '</td><td>' + revCell(r.rev1, 'rev1', r) + '</td><td>' + revCell(r.rev2, 'rev2', r) + '</td><td>' + stagePill(r) + (r.protected && r.where !== 'protected' ? ' <span class="rv-pill prot">protected</span>' : '') + '</td>' +
          '<td>' + (r.last_step ? '<b>' + esc(r.last_step.step) + '</b> <span class="rv-sub">' + when(r.last_step.at) + '</span>' + (r.last_step.note ? '<div class="rv-sub">' + esc(String(r.last_step.note).slice(0, 90)) + '</div>' : '') : '—') + '</td><td class="mono">' + when(r.last_revision_at) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    if (rows.length > 600) h += '<div class="rv-sub" style="margin-top:6px">Showing 600 of ' + rows.length + '; use the find box.</div>';
    h += '<div class="an-panel" style="margin-top:14px"><h3>What the agent and the rules did, newest first</h3><div class="rv-log">' +
      (D.log || []).map(function (x) { return '<div><span class="mono">' + when(x.at) + '</span> · <b>' + esc(x.rule === 'AGENT' ? 'agent · ' + x.event : x.event) + '</b> · <span class="mono">' + esc(x.item_id) + '</span> ' + esc(x.title) + ' <span class="rv-sub">' + esc(x.account) + '</span>' + (x.reason ? '<div class="rv-sub">' + esc(x.reason) + '</div>' : '') + '</div>'; }).join('') +
      (D.log && D.log.length ? '' : '<div class="rv-sub">Nothing yet.</div>') + '</div></div>';
    h += '<div class="rv-sub" style="margin-top:8px">The rules: ' + esc((D.rules || {}).rev1 || '') + ' · ' + esc((D.rules || {}).rev2 || '') + ' · ' + esc((D.rules || {}).exempt || '') + ' · ' + esc((D.rules || {}).protected || '') + '</div>';
    box.innerHTML = h;
    Array.prototype.forEach.call(box.querySelectorAll('[data-rv]'), function (t) { t.onclick = function () { RV.focus = this.getAttribute('data-rv'); paint(); }; });
    var q = $('rvQ'); if (q) { q.oninput = function () { RV.q = this.value; paint(); var q2 = $('rvQ'); if (q2) { q2.focus(); q2.setSelectionRange(q2.value.length, q2.value.length); } }; }
  }
  function load() {
    if (!$('rvBody')) return;
    api('adtoolRevisionBoard', {}).then(function (d) { RV.data = d; RV.err = ''; paint(); }).catch(function (e) { RV.err = (e && e.message) || 'could not read'; paint(); });
    if (RV.timer) clearTimeout(RV.timer);
    RV.timer = setTimeout(function () { if ($('rvBody')) load(); }, 5 * 60 * 1000);
  }
  VIEWS.adtoolRevisions = {
    label: 'Revision updates', order: 52.5, roles: ROLES,
    icon: '<path d="M4 4h16v16H4z"/><path d="M8 12h8M8 8h8M8 16h5"/>',
    render: function () {
      return '<div class="hgroup enter d1"><h1>Revision <span class="goldtext">updates</span></h1><span class="sub">every new listing’s road through the rules — live day, the campaign the agent builds, the 72-hour hand-over, the 7-day one, what the revision agent is doing right now, and what came out the other side</span>' +
        '<button class="minibtn" id="rvRefresh" style="margin-left:auto">Refresh</button></div><div id="rvBody" class="enter d2"><div class="spinner"></div></div>';
    },
    init: function () { RV.data = null; RV.err = ''; var b = $('rvRefresh'); if (b) b.onclick = load; load(); }
  };
})();

/* view-csShadow.js — eBay Customer Service (owner, 4 Dec 2026). Every buyer enquiry on every account,
 * read through eBay's API by the shadow responder (m98m-profit tools/cs_shadow_live.py), with the whole
 * conversation, the reply the responder would send, and the team's actual reply when one exists.
 * Management presses an account box, then works one enquiry at a time: Approve · Amend & approve (an
 * amended reply can become a standing POLICY for that kind of enquiry — the responder drafts from it
 * from then on) · Reject · Execute (the chosen text is sent to the buyer through eBay, from the Engine,
 * after a confirm). Engine: csShadowBoard · csShadowCase · csShadowDecide · csShadowExecute ·
 * csShadowPolicySet. Management / Ops Head only — the Engine refuses everyone else. */
(function () {
  'use strict';

  var CX_ROLES = ['Management', 'Ops Head'];
  var CX_ACCTS = ['hasib', 'saif', 'hafiza', 'amna', 'azhar', 'abrt'];
  var CX_NAT_ORDER = ['WIMO', 'POD', 'FAULT', 'DAMAGE', 'WRONG', 'NAD', 'RETURN', 'CANCEL', 'PRESALE', 'POSTSALE_Q', 'INVOICE', 'FEEDBACK', 'ACK', 'OTHER'];
  var CX_WINDOWS = [['d1', 'Today'], ['d2', 'Since yesterday'], ['d3', '3 days'], ['d7', '7 days'], ['d14', '14 days'], ['d30', '30 days']];
  var CX_STATUS = [['waiting', 'Waiting for you'], ['decided', 'Decided'], ['sent', 'Sent to buyer'], ['team', 'Team answered'], ['all', 'Everything']];

  VIEW_CSS.push(
    '.cx-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}' +
    '.cx-tile{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel-2);padding:10px 14px}' +
    '.cx-tile .n{font-size:24px;font-weight:800;letter-spacing:-.01em}' +
    '.cx-tile .t{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin-top:2px}' +
    '.cx-lbl{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin:10px 0 6px}' +
    '.cx-row{display:flex;flex-wrap:wrap;gap:8px}' +
    '.cx-box{border:1px solid var(--gold-line-hi);border-radius:12px;padding:9px 14px;font-weight:800;font-size:12.5px;cursor:pointer;background:var(--panel);color:var(--text-2);transition:all .15s;user-select:none}' +
    '.cx-box:hover{border-color:var(--blue);color:var(--blue-2)}' +
    '.cx-box.on{background:linear-gradient(135deg,rgba(233,169,60,.22),rgba(233,169,60,.06));border-color:var(--gold-a);color:var(--text)}' +
    '.cx-box .c{display:inline-block;min-width:20px;text-align:center;margin-left:8px;padding:1px 7px;border-radius:99px;background:var(--bad-soft);color:var(--bad);font-size:11px}' +
    '.cx-box .c.z{background:var(--panel-2);color:var(--text-3)}' +
    '.cx-box.sm{padding:6px 11px;font-size:11.5px}' +
    '.cx-hint{color:var(--text-2);font-weight:700;padding:18px 0;font-size:13px}' +
    '.cx-case{border:1px solid var(--gold-line-hi);border-radius:14px;background:var(--panel);padding:16px 18px;margin-top:14px}' +
    '.cx-head{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12.5px;color:var(--text-2)}' +
    '.cx-head .pill{background:var(--panel-2);color:var(--text)}' +
    '.cx-head .pill.nat{background:var(--blue-soft);color:var(--blue-2)}' +
    '.cx-head .pill.act{background:rgba(233,169,60,.15);color:var(--gold-a)}' +
    '.cx-head .pill.team{background:var(--ok-soft);color:var(--ok)}' +
    '.cx-head .pill.dec{background:var(--warn-soft);color:var(--warn)}' +
    '.cx-head .pill.sent{background:var(--ok);color:#fff}' +
    '.cx-item{display:flex;gap:12px;align-items:flex-start;margin:12px 0;padding:10px 12px;border:1px solid var(--gold-line);border-radius:12px;background:var(--panel-2)}' +
    '.cx-item img{width:56px;height:56px;object-fit:cover;border-radius:8px;background:#fff;flex:none}' +
    '.cx-item .tt{font-weight:800;font-size:13px}' +
    '.cx-item .meta{font-size:12px;color:var(--text-2);margin-top:3px;line-height:1.5}' +
    '.cx-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:8px}' +
    '@media(max-width:980px){.cx-grid{grid-template-columns:1fr}}' +
    '.cx-sec{min-width:0}' +
    '.cx-sec h4{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin:8px 0 6px}' +
    '.cx-msg{border-left:3px solid var(--gold-line-hi);padding:6px 10px;margin:6px 0;font-size:12.5px;white-space:pre-wrap;word-break:break-word;background:var(--panel-2);border-radius:0 8px 8px 0}' +
    '.cx-msg.in{border-left-color:var(--blue)}' +
    '.cx-msg.in.now{border-left-color:var(--bad);background:var(--bad-soft)}' +
    '.cx-msg.out{border-left-color:var(--ok)}' +
    '.cx-msg .w{font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-3);margin-bottom:3px}' +
    '.cx-msg.in.now .w{color:var(--bad)}' +
    '.cx-earlier summary{cursor:pointer;font-size:12px;font-weight:700;color:var(--text-2);padding:4px 0}' +
    '.cx-ta{width:100%;min-height:200px;border:1px solid var(--gold-line-hi);border-radius:10px;background:var(--panel-2);color:var(--text);padding:10px 12px;font:inherit;font-size:13px;line-height:1.5;resize:vertical}' +
    '.cx-why{font-size:12px;color:var(--text-2);margin:6px 0;line-height:1.5}' +
    '.cx-why b{color:var(--text)}' +
    '.cx-hand{font-size:12px;color:var(--warn);margin:4px 0;line-height:1.5}' +
    '.cx-team{border:1px dashed var(--gold-line-hi);border-radius:10px;padding:10px 12px;margin-top:8px;font-size:12.5px;background:var(--panel-2)}' +
    '.cx-team pre{white-space:pre-wrap;word-break:break-word;font:inherit;margin:6px 0}' +
    '.cx-team .v{font-weight:800;color:var(--blue-2)}' +
    '.cx-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;align-items:center}' +
    '.cx-btn{border:1px solid var(--gold-line-hi);border-radius:10px;padding:9px 16px;font-weight:800;font-size:12.5px;cursor:pointer;background:var(--panel-2);color:var(--text);transition:all .15s}' +
    '.cx-btn:hover{filter:brightness(1.08)}' +
    '.cx-btn.ok{background:var(--ok);color:#fff;border-color:var(--ok)}' +
    '.cx-btn.amend{background:var(--blue);color:#fff;border-color:var(--blue)}' +
    '.cx-btn.bad{background:var(--bad-soft);color:var(--bad);border-color:var(--bad)}' +
    '.cx-btn.exec{background:linear-gradient(135deg,var(--gold-c),var(--gold-a));color:var(--gold-ink,#1a1200);border-color:var(--gold-a)}' +
    '.cx-btn:disabled{opacity:.5;cursor:default}' +
    '.cx-pol{border:1px solid var(--gold-line);border-radius:10px;padding:10px 12px;margin-top:10px;background:var(--panel-2);font-size:12.5px}' +
    '.cx-pol input[type=text]{width:100%;border:1px solid var(--gold-line-hi);border-radius:8px;background:var(--panel);color:var(--text);padding:7px 10px;font:inherit;font-size:12.5px;margin-top:6px}' +
    '.cx-pol label{display:flex;gap:8px;align-items:center;font-weight:700}' +
    '.cx-done{font-size:12.5px;color:var(--text-2);margin-top:10px;font-weight:700}' +
    '.cx-done.sent{color:var(--ok)}' +
    '.cx-next{margin-top:14px}' +
    '.cx-next h4{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin:0 0 6px}' +
    '.cx-rowi{display:flex;gap:10px;align-items:center;padding:8px 10px;border:1px solid var(--gold-line);border-radius:10px;margin:6px 0;cursor:pointer;font-size:12.5px;background:var(--panel)}' +
    '.cx-rowi:hover{border-color:var(--blue)}' +
    '.cx-rowi img{width:34px;height:34px;object-fit:cover;border-radius:6px;background:#fff;flex:none}' +
    '.cx-rowi .s{color:var(--text-2);flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.cx-rowi .pill{flex:none;background:var(--panel-2);color:var(--text)}' +
    '.cx-und h3{font-size:14px;font-weight:800;margin:14px 0 6px}' +
    '.cx-und p,.cx-und li{font-size:12.5px;line-height:1.55}' +
    '.cx-und ul{padding-left:18px;margin:4px 0}' +
    '.cx-und table{width:100%;border-collapse:collapse;font-size:12px;margin:8px 0}' +
    '.cx-und th,.cx-und td{border-bottom:1px solid var(--gold-line);padding:6px 8px;text-align:left;vertical-align:top}' +
    '.cx-und th{font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-3)}' +
    '.cx-und details summary{cursor:pointer;font-weight:800;font-size:13px;padding:6px 0}' +
    '.cx-plist{font-size:12.5px}' +
    '.cx-plist .p{border:1px solid var(--gold-line);border-radius:10px;padding:8px 12px;margin:6px 0;background:var(--panel-2)}' +
    '.cx-plist .p.off{opacity:.55}' +
    '.cx-plist pre{white-space:pre-wrap;word-break:break-word;font:inherit;font-size:12px;margin:6px 0 0;color:var(--text-2)}'
  );

  var CX = { data: null, acct: null, nature: 'ALL', status: 'waiting', days: 7, open: null, det: {}, more: false, loading: false };

  function cxStr(v) { return String(v == null ? '' : v); }
  function cxUk(iso) {
    if (!iso) { return ''; }
    try {
      return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
    } catch (e) { return cxStr(iso).slice(0, 16).replace('T', ' '); }
  }
  function cxName(acct) {
    var hit = (CX.data && CX.data.cases || []).filter(function (c) { return c.account === acct && c.account_name; })[0];
    if (hit) { return hit.account_name; }
    var m = cxMeta('last_push:' + acct);
    if (m && m.engine_account) { return m.engine_account; }
    return acct === 'abrt' ? 'ABRT' : acct.charAt(0).toUpperCase() + acct.slice(1);
  }
  function cxMeta(key) {
    var row = (CX.data && CX.data.meta || []).filter(function (r) { return r.key === key; })[0];
    if (!row) { return null; }
    if (key.indexOf('last_push:') === 0) { try { return JSON.parse(row.value); } catch (e) { return null; } }
    return row.value;
  }
  function cxIsWaiting(c) { return !cxStr(c.decision) && !Number(c.done); }
  function cxStatusOf(c) {
    if (c.sent_at) { return 'sent'; }
    if (cxStr(c.decision)) { return 'decided'; }
    return 'waiting';
  }
  function cxInStatus(c) {
    var s = CX.status;
    if (s === 'all') { return true; }
    if (s === 'team') { return !!Number(c.has_team); }
    return cxStatusOf(c) === s;
  }
  function cxPool(opts) {
    opts = opts || {};
    return (CX.data && CX.data.cases || []).filter(function (c) {
      if (!opts.anyAcct && CX.acct && CX.acct !== 'ALL' && c.account !== CX.acct) { return false; }
      if (!opts.anyNat && CX.nature !== 'ALL' && c.nature !== CX.nature) { return false; }
      if (!opts.anyStatus && !cxInStatus(c)) { return false; }
      return true;
    });
  }

  // ---------- boxes ----------
  function cxBox(on, label, count, attrs, small) {
    var c = count == null ? '' : '<span class="c' + (count ? '' : ' z') + '">' + count + '</span>';
    return '<span class="cx-box' + (on ? ' on' : '') + (small ? ' sm' : '') + '" ' + attrs + '>' + esc(label) + c + '</span>';
  }
  function cxPaintBoxes() {
    var all = CX.data ? CX.data.cases : [];
    var waitAll = all.filter(function (c) { return cxIsWaiting(c) && (CX.nature === 'ALL' || c.nature === CX.nature); });
    var ah = cxBox(CX.acct === 'ALL', 'All accounts', waitAll.length, 'data-cx-acct="ALL"');
    CX_ACCTS.forEach(function (a) {
      ah += cxBox(CX.acct === a, cxName(a), waitAll.filter(function (c) { return c.account === a; }).length, 'data-cx-acct="' + a + '"');
    });
    setHTML('cxAccts', ah);
    var poolN = cxPool({ anyNat: true, anyStatus: true });
    var nats = {};
    poolN.forEach(function (c) { var k = c.nature || 'OTHER'; nats[k] = nats[k] || { name: c.nature_name || k, n: 0, w: 0 }; nats[k].n++; if (cxIsWaiting(c)) { nats[k].w++; } });
    var keys = CX_NAT_ORDER.filter(function (k) { return nats[k]; }).concat(Object.keys(nats).filter(function (k) { return CX_NAT_ORDER.indexOf(k) < 0; }));
    var nh = cxBox(CX.nature === 'ALL', 'All kinds', poolN.filter(cxIsWaiting).length, 'data-cx-nat="ALL"', true);
    keys.forEach(function (k) { nh += cxBox(CX.nature === k, nats[k].name, nats[k].w, 'data-cx-nat="' + esc(k) + '"', true); });
    setHTML('cxNats', nh);
    var sh = '';
    CX_STATUS.forEach(function (s) {
      var n = cxPool({ anyStatus: true }).filter(function (c) { return s[0] === 'all' ? true : s[0] === 'team' ? !!Number(c.has_team) : cxStatusOf(c) === s[0]; }).length;
      sh += cxBox(CX.status === s[0], s[1], n, 'data-cx-status="' + s[0] + '"', true);
    });
    setHTML('cxStatus', sh);
    var wh = '';
    CX_WINDOWS.forEach(function (w) { wh += cxBox(CX.days === Number(w[0].slice(1)), w[1], null, 'data-cx-days="' + w[0].slice(1) + '"', true); });
    setHTML('cxWin', wh);
    var waiting = all.filter(cxIsWaiting).length, sent = all.filter(function (c) { return c.sent_at; }).length;
    var decided = all.filter(function (c) { return cxStr(c.decision) && !c.sent_at; }).length, team = all.filter(function (c) { return Number(c.has_team); }).length;
    var today = CX.data ? CX.data.today : '';
    var todayN = all.filter(function (c) { return c.day === today; }).length;
    setHTML('cxTiles',
      '<div class="cx-tile"><div class="n">' + waiting + '</div><div class="t">waiting for you</div></div>' +
      '<div class="cx-tile"><div class="n">' + todayN + '</div><div class="t">enquiries today</div></div>' +
      '<div class="cx-tile"><div class="n">' + all.length + '</div><div class="t">in the window</div></div>' +
      '<div class="cx-tile"><div class="n">' + team + '</div><div class="t">answered by the team</div></div>' +
      '<div class="cx-tile"><div class="n">' + decided + '</div><div class="t">decided here</div></div>' +
      '<div class="cx-tile"><div class="n">' + sent + '</div><div class="t">sent from here</div></div>');
  }

  // ---------- the queue: one open enquiry, the rest as rows ----------
  function cxPaintQueue() {
    var box = $('cxQueue');
    if (!box) { return; }
    if (!CX.acct) {
      box.innerHTML = '<div class="cx-hint">Press an account box (or All accounts) to start. The enquiries open one at a time; finish one and the next comes up.</div>';
      return;
    }
    var pool = cxPool();
    if (!pool.length) {
      box.innerHTML = '<div class="cx-hint">Nothing in this pick — ' + esc(CX_STATUS.filter(function (s) { return s[0] === CX.status; })[0][1].toLowerCase()) + ', ' + esc(CX.acct === 'ALL' ? 'all accounts' : cxName(CX.acct)) + ', ' + esc(CX.nature === 'ALL' ? 'every kind' : (pool[0] && pool[0].nature_name) || CX.nature) + '. Press another box.</div>';
      return;
    }
    var cur = pool.filter(function (c) { return c.case_key === CX.open; })[0] || pool[0];
    CX.open = cur.case_key;
    var rest = pool.filter(function (c) { return c.case_key !== cur.case_key; });
    var shown = CX.more ? rest : rest.slice(0, 12);
    var html = '<div class="cx-case" id="cxCard" data-key="' + esc(cur.case_key) + '">' + cxCardShell(cur) + '</div>';
    if (rest.length) {
      html += '<div class="cx-next"><h4>Next in this pick · ' + rest.length + '</h4>' + shown.map(cxRow).join('') +
        (rest.length > shown.length ? '<span class="cx-box sm" data-cx-more="1">Show all ' + rest.length + '</span>' : '') + '</div>';
    }
    box.innerHTML = html;
    cxLoadDetail(cur.case_key);
  }
  function cxRow(c) {
    return '<div class="cx-rowi" data-cx-open="' + esc(c.case_key) + '">' +
      (c.item_image ? '<img src="' + esc(c.item_image) + '" alt="">' : '<span style="width:34px"></span>') +
      '<span class="pill">' + esc(cxName(c.account)) + '</span><span class="pill">' + esc(cxUk(c.at)) + '</span><span class="pill">' + esc(c.nature_name || c.nature) + '</span>' +
      '<span class="s">' + esc(c.snippet || '') + '</span>' +
      (Number(c.has_team) ? '<span class="pill" style="background:var(--ok-soft);color:var(--ok)">team replied</span>' : '') +
      (c.sent_at ? '<span class="pill" style="background:var(--ok);color:#fff">sent</span>' : cxStr(c.decision) ? '<span class="pill" style="background:var(--warn-soft);color:var(--warn)">' + esc(c.decision) + '</span>' : '') +
      '</div>';
  }
  function cxCardShell(c) {
    return '<div class="cx-head"><span class="pill">' + esc(cxName(c.account)) + '</span><span>' + esc(cxUk(c.at)) + ' UK</span>' +
      '<span class="pill nat">' + esc(c.nature_name || c.nature) + '</span><span class="pill act">' + esc(c.action || '') + '</span>' +
      (Number(c.has_team) ? '<span class="pill team">team has replied</span>' : '<span class="pill">no team reply yet</span>') +
      (c.sent_at ? '<span class="pill sent">sent from here</span>' : cxStr(c.decision) ? '<span class="pill dec">' + esc(c.decision) + '</span>' : '') +
      '<span style="margin-left:auto;color:var(--text-3);font-size:11.5px">buyer ' + esc(c.buyer) + '</span></div>' +
      '<div id="cxDetail"><div class="spinner"></div></div>';
  }
  function cxLoadDetail(key) {
    var paint = function (d) { if (CX.open === key && $('cxDetail')) { $('cxDetail').innerHTML = cxDetailHtml(d); cxWireCard(d); } };
    if (CX.det[key]) { paint(CX.det[key]); return; }
    api('csShadowCase', { case_key: key }).then(function (d) { CX.det[key] = d; paint(d); })
      .catch(function (e) { if ($('cxDetail')) { $('cxDetail').innerHTML = '<div class="cx-hint">Could not load this enquiry: ' + esc((e && e.message) || e) + '</div>'; } });
  }
  function cxFacts(ev) {
    ev = ev || {};
    var parts = [];
    if (ev.order_id) { parts.push('order ' + ev.order_id); } else { parts.push('no order on file (pre-sale)'); }
    if (ev.variation) { parts.push(ev.variation); }
    if (ev.price) { parts.push('£' + ev.price); }
    if (ev.dispatched) { parts.push('dispatched ' + (ev.shipped_on || '')); } else if (ev.order_id) { parts.push('not dispatched'); }
    if (ev.edd) { parts.push('estimated ' + ev.edd + (ev.days_past_edd > 0 ? ' (' + ev.days_past_edd + ' days past)' : '')); }
    if (ev.tracking) { parts.push((ev.carrier || 'tracking') + ' ' + ev.tracking); }
    if (ev.scan) { parts.push('scan: ' + ev.scan + (ev.scan_when ? ' (' + ev.scan_when + ')' : '')); }
    if (ev.sheet_status) { parts.push('sheet: ' + ev.sheet_status); }
    if (ev.address_match === false) { parts.push('ADDRESS DIFFERS between eBay and the sheet'); }
    if (ev.open_return) { parts.push('open return'); }
    if (ev.days_since_order != null) { parts.push(ev.days_since_order + ' days since order'); }
    return parts.join(' · ');
  }
  function cxDetailHtml(d) {
    var hist = d.history || [];
    var idx = -1;
    hist.forEach(function (m, i) { if (m.dir === 'in' && m.at === d.at) { idx = i; } });
    if (idx < 0) { idx = hist.length - 1; while (idx > 0 && hist[idx].dir !== 'in') { idx--; } }
    var before = hist.slice(0, Math.max(0, idx)), now = hist[idx], after = hist.slice(idx + 1);
    var msg = function (m, cls) {
      return '<div class="cx-msg ' + (m.dir === 'in' ? 'in' : 'out') + (cls || '') + '"><div class="w">' + (m.dir === 'in' ? 'Buyer' : 'Team') + ' · ' + esc(cxUk(m.at)) + (m.subject && m.dir === 'in' ? ' · ' + esc(m.subject) : '') + '</div>' + esc(m.body || '') + '</div>';
    };
    var conv = '';
    if (before.length) { conv += '<details class="cx-earlier"><summary>Earlier in this conversation · ' + before.length + ' message' + (before.length === 1 ? '' : 's') + '</summary>' + before.map(function (m) { return msg(m); }).join('') + '</details>'; }
    conv += now ? msg(now, ' now') : '<div class="cx-msg in now"><div class="w">Buyer · ' + esc(cxUk(d.at)) + '</div>' + esc(d.buyer_msg || '') + '</div>';
    if (after.length) { conv += after.map(function (m) { return msg(m); }).join(''); }
    var team = d.team ? '<div class="cx-team"><b>Team’s actual reply</b> · ' + esc(cxUk(d.team.at)) + (d.team.gap_h != null ? ' · after ' + esc(d.team.gap_h) + ' h' : '') +
      '<pre>' + esc(d.team.body || '') + '</pre><div class="v">' + esc(d.team.verdict || '') + '</div>' +
      (d.team.marks && d.team.marks.length ? '<div style="color:var(--text-2);margin-top:4px">' + esc(d.team.marks.join(' · ')) + '</div>' : '') + '</div>' : '';
    var text = d.final_text || d.draft || '';
    var decided = cxStr(d.decision);
    var status = '';
    if (d.sent_at) { status = '<div class="cx-done sent">Sent to the buyer ' + esc(cxUk(d.sent_at)) + ' — ' + esc(d.sent_detail || '') + '</div>'; }
    else if (decided) { status = '<div class="cx-done">' + esc(decided.charAt(0).toUpperCase() + decided.slice(1)) + ' by ' + esc(d.decided_by || '') + ' · ' + esc(cxUk(d.decided_at)) + (d.note ? ' · ' + esc(d.note) : '') + (d.policy_id ? ' · policy #' + d.policy_id : '') + (d.sent_detail && d.sent_detail.indexOf('failed') === 0 ? ' · <span style="color:var(--bad)">' + esc(d.sent_detail) + '</span>' : '') + '</div>'; }
    else if (d.sent_detail && d.sent_detail.indexOf('failed') === 0) { status = '<div class="cx-done" style="color:var(--bad)">' + esc(d.sent_detail) + '</div>'; }
    var acts = '';
    if (!d.sent_at) {
      acts = (d.team ? '<div class="cx-hand">⚠ The team has already answered this one (above). Execute would send the buyer a second reply.</div>' : '') +
        '<div class="cx-acts">' +
        (decided ? '' : '<button class="cx-btn ok" data-cx-act="approve">Approve</button>') +
        '<button class="cx-btn amend" data-cx-act="amend">' + (decided ? 'Amend' : 'Amend &amp; approve') + '</button>' +
        (decided && decided !== 'rejected' ? '' : '') +
        (decided ? '' : '<button class="cx-btn bad" data-cx-act="reject">Reject</button>') +
        (decided !== 'rejected' ? '<button class="cx-btn exec" data-cx-act="execute">Execute · send to buyer</button>' : '') +
        (decided ? '<button class="cx-btn" data-cx-act="reopen">Reopen</button>' : '') +
        '<button class="cx-btn" data-cx-act="skip">Skip · next</button>' +
        '</div>' +
        '<div class="cx-pol" id="cxPol" style="display:none">' +
        '<label><input type="checkbox" id="cxPolOn" checked> Keep this reply as my policy for <b>' + esc(d.nature_name || d.nature) + '</b> enquiries</label>' +
        '<div class="cx-row" style="margin-top:8px"><span class="cx-box sm on" data-cx-scope="all">All accounts</span><span class="cx-box sm" data-cx-scope="account">' + esc(cxName(d.account)) + ' only</span>' +
        '<span class="cx-box sm" data-cx-byact="0">Any wording of this kind</span><span class="cx-box sm" data-cx-byact="1">Only when the system picks ' + esc(d.action || '') + '</span></div>' +
        '<input type="text" id="cxPolText" placeholder="One line on what the policy says" value="' + esc('For ' + (d.nature_name || d.nature) + ' enquiries, reply in these words.') + '">' +
        '<div class="cx-acts"><button class="cx-btn amend" data-cx-act="amend-save">Save amendment' + (decided ? '' : ' &amp; approve') + '</button><button class="cx-btn" data-cx-act="amend-cancel">Cancel</button></div></div>' +
        '<div class="cx-pol" id="cxRej" style="display:none"><input type="text" id="cxRejNote" placeholder="Why it is rejected (optional)"><div class="cx-acts"><button class="cx-btn bad" data-cx-act="reject-save">Reject this reply</button><button class="cx-btn" data-cx-act="reject-cancel">Cancel</button></div></div>';
    } else {
      acts = '<div class="cx-acts"><button class="cx-btn" data-cx-act="skip">Next</button></div>';
    }
    return '<div class="cx-item">' + (d.item_image ? '<img src="' + esc(d.item_image) + '" alt="">' : '') +
      '<div><div class="tt">' + (d.item_url ? '<a href="' + esc(d.item_url) + '" target="_blank" rel="noopener">' + esc(d.item_title || d.item_id) + '</a>' : esc(d.item_title || d.item_id)) + '</div>' +
      '<div class="meta">' + esc(cxFacts(d.evidence)) + '</div></div></div>' +
      '<div class="cx-grid"><div class="cx-sec"><h4>The conversation</h4>' + conv + '</div>' +
      '<div class="cx-sec"><h4>' + (d.sent_at ? 'What was sent' : 'My reply, as I would send it') + '</h4>' +
      '<textarea class="cx-ta" id="cxText"' + (d.sent_at ? ' readonly' : '') + '>' + esc(text) + '</textarea>' +
      '<div class="cx-why"><b>Why this line:</b> ' + esc(d.why || '') + (d.policy_id ? ' · <b>owner policy #' + d.policy_id + '</b>' : '') + '</div>' +
      ((d.handoff || []).length ? '<div class="cx-hand">' + (d.handoff || []).map(function (h) { return '⚠ ' + esc(h); }).join('<br>') + '</div>' : '') +
      team + status + acts + '</div></div>';
  }

  // ---------- actions ----------
  function cxCur() { return CX.det[CX.open]; }
  function cxAfter(advance) {
    CX.det = {};
    return cxLoad(true).then(function () { if (advance) { CX.open = null; } cxPaintQueue(); });
  }
  function cxDecide(decision, extra) {
    var d = cxCur(); if (!d) { return; }
    var ta = $('cxText');
    var payload = Object.assign({ case_key: d.case_key, decision: decision, text: ta ? ta.value : '' }, extra || {});
    cxBusy(true);
    return api('csShadowDecide', payload).then(function (r) {
      toast(decision === 'approve' ? 'Approved' : decision === 'amend' ? ('Amendment saved' + (r && r.policy_id ? ' · policy #' + r.policy_id : '')) : decision === 'reject' ? 'Rejected' : decision === 'reopen' ? 'Reopened' : 'Done');
      return cxAfter(decision !== 'reopen');
    }).catch(function (e) { toast(String((e && e.message) || e)); }).then(function () { cxBusy(false); });
  }
  function cxExecute() {
    var d = cxCur(); if (!d) { return; }
    var ta = $('cxText');
    var text = ta ? ta.value.trim() : '';
    if (!text) { toast('Write the reply first'); return; }
    if (!window.confirm('Send this reply to ' + d.buyer + ' on ' + cxName(d.account) + ' through eBay now?' + (d.team ? '\n\nNOTE: the team has already replied to this enquiry; this would be a second message.' : '') + '\n\n' + text.slice(0, 400) + (text.length > 400 ? '…' : ''))) { return; }
    cxBusy(true);
    api('csShadowExecute', { case_key: d.case_key, text: text }).then(function (r) {
      toast('Sent — ' + ((r && r.detail) || 'eBay accepted it'));
      return cxAfter(true);
    }).catch(function (e) { toast(String((e && e.message) || e)); CX.det = {}; cxPaintQueue(); }).then(function () { cxBusy(false); });
  }
  function cxBusy(on) {
    var card = $('cxCard'); if (!card) { return; }
    Array.prototype.forEach.call(card.querySelectorAll('button'), function (b) { b.disabled = !!on; });
  }
  function cxWireCard(d) {
    var card = $('cxCard'); if (!card) { return; }
    var pol = { scope: 'all', byact: 0 };
    card.onclick = function (ev) {
      var t = ev.target.closest('[data-cx-act],[data-cx-scope],[data-cx-byact]');
      if (!t) { return; }
      if (t.hasAttribute('data-cx-scope')) {
        pol.scope = t.getAttribute('data-cx-scope');
        Array.prototype.forEach.call(card.querySelectorAll('[data-cx-scope]'), function (x) { x.classList.toggle('on', x === t); });
        return;
      }
      if (t.hasAttribute('data-cx-byact')) {
        pol.byact = Number(t.getAttribute('data-cx-byact'));
        Array.prototype.forEach.call(card.querySelectorAll('[data-cx-byact]'), function (x) { x.classList.toggle('on', x === t); });
        return;
      }
      var act = t.getAttribute('data-cx-act');
      if (act === 'approve') { cxDecide('approve'); }
      else if (act === 'amend') { $('cxPol').style.display = ''; $('cxRej').style.display = 'none'; var ta = $('cxText'); if (ta) { ta.focus(); } }
      else if (act === 'amend-cancel') { $('cxPol').style.display = 'none'; }
      else if (act === 'amend-save') {
        var on = $('cxPolOn') && $('cxPolOn').checked;
        cxDecide('amend', { policy: !!on, scope: pol.scope, by_action: !!pol.byact, statement: $('cxPolText') ? $('cxPolText').value : '' });
      }
      else if (act === 'reject') { $('cxRej').style.display = ''; $('cxPol').style.display = 'none'; }
      else if (act === 'reject-cancel') { $('cxRej').style.display = 'none'; }
      else if (act === 'reject-save') { cxDecide('reject', { note: $('cxRejNote') ? $('cxRejNote').value : '' }); }
      else if (act === 'execute') { cxExecute(); }
      else if (act === 'reopen') { cxDecide('reopen'); }
      else if (act === 'skip') {
        var pool = cxPool(); var i = -1;
        pool.forEach(function (c, k) { if (c.case_key === CX.open) { i = k; } });
        CX.open = pool.length ? pool[(i + 1) % pool.length].case_key : null;
        cxPaintQueue();
      }
    };
    Array.prototype.forEach.call(card.querySelectorAll('[data-cx-byact]'), function (x) { x.classList.toggle('on', x.getAttribute('data-cx-byact') === '0'); });
  }

  // ---------- understanding + policies ----------
  function cxMd(md) {
    var lines = cxStr(md).replace(/\r/g, '').split('\n'), out = [], list = null, tbl = null;
    var inline = function (s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>'); };
    var flush = function () { if (list) { out.push('<ul>' + list.join('') + '</ul>'); list = null; } if (tbl) { out.push(tbl.length ? '<table>' + tbl.join('') + '</table>' : ''); tbl = null; } };
    lines.forEach(function (ln) {
      if (/^\s*\|/.test(ln)) {
        if (!tbl) { tbl = []; }
        var cells = ln.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); });
        if (cells.every(function (c) { return /^:?-{2,}:?$/.test(c); })) { return; }
        var tag = tbl.length ? 'td' : 'th';
        tbl.push('<tr>' + cells.map(function (c) { return '<' + tag + '>' + inline(c) + '</' + tag + '>'; }).join('') + '</tr>');
        return;
      }
      if (tbl) { flush(); }
      var h = /^(#{1,4})\s+(.*)$/.exec(ln);
      if (h) { flush(); out.push('<h3>' + inline(h[2]) + '</h3>'); return; }
      var li = /^\s*[-*]\s+(.*)$/.exec(ln);
      if (li) { if (!list) { list = []; } list.push('<li>' + inline(li[1]) + '</li>'); return; }
      if (!ln.trim()) { flush(); return; }
      if (list) { list[list.length - 1] = list[list.length - 1].replace(/<\/li>$/, ' ' + inline(ln.trim()) + '</li>'); return; }
      out.push('<p>' + inline(ln) + '</p>');
    });
    flush();
    return out.join('');
  }
  function cxPaintUnd() {
    var und = cxMeta('understanding_md') || '';
    var pols = (CX.data && CX.data.policies) || [];
    var ph = pols.length ? pols.map(function (p) {
      return '<div class="p' + (Number(p.active) ? '' : ' off') + '"><b>#' + p.id + '</b> · ' + esc(p.nature) + (p.action ? ' · ' + esc(p.action) : '') + ' · ' + esc(p.account ? cxName(p.account) + ' only' : 'all accounts') + ' · ' + esc(cxUk(p.created_at)) +
        ' <span class="cx-box sm" data-cx-pol="' + p.id + '" data-cx-polon="' + (Number(p.active) ? 0 : 1) + '" style="float:right">' + (Number(p.active) ? 'Switch off' : 'Switch on') + '</span>' +
        '<div style="margin-top:4px">' + esc(p.statement || '') + '</div><pre>' + esc(p.template || '') + '</pre></div>';
    }).join('') : '<div class="cx-hint" style="padding:8px 0">No policy yet. Amend a reply and tick “Keep this reply as my policy” — from then on the responder drafts that kind of enquiry in your words.</div>';
    var pushes = CX_ACCTS.map(function (a) { var m = cxMeta('last_push:' + a); return m ? esc(cxName(a)) + ' ' + esc(cxUk(m.at)) : esc(cxName(a)) + ' not yet'; }).join(' · ');
    setHTML('cxUnd',
      '<details><summary>Your policies · ' + pols.filter(function (p) { return Number(p.active); }).length + ' active</summary><div class="cx-plist">' + ph + '</div></details>' +
      '<details><summary>What I understand so far, and how I respond</summary><div class="cx-und">' + (und ? cxMd(und) : '<p>Not written yet.</p>') + '</div></details>' +
      '<div class="cx-why" style="margin-top:10px">Last hand-over from the responder: ' + pushes + '. Replies sent from this page: ' + (CX.data && CX.data.live ? '<b style="color:var(--ok)">armed</b>' : '<b style="color:var(--bad)">switched off</b>') + '.</div>');
  }

  // ---------- load ----------
  function cxLoad(quiet) {
    if (!quiet) { setHTML('cxQueue', '<div class="spinner"></div>'); }
    CX.loading = true;
    return api('csShadowBoard', { days: CX.days }).then(function (d) {
      CX.data = d; CX.loading = false;
      cxPaintBoxes(); cxPaintUnd();
      if (!quiet) { cxPaintQueue(); }
    }).catch(function (e) {
      CX.loading = false;
      setHTML('cxQueue', '<div class="cx-hint">Could not load: ' + esc((e && e.message) || e) + '</div>');
    });
  }

  VIEWS.csShadow = {
    label: 'eBay Customer Service',
    order: 11.5,
    roles: CX_ROLES,
    icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
    render: function () {
      return '<div id="cxRoot"><div class="hgroup enter d1"><h1>eBay <span class="goldtext">Customer Service</span></h1>' +
        '<span class="sub">Every buyer enquiry on every account, read through eBay’s API · the reply I would send beside the team’s · approve, amend, reject or execute</span>' +
        '<button class="minibtn" id="cxRefresh" style="margin-left:auto">Refresh</button></div>' +
        '<div class="card enter d2"><div class="bd">' +
        '<div class="cx-tiles" id="cxTiles"></div>' +
        '<div class="cx-lbl">Account</div><div class="cx-row" id="cxAccts"></div>' +
        '<div class="cx-lbl">Kind of enquiry</div><div class="cx-row" id="cxNats"></div>' +
        '<div class="cx-lbl">Which ones</div><div class="cx-row" id="cxStatus"></div>' +
        '<div class="cx-lbl">Window</div><div class="cx-row" id="cxWin"></div>' +
        '</div></div>' +
        '<div id="cxQueue"></div>' +
        '<div class="card enter d3" style="margin-top:16px"><div class="bd" id="cxUnd"></div></div></div>';
    },
    init: function () {
      CX.open = null; CX.det = {}; CX.more = false;
      var rf = $('cxRefresh'); if (rf) { rf.onclick = function () { CX.det = {}; cxLoad(false); }; }
      var root = $('cxRoot');
      if (!root) { return; }
      root.onclick = function (ev) {
        var t = ev.target.closest('[data-cx-acct],[data-cx-nat],[data-cx-status],[data-cx-days],[data-cx-open],[data-cx-more],[data-cx-pol]');
        if (!t) { return; }
        if (t.hasAttribute('data-cx-acct')) { CX.acct = t.getAttribute('data-cx-acct'); CX.open = null; CX.more = false; cxPaintBoxes(); cxPaintQueue(); }
        else if (t.hasAttribute('data-cx-nat')) { CX.nature = t.getAttribute('data-cx-nat'); CX.open = null; CX.more = false; cxPaintBoxes(); if (CX.acct) { cxPaintQueue(); } }
        else if (t.hasAttribute('data-cx-status')) { CX.status = t.getAttribute('data-cx-status'); CX.open = null; CX.more = false; cxPaintBoxes(); if (CX.acct) { cxPaintQueue(); } }
        else if (t.hasAttribute('data-cx-days')) { CX.days = Number(t.getAttribute('data-cx-days')) || 7; CX.open = null; CX.det = {}; cxLoad(!!CX.acct).then(function () { if (CX.acct) { cxPaintQueue(); } }); }
        else if (t.hasAttribute('data-cx-open')) { CX.open = t.getAttribute('data-cx-open'); cxPaintQueue(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
        else if (t.hasAttribute('data-cx-more')) { CX.more = true; cxPaintQueue(); }
        else if (t.hasAttribute('data-cx-pol')) {
          api('csShadowPolicySet', { id: Number(t.getAttribute('data-cx-pol')), active: t.getAttribute('data-cx-polon') === '1' })
            .then(function () { toast('Policy updated'); return cxLoad(true); }).catch(function (e) { toast(String((e && e.message) || e)); });
        }
      };
      cxLoad(false);
    }
  };
})();

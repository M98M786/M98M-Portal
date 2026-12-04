/* view-csShadow.js — eBay Customer Service (owner, 4 Dec 2026; reworked the same evening). Every buyer enquiry on
 * every account, read through eBay's API by the shadow responder (m98m-profit tools/cs_shadow_live.py, a tick
 * every 15 minutes), with the whole conversation, two or three replies the responder would send, and the team's
 * actual reply when one exists. Management presses an account, opens one, three or five enquiries at a time and
 * works them: Save an edit (stays pending) · Approve (fixes the text; may be kept as a standing POLICY, from which
 * the responder drafts that kind of enquiry from then on) · Reject · Done · Send to buyer (only an approved reply;
 * the Engine sends exactly that text in the buyer's eBay thread after a confirm). Charts: enquiries per day,
 * by kind, account × kind, and how the team is answering. Engine: csShadowBoard · csShadowCase · csShadowDecide ·
 * csShadowExecute · csShadowPolicySet. Management / Ops Head only — the Engine refuses everyone else. */
(function () {
  'use strict';

  var CX_ROLES = ['Management', 'Ops Head'];
  var CX_ACCTS = ['hasib', 'saif', 'hafiza', 'amna', 'azhar', 'abrt'];
  var CX_NAT_ORDER = ['WIMO', 'POD', 'FAULT', 'DAMAGE', 'WRONG', 'NAD', 'RETURN', 'CANCEL', 'PRESALE', 'POSTSALE_Q', 'INVOICE', 'FEEDBACK', 'ACK', 'OTHER'];
  var CX_WINDOWS = [[1, 'Today'], [2, 'Since yesterday'], [3, '3 days'], [7, '7 days'], [14, '14 days'], [30, '30 days']];
  var CX_STATUS = [
    ['needs', 'Needs a reply', 'nobody has answered the buyer yet', 'bad'],
    ['team', 'Team answered', 'the team replied; your verdict on it', 'blue'],
    ['edited', 'Edited, not approved', 'you saved a reply and left it pending', 'warn'],
    ['approved', 'Approved, not sent', 'ready: press Send to buyer', 'gold'],
    ['sent', 'Sent from here', 'went to the buyer through eBay', 'ok'],
    ['closed', 'Closed', 'rejected or marked done', 'dim'],
    ['all', 'Everything', 'every enquiry in the window', 'dim']];
  var CX_TONE = { bad: 'var(--bad)', blue: 'var(--blue)', warn: 'var(--warn)', gold: 'var(--gold-a)', ok: 'var(--ok)', dim: 'var(--text-3)' };
  var CX_GRADE = { same: ['same line as the rule', 'var(--ok)'], breach: ['against a rule', 'var(--bad)'], long: ['long where short would do', 'var(--warn)'], unmatched: ['not matched to a rule', 'var(--text-3)'] };

  VIEW_CSS.push(
    '.cx-top{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:12px;color:var(--text-2);margin:0 0 12px}.cx-top b{color:var(--text)}.cx-top .dot{width:8px;height:8px;border-radius:50%;background:var(--ok);display:inline-block;margin-right:5px}.cx-top .dot.off{background:var(--bad)}' +
    '.cx-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:14px}' +
    '.cx-kpi{background:linear-gradient(180deg,var(--panel-2),var(--panel));border:1px solid var(--gold-line);border-radius:14px;padding:12px 14px;position:relative;overflow:hidden;cursor:pointer;transition:border-color .15s,transform .15s}' +
    '.cx-kpi::after{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:var(--tone,var(--gold-b));opacity:.75}' +
    '.cx-kpi:hover{border-color:var(--gold-a);transform:translateY(-1px)}.cx-kpi.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset;background:linear-gradient(180deg,rgba(233,169,60,.14),var(--panel))}' +
    '.cx-kpi .l{font-size:10px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:var(--text-3)}.cx-kpi .v{font-size:clamp(20px,1.9vw,26px);font-weight:900;margin-top:5px;font-variant-numeric:tabular-nums;color:var(--tone,var(--text))}.cx-kpi .s{font-size:10.5px;color:var(--text-3);margin-top:2px;line-height:1.3}' +
    '.cx-lbl{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin:12px 0 6px;display:flex;align-items:center;gap:10px}.cx-lbl .r{margin-left:auto;text-transform:none;letter-spacing:0;font-weight:700;color:var(--text-3)}' +
    '.cx-accts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}' +
    '.cx-acct{border:1px solid var(--gold-line-hi);border-radius:14px;padding:10px 12px;cursor:pointer;background:var(--panel);transition:all .15s;user-select:none;position:relative}' +
    '.cx-acct:hover{border-color:var(--gold-a)}.cx-acct.on{background:linear-gradient(135deg,rgba(233,169,60,.22),rgba(233,169,60,.05));border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.cx-acct .nm{font-weight:800;font-size:12.5px;color:var(--text)}.cx-acct .big{font-size:24px;font-weight:900;letter-spacing:-.02em;margin-top:2px;color:var(--bad);font-variant-numeric:tabular-nums}.cx-acct .big.z{color:var(--text-3)}.cx-acct .big small{font-size:10px;font-weight:700;color:var(--text-3);margin-left:5px;letter-spacing:0}' +
    '.cx-acct .sm{font-size:10.5px;color:var(--text-3);margin-top:1px;line-height:1.4}.cx-acct .sm b{color:var(--text-2)}' +
    '.cx-mini{display:flex;height:5px;border-radius:3px;overflow:hidden;margin-top:7px;background:rgba(255,255,255,.06)}.cx-mini i{display:block;height:100%}' +
    '.cx-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
    '.cx-box{border:1px solid var(--gold-line-hi);border-radius:12px;padding:9px 14px;font-weight:800;font-size:12.5px;cursor:pointer;background:var(--panel);color:var(--text-2);transition:all .15s;user-select:none}' +
    '.cx-box:hover{border-color:var(--blue);color:var(--blue-2)}' +
    '.cx-box.on{background:linear-gradient(135deg,rgba(233,169,60,.22),rgba(233,169,60,.06));border-color:var(--gold-a);color:var(--text)}' +
    '.cx-box .c{display:inline-block;min-width:20px;text-align:center;margin-left:8px;padding:1px 7px;border-radius:99px;background:var(--bad-soft);color:var(--bad);font-size:11px}.cx-box .c.z{background:var(--panel-2);color:var(--text-3)}' +
    '.cx-box.sm{padding:6px 11px;font-size:11.5px}' +
    '.cx-hint{color:var(--text-2);font-weight:700;padding:18px 0;font-size:13px;line-height:1.5}' +
    /* charts */
    '.cx-split{display:grid;grid-template-columns:1.35fr 1fr;gap:12px}@media(max-width:980px){.cx-split{grid-template-columns:1fr}}' +
    '.cx-cbox{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel);padding:10px 12px;min-width:0}.cx-cbox .ct{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--text-3);margin-bottom:6px;display:flex;gap:8px;align-items:center}.cx-cbox .ct .r{margin-left:auto;text-transform:none;letter-spacing:0;font-weight:700}' +
    '.cx-cbox svg{width:100%;height:auto;display:block}.cx-cbox .ax{font-size:9.5px;fill:#66707c}.cx-cbox g[data-cx-day]{cursor:pointer}.cx-cbox g[data-cx-day]:hover rect.bg{fill:rgba(233,169,60,.08)}' +
    '.cx-legend{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11px;color:var(--text-2);margin:6px 0 0}.cx-legend i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px;vertical-align:-1px}.cx-legend b{color:var(--text)}' +
    '.cx-journey{display:flex;flex-direction:column;gap:3px}.cx-j{display:grid;grid-template-columns:150px 1fr 96px;gap:10px;align-items:center;border:1px solid transparent;border-radius:9px;padding:4px 8px;cursor:pointer;background:none;font:inherit;color:inherit;text-align:left;width:100%}' +
    '.cx-j:hover{border-color:var(--gold-line);background:rgba(233,169,60,.04)}.cx-j.on{border-color:var(--gold-a);background:rgba(233,169,60,.08)}' +
    '.cx-j .jl{font-size:12px;font-weight:800;color:var(--text);line-height:1.15}.cx-j .jl small{display:block;font-size:10px;font-weight:700;color:var(--text-3);margin-top:1px}.cx-j .jb{height:16px;border-radius:5px;background:rgba(255,255,255,.05);overflow:hidden;display:flex}.cx-j .jb i{display:block;height:100%;transition:width .25s}.cx-j .jn{font-size:13px;font-weight:900;color:var(--text);text-align:right;font-variant-numeric:tabular-nums}.cx-j .jn small{font-size:10px;color:var(--bad);font-weight:800;margin-left:4px}' +
    '.cx-heat{display:grid;gap:3px;font-size:11px;margin-top:4px}.cx-heat .h{font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.03em;color:var(--text-3);padding:2px 4px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cx-heat .rl{font-size:11px;font-weight:800;color:var(--text-2);padding:0 6px;display:flex;align-items:center}' +
    '.cx-heat .cell{border-radius:6px;padding:6px 4px;text-align:center;font-weight:800;color:var(--text);cursor:pointer;border:1px solid transparent;font-variant-numeric:tabular-nums}.cx-heat .cell:hover{border-color:var(--gold-a)}.cx-heat .cell.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}.cx-heat .cell.z{color:var(--text-3)}' +
    '.cx-team-tbl{width:100%;border-collapse:collapse;font-size:11.5px;margin-top:4px}.cx-team-tbl td{padding:5px 6px;border-bottom:1px solid rgba(255,255,255,.05);vertical-align:middle}.cx-team-tbl td.n{text-align:right;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}.cx-team-tbl td.nm{font-weight:800;color:var(--text);white-space:nowrap}' +
    '.cx-stack{display:flex;height:12px;border-radius:6px;overflow:hidden;background:rgba(255,255,255,.06);min-width:120px}.cx-stack i{display:block;height:100%}' +
    /* queue */
    '.cx-qhead{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:16px 0 8px}.cx-qhead h3{margin:0;font-size:16px;font-weight:900}.cx-qhead .d{font-size:12px;color:var(--text-3);font-weight:700}' +
    '.cx-case{border:1px solid var(--gold-a);border-radius:14px;background:linear-gradient(180deg,rgba(233,169,60,.07),rgba(233,169,60,.015) 80px,var(--panel));padding:16px 18px;margin-top:12px;animation:cxIn .25s ease-out}@keyframes cxIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
    '.cx-case.sent{border-color:var(--ok)}.cx-case.closed{border-color:var(--gold-line-hi);opacity:.85}' +
    '.cx-head{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12.5px;color:var(--text-2)}.cx-head .pill{background:var(--panel-2);color:var(--text)}.cx-head .pill.nat{background:var(--blue-soft);color:var(--blue-2)}.cx-head .pill.act{background:rgba(233,169,60,.15);color:var(--gold-a)}.cx-head .pill.team{background:var(--ok-soft);color:var(--ok)}.cx-head .pill.dec{background:var(--warn-soft);color:var(--warn)}.cx-head .pill.sent{background:var(--ok);color:#fff}.cx-head .pill.need{background:var(--bad-soft);color:var(--bad)}' +
    '.cx-head .x{margin-left:auto;background:none;border:1px solid var(--gold-line);color:var(--text-2);border-radius:99px;padding:4px 10px;font:inherit;font-size:11px;font-weight:800;cursor:pointer}.cx-head .x:hover{border-color:var(--gold-a);color:var(--text)}' +
    '.cx-item{display:flex;gap:12px;align-items:flex-start;margin:12px 0;padding:10px 12px;border:1px solid var(--gold-line);border-radius:12px;background:var(--panel-2)}.cx-item img{width:56px;height:56px;object-fit:cover;border-radius:8px;background:#fff;flex:none}.cx-item .tt{font-weight:800;font-size:13px}.cx-item .meta{font-size:12px;color:var(--text-2);margin-top:3px;line-height:1.5}' +
    '.cx-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:8px}@media(max-width:980px){.cx-grid{grid-template-columns:1fr}}.cx-sec{min-width:0}' +
    '.cx-sec h4{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin:8px 0 6px}' +
    '.cx-msg{border-left:3px solid var(--gold-line-hi);padding:6px 10px;margin:6px 0;font-size:12.5px;white-space:pre-wrap;word-break:break-word;background:var(--panel-2);border-radius:0 8px 8px 0}.cx-msg.in{border-left-color:var(--blue)}.cx-msg.in.now{border-left-color:var(--bad);background:var(--bad-soft)}.cx-msg.out{border-left-color:var(--ok)}' +
    '.cx-msg .w{font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-3);margin-bottom:3px}.cx-msg.in.now .w{color:var(--bad)}' +
    '.cx-earlier summary{cursor:pointer;font-size:12px;font-weight:700;color:var(--text-2);padding:4px 0}' +
    '.cx-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin:0 0 8px}' +
    '.cx-opt{border:1px solid var(--gold-line-hi);border-radius:12px;padding:9px 11px;cursor:pointer;background:var(--panel);transition:all .15s;position:relative}.cx-opt:hover{border-color:var(--blue)}.cx-opt.on{border-color:var(--gold-a);background:linear-gradient(135deg,rgba(233,169,60,.2),rgba(233,169,60,.05));box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.cx-opt .k{font-size:9.5px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--gold-a)}.cx-opt .k i{display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;background:var(--gold-a);color:#1a1200;font-style:normal;font-size:10px;margin-right:6px}.cx-opt .t{font-size:12px;font-weight:800;color:var(--text);margin-top:3px;line-height:1.3}.cx-opt .p{font-size:11px;color:var(--text-3);margin-top:4px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.cx-opt.empty .t{color:var(--text-3)}' +
    '.cx-ta{width:100%;min-height:190px;border:1px solid var(--gold-line-hi);border-radius:10px;background:var(--panel-2);color:var(--text);padding:10px 12px;font:inherit;font-size:13px;line-height:1.5;resize:vertical}.cx-ta:focus{border-color:var(--gold-a);outline:none}.cx-ta.dirty{border-color:var(--warn)}' +
    '.cx-why{font-size:12px;color:var(--text-2);margin:6px 0;line-height:1.5}.cx-why b{color:var(--text)}.cx-hand{font-size:12px;color:var(--warn);margin:4px 0;line-height:1.5}' +
    '.cx-team{border:1px dashed var(--gold-line-hi);border-radius:10px;padding:10px 12px;margin-top:8px;font-size:12.5px;background:var(--panel-2)}.cx-team pre{white-space:pre-wrap;word-break:break-word;font:inherit;margin:6px 0}.cx-team .v{font-weight:800;color:var(--blue-2)}.cx-team .g{display:inline-block;border-radius:99px;padding:1px 8px;font-size:10.5px;font-weight:800;margin-left:6px;color:#fff}' +
    '.cx-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;align-items:center}' +
    '.cx-btn{border:1px solid var(--gold-line-hi);border-radius:10px;padding:9px 16px;font-weight:800;font-size:12.5px;cursor:pointer;background:var(--panel-2);color:var(--text);transition:all .15s}.cx-btn:hover{filter:brightness(1.08)}' +
    '.cx-btn.ok{background:var(--ok);color:#fff;border-color:var(--ok)}.cx-btn.amend{background:var(--blue);color:#fff;border-color:var(--blue)}.cx-btn.bad{background:var(--bad-soft);color:var(--bad);border-color:var(--bad)}.cx-btn.exec{background:linear-gradient(135deg,var(--gold-c),var(--gold-a));color:var(--gold-ink,#1a1200);border-color:var(--gold-a)}.cx-btn.ghost{background:transparent}.cx-btn:disabled{opacity:.5;cursor:default}' +
    '.cx-step{font-size:11.5px;color:var(--text-3);font-weight:700;margin-left:auto}' +
    '.cx-pol{border:1px solid var(--gold-line);border-radius:10px;padding:10px 12px;margin-top:10px;background:var(--panel-2);font-size:12.5px}.cx-pol input[type=text]{width:100%;border:1px solid var(--gold-line-hi);border-radius:8px;background:var(--panel);color:var(--text);padding:7px 10px;font:inherit;font-size:12.5px;margin-top:6px}.cx-pol label{display:flex;gap:8px;align-items:center;font-weight:700}' +
    '.cx-done{font-size:12.5px;color:var(--text-2);margin-top:10px;font-weight:700}.cx-done.sent{color:var(--ok)}.cx-done.ap{color:var(--gold-a)}' +
    '.cx-next{margin-top:14px}.cx-next h4{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin:0 0 6px}.cx-gh{font-size:11px;font-weight:900;color:var(--gold-a);margin:10px 0 4px;letter-spacing:.04em}.cx-gh small{color:var(--text-3);font-weight:700;margin-left:6px}' +
    '.cx-rowi{display:flex;gap:10px;align-items:center;padding:8px 10px;border:1px solid var(--gold-line);border-radius:10px;margin:5px 0;cursor:pointer;font-size:12.5px;background:var(--panel);transition:border-color .15s}.cx-rowi:hover{border-color:var(--gold-a);background:rgba(233,169,60,.04)}' +
    '.cx-rowi img{width:34px;height:34px;object-fit:cover;border-radius:6px;background:#fff;flex:none}.cx-rowi .s{color:var(--text-2);flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cx-rowi .pill{flex:none;background:var(--panel-2);color:var(--text)}.cx-rowi .age{flex:none;font-size:11px;color:var(--text-3);font-weight:700;min-width:48px;text-align:right}.cx-rowi .age.hot{color:var(--bad)}' +
    '.cx-und h3{font-size:14px;font-weight:800;margin:14px 0 6px}.cx-und p,.cx-und li{font-size:12.5px;line-height:1.55}.cx-und ul{padding-left:18px;margin:4px 0}.cx-und table{width:100%;border-collapse:collapse;font-size:12px;margin:8px 0}.cx-und th,.cx-und td{border-bottom:1px solid var(--gold-line);padding:6px 8px;text-align:left;vertical-align:top}.cx-und th{font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-3)}.cx-und details summary{cursor:pointer;font-weight:800;font-size:13px;padding:6px 0}' +
    '.cx-plist{font-size:12.5px}.cx-plist .p{border:1px solid var(--gold-line);border-radius:10px;padding:8px 12px;margin:6px 0;background:var(--panel-2)}.cx-plist .p.off{opacity:.55}.cx-plist pre{white-space:pre-wrap;word-break:break-word;font:inherit;font-size:12px;margin:6px 0 0;color:var(--text-2)}'
  );

  var CX = { data: null, acct: null, nature: 'ALL', status: 'needs', days: 7, day: null, pick: 1, open: [], skipped: {}, det: {}, more: false, timer: null };

  // ---------- small helpers ----------
  function cxStr(v) { return String(v == null ? '' : v); }
  function cxUk(iso) {
    if (!iso) { return ''; }
    try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); }
    catch (e) { return cxStr(iso).slice(0, 16).replace('T', ' '); }
  }
  function cxDayLbl(d) {
    try { return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: '2-digit' }).format(new Date(d + 'T12:00:00Z')); } catch (e) { return d.slice(5); }
  }
  function cxAgo(iso) {
    if (!iso) { return ''; }
    var h = (Date.now() - new Date(iso).getTime()) / 36e5;
    if (h < 1) { return Math.max(1, Math.round(h * 60)) + ' min'; }
    if (h < 48) { return Math.round(h) + ' h'; }
    return Math.round(h / 24) + ' d';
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
  function cxStatusOf(c) {
    if (c.sent_at) { return 'sent'; }
    if (Number(c.done)) { return 'closed'; }
    var d = cxStr(c.decision);
    if (d === 'approved') { return 'approved'; }
    if (d === 'edited' || d === 'amended') { return 'edited'; }
    if (Number(c.has_team)) { return 'team'; }
    return 'needs';
  }
  function cxStatusDef(k) { return CX_STATUS.filter(function (s) { return s[0] === k; })[0] || CX_STATUS[0]; }
  function cxAll() { return (CX.data && CX.data.cases) || []; }
  function cxPool(opts) {
    opts = opts || {};
    return cxAll().filter(function (c) {
      if (!opts.anyAcct && CX.acct && CX.acct !== 'ALL' && c.account !== CX.acct) { return false; }
      if (!opts.anyNat && CX.nature !== 'ALL' && c.nature !== CX.nature) { return false; }
      if (!opts.anyStatus && CX.status !== 'all' && cxStatusOf(c) !== CX.status) { return false; }
      if (!opts.anyDay && CX.day && c.day !== CX.day) { return false; }
      return true;
    });
  }
  function cxSorted(pool) {
    var asc = CX.status === 'needs' || CX.status === 'team' || CX.status === 'edited' || CX.status === 'approved';
    var order = {}; CX_ACCTS.forEach(function (a, i) { order[a] = i; });
    return pool.slice().sort(function (a, b) {
      if (CX.acct === 'ALL' && a.account !== b.account) { return (order[a.account] || 0) - (order[b.account] || 0); }
      return asc ? cxStr(a.at).localeCompare(cxStr(b.at)) : cxStr(b.at).localeCompare(cxStr(a.at));
    });
  }
  function cxBox(on, label, count, attrs, small) {
    var c = count == null ? '' : '<span class="c' + (count ? '' : ' z') + '">' + count + '</span>';
    return '<span class="cx-box' + (on ? ' on' : '') + (small ? ' sm' : '') + '" ' + attrs + '>' + esc(label) + c + '</span>';
  }
  function cxMedian(arr) { if (!arr.length) { return null; } var s = arr.slice().sort(function (a, b) { return a - b; }); return s[Math.floor(s.length / 2)]; }

  // ---------- head: tiles + accounts ----------
  function cxPaintTop() {
    var all = cxAll();
    var byS = {}; CX_STATUS.forEach(function (s) { byS[s[0]] = 0; });
    all.forEach(function (c) { byS[cxStatusOf(c)]++; });
    var today = CX.data ? CX.data.today : '';
    var todayN = all.filter(function (c) { return c.day === today; }).length;
    var th = '';
    CX_STATUS.forEach(function (s) {
      if (s[0] === 'all') { return; }
      th += '<div class="cx-kpi' + (CX.status === s[0] ? ' on' : '') + '" style="--tone:' + CX_TONE[s[3]] + '" data-cx-status="' + s[0] + '"><div class="l">' + esc(s[1]) + '</div><div class="v">' + byS[s[0]] + '</div><div class="s">' + esc(s[2]) + '</div></div>';
    });
    th += '<div class="cx-kpi' + (CX.status === 'all' ? ' on' : '') + '" style="--tone:var(--text-3)" data-cx-status="all"><div class="l">In the window</div><div class="v" style="color:var(--text)">' + all.length + '</div><div class="s">' + todayN + ' new today · every enquiry, any state</div></div>';
    setHTML('cxTiles', th);

    var ah = '';
    var acctCounts = function (list) {
      var r = { needs: 0, team: 0, edited: 0, approved: 0, sent: 0, closed: 0 };
      list.forEach(function (c) { r[cxStatusOf(c)]++; });
      return r;
    };
    var acctBox = function (a, label, list) {
      var r = acctCounts(list), n = list.length || 1;
      var seg = [[r.needs, 'var(--bad)'], [r.team, 'var(--blue)'], [r.edited + r.approved, 'var(--gold-a)'], [r.sent, 'var(--ok)'], [r.closed, 'rgba(255,255,255,.18)']];
      return '<div class="cx-acct' + (CX.acct === a ? ' on' : '') + '" data-cx-acct="' + a + '"><div class="nm">' + esc(label) + '</div>' +
        '<div class="big' + (r.needs ? '' : ' z') + '">' + r.needs + '<small>need a reply</small></div>' +
        '<div class="sm"><b>' + r.team + '</b> team answered · <b>' + (r.edited + r.approved) + '</b> in hand · <b>' + r.sent + '</b> sent</div>' +
        '<div class="cx-mini">' + seg.map(function (s) { return s[0] ? '<i style="width:' + (s[0] / n * 100).toFixed(1) + '%;background:' + s[1] + '"></i>' : ''; }).join('') + '</div></div>';
    };
    var natf = function (c) { return (CX.nature === 'ALL' || c.nature === CX.nature) && (!CX.day || c.day === CX.day); };
    ah += acctBox('ALL', 'All accounts', all.filter(natf));
    CX_ACCTS.forEach(function (a) { ah += acctBox(a, cxName(a), all.filter(function (c) { return c.account === a && natf(c); })); });
    setHTML('cxAccts', ah);

    var pushes = CX_ACCTS.map(function (a) { return cxMeta('last_push:' + a); }).filter(Boolean).map(function (m) { return m.at; }).sort();
    var last = pushes.length ? pushes[pushes.length - 1] : '';
    setHTML('cxTop', '<span><span class="dot' + (CX.data && CX.data.live ? '' : ' off') + '"></span>Sending from this page: <b>' + (CX.data && CX.data.live ? 'armed' : 'switched off') + '</b></span>' +
      '<span>Last hand-over from the responder: <b>' + (last ? esc(cxUk(last)) + ' UK (' + esc(cxAgo(last)) + ' ago)' : 'not yet') + '</b> · a new tick every 15 minutes</span>' +
      '<span>' + all.length + ' enquiries in the last ' + CX.days + ' day' + (CX.days === 1 ? '' : 's') + '</span>');
  }

  // ---------- filters ----------
  function cxPaintFilters() {
    var poolN = cxPool({ anyNat: true, anyStatus: true });
    var nats = {};
    poolN.forEach(function (c) { var k = c.nature || 'OTHER'; nats[k] = nats[k] || { name: c.nature_name || k, n: 0, w: 0 }; nats[k].n++; if (cxStatusOf(c) === 'needs') { nats[k].w++; } });
    var keys = CX_NAT_ORDER.filter(function (k) { return nats[k]; }).concat(Object.keys(nats).filter(function (k) { return CX_NAT_ORDER.indexOf(k) < 0; }));
    var nh = cxBox(CX.nature === 'ALL', 'All kinds', poolN.filter(function (c) { return cxStatusOf(c) === 'needs'; }).length, 'data-cx-nat="ALL"', true);
    keys.forEach(function (k) { nh += cxBox(CX.nature === k, nats[k].name, nats[k].w, 'data-cx-nat="' + esc(k) + '"', true); });
    setHTML('cxNats', nh);
    var wh = '';
    CX_WINDOWS.forEach(function (w) { wh += cxBox(CX.days === w[0], w[1], null, 'data-cx-days="' + w[0] + '"', true); });
    if (CX.day) { wh += '<span class="cx-box sm on" data-cx-dayclear="1">Day ' + esc(cxDayLbl(CX.day)) + ' ✕</span>'; }
    wh += '<span style="margin-left:auto" class="cx-row"><span class="cx-lbl" style="margin:0">Open at a time</span>' + [1, 3, 5].map(function (n) { return cxBox(CX.pick === n, String(n), null, 'data-cx-pick="' + n + '"', true); }).join('') + '</span>';
    setHTML('cxWin', wh);
  }

  // ---------- charts ----------
  function cxPaintCharts() {
    var box = $('cxCharts'); if (!box) { return; }
    var pool = cxPool({ anyNat: true, anyStatus: true, anyDay: true });
    if (!pool.length) { box.innerHTML = '<div class="cx-hint">No enquiries in this window' + (CX.acct && CX.acct !== 'ALL' ? ' for ' + esc(cxName(CX.acct)) : '') + '.</div>'; return; }
    // 1. per day, stacked by state
    var days = [], d0 = new Date((CX.data.from || CX.data.today) + 'T00:00:00Z'), d1 = new Date(CX.data.today + 'T00:00:00Z');
    for (var t = d0.getTime(); t <= d1.getTime(); t += 86400000) { days.push(new Date(t).toISOString().slice(0, 10)); }
    var byDay = {};
    days.forEach(function (d) { byDay[d] = { needs: 0, team: 0, hand: 0, sent: 0, closed: 0, n: 0 }; });
    pool.forEach(function (c) { var r = byDay[c.day]; if (!r) { return; } var s = cxStatusOf(c); r[s === 'edited' || s === 'approved' ? 'hand' : s]++; r.n++; });
    var W = 980, H = 190, L = 34, R = 10, T = 16, B = 26, mx = 1;
    days.forEach(function (d) { mx = Math.max(mx, byDay[d].n); });
    var bw = (W - L - R) / days.length, sc = (H - T - B) / mx;
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img">';
    [0.5, 1].forEach(function (f) { var y = H - B - mx * f * sc; svg += '<line x1="' + L + '" y1="' + y.toFixed(1) + '" x2="' + (W - R) + '" y2="' + y.toFixed(1) + '" stroke="rgba(255,255,255,.08)"/><text class="ax" x="' + (L - 6) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end">' + Math.round(mx * f) + '</text>'; });
    var cols = [['needs', 'var(--bad)'], ['team', 'var(--blue)'], ['hand', 'var(--gold-a)'], ['sent', 'var(--ok)'], ['closed', 'rgba(255,255,255,.22)']];
    days.forEach(function (d, i) {
      var r = byDay[d], x = L + i * bw, w = Math.max(3, bw * 0.62), y = H - B;
      svg += '<g data-cx-day="' + d + '"><rect class="bg" x="' + x.toFixed(1) + '" y="' + T + '" width="' + bw.toFixed(1) + '" height="' + (H - T - B) + '" fill="' + (CX.day === d ? 'rgba(233,169,60,.12)' : 'transparent') + '"' + (CX.day === d ? ' stroke="var(--gold-a)" rx="4"' : '') + '/>';
      cols.forEach(function (c) { var v = r[c[0]]; if (!v) { return; } var h = v * sc; y -= h; svg += '<rect x="' + (x + bw * 0.19).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(1, h - 1).toFixed(1) + '" rx="2" fill="' + c[1] + '"/>'; });
      if (r.n) { svg += '<text class="ax" x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="middle" fill="#c9cfd8" font-weight="800">' + r.n + '</text>'; }
      if (days.length <= 16 || i % Math.ceil(days.length / 16) === 0 || i === days.length - 1) { svg += '<text class="ax" x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle"' + (d === CX.data.today ? ' fill="var(--gold-a)" font-weight="800"' : '') + '>' + esc(cxDayLbl(d)) + '</text>'; }
      svg += '<title>' + esc(cxDayLbl(d) + ': ' + r.n + ' enquiries · ' + r.needs + ' need a reply · ' + r.team + ' team answered · ' + r.hand + ' in hand · ' + r.sent + ' sent · ' + r.closed + ' closed') + '</title></g>';
    });
    svg += '</svg>';
    var tot = { needs: 0, team: 0, hand: 0, sent: 0, closed: 0 };
    pool.forEach(function (c) { var s = cxStatusOf(c); tot[s === 'edited' || s === 'approved' ? 'hand' : s]++; });
    var legend = '<div class="cx-legend">' + [['needs', 'need a reply', 'var(--bad)'], ['team', 'team answered', 'var(--blue)'], ['hand', 'in your hands', 'var(--gold-a)'], ['sent', 'sent from here', 'var(--ok)'], ['closed', 'closed', 'rgba(255,255,255,.22)']].map(function (s) { return '<span><i style="background:' + s[2] + '"></i><b>' + tot[s[0]] + '</b> ' + s[1] + '</span>'; }).join('') + '</div>';
    // 2. by kind
    var nats = {};
    pool.forEach(function (c) { var k = c.nature || 'OTHER'; nats[k] = nats[k] || { name: c.nature_name || k, n: 0, needs: 0, team: 0 }; nats[k].n++; var s = cxStatusOf(c); if (s === 'needs') { nats[k].needs++; } if (s === 'team') { nats[k].team++; } });
    var keys = CX_NAT_ORDER.filter(function (k) { return nats[k]; }).concat(Object.keys(nats).filter(function (k) { return CX_NAT_ORDER.indexOf(k) < 0; }));
    var kmax = 1; keys.forEach(function (k) { kmax = Math.max(kmax, nats[k].n); });
    var jh = '<div class="cx-journey">' + keys.map(function (k) {
      var r = nats[k], rest = r.n - r.needs - r.team;
      return '<button class="cx-j' + (CX.nature === k ? ' on' : '') + '" data-cx-nat="' + esc(k) + '"><span class="jl">' + esc(r.name) + '<small>' + (r.needs ? r.needs + ' need a reply' : 'nothing waiting') + '</small></span>' +
        '<span class="jb"><i style="width:' + (r.needs / kmax * 100).toFixed(1) + '%;background:var(--bad)"></i><i style="width:' + (r.team / kmax * 100).toFixed(1) + '%;background:var(--blue)"></i><i style="width:' + (rest / kmax * 100).toFixed(1) + '%;background:rgba(255,255,255,.18)"></i></span>' +
        '<span class="jn">' + r.n + (r.needs ? '<small>' + r.needs + '</small>' : '') + '</span></button>';
    }).join('') + '</div>';
    // 3. account × kind heat
    var allW = cxPool({ anyAcct: true, anyNat: true, anyStatus: true, anyDay: true });
    var hk = {}; allW.forEach(function (c) { var k = c.nature || 'OTHER'; hk[k] = hk[k] || (c.nature_name || k); });
    var hkeys = CX_NAT_ORDER.filter(function (k) { return hk[k]; }).concat(Object.keys(hk).filter(function (k) { return CX_NAT_ORDER.indexOf(k) < 0; }));
    var grid = {}, hmax = 1;
    allW.forEach(function (c) { var k = c.account + '|' + (c.nature || 'OTHER'); grid[k] = grid[k] || { n: 0, needs: 0 }; grid[k].n++; if (cxStatusOf(c) === 'needs') { grid[k].needs++; } hmax = Math.max(hmax, grid[k].n); });
    var heat = '<div class="cx-heat" style="grid-template-columns:110px repeat(' + hkeys.length + ',1fr)"><div></div>' + hkeys.map(function (k) { return '<div class="h" title="' + esc(hk[k]) + '">' + esc(hk[k].split(' /')[0].split(',')[0]) + '</div>'; }).join('');
    CX_ACCTS.forEach(function (a) {
      heat += '<div class="rl">' + esc(cxName(a)) + '</div>' + hkeys.map(function (k) {
        var g = grid[a + '|' + k] || { n: 0, needs: 0 }, al = g.n ? 0.12 + 0.78 * (g.n / hmax) : 0;
        var on = CX.acct === a && CX.nature === k;
        return '<div class="cell' + (g.n ? '' : ' z') + (on ? ' on' : '') + '" data-cx-cell="' + a + '|' + esc(k) + '" style="background:' + (g.needs ? 'rgba(229,83,61,' + (0.15 + 0.6 * (g.needs / Math.max(1, g.n))).toFixed(2) + ')' : 'rgba(233,169,60,' + al.toFixed(2) + ')') + '" title="' + esc(cxName(a) + ' · ' + hk[k] + ': ' + g.n + (g.needs ? ' (' + g.needs + ' need a reply)' : '')) + '">' + (g.n || '·') + '</div>';
      }).join('');
    });
    heat += '</div>';
    // 4. how the team is answering
    var tt = '<table class="cx-team-tbl">';
    var accts = CX.acct && CX.acct !== 'ALL' ? [CX.acct] : CX_ACCTS;
    var gradeTot = { same: 0, breach: 0, long: 0, unmatched: 0 }, gapsAll = [];
    accts.forEach(function (a) {
      var list = allW.filter(function (c) { return c.account === a && Number(c.has_team); });
      var g = { same: 0, breach: 0, long: 0, unmatched: 0 }, gaps = [];
      list.forEach(function (c) { var k = c.team_grade || 'unmatched'; g[k] = (g[k] || 0) + 1; gradeTot[k] = (gradeTot[k] || 0) + 1; if (c.team_gap != null && c.team_gap !== '') { gaps.push(Number(c.team_gap)); gapsAll.push(Number(c.team_gap)); } });
      var med = cxMedian(gaps), n = list.length || 1;
      tt += '<tr><td class="nm">' + esc(cxName(a)) + '</td><td class="n">' + list.length + ' replies</td><td class="n" style="color:' + (med == null ? 'var(--text-3)' : med > 12 ? 'var(--bad)' : med > 4 ? 'var(--warn)' : 'var(--ok)') + '">' + (med == null ? '—' : med.toFixed(1) + ' h median') + '</td>' +
        '<td><div class="cx-stack">' + Object.keys(CX_GRADE).map(function (k) { return g[k] ? '<i style="width:' + (g[k] / n * 100).toFixed(1) + '%;background:' + CX_GRADE[k][1] + '" title="' + esc(g[k] + ' ' + CX_GRADE[k][0]) + '"></i>' : ''; }).join('') + '</div></td></tr>';
    });
    tt += '</table>';
    var medAll = cxMedian(gapsAll);
    var tl = '<div class="cx-legend">' + Object.keys(CX_GRADE).map(function (k) { return '<span><i style="background:' + CX_GRADE[k][1] + '"></i><b>' + (gradeTot[k] || 0) + '</b> ' + CX_GRADE[k][0] + '</span>'; }).join('') + (medAll != null ? '<span>median reply time <b>' + medAll.toFixed(1) + ' h</b></span>' : '') + '</div>';

    box.innerHTML = '<div class="cx-split"><div class="cx-cbox"><div class="ct">Enquiries per day · press a day to work it<span class="r">' + esc(CX.acct && CX.acct !== 'ALL' ? cxName(CX.acct) : 'all accounts') + '</span></div>' + svg + legend + '</div>' +
      '<div class="cx-cbox"><div class="ct">By kind · press one to filter</div>' + jh + '</div></div>' +
      '<div class="cx-split" style="margin-top:12px"><div class="cx-cbox"><div class="ct">Account × kind · press a cell<span class="r">red = waiting for a reply</span></div>' + heat + '</div>' +
      '<div class="cx-cbox"><div class="ct">How the team is answering<span class="r">graded against my rules</span></div>' + tt + tl + '</div></div>';
  }

  // ---------- the queue: up to five open enquiries, the rest as rows grouped by account ----------
  function cxEnsureOpen(pool) {
    var keys = {}; cxAll().forEach(function (c) { keys[c.case_key] = 1; });
    CX.open = CX.open.filter(function (k) { return keys[k]; });   // an open card stays open (e.g. just approved, Send now showing) until it is closed or sent
    for (var i = 0; i < pool.length && CX.open.length < CX.pick; i++) { if (CX.open.indexOf(pool[i].case_key) < 0 && !CX.skipped[pool[i].case_key]) { CX.open.push(pool[i].case_key); } }
  }
  function cxPaintQueue() {
    var box = $('cxQueue'); if (!box) { return; }
    if (!CX.acct) {
      box.innerHTML = '<div class="cx-hint">Press an account above (or All accounts) to start. The enquiries then open here, one, three or five at a time; decide one and the next takes its place.</div>';
      return;
    }
    var pool = cxSorted(cxPool());
    var sd = cxStatusDef(CX.status);
    var where = esc(CX.acct === 'ALL' ? 'all accounts' : cxName(CX.acct)) + (CX.nature === 'ALL' ? '' : ' · ' + esc((pool[0] && pool[0].nature_name) || cxAll().filter(function (c) { return c.nature === CX.nature; }).map(function (c) { return c.nature_name; })[0] || CX.nature)) + (CX.day ? ' · ' + esc(cxDayLbl(CX.day)) : '');
    if (!pool.length) {
      CX.open = [];
      box.innerHTML = '<div class="cx-qhead"><h3>' + esc(sd[1]) + '</h3><span class="d">' + where + '</span></div><div class="cx-hint">Nothing here — ' + esc(sd[2]) + '. Press another tile, account or kind.</div>';
      return;
    }
    cxEnsureOpen(pool);
    var html = '<div class="cx-qhead"><h3>' + esc(sd[1]) + ' · ' + pool.length + '</h3><span class="d">' + where + ' · ' + CX.open.length + ' open</span>' +
      (pool.length > CX.open.length ? '<span class="cx-box sm" data-cx-openmore="3">Open 3 more</span>' : '') + '</div>';
    CX.open.forEach(function (k) {
      var c = cxAll().filter(function (x) { return x.case_key === k; })[0];
      if (c) { html += '<div class="cx-case ' + cxStatusOf(c) + '" data-key="' + esc(k) + '">' + cxCardShell(c) + '<div class="cx-det"><div class="spinner"></div></div></div>'; }
    });
    var rest = pool.filter(function (c) { return CX.open.indexOf(c.case_key) < 0; });
    if (rest.length) {
      var shown = CX.more ? rest : rest.slice(0, 15);
      html += '<div class="cx-next"><h4>Next in this pick · ' + rest.length + '</h4>';
      var lastA = null;
      shown.forEach(function (c) {
        if (CX.acct === 'ALL' && c.account !== lastA) { lastA = c.account; html += '<div class="cx-gh">' + esc(cxName(c.account)) + '<small>' + rest.filter(function (x) { return x.account === c.account; }).length + '</small></div>'; }
        html += cxRow(c);
      });
      html += (rest.length > shown.length ? '<span class="cx-box sm" data-cx-more="1">Show all ' + rest.length + '</span>' : '') + '</div>';
    }
    box.innerHTML = html;
    CX.open.forEach(cxLoadDetail);
  }
  function cxRow(c) {
    var st = cxStatusOf(c), age = cxAgo(c.at), hot = st === 'needs' && (Date.now() - new Date(c.at).getTime()) > 6 * 36e5;
    return '<div class="cx-rowi" data-cx-open="' + esc(c.case_key) + '">' +
      (c.item_image ? '<img src="' + esc(c.item_image) + '" alt="">' : '<span style="width:34px"></span>') +
      (CX.acct === 'ALL' ? '' : '<span class="pill">' + esc(cxName(c.account)) + '</span>') + '<span class="pill">' + esc(c.nature_name || c.nature) + '</span>' +
      '<span class="s">' + esc(c.snippet || '') + '</span>' +
      (st === 'team' ? '<span class="pill" style="background:var(--ok-soft);color:var(--ok)">team replied</span>' : st === 'needs' ? '<span class="pill" style="background:var(--bad-soft);color:var(--bad)">no reply yet</span>' : '') +
      (c.sent_at ? '<span class="pill" style="background:var(--ok);color:#fff">sent</span>' : cxStr(c.decision) ? '<span class="pill" style="background:var(--warn-soft);color:var(--warn)">' + esc(c.decision) + '</span>' : '') +
      '<span class="age' + (hot ? ' hot' : '') + '" title="' + esc(cxUk(c.at)) + '">' + esc(age) + '</span></div>';
  }
  function cxCardShell(c) {
    var st = cxStatusOf(c);
    return '<div class="cx-head"><span class="pill">' + esc(cxName(c.account)) + '</span><span>' + esc(cxUk(c.at)) + ' UK · ' + esc(cxAgo(c.at)) + ' ago</span>' +
      '<span class="pill nat">' + esc(c.nature_name || c.nature) + '</span><span class="pill act">' + esc(c.action || '') + '</span>' +
      (Number(c.has_team) ? '<span class="pill team">team has replied</span>' : '<span class="pill need">no reply from anyone yet</span>') +
      (c.sent_at ? '<span class="pill sent">sent from here</span>' : cxStr(c.decision) ? '<span class="pill dec">' + esc(c.decision) + '</span>' : '') +
      '<span style="color:var(--text-3);font-size:11.5px">buyer ' + esc(c.buyer) + '</span>' +
      '<button class="x" data-cx-act="close" title="Put this one back and open the next">✕ next</button></div>';
  }
  function cxCardEl(key) {
    var els = document.querySelectorAll('.cx-case');
    for (var i = 0; i < els.length; i++) { if (els[i].getAttribute('data-key') === key) { return els[i]; } }
    return null;
  }
  function cxLoadDetail(key) {
    var paint = function (d) { var card = cxCardEl(key); if (!card) { return; } var det = card.querySelector('.cx-det'); if (det) { det.innerHTML = cxDetailHtml(d); cxWireCard(card, d); } };
    if (CX.det[key]) { paint(CX.det[key]); return; }
    api('csShadowCase', { case_key: key }).then(function (d) { CX.det[key] = d; paint(d); })
      .catch(function (e) { var card = cxCardEl(key); if (card) { card.querySelector('.cx-det').innerHTML = '<div class="cx-hint">Could not load this enquiry: ' + esc((e && e.message) || e) + '</div>'; } });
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
  function cxOptions(d) {
    var opts = (d.options || []).slice(0, 3);
    if (!opts.length) { opts = [{ label: d.draft ? 'Recommended' : 'No reply', text: d.draft || '', note: d.why || '' }]; }
    var fin = cxStr(d.final_text);
    var sel = -1;
    opts.forEach(function (o, i) { if (fin && cxStr(o.text).trim() === fin.trim()) { sel = i; } });
    if (fin && sel < 0) { opts.push({ label: 'Your edit', text: fin, note: 'saved by ' + (d.decided_by || 'you') + (d.decided_at ? ' · ' + cxUk(d.decided_at) : ''), mine: true }); sel = opts.length - 1; }
    if (sel < 0) { sel = Math.min(opts.length - 1, Math.max(0, (Number(d.chosen) || 1) - 1)); }
    return { opts: opts, sel: sel };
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
    var team = '';
    if (d.team) {
      var g = CX_GRADE[d.team.grade] || null;
      team = '<div class="cx-team"><b>Team’s actual reply</b> · ' + esc(cxUk(d.team.at)) + (d.team.gap_h != null ? ' · after ' + esc(d.team.gap_h) + ' h' : '') + (g ? '<span class="g" style="background:' + g[1] + '">' + esc(g[0]) + '</span>' : '') +
        '<pre>' + esc(d.team.body || '') + '</pre><div class="v">' + esc(d.team.verdict || '') + '</div>' +
        (d.team.marks && d.team.marks.length ? '<div style="color:var(--text-2);margin-top:4px">' + esc(d.team.marks.join(' · ')) + '</div>' : '') + '</div>';
    }
    var o = cxOptions(d);
    var optsHtml = '<div class="cx-opts">' + o.opts.map(function (op, i) {
      return '<div class="cx-opt' + (i === o.sel ? ' on' : '') + (op.text ? '' : ' empty') + '" data-cx-opt="' + i + '"><div class="k"><i>' + (i + 1) + '</i>' + (op.mine ? 'Yours' : 'Option ' + (i + 1)) + '</div><div class="t">' + esc(op.label || '') + '</div><div class="p">' + esc(op.text ? op.text.replace(/\s+/g, ' ').slice(0, 220) : (op.note || 'no reply goes')) + '</div></div>';
    }).join('') + '</div>';
    var text = o.opts[o.sel] ? cxStr(o.opts[o.sel].text) : (d.final_text || d.draft || '');
    var decided = cxStr(d.decision);
    var status = '';
    if (d.sent_at) { status = '<div class="cx-done sent">✔ Sent to the buyer ' + esc(cxUk(d.sent_at)) + ' — ' + esc(d.sent_detail || '') + '</div>'; }
    else if (decided === 'approved') { status = '<div class="cx-done ap">Approved by ' + esc(d.decided_by || '') + ' · ' + esc(cxUk(d.decided_at)) + (d.policy_id ? ' · kept as policy #' + d.policy_id : '') + ' — ready to send' + (d.sent_detail && d.sent_detail.indexOf('failed') === 0 ? ' · <span style="color:var(--bad)">' + esc(d.sent_detail) + '</span>' : '') + '</div>'; }
    else if (decided) { status = '<div class="cx-done">' + esc(decided.charAt(0).toUpperCase() + decided.slice(1)) + ' by ' + esc(d.decided_by || '') + ' · ' + esc(cxUk(d.decided_at)) + (d.note ? ' · ' + esc(d.note) : '') + '</div>'; }
    var acts = '';
    if (d.sent_at) {
      acts = '<div class="cx-acts"><button class="cx-btn" data-cx-act="close">Next</button></div>';
    } else {
      var closed = Number(d.done) === 1;
      acts = (d.team && !closed ? '<div class="cx-hand">⚠ The team has already answered this one (above). Sending would be a second reply; Done closes it without sending.</div>' : '') +
        '<div class="cx-acts">' +
        (closed ? '' : '<button class="cx-btn amend" data-cx-act="save">Save edit</button>') +
        (closed ? '' : '<button class="cx-btn ok" data-cx-act="approve">Approve</button>') +
        (closed ? '' : '<button class="cx-btn ghost" data-cx-act="policy">Keep as my policy…</button>') +
        (closed ? '' : '<button class="cx-btn bad" data-cx-act="reject">Reject</button>') +
        (closed ? '' : '<button class="cx-btn ghost" data-cx-act="done">Done · no send</button>') +
        (decided === 'approved' ? '<button class="cx-btn exec" data-cx-act="execute">Send to buyer</button>' : '') +
        (decided ? '<button class="cx-btn ghost" data-cx-act="reopen">Reopen</button>' : '') +
        (decided === 'approved' ? '' : closed ? '' : '<span class="cx-step">Approve first; Send to buyer then appears</span>') +
        '</div>' +
        '<div class="cx-pol" data-cx-panel="pol" style="display:none">' +
        '<label><input type="checkbox" data-cx-polon checked> Keep this reply as my policy for <b>' + esc(d.nature_name || d.nature) + '</b> enquiries</label>' +
        '<div class="cx-row" style="margin-top:8px"><span class="cx-box sm on" data-cx-scope="all">All accounts</span><span class="cx-box sm" data-cx-scope="account">' + esc(cxName(d.account)) + ' only</span>' +
        '<span class="cx-box sm on" data-cx-byact="0">Any wording of this kind</span><span class="cx-box sm" data-cx-byact="1">Only when the system picks ' + esc(d.action || '') + '</span></div>' +
        '<input type="text" data-cx-poltext placeholder="One line on what the policy says" value="' + esc('For ' + (d.nature_name || d.nature) + ' enquiries, reply in these words.') + '">' +
        '<div class="cx-acts"><button class="cx-btn ok" data-cx-act="approve-policy">Approve &amp; keep as policy</button><button class="cx-btn" data-cx-act="panel-close">Cancel</button></div></div>' +
        '<div class="cx-pol" data-cx-panel="rej" style="display:none"><input type="text" data-cx-rejnote placeholder="Why it is rejected (optional)"><div class="cx-acts"><button class="cx-btn bad" data-cx-act="reject-save">Reject this reply</button><button class="cx-btn" data-cx-act="panel-close">Cancel</button></div></div>';
    }
    return '<div class="cx-item">' + (d.item_image ? '<img src="' + esc(d.item_image) + '" alt="">' : '') +
      '<div><div class="tt">' + (d.item_url ? '<a href="' + esc(d.item_url) + '" target="_blank" rel="noopener">' + esc(d.item_title || d.item_id) + '</a>' : esc(d.item_title || d.item_id)) + '</div>' +
      '<div class="meta">' + esc(cxFacts(d.evidence)) + '</div></div></div>' +
      '<div class="cx-grid"><div class="cx-sec"><h4>The conversation</h4>' + conv + team + '</div>' +
      '<div class="cx-sec"><h4>' + (d.sent_at ? 'What was sent' : 'How I would answer · pick one, edit if you like') + '</h4>' + (d.sent_at ? '' : optsHtml) +
      '<textarea class="cx-ta"' + (d.sent_at ? ' readonly' : '') + '>' + esc(d.sent_at ? (d.final_text || d.draft || '') : text) + '</textarea>' +
      '<div class="cx-why"><b>Why this line:</b> ' + esc(d.why || '') + (d.policy_id ? ' · <b>owner policy #' + d.policy_id + '</b>' : '') + (o.opts[o.sel] && o.opts[o.sel].note ? ' · <b>' + esc(o.opts[o.sel].label) + ':</b> ' + esc(o.opts[o.sel].note) : '') + '</div>' +
      ((d.handoff || []).length ? '<div class="cx-hand">' + (d.handoff || []).map(function (h) { return '⚠ ' + esc(h); }).join('<br>') + '</div>' : '') +
      status + acts + '</div></div>';
  }

  // ---------- actions ----------
  function cxAfter(key, dropIfGone) {
    delete CX.det[key];
    return cxLoad(true).then(function () {
      var pool = cxPool();
      if (dropIfGone && !pool.some(function (c) { return c.case_key === key; })) { CX.open = CX.open.filter(function (k) { return k !== key; }); }
      cxPaintQueue();
    });
  }
  function cxDecide(card, d, decision, extra) {
    var ta = card.querySelector('textarea');
    var sel = card.querySelector('.cx-opt.on');
    var payload = Object.assign({ case_key: d.case_key, decision: decision, text: ta ? ta.value : '', chosen: sel ? Number(sel.getAttribute('data-cx-opt')) + 1 : 0 }, extra || {});
    cxBusy(card, true);
    return api('csShadowDecide', payload).then(function (r) {
      toast(decision === 'approve' ? ('Approved' + (r && r.policy_id ? ' · kept as policy #' + r.policy_id : '') + ' — Send to buyer is now available') : decision === 'save' ? 'Edit saved, left pending' : decision === 'reject' ? 'Rejected' : decision === 'reopen' ? 'Reopened' : 'Marked done');
      return cxAfter(d.case_key, decision !== 'reopen' && decision !== 'save' && decision !== 'approve');
    }).catch(function (e) { toast(String((e && e.message) || e)); cxBusy(card, false); });
  }
  function cxExecute(card, d) {
    var text = cxStr(d.final_text || d.draft).trim();
    if (!text) { toast('There is no approved text to send'); return; }
    if (!window.confirm('Send this approved reply to ' + d.buyer + ' on ' + cxName(d.account) + ' through eBay now?' + (d.team ? '\n\nNOTE: the team has already replied to this enquiry; this would be a second message.' : '') + '\n\n' + text.slice(0, 500) + (text.length > 500 ? '…' : ''))) { return; }
    cxBusy(card, true);
    api('csShadowExecute', { case_key: d.case_key }).then(function (r) {
      toast('Sent — ' + ((r && r.detail) || 'eBay accepted it'));
      return cxAfter(d.case_key, true);
    }).catch(function (e) { toast(String((e && e.message) || e)); return cxAfter(d.case_key, false); });
  }
  function cxBusy(card, on) {
    Array.prototype.forEach.call(card.querySelectorAll('button'), function (b) { b.disabled = !!on; });
  }
  function cxWireCard(card, d) {
    var pol = { scope: 'all', byact: 0 };
    var ta = card.querySelector('textarea');
    if (ta) { ta.oninput = function () { ta.classList.add('dirty'); Array.prototype.forEach.call(card.querySelectorAll('.cx-opt'), function (x) { x.classList.remove('on'); }); }; }
    card.onclick = function (ev) {
      var t = ev.target.closest('[data-cx-act],[data-cx-scope],[data-cx-byact],[data-cx-opt]');
      if (!t) { return; }
      ev.stopPropagation();
      if (t.hasAttribute('data-cx-opt')) {
        var i = Number(t.getAttribute('data-cx-opt')), o = cxOptions(d);
        Array.prototype.forEach.call(card.querySelectorAll('.cx-opt'), function (x) { x.classList.toggle('on', x === t); });
        if (ta && o.opts[i]) { ta.value = cxStr(o.opts[i].text); ta.classList.remove('dirty'); }
        return;
      }
      if (t.hasAttribute('data-cx-scope')) { pol.scope = t.getAttribute('data-cx-scope'); Array.prototype.forEach.call(card.querySelectorAll('[data-cx-scope]'), function (x) { x.classList.toggle('on', x === t); }); return; }
      if (t.hasAttribute('data-cx-byact')) { pol.byact = Number(t.getAttribute('data-cx-byact')); Array.prototype.forEach.call(card.querySelectorAll('[data-cx-byact]'), function (x) { x.classList.toggle('on', x === t); }); return; }
      var act = t.getAttribute('data-cx-act');
      var panel = function (which) { Array.prototype.forEach.call(card.querySelectorAll('[data-cx-panel]'), function (p) { p.style.display = p.getAttribute('data-cx-panel') === which ? '' : 'none'; }); };
      if (act === 'close') { CX.open = CX.open.filter(function (k) { return k !== d.case_key; }); CX.skipped[d.case_key] = 1; cxPaintQueue(); }
      else if (act === 'save') { cxDecide(card, d, 'save'); }
      else if (act === 'approve') { cxDecide(card, d, 'approve'); }
      else if (act === 'policy') { panel('pol'); }
      else if (act === 'approve-policy') {
        var on = card.querySelector('[data-cx-polon]'); var st = card.querySelector('[data-cx-poltext]');
        cxDecide(card, d, 'approve', { policy: !!(on && on.checked), scope: pol.scope, by_action: !!pol.byact, statement: st ? st.value : '' });
      }
      else if (act === 'reject') { panel('rej'); }
      else if (act === 'panel-close') { panel(''); }
      else if (act === 'reject-save') { var rn = card.querySelector('[data-cx-rejnote]'); cxDecide(card, d, 'reject', { note: rn ? rn.value : '' }); }
      else if (act === 'done') { cxDecide(card, d, 'done'); }
      else if (act === 'execute') { cxExecute(card, d); }
      else if (act === 'reopen') { cxDecide(card, d, 'reopen'); }
    };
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
      return '<div class="p' + (Number(p.active) ? '' : ' off') + '"><b>#' + p.id + '</b> · ' + esc(p.nature) + (p.action ? ' · ' + esc(p.action) : '') + ' · ' + esc(p.account ? cxName(p.account) + ' only' : 'all accounts') + ' · ' + esc(cxUk(p.created_at)) + ' · ' + esc(p.created_by || '') +
        ' <span class="cx-box sm" data-cx-pol="' + p.id + '" data-cx-polon="' + (Number(p.active) ? 0 : 1) + '" style="float:right">' + (Number(p.active) ? 'Switch off' : 'Switch on') + '</span>' +
        '<div style="margin-top:4px">' + esc(p.statement || '') + '</div><pre>' + esc(p.template || '') + '</pre></div>';
    }).join('') : '<div class="cx-hint" style="padding:8px 0">No policy yet. Press “Keep as my policy…” on an enquiry: the reply in the box becomes the standing answer for that kind of enquiry, and the responder drafts from it from the next tick on.</div>';
    var pushes = CX_ACCTS.map(function (a) { var m = cxMeta('last_push:' + a); return m ? esc(cxName(a)) + ' ' + esc(cxUk(m.at)) : esc(cxName(a)) + ' not yet'; }).join(' · ');
    setHTML('cxUnd',
      '<details open><summary>Your policies · ' + pols.filter(function (p) { return Number(p.active); }).length + ' active</summary><div class="cx-plist">' + ph + '</div></details>' +
      '<details><summary>What I understand so far, and how I respond</summary><div class="cx-und">' + (und ? cxMd(und) : '<p>Not written yet.</p>') + '</div></details>' +
      '<div class="cx-why" style="margin-top:10px">Hand-overs: ' + pushes + '.</div>');
  }

  // ---------- load ----------
  function cxLoad(quiet) {
    if (!quiet) { setHTML('cxQueue', '<div class="spinner"></div>'); }
    return api('csShadowBoard', { days: CX.days }).then(function (d) {
      CX.data = d;
      cxPaintTop(); cxPaintFilters(); cxPaintCharts(); cxPaintUnd();
      if (!quiet) { cxPaintQueue(); }
    }).catch(function (e) {
      setHTML('cxQueue', '<div class="cx-hint">Could not load: ' + esc((e && e.message) || e) + '</div>');
    });
  }
  function cxRepaint() { cxPaintTop(); cxPaintFilters(); cxPaintCharts(); if (CX.acct) { cxPaintQueue(); } }

  VIEWS.csShadow = {
    label: 'eBay Customer Service',
    order: 11.5,
    roles: CX_ROLES,
    icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
    render: function () {
      return '<div id="cxRoot"><div class="hgroup enter d1"><h1>eBay <span class="goldtext">Customer Service</span></h1>' +
        '<span class="sub">Every buyer enquiry on every account, read through eBay’s API · how I would answer, beside the team’s reply · approve, edit, keep as policy, send</span>' +
        '<button class="minibtn" id="cxRefresh" style="margin-left:auto">Refresh</button></div>' +
        '<div class="cx-top" id="cxTop"></div>' +
        '<div class="card enter d2"><div class="bd">' +
        '<div class="cx-kpis" id="cxTiles"></div>' +
        '<div class="cx-lbl">Account · press one to work it<span class="r">red number = enquiries nobody has answered</span></div><div class="cx-accts" id="cxAccts"></div>' +
        '</div></div>' +
        '<div class="card enter d3" style="margin-top:14px"><div class="bd"><div id="cxCharts"></div></div></div>' +
        '<div class="card enter d3" style="margin-top:14px"><div class="bd">' +
        '<div class="cx-lbl" style="margin-top:0">Kind of enquiry</div><div class="cx-row" id="cxNats"></div>' +
        '<div class="cx-lbl">Window</div><div class="cx-row" id="cxWin"></div>' +
        '</div></div>' +
        '<div id="cxQueue"></div>' +
        '<div class="card enter d3" style="margin-top:16px"><div class="bd" id="cxUnd"></div></div></div>';
    },
    init: function () {
      CX.open = []; CX.skipped = {}; CX.det = {}; CX.more = false; CX.day = null;
      var rf = $('cxRefresh'); if (rf) { rf.onclick = function () { CX.det = {}; cxLoad(!!CX.acct).then(function () { if (CX.acct) { cxPaintQueue(); } }); }; }
      var root = $('cxRoot');
      if (!root) { return; }
      root.onclick = function (ev) {
        var t = ev.target.closest('[data-cx-acct],[data-cx-nat],[data-cx-status],[data-cx-days],[data-cx-day],[data-cx-dayclear],[data-cx-cell],[data-cx-pick],[data-cx-open],[data-cx-openmore],[data-cx-more],[data-cx-pol]');
        if (!t) { return; }
        var reset = function () { CX.open = []; CX.skipped = {}; CX.more = false; };
        if (t.hasAttribute('data-cx-acct')) { CX.acct = t.getAttribute('data-cx-acct'); reset(); cxRepaint(); }
        else if (t.hasAttribute('data-cx-nat')) { CX.nature = CX.nature === t.getAttribute('data-cx-nat') && t.classList.contains('cx-j') ? 'ALL' : t.getAttribute('data-cx-nat'); reset(); cxRepaint(); }
        else if (t.hasAttribute('data-cx-status')) { CX.status = t.getAttribute('data-cx-status'); reset(); if (!CX.acct) { CX.acct = 'ALL'; } cxRepaint(); }
        else if (t.hasAttribute('data-cx-day')) { var dd = t.getAttribute('data-cx-day'); CX.day = CX.day === dd ? null : dd; reset(); if (!CX.acct) { CX.acct = 'ALL'; } cxRepaint(); }
        else if (t.hasAttribute('data-cx-dayclear')) { CX.day = null; reset(); cxRepaint(); }
        else if (t.hasAttribute('data-cx-cell')) { var parts = t.getAttribute('data-cx-cell').split('|'); CX.acct = parts[0]; CX.nature = parts[1]; reset(); cxRepaint(); var q = $('cxQueue'); if (q) { q.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
        else if (t.hasAttribute('data-cx-pick')) { CX.pick = Number(t.getAttribute('data-cx-pick')) || 1; cxPaintFilters(); if (CX.acct) { cxPaintQueue(); } }
        else if (t.hasAttribute('data-cx-days')) { CX.days = Number(t.getAttribute('data-cx-days')) || 7; CX.day = null; reset(); CX.det = {}; cxLoad(!!CX.acct).then(function () { if (CX.acct) { cxPaintQueue(); } }); }
        else if (t.hasAttribute('data-cx-open')) { var k = t.getAttribute('data-cx-open'); delete CX.skipped[k]; if (CX.open.indexOf(k) < 0) { if (CX.open.length >= Math.max(CX.pick, 5)) { CX.open.shift(); } CX.open.push(k); } cxPaintQueue(); var el = cxCardEl(k); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
        else if (t.hasAttribute('data-cx-openmore')) { var pool = cxSorted(cxPool()); var added = 0; for (var i = 0; i < pool.length && added < 3; i++) { if (CX.open.indexOf(pool[i].case_key) < 0) { CX.open.push(pool[i].case_key); added++; } } cxPaintQueue(); }
        else if (t.hasAttribute('data-cx-more')) { CX.more = true; cxPaintQueue(); }
        else if (t.hasAttribute('data-cx-pol')) {
          api('csShadowPolicySet', { id: Number(t.getAttribute('data-cx-pol')), active: t.getAttribute('data-cx-polon') === '1' })
            .then(function () { toast('Policy updated'); return cxLoad(true); }).catch(function (e) { toast(String((e && e.message) || e)); });
        }
      };
      if (CX.timer) { clearInterval(CX.timer); }
      CX.timer = setInterval(function () {
        if (!$('cxRoot')) { clearInterval(CX.timer); CX.timer = null; return; }
        if (document.activeElement && document.activeElement.tagName === 'TEXTAREA') { return; }
        cxLoad(true).then(function () { if (CX.acct) { cxPaintQueue(); } });
      }, 5 * 60 * 1000);
      cxLoad(false);
    }
  };
})();

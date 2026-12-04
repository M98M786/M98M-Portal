/* view-csShadow.js — eBay Customer Service (owner, 4 Dec 2026; rebuilt the same night).
 * Every buyer enquiry on every account, read through eBay's API by the shadow responder (m98m-profit
 * tools/cs_shadow_live.py, a tick every 15 minutes), with the whole conversation, two or three replies the
 * responder would send, and the team's actual reply when one exists.
 *
 * Owner, 4 Dec night: "every figure I press must open its own specifics. Put the KINDS of enquiry on top: I press
 * 'Where is my order', it shows me every account's count; I press the account's number and all its cases open
 * below with the replies. Approve means you go and send it. Add 'Ignore for now': I only want to watch some
 * cases — set them aside, and do not show them again until a new enquiry lands on them. The charts are
 * outdated — study the Business overview / Sales analysis charts and make these of that nature."
 *
 * So: the Issues board (kind → accounts → cases), Approve & send (one confirm, then approve + send through the
 * Engine), Ignore for now (Engine keeps ignored_at + the message count; the case returns by itself when the
 * conversation grows), and ECharts for the three charts (per day, by kind, how the team answers), each bar a
 * filter. Engine: csShadowBoard · csShadowCase · csShadowDecide · csShadowExecute · csShadowPolicySet.
 * Management / Ops Head only. */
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
    ['approved', 'Approved, not sent', 'approved while sending was off, or the send failed', 'gold'],
    ['sent', 'Sent from here', 'went to the buyer through eBay', 'ok'],
    ['ignored', 'Set aside', 'ignored for now — back the moment the buyer writes again', 'dim'],
    ['closed', 'Closed', 'rejected or marked done', 'dim'],
    ['live', 'Open', 'everything still in play', 'gold'],
    ['all', 'Everything', 'every enquiry in the window', 'dim']];
  var CX_TONE = { bad: 'var(--bad)', blue: 'var(--blue)', warn: 'var(--warn)', gold: 'var(--gold-a)', ok: 'var(--ok)', dim: 'var(--text-3)' };
  var CX_HEX = { needs: '#e5533d', team: '#5b9cf6', hand: '#e9a93c', sent: '#2fb170', ignored: '#8a93a0', closed: '#4a5059' };
  var CX_GRADE = { same: ['same line as the rule', '#2fb170'], breach: ['against a rule', '#e5533d'], long: ['long where short would do', '#e9a93c'], unmatched: ['not matched to a rule', '#6b7480'] };

  VIEW_CSS.push(
    '.cx-top{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:12px;color:var(--text-2);margin:0 0 12px}.cx-top b{color:var(--text)}.cx-top .dot{width:8px;height:8px;border-radius:50%;background:var(--ok);display:inline-block;margin-right:5px}.cx-top .dot.off{background:var(--bad)}' +
    '.cx-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:8px;margin-bottom:14px}' +
    '.cx-kpi{background:linear-gradient(180deg,var(--panel-2),var(--panel));border:1px solid var(--gold-line);border-radius:12px;padding:10px 12px;position:relative;overflow:hidden;cursor:pointer;transition:border-color .15s,transform .15s}' +
    '.cx-kpi::after{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:var(--tone,var(--gold-b));opacity:.75}' +
    '.cx-kpi:hover{border-color:var(--gold-a);transform:translateY(-1px)}.cx-kpi.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset;background:linear-gradient(180deg,rgba(233,169,60,.14),var(--panel))}' +
    '.cx-kpi .l{font-size:9.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-3)}.cx-kpi .v{font-size:clamp(18px,1.7vw,24px);font-weight:900;margin-top:4px;font-variant-numeric:tabular-nums;color:var(--tone,var(--text))}.cx-kpi .s{font-size:10px;color:var(--text-3);margin-top:2px;line-height:1.3}' +
    '.cx-lbl{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin:12px 0 6px;display:flex;align-items:center;gap:10px}.cx-lbl .r{margin-left:auto;text-transform:none;letter-spacing:0;font-weight:700;color:var(--text-3)}' +
    /* the issues board */
    '.cx-issues{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}' +
    '.cx-is{border:1px solid var(--gold-line-hi);border-radius:14px;padding:10px 12px;background:var(--panel);cursor:pointer;transition:all .15s;position:relative;min-width:0}.cx-is:hover{border-color:var(--gold-a)}.cx-is.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset;background:linear-gradient(135deg,rgba(233,169,60,.16),rgba(233,169,60,.03))}.cx-is.z{opacity:.55}' +
    '.cx-is .nm{font-weight:800;font-size:12.5px;color:var(--text);line-height:1.2}.cx-is .big{display:flex;align-items:baseline;gap:8px;margin-top:4px}.cx-is .big b{font-size:24px;font-weight:900;letter-spacing:-.02em;color:var(--text);font-variant-numeric:tabular-nums}.cx-is .big small{font-size:11px;font-weight:800;color:var(--bad)}.cx-is .big small.z{color:var(--text-3);font-weight:700}' +
    '.cx-is .bar{display:flex;height:5px;border-radius:3px;overflow:hidden;margin-top:7px;background:rgba(255,255,255,.06)}.cx-is .bar i{display:block;height:100%}' +
    '.cx-is .ac{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}.cx-is .a{border:1px solid var(--gold-line);border-radius:8px;padding:3px 7px;font-size:10.5px;font-weight:800;color:var(--text-2);background:var(--panel-2);cursor:pointer;white-space:nowrap}.cx-is .a b{color:var(--text);margin-left:4px;font-variant-numeric:tabular-nums}.cx-is .a i{font-style:normal;color:var(--bad);margin-left:3px}.cx-is .a:hover{border-color:var(--gold-a)}.cx-is .a.on{border-color:var(--gold-a);background:rgba(233,169,60,.18);color:var(--text)}.cx-is .a.z{opacity:.5}' +
    '.cx-is .a.all{border-style:dashed}' +
    /* accounts */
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
    '.cx-split{display:grid;grid-template-columns:1.45fr 1fr;gap:12px}@media(max-width:980px){.cx-split{grid-template-columns:1fr}}' +
    '.cx-cbox{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel);padding:10px 12px;min-width:0}.cx-cbox .ct{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--text-3);margin-bottom:4px;display:flex;gap:8px;align-items:center}.cx-cbox .ct .r{margin-left:auto;text-transform:none;letter-spacing:0;font-weight:700}' +
    '.cx-cbox .ch{width:100%;height:250px}.cx-cbox .ch.tall{height:290px}.cx-cbox .empty{color:var(--text-3);font-size:12px;padding:30px 0;text-align:center}' +
    '.cx-legend{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11px;color:var(--text-2);margin:6px 0 0}.cx-legend i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px;vertical-align:-1px}.cx-legend b{color:var(--text)}' +
    /* queue */
    '.cx-qhead{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:16px 0 8px}.cx-qhead h3{margin:0;font-size:16px;font-weight:900}.cx-qhead .d{font-size:12px;color:var(--text-3);font-weight:700}' +
    '.cx-case{border:1px solid var(--gold-a);border-radius:14px;background:linear-gradient(180deg,rgba(233,169,60,.07),rgba(233,169,60,.015) 80px,var(--panel));padding:16px 18px;margin-top:12px;animation:cxIn .25s ease-out}@keyframes cxIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
    '.cx-case.sent{border-color:var(--ok)}.cx-case.closed,.cx-case.ignored{border-color:var(--gold-line-hi);opacity:.85}' +
    '.cx-head{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12.5px;color:var(--text-2)}.cx-head .pill{background:var(--panel-2);color:var(--text)}.cx-head .pill.nat{background:var(--blue-soft);color:var(--blue-2)}.cx-head .pill.act{background:rgba(233,169,60,.15);color:var(--gold-a)}.cx-head .pill.team{background:var(--ok-soft);color:var(--ok)}.cx-head .pill.dec{background:var(--warn-soft);color:var(--warn)}.cx-head .pill.sent{background:var(--ok);color:#fff}.cx-head .pill.need{background:var(--bad-soft);color:var(--bad)}.cx-head .pill.new{background:var(--bad);color:#fff}' +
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

  var CX = { data: null, acct: null, nature: 'ALL', status: 'needs', days: 7, day: null, pick: 1, open: [], skipped: {}, det: {}, more: false, timer: null, drill: false, loading: null };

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
    if (acct === 'ALL') { return 'All accounts'; }
    var hit = (CX.data && CX.data.cases || []).filter(function (c) { return c.account === acct && c.account_name; })[0];
    if (hit) { return hit.account_name; }
    var m = cxMeta('last_push:' + acct);
    if (m && m.engine_account) { return m.engine_account; }
    return acct === 'abrt' ? 'ABRT' : acct.charAt(0).toUpperCase() + acct.slice(1);
  }
  function cxShort(acct) { var n = cxName(acct); return n.replace(/\s*(Bhai|Baji|BHAJI|Bhaji)$/i, '').replace(/^Sir\s+/i, '').replace(/^AZHAR\s+/, ''); }
  function cxMeta(key) {
    var row = (CX.data && CX.data.meta || []).filter(function (r) { return r.key === key; })[0];
    if (!row) { return null; }
    if (key.indexOf('last_push:') === 0) { try { return JSON.parse(row.value); } catch (e) { return null; } }
    return row.value;
  }
  /* set aside, and the buyer has not written since */
  function cxIgnored(c) { return !!cxStr(c.ignored_at) && Number(c.hist_n || 0) <= Number(c.ignored_n || 0); }
  /* set aside, and the buyer HAS written since: it is back, and says so */
  function cxReturned(c) { return !!cxStr(c.ignored_at) && Number(c.hist_n || 0) > Number(c.ignored_n || 0); }
  function cxStatusOf(c) {
    if (c.sent_at) { return 'sent'; }
    if (Number(c.done)) { return 'closed'; }
    if (cxIgnored(c)) { return 'ignored'; }
    var d = cxStr(c.decision);
    if (d === 'approved') { return 'approved'; }
    if (d === 'edited' || d === 'amended') { return 'edited'; }
    if (Number(c.has_team)) { return 'team'; }
    return 'needs';
  }
  function cxInStatus(c, st) {
    var s = cxStatusOf(c);
    if (st === 'all') { return true; }
    if (st === 'live') { return s === 'needs' || s === 'team' || s === 'edited' || s === 'approved'; }
    return s === st;
  }
  function cxStatusDef(k) { return CX_STATUS.filter(function (s) { return s[0] === k; })[0] || CX_STATUS[0]; }
  function cxAll() { return (CX.data && CX.data.cases) || []; }
  function cxPool(opts) {
    opts = opts || {};
    return cxAll().filter(function (c) {
      if (!opts.anyAcct && CX.acct && CX.acct !== 'ALL' && c.account !== CX.acct) { return false; }
      if (!opts.anyNat && CX.nature !== 'ALL' && c.nature !== CX.nature) { return false; }
      if (!opts.anyStatus && !cxInStatus(c, CX.status)) { return false; }
      if (!opts.anyDay && CX.day && c.day !== CX.day) { return false; }
      return true;
    });
  }
  function cxSorted(pool) {
    var asc = CX.status !== 'sent' && CX.status !== 'closed' && CX.status !== 'all';
    var order = {}; CX_ACCTS.forEach(function (a, i) { order[a] = i; });
    var rank = function (c) { var s = cxStatusOf(c); return s === 'needs' ? 0 : s === 'team' ? 1 : s === 'edited' ? 2 : s === 'approved' ? 3 : 4; };
    return pool.slice().sort(function (a, b) {
      if (CX.acct === 'ALL' && a.account !== b.account) { return (order[a.account] || 0) - (order[b.account] || 0); }
      if (CX.status === 'live' && rank(a) !== rank(b)) { return rank(a) - rank(b); }
      return asc ? cxStr(a.at).localeCompare(cxStr(b.at)) : cxStr(b.at).localeCompare(cxStr(a.at));
    });
  }
  function cxBox(on, label, count, attrs, small) {
    var c = count == null ? '' : '<span class="c' + (count ? '' : ' z') + '">' + count + '</span>';
    return '<span class="cx-box' + (on ? ' on' : '') + (small ? ' sm' : '') + '" ' + attrs + '>' + esc(label) + c + '</span>';
  }
  function cxMedian(arr) { if (!arr.length) { return null; } var s = arr.slice().sort(function (a, b) { return a - b; }); return s[Math.floor(s.length / 2)]; }
  function cxNatName(k) { var hit = cxAll().filter(function (c) { return c.nature === k && c.nature_name; })[0]; return hit ? hit.nature_name : k; }
  function cxNatKeys(list) {
    var seen = {}; list.forEach(function (c) { seen[c.nature || 'OTHER'] = 1; });
    return CX_NAT_ORDER.filter(function (k) { return seen[k]; }).concat(Object.keys(seen).filter(function (k) { return CX_NAT_ORDER.indexOf(k) < 0; }));
  }
  function cxCounts(list) {
    var r = { n: list.length, needs: 0, team: 0, edited: 0, approved: 0, sent: 0, ignored: 0, closed: 0, hand: 0, back: 0 };
    list.forEach(function (c) { var s = cxStatusOf(c); r[s]++; if (s === 'edited' || s === 'approved') { r.hand++; } if (cxReturned(c)) { r.back++; } });
    return r;
  }
  /* the chart library, the same file the Business overview loads */
  function cxEcharts() {
    if (window.echarts) { return Promise.resolve(window.echarts); }
    if (CX.loading) { return CX.loading; }
    CX.loading = new Promise(function (resolve, reject) {
      var s = document.createElement('script'); s.src = 'assets/echarts.min.js'; s.async = true;
      s.onload = function () { resolve(window.echarts); }; s.onerror = function () { reject(new Error('The chart library did not load.')); };
      document.head.appendChild(s);
    });
    return CX.loading;
  }
  function cxChart(id, option, onClick) {
    var el = $(id); if (!el) { return; }
    cxEcharts().then(function (ec) {
      var el2 = $(id); if (!el2) { return; }
      var inst = ec.getInstanceByDom(el2);
      if (!inst || !el2.querySelector('canvas')) { if (inst) { inst.dispose(); } el2.innerHTML = ''; inst = ec.init(el2, null, { renderer: 'canvas' }); }
      inst.setOption(option, true);
      inst.off('click');
      if (onClick) { inst.on('click', onClick); }
      inst.resize();
    })['catch'](function () { var e3 = $(id); if (e3) { e3.innerHTML = '<div class="empty">The chart library did not load.</div>'; } });
  }
  var CX_TIP = { backgroundColor: 'rgba(4,6,10,.92)', borderColor: 'rgba(255,255,255,.14)', textStyle: { color: '#fff', fontSize: 12 } };
  var CX_AX = { color: '#66707c', fontSize: 10 };

  // ---------- head: tiles + the issues board + accounts ----------
  function cxPaintTop() {
    var all = cxAll();
    var byS = cxCounts(all);
    var today = CX.data ? CX.data.today : '';
    var todayN = all.filter(function (c) { return c.day === today; }).length;
    var th = '';
    CX_STATUS.forEach(function (s) {
      if (s[0] === 'all' || s[0] === 'live') { return; }
      var extra = s[0] === 'ignored' && byS.back ? ' · <b style="color:var(--bad)">' + byS.back + ' back with a new message</b>' : '';
      th += '<div class="cx-kpi' + (CX.status === s[0] ? ' on' : '') + '" style="--tone:' + CX_TONE[s[3]] + '" data-cx-status="' + s[0] + '"><div class="l">' + esc(s[1]) + '</div><div class="v">' + byS[s[0]] + '</div><div class="s">' + esc(s[2]) + extra + '</div></div>';
    });
    th += '<div class="cx-kpi' + (CX.status === 'all' ? ' on' : '') + '" style="--tone:var(--text-3)" data-cx-status="all"><div class="l">In the window</div><div class="v" style="color:var(--text)">' + all.length + '</div><div class="s">' + todayN + ' new today · every enquiry, any state</div></div>';
    setHTML('cxTiles', th);

    /* the issues board: every kind, its total, what waits, and the account split — each number a press */
    var dayf = function (c) { return !CX.day || c.day === CX.day; };
    var pool = all.filter(dayf);
    var keys = cxNatKeys(pool);
    var ih = '';
    var maxN = 1; keys.forEach(function (k) { maxN = Math.max(maxN, pool.filter(function (c) { return (c.nature || 'OTHER') === k; }).length); });
    keys.forEach(function (k) {
      var list = pool.filter(function (c) { return (c.nature || 'OTHER') === k; }), r = cxCounts(list), on = CX.nature === k;
      var seg = [[r.needs, CX_HEX.needs], [r.team, CX_HEX.team], [r.hand, CX_HEX.hand], [r.sent, CX_HEX.sent], [r.ignored, CX_HEX.ignored], [r.closed, CX_HEX.closed]];
      var acc = '<span class="a all' + (on && CX.acct === 'ALL' ? ' on' : '') + '" data-cx-drill="ALL|' + esc(k) + '">All<b>' + r.n + '</b>' + (r.needs ? '<i>' + r.needs + '</i>' : '') + '</span>';
      CX_ACCTS.forEach(function (a) {
        var la = list.filter(function (c) { return c.account === a; }), ra = cxCounts(la);
        acc += '<span class="a' + (ra.n ? '' : ' z') + (on && CX.acct === a ? ' on' : '') + '" data-cx-drill="' + a + '|' + esc(k) + '" title="' + esc(cxName(a) + ': ' + ra.n + ' · ' + ra.needs + ' need a reply · ' + ra.team + ' team answered') + '">' + esc(cxShort(a)) + '<b>' + ra.n + '</b>' + (ra.needs ? '<i>' + ra.needs + '</i>' : '') + '</span>';
      });
      ih += '<div class="cx-is' + (on ? ' on' : '') + (r.n ? '' : ' z') + '" data-cx-nat="' + esc(k) + '"><div class="nm">' + esc(cxNatName(k)) + '</div>' +
        '<div class="big"><b>' + r.n + '</b><small' + (r.needs ? '' : ' class="z"') + '>' + (r.needs ? r.needs + ' need a reply' : 'nothing waiting') + '</small>' + (r.back ? '<small>· ' + r.back + ' back</small>' : '') + '</div>' +
        '<div class="bar">' + seg.map(function (s) { return s[0] ? '<i style="width:' + (s[0] / maxN * 100).toFixed(1) + '%;background:' + s[1] + '"></i>' : ''; }).join('') + '</div>' +
        '<div class="ac">' + acc + '</div></div>';
    });
    setHTML('cxIssues', ih || '<div class="cx-hint">No enquiries in this window.</div>');

    var natf = function (c) { return (CX.nature === 'ALL' || c.nature === CX.nature) && dayf(c); };
    var acctBox = function (a, label, list) {
      var r = cxCounts(list), n = list.length || 1;
      var seg = [[r.needs, CX_HEX.needs], [r.team, CX_HEX.team], [r.hand, CX_HEX.hand], [r.sent, CX_HEX.sent], [r.ignored, CX_HEX.ignored], [r.closed, CX_HEX.closed]];
      return '<div class="cx-acct' + (CX.acct === a ? ' on' : '') + '" data-cx-acct="' + a + '"><div class="nm">' + esc(label) + '</div>' +
        '<div class="big' + (r.needs ? '' : ' z') + '">' + r.needs + '<small>need a reply</small></div>' +
        '<div class="sm"><b>' + r.team + '</b> team answered · <b>' + r.hand + '</b> in hand · <b>' + r.sent + '</b> sent' + (r.ignored ? ' · <b>' + r.ignored + '</b> aside' : '') + '</div>' +
        '<div class="cx-mini">' + seg.map(function (s) { return s[0] ? '<i style="width:' + (s[0] / n * 100).toFixed(1) + '%;background:' + s[1] + '"></i>' : ''; }).join('') + '</div></div>';
    };
    var ah = acctBox('ALL', 'All accounts', all.filter(natf));
    CX_ACCTS.forEach(function (a) { ah += acctBox(a, cxName(a), all.filter(function (c) { return c.account === a && natf(c); })); });
    setHTML('cxAccts', ah);

    var pushes = CX_ACCTS.map(function (a) { return cxMeta('last_push:' + a); }).filter(Boolean).map(function (m) { return m.at; }).sort();
    var last = pushes.length ? pushes[pushes.length - 1] : '';
    setHTML('cxTop', '<span><span class="dot' + (CX.data && CX.data.live ? '' : ' off') + '"></span>Sending from this page: <b>' + (CX.data && CX.data.live ? 'armed — Approve sends' : 'switched off — Approve only approves') + '</b></span>' +
      '<span>Last hand-over from the responder: <b>' + (last ? esc(cxUk(last)) + ' UK (' + esc(cxAgo(last)) + ' ago)' : 'not yet') + '</b> · a new tick every 15 minutes</span>' +
      '<span>' + all.length + ' enquiries in the last ' + CX.days + ' day' + (CX.days === 1 ? '' : 's') + '</span>');
  }

  // ---------- window + open-at-a-time ----------
  function cxPaintFilters() {
    var wh = '';
    CX_WINDOWS.forEach(function (w) { wh += cxBox(CX.days === w[0], w[1], null, 'data-cx-days="' + w[0] + '"', true); });
    if (CX.day) { wh += '<span class="cx-box sm on" data-cx-dayclear="1">Day ' + esc(cxDayLbl(CX.day)) + ' ✕</span>'; }
    if (CX.nature !== 'ALL') { wh += '<span class="cx-box sm on" data-cx-natclear="1">' + esc(cxNatName(CX.nature)) + ' ✕</span>'; }
    wh += '<span style="margin-left:auto" class="cx-row"><span class="cx-lbl" style="margin:0">Open at a time</span>' + [1, 3, 5, 10].map(function (n) { return cxBox(CX.pick === n, String(n), null, 'data-cx-pick="' + n + '"', true); }).join('') + '</span>';
    setHTML('cxWin', wh);
  }

  // ---------- charts (ECharts, the overview pages' library) ----------
  function cxPaintCharts() {
    var box = $('cxCharts'); if (!box) { return; }
    var pool = cxPool({ anyNat: true, anyStatus: true, anyDay: true });
    var who = CX.acct && CX.acct !== 'ALL' ? cxName(CX.acct) : 'all accounts';
    if (!pool.length) { box.innerHTML = '<div class="cx-hint">No enquiries in this window' + (CX.acct && CX.acct !== 'ALL' ? ' for ' + esc(who) : '') + '.</div>'; return; }
    box.innerHTML = '<div class="cx-split"><div class="cx-cbox"><div class="ct">Enquiries per day, by where they stand · press a day to work it<span class="r">' + esc(who) + '</span></div><div class="ch" id="cxChDay"></div></div>' +
      '<div class="cx-cbox"><div class="ct">By kind · press a bar to filter<span class="r">red = waiting</span></div><div class="ch" id="cxChKind"></div></div></div>' +
      '<div class="cx-cbox" style="margin-top:12px"><div class="ct">How the team answers, account by account · press an account<span class="r">bars = replies graded against my rules · diamonds = median hours to reply</span></div><div class="ch" id="cxChTeam" style="height:230px"></div></div>';

    /* 1. per day: stacked by state + the share answered within 4 h (line, right axis) */
    var days = [], d0 = new Date((CX.data.from || CX.data.today) + 'T00:00:00Z'), d1 = new Date(CX.data.today + 'T00:00:00Z');
    for (var t = d0.getTime(); t <= d1.getTime(); t += 86400000) { days.push(new Date(t).toISOString().slice(0, 10)); }
    var byDay = {}; days.forEach(function (d) { byDay[d] = { needs: 0, team: 0, hand: 0, sent: 0, ignored: 0, closed: 0, n: 0, fast: 0, replied: 0 }; });
    pool.forEach(function (c) { var r = byDay[c.day]; if (!r) { return; } var s = cxStatusOf(c); r[s === 'edited' || s === 'approved' ? 'hand' : s]++; r.n++; if (Number(c.has_team) && c.team_gap != null && c.team_gap !== '') { r.replied++; if (Number(c.team_gap) <= 4) { r.fast++; } } });
    var states = [['needs', 'Need a reply', CX_HEX.needs], ['team', 'Team answered', CX_HEX.team], ['hand', 'In your hands', CX_HEX.hand], ['sent', 'Sent from here', CX_HEX.sent], ['ignored', 'Set aside', CX_HEX.ignored], ['closed', 'Closed', CX_HEX.closed]];
    var labels = days.map(function (d) { return cxDayLbl(d); });
    var series = states.map(function (s, i) {
      return { name: s[1], type: 'bar', stack: 'st', data: days.map(function (d) { return byDay[d][s[0]] || 0; }), itemStyle: { color: s[2], borderRadius: i === states.length - 1 ? [3, 3, 0, 0] : 0 }, barMaxWidth: 34, emphasis: { focus: 'series' },
        label: { show: s[0] === 'needs', position: 'inside', color: '#fff', fontSize: 9, fontWeight: 800, formatter: function (p) { return p.value || ''; } } };
    });
    series.push({ name: 'Total', type: 'line', data: days.map(function (d) { return byDay[d].n; }), symbol: 'none', lineStyle: { width: 0 }, label: { show: true, position: 'top', color: '#c9cfd8', fontSize: 10, fontWeight: 800, formatter: function (p) { return p.value || ''; } }, tooltip: { show: false }, z: 1 });
    series.push({ name: 'Answered within 4 h', type: 'line', yAxisIndex: 1, data: days.map(function (d) { var r = byDay[d]; return r.replied ? Math.round(r.fast / r.replied * 100) : null; }), connectNulls: true, symbol: 'circle', symbolSize: 7, smooth: 0.3, lineStyle: { width: 2, color: '#f1c54a' }, itemStyle: { color: '#f1c54a', borderColor: '#1a1200', borderWidth: 1 }, z: 5 });
    cxChart('cxChDay', {
      backgroundColor: 'transparent', animation: false,
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: CX_TIP.backgroundColor, borderColor: CX_TIP.borderColor, textStyle: CX_TIP.textStyle,
        formatter: function (ps) { var i = ps && ps.length ? ps[0].dataIndex : 0, d = days[i], r = byDay[d]; if (!r) { return ''; } return '<b>' + esc(cxDayLbl(d)) + '</b> · ' + r.n + ' enquiries<br>' + states.map(function (s) { return r[s[0]] ? '<span style="color:' + s[2] + '">■</span> ' + r[s[0]] + ' ' + s[1].toLowerCase() : ''; }).filter(Boolean).join('<br>') + (r.replied ? '<br><span style="color:#f1c54a">◆</span> ' + Math.round(r.fast / r.replied * 100) + '% of the team’s ' + r.replied + ' replies within 4 h' : ''); } },
      legend: { top: 0, left: 0, textStyle: { color: '#9aa4b1', fontSize: 10 }, itemWidth: 10, itemHeight: 8, data: states.map(function (s) { return s[1]; }).concat(['Answered within 4 h']) },
      grid: { left: 36, right: 44, top: 34, bottom: 26 },
      xAxis: { type: 'category', data: labels, axisLabel: { color: CX_AX.color, fontSize: 10, interval: days.length > 16 ? Math.ceil(days.length / 16) - 1 : 0, formatter: function (v, i) { return days[i] === CX.data.today ? '{t|' + v + '}' : v; }, rich: { t: { color: '#e9a93c', fontWeight: 800, fontSize: 10 } } }, axisTick: { show: false }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.15)' } } },
      yAxis: [
        { type: 'value', minInterval: 1, axisLabel: CX_AX, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } }, max: function (v) { return Math.ceil(v.max * 1.18) || 1; } },
        { type: 'value', min: 0, max: 100, axisLabel: { color: '#b89a3a', fontSize: 10, formatter: '{value}%' }, splitLine: { show: false } }
      ],
      series: series
    }, function (p) { if (p.componentType !== 'series') { return; } var d = days[p.dataIndex]; if (!d) { return; } CX.day = CX.day === d ? null : d; cxReset(); if (!CX.acct) { CX.acct = 'ALL'; } cxRepaint(); });

    /* 2. by kind: horizontal, stacked by state, biggest first */
    var keys = cxNatKeys(pool), kr = {};
    keys.forEach(function (k) { kr[k] = cxCounts(pool.filter(function (c) { return (c.nature || 'OTHER') === k; })); });
    keys.sort(function (a, b) { return kr[a].n - kr[b].n; });
    var kstates = [['needs', 'Need a reply', CX_HEX.needs], ['team', 'Team answered', CX_HEX.team], ['hand', 'In your hands', CX_HEX.hand], ['sent', 'Sent from here', CX_HEX.sent], ['ignored', 'Set aside', CX_HEX.ignored], ['closed', 'Closed', CX_HEX.closed]];
    cxChart('cxChKind', {
      backgroundColor: 'transparent', animation: false,
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: CX_TIP.backgroundColor, borderColor: CX_TIP.borderColor, textStyle: CX_TIP.textStyle,
        formatter: function (ps) { var i = ps && ps.length ? ps[0].dataIndex : 0, k = keys[i], r = kr[k]; if (!r) { return ''; } return '<b>' + esc(cxNatName(k)) + '</b> · ' + r.n + '<br>' + kstates.map(function (s) { return r[s[0]] ? '<span style="color:' + s[2] + '">■</span> ' + r[s[0]] + ' ' + s[1].toLowerCase() : ''; }).filter(Boolean).join('<br>') + '<br><i>press to filter the page</i>'; } },
      grid: { left: 6, right: 30, top: 6, bottom: 6, containLabel: true },
      xAxis: { type: 'value', minInterval: 1, axisLabel: CX_AX, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } } },
      yAxis: { type: 'category', data: keys.map(function (k) { return cxNatName(k).split(' /')[0]; }), axisLabel: { color: function (v, i) { return keys[i] === CX.nature ? '#e9a93c' : '#aab2bd'; }, fontSize: 10.5, fontWeight: 700 }, axisTick: { show: false }, axisLine: { show: false } },
      series: kstates.map(function (s, i) {
        return { name: s[1], type: 'bar', stack: 'k', data: keys.map(function (k) { return kr[k][s[0]] || 0; }), itemStyle: { color: s[2], borderRadius: i === kstates.length - 1 ? [0, 3, 3, 0] : 0 }, barMaxWidth: 18,
          label: { show: s[0] === 'needs', position: 'inside', color: '#fff', fontSize: 9, fontWeight: 800, formatter: function (p) { return p.value || ''; } } };
      }).concat([{ name: 'Total', type: 'bar', stack: 'k', data: keys.map(function () { return 0; }), label: { show: true, position: 'right', color: '#c9cfd8', fontSize: 10, fontWeight: 800, formatter: function (p) { return kr[keys[p.dataIndex]].n; } }, itemStyle: { color: 'transparent' }, tooltip: { show: false } }])
    }, function (p) { if (p.componentType !== 'series') { return; } var k = keys[p.dataIndex]; if (!k) { return; } CX.nature = CX.nature === k ? 'ALL' : k; cxReset(); cxRepaint(); });

    /* 3. the team: per account, replies graded, median hours as a diamond on the right axis */
    var allW = cxPool({ anyAcct: true, anyNat: true, anyStatus: true, anyDay: true });
    var accts = CX_ACCTS.slice(), grade = {}, med = {}, nrep = {};
    accts.forEach(function (a) {
      var list = allW.filter(function (c) { return c.account === a && Number(c.has_team); }), g = { same: 0, breach: 0, long: 0, unmatched: 0 }, gaps = [];
      list.forEach(function (c) { var k = c.team_grade || 'unmatched'; g[k] = (g[k] || 0) + 1; if (c.team_gap != null && c.team_gap !== '') { gaps.push(Number(c.team_gap)); } });
      grade[a] = g; med[a] = cxMedian(gaps); nrep[a] = list.length;
    });
    var gk = Object.keys(CX_GRADE);
    cxChart('cxChTeam', {
      backgroundColor: 'transparent', animation: false,
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: CX_TIP.backgroundColor, borderColor: CX_TIP.borderColor, textStyle: CX_TIP.textStyle,
        formatter: function (ps) { var i = ps && ps.length ? ps[0].dataIndex : 0, a = accts[i]; if (!a) { return ''; } var g = grade[a]; return '<b>' + esc(cxName(a)) + '</b> · ' + nrep[a] + ' replies<br>' + gk.map(function (k) { return g[k] ? '<span style="color:' + CX_GRADE[k][1] + '">■</span> ' + g[k] + ' ' + CX_GRADE[k][0] : ''; }).filter(Boolean).join('<br>') + (med[a] != null ? '<br><span style="color:#f1c54a">◆</span> median ' + med[a].toFixed(1) + ' h to reply' : ''); } },
      legend: { top: 0, left: 0, textStyle: { color: '#9aa4b1', fontSize: 10 }, itemWidth: 10, itemHeight: 8, data: gk.map(function (k) { return CX_GRADE[k][0]; }).concat(['Median hours to reply']) },
      grid: { left: 36, right: 48, top: 34, bottom: 26 },
      xAxis: { type: 'category', data: accts.map(function (a) { return cxName(a); }), axisLabel: { color: function (v, i) { return accts[i] === CX.acct ? '#e9a93c' : '#aab2bd'; }, fontSize: 10.5, fontWeight: 700, interval: 0 }, axisTick: { show: false }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.15)' } } },
      yAxis: [
        { type: 'value', minInterval: 1, axisLabel: CX_AX, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } }, max: function (v) { return Math.ceil(v.max * 1.2) || 1; } },
        { type: 'value', min: 0, axisLabel: { color: '#b89a3a', fontSize: 10, formatter: '{value} h' }, splitLine: { show: false }, max: function (v) { return Math.ceil((v.max || 1) * 1.3); } }
      ],
      series: gk.map(function (k, i) {
        return { name: CX_GRADE[k][0], type: 'bar', stack: 'g', data: accts.map(function (a) { return grade[a][k] || 0; }), itemStyle: { color: CX_GRADE[k][1], borderRadius: i === gk.length - 1 ? [3, 3, 0, 0] : 0 }, barMaxWidth: 40,
          label: { show: k === 'breach', position: 'inside', color: '#fff', fontSize: 9, fontWeight: 800, formatter: function (p) { return p.value || ''; } } };
      }).concat([
        { name: 'Replies', type: 'line', data: accts.map(function (a) { return nrep[a]; }), symbol: 'none', lineStyle: { width: 0 }, label: { show: true, position: 'top', color: '#c9cfd8', fontSize: 10, fontWeight: 800, formatter: function (p) { return p.value || ''; } }, tooltip: { show: false } },
        { name: 'Median hours to reply', type: 'scatter', yAxisIndex: 1, data: accts.map(function (a) { return med[a] == null ? null : Math.round(med[a] * 10) / 10; }), symbol: 'diamond', symbolSize: 14, itemStyle: { color: '#f1c54a', borderColor: '#1a1200', borderWidth: 1 }, label: { show: true, position: 'right', color: '#f1c54a', fontSize: 10, fontWeight: 800, formatter: function (p) { return p.value == null ? '' : p.value + ' h'; } }, z: 6 }
      ])
    }, function (p) { if (p.componentType !== 'series') { return; } var a = accts[p.dataIndex]; if (!a) { return; } CX.acct = CX.acct === a ? 'ALL' : a; cxReset(); cxRepaint(); });
  }

  // ---------- the queue ----------
  function cxReset() { CX.open = []; CX.skipped = {}; CX.more = false; CX.drill = false; }
  function cxEnsureOpen(pool) {
    var keys = {}; cxAll().forEach(function (c) { keys[c.case_key] = 1; });
    CX.open = CX.open.filter(function (k) { return keys[k]; });
    var want = CX.drill ? Math.max(CX.pick, 10) : CX.pick;
    for (var i = 0; i < pool.length && CX.open.length < want; i++) { if (CX.open.indexOf(pool[i].case_key) < 0 && !CX.skipped[pool[i].case_key]) { CX.open.push(pool[i].case_key); } }
  }
  function cxPaintQueue() {
    var box = $('cxQueue'); if (!box) { return; }
    if (!CX.acct) {
      box.innerHTML = '<div class="cx-hint">Press a kind of enquiry above, then an account’s number — its cases open here with the replies. Or press an account box, or a state tile.</div>';
      return;
    }
    var pool = cxSorted(cxPool());
    var sd = cxStatusDef(CX.status);
    var where = esc(cxName(CX.acct)) + (CX.nature === 'ALL' ? '' : ' · ' + esc(cxNatName(CX.nature))) + (CX.day ? ' · ' + esc(cxDayLbl(CX.day)) : '');
    if (!pool.length) {
      CX.open = [];
      box.innerHTML = '<div class="cx-qhead"><h3>' + esc(sd[1]) + '</h3><span class="d">' + where + '</span></div><div class="cx-hint">Nothing here — ' + esc(sd[2]) + '. Press another tile, kind or account.</div>';
      return;
    }
    cxEnsureOpen(pool);
    var html = '<div class="cx-qhead"><h3>' + esc(sd[1]) + ' · ' + pool.length + '</h3><span class="d">' + where + ' · ' + CX.open.length + ' open</span>' +
      (pool.length > CX.open.length ? '<span class="cx-box sm" data-cx-openmore="5">Open 5 more</span>' : '') + '</div>';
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
      (cxReturned(c) ? '<span class="pill" style="background:var(--bad);color:#fff">new message</span>' : '') +
      (st === 'team' ? '<span class="pill" style="background:var(--ok-soft);color:var(--ok)">team replied</span>' : st === 'needs' ? '<span class="pill" style="background:var(--bad-soft);color:var(--bad)">no reply yet</span>' : st === 'ignored' ? '<span class="pill">set aside</span>' : '') +
      (c.sent_at ? '<span class="pill" style="background:var(--ok);color:#fff">sent</span>' : cxStr(c.decision) ? '<span class="pill" style="background:var(--warn-soft);color:var(--warn)">' + esc(c.decision) + '</span>' : '') +
      '<span class="age' + (hot ? ' hot' : '') + '" title="' + esc(cxUk(c.at)) + '">' + esc(age) + '</span></div>';
  }
  function cxCardShell(c) {
    return '<div class="cx-head"><span class="pill">' + esc(cxName(c.account)) + '</span><span>' + esc(cxUk(c.at)) + ' UK · ' + esc(cxAgo(c.at)) + ' ago</span>' +
      '<span class="pill nat">' + esc(c.nature_name || c.nature) + '</span><span class="pill act">' + esc(c.action || '') + '</span>' +
      (Number(c.has_team) ? '<span class="pill team">team has replied</span>' : '<span class="pill need">no reply from anyone yet</span>') +
      (cxReturned(c) ? '<span class="pill new">back — the buyer wrote again after you set it aside</span>' : cxIgnored(c) ? '<span class="pill">set aside ' + esc(cxUk(c.ignored_at)) + '</span>' : '') +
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
    var ignN = Number(d.ignored_n || 0), ignAt = cxStr(d.ignored_at);
    var msg = function (m, cls, i) {
      var fresh = ignAt && i >= ignN;
      return '<div class="cx-msg ' + (m.dir === 'in' ? 'in' : 'out') + (cls || '') + '"><div class="w">' + (m.dir === 'in' ? 'Buyer' : 'Team') + ' · ' + esc(cxUk(m.at)) + (m.subject && m.dir === 'in' ? ' · ' + esc(m.subject) : '') + (fresh ? ' · <span style="color:var(--bad)">new since you set it aside</span>' : '') + '</div>' + esc(m.body || '') + '</div>';
    };
    var conv = '';
    if (before.length) { conv += '<details class="cx-earlier"><summary>Earlier in this conversation · ' + before.length + ' message' + (before.length === 1 ? '' : 's') + '</summary>' + before.map(function (m, i) { return msg(m, '', i); }).join('') + '</details>'; }
    conv += now ? msg(now, ' now', idx) : '<div class="cx-msg in now"><div class="w">Buyer · ' + esc(cxUk(d.at)) + '</div>' + esc(d.buyer_msg || '') + '</div>';
    if (after.length) { conv += after.map(function (m, i) { return msg(m, '', idx + 1 + i); }).join(''); }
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
    var live = !!(CX.data && CX.data.live);
    var status = '';
    if (d.sent_at) { status = '<div class="cx-done sent">✔ Sent to the buyer ' + esc(cxUk(d.sent_at)) + ' — ' + esc(d.sent_detail || '') + '</div>'; }
    else if (decided === 'approved') { status = '<div class="cx-done ap">Approved by ' + esc(d.decided_by || '') + ' · ' + esc(cxUk(d.decided_at)) + (d.policy_id ? ' · kept as policy #' + d.policy_id : '') + ' — not sent yet' + (d.sent_detail && d.sent_detail.indexOf('failed') === 0 ? ' · <span style="color:var(--bad)">' + esc(d.sent_detail) + '</span>' : '') + '</div>'; }
    else if (decided) { status = '<div class="cx-done">' + esc(decided.charAt(0).toUpperCase() + decided.slice(1)) + ' by ' + esc(d.decided_by || '') + ' · ' + esc(cxUk(d.decided_at)) + (d.note ? ' · ' + esc(d.note) : '') + '</div>'; }
    if (ignAt && !d.sent_at && !Number(d.done)) { status += '<div class="cx-done">' + (Number(d.hist_n || hist.length) > ignN ? '<span style="color:var(--bad)">Back: the buyer wrote again after you set it aside ' + esc(cxUk(ignAt)) + '.</span>' : 'Set aside ' + esc(cxUk(ignAt)) + ' — it stays out of the queue until the buyer writes again.') + '</div>'; }
    var acts = '';
    if (d.sent_at) {
      acts = '<div class="cx-acts"><button class="cx-btn" data-cx-act="close">Next</button></div>';
    } else {
      var closed = Number(d.done) === 1;
      acts = (d.team && !closed ? '<div class="cx-hand">⚠ The team has already answered this one (above). Approve would send a second reply; Done closes it without sending.</div>' : '') +
        '<div class="cx-acts">' +
        (closed ? '' : '<button class="cx-btn amend" data-cx-act="save" title="Keep your wording; stays pending">Save edit</button>') +
        (closed ? '' : '<button class="cx-btn ok" data-cx-act="approve" title="' + (live ? 'Approve this text and send it to the buyer now' : 'Sending is switched off: this approves only') + '">' + (live ? 'Approve & send' : 'Approve') + '</button>') +
        (closed ? '' : '<button class="cx-btn ghost" data-cx-act="policy">Keep as my policy…</button>') +
        (closed ? '' : '<button class="cx-btn ghost" data-cx-act="ignore" title="Watch only: out of the queue until the buyer writes again">Ignore for now</button>') +
        (closed ? '' : '<button class="cx-btn bad" data-cx-act="reject">Reject</button>') +
        (closed ? '' : '<button class="cx-btn ghost" data-cx-act="done">Done · no send</button>') +
        (decided === 'approved' && live ? '<button class="cx-btn exec" data-cx-act="execute">Send now</button>' : '') +
        (decided || ignAt ? '<button class="cx-btn ghost" data-cx-act="reopen">Reopen</button>' : '') +
        (closed ? '' : '<span class="cx-step">' + (live ? 'Approve & send asks once, then the Engine sends exactly this text' : 'sending is off — Approve keeps the text ready') + '</span>') +
        '</div>' +
        '<div class="cx-pol" data-cx-panel="pol" style="display:none">' +
        '<label><input type="checkbox" data-cx-polon checked> Keep this reply as my policy for <b>' + esc(d.nature_name || d.nature) + '</b> enquiries' + (live ? ', and send it to this buyer' : '') + '</label>' +
        '<div class="cx-row" style="margin-top:8px"><span class="cx-box sm on" data-cx-scope="all">All accounts</span><span class="cx-box sm" data-cx-scope="account">' + esc(cxName(d.account)) + ' only</span>' +
        '<span class="cx-box sm on" data-cx-byact="0">Any wording of this kind</span><span class="cx-box sm" data-cx-byact="1">Only when the system picks ' + esc(d.action || '') + '</span></div>' +
        '<input type="text" data-cx-poltext placeholder="One line on what the policy says" value="' + esc('For ' + (d.nature_name || d.nature) + ' enquiries, reply in these words.') + '">' +
        '<div class="cx-acts"><button class="cx-btn ok" data-cx-act="approve-policy">' + (live ? 'Approve, keep as policy & send' : 'Approve & keep as policy') + '</button><button class="cx-btn" data-cx-act="panel-close">Cancel</button></div></div>' +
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
      var word = { save: 'Edit saved, left pending', reject: 'Rejected', reopen: 'Reopened', done: 'Marked done', ignore: 'Set aside — it comes back when the buyer writes again' }[decision] || ('Approved' + (r && r.policy_id ? ' · kept as policy #' + r.policy_id : ''));
      toast(word);
      return r;
    }).catch(function (e) { toast(String((e && e.message) || e)); cxBusy(card, false); throw e; });
  }
  /* 4 Dec (owner): "Approve means you go and execute it" — one confirm, then approve + send in one go */
  function cxApproveSend(card, d, extra) {
    var ta = card.querySelector('textarea');
    var text = cxStr(ta ? ta.value : (d.final_text || d.draft)).trim();
    if (!text) { toast('Write the reply first'); return; }
    var live = !!(CX.data && CX.data.live);
    if (live && !window.confirm('Approve and SEND this reply to ' + d.buyer + ' on ' + cxName(d.account) + ' through eBay now?' + (d.team ? '\n\nNOTE: the team has already replied to this enquiry; this would be a second message.' : '') + (extra && extra.policy ? '\n\nIt is also kept as your standing policy for ' + (d.nature_name || d.nature) + ' enquiries.' : '') + '\n\n' + text.slice(0, 500) + (text.length > 500 ? '…' : ''))) { return; }
    cxDecide(card, d, 'approve', extra).then(function () {
      if (!live) { return cxAfter(d.case_key, false); }
      return api('csShadowExecute', { case_key: d.case_key }).then(function (r) {
        toast('Sent — ' + ((r && r.detail) || 'eBay accepted it'));
        return cxAfter(d.case_key, true);
      }).catch(function (e) { toast('Approved, but not sent: ' + String((e && e.message) || e)); return cxAfter(d.case_key, false); });
    }).catch(function () {});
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
      var simple = function (dec, extra, drop) { cxDecide(card, d, dec, extra).then(function () { return cxAfter(d.case_key, drop); }).catch(function () {}); };
      if (act === 'close') { CX.open = CX.open.filter(function (k) { return k !== d.case_key; }); CX.skipped[d.case_key] = 1; cxPaintQueue(); }
      else if (act === 'save') { simple('save', null, false); }
      else if (act === 'approve') { cxApproveSend(card, d, null); }
      else if (act === 'policy') { panel('pol'); }
      else if (act === 'approve-policy') {
        var on = card.querySelector('[data-cx-polon]'); var st = card.querySelector('[data-cx-poltext]');
        cxApproveSend(card, d, { policy: !!(on && on.checked), scope: pol.scope, by_action: !!pol.byact, statement: st ? st.value : '' });
      }
      else if (act === 'ignore') { simple('ignore', null, true); }
      else if (act === 'reject') { panel('rej'); }
      else if (act === 'panel-close') { panel(''); }
      else if (act === 'reject-save') { var rn = card.querySelector('[data-cx-rejnote]'); simple('reject', { note: rn ? rn.value : '' }, true); }
      else if (act === 'done') { simple('done', null, true); }
      else if (act === 'execute') { cxExecute(card, d); }
      else if (act === 'reopen') { simple('reopen', null, false); }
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
  function cxScrollQueue() { var q = $('cxQueue'); if (q) { setTimeout(function () { q.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); } }

  VIEWS.csShadow = {
    label: 'eBay Customer Service',
    order: 11.5,
    roles: CX_ROLES,
    icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
    render: function () {
      return '<div id="cxRoot"><div class="hgroup enter d1"><h1>eBay <span class="goldtext">Customer Service</span></h1>' +
        '<span class="sub">Every buyer enquiry on every account, read through eBay’s API · how I would answer, beside the team’s reply · approve & send, edit, keep as policy, set aside</span>' +
        '<button class="minibtn" id="cxRefresh" style="margin-left:auto">Refresh</button></div>' +
        '<div class="cx-top" id="cxTop"></div>' +
        '<div class="card enter d2"><div class="bd">' +
        '<div class="cx-kpis" id="cxTiles"></div>' +
        '<div class="cx-lbl" style="margin-top:0">Kinds of enquiry · press a kind, then an account’s number: its cases open below<span class="r">red = waiting for a reply · All = every account</span></div><div class="cx-issues" id="cxIssues"></div>' +
        '<div class="cx-lbl">Account<span class="r">red number = enquiries nobody has answered</span></div><div class="cx-accts" id="cxAccts"></div>' +
        '<div class="cx-lbl">Window</div><div class="cx-row" id="cxWin"></div>' +
        '</div></div>' +
        '<div id="cxQueue"></div>' +
        '<div class="card enter d3" style="margin-top:14px"><div class="bd"><div id="cxCharts"></div></div></div>' +
        '<div class="card enter d3" style="margin-top:16px"><div class="bd" id="cxUnd"></div></div></div>';
    },
    init: function () {
      CX.open = []; CX.skipped = {}; CX.det = {}; CX.more = false; CX.day = null; CX.drill = false;
      var rf = $('cxRefresh'); if (rf) { rf.onclick = function () { CX.det = {}; cxLoad(!!CX.acct).then(function () { if (CX.acct) { cxPaintQueue(); } }); }; }
      var root = $('cxRoot');
      if (!root) { return; }
      root.onclick = function (ev) {
        var t = ev.target.closest('[data-cx-drill],[data-cx-acct],[data-cx-nat],[data-cx-natclear],[data-cx-status],[data-cx-days],[data-cx-dayclear],[data-cx-pick],[data-cx-open],[data-cx-openmore],[data-cx-more],[data-cx-pol]');
        if (!t) { return; }
        if (t.hasAttribute('data-cx-drill')) {
          /* the owner's drill: this kind, this account, every open case, all of them opened */
          ev.stopPropagation();
          var parts = t.getAttribute('data-cx-drill').split('|');
          var same = CX.acct === parts[0] && CX.nature === parts[1] && CX.drill;
          cxReset();
          if (same) { CX.acct = null; CX.nature = 'ALL'; CX.status = 'needs'; cxRepaint(); return; }
          CX.acct = parts[0]; CX.nature = parts[1]; CX.status = 'live'; CX.drill = true;
          cxRepaint(); cxScrollQueue();
        }
        else if (t.hasAttribute('data-cx-acct')) { CX.acct = CX.acct === t.getAttribute('data-cx-acct') ? null : t.getAttribute('data-cx-acct'); cxReset(); cxRepaint(); if (CX.acct) { cxScrollQueue(); } }
        else if (t.hasAttribute('data-cx-nat')) { var k0 = t.getAttribute('data-cx-nat'); CX.nature = CX.nature === k0 ? 'ALL' : k0; cxReset(); cxRepaint(); }
        else if (t.hasAttribute('data-cx-natclear')) { CX.nature = 'ALL'; cxReset(); cxRepaint(); }
        else if (t.hasAttribute('data-cx-status')) { CX.status = t.getAttribute('data-cx-status'); cxReset(); if (!CX.acct) { CX.acct = 'ALL'; } cxRepaint(); cxScrollQueue(); }
        else if (t.hasAttribute('data-cx-dayclear')) { CX.day = null; cxReset(); cxRepaint(); }
        else if (t.hasAttribute('data-cx-pick')) { CX.pick = Number(t.getAttribute('data-cx-pick')) || 1; cxPaintFilters(); if (CX.acct) { cxPaintQueue(); } }
        else if (t.hasAttribute('data-cx-days')) { CX.days = Number(t.getAttribute('data-cx-days')) || 7; CX.day = null; cxReset(); CX.det = {}; cxLoad(!!CX.acct).then(function () { if (CX.acct) { cxPaintQueue(); } }); }
        else if (t.hasAttribute('data-cx-open')) { var k = t.getAttribute('data-cx-open'); delete CX.skipped[k]; if (CX.open.indexOf(k) < 0) { if (CX.open.length >= Math.max(CX.pick, 10)) { CX.open.shift(); } CX.open.push(k); } cxPaintQueue(); var el = cxCardEl(k); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
        else if (t.hasAttribute('data-cx-openmore')) { var pool = cxSorted(cxPool()); var added = 0; for (var i = 0; i < pool.length && added < 5; i++) { if (CX.open.indexOf(pool[i].case_key) < 0) { CX.open.push(pool[i].case_key); added++; } } cxPaintQueue(); }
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
      if (!CX.resized) { CX.resized = true; window.addEventListener('resize', function () { var ec = window.echarts; if (!ec) { return; } ['cxChDay', 'cxChKind', 'cxChTeam'].forEach(function (id) { var el = $(id); var i = el && ec.getInstanceByDom(el); if (i) { i.resize(); } }); }); }
      cxLoad(false);
    }
  };
})();

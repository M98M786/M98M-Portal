/* view-csShadow.js — eBay Live Customer Service (owner, 4 Dec 2026; rebuilt the same night; renamed 7 Dec).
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
 * 7 Dec (owner): the Customer Service team (roles CS / Customer Service) and the Team Lead have the page in
 * full — approve, send, policies, lookup — "no element withheld"; the engine admits the same roles. */
(function () {
  'use strict';

  var CX_ROLES = ['Management', 'Ops Head', 'Team Lead', 'CS', 'Customer Service'];
  function cxMgmt() { return CX_ROLES.indexOf(String(STATE.user && STATE.user.role)) >= 0 || !!(STATE.user && STATE.user.super); }   // 7 Dec: every role on the page acts in full
  var CX_ACCTS = ['hasib', 'saif', 'hafiza', 'amna', 'azhar', 'abrt'];
  var CX_NAT_ORDER = ['WIMO', 'POD', 'FAULT', 'DAMAGE', 'WRONG', 'NAD', 'RETURN', 'CANCEL', 'PRESALE', 'POSTSALE_Q', 'INVOICE', 'FEEDBACK', 'ACK', 'OTHER'];
  var CX_WINDOWS = [[7, '7 days'], [14, '14 days'], [30, '30 days']]; /* 9 Dec (owner): Today / Since yesterday / 3 days gone, the day boxes already show each day */
  var CX_STATUS = [
    ['needs', 'Needs a reply', 'nobody has answered the buyer yet', 'bad'],
    ['team', 'Team answered', 'the team replied; your verdict on it', 'blue'],
    ['edited', 'Edited, not approved', 'you saved a reply and left it pending', 'warn'],
    ['approved', 'Approved, not sent', 'approved while sending was off, or the send failed', 'gold'],
    ['sent', 'Sent from here', 'went to the buyer through eBay', 'ok'],
    ['ignored', 'Set aside', 'ignored for now — back the moment the buyer writes again', 'dim'],
    ['closed', 'Closed', 'rejected or marked done', 'dim'],
    ['live', 'Open', 'waiting for a reply, or in your hands', 'gold'],
    ['all', 'Everything', 'every enquiry in the window', 'dim']];
  var CX_TONE = { bad: 'var(--bad)', blue: 'var(--blue)', warn: 'var(--warn)', gold: 'var(--gold-a)', ok: 'var(--ok)', dim: 'var(--text-3)' };
  var CX_HEX = { needs: '#e5533d', team: '#5b9cf6', hand: '#e9a93c', sent: '#2fb170', ignored: '#8a93a0', closed: '#4a5059' };
  var CX_GRADE = { same: ['same line as the rule', '#2fb170'], breach: ['against a rule', '#e5533d'], long: ['long where short would do', '#e9a93c'], unmatched: ['not matched to a rule', '#6b7480'] };

  VIEW_CSS.push(
    /* 9 Dec 2026 (owner): the reply desk — the focus view hides everything but the case; the list rows; the date pickers */
    '#cxRoot.cx-focus .cx-main{display:none}' +
    '.cx-fnav{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:4px 0 10px}.cx-fnav .d{font-size:12px;color:var(--text-3);font-weight:700;flex:1;min-width:160px}' +
    '.cx-list{display:flex;flex-direction:column}.cx-rowi .dot{width:8px;height:8px;border-radius:50%;background:transparent;border:1px solid var(--gold-line-hi);flex:none}.cx-rowi .dot.on{background:var(--blue);border-color:var(--blue)}.cx-rowi .b{font-weight:800;color:var(--text-2);flex:none;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cx-rowi.un .b,.cx-rowi.un .s{color:var(--text)}.cx-rowi .t{flex:none;font-variant-numeric:tabular-nums;color:var(--text-3);font-size:11.5px;font-weight:700;min-width:38px}' +
    '.cx-rowi .pill.nat{background:var(--blue-soft);color:var(--blue-2)}.cx-rowi .pill.need{background:var(--bad-soft);color:var(--bad)}.cx-rowi .pill.team{background:var(--ok-soft);color:var(--ok)}.cx-rowi .pill.sent{background:var(--ok);color:#fff}.cx-rowi .pill.dec{background:var(--warn-soft);color:var(--warn)}.cx-rowi .pill.new{background:var(--bad);color:#fff}.cx-rowi .pill.po{background:rgba(229,83,61,.18);color:#ff8a75}' +
    '.cx-dpick{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--gold-line-hi);border-radius:12px;padding:3px 9px;font-size:11px;font-weight:800;color:var(--text-3);background:var(--panel)}.cx-dpick.on{border-color:var(--gold-a);background:rgba(233,169,60,.12);color:var(--text)}.cx-dpick label{cursor:pointer}.cx-dpick input[type=date]{background:var(--panel-2);color:var(--text);border:1px solid var(--gold-line-hi);border-radius:8px;padding:3px 7px;font:inherit;font-size:11.5px;font-weight:700}.cx-dpick input[type=date]::-webkit-calendar-picker-indicator{filter:invert(.8)}' +
    '.cx-rw{font-size:11.5px;color:var(--text-2);font-weight:700;margin-left:auto}.cx-chip.z{opacity:.5}' +
    '#cxMore .card{margin-top:10px}#cxMore .cx-fbody:not(.open){display:none!important}' +
    '.cx-top.shut{display:none}.cx-top{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:12px;color:var(--text-2);margin:0 0 12px}.cx-top b{color:var(--text)}.cx-top .dot{width:8px;height:8px;border-radius:50%;background:var(--ok);display:inline-block;margin-right:5px}.cx-top .dot.off{background:var(--bad)}' +
    '.cx-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:8px;margin-bottom:14px}' +
    '.cx-kpi{background:linear-gradient(180deg,var(--panel-2),var(--panel));border:1px solid var(--gold-line);border-radius:12px;padding:10px 12px;position:relative;overflow:hidden;cursor:pointer;transition:border-color .15s,transform .15s}' +
    '.cx-kpi::after{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:var(--tone,var(--gold-b));opacity:.75}' +
    '.cx-kpi:hover{border-color:var(--gold-a);transform:translateY(-1px)}.cx-kpi.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset;background:linear-gradient(180deg,rgba(233,169,60,.14),var(--panel))}' +
    '.cx-kpi .l{font-size:9.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-3)}.cx-kpi .v{font-size:clamp(18px,1.7vw,24px);font-weight:900;margin-top:4px;font-variant-numeric:tabular-nums;color:var(--tone,var(--text))}.cx-kpi .s{font-size:10px;color:var(--text-3);margin-top:2px;line-height:1.3}' +
    '.cx-lbl{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin:9px 0 5px;display:flex;align-items:center;gap:10px}.cx-lbl .r{margin-left:auto;text-transform:none;letter-spacing:0;font-weight:700;color:var(--text-3)}' +
    /* the issues board */
    '.cx-issues{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}' +
    '.cx-is{border:1px solid var(--gold-line-hi);border-radius:14px;padding:10px 12px;background:var(--panel);cursor:pointer;transition:all .15s;position:relative;min-width:0}.cx-is:hover{border-color:var(--gold-a)}.cx-is.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset;background:linear-gradient(135deg,rgba(233,169,60,.16),rgba(233,169,60,.03))}.cx-is.z{opacity:.55}' +
    '.cx-is .nm{font-weight:800;font-size:12.5px;color:var(--text);line-height:1.2}.cx-is .big{display:flex;align-items:baseline;gap:8px;margin-top:4px}.cx-is .big b{font-size:24px;font-weight:900;letter-spacing:-.02em;color:var(--text);font-variant-numeric:tabular-nums}.cx-is .big small{font-size:11px;font-weight:800;color:var(--bad)}.cx-is .big small.z{color:var(--text-3);font-weight:700}' +
    '.cx-is .bar{display:flex;height:5px;border-radius:3px;overflow:hidden;margin-top:7px;background:rgba(255,255,255,.06)}.cx-is .bar i{display:block;height:100%}' +
    '.cx-is .ac{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}.cx-is .a{border:1px solid var(--gold-line);border-radius:8px;padding:3px 7px;font-size:10.5px;font-weight:800;color:var(--text-2);background:var(--panel-2);cursor:pointer;white-space:nowrap}.cx-is .a b{color:var(--text);margin-left:4px;font-variant-numeric:tabular-nums}.cx-is .a i{font-style:normal;color:var(--bad);margin-left:3px}.cx-is .a:hover{border-color:var(--gold-a)}.cx-is .a.on{border-color:var(--gold-a);background:rgba(233,169,60,.18);color:var(--text)}.cx-is .a.z{opacity:.5}' +
    '.cx-is .a.all{border-style:dashed}' +
    /* accounts */
    '.cx-accts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}' +
    '.cx-acct{border:1px solid var(--gold-line-hi);border-radius:12px;padding:7px 11px;cursor:pointer;background:var(--panel);transition:all .15s;user-select:none;position:relative}' +
    '.cx-acct:hover{border-color:var(--gold-a)}.cx-acct.on{background:linear-gradient(135deg,rgba(233,169,60,.22),rgba(233,169,60,.05));border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.cx-acct .nm{font-weight:800;font-size:12.5px;color:var(--text)}.cx-acct .big{font-size:21px;font-weight:900;letter-spacing:-.02em;margin-top:2px;color:var(--bad);font-variant-numeric:tabular-nums}.cx-acct .big.z{color:var(--text-3)}.cx-acct .big small{font-size:10px;font-weight:700;color:var(--text-3);margin-left:5px;letter-spacing:0}' +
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
    '.cx-foldbar{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 4px}.cx-fchip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--gold-line-hi);border-radius:9px;padding:5px 10px;font-size:11.5px;font-weight:800;color:var(--text-2);background:var(--panel);cursor:pointer;user-select:none}.cx-fchip svg{color:var(--gold-a)}.cx-fchip i{font-style:normal;color:var(--text-3);font-size:10px}.cx-fchip:hover{border-color:var(--gold-a)}.cx-fchip.on{border-color:var(--gold-a);color:var(--text);background:linear-gradient(135deg,rgba(233,169,60,.16),rgba(233,169,60,.03))}.cx-fbody:not(.open){display:none!important}.cx-fbody.open{margin-top:10px}' +
    '.cx-cbox .ch{width:100%;height:250px}.cx-cbox .ch.tall{height:290px}.cx-cbox .empty{color:var(--text-3);font-size:12px;padding:30px 0;text-align:center}' +
    '.cx-legend{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11px;color:var(--text-2);margin:6px 0 0}.cx-legend i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px;vertical-align:-1px}.cx-legend b{color:var(--text)}' +
    /* queue */
    '.cx-qhead{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:16px 0 8px}.cx-qhead h3{margin:0;font-size:16px;font-weight:900}.cx-qhead .d{font-size:12px;color:var(--text-3);font-weight:700}' +
    '.cx-case{border:1px solid var(--gold-a);border-radius:14px;background:linear-gradient(180deg,rgba(233,169,60,.07),rgba(233,169,60,.015) 80px,var(--panel));padding:16px 18px;margin-top:12px;animation:cxIn .25s ease-out}@keyframes cxIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
    '.cx-case.sent{border-color:var(--ok)}.cx-case.closed,.cx-case.ignored{border-color:var(--gold-line-hi);opacity:.85}' +
    '.cx-head{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12.5px;color:var(--text-2)}.cx-head .pill{background:var(--panel-2);color:var(--text)}.cx-head .pill.nat{background:var(--blue-soft);color:var(--blue-2)}.cx-head .pill.po{background:rgba(229,83,61,.18);color:#ff8a75;font-weight:800;cursor:pointer}.cx-head .pill.act{background:rgba(233,169,60,.15);color:var(--gold-a)}.cx-head .pill.team{background:var(--ok-soft);color:var(--ok)}.cx-head .pill.dec{background:var(--warn-soft);color:var(--warn)}.cx-head .pill.sent{background:var(--ok);color:#fff}.cx-head .pill.need{background:var(--bad-soft);color:var(--bad)}.cx-head .pill.new{background:var(--bad);color:#fff}' +
    '.cx-head .x{margin-left:auto;background:none;border:1px solid var(--gold-line);color:var(--text-2);border-radius:99px;padding:4px 10px;font:inherit;font-size:11px;font-weight:800;cursor:pointer}.cx-head .x:hover{border-color:var(--gold-a);color:var(--text)}' +
    '.cx-item{display:flex;gap:12px;align-items:flex-start;margin:12px 0;padding:10px 12px;border:1px solid var(--gold-line);border-radius:12px;background:var(--panel-2)}.cx-item img{width:56px;height:56px;object-fit:cover;border-radius:8px;background:#fff;flex:none}.cx-item .tt{font-weight:800;font-size:13px}.cx-item .meta{font-size:12px;color:var(--text-2);margin-top:3px;line-height:1.5}' +
    '.cx-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:8px}@media(max-width:980px){.cx-grid{grid-template-columns:1fr}}.cx-sec{min-width:0}' +
    '.cx-sec h4{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin:8px 0 6px}' +
    '.cx-msg{border-left:3px solid var(--gold-line-hi);padding:6px 10px;margin:6px 0;font-size:12.5px;white-space:pre-wrap;word-break:break-word;background:var(--panel-2);border-radius:0 8px 8px 0}.cx-msg.in{border-left-color:var(--blue)}.cx-msg.in.now{border-left-color:var(--bad);background:var(--bad-soft)}.cx-msg.out{border-left-color:var(--ok)}' +
    '.cx-msg .w{font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-3);margin-bottom:3px}.cx-msg.in.now .w{color:var(--bad)}' +
    '.cx-earlier summary{cursor:pointer;font-size:12px;font-weight:700;color:var(--text-2);padding:4px 0}' +
    '.cx-pics{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;white-space:normal}.cx-pics a{display:block}.cx-pics img{width:120px;height:120px;object-fit:cover;border-radius:8px;border:1px solid var(--line);background:#fff;cursor:zoom-in}' +
    '.cx-att{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0 2px;font-size:12px;color:var(--text-3)}.cx-att label{cursor:pointer}.cx-att-list{display:flex;gap:6px;flex-wrap:wrap;align-items:center}' +
    '.cx-thumb{position:relative;display:inline-block}.cx-thumb img{width:56px;height:56px;object-fit:cover;border-radius:6px;border:1px solid var(--line);background:#fff}.cx-thumb b{position:absolute;top:-6px;right:-6px;width:18px;height:18px;border-radius:50%;background:var(--bad);color:#fff;font-size:12px;line-height:18px;text-align:center;cursor:pointer}' +
    '.cx-dslot{margin:0 0 10px}.cx-dslot .cx-dos{margin:0}.cx-dslot .cx-dos .card{margin-top:0}.cx-dosbox>summary{cursor:pointer;font-size:12px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:var(--gold-a);padding:4px 0}' +
    '.cx-conv{max-height:620px;overflow:auto;padding-right:4px}' +
    '.cx-wline{display:flex;align-items:center;gap:12px;flex-wrap:nowrap;width:100%}.cx-wline .cx-dstrip{flex:1 1 auto;min-width:0;padding:0 0 2px}.cx-wline .cx-dbox{min-width:96px;padding:5px 8px;font-size:11px}.cx-wline .cx-dbox b{font-size:11.5px}.cx-wctl{flex:0 0 auto;display:flex;flex-wrap:wrap;gap:4px;align-items:center;max-width:560px;justify-content:flex-end}.cx-wctl>.cx-row{grid-column:1/-1;gap:4px}.cx-wctl .cx-box{padding:3px 9px;font-size:11px}@media(max-width:900px){.cx-wline{flex-wrap:wrap}}' +
    '.cx-dstrip{flex-basis:100%;display:flex;gap:8px;overflow-x:auto;padding:8px 0 2px}.cx-dbox{flex:0 0 auto;min-width:118px;border:1px solid var(--line);border-radius:10px;padding:7px 10px;cursor:pointer;display:flex;flex-direction:column;gap:2px;font-size:12px;background:var(--bg-2,transparent)}.cx-dbox b{font-size:12.5px}.cx-dbox .bad{color:var(--bad);font-weight:800}.cx-dbox .mute{color:var(--text-3)}.cx-dbox.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}.cx-dbox:hover{border-color:var(--gold-a)}' +
    '.cx-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin:0 0 8px}' +
    '.cx-opt{border:1px solid var(--gold-line-hi);border-radius:12px;padding:9px 11px;cursor:pointer;background:var(--panel);transition:all .15s;position:relative}.cx-opt:hover{border-color:var(--blue)}.cx-opt.on{border-color:var(--gold-a);background:linear-gradient(135deg,rgba(233,169,60,.2),rgba(233,169,60,.05));box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.cx-opt .k{font-size:9.5px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--gold-a)}.cx-opt .k i{display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;background:var(--gold-a);color:#1a1200;font-style:normal;font-size:10px;margin-right:6px}.cx-opt .t{font-size:12px;font-weight:800;color:var(--text);margin-top:3px;line-height:1.3}.cx-opt .p{font-size:11px;color:var(--text-3);margin-top:4px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.cx-opt.empty .t{color:var(--text-3)}' +
    '.cx-ta{width:100%;min-height:190px;border:1px solid var(--gold-line-hi);border-radius:10px;background:var(--panel-2);color:var(--text);padding:10px 12px;font:inherit;font-size:13px;line-height:1.5;resize:vertical}.cx-ta:focus{border-color:var(--gold-a);outline:none}.cx-ta.dirty{border-color:var(--warn)}' +
    '.cx-why{font-size:12px;color:var(--text-2);margin:6px 0;line-height:1.5}.cx-why b{color:var(--text)}.cx-hand{font-size:12px;color:var(--warn);margin:4px 0;line-height:1.5}' +
    '.cx-team{border:1px dashed var(--gold-line-hi);border-radius:10px;padding:10px 12px;margin-top:8px;font-size:12.5px;background:var(--panel-2)}.cx-team pre{white-space:pre-wrap;word-break:break-word;font:inherit;margin:6px 0}.cx-team .v{font-weight:800;color:var(--blue-2)}.cx-team .g{display:inline-block;border-radius:99px;padding:1px 8px;font-size:10.5px;font-weight:800;margin-left:6px;color:#fff}' +
    '.cx-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;align-items:center}' +
    '.cx-btn{border:1px solid var(--gold-line-hi);border-radius:10px;padding:9px 16px;font-weight:800;font-size:12.5px;cursor:pointer;background:var(--panel-2);color:var(--text);transition:all .15s}.cx-btn:hover{filter:brightness(1.08)}' +
    '.cx-btn.ok{background:var(--ok);color:#fff;border-color:var(--ok)}.cx-btn.amend{background:var(--blue);color:#fff;border-color:var(--blue)}.cx-btn.pink{background:#ff69b4;color:#1a0712;border-color:#ff69b4}.cx-btn.bad{background:var(--bad-soft);color:var(--bad);border-color:var(--bad)}.cx-btn.exec{background:linear-gradient(135deg,var(--gold-c),var(--gold-a));color:var(--gold-ink,#1a1200);border-color:var(--gold-a)}.cx-btn.ghost{background:transparent}.cx-btn:disabled{opacity:.5;cursor:default}' +
    '.cx-step{font-size:11.5px;color:var(--text-3);font-weight:700;margin-left:auto}' +
    '.cx-pol{border:1px solid var(--gold-line);border-radius:10px;padding:10px 12px;margin-top:10px;background:var(--panel-2);font-size:12.5px}.cx-pol input[type=text]{width:100%;border:1px solid var(--gold-line-hi);border-radius:8px;background:var(--panel);color:var(--text);padding:7px 10px;font:inherit;font-size:12.5px;margin-top:6px}.cx-pol label{display:flex;gap:8px;align-items:center;font-weight:700}' +
    '.cx-done{font-size:12.5px;color:var(--text-2);margin-top:10px;font-weight:700}.cx-done.sent{color:var(--ok)}.cx-done.ap{color:var(--gold-a)}' +
    '.cx-next{margin-top:14px}.cx-next h4{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800;margin:0 0 6px}.cx-gh{font-size:11px;font-weight:900;color:var(--gold-a);margin:10px 0 4px;letter-spacing:.04em}.cx-gh small{color:var(--text-3);font-weight:700;margin-left:6px}' +
    '.cx-rowi{display:flex;gap:10px;align-items:center;padding:8px 10px;border:1px solid var(--gold-line);border-radius:10px;margin:5px 0;cursor:pointer;font-size:12.5px;background:var(--panel);transition:border-color .15s}.cx-rowi:hover{border-color:var(--gold-a);background:rgba(233,169,60,.04)}' +
    '.cx-rowi img{width:34px;height:34px;object-fit:cover;border-radius:6px;background:#fff;flex:none}.cx-rowi .s{color:var(--text-2);flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cx-rowi .pill{flex:none;background:var(--panel-2);color:var(--text)}.cx-rowi .age{flex:none;font-size:11px;color:var(--text-3);font-weight:700;min-width:48px;text-align:right}.cx-rowi .age.hot{color:var(--bad)}' +
    '.cx-und h3{font-size:14px;font-weight:800;margin:14px 0 6px}.cx-und p,.cx-und li{font-size:12.5px;line-height:1.55}.cx-und ul{padding-left:18px;margin:4px 0}.cx-und table{width:100%;border-collapse:collapse;font-size:12px;margin:8px 0}.cx-und th,.cx-und td{border-bottom:1px solid var(--gold-line);padding:6px 8px;text-align:left;vertical-align:top}.cx-und th{font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-3)}.cx-und details summary{cursor:pointer;font-weight:800;font-size:13px;padding:6px 0}' +
    /* the effort study */
    '.cx-effbtn{margin-left:auto;display:inline-flex;align-items:center;gap:8px;border:1px solid var(--gold-a);border-radius:12px;padding:8px 14px;font-weight:800;font-size:12.5px;cursor:pointer;background:linear-gradient(135deg,rgba(233,169,60,.22),rgba(233,169,60,.04));color:var(--text);transition:all .15s}.cx-effbtn:hover{filter:brightness(1.1)}.cx-effbtn.on{box-shadow:0 0 0 1px var(--gold-a) inset}.cx-effbtn i{font-style:normal;color:var(--gold-a)}' +
    '.cx-eff h2{font-size:17px;font-weight:900;margin:0 0 4px}.cx-eff .lead{font-size:12.5px;color:var(--text-2);line-height:1.55;margin:0 0 12px;max-width:900px}.cx-eff .lead b{color:var(--text)}' +
    '.cx-effk{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:12px}.cx-effk .k{border:1px solid var(--gold-line);border-radius:12px;padding:9px 12px;background:var(--panel)}.cx-effk .k .l{font-size:9.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-3)}.cx-effk .k .v{font-size:22px;font-weight:900;margin-top:3px;font-variant-numeric:tabular-nums;color:var(--tone,var(--text))}.cx-effk .k .s{font-size:10.5px;color:var(--text-3);margin-top:2px;line-height:1.35}' +
    '.cx-effgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}@media(max-width:980px){.cx-effgrid{grid-template-columns:1fr}}' +
    '.cx-cause{border:1px solid var(--gold-a);border-radius:14px;padding:14px 16px;margin-top:12px;background:linear-gradient(180deg,rgba(233,169,60,.08),var(--panel) 70px)}.cx-cause h3{margin:0;font-size:15px;font-weight:900}.cx-cause .n{font-size:12px;color:var(--text-2);margin:4px 0 10px}.cx-cause .n b{color:var(--text)}' +
    '.cx-cause .four{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}.cx-cause .f{border:1px solid var(--gold-line);border-radius:10px;padding:9px 11px;background:var(--panel-2);font-size:12.5px;line-height:1.5}.cx-cause .f h4{margin:0 0 4px;font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--gold-a);font-weight:900}.cx-cause .f.mine{grid-column:1/-1;border-color:var(--gold-line-hi)}.cx-cause .f pre{white-space:pre-wrap;word-break:break-word;font:inherit;margin:0;color:var(--text)}' +
    '.cx-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.cx-chip{border:1px solid var(--gold-line-hi);border-radius:99px;padding:3px 10px;font-size:11px;font-weight:800;color:var(--text-2);background:var(--panel);cursor:pointer}.cx-chip b{color:var(--text);margin-left:4px}.cx-chip:hover{border-color:var(--gold-a)}.cx-chip.on{border-color:var(--gold-a);background:rgba(233,169,60,.18);color:var(--text)}.cx-chip.q{cursor:default}' +
    '.cx-dist{display:flex;gap:4px;align-items:flex-end;height:46px;margin-top:6px}.cx-dist .b{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;font-size:9.5px;color:var(--text-3);font-weight:800}.cx-dist .b i{display:block;width:100%;border-radius:3px 3px 0 0;background:var(--blue);min-height:2px}.cx-dist .b.hot i{background:var(--bad)}.cx-dist .b.one i{background:var(--ok)}' +
    '.cx-ex{border:1px solid var(--gold-line);border-radius:12px;margin-top:8px;background:var(--panel);overflow:hidden}.cx-ex .h{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;padding:9px 12px;cursor:pointer;font-size:12.5px}.cx-ex .h:hover{background:rgba(233,169,60,.05)}.cx-ex .h .who{font-weight:800;color:var(--text)}.cx-ex .h .it{color:var(--text-2);flex:1;min-width:120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cx-ex .h .m{font-size:11px;font-weight:800;color:var(--text-3);white-space:nowrap}.cx-ex .h .m b{color:var(--text)}.cx-ex .h .m b.hot{color:var(--bad)}' +
    '.cx-effwin{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.cx-effwin .cx-box.sm{padding:5px 10px;font-size:11px}.cx-effwin input[type=date]{background:var(--panel-2);color:var(--text);border:1px solid var(--gold-line-hi);border-radius:8px;padding:4px 8px;font:inherit;font-size:11.5px;font-weight:700}.cx-effwin input[type=date]::-webkit-calendar-picker-indicator{filter:invert(.8)}' +
    '.cx-effwrap{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:12px;align-items:start}@media(max-width:980px){.cx-effwrap{grid-template-columns:1fr}}' +
    '.cx-effside{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel-2);padding:10px 12px;font-size:12px;line-height:1.5}.cx-effside h4{margin:0 0 6px;font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--gold-a);font-weight:900}.cx-effside .i{display:grid;grid-template-columns:14px 1fr;gap:8px;margin:0 0 8px;align-items:start}.cx-effside .i i{display:block;width:12px;height:12px;border-radius:3px;margin-top:3px}.cx-effside .i b{color:var(--text);display:block}.cx-effside .i span{color:var(--text-2)}.cx-effside p{margin:8px 0 0;color:var(--text-2);border-top:1px dashed var(--gold-line);padding-top:8px}.cx-effside p b{color:var(--text)}' +
    '.cx-clock{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}.cx-clock .k{border:1px solid var(--gold-line);border-radius:12px;padding:10px 12px;background:var(--panel-2)}.cx-clock .k .l{font-size:9.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-3)}.cx-clock .k .v{font-size:26px;font-weight:900;margin-top:3px;font-variant-numeric:tabular-nums;color:var(--tone,var(--text))}.cx-clock .k .s{font-size:11px;color:var(--text-3);margin-top:2px;line-height:1.4}' +
    '.cx-cdays{margin-top:10px;display:flex;flex-direction:column;gap:4px}.cx-cday{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;padding:7px 10px;border:1px solid var(--gold-line);border-radius:10px;background:var(--panel);font-size:12px;color:var(--text-2);cursor:pointer}.cx-cday:hover{border-color:var(--gold-a)}.cx-cday.on{border-color:var(--gold-a);background:rgba(233,169,60,.1)}.cx-cday b{color:var(--text);min-width:52px}.cx-cday .ok{color:var(--ok);font-weight:800}.cx-cday .bad{color:var(--bad);font-weight:800}.cx-cday .mute{color:var(--text-3)}.cx-cday .go{margin-left:auto;color:var(--text-3);font-size:11px}' +
    '.cx-find{display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:end;border:1px solid var(--gold-a);border-radius:14px;padding:12px 14px;margin:0 0 12px;background:linear-gradient(135deg,rgba(233,169,60,.12),var(--panel) 60%)}@media(max-width:860px){.cx-find{grid-template-columns:1fr}}' +
    '.cx-find label{display:block;font-size:10px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--gold-a);margin-bottom:5px}.cx-find input{width:100%;box-sizing:border-box;background:var(--panel-2);color:var(--text);border:1px solid var(--gold-line-hi);border-radius:10px;padding:10px 12px;font:inherit;font-size:14px;font-weight:700;letter-spacing:.02em}.cx-find input:focus{outline:none;border-color:var(--gold-a);box-shadow:0 0 0 2px rgba(233,169,60,.25)}.cx-find input::placeholder{color:var(--text-3);font-weight:600}' +
    '.cx-find .go{display:flex;gap:8px;align-items:center}.cx-find .go .cx-box{padding:10px 18px;font-size:13px}.cx-find .hint{grid-column:1/-1;font-size:11px;color:var(--text-3);margin-top:-2px}' +
    '.cx-dos{margin:0 0 14px}.cx-dos .card{margin-top:12px}.cx-dos h2{font-size:17px;font-weight:900;margin:0}.cx-dos h3{font-size:13px;font-weight:900;margin:14px 0 6px;color:var(--gold-a);text-transform:uppercase;letter-spacing:.06em}.cx-dos .hd{display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap}.cx-dos .hd img{width:84px;height:84px;object-fit:cover;border-radius:10px;background:#fff;flex:none}.cx-dos .hd .t{flex:1;min-width:240px}.cx-dos .hd .t .sub{font-size:12.5px;color:var(--text-2);margin-top:4px;line-height:1.5}.cx-dos .hd .t .sub b{color:var(--text)}' +
    '.cx-ebbox>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;flex-wrap:wrap}.cx-ebbox>summary::-webkit-details-marker{display:none}.cx-ebbox>summary .t{font-weight:900;font-size:15px}.cx-ebbox>summary .n{font-size:12px;color:var(--text-3)}.cx-ebbox>summary .n b.u{color:var(--bad)}.cx-ebbox>summary .ch{display:flex;gap:4px;flex-wrap:wrap;margin-left:auto}.cx-ebbox>summary .tog::after{content:"▾";color:var(--text-3)}.cx-ebbox[open]>summary .tog::after{content:"▴"}' +
    '.cx-eblist{display:flex;flex-direction:column;gap:2px;max-height:420px;overflow:auto;padding-right:4px}.cx-ebrow{display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:8px;text-decoration:none;color:var(--text);font-size:12px;border:1px solid transparent}.cx-ebrow:hover{border-color:var(--gold-line-hi);background:var(--panel)}.cx-ebrow.unread .s{font-weight:800}.cx-ebrow .w{color:var(--text-3);flex:0 0 42px}.cx-ebrow .a{color:var(--text-2);font-weight:700;flex:0 0 auto}.cx-ebrow .s{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cx-ebrow .i{color:var(--text-3);font-size:11px;flex:0 0 auto}' +
    '.cx-pills{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.cx-pill{border-radius:99px;padding:3px 10px;font-size:11px;font-weight:800;background:var(--panel-2);color:var(--text-2);border:1px solid var(--gold-line)}.cx-pill.ok{background:var(--ok-soft);color:var(--ok);border-color:transparent}.cx-pill.bad{background:var(--bad-soft);color:var(--bad);border-color:transparent}.cx-pill.warn{background:rgba(233,169,60,.16);color:var(--gold-a);border-color:transparent}' +
    '.cx-facts{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px;margin-top:10px}@media (max-width:1100px){.cx-facts{grid-template-columns:repeat(4,minmax(0,1fr))}}.cx-fact{min-width:0;border:1px solid var(--gold-line);border-radius:10px;padding:6px 8px;background:var(--panel-2)}.cx-fact .l{font-size:8.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cx-fact .v{font-size:13px;font-weight:900;margin-top:2px;color:var(--tone,var(--text));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cx-fact .s{font-size:10.5px;color:var(--text-3);margin-top:1px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.cx-verd{border:1px solid var(--gold-a);border-radius:12px;padding:10px 14px;margin-top:12px;background:linear-gradient(180deg,rgba(233,169,60,.09),var(--panel) 60px)}.cx-verd ul{margin:6px 0 0;padding-left:18px}.cx-verd li{font-size:12.5px;line-height:1.55;margin:3px 0}.cx-verd li b{color:var(--text)}.cx-verd li.bad{color:var(--bad)}.cx-verd li.ok{color:var(--ok)}' +
    '.cx-tl{display:flex;flex-wrap:wrap;gap:0;margin-top:8px;border:1px solid var(--gold-line);border-radius:12px;overflow:hidden}.cx-tl .st{flex:1 1 110px;min-width:110px;padding:9px 10px;border-right:1px solid var(--gold-line);background:var(--panel-2);font-size:11px;color:var(--text-3);position:relative}.cx-tl .st:last-child{border-right:0}.cx-tl .st .n{font-size:10px;font-weight:900;letter-spacing:.06em;text-transform:uppercase}.cx-tl .st .d{font-size:12px;font-weight:800;color:var(--text);margin-top:3px}.cx-tl .st .a{font-size:10.5px;color:var(--text-3)}.cx-tl .st.done{background:rgba(47,177,112,.12)}.cx-tl .st.done .n{color:var(--ok)}.cx-tl .st.now{background:rgba(233,169,60,.16)}.cx-tl .st.now .n{color:var(--gold-a)}.cx-tl .st.miss .d{color:var(--text-3);font-weight:600}' +
    '.cx-scan{display:grid;grid-template-columns:150px 1fr;gap:4px 12px;font-size:12px;margin-top:6px;max-height:320px;overflow:auto;padding-right:4px}.cx-scan .w{color:var(--text-3);white-space:nowrap;font-variant-numeric:tabular-nums}.cx-scan .d{color:var(--text-2)}.cx-scan .d.hot{color:var(--bad);font-weight:800}.cx-scan .d.del{color:var(--ok);font-weight:800}' +
    '.cx-tbl{width:100%;border-collapse:collapse;font-size:12px;margin-top:6px}.cx-tbl th{font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-3);text-align:left;padding:6px 8px;border-bottom:1px solid var(--gold-line)}.cx-tbl td{padding:6px 8px;border-bottom:1px solid var(--gold-line);vertical-align:top;color:var(--text-2)}.cx-tbl td b{color:var(--text)}.cx-tbl tr.me td{background:rgba(233,169,60,.08)}.cx-tbl .r{text-align:right;font-variant-numeric:tabular-nums}' +
    '.cx-dos details{border:1px solid var(--gold-line);border-radius:10px;padding:6px 12px;margin-top:8px;background:var(--panel-2)}.cx-dos details summary{cursor:pointer;font-weight:800;font-size:12px;color:var(--text-2)}.cx-dos pre.raw{white-space:pre-wrap;word-break:break-word;font-size:11px;max-height:420px;overflow:auto;margin:8px 0 0;color:var(--text-2)}' +
    '.cx-conv{border:1px solid var(--gold-line);border-radius:12px;padding:10px 12px;margin-top:8px;background:var(--panel)}.cx-conv .h{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;font-size:12px;color:var(--text-2);margin-bottom:4px}.cx-conv .h b{color:var(--text)}.cx-conv .h .cx-box{margin-left:auto}' +
    /* 7 Dec (owner): the dossier's conversation — one box per buyer x item, day lines, older messages folded, a shrink at the end */
    '.cx-dos details.cx-thread{padding:0;margin-top:10px;border:1px solid var(--gold-line);border-radius:14px;background:var(--panel);overflow:hidden;transition:border-color .2s,box-shadow .2s}.cx-dos details.cx-thread[open]{border-color:var(--gold-line-hi);box-shadow:0 6px 24px rgba(0,0,0,.18)}' +
    '.cx-dos details.cx-thread summary{list-style:none;padding:11px 14px;display:block;cursor:pointer}.cx-dos details.cx-thread summary::-webkit-details-marker{display:none}.cx-dos details.cx-thread summary:hover{background:rgba(233,169,60,.05)}' +
    '.cx-thread .h{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;font-size:12px;color:var(--text-2)}.cx-thread .h .k b{color:var(--text);font-size:13px}.cx-thread .h .sep{margin:0 6px;color:var(--text-3)}.cx-thread .h .n{color:var(--text-3)}.cx-thread .h .when{color:var(--text-3);margin-left:auto}' +
    '.cx-thread .h .tog{width:8px;height:8px;border-right:2px solid var(--gold-a);border-bottom:2px solid var(--gold-a);transform:rotate(45deg);transition:transform .2s;margin:0 4px 3px;flex:none}.cx-dos details.cx-thread:not([open]) .h .tog{transform:rotate(-45deg)}' +
    '.cx-thread .body{padding:0 14px 12px;border-top:1px dashed var(--gold-line);animation:cxFade .25s ease}@keyframes cxFade{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}' +
    '.cx-thread .acts{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:10px 0 2px;font-size:11.5px}.cx-thread .mute{color:var(--text-3);font-size:11px}' +
    '.cx-dayline{display:flex;align-items:center;gap:10px;margin:14px 0 4px;color:var(--text-3);font-size:10.5px;font-weight:900;letter-spacing:.08em;text-transform:uppercase}.cx-dayline::before,.cx-dayline::after{content:"";flex:1;border-top:1px solid var(--gold-line)}' +
    '.cx-thread .cx-msg{margin:6px 0}.cx-thread .cx-msg.out{margin-left:28px}.cx-thread .cx-msg .w .marks{margin-left:8px;display:inline-flex;gap:4px;vertical-align:middle}.cx-thread .cx-msg .w .marks .cx-pill{padding:1px 7px;font-size:9.5px;text-transform:none;letter-spacing:0}' +
    '.cx-fold{cursor:pointer;text-align:center;font-size:11.5px;font-weight:800;color:var(--gold-a);padding:8px;margin-top:10px;border:1px dashed var(--gold-line);border-radius:10px;transition:background .15s}.cx-fold:hover{background:rgba(233,169,60,.08)}.cx-folded{display:none}.cx-folded.open{display:block;animation:cxFade .25s ease}' +
    '.cx-thread .ft{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px;padding-top:10px;border-top:1px dashed var(--gold-line)}.cx-dos details.cx-draft{margin-top:10px}.cx-dos details.cx-draft .why{font-size:11px;color:var(--text-3);padding:4px 0}' +
    '.cx-ex .body{display:none;padding:4px 12px 12px;border-top:1px dashed var(--gold-line)}.cx-ex.open .body{display:block}.cx-ex .body .cx-msg{font-size:12px}.cx-ex .st{display:inline-block;border-radius:99px;padding:1px 8px;font-size:10px;font-weight:800;background:var(--panel-2);color:var(--text-2)}.cx-ex .st.open{background:var(--bad-soft);color:var(--bad)}.cx-ex .st.done{background:var(--ok-soft);color:var(--ok)}' +
    '.cx-acts2{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:8px;margin-top:8px}.cx-act2{border:1px solid var(--gold-line-hi);border-radius:12px;padding:10px 12px;background:var(--panel);cursor:pointer;transition:all .15s}.cx-act2:hover{border-color:var(--gold-a)}.cx-act2.on{border-color:var(--gold-a);background:rgba(233,169,60,.12)}.cx-act2 .r{font-size:10px;font-weight:900;color:var(--gold-a);letter-spacing:.06em}.cx-act2 .t{font-size:12.5px;font-weight:800;color:var(--text);margin-top:2px;line-height:1.3}.cx-act2 .s{font-size:11px;color:var(--text-3);margin-top:3px;line-height:1.4}.cx-act2 .s b{color:var(--bad)}' +
    /* the team notes under the grading chart */
    '.cx-tnotes{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-top:10px}.cx-tn{border:1px solid var(--gold-line);border-radius:12px;padding:9px 11px;background:var(--panel);cursor:pointer;transition:all .15s}.cx-tn:hover{border-color:var(--gold-a)}.cx-tn.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}.cx-tn .nm{font-weight:800;font-size:12.5px;color:var(--text)}.cx-tn .big{display:flex;align-items:baseline;gap:6px;margin-top:3px}.cx-tn .big b{font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}.cx-tn .big small{font-size:10.5px;font-weight:800;color:var(--text-3)}.cx-tn .d{font-size:11px;color:var(--text-2);line-height:1.45;margin-top:4px}.cx-tn .d i{font-style:normal;font-weight:800}.cx-tn .d i.up{color:var(--bad)}.cx-tn .d i.dn{color:var(--ok)}' +
    '.cx-tkey{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px 14px;font-size:11.5px;color:var(--text-2);margin-top:10px;line-height:1.45}.cx-tkey i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px;vertical-align:-1px}.cx-tkey b{color:var(--text)}' +
    /* 8 Dec (owner): move to another kind; the three eBay boxes */
    '.cx-move{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:12px 0 2px;padding-top:10px;border-top:1px dashed var(--gold-line)}.cx-move .l{font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);margin-right:4px}.cx-move .cx-box.sm{padding:4px 9px;font-size:11px}.cx-move .n{font-size:11px;color:var(--warn);font-weight:700;margin-left:4px}' +
    '.cxp-boxes{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px}.cxp-box{border:1px solid var(--gold-line-hi);border-radius:12px;padding:7px 11px;background:var(--panel);cursor:pointer;transition:all .15s;user-select:none}.cxp-box:hover{border-color:var(--gold-a)}.cxp-box.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset;background:linear-gradient(135deg,rgba(233,169,60,.16),rgba(233,169,60,.03))}' +
    '.cxp-box .nm{font-weight:900;font-size:12.5px;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cxp-box .nm .s0{font-weight:500;font-size:10.5px;color:var(--text-3)}.cxp-box .ln{font-size:11px;color:var(--text-3);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cxp-box .ln b{font-size:15px;font-weight:900;color:var(--bad);font-variant-numeric:tabular-nums}.cxp-box .ln b.z{color:var(--text-3)}.cxp-box .ln .hot{color:var(--bad);font-weight:800}.cxp-box .s0{font-size:10.5px;color:var(--text-3);margin-top:1px}.cxp-box .big{display:flex;align-items:baseline;gap:8px;margin-top:6px}.cxp-box .big b{font-size:26px;font-weight:900;color:var(--bad);font-variant-numeric:tabular-nums}.cxp-box .big b.z{color:var(--text-3)}.cxp-box .big small{font-size:11px;font-weight:800;color:var(--text-2)}.cxp-box .sm{font-size:11px;color:var(--text-2);margin-top:3px}.cxp-box .sm b{color:var(--bad)}' +
    /* 14 Dec 2026 (owner): "tighten it — too much space": two lines a record, no column of "—", smaller picture */
    '.cxp-rec{border:1px solid var(--gold-line);border-radius:10px;margin-top:4px;background:var(--panel);overflow:hidden}.cxp-rec.on{border-color:var(--gold-a)}.cxp-rec.done{opacity:.8}.cxp-line{display:grid;grid-template-columns:158px 196px minmax(0,1fr) 92px auto;gap:10px;align-items:center;padding:5px 10px;cursor:pointer;font-size:12px;line-height:1.35;color:var(--text-2)}@media(max-width:980px){.cxp-line{grid-template-columns:1fr 1fr}}.cxp-line:hover{background:rgba(233,169,60,.05)}' +
    '.cxp-line .acts{display:flex;gap:6px;justify-content:flex-end;white-space:nowrap}.cxp-line .acts .cx-box{padding:4px 10px}.cxp-line .acts .cx-box.dn{border-color:rgba(63,185,80,.6);color:#3fb950}.cxp-line .st.ebay{background:rgba(240,180,41,.15);color:#f0b429}.cxp-line .cxp-note{color:#3fb950;font-size:11px;font-weight:600}.cxp-line .cxp-note.warn{color:#f0b429}' +
    '.cxp-line b{color:var(--text)}.cxp-line .it{display:flex;gap:8px;align-items:center;min-width:0}.cxp-line .it img{width:34px;height:34px;object-fit:cover;border-radius:6px;background:#fff;flex:none}.cxp-line .it span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cxp-line .due.hot{color:var(--bad);font-weight:800}.cxp-line .mute{color:var(--text-3);font-size:11px}.cxp-line .st{display:inline-block;border-radius:99px;padding:2px 9px;font-size:10.5px;font-weight:800;background:var(--panel-2);color:var(--text-2)}.cxp-line .st.open{background:var(--bad-soft);color:var(--bad)}' +
    /* 15 Dec 2026 (owner): the refund box — refund-by days, ticks, Full / Partial for all ticked, one Send */
    /* 16 Dec 2026 (owner): both sheets checked every hour — every refund the team writes is accounted for, a missed one is red */
    '.cxar-rc{margin:8px 0 6px;padding:8px 10px;border:1px solid var(--gold-line);border-radius:10px;background:var(--panel);font-size:12.5px;color:var(--text-2)}.cxar-rc.bad{border-color:rgba(248,81,73,.7);background:rgba(248,81,73,.06)}.cxar-rc .ln{padding:2px 0}.cxar-rc .ln b{color:var(--text)}.cxar-rc .ok{color:#3fb950;font-weight:800}.cxar-rc .no{color:#f85149;font-weight:800}.cxar-rc .wn{color:#f0b429}.cxar-rc .it{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:4px 0;border-top:1px solid rgba(255,255,255,.06)}.cxar-rc .it.red{color:#f85149}.cxar-rc .it.amb{color:#f0b429}.cxar-rc .mute{color:var(--text-3)}' +
    '.cx-mo{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(88,166,255,.55);border-radius:9px;padding:4px 10px;background:rgba(88,166,255,.08);color:var(--text-2);white-space:nowrap;font-size:12.5px;cursor:help}.cx-mo b{color:var(--text)}.cx-mo .mo{font-weight:800;letter-spacing:.05em;color:#58a6ff;font-size:11px}.cxar-solo{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0 4px}' +
    '.cxar-due{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 4px}.cxar-due .d{border:1px solid var(--gold-line);border-radius:9px;padding:5px 10px;font-size:12px;color:var(--text-2);background:var(--panel)}.cxar-due .d b{color:var(--text)}.cxar-due .d.bad{border-color:rgba(248,81,73,.65);background:rgba(248,81,73,.07)}.cxar-due .d.bad b{color:#f85149}' +
    '.cxar-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;padding:8px 10px;margin:8px 0 4px;border:1px solid var(--gold-line);border-radius:10px;background:var(--panel-2);font-size:12.5px}.cxar-bar .mute{color:var(--text-3)}.cxar-chk{display:inline-flex;align-items:center;gap:6px;font-weight:800;color:var(--text);cursor:pointer;white-space:nowrap}.cxar-cnt{color:var(--text-2);white-space:nowrap}.cxar-cnt b{color:var(--text)}.cxar-div{width:1px;height:20px;background:var(--gold-line)}.cxar-grow{flex:1}#cxArBulkAmt{width:62px;padding:3px 6px}.cxar-send{font-weight:800;padding:6px 14px}.cxar-send.off{opacity:.45}' +
    '.cxar-msg{font-size:12px;color:var(--text-3);margin:2px 2px 6px;line-height:1.45}.cxar-msg.bad{color:#f85149;font-weight:600}.cxar-t{width:100%;border-collapse:collapse;font-size:12.5px}.cxar-t th{text-align:left;color:var(--text-3);font-weight:700;font-size:11px;letter-spacing:.02em;padding:4px 6px}.cxar-t td{padding:6px;vertical-align:top;border-top:1px solid rgba(255,255,255,.06)}.cxar-t td.by{white-space:nowrap}.cxar-t .mute{color:var(--text-3);font-size:11px}.cxar-t .ell{max-width:360px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.cxar-t tr.g td{background:rgba(240,180,41,.07);border-top:1px solid rgba(240,180,41,.4);padding:7px 6px;font-size:12.5px;color:var(--text-2)}.cxar-t tr.g b{color:var(--text)}.cxar-t tr.g.bad td{background:rgba(248,81,73,.08);border-top-color:rgba(248,81,73,.5)}.cxar-t tr.g.done td{background:rgba(63,185,80,.06);border-top-color:rgba(63,185,80,.35)}.cxar-t tr.r.on td{background:rgba(88,166,255,.07)}.cxar-t tr.r.failed td:first-child{box-shadow:inset 3px 0 0 #f85149}' +
    '.cxar-t input[type=checkbox],.cxar-bar input[type=checkbox]{width:16px;height:16px;accent-color:#f0b429;cursor:pointer;margin:0}.cxar-left{font-size:11px;font-weight:800;color:var(--text-3)}.cxar-left.warn{color:#f0b429}.cxar-left.bad{color:#f85149}.cxar-why{color:#f85149;font-size:11.5px;max-width:330px;line-height:1.4;margin-top:2px;cursor:help}' +
    /* 16 Dec 2026 (owner): after every press the box says plainly what worked and what did not; ticks + Select all + one Done */
    '.cxr-res{margin:8px 0 8px;padding:9px 12px;border:1px solid rgba(63,185,80,.55);border-radius:10px;background:rgba(63,185,80,.06);font-size:12.5px;color:var(--text-2)}.cxr-res.bad{border-color:rgba(248,81,73,.7);background:rgba(248,81,73,.06)}.cxr-res.run{border-color:rgba(88,166,255,.6);background:rgba(88,166,255,.06)}' +
    '.cxr-res .hd{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin-bottom:4px}.cxr-res .hd b{color:var(--text);font-size:13px}.cxr-res .hd .g{flex:1}.cxr-res .ln{padding:3px 0;border-top:1px solid rgba(255,255,255,.05);line-height:1.4}.cxr-res .ln.ok{color:#3fb950}.cxr-res .ln.no{color:#f85149}.cxr-res .ln.wn{color:#f0b429}.cxr-res .ln.run{color:#58a6ff}.cxr-res .ln .mute{color:var(--text-3)}' +
    '.cx-spin{display:inline-block;width:11px;height:11px;border:2px solid rgba(88,166,255,.35);border-top-color:#58a6ff;border-radius:50%;animation:cxSpin .8s linear infinite;vertical-align:-1px;margin-right:5px}@keyframes cxSpin{to{transform:rotate(360deg)}}' +
    '.cxsi-t input[type=checkbox]{width:16px;height:16px;accent-color:#58a6ff;cursor:pointer;margin:0}.cxsi-t tr.on td{background:rgba(88,166,255,.07)}.cxsi-t tr.chk td{opacity:.75}.cxar-wn{color:#f0b429;font-size:11.5px;max-width:340px;line-height:1.4;margin-top:3px;font-weight:600}' +
    /* 17 Dec 2026: a refund-box row held by the buyer's open item-not-received request — red row, red message; the step-in
       box's "Refund the buyer" (red outline) and its confirmation */
    '.cxar-t tr.r.inr td{background:rgba(248,81,73,.08)}.cxar-t tr.r.inr td:first-child{box-shadow:inset 3px 0 0 #f85149}.cxar-inr{margin-top:5px;padding:7px 9px;border:1px solid rgba(248,81,73,.6);border-radius:6px;background:rgba(248,81,73,.1);color:var(--text);font-size:12px;line-height:1.45;max-width:400px}.cxar-inr b{color:#f85149}' +
    '.cx-box.cxsi-rf{border-color:rgba(248,81,73,.7);color:#f85149;font-weight:700}.cx-box.cxsi-rf:hover{background:rgba(248,81,73,.12)}.cxsi-t tr.rf td{background:rgba(248,81,73,.05)}.cxsi-rfn{font-size:11.5px;max-width:300px;line-height:1.4;margin-top:3px}' +
    '.cxp-tk{display:inline-flex;align-items:center;margin-right:6px;vertical-align:middle}.cxp-tk input{width:15px;height:15px;accent-color:#3fb950;cursor:pointer;margin:0}.cxp-bulk{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:8px 0 2px;font-size:12.5px}.cxp-bulk label{display:inline-flex;gap:6px;align-items:center;font-weight:800;color:var(--text);cursor:pointer}.cxp-bulk input{width:15px;height:15px;accent-color:#3fb950;margin:0}' +
    '.cxp-slot{padding:0 12px 12px;border-top:1px dashed var(--gold-line)}.cxp-slot:empty{display:none}.cxp-flat{display:grid;grid-template-columns:minmax(180px,38%) 1fr;gap:3px 12px;font-size:11.5px;max-height:420px;overflow:auto;margin-top:6px}.cxp-flat .k{color:var(--text-3)}.cxp-flat .v{color:var(--text);word-break:break-word}' +
    /* 11 Dec (owner): the record laid out like eBay's own case page */
    '.cxp-page{display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:16px;margin-top:10px}@media(max-width:860px){.cxp-page{grid-template-columns:1fr}}.cxp-head h3{margin:0;font-size:19px;font-weight:900;color:var(--text)}.cxp-head .s{font-size:12.5px;color:var(--text-2);margin-top:4px;line-height:1.45}.cxp-head.open h3{color:var(--bad)}.cxp-out{display:grid;grid-template-columns:minmax(120px,36%) 1fr;gap:3px 12px;font-size:12px;margin-top:8px;padding:8px 10px;border:1px solid var(--gold-line);border-radius:10px;background:var(--panel-2)}.cxp-out .k{color:var(--text-3)}.cxp-out .v{color:var(--text);font-weight:700}' +
    '.cxp-sum{display:grid;grid-template-columns:1fr auto;gap:3px 16px;font-size:12.5px;margin-top:6px;max-width:460px}.cxp-sum .k{color:var(--text-2)}.cxp-sum .v{color:var(--text);font-variant-numeric:tabular-nums;text-align:right}.cxp-sum .big{font-size:16px;font-weight:900;color:var(--text);padding-bottom:3px;border-bottom:1px dashed var(--gold-line);margin-bottom:3px}' +
    '.cxp-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.cxp-acts .cx-box.warn{border-color:var(--warn)}.cxp-side{border-left:1px solid var(--gold-line);padding-left:16px;font-size:12px}@media(max-width:860px){.cxp-side{border-left:0;padding-left:0;border-top:1px dashed var(--gold-line);padding-top:10px}}.cxp-side img{width:100%;max-width:150px;border-radius:10px;background:#fff;display:block;margin-bottom:8px}.cxp-side .t{font-weight:800;color:var(--text);line-height:1.35;margin-bottom:8px}.cxp-side .k{color:var(--text-3);font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;margin-top:7px}.cxp-side .v{color:var(--text);word-break:break-word}.cxp-side .v.bad{color:var(--bad);font-weight:800}' +
    '.cx-ebrow.here{cursor:pointer}' +
    '.cxp-tl{display:grid;grid-template-columns:150px 1fr;gap:4px 12px;font-size:12px;margin-top:6px}.cxp-tl .w{color:var(--text-3);font-variant-numeric:tabular-nums}.cxp-tl .d b{color:var(--text)}.cxp-tl .d i{font-style:normal;color:var(--text-3)}' +
    '.cx-plist{font-size:12.5px}.cx-plist .p{border:1px solid var(--gold-line);border-radius:10px;padding:8px 12px;margin:6px 0;background:var(--panel-2)}.cx-plist .p.off{opacity:.55}.cx-plist pre{white-space:pre-wrap;word-break:break-word;font:inherit;font-size:12px;margin:6px 0 0;color:var(--text-2)}'
  );

  /* 9 Dec 2026 (owner, the reply-desk redesign): one account picker on top, one date picker, five tiles that filter,
     the kinds as a chip row, ONE list with Load more, and ONE case open at a time with nothing else on the screen.
     Tiles: pending = nobody has answered, or it is in our hands · responded = the team answered on eBay, or it was
     sent from here · resolved = closed, completed or rejected · unread = the buyer's message not opened yet, here or on eBay. */
  var CX = { data: null, acct: 'ALL', nature: 'ALL', tile: 'pending', win: 'today', from: '', to: '', day: null, days: 1, loadedDays: 0, focus: null, shown: 20, det: {}, dos: {}, media: {}, uploading: 0, timer: null, loading: null, ticks: 0, status: 'live', open: [], skipped: {}, more: false, drill: false, pick: 1 };
  var CX_TILES = [
    ['all', 'Total cases', 'every conversation in these dates', 'dim'],
    ['pending', 'Pending', 'nobody has answered yet, or it is in your hands', 'bad'],
    ['responded', 'Responded', 'the team answered on eBay, or it was sent from here', 'blue'],
    ['resolved', 'Resolved', 'closed, completed or rejected', 'ok'],
    ['unread', 'Unread', 'waiting, and not opened yet here or on eBay', 'warn']];
  var CX_WINS = [['today', 'Today'], ['yesterday', 'Yesterday'], ['7', '7 days'], ['14', '14 days'], ['30', '30 days']];
  function cxToday() { return (CX.data && CX.data.today) || cxeToday(); }
  function cxRange() {
    var t = cxToday();
    if (CX.win === 'today') { return [t, t]; }
    if (CX.win === 'yesterday') { var y = cxeShift(t, -1); return [y, y]; }
    if (CX.win === 'day' && CX.day) { return [CX.day, CX.day]; }
    if (CX.win === 'custom' && CX.from && CX.to) { return CX.from <= CX.to ? [CX.from, CX.to] : [CX.to, CX.from]; }
    var n = Number(CX.win) || 7; return [cxeShift(t, -(n - 1)), t];
  }
  function cxDaysBack() { var r = cxRange(), t = cxToday(); var n = Math.round((Date.parse(t + 'T00:00:00Z') - Date.parse(r[0] + 'T00:00:00Z')) / 864e5) + 1; return Math.max(1, Math.min(62, isFinite(n) ? n : 1)); }
  function cxInRange(c) { var r = cxRange(); return cxStr(c.day) >= r[0] && cxStr(c.day) <= r[1]; }
  function cxRangeWords() { var r = cxRange(), w = CX_WINS.filter(function (x) { return x[0] === CX.win; })[0]; return (w ? w[1] : (CX.win === 'day' ? 'One day' : 'Custom dates')) + ' · ' + (r[0] === r[1] ? cxeDayLbl(r[0]) : cxeDayLbl(r[0]) + ' – ' + cxeDayLbl(r[1])); }
  function cxUnread(c) { return cxStatusOf(c) === 'needs' && !cxStr(c.read_at) && Number(c.ebay_read) !== 1; }
  function cxTileDef(k) { return CX_TILES.filter(function (t) { return t[0] === k; })[0] || CX_TILES[0]; }

  // ---------- small helpers ----------
  function cxStr(v) { return String(v == null ? '' : v); }
  function cxUk(iso) {
    if (!iso) { return ''; }
    /* 14 Dec 2026: the Engine's "2026-12-14 15:47:46" (SQLite, UTC, no zone) was read as the BROWSER's local time — on a
       Pakistan-clock screen a 15:47 UK press showed as 10:47. A zone-less stamp is UTC. */
    if (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(iso)) { iso = iso.replace(' ', 'T') + 'Z'; }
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
  /* 7 Dec (owner): one card per conversation. The newest message of a buyer about an item stands for the whole
     conversation, so a reply sent from here clears it off the screen until the buyer writes again (the Engine's
     2-minute watch turns that new message into a new card). */
  function cxConvKey(c) { return c.account + '|' + cxStr(c.buyer).toLowerCase() + '|' + c.item_id; }
  function cxNewest() {
    if (CX._nwFor === CX.data && CX._nw) { return CX._nw; }
    var nw = {};
    cxAll().forEach(function (c) { var k = cxConvKey(c), o = nw[k]; if (!o || cxStr(c.at) > cxStr(o.at)) { nw[k] = c; } });
    CX._nw = nw; CX._nwFor = CX.data; return nw;
  }
  function cxSuperseded(c) { var n = cxNewest()[cxConvKey(c)]; return !!n && n.case_key !== c.case_key; }
  function cxInStatus(c, st) {
    var s = cxStatusOf(c);
    if (st !== 'sent' && st !== 'closed' && st !== 'resolved' && st !== 'responded' && cxSuperseded(c)) { return false; }
    if (st === 'all') { return true; }
    if (st === 'live' || st === 'pending') { return s === 'needs' || s === 'edited' || s === 'approved'; }   /* 9 Dec (owner): answered on eBay = gone from here */
    if (st === 'responded') { return s === 'team' || s === 'sent'; }
    if (st === 'resolved') { return s === 'closed'; }
    if (st === 'unread') { return cxUnread(c); }
    return s === st;
  }
  function cxStatusDef(k) { return CX_STATUS.filter(function (s) { return s[0] === k; })[0] || CX_STATUS[0]; }
  function cxAll() { return (CX.data && CX.data.cases) || []; }
  function cxPool(opts) {
    opts = opts || {};
    return cxAll().filter(function (c) {
      if (!opts.anyAcct && CX.acct && CX.acct !== 'ALL' && c.account !== CX.acct) { return false; }
      if (!opts.anyNat && CX.nature !== 'ALL' && c.nature !== CX.nature) { return false; }
      if (!opts.anyStatus && !cxInStatus(c, CX.tile)) { return false; }
      if (!opts.anyDay && !cxInRange(c)) { return false; }
      return true;
    });
  }
  function cxSorted(pool) {
    /* 9 Dec (redesign): what waits is oldest first (the buyer who has waited longest is on top); everything else newest first */
    var asc = CX.tile === 'pending' || CX.tile === 'unread';
    return pool.slice().sort(function (a, b) {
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
    list.forEach(function (c) { var s = cxStatusOf(c); if (s !== 'sent' && s !== 'closed' && cxSuperseded(c)) { return; } r[s]++; if (s === 'edited' || s === 'approved') { r.hand++; } if (cxReturned(c)) { r.back++; } });   // 8 Dec (owner): one count per conversation, only what is still unanswered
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
  var CX_FOLD = {};
  var CX_FOLD_ICON = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>';
  function cxFoldBar(items) {
    return '<div class="cx-foldbar">' + items.map(function (k) { return '<span class="cx-fchip' + (CX_FOLD[k[0]] ? ' on' : '') + '" data-cx-fold="' + k[0] + '" title="' + esc(k[2] || '') + '">' + CX_FOLD_ICON + '<span>' + esc(k[1]) + '</span><i>' + (CX_FOLD[k[0]] ? '▴' : '▾') + '</i></span>'; }).join('') + '</div>';
  }
  function cxFoldAt(key) { return ' cx-fbody' + (CX_FOLD[key] ? ' open' : '') + '" data-fold-body="' + key; }
  function cxFoldToggle(t) {
    var k = t.getAttribute('data-cx-fold'); CX_FOLD[k] = !CX_FOLD[k];
    t.classList.toggle('on', !!CX_FOLD[k]); var ic = t.querySelector('i'); if (ic) { ic.textContent = CX_FOLD[k] ? '▴' : '▾'; }
    var b = document.querySelector('[data-fold-body="' + k + '"]'); if (!b) { return; }
    b.classList.toggle('open', !!CX_FOLD[k]);
    if (CX_FOLD[k] && window.echarts) { Array.prototype.forEach.call(b.querySelectorAll('.ch'), function (el) { var i = window.echarts.getInstanceByDom(el); if (i) { i.resize(); } }); }
  }
  var CX_TIP = { backgroundColor: 'rgba(4,6,10,.92)', borderColor: 'rgba(255,255,255,.14)', textStyle: { color: '#fff', fontSize: 12 } };
  var CX_AX = { color: '#66707c', fontSize: 10 };

  // ---------- head: accounts · dates · tiles · kinds (9 Dec redesign) ----------
  function cxPaintTop() {
    var all = cxAll().filter(cxInRange);
    var acctOf = function (a) { return a === 'ALL' ? all : all.filter(function (c) { return c.account === a; }); };
    /* 1. the account: every account or one; the number is what waits for us there */
    var ah = '';
    ['ALL'].concat(CX_ACCTS).forEach(function (a) {
      var L = acctOf(a), r = cxCounts(L), un = L.filter(function (c) { return !cxSuperseded(c) && cxUnread(c); }).length, pend = r.needs + r.hand;
      ah += '<div class="cx-acct' + (CX.acct === a ? ' on' : '') + '" data-cx-acct="' + a + '"><div class="nm">' + esc(a === 'ALL' ? 'All accounts' : cxName(a)) + '</div>' +
        '<div class="big' + (pend ? '' : ' z') + '">' + pend + '<small>pending' + (un ? ' · <b style="color:var(--blue-2)">' + un + ' unread</b>' : '') + '</small></div></div>';
    });
    setHTML('cxAccts', ah);
    /* 2. the tiles, for this account and these dates; each one is the list's filter */
    var mine = acctOf(CX.acct);
    var cnt = {}; CX_TILES.forEach(function (t) { cnt[t[0]] = mine.filter(function (c) { return cxInStatus(c, t[0]); }).length; });
    var aside = mine.filter(function (c) { return !cxSuperseded(c) && cxStatusOf(c) === 'ignored'; }).length;
    var th = '';
    CX_TILES.forEach(function (t) {
      var sub = t[0] === 'all' ? t[2] + (aside ? ' · ' + aside + ' set aside' : '') : t[2];
      th += '<div class="cx-kpi' + (CX.tile === t[0] ? ' on' : '') + '" style="--tone:' + CX_TONE[t[3]] + '" data-cx-tile="' + t[0] + '"><div class="l">' + esc(t[1]) + '</div><div class="v">' + cnt[t[0]] + '</div><div class="s">' + esc(sub) + '</div></div>';
    });
    setHTML('cxTiles', th);
    /* 3. the kinds, counted inside the tile */
    var inTile = mine.filter(function (c) { return cxInStatus(c, CX.tile); });
    var keys = cxNatKeys(inTile.length ? inTile : mine);
    var kh = '<span class="cx-chip' + (CX.nature === 'ALL' ? ' on' : '') + '" data-cx-nat="ALL">All kinds<b>' + inTile.length + '</b></span>';
    keys.forEach(function (k) {
      var n = inTile.filter(function (c) { return (c.nature || 'OTHER') === k; }).length;
      kh += '<span class="cx-chip' + (CX.nature === k ? ' on' : '') + (n ? '' : ' z') + '" data-cx-nat="' + esc(k) + '">' + esc(cxNatName(k)) + '<b>' + n + '</b></span>';
    });
    setHTML('cxKinds', kh);
    /* 4. the updates line (folded behind the Updates button) */
    var pushes = CX_ACCTS.map(function (a) { return cxMeta('last_push:' + a); }).filter(Boolean).map(function (m) { return m.at; }).sort();
    var last = pushes.length ? pushes[pushes.length - 1] : '';
    setHTML('cxTop', '<span><span class="dot' + (CX.data && CX.data.live ? '' : ' off') + '"></span>Sending from this page: <b>' + (CX.data && CX.data.live ? 'armed — Approve sends' : 'switched off — Approve only approves') + '</b></span>' +
      '<span>Last hand-over from the responder: <b>' + (last ? esc(cxUk(last)) + ' UK (' + esc(cxAgo(last)) + ' ago)' : 'not yet') + '</b> · suggestions every 15 minutes</span>' +
      (function () { var w = CX.data && CX.data.watch; if (!w) { return ''; } return '<span>New messages: <b>' + (w.every ? 'eBay read every ' + w.every + ' min' : 'paused — the Engine’s eBay calls for today are used up' + (w.reset ? '; resumes ' + esc(cxUk(w.reset)) + ' UK' : '')) + '</b>' + (w.last ? ' · last look ' + esc(cxAgo(w.last)) + ' ago' : '') + (w.remaining != null ? ' · ' + Number(w.remaining).toLocaleString('en-GB') + ' of ' + Number(w.limit || 0).toLocaleString('en-GB') + ' eBay inbox reads left today' : '') + ((w.low || []).length ? ' · <span style="color:var(--warn)">low today: ' + esc(w.low.join(', ')) + '</span>' : '') + ' · this page refreshes every minute</span>'; })() +
      (function () { var a = CX.data && CX.data.auto; if (!a) { return ''; } return '<span>Thank-you notes: <b>' + (a.off ? 'switched off' : a.mode === 'test' ? 'test mode — nothing is sent or closed' : 'answered and closed by themselves') + '</b>' + (a.at && !a.off ? ' · last round ' + esc(cxAgo(a.at)) + ' ago: ' + (a.mode === 'test' ? (a.would_send || 0) + ' would be thanked, ' : a.sent + ' thanked, ') + a.closed_quiet + ' closed quietly' + (a.left ? ', ' + a.left + ' left for you' : '') : '') + '</span>'; })() +
      '<span>' + all.length + ' enquiries · ' + esc(cxRangeWords()) + '</span>');
  }

  // ---------- the dates: Today · Yesterday · 7 / 14 / 30 days · one day · from–to ----------
  function cxPaintFilters() {
    var h = '', mx = esc(cxToday());
    /* 9 Dec 16:50 (owner): the seven day boxes are back — each day's date, its orders and its pending enquiries; press one to work that day */
    var dstrip = '';
    if (CX.data && CX.data.today) {
      var obd = CX.data.orders_by_day || {}, t1 = new Date(CX.data.today + 'T12:00:00Z').getTime();
      var acctOk = function (a) { return CX.acct === 'ALL' || a === CX.acct || cxName(a) === cxName(CX.acct); };
      var un = {}; cxAll().forEach(function (c) { if (!acctOk(c.account) || cxSuperseded(c) || !cxInStatus(c, 'pending')) { return; } un[c.day] = (un[c.day] || 0) + 1; });
      var dh = '';
      for (var k = 0; k < 7; k++) {
        var dy = new Date(t1 - k * 86400000).toISOString().slice(0, 10), oo = obd[dy] || {}, on = 0;
        Object.keys(oo).forEach(function (a) { if (acctOk(a)) { on += oo[a]; } });
        dh += '<div class="cx-dbox' + (CX.win === 'day' && CX.day === dy ? ' on' : '') + '" data-cx-day="' + dy + '"><b>' + esc(cxDayLbl(dy)) + (dy === CX.data.today ? ' · today' : '') + '</b>' +
          '<span>' + on.toLocaleString('en-GB') + ' order' + (on === 1 ? '' : 's') + '</span><span class="' + (un[dy] ? 'bad' : 'mute') + '">' + (un[dy] || 0) + ' pending</span></div>';
      }
      dstrip = '<div class="cx-dstrip">' + dh + '</div>';
    }
    CX_WINS.forEach(function (w) { h += cxBox(CX.win === w[0], w[1], null, 'data-cx-win="' + w[0] + '"', true); });
    h += '<span class="cx-dpick' + (CX.win === 'day' ? ' on' : '') + '"><label for="cxDayIn">One day</label><input type="date" id="cxDayIn" value="' + esc(CX.day || '') + '" max="' + mx + '"></span>';
    h += '<span class="cx-dpick' + (CX.win === 'custom' ? ' on' : '') + '"><label for="cxFromIn">From</label><input type="date" id="cxFromIn" value="' + esc(CX.from) + '" max="' + mx + '"><label for="cxToIn">to</label><input type="date" id="cxToIn" value="' + esc(CX.to) + '" max="' + mx + '"></span>';
    h += '<span class="cx-rw">' + esc(cxRangeWords()) + '</span>';
    setHTML('cxWin', '<div class="cx-wline">' + dstrip + '<div class="cx-wctl">' + h + '</div></div>');
  }
  /* a date change: repaint from what is loaded when the dates are inside it, else read the wider window first */
  function cxReload() { cxReset(); if (cxDaysBack() <= CX.loadedDays) { cxRepaint(); } else { CX.det = {}; cxLoad(false); } }

  /* 9 Dec (redesign): which suggestion the agents build their replies from — counted from every decided reply in the dates */
  function cxPaintPicks() {
    var box = $('cxPicks'); if (!box) { return; }
    var rows = cxAll().filter(function (c) { return cxInRange(c) && (CX.acct === 'ALL' || c.account === CX.acct); });
    var dec = rows.filter(function (c) { return cxStr(c.pick_json); }), by = { 1: 0, 2: 0, 3: 0, own: 0 }, edited = 0;
    dec.forEach(function (c) { var p = {}; try { p = JSON.parse(c.pick_json) || {}; } catch (e) { p = {}; } if (p.own || !p.opt) { by.own++; } else { by[p.opt] = (by[p.opt] || 0) + 1; } if (p.edited && !p.own) { edited++; } });
    var pend = rows.filter(function (c) { return cxInStatus(c, 'pending'); }), withOpts = pend.filter(function (c) { return Number(c.n_opts) >= 3; }).length, noDraft = pend.filter(function (c) { return !Number(c.has_draft); }).length;
    var sent = rows.filter(function (c) { return c.sent_at; }).length, team = rows.filter(function (c) { return Number(c.has_team) && !c.sent_at; }).length;
    var kp = function (l, v, s2, tone) { return '<div class="k"' + (tone ? ' style="--tone:' + tone + '"' : '') + '><div class="l">' + l + '</div><div class="v">' + v + '</div><div class="s">' + s2 + '</div></div>'; };
    box.innerHTML = '<div class="cx-clock">' +
      kp('Replies decided here', dec.length, sent + ' sent from this page · ' + team + ' answered by the team on eBay') +
      kp('Option 1 used', by[1], 'the recommended house line', CX_HEX.sent) + kp('Option 2 used', by[2], 'the team template', CX_HEX.team) + kp('Option 3 used', by[3], 'the facts-first line', CX_HEX.hand) +
      kp('Own words', by.own, 'the agent wrote something else' + (dec.length ? ' · ' + Math.round(by.own / dec.length * 100) + '%' : ''), by.own ? CX_HEX.needs : null) +
      kp('Edited before sending', edited, 'an option was picked, then changed', edited ? CX_HEX.hand : null) +
      kp('Pending with 3 suggestions', pend.length ? withOpts + ' of ' + pend.length : '–', noDraft ? noDraft + ' have no suggestion yet (the responder writes them within 15 minutes)' : 'every pending case has its suggestions', pend.length && withOpts < pend.length ? CX_HEX.hand : CX_HEX.sent) +
      '</div>';
  }

  // ---------- charts (ECharts, the overview pages' library) ----------
  function cxPaintCharts() {
    var box = $('cxCharts'); if (!box) { return; }
    var pool = cxPool({ anyNat: true, anyStatus: true, anyDay: true });
    var who = CX.acct && CX.acct !== 'ALL' ? cxName(CX.acct) : 'all accounts';
    if (!pool.length) { box.innerHTML = '<div class="cx-hint">No enquiries in this window' + (CX.acct && CX.acct !== 'ALL' ? ' for ' + esc(who) : '') + '.</div>'; return; }
    box.innerHTML = cxFoldBar([['clock', '4-hour reply clock', 'share of team replies inside 4 hours, day by day'], ['team', 'Team replies by account', 'how each account’s replies grade, and hours to reply']]) +
      '<div class="cx-cbox' + cxFoldAt('clock') + '"><div class="ct">The 4-hour clock, in numbers · every team reply in the window · press a day to work it<span class="r">' + esc(who) + ' · ' + esc(cxRangeWords()) + '</span></div><div id="cxClock"></div></div>' +
      '<div class="cx-cbox' + cxFoldAt('team') + '"><div class="ct">How the team answers, account by account · press an account<span class="r">bars = share of that account’s replies in each grade (count on top) · diamonds = median hours to reply</span></div><div class="ch" id="cxChTeam" style="height:250px"></div><div id="cxTeamNotes"></div></div>';

    /* 1. the 4-hour clock as numbers (owner, 5 Dec: no chart — say what share we achieve and what share fails),
       then one line per day, each a press that works that day. Only days with data: the shadow started on 2 Dec. */
    var days = [], d0 = new Date((CX.data.from || CX.data.today) + 'T00:00:00Z'), d1 = new Date(CX.data.today + 'T00:00:00Z');
    for (var t = d0.getTime(); t <= d1.getTime(); t += 86400000) { days.push(new Date(t).toISOString().slice(0, 10)); }
    var byDay = {}; days.forEach(function (d) { byDay[d] = { needs: 0, team: 0, hand: 0, sent: 0, ignored: 0, closed: 0, n: 0, fast: 0, replied: 0, late: [] }; });
    var tot = { needs: 0, team: 0, hand: 0, sent: 0, ignored: 0, closed: 0, n: 0, fast: 0, replied: 0, late: [] };
    pool.forEach(function (c) {
      var r = byDay[c.day]; var s = cxStatusOf(c), key = s === 'edited' || s === 'approved' ? 'hand' : s;
      [r, tot].forEach(function (x) { if (!x) { return; } x[key]++; x.n++; if (Number(c.has_team) && c.team_gap != null && c.team_gap !== '') { x.replied++; if (Number(c.team_gap) <= 4) { x.fast++; } else { x.late.push(Number(c.team_gap)); } } });
    });
    days = days.filter(function (d) { return byDay[d].n > 0; }).reverse();
    var fastPct = tot.replied ? Math.round(tot.fast / tot.replied * 100) : null, slow = tot.replied - tot.fast, medLate = cxMedian(tot.late);
    var kp = function (l, v, s2, tone) { return '<div class="k"' + (tone ? ' style="--tone:' + tone + '"' : '') + '><div class="l">' + l + '</div><div class="v">' + v + '</div><div class="s">' + s2 + '</div></div>'; };
    var ch = '<div class="cx-clock">' +
      kp('Answered within 4 hours', fastPct == null ? '–' : fastPct + '%', tot.replied ? tot.fast + ' of the team’s ' + tot.replied + ' timed replies' : 'no team reply timed in this window', fastPct == null ? null : fastPct >= 70 ? CX_HEX.sent : fastPct >= 50 ? CX_HEX.hand : CX_HEX.needs) +
      kp('Failed the 4-hour clock', fastPct == null ? '–' : (100 - fastPct) + '%', slow ? slow + ' replies came later' + (medLate != null ? ' · typically after ' + Math.round(medLate) + ' h' : '') : 'every timed reply was inside 4 hours', fastPct == null ? null : (100 - fastPct) <= 30 ? CX_HEX.sent : (100 - fastPct) <= 50 ? CX_HEX.hand : CX_HEX.needs) +
      kp('Still waiting for a reply', tot.needs, 'nobody has answered yet · the clock is running on these', tot.needs ? CX_HEX.needs : CX_HEX.sent) +
      kp('Enquiries in the window', tot.n, tot.team + ' team answered · ' + tot.hand + ' in your hands · ' + tot.sent + ' sent from here' + (tot.ignored ? ' · ' + tot.ignored + ' set aside' : '') + (tot.closed ? ' · ' + tot.closed + ' closed' : '')) +
      '</div>';
    if (days.length > 1 || CX.day) {
      ch += '<div class="cx-cdays">' + days.map(function (d) {
        var r = byDay[d], p = r.replied ? Math.round(r.fast / r.replied * 100) : null;
        return '<div class="cx-cday' + (CX.day === d ? ' on' : '') + '" data-cx-day="' + d + '"><b>' + esc(cxDayLbl(d)) + (d === CX.data.today ? ' · today' : '') + '</b><span>' + r.n + ' enquiries</span><span class="' + (r.needs ? 'bad' : 'mute') + '">' + r.needs + ' need a reply</span><span>' + r.team + ' team answered</span>' +
          (p == null ? '<span class="mute">no team reply timed yet</span>' : '<span class="ok">' + p + '% within 4 h</span><span class="' + (r.replied - r.fast ? 'bad' : 'mute') + '">' + (100 - p) + '% failed · ' + (r.replied - r.fast) + ' of ' + r.replied + '</span>') +
          '<span class="go">' + (CX.day === d ? 'working this day · press to release' : 'press to work this day ▸') + '</span></div>';
      }).join('') + '</div>';
    }
    setHTML('cxClock', ch);

    /* 3. the team: per account, the four grades side by side as a share of that account's replies (so accounts of
       different size compare), the count inside each bar, the median hours to reply as a diamond on the right axis;
       under it, each account's differences from the fleet in words. */
    var allW = cxPool({ anyAcct: true, anyNat: true, anyStatus: true, anyDay: true });
    var accts = CX_ACCTS.slice(), grade = {}, med = {}, nrep = {}, reasons = {};
    var fleetG = { same: 0, breach: 0, long: 0, unmatched: 0 }, fleetN = 0, fleetGaps = [];
    accts.forEach(function (a) {
      var list = allW.filter(function (c) { return c.account === a && Number(c.has_team); }), g = { same: 0, breach: 0, long: 0, unmatched: 0 }, gaps = [], rs = {};
      list.forEach(function (c) { var k = c.team_grade || 'unmatched'; g[k] = (g[k] || 0) + 1; fleetG[k] = (fleetG[k] || 0) + 1; if (c.team_gap != null && c.team_gap !== '') { gaps.push(Number(c.team_gap)); fleetGaps.push(Number(c.team_gap)); } if (k === 'breach') { var r = cxBreachReason(c.team_verdict); rs[r] = (rs[r] || 0) + 1; } });
      grade[a] = g; med[a] = cxMedian(gaps); nrep[a] = list.length; fleetN += list.length; reasons[a] = rs;
    });
    var fleetMed = cxMedian(fleetGaps);
    var gk = Object.keys(CX_GRADE);
    var pctOf = function (a, k) { return nrep[a] ? Math.round(grade[a][k] / nrep[a] * 100) : 0; };
    cxChart('cxChTeam', {
      backgroundColor: 'transparent', animation: false,
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: CX_TIP.backgroundColor, borderColor: CX_TIP.borderColor, textStyle: CX_TIP.textStyle,
        formatter: function (ps) { var i = ps && ps.length ? ps[0].dataIndex : 0, a = accts[i]; if (!a) { return ''; } var g = grade[a]; return '<b>' + esc(cxName(a)) + '</b> · ' + nrep[a] + ' replies graded<br>' + gk.map(function (k) { return g[k] ? '<span style="color:' + CX_GRADE[k][1] + '">■</span> ' + pctOf(a, k) + '% ' + CX_GRADE[k][0] + ' (' + g[k] + ')' : ''; }).filter(Boolean).join('<br>') + (med[a] != null ? '<br><span style="color:#f1c54a">◆</span> median ' + med[a].toFixed(1) + ' h to reply (fleet ' + (fleetMed == null ? '–' : fleetMed.toFixed(1)) + ' h)' : '') + '<br><i>press to open this account</i>'; } },
      legend: { top: 0, left: 0, textStyle: { color: '#9aa4b1', fontSize: 10 }, itemWidth: 10, itemHeight: 8, data: gk.map(function (k) { return CX_GRADE[k][0]; }).concat(['Median hours to reply']) },
      grid: { left: 40, right: 48, top: 34, bottom: 44 },
      xAxis: { type: 'category', data: accts.map(function (a) { return cxName(a); }), axisLabel: { color: function (v, i) { return accts[i] === CX.acct ? '#e9a93c' : '#aab2bd'; }, fontSize: 10.5, fontWeight: 700, interval: 0, formatter: function (v, i) { return v + '\n{n|' + nrep[accts[i]] + ' replies}'; }, rich: { n: { color: '#66707c', fontSize: 9.5, fontWeight: 700, lineHeight: 14 } } }, axisTick: { show: false }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.15)' } } },
      yAxis: [
        { type: 'value', min: 0, max: 100, interval: 25, axisLabel: { color: CX_AX.color, fontSize: 10, formatter: '{value}%' }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } } },
        { type: 'value', min: 0, axisLabel: { color: '#b89a3a', fontSize: 10, formatter: '{value} h' }, splitLine: { show: false }, max: function (v) { return Math.ceil((v.max || 1) * 1.3); } }
      ],
      series: gk.map(function (k) {
        return { name: CX_GRADE[k][0], type: 'bar', barGap: '12%', barCategoryGap: '34%', data: accts.map(function (a) { return pctOf(a, k); }), itemStyle: { color: CX_GRADE[k][1], borderRadius: [3, 3, 0, 0] }, barMaxWidth: 26,
          label: { show: true, position: 'top', color: CX_GRADE[k][1], fontSize: 10, fontWeight: 900, formatter: function (p) { var n = grade[accts[p.dataIndex]][k]; return n ? n : ''; } } };
      }).concat([
        { name: 'Median hours to reply', type: 'scatter', yAxisIndex: 1, data: accts.map(function (a) { return med[a] == null ? null : Math.round(med[a] * 10) / 10; }), symbol: 'diamond', symbolSize: 15, itemStyle: { color: '#f1c54a', borderColor: '#1a1200', borderWidth: 1 }, label: { show: true, position: 'right', color: '#f1c54a', fontSize: 10, fontWeight: 800, formatter: function (p) { return p.value == null ? '' : p.value + ' h'; } }, z: 6 },
        { name: 'Fleet median', type: 'line', yAxisIndex: 1, data: accts.map(function () { return fleetMed == null ? null : Math.round(fleetMed * 10) / 10; }), symbol: 'none', lineStyle: { width: 1, color: 'rgba(241,197,74,.45)', type: 'dotted' }, tooltip: { show: false }, z: 2 }
      ])
    }, function (p) { if (p.componentType !== 'series') { return; } var a = accts[p.dataIndex]; if (!a) { return; } CX.acct = CX.acct === a ? 'ALL' : a; cxReset(); cxRepaint(); });

    /* the differences, in words: each account against the fleet */
    var fleetPct = function (k) { return fleetN ? Math.round(fleetG[k] / fleetN * 100) : 0; };
    var notes = '';
    accts.forEach(function (a) {
      if (!nrep[a]) { return; }
      var dB = pctOf(a, 'breach') - fleetPct('breach'), dS = pctOf(a, 'same') - fleetPct('same');
      var top = Object.keys(reasons[a]).sort(function (x, y) { return reasons[a][y] - reasons[a][x]; })[0];
      var speed = med[a] == null || fleetMed == null ? '' : (med[a] <= fleetMed ? '<i class="dn">' + (fleetMed - med[a]).toFixed(1) + ' h faster</i>' : '<i class="up">' + (med[a] - fleetMed).toFixed(1) + ' h slower</i>') + ' than the fleet’s median';
      notes += '<div class="cx-tn' + (CX.acct === a ? ' on' : '') + '" data-cx-acct="' + a + '"><div class="nm">' + esc(cxName(a)) + '</div>' +
        '<div class="big"><b style="color:' + CX_GRADE.breach[1] + '">' + pctOf(a, 'breach') + '%</b><small>against a rule · ' + grade[a].breach + ' of ' + nrep[a] + '</small></div>' +
        '<div class="d">' + (dB === 0 ? 'on the fleet average' : (dB > 0 ? '<i class="up">' + dB + ' pts worse</i>' : '<i class="dn">' + (-dB) + ' pts better</i>') + ' than the fleet (' + fleetPct('breach') + '%)') +
        (top ? ' · most often: <b>' + esc(top) + '</b> (' + reasons[a][top] + ')' : '') + '</div>' +
        '<div class="d"><span style="color:' + CX_GRADE.same[1] + '">■</span> ' + pctOf(a, 'same') + '% on my line' + (dS ? ' (' + (dS > 0 ? '+' : '') + dS + ' vs fleet)' : '') + (speed ? ' · ◆ ' + speed : '') + '</div></div>';
    });
    var keyHtml = '<div class="cx-tkey">' +
      '<div><i style="background:' + CX_GRADE.same[1] + '"></i><b>Same line as the rule</b> — the team’s reply did what my rule would do (photo asked first, tracking quoted, a short closer).</div>' +
      '<div><i style="background:' + CX_GRADE.breach[1] + '"></i><b>Against a rule</b> — names a refund or replacement, asks to close the case first, ties something to feedback, refuses a pre-dispatch cancellation, or replies after day 30.</div>' +
      '<div><i style="background:' + CX_GRADE.long[1] + '"></i><b>Long where short would do</b> — a page where one line with the buyer’s name was enough.</div>' +
      '<div><i style="background:' + CX_GRADE.unmatched[1] + '"></i><b>Not matched to a rule</b> — a reply my rules do not cover yet; these are read by hand and become rules.</div>' +
      '<div><span style="color:#f1c54a">◆</span> <b>Median hours to reply</b> — half the team’s replies were faster than this, half slower; the dotted line is the fleet’s median.</div></div>';
    setHTML('cxTeamNotes', notes ? '<div class="cx-tnotes">' + notes + '</div>' + keyHtml : keyHtml);
  }
  function cxBreachReason(v) {
    v = cxStr(v).toLowerCase();
    if (/refund|replace|remedy/.test(v)) { return 'names the remedy'; }
    if (/close/.test(v)) { return 'asks to close the case first'; }
    if (/feedback/.test(v)) { return 'ties it to feedback'; }
    if (/cancel/.test(v)) { return 'refused a pre-dispatch cancellation'; }
    if (/no reply|day 30|window/.test(v)) { return 'replied after day 30'; }
    return v ? v.split(/[:;.]/)[0].slice(0, 40) : 'other';
  }

  // ---------- the list, and one case at a time (9 Dec redesign) ----------
  function cxReset() { CX.shown = 20; CX.focus = null; var r = $('cxRoot'); if (r) { r.classList.remove('cx-focus'); } }
  function cxList() { return cxSorted(cxPool()); }
  function cxWhere() { return (CX.acct === 'ALL' ? 'All accounts' : cxName(CX.acct)) + (CX.nature === 'ALL' ? '' : ' · ' + cxNatName(CX.nature)) + ' · ' + cxRangeWords(); }
  function cxPaintQueue() {
    var box = $('cxQueue'); if (!box) { return; }
    if (CX.focus) { cxPaintFocus(); return; }
    var pool = cxList(), td = cxTileDef(CX.tile);
    if (!pool.length) { box.innerHTML = '<div class="cx-qhead"><h3>' + esc(td[1]) + ' · 0</h3><span class="d">' + esc(cxWhere()) + '</span></div><div class="cx-hint">Nothing here — ' + esc(td[2]) + '. Pick another tile, kind, account or date.</div>'; return; }
    var shown = pool.slice(0, CX.shown);
    var html = '<div class="cx-qhead"><h3>' + esc(td[1]) + ' · ' + pool.length + '</h3><span class="d">' + esc(cxWhere()) + ' · ' + (CX.tile === 'pending' || CX.tile === 'unread' ? 'longest waiting first' : 'newest first') + ' · press a case to open it on its own</span></div><div class="cx-list">';
    var lastDay = '';
    shown.forEach(function (c) { if (c.day !== lastDay) { lastDay = c.day; html += '<div class="cx-gh">' + esc(cxlDayName(c.at)) + '</div>'; } html += cxRow(c); });
    html += '</div>';
    if (pool.length > shown.length) { html += '<div class="cx-acts" style="justify-content:center"><button class="cx-btn" data-cx-loadmore="1">Load more · ' + (pool.length - shown.length) + ' left</button></div>'; }
    box.innerHTML = html;
    cxReadAhead(shown.slice(0, 8).map(function (c) { return c.case_key; }));
  }
  function cxRow(c) {
    var st = cxStatusOf(c), age = cxAgo(c.at), hot = st === 'needs' && (Date.now() - new Date(c.at).getTime()) > 4 * 36e5, un = cxUnread(c);
    var sp = st === 'needs' ? ['no reply yet', 'need'] : st === 'team' ? ['team replied', 'team'] : st === 'sent' ? ['sent from here', 'sent'] : st === 'edited' ? ['edited, not approved', 'dec'] : st === 'approved' ? ['approved, not sent', 'dec'] : st === 'ignored' ? ['set aside', ''] : ['closed', ''];
    return '<div class="cx-rowi' + (un ? ' un' : '') + '" data-cx-open="' + esc(c.case_key) + '">' +
      '<i class="dot' + (un ? ' on' : '') + '" title="' + (un ? 'unread' : 'read') + '"></i>' +
      (c.item_image ? '<img src="' + esc(c.item_image) + '" alt="">' : '<span style="width:34px;flex:none"></span>') +
      '<span class="t" title="' + esc(cxUk(c.at)) + ' UK">' + esc(cxlTime(c.at)) + '</span>' +
      (CX.acct === 'ALL' ? '<span class="pill">' + esc(cxShort(c.account)) + '</span>' : '') +
      '<span class="b">' + esc(c.buyer) + '</span><span class="pill nat">' + esc(c.nature_name || c.nature) + '</span>' +
      '<span class="s">' + esc(c.snippet || '') + '</span>' +
      (cxReturned(c) ? '<span class="pill new">new message</span>' : '') + (cxOpenPo(c).length ? '<span class="pill po">open on eBay</span>' : '') +
      (!Number(c.has_draft) && st === 'needs' ? '<span class="pill" title="the responder has not written its suggestions yet">no suggestion yet</span>' : '') +
      '<span class="pill ' + sp[1] + '">' + sp[0] + '</span>' +
      '<span class="age' + (hot ? ' hot' : '') + '">' + esc(age) + '</span></div>';
  }
  /* one case, nothing else: the conversation in order, the order card, the three suggestions, the actions */
  function cxPaintFocus() {
    var box = $('cxQueue'), key = CX.focus; if (!box) { return; }
    var c = cxAll().filter(function (x) { return x.case_key === key; })[0];
    var pool = cxList(), i = -1; pool.forEach(function (x, j) { if (x.case_key === key) { i = j; } });
    var nav = '<div class="cx-fnav"><button class="cx-btn" data-cx-back="1">◂ Back to the list</button><span class="d">' + (i >= 0 ? (i + 1) + ' of ' + pool.length + ' · ' : '') + esc(cxTileDef(CX.tile)[1]) + ' · ' + esc(cxWhere()) + '</span>' +
      (i > 0 ? '<button class="cx-btn ghost" data-cx-prev="1">◂ Previous</button>' : '') + (i >= 0 && i < pool.length - 1 ? '<button class="cx-btn ghost" data-cx-nextc="1">Next ▸</button>' : '') + '</div>';
    if (!c) { box.innerHTML = nav + '<div class="cx-hint">This enquiry is not in the list any more — answered, moved, or outside the dates chosen.</div>'; return; }
    box.innerHTML = nav + '<div class="cx-case ' + cxStatusOf(c) + '" data-key="' + esc(key) + '">' + cxCardShell(c) + '<div class="cx-det"><div class="spinner"></div></div></div>';
    cxLoadDetail(key);
    /* opened = read, here and on eBay (the Engine marks eBay's message read when it still holds it unread) */
    if (!cxStr(c.read_at)) { c.read_at = new Date().toISOString(); api('csShadowRead', { case_key: key }).then(function (r) { if (r && (r.ebay === 'marked read' || r.ebay === 'already read')) { c.ebay_read = 1; } }).catch(function () {}); }
  }
  function cxOpen(key) { CX.focus = key; var r = $('cxRoot'); if (r) { r.classList.add('cx-focus'); } cxPaintQueue(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function cxBack() { CX.focus = null; var r = $('cxRoot'); if (r) { r.classList.remove('cx-focus'); } cxPaintTop(); cxPaintQueue(); cxScrollQueue(); }
  function cxStep(dir, fromIdx) {
    var pool = cxList(), i = fromIdx != null ? fromIdx - 1 : -1;
    if (fromIdx == null) { pool.forEach(function (x, j) { if (x.case_key === CX.focus) { i = j; } }); }
    var n = pool[i + dir]; if (n) { cxOpen(n.case_key); } else { cxBack(); }
  }
  /* 9 Dec (owner): "before I reply I must know whether a return, cancellation or INR is open on this buyer" */
  function cxOpenPo(c) {
    var rows = (CXP.data && CXP.data.rows) || [], b = cxStr(c.buyer).toLowerCase();
    return rows.filter(function (r) { return r.open && cxStr(r.buyer).toLowerCase() === b && (!r.account || !c.account || cxName(r.account) === cxName(c.account) || r.account === c.account); });
  }
  function cxPoPills(c) {
    return cxOpenPo(c).map(function (r) {
      var n = r.n || {}, due = n.respond_by || n.due || '';
      var eb = cxpWithEbay(r);   /* 14 Dec 2026 (owner): eBay has stepped in → say so, not just "open" */
      return '<span class="pill po" data-cx-po="' + esc(r.case_id || '') + '" data-cx-pobox="' + esc(r.box || '') + '" title="press: everything eBay holds on it">' + (eb ? '⏳ PENDING EBAY DECISION: ' : '⚠ OPEN ON EBAY: ') + esc(cxpKindName(r)) + (n.reason ? ' · ' + esc(cxpWords(n.reason)) : '') + (r.order_id ? ' · order ' + esc(r.order_id) : '') + (due ? (eb ? ' · resolve by ' : ' · respond by ') + esc(cxUk(due)) : '') + (r.done ? ' · done ✓' : '') + '</span>';
    }).join('');
  }
  function cxCardShell(c) {
    return '<div class="cx-head"><span class="pill">' + esc(cxName(c.account)) + '</span><span>' + esc(cxUk(c.at)) + ' UK · ' + esc(cxAgo(c.at)) + ' ago</span>' +
      '<span class="pill nat">' + esc(c.nature_name || c.nature) + '</span><span class="pill act">' + esc(c.action || '') + '</span>' +
      (Number(c.has_team) ? '<span class="pill team">team has replied</span>' : '<span class="pill need">no reply from anyone yet</span>') + cxPoPills(c) +
      (cxReturned(c) ? '<span class="pill new">back — the buyer wrote again after you set it aside</span>' : cxIgnored(c) ? '<span class="pill">set aside ' + esc(cxUk(c.ignored_at)) + '</span>' : '') +
      (c.sent_at ? '<span class="pill sent">sent from here</span>' : cxStr(c.decision) ? '<span class="pill dec">' + esc(c.decision) + '</span>' : '') +
      '<span style="color:var(--text-3);font-size:11.5px">buyer ' + esc(c.buyer) + '</span>' +
      '<button class="x" data-cx-act="close" title="Open the next case in the list">Next ▸</button></div>';
  }
  function cxCardEl(key) {
    var els = document.querySelectorAll('.cx-case');
    for (var i = 0; i < els.length; i++) { if (els[i].getAttribute('data-key') === key) { return els[i]; } }
    return null;
  }
  function cxLoadDetail(key) {
    var paint = function (d) { var card = cxCardEl(key); if (!card) { return; } var det = card.querySelector('.cx-det'); if (det) { det.innerHTML = cxDetailHtml(d); cxWireCard(card, d); cxPaintPics(card, key); cxDossier(key, d); } };
    if (CX.det[key]) { paint(CX.det[key]); return; }
    cxDosFast(key).catch(function () {});   /* the order card is asked for at the same time as the enquiry itself */
    api('csShadowCase', { case_key: key }).then(function (d) { CX.det[key] = d; paint(d); })
      .catch(function (e) { var card = cxCardEl(key); if (card) { card.querySelector('.cx-det').innerHTML = '<div class="cx-hint">Could not load this enquiry: ' + esc((e && e.message) || e) + '</div>'; } });
  }
  function cxEng(name, p, ms) { return (typeof engineCall === 'function' && STATE.config && STATE.config.engine_url) ? engineCall(name, p, ms || 30000) : api(name, p); }
  function cxMediaHtml(list) {
    if (!list || !list.length) { return ''; }
    return '<div class="cx-pics">' + list.map(function (m) { return '<a href="' + esc(m.url) + '" target="_blank" rel="noopener" title="' + esc(m.name || 'picture') + ' — open full size"><img src="' + esc(m.url) + '" alt="' + esc(m.name || 'picture') + '" loading="lazy"></a>'; }).join('') + '</div>';
  }
  /* 7 Dec (owner): the research-bar dossier on top of every enquiry, and the conversation from its very first message */
  function cxThreadFor(L, d) {
    var b = cxStr(d.buyer).toLowerCase();
    return (L.threads || []).filter(function (t) { return cxStr(t.buyer).toLowerCase() === b && String(t.item_id) === String(d.item_id); })[0] || null;
  }
  function cxConvAll(t, d) {
    var n = t.msgs.length, day = '', fold = 0;   // 8 Dec (owner policy): every message, first to last, none folded
    var s = '<div class="cx-hint" style="padding:0 0 4px">Every message with ' + esc(d.buyer) + ' about this item, first to last · <b>' + n + '</b> (' + t.n_in + ' from the buyer, ' + t.n_out + ' from us)' + (t.first_at ? ' · began ' + esc(cxUk(t.first_at)) + ' UK' : '') + '</div>';
    if (fold) { s += '<details class="cx-earlier"><summary>The first ' + fold + ' messages</summary>'; }
    t.msgs.forEach(function (m, i) {
      if (fold && i === fold) { s += '</details>'; day = ''; }
      var dk = cxlDayKey(m.at);
      if (dk !== day) { day = dk; s += '<div class="cx-dayline"><span>' + esc(cxlDayName(m.at)) + '</span></div>'; }
      var now = m.dir === 'in' && m.at === d.at;
      var who = m.dir === 'out' ? (m.sent ? 'Us · sent from this page' : m.header_only ? 'Us · the team, on eBay' : m.team ? 'Us · the team' : m.src === 'tracking page' ? 'Us · from the tracking page' : m.src === 'listing' ? 'Us · on the listing' : 'Us') : (m.src === 'listing' ? 'Buyer · on the listing' : 'Buyer');
      var media = (m.media || []).length ? m.media : (now ? d.media : null);
      s += '<div class="cx-msg ' + (m.dir === 'out' ? 'out' : 'in') + (now ? ' now' : '') + '"><div class="w">' + who + (m.at ? ' · ' + esc(cxlTime(m.at)) : '') + (now ? ' · this enquiry' : '') + (m.subject && m.dir === 'in' ? ' · ' + esc(m.subject) : '') + '</div>' + esc(m.body || '') + cxMediaHtml(media) + '</div>';
    });
    return s;
  }
  function cxCaseDos(L, d) {
    var head = cxlHead(L), others = (L.threads || []).filter(function (t) { return t !== cxThreadFor(L, d) && t.msgs && t.msgs.length; });
    var s = '<details class="cx-dosbox" open><summary>Order & delivery' + (L.order_id ? ' · ' + esc(L.order_id) : '') + ' · read ' + esc(cxUk(L.now)) + ' UK</summary>';
    if (head) { s += head.replace('<details open><summary>Every scan', '<details><summary>Every scan') + '</div>'; }
    else {
      var it = (L.items || [])[0] || {};
      s += '<div class="cx-hint" style="padding:4px 0">No order from <b>' + esc(d.buyer) + '</b> for this item in eBay or the engine — a question before buying, or an order older than the records.' + (it.title ? ' The listing: <b>' + esc(it.title) + '</b>' + (it.price ? ' · £' + esc(it.price) : '') + (it.status ? ' · ' + esc(it.status) : '') : '') + ((L.buyer_orders || []).length ? ' The buyer has ' + L.buyer_orders.length + ' other order' + (L.buyer_orders.length === 1 ? '' : 's') + ' with us.' : '') + '</div>';
    }
    if (others.length) {
      s += '<details class="cx-earlier"><summary>Other conversations with ' + esc(d.buyer) + ' · ' + others.length + '</summary>' + others.map(function (t) { return '<div class="cx-why" style="margin-top:8px"><b>' + esc(t.item_title || t.item_id) + '</b>' + (t.account_name ? ' · ' + esc(t.account_name) : '') + '</div>' + cxConvAll(t, { buyer: d.buyer, at: '', media: null }); }).join('') + '</details>';
    }
    if ((L.post_order || []).length) {
      s += '<div class="cx-lbl" style="margin-top:12px">eBay cancellation, return, request or dispute · ' + L.post_order.length + '<span class="r">press See details for everything eBay holds</span></div>' + L.post_order.map(function (c) { return cxpRec({ case_id: c.case_id, account: c.account, kind: c.kind, status: c.status, open: !/CLOSED|COMPLETE/i.test(c.status || ''), opened_at: c.opened_at, order_id: c.order_id, item_id: c.item_id, buyer: c.buyer, title: '', image: '', n: c.n || {} }, true); }).join('');
    }
    if (L.member && L.member.error && !L.member.list.length) { s += '<div class="cx-hint" style="padding:4px 0;font-size:11.5px">eBay’s own record of the listing’s messages was not read just now (' + esc(L.member.error.slice(0, 90)) + ') — the conversation shows every message the responder and this page hold.</div>'; }
    return s + '</details>';
  }
  function cxDossier(key, d) {
    var put = function (L, err) {
      var card = cxCardEl(key); if (!card) { return; }
      var slot = card.querySelector('.cx-dslot'); if (!slot) { return; }
      if (err) { slot.innerHTML = '<div class="cx-hint" style="padding:2px 0">The order and delivery were not read: ' + esc(err) + '</div>'; return; }
      try { slot.innerHTML = cxCaseDos(L, d); } catch (e) { slot.innerHTML = '<div class="cx-hint">The order card could not be drawn: ' + esc(e.message) + '</div>'; }
      var cv = card.querySelector('.cx-conv'), th = cxThreadFor(L, d);
      if (cv && th && th.msgs && th.msgs.length) { cv.innerHTML = cxConvAll(th, d); }
    };
    /* 9 Dec (owner): "pathetically slow". The card draws at once from what is already here or from the Engine's fast
       answer (the last full read kept for this enquiry, else its own tables only), then the full read (eBay, the
       live parcel scans) lands behind it and repaints. */
    var c0 = CX.dos[key];
    if (c0 && c0.full && Date.now() - c0.t < 5 * 60000) { put(c0.L); cxProofFill(key, c0.L, d); return; }
    var painted = false;
    if (c0) { put(c0.L); painted = true; }
    cxDosFast(key).then(function (L) { if (L && !(CX.dos[key] && CX.dos[key].full)) { put(L); painted = true; } }).catch(function () {});
    cxEng('csCaseLookup', { case_key: key }, 30000).then(function (L) { CX.dos[key] = { L: L, t: Date.now(), full: true }; put(L); cxProofFill(key, L, d); })
      .catch(function (e) { if (!painted) { put(null, e && e.name === 'AbortError' ? 'the Engine took longer than 30 s' : String((e && e.message) || e)); } });
  }
  /* 9 Dec (owner): a "says delivered, not received" reply opens with the proof — when it was dispatched (eBay's own
     dispatch record, the carrier and the number), when the UK courier took it in, and when and how it was delivered
     (the courier's scan, date and time, UK). Put into the suggested reply while it is unedited; never into one being
     edited or already sent. */
  function cxProof(L) {
    if (!L) { return null; }
    var tr = (L.trace_live && L.trace_live.ok && L.trace_live.row) || L.trace || null;
    var f = (L.fulfilments || [])[0] || {};
    var od = L.order_db || {};
    var shipped = f.shipped_at || od.shipped_at || od.dispatched_at || '';
    var num = f.tracking || L.tracking || '';
    if (!tr && !shipped) { return null; }
    var ev = (tr && tr.events) || [], del = tr && tr.delivered_at, nat = tr && (tr.national_at || tr.local_at);
    var descAt = function (iso) { var e = ev.filter(function (x) { return x.t === iso; })[0]; return e ? cxStr(e.d) : ''; };
    var when = function (iso) { return cxUk(iso) + ' (UK time)'; };
    var courier = (tr && tr.dest_cp) || '';
    var lines = [];
    if (shipped) { lines.push('• Dispatched: ' + when(shipped) + (num ? ', tracking number ' + num : '')); }
    if (nat) { lines.push('• Received by ' + (courier || 'the UK courier') + ': ' + when(nat)); }
    if (del) { var dd = descAt(del); lines.push('• Delivered: ' + when(del) + (dd ? ' — the courier’s record reads "' + dd + '"' : '')); }
    else if (tr && tr.latest_at) { lines.push('• Latest courier scan: ' + when(tr.latest_at) + (tr.latest_desc ? ' — "' + cxStr(tr.latest_desc) + '"' : '')); }
    if (!lines.length) { return null; }
    return { delivered: !!del, text: 'Here is what our records and the courier show for ' + (L.order_id ? 'order ' + L.order_id : 'your order') + ':\n' + lines.join('\n') };
  }
  function cxProofFill(key, L, d) {
    if (!d || d.sent_at || (d.nature !== 'POD')) { return; }
    var card = cxCardEl(key); if (!card) { return; }
    var ta = card.querySelector('textarea.cx-ta'); if (!ta || ta.readOnly || ta.classList.contains('dirty')) { return; }
    var pr = cxProof(L); if (!pr) { return; }
    if (/Dispatched: /.test(ta.value)) { return; }
    var v = ta.value, cut = v.indexOf('\n\n');
    var first = cut > 0 ? v.slice(0, cut) : '', rest = cut > 0 ? v.slice(cut + 2) : v;
    /* the holding line ("I am checking the courier's record … and will come back") is answered by the proof itself */
    if (pr.delivered) {
      rest = rest.replace(/I am checking the courier'?’?s record[^.]*\./i, 'The delivery photo and the exact spot are on the courier’s tracking page under the tracking number below. Could you check your porch, any safe place, and with neighbours or anyone else at the address? If it is still not there after that, reply here and I will take it up with the courier for you.');
    }
    ta.value = (first ? first + '\n\n' : '') + pr.text + '\n\n' + rest;
    var note = card.querySelector('.cx-proofnote');
    if (!note) { note = document.createElement('div'); note.className = 'cx-why cx-proofnote'; ta.parentNode.insertBefore(note, ta.nextSibling); }
    note.innerHTML = '<b>Proof added to the reply:</b> eBay’s dispatch record and the courier’s scans, read ' + esc(cxUk(L.now)) + ' UK' + (pr.delivered ? '' : ' — <b style="color:var(--bad)">no delivery scan yet</b>, so it shows the latest scan instead');
  }
  /* the fast answer, asked once per enquiry; also used to read ahead for the next cards in the list */
  var CX_FAST = {};
  function cxDosFast(key) {
    if (CX.dos[key]) { return Promise.resolve(CX.dos[key].L); }
    if (CX_FAST[key]) { return CX_FAST[key]; }
    CX_FAST[key] = cxEng('csCaseLookup', { case_key: key, fast: true }, 12000).then(function (L) {
      if (!CX.dos[key]) { CX.dos[key] = { L: L, t: Date.now(), full: false }; }
      return L;
    }).catch(function (e) { delete CX_FAST[key]; throw e; });
    return CX_FAST[key];
  }
  function cxReadAhead(keys) {
    var list = (keys || []).filter(function (k) { return !CX.dos[k] && !CX_FAST[k]; }).slice(0, 12), i = 0;
    var next = function () { if (i >= list.length) { return; } var k = list[i++]; cxDosFast(k).catch(function () {}).then(next); };
    next(); next(); next();
  }
  /* 7 Dec (owner): pictures with a reply — shrunk here (1600 px JPEG), put on eBay's picture service by the Engine */
  function cxShrink(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onerror = function () { rej(new Error('could not read ' + file.name)); };
      fr.onload = function () {
        var img = new Image();
        img.onerror = function () { rej(new Error(file.name + ' is not a picture')); };
        img.onload = function () {
          var k = Math.min(1, 1600 / Math.max(img.width, img.height));
          var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', 0.86));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function cxPaintPics(card, key) {
    var box = card.querySelector('.cx-att-list'); if (!box) { return; }
    var L = CX.media[key] || [];
    box.innerHTML = L.map(function (m, i) { return '<span class="cx-thumb"><img src="' + esc(m.url) + '" alt=""><b data-cx-unpic="' + i + '" title="Take this picture off the reply">×</b></span>'; }).join('') + (CX.uploading ? '<span class="spinner" style="width:14px;height:14px;display:inline-block"></span> putting it on eBay…' : '');
  }
  function cxAddPics(card, d, files) {
    var key = d.case_key, L = CX.media[key] = CX.media[key] || [];
    var list = Array.prototype.slice.call(files || []).slice(0, Math.max(0, 5 - L.length));
    if (!list.length) { toast('Five pictures at most'); return; }
    CX.uploading += list.length; cxPaintPics(card, key);
    list.reduce(function (p, f) {
      return p.then(function () { return cxShrink(f); })
        .then(function (data) { return cxEng('csUploadImage', { case_key: key, data: data, name: f.name }, 45000); })
        .then(function (r) { if (r && r.url) { L.push({ url: r.url, name: r.name || 'picture' }); } })
        .catch(function (e) { toast('Picture not added: ' + ((e && e.message) || e)); })
        .then(function () { CX.uploading = Math.max(0, CX.uploading - 1); var c2 = cxCardEl(key); if (c2) { cxPaintPics(c2, key); } });
    }, Promise.resolve());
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
      return '<div class="cx-msg ' + (m.dir === 'in' ? 'in' : 'out') + (cls || '') + '"><div class="w">' + (m.dir === 'in' ? 'Buyer' : 'Team') + ' · ' + esc(cxUk(m.at)) + (m.subject && m.dir === 'in' ? ' · ' + esc(m.subject) : '') + (fresh ? ' · <span style="color:var(--bad)">new since you set it aside</span>' : '') + '</div>' + esc(m.body || '') + cxMediaHtml((m.media || []).length ? m.media : (m.dir === 'in' && m.at === d.at ? d.media : null)) + '</div>';
    };
    /* 8 Dec 2026 (owner, a standing policy): every message of the conversation, from the very first to the very last, ours
       included, in the order it happened — never starting from the buyer's message, nothing folded away */
    var conv = '<div class="cx-hint" style="padding:0 0 4px">The whole conversation, first message to last · <b>' + hist.length + '</b></div>';
    if (before.length) { conv += before.map(function (m, i) { return msg(m, '', i); }).join(''); }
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
    if (cxStr(d.pick_json)) { try { var pk = JSON.parse(d.pick_json) || {}; status += '<div class="cx-done" style="color:var(--text-3)">Reply built from ' + (pk.own || !pk.opt ? '<b>the agent’s own words</b>' : '<b>option ' + pk.opt + '</b> (' + esc(pk.label || '') + ')' + (pk.edited ? ' · edited, ' + Math.round((pk.sim || 0) * 100) + '% of the words kept' : ' · unchanged')) + (pk.by ? ' · ' + esc(pk.by) : '') + '</div>'; } catch (e) {} }
    if (ignAt && !d.sent_at && !Number(d.done)) { status += '<div class="cx-done">' + (Number(d.hist_n || hist.length) > ignN ? '<span style="color:var(--bad)">Back: the buyer wrote again after you set it aside ' + esc(cxUk(ignAt)) + '.</span>' : 'Set aside ' + esc(cxUk(ignAt)) + ' — it stays out of the queue until the buyer writes again.') + '</div>'; }
    var acts = '';
    if (!cxMgmt()) {
      acts = '<div class="cx-hand">Read-only: approving, sending and policies are Management\u2019s. ' + (d.sent_at ? 'This reply was sent ' + esc(cxUk(d.sent_at)) + '.' : (decided ? 'Decision so far: ' + esc(decided) + '.' : 'No decision yet.')) + '</div><div class="cx-acts"><button class="cx-btn" data-cx-act="close">Next</button></div>';
    } else if (d.sent_at) {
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
        (closed ? '' : '<button class="cx-btn ok" data-cx-act="completed" title="We have answered this buyer (here or in Seller Hub): confirm, and it leaves the screen until the buyer writes again">Completed ✓</button>') +
        /* 12 Dec 2026 (owner): Replacement → the order on today's order-processing tab; Refund → Full / Partial → Midnight + RETURNS & REFUNDS.
           14 Dec 2026 (owner): Replacement is PINK, here and on the sheet (yellow is the team's cancellation mark) */
        '<button class="cx-btn pink" data-cx-act="repl" title="Put this order on today’s tab of the account’s order-processing sheet as a replacement, in pink">Replacement</button>' +
        '<button class="cx-btn amend" data-cx-act="refund" title="Full or partial refund: filed on the Midnight Return Tasks sheet and the RETURNS & REFUNDS sheet">Refund</button>' +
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
        '<div class="cx-pol" data-cx-panel="comp" style="display:none"><div style="font-weight:800;margin-bottom:6px">Confirm: this buyer has been answered and nothing more is owed now.</div><div class="cx-hint" style="padding:0 0 6px">It leaves the screen and the pending count straight away, and comes back by itself if the buyer writes again.</div><div class="cx-acts"><button class="cx-btn ok" data-cx-act="completed-yes">Yes, completed</button><button class="cx-btn" data-cx-act="panel-close">Cancel</button></div></div>' +
        '<div class="cx-pol" data-cx-panel="rej" style="display:none"><input type="text" data-cx-rejnote placeholder="Why it is rejected (optional)"><div class="cx-acts"><button class="cx-btn bad" data-cx-act="reject-save">Reject this reply</button><button class="cx-btn" data-cx-act="panel-close">Cancel</button></div></div>' +
        '<div class="cx-pol" data-cx-panel="repl" style="display:none"><div class="cx-hint" style="padding:0">Reading the order…</div></div>' +
        '<div class="cx-pol" data-cx-panel="refund" style="display:none"><div class="cx-hint" style="padding:0">Reading the order…</div></div>';
    }
    var att = '';
    if (d.sent_at) { att = (d.sent_media && d.sent_media.length) ? '<div class="cx-why"><b>Pictures sent with it:</b></div>' + cxMediaHtml(d.sent_media) : ''; }
    else if (cxMgmt()) { att = '<div class="cx-att"><label class="cx-box sm" title="Pictures go with the reply, through eBay">📎 Add pictures<input type="file" accept="image/*" multiple data-cx-file style="display:none"></label><span class="cx-att-list"></span><span>up to 5 · they go with the reply' + (/^(RETURN|INR):/.test(cxStr(d.channel)) ? ' — <b style="color:var(--bad)">not possible here: this one is answered inside a return or inquiry thread</b>' : '') + '</span></div>'; }
    return '<div class="cx-dslot"><div class="cx-hint" style="padding:2px 0"><span class="spinner" style="width:12px;height:12px;display:inline-block;vertical-align:middle"></span> Reading the order, the parcel and every message with this buyer…</div></div>' +
      '<div class="cx-item">' + (d.item_image ? '<img src="' + esc(d.item_image) + '" alt="">' : '') +
      '<div><div class="tt">' + (d.item_url ? '<a href="' + esc(d.item_url) + '" target="_blank" rel="noopener">' + esc(d.item_title || d.item_id) + '</a>' : esc(d.item_title || d.item_id)) + '</div>' +
      '<div class="meta">' + esc(cxFacts(d.evidence)) + '</div></div></div>' +
      '<div class="cx-grid"><div class="cx-sec"><h4>The conversation</h4><div class="cx-conv">' + conv + '</div>' + team + '</div>' +
      '<div class="cx-sec"><h4>' + (d.sent_at ? 'What was sent' : 'How I would answer · pick one, edit if you like') + '</h4>' + (d.sent_at ? '' : optsHtml) +
      '<textarea class="cx-ta"' + (d.sent_at ? ' readonly' : '') + '>' + esc(d.sent_at ? (d.final_text || d.draft || '') : text) + '</textarea>' + att +
      '<div class="cx-why"><b>Why this line:</b> ' + esc(d.why || '') + (d.policy_id ? ' · <b>owner policy #' + d.policy_id + '</b>' : '') + (o.opts[o.sel] && o.opts[o.sel].note ? ' · <b>' + esc(o.opts[o.sel].label) + ':</b> ' + esc(o.opts[o.sel].note) : '') + '</div>' +
      ((d.handoff || []).length ? '<div class="cx-hand">' + (d.handoff || []).map(function (h) { return '⚠ ' + esc(h); }).join('<br>') + '</div>' : '') +
      cxMoveHtml(d) + status + acts + '</div></div>';
  }

  /* 8 Dec 2026 (owner): "if you put it in the wrong place, let me pick another and move it — it is your learning" */
  function cxNatLabel(k) { return ((CX.data && CX.data.nat_names) || {})[k] || cxNatName(k); }
  function cxMoveHtml(d) {
    if (!cxMgmt()) { return ''; }
    return '<div class="cx-move"><span class="l">Wrong kind? Move it to</span>' + CX_NAT_ORDER.map(function (k) { return '<span class="cx-box sm' + (k === d.nature ? ' on' : '') + '" data-cx-move="' + k + '" title="' + (k === d.nature ? 'its kind now' : 'move it here; messages like this go here from now on') + '">' + esc(cxNatLabel(k)) + '</span>'; }).join('') +
      (d.nature_orig && d.nature_orig !== d.nature ? '<span class="n">moved from ' + esc(cxNatLabel(d.nature_orig)) + (d.nature_set_by ? ' by ' + esc(d.nature_set_by) : '') + '</span>' : '') + '</div>';
  }
  // ---------- actions ----------
  function cxAfter(key, dropIfGone) {
    delete CX.det[key];
    var idx = -1; cxList().forEach(function (c, j) { if (c.case_key === key) { idx = j; } });
    return cxLoad(true).then(function () {
      if (CX.focus === key && dropIfGone && !cxList().some(function (c) { return c.case_key === key; })) { cxStep(0, idx >= 0 ? idx + 1 : null); return; }
      cxPaintQueue();
    });
  }
  function cxDecide(card, d, decision, extra) {
    var ta = card.querySelector('textarea');
    var sel = card.querySelector('.cx-opt.on');
    var payload = Object.assign({ case_key: d.case_key, decision: decision, text: ta ? ta.value : '', chosen: sel ? Number(sel.getAttribute('data-cx-opt')) + 1 : 0 }, extra || {});
    cxBusy(card, true);
    return api('csShadowDecide', payload).then(function (r) {
      var word = (extra && extra.completed) ? 'Completed — off the screen until the buyer writes again' : { save: 'Edit saved, left pending', reject: 'Rejected', reopen: 'Reopened', done: 'Marked done', ignore: 'Set aside — it comes back when the buyer writes again' }[decision] || ('Approved' + (r && r.policy_id ? ' · kept as policy #' + r.policy_id : ''));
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
    var pics = CX.media[d.case_key] || [];
    if (CX.uploading) { toast('Wait a moment — a picture is still going up to eBay'); return; }
    if (live && !window.confirm('Approve and SEND this reply to ' + d.buyer + ' on ' + cxName(d.account) + ' through eBay now?' + (pics.length ? '\n\nWith ' + pics.length + ' picture' + (pics.length === 1 ? '' : 's') + '.' : '') + (d.team ? '\n\nNOTE: the team has already replied to this enquiry; this would be a second message.' : '') + (extra && extra.policy ? '\n\nIt is also kept as your standing policy for ' + (d.nature_name || d.nature) + ' enquiries.' : '') + '\n\n' + text.slice(0, 500) + (text.length > 500 ? '…' : ''))) { return; }
    cxDecide(card, d, 'approve', extra).then(function () {
      if (!live) { return cxAfter(d.case_key, false); }
      return api('csShadowExecute', { case_key: d.case_key, media: pics }).then(function (r) {
        if (r && r.held) { toast('Waiting for Seller Hub — ' + ((r && r.detail) || 'eBay did not take it') + '. Nothing is lost: the reply is in “Held for Seller Hub” at the top of the page'); if (window.HeldMsgs) { window.HeldMsgs.refresh(); } return cxAfter(d.case_key, false); } toast('Sent — ' + ((r && r.detail) || 'eBay accepted it'));
        delete CX.media[d.case_key];
        return cxAfter(d.case_key, true);
      }).catch(function (e) { toast('Approved, but not sent: ' + String((e && e.message) || e)); return cxAfter(d.case_key, false); });
    }).catch(function () {});
  }
  function cxExecute(card, d) {
    var text = cxStr(d.final_text || d.draft).trim();
    if (!text) { toast('There is no approved text to send'); return; }
    var pics = CX.media[d.case_key] || [];
    if (CX.uploading) { toast('Wait a moment — a picture is still going up to eBay'); return; }
    if (!window.confirm('Send this approved reply to ' + d.buyer + ' on ' + cxName(d.account) + ' through eBay now?' + (pics.length ? '\n\nWith ' + pics.length + ' picture' + (pics.length === 1 ? '' : 's') + '.' : '') + (d.team ? '\n\nNOTE: the team has already replied to this enquiry; this would be a second message.' : '') + '\n\n' + text.slice(0, 500) + (text.length > 500 ? '…' : ''))) { return; }
    cxBusy(card, true);
    api('csShadowExecute', { case_key: d.case_key, media: pics }).then(function (r) {
      if (r && r.held) { toast('Waiting for Seller Hub — ' + ((r && r.detail) || 'eBay did not take it') + '. Nothing is lost: the reply is in “Held for Seller Hub” at the top of the page'); if (window.HeldMsgs) { window.HeldMsgs.refresh(); } return cxAfter(d.case_key, false); } toast('Sent — ' + ((r && r.detail) || 'eBay accepted it'));
      delete CX.media[d.case_key];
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
    var fin = card.querySelector('[data-cx-file]');
    if (fin) { fin.onchange = function () { if (fin.files && fin.files.length) { cxAddPics(card, d, fin.files); } fin.value = ''; }; }
    card.onclick = function (ev) {
      var up = ev.target.closest('[data-cx-unpic]');
      if (up) { ev.stopPropagation(); var Lm = CX.media[d.case_key] || []; Lm.splice(Number(up.getAttribute('data-cx-unpic')), 1); cxPaintPics(card, d.case_key); return; }
      var t = ev.target.closest('[data-cx-act],[data-cx-scope],[data-cx-byact],[data-cx-opt],[data-cx-move]');
      if (!t) { return; }
      ev.stopPropagation();
      if (t.hasAttribute('data-cx-move')) {
        var to = t.getAttribute('data-cx-move'); if (to === d.nature) { return; }
        cxBusy(card, true);
        api('csShadowMove', { case_key: d.case_key, nature: to }).then(function (r) {
          toast('Moved to ' + ((r && r.name) || to) + ' — messages like this go there from now on');
          delete CX.det[d.case_key]; delete CX.dos[d.case_key];
          return cxLoad(true).then(function () { cxPaintQueue(); });
        }).catch(function (e) { toast(String((e && e.message) || e)); cxBusy(card, false); });
        return;
      }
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
      if (act === 'close') { cxStep(1); }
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
      else if (act === 'completed') { panel('comp'); }
      else if (act === 'completed-yes') { simple('done', { completed: true, note: 'completed: the buyer has been answered' }, true); }
      else if (act === 'execute') { cxExecute(card, d); }
      else if (act === 'reopen') { simple('reopen', null, false); }
      else if (act === 'repl') { panel('repl'); cxReplPanel(card, d); }
      else if (act === 'refund') { panel('refund'); cxRefundPanel(card, d); }
      else if (act === 'repl-go') { cxReplGo(card, d); }
      else if (act === 'refund-go') { cxRefundGo(card, d); }
      else if (act === 'repl-undo' || act === 'refund-undo') {
        var isR = act === 'repl-undo';
        if (!window.confirm(isR ? 'Take the replacement row OFF the order sheet again (and the REPLACEMENT mark off the RETURNS row)?' : 'Take this refund OFF the Midnight sheet and the RETURNS & REFUNDS sheet again?')) { return; }
        cxBusy(card, true);
        api(isR ? 'csCaseReplacement' : 'csCaseRefund', { case_key: d.case_key, undo: true }).then(function (r) { toast('Undone — ' + ((r && r.undone) || []).join(' · ')); cxBusy(card, false); if (isR) { cxReplPanel(card, d); } else { cxRefundPanel(card, d); } })
          .catch(function (e) { toast(String((e && e.message) || e)); cxBusy(card, false); });
      }
    };
  }

  /* ---------- 12 Dec 2026 (owner): Replacement and Refund boxes on the case ---------- */
  var CX_REPL_REASONS = ['Item arrived damaged / broken', 'Wrong item received', 'Item lost in transit / never arrived', 'Missing parts or accessories', 'Item defective / not working', 'Wrong size, colour or variation sent'];
  var CX_REPL_BY_NATURE = { DAMAGE: 0, WRONG: 1, WIMO: 2, POD: 2, FAULT: 4, NAD: 4 };
  function cxQtyBoxes(attr, n, sel) {
    var out = '';
    for (var i = 1; i <= Math.min(Math.max(n, 1), 12); i++) { out += '<span class="cx-box sm' + (i === sel ? ' on' : '') + '" ' + attr + '="' + i + '">' + i + '</span>'; }
    return out;
  }
  function cxPickBox(panel, attr, el) { Array.prototype.forEach.call(panel.querySelectorAll('[' + attr + ']'), function (x) { x.classList.toggle('on', x === el); }); }
  function cxDoneLines(acts) {
    var list = (acts || []).filter(function (a) { return a.kind !== 'DRY'; });
    /* 14 Dec 2026: a try that failed and was then filed (pressed again, or re-filed after a fix) is history, not an error
       on screen — once a line of the same kind landed, the failed ones before it fold into one quiet line */
    var landedAt = {}; list.forEach(function (a, i) { if (a.row_no > 0) { landedAt[a.kind] = i; } });
    var hidden = 0;
    var html = list.map(function (a, i) {
      var failed = !(a.row_no > 0);
      if (failed && landedAt[a.kind] != null && i < landedAt[a.kind]) { hidden++; return ''; }
      return '<div class="cx-done' + (failed ? '' : ' ap') + '"' + (failed ? ' style="color:var(--bad)"' : '') + '>' + esc(a.kind === 'REPLACEMENT' ? (failed ? 'Replacement did not land' : 'Replacement is on the order sheet') : (failed ? 'Refund did not land' : 'Refund filed')) + ' — ' + esc(a.tab || '') + (a.row_no ? ' row ' + a.row_no + (a.kind === 'REPLACEMENT' ? ' (pink)' : '') : '') + ' · ' + esc(a.detail || '') + (a.note ? ' · ' + esc(a.note) : '') + ' · ' + esc(cxUk(a.at)) + (a.by ? ' · ' + esc(a.by) : '') + '</div>';
    }).join('');
    return html + (hidden ? '<div class="cx-hint" style="padding:2px 0">' + hidden + ' earlier ' + (hidden === 1 ? 'try' : 'tries') + ' did not land before this one (the sheet tab-name glitch of 14 Dec, fixed).</div>' : '');
  }
  /* the write runs behind the screen (the order workbook is big): wait for its line in the case's actions */
  function cxWaitAction(d, action, kind, sinceN) {
    var t0 = Date.now();
    return new Promise(function (resolve, reject) {
      (function tick() {
        api(action, { case_key: d.case_key, info: true }).then(function (i) {
          var acts = (i.actions || []).filter(function (a) { return a.kind === kind; });
          if (acts.length > sinceN) { resolve(acts[acts.length - 1]); return; }
          if (Date.now() - t0 > 120000) { reject(new Error('still writing after two minutes — press the box again in a moment to see where it landed')); return; }
          setTimeout(tick, 3000);
        }).catch(reject);
      })();
    });
  }
  function cxReplPanel(card, d) {
    var pn = card.querySelector('[data-cx-panel="repl"]');
    api('csCaseReplacement', { case_key: d.case_key, info: true }).then(function (i) {
      var sel = CX_REPL_BY_NATURE[i.nature] != null ? CX_REPL_BY_NATURE[i.nature] : -1;
      var already = (i.actions || []).some(function (a) { return a.kind === 'REPLACEMENT' && a.row_no > 0; });
      pn.innerHTML = '<div style="font-weight:800;margin-bottom:6px">Replacement order — ' + esc(cxName(i.account)) + ' · order ' + esc(i.order_id) + '</div>' +
        '<div class="cx-hint" style="padding:0 0 6px">' + esc(i.title || '') + ' · sold £' + esc(i.sold) + ' · bought qty ' + esc(i.qty) + '. It goes on today’s tab (' + esc((i.day_tabs || [])[0] || '') + ', or yesterday’s while today’s is not made yet) of the ' + esc(cxName(i.account)) + ' order-processing sheet with the image, title, address, earning, variation, supplier links and Delivery Status Pending, painted pink' + (i.ali_link ? '' : ' — <b>no AliExpress link is on file for this item</b>') + '.</div>' +
        /* 18 Dec (owner): the variation the buyer bought, named before the press — it goes in the row's Variation details cell */
        (i.variation ? '<div class="cx-hint" style="padding:0 0 6px" data-cx-rvar>Variation the buyer bought: <b>' + esc(i.variation) + '</b> — it goes in the row’s Variation details cell.</div>'
          : i.variation_src ? '<div class="cx-hint" style="padding:0 0 6px" data-cx-rvar>No variations on this listing — the row’s Variation details cell will say “No variation (single listing)”.</div>'
          : '<div class="cx-hint" style="padding:0 0 6px;color:#f85149" data-cx-rvar>The variation could not be read from eBay just now — check the Variation details cell once the row is on the sheet.</div>') +
        cxDoneLines(i.actions) +
        (already ? '<div class="cx-acts"><button class="cx-btn ghost" data-cx-act="repl-undo" title="Clicked by mistake: the pink row comes off the order sheet">Undo — take it off the order sheet</button><button class="cx-btn" data-cx-act="panel-close">Close</button></div>' : '<div class="cx-row" style="margin-top:6px"><span class="l" style="font-size:12px;color:var(--text-2);margin-right:4px">Why:</span>' + CX_REPL_REASONS.map(function (r, k) { return '<span class="cx-box sm' + (k === sel ? ' on' : '') + '" data-cx-rreason="' + k + '">' + esc(r) + '</span>'; }).join('') + '</div>' +
        '<input type="text" data-cx-rtext placeholder="Or write the reason in your own words" value="">' +
        '<div class="cx-row" style="margin-top:6px"><span style="font-size:12px;color:var(--text-2);margin-right:4px">Quantity:</span>' + cxQtyBoxes('data-cx-rqty', i.qty, i.qty) + '</div>' +
        '<div class="cx-acts"><button class="cx-btn ok" data-cx-act="repl-go">Yes — put it on the order sheet</button><button class="cx-btn" data-cx-act="panel-close">Cancel</button></div>');
      pn.onclick = function (ev) { var t = ev.target.closest('[data-cx-rreason],[data-cx-rqty]'); if (!t) { return; } ev.stopPropagation(); cxPickBox(pn, t.hasAttribute('data-cx-rreason') ? 'data-cx-rreason' : 'data-cx-rqty', t); };
    }).catch(function (e) { pn.innerHTML = '<div class="cx-hand">' + esc(String((e && e.message) || e)) + '</div><div class="cx-acts"><button class="cx-btn" data-cx-act="panel-close">Close</button></div>'; });
  }
  function cxReplGo(card, d) {
    var pn = card.querySelector('[data-cx-panel="repl"]');
    var rb = pn.querySelector('[data-cx-rreason].on'), rt = pn.querySelector('[data-cx-rtext]'), qb = pn.querySelector('[data-cx-rqty].on');
    var reason = (rt && rt.value.trim()) || (rb ? CX_REPL_REASONS[Number(rb.getAttribute('data-cx-rreason'))] : '');
    if (!reason) { toast('Pick a reason, or write one'); return; }
    var qty = qb ? Number(qb.getAttribute('data-cx-rqty')) : 1;
    if (!window.confirm('Put a REPLACEMENT row for this order on today’s order-processing tab of ' + cxName(d.account) + ' (pink)?\n\nReason: ' + reason + '\nQuantity: ' + qty)) { return; }
    cxBusy(card, true);
    var before = pn.querySelectorAll('.cx-done').length;
    pn.insertAdjacentHTML('beforeend', '<div class="cx-hint" data-cx-wait><span class="spinner" style="width:12px;height:12px;display:inline-block;vertical-align:middle"></span> Writing the row on the order sheet…</div>');
    api('csCaseReplacement', { case_key: d.case_key, reason: reason, qty: qty }).then(function () {
      return cxWaitAction(d, 'csCaseReplacement', 'REPLACEMENT', before);
    }).then(function (a) {
      toast(a.row_no > 0 ? 'Replacement row added — ' + a.tab + ' row ' + a.row_no + ' (pink)' : String(a.note || 'did not land'));
      cxBusy(card, false); cxReplPanel(card, d);
    }).catch(function (e) { toast(String((e && e.message) || e)); cxBusy(card, false); var w = pn.querySelector('[data-cx-wait]'); if (w) { w.remove(); } });
  }
  function cxRefundPanel(card, d) {
    var pn = card.querySelector('[data-cx-panel="refund"]');
    api('csCaseRefund', { case_key: d.case_key, info: true }).then(function (i) {
      var already = (i.actions || []).some(function (a) { return a.kind === 'REFUND' && a.row_no > 0; });
      pn.innerHTML = '<div style="font-weight:800;margin-bottom:6px">Refund — ' + esc(cxName(i.account)) + ' · order ' + esc(i.order_id) + '</div>' +
        '<div class="cx-hint" style="padding:0 0 6px">' + esc(i.title || '') + ' · sold £' + esc(i.sold) + ' · bought qty ' + esc(i.qty) + '. It is filed on the Midnight Return Tasks sheet (this month’s tab) and on the ' + esc(cxName(i.account)) + ' tab of the RETURNS & REFUNDS sheet. The refund itself is still given on eBay.</div>' +
        cxDoneLines(i.actions) +
        (already ? '<div class="cx-acts"><button class="cx-btn ghost" data-cx-act="refund-undo" title="Clicked by mistake: the rows come off both sheets">Undo — take it off both sheets</button><button class="cx-btn" data-cx-act="panel-close">Close</button></div>' : '<div class="cx-row" style="margin-top:6px"><span class="cx-box sm on" data-cx-ftype="FULL">Full refund · £' + esc(i.sold) + '</span><span class="cx-box sm" data-cx-ftype="PARTIAL">Partial refund</span></div>' +
        '<div data-cx-famt-wrap style="display:none"><input type="text" data-cx-famt placeholder="Partial amount in £ (for example 4.99)" inputmode="decimal"></div>' +
        (i.qty > 1 ? '<div class="cx-row" style="margin-top:6px"><span style="font-size:12px;color:var(--text-2);margin-right:4px">How many of the ' + esc(i.qty) + ':</span>' + cxQtyBoxes('data-cx-fqty', i.qty, i.qty) + '</div>' : '') +
        '<div class="cx-acts"><button class="cx-btn ok" data-cx-act="refund-go">Yes — file the refund</button><button class="cx-btn" data-cx-act="panel-close">Cancel</button></div>');
      pn.onclick = function (ev) { var t = ev.target.closest('[data-cx-ftype],[data-cx-fqty]'); if (!t) { return; } ev.stopPropagation(); if (t.hasAttribute('data-cx-ftype')) { cxPickBox(pn, 'data-cx-ftype', t); var w = pn.querySelector('[data-cx-famt-wrap]'); if (w) { w.style.display = t.getAttribute('data-cx-ftype') === 'PARTIAL' ? '' : 'none'; if (t.getAttribute('data-cx-ftype') === 'PARTIAL') { var a = pn.querySelector('[data-cx-famt]'); if (a) { a.focus(); } } } } else { cxPickBox(pn, 'data-cx-fqty', t); } };
    }).catch(function (e) { pn.innerHTML = '<div class="cx-hand">' + esc(String((e && e.message) || e)) + '</div><div class="cx-acts"><button class="cx-btn" data-cx-act="panel-close">Close</button></div>'; });
  }
  function cxRefundGo(card, d) {
    var pn = card.querySelector('[data-cx-panel="refund"]');
    var tb = pn.querySelector('[data-cx-ftype].on'), type = tb ? tb.getAttribute('data-cx-ftype') : 'FULL';
    var amtEl = pn.querySelector('[data-cx-famt]'), amount = amtEl ? amtEl.value.replace(/[£,\s]/g, '') : '';
    if (type === 'PARTIAL' && !(Number(amount) > 0)) { toast('Type the partial amount'); if (amtEl) { amtEl.focus(); } return; }
    var qb = pn.querySelector('[data-cx-fqty].on'), qty = qb ? Number(qb.getAttribute('data-cx-fqty')) : 0;
    if (!window.confirm('File a ' + (type === 'FULL' ? 'FULL refund' : 'PARTIAL refund of £' + Number(amount).toFixed(2)) + (qty ? ' for ' + qty : '') + ' on the Midnight Return Tasks sheet and the RETURNS & REFUNDS sheet for ' + cxName(d.account) + '?')) { return; }
    cxBusy(card, true);
    var before = pn.querySelectorAll('.cx-done').length;
    pn.insertAdjacentHTML('beforeend', '<div class="cx-hint" data-cx-wait><span class="spinner" style="width:12px;height:12px;display:inline-block;vertical-align:middle"></span> Filing on the Midnight sheet and the RETURNS & REFUNDS sheet…</div>');
    api('csCaseRefund', { case_key: d.case_key, type: type, amount: amount, qty: qty }).then(function () {
      return cxWaitAction(d, 'csCaseRefund', 'REFUND', before);
    }).then(function (a) {
      toast(a.row_no > 0 ? 'Refund filed — ' + a.note : String(a.note || 'did not land'));
      cxBusy(card, false); cxRefundPanel(card, d);
    }).catch(function (e) { toast(String((e && e.message) || e)); cxBusy(card, false); var w = pn.querySelector('[data-cx-wait]'); if (w) { w.remove(); } });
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
        (cxMgmt() ? ' <span class="cx-box sm" data-cx-pol="' + p.id + '" data-cx-polon="' + (Number(p.active) ? 0 : 1) + '" style="float:right">' + (Number(p.active) ? 'Switch off' : 'Switch on') + '</span>' : '') +
        '<div style="margin-top:4px">' + esc(p.statement || '') + '</div><pre>' + esc(p.template || '') + '</pre></div>';
    }).join('') : '<div class="cx-hint" style="padding:8px 0">No policy yet. Press “Keep as my policy…” on an enquiry: the reply in the box becomes the standing answer for that kind of enquiry, and the responder drafts from it from the next tick on.</div>';
    var pushes = CX_ACCTS.map(function (a) { var m = cxMeta('last_push:' + a); return m ? esc(cxName(a)) + ' ' + esc(cxUk(m.at)) : esc(cxName(a)) + ' not yet'; }).join(' · ');
    /* 9 Dec (owner): the policies show above the charts */
    setHTML('cxPol', '<details open><summary>Your policies · ' + pols.filter(function (p) { return Number(p.active); }).length + ' active</summary><div class="cx-plist">' + ph + '</div></details>');
    setHTML('cxUnd',
      '<details><summary>What I understand so far, and how I respond</summary><div class="cx-und">' + (und ? cxMd(und) : '<p>Not written yet.</p>') + '</div></details>' +
      '<div class="cx-why" style="margin-top:10px">Hand-overs: ' + pushes + '.</div>');
  }

  // ---------- load ----------
  function cxLoad(quiet) {
    var days = Math.max(cxDaysBack(), CX.loadedDays || 0, 7);   /* the seven day boxes always have their counts */
    if (!quiet) { setHTML('cxQueue', '<div class="spinner"></div>'); }
    return api('csShadowBoard', { days: days }).then(function (d) {
      CX.data = d; CX.loadedDays = days; CX.days = days;
      cxPaintTop(); cxPaintFilters(); cxPaintCharts(); cxPaintUnd(); cxPaintPicks();
      if (!quiet) { cxPaintQueue(); }
    }).catch(function (e) {
      setHTML('cxQueue', '<div class="cx-hint">Could not load: ' + esc((e && e.message) || e) + '</div>');
    });
  }
  function cxRepaint() { cxPaintTop(); cxPaintFilters(); cxPaintCharts(); cxPaintPicks(); cxPaintQueue(); }
  function cxScrollQueue() { var q = $('cxQueue'); if (q) { setTimeout(function () { q.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); } }

  // ---------- the effort study: how many replies each kind costs, and why (permanent, owner 5 Dec) ----------
  /* The responder hands over one compact row per buyer conversation of the last 60 days (account, kind, UK day of
     the first message, buyer messages, our replies, status, closed, first reply after h, hours to close, reasons).
     Everything below is cut on the page itself: window, account, kind. Rebuilt on every 15-minute tick. */
  var CXE = { study: null, rows: [], kind: null, cause: null, acct: 'ALL', win: '7', from: '', to: '', ex: null, loading: false, updated: '', err: '' };
  var CXE_WINS = [['1', 'Today'], ['2', '2 days'], ['3', '3 days'], ['4', '4 days'], ['5', '5 days'], ['6', '6 days'], ['7', '7 days'], ['14', '2 weeks'], ['21', '3 weeks'], ['28', '4 weeks'], ['month', 'This month'], ['pastmonth', 'Last month'], ['custom', 'Custom']];
  var CXE_COL = { us: '#e9a93c', buyer: '#5b9cf6', one: '#2fb170', two: '#e9a93c', three: '#f0783c', four: '#e5533d', none: '#8a93a0', open: '#e5533d', wob: '#5b9cf6', more: '#f0783c' };
  /* a kind's name on one or two short lines for the axis (no ECharts wrapping: it misplaces rich fragments) */
  function cxeWrap(v) {
    if (v.length <= 11) { return v; }
    var w = v.split(' '), a = '', b = '';
    w.forEach(function (x) { if (a.length + x.length <= 11 && !b) { a = (a ? a + ' ' : '') + x; } else { b = (b ? b + ' ' : '') + x; } });
    return b ? a + '\n' + b : a;
  }
  function cxeTone(v) { return v <= 1.5 ? CX_HEX.sent : v <= 2.5 ? CX_HEX.hand : CX_HEX.needs; }
  function cxeName(a) { return a === 'ALL' ? 'All accounts' : cxName(a); }
  function cxeKind(k) { return (CXE.study && CXE.study.kinds || []).filter(function (x) { return x.key === k; })[0] || null; }
  function cxeKindName(k) { var S = CXE.study; if (S && S.kind_names && S.kind_names[k]) { return S.kind_names[k]; } var kk = cxeKind(k); return kk ? kk.name : cxNatName(k); }
  function cxeKindShort(k) { return cxeKindName(k).split(' /')[0].replace('Says delivered, not received', 'Says delivered').replace('Damaged in transit', 'Damaged'); }
  function cxeCause(k) { return CXE.study && CXE.study.causes ? CXE.study.causes[k] : null; }
  function cxeToday() { try { return new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' }); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function cxeShift(day, n) { var d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function cxeRange() {
    var t = cxeToday(), w = CXE.win;
    if (w === 'month') { return [t.slice(0, 8) + '01', t]; }
    if (w === 'pastmonth') { var f = new Date(t.slice(0, 8) + '01T00:00:00Z'); f.setUTCMonth(f.getUTCMonth() - 1); return [f.toISOString().slice(0, 10), cxeShift(t.slice(0, 8) + '01', -1)]; }
    if (w === 'custom') { var a = CXE.from || cxeShift(t, -6), b = CXE.to || t; return a <= b ? [a, b] : [b, a]; }
    var n = Number(w) || 7; return [cxeShift(t, -(n - 1)), t];
  }
  function cxeDayLbl(d) { try { return new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }); } catch (e) { return d; } }
  function cxeRangeWords() { var r = cxeRange(), w = CXE_WINS.filter(function (x) { return x[0] === CXE.win; })[0]; return (w ? w[1] : 'window') + ' · ' + (r[0] === r[1] ? cxeDayLbl(r[0]) : cxeDayLbl(r[0]) + ' – ' + cxeDayLbl(r[1])); }
  /* the rows inside the window and the account (and the kind, when asked) */
  function cxeCut(o) {
    o = o || {}; var rg = cxeRange(), a = o.acct !== undefined ? o.acct : CXE.acct, k = o.kind !== undefined ? o.kind : null;
    return CXE.rows.filter(function (r) { return r[2] >= rg[0] && r[2] <= rg[1] && (a === 'ALL' || r[0] === a) && (!k || r[1] === k); });
  }
  function cxeSum(lst) {
    var s = { threads: lst.length, closed: 0, open: 0, fresh: 0, wob: 0, replies: 0, buyer: 0, one: 0, two: 0, three: 0, zero: 0, extra: 0, dist: [0, 0, 0, 0, 0, 0], causes: {} };
    var cOuts = [], outs = [], hrs = [], gaps = [];
    lst.forEach(function (r) {
      outs.push(r[4]); s.replies += r[4]; s.buyer += r[3]; s.extra += Math.max(0, r[4] - 1);
      if (r[5] === 0) { s.open++; } else if (r[5] === 1) { s.fresh++; } else if (r[5] === 4) { s.wob++; }
      if (r[6]) { s.closed++; if (r[4] > 0) { cOuts.push(r[4]); } if (r[8] != null) { hrs.push(r[8]); } if (r[4] === 1) { s.one++; } else if (r[4] === 2) { s.two++; } else if (r[4] >= 3) { s.three++; } else { s.zero++; } }
      if (r[7] != null && r[7] >= 0) { gaps.push(r[7]); }
      s.dist[Math.min(r[4], 5)]++;
      if (r[9]) { r[9].split(',').forEach(function (c) { if (c) { s.causes[c] = (s.causes[c] || 0) + 1; } }); }
    });
    var mean = function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; };
    s.avg = Math.round(mean(cOuts.length ? cOuts : outs) * 100) / 100; s.avgAll = Math.round(mean(outs) * 100) / 100;
    s.buyerAvg = lst.length ? Math.round(s.buyer / lst.length * 100) / 100 : 0;
    s.max = outs.length ? Math.max.apply(null, outs) : 0; s.medOut = cxMedian(cOuts) || 0;
    s.onePct = s.closed ? Math.round(s.one / s.closed * 100) : 0; s.threePct = s.closed ? Math.round(s.three / s.closed * 100) : 0; s.notOnePct = s.closed ? 100 - s.onePct : 0;
    s.medHours = hrs.length ? cxMedian(hrs) : null; s.medGap = gaps.length ? cxMedian(gaps) : null;
    s.unans = s.open + s.fresh;
    return s;
  }
  function cxeSide(title, items, note) {
    return '<div class="cx-effside"><h4>' + title + '</h4>' + items.map(function (it) { return '<div class="i"><i style="background:' + it[0] + '"></i><div><b>' + it[1] + '</b><span>' + it[2] + '</span></div></div>'; }).join('') + (note ? '<p>' + note + '</p>' : '') + '</div>';
  }
  function cxeLoad(quiet) {
    if (!quiet && !CXE.study) { setHTML('cxEffort', '<div class="spinner"></div>'); }
    return api('csShadowEffort', {}).then(function (d) {
      CXE.study = d && d.study; CXE.updated = d && d.updated_at; CXE.rows = (CXE.study && CXE.study.rows) || []; CXE.err = '';
      cxePaint();
    }).catch(function (e) { CXE.err = String((e && e.message) || e); if (!CXE.study) { setHTML('cxEffort', '<div class="cx-hint">Could not load the study: ' + esc(CXE.err) + '</div>'); } });
  }
  function cxePaint() {
    var S = CXE.study, box = $('cxEffort'); if (!S || !box) { return; }
    if (!S.rows) { box.innerHTML = '<div class="cx-hint">The responder has not handed over the per-conversation rows yet — the next 15-minute tick brings them.</div>'; return; }
    var cut = cxeCut(), where = cxeSum(cut), rg = cxeRange();
    box.innerHTML =
      '<div class="cx-eff"><h2>Replies per enquiry · what each kind costs us, and why</h2>' +
      '<p class="lead">Every buyer conversation whose first message arrived in the window, on ' + (CXE.acct === 'ALL' ? 'all six accounts' : esc(cxeName(CXE.acct))) + ', read the way the responder reads it. <b>Replies per conversation</b> is how many messages we sent before the conversation ended. One reply is the target; every reply after the first is a cost — our time, a buyer kept waiting, the risk of a case. Press a kind, an account or a reason anywhere below and everything follows it; press again to release.</p>' +
      '<div class="cx-lbl" style="margin-top:0">Window<span class="r">by the day the buyer first wrote · UK calendar · ' + esc(cxeRangeWords()) + '</span></div><div class="cx-effwin" id="cxeWins"></div>' +
      '<div class="cx-lbl">Account</div><div class="cx-row" id="cxeAccts" style="margin-bottom:12px"></div>' +
      '<div class="cx-effk" id="cxeKpis" style="margin-top:12px"></div>' +
      cxFoldBar([['stage', 'Enquiries by kind', 'every kind, split by where it stands now'], ['kinds', 'Replies per kind', 'replies per conversation, buyer messages, closed in one reply'], ['vol', 'Replies per conversation', 'how many replies each conversation took'], ['accts', 'Account by account', 'replies per conversation on each account'], ['causes', 'Why more than one reply', 'the reasons conversations go past one reply']]) +
      '<div class="cx-effwrap' + cxFoldAt('stage') + '"><div class="cx-cbox"><div class="ct" id="cxeStageTitle">Enquiries by kind · where they stand · press a bar to follow that kind</div><div class="ch" id="cxeChStage" style="height:330px"></div></div><div id="cxeStageSide"></div></div>' +
      '<div class="cx-effwrap' + cxFoldAt('kinds') + '"><div class="cx-cbox"><div class="ct">Replies per conversation, by kind · press a bar</div><div class="ch tall" id="cxeChKinds" style="height:340px"></div></div><div id="cxeKindsSide"></div></div>' +
      '<div class="cx-effwrap' + cxFoldAt('vol') + '"><div class="cx-cbox"><div class="ct">How many replies each conversation took · press a bar</div><div class="ch" id="cxeChVol" style="height:300px"></div></div><div id="cxeVolSide"></div></div>' +
      '<div id="cxeKindCard"></div>' +
      '<div class="cx-effwrap' + cxFoldAt('accts') + '"><div class="cx-cbox"><div class="ct" id="cxeAcctTitle">Account by account · press an account</div><div class="ch" id="cxeChAccts" style="height:320px"></div></div><div id="cxeAcctSide"></div></div>' +
      '<div class="cx-effwrap' + cxFoldAt('causes') + '"><div class="cx-cbox"><div class="ct" id="cxeCauseTitle">Why they take more than one reply · press a reason</div><div class="ch" id="cxeChCauses" style="height:320px"></div></div><div id="cxeCauseSide"></div></div>' +
      '<div id="cxeCauseCard"></div>' +
      '<div id="cxeActions"></div>' +
      '<div id="cxeExamples"></div></div>';
    /* window boxes */
    var wh = '';
    CXE_WINS.forEach(function (w) { wh += cxBox(CXE.win === w[0], w[1], null, 'data-cxe-win="' + w[0] + '"', true); });
    if (CXE.win === 'custom') { wh += '<input type="date" id="cxeFrom" value="' + esc(rg[0]) + '" max="' + cxeToday() + '"> <span style="color:var(--text-3);font-size:11px">to</span> <input type="date" id="cxeTo" value="' + esc(rg[1]) + '" max="' + cxeToday() + '">'; }
    wh += '<span class="cx-step">rows cover ' + esc(S.rows_days || 60) + ' days · built ' + esc(cxUk(S.built_at)) + ' UK · rebuilt every 15 minutes</span>';
    setHTML('cxeWins', wh);
    /* account boxes, with the conversations in this window */
    var ah = cxBox(CXE.acct === 'ALL', 'All accounts', cxeCut({ acct: 'ALL' }).length, 'data-cxe-acct="ALL"', true);
    CX_ACCTS.forEach(function (a) { ah += cxBox(CXE.acct === a, cxName(a), cxeCut({ acct: a }).length, 'data-cxe-acct="' + a + '"', true); });
    if (CXE.kind) { ah += '<span class="cx-box sm on" data-cxe-kind="' + esc(CXE.kind) + '">' + esc(cxeKindName(CXE.kind)) + ' ✕</span>'; }
    setHTML('cxeAccts', ah);
    /* the numbers */
    var kp = function (l, v, s2, tone) { return '<div class="k"' + (tone ? ' style="--tone:' + tone + '"' : '') + '><div class="l">' + l + '</div><div class="v">' + v + '</div><div class="s">' + s2 + '</div></div>'; };
    var kcut = CXE.kind ? cxeSum(cxeCut({ kind: CXE.kind })) : where;
    setHTML('cxeKpis',
      kp('Conversations', kcut.threads, kcut.closed + ' ended · <b style="color:var(--bad)">' + kcut.unans + ' unanswered</b>' + (kcut.wob ? ' · ' + kcut.wob + ' with the buyer' : '') + (CXE.kind ? ' · ' + esc(cxeKindShort(CXE.kind)) : '')) +
      kp('Replies per conversation', kcut.avg.toFixed(2), (kcut.closed ? 'average over the ' + kcut.closed + ' ended ones · median ' + kcut.medOut : 'average over all of them — none has ended yet') + ' · longest ' + kcut.max, cxeTone(kcut.avg)) +
      kp('Closed in one reply', kcut.onePct + '%', kcut.one + ' of ' + kcut.closed + ' ended conversations', kcut.onePct >= 60 ? CX_HEX.sent : kcut.onePct >= 40 ? CX_HEX.hand : CX_HEX.needs) +
      kp('Not closed in one', kcut.notOnePct + '%', kcut.two + ' took two · ' + kcut.three + ' took three or more', kcut.notOnePct <= 40 ? CX_HEX.sent : kcut.notOnePct <= 60 ? CX_HEX.hand : CX_HEX.needs) +
      kp('Replies after the first', kcut.extra, (kcut.replies ? Math.round(kcut.extra / kcut.replies * 100) : 0) + '% of all ' + kcut.replies + ' replies sent — the cost', CX_HEX.needs) +
      kp('Hours to close', kcut.medHours == null ? '–' : kcut.medHours, 'median, first message to last reply · first reply after ' + (kcut.medGap == null ? '–' : kcut.medGap) + ' h'));
    cxeChartStage(cut);
    cxeChartKinds(cut);
    cxeChartVolume(cut);
    cxePaintKindCard();
    cxeChartAccts();
    cxeChartCauses();
    cxePaintCauseCard();
    cxePaintActions();
    cxePaintExamples();
  }
  /* the kinds in this cut, biggest first; rows with their summaries */
  function cxeKindRows(cut, minN) {
    var by = {}; cut.forEach(function (r) { (by[r[1]] = by[r[1]] || []).push(r); });
    return Object.keys(by).map(function (k) { var sm = cxeSum(by[k]); sm.key = k; sm.name = cxeKindName(k); return sm; }).filter(function (x) { return x.threads >= (minN || 1); });
  }
  function cxeAxisX(rows) {
    return { type: 'category', data: rows.map(function (r) { return cxeKindShort(r.key); }), axisLabel: { color: function (v, i) { return rows[i].key === CXE.kind ? '#e9a93c' : '#aab2bd'; }, fontSize: 10, fontWeight: 700, interval: 0, lineHeight: 13, formatter: function (v, i) { return cxeWrap(v) + '\n{n|' + rows[i].threads + ' conv.}'; }, rich: { n: { color: '#66707c', fontSize: 9.5, fontWeight: 700, lineHeight: 14 } } }, axisTick: { show: false }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.15)' } } };
  }
  function cxeTip() { return { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: CX_TIP.backgroundColor, borderColor: CX_TIP.borderColor, textStyle: CX_TIP.textStyle }; }
  function cxeKindClick(rows) { return function (p) { if (p.componentType !== 'series') { return; } var r = rows[p.dataIndex]; if (!r) { return; } CXE.kind = CXE.kind === r.key ? null : r.key; CXE.cause = null; CXE.ex = null; cxePaint(); }; }
  /* A. the By-kind chart: horizontal, every kind, split by where the conversation stands now */
  function cxeChartStage(cut) {
    var rows = cxeKindRows(cut).sort(function (a, b) { return a.threads - b.threads; });
    var segs = [['unans', 'Unanswered', CXE_COL.open, function (r) { return r.unans; }], ['wob', 'Answered, not ended', CXE_COL.wob, function (r) { return r.threads - r.unans - r.closed; }], ['one', 'Ended in one reply', CXE_COL.one, function (r) { return r.one; }], ['more', 'Ended after 2+ replies', CXE_COL.more, function (r) { return r.two + r.three; }], ['zero', 'Ended without a reply', CXE_COL.none, function (r) { return r.zero; }]];
    setHTML('cxeStageSide', cxeSide('What the colours mean', segs.map(function (sg) { return [sg[2], sg[1], sg[0] === 'unans' ? 'the buyer wrote last and nobody has replied yet — these need us now' : sg[0] === 'wob' ? 'we replied last, less than 48 hours ago; the buyer may still come back' : sg[0] === 'one' ? 'our single reply ended it — the target' : sg[0] === 'more' ? 'it took two or more replies from us to end it — the cost' : 'the buyer closed it, or it went quiet, before we replied']; }),
      '<b>' + where_n(cut) + ' conversations</b> in the window; the number at the end of each bar is that kind’s total. These counts move every 15 minutes: an answered enquiry leaves <i>Unanswered</i> on the next tick.'));
    if (!rows.length) { setHTML('cxeChStage', '<div class="empty">No conversations in this window' + (CXE.acct !== 'ALL' ? ' for ' + esc(cxeName(CXE.acct)) : '') + '.</div>'); return; }
    cxChart('cxeChStage', {
      backgroundColor: 'transparent', animation: false,
      tooltip: Object.assign(cxeTip(), { formatter: function (ps) { var r = rows[ps[0].dataIndex]; if (!r) { return ''; } return '<b>' + esc(r.name) + '</b> · ' + r.threads + ' conversations<br>' + segs.map(function (sg) { var v = sg[3](r); return v ? '<span style="color:' + sg[2] + '">■</span> ' + v + ' ' + sg[1].toLowerCase() : ''; }).filter(Boolean).join('<br>') + '<br><i>press to follow this kind</i>'; } }),
      grid: { left: 6, right: 40, top: 6, bottom: 6, containLabel: true },
      xAxis: { type: 'value', minInterval: 1, axisLabel: CX_AX, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } } },
      yAxis: { type: 'category', data: rows.map(function (r) { return cxeKindShort(r.key); }), axisLabel: { color: function (v, i) { return rows[i].key === CXE.kind ? '#e9a93c' : '#aab2bd'; }, fontSize: 10.5, fontWeight: 700 }, axisTick: { show: false }, axisLine: { show: false } },
      series: segs.map(function (sg, i) { return { name: sg[1], type: 'bar', stack: 'k', data: rows.map(function (r) { return sg[3](r) || 0; }), itemStyle: { color: sg[2], borderRadius: i === segs.length - 1 ? [0, 3, 3, 0] : 0 }, barMaxWidth: 20, label: { show: sg[0] === 'unans' || sg[0] === 'one' || sg[0] === 'more', position: 'inside', color: '#fff', fontSize: 9, fontWeight: 800, formatter: function (p) { return p.value || ''; } } }; })
        .concat([{ name: 'Total', type: 'bar', stack: 'k', data: rows.map(function () { return 0; }), label: { show: true, position: 'right', color: '#c9cfd8', fontSize: 10.5, fontWeight: 800, formatter: function (p) { return rows[p.dataIndex].threads; } }, itemStyle: { color: 'transparent' }, tooltip: { show: false } }])
    }, cxeKindClick(rows));
  }
  function where_n(cut) { return cut.length; }
  /* B. replies per conversation by kind: three plain bars, explained at the side */
  function cxeChartKinds(cut) {
    var rows = cxeKindRows(cut, 2).sort(function (a, b) { return b.avg - a.avg; });
    setHTML('cxeKindsSide', cxeSide('The three bars', [
      [CXE_COL.us, 'Replies from us', 'the average number of messages we sent per conversation of that kind, counted over the conversations that have ended. <b>2.50</b> means two and a half replies for every enquiry of that kind. 1.00 is the target.'],
      [CXE_COL.buyer, 'Messages from the buyer', 'the average number of messages the buyer sent in the same conversations. When this is high too, the buyer kept coming back.'],
      [CXE_COL.one, 'Closed in one reply', 'the share of ended conversations that needed exactly one reply from us — read on the right-hand % scale. Higher is better.']],
      'The number under each kind is how many conversations it has in the window. Kinds with a single conversation are left out here.'));
    if (!rows.length) { setHTML('cxeChKinds', '<div class="empty">Not enough conversations in this window.</div>'); return; }
    cxChart('cxeChKinds', {
      backgroundColor: 'transparent', animation: false,
      tooltip: Object.assign(cxeTip(), { formatter: function (ps) { var r = rows[ps[0].dataIndex]; if (!r) { return ''; } return '<b>' + esc(r.name) + '</b> · ' + r.threads + ' conversations, ' + r.closed + ' ended<br><span style="color:' + CXE_COL.us + '">■</span> ' + r.avg.toFixed(2) + ' replies from us per ended conversation<br><span style="color:' + CXE_COL.buyer + '">■</span> ' + r.buyerAvg.toFixed(2) + ' messages from the buyer<br><span style="color:' + CXE_COL.one + '">■</span> ' + r.onePct + '% closed in one reply · ' + r.notOnePct + '% needed more' + (r.medHours != null ? '<br>median ' + r.medHours + ' h to close' : '') + (r.unans ? '<br><span style="color:#e5533d">' + r.unans + ' unanswered right now</span>' : '') + '<br><i>press to follow this kind</i>'; } }),
      grid: { left: 36, right: 44, top: 18, bottom: 56 },
      xAxis: cxeAxisX(rows),
      yAxis: [
        { type: 'value', min: 0, name: 'messages', nameTextStyle: { color: '#66707c', fontSize: 9.5 }, axisLabel: { color: CX_AX.color, fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } }, max: function (v) { return Math.ceil(v.max * 1.25 * 2) / 2 || 1; } },
        { type: 'value', min: 0, max: 100, interval: 25, name: 'closed in one', nameTextStyle: { color: '#2fb170', fontSize: 9.5 }, axisLabel: { color: '#2fb170', fontSize: 10, formatter: '{value}%' }, splitLine: { show: false } }
      ],
      series: [
        { name: 'Replies from us', type: 'bar', barGap: '12%', barCategoryGap: '34%', data: rows.map(function (r) { return r.avg; }), itemStyle: { color: CXE_COL.us, borderRadius: [3, 3, 0, 0] }, barMaxWidth: 30, label: { show: true, position: 'top', color: '#f1c54a', fontSize: 10.5, fontWeight: 900, formatter: function (p) { return p.value.toFixed(2); } } },
        { name: 'Messages from the buyer', type: 'bar', data: rows.map(function (r) { return r.buyerAvg; }), itemStyle: { color: CXE_COL.buyer, borderRadius: [3, 3, 0, 0] }, barMaxWidth: 30, label: { show: true, position: 'top', color: '#8fb6f5', fontSize: 10, fontWeight: 800, formatter: function (p) { return p.value.toFixed(2); } } },
        { name: 'Closed in one reply', type: 'bar', yAxisIndex: 1, data: rows.map(function (r) { return r.onePct; }), itemStyle: { color: CXE_COL.one, borderRadius: [3, 3, 0, 0] }, barMaxWidth: 30, label: { show: true, position: 'top', color: '#5fd99a', fontSize: 10, fontWeight: 800, formatter: function (p) { return p.value + '%'; } } },
        { name: 'Target: one reply', type: 'line', data: rows.map(function () { return 1; }), symbol: 'none', lineStyle: { width: 1, color: 'rgba(47,177,112,.6)', type: 'dashed' }, tooltip: { show: false }, z: 2 }
      ]
    }, cxeKindClick(rows));
  }
  /* C. how many replies each conversation took: counts stacked per kind */
  function cxeChartVolume(cut) {
    var rows = cxeKindRows(cut, 2).sort(function (a, b) { return b.avg - a.avg; });
    var segs = [['1', 'One reply', CXE_COL.one, function (r) { return r.dist[1]; }], ['2', 'Two replies', CXE_COL.two, function (r) { return r.dist[2]; }], ['3', 'Three replies', CXE_COL.three, function (r) { return r.dist[3]; }], ['4', 'Four or more', CXE_COL.four, function (r) { return r.dist[4] + r.dist[5]; }], ['0', 'No reply yet', CXE_COL.none, function (r) { return r.dist[0]; }]];
    var tot = cxeSum(cut);
    setHTML('cxeVolSide', cxeSide('Conversations by replies we sent', segs.map(function (sg) { return [sg[2], sg[1], sg[0] === '1' ? 'closed or carried with a single message from us' : sg[0] === '2' ? 'we had to write twice' : sg[0] === '3' ? 'three messages from us' : sg[0] === '4' ? 'four or more — the conversations that eat the day' : 'the buyer has not been answered, or closed it first']; }),
      'In this window: <b>' + tot.dist[1] + '</b> conversations took one reply, <b>' + tot.dist[2] + '</b> took two, <b>' + tot.dist[3] + '</b> took three, <b>' + (tot.dist[4] + tot.dist[5]) + '</b> took four or more, <b>' + tot.dist[0] + '</b> have none yet. Every conversation counts here, ended or not.'));
    if (!rows.length) { setHTML('cxeChVol', '<div class="empty">Not enough conversations in this window.</div>'); return; }
    cxChart('cxeChVol', {
      backgroundColor: 'transparent', animation: false,
      tooltip: Object.assign(cxeTip(), { formatter: function (ps) { var r = rows[ps[0].dataIndex]; if (!r) { return ''; } return '<b>' + esc(r.name) + '</b> · ' + r.threads + ' conversations<br>' + segs.map(function (sg) { var v = sg[3](r); return v ? '<span style="color:' + sg[2] + '">■</span> ' + v + ' took ' + sg[1].toLowerCase() + ' (' + Math.round(v / r.threads * 100) + '%)' : ''; }).filter(Boolean).join('<br>') + '<br><i>press to follow this kind</i>'; } }),
      grid: { left: 36, right: 20, top: 14, bottom: 56 },
      xAxis: cxeAxisX(rows),
      yAxis: { type: 'value', minInterval: 1, axisLabel: { color: CX_AX.color, fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } } },
      series: segs.map(function (sg, i) { return { name: sg[1], type: 'bar', stack: 'v', data: rows.map(function (r) { return sg[3](r) || 0; }), itemStyle: { color: sg[2], borderRadius: i === segs.length - 1 ? [3, 3, 0, 0] : 0 }, barMaxWidth: 40, label: { show: true, position: 'inside', color: '#fff', fontSize: 9.5, fontWeight: 800, formatter: function (p) { return p.value >= 2 ? p.value : ''; } } }; })
    }, cxeKindClick(rows));
  }
  function cxePaintKindCard() {
    var k = CXE.kind, box = $('cxeKindCard'); if (!box) { return; }
    if (!k) { box.innerHTML = ''; return; }
    var meta = cxeKind(k), w = cxeSum(cxeCut({ kind: k }));
    var dist = w.dist, mx = 1; dist.forEach(function (v) { mx = Math.max(mx, v); });
    var dh = '<div class="cx-dist">' + dist.map(function (v, n) { return '<div class="b' + (n === 1 ? ' one' : n >= 3 ? ' hot' : '') + '" title="' + v + ' conversations with ' + (n === 5 ? '5 or more' : n) + ' replies"><span>' + (v || '') + '</span><i style="height:' + Math.max(2, v / mx * 30) + 'px"></i><span>' + (n === 5 ? '5+' : n) + '</span></div>'; }).join('') + '</div>';
    var causes = Object.keys(w.causes).sort(function (a, b) { return w.causes[b] - w.causes[a]; }).map(function (c) { var m = cxeCause(c); return m ? '<span class="cx-chip' + (CXE.cause === c ? ' on' : '') + '" data-cxe-cause="' + c + '">' + esc(m.title) + '<b>' + w.causes[c] + '</b></span>' : ''; }).join('');
    box.innerHTML = '<div class="cx-cause"><h3>' + esc(cxeKindName(k)) + ' · ' + esc(cxeRangeWords()) + '</h3><div class="n"><b>' + w.threads + '</b> conversations · <b>' + w.avg.toFixed(2) + '</b> replies each · <b>' + w.onePct + '%</b> closed in one · <b>' + w.notOnePct + '%</b> needed more' + (w.medHours != null ? ' · median <b>' + w.medHours + ' h</b> to close' : '') + (w.unans ? ' · <b style="color:var(--bad)">' + w.unans + ' unanswered</b>' : '') + '</div>' +
      '<div class="four"><div class="f"><h4>How many replies they took</h4>' + dh + '<div style="font-size:11px;color:var(--text-3);margin-top:4px">green = one reply · red = three or more</div></div>' +
      '<div class="f"><h4>Why this kind runs long</h4>' + (causes ? '<div class="cx-chips" style="margin-top:2px">' + causes + '</div>' : '<div>No pattern found in these conversations.</div>') + '<div style="font-size:11px;color:var(--text-3);margin-top:8px">press a reason for the explanation and the conversations</div></div>' +
      (meta && meta.mine ? '<div class="f mine"><h4>How I answer this kind in one reply · ' + esc(meta.mine.action || '') + (meta.mine.why ? ' · ' + esc(meta.mine.why) : '') + '</h4><pre>' + esc(meta.mine.text) + '</pre></div>' : '') + '</div></div>';
  }
  /* D. account by account: closed in one vs not, and the replies per conversation */
  function cxeChartAccts() {
    var rows = CX_ACCTS.map(function (a) { var w = cxeSum(cxeCut({ acct: a, kind: CXE.kind })); if (!w.threads) { return null; } w.acct = a; w.name = cxShort(a); return w; }).filter(Boolean);
    setHTML('cxeAcctTitle', (CXE.kind ? esc(cxeKindName(CXE.kind)) + ' · ' : '') + 'account by account · press an account');
    setHTML('cxeAcctSide', cxeSide('The three bars, per account', [
      [CXE_COL.one, 'Closed in one reply', 'share of that account’s ended conversations that needed one reply — right-hand % scale'],
      [CXE_COL.four, 'Not closed in one', 'the rest: ended conversations that took two or more replies. The two green and red bars add up to 100%.'],
      [CXE_COL.us, 'Replies per conversation', 'the account’s average replies per ended conversation — left-hand scale']],
      'Under each account: its conversations in the window and how many are unanswered right now.'));
    if (!rows.length) { setHTML('cxeChAccts', '<div class="empty">Nothing here.</div>'); return; }
    cxChart('cxeChAccts', {
      backgroundColor: 'transparent', animation: false,
      tooltip: Object.assign(cxeTip(), { formatter: function (ps) { var r = rows[ps[0].dataIndex]; if (!r) { return ''; } return '<b>' + esc(cxName(r.acct)) + '</b> · ' + r.threads + ' conversations, ' + r.closed + ' ended<br><span style="color:' + CXE_COL.one + '">■</span> ' + r.onePct + '% closed in one (' + r.one + ')<br><span style="color:' + CXE_COL.four + '">■</span> ' + r.notOnePct + '% not closed in one (' + (r.two + r.three + r.zero) + ')<br><span style="color:' + CXE_COL.us + '">■</span> ' + r.avg.toFixed(2) + ' replies per conversation' + (r.medGap != null ? '<br>first reply after ' + r.medGap + ' h (median)' : '') + (r.unans ? '<br><span style="color:#e5533d">' + r.unans + ' unanswered</span>' : '') + '<br><i>press to follow this account</i>'; } }),
      grid: { left: 36, right: 44, top: 18, bottom: 58 },
      xAxis: { type: 'category', data: rows.map(function (r) { return r.name; }), axisLabel: { color: function (v, i) { return rows[i].acct === CXE.acct ? '#e9a93c' : '#aab2bd'; }, fontSize: 10.5, fontWeight: 700, interval: 0, formatter: function (v, i) { return v + '\n{n|' + rows[i].threads + ' conv.}' + (rows[i].unans ? '\n{w|' + rows[i].unans + ' unanswered}' : ''); }, rich: { n: { color: '#66707c', fontSize: 9.5, fontWeight: 700, lineHeight: 13 }, w: { color: '#e5533d', fontSize: 9.5, fontWeight: 800, lineHeight: 13 } } }, axisTick: { show: false }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.15)' } } },
      yAxis: [
        { type: 'value', min: 0, name: 'replies', nameTextStyle: { color: '#66707c', fontSize: 9.5 }, axisLabel: { color: CX_AX.color, fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } }, max: function (v) { return Math.ceil(v.max * 1.25 * 2) / 2 || 1; } },
        { type: 'value', min: 0, max: 100, interval: 25, name: '% of ended', nameTextStyle: { color: '#66707c', fontSize: 9.5 }, axisLabel: { color: '#9aa4b1', fontSize: 10, formatter: '{value}%' }, splitLine: { show: false } }
      ],
      series: [
        { name: 'Closed in one reply', type: 'bar', yAxisIndex: 1, barGap: '12%', barCategoryGap: '34%', data: rows.map(function (r) { return r.onePct; }), itemStyle: { color: CXE_COL.one, borderRadius: [3, 3, 0, 0] }, barMaxWidth: 30, label: { show: true, position: 'top', color: '#5fd99a', fontSize: 10.5, fontWeight: 900, formatter: function (p) { return p.value + '%'; } } },
        { name: 'Not closed in one', type: 'bar', yAxisIndex: 1, data: rows.map(function (r) { return r.notOnePct; }), itemStyle: { color: CXE_COL.four, borderRadius: [3, 3, 0, 0] }, barMaxWidth: 30, label: { show: true, position: 'top', color: '#f08a7a', fontSize: 10.5, fontWeight: 900, formatter: function (p) { return p.value + '%'; } } },
        { name: 'Replies per conversation', type: 'bar', data: rows.map(function (r) { return r.avg; }), itemStyle: { color: CXE_COL.us, borderRadius: [3, 3, 0, 0] }, barMaxWidth: 30, label: { show: true, position: 'top', color: '#f1c54a', fontSize: 10, fontWeight: 800, formatter: function (p) { return p.value.toFixed(2); } } }
      ]
    }, function (p) { if (p.componentType !== 'series') { return; } var r = rows[p.dataIndex]; if (!r) { return; } CXE.acct = CXE.acct === r.acct ? 'ALL' : r.acct; CXE.ex = null; cxePaint(); });
  }
  /* E. the reasons, counted inside the cut */
  function cxeCauseRows() {
    var S = CXE.study, w = cxeSum(cxeCut({ kind: CXE.kind })), rows = [];
    Object.keys(S.causes).forEach(function (c) { var n = w.causes[c] || 0; if (n) { rows.push({ key: c, title: S.causes[c].title, n: n }); } });
    return rows.sort(function (a, b) { return a.n - b.n; });
  }
  function cxeChartCauses() {
    var rows = cxeCauseRows(), k = CXE.kind;
    setHTML('cxeCauseTitle', 'Why ' + (k ? esc(cxeKindName(k).toLowerCase()) : 'conversations') + ' take more than one reply · press a reason');
    setHTML('cxeCauseSide', cxeSide('How to read it', [[CXE_COL.buyer, 'Conversations affected', 'how many conversations in the window show that pattern in our replies or the buyer’s follow-ups. One conversation can show several.'], [CXE_COL.open, 'Unanswered', 'the buyer is waiting for a reply right now — the one reason that is pure cost']],
      'Press a reason: what it looks like, why it costs replies, how to close it in one, and the conversations behind it.'));
    if (!rows.length) { setHTML('cxeChCauses', '<div class="empty">No pattern found here.</div>'); return; }
    cxChart('cxeChCauses', {
      backgroundColor: 'transparent', animation: false,
      tooltip: Object.assign(cxeTip(), { formatter: function (ps) { var r = rows[ps[0].dataIndex]; if (!r) { return ''; } return '<b>' + esc(r.title) + '</b><br>' + r.n + ' conversations' + (k ? ' of this kind' : '') + ' in the window<br><i>press for the explanation and the conversations</i>'; } }),
      grid: { left: 6, right: 40, top: 6, bottom: 6, containLabel: true },
      xAxis: { type: 'value', minInterval: 1, axisLabel: CX_AX, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } } },
      yAxis: { type: 'category', data: rows.map(function (r) { return r.title; }), axisLabel: { color: function (v, i) { return rows[i].key === CXE.cause ? '#e9a93c' : '#aab2bd'; }, fontSize: 10.5, fontWeight: 700, width: 190, overflow: 'truncate' }, axisTick: { show: false }, axisLine: { show: false } },
      series: [{ type: 'bar', data: rows.map(function (r) { return { value: r.n, itemStyle: { color: r.key === CXE.cause ? '#e9a93c' : r.key === 'unanswered' ? CX_HEX.needs : '#5b9cf6', borderRadius: [0, 3, 3, 0] } }; }), barMaxWidth: 18, label: { show: true, position: 'right', color: '#c9cfd8', fontSize: 10.5, fontWeight: 800 } }]
    }, function (p) { if (p.componentType !== 'series') { return; } var r = rows[p.dataIndex]; if (!r) { return; } CXE.cause = CXE.cause === r.key ? null : r.key; CXE.ex = null; cxePaint(); });
  }
  function cxePaintCauseCard() {
    var box = $('cxeCauseCard'); if (!box) { return; }
    var m = CXE.cause ? cxeCause(CXE.cause) : null;
    if (!m) { box.innerHTML = ''; return; }
    var hit = cxeCut({ kind: CXE.kind }).filter(function (r) { return (',' + r[9] + ',').indexOf(',' + CXE.cause + ',') >= 0; }), w = cxeSum(hit);
    var byK = {}, byA = {}; hit.forEach(function (r) { byK[r[1]] = (byK[r[1]] || 0) + 1; byA[r[0]] = (byA[r[0]] || 0) + 1; });
    var kinds = Object.keys(byK).sort(function (a, b) { return byK[b] - byK[a]; }).map(function (k) { return '<span class="cx-chip' + (CXE.kind === k ? ' on' : '') + '" data-cxe-kind="' + esc(k) + '">' + esc(cxeKindName(k)) + '<b>' + byK[k] + '</b></span>'; }).join('');
    var accts = Object.keys(byA).sort(function (a, b) { return byA[b] - byA[a]; }).map(function (a) { return '<span class="cx-chip' + (CXE.acct === a ? ' on' : '') + '" data-cxe-acct="' + a + '">' + esc(cxShort(a)) + '<b>' + byA[a] + '</b></span>'; }).join('');
    box.innerHTML = '<div class="cx-cause"><h3>' + esc(m.title) + '</h3><div class="n"><b>' + w.threads + '</b> conversations in the window · <b>' + w.avgAll.toFixed(2) + '</b> replies each where it happened · <b>' + w.extra + '</b> replies after the first</div>' +
      '<div class="four"><div class="f"><h4>What it looks like</h4>' + esc(m.sign) + '</div><div class="f"><h4>Why it costs replies</h4>' + esc(m.cost) + '</div><div class="f"><h4>How to close it in one</h4>' + esc(m.fix) + '</div>' +
      (m.mine ? '<div class="f mine"><h4>My response in that situation</h4><pre>' + esc(m.mine) + '</pre></div>' : '') + '</div>' +
      '<div class="cx-chips"><span class="cx-chip q">Where it happens:</span>' + kinds + '</div><div class="cx-chips"><span class="cx-chip q">Which accounts:</span>' + accts + '</div></div>';
  }
  function cxePaintActions() {
    var box = $('cxeActions'); if (!box) { return; }
    var S = CXE.study, cut = cxeCut({ kind: CXE.kind }), acts = [];
    Object.keys(S.causes).forEach(function (c) { var hit = cut.filter(function (r) { return (',' + r[9] + ',').indexOf(',' + c + ',') >= 0; }); if (hit.length) { acts.push({ key: c, title: S.causes[c].title, fix: S.causes[c].fix, threads: hit.length, extra: hit.reduce(function (x, r) { return x + Math.max(0, r[4] - 1); }, 0) }); } });
    acts.sort(function (a, b) { return b.extra - a.extra; }); acts = acts.slice(0, 6);
    if (!acts.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="cx-lbl" style="margin-top:14px">What would save the most replies in this window · press one<span class="r">ranked by the replies after the first in the conversations where it happened</span></div><div class="cx-acts2">' +
      acts.map(function (a, i) { return '<div class="cx-act2' + (CXE.cause === a.key ? ' on' : '') + '" data-cxe-cause="' + a.key + '"><div class="r">' + (i + 1) + ' · ' + a.threads + ' CONVERSATIONS · <b style="color:var(--bad)">' + a.extra + '</b> EXTRA REPLIES</div><div class="t">' + esc(a.title) + '</div><div class="s">' + esc(a.fix) + '</div></div>'; }).join('') + '</div>';
  }
  function cxeExamplesList() {
    var m = CXE.cause ? cxeCause(CXE.cause) : null, k = CXE.kind ? cxeKind(CXE.kind) : null, rg = cxeRange();
    var list = m ? m.examples : k ? k.examples : [];
    if (m && k) { list = list.filter(function (e) { return e.nat === k.key; }); if (!list.length) { list = k.examples.filter(function (e) { return e.causes.indexOf(m.key) >= 0; }); } }
    if (CXE.acct !== 'ALL') { list = list.filter(function (e) { return e.acct === CXE.acct; }); }
    var inWin = list.filter(function (e) { var d = String(e.first_at || '').slice(0, 10); return d >= rg[0] && d <= rg[1]; });
    return inWin.length ? inWin : list;
  }
  function cxeStatusWord(st) { return st === 'open_on_us' ? ['waiting on us', 'open'] : st === 'fresh' ? ['buyer wrote today', 'open'] : st === 'waiting_on_buyer' ? ['with the buyer', ''] : st === 'closed_by_buyer' ? ['buyer closed it', 'done'] : ['ended', 'done']; }
  function cxePaintExamples() {
    var box = $('cxeExamples'); if (!box) { return; }
    var list = cxeExamplesList(), m = CXE.cause ? cxeCause(CXE.cause) : null, k = CXE.kind ? cxeKind(CXE.kind) : null;
    if (!m && !k) { box.innerHTML = '<div class="cx-hint">Press a kind or a reason above: the conversations behind it open here, each one readable, and openable on the page when it is still in the window.</div>'; return; }
    if (!list.length) { box.innerHTML = '<div class="cx-hint">No example conversations kept for this combination' + (CXE.acct !== 'ALL' ? ' on ' + esc(cxName(CXE.acct)) : '') + '.</div>'; return; }
    var rg0 = cxeRange(), outside = list.some(function (e) { var d = String(e.first_at || '').slice(0, 10); return d < rg0[0] || d > rg0[1]; });
    var h = '<div class="cx-lbl" style="margin-top:14px">The conversations · press one to read it<span class="r">' + list.length + ' kept · longest first' + (outside ? ' · none kept inside this window, so the longest of the last 30 days are shown' : '') + '</span></div>';
    list.forEach(function (e, i) {
      var id = (e.acct + '|' + e.buyer + '|' + e.item_id).replace(/[^\w|.-]/g, '_'), sw = cxeStatusWord(e.status);
      var live = cxAll().filter(function (c) { return c.account === e.acct && cxStr(c.buyer).toLowerCase() === cxStr(e.buyer).toLowerCase() && cxStr(c.item_id) === cxStr(e.item_id); })[0];
      var causes = (e.causes || []).map(function (c) { var mm = cxeCause(c); return mm ? '<span class="cx-chip' + (CXE.cause === c ? ' on' : '') + '" data-cxe-cause="' + c + '">' + esc(mm.title) + '</span>' : ''; }).join('');
      h += '<div class="cx-ex' + (CXE.ex === id ? ' open' : '') + '" data-cxe-ex="' + esc(id) + '"><div class="h"><span class="who">' + esc(cxShort(e.acct)) + ' · ' + esc(e.buyer) + '</span><span class="it">' + esc(e.item || ('item ' + e.item_id)) + '</span>' +
        '<span class="m">buyer <b>' + e.n_in + '</b> · us <b class="' + (e.n_out >= 3 ? 'hot' : '') + '">' + e.n_out + '</b>' + (e.hours != null ? ' · <b>' + (e.hours >= 48 ? Math.round(e.hours / 24) + ' d' : e.hours + ' h') + '</b>' : '') + '</span><span class="st ' + sw[1] + '">' + sw[0] + '</span><span class="m">' + esc(cxUk(e.first_at)) + '</span></div>' +
        '<div class="body">' + (causes ? '<div class="cx-chips" style="margin:8px 0 4px">' + causes + '</div>' : '') +
        '<div class="cx-msg in"><div class="w">Buyer · first message</div>' + esc(e.first_in) + (e.first_in.length >= 219 ? '…' : '') + '</div>' +
        (e.first_out ? '<div class="cx-msg out"><div class="w">Our first reply' + (e.gap_h != null ? ' · after ' + e.gap_h + ' h' : '') + '</div>' + esc(e.first_out) + (e.first_out.length >= 259 ? '…' : '') + '</div>' : '<div class="cx-msg out"><div class="w">Our first reply</div><i>none yet</i></div>') +
        (e.follow ? '<div class="cx-msg in"><div class="w">Buyer · after our reply</div>' + esc(e.follow) + (e.follow.length >= 219 ? '…' : '') + '</div>' : '') +
        '<div class="cx-acts" style="margin-top:8px">' + (live ? '<span class="cx-box sm" data-cxe-live="' + esc(live.case_key) + '">Open this enquiry on the page ▸</span>' : '<span class="cx-step" style="margin-left:0">Older than the page’s window — read on eBay under ' + esc(cxName(e.acct)) + '</span>') + '</div></div></div>';
    });
    box.innerHTML = h;
  }
  function cxeOpenLive(key) {
    var c = cxAll().filter(function (x) { return x.case_key === key; })[0]; if (!c) { return; }
    CX.acct = c.account; CX.nature = 'ALL'; CX.tile = 'all'; CX.win = '30'; cxReset();
    if (cxDaysBack() > CX.loadedDays) { cxLoad(true).then(function () { cxOpen(key); }); } else { cxPaintTop(); cxPaintFilters(); cxOpen(key); }
  }

  // ---------- case lookup: an order number or a tracking number → the whole case under the bars (owner, 6 Dec) ----------
  var CXL = { busy: false, data: null, last: '' };
  function cxlTone(k) { return k === 'ok' ? CX_HEX.sent : k === 'bad' ? CX_HEX.needs : k === 'warn' ? CX_HEX.hand : ''; }
  function cxlFact(l, v, s2, tone) { return '<div class="cx-fact" title="' + esc(String(v).replace(/<[^>]+>/g, '') + (s2 ? ' · ' + String(s2).replace(/<[^>]+>/g, '') : '')) + '"' + (tone ? ' style="--tone:' + cxlTone(tone) + '"' : '') + '><div class="l">' + l + '</div><div class="v">' + v + '</div>' + (s2 ? '<div class="s">' + s2 + '</div>' : '') + '</div>'; }
  function cxlDays(aIso, bIso) { var a = Date.parse(aIso), b = bIso ? Date.parse(bIso) : Date.now(); if (!isFinite(a) || !isFinite(b)) { return null; } return Math.round((b - a) / 864e5 * 10) / 10; }
  function cxlAgo(iso) { var d = cxlDays(iso); if (d == null) { return ''; } return d < 1 ? Math.max(1, Math.round(d * 24)) + ' h ago' : d.toFixed(d < 10 ? 1 : 0).replace(/\.0$/, '') + ' days ago'; }
  function cxlMoney(v) { var n = Number(v); return isFinite(n) ? '£' + n.toFixed(2) : ''; }
  function cxlPill(t, k) { return '<span class="cx-pill' + (k ? ' ' + k : '') + '">' + t + '</span>'; }
  function cxlRun() {
    var o = ($('cxlOrder') || {}).value || '', t = ($('cxlTrack') || {}).value || '';
    o = o.trim(); t = t.trim();
    if (!o && !t) { toast('Type an eBay order number or a tracking number'); return; }
    if (CXL.busy) { return; }
    CXL.busy = true; CXL.last = o + '|' + t;
    setHTML('cxLook', '<div class="card"><div class="bd"><div class="spinner"></div><div class="cx-hint" style="padding:6px 0 0">Reading eBay, the global tracking and the engine for <b>' + esc(o || t) + '</b> … <span id="cxlStep"></span></div></div></div>');
    /* 7 Dec (owner: "it keeps searching"): the engine now reads everything side by side, and this call waits for it
       patiently (30 s) instead of the shell's 12 s + a blind second try; the line under the spinner says what it is at */
    var t1 = Date.now(), steps = ['', 'reading eBay’s order record and the parcel’s scans …', 'the global tracking is slow to answer — giving it a few seconds more …', 'gathering every conversation with the buyer …', 'still going — eBay is slow right now …'];
    var tick = setInterval(function () { var el = $('cxlStep'); if (!el) { return; } var k = Math.min(steps.length - 1, Math.floor((Date.now() - t1) / 3500) + 1); el.textContent = steps[k]; }, 1000);
    var call = (typeof engineCall === 'function' && STATE.config && STATE.config.engine_url) ? engineCall('csCaseLookup', { order_id: o, tracking: t }, 30000) : api('csCaseLookup', { order_id: o, tracking: t });
    call.then(function (d) { CXL.data = d; cxlPaint(); }).catch(function (e) {
      var msg = e && e.name === 'AbortError' ? 'the Engine did not answer within 30 s — press Research again' : String((e && e.message) || e);
      setHTML('cxLook', '<div class="card"><div class="bd"><div class="cx-hint">Could not look that up: ' + esc(msg) + '</div></div></div>');
    }).then(function () { clearInterval(tick); CXL.busy = false; });
  }
  /* the conversation boxes (7 Dec, owner): the engine hands one thread per buyer x item with every source merged and
     the same message counted once; here it is drawn in the order it happened, a line for each UK day, the older part
     folded, the enquiries marked on the buyer messages that raised them, a shrink at the end */
  var CXL_FOLD = 8;
  function cxlStatus(c) { return c.sent_at ? ['sent from here', 'ok'] : c.has_team ? ['team answered', ''] : c.done ? ['closed', ''] : c.ignored_at ? ['set aside', ''] : c.decision === 'approved' ? ['approved, not sent', 'warn'] : ['needs a reply', 'bad']; }
  function cxlFmt(iso, opt) { try { return new Intl.DateTimeFormat(opt.locale || 'en-GB', Object.assign({ timeZone: 'Europe/London' }, opt.f)).format(new Date(iso)); } catch (e) { return String(iso || '').slice(0, 16).replace('T', ' '); } }
  function cxlDayKey(iso) { return iso ? cxlFmt(iso, { locale: 'en-CA', f: { year: 'numeric', month: '2-digit', day: '2-digit' } }) : ''; }
  function cxlDayName(iso) { return iso ? cxlFmt(iso, { f: { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' } }) : 'undated'; }
  function cxlTime(iso) { return iso ? cxlFmt(iso, { f: { hour: '2-digit', minute: '2-digit' } }) : ''; }
  function cxlThreadHtml(t, ti) {
    var byKey = {}; (t.cases || []).forEach(function (c) { byKey[c.case_key] = c; });
    var kinds = []; (t.cases || []).forEach(function (c) { var n = c.nature_name || c.nature; if (n && kinds.indexOf(n) < 0) { kinds.push(n); } });
    var newest = t.cases.length ? t.cases[t.cases.length - 1] : null;
    var open = t.cases.filter(function (c) { var s0 = cxlStatus(c); return s0[1] === 'bad' || s0[1] === 'warn'; });
    var focus = open.length ? open[open.length - 1] : newest;
    var st = focus ? cxlStatus(focus) : null;
    var n = t.msgs.length, fold = 0;   // 8 Dec (owner policy): every message, first to last, none folded
    var s = '<details class="cx-thread" open id="cxlT' + ti + '"><summary><div class="h">' +
      '<span class="k">' + (kinds.length ? kinds.map(function (k) { return '<b>' + esc(k) + '</b>'; }).join('<span class="sep">·</span>') : '<b>On the listing</b>') + '</span>' +
      (t.account_name || t.account ? '<span>' + esc(t.account_name || t.account) + '</span>' : '') + '<span>' + esc(t.item_title || t.item_id) + '</span>' +
      '<span class="n">' + n + ' message' + (n === 1 ? '' : 's') + ' · ' + t.n_in + ' from the buyer · ' + t.n_out + ' from us</span>' +
      (st ? cxlPill(st[0], st[1]) : '') + (t.last_at ? '<span class="when">last ' + esc(cxUk(t.last_at)) + ' UK</span>' : '') + '<span class="tog"></span></div></summary>';
    s += '<div class="body">';
    if (focus) { s += '<div class="acts"><span class="cx-box sm" data-cxe-live="' + esc(focus.case_key) + '">Open on the page ▸</span>' + (t.cases.length > 1 ? '<span class="mute">' + t.cases.length + ' enquiries in this one conversation</span>' : '') + (t.first_at ? '<span class="mute">began ' + esc(cxUk(t.first_at)) + ' UK</span>' : '') + '</div>'; }
    if (fold) { s += '<div class="cx-fold" data-cxl-unfold="' + ti + '">Show the ' + fold + ' earlier message' + (fold === 1 ? '' : 's') + ' ▾</div><div class="cx-folded" id="cxlF' + ti + '">'; }
    var day = '', i, m, dk, who, marks;
    for (i = 0; i < n; i++) {
      m = t.msgs[i];
      if (fold && i === fold) { s += '</div>'; day = ''; }
      dk = cxlDayKey(m.at);
      if (dk !== day || !day) { day = dk || '-'; s += '<div class="cx-dayline"><span>' + esc(cxlDayName(m.at)) + '</span></div>'; }
      who = m.dir === 'out' ? (m.sent ? 'Us · sent from this page' : m.team ? 'Us · the team' : m.src === 'listing' ? 'Us · on the listing' : 'Us') : (m.src === 'listing' ? 'Buyer · on the listing' : 'Buyer');
      marks = (m.cases || []).map(function (k) { var c = byKey[k]; if (!c) { return ''; } var cs = cxlStatus(c); return cxlPill(esc(c.nature_name || c.nature), cs[1]); }).join('');
      s += '<div class="cx-msg ' + (m.dir === 'out' ? 'out' : 'in') + '"><div class="w">' + who + (m.at ? ' · ' + esc(cxlTime(m.at)) : '') + (m.grade ? ' · ' + esc(m.grade) : '') + (marks ? '<span class="marks">' + marks + '</span>' : '') + '</div>' + esc(m.body || '') + '</div>';
    }
    if (focus && !focus.sent_at && focus.draft) { s += '<details class="cx-draft"><summary>How I would answer · ' + esc(focus.action || '') + '</summary><div class="cx-msg out" style="margin-top:6px">' + esc(focus.final_text || focus.draft) + '</div>' + (focus.why ? '<div class="why">' + esc(focus.why) + '</div>' : '') + '</details>'; }
    s += '<div class="ft"><span class="cx-box sm" data-cxl-shrink="' + ti + '">▴ Shrink this conversation</span><span class="mute">' + n + ' messages, every source, each shown once</span></div>';
    s += '</div></details>';
    return s;
  }
  function cxlPaint() {
    var d = CXL.data, box = $('cxLook'); if (!d || !box) { return; }
    var h = cxlHead(d);
    if (!h) { box.innerHTML = '<div class="card"><div class="bd"><h2 style="font-size:16px;margin:0 0 6px">Nothing found for ' + esc(d.query.order_id || d.query.tracking) + '</h2><div class="cx-hint" style="padding:0">' + esc(d.order_live_error || '') + (d.trace_live && d.trace_live.error ? ' · ' + esc(d.trace_live.error) : '') + (d.tried && d.tried.length ? ' · accounts asked: ' + esc(d.tried.join(', ')) : '') + '<br>Check the number: an eBay order number looks like 12-34567-89012; a tracking number is 10–30 letters and digits.</div></div></div>'; return; }
    cxlRest(d, h, box);
  }
  function cxlHead(d) {
    var lo = d.order_live || {}, od = d.order_db || {}, item0 = (d.items || [])[0] || {}, li = (lo.lineItems || []);
    var title = item0.title || (li[0] && li[0].title) || (d.books[0] && d.books[0].title) || (d.cases[0] && d.cases[0].item_title) || '';
    var image = item0.image || (d.cases[0] && d.cases[0].item_image) || '';
    var tr = (d.trace_live && d.trace_live.ok && d.trace_live.row) || d.trace || null;
    var trSrc = d.trace_live && d.trace_live.ok ? 'read from the global tracking just now' : d.trace ? 'the engine’s last read ' + esc(cxlAgo(d.trace.last_checked_at)) : '';
    if (!d.found && !tr) { return ''; }
    var created = lo.creationDate || od.created_at || '', orderAge = created ? cxlDays(created) : null;
    var fsi = ((lo.fulfillmentStartInstructions || [])[0] || {});
    var estMin = fsi.minEstimatedDeliveryDate || '', estMax = fsi.maxEstimatedDeliveryDate || od.est_delivery || '';
    var shipBy = ''; li.forEach(function (x) { var sb = ((x.lineItemFulfillmentInstructions || {}).shipByDate) || ''; if (sb && (!shipBy || sb < shipBy)) { shipBy = sb; } }); shipBy = shipBy || od.ship_by || '';
    var shipped = (d.fulfilments[0] && d.fulfilments[0].shipped_at) || '';
    var fulfil = lo.orderFulfillmentStatus || od.status || '', pay = lo.orderPaymentStatus || od.payment_status || '', cancel = ((lo.cancelStatus || {}).cancelState) || od.cancel_state || '';
    var total = lo.pricingSummary && lo.pricingSummary.total ? lo.pricingSummary.total.value : od.sold;
    var refunds = ((lo.paymentSummary || {}).refunds || []), refunded = refunds.reduce(function (x, r) { return x + (Number((r.amount || {}).value) || 0); }, 0);
    var delivered = tr && tr.delivered_at ? tr.delivered_at : '';
    var stage = tr ? (d.stage_label[tr.stage] || tr.stage) : (d.tracking ? 'no scan yet' : 'no tracking number');
    var flag = tr && tr.flag ? (d.flag_label[tr.flag] || tr.flag) : '';
    var lastScan = tr && tr.latest_at ? tr.latest_at : '';
    var book = d.books[0] || null;
    var unansCases = d.cases.filter(function (c) { return !c.done && !c.sent_at && !(c.team && c.team.body) && !c.ignored_at; });
    var openPO = d.post_order.filter(function (c) { return !/CLOSED/i.test(c.status || ''); });
    /* the verdict: what matters for a decision, in order */
    var V = [];
    if (cancel === 'CANCELED') { V.push(['bad', 'This order is <b>cancelled</b> on eBay' + (refunded ? ' and ' + cxlMoney(refunded) + ' has been refunded' : '') + '.']); }
    if (delivered) { V.push(['ok', '<b>Delivered</b> ' + esc(cxUk(delivered)) + ' UK (' + esc(cxlAgo(delivered)) + ')' + (orderAge != null ? ', ' + Math.round(cxlDays(created, delivered)) + ' days after the order' : '') + (tr.latest_desc ? ' — last scan: “' + esc(tr.latest_desc) + '”' : '') + '.']); }
    else if (tr && tr.stage !== 'no_scan') { V.push([flag ? 'bad' : '', '<b>Not delivered.</b> The parcel is at <b>' + esc(stage) + '</b>' + (tr.stage_at ? ' since ' + esc(cxUk(tr.stage_at)) + ' (' + esc(cxlAgo(tr.stage_at)) + ')' : '') + (flag ? ' with trouble: <b>' + esc(flag) + '</b> — “' + esc(tr.flag_desc || tr.latest_desc) + '”' : '') + (lastScan ? '. Last scan ' + esc(cxlAgo(lastScan)) : '') + '.']); }
    else if (d.tracking) { V.push(['bad', '<b>No scan yet</b> on ' + esc(d.tracking) + (shipped ? ' although eBay was told it was dispatched ' + esc(cxUk(shipped)) : '') + '.']); }
    else { V.push(['bad', '<b>No tracking number anywhere</b> — not on eBay, not in the books, not in the engine.' + (shipped ? ' eBay shows a dispatch on ' + esc(cxUk(shipped)) + ' without a number.' : '') ]); }
    if (orderAge != null) { V.push(['', 'Ordered <b>' + esc(cxUk(created)) + ' UK</b> — day <b>' + (Math.floor(orderAge) + 1) + '</b> today' + (shipBy ? '; eBay’s ship-by was ' + esc(cxUk(shipBy)) + (shipped ? (shipped <= shipBy ? ' and it was marked dispatched in time (' + esc(cxUk(shipped)) + ')' : ' and it was marked dispatched <b>late</b> (' + esc(cxUk(shipped)) + ')') : ' and eBay has <b>no dispatch</b> recorded') : '') + '.']); }
    if (estMax) { var late = !delivered && Date.now() > Date.parse(estMax); V.push([late ? 'bad' : '', 'eBay promised the buyer delivery ' + (estMin ? 'between ' + esc(cxUk(estMin).replace(/, .*$/, '')) + ' and ' : 'by ') + '<b>' + esc(cxUk(estMax).replace(/, .*$/, '')) + '</b>' + (late ? ' — that window closed <b>' + esc(cxlAgo(estMax)) + '</b>; the buyer can open an item-not-received case from the day after it.' : delivered ? (delivered <= estMax ? ' — delivered inside the window.' : ' — delivered <b>after</b> the window.') : ' — still inside the window.') ]); }
    if (orderAge != null) { V.push([orderAge > 30 ? 'bad' : '', 'Our 30-day window from the order date ' + (orderAge > 30 ? '<b>has passed</b> (day ' + (Math.floor(orderAge) + 1) + '): policy says no further remedy conversation.' : 'runs until <b>' + esc(cxUk(new Date(Date.parse(created) + 30 * 864e5).toISOString()).replace(/, .*$/, '')) + '</b> (' + (30 - Math.floor(orderAge)) + ' days left).')]); }
    if (unansCases.length) { V.push(['bad', '<b>' + unansCases.length + ' enquir' + (unansCases.length === 1 ? 'y' : 'ies') + ' from this buyer ' + (unansCases.length === 1 ? 'is' : 'are') + ' unanswered</b> on the page (' + unansCases.map(function (c) { return esc(c.nature_name || c.nature); }).join(', ') + ').']); }
    else if (d.cases.length) { V.push(['', 'The buyer has written <b>' + d.cases.length + '</b> time' + (d.cases.length === 1 ? '' : 's') + ' since the shadow began; every conversation is answered or closed.']); }
    else { V.push(['ok', 'No customer-service conversation with this buyer in the shadow’s window.']); }
    if (openPO.length) { V.push(['bad', '<b>Open on eBay:</b> ' + openPO.map(function (c) { return esc(c.kind) + ' ' + esc(c.status) + (c.reason ? ' (' + esc(c.reason) + ')' : ''); }).join('; ') + '.']); }
    if (refunded && cancel !== 'CANCELED') { V.push(['warn', '<b>' + cxlMoney(refunded) + ' refunded</b> on this order already.']); }
    /* 11 Dec (owner): the feedback this buyer left us — on this order first, then on any other */
    var fbAll = d.feedback || [], itemIds = {};
    if (item0.item_id) { itemIds[String(item0.item_id)] = 1; } li.forEach(function (x) { if (x.legacyItemId) { itemIds[String(x.legacyItemId)] = 1; } });
    var fbThis = fbAll.filter(function (f) { return itemIds[String(f.item_id)] && (!created || !f.at || f.at >= created); });
    var fbOther = fbAll.filter(function (f) { return fbThis.indexOf(f) < 0; });
    var fbTone = function (t) { return /neg/i.test(t) ? 'bad' : /neu|withdr/i.test(t) ? 'warn' : 'ok'; };
    var fbWord = function (t) { return /neg/i.test(t) ? 'NEGATIVE' : /neu/i.test(t) ? 'NEUTRAL' : /withdr/i.test(t) ? 'WITHDRAWN' : 'POSITIVE'; };
    /* 12 Dec (owner): feedback is re-read from eBay on every full read of the card, and a revision is said in words —
       a negative the team turned positive never stays negative on the page */
    var fbl = d.feedback_live || {};
    var fbWhen = function (f) { return f.live ? ' <span style="opacity:.65">(confirmed with eBay just now)</span>' : f.checked_at ? ' <span style="opacity:.65">(last confirmed ' + esc(cxUk(f.checked_at)) + ' UK)</span>' : fbl.error ? ' <span style="color:var(--warn)">(eBay could not be asked just now: ' + esc(fbl.error) + ' — this is the stored copy)</span>' : ''; };
    if (fbThis.length) {
      var f0 = fbThis[0];
      if (f0.prev_type && fbWord(f0.prev_type) !== fbWord(f0.type)) { V.push([fbTone(f0.type), 'The buyer’s feedback on this order was <b>' + fbWord(f0.prev_type) + '</b>' + (f0.prev_text ? ' (“' + esc(f0.prev_text) + '”)' : '') + ' and is now <b>' + fbWord(f0.type) + '</b>' + (f0.revised_at ? ', seen ' + esc(cxUk(f0.revised_at)) + ' UK' : '') + (f0.text ? ': “' + esc(f0.text) + '”' : '') + '.' + fbWhen(f0)]); }
      else { V.push([fbTone(f0.type), 'The buyer left <b>' + fbWord(f0.type) + ' feedback</b> on this order ' + esc(cxUk(f0.at)) + ' UK' + (f0.text ? ': “' + esc(f0.text) + '”' : '') + (f0.revised && /REVISED|REPLACED/.test(f0.revised) ? ' (revised by the buyer)' : '') + '.' + fbWhen(f0)]); }
    }
    else if (fbOther.length) { var neg = fbOther.filter(function (f) { return /neg/i.test(f.type); }).length; V.push([neg ? 'warn' : '', 'No feedback on this order yet; this buyer left <b>' + fbOther.length + '</b> feedback' + (fbOther.length === 1 ? '' : 's') + ' on other orders' + (neg ? ', <b>' + neg + ' negative</b>' : ', none negative') + '.']); }
    else { V.push(['', 'No feedback from this buyer yet' + (fbl.ok ? ' <span style="opacity:.65">(confirmed with eBay just now)</span>' : fbl.error ? ' <span style="color:var(--warn)">(eBay could not be asked just now)</span>' : '') + '.']); }
    if (d.buyer_orders.length > 1) { var others = d.buyer_orders.filter(function (o) { return o.order_id !== d.order_id; }); V.push(['', 'This buyer has <b>' + others.length + '</b> other order' + (others.length === 1 ? '' : 's') + ' with us' + (others.some(function (o) { return o.account !== d.account; }) ? ' across ' + Object.keys(others.reduce(function (m, o) { m[o.account] = 1; return m; }, {})).length + ' accounts' : '') + ' — listed below.']); }
    if (book) { V.push(['', 'Order book: tab <b>' + esc(book.tab) + '</b>, the team’s Delivery Status “<b>' + esc(book.status || '—') + '</b>”' + (book.ali_order ? ', supplier order ' + esc(book.ali_order) : '') + (book.cost ? ', cost ' + esc(book.cost) : '') + (Number(book.cancelled) ? ', <b style="color:var(--bad)">marked cancelled (' + cxCancColour(book) + ')</b>' : '') + '.']); }
    /* 11 Dec (owner): the AliExpress order number on every case, from whichever place holds it */
    if (d.ali_order) { V.push(['', 'AliExpress order <b>' + esc(d.ali_order) + '</b>' + (d.ali_src ? ' <span style="opacity:.65">(' + esc(d.ali_src) + ')</span>' : '') + (od.ali_link ? ' · <a href="' + esc(od.ali_link) + '" target="_blank" rel="noopener">supplier listing</a>' : '') + '.']); }
    else if (d.order_id) { V.push(['bad', '<b>No AliExpress order number on file</b> for this order — not in the orders table, the order books, the processing row or the tracking inbox.']); }
    d.notes.forEach(function (n) { V.push(['warn', esc(n)]); });
    /* the header */
    var h = '<div class="cx-dos">';
    h += '<div class="card"><div class="bd"><div class="hd">' + (image ? '<img src="' + esc(image) + '" alt="">' : '') + '<div class="t"><h2>' + (title ? esc(title) : 'Order ' + esc(d.order_id || '')) + '</h2>' +
      '<div class="sub">' + (d.order_id ? 'Order <b>' + esc(d.order_id) + '</b> · ' : '') + (d.account_name ? 'account <b>' + esc(d.account_name) + '</b> · ' : '') + (d.buyer ? 'buyer <b>' + esc(d.buyer) + '</b>' + (d.buyer_name ? ' (' + esc(d.buyer_name) + ')' : '') : '') +
      (d.ship_to && d.ship_to.contactAddress ? '<br>Ships to: ' + esc([d.ship_to.contactAddress.addressLine1, d.ship_to.contactAddress.addressLine2, d.ship_to.contactAddress.city, d.ship_to.contactAddress.postalCode].filter(Boolean).join(', ')) + (d.ship_to.email ? ' · ' + esc(d.ship_to.email) : '') + (d.ship_to.primaryPhone && d.ship_to.primaryPhone.phoneNumber ? ' · ' + esc(d.ship_to.primaryPhone.phoneNumber) : '') : '') +
      (li.length ? '<br>' + li.map(function (x) { return esc(String(x.quantity || 1)) + ' × ' + esc(x.title || x.legacyItemId) + (x.variationAspects && x.variationAspects.length ? ' [' + esc(x.variationAspects.map(function (a) { return a.name + ': ' + a.value; }).join(', ')) + ']' : '') + (x.lineItemCost ? ' · ' + cxlMoney(x.lineItemCost.value) : ''); }).join('<br>') : (od.item_id || od.variation ? '<br>' + esc(String(od.qty || 1)) + ' × ' + esc(title || od.item_id || '') + (od.variation ? ' [' + esc(od.variation) + ']' : '') : '')) + '</div>' +
      '<div class="cx-pills">' + (cancel === 'CANCELED' ? cxlPill('Cancelled', 'bad') : '') + (fulfil ? cxlPill('eBay: ' + esc(fulfil.replace(/_/g, ' ').toLowerCase()), fulfil === 'FULFILLED' ? 'ok' : 'warn') : '') + (pay ? cxlPill(esc(pay.toLowerCase()), pay === 'PAID' ? 'ok' : 'warn') : '') + (delivered ? cxlPill('Delivered', 'ok') : tr ? cxlPill(esc(stage), flag ? 'bad' : 'warn') : cxlPill('no tracking', 'bad')) + (flag ? cxlPill(esc(flag), 'bad') : '') + (total ? cxlPill(cxlMoney(total)) : '') + (refunded ? cxlPill('refunded ' + cxlMoney(refunded), 'warn') : '') + (d.trackings || []).map(function (t) { return cxlPill(esc(t.tracking) + ' <span style="font-weight:600;opacity:.7">' + esc(t.src.join(' · ')) + '</span>', t.tracking === d.tracking ? 'warn' : ''); }).join('') + '</div></div></div>';
    h += '<div class="cx-verd"><div class="cx-lbl" style="margin:0">Where this case stands<span class="r">read ' + esc(cxUk(d.now)) + ' UK · ' + d.ms + ' ms</span></div><ul>' + V.map(function (v) { return '<li' + (v[0] ? ' class="' + v[0] + '"' : '') + '>' + v[1] + '</li>'; }).join('') + '</ul></div>';
    /* the numbers */
    h += '<div class="cx-facts">' +
      cxlFact('Ordered', created ? esc(cxUk(created)) : '–', orderAge != null ? 'day ' + (Math.floor(orderAge) + 1) + ' today' : '') +
      cxlFact('Dispatched on eBay', shipped ? esc(cxUk(shipped)) : 'not recorded', shipBy ? 'ship-by ' + esc(cxUk(shipBy)) : '', shipped ? (shipBy && shipped > shipBy ? 'bad' : 'ok') : 'bad') +
      cxlFact('Promised delivery', estMax ? esc(cxUk(estMax).replace(/, .*$/, '')) : '–', estMin ? 'from ' + esc(cxUk(estMin).replace(/, .*$/, '')) : '', estMax && !delivered && Date.now() > Date.parse(estMax) ? 'bad' : '') +
      cxlFact('Parcel now', esc(stage), tr && tr.stage_at ? esc(cxUk(tr.stage_at)) + ' · ' + esc(cxlAgo(tr.stage_at)) : (trSrc || ''), delivered ? 'ok' : flag ? 'bad' : 'warn') +
      cxlFact('Last scan', lastScan ? esc(cxlAgo(lastScan)) : '–', tr && tr.latest_desc ? esc(tr.latest_desc) : '', lastScan && cxlDays(lastScan) > 4 && !delivered ? 'bad' : '') +
      cxlFact('Conversations', d.cases.length, unansCases.length ? '<b style="color:var(--bad)">' + unansCases.length + ' unanswered</b>' : d.cases.length ? 'all answered or closed' : 'none in the shadow', unansCases.length ? 'bad' : 'ok') +
      cxlFact('Cases / returns / INR', d.post_order.length, openPO.length ? '<b style="color:var(--bad)">' + openPO.length + ' open</b>' : d.post_order.length ? 'all closed' : 'none', openPO.length ? 'bad' : 'ok') +
      cxlFact('Buyer’s orders', d.buyer_orders.length, d.buyer_orders.length > 1 ? 'on ' + Object.keys(d.buyer_orders.reduce(function (m, o) { m[o.account] = 1; return m; }, {})).length + ' account(s)' : '') +
      cxlFact('AliExpress order', d.ali_order ? '<span style="font-size:13px;letter-spacing:.01em">' + esc(d.ali_order) + '</span>' : 'none on file', d.ali_order ? esc(d.ali_src || '') : (d.order_id ? 'not in any record' : ''), d.ali_order ? 'ok' : (d.order_id ? 'bad' : '')) +
      cxlFact('Feedback', fbThis.length ? fbWord(fbThis[0].type).toLowerCase().replace(/^\w/, function (x) { return x.toUpperCase(); }) + (fbThis[0].prev_type && fbWord(fbThis[0].prev_type) !== fbWord(fbThis[0].type) ? ' <span style="font-size:11px;opacity:.7">was ' + fbWord(fbThis[0].prev_type).toLowerCase() + '</span>' : '') : fbOther.length ? 'none on this order' : 'none yet', fbThis.length ? (fbThis[0].text ? esc(fbThis[0].text.slice(0, 60)) : esc(cxUk(fbThis[0].at))) : fbOther.length ? fbOther.length + ' on other orders' : '', fbThis.length ? fbTone(fbThis[0].type) : '') + '</div>';
    /* the journey */
    var steps = [['Ordered', created], ['Dispatched', shipped], ['First scan', tr && tr.first_scan_at], ['Left China', tr && tr.left_china_at], ['Arrived UK', tr && tr.arrived_uk_at], ['Customs cleared', tr && tr.customs_out_at], ['With UK courier', tr && tr.national_at], ['Local depot', tr && tr.local_at], ['Out for delivery', tr && tr.ofd_at], ['Delivered', delivered]];
    var lastDone = -1; steps.forEach(function (st, i) { if (st[1]) { lastDone = i; } });
    h += '<h3>The journey</h3><div class="cx-tl">' + steps.map(function (st, i) { var cls = st[1] ? (i === lastDone && !delivered ? 'now' : 'done') : 'miss'; return '<div class="st ' + cls + '"><div class="n">' + st[0] + '</div><div class="d">' + (st[1] ? esc(cxUk(st[1])) : '—') + '</div>' + (st[1] && i > 0 && created ? '<div class="a">day ' + (Math.floor(cxlDays(created, st[1])) + 1) + '</div>' : '') + '</div>'; }).join('') + '</div>';
    if (tr && tr.events && tr.events.length) {
      h += '<details open><summary>Every scan · ' + tr.events.length + (trSrc ? ' · ' + trSrc : '') + (tr.origin || tr.dest ? ' · ' + esc((tr.origin || '?') + ' → ' + (tr.dest || '?')) : '') + '</summary><div class="cx-scan">' + tr.events.slice().reverse().map(function (e) { return '<div class="w">' + esc(cxUk(e.t)) + '</div><div class="d' + (/deliver(ed)? to|^delivered|signed/i.test(e.d) && !/sender|fail|unsuccess/i.test(e.d) ? ' del' : /fail|unsuccess|refus|return|address|cannot|unable|held|customs (hold|detain)/i.test(e.d) ? ' hot' : '') + '">' + esc(e.d) + (e.c ? ' <span style="opacity:.5">' + esc(e.c) + '</span>' : '') + '</div>'; }).join('') + '</div></details>';
    } else if (d.tracking) { h += '<div class="cx-hint" style="padding:8px 0 0">No scans for ' + esc(d.tracking) + (d.trace_live && d.trace_live.error ? ' — ' + esc(d.trace_live.error) : '') + '.</div>'; }
    h += '</div></div>';
    return h;
  }
  function cxlRest(d, h, box) {
    /* conversations: one box per thread (buyer x item), every source merged by the engine, in the order it happened */
    var threads = d.threads || [];
    h += '<div class="card"><div class="bd"><h3 style="margin-top:0">Customer service · every conversation with ' + esc(d.buyer || 'this buyer') + (threads.length > 1 ? ' · ' + threads.length + ' conversations' : '') + '</h3>';
    if (!threads.length && !d.headers.length) { h += '<div class="cx-hint" style="padding:4px 0">No messages from this buyer in the shadow, on the listing, or in the message headers.</div>'; }
    threads.forEach(function (t, ti) { h += cxlThreadHtml(t, ti); });
    if (!d.member.list.length && d.member.error) { h += '<div class="cx-hint" style="padding:4px 0;font-size:12px">eBay’s member messages on the listing: ' + esc(d.member.error) + '</div>'; }
    if (d.headers.length) {
      h += '<details><summary>Every message header from this buyer the engine has seen · ' + d.headers.length + '</summary><table class="cx-tbl"><tr><th>When</th><th>Account</th><th>Subject</th><th>Item</th><th>Read</th></tr>' + d.headers.map(function (m) { return '<tr><td>' + esc(cxUk(m.received_at)) + '</td><td>' + esc(m.account) + '</td><td>' + esc(m.text) + '</td><td>' + esc(m.item_id || '') + '</td><td>' + (Number(m.answered) ? 'yes' : '<b style="color:var(--bad)">no</b>') + '</td></tr>'; }).join('') + '</table></details>';
    }
    h += '</div></div>';
    /* eBay cases */
    if (d.post_order.length) {
      h += '<div class="card"><div class="bd"><h3 style="margin-top:0">eBay cases, returns and item-not-received inquiries</h3><table class="cx-tbl"><tr><th>Kind</th><th>Opened</th><th>Status</th><th>Order</th><th>Reason</th><th>Account</th></tr>' + d.post_order.map(function (c) { return '<tr><td><b>' + esc(c.kind) + '</b> ' + esc(c.case_id) + '</td><td>' + esc(cxUk(c.opened_at)) + '</td><td>' + (/CLOSED/i.test(c.status) ? esc(c.status) : '<b style="color:var(--bad)">' + esc(c.status) + '</b>') + '</td><td>' + esc(c.order_id || '') + '</td><td>' + esc(c.reason || '') + '</td><td>' + esc(c.account) + '</td></tr>'; }).join('') + '</table></div></div>';
    }
    /* the buyer's other orders */
    if (d.buyer_orders.length) {
      h += '<div class="card"><div class="bd"><h3 style="margin-top:0">' + esc(d.buyer) + '’s orders with us · ' + d.buyer_orders.length + '</h3><table class="cx-tbl"><tr><th>Ordered</th><th>Account</th><th>Order</th><th>Item</th><th class="r">Paid</th><th>eBay status</th><th>Parcel</th><th>Team’s status</th></tr>' +
        d.buyer_orders.map(function (o) { var t = o.trace; return '<tr' + (o.order_id === d.order_id ? ' class="me"' : '') + '><td>' + esc(cxUk(o.created_at)) + '</td><td>' + esc(o.account) + '</td><td><b>' + esc(o.order_id) + '</b></td><td>' + esc(o.title || o.item_id) + (o.variation ? ' <span style="opacity:.6">' + esc(o.variation) + '</span>' : '') + '</td><td class="r">' + cxlMoney(o.sold) + '</td><td>' + esc((o.cancel_state === 'CANCELED' ? 'CANCELLED' : o.status || '').replace(/_/g, ' ').toLowerCase()) + '</td><td>' + (t ? (t.delivered_at ? '<b style="color:var(--ok)">delivered</b> ' + esc(cxUk(t.delivered_at)) : esc(d.stage_label[t.stage] || t.stage) + (t.flag ? ' · <b style="color:var(--bad)">' + esc(d.flag_label[t.flag] || t.flag) + '</b>' : '')) : (o.tracking ? esc(o.tracking) : '<span style="opacity:.6">no tracking</span>')) + '</td><td>' + (o.book ? esc(o.book.status || '—') + (Number(o.book.cancelled) ? ' <b style="color:var(--bad)">' + cxCancColour(o.book) + '</b>' : '') : '') + '</td></tr>'; }).join('') + '</table></div></div>';
    }
    /* the books, the item, the raw answer */
    h += '<div class="card"><div class="bd">';
    if (d.books.length || d.proc) {
      h += '<h3 style="margin-top:0">The order books</h3><table class="cx-tbl"><tr><th>Book / tab</th><th>Day</th><th>Account</th><th>Tracking</th><th>Delivery Status</th><th>Supplier order</th><th>Cost</th><th>Mark</th><th>Synced</th></tr>' + d.books.map(function (b) { return '<tr><td>' + esc(b.tab) + '</td><td>' + esc(b.day) + '</td><td>' + esc(b.account) + '</td><td>' + esc(b.tracking) + '</td><td><b>' + esc(b.status || '—') + '</b>' + (Number(b.cancelled) ? ' <b style="color:var(--bad)">' + cxCancColour(b) + '</b>' : '') + '</td><td>' + esc(b.ali_order) + '</td><td>' + esc(b.cost) + '</td><td>' + esc(b.mark || '') + '</td><td>' + esc(cxUk(b.synced_at)) + '</td></tr>'; }).join('') + '</table>';
      if (d.proc) { h += '<div style="font-size:12px;color:var(--text-2);margin-top:6px">Processing row: tab ' + esc(d.proc.tab) + ' · supplier order ' + esc(d.proc.ali_order || '—') + ' · cost ' + esc(d.proc.cost || '—') + ' · delivery status “' + esc(d.proc.delivery_status || '—') + '” · sheet status ' + esc(d.proc.sheet_status || '—') + (d.proc.updated_by ? ' · by ' + esc(d.proc.updated_by) + ' ' + esc(cxUk(d.proc.updated_at)) : '') + '</div>'; }
    } else { h += '<div class="cx-hint" style="padding:0 0 6px">This order is not in any mirrored order book (the books cover the last 14 days).</div>'; }
    if (d.items.length) { h += '<h3>The listing</h3>' + d.items.map(function (it) { var f = (d.item_facts || []).filter(function (x) { return x.item_id === it.item_id; })[0]; return '<div style="font-size:12.5px;color:var(--text-2)"><b style="color:var(--text)">' + esc(it.title) + '</b> · item ' + esc(it.item_id) + ' · ' + esc(it.account) + ' · ' + cxlMoney(it.price) + ' · ' + esc(it.status || '') + (f && f.ali_cost ? ' · supplier cost ' + cxlMoney(f.ali_cost) : '') + (f && f.sup1_link ? ' · <a href="' + esc(f.sup1_link) + '" target="_blank" rel="noopener">supplier link</a>' : '') + ' · <a href="https://www.ebay.co.uk/itm/' + esc(it.item_id) + '" target="_blank" rel="noopener">on eBay</a></div>'; }).join(''); }
    if (d.order_live) { h += '<details><summary>Everything eBay returned for this order</summary><pre class="raw">' + esc(JSON.stringify(d.order_live, null, 1)) + '</pre></details>'; }
    else if (d.order_live_error) { h += '<div class="cx-hint" style="padding:8px 0 0;font-size:12px">eBay’s order record: ' + esc(d.order_live_error) + '</div>'; }
    if (d.fulfilments.length) { h += '<details><summary>eBay’s dispatch records · ' + d.fulfilments.length + '</summary><pre class="raw">' + esc(JSON.stringify(d.fulfilments, null, 1)) + '</pre></details>'; }
    h += '</div></div></div>';
    box.innerHTML = h;
    box.onclick = function (ev) {
      var u = ev.target.closest('[data-cxl-unfold]');
      if (u) { var f = $('cxlF' + u.getAttribute('data-cxl-unfold')); if (f) { f.classList.add('open'); } u.remove(); return; }
      var sh = ev.target.closest('[data-cxl-shrink]');
      if (sh) { var dt = $('cxlT' + sh.getAttribute('data-cxl-shrink')); if (dt) { dt.removeAttribute('open'); dt.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
    };
  }

  /* ---------- 8 Dec 2026 (owner): Cancellations · Returns · Requests & disputes, as in Seller Hub ----------
     "make me boxes of these, and in each, every detail eBay gives — the See details page, up to date". The list is
     eBay's post-order records (read every hour); a press reads the record live from eBay and shows it in full. */
  /* 16 Dec 2026 (owner: "a box to tick, Select all and ONE Done — everywhere"): tick = the records ticked for one Done ✓ /
     one Bring back */
  var CXP = { data: null, box: null, all: false, doneView: false, acct: 'ALL', det: {}, openRec: {}, tick: {} };
  function cxpTickable(r) { return !!(r.done || r.open); }
  var CXP_BOX = [['cancel', 'Cancellations', 'buyers asking to cancel an order'], ['return', 'Returns', 'return requests, refunds'], ['dispute', 'Requests & disputes', 'item not received requests, and cases eBay steps into']];
  function cxpKindName(r) { var n = r.n || {}; return r.kind === 'CANCEL' ? 'Cancellation' : r.kind === 'RETURN' ? 'Return' + (n.type ? ' · ' + cxpWords(n.type) : '') : r.kind === 'INR' ? 'Item not received' : 'Case' + (n.type ? ' · ' + cxpWords(n.type) : ''); }
  function cxpWords(s) { return cxStr(s).replace(/_/g, ' ').toLowerCase().replace(/^\w/, function (x) { return x.toUpperCase(); }); }
  function cxpMoney(n) { return n.refund ? (n.currency === 'GBP' || !n.currency ? '£' : n.currency + ' ') + Number(n.refund).toFixed(2) : ''; }
  function cxpDueHot(iso) { var t = Date.parse(iso); return isFinite(t) && t - Date.now() < 24 * 36e5; }
  /* 14 Dec 2026: a date more than a day behind us is not "due within 24 hours" — those are cases eBay holds with no
     decision (or returns eBay never closed). They are counted and labelled apart, so the red count is only what is
     really due now (it read "5 due" when 4 of them were eBay cases from Aug–Nov). */
  function cxpOverdue(iso) { var t = Date.parse(iso); return isFinite(t) && Date.now() - t > 24 * 36e5; }
  function cxpLoad() {
    cxEbLoad();
    return api('csPostOrderBoard', { days: 60 }).then(function (d) { CXP.data = d; cxpPaint(); })
      .catch(function (e) { setHTML('cxPo', '<div class="cx-hint">eBay cancellations, returns and disputes did not load: ' + esc((e && e.message) || e) + '</div>'); });
  }
  /* 11 Dec (owner): eBay's own messages (sender eBay) across all accounts — a folded box: counts on the summary, the
     list only when opened, so the page stays light. Each line opens that account's eBay inbox in a new tab. */
  var CXEB = { data: null, acct: 'ALL', kind: null };
  function cxEbLoad() {
    return api('csEbayNotices', { days: 3 }).then(function (d) { CXEB.data = d; cxEbPaint(); })
      .catch(function (e) { setHTML('cxEb', '<div class="cx-hint">eBay’s messages did not load: ' + esc((e && e.message) || e) + '</div>'); });
  }
  function cxEbKind(s) {
    s = String(s || '');
    return /negative|neutral|feedback/i.test(s) ? ['Feedback', 'warn'] : /return|refund|dispute|case|inquiry|item not received|INR/i.test(s) ? ['Case', 'bad'] : /policy|violation|restrict|suspend|defect|below standard|warning/i.test(s) ? ['Policy', 'bad'] : /payout|funds|payment|fee|invoice/i.test(s) ? ['Money', ''] : /sold|order|shipped|dispatch|tracking|label/i.test(s) ? ['Order', 'ok'] : /promot|offer|coupon|listing|best match|insights|tips/i.test(s) ? ['Promo', ''] : ['Notice', ''];
  }
  function cxEbPaint() {
    var d = CXEB.data, box = $('cxEb'); if (!d || !box) { return; }
    var rows = d.rows || [], accts = d.accounts || [];
    var unread = rows.filter(function (r) { return !r.read; }).length;
    var shown = CXEB.acct === 'ALL' ? rows : rows.filter(function (r) { return r.account === CXEB.acct; });
    var kinds = {}; shown.forEach(function (r) { var k = cxEbKind(r.subject)[0]; kinds[k] = (kinds[k] || 0) + 1; });
    if (CXEB.kind) { shown = shown.filter(function (r) { return cxEbKind(r.subject)[0] === CXEB.kind; }); }
    var h = '<details class="cx-ebbox"><summary><span class="t">eBay’s own messages</span><span class="n">' + rows.length + ' in ' + d.days + ' days' + (unread ? ' · <b class="u">' + unread + ' unread</b>' : '') + '</span>' +
      '<span class="ch">' + accts.map(function (a) { return '<span class="cx-pill' + (a.unread ? ' warn' : '') + '">' + esc(a.account) + ' ' + a.n + '</span>'; }).join('') + '</span><span class="tog"></span></summary>';
    h += '<div class="body"><div class="cx-chips" style="margin:6px 0 8px"><span class="cx-chip' + (CXEB.acct === 'ALL' ? ' on' : '') + '" data-cxeb-acct="ALL">All accounts</span>' + accts.map(function (a) { return '<span class="cx-chip' + (CXEB.acct === a.account ? ' on' : '') + '" data-cxeb-acct="' + esc(a.account) + '">' + esc(a.account) + ' · ' + a.n + '</span>'; }).join('') +
      '<span class="cx-rw" style="display:flex;gap:4px;flex-wrap:wrap">' + ['Case', 'Feedback', 'Policy', 'Money', 'Order', 'Promo', 'Notice'].filter(function (k) { return kinds[k]; }).map(function (k) { return '<span class="cx-chip' + (CXEB.kind === k ? ' on' : '') + '" data-cxeb-kind="' + k + '">' + k + ' · ' + kinds[k] + '</span>'; }).join('') + '</span></div>';
    if (!shown.length) { h += '<div class="cx-hint" style="padding:0 0 4px">No messages from eBay in the last ' + d.days + ' days' + (CXEB.acct === 'ALL' ? '' : ' on ' + esc(CXEB.acct)) + '.</div>'; }
    else {
      var day = '';
      h += '<div class="cx-eblist">';
      shown.slice(0, 120).forEach(function (r) {
        var dk = cxlDayKey(r.at); if (dk !== day) { day = dk; h += '<div class="cx-dayline"><span>' + esc(cxlDayName(r.at)) + '</span></div>'; }
        var k = cxEbKind(r.subject);
        var subj = String(r.subject || '').replace(/&apos;|&#39;/g, '’').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
        /* 11 Dec (owner): a notice about a cancellation / return / request / case opens that record HERE (the eBay boxes
           above, details and decisions), no eBay login needed; the rest still open eBay's inbox */
        var inner = '<span class="w">' + esc(cxlTime(r.at)) + '</span><span class="cx-pill' + (k[1] ? ' ' + k[1] : '') + '">' + k[0] + '</span><span class="a">' + esc(r.account) + '</span><span class="s">' + esc(subj || '(no subject)') + '</span>' + (r.item_id ? '<span class="i">item ' + esc(r.item_id) + '</span>' : '');
        if (r.case_id) {
          h += '<a class="cx-ebrow here' + (r.read ? '' : ' unread') + '" data-cx-po="' + esc(r.case_id) + '" data-cx-pobox="' + esc(r.case_box || '') + '" title="opens this record on the page: everything eBay holds on it, and the decisions">' + inner +
            '<span class="cx-pill ' + (r.case_open ? 'bad' : 'ok') + '" style="margin-left:auto;flex:none">' + (r.case_kind === 'CANCEL' ? 'cancellation' : r.case_kind === 'RETURN' ? 'return' : r.case_kind === 'INR' ? 'not received' : 'case') + ' · ' + (r.case_open ? 'OPEN' : 'closed') + ' · open here ▸</span></a>';
        } else {
          h += '<a class="cx-ebrow' + (r.read ? '' : ' unread') + '" href="https://mesg.ebay.co.uk/mesgweb/ViewMessages/0" target="_blank" rel="noopener" title="opens eBay messages in a new tab">' + inner + '</a>';
        }
      });
      h += '</div>';
      if (shown.length > 120) { h += '<div class="cx-hint" style="padding:6px 0 0">' + (shown.length - 120) + ' older messages not shown.</div>'; }
    }
    var linked = rows.filter(function (r) { return r.case_id; }).length;
    h += '<div class="cx-hint" style="padding:8px 0 0">Headers as eBay delivers them to each account’s inbox, read by the Engine’s 2-minute watch since 11 Dec. ' + (linked ? '<b>' + linked + '</b> of them are about a cancellation, return, request or case the Engine holds: those open here, on the page. ' : '') + 'The rest open eBay’s inbox.</div></div></details>';
    box.innerHTML = h;
  }
  /* 14 Dec 2026 (owner): "if eBay has already stepped in and we wait for its decision, don't call it Open — say Pending
     eBay decision, so it is clear where it stands". An eBay case (eBay has stepped in) that waits on eBay, not on us */
  function cxpWithEbay(r) { return r.kind === 'CASE' && r.open && /^(OPEN|WAITING_CS|OTHER|PENDING)$/i.test(cxStr(r.status || (r.n || {}).status)); }
  function cxpPast(iso) { var t = Date.parse(iso); if (!isFinite(t)) { return ''; } var d = Math.floor((Date.now() - t) / 864e5); return d >= 1 ? d + (d === 1 ? ' day' : ' days') + ' past' : 'past'; }
  /* the team's Done mark: the open list leaves out what is marked done (it waits under Done) */
  function cxpActive(r) { return r.open && !r.done; }
  function cxpRec(r, inCard) {
    var n = r.n || {}, open = r.open, due = n.respond_by || '', ebay = cxpWithEbay(r), over = open && due && cxpOverdue(due);
    var dueLbl = r.kind === 'RETURN' ? 'respond by' : r.kind === 'CANCEL' ? 'respond by' : 'resolve by';
    var st = ebay ? '<span class="st ebay" title="eBay has stepped in: the decision is eBay’s, nothing waits on us">Pending eBay decision</span>'
      : '<span class="st' + (open ? ' open' : '') + '">' + esc(cxpWords(r.status || n.status || '')) + '</span>';
    var dueH = open && due
      ? '<span class="due' + (!over && cxpDueHot(due) ? ' hot' : '') + '"><span class="mute">' + dueLbl + '</span> <b>' + esc(cxUk(due)) + '</b>' +
        (over ? '<br><span style="color:#f0b429;font-weight:600">' + esc(cxpPast(due)) + (ebay ? '' : ', still open') + '</span>' : '') + '</span>'
      : '<span class="due"><span class="mute">requested</span> ' + esc(cxUk(n.requested || r.opened_at)) + '</span>';
    /* the reason and the buyer's own words sit under the item (their own column read "—" on every case) */
    var why = [cxpWords(n.reason), n.comment ? '“' + n.comment.slice(0, 140) + '”' : ''].filter(Boolean).join(' — ');
    var sub = ['buyer ' + (r.buyer || n.buyer || ''), (r.order_id || n.order) ? 'order ' + (r.order_id || n.order) : '', why].filter(Boolean).join(' · ');
    var note = r.done ? '<br><span class="cxp-note">Done ✓ by ' + esc(r.done.by || '?') + (r.done.at ? ' · ' + esc(cxUk(r.done.at)) + ' UK' : '') + '</span>'
      : r.back && open ? '<br><span class="cxp-note warn">Back on the list: eBay moved it on (' + esc(cxpWords(r.back.was)) + ' → ' + esc(cxpWords(r.status)) + ') after ' + esc(r.back.by || '?') + ' marked it done</span>' : '';
    var acts = '<span class="cx-box sm">' + (CXP.openRec[r.case_id] ? 'Hide details' : 'See details') + '</span>' +
      (r.done ? '<span class="cx-box sm" data-cxp-undone="' + esc(r.case_id) + '" title="Back to the Open list">Bring back</span>'
        : open ? '<span class="cx-box sm dn" data-cxp-done="' + esc(r.case_id) + '" title="Handled: it moves off the Open list (nothing goes to eBay). It comes back by itself if eBay moves it on.">Done ✓</span>' : '');
    var tk = cxpTickable(r) ? '<label class="cxp-tk" title="Tick it, then Done ✓ (or Bring back) for every ticked record at once"><input type="checkbox" data-cxp-tick="' + esc(r.case_id) + '"' + (CXP.tick[r.case_id] ? ' checked' : '') + '></label>' : '';
    return '<div class="cxp-rec' + (CXP.openRec[r.case_id] ? ' on' : '') + (r.done ? ' done' : '') + '" data-cxp-rec="' + esc(r.case_id) + '"><div class="cxp-line" data-cxp-det="' + esc(r.case_id) + '">' +
      '<div>' + tk + st + '<div class="mute" style="margin-top:2px">' + esc(cxpKindName(r)) + '</div></div>' +
      '<div>' + dueH + '</div>' +
      '<div class="it">' + (r.image ? '<img src="' + esc(r.image) + '" alt="">' : '') + '<span>' + (r.title ? esc(r.title) : 'item ' + esc(r.item_id || n.item || '')) + '<br><span class="mute">' + esc(sub) + '</span>' + note + '</span></div>' +
      '<div><b>' + esc(cxpMoney(n) || '—') + '</b><div class="mute">' + esc(r.account || '') + '</div></div>' +
      '<div class="acts">' + acts + '</div>' +
      '</div><div class="cxp-slot">' + (CXP.openRec[r.case_id] && CXP.det[r.case_id] ? cxpDetailHtml(CXP.det[r.case_id]) : '') + '</div></div>';
  }
  /* 14 Dec 2026 (owner): Done ✓ moves the record off the Open list at once; the Engine keeps it (who, when), and Bring back
     returns it. Nothing goes to eBay */
  function cxpDone(id, done) {
    var r = ((CXP.data || {}).rows || []).filter(function (x) { return x.case_id === id; })[0]; if (!r) { return; }
    var was = { done: r.done, back: r.back };
    r.done = done ? { by: 'you', at: '' } : null; r.back = null; delete CXP.tick[id]; cxpPaint();
    api('csPostOrderDone', { case_id: id, done: !!done }).then(function (res) {
      r.done = res && res.done ? res.done : null; cxpPaint();
      toast(done ? 'Done ✓ — off the Open list (it waits under Done; Bring back returns it)' : 'Back on the Open list');
    }).catch(function (e) { r.done = was.done; r.back = was.back; cxpPaint(); toast('Not saved: ' + ((e && e.message) || e)); });
  }
  /* Done ✓ / Bring back for every ticked record in one press: they move at once, then the Engine's answer is shown —
     a record it could not mark goes back where it was, and the toast says how many */
  function cxpDoneMany(ids, done) {
    var rows = ((CXP.data || {}).rows || []).filter(function (x) { return ids.indexOf(x.case_id) >= 0; });
    if (!rows.length) { return; }
    var was = rows.map(function (r) { return { r: r, done: r.done, back: r.back }; });
    rows.forEach(function (r) { r.done = done ? { by: 'you', at: '' } : null; r.back = null; delete CXP.tick[r.case_id]; });
    cxpPaint();
    api('csPostOrderDone', { case_ids: rows.map(function (r) { return r.case_id; }), done: !!done }).then(function (res) {
      var miss = (res && res.missing) || [];
      was.forEach(function (w) { if (miss.indexOf(w.r.case_id) >= 0) { w.r.done = w.done; w.r.back = w.back; } else { w.r.done = done ? (res && res.done) || { by: 'you', at: '' } : null; } });
      cxpPaint();
      var n = rows.length - miss.length;
      toast((done ? 'Done ✓ — ' + n + ' off the Open list (they wait under Done)' : n + ' back on the Open list') + (miss.length ? ' · ' + miss.length + ' NOT saved (no longer on file)' : ' ✓'));
    }).catch(function (e) { was.forEach(function (w) { w.r.done = w.done; w.r.back = w.back; }); cxpPaint(); toast('Not saved — nothing changed: ' + ((e && e.message) || e)); });
  }
  /* 13 Dec 2026 (owner): "Approved refunds · 11:30 PM" — every night at 23:30 UK the Engine pulls every Midnight Return
     Tasks row marked Approved into its own box (one entry per case ID, for ever). The owner picks Full or Partial £x
     on each row (click boxes, never dropdowns) and presses Send; only then does eBay get the refund. A case already
     sent shows in the day's table and can never be taken again. Management only; hidden for everyone else. */
  /* 16 Dec 2026: ftick = the ticks on FINISHED rows (for one Done — kept apart from the Send ticks, which only ever hold
     rows that can be sent); res = the answer of the last Send / Done, kept on screen; ep = bumped by every press, so a
     read that left before the press can never paint the old state back over it (the "goes back" the owner saw) */
  var CXAR = { data: null, pick: {}, amt: {}, busy: false, msg: '', showCleared: false, sheetAll: false, dec: {}, tick: {}, bulkAmt: '', bulkUnit: '%', ftick: {}, res: null, ep: 0 };
  /* 14 Dec 2026: after Approve / Disapprove the Engine writes the sheet behind the screen — the box reads itself every 3 s
     until that row's write is finished (or failed), then says which */
  function cxArPollDecide(id, decision) {
    var n = 0;
    var tick = function () {
      if (!$('cxAr')) { return; }
      n++;
      var ep = CXAR.ep;
      api('csRefundBox', {}).then(function (r) {
        if (ep === CXAR.ep) { CXAR.data = r; }
        var x = (((r.sheet || {}).rows) || []).filter(function (y) { return String(y.id) === String(id); })[0];
        var over = !x || !x.pending || n >= 60;
        if (over) {
          delete CXAR.dec[id];
          if (x && x.err) { toast('Not written on the sheet: ' + x.err); }
          else if (x && !x.pending) { toast((decision === 'DISAPPROVE' ? 'Disapproved' : 'Approved') + ' — written on the Midnight sheet, ' + (x.tab ? x.tab + ' ' : '') + 'row ' + x.row); }
          else if (!x) { toast('Done — the row has moved on (refresh if it does not show)'); }
          else { toast('The sheet is still busy. Your decision is kept and the Engine writes it by itself'); }
        }
        cxArPaint();
        if (!over) { setTimeout(tick, n < 25 ? 3000 : 15000); }
      }).catch(function () { if (n < 25) { setTimeout(tick, 3000); } else { delete CXAR.dec[id]; cxArPaint(); } });
    };
    setTimeout(tick, 2500);
  }
  /* 14 Dec 2026 (owner: "the Midnight sheet's return cases don't show in the portal"): the sheet's open rows that
     have no decision yet, as the hourly watch last read them — what each one waits for and how long eBay gives */
  /* 2 Jan 2027: the box holds rows of this month's tab and last month's, so a row number is said with its tab */
  function cxArRow(x) { return (x.tab ? esc(x.tab) + ' ' : '') + 'row ' + esc(x.row_no != null ? x.row_no : x.row); }
  function cxArLeft(hrs) { if (hrs == null) { return ''; } if (hrs < 0) { return 'passed'; } return hrs < 48 ? hrs + ' h left' : Math.floor(hrs / 24) + ' days left'; }
  function cxArSheetHtml(sh) {
    var rows = (sh && sh.rows) || [];
    /* from 1: a 0 here read as "no rank" and sank the urgent rows. 14 Dec 2026: the rows still waiting for a decision come
       first — they are what the Approve / Disapprove presses are for; the approved ones follow */
    var ord = { URGENT: 1, PENDING: 2, REVIEW: 3, APPROVED: 4, DISAPPROVED: 5 };
    var lst = rows.slice().sort(function (a, b) { var d1 = (ord[a.state] || 9) - (ord[b.state] || 9); if (d1) { return d1; } var ha = a.hours == null ? 1e9 : a.hours, hb = b.hours == null ? 1e9 : b.hours; return ha - hb; });
    var und = rows.filter(function (x) { return x.state === 'URGENT' || x.state === 'PENDING'; }).length, urg = rows.filter(function (x) { return x.state === 'URGENT'; }).length;
    var h = '<div style="margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,.08)"><div style="font-weight:700;font-size:13px">On the Midnight sheet' + (sh.tab ? ' (' + esc(sh.tab) + (/ \+ /.test(sh.tab) ? ' tabs)' : ' tab)') : '') + ', waiting for the team’s Approved / Disapproved: ' + und +
      (urg ? ' · <span style="color:#f85149">' + urg + ' urgent</span>' : '') + '<span class="mute" style="font-weight:400"> · read from the sheet ' + esc(cxUk(sh.at)) + ' UK, every hour · Approve / Disapprove here writes the sheet too · the Engine refunds only Approved rows, on your Send in this box</span></div>';
    if (!lst.length) { return h + '<div class="mute" style="padding:4px 0">Every open row on the sheet has a decision.</div></div>'; }
    h += '<table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px"><thead><tr style="text-align:left;color:#8b949e"><th style="padding:4px">Row</th><th>Account · case</th><th>Product · reason</th><th>eBay refund deadline</th><th style="padding-right:12px">Where it stands</th><th style="min-width:200px">Your pick · written on the sheet</th></tr></thead><tbody>';
    lst.slice(0, CXAR.sheetAll ? lst.length : 8).forEach(function (x) {
      var isOrd = /^\d{2}-\d{5}-\d{5}$/.test(String(x.id || ''));
      var busy = x.pending || CXAR.dec[x.id];
      var st = busy ? ['Writing “' + ((busy.decision || busy) === 'DISAPPROVE' ? 'Disapproved' : 'Approved') + '” on the sheet…' + (x.pending && x.pending.tries ? ' The sheet is busy; your decision is kept and written as soon as it is free.' : ''), '#58a6ff']
        : x.state === 'URGENT' ? ['Decide now — eBay deadline in ' + x.hours + ' h', '#f85149']
        : x.state === 'REVIEW' ? ['A person checks it: ' + (x.why || 'see the sheet'), '#f85149']
        : x.state === 'APPROVED' ? ['Approved — joins this box at 23:30 UK (or press Pull now)', '#3fb950']
        : x.state === 'DISAPPROVED' ? ['Disapproved — no refund', '#8b949e']
        : ['Waiting for Approved / Disapproved', '#f0b429'];
      /* 14 Dec 2026 (owner): Approve / Disapprove right here — the Engine writes the word in the sheet's APPROVAL cell (the
         tab's own dropdown spelling) and this row shows it. No money moves: an approved row still goes to eBay only on
         Send in this box at 23:30 UK */
      var isA = x.state === 'APPROVED' || /^APPROVED/i.test(String(x.approval || '')), isD = x.state === 'DISAPPROVED' || /^DISAPPROVED/i.test(String(x.approval || ''));
      var pick = busy ? '<span class="mute">…</span>'
        : '<span class="cx-box sm" data-ar-dec="APPROVE" data-id="' + esc(x.id) + '" data-row="' + esc(x.row) + '" style="white-space:nowrap;' + (isA ? 'background:#238636;border-color:#238636;color:#fff' : 'border-color:#3fb950;color:#3fb950') + '">' + (isA ? '✓ Approved' : 'Approve') + '</span> ' +
          '<span class="cx-box sm" data-ar-dec="DISAPPROVE" data-id="' + esc(x.id) + '" data-row="' + esc(x.row) + '" style="white-space:nowrap;' + (isD ? 'background:#6e7681;border-color:#6e7681;color:#fff' : '') + '">' + (isD ? '✓ Disapproved' : 'Disapprove') + '</span>';
      var by = x.by ? '<div class="mute">' + esc((isD ? 'Disapproved' : 'Approved') + ' here by ' + x.by + (x.decided_at ? ' · ' + cxUk(x.decided_at) + ' UK' : '')) + '</div>' : (x.approval ? '<div class="mute">sheet says: ' + esc(x.approval) + '</div>' : '');
      var err = x.err ? '<div style="color:#f85149;font-size:12px">Not written on the sheet: ' + esc(x.err) + '</div>' : '';
      h += '<tr style="border-top:1px solid rgba(255,255,255,.06);vertical-align:top"><td style="padding:5px 4px">' + esc(x.row) + (x.tab ? '<div class="mute" style="font-size:10.5px">' + esc(x.tab) + '</div>' : '') + '</td>' +
        '<td><b>' + esc(x.account || '') + '</b> · ' + (isOrd ? 'order ' : 'return ') + esc(x.id) + (x.ebay ? '<div class="mute">eBay: ' + esc(cxpWords(x.ebay)) + '</div>' : '') + '</td>' +
        '<td>' + esc(x.name || '') + (x.reason ? '<div class="mute">' + esc(x.reason) + (x.typ ? ' · ' + esc(x.typ) : '') + '</div>' : '') + '</td>' +
        '<td>' + (x.deadline ? esc(cxUk(x.deadline)) + ' UK<div class="mute">' + esc(cxArLeft(x.hours)) + '</div>' : '<span class="mute">none on record</span>') + '</td>' +
        '<td style="padding-right:12px"><span style="color:' + st[1] + ';font-weight:600">' + esc(st[0]) + '</span>' + by + err + '</td>' +
        '<td>' + pick + '</td></tr>';
    });
    h += '</tbody></table>';
    if (lst.length > 8) { h += '<span class="cx-box sm" id="cxArSheetAll" style="margin-top:6px">' + (CXAR.sheetAll ? 'Show the first 8' : 'Show all ' + lst.length) + '</span>'; }
    return h + '</div>';
  }
  /* 13 Dec 2026 (owner): both boxes (approved refunds, step-in) fold — the arrow on the bar closes and opens each one,
     remembered on this browser; closed, the bar still says what is inside. Each row has "Done ✓" to clear it off the
     page (kept, never deleted; "Cleared (N)" at the bottom brings it back). A row with work still pending (an unsent
     refund, a queued step-in) takes a second press, red, because clearing it means the Engine will not do it. */
  function cxBoxFolded(k) { try { return localStorage.getItem('cx.box.' + k) === '1'; } catch (e) { return false; } }
  function cxBoxSetFold(k, v) { try { localStorage.setItem('cx.box.' + k, v ? '1' : '0'); } catch (e) {} }
  function cxBoxTitle(k, title, summary) {
    var f = cxBoxFolded(k);
    return '<span data-box-fold="' + k + '" title="' + (f ? 'Open this box' : 'Close this box') + '" style="cursor:pointer;user-select:none">' +
      '<span class="cx-box sm" style="padding:3px 12px;margin-right:10px;font-size:12.5px;font-weight:700;letter-spacing:0;text-transform:none;color:#e6edf3;border:1px solid rgba(230,237,243,.55);background:rgba(230,237,243,.08)">' + (f ? '▼ Open' : '▲ Close') + '</span>' + title +
      (f && summary ? '<span style="text-transform:none;letter-spacing:0;font-weight:600;margin-left:10px;color:#c9d1d9">' + summary + '</span>' : '') + '</span>';
  }
  function cxClearedList(key, open, items, label) {
    if (!items.length) { return ''; }
    return '<div style="margin-top:8px"><span class="cx-box sm' + (open ? ' on' : '') + '" id="' + key + '">Cleared (' + items.length + ') ' + (open ? '▴' : '▾') + '</span>' +
      (open ? '<div style="margin-top:6px;font-size:12.5px">' + items.map(label).join('') + '</div>' : '') + '</div>';
  }
  function cxBoxBind(box, repaint) {
    Array.prototype.forEach.call(box.querySelectorAll('[data-box-fold]'), function (el) { el.onclick = function () { var k = el.getAttribute('data-box-fold'); cxBoxSetFold(k, !cxBoxFolded(k)); repaint(); }; });
  }
  function cxClearedRow(main, extra, back) {
    return '<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:4px 0;border-top:1px solid rgba(255,255,255,.05)"><span>' + main + ' <span class="mute">' + extra + '</span></span>' + back + '</div>';
  }
  /* 16 Dec 2026 (owner: "after clicking, the page changes things, then goes back and shows the same again — it blinks;
     make it smoother, faster"): each box was redrawn as a NEW card carrying the page's entrance animation (.enter:
     invisible, then a 0.55 s slide-in) after every press AND on every 2.5–3 s poll while anything was running — the
     whole box vanished and slid back in, again and again. The card is now made once and only its inside is replaced,
     and only when what it shows has changed. (Every handler is still bound again after each paint.) */
  function cxBoxPut(box, border, inner) {
    var bd = box._cxBd;
    if (!bd || !box.contains(bd)) {
      box.innerHTML = '<div class="card enter d2" style="margin-bottom:14px;border:1px solid ' + border + '"><div class="bd"></div></div>';
      bd = box._cxBd = box.querySelector('.bd'); box._cxH = null;
    }
    if (box._cxH !== inner) { bd.innerHTML = inner; box._cxH = inner; return true; }
    return false;
  }
  /* the answer to a press, kept on the box until closed: a headline, one line per row (✓ green, ✗ red, ⚠ amber, … blue) */
  function cxResHtml(res, closeId, extra) {
    if (!res) { return ''; }
    var lines = res.lines || [], bad = lines.some(function (l) { return l.k === 'no'; }), run = lines.some(function (l) { return l.k === 'run'; });
    var mark = { ok: '✓ ', no: '✗ ', wn: '⚠ ', run: '', info: '' };
    return '<div class="cxr-res' + (run ? ' run' : bad ? ' bad' : '') + '"><div class="hd"><b>' + esc(res.title || '') + '</b>' + (res.sub ? '<span class="mute">' + esc(res.sub) + '</span>' : '') + '<span class="g"></span>' + (extra || '') +
      '<span class="cx-box sm" id="' + closeId + '">✕ Close</span></div>' +
      lines.map(function (l) { return '<div class="ln ' + (l.k || 'info') + '">' + (l.k === 'run' ? '<span class="cx-spin"></span>' : esc(mark[l.k] || '')) + l.h + '</div>'; }).join('') + '</div>';
  }
  var CXAR_ST = { AWAITING: ['Waiting for you', '#f0b429'], FAILED: ['eBay refused — press again to retry', '#f85149'], ALREADY: ['eBay already refunded — Send only records it', '#8b949e'], BLOCKED: ['Check failed — not sendable', '#f85149'], SENDING: ['Sending…', '#58a6ff'], CHECK: ['Unclear — a person checks eBay', '#f85149'], SENT: ['Refunded', '#3fb950'], ALREADY_DONE: ['Recorded: eBay had refunded it', '#3fb950'], CLOSED_ON_EBAY: ['Closed on eBay — nothing sent', '#8b949e'],
    INR: ['Buyer opened an Item Not Received request — not sendable', '#f85149'], REMOVED: ['Removed — no refund', '#8b949e'],
    DISAPPROVED: ['Disapproved on the Midnight sheet — left out of Send', '#8b949e'] };
  /* 17 Dec 2026 (owner, "Fix it here" — Midnight row 194 was set to Disapproved after it reached this box and was still
     offered for Send): the sheet is read every hour and again at the press; a row it no longer says Approved is taken out */
  function cxArDisLabel(r) { return /no longer says Approved/i.test(r.note || '') ? 'No longer Approved on the Midnight sheet — left out of Send' : CXAR_ST.DISAPPROVED[0]; }
  /* 17 Dec 2026 (owner, on Midnight row 194: "this buyer also opened an Item Not Received case, so the refund failed —
     watch it till the last moment; if the buyer opened one, highlight the row on screen with your message"): the row's
     message, from the request the Engine found on the order (read live every hour and again at Send) */
  function cxArInrMsg(r) {
    var x = r.inr || {}, opened = x.opened ? ', opened ' + cxUk(x.opened) + ' UK' : '', st = x.status ? ' (' + String(x.status).replace(/_/g, ' ').toLowerCase() + ')' : '';
    var head = !x.id ? 'eBay refused the refund: a case is open on this order — the buyer’s Item Not Received request, or an eBay case.'
      : x.kind === 'CASE' ? 'The buyer’s Item Not Received request went to eBay as a case — case <b>' + esc(x.id) + '</b>' + esc(opened + st) + '. eBay decides it.'
      : 'The buyer opened an Item Not Received request on eBay — request <b>' + esc(x.id) + '</b>' + esc(opened + st) + (x.escalated ? ', now with eBay' : '') + '.';
    return '🔴 ' + head + ' eBay takes no refund on this order while it is open, so this row is left out of Send.' +
      (x.kind === 'INR' && !x.escalated ? ' If the parcel never arrived, the “Ask eBay to step in” box has a <b>Refund the buyer</b> button on that request.' : '') +
      ' When eBay closes it, this row comes back by itself. <b>Remove</b> takes it off for good (no refund).' +
      (x.at ? ' <span class="mute">· checked ' + esc(cxUk(x.at)) + ' UK</span>' : '');
  }
  function cxArLoad(pull) {
    var box = $('cxAr'); if (!box) { return; }
    if (pull) { CXAR.msg = 'Pulling the approved rows from the sheet and reading eBay…'; cxArPaint(); }
    /* 16 Dec 2026: a pull reads the Midnight sheet and eBay for every approved row (~30 s for six rows) — the page's write
       call gives up at 15 s and said "did not answer in time" while the pull went on; it gets two minutes now */
    var ep = CXAR.ep;
    return (pull ? cxEng('csRefundBox', { pull: true }, 120000) : api('csRefundBox', {})).then(function (r) { if (!pull && ep !== CXAR.ep) { return; } CXAR.data = r; if (pull) { CXAR.msg = ''; } cxArPaint(); if (pull) { cxArReconRun(true); } }).catch(function (e) { if (pull) { CXAR.msg = 'Pull failed: ' + ((e && e.message) || e); cxArPaint(); } else if (!CXAR.data) { box.innerHTML = ''; } });
  }
  /* the two-sheet check, now (read-only: nothing goes to eBay, neither sheet is written). It reads the Midnight tab and
     the eight RETURNS & REFUNDS tabs one at a time, and eBay, so it gets a minute and a half instead of a page read's few
     seconds. After a Pull now it runs by itself (quiet = no toast unless something is missed). */
  function cxArReconRun(quiet) {
    if (CXAR.rcBusy) { return; }
    CXAR.rcBusy = true; cxArPaint();
    var ep = CXAR.ep;
    cxEng('csRefundBox', { recon: true }, 90000).then(function (r) {
      CXAR.rcBusy = false; if (r && ep === CXAR.ep) { CXAR.data = r; } else if (r && CXAR.data) { CXAR.data.recon = r.recon; } cxArPaint();
      var b = cxArReconBad(r && r.recon);
      if (b || !quiet) { toast(b ? b + ' approved refund' + (b > 1 ? 's are' : ' is') + ' not in the box — listed red' : 'Both sheets checked — nothing missed'); }
    }).catch(function (e) { CXAR.rcBusy = false; cxArPaint(); if (!quiet) { toast('Check failed: ' + ((e && e.message) || e)); } });
  }
  /* 19 Dec 2026: a stopped row whose refund call went to eBay unanswered is not offered again — the box's next read
     records what eBay shows (the Engine refuses it until then) */
  function cxArSendable(r) { return r.status === 'AWAITING' || r.status === 'FAILED' || r.status === 'ALREADY' || (r.status === 'SENDING' && r.stale && !r.posting_at); }
  /* 16 Dec 2026 (owner, after Midnight rows 190/192/193 were never picked up: "whatever we put on the Midnight sheet or
     on the RETURNS & REFUNDS sheet, pick it up and show it on the portal — never miss one"): the Engine checks BOTH sheets
     every hour. Every Midnight row is in one bucket; every refund written on a RETURNS tab is on the Midnight sheet or
     refunded on eBay already. A missed one is red here (and Management gets a bell); an approved refund taken off this box
     while eBay still shows it unrefunded is red with "Bring back". */
  function cxArReconBad(rc) { return rc ? (rc.missed || []).length + (rc.cleared_open || []).length : 0; }
  function cxArReconHtml(rc) {
    if (!rc) { return '<div class="cxar-rc"><div class="ln"><b>Refund check · both sheets</b> <span class="mute">— not run yet</span> · <span class="cx-box sm" id="cxArRecon">' + (CXAR.rcBusy ? 'Checking…' : 'Check now') + '</span></div></div>'; }
    var m = rc.mid || {}, t = rc.ret || {}, missed = rc.missed || [], co = rc.cleared_open || [], rv = rc.review || [], wr = rc.waiting_return || [], er = rc.errors || [];
    var mMiss = missed.filter(function (x) { return x.src === 'MIDNIGHT'; }).length, rMiss = missed.length - mMiss;
    var pl = function (x, one, many) { return x + ' ' + (x === 1 ? one : many); };
    var verdict = function (x, extra) { return x ? '<span class="no">' + x + ' missed</span>' : (extra ? '' : '<span class="ok">0 missed ✓</span>'); };
    var h = '<div class="cxar-rc' + (cxArReconBad(rc) ? ' bad' : '') + '">' +
      '<div class="ln"><b>Refund check · both sheets</b> <span class="mute">— every hour' + (rc.at ? ' · last ' + esc(cxUk(rc.at)) + ' UK' : '') + '</span> <span class="cx-box sm" id="cxArRecon" style="margin-left:6px">' + (CXAR.rcBusy ? 'Checking…' : 'Check now') + '</span></div>' +
      '<div class="ln">Midnight Return Tasks <b>' + esc(rc.tab || '') + '</b> · ' + pl(m.rows || 0, 'row', 'rows') + ': ' + (m.team || 0) + ' finished by the team · ' + (m.engine || 0) + ' refunded by the Engine · ' + (m.box || 0) + ' in this box · ' + (m.waiting || 0) + ' waiting for Approved / Disapproved' +
        (m.disapproved ? ' · ' + m.disapproved + ' disapproved' : '') + (m.review ? ' · <span class="wn">' + pl(m.review, 'needs', 'need') + ' a person</span>' : '') +
        (co.length ? ' · <span class="no">' + co.length + ' approved but taken off this box, not refunded</span>' : '') + (m.removed ? ' · ' + m.removed + ' removed from this box (no refund)' : '') + ' · ' + verdict(mMiss) + '</div>' +
      '<div class="ln">RETURNS &amp; REFUNDS · ' + pl(t.refunds || 0, 'refund', 'refunds') + ' written on ' + (t.tabs || 0) + ' tabs: ' + (t.on_mid || 0) + ' on the Midnight sheet · ' + (t.paid || 0) + ' refunded on eBay directly' +
        (t.open_return ? ' · ' + t.open_return + ' waiting for an open eBay return' : '') + (t.unchecked ? ' · <span class="wn">' + t.unchecked + ' not checked yet (next hour)</span>' : '') + ' · ' + verdict(rMiss) + '</div>';
    co.forEach(function (c) {
      h += '<div class="it red"><span>⏰ Midnight ' + cxArRow(c) + ' · <b>' + esc(c.account) + '</b> · ' + esc(c.id) + (cxEarn(c) != null ? ' · <span title="' + esc(cxEarnTip(c, c.amount)) + '">' + cxArMoney(cxEarn(c)) + ' order earning</span>' : c.amount ? ' · <span title="' + esc(cxEarnTip(c, c.amount)) + '">order earning not known yet</span>' : '') + (c.deadline ? ' · eBay refund-by ' + esc(cxArDayName(c.deadline)) + ', ' + esc(cxArClock(c.deadline)) + ' UK' : '') +
        ' — approved, but taken off this box with Done ✓ ' + esc(cxUk(c.cleared_at)) + ' UK; eBay shows it NOT refunded</span><span class="cx-box sm" data-ar-back="' + esc(c.id) + '">Bring back</span></div>';
    });
    missed.forEach(function (x) {
      h += '<div class="it red"><span>⚠ ' + (x.src === 'MIDNIGHT' ? 'Midnight ' + cxArRow(x) : 'RETURNS &amp; REFUNDS · ' + esc(x.tab) + ' row ' + esc(x.row)) + ' · <b>' + esc(x.account || '') + '</b> · ' + esc(x.id || '(no ID)') + (x.amount ? ' · ' + cxArMoney(x.amount) : '') + ' — ' + esc(x.why) + '</span></div>';
    });
    rv.forEach(function (x) {
      h += '<div class="it amb"><span>Needs a person · ' + (x.src === 'MIDNIGHT' ? 'Midnight ' + cxArRow(x) : 'RETURNS &amp; REFUNDS · ' + esc(x.tab || '') + ' row ' + esc(x.row)) + ' · <b>' + esc(x.account || '') + '</b> · ' + esc(x.id || '') + ' — ' + esc(x.why) + '</span></div>';
    });
    er.forEach(function (e) { h += '<div class="it amb"><span>⚠ ' + esc(e) + '</span></div>'; });
    if (wr.length) { h += '<div class="ln mute" title="' + esc(wr.map(function (x) { return x.tab + ' row ' + x.row + ' · ' + x.id + ' — ' + x.why; }).join('\n')) + '" style="cursor:help">' + pl(wr.length, 'refund', 'refunds') + ' on RETURNS &amp; REFUNDS wait for an eBay return still open — they reach the Midnight sheet when the parcel is back</div>'; }
    return h + '</div>';
  }
  /* 15 Dec 2026 (owner: "the date by when each refund must be given was showing until this morning — bring it back";
     "tick boxes, a Full refund for all and a Partial for all, and ONE Send"): the rows stand under the day eBay wants
     the refund by (today first, each with its hours left), orders last (eBay sets no date on an order refund). A tick
     on each row, Tick all / tick a day, "Full refund — all ticked" or "Partial — all ticked" (a % of each refund or £
     each), then one Send for every ticked row. The Send answers at once and eBay's answers fill in row by row. */
  var CXAR_FIN = ['SENT', 'ALREADY_DONE', 'CLOSED_ON_EBAY'];
  /* the order-refund address was fixed at this moment — a 404 "not found" before it is the old fault, not a new one */
  var CXAR_FIX_AT = Date.parse('2026-12-15T01:00:00Z');
  function cxArDayKey(iso) { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso)); } catch (e) { return String(iso || '').slice(0, 10); } }
  function cxArDayName(iso) { try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso)); } catch (e) { return String(iso || '').slice(0, 10); } }
  function cxArDayShort(iso) { try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short' }).format(new Date(iso)); } catch (e) { return ''; } }
  function cxArClock(iso) { try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); } catch (e) { return ''; } }
  function cxArHrs(iso) { var t = Date.parse(iso || ''); return isFinite(t) ? Math.floor((t - Date.now()) / 36e5) : null; }
  function cxArWhen(iso) {
    var k = cxArDayKey(iso), t = cxArDayKey(new Date().toISOString()), m = cxArDayKey(new Date(Date.now() + 864e5).toISOString());
    return k === t ? 'today' : k === m ? 'tomorrow' : k < t ? 'passed' : '';
  }
  function cxArLeftHtml(iso) {
    var h = cxArHrs(iso); if (h == null) { return ''; }
    if (h < 0) { return '<span class="cxar-left bad">deadline passed</span>'; }
    return '<span class="cxar-left' + (h < 24 ? ' bad' : h < 48 ? ' warn' : '') + '">' + (h < 1 ? 'under 1 h left' : h < 48 ? h + ' h left' : Math.floor(h / 24) + ' days left') + '</span>';
  }
  function cxArMoney(v) { return '£' + (Number(v) || 0).toFixed(2); }
  /* 16 Dec 2026 (owner): a cancellation the Engine accepted is ORANGE on the order sheet; the team's own mark stays yellow */
  function cxCancColour(b) { return /orange/i.test(String((b && b.mark) || '')) ? 'orange' : 'yellow'; }
  /* 16 Dec 2026 (owner: "don't show me the product's total price — show its ORDER EARNING, wherever you show a price"):
     order earning = the order total less eBay's fees on the sale (the RETURNS sheet's PRODUCT ORDER EARNING), sent by the
     Engine on every row; null until eBay's fees have landed. What the buyer gets back stays in the hover. A partial
     refund costs only what it gives back, so its share is the smaller of the two. */
  function cxEarn(r) { return r && r.earning != null && r.earning !== '' && isFinite(Number(r.earning)) ? Number(r.earning) : null; }
  function cxEarnShare(r, paid) { var e = cxEarn(r); return e == null ? null : (paid != null ? Math.max(0, Math.min(e, Number(paid) || 0)) : e); }
  function cxEarnTip(r, paid) {
    var e = cxEarn(r), tot = Number(r && r.order_total) || 0, give = paid != null ? Number(paid) || 0 : Number(r && (r.ebay_amount || r.amount)) || 0;
    return (e != null ? 'Order earning ' + cxArMoney(e) + (tot > 0 ? ' = order total ' + cxArMoney(tot) + ' − eBay fees ' + cxArMoney(tot - e) : '') : 'Order earning not known yet — eBay’s fees on this sale are not in') +
      (give > 0 ? ' · the buyer gets back ' + cxArMoney(give) : '');
  }
  /* this UK month's tally (December = 1 Dec 00:00 UK to now; on 1 January it starts again at 0), from the Engine */
  function cxMonthPill(m, kind) {
    if (!m) { return ''; }
    var mon = String(m.month || '').toUpperCase() || 'THIS MONTH';
    if (kind === 'refunds') {
      var R = m.refunds || {}; if (R.n == null) { return ''; }
      var tip = mon + ' so far (UK time, from the 1st 00:00): ' + R.n + ' refund' + (R.n === 1 ? '' : 's') + ' paid back to buyers on returns and orders · order earning ' + cxArMoney(R.earning) +
        ' (a partial refund counts only what it gave back)' + (R.unknown ? ' · ' + R.unknown + ' not priced yet (eBay’s fees not in)' : '') + (R.just_sent ? ' · ' + R.just_sent + ' sent from this box that eBay’s money record does not show yet' : '') +
        ' · cancellations are counted in the Buyer cancellations box · starts again at 0 on the 1st of next month' + (m.at ? ' · counted ' + cxUk(m.at) + ' UK' : '');
      return '<span class="cx-mo" title="' + esc(tip) + '"><span class="mo">' + esc(mon) + '</span><b>' + R.n + '</b> refund' + (R.n === 1 ? '' : 's') + ' · <b>' + cxArMoney(R.earning) + '</b> order earning' + (R.unknown ? ' <span class="mute">+' + R.unknown + ' not priced</span>' : '') + '</span>';
    }
    var C = m.cancels || {}; if (C.came == null) { return ''; }
    var tipC = mon + ' so far (UK time, from the 1st 00:00): ' + C.came + ' cancellation request' + (C.came === 1 ? '' : 's') + ' came on eBay — ' + (C.by_buyer || 0) + ' from buyers' + (C.by_us ? ', ' + C.by_us + ' ours' : '') +
      (C.open ? ' · ' + C.open + ' still open' : '') + ' · ' + (C.refunded || 0) + ' cancellation refund' + ((C.refunded || 0) === 1 ? '' : 's') + ' paid this month (eBay’s refund date)' +
      (C.no_request ? ', ' + C.no_request + ' of them without a request this month (cancelled by us on eBay, or asked last month)' : '') +
      (C.pending ? ', ' + C.pending + ' accepted on eBay and not in eBay’s money record yet' : '') + ' · order earning ' + cxArMoney(C.earning) +
      (C.unknown ? ' · ' + C.unknown + ' not priced yet (eBay’s fees not in)' : '') +
      ' · starts again at 0 on the 1st of next month' + (m.at ? ' · counted ' + cxUk(m.at) + ' UK' : '');
    return '<span class="cx-mo" title="' + esc(tipC) + '"><span class="mo">' + esc(mon) + '</span><b>' + C.came + '</b> cancellation' + (C.came === 1 ? '' : 's') + ' came' + (C.by_us ? ' <span class="mute">(' + (C.by_buyer || 0) + ' buyers · ' + C.by_us + ' ours)</span>' : '') + ' · <b>' + (C.refunded || 0) + '</b> refunded · <b>' + cxArMoney(C.earning) + '</b> order earning' + (C.unknown ? ' <span class="mute">+' + C.unknown + ' not priced</span>' : '') + '</span>';
  }
  /* eBay's refusal in plain words; the raw answer stays on hover */
  function cxArWhy(r) {
    var n = String(r.note || ''), m = n.match(/"message"\s*:\s*"([^"]+)"/), code = (n.match(/\((\d{3})\)/) || [])[1] || '';
    if (/2002|Resource not found/i.test(n) && !(Date.parse(r.sent_at || '') >= CXAR_FIX_AT)) { return 'Nothing was refunded — eBay did not recognise the refund address the Engine used for orders. Fixed 15 Dec: tick it and Send again.'; }
    if (code === '403' && /digest|signature/i.test(n)) { return 'Nothing was refunded — eBay refused the Engine’s signature (403).'; }
    if (/post-transaction case/i.test(n)) { return 'Nothing was refunded — the buyer has an Item Not Received request (or an eBay case) open on this order, and eBay takes no refund while it is open.'; }
    if (code) { return 'Nothing was refunded — eBay refused it (' + code + ')' + (m ? ': ' + m[1] : '') + '.'; }
    return n;
  }
  function cxArTyping() { var a = document.activeElement, b = $('cxAr'); return !!(a && b && b.contains(a) && a.tagName === 'INPUT' && a.type !== 'checkbox'); }
  /* after a Send: read the box every 2.5 s until every sent row has eBay's answer. 16 Dec 2026 (owner: "after executing,
     show clearly whether it succeeded or failed, both, with the option to complete them in one go"): the answer stays on
     the box as a panel — one line per row, ✓ refunded £x (and its Midnight row written) or ✗ NOT refunded and why — with
     "Done ✓ — clear the N refunded" to take every finished one off in one press. A row eBay refused stays ticked. */
  /* 19 Dec 2026 (owner: "refunds were instant until yesterday, today they are slow again"): the watch reads only the rows
     it sent (`lite`) — the whole box took about 3 seconds a read — and each of its reads also starts the Engine's next
     pass on a row still waiting. A lite answer is laid over the rows on screen (their order earnings stay). */
  function cxArMergeLite(r) {
    var by = {}; ((r && r.rows) || []).forEach(function (x) { by[x.ref] = x; });
    ((CXAR.data || {}).rows || []).forEach(function (x) { var y = by[x.ref]; if (y) { Object.keys(y).forEach(function (k) { x[k] = y[k]; }); } });
    return (r && r.rows) || [];
  }
  function cxArWatch(started, refused, t0) {
    var n = 0;
    CXAR.res = { at: new Date().toISOString(), t0: t0, secs: null, refs: started.slice(), refused: refused || [], done: false };
    /* the rows the Engine took are with eBay from this moment (as the Engine marked them) — shown so at once */
    ((CXAR.data || {}).rows || []).forEach(function (x) { if (started.indexOf(x.ref) >= 0) { x.status = 'SENDING'; x.stale = false; x.stage = 'waiting for eBay'; } });
    var tick = function () {
      if (!$('cxAr')) { CXAR.busy = false; return; }
      n++;
      var ep = CXAR.ep;
      api('csRefundBox', { lite: true, refs: started }).then(function (r) {
        var mine = ep === CXAR.ep ? cxArMergeLite(r) : ((r && r.rows) || []);
        var going = mine.filter(function (x) { return x.status === 'SENDING' && !x.stale; }).length;
        /* every 2.5 s for two minutes, then every 10 s while eBay is slow — the Engine keeps trying a row for 15 minutes,
           then says what happened (a row is never left on "Sending…") */
        if (going && n < 138) { cxArPaint(); setTimeout(tick, n < 48 ? 2500 : 10000); return; }
        var finish = function () {
          CXAR.busy = false; CXAR.msg = '';
          if (CXAR.res && CXAR.res.t0 === t0) { CXAR.res.done = true; CXAR.res.secs = (Date.now() - t0) / 1000; }
          mine.forEach(function (x) { if (x.status !== 'FAILED') { delete CXAR.tick[x.ref]; } });
          var s = cxArResSum();
          toast('Send finished — ' + s.words);
          cxArPaint();
          cxArSheetWatch(started, 0);
        };
        /* one whole read at the end, so the month's refunds and every order earning include these rows */
        var ep2 = CXAR.ep;
        api('csRefundBox', {}).then(function (full) { if (full && ep2 === CXAR.ep) { CXAR.data = full; } finish(); }).catch(finish);
      }).catch(function () { if (n < 138) { setTimeout(tick, n < 48 ? 3000 : 10000); } else { CXAR.busy = false; CXAR.msg = 'Lost touch with the Engine — refresh the page (a row eBay answered shows its answer; nothing is ever sent twice)'; cxArPaint(); } });
    };
    cxArPaint();
    setTimeout(tick, 1500);
  }
  /* then a little longer, until each refunded row's Midnight row is written (the Engine retries an unwritten one) */
  function cxArSheetWatch(started, n) {
    if (!$('cxAr') || n >= 24) { return; }
    var left = ((CXAR.data || {}).rows || []).filter(function (x) { return started.indexOf(x.ref) >= 0 && CXAR_FIN.indexOf(x.status) >= 0 && x.sheet_text && !/sheet written/i.test(x.note || ''); }).map(function (x) { return x.ref; });
    if (!left.length) { return; }
    setTimeout(function () {
      var ep = CXAR.ep;
      api('csRefundBox', { lite: true, refs: left }).then(function (r) { if (ep === CXAR.ep) { cxArMergeLite(r); } if (!CXAR.busy && !cxArTyping()) { cxArPaint(); } cxArSheetWatch(started, n + 1); })
        .catch(function () { cxArSheetWatch(started, n + 1); });
    }, 5000);
  }
  /* the Send's answer, row by row, read off the box as it stands now (so a Midnight row written later shows ✓ too) */
  function cxArResSum() {
    var R = CXAR.res, out = { lines: [], ok: 0, no: 0, run: 0, sum: 0, earn: 0, okRefs: [], words: '' };
    if (!R) { return out; }
    var by = {}; ((CXAR.data || {}).rows || []).forEach(function (x) { by[x.ref] = x; });
    ((CXAR.data || {}).cleared || []).forEach(function (c) { if (!by[c.ref]) { by[c.ref] = c; } });
    var sheet = function (x) {
      return /sheet written/i.test(x.note || '') ? ' <span class="mute">· Midnight ' + cxArRow(x) + ' written ✓</span>'
        : x.sheet_err ? ' <span style="color:#f0b429">· Midnight ' + cxArRow(x) + ' not written yet — retrying</span>'
        : x.sheet_text ? ' <span class="mute">· writing Midnight ' + cxArRow(x) + '…</span>' : '';
    };
    R.refs.forEach(function (ref) {
      var x = by[ref];
      if (!x) { out.lines.push({ k: 'info', h: esc(ref) + ' — no longer on the box' }); return; }
      var who = cxArRow(x).replace(/^r/, 'R') + ' · <b>' + esc(x.account) + '</b> · ' + (x.kind === 'RETURN' ? 'return ' : 'order ') + esc(ref) + (x.title ? ' <span class="mute">· ' + esc(String(x.title).slice(0, 48)) + '</span>' : '');
      var gone = x.cleared_at ? ' <span class="mute">· cleared ✓</span>' : '';
      var answered = CXAR_FIN.indexOf(x.status) >= 0 || x.status === 'FAILED' || x.status === 'INR' || x.status === 'DISAPPROVED' || x.stale;
      if (x.status === 'DISAPPROVED') { out.no++; out.lines.push({ k: 'no', h: who + ' — <b>NOT refunded</b>: ' + esc(cxArDisLabel(x).replace(/ — left out of Send$/, '')) + ' — nothing sent <span class="mute">· under “Taken out of Send” below</span>' }); return; }
      if (x.status === 'INR') { out.no++; out.lines.push({ k: 'no', h: who + ' — <b>NOT refunded</b>: the buyer has ' + (x.inr && x.inr.kind === 'CASE' ? 'an eBay case' : 'an Item Not Received request') + (x.inr && x.inr.id ? ' (' + esc(x.inr.id) + ')' : '') + ' open on this order — eBay takes no refund while it is open <span class="mute">· shown red below</span>' }); return; }
      if ((x.status === 'SENDING' && !x.stale) || (!R.done && !answered)) { out.run++; out.lines.push({ k: 'run', h: who + ' — with eBay now' + (x.status === 'SENDING' && x.stage ? ' <span class="mute">· ' + esc(x.stage) + '</span>' : '…') }); return; }
      /* 16 Dec 2026 (owner): the money is said as ORDER EARNING; what the buyer got back is in the hover */
      var xe = cxEarnShare(x, x.amount || x.ebay_amount), xeTxt = xe != null ? cxArMoney(xe) + ' order earning' : 'order earning not known yet', xTip = esc(cxEarnTip(x, x.amount || x.ebay_amount));
      if (x.status === 'SENT') { out.ok++; out.sum += Number(x.amount) || 0; out.earn += xe || 0; if (!x.cleared_at) { out.okRefs.push(ref); } out.lines.push({ k: 'ok', h: who + ' — <b title="' + xTip + '">refunded · ' + xeTxt + '</b>' + sheet(x) + gone }); return; }
      if (x.status === 'ALREADY_DONE') { out.ok++; if (!x.cleared_at) { out.okRefs.push(ref); } out.lines.push({ k: 'ok', h: who + ' — <span title="' + xTip + '">eBay had already refunded it (' + xeTxt + ')</span> · recorded, nothing sent' + sheet(x) + gone }); return; }
      if (x.status === 'CLOSED_ON_EBAY') { out.ok++; if (!x.cleared_at) { out.okRefs.push(ref); } out.lines.push({ k: 'ok', h: who + ' — closed on eBay · nothing sent' + gone }); return; }
      if (x.stale && x.posting_at) { out.no++; out.lines.push({ k: 'no', h: who + ' — <b>eBay did not answer the refund call</b> — it may have refunded it; the box records what eBay shows on its next read, never twice' }); return; }
      if (x.status === 'FAILED' || x.stale) { out.no++; out.lines.push({ k: 'no', h: who + ' — <b>NOT refunded</b>: ' + esc(x.stale ? 'stopped before eBay answered — nothing sent' : cxArWhy(x)) + ' <span class="mute">· still ticked below: press Send again, or a person refunds it in Seller Hub</span>' }); return; }
      out.lines.push({ k: 'info', h: who + ' — ' + esc((CXAR_ST[x.status] || [x.status])[0]) });
    });
    (R.refused || []).forEach(function (x) { out.no++; out.lines.push({ k: 'no', h: esc(x.ref) + ' — not taken: ' + esc(x.note || '') }); });
    var parts = [];
    if (out.ok) { parts.push(out.ok + ' done' + (out.earn ? ' (' + cxArMoney(out.earn) + ' order earning)' : '') + ' ✓'); }
    if (out.no) { parts.push(out.no + ' NOT refunded ✗'); }
    if (out.run) { parts.push(out.run + ' still with eBay'); }
    out.words = parts.join(' · ') || 'nothing to report';
    return out;
  }
  function cxArResHtml() {
    var R = CXAR.res; if (!R) { return ''; }
    var s = cxArResSum();
    var title = !R.done ? 'Sending ' + R.refs.length + ' to eBay… ' + (R.refs.length - s.run) + ' of ' + R.refs.length + ' answered'
      : 'Send finished ' + cxArClock(R.at) + ' UK' + (R.secs ? ' · ' + R.secs.toFixed(1) + ' s' : '') + ' — ' + s.words;
    var extra = R.done && s.okRefs.length ? '<span class="cx-box sm" id="cxArResDone" style="border-color:#3fb950;color:#3fb950">Done ✓ — clear the ' + s.okRefs.length + ' finished</span>' : '';
    return cxResHtml({ title: title, sub: R.done ? 'each line below is eBay’s own answer' : '', lines: s.lines }, 'cxArResX', extra);
  }
  function cxArPaint() {
    var box = $('cxAr'); if (!box || !CXAR.data) { return; }
    var rows = CXAR.data.rows || [];
    /* 17 Dec 2026: a row the Midnight sheet no longer says Approved is not "waiting for Send" — it has its own group */
    var open = rows.filter(function (r) { return CXAR_FIN.indexOf(r.status) < 0 && r.status !== 'DISAPPROVED'; });
    var dis = rows.filter(function (r) { return r.status === 'DISAPPROVED'; }).sort(function (a, b) { return Number(a.row_no) - Number(b.row_no); });
    var fin = rows.filter(function (r) { return CXAR_FIN.indexOf(r.status) >= 0; });
    rows.forEach(function (r) {
      if (!cxArSendable(r) || !r.go) { delete CXAR.tick[r.ref]; return; }
      if (!CXAR.pick[r.ref] || CXAR.pick[r.ref] === 'HOLD') { CXAR.pick[r.ref] = /PARTIAL/i.test(r.sheet_typ) ? 'PARTIAL' : 'FULL'; }
      if (CXAR.amt[r.ref] == null) { var m = String(r.sheet_typ || '').match(/PARTIAL\s*£?\s*([\d.]+)/i); CXAR.amt[r.ref] = m ? m[1] : ''; }
    });
    var canTick = function (r) { return cxArSendable(r) && !!r.go; };
    var refAmt = function (r) { return CXAR.pick[r.ref] === 'PARTIAL' ? (Number(CXAR.amt[r.ref]) || 0) : (Number(r.ebay_amount) || 0); };
    var sumOf = function (list) { return list.reduce(function (a, r) { return a + refAmt(r); }, 0); };
    /* 16 Dec 2026 (owner): every £ on this box is the ORDER EARNING — a partial costs only what it gives back */
    var refEarn = function (r) { return cxEarnShare(r, CXAR.pick[r.ref] === 'PARTIAL' ? (Number(CXAR.amt[r.ref]) || 0) : null); };
    var earnOf = function (list) { var o = { s: 0, u: 0 }; list.forEach(function (r) { var e = refEarn(r); if (e == null) { o.u++; } else { o.s += e; } }); return o; };
    var earnTxt = function (list) { var o = earnOf(list); return cxArMoney(o.s) + ' order earning' + (o.u ? ' (+' + o.u + ' not priced yet)' : ''); };
    var tickable = open.filter(canTick), ticked = tickable.filter(function (r) { return CXAR.tick[r.ref]; }), tSum = sumOf(ticked), tE = earnOf(ticked);
    /* 16 Dec 2026 (owner: "if the customer closed it there is no need to refund — end the wastage"): a row whose return or
       request the BUYER closed on eBay is never ticked by "Tick all" or a day's tick — only by its own box, on purpose */
    var warnOf = function (r) { return (r.checks || []).filter(function (c) { return c.warn; })[0] || null; };
    var bulkable = tickable.filter(function (r) { return !warnOf(r); }), nWarn = tickable.length - bulkable.length;
    /* the days: eBay's refund-by date (UK), today first; orders (no eBay date) last */
    var groups = {}, keys = [];
    open.forEach(function (r) { var k = r.deadline ? 'D' + cxArDayKey(r.deadline) : 'Z'; if (!groups[k]) { groups[k] = []; keys.push(k); } groups[k].push(r); });
    keys.sort();
    /* 17 Dec 2026: a row held by the buyer's open item-not-received request leads its day, red */
    keys.forEach(function (k) { groups[k].sort(function (a, b) { return ((a.status === 'INR' ? 0 : 1) - (b.status === 'INR' ? 0 : 1)) || String(a.deadline || '').localeCompare(String(b.deadline || '')) || (Number(a.row_no) - Number(b.row_no)); }); });
    var inrRows = open.filter(function (r) { return r.status === 'INR'; });
    var today = open.filter(function (r) { return r.deadline && cxArWhen(r.deadline) === 'today'; });
    var folded = cxBoxFolded('ar'), clr = CXAR.data.cleared || [];
    var sh = CXAR.data.sheet, shRows = (sh && sh.rows) || [];
    var shUnd = shRows.filter(function (x) { return x.state === 'URGENT' || x.state === 'PENDING'; }).length, shUrg = shRows.filter(function (x) { return x.state === 'URGENT'; }).length;
    var h = '<div class="cx-lbl" style="margin-top:0' + (folded ? ';margin-bottom:0' : '') + '">' + cxBoxTitle('ar', 'Approved refunds · 11:30 PM UK', (open.length ? open.length + ' approved, waiting for Send' : 'nothing approved waiting') +
        (today.length ? ' · <span style="color:#f85149">' + today.length + ' due by ' + esc(cxArClock(today[0].deadline)) + ' UK today (' + esc(earnTxt(today)) + ')</span>' : '') +
        (inrRows.length ? ' · <span style="color:#f85149;font-weight:800">🔴 ' + inrRows.length + ' on hold — the buyer opened an Item Not Received request</span>' : '') +
        (dis.length ? ' · ' + dis.length + ' taken out of Send — the Midnight sheet no longer says Approved' : '') +
        (shUnd ? ' · ' + shUnd + ' on the Midnight sheet waiting for Approved / Disapproved' + (shUrg ? ' (<span style="color:#f85149">' + shUrg + ' urgent</span>)' : '') : '') + (fin.length ? ' · ' + fin.length + ' finished' : '') +
        (cxArReconBad(CXAR.data.recon) ? ' · <span style="color:#f85149;font-weight:800">⚠ ' + cxArReconBad(CXAR.data.recon) + ' approved refund' + (cxArReconBad(CXAR.data.recon) > 1 ? 's' : '') + ' not in this box</span>' : '')) +
      (folded ? '' : '<span class="r">read from Midnight Return Tasks every hour · a refund goes to eBay only on your Send' + (CXAR.data.last_pull ? ' · last read ' + esc(cxUk(CXAR.data.last_pull)) : '') + ' · <span class="cx-box sm" id="cxArPull">Pull now</span></span>') + '</div>';
    if (folded) {
      var moF = cxMonthPill(CXAR.data.month, 'refunds');
      if (moF) { h = h.replace(/<\/div>$/, '') + '<span class="r">' + moF + '</span></div>'; }
      cxBoxPut(box, '#f0b429', h); cxBoxBind(box, cxArPaint); return;
    }
    h += cxArResHtml();
    /* 17 Dec 2026 (owner: "highlight it on screen — the buyer opened an Item Not Received case — with your message") */
    if (inrRows.length) {
      h += '<div class="cxar-inr" style="max-width:none;margin:6px 0 10px;font-size:13px">🔴 <b>' + inrRows.length + ' approved refund' + (inrRows.length > 1 ? 's are' : ' is') + ' on hold</b> — the buyer opened an Item Not Received request on eBay, and eBay takes no refund on the order while it is open. ' +
        (inrRows.length > 1 ? 'They are' : 'It is') + ' shown red below and left out of Send; eBay is read again every hour and at the moment of Send. <b>Remove</b> takes a row off for good (no refund).</div>';
    }
    h += cxArReconHtml(CXAR.data.recon);
    if (!rows.length) { var mo0 = cxMonthPill(CXAR.data.month, 'refunds'); h += (mo0 ? '<div class="cxar-solo">' + mo0 + '</div>' : '') + '<div class="mute" style="padding:6px 0">Nothing approved is waiting. Rows marked Approved in the sheet arrive here within the hour.</div>'; }
    else {
      /* by when: one line per day */
      if (open.length) {
        h += '<div class="cxar-due">' + keys.map(function (k) {
          var g = groups[k], dl = g[0].deadline, w = dl ? cxArWhen(dl) : '', hot = w === 'today' || w === 'passed';
          return '<span class="d' + (hot ? ' bad' : '') + '">' + (dl ? '<b>' + (w === 'today' ? 'Today' : w === 'tomorrow' ? 'Tomorrow' : w === 'passed' ? 'Passed' : esc(cxArDayName(dl))) + '</b> · refund by ' + esc(cxArDayName(dl)) + ', ' + esc(cxArClock(dl)) + ' UK' : '<b>Orders</b> · eBay sets no date') +
            ' — ' + g.length + ' · ' + esc(earnTxt(g)) + (dl ? ' · ' + cxArLeftHtml(dl) : '') + '</span>';
        }).join('') + '</div>';
      }
      /* 16 Dec 2026 (owner: "next to the ticked total, a box that keeps adding up this month's refunds"): the month's
         tally sits in the bar beside Ticked; with nothing to tick it stands on its own line */
      var moPill = cxMonthPill(CXAR.data.month, 'refunds');
      if (!tickable.length && moPill) { h += '<div class="cxar-solo">' + moPill + '</div>'; }
      /* the one bar: tick all, Full / Partial for every ticked row, ONE Send */
      if (tickable.length) {
        var allOn = bulkable.length > 0 && bulkable.every(function (r) { return CXAR.tick[r.ref]; }), armedAll = CXAR.arm === 'ALL' && Date.now() - CXAR.armAt < 10000;
        h += '<div class="cxar-bar">' +
          '<label class="cxar-chk"><input type="checkbox" id="cxArTickAll"' + (allOn ? ' checked' : '') + (CXAR.busy ? ' disabled' : '') + '> Tick all ' + bulkable.length + '</label>' +
          (nWarn ? '<span class="mute" style="color:#f0b429" title="The buyer closed the return or request on eBay — tick such a row by itself only if the team still wants to refund it">' + nWarn + ' the buyer closed — left out</span>' : '') +
          '<span class="cxar-cnt"' + (ticked.length ? ' title="' + esc('Order earning on the ticked rows · the buyers get back ' + cxArMoney(tSum) + ' in all') + '"' : '') + '>Ticked <b>' + ticked.length + '</b> · <b>' + cxArMoney(tE.s) + '</b> order earning' + (tE.u ? ' <span class="mute">(+' + tE.u + ' not priced yet)</span>' : '') + '</span>' +
          moPill +
          '<span class="cxar-div"></span><span class="mute">For every ticked row:</span>' +
          '<span class="cx-box sm" id="cxArAllFull">Full refund — all ticked</span>' +
          '<span class="cx-box sm" id="cxArAllPart">Partial — all ticked</span>' +
          '<input id="cxArBulkAmt" value="' + esc(CXAR.bulkAmt) + '" inputmode="decimal" placeholder="' + (CXAR.bulkUnit === '%' ? '50' : '2.00') + '" title="How much of each ticked refund">' +
          '<span class="cx-box sm' + (CXAR.bulkUnit === '%' ? ' on' : '') + '" data-ar-unit="%">% of each</span><span class="cx-box sm' + (CXAR.bulkUnit === '£' ? ' on' : '') + '" data-ar-unit="£">£ each</span>' +
          '<span class="cxar-grow"></span>' +
          '<span class="cx-box on cxar-send' + (!ticked.length && !CXAR.busy ? ' off' : '') + '" id="cxArGo"' + (ticked.length ? ' title="' + esc('eBay refunds the buyers ' + cxArMoney(tSum) + ' in all · order earning ' + cxArMoney(tE.s)) + '"' : '') + ' style="' + (armedAll ? 'background:#da3633;border-color:#da3633;color:#fff' : '') + '">' +
            (CXAR.busy ? 'Sending…' : armedAll ? 'Press again: send ' + ticked.length + ' refund' + (ticked.length > 1 ? 's' : '') + ' to eBay · ' + cxArMoney(tE.s) + ' earning ▸' : 'Send ' + (ticked.length ? ticked.length + ' ticked · ' + cxArMoney(tE.s) + ' earning' : '— tick rows first') + ' ▸') + '</span>' +
          '</div>';
      }
      h += '<div class="cxar-msg' + (/NOT refunded|Not sent|Lost touch/.test(CXAR.msg || '') ? ' bad' : '') + '">' + esc(CXAR.msg || (open.length ? 'Each ticked row is read again on eBay the moment before it is sent. A case refunded once can never be sent again.' : '')) + '</div>';
      h += '<table class="cxar-t"><thead><tr><th style="width:26px"></th><th>Refund by</th><th>Account · case</th><th title="The order total less eBay’s fees on the sale — hover a figure for what the buyer gets back">Order earning</th><th>Refund</th><th>Where it stands</th><th></th></tr></thead><tbody>';
      var rowHtml = function (r) {
        var dn = '';
        if (!(r.status === 'SENDING' && !r.stale)) {
          /* a row taken out of Send (Disapproved on the sheet) has nothing pending: Done clears it in one press */
          var unsentR = CXAR_FIN.indexOf(r.status) < 0, pendR = unsentR && r.status !== 'DISAPPROVED', armedD = CXAR.arm === 'D:' + r.ref && Date.now() - CXAR.armAt < 10000;
          dn = '<span class="cx-box sm" data-ar-done="' + esc(r.ref) + '" data-pend="' + (pendR ? 1 : 0) + '" style="white-space:nowrap;' + (armedD ? 'background:#da3633;border-color:#da3633;color:#fff' : '') + '">' + (armedD ? 'Press again: clear, no refund' : 'Done ✓') + '</span>';
          /* 17 Dec 2026 (owner: "next to Done, a new option so I can supersede and Remove any case myself"): Remove takes an
             unsent row off for good — no refund is ever sent from it, its Midnight row says who removed it; two presses */
          if (unsentR && r.status !== 'SENDING') {
            var armedR = CXAR.arm === 'R:' + r.ref && Date.now() - CXAR.armAt < 10000;
            dn += '<div style="margin-top:5px"><span class="cx-box sm" data-ar-rm="' + esc(r.ref) + '" title="Take this row off the box for good — no refund is sent from it, and its Midnight row says who removed it and when. Under “Cleared”, Bring back undoes it." style="white-space:nowrap;' + (armedR ? 'background:#da3633;border-color:#da3633;color:#fff' : 'border-color:rgba(248,81,73,.6);color:#f85149') + '">' + (armedR ? 'Press again: remove, no refund' : 'Remove') + '</span></div>';
          }
        }
        var can = canTick(r), on = can && CXAR.tick[r.ref], p = CXAR.pick[r.ref];
        var bad = (r.checks || []).filter(function (c) { return !c.ok; }), allChecks = (r.checks || []).map(function (c) { return (c.ok ? '✓ ' : '✘ ') + c.text; }).join('\n');
        /* refund by */
        var by = r.deadline ? '<b>' + esc(cxArDayShort(r.deadline)) + '</b> ' + esc(cxArClock(r.deadline)) + '<br>' + cxArLeftHtml(r.deadline) : '<span class="mute">no eBay date</span>';
        var sheetDay = String(r.sheet_typ || '').trim();
        if (r.deadline && sheetDay && sheetDay.toLowerCase() !== cxArDayShort(r.deadline).toLowerCase() && !/REFUND/i.test(sheetDay)) { by += '<div class="mute">sheet: ' + esc(sheetDay) + '</div>'; }
        /* the case */
        var cs = '<b>' + esc(r.account) + '</b> · ' + (r.kind === 'RETURN' ? 'return ' : 'order ') + esc(r.ref) + ' <span class="mute">· ' + cxArRow(r) + '</span><div class="mute ell" title="' + esc(r.title || '') + '">' + esc(String(r.title || '')) + '</div>';
        /* 16 Dec 2026 (owner): the ORDER EARNING, not the order total — what the buyer gets back is in the hover */
        var e0 = cxEarn(r), eTip = cxEarnTip(r, null);
        var amt = (e0 != null ? '<b title="' + esc(eTip) + '" style="cursor:help">' + cxArMoney(e0) + '</b>' : '<span class="mute" title="' + esc(eTip) + '" style="cursor:help">not known yet</span>') +
          (/REFUND|PARTIAL/i.test(sheetDay) ? '<div class="mute">sheet: ' + esc(sheetDay.toLowerCase()) + '</div>' : '');
        var fullTxt = 'Full' + (e0 != null ? ' · ' + cxArMoney(e0) : '');
        var paidPart = function () { return r.choice === 'PARTIAL' ? 'Partial ' + cxArMoney(r.amount) : fullTxt; };
        /* the pick */
        var pick = '';
        if (can) {
          pick = '<span class="cx-box sm' + (p === 'FULL' ? ' on' : '') + '" data-ar="' + esc(r.ref) + '" data-p="FULL" title="' + esc('Full refund · ' + eTip) + '">' + esc(fullTxt) + '</span> <span class="cx-box sm' + (p === 'PARTIAL' ? ' on' : '') + '" data-ar="' + esc(r.ref) + '" data-p="PARTIAL" title="A part of the money back — type what the buyer gets">Partial</span>' +
            (p === 'PARTIAL' ? ' £<input data-ar-amt="' + esc(r.ref) + '" value="' + esc(CXAR.amt[r.ref] || '') + '" inputmode="decimal" style="width:58px" title="What the buyer gets back">' : '');
        } else if (r.status === 'SENT' || r.status === 'ALREADY_DONE') { pick = '<b title="' + esc(cxEarnTip(r, r.choice === 'PARTIAL' ? r.amount : (r.amount || r.ebay_amount))) + '">' + esc(paidPart()) + '</b>'; }
        else if (r.status === 'SENDING' && !r.stale) { pick = '<b title="' + esc(eTip) + '">' + esc(paidPart()) + '</b>'; }
        else if (!r.go && r.status === 'ALREADY') { pick = '<span class="mute">recorded on the next pull — eBay already refunded it</span>'; }
        else if (r.status === 'INR') { pick = '<span style="color:#f85149;font-weight:700">On hold — left out of Send</span><div class="mute" style="font-size:11.5px">read on eBay every hour and again at Send</div>'; }
        else if (r.status === 'DISAPPROVED') { pick = '<span style="color:#8b949e;font-weight:700">Left out of Send</span><div class="mute" style="font-size:11.5px">the sheet is read every hour and again at Send</div>'; }
        /* where it stands */
        var st = r.stale ? (r.posting_at ? ['eBay did not answer the refund call — the box records what eBay shows on its next read', '#f0b429'] : ['Stopped before eBay answered — nothing sent; tick it and Send again', '#f85149']) : (CXAR_ST[r.status] || [r.status, '#8b949e']);
        if (r.status === 'FAILED') { st = /a person/i.test(r.note || '') ? ['Needs a person — see why below', '#f85149'] : ['Not refunded — tick it and Send again', '#f85149']; }
        if (r.status === 'DISAPPROVED') { st = [cxArDisLabel(r), '#8b949e']; }
        var sub = '';
        if (r.status === 'FAILED') { sub = '<div class="cxar-why" title="' + esc(r.note || '') + '">' + esc(cxArWhy(r)) + '</div>'; }
        else if (r.status === 'DISAPPROVED') {
          /* the sheet's own word, when it was read, and — if eBay showed one — the buyer's request, as last read */
          var xi = r.inr || null;
          sub = '<div class="mute" style="font-size:12px">' + esc(r.note || '') + '</div>' +
            (xi && xi.id ? '<div style="color:#f85149;font-size:11.5px">🔴 eBay also showed the buyer’s ' + (xi.kind === 'CASE' ? 'eBay case ' : 'Item Not Received request ') + esc(xi.id) + ' open on this order' + (xi.at ? ' (checked ' + esc(cxUk(xi.at)) + ' UK)' : '') + '</div>' : '');
        }
        else if (r.status === 'INR') {
          /* 17 Dec 2026: the buyer's open item-not-received request — the row is red and says so, with what to do */
          var badX = bad.filter(function (c) { return !/^The buyer opened|^eBay says a case is open/.test(String(c.text || '')); });
          sub = '<div class="cxar-inr" title="' + esc(r.note || '') + '">' + cxArInrMsg(r) + '</div>' + badX.map(function (c) { return '<div style="color:#f85149;font-size:11.5px">✘ ' + esc(c.text) + '</div>'; }).join('');
        }
        else if (CXAR_FIN.indexOf(r.status) >= 0) {
          sub = '<div class="mute">' + esc(r.sent_at ? cxUk(r.sent_at) + ' UK' : '') + '</div>' +
            (/sheet written/i.test(r.note || '') ? '<div class="mute" style="color:#3fb950">✓ Midnight ' + cxArRow(r) + ' written</div>'
              : r.sheet_err ? '<div style="color:#f0b429;font-size:11px">Midnight row not written yet — retrying (' + esc(String(r.sheet_err).slice(0, 60)) + ')</div>'
              : r.sheet_text ? '<div class="mute">writing Midnight ' + cxArRow(r) + '…</div>' : '');
        }
        /* 19 Dec 2026: what the Engine is doing with a row it is sending (reading eBay, waiting for the sheet, refunding) */
        else if (r.status === 'SENDING' && !r.stale && r.stage) { sub = '<div class="mute" style="font-size:12px">' + esc(String(r.stage).charAt(0).toUpperCase() + String(r.stage).slice(1)) + '</div>'; }
        else if (bad.length) { sub = bad.map(function (c) { return '<div style="color:#f85149;font-size:11.5px">✘ ' + esc(c.text) + '</div>'; }).join(''); }
        else if ((r.checks || []).length && !warnOf(r)) { sub = '<div class="mute" title="' + esc(allChecks) + '" style="cursor:help">✓ all ' + r.checks.length + ' checks passed</div>'; }
        /* the buyer closed it on eBay: said in amber on the row, and the row is left out of Tick all */
        var wn = CXAR_FIN.indexOf(r.status) < 0 && r.status !== 'DISAPPROVED' ? warnOf(r) : null;
        if (wn) { sub += '<div class="cxar-wn">⚠ ' + esc(wn.text) + '</div>'; }
        /* a finished row gets its own tick (for one Done for many) — never a Send tick */
        var fdone = CXAR_FIN.indexOf(r.status) >= 0, fon = fdone && CXAR.ftick[r.ref];
        return '<tr class="r' + (on || fon ? ' on' : '') + (r.status === 'FAILED' ? ' failed' : '') + (r.status === 'INR' ? ' inr' : '') + '">' +
          '<td>' + (can ? '<input type="checkbox" data-ar-tick="' + esc(r.ref) + '"' + (on ? ' checked' : '') + (CXAR.busy ? ' disabled' : '') + '>' : fdone ? '<input type="checkbox" data-ar-ftick="' + esc(r.ref) + '"' + (fon ? ' checked' : '') + ' title="Tick to clear it with Done ✓ (no money moves)">' : '') + '</td>' +
          '<td class="by">' + by + '</td><td>' + cs + '</td><td>' + amt + '</td><td>' + pick + '</td>' +
          '<td><span style="color:' + st[1] + ';font-weight:700">' + esc(st[0]) + '</span>' + sub + '</td><td>' + dn + '</td></tr>';
      };
      keys.forEach(function (k) {
        var g = groups[k], dl = g[0].deadline, w = dl ? cxArWhen(dl) : '', gt = g.filter(function (r) { return canTick(r) && !warnOf(r); }), gOn = gt.length && gt.every(function (r) { return CXAR.tick[r.ref]; });
        var nm = g.filter(function (r) { return r.kind === 'RETURN'; }).length, no = g.length - nm;
        var what = [nm ? nm + ' return' + (nm > 1 ? 's' : '') : '', no ? no + ' order' + (no > 1 ? 's' : '') : ''].filter(Boolean).join(' + ');
        h += '<tr class="g' + (w === 'today' || w === 'passed' ? ' bad' : '') + '"><td>' + (gt.length ? '<input type="checkbox" data-ar-gtick="' + esc(k) + '"' + (gOn ? ' checked' : '') + (CXAR.busy ? ' disabled' : '') + ' title="Tick these ' + gt.length + '">' : '') + '</td><td colspan="6">' +
          (dl ? 'Refund by <b>' + esc(cxArDayName(dl)) + ', ' + esc(cxArClock(dl)) + ' UK</b>' + (w === 'today' ? ' · <b>today</b>' : w === 'tomorrow' ? ' · tomorrow' : '') + ' · ' + cxArLeftHtml(dl)
            : '<b>Orders</b> · eBay sets no refund-by date on an order — approved on the sheet, refunded when you send') +
          ' <span class="mute">— ' + what + ' · ' + esc(earnTxt(g)) + '</span></td></tr>';
        g.forEach(function (r) { h += rowHtml(r); });
      });
      /* 17 Dec 2026 (owner, "Fix it here"): rows the Midnight sheet no longer says Approved — out of Send, never ticked; they
         come back to their day by themselves if the sheet says Approved again. Done ✓ (one press) or Remove clears them. */
      if (dis.length) {
        h += '<tr class="g"><td></td><td colspan="6"><b>Taken out of Send</b> <span class="mute">— the Midnight sheet no longer says Approved · ' + dis.length +
          ' · nothing is sent from these; each comes back by itself if the sheet says Approved again · Done ✓ clears one (no refund)</span></td></tr>';
        dis.forEach(function (r) { h += rowHtml(r); });
      }
      if (fin.length) {
        /* 16 Dec 2026 (owner: "rows the system has cross-verified as paid should be removable in one go — select all and
           ONE Done"): a tick on every finished row, one to tick them all, one to tick only the ones whose Midnight row is
           written (eBay refunded + the sheet says so), and Done ✓ for every ticked row. Clearing moves no money. */
        var fTicked = fin.filter(function (r) { return CXAR.ftick[r.ref]; }), fAll = fTicked.length === fin.length;
        var fVer = fin.filter(function (r) { return /sheet written/i.test(r.note || ''); });
        h +='<tr class="g done"><td><input type="checkbox" id="cxArFinAll"' + (fAll ? ' checked' : '') + ' title="Tick every finished row"></td><td colspan="6"><div style="display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center">' +
          '<span><b>Finished</b> <span class="mute">— refunded or recorded in the last day · ' + fin.length + (fVer.length ? ' · <span style="color:#3fb950">' + fVer.length + ' verified: eBay refunded + Midnight row written ✓</span>' : '') + '</span></span>' +
          (fVer.length && fVer.length < fin.length ? '<span class="cx-box sm" id="cxArFinVer">Tick the ' + fVer.length + ' verified</span>' : '') +
          '<span class="cx-box sm' + (fTicked.length ? '' : ' off') + '" id="cxArFinDone" style="' + (fTicked.length ? 'border-color:#3fb950;color:#3fb950' : 'opacity:.5') + '">' + (fTicked.length ? 'Done ✓ — clear ' + fTicked.length + ' ticked' : 'Done ✓ — tick rows first') + '</span>' +
          '</div></td></tr>';
        fin.slice().sort(function (a, b) { return String(b.sent_at || '').localeCompare(String(a.sent_at || '')); }).forEach(function (r) { h += rowHtml(r); });
      }
      h += '</tbody></table>';
    }
    if (sh) { h += cxArSheetHtml(sh); }
    h += cxClearedList('cxArClr', CXAR.showCleared, clr, function (c) {
      var rmv = c.status === 'REMOVED';
      return cxClearedRow(cxArRow(c).replace(/^r/, 'R') + ' · <b>' + esc(c.account) + '</b> · ' + (c.kind === 'RETURN' ? 'return ' : 'order ') + esc(c.ref) + (c.buyer ? ' · ' + esc(c.buyer) : ''),
        (rmv ? '<span style="color:#f85149">Removed — no refund</span>' + (c.removed_by ? ' by ' + esc(c.removed_by) : '') + (c.removed_prev ? ' · was: ' + esc((CXAR_ST[c.removed_prev] || [c.removed_prev])[0]) : '') + ' · removed '
          : esc((CXAR_ST[c.status] || [c.status])[0]) + ' · cleared ') + esc(cxUk(c.cleared_at)) + ' UK', '<span class="cx-box sm" data-ar-back="' + esc(c.ref) + '">Bring back</span>');
    });
    var fa0 = document.activeElement, faKey = fa0 && box.contains(fa0) ? (fa0.getAttribute('data-ar-amt') ? 'amt:' + fa0.getAttribute('data-ar-amt') : fa0.id ? 'id:' + fa0.id : '') : '', faPos = faKey && typeof fa0.selectionStart === 'number' ? fa0.selectionStart : null;
    if (cxBoxPut(box, '#f0b429', h) && faKey) {
      var fa1 = faKey.indexOf('amt:') === 0 ? box.querySelector('[data-ar-amt="' + faKey.slice(4).replace(/"/g, '') + '"]') : $(faKey.slice(3));
      if (fa1 && box.contains(fa1)) { try { fa1.focus(); if (faPos !== null && fa1.setSelectionRange) { fa1.setSelectionRange(faPos, faPos); } } catch (e) {} }
    }
    /* the answer panel: close it, or clear every finished row it lists in one press */
    var rx = $('cxArResX'); if (rx) { rx.onclick = function () { CXAR.res = null; cxArPaint(); }; }
    var rd = $('cxArResDone'); if (rd) { rd.onclick = function () { var refs = cxArResSum().okRefs; if (refs.length) { arDoneMany(refs, 'the ' + refs.length + ' finished from this Send'); } }; }
    /* Finished rows: tick one, tick all, tick only the verified, then ONE Done */
    Array.prototype.forEach.call(box.querySelectorAll('[data-ar-ftick]'), function (el) { el.onchange = function () { CXAR.ftick[el.getAttribute('data-ar-ftick')] = el.checked; cxArPaint(); }; });
    var fall = $('cxArFinAll'); if (fall) { fall.onchange = function () { fin.forEach(function (r) { CXAR.ftick[r.ref] = fall.checked; }); cxArPaint(); }; }
    var fver = $('cxArFinVer'); if (fver) { fver.onclick = function () { CXAR.ftick = {}; fin.forEach(function (r) { if (/sheet written/i.test(r.note || '')) { CXAR.ftick[r.ref] = true; } }); cxArPaint(); }; }
    var fdn = $('cxArFinDone'); if (fdn) { fdn.onclick = function () {
      var refs = fin.filter(function (r) { return CXAR.ftick[r.ref]; }).map(function (r) { return r.ref; });
      if (!refs.length) { toast('Tick the finished rows to clear first (or tick the box on the Finished line for all)'); return; }
      arDoneMany(refs, refs.length + ' finished row' + (refs.length > 1 ? 's' : ''));
    }; }
    var pl = $('cxArPull'); if (pl) { pl.onclick = function () { if (!CXAR.busy) { cxArLoad(true); } }; }
    var rcb = $('cxArRecon'); if (rcb) { rcb.onclick = function () { cxArReconRun(false); }; }
    var sa = $('cxArSheetAll'); if (sa) { sa.onclick = function () { CXAR.sheetAll = !CXAR.sheetAll; cxArPaint(); }; }
    /* Approve / Disapprove on a sheet row: one press — it only writes the sheet (no money), and the other button turns it back */
    Array.prototype.forEach.call(box.querySelectorAll('[data-ar-dec]'), function (el) {
      el.onclick = function () {
        var id = el.getAttribute('data-id'), dec = el.getAttribute('data-ar-dec');
        if (CXAR.dec[id]) { return; }
        CXAR.dec[id] = dec; cxArPaint();
        api('csRefundSheetDecide', { id: id, row: Number(el.getAttribute('data-row')) || 0, decision: dec }).then(function () {
          cxArPollDecide(id, dec);
        }).catch(function (e) { delete CXAR.dec[id]; toast('Not written: ' + ((e && e.message) || e)); cxArPaint(); });
      };
    });
    /* ticks: a row, a day, or all */
    Array.prototype.forEach.call(box.querySelectorAll('[data-ar-tick]'), function (el) { el.onchange = function () { CXAR.tick[el.getAttribute('data-ar-tick')] = el.checked; CXAR.arm = null; cxArPaint(); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-ar-gtick]'), function (el) {
      el.onchange = function () { (groups[el.getAttribute('data-ar-gtick')] || []).forEach(function (r) { if (canTick(r) && (!warnOf(r) || !el.checked)) { CXAR.tick[r.ref] = el.checked; } }); CXAR.arm = null; cxArPaint(); };
    });
    var ta = $('cxArTickAll'); if (ta) { ta.onchange = function () { bulkable.forEach(function (r) { CXAR.tick[r.ref] = ta.checked; }); if (!ta.checked) { tickable.forEach(function (r) { CXAR.tick[r.ref] = false; }); } CXAR.arm = null; cxArPaint(); }; }
    Array.prototype.forEach.call(box.querySelectorAll('[data-ar]'), function (el) { el.onclick = function () { if (CXAR.busy) { return; } CXAR.pick[el.getAttribute('data-ar')] = el.getAttribute('data-p'); CXAR.arm = null; cxArPaint(); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-ar-amt]'), function (el) { el.oninput = function () { CXAR.amt[el.getAttribute('data-ar-amt')] = el.value; }; el.onchange = function () { CXAR.arm = null; cxArPaint(); }; });
    /* Full / Partial for every ticked row */
    var af = $('cxArAllFull'); if (af) { af.onclick = function () {
      if (CXAR.busy) { return; }
      if (!ticked.length) { toast('Tick the rows first (or Tick all)'); return; }
      ticked.forEach(function (r) { CXAR.pick[r.ref] = 'FULL'; }); CXAR.arm = null; cxArPaint();
      toast('Full refund set on ' + ticked.length + ' ticked row' + (ticked.length > 1 ? 's' : '') + ' — ' + earnTxt(ticked) + '. Press Send when ready.');
    }; }
    var bi = $('cxArBulkAmt'); if (bi) { bi.oninput = function () { CXAR.bulkAmt = bi.value; }; }
    Array.prototype.forEach.call(box.querySelectorAll('[data-ar-unit]'), function (el) { el.onclick = function () { CXAR.bulkUnit = el.getAttribute('data-ar-unit'); cxArPaint(); }; });
    var ap = $('cxArAllPart'); if (ap) { ap.onclick = function () {
      if (CXAR.busy) { return; }
      if (!ticked.length) { toast('Tick the rows first (or Tick all)'); return; }
      var v = Number(String(CXAR.bulkAmt || '').replace(/[^0-9.]/g, ''));
      if (!(v > 0)) { toast(CXAR.bulkUnit === '%' ? 'Type the % first — e.g. 50 for half of each refund' : 'Type the £ amount first — the same amount on each ticked row'); return; }
      if (CXAR.bulkUnit === '%' && v >= 100) { toast('A partial is under 100 % — for the whole amount use Full refund'); return; }
      var capped = 0;
      ticked.forEach(function (r) {
        var hold = Number(r.ebay_amount) || 0, a = CXAR.bulkUnit === '%' ? Math.floor(hold * v) / 100 : v;
        if (hold > 0 && a > hold) { a = hold; capped++; }
        CXAR.pick[r.ref] = 'PARTIAL'; CXAR.amt[r.ref] = a.toFixed(2);
      });
      CXAR.arm = null; cxArPaint();
      toast('Partial set on ' + ticked.length + ' ticked row' + (ticked.length > 1 ? 's' : '') + ' — the buyers get back ' + cxArMoney(sumOf(ticked)) + ' in all · ' + earnTxt(ticked) + (capped ? ' (' + capped + ' capped at what the buyer paid)' : '') + '. Check the amounts, then Send.');
    }; }
    /* ONE Send for every ticked row — no browser pop-up: a second press on the same button within 10 s, red when armed */
    var send = function () {
      if (CXAR.busy) { return; }
      var items = [], bad = '';
      ticked.forEach(function (r) {
        var p = CXAR.pick[r.ref] === 'PARTIAL' ? 'PARTIAL' : 'FULL', a = p === 'PARTIAL' ? Math.round(Number(CXAR.amt[r.ref]) * 100) / 100 : 0;
        if (p === 'PARTIAL' && !(a > 0)) { bad = (r.tab ? r.tab + ' row ' : 'Row ') + r.row_no + ': type the partial amount'; }
        if (p === 'PARTIAL' && Number(r.ebay_amount) > 0 && a > Number(r.ebay_amount) + 0.005) { bad = (r.tab ? r.tab + ' row ' : 'Row ') + r.row_no + ': partial £' + a.toFixed(2) + ' is more than the buyer paid (' + cxArMoney(r.ebay_amount) + ')'; }
        items.push({ ref: r.ref, choice: p, amount: a });
      });
      if (bad) { toast(bad); return; }
      if (!items.length) { toast('Tick the rows to send first'); return; }
      CXAR.arm = null; CXAR.busy = true; CXAR.ep++; CXAR.msg = 'Sending ' + items.length + ' to eBay…'; cxArPaint();
      var t0 = Date.now();
      api('csRefundBoxSend', { items: items, confirm: 'SEND', bg: true }).then(function (r) {
        var started = (r && r.started) || [], refused = ((r && r.results) || []).filter(function (x) { return x.status === 'REFUSED'; });
        /* an Engine that answered the old way (every row already done in the request) — say what eBay said */
        if (r && !r.started && (r.results || []).some(function (x) { return x.status !== 'REFUSED'; })) {
          CXAR.busy = false; CXAR.msg = 'Done in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s — ' + r.results.map(function (x) { return x.ref + ' ' + x.status + (x.amount ? ' £' + Number(x.amount).toFixed(2) : '') + (x.status !== 'SENT' && x.note ? ' (' + x.note + ')' : ''); }).join(' · ');
          toast(CXAR.msg); cxArLoad(false); return;
        }
        if (!started.length) {
          CXAR.busy = false; CXAR.msg = 'Nothing sent' + (refused.length ? ' — ' + refused.map(function (x) { return x.ref + ': ' + x.note; }).join(' · ') : '');
          toast(CXAR.msg); cxArLoad(false); return;
        }
        cxArWatch(started, refused, t0);
      }).catch(function (e) {
        /* 19 Dec 2026: a press the Engine did not confirm in time may still have taken the rows — the box is read again,
           and any row it took (or already answered) is followed like a normal Send instead of being called "Not sent" */
        var why = (e && e.message) || String(e), refs = items.map(function (i) { return i.ref; }), since = new Date(t0 - 5000).toISOString(), ep = CXAR.ep;
        CXAR.msg = 'The Engine did not confirm the Send yet — reading the box again…'; cxArPaint();
        api('csRefundBox', {}).then(function (r) {
          if (r && ep === CXAR.ep) { CXAR.data = r; }
          var took = ((r && r.rows) || []).filter(function (x) { return refs.indexOf(x.ref) >= 0 && ((x.status === 'SENDING' && !x.stale) || String(x.sent_at || '') >= since || String(x.checked_at || '') >= since); }).map(function (x) { return x.ref; });
          if (took.length) { CXAR.msg = 'Sending ' + took.length + ' to eBay…'; cxArWatch(took, [], t0); return; }
          CXAR.busy = false; CXAR.msg = 'Not sent: ' + why + ' — nothing was taken; tick the rows and press Send again'; cxArPaint();
        }).catch(function () { CXAR.busy = false; CXAR.msg = 'Not confirmed: ' + why + ' — refresh the page (a row eBay answered shows its answer; nothing is ever sent twice)'; cxArPaint(); });
      });
    };
    var go = $('cxArGo'); if (go) { go.onclick = function () {
      if (CXAR.busy) { return; }
      if (!ticked.length) { toast('Tick the rows to send first (or Tick all)'); return; }
      if (CXAR.arm === 'ALL' && Date.now() - CXAR.armAt < 10000) { send(); return; }
      CXAR.arm = 'ALL'; CXAR.armAt = Date.now(); cxArPaint();
      setTimeout(function () { if (CXAR.arm === 'ALL' && Date.now() - CXAR.armAt >= 10000) { CXAR.arm = null; cxArPaint(); } }, 10100);
    }; }
    /* Done ✓ / Bring back: the row moves at once (no waiting, no flicker back), then the Engine's answer is shown — if it
       did not save, the row is put back where it was and the box says so */
    var arDoneMany = function (refs, what, done) {
      done = done !== false;
      var d0 = CXAR.data, keep = JSON.parse(JSON.stringify({ rows: d0.rows || [], cleared: d0.cleared || [] }));
      var now = new Date().toISOString(), set = {}; refs.forEach(function (r) { set[r] = 1; });
      if (done) {
        var moved = (d0.rows || []).filter(function (x) { return set[x.ref]; });
        d0.rows = (d0.rows || []).filter(function (x) { return !set[x.ref]; });
        d0.cleared = moved.map(function (x) { return Object.assign({}, x, { cleared_at: now }); }).concat(d0.cleared || []);
      } else {
        var back = (d0.cleared || []).filter(function (x) { return set[x.ref]; });
        d0.cleared = (d0.cleared || []).filter(function (x) { return !set[x.ref]; });
        d0.rows = (d0.rows || []).concat(back.map(function (x) { return Object.assign({}, x, { cleared_at: '' }, x.status === 'REMOVED' ? { status: x.removed_prev || 'BLOCKED', removed_at: '', removed_by: '' } : {}); }));
      }
      refs.forEach(function (r) { delete CXAR.tick[r]; delete CXAR.ftick[r]; });
      CXAR.ep++; cxArPaint();
      api('csRefundBox', done ? { done: refs } : { undone: refs }).then(function (r) {
        CXAR.data = r; CXAR.ep++;
        var still = (r.rows || []).filter(function (x) { return done && set[x.ref]; });
        cxArPaint();
        toast(still.length ? (refs.length - still.length) + ' cleared · ' + still.length + ' could not be cleared (eBay is answering it right now — try again in a minute)'
          : done ? 'Cleared ' + what + ' ✓ — under “Cleared” if you need any back' : 'Back on the box ✓');
      }).catch(function (e) {
        d0.rows = keep.rows; d0.cleared = keep.cleared; CXAR.ep++; cxArPaint();
        toast('Not saved — nothing changed: ' + ((e && e.message) || e));
      });
    };
    var arDone = function (ref, done) { arDoneMany([ref], 'the row', done); };
    Array.prototype.forEach.call(box.querySelectorAll('[data-ar-done]'), function (el) {
      el.onclick = function () {
        if (CXAR.busy) { return; }
        var ref = el.getAttribute('data-ar-done'), k = 'D:' + ref;
        if (el.getAttribute('data-pend') !== '1' || (CXAR.arm === k && Date.now() - CXAR.armAt < 10000)) { CXAR.arm = null; arDone(ref, true); return; }
        CXAR.arm = k; CXAR.armAt = Date.now(); cxArPaint();
        setTimeout(function () { if (CXAR.arm === k && Date.now() - CXAR.armAt >= 10000) { CXAR.arm = null; cxArPaint(); } }, 10100);
      };
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-ar-back]'), function (el) { el.onclick = function () { arDone(el.getAttribute('data-ar-back'), false); }; });
    /* 17 Dec 2026 (owner): Remove — a second press within 10 s (red when armed); the row moves to "Cleared" as
       "Removed — no refund" at once, then the Engine's answer is shown (put back if it did not save) */
    var arRemove = function (ref) {
      var d0 = CXAR.data, keep = JSON.parse(JSON.stringify({ rows: d0.rows || [], cleared: d0.cleared || [] })), now = new Date().toISOString();
      var moved = (d0.rows || []).filter(function (x) { return x.ref === ref; });
      d0.rows = (d0.rows || []).filter(function (x) { return x.ref !== ref; });
      d0.cleared = moved.map(function (x) { return Object.assign({}, x, { removed_prev: x.status, status: 'REMOVED', cleared_at: now, removed_at: now, removed_by: (STATE.user && STATE.user.name) || '' }); }).concat(d0.cleared || []);
      delete CXAR.tick[ref]; delete CXAR.ftick[ref];
      CXAR.ep++; cxArPaint();
      api('csRefundBox', { remove: [ref] }).then(function (r) {
        CXAR.data = r; CXAR.ep++; cxArPaint();
        var nr = (r && r.remove && r.remove.not_removed) || [];
        toast(nr.length ? 'Not removed — eBay is answering it right now, or it is already refunded (the box shows it as it stands)' : 'Removed ✓ — no refund will be sent from it, and its Midnight row says so. Under “Cleared”, Bring back undoes it.');
      }).catch(function (e) { d0.rows = keep.rows; d0.cleared = keep.cleared; CXAR.ep++; cxArPaint(); toast('Not saved — nothing changed: ' + ((e && e.message) || e)); });
    };
    Array.prototype.forEach.call(box.querySelectorAll('[data-ar-rm]'), function (el) {
      el.onclick = function () {
        if (CXAR.busy) { return; }
        var ref = el.getAttribute('data-ar-rm'), k = 'R:' + ref;
        if (CXAR.arm === k && Date.now() - CXAR.armAt < 10000) { CXAR.arm = null; arRemove(ref); return; }
        CXAR.arm = k; CXAR.armAt = Date.now(); cxArPaint();
        setTimeout(function () { if (CXAR.arm === k && Date.now() - CXAR.armAt >= 10000) { CXAR.arm = null; cxArPaint(); } }, 10100);
      };
    });
    var ct = $('cxArClr'); if (ct) { ct.onclick = function () { CXAR.showCleared = !CXAR.showCleared; cxArPaint(); }; }
    cxBoxBind(box, cxArPaint);
  }
  /* 14 Dec 2026 (owner: "Yes, go LIVE" for the midnight cancellations): "Buyer cancellations · 00:00 UK" — every buyer's
     cancellation request still open on eBay, what the Engine decided from the order book, when it answers, and the
     SHADOW / LIVE switch. LIVE is the owner's own press (Management only) after a confirmation listing what LIVE does
     with the requests open right now; SHADOW is one press, any time. Everyone else on the page sees it read-only.
     Click boxes only, never dropdowns. */
  var CXCN = { data: null, confirm: false, busy: false, showDone: false, arm: null, armAt: 0, sending: {} };
  /* 14 Dec 2026 (owner: "if I approve, I should have the acceptance option here so its refund happens"): after a press
     the Engine answers the request on eBay in the background — the box reads itself every 3 s until the row is
     answered (it moves to "Finished") or eBay refused it (red), and says which in a toast */
  function cxCnPollFor(ref) {
    var n = 0;
    var tick = function () {
      if (!$('cxCn')) { return; }
      n++;
      api('csCancelBox', {}).then(function (r) {
        CXCN.data = r;
        var row = (r.rows || []).filter(function (x) { return String(x.ref) === String(ref); })[0];
        var fin = (r.recent || []).filter(function (x) { return String(x.ref) === String(ref); })[0];
        var over = !row || row.auto === 'FAILED' || !!fin || n >= 20;
        if (over) {
          delete CXCN.sending[ref];
          if (fin) { CXCN.showDone = true; toast((fin.status === 'MOOT' ? 'Already closed on eBay — nothing sent. ' : fin.decision === 'ACCEPT' ? 'Accepted on eBay — eBay refunds the buyer. ' : 'Declined on eBay. ') + String(fin.note || '').slice(0, 160)); }
          else if (row && row.auto === 'FAILED') { toast('eBay refused it — ' + String(row.note || '').slice(0, 160)); }
          else if (n >= 20) { toast('Still with eBay — the box shows the answer when it comes'); }
        }
        cxCnPaint();
        if (!over) { setTimeout(tick, 3000); }
      }).catch(function () { if (n < 20) { setTimeout(tick, 3000); } else { delete CXCN.sending[ref]; cxCnPaint(); } });
    };
    setTimeout(tick, 2500);
  }
  function cxCnUkHour(t) { try { return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', hourCycle: 'h23' }).format(new Date(t))) % 24; } catch (e) { return new Date(t).getUTCHours(); } }
  /* the Engine's hourly run answers a request at 00:00 UK, or earlier at the first hour eBay's deadline is dh hours away or less */
  function cxCnWhen(deadline, dh) {
    var dl = Date.parse(deadline || ''), t = Math.ceil(Date.now() / 36e5) * 36e5;
    for (var i = 0; i < 120; i++, t += 36e5) {
      if (cxCnUkHour(t) === 0) { return { t: t, why: 'midnight' }; }
      if (isFinite(dl) && (dl - t) / 36e5 <= (dh || 30)) { return { t: t, why: 'deadline' }; }
    }
    return null;
  }
  function cxCnLoad() {
    var box = $('cxCn'); if (!box) { return; }
    return api('csCancelBox', {}).then(function (r) { CXCN.data = r; cxCnPaint(); }).catch(function () { if (!CXCN.data) { box.innerHTML = ''; } });
  }
  function cxCnSay(r, live, cap) {
    var where = r.where ? ' (' + r.where + ')' : '';
    if (r.auto === 'FAILED') { return ['eBay refused — ' + String(r.note || '').slice(0, 140) + (r.tries < 3 ? ' · tried again next hour' : ' · a person answers it in Seller Hub'), '#f85149']; }
    if (r.auto === 'SENDING') { return ['Sending to eBay…', '#58a6ff']; }
    if (r.auto === 'REVIEW') { return ['A person decides — ' + String(r.note || '').replace(/^manual review — /, ''), '#f85149']; }
    if (r.auto === 'DEFERRED') { return [(live ? 'Accept' : 'Would accept') + ' at the next 00:00 UK — ' + cap + ' already accepted today on this account', '#f0b429']; }
    if (r.decision === 'ACCEPT') { return [(live ? 'Accept' : 'Would accept') + ' — not ordered on AliExpress yet' + where + ' · eBay refunds the buyer', live ? '#3fb950' : '#f0b429']; }
    if (r.decision === 'DECLINE') { return [(live ? 'Decline' : 'Would decline') + ' — already ordered' + where + ' · the buyer gets the dispatched message', live ? '#3fb950' : '#f0b429']; }
    return ['Decided at 00:00 UK from the order book', '#8b949e'];
  }
  function cxCnWhenTxt(r, live, dh) {
    if (r.auto === 'REVIEW' || (r.auto === 'FAILED' && r.tries >= 3)) { return r.deadline ? 'a person, before ' + cxUk(r.deadline) + ' UK' : 'a person'; }
    var w = cxCnWhen(r.deadline, dh); if (!w) { return ''; }
    return (live ? 'about ' : 'if LIVE: about ') + cxUk(new Date(w.t).toISOString()) + ' UK' + (w.why === 'deadline' ? ' · eBay’s deadline is under ' + dh + ' h away by then' : '');
  }
  function cxCnPaint() {
    var box = $('cxCn'), d = CXCN.data; if (!box || !d) { return; }
    var rows = (d.rows || []).slice(), live = !!d.live, cap = d.cap || 2, dh = d.deadline_h || 30;
    var whenOf = function (r) { var w = cxCnWhen(r.deadline, dh); return w ? w.t : 9e15; };
    rows.sort(function (a, b) { return (whenOf(a) - whenOf(b)) || ((Date.parse(a.deadline || '') || 9e15) - (Date.parse(b.deadline || '') || 9e15)); });
    var person = function (r) { return r.auto === 'REVIEW' || r.auto === 'FAILED'; };
    var acc = rows.filter(function (r) { return r.decision === 'ACCEPT' && !person(r); }), dec = rows.filter(function (r) { return r.decision === 'DECLINE' && !person(r); }), rev = rows.filter(person);
    /* 16 Dec 2026 (owner): the money is the ORDER EARNING (order total − eBay's fees), never the order total */
    var accE = { s: 0, u: 0 }; acc.forEach(function (r) { var e = cxEarnShare(r, r.amount); if (e == null) { accE.u++; } else { accE.s += e; } });
    var cnEarn = function (r) { var e = cxEarnShare(r, r.amount); return e != null ? cxArMoney(e) + ' order earning' : 'order earning not known yet'; };
    var folded = cxBoxFolded('cn');
    var state = live ? '<b style="color:#3fb950">LIVE</b> — the Engine answers on eBay' : '<b style="color:#f0b429">SHADOW</b> — watching only, nothing goes to eBay';
    var sum = state + ' · ' + (rows.length ? rows.length + ' open' : 'none open') +
      (acc.length ? ' · ' + acc.length + (live ? ' to accept' : ' would be accepted') + ' (' + cxArMoney(accE.s) + ' order earning' + (accE.u ? ', +' + accE.u + ' not priced' : '') + ')' : '') +
      (dec.length ? ' · ' + dec.length + (live ? ' to decline' : ' would be declined') : '') +
      (rev.length ? ' · <span style="color:#f85149">' + rev.length + ' for a person</span>' : '');
    /* 16 Dec 2026 (owner: "the same for cancellations — how many came this month, and how much they refunded in order
       earning; each month on its own"): the month's tally, folded or open */
    var moC = cxMonthPill(d.month, 'cancels');
    var h = '<div class="cx-lbl" style="margin-top:0' + (folded ? ';margin-bottom:0' : '') + '">' + cxBoxTitle('cn', 'Buyer cancellations · 00:00 UK', sum) +
      (folded ? (moC ? '<span class="r">' + moC + '</span>' : '') : '<span class="r">read from eBay every hour · decided from the order book</span>') + '</div>';
    if (folded) { cxBoxPut(box, '#a371f7', h); cxBoxBind(box, cxCnPaint); return; }
    if (moC) { h += '<div class="cxar-solo" style="margin:0 0 8px">' + moC + '</div>'; }
    var sw = d.switched;
    h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:2px 0 8px"><span style="font-weight:700;font-size:13px">The Engine on eBay:</span>' +
      (d.may_switch
        ? '<span class="cx-box sm' + (!live ? ' on' : '') + '" data-cn-sw="off">SHADOW · watch only</span><span class="cx-box sm' + (live ? ' on' : '') + '" data-cn-sw="on">LIVE · answers on eBay</span>'
        : '<span class="cx-box sm on">' + (live ? 'LIVE · answers on eBay' : 'SHADOW · watch only') + '</span><span class="mute">only Management switches this</span>') +
      (sw && Date.parse(sw.at) ? '<span class="mute">· switched to ' + (String(sw.to).toLowerCase() === 'on' ? 'LIVE' : 'SHADOW') + ' by ' + esc(sw.by || 'Management') + ', ' + esc(cxUk(sw.at)) + ' UK</span>' : '') + '</div>';
    h += '<div class="mute" style="font-size:12.5px;line-height:1.5;margin-bottom:8px">At 00:00 UK the Engine reads each buyer’s request on eBay and the order’s row on its order book again: AliExpress order and cost both blank → <b>accept</b> on eBay (eBay refunds the buyer) and the row turns <b style="color:#ff9900">orange</b> CANCELLED · either one filled → <b>decline</b> on eBay and the buyer gets the dispatched message. At most ' + cap + ' accepted per account per day. A request whose eBay deadline is under ' + dh + ' hours away is answered at that hour instead. No order book (Yaseen Bhai) → a person decides.' +
      (d.may_act ? '<br><b style="color:#e6edf3">Your own pick, any time:</b> press <b>Accept now</b> or <b>Decline</b> on a row (twice — it asks) and the Engine answers that request on eBay at once — nobody needs to be here at night. Rows nobody presses: SHADOW → they wait; LIVE → answered at 00:00 UK by the rule above.' : '') + '</div>';
    if (CXCN.confirm && d.may_switch && !live) {
      h += '<div style="border:1px solid #3fb950;border-radius:8px;padding:10px 12px;margin:0 0 12px;background:rgba(63,185,80,.07)">' +
        '<div style="font-weight:700;font-size:14px;margin-bottom:4px">Turn LIVE on?</div>' +
        '<div style="font-size:13px">From the next hourly run the Engine answers buyers’ cancellation requests on eBay by itself — nobody presses anything per request. With the requests open now, that means:</div>' +
        '<ul style="margin:6px 0 6px 18px;padding:0;font-size:13px">' + (rows.length ? rows.map(function (r) {
          var w = cxCnWhen(r.deadline, dh), verb = person(r) ? 'A person decides' : r.decision === 'ACCEPT' ? 'Accept' : r.decision === 'DECLINE' ? 'Decline' : 'Decide at 00:00 UK';
          return '<li style="margin:2px 0"><b>' + verb + '</b> — ' + esc(r.account) + ' · order ' + esc(r.order_id) + ' · buyer ' + esc(r.buyer) +
            (verb === 'Accept' ? ' · eBay refunds the buyer · ' + esc(cnEarn(r)) : '') + (verb === 'Decline' ? ' · the buyer gets the dispatched message' : '') +
            (!person(r) && w ? ' · about ' + esc(cxUk(new Date(w.t).toISOString())) + ' UK' : '') + '</li>';
        }).join('') : '<li>nothing is open right now — new requests are answered as they come</li>') + '</ul>' +
        '<div class="mute" style="font-size:12.5px">Each request is read again on eBay and on the order book the moment before the Engine answers it — if the team orders one on AliExpress first, it is declined instead. A request eBay will not take rings Management at once. Press SHADOW here any time to stop.</div>' +
        '<div style="margin-top:10px;display:flex;gap:8px;align-items:center"><span class="cx-box on" id="cxCnYes" style="background:#238636;border-color:#238636;color:#fff">' + (CXCN.busy ? 'Switching…' : 'Yes — turn LIVE on') + '</span><span class="cx-box sm" id="cxCnNo">Cancel</span></div></div>';
    }
    if (!rows.length) { h += '<div class="mute" style="padding:4px 0">No buyer cancellation request is open on eBay right now.</div>'; }
    else {
      h += '<table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr style="text-align:left;color:#8b949e"><th style="padding:4px">Account · order</th><th style="padding-right:12px">Buyer · item</th><th style="padding-right:12px" title="The order total less eBay’s fees on the sale — hover a figure for what the buyer gets back">Order earning</th><th style="padding-right:12px">eBay deadline</th><th style="padding-right:12px">The Engine’s decision</th><th style="padding-right:12px">When</th>' + (d.may_act ? '<th style="min-width:210px">Your pick</th>' : '') + '</tr></thead><tbody>';
      rows.forEach(function (r) {
        var s = cxCnSay(r, live, cap);
        var pick = '';
        if (d.may_act) {
          if (r.auto === 'SENDING' || CXCN.sending[r.ref]) { pick = '<span style="color:#58a6ff;font-weight:600">Sending to eBay…</span>'; }
          else {
            var armA = CXCN.arm === 'A:' + r.ref && Date.now() - CXCN.armAt < 10000, armD = CXCN.arm === 'D:' + r.ref && Date.now() - CXCN.armAt < 10000;
            var amt = cxEarnShare(r, r.amount) != null ? cxArMoney(cxEarnShare(r, r.amount)) + ' earning' : 'earning not known yet';
            pick = '<span class="cx-box sm" data-cn-act="A" data-ref="' + esc(r.ref) + '" title="' + esc('Accept on eBay — eBay refunds the buyer · ' + cxEarnTip(r, r.amount)) + '" style="white-space:nowrap;' + (armA ? 'background:#da3633;border-color:#da3633;color:#fff' : 'border-color:#3fb950;color:#3fb950') + '">' +
                (armA ? 'Press again: accept on eBay · ' + amt + ' ▸' : (r.decision === 'DECLINE' ? 'Accept anyway' : 'Accept now') + ' · ' + amt) + '</span>' +
              '<div style="margin-top:6px"><span class="cx-box sm" data-cn-act="D" data-ref="' + esc(r.ref) + '" style="white-space:nowrap;' + (armD ? 'background:#da3633;border-color:#da3633;color:#fff' : '') + '">' +
                (armD ? 'Press again: decline + dispatched message ▸' : 'Decline') + '</span></div>';
          }
        }
        h += '<tr style="border-top:1px solid rgba(255,255,255,.06);vertical-align:top"><td style="padding:6px 4px"><b>' + esc(r.account) + '</b><div class="mute">order ' + esc(r.order_id) + '</div></td>' +
          '<td style="padding-right:12px">' + esc(r.buyer) + (r.title ? '<div class="mute">' + esc(String(r.title).slice(0, 60)) + '</div>' : '') + '</td>' +
          '<td style="padding-right:12px">' + (cxEarnShare(r, r.amount) != null ? '<b title="' + esc(cxEarnTip(r, r.amount)) + '" style="cursor:help">' + cxArMoney(cxEarnShare(r, r.amount)) + '</b>' : '<span class="mute" title="' + esc(cxEarnTip(r, r.amount)) + '" style="cursor:help">not known yet</span>') + '</td>' +
          '<td style="padding-right:12px">' + (r.deadline ? esc(cxUk(r.deadline)) + ' UK' : '<span class="mute">—</span>') + '</td>' +
          '<td style="max-width:340px;padding-right:12px"><span style="color:' + s[1] + ';font-weight:600">' + esc(s[0]) + '</span></td>' +
          '<td style="padding-right:12px">' + esc(cxCnWhenTxt(r, live, dh)) + '</td>' + (d.may_act ? '<td>' + pick + '</td>' : '') + '</tr>';
      });
      h += '</tbody></table>';
    }
    var recent = d.recent || [];
    if (recent.length) {
      h += '<div style="margin-top:8px"><span class="cx-box sm' + (CXCN.showDone ? ' on' : '') + '" id="cxCnDone">Finished in the last 7 days (' + recent.length + ') ' + (CXCN.showDone ? '▴' : '▾') + '</span>';
      if (CXCN.showDone) {
        h += '<div style="margin-top:6px;font-size:12.5px">' + recent.map(function (x) {
          var w = x.status === 'MOOT' ? 'closed on eBay before the Engine answered' : x.decision === 'ACCEPT' ? 'accepted on eBay · eBay refunded the buyer · ' + cnEarn(x) : 'declined on eBay';
          return '<div style="padding:4px 0;border-top:1px solid rgba(255,255,255,.05)"><b>' + esc(x.account) + '</b> · order ' + esc(x.order_id) + (x.buyer ? ' · ' + esc(x.buyer) : '') + ' — ' + esc(w) + ' <span class="mute">' + esc(cxUk(x.done_at || x.updated_at)) + ' UK · ' + esc(String(x.note || '').slice(0, 120)) + '</span></div>';
        }).join('') + '</div>';
      }
      h += '</div>';
    }
    var lr = d.last_run, lrLive = lr && lr.mode === 'LIVE';
    h += '<div class="mute" style="padding-top:8px;margin-top:8px;border-top:1px solid rgba(255,255,255,.08);font-size:12px">' +
      (lr ? 'Last run ' + esc(cxUk(lr.at)) + ' UK (' + esc(lr.mode || '') + (lr.midnight ? ', midnight' : '') + '): looked at ' + (lr.looked || 0) +
        (lr.waiting ? ' · ' + lr.waiting + ' wait for 00:00 UK' : '') + (lr.accepted ? ' · ' + lr.accepted + (lrLive ? ' accepted' : ' would accept') : '') +
        (lr.declined ? ' · ' + lr.declined + (lrLive ? ' declined' : ' would decline') : '') + (lr.review ? ' · ' + lr.review + ' for a person' : '') +
        (lr.deferred ? ' · ' + lr.deferred + ' to the next midnight' : '') + (lr.moot ? ' · ' + lr.moot + ' already closed on eBay' : '') +
        (lr.errors ? ' · <span style="color:#f85149">' + lr.errors + ' not done</span>' : '') : 'No run yet') +
      ' · every answer the Engine gives on eBay rings Management.</div>';
    cxBoxPut(box, '#a371f7', h);
    cxBoxBind(box, cxCnPaint);
    var setLive = function (on) {
      if (CXCN.busy) { return; }
      CXCN.busy = true; cxCnPaint();
      api('csAutoSwitch', { live: on ? 'on' : 'off' }).then(function () {
        CXCN.busy = false; CXCN.confirm = false;
        toast(on ? 'LIVE — from the next hourly run the Engine answers buyers’ cancellation requests on eBay' : 'SHADOW — the Engine only watches; nothing goes to eBay');
        cxCnLoad();
      }).catch(function (e) { CXCN.busy = false; toast('Not switched: ' + ((e && e.message) || e)); cxCnPaint(); });
    };
    Array.prototype.forEach.call(box.querySelectorAll('[data-cn-sw]'), function (el) {
      el.onclick = function () {
        var on = el.getAttribute('data-cn-sw') === 'on';
        if (on === live || CXCN.busy) { return; }
        if (on) { CXCN.confirm = true; cxCnPaint(); return; }
        setLive(false);
      };
    });
    var yes = $('cxCnYes'); if (yes) { yes.onclick = function () { setLive(true); }; }
    var no = $('cxCnNo'); if (no) { no.onclick = function () { CXCN.confirm = false; cxCnPaint(); }; }
    var dn = $('cxCnDone'); if (dn) { dn.onclick = function () { CXCN.showDone = !CXCN.showDone; cxCnPaint(); }; }
    /* Accept / Decline: no browser pop-up (it never showed on the owner's screen for the refund Send) — the confirm is a
       second press on the same button within 10 seconds, red when armed */
    Array.prototype.forEach.call(box.querySelectorAll('[data-cn-act]'), function (el) {
      el.onclick = function () {
        var ref = el.getAttribute('data-ref'), a = el.getAttribute('data-cn-act'), key = a + ':' + ref;
        if (CXCN.sending[ref]) { return; }
        if (CXCN.arm === key && Date.now() - CXCN.armAt < 10000) {
          CXCN.arm = null; CXCN.sending[ref] = a; cxCnPaint();
          api('csCancelAct', { ref: ref, act: a === 'A' ? 'ACCEPT' : 'DECLINE', confirm: 'CANCEL' }).then(function () {
            toast(a === 'A' ? 'Accepting on eBay — the row updates in a moment' : 'Declining on eBay — the row updates in a moment');
            cxCnPollFor(ref);
          }).catch(function (e) { delete CXCN.sending[ref]; toast('Not sent: ' + ((e && e.message) || e)); cxCnLoad(); });
          return;
        }
        CXCN.arm = key; CXCN.armAt = Date.now(); cxCnPaint();
        setTimeout(function () { if (CXCN.arm === key && Date.now() - CXCN.armAt >= 10000) { CXCN.arm = null; cxCnPaint(); } }, 10100);
      };
    });
  }
  /* 13 Dec 2026 (owner): "Ask eBay to step in · item not received · 00:01 UK". Paste any request / case / order / tracking
     numbers (one or hundreds, any account) or take every open request; the Engine finds whose each is, reads eBay and the
     parcel record, and writes the owner's SOP text with that parcel's own facts in paragraph 2. Nothing reaches eBay until
     a row is sent: Tonight 00:01 (queued for the 00:01 UK run) or Step in now (only where eBay's window is already over),
     After the step-in the Engine reads eBay every hour until the case is closed and reports back.
     Same day (owner): "show me which message you are going to attach and send, so I can confirm" — every row shows its own
     paragraph 2, and every send opens a confirmation listing the FULL message eBay will get with each case; nothing is
     queued until "Yes". The box is the FIRST thing on the page (the owner could not find it under the refund box), and it
     draws at once with a loading line instead of waiting for the Engine.
     Click boxes only, never dropdowns. Management only; hidden for everyone else. */
  /* 16 Dec 2026 (owner): tick = rows ticked for one Done / one Check again; chk = rows being checked right now (ref →
     when); res = the answer of the last Check again / Done, kept on the box until closed; ep = bumped by every press, so
     a read that left before the press never paints the old state back (the "changes, then goes back" the owner saw) */
  var CXSI = { data: null, err: '', pick: {}, open: {}, busy: false, msg: '', arm: null, armAt: 0, poll: null, tplOpen: false, draft: '', tplDraft: null, confirm: null, confirmScroll: false, showCleared: false, reading: false, tick: {}, chk: {}, res: null, ep: 0, rconfirm: null, rbusy: false };
  function cxSiAgo(iso) { var ms = Date.now() - Date.parse(iso || ''); if (!(ms >= 0)) { return ''; } var hr = Math.floor(ms / 3600000); return hr < 1 ? 'just now' : hr < 48 ? hr + ' h ago' : Math.floor(hr / 24) + ' days ago'; }
  /* 14 Dec 2026 (owner): "give Husnain exactly the access you gave me on the page" — the Team Lead sees and works
     both boxes (step-in and approved refunds) as the owner does; the engine opens the same routes to him */
  function cxSiOk() { return !!(STATE.user && (['Management', 'Team Lead'].indexOf(String(STATE.user.role || '')) >= 0 || STATE.user.super)); }
  /* the case's own lines — paragraph 2 exactly as the message carries it */
  function cxSiP2(f) { f = f || {}; return 'Carrier: ' + (f.carrier || '[missing]') + '\nTracking Number: ' + (f.tracking || '[missing]') + '\nDispatch Date: ' + (f.dispatch_date || '[missing]') + '\nDelivery Date: ' + (f.delivery_date || '[missing]') + '\nDelivery Status: ' + (f.delivery_status || '[missing]'); }
  function cxSiConfirmHtml(d) {
    var c = CXSI.confirm, now = c.when === 'now';
    var rows = (d.rows || []).filter(function (r) { return c.refs.indexOf(r.ref) >= 0; });
    var n = rows.length;
    var h = '<div id="cxSiConf" style="margin:6px 0 14px;padding:12px 14px;border:2px solid #f0b429;border-radius:8px;background:rgba(240,180,41,.06)">' +
      '<div style="font-weight:700;font-size:14px">' + (now ? 'Step in now on ' : 'Queue for the 00:01 UK run: ') + n + ' case' + (n > 1 ? 's' : '') + ' — below is the exact message eBay will get with ' + (n > 1 ? 'each one' : 'it') + '. Please read and confirm.</div>';
    rows.forEach(function (r) {
      h += '<div style="margin-top:12px"><b>' + esc(r.account) + '</b> · request ' + esc(r.inquiry_id) + (r.order_id ? ' · order ' + esc(r.order_id) : '') + (r.buyer ? ' · ' + esc(r.buyer) : '') +
        ' — <span style="color:#58a6ff;font-weight:600">' + (now ? (r.open_now ? 'steps in the moment you press Yes' : 'eBay opens it ' + esc(cxUk(r.opens_at)) + ' UK, so it is queued for that night') : 'steps in ' + esc(cxUk(r.run_at || d.next_run)) + ' UK') + '</span>' +
        '<pre style="white-space:pre-wrap;margin:6px 0 0;padding:10px 12px;background:rgba(255,255,255,.05);border-radius:6px;font:13px/1.45 ui-sans-serif,system-ui">' + esc(r.message || '') + '</pre></div>';
    });
    if (!n) { h += '<div class="mute" style="margin-top:8px">These cases are no longer waiting to be sent.</div>'; }
    h += '<div style="display:flex;gap:10px;align-items:center;margin-top:12px;flex-wrap:wrap">' +
      (n ? '<span class="cx-box on" id="cxSiYes" style="background:#238636;border-color:#238636;color:#fff">' + (CXSI.busy ? 'Working…' : now ? 'Yes — step in now with ' + (n > 1 ? 'these ' + n + ' messages' : 'this message') + ' ▸' : 'Yes — queue ' + (n > 1 ? 'these ' + n + ' messages' : 'this message') + ' for 00:01 ▸') + '</span>' : '') +
      '<span class="cx-box sm" id="cxSiNo">Cancel</span><span class="mute">Nothing goes to eBay until you press Yes.</span></div></div>';
    return h;
  }
  var CXSI_ST = { CHECKING: ['Checking on eBay…', '#58a6ff'], CHECKED: ['Ready — pick and send', '#f0b429'], HELD: ['Not sendable', '#f85149'], FAILED: ['eBay refused', '#f85149'], QUEUED: ['Queued for the 00:01 run', '#58a6ff'], SENDING: ['Stepping in…', '#58a6ff'],
    STEPPED_IN: ['Stepped in — waiting for eBay’s decision', '#3fb950'], WATCHING: ['eBay already on it — waiting for eBay’s decision', '#3fb950'], CONCLUDED: ['Concluded', '#3fb950'], CLOSED: ['Closed on eBay — nothing needed', '#8b949e'], NOT_INR: ['Not item-not-received', '#8b949e'],
    REFUNDING: ['Refunding the buyer on eBay…', '#58a6ff'], REFUNDED: ['Refunded in full — not delivered', '#f0b429'] };
  /* 17 Dec 2026 (owner, on request 5392567981 — "✗ eBay's own tracking: in transit", "✗ Courier: NOT delivered", Delivery
     Date and Delivery Status [missing]: "where the buyer has not had the delivery, build me an option to refund the
     buyer — for this case and every such case you mark red from now on"). The Engine marks such a row refund_ok; the
     press shows what will happen first, and the Engine reads eBay, the order and the courier again before any money. */
  function cxSiRfTip(r) { return 'The buyer gets back ' + cxArMoney(r.claim) + ' in full on the request (eBay’s own refund; eBay closes the request)' + (cxEarn(r) != null ? ' · order earning ' + cxArMoney(cxEarn(r)) : '') + ' · eBay, the order and the courier are read again first — a parcel shown delivered by then is NOT refunded'; }
  /* a row refunded from here: order earning, who and when, and the RETURNS & REFUNDS row written behind it */
  function cxSiRefundedHtml(r) {
    var e = cxEarn(r), sh = String(r.refund_sheet || '');
    var shTxt = !sh || /^WRITING /.test(sh) ? '<div class="mute">RETURNS &amp; REFUNDS row being written…</div>'
      : /^ERR /.test(sh) ? '<div style="color:#f0b429">RETURNS &amp; REFUNDS row not written yet — tried again within the hour</div>'
      : /^RETURNS not written/.test(sh) ? '<div style="color:#f0b429">' + esc(sh) + '</div>'
      : '<div style="color:#3fb950">✓ ' + esc(sh.replace(/^RETURNS /, 'RETURNS & REFUNDS ')) + '</div>';
    return '<div class="cxsi-rfn" title="' + esc((Number(r.refund_amount) ? 'The buyer got back ' + cxArMoney(r.refund_amount) + ' in full · ' : '') + (r.refund_note || '')) + '">' +
      '<b style="color:#f0b429">' + (e != null ? cxArMoney(e) + ' order earning' : 'order earning not known yet') + '</b> · by ' + esc(r.refund_by || '?') + (r.refund_at ? ' ' + esc(cxUk(r.refund_at)) + ' UK' : '') + shTxt + '</div>';
  }
  function cxSiRefundConfirmHtml(d) {
    var c = CXSI.rconfirm, rows = (d.rows || []).filter(function (r) { return c.refs.indexOf(r.ref) >= 0 && r.refund_ok; }), n = rows.length;
    var tot = rows.reduce(function (a, r) { return a + (Number(r.claim) || 0); }, 0), te = 0, tu = 0;
    rows.forEach(function (r) { var e = cxEarn(r); if (e == null) { tu++; } else { te += e; } });
    var h = '<div id="cxSiRConf" style="margin:6px 0 14px;padding:12px 14px;border:2px solid #f85149;border-radius:8px;background:rgba(248,81,73,.06)">' +
      '<div style="font-weight:700;font-size:14px">Refund ' + n + ' buyer' + (n === 1 ? '' : 's') + ' in full — the parcel was not delivered. Please read and confirm.</div>' +
      '<div class="mute" style="margin-top:4px">eBay refunds each buyer IN FULL on their item-not-received request (the amount eBay holds on it — hover a row to see it) and closes the request. A refund cannot be undone. The moment before, the Engine reads eBay’s request, the order and the courier again — if the parcel shows delivered by then, the buyer already has money back, or the request is closed or with eBay, nothing is sent for that row.</div>';
    rows.forEach(function (r) {
      var f = r.facts || {}, e = cxEarn(r);
      h += '<div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.08)" title="' + esc(cxSiRfTip(r)) + '"><b>' + esc(r.account) + '</b> · request ' + esc(r.inquiry_id) + (r.order_id ? ' · order ' + esc(r.order_id) : '') +
        ' — refund in full · ' + (e != null ? '<b>' + cxArMoney(e) + '</b> order earning' : 'order earning not known yet') +
        '<div class="mute ell">' + esc(String(r.title || '').slice(0, 90)) + '</div>' +
        (r.checks || []).filter(function (x) { return !x.ok; }).map(function (x) { return '<div style="color:#f85149;font-size:12px">✘ ' + esc(x.text) + '</div>'; }).join('') +
        '<div style="font-size:12px">Delivery Date: ' + esc(f.delivery_date || '[missing]') + ' · Delivery Status: ' + esc(f.delivery_status || '[missing]') + '</div></div>';
    });
    if (!n) { h += '<div class="mute" style="margin-top:8px">These requests can no longer be refunded from here (refunded already, closed, or being read again) — the rows show why.</div>'; }
    h += '<div style="display:flex;gap:10px;align-items:center;margin-top:12px;flex-wrap:wrap">' +
      (n ? '<span class="cx-box on" id="cxSiRYes" title="' + esc('eBay refunds the buyer' + (n > 1 ? 's ' : ' ') + cxArMoney(tot) + (n > 1 ? ' in all' : '') + ' · order earning ' + cxArMoney(te) + (tu ? ' (+' + tu + ' not priced yet)' : '')) + '" style="background:#da3633;border-color:#da3633;color:#fff">' +
        (CXSI.rbusy ? 'Refunding on eBay…' : 'Yes — refund ' + (n > 1 ? 'these ' + n + ' buyers' : 'this buyer') + ' in full · ' + cxArMoney(te) + ' earning' + (tu ? ' (+' + tu + ' not priced)' : '') + ' ▸') + '</span>' : '') +
      '<span class="cx-box sm" id="cxSiRNo">Cancel</span><span class="mute">Nothing goes to eBay until you press Yes.</span></div></div>';
    return h;
  }
  function cxSiLoad(payload) {
    var box = $('cxSi'); if (!box) { return; }
    if (!cxSiOk()) { box.innerHTML = ''; box._cxBd = null; return; }
    if (!CXSI.data) { cxSiPaint(); }
    var ep = CXSI.ep;
    return api('csStepIn', payload || {}).then(function (r) {
      /* a plain read that left before a press: dropped (the press reads the box itself when it is answered) */
      if (!payload && ep !== CXSI.ep) { return; }
      CXSI.data = r; CXSI.err = ''; if (payload) { CXSI.busy = false; } cxSiPaint(); cxSiPollIf();
    }).catch(function (e) { var m = (e && e.message) || String(e); if (payload) { CXSI.busy = false; CXSI.msg = 'Not checked: ' + m; } else { CXSI.err = m; } cxSiPaint(); cxSiPollIf(); });
  }
  function cxSiPollIf() {
    clearTimeout(CXSI.poll);
    var d = CXSI.data;
    if (!d) { if (CXSI.err) { CXSI.poll = setTimeout(function () { if ($('cxSi')) { cxSiLoad(); } }, 15000); } return; }
    var busy = (d.pending || 0) > 0 || (d.rows || []).some(function (r) { return r.status === 'CHECKING' || r.status === 'SENDING' || (r.status === 'REFUNDING' && !r.refund_stale); });
    if (busy) { CXSI.poll = setTimeout(function () { if ($('cxSi')) { cxSiLoad(); } }, 3000); }
  }
  /* fresh rows from the Engine go straight into the box: a row the Engine cleared (closed on eBay) moves to "Cleared" */
  function cxSiMerge(fresh) {
    var d = CXSI.data; if (!d) { return; }
    var rows = d.rows || [], cleared = d.cleared || [];
    fresh.forEach(function (x) {
      var i = -1; rows.forEach(function (r, j) { if (r.ref === x.ref) { i = j; } });
      if (x.status === 'DISMISSED') {
        if (i >= 0) { rows.splice(i, 1); }
        cleared = [x].concat(cleared.filter(function (c) { return c.ref !== x.ref; }));
        delete CXSI.tick[x.ref];
      } else if (i >= 0) { rows[i] = x; } else { rows.push(x); }
    });
    d.rows = rows; d.cleared = cleared;
  }
  /* one line per row for the answer panel, in the owner's words */
  function cxSiWho(r) {
    return '<b>' + esc(r.account || '') + '</b> · ' + (r.kind === 'CASE' ? 'case ' + esc(r.case_id) : 'request ' + esc(r.inquiry_id || r.ref)) + (r.buyer ? ' · ' + esc(r.buyer) : '') + (r.order_id ? ' <span class="mute">· order ' + esc(r.order_id) + '</span>' : '');
  }
  function cxSiCheckLine(ref, r) {
    if (!r) { return { k: 'info', h: esc(ref) + ' — not on the box any more' }; }
    var f = r.facts || {}, who = cxSiWho(r), bad = (r.checks || []).filter(function (c) { return !c.ok; });
    if (r.status === 'DISMISSED' || r.status === 'CLOSED') {
      return { k: 'ok', h: who + ' — <b>' + esc(r.outcome || 'closed on eBay') + '</b> → taken off the box (under “Cleared”) · nothing to step in, nothing to refund' };
    }
    if (r.status === 'CHECKING') { return { k: 'run', h: who + ' — still reading eBay and the courier; the row updates by itself' }; }
    if ((r.status === 'CHECKED' || r.status === 'FAILED') && r.go) {
      return { k: 'ok', h: who + ' — <b>ready to send ✓</b>' + (f.delivery_date && !/missing/i.test(f.delivery_date) ? ' · delivered ' + esc(f.delivery_date) : '') + (f.delivery_status ? ' · ' + esc(f.delivery_status) : '') + ' <span class="mute">· pick Tonight 00:01 on the row</span>' };
    }
    if (r.status === 'NOT_INR') { return { k: 'info', h: who + ' — not an item-not-received request' }; }
    if (/^check failed/i.test(r.note || '')) { return { k: 'no', h: who + ' — <b>could not be checked</b>: ' + esc(String(r.note).slice(0, 160)) + ' <span class="mute">· press Check again in a minute</span>' }; }
    return { k: 'wn', h: who + ' — <b>still not sendable</b>' + (bad.length ? ': ' + bad.slice(0, 3).map(function (c) { return esc(c.text); }).join(' · ') + (bad.length > 3 ? ' <span class="mute">(+' + (bad.length - 3) + ' more on the row)</span>' : '') : '') +
      (r.refund_ok ? ' <span style="color:#f85149;font-weight:600">· not delivered — “Refund the buyer” is on the row</span>' : '') };
  }
  function cxSiResHtml() {
    var R = CXSI.res; if (!R) { return ''; }
    var by = {}; ((CXSI.data || {}).rows || []).concat((CXSI.data || {}).cleared || []).forEach(function (r) { if (!by[r.ref]) { by[r.ref] = r; } });
    var lines = [], n = { ok: 0, wn: 0, no: 0, run: 0 };
    /* 17 Dec 2026: the answer to "Refund the buyer" — one line per request, eBay's own answer */
    if (R.kind === 'refund') {
      /* money said as ORDER EARNING; what the buyer got back is in the hover (owner, 16 Dec 2026) */
      var earnT = 0, earnU = 0;
      var okLine = function (who, r, amt, note) {
        var e = r ? cxEarn(r) : null; if (e == null) { earnU++; } else { earnT += e; }
        return { k: 'ok', h: '<span title="' + esc('The buyer got back ' + cxArMoney(amt) + ' in full' + (note ? ' · ' + note : '')) + '">' + who + ' — <b>refunded in full</b>' + (e != null ? ' · <b>' + cxArMoney(e) + '</b> order earning' : ' · order earning not known yet') + ' <span class="mute">· eBay closes the request</span></span>' };
      };
      R.refs.forEach(function (ref) {
        var r = by[ref], who = r ? cxSiWho(r) : esc(ref), x = (R.after || {})[ref];
        var l;
        if (R.err && !x) { l = { k: 'no', h: who + ' — the press did not finish: ' + esc(R.err) + ' <span class="mute">· the row shows where it stands (a refund is never sent twice)</span>' }; }
        else if (x && x.status === 'REFUNDED') { l = okLine(who, r, x.amount, x.note); }
        else if (x) { l = { k: 'no', h: who + ' — <b>NOT refunded</b>: ' + esc(x.note || x.status) }; }
        else if (r && r.status === 'REFUNDED') { l = okLine(who, r, r.refund_amount, r.refund_note); }
        else if (!R.done || (r && r.status === 'REFUNDING' && !r.refund_stale)) { l = { k: 'run', h: who + ' — eBay, the order and the courier read again, then the refund…' }; }
        else if (r && /^NOT refunded/.test(r.refund_note || '')) { l = { k: 'no', h: who + ' — <b>NOT refunded</b>: ' + esc(String(r.refund_note).replace(/^NOT refunded [^—]*— /, '')) }; }
        else { l = { k: 'info', h: who + ' — ' + esc((r && r.refund_note) || 'see the row') }; }
        n[l.k] = (n[l.k] || 0) + 1; lines.push(l);
      });
      var tR = !R.done ? 'Refunding ' + R.refs.length + ' on eBay — reading eBay, the order and the courier again first…'
        : 'Refund ' + cxArClock(R.at) + ' UK' + (R.secs ? ' · ' + R.secs.toFixed(1) + ' s' : '') + ' — ' + ([n.ok ? n.ok + ' refunded in full ✓ (' + cxArMoney(earnT) + ' order earning' + (earnU ? ', +' + earnU + ' not priced' : '') + ')' : '', n.no ? n.no + ' NOT refunded ✗' : '', n.run ? n.run + ' still with eBay' : ''].filter(Boolean).join(' · ') || 'done');
      return cxResHtml({ title: tR, sub: R.done ? 'each line is eBay’s own answer · the RETURNS & REFUNDS row is written behind it' : '', lines: lines }, 'cxSiResX');
    }
    if (R.kind === 'check') {
      R.refs.forEach(function (ref) {
        var l = !R.done ? { k: 'run', h: (by[ref] ? cxSiWho(by[ref]) : esc(ref)) + ' — reading eBay’s request, the order and the courier now…' } : R.err ? { k: 'no', h: (by[ref] ? cxSiWho(by[ref]) : esc(ref)) + ' — not checked: ' + esc(R.err) } : cxSiCheckLine(ref, R.after[ref] || by[ref]);
        n[l.k] = (n[l.k] || 0) + 1; lines.push(l);
      });
      var nReady = R.done ? R.refs.filter(function (k) { var x = R.after[k]; return x && (x.status === 'CHECKED' || x.status === 'FAILED') && x.go; }).length : 0;
      var nGone = R.done ? R.refs.filter(function (k) { var x = R.after[k]; return x && (x.status === 'DISMISSED' || x.status === 'CLOSED'); }).length : 0;
      var title = !R.done ? 'Checking ' + R.refs.length + ' on eBay and with the courier…'
        : R.err ? 'Check again failed — nothing changed'
        : 'Checked again ' + cxArClock(R.at) + ' UK' + (R.secs ? ' · ' + R.secs.toFixed(1) + ' s' : '') + ' — ' + ([nReady ? nReady + ' ready to send ✓' : '', nGone ? nGone + ' closed on eBay, taken off ✓' : '', n.wn ? n.wn + ' still not sendable' : '', n.no ? n.no + ' could not be checked ✗' : '', n.run ? n.run + ' still reading' : ''].filter(Boolean).join(' · ') || 'done');
      return cxResHtml({ title: title, sub: R.done && !R.err ? 'each line is what eBay and the courier say right now' : '', lines: lines }, 'cxSiResX');
    }
    /* Done ✓ */
    R.refs.forEach(function (ref) {
      var r = by[ref], who = r ? cxSiWho(r) : esc(ref);
      if (!R.done) { lines.push({ k: 'run', h: who + ' — clearing…' }); return; }
      if (R.err) { lines.push({ k: 'no', h: who + ' — not cleared: ' + esc(R.err) }); return; }
      if ((R.bad || []).indexOf(ref) >= 0) { lines.push({ k: 'no', h: who + ' — <b>NOT cleared</b>: it changed on the Engine a moment ago (being stepped in on eBay right now, or already cleared) — the box shows it as it stands' }); return; }
      lines.push({ k: 'ok', h: who + ' — cleared off the box ✓ <span class="mute">(“Bring back” under Cleared undoes it)</span>' });
    });
    var nb = (R.bad || []).length, nk = R.refs.length - nb;
    return cxResHtml({ title: !R.done ? 'Clearing ' + R.refs.length + '…' : R.err ? 'Done ✓ failed — nothing changed' : 'Done ✓ — ' + nk + ' cleared' + (nb ? ' · ' + nb + ' NOT cleared ✗' : ''), lines: lines }, 'cxSiResX');
  }
  function cxSiPaint() {
    var box = $('cxSi'); if (!box) { return; }
    var fa = document.activeElement, faId = fa && box.contains(fa) ? fa.id : '', sel = faId ? [fa.selectionStart, fa.selectionEnd] : null;
    var loading = !CXSI.data;
    var d = CXSI.data || { rows: [], inbox: [], runs: [], auto: 'off', dispatch: 'ebay', template: '', default_template: '', next_run: '' }, rows = d.rows || [];
    var armed = function (k) { return CXSI.arm === k && Date.now() - CXSI.armAt < 10000; };
    var red = 'background:#da3633;border-color:#da3633;color:#fff';
    var of = function (sts) { return rows.filter(function (r) { return sts.indexOf(r.status) >= 0; }); };
    var ready = of(['CHECKED', 'FAILED']).filter(function (r) { return r.go; });
    ready.forEach(function (r) { if (!CXSI.pick[r.ref]) { CXSI.pick[r.ref] = r.status === 'FAILED' ? 'HOLD' : 'TONIGHT'; } });
    var picked = ready.filter(function (r) { return CXSI.pick[r.ref] === 'TONIGHT'; });
    var nQ = of(['QUEUED', 'SENDING']).length, nE = of(['STEPPED_IN', 'WATCHING']).length, nC = of(['CONCLUDED', 'CLOSED']).length, nH = of(['HELD']).length + of(['FAILED']).filter(function (r) { return !r.go; }).length, nK = of(['CHECKING']).length;
    /* 17 Dec 2026: refunded from here (not delivered), being refunded, and how many of the not-sendable can be refunded */
    var nRd = of(['REFUNDED']).length, nRg = of(['REFUNDING']).filter(function (r) { return !r.refund_stale; }).length, nRok = rows.filter(function (r) { return r.refund_ok; }).length;
    var tally = [[ready.length, 'ready for you', '#f0b429'], [nQ, 'queued for 00:01', '#58a6ff'], [nE, 'with eBay, waiting for its decision', '#3fb950'], [nC, 'concluded', '#3fb950'], [nH, 'not sendable' + (nRok ? ' (' + nRok + ' not delivered — can be refunded)' : ''), '#f85149'], [nK, 'being checked', '#58a6ff'], [nRg, 'being refunded', '#58a6ff'], [nRd, 'refunded in full (not delivered)', '#f0b429']].filter(function (x) { return x[0]; });
    var folded = cxBoxFolded('si');
    /* the Engine's own clearing today: requests eBay shows closed (mostly the buyer closing it once the parcel arrived) */
    var ukToday = cxArDayKey(new Date().toISOString());
    var autoGone = (d.cleared || []).filter(function (c) { return c.cleared_by === 'Engine' && c.cleared_at && cxArDayKey(c.cleared_at) === ukToday; }).length;
    var h = '<div class="cx-lbl" style="margin-top:0' + (folded ? ';margin-bottom:0' : '') + '">' + cxBoxTitle('si', 'Ask eBay to step in · item not received · 00:01 UK', loading ? 'loading…' : (tally.map(function (x) { return x[0] + ' ' + x[1]; }).join(' · ') || 'nothing on the box')) +
      (folded ? '' : '<span class="r">' + (d.next_run ? 'next run ' + esc(cxUk(d.next_run)) + ' UK · ' : '') + 'every case with eBay is read every hour until it closes — a bell the moment eBay acts</span>') + '</div>';
    if (folded) { cxBoxPut(box, '#58a6ff', h); cxBoxBind(box, cxSiPaint); return; }
    h += cxSiResHtml();
    if (CXSI.confirm && !loading) { h += cxSiConfirmHtml(d); }
    if (CXSI.rconfirm && !loading) { h += cxSiRefundConfirmHtml(d); }
    h += '<div style="display:flex;flex-wrap:wrap;gap:16px;align-items:center;margin:2px 0 10px;font-size:13px">' + tally.map(function (x) { return '<span><b style="color:' + x[2] + '">' + x[0] + '</b> ' + x[1] + '</span>'; }).join('') +
      (nE ? '<span class="cx-box sm" id="cxSiRead">' + (CXSI.reading ? 'Reading eBay…' : 'Read eBay now ▸') + '</span>' : '') +
      (nC && !ready.length && !nQ && !nE && !nK ? '<span style="color:#3fb950;font-weight:700">All clear — every case sent is concluded ✓</span>' : '') +
      (loading ? '<span class="mute">' + (CXSI.err ? 'Could not load the list (' + esc(CXSI.err) + ') — trying again; pasting IDs still works' : 'Loading the list…') + '</span>' : !rows.length ? '<span class="mute">Nothing on the box yet.</span>' : '') + '</div>';
    /* 14 Dec 2026 (owner: "show me cases 4–5 days ahead"): new requests join by themselves every hour */
    if (!loading) { h += '<div class="mute" style="margin:-4px 0 10px;font-size:12px">New item-not-received requests join this box by themselves every hour and are checked on eBay, so each one shows the night eBay opens its step-in, days ahead' + (d.intake && d.intake.at ? ' · last looked ' + esc(cxUk(d.intake.at)) + ' UK' + (d.intake.added ? ' (' + d.intake.added + ' new)' : '') : '') + '. Nothing goes to eBay until a person confirms the message.' +
      ' A request the buyer (or eBay) closes leaves the box by itself — nothing to step in, nothing to refund' + (autoGone ? ' · <b style="color:#3fb950">' + autoGone + ' taken off today</b> (under “Cleared”)' : '') + '.</div>'; }
    h += '<div style="font-size:12.5px;font-weight:600;margin:0 0 4px">Paste the IDs here — case, request, order or tracking numbers, one or many, any account:</div>' +
      '<div style="display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap"><textarea id="cxSiIn" rows="3" spellcheck="false" placeholder="e.g. 5392101018 or 12-15495-64236 or QP296181700GB — one per line, or separated by spaces or commas. The Engine finds whose account each one is." style="flex:1 1 420px;min-height:66px;font:13px/1.4 ui-monospace,monospace">' + esc(CXSI.draft || '') + '</textarea>' +
      '<div style="display:flex;flex-direction:column;gap:6px"><span class="cx-box on" id="cxSiGo">' + (CXSI.busy ? 'Checking…' : 'Check these ▸') + '</span><span class="cx-box sm" id="cxSiOpen">Take every open request ▸</span></div></div>';
    h += '<div style="display:flex;flex-wrap:wrap;gap:18px;align-items:center;margin-top:8px;font-size:12.5px">' +
      '<span>Every night at 00:01: <span class="cx-box sm' + (d.auto !== 'on' ? ' on' : '') + '" data-si-auto="off">Only what I send</span> <span class="cx-box sm' + (d.auto === 'on' ? ' on' : '') + '" data-si-auto="on" style="' + (armed('AUTO') ? red : '') + '">' + (armed('AUTO') ? 'Press again: every open request, every night' : 'Every open request') + '</span></span>' +
      '<span>Dispatch date from: <span class="cx-box sm' + (d.dispatch !== 'courier' ? ' on' : '') + '" data-si-disp="ebay">eBay’s dispatch record</span> <span class="cx-box sm' + (d.dispatch === 'courier' ? ' on' : '') + '" data-si-disp="courier">Courier’s first UK scan</span></span>' +
      '<span class="cx-box sm' + (CXSI.tplOpen ? ' on' : '') + '" id="cxSiTplT">The text ' + (CXSI.tplOpen ? '▴' : '▾') + '</span></div>';
    if (CXSI.tplOpen) {
      h += '<div style="margin-top:8px"><textarea id="cxSiTpl" rows="17" style="width:100%;font:13px/1.45 ui-sans-serif,system-ui">' + esc(CXSI.tplDraft != null ? CXSI.tplDraft : (d.template || '')) + '</textarea>' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px"><span class="cx-box sm on" id="cxSiTplSave">Save the text</span><span class="cx-box sm" id="cxSiTplReset">Back to the SOP text</span>' +
        '<span class="mute">Each case fills in {carrier} {tracking} {dispatch_date} {delivery_date} {delivery_status}. Cases already queued keep the text they were sent with.</span></div></div>';
    }
    var ib = d.inbox || [];
    var badIb = ib.filter(function (x) { return x.status === 'NOT_FOUND' || x.status === 'NOT_INR' || (x.status === 'DONE' && x.note); });
    var pendIb = ib.filter(function (x) { return x.status === 'PENDING' || x.status === 'RESOLVING'; }).length;
    if (pendIb || badIb.length) {
      h += '<div style="margin-top:8px;font-size:12.5px">' + (pendIb ? '<div style="color:#58a6ff">Finding ' + pendIb + ' more number' + (pendIb > 1 ? 's' : '') + ' on eBay…</div>' : '') +
        badIb.map(function (x) { return '<div style="color:' + (x.status === 'DONE' ? '#8b949e' : '#f85149') + '">' + (x.status === 'DONE' ? 'ℹ ' : '✘ ') + esc(x.token) + ' — ' + esc(x.note) + '</div>'; }).join('') +
        (badIb.length ? '<span class="cx-box sm" id="cxSiClr" style="margin-top:4px">Clear these notes</span>' : '') + '</div>';
    }
    if (rows.length) {
      /* 16 Dec 2026 (owner: "a box to tick on each row, Select all, and ONE Done — everywhere"): every row that is not
         being read or sent right now can be ticked; Done ✓ and Check again work on all ticked rows at once */
      var canTk = function (r) { return !CXSI.chk[r.ref] && r.status !== 'CHECKING' && !(r.status === 'SENDING' && !r.stale) && !(r.status === 'REFUNDING' && !r.refund_stale); };
      var tkRows = rows.filter(canTk);
      Object.keys(CXSI.tick).forEach(function (k) { if (!tkRows.some(function (r) { return r.ref === k; })) { delete CXSI.tick[k]; } });
      var tkd = tkRows.filter(function (r) { return CXSI.tick[r.ref]; }), tkAll = tkRows.length > 0 && tkd.length === tkRows.length;
      var tkRe = tkd.filter(function (r) { return /^(CHECKED|HELD|FAILED|NOT_INR)$/.test(r.status); });
      var tkPend = tkd.filter(function (r) { return /^(QUEUED|SENDING|STEPPED_IN|WATCHING)$/.test(r.status); });
      var heldRows = tkRows.filter(function (r) { return r.status === 'HELD' || (r.status === 'FAILED' && !r.go); });
      /* 17 Dec 2026: the not-delivered rows ("Refund the buyer"): tick them all in one press, then one Refund for every ticked one */
      var rfRows = tkRows.filter(function (r) { return r.refund_ok; }), tkRf = tkd.filter(function (r) { return r.refund_ok; });
      var nChk = Object.keys(CXSI.chk).length;
      h += '<div class="cxar-bar" style="margin-top:10px">' +
        '<label class="cxar-chk"><input type="checkbox" id="cxSiTickAll"' + (tkAll ? ' checked' : '') + (tkRows.length ? '' : ' disabled') + '> Select all ' + tkRows.length + '</label>' +
        (heldRows.length && heldRows.length < tkRows.length ? '<span class="cx-box sm" id="cxSiTickHeld">Tick the ' + heldRows.length + ' not sendable</span>' : '') +
        (rfRows.length ? '<span class="cx-box sm" id="cxSiTickRf" title="The requests whose parcel neither the courier nor eBay shows delivered">Tick the ' + rfRows.length + ' not delivered</span>' : '') +
        (rfRows.length ? '<span class="cx-box sm cxsi-rf" id="cxSiRfMany" style="' + (tkRf.length && !CXSI.rbusy ? '' : 'opacity:.55') + '" title="Refund every ticked not-delivered request in full on eBay — you see each one and confirm first">' + (CXSI.rbusy ? 'Refunding…' : tkRf.length ? 'Refund the buyer — ' + tkRf.length + ' ticked ▸' : 'Refund the buyer — tick not-delivered rows') + '</span>' : '') +
        '<span class="cxar-cnt">Ticked <b>' + tkd.length + '</b></span><span class="cxar-div"></span>' +
        '<span class="cx-box sm" id="cxSiReMany" style="' + (tkRe.length ? 'border-color:#58a6ff;color:#58a6ff' : 'opacity:.45') + '">' + (tkRe.length ? 'Check again — ' + tkRe.length + ' ticked' : 'Check again — tick rows') + '</span>' +
        '<span class="cx-box sm" id="cxSiDoneMany" style="' + (armed('DM') ? red : tkd.length ? 'border-color:#3fb950;color:#3fb950' : 'opacity:.45') + '">' +
          (armed('DM') ? 'Press again: ' + tkPend.length + ' of them ' + (tkPend.length > 1 ? 'are' : 'is') + ' queued or with eBay — clear anyway' : tkd.length ? 'Done ✓ — clear ' + tkd.length + ' ticked' : 'Done ✓ — tick rows') + '</span>' +
        (nChk ? '<span style="color:#58a6ff;font-weight:700"><span class="cx-spin"></span>checking ' + nChk + ' now…</span>' : '') +
        '<span class="cxar-grow"></span><span class="mute">Done ✓ only clears the row — nothing goes to eBay</span></div>';
      h += '<table class="cxsi-t" style="width:100%;border-collapse:collapse;font-size:13px;margin-top:6px"><thead><tr style="text-align:left;color:#8b949e"><th style="width:24px"></th><th style="padding:6px 4px">Account · request</th><th>Buyer · item</th><th>Parcel (paragraph 2)</th><th>Checks</th><th>eBay opens step-in</th><th style="min-width:220px">Your pick</th><th>Status</th><th>Done</th></tr></thead><tbody>';
      rows.forEach(function (r) {
        var f = r.facts || {}, st = r.stale ? ['Stopped before eBay answered — sent again on the next tick (eBay re-read first)', '#f85149'] : (CXSI_ST[r.status] || [r.status, '#8b949e']);
        var badC = (r.checks || []).filter(function (c) { return !c.ok; });
        var busyRow = !!CXSI.chk[r.ref];
        if (busyRow) { st = ['Checking eBay and the courier now…', '#58a6ff']; }
        var pick = '';
        if (busyRow) {
          pick = '<span style="color:#58a6ff;font-weight:600"><span class="cx-spin"></span>reading eBay’s request, the order and the courier…</span>';
        } else if ((r.status === 'CHECKED' || r.status === 'FAILED') && r.go) {
          var p = CXSI.pick[r.ref];
          pick = '<span class="cx-box sm' + (p === 'TONIGHT' ? ' on' : '') + '" data-si-p="' + esc(r.ref) + '" data-v="TONIGHT">Tonight 00:01</span> <span class="cx-box sm' + (p === 'HOLD' ? ' on' : '') + '" data-si-p="' + esc(r.ref) + '" data-v="HOLD">Hold</span>' +
            (p === 'TONIGHT' ? '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap"><span class="cx-box sm on" data-si-send="' + esc(r.ref) + '">Send to tonight ▸</span>' +
              (r.open_now ? '<span class="cx-box sm" data-si-now="' + esc(r.ref) + '">Step in now ▸</span>' : '') + '</div>' : '');
        } else if (r.status === 'QUEUED') {
          pick = '<div>steps in <b>' + esc(cxUk(r.run_at)) + '</b> UK</div><span class="cx-box sm" data-si-unq="' + esc(r.ref) + '" style="margin-top:4px">Take off the queue</span>';
        } else if (r.status === 'HELD' || r.status === 'FAILED') {
          pick = '<span class="cx-box sm" data-si-re="' + esc(r.ref) + '">Check again</span>';
        } else if (r.status === 'REFUNDING' && !r.refund_stale) {
          pick = '<span style="color:#58a6ff;font-weight:600"><span class="cx-spin"></span>reading eBay, the order and the courier again, then refunding…</span>';
        }
        /* 17 Dec 2026 (owner): not delivered (neither the courier nor eBay's own tracking shows it) → Refund the buyer.
           The Engine says which rows (refund_ok); the press shows each one to confirm first. Money said as order earning,
           what the buyer gets back in the hover (owner, 16 Dec). */
        if (!busyRow && r.refund_ok && cxSiOk()) {
          var rfE = cxEarn(r);
          pick += '<div style="margin-top:6px"><span class="cx-box sm cxsi-rf" data-si-refund="' + esc(r.ref) + '" title="' + esc(cxSiRfTip(r)) + '">' + (r.status === 'REFUNDING' ? 'Refund again — the last press stopped ▸' : 'Refund the buyer' + (rfE != null ? ' · ' + cxArMoney(rfE) + ' earning' : '') + ' ▸') + '</span>' +
            '<div class="mute" style="font-size:11.5px;margin-top:2px;max-width:240px">not delivered — a full refund on eBay, read again first</div></div>';
        }
        /* Done ✓ — a queued row or a case still with eBay takes a second (red) press: clearing it means it is not stepped
           in / no longer read. A row being checked or a step-in eBay is answering right now cannot be cleared. */
        var dn = '';
        if (!busyRow && r.status !== 'CHECKING' && !(r.status === 'SENDING' && !r.stale) && !(r.status === 'REFUNDING' && !r.refund_stale)) {
          var pendS = /^(QUEUED|SENDING|STEPPED_IN|WATCHING)$/.test(r.status), dk = 'D:' + r.ref;
          dn = '<span class="cx-box sm" data-si-done="' + esc(r.ref) + '" data-pend="' + (pendS ? 1 : 0) + '" style="white-space:nowrap;' + (armed(dk) ? red : '') + '">' +
            (armed(dk) ? (/^(QUEUED|SENDING)$/.test(r.status) ? 'Press again: not stepped in' : 'Press again: stop watching') : 'Done ✓') + '</span>';
        }
        /* eBay's own activity log, read every hour: its newest step, and how long eBay has been silent */
        var withEbay = /^(STEPPED_IN|WATCHING)$/.test(r.status), quiet = withEbay && f.last_at && Date.now() - Date.parse(f.last_at) > 48 * 3600000;
        var ebayLog = (f.last_plain && (withEbay || r.status === 'CONCLUDED') ? '<div style="margin-top:3px">eBay’s last step: <b>' + esc(f.last_plain) + '</b>' + (f.last_at ? ' <span class="mute">' + esc(cxUk(f.last_at)) + ' UK' + (withEbay ? ' · ' + esc(cxSiAgo(f.last_at)) : '') + '</span>' : '') + '</div>' : '') +
          (quiet ? '<div style="color:#f0b429;font-weight:600;max-width:300px">No decision from eBay for ' + esc(cxSiAgo(f.last_at).replace(' ago', '')) + ' — worth chasing eBay (phone or chat) with this case number</div>' : '') +
          (withEbay && r.watched_at ? '<div class="mute">read from eBay ' + esc(cxUk(r.watched_at)) + ' UK · again every hour</div>' : '');
        var allOk = (r.checks || []).length && !badC.length, tOn = canTk(r) && CXSI.tick[r.ref];
        h += '<tr class="' + (tOn ? 'on' : '') + (busyRow ? ' chk' : '') + (r.refund_ok ? ' rf' : '') + '" style="border-top:1px solid rgba(255,255,255,.08);vertical-align:top">' +
          '<td style="padding:9px 4px 0">' + (canTk(r) ? '<input type="checkbox" data-si-tick="' + esc(r.ref) + '"' + (tOn ? ' checked' : '') + '>' : busyRow ? '<span class="cx-spin"></span>' : '') + '</td>' +
          '<td style="padding:8px 4px"><b>' + esc(r.account) + '</b> · ' + (r.kind === 'CASE' ? 'case ' + esc(r.case_id) : 'request ' + esc(r.inquiry_id)) +
            (r.order_id ? '<div class="mute">order ' + esc(r.order_id) + '</div>' : '') + (r.kind === 'INR' && r.case_id ? '<div class="mute">eBay case ' + esc(r.case_id) + '</div>' : '') + (Number(r.claim) ? '<div class="mute">claim £' + Number(r.claim).toFixed(2) + '</div>' : '') + '</td>' +
          '<td>' + esc(r.buyer || '') + '<div class="mute">' + esc(String(r.title || (r.item_id ? 'item ' + r.item_id : '')).slice(0, 64)) + '</div></td>' +
          '<td>' + (r.kind === 'INR' && r.message ? '<pre style="white-space:pre-wrap;margin:0;padding:6px 8px;background:rgba(255,255,255,.04);border-radius:6px;font:12.5px/1.45 ui-sans-serif,system-ui">' + esc(cxSiP2(f)) + '</pre>'
              : f.tracking ? esc(f.carrier || '?') + ' · ' + esc(f.tracking) : '<span class="mute">—</span>') +
            (r.message ? '<div><span class="cx-box sm" data-si-msg="' + esc(r.ref) + '" style="margin-top:4px">' + (CXSI.open[r.ref] ? 'Hide the full message' : 'See the full message') + '</span></div>' : '') + '</td>' +
          '<td>' + (r.status === 'CHECKING' ? '<span class="mute">…</span>' : badC.length ? badC.map(function (c) { return '<div style="color:#f85149">✘ ' + esc(c.text) + '</div>'; }).join('') : allOk ? '<span style="color:#3fb950">✔ all ' + r.checks.length + ' passed</span>' + (CXSI.open[r.ref] ? (r.checks || []).map(function (c) { return '<div class="mute">✔ ' + esc(c.text) + '</div>'; }).join('') : '') : '') + '</td>' +
          '<td>' + (r.kind === 'INR' && r.opens_at && /^(CHECKED|FAILED|HELD|QUEUED)$/.test(r.status) ? esc(cxUk(r.opens_at)) + (r.open_now ? '<div class="mute">open now</div>' : '') +
              (r.run_at && r.go && r.status !== 'HELD' ? '<div style="color:#58a6ff">we step in ' + esc(cxUk(r.run_at)) + '</div>' : '') : '<span class="mute">—</span>') + '</td>' +
          '<td>' + pick + '</td>' +
          '<td><span style="color:' + st[1] + ';font-weight:600">' + esc(st[0]) + '</span>' +
            (r.status === 'REFUNDED' ? cxSiRefundedHtml(r) : r.outcome ? '<div style="font-weight:600;color:' + (/refunded £/.test(r.outcome) ? '#f0b429' : '#3fb950') + '">' + esc(r.outcome) + '</div>' : '') +
            (r.refund_note && r.status !== 'REFUNDED' && /^NOT refunded/.test(r.refund_note) ? '<div class="cxsi-rfn" style="color:#f85149;font-weight:600">' + esc(String(r.refund_note).slice(0, 300)) + '</div>' : '') +
            (r.sent_at && /^(STEPPED_IN|CONCLUDED)$/.test(r.status) ? '<div class="mute">stepped in ' + esc(cxUk(r.sent_at)) + ' UK</div>' : '') +
            (r.concluded_at && r.status === 'CONCLUDED' ? '<div class="mute">concluded ' + esc(cxUk(r.concluded_at)) + ' UK</div>' : '') +
            ebayLog +
            (r.note ? '<div class="mute" style="max-width:300px">' + esc(String(r.note).slice(0, 260)) + '</div>' : '') +
            (r.checked_at && /^(CHECKED|HELD|FAILED|QUEUED|NOT_INR)$/.test(r.status) && !busyRow ? '<div class="mute">checked ' + esc(cxUk(r.checked_at)) + ' UK</div>' : '') + '</td>' +
          '<td>' + dn + '</td></tr>' +
          (CXSI.open[r.ref] && r.message ? '<tr><td></td><td colspan="8" style="padding:2px 4px 12px"><pre style="white-space:pre-wrap;margin:0;padding:10px 12px;background:rgba(255,255,255,.04);border-radius:6px;font:13px/1.45 ui-sans-serif,system-ui">' + esc(r.message) + '</pre></td></tr>' : '');
      });
      h += '</tbody></table>';
    }
    if (!loading) {
      h += cxClearedList('cxSiClrL', CXSI.showCleared, d.cleared || [], function (c) {
        /* who took it off and why: "by the Engine — closed by the buyer on …" or "by Hasib" */
        var byEng = c.cleared_by === 'Engine';
        return cxClearedRow('<b>' + esc(c.account) + '</b> · ' + (c.kind === 'CASE' ? 'case ' + esc(c.case_id) : 'request ' + esc(c.inquiry_id)) + (c.buyer ? ' · ' + esc(c.buyer) : ''),
          (byEng ? '<span style="color:#3fb950">taken off by the Engine — ' + esc(String(c.note || 'closed on eBay').replace(/^Request /, '').split(' · ')[0]) + '</span> · ' : 'was: ' + esc((CXSI_ST[c.prev_status] || [c.prev_status || '—'])[0]) + ' · ') +
          'cleared ' + esc(cxUk(c.cleared_at)) + ' UK' + (c.cleared_by && !byEng ? ' by ' + esc(c.cleared_by) : ''), '<span class="cx-box sm" data-si-back="' + esc(c.ref) + '">Bring back</span>');
      });
    }
    h += '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding-top:10px;margin-top:6px;border-top:1px solid rgba(255,255,255,.08)">' +
      (picked.length > 1 ? '<span class="cx-box on" id="cxSiAll">' + (CXSI.busy ? 'Sending…' : 'Send all ' + picked.length + ' picked to the 00:01 run ▸') + '</span>' : '') +
      '<span class="mute">' + esc(CXSI.msg || 'Nothing reaches eBay until you confirm the message. Each request is stepped in once, ever; eBay is read again the moment before.') + '</span></div>';
    if (!loading) { h += '<div class="mute" style="margin-top:6px;font-size:12px">Engine’s step-in tick (every hour at :01, safety net :03): ' + (d.tick && d.tick.err ? '<span style="color:#f85149">last attempt failed — ' + esc(d.tick.err) + '</span>' : d.tick && d.tick.ok ? 'last ran ' + esc(cxUk(d.tick.ok)) + ' UK ✓' : 'not run yet') + '</div>'; }
    var lastRun = (d.runs || []).filter(function (x) { return x.kind === 'RUN' && x.report; })[0];
    if (lastRun) { var rp = lastRun.report; h += '<div class="mute" style="margin-top:6px;font-size:12px">Last run ' + esc(cxUk(lastRun.at)) + ' UK: ' + (rp.stepped || []).length + ' stepped in' + ((rp.failed || []).length ? ' · ' + rp.failed.length + ' refused by eBay' : '') + ((rp.held || []).length ? ' · ' + rp.held.length + ' held' : '') + ((rp.closed || []).length ? ' · ' + rp.closed.length + ' already closed' : '') + (rp.waiting ? ' · ' + rp.waiting + ' waiting for eBay to open' : '') + '</div>'; }
    /* the card stays; only what changed inside is redrawn — and the cursor stays where it was in a text box */
    if (cxBoxPut(box, '#58a6ff', h) && faId) { var back = $(faId); if (back) { back.focus(); try { back.setSelectionRange(sel[0], sel[1]); } catch (e) {} } }
    var inEl = $('cxSiIn'); if (inEl) { inEl.oninput = function () { CXSI.draft = inEl.value; }; }
    var tplEl = $('cxSiTpl'); if (tplEl) { tplEl.oninput = function () { CXSI.tplDraft = tplEl.value; }; }
    var set = function (payload, ok) { CXSI.ep++; api('csStepInSet', payload).then(function () { if (ok) { toast(ok); } CXSI.ep++; cxSiLoad(); }).catch(function (e) { toast('Not saved: ' + ((e && e.message) || e)); CXSI.ep++; cxSiLoad(); }); };
    /* 16 Dec 2026 (owner): "Check again" checks NOW — the press waits for eBay's request, the order and the courier to be
       read (a few seconds) and the row changes in place: ready to send, taken off (closed on eBay), or still not sendable
       and why. The answer stays on the box until ✕. Rows read past ~22 s finish by themselves and the box follows them. */
    var recheck = function (refs) {
      refs = refs.filter(function (k) { return !CXSI.chk[k]; });
      if (!refs.length) { return; }
      var t0 = Date.now();
      refs.forEach(function (k) { CXSI.chk[k] = t0; delete CXSI.tick[k]; });
      CXSI.ep++; CXSI.res = { kind: 'check', at: new Date().toISOString(), refs: refs, after: {}, done: false };
      cxSiPaint();
      cxEng('csStepInSet', { recheck: refs }, 60000).then(function (r) {
        refs.forEach(function (k) { delete CXSI.chk[k]; });
        CXSI.ep++;
        var fresh = (r && r.rows) || [];
        cxSiMerge(fresh);
        if (CXSI.res && CXSI.res.refs === refs) { fresh.forEach(function (x) { CXSI.res.after[x.ref] = x; }); CXSI.res.done = true; CXSI.res.secs = (Date.now() - t0) / 1000; }
        cxSiPaint(); cxSiPollIf();
        var mineF = fresh.filter(function (x) { return refs.indexOf(x.ref) >= 0; });
        var ok = mineF.filter(function (x) { return (x.status === 'CHECKED' || x.status === 'FAILED') && x.go; }).length, gone = mineF.filter(function (x) { return x.status === 'DISMISSED' || x.status === 'CLOSED'; }).length;
        var still = mineF.filter(function (x) { return x.status === 'CHECKING'; }).length, held = mineF.length - ok - gone - still;
        toast('Checked ' + refs.length + ' just now — ' + ([ok ? ok + ' ready to send' : '', gone ? gone + ' closed on eBay, taken off' : '', held ? held + ' still not sendable' : '', still ? still + ' still reading' : ''].filter(Boolean).join(' · ') || 'done'));
        /* the "Cleared" list and the tally as the Engine has them */
        setTimeout(function () { if ($('cxSi')) { cxSiLoad(); } }, 1500);
      }).catch(function (e) {
        refs.forEach(function (k) { delete CXSI.chk[k]; });
        CXSI.ep++;
        if (CXSI.res && CXSI.res.refs === refs) { CXSI.res.done = true; CXSI.res.err = (e && e.message) || String(e); }
        cxSiPaint(); cxSiLoad();
      });
    };
    /* Done ✓ for one row or every ticked row: the rows leave at once; the Engine's answer then says which were cleared */
    var doneMany = function (refs) {
      if (!refs.length) { return; }
      var d0 = CXSI.data, keep = { rows: (d0.rows || []).slice(), cleared: (d0.cleared || []).slice() }, set1 = {}, nowIso = new Date().toISOString();
      refs.forEach(function (k) { set1[k] = 1; delete CXSI.tick[k]; });
      var moved = (d0.rows || []).filter(function (x) { return set1[x.ref]; });
      d0.rows = (d0.rows || []).filter(function (x) { return !set1[x.ref]; });
      d0.cleared = moved.map(function (x) { return Object.assign({}, x, { prev_status: x.status, status: 'DISMISSED', cleared_at: nowIso, cleared_by: (STATE.user && STATE.user.name) || '' }); }).concat(d0.cleared || []);
      CXSI.ep++; CXSI.res = { kind: 'done', refs: refs, done: false }; cxSiPaint();
      api('csStepInSet', { dismiss: refs }).then(function (r) {
        var bad = (r && r.not_dismissed) || [];
        if (bad.length) { var bk = {}; bad.forEach(function (k) { bk[k] = 1; }); d0.rows = d0.rows.concat(keep.rows.filter(function (x) { return bk[x.ref]; })); d0.cleared = d0.cleared.filter(function (x) { return !bk[x.ref]; }); }
        if (CXSI.res && CXSI.res.refs === refs) { CXSI.res.done = true; CXSI.res.bad = bad; }
        CXSI.ep++; cxSiPaint();
        toast(bad.length ? (refs.length - bad.length) + ' cleared ✓ · ' + bad.length + ' NOT cleared — see the box' : 'Cleared ' + refs.length + ' ✓ — under “Cleared” if you need any back');
        cxSiLoad();
      }).catch(function (e) {
        d0.rows = keep.rows; d0.cleared = keep.cleared;
        if (CXSI.res && CXSI.res.refs === refs) { CXSI.res.done = true; CXSI.res.err = (e && e.message) || String(e); }
        CXSI.ep++; cxSiPaint(); toast('Not saved — nothing changed: ' + ((e && e.message) || e));
      });
    };
    var rsx = $('cxSiResX'); if (rsx) { rsx.onclick = function () { CXSI.res = null; cxSiPaint(); }; }
    Array.prototype.forEach.call(box.querySelectorAll('[data-si-tick]'), function (el) { el.onchange = function () { CXSI.tick[el.getAttribute('data-si-tick')] = el.checked; CXSI.arm = null; cxSiPaint(); }; });
    var sta = $('cxSiTickAll'); if (sta) { sta.onchange = function () { CXSI.tick = {}; if (sta.checked) { tkRows.forEach(function (r) { CXSI.tick[r.ref] = true; }); } CXSI.arm = null; cxSiPaint(); }; }
    var sth = $('cxSiTickHeld'); if (sth) { sth.onclick = function () { CXSI.tick = {}; heldRows.forEach(function (r) { CXSI.tick[r.ref] = true; }); CXSI.arm = null; cxSiPaint(); }; }
    var srm = $('cxSiReMany'); if (srm) { srm.onclick = function () { if (!tkRe.length) { toast('Tick the rows to check first (Select all, or Tick the not sendable)'); return; } recheck(tkRe.map(function (r) { return r.ref; })); }; }
    var sdm = $('cxSiDoneMany'); if (sdm) { sdm.onclick = function () {
      if (!tkd.length) { toast('Tick the rows to clear first (or Select all)'); return; }
      var fire = function () { doneMany(tkd.map(function (r) { return r.ref; })); };
      if (tkPend.length) { arm('DM', fire); } else { fire(); }
    }; }
    var arm = function (key, fire) {
      if (CXSI.busy) { return; }
      if (armed(key)) { CXSI.arm = null; fire(); return; }
      CXSI.arm = key; CXSI.armAt = Date.now(); cxSiPaint();
      setTimeout(function () { if (CXSI.arm === key && Date.now() - CXSI.armAt >= 10000) { CXSI.arm = null; cxSiPaint(); } }, 10100);
    };
    var send = function (refs, when) {
      if (CXSI.busy || !refs.length) { return; }
      CXSI.busy = true; CXSI.msg = when === 'now' ? 'Stepping in on eBay…' : 'Queuing…'; cxSiPaint();
      var t0 = Date.now();
      api('csStepInSend', { refs: refs, when: when, confirm: 'STEPIN' }).then(function (r) {
        var res = (r && r.results) || [];
        CXSI.busy = false; CXSI.confirm = null;
        CXSI.msg = (when === 'now' ? 'Done in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s — ' : 'Queued for ' + cxUk(r.run_at) + ' UK — ') + res.map(function (x) { return x.ref + ' ' + x.status + (x.status !== 'QUEUED' && x.status !== 'STEPPED_IN' && x.note ? ' (' + x.note + ')' : ''); }).join(' · ');
        toast(CXSI.msg); cxSiLoad();
      }).catch(function (e) { CXSI.busy = false; CXSI.msg = 'Not sent: ' + ((e && e.message) || e); cxSiLoad(); });
    };
    var go = $('cxSiGo'); if (go) { go.onclick = function () { var v = ($('cxSiIn') || {}).value || ''; if (!v.trim()) { toast('Paste at least one number'); return; } if (CXSI.busy) { return; } CXSI.busy = true; CXSI.msg = ''; CXSI.draft = ''; cxSiPaint(); cxSiLoad({ check: v }); }; }
    var op = $('cxSiOpen'); if (op) { op.onclick = function () { if (CXSI.busy) { return; } CXSI.busy = true; CXSI.msg = ''; cxSiPaint(); cxSiLoad({ open: true }); }; }
    Array.prototype.forEach.call(box.querySelectorAll('[data-si-auto]'), function (el) { el.onclick = function () { var v = el.getAttribute('data-si-auto'); if (v === d.auto || (v === 'off' && d.auto !== 'on')) { return; } if (v === 'off') { set({ auto: 'off' }, 'Every night: only what you send'); return; } arm('AUTO', function () { set({ auto: 'on' }, 'Every night at 00:01: every open request that passes every check'); }); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-si-disp]'), function (el) { el.onclick = function () { var v = el.getAttribute('data-si-disp'); if (v === (d.dispatch === 'courier' ? 'courier' : 'ebay')) { return; } set({ dispatch: v }, 'Dispatch date now from ' + (v === 'courier' ? 'the courier’s first UK scan' : 'eBay’s dispatch record') + ' — unsent rows are checked again'); }; });
    var tt = $('cxSiTplT'); if (tt) { tt.onclick = function () { CXSI.tplOpen = !CXSI.tplOpen; CXSI.tplDraft = null; cxSiPaint(); }; }
    var ts = $('cxSiTplSave'); if (ts) { ts.onclick = function () { var v = ($('cxSiTpl') || {}).value || ''; api('csStepInSet', { template: v }).then(function () { toast('Text saved — unsent rows use it now'); CXSI.tplDraft = null; cxSiLoad(); }).catch(function (e) { toast('Not saved: ' + ((e && e.message) || e)); }); }; }
    var tr = $('cxSiTplReset'); if (tr) { tr.onclick = function () { CXSI.tplDraft = d.default_template || ''; cxSiPaint(); }; }
    var cl = $('cxSiClr'); if (cl) { cl.onclick = function () { set({ clear_inbox: true }); }; }
    Array.prototype.forEach.call(box.querySelectorAll('[data-si-p]'), function (el) { el.onclick = function () { CXSI.pick[el.getAttribute('data-si-p')] = el.getAttribute('data-v'); cxSiPaint(); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-si-msg]'), function (el) { el.onclick = function () { var k = el.getAttribute('data-si-msg'); CXSI.open[k] = !CXSI.open[k]; cxSiPaint(); }; });
    /* every send first shows the full message(s) to confirm; "Yes" is the send */
    var ask = function (refs, when) { if (CXSI.busy || !refs.length) { return; } CXSI.confirm = { refs: refs, when: when }; CXSI.rconfirm = null; CXSI.confirmScroll = true; CXSI.msg = ''; cxSiPaint(); };
    /* 17 Dec 2026 (owner): "Refund the buyer" — every row is shown to confirm first; Yes sends the press to the Engine,
       which reads eBay's request, the order and the courier again and refunds only what is still not delivered. The
       answer stays on the box (one line per request, eBay's own word) until ✕. */
    var rask = function (refs) { if (CXSI.rbusy || !refs.length) { return; } CXSI.rconfirm = { refs: refs }; CXSI.confirm = null; CXSI.confirmScroll = true; cxSiPaint(); };
    Array.prototype.forEach.call(box.querySelectorAll('[data-si-refund]'), function (el) { el.onclick = function () { rask([el.getAttribute('data-si-refund')]); }; });
    var strf = $('cxSiTickRf'); if (strf) { strf.onclick = function () { CXSI.tick = {}; rfRows.forEach(function (r) { CXSI.tick[r.ref] = true; }); CXSI.arm = null; cxSiPaint(); }; }
    var srf = $('cxSiRfMany'); if (srf) { srf.onclick = function () {
      if (CXSI.rbusy) { return; }
      if (!tkRf.length) { toast('Tick the not-delivered rows first (“Tick the ' + rfRows.length + ' not delivered”)'); return; }
      if (tkRf.length > 12) { toast('At most 12 refunds a press — the first 12 ticked are shown'); }
      rask(tkRf.slice(0, 12).map(function (r) { return r.ref; }));
    }; }
    var ryes = $('cxSiRYes'); if (ryes) { ryes.onclick = function () {
      if (CXSI.rbusy || !CXSI.rconfirm) { return; }
      var refs = CXSI.rconfirm.refs.filter(function (k) { return rows.some(function (r) { return r.ref === k && r.refund_ok; }); });
      if (!refs.length) { CXSI.rconfirm = null; cxSiPaint(); return; }
      var t0 = Date.now();
      CXSI.rbusy = true; CXSI.rconfirm = null;
      refs.forEach(function (k) { delete CXSI.tick[k]; });
      CXSI.ep++; CXSI.res = { kind: 'refund', at: new Date().toISOString(), refs: refs, after: {}, done: false };
      cxSiPaint();
      cxEng('csStepInRefund', { refs: refs, confirm: 'REFUND' }, 90000).then(function (r) {
        var res = (r && r.results) || [], pend = (r && r.pending) || [];
        CXSI.rbusy = false; CXSI.ep++;
        if (CXSI.res && CXSI.res.refs === refs) { res.forEach(function (x) { CXSI.res.after[x.ref] = x; }); CXSI.res.done = true; CXSI.res.secs = (Date.now() - t0) / 1000; }
        var nOk = res.filter(function (x) { return x.status === 'REFUNDED'; }).length, nNo = res.length - nOk;
        toast([nOk ? nOk + ' refunded in full ✓' : '', nNo ? nNo + ' NOT refunded — the box says why' : '', pend.length ? pend.length + ' still with eBay — the box follows it' : ''].filter(Boolean).join(' · ') || 'Done');
        cxSiPaint(); cxSiLoad();
      }).catch(function (e) {
        CXSI.rbusy = false; CXSI.ep++;
        if (CXSI.res && CXSI.res.refs === refs) { CXSI.res.done = true; CXSI.res.err = (e && e.message) || String(e); }
        cxSiPaint(); cxSiLoad();
      });
    }; }
    var rno = $('cxSiRNo'); if (rno) { rno.onclick = function () { CXSI.rconfirm = null; cxSiPaint(); }; }
    var rcf = $('cxSiRConf'); if (rcf && CXSI.confirmScroll) { CXSI.confirmScroll = false; try { rcf.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { rcf.scrollIntoView(); } }
    Array.prototype.forEach.call(box.querySelectorAll('[data-si-send]'), function (el) { el.onclick = function () { ask([el.getAttribute('data-si-send')], 'tonight'); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-si-now]'), function (el) { el.onclick = function () { ask([el.getAttribute('data-si-now')], 'now'); }; });
    var yes = $('cxSiYes'); if (yes) { yes.onclick = function () { if (CXSI.busy || !CXSI.confirm) { return; } var c = CXSI.confirm; send(c.refs.filter(function (k) { return rows.some(function (r) { return r.ref === k; }); }), c.when); }; }
    var no = $('cxSiNo'); if (no) { no.onclick = function () { CXSI.confirm = null; cxSiPaint(); }; }
    var cf = $('cxSiConf'); if (cf && CXSI.confirmScroll) { CXSI.confirmScroll = false; try { cf.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { cf.scrollIntoView(); } }
    Array.prototype.forEach.call(box.querySelectorAll('[data-si-unq]'), function (el) { el.onclick = function () { set({ unqueue: [el.getAttribute('data-si-unq')] }, 'Taken off the queue'); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-si-re]'), function (el) { el.onclick = function () { recheck([el.getAttribute('data-si-re')]); }; });
    Array.prototype.forEach.call(box.querySelectorAll('[data-si-done]'), function (el) {
      el.onclick = function () {
        var k = el.getAttribute('data-si-done'), fire = function () { doneMany([k]); };
        if (el.getAttribute('data-pend') === '1') { arm('D:' + k, fire); } else { fire(); }
      };
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-si-back]'), function (el) { el.onclick = function () { set({ restore: [el.getAttribute('data-si-back')] }, 'Back on the box'); }; });
    var cll = $('cxSiClrL'); if (cll) { cll.onclick = function () { CXSI.showCleared = !CXSI.showCleared; cxSiPaint(); }; }
    /* "Read eBay now": every case with eBay is read this minute (any new step or decision also rings the bell) */
    var rd = $('cxSiRead'); if (rd) {
      rd.onclick = function () {
        if (CXSI.reading) { return; }
        CXSI.reading = true; cxSiPaint();
        api('csStepIn', { watch: true }).then(function (r) { CXSI.reading = false; CXSI.data = r; cxSiPaint(); toast('Read from eBay just now'); setTimeout(function () { if ($('cxSi')) { cxSiLoad(); } }, 8000); })
          .catch(function (e) { CXSI.reading = false; cxSiPaint(); toast('Not read: ' + ((e && e.message) || e)); });
      };
    }
    var all = $('cxSiAll'); if (all) { all.onclick = function () { ask(picked.map(function (r) { return r.ref; }), 'tonight'); }; }
    cxBoxBind(box, cxSiPaint);
  }
  function cxpPaint() {
    var box = $('cxPo'); if (!box || !CXP.data) { return; }
    var rows = CXP.data.rows || [];
    var h = '<div class="cx-lbl" style="margin-top:0">eBay cancellations, returns, requests &amp; disputes · press a box<span class="r">read from eBay every hour · press a row for everything eBay holds on it, read live</span></div><div class="cxp-boxes">';
    CXP_BOX.forEach(function (b) {
      var list = rows.filter(function (r) { return r.box === b[0]; }), open = list.filter(cxpActive);
      var dn = list.filter(function (r) { return r.open && r.done; }).length, eb = open.filter(cxpWithEbay).length;
      var hot = open.filter(function (r) { return r.n && r.n.respond_by && cxpDueHot(r.n.respond_by) && !cxpOverdue(r.n.respond_by); }).length;
      var over = open.filter(function (r) { return r.n && r.n.respond_by && cxpOverdue(r.n.respond_by); }).length;
      h += '<div class="cxp-box' + (CXP.box === b[0] ? ' on' : '') + '" data-cxp-box="' + b[0] + '"><div class="nm">' + b[1] + ' <span class="s0">— ' + b[2] + '</span></div>' +
        '<div class="ln"><b' + (open.length ? '' : ' class="z"') + '>' + open.length + '</b> open' + (eb ? ' (' + eb + ' with eBay)' : '') + ' · ' + list.length + ' in ' + CXP.data.days + ' days · ' +
        (hot ? '<span class="hot">' + hot + ' due in 24 h</span>' : (open.length ? 'none due in 24 h' : 'nothing waiting')) +
        (over ? ' · <span style="color:#f0b429;font-weight:600">' + over + ' long past ' + (over > 1 ? 'their' : 'its') + ' date</span>' : '') +
        (dn ? ' · <span style="color:#3fb950">' + dn + ' done</span>' : '') + '</div></div>';
    });
    h += '</div>';
    if (CXP.box) {
      var bdef = CXP_BOX.filter(function (b) { return b[0] === CXP.box; })[0];
      var pool = rows.filter(function (r) { return r.box === CXP.box; });
      var accts = []; pool.forEach(function (r) { if (accts.indexOf(r.account) < 0) { accts.push(r.account); } });
      /* the view: Open (waiting, not marked done) · Done (marked done, still open on eBay) · Everything */
      var inView = function (r) { return CXP.all ? true : CXP.doneView ? (r.open && !!r.done) : cxpActive(r); };
      var shown = pool.filter(function (r) { return inView(r) && (CXP.acct === 'ALL' || r.account === CXP.acct); });
      shown.sort(function (a, b) { var da = (a.open && a.n.respond_by) || '9', db = (b.open && b.n.respond_by) || '9'; if (CXP.all) { return cxStr(b.opened_at).localeCompare(cxStr(a.opened_at)); } return da.localeCompare(db); });
      var nDone = pool.filter(function (r) { return r.open && r.done; }).length;
      h += '<div class="cx-row" style="margin:10px 0 2px">' + cxBox(!CXP.all && !CXP.doneView, 'Open', pool.filter(cxpActive).length, 'data-cxp-open="0"', true) + cxBox(CXP.doneView, 'Done', nDone, 'data-cxp-open="2"', true) + cxBox(CXP.all, 'Everything, ' + CXP.data.days + ' days', pool.length, 'data-cxp-open="1"', true) +
        '<span style="width:12px"></span>' + cxBox(CXP.acct === 'ALL', 'All accounts', null, 'data-cxp-acct="ALL"', true) + accts.map(function (a) { return cxBox(CXP.acct === a, a, pool.filter(function (r) { return r.account === a && inView(r); }).length, 'data-cxp-acct="' + esc(a) + '"', true); }).join('') + '</div>';
      /* one bar: Select all (what is shown), how many are ticked, and ONE Done ✓ / Bring back for all of them */
      var tkb = shown.filter(cxpTickable), tkOn = tkb.filter(function (r) { return CXP.tick[r.case_id]; });
      Object.keys(CXP.tick).forEach(function (k) { if (!tkb.some(function (r) { return r.case_id === k; })) { delete CXP.tick[k]; } });
      var tkOpen = tkOn.filter(function (r) { return r.open && !r.done; }), tkDone = tkOn.filter(function (r) { return !!r.done; });
      if (tkb.length) {
        h += '<div class="cxp-bulk"><label><input type="checkbox" data-cxp-tickall="1"' + (tkOn.length && tkOn.length === tkb.length ? ' checked' : '') + '> Select all ' + tkb.length + '</label>' +
          '<span class="mute">Ticked <b style="color:var(--text)">' + tkOn.length + '</b></span>' +
          (tkOpen.length || !tkDone.length ? '<span class="cx-box sm dn" data-cxp-bulk="done" style="' + (tkOpen.length ? 'border-color:rgba(63,185,80,.6);color:#3fb950' : 'opacity:.45') + '">' + (tkOpen.length ? 'Done ✓ — ' + tkOpen.length + ' ticked' : 'Done ✓ — tick records') + '</span>' : '') +
          (tkDone.length ? '<span class="cx-box sm" data-cxp-bulk="undone">Bring back — ' + tkDone.length + ' ticked</span>' : '') +
          '<span class="mute">nothing goes to eBay — it only moves them off the Open list</span></div>';
      }
      h += shown.length ? shown.map(function (r) { return cxpRec(r, false); }).join('') : '<div class="cx-hint">' + (CXP.doneView ? 'Nothing marked done in ' + esc(bdef[1].toLowerCase()) : 'No ' + (CXP.all ? '' : 'open ') + esc(bdef[1].toLowerCase())) + (CXP.acct === 'ALL' ? '' : ' on ' + esc(CXP.acct)) + '.</div>';
      CXP.shownIds = tkb.map(function (r) { return r.case_id; });
    }
    /* only when something changed — a read that brings the same list back leaves the screen alone */
    if (box._cxH !== h || !box.firstChild) { box.innerHTML = h; box._cxH = h; }
  }
  function cxpFlat(o, pre, out) {
    if (out.length > 500 || o == null) { return out; }
    if (typeof o !== 'object') { if (cxStr(o) !== '') { out.push([pre, cxStr(o)]); } return out; }
    if (Array.isArray(o)) { o.forEach(function (x, i) { cxpFlat(x, pre + ' ' + (i + 1), out); }); return out; }
    Object.keys(o).forEach(function (k) { cxpFlat(o[k], (pre ? pre + ' › ' : '') + k.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(), out); });
    return out;
  }
  function cxpDetailHtml(D) {
    if (D.loading) { return '<div class="cx-hint" style="padding:8px 0"><span class="spinner" style="width:12px;height:12px;display:inline-block;vertical-align:middle"></span> Reading it from eBay…</div>'; }
    if (D.err) { return '<div class="cx-hint" style="padding:8px 0">Not read: ' + esc(D.err) + '</div>'; }
    var n = D.n || {}, o = D.order || {}, it = D.item || {};
    var f = function (l, val, s2, tone) { return val ? '<div class="cx-fact"' + (tone ? ' style="--tone:' + tone + '"' : '') + '><div class="l">' + l + '</div><div class="v">' + val + '</div>' + (s2 ? '<div class="s">' + s2 + '</div>' : '') + '</div>' : ''; };
    var idName = D.kind === 'RETURN' ? 'Return ID' : D.kind === 'CANCEL' ? 'Cancellation ID' : D.kind === 'INR' ? 'Request ID' : 'Case ID';
    var open = !/CLOSED|COMPLETE/i.test(cxStr(D.status || n.status));
    /* 11 Dec (owner): the record presented the way eBay's own page presents it — the headline and outcome, the refund
       summary, the item and order on the right, the history, and the decisions eBay offers — so nobody has to sign in
       to eBay to read or decide it. Only figures eBay's record carries are shown; nothing is computed into a price. */
    var st = cxStr(n.status || D.status), stt = cxpWords(st), flat = cxpFlat({ detail: D.detail || {}, summary: D.summary || {} }, '', []);
    var pick = function (re) { return flat.filter(function (kv) { return re.test(kv[0]); }); };
    var head = '', sub = '';
    if (D.kind === 'CANCEL') {
      if (open) { head = 'Respond to buyer'; sub = 'The buyer requested a cancellation' + (n.reason ? ' — ' + cxpWords(n.reason) : '') + (n.respond_by ? '. Answer by ' + cxUk(n.respond_by) + ' UK, or eBay decides.' : '.'); }
      else if (/REJECT|DECLIN/i.test(st + ' ' + cxStr(n.close_reason))) { head = 'Cancellation declined'; sub = 'The order stands' + (n.closed ? ' · closed ' + cxUk(n.closed) + ' UK' : '') + '.'; }
      else { head = 'This order is cancelled'; sub = (n.refund ? 'All done. The buyer was refunded ' + cxpMoney(n) : 'All done') + (n.closed ? ' · ' + cxUk(n.closed) + ' UK' : '') + '.'; }
    } else if (D.kind === 'RETURN') {
      if (open) { head = 'The buyer started a return'; sub = (n.reason ? cxpWords(n.reason) + '. ' : '') + (n.respond_by ? 'The buyer has until ' + cxUk(n.respond_by).replace(/, .*$/, '') + ' to send it back; a refund now closes the return.' : 'Respond, or eBay steps in.'); }
      else { head = 'The return has been closed'; sub = (/REFUND/i.test(st + ' ' + cxStr(n.payment)) || n.refund ? 'You issued a refund' + (n.refund ? ' of ' + cxpMoney(n) : '') : cxpWords(n.close_reason || st)) + (n.closed ? ' · ' + cxUk(n.closed) + ' UK' : '') + '.'; }
    } else if (D.kind === 'INR') {
      if (open) { head = 'The buyer says the item has not arrived'; sub = (n.respond_by ? 'Respond by ' + cxUk(n.respond_by) + ' UK: tracking that shows delivery, or a refund.' : 'Respond with tracking that shows delivery, or a refund.'); }
      else { head = 'Here’s the request outcome'; sub = stt + (n.closed ? ' · ' + cxUk(n.closed) + ' UK' : '') + '.'; }
    } else {
      head = open ? 'eBay has stepped in' : 'Here’s the case outcome'; sub = stt + (n.respond_by && open ? ' · resolve by ' + cxUk(n.respond_by) + ' UK' : '') + (n.closed ? ' · ' + cxUk(n.closed) + ' UK' : '') + '.';
    }
    var outcome = pick(/outcome|resolution|fault|decision|disposition|verdict/i).slice(0, 6);
    var h = '<div class="cxp-page"><div class="cxp-main"><div class="cxp-head' + (open ? ' open' : '') + '"><h3>' + esc(head) + '</h3><div class="s">' + esc(sub) + '</div>' +
      (outcome.length ? '<div class="cxp-out">' + outcome.map(function (kv) { return '<div class="k">' + esc(kv[0].replace(/^(detail|summary) › /, '')) + '</div><div class="v">' + esc(cxpWords(kv[1])) + '</div>'; }).join('') + '</div>' : '') + '</div>';
    /* the refund summary, as the record carries it */
    var money = [];
    if (n.refund) { money.push(['Total refund', cxpMoney(n)]); }
    if (o.sold) { money.push(['Order total (our record)', '£' + Number(o.sold).toFixed(2)]); }
    pick(/postage|shipping ?cost|fee ?credit|seller ?total|buyer ?total|amount ?you ?owe|refund ?to ?buyer|actual ?refund|partial/i).forEach(function (kv) { var kk = kv[0].replace(/^(detail|summary) › /, '').replace(/ › (value|amount)$/, ''); if (/^[£$]?-?\d/.test(kv[1]) && Number(kv[1]) !== 0 && money.length < 10 && !money.some(function (m) { return m[0] === kk; })) { money.push([kk, kv[1]]); } });
    if (money.length) { h += '<div class="cx-lbl">Refund summary</div><div class="cxp-sum">' + money.map(function (m, i) { return '<div class="k' + (i === 0 ? ' big' : '') + '">' + esc(m[0]) + '</div><div class="v' + (i === 0 ? ' big' : '') + '">' + esc(m[1]) + '</div>'; }).join('') + '</div>'; }
    /* the decisions eBay offers on it */
    if (open && D.kind !== 'CASE') {
      var amt = cxpMoney(n) || (o.sold ? '£' + Number(o.sold).toFixed(2) : ''), id = esc(D.case_id);
      var B = function (act, label, tone, need) { return '<span class="cx-box' + (tone ? ' ' + tone : '') + '" data-cxp-act="' + act + '" data-cxp-id="' + id + '" data-cxp-amt="' + esc(amt) + '"' + (need ? ' data-cxp-need="' + need + '"' : '') + ' data-cxp-trk="' + esc(o.tracking || '') + '">' + label + '</span>'; };
      h += '<div class="cx-lbl">Your decision</div><div class="cxp-acts">' +
        (D.kind === 'CANCEL' ? B('APPROVE', 'Accept the cancellation' + (amt ? ' · refund ' + amt : ''), 'on') + B('DECLINE', 'Decline — already dispatched', '', 'tracking')
          : D.kind === 'RETURN' ? B('APPROVE', 'Accept the return', 'on') + B('DECLINE', 'Decline the return', '', 'note') + B('REFUND', 'Refund now' + (amt ? ' · ' + amt : ''), 'warn')
          : B('SHIP', 'Answer with the tracking', 'on', 'tracking') + B('REFUND', 'Refund now' + (amt ? ' · ' + amt : ''), 'warn')) + '</div>' +
        '<div class="cx-hint" style="padding:4px 0 0;font-size:11px">' + (D.write_live ? 'A decision goes to eBay the moment you confirm it; money moves on refunds and accepted cancellations.' : 'Decisions are recorded on the Engine but <b>not sent</b> until the Engine’s CS_WRITE_LIVE switch is on — ask for it when you want them live.') + '</div>';
    } else if (open) {
      h += '<div class="cx-hint" style="padding:6px 0 0">eBay has stepped into this one: it takes appeals only, on eBay itself — <a href="https://www.ebay.co.uk/rc/cases" target="_blank" rel="noopener">Resolution centre</a>.</div>';
    }
    h += '</div><div class="cxp-side">' + (it.image ? '<img src="' + esc(it.image) + '" alt="">' : '') + (it.title ? '<div class="t">' + esc(it.title) + '</div>' : '') +
      '<div class="k">Order number</div><div class="v">' + esc(D.order_id || n.order || '—') + '</div>' +
      '<div class="k">' + idName + '</div><div class="v">' + esc(n.id || cxStr(D.case_id).split(':')[1] || '') + '</div>' +
      (cxpMoney(n) ? '<div class="k">' + (D.kind === 'INR' || D.kind === 'CASE' ? 'Case amount' : 'Request amount') + '</div><div class="v">' + esc(cxpMoney(n)) + '</div>' : '') +
      (n.reason ? '<div class="k">' + (D.kind === 'CANCEL' ? 'Cancellation reason' : D.kind === 'RETURN' ? 'Return reason' : 'Reason') + '</div><div class="v">' + esc(cxpWords(n.reason)) + '</div>' : '') +
      '<div class="k">Buyer</div><div class="v">' + esc(n.buyer || o.buyer || '') + (o.buyer_name ? ' <span style="opacity:.7">' + esc(o.buyer_name) + '</span>' : '') + '</div>' +
      (o.created_at ? '<div class="k">Date purchased</div><div class="v">' + esc(cxUk(o.created_at).replace(/, .*$/, '')) + '</div>' : '') +
      '<div class="k">AliExpress order</div><div class="v' + (D.ali_order ? '' : ' bad') + '">' + (D.ali_order ? esc(D.ali_order) + (D.ali_src ? ' <span style="opacity:.6;font-weight:500">' + esc(D.ali_src) + '</span>' : '') : 'none on file') + '</div>' +
      (o.tracking ? '<div class="k">Our tracking</div><div class="v">' + esc(o.tracking) + '</div>' : '') +
      (n.tracking ? '<div class="k">' + (D.kind === 'RETURN' ? 'Return tracking' : 'Tracking on the record') + '</div><div class="v">' + esc(n.tracking) + (n.carrier ? ' · ' + esc(cxpWords(n.carrier)) : '') + '</div>' : '') +
      '<div class="k">Account</div><div class="v">' + esc(D.account || '') + '</div></div></div>';
    h += '<div class="cx-facts">' +
      f('Status', esc(cxpWords(n.status || D.status)), n.state && n.state !== n.status ? esc(cxpWords(n.state)) : '', open ? 'var(--bad)' : 'var(--ok)') +
      f(D.kind === 'RETURN' || D.kind === 'CANCEL' ? 'Respond by' : 'Resolve by', n.respond_by ? esc(cxUk(n.respond_by)) + ' UK' : '', '', open && n.respond_by && cxpDueHot(n.respond_by) ? 'var(--bad)' : '') +
      f('Type', esc(cxpKindName(D)), n.requestor ? 'requested by ' + esc(cxpWords(n.requestor)) : '') +
      f(idName, esc(n.id || cxStr(D.case_id).split(':')[1] || '')) +
      f('Requested', n.requested ? esc(cxUk(n.requested)) + ' UK' : esc(cxUk(D.opened_at))) +
      f('Reason', esc(cxpWords(n.reason))) +
      f('Buyer comments', n.comment ? esc(n.comment) : '') +
      f(D.kind === 'INR' || D.kind === 'CASE' ? 'Amount' : 'Refund amount', esc(cxpMoney(n))) +
      f('Buyer', esc(n.buyer || o.buyer || ''), o.buyer_name ? esc(o.buyer_name) : '') +
      f('Order', esc(D.order_id || n.order || ''), o.variation ? esc(o.variation) : '') +
      f('Date purchased', o.created_at ? esc(cxUk(o.created_at)) : '', o.sold ? '£' + esc(o.sold) + (o.qty ? ' · qty ' + esc(o.qty) : '') : '') +
      f('Quantity', n.qty ? esc(n.qty) : '') +
      f('Return tracking', n.tracking ? esc(n.tracking) : '', [n.carrier, n.delivery].filter(Boolean).map(cxpWords).map(esc).join(' · ')) +
      f('Closed', n.closed ? esc(cxUk(n.closed)) + ' UK' : '', n.close_reason ? esc(cxpWords(n.close_reason)) : '') +
      f('Payment', n.payment ? esc(cxpWords(n.payment)) : '') +
      f('Escalation', n.escalated ? esc(cxpWords(n.escalated)) : '') +
      f('Account', esc(D.account || '')) + '</div>';
    if ((n.timeline || []).length) {
      h += '<div class="cx-lbl">History · ' + n.timeline.length + '</div><div class="cxp-tl">' + n.timeline.map(function (e) { return '<div class="w">' + esc(cxUk(e.at)) + '</div><div class="d"><b>' + esc(cxpWords(e.what) || '—') + '</b>' + (e.who ? ' <i>· ' + esc(cxpWords(e.who)) + '</i>' : '') + (e.to ? ' <i>→ ' + esc(cxpWords(e.to)) + '</i>' : '') + (e.note ? '<div>' + esc(e.note) + '</div>' : '') + '</div>'; }).join('') + '</div>';
    }
    h += '<details style="margin-top:10px"><summary style="cursor:pointer;font-size:12px;font-weight:800;color:var(--text-2)">Every field eBay holds on it · ' + flat.length + '</summary><div class="cxp-flat">' + flat.map(function (kv) { return '<div class="k">' + esc(kv[0]) + '</div><div class="v">' + esc(kv[1]) + '</div>'; }).join('') + '</div></details>';
    h += '<div class="cx-hint" style="padding:6px 0 0;font-size:11px">' + (D.read_at ? 'Read from eBay ' + esc(cxUk(D.read_at)) + ' UK' : 'Not read live yet') + (D.error ? ' · <span style="color:var(--warn)">live read: ' + esc(D.error) + ' — showing the last copy</span>' : '') + '</div>';
    return h;
  }
  /* 11 Dec (owner): a decision pressed on a record — confirm in words (the amount named), then the Engine */
  function cxpAct(t) {
    var id = t.getAttribute('data-cxp-id'), act = t.getAttribute('data-cxp-act'), amt = t.getAttribute('data-cxp-amt') || '', need = t.getAttribute('data-cxp-need') || '', trk0 = t.getAttribute('data-cxp-trk') || '';
    var D = CXP.det[id] || {}, kind = D.kind || id.split(':')[0], buyer = (D.n && D.n.buyer) || (D.order && D.order.buyer) || '';
    var p = { case_key: id, act: act };
    if (need === 'tracking') { var trk = window.prompt(act === 'SHIP' ? 'The tracking number eBay should see for this parcel:' : 'Declining means the parcel has already gone. Its tracking number:', trk0); if (trk === null) { return; } p.tracking = String(trk).trim(); if (!p.tracking && act === 'SHIP') { return; } if (act === 'SHIP') { var car = window.prompt('Courier name (as eBay knows it, e.g. Royal Mail, Evri, InPost, Yodel):', 'Royal Mail'); if (car === null) { return; } p.carrier = String(car).trim(); } }
    if (need === 'note') { var note = window.prompt('A line for the buyer on why (eBay shows it to them):', ''); if (note === null) { return; } p.note = String(note).trim(); }
    var words = act === 'APPROVE' && kind === 'CANCEL' ? 'ACCEPT the cancellation and refund ' + (amt || 'the buyer in full') : act === 'DECLINE' && kind === 'CANCEL' ? 'DECLINE the cancellation (the order stands)' : act === 'APPROVE' ? 'ACCEPT the return (the buyer posts it back, the refund follows on arrival)' : act === 'DECLINE' ? 'DECLINE the return' : act === 'REFUND' ? 'REFUND ' + (amt || 'in full') + ' now and close it' : 'answer the request with tracking ' + (p.tracking || '');
    if (!window.confirm('eBay record ' + id + (buyer ? ' · buyer ' + buyer : '') + '\n\n' + words + '?\n\n' + (D.write_live ? 'This goes to eBay now.' : 'Shadow: recorded on the Engine, not sent to eBay.'))) { return; }
    var rec = t.closest('.cxp-rec'), slot = rec && rec.querySelector('.cxp-slot'), acts = t.closest('.cxp-acts');
    if (acts) { acts.innerHTML = '<span class="cx-hint" style="padding:0"><span class="spinner" style="width:12px;height:12px;display:inline-block;vertical-align:middle"></span> Telling eBay…</span>'; }
    api('csPostOrderAct', p).then(function (r) {
      var msg = r && r.shadow ? 'Recorded, not sent (shadow): ' + (r.would_do || '') : r && (r.done || r.refunded) ? 'Done on eBay: ' + (r.label || 'refunded') + '.' : 'Done.';
      if (acts) { acts.innerHTML = '<span class="cx-hint" style="padding:0;color:var(--ok)">' + esc(msg) + '</span>'; }
      if (r && !r.shadow) { delete CXP.det[id]; api('csPostOrderDetail', { case_id: id }).then(function (D2) { CXP.det[id] = D2; if (slot && CXP.openRec[id]) { slot.innerHTML = cxpDetailHtml(D2); } cxpLoad(); }).catch(function () {}); }
    }).catch(function (e) { if (acts) { acts.innerHTML = '<span class="cx-hint" style="padding:0;color:var(--bad)">' + esc(String((e && e.message) || e)) + '</span>'; } });
  }
  function cxpClick(t) {
    if (t.hasAttribute('data-cxp-tick')) { CXP.tick[t.getAttribute('data-cxp-tick')] = !!t.checked; cxpPaint(); return; }
    if (t.hasAttribute('data-cxp-tickall')) { var on = !!t.checked; CXP.tick = {}; if (on) { (CXP.shownIds || []).forEach(function (k) { CXP.tick[k] = true; }); } cxpPaint(); return; }
    if (t.hasAttribute('data-cxp-bulk')) {
      var bd = t.getAttribute('data-cxp-bulk') === 'done', all = (CXP.data || {}).rows || [];
      var ids = all.filter(function (r) { return CXP.tick[r.case_id] && (bd ? r.open && !r.done : !!r.done); }).map(function (r) { return r.case_id; });
      if (!ids.length) { toast(bd ? 'Tick the open records to mark done first (or Select all)' : 'Tick the done records to bring back first'); return; }
      cxpDoneMany(ids, bd); return;
    }
    if (t.hasAttribute('data-cxp-done')) { cxpDone(t.getAttribute('data-cxp-done'), true); return; }
    if (t.hasAttribute('data-cxp-undone')) { cxpDone(t.getAttribute('data-cxp-undone'), false); return; }
    if (t.hasAttribute('data-cxp-act')) { cxpAct(t); return; }
    if (t.hasAttribute('data-cx-po')) {
      /* 9 Dec (owner): the open-on-eBay pill on a card opens that record in the eBay cases block, details and all —
         in the view that holds it (a record marked done waits under Done, a closed one under Everything) */
      var pid = t.getAttribute('data-cx-po'), pr = ((CXP.data || {}).rows || []).filter(function (x) { return x.case_id === pid; })[0];
      CXP.box = t.getAttribute('data-cx-pobox') || CXP.box; CXP.acct = 'ALL'; CXP.all = !!(pr && !pr.open); CXP.doneView = !!(pr && pr.open && pr.done); cxpPaint();
      var el = document.querySelector('.cxp-rec[data-cxp-rec="' + pid + '"]'), dt = el && el.querySelector('[data-cxp-det]');
      if (dt && !CXP.openRec[pid]) { cxpClick(dt); }
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      return;
    }
    if (t.hasAttribute('data-cxp-box')) { var b = t.getAttribute('data-cxp-box'); CXP.box = CXP.box === b ? null : b; CXP.acct = 'ALL'; cxpPaint(); return; }
    if (t.hasAttribute('data-cxp-open')) { var vw = t.getAttribute('data-cxp-open'); CXP.all = vw === '1'; CXP.doneView = vw === '2'; cxpPaint(); return; }
    if (t.hasAttribute('data-cxp-acct')) { CXP.acct = t.getAttribute('data-cxp-acct'); cxpPaint(); return; }
    if (t.hasAttribute('data-cxp-det')) {
      var id = t.getAttribute('data-cxp-det'), rec = t.closest('.cxp-rec'), slot = rec && rec.querySelector('.cxp-slot');
      if (!slot) { return; }
      if (CXP.openRec[id]) { delete CXP.openRec[id]; slot.innerHTML = ''; rec.classList.remove('on'); var bx0 = t.querySelector('.cx-box'); if (bx0) { bx0.textContent = 'See details'; } return; }
      CXP.openRec[id] = 1; rec.classList.add('on'); var bx = t.querySelector('.cx-box'); if (bx) { bx.textContent = 'Hide details'; }
      slot.innerHTML = cxpDetailHtml({ loading: true });
      api('csPostOrderDetail', { case_id: id }).then(function (D) { CXP.det[id] = D; Array.prototype.forEach.call(document.querySelectorAll('.cxp-rec'), function (r) { if (r.getAttribute('data-cxp-rec') === id && CXP.openRec[id]) { var s2 = r.querySelector('.cxp-slot'); if (s2) { s2.innerHTML = cxpDetailHtml(D); } } }); })
        .catch(function (e) { slot.innerHTML = cxpDetailHtml({ err: String((e && e.message) || e) }); });
    }
  }

  VIEWS.csShadow = {
    label: 'eBay Live Customer Service',   // 7 Dec (owner): renamed from eBay Customer Service
    order: 11.5,
    roles: CX_ROLES,
    icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
    render: function () {
      /* 9 Dec 2026 (owner): the reply desk — account, dates, five tiles, the kinds, the list; one case at a time;
         research, eBay cases, policies, charts, the effort study and the understanding folded away under "More" */
      return '<div id="cxRoot"><div class="hgroup enter d1"><h1>eBay <span class="goldtext">Live Customer Service</span></h1>' +
        '<span class="sub">Every buyer message on every account · which need attention, which are answered · open one, pick a suggestion, send</span>' +
        '<span style="margin-left:auto;display:flex;gap:6px;flex:0 0 auto"><button class="minibtn" id="cxUpd" aria-expanded="false">Updates ▾</button><button class="minibtn" id="cxRefresh">Refresh</button></span></div>' +
        '<div class="cx-top shut" id="cxTop"></div>' +
        /* 9 Dec 16:50 (owner): the research bar and the eBay cases boxes stay on top, open, exactly as before — never folded */
        '<div id="cxHeld" data-hm-mount data-hm-src="cs"></div>' +
        '<div id="cxSi"></div>' +
        '<div id="cxAr"></div>' +
        '<div id="cxCn"></div>' +
        '<div class="cx-main"><div class="cx-find"><div><label for="cxlOrder">eBay order number</label><input id="cxlOrder" type="text" inputmode="text" autocomplete="off" spellcheck="false" placeholder="e.g. 12-34567-89012"></div>' +
        '<div><label for="cxlTrack">Tracking number</label><input id="cxlTrack" type="text" autocomplete="off" spellcheck="false" placeholder="paste the delivery number"></div>' +
        '<div class="go"><span class="cx-box on" id="cxlGo">Research ▸</span><span class="cx-box sm" id="cxlClear">Clear</span></div>' +
        '<div class="hint">Either number on its own, or both. Enter works too. The case builds right under these bars: the order from eBay, the parcel from the global tracking, every message with the buyer, eBay cases, the buyer’s other orders, the books.</div></div>' +
        '<div id="cxLook"></div>' +
        '<div class="card enter d2" style="margin-bottom:14px"><div class="bd" id="cxPo"><div class="spinner"></div></div></div>' +
        /* 11 Dec (owner): eBay's own messages to every account, one folded box, counts in the summary */
        '<div class="card enter d2" style="margin-bottom:14px"><div class="bd" id="cxEb"><div class="spinner"></div></div></div></div>' +
        '<div class="cx-main"><div class="card enter d2"><div class="bd">' +
        '<div class="cx-lbl" style="margin-top:0">Account</div><div class="cx-accts" id="cxAccts"></div>' +
        '<div class="cx-lbl">Dates</div><div class="cx-row" id="cxWin"></div>' +
        '<div class="cx-kpis" id="cxTiles" style="margin:12px 0 4px"></div>' +
        '<div class="cx-lbl">Kind of enquiry<span class="r">press one: only its cases stay in the list</span></div><div class="cx-chips" id="cxKinds" style="margin-top:2px"></div>' +
        '</div></div></div>' +
        '<div id="cxQueue"></div>' +
        '<div class="cx-main" id="cxMore" style="margin-top:16px">' + cxFoldBar([['picks', 'Suggestions used', 'which of the three suggestions the replies are built from'], ['pol', 'Your policies', 'standing answers you kept'], ['charts', 'Reply clock & team', 'the 4-hour clock and how each account answers'], ['effort', 'Replies per issue', 'the effort study'], ['und', 'What I understand', 'the responder’s notes']]) +
        '<div class="card' + cxFoldAt('picks') + '"><div class="bd" id="cxPicks"></div></div>' +
        '<div class="card' + cxFoldAt('pol') + '"><div class="bd" id="cxPol"></div></div>' +
        '<div class="card' + cxFoldAt('charts') + '"><div class="bd"><div id="cxCharts"></div></div></div>' +
        '<div class="card' + cxFoldAt('effort') + '" id="cxEffortCard"><div class="bd" id="cxEffort"><div class="spinner"></div></div></div>' +
        '<div class="card' + cxFoldAt('und') + '"><div class="bd" id="cxUnd"></div></div>' +
        '</div></div>';
    },
    init: function () {
      CX.det = {}; CX.focus = null; CX.shown = 20;
      CXE.ex = null; CXE.cause = null;
      var up = $('cxUpd'); if (up) { up.onclick = function () { var tp = $('cxTop'); if (!tp) { return; } var shut = tp.classList.toggle('shut'); up.textContent = shut ? 'Updates ▾' : 'Updates ▴'; up.setAttribute('aria-expanded', shut ? 'false' : 'true'); up.classList.toggle('on', !shut); }; }
      var rf = $('cxRefresh'); if (rf) { rf.onclick = function () { CX.det = {}; cxeLoad(true); cxpLoad(); if (window.HeldMsgs) { window.HeldMsgs.refresh(); } cxLoad(true).then(function () { cxPaintQueue(); }); }; }
      if (window.HeldMsgs) { window.HeldMsgs.mount($('cxHeld')); }
      cxArLoad();
      cxSiLoad();
      cxCnLoad();
      var root = $('cxRoot');
      if (!root) { return; }
      root.onclick = function (ev) {
        var tf = ev.target.closest('[data-cx-fold]');
        if (tf) { ev.stopPropagation(); cxFoldToggle(tf); return; }
        /* a tick box sits inside the record's line: it is answered first, so ticking never opens the details */
        var tk = ev.target.closest('[data-cxp-tick],[data-cxp-tickall]');
        if (tk && tk.tagName !== 'INPUT') { return; }
        if (tk) { ev.stopPropagation(); cxpClick(tk); return; }
        if (ev.target.closest('.cxp-tk')) { return; }
        var tp = ev.target.closest('[data-cxp-bulk],[data-cxp-done],[data-cxp-undone],[data-cxp-act],[data-cx-po],[data-cxp-box],[data-cxp-open],[data-cxp-acct],[data-cxp-det]');
        if (tp) { ev.stopPropagation(); cxpClick(tp); return; }
        var tb = ev.target.closest('[data-cxeb-acct],[data-cxeb-kind]');
        if (tb) { ev.stopPropagation(); if (tb.hasAttribute('data-cxeb-acct')) { CXEB.acct = tb.getAttribute('data-cxeb-acct'); } else { var kk = tb.getAttribute('data-cxeb-kind'); CXEB.kind = CXEB.kind === kk ? null : kk; } cxEbPaint(); var od = $('cxEb') && $('cxEb').querySelector('details'); if (od) { od.open = true; } return; }
        var te = ev.target.closest('[data-cxe-win],[data-cxe-acct],[data-cxe-kind],[data-cxe-cause],[data-cxe-ex],[data-cxe-live]');
        if (te) {
          ev.stopPropagation();
          if (te.hasAttribute('data-cxe-win')) { CXE.win = te.getAttribute('data-cxe-win'); CXE.ex = null; cxePaint(); }
          else if (te.hasAttribute('data-cxe-live')) { cxeOpenLive(te.getAttribute('data-cxe-live')); }
          else if (te.hasAttribute('data-cxe-ex')) { var ex = te.getAttribute('data-cxe-ex'); CXE.ex = CXE.ex === ex ? null : ex; cxePaintExamples(); }
          else if (te.hasAttribute('data-cxe-acct')) { var ea = te.getAttribute('data-cxe-acct'); CXE.acct = CXE.acct === ea && ea !== 'ALL' ? 'ALL' : ea; CXE.ex = null; cxePaint(); }
          else if (te.hasAttribute('data-cxe-kind')) { var ek = te.getAttribute('data-cxe-kind'); CXE.kind = CXE.kind === ek ? null : ek; CXE.ex = null; cxePaint(); }
          else if (te.hasAttribute('data-cxe-cause')) { var ec = te.getAttribute('data-cxe-cause'); CXE.cause = CXE.cause === ec ? null : ec; CXE.ex = null; cxePaint(); var cc = $('cxeCauseCard'); if (cc && cc.firstChild) { cc.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
          return;
        }
        var t = ev.target.closest('[data-cx-acct],[data-cx-nat],[data-cx-tile],[data-cx-win],[data-cx-day],[data-cx-open],[data-cx-loadmore],[data-cx-back],[data-cx-prev],[data-cx-nextc],[data-cx-pol]');
        if (!t) { return; }
        ev.stopPropagation();
        if (t.hasAttribute('data-cx-acct')) { CX.acct = t.getAttribute('data-cx-acct') || 'ALL'; cxReset(); cxRepaint(); }
        else if (t.hasAttribute('data-cx-nat')) { var k0 = t.getAttribute('data-cx-nat'); CX.nature = CX.nature === k0 ? 'ALL' : k0; cxReset(); cxRepaint(); cxScrollQueue(); }
        else if (t.hasAttribute('data-cx-tile')) { CX.tile = t.getAttribute('data-cx-tile'); cxReset(); cxRepaint(); cxScrollQueue(); }
        else if (t.hasAttribute('data-cx-win')) { CX.win = t.getAttribute('data-cx-win'); cxReload(); }
        else if (t.hasAttribute('data-cx-day')) { var dd = t.getAttribute('data-cx-day'); if (CX.win === 'day' && CX.day === dd) { CX.win = 'today'; CX.day = null; } else { CX.win = 'day'; CX.day = dd; } cxReload(); }
        else if (t.hasAttribute('data-cx-open')) { cxOpen(t.getAttribute('data-cx-open')); }
        else if (t.hasAttribute('data-cx-loadmore')) { CX.shown += 20; cxPaintQueue(); }
        else if (t.hasAttribute('data-cx-back')) { cxBack(); }
        else if (t.hasAttribute('data-cx-prev')) { cxStep(-1); }
        else if (t.hasAttribute('data-cx-nextc')) { cxStep(1); }
        else if (t.hasAttribute('data-cx-pol')) {
          api('csShadowPolicySet', { id: Number(t.getAttribute('data-cx-pol')), active: t.getAttribute('data-cx-polon') === '1' })
            .then(function () { toast('Policy updated'); return cxLoad(true); }).catch(function (e) { toast(String((e && e.message) || e)); });
        }
      };
      var go = $('cxlGo'); if (go) { go.onclick = cxlRun; }
      var clr = $('cxlClear'); if (clr) { clr.onclick = function () { ['cxlOrder', 'cxlTrack'].forEach(function (id) { var el = $(id); if (el) { el.value = ''; } }); CXL.data = null; setHTML('cxLook', ''); var f = $('cxlOrder'); if (f) { f.focus(); } }; }
      ['cxlOrder', 'cxlTrack'].forEach(function (id) { var el = $(id); if (el) { el.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); cxlRun(); } }; } });
      if (CXL.data) { cxlPaint(); var o0 = $('cxlOrder'), t0 = $('cxlTrack'); if (o0) { o0.value = CXL.data.query.order_id || ''; } if (t0) { t0.value = CXL.data.query.tracking || ''; } }
      root.onchange = function (ev) {
        var id = ev.target && ev.target.id, v = ev.target && ev.target.value;
        if (id === 'cxeFrom' || id === 'cxeTo') { if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { return; } if (id === 'cxeFrom') { CXE.from = v; } else { CXE.to = v; } CXE.win = 'custom'; cxePaint(); return; }
        if (id === 'cxDayIn') { if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { return; } CX.win = 'day'; CX.day = v; cxReload(); return; }
        if (id === 'cxFromIn' || id === 'cxToIn') { if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { return; } if (id === 'cxFromIn') { CX.from = v; } else { CX.to = v; } if (CX.from && CX.to) { CX.win = 'custom'; cxReload(); } else { cxPaintFilters(); var nx = $(id === 'cxFromIn' ? 'cxToIn' : 'cxFromIn'); if (nx) { nx.focus(); } } }
      };
      if (CX.timer) { clearInterval(CX.timer); }
      CX.timer = setInterval(function () {
        if (!$('cxRoot')) { clearInterval(CX.timer); CX.timer = null; return; }
        if (document.activeElement && document.activeElement.tagName === 'TEXTAREA') { return; }
        /* 9 Dec (redesign): every minute (the board is one D1 read, no eBay call). A card being worked on (edited text, pictures) is never redrawn under the hand. */
        var busy = !!document.querySelector('#cxQueue .cx-ta.dirty') || CX.uploading > 0 || Object.keys(CX.media).some(function (k) { return (CX.media[k] || []).length; });
        cxLoad(true).then(function () {
          var grew = false;
          (CX.data && CX.data.cases || []).forEach(function (c) { var dd = CX.det[c.case_key]; if (dd && Number(c.hist_n || 0) !== (dd.history || []).length) { delete CX.det[c.case_key]; delete CX.dos[c.case_key]; if (c.case_key === CX.focus) { grew = true; } } });
          if (busy) { return; }
          if (!CX.focus || grew) { cxPaintQueue(); }
        });
        CX.ticks++;
        if (CX.ticks % 10 === 0) { cxeLoad(true); cxpLoad(); }
      }, 60 * 1000);
      if (!CX.resized) { CX.resized = true; window.addEventListener('resize', function () { var ec = window.echarts; if (!ec) { return; } ['cxChTeam', 'cxeChStage', 'cxeChKinds', 'cxeChVol', 'cxeChCauses', 'cxeChAccts'].forEach(function (id) { var el = $(id); var i = el && ec.getInstanceByDom(el); if (i) { i.resize(); } }); }); }
      cxLoad(false);
      cxeLoad(false);
      if (CXP.data) { cxpPaint(); }
      cxpLoad();
    }
  };
})();

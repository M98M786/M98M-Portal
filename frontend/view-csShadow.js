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
    '.cx-ex .body{display:none;padding:4px 12px 12px;border-top:1px dashed var(--gold-line)}.cx-ex.open .body{display:block}.cx-ex .body .cx-msg{font-size:12px}.cx-ex .st{display:inline-block;border-radius:99px;padding:1px 8px;font-size:10px;font-weight:800;background:var(--panel-2);color:var(--text-2)}.cx-ex .st.open{background:var(--bad-soft);color:var(--bad)}.cx-ex .st.done{background:var(--ok-soft);color:var(--ok)}' +
    '.cx-acts2{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:8px;margin-top:8px}.cx-act2{border:1px solid var(--gold-line-hi);border-radius:12px;padding:10px 12px;background:var(--panel);cursor:pointer;transition:all .15s}.cx-act2:hover{border-color:var(--gold-a)}.cx-act2.on{border-color:var(--gold-a);background:rgba(233,169,60,.12)}.cx-act2 .r{font-size:10px;font-weight:900;color:var(--gold-a);letter-spacing:.06em}.cx-act2 .t{font-size:12.5px;font-weight:800;color:var(--text);margin-top:2px;line-height:1.3}.cx-act2 .s{font-size:11px;color:var(--text-3);margin-top:3px;line-height:1.4}.cx-act2 .s b{color:var(--bad)}' +
    /* the team notes under the grading chart */
    '.cx-tnotes{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-top:10px}.cx-tn{border:1px solid var(--gold-line);border-radius:12px;padding:9px 11px;background:var(--panel);cursor:pointer;transition:all .15s}.cx-tn:hover{border-color:var(--gold-a)}.cx-tn.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}.cx-tn .nm{font-weight:800;font-size:12.5px;color:var(--text)}.cx-tn .big{display:flex;align-items:baseline;gap:6px;margin-top:3px}.cx-tn .big b{font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}.cx-tn .big small{font-size:10.5px;font-weight:800;color:var(--text-3)}.cx-tn .d{font-size:11px;color:var(--text-2);line-height:1.45;margin-top:4px}.cx-tn .d i{font-style:normal;font-weight:800}.cx-tn .d i.up{color:var(--bad)}.cx-tn .d i.dn{color:var(--ok)}' +
    '.cx-tkey{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px 14px;font-size:11.5px;color:var(--text-2);margin-top:10px;line-height:1.45}.cx-tkey i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px;vertical-align:-1px}.cx-tkey b{color:var(--text)}' +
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
      '<div class="cx-cbox" style="margin-top:12px"><div class="ct">How the team answers, account by account · press an account<span class="r">bars = share of that account’s replies in each grade (count on top) · diamonds = median hours to reply</span></div><div class="ch" id="cxChTeam" style="height:250px"></div><div id="cxTeamNotes"></div></div>';

    /* 1. per day: stacked by state + the share answered within 4 h (line, right axis). Only days with data: the
       shadow started on 2 Dec, so a longer window would otherwise open with empty columns. */
    var days = [], d0 = new Date((CX.data.from || CX.data.today) + 'T00:00:00Z'), d1 = new Date(CX.data.today + 'T00:00:00Z');
    for (var t = d0.getTime(); t <= d1.getTime(); t += 86400000) { days.push(new Date(t).toISOString().slice(0, 10)); }
    var byDay = {}; days.forEach(function (d) { byDay[d] = { needs: 0, team: 0, hand: 0, sent: 0, ignored: 0, closed: 0, n: 0, fast: 0, replied: 0 }; });
    pool.forEach(function (c) { var r = byDay[c.day]; if (!r) { return; } var s = cxStatusOf(c); r[s === 'edited' || s === 'approved' ? 'hand' : s]++; r.n++; if (Number(c.has_team) && c.team_gap != null && c.team_gap !== '') { r.replied++; if (Number(c.team_gap) <= 4) { r.fast++; } } });
    var firstData = days.filter(function (d) { return byDay[d].n > 0; })[0];
    var trimmed = 0;
    if (firstData) { var fi = days.indexOf(firstData); trimmed = fi; days = days.slice(fi); }
    var dayTitle = $('cxChDay') && $('cxChDay').parentNode.querySelector('.ct .r');
    if (dayTitle && trimmed) { dayTitle.textContent = who + ' · data begins ' + cxDayLbl(days[0]) + ' (the shadow started on 2 Dec)'; }
    var states = [['needs', 'Need a reply', CX_HEX.needs], ['team', 'Team answered', CX_HEX.team], ['hand', 'In your hands', CX_HEX.hand], ['sent', 'Sent from here', CX_HEX.sent], ['ignored', 'Set aside', CX_HEX.ignored], ['closed', 'Closed', CX_HEX.closed]];
    var labels = days.map(function (d) { return cxDayLbl(d); });
    var usedStates = states.filter(function (st) { return days.some(function (d) { return byDay[d][st[0]] > 0; }); });
    var series = usedStates.map(function (s, i) {
      return { name: s[1], type: 'bar', stack: 'st', data: days.map(function (d) { return byDay[d][s[0]] || 0; }), itemStyle: { color: s[2], borderRadius: i === usedStates.length - 1 ? [4, 4, 0, 0] : 0 }, barMaxWidth: 64, emphasis: { focus: 'series' },
        label: { show: s[0] === 'needs' || s[0] === 'team', position: 'inside', color: '#fff', fontSize: 10, fontWeight: 800, formatter: function (p) { return p.value || ''; } } };
    });
    series.push({ name: 'Total', type: 'line', data: days.map(function (d) { return byDay[d].n; }), symbol: 'none', lineStyle: { width: 0 }, label: { show: true, position: 'top', color: '#c9cfd8', fontSize: 11, fontWeight: 900, formatter: function (p) { return p.value || ''; } }, tooltip: { show: false }, z: 1 });
    series.push({ name: 'Answered within 4 h', type: 'line', yAxisIndex: 1, data: days.map(function (d) { var r = byDay[d]; return r.replied ? Math.round(r.fast / r.replied * 100) : null; }), connectNulls: true, symbol: 'circle', symbolSize: 8, smooth: 0.25, lineStyle: { width: 2, color: '#f1c54a', type: 'dashed' }, itemStyle: { color: '#f1c54a', borderColor: '#1a1200', borderWidth: 1 },
      label: { show: true, position: 'right', distance: 8, color: '#f1c54a', fontSize: 10, fontWeight: 800, backgroundColor: 'rgba(4,6,10,.7)', padding: [1, 4], borderRadius: 3, formatter: function (p) { return p.value == null ? '' : p.value + '%'; } }, z: 5 });
    cxChart('cxChDay', {
      backgroundColor: 'transparent', animation: false,
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: CX_TIP.backgroundColor, borderColor: CX_TIP.borderColor, textStyle: CX_TIP.textStyle,
        formatter: function (ps) { var i = ps && ps.length ? ps[0].dataIndex : 0, d = days[i], r = byDay[d]; if (!r) { return ''; } return '<b>' + esc(cxDayLbl(d)) + '</b> · ' + r.n + ' enquiries<br>' + states.map(function (s) { return r[s[0]] ? '<span style="color:' + s[2] + '">■</span> ' + r[s[0]] + ' ' + s[1].toLowerCase() : ''; }).filter(Boolean).join('<br>') + (r.replied ? '<br><span style="color:#f1c54a">◆</span> ' + Math.round(r.fast / r.replied * 100) + '% of the team’s ' + r.replied + ' replies within 4 h' : '') + '<br><i>press to work this day</i>'; } },
      legend: { top: 0, left: 0, textStyle: { color: '#9aa4b1', fontSize: 10 }, itemWidth: 10, itemHeight: 8, data: usedStates.map(function (s) { return s[1]; }).concat(['Answered within 4 h']) },
      grid: { left: 36, right: 44, top: 34, bottom: 26 },
      xAxis: { type: 'category', data: labels, axisLabel: { color: CX_AX.color, fontSize: 10.5, fontWeight: 700, interval: days.length > 16 ? Math.ceil(days.length / 16) - 1 : 0, formatter: function (v, i) { return days[i] === CX.data.today ? '{t|' + v + '}' : v; }, rich: { t: { color: '#e9a93c', fontWeight: 800, fontSize: 10.5 } } }, axisTick: { show: false }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.15)' } } },
      yAxis: [
        { type: 'value', minInterval: 1, axisLabel: CX_AX, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } }, max: function (v) { var m = Math.ceil(v.max * 1.15); var step = m > 100 ? 50 : m > 40 ? 20 : m > 16 ? 10 : 5; return Math.ceil(m / step) * step || step; } },
        { type: 'value', min: 0, max: 100, interval: 25, axisLabel: { color: '#b89a3a', fontSize: 10, formatter: '{value}%' }, splitLine: { show: false } }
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

  // ---------- the effort study: how many replies each kind costs, and why ----------
  var CXE = { study: null, kind: null, cause: null, acct: 'ALL', ex: null, open: false, loading: false };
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
  function cxeCause(k) { return CXE.study && CXE.study.causes ? CXE.study.causes[k] : null; }
  function cxeOpen() {
    CXE.open = !CXE.open;
    var card = $('cxEffortCard'), btn = $('cxEffortBtn');
    if (card) { card.style.display = CXE.open ? '' : 'none'; }
    if (btn) { btn.classList.toggle('on', CXE.open); }
    if (!CXE.open) { return; }
    if (CXE.study) { cxePaint(); }
    else {
      setHTML('cxEffort', '<div class="spinner"></div>');
      api('csShadowEffort', {}).then(function (d) {
        CXE.study = d && d.study; CXE.updated = d && d.updated_at;
        if (!CXE.study) { setHTML('cxEffort', '<div class="cx-hint">The study has not been handed over yet — it is built on the long tick every two hours.</div>'); return; }
        cxePaint();
      }).catch(function (e) { setHTML('cxEffort', '<div class="cx-hint">Could not load the study: ' + esc((e && e.message) || e) + '</div>'); });
    }
    setTimeout(function () { var c = $('cxEffortCard'); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 60);
  }
  function cxePaint() {
    var S = CXE.study, box = $('cxEffort'); if (!S || !box) { return; }
    var o = S.overall, kinds = S.kinds.filter(function (k) { return k.threads >= 2; });
    var where = CXE.acct === 'ALL' ? o : (o.by_acct[CXE.acct] || o);
    var extra = where.extra_replies, firstReplyAll = where.replies - extra;
    box.innerHTML =
      '<div class="cx-eff"><h2>How many replies each kind of enquiry costs us</h2>' +
      '<p class="lead">Every buyer conversation of the last <b>' + S.window_days + ' days</b> on ' + (CXE.acct === 'ALL' ? 'all six accounts' : esc(cxeName(CXE.acct))) + ', read the way the responder reads it. <b>Replies per conversation</b> is how many messages we sent before the conversation ended; a conversation closed in one reply is the target, and every reply after the first is a cost: time, a buyer kept waiting, and the risk of a case. Press a bar for the kind, a reason for the conversations behind it, a conversation to read it.</p>' +
      '<div class="cx-row" id="cxeAccts" style="margin-bottom:10px"></div>' +
      '<div class="cx-effk" id="cxeKpis"></div>' +
      '<div class="cx-cbox"><div class="ct">Replies per conversation, by kind of enquiry · press a bar<span class="r">green ≤ 1.5 · amber ≤ 2.5 · red above · ◆ = closed in one reply</span></div><div class="ch tall" id="cxeChKinds" style="height:340px"></div></div>' +
      '<div id="cxeKindCard"></div>' +
      '<div class="cx-effgrid"><div class="cx-cbox"><div class="ct" id="cxeCauseTitle">Why they take more than one reply · press a reason</div><div class="ch" id="cxeChCauses" style="height:300px"></div></div>' +
      '<div class="cx-cbox"><div class="ct" id="cxeAcctTitle">Account by account · press an account</div><div class="ch" id="cxeChAccts" style="height:300px"></div></div></div>' +
      '<div id="cxeCauseCard"></div>' +
      '<div id="cxeActions"></div>' +
      '<div id="cxeExamples"></div></div>';
    /* account boxes */
    var ah = cxBox(CXE.acct === 'ALL', 'All accounts', null, 'data-cxe-acct="ALL"', true);
    CX_ACCTS.forEach(function (a) { if (o.by_acct[a] && o.by_acct[a].threads) { ah += cxBox(CXE.acct === a, cxName(a), o.by_acct[a].threads, 'data-cxe-acct="' + a + '"', true); } });
    ah += '<span class="cx-step">study built ' + esc(cxUk(S.built_at)) + ' UK · rebuilt on every long tick</span>';
    setHTML('cxeAccts', ah);
    /* the numbers */
    var kp = function (l, v, s, tone) { return '<div class="k"' + (tone ? ' style="--tone:' + tone + '"' : '') + '><div class="l">' + l + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></div>'; };
    setHTML('cxeKpis',
      kp('Conversations', where.threads, where.closed + ' ended · ' + where.open_on_us + ' still waiting on us' + (where.waiting_on_buyer ? ' · ' + where.waiting_on_buyer + ' with the buyer' : '')) +
      kp('Replies per conversation', (where.avg_out_closed || where.avg_out).toFixed(2), 'median ' + where.med_out_closed + ' · the longest took ' + where.max_out, cxeTone(where.avg_out_closed || where.avg_out)) +
      kp('Closed in one reply', where.one_reply_pct + '%', where.one_reply + ' of ' + where.closed + ' ended conversations', where.one_reply_pct >= 60 ? CX_HEX.sent : where.one_reply_pct >= 40 ? CX_HEX.hand : CX_HEX.needs) +
      kp('Needed three or more', where.three_plus_pct + '%', where.three_plus + ' conversations · ' + where.two_reply + ' took two', where.three_plus_pct <= 15 ? CX_HEX.sent : where.three_plus_pct <= 30 ? CX_HEX.hand : CX_HEX.needs) +
      kp('Replies that should not have been needed', extra, 'every reply after the first · ' + (where.replies ? Math.round(extra / where.replies * 100) : 0) + '% of all ' + where.replies + ' replies sent', CX_HEX.needs) +
      kp('Hours to close', where.med_hours == null ? '–' : where.med_hours, 'median, first message to last reply · first reply after ' + (where.med_gap_h == null ? '–' : where.med_gap_h) + ' h'));
    cxeChartKinds(kinds);
    cxePaintKindCard();
    cxeChartCauses();
    cxeChartAccts();
    cxePaintCauseCard();
    cxePaintActions();
    cxePaintExamples();
  }
  function cxeKindRows(kinds) {
    return kinds.map(function (k) {
      var w = CXE.acct === 'ALL' ? k : (k.by_acct[CXE.acct] || null);
      return w && w.threads ? { key: k.key, name: k.name, threads: w.threads, avg: w.avg_out_closed || w.avg_out, buyer: w.threads ? Math.round(w.buyer_msgs / w.threads * 100) / 100 : 0, one: w.one_reply_pct, three: w.three_plus_pct, open: w.open_on_us, hours: w.med_hours } : null;
    }).filter(Boolean).sort(function (a, b) { return b.avg - a.avg; });
  }
  function cxeChartKinds(kinds) {
    var rows = cxeKindRows(kinds);
    if (!rows.length) { setHTML('cxeChKinds', '<div class="empty">No conversations for this account in the window.</div>'); return; }
    cxChart('cxeChKinds', {
      backgroundColor: 'transparent', animation: false,
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: CX_TIP.backgroundColor, borderColor: CX_TIP.borderColor, textStyle: CX_TIP.textStyle,
        formatter: function (ps) { var r = rows[ps[0].dataIndex]; if (!r) { return ''; } return '<b>' + esc(r.name) + '</b> · ' + r.threads + ' conversations<br>■ ' + r.avg.toFixed(2) + ' replies from us per conversation<br>□ ' + r.buyer.toFixed(2) + ' messages from the buyer<br>◆ ' + r.one + '% closed in one reply · ' + r.three + '% needed three or more' + (r.hours != null ? '<br>median ' + r.hours + ' h to close' : '') + (r.open ? '<br><span style="color:#e5533d">' + r.open + ' still waiting on us</span>' : '') + '<br><i>press to study this kind</i>'; } },
      legend: { top: 0, left: 0, textStyle: { color: '#9aa4b1', fontSize: 10 }, itemWidth: 10, itemHeight: 8, data: ['Replies from us', 'Messages from the buyer', 'Closed in one reply'] },
      grid: { left: 36, right: 44, top: 34, bottom: 56 },
      xAxis: { type: 'category', data: rows.map(function (r) { return r.name.split(' /')[0].replace('Says delivered, not received', 'Says delivered').replace('Damaged in transit', 'Damaged'); }), axisLabel: { color: function (v, i) { return rows[i].key === CXE.kind ? '#e9a93c' : '#aab2bd'; }, fontSize: 10, fontWeight: 700, interval: 0, lineHeight: 13, formatter: function (v, i) { return cxeWrap(v) + '\n{n|' + rows[i].threads + ' conv.}'; }, rich: { n: { color: '#66707c', fontSize: 9.5, fontWeight: 700, lineHeight: 14 } } }, axisTick: { show: false }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.15)' } } },
      yAxis: [
        { type: 'value', min: 0, axisLabel: { color: CX_AX.color, fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } }, max: function (v) { return Math.ceil(v.max * 1.25 * 2) / 2 || 1; } },
        { type: 'value', min: 0, max: 100, interval: 25, axisLabel: { color: '#b89a3a', fontSize: 10, formatter: '{value}%' }, splitLine: { show: false } }
      ],
      series: [
        { name: 'Replies from us', type: 'bar', barGap: '10%', barCategoryGap: '38%', data: rows.map(function (r) { return { value: r.avg, itemStyle: { color: cxeTone(r.avg), borderRadius: [3, 3, 0, 0] } }; }), barMaxWidth: 34,
          label: { show: true, position: 'top', color: '#e9edf3', fontSize: 10.5, fontWeight: 900, formatter: function (p) { return p.value.toFixed(2); } } },
        { name: 'Messages from the buyer', type: 'bar', data: rows.map(function (r) { return r.buyer; }), itemStyle: { color: 'rgba(91,156,246,.35)', borderColor: '#5b9cf6', borderWidth: 1, borderRadius: [3, 3, 0, 0] }, barMaxWidth: 34,
          label: { show: true, position: 'top', color: '#8fb6f5', fontSize: 9.5, fontWeight: 800, formatter: function (p) { return p.value.toFixed(1); } } },
        { name: 'Closed in one reply', type: 'scatter', yAxisIndex: 1, data: rows.map(function (r) { return r.one; }), symbol: 'diamond', symbolSize: 13, itemStyle: { color: '#f1c54a', borderColor: '#1a1200', borderWidth: 1 }, label: { show: true, position: 'top', distance: 4, color: '#f1c54a', fontSize: 9.5, fontWeight: 800, backgroundColor: 'rgba(4,6,10,.72)', padding: [1, 3], borderRadius: 3, formatter: function (p) { return p.value + '%'; } }, z: 6 },
        { name: 'Target: one reply', type: 'line', data: rows.map(function () { return 1; }), symbol: 'none', lineStyle: { width: 1, color: 'rgba(47,177,112,.6)', type: 'dashed' }, tooltip: { show: false }, z: 2 }
      ]
    }, function (p) { if (p.componentType !== 'series') { return; } var r = rows[p.dataIndex]; if (!r) { return; } CXE.kind = CXE.kind === r.key ? null : r.key; CXE.cause = null; CXE.ex = null; cxePaint(); });
  }
  function cxePaintKindCard() {
    var k = CXE.kind ? cxeKind(CXE.kind) : null, box = $('cxeKindCard'); if (!box) { return; }
    if (!k) { box.innerHTML = ''; return; }
    var w = CXE.acct === 'ALL' ? k : (k.by_acct[CXE.acct] || k);
    var dist = k.dist || {}, mx = 1; Object.keys(dist).forEach(function (n) { mx = Math.max(mx, dist[n]); });
    var dh = '<div class="cx-dist">' + ['0', '1', '2', '3', '4', '5'].map(function (n) { var v = dist[n] || 0; return '<div class="b' + (n === '1' ? ' one' : Number(n) >= 3 ? ' hot' : '') + '" title="' + v + ' conversations with ' + (n === '5' ? '5 or more' : n) + ' replies"><span>' + (v || '') + '</span><i style="height:' + Math.max(2, v / mx * 30) + 'px"></i><span>' + (n === '5' ? '5+' : n) + '</span></div>'; }).join('') + '</div>';
    var causes = Object.keys(k.causes || {}).map(function (c) { var m = cxeCause(c); return m ? '<span class="cx-chip' + (CXE.cause === c ? ' on' : '') + '" data-cxe-cause="' + c + '">' + esc(m.title) + '<b>' + k.causes[c] + '</b></span>' : ''; }).join('');
    box.innerHTML = '<div class="cx-cause"><h3>' + esc(k.name) + '</h3><div class="n"><b>' + w.threads + '</b> conversations · <b>' + (w.avg_out_closed || w.avg_out).toFixed(2) + '</b> replies each · <b>' + w.one_reply_pct + '%</b> closed in one · <b>' + w.three_plus_pct + '%</b> needed three or more' + (w.med_hours != null ? ' · median <b>' + w.med_hours + ' h</b> to close' : '') + (w.open_on_us ? ' · <b style="color:var(--bad)">' + w.open_on_us + ' waiting on us</b>' : '') + '</div>' +
      '<div class="four"><div class="f"><h4>How many replies they took</h4>' + dh + '<div style="font-size:11px;color:var(--text-3);margin-top:4px">green = closed in one · red = three or more</div></div>' +
      '<div class="f"><h4>Why this kind runs long</h4>' + (causes ? '<div class="cx-chips" style="margin-top:2px">' + causes + '</div>' : '<div>No pattern found in these conversations.</div>') + '<div style="font-size:11px;color:var(--text-3);margin-top:8px">press a reason for the explanation and the conversations</div></div>' +
      (k.mine ? '<div class="f mine"><h4>How I answer this kind in one reply · ' + esc(k.mine.action || '') + (k.mine.why ? ' · ' + esc(k.mine.why) : '') + '</h4><pre>' + esc(k.mine.text) + '</pre></div>' : '') + '</div></div>';
  }
  function cxeCauseRows() {
    var S = CXE.study, k = CXE.kind ? cxeKind(CXE.kind) : null, rows = [];
    Object.keys(S.causes).forEach(function (c) {
      var m = S.causes[c], n = k ? (k.causes[c] || 0) : (CXE.acct === 'ALL' ? m.n : (m.by_acct[CXE.acct] || 0));
      if (n) { rows.push({ key: c, title: m.title, n: n, extra: m.extra_replies, avg: m.avg_out }); }
    });
    return rows.sort(function (a, b) { return a.n - b.n; });
  }
  function cxeChartCauses() {
    var rows = cxeCauseRows(), k = CXE.kind ? cxeKind(CXE.kind) : null;
    setHTML('cxeCauseTitle', 'Why ' + (k ? esc(k.name.toLowerCase()) : 'conversations') + ' take more than one reply · press a reason<span class="r">conversations affected</span>');
    if (!rows.length) { setHTML('cxeChCauses', '<div class="empty">No pattern found here.</div>'); return; }
    cxChart('cxeChCauses', {
      backgroundColor: 'transparent', animation: false,
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: CX_TIP.backgroundColor, borderColor: CX_TIP.borderColor, textStyle: CX_TIP.textStyle,
        formatter: function (ps) { var r = rows[ps[0].dataIndex]; if (!r) { return ''; } return '<b>' + esc(r.title) + '</b><br>' + r.n + ' conversations' + (k ? ' of this kind' : '') + '<br>' + r.avg.toFixed(2) + ' replies each where it happened · ' + r.extra + ' replies after the first, fleet-wide<br><i>press for the explanation and the conversations</i>'; } },
      grid: { left: 6, right: 40, top: 6, bottom: 6, containLabel: true },
      xAxis: { type: 'value', minInterval: 1, axisLabel: CX_AX, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } } },
      yAxis: { type: 'category', data: rows.map(function (r) { return r.title; }), axisLabel: { color: function (v, i) { return rows[i].key === CXE.cause ? '#e9a93c' : '#aab2bd'; }, fontSize: 10.5, fontWeight: 700, width: 190, overflow: 'truncate' }, axisTick: { show: false }, axisLine: { show: false } },
      series: [{ type: 'bar', data: rows.map(function (r) { return { value: r.n, itemStyle: { color: r.key === CXE.cause ? '#e9a93c' : r.key === 'unanswered' ? CX_HEX.needs : '#5b9cf6', borderRadius: [0, 3, 3, 0] } }; }), barMaxWidth: 18,
        label: { show: true, position: 'right', color: '#c9cfd8', fontSize: 10.5, fontWeight: 800 } }]
    }, function (p) { if (p.componentType !== 'series') { return; } var r = rows[p.dataIndex]; if (!r) { return; } CXE.cause = CXE.cause === r.key ? null : r.key; CXE.ex = null; cxePaint(); });
  }
  function cxeChartAccts() {
    var S = CXE.study, k = CXE.kind ? cxeKind(CXE.kind) : null;
    var rows = CX_ACCTS.map(function (a) { var w = k ? k.by_acct[a] : S.overall.by_acct[a]; return w && w.threads ? { acct: a, name: cxShort(a), threads: w.threads, avg: w.avg_out_closed || w.avg_out, one: w.one_reply_pct, open: w.open_on_us, gap: w.med_gap_h } : null; }).filter(Boolean);
    setHTML('cxeAcctTitle', (k ? esc(k.name) + ' · ' : '') + 'account by account · press an account<span class="r">◆ = closed in one reply</span>');
    if (!rows.length) { setHTML('cxeChAccts', '<div class="empty">Nothing here.</div>'); return; }
    cxChart('cxeChAccts', {
      backgroundColor: 'transparent', animation: false,
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: CX_TIP.backgroundColor, borderColor: CX_TIP.borderColor, textStyle: CX_TIP.textStyle,
        formatter: function (ps) { var r = rows[ps[0].dataIndex]; if (!r) { return ''; } return '<b>' + esc(cxName(r.acct)) + '</b> · ' + r.threads + ' conversations<br>■ ' + r.avg.toFixed(2) + ' replies each · ◆ ' + r.one + '% closed in one' + (r.gap != null ? '<br>first reply after ' + r.gap + ' h (median)' : '') + (r.open ? '<br><span style="color:#e5533d">' + r.open + ' waiting on us</span>' : '') + '<br><i>press to study this account</i>'; } },
      legend: { top: 0, left: 0, textStyle: { color: '#9aa4b1', fontSize: 10 }, itemWidth: 10, itemHeight: 8, data: ['Replies per conversation', 'Closed in one reply'] },
      grid: { left: 36, right: 44, top: 34, bottom: 58 },
      xAxis: { type: 'category', data: rows.map(function (r) { return r.name; }), axisLabel: { color: function (v, i) { return rows[i].acct === CXE.acct ? '#e9a93c' : '#aab2bd'; }, fontSize: 10.5, fontWeight: 700, interval: 0, formatter: function (v, i) { return v + '\n{n|' + rows[i].threads + ' conv.}' + (rows[i].open ? '\n{w|' + rows[i].open + ' waiting}' : ''); }, rich: { n: { color: '#66707c', fontSize: 9.5, fontWeight: 700, lineHeight: 13 }, w: { color: '#e5533d', fontSize: 9.5, fontWeight: 800, lineHeight: 13 } } }, axisTick: { show: false }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.15)' } } },
      yAxis: [
        { type: 'value', min: 0, axisLabel: { color: CX_AX.color, fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } }, max: function (v) { return Math.ceil(v.max * 1.25 * 2) / 2 || 1; } },
        { type: 'value', min: 0, max: 100, interval: 25, axisLabel: { color: '#b89a3a', fontSize: 10, formatter: '{value}%' }, splitLine: { show: false } }
      ],
      series: [
        { name: 'Replies per conversation', type: 'bar', barGap: '10%', barCategoryGap: '38%', data: rows.map(function (r) { return { value: r.avg, itemStyle: { color: cxeTone(r.avg), borderRadius: [3, 3, 0, 0] } }; }), barMaxWidth: 34, label: { show: true, position: 'top', color: '#e9edf3', fontSize: 10.5, fontWeight: 900, formatter: function (p) { return p.value.toFixed(2); } } },
        { name: 'Closed in one reply', type: 'scatter', yAxisIndex: 1, data: rows.map(function (r) { return r.one; }), symbol: 'diamond', symbolSize: 13, itemStyle: { color: '#f1c54a', borderColor: '#1a1200', borderWidth: 1 }, label: { show: true, position: 'top', distance: 4, color: '#f1c54a', fontSize: 9.5, fontWeight: 800, backgroundColor: 'rgba(4,6,10,.72)', padding: [1, 3], borderRadius: 3, formatter: function (p) { return p.value + '%'; } }, z: 6 }
      ]
    }, function (p) { if (p.componentType !== 'series') { return; } var r = rows[p.dataIndex]; if (!r) { return; } CXE.acct = CXE.acct === r.acct ? 'ALL' : r.acct; CXE.ex = null; cxePaint(); });
  }
  function cxePaintCauseCard() {
    var box = $('cxeCauseCard'); if (!box) { return; }
    var m = CXE.cause ? cxeCause(CXE.cause) : null;
    if (!m) { box.innerHTML = ''; return; }
    var kinds = Object.keys(m.by_kind).map(function (k) { var kk = cxeKind(k); return '<span class="cx-chip' + (CXE.kind === k ? ' on' : '') + '" data-cxe-kind="' + esc(k) + '">' + esc(kk ? kk.name : k) + '<b>' + m.by_kind[k] + '</b></span>'; }).join('');
    var accts = Object.keys(m.by_acct).map(function (a) { return '<span class="cx-chip' + (CXE.acct === a ? ' on' : '') + '" data-cxe-acct="' + a + '">' + esc(cxShort(a)) + '<b>' + m.by_acct[a] + '</b></span>'; }).join('');
    box.innerHTML = '<div class="cx-cause"><h3>' + esc(m.title) + '</h3><div class="n"><b>' + m.n + '</b> conversations in ' + CXE.study.window_days + ' days · <b>' + m.avg_out.toFixed(2) + '</b> replies each where it happened · <b>' + m.extra_replies + '</b> replies after the first, fleet-wide</div>' +
      '<div class="four"><div class="f"><h4>What it looks like</h4>' + esc(m.sign) + '</div><div class="f"><h4>Why it costs replies</h4>' + esc(m.cost) + '</div><div class="f"><h4>How to close it in one</h4>' + esc(m.fix) + '</div>' +
      (m.mine ? '<div class="f mine"><h4>My response in that situation</h4><pre>' + esc(m.mine) + '</pre></div>' : '') + '</div>' +
      '<div class="cx-chips"><span class="cx-chip q">Where it happens:</span>' + kinds + '</div><div class="cx-chips"><span class="cx-chip q">Which accounts:</span>' + accts + '</div></div>';
  }
  function cxePaintActions() {
    var box = $('cxeActions'); if (!box) { return; }
    var acts = (CXE.study.actions || []).slice(0, 6);
    if (!acts.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="cx-lbl" style="margin-top:14px">What would save the most replies · press one<span class="r">ranked by the replies after the first in the conversations where it happened</span></div><div class="cx-acts2">' +
      acts.map(function (a, i) { return '<div class="cx-act2' + (CXE.cause === a.key ? ' on' : '') + '" data-cxe-cause="' + a.key + '"><div class="r">' + (i + 1) + ' · ' + a.threads + ' CONVERSATIONS · <b style="color:var(--bad)">' + a.extra_replies + '</b> EXTRA REPLIES</div><div class="t">' + esc(a.title) + '</div><div class="s">' + esc(a.fix) + '</div></div>'; }).join('') + '</div>';
  }
  function cxeExamplesList() {
    var m = CXE.cause ? cxeCause(CXE.cause) : null, k = CXE.kind ? cxeKind(CXE.kind) : null;
    var list = m ? m.examples : k ? k.examples : [];
    if (m && k) { list = list.filter(function (e) { return e.nat === k.key; }); if (!list.length) { list = k.examples.filter(function (e) { return e.causes.indexOf(m.key) >= 0; }); } }
    if (CXE.acct !== 'ALL') { list = list.filter(function (e) { return e.acct === CXE.acct; }); }
    return list;
  }
  function cxeStatusWord(st) { return st === 'open_on_us' ? ['waiting on us', 'open'] : st === 'fresh' ? ['buyer wrote today', 'open'] : st === 'waiting_on_buyer' ? ['with the buyer', ''] : st === 'closed_by_buyer' ? ['buyer closed it', 'done'] : ['ended', 'done']; }
  function cxePaintExamples() {
    var box = $('cxeExamples'); if (!box) { return; }
    var list = cxeExamplesList(), m = CXE.cause ? cxeCause(CXE.cause) : null, k = CXE.kind ? cxeKind(CXE.kind) : null;
    if (!m && !k) { box.innerHTML = '<div class="cx-hint">Press a kind or a reason above: the conversations behind it open here, each one readable, and openable on the page when it is still in the window.</div>'; return; }
    if (!list.length) { box.innerHTML = '<div class="cx-hint">No example conversations kept for this combination' + (CXE.acct !== 'ALL' ? ' on ' + esc(cxName(CXE.acct)) : '') + '.</div>'; return; }
    var h = '<div class="cx-lbl" style="margin-top:14px">The conversations · press one to read it<span class="r">' + list.length + ' kept · longest first</span></div>';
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
    CX.acct = c.account; CX.nature = 'ALL'; CX.status = 'all'; CX.day = null; cxReset(); CX.open = [key];
    cxRepaint(); var el = cxCardEl(key); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } else { cxScrollQueue(); }
  }

  VIEWS.csShadow = {
    label: 'eBay Customer Service',
    order: 11.5,
    roles: CX_ROLES,
    icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
    render: function () {
      return '<div id="cxRoot"><div class="hgroup enter d1"><h1>eBay <span class="goldtext">Customer Service</span></h1>' +
        '<span class="sub">Every buyer enquiry on every account, read through eBay’s API · how I would answer, beside the team’s reply · approve & send, edit, keep as policy, set aside</span>' +
        '<span class="cx-effbtn" id="cxEffortBtn" data-cx-effort="1"><i>▮▮▮</i> How many replies each issue costs us</span><button class="minibtn" id="cxRefresh">Refresh</button></div>' +
        '<div class="cx-top" id="cxTop"></div>' +
        '<div class="card enter d2"><div class="bd">' +
        '<div class="cx-kpis" id="cxTiles"></div>' +
        '<div class="cx-lbl" style="margin-top:0">Kinds of enquiry · press a kind, then an account’s number: its cases open below<span class="r">red = waiting for a reply · All = every account</span></div><div class="cx-issues" id="cxIssues"></div>' +
        '<div class="cx-lbl">Account<span class="r">red number = enquiries nobody has answered</span></div><div class="cx-accts" id="cxAccts"></div>' +
        '<div class="cx-lbl">Window</div><div class="cx-row" id="cxWin"></div>' +
        '</div></div>' +
        '<div class="card" id="cxEffortCard" style="display:none;margin-top:14px"><div class="bd" id="cxEffort"></div></div>' +
        '<div id="cxQueue"></div>' +
        '<div class="card enter d3" style="margin-top:14px"><div class="bd"><div id="cxCharts"></div></div></div>' +
        '<div class="card enter d3" style="margin-top:16px"><div class="bd" id="cxUnd"></div></div></div>';
    },
    init: function () {
      CX.open = []; CX.skipped = {}; CX.det = {}; CX.more = false; CX.day = null; CX.drill = false;
      CXE.open = false; CXE.ex = null;
      var rf = $('cxRefresh'); if (rf) { rf.onclick = function () { CX.det = {}; cxLoad(!!CX.acct).then(function () { if (CX.acct) { cxPaintQueue(); } }); }; }
      var root = $('cxRoot');
      if (!root) { return; }
      root.onclick = function (ev) {
        var te = ev.target.closest('[data-cx-effort],[data-cxe-acct],[data-cxe-kind],[data-cxe-cause],[data-cxe-ex],[data-cxe-live]');
        if (te) {
          ev.stopPropagation();
          if (te.hasAttribute('data-cx-effort')) { cxeOpen(); }
          else if (te.hasAttribute('data-cxe-live')) { cxeOpenLive(te.getAttribute('data-cxe-live')); }
          else if (te.hasAttribute('data-cxe-ex')) { var ex = te.getAttribute('data-cxe-ex'); CXE.ex = CXE.ex === ex ? null : ex; cxePaintExamples(); }
          else if (te.hasAttribute('data-cxe-acct')) { var ea = te.getAttribute('data-cxe-acct'); CXE.acct = CXE.acct === ea && ea !== 'ALL' ? 'ALL' : ea; CXE.ex = null; cxePaint(); }
          else if (te.hasAttribute('data-cxe-kind')) { var ek = te.getAttribute('data-cxe-kind'); CXE.kind = CXE.kind === ek ? null : ek; CXE.ex = null; cxePaint(); }
          else if (te.hasAttribute('data-cxe-cause')) { var ec = te.getAttribute('data-cxe-cause'); CXE.cause = CXE.cause === ec ? null : ec; CXE.ex = null; cxePaint(); var cc = $('cxeCauseCard'); if (cc && cc.firstChild) { cc.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
          return;
        }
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
      if (!CX.resized) { CX.resized = true; window.addEventListener('resize', function () { var ec = window.echarts; if (!ec) { return; } ['cxChDay', 'cxChKind', 'cxChTeam', 'cxeChKinds', 'cxeChCauses', 'cxeChAccts'].forEach(function (id) { var el = $(id); var i = el && ec.getInstanceByDom(el); if (i) { i.resize(); } }); }); }
      cxLoad(false);
    }
  };
})();

/* view-zz-trafficOne.js — Accounts traffic page (owner, 2 Jan 2027: "keep the old traffic page, title it Old traffic page and move it down beside the
 * old Advertising overview; build the new one, title it Accounts traffic page, and keep it at the top"). The old page (view-traffic.js) is untouched.
 * Order: his red and green day graph on top, then what sold and why it changed, accounts, listings that need work, how much rests on a few listings,
 * the hours, the weeks, every listing.
 * Figures: trafficOne. part days = every account-day since July, added up here, so a period or an account box needs no new reading; part items = the
 * listings of eBay's own 7 and 30 day report; part hours = yesterday or today by the hour with the 30-day average. Choices: trafficOneDecide, which
 * changes nothing on eBay. Four roles open this page, so it carries no profit, no cost and no ad money.
 * Two mistakes of the old page are not repeated: a month back never counts one day twice, and "7 days" adds seven finished days.
 * No red outside his graph: gold = it went down or needs a decision. All its classes start with tf-, so nothing here touches another page. */
(function () {
  'use strict';
  VIEW_CSS.push(
    '.tf{--card:#0d1119;--in:#151b26;--ln:rgba(255,255,255,.11);--t:#fff;--t2:#b3bcc8;--t3:#8f9aa8;--gold:#ffd27a;--gold2:#f2b035;--onG:#241a06;--s:#3987e5;--a:#c98500;--f:#9085e9;--k:#199e70;--ok:#4fd3a0;--on:#0b0f19;--mute:#2b3443;--grid:rgba(255,255,255,.09);--sp:#e0563f;--or:#2fb170;container-type:inline-size;color:var(--t);font-size:15px;line-height:1.5;font-variant-numeric:tabular-nums;color-scheme:dark}[data-theme="ivory"] .tf{--card:#fff;--in:#f7f4ea;--ln:rgba(26,33,48,.15);--t:#1a2130;--t2:#4c5568;--t3:#667085;--gold:#8a5d08;--gold2:#c08a24;--onG:#241a06;--s:#1f6fc0;--a:#b9821f;--f:#7a6bd0;--k:#188a5c;--ok:#12714a;--on:#fff;--mute:#dcd8cb;--grid:rgba(26,33,48,.1);--sp:#cf4630;--or:#1f8f58;color-scheme:light}.tf *{box-sizing:border-box;min-width:0}.tf h2{font-size:20px;line-height:1.25;margin:0;display:flex;gap:10px;align-items:flex-start}.tf h3{font-size:15px;margin:0 0 8px}.tf p{margin:0}' +
    '.tf h2 i{flex:none;font:700 13px/24px sans-serif;font-family:inherit;font-style:normal;width:24px;height:24px;border-radius:12px;text-align:center;border:1px solid var(--gold2);color:var(--gold);display:inline-block}.tf .tf-ctl{display:flex;gap:10px 22px;flex-wrap:wrap;margin-bottom:10px}.tf .tf-bx{display:flex;gap:7px;flex-wrap:wrap}.tf .tf-bx button,.tf .tf-act button,.tf .tf-more{font:600 14px/1.2 sans-serif;font-family:inherit;font-family:inherit;color:var(--t2);background:var(--card);border:1px solid var(--ln);border-radius:9px;padding:0 14px;min-height:44px;cursor:pointer}.tf .tf-bx button:hover,.tf .tf-act button:hover,.tf .tf-more:hover{border-color:var(--gold2);color:var(--t)}.tf .tf-bx button[aria-pressed=true]{background:var(--gold2);color:var(--onG);border-color:transparent}.tf :focus-visible{outline:2px solid var(--gold2);outline-offset:2px}.tf .tf-st{color:var(--t3);font-size:14px;margin-bottom:18px}' +
    '.tf .tf-card{background:var(--card);border:1px solid var(--ln);border-radius:14px;padding:20px;margin-bottom:20px}.tf .tf-sub{color:var(--t2);font-size:14px;margin:5px 0 14px}.tf .tf-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);padding:0}.tf .tf-hero>div{padding:24px}.tf .tf-hero>div+div{border-left:1px solid var(--ln)}.tf .tf-big{font-size:clamp(50px,7vw,82px);font-weight:700;line-height:1;letter-spacing:-.03em;margin:14px 0 8px}.tf .tf-ch{font-size:18px;font-weight:600}.tf .tf-up{color:var(--ok)}.tf .tf-dn{color:var(--gold)}.tf .tf-later{margin-top:18px;border-top:1px solid var(--ln);padding-top:14px;display:flex;gap:10px;align-items:flex-start;color:var(--t2)}.tf .tf-later b{color:var(--t)}.tf .tf-kp{display:grid;grid-template-columns:1fr 1fr;gap:14px 20px;margin-top:20px;border-top:1px solid var(--ln);padding-top:16px}.tf .tf-kp b{font-size:24px;line-height:1.2;display:block}' +
    '.tf .tf-kp span{color:var(--t2);font-size:14px}.tf .tf-kp small{display:block;font-size:14px}.tf .tf-stk{display:flex;gap:2px;height:38px}.tf .tf-stk i{display:block;height:100%;font:600 13px/38px sans-serif;font-family:inherit;color:var(--on);text-align:center;overflow:hidden;white-space:nowrap}.tf .tf-stk i:first-child{border-radius:7px 0 0 7px}.tf .tf-stk i:last-child{border-radius:0 7px 7px 0}.tf .tf-lg{display:flex;gap:6px 20px;flex-wrap:wrap;margin-top:12px;font-size:14px;color:var(--t2)}.tf .tf-lg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:7px}.tf .tf-lg b{color:var(--t)}.tf .tf-fi{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.tf .tf-fi input{font:16px sans-serif;font-family:inherit;font-family:inherit;color:var(--t);background:var(--in);border:1px solid var(--ln);border-radius:9px;min-height:44px;padding:0 14px;flex:1 1 200px;max-width:320px}' +
    '.tf .tf-fi input::placeholder{color:var(--t3)}.tf .tf-work{display:grid;grid-template-columns:minmax(0,400px) minmax(0,1fr);gap:20px}.tf .tf-list{display:flex;flex-direction:column;gap:7px;max-height:760px;overflow:auto;padding-right:4px;scrollbar-width:thin}.tf .tf-it{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:12px;align-items:center;text-align:left;font:inherit;color:inherit;background:var(--in);border:1px solid transparent;border-radius:10px;padding:8px 12px 8px 8px;cursor:pointer;flex:none}.tf .tf-it:hover{border-color:var(--ln)}.tf .tf-it[aria-pressed=true]{border-color:var(--gold2)}.tf .tf-ph{width:52px;height:52px;border-radius:8px;background:#fff;display:block;flex:none}.tf .tf-ph.tf-no{background:var(--mute)}.tf .tf-it .tf-n{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-weight:600;font-size:14px;line-height:1.3}.tf .tf-it small{color:var(--t3);font-size:13px}' +
    '.tf .tf-it .tf-v{text-align:right;font-weight:700;font-size:18px;line-height:1.15}.tf .tf-it .tf-v small{display:block;font-weight:400}.tf .tf-hd{display:flex;gap:14px}.tf .tf-hd .tf-ph{width:72px;height:72px}.tf .tf-hd h3{font-size:19px;line-height:1.3;margin:0 0 3px}.tf .tf-hd a{color:var(--gold)}.tf .tf-box{background:var(--in);border:1px solid var(--ln);border-radius:12px;padding:16px;margin-top:16px}.tf .tf-box>b{display:block;font-size:18px;line-height:1.35}.tf .tf-box p{color:var(--t2);margin-top:5px}.tf .tf-act{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}.tf .tf-act button[data-rec="1"]{border-color:var(--gold2);color:var(--gold)}.tf .tf-act button[aria-pressed=true]{background:var(--gold2);color:var(--onG);border-color:transparent}.tf .tf-note{color:var(--t3);font-size:13px;margin-top:8px}.tf .tf-duo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px;margin-top:20px}' +
    '.tf .tf-ln{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 12px;font-size:15px;color:var(--t2)}.tf .tf-ln b{color:var(--t);text-align:right}.tf .tf-ln .tf-e{border-top:1px solid var(--ln);padding-top:6px;margin-top:4px;color:var(--t);font-weight:600}.tf svg{display:block;width:100%;overflow:visible}.tf svg text{fill:var(--t3);font:13px sans-serif;font-family:inherit}.tf svg .tf-k{fill:var(--t);font-weight:600}.tf table{border-collapse:collapse;width:100%;font-size:15px}.tf th{font-weight:600;color:var(--t3);text-align:right;font-size:13px;padding:6px 12px 8px 0;vertical-align:bottom}.tf td{border-top:1px solid var(--ln);padding:11px 12px 11px 0;text-align:right;white-space:nowrap}.tf th:first-child,.tf td:first-child{text-align:left}.tf td:last-child,.tf th:last-child{padding-right:0}.tf tr.tf-tt td{font-weight:700}.tf td .tf-stk{height:14px;min-width:140px}.tf td button{font:600 15px sans-serif;font-family:inherit;font-family:inherit;color:var(--t);background:none;border:0;padding:8px 0;cursor:pointer;text-decoration:underline;text-decoration-color:var(--ln);text-underline-offset:4px}' +
    '.tf td button:hover{text-decoration-color:var(--gold2)}.tf td small{display:block;color:var(--t3);font-size:13px}.tf details{margin-top:10px;color:var(--t2);font-size:14px}.tf summary{cursor:pointer;color:var(--t3);min-height:32px;padding-top:6px}.tf #tf_tip{position:fixed;left:0;top:0;pointer-events:none;background:var(--tip);border:1px solid var(--gold2);color:var(--t);border-radius:8px;padding:8px 11px;font-size:13px;line-height:1.45;max-width:260px;opacity:0;z-index:9}.tf [hidden]{display:none!important}@container (max-width:900px){.tf .tf-hero,.tf .tf-work{grid-template-columns:minmax(0,1fr)}.tf .tf-hero>div+div{border-left:0;border-top:1px solid var(--ln)}.tf .tf-list{max-height:420px}}@container (max-width:620px){.tf .tf-card{padding:15px}.tf .tf-hero{padding:0}.tf .tf-hero>div{padding:17px 15px}.tf .tf-duo{grid-template-columns:minmax(0,1fr)}}.tf .tf-card>h2+.tf-sub{max-width:80ch}' +
    '.tf .tf-dr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 16px;border-top:1px solid var(--ln);padding:13px 0}.tf .tf-dr:first-child{border:0}.tf .tf-dr b{font-size:17px}.tf .tf-dr p{color:var(--t2);font-size:14px;grid-column:1}.tf .tf-dr .tf-v{grid-column:2;grid-row:1/3;text-align:right;font-weight:700;font-size:20px;align-self:center}.tf .tf-dr .tf-v small{display:block;font-weight:400;font-size:13px;color:var(--t3)}.tf .tf-stk.tf-bg{height:46px}.tf .tf-stk.tf-bg i{line-height:46px;font-size:14px}.tf .tf-stk i[data-c]{cursor:pointer}.tf .tf-stk i[data-c]:hover{filter:brightness(1.12)}.tf .tf-cl{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:14px 0 20px}.tf .tf-cl button{font:14px/1.35 sans-serif;font-family:inherit;font-family:inherit;text-align:left;color:var(--t2);background:var(--in);border:1px solid transparent;border-top:3px solid;border-radius:8px;padding:11px 13px;cursor:pointer}' +
    '.tf .tf-cl button:hover{border-right-color:var(--ln);border-left-color:var(--ln);border-bottom-color:var(--ln)}.tf .tf-cl b{display:block;font-size:23px;line-height:1.2;color:var(--t)}.tf .tf-sc{overflow-x:auto;scrollbar-width:thin}.tf .tf-sc table{min-width:860px}.tf .tf-sc th:first-child,.tf .tf-sc td:first-child{position:sticky;left:0;background:var(--card);z-index:1;padding-right:14px}.tf tr.tf-sel td{background:var(--in)}.tf tr.tf-sel td:first-child{background:var(--in)}.tf .tf-sc tr.tf-sel td:first-child{box-shadow:inset 3px 0 0 var(--gold2);padding-left:12px}.tf .tf-own{display:flex;gap:7px;flex-wrap:wrap;align-items:center;color:var(--t2);font-size:14px}.tf .tf-own input{font:14px sans-serif;font-family:inherit;font-family:inherit;color:var(--t);background:var(--in);border:1px solid var(--ln);border-radius:9px;min-height:44px;padding:0 10px;color-scheme:inherit}.tf .tf-own button{font:600 14px sans-serif;font-family:inherit;font-family:inherit;color:var(--t2);background:var(--card);border:1px solid var(--ln);border-radius:9px;min-height:44px;padding:0 14px;cursor:pointer}' +
    '.tf .tf-keep{border-color:var(--gold2)}.tf .tf-warn{background:var(--in);border-left:3px solid var(--gold2);border-radius:0 9px 9px 0;padding:10px 14px;color:var(--t2);font-size:14px;margin:10px 0}.tf .tf-warn b{color:var(--t)}.tf .tf-stkb{display:grid;gap:12px;margin:0 0 12px}@container (max-width:900px){.tf .tf-cl{grid-template-columns:1fr 1fr}}@container (max-width:620px){.tf .tf-stk.tf-bg i{font-size:12px}.tf .tf-big{font-size:54px}}.tf .tf-hl text{paint-order:stroke;stroke:var(--card);stroke-width:3px;stroke-linejoin:round}.tf .tf-st a{color:var(--gold)}.tf #tf_wf{margin-top:12px}.tf .tf-it small b{color:var(--t2);font-weight:600}.tf .tf-five{grid-template-columns:repeat(5,minmax(0,1fr))}.tf .tf-five button{min-height:86px}.tf .tf-five button[aria-pressed=true]{outline:2px solid var(--gold2);outline-offset:1px}.tf .tf-pr{display:flex;gap:12px;min-width:100%}.tf .tf-pr>div{flex:1 0 auto;width:var(--w,118px);border-radius:8px;padding:0 2px}' +
    '.tf .tf-pr .tf-b{display:flex;align-items:flex-end;gap:3px;height:150px;border-bottom:1px solid var(--t3)}.tf .tf-pr .tf-b i{flex:1;border-radius:4px 4px 0 0;min-height:2px}.tf .tf-pr .tf-b i:first-child{background:var(--sp)}.tf .tf-pr .tf-b i+i{background:var(--or)}.tf .tf-pr b.tf-d{display:block;text-align:center;font-size:14px;margin:6px 0 4px;white-space:nowrap}.tf .tf-pr dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:1px 6px;font-size:13px;color:var(--t2);border-top:1px solid var(--ln);padding-top:5px}.tf .tf-pr dd{margin:0;text-align:right;color:var(--t);font-weight:600;white-space:nowrap}.tf .tf-ac td,.tf .tf-ac th{text-align:right!important;width:auto!important}.tf .tf-ac td:first-child,.tf .tf-ac th:first-child{text-align:left!important}.tf .tf-ac td.tf-hi{background:color-mix(in srgb,var(--gold2) 20%,transparent);border-radius:6px}.tf .tf-ac td,.tf .tf-ac th{padding-left:10px}' +
    '.tf .tf-sm{font-size:13px;font-weight:400}.tf .tf-up{color:var(--ok)}.tf .tf-dn{color:var(--gold)}.tf .tf-ul{margin:6px 0;padding-left:20px;line-height:1.55;max-width:90ch}.tf .tf-ul b{color:var(--t)}.tf .tf-tops{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 20px;margin-top:16px}.tf .tf-tp{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:12px;align-items:center;border-top:1px solid var(--ln);padding:8px 0}.tf .tf-tp .tf-n{font-weight:600;font-size:14px;line-height:1.3}.tf .tf-tp small{color:var(--t3);font-size:13px}.tf .tf-tp .tf-v{text-align:right;font-weight:700;font-size:18px;line-height:1.15}.tf .tf-tp .tf-v small{display:block;font-weight:400}.tf .tf-tp .tf-lo{color:var(--gold);font-weight:600}.tf .tf-hh{display:grid;grid-template-columns:repeat(24,minmax(32px,1fr));gap:4px;align-items:end;min-width:860px}.tf .tf-hh div{text-align:center;font-size:13px;color:var(--t3)}' +
    '.tf .tf-hh .tf-c{display:flex;flex-direction:column;justify-content:flex-end;height:176px}.tf .tf-hh .tf-c b{color:var(--t);font-size:13px;margin-bottom:3px}.tf .tf-hh .tf-c i{display:block;border-radius:4px 4px 0 0;min-height:2px;background:var(--gold2)}.tf .tf-hh .tf-c i.tf-nt{background:var(--mute)}.tf .tf-hh .tf-c i.tf-no{background:repeating-linear-gradient(135deg,var(--mute) 0 4px,transparent 4px 8px);height:20px}.tf .tf-cb{display:grid;gap:9px;margin-top:4px}.tf .tf-cb p{font-size:14px;color:var(--t2);margin-bottom:-4px}.tf .tf-cb div{display:grid;grid-template-columns:104px minmax(0,1fr) 62px;gap:10px;align-items:center;font-size:14px;color:var(--t2)}.tf .tf-cb i{display:block;height:14px;border-radius:0 4px 4px 0;min-width:2px}.tf .tf-cb b{color:var(--t);text-align:right}.tf .tf-tl{display:flex;gap:10px;align-items:center}.tf .tf-tl .tf-ph{width:44px;height:44px}.tf .tf-tl a{color:var(--t);font-weight:600;font-size:14px;line-height:1.3;text-decoration:none;white-space:normal;display:block;width:270px}' +
    '.tf .tf-tl a:hover{text-decoration:underline}.tf .tf-tl small{color:var(--t3);font-size:13px}.tf .tf-lt td,.tf .tf-lt th{text-align:right!important;width:auto!important}.tf .tf-lt td:first-child,.tf .tf-lt th:first-child{text-align:left!important}.tf .tf-more{margin-top:14px}.tf .tf-own button[aria-pressed=true]{background:var(--gold2);color:var(--onG);border-color:transparent}.tf #tf_td:empty,.tf #tf_chg:empty{display:none}@container (max-width:900px){.tf .tf-five{grid-template-columns:repeat(2,minmax(0,1fr))}}@container (max-width:620px){.tf .tf-tops{grid-template-columns:minmax(0,1fr)}.tf .tf-cb div{grid-template-columns:84px minmax(0,1fr) 54px}.tf .tf-kp b{font-size:21px}.tf .tf-tl a{width:170px}.tf .tf-sc td:first-child{max-width:240px}}@container (max-width:620px){.tf .tf-stk .tf-nm{display:none}.tf #tf_wf text{font-size:21px}.tf .tf-five button:last-child{grid-column:1/-1}.tf .tf-pr>div{--w:146px!important}}' +
    '.tf .tf-kp small .tf-up{color:var(--ok)}.tf .tf-kp small .tf-dn{color:var(--gold)}.tf a{color:var(--gold)}.tf .tf-t2{color:var(--t2)}.tf .tf-btn{font:600 14px/1.2 sans-serif;font-family:inherit;color:var(--t2);background:var(--card);border:1px solid var(--ln);border-radius:9px;padding:0 14px;min-height:44px;cursor:pointer}.tf .tf-ph{object-fit:cover}.tf .tf-pr .tf-part .tf-b i{opacity:.45;outline:1px dashed var(--t2);outline-offset:-1px}.tf .tf-stkb{margin-top:20px}.tf .tf-act button:disabled,.tf .tf-cl button:disabled{opacity:.5;cursor:default}.tf .tf-big{font-size:clamp(46px,7cqw,82px)}.tf td{color:var(--t)}.tf td.tf-dn{color:var(--gold)}.tf .tf-tl small a{display:inline;width:auto;font-size:13px;color:var(--gold);font-weight:400;text-decoration:underline}.tf summary{list-style-position:inside}#tfTip{position:fixed;left:0;top:0;pointer-events:none;background:#05070c;border:1px solid #f2b035;color:#fff;border-radius:8px;padding:8px 11px;font-size:13px;line-height:1.45;max-width:260px;opacity:0;z-index:9999}'
  );

  const $ = i => document.getElementById('tf_' + i), put = (i, h) => { const e = $(i); if (e) { e.innerHTML = h; } }, txt = (i, t) => { const e = $(i); if (e) { e.textContent = t; } };
  const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], DAY = 864e5;
  const ORDER = ['AZHAR ABRT', 'Amna Baji', 'Azhar Bhai', 'HAFIZA BHAJI', 'Saif Bhai', 'Sir Hasib', 'Yaseen Bhai', 'Rabia Masood'];
  const an = a => String(a || '').replace(/\b[A-Z]{2,}\b/g, w => w === 'ABRT' ? w : w[0] + w.slice(1).toLowerCase());
  const S = { p: 'd7', a: '', c: 'b', cf: '', ct: '', f: 0, t: 0, g: 's', q: '', sel: '', w: 'w', o: 'seen', q2: '', n: 25, hp: 'a', hv: 2, busy: '', msg: '', bad: '', ierr: '', herr: '' };
  let D = null, R = null, H = {};   /* the days, the listings, the hours; kept while the portal is open */

  /* ---- days are numbered from a Monday; LAST is yesterday and TOD is today ---- */
  const T = s => Date.parse(s + 'T12:00:00Z'), iso = i => new Date(D.t0 + i * DAY).toISOString().slice(0, 10), ix = s => Math.round((T(s) - D.t0) / DAY), at = i => new Date(D.t0 + i * DAY);
  const dm = i => at(i).getUTCDate() + ' ' + MO[at(i).getUTCMonth()], dw = i => DW[at(i).getUTCDay()] + ' ' + dm(i), ds = s => +s.slice(8, 10) + ' ' + MO[+s.slice(5, 7) - 1];
  const back = i => { const d = at(i), y = d.getUTCFullYear(), m = d.getUTCMonth(), l = new Date(Date.UTC(y, m, 0)).getUTCDate(); return Math.round((Date.UTC(y, m - 1, Math.min(d.getUTCDate(), l), 12) - D.t0) / DAY); };
  const span = (f, t) => f === t ? dw(f) : dm(f) + ' to ' + dm(t);
  const n0 = v => Math.round(v).toLocaleString('en-GB'), k = v => v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e4 ? (v / 1e3).toFixed(1) + 'k' : n0(v), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), rt = (a, b) => b ? a / b : 0;
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const ch = (a, b) => { if (!(b > 0)) { return '<span class="tf-sm">nothing before</span>'; } const p = (a - b) / b * 100, q = Math.abs(p); return `<span class="${p >= 0 ? 'tf-up' : 'tf-dn'}">${p >= 0 ? '▲' : '▼'} ${q >= 100 ? Math.round(q) : q.toFixed(q < 10 ? 1 : 0)}%</span>`; };
  const sg = v => (Math.round(v) >= 0 ? '+' : '−') + n0(Math.abs(Math.round(v)));
  const hh = h => String(h).padStart(2, '0');

  /* the answer of part days, laid out as one row an account */
  function lay(d) {
    const ds0 = d.days.map(r => r[1]).sort(), m = new Date(ds0[0] + 'T12:00:00Z'), t0 = m.getTime() - ((m.getUTCDay() + 6) % 7) * DAY, i = s => Math.round((T(s) - t0) / DAY), have = [...new Set(d.days.map(r => r[0]))];
    const A = ORDER.filter(a => have.indexOf(a) >= 0).concat(have.filter(a => ORDER.indexOf(a) < 0).sort()), M = {}, C = {}; A.forEach(a => { M[a] = []; C[a] = []; });
    d.days.forEach(r => { M[r[0]][i(r[1])] = [r[2], r[3], r[4]]; });
    let cf = 1e9; (d.clicks || []).forEach(r => { if (C[r[0]]) { C[r[0]][i(r[1])] = r[2]; cf = Math.min(cf, i(r[1])); } });
    return { A, M, C, cf, t0, first: i(ds0[0]), LAST: i(d.yday), TOD: i(d.today), was: d.was || {}, read: d.read, hour: d.hour, today: d.today, yday: d.yday, got: Date.now() };
  }
  const fin = (o, n) => ({ i: o[0], v: o[1], s: o[2], n, ctr: rt(o[1], o[0]), cvr: rt(o[2], o[1]) });
  function sum(a, f, t) {
    const o = [0, 0, 0], L = a ? [a] : D.A; let n = 0;
    for (let i = Math.max(0, f); i <= t; i++) { let any = 0; for (const q of L) { const x = D.M[q] && D.M[q][i]; if (x) { o[0] += x[0]; o[1] += x[1]; o[2] += x[2]; any = 1; } } n += any; } return fin(o, n);
  }
  const clicks = (a, f, t) => { let c = 0; for (const q of a ? [a] : D.A) { for (let i = Math.max(f, D.cf); i <= t; i++) { c += D.C[q][i] || 0; } } return c; };
  const tod = () => sum('', D.TOD, D.TOD).n > 0, live = () => S.p === 'today' && tod();
  const win = () => { const n = S.t - S.f + 1, f = S.c === 'm' ? back(S.f) : S.f - n; return [S.f, S.t, f, f + n - 1, n]; };
  /* the days before. Today is set against the other day only up to the time each account was last read */
  function prev(a) { const w = win(); if (!live()) { return sum(a, w[2], w[3]); } const m = D.was[S.c] || {}, o = [0, 0, 0]; let n = 0; for (const q of a ? [a] : D.A) { if (m[q]) { m[q].forEach((v, i) => { o[i] += v; }); n = 1; } } return fin(o, n); }
  function days() {   /* the period box as two day numbers */
    if (S.p === 'own') { S.f = Math.max(D.first, ix(S.cf)); S.t = Math.min(D.LAST, ix(S.ct)); if (S.f <= S.t) { return; } S.p = 'd7'; }
    const n = S.p === 'today' ? 1 : +S.p.slice(1); S.t = live() ? D.TOD : D.LAST; S.f = S.t - n + 1;
  }
  /* how many items each of the three steps added or took away; the three always add up to the whole change */
  function split(x, y) { if (!(x.s > 0 && y.s > 0 && x.i > 0 && y.i > 0)) { return null; } const L = Math.abs(x.s - y.s) < 1e-9 ? x.s : (x.s - y.s) / Math.log(x.s / y.s); return [L * Math.log(x.i / y.i), L * Math.log(x.ctr / y.ctr), L * Math.log(x.cvr / y.cvr)]; }
  /* an account that eBay hardly shows: its last 7 days under a tenth of its best week. Gives the day it began, or -1 */
  function dark(a) {
    const v = i => { const x = D.M[a][i]; return x ? x[0] : 0; }; let pk = 0, w = 0; for (let i = 0; i <= D.LAST; i++) { w += v(i) - (i > 6 ? v(i - 7) : 0); pk = Math.max(pk, w); }
    if (pk < 12000 || w >= pk * .1) { return -1; } let i = D.LAST + 1; while (i > 0 && v(i - 1) < pk / 70) { i--; } return i;
  }
  const press = (box, a, v) => { const e = $(box); if (e) { e.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset[a] === String(v))); } };
  const small = u => String(u).replace(/s-l\d+(\.\w+)/, 's-l140$1');
  const pic = r => { const u = r.img ? safeUrl(small(r.img)) : ''; return u ? `<img class="tf-ph" alt="" loading="lazy" src="${E(u)}">` : '<span class="tf-ph tf-no"></span>'; };
  const ebay = r => `https://www.ebay.co.uk/itm/${r.id}`, hist = r => typeof canSee === 'function' && VIEWS.adtoolProduct && canSee(VIEWS.adtoolProduct) ? ` <a href="#adtoolProduct/${r.id}">History</a>` : '';
  const again = w => `<button type="button" class="tf-btn" data-again="${w}">Try again</button>`;

  /* ---- 1. his graph ---- */
  function pair(f, t, f2_, m) {
    const many = t - f + 1 > 10; let h = '';
    for (let i = f; i <= t; i++) {
      const x = sum(S.a, i, i), j = f2_ + i - f, y = sum(S.a, j, j), part = i === D.TOD, no = part || j === D.TOD, c = (a, b) => many || no ? '' : `<dt></dt><dd>${ch(a, b)}</dd>`;
      h += `<div${part ? ' class="tf-part"' : ''} data-tip="${E(dw(i) + ': seen ' + n0(x.i) + ', opened ' + n0(x.v) + ', sold ' + n0(x.s) + (part ? '. Still being counted' : ''))}"><div class="tf-b"><i style="height:${x.i / m[0] * 100}%"></i><i style="height:${x.v / m[1] * 100}%"></i></div><b class="tf-d">${part ? 'Today so far' : many ? dm(i) : dw(i)}</b><dl><dt>Seen</dt><dd>${k(x.i)}</dd>${c(x.i, y.i)}<dt>Opened</dt><dd>${k(x.v)}</dd>${c(x.v, y.v)}<dt>Sold</dt><dd>${n0(x.s)}</dd>${many ? '' : `<dt>Opened of 100</dt><dd>${f1(x.ctr * 100)}</dd><dt>Bought of 100</dt><dd>${f1(x.cvr * 100)}</dd>`}</dl></div>`;
    }
    return `<div class="tf-pr" style="--w:${many ? 92 : 132}px">${h}</div>`;
  }
  function graph() {
    const [f, t, pf] = win(), one = f === t, ff = one ? Math.max(0, t - 6) : f, gpf = S.c === 'm' ? back(ff) : one ? ff - 7 : pf, gpt = gpf + (t - ff), end = Math.min(t, D.LAST); let m = [1, 1], hi = ff, lo = ff;
    for (const [a, b] of [[ff, t], [Math.max(0, gpf), gpt]]) { for (let i = a; i <= b; i++) { const x = sum(S.a, i, i); m = [Math.max(m[0], x.i), Math.max(m[1], x.v)]; } }
    for (let i = ff; i <= end; i++) { const x = sum(S.a, i, i).i; if (x > sum(S.a, hi, hi).i) { hi = i; } if (x < sum(S.a, lo, lo).i) { lo = i; } }
    txt('g1', hi === lo ? 'Every day looked the same' : `${dw(hi)} was the busiest day, ${dw(lo)} the quietest`);
    txt('g2', (one ? 'The last 7 days, so one day can be judged. ' : '') + `The small percentages compare each day with ${S.c === 'm' ? 'the same date last month' : one ? 'the same weekday a week before' : 'the matching day of the period before'}.`);
    put('g3', pair(ff, t, gpf, m)); const old = gpt >= D.first; $('gd').hidden = !old; if (old) { const a = Math.max(D.first, gpf); txt('g4', 'Open the same graph for ' + span(a, gpt)); put('g5', pair(a, gpt, ff + a - gpf, m)); }
  }

  /* ---- 2 and 3. what sold, and why it changed ---- */
  const names = () => live() ? ['yesterday up to the same time', ds(iso(back(D.TOD))) + ' up to the same time'][S.c === 'm' ? 1 : 0] : span(Math.max(0, win()[2]), Math.max(0, win()[3]));
  const clock = () => { const ms = Date.parse(String(D.read).replace(' ', 'T') + 'Z'); return isNaN(ms) ? '' : new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }); };
  function hero() {
    const [f, t, pf, , n] = win(), x = sum(S.a, f, t), y = prev(S.a), w = S.a ? an(S.a) + ', i' : 'I', p = x.s - y.s, L = live();
    txt('h1t', w + 'tems sold, ' + (L ? 'today so far' : n === 1 ? dw(t) : span(f, t))); txt('big', n0(x.s));
    put('chg', !y.n || (!L && pf < D.first) ? 'No full figures are kept for the days before.' : Math.round(p) === 0 ? `The same as ${names()}` : `<span class="${p >= 0 ? 'tf-up' : 'tf-dn'}">${p >= 0 ? '▲' : '▼'} ${n0(Math.abs(p))} ${p >= 0 ? 'more' : 'fewer'}</span> than ${names()} (${n0(y.s)})`);
    const was = v => y.n ? `<span class="tf-sm">, was ${f2(v * 100)}</span>` : '';
    put('kp', [['Times seen on eBay', k(x.i), ch(x.i, y.i)], ['Times opened', n0(x.v), ch(x.v, y.v)], ['Opened, of every 100 times seen', f2(x.ctr * 100), ch(x.ctr, y.ctr) + was(y.ctr)], ['Bought, of every 100 times opened', f2(x.cvr * 100), ch(x.cvr, y.cvr) + was(y.cvr)]].map(r => `<div><span>${r[0]}</span><b>${r[1]}</b><small>${r[2]}</small></div>`).join(''));
    const z = sum(S.a, D.TOD, D.TOD);
    put('tod', L ? `<span><b>Last read at ${clock()}.</b> eBay lets the portal read each account about every two and a half hours, so today always runs a little behind.</span>` : z.n ? `<span><b>Today so far: ${n0(z.s)} sold,</b> ${n0(z.v)} opened, ${k(z.i)} seen, last read at ${clock()}. Today is left out of the totals.</span>` : '<span><b>Today: nothing counted yet.</b> eBay starts a new day at 08:00, so today is left out of every total.</span>');
    const q = split(x, y), B = [['Times seen on eBay', k(x.i), k(y.i)], ['Opened, of every 100 times seen', f2(x.ctr * 100), f2(y.ctr * 100)], ['Bought, of every 100 times opened', f2(x.cvr * 100), f2(y.cvr * 100)]];
    if (!q) { txt('wt', 'Why it changed'); put('why', '<p class="tf-sub">There were no sales in one of the two periods, so the change cannot be split.</p>'); put('wf', ''); return; }
    const b = q.map((v, i) => [Math.abs(v), i]).sort((a, c) => c[0] - a[0])[0][1];
    txt('wt', [['Your listings were seen less', 'Your listings were seen more'], ['Fewer people who saw a listing opened it', 'More people who saw a listing opened it'], ['Fewer visitors bought', 'More visitors bought']][b][q[b] >= 0 ? 1 : 0]);
    put('why', B.map((r, i) => `<div class="tf-dr"><b>${r[0]}: ${r[1]}</b><p>It was ${r[2]}.</p><div class="tf-v ${q[i] >= 0 ? 'tf-up' : 'tf-dn'}">${sg(q[i])}<small>items</small></div></div>`).join(''));
    const W = 600, HH = 190, pts = [y.s, y.s + q[0], y.s + q[0] + q[1], x.s], mx = Math.max(...pts) * 1.02, Y = v => 24 + (1 - v / mx) * (HH - 54);
    const bar = (i, a, c, col, l) => { const u = Math.min(Y(a), Y(c)), hg = Math.max(3, Math.abs(Y(a) - Y(c))); return `<rect x="${i * 120 + 18}" y="${u}" width="84" height="${hg}" rx="4" fill="${col}"/><text class="tf-k" x="${i * 120 + 60}" y="${u - 7}" text-anchor="middle">${l}</text>`; };
    put('wf', `<svg viewBox="0 0 ${W} ${HH}" role="img" aria-label="From ${n0(y.s)} to ${n0(x.s)} items">${bar(0, 0, y.s, 'var(--mute)', n0(y.s))}${[0, 1, 2].map(i => bar(i + 1, pts[i], pts[i + 1], q[i] >= 0 ? 'var(--k)' : 'var(--gold2)', sg(q[i]))).join('')}${bar(4, 0, x.s, 'var(--s)', n0(x.s))}${[0, 1, 2, 3].map(i => `<line x1="${i * 120 + 102}" x2="${i * 120 + 138}" y1="${Y(pts[i])}" y2="${Y(pts[i])}" stroke="var(--t3)" stroke-dasharray="3 3"/>`).join('')}<line x1="0" x2="${W}" y1="${HH - 30}" y2="${HH - 30}" stroke="var(--t3)"/>${['Before', 'Seen', 'Opened', 'Bought', 'Now'].map((l, i) => `<text x="${i * 120 + 60}" y="${HH - 10}" text-anchor="middle">${l}</text>`).join('')}</svg>`);
  }

  /* ---- 4. accounts ---- */
  function accounts() {
    const [f, t] = win(), rows = D.A.map(a => { const x = sum(a, f, t), y = prev(a), q = split(x, y); let b = f; for (let d = f; d <= t; d++) { if (sum(a, d, d).s > sum(a, b, b).s) { b = d; } } return { a, x, y, q, b, d: dark(a), c: clicks(a, f, t) }; }).sort((a, b) => b.x.s - a.x.s);
    const on = rows.filter(r => r.d < 0), up = on.filter(r => r.x.s > r.y.s).length, dn = on.filter(r => r.x.s < r.y.s), dk = rows.filter(r => r.d >= 0).map(r => an(r.a));
    txt('at', (up === on.length ? `All ${on.length} active accounts sold more` : `${up} of ${on.length} active accounts sold more`) + (dk.length ? `. ${dk.join(', ')} ${dk.length > 1 ? 'are' : 'is'} hardly being shown` : ''));
    txt('as', (dn.length && up ? `Selling less: ${dn.map(r => an(r.a)).join(', ')}. ` : '') + 'Press a name to see the whole page for that account.');
    const all = { x: sum('', f, t), y: prev(''), c: clicks('', f, t), d: -1 };
    const cell = (r, i, h, v, c) => `<td data-h="${h}" class="${r.q && r.q.map(Math.abs).indexOf(Math.max(...r.q.map(Math.abs))) === i ? 'tf-hi' : ''}">${v}<small>${c}</small></td>`, ads = r => f >= D.cf && f < D.TOD && r.x.v && r.d < 0 ? Math.min(100, Math.round(r.c / r.x.v * 100)) + '%' : '–';
    const tr = (r, nm) => `<td>${nm}</td><td data-h="Sold"><b>${n0(r.x.s)}</b></td><td data-h="Before">${n0(r.y.s)}<small>${ch(r.x.s, r.y.s)}</small></td>${cell(r, 0, 'Seen', k(r.x.i), r.d >= 0 ? '' : ch(r.x.i, r.y.i))}${cell(r, 1, 'Opened', r.d >= 0 ? '–' : f1(r.x.ctr * 100), r.d >= 0 ? '' : ch(r.x.ctr, r.y.ctr))}${cell(r, 2, 'Bought', r.d >= 0 ? '–' : f1(r.x.cvr * 100), r.d >= 0 ? '' : ch(r.x.cvr, r.y.cvr))}<td data-h="Visits">${n0(r.x.v)}</td><td data-h="From ads">${ads(r)}</td><td data-h="Best day">${r.b === undefined ? '' : r.x.s ? dm(r.b) + `<small>${sum(r.a, r.b, r.b).s} sold</small>` : '–'}</td>`;
    put('acc', `<table class="tf-ac"><thead><tr><th>Account</th><th>Sold</th><th>Before</th><th>Times seen</th><th>Opened</th><th>Bought</th><th>Visits</th><th>Visits from ads</th><th>Best day</th></tr></thead><tbody>${rows.map(r => `<tr class="${S.a === r.a ? 'tf-sel' : ''}">${tr(r, `<button type="button" data-a="${E(r.a)}">${E(an(r.a))}</button>${r.d >= 0 ? `<small class="tf-dn">Hardly shown since ${dm(r.d)}</small>` : ''}`)}</tr>`).join('')}<tr class="tf-tt">${tr(all, 'All accounts')}</tr></tbody></table>`);
  }

  /* ---- 5. listings to work on. A listing r: w = its 7 days, m = its 30 days, each [seen, opened, sold] or 0 when eBay did not name it ---- */
  const G = { s: ['Stock running out', 'var(--f)'], p: ['Lost its place', 'var(--a)'], o: ['Seen, not opened', 'var(--s)'], b: ['Opened, not bought', 'var(--gold2)'], m: ['Sells when opened', 'var(--k)'] };
  const ACT = { stock: 'Put stock back', second: 'Find a second supplier', search: 'Search for it on eBay', ad: 'Raise the ad', start: 'Start a click ad', low: 'Lower the ad', pic: 'Change the main picture', price: 'Change the price', ship: 'Check price and delivery', page: 'Improve the page', leave: 'Leave it' };
  const acts = { s: ['stock', 'second', 'leave'], p: ['stock', 'search', 'ad', 'leave'], o: ['pic', 'price', 'leave'], b: ['ship', 'page', 'low', 'leave'], m: ['start', 'ad', 'leave'] };
  const OFF = { 407402727045: '27 December', 366852580432: '27 December' };   /* the hot water bottles: taken off sale on the owner's word after the fuse complaints */
  const SEASON = /christmas|xmas|\badvent\b|\bsanta\b|snowman|halloween|pumpkin/i;
  /* seen a day: before (the 23 days ahead of the last 7) and now. Outside the 7-day list only the lowest place of that list is known */
  const per = (r, u) => { const s7 = r.w ? r.w[0] : null; return { was: r.m ? Math.max(0, r.m[0] - (s7 === null ? u[2] : s7)) / 23 : 0, now: s7 === null ? null : s7 / 7, cap: u[2] / 7 }; };
  /* u = the account's usual: [opened of seen, bought of opened, the fewest times seen in its 7-day list] */
  function sort1(r, u, dk) {
    if (!r.on || dk || !u) { return ''; } if (r.w && r.w[2] >= 3 && r.stock <= r.w[2]) { return 's'; } if (!r.m) { return ''; }
    const p = per(r, u), [i, v, n] = r.m, es = v * u[1]; if (p.was >= 400 && (p.now === null ? p.cap : p.now) < p.was * .5) { return 'p'; }
    return es >= 4 && n <= es / 3 ? 'b' : i >= 9000 && v <= i * u[0] / 2 ? 'o' : n >= 6 && n / v >= 2 * u[1] && i < 9000 ? 'm' : '';
  }
  function group() {   /* needs the days and the listings */
    if (!D || !R) { return; } const e = ix(R.to); R.u = {}; R.e = e;
    D.A.forEach(a => { const x = sum(a, e - 29, e), l = R.X.filter(r => r.a === a && r.w).map(r => r.w[0]); R.u[a] = [x.ctr, x.cvr, l.length >= 190 ? Math.min(...l) : 0]; });
    R.X.forEach(r => { r.g = sort1(r, R.u[r.a], dark2(r.a)); });
  }
  const dark2 = a => !D.M[a] || dark(a) >= 0;
  const rank = { s: r => -r.w[2], p: r => { const p = per(r, R.u[r.a]); return -(p.was - (p.now || 0)) * r.m[2] / Math.max(1, r.m[0]); }, o: r => -r.m[0], b: r => -(r.m[1] * R.u[r.a][1] - r.m[2]), m: r => -r.m[2] / r.m[1] };
  function advice(r, u, month) {
    const g = r.g, x = r.m || [0, 0, 0];
    if (g === 's') { return [`${r.stock ? r.stock + ' left' : 'None left'}, and it sold ${r.w[2]} in 7 days`, 'When stock reaches nothing the listing stops selling and loses its place.', 'stock']; }
    if (g === 'p') {
      if (OFF[r.id] && !r.stock) { return [`It was taken off sale on ${OFF[r.id]}`, 'Its stock was set to nothing on purpose after the fuse complaints. It is here only because it was seen so often before.', 'leave']; }
      if (SEASON.test(r.t) && month < 8) { return ['Its season is over', 'Buyers stop searching for it once the season ends, so a fall is normal.', 'leave']; }
      if (!r.stock) { return ['It has no stock on eBay', 'That alone explains the fall. A listing without stock drops out of search.', 'stock']; }
      if (r.ad === 0) { return ['It has no click ad', 'It is in stock, so check whether a click ad would bring it back.', 'ad']; }
      return [r.ad ? 'It is in stock and has a click ad, so the cause is elsewhere' : 'It is in stock, so the cause is elsewhere', 'Search for it on eBay as a buyer would. Look at who is above it, at their price and at their delivery date.', 'search'];
    }
    if (g === 'o') { return [`Seen ${n0(x[0])} times in 30 days, opened ${n0(x[1])}`, `Buyers judge it by the picture, title and price in the results. At this account’s usual rate about ${n0(x[0] * u[0])} people would have opened it.`, 'pic']; }
    if (g === 'b') { return [`${n0(x[1])} visitors in 30 days, ${x[2] ? x[2] + (x[2] === 1 ? ' sale' : ' sales') : 'no sale'}`, `At this account’s usual rate about ${n0(x[1] * u[1])} would have bought.` + (r.ck >= 80 ? ` Ads brought ${n0(r.ck)} clicks in those days.` : ''), r.ck >= 80 ? 'low' : 'ship']; }
    return [`1 in ${n0(x[1] / x[2])} visitors buys it`, `The usual for this account is 1 in ${n0(1 / u[1])}. Few people see it, so it is worth showing more.`, r.ad ? 'ad' : 'start'];
  }
  const adv = r => advice(r, R.u[r.a], +D.today.slice(5, 7) - 1);
  const val = r => { const p = per(r, R.u[r.a]), g = r.g; return g === 's' ? [r.stock + ' left', 'sold ' + r.w[2]] : g === 'p' ? [p.now === null ? 'almost gone' : '▼ ' + Math.round((1 - p.now / p.was) * 100) + '%', 'times seen'] : g === 'o' ? [r.m[1] ? '1 in ' + n0(r.m[0] / r.m[1]) : 'nobody', 'opened it'] : g === 'b' ? [r.m[2] + ' of ' + n0(r.m[1]), 'bought'] : ['1 in ' + n0(r.m[1] / r.m[2]), 'bought']; };
  const inA = r => !S.a || r.a === S.a, chosen = r => (R.dec[r.id] || {}).choice; let cur = [];
  const waiting = () => S.ierr ? `<p class="tf-sub">The listings did not load: ${E(S.ierr)} ${again('i')}</p>` : '<p class="tf-sub">Reading the listings…</p>';
  function work() {
    if (!R) { txt('wot', 'Listings that need work'); txt('wos', ''); put('fl', ''); put('li', waiting()); put('de', ''); return; }
    const P = R.X.filter(r => r.g && inA(r)), c = {}; for (const g in G) { c[g] = P.filter(r => r.g === g).length; } const need = P.length - c.m;
    txt('wot', (need === 1 ? '1 listing needs work' : `${need || 'No'} listings need work`) + (c.m ? `, and ${c.m} deserve${c.m === 1 ? 's' : ''} more visitors` : ''));
    txt('wos', `The biggest first in each group. Press a group, then a listing. These use eBay’s 7 and 30 day figures up to ${dm(R.e)}, so the day boxes do not move them.`);
    if (!c[S.g]) { S.g = Object.keys(G).find(g => c[g]) || 's'; }
    const ex = { s: 'They sell well but are nearly out', p: 'Seen less than half as often', o: 'Picture, title or price', b: 'Price, delivery or the page', m: 'Show these to more people' };
    put('fl', Object.keys(G).map(g => `<button type="button" data-g="${g}" aria-pressed="${S.g === g}" style="border-top-color:${G[g][1]}"${c[g] ? '' : ' disabled'}><b>${c[g]}</b><span>${G[g][0]}<br><span class="tf-sm">${ex[g]}</span></span></button>`).join(''));
    const q = S.q.toLowerCase(); cur = P.filter(r => r.g === S.g && (!q || r.t.toLowerCase().includes(q) || r.id.includes(q))).sort((a, b) => rank[S.g](a) - rank[S.g](b)); if (!cur.some(r => r.id === S.sel)) { S.sel = cur[0] ? cur[0].id : ''; }
    put('li', cur.map(r => { const v = val(r), d = chosen(r); return `<button type="button" class="tf-it" data-id="${r.id}" aria-pressed="${r.id === S.sel}">${pic(r)}<span><span class="tf-n">${E(r.t || r.id)}</span><small>${E(an(r.a))}</small><br><small>${d ? 'Chosen' : 'Suggestion'}: <b>${(ACT[d || adv(r)[2]] || '').toLowerCase().replace('ebay', 'eBay')}</b></small></span><span class="tf-v tf-dn">${v[0]}<small>${v[1]}</small></span></button>`; }).join('') || '<p class="tf-sub">No listing here for this choice.</p>'); detail();
  }
  function detail() {
    const r = cur.find(x => x.id === S.sel); if (!r) { put('de', ''); return; }
    const a = adv(r), u = R.u[r.a], x = r.m || [0, 0, 0], y = r.w, p = per(r, u), d = R.dec[r.id], gone = p.cap ? 'under ' + n0(p.cap) : 'hardly';
    const cb = (t, v, w, s, l, f, now) => { const m = Math.max(v, w) || 1; return `<p>${t}</p><div>${l[0]}<i style="width:${v / m * 100}%;background:${s}"></i><b>${now || f(v)}</b></div><div>${l[1]}<i style="width:${w / m * 100}%;background:var(--mute)"></i><b>${f(w)}</b></div>`; };
    const note = S.msg ? E(S.msg) : d ? `${E(d.by || 'Somebody')} chose this on ${ds(d.at)}. It sold ${d.before} in the 7 days before${d.after === null ? '. The days after are not in yet.' : ` and ${d.after} in the ${d.days === 1 ? 'day' : d.days + ' days'} after.`}` : 'The gold outline is the suggestion.';
    put('de', `<div class="tf-hd">${pic(r)}<div><h3>${E(r.t || r.id)}</h3><p class="tf-t2">${E(an(r.a))}${r.st ? ', live since ' + ds(r.st) + ' ' + r.st.slice(0, 4) : ''}. <a href="${ebay(r)}" target="_blank" rel="noopener noreferrer">Open on eBay</a>${hist(r)}</p></div></div><div class="tf-box"><b>${a[0]}</b><p>${a[1]}</p><div class="tf-act">${acts[r.g].map(t => `<button type="button" data-k="${t}" data-rec="${t === a[2] ? 1 : 0}" aria-pressed="${!!d && d.choice === t}"${S.busy ? ' disabled' : ''}>${ACT[t]}</button>`).join('')}</div><p class="tf-note">${note} Nothing is sent to eBay.</p></div>` +
      `<div class="tf-duo"><div class="tf-cb">${cb('Times seen a day', p.now === null ? p.cap : p.now, p.was, 'var(--sp)', ['Last 7 days', '23 before'], n0, p.now === null ? gone : '')}${cb('Opened, of every 100 times seen', rt(x[1], x[0]) * 100, u[0] * 100, 'var(--or)', ['This listing', 'Usual here'], f1)}${cb('Bought, of every 100 times opened', rt(x[2], x[1]) * 100, u[1] * 100, 'var(--s)', ['This listing', 'Usual here'], f1)}</div><div><h3>The figures</h3><div class="tf-ln">${[['Seen, 7 days', y ? n0(y[0]) : p.cap ? 'under ' + n0(p.cap * 7) : 'hardly'], ['Opened, 7 days', y ? n0(y[1]) : 'not given'], ['Sold, 7 days', y ? y[2] : 'not given'], ['Seen, 30 days', n0(x[0])], ['Opened, 30 days', n0(x[1])], ['Sold, 30 days', x[2]]].map(q => `<span>${q[0]}</span><b>${q[1]}</b>`).join('')}<span class="tf-e">Price</span><b class="tf-e">£${f2(r.price)}</b><span>Stock on eBay</span><b>${n0(r.stock)}</b><span>Click ad</span><b>${r.ad === null ? 'not read' : r.ad ? 'Yes' : 'No'}</b><span>Ad clicks, 30 days</span><b>${n0(r.ck)}</b></div></div></div>`);
  }

  /* ---- 6. how much rests on a few listings ---- */
  function few() {
    if (!R) { txt('rt', 'How much rests on a few listings'); txt('rs', ''); put('rb', waiting()); put('rl', ''); return; }
    const tot = sum(S.a, R.e - 6, R.e).s, L = R.X.filter(r => r.w && r.w[2] && inA(r)).sort((a, b) => b.w[2] - a.w[2]), s = (a, b) => L.slice(a, b).reduce((q, r) => q + r.w[2], 0);
    if (!tot || !L.length) { txt('rt', 'Nothing sold in the last 7 days of listing figures'); txt('rs', ''); put('rb', ''); put('rl', ''); return; }
    const a = s(0, 1), b = s(1, 5), c = s(5, 10), d = Math.max(0, tot - a - b - c), P = v => Math.min(100, Math.round(v / tot * 100)), ten = Math.min(10, L.length);
    txt('rt', `${ten} listing${ten > 1 ? 's bring' : ' brings'} ${P(a + b + c)}% of your sales` + (ten > 1 ? `. One alone brings ${P(a)}%` : '')); txt('rs', `${span(R.e - 6, R.e)}, ${n0(tot)} item${tot === 1 ? '' : 's'} sold. Losing one of these costs the most, so keep them in stock.`);
    const seg = [['Top listing', a, 'var(--gold2)'], ['Next 4', b, 'var(--k)'], ['Next 5', c, 'var(--s)'], ['All the others', d, 'var(--mute)']].filter(g => g[1] > 0);
    put('rb', `<div class="tf-stk tf-bg">${seg.map(g => `<i style="flex:${g[1]} 0 0;background:${g[2]}${g[2] === 'var(--mute)' ? ';color:var(--t)' : ''}" data-tip="${g[0]}: ${n0(g[1])} sold">${P(g[1]) >= 9 ? '<span class="tf-nm">' + g[0] + '&nbsp;</span>' : ''}${P(g[1]) >= 4 ? P(g[1]) + '%' : ''}</i>`).join('')}</div>`);
    put('rl', L.slice(0, 10).map(r => `<div class="tf-tp">${pic(r)}<div><div class="tf-n">${E(r.t || r.id)}</div><small>${E(an(r.a))}. <span class="${r.stock <= r.w[2] ? 'tf-lo' : ''}">${n0(r.stock)} in stock</span></small></div><div class="tf-v">${r.w[2]}<small>${P(r.w[2]) ? P(r.w[2]) + '% of sales' : 'sold'}</small></div></div>`).join(''));
  }

  /* ---- 7. hours ---- */
  const HV = [['Seen', 0], ['Opened', 1], ['Sold', 2]], hkey = () => (S.hp === 't' ? 't' : 'y') + S.a;
  const bars = (L, mx, avg) => `<div class="tf-hh">${L.map((x, h) => { const v = x[S.hv]; return `<div class="tf-c" data-tip="${hh(h)}:00 to ${hh((h + 1) % 24)}:00. Seen ${x[0] == null ? 'not recorded' : n0(x[0])}, opened ${x[1] == null ? 'not recorded' : n0(x[1])}, sold ${x[2] == null ? 'not yet' : avg ? f1(x[2]) : x[2]}">${v == null ? '<i class="tf-no"></i>' : `<b>${avg && S.hv === 2 ? f1(v) : k(v)}</b><i class="${h < 7 ? 'tf-nt' : ''}" style="height:${v / mx * 145}px"></i>`}</div>`; }).join('')}${L.map((x, h) => `<div>${hh(h)}</div>`).join('')}</div>`;
  function hours() {
    press('hp', 'h', S.hp); press('hv', 'h', S.hv); const d = H[hkey()]; $('hmd').hidden = true;
    if (!d) { txt('ht', 'Hour by hour'); txt('hs', ''); put('hc', S.herr ? `<p class="tf-sub">The hours did not load: ${E(S.herr)} ${again('h')}</p>` : '<p class="tf-sub">Reading the hours…</p>'); return; }
    const so = d.a.map(x => x[2] || 0), t = so.reduce((a, b) => a + b, 0), pk = so.indexOf(Math.max(...so)), nt = [0, 1, 2, 3, 4, 5, 6].reduce((a, h) => a + so[h], 0), avg = S.hp === 'a';
    txt('ht', t ? `Most sales come between ${hh(pk)}:00 and ${hh((pk + 1) % 24)}:00` : 'No sales in these 30 days');
    txt('hs', t ? `${Math.round(nt / t * 100)} of every 100 items sell between 00:00 and 07:00, the hours when click ads are off (grey bars). Average of 30 days, ${ds(d.from)} to ${ds(d.to)}.` : '');
    const L = avg ? d.a : d.h, hm = !avg && d.p, mx = Math.max(1e-9, ...L.map(x => x[S.hv] || 0), ...(hm ? d.p.map(x => x[S.hv] || 0) : [0]));
    put('hc', bars(L, mx, avg) + `<p class="tf-note">${avg ? 'A normal day.' : 'The hours of ' + ds(d.day) + '.'}${S.hv < 2 ? ' The portal’s own estimate.' : ''}${L.some(x => x[S.hv] == null) ? ' Hatched means not recorded yet.' : ''}</p>`);
    $('hmd').hidden = !hm; if (hm) { txt('hmt', 'Open the same hours on ' + ds(d.prev)); put('hm', bars(d.p, mx)); }
  }

  /* ---- 8. weeks ---- */
  function weeks() {
    const W = []; for (let i = 0; i <= D.LAST; i += 7) { const x = sum(S.a, i, Math.min(i + 6, D.LAST)); if (x.n && x.v) { W.push({ i, x, vd: x.v / x.n, c: x.cvr * 100 }); } }
    if (!W.length) { txt('tt', 'No visits are recorded'); txt('ts', ''); put('tr', ''); return; }
    const F = W.filter(w => w.x.n >= 3), l = F[F.length - 1] || W[W.length - 1], e = W[W.length - 1], g = (F.length ? F : W).filter(w => w.x.v > 300), U = g.length ? g : W, hi = U.reduce((a, b) => b.c > a.c ? b : a), lo = U.slice(-8).reduce((a, b) => b.c < a.c ? b : a);
    txt('tt', `The ${l === e ? 'latest' : 'last full'} week: ${f1(l.c)} of every 100 visits ended in a sale` + (lo !== l && l.c > lo.c * 1.15 ? `, up from ${f1(lo.c)} in the week of ${dm(lo.i)}` : ''));
    txt('ts', `The best week since ${dm(W[0].i)} was ${dm(hi.i)}, with ${f1(hi.c)}.` + (e.x.n < 7 ? ` The latest week has ${e.x.n} day${e.x.n > 1 ? 's' : ''} so far.` : ''));
    const n = W.length, w = Math.max(900, n * 48), s = w / n, mx = Math.max(...W.map(a => a.c)) * 1.15 || 1, mv = Math.max(...W.map(a => a.vd)), Y = v => 18 + (1 - v / mx) * 150;
    put('tr', `<svg viewBox="0 0 ${w} 320" style="min-width:${w}px" class="tf-hl" role="img" aria-label="Weeks since ${dm(W[0].i)}">${W.map((a, i) => { const h = a.vd / mv * 78, x = i * s + s / 2; return `<g data-tip="${E('Week of ' + dm(a.i) + ': ' + n0(a.vd) + ' visits a day, ' + f2(a.c) + ' of 100 bought, ' + n0(a.x.s) + ' sold')}"><rect x="${x - s / 2}" y="0" width="${s}" height="320" fill="transparent"/><rect x="${x - 13}" y="${292 - h}" width="26" height="${h}" rx="4" fill="var(--s)"/><text x="${x}" y="${286 - h}" text-anchor="middle">${a.vd >= 1000 ? (a.vd / 1000).toFixed(1) + 'k' : n0(a.vd)}</text>${i % 2 === (n - 1) % 2 ? `<text x="${x}" y="312" text-anchor="middle">${dm(a.i)}</text>` : ''}</g>`; }).join('')}<line x1="0" x2="${w}" y1="292" y2="292" stroke="var(--t3)"/><polyline points="${W.map((a, i) => (i * s + s / 2) + ',' + Y(a.c)).join(' ')}" fill="none" stroke="var(--k)" stroke-width="2.5"/>${W.map((a, i) => `<circle cx="${i * s + s / 2}" cy="${Y(a.c)}" r="4.5" fill="var(--k)"/><text class="tf-k" x="${i * s + s / 2}" y="${Y(a.c) - 10}" text-anchor="middle">${f1(a.c)}</text>`).join('')}</svg>`);
    const sc = $('tr').parentNode; sc.scrollLeft = sc.scrollWidth;
  }

  /* ---- 9. every listing ---- */
  const LO = [['seen', 'Most seen'], ['sold', 'Most sold'], ['low', 'Visited but under 1 in 100 buys'], ['fall', 'Falling fastest']];
  function table() {
    press('lw', 'w', S.w); press('lo', 'o', S.o); if (!R) { txt('ls', ''); put('lt', waiting()); $('lm').hidden = true; return; }
    const w = S.w, q = S.q2.toLowerCase(), u = r => R.u[r.a] || [0, 0, 0], fall = r => { const p = per(r, u(r)); return p.now / p.was - 1; }; let L = R.X.filter(r => r[w] && inA(r) && (!q || r.t.toLowerCase().includes(q) || r.id.includes(q)));
    if (S.o === 'low') { L = L.filter(r => r.on && r[w][1] >= 50 && r[w][2] / r[w][1] < .01).sort((a, b) => b[w][1] - a[w][1]); } else if (S.o === 'fall') { L = L.filter(r => r.on && r.w && r.m && per(r, u(r)).was >= 100).sort((a, b) => fall(a) - fall(b)); } else { L.sort((a, b) => S.o === 'sold' ? b[w][2] - a[w][2] || b[w][0] - a[w][0] : b[w][0] - a[w][0]); }
    txt('ls', `${n0(L.length)} listing${L.length === 1 ? '' : 's'} in this choice, figures up to ${dm(R.e)}. eBay names only the most seen listings of each account, so one that is hardly seen can be missing.`);
    put('lt', `<table class="tf-lt"><thead><tr><th>Listing</th><th>Seen</th><th>Opened</th><th>Sold</th><th>Opened of 100</th><th>Bought of 100</th><th>Seen a day, against the 23 days before</th></tr></thead><tbody>${L.slice(0, S.n).map(r => { const x = r[w], p = r.w && r.m && per(r, u(r)).was >= 10 ? fall(r) * 100 : null; return `<tr><td><div class="tf-tl">${pic(r)}<div><a href="${ebay(r)}" target="_blank" rel="noopener noreferrer">${E(r.t || r.id)}</a><small>${E(an(r.a))}, ${r.id}${r.on ? '' : ', ended'}${hist(r)}</small></div></div></td><td data-h="Seen">${n0(x[0])}</td><td data-h="Opened">${n0(x[1])}</td><td data-h="Sold"><b>${x[2]}</b></td><td data-h="Opened of 100">${x[0] ? f1(x[1] / x[0] * 100) : '–'}</td><td data-h="Bought of 100" class="${x[1] >= 50 && x[2] / x[1] < .01 ? 'tf-dn' : ''}">${x[1] ? f1(x[2] / x[1] * 100) : '–'}</td><td data-h="Seen a day">${p === null ? '–' : `<span class="${p >= 0 ? 'tf-up' : 'tf-dn'}">${p >= 0 ? '▲' : '▼'} ${n0(Math.abs(p))}%</span>`}</td></tr>`; }).join('')}</tbody></table>`); $('lm').hidden = L.length <= S.n;
  }

  /* ---- load and paint ---- */
  const PE = [['today', 'Today'], ['d1', 'Yesterday'], ['d3', '3 days'], ['d4', '4 days'], ['d5', '5 days'], ['d6', '6 days'], ['d7', '7 days'], ['d29', '29 days'], ['d30', '30 days'], ['d31', '31 days']];
  const on = () => !!$('body'), box = (a, L) => L.map(x => `<button type="button" data-${a}="${E(x[0])}" aria-pressed="false">${E(x[1])}</button>`).join('');
  function draw() {
    if (!D || !on()) { return; } days(); $('body').hidden = false; put('ac', box('a', [['', 'All accounts']].concat(D.A.map(a => [a, an(a)])))); press('pe', 'p', S.p); press('ac', 'a', S.a); press('cp', 'c', S.c);
    const [f, t] = win(); txt('st', (live() ? 'Today so far, against ' : span(f, t) + ', against ') + names() + '.' + (D.hour < 8 && t === D.LAST ? ' eBay counts yesterday until 08:00, so it can still rise.' : ''));
    const a = $('df'), b = $('dt'); a.min = b.min = iso(D.first); a.max = b.max = iso(D.LAST); a.value = iso(Math.min(f, D.LAST)); b.value = iso(Math.min(t, D.LAST));
    put('td', S.bad ? `<div class="tf-warn">${S.bad}</div>` : S.p === 'today' && !tod() ? '<div class="tf-warn"><b>eBay has counted nothing for today yet.</b> Its day starts at 08:00 UK. Until then the page shows the last full day.</div>' : '');
    graph(); hero(); accounts(); weeks(); work(); few(); hours(); table();
  }
  const why = e => (e && e.message) || 'the portal gave no answer';
  const X = r => ({ id: r[0], a: r[1], w: r[2], m: r[3], t: r[4], img: r[5], price: r[6], stock: r[7], st: r[8], on: r[9], ck: r[10], ad: r[11], g: '' });
  function readItems(fresh) { S.ierr = ''; return api('trafficOne', { part: 'items', fresh: fresh ? 1 : undefined }).then(d => { R = { X: d.rows.map(X), to: d.to, dec: d.dec || {}, got: Date.now() }; group(); }).catch(e => { if (!R) { S.ierr = why(e); } }).then(() => { if (on() && D) { keep(() => { work(); few(); table(); }); } }); }
  function readHours(fresh) {
    const key = hkey(), c = H[key]; S.herr = ''; hours(); if (!fresh && c && Date.now() - c.got < 300000) { return Promise.resolve(); }
    return api('trafficOne', { part: 'hours', k: S.hp === 't' ? 'today' : undefined, account: S.a, fresh: fresh ? 1 : undefined }).then(d => { d.got = Date.now(); H[key] = d; }).catch(e => { if (hkey() === key && !H[key]) { S.herr = why(e); } }).then(() => { if (on() && D && hkey() === key) { hours(); } });
  }
  function readDays(fresh) { return api('trafficOne', { part: 'days', fresh: fresh ? 1 : undefined }).then(d => { D = lay(d); if (S.a && D.A.indexOf(S.a) < 0) { S.a = ''; } group(); if (on()) { keep(draw); } }); }
  function load(fresh) { return readDays(fresh).then(() => on() ? Promise.all([readItems(fresh), readHours(fresh)]) : null).catch(e => { if (!D) { put('st', `The traffic figures did not load: ${E(why(e))} ${again('d')}`); } }); }
  function keep(fn) { const l = $('li'), y = l ? l.scrollTop : 0; fn(); const m = $('li'); if (m) { m.scrollTop = y; } }
  function choose(c) {
    const r = cur.find(x => x.id === S.sel); if (!r || S.busy) { return; } const d0 = R.dec[r.id], c1 = d0 && d0.choice === c ? '' : c; S.busy = r.id; S.msg = ''; keep(work);
    api('trafficOneDecide', { item_id: r.id, choice: c1, account: r.a }).then(d => { if (d.dec) { R.dec[r.id] = d.dec; } else { delete R.dec[r.id]; } }).catch(e => { S.msg = 'Not saved: ' + why(e) + '.'; }).then(() => { S.busy = ''; if (on()) { keep(work); } });
  }
  function click(e) {
    const b = e.target.closest ? e.target.closest('button') : null; if (!b || b.disabled || b.closest('.ph-box,.at-main')) { return; } const d = b.dataset, go = () => { S.bad = ''; S.sel = ''; S.msg = ''; S.n = 25; };
    if (d.again) { if (d.again === 'd') { put('st', 'Reading the traffic figures…'); load(1); } else if (d.again === 'i') { S.ierr = ''; work(); few(); table(); readItems(1); } else { readHours(1); } return; }
    if (!D) { return; }
    if (d.p) { S.p = d.p; S.bad = ''; draw(); }
    else if (d.a !== undefined) { const tb = b.closest('table'); S.a = tb && S.a === d.a ? '' : d.a; go(); draw(); readHours(); if (tb) { $('root').scrollIntoView({ block: 'start' }); } }
    else if (d.c) { S.c = d.c; S.bad = ''; draw(); }
    else if (b.id === 'tf_ap') { const a = $('df').value, z = $('dt').value, ok = a && z && ix(a) >= D.first && ix(z) <= D.LAST && a <= z; if (ok) { S.p = 'own'; S.cf = a; S.ct = z; S.bad = ''; draw(); } else { S.bad = `<b>Check the two dates.</b> The first must come before the second, between ${dm(D.first)} and ${dm(D.LAST)}.`; put('td', `<div class="tf-warn">${S.bad}</div>`); } }
    else if (d.g) { S.g = d.g; S.sel = ''; S.msg = ''; S.q = ''; $('find').value = ''; work(); $('li').scrollTop = 0; }
    else if (d.id) { S.sel = d.id; S.msg = ''; keep(work); if ($('root').clientWidth < 900) { $('de').scrollIntoView({ block: 'nearest' }); } }
    else if (d.k) { choose(d.k); }
    else if (d.h !== undefined) { if (b.parentNode.id === 'tf_hv') { S.hv = +d.h; hours(); } else { S.hp = d.h; readHours(); } }
    else if (d.w) { S.w = d.w; S.n = 25; table(); }
    else if (d.o) { S.o = d.o; S.n = 25; table(); }
    else if (b.id === 'tf_lm') { S.n += 25; table(); }
  }
  function tips() {
    if (document.getElementById('tfTip')) { return; } const t = document.createElement('div'); t.id = 'tfTip'; t.setAttribute('role', 'status'); document.body.appendChild(t);
    document.addEventListener('pointermove', e => { const g = e.target.closest ? e.target.closest('.tf [data-tip]') : null; if (!g) { if (t.style.opacity !== '0') { t.style.opacity = 0; } return; } t.textContent = g.dataset.tip; t.style.opacity = 1; t.style.left = Math.max(8, Math.min(e.clientX + 14, innerWidth - t.offsetWidth - 8)) + 'px'; t.style.top = Math.max(8, e.clientY - t.offsetHeight - 12) + 'px'; });
  }

  VIEWS.trafficAccounts = {
    label: 'Accounts traffic page', order: 7.5, roles: ['Management', 'Ops Head', 'Team Lead', 'Advertising Manager'], icon: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    render: function () {
      const sec = (n, t, s, b, x) => `<section class="tf-card"${x || ''}><h2><i>${n}</i><span id="tf_${t}">…</span></h2><p class="tf-sub" id="tf_${s}"></p>${b}</section>`;
      return `<div class="hgroup enter d1"><h1>Accounts <span class="goldtext">traffic page</span></h1><button class="minibtn" id="tf_re" style="margin-left:auto">Refresh</button></div><div class="tf" id="tf_root">` +
        `<div class="tf-stkb"><div class="tf-own"><div class="tf-bx" id="tf_pe">${box('p', PE)}</div><input type="date" id="tf_df" aria-label="From"><input type="date" id="tf_dt" aria-label="To"><button type="button" id="tf_ap">Apply</button></div><div class="tf-bx" id="tf_ac"></div><div class="tf-own"><span>Compare with</span><div class="tf-bx" id="tf_cp">${box('c', [['b', 'The days just before'], ['m', 'Same dates last month']])}</div></div></div>` +
        `<p class="tf-st" id="tf_st">Reading the traffic figures…</p><div id="tf_td"></div><div id="tf_body" hidden>` +
        `<section class="tf-card tf-keep"><h2><i>1</i><span id="tf_g1"></span></h2><p class="tf-sub" id="tf_g2"></p><div class="tf-sc" id="tf_g3"></div><div class="tf-lg"><span><i style="background:var(--sp)"></i>Times seen</span><span><i style="background:var(--or)"></i>Times opened</span><span>Each colour has its own scale.</span></div><details id="tf_gd"><summary id="tf_g4"></summary><div class="tf-sc" id="tf_g5"></div></details></section>` +
        `<section class="tf-card tf-hero"><div><h2><i>2</i><span id="tf_h1t"></span></h2><div class="tf-big" id="tf_big"></div><p class="tf-ch" id="tf_chg"></p><div class="tf-kp" id="tf_kp"></div><div class="tf-later" id="tf_tod"></div></div><div><h2><i>3</i><span id="tf_wt"></span></h2><p class="tf-sub">Three things decide how many items sell.</p><div id="tf_why"></div><div id="tf_wf"></div></div></section>` +
        sec(4, 'at', 'as', `<div class="tf-sc" id="tf_acc"></div><details><summary>How to read this table</summary>The gold cell is the step that moved that account’s sales the most. “Opened” is out of every 100 times seen. “Bought” is out of every 100 times opened. “Visits from ads” is ad clicks set against all visits. An account is called hardly shown when its last 7 days are under a tenth of its best week.</details>`) +
        sec(5, 'wot', 'wos', `<div class="tf-cl tf-five" id="tf_fl"></div><div class="tf-fi"><input id="tf_find" type="search" placeholder="Find a product" aria-label="Find a product in this list"></div><div class="tf-work" data-ph-after><div><div class="tf-list" id="tf_li"></div></div><div id="tf_de"></div></div><details><summary>How a listing gets into a group</summary><ul class="tf-ul"><li><b>Stock running out:</b> eBay holds no more than it sold in the last 7 days.</li><li><b>Lost its place:</b> seen less than half as often a day as in the 23 days before, and at least 400 times a day back then.</li><li><b>Seen, not opened:</b> seen 9,000 times or more in 30 days, and opened half as often as usual for its account, or less.</li><li><b>Opened, not bought:</b> enough visitors for 4 sales or more in 30 days at its account’s usual rate, but it made a third of that or less.</li><li><b>Sells when opened:</b> 6 sales or more at twice its account’s usual rate, but seen fewer than 9,000 times.</li></ul></details>`, ' id="tf_work"') +
        sec(6, 'rt', 'rs', '<div id="tf_rb"></div><div class="tf-tops" id="tf_rl"></div>') +
        sec(7, 'ht', 'hs', `<div class="tf-ctl"><div class="tf-bx" id="tf_hp">${box('h', [['t', 'Today'], ['y', 'Yesterday'], ['a', 'Normal day']])}</div><div class="tf-bx" id="tf_hv">${box('h', HV.map(x => [x[1], x[0]]))}</div></div><div class="tf-sc" id="tf_hc"></div><details id="tf_hmd" hidden><summary id="tf_hmt"></summary><div class="tf-sc" id="tf_hm"></div></details>`) +
        sec(8, 'tt', 'ts', '<div class="tf-sc"><div id="tf_tr"></div></div><div class="tf-lg"><span><i style="background:var(--k);height:3px;vertical-align:middle"></i>Items bought from every 100 visits</span><span><i style="background:var(--s)"></i>Visits a day</span></div>') +
        `<section class="tf-card"><h2><i>9</i><span>Every listing</span></h2><p class="tf-sub" id="tf_ls"></p><div class="tf-ctl"><div class="tf-bx" id="tf_lw">${box('w', [['w', '7 days'], ['m', '30 days']])}</div><div class="tf-bx" id="tf_lo">${box('o', LO)}</div></div><div class="tf-fi"><input id="tf_fl2" type="search" placeholder="Find a product" aria-label="Find a product in the table"></div><div class="tf-sc" id="tf_lt"></div><button type="button" class="tf-more" id="tf_lm" hidden>Show 25 more</button></section>` +
        '<details><summary>Where the figures come from</summary><ul class="tf-ul"><li>Seen, opened and sold by day come from eBay’s own Traffic Report. eBay’s day runs from 08:00 to 08:00 UK. It allows 100 readings a day for all accounts together, so each account is read about every two and a half hours.</li><li>“Same dates last month” puts as many days beside yours, beginning on the same date a month before.</li><li>eBay gives figures for a single listing only for 7 days or 30 days. They are read once a day at about 08:00 and end on the day before.</li><li>eBay gives no hourly traffic. Seen and opened by hour are the portal’s own estimate: it spreads the rise between two readings over the hours between them. Sold by hour uses the time on each order and is exact.</li><li>Ad clicks come from the advertising reports.</li><li><a href="#traffic">The old traffic page is unchanged.</a></li></ul></details></div></div>';
    },
    init: function () {
      const r = $('root'); if (!r) { return; } r.onclick = click; tips();
      $('find').oninput = function () { S.q = this.value; S.sel = ''; if (R) { work(); } }; $('fl2').oninput = function () { S.q2 = this.value; S.n = 25; if (R) { table(); } }; $('fl2').value = S.q2; $('find').value = S.q;
      $('re').onclick = () => { H = {}; put('st', 'Reading the traffic figures again…'); load(1); };
      if (D) { draw(); } press('pe', 'p', S.p); press('cp', 'c', S.c); if (!D || Date.now() - D.got > 120000) { load(); } else { if (!R || Date.now() - R.got > 600000) { readItems(); } readHours(); }
      if (typeof adtPoll === 'function') { adtPoll('tf_body', 300000, () => readDays().then(() => S.hp === 't' ? readHours(1) : null).catch(() => {})); }
    }
  };
  window.M98M_TRAFFIC = { S, PE, ACT, acts, lay, sum, win, prev, days, split, dark, per, sort1, advice, back, ix, iso, sg, set: d => { D = lay(d); return D; } };   /* read by scripts/trafficone-test.js */
})();

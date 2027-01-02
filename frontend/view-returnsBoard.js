/* view-returnsBoard.js — the decision board of Product Returns (owner, 2 Jan 2027: "modern, with graphs, easier to read, to understand and to act
 * on; remove the red; new ideas; a way to fix a product with several new supplier links"). The page is view-itemRisk.js; its "Decide" box shows this.
 * Figures: returnsBoard. Choices: returnsDecide. Supplier rules: RB_BAR and rbChecks in the engine. No red anywhere: gold = a decision, blue, amber and
 * green = who can fix it. */
(function () {
  var S = { d: null, f: '', a: '', k: '', seq: 0, ls: {}, busy: {}, arm: '', same: {}, all: false, msg: {} };
  var COL = { s: '#3987e5', l: '#c98500', b: '#199e70' }, WHO = { s: 'Supplier', l: 'Our listing', b: 'Buyer' };
  var ACT = { fix: 'Fix the listing', sup: 'Change the supplier', stop: 'Stop selling', watch: 'Watch for 30 days' };
  var NM = { clear: 'Decide now', watch: 'Keep an eye on', ok: 'Normal', done: 'Already done' };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  VIEW_CSS.push(
    '.rb{container-type:inline-size;font-size:14px;line-height:1.5;color:var(--text);font-variant-numeric:tabular-nums}.rb *{box-sizing:border-box;min-width:0}.rb p{margin:0}.rb h2{font-size:18px;line-height:1.25;margin:0 0 4px;font-weight:800}.rb h3{font-size:14.5px;margin:0 0 8px;font-weight:800}' +
    '.rb .rb-sub{margin:0 0 12px}.rb-c{background:var(--panel);border:1px solid var(--gold-line);border-radius:12px;padding:16px 18px;margin-bottom:16px}.rb-sub{color:var(--text-2);font-size:13px}' +
    '.rb-kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid var(--gold-line);border-radius:12px;background:var(--panel);margin-bottom:16px}.rb-kp div{padding:13px 16px;border-left:1px solid var(--gold-line)}.rb-kp div:first-child{border:0}.rb-kp b{display:block;font-size:26px;line-height:1.15;font-weight:800}.rb-kp span{color:var(--text-2);font-size:13px}' +
    '.rb-bx{display:flex;gap:7px;flex-wrap:wrap}.rb-b{font:700 13px/1.2 inherit;font-family:inherit;color:var(--text-2);background:var(--panel);border:1px solid var(--gold-line);border-radius:9px;padding:0 13px;min-height:38px;cursor:pointer}.rb-b:hover{border-color:var(--gold-line-hi);color:var(--text)}.rb-b[aria-pressed=true]{background:linear-gradient(180deg,var(--gold-a),var(--gold-b));color:var(--gold-ink);border-color:transparent}.rb-b[data-rec="1"]:not([aria-pressed=true]){border:2px solid var(--gold-b);color:var(--text)}.rb-b:disabled{opacity:.55;cursor:default}' +
    '.rb button:focus-visible,.rb a:focus-visible,.rb summary:focus-visible{outline:2px solid var(--gold-b);outline-offset:2px}' +
    '.rb-work{display:grid;grid-template-columns:minmax(0,330px) minmax(0,1fr);gap:18px;margin-top:14px}.rb-list{display:flex;flex-direction:column;gap:7px;max-height:860px;overflow:auto;padding:2px;scrollbar-width:thin;align-self:start;position:sticky;top:10px}' +
    '.rb-it{display:grid;grid-template-columns:48px minmax(0,1fr) auto;gap:11px;align-items:center;text-align:left;font:inherit;color:inherit;background:var(--panel-2);border:1px solid transparent;border-radius:10px;padding:8px 11px 8px 8px;cursor:pointer;flex:none}.rb-it:hover{border-color:var(--gold-line-hi)}.rb-it[aria-pressed=true]{border-color:var(--gold-b)}' +
    '.rb-ph{width:48px;height:48px;border-radius:8px;object-fit:cover;background:#fff;display:block}.rb-it .t{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-weight:700;font-size:13.5px;line-height:1.3}.rb-it small{color:var(--text-2);font-size:12px}.rb-it .r{text-align:right;font-weight:800;font-size:16.5px;line-height:1.1}.rb-it .r small{display:block;font-weight:400;margin-top:3px}' +
    '.rb-hd{display:flex;gap:14px;align-items:flex-start}.rb-hd .rb-ph{width:72px;height:72px;flex:none}.rb a{color:var(--text);text-underline-offset:3px}.rb-say{margin:14px 0;padding:13px 15px;border-radius:10px;background:var(--panel-2);border:1px solid var(--gold-line-hi)}.rb-say>b{font-size:17px;line-height:1.3;display:block;margin-bottom:3px}.rb-say p{color:var(--text-2)}' +
    '.rb-in{width:100%;border:1px solid var(--gold-line);border-radius:8px;background:var(--panel);color:var(--text);padding:8px 10px;font:inherit;font-size:13px;margin-top:10px}.rb-note{color:var(--text-2);font-size:12.5px;margin-top:8px!important}' +
    '.rb-duo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px}.rb-two{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px}.rb-sec{border-top:1px solid var(--gold-line);padding-top:15px;margin-top:17px}' +
    '.rb-stk{display:flex;gap:2px;height:15px}.rb-stk i{display:block;border-radius:2px;height:100%}.rb-stk i:first-child{border-radius:5px 2px 2px 5px}.rb-stk i:last-child{border-radius:2px 5px 5px 2px}.rb-stk i:only-child{border-radius:5px}.rb-lg{display:flex;gap:5px 17px;flex-wrap:wrap;margin:9px 0;font-size:13px;color:var(--text-2)}.rb-lg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:7px}' +
    '.rb-rs{display:grid;grid-template-columns:minmax(0,150px) minmax(0,1fr) 34px;gap:5px 12px;align-items:center;font-size:13px;color:var(--text-2)}.rb-rs i{display:block;height:9px;border-radius:0 4px 4px 0;min-width:3px}.rb-rs b{color:var(--text);text-align:right}' +
    '.rb-q{display:flex;flex-direction:column;gap:6px}.rb-q div{background:var(--panel-2);border-radius:8px;padding:6px 10px;font-size:13px;color:var(--text-2);overflow-wrap:anywhere}' +
    '.rb-scr{overflow-x:auto}.rb table{border-collapse:collapse;width:100%;font-size:13px}.rb th{font-weight:700;color:var(--text-2);text-align:left;font-size:12px;padding:5px 12px 7px 0;vertical-align:bottom;white-space:nowrap}.rb td{border-top:1px solid var(--gold-line);padding:9px 12px 9px 0;vertical-align:top}.rb td small{color:var(--text-2);font-size:12px;display:block;line-height:1.4}' +
    '.rb-k{display:flex;gap:7px;align-items:baseline;font-size:13px;line-height:1.45}.rb-k::before{flex:none;width:13px;text-align:center;font-weight:800}.rb-k.y::before{content:"\\2713";color:var(--ok)}.rb-k.n::before{content:"\\2715";color:var(--warn)}.rb-k.u::before{content:"?";color:var(--text-2)}.rb-k span{color:var(--text-2)}' +
    '.rb .ael{display:block;margin:2px 0;color:var(--text-3)}.rb .ael.no{color:#E9A93C}.rb-sp .ael{display:none}','.rb-vd{display:inline-block;border:1px solid var(--gold-line);border-radius:7px;padding:3px 8px;font-weight:700;font-size:12.5px}.rb-vd.g{border-color:var(--ok)}.rb-vd.w{border-color:var(--warn)}' +
    '.rb-sp{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;margin-top:10px}.rb-sp>div{border:1px solid var(--gold-line);border-radius:10px;padding:12px 13px;background:var(--panel-2);display:flex;flex-direction:column;gap:3px}.rb-sp>div.g{border-color:var(--ok)}.rb-sp .p{font-size:20px;font-weight:800}.rb-sp .tt{color:var(--text-2);font-size:12.5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.rb-sp .rb-bx{margin-top:auto;padding-top:9px}.rb-why{border-left:3px solid var(--gold-b);padding:2px 0 2px 10px;margin:7px 0!important;font-size:13px;color:var(--text-2)}.rb-tick{display:flex;gap:8px;align-items:flex-start;font-size:13px;margin-top:8px;cursor:pointer}.rb-tick input{width:17px;height:17px;margin:1px 0 0;flex:none}' +
    '.rb svg{display:block;width:100%;overflow:visible}.rb svg text{fill:var(--text-2);font-size:12px;font-family:inherit}.rb svg .k{fill:var(--text);font-weight:700}.rb-gr{stroke:rgba(127,140,160,.2)}' +
    '#rbTip{position:fixed;pointer-events:none;background:#0b0f19;color:#F2F4F8;border:1px solid rgba(233,180,60,.4);border-radius:8px;padding:7px 10px;font-size:12.5px;line-height:1.4;max-width:260px;opacity:0;z-index:9999}' +
    '.rb-ba{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.rb-ba b{display:block;font-size:27px;line-height:1.1;font-weight:800}.rb-ba span{color:var(--text-2);font-size:13px;display:block}.rb-ba .bar{height:11px;border-radius:0 5px 5px 0;background:#6f7f9c;margin:8px 0 6px;min-width:3px}.rb-ba .bar.z{background:#199e70}' +
    '.rb details{margin-top:12px;color:var(--text-2);font-size:13px}.rb summary{cursor:pointer;font-weight:700;min-height:30px;padding-top:4px}.rb details ul{margin:6px 0 0;padding-left:18px;line-height:1.6}' +
    '@container (max-width:880px){.rb-two,.rb-work{grid-template-columns:minmax(0,1fr)}.rb-list{max-height:400px;position:static}}' +
    '@container (max-width:600px){.rb-duo{grid-template-columns:minmax(0,1fr)}.rb-kp{grid-template-columns:1fr 1fr}.rb-kp div:nth-child(3){border-left:0}.rb-kp div:nth-child(n+3){border-top:1px solid var(--gold-line)}.rb-kp b{font-size:22px}.rb-c{padding:13px}.rb-rs{grid-template-columns:minmax(0,120px) minmax(0,1fr) 26px}}'
  );

  function q(s) { return esc(String(s === null || s === undefined ? '' : s)).replace(/"/g, '&quot;'); }
  function pc(r, n) { return n ? (r / n * 100).toFixed(1) + '%' : '0%'; }
  function num(n) { return Number(n || 0).toLocaleString('en-GB'); }
  function gbp(v) { return '\u00a3' + Number(v || 0).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function day(s) { s = String(s || '').slice(0, 10); return s ? Number(s.slice(8)) + ' ' + MON[Number(s.slice(5, 7)) - 1] : ''; }
  function pic(u) { var s = u && typeof safeUrl === 'function' ? safeUrl(u) : ''; return s ? '<img class="rb-ph" alt="" loading="lazy" src="' + q(s) + '">' : '<span class="rb-ph" style="background:var(--gold-line)"></span>'; }
  function btn(attrs, label, on) { return '<button type="button" class="rb-b" ' + attrs + (on === undefined ? '' : ' aria-pressed="' + !!on + '"') + '>' + label + '</button>'; }
  function cnt(s) { return S.d.P.filter(function (p) { return p.st === s; }).length; }
  function cur() { return S.d.P.filter(function (p) { return p.key === S.k; })[0]; }
  function tone(w) { var o = { s: 0, l: 0, b: 0 }; w.forEach(function (x) { o[x[0]] += x[2]; }); return o; }
  function stack(o) {
    var t = o.s + o.l + o.b, ks = ['s', 'l', 'b'].filter(function (k) { return o[k]; });
    return '<div class="rb-stk">' + ks.map(function (k) { return '<i style="width:' + o[k] / t * 100 + '%;background:' + COL[k] + '" data-tip="' + WHO[k] + ': ' + o[k] + ' of ' + t + '"></i>'; }).join('') + '</div><div class="rb-lg">' +
      ks.map(function (k) { return '<span><i style="background:' + COL[k] + '"></i>' + WHO[k] + ' ' + Math.round(o[k] / t * 100) + '%</span>'; }).join('') + '</div>';
  }
  function reasons(w) {
    var m = Math.max.apply(null, w.map(function (x) { return x[2]; }));
    return '<div class="rb-rs">' + w.map(function (x) { return '<span>' + esc(x[1]) + '</span><i style="width:' + x[2] / m * 100 + '%;background:' + COL[x[0]] + '"></i><b>' + x[2] + '</b>'; }).join('') + '</div>';
  }
  function tick(r) { return '<div class="rb-k ' + r[1] + '"><div>' + esc(r[0]) + ' <span>' + esc(r[2]) + '</span></div></div>'; }
  function ali(p) { return '<a href="https://www.aliexpress.com/item/' + q(p) + '.html" target="_blank" rel="noopener noreferrer">\u2026' + esc(String(p).slice(-4)) + '</a>'; }

  /* ---------------- one product ---------------- */
  function suppliers(p) {
    var m = Math.max.apply(null, [5].concat(p.s.map(function (s) { return s.r / s.n * 100; }))), mark = function (c, n) { var r = (c.rows || [])[n]; return r ? '<div class="rb-k ' + r[1] + '"><span style="color:var(--text)">' + esc(r[2]) + '</span></div>' : ''; };
    return '<div class="rb-scr"><table style="min-width:720px"><thead><tr><th>Supplier</th><th>Result</th><th style="width:120px">Our returns</th><th>Lost or late</th><th>Rating</th><th>Sold</th><th>Delivery</th><th>Complaints in reviews</th></tr></thead><tbody>' + p.s.map(function (s) {
      var hot = s.v[1] === 'Our buyers return it';
      return '<tr><td>' + ali(s.p) + '<small>' + (s.live ? 'in use' : 'last used ' + day(s.last)) + '</small></td><td style="min-width:104px"><span class="rb-vd ' + s.v[0] + '">' + esc(s.v[1]) + '</span></td><td><b>' + pc(s.r, s.n) + '</b><div style="height:8px;border-radius:0 4px 4px 0;margin:4px 0;min-width:2px;background:' + (hot ? '#E9A93C' : '#6f7f9c') + ';width:' + s.r / s.n * 100 / m * 100 + '%"></div><small>' + s.r + ' of ' + num(s.n) + (s.n < 50 ? ', few orders' : '') + '</small></td><td>' +
        (s.lost || s.late ? (s.lost ? s.lost + ' lost' : '') + (s.lost && s.late ? '<br>' : '') + (s.late ? s.late + ' late' : '') : '<small>none</small>') + '</td>' + [0, 1, 2].map(function (n) { return '<td>' + mark(s.c, n) + '</td>'; }).join('') + '<td>' + (s.c.rows || []).slice(3).map(function (r) { return tick([r[0].replace(' complaints', ''), r[1], r[2]]); }).join('') + '</td>' + '</tr>';
    }).join('') + '</tbody></table></div>';
  }
  function spareCard(p, x, can) {
    var good = x.ok, cost = gbp(x.price) + (x.kind === 'paid' && x.ship ? ' + ' + gbp(x.ship) + ' delivery' : ''), id = p.key + '|' + x.p, on = S.same[id], arm = S.arm.indexOf(id + '|') === 0 ? S.arm.slice(id.length + 1) : '';
    /* what the change would do to the cost: against the supplier in use, and against our own price */
    var use = p.s.filter(function (s) { return s.live && s.price > 0; })[0], dif = use && x.price > 0 ? Math.round((x.price + (x.kind === 'paid' ? x.ship || 0 : 0) - use.price) * 100) / 100 : null;
    var vs = (dif === null ? '' : dif === 0 ? 'Same cost as the one in use' : gbp(Math.abs(dif)) + (dif > 0 ? ' dearer' : ' cheaper') + ' than the one in use') + (p.price > 0 ? (dif === null ? 'We' : '. We') + ' sell at ' + gbp(p.price) + '.' : '');
    var open = good && (x.same || on);
    return '<div class="' + (good ? 'g' : '') + '"><div style="display:flex;gap:10px;align-items:center;margin-bottom:8px">' + (x.img ? pic(p.img) + pic(x.img) : '') + '<span class="p" style="margin-left:auto">' + cost + '</span>' + ali(x.p) + '</div>' + (x.img ? '<div class="rb-note" style="margin:0 0 6px">Ours, then theirs</div>' : '') + '<div class="tt">' + esc(x.t) + '</div>' + (vs ? '<div class="tt">' + vs + '</div>' : '') + '<div style="margin:5px 0 3px"><span class="rb-vd ' + (good ? 'g' : x.no || x.c.res === 'n' ? 'w' : '') + '">' + esc(x.no || x.c.say) + '</span></div>' +
      (x.c.why ? '<p class="rb-why">' + esc(x.c.why) + '</p>' : '') + (x.c.rows || []).map(tick).join('') + (x.c.seller || []).map(tick).join('') +
      tick(['Same product', x.same || on ? 'y' : 'u', x.same ? 'same photo' : on ? 'confirmed by you' : (x.like ? 'looks ' + x.like + '% alike, ' : '') + 'needs your eye']) +
      (can && good ? (x.same ? '' : '<label class="rb-tick"><input type="checkbox" data-rb-same="' + q(x.p) + '"' + (on ? ' checked' : '') + '>I compared the photos: it is the same product</label>') +
        '<div class="rb-bx">' + ['main', 'spare'].map(function (k) { return btn('data-rb-use="' + k + '" data-pid="' + q(x.p) + '"' + (open && !S.busy.use ? '' : ' disabled'), arm === k ? 'Press again to confirm' : k === 'main' ? 'Buy from this one' : 'Keep as spare', arm === k); }).join('') + '</div>' : '') + '</div>';
  }
  function spares(p) {
    var can = S.d.can.decide, l = p.spare || [], ready = l.filter(function (x) { return x.ok; }).length, show = S.all ? l : l.slice(0, 3);
    return '<h3>New suppliers: ' + Math.min(3, ready) + ' of 3 ready</h3><p class="rb-sub" style="margin-bottom:8px">' + (p.searched ? 'Last searched ' + day(p.searched) + '. ' : 'Not searched yet. ') + 'The cheapest that pass your rules come first.</p>' +
      (can ? btn('data-rb-find="1"' + (S.busy.find ? ' disabled' : ''), S.busy.find ? 'Searching AliExpress, about a minute\u2026' : p.searched ? 'Search AliExpress again' : 'Search AliExpress') : '') + (S.msg.sup && S.msg.sup[0] === p.key ? '<p class="rb-note" role="status">' + esc(S.msg.sup[1]) + '</p>' : '') +
      (show.length ? '<div class="rb-sp">' + show.map(function (x) { return spareCard(p, x, can); }).join('') + '</div>' : '') +
      (l.length > 3 ? '<div style="margin-top:10px">' + btn('data-rb-all="1"', S.all ? 'Show the first 3' : 'Show all ' + l.length) + '</div>' : '') +
      '<details><summary>Your supplier rules</summary><ul><li>Rating 4.5 to 5, 500 or more sold, and Choice with free delivery from \u00a38 (or free delivery). A product that costs \u00a38 or more may charge for delivery.</li><li>Reviews: the 1, 2 and 3 star ones are read first, then the newest. Delivery complaints or quality complaints over 3% of all ratings, or 2 or more making over 5% of the last 90 days, rule a supplier out.</li>' +
      '<li>Until its reviews are read, a supplier can pass on the shop\u2019s own AliExpress marks: 4.5 or more for delivery and for \u201citem as described\u201d. The card then says so.</li><li>If none passes, the seller itself is studied: 92% positive, 10,000 sold in the store, steady sales of 8,000 a month, and good reviews on its other products. The reason is then written on the card.</li><li>AliExpress does not show what a store sells in a month. The portal counts it from two readings at least a week apart.</li></ul></details>';
  }
  function words(p) {
    var L = S.ls[p.key]; if (!p.themes.length) { return ''; }
    return '<div class="rb-sec"><h3>What buyers write about, and what our listing says</h3>' + (!L ? '<p class="rb-sub">Reading our listing\u2026</p>' : L.err ? '<p class="rb-sub">' + esc(L.err) + '</p>' : !L.rows.length ? '<p class="rb-sub">No live listing to compare with.</p>' :
      '<div class="rb-scr"><table style="min-width:520px"><thead><tr><th>Buyers write about</th><th>In our title</th><th>In the item specifics</th><th>In the description</th></tr></thead><tbody>' + L.rows.map(function (r) {
        return '<tr><td><b>' + esc(r.t) + '</b><small>' + r.n + ' buyers</small></td><td><div class="rb-k ' + (r.title ? 'y' : 'n') + '"><div>' + esc(r.title || 'not said') + '</div></div></td><td><div class="rb-k ' + (r.specs.length ? 'y' : 'n') + '"><div>' + (r.specs.length ? r.specs.map(esc).join('<br>') : 'not said') + '</div></div></td><td><div class="rb-k ' + (r.desc ? 'y' : 'n') + '"><div>' + (r.desc ? '\u2026' + esc(r.desc) + '\u2026' + (r.down > 50 ? '<small>in the lower half</small>' : '') : 'not said') + '</div></div></td></tr>';
      }).join('') + '</tbody></table></div>') + '</div>';
  }
  function after(p) {
    var d = p.did; if (!d) { return ''; }
    var b0 = d.n0 ? d.r0 / d.n0 * 100 : 0, a1 = d.n ? d.r / d.n * 100 : 0, m = Math.max(b0, a1, 0.1), early = d.ripe < 30;
    return '<div class="rb-sec"><h3>Before and after the decision</h3><div class="rb-ba"><div><b>' + b0.toFixed(1) + '%</b><span>before</span><div class="bar" style="width:' + b0 / m * 100 + '%"></div><span>' + d.r0 + ' of ' + num(d.n0) + ' orders</span></div><div><b>' + (d.n ? a1.toFixed(1) + '%' : 'no orders') + '</b><span>since ' + day(d.at) + '</span><div class="bar z" style="width:' + a1 / m * 100 + '%"></div><span>' + d.r + ' of ' + num(d.n) + ' orders</span></div></div>' +
      (early ? '<p class="rb-note">Too early to judge: ' + d.ripe + ' of these orders are older than three weeks. It needs about 30.</p>' : '') + '</div>';
  }
  function detail(p) {
    var d = p.did, can = S.d.can.decide, who = tone(p.why), rec = p.rec[0], ch = d ? d.choice : '';
    return '<div class="rb-hd">' + pic(p.img) + '<div><h2>' + esc(p.t) + '</h2><p class="rb-sub" style="margin:0">' + pc(p.r, p.n) + ' come back, normal is ' + pc(S.d.R, S.d.N) + '. ' + p.r + ' of ' + num(p.n) + ' orders, ' + gbp(p.f) + ' refunded. ' +
      p.ids.slice(0, 4).map(function (id, i) { return '<a href="https://www.ebay.co.uk/itm/' + q(id) + '" target="_blank" rel="noopener noreferrer">eBay' + (p.ids.length > 1 ? ' ' + (i + 1) : '') + '</a>'; }).join(' ') + (p.ids.length > 4 ? ' and ' + (p.ids.length - 4) + ' more' : '') + '</p></div></div>' +
      '<div class="rb-say"><b>' + esc(p.rec[1]) + '</b><p>' + esc(p.rec[2]) + '</p>' + (p.study ? '<p class="rb-note">Studied by ' + esc(p.study.by) + ', ' + day(p.study.at) + '</p>' : '') +
      (ACT[rec] || d ? (can ? '<div class="rb-bx" style="margin-top:12px">' + Object.keys(ACT).map(function (k) { return btn('data-rb-do="' + k + '" data-rec="' + (rec === k ? 1 : 0) + '"' + (S.busy.act ? ' disabled' : ''), ACT[k], ch === k); }).join('') + '</div>' +
        (d ? '' : '<input class="rb-in" id="rbNote" maxlength="400" placeholder="A note for the team, if you want one" aria-label="A note for the team">') : '') +
        '<p class="rb-note" role="status">' + (d ? 'Decided: ' + esc(ACT[ch] || ch) + ', by ' + esc(d.by || 'someone') + ' on ' + day(d.at) + (d.note ? '. Note: ' + esc(d.note) : '') + '.' + (d.again ? ' Returns are high again since then, so it is back on the list.' : d.over ? ' The 30 days are over, so it is back on the list.' : '') + (can ? ' Press the gold box again to take it back.' : '') : can ? 'The outlined box is the suggested choice. Your choice is saved and the Team Lead is told.' : 'Management, Ops Head or a Team Lead decides.') + '</p>' : '') + '</div>' + after(p) +
      '<div class="rb-sec rb-duo"><div><h3>Why buyers send it back</h3>' + stack(who) + reasons(p.why) + '</div>' + (p.q.length ? '<div><h3>What buyers wrote</h3><div class="rb-q">' + p.q.slice(0, 5).map(function (x) { return '<div>' + esc(x[2]) + '</div>'; }).join('') + '</div></div>' : '') + '</div>' +
      words(p) + '<div class="rb-sec"><h3>Suppliers we bought it from</h3>' + suppliers(p) + '</div>' + (p.off ? '' : '<div class="rb-sec">' + spares(p) + '</div>');
  }

  /* ---------------- graphs ---------------- */
  function funnel(el) {
    var D = S.d, W = el.clientWidth, H = 330, l = 42, r = 14, t = 10, b = 44; if (W < 80) { return; }
    var mxN = Math.max(300, Math.max.apply(null, D.P.map(function (p) { return p.n; }).concat(1)) * 1.15), mxR = 20;
    var x = function (n) { return l + (Math.log(Math.max(10, n)) - Math.log(10)) / (Math.log(mxN) - Math.log(10)) * (W - l - r); }, y = function (v) { return t + (1 - Math.min(v, mxR) / mxR) * (H - t - b); };
    var ln = function (i) { return D.lim.filter(function (k) { return k[i] <= mxR && k[0] >= 10 && k[0] <= mxN; }).map(function (k, j) { return (j ? 'L' : 'M') + x(k[0]).toFixed(1) + ' ' + y(k[i]).toFixed(1); }).join(''); }, av = D.p0 * 100;
    var g = [0, 5, 10, 15, 20].map(function (v) { return '<line class="rb-gr" x1="' + l + '" x2="' + (W - r) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (l - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '%</text>'; }).join('') +
      [10, 30, 100, 300, 1000, 3000].filter(function (n) { return n <= mxN; }).map(function (n) { return '<text x="' + x(n) + '" y="' + (H - 24) + '" text-anchor="middle">' + num(n) + '</text>'; }).join('') + '<text x="' + (l + W - r) / 2 + '" y="' + (H - 4) + '" text-anchor="middle">orders since ' + day(D.from) + '</text>';
    var o = { ok: 0, done: 1, watch: 2, clear: 3 }, m = D.P.slice().sort(function (a, c) { return o[a.st] - o[c.st]; }).map(function (p) {
      var X = x(p.n), Y = y(p.r / p.n * 100), s = p.st === 'clear' ? '<path d="M' + X + ' ' + (Y - 9) + 'l9 9l-9 9l-9 -9z" fill="#E9A93C" stroke="var(--panel)" stroke-width="2"/>' : p.st === 'watch' ? '<circle cx="' + X + '" cy="' + Y + '" r="5.5" fill="var(--panel)" stroke="#6c8fc4" stroke-width="2"/>' : p.st === 'done' ? '<path d="M' + (X - 5) + ' ' + Y + 'l4 5l7 -10" fill="none" stroke="#199e70" stroke-width="3"/>' : '<circle cx="' + X + '" cy="' + Y + '" r="4.5" fill="#7d8aa3" stroke="var(--panel)" stroke-width="1.5"/>';
      return '<g data-rb-dot="' + q(p.key) + '" data-tip="' + q(p.t.slice(0, 60)) + ': ' + pc(p.r, p.n) + ' (' + p.r + ' of ' + num(p.n) + '). ' + NM[p.st] + '" style="cursor:pointer"><circle cx="' + X + '" cy="' + Y + '" r="13" fill="transparent"/>' + s + '</g>';
    }).join('');
    el.innerHTML = '<svg height="' + H + '" role="img" aria-label="Return rate against number of orders for ' + D.P.length + ' products">' + g + '<path d="' + ln(2) + '" fill="none" stroke="#E9A93C" stroke-width="2"/><line x1="' + l + '" x2="' + (W - r) + '" y1="' + y(av) + '" y2="' + y(av) + '" stroke="#199e70" stroke-width="1.5"/>' + m + '</svg>';
  }
  function weekly(el) {
    var w = S.d.weeks, W = el.clientWidth, H = 250, l = 32, b = 40, t = 20, n = w.length; if (W < 80 || !n) { return; }
    var cut = new Date(Date.parse(S.d.today + 'T12:00:00Z') - 28 * 864e5).toISOString().slice(0, 10), v = function (k) { return k[1] ? k[2] / k[1] * 100 : 0; }, mx = Math.max(2, Math.ceil(Math.max.apply(null, w.map(v)))), bw = (W - l) / n, y = function (k) { return t + (1 - k / mx) * (H - t - b); }, ev = W < 460 ? 4 : W < 760 ? 3 : 2, e0 = -1;
    var bars = w.map(function (k, i) {
      var e = k[0] > cut; if (e && e0 < 0) { e0 = i; } var X = l + i * bw + bw * 0.17, B = bw * 0.66, top = y(v(k)), h = y(0) - top;
      return '<g data-tip="Week of ' + day(k[0]) + ': ' + v(k).toFixed(1) + ' per 100 (' + k[2] + ' of ' + num(k[1]) + ')' + (e ? '. Too early to judge' : '') + '"><rect x="' + (l + i * bw) + '" y="' + t + '" width="' + bw + '" height="' + (H - t - b) + '" fill="' + (e ? 'url(#rbHatch)' : 'transparent') + '"/>' + (h > 0.5 ? '<path d="M' + X + ' ' + y(0) + 'V' + (top + Math.min(4, h)) + 'q0 -' + Math.min(4, h) + ' 4 -' + Math.min(4, h) + 'H' + (X + B - 4) + 'q4 0 4 ' + Math.min(4, h) + 'V' + y(0) + 'z" fill="' + (e ? '#7d8aa3' : '#3987e5') + '"/>' : '') + '</g>' + (i % ev === 0 ? '<text x="' + (X + B / 2) + '" y="' + (H - 20) + '" text-anchor="middle">' + day(k[0]) + '</text>' : '');
    }).join(''), g = ''; for (var k = 0; k <= mx; k++) { g += '<line class="rb-gr" x1="' + l + '" x2="' + W + '" y1="' + y(k) + '" y2="' + y(k) + '"/><text x="' + (l - 8) + '" y="' + (y(k) + 4) + '" text-anchor="end">' + k + '</text>'; }
    el.innerHTML = '<svg height="' + H + '" role="img" aria-label="Weekly return rate"><defs><pattern id="rbHatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="6" fill="rgba(125,138,163,.28)"/></pattern></defs>' + g + bars + (e0 >= 0 ? '<text class="k" x="' + (l + (e0 + n) / 2 * bw) + '" y="' + (t - 7) + '" text-anchor="middle">too early</text>' : '') + '</svg>';
  }
  function meters() {
    var M = S.d.meter || []; if (!M.length) { return '<p class="rb-sub">eBay\u2019s figures were not read yet.</p>'; }
    return '<div class="rb-scr"><table style="min-width:480px"><thead><tr><th>Account</th><th>eBay\u2019s level</th><th>Highest category</th><th>Ours</th><th>Similar sellers</th></tr></thead><tbody>' + M.slice().sort(function (a, b) { return b.very - a.very || b.high - a.high; }).map(function (m) {
      var r = m.rows[0] || {}; return '<tr><td><b>' + esc(m.account) + '</b></td><td><span class="rb-vd ' + (m.very ? 'w' : m.high || m.none ? '' : 'g') + '">' + (m.none ? 'Too few sales' : m.very ? 'Very high in ' + m.very : m.high ? 'High in ' + m.high : 'Not high') + '</span></td><td>' + esc(r.cat || '') + '</td><td>' + (r.you === null || r.you === undefined ? '' : Number(r.you).toFixed(2) + '%') + '<small>' + (r.of ? r.n + ' of ' + num(r.of) : '') + '</small></td><td>' + (r.peer === null || r.peer === undefined ? '' : Number(r.peer).toFixed(2) + '%') + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function proofs() {
    var P = S.d.proof || []; if (!P.length) { return '<p class="rb-sub">No supplier change with enough orders on both sides yet.</p>'; }
    return P.slice(0, 2).map(function (p, i) { var a = p.a[1] / p.a[2] * 100, b = p.b[1] / p.b[2] * 100, m = Math.max(a, b, 0.1);
      return '<div' + (i ? ' class="rb-sec"' : '') + '><p class="rb-sub" style="margin-bottom:8px">' + esc(p.t.slice(0, 80)) + '</p><div class="rb-ba"><div><b>' + a.toFixed(1) + '%</b><span>old supplier</span><div class="bar" style="width:' + a / m * 100 + '%"></div><span>' + p.a[1] + ' of ' + num(p.a[2]) + '</span></div><div><b>' + b.toFixed(1) + '%</b><span>present supplier</span><div class="bar z" style="width:' + b / m * 100 + '%"></div><span>' + p.b[1] + ' of ' + num(p.b[2]) + '</span></div></div></div>'; }).join('');
  }
  function early() {
    var E = S.d.early || []; if (!E.length) { return '<p class="rb-sub">None today.</p>'; }
    return '<div class="rb-scr"><table style="min-width:420px"><thead><tr><th>Product</th><th>New supplier</th><th>Came back</th><th>First order</th></tr></thead><tbody>' + E.map(function (e) { return '<tr><td>' + esc(e.t.slice(0, 70)) + '<small><a href="https://www.ebay.co.uk/itm/' + q(e.id) + '" target="_blank" rel="noopener noreferrer">Open on eBay</a></small></td><td>' + ali(e.p) + '</td><td><b>' + e.r + ' of ' + e.n + '</b></td><td>' + day(e.first) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }

  /* ---------------- the board ---------------- */
  function shell(box) {
    var D = S.d, by = tone(D.cause), ref = D.P.reduce(function (a, p) { return a + p.f; }, 0);
    box.innerHTML = '<div class="rb" id="rbRoot"><div class="rb-kp">' + [[pc(D.R, D.N), 'of orders come back: ' + num(D.R) + ' of ' + num(D.N)], [cnt('clear'), 'products need a decision now'], [cnt('watch'), 'products to keep an eye on'], ['\u00a3' + num(Math.round(ref)), 'refunded on the ' + D.P.length + ' products with 3 or more returns']].map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>' +
      '<section class="rb-c" id="rbTop"></section>' +
      '<div class="rb-two"><section class="rb-c"><h2>Above the gold line it is no longer bad luck</h2><p class="rb-sub">Each mark is a product. A few orders can look bad by chance, so the limit is higher on the left. Press a mark to open it.</p><div id="rbFun"></div><div class="rb-lg"><span><i style="background:#E9A93C;transform:rotate(45deg)"></i>Decide now</span><span><i style="border:2px solid #6c8fc4;border-radius:9px"></i>Keep an eye on</span><span><i style="background:#7d8aa3;border-radius:9px"></i>Normal</span><span><i style="background:#199e70;height:3px;vertical-align:middle"></i>Our normal rate ' + (D.p0 * 100).toFixed(1) + '%</span></div></section>' +
      '<section class="rb-c"><h2>Who can fix it</h2><p class="rb-sub">All ' + num(D.R) + ' returns by cause</p>' + (D.cause.length ? stack(by) + reasons(D.cause) : '') + '</section></div>' +
      '<div class="rb-two"><section class="rb-c"><h2>Returns per 100 orders, by week of order</h2><p class="rb-sub">Most returns open within 21 days, so the striped weeks will still rise.</p><div id="rbWk"></div></section><section class="rb-c"><h2>What a supplier change did</h2>' + proofs() + '</section></div>' +
      '<div class="rb-two"><section class="rb-c"><h2>eBay\u2019s \u201cnot as described\u201d level</h2><p class="rb-sub">\u201cVery high\u201d in a category adds 4 percentage points to its selling fee.</p>' + meters() + '</section><section class="rb-c"><h2>New suppliers with early returns</h2><p class="rb-sub">2 or more returns in the first 30 orders</p>' + early() + '</section></div>' +
      '<details class="rb-c"><summary>How this is counted</summary><ul><li>Orders placed since ' + day(D.from) + ' (the last ' + 120 + ' days). Cancelled orders are left out. The same product in several accounts is one product, matched by title.</li><li>\u201cDecide now\u201d: with our normal return rate, so many returns would happen by chance less than once in 100 times. \u201cKeep an eye on\u201d: less than 5 in 100. Never on fewer than 3 returns.</li><li>Lost: a not-received case, matched to the order by buyer and listing (' + num((D.lost || {}).matched) + ' of ' + num((D.lost || {}).all) + ' could be matched). Late: no tracking after 2 working days.</li><li>The figures are worked out again every 10 minutes. Decisions show at once.</li></ul></details></div>';
    top(); charts();
    var root = $('rbRoot'); root.addEventListener('click', click); root.addEventListener('change', change); tips(root);
    if (window.ResizeObserver) { var w0 = root.clientWidth, ro = new ResizeObserver(function () { if (!document.body.contains(root)) { ro.disconnect(); return; } if (Math.abs(root.clientWidth - w0) > 2) { w0 = root.clientWidth; charts(); } }); ro.observe(root); }
  }
  function charts() { var f = $('rbFun'), w = $('rbWk'); if (f) { funnel(f); } if (w) { weekly(w); } }
  function top() {
    var el = $('rbTop'), D = S.d; if (!el) { return; } var L = D.P.filter(function (p) { return p.st === S.f && (!S.a || p.acc.indexOf(S.a) >= 0); }), ac = {}, keep = el.querySelector('.rb-list'), y = keep ? keep.scrollTop : 0, c = cnt('clear');
    D.P.forEach(function (p) { p.acc.forEach(function (a) { ac[a] = 1; }); });
    if (L.length && !L.some(function (p) { return p.key === S.k; })) { S.k = L[0].key; S.all = false; }
    var p = L.length ? cur() : null, nt = $('rbNote'), val = nt && nt.getAttribute('data-k') === S.k ? nt.value : '';
    el.innerHTML = '<h2>' + (c ? c + (c === 1 ? ' product needs' : ' products need') + ' your decision' : 'Nothing needs a decision today') + '</h2><p class="rb-sub">These have more returns than bad luck can explain.</p><div class="rb-bx">' + ['clear', 'watch', 'ok', 'done'].map(function (k) { return btn('data-rb-f="' + k + '"', NM[k] + ' (' + cnt(k) + ')', S.f === k); }).join('') + '</div>' +
      '<div class="rb-bx" style="margin-top:8px">' + [''].concat(Object.keys(ac).sort()).map(function (a) { return btn('data-rb-a="' + q(a) + '"', a ? esc(a) : 'All accounts', S.a === a); }).join('') + '</div><div class="rb-work"><div class="rb-list">' +
      (L.length ? L.map(function (x) { return '<button type="button" class="rb-it" data-rb-k="' + q(x.key) + '" aria-pressed="' + (x.key === S.k) + '">' + pic(x.img) + '<span><span class="t">' + esc(x.t) + '</span><small>' + esc(x.did ? ACT[x.did.choice] || '' : x.acc.join(', ')) + '</small></span><span class="r">' + pc(x.r, x.n) + '<small>' + x.r + ' of ' + num(x.n) + '</small></span></button>'; }).join('') : '<p class="rb-sub">No product here' + (S.a ? ' for this account' : '') + '.</p>') + '</div><div id="rbDe">' + (p ? detail(p) : '') + '</div></div>';
    var l2 = el.querySelector('.rb-list'); if (l2) { l2.scrollTop = y; } nt = $('rbNote'); if (nt) { nt.setAttribute('data-k', S.k); nt.value = val; }
    if (p && p.themes.length && !S.ls[p.key]) { listing(p); }
  }
  function listing(p) { S.ls[p.key] = null; var k = p.key; if (S.busy['ls' + k]) { return; } S.busy['ls' + k] = 1; api('returnsListing', { key: k }).then(function (r) { S.ls[k] = r || { rows: [] }; })['catch'](function (e) { S.ls[k] = { err: (e && e.message) || 'Our listing could not be read.' }; }).then(function () { S.busy['ls' + k] = 0; if (S.k === k) { top(); } }); }
  function put(p) { S.d.P = S.d.P.map(function (x) { return x.key === p.key ? Object.assign({}, x, p) : x; }); }
  function tell(k, t) { S.msg.sup = [k, t]; }
  function change(e) { var t = e.target, id = t.getAttribute && t.getAttribute('data-rb-same'); if (id) { S.same[S.k + '|' + id] = t.checked; S.arm = ''; top(); } }
  function click(e) {
    var b = e.target.closest('button,[data-rb-dot]'); if (!b || b.disabled) { return; } var g = function (n) { return b.getAttribute('data-rb-' + n); }, k, p = cur();
    if (g('f')) { S.f = g('f'); S.arm = ''; top(); } else if (g('a') !== null) { S.a = g('a'); top(); }
    else if (g('k')) { S.k = g('k'); S.arm = ''; S.all = false; top(); if ($('rbRoot').clientWidth < 880) { $('rbDe').scrollIntoView({ block: 'start' }); } }
    else if (g('dot')) { k = g('dot'); S.a = ''; S.k = k; S.f = cur().st; S.arm = ''; S.all = false; top(); $('rbTop').scrollIntoView({ block: 'start' }); }
    else if (g('all')) { S.all = !S.all; top(); }
    else if (g('do')) {
      var ch = g('do'), back = p.did && p.did.choice === ch, n = $('rbNote'); S.busy.act = 1; k = p.key; var note = n ? n.value : ''; top();
      api('returnsDecide', { key: k, choice: back ? '' : ch, note: note }).then(function (r) { put(Object.assign({ did: undefined, study: undefined }, r.p)); S.f = r.p.st; toast(back ? 'Taken back' : 'Saved: ' + ACT[ch] + (r.told ? '. The Team Lead is told' : '')); })['catch'](function (x) { toast('Not saved: ' + ((x && x.message) || 'no answer')); }).then(function () { S.busy.act = 0; top(); charts(); });
    } else if (g('find')) {
      k = p.key; S.busy.find = 1; top();
      api('returnsFind', { key: k }).then(function (r) { put({ key: k, spare: r.spare, searched: r.searched }); tell(k, 'Found ' + r.same + ' with the same photo and ' + r.like + ' look-alikes. Their reviews are read next, and only then can one be offered.'); })['catch'](function (x) { tell(k, (x && x.message) || 'AliExpress did not answer.'); }).then(function () { S.busy.find = 0; top(); });
    } else if (g('use')) {
      var as = g('use'), pid = b.getAttribute('data-pid'), id = p.key + '|' + pid; if (S.arm !== id + '|' + as) { S.arm = id + '|' + as; top(); return; }
      S.arm = ''; S.busy.use = 1; k = p.key; top();
      api('returnsUse', { key: k, pid: pid, as: as, checked: S.same[id] === true }).then(function (r) { var m = r.done.length; tell(k, (as === 'main' ? 'New orders of this product are now bought from \u2026' : 'Saved as a spare link: \u2026') + pid.slice(-4) + ' (' + m + (m === 1 ? ' listing).' : ' listings).')); toast('Saved'); })['catch'](function (x) { tell(k, (x && x.message) || 'Not saved.'); }).then(function () { S.busy.use = 0; top(); });
    }
  }
  function tips(root) {
    var t = $('rbTip'); if (!t) { t = document.createElement('div'); t.id = 'rbTip'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    root.addEventListener('pointermove', function (e) { var g = e.target.closest ? e.target.closest('[data-tip]') : null; if (!g) { t.style.opacity = 0; return; } t.textContent = g.getAttribute('data-tip'); t.style.opacity = 1; t.style.left = Math.min(window.innerWidth - t.offsetWidth - 8, e.clientX + 14) + 'px'; t.style.top = Math.max(8, e.clientY - t.offsetHeight - 12) + 'px'; });
    root.addEventListener('pointerleave', function () { t.style.opacity = 0; });
  }
  window.RETB = {
    load: function (box, fresh) {
      if (!box) { return; } var seq = ++S.seq; if (S.d && !fresh) { shell(box); } else if (!S.d) { box.innerHTML = '<div class="spinner"></div>'; }
      api('returnsBoard', fresh ? { refresh: 1 } : {}).then(function (d) {
        if (seq !== S.seq || !document.body.contains(box)) { return; } S.d = d; if (!S.f || !d.P.some(function (p) { return p.st === S.f; })) { S.f = ['clear', 'watch', 'done', 'ok'].filter(function (k) { return d.P.some(function (p) { return p.st === k; }); })[0] || 'clear'; } shell(box);
      })['catch'](function (e) { if (seq !== S.seq) { return; } if (S.d) { toast('The figures did not refresh: ' + ((e && e.message) || 'no answer')); return; } box.innerHTML = '<div class="empty">The returns did not load: ' + esc((e && e.message) || 'no answer') + '. Press Refresh to try again.</div>'; });
    }, leave: function () { S.seq++; var t = $('rbTip'); if (t) { t.style.opacity = 0; } }
  };
})();

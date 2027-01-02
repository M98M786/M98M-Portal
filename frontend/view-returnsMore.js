/* view-returnsMore.js — "Not received" and "Late tracking" on Product Returns (owner, 2 Jan 2027: bring the other titles "at par with this page, if
 * not better", or into Decide where that serves better). Both are the decision board of view-returnsBoard.js with their own words and graphs: RETV says
 * what differs. "Every return" and "Refund rate" went into Decide; "Late tracking" and "2-day marks" are one page with one rule: a tracking number by
 * the end of the second working day. Figures: returnsBoard {view: 'lost' | 'late'}. */
(function () {
  VIEW_CSS.push('.rb-now{max-height:430px;overflow:auto;margin-top:12px;scrollbar-width:thin}.rb-now thead th{position:sticky;top:0;background:var(--panel);z-index:1}.rb-now .d{font-size:16.5px;font-weight:800;white-space:nowrap}.rb-now .d small{font-weight:400}' +
    '.rb-ac{display:grid;grid-template-columns:minmax(0,118px) minmax(0,1fr) 52px;gap:9px 12px;align-items:center;font-size:13px}.rb-ac .bar{display:flex;height:13px;gap:2px}.rb-ac .bar i{display:block;border-radius:2px;min-width:2px}.rb-ac .bar i:last-child{border-radius:2px 5px 5px 2px}.rb-ac b{text-align:right}.rb-ac span{color:var(--text-2)}');
  var WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], BLUE = '#3987e5', GOLD = '#E9A93C';
  function kp(l) { return '<div class="rb-kp">' + l.map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>'; }
  function card(h, sub, body) { return '<section class="rb-c"><h2>' + h + '</h2>' + (sub ? '<p class="rb-sub">' + sub + '</p>' : '') + body + '</section>'; }
  function two(a, b) { return '<div class="rb-two">' + a + b + '</div>'; }
  /* columns with their own number on top: l = [label, value, colour, tip] */
  function columns(el, l, name) {
    if (!el) { return; } var W = el.clientWidth, H = el.getAttribute('data-h') * 1 || 230, b = 24, t = 20, mx = Math.max.apply(null, l.map(function (x) { return x[1]; }).concat(1)), bw = W / l.length, y = function (v) { return t + (1 - v / mx) * (H - t - b); }; if (W < 80) { return; }
    el.innerHTML = '<svg height="' + H + '" role="img" aria-label="' + name + '"><line class="rb-gr" x1="0" x2="' + W + '" y1="' + y(0) + '" y2="' + y(0) + '"/>' + l.map(function (x, i) {
      var w = Math.min(64, bw * 0.68), X = i * bw + (bw - w) / 2, h = y(0) - y(x[1]), c = Math.min(4, h);
      return '<g data-tip="' + x[3] + '"><rect x="' + i * bw + '" y="0" width="' + bw + '" height="' + H + '" fill="transparent"/>' + (h > 0.5 ? '<path d="M' + X + ' ' + y(0) + 'V' + (y(x[1]) + c) + 'q0 -' + c + ' ' + c + ' -' + c + 'H' + (X + w - c) + 'q' + c + ' 0 ' + c + ' ' + c + 'V' + y(0) + 'z" fill="' + x[2] + '"/>' : '') +
        '<text class="k" x="' + (i + 0.5) * bw + '" y="' + (y(x[1]) - 6) + '" text-anchor="middle">' + (x[4] || Number(x[1]).toLocaleString('en-GB')) + '</text><text x="' + (i + 0.5) * bw + '" y="' + (H - 6) + '" text-anchor="middle">' + x[0] + '</text></g>';
    }).join('') + '</svg>';
  }
  function fun(head, gold, D) { return card(head, 'Each mark is a product. Press one to open it.', '<div id="rbFun"></div><div class="rb-lg"><span><i style="background:#E9A93C;transform:rotate(45deg)"></i>Decide now</span><span><i style="border:2px solid #6c8fc4;border-radius:9px"></i>Keep an eye on</span><span><i style="background:#7d8aa3;border-radius:9px"></i>Normal</span><span><i style="background:#199e70;height:3px;vertical-align:middle"></i>Our normal ' + (D.p0 * 100).toFixed(1) + '%</span></div>'); }
  function prod(n, H) { return '<div class="rb-cp">' + H.pic(n.img) + '<div>' + H.go(n.key) + '<small>' + esc(n.acc) + (n.o ? ', order ' + esc(n.o) : '') + '</small></div></div>'; }
  function accounts(L, S, H) { var a = {}; L.forEach(function (n) { a[n.acc] = (a[n.acc] || 0) + 1; }); var k = Object.keys(a).sort(); return k.length < 2 ? '' : '<div class="rb-bx" style="margin-top:8px">' + [''].concat(k).map(function (x) { return H.btn('data-rb-na="' + H.q(x) + '"', x ? esc(x) + ' (' + a[x] + ')' : 'All accounts', (S.na || '') === x); }).join('') + '</div>'; }
  /* the two lists of what is open at this moment: their click boxes change only the list */
  function press(draw) { return function (b, D, H) { var f = b.getAttribute('data-rb-nf'), a = b.getAttribute('data-rb-na'); if (f === null && a === null) { return false; } if (f !== null) { H.S.nf = f; } if (a !== null) { H.S.na = a; } var el = $('rbNow'); if (el) { el.innerHTML = draw(D, H); } return true; }; }

  function lostNow(D, H) {
    var S = H.S, L = D.now.filter(function (n) { return !S.na || n.acc === S.na; }), nc = L.filter(function (n) { return n.came || n.w[0] === 'b'; }).length; if (S.nf === 'came') { L = L.filter(function (n) { return n.came || n.w[0] === 'b'; }); }
    return '<div class="rb-bx">' + H.btn('data-rb-nf=""', 'All open cases', !S.nf) + H.btn('data-rb-nf="came"', 'Marked delivered (' + nc + ')', S.nf === 'came') + '</div>' + accounts(D.now, S, H) +
      (L.length ? '<div class="rb-scr rb-now"><table style="min-width:640px"><thead><tr><th>Opened</th><th>Product</th><th>Sold</th><th>Where the parcel was that day</th><th>Since then</th></tr></thead><tbody>' + L.map(function (n) {
        return '<tr><td class="d">' + H.day(n.at) + '</td><td style="width:42%">' + prod(n, H) + '</td><td style="white-space:nowrap">' + (n.sold ? H.day(n.sold) : '') + '</td><td>' + esc(n.w[1]) + '</td><td>' + (n.came ? '<span class="rb-tg hot">Delivered ' + H.day(n.came) + '</span>' + (n.uk ? '<small>' + esc(n.uk) + '</small>' : '') : n.w[0] === 'b' ? '<span class="rb-tg hot">Was delivered</span>' : '<small>not delivered yet</small>') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="rb-sub" style="margin-top:12px">No open case here.</p>') + (D.open > D.now.length ? '<p class="rb-note">The oldest ' + D.now.length + ' of ' + D.open + ' are shown.</p>' : '');
  }
  function lateNow(D, H) {
    var S = H.S, A = D.now.filter(function (n) { return !S.na || n.acc === S.na; }), L = A.filter(function (n) { return !S.nf || (S.nf === 'buy') === !n.bought; });
    return '<div class="rb-bx">' + [['', 'All (' + A.length + ')'], ['buy', 'Not bought yet (' + A.filter(function (n) { return !n.bought; }).length + ')'], ['sent', 'Bought, no tracking number (' + A.filter(function (n) { return n.bought; }).length + ')']].map(function (x) { return H.btn('data-rb-nf="' + x[0] + '"', x[1], (S.nf || '') === x[0]); }).join('') + '</div>' + accounts(D.now, S, H) +
      (L.length ? '<div class="rb-scr rb-now"><table style="min-width:620px"><thead><tr><th>Waiting</th><th>Product</th><th>Sold</th><th>Bought</th><th>Supplier</th></tr></thead><tbody>' + L.map(function (n) {
        return '<tr><td class="d">' + n.d + '<small>working days</small></td><td style="width:46%">' + prod(n, H) + '</td><td style="white-space:nowrap">' + H.day(n.sold) + '</td><td style="white-space:nowrap">' + (n.placed ? H.day(n.placed) : n.bought ? '<small>day not known</small>' : '<span class="rb-tg hot">Not yet</span>') + '</td><td>' + (n.p ? H.ali(n.p) : '<small>no link</small>') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="rb-sub" style="margin-top:12px">Nothing is waiting too long.</p>') + (D.over > D.now.length ? '<p class="rb-note">The ' + D.now.length + ' longest of ' + D.over + ' are shown.</p>' : '');
  }

  window.RETV = {
    lost: {
      who: { s: 'Not in the UK yet', l: 'In the UK, not delivered', b: 'Already marked delivered', u: 'Not known' }, act: { fix: 'Show a longer delivery time' }, top: 10, young: 35, rate: 'Not-received rate', per: ' per 100',
      sub: 'Buyers report these missing more often than bad luck can explain.', whyHead: 'Where the parcel was when the buyer wrote', supHead: 'Reported not received',
      line: function (p, D, H) { return H.pc(p.r, p.n) + ' reported not received, normal is ' + H.pc(D.R, D.N) + '. ' + p.r + ' of ' + H.num(p.n) + ' orders, ' + H.gbp(p.f) + ' refunded' + (p.open ? ', ' + p.open + ' still open' : '') + '. '; },
      beside: function (p, D, H) { var l = D.now.filter(function (n) { return n.key === p.key; }); return l.length ? '<div><h3>Open now</h3><div class="rb-q">' + l.slice(0, 5).map(function (n) { return '<div><b>' + H.day(n.at) + '</b> ' + esc(n.acc) + (n.o ? ', order ' + esc(n.o) : '') + '. ' + esc(n.came ? 'Delivered ' + H.day(n.came) : n.w[1]) + '</div>'; }).join('') + '</div></div>' : '<div></div>'; },
      shell: function (D, H) {
        return kp([[H.pc(D.R, D.N), 'of orders are reported not received: ' + H.num(D.R) + ' of ' + H.num(D.N)], [D.open, 'cases open at eBay now'], [H.cnt('clear'), 'products need a decision now'], [D.came, 'of the ' + D.R + ' parcels arrived after the buyer wrote']]) +
          '<section class="rb-c" id="rbTop"></section>' + card('Open cases', 'Oldest first. A parcel marked delivered can be answered with its tracking.', '<div id="rbNow">' + lostNow(D, H) + '</div>') +
          two(fun('Which products go missing too often', '', D), card('Where the parcels were', 'On the day the buyer wrote, all ' + D.R + ' cases', D.cause.length ? H.stack(H.tone(D.cause)) + H.reasons(D.cause) : '')) +
          two(card('Not received per 100 orders, by week of order', 'The striped weeks are too young to judge: a buyer often writes after three or four weeks.', '<div id="rbWk"></div>'), card('When buyers write', 'Days from the order to the case', '<div id="rbC1" data-h="250"></div>')) +
          '<details class="rb-c"><summary>How this is counted</summary><ul><li>eBay\u2019s \u201citem not received\u201d cases on orders placed since ' + H.day(D.from) + ' (120 days). Cancelled orders are left out. One order counts once. The same product in several accounts is one product.</li><li>eBay often sends the case without an order number. Then the order is the buyer\u2019s last one of that listing.</li><li>Where the parcel was: from the tracking the portal follows, compared with the day the case was opened.</li><li>\u201cDecide now\u201d: so many would happen by chance less than once in 100 times. Never on fewer than 3 cases.</li></ul></details>';
      },
      charts: function (D) { var n = D.wait.reduce(function (a, x) { return a + x; }, 0) || 1; columns($('rbC1'), ['7 or less', '8 to 14', '15 to 21', '22 to 30', 'over 30'].map(function (t, i) { return [t, D.wait[i], BLUE, t + ' days: ' + D.wait[i] + ' cases, ' + Math.round(D.wait[i] / n * 100) + '%']; }), 'Days from the order to the case'); },
      click: press(lostNow)
    },
    late: {
      who: { s: 'Supplier sent it late', l: 'We bought it late', u: 'Not known' }, act: { fix: 'Buy it sooner' }, top: 100, young: 0, rate: 'Late share', per: '% late',
      sub: 'Their tracking comes late much more often than our normal.', whyHead: 'Why it was late', supHead: 'Late',
      line: function (p, D, H) { return H.pc(p.r, p.n) + ' late, normal is ' + H.pc(D.R, D.N) + '. ' + p.r + ' of ' + H.num(p.n) + ' orders in 30 days' + (p.open ? ', ' + p.open + ' still waiting' : '') + (p.mk ? '. ' + H.num(p.mk) + ' late marks since 21 August' : '') + '. '; },
      beside: function (p) { var b = p.b || [], n = b.reduce(function (a, x) { return a + x; }, 0) || 1, m = Math.max.apply(null, b.concat(1)); return '<div><h3>Working days to the tracking number</h3><div class="rb-rs">' + ['Same day', '1 day', '2 days', '3 days', '4 days', '5 days', '6 or more', 'Still waiting'].map(function (t, i) { return b[i] ? '<span>' + t + '</span><i style="width:' + b[i] / m * 100 + '%;background:' + (i < 3 ? BLUE : GOLD) + '" data-tip="' + b[i] + ' orders, ' + Math.round(b[i] / n * 100) + '%"></i><b>' + b[i] + '</b>' : ''; }).join('') + '</div></div>'; },
      shell: function (D, H) {
        return kp([[H.pc(D.N - D.R, D.N), 'got a tracking number within 2 working days'], [D.over, 'orders are past that now, ' + D.unbought + ' not bought yet'], [D.avg, 'working days on average to the tracking number'], [H.num(D.R), 'late orders in the last 30 days']]) +
          card('Waiting too long now', 'Past the second working day, no tracking number. The longest wait first.', '<div id="rbNow">' + lateNow(D, H) + '</div>') + '<section class="rb-c" id="rbTop"></section>' +
          two(card('How long the tracking number takes', 'Working days after the sale, last 30 days. Gold is late.', '<div id="rbC1" data-h="250"></div>'), card('Who made it late', 'All ' + H.num(D.R) + ' late orders', D.cause.length ? H.stack(H.tone(D.cause)) + H.reasons(D.cause) : '')) +
          two(card('Late orders in every 100, by week of order', '', '<div id="rbWk"></div>'), card('By account', 'Late share: <span style="white-space:nowrap">supplier late (blue),</span> <span style="white-space:nowrap">bought late (amber)</span>', '<div class="rb-ac">' + accs(D, H) + '</div>')) +
          two(fun('Which products are late too often', '', D), card('By day of sale', 'Late orders in every 100', '<div id="rbC2" data-h="300"></div>')) +
          '<details class="rb-c"><summary>How this is counted</summary><ul><li>An order is on time when its first tracking number is uploaded by the end of the second working day after the sale: Monday to Friday, UK time, bank holidays left out. Orders still inside the two days are not counted yet (' + H.num(D.inside) + ' now).</li><li>\u201cWe bought it late\u201d: bought on the second working day after the sale or later, or not bought yet. Otherwise the supplier took the time.</li><li>Last 30 days, by the day of the sale; the weekly graph goes back nine weeks. Cancelled orders are left out.' + (D.untimed || D.bare ? ' Also left out: ' + H.num(D.untimed + D.bare) + ' orders whose tracking was not uploaded through the portal, so its time is not known.' : '') + '</li><li>A product is called from 4 late orders, when its rate is at least a quarter above our normal and bad luck does not explain it.</li><li>The late marks since 21 August stand on each product.</li></ul></details>';
      },
      charts: function (D) {
        var n = D.dist.reduce(function (a, x) { return a + x; }, 0) || 1; columns($('rbC1'), ['same day', '1', '2', '3', '4', '5', '6+'].map(function (t, i) { return [t, D.dist[i], i < 3 ? BLUE : GOLD, (i ? t + (t === '1' ? ' working day: ' : ' working days: ') : 'Same day: ') + D.dist[i] + ' orders, ' + Math.round(D.dist[i] / n * 100) + '%']; }), 'Working days from the sale to the tracking number');
        columns($('rbC2'), [1, 2, 3, 4, 5, 6, 0].map(function (i) { var w = D.wdays[i], r = w[0] ? w[1] / w[0] * 100 : 0; return [WD[i].slice(0, 3), r, BLUE, WD[i] + ': ' + w[1] + ' of ' + w[0] + ' late', Math.round(r) + '%']; }), 'Late share by the day of the sale');
      },
      click: press(lateNow)
    }
  };
  function accs(D, H) { var m = Math.max.apply(null, D.accounts.map(function (a) { return a.n ? a.r / a.n : 0; }).concat(0.01)); return D.accounts.filter(function (a) { return a.n; }).map(function (a) { var w = function (v) { return v / a.n / m * 100; }, o = a.r - a.s - a.l;
    return '<span>' + esc(a.a) + '</span><div class="bar" data-tip="' + H.q(a.a) + ': ' + a.r + ' of ' + H.num(a.n) + ' late. Supplier ' + a.s + ', bought late ' + a.l + (o ? ', not known ' + o : '') + '">' + [[a.s, BLUE], [a.l, '#c98500'], [o, '#7d8aa3']].map(function (x) { return x[0] ? '<i style="width:' + w(x[0]) + '%;background:' + x[1] + '"></i>' : ''; }).join('') + '</div><b>' + H.pc(a.r, a.n) + '</b>'; }).join(''); }
})();

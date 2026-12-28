/* DECISION GRAPHS (28 Dec 2026) — the owner's file "Sell it or skip it, in 16 graphs", drawn as part of the market data
 * of a listing: "every graph we have not integrated yet … shown everywhere the market data already shows, beside the
 * competitor and Terapeak graphs, as part of the same box."
 * The engine works every figure (dgBuild / dgShop in engine/worker.js, on the company calculator and the owner's £3
 * and £2 bars) and sends it inside the decision brief as `dg`. This file only draws:
 *   DG.html(dg)        the graphs of one listing, as cards under three headings (Hunting · Sell or skip · After launch)
 *   DG.shopHtml(shop)  the account's two pictures (1 · winner share, 16 · the whole shop on one page)
 *   DG.wire(el)        the pointer read-out over the marks (one handler for every chart inside el)
 * INFORMATION ONLY: nothing here blocks, prices, pauses or lists anything. A graph with a missing input says NO DATA
 * and names what is missing. Text wears the text colours; the gold line is the listing, grey is the yardstick. */
(function () {
  'use strict';

  VIEW_CSS.push(
    '.dg{margin-top:12px;min-width:0}' +
    '.dg-h{font-size:11.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--gold-a);margin:14px 0 4px;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}' +
    '.dg-h span{letter-spacing:0;text-transform:none;font-weight:600;color:var(--text-3);font-size:11.5px}' +
    '.dg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px;margin-top:8px}' +
    '.dg-grid.pk{grid-auto-rows:2px;row-gap:0;align-items:start}' +
    '.dg-card{border:1px solid var(--gold-line);border-radius:12px;padding:10px 12px;background:var(--panel);min-width:0;display:flex;flex-direction:column;gap:6px;position:relative}' +
    '.dg-card h5{margin:0;font-size:12.5px;font-weight:800;color:var(--text);display:flex;gap:6px;align-items:baseline}' +
    '.dg-card h5 i{font-style:normal;color:var(--gold-a);font-size:11px;font-weight:800;min-width:16px}' +
    '.dg-card h5 em{margin-left:auto;padding-left:8px;font-style:normal;font-size:9.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--text-3);white-space:nowrap;cursor:help}' +
    '.dg-say{font-size:11.5px;color:var(--text-2);font-weight:600;line-height:1.5}' +
    '.dg-no{font-size:11.5px;color:var(--text-3);font-weight:700;line-height:1.5}.dg-no b{color:var(--text-2);letter-spacing:.06em;font-size:10.5px;border:1px solid var(--gold-line);border-radius:6px;padding:1px 6px;margin-right:6px}' +
    '.dg-card.no{opacity:.86}' +
    '.dg-card svg{display:block;width:100%;height:auto;overflow:visible}' +
    '.dg-card svg text{fill:var(--text-3);font-size:10px;font-weight:700;font-family:inherit}.dg-card svg text.v{fill:var(--text);font-weight:800}.dg-card svg text.m{fill:var(--text-2);paint-order:stroke;stroke:var(--panel);stroke-width:3px;stroke-linejoin:round}' +
    '.dg-ax{stroke:var(--gold-line);stroke-width:1;fill:none}.dg-ref{stroke:var(--text-3);stroke-width:1;stroke-dasharray:4 3;fill:none}' +
    '.dg-l1{stroke:var(--gold-a);stroke-width:2;fill:none;stroke-linejoin:round;stroke-linecap:round}.dg-l2{stroke:var(--text-2);stroke-width:2;fill:none;stroke-linejoin:round;stroke-linecap:round}' +
    '.dg-b1{fill:var(--gold-a)}.dg-b2{fill:var(--text-3)}.dg-b3{fill:rgba(212,175,55,.38)}.dg-band{fill:rgba(212,175,55,.12)}.dg-dot{fill:var(--gold-a);stroke:var(--panel);stroke-width:2}.dg-dot2{fill:var(--text-2);stroke:var(--panel);stroke-width:2}' +
    '.dg-hit{fill:transparent;cursor:crosshair}' +
    '.dg-chip{display:inline-block;align-self:flex-start;font-size:10.5px;font-weight:800;border-radius:6px;padding:1px 6px;border:1px solid var(--gold-line);color:var(--text-2);white-space:nowrap}.dg-chip i{font-style:normal;margin-right:4px}' +
    '.dg-chip.ok i{color:var(--ok)}.dg-chip.warn i{color:var(--warn)}.dg-chip.bad i{color:var(--bad)}' +
    '.dg-leg{display:flex;gap:10px;flex-wrap:wrap;font-size:10.5px;color:var(--text-3);font-weight:700}.dg-leg span:before{content:"";display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:5px;vertical-align:middle;background:var(--gold-a)}.dg-leg span.l2:before{background:var(--text-3)}.dg-leg span.l3:before{background:rgba(212,175,55,.38)}.dg-leg span.band:before{height:8px;background:rgba(212,175,55,.3)}.dg-leg span.ref:before{height:0;border-top:1px dashed var(--text-3);background:none}' +
    '.dg-rows{display:grid;gap:5px}.dg-row{display:grid;grid-template-columns:minmax(90px,42%) 1fr auto;gap:8px;align-items:center;font-size:11.5px;color:var(--text-2);font-weight:700}' +
    '.dg-row .t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dg-row .bar{height:8px;border-radius:4px;background:rgba(127,127,127,.14);overflow:hidden}.dg-row .bar i{display:block;height:100%;border-radius:4px;background:var(--gold-a)}.dg-row .bar i.g{background:var(--text-3)}.dg-row b{color:var(--text);font-weight:800;white-space:nowrap}' +
    '.dg-how{font-size:11px;color:var(--text-3)}.dg-how summary{cursor:pointer;font-weight:700}.dg-how div{margin-top:5px;line-height:1.5;color:var(--text-2);font-weight:600}' +
    '.dg-tip{position:fixed;z-index:9999;pointer-events:none;background:var(--bg1,#111);color:var(--text);border:1px solid var(--gold-line-hi,var(--gold-line));border-radius:8px;padding:5px 8px;font-size:11px;font-weight:700;max-width:260px;line-height:1.4;box-shadow:0 6px 18px rgba(0,0,0,.35);display:none}' +
    '.dg-tbl{width:100%;border-collapse:collapse;font-size:11px;margin-top:6px}.dg-tbl td,.dg-tbl th{padding:3px 6px;border-bottom:1px solid var(--gold-line);text-align:left;color:var(--text-2)}.dg-tbl th{color:var(--text-3);font-weight:800}'
  );

  function E(v) { return esc(v == null ? '' : v); }
  function M(v) { var n = Number(v); if (!isFinite(n)) { return '\u2014'; } return (n < 0 ? '\u2212' : '') + '\u00a3' + Math.abs(n).toFixed(2); }
  function N(v, d) { var n = Number(v); return isFinite(n) ? n.toFixed(d == null ? 0 : d) : '\u2014'; }
  function chip(tone, mark, text) { return '<span class="dg-chip ' + tone + '"><i>' + mark + '</i>' + E(text) + '</span>'; }
  function tipA(t) { return ' data-dg-tip="' + E(t) + '"'; }

  /* ---------- small chart builders (SVG, one y axis each) ---------- */
  var W = 300, H = 132, PL = 34, PR = 10, PT = 10, PB = 20;
  function scale(lo, hi, a, b) { var d = (hi - lo) || 1; return function (v) { return a + (v - lo) / d * (b - a); }; }
  function nice(lo, hi) { if (hi <= lo) { hi = lo + 1; } var pad = (hi - lo) * 0.08; return [lo - (lo < 0 || lo - pad > 0 ? pad : 0), hi + pad]; }
  function axis(x0, x1, y0, y1, xt, yt) {
    var h = '<path class="dg-ax" d="M' + x0 + ' ' + y0 + 'V' + y1 + 'H' + x1 + '"/>';
    (xt || []).forEach(function (t) { h += '<text x="' + t[0].toFixed(1) + '" y="' + (y1 + 13) + '" text-anchor="' + (t[2] || 'middle') + '">' + E(t[1]) + '</text>'; });
    (yt || []).forEach(function (t) { h += '<text x="' + (x0 - 5) + '" y="' + (t[0] + 3).toFixed(1) + '" text-anchor="end">' + E(t[1]) + '</text>'; });
    return h;
  }
  function path(pts, sx, sy, xi, yi) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + sx(p[xi]).toFixed(1) + ' ' + sy(p[yi]).toFixed(1); }).join(''); }
  /* lines over a shared x: series = [{ yi, cls, name }], marks = [{ x, label }], refs = [{ y, label }] */
  function lineChart(pts, series, o) {
    o = o || {};
    var xs = pts.map(function (p) { return p[0]; }), ys = [];
    series.forEach(function (s) { pts.forEach(function (p) { if (p[s.yi] != null) { ys.push(p[s.yi]); } }); });
    (o.refs || []).forEach(function (r) { ys.push(r.y); });
    var xr = [Math.min.apply(null, xs), Math.max.apply(null, xs)], d0 = Math.min.apply(null, ys.concat(o.zero ? [0] : [])), d1 = Math.max.apply(null, ys), yr = nice(d0, d1);
    var sx = scale(xr[0], xr[1], PL, W - PR), sy = scale(yr[0], yr[1], H - PB, PT), fx = o.fx || function (v) { return N(v, 0); }, fy = o.fy || function (v) { return N(v, 0); };
    var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + E(o.label || '') + '">' +
      axis(PL, W - PR, PT, H - PB, [[PL, fx(xr[0]), 'start'], [W - PR, fx(xr[1]), 'end']], [[sy(d1), fy(d1)], [sy(d0), fy(d0)]]), lastX = -99;
    (o.refs || []).forEach(function (r) { h += '<path class="dg-ref" d="M' + PL + ' ' + sy(r.y).toFixed(1) + 'H' + (W - PR) + '"/><text x="' + (W - PR) + '" y="' + (sy(r.y) - 3).toFixed(1) + '" text-anchor="end">' + E(r.label) + '</text>'; });
    series.forEach(function (s) { h += '<path class="' + s.cls + '" d="' + path(pts.filter(function (p) { return p[s.yi] != null; }), sx, sy, 0, s.yi) + '"/>'; });
    (o.marks || []).slice().sort(function (a, b) { return a.x - b.x; }).forEach(function (m) {
      if (m.x < xr[0] || m.x > xr[1]) { return; }
      var mx = sx(m.x), low = mx - lastX < 62, anc = low ? (mx > W - 70 ? 'end' : 'start') : (mx > W - 60 ? 'end' : mx < 70 ? 'start' : 'middle'); if (!low) { lastX = mx; }
      h += '<path class="dg-ref" d="M' + mx.toFixed(1) + ' ' + PT + 'V' + (H - PB) + '"/><text class="m" x="' + (mx + (low ? (anc === 'end' ? -4 : 4) : 0)).toFixed(1) + '" y="' + (low ? PT + 11 : PT - 2) + '" text-anchor="' + anc + '">' + E(m.label) + '</text>';
    });
    (o.dots || []).forEach(function (d) { h += '<circle class="' + (d.cls || 'dg-dot') + '" r="4.5" cx="' + sx(d.x).toFixed(1) + '" cy="' + sy(d.y).toFixed(1) + '"' + tipA(d.tip || '') + '/>'; });
    /* the pointer read-out: one thin band a point */
    var bw = (W - PL - PR) / Math.max(1, pts.length - 1);
    pts.forEach(function (p) { var t = (o.tip ? o.tip(p) : fx(p[0]) + ': ' + series.map(function (s) { return (s.name ? s.name + ' ' : '') + fy(p[s.yi]); }).join(' \u00b7 ')); h += '<rect class="dg-hit" x="' + (sx(p[0]) - bw / 2).toFixed(1) + '" y="' + PT + '" width="' + bw.toFixed(1) + '" height="' + (H - PB - PT) + '"' + tipA(t) + '/>'; });
    return h + '</svg>';
  }
  /* upright bars on a baseline: items = [{ v, tip, cls }] */
  function barChart(items, o) {
    o = o || {};
    var vs = items.map(function (i) { return i.v; }).concat((o.refs || []).map(function (r) { return r.y; })).concat(o.band || []), d1 = Math.max.apply(null, vs.concat([0])), yr = nice(Math.min.apply(null, vs.concat([0])), d1);
    var sy = scale(yr[0], yr[1], H - PB, PT), n = items.length, bw = (W - PL - PR) / n, fy = o.fy || function (v) { return N(v, 0); };
    var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + E(o.label || '') + '">' + axis(PL, W - PR, PT, H - PB, o.xt || [], [[sy(d1), fy(d1)], [sy(0), fy(0)]]);
    if (o.band) { h += '<rect class="dg-band" x="' + PL + '" y="' + sy(o.band[1]).toFixed(1) + '" width="' + (W - PL - PR) + '" height="' + Math.max(0, sy(o.band[0]) - sy(o.band[1])).toFixed(1) + '"/>'; }
    items.forEach(function (it, i) {
      var y0 = sy(0), y1 = sy(it.v), x = PL + i * bw + Math.min(2, bw * 0.15), w = Math.max(1, bw - Math.min(4, bw * 0.3));
      h += '<rect class="' + (it.cls || 'dg-b1') + '" rx="' + Math.min(3, w / 2) + '" x="' + x.toFixed(1) + '" y="' + Math.min(y0, y1).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(1, Math.abs(y1 - y0)).toFixed(1) + '"/>' +
        '<rect class="dg-hit" x="' + (PL + i * bw).toFixed(1) + '" y="' + PT + '" width="' + bw.toFixed(1) + '" height="' + (H - PB - PT) + '"' + tipA(it.tip || '') + '/>';
    });
    (o.refs || []).forEach(function (r) { h += '<path class="dg-ref" d="M' + PL + ' ' + sy(r.y).toFixed(1) + 'H' + (W - PR) + '"/><text x="' + (W - PR) + '" y="' + (sy(r.y) - 3).toFixed(1) + '" text-anchor="end">' + E(r.label) + '</text>'; });
    return h + '</svg>';
  }
  /* dots on two axes with two gate lines */
  function scatter(pts, o) {
    var tx = o.root ? function (v) { return Math.sqrt(Math.max(0, v)); } : function (v) { return v; };
    var xs = pts.map(function (p) { return p.x; }).concat([o.gx || 0]), ys = pts.map(function (p) { return p.y; }).concat([o.gy || 0]);
    var x0 = Math.min.apply(null, xs.concat([0])), x1m = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys.concat([0])), y1m = Math.max.apply(null, ys), yr = nice(y0, y1m);
    /* the root scale spreads the many small sellers out; the gate never sits on the edge, so the names right of it have room */
    if (o.root && o.gx != null) { x1m = Math.max(x1m, o.gx * 1.6); }
    var xr = o.root ? [0, tx(x1m) * 1.02] : nice(x0, x1m);
    var sxr = scale(xr[0], xr[1], PL, W - PR), sx = function (v) { return sxr(tx(v)); }, sy = scale(yr[0], yr[1], H - PB, PT), fx = o.fx || function (v) { return N(v, 0); }, fy = o.fy || function (v) { return N(v, 0); };
    var xt = [], yt = [], gyp = o.gy != null && o.gyl ? sy(o.gy) : null;
    if (o.root) {
      /* numbered ticks say the axis is not even: the gate first, then the round figures that do not touch a label already there */
      var used = [], put = function (v, label) { var px = sx(v); if (used.some(function (u) { return Math.abs(u - px) < 24; })) { return; } used.push(px); xt.push([px, label, px < PL + 8 ? 'start' : 'middle']); };
      if (o.gx != null && o.gxl) { put(o.gx, o.gxl + (o.xn ? ' ' + o.xn : '')); }
      [0, 1, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].forEach(function (v) { if (v <= x1m) { put(v, String(v)); } });
    } else { xt = [[sx(x0), fx(x0), 'start'], [sx(x1m), fx(x1m) + (o.xn ? ' ' + o.xn : ''), 'end']]; }
    [[sy(y1m), fy(y1m)], [sy(y0), fy(y0)]].forEach(function (t) { if (gyp == null || Math.abs(t[0] - gyp) >= 10) { yt.push(t); } });
    var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + E(o.label || '') + '">' + axis(PL, W - PR, PT, H - PB, xt, yt);
    if (o.root) { xt.forEach(function (t) { h += '<path class="dg-ax" d="M' + t[0].toFixed(1) + ' ' + (H - PB) + 'v3"/>'; }); }
    if (o.gx != null) { h += '<path class="dg-ref" d="M' + sx(o.gx).toFixed(1) + ' ' + PT + 'V' + (H - PB) + '"/>'; }
    if (o.gy != null) { h += '<path class="dg-ref" d="M' + PL + ' ' + sy(o.gy).toFixed(1) + 'H' + (W - PR) + '"/>'; }
    if (o.slope) { var x1 = xr[1], y1 = o.slope(x1); if (y1 > yr[1]) { y1 = yr[1]; x1 = o.slopeInv(y1); } h += '<path class="dg-ref" d="M' + sx(0).toFixed(1) + ' ' + sy(0).toFixed(1) + 'L' + sx(x1).toFixed(1) + ' ' + sy(y1).toFixed(1) + '"/>'; }
    if (!o.root && o.gxl && o.gx != null) { h += '<text x="' + sx(o.gx).toFixed(1) + '" y="' + (H - PB + 13) + '" text-anchor="middle">' + E(o.gxl) + '</text>'; }
    if (gyp != null) { h += '<text x="' + (PL - 5) + '" y="' + (gyp + 3).toFixed(1) + '" text-anchor="end">' + E(o.gyl) + '</text>'; }
    pts.forEach(function (p) { h += '<circle class="' + (p.cls || 'dg-dot') + '" r="' + (p.r || 4) + '" cx="' + sx(p.x).toFixed(1) + '" cy="' + sy(p.y).toFixed(1) + '"' + tipA(p.tip || '') + '/>'; });
    /* corner names: the left-hand ones sit against the gate line, clear of the crowd of small sellers at the axis */
    (o.notes || []).forEach(function (n) { var gl = !n.right && o.gx != null && o.corner; h += '<text class="m" x="' + (n.right ? W - PR - 3 : gl ? sx(o.gx) - 5 : PL + 4).toFixed(1) + '" y="' + (n.top ? PT + 9 : H - PB - 5) + '" text-anchor="' + (n.right || gl ? 'end' : 'start') + '">' + E(n.t) + '</text>'; });
    return h + '</svg>';
  }
  function rows(list, max, fmt) {
    var top = max || Math.max.apply(null, list.map(function (r) { return Math.abs(r[1]); }).concat([0.0001]));
    return '<div class="dg-rows">' + list.map(function (r) { return '<div class="dg-row"><span class="t" title="' + E(r[0]) + '">' + E(r[0]) + '</span><span class="bar"><i class="' + (r[3] ? 'g' : '') + '" style="width:' + Math.max(1, Math.min(100, Math.abs(r[1]) / top * 100)).toFixed(1) + '%"></i></span><b>' + E(fmt ? fmt(r[1], r) : r[1]) + '</b></div>'; }).join('') + '</div>';
  }
  function legend(items) { return '<div class="dg-leg">' + items.map(function (i) { return '<span class="' + (i[1] || '') + '">' + E(i[0]) + '</span>'; }).join('') + '</div>'; }
  function how(text) { return '<details class="dg-how"><summary title="click to read">\u24d8 How it is worked</summary><div>' + E(text) + '</div></details>'; }

  /* ---------- one card a graph ---------- */
  var DRAW = {
    water: function (g) {
      var gs = g.gate_sold, gt = g.gate_str / 100, slope = function (x) { return x * gt / (1 - gt); };
      return (g.pass ? chip('ok', '\u2713', 'passes both gates') : chip('warn', '!', 'under a gate')) +
        scatter([{ x: g.active, y: g.sold30, tip: g.sold30 + ' sold in 30 days \u00b7 ' + g.active + ' listings \u00b7 ' + g.str + '% sell-through' }],
          { gy: gs, slope: slope, slopeInv: function (y) { return y * (1 - gt) / gt; }, xn: 'listings', label: 'sold in 30 days against live listings', notes: [{ t: 'more sold \u2191  fewer listings \u2190', top: 1 }] }) +
        legend([['this keyword', ''], [g.gate_sold + ' sold and ' + g.gate_str + '% sell-through', 'ref']]) +
        how('Sell-through = sold in 30 days \u00f7 (sold in 30 days + live listings). Sold comes from Terapeak for the keyword, the listings from eBay UK. The two gates are the file\u2019s starting values.');
    },
    crowd: function (g) {
      return (g.war ? chip('bad', '\u2715', 'price war') : chip('ok', '\u2713', 'gap ' + g.gap + '%')) +
        rows(g.prices.map(function (p, i) { return [i === 0 ? 'Lowest delivered price' : i === 1 ? 'Second lowest' : 'Seller ' + (i + 1), p, 0, i > 1]; }).concat(g.ours ? [['Our price', g.ours, 0, 1]] : []), 0, function (v) { return M(v); }) +
        how('The gap between the cheapest and the second cheapest delivered price (price + postage) among the sellers of this same product that were read. Under ' + g.war_gap + '% is marked a price war: the file\u2019s starting value.');
    },
    life: function (g) {
      return g.rows.map(function (r) { return '<div>' + (r.state === 'rising' ? chip('ok', '\u2191', 'rising ' + r.g + '%') : r.state === 'falling' ? chip('bad', '\u2193', 'falling ' + Math.abs(r.g) + '%') : chip('warn', '\u2192', 'flat ' + (r.g >= 0 ? '+' : '\u2212') + Math.abs(r.g) + '%')) + ' <span class="dg-say">' + E(r.label) + '</span></div>' +
        rows([['30 days before', r.prev, 0, 1], ['Last 30 days', r.now]], Math.max(r.prev, r.now), function (v) { return v + ' sold'; }); }).join('') +
        how('Month on month: last 30 days \u00f7 the 30 days before. ' + g.rise + '% up or more is rising, ' + g.fall + '% down or more is falling (the file\u2019s starting values). The year-on-year life cycle is in the brief above.');
    },
    rating: function (g) {
      var x = function (v) { return 20 + (Math.max(1, Math.min(5, v)) - 1) / 4 * 260; };
      return (g.state_r === 'best' ? chip('ok', '\u2713', 'in the sweet spot') : g.state_r === 'unproven' ? chip('warn', '!', 'unproven') : g.state_r === 'low' ? chip('bad', '\u2715', 'under ' + g.star_min) : chip('ok', '\u2713', 'over ' + g.star_top + ', many reviews')) +
        '<svg viewBox="0 0 300 46" role="img" aria-label="star rating"><rect class="dg-band" x="' + x(g.star_min) + '" y="12" width="' + (x(g.star_top) - x(g.star_min)) + '" height="14" rx="3"/><path class="dg-ax" d="M20 19H280"/>' +
        [1, 2, 3, 4, 5].map(function (s) { return '<text x="' + x(s) + '" y="40" text-anchor="middle">' + s + '\u2605</text>'; }).join('') +
        '<circle class="dg-dot" r="5.5" cx="' + x(g.stars) + '" cy="19"' + tipA(g.stars.toFixed(1) + ' stars' + (g.reviews != null ? ' \u00b7 ' + g.reviews + ' reviews' : '')) + '/></svg>' +
        how('Products rated ' + g.star_min + ' to ' + g.star_top + ' sell best; a perfect score with under ' + g.few + ' reviews is unproven, not better (the file\u2019s starting values). The rating is read from ' + (g.src || 'the supplier') + '.');
    },
    money: function (g) {
      var run = 0, items = g.steps.map(function (s) {
        var v = s[1], from = s[2] === 'out' ? run + v : 0, to = s[2] === 'out' ? run : v; if (s[2] === 'start') { run = v; } else if (s[2] === 'out') { run += v; }
        return { name: s[0], v: v, lo: Math.min(from, to), hi: Math.max(from, to), kind: s[2] };
      });
      var top = Math.max.apply(null, items.map(function (i) { return i.hi; })), bot = Math.min.apply(null, items.map(function (i) { return i.lo; }).concat([0]));
      var sy = scale(bot, top * 1.04, H - PB - 12, PT), n = items.length, bw = (W - 8) / n;
      var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="money steps"><path class="dg-ax" d="M4 ' + sy(0).toFixed(1) + 'H' + (W - 4) + '"/>';
      items.forEach(function (it, i) {
        var x = 4 + i * bw + 3, w = bw - 6, y = sy(it.hi), hh = Math.max(1.5, sy(it.lo) - sy(it.hi));
        h += '<rect class="' + (it.kind === 'out' ? 'dg-b2' : it.kind === 'end' ? 'dg-b1' : 'dg-b3') + '" rx="3" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + hh.toFixed(1) + '"' + tipA(it.name + ': ' + M(it.v)) + '/>' +
          '<text class="v" x="' + (x + w / 2).toFixed(1) + '" y="' + (y - 3).toFixed(1) + '" text-anchor="middle">' + E(M(Math.abs(it.v))) + '</text>' +
          '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + E(it.name.split(/[ ,]/)[0]) + '</text>';
      });
      return (g.band === 'pays' ? chip('ok', '\u2713', 'pays the bar') : g.band === 'idea' ? chip('warn', '!', 'an idea') : chip('bad', '\u2715', g.band === 'loss' ? 'a loss' : 'under the idea line')) + h + '</svg>' +
        '<table class="dg-tbl">' + g.steps.map(function (s) { return '<tr><td>' + E(s[0]) + '</td><td style="text-align:right"><b>' + M(s[1]) + '</b></td></tr>'; }).join('') + '</table>';
    },
    lever: function (g) { return rows(g.rows.map(function (r) { return [r[0], r[1], 0, r[1] < 0]; }), 0, function (v) { return (v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(1) + 'p'; }) + how('Pence more profit an order for each lever moved 1% in our favour, at today\u2019s sales. The per-order fee is held at the listed price\u2019s. Before raising a price, look at the profit hill: sales may drop.'); },
    hill: function (g) {
      var two = !!g.two, ser = [{ yi: 1, cls: 'dg-l1', name: two ? 'advert cost a sale kept' : 'profit a day' }].concat(two ? [{ yi: 2, cls: 'dg-l2', name: 'daily advert spend kept' }] : []);
      return lineChart(g.pts, ser, { fx: function (v) { return M(v); }, fy: function (v) { return M(v); }, zero: 1, label: 'profit a day by price', marks: [{ x: g.now, label: 'now' }].concat(g.their ? [{ x: g.their, label: 'their price' }] : []),
        dots: [{ x: g.best_a[0], y: g.best_a[1], tip: 'best at ' + M(g.best_a[0]) + ': ' + M(g.best_a[1]) + ' a day' }].concat(two && g.best_b ? [{ x: g.best_b[0], y: g.best_b[1], cls: 'dg-dot2', tip: 'best at ' + M(g.best_b[0]) + ': ' + M(g.best_b[1]) + ' a day' }] : []) }) +
        (two ? legend([['advert cost of each sale stays the same', ''], ['daily advert spend stays the same', 'l2']]) : '') +
        how('Sales at a price p = today\u2019s ' + g.units_day + ' a day \u00d7 (p \u00f7 today\u2019s price) to the power \u2212' + g.e + ' (' + g.e + ' is the average of 1,851 measured cases, the file\u2019s starting value; a crowded product reacts more). Taken from: ' + (g.units_src || 'sales a day') + '. Never a reason to change a price by itself: a test of one small step.');
    },
    risk: function (g) {
      var items = g.bins.map(function (v, i) { var a = g.lo + i * g.step, b = a + g.step; return { v: v, cls: (a + b) / 2 >= g.pay ? 'dg-b1' : (a + b) / 2 >= g.idea ? 'dg-b3' : 'dg-b2', tip: M(a) + ' to ' + M(b) + ': ' + v + '% of tries' }; });
      return (g.verdict === 'list' ? chip('ok', '\u2713', g.p_pay + '% reach ' + M(g.pay)) : g.verdict === 'test' ? chip('warn', '!', g.p_pay + '%: a small test') : g.verdict === 'idea' ? chip('warn', '!', g.p_idea + '% hold ' + M(g.idea) + ': an idea') : chip('bad', '\u2715', g.p_pay + '%: fragile')) +
        barChart(items, { fy: function (v) { return N(v, 0) + '%'; }, label: 'share of tries by profit an order', xt: [[PL, M(g.lo), 'start'], [W - PR, M(g.hi), 'end']] }) +
        legend([[M(g.pay) + ' or more', ''], [M(g.idea) + ' to ' + M(g.pay), 'l3'], ['under ' + M(g.idea), 'l2']]) +
        how(Number(g.tries).toLocaleString('en-GB') + ' tries. Each moves the price \u22128% to +2%, the supplier cost \u221210% to +25%, the advert cost \u221240% to +60%' + (g.prob != null ? ' and the problem orders (' + g.prob + '% of sales refunded, ' + g.prob_src + ') from half to double; a problem order loses the item and its advert' : '') + '. ' + g.list + '% or more: holds; ' + g.test + ' to ' + g.list + '%: a small test; under ' + g.test + '%: fragile, unless ' + g.list + '% or more of the tries hold ' + M(g.idea) + ', which is an idea. The ranges and the lines are the file\u2019s starting values: use them to compare products.');
    },
    speed: function (g) {
      return lineChart(g.pct.map(function (v, i) { return [i + 1, v]; }), [{ yi: 1, cls: 'dg-l1', name: '' }], { fx: function (v) { return 'day ' + N(v, 0); }, fy: function (v) { return N(v, 0) + '%'; }, zero: 1, label: 'share of parcels delivered by day', marks: [{ x: 7, label: '7 days' }] }) +
        rows([1, 2, 3].map(function (d) { return [d + ' day' + (d > 1 ? 's' : '') + ' faster', d * g.speed_pct]; }), 0, function (v) { return '+' + v.toFixed(2) + '% sales'; }) +
        how('The line: of this listing\u2019s ' + g.parcels + ' parcels in the tracking page\u2019s ' + (g.window ? g.window + '-day ' : '') + 'window, the share delivered by each day. The bars: one study (a US clothing shop) found about ' + g.speed_pct + '% more sales for each day faster. Not proven for our delivery times: a number to test.');
    },
    roas: function (g) {
      var dots = g.need_pay != null ? [{ x: g.cost, y: Math.min(25, g.need_pay), tip: 'this listing: supplier ' + M(g.cost) + ', needs ROAS ' + g.need_pay }] : [];
      var lines = [['Needed for ' + M(g.pay), g.need_pay], ['Needed for ' + M(g.idea), g.need_idea], ['Break-even', g.even]].filter(function (r) { return r[1] != null; }).concat(g.total != null ? [['All sales \u00f7 click spend, 30 days', g.total, 0, 1]] : []).concat(g.ad_only != null ? [['Advert-credited sales \u00f7 click spend', g.ad_only, 0, 1]] : []);
      return (g.need_pay == null ? chip('bad', '\u2715', 'cannot keep ' + M(g.pay) + ' on clicks') : g.total != null ? (g.total >= g.need_pay ? chip('ok', '\u2713', 'its ' + g.total + ' is above the ' + g.need_pay + ' it needs') : chip('warn', '!', 'its ' + g.total + ' is under the ' + g.need_pay + ' it needs')) : chip('warn', '!', 'needs ROAS ' + g.need_pay)) +
        (g.curve.length > 2 ? lineChart(g.curve, [{ yi: 1, cls: 'dg-l1', name: 'ROAS needed' }], { fx: function (v) { return M(v); }, fy: function (v) { return v >= 25 ? '25+' : N(v, 0); }, zero: 1, label: 'ROAS needed by supplier cost', dots: dots, tip: function (p) { return 'supplier ' + M(p[0]) + ': ROAS ' + p[1] + ' needed' + (p[1] >= 25 ? ' or more' : ''); } }) : '') +
        rows(lines, 0, function (v) { return String(v); }) +
        how('ROAS needed = sell price \u00f7 (profit before any click \u2212 the bar). The curve shows it for every supplier cost at this price: as the cost rises the needed ROAS climbs fast. The dashboard\u2019s ROAS counts only the sales eBay credits to adverts and looks worse; both are shown.');
    },
    luck: function (g) {
      var low = g.target_low != null ? g.target_low : g.target, one = g.one_in_low != null ? g.one_in_low : g.one_in, v = g.verdict || (g.kill ? 'product' : 'wait');
      var chips = { ok: ['ok', '\u2713', 'inside what luck allows'], idea: ['warn', '!', 'supports ' + M(low) + ', not ' + M(g.target)], advert: ['warn', '!', 'the advert does not earn ' + M(low)], product: ['bad', '\u2715', 'more likely the product'], cap: ['bad', '\u2715', 'the test cap is spent'], wait: ['ok', '\u2713', g.luck + '%: still luck'] }, c = chips[v] || chips.wait;
      return chip(c[0], c[1], c[2]) +
        lineChart(g.curve, [{ yi: 1, cls: 'dg-l1', name: '' }], { fx: function (v) { return N(v, 0) + ' clicks'; }, fy: function (v) { return N(v, 0) + '%'; }, zero: 1, label: 'chance a good product still has no sale, by clicks', marks: [{ x: g.clicks, label: 'now' }].concat(g.judge !== g.clicks ? [{ x: g.judge, label: 'judge' }] : []),
          refs: [{ y: g.kill_pct, label: g.kill_pct + '%' }], tip: function (p) { return p[0] + ' clicks: a product good enough for ' + M(low) + ' still has no sale ' + p[1] + '% of the time'; } }) +
        rows([['Clicks so far', g.clicks], ['Click spend', g.spend], ['Advert sales', g.sales]].concat(g.sale_cost != null ? [['Click cost a sale', g.sale_cost, 0, 1]] : []), 0, function (v, r) { return r[0] === 'Click spend' || r[0] === 'Click cost a sale' ? M(v) : String(v); }) +
        how('A product good enough to keep ' + M(low) + ' needs 1 sale in every ' + one + ' clicks at ' + M(g.click_price) + ' a click' + (low !== g.target ? ' (' + M(g.target) + ' needs 1 in every ' + g.one_in + ')' : '') + ': the click price \u00f7 what an order leaves before any click less the bar. The line is the chance that such a product still has no sale after so many clicks. With no advert sale it is marked when that chance is under ' + g.kill_pct + '%, or when ' + M(g.cap) + ' is spent. With advert sales the same sum counts them, and it speaks of the click advert only: sales that came without an advert are not counted (graph 11 counts both). All days with a click advert are added together (' + g.days + '). The file\u2019s starting values; nothing is paused by this.');
    },
    next: function (g) {
      return (g.even == null ? '' : g.marginal >= g.even ? chip('ok', '\u2713', 'the last pound stood for ' + g.marginal) : chip('warn', '!', 'the last pound stood for ' + g.marginal)) +
        rows([['Advert spend, week before', g.spend1, 0, 1], ['Advert spend, last week', g.spend2], ['All sales, week before', g.rev1, 0, 1], ['All sales, last week', g.rev2]], 0, function (v) { return M(v); }) +
        rows([['The ' + (g.up ? 'extra' : 'saved') + ' pound', g.marginal]].concat(g.avg != null ? [['Average of the week', g.avg, 0, 1]] : []).concat(g.even != null ? [['Break-even', g.even, 0, 1]] : []), 0, function (v) { return String(v); }) +
        how('(All sales last week \u2212 all sales the week before) \u00f7 (advert spend last week \u2212 the week before), free and paid sales together. A good average can hide a bad last pound. Two weeks are a short record: weigh it with graph 14.');
    },
    signal: function (g) {
      var items = g.days.map(function (d) { return { v: d[1], tip: d[0].split('-').reverse().join('/') + ': ' + d[1] + ' sold', cls: 'dg-b1' }; });
      return (g.alert ? chip('bad', '\u2715', 'a real drop') : g.rise ? chip('ok', '\u2713', 'a real rise') : g.last < g.low ? chip('warn', '!', 'one period under the band') : chip('ok', '\u2713', 'inside the band')) +
        barChart(items, { band: [g.low_day, g.high_day], fy: function (v) { return N(v, 0); }, label: 'units sold a day', xt: [[PL, g.days[0][0].split('-').reverse().join('/'), 'start'], [W - PR, g.days[g.days.length - 1][0].split('-').reverse().join('/'), 'end']] }) +
        legend([['units sold that day', ''], ['where about 19 days in 20 fall by luck', 'band']]) +
        rows([[(g.from === 'prev' ? 'Usual = period before' : 'Usual in ' + g.win + ' days'), g.usual, 0, 1], ['Lowest that is still normal', g.low, 0, 1]].concat(g.from === 'prev' ? [] : [['The period before', g.prev]]).concat([['The last period', g.last]]), 0, function (v) { return String(v); }) +
        how('The band is the usual figure \u00b1 2 \u00d7 its square root. The period is ' + g.win + ' days: long enough for about 16 sales. Marked a real drop only when two periods running fall under the band (a real rise when two running are above it). The usual figure comes from the 28 days before those two periods; when nothing sold in them, the period before stands in and one period alone is never called a drop. Days out of stock are not known day by day and are not left out, so read a drop beside the stock.');
    },
    rep: function (g) {
      return (g.worse ? chip('bad', '\u2715', 'over ' + g.times + '\u00d7 the account') : chip('ok', '\u2713', 'in line with the account')) +
        rows([['This listing', g.own], ['The account', g.acct, 0, 1]], 0, function (v) { return v + '% refunded'; }) +
        how('Refunded money \u00f7 sales money over ' + g.days + ' days, this listing (' + g.orders + ' orders) against its account. Marked when the listing has ' + g.min_orders + ' orders or more and over ' + g.times + ' times the account\u2019s share (starting values). Positive feedback \u00f7 orders, not-as-described cases and late delivery are not held per listing by the portal yet: NO DATA for those.');
    }
  };
  var STAGES = [['hunt', 'Hunting', 'is there real demand, and room for one more seller?'], ['sell', 'Sell or skip', 'does it leave the bar, even when things go a bit wrong?'], ['after', 'After launch', 'real growth, bad luck, or a product to stop?']];

  /* S = the card's stage [key, name, its question]: a small tag at the end of the title line, the question on hover */
  function card(g, S) {
    var head = '<h5><i>' + g.n + '</i>' + E(g.name) + (S ? '<em title="' + E(S[1] + ': ' + S[2]) + '">' + E(S[1]) + '</em>' : '') + '</h5>';
    if (g.state !== 'ok' || !DRAW[g.k]) { return '<div class="dg-card no">' + head + '<div class="dg-no"><b>NO DATA</b>' + E('Needs ' + (g.need || 'more data') + '.') + '</div></div>'; }
    var body = ''; try { body = DRAW[g.k](g); } catch (e) { body = '<div class="dg-no">This graph could not be drawn on this screen.</div>'; }
    return '<div class="dg-card">' + head + '<div class="dg-say">' + E(g.say || '') + '</div>' + body + '</div>';
  }
  /* each card takes its own height and the next one closes up under it: in rows of equal height a short card stood half
     empty beside a tall one (measured on a real listing: the run is a quarter shorter). A card that opens, closes or
     changes width is measured again by the browser's own watcher; without it the plain rows stay. */
  function pack(root) {
    if (!root || !root.querySelectorAll || typeof ResizeObserver === 'undefined') { return; }
    Array.prototype.forEach.call(root.querySelectorAll('.dg-grid:not(.pk)'), function (g) {
      var ro = new ResizeObserver(function (es) {
        es.forEach(function (e) { var hh = e.target.offsetHeight; if (hh) { e.target.style.gridRowEnd = 'span ' + Math.ceil((hh + 10) / 2); } });
      });
      g.classList.add('pk');
      Array.prototype.forEach.call(g.children, function (c) { ro.observe(c); });
    });
  }
  function html(dg) {
    if (!dg || !dg.list || !dg.list.length) { return ''; }
    var at = dg.at || {}, n = dg.list.filter(function (g) { return g.state === 'ok'; }).length;
    var basis = at.S ? 'sums at ' + M(at.S) + ' (' + (at.S_src || 'the price') + ')' + (at.cost ? ', supplier ' + M(at.cost) : ', no supplier cost on record') + (at.cpc != null ? ', adverts ' + M(at.cpc) + ' an order' + (at.ad_rate ? ' + ' + N(at.ad_rate, 1) + '% General' : '') + ' (' + (at.cpc_src || '') + ')' : '') : 'no price to work the sums at yet';
    var h = '<div class="dg"><div class="dg-h">Decision graphs <span>' + n + ' of ' + dg.list.length + ' drawn \u00b7 information only \u00b7 the bars: ' + M(dg.pay) + ' pays, ' + M(dg.idea) + ' is an idea \u00b7 ' + E(basis) + '</span></div>';
    /* 28 Dec 2026, night (owner: "the graphs sit next to each other; the empty space wastes room and breaks the flow"):
       ONE RUN OF CARDS. Each stage used to open a block of its own, so a stage of five left one card alone in a row
       with three empty places beside it. The stage is now a small tag on its card; the graphs that are drawn come
       first, in their own order, and the ones that say NO DATA close the run, so no drawn graph sits beside a hole. */
    var stageOf = {}; STAGES.forEach(function (S) { stageOf[S[0]] = S; });
    var isDrawn = function (g) { return g.state === 'ok' && !!DRAW[g.k]; };
    var run = dg.list.filter(isDrawn).concat(dg.list.filter(function (g) { return !isDrawn(g); }));
    h += '<div class="dg-grid">' + run.map(function (g) { return card(g, stageOf[g.stage]); }).join('') + '</div>';
    return h + '<details class="dg-how" style="margin-top:8px" data-keep="dg-rules"><summary title="click to read">\u24d8 Rules of the decision graphs</summary><div>' +
      E('The tag on a card is its stage: ' + STAGES.map(function (S) { return S[1] + ' (' + S[2] + ')'; }).join(', ') + '. The graphs that are drawn come first; the ones with no data close the run. ') +
      E('From the file \u201cSell it or skip it, in 16 graphs\u201d. Every sum is the company calculator\u2019s; the bars are ' + M(dg.pay) + ' (pays) and ' + M(dg.idea) + ' (an idea). The graphs inform: nothing is blocked, paused, priced or listed by them. A graph with a missing input says NO DATA and names what is missing; nothing is filled in from a guess. The thresholds the file calls starting points are settings Management can change (rows named dg_\u2026). Graphs 1 and 16 belong to a whole account and are on the Marketing strategy page.' + (dg.fee ? '' : ' The advert graphs (11 to 13) are shown to Management.')) + '</div></details></div>';
  }
  /* the account's two pictures */
  function shopHtml(shop) {
    if (!shop) { return ''; }
    var h = '<div class="dg"><div class="dg-grid">', w = shop.winner, m = shop.map;
    h += '<div class="dg-card' + (w ? '' : ' no') + '"><h5><i>1</i>Winner share</h5>' + (w ? '<div class="dg-say">' + E(w.say) + '</div>' +
      rows([['Best 1% (' + w.top1.n + ')', w.top1.share], ['Best 10% (' + w.top10.n + ')', w.top10.share], ['The other 90% (' + w.rest.n + ')', w.rest.share, 0, 1]], 100, function (v) { return v + '% of profit'; }) +
      '<table class="dg-tbl"><tr><th>The five that bring most</th><th style="text-align:right">30 days</th></tr>' + w.top.map(function (t) { return '<tr><td>' + E(t.t) + '</td><td style="text-align:right"><b>' + M(t.m) + '</b></td></tr>'; }).join('') + '</table>' +
      how('Each listing\u2019s profit an order at full price (after its adverts) \u00d7 the units it sold in 30 days. Listings with no supplier cost on record are left out (' + (shop.n - shop.known) + ' here).')
      : '<div class="dg-no"><b>NO DATA</b>Needs the supplier cost of the listings that sell.</div>') + '</div>';
    if (m) {
      var cls = { scale: 'dg-dot', fix: 'dg-dot2', push: 'dg-dot', stop: 'dg-dot2' }, name = { scale: 'Scale', fix: 'Fix', push: 'Push', stop: 'Stop' };
      h += '<div class="dg-card"><h5><i>16</i>The whole shop on one page</h5><div class="dg-say">' + E(m.say) + '</div>' +
        scatter(m.pts.map(function (p) { return { x: p[0], y: Math.max(-2, Math.min(8, p[1])), r: 3, cls: cls[p[4]], tip: name[p[4]] + ' \u00b7 ' + p[3] + ' \u00b7 ' + p[0] + ' sold \u00b7 ' + M(p[1]) + ' an order' }; }),
          { gx: m.line_sold, gy: m.line_profit, gxl: String(m.line_sold), gyl: M(m.line_profit), corner: 1, root: 1, xn: 'sold', fy: function (v) { return M(v); }, label: 'profit an order against units sold in 30 days', notes: [{ t: 'Push', top: 1 }, { t: 'Scale', top: 1, right: 1 }, { t: 'Stop' }, { t: 'Fix', right: 1 }] }) +
        rows([['Scale: sells and pays', m.count.scale], ['Fix: sells, pays little', m.count.fix, 0, 1], ['Push: pays, few see it', m.count.push], ['Stop: neither', m.count.stop, 0, 1]], 0, function (v) { return v + ' listings'; }) +
        how('Across: units sold in 30 days, the line at ' + m.line_sold + '; the axis is stretched at the low end (a square-root scale) so the many small sellers do not sit on top of each other. Up: profit an order at full price after adverts, the line at ' + M(m.line_profit) + '. Dots above ' + M(8) + ' or under ' + M(-2) + ' are drawn at the edge. Scale: give it budget. Fix: supplier or price. Push: title and adverts. Stop: neither. Information only: nothing is ended or paused by this picture.') + '</div>';
    }
    return h + '</div></div>';
  }
  /* one pointer read-out for every mark inside root */
  var TIP = null;
  function wire(root) {
    pack(root);   /* every time: a repaint of the same place brings new cards */
    if (!root || root.__dgWired) { return; }
    root.__dgWired = true;
    root.addEventListener('mousemove', function (e) {
      var t = e.target && e.target.getAttribute ? e.target.getAttribute('data-dg-tip') : null;
      if (!TIP) { TIP = document.createElement('div'); TIP.className = 'dg-tip'; document.body.appendChild(TIP); }
      if (!t) { TIP.style.display = 'none'; return; }
      TIP.textContent = t; TIP.style.display = 'block';
      var x = e.clientX + 14, y = e.clientY + 14, r = TIP.getBoundingClientRect();
      if (x + r.width > window.innerWidth - 8) { x = e.clientX - r.width - 10; }
      if (y + r.height > window.innerHeight - 8) { y = e.clientY - r.height - 10; }
      TIP.style.left = Math.max(4, x) + 'px'; TIP.style.top = Math.max(4, y) + 'px';
    });
    root.addEventListener('mouseleave', function () { if (TIP) { TIP.style.display = 'none'; } });
  }
  window.DG = { html: html, shopHtml: shopHtml, wire: wire };
})();

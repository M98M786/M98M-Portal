/* view-profitAds.js — owner, 30 Dec 2026: "integrate this graph through the whole portal, against the products".
 * His graph: profit per order up the side, ad cost per order along the bottom, a line that falls £1 for every £1 of
 * ads and the break-even line at £0. Drawn here for ONE listing on that listing's own figures, with the words written
 * for that listing. MANAGEMENT ONLY for now (his word): the Engine refuses everybody else (profitAdsBoard /
 * profitAdsItems), and nothing in this file draws, asks or leaves a mark on the page for any other role.
 * Two parts:
 *   window.PAG  — the shared box and chip any page places beside a product: PAG.box(id) (the graph, the product's
 *                 figures and the words; fills itself), PAG.chip(id) (one line; a click opens the full box).
 *   VIEWS.profitAds — the page: every live listing, loss-makers first.
 * Every figure is the Engine's (pagJudge); this file only draws. It changes nothing on eBay. */
(function () {
  'use strict';
  VIEW_CSS.push(
    '.pag-box{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel);padding:12px 14px;margin:8px 0;font-size:12.5px;color:var(--text-2);line-height:1.55;text-align:left;white-space:normal}' +
    '.pag-hd{display:flex;gap:9px;align-items:center;flex-wrap:wrap;margin-bottom:6px}.pag-hd h4{margin:0;font-size:13px;color:var(--text);font-weight:800}' +
    '.pag-span{font-size:11px;color:var(--text-3)}' +
    '.pag-pill{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;border:1px solid var(--gold-line);font-size:11.5px;font-weight:800;color:var(--text);background:transparent;white-space:nowrap}' +
    '.pag-pill i{width:8px;height:8px;border-radius:50%;background:var(--text-3);flex:0 0 auto}.pag-ok i{background:var(--ok)}.pag-warn i{background:var(--warn)}.pag-bad i{background:var(--bad)}' +
    '.pag-dec{font-size:13px;color:var(--text);font-weight:600;margin:2px 0 10px;max-width:980px}' +
    '.pag-grid{display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start}.pag-g{flex:1 1 430px;min-width:300px;max-width:720px}.pag-f{flex:1 1 300px;min-width:260px;max-width:460px}' +
    '.pag-svg{width:100%;height:auto;display:block;touch-action:pan-y}.pag-svg text{font-family:inherit;fill:var(--text-2);font-size:11px}.pag-svg .ax{fill:var(--text-3);font-size:10.5px}' +
    '.pag-svg .ttl{fill:var(--text-3);font-size:11px;font-weight:700}.pag-svg .lab{fill:var(--text);font-size:11px;font-weight:700}.pag-svg .ro{fill:var(--text);font-size:11.5px;font-weight:800}' +
    '.pag-leg{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:4px;font-size:11.5px}.pag-leg>span{display:inline-block}.pag-leg b{color:var(--text)}' +
    '.pag-k{width:10px;height:10px;display:inline-block;vertical-align:-1px;margin-right:6px}' +
    '.pag-tbl{width:100%;border-collapse:collapse;font-size:12px}.pag-tbl td{padding:4px 0;border-bottom:1px solid var(--gold-line);vertical-align:top}' +
    '.pag-tbl td:last-child{text-align:right;font-weight:700;color:var(--text);font-variant-numeric:tabular-nums;white-space:nowrap;padding-left:10px}.pag-tbl tr.s td{padding-top:9px;font-size:10.5px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.04em;border-bottom:0}' +
    '.pag-tbl em{font-style:normal;color:var(--text-3);font-size:11px}.pag-neg{color:var(--bad)!important}' +
    '.pag-say{margin:10px 0 0;padding:0 0 0 18px}.pag-say li{margin:3px 0}' +
    '.pag-box details{margin-top:8px}.pag-box summary{cursor:pointer;font-weight:700;color:var(--text-2);font-size:12px}.pag-box details ul{margin:6px 0 0;padding-left:18px}' +
    '.pag-chip{display:inline-flex;align-items:center;gap:5px;padding:1px 8px;margin-left:6px;border-radius:999px;border:1px solid var(--gold-line);background:transparent;color:var(--text-2);font:inherit;font-size:10.5px;font-weight:700;cursor:pointer;white-space:nowrap;vertical-align:middle}' +
    '.pag-chip:hover{border-color:var(--gold-a);color:var(--text)}.pag-chip i{width:7px;height:7px;border-radius:50%;background:var(--text-3)}.pag-chip.pag-ok i{background:var(--ok)}.pag-chip.pag-warn i{background:var(--warn)}.pag-chip.pag-bad i{background:var(--bad)}.pag-chip:empty{display:none}' +
    '.pag-ov{position:fixed;inset:0;z-index:9000;background:rgba(8,10,14,.62);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:28px 14px}' +
    '.pag-ovin{background:var(--bg1,var(--panel));border:1px solid var(--gold-line);border-radius:14px;max-width:1180px;width:100%;padding:14px 16px;box-shadow:0 18px 60px rgba(0,0,0,.45)}' +
    '.pag-ovh{display:flex;gap:10px;align-items:center;margin-bottom:6px}.pag-ovh b{flex:1;color:var(--text);font-size:13.5px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.pag-boxes{display:flex;flex-wrap:wrap;gap:9px;margin-bottom:10px}' +
    '.pag-b{padding:8px 13px;border:1px solid var(--gold-line);border-radius:11px;background:var(--panel);color:var(--text-2);font:inherit;font-weight:700;font-size:12.5px;cursor:pointer;display:flex;align-items:center;gap:8px}' +
    '.pag-b b{color:var(--text);font-size:14.5px;font-variant-numeric:tabular-nums}.pag-b.on{border-color:var(--gold-a);background:rgba(233,169,60,.12);color:var(--text)}' +
    '.pag-row{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel);margin:0 0 9px;padding:10px 12px}' +
    '.pag-rt{display:flex;gap:14px;align-items:center;flex-wrap:wrap;cursor:pointer}.pag-rt .pc{flex:1 1 300px;min-width:240px}' +
    '.pag-mini{flex:0 0 150px;width:150px;height:62px}.pag-nums{display:flex;gap:16px;flex-wrap:wrap;font-size:11px;color:var(--text-3)}' +
    '.pag-nums div b{display:block;font-size:13.5px;color:var(--text);font-variant-numeric:tabular-nums}' +
    '.pag-sum{font-size:12.5px;color:var(--text-2);margin:0 0 10px}.pag-sum b{color:var(--text)}' +
    '.pag-q{padding:8px 11px;border:1px solid var(--gold-line);border-radius:10px;background:var(--panel);color:var(--text);font:inherit;font-size:12.5px;min-width:230px}' +
    '.pag-rules{border:1px solid var(--gold-line);border-radius:11px;background:var(--panel);padding:8px 13px;margin-bottom:12px;font-size:12.5px;color:var(--text-2)}' +
    '.pag-rules summary{cursor:pointer;font-weight:800;color:var(--text)}.pag-rules ul{margin:8px 0 2px;padding-left:18px;line-height:1.6}'
  );
  var TTL = 240000, ERR_TTL = 45000, CACHE = {}, FLY = {}, ERR = {}, SPAN = { from: '', to: '', at: '' };
  /* General keeps a blue of its own: the galaxy theme's --blue is a gold, and the two kinds of ad must not share a colour */
  var C_CPC = 'var(--gold-b)', C_GEN = '#4F9CE8';

  function can() { var u = (typeof STATE !== 'undefined' && STATE && STATE.user) || null; return !!(u && (u.role === 'Management' || u.super)); }
  function okId(id) { return /^\d{6,20}$/.test(String(id == null ? '' : id).trim()); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function gbp(v) { var n = num(v); return (n < -0.004 ? '\u2212' : '') + '\u00a3' + Math.abs(n).toFixed(2); }
  function gbpAx(v) { var n = num(v), a = Math.abs(n); return (n < -0.0001 ? '\u2212' : '') + '\u00a3' + (Math.abs(a - Math.round(a)) < 0.001 ? String(Math.round(a)) : a.toFixed(2).replace(/0$/, '')); }
  function money(v) { return v === null || v === undefined ? '\u2014' : '<span' + (num(v) < -0.004 ? ' class="pag-neg"' : '') + '>' + gbp(v) + '</span>'; }
  function dayWords(ymd) { var s = String(ymd || ''); return /^\d{4}-\d\d-\d\d$/.test(s) ? Number(s.slice(8)) + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(s.slice(5, 7)) - 1] : s; }
  function toneCls(t) { return t === 'ok' ? ' pag-ok' : t === 'warn' ? ' pag-warn' : t === 'bad' ? ' pag-bad' : ''; }
  function keeps(y) { return (num(y) >= 0 ? 'keeps ' : 'loses ') + gbp(Math.abs(num(y))); }
  function clickP(v) { var n = num(v); return n < 1 ? (Math.round(n * 1000) / 10) + 'p' : gbp(n); }

  /* ---------- the scales: one listing's own line, so its own axes ---------- */
  function step(span, most) { var S = [0.25, 0.5, 1, 2, 5, 10, 20, 50, 100], i; for (i = 0; i < S.length; i++) { if (span / S[i] <= most) { return S[i]; } } return 200; }
  function scale(d) {
    var p0 = num(d.p0), m = d.marks || {}, xs = [0], ys = [0, p0], k, n = d.nums || {};
    for (k in m) { if (m[k] && m[k].x !== null && m[k].x !== undefined) { xs.push(num(m[k].x)); ys.push(num(m[k].y)); } }
    if (d.target !== null && d.target !== undefined) { ys.push(num(d.target)); }
    var xNeed = Math.max(p0 > 0 ? p0 * 1.35 : 0, Math.max.apply(null, xs) * 1.18, 2);
    var xs1 = step(xNeed, 8), xMax = Math.ceil(xNeed / xs1 - 1e-9) * xs1;
    var yHi = Math.max.apply(null, ys), yLo = Math.min(Math.min.apply(null, ys), p0 - xMax, -0.5);
    var ys1 = step(yHi - yLo, 8);
    return { xMax: xMax, xStep: xs1, yMax: Math.max(ys1, Math.ceil(yHi / ys1 - 1e-9) * ys1), yMin: Math.floor(yLo / ys1 + 1e-9) * ys1, yStep: ys1, p0: p0 };
  }
  /* the graph. W×H viewBox; the line falls £1 for £1; marks sit on it at what the ads really cost for one order */
  function svg(d) {
    var W = 640, H = 310, L = 56, R = 18, T = 26, B = 42, sc = scale(d), pw = W - L - R, ph = H - T - B, p0 = sc.p0;
    var X = function (v) { return L + (v / sc.xMax) * pw; }, Y = function (v) { return T + (sc.yMax - v) / (sc.yMax - sc.yMin) * ph; };
    var f = function (v) { return (Math.round(v * 10) / 10).toFixed(1); };
    var h = '<svg class="pag-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Profit per order after ads" data-pag-svg="1" data-p0="' + p0 + '" data-xmax="' + sc.xMax + '" data-l="' + L + '" data-pw="' + pw + '" data-w="' + W + '" data-t="' + T + '" data-ph="' + ph + '" data-ymax="' + sc.yMax + '" data-ymin="' + sc.yMin + '">';
    var v, i;
    for (v = sc.yMin; v <= sc.yMax + 1e-9; v += sc.yStep) {
      h += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + f(Y(v)) + '" y2="' + f(Y(v)) + '" stroke="var(--gold-line)" stroke-width="1" opacity=".55"/>' +
        '<text class="ax" x="' + (L - 7) + '" y="' + f(Y(v) + 3.5) + '" text-anchor="end">' + gbpAx(v) + '</text>';
    }
    for (v = 0; v <= sc.xMax + 1e-9; v += sc.xStep) {
      h += '<line x1="' + f(X(v)) + '" x2="' + f(X(v)) + '" y1="' + (H - B) + '" y2="' + (H - B + 4) + '" stroke="var(--text-3)" stroke-width="1"/>' +
        '<text class="ax" x="' + f(X(v)) + '" y="' + (H - B + 16) + '" text-anchor="middle">' + gbpAx(v) + '</text>';
    }
    h += '<line x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--text-3)" stroke-width="1"/>' +
      '<text class="ttl" x="' + f(L + pw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">Ad cost per order</text>' +
      '<text class="ttl" transform="translate(13 ' + f(T + ph / 2) + ') rotate(-90)" text-anchor="middle">Profit per order</text>';
    /* break-even at £0 */
    h += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + f(Y(0)) + '" y2="' + f(Y(0)) + '" stroke="var(--text-2)" stroke-width="1.4" stroke-dasharray="6 4"/>' +
      '<text class="ax" x="' + (W - R - 2) + '" y="' + f(Y(0) - 5) + '" text-anchor="end" style="font-weight:700">Break-even</text>';
    /* what a label must not sit on: the two level lines and their own words */
    var boxes = [{ x0: W - R - 70, x1: W - R, y0: Y(0) - 17, y1: Y(0) - 2 }, { x0: L, x1: W - R, y0: Y(0) - 2, y1: Y(0) + 2 }];
    /* the calculator's target for this cost */
    if (d.target !== null && d.target !== undefined && num(d.target) > 0 && num(d.target) <= sc.yMax) {
      h += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + f(Y(d.target)) + '" y2="' + f(Y(d.target)) + '" stroke="' + C_CPC + '" stroke-width="1" stroke-dasharray="2 4" opacity=".8"/>' +
        '<text class="ax" x="' + (W - R - 2) + '" y="' + f(Y(d.target) - 5) + '" text-anchor="end">Target ' + gbp(d.target) + '</text>';
      boxes.push({ x0: W - R - 84, x1: W - R, y0: Y(d.target) - 17, y1: Y(d.target) - 2 }, { x0: L, x1: W - R, y0: Y(d.target) - 2, y1: Y(d.target) + 2 });
    }
    /* the line: this listing's profit before ads, falling £1 for each £1 of ads; red once it is under £0 */
    var xb = Math.max(0, Math.min(sc.xMax, p0));
    if (p0 > 0) { h += '<line x1="' + f(X(0)) + '" y1="' + f(Y(p0)) + '" x2="' + f(X(xb)) + '" y2="' + f(Y(p0 - xb)) + '" stroke="var(--text)" stroke-width="2.4" stroke-linecap="round"/>'; }
    if (xb < sc.xMax) { h += '<line x1="' + f(X(xb)) + '" y1="' + f(Y(p0 - xb)) + '" x2="' + f(X(sc.xMax)) + '" y2="' + f(Y(p0 - sc.xMax)) + '" stroke="var(--bad)" stroke-width="2.4" stroke-linecap="round"/>'; }
    var labels = [];
    var put = function (px, py, text, cls) { labels.push({ px: px, py: py, text: text, cls: cls || 'lab' }); };
    put(X(0), Y(p0), 'Before ads ' + gbp(p0));
    if (p0 > 0 && p0 <= sc.xMax) {
      h += '<circle cx="' + f(X(p0)) + '" cy="' + f(Y(0)) + '" r="4" fill="var(--panel)" stroke="var(--text)" stroke-width="1.6"><title>Break-even: ' + gbp(p0) + ' of ads for one order</title></circle>';
      put(X(p0), Y(0), 'Most it can spend ' + gbp(p0));
    }
    var m = d.marks || {}, n = d.nums || {};
    /* the last week's ring never stretches the axis: when it lies past the edge the legend alone carries it */
    if (n.x7 !== null && n.x7 !== undefined && m.all && Math.abs(num(n.x7) - num(m.all.x)) >= 0.05 && num(n.x7) <= sc.xMax) {
      h += '<circle cx="' + f(X(n.x7)) + '" cy="' + f(Y(p0 - n.x7)) + '" r="3.2" fill="var(--panel)" stroke="var(--text-3)" stroke-width="1.4"><title>Last 7 days, all orders: ' + gbp(n.x7) + ' of ads an order, ' + keeps(p0 - n.x7) + '</title></circle>';
    }
    if (m.gen && m.gen.x !== null) {
      var gx = X(m.gen.x), gy = Y(m.gen.y);
      h += '<rect x="' + f(gx - 5) + '" y="' + f(gy - 5) + '" width="10" height="10" transform="rotate(45 ' + f(gx) + ' ' + f(gy) + ')" fill="' + (m.gen.est ? 'var(--panel)' : C_GEN) + '" stroke="' + C_GEN + '" stroke-width="1.8"><title>General' + (m.gen.est ? ' (worked from the rate)' : '') + ': ' + gbp(m.gen.x) + ' an order, ' + keeps(m.gen.y) + '</title></rect>';
      put(gx, gy, 'General ' + gbp(m.gen.x));
    }
    if (m.all && m.all.x !== null) {
      h += '<circle cx="' + f(X(m.all.x)) + '" cy="' + f(Y(m.all.y)) + '" r="6.5" fill="var(--panel)" stroke="var(--text)" stroke-width="2.2"><title>All orders: ' + gbp(m.all.x) + ' of ads an order, ' + keeps(m.all.y) + '</title></circle>';
      put(X(m.all.x), Y(m.all.y), 'All orders ' + gbp(m.all.x));
    }
    if (m.cpc && m.cpc.x !== null && m.cpc.x !== undefined) {
      h += '<circle cx="' + f(X(m.cpc.x)) + '" cy="' + f(Y(m.cpc.y)) + '" r="5" fill="' + C_CPC + '" stroke="var(--panel)" stroke-width="1.5"><title>Click ads: ' + gbp(m.cpc.x) + ' an order, ' + keeps(m.cpc.y) + '</title></circle>';
      put(X(m.cpc.x), Y(m.cpc.y), 'Click ads ' + gbp(m.cpc.x));
    } else if (m.cpc && m.cpc.no_order) {
      var ex = X(sc.xMax), ey = Y(p0 - sc.xMax);
      h += '<path d="M' + f(ex - 9) + ' ' + f(ey - 11) + ' L' + f(ex) + ' ' + f(ey) + ' L' + f(ex - 12) + ' ' + f(ey - 1) + ' Z" fill="' + C_CPC + '"><title>Click ads: ' + gbp(m.cpc.spend) + ' spent with no order</title></path>';
      put(ex - 6, ey - 4, 'Click ads: ' + gbp(m.cpc.spend) + ', no order');
    }
    /* labels: up and to the right of the mark where there is room (the line falls away to the right), else another corner */
    labels.forEach(function (lb) {
      var w = lb.text.length * 6.3 + 6, tries = [[9, -9], [9, -24], [-9 - w, 16], [9, 18], [-9 - w, -9], [9, -39], [-9 - w, 31], [9, 33]], ok = null, t, bx, j, hit;
      for (t = 0; t < tries.length && !ok; t++) {
        bx = { x0: lb.px + tries[t][0], x1: lb.px + tries[t][0] + w, y0: lb.py + tries[t][1] - 11, y1: lb.py + tries[t][1] + 3 };
        if (bx.x0 < L + 2 || bx.x1 > W - 2 || bx.y0 < 2 || bx.y1 > H - B - 2) { continue; }
        hit = false;
        for (j = 0; j < boxes.length; j++) { if (bx.x0 < boxes[j].x1 && bx.x1 > boxes[j].x0 && bx.y0 < boxes[j].y1 && bx.y1 > boxes[j].y0) { hit = true; break; } }
        if (!hit) { ok = bx; }
      }
      if (ok) { boxes.push(ok); h += '<text class="' + lb.cls + '" x="' + f(ok.x0 + 3) + '" y="' + f(ok.y1 - 3) + '" stroke="var(--panel)" stroke-width="3" paint-order="stroke" stroke-linejoin="round">' + esc(lb.text) + '</text>'; }
    });
    /* the read-out a pointer moves along the line */
    h += '<line data-pag-hair="1" x1="0" x2="0" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--text-3)" stroke-width="1" stroke-dasharray="3 3" visibility="hidden"/>' +
      '<circle data-pag-dot="1" r="4" fill="var(--text)" visibility="hidden"/>' +
      '<text class="ro" data-pag-ro="1" x="' + L + '" y="15" text-anchor="start"></text>' +
      '<rect data-pag-hit="1" x="' + L + '" y="' + T + '" width="' + pw + '" height="' + ph + '" fill="transparent"/></svg>';
    return h;
  }
  /* the same line, small: a row's glance. No words; the line, £0, and the all-orders mark */
  function mini(d) {
    if (!d || d.p0 === null || d.p0 === undefined) { return '<svg class="pag-mini" viewBox="0 0 150 62" aria-hidden="true"><text x="75" y="35" text-anchor="middle" style="font-size:10.5px;fill:var(--text-3)">no cost on record</text></svg>'; }
    var sc = scale(d), W = 150, H = 62, p = 5, p0 = sc.p0;
    var X = function (v) { return p + (v / sc.xMax) * (W - 2 * p); }, Y = function (v) { return p + (sc.yMax - v) / (sc.yMax - sc.yMin) * (H - 2 * p); };
    var f = function (v) { return (Math.round(v * 10) / 10).toFixed(1); }, xb = Math.max(0, Math.min(sc.xMax, p0)), m = (d.marks || {}).all, c = (d.marks || {}).cpc;
    return '<svg class="pag-mini" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' +
      '<line x1="' + p + '" x2="' + (W - p) + '" y1="' + f(Y(0)) + '" y2="' + f(Y(0)) + '" stroke="var(--text-3)" stroke-width="1" stroke-dasharray="4 3"/>' +
      (p0 > 0 ? '<line x1="' + f(X(0)) + '" y1="' + f(Y(p0)) + '" x2="' + f(X(xb)) + '" y2="' + f(Y(p0 - xb)) + '" stroke="var(--text)" stroke-width="1.8" stroke-linecap="round"/>' : '') +
      (xb < sc.xMax ? '<line x1="' + f(X(xb)) + '" y1="' + f(Y(p0 - xb)) + '" x2="' + f(X(sc.xMax)) + '" y2="' + f(Y(p0 - sc.xMax)) + '" stroke="var(--bad)" stroke-width="1.8" stroke-linecap="round"/>' : '') +
      (c && c.x !== null && c.x !== undefined ? '<circle cx="' + f(X(c.x)) + '" cy="' + f(Y(c.y)) + '" r="3.2" fill="' + C_CPC + '"/>' : '') +
      (m && m.x !== null ? '<circle cx="' + f(X(m.x)) + '" cy="' + f(Y(m.y)) + '" r="4.4" fill="var(--panel)" stroke="var(--text)" stroke-width="1.8"/>' : '') + '</svg>';
  }
  function legend(d) {
    var m = d.marks || {}, n = d.nums || {}, h = '<div class="pag-leg">';
    h += '<span><svg class="pag-k" viewBox="0 0 10 10"><line x1="0" y1="2" x2="10" y2="8" stroke="var(--text)" stroke-width="2"/></svg>This listing: falls \u00a31 for each \u00a31 of ads</span>';
    if (m.all && m.all.x !== null) { h += '<span><svg class="pag-k" viewBox="0 0 10 10"><circle cx="5" cy="5" r="3.6" fill="none" stroke="var(--text)" stroke-width="1.8"/></svg>All orders: <b>' + gbp(m.all.x) + '</b> of ads, ' + keepsHtml(m.all.y) + '</span>'; }
    if (m.cpc && m.cpc.x !== null && m.cpc.x !== undefined) { h += '<span><svg class="pag-k" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="' + C_CPC + '"/></svg>Click ads (CPC): <b>' + gbp(m.cpc.x) + '</b>, ' + keepsHtml(m.cpc.y) + '</span>'; }
    else if (m.cpc && m.cpc.no_order) { h += '<span><svg class="pag-k" viewBox="0 0 10 10"><path d="M1 1 L9 6 L1 9 Z" fill="' + C_CPC + '"/></svg>Click ads (CPC): <b>' + gbp(m.cpc.spend) + '</b> spent, no order from them</span>'; }
    if (m.gen && m.gen.x !== null) { h += '<span><svg class="pag-k" viewBox="0 0 10 10"><rect x="2" y="2" width="6" height="6" transform="rotate(45 5 5)" fill="' + (m.gen.est ? 'none' : C_GEN) + '" stroke="' + C_GEN + '" stroke-width="1.5"/></svg>General' + (m.gen.est ? ' at ' + num(m.gen.rate) + '% (worked from the rate)' : '') + ': <b>' + gbp(m.gen.x) + '</b>, ' + keepsHtml(m.gen.y) + '</span>'; }
    if (n.x7 !== null && n.x7 !== undefined && m.all && Math.abs(num(n.x7) - num(m.all.x)) >= 0.05) { h += '<span><svg class="pag-k" viewBox="0 0 10 10"><circle cx="5" cy="5" r="2.6" fill="none" stroke="var(--text-3)" stroke-width="1.4"/></svg>Last 7 days: <b>' + gbp(n.x7) + '</b></span>'; }
    return h + '</div>';
  }
  function keepsHtml(y) { return '<b' + (num(y) < -0.004 ? ' class="pag-neg"' : '') + '>' + keeps(y) + '</b>'; }
  /* this product's own figures, beside its graph */
  function facts(d) {
    var n = d.nums || {}, m = d.marks || {}, h = '<table class="pag-tbl"><tbody>';
    var row = function (l, v, hint) { h += '<tr><td>' + l + (hint ? ' <em>' + hint + '</em>' : '') + '</td><td>' + v + '</td></tr>'; };
    var sec = function (t) { h += '<tr class="s"><td colspan="2">' + t + '</td></tr>'; };
    var SRC = { sheet: 'Main Sheet', orders: 'paid on orders, 30 days', 'orders 180d': 'paid on orders, 180 days', hunt: 'hunt source price', link: 'supplier link price' };
    sec('One order, before ads');
    row('Buyers pay', gbp(d.sell), num(n.list_price) > 0 && Math.abs(num(n.list_price) - num(d.sell)) > 0.005 ? 'list price ' + gbp(n.list_price) + (num(n.sale_pct) > 0 ? ', sale ' + num(n.sale_pct) + '%' : '') : (num(n.sale_pct) > 0 ? 'sale ' + num(n.sale_pct) + '% running' : ''));
    if (n.deduct !== null && n.deduct !== undefined) { row('eBay fees with VAT', '\u2212' + gbp(n.deduct), d.band ? esc(String(d.band).replace(/\s*\(.*\)$/, '').slice(0, 28)) + ' ' + num(d.band_rate) + '%' : ''); }
    row('AliExpress cost', num(d.cost) > 0 ? '\u2212' + gbp(d.cost) : 'not on record', num(d.cost) > 0 ? (SRC[d.cost_source] || '') : '');
    row('Profit before ads', money(d.p0), 'the company calculator, no advert');
    if (d.target !== null && d.target !== undefined) { row('Calculator target', gbp(d.target), 'for this cost'); }
    sec('The ' + (SPAN.to ? '30 days to ' + dayWords(d.to || SPAN.to) : 'last 30 days'));
    row('Sold', num(n.units) + (num(n.units) === 1 ? ' item' : ' items'), num(n.orders) + (num(n.orders) === 1 ? ' order' : ' orders') + (num(n.units7) ? ', ' + num(n.units7) + ' in the last 7 days' : ''));
    row('Ads in all', gbp(n.ad_all), 'click ' + gbp(n.cpc_spend) + ' + General ' + gbp(n.gen_fee));
    if (m.all && m.all.x !== null) { row('Ad cost per order', gbp(m.all.x), 'all orders together'); row('Profit after ads, an order', money(m.all.y)); }
    row('After ads, the 30 days', money(n.month), num(n.units) > 0 ? 'per order \u00d7 items sold' : 'ad spend with no sale');
    if (n.real !== null && n.real !== undefined) { row('Real profit, refunds counted', money(n.real), 'Sales Analysis' + (num(n.refunds) > 0.005 ? ', ' + gbp(n.refunds) + ' refunded' : '') + (num(n.pending) > 0 ? ', ' + num(n.pending) + ' not costed yet' : '')); }
    if (num(n.cpc_spend) > 0.005) {
      sec('Click ads (CPC)');
      row('Spend', gbp(n.cpc_spend), num(n.cpc_clicks) + ' clicks, ' + num(n.cpc_orders) + (num(n.cpc_orders) === 1 ? ' order' : ' orders'));
      if (m.cpc && m.cpc.x !== null && m.cpc.x !== undefined) { row('Cost per order', gbp(m.cpc.x), keeps(m.cpc.y)); }
      if (n.cpc_conv_pct !== null && n.cpc_conv_pct !== undefined) { row('Conversion rate', num(n.cpc_conv_pct) + '%', 'orders \u00f7 clicks'); }
      if (n.cpc_per_click !== null && n.cpc_per_click !== undefined) { row('Paid per click', clickP(n.cpc_per_click), n.cpc_click_max !== null && n.cpc_click_max !== undefined ? 'can afford ' + clickP(n.cpc_click_max) : ''); }
      if (n.cpc_roas !== null && n.cpc_roas !== undefined) { row('ROAS', String(n.cpc_roas), n.roas_breakeven !== null && n.roas_breakeven !== undefined ? 'break-even ' + n.roas_breakeven : ''); }
    }
    if (num(n.gen_fee) > 0.005) {
      sec('General ads');
      row('Fee', gbp(n.gen_fee), num(n.gen_orders) + (num(n.gen_orders) === 1 ? ' order' : ' orders') + (n.gen_src === 'paid' && n.gen_rate_pct !== null ? ', ' + num(n.gen_rate_pct) + '% of those sales' : ''));
      if (m.gen && m.gen.x !== null && !m.gen.est) { row('Cost per order', gbp(m.gen.x), keeps(m.gen.y)); }
    }
    h += '</tbody></table>';
    var w = (d.where || []).slice(0, 5);
    if (w.length) {
      h += '<div style="margin-top:8px;font-size:11.5px"><b style="color:var(--text)">Where its ads sit</b>' + w.map(function (c) {
        return '<div>' + esc(c.kind === 'CPC' ? 'Click ads (CPC)' : c.kind === 'Dynamic' ? 'General Dynamic' : 'General') + ' \u00b7 ' + esc(String(c.name || '').slice(0, 44)) + ' \u00b7 ' + (c.live ? '<b style="color:var(--text)">live</b>' : esc(String(c.ad_status || 'not live').toLowerCase())) + (c.kind !== 'CPC' && num(c.bid_pct) > 0 ? ' \u00b7 ' + num(c.bid_pct) + '%' : '') + '</div>';
      }).join('') + '</div>';
    } else if (d.where_text) { h += '<div style="margin-top:8px;font-size:11.5px">' + esc(d.where_text) + '</div>'; }
    return h;
  }
  var HOW = '<details><summary>How to read this graph</summary><ul>' +
    '<li>The line starts at this listing\u2019s profit before ads and falls \u00a31 for every \u00a31 of ads spent to win one order.</li>' +
    '<li>Where the line meets \u00a30 is break-even: the most this listing can spend on ads for one order. Past it the line is red and every order loses money.</li>' +
    '<li>Each mark is what its ads really cost for one order in the 30 days: click ads (CPC, eBay Priority campaigns), General ads (a share of the sale, paid only when it sells) and all its orders together.</li>' +
    '<li>Conversion rate = orders \u00f7 clicks. ROAS = ad sales \u00f7 ad spend. Profit after ads = what is left once the product cost, eBay\u2019s fees and the ad spend are paid.</li>' +
    '<li>A General fee counts 96p in the pound, the way the company calculator settles VAT; click charges count in full.</li>' +
    '<li>The figures are the company calculator\u2019s, eBay\u2019s ad report and the Sales Analysis days. This box is advice: it changes no ad, price or campaign.</li></ul></details>';
  function boxHtml(d, mode) {
    if (!d) { return ''; }
    var span = d.to ? '30 days to ' + dayWords(d.to) : '';
    var hd = '<div class="pag-hd"><h4>Profit per order after ads</h4><span class="pag-pill' + toneCls(d.tone) + '"><i></i>' + esc(d.head || '') + '</span>' + (span ? '<span class="pag-span">' + esc(span) + ' \u00b7 Management only</span>' : '') + '</div>';
    if (d.state === 'not_live') { return '<div class="pag-box">' + hd + '<div class="pag-dec" style="margin:0">' + esc(d.decision || '') + '</div></div>'; }
    var say = (d.say || []).length ? '<ul class="pag-say">' + d.say.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' : '';
    var words = mode === 'compact' ? '<details><summary>This listing in words</summary>' + say + '</details>' : say;
    if (d.state === 'nocost') { return '<div class="pag-box">' + hd + '<div class="pag-dec">' + esc(d.decision || '') + '</div>' + say + '</div>'; }
    return '<div class="pag-box">' + hd + '<div class="pag-dec">' + esc(d.decision || '') + '</div>' +
      '<div class="pag-grid"><div class="pag-g">' + svg(d) + legend(d) + '</div><div class="pag-f">' + facts(d) + '</div></div>' + words + HOW + '</div>';
  }
  function chipInner(d) {
    if (!d || d.state === 'not_live') { return ''; }
    var a = d.marks && d.marks.all, t;
    if (d.state === 'nocost') { t = 'After ads: cost missing'; }
    else if (a && a.y !== null && a.y !== undefined) { t = 'After ads: ' + keeps(a.y); }
    else if (d.state === 'spend_no_sale') { t = 'Ads ' + gbp((d.nums || {}).ad_all) + ', no sale'; }
    else { t = 'Before ads: ' + keeps(d.p0); }
    return '<i></i>' + esc(t);
  }

  /* ---------- filling: every slot on the page, a batch at a time ---------- */
  function fill(el, d) {
    el.setAttribute('data-pag-done', '1');
    if (el.hasAttribute('data-pag-box')) { el.innerHTML = boxHtml(d, el.getAttribute('data-pag-mode') || ''); return; }
    var inner = chipInner(d);
    el.className = 'pag-chip' + toneCls(d && d.tone);
    el.innerHTML = inner;
    if (inner) { el.setAttribute('title', (d.head || '') + ' \u2014 open the profit-after-ads graph'); el.setAttribute('data-pag-open', el.getAttribute('data-pag-chip')); }
  }
  function scan() {
    if (!can()) { return; }
    var els = document.querySelectorAll('[data-pag-box]:not([data-pag-done]),[data-pag-chip]:not([data-pag-done])'), need = [], now = Date.now(), i, el, id, c;
    for (i = 0; i < els.length; i++) {
      el = els[i]; id = el.getAttribute('data-pag-box') || el.getAttribute('data-pag-chip'); c = CACHE[id];
      if (c && now - c.at < TTL) { fill(el, c.d); continue; }
      /* 30 Dec: a chip far below the fold is not asked for until the page scrolls near it — a 2,400-row board used to fire
         thirty batch calls at once on open, each landing on a cold engine copy that rebuilt the whole board */
      if (!el.hasAttribute('data-pag-box')) { var rc = el.getBoundingClientRect(); if (rc.top > (window.innerHeight || 800) * 2.5 || rc.bottom < -(window.innerHeight || 800) * 2.5) { continue; } }
      if (ERR[id] && now - ERR[id].at < ERR_TTL) {
        if (el.hasAttribute('data-pag-box')) { el.setAttribute('data-pag-done', '1'); el.innerHTML = '<div class="pag-box"><div class="pag-hd"><h4>Profit per order after ads</h4></div>The figures could not be read: ' + esc(ERR[id].msg) + '. They are read again on the next look.</div>'; }
        continue;
      }
      if (el.hasAttribute('data-pag-box') && !el.getAttribute('data-pag-wait')) { el.setAttribute('data-pag-wait', '1'); el.innerHTML = '<div class="pag-box"><div class="pag-hd"><h4>Profit per order after ads</h4><span class="pag-span">reading this listing\u2019s figures\u2026</span></div></div>'; }
      if (!FLY[id] && need.indexOf(id) < 0) { need.push(id); }
    }
    while (need.length) { QUEUE.push(need.splice(0, 80)); }
    pump();
  }
  /* 30 Dec: one batch in flight at a time — the first answer fills the engine's memo, every batch after it is a memo read */
  var QUEUE = [], PUMPING = false;
  function pump() {
    if (PUMPING || !QUEUE.length) { return; }
    PUMPING = true;
    ask(QUEUE.shift()).then(function () { PUMPING = false; pump(); });
  }
  function ask(ids) {
    ids.forEach(function (id) { FLY[id] = 1; });
    return api('profitAdsItems', { ids: ids }).then(function (r) {
      var items = (r && r.items) || {}, now = Date.now();
      SPAN = { from: r.from || '', to: r.to || '', at: r.at || '' };
      ids.forEach(function (id) { delete FLY[id]; delete ERR[id]; CACHE[id] = { d: items[id] || { item_id: id, state: 'not_live', tone: 'none', head: 'Not a live listing', decision: 'This listing is not live on eBay now, so there is nothing to judge.', say: [] }, at: now }; });
    })['catch'](function (e) {
      var now = Date.now(), msg = (e && e.message) || 'no answer';
      ids.forEach(function (id) { delete FLY[id]; ERR[id] = { at: now, msg: msg }; });
    }).then(function () { later(); });
  }
  var timer = null;
  function later() { if (!timer) { timer = setTimeout(function () { timer = null; scan(); }, 140); } }
  function start() {
    if (!document.body || start.on) { return; }
    start.on = true;
    try { new MutationObserver(later).observe(document.body, { childList: true, subtree: true }); } catch (e) { /* no observer: pages call PAG.sync themselves */ }
    window.addEventListener('scroll', later, { passive: true });
    /* a chip opens the full box over the page */
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-pag-open]') : null;
      if (t) { e.preventDefault(); e.stopPropagation(); openOver(t.getAttribute('data-pag-open')); return; }
      var ov = e.target && e.target.closest ? e.target.closest('.pag-ov') : null;
      if (ov && (e.target === ov || (e.target.closest && e.target.closest('[data-pag-close]')))) { ov.parentNode.removeChild(ov); }
    }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var ov = document.querySelector('.pag-ov'); if (ov) { ov.parentNode.removeChild(ov); } } });
    /* the read-out: at this much ads for one order, an order keeps this much */
    document.addEventListener('pointermove', function (e) {
      var hit = e.target && e.target.getAttribute && e.target.getAttribute('data-pag-hit') ? e.target : null;
      if (!hit) { return; }
      var s = hit.ownerSVGElement, r = s.getBoundingClientRect(), g = function (k) { return Number(s.getAttribute(k)); };
      var vx = (e.clientX - r.left) / r.width * g('data-w'), x = Math.max(0, Math.min(g('data-xmax'), (vx - g('data-l')) / g('data-pw') * g('data-xmax')));
      x = Math.round(x * 20) / 20;
      var y = g('data-p0') - x, px = g('data-l') + x / g('data-xmax') * g('data-pw'), py = g('data-t') + (g('data-ymax') - y) / (g('data-ymax') - g('data-ymin')) * g('data-ph');
      var hair = s.querySelector('[data-pag-hair]'), dot = s.querySelector('[data-pag-dot]'), ro = s.querySelector('[data-pag-ro]');
      hair.setAttribute('x1', px); hair.setAttribute('x2', px); hair.setAttribute('visibility', 'visible');
      dot.setAttribute('cx', px); dot.setAttribute('cy', py); dot.setAttribute('visibility', 'visible');
      ro.textContent = gbp(x) + ' of ads for one order \u2192 an order ' + keeps(y);
    });
    document.addEventListener('pointerout', function (e) {
      if (!(e.target && e.target.getAttribute && e.target.getAttribute('data-pag-hit'))) { return; }
      var s = e.target.ownerSVGElement;
      s.querySelector('[data-pag-hair]').setAttribute('visibility', 'hidden'); s.querySelector('[data-pag-dot]').setAttribute('visibility', 'hidden'); s.querySelector('[data-pag-ro]').textContent = '';
    });
    later();
  }
  function openOver(id) {
    if (!can() || !okId(id)) { return; }
    var old = document.querySelector('.pag-ov'); if (old) { old.parentNode.removeChild(old); }
    var c = CACHE[id], d = c ? c.d : null, ov = document.createElement('div');
    ov.className = 'pag-ov';
    ov.innerHTML = '<div class="pag-ovin"><div class="pag-ovh"><b>' + esc(d && d.title ? d.title : 'Listing ' + id) + '</b><span class="pag-span mono">' + esc(id) + (d && d.account ? ' \u00b7 ' + esc(d.account) : '') + '</span>' +
      '<a class="minibtn" href="#adtoolProduct/' + esc(id) + '" target="_blank" rel="noopener">Product history \u2197</a><button type="button" class="minibtn" data-pag-close="1">Close</button></div>' +
      '<div data-pag-box="' + esc(id) + '"></div></div>';
    document.body.appendChild(ov);
    later();
  }
  window.PAG = {
    can: can,
    /* the full box for one listing: place the string, it fills itself. mode 'compact' folds the words away */
    box: function (id, mode) { id = String(id == null ? '' : id).trim(); return can() && okId(id) ? '<div data-pag-box="' + esc(id) + '"' + (mode ? ' data-pag-mode="' + esc(mode) + '"' : '') + '></div>' : ''; },
    /* one line beside a product; a click opens the full box */
    chip: function (id) { id = String(id == null ? '' : id).trim(); return can() && okId(id) ? '<button type="button" class="pag-chip" data-pag-chip="' + esc(id) + '"></button>' : ''; },
    sync: later, open: openOver, mini: mini,
    seed: function (rows, span) { var now = Date.now(); if (span) { SPAN = span; } (rows || []).forEach(function (r) { if (r && r.item_id) { CACHE[String(r.item_id)] = { d: r, at: now }; } }); }
  };
  if (document.body) { start(); } else { document.addEventListener('DOMContentLoaded', start); }

  /* ================= the page: every live listing, loss-makers first ================= */
  var GROUPS = [['all', 'All listings'], ['loss', 'Losing money after ads'], ['act', 'Click ads not paying'], ['thin', 'Under target'], ['ok', 'Worth running'], ['quiet', 'No sale in 30 days'], ['nocost', 'Cost missing']];
  var S = { group: 'loss', account: '', q: '', rows: [], total: 0, d: null, open: {}, busy: false, first: true };
  function load(more) {
    if (S.busy) { return; }
    S.busy = true;
    var off = more ? S.rows.length : 0;
    api('profitAdsBoard', { group: S.group, account: S.account, q: S.q, offset: off, limit: 30 }).then(function (d) {
      S.busy = false; S.d = d; S.total = d.total || 0;
      window.PAG.seed(d.rows, { from: d.from, to: d.to, at: d.at });
      S.rows = more ? S.rows.concat(d.rows || []) : (d.rows || []);
      /* the first look opens on the loss-makers; a desk with none opens on everything */
      if (S.first && !more && S.group === 'loss' && !S.rows.length && d.counts && d.counts.all) { S.first = false; S.group = 'all'; load(false); return; }
      if (S.first && S.rows.length) { S.open[String(S.rows[0].item_id)] = true; }
      S.first = false;
      paint();
    })['catch'](function (e) {
      S.busy = false;
      var b = $('pagBody'); if (b) { b.innerHTML = '<div class="card"><div class="bd">' + esc(/auth/i.test(String(e && e.message)) ? 'This page is open to Management only.' : 'The page could not be read: ' + ((e && e.message) || 'no answer')) + '</div></div>'; }
    });
  }
  function rowHtml(r) {
    var id = String(r.item_id), n = r.nums || {}, a = (r.marks || {}).all, open = !!S.open[id];
    var cell = typeof adtProductCell === 'function' ? adtProductCell(r, { pag: false }) : esc(r.title || id);
    var numBox = function (l, v) { return '<div>' + l + '<b>' + v + '</b></div>'; };
    return '<div class="pag-row"><div class="pag-rt" data-pag-row="' + esc(id) + '"><div class="pc">' + cell + '</div>' + mini(r) +
      '<div class="pag-nums">' + numBox('Before ads', money(r.p0)) + numBox('Ads an order', a && a.x !== null ? gbp(a.x) : '\u2014') + numBox('After ads', a && a.y !== null && a.y !== undefined ? money(a.y) : '\u2014') +
      numBox('Sold 30d', String(num(n.units))) + numBox('After ads, 30d', r.p0 === null || r.p0 === undefined ? '\u2014' : money(n.month)) + '</div>' +
      '<span class="pag-pill' + toneCls(r.tone) + '"><i></i>' + esc(r.head || '') + '</span></div>' +
      (open ? '<div data-pag-box="' + esc(id) + '"></div>' : '') + '</div>';
  }
  function paint() {
    var box = $('pagBody'), d = S.d; if (!box || !d) { return; }
    var c = d.counts || {}, h = '';
    h += '<div class="pag-boxes">' + GROUPS.map(function (g) { return '<button type="button" class="pag-b' + (S.group === g[0] ? ' on' : '') + '" data-pag-group="' + g[0] + '">' + g[1] + ' <b>' + num(c[g[0]]) + '</b></button>'; }).join('') + '</div>';
    h += '<div class="pag-boxes">' + [''].concat(d.accounts || []).map(function (a) { return '<button type="button" class="pag-b' + (S.account === a ? ' on' : '') + '" data-pag-acct="' + esc(a) + '">' + esc(a || 'Every account') + '</button>'; }).join('') +
      '<input class="pag-q" id="pagQ" type="search" placeholder="Item id or part of a title, then Enter" value="' + esc(S.q) + '"></div>';
    h += '<div class="pag-sum">The ' + num(c.loss) + ' listings losing money after ads lose <b class="pag-neg">' + gbp(Math.abs(num(d.loss_month))) + '</b> between them over the 30 days to ' + esc(dayWords(d.to)) + '. Showing ' + S.rows.length + ' of ' + S.total + ', the biggest loss first.</div>';
    h += S.rows.length ? S.rows.map(rowHtml).join('') : '<div class="card"><div class="bd">No listing is in this group.</div></div>';
    if (S.rows.length < S.total) { h += '<button type="button" class="pag-b" id="pagMore">Show 30 more</button>'; }
    box.innerHTML = h;
    var st = $('pagStamp'); if (st) { st.textContent = 'every live listing \u00b7 the 30 days to ' + dayWords(d.to) + ' \u00b7 read ' + (d.at ? new Date(d.at).toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' }) + ' UK' : ''); }
    box.querySelectorAll('[data-pag-group]').forEach(function (b) { b.onclick = function () { S.group = b.getAttribute('data-pag-group'); S.open = {}; load(false); }; });
    box.querySelectorAll('[data-pag-acct]').forEach(function (b) { b.onclick = function () { S.account = b.getAttribute('data-pag-acct'); S.open = {}; load(false); }; });
    box.querySelectorAll('[data-pag-row]').forEach(function (b) { b.onclick = function (e) { if (e.target.closest('a,button')) { return; } var k = b.getAttribute('data-pag-row'); S.open[k] = !S.open[k]; paint(); }; });
    var q = $('pagQ'); if (q) { q.onkeydown = function (e) { if (e.key === 'Enter') { S.q = q.value.trim(); S.open = {}; load(false); } }; q.onsearch = function () { if (q.value.trim() !== S.q) { S.q = q.value.trim(); load(false); } }; }
    var m = $('pagMore'); if (m) { m.onclick = function () { load(true); }; }
    later();
  }
  VIEWS.profitAds = {
    label: 'Profit after ads',
    icon: '<path d="M3 3v18h18"/><path d="M6 7l12 10"/><path d="M3 14h18" stroke-dasharray="3 3"/><circle cx="12" cy="12" r="1.6"/>',
    roles: ['Management'],
    order: 10.35,
    render: function () {
      return '<div class="hgroup enter d1"><h1>Profit after <span class="goldtext">ads</span></h1><span class="sub" id="pagStamp">reading every live listing</span></div>' +
        '<details class="pag-rules enter d2"><summary>Rules of this page</summary><ul>' +
        '<li>Management only for now. No other role can open this page or see the graph anywhere in the portal.</li>' +
        '<li>One line per live listing: its profit for one order before ads, falling \u00a31 for every \u00a31 of ads. The most a listing can spend on ads for one order is the profit it makes before ads.</li>' +
        '<li>Profit before ads is the company calculator\u2019s Actual profit with no advert, at the price buyers paid over 30 days (the list price when nothing sold), with the cost the Price revision desk holds. No cost on record = no line.</li>' +
        '<li>The marks are 30 finished days ending on the last day eBay\u2019s ad report has published: click ads (CPC) by the orders eBay credits to them, General ads by their fee, and all orders together.</li>' +
        '<li>Losing money after ads comes first, the biggest loss over the 30 days leading. Then click ads that are not paying, listings under the calculator\u2019s target, those worth running, those with no sale, and those with no cost.</li>' +
        '<li>The sentence on each listing is advice. Nothing on this page pauses, moves or prices anything; the ad rules and the people who run them do that.</li>' +
        '<li>The same box opens by itself on Product history, the Ads command centre, the Peak pages and the Price revision card, and as a small line beside products on the other advertising pages.</li></ul></details>' +
        '<div id="pagBody" class="enter d2"><div class="spinner"></div></div>';
    },
    init: function () { S.first = true; S.open = {}; S.rows = []; load(false); }
  };
})();

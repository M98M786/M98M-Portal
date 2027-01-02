/* view-profitAds.js — owner, 30 Dec 2026: "integrate this graph through the whole portal, against the products".
 * His graph: profit per order up the side, ad cost per order along the bottom, a line that falls £1 for every £1 of
 * ads and the break-even line at £0. Drawn here for ONE listing on that listing's own figures, with the words written
 * for that listing. MANAGEMENT ONLY for now (his word): the Engine refuses everybody else (profitAdsBoard /
 * profitAdsItems), and nothing in this file draws, asks or leaves a mark on the page for any other role.
 * Two parts:
 *   window.PAG  — the shared box and chip any page places beside a product: PAG.box(id) (the graph and ONE ROAS box:
 *                 break-even, target, current, all time, 7 days, 3 days; fills itself), PAG.chip(id) (one line; a click
 *                 opens the full box). The owner's second word, 30 Dec: no breakdown table, no calculator lines.
 *   VIEWS.profitAds — the page: every live listing, loss-makers first.
 * Every figure is the Engine's (pagJudge); this file only draws. It changes nothing on eBay. */
(function () {
  'use strict';
  VIEW_CSS.push(
    '.pgl-f{display:flex;flex-wrap:wrap;gap:10px 34px;margin:6px 0 4px}.pgl-f u{display:block;text-decoration:none;font-size:10.5px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.05em}.pgl-f strong{display:block;font-size:26px;line-height:1.2;color:var(--text);font-variant-numeric:tabular-nums}.pgl-f span{font-size:12px;font-weight:700}' +
    '.pgl-ok{color:var(--ok)}.pgl-g{display:block;width:100%}.pgl-g text{font-size:11px;fill:var(--text-2);font-variant-numeric:tabular-nums}.pgl-g text.v{font-size:13px;font-weight:800;fill:var(--text)}.pgl-g text.m{font-size:12px;font-weight:800;fill:var(--text)}' +
    '.pgl-k{display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--bad);margin-right:6px;vertical-align:-1px}.pgl-k.b{background:var(--warn)}' +
    '.pgl-s{overflow-x:auto;margin-top:10px}.pgl-t{width:100%;border-collapse:collapse;font-size:12.5px;min-width:860px}.pgl-t th{font-size:10.5px;font-weight:800;color:var(--text-3);text-align:right;padding:7px 10px;border-bottom:1px solid var(--gold-line)}.pgl-t td{text-align:right;padding:8px 10px;border-bottom:1px solid var(--gold-line);font-variant-numeric:tabular-nums;vertical-align:top;color:var(--text-2)}.pgl-t td b{color:var(--text)}.pgl-t td b.pag-neg{color:var(--bad)}.pgl-t th:first-child,.pgl-t td:first-child{text-align:left}.pgl-t em{display:block;font-style:normal;font-size:11px;color:var(--text-3)}' +
    '.pag-box{border:1px solid var(--gold-line);border-radius:12px;background:var(--panel);padding:12px 14px;margin:8px 0;font-size:12.5px;color:var(--text-2);line-height:1.55;text-align:left;white-space:normal}' +
    '.pag-hd{display:flex;gap:9px;align-items:center;flex-wrap:wrap;margin-bottom:6px}.pag-hd h4{margin:0;font-size:13px;color:var(--text);font-weight:800}' +
    '.pag-span{font-size:11px;color:var(--text-3)}' +
    '.pag-pill{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;border:1px solid var(--gold-line);font-size:11.5px;font-weight:800;color:var(--text);background:transparent;white-space:nowrap}' +
    '.pag-pill i{width:8px;height:8px;border-radius:50%;background:var(--text-3);flex:0 0 auto}.pag-ok i{background:var(--ok)}.pag-warn i{background:var(--warn)}.pag-bad i{background:var(--bad)}' +
    '.pag-dec{font-size:13px;color:var(--text);font-weight:600;margin:2px 0 10px;max-width:980px}' +
    '.pag-grid{display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start}.pag-g{flex:1 1 430px;min-width:300px;max-width:720px}.pag-f{flex:1 1 330px;min-width:270px;max-width:520px}' +
    '.pag-svg{width:100%;height:auto;display:block;touch-action:pan-y}.pag-svg text{font-family:inherit;fill:var(--text-2);font-size:11px}.pag-svg .ax{fill:var(--text-3);font-size:10.5px}' +
    '.pag-svg .ttl{fill:var(--text-3);font-size:11px;font-weight:700}.pag-svg .lab{fill:var(--text);font-size:11px;font-weight:700}.pag-svg .ro{fill:var(--text);font-size:11.5px;font-weight:800}' +
    '.pag-leg{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:4px;font-size:11.5px}.pag-leg>span{display:inline-block}.pag-leg b{color:var(--text)}' +
    '.pag-k{width:10px;height:10px;display:inline-block;vertical-align:-1px;margin-right:6px}' +
    '.pag-neg{color:var(--bad)!important}.pag-mid{color:var(--warn)!important}.pag-pos{color:var(--ok)!important}' +
    '.pag-ro{border:1px solid var(--gold-a);border-radius:13px;background:rgba(233,169,60,.09);padding:13px 15px}' +
    '.pag-ro-a,.pag-ro-b{display:flex;flex-wrap:wrap;gap:10px 22px}.pag-ro-b{margin-top:12px;padding-top:11px;border-top:1px solid var(--gold-line)}' +
    '.pag-ro-a>div,.pag-ro-b>div{flex:1 1 118px;min-width:108px}.pag-ro span{display:block;font-size:10.5px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.04em}' +
    '.pag-ro b{display:block;color:var(--text);font-variant-numeric:tabular-nums;line-height:1.15}.pag-ro-a b{font-size:30px;font-weight:800}.pag-ro-b b{font-size:20px;font-weight:800}' +
    '.pag-ro em{display:block;font-style:normal;font-size:11px;color:var(--text-3);line-height:1.35}' +
    '.pag-ro-l{margin-top:12px;padding-top:10px;border-top:1px solid var(--gold-line);font-size:12.5px;font-weight:600;color:var(--text)}' +
    '.pag-ro-s{margin-top:6px;font-size:11.5px;color:var(--text-2)}.pag-ro-s b{display:inline;font-size:12.5px}' +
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
    '.pag-rules summary{cursor:pointer;font-weight:800;color:var(--text)}.pag-rules ul{margin:8px 0 2px;padding-left:18px;line-height:1.6}' +
    /* 1 Jan 2027: the launch-age boxes, and each listing's launch line */
    '.pag-ages{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:9px;margin:0 0 12px}' +
    '.pag-age{padding:10px 12px;border:1px solid var(--gold-line);border-radius:11px;background:var(--panel);color:var(--text-2);font:inherit;font-size:12px;text-align:left;cursor:pointer;font-variant-numeric:tabular-nums;line-height:1.5}.pag-age:hover{border-color:var(--gold-a)}' +
    '.pag-age.on{border-color:var(--gold-a);background:rgba(233,169,60,.12)}.pag-age u{display:block;text-decoration:none;font-weight:800;color:var(--text);font-size:12.5px}.pag-age em{display:block;font-style:normal;font-size:10.5px;color:var(--text-3)}' +
    '.pag-age strong{display:block;font-size:22px;line-height:1.3;color:var(--text)}.pag-age span{display:block}.pag-age span b{color:var(--text)}.pag-born{font-size:11px;color:var(--text-3);font-weight:700;margin-top:4px}' +
    /* 1 Jan 2027: the ads map */
    '.pgm{position:relative;border:1px solid var(--gold-line);border-radius:12px;background:var(--panel);padding:12px 14px;margin:0 0 12px}.pgm h3{margin:0 0 6px;font-size:14px;font-weight:800;color:var(--text)}' +
    '.pgm svg{display:block;width:100%;touch-action:pan-y}.pgm svg text{font-family:inherit;font-size:11px;fill:var(--text-3)}.pgm svg text.q{font-size:12px;font-weight:800;fill:var(--text);paint-order:stroke;stroke:var(--bg0);stroke-width:4px;stroke-linejoin:round}' +
    '.pgm-l{display:flex;flex-wrap:wrap;gap:4px 18px;font-size:12px;color:var(--text-2);margin-bottom:4px}.pgm-l b{color:var(--text);font-variant-numeric:tabular-nums}.pgm-l svg{display:inline-block;width:12px;height:12px;vertical-align:-2px;margin-right:6px}' +
    '.pgm-tip{position:absolute;z-index:5;pointer-events:none;display:none;max-width:270px;padding:7px 10px;border:1px solid var(--gold-line-hi,var(--gold-line));border-radius:9px;background:linear-gradient(var(--panel),var(--panel)),var(--bg0);color:var(--text);font-size:12px;line-height:1.45}'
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
    var v, i, wd = d.words || {}, unit = wd.unit || 'order';   /* the whole-business graph on Sold listings ROAS names its own marks (31 Dec) */
    h = h.replace('data-pag-svg="1"', 'data-pag-svg="1" data-unit="' + esc(unit) + '"');
    for (v = sc.yMin; v <= sc.yMax + 1e-9; v += sc.yStep) {
      h += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + f(Y(v)) + '" y2="' + f(Y(v)) + '" stroke="var(--gold-line)" stroke-width="1" opacity=".55"/>' +
        '<text class="ax" x="' + (L - 7) + '" y="' + f(Y(v) + 3.5) + '" text-anchor="end">' + gbpAx(v) + '</text>';
    }
    for (v = 0; v <= sc.xMax + 1e-9; v += sc.xStep) {
      h += '<line x1="' + f(X(v)) + '" x2="' + f(X(v)) + '" y1="' + (H - B) + '" y2="' + (H - B + 4) + '" stroke="var(--text-3)" stroke-width="1"/>' +
        '<text class="ax" x="' + f(X(v)) + '" y="' + (H - B + 16) + '" text-anchor="middle">' + gbpAx(v) + '</text>';
    }
    h += '<line x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--text-3)" stroke-width="1"/>' +
      '<text class="ttl" x="' + f(L + pw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">Ad cost per ' + esc(unit) + '</text>' +
      '<text class="ttl" transform="translate(13 ' + f(T + ph / 2) + ') rotate(-90)" text-anchor="middle">Profit per ' + esc(unit) + '</text>';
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
      h += '<circle cx="' + f(X(p0)) + '" cy="' + f(Y(0)) + '" r="4" fill="var(--panel)" stroke="var(--text)" stroke-width="1.6"><title>Break-even: ' + gbp(p0) + ' of ads for one ' + esc(unit) + '</title></circle>';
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
    if (m.sold && m.sold.x !== null) {
      h += '<circle cx="' + f(X(m.sold.x)) + '" cy="' + f(Y(m.sold.y)) + '" r="5" fill="' + C_GEN + '" stroke="var(--panel)" stroke-width="1.5"><title>' + esc(wd.sold) + ': ' + gbp(m.sold.x) + ' an ' + esc(unit) + ', ' + keeps(m.sold.y) + '</title></circle>';
      put(X(m.sold.x), Y(m.sold.y), wd.sold + ' ' + gbp(m.sold.x));
    }
    if (m.all && m.all.x !== null) {
      h += '<circle cx="' + f(X(m.all.x)) + '" cy="' + f(Y(m.all.y)) + '" r="6.5" fill="var(--panel)" stroke="var(--text)" stroke-width="2.2"><title>' + esc(wd.all || 'All orders') + ': ' + gbp(m.all.x) + ' of ads an ' + esc(unit) + ', ' + keeps(m.all.y) + '</title></circle>';
      put(X(m.all.x), Y(m.all.y), (wd.all || 'All orders') + ' ' + gbp(m.all.x));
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
  /* ROAS in one clear box (owner, 30 Dec: "only the graph, and one big highlighted box with break-even ROAS and current
     ROAS, all time, last 7 days, last 3 days; no breakdown, I am not running a calculator here") */
  function rx(v) { return v === null || v === undefined ? '\u2014' : Number(v).toFixed(2) + '\u00d7'; }
  function monthWords(ymd) { var t = String(ymd || ''); return /^\d{4}-\d\d/.test(t) ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(t.slice(5, 7)) - 1] + ' ' + t.slice(0, 4) : ''; }
  function roasBox(d) {
    var R = d.roas; if (!R) { return ''; }
    var be = R.breakeven, tg = R.target;
    var cls = function (v) { return v === null || v === undefined || be === null || be === undefined ? '' : v < be ? ' pag-neg' : (tg !== null && tg !== undefined ? v < tg : num(R.target_gbp) > 0) ? ' pag-mid' : ' pag-pos'; };
    var under = function (w) { return !w ? '' : w.unread ? 'not read just now' : num(w.spend) > 0.005 ? gbp(w.spend) + ' of ads, ' + gbp(w.sales) + ' of sales' : 'no ad spend'; };
    var tile = function (l, w, extra) { return '<div><span>' + l + '</span><b class="' + cls(w && w.roas).trim() + '">' + rx(w ? w.roas : null) + '</b><em>' + under(w) + (extra || '') + '</em></div>'; };
    var h = '<div class="pag-ro"><div class="pag-ro-a">';
    h += '<div><span>Break-even ROAS</span><b>' + rx(be) + '</b><em>' + (be !== null && be !== undefined ? 'under this, an ad order loses money' : num(d.cost) > 0 ? 'it loses before any advert' : 'no cost on record') + '</em></div>';
    if (tg !== null && tg !== undefined) { h += '<div><span>Target ROAS</span><b>' + rx(tg) + '</b><em>keeps the calculator\u2019s target of ' + gbp(R.target_gbp) + '</em></div>'; }
    h += tile('Current ROAS \u00b7 30 days', R.d30);
    h += '</div><div class="pag-ro-b">';
    h += tile('All time', R.all, R.all && R.all.since && num(R.all.spend) > 0.005 ? ', since ' + monthWords(R.all.since) : '');
    h += tile('Last 7 days', R.d7) + tile('Last 3 days', R.d3);
    h += '</div>';
    if (R.line) { h += '<div class="pag-ro-l">' + esc(R.line) + '</div>'; }
    if (R.cpc30 !== null && R.cpc30 !== undefined && R.gen30 !== null && R.gen30 !== undefined) { h += '<div class="pag-ro-s">The 30 days by kind of ad: click ads (CPC) <b class="' + cls(R.cpc30).trim() + '">' + rx(R.cpc30) + '</b> \u00b7 General <b class="' + cls(R.gen30).trim() + '">' + rx(R.gen30) + '</b></div>'; }
    return h + '</div>';
  }
  var HOW = '<details><summary>How to read this graph</summary><ul>' +
    '<li>The line starts at this listing\u2019s profit before ads and falls \u00a31 for every \u00a31 of ads spent to win one order.</li>' +
    '<li>Where the line meets \u00a30 is break-even: the most this listing can spend on ads for one order. Past it the line is red and every order loses money.</li>' +
    '<li>Each mark is what its ads really cost for one order in the 30 days: click ads (CPC, eBay Priority campaigns), General ads (a share of the sale, paid only when it sells) and all its orders together.</li>' +
    '<li>Conversion rate = orders \u00f7 clicks. ROAS = ad sales \u00f7 ad spend. Profit after ads = what is left once the product cost, eBay\u2019s fees and the ad spend are paid.</li>' +
    '<li>Break-even ROAS = the price buyers pay \u00f7 the profit for one order before ads. Under it an ad order loses money. Target ROAS is the same sum with the calculator\u2019s target taken off the profit first.</li>' +
    '<li>The ROAS figures count click ads and General together, as Product history does: current is the 30 days, then every day on record, the last 7 days and the last 3.</li>' +
    '<li>A General fee counts 96p in the pound, the way the company calculator settles VAT; click charges count in full.</li>' +
    '<li>The figures are the company calculator\u2019s, eBay\u2019s ad report and the Sales Analysis days. This box is advice: it changes no ad, price or campaign.</li></ul></details>';
  function boxHtml(d, mode) {
    if (!d) { return ''; }
    var span = d.to ? '30 days to ' + dayWords(d.to) : '';
    var hd = '<div class="pag-hd"><h4>Profit per order after ads</h4><span class="pag-pill' + toneCls(d.tone) + '"><i></i>' + esc(d.head || '') + '</span>' + (span ? '<span class="pag-span">' + esc(span) + ' \u00b7 Management only</span>' : '') + '</div>';
    if (d.state === 'not_live') { return '<div class="pag-box">' + hd + '<div class="pag-dec" style="margin:0">' + esc(d.decision || '') + '</div></div>'; }
    if (d.state === 'nocost') { return '<div class="pag-box">' + hd + '<div class="pag-dec">' + esc(d.decision || '') + '</div>' + roasBox(d) + '</div>'; }
    return '<div class="pag-box">' + hd + '<div class="pag-dec">' + esc(d.decision || '') + '</div>' +
      '<div class="pag-grid"><div class="pag-g">' + svg(d) + legend(d) + '</div><div class="pag-f">' + roasBox(d) + '</div></div>' + HOW + '</div>';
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
      var un = s.getAttribute('data-unit') || 'order'; ro.textContent = gbp(x) + ' of ads for one ' + un + ' \u2192 an ' + un + ' ' + keeps(y);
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
    sync: later, open: openOver, mini: mini, svg: svg,
    seed: function (rows, span) { var now = Date.now(); if (span) { SPAN = span; } (rows || []).forEach(function (r) { if (r && r.item_id) { CACHE[String(r.item_id)] = { d: r, at: now }; } }); }
  };
  if (document.body) { start(); } else { document.addEventListener('DOMContentLoaded', start); }

  /* ================= the page: every live listing, loss-makers first ================= */
  var GROUPS = [['all', 'All listings'], ['loss', 'Losing money after ads'], ['act', 'Click ads not paying'], ['thin', 'Under target'], ['ok', 'Worth running'], ['quiet', 'No sale in 30 days'], ['nocost', 'Cost missing']];
  /* HOW LONG AGO IT WAS LAUNCHED (owner, 1 Jan 2027): the group picked, cut into his seven columns; they add up to the group */
  var AGES = [['w1', '1 week', '0 to 7 days'], ['w2', '2 weeks', '8 to 14 days'], ['w3', '3 weeks', '15 to 21 days'], ['m1', '1 month', '22 to 30 days'], ['m2', '2 months', '31 to 60 days'], ['m3', '3 months', '61 to 90 days'], ['old', 'Over 3 months', '91 days or more'], ['none', 'Launch date missing', '']];
  function nameIn(L, k) { for (var i = 0; i < L.length; i++) { if (L[i][0] === k) { return L[i][1]; } } return ''; }
  function pounds(v) { return '\u00a3' + Math.abs(num(v)).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function ageBoxes(d) {
    var by = {}, all = { n: 0, month: 0, spend: 0 };
    (d.ages || []).forEach(function (a) { by[a.k] = a; all.n += num(a.n); all.month += num(a.month); all.spend += num(a.spend); });
    var one = function (k, name, days, a) {
      return '<button type="button" class="pag-age' + (S.age === k ? ' on' : '') + '" data-pag-age="' + k + '" aria-pressed="' + (S.age === k) + '"><u>' + name + '</u><em>' + days + '</em><strong>' + num(a.n) + '</strong>' +
        (S.group === 'nocost' ? '' : '<span>' + (num(a.month) < -0.004 ? 'Lose <b class="pag-neg">' : 'Keep <b>') + pounds(a.month) + '</b></span>') + '<span>Ads <b>' + pounds(a.spend) + '</b></span></button>';
    };
    return '<div class="pag-ages">' + one('', 'All ages', 'since launch', all) + AGES.filter(function (a) { return a[0] !== 'none' || (by.none && by.none.n); }).map(function (a) { return one(a[0], a[1], a[2], by[a[0]] || {}); }).join('') + '</div>';
  }
  function bornLine(r) {
    if (!r.born) { return '<div class="pag-born">Launch date missing</div>'; }
    return '<div class="pag-born">' + (r.born_src ? 'First seen ' : 'Launched ') + esc(dayWords(r.born) + ' ' + r.born.slice(0, 4)) + ' \u00b7 ' + (r.age === 0 ? 'today' : r.age + (r.age === 1 ? ' day ago' : ' days ago')) + '</div>';
  }
  var S = { group: 'loss', age: '', account: '', q: '', rows: [], total: 0, d: null, open: {}, busy: false, first: true };
  /* LOSSES, MONTH BY MONTH AND WEEK BY WEEK (owner, 2 Jan 2027: "I have no section here to judge month against month"). Every
     account comes in one answer, so an account box only redraws. */
  var LOSS = { by: 'month', month: null, week: null, err: '', fly: {} };
  var LK = ['lost_sold', 'lost_idle', 'kept', 'lose_n', 'idle_n', 'keep_n', 'wait', 'nocost', 'orders'];
  function lossLoad(by) {
    if (LOSS.fly[by]) { return; }
    LOSS.fly[by] = true; LOSS.err = ''; lossPaint();
    api('profitAdsLosses', { by: by }).then(function (d) { LOSS.fly[by] = false; LOSS[by] = d; lossPaint(); })
      ['catch'](function (e) { LOSS.fly[by] = false; LOSS.err = (e && e.message) || 'no answer'; lossPaint(); });
  }
  function lossRows(d) {
    var rows = (d.periods || []).map(function (x) {
      var t = {}; LK.forEach(function (k) { t[k] = 0; });
      Object.keys(x.accounts || {}).forEach(function (a) { if (!S.account || a === S.account) { LK.forEach(function (k) { t[k] += num(x.accounts[a][k]); }); } });
      t.lost = t.lost_sold + t.lost_idle; t.left = t.kept - t.lost; t.n = t.lose_n + t.idle_n; t.x = x;
      var f = dayWords(x.from), e = dayWords(x.to), M = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' }, m = f.split(' ')[1] || '';
      t.name = d.by === 'week' ? f + ' to ' + e : (M[m.slice(0, 3)] || m) + ' ' + x.from.slice(0, 4);
      t.short = d.by === 'week' ? f : m.slice(0, 3);
      t.part = !x.done ? (x.from === x.to ? f + ' only' : 'to ' + e) : x.late ? 'from ' + f : '';
      return t;
    });
    /* against the one before, only when both are whole */
    rows.forEach(function (t, i) { var b = rows[i - 1]; t.diff = b && t.x.done && b.x.done && !t.x.late && !b.x.late ? Math.round((t.lost - b.lost) * 100) / 100 : null; });
    return rows;
  }
  function lossDiff(t) {
    if (t.diff === null) { return ''; }
    if (Math.abs(t.diff) < 0.5) { return 'the same'; }
    return '<span class="' + (t.diff > 0 ? 'pag-neg' : 'pgl-ok') + '">' + (t.diff > 0 ? '\u25b2 ' : '\u25bc ') + pounds(t.diff) + (t.diff > 0 ? ' more' : ' less') + '</span>';
  }
  function lossPaint() {
    var box = $('pagLoss'); if (!box) { return; }
    var by = LOSS.by, d = LOSS[by], word = by === 'week' ? 'week' : 'month';
    var btn = function (on, attr, v, name) { return '<button type="button" class="pag-b' + (on ? ' on' : '') + '" ' + attr + '="' + esc(v) + '" aria-pressed="' + !!on + '">' + esc(name) + '</button>'; };
    var names = {}; if (d) { d.periods.forEach(function (x) { Object.keys(x.accounts || {}).forEach(function (a) { names[a] = 1; }); }); }
    var h = '<div class="pgm"><h3>Losses ' + word + ' by ' + word + (S.account ? ': ' + esc(S.account) : '') + '</h3><div class="pag-boxes">' + btn(by === 'month', 'data-pgl-by', 'month', 'Months') + btn(by === 'week', 'data-pgl-by', 'week', 'Weeks') + '</div>';
    if (d) { h += '<div class="pag-boxes">' + [''].concat(Object.keys(names).sort()).map(function (a) { return btn(S.account === a, 'data-pgl-acct', a, a || 'Every account'); }).join('') + '</div>'; }
    if (!d) { h += LOSS.err ? '<div>The losses did not load: ' + esc(LOSS.err) + ' <button type="button" class="minibtn" id="pglAgain">Try again</button></div>' : '<div>Adding up every order and every ad, ' + word + ' by ' + word + '\u2026</div>'; }
    else if (S.account && !names[S.account]) { h += '<div>' + esc(S.account) + ' is not counted here: what it pays AliExpress is not on record.</div>'; }
    else {
      var R = lossRows(d), full = R.filter(function (t) { return t.x.done; }), last = full[full.length - 1], now = R[R.length - 1];
      var fig = function (k, v, s) { return '<div><u>' + k + '</u><strong>' + v + '</strong><span>' + s + '</span></div>'; };
      h += '<div class="pgl-f">' + (last ? fig('Lost, ' + esc(last.name), pounds(last.lost), last.diff === null ? last.n + ' listings' : lossDiff(last) + ' than the ' + word + ' before') : '') +
        (now && !now.x.done ? fig('Lost so far, ' + esc(by === 'week' ? 'this week' : now.name), pounds(now.lost), esc(now.part) + (now.wait ? ' \u00b7 ' + now.wait + ' orders not bought yet' : '')) : '') + '</div>';
      h += lossSvg(R, Math.max(300, Math.round(box.clientWidth || 1000) - 30), word);
      h += '<div class="pgm-l"><span><i class="pgl-k"></i>Sold, but lost money</span><span><i class="pgl-k b"></i>Ads spent, nothing sold</span></div>';
      h += '<div class="pgl-s"><table class="pgl-t"><thead><tr><th>' + (by === 'week' ? 'Week' : 'Month') + '</th><th>Lost</th><th>Against the ' + word + ' before</th><th>Listings that lost</th><th>Sold, but lost money</th><th>Ads spent, nothing sold</th><th>Kept by the others</th><th>Left after losses</th></tr></thead><tbody>' +
        R.slice().reverse().map(function (t) {
          return '<tr><td><b>' + esc(t.name) + '</b>' + (t.part && !(by === 'week' && t.x.done) ? '<em>' + esc(t.part) + (t.x.done ? '' : ', not finished') + '</em>' : '') + (t.wait ? '<em>' + t.wait + (t.wait === 1 ? ' order' : ' orders') + ' not bought</em>' : '') + (t.nocost ? '<em>' + t.nocost + ' with no cost</em>' : '') + '</td><td><b class="pag-neg">' + pounds(t.lost) + '</b></td><td>' + (lossDiff(t) || '\u2014') + '</td><td>' + t.n +
            '</td><td>' + pounds(t.lost_sold) + '<em>' + t.lose_n + ' listings</em></td><td>' + pounds(t.lost_idle) + '<em>' + t.idle_n + ' listings</em></td><td>' + pounds(t.kept) + '<em>' + t.keep_n + ' listings</em></td><td><b' + (t.left < -0.004 ? ' class="pag-neg"' : '') + '>' + (t.left < -0.004 ? '\u2212' : '') + pounds(t.left) + '</b></td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    box.innerHTML = h + '</div>';
    var ag = $('pglAgain'); if (ag) { ag.onclick = function () { lossLoad(LOSS.by); }; }
    box.querySelectorAll('[data-pgl-by]').forEach(function (b) { b.onclick = function () { LOSS.by = b.getAttribute('data-pgl-by'); lossPaint(); if (!LOSS[LOSS.by]) { lossLoad(LOSS.by); } }; });
    box.querySelectorAll('[data-pgl-acct]').forEach(function (b) { b.onclick = function () { S.account = b.getAttribute('data-pgl-acct'); S.open = {}; lossPaint(); mapPaint(); load(false); }; });
  }
  /* one bar a period: what sold at a loss below, ads with nothing sold above. A period that is not whole is drawn pale, with a dashed edge */
  function lossSvg(R, W, word) {
    var H = 250, L = 52, T = 44, B = 40, ph = H - T - B, step = (W - L - 8) / Math.max(1, R.length), bw = Math.min(64, step * 0.62), hi = 1, g = '', small = step < 74;
    R.forEach(function (t) { hi = Math.max(hi, t.lost); });
    var unit = Math.pow(10, Math.floor(Math.log(hi) / Math.LN10)), tick = hi / unit > 5 ? 2 * unit : hi / unit > 2 ? unit : unit / 2, Y = function (v) { return T + ph - v / hi * ph; };
    for (var v = 0; v <= hi * 1.001; v += tick) { g += '<line x1="' + L + '" x2="' + (W - 4) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="var(--gold-line)"' + (v ? '' : ' stroke-width="1.5"') + '/><text x="' + (L - 7) + '" y="' + (Y(v) + 4).toFixed(1) + '" text-anchor="end">\u00a3' + Math.round(v).toLocaleString('en-GB') + '</text>'; }
    R.forEach(function (t, i) {
      var cx = L + step * (i + 0.5), x = cx - bw / 2, h1 = t.lost_sold / hi * ph, h2 = t.lost_idle / hi * ph, whole = t.x.done && !t.x.late, y1 = T + ph - h1, top = y1 - h2, two = h1 > 3 && h2 > 3 ? 2 : 0;
      var said = t.name + (t.part ? ' (' + t.part + ')' : '') + ': lost ' + pounds(t.lost) + ', ' + t.n + ' listings. Sold at a loss ' + pounds(t.lost_sold) + ', ads with nothing sold ' + pounds(t.lost_idle) + '. Kept by the others ' + pounds(t.kept) + '.';
      g += '<g' + (whole ? '' : ' opacity=".5"') + '><title>' + esc(said) + '</title><rect x="' + (cx - step / 2).toFixed(1) + '" y="' + T + '" width="' + step.toFixed(1) + '" height="' + ph + '" fill="transparent"/>' +
        '<rect x="' + x.toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0, h1).toFixed(1) + '" fill="var(--bad)"/>' +
        '<rect x="' + x.toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0, h2 - two).toFixed(1) + '" rx="3" fill="var(--warn)"/>' +
        (whole ? '' : '<rect x="' + x.toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (h1 + h2).toFixed(1) + '" fill="none" stroke="var(--text-2)" stroke-dasharray="4 3"/>') + '</g>';
      g += '<text class="v" x="' + cx.toFixed(1) + '" y="' + (top - 7).toFixed(1) + '" text-anchor="middle">\u00a3' + Math.round(t.lost).toLocaleString('en-GB') + '</text>';
      if (t.diff !== null && Math.abs(t.diff) >= 0.5) { g += '<text x="' + cx.toFixed(1) + '" y="' + (top - 22).toFixed(1) + '" text-anchor="middle" style="fill:var(--' + (t.diff > 0 ? 'bad' : 'ok') + ');font-weight:800">' + (t.diff > 0 ? '\u25b2' : '\u25bc') + ' ' + Math.round(Math.abs(t.diff)).toLocaleString('en-GB') + '</text>'; }
      if (!small || i % 2 === (R.length - 1) % 2) { g += '<text class="m" x="' + cx.toFixed(1) + '" y="' + (H - B + 17) + '" text-anchor="middle">' + esc(t.short) + '</text>' + (t.part && word === 'month' ? '<text x="' + cx.toFixed(1) + '" y="' + (H - B + 32) + '" text-anchor="middle">' + esc(t.x.done ? t.part : 'so far') + '</text>' : !t.x.done ? '<text x="' + cx.toFixed(1) + '" y="' + (H - B + 32) + '" text-anchor="middle">so far</text>' : ''); }
    });
    return '<svg class="pgl-g" viewBox="0 0 ' + W + ' ' + H + '" height="' + H + '" role="img" aria-label="Money lost ' + word + ' by ' + word + ', in pounds; the table below holds the same figures">' + g + '</svg>';
  }
  /* THE ADS MAP (owner, 1 Jan 2027): one mark per live listing with ad spend. Across: what its ads cost in the 30 days. Up: what it
     kept after them. Both axes are square-root scales, so many small listings and a few big ones are readable together. It follows
     the account boxes; a click on a mark opens that listing's own graph. */
  var MAP = null, MAPERR = '';
  function mapLoad() {
    api('profitAdsBoard', { map: 1, group: 'all', limit: 1 }).then(function (d) { MAP = d; MAPERR = ''; mapPaint(); })
      ['catch'](function (e) { MAPERR = (e && e.message) || 'no answer'; mapPaint(); });
  }
  function ageKey(n) { return n < 0 ? 'none' : n <= 7 ? 'w1' : n <= 14 ? 'w2' : n <= 21 ? 'w3' : n <= 30 ? 'm1' : n <= 60 ? 'm2' : n <= 90 ? 'm3' : 'old'; }
  function mapPaint() {
    var box = $('pagMap'); if (!box) { return; }
    if (!MAP || !MAP.map) {
      box.innerHTML = MAPERR ? '<div class="pgm">The ads map did not load: ' + esc(MAPERR) + ' <button type="button" class="minibtn" id="pgmAgain">Try again</button></div>' : '';
      var ag = $('pgmAgain'); if (ag) { ag.onclick = function () { MAPERR = ''; mapPaint(); mapLoad(); }; }
      return;
    }
    var M = MAP.map, pts = (M.pts || []).filter(function (p) { return (!S.account || p[1] === S.account) && (!S.age || (p[5] === S.group || S.group === 'all') && ageKey(p[6]) === S.age); }), un = { nocost: 0, nocost_spend: 0, noads: 0 };
    Object.keys(M.left || {}).forEach(function (a) { if (!S.account || a === S.account) { Object.keys(un).forEach(function (k) { un[k] += num(M.left[a][k]); }); } });
    var W = Math.max(320, Math.round(box.clientWidth || 1000) - 30), H = W < 620 ? 340 : 430, L = 54, R = 16, T = 20, B = 42, pw = W - L - R, ph = H - T - B;
    var rt = function (v) { return v < 0 ? -Math.sqrt(-v) : Math.sqrt(v); }, hi = 1, lo = -1, xm = 1;
    pts.forEach(function (p) { xm = Math.max(xm, p[3]); hi = Math.max(hi, p[4]); lo = Math.min(lo, p[4]); });
    var x1 = rt(xm) * 1.03, y1 = rt(hi) * 1.05, y0 = rt(lo) * 1.05;
    var X = function (v) { return L + rt(v) / x1 * pw; }, Y = function (v) { return T + (y1 - rt(v)) / (y1 - y0) * ph; };
    var ST = [1, 5, 10, 25, 50, 100, 200, 400, 800, 1600, 3200], loss = 0, win = 0, lossSum = 0, winSum = 0, ring = 0, marks = '', rings = '', g = '', lastPx = -99;
    pts.forEach(function (p) {
      var x = X(p[3]), y = Y(p[4]);
      if (p[4] < 0) { loss++; lossSum += p[4]; marks += '<path d="M' + x.toFixed(1) + ' ' + (y - 4.6).toFixed(1) + 'l4.6 8h-9.2z" fill="var(--bad)" fill-opacity=".72"/>'; }
      else { win++; winSum += p[4]; marks += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.7" fill="var(--ok)" fill-opacity=".62"/>'; }
      if (p[8]) { ring++; rings += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="8" fill="none" stroke="var(--warn)" stroke-width="2"/>'; }
    });
    var big = function (v) { return '\u00a3' + Math.abs(v).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var wrd = function (v) { return (v < 0 ? '\u2212' : '') + '\u00a3' + Math.abs(v); };
    [0].concat(ST).forEach(function (v) { if (v <= xm * 1.06 && X(v) - lastPx > 34) { lastPx = X(v); g += '<text x="' + X(v).toFixed(1) + '" y="' + (H - B + 16) + '" text-anchor="middle">' + wrd(v) + '</text>'; } });
    [1, -1].forEach(function (sg) {
      var last = Y(0);
      ST.forEach(function (v) { v = v * sg; if (v > hi * 1.06 || v < lo * 1.06) { return; } var y = Y(v); if (Math.abs(y - last) < 22) { return; } last = y; g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="var(--gold-line)"/><text x="' + (L - 7) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end">' + wrd(v) + '</text>'; });
    });
    g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="var(--text-2)" stroke-width="1.5"/><text x="' + (L - 7) + '" y="' + (Y(0) + 4).toFixed(1) + '" text-anchor="end" style="fill:var(--text);font-weight:800">\u00a30</text>' +
      '<text x="' + (L + pw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">Ad spend in the 30 days</text><text x="' + L + '" y="' + (T - 7) + '">Left after ads</text>';
    var key = function (s) { return '<svg viewBox="0 0 12 12" aria-hidden="true">' + s + '</svg>'; };
    box.innerHTML = '<div class="pgm"><h3>Ads map' + (S.age ? ': ' + nameIn(GROUPS, S.group) + ', ' + nameIn(AGES, S.age).toLowerCase() : '') + '</h3><div class="pgm-l"><span>' + key('<path d="M6 1l5 9H1z" fill="var(--bad)"/>') + '<b>' + loss + '</b> lose <b>' + big(lossSum) + '</b></span><span>' + key('<circle cx="6" cy="6" r="4.5" fill="var(--ok)"/>') + '<b>' + win + '</b> keep <b>' + big(winSum) + '</b></span>' +
      (M.refunds_read ? '<span>' + key('<circle cx="6" cy="6" r="4.6" fill="none" stroke="var(--warn)" stroke-width="2"/>') + '<b>' + ring + '</b> with high refunds</span>' : '<span>Refund marks could not be read just now</span>') +
      (S.age ? '' : '<span>Not on the map, cost missing: <b>' + un.nocost + '</b>' + (un.nocost_spend > 0.004 ? ' (' + big(un.nocost_spend) + ' of ads)' : '') +'</span>') + '</div>' +
      (pts.length ? '<svg id="pgmSvg" viewBox="0 0 ' + W + ' ' + H + '" height="' + H + '" role="img" aria-label="Ad spend against money left after ads: ' + loss + ' listings lose, ' + win + ' keep">' + g + marks + rings + '<text class="q" x="' + (W - R - 4) + '" y="' + (T + 10) + '" text-anchor="end">Spends and keeps money</text><text class="q" x="' + (W - R - 4) + '" y="' + (H - B - 8) + '" text-anchor="end">Spends and loses money</text>' + '<circle id="pgmOn" r="7" fill="none" stroke="var(--text)" stroke-width="2" visibility="hidden"/></svg>' : '<div class="empty">No listing with ad spend and a known cost here.</div>') + '<div class="pgm-tip" id="pgmTip"></div></div>';
    var s = $('pgmSvg'), tip = $('pgmTip'), on = $('pgmOn'); if (!s) { return; }
    var near = function (e) {
      var r = s.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * W, my = (e.clientY - r.top) / r.height * H, best = null, bd = 18 * 18;
      pts.forEach(function (p) { var dx = X(p[3]) - mx, dy = Y(p[4]) - my, q = dx * dx + dy * dy; if (q < bd) { bd = q; best = p; } });
      return best;
    };
    var hide = function () { tip.style.display = 'none'; on.setAttribute('visibility', 'hidden'); s.style.cursor = ''; };
    s.onpointermove = function (e) {
      var p = near(e); if (!p) { hide(); return; }
      var x = X(p[3]), y = Y(p[4]);
      on.setAttribute('cx', x); on.setAttribute('cy', y); on.setAttribute('visibility', 'visible'); s.style.cursor = 'pointer';
      tip.innerHTML = '<b>' + esc(p[2] || p[0]) + '</b><br>' + esc(p[1]) + '<br>Ads ' + gbp(p[3]) + ', ' + keeps(p[4]) + (p[6] >= 0 ? '<br>Launched ' + (p[6] === 0 ? 'today' : p[6] + (p[6] === 1 ? ' day ago' : ' days ago')) : '') + (p[8] ? '<br>Refunds: ' + p[7] + ' of ' + p[8] + ' orders' : '');
      tip.style.display = 'block';
      var k = s.getBoundingClientRect().width / W, px = 14 + x * k, top = s.getBoundingClientRect().top - s.parentNode.getBoundingClientRect().top + y * k;
      tip.style.left = Math.max(6, x > W / 2 ? px - tip.offsetWidth - 14 : px + 14) + 'px'; tip.style.top = Math.max(6, top - tip.offsetHeight / 2) + 'px';
    };
    s.onpointerleave = hide;
    s.onclick = function (e) { var p = near(e); if (p) { hide(); openOver(p[0]); } };
  }
  var mapTimer = null;
  window.addEventListener('resize', function () { if (!$('pagMap')) { return; } clearTimeout(mapTimer); mapTimer = setTimeout(function () { lossPaint(); mapPaint(); }, 200); });

  function load(more) {
    if (S.busy) { S.again = !more || S.again; return; }   /* asked while a read is out: read once more after it */
    S.busy = true; S.again = false;
    var off = more ? S.rows.length : 0;
    api('profitAdsBoard', { group: S.group, age: S.age, account: S.account, q: S.q, offset: off, limit: 30 }).then(function (d) {
      S.busy = false; if (S.again) { load(false); return; }
      S.d = d; S.total = d.total || 0;
      window.PAG.seed(d.rows, { from: d.from, to: d.to, at: d.at });
      S.rows = more ? S.rows.concat(d.rows || []) : (d.rows || []);
      /* the first look opens on the loss-makers; a desk with none opens on everything */
      if (S.first && !more && S.group === 'loss' && !S.age && !S.rows.length && d.counts && d.counts.all) { S.first = false; S.group = 'all'; load(false); return; }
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
    return '<div class="pag-row"><div class="pag-rt" data-pag-row="' + esc(id) + '"><div class="pc">' + cell + bornLine(r) + '</div>' + mini(r) +
      '<div class="pag-nums">' + numBox('Before ads', money(r.p0)) + numBox('Ads an order', a && a.x !== null ? gbp(a.x) : '\u2014') + numBox('After ads', a && a.y !== null && a.y !== undefined ? money(a.y) : '\u2014') +
      numBox('Sold 30d', String(num(n.units))) + numBox('After ads, 30d', r.p0 === null || r.p0 === undefined ? '\u2014' : money(n.month)) + '</div>' +
      '<span class="pag-pill' + toneCls(r.tone) + '"><i></i>' + esc(r.head || '') + '</span></div>' +
      (open ? '<div data-pag-box="' + esc(id) + '"></div>' : '') + '</div>';
  }
  function paint() {
    var box = $('pagBody'), d = S.d; if (!box || !d) { return; }
    var c = d.counts || {}, h = '';
    h += '<div class="pag-boxes">' + GROUPS.map(function (g) { return '<button type="button" class="pag-b' + (S.group === g[0] ? ' on' : '') + '" data-pag-group="' + g[0] + '">' + g[1] + ' <b>' + num(c[g[0]]) + '</b></button>'; }).join('') + '</div>' + ageBoxes(d);
    h += '<div class="pag-boxes">' + [''].concat(d.accounts || []).map(function (a) { return '<button type="button" class="pag-b' + (S.account === a ? ' on' : '') + '" data-pag-acct="' + esc(a) + '">' + esc(a || 'Every account') + '</button>'; }).join('') +
      '<input class="pag-q" id="pagQ" type="search" placeholder="Item id or part of a title, then Enter" value="' + esc(S.q) + '"></div>';
    h += '<div class="pag-sum">The ' + num(c.loss) + ' listings losing money after ads lose <b class="pag-neg">' + gbp(Math.abs(num(d.loss_month))) + '</b> between them over the 30 days to ' + esc(dayWords(d.to)) + '. Showing ' + S.rows.length + ' of ' + S.total + (S.age ? ' launched in the box picked' : '') + ', the biggest loss first.</div>';
    h += S.rows.length ? S.rows.map(rowHtml).join('') : '<div class="card"><div class="bd">No listing is in this group.</div></div>';
    if (S.rows.length < S.total) { h += '<button type="button" class="pag-b" id="pagMore">Show 30 more</button>'; }
    box.innerHTML = h;
    var st = $('pagStamp'); if (st) { st.textContent = 'every live listing \u00b7 the 30 days to ' + dayWords(d.to) + ' \u00b7 read ' + (d.at ? new Date(d.at).toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' }) + ' UK' : ''); }
    box.querySelectorAll('[data-pag-group]').forEach(function (b) { b.onclick = function () { if (S.busy) { return; } S.group = b.getAttribute('data-pag-group'); S.age = ''; S.open = {}; load(false); mapPaint(); }; });
    box.querySelectorAll('[data-pag-age]').forEach(function (b) { b.onclick = function () { if (S.busy) { return; } S.age = b.getAttribute('data-pag-age'); S.open = {}; load(false); mapPaint(); }; });
    box.querySelectorAll('[data-pag-acct]').forEach(function (b) { b.onclick = function () { S.account = b.getAttribute('data-pag-acct'); S.open = {}; load(false); lossPaint(); mapPaint(); }; });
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
        '<li>Profit before ads is the company calculator\u2019s Actual profit with no advert, at the price buyers paid over 30 days (the list price when nothing sold). The cost is what the last 30 days\u2019 orders of that listing really cost a unit; when none was bought in 30 days, the Main Sheet\u2019s cost, then older orders, the hunt and the supplier link. No cost on record = no line.</li>' +
        '<li>The marks are 30 finished days ending on the last day eBay\u2019s ad report has published: click ads (CPC) by the orders eBay credits to them, General ads by their fee, and all orders together.</li>' +
        '<li>Losing money after ads comes first, the biggest loss over the 30 days leading. Then click ads that are not paying, listings under the calculator\u2019s target, those worth running, those with no sale, and those with no cost.</li>' +
        '<li>Beside the graph is one ROAS box and nothing else: break-even ROAS, target ROAS, current ROAS (the 30 days), all time, the last 7 days and the last 3. Red is under break-even, amber is between break-even and target, green is at or above target.</li>' +
        '<li><b>Losses month by month</b> adds up what every losing listing lost in that month, each judged on the whole month: the ones that sold and still lost money, and the ones that spent on ads and sold nothing. It is the orders\u2019 own money: what the buyer paid, eBay\u2019s fee, the AliExpress cost paid, refunds, and every ad <b>with its 20% VAT</b>, as on Sold listings ROAS. \u201cKept by the others\u201d less \u201cLost\u201d is the true profit left.</li>' +
        '<li>A month runs from the 1st to its last day, a week Monday to Sunday, by UK day. The running one stops at yesterday, is drawn pale and is never compared. Ad spend is on record from 13 August 2026, so August starts there. Weeks do not add up to their month: a listing that lost in one week can win it back in the next.</li>' +
        '<li>The boxes and the list further down use the calculator\u2019s profit over the last 30 days with ads before VAT, so their loss is a different, lower-ad-cost reading of the same listings. Yaseen Bhai and Rabia Masood are not in the losses by month or week: what they pay AliExpress is not on record. A late refund can still move a finished month.</li>' +
        '<li>The ads map shows every live listing that spent on ads: ad spend across, what it kept or lost after ads up. The axes are stretched at the small end. An amber ring is a product with 20 or more orders and 10% or more of them refunded over 90 days, as on Product Returns. Listings with no cost on record are counted beside the map, never drawn at \u00a30.</li>' +
        '<li>The launch boxes split the group picked by days since launch: 0 to 7, 8 to 14, 15 to 21, 22 to 30, 31 to 60, 61 to 90, and 91 or more. They add up to the group. The launch date is eBay\u2019s start date, or the day the portal first saw the listing when eBay gave none (\u201cFirst seen\u201d). The money is always the same 30 days, so a listing under 30 days old shows its whole life so far. A box also narrows the list and the ads map.</li>' +
        '<li>The sentence on each listing is advice. Nothing on this page pauses, moves or prices anything; the ad rules and the people who run them do that.</li>' +
        '<li>The same box opens by itself on Product history, the Ads command centre, the Peak pages and the Price revision card, and as a small line beside products on the other advertising pages.</li></ul></details>' +
        '<div id="pagLoss" class="enter d2"></div>' +
        '<div id="pagMap" class="enter d2"></div>' +
        '<div id="pagBody" class="enter d2"><div class="spinner"></div></div>';
    },
    init: function () { S.first = true; S.age = ''; S.open = {}; S.rows = []; LOSS.month = LOSS.week = null; lossLoad(LOSS.by); mapPaint(); load(false); mapLoad(); }
  };
})();

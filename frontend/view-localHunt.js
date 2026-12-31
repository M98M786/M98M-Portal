/* M98M Portal — Local Hunting (UK suppliers).
 * 26 Dec 2026 (owner: "blocks of 15 up to about 100 pounds; a product that meets 70% of the rules is shown too;
 * delivery ideally in 3 days, up to 7 accepted; damaged-only returns accepted; keep away from violation risk; the
 * supplier accounts are recorded in the portal; study the stock every week, set a safety threshold, warn me in
 * time and give me a suggestion box; show the Product Hunt page's demand proof on every product"): products held
 * in the UK by UK suppliers, found by the collector on the office PC, matched on eBay UK to the same product and
 * costed by the company calculator. Four tabs, all click boxes: Products, Suppliers, Supplier e-mails, Stock guard.
 * The page draws what the Engine sends and works no figure of its own. The decision brief of an open product is
 * the Product Hunt page's own (window.HB_PANE in view-hunting.js). Approve sends a filled-in hunt to Hunt approvals
 * through the ordinary submitHunt. No password is ever shown, asked for or kept on this page.
 * The evening of 26 Dec 2026 (owner: "show me what their return policy is and how long they take to deliver; do not
 * reflect my rules to me here" and "if the first supplier is not profitable, search further for a supplier"): a
 * label carries the supplier's own terms and never a rule (the rules stand in "Rules of this page" only); the list
 * "Cheaper supplier wanted" and, on every row, the same product at other suppliers.
 * Engine: lhDesk · lhBrief · lhDecide · lhSupplierSave.   Sheet: submitHunt. */
(function () {
  'use strict';

  var LH_ROLES = ['Management', 'Ops Head'];
  var LH = { tab: 'products', block: 0, filter: 'show', q: '', supplier: '', supName: '', page: 0, data: null, sig: '', seq: 0, loading: false, err: '', painted: '',
    open: '', confirm: '', busy: {}, sending: '', sendErr: '', sentWait: {}, br: {}, brT: null, period: 'r90', col: '', pct: 5,
    sState: 'all', sNow: 'all', sQ: '', sMore: 0, sCut: '', edit: '', form: null, form0: null, formErr: '', zone: 'all', qT: null, timer: null, dataTab: '', follow: '', said: {}, marking: {}, keep: {} };

  /* the seven cost blocks, the stock zones and the funnel words of the design: used only until the Engine's own arrive */
  var LH_BLOCKS = [[1, 0.01, 15.99], [2, 16, 30], [3, 30.01, 45], [4, 45.01, 60], [5, 60.01, 75], [6, 75.01, 90], [7, 90.01, 105]];
  var LH_FUNNEL = [['found', 'Found'], ['written', 'Written to'], ['replied', 'Replied'], ['yes', 'Yes in writing'], ['account', 'Account open'], ['connected', 'Prices connected'], ['tested', 'Test parcels passed'], ['live', 'Live on Products'], ['out', 'Left out']];
  var LH_TABS = [['products', 'Products'], ['suppliers', 'Suppliers'], ['mail', 'Supplier e-mails'], ['guard', 'Stock guard']];
  var LH_FILTERS = [['show', 'Shown'], ['proven', 'Pays \u00b7 sales proven'], ['pays', 'Pays'], ['ideas', 'Ideas'], ['under', 'Score 50 to 69'], ['check', 'Photo to check'], ['brand', 'Brand \u00b7 care'], ['fresh', 'New on eBay'], ['seek', 'Cheaper supplier wanted'], ['short', 'Shortlisted'], ['sent', 'Sent to Hunt approvals'], ['skip', 'Skipped']];
  /* why a product is kept out, in plain words and without a rule's figure: the Engine's own words come first */
  var LH_HIDE = { oos: 'out of stock', ours: 'we already list it', risk: 'policy risk', slow: 'the delivery takes too long', refused: 'the supplier refuses eBay or does not send single orders', over: 'the cost is above the top cost block', nomatch: 'no same product on eBay' };
  var LH_SEEK_WORDS = 'These sell on eBay but do not pay from this supplier. The office PC looks for the same product at every other supplier it can read, and on the web, for a price at which it pays. When it finds one, the cheaper supplier appears on the row and as its own product in the main list.';
  /* the hunt form's own boxes (the sheet's column names, one of them misspelt there): only these travel with a hunt */
  var LH_FORM_COLS = ['Seasonal', 'Main Keyword Terapeak link', 'Image Link of avg sold price', 'Image Link of Zik analytics', 'Terapeak overview', 'Temu Link', 'Product Link 1 Main supplier', 'Product Link 2', 'Product Link 3', 'Ebay Link', 'Title', 'Image Link', 'DESCRIPTION', 'Category', 'Source Price', 'E-Bey Caluclator + \u00a34', 'CPC Selling Chance', 'Sell Through', 'Competitors', 'TOP THREE SALES', 'Total Competitors on main keyword', 'Price Range ANALYSIS', 'Sold Unit ANALYSIS', 'Comment', 'High Price Link', 'Prime Competitor Selling Price', 'Competitor High Selling Price', 'Campaign category', 'Terapeak Second Page'];
  var LH_ADV = ['General Dynamic', '75% Low DYN', '80% Medium DYN', '85% Medium DYN', '90% High CPC LOW', '95% High  CPC PRO', '100 % Strong ', 'General 10%', 'General 5%'];
  var LH_SELL = 'E-Bey Caluclator + \u00a34';
  var LH_OVERRIDE = 'Local Hunting: a UK supplier\u2019s product; Terapeak pages and supplier links 2 and 3 do not apply';
  var LH_ZIK = 'Not used \u2014 Zik retired 19 Dec 2026';
  /* the first message to a supplier, as the owner saw it in the sample. Square brackets are filled in at sending. */
  var LH_MESSAGE = 'Hello,\n\nWe are [company name], company number [number]. We sell on eBay UK every day and would like a dropship trade account.\n\nPlease can you tell us:\n1. Do you agree in writing to us selling on eBay UK, with you sending orders to our buyers?\n2. Which products or brands may we not sell there?\n3. What are the trade prices, with or without VAT?\n4. What does one parcel cost, up to 1kg and up to 2kg?\n5. What are the cut-off and delivery times?\n6. Do you give a stock file, and how many days do you accept returns?\n\nWe would start with a small test order.\n\nThank you, [your name], [phone]';

  VIEW_CSS.push(
    '.lh-go{cursor:pointer;transition:border-color .15s}.lh-go:hover{border-color:var(--blue)}.lh-go.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.lh-funnel{grid-template-columns:repeat(auto-fit,minmax(108px,1fr));gap:8px}.lh-funnel .hi-tile{padding:9px 11px}.lh-funnel .hi-tile b{font-size:18px}.lh-funnel .hi-tile.z b{color:var(--text-3)}' +
    '.lh-status{font-size:11.5px;color:var(--text-3);font-weight:700;margin:0 4px;line-height:1.5}.lh-status b{color:var(--text-2)}' +
    '.lh-progbox{margin:0 0 10px;padding:9px 12px}.lh-proghead{display:flex;gap:4px 14px;flex-wrap:wrap;align-items:baseline;justify-content:space-between;font-size:11.5px;font-weight:700;color:var(--text-3);margin-bottom:4px}.lh-proghead .k{margin:0}.lh-proghead b{color:var(--text)}.lh-prog td,.lh-prog th{padding-top:4px;padding-bottom:4px}.lh-olddays{margin-top:5px}' +
    '.lh-fold{margin:3px 0 0}.lh-fold>summary{font-size:11px;font-weight:700;color:var(--lhf,var(--text-3));cursor:pointer}.lh-fold>div{font-size:11.5px;line-height:1.45;color:var(--text-2);font-weight:600}' +
    '.lh-soft{border:1px solid var(--gold-line);background:var(--panel-2);border-radius:11px;padding:8px 13px;font-size:12px;line-height:1.5;color:var(--text-2);font-weight:600;margin:0 0 10px}' +
    '.lh-nopic{width:50px;height:50px;border-radius:9px;border:1px dashed var(--gold-line-hi);flex:0 0 auto}' +
    '.lh-row{cursor:pointer}.lh-gold{color:var(--gold-a);border-color:var(--gold-a)}.lh-crit{background:var(--bad);border-color:var(--bad);color:#fff}' +
    '.lh-confirm{border:1px solid var(--gold-a);border-radius:10px;background:var(--panel);padding:9px 12px;margin-top:8px;font-size:12.5px;font-weight:700;line-height:1.5;display:flex;gap:8px 12px;flex-wrap:wrap;align-items:center}' +
    '.lh-flow{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:11.5px;font-weight:700;color:var(--text-3)}.lh-flow span{border:1px solid var(--gold-line);border-radius:99px;padding:3px 10px;background:var(--panel-2);color:var(--text-2)}.lh-flow span.on{border-color:var(--ok);color:var(--ok)}.lh-flow i{font-style:normal;opacity:.6}' +
    '.lh-cards{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(330px,1fr))}' +
    '.lh-sug{border:1px solid var(--gold-line-hi);border-radius:10px;padding:9px 11px;margin-top:9px;background:var(--panel-2);font-size:12px;line-height:1.5;color:var(--text-2);font-weight:600}.lh-sug.critical,.lh-sug.red{border-color:var(--bad)}.lh-sug.amber{border-color:var(--warn)}.lh-sug .h{font-weight:800;color:var(--text);margin-bottom:3px}' +
    '.lh-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--blue-2);margin-left:5px;vertical-align:middle}' +
    '.lh-pre{white-space:pre-wrap;font:inherit;font-size:12.5px;line-height:1.55;margin:0;color:var(--text)}' +
    '.lh-pager{display:flex;gap:10px;align-items:center;justify-content:flex-end;margin-top:10px;font-size:12px;font-weight:700;color:var(--text-3)}' +
    '.lh-two{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));margin-top:12px}' +
    '.lh-edit .hi-row{margin:0 0 8px}.lh-edit .hi-row .lab{min-width:150px}' +
    /* a supplier's own terms are a fact, not a verdict: a plain label that wraps, with no pass or fail colour */
    '.hi-pill.lh-say{display:block;width:fit-content;max-width:100%;white-space:normal;border-radius:9px;line-height:1.35;text-align:left;margin:3px 0;color:var(--text-2);border-color:var(--gold-line-hi)}' +
    '.lh-terms{border:1px solid var(--gold-line);border-radius:10px;padding:8px 11px;margin:0 0 9px;background:var(--panel-2)}.lh-terms .h{font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;font-weight:800;color:var(--text-3);margin-bottom:4px}' +
    '.lh-term{display:grid;grid-template-columns:70px minmax(0,1fr);gap:8px;font-size:12.5px;line-height:1.45;padding:3px 0;font-weight:600;color:var(--text-2)}.lh-term>span{color:var(--text-3);font-weight:700}.lh-term b{color:var(--text)}' +
    '.lh-also{font-size:11.5px;color:var(--text-2);font-weight:600;line-height:1.45;margin-top:5px}.lh-also b{color:var(--text);font-variant-numeric:tabular-nums}' +
    '.lh-quiet{background:none;border:0;padding:0;margin-top:3px;font:inherit;font-size:11px;font-weight:700;color:var(--text-3);text-decoration:underline;cursor:pointer;text-align:left}.lh-quiet:hover{color:var(--text)}.lh-quiet[disabled]{opacity:.5;cursor:default}'
  );

  /* ---------- small helpers ---------- */
  function lhS(v) { return String(v == null ? '' : v).trim(); }
  function lhA(v) { return esc(v).replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function lhN(v) { if (v === null || v === undefined || v === '') { return null; } var n = Number(v); return isFinite(n) ? n : null; }
  function lhGbp(v) { var n = lhN(v); if (n === null) { return '\u2014'; } return (n < 0 ? '\u2212\u00a3' : '\u00a3') + Math.abs(n).toFixed(2); }
  function lhInt(v) { var n = lhN(v); return n === null ? '\u2014' : Math.round(n).toLocaleString('en-GB'); }
  function lhPounds(v) { var n = lhN(v); return n === null ? '' : '\u00a3' + (Math.round(n * 100) % 100 ? n.toFixed(2) : String(Math.round(n))); }
  /* a picture or a link is used only when it is https */
  function lhUrl(u) { u = lhS(u); return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; }
  function lhMgmt() { return !!(STATE.user && (STATE.user.super || STATE.user.role === 'Management')); }
  function lhAgo(iso) {
    var t = Date.parse(lhS(iso)); if (!isFinite(t)) { return ''; }
    var h = (Date.now() - t) / 3600000;
    if (h < 1) { return Math.max(1, Math.round(h * 60)) + ' min ago'; }
    if (h < 48) { return Math.round(h) + ' h ago'; }
    return Math.round(h / 24) + ' days ago';
  }
  function lhDay(ymd) { var t = Date.parse(lhS(ymd).slice(0, 10) + 'T12:00:00Z'); return isFinite(t) ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' }) : ''; }
  function lhDays(a, b) {
    a = lhN(a); b = lhN(b);
    if (a === null && b === null) { return ''; }
    if (a === null || b === null || a === b) { var one = a === null ? b : a; return one + (one === 1 ? ' day' : ' days'); }
    return a + ' to ' + b + ' days';
  }
  function lhRules() { return (LH.data && LH.data.rules) || {}; }
  function lhMinP() { var n = lhN(lhRules().min_profit); return n === null ? 3 : n; }
  function lhIdeaP() { var n = lhN(lhRules().idea_profit); return n === null ? 2 : n; }
  function lhUp(k, dflt) { var n = lhN(lhRules()[k]); return n === null ? dflt : n; }
  function lhCol(v) { var n = lhN(v); return n === null ? 'var(--text-3)' : n >= lhMinP() ? 'var(--ok)' : n >= lhIdeaP() ? 'var(--warn)' : 'var(--bad)'; }
  function lhScoreCls(s) { s = Number(s) || 0; return s >= 70 ? 'g' : s >= 50 ? 'a' : 'r'; }
  function lhInfo(label, html) { return '<details class="hi-i"><summary title="click to read">\u24d8 ' + esc(label) + '</summary><div>' + html + '</div></details>'; }
  /* a label. Tone `info` is a supplier's own term (how long they take, what they take back): a fact, so it has no
     pass or fail colour. A tone this page does not know is drawn plain, never broken. */
  function lhPill(t, s) { return '<span class="hi-pill' + (t === 'ok' ? ' ok' : t === 'warn' ? ' warn' : t === 'bad' ? ' bad' : t === 'gold' ? ' lh-gold' : t === 'info' ? ' lh-say' : '') + '">' + esc(s) + '</span>'; }
  function lhPillList(r) { return (Array.isArray(r && r.pills) ? r.pills : []).filter(function (p) { return p && typeof p === 'object' && lhS(p.s); }).map(function (p) { return { t: lhS(p.t), s: lhS(p.s) }; }); }
  /* the same eBay product at other suppliers, cheapest first, as the Engine sends them */
  function lhOthers(r) { return (Array.isArray(r && r.others) ? r.others : []).filter(function (x) { return x && typeof x === 'object' && lhS(x.name); }); }
  function lhBox(act, v, label, on, n, extra) { return '<button type="button" class="hi-box sm' + (on ? ' on' : '') + '" data-lh="' + act + '" data-v="' + lhA(v) + '"' + (extra || '') + '>' + esc(label) + (n != null ? ' <b>' + esc(String(n)) + '</b>' : '') + '</button>'; }
  function lhStock(n) { n = lhN(n); return n === null ? 'stock not known' : n === 0 ? 'out of stock' : n < 0 ? 'in stock, count not given' : 'UK stock ' + lhInt(n); }
  function lhRow(id) { var rows = (LH.data && LH.data.rows) || []; for (var i = 0; i < rows.length; i++) { if (String(rows[i].id) === String(id)) { return rows[i]; } } return null; }
  function lhSup(id) { var l = (LH.data && LH.data.suppliers) || []; for (var i = 0; i < l.length; i++) { if (String(l[i].id) === String(id)) { return l[i]; } } return null; }
  function lhHas(r, flag) { return ((r && r.flags) || []).indexOf(flag) >= 0; }
  function lhFunnelLabel(k) {
    var f = (LH.data && LH.data.funnel) || [], i;
    for (i = 0; i < f.length; i++) { if (f[i].k === k && f[i].label) { return f[i].label; } }
    for (i = 0; i < LH_FUNNEL.length; i++) { if (LH_FUNNEL[i][0] === k) { return LH_FUNNEL[i][1]; } }
    return lhS(k);
  }
  function lhPic(u, size) { u = lhUrl(u); return u ? '<img src="' + lhA(u) + '" alt="" loading="lazy" referrerpolicy="no-referrer"' + (size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '') + '>' : '<div class="lh-nopic"' + (size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '') + '></div>'; }
  /* the pinned heading row of the product table sits at the top of the page's own scroll area */
  function lhPin() {
    try {
      var m = $('mainView'); if (!m) { return; }
      m.style.setProperty('--hi-top', '-' + (parseFloat(getComputedStyle(m).paddingTop) || 0) + 'px');
      m.querySelectorAll('.hi-ptbl').forEach(function (t) { var th = t.tHead && t.tHead.offsetHeight; if (th) { t.style.setProperty('--hi-headh', th + 'px'); } });
    } catch (e) {}
  }

  /* ---------- what the identity and the supplier's facts say, in words ---------- */
  function lhIdPill(r) {
    var i = r.identity;
    if (i === 'barcode') { return lhPill('ok', 'Same barcode'); }
    if (i === 'photo') { return lhPill('ok', 'Same photo'); }
    if (i === 'eye') { return lhPill('ok', 'Confirmed by a look'); }
    return lhPill('warn', 'Photo to check');
  }
  function lhIdWords(r) {
    var i = r.identity;
    return i === 'barcode' ? 'same barcode' : i === 'photo' ? 'same photo' : i === 'eye' ? 'confirmed by a look' : 'photo still to check';
  }
  function lhEbayWord(v) { return v === 'written' ? ['ok', 'Yes, in writing'] : v === 'site' ? ['gold', 'Website says yes'] : v === 'no' ? ['bad', 'Refused'] : ['warn', 'Not stated']; }
  /* the supplier's own terms, as two plain sentences (owner, 26 Dec 2026: "show me what their return policy is and how
     long they take to deliver; do not reflect my rules to me here"). The Engine's sentences come first; the two below
     only stand in when an answer has none. Nothing here compares with a rule, and nothing is coloured as a verdict. */
  function lhDelivSay(o) {
    o = o || {};
    if (lhS(o.delivery_say)) { return lhS(o.delivery_say); }
    var t = lhDays(o.dmin, o.dmax);
    return t ? 'Delivers in ' + t.replace(' day', ' working day') : 'Delivery time not stated yet';
  }
  function lhRetSay(o) {
    o = o || {};
    if (lhS(o.returns_say)) { return lhS(o.returns_say); }
    var d = lhN(o.ret_days), k = o.ret_kind;
    if (k === 'none') { return 'Returns: none accepted'; }
    if (k === 'faulty') { return 'Returns: faulty or damaged only' + (d !== null ? ', within ' + d + ' days' : ''); }
    if (d !== null) { return 'Returns: ' + d + ' days' + (k === 'any' ? ', any reason' : ''); }
    if (k === 'any') { return 'Returns: any reason'; }
    return 'Return policy not stated yet';
  }
  /* "This supplier's terms": each sentence, and under it the supplier's own words where we hold them */
  function lhTermsHtml(o) {
    o = o || {};
    function one(k, say, own) {
      return '<div class="lh-term"><span>' + k + '</span><div><b>' + esc(say) + '</b>' + (lhS(own) ? '<div class="hi-hint" style="margin:2px 0 0">As their site states it: ' + esc(lhS(own)) + '</div>' : '') + '</div></div>';
    }
    var ret = lhRetSay(o).replace(/^Returns:\s*/i, '');
    return '<div class="lh-terms"><div class="h">This supplier\u2019s terms</div>' + one('Delivery', lhDelivSay(o), o.deliv) + one('Returns', ret.charAt(0).toUpperCase() + ret.slice(1), o.returns) + '</div>';
  }
  /* the search for a cheaper supplier, in plain words: what a supplier may cost at most, and where the search stands */
  function lhSeekHtml(r) {
    var mc = lhN(r.max_cost), k = r.seek && typeof r.seek === 'object' ? r.seek : {}, at = lhDay(k.at), shops = Math.max(0, Math.round(Number(k.shops) || 0)), found = Math.max(0, Math.round(Number(k.found) || 0)), h = '';
    if (mc !== null && mc > 0) { h += '<div>Pays ' + lhPounds(lhMinP()) + ' if a supplier costs <b>' + lhGbp(mc) + '</b> or less (this one: <b>' + lhGbp(r.cost) + '</b>)</div>'; }
    h += '<div>' + (at ? 'Searched ' + esc(at) + ': ' + lhInt(shops) + (shops === 1 ? ' supplier\u2019s catalogue' : ' suppliers\u2019 catalogues') + (Number(k.web) ? ' and the web' : '') + (found ? ', ' + lhInt(found) + ' found' : ', none cheaper yet') : 'Search queued') + '</div>';
    return '<div class="lh-also">' + h + '</div>';
  }
  /* "Also at": the same product at other suppliers, with the profit beside each for those who see the sums */
  function lhAlsoHtml(r) {
    var o = lhOthers(r), fee = LH.data && Number(LH.data.fee_view);
    if (!o.length) { return ''; }
    return '<div class="lh-also">Also at: ' + o.map(function (x) { return esc(x.name) + ' <b>' + lhGbp(x.cost) + '</b>' + (fee && lhN(x.best) !== null ? ' (leaves <span style="color:' + lhCol(x.best) + '">' + lhGbp(x.best) + '</span>)' : ''); }).join(' \u00b7 ') + '</div>';
  }
  function lhCheaperHtml(r) {
    var o = lhOthers(r);
    return Number(r.cheaper) && o.length ? '<div><span class="hi-bdg win" style="white-space:normal">Cheaper at ' + esc(o[0].name) + ': ' + lhGbp(o[0].cost) + '</span></div>' : '';
  }
  function lhPaysBadge(r) {
    var pr = r.prime || {}, sold = Number(pr.sold) || 0, pace = Number(pr.pace) || 0, need = lhN(r.need), hi = lhN(r.hi);
    if (r.pays === 'pays') {
      if (sold >= 5 && pace >= 5) { return '<span class="hi-bdg win">\u2713 Pays \u00b7 sales proven</span>'; }
      return '<span class="hi-bdg gold">' + (sold >= 5 ? 'Pays \u00b7 slow seller' : 'Pays \u00b7 no sales proof yet') + '</span>';
    }
    if (r.pays === 'idea') { return '<span class="hi-bdg idea">Idea ' + lhPounds(lhIdeaP()) + ' to ' + lhPounds(lhMinP()) + '</span>'; }
    if (r.pays === 'no') { return '<span class="hi-bdg big">Does not pay' + (need !== null && hi !== null && need > hi ? ' \u00b7 needs ' + lhGbp(need) : '') + '</span>'; }
    return '';
  }

  /* ---------- the top of the page: two folded boxes, the status line, a stopped part ---------- */
  function lhBlocks() {
    var b = lhRules().blocks;
    if (b && b.length) { return b.map(function (x) { return [x.b, x.from, x.to]; }); }
    return LH_BLOCKS;
  }
  function lhHowHtml(d) {
    var st = d.status || {}, hid = st.hidden || null, up1 = lhUp('up_min', 2), up2 = lhUp('up_max', 3);
    var h = 'Products held in the UK by UK suppliers, found by themselves, proven on eBay UK and costed by the company calculator.' +
      '<div class="lh-flow" style="margin:8px 0"><span>1 \u00b7 UK suppliers are found and filed with their facts</span><i>\u2192</i><span>2 \u00b7 the office PC reads their catalogues, every hour</span><i>\u2192</i><span>3 \u00b7 each product is looked up on eBay UK as the same product</span><i>\u2192</i>' +
        '<span>4 \u00b7 the company calculator works the profit at their price + ' + lhPounds(up1) + ' and + ' + lhPounds(up2) + '</span><i>\u2192</i><span>5 \u00b7 you approve: it goes to Hunt approvals as a filled-in hunt</span><i>\u2192</i><span>6 \u00b7 after your approval there, Send to listers</span></div>' +
      'The table is sorted by score, best first. Click a row to open its proof: the photos side by side, the decision brief of the Product Hunt page, the sellers, the supplier and the score. A product that sells on eBay but does not pay from its supplier is looked for at every other supplier: see \u201cCheaper supplier wanted\u201d.';
    if (hid) {
      var words = [['risk', 'policy risk'], ['ours', 'already ours'], ['refused', 'supplier refuses eBay or single orders'], ['slow', 'slow delivery'], ['over', 'above the top cost block'], ['oos', 'out of stock'], ['nomatch', 'no same product on eBay']];
      var parts = words.filter(function (w) { return lhN(hid[w[0]]) !== null; }).map(function (w) { return '<b>' + lhInt(hid[w[0]]) + '</b> ' + w[1]; });
      if (parts.length) { h += '<div style="margin-top:8px">Kept out: ' + parts.join(', ') + '.</div>'; }
    }
    return h;
  }
  function lhRulesHtml() {
    var minP = lhPounds(lhMinP()), idea = lhPounds(lhIdeaP()), up1 = lhPounds(lhUp('up_min', 2)), up2 = lhPounds(lhUp('up_max', 3)), show = lhUp('show_at', 70), ad = lhPounds(lhUp('ad_cost', 2)), gr = lhUp('general_rate', 10);
    var Z = lhRules().zones || {}, zc = lhN(Z.critical) === null ? 10 : Z.critical, zr = lhN(Z.red) === null ? 20 : Z.red, za = lhN(Z.amber) === null ? 50 : Z.amber;
    var blocks = lhBlocks(), cap = blocks.length ? blocks[blocks.length - 1][2] : 105;
    var L = [
      '<b>Cost blocks.</b> The cost is what we pay: the unit price with VAT plus one parcel. ' + blocks.map(function (b) { return 'Block ' + esc(String(b[0])) + ': ' + lhGbp(b[1]) + ' to ' + lhGbp(b[2]); }).join(' \u00b7 ') + '.',
      '<b>Profit.</b> By the Hunting Criteria: ' + minP + ' or more pays, ' + idea + ' to ' + minP + ' is an idea. The better of CPC (a click cost of ' + ad + ' a sale) and General (' + esc(String(gr)) + '%) counts.',
      '<b>Our price.</b> Their delivered price + ' + up1 + ' to + ' + up2 + ', never under the competitor. The profit is judged at + ' + up2 + '.',
      '<b>Their price</b> is the delivered price of the best-selling seller of the same product. Where no seller has 5 sales, it is the middle delivered price. Same pack size only.',
      '<b>Delivery.</b> Ideal within 3 working days. Up to 7 days is accepted. Over 7 days is not shown.',
      '<b>Returns.</b> 15 days is ideal. Damaged or faulty only is accepted.',
      '<b>Shown.</b> A product is shown at score ' + esc(String(show)) + ' or more. Scores 50 to ' + esc(String(show - 1)) + ' are one click away.',
      '<b>Kept out.</b> Policy risk, a product we already list or hunted, a supplier that refuses eBay or does not send single orders, delivery over 7 days, a cost over ' + lhPounds(cap) + ', out of stock, no same product on eBay, and a photo a person marked \u201cnot the same\u201d.',
      '<b>Brand.</b> A product that names a brand or a character: its score stops at 60, it sits in its own click box, never in the main list, and Approve is closed.',
      '<b>Care.</b> A product with a care word from the policy study: the same stop at 60. Approve stays open and the advice is shown beside the buttons.',
      '<b>Approve is closed</b> while the photo is still to check, while the cost rests on an assumed parcel price or VAT basis, while the supplier is not confirmed to send single orders, while the product leaves under the idea bar, and when a brand is named.',
      '<b>Cheaper supplier wanted.</b> A product with 5 or more sold on eBay that does not leave ' + minP + ' at this supplier\u2019s cost. The most a supplier may cost is worked by the company calculator at their price + ' + up2 + '.',
      '<b>Labels.</b> A label shows the supplier\u2019s own delivery time and return policy, as its site states them where we have read them. No label compares with a rule: the rules are in this box only.',
      '<b>UK only.</b> Nothing that is not held in the UK.',
      '<b>Stock.</b> Studied every week and watched by zone. Critical: out of stock, under ' + esc(String(zc)) + ' units, or under 3 days of cover. Red: under ' + esc(String(zr)) + ' units, under 7 days of cover, or 60% gone in 7 days. Amber: under ' + esc(String(za)) + ' units, under 14 days of cover, or 40% gone in 7 days. Red and critical raise an alert with a suggestion box: one letter for each product, each zone and each day. A filed stock of 0 is out of stock.',
      '<b>Demand proof.</b> Every product carries the decision brief of the Product Hunt page.',
      '<b>Suppliers.</b> UK-wide, found continuously.',
      '<b>Accounts.</b> Free trade accounts are opened by the agent. The owner types the password. The record lives on this page, never a password.'
    ];
    var S = [
      ['Profit', 30, 'At the bar 30 \u00b7 an idea 20 \u00b7 \u00a31 or more 8 \u00b7 less 0. A cost that rests on an assumed parcel price or VAT basis stops at 20.'],
      ['Sales proof', 25, '5 or more sold and 15 or more a month 25 \u00b7 5 or more sold and 5 or more a month 20 \u00b7 5 or more sold, slower 12 \u00b7 1 to 4 sold 8 \u00b7 none 0.'],
      ['Delivery', 15, '3 days or less 15 \u00b7 4 days 13 \u00b7 5 to 7 days 10 \u00b7 not known 5.'],
      ['Returns', 10, '15 days or more 10 \u00b7 fewer days, or damaged or faulty only 7 \u00b7 not known 4 \u00b7 none 0.'],
      ['eBay permission', 10, 'In writing 10 \u00b7 website says yes 7 \u00b7 not stated 3.'],
      ['Same product', 5, 'Barcode, same photo or a person\u2019s look 5 \u00b7 the photo check\u2019s look 4 \u00b7 still to check 0.'],
      ['Stock', 5, '50 or more 5 \u00b7 20 to 49 3 \u00b7 10 to 19 2 \u00b7 under 10 0 \u00b7 in stock with no count 3.']
    ];
    return '<ul class="hi-ul">' + L.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
      '<div style="margin:10px 0 4px"><b>The score, out of 100</b></div>' +
      '<table class="hi-mini"><thead><tr><th>Part</th><th>Most</th><th style="text-align:left">How it is given</th></tr></thead><tbody>' +
      S.map(function (x) { return '<tr><td><b>' + x[0] + '</b></td><td>' + x[1] + '</td><td style="text-align:left">' + x[2] + '</td></tr>'; }).join('') + '</tbody></table>';
  }
  /* day by day: what the collector did, and what it brought (owner, 30 Dec 2026: "what is updated, when, and the daily progress") */
  var LH_PROG = [['read', 'Catalogues read'], ['checked', 'Products checked on eBay'], ['sells', 'Sell on eBay'], ['came', 'New products filed'], ['pays', 'Pay'], ['show', 'Shown'], ['looks', 'Photo looks'], ['found_sup', 'New suppliers'], ['terms', 'Delivery pages read'], ['seeks', 'Cheaper-source searches']];
  function lhProgHtml(d) {
    var P = (d.progress || []).slice(), T = d.tiles || {}; if (!P.length) { return ''; }
    var yest = d.today ? new Date(Date.parse(d.today + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10) : '';
    /* the day has a line from midnight on, also before the first run of the day has reported */
    if (d.today && !P.some(function (x) { return x.d === d.today; })) { P.unshift({ d: d.today }); }
    function name(x) { return x.d === d.today ? 'Today' : x.d === yest ? 'Yesterday' : esc(lhDay(x.d)); }
    function row(x) { return '<tr' + (x.d === d.today ? ' style="font-weight:800"' : '') + '><td style="text-align:left;white-space:nowrap">' + name(x) + '</td>' + LH_PROG.map(function (k) { var n = lhN(x[k[0]]); return '<td' + ((k[0] === 'pays' || k[0] === 'show') && n ? ' style="color:var(--ok);font-weight:800"' : '') + '>' + (n ? lhInt(n) : '<span style="color:var(--text-3)">0</span>') + '</td>'; }).join('') + '</tr>'; }
    function table(rows) { return '<div style="overflow-x:auto"><table class="hi-mini lh-prog"><thead><tr><th style="text-align:left">Day</th>' + LH_PROG.map(function (k) { return '<th>' + k[1] + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(row).join('') + '</tbody></table></div>'; }
    /* 30 Dec 2026 (owner): only today and yesterday stand open; the days before open on a click */
    var near = P.filter(function (x) { return x.d === d.today || x.d === yest; }), old = P.filter(function (x) { return near.indexOf(x) < 0; });
    if (!near.length) { near = P.slice(0, 2); old = P.slice(2); }
    function sum(k) { return P.reduce(function (n, x) { return n + (lhN(x[k]) || 0); }, 0); }
    var wait = Math.max(0, (Number(T.pays) || 0) - (Number(T.show) || 0)), first = P[P.length - 1];
    return '<div class="hi-card lh-progbox"><div class="lh-proghead"><span class="k">Progress, day by day</span><span>Since ' + esc(lhDay(first.d)) + ': <b>' + lhInt(sum('checked')) + '</b> checked \u00b7 <b>' + lhInt(sum('sells')) + '</b> sell' +
        (lhN(T.pays) !== null ? ' \u00b7 <b>' + lhInt(T.pays) + '</b> pay' : '') + (lhN(T.show) !== null ? ' \u00b7 <b>' + lhInt(T.show) + '</b> shown' : '') + (wait ? ' \u00b7 <b>' + lhInt(wait) + '</b> pay, not shown yet (no sales on eBay yet, a photo to check, or a supplier fact missing)' : '') + '</span></div>' + table(near) +
      (old.length ? '<details class="hi-i lh-olddays"><summary>The days before (' + old.length + ')</summary><div>' + table(old) + '</div></details>' : '') + '</div>';
  }
  function lhTopHtml(d, none) {
    var st = d.status || {}, stalls = st.stalls || [], h = '';
    if (none) { return LH.err ? '<div class="hi-stall" style="margin:0 0 10px"><b>\u26a0 The page could not be read</b><div>' + esc(LH.err) + ' <button type="button" class="minibtn" data-lh="refresh" style="margin-left:8px">Try again</button></div></div>' : ''; }
    var hard = stalls.filter(function (s) { return s && !Number(s.soft) && lhS(s.msg); }), soft = stalls.filter(function (s) { return s && Number(s.soft) && lhS(s.msg); });
    var ago = lhAgo(st.last_run), bits = [];
    var did = /matched (\d+)/.exec(lhS(st.note)), next = new Date(); next.setSeconds(0, 0); next.setMinutes(next.getMinutes() < 50 ? 50 : 110);
    bits.push(ago ? 'Last run <b>' + esc(ago) + '</b>' + (did ? ', <b>' + lhInt(did[1]) + '</b> products checked' : '') : 'The collector has not run yet');
    if (ago) { try { bits.push('next at <b>' + next.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) + '</b>'); } catch (e) {} }
    if (lhN(st.suppliers) !== null) { bits.push('<b>' + lhInt(st.suppliers) + '</b> suppliers'); }
    if (lhN(st.products) !== null) { bits.push('<b>' + lhInt(st.products) + '</b> products matched on eBay UK'); }
    if (lhN(st.catalogue) !== null) { bits.push('<b>' + lhInt(st.catalogue) + '</b> catalogue lines read'); }
    h += '<div class="hi-row" style="margin-bottom:8px">' + lhInfo('How it works', lhHowHtml(d)) + lhInfo('Rules of this page', lhRulesHtml()) + '<span class="lh-status">' + bits.join(' \u00b7 ') + '</span>' +
      /* 30 Dec 2026 (owner): a part that stopped is one small closed line; its sentence opens on a click */
      (hard.length ? '<details class="hi-i hi-stallf bad"><summary title="click to read">\u26a0 A part of this page has stopped</summary><div>' + hard.map(function (s) { return '<div>' + esc(s.msg) + '</div>'; }).join('') + '</div></details>' : '') + '</div>';
    soft.forEach(function (s) { h += '<div class="lh-soft">' + esc(s.msg) + '</div>'; });
    h += lhProgHtml(d);
    if (LH.err) { h += '<div class="hi-stall" style="margin:0 0 10px"><b>\u26a0 The page could not be read</b><div>' + esc(LH.err) + ' <button type="button" class="minibtn" data-lh="refresh" style="margin-left:8px">Try again</button></div></div>'; }
    return h;
  }

  /* ---------- Products ---------- */
  function lhCan(r) { return !!(r && Number(r.can_approve) && !lhHas(r, 'brand') && !lhS(r.hide)); }
  function lhDecideHtml(r, strip) {
    var id = lhA(r.id), st = lhS(r.state) || 'new', h = '', why = lhS(r.why_not), busy = LH.busy[String(r.id)] || LH.sending === String(r.id);
    var out = lhS(r.hide) ? '<div class="hi-gate" style="margin:0 0 4px">' + esc(why || 'Kept out: ' + (LH_HIDE[r.hide] || r.hide)) + '</div>' : '';
    /* what the Engine said about this product in plain words (a mark it refused, a step it would not take): shown until the next step works */
    var said = !strip && LH.said[String(r.id)] ? '<div class="hi-gate" style="margin:0;color:var(--bad)">' + esc(LH.said[String(r.id)]) + '</div>' : '';
    if (st === 'sent' || st === 'listed') {
      return '<span class="hi-pill ok" title="' + lhA(r.hunt_id ? 'hunt ' + r.hunt_id : '') + '">\u2713 ' + (st === 'listed' ? 'Listed' : 'In Hunt approvals') + '</span>' + (strip ? '' : out) +
        /* 26 Dec 2026 (review): a hunt that Hunt approvals turned down would leave its product "sent" for good. In the sent list, one quiet button takes it back to the skipped ones. */
        (st === 'sent' && !strip && LH.filter === 'sent' ? '<button type="button" class="lh-quiet" data-lh="back" data-id="' + id + '"' + (busy ? ' disabled' : '') + ' title="takes this product back to the skipped ones">The hunt was rejected</button>' : '') + said;
    }
    if (out) {
      return out + (st === 'short' ? '<span class="hi-pill lh-gold">\u2605 Shortlisted</span>' : st === 'skip' ? '<span class="hi-pill">Skipped</span>' : '') +
        (!strip && (st === 'short' || st === 'skip') ? '<button type="button" class="minibtn" data-lh="undo" data-id="' + id + '"' + (busy ? ' disabled' : '') + '>Undo</button>' : '') + said;
    }
    if (st === 'skip') { return '<span class="hi-pill">Skipped</span>' + (strip ? '' : ' <button type="button" class="minibtn" data-lh="undo" data-id="' + id + '"' + (busy ? ' disabled' : '') + '>Undo</button>') + said; }
    if (lhCan(r)) {
      h += '<button type="button" class="minibtn" style="border-color:var(--gold-a);color:var(--gold-a)" data-lh="approve" data-id="' + id + '"' + (busy ? ' disabled' : '') + ' title="sends this product to Hunt approvals as a filled-in hunt; one more click confirms it">Approve \u2192 hunt</button>';
    } else {
      h += '<button type="button" class="minibtn" data-lh="why" data-id="' + id + '" title="' + lhA(why || 'Approve is closed for this product') + '">' + (r.identity === 'check' ? 'Check photo first' : 'Approve is closed') + '</button>';
      if (why && !strip) { h += '<div class="hi-gate" style="margin:0">' + esc(why) + '</div>'; }
    }
    if (strip) { return h; }
    if (st === 'short') { h += '<span class="hi-pill lh-gold">\u2605 Shortlisted</span><button type="button" class="minibtn" data-lh="undo" data-id="' + id + '"' + (busy ? ' disabled' : '') + '>Undo</button>'; }
    else { h += '<button type="button" class="minibtn" data-lh="short" data-id="' + id + '"' + (busy ? ' disabled' : '') + '>Shortlist</button>'; }
    h += '<button type="button" class="minibtn" data-lh="skip" data-id="' + id + '"' + (busy ? ' disabled' : '') + '>Skip</button>';
    if (lhHas(r, 'care') && lhS(r.note)) { h += '<div class="hi-gate" style="margin:0">' + esc(r.note) + '</div>'; }
    return h + said;
  }
  function lhRowHtml(r) {
    var sup = r.supplier || {}, pr = r.prime || {}, at = r.at || {}, lo = at.lo || {}, hi = at.hi || {}, url = lhUrl(r.url);
    var tw = (r.twins || []).map(function (t) { return (Number(t.price) || 0) + (Number(t.ship) || 0); }).filter(function (v) { return v > 0; });
    var sold = lhN(pr.sold), pace = lhN(pr.pace), age = lhN(pr.age), promise = lhDays(pr.dmin, pr.dmax), basis = lhS(r.basis), cb = lhS(r.cost_basis);
    var best = r.route === 'gen' || r.route === 'general' ? 'gen' : r.route === 'cpc' ? 'cpc' : '';
    var meta = ['Block ' + esc(String(r.block == null ? '' : r.block)), esc(lhStock(r.stock))];
    if (lhS(r.cat)) { meta.push(esc(r.cat)); }
    /* the supplier's own terms first (plain labels), then what was proven and the passport marks */
    var pills = lhPillList(r), says = pills.filter(function (p) { return p.t === 'info'; }), marks = pills.filter(function (p) { return p.t !== 'info'; });
    if (!says.length && (lhS(sup.delivery_say) || lhS(sup.returns_say))) { says = [sup.delivery_say, sup.returns_say].filter(lhS).map(function (s) { return { t: 'info', s: lhS(s) }; }); }
    return '<tr class="lh-row' + (LH.open === String(r.id) ? ' open' : '') + '" data-lh="open" data-id="' + lhA(r.id) + '">' +
      '<td><div class="hi-prod"><div class="hi-pic">' + lhPic(r.img) + '</div><div><div class="t">' + esc(r.title) + '</div><div class="m">' + meta.join(' \u00b7 ') + '</div>' +
        (url ? '<a class="hu-link" style="font-size:11px" href="' + lhA(url) + '" target="_blank" rel="noopener noreferrer">supplier\u2019s page \u2197</a>' : '') + '</div></div></td>' +
      '<td><b style="font-size:14px">' + lhGbp(r.their) + '</b><div class="hi-hint" style="margin:2px 0 0">' + (basis.indexOf('best') === 0 ? 'best seller, delivered' : basis ? esc(basis) + ', delivered' : 'delivered') + '</div></td>' +
      '<td><b>' + (sold === null ? 'Sold count not shown' : lhInt(sold) + ' sold') + '</b><div class="hi-hint" style="margin:2px 0 0">' + (pace !== null ? 'about ' + lhInt(pace) + ' a month' : '') + (pace !== null && age !== null ? '<br>' : '') + (age !== null ? 'listed ' + lhInt(age) + ' days' : '') + '</div>' +
        (Number(r.fresh) || lhHas(r, 'fresh') ? lhPill('gold', 'New on eBay') : '') + (lhHas(r, 'season') ? ' ' + lhPill('', 'Seasonal') : '') + '</td>' +
      '<td><b>' + (lhN(r.sellers) !== null ? lhInt(r.sellers) + (Number(r.sellers) === 1 ? ' seller' : ' sellers') : tw.length + ' sellers') + '</b><div class="hi-hint" style="margin:2px 0 0">same product' +
        (tw.length ? '<br>' + lhGbp(Math.min.apply(null, tw)) + ' to ' + lhGbp(Math.max.apply(null, tw)) : '') + (promise ? '<br>they promise ' + esc(promise) : '') + '</div>' + (lhHas(r, 'self') ? lhPill('warn', 'The supplier sells it on eBay too') : '') + '</td>' +
      '<td><div style="font-weight:800">' + esc(sup.name) + '</div>' + says.map(function (p) { return lhPill('info', p.s); }).join('') + lhIdPill(r) + ' ' + marks.map(function (p) { return lhPill(p.t, p.s); }).join(' ') +
        (lhHas(r, 'brand') || lhHas(r, 'care') ? (lhS(r.note) ? '<div class="hi-gate">' + esc(r.note) + '</div>' : '<div class="hi-gate">' + (lhHas(r, 'brand') ? 'Brand: handle with care' : 'Handle with care') + '</div>') : '') + lhAlsoHtml(r) + '</td>' +
      '<td><div class="hi-m"><span>Cost delivered</span><b>' + lhGbp(r.cost) + '</b></div>' + (cb && cb !== 'firm' ? '<div class="hi-gate" style="margin:0 0 2px">' + esc(cb.charAt(0).toUpperCase() + cb.slice(1)) + '</div>' : '') + lhCheaperHtml(r) +
        '<div class="hi-lad"><span class="c">We sell at</span><span class="p">' + lhGbp(r.lo) + '</span><span class="p">' + lhGbp(r.hi) + '</span>' +
          '<span class="l' + (best === 'cpc' ? ' on' : '') + '">CPC</span><b style="color:' + lhCol(lo.cpc) + '">' + lhGbp(lo.cpc) + '</b><b style="color:' + lhCol(hi.cpc) + '">' + lhGbp(hi.cpc) + '</b>' +
          '<span class="l' + (best === 'gen' ? ' on' : '') + '">General</span><b style="color:' + lhCol(lo.gen) + '">' + lhGbp(lo.gen) + '</b><b style="color:' + lhCol(hi.gen) + '">' + lhGbp(hi.gen) + '</b></div>' +
        '<div>' + lhPaysBadge(r) + '</div>' + (LH.filter === 'seek' ? lhSeekHtml(r) : '') + '</td>' +
      '<td><span class="hi-score ' + lhScoreCls(r.score) + '">' + esc(String(lhN(r.score) === null ? '\u2014' : r.score)) + '</span></td>' +
      '<td><div class="hi-acts">' + lhDecideHtml(r, false) + '</div></td></tr>';
  }
  function lhEmptyWords(d) {
    var st = d.status || {}, f = LH.filter;
    if (LH.q || LH.supplier) { return ['Nothing matches this search.', 'Clear the search box or the supplier to see the whole list again.']; }
    if (!Number(st.products) && !(d.rows || []).length && f === 'show') { return ['No product has been filed yet.', 'The collector on the office PC reads the suppliers every hour. The first products land here by themselves.']; }
    var w = { show: 'No product is at score ' + lhUp('show_at', 70) + ' or more in this block yet.', proven: 'No product here pays and has proven sales yet.', pays: 'No product here pays at the bar yet.', ideas: 'No idea in this block yet.',
      under: 'No product sits at score 50 to 69 here.', check: 'No photo waits for a look.', brand: 'No brand or care product here.', fresh: 'No product here is new on eBay.', seek: 'No product here waits for a cheaper supplier.', short: 'Nothing is shortlisted.', sent: 'Nothing has been sent to Hunt approvals yet.', skip: 'Nothing is skipped.' };
    return [w[f] || 'Nothing in this view.', 'Try another box above.'];
  }
  function lhProductsHtml(d) {
    var T = d.tiles || {}, rows = d.rows || [], blocks = d.blocks || [], h = '';
    var minP = lhPounds(lhMinP()), idea = lhPounds(lhIdeaP()), show = lhUp('show_at', 70);
    if (blocks.length) {
      h += '<div class="hi-row"><span class="lab">Cost block</span>' + blocks.map(function (b) { return lhBox('block', b.b, Number(b.b) ? 'Block ' + b.b + ' \u00b7 ' + lhS(b.label) : lhS(b.label) || 'All blocks', Number(LH.block) === Number(b.b), lhN(b.n) === null ? null : lhInt(b.n)); }).join('') + '</div>';
    }
    function tile(k, label, sub, tone) { return '<div class="hi-tile lh-go ' + tone + (LH.filter === k ? ' on' : '') + '" data-lh="filter" data-v="' + k + '"><div class="k">' + label + '</div><b>' + lhInt(T[k]) + '</b><div class="s">' + sub + '</div></div>'; }
    h += '<div class="hi-tiles">' +
      tile('show', 'Shown \u00b7 score ' + esc(String(show)) + ' or more', 'New or shortlisted, best score first', 'gold') +
      tile('proven', 'Pays ' + minP + ' or more \u00b7 sales proven', 'Profit and real sales together', 'ok') +
      tile('pays', 'Pays ' + minP + ' or more', 'At their price + ' + lhPounds(lhUp('up_max', 3)) + ', by the better route', 'ok') +
      tile('ideas', 'Ideas ' + idea + ' to ' + minP, 'Under the bar, still worth a look', 'gold') +
      tile('under', 'Score 50 to ' + esc(String(show - 1)), 'One click away from the main list', '') +
      tile('check', 'Photo to check', 'A person must look before a profit is trusted', 'warn') + '</div>';
    /* 30 Dec 2026 (owner, "tighten it up"): the six tiles are click boxes themselves, so this row holds only the other lists */
    var TILES = ['show', 'proven', 'pays', 'ideas', 'under', 'check'];
    h += '<div class="hi-row"><span class="lab">More lists</span>' + LH_FILTERS.filter(function (f) { return TILES.indexOf(f[0]) < 0; }).map(function (f) {
      var label = f[0] === 'proven' ? 'Pays ' + minP + '+ \u00b7 sales proven' : f[0] === 'pays' ? 'Pays ' + minP + '+' : f[0] === 'ideas' ? 'Ideas ' + idea + ' to ' + minP : f[0] === 'under' ? 'Score 50 to ' + (show - 1) : f[1];
      return lhBox('filter', f[0], label, LH.filter === f[0], lhN(T[f[0]]) === null ? null : lhInt(T[f[0]]));
    }).join('') + '</div>';
    /* the Engine reads at most 44 plain characters of a search */
    h += '<div class="hi-row"><input class="hi-in" id="lhQ" type="search" autocomplete="off" maxlength="44" placeholder="Search a supplier or product words" value="' + lhA(LH.q) + '" style="min-width:260px">' +
      (LH.supplier ? '<button type="button" class="hi-chip on" data-lh="clearsup" title="show every supplier again">Only ' + esc(LH.supName || 'one supplier') + ' <b>\u2715</b></button>' : '') +
      '<span class="hi-hint" style="margin:0">' + (lhN(d.total) !== null ? lhInt(d.total) + (Number(d.total) === 1 ? ' product' : ' products') + ' in this view. ' : '') + 'Click a row to open its proof.</span>' +
      (LH.filter === 'seek' ? lhInfo('What this list is', LH_SEEK_WORDS) : '') + '</div>';
    h += '<div class="hi-pwrap"><table class="hi-tbl hi-ptbl"><colgroup><col style="width:22%"><col style="width:8%"><col style="width:10%"><col style="width:11%"><col style="width:16%"><col style="width:17%"><col style="width:6%"><col style="width:10%"></colgroup>' +
      '<thead><tr><th data-nosort="1">Product</th><th data-nosort="1">Their price</th><th data-nosort="1">Sales</th><th data-nosort="1">Market</th><th data-nosort="1">Supplier</th><th data-nosort="1">Cost &amp; profit</th><th data-nosort="1">Score</th><th data-nosort="1">Decide</th></tr></thead><tbody>';
    if (!rows.length) { var w = lhEmptyWords(d); h += '<tr><td colspan="8"><div class="hu-empty">' + esc(w[0]) + '<span>' + esc(w[1]) + '</span></div></td></tr>'; }
    /* 30 Dec 2026: the opened product stands under its own row, as on the Hunting page (it used to open below the whole table) */
    h += rows.map(function (r) { return lhRowHtml(r) + (LH.open === String(r.id) ? '<tr class="hi-drow"><td colspan="8" style="padding:0 2px 8px"><div id="lhDetail"></div></td></tr>' : ''); }).join('') + '</tbody></table></div>';
    var pages = Number(d.pages) || 1, page = Number(d.page) || 0;
    if (pages > 1) {
      h += '<div class="lh-pager"><button type="button" class="minibtn" data-lh="page" data-v="' + (page - 1) + '"' + (page <= 0 ? ' disabled' : '') + '>\u2190 Previous</button><span>Page ' + (page + 1) + ' of ' + pages + ' \u00b7 60 a page</span>' +
        '<button type="button" class="minibtn" data-lh="page" data-v="' + (page + 1) + '"' + (page >= pages - 1 ? ' disabled' : '') + '>Next \u2192</button></div>';
    }
    return h;
  }

  /* ---------- the open product ---------- */
  function lhLineVal(L, keys) { for (var i = 0; i < keys.length; i++) { var n = lhN(L && L[keys[i]]); if (n !== null) { return n; } } return null; }
  function lhLinesHtml(r) {
    var L = r.lines || {}, c = L.cpc || null, g = L.gen || L.general || null, R = lhRules();
    if (!c && !g) { return ''; }
    c = c || {}; g = g || {};
    function row(label, keys, sign, both, only) {
      var a = only === 'gen' ? null : lhLineVal(c, keys), b = only === 'cpc' ? null : lhLineVal(g, keys);
      if (a === null && b === null) { return ''; }
      function cell(v) { return v === null ? '\u2014' : (sign && v > 0 ? '\u2212' : '') + lhGbp(v); }
      return '<tr' + (both ? ' style="font-weight:800"' : '') + '><td>' + label + '</td><td>' + cell(a) + '</td><td>' + cell(b) + '</td></tr>';
    }
    var hi = (r.at || {}).hi || {}, pc = lhLineVal(c, ['actual', 'profit', 'p']), pg = lhLineVal(g, ['actual', 'profit', 'p']);
    if (pc === null) { pc = lhN(hi.cpc); } if (pg === null) { pg = lhN(hi.gen); }
    var gr = lhN(R.general_rate);
    return '<div class="hi-card"><div class="k">The sum at ' + lhGbp(r.hi) + ' \u00b7 by the company calculator</div><table class="hi-mini"><thead><tr><th></th><th>CPC</th><th>General' + (gr !== null ? ' ' + esc(String(gr)) + '%' : '') + '</th></tr></thead><tbody>' +
      '<tr style="font-weight:800"><td>Sale price</td><td colspan="2">' + lhGbp(r.hi) + '</td></tr>' +
      row('Final value fee', ['fvf'], 1) + row('Per order + regulatory fee', ['per_order_reg'], 1) + row('Per order fee', ['per_order', 'perOrder'], 1) + row('Regulatory fee', ['reg'], 1) +
      row('Promoted listing fee', ['ad_fee', 'adFee'], 1, 0, 'gen') + row('VAT on the fees', ['vat', 'fee_vat', 'feeVAT'], 1) + row('eBay order earning', ['earn'], 0, 1) +
      '<tr><td>Supplier cost, delivered</td><td colspan="2">\u2212' + lhGbp(r.cost) + '</td></tr>' +
      row('Click cost + VAT', ['ads', 'cpc_tot', 'cpcTot'], 1, 0, 'cpc') + row('Net profit', ['net'], 0) + row('VAT due to HMRC', ['vat_hmrc', 'vatS'], 1) +
      '<tr style="font-weight:800;font-size:13px"><td>Actual profit</td><td style="color:' + lhCol(pc) + '">' + lhGbp(pc) + '</td><td style="color:' + lhCol(pg) + '">' + lhGbp(pg) + '</td></tr>' +
      '</tbody></table><div class="hi-hint">These fee lines reach Management and the Ops Head only.</div></div>';
  }
  function lhLeavesHtml(r) {
    var at = r.at || {}, up1 = lhPounds(lhUp('up_min', 2)), up2 = lhPounds(lhUp('up_max', 3)), need = lhN(r.need);
    var rows = [['Cheapest seller', at.cheapest], ['Their price', at.their], ['Their price + ' + up1, at.lo], ['Their price + ' + up2, at.hi]];
    return '<div class="hi-card"><div class="k">What each price leaves</div><table class="hi-mini"><thead><tr><th>We sell at</th><th>CPC</th><th>General</th></tr></thead><tbody>' +
      rows.map(function (x, i) {
        var a = x[1] || {};
        if (!x[1]) { return ''; }
        return '<tr' + (i === 3 ? ' style="background:rgba(233,169,60,.08);font-weight:800"' : i < 2 ? ' style="color:var(--text-3)"' : '') + '><td>' + x[0] + ' \u00b7 <b>' + lhGbp(a.S) + '</b></td><td style="color:' + lhCol(a.cpc) + '"><b>' + lhGbp(a.cpc) + '</b></td><td style="color:' + lhCol(a.gen) + '"><b>' + lhGbp(a.gen) + '</b></td></tr>';
      }).join('') + '</tbody></table>' +
      (need !== null ? '<div class="hi-hint">' + lhPounds(lhMinP()) + ' actual profit is reached from a selling price of <b style="color:var(--text)">' + lhGbp(need) + '</b>.</div>' : '') + '</div>';
  }
  function lhTwinsHtml(r) {
    var tw = r.twins || [], pr = r.prime || {}, sold = Number(pr.sold) || 0, pace = lhN(pr.pace);
    var words = sold >= 5 && (pace || 0) >= 5 ? 'Sales are proven: the best seller moves about ' + lhInt(pace) + ' a month.' : sold < 5 ? 'No seller has 5 sales yet. This pays on paper only.' : 'A slow seller: about ' + lhInt(pace || 0) + ' a month.';
    return '<div class="hi-card"><div class="k">The same product on eBay UK</div>' + (tw.length ? '<table class="hi-mini"><thead><tr><th>Seller</th><th>Delivered</th><th>Sold</th><th>Listed</th><th>Promise</th></tr></thead><tbody>' +
      tw.map(function (t) {
        var id = lhS(t.id), link = /^\d{9,14}$/.test(id) ? 'https://www.ebay.co.uk/itm/' + id : '', mine = id && id === lhS(pr.id), del = (Number(t.price) || 0) + (Number(t.ship) || 0), age = lhN(t.age), pm = lhDays(t.dmin, t.dmax);
        return '<tr' + (mine ? ' style="background:rgba(233,169,60,.08);font-weight:800"' : '') + '><td>' + (link ? '<a class="hu-link" style="word-break:normal" href="' + link + '" target="_blank" rel="noopener noreferrer">' + esc(t.seller || id) + '</a>' : esc(t.seller)) + (mine ? ' \u00b7 best seller' : '') + '</td><td>' + lhGbp(del) + '</td><td>' + (lhN(t.sold) === null ? '\u2014' : lhInt(t.sold)) + '</td><td>' + (age === null ? '\u2014' : lhInt(age) + ' d') + '</td><td>' + (pm ? esc(pm.replace(' days', ' d').replace(' day', ' d')) : '\u2014') + '</td></tr>';
      }).join('') + '</tbody></table>' : '<div class="hi-hint" style="margin:0">No seller list came with this product.</div>') + '<div class="hi-hint">' + esc(words) + '</div></div>';
  }
  function lhPassportHtml(r) {
    var s = r.supplier || {}, eb = lhEbayWord(s.ebay), parcel = lhN(r.parcel), cb = lhS(r.cost_basis);
    var marks = lhPillList(r).filter(function (p) { return p.t !== 'info'; });   /* the two terms are written out in full just below */
    function line(k, v) { return '<div class="r"><span>' + k + '</span><b>' + v + '</b></div>'; }
    return '<div class="hi-card"><div class="k">Supplier passport \u00b7 ' + esc(s.name) + '</div>' + lhTermsHtml(s) +
      (marks.length ? '<div style="margin-bottom:6px">' + marks.map(function (p) { return lhPill(p.t, p.s); }).join(' ') + '</div>' : '') +
      '<div class="hi-sum">' + line('eBay permission', lhPill(eb[0], eb[1])) +
        line('One parcel', parcel === null ? 'not known' : parcel === 0 ? 'free, inside the price' : lhGbp(parcel)) +
        line('Price, before the parcel', lhGbp(r.price)) + line('Cost delivered', lhGbp(r.cost) + (cb && cb !== 'firm' ? ' \u00b7 <span style="color:var(--warn)">' + esc(cb) + '</span>' : '')) +
        line('Stock', esc(lhStock(r.stock))) + (lhS(s.state) ? line('Where the supplier stands', esc(lhFunnelLabel(s.state))) : '') + '</div>' +
      '<div style="margin-top:8px"><button type="button" class="minibtn" data-lh="opensup" data-v="' + lhA(s.name) + '">Open this supplier</button></div></div>';
  }
  /* the same eBay product at other suppliers: the full list, and in the "Cheaper supplier wanted" list where the search stands */
  function lhOthersHtml(r) {
    var o = lhOthers(r), seek = LH.filter === 'seek', mine = lhN(r.cost);
    if (!o.length && !seek) { return ''; }
    return '<div class="hi-card"><div class="k">The same product at other suppliers</div>' +
      (o.length ? '<table class="hi-mini"><thead><tr><th>Supplier</th><th>Cost delivered</th><th>Profit</th><th>Stock</th></tr></thead><tbody>' + o.map(function (x) {
        var c = lhN(x.cost), st = lhN(x.stock), less = c !== null && mine !== null && c < mine;
        return '<tr' + (less ? ' style="font-weight:800"' : '') + '><td>' + esc(x.name) + (less ? ' \u00b7 cheaper' : '') + '</td><td>' + lhGbp(c) + '</td><td style="color:' + lhCol(x.best) + '">' + lhGbp(x.best) + '</td><td>' + (st !== null && st > 0 ? lhInt(st) : st === 0 ? 'out of stock' : 'in stock') + '</td></tr>';
      }).join('') + '</tbody></table>' : '<div class="hi-hint" style="margin:0">No other supplier holds this product yet.</div>') +
      (seek ? lhSeekHtml(r) : '') +
      '<div class="hi-hint">This supplier costs ' + lhGbp(r.cost) + ' delivered.' + (o.length ? ' Each other supplier is also a product of its own in the lists.' : '') + '</div></div>';
  }
  function lhProofHtml(r) {
    var s = r.supplier || {}, pr = r.prime || {}, i = r.identity, eurl = lhUrl(pr.url), surl = lhUrl(r.url), busy = LH.busy[r.id];
    var words = i === 'barcode' ? 'The supplier\u2019s barcode is the barcode of the eBay listing.' : i === 'photo' ? 'The eBay listing shows the supplier\u2019s own photo.' : i === 'eye' ? 'The photos are different shots of the same product, confirmed by a look.' : 'The photo may show a different product. No profit should be trusted until a person looks.';
    function shot(me, head, img, cap, url) {
      var u = lhUrl(img), pic = u ? '<img src="' + lhA(u) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<div class="lh-nopic" style="width:100%;height:150px;margin-bottom:6px"></div>';
      return '<div class="hi-shot' + (me ? ' me' : '') + '"><div class="h">' + head + '</div>' + (url ? '<a href="' + lhA(url) + '" target="_blank" rel="noopener noreferrer">' + pic + '</a>' : pic) + cap + '</div>';
    }
    return '<div class="hi-card"><div class="k">Photo proof</div><div class="hi-proof">' +
      shot(true, 'Supplier', r.img, esc(s.name) + ' \u00b7 ' + lhGbp(r.cost), surl) + shot(false, 'eBay UK', pr.img, esc(pr.seller) + ' \u00b7 ' + lhGbp((Number(pr.price) || 0) + (Number(pr.ship) || 0)), eurl) +
      '<div style="flex:1 1 220px;min-width:200px;font-size:12.5px;color:var(--text-2);font-weight:600;line-height:1.5">' + lhIdPill(r) + '<div style="margin-top:6px">' + words + '</div>' +
        (lhS(r.eye) ? '<div class="hi-hint">' + esc(r.eye) + '</div>' : '') +
        '<div class="hi-vd" style="max-width:300px"><button type="button" class="minibtn ok" data-lh="same" data-id="' + lhA(r.id) + '"' + (busy ? ' disabled' : '') + '>\u2713 Same product</button><button type="button" class="minibtn bad" data-lh="diff" data-id="' + lhA(r.id) + '"' + (busy ? ' disabled' : '') + ' title="the product leaves every list">\u2717 Not the same</button></div>' +
        '<div class="hi-hint">\u201cNot the same\u201d takes the product out of every list.</div></div></div></div>';
  }
  function lhConfirmHtml(r) {
    var b = LH.br[r.id] || {}, id = lhA(r.id), no = '<button type="button" class="minibtn" data-lh="no" data-id="' + id + '">No</button>';
    if (LH.sending === String(r.id)) { return '<div class="lh-confirm"><span class="spinner" style="width:16px;height:16px"></span><span>Sending to Hunt approvals\u2026</span></div>'; }
    if (!b.ans && !b.err) { return '<div class="lh-confirm"><span class="spinner" style="width:16px;height:16px"></span><span>Getting the hunt boxes ready. This can take about 10 seconds.</span>' + no + '</div>'; }
    var p = lhHuntPayload(r), miss = lhHuntMissing(p), empty = !(b.ans && b.ans.brief), why = '';
    if (miss) { return '<div class="lh-confirm"><span style="color:var(--warn)">This cannot be sent yet: ' + esc(miss) + '.</span>' + no + '</div>'; }
    if (empty) { why = b.err ? 'The decision brief could not be fetched (' + esc(b.err) + ')' : (b.ans && lhS(b.ans.note) ? esc(b.ans.note) : 'eBay could not be read just now'); why = '<span style="color:var(--warn)">' + why + ', so the Terapeak boxes of the hunt will be empty.</span>'; }
    return '<div class="lh-confirm"><span>Send to Hunt approvals?</span>' + why +
      '<button type="button" class="minibtn" style="border-color:var(--gold-a);color:var(--gold-a)" data-lh="yes" data-id="' + id + '">Yes, send it</button>' + no +
      (LH.sendErr ? '<span style="flex:1 1 100%;color:var(--bad)">Not sent: ' + esc(LH.sendErr) + '</span>' : '') + '</div>';
  }
  /* the demand and the seller, as the Hunting page draws them (the Engine's lhMarketSide) */
  function lhSideHtml(r) {
    var b = LH.br[r.id] || {}, s = (b.ans && b.ans.side) || null, pr = r.prime || {}, w = (s && s.win) || {}, c = (s && s.cand) || {}, ds = (s && s.ds) || {}, sp = s && s.seller_profile;
    var sold = lhN(c.sold) !== null && Number(c.sold) >= 0 ? Number(c.sold) : lhN(pr.sold), pace = Number(w.pace) >= 0 ? Number(w.pace) : null, mon = lhN(pr.pace), age = lhN(pr.age), name = lhS(c.seller) || lhS(pr.seller);
    function big(v, t) { return '<div><b style="font-size:20px">' + v + '</b><div class="hi-hint" style="margin:0">' + t + '</div></div>'; }
    function no(v) { return lhN(v) !== null && Number(v) >= 0; }
    var h = '<div class="hi-card"><div class="k">Demand</div><div style="display:flex;gap:14px;flex-wrap:wrap">' + big(no(w.s15) ? lhInt(w.s15) : '\u2014', 'in 15 days') + big(no(w.s30) ? lhInt(w.s30) : mon !== null ? lhInt(mon) : '\u2014', 'in 30 days') +
      big(pace !== null ? pace.toFixed(1) : mon !== null ? (mon / 30).toFixed(1) : '\u2014', 'a day') + big(sold === null ? '\u2014' : lhInt(sold), 'sold in all' + (age !== null ? ' \u00b7 ' + lhInt(age) + ' d listed' : '')) + '</div>' +
      '<div style="margin-top:4px">' + (s ? (w.win ? '<span class="hi-bdg win">Winner</span>' : w.rising ? '<span class="hi-bdg rise">Rising</span>' : '') + '<span class="hi-hint" style="margin:0;display:inline"> ' + (w.basis === 'measured' ? 'measured between two readings' : w.basis === 'counted' ? 'counted: younger than the window' : w.basis === 'average' ? 'an average since it was listed' : 'no sold count read yet') + '</span>' : '<span class="hi-hint" style="margin:0">' + (b.err ? '' : 'More is on its way.') + '</span>') + '</div>' +
      (Number(c.vars) > 1 || no(c.qty_avail) ? '<div class="hi-hint">' + [Number(c.vars) > 1 ? lhInt(c.vars) + ' options added up' : '', no(c.qty_avail) ? lhInt(c.qty_avail) + ' left in stock' : ''].filter(Boolean).join(' \u00b7 ') + '</div>' : '') + '</div>';
    var nl = sp ? Math.max(Number(sp.mined_n) || 0, Number(sp.held) || 0) : 0, promise = lhDays(pr.dmin, pr.dmax);
    h += '<div class="hi-card"><div class="k">The seller</div><div style="font-weight:800;font-size:14px;overflow-wrap:anywhere">' + esc(name || '\u2014') + '</div>' +
      '<div class="hi-hint" style="margin:2px 0 6px">' + [no(c.seller_score) ? lhInt(c.seller_score) + ' feedback' : s ? 'feedback not read' : '', no(c.seller_fb) ? c.seller_fb + '% positive' : '', lhS(c.brand) ? 'brand: ' + esc(c.brand) : '', Number(c.top_rated) === 1 ? 'Top Rated' : '', promise ? 'promises ' + esc(promise) : ''].filter(Boolean).join(' \u00b7 ') + '</div>' +
      (s && ds.ds != null ? '<div>' + (ds.big ? '<span class="hi-bdg big">Big seller</span>' : (ds.locked ? '<span class="hi-bdg lock">Locked drop shipper</span>' : '') + '<span class="hi-bdg' + (ds.is ? ' ds' : '') + '">Drop-ship ' + esc(String(ds.ds)) + ' / 100</span>') + '</div>' : '') +
      (sp && Number(sp.ds_score) >= 0 ? '<div class="hi-signs"><div><b>' + (nl ? lhInt(nl) : '\u2014') + '</b>listings</div><div><b>' + (no(sp.cats) ? lhInt(sp.cats) : '\u2014') + '</b>top categories</div><div><b>' + (no(sp.slow_pct) ? sp.slow_pct + '%' : '\u2014') + '</b>slow delivery</div><div><b>' + esc(String(sp.ds_score)) + '</b>seller score</div></div>' : '') +
      ((ds.why || []).length ? lhInfo('Why', esc(ds.why.join(' \u00b7 '))) : '') +
      (name ? '<div class="hi-row" style="margin:8px 0 0"><a class="hi-box sm" href="https://www.ebay.co.uk/usr/' + encodeURIComponent(name) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none">eBay shop \u2197</a></div>' : '') + '</div>';
    return h;
  }
  function lhDetailHtml(r) {
    var hi = (r.at || {}).hi || {}, sent = r.state === 'sent' || r.state === 'listed', parts = r.parts || [], why = lhS(r.why_not);
    var h = '<div class="hi-detail"><div class="hi-dstrip"><div class="v"><span>Product</span><b class="tt">' + esc(r.title) + '</b></div>' +
      '<div class="v"><span>Their price</span><b>' + lhGbp(r.their) + '</b></div><div class="v"><span>Cost delivered</span><b>' + lhGbp(r.cost) + '</b></div>' +
      '<div class="v"><span>We sell at</span><b>' + lhGbp(r.lo) + ' to ' + lhGbp(r.hi) + '</b></div>' +
      '<div class="v"><span>Profit \u00b7 CPC / General</span><b><span style="color:' + lhCol(hi.cpc) + '">' + lhGbp(hi.cpc) + '</span> / <span style="color:' + lhCol(hi.gen) + '">' + lhGbp(hi.gen) + '</span></b></div>' +
      '<div class="v"><span>Score</span><b>' + esc(String(lhN(r.score) === null ? '\u2014' : r.score)) + ' / 100</b></div>' +
      '<div class="act">' + lhDecideHtml(r, true) + '<button type="button" class="minibtn" data-lh="close">Close</button></div></div>';
    if (LH.confirm === String(r.id) && !sent) { h += lhConfirmHtml(r); }
    else if (!lhCan(r) && why && !sent) { h += '<div class="lh-soft" style="margin:8px 0 0"><b style="color:var(--warn)">Approve is closed:</b> ' + esc(why) + '</div>'; }
    if (LH.said[String(r.id)]) { h += '<div class="lh-soft" style="margin:8px 0 0;border-color:var(--bad);color:var(--bad)">' + esc(LH.said[String(r.id)]) + '</div>'; }
    if (lhS(r.note)) { h += '<div class="lh-soft" style="margin:8px 0 0;border-color:rgba(255,159,67,.5);color:var(--warn)">' + esc(r.note) + '</div>'; }
    /* 30 Dec 2026 (owner: "show me here what the Hunting intelligence page shows, with the local supplier's details in the place of
       AliExpress"): the same order as an opened row there. Photo proof; the profit and the supplier beside the prices, the
       demand and the seller; then the market data; then the other sellers and suppliers. */
    var pid = lhS((r.prime || {}).id), surl = lhUrl(r.url), words = lhS((r.prime || {}).title) || lhS(r.title);
    h += '<div class="hi-row" style="margin:8px 0 0">' + (/^\d{9,15}$/.test(pid) ? '<a class="hi-box sm" href="https://www.ebay.co.uk/itm/' + pid + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none">Open on eBay \u2197</a>' : '') +
      (surl ? '<a class="hi-box sm" href="' + lhA(surl) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none">Supplier\u2019s page \u2197</a>' : '') +
      '<a class="hi-box sm" href="https://www.ebay.co.uk/sch/i.html?_nkw=' + encodeURIComponent(words.split(/\s+/).slice(0, 6).join(' ')) + '&LH_Sold=1&LH_Complete=1&LH_PrefLoc=1" target="_blank" rel="noopener noreferrer" style="text-decoration:none">Sold on eBay UK \u2197</a></div>';
    h += '<div style="margin-top:10px">' + lhProofHtml(r) + '</div>' +
      '<div class="hi-dwrap"><div class="hi-dgrid"><div class="hi-dcol">' + (LH.data && Number(LH.data.fee_view) ? lhLinesHtml(r) : '') + lhPassportHtml(r) + '</div>' +
        '<div class="hi-dcol">' + lhLeavesHtml(r) + '<div id="lhSide" class="hi-dcol">' + lhSideHtml(r) + '</div></div></div>' +
      /* the parts of the score sit behind one small box (26 Dec 2026: the product's own facts come first, the points on a click); the box stays open once opened */
      '<div style="min-width:0"><div class="hi-dside"><div class="k"><span>Score</span><span>' + esc(String(lhN(r.score) === null ? '\u2014' : r.score)) + ' / 100</span></div>' +
        '<details class="hi-i" data-lhk="parts"' + (LH.keep.parts ? ' open' : '') + ' style="margin-top:7px"><summary title="click to read">\u24d8 How this score is made</summary><div>' +
        (parts.length ? parts.map(function (p) {
          var max = Number(p.max) || 0, pts = Number(p.pts) || 0;
          return '<div class="hi-part"><div class="k"><span>' + esc(p.label || p.k) + '</span><span>' + pts + ' / ' + max + '</span></div><div class="bar"><i style="width:' + (max > 0 ? Math.max(0, Math.min(100, pts / max * 100)) : 0).toFixed(0) + '%"></i></div><div class="w">' + esc(p.why) + '</div></div>';
        }).join('') : 'The parts of this score did not come with the product.') + '</div></details></div>' +
        '<div class="hi-dside" style="margin-top:12px"><div class="k"><span>After you approve</span></div><div class="lh-flow" style="margin-top:7px"><span' + (sent ? ' class="on"' : '') + '>1 \u00b7 Sent to Hunt approvals</span><i>\u2192</i><span>2 \u00b7 You approve there</span><i>\u2192</i><span>3 \u00b7 Send to listers</span></div>' +
        '<div class="hi-hint">The hunt arrives filled in: title, eBay link, their price, the supplier\u2019s link, cost, our price, photo, and the supplier\u2019s delivery and returns.</div></div></div></div>' +
      '<div class="hi-card hi-mkt"><div class="k">Market data \u2014 Terapeak, this listing\u2019s own sales, the competition ' + lhInfo('Where this comes from', 'The same market data as on the Hunting page: Terapeak for the keyword (30 days, 90 days, 2 years), the best seller\u2019s own sales from eBay\u2019s purchase history, where the product is in its life, how crowded the keyword is, and what each way to sell would leave with this supplier\u2019s cost. What is kept shows at once; a reading older than a week is read again while you look. Products that pay are read ahead, day and night.') + '</div><div id="lhBrMsg"></div><div id="lhBrHost"></div></div>' +
      '<div class="hi-dgrid" style="margin-top:12px">' + lhTwinsHtml(r) + lhOthersHtml(r) + '</div></div>';
    return h;
  }

  /* ---------- the decision brief of the open product (the Product Hunt page's own, through window.HB_PANE) ---------- */
  function lhBriefWaiting(d) {
    if (!d) { return false; }
    if (window.HB_PANE && typeof window.HB_PANE.waiting === 'function') { return window.HB_PANE.waiting(d); }
    return !!((!d.tp && d.keyword) || (d.item_id && !d.hist && !d.hist_err) || (d.item_id && d.hist && !(d.shot && d.shot.page)));
  }
  function lhBriefDraw(id) {
    var host = $('lhBrHost'), msg = $('lhBrMsg'), b = LH.br[id] || {}, ans = b.ans || null, d = ans && ans.brief;
    if (!host || !msg || LH.open !== String(id)) { return; }
    var side = $('lhSide'), sr = lhRow(id), sig = b.ans ? JSON.stringify(b.ans.side || null) : b.err ? 'err' : '';
    if (side && sr && side.getAttribute('data-sig') !== sig) { side.innerHTML = lhSideHtml(sr); side.setAttribute('data-sig', sig); }
    if (!d) {
      host.innerHTML = '';
      if (b.loading && !b.err) { msg.innerHTML = '<div class="hi-hint" style="margin:0"><span class="spinner" style="width:16px;height:16px;display:inline-block;vertical-align:middle;margin-right:8px"></span>Fetching the market data of this product. A first reading takes about 10 seconds.</div>'; return; }
      msg.innerHTML = '<div class="hi-hint" style="margin:0;color:var(--warn)">' + (b.err ? 'The decision brief could not be fetched: ' + esc(b.err) + '.' : esc((ans && lhS(ans.note)) || 'eBay could not be read just now.')) +
        ' The rest of this product still works. <button type="button" class="minibtn" data-lh="retry" data-id="' + lhA(id) + '" style="margin-left:6px">Try again</button></div>';
      return;
    }
    if (!window.HB_PANE || typeof window.HB_PANE.draw !== 'function') { msg.innerHTML = '<div class="hi-hint" style="margin:0">The decision brief cannot be drawn on this screen. Open the product on the Product Hunt page to see it.</div>'; return; }
    var facts = [lhS(ans.keyword) ? 'Keyword read on Terapeak: <b style="color:var(--text)">\u201c' + esc(ans.keyword) + '\u201d</b>' : '', ans.tp_at ? 'Terapeak read ' + esc(lhAgo(ans.tp_at)) : d.tp ? 'Terapeak read earlier' : 'Terapeak not read yet', ans.hist_at ? 'this listing\u2019s own sales read ' + esc(lhAgo(ans.hist_at)) : 'this listing\u2019s own sales not read yet'].filter(Boolean).join(' \u00b7 ');
    var wait = lhBriefWaiting(d), on = b.until > Date.now();
    msg.innerHTML = '<div class="hi-hint" style="margin:6px 0 0">' + facts + '</div>' + (b.err ? '<div class="hi-hint" style="margin:4px 0 0;color:var(--warn)">The last look did not answer (' + esc(b.err) + '). This is the reading before it.</div>'
      : lhS(ans.lane) && (wait || ans.asked) ? '<div class="hi-hint" style="margin:4px 0 0">' + esc(ans.lane) + (d.tp || d.hist ? ' What is shown is the reading kept from before.' : ' This product is in the queue.') + '</div>'
      : wait && on ? '<div class="hi-hint" style="margin:4px 0 0"><span class="spinner" style="width:13px;height:13px;display:inline-block;vertical-align:middle;margin-right:6px"></span>The rest is being read on Terapeak now and lands here by itself, usually inside a minute.</div>'
      : wait ? '<div class="hi-hint" style="margin:4px 0 0;color:var(--warn)">The reading did not arrive in five minutes. <button type="button" class="minibtn" data-lh="retry" data-id="' + lhA(id) + '" style="margin-left:6px">Read it again</button></div>' : '');
    try {
      window.HB_PANE.draw(host, d, { period: LH.period, col: LH.col,
        onPeriod: function (p) { LH.period = p; lhBriefDraw(id); },
        onCol: function (c) { LH.col = c; lhBriefDraw(id); },
        onPct: function (n) { LH.pct = Number(n) || 5; lhBriefLoad(id, true); } });
    } catch (e) { msg.innerHTML = '<div class="hi-hint" style="margin:0;color:var(--warn)">The decision brief could not be drawn. The rest of this product still works.</div>'; }
  }
  function lhBriefLoad(id, again) {
    id = String(id);
    var b = LH.br[id] || (LH.br[id] = { ans: null, err: '', loading: false, until: 0, seq: 0 }), seq = ++b.seq;
    if (!again || !b.until) { b.until = Date.now() + 300000; }   /* more of the brief is waited for over five minutes, then no longer */
    clearTimeout(LH.brT);
    b.loading = true; b.err = again ? b.err : '';
    lhBriefDraw(id);
    api('lhBrief', { id: id, sale_pct: LH.pct, poll: again && b.ans && b.ans.brief ? 1 : 0 }).then(function (ans) {
      if (seq !== b.seq) { return; }
      b.loading = false; b.err = ''; b.ans = ans || {};
    }, function (e) {
      if (seq !== b.seq) { return; }
      b.loading = false; b.err = lhS(e && e.message) || 'no answer';
    }).then(function () {
      if (seq !== b.seq || LH.open !== id || !$('lhBrHost')) { return; }
      if (LH.confirm === id) { lhDetailPaint(); } else { lhBriefDraw(id); }   /* the confirm line waits on this reading */
      var d = b.ans && b.ans.brief;
      if (d && lhBriefWaiting(d) && Date.now() < b.until && !lhS(b.ans.lane)) {
        LH.brT = setTimeout(function () { if (LH.open === id && $('lhBrHost')) { lhBriefLoad(id, true); } }, document.hidden ? 20000 : 6000);
      }
    });
  }

  /* ---------- Approve → hunt: a filled-in hunt for Hunt approvals, through the ordinary submitHunt ---------- */
  function lhNorm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  var LH_COL_BY = {}; LH_FORM_COLS.forEach(function (c) { LH_COL_BY[lhNorm(c)] = c; });
  var LH_ADV_BY = {}; LH_ADV.forEach(function (c) { LH_ADV_BY[lhNorm(c)] = 1; });
  function lhMoney(v) { var n = lhN(v); return n === null ? '' : n.toFixed(2); }
  function lhHuntPayload(r) {
    var b = LH.br[r.id] || {}, ans = b.ans || {}, fill = ans.fill || {}, fields = fill.fields && typeof fill.fields === 'object' ? fill.fields : {}, backs = ans.backups || [], cols = {};
    var s = r.supplier || {}, pr = r.prime || {};
    Object.keys(fields).forEach(function (k) {
      var c = LH_COL_BY[lhNorm(k)], v = fields[k];
      if (!c || v === null || v === undefined || typeof v === 'object') { return; }   /* only the form's own boxes, and plain values */
      v = String(v).trim(); if (!v) { return; }
      if (c === 'CPC Selling Chance' && !LH_ADV_BY[lhNorm(v)]) { return; }
      cols[c] = v.slice(0, 5000);
    });
    function put(c, v, always) { v = lhS(v); if (v) { cols[c] = v; } else if (always) { delete cols[c]; } }
    function back(x) { return lhS(x && typeof x === 'object' ? x.url : x); }
    put('Product Link 1 Main supplier', r.url, true);
    put('Product Link 2', back(backs[0]), true);
    put('Product Link 3', back(backs[1]), true);
    put('Source Price', lhMoney(r.cost));
    put('Prime Competitor Selling Price', lhMoney(r.their));
    put('Ebay Link', pr.url);
    put(LH_SELL, lhMoney(r.hi));
    put('Image Link', r.img);
    cols.Seasonal = lhHas(r, 'season') ? 'Seasonal' : 'Consistent';
    cols['Image Link of Zik analytics'] = LH_ZIK;
    if (!cols.Title) { put('Title', lhS(pr.title) || r.title); }
    if (!cols['Main Keyword Terapeak link']) { put('Main Keyword Terapeak link', lhS(fill.keyword) || lhS(ans.brief && ans.brief.keyword) || lhS(cols.Title).replace(/[^A-Za-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 6).join(' ')); }
    var cb = lhS(r.cost_basis);
    cols.Comment = ['LOCAL HUNTING \u00b7 UK supplier ' + lhS(s.name), lhDelivSay(s), lhRetSay(s), lhStock(r.stock), 'same product: ' + lhIdWords(r),
      'score ' + (lhN(r.score) === null ? 'not given' : r.score + ' / 100'), 'supplier: ' + (lhS(s.state) ? lhFunnelLabel(s.state).toLowerCase() : 'state not given'), 'cost ' + lhGbp(r.cost) + ' delivered' + (cb && cb !== 'firm' ? ' (' + cb + ')' : '')]
      .concat(lhHas(r, 'care') && lhS(r.note) ? ['care: ' + lhS(r.note)] : []).join(' \u00b7 ').slice(0, 5000);
    return { columns: cols, override_note: LH_OVERRIDE };
  }
  /* what the sheet side insists on for every hunt: five boxes, two of them prices with a number in them */
  function lhHuntMissing(p) {
    var c = (p && p.columns) || {}, need = [['Title', 'the title'], ['Main Keyword Terapeak link', 'the main keyword'], ['Product Link 1 Main supplier', 'the supplier\u2019s product link'], ['Source Price', 'the cost'], [LH_SELL, 'our selling price']], i;
    for (i = 0; i < need.length; i++) { if (!lhS(c[need[i][0]])) { return need[i][1] + ' is missing'; } }
    if (!/\d/.test(c['Source Price'])) { return 'the cost is not a number'; }
    if (!/\d/.test(c[LH_SELL])) { return 'our selling price is not a number'; }
    return '';
  }
  function lhApprove(id) {
    var r = lhRow(id); if (!r || !lhCan(r) || LH.sending) { return; }
    LH.confirm = String(id); LH.sendErr = '';
    if (LH.open !== String(id)) { lhOpen(id); } else { lhDetailPaint(); if (!(LH.br[id] && (LH.br[id].ans || LH.br[id].loading))) { lhBriefLoad(id); } }
    lhShowDetail();
  }
  /* the shell's own words for a call that never reached the Engine or never came back: only these are worth another try */
  function lhNetFail(msg) { msg = lhS(msg); return !msg || /did not answer in time|failed to fetch|networkerror|load failed|request failed|navigated away|unexpected token|unexpected end|not valid json|^auth$/i.test(msg); }
  function lhPlain(msg) { return lhS(msg).replace(/^SAY:\s*/i, ''); }
  /* the product is marked "sent" with its hunt's number. A connection that failed is tried again with the next reading
     of the page; a refusal in plain words ("this product is not open for a hunt") is said once and never asked again. */
  function lhMarkSent(id, hid) {
    id = String(id);
    if (LH.marking[id]) { return; }
    LH.marking[id] = 1;
    api('lhDecide', { id: id, act: 'sent', hunt_id: hid }).then(function () {
      delete LH.marking[id]; delete LH.sentWait[id]; delete LH.said[id];
    }, function (e) {
      delete LH.marking[id];
      var w = lhPlain(e && e.message);
      if (lhNetFail(w)) { return; }
      delete LH.sentWait[id];
      LH.said[id] = 'The hunt' + (hid ? ' ' + hid : '') + ' is in Hunt approvals, but this product could not be marked as sent: ' + w;
      toast('Not marked as sent: ' + w);
      lhPaint();
    });
  }
  function lhSend(id) {
    id = String(id);
    var r = lhRow(id); if (!r || LH.sending || !lhCan(r)) { return; }
    var p = lhHuntPayload(r); if (lhHuntMissing(p)) { lhDetailPaint(); return; }
    LH.sending = id; LH.sendErr = ''; lhPaint();
    api('submitHunt', p).then(function (ans) {
      var hid = lhS(ans && ans.hunt_id), row = lhRow(id);
      LH.sending = ''; LH.confirm = ''; LH.sentWait[id] = hid;
      if (row) { row.state = 'sent'; row.hunt_id = hid; }
      toast('Sent to Hunt approvals');
      lhPaint();
      lhMarkSent(id, hid);   /* the row stays in view, marked; the counts follow with the next reading */
    }, function (e) {
      LH.sending = ''; LH.sendErr = lhPlain(e && e.message) || 'no answer'; lhPaint();   /* the server's own words; nothing is changed */
    });
  }
  function lhDecide(id, act) {
    id = String(id);
    var r = lhRow(id); if (!r || LH.busy[id]) { return; }
    LH.busy[id] = 1; lhPaint();
    api('lhDecide', act === 'back' ? { id: id, act: 'back' } : { id: id, act: act, hunt_id: '' }).then(function (ans) {
      delete LH.busy[id]; delete LH.said[id];
      var row = lhRow(id);
      if (act === 'diff' || act === 'back') {
        if (act === 'back') { delete LH.sentWait[id]; }
        if (LH.data && LH.data.rows) { LH.data.rows = LH.data.rows.filter(function (x) { return String(x.id) !== id; }); }
        if (LH.open === id) { LH.open = ''; LH.confirm = ''; }
        toast(act === 'back' ? 'Taken back. The product is with the skipped ones now.' : 'Marked not the same. The product has left every list.');
      } else {
        if (row) { row.state = ans && lhS(ans.state) ? ans.state : (act === 'short' ? 'short' : act === 'skip' ? 'skip' : act === 'undo' ? 'new' : row.state); if (ans && ans.eye !== undefined && ans.eye !== null) { row.eye = ans.eye; } }
        toast(act === 'short' ? 'Shortlisted' : act === 'skip' ? 'Skipped' : act === 'undo' ? 'Put back' : act === 'same' ? 'Marked as the same product. Its score is worked again.' : 'Saved');
      }
      lhPaint();
      /* a confirmed photo changes the score and opens Approve: read again, and follow the product to the main list.
         A shortlisted or skipped row stays in view with its Undo; the counts follow with the next reading. */
      if (act === 'same') { LH.follow = LH.open === id ? id : ''; lhLoad(true); } else if (act === 'diff' || act === 'back') { lhLoad(true); }
    }, function (e) {
      /* the Engine's own words stay on the row; a connection that failed is only a passing message */
      var w = lhPlain(e && e.message);
      delete LH.busy[id];
      if (!lhNetFail(w)) { LH.said[id] = 'Not saved: ' + w; }
      lhPaint();
      toast('Not saved: ' + (w || 'no answer'));
    });
  }

  /* ---------- Suppliers ---------- */
  function lhFunnelHtml(d, click) {
    var f = d.funnel || [], all = 0;
    if (!f.length) { return ''; }
    f.forEach(function (x) { all += Number(x.n) || 0; });
    return '<div class="hi-tiles lh-funnel">' + (click ? '<div class="hi-tile lh-go' + (LH.sState === 'all' ? ' on' : '') + '" data-lh="sstate" data-v="all"><div class="k">All suppliers</div><b>' + lhInt(all) + '</b></div>' : '') +
      f.map(function (x) { return '<div class="hi-tile' + (Number(x.n) ? '' : ' z') + (click ? ' lh-go' + (LH.sState === x.k ? ' on' : '') + '" data-lh="sstate" data-v="' + lhA(x.k) : '') + '"><div class="k">' + esc(x.label || x.k) + '</div><b>' + lhInt(x.n) + '</b></div>'; }).join('') + '</div>';
  }
  /* the same steps as one line of click boxes (the Suppliers tab): an empty step stays, so the way ahead can be seen */
  function lhStepBoxes(d) {
    var f = d.funnel || [], all = 0; if (!f.length) { return ''; }
    f.forEach(function (x) { all += Number(x.n) || 0; });
    return '<div class="hi-row"><span class="lab">Step</span>' + lhBox('sstate', 'all', 'All suppliers', LH.sState === 'all', lhInt(all)) + f.map(function (x) { return lhBox('sstate', x.k, lhS(x.label || x.k), LH.sState === x.k, lhInt(x.n)); }).join('') + '</div>';
  }
  /* a supplier's own words and our notes, closed until they are wanted */
  function lhFold(label, inner, tone) { return '<details class="hi-i lh-fold"' + (tone ? ' style="--lhf:var(--' + tone + ')"' : '') + '><summary>' + label + '</summary><div>' + inner + '</div></details>'; }
  /* 30 Dec 2026: where each supplier stands on the office PC, and the sign-up page of those we need an account with */
  var LH_NOW = [['read', 'Catalogue read'], ['next', 'To be read next'], ['login', 'Prices behind a login'], ['nofeed', 'No price list to read'], ['blocked', 'Site refuses a reader'], ['out', 'Not suitable'], ['down', 'Site not reachable']];
  function lhNowIs(s, k) { var n = s.now || {}; return k === 'all' ? true : k === 'signup' ? !!lhUrl(n.signup) && (n.st === 'login' || n.st === 'nofeed') : k === 'pays' ? Number(n.pays) > 0 : k === 'read' ? n.st === 'read' || n.st === 'reading' : n.st === k; }
  function lhNowBoxes(list) {
    if (!list.some(function (s) { return s.now; })) { return ''; }
    function n(k) { return list.filter(function (s) { return lhNowIs(s, k); }).length; }
    return '<div class="hi-row"><span class="lab">Where it stands</span>' + lhBox('snow', 'all', 'All', LH.sNow === 'all', list.length) + lhBox('snow', 'pays', 'Has products that pay', LH.sNow === 'pays', n('pays')) +
      LH_NOW.map(function (x) { var c = n(x[0]); return c ? lhBox('snow', x[0], x[1], LH.sNow === x[0], c) : ''; }).join('') + lhBox('snow', 'signup', 'Account page found', LH.sNow === 'signup', n('signup')) + '</div>';
  }
  function lhNowHtml(s) {
    var n = s.now; if (!n) { return ''; }
    var w = ''; LH_NOW.forEach(function (x) { if (lhNowIs(s, x[0])) { w = x[1]; } });
    return '<div class="hi-hint" style="margin:4px 0 0;color:var(--text-2)"><b>' + esc(w) + '</b>' + (n.why ? ': ' + esc(n.why) : '') + (n.st === 'read' && n.last ? ' ' + esc(lhDay(n.last)) + ' \u00b7 ' + lhInt(n.held) + ' products' : '') + '</div>' +
      (Number(n.tried) ? '<div class="hi-hint" style="margin:2px 0 0">' + lhInt(n.tried) + ' checked on eBay \u00b7 ' + lhInt(n.sells) + ' sell \u00b7 <b style="color:' + (Number(n.pays) ? 'var(--ok)' : 'var(--text-3)') + '">' + lhInt(n.pays) + ' pay</b></div>' : n.st === 'read' ? '<div class="hi-hint" style="margin:2px 0 0">not checked on eBay yet</div>' : '') +
      (lhUrl(n.signup) && (n.st === 'login' || n.st === 'nofeed') ? '<a class="hu-link" style="font-size:11px" href="' + lhA(lhUrl(n.signup)) + '" target="_blank" rel="noopener noreferrer">account page \u2197</a>' : '');
  }
  function lhSupRowHtml(s) {
    var f = s.facts || {}, ed = s.edited || [], p = s.products || {}, eb = lhEbayWord(f.ebay), site = lhUrl(s.site), parcel = lhN(f.parcel), id = lhA(s.id);
    /* the supplier's own terms: the Engine's two sentences, and under each the supplier's own words where we hold them */
    var terms = { delivery_say: s.delivery_say, returns_say: s.returns_say, dmin: f.dmin, dmax: f.dmax, ret_days: f.ret_days, ret_kind: f.ret_kind };
    function dot(k) { return ed.indexOf(k) >= 0 ? '<i class="lh-dot" title="set by hand"></i>' : ''; }
    var prices = f.prices === 'public' ? 'Prices on its website' : f.prices === 'login' ? 'Prices behind a login' : f.prices === 'file' ? 'Prices in a file' : f.prices === 'none' ? 'No prices yet' : 'Prices not known';
    var conn = f.connector === 'shopify' || f.connector === 'woo' ? 'read from its website feed' : f.connector === 'file' ? 'read from its file' : 'not connected';
    var acct = f.account === 'open' ? ['ok', 'Account open'] : f.account === 'pending' ? ['gold', 'Account asked for'] : ['', 'No account'];
    var mail = f.mail === 'replied' ? 'replied' : f.mail === 'sent' ? 'written to' : '';
    var where = [lhS(f.city), lhS(f.kind)].filter(Boolean).join(' \u00b7 ');
    return '<tr><td><div style="font-weight:800">' + esc(s.name) + '</div>' + (where ? '<div class="hi-hint" style="margin:2px 0 0">' + esc(where) + '</div>' : '') + (lhS(f.sells) ? '<div class="hi-hint" style="margin:2px 0 0">' + esc(f.sells) + '</div>' : '') +
        (site ? '<a class="hu-link" style="font-size:11px" href="' + lhA(site) + '" target="_blank" rel="noopener noreferrer">website \u2197</a>' : '') +
        (lhS(f.note) || lhS(f.risk) ? lhFold(lhS(f.risk) ? '\u26a0 Read before writing' : '\u24d8 Note', (lhS(f.note) ? '<div>' + esc(f.note) + dot('note') + '</div>' : '') + (lhS(f.risk) ? '<div style="color:var(--bad)">' + esc(f.risk) + '</div>' : ''), lhS(f.risk) ? 'warn' : '') : '') + '</td>' +
      '<td><span class="hi-score ' + lhScoreCls(s.score) + '">' + esc(String(lhN(s.score) === null ? '\u2014' : s.score)) + '</span></td>' +
      '<td>' + lhPill(eb[0], eb[1]) + dot('ebay') + '<div class="hi-hint" style="margin:3px 0 0">' + (f.ds === 'yes' ? 'Sends single orders to our buyers' : f.ds === 'no' ? '<span style="color:var(--bad)">Does not send single orders</span>' : 'Single orders: not known') + dot('ds') + '</div></td>' +
      '<td><b>' + esc(lhDelivSay(terms)) + '</b>' + dot('dmin') + dot('dmax') + (lhS(f.deliv) ? lhFold('\u24d8 Their words', esc(lhS(f.deliv)) + dot('deliv')) : '') + '</td>' +
      '<td><b>' + (parcel === null ? 'Not known' : parcel === 0 ? 'Free' : lhGbp(parcel)) + '</b>' + dot('parcel') + '<div class="hi-hint" style="margin:3px 0 0">' + (f.vat === 'inc' ? 'Prices include VAT' : f.vat === 'ex' ? 'Prices before VAT' : 'VAT basis not known') + dot('vat') + '</div>' + (lhS(f.parcel_note) || lhS(f.min_order) ? lhFold('\u24d8 Details', (lhS(f.parcel_note) ? '<div>' + esc(f.parcel_note) + '</div>' : '') + (lhS(f.min_order) ? '<div>Smallest order: ' + esc(f.min_order) + dot('min_order') + '</div>' : '')) : '') + '</td>' +
      '<td><b>' + esc(lhRetSay(terms)) + '</b>' + dot('ret_days') + dot('ret_kind') + (lhS(f.returns) ? lhFold('\u24d8 Their words', esc(lhS(f.returns)) + dot('returns')) : '') + '</td>' +
      '<td><b>' + prices + '</b><div class="hi-hint" style="margin:3px 0 0">' + conn + '</div>' + lhNowHtml(s) + '</td>' +
      '<td>' + lhPill(acct[0], acct[1]) + dot('account') + (lhS(f.account_login) ? '<div class="hi-hint" style="margin:3px 0 0">Login: ' + esc(f.account_login) + dot('account_login') + '</div>' : '') +
        (lhDay(f.account_at) ? '<div class="hi-hint" style="margin:3px 0 0">since ' + esc(lhDay(f.account_at)) + '</div>' : '') + (mail ? '<div class="hi-hint" style="margin:3px 0 0">E-mail: ' + mail + (lhDay(f.mail_at) ? ', ' + esc(lhDay(f.mail_at)) : '') + '</div>' : '') + '</td>' +
      '<td><span class="hi-pill">' + esc(s.state_label || lhFunnelLabel(s.state)) + '</span><div class="hi-hint" style="margin:4px 0 0;color:var(--text-2)">' + esc(s.next) + '</div></td>' +
      '<td><div class="hi-acts" style="flex-direction:column">' + (Number(p.all) ? '<button type="button" class="minibtn" data-lh="sup" data-id="' + id + '" title="show this supplier\u2019s products">' + lhInt(p.show) + ' shown \u00b7 ' + lhInt(p.all) + ' in all</button>' : '<span class="hi-hint" style="margin:0">No products yet</span>') +
        (Number(p.waiting) ? '<div class="hi-gate" style="margin:0">' + lhInt(p.waiting) + (Number(p.waiting) === 1 ? ' product waits' : ' products wait') + ' on this supplier</div>' : '') +
        (lhMgmt() ? '<button type="button" class="minibtn" data-lh="edit" data-id="' + id + '">' + (LH.edit === String(s.id) ? 'Close the edit box' : 'Edit the facts') + '</button>' : '') + '</div></td></tr>' +
      (LH.edit === String(s.id) && lhMgmt() ? '<tr class="hi-drow"><td colspan="10">' + lhEditHtml(s) + '</td></tr>' : '');
  }
  var LH_EDIT_CHOICES = [
    ['ebay', 'eBay permission', [['written', 'Yes, in writing'], ['site', 'Website says yes'], ['unknown', 'Not stated'], ['no', 'Refused']]],
    ['ds', 'Sends single orders', [['yes', 'Yes'], ['unknown', 'Not known'], ['no', 'No']]],
    ['vat', 'VAT basis of its prices', [['inc', 'Prices include VAT'], ['ex', 'Prices before VAT'], ['unknown', 'Not known']]],
    ['ret_kind', 'Returns it takes', [['any', 'Any reason'], ['faulty', 'Damaged or faulty only'], ['none', 'None'], ['unknown', 'Not known']]],
    ['account', 'Trade account', [['none', 'No account'], ['pending', 'Asked for'], ['open', 'Open']]]
  ];
  var LH_EDIT_INPUTS = [['dmin', 'Delivery days, fastest', 'num'], ['dmax', 'Delivery days, slowest', 'num'], ['parcel', 'Price of one parcel, as we pay it (with VAT)', 'num'], ['ret_days', 'Returns days', 'num'], ['min_order', 'Smallest order', 'text'], ['account_login', 'Account login e-mail', 'text'],
    /* the supplier's own words, at most 200 characters each: they stand under its terms on every product */
    ['deliv', 'Delivery, as their site states it', 'long'], ['returns', 'Return policy, as their site states it', 'long']];
  var LH_WORDS_MAX = 200;
  function lhEditHtml(s) {
    var F = LH.form || {}, ed = s.edited || [], h = '<div class="hi-detail lh-edit" id="lhEditBox" data-id="' + lhA(s.id) + '" style="margin:0"><div style="font-weight:800;margin-bottom:8px">Edit the facts of ' + esc(s.name) + '</div>';
    LH_EDIT_CHOICES.forEach(function (c) {
      h += '<div class="hi-row"><span class="lab">' + c[1] + '</span>' + c[2].map(function (o) { return lhBox('eset', o[0], o[1], F[c[0]] === o[0], null, ' data-k="' + c[0] + '"'); }).join('') +
        (ed.indexOf(c[0]) >= 0 ? lhBox('eset', '', 'As the website says', F[c[0]] === '', null, ' data-k="' + c[0] + '" title="clears what was set by hand"') : '') + '</div>';
    });
    h += '<div class="hi-row"><span class="lab">Where it stands</span>' + LH_FUNNEL.map(function (x) { return lhBox('eset', x[0], lhFunnelLabel(x[0]), F.state === x[0], null, ' data-k="state"'); }).join('') + '</div>';
    h += '<div class="hi-rules" style="margin:4px 0 10px">' + LH_EDIT_INPUTS.filter(function (i) { return i[2] !== 'long'; }).map(function (i) {
      return '<div><label for="lhE_' + i[0] + '">' + i[1] + '</label><input class="hi-in" style="min-width:0" id="lhE_' + i[0] + '" type="text"' + (i[2] === 'num' ? ' inputmode="decimal"' : '') + (i[0] === 'parcel' ? ' placeholder="0 = free"' : '') + ' autocomplete="off" spellcheck="false" value="' + lhA(F[i[0]] == null ? '' : F[i[0]]) + '"></div>';
    }).join('') + '</div>' +
      LH_EDIT_INPUTS.filter(function (i) { return i[2] === 'long'; }).map(function (i) {
        return '<label for="lhE_' + i[0] + '" style="display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);font-weight:800;margin-bottom:4px">' + i[1] + '</label>' +
          '<input class="hi-in" style="min-width:0;width:100%;margin-bottom:10px" id="lhE_' + i[0] + '" type="text" maxlength="' + LH_WORDS_MAX + '" autocomplete="off" placeholder="as the supplier writes it, up to ' + LH_WORDS_MAX + ' characters" value="' + lhA(F[i[0]] == null ? '' : F[i[0]]) + '">';
      }).join('') +
      '<label for="lhE_note" style="display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);font-weight:800;margin-bottom:4px">Note</label><textarea class="hi-ta" id="lhE_note" style="min-height:60px">' + esc(F.note == null ? '' : F.note) + '</textarea>' +
      '<div class="hi-hint">Passwords are never kept here. The owner types the password on the supplier\u2019s own website. An empty box clears what was set by hand. Saving scores this supplier\u2019s products again.</div>' +
      (LH.formErr ? '<div class="hi-gate" style="color:var(--bad)">' + esc(LH.formErr) + '</div>' : '') +
      '<div class="hi-row" style="margin:10px 0 0"><button type="button" class="minibtn" style="border-color:var(--gold-a);color:var(--gold-a)" data-lh="esave" data-id="' + lhA(s.id) + '"' + (LH.busy['s' + s.id] ? ' disabled' : '') + '>Save</button><button type="button" class="minibtn" data-lh="ecancel">Cancel</button></div></div>';
    return h;
  }
  function lhFormFrom(s) {
    var f = s.facts || {}, F = { state: lhS(s.state) };
    LH_EDIT_CHOICES.forEach(function (c) { F[c[0]] = lhS(f[c[0]]); });
    LH_EDIT_INPUTS.forEach(function (i) { F[i[0]] = f[i[0]] === null || f[i[0]] === undefined ? '' : String(f[i[0]]); });
    F.note = lhS(f.note);
    return F;
  }
  function lhFormRead() {
    var box = $('lhEditBox');
    if (!LH.form || !box || box.getAttribute('data-id') !== LH.edit) { return; }   /* only the box of the supplier being edited */
    LH_EDIT_INPUTS.forEach(function (i) { var el = $('lhE_' + i[0]); if (el) { LH.form[i[0]] = lhS(el.value); } });
    var n = $('lhE_note'); if (n) { LH.form.note = lhS(n.value); }
  }
  function lhSupplierSave(id) {
    id = String(id);
    var s = lhSup(id); if (!s || !LH.form || LH.busy['s' + id]) { return; }
    lhFormRead();
    var F = LH.form, F0 = LH.form0 || {}, facts = {}, n = 0, bad = '';
    LH_EDIT_CHOICES.forEach(function (c) { if (F[c[0]] !== F0[c[0]]) { facts[c[0]] = F[c[0]] || null; n++; } });
    LH_EDIT_INPUTS.forEach(function (i) {
      if (F[i[0]] === F0[i[0]]) { return; }
      var v = F[i[0]];
      if (v === '') { facts[i[0]] = null; n++; return; }
      if (i[2] === 'num') { var x = Number(v.replace(/^\u00a3/, '')); if (!isFinite(x) || x < 0) { bad = bad || i[1] + ' must be a number, 0 or more.'; return; } facts[i[0]] = x; n++; return; }
      if (i[2] === 'long' && v.length > LH_WORDS_MAX) { bad = bad || i[1] + ' can hold ' + LH_WORDS_MAX + ' characters at most.'; return; }
      facts[i[0]] = v; n++;
    });
    if (F.note !== F0.note) { facts.note = F.note || null; n++; }
    var fast = facts.dmin !== undefined ? facts.dmin : lhN(F0.dmin), slow = facts.dmax !== undefined ? facts.dmax : lhN(F0.dmax);
    if (!bad && fast !== null && slow !== null && fast > slow) { bad = 'The fastest delivery cannot be longer than the slowest.'; }
    var state = F.state !== F0.state ? F.state : '';
    if (bad) { LH.formErr = bad; lhPaint(); return; }
    if (!n && !state) { LH.formErr = 'Nothing was changed.'; lhPaint(); return; }
    LH.formErr = ''; LH.busy['s' + id] = 1; lhPaint();
    var p = { id: id, facts: facts }; if (state) { p.state = state; }
    api('lhSupplierSave', p).then(function (ans) {
      delete LH.busy['s' + id];
      var l = (LH.data && LH.data.suppliers) || [], i;
      if (ans && ans.supplier) { for (i = 0; i < l.length; i++) { if (String(l[i].id) === id) { l[i] = ans.supplier; } } }
      LH.edit = ''; LH.form = null; LH.form0 = null;
      var re = lhN(ans && ans.rescored);
      toast('Saved.' + (re !== null ? ' ' + lhInt(re) + (re === 1 ? ' product' : ' products') + ' scored again.' : ''));
      lhPaint(); lhLoad(true);
    }, function (e) {
      delete LH.busy['s' + id]; LH.formErr = 'Not saved: ' + (lhS(e && e.message) || 'no answer'); lhPaint();
    });
  }
  var LH_SUP_ROWS = 40;
  function lhSuppliersHtml(d) {
    var list = d.suppliers || [], q = LH.sQ.toLowerCase(), h = lhStepBoxes(d) + lhNowBoxes(list);
    var shown = list.filter(function (s) {
      if (LH.sState !== 'all' && s.state !== LH.sState) { return false; }
      if (!lhNowIs(s, LH.sNow)) { return false; }
      if (!q) { return true; }
      var f = s.facts || {};
      return [s.name, f.city, f.sells, f.kind, f.note, s.next].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    /* first the suppliers whose answer opens the most products, then the Engine's own order */
    function waits(s) { return Number((s.products || {}).waiting) || 0; }
    shown = shown.map(function (s, i) { return [s, i]; }).sort(function (a, b) { return waits(b[0]) - waits(a[0]) || a[1] - b[1]; }).map(function (x) { return x[0]; });
    h += '<div class="hi-row"><input class="hi-in" id="lhSQ" type="search" autocomplete="off" placeholder="Search a supplier, a town or what it sells" value="' + lhA(LH.sQ) + '" style="min-width:280px">' +
      '<span class="hi-hint" style="margin:0">' + lhInt(shown.length) + ' of ' + lhInt(list.length) + ' suppliers. Those with the most products waiting stand first.' + (lhMgmt() ? '' : ' The facts are edited by Management.') + '</span>' +
      lhInfo('What the passport is', 'Each supplier carries its facts: eBay permission, delivery days, the price of one parcel, returns, how its prices are read and the record of its trade account. A blue dot marks a fact <b>set by hand</b>. A product\u2019s score rests on these facts, so a supplier with products waiting is the one to confirm first. Passwords are never kept here.') + '</div>';
    h += '<div class="hi-pwrap"><table class="hi-tbl hi-ptbl"><colgroup><col style="width:15%"><col style="width:5%"><col style="width:11%"><col style="width:9%"><col style="width:10%"><col style="width:10%"><col style="width:10%"><col style="width:10%"><col style="width:10%"><col style="width:10%"></colgroup>' +
      '<thead><tr><th data-nosort="1">Supplier</th><th data-nosort="1">Score</th><th data-nosort="1">eBay permission</th><th data-nosort="1">Delivery</th><th data-nosort="1">One parcel</th><th data-nosort="1">Returns</th><th data-nosort="1">Prices</th><th data-nosort="1">Account record</th><th data-nosort="1">Next step</th><th data-nosort="1">Products</th></tr></thead><tbody>';
    if (!shown.length) { h += '<tr><td colspan="10"><div class="hu-empty">' + (list.length ? 'No supplier matches.' : 'No supplier has been filed yet.') + '<span>' + (list.length ? 'Clear the search box or click \u201cAll suppliers\u201d.' : 'The collector files the suppliers on its first run.') + '</span></div></td></tr>'; }
    /* 31 Dec 2026: 40 rows at a time. All 375 were drawn again on every click, and a full PC froze on it; the supplier being edited is always drawn */
    var cut = LH.sState + '|' + LH.sNow + '|' + q; if (cut !== LH.sCut) { LH.sCut = cut; LH.sMore = 0; }
    var most = LH_SUP_ROWS * (1 + LH.sMore), rows = shown.filter(function (s, i) { return i < most || String(s.id) === LH.edit; });
    return h + rows.map(lhSupRowHtml).join('') + '</tbody></table></div>' + (shown.length > rows.length ? '<div class="hi-row" style="justify-content:center;margin:12px 0 0"><button type="button" class="minibtn" data-lh="smore">Show ' + lhInt(Math.min(LH_SUP_ROWS, shown.length - most)) + ' more</button><span class="hi-hint" style="margin:0">' + lhInt(rows.length) + ' of ' + lhInt(shown.length) + ' shown</span></div>' : '');
  }

  /* ---------- Supplier e-mails ---------- */
  function lhMailHtml(d) {
    var m = d.mail || {}, waiting = !m.state || m.state === 'waiting', batch = m.batch || [], log = m.log || [], h = '';
    if (waiting) {
      h += '<div class="hi-stall" style="border-color:rgba(255,159,67,.5);background:var(--warn-soft);margin:0 0 12px"><b style="color:var(--warn)">Needs you \u00b7 once, before the first e-mail goes</b><div><ol class="hi-ul" style="margin-top:4px">' +
        '<li><b>The sending address.</b> Name the address the messages go out from. A business address gets more replies than a personal one.</li>' +
        '<li><b>The message.</b> Read the first message below and say yes, with the company number and a phone number for its signature.</li>' +
        '<li><b>The first list.</b> Say yes to the first batch below.</li></ol>' +
        '<div style="margin-top:4px">Nobody has been written to. Nothing is sent from this page until all three are given.</div></div></div>';
    }
    if (lhS(m.note)) { h += '<div class="lh-soft">' + esc(m.note) + '</div>'; }
    h += lhFunnelHtml(d, false);
    h += '<div class="lh-two"><div class="hi-card"><div class="k">First batch' + (waiting ? ' \u00b7 waiting for your yes' : '') + '</div>' +
      (batch.length ? '<table class="hi-mini"><thead><tr><th>Supplier</th><th style="text-align:left">What is asked</th></tr></thead><tbody>' + batch.map(function (b) { return '<tr><td><b>' + esc(b && b.name) + '</b></td><td style="text-align:left">' + esc(b && b.ask) + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="hi-hint" style="margin:0">No first batch has been drawn up yet.</div>') + '</div>' +
      '<div><div class="hi-card"><div class="k">What the agent does every day</div><ol class="hi-ul">' +
        '<li><b>Finds new suppliers.</b> It reads UK trade directories and supplier websites, scores each one out of 100 and adds it to the Suppliers tab.</li>' +
        '<li><b>Writes to at most 10 new suppliers a day.</b> One approved message, from one address, on working days only.</li>' +
        '<li><b>Reads the replies every hour.</b> Each answer is filed into the supplier\u2019s passport: eBay yes or no, parcel price, delivery days, returns days, price file.</li>' +
        '<li><b>Follows up on day 3 and day 7.</b> Then it stops. No supplier is chased a third time.</li>' +
        '<li><b>Brings you only what needs a person.</b> Money, a signature, a phone call or a new account. Everything else it files itself.</li></ol>' +
        '<div class="hi-hint">Sending is not switched on yet. This is the routine it will follow once you have said yes.</div></div>' +
      '<div class="hi-card" style="margin-top:12px">' + lhInfo('The first message', '<pre class="lh-pre">' + esc(lhS(m.message) || LH_MESSAGE) + '</pre>') + '</div></div></div>';
    if (log.length) {
      h += '<div class="hi-card" style="margin-top:12px"><div class="k">What has been sent and received</div><table class="hi-mini"><thead><tr><th>When</th><th style="text-align:left">Supplier</th><th style="text-align:left">What</th></tr></thead><tbody>' +
        log.map(function (x) {
          if (!x || typeof x !== 'object') { return '<tr><td></td><td colspan="2" style="text-align:left">' + esc(x) + '</td></tr>'; }
          return '<tr><td>' + esc(lhAgo(x.at) || lhS(x.at)) + '</td><td style="text-align:left">' + esc(x.name || x.supplier) + '</td><td style="text-align:left">' + esc(x.what || x.text || x.note) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    return h;
  }

  /* ---------- Stock guard ---------- */
  var LH_ZONES = [['critical', 'Critical'], ['red', 'Red'], ['amber', 'Amber'], ['green', 'Green']];
  function lhZonePill(z) { return z === 'critical' ? '<span class="hi-pill lh-crit">Critical</span>' : z === 'red' ? lhPill('bad', 'Red') : z === 'amber' ? lhPill('warn', 'Amber') : lhPill('ok', 'Green'); }
  function lhSpark(series, zone) {
    var pts = (series || []).map(function (p) { return { d: lhS(p && p.d), s: lhN(p && p.s) }; }).filter(function (p) { return p.s !== null && p.s >= 0; });
    if (pts.length < 2) { return '<div class="hi-hint" style="margin:6px 0 0">Not enough readings for a line yet.</div>'; }
    var W = 240, H = 46, max = Math.max.apply(null, pts.map(function (p) { return p.s; })) || 1, step = (W - 8) / (pts.length - 1), col = zone === 'critical' || zone === 'red' ? 'var(--bad)' : zone === 'amber' ? 'var(--warn)' : 'var(--ok)';
    function x(i) { return (4 + i * step).toFixed(1); }
    function y(v) { return (H - 5 - (v / max) * (H - 12)).toFixed(1); }
    var path = pts.map(function (p, i) { return (i ? 'L' : 'M') + x(i) + ' ' + y(p.s); }).join(' '), last = pts[pts.length - 1];
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Stock over the last readings" style="display:block;max-width:100%;margin-top:6px">' +
      '<path d="M4 ' + (H - 5) + ' H' + (W - 4) + '" fill="none" stroke="var(--gold-line)" stroke-width="1"/><path d="' + path + '" fill="none" stroke="' + col + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<circle cx="' + x(pts.length - 1) + '" cy="' + y(last.s) + '" r="3" fill="' + col + '"/></svg>' +
      '<div class="hi-hint" style="margin:2px 0 0">' + esc(lhDay(pts[0].d)) + ': ' + lhInt(pts[0].s) + ' \u2192 ' + esc(lhDay(last.d)) + ': ' + lhInt(last.s) + ' \u00b7 ' + pts.length + ' readings</div>';
  }
  function lhGuardCard(g) {
    var z = lhS(g.zone) || 'green', sup = g.supplier || {}, sg = g.suggestion || null, url = lhUrl(g.url), stock = lhN(g.stock), fall = lhN(g.fall), cover = lhN(g.cover), pct = lhN(g.pct), days = lhN(g.days), bk = sg && sg.backup, bu = bk && lhUrl(bk.url);
    function m(k, v) { return '<div class="hi-m"><span>' + k + '</span><b>' + v + '</b></div>'; }
    return '<div class="hi-card"><div class="hi-prod" style="min-width:0;max-width:none"><div class="hi-pic">' + lhPic(g.img, 54) + '</div><div style="min-width:0"><div class="t" style="cursor:default">' + esc(g.title) + '</div>' +
        '<div class="m">' + esc(sup.name) + (g.state === 'listed' ? ' \u00b7 listed' : g.state === 'sent' ? ' \u00b7 in Hunt approvals' : g.state === 'short' ? ' \u00b7 shortlisted' : '') + '</div>' +
        (url ? '<a class="hu-link" style="font-size:11px" href="' + lhA(url) + '" target="_blank" rel="noopener noreferrer">supplier\u2019s page \u2197</a>' : '') + '</div></div>' +
      '<div style="margin:8px 0 6px">' + lhZonePill(z) + (lhS(g.why) ? ' <span class="hi-hint" style="margin:0;color:var(--text-2)">' + esc(g.why) + '</span>' : '') + '</div>' +
      m('Stock', stock === null ? 'not known' : stock === 0 ? '<span style="color:var(--bad)">out of stock</span>' : stock < 0 ? 'in stock, count not given' : lhInt(stock)) +
      m('Falls by', fall === null ? 'not known' : (Math.round(fall * 10) / 10) + ' a day') +
      m('Days of cover', cover === null ? 'not known' : String(Math.round(cover * 10) / 10)) +
      (pct !== null && days !== null ? m('Gone in ' + days + ' days', Math.round(pct) + '%') : '') +
      (lhN(g.cost) !== null || lhN(g.their) !== null ? m('Cost \u00b7 their price', lhGbp(g.cost) + ' \u00b7 ' + lhGbp(g.their)) : '') +
      lhSpark(g.series, z) + (lhAgo(g.read_at) ? '<div class="hi-hint" style="margin:2px 0 0">Stock last read ' + esc(lhAgo(g.read_at)) + '.</div>' : '') +
      (sg ? '<div class="lh-sug ' + lhA(z) + '"><div class="h">Suggestion \u00b7 ' + esc(sg.head) + '</div>' + ((sg.lines || []).length ? '<ul class="hi-ul">' + sg.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' : '') +
        (bk ? '<div style="margin-top:5px"><b style="color:var(--text)">Backup supplier:</b> ' + esc(bk.name) + ' \u00b7 ' + lhGbp(bk.cost) + ' \u00b7 ' + esc(lhStock(bk.stock)) + (bu ? ' \u00b7 <a class="hu-link" style="word-break:normal" href="' + lhA(bu) + '" target="_blank" rel="noopener noreferrer">its page \u2197</a>' : '') + '</div>' : (z === 'critical' || z === 'red' ? '<div style="margin-top:5px">No backup supplier holds the same product.</div>' : '')) +
        '<div class="hi-hint">The box suggests. A person acts on the listing.</div></div>' : '') + '</div>';
  }
  function lhGuardHtml(d) {
    var list = d.guard || [], C = d.guard_counts || {}, all = 0;
    LH_ZONES.forEach(function (z) { all += Number(C[z[0]]) || 0; });
    var shown = list.filter(function (g) { return LH.zone === 'all' || (lhS(g.zone) || 'green') === LH.zone; });
    var h = '<div class="hi-row"><span class="lab">Zone</span>' + lhBox('zone', 'all', 'All watched', LH.zone === 'all', lhInt(all || list.length)) + LH_ZONES.map(function (z) { return lhBox('zone', z[0], z[1], LH.zone === z[0], lhInt(Number(C[z[0]]) || 0)); }).join('') +
      lhInfo('How to read a card', 'The fall is the units lost a day over the last 7 days of readings. Days of cover is the stock divided by the fall. A stock of 0 is out of stock; a supplier that gives no count is shown as \u201cin stock, count not given\u201d.<br>' +
        'Green is read again every week, amber every day, red every 4 hours of the working day and critical at every run. A red or critical product sends Management one letter for each zone and each day. Where each zone starts is in \u201cRules of this page\u201d.') + '</div>';
    if (!list.length) { return h + '<div class="hi-card"><div class="hu-empty">Nothing is being watched yet.<span>A product is watched once it is shortlisted, sent to Hunt approvals or listed. Its stock is then read again: green every week, amber every day, red every 4 hours of the working day and critical at every run.</span></div></div>'; }
    if (!shown.length) { return h + '<div class="hi-card"><div class="hu-empty">No watched product is in this zone.<span>Click another zone above.</span></div></div>'; }
    return h + '<div class="lh-cards">' + shown.map(lhGuardCard).join('') + '</div>';
  }

  /* ---------- painting ---------- */
  function lhTabsPaint() {
    var el = $('lhTabs'), d = LH.data || {}, C = d.guard_counts || null; if (!el) { return; }
    var alarm = C ? (Number(C.critical) || 0) + (Number(C.red) || 0) : 0;
    el.innerHTML = LH_TABS.map(function (t) { return '<button type="button" class="hi-box' + (LH.tab === t[0] ? ' on' : '') + '" data-lh="tab" data-v="' + t[0] + '">' + t[1] + (t[0] === 'guard' && alarm ? ' <b style="color:var(--bad)">' + alarm + '</b>' : '') + '</button>'; }).join('');
  }
  function lhShowDetail() { var el = $('lhDetail'), row = el && el.closest('tr') && el.closest('tr').previousElementSibling; if (el && el.firstChild) { try { (row || el).scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} } }
  function lhDetailPaint(kept) {
    var el = $('lhDetail'); if (!el) { return; }
    var r = LH.open ? lhRow(LH.open) : null;
    if (!r) { el.innerHTML = ''; return; }
    /* the brief already drawn for this product is lifted out and put back, so its open boxes and charts stay as they are */
    var old = kept || $('lhBrHost'), keep = old && old.getAttribute('data-id') === String(r.id) && old.firstChild ? old : null;
    if (keep && keep.parentNode) { keep.parentNode.removeChild(keep); }
    el.innerHTML = lhDetailHtml(r);
    var host = $('lhBrHost');
    if (host && keep) { host.parentNode.replaceChild(keep, host); } else if (host) { host.setAttribute('data-id', String(r.id)); }
    lhBriefDraw(String(r.id));
  }
  function lhSpin() { return '<div class="spinner" style="margin:30px auto"></div>'; }
  function lhPaint() {
    var body = $('lhBody'), top = $('lhTop'), d = LH.data; if (!body) { return; }
    lhTabsPaint();
    if (top) {
      var openTop = {}; top.querySelectorAll('details').forEach(function (x, i) { if (x.open) { openTop[i] = 1; } });
      top.innerHTML = lhTopHtml(d || {}, !d);
      top.querySelectorAll('details').forEach(function (x, i) { if (openTop[i]) { x.open = true; } });
    }
    body.style.opacity = '';
    /* the pane is drawn only from an answer read for this tab */
    if (!d || LH.dataTab !== LH.tab) { body.innerHTML = LH.loading ? lhSpin() : ''; return; }
    var a = document.activeElement, focusId = a && (a.id === 'lhQ' || a.id === 'lhSQ') ? a.id : '', caret = focusId ? a.selectionStart : 0;
    lhFormRead();
    if (LH.open && !lhRow(LH.open)) { LH.open = ''; LH.confirm = ''; }
    var kept = LH.tab === 'products' && LH.open ? $('lhBrHost') : null;
    if (kept && kept.parentNode) { kept.parentNode.removeChild(kept); }
    var openBody = {}; body.querySelectorAll('details.hi-i').forEach(function (x, i) { if (x.open) { openBody[i] = 1; } });
    body.innerHTML = LH.tab === 'products' ? lhProductsHtml(d) : LH.tab === 'suppliers' ? lhSuppliersHtml(d) : LH.tab === 'mail' ? lhMailHtml(d) : lhGuardHtml(d);
    body.querySelectorAll('details.hi-i').forEach(function (x, i) { if (openBody[i]) { x.open = true; } });
    LH.painted = LH.tab;
    if (LH.tab === 'products') { lhDetailPaint(kept); }
    lhBindInputs();
    if (focusId && $(focusId)) { var f = $(focusId); f.focus(); try { f.setSelectionRange(caret, caret); } catch (e) {} }
    lhPin();
  }
  function lhBindInputs() {
    var q = $('lhQ'), sq = $('lhSQ');
    if (q) { q.oninput = function () { var v = lhS(q.value).slice(0, 44); clearTimeout(LH.qT); LH.qT = setTimeout(function () { if (v === LH.q) { return; } LH.q = v; LH.page = 0; LH.open = ''; LH.confirm = ''; lhLoad(false); }, 450); }; }
    if (sq) { sq.oninput = function () { LH.sQ = lhS(sq.value); clearTimeout(LH.qT); LH.qT = setTimeout(lhPaint, 200); }; }
  }
  function lhOpen(id) {
    id = String(id);
    clearTimeout(LH.brT);
    if (LH.open === id) { LH.open = ''; LH.confirm = ''; lhPaint(); return; }
    LH.open = id; if (LH.confirm !== id) { LH.confirm = ''; } LH.sendErr = '';
    lhPaint();
    var b = LH.br[id];
    if (!b || (!b.ans && !b.loading) || (b.ans && b.ans.brief && lhBriefWaiting(b.ans.brief)) || (b.ans && !b.ans.brief)) { lhBriefLoad(id); }
  }

  /* ---------- reading the page from the Engine ---------- */
  function lhSig(d) { try { return JSON.stringify(Object.assign({}, d, { at: '' })); } catch (e) { return String(Date.now()); } }
  function lhLoad(quiet) {
    var seq = ++LH.seq, tab = LH.tab, p = { tab: tab, block: LH.block, filter: LH.filter, supplier: LH.supplier, q: LH.q, page: LH.page };
    LH.loading = true;
    if (!quiet) { var body = $('lhBody'); if (body) { if (LH.dataTab === tab && LH.painted === tab && LH.data) { body.style.opacity = '.55'; } else { body.innerHTML = lhSpin(); } } lhTabsPaint(); }
    return api('lhDesk', p).then(function (d) {
      if (seq !== LH.seq) { return; }
      LH.loading = false; LH.err = '';
      d = d || {};
      /* a hunt that went out but could not be marked here yet: shown as sent, and marked again now */
      Object.keys(LH.sentWait).forEach(function (id) {
        (d.rows || []).forEach(function (r) { if (String(r.id) === id && r.state !== 'sent' && r.state !== 'listed') { r.state = 'sent'; r.hunt_id = LH.sentWait[id]; lhMarkSent(id, LH.sentWait[id]); } });
      });
      /* a product whose photo was just confirmed has left the list it was opened from: it is followed to the main list */
      var fid = LH.follow; LH.follow = '';
      if (fid && tab === 'products' && LH.filter !== 'show' && !(d.rows || []).some(function (r) { return String(r.id) === fid; })) {
        LH.filter = 'show'; LH.page = 0; LH.open = fid; lhLoad(false); return;
      }
      var sig = lhSig(d), body = $('lhBody');
      if (quiet && sig === LH.sig && LH.dataTab === tab && LH.painted === tab && body && body.firstChild) { body.style.opacity = ''; return; }   /* the same answer is not painted twice */
      LH.data = d; LH.sig = sig; LH.dataTab = tab;
      lhPaint();
    }, function (e) {
      if (seq !== LH.seq) { return; }
      LH.loading = false; LH.follow = '';
      if (quiet && LH.data && LH.dataTab === tab) { return; }   /* a quiet reading that fails leaves the page as it stands */
      LH.err = lhS(e && e.message) || 'no answer';
      lhPaint();
    });
  }

  /* ---------- clicks: one listener on the page's own root ---------- */
  function lhClick(e) {
    var t = e.target, el = t && t.closest ? t.closest('[data-lh]') : null; if (!el) { return; }
    var act = el.getAttribute('data-lh'), v = el.getAttribute('data-v'), id = el.getAttribute('data-id');
    if (el.disabled) { return; }
    if (act === 'open') { if (t.closest('a,button,input,textarea,summary')) { return; } lhOpen(id); if (LH.open) { lhShowDetail(); } return; }
    if (act === 'tab') { if (LH.tab === v) { return; } clearTimeout(LH.brT); LH.tab = v; LH.open = ''; LH.confirm = ''; LH.edit = ''; LH.form = null; LH.formErr = ''; lhLoad(false); return; }
    if (act === 'block') { LH.block = Number(v) || 0; LH.page = 0; LH.open = ''; LH.confirm = ''; lhLoad(false); return; }
    if (act === 'filter') { LH.filter = v; LH.page = 0; LH.open = ''; LH.confirm = ''; lhLoad(false); return; }
    if (act === 'page') { LH.page = Math.max(0, Number(v) || 0); LH.open = ''; LH.confirm = ''; lhLoad(false); try { $('mainView').scrollTop = 0; } catch (e2) {} return; }
    if (act === 'clearsup') { LH.supplier = ''; LH.supName = ''; LH.page = 0; lhLoad(false); return; }
    if (act === 'refresh') { lhLoad(false); return; }
    if (act === 'close') { clearTimeout(LH.brT); LH.open = ''; LH.confirm = ''; lhPaint(); return; }
    if (act === 'approve') { lhApprove(id); return; }
    if (act === 'why') { if (LH.open !== String(id)) { lhOpen(id); } lhShowDetail(); return; }
    if (act === 'yes') { lhSend(id); return; }
    if (act === 'no') { LH.confirm = ''; LH.sendErr = ''; lhDetailPaint(); return; }
    if (act === 'short' || act === 'skip' || act === 'undo' || act === 'same' || act === 'diff' || act === 'back') { lhDecide(id, act); return; }
    if (act === 'retry') { lhBriefLoad(id); return; }
    if (act === 'sup') { var s = lhSup(id); LH.supplier = String(id); LH.supName = s ? lhS(s.name) : ''; LH.tab = 'products'; LH.filter = 'show'; LH.block = 0; LH.q = ''; LH.page = 0; LH.edit = ''; LH.form = null; lhLoad(false); return; }
    if (act === 'opensup') { clearTimeout(LH.brT); LH.tab = 'suppliers'; LH.sQ = lhS(v); LH.sState = 'all'; LH.sNow = 'all'; LH.open = ''; LH.confirm = ''; lhLoad(false); return; }
    if (act === 'sstate') { LH.sState = v; lhPaint(); return; }
    if (act === 'snow') { LH.sNow = v; lhPaint(); return; }
    if (act === 'smore') { LH.sMore++; lhPaint(); return; }
    if (act === 'zone') { LH.zone = v; lhPaint(); return; }
    if (act === 'edit') {
      if (!lhMgmt()) { return; }
      if (LH.edit === String(id)) { LH.edit = ''; LH.form = null; LH.form0 = null; } else { var sp = lhSup(id); if (!sp) { return; } LH.edit = String(id); LH.form = lhFormFrom(sp); LH.form0 = lhFormFrom(sp); }
      LH.formErr = ''; lhPaint(); return;
    }
    if (act === 'eset') { if (!LH.form) { return; } lhFormRead(); LH.form[el.getAttribute('data-k')] = v; LH.formErr = ''; lhPaint(); return; }
    if (act === 'esave') { lhSupplierSave(id); return; }
    if (act === 'ecancel') { LH.edit = ''; LH.form = null; LH.form0 = null; LH.formErr = ''; lhPaint(); return; }
  }

  VIEWS.localHunt = {
    label: 'Local Hunting',
    icon: '<path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    roles: LH_ROLES,
    order: 14.6,
    render: function () {
      return '<div id="lhRoot"><div class="hgroup enter d1" style="flex-wrap:wrap"><h1>Local <span class="goldtext">Hunting</span></h1>' +
          '<span class="sub">UK suppliers \u00b7 UK stock \u00b7 found, proven on eBay and costed by the company calculator</span>' +
          '<button type="button" class="minibtn" data-lh="refresh" style="margin-left:auto">Refresh</button></div>' +
        '<div id="lhTop"></div>' +
        '<div class="hi-row" id="lhTabs" style="margin-bottom:12px"></div>' +
        '<div id="lhBody"><div class="spinner" style="margin:30px auto"></div></div></div>';
    },
    init: function () {
      var root = $('lhRoot'); if (!root) { return; }
      root.onclick = lhClick;
      /* a small box a person opened (the parts of the score) stays open from one product to the next */
      root.addEventListener('toggle', function (e) { var t = e.target, k = t && t.getAttribute ? t.getAttribute('data-lhk') : ''; if (k) { LH.keep[k] = !!t.open; } }, true);
      LH.painted = ''; LH.dataTab = ''; LH.data = null; LH.sig = ''; LH.err = ''; LH.open = ''; LH.confirm = ''; LH.sending = ''; LH.follow = ''; LH.edit = ''; LH.form = null; LH.busy = {}; LH.said = {}; LH.marking = {};
      lhTabsPaint();
      lhLoad(false);
      /* the collector files new products every hour: a quiet reading every five minutes, never under a person's hands */
      if (LH.timer) { clearInterval(LH.timer); }
      LH.timer = setInterval(function () {
        if (!$('lhBody')) { clearInterval(LH.timer); LH.timer = null; return; }
        var a = document.activeElement;
        if (document.hidden || LH.loading || LH.open || LH.edit || LH.confirm || LH.sending || (a && /^(INPUT|TEXTAREA)$/.test(a.tagName))) { return; }
        lhLoad(true);
      }, 300000);
    }
  };
})();

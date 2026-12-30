/* M98M Portal — Marketing strategy (the page marketing is RUN from).
 * 27 Dec 2026 (owner: "build me a page in the portal on which I can run marketing: the whole list of live listings,
 * which strategy each one should play in, what the budget is, the price revision with it. All month every listing
 * plays in some marketing mechanism, none left outside. I select a segment, authorise, and it goes to eBay by
 * itself. Keep in front what each listing is ALREADY playing in. And under each listing the Product Hunt research
 * of its best competitor, on one click").
 * The page draws what the Engine sends and works no figure of its own. One account at a time is on the table (the
 * plan is worked from what eBay itself says is running on that account, read live); every account stands in the
 * row of click boxes above it with its own counts. A play is first shown as the exact list of steps that would go
 * to eBay, then proved on ONE listing, and only then may be authorised for every listing it has work for. Nothing
 * on this page moves an advert: the PPC rules own the adverts.
 * Engine: mkBoard · mkApply · mkRun · mkHold · mkMarket (through MKT_BOX, view-aa-marketBox.js). */
(function () {
  'use strict';

  var MK_ROLES = ['Management', 'Ops Head'];
  var MK = { accounts: null, acct: '', boards: {}, seg: 'all', flt: '', q: '', sel: {}, open: {}, shown: 40, stage: null, run: null, runT: null, runs: null, qT: null, err: '', seq: 0 };
  var MK_SEGS = [['all', 'All listings'], ['fix', 'Fix first'], ['price', 'Price first'], ['protect', 'Protect and grow'], ['sale', 'Sale event'], ['multibuy', 'Multi-buy'], ['coupon', 'Coupon and mix-and-match'], ['thin', 'Adverts and offers only']];
  var MK_SEG_SAY = {
    fix: 'Out of stock, no supplier cost on record, or losing money at full price. Nothing new is switched on until the task on the row is done.',
    price: 'The price itself is the first move: a rise that was followed by a fall in sales is undone, or a price too low for its costs is lifted.',
    protect: 'The top sellers. No sale event is put on them; a ladder, the private coupon and the buy-any-2 discount grow the order size.',
    sale: 'Room in the price and buyers already looking: these take the places in the sale event, the best placed first.',
    multibuy: 'A second unit adds profit, so the ladder is the main mechanism here.',
    coupon: 'A light discount only: the private coupon for past buyers and the buy-any-2 discount.',
    thin: 'Too little is left on an order for any discount. They stay on their adverts, and on watcher offers where those still pay.' };
  var MK_PLAYS = [
    ['price', 'Price revision', 'Sets the new price on eBay, listing by listing. eBay\u2019s own price is read first and the change is refused if it is not the price this plan was worked from.'],
    ['sale', 'Sale event', 'Takes listings out of sales that do nothing and starts one real sale event on the best-placed listings.'],
    ['multibuy', 'Multi-buy ladder', 'Adds, changes or removes the quantity discount. Costs nothing unless a buyer takes two or more.'],
    ['coupon', 'Private coupon for past buyers', 'One coupon an account, e-mailed by eBay to the shop\u2019s past buyers. Only they can use it, once.'],
    ['bundle', 'Buy any 2 in the shop', 'An order discount across the shop: it pays only when a buyer adds a second item.'],
    ['offer', 'Offers to watchers', 'Sets, listing by listing, the percent the ten-minute offer job sends to watchers, or none.']];
  var MK_MECH = { ads: 'Advert', price: 'Price', sale: 'Sale', multibuy: 'Multi-buy', coupon: 'Coupon', bundle: 'Buy any 2', offer: 'Watcher offers' };
  var MK_ACT = { keep: 'Keep', add: 'Add', change: 'Change', stop: 'Stop', auto: 'By itself' };

  VIEW_CSS.push(
    '.mk-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
    '.mk-box{padding:7px 13px;border-radius:10px;border:1px solid var(--gold-line);font-weight:800;font-size:12px;cursor:pointer;color:var(--text-2);background:transparent;user-select:none;line-height:1.35;text-align:left}' +
    '.mk-box:hover{color:var(--text)}.mk-box.on{color:var(--gold-a);border-color:var(--gold-a);background:rgba(212,175,55,.12)}' +
    '.mk-box small{display:block;font-weight:600;font-size:10.5px;color:var(--text-3)}.mk-box.on small{color:var(--text-2)}' +
    '.mk-box b{font-weight:800;color:var(--text)}' +
    '.mk-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:14px 0}' +
    '.mk-tile{border:1px solid var(--gold-line);border-radius:12px;padding:10px 12px;background:var(--panel);min-width:0;cursor:pointer;text-align:left;font:inherit;color:inherit;display:block;width:100%}' +
    '.mk-tile:hover{border-color:var(--gold-a)}.mk-tile.on{border-color:var(--gold-a);background:rgba(212,175,55,.12)}' +
    '.mk-playhead{display:block;width:100%;text-align:left;background:transparent;border:0;padding:0;font:inherit;color:inherit;cursor:pointer}.mk-playhead:hover .t{color:var(--gold-a)}' +
    '.mk-playhead .t{display:block;margin:0 0 7px;font-size:13.5px;font-weight:800;color:var(--text)}.mk-play.on{border-color:var(--gold-a);background:rgba(212,175,55,.08)}' +
    '.mk-focus{border:1px solid var(--gold-a);border-radius:12px;padding:10px 12px;margin:0 0 10px;background:rgba(212,175,55,.06)}' +
    '.mk-focus h6{margin:0 0 4px;font-size:13px;font-weight:800;color:var(--text);display:flex;gap:10px;align-items:center;flex-wrap:wrap}.mk-focus h6 span{font-weight:700;color:var(--text-2);font-size:12px}' +
    '.mk-focus .x{font-size:11.5px;color:var(--text-2);font-weight:600;line-height:1.5}.mk-focus .mk-chips{margin-top:6px}' +
    '.mk-todo{font-size:11.5px;color:var(--text-2);font-weight:600;line-height:1.45;margin-top:5px;border-left:2px solid var(--gold-a);padding-left:8px}' +
    '.mk-tile .n{font-size:22px;font-weight:800;color:var(--text);line-height:1.1}.mk-tile .l{font-size:11px;color:var(--text-3);font-weight:700;margin-top:3px;line-height:1.35}' +
    '.mk-h{margin:18px 0 8px;font-size:11.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--gold-a);display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}' +
    '.mk-h span{letter-spacing:0;text-transform:none;font-weight:600;color:var(--text-3);font-size:11.5px}' +
    '.mk-plays{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px}' +
    '.mk-play{border:1px solid var(--gold-line);border-radius:12px;padding:12px;background:var(--panel);display:flex;flex-direction:column;gap:7px;min-width:0}' +
    '.mk-play h5{margin:0;font-size:13.5px;font-weight:800;color:var(--text)}' +
    '.mk-play .c{font-size:12px;color:var(--text-2);font-weight:700;line-height:1.5}.mk-play .c b{color:var(--text)}' +
    '.mk-play .s{font-size:11px;color:var(--text-3);font-weight:600;line-height:1.45}' +
    '.mk-play .b{display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;padding-top:4px}' +
    '.mk-btn{padding:6px 11px;border-radius:8px;border:1px solid rgba(127,127,127,.4);background:transparent;color:var(--text-2);font-weight:800;font-size:11.5px;cursor:pointer;line-height:1.3}' +
    '.mk-btn:hover{color:var(--text);border-color:var(--gold-a)}.mk-btn[disabled]{opacity:.45;cursor:not-allowed}' +
    '.mk-btn.go{border-color:var(--gold-a);color:var(--gold-ink);background:linear-gradient(180deg,var(--gold-a),var(--gold-b))}' +
    '.mk-i{font-size:11.5px;color:var(--text-2);line-height:1.55}.mk-i summary{cursor:pointer;font-weight:700;color:var(--text-2);list-style:none}.mk-i summary::-webkit-details-marker{display:none}' +
    '.mk-i>div{margin-top:6px;border:1px solid rgba(127,127,127,.25);border-radius:10px;padding:10px 12px}.mk-i ul{margin:4px 0 0;padding-left:18px}.mk-i li{margin:3px 0}' +
    '.mk-warn{border:1px solid var(--warn);background:var(--warn-soft);color:var(--text);border-radius:10px;padding:9px 12px;font-size:12px;font-weight:700;margin:10px 0;line-height:1.5}' +
    '.mk-stage{border:1px solid var(--gold-a);border-radius:14px;padding:14px;margin:12px 0;background:var(--panel)}' +
    '.mk-stage h5{margin:0 0 4px;font-size:14px;font-weight:800;color:var(--text)}.mk-stage .sub{font-size:11.5px;color:var(--text-2);font-weight:600;line-height:1.5;margin-bottom:8px}' +
    '.mk-step{display:flex;gap:9px;align-items:flex-start;padding:6px 0;border-top:1px solid rgba(127,127,127,.16);font-size:12px;color:var(--text);line-height:1.45}' +
    '.mk-step .i{flex:0 0 74px;font-weight:800;font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;padding-top:2px;color:var(--text-3)}' +
    '.mk-step.ok .i{color:var(--ok)}.mk-step.failed .i,.mk-step.skipped .i{color:var(--bad)}.mk-step.sending .i{color:var(--gold-a)}' +
    '.mk-step .t{min-width:0;flex:1 1 auto}.mk-step .t small{display:block;color:var(--text-2);font-weight:600;overflow-wrap:anywhere}.mk-step.failed .t small{color:var(--bad)}' +
    '.mk-tbl{width:100%;min-width:0 !important;border-collapse:collapse;table-layout:fixed}' +
    '.mk-tbl th{font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);font-weight:800;text-align:left;padding:7px 8px;border-bottom:1px solid var(--gold-line);white-space:normal;line-height:1.3;vertical-align:bottom}' +
    '.mk-tbl td{padding:9px 8px;border-bottom:1px solid rgba(127,127,127,.16);vertical-align:top;font-size:12px;color:var(--text);overflow-wrap:anywhere;min-width:0}' +
    '.mk-tbl tr.mk-sub>td{background:rgba(127,127,127,.05);border-bottom:1px solid rgba(127,127,127,.16)}' +
    '.mk-it{display:flex;gap:9px;min-width:0}.mk-it img{flex:0 0 46px;width:46px;height:46px;border-radius:8px;object-fit:cover;border:1px solid rgba(127,127,127,.25);background:rgba(127,127,127,.08)}' +
    '.mk-it a{color:var(--text);font-weight:700;text-decoration:none}.mk-it a:hover{text-decoration:underline}' +
    '.mk-it .m{font-size:10.5px;color:var(--text-3);font-weight:600;margin-top:2px}' +
    '.mk-chips{display:flex;flex-wrap:wrap;gap:4px}' +
    '.mk-chip{font-size:10.5px;font-weight:700;border:1px solid rgba(127,127,127,.3);border-radius:7px;padding:2px 7px;color:var(--text-2);line-height:1.4;white-space:normal;overflow-wrap:anywhere;max-width:100%}' +
    '.mk-chip b{font-weight:800;text-transform:uppercase;font-size:9.5px;letter-spacing:.05em;margin-right:4px}' +
    '.mk-chip.add{border-color:var(--ok);color:var(--text)}.mk-chip.add b{color:var(--ok)}' +
    '.mk-chip.change{border-color:var(--gold-a);color:var(--text)}.mk-chip.change b{color:var(--gold-a)}' +
    '.mk-chip.stop{border-color:var(--bad);color:var(--text)}.mk-chip.stop b{color:var(--bad)}' +
    '.mk-chip.keep b,.mk-chip.auto b{color:var(--text-3)}' +
    '.mk-chip.seg{border-color:var(--gold-line);color:var(--gold-a)}.mk-chip.task{border-color:var(--warn);color:var(--warn)}' +
    '.mk-nums{font-size:11.5px;color:var(--text-2);line-height:1.6;font-weight:600}.mk-nums b{color:var(--text)}' +
    '.mk-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px;align-items:center}' +
    '.mk-why{width:100%;min-width:0 !important;border-collapse:collapse;table-layout:fixed}.mk-why td{border:0;border-top:1px solid rgba(127,127,127,.14);padding:6px 6px;font-size:11.5px;vertical-align:top}' +
    '.mk-why tr:first-child td{border-top:0}.mk-why .k{font-weight:800;color:var(--text-2);width:13%}.mk-why .a{width:9%}.mk-why .x{width:30%;color:var(--text-2)}.mk-why .y{color:var(--text-2);line-height:1.5}' +
    '.mk-task{margin:6px 0 0;padding:7px 10px;border:1px solid var(--warn);border-radius:9px;font-size:11.5px;color:var(--text);line-height:1.5}' +
    '.mk-find{padding:6px 10px;border-radius:8px;border:1px solid rgba(127,127,127,.35);background:transparent;color:var(--text);font-size:12px;min-width:180px}' +
    '.mk-muted{font-size:11.5px;color:var(--text-3);font-weight:600;line-height:1.5}' +
    '@media (max-width:1100px){.mk-tbl thead{display:none}.mk-tbl,.mk-tbl tbody,.mk-tbl tr,.mk-tbl td{display:block;width:auto}.mk-tbl td{border-bottom:0;padding:4px 6px}.mk-tbl tr{border-bottom:1px solid rgba(127,127,127,.2);padding:8px 0}}'
  );

  function mkA(v) { return esc(v == null ? '' : v); }
  function mkMoney(v) { var n = Number(v); if (!isFinite(n)) { return '\u2014'; } return (n < 0 ? '\u2212' : '') + '\u00a3' + Math.abs(n).toFixed(2); }
  function mkWhen(iso) {
    var t = Date.parse(iso || ''); if (!t) { return ''; }
    try { return new Date(t).toLocaleString('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return String(iso).slice(0, 16).replace('T', ' '); }
  }
  function mkB() { var b = MK.boards[MK.acct]; return b && b.data ? b.data : null; }
  function mkMech(r, k) { var m = r.mech || [], i; for (i = 0; i < m.length; i++) { if (m[i].k === k) { return m[i]; } } return null; }
  function mkHasWork(r, k) { var m = mkMech(r, k); return !!(m && !r.hold && (m.act === 'add' || m.act === 'change' || m.act === 'stop')); }
  function mkChanges(r) { var n = 0; (r.mech || []).forEach(function (m) { if (m.act === 'add' || m.act === 'change' || m.act === 'stop') { n++; } }); return r.hold ? 0 : n; }
  function mkSelIds() { var B = mkB(), out = []; if (!B) { return out; } B.rows.forEach(function (r) { if (MK.sel[r.id]) { out.push(r.id); } }); return out; }

  /* ---------- reading ---------- */
  function mkLoad(acct, again, quiet) {
    var b = MK.boards[acct] || (MK.boards[acct] = { data: null, err: '', loading: false, seq: 0 }), seq = ++b.seq;
    b.loading = true; if (!quiet) { b.err = ''; }
    mkPaintFleet(); if (acct === MK.acct && !b.data) { mkPaintBody(); }
    return api('mkBoard', again ? { account: acct, again: 1 } : { account: acct }).then(function (d) {
      if (seq !== b.seq) { return; }
      b.loading = false; b.err = ''; b.data = d || null;
    }, function (e) {
      if (seq !== b.seq) { return; }
      b.loading = false; b.err = String((e && e.message) || 'no answer');
    }).then(function () {
      if (!$('mkRoot')) { return; }
      mkPaintFleet();
      if (acct === MK.acct) { mkPaintBody(); }
    });
  }
  function mkStart() {
    var seq = ++MK.seq;
    MK.err = '';
    api('mkBoard', {}).then(function (d) {
      if (seq !== MK.seq || !$('mkRoot')) { return; }
      MK.accounts = (d && d.accounts) || [];
      var saved = ''; try { saved = localStorage.getItem('mk_acct') || ''; } catch (e) { saved = ''; }
      if (MK.accounts.indexOf(MK.acct) < 0) { MK.acct = MK.accounts.indexOf(saved) >= 0 ? saved : (MK.accounts[0] || ''); }
      mkPaintFleet(); mkPaintBody();
      /* the open account first, then the others one after another, so every account's counts stand in its click box */
      var rest = MK.accounts.filter(function (a) { return a !== MK.acct; }), chain = MK.acct ? mkLoad(MK.acct, false) : Promise.resolve();
      rest.forEach(function (a) { chain = chain.then(function () { if (seq === MK.seq && $('mkRoot')) { return mkLoad(a, false, true); } }); });
      mkRunsLoad();
    }, function (e) {
      if (seq !== MK.seq) { return; }
      MK.err = String((e && e.message) || 'no answer'); mkPaintBody();
    });
  }
  function mkRunsLoad() {
    if (!MK.acct) { return; }
    var acct = MK.acct;
    api('mkRun', { account: acct }).then(function (d) { if (acct === MK.acct) { MK.runs = (d && d.runs) || []; mkPaintLog(); } }, function () { /* the log is not the page */ });
  }

  /* ---------- the row of accounts ---------- */
  function mkPaintFleet() {
    var host = $('mkFleet'); if (!host) { return; }
    if (!MK.accounts) { host.innerHTML = ''; return; }
    host.innerHTML = MK.accounts.map(function (a) {
      var b = MK.boards[a] || {}, d = b.data, sub;
      if (d) { var ch = 0; d.rows.forEach(function (r) { ch += mkChanges(r); }); sub = d.rows.length + ' listings \u00b7 ' + ch + ' change' + (ch === 1 ? '' : 's') + ' waiting' + (d.blocked ? ' \u00b7 eBay not read' : ''); }
      else if (b.err) { sub = 'could not be read'; }
      else { sub = b.loading ? 'reading\u2026' : 'waiting its turn'; }
      return '<button type="button" class="mk-box' + (a === MK.acct ? ' on' : '') + '" data-mk="acct" data-v="' + mkA(a) + '">' + mkA(a) + '<small>' + mkA(sub) + '</small></button>';
    }).join('');
  }

  /* ---------- the body of the open account ---------- */
  function mkRowsShown(B) {
    var q = MK.q.toLowerCase().trim();
    return B.rows.filter(function (r) {
      if (MK.seg !== 'all' && r.seg !== MK.seg) { return false; }
      if (MK.flt === 'change' && !mkChanges(r)) { return false; }
      if (MK.flt === 'task' && !(r.tasks || []).length) { return false; }
      if (MK.flt === 'hold' && !r.hold) { return false; }
      if (MK.flt === 'none' && mkInDiscount(r)) { return false; }
      if (MK.flt === 'tick' && !MK.sel[r.id]) { return false; }
      if (MK.flt === 'in' && !mkInDiscount(r)) { return false; }
      if (MK.flt === 'after' && !mkAfterDiscount(r)) { return false; }
      if (MK.flt === 'afternone' && mkAfterDiscount(r)) { return false; }
      if (MK.flt.indexOf('play:') === 0 && !mkHasWork(r, MK.flt.slice(5))) { return false; }
      if (MK.flt.indexOf('line:') === 0 && !(r.todo && r.todo[MK.flt.slice(5)])) { return false; }
      if (q && String(r.t || '').toLowerCase().indexOf(q) < 0 && String(r.id).indexOf(q) < 0) { return false; }
      return true;
    }).sort(function (a, b) { return (b.u30 - a.u30) || ((b.v30 || 0) - (a.v30 || 0)) || (a.id < b.id ? -1 : 1); });
  }
  function mkInDiscount(r) { var c = r.cur || {}; return !!(c.sale || c.mb || c.od || c.coupon || Number(c.offer) > 0); }
  function mkAfterDiscount(r) { return (r.mech || []).some(function (m) { return m.k !== 'ads' && m.k !== 'price' && m.act !== 'stop' && (m.k !== 'offer' || !/^No offers/.test(m.to || m.now || '')); }); }

  function mkPaintBody() {
    var host = $('mkBody'); if (!host) { return; }
    if (MK.err) { host.innerHTML = '<div class="mk-warn">The page could not be opened: ' + mkA(MK.err) + '. <button type="button" class="mk-btn" data-mk="restart">Try again</button></div>'; return; }
    if (!MK.accounts) { host.innerHTML = '<div class="spinner" style="margin:30px auto"></div>'; return; }
    if (!MK.accounts.length) { host.innerHTML = '<div class="mk-warn">No eBay account is connected to the Engine.</div>'; return; }
    var b = MK.boards[MK.acct] || {}, B = b.data;
    if (!B) {
      host.innerHTML = b.err ? '<div class="mk-warn">' + mkA(MK.acct) + ' could not be read: ' + mkA(b.err) + '. <button type="button" class="mk-btn" data-mk="again">Try again</button></div>'
        : '<div class="mk-muted" style="margin:24px 0"><span class="spinner" style="width:16px;height:16px;display:inline-block;vertical-align:middle;margin-right:8px"></span>Reading ' + mkA(MK.acct) + ': its live listings, its sales and adverts of the last 30 days, and every sale, ladder, coupon and discount eBay says is running on it.</div>';
      return;
    }
    host.innerHTML =
      (B.blocked ? '<div class="mk-warn">' + mkA(B.blocked) + '</div>' : '') +
      (b.err ? '<div class="mk-warn">The last reading did not arrive (' + mkA(b.err) + '). This is the reading before it.</div>' : '') +
      '<div class="mk-tiles" id="mkTiles"></div>' +
      '<div class="mk-h">Plays <span>each one is shown step by step first, proved on one listing, then authorised for all</span></div>' +
      '<div class="mk-plays" id="mkPlays"></div><div id="mkStage"></div>' +
      '<div class="mk-h">The plan\u2019s other work lines <span>click a line: its listings, and what each one needs. Tasks for a person: nothing here is sent to eBay</span></div>' +
      '<div class="mk-row" id="mkLines"></div><div class="mk-tiles" id="mkReview" style="margin-bottom:0"></div>' +
      '<div class="mk-h">The account on one page <span>graphs 1 and 16 of the decision graphs: where the profit comes from, and what to do with each listing</span></div><div id="mkShop"></div>' +
      '<div class="mk-h">Listings <span id="mkCount"></span></div>' +
      '<div class="mk-row" id="mkSegs" style="margin-bottom:8px"></div>' +
      '<div class="mk-row" id="mkFlts" style="margin-bottom:6px"></div>' +
      '<div class="mk-muted" id="mkSegSay" style="margin-bottom:8px"></div>' +
      '<div id="mkFocus"></div><div id="mkTable"></div>' +
      '<details class="mk-i" style="margin-top:16px" data-mkk="promos"' + (MK.open['#promos'] ? ' open' : '') + '><summary title="click to read">\u24d8 What eBay says is running on ' + mkA(MK.acct) + ' (' + (B.promos || []).length + ')</summary><div id="mkPromos"></div></details>' +
      '<details class="mk-i" style="margin-top:8px" data-mkk="log"' + (MK.open['#log'] ? ' open' : '') + '><summary title="click to read">\u24d8 Plays sent from this page</summary><div id="mkLog"></div></details>' +
      '<details class="mk-i" style="margin-top:8px" data-mkk="month"' + (MK.open['#month'] ? ' open' : '') + '><summary title="click to read">\u24d8 The month on this account</summary><div>' + mkMonthHtml(B) + '</div></details>' +
      '<details class="mk-i" style="margin-top:8px" data-mkk="rules"' + (MK.open['#rules'] ? ' open' : '') + '><summary title="click to read">\u24d8 Rules of this page</summary><div>' + mkRulesHtml(B) + '</div></details>';
    mkPaintTiles(); mkPaintPlays(); mkPaintLines(); mkPaintShop(); mkPaintStage(); mkPaintSegs(); mkPaintFocus(); mkPaintTable(); mkPaintPromos(); mkPaintLog();
  }
  function mkPaintTiles() {
    var host = $('mkTiles'), B = mkB(); if (!host || !B) { return; }
    var n = B.rows.length, now = 0, after = 0, ch = 0, tasks = 0, held = 0;
    B.rows.forEach(function (r) { if (mkInDiscount(r)) { now++; } if (mkAfterDiscount(r)) { after++; } ch += mkChanges(r); if ((r.tasks || []).length) { tasks++; } if (r.hold) { held++; } });
    var tile = function (v, l, f) { return '<button type="button" class="mk-tile' + (MK.flt === f ? ' on' : '') + '" data-mk="focus" data-v="' + f + '" title="click: these listings"><div class="n">' + v + '</div><div class="l">' + l + '</div></button>'; };
    host.innerHTML = tile(n, 'live listings on ' + mkA(MK.acct), 'all') +
      tile(now, 'in a sale, ladder, coupon, discount or watcher offer now', 'in') +
      tile(n - now, 'on an advert only, or on nothing, now', 'none') +
      tile(after, 'in one of those once the plan is played', 'after') +
      tile(n - after, 'on adverts only once the plan is played: out of stock, or no discount pays on them. Each has its task', 'afternone') +
      tile(ch, 'changes waiting for your authorisation', 'change') +
      tile(tasks, 'listings with a task for a person', 'task') +
      (held ? tile(held, 'held by you: left exactly as they are', 'hold') : '');
  }

  /* ---------- the plays ---------- */
  function mkPlayRows(B, k) {
    var ids = mkSelIds(), pick = ids.length ? MK.sel : null;
    return B.rows.filter(function (r) { return mkHasWork(r, k) && (!pick || pick[r.id]); });
  }
  function mkPaintPlays() {
    var host = $('mkPlays'), B = mkB(); if (!host || !B) { return; }
    var ticked = mkSelIds().length, proven = (B.cfg && B.cfg.proven) || {};
    host.innerHTML = MK_PLAYS.map(function (P) {
      var k = P[0], rows = mkPlayRows(B, k), a = 0, c = 0, s = 0, extra = '';
      rows.forEach(function (r) { var m = mkMech(r, k); if (m.act === 'add') { a++; } else if (m.act === 'change') { c++; } else { s++; } });
      if (k === 'sale') {
        var cost = 0, need = 0, nn = 0;
        rows.forEach(function (r) { var m = mkMech(r, k); if (m.n && m.act !== 'stop') { cost += Number(m.n.cost) || 0; if (m.n.need != null) { need += Number(m.n.need); nn++; } } });
        if (nn) { extra = 'At the pace of the last 30 days the event gives away about ' + mkMoney(cost) + ' of discount. Orders on these listings must rise about ' + Math.round(need / nn) + '% for the same profit.'; }
      } else if (k === 'coupon' && a) { extra = 'Budget \u00a3100 (eBay\u2019s lowest), at most \u00a35 off an order, one use a buyer, ' + ((B.cfg && B.cfg.coupon_days) || 30) + ' days. Playing it on the whole list e-mails the shop\u2019s past buyers.'; }
      else if (k === 'offer' && rows.length) { var none = 0, ten = 0; rows.forEach(function (r) { var m = mkMech(r, k), p = Number(m.n && m.n.pct) || 0; if (!p) { none++; } else if (p === 10) { ten++; } }); extra = none + ' get none, ' + ten + ' get 10%, the rest 5%. Nothing is sent to eBay by this play itself: the ten-minute job uses the new figures.'; }
      else if (k === 'price' && B.acct && B.acct.rev_blocked) { extra = 'Price revisions are switched off for this account.'; }
      var pv = proven[k] || '', needsTest = k !== 'offer' && !pv;
      var state = k === 'offer' ? '' : pv ? 'Proved on eBay: ' + mkA(pv) : 'Not proved on eBay yet: run it on one listing first.';
      return '<div class="mk-play' + (MK.flt === 'play:' + k ? ' on' : '') + '"><button type="button" class="mk-playhead" data-mk="focus" data-v="play:' + k + '" title="click: the listings of this play"><span class="t">' + mkA(P[1]) + '</span>' +
        '<span class="c" style="display:block">' + (rows.length ? '<b>' + rows.length + '</b> listing' + (rows.length === 1 ? '' : 's') + (ticked ? ' of the ' + ticked + ' ticked' : '') + ': ' + [a ? a + ' to add' : '', c ? c + ' to change' : '', s ? s + ' to stop' : ''].filter(Boolean).join(', ') : (ticked ? 'Nothing to do among the ' + ticked + ' ticked.' : 'Nothing to do: every listing already stands where its plan puts it.')) + '</span></button>' +
        '<div class="s">' + mkA(P[2]) + (extra ? ' ' + mkA(extra) : '') + '</div>' +
        (state ? '<div class="s">' + state + '</div>' : '') +
        '<div class="b">' +
          (k !== 'offer' ? '<button type="button" class="mk-btn" data-mk="test" data-v="' + k + '"' + (rows.length && !B.blocked ? '' : ' disabled') + '>Test on one listing</button>' : '') +
          '<button type="button" class="mk-btn' + (needsTest ? '' : ' go') + '" data-mk="play" data-v="' + k + '"' + (rows.length && !B.blocked ? '' : ' disabled') + '>' + (needsTest ? 'Show the steps for all ' + rows.length : 'Play on ' + rows.length + ' listing' + (rows.length === 1 ? '' : 's')) + '</button>' +
        '</div></div>';
    }).join('');
  }
  /* the listing a test runs on: the one ticked listing when exactly one is ticked, else the listing that sells the
     least among those the play has work for (the least at risk), an "add" before a change */
  function mkTestPick(B, k) {
    var ids = mkSelIds(), rows = B.rows.filter(function (r) { return mkHasWork(r, k); });
    if (ids.length === 1) { var one = rows.filter(function (r) { return r.id === ids[0]; })[0]; if (one) { return { row: one, own: true }; } }
    var size = {}; (B.promos || []).forEach(function (p) { size[p.id] = Number(p.n) || 0; });
    /* a ladder cannot be changed for one listing without taking the whole ladder down, so a test prefers a new ladder, then the smallest ladder */
    var rank = function (r) { var m = mkMech(r, k), big = (k === 'multibuy' && m.act !== 'add' && r.cur && r.cur.mb) ? (size[r.cur.mb.id] || 0) : 0; return (m.act === 'add' ? 0 : m.act === 'stop' ? 1 : 2) * 1e9 + big * 1e5 + (r.prot ? 50000 : 0) + (Number(r.u30) || 0); };
    rows.sort(function (x, y) { return rank(x) - rank(y); });
    return rows.length ? { row: rows[0], own: false } : null;
  }
  function mkPreview(k, test) {
    var B = mkB(); if (!B) { return; }
    var items, pick = null;
    if (test) { pick = mkTestPick(B, k); if (!pick) { toast('No listing has work for this play.'); return; } items = [pick.row.id]; }
    else { items = mkSelIds(); }
    MK.stage = { play: k, test: !!test, items: items, pick: pick, loading: true, dry: null, err: '', sending: false };
    mkPaintStage();
    var st = MK.stage, acct = MK.acct;
    api('mkApply', { account: acct, play: k, items: items, test: test ? 1 : 0, dry: 1 }).then(function (d) { st.loading = false; st.dry = d || {}; }, function (e) { st.loading = false; st.err = String((e && e.message) || 'no answer'); })
      .then(function () { if (MK.stage === st && acct === MK.acct) { mkPaintStage(); var el = $('mkStage'); if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} } } });
  }
  function mkSend() {
    var st = MK.stage, acct = MK.acct; if (!st || !st.dry || st.sending) { return; }
    st.sending = true; st.err = ''; mkPaintStage();
    api('mkApply', { account: acct, play: st.play, items: st.items, test: st.test ? 1 : 0, confirm: 'PLAY' }).then(function (d) {
      if (MK.stage !== st) { return; }
      MK.stage = null; MK.run = { id: d.run_id, acct: acct, play: st.play, test: st.test, data: null, err: '', skipped: d.skipped || [] };
      mkPaintStage(); mkRunPoll();
    }, function (e) { st.sending = false; st.err = String((e && e.message) || 'no answer'); if (MK.stage === st) { mkPaintStage(); } });
  }
  function mkRunPoll() {
    var R = MK.run; if (!R) { return; }
    clearTimeout(MK.runT);
    api('mkRun', { run_id: R.id }).then(function (d) { R.data = d || null; R.err = ''; }, function (e) { R.err = String((e && e.message) || 'no answer'); }).then(function () {
      if (MK.run !== R) { return; }
      mkPaintStage();
      var done = R.data && R.data.run && R.data.run.state !== 'running';
      if (!done) { if ($('mkRoot')) { MK.runT = setTimeout(mkRunPoll, 2500); } return; }
      /* the play is over: eBay is read again so the table shows what now stands */
      if (!R.reloaded) { R.reloaded = true; MK.sel = {}; mkLoad(R.acct, true, true); mkRunsLoad(); }
    });
  }
  function mkPlayName(k) { var i; for (i = 0; i < MK_PLAYS.length; i++) { if (MK_PLAYS[i][0] === k) { return MK_PLAYS[i][1]; } } return k; }
  function mkPaintStage() {
    var host = $('mkStage'); if (!host) { return; }
    var st = MK.stage, R = MK.run, h = '';
    if (st) {
      h = '<div class="mk-stage"><h5>' + mkA(mkPlayName(st.play)) + (st.test ? ' \u00b7 test on one listing' : '') + ' \u00b7 ' + mkA(MK.acct) + '</h5>';
      if (st.test && st.pick) { h += '<div class="sub">Test listing: <b>' + mkA(st.pick.row.t) + '</b> (' + mkA(st.pick.row.id) + '). ' + (st.pick.own ? 'The one you ticked.' : 'Chosen because it sells the least of the listings this play has work for, so the least is at risk. Tick one listing yourself to test on that one instead.') + '</div>'; }
      if (st.loading) { h += '<div class="mk-muted"><span class="spinner" style="width:15px;height:15px;display:inline-block;vertical-align:middle;margin-right:8px"></span>Working out the exact steps\u2026</div>'; }
      else if (st.dry) {
        var steps = st.dry.steps || [];
        h += '<div class="sub">' + (steps.length ? 'These ' + steps.length + ' step' + (steps.length === 1 ? '' : 's') + ' go to eBay in this order. Nothing has been sent yet. When you authorise, the plan is worked once more from eBay as it stands that minute, so a step can differ if something changed meanwhile.' : 'There is nothing to send for this choice.') + '</div>';
        h += steps.map(function (s, i) { return '<div class="mk-step"><div class="i">Step ' + (i + 1) + '</div><div class="t">' + mkA(s.say) + (s.dep ? '<small>only if step ' + s.dep + ' goes through</small>' : '') + '</div></div>'; }).join('');
        (st.dry.skipped || []).forEach(function (x) { h += '<div class="mk-step skipped"><div class="i">Left out</div><div class="t">' + mkA(x) + '</div></div>'; });
        if (st.test && st.play === 'coupon') { h += '<div class="sub" style="margin-top:8px">The test coupon is paused again straight away (removed, if eBay will not pause a coupon that has not started) and nobody is e-mailed.</div>'; }
        if (st.test && st.play === 'bundle') { h += '<div class="sub" style="margin-top:8px">The test discount is removed again straight away.</div>'; }
        if (!st.test && !st.dry.proven) { h += '<div class="mk-warn" style="margin-bottom:0">This play has not been proved on eBay yet. Run \u201cTest on one listing\u201d first; when that goes through, this button opens.</div>'; }
      }
      if (st.err) { h += '<div class="mk-warn" style="margin-bottom:0">' + mkA(st.err) + '</div>'; }
      var can = st.dry && (st.dry.steps || []).length && (st.test || st.dry.proven) && !st.sending;
      var label = st.sending ? 'Sending\u2026' : st.test ? 'Authorise this test: send to eBay' : (st.play === 'coupon' ? 'Authorise: create the coupon and e-mail it to past buyers' : 'Authorise: send these steps to eBay');
      h += '<div class="mk-row" style="margin-top:12px"><button type="button" class="mk-btn go" data-mk="send"' + (can ? '' : ' disabled') + '>' + label + '</button><button type="button" class="mk-btn" data-mk="cancel">Close without sending</button></div></div>';
    } else if (R) {
      var run = R.data && R.data.run, steps2 = (R.data && R.data.steps) || [], done = run && run.state !== 'running';
      h = '<div class="mk-stage"><h5>' + mkA(mkPlayName(R.play)) + (R.test ? ' \u00b7 test' : '') + ' \u00b7 ' + mkA(R.acct) + ' \u00b7 run ' + mkA(R.id) + '</h5>' +
        '<div class="sub">' + (!run ? 'Starting\u2026' : done ? (Number(run.failed) ? Number(run.ok) + ' of ' + run.total + ' steps went through; ' + run.failed + ' did not. eBay\u2019s own words are under each.' : 'All ' + run.total + ' step' + (Number(run.total) === 1 ? '' : 's') + ' went through.' + (R.test ? ' This play is now proved on eBay and can be played on every listing it has work for.' : '')) + ' eBay is being read again for the table below.'
          : 'Sending to eBay, one step after another. You can leave this page: the portal finishes the run by itself.') + '</div>' +
        steps2.map(function (s) {
          var word = s.state === 'ok' ? 'Done' : s.state === 'failed' ? 'Refused' : s.state === 'skipped' ? 'Not sent' : s.state === 'sending' ? 'Sending' : 'Waiting';
          var note = s.error || [s.seen, s.listings != null ? s.listings + ' listing' + (Number(s.listings) === 1 ? '' : 's') : '', s.dropped ? s.dropped + ' left out by eBay\u2019s own rules' : '', s.code ? 'code ' + s.code : '', s.promotion_id ? 'promotion ' + s.promotion_id : ''].filter(Boolean).join(' \u00b7 ');
          return '<div class="mk-step ' + mkA(s.state) + '"><div class="i">' + word + '</div><div class="t">' + mkA(s.say) + (note ? '<small>' + mkA(note) + '</small>' : '') + '</div></div>';
        }).join('') +
        (R.skipped || []).map(function (x) { return '<div class="mk-step skipped"><div class="i">Left out</div><div class="t">' + mkA(x) + '</div></div>'; }).join('') +
        (R.err ? '<div class="mk-muted">The run could not be read just now (' + mkA(R.err) + '); trying again.</div>' : '') +
        (done ? '<div class="mk-row" style="margin-top:12px"><button type="button" class="mk-btn" data-mk="runclose">Close</button></div>' : '') + '</div>';
    }
    host.innerHTML = h;
  }

  /* ---------- the plan's other work lines (28 Dec 2026): click boxes, one a line ---------- */
  var MK_LINE_SAY = {
    ads: 'Click adverts that cost more an order than the listing leaves before any click, or that spent the cap with no sale. A person pauses the advert or lowers its bid on the Ads command centre: this page never switches an advert.',
    packs: 'Listings where buyers already take two or more: the plan lists packs of 2 and 4 (or 3) as their own listings.',
    stock: 'Out of stock, yet sold in the last 30 days. The good sellers come first.',
    cost: 'No supplier cost on record, so no profit can be worked and no discount is offered. The best sellers first.',
    supplier: 'A cheaper supplier where the price that pays is out of reach, and a second supplier for the shop\u2019s ten best sellers before 6 February.',
    photo: 'Many impressions, few clicks against the shop\u2019s own middle click rate: the main photo or the title does not win the click.',
    details: 'Many views, few buyers against the shop\u2019s own conversion: the photos, the variations or the description lose the sale.',
    email: 'The three products for the shop\u2019s coupon e-mail to past buyers: good sellers with the most recent orders, in stock, still paying at the coupon\u2019s discount.',
    speed: 'The shop\u2019s ten best sellers in stock: the plan runs its faster-dispatch test on these and reads it on 20 January.',
    season: 'Christmas and winter items, by their titles: adverts off after their season.' };
  function mkPaintLines() {
    var host = $('mkLines'), rv = $('mkReview'), B = mkB(); if (!host || !B) { return; }
    host.innerHTML = (B.lines || []).map(function (L) { return '<button type="button" class="mk-box' + (MK.flt === 'line:' + L.k ? ' on' : '') + '" data-mk="focus" data-v="line:' + mkA(L.k) + '">' + mkA(L.name) + ' <b>' + L.n + '</b></button>'; }).join('') || '<span class="mk-muted">The lines arrive with the next reading.</span>';
    var R = B.review; if (!rv) { return; }
    if (!R) { rv.innerHTML = ''; return; }
    var tile = function (v, l, f) { return '<button type="button" class="mk-tile' + (f && MK.flt === f ? ' on' : '') + '" data-mk="focus" data-v="' + (f || '') + '"><div class="n">' + v + '</div><div class="l">' + l + '</div></button>'; };
    rv.innerHTML = tile(R.u7, (R.u7 === 1 ? 'unit' : 'units') + ' sold in 7 days \u00b7 the plan\u2019s first review number', 'review') +
      tile(R.ad_share == null ? '\u2014' : R.ad_share + '%', 'of 30 days\u2019 sales went on adverts (' + mkMoney(R.spend30) + ' of ' + mkMoney(R.rev30) + ')', 'line:ads') +
      tile(R.good_out, 'good sellers (' + R.good_units + '+ in 30 days) out of stock', 'line:stock') +
      tile(((B.lines || []).filter(function (L) { return L.k === 'cost'; })[0] || {}).n || 0, 'listings with no supplier cost on record', 'line:cost');
  }
  function mkPaintShop() {
    var host = $('mkShop'), B = mkB(); if (!host || !B) { return; }
    host.innerHTML = window.DG && B.shop ? window.DG.shopHtml(B.shop) : '<div class="mk-muted">The two pictures arrive with the next reading.</div>';
    if (window.DG) { window.DG.wire(host); }
  }
  /* what the open click box stands for: its own data, above the listings it filtered */
  function mkPaintFocus() {
    var host = $('mkFocus'), B = mkB(); if (!host || !B) { return; }
    var f = MK.flt, rows = f ? mkRowsShown(B) : [], title = '', say = '', chips = [], count = function (o) { return Object.keys(o).filter(function (k) { return o[k]; }).map(function (k) { return '<span class="mk-chip"><b>' + o[k] + '</b>' + mkA(k) + '</span>'; }).join(''); };
    if (!f || f === 'tick') { host.innerHTML = ''; return; }
    var by = {}, sold = 0, extra = '', R = B.review || {}; rows.forEach(function (r) { sold += Number(r.u30) || 0; });
    if (f === 'all') {
      title = 'Live listings on ' + MK.acct;
      MK_SEGS.forEach(function (sg) { if (sg[0] !== 'all') { by[sg[1].toLowerCase()] = rows.filter(function (r) { return r.seg === sg[0]; }).length; } });
      by['out of stock'] = rows.filter(function (r) { return !(r.q > 0); }).length;
      by['no supplier cost on record'] = rows.filter(function (r) { return !(r.c > 0); }).length;
      by['held by you'] = rows.filter(function (r) { return r.hold; }).length;
      say = 'Sales of the last 30 days ' + mkMoney(R.rev30) + ', adverts ' + mkMoney(R.spend30) + (R.ad_share != null ? ' (' + R.ad_share + '% of sales)' : '') + '. eBay read ' + mkWhen(B.promo_at || B.at) + ' UK. Click a segment, a number box, a play or a work line to see only its listings.';
    } else if (f === 'review') {
      title = 'The plan\u2019s review numbers on ' + MK.acct;
      say = 'This account: ' + R.u7 + ' unit' + (R.u7 === 1 ? '' : 's') + ' sold in 7 days; adverts ' + (R.ad_share == null ? 'cannot be worked' : R.ad_share + '% of 30 days\u2019 sales') + '; ' + R.good_out + ' good seller' + (R.good_out === 1 ? '' : 's') + ' out of stock.';
      extra = '<details class="mk-i" style="margin-top:6px" data-mkk="plan30"' + (MK.open['#plan30'] ? ' open' : '') + '><summary title="click to read">\u24d8 The 30-day plan\u2019s own targets (all six shops together, from the plan of 23 December)</summary><div><ul>' +
        '<li>Orders a week: 1,211 at the start, 1,200 or more on 6 January, 1,300 or more on 20 January. Two weeks running under 1,000: stop and think again.</li>' +
        '<li>Adverts as a share of sales: 32% at the start, 25% on 6 January, 22% on 20 January. Above 28% on 6 January: change course.</li>' +
        '<li>Money left in 14 days: \u00a32,900 at the start, \u00a33,500, then \u00a34,200.</li>' +
        '<li>Good sellers out of stock: 11 at the start, 2 or fewer, then none.</li>' +
        '<li>Readings: 6, 14, 16, 20 and 21\u201322 January.</li>' +
        '<li>Guard rails: one new kind of discount a week; a fifth of the listings held out to compare; 14 days of rest between sales; a sale or a multi-buy, never both.</li></ul></div></details>';
    } else if (f === 'in' || f === 'none') {
      title = f === 'in' ? 'In a sale, ladder, coupon, discount or watcher offer now' : 'On an advert only, or on nothing, now';
      rows.forEach(function (r) { var c = r.cur || {}, ad = c.ad || {}; if (c.sale) { by['in a sale' + (c.sale.applied === false ? ' (no discount applied)' : '')] = (by['in a sale' + (c.sale.applied === false ? ' (no discount applied)' : '')] || 0) + 1; } if (c.mb) { by['on a multi-buy ladder'] = (by['on a multi-buy ladder'] || 0) + 1; } if (c.coupon) { by['in a coupon'] = (by['in a coupon'] || 0) + 1; } if (c.od) { by['in an order discount'] = (by['in an order discount'] || 0) + 1; } if (Number(c.offer) > 0) { by['on watcher offers'] = (by['on watcher offers'] || 0) + 1; }
        if (f === 'none') { var k = ad.cpc_live ? 'click advert live' : ad.cps ? ad.cps + ' advert only' : ad.cpc_paused ? 'click advert paused' : 'no advert at all'; by[k] = (by[k] || 0) + 1; } });
      say = f === 'in' ? 'What eBay itself says each of these listings is in today.' : 'These listings carry no discount of any kind today. The plan column says what each one would play in.';
    } else if (f === 'after' || f === 'afternone') {
      title = f === 'after' ? 'In a discount once the plan is played' : 'On adverts only once the plan is played';
      rows.forEach(function (r) { if (f === 'after') { (r.mech || []).forEach(function (m) { if (m.k !== 'ads' && m.k !== 'price' && m.act !== 'stop') { var k = (MK_MECH[m.k] || m.k).toLowerCase(); by[k] = (by[k] || 0) + 1; } }); } else { var k2 = r.why || 'no reason on record'; by[k2] = (by[k2] || 0) + 1; } });
      say = f === 'after' ? 'Where each listing would stand after every play is authorised.' : 'No discount pays on these, or they are out of stock. The reason is counted below; each has its task on its row.';
    } else if (f === 'change') {
      title = 'Changes waiting for your authorisation';
      rows.forEach(function (r) { (r.mech || []).forEach(function (m) { if (m.act === 'add' || m.act === 'change' || m.act === 'stop') { var k = (MK_MECH[m.k] || m.k).toLowerCase() + ': ' + (MK_ACT[m.act] || m.act).toLowerCase(); by[k] = (by[k] || 0) + 1; } }); });
      say = 'Each change is sent only by its play above, after you authorise it.';
    } else if (f === 'task') {
      title = 'Listings with a task for a person'; (B.lines || []).forEach(function (L) { var n = rows.filter(function (r) { return r.todo && r.todo[L.k]; }).length; if (n) { by[L.name.toLowerCase()] = n; } });
      say = 'The tasks the plan cannot do by itself. The work lines above count every line\u2019s listings.';
    } else if (f === 'hold') { title = 'Held by you'; say = 'A held listing is left exactly as it is: no play touches it. Press Release on its row to let the plan work on it again.'; }
    else if (f.indexOf('play:') === 0) {
      var k3 = f.slice(5), P = MK_PLAYS.filter(function (x) { return x[0] === k3; })[0] || [k3, k3, ''];
      title = P[1]; say = P[2];
      rows.forEach(function (r) { var m = mkMech(r, k3); if (m) { var a = 'to ' + (MK_ACT[m.act] || m.act).toLowerCase(); by[a] = (by[a] || 0) + 1; } });
    } else if (f.indexOf('line:') === 0) {
      var k4 = f.slice(5), L4 = (B.lines || []).filter(function (x) { return x.k === k4; })[0] || { name: k4 };
      title = L4.name; say = MK_LINE_SAY[k4] || '';
      if ((k4 === 'photo' || k4 === 'details') && B.yard) { say += k4 === 'photo' ? (B.yard.ctr != null ? ' The shop\u2019s middle click rate is ' + B.yard.ctr + '%.' : ' The shop has too few listings with 3,000 impressions for a yardstick yet.') : (B.yard.conv != null ? ' The shop\u2019s conversion is ' + B.yard.conv + '%.' : ''); }
    }
    host.innerHTML = '<div class="mk-focus"><h6>' + mkA(title) + ' <span>' + rows.length + ' listing' + (rows.length === 1 ? '' : 's') + ' \u00b7 ' + sold + ' sold in 30 days' + (MK.seg !== 'all' ? ' \u00b7 inside the segment chosen above' : '') + '</span>' +
      '<button type="button" class="mk-btn" data-mk="focus" data-v="" style="margin-left:auto">Show every listing</button></h6>' +
      (say ? '<div class="x">' + mkA(say) + '</div>' : '') + (count(by) ? '<div class="mk-chips">' + count(by) + '</div>' : '') + extra + '</div>';
  }

  /* ---------- segments, filters, the table ---------- */
  function mkPaintSegs() {
    var host = $('mkSegs'), fl = $('mkFlts'), say = $('mkSegSay'), B = mkB(); if (!host || !B) { return; }
    var n = {}; B.rows.forEach(function (r) { n[r.seg] = (n[r.seg] || 0) + 1; });
    host.innerHTML = MK_SEGS.map(function (s) { return '<button type="button" class="mk-box' + (MK.seg === s[0] ? ' on' : '') + '" data-mk="seg" data-v="' + s[0] + '">' + mkA(s[1]) + ' <b>' + (s[0] === 'all' ? B.rows.length : (n[s[0]] || 0)) + '</b></button>'; }).join('');
    var ticked = mkSelIds().length;
    var F = [['', 'Everything'], ['change', 'Has a change waiting'], ['task', 'Has a task'], ['none', 'In no discount now'], ['hold', 'Held'], ['tick', 'Ticked (' + ticked + ')']];
    fl.innerHTML = F.map(function (f) { return '<button type="button" class="mk-box' + (MK.flt === f[0] || (!f[0] && (MK.flt === 'all' || MK.flt === 'review')) ? ' on' : '') + '" data-mk="flt" data-v="' + f[0] + '" style="padding:5px 10px;font-size:11px">' + mkA(f[1]) + '</button>'; }).join('') +
      '<input type="text" class="mk-find" id="mkFind" placeholder="Find a listing by title or number" value="' + mkA(MK.q) + '">' +
      '<button type="button" class="mk-btn" data-mk="tickall">Tick all shown</button><button type="button" class="mk-btn" data-mk="untick"' + (ticked ? '' : ' disabled') + '>Untick all</button>';
    say.textContent = MK.seg === 'all' ? '' : (MK_SEG_SAY[MK.seg] || '');
    var inp = $('mkFind');
    if (inp) { inp.oninput = function () { MK.q = this.value; clearTimeout(MK.qT); MK.qT = setTimeout(function () { MK.shown = 40; mkPaintTable(); }, 250); }; }
  }
  function mkNowChips(r) {
    var c = r.cur || {}, out = [], chip = function (t) { out.push('<span class="mk-chip">' + mkA(t) + '</span>'); };
    if (c.sale) { chip('Sale' + (c.sale.pct ? ' ' + c.sale.pct + '%' : '') + (c.sale.applied === false ? ' \u00b7 no discount applied' : /SCHEDULED/i.test(c.sale.status || '') ? ' \u00b7 not started' : '')); }
    if (c.mb) { chip('Multi-buy ' + (c.mb.tiers || []).map(function (t) { return t[1]; }).join('/')); }
    if (c.coupon) { chip('Coupon' + (c.coupon.pct ? ' ' + c.coupon.pct + '%' : '')); }
    if (c.od) { chip('Order discount' + (c.od.pct ? ' ' + c.od.pct + '%' : '')); }
    if (Number(c.offer) > 0) { chip('Watcher offers ' + c.offer + '%'); }
    var ad = c.ad || {};
    if (ad.cpc_live) { chip('Click advert live'); } else if (ad.cpc_paused) { chip('Click advert paused'); }
    if (ad.cps) { chip(ad.cps + ' advert'); }
    if (!ad.cpc_live && !ad.cpc_paused && !ad.cps) { chip('No advert'); }
    return out.join('');
  }
  function mkTodoChips(r) { var t = r.todo || {}, B = mkB(); return ((B && B.lines) || []).filter(function (L) { return t[L.k]; }).map(function (L) { return '<span class="mk-chip task" title="' + mkA(t[L.k]) + '">' + mkA(L.name) + '</span>'; }).join(''); }
  function mkTodoWhy(r) { var k = MK.flt.indexOf('line:') === 0 ? MK.flt.slice(5) : ''; return k && r.todo && r.todo[k] ? '<div class="mk-todo">' + mkA(r.todo[k]) + '</div>' : ''; }
  function mkPlanChips(r) {
    var first = [], rest = [];
    (r.mech || []).forEach(function (m) {
      var html = '<span class="mk-chip ' + mkA(m.act) + '" title="' + mkA(m.why) + '"><b>' + mkA(MK_ACT[m.act] || m.act) + '</b>' + mkA(m.act === 'keep' ? (m.now || MK_MECH[m.k]) : (m.to || MK_MECH[m.k])) + '</span>';
      if (m.act === 'keep' || m.act === 'auto') { rest.push(html); } else { first.push(html); }
    });
    return first.join('') + rest.join('') + ((r.tasks || []).length ? '<span class="mk-chip task">' + r.tasks.length + ' task' + (r.tasks.length === 1 ? '' : 's') + '</span>' : '');
  }
  function mkSums(m) {
    var n = m.n || {}, out = [];
    if (m.k === 'multibuy' && n.p2 != null) { out.push('1 unit ' + mkMoney(n.p1) + ' \u00b7 2 units ' + mkMoney(n.p2) + ' \u00b7 3 units ' + mkMoney(n.p3) + (n.share != null ? ' \u00b7 ' + n.share + '% of its orders take 2 or more' : '')); }
    if (m.k === 'sale' && n.pct) { out.push('one order ' + mkMoney(n.p1) + ' \u2192 ' + mkMoney(n.left) + (n.need != null ? ' \u00b7 needs ' + n.need + '% more orders for the same profit' : '') + (n.cost ? ' \u00b7 about ' + mkMoney(n.cost) + ' of discount over the event' : '')); }
    else if ((m.k === 'sale' || m.k === 'coupon' || m.k === 'bundle' || m.k === 'offer') && n.left != null) { out.push('one order then leaves ' + mkMoney(n.left)); }
    if (m.k === 'price' && n.to) { out.push(mkMoney(n.from) + ' \u2192 ' + mkMoney(n.to) + ' \u00b7 one order then leaves ' + mkMoney(n.left)); }
    if (m.k === 'ads' && n.spend30 != null) { out.push('adverts cost ' + mkMoney(n.spend30) + ' in 30 days' + (n.roas != null ? ' \u00b7 ' + Number(n.roas).toFixed(1) + ' back for each \u00a31' : '')); }
    return out.join(' ');
  }
  function mkWhyHtml(r) {
    var h = '<table class="mk-why"><tbody>' + (r.mech || []).map(function (m) {
      return '<tr><td class="k">' + mkA(MK_MECH[m.k] || m.k) + '</td><td class="a"><span class="mk-chip ' + mkA(m.act) + '"><b style="margin:0">' + mkA(MK_ACT[m.act] || m.act) + '</b></span></td>' +
        '<td class="x">' + (m.now ? mkA(m.now) : 'nothing') + (m.to ? ' \u2192 <b style="color:var(--text)">' + mkA(m.to) + '</b>' : '') + '</td>' +
        '<td class="y">' + mkA(m.why) + (mkSums(m) ? '<br><span style="color:var(--text)">' + mkA(mkSums(m)) + '</span>' : '') + '</td></tr>';
    }).join('') + '</tbody></table>';
    if (r.pr) { h += '<div class="mk-muted" style="margin-top:6px">The sums are the management calculator\u2019s: at ' + mkMoney(r.p) + ' with a supplier cost of ' + mkMoney(r.c) + ' (' + mkA(r.cs) + ') one order leaves ' + mkMoney(r.pr.bare) + ' before adverts, ' + mkMoney(r.pr.p1) + ' after this listing\u2019s own adverts of the last 30 days (' + mkMoney(r.cpc_u) + ' of clicks an order' + (r.ad_rate ? ', ' + r.ad_rate + '% pay-when-sold fee' : '') + ').' +
      (r.worst && r.worst.pct ? ' At the deepest discount one order can meet once the plan is played (' + r.worst.pct + '%) it leaves ' + mkMoney(r.worst.left) + '.' : '') + '</div>'; }
    (r.tasks || []).forEach(function (t) { h += '<div class="mk-task">' + mkA(t) + '</div>'; });
    var td = r.todo || {}, B = mkB(); ((B && B.lines) || []).forEach(function (L) { if (td[L.k]) { h += '<div class="mk-task"><b>' + mkA(L.name) + ':</b> ' + mkA(td[L.k]) + '</div>'; } });
    return h;
  }
  function mkPaintTable() {
    var host = $('mkTable'), cnt = $('mkCount'), B = mkB(); if (!host || !B) { return; }
    var rows = mkRowsShown(B), cut = rows.slice(0, MK.shown), box = window.MKT_BOX;
    if (cnt) { cnt.textContent = rows.length + ' of ' + B.rows.length + ' \u00b7 most sold first \u00b7 eBay read ' + mkWhen(B.promo_at || B.at) + ' UK'; }
    if (!rows.length) { host.innerHTML = '<div class="mk-muted" style="margin:14px 0">No listing matches these click boxes.</div>'; return; }
    var h = '<table class="mk-tbl"><colgroup><col style="width:3%"><col style="width:28%"><col style="width:16%"><col style="width:14%"><col style="width:13%"><col style="width:26%"></colgroup>' +
      '<thead><tr><th></th><th>Listing</th><th>Playing in now</th><th>Last 30 days</th><th>An order leaves</th><th>The plan</th></tr></thead><tbody>';
    cut.forEach(function (r) {
      var seg = ''; MK_SEGS.forEach(function (s) { if (s[0] === r.seg) { seg = s[1]; } });
      var open = !!MK.open[r.id];
      h += '<tr data-row="' + mkA(r.id) + '"><td><input type="checkbox" data-mk="tick" data-v="' + mkA(r.id) + '"' + (MK.sel[r.id] ? ' checked' : '') + (r.hold ? ' disabled' : '') + '></td>' +
        '<td><div class="mk-it">' + (r.img ? '<img src="' + mkA(r.img) + '" alt="" loading="lazy">' : '<img alt="">') + '<div style="min-width:0"><a href="https://www.ebay.co.uk/itm/' + mkA(r.id) + '" target="_blank" rel="noopener">' + mkA(r.t) + '</a>' +
          '<div class="m">' + mkA(r.id) + (r.age != null ? ' \u00b7 live ' + r.age + ' days' : '') + (r.q > 0 ? '' : ' \u00b7 out of stock') + (window.PAG ? window.PAG.chip(r.id) : '') + '</div>' +
          '<div class="mk-chips" style="margin-top:4px"><span class="mk-chip seg">' + mkA(seg) + '</span><span class="mk-chip">' + mkA(r.why) + '</span>' + (r.hold ? '<span class="mk-chip task">Held</span>' : '') + mkTodoChips(r) + '</div>' + mkTodoWhy(r) +
          '<div class="mk-acts">' + (box ? box.btn(r.id) : '') + '<button type="button" class="mk-btn" style="padding:4px 9px;font-size:11px" data-mk="hold" data-v="' + mkA(r.id) + '" title="A held listing is left exactly as it is: no play touches it">' + (r.hold ? 'Release' : 'Hold') + '</button></div></div></div></td>' +
        '<td><div class="mk-chips">' + mkNowChips(r) + '</div></td>' +
        '<td><div class="mk-nums"><b>' + mkMoney(r.p) + '</b>' + (r.shown && Math.abs(r.shown - r.p) > 0.01 ? ' (' + mkMoney(r.shown) + ' in the sale)' : '') + ' \u00b7 cost ' + (r.c > 0 ? '<b>' + mkMoney(r.c) + '</b>' : 'not on record') +
          '<br>sold <b>' + r.u30 + '</b> (' + r.prev30 + ' the 30 days before)' + (r.v30 != null ? '<br>' + r.v30 + ' views' : '') + (r.spend30 ? '<br>adverts ' + mkMoney(r.spend30) + (r.u30 ? ' \u00b7 ' + mkMoney(r.cpc_u) + ' of clicks an order' : '') : '') + '</div></td>' +
        '<td><div class="mk-nums">' + (r.pr ? 'now <b>' + mkMoney(r.pr.now) + '</b>' + (r.worst && r.worst.pct ? '<br>at the deepest discount of the plan (' + r.worst.pct + '%) <b>' + mkMoney(r.worst.left) + '</b>' : '') + '<br>' + r.pr.margin + '% of the price is left before adverts' : 'cannot be worked out without the supplier cost') + '</div></td>' +
        '<td><div class="mk-chips">' + mkPlanChips(r) + '</div><div class="mk-acts"><button type="button" class="mkb-btn' + (open ? ' on' : '') + '" data-mk="why" data-v="' + mkA(r.id) + '">Why <i>\u25be</i></button></div></td></tr>' +
        (open ? '<tr class="mk-sub"><td></td><td colspan="5">' + mkWhyHtml(r) + '</td></tr>' : '') +
        (box ? box.row(r.id, 6) : '');
    });
    h += '</tbody></table>';
    if (rows.length > cut.length) { h += '<div class="mk-row" style="margin-top:10px"><button type="button" class="mk-btn" data-mk="more">Show 40 more (' + (rows.length - cut.length) + ' left)</button></div>'; }
    host.innerHTML = h;
    if (box) { box.sync(host); }
  }
  function mkPaintPromos() {
    var host = $('mkPromos'), B = mkB(); if (!host || !B) { return; }
    var T = { MARKDOWN_SALE: 'Sale', VOLUME_DISCOUNT: 'Multi-buy', ORDER_DISCOUNT: 'Order discount', CODED_COUPON: 'Coupon' };
    host.innerHTML = (B.promos || []).length ? '<ul>' + B.promos.map(function (p) {
      return '<li><b>' + mkA(T[p.type] || p.type) + '</b> \u00b7 ' + mkA(p.name) + ' \u00b7 ' + mkA(String(p.status || '').toLowerCase()) + ' \u00b7 ' + (p.any ? 'built by a rule over the shop' : p.n + ' listing' + (p.n === 1 ? '' : 's')) +
        ((p.tiers || []).length ? ' \u00b7 ' + p.tiers.map(function (t) { return t[0] + '+ ' + t[1] + '%'; }).join(', ') : p.pct ? ' \u00b7 ' + p.pct + '%' : '') + (p.code ? ' \u00b7 code ' + mkA(p.code) : '') + (p.end ? ' \u00b7 ends ' + mkA(mkWhen(p.end)) : '') + (p.read ? '' : ' \u00b7 could not be opened') + '</li>';
    }).join('') + '</ul>' : 'eBay lists no running or scheduled promotion on this account.';
  }
  function mkPaintLog() {
    var host = $('mkLog'); if (!host) { return; }
    var runs = MK.runs;
    host.innerHTML = !runs ? 'Reading\u2026' : !runs.length ? 'Nothing has been played from this page on this account yet.' : '<ul>' + runs.map(function (r) {
      return '<li>' + mkA(mkWhen(r.at)) + ' \u00b7 <b>' + mkA(mkPlayName(r.play)) + '</b>' + (Number(r.test) ? ' (test)' : '') + ' \u00b7 ' + mkA(r.label) + ' \u00b7 by ' + mkA(r.who) + ' \u00b7 ' +
        (r.state === 'running' ? 'still sending' : Number(r.failed) ? r.ok + ' of ' + r.total + ' steps went through' : 'all ' + r.total + ' steps went through') +
        ' <button type="button" class="mk-btn" style="padding:2px 8px;font-size:10.5px" data-mk="runopen" data-v="' + mkA(r.id) + '" data-p="' + mkA(r.play) + '" data-t="' + (Number(r.test) ? 1 : 0) + '">Show the steps</button></li>';
    }).join('') + '</ul>';
  }
  function mkMonthHtml(B) {
    var C = B.cfg || {};
    return '<ul>' +
      '<li><b>All month:</b> the multi-buy ladder, the buy-any-2 discount and watcher offers run without an end date on every listing they pay on. The adverts are run by the PPC rules, and a listing with no advert is put into a pay-when-it-sells campaign by the hourly gap filler.</li>' +
      '<li><b>The sale event:</b> ' + C.sale_days + ' days at ' + C.sale_pct + '% (' + C.sale_deep_pct + '% where the price carries it) on at most ' + C.sale_max + ' listings of this shop. When it ends those listings rest, and the page then offers the next ' + C.sale_max + ' best-placed listings: a listing whose price moved in the last 14 days is not offered a place.</li>' +
      '<li><b>The private coupon:</b> ' + C.coupon_days + ' days, e-mailed once to the shop\u2019s past buyers. When it has ended the page offers the next one.</li>' +
      '<li><b>Every time the page is opened</b> the plan is worked again from eBay as it stands, so a listing that has started or stopped selling moves to the mechanism that now fits it. Nothing is sent without your authorisation.</li></ul>';
  }
  function mkRulesHtml(B) {
    var C = B.cfg || {};
    return '<ul>' +
      '<li>What a listing plays in now is read from eBay itself (every running and scheduled sale, ladder, order discount and coupon), not from the portal\u2019s hourly copy. If eBay cannot be read, nothing can be played.</li>' +
      '<li>Every sum is the management calculator\u2019s own, with the listing\u2019s supplier cost and its own advert cost an order of the last 30 days. A listing with no supplier cost on record is offered no discount.</li>' +
      '<li>No discount is put on a listing when an order would then leave less than ' + mkMoney(C.floor) + '.</li>' +
      '<li>A sale and a multi-buy both apply to the same order, so a listing is never in both. A listing in a sale gets no watcher offer and no coupon.</li>' +
      '<li>Multi-buy: 10 / 12 / 15% for 2 / 3 / 4 units where every step leaves more than the step before; else 5 / 7 / 10%; else none.</li>' +
      '<li>Sale event: at most ' + C.sale_max + ' listings a shop, ' + C.sale_pct + '% (' + C.sale_deep_pct + '% with room), ' + C.sale_days + ' days; only listings with ' + C.sale_margin + '% or more of the price left before adverts, some demand, live 14 days, price unchanged 14 days; never a top seller. A listing in a sale of under 10%, or listed in a sale that eBay applies no discount to, is taken out.</li>' +
      '<li>Top sellers (' + C.top_units + ' or more sold in 30 days, or on the protected list) get no sale event.</li>' +
      '<li>Private coupon: ' + C.coupon_pct + '%, listings up to ' + mkMoney(C.coupon_max_price) + ', past buyers only, one use each. Buy any 2: ' + C.bundle_pct + '% off the order.</li>' +
      '<li>Watcher offers: 5%; 10% for a listing live 30 days with no sale in 30 days; none where 5% would leave under the floor, in a sale, or out of stock.</li>' +
      '<li>Price: a rise of 10% or more in the last 45 days that halved the sales is undone; a listing losing money at full price is lifted to its target profit (by at most 25%); a selling listing under its target is lifted by at most 12%. Accounts whose price revisions are switched off are never repriced.</li>' +
      '<li>A play is proved on ONE listing before it may run on many. A held listing is never touched. Every step sent and eBay\u2019s answer to it is kept under \u201cPlays sent from this page\u201d.</li>' +
      '<li>Every box is a click box: a number box, a play\u2019s name or a work line shows its own listings and figures in the table; a second click, or \u201cShow every listing\u201d, closes it.</li>' +
      '<li>The plan\u2019s other work lines (click adverts, packs, stock, missing costs, supplier, pages, e-mail picks, delivery test, season end) are tasks for a person and information. Their thresholds are the 30-day plan\u2019s own: a click advert dearer an order than the listing leaves before clicks (or ' + mkMoney(C.ads_cap) + ' of clicks with no sale); packs from ' + C.pack_orders + ' orders in 60 days with ' + C.pack_share + '% taking two or more; a good seller sells ' + C.good_units + ' or more in 30 days; main photo: ' + C.photo_imp + ' impressions and a click rate under ' + C.photo_ctr + '% of the shop\u2019s middle one; details: ' + C.details_views + ' views and under ' + C.details_conv + '% of the shop\u2019s conversion. Starting values: Management can change each.</li>' +
      '<li>The two account graphs and the decision graphs in each listing\u2019s Market data box are information only: nothing is blocked, paused, priced or ended by a graph.</li>' +
      '<li>This page never switches an advert on or off and never ends a campaign.</li></ul>';
  }

  /* ---------- clicks ---------- */
  function mkClick(e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-mk]') : null; if (!el) { return; }
    var act = el.getAttribute('data-mk'), v = el.getAttribute('data-v') || '', B = mkB();
    if (act === 'tick') { if (el.checked) { MK.sel[v] = 1; } else { delete MK.sel[v]; } mkPaintPlays(); mkPaintSegs(); return; }
    if (el.disabled) { return; }
    if (act === 'acct') {
      if (v === MK.acct) { MK.flt = MK.flt === 'all' ? '' : 'all'; MK.seg = 'all'; MK.shown = 40; mkPaintTiles(); mkPaintPlays(); mkPaintLines(); mkPaintSegs(); mkPaintFocus(); mkPaintTable(); return; }
      /* an account box opens the account with its own summary above the listings */
      MK.acct = v; MK.sel = {}; MK.open = {}; MK.shown = 40; MK.stage = null; MK.run = null; MK.runs = null; MK.seg = 'all'; MK.flt = 'all'; MK.q = '';
      try { localStorage.setItem('mk_acct', v); } catch (e2) {}
      mkPaintFleet(); mkPaintBody(); mkRunsLoad();
      if (!(MK.boards[v] && (MK.boards[v].data || MK.boards[v].loading))) { mkLoad(v, false); }
      return;
    }
    if (act === 'restart') { mkStart(); return; }
    if (act === 'again') { if (MK.acct) { mkLoad(MK.acct, true, !!B); toast('Reading eBay again for ' + MK.acct + '\u2026'); } return; }
    if (act === 'seg') { MK.seg = v; MK.shown = 40; mkPaintSegs(); mkPaintFocus(); mkPaintTable(); return; }
    if (act === 'flt') { MK.flt = v; MK.shown = 40; mkPaintTiles(); mkPaintPlays(); mkPaintLines(); mkPaintSegs(); mkPaintFocus(); mkPaintTable(); return; }
    if (act === 'focus') {
      /* a number box, a play or a work line: its own listings and its own figures, in the table below (a second click closes it) */
      MK.flt = (v && MK.flt === v) ? '' : v; MK.seg = 'all'; MK.shown = 40;
      mkPaintTiles(); mkPaintPlays(); mkPaintLines(); mkPaintSegs(); mkPaintFocus(); mkPaintTable();
      var fo = $('mkFocus') || $('mkTable'); if (MK.flt && fo && fo.scrollIntoView) { try { fo.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e5) {} }
      return;
    }
    if (act === 'more') { MK.shown += 40; mkPaintTable(); return; }
    if (act === 'why') { if (MK.open[v]) { delete MK.open[v]; } else { MK.open[v] = 1; } mkPaintTable(); return; }
    if (act === 'tickall') { if (B) { mkRowsShown(B).forEach(function (r) { if (!r.hold) { MK.sel[r.id] = 1; } }); mkPaintPlays(); mkPaintSegs(); mkPaintFocus(); mkPaintTable(); } return; }
    if (act === 'untick') { MK.sel = {}; mkPaintPlays(); mkPaintSegs(); mkPaintTable(); return; }
    if (act === 'hold') {
      var row = B && B.rows.filter(function (r) { return r.id === v; })[0]; if (!row) { return; }
      el.disabled = true;
      api('mkHold', { item_id: v, hold: row.hold ? 0 : 1 }).then(function () { delete MK.sel[v]; return mkLoad(MK.acct, false, true); }, function (e3) { el.disabled = false; toast('Could not be saved: ' + String((e3 && e3.message) || 'no answer')); });
      return;
    }
    if (act === 'test') { MK.run = null; mkPreview(v, true); return; }
    if (act === 'play') { MK.run = null; mkPreview(v, false); return; }
    if (act === 'send') { mkSend(); return; }
    if (act === 'cancel') { MK.stage = null; mkPaintStage(); return; }
    if (act === 'runclose') { clearTimeout(MK.runT); MK.run = null; mkPaintStage(); return; }
    if (act === 'runopen') {
      MK.stage = null; MK.run = { id: Number(v), acct: MK.acct, play: el.getAttribute('data-p') || '', test: el.getAttribute('data-t') === '1', data: null, err: '', skipped: [], reloaded: true };
      mkPaintStage(); mkRunPoll();
      var st = $('mkStage'); if (st && st.scrollIntoView) { try { st.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e4) {} }
    }
  }

  VIEWS.mktDesk = {
    label: 'Marketing strategy',
    icon: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 6a8 8 0 0 1 0 12"/>',
    roles: MK_ROLES,
    order: 7.35,
    render: function () {
      return '<div id="mkRoot"><div class="hgroup enter d1" style="flex-wrap:wrap"><h1>Marketing <span class="goldtext">strategy</span></h1>' +
          '<span class="sub">every live listing \u00b7 what it plays in now \u00b7 its plan for the month \u00b7 played on eBay on your authorisation</span>' +
          '<button type="button" class="mk-btn" data-mk="again" style="margin-left:auto">Read eBay again</button></div>' +
        '<div class="mk-row" id="mkFleet"></div>' +
        '<div id="mkBody"><div class="spinner" style="margin:30px auto"></div></div></div>';
    },
    init: function () {
      var root = $('mkRoot'); if (!root) { return; }
      root.onclick = mkClick;
      /* a small box a person opened stays open through the page's own repaints */
      root.addEventListener('toggle', function (e) { var t = e.target, k = t && t.getAttribute ? t.getAttribute('data-mkk') : ''; if (k) { if (t.open) { MK.open['#' + k] = 1; } else { delete MK.open['#' + k]; } } }, true);
      clearTimeout(MK.runT);
      MK.accounts = null; MK.boards = {}; MK.sel = {}; MK.open = {}; MK.shown = 40; MK.stage = null; MK.run = null; MK.runs = null; MK.err = '';
      mkPaintFleet(); mkPaintBody();
      mkStart();
    }
  };
})();

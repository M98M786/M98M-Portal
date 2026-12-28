/* M98M Portal — Alibaba connection.
 * 28 Dec 2026 (owner: "Build the page: the secret box and Connect button"). The Alibaba connection page's twin for the
 * company's own app on the Alibaba.com Open Platform: the App Secret is stored once (sealed in the Engine, never sent
 * back), the Alibaba buyer account is authorised by the person who can sign in to it, and a test box reads one product.
 * Nothing Alibaba sends is stored (its agreement asks for written approval first) and nothing here can place an order.
 * Alibaba comes back to /alibaba/?code=…; alibaba/index.html lifts the code out of the address, keeps it for this tab
 * only and opens this page. The styles (.ac-…) are view-aliConnect.js's own.
 * Engine: abbStatus · abbKeysSave · abbConnectUrl · abbConnectFinish · abbForget · abbTest. */
(function () {
  'use strict';

  var AC = { st: null, err: '', msg: '', bad: '', busy: '', test: null, testErr: '', editKey: false, form: { label: 'M98M', product: '', n: '1' } };


  function acA(v) { return esc(v == null ? '' : v); }
  function acDay(iso) {
    var t = typeof iso === 'number' ? iso : Date.parse(iso || ''); if (!t) { return ''; }
    try { return new Date(t).toLocaleDateString('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; }
  }
  function acErr(e) { return String((e && e.message) || 'no answer'); }
  function acKeep() { ['label', 'product', 'n'].forEach(function (k) { var el = $('bc_' + k); if (el) { AC.form[k] = el.value; } }); }

  function acLoad() {
    return api('abbStatus', {}).then(function (d) { AC.st = d || {}; AC.err = ''; }, function (e) { AC.err = acErr(e); }).then(acPaint);
  }

  function acPaint() {
    var host = $('bcBody'); if (!host) { return; }
    var S = AC.st, h = '';
    if (AC.err && !S) { host.innerHTML = '<div class="ac-say bad">The page could not be opened: ' + acA(AC.err) + ' <button type="button" class="ac-btn" data-ac="reload">Try again</button></div>'; return; }
    if (!S) { host.innerHTML = '<div class="spinner" style="margin:30px auto"></div>'; return; }
    if (AC.busy === 'finish') { h += '<div class="ac-say"><span class="spinner" style="width:15px;height:15px;display:inline-block;vertical-align:middle;margin-right:8px"></span>Alibaba said yes. Saving the connection\u2026</div>'; }
    if (AC.msg) { h += '<div class="ac-say">' + acA(AC.msg) + '</div>'; }
    if (AC.bad) { h += '<div class="ac-say bad">' + acA(AC.bad) + '</div>'; }

    /* 1 — the app's key */
    h += '<div class="ac-card"><h5>1. App Secret ' + (S.app ? '<span class="ac-pill ok">Stored</span>' : '<span class="ac-pill no">Not stored yet</span>') + '</h5>';
    if (S.app && !AC.editKey) {
      h += '<div class="ac-t">AppKey <b>' + acA(S.app.key) + '</b> \u00b7 stored ' + acA(acDay(S.app.at)) + '. The secret cannot be read back by anyone.</div><div class="ac-row"><button type="button" class="ac-btn" data-ac="editkey">Replace it</button></div>';
    } else {
      h += (S.app_lost ? '<div class="ac-t"><b>The stored secret can no longer be opened</b> (the Engine\u2019s own key was changed). Store it again.</div>' : '') +
        '<div class="ac-t">On Alibaba, open the app\u2019s <b>App Overview</b> page, press <b>View</b> beside App Secret, copy it and paste it here.</div>' +
        '<div class="ac-row"><input class="ac-in" id="bc_key" inputmode="numeric" autocomplete="off" placeholder="AppKey (the short number)" value="' + acA(S.app ? S.app.key : '') + '" style="flex:0 1 200px">' +
        '<input class="ac-in" id="bc_secret" type="password" autocomplete="new-password" spellcheck="false" placeholder="App Secret">' +
        '<button type="button" class="ac-btn go" data-ac="savekey"' + (AC.busy ? ' disabled' : '') + '>' + (AC.busy === 'key' ? 'Checking with Alibaba\u2026' : 'Check and store') + '</button>' +
        (S.app ? '<button type="button" class="ac-btn" data-ac="nokey">Leave it as it is</button>' : '') + '</div>';
    }
    h += '</div>';

    /* 2 — the buying accounts */
    var L = S.accounts || [];
    h += '<div class="ac-card"><h5>2. Alibaba buyer account <span class="ac-pill' + (L.length ? ' ok' : ' no') + '">' + L.length + ' connected</span></h5>';
    L.forEach(function (a) {
      h += '<div class="ac-acct"><span class="n">' + acA(a.label) + '</span><span class="ac-pill ' + (a.ok ? 'ok' : 'bad') + '">' + (a.ok ? 'Working' : 'Stopped') + '</span>' +
        '<span class="s">' + (a.nick ? acA(a.nick) + ' \u00b7 ' : '') + (a.ok ? 'authorised until ' + acA(acDay(a.auth_to)) + ' (' + acA(a.days_left) + ' days)' : acA(a.err)) + '</span>' +
        '<button type="button" class="ac-btn" data-ac="again" data-v="' + acA(a.id) + '" data-l="' + acA(a.label) + '"' + (AC.busy ? ' disabled' : '') + '>Connect again</button>' +
        '<button type="button" class="ac-btn" data-ac="forget" data-v="' + acA(a.id) + '" data-l="' + acA(a.label) + '"' + (AC.busy ? ' disabled' : '') + '>Remove</button></div>';
    });
    if (S.app) {
      h += '<div class="ac-row"' + (L.length ? ' style="border-top:1px solid rgba(127,127,127,.18);padding-top:12px"' : '') + '><input class="ac-in" id="bc_label" maxlength="40" placeholder="Name for the account" value="' + acA(AC.form.label) + '">' +
        '<button type="button" class="ac-btn go" data-ac="connect"' + (AC.busy ? ' disabled' : '') + '>' + (AC.busy === 'connect' ? 'Opening Alibaba\u2026' : 'Connect an account') + '</button></div>' +
        '<div class="ac-t" style="margin-top:8px">Alibaba opens. Sign in with our buyer account and press <b>Sign in And Authorize</b>; you are then brought back here.</div>' +
        '<details class="ac-i" id="bcPasteBox"><summary>\u24d8 Alibaba did not bring you back here?</summary><div class="ac-t" style="margin-top:6px">Copy the whole address of the page it left you on and paste it here, within 30 minutes.</div>' +
        '<div class="ac-row"><input class="ac-in" id="bc_code" autocomplete="off" placeholder="https://\u2026?code=\u2026"><button type="button" class="ac-btn" data-ac="paste"' + (AC.busy ? ' disabled' : '') + '>Finish the connection</button></div></details>';
    } else { h += '<div class="ac-t">Opens when the App Secret is stored.</div>'; }
    h += '</div>';

    /* 3 — the test */
    h += '<div class="ac-card"><h5>3. Test</h5>';
    if (L.some(function (a) { return a.ok; })) {
      h += '<div class="ac-row"><input class="ac-in" id="bc_product" placeholder="Alibaba product link" value="' + acA(AC.form.product) + '"><input class="ac-in" id="bc_n" inputmode="numeric" placeholder="Pieces" title="How many pieces the delivery is worked out for" value="' + acA(AC.form.n) + '" style="flex:0 1 90px">' +
        '<button type="button" class="ac-btn go" data-ac="test"' + (AC.busy ? ' disabled' : '') + '>' + (AC.busy === 'test' ? 'Reading\u2026' : 'Read it') + '</button></div>' +
        '<div class="ac-t" style="margin-top:8px">Prices are in US dollars, as Alibaba sends them. Nothing is bought, and nothing Alibaba sends is stored.</div>' + (AC.testErr ? '<div class="ac-say bad">' + acA(AC.testErr) + '</div>' : '') + acTestHtml(AC.test);
    } else { h += '<div class="ac-t">Opens when an account is connected.</div>'; }
    h += '</div>' +
      '<details class="ac-i"><summary>\u24d8 Rules of this page</summary><ul>' +
      '<li>The portal only reads from Alibaba: a product, its stock and the delivery to the UK. It cannot place, pay, change or cancel an order.</li>' +
      '<li>Goods prices are the same as on Alibaba\u2019s own page. Delivery is an estimate: on the day of the test it was the same on three of seven products and up to about 10% away on the other four.</li>' +
      '<li>What Alibaba sends is shown and then gone. Alibaba\u2019s agreement asks for written approval before its data is stored.</li>' +
      '<li>The App Secret and the permission are stored sealed in the Engine. No page shows them again.</li>' +
      '<li>While the app stands on Test at Alibaba, a permission lasts 7 days. The Engine renews it inside those days by itself and rings Management before it ends.</li>' +
      '<li>Remove deletes the permission from the portal. The Alibaba account itself is not touched.</li></ul></details>';
    host.innerHTML = h;
  }

  function bcMoney(v, cur) { return v == null ? '\u2014' : (cur === 'GBP' ? '\u00a3' : cur === 'USD' ? '$' : cur ? acA(cur) + ' ' : '') + Number(v).toFixed(2); }
  function acTestHtml(T) {
    if (!T) { return ''; }
    var h = '', P = T.product, stock = {};
    (T.stock || []).forEach(function (s) { stock[s.sku_id] = s.open || stock[s.sku_id] === 'no limit' ? 'no limit' : (stock[s.sku_id] || 0) + (s.n || 0); });
    if (P) {
      var list = (P.skus || []).slice(0, 12);
      h += '<div class="ac-res">' + (/^https:/.test(P.img || '') ? '<img src="' + acA(P.img) + '" alt="">' : '') + '<div class="ac-t" style="min-width:0"><b>' + acA(P.title || P.id) + '</b><br>' +
        [P.state === 'PRODUCT_ONLINE' ? 'on sale' : P.state, P.min != null ? 'smallest order ' + P.min : '', P.days != null ? 'sent within ' + P.days + ' days' : '', P.supplier].filter(Boolean).map(acA).join(' \u00b7 ') +
        list.map(function (s) {
          return '<br>' + acA(s.name || s.sku_id) + (s.price != null ? ': <b>' + bcMoney(s.price, s.cur) + '</b>' : '') + (stock[s.sku_id] != null ? ' \u00b7 ' + acA(stock[s.sku_id]) + (stock[s.sku_id] === 'no limit' ? ' set on stock' : ' in stock') : '') +
            (s.steps || []).map(function (q) { return ' \u00b7 ' + acA(q.from) + (q.to ? '\u2013' + acA(q.to) : '+') + ' pieces <b>' + bcMoney(q.price, q.cur) + '</b>'; }).join('');
        }).join('') + ((P.skus || []).length > 12 ? '<br>and ' + (P.skus.length - 12) + ' more options' : '') + '</div></div>';
    }
    if (T.delivery) {
      h += '<div class="ac-t" style="margin-top:12px"><b>To the UK, ' + acA(T.n) + (T.n === 1 ? ' piece' : ' pieces') + '</b>' + (T.delivery.length ? T.delivery.slice(0, 8).map(function (d) { return '<br>' + acA(d.company) + ' \u00b7 <b>' + bcMoney(d.fee, d.cur) + '</b>' + (d.days ? ' \u00b7 ' + acA(d.days) + ' days' : '') + (d.from ? ' \u00b7 from ' + acA(d.from) : ''); }).join('') : '<br>No delivery to the UK was offered.') + '</div>';
    }
    if ((T.notes || []).length) { h += '<div class="ac-say bad">' + T.notes.map(acA).join('<br>') + '</div>'; }
    var raw = T.raw || {};
    if (Object.keys(raw).length) { h += '<details class="ac-i"><summary>\u24d8 Exactly what Alibaba sent</summary>' + Object.keys(raw).map(function (k) { return '<div style="margin-top:8px;font-weight:800">' + acA(k) + '</div><pre>' + acA(raw[k]) + '</pre>'; }).join('') + '</details>'; }
    return h;
  }

  function acFinish(code) {
    AC.busy = 'finish'; AC.msg = ''; AC.bad = ''; acPaint();
    return api('abbConnectFinish', { code: code }).then(function (d) {
      var a = (d && d.account) || {};
      AC.msg = d && d.other ? 'You signed in to a different Alibaba account than the one on that row. It was saved as its own row: ' + a.label + '.' : a.label + ' is connected until ' + acDay(a.auth_to) + '.';
      AC.form.label = 'M98M';
    }, function (e) { AC.bad = acErr(e); }).then(function () { AC.busy = ''; return acLoad(); });
  }
  function acConnect(label, id) {
    AC.busy = 'connect'; AC.msg = ''; AC.bad = ''; acPaint();
    api('abbConnectUrl', { label: label, id: id || '' }).then(function (d) {
      if (!d || !/^https:\/\/openapi-auth\.alibaba\.com\//.test(d.url || '')) { throw new Error('the Engine sent no Alibaba address'); }
      location.href = d.url;
    }).catch(function (e) { AC.busy = ''; AC.bad = acErr(e); acPaint(); });
  }

  function acClick(ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest('[data-ac]') : null; if (!el || el.disabled) { return; }
    var act = el.getAttribute('data-ac'), v = el.getAttribute('data-v') || '', l = el.getAttribute('data-l') || '';
    acKeep();
    if (act === 'reload') { AC.st = null; AC.err = ''; acPaint(); acLoad(); return; }
    if (act === 'editkey') { AC.editKey = true; acPaint(); return; }
    if (act === 'nokey') { AC.editKey = false; acPaint(); return; }
    if (act === 'savekey') {
      var k = $('bc_key').value.trim(), s = $('bc_secret').value.trim();
      if (!k || !s) { AC.bad = 'Both boxes are needed: the AppKey and the App Secret.'; AC.msg = ''; acPaint(); return; }
      AC.busy = 'key'; AC.msg = ''; AC.bad = ''; acPaint();
      api('abbKeysSave', { app_key: k, app_secret: s }).then(function () { AC.editKey = false; AC.msg = 'Alibaba accepted the App Secret and it is stored.'; }, function (e) { AC.bad = acErr(e); }).then(function () { AC.busy = ''; return acLoad(); });
      return;
    }
    if (act === 'connect') { if (!AC.form.label.trim()) { AC.bad = 'Give the Alibaba account a name first.'; AC.msg = ''; acPaint(); return; } acConnect(AC.form.label.trim(), ''); return; }
    if (act === 'again') { acConnect(l, v); return; }
    if (act === 'forget') {
      if (!window.confirm('Remove ' + l + ' from the portal? Alibaba can then no longer be read until it is connected again.')) { return; }
      AC.busy = 'forget'; AC.msg = ''; AC.bad = ''; acPaint();
      api('abbForget', { id: v }).then(function () { AC.msg = l + ' was removed.'; }, function (e) { AC.bad = acErr(e); }).then(function () { AC.busy = ''; return acLoad(); });
      return;
    }
    if (act === 'paste') { var c = $('bc_code').value.trim(); if (c) { acFinish(c); } return; }
    if (act === 'test') {
      if (!AC.form.product.trim()) { AC.testErr = 'Put in an Alibaba product link.'; acPaint(); return; }
      AC.busy = 'test'; AC.testErr = ''; AC.test = null; AC.msg = ''; AC.bad = ''; acPaint();
      api('abbTest', { product: AC.form.product.trim(), n: AC.form.n.trim() }).then(function (d) { AC.test = d; }, function (e) { AC.testErr = acErr(e); }).then(function () { AC.busy = ''; acPaint(); });
    }
  }

  VIEWS.alibabaConnect = {
    label: 'Alibaba connection',
    icon: '<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 0 1 0 10h-2"/><line x1="8" y1="12" x2="16" y2="12"/>',
    roles: ['Management'],
    order: 7.46,
    render: function () {
      return '<div id="bcRoot"><div class="hgroup enter d1" style="flex-wrap:wrap"><h1>Alibaba <span class="goldtext">connection</span></h1>' +
        '<span class="sub">our own Alibaba app \u00b7 products, stock and UK delivery read straight from Alibaba</span></div>' +
        '<div id="bcBody"><div class="spinner" style="margin:30px auto"></div></div></div>';
    },
    init: function () {
      var root = $('bcRoot'); if (!root) { return; }
      root.onclick = acClick;
      AC.st = null; AC.err = ''; AC.msg = ''; AC.bad = ''; AC.busy = ''; AC.test = null; AC.testErr = ''; AC.editKey = false;
      var code = ''; try { code = sessionStorage.getItem('m98m:abbcode') || ''; sessionStorage.removeItem('m98m:abbcode'); } catch (e) { code = ''; }
      acLoad().then(function () { if (code && $('bcRoot')) { acFinish(code); } });
    }
  };
})();

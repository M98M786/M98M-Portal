/* M98M Portal — AliExpress connection.
 * 28 Dec 2026 (owner: the AliExpress API is approved, "integrate it with the portal").
 * Three steps on one page: the App Secret is stored once (it goes straight to the Engine, which seals it and never
 * sends it back), each AliExpress buying account is authorised by the person who can sign in to it, and a test box
 * reads one product and one order. The page only reads from AliExpress; it has no button that places an order
 * (orders by hand, Method 1: aeOrdPlan / aeOrdPlace / aeOrdCheck / aeOrdSettle in the Engine, 29 Dec 2026).
 * AliExpress comes back to the portal's front address with ?code=…; src/shell.html lifts the code out of the address at
 * once, keeps it for this tab only and opens this page, which hands it to the Engine.
 * Engine: aeStatus · aeKeysSave · aeConnectUrl · aeConnectFinish · aeForget · aeTest. */
(function () {
  'use strict';

  var AC = { st: null, err: '', msg: '', bad: '', busy: '', test: null, testErr: '', editKey: false, form: { label: '', product: '', order: '' } };

  VIEW_CSS.push(
    '.ac-card{border:1px solid var(--gold-line);border-radius:14px;padding:14px 16px;background:var(--panel);margin:12px 0;min-width:0}' +
    '.ac-card h5{margin:0 0 8px;font-size:14px;font-weight:800;color:var(--text);display:flex;gap:8px;align-items:center;flex-wrap:wrap}' +
    '.ac-pill{font-size:10.5px;font-weight:800;border-radius:7px;padding:2px 8px;border:1px solid rgba(127,127,127,.4);color:var(--text-2)}' +
    '.ac-pill.ok{border-color:var(--ok);color:var(--ok)}.ac-pill.no{border-color:var(--warn);color:var(--warn)}.ac-pill.bad{border-color:var(--bad);color:var(--bad)}' +
    '.ac-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}' +
    '.ac-in{padding:8px 11px;border-radius:9px;border:1px solid rgba(127,127,127,.4);background:transparent;color:var(--text);font-size:13px;min-width:0;flex:1 1 220px;max-width:460px}' +
    '.ac-btn{padding:8px 14px;border-radius:9px;border:1px solid rgba(127,127,127,.4);background:transparent;color:var(--text-2);font-weight:800;font-size:12px;cursor:pointer}' +
    '.ac-btn:hover{color:var(--text);border-color:var(--gold-a)}.ac-btn[disabled]{opacity:.45;cursor:not-allowed}' +
    '.ac-btn.go{border-color:var(--gold-a);color:var(--gold-ink);background:linear-gradient(180deg,var(--gold-a),var(--gold-b))}' +
    '.ac-t{font-size:12px;color:var(--text-2);font-weight:600;line-height:1.55}.ac-t b{color:var(--text)}' +
    '.ac-acct{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;padding:9px 0;border-top:1px solid rgba(127,127,127,.18);font-size:12.5px;color:var(--text)}' +
    '.ac-acct .n{font-weight:800;min-width:130px}.ac-acct .s{color:var(--text-2);font-weight:600;flex:1 1 220px;min-width:0;overflow-wrap:anywhere}' +
    '.ac-say{border:1px solid var(--ok);border-radius:10px;padding:9px 12px;font-size:12.5px;font-weight:700;color:var(--text);margin:10px 0}.ac-say.bad{border-color:var(--bad)}' +
    '.ac-i{font-size:11.5px;color:var(--text-2);line-height:1.55;margin-top:10px}.ac-i summary{cursor:pointer;font-weight:700;list-style:none}.ac-i summary::-webkit-details-marker{display:none}' +
    '.ac-i ul{margin:6px 0 0;padding-left:18px}.ac-i li{margin:3px 0}.ac-i pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:10.5px;max-height:260px;overflow:auto;border:1px solid rgba(127,127,127,.25);border-radius:8px;padding:8px}' +
    '.ac-res{display:flex;gap:12px;align-items:flex-start;margin-top:12px;min-width:0}.ac-res img{flex:0 0 72px;width:72px;height:72px;border-radius:10px;object-fit:cover;border:1px solid rgba(127,127,127,.25)}'
  );

  function acA(v) { return esc(v == null ? '' : v); }
  function acDay(iso) {
    var t = typeof iso === 'number' ? iso : Date.parse(iso || ''); if (!t) { return ''; }
    try { return new Date(t).toLocaleDateString('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; }
  }
  function acErr(e) { return String((e && e.message) || 'no answer'); }
  function acMoney(v, cur) { return v == null ? '\u2014' : (cur && cur !== 'GBP' ? cur + ' ' : '\u00a3') + Number(v).toFixed(2); }
  function acKeep() { ['label', 'product', 'order'].forEach(function (k) { var el = $('ac_' + k); if (el) { AC.form[k] = el.value; } }); }

  function acLoad() {
    return api('aeStatus', {}).then(function (d) { AC.st = d || {}; AC.err = ''; }, function (e) { AC.err = acErr(e); }).then(acPaint);
  }

  function acPaint() {
    var host = $('acBody'); if (!host) { return; }
    var S = AC.st, h = '';
    if (AC.err && !S) { host.innerHTML = '<div class="ac-say bad">The page could not be opened: ' + acA(AC.err) + ' <button type="button" class="ac-btn" data-ac="reload">Try again</button></div>'; return; }
    if (!S) { host.innerHTML = '<div class="spinner" style="margin:30px auto"></div>'; return; }
    if (AC.busy === 'finish') { h += '<div class="ac-say"><span class="spinner" style="width:15px;height:15px;display:inline-block;vertical-align:middle;margin-right:8px"></span>AliExpress said yes. Saving the connection\u2026</div>'; }
    if (AC.msg) { h += '<div class="ac-say">' + acA(AC.msg) + '</div>'; }
    if (AC.bad) { h += '<div class="ac-say bad">' + acA(AC.bad) + '</div>'; }

    /* 1 — the app's key */
    h += '<div class="ac-card"><h5>1. App Secret ' + (S.app ? '<span class="ac-pill ok">Stored</span>' : '<span class="ac-pill no">Not stored yet</span>') + '</h5>';
    if (S.app && !AC.editKey) {
      h += '<div class="ac-t">AppKey <b>' + acA(S.app.key) + '</b> \u00b7 stored ' + acA(acDay(S.app.at)) + '. The secret cannot be read back by anyone.</div><div class="ac-row"><button type="button" class="ac-btn" data-ac="editkey">Replace it</button></div>';
    } else {
      h += (S.app_lost ? '<div class="ac-t"><b>The stored secret can no longer be opened</b> (the Engine\u2019s own key was changed). Store it again.</div>' : '') +
        '<div class="ac-t">On AliExpress, open the app\u2019s <b>App Overview</b> page, press <b>View</b> beside App Secret, copy it and paste it here.</div>' +
        '<div class="ac-row"><input class="ac-in" id="ac_key" inputmode="numeric" autocomplete="off" placeholder="AppKey (the short number)" value="' + acA(S.app ? S.app.key : '') + '" style="flex:0 1 200px">' +
        '<input class="ac-in" id="ac_secret" type="password" autocomplete="new-password" spellcheck="false" placeholder="App Secret">' +
        '<button type="button" class="ac-btn go" data-ac="savekey"' + (AC.busy ? ' disabled' : '') + '>' + (AC.busy === 'key' ? 'Checking with AliExpress\u2026' : 'Check and store') + '</button>' +
        (S.app ? '<button type="button" class="ac-btn" data-ac="nokey">Leave it as it is</button>' : '') + '</div>';
    }
    h += '</div>';

    /* 2 — the buying accounts */
    var L = S.accounts || [];
    h += '<div class="ac-card"><h5>2. AliExpress buying accounts <span class="ac-pill' + (L.length ? ' ok' : ' no') + '">' + L.length + ' connected</span></h5>';
    L.forEach(function (a) {
      h += '<div class="ac-acct"><span class="n">' + acA(a.label) + '</span><span class="ac-pill ' + (a.ok ? 'ok' : 'bad') + '">' + (a.ok ? 'Working' : 'Stopped') + '</span>' +
        '<span class="s">' + (a.nick ? acA(a.nick) + ' \u00b7 ' : '') + (a.ok ? 'authorised until ' + acA(acDay(a.auth_to)) + ' (' + acA(a.days_left) + ' days)' : acA(a.err)) + '</span>' +
        '<button type="button" class="ac-btn" data-ac="again" data-v="' + acA(a.id) + '" data-l="' + acA(a.label) + '"' + (AC.busy ? ' disabled' : '') + '>Connect again</button>' +
        '<button type="button" class="ac-btn" data-ac="forget" data-v="' + acA(a.id) + '" data-l="' + acA(a.label) + '"' + (AC.busy ? ' disabled' : '') + '>Remove</button></div>';
    });
    if (S.app) {
      h += '<div class="ac-row"' + (L.length ? ' style="border-top:1px solid rgba(127,127,127,.18);padding-top:12px"' : '') + '><input class="ac-in" id="ac_label" maxlength="40" placeholder="Name for the account, e.g. Sadia" value="' + acA(AC.form.label) + '">' +
        '<button type="button" class="ac-btn go" data-ac="connect"' + (AC.busy ? ' disabled' : '') + '>' + (AC.busy === 'connect' ? 'Opening AliExpress\u2026' : 'Connect an account') + '</button></div>' +
        '<div class="ac-t" style="margin-top:8px">AliExpress opens. Sign in with that buying account and press <b>Authorise</b>; you are then brought back here.</div>' +
        '<details class="ac-i" id="acPasteBox"><summary>\u24d8 AliExpress did not bring you back here?</summary><div class="ac-t" style="margin-top:6px">Copy the whole address of the page it left you on and paste it here, within 30 minutes.</div>' +
        '<div class="ac-row"><input class="ac-in" id="ac_code" autocomplete="off" placeholder="https://\u2026?code=\u2026"><button type="button" class="ac-btn" data-ac="paste"' + (AC.busy ? ' disabled' : '') + '>Finish the connection</button></div></details>';
    } else { h += '<div class="ac-t">Opens when the App Secret is stored.</div>'; }
    h += '</div>';

    /* 3 — the test */
    h += '<div class="ac-card"><h5>3. Test</h5>';
    if (L.some(function (a) { return a.ok; })) {
      h += '<div class="ac-row"><input class="ac-in" id="ac_product" placeholder="AliExpress product link" value="' + acA(AC.form.product) + '"><input class="ac-in" id="ac_order" inputmode="numeric" placeholder="AliExpress order number" value="' + acA(AC.form.order) + '">' +
        '<button type="button" class="ac-btn go" data-ac="test"' + (AC.busy ? ' disabled' : '') + '>' + (AC.busy === 'test' ? 'Reading\u2026' : 'Read them') + '</button></div>' +
        '<div class="ac-t" style="margin-top:8px">Fill one or both. Nothing is bought.</div>' + (AC.testErr ? '<div class="ac-say bad">' + acA(AC.testErr) + '</div>' : '') + acTestHtml(AC.test);
    } else { h += '<div class="ac-t">Opens when an account is connected.</div>'; }
    h += '</div>' +
      '<details class="ac-i"><summary>\u24d8 Rules of this page</summary><ul>' +
      '<li>The portal only reads from AliExpress: product, UK delivery, order and tracking. Nothing on this page places an order. Management can have one order at a time placed by hand, unpaid; nothing is ever paid, changed or cancelled from the portal.</li>' +
      '<li>The App Secret and every account\u2019s permission are stored sealed in the Engine. No page shows them again.</li>' +
      '<li>AliExpress lets an account stay connected for 60 days from the day you press Authorise. The Engine rings Management 7 days before that ends, and again on the last day.</li>' +
      '<li>In between, the Engine renews the connection by itself.</li>' +
      '<li>An order can only be read through the AliExpress account that placed it, so connect every account the team buys with.</li>' +
      '<li>Remove deletes the account\u2019s permission from the portal. The AliExpress account itself is not touched.</li></ul></details>';
    host.innerHTML = h;
  }

  function acTestHtml(T) {
    if (!T) { return ''; }
    var h = '', P = T.product, O = T.order;
    if (P) {
      var list = (P.skus || []).slice(0, 12);
      h += '<div class="ac-res">' + (/^https:/.test(P.img || '') ? '<img src="' + acA(P.img) + '" alt="">' : '') + '<div class="ac-t" style="min-width:0"><b>' + acA(P.title || P.id) + '</b><br>' +
        [P.state, P.sold !== '' ? P.sold + ' sold' : '', P.rating != null ? P.rating + ' stars' : '', P.store].filter(Boolean).map(acA).join(' \u00b7 ') +
        list.map(function (s) { return '<br>' + acA(s.name || s.sku_id) + ': <b>' + acMoney(s.price, s.cur) + '</b>' + (s.stock != null ? ' \u00b7 ' + acA(s.stock) + ' in stock' : ''); }).join('') +
        ((P.skus || []).length > 12 ? '<br>and ' + (P.skus.length - 12) + ' more options' : '') +
        (T.delivery ? (T.delivery.length ? T.delivery.map(function (d) { return '<br>To the UK: ' + acA(d.company || d.code) + ' \u00b7 <b>' + (d.free ? 'free' : acA(d.fee_text || acMoney(d.fee, d.cur))) + '</b>' + (d.min != null ? ' \u00b7 ' + acA(d.min) + '\u2013' + acA(d.max) + ' days' : '') + (d.from ? ' \u00b7 from ' + acA(d.from) : ''); }).join('') : '<br>No delivery to the UK was offered.') : '') + '</div></div>';
    }
    if (O) {
      h += '<div class="ac-t" style="margin-top:12px"><b>Order read through ' + acA(O.by) + '</b>: ' + [O.status, O.logistics, O.paid, O.store].filter(Boolean).map(acA).join(' \u00b7 ') +
        (O.items || []).map(function (i) { return '<br>' + acA(i.n || 1) + ' \u00d7 ' + acA(i.name || i.product) + (i.price ? ' \u00b7 ' + acA(i.price) : ''); }).join('') + '</div>';
    }
    (T.tracking || []).forEach(function (t) {
      h += '<div class="ac-t" style="margin-top:10px"><b>Tracking ' + acA(t.no) + '</b>' + (t.carrier ? ' \u00b7 ' + acA(t.carrier) : '') + (t.eta ? ' \u00b7 expected ' + acA(acDay(t.eta)) : '') +
        (t.nodes || []).slice(0, 5).map(function (n) { return '<br>' + acA(acDay(n.at)) + ' \u00b7 ' + acA(n.what); }).join('') + '</div>';
    });
    if ((T.notes || []).length) { h += '<div class="ac-say bad">' + T.notes.map(acA).join('<br>') + '</div>'; }
    var raw = T.raw || {};
    if (Object.keys(raw).length) { h += '<details class="ac-i"><summary>\u24d8 Exactly what AliExpress sent</summary>' + Object.keys(raw).map(function (k) { return '<div style="margin-top:8px;font-weight:800">' + acA(k) + '</div><pre>' + acA(raw[k]) + '</pre>'; }).join('') + '</details>'; }
    return h;
  }

  function acFinish(code) {
    AC.busy = 'finish'; AC.msg = ''; AC.bad = ''; acPaint();
    return api('aeConnectFinish', { code: code }).then(function (d) {
      var a = (d && d.account) || {};
      AC.msg = d && d.other ? 'You signed in to a different AliExpress account than the one on that row. It was saved as its own row: ' + a.label + '.' : a.label + ' is connected until ' + acDay(a.auth_to) + '.';
      AC.form.label = '';
    }, function (e) { AC.bad = acErr(e); }).then(function () { AC.busy = ''; return acLoad(); });
  }
  function acConnect(label, id) {
    AC.busy = 'connect'; AC.msg = ''; AC.bad = ''; acPaint();
    api('aeConnectUrl', { label: label, id: id || '' }).then(function (d) {
      if (!d || !/^https:\/\/api-sg\.aliexpress\.com\//.test(d.url || '')) { throw new Error('the Engine sent no AliExpress address'); }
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
      var k = $('ac_key').value.trim(), s = $('ac_secret').value.trim();
      if (!k || !s) { AC.bad = 'Both boxes are needed: the AppKey and the App Secret.'; AC.msg = ''; acPaint(); return; }
      AC.busy = 'key'; AC.msg = ''; AC.bad = ''; acPaint();
      api('aeKeysSave', { app_key: k, app_secret: s }).then(function () { AC.editKey = false; AC.msg = 'AliExpress accepted the App Secret and it is stored.'; }, function (e) { AC.bad = acErr(e); }).then(function () { AC.busy = ''; return acLoad(); });
      return;
    }
    if (act === 'connect') { if (!AC.form.label.trim()) { AC.bad = 'Give the AliExpress account a name first.'; AC.msg = ''; acPaint(); return; } acConnect(AC.form.label.trim(), ''); return; }
    if (act === 'again') { acConnect(l, v); return; }
    if (act === 'forget') {
      if (!window.confirm('Remove ' + l + ' from the portal? Its orders and tracking can then no longer be read until it is connected again.')) { return; }
      AC.busy = 'forget'; AC.msg = ''; AC.bad = ''; acPaint();
      api('aeForget', { id: v }).then(function () { AC.msg = l + ' was removed.'; }, function (e) { AC.bad = acErr(e); }).then(function () { AC.busy = ''; return acLoad(); });
      return;
    }
    if (act === 'paste') { var c = $('ac_code').value.trim(); if (c) { acFinish(c); } return; }
    if (act === 'test') {
      if (!AC.form.product.trim() && !AC.form.order.trim()) { AC.testErr = 'Put in a product link or an order number.'; acPaint(); return; }
      AC.busy = 'test'; AC.testErr = ''; AC.test = null; AC.msg = ''; AC.bad = ''; acPaint();
      api('aeTest', { product: AC.form.product.trim(), order: AC.form.order.trim() }).then(function (d) { AC.test = d; }, function (e) { AC.testErr = acErr(e); }).then(function () { AC.busy = ''; acPaint(); });
    }
  }

  VIEWS.aliConnect = {
    label: 'AliExpress connection',
    icon: '<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 0 1 0 10h-2"/><line x1="8" y1="12" x2="16" y2="12"/>',
    roles: ['Management'],
    order: 7.45,
    render: function () {
      return '<div id="acRoot"><div class="hgroup enter d1" style="flex-wrap:wrap"><h1>AliExpress <span class="goldtext">connection</span></h1>' +
        '<span class="sub">our own AliExpress app \u00b7 products, UK delivery, orders and tracking read straight from AliExpress</span></div>' +
        '<div id="acBody"><div class="spinner" style="margin:30px auto"></div></div></div>';
    },
    init: function () {
      var root = $('acRoot'); if (!root) { return; }
      root.onclick = acClick;
      AC.st = null; AC.err = ''; AC.msg = ''; AC.bad = ''; AC.busy = ''; AC.test = null; AC.testErr = ''; AC.editKey = false;
      var code = ''; try { code = sessionStorage.getItem('m98m:aecode') || ''; sessionStorage.removeItem('m98m:aecode'); } catch (e) { code = ''; }
      acLoad().then(function () { if (code && $('acRoot')) { acFinish(code); } });
    }
  };
})();

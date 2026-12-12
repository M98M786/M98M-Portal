/* 11 Dec 2026 (owner): "no message to a buyer may come back failed".
   eBay's API refuses a few buyers on every door (16202 / 20965) while Seller Hub's website still reaches them. Those
   messages are never dropped: the Engine keeps them (msg_held) with their words and the Seller Hub order link. This box
   shows them on the Tracking and Customer Service pages. One press copies the words and opens the order in Seller Hub
   (Contact buyer, paste, send); "Sent" closes it here and marks the tracking row / the enquiry as sent. */
(function () {
  var HM = { data: null, busy: false, open: false };
  function hmEsc(s) { return (typeof esc === 'function') ? esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hmWhen(iso) { try { return new Date(iso).toLocaleString('en-GB', { timeZone: 'Europe/London', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return String(iso || '').slice(0, 16); } }
  function hmCopy(v) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(v); return; } } catch (e) {}
    try { var ta = document.createElement('textarea'); ta.value = v; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); } catch (e) {}
  }
  var CSS = '.hm-box{border:1px solid var(--gold-line,#5a4a2a);border-radius:12px;margin:0 0 14px;background:var(--panel,#1d1b17)}' +
    '.hm-box>summary{list-style:none;cursor:pointer;display:flex;gap:10px;align-items:center;padding:10px 14px;font-size:13px}.hm-box>summary::-webkit-details-marker{display:none}' +
    '.hm-box .hm-car{width:10px;color:var(--text-2,#aaa)}.hm-box .hm-open{margin-left:auto;font-size:11.5px;color:var(--gold,#d4a94a);white-space:nowrap}.hm-box .t{font-weight:800}.hm-box .n{color:var(--text-2,#aaa)}.hm-box .n b{color:var(--bad,#e5533d)}.hm-box .ok0{color:var(--ok,#3fb950)}' +
    '.hm-list{padding:0 14px 12px}.hm-row{border-top:1px solid var(--gold-line,#3a3326);padding:10px 0;display:grid;grid-template-columns:minmax(180px,1fr) minmax(240px,2.4fr) auto;gap:12px;align-items:start;font-size:12.5px}' +
    '@media(max-width:900px){.hm-row{grid-template-columns:1fr}}.hm-row .who b{font-size:13px}.hm-row .mute{color:var(--text-2,#aaa);font-size:11.5px}' +
    '.hm-row .msg{white-space:pre-wrap;max-height:110px;overflow:auto;background:rgba(255,255,255,.03);border-radius:8px;padding:6px 8px;font-size:12px}' +
    '.hm-act{display:flex;flex-direction:column;gap:6px;min-width:170px}.hm-act button{cursor:pointer;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:700;border:1px solid var(--gold-line,#5a4a2a);background:transparent;color:var(--text,#eee)}' +
    '.hm-act button.go{background:#1f6feb;border-color:#1f6feb;color:#fff}.hm-act button.done{border-color:var(--ok,#3fb950);color:var(--ok,#3fb950)}.hm-act button.x{opacity:.7}';
  function hmStyle() { if (document.getElementById('hmCss')) return; var st = document.createElement('style'); st.id = 'hmCss'; st.textContent = CSS; document.head.appendChild(st); }
  function hmPaint(el) {
    if (!el) return;
    var d = HM.data;
    if (!d) { el.innerHTML = ''; return; }
    /* 12 Dec (owner): each page shows only its own — Tracking the tracking-page messages, Customer Service the CS replies
       (data-hm-src on the mount); before, both boxes listed every held message, so each one showed twice */
    var only = el.getAttribute('data-hm-src') || '';
    var held = (d.held || []).filter(function (r) { return !only || r.src === only; });
    /* 12 Dec (owner): the box stays folded to ONE line — how many wait and why — and opens on a press; the open/closed
       state is kept through the 2-minute refreshes */
    var cut = held.filter(function (r) { return /cut off while sending/.test(r.why || ''); }).length, other = held.length - cut;
    var parts = [];
    if (cut) parts.push(cut + ' cut off mid-send (look in Seller Hub first)');
    if (other) parts.push(other + ' refused by eBay (send from Seller Hub)');
    var h = '<details class="hm-box"' + (HM.open && held.length ? ' open' : '') + '><summary><span class="hm-car">' + (held.length ? (HM.open ? '▾' : '▸') : '') + '</span><span class="t">Held for Seller Hub' + (only === 'cs' ? ' · customer service replies' : only === 'tracking' ? ' · tracking messages' : '') + '</span>' +
      (held.length ? '<span class="n"><b>' + held.length + '</b> message' + (held.length === 1 ? '' : 's') + ' waiting — ' + parts.join(' · ') + ' · nothing is lost</span><span class="hm-open">' + (HM.open ? 'press to fold' : 'press to see them') + '</span>' : '<span class="n ok0">nothing waiting — every message went</span>') + '</summary>';
    if (held.length) {
      h += '<div class="hm-list">';
      held.forEach(function (r) {
        h += '<div class="hm-row" data-hmid="' + r.id + '"><div class="who"><b>' + hmEsc(r.buyer) + '</b><div class="mute">' + hmEsc(r.account) + (r.order_id ? ' · order ' + hmEsc(r.order_id) : '') + '</div>' +
          '<div class="mute">held ' + hmEsc(hmWhen(r.at)) + (r.by ? ' · ' + hmEsc(String(r.by).split('@')[0]) : '') + '</div></div>' +
          '<div><div class="msg">' + hmEsc(r.text) + '</div><div class="mute" style="margin-top:4px">' + hmEsc(r.why || '') + '</div></div>' +
          '<div class="hm-act"><button type="button" class="go" data-hmgo="' + r.id + '">Copy message &amp; open order</button>' +
          '<button type="button" class="done" data-hmdone="' + r.id + '">Sent from Seller Hub ✓</button><button type="button" class="x" data-hmdrop="' + r.id + '">Not needed</button></div></div>';
      });
      h += '<div class="mute" style="padding-top:8px;font-size:11.5px;color:var(--text-2,#aaa)">On the eBay order page press <b>Contact buyer</b>, paste (Ctrl+V) and send, then press <b>Sent from Seller Hub</b> here. The tracking row or enquiry is then marked sent.</div></div>';
    }
    h += '</details>';
    el.innerHTML = h;
  }
  function hmLoad(el) {
    if (HM.busy || typeof api !== 'function') return;
    HM.busy = true;
    api('heldMsgList', {}).then(function (d) { HM.busy = false; HM.data = d; hmPaint(el); })['catch'](function () { HM.busy = false; });
  }
  function hmClick(ev, el) {
    var t = ev.target.closest('[data-hmgo],[data-hmdone],[data-hmdrop]');
    if (!t) return false;
    ev.stopPropagation();
    var id = Number(t.getAttribute('data-hmgo') || t.getAttribute('data-hmdone') || t.getAttribute('data-hmdrop'));
    var r = ((HM.data && HM.data.held) || []).filter(function (x) { return x.id === id; })[0];
    if (!r) return true;
    if (t.hasAttribute('data-hmgo')) { hmCopy(r.text); window.open(r.link, '_blank', 'noopener'); t.textContent = 'Copied — paste in Contact buyer'; return true; }
    var drop = t.hasAttribute('data-hmdrop');
    if (drop && !window.confirm('Take this message off the list without sending it?')) return true;
    t.disabled = true; t.textContent = '…';
    api('heldMsgDone', { id: id, how: drop ? 'drop' : 'sent' }).then(function () { HM.data.held = HM.data.held.filter(function (x) { return x.id !== id; }); hmPaint(el); })['catch'](function (e) { t.disabled = false; t.textContent = String((e && e.message) || e); });
    return true;
  }
  /* mount(el): fills el and keeps it current every 2 minutes while el is on the page */
  window.HeldMsgs = {
    mount: function (el) {
      if (!el) return;
      hmStyle();
      if (!el.__hm) {
        el.__hm = 1;
        el.addEventListener('click', function (ev) { hmClick(ev, el); });
        el.addEventListener('toggle', function (ev) { var dt = ev.target; if (!dt || !dt.classList || !dt.classList.contains('hm-box')) return; if (HM.open !== dt.open) { HM.open = dt.open; hmPaint(el); } }, true);
      }
      hmPaint(el); hmLoad(el);
      var tick = setInterval(function () { if (!document.body.contains(el)) { clearInterval(tick); return; } hmLoad(el); }, 120000);
    },
    refresh: function () { var els = document.querySelectorAll('[data-hm-mount]'); for (var i = 0; i < els.length; i++) hmLoad(els[i]); },
  };
})();

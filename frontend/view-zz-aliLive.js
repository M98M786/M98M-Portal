/* view-zz-aliLive.js — 28 Dec 2026 (owner: "wherever AliExpress data stands in the portal it comes from this one source").
 * Beside every AliExpress PRODUCT link on any page stands what AliExpress says about it now: price, sold out, gone, does it come
 * to the UK. One place writes it (the Engine's ae_products, through the AliExpress connection), this file only shows it, so no
 * two pages can differ. A link is asked about when it comes on screen, never before. What AliExpress did not answer is left
 * blank, never guessed. */
(function () {
  'use strict';
  VIEW_CSS.push('.ael{display:inline-block;margin:0 0 0 6px;font-size:11px;font-weight:700;line-height:1.35;color:var(--text-3);white-space:normal;overflow-wrap:anywhere;max-width:100%;vertical-align:baseline}.tk-dt-links .ael{align-self:center;margin:0}.tk-dt-lnk{max-width:100%;overflow-wrap:anywhere}.tk-dt-row .v,.tk-dt-row .k{min-width:0;overflow-wrap:anywhere}.ael.no{color:var(--bad)}');
  var KNOWN = {}, ASK = {}, timer = 0, sending = false, SKIP = { huntIntel: 1, huntDesk: 1, aliConnect: 1, hunting: 1 };   /* 28 Dec: huntDesk is the dashboard's own address; its supplier cell is 155 px wide and already says the price */
  function key() { return String(location.hash || '').replace(/^#/, '').split(/[/?]/)[0]; }
  function pidOf(a) { var m = String(a.getAttribute('href') || '').match(/^https?:\/\/(?:[\w-]+\.)*aliexpress\.(?:com|us)\/(?:.*\/)?(?:item|i)\/(\d{8,20})/i); return m ? m[1] : ''; }
  function gbp(n) { return '£' + Number(n).toFixed(2); }
  function face(r) {
    if (!r) { return null; }
    var when = typeof fmtPkt === 'function' ? fmtPkt(r.at, true) : '';
    var tip = 'AliExpress' + (when ? ', read ' + when : '') + (r.title ? ' · ' + r.title : '') + (r.rating > 0 ? ' · ' + r.rating + '★' : '') + (r.sold_text ? ' · ' + r.sold_text + ' sold' : '');
    if (!r.on_sale) { return { t: 'not on AliExpress any more', no: 1, tip: tip }; }
    var p = r.price > 0 ? gbp(r.price) + (r.price_to > r.price ? '–' + gbp(r.price_to) : '') : '';
    if (r.stock === 0) { return { t: (p ? p + ' · ' : '') + 'sold out', no: 1, tip: tip }; }
    if (r.ship_uk === 0) { return { t: (p ? p + ' · ' : '') + 'not to the UK', no: 1, tip: tip }; }
    return { t: p + (r.ship_uk === 1 ? (r.ship > 0 ? ' + ' + gbp(r.ship) + ' delivery' : ' · free delivery') + (r.days ? ' · ' + r.days + ' days' : '') : ''), tip: tip };
  }
  function put(a, pid) {
    var f = face(KNOWN[pid]); if (!f || !f.t || !a.isConnected) { return; }
    var n = a.nextElementSibling; if (!n || !n.classList.contains('ael')) { n = document.createElement('span'); a.insertAdjacentElement('afterend', n); }
    n.className = 'ael' + (f.no ? ' no' : ''); n.textContent = f.t; n.title = f.tip;
  }
  function paint() { Array.prototype.forEach.call(document.querySelectorAll('a[data-ael]'), function (a) { put(a, a.getAttribute('data-ael')); }); }
  function send() {
    timer = 0; if (sending) { return; }
    var l = Object.keys(ASK).slice(0, 60); if (!l.length) { return; }
    l.forEach(function (p) { delete ASK[p]; }); sending = true;
    api('aeLive', { pids: l }).then(function (d) {
      Object.keys((d && d.items) || {}).forEach(function (p) { KNOWN[p] = d.items[p]; });
      ((d && d.waiting) || []).forEach(function (p) { if (document.querySelector('a[data-ael="' + p + '"]')) { ASK[p] = 1; } });
      paint();
    }).catch(function () { /* nothing is shown rather than a guess */ }).then(function () { sending = false; if (Object.keys(ASK).length && !timer) { timer = setTimeout(send, 400); } });
  }
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) { return; }
      io.unobserve(e.target); var p = e.target.getAttribute('data-ael');
      if (KNOWN[p]) { put(e.target, p); } else { ASK[p] = 1; if (!timer) { timer = setTimeout(send, 250); } }
    });
  }, { rootMargin: '120px' }) : null;
  function scan() {
    if (!io || SKIP[key()]) { return; }
    Array.prototype.forEach.call(document.querySelectorAll('a[href*="aliexpress."]:not([data-ael])'), function (a) {
      var p = pidOf(a); a.setAttribute('data-ael', p); if (p) { io.observe(a); }
    });
  }
  var wait = 0;
  function soon() { if (!wait) { wait = setTimeout(function () { wait = 0; scan(); }, 300); } }
  if ('MutationObserver' in window && document.body) { new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); soon(); }
})();

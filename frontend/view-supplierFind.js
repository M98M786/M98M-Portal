/* view-supplierFind.js — SUPPLIER LINKS, for the people who buy (owner, 29 Dec 2026):
 * "Order processors ke paas bhi aisa archive generate kar do — eBay ka title ya link daalein aur
 *  unhe suppliers ke link mil jayein. Keep in mind: SIRF supplier ke link dene hain, koi eBay link,
 *  koi data, koi previous archive kuch nahi. Taake unhe hunter se link na maangne pade."
 *
 * One box. Paste the eBay title, the item number or the eBay link; out come the supplier links for
 * that item and NOTHING else. The engine route (supplierLookup) decides what may leave — item
 * number, title, and up to three supplier links — so there is nothing else in the reply to leak,
 * whatever this page draws. CSS prefix `sf-` (shared-view-file law). */
(function () {
  var SF_ROLES = ['Order Processor', 'Management', 'Ops Head', 'Team Lead'];
  var SF = { q: '', data: null, err: '', busy: false, seq: 0 };

  VIEW_CSS.push(
    '.sf-wrap{max-width:860px}' +
    '.sf-box{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 6px}' +
    '.sf-in{flex:1 1 420px;padding:12px 14px;border-radius:10px;border:1px solid var(--gold-line-hi);background:var(--panel);color:var(--text);font:inherit;font-size:14px}' +
    '.sf-hint{font-size:11.5px;color:var(--text-3);font-weight:700;margin:0 0 14px;line-height:1.6}' +
    '.sf-card{border:1px solid var(--gold-line);border-radius:12px;padding:14px 16px;background:var(--panel-2);margin-bottom:10px}' +
    '.sf-t{font-weight:800;font-size:13.5px;margin-bottom:2px}' +
    '.sf-id{font-size:11px;color:var(--text-3);font-weight:700;letter-spacing:.03em}' +
    '.sf-links{display:flex;flex-direction:column;gap:7px;margin-top:11px}' +
    '.sf-l{display:flex;gap:9px;align-items:center;flex-wrap:wrap}' +
    '.sf-n{font-size:10.5px;font-weight:800;color:var(--text-3);min-width:74px;text-transform:uppercase;letter-spacing:.07em}' +
    '.sf-u{flex:1 1 300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}' +
    '.sf-copy{border:1px solid var(--gold-line);background:var(--panel);color:var(--text);border-radius:8px;padding:4px 10px;font:inherit;font-size:11px;font-weight:800;cursor:pointer}' +
    '.sf-none{color:var(--bad);font-weight:800;font-size:12px}' +
    '.sf-empty{padding:18px 0;color:var(--text-2);font-weight:700}'
  );

  function sfS(v) { return String(v == null ? '' : v).trim(); }

  VIEWS.supplierFind = {
    label: 'Supplier links',
    icon: '<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/><path d="M8 11h6M11 8v6"/>',
    roles: SF_ROLES,
    order: 3.45,
    render: function () {
      return '<div class="hgroup enter d1"><h1>Supplier <span class="goldtext">links</span></h1>' +
          '<span class="sub">paste the eBay title, the item number or the eBay link · you get the supplier links for that item, nothing else</span></div>' +
        '<div class="card enter d2"><div class="bd sf-wrap">' +
          '<div class="sf-box">' +
            '<input class="sf-in" id="sfQ" type="search" autocomplete="off" placeholder="e.g. 336966242409 · or the eBay link · or Interactive Cat Toy Ball…">' +
            '<button class="btn-gold" id="sfGo">Find</button></div>' +
          '<div class="sf-hint">No need to ask a hunter. Type an item number or paste the eBay link for the exact item; type a title to see the listings that match it.</div>' +
          '<div id="sfBody"></div>' +
        '</div></div>';
    },
    init: function () {
      var go = function () { SF.q = sfS(($('sfQ') || {}).value); sfLoad(); };
      var b = $('sfGo'); if (b) { b.onclick = go; }
      var q = $('sfQ');
      if (q) { q.value = SF.q; q.onkeydown = function (e) { if (e.key === 'Enter') { go(); } }; q.focus(); }
      if (SF.data || SF.err) { sfPaint(); }
    }
  };

  function sfLoad() {
    var box = $('sfBody'); if (!box) { return; }
    if (sfS(SF.q).length < 3) { SF.data = null; SF.err = 'Type at least three characters — an item number, an eBay link, or part of the title.'; sfPaint(); return; }
    var seq = ++SF.seq;
    SF.busy = true; box.innerHTML = '<div class="spinner"></div>';
    api('supplierLookup', { q: SF.q }).then(function (d) {
      if (seq !== SF.seq || !$('sfBody')) { return; }
      SF.data = d || {}; SF.err = ''; SF.busy = false; sfPaint();
    }).catch(function (e) {
      if (seq !== SF.seq || !$('sfBody')) { return; }
      if (typeof navGone === 'function' && navGone(e)) { return; }
      SF.data = null; SF.busy = false; SF.err = (e && e.message) || 'That could not be looked up.'; sfPaint();
    });
  }

  function sfPaint() {
    var box = $('sfBody'); if (!box) { return; }
    if (SF.err) { box.innerHTML = '<div class="sf-empty">' + esc(SF.err) + '</div>'; return; }
    var d = SF.data || {}, items = d.items || [];
    if (!items.length) {
      box.innerHTML = '<div class="sf-empty">Nothing matched “' + esc(sfS(d.q)) + '”. Try the item number from the order, or a shorter piece of the title.</div>';
      return;
    }
    var h = '<div class="sf-hint" style="margin:0 0 10px">' + items.length + ' item' + (items.length === 1 ? '' : 's') +
      ' matched by ' + esc(sfS(d.matched_by) || 'title') + '</div>';
    h += items.map(function (it) {
      var sup = it.suppliers || [];
      return '<div class="sf-card">' +
        '<div class="sf-t">' + esc(sfS(it.title) || '(no title on file)') + '</div>' +
        '<div class="sf-id">item ' + esc(sfS(it.item_id)) + '</div>' +
        (sup.length
          ? '<div class="sf-links">' + sup.map(function (u, i) {
              return '<div class="sf-l"><span class="sf-n">Supplier ' + (i + 1) + '</span>' +
                '<a class="sf-u" href="' + esc(safeUrl(u)) + '" target="_blank" rel="noopener noreferrer">' + esc(u) + '</a>' +
                '<button class="sf-copy" data-sf-copy="' + esc(u) + '">Copy</button></div>';
            }).join('') + '</div>'
          : '<div class="sf-links"><span class="sf-none">No supplier link on file for this item — ask the hunter who found it.</span></div>') +
        '</div>';
    }).join('');
    box.innerHTML = h;
    box.querySelectorAll('[data-sf-copy]').forEach(function (bt) {
      bt.onclick = function () {
        var txt = this.getAttribute('data-sf-copy') || '', me = this;
        var ok = function () { me.textContent = 'Copied ✓'; setTimeout(function () { me.textContent = 'Copy'; }, 1200); };
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(ok, function () { toast(txt); }); }
          else { toast(txt); }
        } catch (e) { toast(txt); }
      };
    });
  }
})();

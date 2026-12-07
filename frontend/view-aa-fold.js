/* view-aa-fold.js — 7 Dec 2026 (owner): retired sidebar pages live on INSIDE their host page as click-box
 * sections, so nothing they showed is lost and nothing is drawn twice. The host keeps its own body under the
 * first box; every other box paints a retired page's own render() + init() in its place — the same code,
 * the same data, one home. Loads first (aa-) so every host can call it.
 *   FOLD(boxEl, key)                       paint VIEWS[key] into boxEl (role gate honoured)
 *   FOLDBAR(anchorId, prefix, items)       items = [[hostLabel], [key, label], ...]; the bar sits under the
 *                                          host's hgroup (found from the anchor button), the host body moves
 *                                          into #<prefix>Main, the sections paint into #<prefix>Fold.
 * window.__foldOpen = { prefix: key } before renderView() opens that section on arrival (links from elsewhere). */
(function () {
  'use strict';
  VIEW_CSS.push(
    '.fold-bar{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}' +
    '.fold-box{padding:7px 14px;border-radius:10px;border:1px solid var(--gold-line);font-weight:800;font-size:12.5px;cursor:pointer;color:var(--text-2);background:transparent;user-select:none}' +
    '.fold-box:hover{color:var(--text)}' +
    '.fold-box.on{color:var(--gold);border-color:var(--gold);background:rgba(212,175,55,.12)}' +
    '.fold-sub .hgroup h1{font-size:20px}'
  );
  function foldInto(boxEl, key) {
    var v = VIEWS[key];
    if (!boxEl) { return false; }
    if (!v || !canSee(v)) { boxEl.innerHTML = '<div class="card"><div class="bd">This section is not part of your version.</div></div>'; return false; }
    try { boxEl.innerHTML = '<div class="fold-sub">' + v.render() + '</div>'; }
    catch (e) { boxEl.innerHTML = '<div class="card"><div class="bd">This section could not be drawn. Nothing was changed.</div></div>'; return false; }
    if (typeof v.init === 'function') { try { v.init(); } catch (e2) { try { console.error('fold ' + key, e2); } catch (e3) {} } }
    return true;
  }
  window.FOLD = foldInto;
  window.FOLDBAR = function (anchorId, prefix, items) {
    var anchor = document.getElementById(anchorId);
    if (!anchor) { return; }
    var hg = anchor.closest ? (anchor.closest('.hgroup') || anchor) : anchor;
    var parent = hg.parentNode;
    if (!parent) { return; }
    var shown = items.filter(function (it, i) { return i === 0 || (VIEWS[it[0]] && canSee(VIEWS[it[0]])); });
    if (shown.length < 2) { return; }                    // nothing to fold for this person: the host stays as it was
    var main = document.createElement('div'); main.id = prefix + 'Main';
    var fold = document.createElement('div'); fold.id = prefix + 'Fold'; fold.style.display = 'none';
    var bar = document.createElement('div'); bar.className = 'fold-bar enter d1';
    var next = hg.nextSibling, moved = [];
    while (next) { moved.push(next); next = next.nextSibling; }
    moved.forEach(function (n) { main.appendChild(n); });
    parent.appendChild(bar); parent.appendChild(main); parent.appendChild(fold);
    var cur = '';
    function paint() { bar.querySelectorAll('.fold-box').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-fold') === cur); }); }
    function go(key) {
      cur = key || '';
      if (!cur) { fold.style.display = 'none'; fold.innerHTML = ''; main.style.display = ''; }
      else { main.style.display = 'none'; fold.style.display = ''; foldInto(fold, cur); }
      paint();
    }
    bar.innerHTML = shown.map(function (it, i) {
      return '<span class="fold-box" data-fold="' + (i === 0 ? '' : esc(it[0])) + '">' + esc(i === 0 ? it[0] : it[1]) + '</span>';
    }).join('');
    bar.querySelectorAll('.fold-box').forEach(function (b) { b.onclick = function () { go(this.getAttribute('data-fold')); }; });
    var want = (window.__foldOpen && window.__foldOpen[prefix]) || '';
    if (window.__foldOpen) { delete window.__foldOpen[prefix]; }
    go(want && VIEWS[want] && canSee(VIEWS[want]) ? want : '');
  };
})();

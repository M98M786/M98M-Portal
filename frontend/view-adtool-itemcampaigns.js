/* view-adtool-itemcampaigns.js — Advertising · Where each listing advertises (owner's Change Spec,
 * 28 Oct 2026: "Where Each Listing Advertises — MERGE: adtoolItemCampaigns + Wrong advertising +
 * Campaign watch").
 *
 * One page, three sections, in the order a manager asks the questions:
 *   1 Duplication     — the listings live in two or more campaigns at once, which is the state that
 *                       costs money twice. The two controls that fix it sit on the row: pause the ad
 *                       in one campaign, or take the listing out of that campaign. Both ask first.
 *   2 Where each item stands — every active listing and the campaign or campaigns it was in when
 *                       those campaigns were last read.
 *   3 Gaps            — the active listings in no campaign at all.
 *
 * The three sections are three reads of the same action, one per state, so each carries its own
 * complete count and its own "not on the page" line rather than being carved out of one capped list.
 *
 * EVERYTHING HERE IS A READING, except the two controls in Duplication: those two act on eBay, they
 * are the portal's existing user actions, and each one confirms before it goes. No collective profit
 * anywhere, by the Sales Analysis law. Galaxy tokens only, gold the accent, #e0563f the loss colour.
 * Engine actions: adtoolItemCampaigns (read), adsPauseListing and campaignRemoveItem (the controls).
 * Own class prefix: .wla-
 */
(function () {
  var ROLES = ['Management', 'Ops Head', 'Advertising Manager'];
  var ACT_ROLES = ['Management', 'Ops Head', 'Advertising Manager'];
  var LOSS = '#e0563f';
  /* ── THE PAGE IS LIVE (owner, 14 Nov 2026) ────────────────────────────────────────────────────
     "this page is very important: it must update every 2 minutes, so the live changes I make on an
     account are reflected at once and I can see the duplication."
     Three parts, and only this first one lives here: the page re-asks itself every minute through the
     shell's own poller (hidden tabs skipped, stops for good on an expired sign-in), and every read
     carries `watch: <account>` so the engine keeps re-reading that one account from eBay on its own
     two-minute slot. The cadence of the re-read, the caps behind it and the words in the header are
     the engine's: every figure a reader sees on this page is read back from the answer, never typed
     here, so a cap or a cadence that changes changes this page with it. */
  var POLL_MS = 60000;
  var WL = { account: '', q: '', accounts: [], main: null, dup: null, gap: null, err: {}, busy: false, acting: false, rereading: false, jump: '',
    /* 27 Nov (owner): the chip chosen under Duplication — '' is every active listing, else one of
       the five states the engine carves the list by; the `gap` slot holds that state's own read */
    filter: '' };
  var WLA_FILTERS = [
    ['none',       'No campaign', 'in_none',    'No campaign \u2014 active listings in no campaign at all',          'Active listings in no campaign at all, so nothing is advertising them. The ones that have sold recently are the ones worth putting somewhere.'],
    ['cpc_live',   'CPC live',    'cpc_live',   'CPC live \u2014 and not in Dynamic',                 'Listings whose cost-per-click ad is live right now and that are not live in a Dynamic campaign.'],
    ['cpc_paused', 'CPC paused',  'cpc_paused', 'CPC paused',                                           'Listings whose cost-per-click ad is paused (and not live in another CPC campaign), whatever else they are in.'],
    ['dyn_live',   'Dynamic',     'dyn_live',   'Dynamic live \u2014 and not in CPC',                 'Listings live in a Dynamic campaign and not live in any cost-per-click one.']
  ];
  function wlaFilterDef(k) { for (var i = 0; i < WLA_FILTERS.length; i++) { if (WLA_FILTERS[i][0] === k) return WLA_FILTERS[i]; } return null; }

  VIEW_CSS.push([
    '.wla-wrap{max-width:1420px}',
    '.wla-search{display:flex;gap:8px;align-items:center;margin:8px 0 12px;flex-wrap:wrap}',
    '.wla-search input{flex:1 1 320px;min-width:200px;background:var(--panel);border:1px solid var(--gold-line);color:var(--text);border-radius:10px;padding:10px 12px;font:inherit;font-size:14px}',
    '.wla-search input:focus{outline:2px solid var(--gold-b);outline-offset:1px}',
    '.wla-btn{background:var(--gold-b);color:var(--gold-ink);border:0;border-radius:8px;padding:9px 14px;font:inherit;font-weight:800;font-size:12.5px;cursor:pointer}',
    '.wla-btn.ghost{background:transparent;color:var(--text-2);border:1px solid var(--gold-line)}',
    '.wla-filters{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}',
    '.wla-filters button{background:var(--panel);border:1px solid var(--gold-line);color:var(--text-2);border-radius:8px;padding:5px 10px;font:inherit;font-size:12px;cursor:pointer}',
    '.wla-filters button.on{color:var(--gold-ink);background:var(--gold-b);border-color:var(--gold-b);font-weight:800}',
    '.wla-jump{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}',
    '.wla-jump a{background:var(--panel);border:1px solid var(--gold-line);border-radius:99px;padding:5px 14px;font-size:12px;color:var(--text-2);font-weight:700;text-decoration:none;white-space:nowrap}',
    '.wla-jump a:hover{color:var(--gold-a);border-color:var(--gold-line-hi)}',
    '.wla-jump a .n{opacity:.75;margin-left:6px;font-variant-numeric:tabular-nums}',
    '.wla-jump a.dup{border-color:rgba(224,86,63,.55);color:' + LOSS + '}',
    '.wla-jump a.on{background:var(--gold-b);border-color:var(--gold-b);color:var(--gold-ink)}.wla-jump a.on .n{opacity:1}',
    '.wla-panel{background:var(--panel);border:1px solid var(--gold-line);border-radius:14px;padding:14px 16px;margin-bottom:12px}',
    '.wla-panel h3{margin:0 0 4px;font-size:15px;font-weight:800;color:var(--text)}',
    '.wla-panel.dup{border-color:rgba(224,86,63,.45)}',
    '.wla-sub{font-size:12px;color:var(--text-2);margin:0 0 10px;line-height:1.55}',
    '.wla-tbl{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums}',
    '.wla-tbl th{text-align:left;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-3);font-weight:800;padding:6px 8px;border-bottom:1px solid var(--gold-line);white-space:nowrap}',
    '.wla-tbl th.r{text-align:right}',
    '.wla-tbl td{padding:9px 8px;border-bottom:1px solid rgba(255,255,255,.05);color:var(--text);vertical-align:top}',
    '.wla-tbl td.r{text-align:right;white-space:nowrap}',
    '.wla-tbl tr:hover td{background:rgba(255,255,255,.03)}',
    '.wla-tbl tr.multi td:first-child{box-shadow:inset 3px 0 0 ' + LOSS + '}',
    '.wla-scroll{overflow-x:auto}',
    '.wla-cmp{display:flex;flex-direction:column;gap:6px;min-width:300px}',
    '.wla-c{border:1px solid var(--gold-line);border-radius:10px;padding:7px 10px;background:rgba(255,255,255,.02)}',
    '.wla-c.live{border-color:rgba(242,176,53,.5);background:rgba(242,176,53,.08)}',
    '.wla-c .n{font-size:12px;font-weight:800;color:var(--text)}',
    '.wla-c .m{font-size:10.5px;color:var(--text-3);margin-top:3px;line-height:1.5}',
    '.wla-c .m b{color:var(--text-2);font-weight:700}',
    '.wla-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}',
    '.wla-act{background:transparent;border:1px solid rgba(224,86,63,.5);color:' + LOSS + ';border-radius:7px;padding:3px 9px;font:inherit;font-size:10.5px;font-weight:800;cursor:pointer;white-space:nowrap}',
    '.wla-act:hover{background:rgba(224,86,63,.12)}',
    '.wla-act[disabled]{opacity:.45;cursor:default}',
    '.wla-pill{display:inline-block;padding:1px 8px;border-radius:999px;font-size:10px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;border:1px solid var(--gold-line);color:var(--text-2);white-space:nowrap}',
    '.wla-pill.live{background:var(--gold-b);border-color:var(--gold-b);color:var(--gold-ink)}',
    '.wla-pill.off{border-color:rgba(224,86,63,.5);color:' + LOSS + '}',
    '.wla-mark{display:inline-block;padding:2px 9px;border-radius:7px;font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;background:' + LOSS + ';color:#fff;white-space:nowrap}',
    '.wla-none{display:inline-block;padding:2px 9px;border-radius:7px;font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;border:1px dashed var(--gold-line);color:var(--text-3);white-space:nowrap}',
    '.wla-sub2{font-size:10.5px;color:var(--text-3)}',
    '.wla-hist{font-size:11px;color:var(--text-2);line-height:1.5}.wla-hist b{color:var(--text)}',
    '.wla-warn{background:rgba(224,86,63,.1);border:1px solid rgba(224,86,63,.45);border-radius:12px;padding:11px 14px;margin-bottom:12px;color:' + LOSS + ';font-size:12.5px;line-height:1.55;font-weight:700}',
    '.wla-note{font-size:12px;color:var(--text-2);background:var(--panel-2);border-radius:10px;padding:9px 12px;margin-bottom:12px;line-height:1.5}',
    '.wla-empty{color:var(--text-3);font-size:13px;padding:10px 0}',
    /* an ad status is a READING: its date rides under it, and a reading a day or more old is
       written brighter so it cannot be skimmed as a present-tense fact */
    '.wla-age{display:block;font-size:10px;color:var(--text-3);font-weight:600;line-height:1.5;margin-top:2px;white-space:normal}',
    '.wla-age.old{color:var(--text-2)}',
    '.wla-clash{display:inline-block;margin-top:3px;padding:1px 7px;border-radius:6px;font-size:10px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;border:1px solid rgba(224,86,63,.55);color:' + LOSS + ';white-space:nowrap}',
    '.wla-clash-why{display:block;font-size:10px;color:' + LOSS + ';font-weight:600;line-height:1.5;margin-top:2px;white-space:normal}',
    /* ── the peak hours chip (owner's brief, 31 Oct, §3). This file's own prefix: nothing here
       borrows a class from another spliced file, and nothing lends one either. ── */
    '.wla-peak{display:inline-block;margin-top:4px;padding:2px 9px;border-radius:999px;font-size:10.5px;font-weight:800;letter-spacing:.03em;border:1px solid var(--gold-line);color:var(--text-2);white-space:nowrap}',
    '.wla-peak.on{color:var(--gold-a);border-color:rgba(242,176,53,.5);background:rgba(242,176,53,.08)}',
    '.wla-peak.off{color:' + LOSS + ';border-color:rgba(224,86,63,.5)}',
    '.wla-peak.quiet{color:var(--text-3);border-style:dashed}',
    /* the two re-read controls. Both are READINGS: they ask eBay again and write nothing there, so
       they are deliberately quiet next to the two red controls that do act on eBay. */
    '.wla-re{background:transparent;border:1px solid var(--gold-line);color:var(--text-2);border-radius:8px;padding:5px 10px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap}',
    '.wla-re:hover{color:var(--gold-a);border-color:rgba(242,176,53,.5)}',
    '.wla-re[disabled]{opacity:.45;cursor:default}',
    '.wla-re.row{margin-top:4px;padding:2px 8px;font-size:10.5px;font-weight:800}',
    /* ── THE BY PERIOD BLOCK (owner, 16 Nov 2026) ─────────────────────────────────────────────────
       "That page needs the product-history block the Peak rows carry." The same table, drawn the
       same way, under THIS FILE'S OWN PREFIX: nothing here borrows a class from the Peak page's
       spliced file and nothing lends one either, which is the shared-view-file law. ── */
    '.wla-per{border:1px solid var(--gold-line);border-radius:12px;padding:9px 11px;margin:0;background:var(--panel-2)}',
    '.wla-perhead{display:flex;gap:10px;flex-wrap:wrap;align-items:baseline;justify-content:space-between;margin:0 0 6px}',
    '.wla-dayk{font-size:9.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--text-3);font-weight:800}',
    '.wla-open{font-size:10.5px;font-weight:800;color:var(--gold-a);text-decoration:underline;text-underline-offset:2px;white-space:nowrap}',
    '.wla-moving{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:6px;font-size:9.5px;letter-spacing:.05em;text-transform:uppercase;font-weight:800;color:var(--gold-a);border:1px solid rgba(242,176,53,.4);white-space:nowrap}',
    '.wla-htbl{width:100%;border-collapse:collapse;font-size:11px;font-variant-numeric:tabular-nums}',
    '.wla-htbl th{text-align:left;font-size:9.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--text-3);font-weight:800;padding:4px 6px;border-bottom:1px solid var(--gold-line);white-space:nowrap}',
    '.wla-htbl td{padding:4px 6px;border-bottom:1px solid rgba(255,255,255,.05);color:var(--text-2)}',
    '.wla-htbl td.hr{color:var(--text);font-weight:700;white-space:nowrap}',
    '.wla-htbl th.r,.wla-htbl td.r{text-align:right;white-space:nowrap}',
    '.wla-perrow>td{padding:2px 8px 12px;border-bottom:1px solid rgba(255,255,255,.05)}',
    '.wla-tbl tr.wla-perrow:hover td{background:transparent}',
    '.wla-rules{background:var(--panel-2);border:1px dashed var(--gold-line);border-radius:12px;padding:11px 14px;margin-bottom:12px;color:var(--text-2);font-size:12px;line-height:1.6}',
    '.wla-rules b{color:var(--text)}',
    '.wla-bad{color:' + LOSS + ';font-weight:700}',
    /* the brief highlight a jump leaves on the section it lands on, so a reader can see where the
       page took them without the scroll having to be watched */
    '.wla-panel.wla-jumped{box-shadow:0 0 0 2px rgba(242,176,53,.55)}'
  ].join(''));

  function num(n) { return n == null || n === '' || isNaN(Number(n)) ? null : Number(n); }
  function gbp(n) { var v = num(n); if (v == null) return '—'; return (v < 0 ? '−£' : '£') + Math.abs(v).toFixed(2); }
  function cnt(n) { var v = num(n); return v == null ? '—' : Math.round(v).toLocaleString('en-GB'); }
  function n0(n) { var v = num(n); return v == null ? 0 : v; }
  function plural(n, one, many) { return Math.round(n0(n)) === 1 ? one : many; }
  function rateTxt(n) { var v = num(n); return v == null ? '—' : (Math.round(v * 100) / 100) + '%'; }
  function typeTxt(f) {
    f = String(f || '');
    return f === 'COST_PER_CLICK' ? 'CPC' : f === 'COST_PER_SALE' ? 'Cost per sale' : (f || '—');
  }
  function role() { return (STATE.user && STATE.user.role) || ''; }
  function mayAct() { return ACT_ROLES.indexOf(role()) >= 0 || !!(STATE.user && STATE.user.super); }

  /* ── AN AD STATUS IS A READING, NOT A LIVE FACT ───────────────────────────────────────────────
     The portal re-reads a campaign's ads on a rotation, a couple of campaigns per account per tick,
     and a campaign that is not running is not re-read at all. So an ad status on this page can be
     hours or weeks old. Every status carries the date of the reading behind it, and a reading a day
     or more old is written in the past tense. None of this changes what a status IS.
     This block is deliberately the same in the advertising views that show an ad status: change one
     and change all of them. */
  var AD_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function adReadAt(o) {
    if (!o || typeof o !== 'object') return '';
    var v = o.ads_synced_at != null && o.ads_synced_at !== '' ? o.ads_synced_at
      : (o.ad_synced_at != null && o.ad_synced_at !== '' ? o.ad_synced_at : o.synced_at);
    return v == null ? '' : String(v).trim();
  }
  function adReadMs(at) {
    if (!at) return null;
    var s = String(at).trim().replace(' ', 'T');
    if (!/(?:Z|[+-]\d\d:?\d\d)$/.test(s)) s += 'Z';
    var t = new Date(s).getTime();
    return isNaN(t) ? null : t;
  }
  function adReadDay(ms) {
    var d = new Date(ms);
    return d.getUTCDate() + ' ' + AD_MONTHS[d.getUTCMonth()] +
      (d.getUTCFullYear() === new Date().getUTCFullYear() ? '' : ' ' + d.getUTCFullYear());
  }
  /* band: 'now' under an hour, with nothing to say · 'hours' · 'days' · 'unknown' no usable date */
  function adFresh(o) {
    var at = adReadAt(o), ms = adReadMs(at);
    if (ms == null) return { band: 'unknown', at: '', mins: null, words: 'we do not hold when this was read' };
    var mins = (Date.now() - ms) / 60000;
    if (mins < 0) mins = 0;
    if (mins < 60) return { band: 'now', at: at, mins: mins, words: '' };
    if (mins < 1440) {
      var hrs = Math.max(1, Math.round(mins / 60));
      return { band: 'hours', at: at, mins: mins, words: 'read ' + hrs + ' hour' + (hrs === 1 ? '' : 's') + ' ago' };
    }
    var dys = Math.max(1, Math.floor(mins / 1440));
    return { band: 'days', at: at, mins: mins, words: 'last read on ' + adReadDay(ms) + ', ' + dys + ' day' + (dys === 1 ? '' : 's') + ' ago' };
  }
  function adArchived(s) { return /archiv/i.test(String(s == null ? '' : s)); }
  function adRecords(o) {
    if (!o || typeof o !== 'object') return null;
    var n = Number(o.ad_records != null ? o.ad_records : o.ad_record_count);
    return isNaN(n) || n < 1 ? null : Math.round(n);
  }
  function adOldest(rows) {
    var worst = null, unknown = 0;
    (rows || []).forEach(function (r) {
      var f = (r && typeof r.band === 'string') ? r : adFresh(r);
      if (f.band === 'unknown') { unknown++; return; }
      if (!worst || f.mins > worst.mins) worst = f;
    });
    return { worst: worst, unknown: unknown };
  }
  function adPanelNote(rows) {
    var o = adOldest(rows), bits = [];
    if (o.worst && o.worst.band !== 'now') bits.push('The oldest reading here was taken ' + (o.worst.band === 'days' ? 'on ' + adReadDay(adReadMs(o.worst.at)) : Math.max(1, Math.round(o.worst.mins / 60)) + ' hours ago') + '.');
    else if (o.worst) bits.push('Every reading here was taken within the last hour.');
    if (o.unknown) bits.push(o.unknown + (o.unknown === 1 ? ' reading does' : ' readings do') + ' not carry a date, so ' + (o.unknown === 1 ? 'it' : 'they') + ' could be hours or weeks old.');
    return bits.join(' ');
  }
  function adDupLine(o) {
    var n = adRecords(o);
    if (n == null || n < 2) return '';
    return '<span class="wla-age old">eBay returned ' + n + ' ad records for this listing in this campaign.</span>';
  }
  function adAgeSpan(c) {
    var f = adFresh(c);
    if (!f.words) return '';
    return f.band === 'days' ? ', <b>' + esc(f.words) + '</b>' : ', ' + esc(f.words);
  }

  VIEWS.adtoolItemCampaigns = {
    label: 'Where each listing advertises', hidden: true, order: 96, roles: ROLES,
    icon: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M11 8v6M8 11h6"/>',
    render: function () {
      return '<div class="wla-wrap">' +
        adtHgroup('Where each listing advertises', 'one chip, one list: every listing, the duplicated ones, or one campaign state', 'wlaFresh') +
        '<div class="wla-search">' +
          '<input id="wlaQ" type="search" placeholder="Search an item number or a title" autocomplete="off">' +
          '<button class="wla-btn" id="wlaGo">Search</button>' +
          '<button class="wla-btn ghost" id="wlaClear">Clear</button>' +
        '</div>' +
        '<div id="wlaAcct" class="wla-filters"></div>' +
        '<div id="wlaBody"><div class="wla-empty">Loading…</div></div></div>';
    },
    init: function () {
      /* the closure outlives a visit: drop every answer on entry so a page re-opened later asks
         again instead of painting an old reading */
      WL.main = null; WL.dup = null; WL.gap = null; WL.err = {}; WL.rereading = false;
      /* the section a reload or a copied link asked for, off the route and from nowhere else. It is
         consumed by the first draw and then forgotten, so a later poll does not keep re-scrolling
         the page under somebody who has since scrolled somewhere else. */
      WL.jump = String((window.adtRoute ? adtRoute().param : '') || '').trim();
      if (WL.jump === 'wlaDup') { WL.filter = 'dup'; WL.jump = ''; }
      var q = $('wlaQ'), go = $('wlaGo'), clear = $('wlaClear');
      go.onclick = function () { WL.q = q.value.trim(); loadAll(); };
      clear.onclick = function () { q.value = ''; WL.q = ''; loadAll(); };
      q.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); go.onclick(); } };
      acctChips();
      loadAll().catch(function () { /* the poller below reports a refusal; a first read must not throw into the shell */ });
      /* THE POLLER. Every minute, quietly: the engine re-reads the watched account from eBay on its
         own two-minute slot, so a change made on eBay shows here inside about two minutes and
         usually sooner. adtPoll skips a hidden tab, stops when the page is gone and stops for good
         on an expired sign-in, which is the session-expiry law. */
      adtPoll('wlaBody', POLL_MS, function () { return loadAll(true); });
    }
  };

  /* what a re-read is, in the engine's own words rather than this file's, so the bounds and the
     cadence behind these two buttons cannot be described here after they have changed */
  function rereadWhy() {
    return String((((WL.main && WL.main.rules) || {}).watch) || 'Ask eBay for this again now.');
  }
  function acctChips() {
    var el = $('wlaAcct'); if (!el) return;
    el.innerHTML = '<button class="' + (WL.account ? '' : 'on') + '" data-a="">All accounts</button>' +
      WL.accounts.map(function (a) { return '<button class="' + (WL.account === a ? 'on' : '') + '" data-a="' + esc(a) + '">' + esc(a) + '</button>'; }).join('') +
      '<button class="wla-re" id="wlaReread" title="' + esc(rereadWhy()) + '">Re-read now</button>';
    var bs = el.querySelectorAll('button[data-a]');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function () { WL.account = this.getAttribute('data-a'); acctChips(); loadAll(); };
    var rr = $('wlaReread');
    if (rr) rr.onclick = function () { reread('', rr); };
  }

  /* ── loading. ONE action, asked once per section, so each section's "not on the page" line is
     about its own list rather than about a single capped list carved three ways ──────────────── */
  function params(state) {
    var p = {};
    if (WL.account) p.account = WL.account;
    if (WL.q) p.q = WL.q;
    if (state) p.state = state;
    /* THE WATCH RIDES EVERY READ. One account on the page means the engine re-reads that account
       from eBay on its own slot for as long as this page keeps asking; all accounts sends nothing,
       because the whole fleet every two minutes is more than eBay's day allows and the header says
       so in the engine's own words. */
    if (WL.account) p.watch = WL.account;
    return p;
  }
  function ask(state, slot) {
    return api('adtoolItemCampaigns', params(state)).then(function (d) {
      WL[slot] = d || {}; delete WL.err[slot];
      var names = (d && d.accounts) || [];
      if (names.length) {
        WL.accounts = names.map(function (a) { return typeof a === 'string' ? a : (a && a.account); }).filter(Boolean);
        acctChips();
      }
    }).catch(function (e) {
      WL[slot] = null;
      WL.err[slot] = (e && e.message) || 'This list could not load.';
      /* an expired sign-in is an ANSWER, not an outage: it goes back up to the poller, which stops
         for good and says so rather than hammering the engine once a minute (session-expiry law) */
      if (String((e && e.message) || '') === 'auth') throw e;
    });
  }
  /* the header: what is live, in the engine's words. The engine sends the sentence in pieces and the
     separator is the shell's, so this page's tag looks like every other freshness tag in the tool
     while saying the one thing only this page can say. */
  function freshShow() {
    var s = $('wlaFresh'); if (!s) return;
    var F = (WL.main && WL.main.fresh) || null, W = F && F.watch;
    if (!W || !W.parts || !W.parts.length) { adtFreshShow('wlaFresh', F); return; }
    s.innerHTML = '<span class="adt-fresh' + (W.state === 'capped' ? ' stale' : '') + '" title="' + esc(String(W.title || '')) + '">' +
      W.parts.map(function (p, i) { return (i ? '<span class="p">·</span>' : '') + esc(String(p)); }).join('') + '</span>';
  }
  function loadAll(quiet) {
    if (WL.busy) return Promise.resolve();
    WL.busy = true;
    /* a quiet re-read keeps what is on screen until the new answer lands, so the minute poller never
       blinks the page back to "Loading…" under somebody's hands */
    if (!quiet) {
      WL.main = null; WL.dup = null; WL.gap = null; WL.err = {};
      if ($('wlaBody')) $('wlaBody').innerHTML = '<div class="wla-empty">Loading…</div>';
    }
    /* the whole list first, so the page paints as soon as there is anything to read; the two
       narrow lists follow and fill their own sections */
    return ask('', 'main').then(function () {
      if ($('wlaBody')) { draw(); freshShow(); }
      /* 27 Nov (owner): the page shows ONLY the pressed chip's listings, so only that chip's read is
         made — the duplicated ones behind Duplication, a state's own read behind the others */
      return Promise.all([WL.filter === 'dup' ? ask('multi', 'dup') : Promise.resolve(), WL.filter && WL.filter !== 'dup' ? ask(WL.filter, 'gap') : Promise.resolve()]);
    }).then(function () {
      WL.busy = false;
      if ($('wlaBody')) { draw(); freshShow(); }
    }).catch(function (e) {
      WL.busy = false;
      if (String((e && e.message) || '') === 'auth') throw e;
    });
  }

  /* ── RE-READ NOW, AND ONE LISTING ON DEMAND ───────────────────────────────────────────────────
     Both are READINGS: they ask eBay for the ad lists again and write nothing there, which is why
     neither asks first the way the two controls in Duplication do. Both are the same reader the
     two-minute job uses, both are bounded by the engine, and what comes back is the engine's own
     sentence about what it read and what had changed. */
  function reread(key, el) {
    if (WL.rereading) return Promise.resolve();
    var p = { op: key ? 'reread_listing' : 'reread' };
    if (key) {
      var b = String(key).split('|');
      if (b.length < 2 || !b[0] || !b[1]) { toast('That row does not carry enough to re-read.'); return Promise.resolve(); }
      p.account = b[0]; p.item_id = b[1];
    } else {
      if (!WL.account) { toast('Pick one account first: the re-read follows the account you are working on.'); return Promise.resolve(); }
      p.account = WL.account;
    }
    if (WL.account) p.watch = WL.account;
    WL.rereading = true;
    var was = el ? el.textContent : '';
    if (el) { el.disabled = true; el.textContent = '…'; }
    return api('adtoolItemCampaigns', p).then(function (d) {
      WL.rereading = false;
      if (el) { el.disabled = false; el.textContent = was; }
      toast((d && d.note) || 'Read again from eBay.');
      return loadAll(true);
    }).catch(function (e) {
      WL.rereading = false;
      if (el) { el.disabled = false; el.textContent = was; }
      toast((e && e.message) || 'The re-read did not go through.');
    });
  }
  /* one listing, on its own: eBay is asked which campaigns hold it and only those are read again */
  function rowReread(it) {
    var id = String((it && it.item_id) || ''), acc = String((it && it.account) || '');
    if (!id || !acc) return '';
    return '<button class="wla-re row" data-wlare="' + esc(acc + '|' + id) + '" title="' + esc(rereadWhy()) + '">Re-read this listing</button>';
  }

  function itemsOf(slot) {
    var D = WL[slot];
    return D ? ((D.items || []).filter(function (i) { return i && typeof i === 'object'; })) : [];
  }
  function counts() { return (WL.main && WL.main.counts) || {}; }

  /* ── the controls. Both act on eBay, both confirm first, both are the portal's own actions ─── */
  function controls(it, c) {
    if (!mayAct() || !c.live) return '';
    var acc = String(it.account || ''), cid = String(c.campaign_id || ''), lid = String(it.item_id || '');
    if (!acc || !cid || !lid) return '';
    var nm = String(c.name || cid);
    var h = '<div class="wla-acts">';
    /* eBay exposes a per-listing pause on cost-per-click ads only; a general campaign's listing has
       to be taken out of the campaign instead, which is the second control */
    if (String(c.funding_model || '') === 'COST_PER_CLICK') {
      h += '<button class="wla-act" data-wlapause="' + esc(acc + '|' + cid + '|' + lid) + '" data-nm="' + esc(nm) + '" ' +
        'title="pause this ad on eBay, so this campaign stops charging clicks for this listing">✕ Pause this ad</button>';
    }
    h += '<button class="wla-act" data-wlarm="' + esc(acc + '|' + cid + '|' + lid) + '" data-nm="' + esc(nm) + '" ' +
      'title="take this listing out of this campaign on eBay">Remove from this campaign</button></div>';
    return h;
  }

  /* the campaign or campaigns one listing was in when each of those campaigns' ads were last read.
     "live" is the state that spends money, so it is the one made obvious; a membership that is not
     live is printed plainly beside it, and every card carries the date of its own reading. */
  function campaignsCell(it, withControls) {
    var cs = it.campaigns || [];
    if (!cs.length) return '<span class="wla-none">in no campaign</span>';
    return '<div class="wla-cmp">' + cs.map(function (c) {
      var live = !!c.live;
      return '<div class="wla-c' + (live ? ' live' : '') + '">' +
        '<div class="n">' + adtCampaignLink(c.campaign_id, c.name || c.campaign_id || 'Campaign') +
          ' <span class="wla-pill ' + (live ? 'live' : 'off') + '">' + (live ? 'live' : 'not live') + '</span></div>' +
        '<div class="m">' + esc(c.status || '—') + ' · ' + esc(typeTxt(c.funding_model)) +
          /* the budget belongs to the CAMPAIGN and is shared by every listing in it, so it must not
             read on a listing's own card as this listing's daily allowance */
          ' · campaign budget <b>' + gbp(c.budget_day) + '</b> a day, shared' +
          ' · ad rate <b>' + rateTxt(c.bid_pct) + '</b>' +
          ' · this ad <b>' + esc(c.ad_status || '—') + '</b>' + adAgeSpan(c) + '</div>' + adDupLine(c) +
        (withControls ? controls(it, c) : '') + '</div>';
    }).join('') + '</div>';
  }

  /* ── WHERE A LISTING IS ON THE PEAK HOURS LIST (owner's brief, 31 Oct, §3) ────────────────────
     The state the system wants this listing's ad in at this hour, and when that next changes. It is
     NOT a reading of eBay: eBay's own word about an ad is on the campaign cards beside it, and the
     two must never be read as one. A listing that is not on the peak list has no chip at all, which
     means nothing is switching it rather than that it is off.
     The `at` the engine sends is a UK day and hour, written as "YYYY-MM-DD HH:00" for a change
     tomorrow and as "HH:00" where it has no day. The chip prints the hour, because "off at 23:00"
     is what a reader is asking, and the full stamp rides in the tooltip. */
  function peakWhen(at) {
    var s = String(at == null ? '' : at).trim();
    var m = s.match(/(\d\d:\d\d)/);
    return m ? m[1] : '';
  }
  /* 19 Dec (owner): "jo Morning Peak time ya Evening Peak time mein hote hain, upar likha karo
     Morning Peak time / Evening Peak time — No campaign mein bhi dikhaya karo." The chip already
     said a listing was on the peak list and what state its ad should be in; it never said WHICH
     list, so a listing sitting in no campaign read as a gap to fix when it is in fact a peak-list
     listing whose ad the system switches by the hour. The band is read from the listing's own
     hours by the same rule the Peak time pages use (view-adtool-peak.js pkBandOf), so the two can
     never disagree: every range ending by 15:00 is the morning, every range starting at 15:00 or
     later is the evening, and hours that straddle both are named plainly "Peak time". */
  function peakBandName(hours) {
    var parts = String(hours == null ? '' : hours).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!parts.length) { return ''; }
    var rs = parts.map(function (x) { var m = /^(\d{1,2})\s*-\s*(\d{1,2})$/.exec(x); return m ? [Number(m[1]), Number(m[2])] : null; });
    if (rs.some(function (r) { return !r; })) { return ''; }
    if (rs.every(function (r) { return r[0] < 15 && r[1] > r[0] && r[1] <= 15; })) { return 'Morning Peak time'; }
    if (rs.every(function (r) { return r[0] >= 15; })) { return 'Evening Peak time'; }
    return '';
  }
  function peakChip(it) {
    var P = it && it.peak;
    if (!P || typeof P !== 'object' || !P.on_list) return '';
    var why = String(((WL.main && WL.main.rules) || {}).peak || '');
    var now = String(P.state_now == null ? '' : P.state_now).toUpperCase();
    var to = String(P.next_switch_to || '').toUpperCase();
    var when = peakWhen(P.next_switch_at);
    var tail = when
      ? ', ' + (to === 'ACTIVE' || to === 'ON' ? 'on' : to === 'PAUSED' || to === 'OFF' ? 'off' : 'changes') + ' at ' + when
      : '';
    var title = (P.hours ? 'its hours: ' + P.hours + '. ' : '') +
      (P.hold === 'on' ? 'Somebody is holding it on. ' : P.hold === 'off' ? 'Somebody is holding it off. ' : '') +
      (P.schedule_source ? 'Today comes from: ' + P.schedule_source + '. ' : '') +
      (P.next_switch_at ? 'Next change: ' + P.next_switch_at + ' UK. ' : '') + why;
    var band = peakBandName(P.hours) || 'Peak time';
    if (now !== 'ON' && now !== 'OFF') {
      return '<span class="wla-peak quiet" title="' + esc(title) + '">' + esc(band) + ' \u00b7 on the list, nothing scheduling it</span>';
    }
    return '<span class="wla-peak ' + (now === 'ON' ? 'on' : 'off') + '" title="' + esc(title) + '">' +
      esc(band) + ' \u00b7 ' + now + ' now' + esc(tail) + '</span>';
  }

  /* ══ EVERY ROW'S OWN BY PERIOD FIGURES (owner, 16 Nov 2026) ═══════════════════════════════════
     "And that page needs the product-history block the Peak rows carry." This is Product history's
     By period table, drawn under the row it belongs to in all three sections: the same columns in
     the same order, the same wording and the same numbers, because the engine builds the five
     windows through the one function all three pages share. Nothing here adds anything up: every
     figure is printed as the answer carries it.
     Today and all time are marked as still updating, because today's ad spend is a part-day reading
     and all time has today spliced into it. A window the answer has nothing for says so, rather
     than printing noughts nobody earned. Profit is one listing's own, never a total. ══ */
  var PERIODS = [['today', 'Today so far'], ['yesterday', 'Yesterday'], ['d7', 'Last 7 days'], ['d30', 'Last 30 days'], ['all', 'All time']];
  /* Product history's own return print, to the same two places, so one listing reads the same on
     every page that shows it */
  function roasTxt(v) { var x = num(v); return x == null ? '—' : x.toFixed(2) + '×'; }
  function perMoving(key, p) { return key === 'today' || !!(p && p.includes_today); }
  function perRow(key, label, p) {
    var mark = perMoving(key, p) ? ' <span class="wla-moving">still updating</span>' : '';
    if (!p || typeof p !== 'object') {
      return '<tr><td class="hr">' + esc(label) + mark + '</td><td colspan="7"><span class="wla-sub2">not available yet</span></td></tr>';
    }
    /* A WINDOW HOLDING A DAY EBAY'S REPORT HAS NOT LANDED FOR. No ad spend, no units from ads, no
       return on the spend, and no profit either, because the profit is worked out after the click
       fee and the click fee is the half that has not arrived. The engine's own sentence goes across
       the three ad columns and again in the profit column; the orders and the units are the order
       book's and are printed as ever. */
    if (p.ads_landing) {
      var lnote = String(p.landing_note || '');
      return '<tr><td class="hr">' + esc(label) + mark + '</td>' +
        '<td class="r" colspan="3"><span class="wla-sub2">' + esc(lnote) + '</span></td>' +
        '<td class="r">' + cnt(p.orders) + '</td>' +
        '<td class="r">' + cnt(p.units) + '</td>' +
        '<td class="r"><span class="wla-sub2">not known</span></td>' +
        '<td class="r"><span class="wla-sub2">' + esc(lnote) + '</span></td></tr>';
    }
    /* the orders the profit could not price: the Ali cost not typed in yet, or eBay's fee not
       landed. Counted beside the figure and never folded into it, which is how the law works
       everywhere else on this portal. */
    var pc = n0(p.pending_cost_orders), pf = n0(p.pending_fee_orders), un = pc + pf;
    return '<tr><td class="hr">' + esc(label) + mark + '</td>' +
      '<td class="r">' + gbp(p.spend) + '</td>' +
      '<td class="r">' + cnt(p.attr_units) + '</td>' +
      '<td class="r">' + roasTxt(p.roas) + '</td>' +
      '<td class="r">' + cnt(p.orders) + '</td>' +
      '<td class="r">' + cnt(p.units) + '</td>' +
      '<td class="r">' + cnt(p.units_not_from_ads) + '</td>' +
      '<td class="r">' + adtProfitCell(p.actual_profit, 0, 0) +
      (un > 0 ? '<div class="wla-sub2" title="' + esc(pc + ' without a cost, ' + pf + ' without fees') + '">' +
        cnt(un) + ' ' + plural(un, 'order', 'orders') + ' not costed yet</div>' : '') + '</td></tr>';
  }
  function periodsBlock(it) {
    var id = String((it && it.item_id) || ''), P = it && it.periods;
    var h = '<div class="wla-per"><div class="wla-perhead"><span class="wla-dayk">By period</span>' +
      (id ? '<a class="wla-open" href="#adtoolProduct/' + esc(id) + '" target="_blank" rel="noopener"' +
        ' title="open this listing&#39;s full Product history in a new tab">the full Product history ↗</a>' : '') +
      '</div>';
    if (!P || typeof P !== 'object') {
      return h + '<div class="wla-sub2">This answer carries no figures by period for this listing, so none is shown.</div></div>';
    }
    var any = PERIODS.filter(function (x) { return P[x[0]] && typeof P[x[0]] === 'object'; }).length;
    if (!any) {
      return h + '<div class="wla-sub2">We hold no day and no sales for this listing yet, so there is nothing to show by period.</div></div>';
    }
    return h + '<div class="wla-scroll"><table class="wla-htbl"><thead><tr><th>Period</th>' +
      '<th class="r">Ad spend</th><th class="r">Units from ads</th><th class="r">ROAS</th>' +
      '<th class="r">Orders</th><th class="r">Units</th><th class="r">Units not from ads</th>' +
      '<th class="r">Profit</th></tr></thead><tbody>' +
      PERIODS.map(function (x) { return perRow(x[0], x[1], P[x[0]]); }).join('') +
      '</tbody></table></div></div>';
  }
  /* the By period row itself, spanning the whole width of whichever table it sits under */
  function periodsRow(it, cols) {
    return '<tr class="wla-perrow"><td colspan="' + cols + '">' + periodsBlock(it) + '</td></tr>';
  }
  /* WHERE THOSE FIGURES COME FROM, said ONCE above the first section and not under each of six
     hundred rows. The sentence is the engine's, shared with the two other pages that draw this
     table, so it cannot drift from what the engine actually read. */
  function periodsNote(D) {
    D = D || WL.main || {};
    var t = String(D.periods_note || '').trim(), bad = String(D.periods_problem || '').trim();
    if (!t && !bad) return '';
    return '<div class="wla-rules"><b>The figures by period under every row.</b> ' + (t ? esc(t) + '.' : '') +
      (bad ? ' <span class="wla-bad">' + esc(bad) + '.</span>' : '') + '</div>';
  }

  /* THE CONTRADICTION THIS PAGE CAN SEE. A listing eBay billed in the last 3 days with no live ad on
     record is the shape of the fault that was reported: an archived ad is left out of this page
     altogether, so one wrong ARCHIVED reading shows a listing as advertising nowhere while eBay
     keeps charging it. An ad that is not live cannot be charged, so the money is the half to
     believe. Both figures are already in this payload. */
  function billedButIdle(it) {
    var sp = num(it.spend_3d), live = num(it.live_count);
    if (sp == null || sp <= 0 || (live != null && live > 0)) return '';
    return '<span class="wla-clash" title="an ad that is not live cannot be charged, so one of the two is wrong">charged with no live ad</span>' +
      '<span class="wla-clash-why">Charged ' + gbp(sp) + ' over the last 3 days while no ad we hold is live. Either the ad went in the meantime, or an ad reading we hold is wrong, and the money is the half to believe.</span>';
  }
  /* 20 Dec (owner, PPC Final Rules): a listing the rules are holding — waiting for its revision, out of CPC,
     paused for the night, stopped three days running — says so on its row, in the engine's words */
  function ppcBadge(it) {
    var P = it && it.ppc;
    if (!P || typeof P !== 'object' || !P.label) return '';
    var hold = !!P.kind;
    return '<div><span class="wla-peak ' + (hold ? 'off' : 'quiet') + '" title="' + esc(String(P.reason || '') + (P.stage ? ' (stage ' + P.stage + ')' : '')) + '">PPC rules \u00b7 ' + esc(String(P.label)) + '</span></div>';
  }
  function stateCell(it) {
    var n = num(it.live_count), h;
    /* the row's own verdict sentence, in the engine's words, as the hover. It is the one shared rule
       speaking, so this chip and Product history's cannot say different things about one listing. */
    var why = esc(String((it && it.live_why) || ''));
    if (n != null && n > 1) {
      h = '<span class="wla-mark" title="' + why + '">in ' + n + ' campaigns</span>';
    } else if (n === 1) { h = '<span class="wla-pill live" title="' + why + '">in one campaign</span>'; }
    else { h = '<span class="wla-none" title="' + why + '">in no campaign</span>'; }
    return h + billedButIdle(it) + ppcBadge(it);
  }
  /* what this listing has been doing lately, from the two windows the payload already carries */
  function historyCell(it) {
    var w = (WL.main && WL.main.windows) || {};
    var d3 = w.spend_3d || {}, d7 = w.spend_7d || {}, s30 = w.sold_30d || {};
    return '<div class="wla-hist"><b>' + gbp(it.spend_3d) + '</b> over 3 days' +
      (d3.from ? '<div class="wla-sub2">' + esc(String(d3.from)) + ' → ' + esc(String(d3.to || '')) + '</div>' : '') +
      '<div><b>' + gbp(it.spend_7d) + '</b> over 7 days' + (d7.from ? ' <span class="wla-sub2">from ' + esc(String(d7.from)) + '</span>' : '') + '</div>' +
      '<div><b>' + cnt(it.sold_30d) + '</b> ' + plural(it.sold_30d, 'unit', 'units') + ' over 30 days' +
      (s30.from ? ' <span class="wla-sub2">from ' + esc(String(s30.from)) + '</span>' : '') + '</div></div>';
  }

  /* ── section 1 · Duplication ──────────────────────────────────────────────────────────────── */
  function dupSection() {
    var C = counts(), many = num(C.in_many);
    var h = '<div class="wla-panel dup" id="wlaDup"><h3>Duplication</h3>' +
      '<div class="wla-sub">Listings live in two or more campaigns at the last reading of each, so every one of ' +
      'those campaigns charges for the same listing. Pause the ad in the campaign you do not want, or take the ' +
      'listing out of it. Both act on eBay and ask first.</div>';
    if (WL.err.dup) return h + '<div class="wla-empty">' + esc(WL.err.dup) + '</div></div>';
    if (!WL.dup) return h + '<div class="wla-empty">Loading the duplicated listings…</div></div>';
    var rows = itemsOf('dup');
    if (!rows.length) {
      return h + '<div class="wla-empty">No listing is live in more than one campaign' +
        (WL.account ? ' on ' + esc(WL.account) : '') + (WL.q ? ' for "' + esc(WL.q) + '"' : '') + '.</div></div>';
    }
    var held = num(WL.dup.items_held_back), total = num(WL.dup.items_total);
    if (many != null && many > 0) {
      h = h.replace('<div class="wla-sub">', '<div class="wla-warn">' + cnt(many) + ' active ' + plural(many, 'listing is', 'listings are') +
        ' being charged by more than one campaign at once.</div><div class="wla-sub">');
    }
    h += '<div class="wla-scroll"><table class="wla-tbl"><thead><tr>' +
      '<th>Listing</th><th>How many</th><th>What it has been doing</th><th>The campaigns, and what to do</th>' +
      '</tr></thead><tbody>' + rows.map(function (it) {
        return '<tr class="multi"><td>' + adtProductCell(it) + peakChip(it) + rowReread(it) + '</td>' +
          '<td>' + stateCell(it) + '</td>' +
          '<td>' + historyCell(it) + '</td>' +
          '<td>' + campaignsCell(it, true) + '</td></tr>' + periodsRow(it, 4);
      }).join('') + '</tbody></table></div>';
    if (held != null && held > 0) {
      h += '<div class="wla-sub2" style="margin-top:8px">' + cnt(held) + ' more ' + plural(held, 'listing is', 'listings are') +
        ' duplicated and not on the page, of ' + cnt(total) + ' in all. Choose one account to reach more of them.</div>';
    }
    if (!mayAct()) {
      h += '<div class="wla-sub2" style="margin-top:8px">The two controls are for Management, the Ops Head and the Advertising Manager, so they are not on your rows.</div>';
    }
    return h + '</div>';
  }

  /* ── section 2 · the list: every active listing, or, with a chip pressed, that state's own read
     (27 Nov, owner: the "Where each item stands" and "Gaps" chips became New listing / CPC live /
     CPC paused / Dynamic / 2 Campaign, each narrowing this one section to exactly those listings) ── */
  function standsSection() {
    var F = WL.filter ? wlaFilterDef(WL.filter) : null, slot = F ? 'gap' : 'main';
    if (F && F[0] === 'none') return gapSection();
    var h = '<div class="wla-panel" id="wlaStands"><h3>' + (F ? esc(F[3]) : 'Where each item stands') + '</h3>' +
      '<div class="wla-sub">' + (F ? esc(F[4]) : 'Every active listing and the campaigns it was in when those campaigns were last read, ' +
      'with what it has spent over the last 3 and 7 days and what it has sold over 30.') + '</div>';
    if (WL.err[slot]) return h + '<div class="wla-empty">' + esc(WL.err[slot]) + '</div></div>';
    if (!WL[slot]) return h + '<div class="wla-empty">Loading…</div></div>';
    var rows = itemsOf(slot);
    if (!rows.length) {
      return h + '<div class="wla-empty">' + (F ? 'No active listing is in this state' + (WL.account ? ' on ' + esc(WL.account) : '') + (WL.q ? ' for "' + esc(WL.q) + '"' : '') + '.'
        : (WL.q || WL.account ? 'No active listing matches. Try a different search or account.' : 'No active listing came back.')) + '</div></div>';
    }
    h += '<div class="wla-scroll"><table class="wla-tbl"><thead><tr>' +
      '<th>Listing</th><th>At the last reading</th><th class="r">Price</th><th class="r">Sold 30 d</th>' +
      '<th class="r">Spend 3 d</th><th class="r">Spend 7 d</th><th>Campaigns it was in</th>' +
      '</tr></thead><tbody>' + rows.map(function (it) {
        var n = num(it.live_count), multi = n != null && n > 1;
        return '<tr class="' + (multi ? 'multi' : '') + '">' +
          '<td>' + adtProductCell(it) + peakChip(it) + rowReread(it) + '</td>' +
          '<td>' + stateCell(it) + '</td>' +
          '<td class="r">' + gbp(it.price) + '</td>' +
          '<td class="r">' + cnt(it.sold_30d) + '</td>' +
          '<td class="r">' + gbp(it.spend_3d) + '</td>' +
          '<td class="r">' + gbp(it.spend_7d) + '</td>' +
          '<td>' + campaignsCell(it, false) + '</td></tr>' + periodsRow(it, 7);
      }).join('') + '</tbody></table></div>';
    var held = num(WL[slot].items_held_back), total = num(WL[slot].items_total);
    if (held != null && held > 0) {
      h += '<div class="wla-sub2" style="margin-top:8px">' + cnt(held) + ' more ' + plural(held, 'listing is', 'listings are') +
        ' not on the page, of ' + cnt(total) + ' that match. Narrow it with the search box or an account to reach them.</div>';
    }
    return h + '</div>';
  }

  /* ── section 3 · Gaps ─────────────────────────────────────────────────────────────────────── */
  function gapSection() {
    var h = '<div class="wla-panel" id="wlaGaps"><h3>No campaign \u2014 active listings in no campaign at all</h3>' +
      '<div class="wla-sub">Active listings in no campaign at all, so nothing is advertising them. ' +
      'The ones that have sold recently are the ones worth putting somewhere.</div>';
    if (WL.err.gap) return h + '<div class="wla-empty">' + esc(WL.err.gap) + '</div></div>';
    if (!WL.gap) return h + '<div class="wla-empty">Loading the listings in no campaign…</div></div>';
    var rows = itemsOf('gap').slice().sort(function (a, b) { return n0(b.sold_30d) - n0(a.sold_30d) || n0(b.price) - n0(a.price); });
    if (!rows.length) {
      return h + '<div class="wla-empty">Every active listing is in at least one campaign' +
        (WL.account ? ' on ' + esc(WL.account) : '') + '.</div></div>';
    }
    h += '<div class="wla-scroll"><table class="wla-tbl"><thead><tr>' +
      '<th>Listing</th><th class="r">Price</th><th class="r">Sold 30 d</th><th class="r">Spend 3 d</th>' +
      '<th class="r">Spend 7 d</th><th>Anything on record</th>' +
      '</tr></thead><tbody>' + rows.map(function (it) {
        return '<tr><td>' + adtProductCell(it) + peakChip(it) + rowReread(it) + '</td>' +
          '<td class="r">' + gbp(it.price) + '</td>' +
          '<td class="r">' + cnt(it.sold_30d) + '</td>' +
          '<td class="r">' + gbp(it.spend_3d) + '</td>' +
          '<td class="r">' + gbp(it.spend_7d) + '</td>' +
          '<td>' + (num(it.campaign_count) > 0
            ? campaignsCell(it, false)
            : '<span class="wla-none">no campaign at all</span>') + billedButIdle(it) + '</td></tr>' + periodsRow(it, 6);
      }).join('') + '</tbody></table></div>';
    var held = num(WL.gap.items_held_back), total = num(WL.gap.items_total);
    if (held != null && held > 0) {
      h += '<div class="wla-sub2" style="margin-top:8px">' + cnt(held) + ' more ' + plural(held, 'listing is', 'listings are') +
        ' in no campaign and not on the page, of ' + cnt(total) + ' in all. Choose one account to reach more of them.</div>';
    }
    return h + '</div>';
  }

  /* ── the jump bar and the standing note ───────────────────────────────────────────────────── */
  /* THE THREE CHIPS ARE JUMPS (owner, 16 Nov 2026): "clicking Duplication or Gaps should take me to
     exactly that place on the page." They were already written as anchors and nothing wired them,
     and a bare #wlaDup could not be wired: the shell routes on the hash, so a hash naming no view
     would have sent a reload to the landing page instead of back here. The link therefore carries
     THIS PAGE'S OWN ROUTE with the section as its parameter, which the shell's router reads as this
     page, so a reload or a copied link lands on the page AND on the section. The counts are the
     payload's, untouched. */
  var SECTIONS = ['wlaDup', 'wlaStands', 'wlaGaps'];
  function jumpBar() {
    var C = counts();
    /* 27 Nov (owner): "an ALL box at the start where all listings are shown together" — on while
       no state chip is pressed; pressing it lets any pressed chip go */
    var h = '<div class="wla-jump"><a href="#adtoolItemCampaigns" data-wlafilter="" class="' + (WL.filter ? '' : 'on') + '" title="every active listing, whatever it is in">All' +
      (num(C.active) == null ? '' : '<span class="n">' + cnt(C.active) + '</span>') + '</a>' +
      '<a href="#adtoolItemCampaigns/wlaDup" data-wlafilter="dup" class="dup' + (WL.filter === 'dup' ? ' on' : '') + '" title="the listings live in two or more campaigns at once">Duplication' +
      (num(C.in_many) == null ? '' : '<span class="n">' + cnt(C.in_many) + '</span>') + '</a>';
    /* 27 Nov (owner): the five states. One pressed narrows the list below to exactly those
       listings; pressed again it lets go and the list is every active listing once more. */
    WLA_FILTERS.forEach(function (f) {
      var n = num(C[f[2]]);
      h += '<a href="#adtoolItemCampaigns" data-wlafilter="' + f[0] + '" class="' + (WL.filter === f[0] ? 'on' : '') + '" title="' + esc(f[4]) + '">' + esc(f[1]) +
        (n == null ? '' : '<span class="n">' + cnt(n) + '</span>') + '</a>';
    });
    return h + '</div>';
  }
  function setFilter(k) {
    k = String(k || '');
    WL.filter = (!k || WL.filter === k) ? '' : ((k === 'dup' || wlaFilterDef(k)) ? k : '');
    WL.gap = null; delete WL.err.gap; WL.dup = null; delete WL.err.dup;
    draw();
    if (!WL.filter) return;
    var want = WL.filter;
    if (want === 'dup') { ask('multi', 'dup').then(function () { if (WL.filter === want && $('wlaBody')) draw(); }); return; }
    ask(want, 'gap').then(function () { if (WL.filter === want && $('wlaBody')) draw(); });
  }
  /* scroll a section into view and leave a brief mark on it. Guarded: a section that is not on the
     page yet (its own read has not landed) is simply not jumped to, and nothing throws. */
  function jumpTo(id, push) {
    if (SECTIONS.indexOf(String(id)) < 0) return;
    var el = $(id); if (!el) return;
    try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { el.scrollIntoView(); }
    el.classList.add('wla-jumped');
    setTimeout(function () { var e2 = $(id); if (e2) e2.classList.remove('wla-jumped'); }, 1600);
    /* the hash carries the section so a reload lands back on it. Written without a history entry:
       three chips clicked in turn must not become three steps of the back button. */
    if (push !== false) { try { history.replaceState(null, '', location.pathname + location.search + '#adtoolItemCampaigns/' + id); } catch (e) { /* the scroll already happened */ } }
  }
  /* 27 Nov (owner): the two notes moved to the Extras page, printed there from a read of their own
     (WLA_NOTES below); `D` is that read, and the q / account words are the read's, never this page's */
  function note(D, q, acct) {
    D = D || WL.main || {}; q = q == null ? WL.q : q; acct = acct == null ? WL.account : acct;
    var C = D.counts || {};
    var all = [];
    ((D.items || [])).forEach(function (i) { if (i && typeof i === 'object') { (i.campaigns || []).forEach(function (c) { all.push(c); }); } });
    var readNote = adPanelNote(all);
    var h = '<div class="wla-note">' +
      'Active listings only' + (q ? ', matching "' + esc(q) + '"' : '') +
      (acct ? ', on ' + esc(acct) : ', across all accounts') + '. ' +
      'A campaign membership and its ad status are readings taken when that campaign\'s ads were last read, ' +
      'which can be hours or weeks ago, so each card carries the date of its own reading.' +
      (readNote ? ' ' + esc(readNote) : '');
    /* the three states must add up to the active listing count, and the engine counts that again
       straight from the listing table. If the two ever disagree the page says so rather than
       quietly showing a short list as though it were the whole shop. */
    var a = num(C.active), real = num(D.active_counted);
    if (!q && a != null && real != null && a !== real) {
      h += ' <b>The counts cover ' + cnt(a) + ' listings and there are ' + cnt(real) + ' active, so ' +
        cnt(Math.abs(real - a)) + ' did not come back in this read.</b>';
    }
    h += ' <b>Everything on this page is a reading, except the two controls in Duplication: those act on eBay, ' +
      'and each one asks before it goes.</b>';
    /* WHAT COUNTS AS BEING IN A CAMPAIGN, in the engine's own words (16 Nov). It is the one rule
       every advertising page now takes its verdict from, so it is printed from the answer rather
       than described here: a rule that changed would otherwise go on being described the old way. */
    var lrule = String((D.rules || {}).live || '');
    if (lrule) h += ' <b>What counts as being in a campaign.</b> ' + esc(lrule);
    /* WHAT MAKES THIS PAGE LIVE, in the engine's words and never in this file's: the cadence, the
       two bounds and the reason the fleet is not watched are all figures over there. */
    var wrule = String((D.rules || {}).watch || '');
    if (wrule) h += ' <b>This page is live.</b> ' + esc(wrule);
    /* THE PEAK CHIP IS NOT A READING OF EBAY, and this page's whole note is about readings, so the
       one line that says so comes from the engine rather than from here: a sentence typed in this
       file would go on being printed after the rule behind it changed. */
    var peakN = num(D.peak_listings), peakRule = String(((D.rules || {}).peak) || '');
    if (peakRule) {
      h += ' <b>The peak chip is not a reading.</b> ' + esc(peakRule) +
        (peakN == null ? '' : ' ' + cnt(peakN) + ' ' + plural(peakN, 'listing is', 'listings are') + ' on that list in this read.');
    }
    if (D.computed_at) h += ' Worked out at ' + esc(String(D.computed_at).slice(11, 16)) + ' UTC.';
    return h + '</div>';
  }
  /* the Extras page's mount: one read of the whole list, the two notes from it */
  window.WLA_NOTES = { mount: function (host) {
    if (!host) return;
    host.innerHTML = '<div class="wla-note">Reading\u2026</div>';
    api('adtoolItemCampaigns', {}).then(function (d) {
      if (!document.body.contains(host)) return;
      host.innerHTML = note(d || {}, '', '') + periodsNote(d || {});
    })['catch'](function (e) { host.innerHTML = '<div class="wla-note">The notes could not be read \u2014 ' + esc((e && e.message) || 'no answer') + '</div>'; });
  } };

  /* ── draw and wire ────────────────────────────────────────────────────────────────────────── */
  function draw() {
    var box = $('wlaBody'); if (!box) return;
    /* 27 Nov (owner): "the entire page shows only those listings that are clicked, nothing else" —
       the chips, then one list; the two notes live on the Extras page */
    box.innerHTML = jumpBar() + (WL.filter === 'dup' ? dupSection() : standsSection());
    wire(box);
    /* a reload that named a section lands on it, once. The hash is already right, so it is not
       written again. */
    if (WL.jump) { var want = WL.jump; WL.jump = ''; jumpTo(want, false); }
  }

  function wire(box) {
    var ps = box.querySelectorAll('[data-wlapause]');
    for (var i = 0; i < ps.length; i++) ps[i].onclick = function () { pause(this); };
    var rs = box.querySelectorAll('[data-wlarm]');
    for (var j = 0; j < rs.length; j++) rs[j].onclick = function () { remove(this); };
    /* the per-listing re-read, on every row of all three sections */
    var rr = box.querySelectorAll('[data-wlare]');
    for (var k = 0; k < rr.length; k++) rr[k].onclick = function () { reread(this.getAttribute('data-wlare'), this); };
    /* the three jump chips. A middle-click or a meta-click is left to the browser, which is how
       every other link in this portal behaves. */
    var js = box.querySelectorAll('[data-wlajump]');
    for (var m = 0; m < js.length; m++) js[m].onclick = function (ev) {
      if (ev && (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button === 1)) return;
      if (ev && ev.preventDefault) ev.preventDefault();
      jumpTo(this.getAttribute('data-wlajump'), true);
    };
    var fs = box.querySelectorAll('[data-wlafilter]');
    for (var q = 0; q < fs.length; q++) fs[q].onclick = function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      setFilter(this.getAttribute('data-wlafilter'));
    };
  }

  function parts(el, attr) { return String(el.getAttribute(attr) || '').split('|'); }

  /* the pause control from Wrong advertising, with its own words: eBay stops charging clicks for
     this listing in this campaign, and the listing stays in the campaign */
  function pause(el) {
    if (WL.acting) return;
    var p = parts(el, 'data-wlapause'), nm = el.getAttribute('data-nm') || p[1];
    if (p.length < 3 || !p[0] || !p[1] || !p[2]) { toast('That row does not carry enough to act on.'); return; }
    if (!confirm('Pause this ad on eBay?\n\nListing ' + p[2] + ' in "' + nm + '" (' + p[0] + '). eBay stops charging clicks for it in that campaign. The listing stays in the campaign. This acts on eBay itself.')) return;
    WL.acting = true; el.disabled = true; el.textContent = '…';
    api('adsPauseListing', { account: p[0], campaign_id: p[1], listing_id: p[2] }).then(function (r) {
      WL.acting = false;
      toast(r && r.confirmed_from_ebay ? 'Paused: eBay confirms the ad is now ' + String(r.ad_status || 'paused') : 'Pause sent to eBay');
      loadAll();
    }).catch(function (e) {
      WL.acting = false; el.disabled = false; el.textContent = '✕ Pause this ad';
      toast('eBay refused: ' + ((e && e.message) || 'the pause did not go through'));
    });
  }
  /* the remove control from Campaign watch: the listing leaves the campaign altogether */
  function remove(el) {
    if (WL.acting) return;
    var p = parts(el, 'data-wlarm'), nm = el.getAttribute('data-nm') || p[1];
    if (p.length < 3 || !p[0] || !p[1] || !p[2]) { toast('That row does not carry enough to act on.'); return; }
    if (!confirm('Remove item ' + p[2] + ' from "' + nm + '"?\n\nThe listing leaves that campaign on eBay. This acts on eBay itself.')) return;
    WL.acting = true; el.disabled = true; el.textContent = '…';
    api('campaignRemoveItem', { account: p[0], campaign_id: p[1], listing_id: p[2] }).then(function (res) {
      WL.acting = false;
      toast(res && res.shadow
        ? 'Recorded, nothing sent: ' + String(res.would_do || 'the live write is held')
        : 'Removed from "' + String((res && res.campaign) || nm) + '".');
      loadAll();
    }).catch(function (e) {
      WL.acting = false; el.disabled = false; el.textContent = 'Remove from this campaign';
      toast((e && e.message) || 'Could not remove it.');
    });
  }
})();

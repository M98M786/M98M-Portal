/* view-approvedArchive.js — 22 Oct (owner): "approved items will have a proper presentational
 * archive, and from that page I will select a lister and then send the listing." Approval no longer
 * assigns a lister (actionDecideHunt_ only approves); this page is the second step. Two sections:
 * PENDING SEND — approved items with no listing task yet, each a product card with a send form
 * (account · campaign type · lister → Send, which creates the listing_new task via huntSendToLister);
 * and SENT — items already handed to a lister, with who holds it and the status. Reads approvedArchive.
 * Reuses the shared hu-* card styles. Profit/ROI ride only for roles the server lets see them. */
(function () {
  'use strict';

  var AA_ROLES = ['Management', 'Ops Head', 'Team Lead', 'Listing Manager'];

  VIEW_CSS.push(
    '.aa-tiles{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:14px}' +
    '.aa-tile{border:1px solid var(--gold-line);border-radius:12px;padding:13px 15px;background:var(--panel-2)}' +
    '.aa-tile .k{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);font-weight:800}' +
    '.aa-tile b{display:block;font-size:22px;font-weight:800;margin-top:5px;font-variant-numeric:tabular-nums}' +
    /* 13 Nov (owner): the per-lister load, on the page where the sending decision is made */
    '.aa-load{margin:0 0 14px}' +
    '.aa-load-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:8px}' +
    '.aa-load-h b{font-size:12.5px;font-weight:800}' +
    '.aa-load-h span{font-size:11px;color:var(--text-3);font-weight:600;line-height:1.5}' +
    '.aa-lgrid{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(190px,1fr))}' +
    '.aa-l{border:1px solid var(--gold-line);border-radius:12px;padding:11px 13px;background:var(--panel-2)}' +
    '.aa-l .n{font-size:12.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.aa-l .r{font-size:10px;color:var(--text-3);font-weight:700;text-transform:uppercase;letter-spacing:.06em}' +
    '.aa-l b{display:block;font-size:26px;font-weight:800;margin:6px 0 1px;font-variant-numeric:tabular-nums;line-height:1}' +
    '.aa-l .w{font-size:10.5px;color:var(--text-3);font-weight:700}' +
    '.aa-l .d{font-size:10.5px;color:var(--text-2);font-weight:600;margin-top:6px;line-height:1.5}' +
    '.aa-l.free{border-color:rgba(72,199,142,.45)}.aa-l.free b{color:var(--ok)}' +
    '.aa-l.busy{border-color:rgba(255,159,67,.45)}.aa-l.busy b{color:var(--warn)}' +
    '.aa-l.heavy{border-color:rgba(240,96,90,.5)}.aa-l.heavy b{color:var(--bad)}' +
    '.aa-l .late{color:var(--bad);font-weight:800}' +
    /* 20 Nov (owner): the three separate numbers under the big one */
    '.aa-l3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:9px;padding-top:8px;border-top:1px solid var(--gold-line)}' +
    '.aa-l3 span{display:block;min-width:0}' +
    '.aa-l3 b{display:block;font-size:17px;font-weight:800;margin:0 0 1px;line-height:1.1;font-variant-numeric:tabular-nums}' +
    '.aa-l3 em{display:block;font-style:normal;font-size:9.5px;text-transform:uppercase;letter-spacing:.05em;color:var(--text-3);font-weight:800;line-height:1.3}' +
    '.aa-l3 i{display:block;font-style:normal;font-size:10px;color:var(--text-2);font-weight:600;margin-top:2px}' +
    '.aa-l3 .iss b{color:var(--warn)}.aa-l3 .rev b{color:var(--gold-a)}' +
    '.aa-grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(320px,1fr))}' +
    '.aa-card{border:1px solid var(--gold-line);border-radius:14px;background:var(--panel-2);overflow:hidden;display:flex;flex-direction:column}' +
    '.aa-card .aa-hd{display:flex;gap:11px;padding:12px 13px;border-bottom:1px solid var(--gold-line)}' +
    '.aa-img{width:62px;height:62px;border-radius:10px;object-fit:cover;background:var(--panel);border:1px solid var(--gold-line);flex:none}' +
    '.aa-t{font-weight:800;font-size:13px;line-height:1.25;max-height:3.2em;overflow:hidden}' +
    '.aa-meta{font-size:11px;color:var(--text-3);font-weight:700;margin-top:4px}' +
    '.aa-nums{display:flex;flex-wrap:wrap;gap:6px;padding:10px 13px}' +
    '.aa-num{font-size:11px;font-weight:700;background:var(--panel);border:1px solid var(--gold-line);border-radius:8px;padding:3px 8px}' +
    '.aa-num b{color:var(--gold-a)}' +
    '.aa-links{display:flex;flex-wrap:wrap;gap:8px;padding:0 13px 10px}' +
    '.aa-links a{font-size:11px;font-weight:800}' +
    '.aa-send{margin-top:auto;padding:11px 13px;border-top:1px solid var(--gold-line);background:var(--panel)}' +
    '.aa-send .aa-row{display:grid;gap:8px;grid-template-columns:1fr 1fr;margin-bottom:8px}' +
    '.aa-in{width:100%;padding:8px 10px;border-radius:9px;border:1px solid var(--gold-line-hi);background:var(--panel-2);color:var(--text);font:inherit;font-weight:700;font-size:12px}' +
    '.aa-send label{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:var(--text-3);font-weight:800;margin-bottom:3px}' +
    /* 7 Dec (owner): a pick of yours is final — the label says so, the line under the form says what is kept */
    '.aa-send label .pk{color:var(--ok);text-transform:none;letter-spacing:0;font-weight:800}.aa-send label .au{color:var(--text-3);text-transform:none;letter-spacing:0;font-weight:600}' +
    '.aa-in.picked{border-color:rgba(72,199,142,.6);box-shadow:inset 0 0 0 1px rgba(72,199,142,.25)}' +
    '.aa-lock{display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:10.5px;color:var(--text-3);font-weight:600;margin:-2px 0 8px;line-height:1.4}.aa-lock b{color:var(--ok);font-weight:800}.aa-lock a{color:var(--text-3);cursor:pointer;white-space:nowrap}.aa-lock a:hover{color:var(--bad)}' +
    '.aa-card.leaving{opacity:0;transform:scale(.97);transition:opacity .25s,transform .25s}' +
    '.aa-stale{font-size:11px;color:var(--text-3);font-weight:600;margin:-6px 0 10px}' +
    '.aa-q{border:1px solid var(--gold-a);background:var(--panel-2);border-radius:12px;padding:10px 14px;margin-bottom:12px;font-size:12.5px;color:var(--text-2)}.aa-q b{color:var(--text)}' +
    '.aa-q-list{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:6px}.aa-q-item{font-size:12px}.aa-q-item i{color:var(--text-3);font-style:normal;font-weight:700}' +
    '.aa-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}' +
    '.aa-tab{padding:9px 15px;border-radius:10px;border:1px solid var(--gold-line);background:var(--panel-2);color:var(--text-2);font-weight:800;font-size:12.5px;cursor:pointer}' +
    '.aa-tab.on{background:var(--gold-a);color:#1a1204;border-color:var(--gold-a)}' +
    '.aa-tbl{width:100%;border-collapse:collapse;font-size:12.5px;min-width:620px}' +
    '.aa-tbl th{font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--text-3);text-align:left;padding:8px 10px;border-bottom:1px solid var(--gold-line);font-weight:800}' +
    '.aa-tbl td{padding:8px 10px;border-bottom:1px solid var(--gold-line)}' +
    '.aa-empty{color:var(--text-2);font-weight:700;padding:16px 0}.aa-empty span{display:block;color:var(--text-3);font-weight:600;font-size:12.5px;margin-top:4px}'
  );

  /* `load` is deliberately absent until listingLoad answers: undefined means "not asked yet" and
     draws nothing, null means "asked and refused" and says so. */
  var AA = { data: null, sentData: null, tab: 'pending', accounts: [], listers: [], autoListers: [], autoAccounts: [], seq: 0, sentSeq: 0, loadErr: '',
    /* 7 Dec (owner): picks are FINAL and the auto-deal is STABLE. `picks` = the owner's own choices per card (kept
       on the server in the pending card, so a reload, another screen and the night's top-up all see them);
       `auto` = the dealt account/lister a card got the first time it was drawn — a card leaving no longer
       shifts every other card's deal; `dirty` = picks saved here but not yet confirmed by the server. */
    picks: {}, auto: {}, autoN: 0, dirty: {}, saveT: {}, lastIds: '', fromCache: false,
    /* 11 Dec (owner: "three times they reverted back to me"): `queue` = Sends the sheet has not yet taken.
       The sheet refuses a Send with "the hunting sheet is busy" whenever its one script lock is held by
       anything else (another Send, the engine's order-book writes, the 15-minute mirror and signals jobs)
       and the page used to put the card straight back. Now a pressed Send is a promise: it waits in this
       queue (kept in localStorage too, so a reload or a closed tab does not lose it) and is retried until
       the sheet takes it. Only a real refusal (not busy, not a timeout) brings a card back. */
    queue: [], qBusy: {}, qTimer: null };
  var AA_CACHE_KEY = 'm98m:aa:cache';
  var AA_QUEUE_KEY = 'm98m:aa:sendq';
  var AA_Q_GIVE_UP_MS = 30 * 60000;          /* half an hour of "busy" is no longer a busy sheet — the card comes back with the reason */
  var AA_Q_RETRYABLE = /busy|request failed|did not answer|still connecting|overloaded|timed? ?out|failed to fetch|network|load failed|abort|rate limit|too many|try again|navigated away/i;

  /* 22 Oct (owner): auto-select the deadline as a datetime-local value, so the owner never types it.
     13 Nov (owner): "auto select the date two days into the future, don't select Sunday rather skip
     to Monday" — two days after today in Pakistan time, 11:59 PM; a Sunday moves to the Monday.
     PKT is UTC+5; a datetime-local wants local wall time. */
  function aaTodayEndPkt(nowMs) {
    var pk = new Date((nowMs == null ? Date.now() : nowMs) + 5 * 3600000 + 2 * 86400000);   // PKT, two days on
    if (pk.getUTCDay() === 0) { pk = new Date(pk.getTime() + 86400000); }                    // Sunday → Monday
    var y = pk.getUTCFullYear(), m = ('0' + (pk.getUTCMonth() + 1)).slice(-2), d = ('0' + pk.getUTCDate()).slice(-2);
    return y + '-' + m + '-' + d + 'T23:59';
  }
  /* 13 Nov (owner): "Lister selection alternating between four Listers" — the auto-pick rotates
     round-robin, card by card, across the listing staff (Item Lister + Listing Manager roles). */
  /* 14 Nov (owner): "Husnain Naeem is removed listers, and also in listers selections" — the Team
     Lead is no longer asked for at all, so he sits in neither the workload boxes nor the Lister
     dropdown; both are drawn from this one list, so they cannot disagree. */
  var AA_LISTER_ROLES = ['Item Lister', 'Listing Manager'];
  function aaComputeAutoListers() {
    AA.autoListers = AA.listers.filter(function (l) { return l.role === 'Item Lister' || l.role === 'Listing Manager'; })
      .map(function (l) { return l.email; });
  }
  /* 13 Nov (owner): "auto selections of all accounts except for Rabia & Yaseen" — every pending card
     gets an account, dealt round-robin across the accounts that are not Rabia's or Yaseen's.
     5 Dec (owner): ABRT is in hibernation (account switched off, not working) — never auto-pick it
     either; it stays in the list so it can be chosen by hand when wanted. */
  var AA_NO_AUTO = /\b(rabia|yaseen|abrt)\b/i;
  function aaComputeAutoAccounts() {
    AA.autoAccounts = AA.accounts.filter(function (a) { return !AA_NO_AUTO.test(a); });
  }
  /* the hunter's own "Account Selected" still pre-fills the box — unless it names a hibernated
     account (ABRT): then the card falls back to the auto-pick like any other */
  function aaAccountHint(v) { v = aaStr(v); return /\babrt\b/i.test(v) ? '' : v; }

  function aaStr(v) { return String(v == null ? '' : v).replace(/^\s+|\s+$/g, ''); }
  function aaAttr(v) { return esc(aaStr(v)).replace(/"/g, '&quot;'); }
  function aaMoney(v) { var n = Number(String(v).replace(/[£$,]/g, '')); return isFinite(n) && n !== 0 ? '£' + n.toFixed(2) : aaStr(v); }
  function aaLink(url, label) {
    var u = aaStr(url); if (!/^https?:\/\//i.test(u)) { return ''; }
    var safe = typeof safeUrl === 'function' ? safeUrl(u) : u; if (!safe) { return ''; }
    return '<a href="' + esc(safe) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + '</a>';
  }

  function aaStatusPill(st) {
    st = aaStr(st);
    if (st === 'Completed') { return '<span class="pill hu-ok">Listed</span>'; }
    if (st === 'Submitted — awaiting approval') { return '<span class="pill">Submitted</span>'; }
    if (st === 'Working' || st === 'Updated') { return '<span class="pill hu-rev">Being listed</span>'; }
    return '<span class="pill hu-wait">Not started</span>';
  }

  function aaPickFrom(pk) {
    pk = pk || {};
    return { account: aaStr(pk.account), lister_email: aaStr(pk.lister_email), advertising_type: aaStr(pk.advertising_type), deadline_pkt: aaStr(pk.deadline_pkt) };
  }
  function aaHasPick(pk) { return !!(pk && (pk.account || pk.lister_email || pk.advertising_type || pk.deadline_pkt)); }
  /* the dealt account/lister for a card, decided once and remembered (the hunter's own account hint still wins for the account) */
  function aaAutoFor(id, h) {
    if (AA.auto[id]) { return AA.auto[id]; }
    var n = AA.autoN++;
    AA.auto[id] = { account: aaAccountHint(h.account_hint) || (AA.autoAccounts.length ? AA.autoAccounts[n % AA.autoAccounts.length] : ''),
      lister: AA.autoListers.length ? AA.autoListers[n % AA.autoListers.length] : '' };
    return AA.auto[id];
  }
  function aaCard(h, canSend, idx) {
    var id = aaStr(h.hunt_id);
    var au = aaAutoFor(id, h), pk = AA.picks[id] || null;
    var autoL = (pk && pk.lister_email) || au.lister;
    var autoA = (pk && pk.account) || au.account;
    var campSel = (pk && pk.advertising_type) || aaStr(h['CPC Selling Chance']);
    var dueSel = (pk && pk.deadline_pkt) || aaTodayEndPkt();
    var tag = function (k) { return pk && pk[k] ? ' <span class="pk">· your pick ✓</span>' : ' <span class="au">· auto</span>'; };
    var cls = function (k) { return pk && pk[k] ? ' picked' : ''; };
    var img = aaStr(h['Image Link']);
    var nums = '';
    function num(label, v, money) { var val = money ? aaMoney(v) : aaStr(v); if (!val || val === '0') { return; } nums += '<span class="aa-num">' + esc(label) + ' <b>' + esc(val) + '</b></span>'; }
    num('Source', h['Source Price'], true);
    num('Sell', h['E-Bey Caluclator + £4'], true);
    if (h['Our Profit'] !== undefined) { num('Profit', h['Our Profit'], true); num('ROI', h['ROI'] ? aaStr(h['ROI']) + '%' : '', false); }
    num('Top-3 / 30d', h['TOP THREE SALES'], false);
    num('Sell-through', h['Sell Through'], false);
    var links = [aaLink(h['Product Link 1 Main supplier'], 'Supplier'), aaLink(h['Ebay Link'], 'eBay'),
      aaLink(h['Main Keyword Terapeak link'], 'Terapeak'), aaLink(h['Temu Link'], 'Temu')].filter(Boolean).join('');
    var when = (typeof fmtPkt === 'function' ? fmtPkt(h.ts, true) : '') || '';
    var who = aaStr(h.hunter_name) || aaStr(h.hunter_email);

    var send = '';
    if (canSend) {
      send = '<div class="aa-send">' +
        '<div class="aa-row">' +
          '<div><label>Account' + tag('account') + '</label><select class="aa-in' + cls('account') + '" data-aa-acc="' + aaAttr(id) + '"><option value="">— choose —</option>' + aaAccountOpts(autoA) + '</select></div>' +
          '<div><label>Campaign type' + (pk && pk.advertising_type ? tag('advertising_type') : '') + '</label><select class="aa-in' + cls('advertising_type') + '" data-aa-camp="' + aaAttr(id) + '"><option value="">— choose —</option>' + aaCampOpts(campSel, aaStr(h['CPC Selling Chance'])) + '</select></div>' +
        '</div>' +
        '<div class="aa-row">' +
          '<div><label>Lister' + tag('lister_email') + '</label><select class="aa-in' + cls('lister_email') + '" data-aa-lister="' + aaAttr(id) + '"><option value="">— choose —</option>' + aaListerOpts(autoL) + '</select></div>' +
          '<div><label>Deadline (PKT)' + (pk && pk.deadline_pkt ? tag('deadline_pkt') : '') + '</label><input class="aa-in' + cls('deadline_pkt') + '" type="datetime-local" data-aa-due="' + aaAttr(id) + '" value="' + aaAttr(dueSel) + '"></div>' +
        '</div>' +
        '<div class="aa-lock" data-aa-lockline="' + aaAttr(id) + '">' + aaLockLine(id) + '</div>' +
        '<button class="btn-gold" data-aa-send="' + aaAttr(id) + '" style="width:100%">Send to lister</button>' +
      '</div>';
    } else {
      send = '<div class="aa-send"><div class="hu-hint" style="margin:0">Management sends this to a lister.</div></div>';
    }

    return '<div class="aa-card" data-aa-card="' + aaAttr(id) + '">' +
      '<div class="aa-hd">' +
        (img && (typeof safeUrl !== 'function' || safeUrl(img)) ? '<img class="aa-img" loading="lazy" src="' + esc(typeof safeUrl === 'function' ? safeUrl(img) : img) + '" alt="">' : '<div class="aa-img"></div>') +
        '<div><div class="aa-t">' + esc(aaStr(h['Title']) || id) + '</div>' +
          '<div class="aa-meta"><span class="mono">' + esc(id) + '</span>' + (who ? ' · ' + esc(who) : '') + (when ? ' · ' + esc(when) : '') +
          (aaStr(h['Seasonal']) ? ' · ' + esc(aaStr(h['Seasonal'])) : '') + '</div></div>' +
      '</div>' +
      (nums ? '<div class="aa-nums">' + nums + '</div>' : '') +
      (links ? '<div class="aa-links">' + links + '</div>' : '') +
      send +
    '</div>';
  }

  function aaAccountOpts(hint) {
    return AA.accounts.map(function (a) {
      return '<option value="' + aaAttr(a) + '"' + (aaStr(hint) && aaStr(hint) === a ? ' selected' : '') + '>' + esc(a) + '</option>';
    }).join('');
  }
  function aaCampOpts(cur, hunt) {
    var types = (AA.data && AA.data.advertising_types) || [];
    return types.map(function (t) { return '<option value="' + aaAttr(t) + '"' + (aaStr(cur) === aaStr(t) ? ' selected' : '') + '>' + esc(t) + (aaStr(hunt == null ? cur : hunt) === aaStr(t) ? ' — hunt pick' : '') + '</option>'; }).join('');
  }
  /* the line under the form: what of yours is kept, and that the night sends it exactly so */
  function aaLockLine(id) {
    var pk = AA.picks[id];
    if (!aaHasPick(pk)) { return '<span>Auto picks — change any box and your choice is kept as final, here and for the night’s top-up.</span>'; }
    var kept = [];
    if (pk.account) { kept.push('account'); } if (pk.lister_email) { kept.push('lister'); } if (pk.advertising_type) { kept.push('campaign'); } if (pk.deadline_pkt) { kept.push('deadline'); }
    return '<span><b>Your ' + kept.join(', ') + ' kept as final</b>' + (AA.dirty[id] ? ' · saving…' : ' ✓') + ' — the night’s top-up sends it exactly so (11 per lister at most).</span><a data-aa-unpick="' + aaAttr(id) + '">forget my picks</a>';
  }
  function aaPaintLock(id) {
    var el = document.querySelector('[data-aa-lockline="' + id.replace(/"/g, '') + '"]'); if (el) { el.innerHTML = aaLockLine(id); }
    var card = document.querySelector('[data-aa-card="' + id.replace(/"/g, '') + '"]'); if (!card) { return; }
    var pk = AA.picks[id] || {};
    var map = { 'data-aa-acc': 'account', 'data-aa-camp': 'advertising_type', 'data-aa-lister': 'lister_email', 'data-aa-due': 'deadline_pkt' };
    Object.keys(map).forEach(function (a) {
      var inp = card.querySelector('[' + a + ']'); if (!inp) { return; }
      inp.classList.toggle('picked', !!pk[map[a]]);
      var lab = inp.parentNode && inp.parentNode.querySelector('label'); if (!lab) { return; }
      var base = lab.textContent.replace(/\s*·.*$/, '');
      lab.innerHTML = esc(base) + (pk[map[a]] ? ' <span class="pk">· your pick ✓</span>' : (map[a] === 'account' || map[a] === 'lister_email' ? ' <span class="au">· auto</span>' : ''));
    });
  }
  /* 7 Dec (owner): "whatever I overwrite with my own selection, take it as final." A change in any box is kept on
     the card itself through the sheet (huntSendPick) — a reload, another manager's screen and the night's top-up
     all see it. Saved 700 ms after the last change; an empty field clears that field. */
  function aaSavePick(id) {
    clearTimeout(AA.saveT[id]);
    AA.dirty[id] = true; aaPaintLock(id);
    AA.saveT[id] = setTimeout(function () {
      var pk = AA.picks[id] || aaPickFrom(null);
      api('huntSendPick', { hunt_id: id, account: pk.account, lister_email: pk.lister_email, advertising_type: pk.advertising_type, deadline_pkt: pk.deadline_pkt }).then(function (r) {
        delete AA.dirty[id];
        if (r && r.pick) { AA.picks[id] = aaPickFrom(r.pick); }
        var h = ((AA.data && AA.data.pending_send) || []).filter(function (c) { return aaStr(c.hunt_id) === id; })[0]; if (h) { h.pick = r && r.pick ? r.pick : null; aaCacheWrite(); }
        aaPaintLock(id);
      }).catch(function (e) {
        delete AA.dirty[id]; aaPaintLock(id);
        toast('Your pick on ' + id + ' was NOT kept — ' + String((e && e.message) || e));
      });
    }, 700);
  }
  function aaForgetPick(id) {
    delete AA.picks[id]; delete AA.dirty[id]; clearTimeout(AA.saveT[id]);
    api('huntSendPick', { hunt_id: id, clear: true }).catch(function () {});
    var h = ((AA.data && AA.data.pending_send) || []).filter(function (c) { return aaStr(c.hunt_id) === id; })[0]; if (h) { delete h.pick; aaCacheWrite(); }
    var card = document.querySelector('[data-aa-card="' + id.replace(/"/g, '') + '"]');
    if (card && h) { var tmp = document.createElement('div'); tmp.innerHTML = aaCard(h, true, 0); card.parentNode.replaceChild(tmp.firstChild, card); }
  }
  /* 7 Dec (owner: "pathetically slow"): the last good archive is kept in this browser, so the page paints the
     instant it opens and the fresh read only reconciles — cards that left go, new ones arrive, picks stay. */
  function aaCacheWrite() {
    try { if (AA.data) { localStorage.setItem(AA_CACHE_KEY, JSON.stringify({ at: Date.now(), data: { pending_send: AA.data.pending_send || [], counts: AA.data.counts || {}, can_send: AA.data.can_send, advertising_types: AA.data.advertising_types || [] }, accounts: AA.accounts, listers: AA.listers })); } } catch (e) {}
  }
  function aaCacheRead() {
    try { var c = JSON.parse(localStorage.getItem(AA_CACHE_KEY) || 'null'); if (c && c.data && Date.now() - (c.at || 0) < 3 * 86400000) { return c; } } catch (e) {}
    return null;
  }
  /* ---- the sending queue ---- */
  function aaQRead() {
    try { var q = JSON.parse(localStorage.getItem(AA_QUEUE_KEY) || '[]'); if (Array.isArray(q)) { return q.filter(function (x) { return x && x.id && x.payload; }); } } catch (e) {}
    return [];
  }
  function aaQWrite() { try { localStorage.setItem(AA_QUEUE_KEY, JSON.stringify(AA.queue)); } catch (e) {} }
  function aaQueued(id) { return AA.queue.filter(function (x) { return x.id === id; })[0] || null; }
  function aaQDrop(id) { AA.queue = AA.queue.filter(function (x) { return x.id !== id; }); delete AA.qBusy[id]; aaQWrite(); }
  /* a Send the owner pressed: the card is already gone from the board; from here the queue owns it */
  function aaQueueAdd(id, payload, card, account, lister) {
    if (aaQueued(id)) { return; }
    AA.queue.push({ id: id, payload: payload, card: card || null, account: account, lister: lister, since: Date.now(), tries: 0, last: '' });
    aaQWrite();
    aaQueueRun();
  }
  /* one pass: every queued Send that is not in flight goes to the sheet; busy answers come back here */
  function aaQueueRun() {
    clearTimeout(AA.qTimer); AA.qTimer = null;
    if (!AA.queue.length) { aaPaintQueue(); return; }
    if (typeof STATE === 'undefined' || !(STATE.idToken || STATE.session)) { AA.qTimer = setTimeout(aaQueueRun, 4000); return; }
    AA.queue.forEach(function (q) {
      if (AA.qBusy[q.id]) { return; }
      var waitMs = q.tries ? Math.min(8000 * q.tries, 30000) : 0;
      if (q.nextAt && q.nextAt > Date.now()) { return; }
      if (!q.nextAt && waitMs) { q.nextAt = Date.now() + waitMs; return; }
      AA.qBusy[q.id] = true; q.tries += 1; q.nextAt = 0; aaQWrite();
      var id = q.id;
      api('huntSendToLister', q.payload).then(function (r) {
        delete AA.qBusy[id];
        if (!aaQueued(id)) { return; }
        aaQDrop(id); delete AA.picks[id];
        toast('Sent ' + id + ' to ' + (aaStr(r && r.assigned_to).split('@')[0] || aaStr(q.lister).split('@')[0] || 'the lister') + ' \u2713');
        aaAfterSent(id, r, q.account, q.lister);
        aaPaintQueue();
      }).catch(function (e) {
        delete AA.qBusy[id];
        if (!aaQueued(id)) { return; }
        var msg = String((e && e.message) || '');
        /* the sheet says a lister already holds it — a retry after a lost answer, or an earlier Send that did land */
        if (/already with/i.test(msg)) {
          aaQDrop(id); delete AA.picks[id];
          toast('Already with a lister \u2014 ' + msg.replace(/\s*\u2014\s*refresh the archive\.?$/i, '').replace(/^this item is already with\s*/i, '') + ' \u00b7 off the board');
          aaAfterSent(id, null, q.account, q.lister);
          aaPaintQueue();
          return;
        }
        var busy = AA_Q_RETRYABLE.test(msg) || !msg;
        if (busy && Date.now() - (q.since || 0) < AA_Q_GIVE_UP_MS) {
          q.last = msg || 'no answer'; q.nextAt = Date.now() + Math.min(8000 * q.tries, 30000); aaQWrite();
          aaPaintQueue();
          return;
        }
        /* a real refusal: the card comes back at the top with the picks as they were */
        aaQDrop(id);
        if (q.card && AA.data) { AA.data.pending_send = [q.card].concat((AA.data.pending_send || []).filter(function (c) { return aaStr(c.hunt_id) !== id; })); AA.data.counts = AA.data.counts || {}; AA.data.counts.pending_send = AA.data.pending_send.length; }
        AA.lastIds = ''; aaPaint();
        toast('NOT sent \u2014 ' + (msg || 'no answer') + ' \u00b7 the card is back on the board');
      });
    });
    aaPaintQueue();
    var soonest = 0;
    AA.queue.forEach(function (q) { if (!AA.qBusy[q.id] && q.nextAt && (!soonest || q.nextAt < soonest)) { soonest = q.nextAt; } });
    if (soonest) { AA.qTimer = setTimeout(aaQueueRun, Math.max(500, soonest - Date.now())); }
    else if (AA.queue.length) { AA.qTimer = setTimeout(aaQueueRun, 10000); }   /* all in flight: look again when they answer */
  }
  /* the strip above the cards: what is waiting for the sheet right now */
  function aaPaintQueue() {
    var box = $('aaQueue'); if (!box) { return; }
    if (!AA.queue.length) { box.innerHTML = ''; box.style.display = 'none'; return; }
    box.style.display = '';
    box.innerHTML = '<div class="aa-q"><b>' + AA.queue.length + ' Send' + (AA.queue.length === 1 ? '' : 's') + ' in the queue</b> \u2014 the sheet takes each one as soon as it is free; nothing comes back to the board for a busy sheet.' +
      '<div class="aa-q-list">' + AA.queue.map(function (q) {
        var st = AA.qBusy[q.id] ? 'sending now\u2026' : (q.tries ? 'sheet busy \u00b7 retry ' + (q.tries + 1) + ' in a moment' : 'waiting');
        return '<span class="aa-q-item"><span class="mono">' + esc(q.id) + '</span> ' + esc(aaStr((q.card && q.card['Title']) || '').slice(0, 48)) + ' \u2192 ' + esc(aaStr(q.lister).split('@')[0] || '?') + ' \u00b7 ' + esc(aaStr(q.account)) + ' <i>' + st + '</i></span>';
      }).join('') + '</div></div>';
  }
  function aaListerOpts(sel) {
    return AA.listers.map(function (l) { return '<option value="' + aaAttr(l.email) + '"' + (aaStr(sel) && aaStr(sel) === aaStr(l.email) ? ' selected' : '') + '>' + esc(l.name) + '</option>'; }).join('');
  }

  /* ---------- who is holding how much, right now (owner, 13 Nov) ----------
     "boxes at the top showing how many items each lister already has assigned right now, so we
     know how many more to send them, and how many are still pending on their portal where they
     have not added the draft link yet."
     THOSE TWO ARE ONE NUMBER, and the page says so instead of printing it twice: adding the draft
     link hands the task to the go-live desk, so a listing still sitting with a lister is exactly a
     listing with no draft link yet. Checked against the live book before building this — all four
     listers held zero drafted items; every drafted one had already moved to the go-live holder.
     The same engine read Hunt approvals uses (listingLoad), so there is one source of truth for
     the workload and no second route to keep in step. It is fetched AFTER the archive paints, so
     the page opens no slower than it does today.
     Ordered with the most room first: this page exists to choose who gets the next one. */
  var AA_SUBMITTED = 'Submitted — awaiting approval';   // the TASKS tab's own words, em dash included
  function aaLoadLoad() {
    if (typeof engineCall !== 'function') { return; }
    engineCall('listingLoad', {}, 20000).then(function (d) {
      AA.load = (d && d.tasks) || [];
      AA.loadRev = (d && d.revisions) || [];
      AA.loadIss = (d && d.issues) || [];
      AA.loadDays = (d && d.history_days) || 60;
      AA.loadErr = '';
      aaSentFromLoad();
      aaPaintTop();
      aaPaint();
    }).catch(function (e) {
      AA.load = null; AA.loadErr = (e && e.message) || 'no answer';
      aaPaintLoad();
    });
  }
  function aaPaintLoad() {
    var box = $('aaLoad'); if (!box) { return; }
    if (AA.load === undefined) { return; }
    if (AA.load === null) {
      box.innerHTML = '<div class="aa-load-h"><b>Lister workload</b><span>could not be read \u2014 ' + esc(AA.loadErr) + '</span></div>';
      return;
    }
    var by = {};
    var mk = function () { return { waiting: 0, notStarted: 0, working: 0, submitted: 0, overdue: 0, oldest: null, newAll: 0, newDone: 0, iss: 0, issOpen: 0, rev: 0, revOpen: 0 }; };
    /* 20 Nov (owner): the three separate numbers. New listings received in the window and how many
       of those are listed; listings the lister sent back for issues (their Need-info raises a
       hunt_revision against the hunter, with the lister as the sender); revisions sent to them. */
    AA.load.forEach(function (t) {
      var k0 = aaStr(t.assigned_to).toLowerCase(); if (!k0) { return; }
      var b0 = by[k0] || (by[k0] = mk());
      b0.newAll++; if (!t.open) { b0.newDone++; }
    });
    (AA.loadIss || []).forEach(function (t) {
      var k1 = aaStr(t.assigned_by).toLowerCase(); if (!k1) { return; }
      var b1 = by[k1] || (by[k1] = mk());
      b1.iss++; if (t.open) { b1.issOpen++; }
    });
    (AA.loadRev || []).forEach(function (t) {
      var k2 = aaStr(t.assigned_to).toLowerCase(); if (!k2) { return; }
      var b2 = by[k2] || (by[k2] = mk());
      b2.rev++; if (t.open) { b2.revOpen++; }
    });
    AA.load.forEach(function (t) {
      if (!t.open) { return; }
      var k = aaStr(t.assigned_to).toLowerCase();
      if (!k) { return; }
      var b = by[k] || (by[k] = mk());
      /* a submitted task is waiting on US to approve it, not on the lister's draft link */
      if (t.status === AA_SUBMITTED) { b.submitted++; return; }
      b.waiting++;
      if (t.status === 'Working' || t.status === 'Updated') { b.working++; } else { b.notStarted++; }
      if (t.overdue) { b.overdue++; }
      var ms = Date.parse(aaStr(t.assigned_at));
      if (isFinite(ms)) {
        var days = Math.floor((Date.now() - ms) / 86400000);
        if (b.oldest === null || days > b.oldest) { b.oldest = days; }
      }
    });
    /* exactly the people the Send form can choose — the boxes and the dropdown must agree */
    var rows = AA.listers.map(function (l) {
      var b = by[aaStr(l.email).toLowerCase()] || mk();
      return { name: aaStr(l.name).split(' \u2014 ')[0], role: aaStr(l.role), b: b };
    }).sort(function (x, y) { return x.b.waiting - y.b.waiting; });
    if (!rows.length) { box.innerHTML = ''; return; }
    var total = rows.reduce(function (n, r) { return n + r.b.waiting; }, 0);
    var days = AA.loadDays || 60;
    box.innerHTML =
      '<div class="aa-load-h"><b>Waiting with the listers right now</b>' +
        '<span>' + total + ' listing' + (total === 1 ? '' : 's') + ' on their desks \u00b7 most room first. ' +
        'A listing leaves a lister the moment its draft link is added, so what they are holding IS what has no draft link yet. ' +
        'Under each name: new listings received in the last ' + days + ' days, listings they sent back for issues (Need info), and revisions sent to them.</span></div>' +
      '<div class="aa-lgrid">' + rows.map(function (r) {
        var b = r.b;
        var cls = b.waiting === 0 ? ' free' : (b.waiting >= 20 ? ' heavy' : (b.waiting >= 8 ? ' busy' : ''));
        var bits = [];
        if (b.notStarted) { bits.push(b.notStarted + ' not opened'); }
        if (b.working) { bits.push(b.working + ' started'); }
        if (b.oldest !== null && b.waiting) { bits.push('oldest ' + b.oldest + 'd'); }
        if (b.submitted) { bits.push(b.submitted + ' with us to approve'); }
        return '<div class="aa-l' + cls + '"><div class="n" title="' + esc(r.name) + '">' + esc(r.name) + '</div>' +
          '<div class="r">' + esc(r.role) + '</div>' +
          '<b>' + b.waiting + '</b>' +
          '<div class="w">' + (b.waiting === 0 ? 'nothing waiting \u2014 free' : 'waiting for a draft link') + '</div>' +
          '<div class="aa-l3">' +
            '<span class="new"><b>' + b.newAll + '</b><em>New listings</em><i>' + b.newDone + ' listed \u00b7 ' + (b.newAll - b.newDone) + ' open</i></span>' +
            '<span class="iss"><b>' + b.iss + '</b><em>Sent back \u00b7 issues</em><i>' + (b.iss ? b.issOpen + ' still with the hunter' : 'none') + '</i></span>' +
            '<span class="rev"><b>' + b.rev + '</b><em>Revisions sent</em><i>' + (b.rev ? b.revOpen + ' open' : 'none') + '</i></span>' +
          '</div>' +
          (b.overdue ? '<div class="d"><span class="late">' + b.overdue + ' past the deadline</span>' + (bits.length ? ' \u00b7 ' + esc(bits.join(' \u00b7 ')) : '') + '</div>'
                     : (bits.length ? '<div class="d">' + esc(bits.join(' \u00b7 ')) + '</div>' : '')) +
        '</div>';
      }).join('') + '</div>';
  }

  /* 20 Nov (owner: "processing speed ridiculously slow"): a send used to re-read the whole archive
     (pending list, the heavy Sent list and the workload) and redraw every card, which also wiped the
     account/lister picks already made on the other cards. The card is gone and the server holds the
     task, so the counts move here, the Sent list gets its new row, and only the workload boxes are
     re-read. Refresh still re-reads everything. */
  function aaNowPkt() {
    var pk = new Date(Date.now() + 5 * 3600000);
    var p = function (n) { return ('0' + n).slice(-2); };
    return pk.getUTCFullYear() + '-' + p(pk.getUTCMonth() + 1) + '-' + p(pk.getUTCDate()) + 'T' + p(pk.getUTCHours()) + ':' + p(pk.getUTCMinutes()) + ':' + p(pk.getUTCSeconds()) + '+05:00';
  }
  function aaAfterSent(id, r, account, lister) {
    var d = AA.data, title = '';
    if (d) {
      (d.pending_send || []).forEach(function (h) { if (aaStr(h.hunt_id) === id) { title = aaStr(h['Title']); } });
      d.pending_send = (d.pending_send || []).filter(function (h) { return aaStr(h.hunt_id) !== id; });
      d.counts = d.counts || {}; d.counts.pending_send = d.pending_send.length;
      if (STATE.counts) { STATE.counts.approvedArchive = d.counts.pending_send; }
      if (typeof refreshBadges === 'function') { try { refreshBadges(); } catch (e) {} }
    }
    if (AA.sentData) {
      var sd = AA.sentData; sd.sent = sd.sent || []; sd.counts = sd.counts || {};
      sd.sent.unshift({ hunt_id: id, title: title, account: account, lister: (r && r.assigned_to) || lister, status: 'Pending', task_id: r && r.task_id, created_at: aaNowPkt() });
      sd.counts.sent = (Number(sd.counts.sent) || 0) + 1;
      sd.counts.with_listers = (Number(sd.counts.with_listers) || 0) + 1;
    }
    aaPaintTop(); aaCacheWrite();
    if (AA.tab === 'sent' || !d || !d.pending_send.length) { AA.lastIds = ''; aaPaint(); }   /* the Sent table, or the empty state */
    setTimeout(aaLoadLoad, 1500);
  }
  /* 26 Nov (owner: "why does this page show products already sent?"): the PENDING_SEND store on the
     sheet keeps a row when its delete after a Send fails quietly (a lock that timed out), so a card
     came back although a lister already held the listing. The board now checks every pending card
     against the engine's task mirror (the same read that draws the lister boxes) and the Sent list:
     a hunt that already has a listing task, open or done, is not pending whatever the store says. */
  function aaHeld() {
    var held = {};
    (AA.load || []).forEach(function (t) { if (t && t.hunt_id) { held[String(t.hunt_id)] = t; } });
    ((AA.sentData && AA.sentData.sent) || []).forEach(function (s) { if (s && s.hunt_id) { held[String(s.hunt_id)] = held[String(s.hunt_id)] || s; } });
    (AA.queue || []).forEach(function (q) { if (q && q.id) { held[String(q.id)] = held[String(q.id)] || q; } });   /* pressed Send: the queue owns it */
    return held;
  }
  function aaPending() {
    var d = AA.data, held = aaHeld();
    return ((d && d.pending_send) || []).filter(function (c) { return !held[String(c.hunt_id || '')]; });
  }
  function aaPaint() {
    aaPaintTop();
    var d = AA.data;
    var body = $('aaBody'); if (!body || !d) { return; }
    if (AA.tab === 'pending') {
      var items = aaPending();
      var hidden = ((d.pending_send || []).length - items.length);
      if (STATE.counts) { STATE.counts.approvedArchive = items.length; if (typeof refreshBadges === 'function') { try { refreshBadges(); } catch (e) {} } }
      if (!items.length) { body.innerHTML = '<div class="aa-empty">Nothing waiting to be sent.<span>Approved items land here; choose a lister and send each one.' + (hidden ? ' ' + hidden + ' item' + (hidden === 1 ? '' : 's') + ' the store still lists ' + (hidden === 1 ? 'is' : 'are') + ' already with a lister and ' + (hidden === 1 ? 'is' : 'are') + ' not shown.' : '') + '</span></div>'; return; }
      var ids = items.map(function (h) { return aaStr(h.hunt_id); }).join('|') + '#' + hidden + '#' + (AA.fromCache ? 'c' : 'f') + '#' + AA.listers.length + '#' + AA.accounts.length;
      if (ids === AA.lastIds && body.querySelector('.aa-grid')) { return; }   /* nothing moved: leave the forms exactly as the owner has them */
      AA.lastIds = ids;
      body.innerHTML = (AA.fromCache ? '<div class="aa-stale">Showing the last read while the fresh one arrives…</div>' : '') +
        (hidden ? '<div class="aa-load-h" style="margin-bottom:8px"><span>' + hidden + ' item' + (hidden === 1 ? '' : 's') + ' the store still lists ' + (hidden === 1 ? 'is' : 'are') + ' already with a lister and ' + (hidden === 1 ? 'is' : 'are') + ' not shown.</span></div>' : '') +
        '<div class="aa-grid">' + items.map(function (h, i) { return aaCard(h, !!d.can_send, i); }).join('') + '</div>';
      aaWireSend(body);
    } else {
      if (!AA.sentData) { body.innerHTML = '<div class="spinner"></div>'; aaLoadSent(); return; }
      var sent = AA.sentData.sent || [];
      if (!sent.length) { body.innerHTML = '<div class="aa-empty">Nothing sent yet.</div>'; return; }
      body.innerHTML = '<div class="scroll"><table class="aa-tbl"><thead><tr>' +
        '<th>Product</th><th>Account</th><th>Lister</th><th>Status</th><th>Sent</th></tr></thead><tbody>' +
        sent.map(function (x) {
          return '<tr><td style="max-width:280px"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(aaStr(x.title) || aaStr(x.hunt_id)) + '</div>' +
            '<span class="mono" style="font-size:10.5px;color:var(--text-3)">' + esc(aaStr(x.hunt_id)) + '</span></td>' +
            '<td>' + esc(aaStr(x.account) || '—') + '</td>' +
            '<td>' + esc(aaStr(x.lister).split('@')[0] || '—') + '</td>' +
            '<td>' + aaStatusPill(x.status) + '</td>' +
            '<td style="white-space:nowrap;font-size:11.5px;color:var(--text-3)">' + esc((typeof fmtPkt === 'function' ? fmtPkt(x.created_at, true) : '') || '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
  }
  /* the tiles, the workload boxes and the two tabs — everything above the cards */
  function aaPaintTop() {
    var d = AA.data;
    var tiles = $('aaTiles'); if (tiles && d) {
      var sc = AA.sentData && AA.sentData.counts;
      var withL = sc ? sc.with_listers : null, listed = sc ? sc.listed : null;
      tiles.innerHTML =
        '<div class="aa-tile"><span class="k">Approved · pending send</span><b class="goldtext">' + aaPending().length + '</b>' +
          (((d.pending_send || []).length - aaPending().length) > 0 ? '<span class="k" style="display:block;margin-top:4px">' + ((d.pending_send || []).length - aaPending().length) + ' more already with a lister (not shown)</span>' : '') + '</div>' +
        '<div class="aa-tile"><span class="k">With listers · in progress</span><b style="color:var(--warn)">' + (withL == null ? '…' : withL) + '</b></div>' +
        '<div class="aa-tile"><span class="k">Listed</span><b style="color:var(--ok)">' + (listed == null ? '…' : listed) + '</b></div>';
    }
    aaPaintLoad();   // AA.listers arrives with the archive, so the boxes are drawn with it
    var tabs = $('aaTabs'); if (tabs && d) {
      tabs.innerHTML =
        '<button class="aa-tab' + (AA.tab === 'pending' ? ' on' : '') + '" data-aa-tab="pending">Pending send <span style="opacity:.7">' + aaPending().length + '</span></button>' +
        '<button class="aa-tab' + (AA.tab === 'sent' ? ' on' : '') + '" data-aa-tab="sent">Sent to listers <span style="opacity:.7">' + ((AA.sentData && AA.sentData.counts) ? AA.sentData.counts.sent : '…') + '</span></button>';
      Array.prototype.forEach.call(tabs.querySelectorAll('[data-aa-tab]'), function (b) {
        b.onclick = function () { AA.tab = this.getAttribute('data-aa-tab'); if (AA.tab === 'sent' && !AA.sentData) { aaLoadSent(); } aaPaint(); };
      });
    }
  }

  function aaWireSend(box) {
    /* a change in any box is the owner's pick — kept as final (the save rides 700 ms behind the last change) */
    box.onchange = function (ev) {
      var t = ev.target; if (!t || !t.getAttribute) { return; }
      var id = t.getAttribute('data-aa-acc') || t.getAttribute('data-aa-camp') || t.getAttribute('data-aa-lister') || t.getAttribute('data-aa-due');
      if (!id) { return; }
      var pk = AA.picks[id] || (AA.picks[id] = aaPickFrom(null));
      if (t.hasAttribute('data-aa-acc')) { pk.account = aaStr(t.value); }
      else if (t.hasAttribute('data-aa-camp')) { pk.advertising_type = aaStr(t.value); }
      else if (t.hasAttribute('data-aa-lister')) { pk.lister_email = aaStr(t.value); }
      else { pk.deadline_pkt = aaStr(t.value); }
      aaSavePick(id);
    };
    box.onclick = function (ev) {
      var u = ev.target.closest('[data-aa-unpick]');
      if (u) { ev.preventDefault(); aaForgetPick(u.getAttribute('data-aa-unpick')); return; }
      var b = ev.target.closest('[data-aa-send]'); if (!b) { return; }
      var id = b.getAttribute('data-aa-send');
      var acc = box.querySelector('[data-aa-acc="' + id.replace(/"/g, '') + '"]');
      var camp = box.querySelector('[data-aa-camp="' + id.replace(/"/g, '') + '"]');
      var lst = box.querySelector('[data-aa-lister="' + id.replace(/"/g, '') + '"]');
      var due = box.querySelector('[data-aa-due="' + id.replace(/"/g, '') + '"]');
      var account = acc ? aaStr(acc.value) : '', campV = camp ? aaStr(camp.value) : '', lister = lst ? aaStr(lst.value) : '';
      if (!account) { toast('Choose the account this item lists on.'); if (acc) { acc.focus(); } return; }
      if (!campV) { toast('Choose the campaign type.'); if (camp) { camp.focus(); } return; }
      if (!lister) { toast('Choose the lister to send it to.'); if (lst) { lst.focus(); } return; }
      /* 7 Dec (owner): "the moment I press Send, take it off my page" — the card leaves now; the sheet is told in the
         background (it takes seconds); only a refusal brings the card back, with the reason */
      var card = box.querySelector('[data-aa-card="' + id.replace(/"/g, '') + '"]');
      var h = ((AA.data && AA.data.pending_send) || []).filter(function (c) { return aaStr(c.hunt_id) === id; })[0] || null;
      if (card) { card.classList.add('leaving'); setTimeout(function () { if (card.parentNode) { card.parentNode.removeChild(card); } var g = box.querySelector('.aa-grid'); if (g && !g.children.length) { AA.lastIds = ''; aaPaint(); } }, 260); }
      if (AA.data && AA.data.pending_send) { AA.data.pending_send = AA.data.pending_send.filter(function (c) { return aaStr(c.hunt_id) !== id; }); AA.data.counts = AA.data.counts || {}; AA.data.counts.pending_send = AA.data.pending_send.length; }
      clearTimeout(AA.saveT[id]);
      aaPaintTop(); aaCacheWrite();
      toast('Sending ' + id + ' to ' + (aaStr(lister).split('@')[0] || 'the lister') + '…');
      /* 11 Dec (owner): the Send is queued and retried until the sheet takes it — see aaQueueRun */
      aaQueueAdd(id, { hunt_id: id, account: account, advertising_type: campV, lister_email: lister, deadline_pkt: due ? aaStr(due.value) : '' }, h, account, lister);
    };
  }

  /* 12 Dec 2026 (owner: "I sent 20-30 listings and nothing shows here"): the Sent list and the
     With-listers / Listed tiles were a 10-second sheet read (every TASKS row joined to every hunt),
     so after a round of sends the page sat on "…" and an empty board. The engine's task mirror
     already carries every listing_new task with its hunt id, lister, status and the moment it was
     assigned (the same read that draws the lister boxes) — the Sent list is built from it here, at
     once, and a just-sent card is on it the moment the mirror has the task (seconds). Finished
     tasks older than the mirror's window (60 days) are not listed. */
  function aaSentFromLoad() {
    var tasks = AA.load || [];
    var sent = tasks.filter(function (t) { return t && t.hunt_id; }).map(function (t) {
      return { hunt_id: t.hunt_id, title: t.title, account: t.account, lister: t.lister || t.assigned_to, status: t.status, task_id: t.task_id, created_at: t.assigned_at };
    });
    sent.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
    AA.sentData = { sent: sent.slice(0, 300),
      counts: { sent: sent.length, with_listers: tasks.filter(function (t) { return t && t.open; }).length, listed: tasks.filter(function (t) { return t && !t.open; }).length },
      days: AA.loadDays || 60 };
  }
  function aaLoadSent() {
    if (AA.load) { aaSentFromLoad(); aaPaintTop(); aaPaint(); return; }
    aaLoadLoad();   // the mirror read fills the Sent list when it lands
  }

  /* the server's picks become the page's picks — except a card whose pick is still being saved from here */
  function aaAdoptPicks() {
    ((AA.data && AA.data.pending_send) || []).forEach(function (h) {
      var id = aaStr(h.hunt_id); if (!id || AA.dirty[id]) { return; }
      if (h.pick && aaHasPick(h.pick)) { AA.picks[id] = aaPickFrom(h.pick); } else if (!AA.dirty[id]) { delete AA.picks[id]; }
    });
  }
  function aaLoad() {
    AA.sentData = null;
    var seq = ++AA.seq;
    var body = $('aaBody');
    if (!AA.data) {
      var c = aaCacheRead();
      if (c) {
        AA.data = c.data; AA.accounts = c.accounts || []; AA.listers = c.listers || []; AA.fromCache = true;
        aaComputeAutoListers(); aaComputeAutoAccounts(); aaAdoptPicks(); AA.lastIds = '';
        aaPaint();
      } else if (body) { body.innerHTML = '<div class="spinner"></div>'; }
    }
    aaLoadLoad();   // who is holding how much — the engine, asked at once (it does not wait for the sheet)
    Promise.all([
      api('approvedArchive', {}),
      api('accountList', {}).catch(function () { return { accounts: [] }; }),
      api('assignableStaff', { roles: AA_LISTER_ROLES }).catch(function () { return { staff: [] }; })
    ]).then(function (res) {
      if (seq !== AA.seq) { return; }
      AA.data = res[0] || {};
      AA.accounts = ((res[1] && res[1].accounts) || []).map(function (a) { return aaStr(a.account); }).filter(Boolean);
      AA.listers = ((res[2] && res[2].staff) || []).map(function (s) { return { email: aaStr(s.email), role: aaStr(s.role), name: aaStr(s.name) + ' — ' + aaStr(s.role) }; });
      AA.fromCache = false;
      aaComputeAutoListers();
      aaComputeAutoAccounts();
      aaAdoptPicks();
      aaCacheWrite();
      if (STATE.counts) { STATE.counts.approvedArchive = (AA.data.counts && AA.data.counts.pending_send) || 0; }
      if (typeof refreshBadges === 'function') { try { refreshBadges(); } catch (e) {} }
      AA.lastIds = ''; aaPaint();
      aaLoadSent();   // the heavy list, in the background, so the tiles fill and the Sent tab is ready
    }).catch(function (e) {
      if (seq !== AA.seq) { return; }
      if (AA.data && AA.fromCache) { toast('The fresh archive did not arrive — showing the last read. ' + String((e && e.message) || '')); return; }
      var b = $('aaBody'); if (b) { b.innerHTML = '<div class="aa-empty">Could not load the archive.<span>' + esc((e && e.message) || 'no answer') + '</span></div>'; }
    });
  }

  VIEWS.approvedArchive = {
    label: 'Send to listers',
    icon: '<path d="M4 4h16v6H4z"/><path d="M4 14h10v6H4z"/><path d="m16 17 2 2 4-4"/>',
    roles: AA_ROLES,
    order: 16.05,
    badge: function () { return (STATE.counts && STATE.counts.approvedArchive) || 0; },
    render: function () {
      return '<div class="hgroup enter d1"><h1>Approved — <span class="goldtext">send to listers</span></h1>' +
          '<span class="sub">every approved product, waiting for you to pick a lister and send it · the listing task is created the moment you send · your own picks are kept as final, and the night’s top-up sends them exactly so, 11 per lister at most</span>' +
          '<button class="minibtn" id="aaRefresh" style="margin-left:auto">Refresh</button></div>' +
        '<div class="aa-tiles enter d1" id="aaTiles"></div>' +
        '<div class="aa-load enter d2" id="aaLoad"></div>' +
        '<div class="aa-tabs enter d2" id="aaTabs"></div>' +
        '<div class="enter d2" id="aaQueue" style="display:none"></div>' +
        '<div class="card enter d2"><div class="bd" id="aaBody"><div class="spinner"></div></div></div>';
    },
    init: function () {
      var r = $('aaRefresh'); if (r) { r.onclick = aaLoad; }
      AA.queue = aaQRead(); AA.qBusy = {};
      aaLoad();
      if (AA.queue.length) { aaQueueRun(); }   /* Sends pressed before a reload or on another day: still owed to the listers */
    }
  };
})();

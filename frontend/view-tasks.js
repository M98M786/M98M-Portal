/* view-tasks.js — §7 TASKS + §8.0b UNIVERSAL APPROVAL GATE.
 * Views: tasks (My tasks) · approvals (Pending approvals).
 * Backend: myTasks · createTask · startTask · submitTask · pendingApprovals · approveTask · returnTask. */
(function () {

  /* Status strings, task types and creator rights are backend vocabulary — they must match
     Tasks.gs character for character (the em dash in TK_SUBMITTED included). */
  var TK_PENDING = 'Pending';
  var TK_WORKING = 'Working';
  var TK_UPDATED = 'Updated';
  var TK_SUBMITTED = 'Submitted — awaiting approval';
  var TK_COMPLETED = 'Completed';
  /* 14 Oct (owner): supplier_add and sourcing_link retired — the Central Main Sheet is kept by
     hand now, and the Sourcing screen's Missing tab is the live list instead of a task. */
  var TK_TYPES = ['general', 'listing_new', 'listing_revision', 'cpc_research', 'campaign_set', 'potential_cpc_review', 'query'];
  var TK_ITEM_TYPES = ['listing_new', 'listing_revision', 'cpc_research', 'campaign_set', 'potential_cpc_review'];
  /* A loss review is the one type the server closes on an EXACT string: Tasks.gs rejects any
     submission note that is not one of these three, verbatim. My tasks only ever offered the
     free-text box every other type uses, so every loss review submitted since the type shipped
     was refused and 80 of them sat open while the advertising alert re-rang every 5 minutes.
     The three live here so the desk can only ever send a note the server accepts. */
  var TK_LOSS_RESOLUTIONS = ['Changed advertising', 'Changed price', 'Decision by management \u2014 keep same'];
  var TK_CREATE_ROLES = ['Management', 'Ops Head', 'Team Lead', 'Advertising Manager'];       // §4.3 + §4.4
  var TK_APPROVE_ROLES = ['Management', 'Ops Head', 'Team Lead', 'Advertising Manager', 'Listing Manager'];
  var TK_OPEN = [TK_PENDING, TK_WORKING, TK_UPDATED];

  /* scope: 'mine' (own open tasks) · 'everyone' (management — every open task, with manage controls)
     · 'archive' (completed — own, or everyone for management). Owner 5 Sept. */
  /* 17 Nov (owner, on All tasks — manage): "i need department to department options, and perfect,
     fast working page." Two causes of the slowness, one of them ours: the list drew EVERY open task
     as a full row — 437 heavy rows the day this was built — and offered no way to look at one
     department's work. The rows now paint capped (the rest behind one click) and a chip bar cuts
     the board department by department, using the same type→department map the backend's R8 pages
     use (R8_DEPT_OF_TYPE — the two cannot share a constant, so change both or neither). */
  var TK_DEPT_OF_TYPE = {
    listing_new: 'Listing', listing_revision: 'Listing', end_listing: 'Listing',
    campaign_set: 'Advertising', cpc_research: 'Advertising', potential_cpc_review: 'Advertising',
    loss_review: 'Advertising',
    supplier_add: 'Orders',
    sourcing_link: 'Hunting', hunt_revision: 'Hunting',
    query: 'CS',
    general: 'General'
  };
  var TK_DEPTS = ['Listing', 'Hunting', 'Advertising', 'Orders', 'CS', 'General'];
  var TK_PAGE = 150;   // rows the first paint carries; one click shows the rest
  var TK_GRACE_MS = 24 * 3600000;   // the quiet day (owner, 18 Nov) — same constant in the engine and Tasks.gs
  function tkDeptOf(t) { return TK_DEPT_OF_TYPE[tkStr(t.type) || 'general'] || 'General'; }
  var TKV = { scope: 'mine', sel: {}, dept: 'all', kind: 'all', who: 'all', showAll: false, lastData: null };
  /* ══ THE DRAFT HAND-OFF (owner, 7 Dec: "listers get an error adding the draft link, or the task
     comes back after they submit") ══════════════════════════════════════════════════════════════
     Three faults, one chain. The hand-off is an Apps Script write to the TASKS tab, but My tasks is
     drawn from the ENGINE'S COPY of that tab, refreshed on a timer — and actionListerDraft_ is one
     of the few writers that never pushes its row across. So a hand-off that had LANDED left the card
     sitting there; the slow-write check then re-read that same lagging copy, decided it had not gone
     through, and told the lister to press again; pressing again asks Apps Script to hand off a task
     that is no longer theirs, which answers "not your task" — the error being reported.
     Now the card leaves the list the moment they press and stays gone until the engine's copy agrees
     (or 45 minutes). A real refusal brings it straight back with the reason. A slow write is settled
     against THE SHEET ITSELF — apiViaSheet('myTasks') runs actionMyTasks_, which reads the tab and
     returns only what is still assigned to them, so an absent task is proof the hand-off landed. */
  var TK_SENT_KEY = 'm98m:tkDraftSent', TK_SENT_TTL = 45 * 60000;
  var TK_SENT = (function () {
    try {
      var o = JSON.parse(localStorage.getItem(TK_SENT_KEY) || '{}') || {}, now = Date.now(), out = {};
      Object.keys(o).forEach(function (k) { if (o[k] && now - Number(o[k].at || 0) < TK_SENT_TTL) { out[k] = o[k]; } });
      return out;
    } catch (e) { return {}; }
  })();
  function tkSentSave() { try { localStorage.setItem(TK_SENT_KEY, JSON.stringify(TK_SENT)); } catch (e) {} }
  function tkSentSet(id) { TK_SENT[id] = { at: Date.now() }; tkSentSave(); }
  function tkSentClear(id) { if (TK_SENT[id]) { delete TK_SENT[id]; tkSentSave(); } }
  function tkRepaint() { var b = $('tkBody'); if (b && TKV.lastData) { try { tkPaintTasks(b, TKV.lastData); } catch (e) {} } }
  /* 8 Dec (owner): "jo listers ne wapas item reject karni hoti hai within 1 second ho jaye, aur jo
     send back karni hoti hai wo bhi within 1 second." Both levers wrote their flag and left the card
     sitting on the lister's board — one of the stuck cards had been flagged on 23 Nov. Two faults in
     one: the board never dropped a flagged listing at all (only the go-live 'draft' flag left, just
     below), and the flag itself rides the engine's copy of TASKS, which is minutes behind the sheet,
     so even a board that dropped them would have waited out the mirror. The card now leaves the
     moment it is pressed and stays off while the sheet catches up — the same memory a handed-off
     draft uses — and the listing is never lost: it waits in its own block, where Clear this flag
     brings it straight back. */
  var TK_WAIT_KEY = 'm98m:tkWaiting', TK_WAIT_TTL = 45 * 60000;
  var TK_WAIT = (function () {
    try {
      var o = JSON.parse(localStorage.getItem(TK_WAIT_KEY) || '{}') || {}, now = Date.now(), out = {};
      Object.keys(o).forEach(function (k) { if (o[k] && now - Number(o[k].at || 0) < TK_WAIT_TTL) { out[k] = o[k]; } });
      return out;
    } catch (e) { return {}; }
  })();
  function tkWaitSave() { try { localStorage.setItem(TK_WAIT_KEY, JSON.stringify(TK_WAIT)); } catch (e) {} }
  function tkWaitSet(id, kind) { TK_WAIT[id] = { at: Date.now(), kind: kind }; tkWaitSave(); }
  function tkWaitClear(id) { if (TK_WAIT[id]) { delete TK_WAIT[id]; tkWaitSave(); } }
  /* A slow Apps Script is not a failed write — the same words tkSendDraft settles on. */
  var TK_SLOW_RE = /overloaded|timeout|did not answer|taking long|aborted|busy|request failed|unexpected token|failed to fetch|networkerror/i;
  /* Who the listing is with now, '' while it is still the lister's own work. The browser's memory
     answers first (the press just happened), the row's own flag after the mirror catches up. */
  function tkWaitKind(t) {
    if (tkStr(t.type) !== 'listing_new') { return ''; }
    var w = TK_WAIT[tkStr(t.task_id)];
    if (w) { return w.kind || ''; }          // remembered empty = cleared by hand, back on the board
    var f = tkFlag(t);
    if (!f) { return ''; }
    if (f.flag === 'needinfo') { return 'hunter'; }
    if (f.flag === 'rejreq') { return 'mgmt'; }
    return '';
  }
  /* 18 Nov (owner): "individualize it too — which individual holds how many tasks." A second chip
     row cuts the board person by person. Its counts are taken WITHIN the pressed department, so
     Advertising → people reads as "who holds the advertising work"; with All departments it is the
     whole board per person. Names come from the engine's staff list (fetched once, cached here) —
     the rows themselves carry only the mailbox. */
  /* 18 Nov (owner, second note): within a department, every KIND of task is its own block — new
     listings apart from revisions, and the revisions that ARRIVE IN BULK (raised by the system:
     the nightly auto-qualifier, the zero-sales sweep, the ladder — assigned_by starts 'system')
     apart from the ones a person raised; and every other type likewise. The drill reads
     department → kind → person: kind counts live within the pressed department, people within
     the pressed kind. */
  /* 1 Jan 2027 (owner, on All tasks — manage): "jo rejection hui hai ya jinke link broken hain ya
     wapas aa gaye hain, unhe bhi tum New listing mein show kiye ja rahe ho — aise show kar rahe ho
     ki Ahad ke paas aur Bilal ke paas listing padi hui hai. Inhe side par karo, aur New listings ko
     sirf New listings hi rakha karo." The box said 72 when only 24 were new and unblocked: 29 were
     rejection requests sitting with Management, 10 were with a hunter and 9 had been sent back over
     a link or data problem — all of them charged to the lister as if they were his work to do.
     Each blocked state is now its own box, so New listings means new listings and the person counts
     beneath it recount to match. Nothing is hidden: every task still has a box of its own. */
  var TK_BLOCKED_KINDS = ['listing_new:rejreq', 'listing_new:returned', 'listing_new:hunter', 'listing_new:needtime'];
  function tkIsBlockedKind(k) { return TK_BLOCKED_KINDS.indexOf(k) >= 0; }
  var TK_KIND_LABEL = {
    listing_new: 'New listings', listing_revision: 'Revisions', 'listing_revision:bulk': 'Bulk revisions · system',
    'listing_new:rejreq': 'Rejection requested · with Management',
    'listing_new:returned': 'Sent back · link or data issue',
    'listing_new:hunter': 'Waiting on the hunter',
    'listing_new:needtime': 'More time asked',
    end_listing: 'End listing', loss_review: 'Loss items', campaign_set: 'Campaign set',
    cpc_research: 'CPC research', potential_cpc_review: 'Potential CPC',
    hunt_revision: 'Hunt revisions', sourcing_link: 'Sourcing', supplier_add: 'Supplier',
    query: 'Queries', general: 'General'
  };
  function tkKindOf(t) {
    var ty = tkStr(t.type) || 'general';
    if (ty === 'listing_revision' && tkStr(t.assigned_by).indexOf('system') === 0) { return 'listing_revision:bulk'; }
    if (ty === 'listing_new') {
      /* the lister's own flag is the newer word, so it wins over an older send-back note */
      var f = tkFlag(t), fl = f ? tkStr(f.flag) : '';
      if (fl === 'rejreq') { return 'listing_new:rejreq'; }
      if (fl === 'needinfo') { return 'listing_new:hunter'; }
      if (fl === 'needtime') { return 'listing_new:needtime'; }
      if (tkReturned(t.comments)) { return 'listing_new:returned'; }
    }
    return ty;
  }
  function tkKindLabel(k) { return TK_KIND_LABEL[k] || k; }
  var TK_NAMES = null;   // email → name; null until the one fetch lands, never refetched
  function tkWhoLabel(email) {
    var e = tkStr(email).toLowerCase();
    if (!e) { return '(nobody)'; }
    return (TK_NAMES && TK_NAMES[e]) || e.split('@')[0];
  }
  function tkLoadNames() {
    if (TK_NAMES !== null) { return; }
    TK_NAMES = {};                                           // one fetch per page visit, win or lose
    api('assignableStaff', {}).then(function (d) {
      ((d && d.staff) || []).forEach(function (u) { TK_NAMES[tkStr(u.email).toLowerCase()] = tkStr(u.name) || tkStr(u.email); });
      if (TKV.scope === 'everyone' && TKV.lastData) { var b = $('tkBody'); if (b) { tkPaintTasks(b, TKV.lastData); } }
    }).catch(function () {});
  }
  function tkIsMgmt() { return !!(STATE.user && (['Management', 'Ops Head'].indexOf(STATE.user.role) >= 0 || STATE.user.super)); }
  /* who may send a listing back for correction: management, and the two roles that run listing */
  function tkCorrMayRaise() { return !!(STATE.user && (['Management', 'Ops Head', 'Listing Manager', 'Team Lead'].indexOf(STATE.user.role) >= 0 || STATE.user.super)); }
  function tkSelIds() { return Object.keys(TKV.sel).filter(function (k) { return TKV.sel[k]; }); }
  function tkUpdateBulkBar() {
    var bar = $('tkBulkBar'); if (!bar) { return; }
    var ids = tkSelIds();
    if (!ids.length) { bar.className = 'tk-bulk hidden'; bar.innerHTML = ''; return; }
    bar.className = 'tk-bulk';
    bar.innerHTML = '<b style="margin-right:auto">' + ids.length + ' selected</b>' +
      '<button class="minibtn" data-bulk="end">End</button>' +
      '<button class="minibtn" data-bulk="extend">Extend deadline…</button>' +
      '<button class="minibtn" data-bulk="reassign">Reassign…</button>' +
      '<button class="minibtn" data-bulk="delete" style="border-color:var(--bad);color:var(--bad)">Delete</button>' +
      '<button class="minibtn" data-bulk="clear">Clear</button>';
  }
  /* ---------- 19 Nov (owner): "it takes me to that black Chrome page and asks for an email —
     do both inside the portal: names of the department's people for Reassign, a calendar for the
     deadline." One small sheet component, three questions. ---------- */
  function tkSheet(title, sub, bodyHtml, onOpen) {
    tkSheetClose();
    var veil = document.createElement('div'); veil.className = 'tk-veil'; veil.id = 'tkVeil';
    veil.innerHTML = '<div class="tk-sheet" role="dialog" aria-modal="true"><h3>' + title + '</h3>' +
      (sub ? '<div class="tk-sub">' + sub + '</div>' : '') + bodyHtml + '</div>';
    veil.onclick = function (ev) { if (ev.target === veil) { tkSheetClose(); } };
    document.body.appendChild(veil);
    var esc1 = function (ev) { if (ev.key === 'Escape') { tkSheetClose(); } };
    document.addEventListener('keydown', esc1); veil._esc = esc1;
    if (onOpen) { onOpen(veil); }
    return veil;
  }
  function tkSheetClose() {
    var v = $('tkVeil'); if (!v) { return; }
    if (v._esc) { document.removeEventListener('keydown', v._esc); }
    v.remove();
  }
  /* which roles do a department's tasks go to — the same people the Send form offers */
  var TK_DEPT_ROLES = {
    Listing: ['Item Lister', 'Listing Manager', 'Team Lead'],
    Hunting: ['Product Hunter', 'Team Lead'],
    Advertising: ['Advertising Manager', 'Team Lead', 'Management', 'Ops Head'],
    Orders: ['Order Processor', 'Team Lead'],
    CS: ['CS', 'Team Lead'],
    General: null
  };
  var TK_STAFF = null;   // [{email,name,role}] from assignableStaff, fetched once for the pickers
  function tkLoadStaff(cb) {
    if (TK_STAFF) { cb(TK_STAFF); return; }
    api('assignableStaff', {}).then(function (d) {
      TK_STAFF = ((d && d.staff) || []).map(function (u) { return { email: tkStr(u.email).toLowerCase(), name: tkStr(u.name) || tkStr(u.email), role: tkStr(u.role) }; });
      cb(TK_STAFF);
    }).catch(function () { cb([]); });
  }
  function tkSelTasks() {
    var want = {}; tkSelIds().forEach(function (id) { want[id] = 1; });
    return (((TKV.lastData || {}).tasks) || []).filter(function (t) { return want[tkStr(t.task_id)]; });
  }
  /* the department(s) of the selected tasks → the roles offered first */
  function tkDeptsOfSelection() {
    var seen = {}; tkSelTasks().forEach(function (t) { seen[tkDeptOf(t)] = 1; });
    return Object.keys(seen);
  }
  function tkPickPerson(n, done) {
    var depts = tkDeptsOfSelection();
    var label = depts.length === 1 ? depts[0] : (depts.length ? depts.join(' + ') : 'this department');
    tkLoadStaff(function (staff) {
      var roles = depts.length === 1 ? TK_DEPT_ROLES[depts[0]] : null;   // mixed departments → everyone
      var all = false;
      var render = function (veil) {
        var q = tkStr((veil.querySelector('#tkPq') || {}).value).toLowerCase();
        var list = staff.filter(function (u) {
          if (!all && roles && roles.indexOf(u.role) < 0) { return false; }
          if (q && (u.name + ' ' + u.email + ' ' + u.role).toLowerCase().indexOf(q) < 0) { return false; }
          return true;
        });
        var box = veil.querySelector('#tkPeople');
        box.innerHTML = list.length ? list.map(function (u) {
          return '<button class="tk-person" data-pick="' + esc(u.email) + '"><b>' + esc(u.name) + '</b><span>' + esc(u.role) + '</span></button>';
        }).join('') : '<div class="tk-sub">Nobody in ' + esc(label) + ' matches — tick "Everyone".</div>';
        [].slice.call(box.querySelectorAll('[data-pick]')).forEach(function (b) {
          b.onclick = function () { var email = this.getAttribute('data-pick'); tkSheetClose(); done(email); };
        });
        var tog = veil.querySelector('#tkPall'); if (tog) { tog.classList.toggle('tk-dept-on', all); tog.textContent = all ? 'Everyone ✓' : 'Everyone'; }
      };
      tkSheet('Reassign ' + n + ' task' + (n === 1 ? '' : 's'),
        'to someone in <b>' + esc(label) + '</b> — pick a name',
        '<div class="tk-sheet-h"><input class="tk-in" id="tkPq" placeholder="type a name…" style="max-width:220px">' +
          (roles ? '<button class="minibtn" id="tkPall">Everyone</button>' : '') + '</div>' +
        '<div class="tk-people" id="tkPeople"></div>' +
        '<div class="tk-sheet-ft"><button class="minibtn" id="tkPx">Cancel</button></div>',
        function (veil) {
          render(veil);
          var q = veil.querySelector('#tkPq'); if (q) { q.oninput = function () { render(veil); }; q.focus(); }
          var tog = veil.querySelector('#tkPall'); if (tog) { tog.onclick = function () { all = !all; render(veil); }; }
          veil.querySelector('#tkPx').onclick = tkSheetClose;
        });
    });
  }
  /* PKT wall-clock helpers for the calendar: the portal speaks Pakistan time everywhere */
  function tkPktNow() { return new Date(Date.now() + 5 * 3600000); }
  function tkPktLocal(d) { return d.toISOString().slice(0, 16); }            // 'YYYY-MM-DDTHH:MM' for datetime-local
  function tkPickDeadline(n, done) {
    var base = tkPktNow(); base.setUTCHours(21, 0, 0, 0); base = new Date(base.getTime() + 86400000);   // tomorrow 21:00 PKT
    var quick = [['Tomorrow 21:00', 1], ['+2 days', 2], ['+3 days', 3], ['+7 days', 7]];
    tkSheet('New deadline for ' + n + ' task' + (n === 1 ? '' : 's'),
      'Pakistan time — pick from the calendar or a quick choice',
      '<div class="tk-quick">' + quick.map(function (qk) { return '<button class="minibtn" data-q="' + qk[1] + '">' + qk[0] + '</button>'; }).join('') + '</div>' +
      '<input class="tk-dt" id="tkDt" type="datetime-local" step="900">' +
      '<div class="tk-sheet-ft"><button class="minibtn" id="tkDx">Cancel</button><button class="btn-gold" id="tkDok">Set deadline</button></div>',
      function (veil) {
        var inp = veil.querySelector('#tkDt'); inp.value = tkPktLocal(base); inp.min = tkPktLocal(tkPktNow());
        [].slice.call(veil.querySelectorAll('[data-q]')).forEach(function (b) {
          b.onclick = function () { var d = tkPktNow(); d.setUTCHours(21, 0, 0, 0); d = new Date(d.getTime() + Number(this.getAttribute('data-q')) * 86400000); inp.value = tkPktLocal(d); };
        });
        veil.querySelector('#tkDx').onclick = tkSheetClose;
        veil.querySelector('#tkDok').onclick = function () {
          var v = tkStr(inp.value);
          if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) { toast('Pick a date and time first.'); return; }
          tkSheetClose(); done(v.slice(0, 16));
        };
        try { inp.focus(); } catch (e) {}
      });
  }
  function tkConfirmDelete(n, done) {
    tkSheet('Delete ' + n + ' task' + (n === 1 ? '' : 's') + '?', 'This removes them from the sheet for everyone. It cannot be undone.',
      '<div class="tk-sheet-ft"><button class="minibtn" id="tkCx">Keep them</button><button class="minibtn" id="tkCok" style="border-color:var(--bad);color:var(--bad)">Delete</button></div>',
      function (veil) { veil.querySelector('#tkCx').onclick = tkSheetClose; veil.querySelector('#tkCok').onclick = function () { tkSheetClose(); done(); }; });
  }

  /* Run one taskAdmin op across every selected task, in series, then reload once. */
  function tkBulkOp(op) {
    /* the three questions, asked inside the portal; the answer re-enters here with `extra` filled */
    var ids0 = tkSelIds();
    if (!ids0.length) { return; }
    if (op === 'delete') { tkConfirmDelete(ids0.length, function () { tkBulkRun('delete', {}); }); return; }
    if (op === 'extend') { tkPickDeadline(ids0.length, function (dt) { tkBulkRun('edit', { deadline_pkt: dt }); }); return; }
    if (op === 'reassign') { tkPickPerson(ids0.length, function (email) { tkBulkRun('edit', { assigned_to: email }); }); return; }
    tkBulkRun(op, {});
  }
  function tkBulkRun(op, extra) {
    var ids = tkSelIds();
    if (!ids.length) { return; }
    var bar = $('tkBulkBar'); if (bar) { bar.innerHTML = '<b>Working on ' + ids.length + '…</b> <span class="tk-sub">one request for all of them</span>'; }
    /* 12 Sept (owner: "keeps saying Working on 25… sleeps for a century… tasks still there").
       Was: one taskAdmin round trip PER task (25 locks, 25 full sheet reads), then a reload from a
       mirror that never got purged. Now: the selected rows vanish at once; ONE taskAdminBulk call
       applies everything in a single sheet pass; deletes are then purged from the engine mirror
       (which never deletes on its own — the "still there" half of the bug), other ops are pushed to
       the mirror by the server; then one reload. A timeout on delete is treated as landed. */
    var hidden = [];
    ids.forEach(function (id) {
      var box = document.querySelector('[data-tk-sel="' + String(id).replace(/"/g, '') + '"]');
      var card = box && box.closest ? box.closest('tr,.tk-card,[data-task]') : null;
      if (card) { card.style.display = 'none'; hidden.push(card); }
    });
    var payload = { op: op, task_ids: ids };
    for (var k in extra) { payload[k] = extra[k]; }
    var isDelete = op === 'delete';
    /* 19 Nov (owner: "I delete, one second, two… five minutes later it is still sitting there").
       The sheet is the slow part and the shell waited for it before doing anything to the mirror
       the list is drawn from. Now the mirror is made honest FIRST — deletes are purged from it
       and edits/ends are written onto the rows already in memory — so a refresh shows the truth
       at once; the sheet write runs behind, and a slow sheet is given time rather than reported
       as a failure. Only a real refusal puts the rows back. */
    var purge = function (list) {
      return isDelete && list.length ? engineCall('tasksMirrorPurge', { task_ids: list }, 20000).catch(function () {}) : Promise.resolve();
    };
    var local = function () {   // the optimistic truth, in memory, drawn right now
      var rows = ((TKV.lastData || {}).tasks) || [], want = {}; ids.forEach(function (id) { want[id] = 1; });
      if (isDelete) { TKV.lastData.tasks = rows.filter(function (t) { return !want[tkStr(t.task_id)]; }); }
      else { rows.forEach(function (t) {
        if (!want[tkStr(t.task_id)]) { return; }
        if (op === 'end' || op === 'withdraw') { t.status = TK_COMPLETED; }
        if (extra.deadline_pkt) { t.deadline_pkt = extra.deadline_pkt; t.overdue = false; }
        if (extra.assigned_to) { t.assigned_to = extra.assigned_to; }
      }); }
      TKV.sel = {};
      var box = $('tkBody'); if (box && TKV.lastData) { tkPaintTasks(box, TKV.lastData); }
    };
    if (TKV.lastData) { local(); }
    var started = purge(ids);                                   // the mirror forgets a deleted task immediately
    var label = isDelete ? 'deleted' : op === 'end' ? 'ended' : op === 'withdraw' ? 'withdrawn' : (extra.assigned_to ? 'reassigned to ' + tkWhoLabel(extra.assigned_to) : extra.deadline_pkt ? 'given the new deadline' : 'updated');
    toast(ids.length + ' ' + label + ' — saving to the sheet…');
    var settle = function (msg, delayMs) { toast(msg); setTimeout(function () { tkLoadTasks(); }, delayMs || 0); };
    api('taskAdminBulk', payload).then(function (r) {
      var done = (r && r.done) || [], missing = (r && r.missing) || [];
      return started.then(function () { return purge(missing); }).then(function () {
        settle(done.length + ' ' + label + (missing.length ? ' · ' + missing.length + ' were already gone from the sheet (cleared stale copies)' : '') + ' ✓', 400);
      });
    }).catch(function (e) {
      var msg = String((e && e.message) || '');
      var transient = /overloaded|timeout|did not answer|taking long|aborted|busy|request failed|unexpected token|failed to fetch|networkerror|slow/i.test(msg);
      if (transient) {
        /* the sheet is slow, not refusing: the write lands in its own time (12 Sept: it always
           did). The screen already shows the result; one quiet reload in a minute reconciles. */
        settle('Saved on screen — the sheet is slow today; it will catch up on its own.', 60000);
        return;
      }
      hidden.forEach(function (c) { c.style.display = ''; });
      if (bar) { tkUpdateBulkBar(); }
      toast('Failed: ' + (msg || 'try again'));
      tkLoadTasks();                                            // a refusal: put the truth back
    });
  }
  function tkScopeBar() {
    var opts = tkIsMgmt() ? [['mine', 'My tasks'], ['everyone', 'All tasks — manage'], ['archive', 'Archive']]
      : [['mine', 'My tasks'], ['archive', 'Archive']];
    return '<div class="tk-scope" style="display:flex;gap:6px;margin:0 0 12px;flex-wrap:wrap">' +
      opts.map(function (o) {
        var on = TKV.scope === o[0];
        return '<button class="minibtn" data-tk-scope="' + o[0] + '"' + (on ? ' style="background:var(--gold-a);color:#161616;border-color:var(--gold-a)"' : '') + '>' + o[1] + '</button>';
      }).join('') + '</div>';
  }

  VIEW_CSS.push(
    /* 19 Nov (owner): the bulk bar's questions are asked INSIDE the portal, never by the browser */
    '.tk-veil{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.55);display:flex;align-items:flex-start;justify-content:center;padding:9vh 16px 16px}' +
    '.tk-sheet{width:min(560px,100%);background:var(--panel);border:1px solid var(--gold-line-hi);border-radius:16px;box-shadow:0 24px 70px rgba(0,0,0,.55);padding:18px 18px 16px;max-height:82vh;overflow:auto}' +
    '.tk-sheet h3{margin:0 0 4px;font-size:16px}.tk-sheet .tk-sub{margin-bottom:12px}' +
    '.tk-people{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));margin:10px 0 12px}' +
    '.tk-person{text-align:left;padding:10px 12px;border:1px solid var(--gold-line);border-radius:11px;background:var(--panel-2);color:var(--text);font:inherit;cursor:pointer}' +
    '.tk-person:hover{border-color:var(--gold-a)}.tk-person b{display:block;font-weight:800}.tk-person span{font-size:10.5px;color:var(--text-3);font-weight:700;text-transform:uppercase;letter-spacing:.06em}' +
    '.tk-person.on{border-color:var(--gold-a);box-shadow:0 0 0 1px var(--gold-a) inset}' +
    '.tk-sheet-h{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0 2px}.tk-sheet-h .tk-sub{margin:0 auto 0 0}' +
    '.tk-quick{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 10px}' +
    '.tk-dt{width:100%;padding:11px 13px;border-radius:10px;border:1px solid var(--gold-line-hi);background:var(--panel-2);color:var(--text);font:inherit;font-weight:700;font-size:15px;color-scheme:dark}' +
    '.tk-sheet-ft{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}' +
    '.tk-depts{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}' +
    '.tk-depts .minibtn span{opacity:.65;font-weight:800;margin-left:3px}' +
    '.tk-dept-on{background:var(--gold-a)!important;color:#161616!important;border-color:var(--gold-a)!important}' +
    '.tk-dept-on span{opacity:.8}' +
    '.tk-kinds{margin-top:-6px}' +
    '.tk-kindgap{width:1px;align-self:stretch;margin:2px 7px;background:rgba(120,132,152,.38);border-radius:1px}' +
    '.minibtn.tk-kind-blocked{border-style:dashed;opacity:.82}' +
    '.minibtn.tk-kind-blocked.tk-dept-on{opacity:1;border-style:solid}' +
    '.tk-whos{margin-top:-6px}' +
    '.tk-bulk{position:sticky;top:8px;z-index:5;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 12px;padding:10px 14px;border:1px solid var(--gold-a);border-radius:12px;background:var(--panel-2);box-shadow:0 6px 18px rgba(0,0,0,.25)}' +
    '.tk-bulk.hidden{display:none}' +
    '.tk-sel-cell{width:34px;text-align:center!important;padding-right:0!important}' +
    '.tk-sel-cell input,.tk-selall{width:16px;height:16px;cursor:pointer}' +
    '.scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}' +
    '.minibtn{padding:6px 12px;border:1px solid rgba(120,132,152,.35);border-radius:8px;font-weight:800;font-size:12px;color:var(--text-2);transition:all .15s}' +
    '.minibtn:hover{border-color:var(--blue);color:var(--blue-2);box-shadow:var(--glow-blue)}' +
    '.minibtn[disabled]{opacity:.4;cursor:default;box-shadow:none}' +
    '.tk-tbl{width:100%;border-collapse:collapse;font-size:13px;min-width:640px}' +
    '.tk-tbl th{font-size:10.5px;text-transform:uppercase;letter-spacing:.09em;color:var(--text-3);text-align:left;padding:9px 14px;border-bottom:1px solid var(--gold-line);font-weight:800}' +
    '.tk-tbl td{padding:12px 14px;border-bottom:1px solid var(--gold-line);vertical-align:middle}' +
    '.tk-tbl tbody tr{transition:background .12s}' +
    '.tk-tbl tbody tr:hover{background:var(--blue-soft)}' +
    '.tk-tbl tr.tk-x:hover{background:none}' +
    '.tk-tbl tr.tk-x>td{padding-top:0;border-bottom:1px solid var(--gold-line)}' +
    '.due{font-weight:800}.due.today{color:var(--warn)}.due.late{color:var(--bad)}' +
    '.pill.pending{background:var(--warn-soft);color:var(--warn)}' +
    '.pill.working{background:var(--blue-soft);color:var(--blue-2)}' +
    '.pill.updated{background:var(--blue-soft);color:var(--blue-2);outline:1px solid rgba(61,155,240,.35)}' +
    '.pill.awaiting{background:linear-gradient(135deg,rgba(233,169,60,.18),rgba(233,169,60,.05));color:var(--gold-a);border:1px solid var(--gold-line-hi)}' +
    '.pill.done{background:var(--ok-soft);color:var(--ok)}' +
    '.tk-title{font-weight:800}' +
    '.tk-meta{font-size:11.5px;color:var(--text-3);font-weight:700;margin-top:3px;letter-spacing:.03em}' +
    '.tk-act{display:flex;gap:8px;flex-wrap:wrap;align-items:center}' +
    '.tk-sub{font-size:11.5px;color:var(--text-3);font-weight:700}' +
    '.tk-txt{white-space:pre-wrap;word-break:break-word;font-size:12.5px;line-height:1.55}' +
    '.tk-link{color:var(--blue-2);font-weight:700}' +
    '.tk-box{margin-top:10px;padding:11px 13px;border-radius:10px}' +
    '.tk-box .k{font-size:10.5px;text-transform:uppercase;letter-spacing:.09em;font-weight:800;color:var(--text-3);margin-bottom:5px}' +
    '.tk-ret{background:var(--bad-soft);border:1px solid rgba(240,96,90,.45)}' +
    '.tk-ret .k{color:var(--bad)}' +
    '.tk-det{background:rgba(120,132,152,.10);border:1px solid var(--gold-line)}' +
    '.tk-note{background:var(--blue-soft);border:1px solid rgba(61,155,240,.30)}' +
    '.tk-note .k{color:var(--blue-2)}' +
    /* R7-4 lister states (need-time / need-info / draft) on listing tasks */
    '.tk-flag{margin-top:10px;padding:11px 13px;border-radius:10px;border:1px solid var(--gold-line)}' +
    '.tk-flag .k{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;font-weight:800;margin-bottom:5px}' +
    '.tk-flag .tk-txt a{color:var(--blue-2);font-weight:700}' +
    '.tk-flag-time{background:var(--warn-soft);border-color:rgba(255,159,67,.4)}.tk-flag-time .k{color:var(--warn)}' +
    '.tk-flag-info{background:rgba(240,140,60,.12);border-color:rgba(240,140,60,.42)}.tk-flag-info .k{color:#E07B2F}' +
    '.tk-flag-draft{background:rgba(150,110,230,.13);border-color:rgba(150,110,230,.42)}.tk-flag-draft .k{color:#9B6AE6}' +
    '.tk-flag-ft{display:flex;align-items:center;gap:10px;margin-top:9px}.tk-flag-ft .tk-sub{margin-right:auto}' +
    '.tk-lever{margin-top:10px;padding:11px 13px;border-radius:10px;border:1px dashed var(--gold-line-hi);background:rgba(120,132,152,.06)}' +
    '.tk-lever-h{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;font-weight:800;color:var(--text-3);margin-bottom:8px}' +
    '.tk-lform{margin-top:10px;padding:11px 12px;border-radius:10px;border:1px solid var(--gold-line);background:var(--panel)}' +
    '.tk-revbtn{border-color:rgba(255,159,67,.55)!important;color:var(--warn)!important}' +
    '.tk-form{margin-top:10px}' +
    '.tk-grid{display:grid;gap:12px;grid-template-columns:repeat(2,minmax(0,1fr))}' +
    '.tk-ta,.tk-in{width:100%;padding:11px 13px;border-radius:10px;border:1px solid var(--gold-line-hi);background:var(--panel);color:var(--text);font:inherit;font-weight:600}' +
    '.tk-ta{resize:vertical;min-height:66px}' +
    '.tk-ta:focus,.tk-in:focus{outline:none;border-color:var(--blue);box-shadow:var(--glow-blue)}' +
    '.tk-btns{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:12px}' +
    '.tk-empty{color:var(--text-2);font-weight:700;padding:10px 0}' +
    '.tk-empty span{display:block;color:var(--text-3);font-weight:600;font-size:12.5px;margin-top:4px}' +
    '.tk-ap{padding:15px 0}.tk-ap+.tk-ap{border-top:1px solid var(--gold-line)}' +
    '.tk-ap-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px}' +
    '.tk-lag{background:rgba(120,132,152,.16);color:var(--text-2)}' +
    '.tk-lag.tk-w{background:var(--warn-soft);color:var(--warn)}' +
    '.tk-lag.tk-b{background:var(--bad-soft);color:var(--bad)}' +
    '.tk-dt-title{font-size:15px;font-weight:800;line-height:1.4}' +
    '.tk-dt-grid{display:grid;gap:0;margin-top:10px;border:1px solid var(--gold-line);border-radius:10px;overflow:hidden}' +
    '.tk-dt-row{display:flex;gap:14px;padding:8px 12px;font-size:12.5px}' +
    '.tk-dt-row:nth-child(even){background:rgba(120,132,152,.07)}' +
    '.tk-dt-row .k{flex:0 0 44%;color:var(--text-3);font-weight:700;font-size:11.5px;text-transform:none;letter-spacing:0}' +
    '.tk-dt-row .v{flex:1;font-weight:600;word-break:break-word}' +
    '.tk-dt-links{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}' +
    '.tk-dt-lnk{padding:6px 12px;border:1px solid rgba(61,155,240,.4);border-radius:20px;font-size:11.5px;font-weight:800;color:var(--blue-2);background:var(--blue-soft)}' +
    '.tk-dt-desc{margin-top:12px;font-size:12.5px;line-height:1.6;white-space:pre-wrap}' +
    '.tk-dt-desc .k{font-size:10.5px;text-transform:uppercase;letter-spacing:.09em;font-weight:800;color:var(--text-3);margin-bottom:5px}' +
    '@media (max-width:880px){' +
      '.tk-grid{grid-template-columns:1fr}' +
      '.tk-tbl{min-width:0}.tk-tbl thead{display:none}' +
      '.tk-tbl tr{display:block;padding:6px 0}' +
      '.tk-tbl td{display:block;border-bottom:0;padding:4px 0}' +
      '.tk-tbl tr.tk-r{border-top:1px solid var(--gold-line);padding-top:12px}' +
      '.tk-tbl tr.tk-x>td{border-bottom:0}' +
      '.tk-tbl td[data-k]:before{content:attr(data-k) " ";font-size:10.5px;text-transform:uppercase;letter-spacing:.09em;color:var(--text-3);font-weight:800;margin-right:7px}' +
    '}'
  );

  // ---------- safety helpers (RL-3) ----------
  /** esc() leaves quotes intact, so attribute values need the stricter form. */
  function tkAttr(v) { return esc(v).replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }

  /** Text for the DOM: escaped, with http/https URLs (and nothing else) turned into links. */
  function tkText(v) {
    var s = String(v == null ? '' : v), out = '', re = /https?:\/\/[^\s<>"']+/g, last = 0, m, url;
    while ((m = re.exec(s)) !== null) {
      out += esc(s.slice(last, m.index));
      url = m[0].replace(/[.,;:!?)\]]+$/, '');
      out += '<a class="tk-link" href="' + tkAttr(url) + '" target="_blank" rel="noopener noreferrer">' + esc(url) + '</a>';
      last = m.index + url.length;
      re.lastIndex = last;
    }
    return out + esc(s.slice(last));
  }

  function tkPick(root, attr, val) {
    var els = root.querySelectorAll('[' + attr + ']'), i;
    for (i = 0; i < els.length; i++) { if (els[i].getAttribute(attr) === val) return els[i]; }
    return null;
  }
  function tkHas(arr, v) { return arr.indexOf(v) >= 0; }
  function tkRole() { return (STATE.user && STATE.user.role) || ''; }
  /* Hasib item 19: EVERY approved staff member can hand a task or lead to anyone. Roles outside
     TK_CREATE_ROLES get the open types only (general / query / supplier_add) — the server
     enforces the same line. */
  function tkCanCreate() { return true; }
  function tkPrivileged() { return tkHas(TK_CREATE_ROLES, tkRole()); }
  function tkStr(v) { return String(v == null ? '' : v).trim(); }

  function tkCount(key, n) {
    if (!STATE.counts) { STATE.counts = {}; }
    STATE.counts[key] = n;
    if (typeof refreshBadges === 'function') { refreshBadges(); }
  }

  // ---------- PKT time (the team's clock, whatever the device says) ----------
  var TK_TZ = 'Asia/Karachi';
  function tkMs(iso) { var d = new Date(iso); return isNaN(d.getTime()) ? NaN : d.getTime(); }
  function tkDay(ms) {
    return new Date(ms).toLocaleDateString('en-CA', { timeZone: TK_TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
  }
  function tkClock(ms) {
    var s = new Date(ms).toLocaleTimeString('en-GB', { timeZone: TK_TZ, hour: 'numeric', minute: '2-digit', hour12: true });
    return s.replace(/\s*([ap])\.?m\.?$/i, function (all, ap) { return ' ' + ap.toUpperCase() + 'M'; });
  }
  function tkWhen(iso) {
    var ms = tkMs(iso);
    if (isNaN(ms)) { return tkStr(iso); }
    var today = tkDay(Date.now());
    if (tkDay(ms) === today) { return 'Today ' + tkClock(ms); }
    if (tkDay(ms) === tkDay(Date.now() + 86400000)) { return 'Tomorrow ' + tkClock(ms); }
    return new Date(ms).toLocaleDateString('en-GB', { timeZone: TK_TZ, day: 'numeric', month: 'short' }) + ' ' + tkClock(ms);
  }
  function tkMins(min) {
    var n = Number(min) || 0, d, h;
    if (n < 60) { return n + 'm'; }
    if (n < 1440) { h = Math.floor(n / 60); return h + 'h ' + (n - h * 60) + 'm'; }
    d = Math.floor(n / 1440); h = Math.round((n - d * 1440) / 60);
    return d + 'd ' + h + 'h';
  }

  // ---------- task shaping ----------
  function tkPillClass(status) {
    if (status === TK_PENDING) return 'pending';
    if (status === TK_WORKING) return 'working';
    if (status === TK_UPDATED) return 'updated';
    if (status === TK_SUBMITTED) return 'awaiting';
    if (status === TK_COMPLETED) return 'done';
    return '';
  }
  function tkDueCell(t) {
    var iso = t.deadline_pkt, ms = tkMs(iso), status = tkStr(t.status), cls = 'due num', late, inGrace;
    if (!iso) { return '<span class="tk-sub">No deadline</span>'; }
    /* 18 Nov (owner): THE QUIET DAY — a task is branded overdue only once its deadline is a full
       day gone. The deadline shown never moves and staff are not told; management's board alone
       may name the in-between day for what it is. The engine's own overdue flags carry the same
       shift, and Apps Script holds the third copy of the constant. */
    late = t.overdue === true || (!isNaN(ms) && ms + TK_GRACE_MS < Date.now() && status !== TK_COMPLETED);
    inGrace = !late && !isNaN(ms) && ms < Date.now() && status !== TK_COMPLETED;
    if (late) { cls += ' late'; }
    else if (!isNaN(ms) && tkDay(ms) === tkDay(Date.now())) { cls += ' today'; }
    return '<span class="' + cls + '">' + esc(tkWhen(iso)) + '</span>' +
      (late ? '<div class="tk-sub" style="color:var(--bad)">Overdue</div>'
        : (inGrace && tkIsMgmt() && TKV.scope !== 'mine' ? '<div class="tk-sub" style="color:var(--warn)">Grace day \u00b7 quiet</div>' : ''));
  }
  /** Return() appends "[stamp] Name returned: comment" to comments — the employee must see the last one. */
  function tkReturned(comments) {
    var lines = String(comments == null ? '' : comments).split('\n').filter(function (l) { return l.indexOf('@LFLAG@') !== 0; });
    var re = /^\[([^\]]+)\]\s*(.*?)\s+returned:\s*([\s\S]*)$/, at = -1, i, m;
    for (i = 0; i < lines.length; i++) { if (re.test(lines[i])) { at = i; } }
    if (at < 0) { return null; }
    m = re.exec(lines.slice(at).join('\n'));
    return m ? { when: m[1], by: m[2], text: m[3] } : null;
  }
  function tkApprover(t) { return tkStr(t.assigned_by) || 'Management'; }
  /* 26 Nov (owner): "a listing correction page". The engine judges which listings still need
     correcting — from the sheet's own returned notes AND from corrections management raises here —
     and every listing card draws that verdict in red, so a lister never again gets a sent-back
     listing as a plain Working task with the reason buried. Fetched once per load, by task id. */
  var TK_CORR = {}, TK_CORR_AT = 0;
  function tkCorrLoad(then) {
    if (!STATE.user || !(STATE.idToken || STATE.session)) { return; }
    var role = tkStr(STATE.user.role);
    if (['Item Lister', 'Listing Manager', 'Team Lead', 'Management', 'Ops Head'].indexOf(role) < 0 && !STATE.user.super) { return; }
    api('listingCorrections', {}).then(function (d) {
      var m = {}; ((d && d.open) || []).forEach(function (r) { m[tkStr(r.task_id)] = r; });
      TK_CORR = m; TK_CORR_AT = Date.now();
      try { STATE.counts.listingCorrections = role === 'Item Lister' ? ((d && d.counts && d.counts.open) || 0) : 0; if (typeof refreshBadges === 'function') { refreshBadges(); } } catch (e) {}
      if (typeof then === 'function') { then(); }
    })['catch'](function () {});
  }
  function tkCorrBox(t, id) {
    var c = TK_CORR[tkStr(t.task_id)];
    if (!c) { return ''; }
    return '<div class="tk-box tk-ret" data-tk-corr="' + tkAttr(id) + '"><div class="k">\ud83d\udd34 Needs correction \u00b7 sent back by ' + esc(tkStr(c.by) || 'management') + ' \u00b7 ' + esc(tkWhen(c.at) || '') + '</div>' +
      '<div class="tk-txt">' + tkText(tkStr(c.note)) + '</div>' +
      '<div class="tk-sub" style="margin-top:6px">' + (c.with_golive ? 'The draft is with go-live \u2014 it comes back to you the moment this is read.' : 'Fix the listing, then <b>Leave in draft</b> below with the corrected eBay draft link \u2014 that sends it back to go-live and clears this.') + '</div></div>';
  }

  // ============================== MY TASKS ==============================
  VIEWS.tasks = {
    label: 'My tasks',
    icon: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    roles: '*',
    order: 20,
    prefetch: function () { return tkFetchTasks(); },
    badge: function () { return (STATE.counts && STATE.counts.tasks) || 0; },
    render: function () {
      return '<div class="hgroup enter d1"><h1>My tasks</h1>' +
          '<span class="sub">Sorted by deadline · Pakistan time</span>' +
          (tkCanCreate() ? '<button class="btn-gold" id="tkNewToggle" style="margin-left:auto">New task</button>' : '') +
        '</div>' +
        (tkCanCreate() ? tkComposer() : '') +
        '<div id="tkScopeBar">' + tkScopeBar() + '</div>' +
        (tkIsMgmt() ? '<div id="tkBulkBar" class="tk-bulk hidden"></div>' : '') +
        '<div class="card enter d2"><div class="hd" id="tkHd">Assigned to me ' +
          '<span class="hint">No task completes itself — every submission waits for approval</span></div>' +
          '<div class="bd" id="tkBody"><div class="spinner"></div></div>' +
        '</div>' +
        /* 21 Nov (owner): "staff performance — move that to my tasks page". The Business overview's
           weekly staff block, for Management only, drawn by the overview module's own painter. */
        (tkIsMgmt() && typeof window.renderStaffPerformance === 'function'
          ? '<div class="ov2" style="margin-top:26px"><div class="sec enter d3"><div class="sec-h"><h2>Staff activity</h2><span class="hint">this week · from the portal\'s own activity ledger · management excluded · <a href="#staffPerformance" style="font-weight:800">weekly evaluations</a></span></div><div id="o2Staff"><div class="empty">Loading…</div></div></div></div>'
          : '');
    },
    init: function () {
      if (tkIsMgmt() && typeof window.renderStaffPerformance === 'function' && $('o2Staff')) { window.renderStaffPerformance(); }
      if (tkCanCreate()) { tkWireComposer(); }
      tkPollStart();
      var sb = $('tkScopeBar');
      if (sb) {
        sb.onclick = function (ev) {
          var b = ev.target && ev.target.closest ? ev.target.closest('[data-tk-scope]') : null;
          if (!b) { return; }
          TKV.scope = b.getAttribute('data-tk-scope');
          TKV.sel = {};
          sb.innerHTML = tkScopeBar();
          tkLoadTasks();
        };
      }
      /* bulk selection (management): checkbox per row + select-all, driving the sticky bulk bar */
      var body = $('tkBody');
      if (body) {
        body.addEventListener('change', function (ev) {
          var t = ev.target, i, boxes;
          if (t && t.classList && t.classList.contains('tk-selall')) {
            boxes = body.querySelectorAll('input[data-tk-sel]');
            for (i = 0; i < boxes.length; i++) { boxes[i].checked = t.checked; TKV.sel[boxes[i].getAttribute('data-tk-sel')] = t.checked; }
            tkUpdateBulkBar(); return;
          }
          if (t && t.getAttribute && t.getAttribute('data-tk-sel')) {
            TKV.sel[t.getAttribute('data-tk-sel')] = t.checked; tkUpdateBulkBar();
          }
        });
      }
      var bulk = $('tkBulkBar');
      if (bulk) {
        bulk.onclick = function (ev) {
          var b = ev.target && ev.target.closest ? ev.target.closest('[data-bulk]') : null;
          if (!b) { return; }
          var op = b.getAttribute('data-bulk');
          if (op === 'clear') {
            TKV.sel = {};
            var boxes = document.querySelectorAll('input[data-tk-sel]'), i;
            for (i = 0; i < boxes.length; i++) { boxes[i].checked = false; }
            tkUpdateBulkBar(); return;
          }
          tkBulkOp(op);
        };
      }
      tkLoadTasks();
      if (tkHas(TK_APPROVE_ROLES, tkRole())) {
        api('pendingApprovals').then(function (d) { tkCount('approvals', ((d && d.tasks) || []).length); }).catch(function () {});
      }
    }
  };

  function tkComposer() {
    var role = tkRole();
    var types = (role === 'Advertising Manager') ? ['listing_revision']               // §4.3: revisions only
      : tkPrivileged() ? TK_TYPES
      : (role === 'CS' || role === 'Order Processor') ? ['listing_revision', 'general', 'query', 'supplier_add']  // 26 Aug: + revisions
      : ['general', 'query', 'supplier_add'];                                         // item 19: the open types
    var opts = types.map(function (t) { return '<option value="' + tkAttr(t) + '">' + esc(t) + '</option>'; }).join('');
    var accounts = tkStr(STATE.user && STATE.user.accounts);
    var accField;
    if (accounts && accounts !== 'ALL') {
      accField = '<select class="tk-in" id="tkNewAccount"><option value=""></option>' +
        accounts.split(',').map(function (a) {
          var v = a.replace(/^\s+|\s+$/g, '');
          return v ? '<option value="' + tkAttr(v) + '">' + esc(v) + '</option>' : '';
        }).join('') + '</select>';
    } else {
      accField = '<input class="tk-in" id="tkNewAccount" type="text" autocomplete="off">';
    }
    return '<div class="card enter d2 hidden" id="tkNewCard" style="margin-bottom:16px">' +
      '<div class="hd">New task <span class="hint">the person you assign it to submits it back to you for approval</span></div>' +
      '<div class="bd">' +
        '<div class="tk-grid">' +
          '<div class="field"><label>Type</label><select class="tk-in" id="tkNewType">' + opts + '</select></div>' +
          '<div class="field"><label>Assign to</label><input class="tk-in" id="tkNewTo" type="email" autocomplete="off" placeholder="company email"></div>' +
          '<div class="field"><label>Title</label><input class="tk-in" id="tkNewTitle" type="text" autocomplete="off"></div>' +
          '<div class="field"><label>Deadline (PKT)</label><input class="tk-in" id="tkNewDeadline" type="datetime-local"></div>' +
          '<div class="field"><label>Account</label>' + accField + '</div>' +
          '<div class="field"><label>Item ID</label><input class="tk-in" id="tkNewItem" type="text" inputmode="numeric" autocomplete="off"></div>' +
          '<div class="field"><label>Priority</label><input class="tk-in" id="tkNewPriority" type="text" autocomplete="off"></div>' +
        '</div>' +
        '<div class="field" style="margin-top:12px"><label>Details</label><textarea class="tk-ta" id="tkNewDetails"></textarea></div>' +
        '<div class="tk-btns"><button class="btn-gold" id="tkNewSend">Create task</button>' +
          '<button class="minibtn" id="tkNewCancel">Cancel</button></div>' +
      '</div></div>';
  }

  function tkWireComposer() {
    var card = $('tkNewCard');
    $('tkNewToggle').onclick = function () {
      card.classList.toggle('hidden');
      if (!card.classList.contains('hidden')) { $('tkNewTitle').focus(); }
    };
    $('tkNewCancel').onclick = function () { card.classList.add('hidden'); };
    $('tkNewSend').onclick = function () {
      var btn = this;
      var item = tkStr($('tkNewItem').value);
      var payload = {
        type: $('tkNewType').value,
        assigned_to: tkStr($('tkNewTo').value),
        title: tkStr($('tkNewTitle').value),
        deadline_pkt: tkStr($('tkNewDeadline').value),
        account: tkStr($('tkNewAccount').value),
        priority: tkStr($('tkNewPriority').value),
        details: tkStr($('tkNewDetails').value)
      };
      if (!payload.title) { toast('Give the task a title.'); return; }
      if (!payload.assigned_to) { toast('Choose who this task is for.'); return; }
      if (!payload.deadline_pkt) { toast('Set a deadline (Pakistan time).'); return; }
      if (payload.type === 'listing_revision' && payload.details.length < 5) { toast('A revision needs an explanation — say what to change.'); $('tkNewDetails').focus(); return; }
      if (item && !/^\d{9,15}$/.test(item)) { toast('An Item ID is 9 to 15 digits.'); return; }
      if (item) { payload.item_id = item; }
      btn.disabled = true;
      api('createTask', payload).then(function (res) {
        btn.disabled = false;
        card.classList.add('hidden');
        $('tkNewTitle').value = ''; $('tkNewItem').value = ''; $('tkNewDetails').value = ''; $('tkNewPriority').value = '';
        toast('Task created · ' + res.task_id);
        tkLoadTasks();
      }).catch(function (e) { btn.disabled = false; toast('Not created: ' + e.message); });
    };
  }

  /** Shared by the screen and the sign-in warm-up. Starting/submitting a cached row is safe for
      the same reason as the hunt queue: the server re-validates every action against the current
      task, so a stale row can only earn a readable error, never a wrong write. */
  function tkFetchTasks() {
    if (TKV.scope === 'everyone') { return api('allTasksEngine', { scope: 'open' }); }
    if (TKV.scope === 'archive') { return api('allTasksEngine', { scope: 'archive', everyone: tkIsMgmt() ? 1 : 0 }); }
    return api('myTasks').then(function (d) {
      if (typeof cacheWrite === 'function') { cacheWrite('myTasks', {}, d); }
      return d;
    });
  }

  function tkPaintTasks(box, d) {
    TKV.lastData = d;   // the chips repaint from memory — no refetch for a filter click
    var all = (d && d.tasks) || [], i, open = 0, tasks, waiting = [];
    /* the engine's copy has caught up with a hand-off: stop remembering it */
    if (TKV.scope === 'mine') {
      var present = {};
      for (i = 0; i < all.length; i++) { present[tkStr(all[i].task_id)] = 1; }
      Object.keys(TK_SENT).forEach(function (k) { if (!present[k]) { tkSentClear(k); } });
      /* same for a send-back: forgotten when the task is gone, and when the row itself finally
         carries the flag — from then on the flag holds it off the board on its own */
      Object.keys(TK_WAIT).forEach(function (k) { if (!present[k]) { tkWaitClear(k); } });
      for (i = 0; i < all.length; i++) {
        var wk0 = tkStr(all[i].task_id), wrec = TK_WAIT[wk0];
        if (!wrec) { continue; }
        var fw = tkFlag(all[i]);
        var flagged = !!(fw && (fw.flag === 'needinfo' || fw.flag === 'rejreq'));
        if (wrec.kind ? flagged : !flagged) { tkWaitClear(wk0); }   // the row says it too now
      }
    }
    if (TKV.scope === 'archive') {
      tasks = all.filter(function (t) { return tkStr(t.status) === TK_COMPLETED; });
    } else {
      tasks = all.filter(function (t) {
        if (tkStr(t.status) === TK_COMPLETED) { return false; }        // finished work leaves the active list → Archive
        if (tkStr(t.type) === 'listing_new') { var fl = tkFlag(t); if (fl && fl.flag === 'draft') { return false; } }   // go-live drafts live on the Go-live desk
        if (TKV.scope === 'mine' && TK_SENT[tkStr(t.task_id)]) { return false; }   // handed off; the engine's copy has not caught up yet
        if (TKV.scope === 'mine') {
          /* asked the hunter for more, or asked Management to reject it: not his work until they
             answer. Off the board, into the block below — never off the portal (8 Dec). */
          var wk = tkWaitKind(t);
          if (wk) { waiting.push({ t: t, kind: wk }); return false; }
        }
        return true;
      });
    }
    if (TKV.scope === 'mine') { for (i = 0; i < tasks.length; i++) { if (tkHas(TK_OPEN, tkStr(tasks[i].status))) { open++; } } tkCount('tasks', open); }
    var hd = $('tkHd');
    if (hd) {
      hd.innerHTML = (TKV.scope === 'everyone' ? 'All tasks — ' + tasks.length + ' open <span class="hint">every person’s work · edit, reassign, extend, end or delete any of it</span>'
        : TKV.scope === 'archive' ? 'Archive — ' + tasks.length + ' completed <span class="hint">' + (tkIsMgmt() ? 'everyone’s' : 'your') + ' finished work</span>'
        : 'Assigned to me <span class="hint">No task completes itself — every submission waits for approval</span>');
    }
    /* the department cut, for the manage board: counts are taken over the WHOLE board first, so a
       chip always says what it holds even while another chip is pressed */
    var chips = '';
    if (TKV.scope === 'everyone') {
      var dc = {}, dAll = tasks.length;
      for (i = 0; i < tasks.length; i++) { var dp = tkDeptOf(tasks[i]); dc[dp] = (dc[dp] || 0) + 1; }
      chips = '<div class="tk-depts">' +
        '<button class="minibtn' + (TKV.dept === 'all' ? ' tk-dept-on' : '') + '" data-tk-dept="all">All <span>' + dAll + '</span></button>' +
        TK_DEPTS.filter(function (n) { return dc[n]; }).map(function (n) {
          return '<button class="minibtn' + (TKV.dept === n ? ' tk-dept-on' : '') + '" data-tk-dept="' + n + '">' + n + ' <span>' + dc[n] + '</span></button>';
        }).join('') + '</div>';
      if (TKV.dept !== 'all') { tasks = tasks.filter(function (t) { return tkDeptOf(t) === TKV.dept; }); }
      var kc = {}, kTot = tasks.length;
      for (i = 0; i < tasks.length; i++) { var kk = tkKindOf(tasks[i]); kc[kk] = (kc[kk] || 0) + 1; }
      if (TKV.kind !== 'all' && !kc[TKV.kind]) { TKV.kind = 'all'; }
      chips += '<div class="tk-depts tk-kinds">' +
        '<button class="minibtn' + (TKV.kind === 'all' ? ' tk-dept-on' : '') + '" data-tk-kind="all">All kinds <span>' + kTot + '</span></button>' +
        Object.keys(kc).sort(function (a, b) {
          /* "inhe side par karo": everything somebody can actually pick up first, the blocked
             states after it, each group by size. */
          var ba = tkIsBlockedKind(a) ? 1 : 0, bb = tkIsBlockedKind(b) ? 1 : 0;
          return ba !== bb ? ba - bb : kc[b] - kc[a];
        }).map(function (k, n, arr) {
          var blocked = tkIsBlockedKind(k);
          return (blocked && (n === 0 || !tkIsBlockedKind(arr[n - 1])) ? '<span class="tk-kindgap" aria-hidden="true"></span>' : '') +
            '<button class="minibtn' + (blocked ? ' tk-kind-blocked' : '') + (TKV.kind === k ? ' tk-dept-on' : '') +
            '" data-tk-kind="' + esc(k).replace(/"/g, '&quot;') + '">' + esc(tkKindLabel(k)) + ' <span>' + kc[k] + '</span></button>';
        }).join('') + '</div>' +
        (Object.keys(kc).some(tkIsBlockedKind)
          ? '<div class="tk-sub" style="margin:-6px 0 12px">Everything after the divider is waiting on somebody else \u2014 it is off the lister\'s hands, so it is counted apart from new listings.</div>' : '');
      if (TKV.kind !== 'all') { tasks = tasks.filter(function (t) { return tkKindOf(t) === TKV.kind; }); }
      tkLoadNames();
      var wc = {}, wTot = tasks.length;
      for (i = 0; i < tasks.length; i++) { var wk = tkStr(tasks[i].assigned_to).toLowerCase(); wc[wk] = (wc[wk] || 0) + 1; }
      if (TKV.who !== 'all' && !wc[TKV.who]) { TKV.who = 'all'; }   // their last task left this cut — fall back, never an empty lie
      chips += '<div class="tk-depts tk-whos">' +
        '<button class="minibtn' + (TKV.who === 'all' ? ' tk-dept-on' : '') + '" data-tk-who="all">Everyone <span>' + wTot + '</span></button>' +
        Object.keys(wc).sort(function (a, b) { return wc[b] - wc[a]; }).map(function (w) {
          return '<button class="minibtn' + (TKV.who === w ? ' tk-dept-on' : '') + '" data-tk-who="' + esc(w).replace(/"/g, '&quot;') + '">' + esc(tkWhoLabel(w)) + ' <span>' + wc[w] + '</span></button>';
        }).join('') + '</div>';
      if (TKV.who !== 'all') { tasks = tasks.filter(function (t) { return tkStr(t.assigned_to).toLowerCase() === TKV.who; }); }
    }
    /* 8 Dec (owner): the two send-backs leave the board and land here — a lister reads a clean list
       of his OWN work, and every waiting listing is still one click away with its reason on it.
       Collapsed by default: this is a parking bay, not work. */
    var waitHtml = '';
    if (waiting.length) {
      var wHunter = 0, wMgmt = 0;
      for (i = 0; i < waiting.length; i++) { if (waiting[i].kind === 'hunter') { wHunter++; } else { wMgmt++; } }
      waitHtml = '<div style="margin-top:16px">' +
        '<button class="minibtn" id="tkWaitToggle">\u23F8 Waiting on someone else ' +
          '<span style="font-weight:800;opacity:.75">' + waiting.length + '</span></button>' +
        '<div class="tk-sub" style="margin-top:6px">' +
          (wHunter ? wHunter + ' with the hunter' : '') + (wHunter && wMgmt ? ' \u00b7 ' : '') +
          (wMgmt ? wMgmt + ' with Management' : '') +
          ' \u2014 off your list until they answer. <b>Clear this flag</b> puts one straight back.' +
          /* the loop, said out loud: the hunter's revision task carries the lister as assigned_by,
             so when the hunter submits it, it lands on the lister's OWN approvals page */
          (wHunter ? ' The hunter\u2019s answer arrives on your <b>Pending approvals</b> page.' : '') + '</div>' +
        '<div id="tkWaitBox" class="hidden" style="margin-top:10px"><div class="scroll"><table class="tk-tbl">' +
          '<thead><tr><th>Task</th><th>Account</th><th>Item ID</th><th>Deadline</th><th>Status</th><th></th></tr></thead>' +
          '<tbody>' + waiting.map(function (w) { return tkRow(w.t, false, false); }).join('') + '</tbody>' +
        '</table></div></div></div>';
    }
    if (!tasks.length) {
      box.innerHTML = chips + '<div class="tk-empty">' + (TKV.scope === 'archive' ? 'Nothing completed yet.' : TKV.scope === 'everyone' ? (TKV.dept === 'all' ? 'No open tasks anywhere — the board is clear.' : 'Nothing open in ' + esc(TKV.dept) + '.') : 'No tasks on you right now.') +
        '<span>' + (TKV.scope === 'mine' ? 'New work lands here the moment someone assigns it.' : '') + '</span></div>' + waitHtml;
      tkWireDeptChips(box);
      tkWireWait(box);
      if (waiting.length) { tkWireRows(box); }
      return;
    }
    var showWho = TKV.scope !== 'mine';
    var selectable = tkIsMgmt();
    /* the cap is what makes the first paint quick: a filtered department is usually under it, and
       the full board is one click away rather than the price of every visit */
    var total = tasks.length, capped = TKV.scope !== 'mine' && !TKV.showAll && total > TK_PAGE;
    var shown = capped ? tasks.slice(0, TK_PAGE) : tasks;
    box.innerHTML = chips + '<div class="scroll"><table class="tk-tbl">' +
      '<thead><tr>' + (selectable ? '<th class="tk-sel-cell"><input type="checkbox" class="tk-selall" title="Select all on this page"></th>' : '') +
        '<th>Task</th><th>Account</th><th>Item ID</th><th>Deadline</th><th>Status</th><th></th></tr></thead>' +
      '<tbody>' + shown.map(function (t) { return tkRow(t, showWho, selectable); }).join('') + '</tbody></table></div>' +
      (capped ? '<div style="padding:12px 0 2px;text-align:center"><button class="minibtn" id="tkShowAll">Show all ' + total + ' — the first ' + TK_PAGE + ' are above</button></div>' : '') +
      waitHtml;
    tkWireDeptChips(box);
    tkWireWait(box);
    var sa = box.querySelector('#tkShowAll');
    if (sa) { sa.onclick = function () { TKV.showAll = true; tkPaintTasks(box, TKV.lastData); }; }
    tkWireRows(box);
    tkUpdateBulkBar();
  }
  /* The parking bay opens on a press and stays shut otherwise — tkWireRows has already wired every
     lever inside it, so Clear this flag works from here exactly as it did on the board. */
  function tkWireWait(box) {
    var tg = box.querySelector('#tkWaitToggle'), bx = box.querySelector('#tkWaitBox');
    if (!tg || !bx) { return; }
    tg.onclick = function () { bx.classList.toggle('hidden'); };
  }
  function tkWireDeptChips(box) {
    [].slice.call(box.querySelectorAll('[data-tk-dept]')).forEach(function (b) {
      b.onclick = function () {
        TKV.dept = this.getAttribute('data-tk-dept');
        TKV.showAll = false; TKV.sel = {};   // a new cut is a new page — stale ticks must not ride along
        tkPaintTasks(box, TKV.lastData);
      };
    });
    [].slice.call(box.querySelectorAll('[data-tk-kind]')).forEach(function (b) {
      b.onclick = function () {
        var k = this.getAttribute('data-tk-kind');
        TKV.kind = (k === TKV.kind) ? 'all' : k;             // pressing the lit kind lets go
        TKV.showAll = false; TKV.sel = {};
        tkPaintTasks(box, TKV.lastData);
      };
    });
    [].slice.call(box.querySelectorAll('[data-tk-who]')).forEach(function (b) {
      b.onclick = function () {
        var w = this.getAttribute('data-tk-who');
        TKV.who = (w === TKV.who) ? 'all' : w;               // pressing the lit person lets go
        TKV.showAll = false; TKV.sel = {};
        tkPaintTasks(box, TKV.lastData);
      };
    });
  }

  function tkLoadTasks() {
    var box = $('tkBody');
    if (!box) { return; }
    var had = (TKV.scope === 'mine' && typeof cacheRead === 'function') ? cacheRead('myTasks', {}) : null;
    if (had) { try { tkPaintTasks(box, had); } catch (e) { had = null; } }
    else { box.innerHTML = '<div class="spinner"></div>'; }
    tkFetchTasks().then(function (d) {
      tkPaintTasks(box, d);
      /* 26 Nov: the correction verdicts arrive beside the tasks; a card already drawn gets its red
         box on the repaint, and nothing waits on this read */
      if (!TK_CORR_AT || Date.now() - TK_CORR_AT > 20000) { tkCorrLoad(function () { if (TKV.lastData === d && $('tkBody')) { tkPaintTasks(box, d); } }); }
    }).catch(function (e) {
      if (had) { toast('Showing your last task list — could not refresh just now.'); return; }
      box.innerHTML = '<div class="tk-empty">Your tasks could not be loaded just now.<span>' + esc(e.message) + '</span>' +
        '<button class="minibtn" id="tkRetry" style="margin-top:10px">Try again</button></div>';
      var r = $('tkRetry'); if (r) { r.onclick = tkLoadTasks; }
    });
  }

  /* V2 req 27 — a listing task's details used to be the raw JSON shown as one paragraph, and
     nobody could read it. This renders the same payload as a grid: title first, links as
     buttons, the description as prose, every other filled field as label→value. Header names
     from the live sheet carry trailing spaces/newlines/typos, so matching is by normalized
     name, never byte-for-byte. Anything that is not the known payload falls back to plain text. */
  function tkNorm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }

  function tkDetailsHtml(details) {
    var obj = null;
    try { obj = JSON.parse(details); } catch (e) { return tkText(details); }
    if (!obj || typeof obj !== 'object') { return tkText(details); }
    // Chained-flow tasks (req 34): {note, chain} — the note as prose, the remaining steps listed.
    if (obj.note || obj.chain) {
      var ch = '';
      if (obj.note) { ch += '<div class="tk-dt-desc">' + tkText(String(obj.note)) + '</div>'; }
      if (obj.chain && obj.chain.length) {
        ch += '<div class="tk-dt-grid" style="margin-top:10px">' + obj.chain.map(function (st, i) {
          return '<div class="tk-dt-row"><span class="k">After this: step ' + (i + 1) + '</span><span class="v">' +
            esc(tkStr(st.title || st.type)) + '</span></div>';
        }).join('') + '</div>';
      }
      return ch || tkText(details);
    }
    var lim = obj.limited || obj.listing || obj;
    if (!lim || typeof lim !== 'object' || Array.isArray(lim)) { return tkText(details); }

    var title = '', desc = '', links = [], facts = [], huntId = tkStr(obj.hunt_id);
    Object.keys(lim).forEach(function (k) {
      var v = tkStr(lim[k]);
      if (!v) { return; }
      var n = tkNorm(k), label = String(k).replace(/\s+/g, ' ').trim();
      if (n === 'title') { title = v; return; }
      if (n === 'description') { desc = v; return; }
      if (/^https?:\/\//i.test(v)) { links.push({ label: label, url: v }); return; }
      facts.push({ label: label, value: v });
    });
    if (!title && !links.length && !facts.length) { return tkText(details); }

    var h = '';
    if (title) { h += '<div class="tk-dt-title">' + esc(title) + '</div>'; }
    if (huntId) { h += '<div class="tk-sub mono" style="margin-top:2px">' + esc(huntId) + '</div>'; }
    if (facts.length) {
      h += '<div class="tk-dt-grid">' + facts.map(function (f) {
        return '<div class="tk-dt-row"><span class="k">' + esc(f.label) + '</span><span class="v">' + esc(f.value) + '</span></div>';
      }).join('') + '</div>';
    }
    if (links.length) {
      h += '<div class="tk-dt-links">' + links.map(function (l) {
        var u = safeUrl(l.url);
        return u ? '<a class="tk-dt-lnk" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + ' ↗</a>' : '';
      }).join('') + '</div>';
    }
    if (desc) { h += '<div class="tk-dt-desc"><div class="k">Description</div>' + tkText(desc) + '</div>'; }
    return h;
  }
  /* 21 Nov (owner, pointing at this very card): the Listings archive opens THIS — the same grid,
     link pills and description a task's Details button draws — rather than a card of its own. */
  window.M98M_taskDetailsHtml = tkDetailsHtml;

  function tkRow(t, showWho, selectable) {
    var id = tkStr(t.task_id), status = tkStr(t.status), type = tkStr(t.type);
    var ret = (status === TK_WORKING || status === TK_UPDATED) ? tkReturned(t.comments) : null;
    var details = tkStr(t.details);
    var priority = tkStr(t.priority);
    var act = '', extra = '';

    if (status === TK_PENDING) {
      act = '<button class="minibtn" data-act="start" data-id="' + tkAttr(id) + '">Start</button>';
    } else if (status === TK_WORKING || status === TK_UPDATED) {
      act = '<button class="minibtn" data-act="open" data-id="' + tkAttr(id) + '">Submit</button>';
    } else if (status === TK_SUBMITTED) {
      act = '<span class="pill awaiting">Awaiting approval</span><span class="tk-sub">with ' + esc(tkApprover(t)) + '</span>';
    } else if (status === TK_COMPLETED) {
      act = '<span class="tk-sub">Approved' + (t.decided_at ? ' · ' + esc(tkWhen(t.decided_at)) : '') + '</span>';
    }
    if (details) {
      act += '<button class="minibtn" data-act="details" data-id="' + tkAttr(id) + '">Details</button>';
    }
    /* 16 Sept (owner: "end the keyword research page from the portal ... just delete that concept,
       take just item draft link at the submission from the item lister"). Keyword/SEO research
       entry is removed from the task flow entirely. Tier-2 ladder tasks can still be parked for
       the Advertising Manager's call. */
    var lad = tkResearchHandle(t);
    if (lad) {
      if (lad.tier === 'T2' && (status === TK_PENDING || status === TK_WORKING || status === TK_UPDATED)) {
        act += '<button class="minibtn" data-act="ladPark" data-id="' + tkAttr(id) + '" data-item="' + tkAttr(lad.item) + '">Waiting for AM\u2019s call</button>';
      }
    }

    var corr = (type === 'listing_new') ? tkCorrBox(t, id) : '';
    if (corr) { extra += corr; }
    else if (ret) {
      extra += '<div class="tk-box tk-ret"><div class="k">Returned by ' + esc(ret.by) + ' · ' + esc(tkWhen(ret.when)) + '</div>' +
        '<div class="tk-txt">' + tkText(ret.text) + '</div></div>';
    }
    if (details) {
      extra += '<div class="tk-box tk-det hidden" data-details="' + tkAttr(id) + '"><div class="k">Details</div>' +
        (tkStr(t.hunter_note) ? '<div class="k">Note from the hunter</div><div class="tk-txt" style="margin-bottom:10px">' + tkText(tkStr(t.hunter_note)) + '</div>' : '') + '<div class="tk-txt">' + tkDetailsHtml(details) + '</div></div>';
    }
    if (lad) {
      extra += '<div class="tk-box hidden" data-ladres="' + tkAttr(id) + '" data-laditem="' + tkAttr(lad.item) + '" data-ladstage="' + tkAttr(lad.stage) + '"></div>';
    }
    /* R7-4 (Hasib): the lister's states live on the task he actually works — a flag banner when
       one is set, and the three levers (need more time · need info from the hunter · leave in
       draft) on an open listing task. Same backend actions as the My-listings workspace. */
    if (type === 'listing_new') {
      extra += tkFlagBanner(t, id, status);
      if (status === TK_WORKING || status === TK_UPDATED) { extra += tkListerBar(id); }
      /* 26 Nov (owner): management can send ANY open listing back for correction from here — not
         only a draft on the go-live desk. The note goes to the engine (the page and the lister's
         card read it); if the draft is with go-live, goLiveReturn also runs so the task itself moves
         back to the lister. */
      if (tkCorrMayRaise() && (status === TK_PENDING || status === TK_WORKING || status === TK_UPDATED) && !tkStr(t.item_id)) {
        extra += '<div class="tk-lform hidden" data-lform="corr:' + tkAttr(id) + '">' +
          '<div class="field"><label>What must the lister correct?</label>' +
            '<textarea class="tk-ta" data-lcorr-note="' + tkAttr(id) + '" placeholder="e.g. title too long, wrong main image, draft link does not open"></textarea></div>' +
          '<div class="tk-btns"><button class="minibtn tk-revbtn" data-act="corrSend" data-id="' + tkAttr(id) + '">Send back for correction</button>' +
            '<button class="minibtn" data-act="leverCancel" data-id="corr:' + tkAttr(id) + '">Cancel</button></div>' +
          '<div class="tk-sub" style="margin-top:8px">The lister sees this on the listing and on the Listing corrections page; it clears when they hand the corrected draft back.</div></div>';
      }
    }
    if (status === TK_WORKING || status === TK_UPDATED) {
      extra += tkSubmitForm(t, id, type);
    }
    /* Management authority (owner 5 Sept): the manage handle on EVERY task — edit its details,
       reassign it, extend the deadline, end it, or delete it outright. */
    if (tkCorrMayRaise() && type === 'listing_new' && (status === TK_PENDING || status === TK_WORKING || status === TK_UPDATED) && !tkStr(t.item_id)) {
      act += '<button class="minibtn tk-revbtn" data-act="corrOpen" data-id="' + tkAttr(id) + '">Send back</button>';
    }
    if (tkIsMgmt() && status !== TK_COMPLETED) {
      act += '<button class="minibtn" data-act="mgmt" data-id="' + tkAttr(id) + '" style="border-color:var(--gold-a);color:var(--gold-a)">Manage</button>';
      extra += tkManagePanel(t, id);
    }

    return '<tr class="tk-r">' +
        (selectable ? '<td class="tk-sel-cell"><input type="checkbox" data-tk-sel="' + tkAttr(id) + '"' + (TKV.sel[id] ? ' checked' : '') + '></td>' : '') +
        '<td data-k="Task"><div class="tk-title">' + esc(tkStr(t.title)) + '</div>' +
          '<div class="tk-meta">' + esc(type) + (priority ? ' · ' + esc(priority) : '') +
            (showWho && tkStr(t.assigned_to) ? ' · <b style="color:var(--text-2)">' + esc(tkStr(t.assigned_to).split('@')[0]) + '</b>' : '') + '</div></td>' +
        '<td data-k="Account">' + (tkStr(t.account) ? esc(tkStr(t.account)) : '<span class="tk-sub">—</span>') + '</td>' +
        '<td data-k="Item ID" class="mono">' + (tkStr(t.item_id) ? esc(tkStr(t.item_id)) : '—') + '</td>' +
        '<td data-k="Deadline">' + tkDueCell(t) + '</td>' +
        '<td data-k="Status"><span class="pill ' + tkPillClass(status) + '">' + esc(status) + '</span></td>' +
        '<td class="tk-act">' + act + '</td>' +
      '</tr>' +
      (extra ? '<tr class="tk-x"><td colspan="' + (selectable ? 7 : 6) + '">' + extra + '</td></tr>' : '');
  }

  function tkManagePanel(t, id) {
    return '<div class="tk-box tk-mgmt hidden" data-mgmt="' + tkAttr(id) + '" style="border-color:var(--gold-a)">' +
      '<div class="k">Manage — ' + esc(id) + '</div>' +
      '<div style="display:grid;gap:8px;margin-top:6px">' +
        '<input class="tk-in" data-m-title="' + tkAttr(id) + '" value="' + tkAttr(tkStr(t.title)) + '" placeholder="Title">' +
        '<textarea class="tk-ta" data-m-details="' + tkAttr(id) + '" placeholder="Details">' + esc(tkStr(t.details)) + '</textarea>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
          '<label class="tk-sub" style="min-width:118px">New deadline (PKT)</label>' +
          '<input class="tk-in" type="datetime-local" data-m-deadline="' + tkAttr(id) + '" style="max-width:220px">' +
          '<input class="tk-in" data-m-assignee="' + tkAttr(id) + '" placeholder="Reassign to (email)" style="max-width:230px">' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:2px">' +
          '<button class="btn-gold" data-act="mSave" data-id="' + tkAttr(id) + '">Save changes</button>' +
          '<button class="minibtn" data-act="mEnd" data-id="' + tkAttr(id) + '">End (complete)</button>' +
          '<button class="minibtn" data-act="mWithdraw" data-id="' + tkAttr(id) + '">Withdraw</button>' +
          '<button class="minibtn" data-act="mDel" data-id="' + tkAttr(id) + '" style="border-color:var(--bad);color:var(--bad)">Delete</button>' +
        '</div>' +
      '</div></div>';
  }

  function tkMgmtOp(box, act, id, btn) {
    if (act === 'mDel' && !window.confirm('Delete task ' + id + ' permanently? This cannot be undone.')) { return; }
    var payload;
    if (act === 'mSave') {
      payload = { op: 'edit', task_id: id };
      var ti = tkPick(box, 'data-m-title', id), de = tkPick(box, 'data-m-details', id), dl = tkPick(box, 'data-m-deadline', id), as = tkPick(box, 'data-m-assignee', id);
      if (ti && tkStr(ti.value).trim()) { payload.title = tkStr(ti.value).trim(); }
      if (de && tkStr(de.value).trim()) { payload.details = tkStr(de.value); }
      if (as && tkStr(as.value).trim()) { payload.assigned_to = tkStr(as.value).trim(); }
      if (dl && tkStr(dl.value).trim()) { var v = tkStr(dl.value).trim(); payload.deadline_pkt = v.length === 16 ? v + ':00' : v; }
      if (!payload.title && !payload.details && !payload.assigned_to && !payload.deadline_pkt) { toast('Change a field first.'); return; }
    } else if (act === 'mEnd') { payload = { op: 'end', task_id: id }; }
    else if (act === 'mWithdraw') { payload = { op: 'withdraw', task_id: id }; }
    else { payload = { op: 'delete', task_id: id }; }
    if (btn) { btn.disabled = true; }
    /* 12 Sept (owner: "task deletion is not working and very slow"). Two faults: (1) the list is
       served from the engine MIRROR, which never deletes on its own — so after the sheet row went,
       the task kept showing and a retry hit "task not found" (masked as failed); (2) the sheet
       write rides the slow Apps Script path. Now: the card disappears the instant you act; a
       delete also purges the mirror row; and "task not found" / a timeout are treated as
       done-then-purge, not failure. Only a real refusal brings the card back. */
    var card = (btn && btn.closest) ? btn.closest('.tk-card,[data-task]') : null;
    var closing = act === 'mDel' || act === 'mEnd' || act === 'mWithdraw';
    if (closing && card) { card.style.display = 'none'; }
    var purgeMirror = function () {
      return act === 'mDel' ? engineCall('tasksMirrorPurge', { task_ids: [String(id)] }, 15000).catch(function () {}) : Promise.resolve();
    };
    api('taskAdmin', payload).then(function () {
      return purgeMirror().then(function () {
        toast(act === 'mDel' ? 'Task deleted.' : act === 'mEnd' ? 'Task ended.' : act === 'mWithdraw' ? 'Task withdrawn.' : 'Changes saved.');
        /* end/withdraw: the mirror learns the new status on the next sweep — keep the card hidden
           rather than reload a list that would briefly show it as still open */
        if (act === 'mDel' || act === 'mSave') { tkLoadTasks(); }
      });
    }).catch(function (e) {
      var msg = String((e && e.message) || '');
      var notFound = /not found|no such task|task not/i.test(msg);
      var transient = /overloaded|timeout|did not answer|taking long|aborted|busy|request failed|unexpected token|failed to fetch|networkerror/i.test(msg);
      if (act === 'mDel' && (notFound || transient)) {
        purgeMirror().then(function () {
          toast(notFound ? 'Deleted — it was already gone from the sheet; cleared the stale copy from the list.'
                         : 'Deleted — the sheet was slow to answer; cleared it from the list.');
          tkLoadTasks();
        });
        return;
      }
      if (card) { card.style.display = ''; }
      if (btn) { btn.disabled = false; }
      toast('Failed: ' + (msg || 'try again'));
    });
  }

  /* The flag rides TASKS.comments as one tagged line (shared with the returned-note history), so
     parse only that line. Mirror of the engine's format and the My-listings view. */
  function tkFlag(t) {
    var lines = tkStr(t.comments).split('\n'), i;
    for (i = 0; i < lines.length; i++) {
      if (lines[i].indexOf('@LFLAG@') === 0) {
        try { var o = JSON.parse(lines[i].slice(7)); return (o && o.flag) ? o : null; } catch (e) { return null; }
      }
    }
    return null;
  }

  function tkFlagBanner(t, id, status) {
    var f = tkFlag(t);
    if (!f) { return ''; }
    var open = status === TK_WORKING || status === TK_UPDATED || status === TK_PENDING;
    var cls = 'tk-flag', body = '';
    if (f.flag === 'needtime') {
      cls += ' tk-flag-time';
      body = '<div class="k">⏳ Needs more time</div><div class="tk-txt">' + esc(tkStr(f.reason)) +
        (f.eta ? '<div class="tk-sub" style="margin-top:6px">New ETA: <b>' + esc(tkWhen(f.eta) || f.eta) + '</b></div>' : '') + '</div>';
    } else if (f.flag === 'needinfo') {
      cls += ' tk-flag-info';
      body = '<div class="k">🟠 Waiting on the hunter</div><div class="tk-txt">' + esc(tkStr(f.note)) +
        (f.hunter ? '<div class="tk-sub" style="margin-top:6px">Alerted: ' + esc(f.hunter) + '</div>' : '') + '</div>';
    } else if (f.flag === 'rejreq') {
      /* 8 Dec: this flag had no case here at all, so a requested rejection drew an EMPTY orange box
         with nothing but its date — four of them on one lister's board. Say what it is. */
      cls += ' tk-flag-info';
      body = '<div class="k">\uD83D\uDEAB Rejection requested \u2014 with Management</div>' +
        '<div class="tk-txt">' + esc(tkStr(f.reason)) +
          '<div class="tk-sub" style="margin-top:6px">They approve or deny it \u2014 a denial puts this listing straight back on your list.</div></div>';
    } else if (f.flag === 'draft') {
      cls += ' tk-flag-draft';
      var url = safeUrl(tkStr(f.link));
      body = '<div class="k">🟣 Left in draft — with go-live</div>' +
        (url ? '<div class="tk-txt"><a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Open the eBay draft</a></div>' : '') +
        (f.note ? '<div class="tk-txt" style="margin-top:4px">' + esc(tkStr(f.note)) + '</div>' : '') +
        (f.from ? '<div class="tk-sub" style="margin-top:6px">Handed off by ' + esc(f.from) + '</div>' : '');
    }
    return '<div class="' + cls + '">' + body +
      '<div class="tk-flag-ft"><span class="tk-sub">Flagged ' + esc(tkWhen(f.at) || '') + '</span>' +
        (open ? '<button class="minibtn" data-act="flagClear" data-id="' + tkAttr(id) + '">Clear this flag</button>' : '') +
      '</div></div>';
  }

  function tkListerBar(id) {
    return '<div class="tk-lever"><div class="tk-lever-h">Not ready to submit an Item ID?</div>' +
      '<div class="tk-btns" style="margin-top:0">' +
        '<button class="minibtn" data-act="needTimeF" data-id="' + tkAttr(id) + '">⏳ Need more time</button>' +
        '<button class="minibtn" data-act="needInfoF" data-id="' + tkAttr(id) + '">🟠 Need info from hunter</button>' +
        '<button class="minibtn" data-act="draftF" data-id="' + tkAttr(id) + '">🟣 Leave in draft</button>' +
        '<button class="minibtn tk-revbtn" data-act="rejectF" data-id="' + tkAttr(id) + '">🚫 Reject this item</button>' +
      '</div>' +
      /* 26 Aug (owner): "update the portals of product listers to reject the items, they still
         have no option for that." The lister asks to reject with a reason; Management decides.
         Backend listerRejectRequest already existed - this is the button it was missing. */
      '<div class="tk-lform hidden" data-lform="reject:' + tkAttr(id) + '">' +
        '<div class="field"><label>Why should this item not be listed?</label>' +
          '<select class="tk-in" data-lreject-reason="' + tkAttr(id) + '"><option value="">Pick a reason…</option></select></div>' +
        '<div class="tk-btns"><button class="minibtn tk-revbtn" data-act="reject" data-id="' + tkAttr(id) + '">Request rejection</button>' +
          '<button class="minibtn" data-act="leverCancel" data-id="reject:' + tkAttr(id) + '">Cancel</button></div>' +
        '<div class="tk-sub" style="margin-top:8px">This goes to Management to approve or deny — the item is not rejected until they agree.</div></div>' +
      '<div class="tk-lform hidden" data-lform="time:' + tkAttr(id) + '">' +
        '<div class="field"><label>Why do you need more time?</label>' +
          '<textarea class="tk-ta" data-ltime-reason="' + tkAttr(id) + '" placeholder="What is holding the listing up"></textarea></div>' +
        '<div class="field" style="margin-top:10px"><label>New ETA (optional, Pakistan time)</label>' +
          '<input class="tk-in" type="datetime-local" data-ltime-eta="' + tkAttr(id) + '"></div>' +
        '<div class="tk-btns"><button class="minibtn" data-act="needTime" data-id="' + tkAttr(id) + '">Send to your approver</button>' +
          '<button class="minibtn" data-act="leverCancel" data-id="time:' + tkAttr(id) + '">Cancel</button></div></div>' +
      '<div class="tk-lform hidden" data-lform="info:' + tkAttr(id) + '">' +
        '<div class="field"><label>What do you need from the hunter?</label>' +
          '<textarea class="tk-ta" data-linfo-note="' + tkAttr(id) + '" placeholder="e.g. a working supplier link, a clearer main image, the real UK sell price"></textarea></div>' +
        '<div class="tk-btns"><button class="minibtn" data-act="needInfo" data-id="' + tkAttr(id) + '">Alert the hunter</button>' +
          '<button class="minibtn" data-act="leverCancel" data-id="info:' + tkAttr(id) + '">Cancel</button></div></div>' +
      '<div class="tk-lform hidden" data-lform="draft:' + tkAttr(id) + '">' +
        '<div class="field"><label>eBay draft link</label>' +
          '<input class="tk-in" type="url" autocomplete="off" placeholder="https://www.ebay.co.uk/…" data-ldraft-link="' + tkAttr(id) + '"></div>' +
        /* 16 Sept: the keyword/SEO research block is gone — the hand-off takes the draft link. */
        '<div class="field" style="margin-top:10px"><label>Note for go-live (optional)</label>' +
          '<textarea class="tk-ta" data-ldraft-note="' + tkAttr(id) + '" placeholder="Anything the person publishing should know"></textarea></div>' +
        '<div class="tk-btns"><button class="minibtn" data-act="draft" data-id="' + tkAttr(id) + '">Hand to go-live</button>' +
          '<button class="minibtn" data-act="leverCancel" data-id="draft:' + tkAttr(id) + '">Cancel</button></div>' +
        '<div class="tk-sub" style="margin-top:8px">Paste the eBay draft link and send it to whoever publishes it. They add the Item ID once it is live.</div></div>' +
    '</div>';
  }

  function tkSubmitForm(t, id, type) {
    var wantsItem = tkHas(TK_ITEM_TYPES, type);
    if (type === 'loss_review') {
      return '<div class="tk-form hidden" data-form="' + tkAttr(id) + '">' +
        '<div class="field"><label>How was this loss resolved? Pick one \u2014 that is the whole submission.</label>' +
          '<div style="display:flex;flex-direction:column;gap:7px;margin-top:6px">' +
          TK_LOSS_RESOLUTIONS.map(function (r) {
            return '<label style="display:inline-flex;align-items:center;gap:7px;font-weight:600;font-size:12.5px;cursor:pointer">' +
              '<input type="radio" name="tkloss-' + tkAttr(id) + '" data-loss="' + tkAttr(id) + '" value="' + tkAttr(r) + '"> ' + esc(r) + '</label>';
          }).join('') + '</div>' +
          '<div class="tk-sub" style="margin-top:7px">The advertising alert for this item re-rings every 5 minutes until one of these three is recorded.</div></div>' +
        '<div class="tk-btns"><button class="minibtn" data-act="send" data-id="' + tkAttr(id) + '">Submit for approval</button>' +
          '<button class="minibtn" data-act="cancel" data-id="' + tkAttr(id) + '">Cancel</button>' +
          '<span class="tk-sub">It moves to ' + esc(TK_SUBMITTED) + '.</span></div>' +
      '</div>';
    }
    return '<div class="tk-form hidden" data-form="' + tkAttr(id) + '">' +
      (type === 'listing_revision' ? '<div class="field"><label>What did you change? (tick all that apply)</label>' +
        '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:5px">' +
        ['Title', 'Photos', 'Price', 'Description', 'Item specifics'].map(function (c) {
          return '<label style="display:inline-flex;align-items:center;gap:5px;font-weight:600;font-size:12.5px;cursor:pointer"><input type="checkbox" data-chg="' + tkAttr(id) + '" value="' + c + '"> ' + c + '</label>';
        }).join('') + '</div></div>' : '') +
      '<div class="field"' + (type === 'listing_revision' ? ' style="margin-top:10px"' : '') + '><label>Submission note</label>' +
        '<textarea class="tk-ta" data-note="' + tkAttr(id) + '" placeholder="What you did, and anything the approver should check"></textarea></div>' +
      (wantsItem ? '<div class="field" style="margin-top:10px"><label>Item ID' + (type === 'listing_new' ? ' (required)' : '') + '</label>' +
        '<input class="tk-in" type="text" inputmode="numeric" autocomplete="off" data-item="' + tkAttr(id) + '" value="' + tkAttr(tkStr(t.item_id)) + '"></div>' : '') +
      '<div class="tk-btns"><button class="minibtn" data-act="send" data-id="' + tkAttr(id) + '">Submit for approval</button>' +
        '<button class="minibtn" data-act="cancel" data-id="' + tkAttr(id) + '">Cancel</button>' +
        '<span class="tk-sub">It moves to ' + esc(TK_SUBMITTED) + '.</span></div>' +
    '</div>';
  }

  /* [LADDER:stage:tier:item] marker parser — the bridge stamps it on every ladder task */
  function tkLadder(details) {
    var m = /\[LADDER:([^:\]]+):([^:\]]+):([^\]]+)\]/.exec(String(details || ''));
    if (!m) { return null; }
    return { stage: m[1], tier: m[2] === '-' ? '' : m[2], item: m[3] };
  }
  /* Owner (10 Sept): the spreadsheet's keyword/SEO research is taken FROM THE LISTER on the
     LISTING task itself — saved under task:<id> at draft time, rekeyed to the Item ID at
     go-live. Open listing_new tasks therefore carry the research form too. */
  function tkResearchHandle(t) {
    var lad = tkLadder(tkStr(t.details));
    if (lad) { return lad; }
    var st = tkStr(t.status);
    if (tkStr(t.type) === 'listing_new' && (st === TK_PENDING || st === TK_WORKING || st === TK_UPDATED)) {
      return { stage: 'LISTING', tier: '', item: 'task:' + tkStr(t.task_id) };
    }
    return null;
  }
  /* 16 Sept: restored — this wiring function sat between the removed keyword-research helpers and
     was deleted with them, which broke My tasks entirely ("tkWireRows is not defined"). Every row
     button is bound here, so nothing on the page works without it. */
  function tkWireRows(box) {
    var btns = box.querySelectorAll('button[data-act]'), i;
    for (i = 0; i < btns.length; i++) {
      (function (b) {
        b.onclick = function () { tkRowAction(box, b.getAttribute('data-act'), b.getAttribute('data-id'), b); };
      })(btns[i]);
    }
  }

  function tkRowAction(box, act, id, btn) {
    if (act === 'ladPark') {
      if (!confirm('Park this Tier-2 task as \u201cWaiting for the Advertising Manager\u2019s call\u201d? Your work on it is done until he calls it in.')) { return; }
      btn.disabled = true;
      engineCall('ladderPark', { item_id: btn.getAttribute('data-item') }, 20000).then(function () {
        return api('submitTask', { task_id: id, submission_note: 'Waiting for the Advertising Manager\u2019s call (Tier 2 parked).' });
      }).then(function () { toast('Parked — the Advertising Manager has it on his page.'); tkLoadTasks(); })
        .catch(function (e) { btn.disabled = false; toast('NOT parked — ' + e.message); });
      return;
    }
    var form, note, item, payload, block;
    if (act === 'details') {
      block = tkPick(box, 'data-details', id);
      if (block) { block.classList.toggle('hidden'); }
      return;
    }
    /* R7-4 lister levers — open one inline form, close the others; then the three actions. */
    if (act === 'needTimeF' || act === 'needInfoF' || act === 'draftF' || act === 'rejectF' || act === 'corrOpen') {
      var want = act === 'needTimeF' ? 'time:' : act === 'needInfoF' ? 'info:' : act === 'draftF' ? 'draft:' : act === 'corrOpen' ? 'corr:' : 'reject:';
      if (act === 'rejectF') { tkFillRejectReasons(box, id); }
      var forms = box.querySelectorAll('[data-lform]'), j;
      for (j = 0; j < forms.length; j++) {
        var key = forms[j].getAttribute('data-lform');
        if (key === want + id) { forms[j].classList.toggle('hidden'); }
        else if (key.slice(key.indexOf(':') + 1) === id) { forms[j].classList.add('hidden'); }
      }
      return;
    }
    if (act === 'leverCancel') {
      block = box.querySelector('[data-lform="' + String(id).replace(/"/g, '') + '"]');
      if (block) { block.classList.add('hidden'); }
      return;
    }
    if (act === 'corrSend') {
      var cta = tkPick(box, 'data-lcorr-note', id), cnote = cta ? tkStr(cta.value) : '';
      if (!cnote) { toast('Say what the lister must correct.'); if (cta) { cta.focus(); } return; }
      btn.disabled = true;
      var raise = (typeof window.M98M_listingCorrectionRaise === 'function')
        ? window.M98M_listingCorrectionRaise(id, cnote)
        : api('listingCorrectionRaise', { task_id: id, note: cnote }).then(function (res) { if (res && res.with_golive) { return api('goLiveReturn', { task_id: id, note: cnote })['catch'](function () {}); } });
      raise.then(function () {
        toast('Sent back for correction \u2014 the lister sees it on the listing and on Listing corrections.');
        tkCorrLoad(function () { if (TKV.lastData && $('tkBody')) { tkPaintTasks($('tkBody'), TKV.lastData); } });
      })['catch'](function (e) { btn.disabled = false; toast('Not sent: ' + ((e && e.message) || 'request failed')); });
      return;
    }
    if (act === 'needTime') { tkSendNeedTime(box, id, btn); return; }
    if (act === 'needInfo') { tkSendNeedInfo(box, id, btn); return; }
    if (act === 'draft') {
      /* 16 Sept: the hand-off takes the draft link only — no research pre-check of any kind. */
      tkSendDraft(box, id, btn);
      return;
    }
    if (act === 'reject') { tkSendReject(box, id, btn); return; }
    if (act === 'flagClear') {
      btn.disabled = true;
      /* back on the board the moment it is pressed — the engine's copy still carries the flag for
         a few minutes, so the memory has to answer for the gap in this direction too (8 Dec) */
      var hadWait = TK_WAIT[id] ? TK_WAIT[id].kind : null;
      tkWaitSet(id, '');
      tkRepaint();
      api('listerClearFlag', { task_id: id }).then(function () { toast('Flag cleared \u2014 the listing is back on your list.'); tkLoadTasks(); })
        ['catch'](function (e) {
          if (hadWait === null) { tkWaitClear(id); } else { tkWaitSet(id, hadWait); }
          tkRepaint();
          btn.disabled = false; toast('Not cleared: ' + e.message);
        });
      return;
    }
    if (act === 'mgmt') { var mp = tkPick(box, 'data-mgmt', id); if (mp) { mp.classList.toggle('hidden'); } return; }
    if (act === 'mSave' || act === 'mEnd' || act === 'mWithdraw' || act === 'mDel') { tkMgmtOp(box, act, id, btn); return; }
    form = tkPick(box, 'data-form', id);
    if (act === 'open') {
      if (form) { form.classList.remove('hidden'); var ta = tkPick(box, 'data-note', id); if (ta) { ta.focus(); } }
      return;
    }
    if (act === 'cancel') { if (form) { form.classList.add('hidden'); } return; }
    if (act === 'start') {
      /* 30 Aug (owner): buttons must answer in milliseconds. The card flips to WORKING at once;
         the write finishes behind; a refusal flips it straight back with the reason. */
      btn.disabled = true;
      var card0 = btn.closest ? btn.closest('.tk-card,[data-task]') : null;
      var undo0 = card0 ? card0.innerHTML : null;
      if (card0) {
        var st = card0.querySelector('.pill, .tk-status');
        if (st) { st.textContent = 'WORKING'; st.className = (st.className || '') + ' hu-ok'; }
        btn.textContent = 'Started ✓';
      }
      toast('Started — the clock is running.');
      api('startTask', { task_id: id }).then(function () { tkLoadTasks(); })
        .catch(function (e) {
          var m0 = String((e && e.message) || '');
          /* 13 Sept: a slow sheet is not a failed start — the write usually landed. Re-read the
             list and only roll back if the task really is still Pending. */
          if (/overloaded|timeout|did not answer|taking long|aborted|busy|request failed|unexpected token|failed to fetch|networkerror/i.test(m0)) {
            toast('The server is slow — confirming the start\u2026');
            setTimeout(function () {
              tkFetchTasks().then(function (d) {
                var list = (d && d.tasks) || [], k, still = false;
                for (k = 0; k < list.length; k++) { if (String(list[k].task_id) === String(id) && tkStr(list[k].status) === 'Pending') { still = true; } }
                if (still) { if (card0 && undo0 != null) { card0.innerHTML = undo0; } else { btn.disabled = false; } toast('NOT started — the server did not take it; press Start again.'); }
                else { toast('Started \u2713'); }
                tkLoadTasks();
              })['catch'](function () { tkLoadTasks(); });
            }, 2500);
            return;
          }
          if (card0 && undo0 != null) { card0.innerHTML = undo0; }
          else { btn.disabled = false; }
          toast('NOT started — ' + m0);
          tkLoadTasks();
        });
      return;
    }
    if (act === 'send') {
      note = tkPick(box, 'data-note', id);
      item = tkPick(box, 'data-item', id);
      /* loss_review carries a picked resolution, never typed prose: the server matches the note
         against its three strings exactly, so nothing may be prefixed or appended to it. */
      var lossPick = form ? form.querySelector('input[data-loss]:checked') : null;
      var isLoss = !!(form && form.querySelector('input[data-loss]'));
      if (isLoss) {
        if (!lossPick) { toast('Pick how the loss was resolved — one of the three.'); return; }
        btn.disabled = true; btn.textContent = 'Sent \u2713';
        if (form) { form.classList.add('hidden'); }
        toast('Sent for approval.');
        api('submitTask', { task_id: id, submission_note: tkStr(lossPick.value) })
          .then(function () { tkLoadTasks(); })
          ['catch'](function (e) {
            btn.disabled = false; btn.textContent = 'Send for approval';
            if (form) { form.classList.remove('hidden'); }
            toast('NOT submitted — ' + String((e && e.message) || ''));
          });
        return;
      }
      payload = { task_id: id, submission_note: note ? tkStr(note.value) : '' };
      if (!payload.submission_note) { toast('Add a submission note — the approver needs it.'); if (note) { note.focus(); } return; }
      // revision "what changed" ticks ride the note the approver reads
      var chgSel = form ? form.querySelectorAll('input[data-chg]:checked') : [];
      if (chgSel && chgSel.length) {
        payload.submission_note = 'Changed: ' + Array.prototype.map.call(chgSel, function (c) { return c.value; }).join(', ') + '\n' + payload.submission_note;
      }
      if (item) {
        var v = tkStr(item.value);
        if (v && !/^\d{9,15}$/.test(v)) { toast('An Item ID is 9 to 15 digits.'); item.focus(); return; }
        if (v) { payload.item_id = v; }
      }
      btn.disabled = true;
      btn.textContent = 'Sent ✓';
      if (form) { form.classList.add('hidden'); }
      toast('Sent for approval.');
      api('submitTask', payload).then(function () { tkLoadTasks(); })
        .catch(function (e) {
          var m1 = String((e && e.message) || '');
          if (/overloaded|timeout|did not answer|taking long|aborted|busy|request failed|unexpected token|failed to fetch|networkerror/i.test(m1)) {
            /* 13 Sept: the submit usually landed even when the answer was lost — check before
               telling anyone it failed, and keep their note on screen if it truly did not. */
            toast('The server is slow — confirming your submission\u2026');
            setTimeout(function () {
              tkFetchTasks().then(function (d) {
                var list = (d && d.tasks) || [], k, open = false;
                for (k = 0; k < list.length; k++) { if (String(list[k].task_id) === String(id) && /^(Working|Updated|Pending)$/i.test(tkStr(list[k].status))) { open = true; } }
                if (open) { btn.disabled = false; btn.textContent = 'Send for approval'; if (form) { form.classList.remove('hidden'); } toast('NOT submitted — the server did not take it; press Send again.'); }
                else { toast('Submitted \u2713 — waiting for approval.'); tkLoadTasks(); }
              })['catch'](function () { btn.disabled = false; btn.textContent = 'Send for approval'; if (form) { form.classList.remove('hidden'); } });
            }, 2500);
            return;
          }
          btn.disabled = false; btn.textContent = 'Send for approval';
          if (form) { form.classList.remove('hidden'); }
          toast('NOT submitted — ' + m1);
        });
    }
  }

  /* 13 Sept (owner: "task receiving more smooth"): while My tasks is open, re-read the engine
     list every 60 s and repaint only when something changed — a brand-new task on the desk gets a
     toast the moment the mirror carries it. Never repaints over a form someone is typing in. */
  function tkSig(d) {
    var list = (d && d.tasks) || [], out = [], i;
    for (i = 0; i < list.length; i++) { out.push(String(list[i].task_id) + ':' + tkStr(list[i].status)); }
    return out.sort().join('|');
  }
  function tkTyping(box) {
    var a = document.activeElement;
    if (a && box && box.contains(a) && /^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName)) { return true; }
    var open = box ? box.querySelectorAll('[data-lform]:not(.hidden), .tk-form:not(.hidden), form:not(.hidden)') : [];
    return !!(open && open.length);
  }
  function tkPollStart() {
    tkPollStop();
    TKV.pollSig = null;
    TKV.poll = setInterval(function () {
      var box = $('tkBody');
      if (!box || !document.body.contains(box)) { tkPollStop(); return; }
      if (document.hidden || TKV.scope !== 'mine' || tkTyping(box)) { return; }
      tkFetchTasks().then(function (d) {
        var sig = tkSig(d);
        if (TKV.pollSig === null) { TKV.pollSig = sig; return; }
        if (sig === TKV.pollSig) { return; }
        var before = {}, i, list = (d && d.tasks) || [], fresh = [];
        TKV.pollSig.split('|').forEach(function (s) { before[s.split(':')[0]] = 1; });
        for (i = 0; i < list.length; i++) { if (!before[String(list[i].task_id)] && tkHas(TK_OPEN, tkStr(list[i].status))) { fresh.push(list[i]); } }
        TKV.pollSig = sig;
        if (!tkTyping(box)) { tkPaintTasks(box, d); }
        if (fresh.length) { toast(fresh.length === 1 ? 'New task on your desk: ' + tkStr(fresh[0].title).slice(0, 60) : fresh.length + ' new tasks on your desk'); }
        if (typeof refreshBadges === 'function') { refreshBadges(); }
      })['catch'](function () {});
    }, 60000);
  }
  function tkPollStop() { if (TKV.poll) { clearInterval(TKV.poll); TKV.poll = null; } }

  function tkSendNeedTime(box, id, btn) {
    var r = tkPick(box, 'data-ltime-reason', id), e = tkPick(box, 'data-ltime-eta', id);
    var reason = r ? tkStr(r.value) : '';
    if (!reason) { toast('Say why you need more time.'); if (r) { r.focus(); } return; }
    btn.disabled = true;
    api('listerNeedTime', { task_id: id, reason: reason, eta_pkt: e ? tkStr(e.value) : '' }).then(function () {
      toast('Your approver has been told — the flag is on the task.'); tkLoadTasks();
    }).catch(function (err) { btn.disabled = false; toast('Not sent: ' + err.message); });
  }

  function tkSendNeedInfo(box, id, btn) {
    var n = tkPick(box, 'data-linfo-note', id);
    var notev = n ? tkStr(n.value) : '';
    if (!notev) { toast('Say what you need from the hunter.'); if (n) { n.focus(); } return; }
    btn.disabled = true;
    /* off the working list at once — it is the hunter's move now, whatever the sheet takes to agree */
    tkWaitSet(id, 'hunter');
    tkRepaint();
    toast('Sent back to the hunter \u2713 \u2014 off your list until he answers.');
    api('listerNeedInfo', { task_id: id, note: notev }).then(function (res) {
      toast(res && res.hunter ? 'The hunter (' + res.hunter + ') has been alerted.' : 'Management notified \u2014 no hunter was on file.');
      tkLoadTasks();
    })['catch'](function (err) {
      var msg = String((err && err.message) || '');
      if (!TK_SLOW_RE.test(msg)) { tkWaitClear(id); tkRepaint(); toast('NOT sent \u2014 ' + msg); return; }
      toast('The server is slow \u2014 checking the sheet itself\u2026');
      setTimeout(function () { tkFlagSettle(id, 'needinfo', 1); }, 6000);
    });
  }

  /* The lister's rejection reasons are Management-managed data (huntReasons.lister_reject).
     Cached after the first fetch so opening the picker on the next row is instant. */
  var TK_REJECT_REASONS = null;
  function tkFillRejectReasons(box, id) {
    var sel = box.querySelector('[data-lreject-reason="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
    if (!sel) { sel = [].slice.call(box.querySelectorAll('[data-lreject-reason]')).filter(function (e) { return e.getAttribute('data-lreject-reason') === id; })[0]; }
    if (!sel) { return; }
    var paint = function (list) {
      if (sel.options.length > 1) { return; }               // already filled
      list.forEach(function (r) { var o = document.createElement('option'); o.value = r; o.textContent = r; sel.appendChild(o); });
    };
    if (TK_REJECT_REASONS) { paint(TK_REJECT_REASONS); return; }
    api('huntReasons', {}).then(function (d) {
      TK_REJECT_REASONS = (d && d.lister_reject && d.lister_reject.length) ? d.lister_reject
        : ['Not enough profit', 'No reliable supplier', 'Poor demand', 'Restricted / risky category', 'Duplicate of a live listing'];
      paint(TK_REJECT_REASONS);
    }).catch(function () { paint(['Not enough profit', 'No reliable supplier', 'Poor demand', 'Restricted / risky category', 'Duplicate of a live listing']); });
  }

  function tkSendReject(box, id, btn) {
    var sel = [].slice.call(box.querySelectorAll('[data-lreject-reason]')).filter(function (e) { return e.getAttribute('data-lreject-reason') === id; })[0];
    var reason = sel ? tkStr(sel.value) : '';
    if (!reason) { toast('Pick a reason first.'); if (sel) { sel.focus(); } return; }
    btn.disabled = true;
    /* off the working list at once — Management decides now; a denial clears the flag on their
       side and the listing comes back on its own */
    tkWaitSet(id, 'mgmt');
    tkRepaint();
    toast('Rejection requested \u2713 \u2014 off your list, with Management.');
    api('listerRejectRequest', { task_id: id, reason: reason }).then(function () {
      toast('Sent to Management \u2014 they approve or deny the rejection.');
      tkLoadTasks();
    })['catch'](function (err) {
      var msg = String((err && err.message) || '');
      if (!TK_SLOW_RE.test(msg)) { tkWaitClear(id); tkRepaint(); toast('NOT sent \u2014 ' + msg); return; }
      toast('The server is slow \u2014 checking the sheet itself\u2026');
      setTimeout(function () { tkFlagSettle(id, 'rejreq', 1); }, 6000);
    });
  }

  /* Did the send-back land? Ask THE SHEET, never the engine's copy — actionMyTasks_ reads the tab
     itself, so the flag it reports is the truth within a second of the write. Absent means it moved
     on; the wanted flag means it landed; anything else puts the listing straight back on the board
     with its reason, rather than leaving the lister to find out tomorrow. */
  function tkFlagSettle(id, want, attempt) {
    var ask = (typeof apiViaSheet === 'function') ? apiViaSheet('myTasks', {}) : api('myTasks', {});
    ask.then(function (d) {
      var mine = (d && (d.tasks || d.listings)) || (Array.isArray(d) ? d : []) || [];
      var seen = false, landed = false;
      for (var k = 0; k < mine.length; k++) {
        var tt = mine[k] || {};
        if (tkStr(tt.task_id) !== tkStr(id)) { continue; }
        seen = true;
        var fl = tkFlag(tt);
        if (fl && fl.flag === want) { landed = true; }
        break;
      }
      if (!seen || landed) { toast('Sent \u2713 \u2014 it went through despite the slow server.'); }
      else {
        tkWaitClear(id); tkRepaint();
        toast('It did not go through \u2014 the listing is back on your list, please send it again.');
      }
      tkLoadTasks();
    })['catch'](function () {
      if (attempt < 2) { setTimeout(function () { tkFlagSettle(id, want, attempt + 1); }, 20000); return; }
      toast('Could not reach the sheet to confirm \u2014 it is off your list, and comes back by itself if it never landed.');
    });
  }

  function tkSendDraft(box, id, btn) {
    var l = tkPick(box, 'data-ldraft-link', id), n = tkPick(box, 'data-ldraft-note', id);
    var link = l ? tkStr(l.value) : '';
    if (!safeUrl(link)) { toast('Paste the eBay draft link (it must start with http/https).'); if (l) { l.focus(); } return; }
    btn.disabled = true;
    var note = n ? tkStr(n.value) : '';
    /* off the list at once — the lister is finished with it, whatever the sheet takes to agree */
    tkSentSet(id);
    tkRepaint();
    toast('Handed to go-live \u2713 \u2014 off your list.');
    api('listerDraft', { task_id: id, draft_link: link, note: note }).then(function (res) {
      toast('Handed to ' + (tkStr(res && res.assigned_to_name) || 'go-live') + ' \u2713 \u2014 the draft is on their desk.');
      tkLoadTasks();
    })['catch'](function (err) {
      var msg = String((err && err.message) || '');
      /* a real refusal is an answer: the draft comes back with the reason on it */
      if (!/overloaded|timeout|did not answer|taking long|aborted|busy|request failed|unexpected token|failed to fetch|networkerror/i.test(msg)) {
        tkSentClear(id); tkRepaint();
        toast('Not handed off \u2014 ' + msg);
        return;
      }
      /* slow, not broken: Apps Script almost always finishes the write after the browser gives up.
         Ask the SHEET whether it landed — never the engine's copy, which is what used to lie here. */
      toast('The server is slow \u2014 checking the sheet itself\u2026');
      setTimeout(function () { tkDraftSettle(id, 1); }, 6000);
    });
  }

  /* Did the hand-off land? actionMyTasks_ reads the TASKS tab and returns ONLY what is still
     assigned to this person, so a task that is absent (or now carries its draft flag) has moved on.
     Two tries, because one slow minute should not put a draft back on a lister's list by mistake. */
  function tkDraftSettle(id, attempt) {
    var ask = (typeof apiViaSheet === 'function') ? apiViaSheet('myTasks', {}) : api('myTasks', {});
    ask.then(function (d) {
      var mine = (d && (d.tasks || d.listings)) || (Array.isArray(d) ? d : []) || [];
      var stuck = false;
      for (var k = 0; k < mine.length; k++) {
        var tt = mine[k] || {};
        if (tkStr(tt.task_id) !== tkStr(id)) { continue; }
        var fl = tkFlag(tt);
        if (tkStr(tt.status) !== TK_COMPLETED && !(fl && fl.flag === 'draft')) { stuck = true; }
        break;
      }
      if (stuck) {
        tkSentClear(id); tkRepaint();
        toast('It did not go through \u2014 the draft is back on your list, please send it again.');
      } else {
        toast('Handed to go-live \u2713 \u2014 it went through despite the slow server.');
      }
      tkLoadTasks();
    })['catch'](function () {
      if (attempt < 2) { setTimeout(function () { tkDraftSettle(id, attempt + 1); }, 20000); return; }
      toast('Could not reach the sheet to confirm \u2014 it is off your list, and comes back by itself if it never landed.');
    });
  }

  // ============================== PENDING APPROVALS ==============================
  VIEWS.approvals = {
    label: 'Pending approvals',
    icon: '<path d="M12 3 5 6.2v5c0 4.4 3 8.2 7 9.3 4-1.1 7-4.9 7-9.3v-5z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
    roles: TK_APPROVE_ROLES,
    order: 25,
    badge: function () { return (STATE.counts && STATE.counts.approvals) || 0; },
    render: function () {
      return '<div class="hgroup enter d1"><h1>Pending approvals</h1>' +
          '<span class="sub">Nothing counts for anyone until you decide · oldest first</span>' +
          '<button class="minibtn" id="apRefresh" style="margin-left:auto">Refresh</button>' +
        '</div>' +
        '<div class="card enter d2"><div class="hd">Waiting on you ' +
          '<span class="hint">Approve completes the task · Return needs a comment</span></div>' +
          '<div class="bd" id="apBody"><div class="spinner"></div></div>' +
        '</div>';
    },
    init: function () {
      $('apRefresh').onclick = tkLoadApprovals;
      tkLoadApprovals();
      api('myTasks').then(function (d) {
        var tasks = (d && d.tasks) || [], open = 0, i;
        for (i = 0; i < tasks.length; i++) { if (tkHas(TK_OPEN, tkStr(tasks[i].status))) { open++; } }
        tkCount('tasks', open);
      }).catch(function () {});
    }
  };

  function tkLoadApprovals() {
    var box = $('apBody');
    if (!box) { return; }
    api('pendingApprovals').then(function (d) {
      var tasks = (d && d.tasks) || [];
      tkCount('approvals', tasks.length);
      if (!tasks.length) {
        box.innerHTML = '<div class="tk-empty">Nothing is waiting on your approval.<span>The queue is clear — thank you for keeping it moving.</span></div>';
        return;
      }
      box.innerHTML = tasks.map(tkApprovalCard).join('');
      tkWireApprovals(box);
    }).catch(function (e) {
      box.innerHTML = '<div class="tk-empty">The approval queue could not be loaded just now.<span>' + esc(e.message) + '</span>' +
        '<button class="minibtn" id="apRetry" style="margin-top:10px">Try again</button></div>';
      var r = $('apRetry'); if (r) { r.onclick = tkLoadApprovals; }
    });
  }

  function tkApprovalCard(t) {
    var id = tkStr(t.task_id);
    var lag = Number(t.approval_lag_min);
    var lagCls = 'pill tk-lag' + (lag >= 720 ? ' tk-b' : (lag >= 120 ? ' tk-w' : ''));   // 12h = the escalation mark
    var note = tkStr(t.submission_note);
    var details = tkStr(t.details);
    var mins = Number(t.time_taken_min) || 0;

    return '<div class="tk-ap">' +
      '<div class="tk-ap-h"><span class="tk-title">' + esc(tkStr(t.title)) + '</span>' +
        '<span class="tk-meta">' + esc(tkStr(t.type)) + '</span>' +
        (isNaN(lag) ? '' : '<span class="' + lagCls + '">Waiting ' + esc(tkMins(lag)) + '</span>') + '</div>' +
      '<div class="tl-row"><span class="k">From</span><b>' + esc(tkStr(t.assigned_to)) + '</b></div>' +
      '<div class="tl-row"><span class="k">Account</span><b>' + (tkStr(t.account) ? esc(tkStr(t.account)) : '—') + '</b></div>' +
      '<div class="tl-row"><span class="k">Item ID</span><span class="mono">' + (tkStr(t.item_id) ? esc(tkStr(t.item_id)) : '—') + '</span></div>' +
      '<div class="tl-row"><span class="k">Deadline</span>' + tkDueCell(t) + '</div>' +
      '<div class="tl-row"><span class="k">Submitted</span><span class="num">' + esc(tkWhen(t.submitted_at)) + '</span></div>' +
      (mins ? '<div class="tl-row"><span class="k">Time taken</span><span class="num">' + esc(tkMins(mins)) + '</span></div>' : '') +
      (details ? '<div class="tk-box tk-det"><div class="k">Task details</div><div class="tk-txt">' + tkDetailsHtml(details) + '</div></div>' : '') +
      '<div class="tk-box tk-note"><div class="k">Submission note</div><div class="tk-txt">' + tkText(note) + '</div></div>' +
      '<div class="field" style="margin-top:12px"><label>Comment (required to return)</label>' +
        '<textarea class="tk-ta" data-cmt="' + tkAttr(id) + '" placeholder="What must be fixed before this can be approved"></textarea></div>' +
      '<div class="tk-btns"><button class="btn-gold" data-ap="approve" data-id="' + tkAttr(id) + '">Approve</button>' +
        '<button class="minibtn" data-ap="return" data-id="' + tkAttr(id) + '">Return</button></div>' +
    '</div>';
  }

  function tkWireApprovals(box) {
    var btns = box.querySelectorAll('button[data-ap]'), i;
    for (i = 0; i < btns.length; i++) {
      (function (b) {
        b.onclick = function () { tkDecide(box, b.getAttribute('data-ap'), b.getAttribute('data-id'), b); };
      })(btns[i]);
    }
  }

  function tkDecide(box, act, id, btn) {
    if (act === 'approve') {
      btn.disabled = true;
      api('approveTask', { task_id: id }).then(function () { toast('Approved — it counts now.'); tkLoadApprovals(); })
        .catch(function (e) { btn.disabled = false; toast('Not approved: ' + e.message); });
      return;
    }
    var ta = tkPick(box, 'data-cmt', id);
    var comment = ta ? tkStr(ta.value) : '';
    if (!comment) { toast('A comment is mandatory when returning a task.'); if (ta) { ta.focus(); } return; }
    btn.disabled = true;
    api('returnTask', { task_id: id, comment: comment })
      .then(function () { toast('Returned with your comment.'); tkLoadApprovals(); })
      .catch(function (e) { btn.disabled = false; toast('Not returned: ' + e.message); });
  }

})();

/** Phase 4 — HUNTING: submission, the hunter's calculator, and the management approval gate
 * (§8.1 · §8 pipeline · §4.2 · §14 · §26.1). A hunter submits the 33-column form; Management
 * or the Ops Head approve it with an account, a lister, an advertising type and a PKT deadline,
 * and that decision creates the listing_new task carrying ONLY the §8.2 limited 21 columns.
 *
 * REALITY WINS over §8.1 on the Approval Status vocabulary. The live dropdown holds SEVEN
 * values, six of them misspelled or trailing-spaced: 'LISITING APPROVED', 'APRROVED',
 * 'NOT APRROVED', 'Selected', 'Not Selected ', 'Already Tested ', 'Already on Account '.
 * The portal READS all seven tolerantly (trimmed, case-folded, whitespace-collapsed) and WRITES
 * only the canonical 'APPROVED' / 'NOT APPROVED' of §8.1. The raw cell text always travels back
 * as approval_status_raw, so a folded value ('Already Tested ') never loses its real meaning.
 *
 * Our Profit and ROI carry NO formula in the live sheet — every value there is typed by hand —
 * so the portal computes both through Brain.gs and writes numbers. The orphan 34th header
 * 'Campaign category' at BE1 belongs to no data row and is neither read nor written. */

// ---------- status vocabulary ----------
const HUNT_APPROVED = 'APPROVED';                 // §8.1 canonical — the only spellings we write
const HUNT_NOT_APPROVED = 'NOT APPROVED';
const HUNT_PENDING = '';                          // undecided: the live sheet leaves the cell blank
const HUNT_DECISIONS = [HUNT_APPROVED, HUNT_NOT_APPROVED];
/* R7 (Hasib): a third road between approve and reject — the manager sends the hunt BACK with
 * what is missing; the hunter edits it (reviseHunt) and it re-enters the queue as pending. */
const HUNT_REVISION = 'REVISION REQUIRED';

/** Every value the live column B can hold, folded to the two canonical outcomes. 'Already
 * Tested'/'Already on Account' are dispositions, not approvals — they fold to NOT APPROVED for
 * the pipeline gate while approval_status_raw keeps the reason the sheet actually recorded. */
const HUNT_STATUS_READ_MAP = {
  'APPROVED': HUNT_APPROVED,
  'APRROVED': HUNT_APPROVED,
  'LISITING APPROVED': HUNT_APPROVED,
  'LISTING APPROVED': HUNT_APPROVED,
  'SELECTED': HUNT_APPROVED,
  'NOT APPROVED': HUNT_NOT_APPROVED,
  'NOT APRROVED': HUNT_NOT_APPROVED,
  'NOT SELECTED': HUNT_NOT_APPROVED,
  'REVISION REQUIRED': 'REVISION REQUIRED',
  'REVISION': 'REVISION REQUIRED',
  'REVISE': 'REVISION REQUIRED',
  'ALREADY TESTED': HUNT_NOT_APPROVED,
  'ALREADY ON ACCOUNT': HUNT_NOT_APPROVED,
};

// ---------- the 33 columns, by the names Config.gs uses in HUNTING_COLS ----------
const HC_SELECTED_BY = 'Selected By';
const HC_APPROVAL = 'Approval Status';
const HC_COMMENTS = 'Comments';                   // column C — where the live sheet keeps review notes
const HC_DATE_ADDED = 'Date Added';
const HC_ACCOUNT = 'Account Selected';
const HC_LISTING_STATUS = 'Listing Status';
const HC_KEYWORD = 'Main Keyword Terapeak link';
const HC_SUPPLIER_1 = 'Product Link 1 Main supplier';
const HC_TITLE = 'Title';
const HC_IMAGE = 'IMAGE';                         // column S = =IMAGE(R{n}); never written by the portal
const HC_CATEGORY = 'Category';
const HC_SOURCE_PRICE = 'Source Price';
const HC_CALC_PRICE = 'E-Bey Caluclator + £4';    // the sheet's own misspelling — the intended sell price
const HC_CPC = 'CPC Selling Chance';
const HC_TOP_THREE = 'TOP THREE SALES';
const HC_KEYWORD_COMPETITORS = 'Total Competitors on main keyword';
const HC_PROFIT = 'Our Profit';
const HC_ROI = 'ROI';
const HC_COMMENT = 'Comment';                     // column AG — the hunter's own note

/** Columns the form may never set: the decision belongs to Management, the profit pair belongs
 * to Brain.gs, and Selected By / Date Added / IMAGE are stamped by the portal. */
const HUNT_PORTAL_OWNED = [HC_SELECTED_BY, HC_APPROVAL, HC_COMMENTS, HC_DATE_ADDED, HC_ACCOUNT,
  HC_LISTING_STATUS, HC_IMAGE, HC_PROFIT, HC_ROI];
const HUNT_REQUIRED = [HC_TITLE, HC_KEYWORD, HC_SUPPLIER_1, HC_SOURCE_PRICE, HC_CALC_PRICE];
/* 25 Sept (owner): "it is compulsory to add all the data other than Temu link" for New and
   Seasonal items; only a Duplicated item may travel light (the five core fields above). The
   hunter's own Comment and the CPC choice stay optional — the CPC type is Management's call at
   approval, and always was. */
/* 19 Dec 2026 (owner): Zik Analytics retired — no longer part of the full set */
const HUNT_FULL_SET = [HC_KEYWORD, HC_TITLE, HC_CATEGORY, 'Terapeak overview', 'Terapeak Second Page',
  'Image Link of avg sold price', HC_KEYWORD_COMPETITORS, 'Sell Through',
  'Sold Unit ANALYSIS', 'Price Range ANALYSIS', HC_TOP_THREE, 'Ebay Link', 'Prime Competitor Selling Price',
  'High Price Link', 'Competitor High Selling Price', 'Competitors', HC_SUPPLIER_1, 'Product Link 2',
  'Product Link 3', HC_SOURCE_PRICE, HC_CALC_PRICE, 'Image Link', 'DESCRIPTION'];
// RL-6 column ownership: the only HUNTING_DB columns written after a submission lands.
const HUNT_DECISION_COLS = [HC_APPROVAL, HC_COMMENTS, HC_ACCOUNT, HC_LISTING_STATUS, HC_CPC];

/** The 33 headers as the live workbook spells them, index-aligned with HUNTING_COLS. The Portal
 * DB uses the cleaned names; the business sheet gets its own trailing spaces, embedded newlines
 * and typos back, because SheetBridge addresses columns by header and never creates one. */
/* Hunting sheet v3 (20 Aug): 'Ebay Link ' became 'Prime Ebay Link ', the price column dropped
 * its famous misspelling for 'Selling Price ', and five columns arrived (Comments given by,
 * High Price Link, both competitor prices, Campaign category). The Portal DB keeps its old
 * column names — this list is index-aligned with HUNTING_COLS, so only the SHEET spellings and
 * the appended pairs change. */
const HUNT_SHEET_HEADERS = ['Selected By ', 'Approval Status', 'Comments', 'Date Added ',
  'Account Selected', 'Listing Status', 'Seasonal', 'Main Keyword Terapeak link ',
  'Image Link of avg sold price ', 'Image Link of Zik analytics', 'Terapeak overview', 'Temu Link',
  'Product Link 1 Main supplier\n\n\nAdded in supplier sheet', 'Product Link 2\n\n', 'Product Link 3',
  'Prime Ebay Link ', 'Title', 'Image Link ', 'IMAGE ', 'DESCRIPTION', 'Category', 'Source Price',
  'Selling Price ', 'CPC Selling Chance', 'Sell Through', 'Competitors', 'TOP THREE SALES ',
  "Total Competitors on main keyword's search bar", 'Price Range ANALYSIS', 'Sold Unit  ANALYSIS   ',
  'Our Profit', 'ROI', 'Comment',
  'Comments given by ', 'High Price Link', 'Prime Competitor Selling Price',
  'Competitor High  Selling Price', 'Campaign category', 'Terapeak Second Page'];
const HUNT_SHEET_TABS = ['Main Sheet'];
// 'IMAGE ' is the workbook's only formula column — writing it would delete =IMAGE(R{n}).
const HUNT_MIRROR_WHITELIST = HUNT_SHEET_HEADERS.filter(function (h) { return h !== 'IMAGE '; });

/** §8.2 — the lister's 21 columns, keyed by the live 'UMAR- Selected Listing' header spellings,
 * paired with the hunting column each one is filled from. No profit, no ROI, no analysis. */
const HUNT_LIMITED_MAP = [
  ['Listing Update', null], ['Selected Date', HC_DATE_ADDED], ['Seasonal', 'Seasonal'],
  ['Main Keyword Terapeak link ', HC_KEYWORD], ['Image Link of avg sold price ', 'Image Link of avg sold price'],
  ['Image Link of Zik analytics', null], ['Terapeak overview', 'Terapeak overview'],
  ['Temu Link', 'Temu Link'], ['Product Link 1 Main supplier\n\n\nAdded in supplier sheet', HC_SUPPLIER_1],
  ['Product Link 2\n\n', 'Product Link 2'], ['Product Link 3', 'Product Link 3'], ['Ebay Link ', 'Ebay Link'],
  ['Title', HC_TITLE], ['Image Link ', 'Image Link'], ['IMAGE ', null], ['DESCRIPTION', 'DESCRIPTION'],
  ['Category', HC_CATEGORY], ['Source Price', HC_SOURCE_PRICE], ['E-Bey Caluclator + £4', HC_CALC_PRICE],
  ['CPC Selling Chance', HC_CPC], ['CPC Update For Zain', null],
];
const HUNT_CENTRAL_TABS = ['UMAR- Selected Listing', 'Selected Listing'];
const HUNT_LISTER_WHITELIST = HUNT_LIMITED_MAP.map(function (p) { return p[0]; })
  .filter(function (h) { return h !== 'IMAGE '; });      // col O = =IMAGE(N{n})

// Dropdown values verbatim from the live sheet, header-echo placeholders excluded — those are
// pseudo-placeholders the sheet uses as a prompt, not decisions (they appear as data 48 times).
/* 26 Aug (owner): "Hunting will be of two types — seasonal item or consistent item. He will
   select at the start of the item." Stored in the existing 'Seasonal' column; approvals split by
   it into a Seasonal tray and a Consistent tray. Required at submit so nothing lands untyped. */
/* 25 Sept (owner): "make three departments — New items, Duplicated items, Seasonal items". The
   same column carries all three: Consistent IS the New-item department (its historical name),
   Duplicated is an item already live on one of our accounts being copied to another. */
const HUNT_KINDS = ['Seasonal', 'Consistent', 'Duplicated'];
const HC_KIND = 'Seasonal';
function huntKind_(value, required) {
  const s = String(value === null || value === undefined ? '' : value).trim();
  if (!s) { if (required) throw new Error(SAFE_ERROR_PREFIX + 'choose the hunting department: New (Consistent), Seasonal or Duplicated'); return ''; }
  for (let i = 0; i < HUNT_KINDS.length; i++) {
    if (huntNormKey_(HUNT_KINDS[i]) === huntNormKey_(s)) return HUNT_KINDS[i];
  }
  throw new Error(SAFE_ERROR_PREFIX + 'the item type must be Consistent (new), Seasonal or Duplicated');
}
const HUNT_ADVERTISING_TYPES = ['General Dynamic', '75% Low DYN', '80% Medium DYN', '85% Medium DYN',
  '90% High CPC LOW', '95% High  CPC PRO', '100 % Strong ', 'General 10%', 'General 5%'];
const HUNT_CPC_PLACEHOLDER = 'CPC Selling Chance';
const HUNT_ACCOUNT_PLACEHOLDER = 'SELECTED ACCOUNTS';
const HUNT_LISTING_PENDING = 'Pending ';                 // column F dropdown, trailing space included

/** Reality over §4.1: the live 'Selected By' dropdown is Wahab · Noman · Fasieh · Irfan — two
 * Order Processors and the Ops Head hunt alongside the Product Hunter, and Yousaf (Team Lead)
 * hunts half-time per §4.1. All of them submit; nobody else does. */
const HUNT_SUBMIT_ROLES = ['Product Hunter', 'Team Lead', 'Ops Head', 'Management', 'Order Processor'];
const HUNT_QUEUE_ROLES = ['Management', 'Ops Head', 'Team Lead'];   // §4.3 — Team Lead views, never decides
const HUNT_LISTER_ROLES = ['Item Lister', 'Listing Manager', 'Team Lead'];

// §26.1 hunting criteria, thresholds and rule text verbatim from the Do's & Don'ts workbook.
const HUNT_CRITERIA = {
  general: {
    label: 'General campaign',
    competitorsMax: 20000,
    competitorsRule: 'Low competition with high sales — No more than 20,000 competitors on ebay of primary keyword',
    minPrice: 5,
    priceRule: 'Price should be min 5 pounds for general campaign',
    topThreeMin: 100,
    topThreeRule: 'Top 3 sellers on terapeak have sold more than 100 units in last 30 days',
  },
  priority: {
    label: 'Priority campaign',
    competitorsMax: 100000,
    competitorsRule: 'Item should be high selling on ebay and should give us consistent sales to all the competitors present on ebay — No More than 100,000 competitors on eBay',
    minPrice: 8,
    priceRule: 'Item price should be minimum 8 pounds',
    topThreeMin: 200,
    topThreeRule: 'Top 3 sellers on terapeak sold more than 200 units in last 30 days',
  },
};

const HUNT_MAX_CELL = 5000;
const HUNT_MAX_COMMENT = 2000;

// ---------- submission ----------
function actionSubmitHunt_(payload, ctx) {
  if (HUNT_SUBMIT_ROLES.indexOf(ctx.user.role) < 0 && !isMgmt_(ctx.user.role, ctx.ident.email)) {
    throw new Error('this role does not submit hunts');
  }

  /* Write-path shadow (Phase 1 / WO-2, parity: parity/hunt-submit.md): rehearse this exact submit on
     the ENGINE — it re-runs the §3 validation + §4 dup-check against the hunt_rows mirror and records
     the verdict it WOULD have produced, writing NOTHING else (no sheet, no task, no notification).
     Placed first so a submission the old path is about to reject is still shadowed. Best-effort and
     gated by config; the old path below is byte-for-byte unchanged. Off unless write_hunt_mode=shadow. */
  try {
    if (getConfig('write_hunt_mode') === 'shadow') {
      enginePost_('shadowHuntSubmit', { columns: (payload && payload.columns) || {},
        shipping: (payload && payload.shipping) || '', override_note: (payload && payload.override_note) || '',
        caller: ctx.ident.email, role: ctx.user.role });
    }
  } catch (e) { /* the shadow can never affect the real submit */ }

  const cols = huntColumnsFromPayload_(payload);
  HUNT_REQUIRED.forEach(function (c) {
    if (String(cols[c] || '').trim() === '') throw new Error('required field missing: ' + c);
  });
  // Both price fields are typed as free text in the live sheet ('3.02 - 3.30'), but a value with
  // no digit at all is not a price and would silently cost the calculator its only inputs.
  if (huntFirstNumber_(cols[HC_CALC_PRICE]) === null) throw new Error('a numeric price is required: ' + HC_CALC_PRICE);
  if (huntFirstNumber_(cols[HC_SOURCE_PRICE]) === null) throw new Error('a numeric price is required: ' + HC_SOURCE_PRICE);
  cols[HC_KIND] = huntKind_(cols[HC_KIND], true);   // the department — required at submit

  /* 25 Sept (owner): New (Consistent) and Seasonal items carry the FULL research set — every
     field except the Temu link; Duplicated items may skip. Management with an override note can
     still push a partial row through (the same override that clears a duplicate). */
  if (cols[HC_KIND] !== 'Duplicated' &&
      !(String(payload.override_note || '').trim() && isMgmt_(ctx.user.role, ctx.ident.email))) {
    const fsMissing = HUNT_FULL_SET.filter(function (c) { return String(cols[c] || '').trim() === ''; });
    if (fsMissing.length) {
      throw new Error(SAFE_ERROR_PREFIX + 'a ' + (cols[HC_KIND] === 'Seasonal' ? 'Seasonal' : 'New') +
        ' item needs the full research — still empty: ' + fsMissing.slice(0, 5).join(', ') +
        (fsMissing.length > 5 ? ' + ' + (fsMissing.length - 5) + ' more' : '') +
        '. Only the Temu link is optional; a Duplicated item may travel light.');
    }
  }

  /* TRUTH v2 WO-11 §4: the duplicate check runs AT SUBMIT on the ali item ids of every supplier
     link. A duplicate blocks the hunt unless Management overrides with a note — logged. */
  var dupHit = null;
  (function () {
    var mine = HUNT_DUP_SUPPLIER_COLS.map(function (c) { return huntAliItemId_(huntResolveShortLink_(cols[c])); })
      .filter(Boolean);
    if (!mine.length) return;
    /* 13 Sept (owner: "make the speed fast"): the dup-check read EVERY column of every hunt ever
       submitted (≈40 columns × all rows, 4–6 s) to compare three link columns. Read only the
       columns the verdict needs; the hit carries exactly the fields the branches below use. */
    huntDupScan_(mine, function (rec) { dupHit = rec; });
  })();
  if (dupHit) {
    var dupOwn = normalizeEmail(dupHit.hunter_email) === normalizeEmail(ctx.ident.email);
    var dupStatus = String(dupHit.approval_status || HUNT_PENDING);
    var dupInFlight = dupStatus === HUNT_PENDING || dupStatus === HUNT_REVISION;
    /* The hunter is re-submitting a product they ALREADY have IN FLIGHT — still pending, or sent
       back to them for revision. That is not a new duplicate against someone else; it is a REVISION
       of their own hunt, whether they clicked "Revise" first or just re-entered the product from
       scratch (or the browser retried a lost response). Apply the edit to that existing hunt —
       exactly what reviseHunt does — and put it back in the queue, instead of walling them with
       "already hunted by <themselves>". This subsumes the old <15-minute lost-response retry: an
       identical re-submit simply re-writes the same fields. (owner, 9 Sept — Irfan: "revise item →
       item duplication error"; and 6 Sept — "not submitted, data comes back, retry says duplicated".) */
    if (dupOwn && dupInFlight) {
      payload.hunt_id = String(dupHit.hunt_id || '');
      return actionReviseHunt_(payload, ctx);
    }
    /* A genuine duplicate — the same product already hunted by someone else, or one of this
       hunter's OWN already-decided hunts. Blocked unless Management overrides with a note. */
    var note = String(payload.override_note || '').trim();
    var mgmt = isMgmt_(ctx.user.role, ctx.ident.email);
    if (!(note && mgmt)) {
      throw new Error(SAFE_ERROR_PREFIX + 'duplicate product — already hunted by ' +
        String(dupHit.hunter_email || '').split('@')[0] + ' (' + dupStatus + ', ' +
        (String(dupHit[HC_DATE_ADDED] || '') || 'earlier') + ', ' + String(dupHit.hunt_id || '') + '). ' +
        'Management can override with a note.');
    }
    logActivity_(ctx.ident.email, 'HUNT_DUP_OVERRIDE', 'all', String(dupHit.hunt_id || ''), '',
      ('override: ' + note).slice(0, 160));
  }

  const advertising = huntAdvertisingType_(cols[HC_CPC], false);
  cols[HC_CPC] = advertising;
  cols[HC_SELECTED_BY] = String(ctx.user.name || ctx.ident.email).slice(0, 200);
  cols[HC_DATE_ADDED] = huntPktDate_();
  cols[HC_APPROVAL] = HUNT_PENDING;
  cols[HC_COMMENTS] = '';
  cols[HC_ACCOUNT] = '';                 // §8: the account is chosen by Management at approval
  cols[HC_LISTING_STATUS] = '';
  cols[HC_IMAGE] = '';

  // No account is picked yet, so the fee map falls back to DEFAULT — the projection is a
  // hunting-stage estimate, recomputed against the real account's ⚙ Config once one is chosen.
  const calc = huntCalculate_(cols, payload.shipping);
  cols[HC_PROFIT] = calc.profit === null ? '' : calc.profit;
  cols[HC_ROI] = calc.roi === null ? '' : calc.roi;

  const huntId = 'H' + Utilities.getUuid().slice(0, 8);
  const stamp = now_();
  let subRec = null;
  // Overload fix: a fresh-id appendRow needs no mutex (appends never collide, the id is a UUID
  // slice, and the dup-check above never was inside this lock anyway). Hunters no longer queue
  // behind every other write in the portal to submit.
  {
    const sh = huntSheet_();
    const head = huntHeaders_(sh);
    const row = head.map(function (h) {
      if (h === 'hunt_id') return huntId;
      if (h === 'hunter_email') return ctx.ident.email;
      if (h === 'ts') return stamp;
      return Object.prototype.hasOwnProperty.call(cols, h) ? cols[h] : '';
    });
    sh.appendRow(row);
    huntTouch_();
    subRec = {}; head.forEach(function (h, i) { subRec[h] = row[i]; });
  }

  const flags = huntCriteriaFlags_(cols);

  /* 3 Sept (owner: "still not saving for Irfan"): the portal reads the D1 mirror, so push THIS
     hunt across the instant it lands — a hunter MUST see their own submission at once. The
     15-min sweep was too slow: a hunter who cannot see their save re-enters the same product and
     hits the duplicate block, which reads as "it errors / won't save". ONE cheap call, mirror-
     FIRST, before the slow human-facing sheets, so a slow tail can never hide the save. */
  if (subRec) {
    subRec.approval_status = HUNT_PENDING;
    subRec.hunter_name = String(ctx.user.name || '');
    subRec.criteria_flags = flags;
    huntMirrorPush_(subRec);
  }

  logActivity_(ctx.ident.email, 'SUBMIT_HUNT', huntId, '', String(cols[HC_TITLE]).slice(0, 200),
    'source ' + cols[HC_SOURCE_PRICE] + ' · price ' + cols[HC_CALC_PRICE] + ' · profit ' + cols[HC_PROFIT]);

  /* The row is IN — everything from here is best-effort tail work. None of it may throw, or the
     hunter is told "request failed" over a save that landed (9 Sept, Irfan). */
  try {
    notifyManagement_('Hunt submitted',
      ctx.user.name + ' submitted "' + String(cols[HC_TITLE]).slice(0, 120) + '" for review' +
      (flags.length ? ' — ' + flags.length + ' criteria flag(s)' : ''), 'hunt:' + huntId);
  } catch (e) { logActivity_('system', 'NOTIFY_FAIL', 'submitHunt', '', '', String(e && e.message || e).slice(0, 120)); }

  const mirror = huntMirrorAppend_(cols, ctx.ident.email);
  /* The backup-workbook copy is left to huntBackupSync (the 5-min reconciler, which rebuilds
   * every tray from HUNTING_DB) — opening that second spreadsheet inline was a slow op in the
   * submit path and bought nothing the reconciler does not already guarantee. */
  return {
    hunt_id: huntId,
    approval_status: HUNT_PENDING,
    submitted_at: stamp,
    calculator: calc.detail,          // §4.2 exception: the hunter's own projected profit
    criteria_flags: flags,
    mirror: mirror,
  };
}

// ---------- the hunter's own list (§4.2) ----------
/** Own submissions only. The record keeps Our Profit / ROI because they are this hunter's OWN
 * calculator output — the one profit figure §4.2 grants a hunter — so it is deliberately not
 * passed through stripForRole_, which would delete exactly that. No other hunter's row, and no
 * live account profit, is ever reachable from here. */
function actionMyHunts_(payload, ctx) {
  const me = normalizeEmail(ctx.ident.email);
  const want = huntStatusFilter_(payload.status);
  const rows = [];
  readTab_('HUNTING_DB').forEach(function (r) {
    if (normalizeEmail(r.hunter_email) !== me) return;
    const rec = huntRecord_(r);
    if (want !== null && rec.approval_status !== want) return;
    rows.push(rec);
  });
  rows.sort(function (a, b) { return String(b.ts).localeCompare(String(a.ts)); });
  return { hunts: rows, count: rows.length };
}

// ---------- the review queue (§8) ----------
function actionHuntQueue_(payload, ctx) {
  if (HUNT_QUEUE_ROLES.indexOf(ctx.user.role) < 0 && !isMgmt_(ctx.user.role, ctx.ident.email)) {
    throw authErr_('not a hunt reviewer', ctx.ident.email);
  }
  const want = payload.status === undefined ? HUNT_PENDING : huntStatusFilter_(payload.status);
  const names = {};
  readTab_('USERS').forEach(function (u) { names[normalizeEmail(u.email)] = String(u.name || u.email); });

  const rows = [];
  readTab_('HUNTING_DB').forEach(function (r) {
    const rec = huntRecord_(r);
    if (want !== null && rec.approval_status !== want) return;
    rec.hunter_name = names[normalizeEmail(rec.hunter_email)] || String(rec.hunter_email || '');
    rows.push(rec);
  });
  rows.sort(function (a, b) { return String(a.ts).localeCompare(String(b.ts)); });   // oldest waits longest
  /* 30 Aug (owner): "number of daily approved listings in hunt approvals" — an approved hunt
     creates its listing_new task in the same breath, so today's listing_new tasks ARE today's
     approvals. */
  let approvedToday = 0;
  const todayPkt = Utilities.formatDate(new Date(), 'Asia/Karachi', 'yyyy-MM-dd');
  readTab_('TASKS').forEach(function (t) {
    if (String(t.type) !== 'listing_new') return;
    if (String(taskPktIso_(t.created_at)).slice(0, 10) === todayPkt) approvedToday++;
  });

  return { approved_today: approvedToday,
    hunts: stripForRole_(rows, ctx.user.role, ctx.ident.email),
    count: rows.length,
    can_decide: isMgmt_(ctx.user.role, ctx.ident.email),
    advertising_types: HUNT_ADVERTISING_TYPES,
    hunt_kinds: HUNT_KINDS,
  };
}

// ---------- the decision (§8 · §14) ----------
/** §4.3: approving hunted products and assigning them is Management (and the Ops Head, §4.4).
 * Team Lead sees the queue and decides nothing. APPROVE needs an account, a lister, an
 * advertising type and a PKT deadline; REJECT needs a comment. */
function actionDecideHunt_(payload, ctx) {
  if (!isMgmt_(ctx.user.role, ctx.ident.email)) throw authErr_('not a hunt approver', ctx.ident.email);

  const decision = huntCanonStatus_(payload.decision);      // tolerant on input, canonical on write
  const comment = String(payload.comment || '').trim().slice(0, HUNT_MAX_COMMENT);

  /* R7: the revision road — the hunt leaves the queue carrying exactly what is missing, and
     reviseHunt brings it back as pending once the hunter fills the gap. */
  if (decision === HUNT_REVISION) {
    if (!comment) throw new Error('say what more is required — the comment carries it to the hunter');
    let rrec = null;
    const rpre = huntFind_(huntSheet_(), payload.hunt_id);   // heavy read outside the lock
    const rlock = LockService.getScriptLock();
    try {
      try { rlock.waitLock(15000); }
      catch (lockErr) { throw new Error(SAFE_ERROR_PREFIX + 'the hunting sheet is busy right now — press Revise again in a moment'); }
      const rsh = huntSheet_();
      const rfound = huntVerify_(rsh, rpre, payload.hunt_id);
      rrec = huntRecord_(rfound.rec);
      if (rrec.approval_status !== HUNT_PENDING) {
        // already in revision = a lost-response retry → idempotent; any other decision = a conflict
        if (String(rrec.approval_status) === String(HUNT_REVISION)) { return { revision: true, hunt_id: rrec.hunt_id, idempotent: true }; }
        throw new Error(SAFE_ERROR_PREFIX + 'this hunt is already ' + String(rrec.approval_status).toLowerCase() + ' — press Refresh on the queue');
      }
      const rpatch = {};
      rpatch[HC_APPROVAL] = HUNT_REVISION;
      rpatch[HC_COMMENTS] = comment;
      huntWrite_(rsh, rfound, rpatch);
    } finally { rlock.releaseLock(); }
    rrec[HC_APPROVAL] = HUNT_REVISION;
    rrec[HC_COMMENTS] = comment;
    rrec.approval_status = HUNT_REVISION;
    huntMirrorPush_(rrec);                         // hunter + reviewers see the revision at once
    if (typeof huntBackupUpsert_ === 'function') {
      huntBackupUpsert_(rrec);                     // stays in the pending tray, carrying its reason
    }
    logActivity_(ctx.ident.email, 'HUNT_REVISION_REQUESTED', rrec.hunt_id, HUNT_PENDING, HUNT_REVISION, comment.slice(0, 200));
    notify_(rrec.hunter_email, 'Revision required',
      '🟡 Your hunt "' + String(rrec[HC_TITLE] || rrec.hunt_id).slice(0, 120) + '" needs more before a decision: ' +
      comment + ' — open Product hunting, press Revise on it, fill the gap and it goes straight back to the queue.',
      'hunt:' + rrec.hunt_id + ':rev');
    // and a real task on the hunter's board to add the revision (owner, 4 Sept), deduped per hunt
    try {
      const hemail = String(rrec.hunter_email || '');
      const dup = !hemail || readTab_('TASKS').some(function (t) {
        return String(t.type || '') === 'hunt_revision' && String(t.details || '').indexOf('hunt:' + rrec.hunt_id) >= 0 && String(t.status || '') !== TASK_STATUS_COMPLETED;
      });
      if (hemail && !dup) {
        const s2 = now_();
        huntAppendTask_({
          task_id: 'T' + Utilities.getUuid().slice(0, 8), type: 'hunt_revision',
          account: String(rrec[HC_ACCOUNT] || ''), item_id: '',
          title: 'hunt_revision — ' + String(rrec[HC_TITLE] || rrec.hunt_id).slice(0, 60),
          details: 'Management sent this hunt back for revision (hunt:' + rrec.hunt_id + '):\n' + comment.slice(0, 800) +
            '\nOpen Product hunting → Revise, fill the gap, and it returns to the queue.',
          assigned_by: ctx.ident.email, assigned_to: hemail, priority: '',
          deadline_pkt: taskPktIso_(new Date(Date.now() + 24 * 3600000)), status: TASK_STATUS_PENDING,
          created_at: s2, updated_at: s2,
        });
      }
    } catch (e) {}
    return { revision: true, hunt_id: rrec.hunt_id };
  }

  if (HUNT_DECISIONS.indexOf(decision) < 0) throw new Error('decision must be APPROVED, NOT APPROVED or REVISION');
  const approving = decision === HUNT_APPROVED;
  if (!approving && !comment) throw new Error('a comment is mandatory when a hunt is not approved');

  /* 22 Oct (owner): approval and lister-assignment are now TWO steps. Approve just approves — the
     account, campaign type, lister and the send itself happen later on the Approved archive
     (huntSendToLister). Backward-compatible: if a caller still passes lister_email (an old frontend
     tab), the listing task is created here exactly as before, so nothing strands mid-transition. */
  const assignNow = approving && String(payload.lister_email || '').trim() !== '';
  let account = '', advertising = '', deadline = '', lister = null, taskId = '';
  if (assignNow) {
    account = huntAccount_(payload.account);
    advertising = huntAdvertisingType_(payload.advertising_type, true);
    deadline = taskPktIso_(payload.deadline_pkt);
    if (!deadline) throw new Error('deadline_pkt required to approve');
    lister = huntResolveLister_(payload.lister_email);      // resolved BEFORE the row is marked
    taskId = 'T' + Utilities.getUuid().slice(0, 8);
  }

  const stamp = now_();
  let rec = null, limited = null, idempotentSame = false;
  const pre = huntFind_(huntSheet_(), payload.hunt_id);      // heavy read outside the lock
  const lock = LockService.getScriptLock();
  try {
    try { lock.waitLock(15000); }
    catch (lockErr) { throw new Error(SAFE_ERROR_PREFIX + 'the hunting sheet is busy right now — press the decision again in a moment (nothing was double-saved)'); }
    const sh = huntSheet_();
    const found = huntVerify_(sh, pre, payload.hunt_id);
    rec = huntRecord_(found.rec);
    if (rec.approval_status !== HUNT_PENDING) {
      /* Already decided. If it is the SAME decision, this is a retry after a LOST RESPONSE (the
         write landed but Apps Script timed out at 25s before the answer got back). We must NOT
         re-write or create a second task — but the reason the approver is retrying is that the queue
         STILL shows this hunt, i.e. the first attempt's engine-mirror push was dropped under load.
         So skip the write path, then re-push the mirror AFTER the lock (below) and return success
         idempotently — the re-click itself heals the queue. A DIFFERENT standing decision is a real
         conflict — say it clearly. (owner, 8 Sept: "not getting approved — request failed / backend
         overloaded".) */
      if (String(rec.approval_status) === String(decision)) idempotentSame = true;
      else throw new Error(SAFE_ERROR_PREFIX + 'this hunt is already ' + String(rec.approval_status).toLowerCase() + ' — press Refresh on the queue');
    }

    if (!idempotentSame) {
      const patch = {};
      patch[HC_APPROVAL] = decision;
      if (comment) patch[HC_COMMENTS] = comment;
      if (approving) {
        patch[HC_LISTING_STATUS] = HUNT_LISTING_PENDING;
        if (assignNow) { patch[HC_ACCOUNT] = account; patch[HC_CPC] = advertising; }
      }
      huntWrite_(sh, found, patch);

      if (assignNow) {
        rec[HC_ACCOUNT] = account;
        rec[HC_CPC] = advertising;
        limited = huntLimitedPayload_(rec);
        // The listing task is written inside this same lock: an approved hunt with no task would
        // strand the item, and TASKS carries no structured payload column, so the §8.2 subset
        // rides in `details` as JSON for the lister screen to render.
        var taskRowOut = {
          task_id: taskId, type: 'listing_new', account: account, item_id: '',
          title: String(rec[HC_TITLE] || '').slice(0, 400),
          details: JSON.stringify({ hunt_id: rec.hunt_id, limited: limited }),
          assigned_by: ctx.ident.email, assigned_to: lister.email,
          deadline_pkt: deadline, status: TASK_STATUS_PENDING, created_at: stamp, updated_at: stamp,
        };
        huntAppendTask_(taskRowOut);
      }
    }
  } finally { lock.releaseLock(); }

  /* 3 Sept: the decision reflects in the portal queue at once (approve removes it, reject moves
     it, the count drops) — the 15-min sweep left reviewers staring at already-decided hunts. This
     runs for a FRESH decision and for an idempotent RETRY alike: a retry means the approver is
     telling us the queue is still wrong (the first attempt's mirror push was dropped under load),
     so re-pushing here is exactly how the re-click heals it. Outside the lock — never a network
     call while the global script lock is held. */
  rec.approval_status = decision;
  huntMirrorPush_(rec);

  if (idempotentSame) {
    return { hunt_id: rec.hunt_id, approval_status: decision, idempotent: true,
      note: 'Already ' + String(decision).toLowerCase() + ' — no duplicate was created.' };
  }
  /* 22 Oct: a new-flow approval (approve-only — no lister assigned) enters the "pending send" set,
     which is what the Approved archive shows. Old-flow approvals (assignNow) never do. */
  if (approving && !assignNow) { try { pendingSendAdd_(rec); } catch (e) {} }

  logActivity_(ctx.ident.email, 'DECIDE_HUNT', rec.hunt_id, HUNT_PENDING, decision,
    assignNow ? account + ' · ' + lister.email + ' · ' + advertising + ' · due ' + deadline + ' · task ' + taskId
      : (approving ? 'approved — pending send to a lister' : comment.slice(0, 200)));

  const title = String(rec[HC_TITLE] || rec.hunt_id).slice(0, 120);
  /* 29 Aug (owner: "products are not getting approved timely"): the three live-workbook mirrors
   * (hunting sheet decision cell, backup workbook, central copy) ran INLINE here — 20-50s per
   * approval once writes went live. They now queue; flushMirrorQueue lands them within the hour
   * from HUNTING_DB's fresh truth. The decision itself is already safe in the portal DB. */
  mirrorEnqueue_('hunt_decision', { hunt_id: rec.hunt_id, approving: approving,
    limited: assignNow ? limited : null, actor: ctx.ident.email });
  const mirror = { ok: true, queued: true };
  let central = { ok: true, queued: approving };
  if (taskId) engineTaskPush_(taskId, (typeof taskRowOut !== 'undefined' && taskRowOut) ? taskRowOut : null);   // the lister's new task on the boards in seconds — no re-read of TASKS

  if (assignNow) {
    notify_(rec.hunter_email, 'Hunt approved',
      '🔵 Your hunt "' + title + '" · ' + account + ' — approved as ' + advertising + '. ' + lister.name +
      ' lists it next; you will see it move through the pipeline.', 'hunt:' + rec.hunt_id);
    notify_(lister.email, 'Task assigned',
      '🔵 New listing task · ' + account + ' — "' + title + '" (' + advertising + '), due ' + deadline +
      ' (Pakistan time). The full product pack is inside the task → open My tasks.', 'task:' + taskId);
  } else if (approving) {
    notify_(rec.hunter_email, 'Hunt approved',
      '🔵 Your hunt "' + title + '" — approved. It is in the Approved archive; management will send it to a lister shortly.',
      'hunt:' + rec.hunt_id);
  } else {
    notify_(rec.hunter_email, 'Hunt not approved',
      '🟠 Your hunt "' + title + '" — not approved. Reason: ' + comment +
      '. Read the reason before hunting the next one; it counts toward your approval rate.', 'hunt:' + rec.hunt_id);
  }

  return {
    hunt_id: rec.hunt_id, approval_status: decision, decided_at: stamp,
    task_id: taskId, assigned_to: assignNow ? lister.email : '', account: account,
    advertising_type: advertising, deadline_pkt: deadline, pending_send: approving && !assignNow,
    mirror: mirror, central_copy: central,
  };
}

// ---------- Portal DB access ----------
function huntSheet_() { return getPortalDb_(false).getSheetByName('HUNTING_DB'); }

function huntHeaders_(sh) {
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h); });
}

function huntFind_(sh, huntId) {
  const id = String(huntId || '').trim();
  if (!id) throw new Error('hunt_id required');
  /* 13 Sept (owner: "make the speed fast"): every hunt action opened with a read of the WHOLE
     HUNTING_DB (every column of every hunt) to locate one row by id. Scan column A, then read
     that one row — the same answer for a fraction of the transfer. */
  const lr = sh.getLastRow();
  if (lr < 2) throw new Error('hunt not found');
  const ids = sh.getRange(2, 1, lr - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) !== id) continue;
    const head = huntHeaders_(sh);
    const rowVals = sh.getRange(i + 2, 1, 1, head.length).getValues()[0];
    const rec = {};
    head.forEach(function (h, c) { rec[h] = rowVals[c]; });
    return { row: i + 2, head: head, rec: rec };
  }
  throw new Error('hunt not found');
}

/** Overload fix (owner, 9 Sept): same shape as taskVerify_ — the full HUNTING_DB read happens
 * before the lock; inside it one row is re-read and the id checked, with the full re-scan only
 * when the row genuinely moved. */
function huntVerify_(sh, pre, huntId) {
  try {
    const rowVals = sh.getRange(pre.row, 1, 1, pre.head.length).getValues()[0];
    if (String(rowVals[0]) === String(huntId || '').trim()) {
      const rec = {};
      pre.head.forEach(function (h, c) { rec[h] = rowVals[c]; });
      return { row: pre.row, head: pre.head, rec: rec };
    }
  } catch (e) {}
  return huntFind_(sh, huntId);
}

/** RL-6: a write to any HUNTING_DB column outside the decision whitelist throws. */
/* allow: the column whitelist for THIS write — defaults to the decision columns (management's
   pen). actionReviseHunt_ passes the hunter-editable set instead: the default walled the hunter's
   own revision — the first typed field (Title, price, a link) threw 'write outside the whitelist',
   the router masked it as "request failed", and EVERY full-form revise died before writing a cell
   (9 Sept, Irfan — and, via the own-resubmit delegation, his "adding an item" too). */
/* 13 Sept: one property write per hunt change lets the 5-minute backup skip its full read. */
function huntTouch_() { try { PropertiesService.getScriptProperties().setProperty('HUNT_DB_TOUCH', String(Date.now())); } catch (e) {} }
function huntWrite_(sh, found, patch, allow) {
  huntTouch_();
  const allowed = allow || HUNT_DECISION_COLS;
  Object.keys(patch).forEach(function (k) {
    if (allowed.indexOf(k) < 0) throw new Error('write outside the HUNTING_DB whitelist: ' + k);
    const c = found.head.indexOf(k);
    if (c < 0) throw new Error('unknown HUNTING_DB column: ' + k);
    sh.getRange(found.row, c + 1).setValue(patch[k]);
  });
}

/** Header-addressed TASKS append so a column added to DB_TABS.TASKS later never lands a value
 * in the wrong place. Called with the hunt lock held — it takes no lock of its own. */
function huntAppendTask_(fields) {
  // paused account (owner) generates no automated hunter tasks either
  if (fields && typeof accountPaused_ === 'function' && accountPaused_(fields.account)) {
    try { logActivity_('system', 'TASK_SKIP_PAUSED', String(fields.item_id || ''), String(fields.account || ''), String(fields.type || 'hunt')); } catch (e) {}
    return;
  }
  const sh = getPortalDb_(false).getSheetByName('TASKS');
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h); });
  const row = head.map(function (h) {
    return Object.prototype.hasOwnProperty.call(fields, h) ? fields[h] : '';
  });
  sh.appendRow(row);
  /* 20 Nov: the row as written, keyed by header — the engine push takes it as the record instead
     of re-reading the whole tab to find it again */
  const rec = {}; head.forEach(function (h, i) { rec[h] = row[i]; });
  return rec;
}

/* 20 Nov: which listing_new task, if any, already holds this hunt — found with the sheet's own text
   search over the details column (server-side, milliseconds at any size) and then confirmed from the
   JSON of only the rows it names, exactly as the old full read decided it. */
function huntTaskHolding_(huntId) {
  huntId = String(huntId || '').trim();
  if (!huntId) return null;
  const sh = getPortalDb_(false).getSheetByName('TASKS');
  const lr = sh.getLastRow();
  if (lr < 2) return null;
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const iType = head.indexOf('type'), iDet = head.indexOf('details'), iId = head.indexOf('task_id'),
        iSt = head.indexOf('status'), iTo = head.indexOf('assigned_to');
  if (iType < 0 || iDet < 0) return null;
  const hits = sh.getRange(2, iDet + 1, lr - 1, 1).createTextFinder(huntId).matchCase(true).findAll();
  for (let i = 0; i < hits.length; i++) {
    const row = sh.getRange(hits[i].getRow(), 1, 1, head.length).getValues()[0];
    if (String(row[iType] || '') !== 'listing_new') continue;
    let hid = '';
    try { hid = String((JSON.parse(String(row[iDet] || '{}')) || {}).hunt_id || ''); } catch (e) {}
    if (hid !== huntId) continue;
    return { task_id: String(row[iId] || ''), status: String(row[iSt] || ''), to: String(row[iTo] || '') };
  }
  return null;
}

// ---------- records ----------
function huntRecord_(r) {
  const rec = {
    hunt_id: String(r.hunt_id || ''),
    hunter_email: String(r.hunter_email || ''),
    ts: huntCellOut_(r.ts),
  };
  HUNTING_COLS.forEach(function (c) { rec[c] = huntCellOut_(r[c]); });
  rec.approval_status_raw = rec[HC_APPROVAL];
  rec.approval_status = huntCanonStatus_(rec[HC_APPROVAL]);
  rec.criteria_flags = huntCriteriaFlags_(rec);
  return rec;
}

function huntCellOut_(v) {
  if (v instanceof Date) return taskPktIso_(v);
  return v === null || v === undefined ? '' : v;
}

/** Folds the seven live spellings (and our own two) to a canonical outcome; anything else, and
 * the header-echo placeholder, reads as undecided rather than as a decision. */
function huntCanonStatus_(raw) {
  const key = String(raw === null || raw === undefined ? '' : raw)
    .replace(/\s+/g, ' ').trim().toUpperCase();
  if (!key) return HUNT_PENDING;
  return HUNT_STATUS_READ_MAP[key] || HUNT_PENDING;
}

function huntStatusFilter_(value) {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const s = String(value).trim();
  if (s.toLowerCase() === 'all') return null;
  if (s.toLowerCase() === 'pending') return HUNT_PENDING;
  const canon = huntCanonStatus_(s);
  if (HUNT_DECISIONS.indexOf(canon) < 0) throw new Error('unknown status filter');
  return canon;
}

// ---------- form intake ----------
let huntColIndex_ = null;
function huntColFor_(key) {
  if (!huntColIndex_) {
    huntColIndex_ = {};
    HUNTING_COLS.forEach(function (c) { huntColIndex_[huntNormKey_(c)] = c; });
  }
  return huntColIndex_[huntNormKey_(key)] || '';
}
function huntNormKey_(s) {
  return String(s === null || s === undefined ? '' : s).toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Accepts payload.columns (or the payload itself) keyed by any spelling of the 33 column names.
 * A portal-owned column arriving with a value is refused rather than ignored — a form that tries
 * to set its own Approval Status or Our Profit is a bug or an attack, not a preference. */
/* ---------- duplicate check (26 Aug, owner) ----------
   "It is necessary for the product hunter to add the AliExpress title. If that item is already in
   the system, or was previously rejected, tell him about the previous record — I don't want my
   hunters finding duplicate products." Read-only. Matches two ways: the AliExpress PRODUCT ID
   pulled from any supplier link (the reliable key - titles drift, ids do not), and a folded-title
   overlap. Returns every prior hunt of the same product with what happened to it, rejected ones
   included, so the hunter sees the history before wasting time on a dead product. */
const HUNT_DUP_SUPPLIER_COLS = [HC_SUPPLIER_1, 'Product Link 2', 'Product Link 3'];
/* Slim duplicate scan: five columns instead of the whole HUNTING_DB. Calls `onHit` with the
 * first hunt whose supplier links carry one of the ali item ids in `mine`. */
function huntDupScan_(mine, onHit) {
  const sh = huntSheet_();
  const lr = sh.getLastRow();
  if (lr < 2) return;
  const head = huntHeaders_(sh);
  const want = ['hunt_id', 'hunter_email', HC_APPROVAL, HC_DATE_ADDED].concat(HUNT_DUP_SUPPLIER_COLS);
  const col = {};
  want.forEach(function (name) { const i = head.indexOf(name); if (i >= 0) col[name] = sh.getRange(2, i + 1, lr - 1, 1).getValues(); });
  const links = HUNT_DUP_SUPPLIER_COLS.filter(function (c) { return col[c]; });
  for (let r = 0; r < lr - 1; r++) {
    for (let k = 0; k < links.length; k++) {
      const id0 = huntAliItemId_(col[links[k]][r][0]);
      if (id0 && mine.indexOf(id0) >= 0) {
        const rec = {};
        want.forEach(function (name) { rec[name] = col[name] ? huntCellOut_(col[name][r][0]) : ''; });
        rec.hunt_id = String(rec.hunt_id || ''); rec.hunter_email = String(rec.hunter_email || '');
        rec.approval_status = String(rec[HC_APPROVAL] || '');
        onHit(rec);
        return;
      }
    }
  }
}

function huntAliItemId_(url) {
  /* 10 Sept (owner: "Irfan adds NEW listings and they land in revised"): the old bare-digits
     fallback matched sku_id/spm/store numbers in the QUERY STRING, so two different products
     from the same seller "matched", the own-in-flight delegation fired, and the new product
     OVERWROTE an older pending hunt as a "(revised)" row. Only a real /item/<id> path names a
     product — anything else is NOT an id. A missed dup is recoverable; a false match eats a hunt. */
  const s = String(url || '');
  const m = s.match(/\/item\/(\d{6,})(?:\.html)?/) || s.match(/\/i\/(\d{6,})(?:\.html)?/);
  return m ? m[1] : '';
}

/* TRUTH v2 WO-11: a.aliexpress.com/_… and s.click.aliexpress short links carry no item id —
   follow the redirect chain (≤3 hops) server-side and parse the real URL. */
function huntResolveShortLink_(url) {
  var u = String(url || '').trim();
  if (!/^https?:\/\/(a\.aliexpress\.com|s\.click\.aliexpress\.com)\//i.test(u)) return u;
  /* 13 Sept: each hop is a live HTTP round-trip (1–3 s) and the same short link is resolved at
     preview AND at submit — remember the answer for six hours. */
  var ck = 'slink:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, u)).slice(0, 40);
  try { var hit = CacheService.getScriptCache().get(ck); if (hit) return hit; } catch (e) {}
  var u0 = u;
  for (var hop = 0; hop < 3; hop++) {
    try {
      var r = UrlFetchApp.fetch(u, { followRedirects: false, muteHttpExceptions: true });
      var loc = (r.getAllHeaders() || {})['Location'] || (r.getAllHeaders() || {})['location'] || '';
      if (!loc) break;
      u = String(loc);
      if (huntAliItemId_(u)) break;
    } catch (e) { break; }
  }
  try { if (u !== u0) CacheService.getScriptCache().put(ck, u, 21600); } catch (e) {}
  return u;
}

/* WO-11 §2-3: many links at once, each normalised to an ali_item_id and looked up across every
   hunt record (all statuses, all links). stats:true instead scans the whole DB and reports how
   many stored links parse — the backfill report. */
function actionHuntAliCheck_(payload, ctx) {
  if (payload && payload.stats) {
    var tot = 0, ok = 0, fails = [];
    readTab_('HUNTING_DB').forEach(function (r) {
      var rec = huntRecord_(r);
      HUNT_DUP_SUPPLIER_COLS.forEach(function (c) {
        var v = String(rec[c] || '').trim();
        if (!v) return;
        tot++;
        if (huntAliItemId_(v)) ok++;
        else if (fails.length < 25) fails.push({ hunt_id: String(rec.hunt_id || ''), col: c, link: v.slice(0, 120) });
      });
    });
    return { stats: true, links: tot, parsed: ok, failed: tot - ok, failures: fails };
  }
  var raw = String(payload && (payload.links || payload.text) || '');
  var inputs = raw.split(/[\n,\s]+/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 20);
  if (!inputs.length) throw new Error('SAY: paste at least one AliExpress link or item id');
  var names = {};
  readTab_('USERS').forEach(function (u) { names[normalizeEmail(u.email)] = String(u.name || u.email); });
  var db = readTab_('HUNTING_DB').map(huntRecord_);
  var out = inputs.map(function (input) {
    var resolved = huntResolveShortLink_(input);
    var id = huntAliItemId_(resolved);
    if (!id) return { input: input, ok: false, reason: 'not an AliExpress item link', matches: [] };
    var matches = [];
    db.forEach(function (rec) {
      for (var i = 0; i < HUNT_DUP_SUPPLIER_COLS.length; i++) {
        if (huntAliItemId_(rec[HUNT_DUP_SUPPLIER_COLS[i]]) === id) {
          matches.push({
            hunt_id: String(rec.hunt_id || ''),
            title: String(rec[HC_TITLE] || '').slice(0, 110),
            status_label: rec.approval_status === HUNT_APPROVED ? 'approved'
              : rec.approval_status === HUNT_NOT_APPROVED ? 'rejected'
              : rec.approval_status === HUNT_REVISION ? 'sent back' : 'pending',
            hunter: names[normalizeEmail(rec.hunter_email)] || String(rec.hunter_email || ''),
            account: String(rec[HC_ACCOUNT] || ''),
            date: String(rec[HC_DATE_ADDED] || '') || huntCellOut_(rec.ts),
          });
          return;
        }
      }
    });
    return { input: input, ok: true, ali_id: id, verdict: matches.length ? 'DUPLICATE' : 'NEW', matches: matches.slice(0, 6) };
  });
  return { results: out };
}
function huntTitleTokens_(title) {
  const k = huntNormKey_(title);
  return k ? k.split(' ').filter(function (w) { return w.length >= 3; }) : [];
}
function actionHuntDuplicateCheck_(payload, ctx) {
  const title = String(payload.title || '').trim();
  const link = String(payload.link || payload.ali_link || '').trim();
  const wantId = huntAliItemId_(link);
  const wantTokens = huntTitleTokens_(title);
  const wantSet = {}; wantTokens.forEach(function (w) { wantSet[w] = 1; });
  if (!wantId && wantTokens.length < 2) {
    return { checked: false, reason: 'paste the AliExpress link or a fuller title to check', matches: [] };
  }
  const me = normalizeEmail(ctx.ident.email);
  const names = {};
  readTab_('USERS').forEach(function (u) { names[normalizeEmail(u.email)] = String(u.name || u.email); });
  const matches = [];
  readTab_('HUNTING_DB').forEach(function (r) {
    const rec = huntRecord_(r);
    /* id match: the same AliExpress product in ANY of this hunt's supplier links */
    let idHit = false;
    if (wantId) {
      for (let i = 0; i < HUNT_DUP_SUPPLIER_COLS.length; i++) {
        if (huntAliItemId_(rec[HUNT_DUP_SUPPLIER_COLS[i]]) === wantId) { idHit = true; break; }
      }
    }
    /* title match: enough shared significant words to be the same product */
    let overlap = 0;
    if (wantTokens.length >= 2) {
      const seen = {};
      huntTitleTokens_(rec[HC_TITLE]).forEach(function (w) { if (wantSet[w] && !seen[w]) { seen[w] = 1; overlap++; } });
    }
    const titleHit = wantTokens.length >= 2 && overlap >= Math.max(3, Math.ceil(wantTokens.length * 0.6));
    if (!idHit && !titleHit) return;
    matches.push({
      hunt_id: String(rec.hunt_id || ''),
      title: String(rec[HC_TITLE] || '').slice(0, 120),
      status: rec.approval_status || HUNT_PENDING,
      status_label: rec.approval_status === HUNT_APPROVED ? 'approved'
        : rec.approval_status === HUNT_NOT_APPROVED ? 'rejected'
        : rec.approval_status === HUNT_REVISION ? 'sent back' : 'pending',
      reason: String(rec[HC_COMMENTS] || '').replace(/\s+/g, ' ').slice(0, 160),
      hunter: names[normalizeEmail(rec.hunter_email)] || String(rec.hunter_email || ''),
      by_me: normalizeEmail(rec.hunter_email) === me,
      date: String(rec[HC_DATE_ADDED] || '') || huntCellOut_(rec.ts),
      match: idHit ? 'same AliExpress product' : 'same title',
      ali_id: wantId || '',
    });
  });
  /* rejected first (the most useful warning), then approved, then pending; newest within each */
  const rank = { rejected: 0, approved: 1, 'sent back': 2, pending: 3 };
  matches.sort(function (a, b) {
    const d = (rank[a.status_label] || 9) - (rank[b.status_label] || 9);
    return d !== 0 ? d : String(b.date).localeCompare(String(a.date));
  });
  return { checked: true, ali_id: wantId, count: matches.length,
    rejected: matches.filter(function (m) { return m.status_label === 'rejected'; }).length,
    matches: matches.slice(0, 12) };
}

function huntColumnsFromPayload_(payload) {
  const src = (payload && typeof payload.columns === 'object' && payload.columns) ? payload.columns : (payload || {});
  const out = {};
  HUNTING_COLS.forEach(function (c) { out[c] = ''; });
  Object.keys(src).forEach(function (k) {
    const col = huntColFor_(k);
    if (!col) return;
    const raw = src[k];
    if (raw === null || raw === undefined) return;
    if (typeof raw === 'object' && !(raw instanceof Date)) throw new Error('unsupported value for ' + col);
    const v = raw instanceof Date ? raw : String(raw).trim().slice(0, HUNT_MAX_CELL);
    if (v === '') return;
    if (HUNT_PORTAL_OWNED.indexOf(col) >= 0) throw new Error('column is set by the portal, not by the form: ' + col);
    out[col] = v;
  });
  return out;
}

function huntAdvertisingType_(value, required) {
  const s = String(value === null || value === undefined ? '' : value).trim();
  if (!s || huntNormKey_(s) === huntNormKey_(HUNT_CPC_PLACEHOLDER)) {
    if (required) throw new Error(SAFE_ERROR_PREFIX + 'advertising type required to approve');
    return '';
  }
  for (let i = 0; i < HUNT_ADVERTISING_TYPES.length; i++) {
    if (huntNormKey_(HUNT_ADVERTISING_TYPES[i]) === huntNormKey_(s)) return HUNT_ADVERTISING_TYPES[i];
  }
  throw new Error(SAFE_ERROR_PREFIX + 'unknown advertising type');
}

/** Accounts are data rows, never hardcoded (§3): the value is checked against CONNECTIONS when
 * any account rows exist, and accepted as typed while the registry is still empty (§6 graceful
 * degradation). The live dropdown offers combined selections ('SAIF/ AMNA'), so each '/' part is
 * checked separately — a combined choice simply has no single Central workbook to copy into. */
function huntAccount_(value) {
  const s = String(value || '').trim().slice(0, 200);
  if (!s) throw new Error('account required to approve');
  if (huntNormKey_(s) === huntNormKey_(HUNT_ACCOUNT_PLACEHOLDER)) throw new Error('account required to approve');
  const known = [];
  readTab_('CONNECTIONS').forEach(function (r) {
    if (String(r.scope || '').trim() !== 'account') return;
    const n = huntNormKey_(r.account_name);
    if (n && known.indexOf(n) < 0) known.push(n);
  });
  if (!known.length) return s;
  const parts = s.split('/');
  for (let i = 0; i < parts.length; i++) {
    const want = huntNormKey_(parts[i]);
    if (!want) continue;
    const hit = known.some(function (k) { return k === want || k.indexOf(want) >= 0 || want.indexOf(k) >= 0; });
    if (!hit) throw new Error('unknown account');
  }
  return s;
}

function huntResolveLister_(email) {
  const want = normalizeEmail(email || '');
  if (!want) throw new Error(SAFE_ERROR_PREFIX + 'lister_email required to approve');
  let found = null;
  readTab_('USERS').forEach(function (u) {
    if (found) return;
    if (normalizeEmail(u.email) !== want) return;
    if (String(u.status) !== 'approved') throw new Error(SAFE_ERROR_PREFIX + 'lister is not an approved portal user');
    if (HUNT_LISTER_ROLES.indexOf(String(u.role)) < 0) throw new Error(SAFE_ERROR_PREFIX + 'that user does not list');
    found = { email: String(u.email), name: String(u.name || u.email) };
  });
  if (!found) throw new Error(SAFE_ERROR_PREFIX + 'lister is not an approved portal user');
  return found;
}

// ---------- the calculator (§4.2 · Brain v17) ----------
function huntCalculate_(cols, shipping) {
  if (typeof brainProjectedProfit_ !== 'function') {
    return { profit: null, roi: null, detail: { ok: false, reason: 'calculator not deployed' } };
  }
  let res = null;
  try {
    res = brainProjectedProfit_({
      soldFor: cols[HC_CALC_PRICE],
      sourcePrice: cols[HC_SOURCE_PRICE],
      shipping: shipping,
      account: '',
      category: cols[HC_CATEGORY],
    });
  } catch (e) {
    // A hunt is never lost to an unreadable number: it stores with the profit pair blank, exactly
    // as the live sheet already holds rows whose Our Profit was never filled in.
    return { profit: null, roi: null, detail: { ok: false, reason: 'could not be calculated', note: String(e && e.message || e) } };
  }
  // The live ROI column is number-formatted '0%', so a fraction is what that cell means: 0.39
  // displays as 39%. Writing 39 there would read as 3900% on Hasib's sheet.
  const roi = (res.roiPct === null || res.roiPct === undefined) ? null : Math.round(res.roiPct) / 100;
  res.roiFraction = roi;
  return { profit: res.profit, roi: roi, detail: res };
}

// ---------- §26.1 criteria (advisory, never blocking) ----------
/** The live sheet stores competitor counts as 'N results for <keyword>' and top-three sales as
 * '330 / 229 / 212' or '£53.08 - 47.54 - 10 .68', so every check reports what it could read and
 * says so when it could read nothing. Management still decides — these are flags, not a gate. */
function huntCriteriaFlags_(cols) {
  const cpc = String(cols[HC_CPC] || '').trim();
  const general = !cpc || /^general/i.test(cpc);
  const c = general ? HUNT_CRITERIA.general : HUNT_CRITERIA.priority;
  const flags = [];
  if (!cpc) flags.push({ rule: 'No CPC Selling Chance chosen — General campaign criteria applied', value: '', criteria: c.label });

  const price = huntFirstNumber_(cols[HC_CALC_PRICE]);
  if (price !== null && price < c.minPrice) flags.push({ rule: c.priceRule, value: price, criteria: c.label });

  const comp = huntFirstNumber_(cols[HC_KEYWORD_COMPETITORS]);
  if (comp !== null && comp > c.competitorsMax) flags.push({ rule: c.competitorsRule, value: comp, criteria: c.label });

  const top = huntAllNumbers_(cols[HC_TOP_THREE]).slice(0, 3);
  if (top.length) {
    const weakest = Math.min.apply(null, top);
    if (weakest < c.topThreeMin) flags.push({ rule: c.topThreeRule, value: weakest, criteria: c.label });
  } else if (String(cols[HC_TOP_THREE] || '').trim() !== '') {
    flags.push({ rule: c.topThreeRule, value: 'could not be read automatically', criteria: c.label });
  }
  return flags;
}

/* 25 Sept migration — the one genuinely NEW column the owner's 37-column workflow needs:
 * 'Terapeak Second Page' (#9, Market Research). Appends the header to the Portal DB HUNTING_DB
 * tab and to the live hunting workbook's own header row; both reads are header-addressed, so
 * the cell is all either side needs. Run once from the editor; idempotent. */
function huntAddSecondTerapeakCol() {
  const out = [];
  const NEW_COL = 'Terapeak Second Page';
  const db = huntSheet_();
  const head = huntHeaders_(db);
  if (head.indexOf(NEW_COL) < 0) {
    db.getRange(1, head.length + 1).setValue(NEW_COL);
    SpreadsheetApp.flush();
    out.push('HUNTING_DB: added at column ' + (head.length + 1));
  } else out.push('HUNTING_DB: already present');
  try {
    const id = bridgeResolveSheetId_('global', '', 'hunting');
    if (!id) { out.push('live workbook: not connected'); return out.join(' · '); }
    const open = bridgeOpenTab_(id, HUNT_SHEET_TABS, HUNT_SHEET_HEADERS);
    if (!open) { out.push('live workbook: tab not found'); return out.join(' · '); }
    const have = open.headers.map(function (h) { return String(h).trim(); });
    if (have.indexOf(NEW_COL) < 0) {
      /* first run failed HERE: the sheet's spare columns carry a dropdown data-validation
         ("Campaign category, Bundle Deal, …") that rejects any other text — and the refusal
         surfaced at the end-of-run auto-flush, OUTSIDE this try. Clear the validation on the
         one header cell first, and flush INSIDE the try so a refusal is caught and reported. */
      const cell = open.sheet.getRange(open.headerRowIndex, open.headers.length + 1);
      cell.setDataValidation(null);
      cell.setValue(NEW_COL);
      SpreadsheetApp.flush();
      out.push('live workbook: added at column ' + (open.headers.length + 1) + ' of ' + open.sheet.getName());
    } else out.push('live workbook: already present');
  } catch (e) { out.push('live workbook: ' + String(e && e.message || e).slice(0, 120)); }
  logActivity_('system', 'HUNT_COL_ADD', 'Terapeak Second Page', '', '', out.join(' · ').slice(0, 200));
  return out.join(' · ');
}

function huntFirstNumber_(v) {
  const m = String(v === null || v === undefined ? '' : v).replace(/[£$,]/g, '').match(/\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
}
function huntAllNumbers_(v) {
  const m = String(v === null || v === undefined ? '' : v).replace(/[£$,]/g, '').match(/\d+(?:\.\d+)?/g);
  return m ? m.map(Number) : [];
}
function huntPktDate_() { return Utilities.formatDate(new Date(), 'Asia/Karachi', 'yyyy-MM-dd'); }

// ---------- the external mirror (SheetBridge, shadow-safe) ----------
/** Values keyed by the sheet's own header spellings; blanks are dropped so an append never
 * overwrites anything with emptiness, and 'IMAGE ' never travels at all. */
function huntSheetHeader_(portalCol) {
  const i = HUNTING_COLS.indexOf(portalCol);
  if (i < 0) throw new Error('not a hunting column: ' + portalCol);
  return HUNT_SHEET_HEADERS[i];
}

function huntMirrorValues_(cols) {
  const out = {};
  HUNTING_COLS.forEach(function (c, i) {
    const header = HUNT_SHEET_HEADERS[i];
    if (header === 'IMAGE ') return;
    const v = cols[c];
    if (v === '' || v === null || v === undefined) return;
    out[header] = v;
  });
  return out;
}

/* 3 Sept: the ONE cheap engine push that keeps the portal's hunt queue live. JSON-native so
 * criteria_flags (an array) survives — String()-flattening it was what crashed the queue. Never
 * throws; the 15-min huntsSweep_ is the backstop if this misses. */
function huntMirrorVals_(rec) {
  const hv = {};
  Object.keys(rec).forEach(function (k) {
    const x = rec[k];
    hv[k] = (x instanceof Date) ? Utilities.formatDate(x, 'Etc/GMT', 'yyyy-MM-dd HH:mm:ss') : (x == null ? '' : x);
  });
  return hv;
}
function huntMirrorPush_(rec) {
  const hv = huntMirrorVals_(rec);
  /* 11 Sept: ONE retry. The submit has already landed in the sheet, so this is pure best-effort
     to make the hunt visible to management NOW rather than at the next sweep — but a single
     dropped call under load was exactly why Irfan's hunts "didn't update on time", so give it a
     second chance before leaving it to the sweep. Both attempts swallowed; never throws. */
  try { enginePost_('syncHunts', { rows: [{ vals: hv }] }); return; } catch (e) {}
  try { enginePost_('syncHunts', { rows: [{ vals: hv }] }); } catch (e) {}
}

function huntMirrorAppend_(cols, actor) {
  if (typeof bridgeAppendRow_ !== 'function') return { ok: false, reason: 'bridge not deployed' };
  try {
    return bridgeAppendRow_(
      { scope: 'global', kind: 'hunting', tab: HUNT_SHEET_TABS, expect: HUNT_SHEET_HEADERS },
      huntMirrorValues_(cols), HUNT_MIRROR_WHITELIST, actor);
  } catch (e) {
    logActivity_(actor, 'HUNT_MIRROR_FAIL', 'hunting sheet', '', '', String(e && e.message || e));
    return { ok: false, reason: 'mirror failed' };   // the submission is stored either way
  }
}

/** The business sheet has no hunt_id column and the contract forbids adding one, so the decision
 * is matched back by Title. An ambiguous or missing match refuses to write and says so rather
 * than guessing a row — the Portal DB stays the source of truth. */
function huntMirrorDecision_(rec, decision, comment, account, advertising, actor) {
  if (typeof bridgeUpdateRow_ !== 'function') return { ok: false, reason: 'bridge not deployed' };
  const values = {};
  values[huntSheetHeader_(HC_APPROVAL)] = decision;
  if (comment) values[huntSheetHeader_(HC_COMMENTS)] = comment;
  if (account) {
    values[huntSheetHeader_(HC_ACCOUNT)] = account;
    values[huntSheetHeader_(HC_LISTING_STATUS)] = HUNT_LISTING_PENDING;
    if (advertising) values[huntSheetHeader_(HC_CPC)] = advertising;
  }
  try {
    return bridgeUpdateRow_(
      { scope: 'global', kind: 'hunting', tab: HUNT_SHEET_TABS, expect: HUNT_SHEET_HEADERS },
      huntSheetHeader_(HC_TITLE), rec[HC_TITLE],
      values, HUNT_MIRROR_WHITELIST, actor);
  } catch (e) {
    logActivity_(actor, 'HUNT_MIRROR_FAIL', 'hunting sheet ' + rec.hunt_id, '', '', String(e && e.message || e));
    return { ok: false, reason: 'mirror failed' };
  }
}

// ---------- §8.2 the limited 21 columns ----------
/** Listing.gs owns this shape; its helper wins when it is deployed, and this fallback builds the
 * same 21 columns from §8.2 so an approval never waits on another module. */
function huntLimitedPayload_(rec) {
  if (typeof listingBuildLimitedPayload_ === 'function') return listingBuildLimitedPayload_(rec);
  const out = {};
  HUNT_LIMITED_MAP.forEach(function (pair) {
    const header = pair[0], from = pair[1];
    if (header === 'Listing Update') { out[header] = HUNT_LISTING_PENDING; return; }
    out[header] = from ? (rec[from] === undefined || rec[from] === null ? '' : rec[from]) : '';
  });
  return out;
}

/** §8.2 — the same subset lands in the account's Central 'UMAR- Selected Listing' tab. Blanks are
 * dropped, so the formula column O and Zain's own 'CPC Update For Zain' are never touched. */
function huntCopyToCentral_(account, limited, actor) {
  if (typeof listingCopyToCentral_ === 'function') return listingCopyToCentral_(account, limited, actor);
  if (typeof bridgeAppendRow_ !== 'function') return { ok: false, reason: 'bridge not deployed' };
  const values = {};
  Object.keys(limited || {}).forEach(function (k) {
    const v = limited[k];
    if (v === '' || v === null || v === undefined) return;
    values[k] = v;
  });
  try {
    return bridgeAppendRow_(
      { scope: 'account', account: account, kind: 'central', tab: HUNT_CENTRAL_TABS, expect: HUNT_LISTER_WHITELIST },
      values, HUNT_LISTER_WHITELIST, actor);
  } catch (e) {
    logActivity_(actor, 'HUNT_CENTRAL_FAIL', account, '', '', String(e && e.message || e));
    return { ok: false, reason: 'copy failed' };
  }
}

/* R7: a hunter fixes their own hunt while it is pending or sent back for revision — the same
 * field intake as submission, but only the fields actually sent are touched, the projection is
 * recomputed when prices moved, and the row returns to the pending queue. */
function actionReviseHunt_(payload, ctx) {
  if (HUNT_SUBMIT_ROLES.indexOf(ctx.user.role) < 0 && !isMgmt_(ctx.user.role, ctx.ident.email)) {
    throw new Error('this role does not submit hunts');
  }
  const cols = huntColumnsFromPayload_(payload);
  const sent = {};
  Object.keys(cols).forEach(function (c) {
    if (String(cols[c] === null || cols[c] === undefined ? '' : cols[c]).trim() !== '') sent[c] = cols[c];
  });
  delete sent[HC_APPROVAL]; delete sent[HC_ACCOUNT]; delete sent[HC_SELECTED_BY];
  delete sent[HC_DATE_ADDED]; delete sent[HC_LISTING_STATUS]; delete sent[HC_IMAGE];
  if (!Object.keys(sent).length) throw new Error('nothing to revise — send at least one changed field');
  if (sent[HC_CPC]) sent[HC_CPC] = huntAdvertisingType_(sent[HC_CPC], false);

  let rec = null;
  const pre = huntFind_(huntSheet_(), payload.hunt_id);      // heavy read outside the lock
  /* 20 Oct (owner: "give the lister path a button too"). A revision asked by the LISTING DESK sits
     on an hunt that MANAGEMENT already approved and is being listed — sending it back through
     approval would be wrong. So an approved hunt may be revised IN PLACE, but only when an open
     hunt_revision task for it sits on this hunter's own desk (the lister's request). Read those
     here, outside the lock; the mode is decided inside. */
  let inPlaceOut = false;
  const openRevTasks = [];
  try {
    const meRev = normalizeEmail(ctx.ident.email);
    readTab_('TASKS').forEach(function (t) {
      if (String(t.type || '') !== 'hunt_revision') return;
      if (String(t.status || '') === TASK_STATUS_COMPLETED) return;
      if (normalizeEmail(t.assigned_to) !== meRev) return;
      if (String(t.details || '').indexOf('hunt:' + String(payload.hunt_id)) < 0) return;
      openRevTasks.push({ task_id: String(t.task_id || ''), by: String(t.assigned_by || '') });
    });
  } catch (e) {}
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const sh = huntSheet_();
    const found = huntVerify_(sh, pre, payload.hunt_id);
    rec = huntRecord_(found.rec);
    if (normalizeEmail(rec.hunter_email) !== normalizeEmail(ctx.ident.email) && !isMgmt_(ctx.user.role, ctx.ident.email)) {
      throw new Error('only the hunter who submitted it may revise it');
    }
    const inPlace = rec.approval_status === HUNT_APPROVED && openRevTasks.length > 0;
    inPlaceOut = inPlace;
    if (rec.approval_status !== HUNT_PENDING && rec.approval_status !== HUNT_REVISION && !inPlace) {
      throw new Error('this hunt is already decided — submit a new one instead');
    }
    const merged = {};
    Object.keys(rec).forEach(function (k) { merged[k] = rec[k]; });
    Object.keys(sent).forEach(function (k) { merged[k] = sent[k]; });
    if (sent[HC_CALC_PRICE] || sent[HC_SOURCE_PRICE]) {
      const calc = huntCalculate_(merged, payload.shipping);
      sent[HC_PROFIT] = calc.profit === null ? '' : calc.profit;
      sent[HC_ROI] = calc.roi === null ? '' : calc.roi;
    }
    if (inPlace) {
      // the lister asked for a fix on an approved, being-listed hunt — update it, do NOT re-queue
      sent[HC_COMMENTS] = String(rec[HC_COMMENTS] || '').slice(0, 1500) +
        (rec[HC_COMMENTS] ? ' · ' : '') + '(updated for the listing desk ' + huntPktDate_() + ')';
    } else {
      sent[HC_APPROVAL] = HUNT_PENDING;                  // back into the queue
      sent[HC_COMMENTS] = String(rec[HC_COMMENTS] || '').slice(0, 1500) +
        (rec[HC_COMMENTS] ? ' · ' : '') + '(revised ' + huntPktDate_() + ')';
    }
    /* The hunter-editable whitelist: every hunting column EXCEPT the ones that are not theirs to
       touch — who selected it, when it arrived, the =IMAGE cell, and the two management-only
       routing columns (already deleted from `sent` above; forbidden here too, belt and braces). */
    const reviseAllow = HUNTING_COLS.filter(function (c) {
      return [HC_SELECTED_BY, HC_DATE_ADDED, HC_IMAGE, HC_ACCOUNT, HC_LISTING_STATUS].indexOf(c) < 0;
    });
    huntWrite_(sh, found, sent, reviseAllow);
  } finally { lock.releaseLock(); }

  logActivity_(ctx.ident.email, 'REVISE_HUNT', rec.hunt_id, String(rec.approval_status || 'PENDING'), 'PENDING',
    Object.keys(sent).join(',').slice(0, 200));
  /* 9 Sept: the queue, the hunter's own list and the Revisions page are all served from the D1
     mirror — push the revised row NOW (outside the lock) so the status flips REVISION→pending
     everywhere the moment the save lands, not on the next 15-min sweep. Without this a revised
     hunt kept showing REVISION REQUIRED on the hunter's screens, which read as "the revise did
     not work". The backup-workbook copy is deliberately NOT written inline any more — opening
     that second spreadsheet in the hot path was seconds of extra wall under load (the same slow
     op the 3 Sept submit hotfix removed) and huntBackupSync, the 5-minute reconciler, rebuilds
     every tray from HUNTING_DB anyway. */
  Object.keys(sent).forEach(function (k) { rec[k] = sent[k]; });
  /* canonical key the mirror binds — derived at read, so the merge above does not refresh it. An
     in-place fix for the listing desk STAYS approved; a normal revise goes back to pending. */
  rec.approval_status = inPlaceOut ? HUNT_APPROVED : HUNT_PENDING;
  huntMirrorPush_(rec);
  /* 20 Oct: close the hunt_revision task(s) that asked for this — the no-close bug (see
     huntCloseRevisionTasks_) left a wall of dead "please revise" cards on the hunter. Both roads
     stamp the same hunt:<id> ref. Outside the hunt lock, best-effort — a revise must never fail
     because the task close hiccuped. */
  try { huntCloseRevisionTasks_(rec.hunt_id, String(rec.item_id || ''), rec.hunter_email, (inPlaceOut ? 'answered' : 'revised') + ' by ' + ctx.ident.email); } catch (e) {}
  /* On an in-place fix, tell the lister(s) who asked — the hunt stays approved, so nothing else
     signals them that their request was answered. */
  if (inPlaceOut) {
    const told = {};
    const changed = Object.keys(sent).filter(function (k) { return k !== HC_COMMENTS; }).join(', ').slice(0, 160);
    openRevTasks.forEach(function (tk) {
      const who = normalizeEmail(tk.by);
      if (!who || who.indexOf('system:') === 0 || told[who]) return;
      told[who] = 1;
      try {
        notify_(tk.by, 'Revision answered',
          '🟢 ' + (ctx.user.name || ctx.ident.email) + ' updated "' + String(rec[HC_TITLE] || rec.hunt_id).slice(0, 50) +
          '" for your listing — ' + (changed || 'details refreshed') + '. The hunt stays approved; the fresh details are on it now.',
          'huntrev:' + rec.hunt_id);
      } catch (e) {}
    });
  }
  return { revised: true, hunt_id: rec.hunt_id, fields: Object.keys(sent).length, in_place: !!inPlaceOut };
}

/* Complete every OPEN hunt_revision task that asked for a fix to this hunt — matched on the
   `hunt:<id>` reference both roads stamp into details (item:<id> as the fallback for a task raised
   before the hunt had an id). Its own short lock, run AFTER the hunt lock releases; re-pushes the
   task mirror only when something changed. Shared by actionReviseHunt_ and the cleanup one-shot. */
function huntCloseRevisionTasks_(huntId, itemId, hunterEmail, byLabel) {
  const refs = [];
  if (huntId) refs.push('hunt:' + String(huntId));
  if (itemId) refs.push('item:' + String(itemId));
  if (!refs.length) return 0;
  const sh = tasksSheet_();
  const he = normalizeEmail(hunterEmail || '');
  let closed = 0;
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const vals = sh.getDataRange().getValues();
    const head = vals[0].map(String);
    const cType = head.indexOf('type'), cTo = head.indexOf('assigned_to'), cStatus = head.indexOf('status'),
      cDetails = head.indexOf('details'), cDecided = head.indexOf('decided_at'), cUpdated = head.indexOf('updated_at'), cId = head.indexOf('task_id');
    if (cType < 0 || cStatus < 0 || cDetails < 0) return 0;
    const stamp = now_();
    for (let i = 1; i < vals.length; i++) {
      if (String(vals[i][cType]) !== 'hunt_revision') continue;
      if (String(vals[i][cStatus]) === TASK_STATUS_COMPLETED) continue;
      if (he && cTo >= 0 && normalizeEmail(vals[i][cTo]) !== he) continue;
      const det = String(vals[i][cDetails] || '');
      if (!refs.some(function (r) { return det.indexOf(r) >= 0; })) continue;
      sh.getRange(i + 1, cStatus + 1).setValue(TASK_STATUS_COMPLETED);
      if (cDecided >= 0) sh.getRange(i + 1, cDecided + 1).setValue(stamp);
      if (cUpdated >= 0) sh.getRange(i + 1, cUpdated + 1).setValue(stamp);
      closed++;
      try { logActivity_('system', 'HUNT_REVISION_TASK_CLOSED', String(vals[i][cId] || ''), 'open', 'completed', String(byLabel || 'revised') + ' · ' + refs[0]); } catch (e) {}
    }
  } finally { lock.releaseLock(); }
  if (closed) { try { if (typeof pushEngineTasks === 'function') pushEngineTasks(); } catch (e) {} }
  return closed;
}

/* ---------- the records archive (26 Aug, owner) ----------
   "Hunting gets three pages: Products not approved · Approved · Pending approval, each with
   archive access." The decision queue (huntQueue) only shows what still needs deciding; this is
   the browsable record of everything, by outcome, newest first — so a hunter can see what was
   approved, read every rejection reason before hunting the next one, and check what is still in
   the pipeline. Read-only for everyone who works with hunting; profit/PII stripped per role by
   stripForRole_. Reviewers still DECIDE on the Hunt approvals page — this page decides nothing. */
const HUNT_RECORDS_ROLES = ['Product Hunter', 'Team Lead', 'Ops Head', 'Management',
  'Order Processor', 'Advertising Manager', 'Listing Manager', 'Sales Operations', 'Item Lister'];

function huntStatusCounts_() {
  const c = { approved: 0, not_approved: 0, pending: 0, revision: 0, total: 0 };
  readTab_('HUNTING_DB').forEach(function (r) {
    const s = huntCanonStatus_(r[HC_APPROVAL]);
    c.total++;
    if (s === HUNT_APPROVED) c.approved++;
    else if (s === HUNT_NOT_APPROVED) c.not_approved++;
    else if (s === HUNT_REVISION) c.revision++;
    else c.pending++;
  });
  return c;
}

function actionHuntRecords_(payload, ctx) {
  if (HUNT_RECORDS_ROLES.indexOf(ctx.user.role) < 0 && !isMgmt_(ctx.user.role, ctx.ident.email)) {
    throw authErr_('not permitted to view hunt records', ctx.ident.email);
  }
  const want = huntStatusFilter_(payload.status);        // null=all · ''=pending · APPROVED · NOT APPROVED
  const cap = Math.max(1, Math.min(600, Number(payload.limit) || 400));
  const names = {};
  readTab_('USERS').forEach(function (u) { names[normalizeEmail(u.email)] = String(u.name || u.email); });

  let total = 0;
  const rows = [];
  readTab_('HUNTING_DB').forEach(function (r) {
    const rec = huntRecord_(r);
    if (want !== null && rec.approval_status !== want) return;
    total++;
    rec.hunter_name = names[normalizeEmail(rec.hunter_email)] || String(rec.hunter_email || '');
    rows.push(rec);
  });
  rows.sort(function (a, b) { return String(b.ts).localeCompare(String(a.ts)); });   // newest first — the archive

  return {
    hunts: stripForRole_(rows.slice(0, cap), ctx.user.role, ctx.ident.email),
    total: total, shown: Math.min(total, cap), capped: total > cap,
    counts: huntStatusCounts_(), hunt_kinds: HUNT_KINDS,
    can_decide: isMgmt_(ctx.user.role, ctx.ident.email),
  };
}

const ACTIONS_HUNTING = {
  submitHunt: [actionSubmitHunt_, 'any'],
  huntDuplicateCheck: [actionHuntDuplicateCheck_, 'any'],
  huntAliCheck: [actionHuntAliCheck_, 'any'],
  myHunts:    [actionMyHunts_, 'any'],
  huntQueue:  [actionHuntQueue_, 'any'],   // reviewers gated inside
  huntRecords:[actionHuntRecords_, 'any'], // read-only archive, hunt roles gated inside
  decideHunt: [actionDecideHunt_, 'any'],  // Management / Ops Head gated inside
  reviseHunt: [actionReviseHunt_, 'any'],  // hunter-own or management, gated inside
  approvedArchive: [actionApprovedArchive_, 'any'],   // 22 Oct — the send-to-lister archive (read; hunt roles gated inside)
  huntSendToLister: [actionHuntSendToLister_, 'any'], // 22 Oct — create the listing task from the archive (mgmt gated inside)
  huntSendPick: [actionHuntSendPick_, 'any'],         // 7 Dec — the owner's account / lister / campaign / deadline pick on a pending card, kept as final (mgmt gated inside)
  huntTakeBack: [actionHuntTakeBack_, 'any'],         // 23 Nov — withdraw a listing task back into the send tray (mgmt gated inside)
  huntSendBackToHunter: [actionHuntSendBackToHunter_, 'any'], // 24 Nov — withdraw a listing task and send the hunt back to a chosen hunter for rework (mgmt gated inside)
};


/* 10 Sept (owner: "Irfan's NEW hunts show in Revision returns — he submitted them as new"):
 * before the strict-id fix, the loose dup matcher merged brand-new submissions into old hunts and
 * stamped "(revised <date>)". A GENUINE send-back always carries the reviewer's words in Comments,
 * so a cell holding ONLY revised-markers is a false merge — wipe the marker and the hunt shows as
 * the fresh pending submission it always was. Mirror re-pushed per fixed hunt. */
function huntsClearFalseRevised() {
  const sh = huntSheet_();
  const vals = sh.getDataRange().getValues();
  const head = vals[0].map(String);
  const cCom = head.indexOf(HC_COMMENTS);
  const cId = head.indexOf('hunt_id');
  if (cCom < 0 || cId < 0) return 'columns missing';
  const fixed = [];
  for (let i = 1; i < vals.length; i++) {
    const com = String(vals[i][cCom] || '').trim();
    if (!com) continue;
    if (/^(\s*\(revised \d{4}-\d{2}-\d{2}\)\s*)+$/.test(com)) {
      sh.getRange(i + 1, cCom + 1).setValue('');
      fixed.push(String(vals[i][cId] || ''));
    }
  }
  fixed.forEach(function (id) {
    try { const f = huntFind_(sh, id); const rec = huntRecord_(f.rec); huntMirrorPush_(rec); } catch (e) {}
  });
  logActivity_('system', 'HUNT_FALSE_REVISED_CLEARED', String(fixed.length), '', '', fixed.join(',').slice(0, 250));
  return 'cleared ' + fixed.length + ' false-revised marker(s): ' + fixed.join(', ').slice(0, 250);
}


/* 20 Oct (owner: "jahanzaib doesn't have option for product revision"). Read-only audit of the
   revision road for the named hunters, run from the editor when nobody can sign in as them. For
   each: the USERS row (role/status/modules — a '-huntRevisions' there would hide the page, though
   the Product Hunter role grants it anyway), whether the role sees the Revisions page, hunt counts
   by status, and — the point — for every OPEN hunt_revision task, the CURRENT status of the hunt it
   references and whether that hunt is still revisable (so a card without a button is visible here).
   Logger only; writes nothing. */
var HRA_ROLES_SEE_REVISIONS = ['Product Hunter', 'Management', 'Ops Head', 'Team Lead'];
function hunterRevisionAudit() {
  const who = [
    { email: 'm98mseven@gmail.com', label: 'Jahanzaib' },
    { email: 'm98mfive@gmail.com', label: 'Irfan (reference)' },
  ];
  const huntStatus = {}, huntRevised = {};
  readTab_('HUNTING_DB').forEach(function (h) {
    const id = String(h.hunt_id || '');
    if (!id) return;
    huntStatus[id] = String(h['Approval Status'] || '').trim();
    huntRevised[id] = String(h['Comments'] || '').indexOf('(revised') >= 0;
  });
  const usersByEmail = {};
  readTab_('USERS').forEach(function (u) { usersByEmail[normalizeEmail(u.email)] = u; });
  const out = [];
  who.forEach(function (w) {
    const email = normalizeEmail(w.email);
    const u = usersByEmail[email] || {};
    const mods = String(u.modules || '');
    const role = String(u.role || '');
    const rec = { who: w.label, email: email, role: role, status: String(u.status || ''), modules: mods,
      role_sees_revisions_page: HRA_ROLES_SEE_REVISIONS.indexOf(role) >= 0 && mods.indexOf('-huntRevisions') < 0,
      hunts: { total: 0, pending: 0, revision: 0, approved: 0, not_approved: 0 }, open_revision_tasks: [] };
    readTab_('HUNTING_DB').forEach(function (h) {
      if (normalizeEmail(h.hunter_email) !== email) return;
      rec.hunts.total++;
      const st = String(h['Approval Status'] || '').trim();
      if (st === '') rec.hunts.pending++;
      else if (st === 'REVISION REQUIRED') rec.hunts.revision++;
      else if (st === 'APPROVED') rec.hunts.approved++;
      else if (st === 'NOT APPROVED') rec.hunts.not_approved++;
    });
    readTab_('TASKS').forEach(function (t) {
      if (normalizeEmail(t.assigned_to) !== email) return;
      if (String(t.type || '') !== 'hunt_revision') return;
      if (String(t.status || '') === TASK_STATUS_COMPLETED) return;
      const det = String(t.details || '');
      const ref = (det.match(/hunt:[A-Za-z0-9_-]+/) || [''])[0];
      const hid = ref ? ref.slice(5) : '';
      const hs = hid ? (huntStatus[hid] === undefined ? '(hunt not found)' : (huntStatus[hid] === '' ? 'pending' : huntStatus[hid])) : '(no hunt ref)';
      const revisable = hid ? (huntStatus[hid] === '' || huntStatus[hid] === 'REVISION REQUIRED') : false;
      rec.open_revision_tasks.push({ task_id: String(t.task_id || ''), status: String(t.status || ''), by: String(t.assigned_by || ''),
        created: String(t.created_at || '').slice(0, 10), ref: ref || '(none)', hunt_status: hs,
        hunt_already_revised: hid ? !!huntRevised[hid] : false,
        revise_button_shows: revisable, verdict: (!hid ? 'NO REF — pre-5-Oct zombie' : (revisable ? 'actionable' : 'ZOMBIE — hunt already ' + hs + ', no revise button')) });
    });
    rec.open_revision_tasks_total = rec.open_revision_tasks.length;
    rec.zombies = rec.open_revision_tasks.filter(function (x) { return /ZOMBIE|NO REF/.test(x.verdict); }).length;
    out.push(rec);
  });
  const s = JSON.stringify(out);
  Logger.log(s);
  return s;
}

/* Clean up the zombies the no-close bug left behind: for each hunter, complete every OPEN
   hunt_revision task whose referenced hunt is DECIDED (approved / not approved) or already
   revised-and-back-in-queue — the fix is moot and the card only confuses. A task whose hunt is
   genuinely REVISION REQUIRED, or pending-and-not-yet-revised, is LEFT ALONE (it is real work,
   actionable on the Revisions page / My hunts). A ref-less pre-fix task older than `stale_days`
   (default 10) is closed too — it can never be tied to a hunt and has been dead for weeks. Dry
   run first. */
function cleanupHuntRevisionZombiesDryRun() { return cleanupHuntRevisionZombies_(true); }
function cleanupHuntRevisionZombies() { return cleanupHuntRevisionZombies_(false); }
function cleanupHuntRevisionZombies_(dryRun) {
  const STALE_DAYS = 10;
  const huntStatus = {}, huntRevised = {};
  readTab_('HUNTING_DB').forEach(function (h) {
    const id = String(h.hunt_id || ''); if (!id) return;
    huntStatus[id] = String(h['Approval Status'] || '').trim();
    huntRevised[id] = String(h['Comments'] || '').indexOf('(revised') >= 0;
  });
  const sh = tasksSheet_();
  const vals = sh.getDataRange().getValues();
  const head = vals[0].map(String);
  const cType = head.indexOf('type'), cTo = head.indexOf('assigned_to'), cStatus = head.indexOf('status'),
    cDetails = head.indexOf('details'), cCreated = head.indexOf('created_at'), cDecided = head.indexOf('decided_at'),
    cUpdated = head.indexOf('updated_at'), cId = head.indexOf('task_id');
  if (cType < 0 || cStatus < 0 || cDetails < 0) return 'ABORT: TASKS headers not as expected';
  const nowMs = Date.now();
  const hits = [], keep = [];
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][cType]) !== 'hunt_revision') continue;
    if (String(vals[i][cStatus]) === TASK_STATUS_COMPLETED) continue;
    const det = String(vals[i][cDetails] || '');
    const ref = (det.match(/hunt:[A-Za-z0-9_-]+/) || [''])[0];
    const hid = ref ? ref.slice(5) : '';
    const to = String(vals[i][cTo] || '').split('@')[0];
    const created = cCreated >= 0 ? String(vals[i][cCreated] || '') : '';
    const ageDays = created ? Math.round((nowMs - (Date.parse(created) || nowMs)) / 86400000) : 0;
    let close = false, why = '';
    if (!hid) { if (ageDays >= STALE_DAYS) { close = true; why = 'no ref, ' + ageDays + 'd old'; } }
    else if (huntStatus[hid] === undefined) { close = true; why = 'hunt deleted'; }
    else if (huntStatus[hid] === 'APPROVED' || huntStatus[hid] === 'NOT APPROVED') { close = true; why = 'hunt ' + huntStatus[hid].toLowerCase(); }
    else if (huntStatus[hid] === '' && huntRevised[hid]) { close = true; why = 'already revised, back in queue'; }
    const row = { row: i + 1, task_id: String(vals[i][cId] || ''), to: to, ref: ref || '(none)',
      hunt_status: hid ? (huntStatus[hid] === undefined ? 'gone' : (huntStatus[hid] === '' ? 'pending' : huntStatus[hid])) : '-', age_days: ageDays, why: why };
    if (close) hits.push(row); else keep.push(row);
  }
  const byWho = {};
  hits.forEach(function (h) { byWho[h.to] = (byWho[h.to] || 0) + 1; });
  const summary = hits.length + ' zombie task(s) to close [' +
    Object.keys(byWho).map(function (k) { return k + ' ' + byWho[k]; }).join(', ') + '] · ' +
    keep.length + ' left as genuine';
  if (dryRun) { const dr = 'DRY RUN · ' + summary + ' · close: ' + JSON.stringify(hits.slice(0, 50)) + ' · keep: ' + JSON.stringify(keep.slice(0, 30)); Logger.log(dr); return dr; }
  const stamp = now_();
  hits.forEach(function (h) {
    sh.getRange(h.row, cStatus + 1).setValue(TASK_STATUS_COMPLETED);
    if (cDecided >= 0) sh.getRange(h.row, cDecided + 1).setValue(stamp);
    if (cUpdated >= 0) sh.getRange(h.row, cUpdated + 1).setValue(stamp);
    try { logActivity_('system', 'HUNT_REVISION_ZOMBIE_CLOSED', h.task_id, 'open', 'completed', h.to + ' · ' + h.ref + ' · ' + h.why); } catch (e) {}
  });
  SpreadsheetApp.flush();
  let mirror = 'mirror not pushed';
  try { if (typeof pushEngineTasks === 'function') mirror = String(pushEngineTasks()); } catch (e) { mirror = 'mirror push failed: ' + (e && e.message || e); }
  const r = 'closed ' + summary + ' · ' + mirror;
  Logger.log(r);
  return r;
}

/* 22 Oct (owner): read-only pipeline audit to ground the "pending tasks are wrong" complaints and
   size the approve→archive→assign restructure. Reports hunt counts by status; of APPROVED hunts,
   how many have no listing task (the "approved, pending send to lister" pool), an open one, only a
   completed one, or were deleted at go-live; and the listing_new / listing_revision task counts by
   status and lister, plus the go-live draft backlog. Logger only; writes nothing. */
function huntListingPipelineAudit() {
  const out = { hunts: { total: 0, pending: 0, revision: 0, approved: 0, not_approved: 0 },
    approved_pool: { no_task: 0, open_task: 0, completed_task: 0, deleted_at_golive: 0 },
    listing_new: { pending: 0, working: 0, updated: 0, submitted: 0, completed: 0, drafts_waiting: 0, by_lister_open: {} },
    listing_revision: { open: 0, completed: 0 },
    hunt_revision_open: 0, sample_pending_send: [] };
  // hunt_id -> {status, approved, deleted, title, hunter}
  const hunts = {};
  readTab_('HUNTING_DB').forEach(function (h) {
    const id = String(h.hunt_id || ''); if (!id) return;
    out.hunts.total++;
    const st = String(h['Approval Status'] || '').trim();
    if (st === '') out.hunts.pending++;
    else if (st === 'REVISION REQUIRED') out.hunts.revision++;
    else if (st === 'APPROVED') out.hunts.approved++;
    else if (st === 'NOT APPROVED') out.hunts.not_approved++;
    hunts[id] = { status: st, title: String(h['Title'] || '').slice(0, 44),
      deleted: String(h['Comments'] || '').indexOf('listing DELETED at go-live') >= 0,
      account: String(h['Account Selected'] || '') };
  });
  // listing_new tasks per hunt
  const tasksByHunt = {};
  readTab_('TASKS').forEach(function (t) {
    const type = String(t.type || ''), status = String(t.status || '');
    const open = status !== TASK_STATUS_COMPLETED;
    if (type === 'hunt_revision' && open) out.hunt_revision_open++;
    if (type === 'listing_revision') { if (open) out.listing_revision.open++; else out.listing_revision.completed++; }
    if (type !== 'listing_new') return;
    if (status === TASK_STATUS_PENDING) out.listing_new.pending++;
    else if (status === TASK_STATUS_WORKING) out.listing_new.working++;
    else if (status === TASK_STATUS_UPDATED) out.listing_new.updated++;
    else if (status === TASK_STATUS_SUBMITTED) out.listing_new.submitted++;
    else if (status === TASK_STATUS_COMPLETED) out.listing_new.completed++;
    if (open) {
      const to = String(t.assigned_to || '').split('@')[0] || '(none)';
      out.listing_new.by_lister_open[to] = (out.listing_new.by_lister_open[to] || 0) + 1;
      if (String(t.comments || '').indexOf('@LFLAG@') >= 0 && String(t.comments || '').indexOf('"flag":"draft"') >= 0) out.listing_new.drafts_waiting++;
    }
    let hid = '';
    try { hid = String((JSON.parse(String(t.details || '{}')) || {}).hunt_id || ''); } catch (e) {}
    if (hid) { (tasksByHunt[hid] = tasksByHunt[hid] || []).push(status); }
  });
  // classify approved hunts
  Object.keys(hunts).forEach(function (id) {
    const h = hunts[id];
    if (h.status !== 'APPROVED') return;
    if (h.deleted) { out.approved_pool.deleted_at_golive++; return; }
    const ts = tasksByHunt[id] || [];
    const hasOpen = ts.some(function (x) { return x !== TASK_STATUS_COMPLETED; });
    const hasAny = ts.length > 0;
    if (hasOpen) out.approved_pool.open_task++;
    else if (hasAny) out.approved_pool.completed_task++;
    else {
      out.approved_pool.no_task++;
      if (out.sample_pending_send.length < 12) out.sample_pending_send.push({ hunt: id, title: h.title, account: h.account });
    }
  });
  const s = JSON.stringify(out);
  Logger.log(s);
  return s;
}


/* ===================== 22 Oct — approve → archive → send to lister ===========================
   The owner split approval from assignment. actionDecideHunt_ now only approves; THIS pair is the
   second step. actionApprovedArchive_ feeds the presentational archive (approved items, split into
   "pending send to a lister" and "already sent"); actionHuntSendToLister_ is the send itself — it
   creates the listing_new task, exactly what approval used to do inline. No scheduling (owner:
   "leave it") — the send is immediate. ========================================================= */

const HUNT_ARCHIVE_ROLES = ['Management', 'Ops Head', 'Team Lead', 'Listing Manager'];

/* Columns the archive card shows for a product. Links + evidence render as links; numbers as text.
   Profit / ROI ride only for roles allowed to see earnings (canSeeProfit_). */
const HUNT_ARCHIVE_FIELDS = ['Title', 'Image Link', 'DESCRIPTION', 'Category', 'Seasonal',
  'Product Link 1 Main supplier', 'Product Link 2', 'Product Link 3', 'Ebay Link',
  'Main Keyword Terapeak link', 'Image Link of avg sold price', 'Temu Link',
  'Source Price', 'E-Bey Caluclator + £4', 'TOP THREE SALES', 'Sell Through',
  'CPC Selling Chance', 'Comment'];
const HUNT_ARCHIVE_PROFIT_FIELDS = ['Our Profit', 'ROI'];

function huntArchiveCard_(h, canProfit) {
  const out = { hunt_id: String(h.hunt_id || ''), ts: String(h.ts || ''),
    hunter_email: String(h.hunter_email || ''), hunter_name: String(h.hunter_name || ''),
    account_hint: String(h['Account Selected'] || '') };
  HUNT_ARCHIVE_FIELDS.forEach(function (c) { out[c] = String(h[c] == null ? '' : h[c]); });
  if (canProfit) HUNT_ARCHIVE_PROFIT_FIELDS.forEach(function (c) { out[c] = String(h[c] == null ? '' : h[c]); });
  return out;
}

function actionApprovedArchive_(payload, ctx) {
  if (HUNT_ARCHIVE_ROLES.indexOf(ctx.user.role) < 0 && !isMgmt_(ctx.user.role, ctx.ident.email)) {
    throw new Error(SAFE_ERROR_PREFIX + 'this archive is for management and the listing desk');
  }
  const canProfit = canSeeProfit_(ctx.user.role) || isMgmt_(ctx.user.role, ctx.ident.email);
  const canSend = isMgmt_(ctx.user.role, ctx.ident.email);
  const ADV = ['General Dynamic', '75% Low DYN', '80% Medium DYN', '85% Medium DYN',
    '90% High CPC LOW', '95% High  CPC PRO', '100 % Strong ', 'General 10%', 'General 5%'];

  /* PENDING is read from its own tiny tab — milliseconds, no HUNTING_DB/TASKS scan. */
  const pending = pendingSendCards_().map(function (r) {
    const card = r.card || {};
    if (!canProfit) { delete card['Our Profit']; delete card['ROI']; }
    return card;
  });
  pending.reverse();   // newest approval first (appended in order)

  /* SENT is the heavy one (every approved hunt joined to its listing task) — computed only when
     asked for (view:'sent'), so opening the page never pays for it. */
  if (String(payload && payload.view || '') !== 'sent') {
    return { pending_send: pending, counts: { pending_send: pending.length },
      can_send: canSend, advertising_types: ADV, sent_deferred: true };
  }

  const byHunt = {};
  readTab_('TASKS').forEach(function (t) {
    if (String(t.type || '') !== 'listing_new') return;
    let hid = '';
    try { hid = String((JSON.parse(String(t.details || '{}')) || {}).hunt_id || ''); } catch (e) {}
    if (!hid) { const m = String(t.details || '').match(/H[0-9a-f]{8}/); if (m) hid = m[0]; }
    if (!hid) return;
    const rank = { 'Pending': 1, 'Working': 2, 'Updated': 2, 'Submitted — awaiting approval': 3, 'Completed': 4 };
    const cur = byHunt[hid];
    if (!cur || (rank[String(t.status || '')] || 0) >= (rank[cur.status] || 0)) {
      byHunt[hid] = { task_id: String(t.task_id || ''), status: String(t.status || ''),
        lister: String(t.assigned_to || ''), account: String(t.account || ''),
        created_at: String(t.created_at || '') };
    }
  });
  const sent = [];
  readTab_('HUNTING_DB').forEach(function (h) {
    if (String(h['Approval Status'] || '').trim() !== 'APPROVED') return;
    const hid = String(h.hunt_id || '');
    const task = byHunt[hid];
    if (!task) return;
    sent.push({ hunt_id: hid, title: String(h['Title'] || ''), account: task.account, lister: task.lister,
      status: task.status, task_id: task.task_id, created_at: task.created_at, ts: String(h.ts || ''),
      hunter_name: String(h.hunter_name || h.hunter_email || '') });
  });
  sent.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
  const withListers = sent.filter(function (x) { return x.status !== 'Completed'; }).length;
  const listed = sent.filter(function (x) { return x.status === 'Completed'; }).length;
  return { pending_send: pending, sent: sent.slice(0, 300),
    counts: { pending_send: pending.length, sent: sent.length, with_listers: withListers, listed: listed },
    can_send: canSend, advertising_types: ADV };
}

function actionHuntSendToLister_(payload, ctx) {
  if (!isMgmt_(ctx.user.role, ctx.ident.email)) throw authErr_('not a hunt approver', ctx.ident.email);
  return huntSendCore_(payload, ctx.ident.email);
}

/* 7 Dec (owner): "whatever I overwrite with my own selection, take it as final and work around it."
   A pick made on the Send page is written into the pending card itself (PENDING_SEND card_json.pick), so
   it survives a reload, every manager's screen shows it, and the night's top-up sends that card to THAT
   lister on THAT account with THAT campaign and deadline. An empty value clears that one field; `clear`
   drops the whole pick. */
function actionHuntSendPick_(payload, ctx) {
  if (!isMgmt_(ctx.user.role, ctx.ident.email)) throw authErr_('not a hunt approver', ctx.ident.email);
  const huntId = String((payload && payload.hunt_id) || '').trim();
  if (!huntId) throw new Error(SAFE_ERROR_PREFIX + 'hunt_id is needed');
  const lk = LockService.getScriptLock();
  try {
    try { lk.waitLock(8000); } catch (e) { throw new Error(SAFE_ERROR_PREFIX + 'the send tray is busy — your pick was not kept, try once more'); }
    const sh = pendingSendTab_();
    const row = pendingSendHas_(huntId);
    if (!row) throw new Error(SAFE_ERROR_PREFIX + 'this item is no longer waiting to be sent');
    const cell = sh.getRange(row, 3);
    let card = {}; try { card = JSON.parse(String(cell.getValue() || '')) || {}; } catch (e) { card = {}; }
    if (payload.clear) { delete card.pick; }
    else {
      const pick = Object.assign({}, card.pick || {});
      const put = function (k, v, n) { if (v === undefined) return; v = String(v == null ? '' : v).trim().slice(0, n || 120); if (v) pick[k] = v; else delete pick[k]; };
      put('account', payload.account); put('lister_email', payload.lister_email); put('advertising_type', payload.advertising_type); put('deadline_pkt', payload.deadline_pkt, 40);
      if (pick.account) pick.account = huntAccount_(pick.account);                  // a real account name, or it refuses
      if (pick.lister_email) pick.lister_email = huntResolveLister_(pick.lister_email).email;
      if (pick.advertising_type) { try { pick.advertising_type = huntAdvertisingType_(pick.advertising_type, true); } catch (e) { delete pick.advertising_type; } }
      pick.by = String(ctx.ident.email || ''); pick.at = now_();
      card.pick = pick;
    }
    cell.setValue(JSON.stringify(card));
    return { ok: true, hunt_id: huntId, pick: card.pick || null };
  } finally { try { lk.releaseLock(); } catch (e) {} }
}

/* 23 Nov: the Send itself, apart from its gate, so the nightly top-up (listerTopUp, below) sends
   exactly as a manager's click does — same checks, same task row, same mirror pushes, same bells.
   `by` is who the task says assigned it: the manager's email from the page, 'system:lister-top-up'
   from the clock. */
function huntSendCore_(payload, by) {
  const account = huntAccount_(payload.account);
  const advertising = huntAdvertisingType_(payload.advertising_type, true);
  const lister = huntResolveLister_(payload.lister_email);
  let deadline = taskPktIso_(payload.deadline_pkt);
  if (!deadline) deadline = taskPktIso_(new Date(Date.now() + 24 * 3600000));   // default: 24h, PKT

  /* 20 Nov (owner: "processing speed ridiculously slow"): the SLOW_ACTION ledger showed every Send
     at 7-10.6 s, and TWO full reads of TASKS (thousands of rows, each carrying a JSON product pack)
     were most of it — this guard was one, engineTaskPush_'s re-read of the row just written the
     other. The guard now asks the sheet to FIND the hunt id (a server-side text search over the
     details column, milliseconds) and reads only the rows it names. Same answer, same message. */
  const existing = huntTaskHolding_(String(payload.hunt_id || ''));
  if (existing) throw new Error(SAFE_ERROR_PREFIX + 'this item is already with ' + (existing.to.split('@')[0] || 'a lister') + ' (' + existing.status + ') — refresh the archive');

  const stamp = now_();
  let rec = null, taskId = 'T' + Utilities.getUuid().slice(0, 8), limited = null, taskRec = null;
  const pre = huntFind_(huntSheet_(), payload.hunt_id);      // heavy read outside the lock
  const lock = LockService.getScriptLock();
  try {
    try { lock.waitLock(15000); }
    catch (lockErr) { throw new Error(SAFE_ERROR_PREFIX + 'the hunting sheet is busy — press Send again in a moment'); }
    const sh = huntSheet_();
    const found = huntVerify_(sh, pre, payload.hunt_id);
    rec = huntRecord_(found.rec);
    if (rec.approval_status !== HUNT_APPROVED) throw new Error(SAFE_ERROR_PREFIX + 'only an approved item can be sent to a lister');
    if (String(rec[HC_COMMENTS] || '').indexOf('listing DELETED at go-live') >= 0) throw new Error(SAFE_ERROR_PREFIX + 'this item was deleted at go-live — it will not be listed');
    const patch = {}; patch[HC_ACCOUNT] = account; patch[HC_CPC] = advertising; patch[HC_LISTING_STATUS] = HUNT_LISTING_PENDING;
    huntWrite_(sh, found, patch);
    rec[HC_ACCOUNT] = account; rec[HC_CPC] = advertising;
    limited = huntLimitedPayload_(rec);
    taskRec = huntAppendTask_({
      task_id: taskId, type: 'listing_new', account: account, item_id: '',
      title: String(rec[HC_TITLE] || '').slice(0, 400),
      details: JSON.stringify({ hunt_id: rec.hunt_id, limited: limited }),
      assigned_by: by, assigned_to: lister.email,
      deadline_pkt: deadline, status: TASK_STATUS_PENDING, created_at: stamp, updated_at: stamp,
    }) || null;
  } finally { lock.releaseLock(); }

  rec.approval_status = HUNT_APPROVED;
  try { pendingSendRemove_(rec.hunt_id); } catch (e) {}   // it is with a lister now — out of the send queue
  /* 12 Dec: that delete swallows a lost lock, and the Send page then counted 17 "pending" items that
     were all with listers already. One more try after a breath; the sweep's purge catches the rest. */
  try { if (pendingSendHas_(rec.hunt_id)) { Utilities.sleep(1200); pendingSendRemove_(rec.hunt_id); } } catch (e) {}
  const title = String(rec[HC_TITLE] || rec.hunt_id).slice(0, 120);
  logActivity_(by, 'HUNT_SEND_TO_LISTER', rec.hunt_id, 'approved', lister.email,
    account + ' · ' + advertising + ' · due ' + deadline + ' · task ' + taskId);
  /* 20 Nov: the hunt mirror and the task push used to be two sequential Google→engine hops (and
     the task one re-read all of TASKS to find the row this request had just written). One parallel
     round trip with the row in hand; a reply that is not ok falls back to the old single retry. */
  let replies = [];
  try {
    const calls = [{ action: 'syncHunts', payload: { rows: [{ vals: huntMirrorVals_(rec) }] } }];
    if (taskRec) calls.push({ action: 'syncTasks', payload: { tasks: [taskRec] } });
    replies = enginePostAll_(calls) || [];
  } catch (e) { replies = []; }
  if (!(replies[0] && replies[0].ok)) { try { huntMirrorPush_(rec); } catch (e) {} }
  if (taskRec && !(replies[1] && replies[1].ok)) { try { engineTaskPush_(taskId, taskRec); } catch (e) {} }
  try {
    notify_(lister.email, 'Task assigned',
      '🔵 New listing task · ' + account + ' — "' + title + '" (' + advertising + '), due ' + deadline +
      ' (Pakistan time). The full product pack is inside the task → open My tasks.', 'task:' + taskId);
  } catch (e) {}
  try {
    notify_(String(rec.hunter_email || ''), 'Your hunt is being listed',
      '🔵 "' + title + '" · ' + account + ' — ' + lister.name + ' lists it next.', 'hunt:' + rec.hunt_id);
  } catch (e) {}
  return { ok: true, hunt_id: rec.hunt_id, task_id: taskId, assigned_to: lister.email, account: account, advertising_type: advertising, deadline_pkt: deadline };
}

/* 23 Nov (owner, the Listing desk): "we can take the listing's task back". A listing_new task
   sitting with a lister (or undrafted at go-live) is WITHDRAWN: the task row is deleted, the
   holder is told, and the hunt goes BACK into the PENDING_SEND tray so Send to listers offers it
   again — unlike goLiveDelete, which stamps the hunt so it is never re-sent. The hunt's approval
   is not touched. Refuses a listing already carrying an Item ID (it is live on eBay). Mgmt only. */
function actionHuntTakeBack_(payload, ctx) {
  if (!isMgmt_(ctx.user.role, ctx.ident.email)) throw authErr_('not a hunt approver', ctx.ident.email);
  const sh = tasksSheet_();
  const pre = taskFind_(sh, payload.task_id);          // heavy read outside the lock
  let rec = null, huntId = '';
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const found = taskVerify_(sh, pre, payload.task_id);
    rec = found.rec;
    if (String(rec.type) !== 'listing_new') throw new Error(SAFE_ERROR_PREFIX + 'only a new-listing task can be taken back');
    if (String(rec.item_id || '').trim()) throw new Error(SAFE_ERROR_PREFIX + 'this listing already carries an Item ID — it is live on eBay, so there is nothing to take back');
    try { huntId = String((JSON.parse(String(rec.details || '{}')) || {}).hunt_id || ''); } catch (e) {}
    sh.deleteRow(found.row);
  } finally { lock.releaseLock(); }
  const holder = normalizeEmail(rec.assigned_to || '');
  logActivity_(ctx.ident.email, 'HUNT_TAKE_BACK', String(rec.task_id), String(rec.status || ''), 'taken back',
    String(rec.account || '') + ' · ' + String(rec.title || '').slice(0, 60) + (huntId ? ' · hunt ' + huntId : '') + ' · was with ' + holder);
  /* Re-queue the hunt for sending — read the record under its own lock, then append to the
     PENDING_SEND tray OUTSIDE it (pendingSendAdd_ takes the script lock itself; never nest). */
  let requeued = false, hrec = null;
  if (huntId) {
    try {
      const hsh = huntSheet_();
      const hpre = huntFind_(hsh, huntId);
      const hlock = LockService.getScriptLock();
      try {
        hlock.waitLock(8000);
        const hfound = huntVerify_(hsh, hpre, huntId);
        hrec = huntRecord_(hfound.rec);
      } finally { hlock.releaseLock(); }
    } catch (e) { logActivity_('system', 'HUNT_TAKE_BACK_READ_FAIL', huntId, '', '', String(e && e.message || e).slice(0, 120)); }
    if (hrec && hrec.approval_status === HUNT_APPROVED &&
        String(hrec[HC_COMMENTS] || '').indexOf('listing DELETED at go-live') < 0) {
      try { pendingSendAdd_(hrec); requeued = true; } catch (e) {}
    }
  }
  if (holder && holder.indexOf('system:') !== 0) {
    try {
      notify_(holder, 'Task withdrawn',
        '🟠 "' + String(rec.title || '').slice(0, 60) + '" · ' + String(rec.account || '') +
        ' — ' + (ctx.user.name || 'Management') + ' took this listing task back' +
        (requeued ? '; it returns to Send to listers for re-assignment.' : '.') + ' Nothing more to do on it.', 'task:' + String(rec.task_id));
    } catch (e) {}
  }
  /* Reconcile the engine task mirror so the task leaves the desk at once (same shape as
     goLiveDelete: the row is gone from the sheet; a full push prunes it from D1). */
  let mirror = 'mirror not pushed';
  try { if (typeof pushEngineTasks === 'function') mirror = String(pushEngineTasks()); } catch (e) { mirror = 'mirror push failed: ' + (e && e.message || e); }
  return { ok: true, task_id: String(rec.task_id), hunt_id: huntId, requeued: requeued, mirror: mirror };
}

/* 24 Nov (owner, the Listing desk, beside Delete): "give me a second option there — send the listing
   back to the hunters. Jahanzaib, Irfan and Ahmad by name; I pick one and resend them that product to
   work on. Time-bound: two days at most, with the time block selectable, two days by default, and a
   one-day grace before it shows overdue."
   What it does, in order, so nothing is lost if a step fails part-way:
   1. reads the listing_new task (no Item ID, not completed) and the hunt it came from (approved);
   2. the hunt goes to REVISION REQUIRED with the note in Comments — when the reviser revises it, it
      returns to the approval queue as pending, the normal revision road; if the chosen hunter is not
      the one who hunted it, the hunt moves to the chosen hunter (hunters' screens list only their own
      hunts, so it would otherwise be invisible to them) and the original hunter is named in Comments;
   3. the listing task is deleted and its holder told (as Take back does, but NOT back into the send
      tray — it is with a hunter now);
   4. a hunt_revision task lands on the hunter's desk with the chosen deadline. The deadline may be at
      most two days on (23:59 PKT of the second day); the portal-wide one-day grace (TASK_GRACE_MS,
      the 18 Nov quiet day) is what keeps it off "overdue" until the day after. Mgmt only. */
const HUNT_SEND_BACK_ROLES = ['Product Hunter'];
function huntSendBackMaxPkt_(nowMs) {
  const pk = new Date((nowMs == null ? Date.now() : nowMs) + 5 * 3600000 + 2 * 86400000);
  const y = pk.getUTCFullYear(), m = ('0' + (pk.getUTCMonth() + 1)).slice(-2), d = ('0' + pk.getUTCDate()).slice(-2);
  return y + '-' + m + '-' + d + 'T23:59:00+05:00';
}
function actionHuntSendBackToHunter_(payload, ctx) {
  if (!isMgmt_(ctx.user.role, ctx.ident.email)) throw authErr_('not a hunt approver', ctx.ident.email);
  const want = normalizeEmail(payload.hunter_email || '');
  if (!want) throw new Error(SAFE_ERROR_PREFIX + 'choose the hunter to send it back to');
  let hunter = null;
  readTab_('USERS').forEach(function (u) {
    if (hunter || normalizeEmail(u.email) !== want) return;
    if (String(u.status) !== 'approved' || HUNT_SEND_BACK_ROLES.indexOf(String(u.role)) < 0) throw new Error(SAFE_ERROR_PREFIX + 'that person is not an approved product hunter');
    hunter = { email: String(u.email), name: String(u.name || u.email) };
  });
  if (!hunter) throw new Error(SAFE_ERROR_PREFIX + 'that person is not an approved product hunter');
  const maxIso = huntSendBackMaxPkt_();
  let deadline = taskPktIso_(payload.deadline_pkt) || maxIso;
  if (deadline > maxIso) throw new Error(SAFE_ERROR_PREFIX + 'the deadline can be at most two days on — ' + maxIso.slice(0, 16).replace('T', ' ') + ' PKT');
  if (deadline < now_()) throw new Error(SAFE_ERROR_PREFIX + 'that deadline is already past');
  const note = String(payload.note || '').trim().slice(0, 600);

  /* 1. the task, read only */
  const tsh = tasksSheet_();
  const tpre = taskFind_(tsh, payload.task_id);
  const trec = tpre.rec;
  if (String(trec.type) !== 'listing_new') throw new Error(SAFE_ERROR_PREFIX + 'only a new-listing task can be sent back to a hunter');
  if (String(trec.item_id || '').trim()) throw new Error(SAFE_ERROR_PREFIX + 'this listing already carries an Item ID — it is live on eBay');
  if (String(trec.status || '') === TASK_STATUS_COMPLETED) throw new Error(SAFE_ERROR_PREFIX + 'this listing task is already completed');
  let huntId = '';
  try { huntId = String((JSON.parse(String(trec.details || '{}')) || {}).hunt_id || ''); } catch (e) {}
  if (!huntId) throw new Error(SAFE_ERROR_PREFIX + 'this task has no hunt behind it — nothing to send back to a hunter');

  /* 2. the hunt */
  let hrec = null, fromHunter = '';
  const hsh = huntSheet_();
  const hpre = huntFind_(hsh, huntId);
  const hlock = LockService.getScriptLock();
  try {
    try { hlock.waitLock(15000); }
    catch (lockErr) { throw new Error(SAFE_ERROR_PREFIX + 'the hunting sheet is busy — press Send back again in a moment'); }
    const hfound = huntVerify_(hsh, hpre, huntId);
    hrec = huntRecord_(hfound.rec);
    if (hrec.approval_status !== HUNT_APPROVED) throw new Error(SAFE_ERROR_PREFIX + 'its hunt is ' + (String(hrec.approval_status || 'pending').toLowerCase()) + ', not approved — refresh the desk');
    fromHunter = normalizeEmail(hrec.hunter_email || '');
    const moved = fromHunter !== normalizeEmail(hunter.email);
    const trail = 'Sent back from the Listing desk ' + huntPktDate_() + ' to ' + hunter.name +
      (moved ? ' (hunted by ' + (fromHunter || 'unknown') + ')' : '') + (note ? ': ' + note : '');
    const patch = {};
    patch[HC_APPROVAL] = HUNT_REVISION;
    patch[HC_COMMENTS] = (String(hrec[HC_COMMENTS] || '').slice(0, 1200) + (hrec[HC_COMMENTS] ? ' · ' : '') + trail).slice(0, 1900);
    const allow = HUNT_DECISION_COLS.slice();
    if (moved && hfound.head.indexOf('hunter_email') >= 0) { patch.hunter_email = hunter.email; allow.push('hunter_email'); }
    huntWrite_(hsh, hfound, patch, allow);
    Object.keys(patch).forEach(function (k) { hrec[k] = patch[k]; });
    hrec.approval_status = HUNT_REVISION;
  } finally { hlock.releaseLock(); }
  try { pendingSendRemove_(huntId); } catch (e) {}

  /* 3. the listing task leaves its holder */
  const tlock = LockService.getScriptLock();
  try {
    tlock.waitLock(10000);
    const tfound = taskVerify_(tsh, tpre, payload.task_id);
    tsh.deleteRow(tfound.row);
  } finally { tlock.releaseLock(); }
  const holder = normalizeEmail(trec.assigned_to || '');

  /* 4. the hunter's task — any older open revision task for this hunt is closed first, so one hunt never carries two */
  try { huntCloseRevisionTasks_(huntId, '', fromHunter, 'superseded — sent back from the Listing desk by ' + ctx.ident.email); } catch (e) {}
  const title = String(hrec[HC_TITLE] || trec.title || huntId).slice(0, 120);
  const s2 = now_();
  const revId = 'T' + Utilities.getUuid().slice(0, 8);
  const revRec = huntAppendTask_({
    task_id: revId, type: 'hunt_revision', account: String(trec.account || ''), item_id: '',
    title: 'hunt_revision — ' + title.slice(0, 60),
    details: 'Management sent this product back to you from the Listing desk (hunt:' + huntId + ')' +
      (note ? ':\n' + note : '.') + '\nOpen Product hunting → Revise, work on it, and it returns to the approval queue.',
    assigned_by: ctx.ident.email, assigned_to: hunter.email, priority: '',
    deadline_pkt: deadline, status: TASK_STATUS_PENDING, created_at: s2, updated_at: s2,
  }) || null;

  logActivity_(ctx.ident.email, 'HUNT_SEND_BACK_TO_HUNTER', huntId, 'listing task ' + String(trec.task_id) + ' with ' + holder,
    hunter.email, title.slice(0, 60) + ' · due ' + deadline + (fromHunter !== normalizeEmail(hunter.email) ? ' · moved from ' + fromHunter : '') + (note ? ' · ' + note.slice(0, 120) : ''));

  /* mirrors: the hunt row, the new task; then a full task push so the deleted listing task leaves D1 */
  try { huntMirrorPush_(hrec); } catch (e) {}
  if (revRec) { try { engineTaskPush_(revId, revRec); } catch (e) {} }
  let mirror = 'mirror not pushed';
  try { if (typeof pushEngineTasks === 'function') mirror = String(pushEngineTasks()); } catch (e) { mirror = 'mirror push failed: ' + (e && e.message || e); }

  /* bells */
  try {
    notify_(hunter.email, 'Product sent back to you',
      '🟡 "' + title.slice(0, 80) + '" — Management sent it back from the Listing desk for you to work on' +
      (note ? ': ' + note : '') + '. Due ' + deadline.slice(0, 16).replace('T', ' ') + ' PKT. Open Product hunting → Revise.', 'task:' + revId);
  } catch (e) {}
  if (holder && holder.indexOf('system:') !== 0) {
    try {
      notify_(holder, 'Task withdrawn',
        '🟠 "' + title.slice(0, 60) + '" · ' + String(trec.account || '') + ' — ' + (ctx.user.name || 'Management') +
        ' sent this product back to the hunters for rework. Nothing more to do on it.', 'task:' + String(trec.task_id));
    } catch (e) {}
  }
  return { ok: true, task_id: String(trec.task_id), hunt_id: huntId, revision_task_id: revId, hunter: hunter.email,
    moved_from: fromHunter !== normalizeEmail(hunter.email) ? fromHunter : '', deadline_pkt: deadline, mirror: mirror };
}


/* ===================== 23 Nov — the NIGHTLY TOP-UP (owner's rule, verbatim in spirit) ===========
   "When I approve hunts and they go into the Send to lister box: every day at UK midnight, look at
   how many listings each of the four listers has. Whoever has fewer than 12, pick listings from the
   Send to lister box and send them automatically, each one up to a total of 12 — if they have 6,
   send 6 more. Never more than 12 in a day; the fewer they hold, the more they get for the next
   day's work."
   The engine's hourly clock calls this once per UK day (worker listerTopUp → engineRunJob). Each
   send goes through huntSendCore_ — the same path as a manager's click — so the task, the mirror
   pushes and the bells are the ones the page would have made. What the clock chooses is what the
   page pre-selects (13 Nov rules): the hunter's own account pick when it is one the rotation
   allows, else the accounts dealt round-robin skipping Rabia's and Yaseen's (and a paused one);
   the hunter's campaign pick when it is a known type, else '100 % Strong '; the deadline two days on
   in Pakistan time at 23:59, a Sunday moved to the Monday.
   "How many they have" = listing_new tasks still on the lister's desk: Pending, Working or Updated.
   A submitted one is waiting on US, not on them, and the Send page's own workload boxes count the
   same way. Oldest approval goes first. The pool is dealt one at a time round the listers still
   under 12, so a short night is shared and nobody is filled while another gets none. */
/* 7 Dec (owner): "through the system, never more than 11 to any lister in a day; if someone needs more they ask me
   and I send it by hand." 11 is now both the desk ceiling the night fills up to and the most one night sends. */
const LISTER_TOP_UP_TARGET = 11;
const LISTER_TOP_UP_NIGHT_CAP = 11;
const LISTER_TOP_UP_ROLES = ['Item Lister', 'Listing Manager'];   // the Send form's own list (the Team Lead left it 14 Nov)
const LISTER_TOP_UP_DEFAULT_ADV = '100 % Strong ';
const LISTER_TOP_UP_BUDGET_MS = 240000;                          // one /exec call stays well under the 6-minute ceiling; the clock calls again while `more`
const LISTER_TOP_UP_BY = 'system:lister-top-up';
function listerTopUpSkipAccount_(name) { return /\b(rabia|yaseen)\b/i.test(String(name || '')); }
/* two days on, PKT, 23:59; a Sunday becomes the Monday — the page's aaTodayEndPkt, server-side */
function listerTopUpDeadline_(nowMs) {
  let pk = new Date((nowMs == null ? Date.now() : nowMs) + 5 * 3600000 + 2 * 86400000);
  if (pk.getUTCDay() === 0) pk = new Date(pk.getTime() + 86400000);
  const y = pk.getUTCFullYear(), m = ('0' + (pk.getUTCMonth() + 1)).slice(-2), d = ('0' + pk.getUTCDate()).slice(-2);
  return y + '-' + m + '-' + d + 'T23:59';
}
/* open listing_new tasks per lister email (lower-cased) — three columns of TASKS, never the JSON */
function listerOpenCounts_() {
  const out = {};
  const sh = getPortalDb_(false).getSheetByName('TASKS');
  if (!sh) return out;
  const lr = sh.getLastRow();
  if (lr < 2) return out;
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const iType = head.indexOf('type'), iTo = head.indexOf('assigned_to'), iSt = head.indexOf('status');
  if (iType < 0 || iTo < 0 || iSt < 0) return out;
  const types = sh.getRange(2, iType + 1, lr - 1, 1).getValues();
  const tos = sh.getRange(2, iTo + 1, lr - 1, 1).getValues();
  const sts = sh.getRange(2, iSt + 1, lr - 1, 1).getValues();
  const open = {}; open[TASK_STATUS_PENDING] = 1; open[TASK_STATUS_WORKING] = 1; open[TASK_STATUS_UPDATED] = 1;
  for (let i = 0; i < types.length; i++) {
    if (String(types[i][0] || '') !== 'listing_new') continue;
    if (!open[String(sts[i][0] || '')]) continue;
    const k = normalizeEmail(tos[i][0] || '');
    if (!k) continue;
    out[k] = (out[k] || 0) + 1;
  }
  return out;
}
function listerTopUp(args) {
  const started = Date.now();
  const target = Number((args && args.target) || LISTER_TOP_UP_TARGET) || LISTER_TOP_UP_TARGET;
  const listers = readTab_('USERS').filter(function (u) {
    return String(u.status) === 'approved' && LISTER_TOP_UP_ROLES.indexOf(String(u.role)) >= 0;
  }).map(function (u) { return { email: String(u.email), name: String(u.name || u.email) }; });
  if (!listers.length) return JSON.stringify({ ok: false, reason: 'no listers', sent: 0, more: false });
  const counts = listerOpenCounts_();
  const pool = pendingSendCards_();                                        // appended in approval order = oldest first
  const accounts = ((connectionHealth().perAccount || []).map(function (a) { return String(a.account || ''); }))
    .filter(function (a) { return a && !listerTopUpSkipAccount_(a) && !accountPaused_(a); });
  const deadline = listerTopUpDeadline_();
  const plan = listers.map(function (l) {
    const open = counts[normalizeEmail(l.email)] || 0;
    return { email: l.email, name: l.name, open: open, need: Math.max(0, target - open), sent: 0 };
  });
  plan.forEach(function (p) { p.need = Math.min(p.need, LISTER_TOP_UP_NIGHT_CAP); });
  const errors = [], held = [];
  let sent = 0, ai = 0, budgetHit = false;
  const skipped = {};                                                       // a card that refuses once is not retried tonight
  /* what a card goes out as: the owner's pick on the card is final (7 Dec); otherwise the 13 Nov rules */
  const planFor = function (card) {
    const h = card.card || {}, pick = (h.pick && typeof h.pick === 'object') ? h.pick : {};
    let account = String(pick.account || '').trim();
    if (account) { try { account = huntAccount_(account); } catch (e) { account = ''; } }
    if (!account) {
      account = String(h.account_hint || '').trim();
      if (!account || listerTopUpSkipAccount_(account) || accountPaused_(account)) account = '';
      if (account) { try { huntAccount_(account); } catch (e) { account = ''; } }
      if (!account && accounts.length) account = accounts[ai++ % accounts.length];
    }
    let adv = '';
    try { adv = huntAdvertisingType_(pick.advertising_type || h['CPC Selling Chance'], false); } catch (e) { adv = ''; }
    if (!adv) adv = LISTER_TOP_UP_DEFAULT_ADV;
    let due = String(pick.deadline_pkt || '').trim();
    if (!due || !(Date.parse(due + (due.length <= 16 ? ':00+05:00' : '')) > Date.now())) due = deadline;   // a pick whose date has passed takes the night's default
    return { account: account, adv: adv, due: due, lister: String(pick.lister_email || '').trim().toLowerCase(), picked: !!(pick.account || pick.lister_email) };
  };
  const sendOne = function (card, p, w) {
    try {
      huntSendCore_({ hunt_id: card.hunt_id, account: w.account, advertising_type: w.adv, lister_email: p.email, deadline_pkt: w.due }, LISTER_TOP_UP_BY);
      p.need--; p.sent++; sent++; return true;
    } catch (e) {
      skipped[card.hunt_id] = 1;
      errors.push(card.hunt_id + ': ' + String(e && e.message || e).replace(SAFE_ERROR_PREFIX, '').slice(0, 90));
      return false;
    }
  };
  /* pass 1 — the cards the owner already picked a lister for go to that lister, first, while that lister is under 11;
     a picked card whose lister is full waits for the owner's own hand (it is never dealt elsewhere) */
  for (let ci = 0; ci < pool.length; ci++) {
    const card = pool[ci];
    if (skipped[card.hunt_id]) continue;
    const w = planFor(card);
    if (!w.lister) continue;
    if (Date.now() - started > LISTER_TOP_UP_BUDGET_MS) { budgetHit = true; break; }
    const p = plan.filter(function (x) { return normalizeEmail(x.email) === w.lister; })[0];
    if (!p) { errors.push(card.hunt_id + ': picked lister ' + w.lister + ' is not an approved lister'); skipped[card.hunt_id] = 1; continue; }
    if (!w.account) { errors.push(card.hunt_id + ': no account to deal'); skipped[card.hunt_id] = 1; continue; }
    if (p.need <= 0) { held.push(card.hunt_id + ' → ' + p.name + ' (at ' + LISTER_TOP_UP_TARGET + ')'); skipped[card.hunt_id] = 1; continue; }
    sendOne(card, p, w);
    skipped[card.hunt_id] = 1;                                              // out of the pool either way
  }
  /* pass 2 — the rest, one card per lister per round, round after round, while cards and room remain */
  for (;;) {
    let dealt = false;
    for (let li = 0; li < plan.length; li++) {
      const p = plan[li];
      if (p.need <= 0) continue;
      if (Date.now() - started > LISTER_TOP_UP_BUDGET_MS) { budgetHit = true; break; }
      let card = null;
      while (pool.length) { const c = pool.shift(); if (!skipped[c.hunt_id]) { card = c; break; } }
      if (!card) break;
      const w = planFor(card);
      if (!w.account) { errors.push(card.hunt_id + ': no account to deal'); skipped[card.hunt_id] = 1; continue; }
      if (sendOne(card, p, w)) dealt = true;
    }
    if (budgetHit || !dealt) break;
  }
  const stillShort = plan.some(function (p) { return p.need > 0; });
  const poolLeft = pool.filter(function (c) { return !skipped[c.hunt_id]; }).length;
  const summary = {
    ok: true, sent: sent, target: target, deadline: deadline, pool_left: poolLeft,
    more: budgetHit && stillShort && poolLeft > 0,
    listers: plan.map(function (p) { return { lister: p.name, had: p.open, sent: p.sent, now: p.open + p.sent }; }),
    held_for_owner: held.slice(0, 12), errors: errors.slice(0, 12), seconds: Math.round((Date.now() - started) / 1000),
  };
  logActivity_('system', 'LISTER_TOP_UP', '', '', String(sent) + ' sent', JSON.stringify(summary).slice(0, 900));
  return JSON.stringify(summary);
}


/* ===================== 22 Oct — the "pending send" STORE (its own tiny tab) ====================
   The Approved archive must show only items GENUINELY waiting for a lister — not every approved
   hunt with no task (old ones were listed long ago, their tasks purged). And it must open FAST:
   scanning all of HUNTING_DB + TASKS on every open made the page crawl (owner, 22 Oct). So the
   pending-send items live in their OWN small tab, PENDING_SEND — one row per waiting item, the
   card stored as JSON. New-flow approval appends a row (with the product card ready to render);
   huntSendToLister deletes it. The archive reads ONLY this tab for the pending list — a handful
   of rows, milliseconds. The big "Sent" list is computed lazily, on demand. =================== */
const PENDING_SEND_TAB = 'PENDING_SEND';
const PENDING_SEND_HEADER = ['hunt_id', 'added_at', 'card_json'];
function pendingSendTab_() {
  const db = getPortalDb_(false);
  let sh = db.getSheetByName(PENDING_SEND_TAB);
  if (!sh) { sh = db.insertSheet(PENDING_SEND_TAB); sh.appendRow(PENDING_SEND_HEADER); }
  else if (sh.getLastRow() < 1) { sh.appendRow(PENDING_SEND_HEADER); }
  return sh;
}
/* read: [{hunt_id, card}] — the cards ready to render, newest approval first */
function pendingSendCards_() {
  try {
    const sh = pendingSendTab_();
    const lr = sh.getLastRow();
    if (lr < 2) return [];
    const vals = sh.getRange(2, 1, lr - 1, 3).getValues();
    const out = [];
    for (let i = 0; i < vals.length; i++) {
      const id = String(vals[i][0] || ''); if (!id) continue;
      let card = null; try { card = JSON.parse(String(vals[i][2] || '')); } catch (e) {}
      if (card) out.push({ hunt_id: id, added_at: String(vals[i][1] || ''), card: card });
    }
    return out;
  } catch (e) { return []; }
}
function pendingSendHas_(huntId) {
  const sh = pendingSendTab_();
  const lr = sh.getLastRow();
  if (lr < 2) return 0;
  const col = sh.getRange(2, 1, lr - 1, 1).getValues();
  for (let i = 0; i < col.length; i++) { if (String(col[i][0] || '') === huntId) return i + 2; }   // row number, or 0
  return 0;
}
/* add: rec is the full hunt record (huntRecord_); the card is built and stored so the archive
   never has to open HUNTING_DB for it. */
function pendingSendAdd_(rec) {
  const huntId = String((rec && rec.hunt_id) || '');
  if (!huntId) return;
  const lk = LockService.getScriptLock();
  try {
    lk.waitLock(8000);
    if (pendingSendHas_(huntId)) return;
    let card = {}; try { card = huntArchiveCard_(rec, true); } catch (e) { card = { hunt_id: huntId, Title: String((rec && rec[HC_TITLE]) || huntId) }; }
    pendingSendTab_().appendRow([huntId, now_(), JSON.stringify(card)]);
  } catch (e) {} finally { try { lk.releaseLock(); } catch (e) {} }
}
function pendingSendRemove_(huntId) {
  huntId = String(huntId || '');
  if (!huntId) return;
  const lk = LockService.getScriptLock();
  try {
    lk.waitLock(8000);
    const row = pendingSendHas_(huntId);
    if (row) pendingSendTab_().deleteRow(row);
  } catch (e) {} finally { try { lk.releaseLock(); } catch (e) {} }
}

/* 12 Dec 2026: every PENDING_SEND row whose hunt already holds a listing_new task (the delete after
   its Send lost the lock) is dropped. The engine's task mirror answers which ids are held — one
   small call — so this never reads TASKS. Rides the 15-minute hunt sweep. */
function pendingSendPurge_() {
  const cards = pendingSendCards_();
  if (!cards.length) return 0;
  const ids = cards.map(function (c) { return c.hunt_id; });
  const held = enginePost_('huntPendingSendHeld', { ids: ids });
  const drop = (held && held.held) || [];
  let n = 0;
  drop.forEach(function (id) { try { if (pendingSendHas_(id)) { pendingSendRemove_(id); n++; } } catch (e) {} });
  if (n) logActivity_('system', 'PENDING_SEND_PURGE', String(n) + ' row(s)', '', '', drop.slice(0, 40).join(','));
  return n;
}

/* One-shot: rebuild the PENDING_SEND tab from scratch — the new-flow approvals (DECIDE_HUNT log
   rows whose new_value says 'pending send') that are still approved and have no listing task. One
   HUNTING_DB + TASKS scan, offline. Run once after the tab ships (replaces the earlier Script
   Property backfill). Idempotent. */
function rebuildPendingSendTab() {
  const newFlow = {};
  readTab_('ACTIVITY_LOG').forEach(function (r) {
    if (String(r.action || '') !== 'DECIDE_HUNT') return;
    if (String(r.new_value || '').indexOf('pending send') < 0) return;
    const hid = String(r.target || '').trim(); if (hid) newFlow[hid] = 1;
  });
  const hasTask = {};
  readTab_('TASKS').forEach(function (t) {
    if (String(t.type || '') !== 'listing_new') return;
    let hid = ''; try { hid = String((JSON.parse(String(t.details || '{}')) || {}).hunt_id || ''); } catch (e) {}
    if (!hid) { const m = String(t.details || '').match(/H[0-9a-f]{8}/); if (m) hid = m[0]; }
    if (hid) hasTask[hid] = 1;
  });
  const rows = [];
  readTab_('HUNTING_DB').forEach(function (h) {
    const hid = String(h.hunt_id || '');
    if (!newFlow[hid]) return;
    if (String(h['Approval Status'] || '').trim() !== 'APPROVED') return;
    if (hasTask[hid]) return;
    if (String(h['Comments'] || '').indexOf('listing DELETED at go-live') >= 0) return;
    let card = {}; try { card = huntArchiveCard_(h, true); } catch (e) {}
    rows.push([hid, now_(), JSON.stringify(card)]);
  });
  const sh = pendingSendTab_();
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, 3).setValues(rows);
  const r = 'PENDING_SEND tab rebuilt: ' + rows.length + ' item(s) awaiting a lister';
  Logger.log(r);
  return r;
}

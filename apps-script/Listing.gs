/** Phase 4 — LISTING. The lister's LIMITED workspace (§8.2), the eBay Item ID gate (§8),
 * the binding two-stage timing chain (§8.0), the revision loop (§8.4) — all behind the
 * universal approval gate (§8.0b) with the §14 notifications.
 *
 * REALITY WINS over the spec on every header spelled here: the lister view is the live
 * 'UMAR- Selected Listing' tab (21 cols A–U, 'E-Bey Caluclator + £4', trailing spaces and
 * embedded newlines intact) and the revision sheet is the live 'HAMZA UMAR -  Listing
 * Revision' tab, whose 'Requested by' column is really headed 'Zain Bhai' and whose 'Item ID'
 * column is really '<ACCOUNT> item id'. Both are resolved against the sheet, never assumed.
 *
 * §4.2/RL-4: no profit, ROI or analysis value is computed, read or emitted anywhere in this
 * file — that is why Brain.gs is never called here. The 21-column payload is BUILT from a
 * fixed whitelist, so a profit column cannot arrive and then be filtered out. */

// ---------- §8.0 clocks (UK windows, PKT display, absolute ISO storage) ----------
const LISTING_TZ_UK = 'Europe/London';
const LISTING_TZ_PKT = 'Asia/Karachi';
const LISTING_GO_LIVE_UK_HOUR = 19;                 // §8.0.1 day 0 — new listings go live 7:00 PM UK
const LISTING_REVISION_UK = { start: 13, end: 17 }; // §8.0.2 +72h — real revision, 1:00–5:00 PM UK
const LISTING_CAMPAIGN_UK = { start: 17, end: 22 }; // §8.0.3 campaign testing, 5:00–10:00 PM UK
const LISTING_REVISION_AFTER_HOURS = 72;
const LISTING_REVISION_DAY_OFFSET = 3;              // the +72h revision lands on day 3's UK window
// Lahore's Shift 2 runs to 01:00 UK, so an Item ID logged in the small hours still belongs to
// the previous UK listing day — day 0 only rolls over at 07:00 UK.
const LISTING_DAY0_ROLLOVER_UK_HOUR = 7;
// §8.0 gives no clock for supplier_add; the listing sells from go-live, so the suppliers are
// due by the next go-live boundary (24h after this listing went live).
const LISTING_SUPPLIER_DUE_HOURS = 24;

// §7's TASKS type enum has no 'listing_revision_72h'; §8.0 names the auto-task that. The row
// carries the enum type 'listing_revision' and wears the §8.0 name as its title marker.
const LISTING_KIND_72H = 'listing_revision_72h';
const LISTING_CAMPAIGN_RELEASE_REF = 'campaign-release:';

// ---------- §8.2 the 21 LIMITED columns ----------
// Keys are the live 'UMAR- Selected Listing' headers byte-for-byte; `from` lists the hunting
// (§8.1) headers each one is fed by, so the map is idempotent on an already-limited row.
const LISTING_LIMITED_MAP = [
  { to: 'Listing Update', from: ['Listing Update', 'Listing Status'], def: 'Pending ' },
  { to: 'Selected Date', from: ['Selected Date', 'Date Added'], def: '' },
  { to: 'Seasonal', from: ['Seasonal'], def: '' },
  { to: 'Main Keyword Terapeak link ', from: ['Main Keyword Terapeak link'], def: '' },
  { to: 'Image Link of avg sold price ', from: ['Image Link of avg sold price'], def: '' },
  { to: 'Image Link of Zik analytics', from: [], def: '' },   // 19 Dec 2026: Zik retired
  { to: 'Terapeak overview', from: ['Terapeak overview'], def: '' },
  { to: 'Temu Link', from: ['Temu Link'], def: '' },
  { to: 'Product Link 1 Main supplier\n\n\nAdded in supplier sheet', from: ['Product Link 1 Main supplier\n\n\nAdded in supplier sheet', 'Product Link 1 Main supplier'], def: '' },
  { to: 'Product Link 2\n\n', from: ['Product Link 2'], def: '' },
  { to: 'Product Link 3', from: ['Product Link 3'], def: '' },
  { to: 'Ebay Link ', from: ['Ebay Link'], def: '' },
  { to: 'Title', from: ['Title'], def: '' },
  { to: 'Image Link ', from: ['Image Link'], def: '' },
  { to: 'IMAGE ', from: ['IMAGE'], def: '' },
  { to: 'DESCRIPTION', from: ['DESCRIPTION'], def: '' },
  { to: 'Category', from: ['Category'], def: '' },
  { to: 'Source Price', from: ['Source Price'], def: '' },
  { to: 'E-Bey Caluclator + £4', from: ['E-Bey Caluclator + £4'], def: '' },
  { to: 'CPC Selling Chance', from: ['CPC Selling Chance'], def: '' },
  { to: 'CPC Update For Zain', from: ['CPC Update For Zain'], def: '' },
];

// §8.2 "No profit/ROI/analysis" — asserted against the built payload, never used to filter it.
const LISTING_FORBIDDEN_COLS = ['Our Profit', 'ROI', 'Profit', 'Order Earning', 'Sell Through', 'Competitors',
  'TOP THREE SALES', 'Total Competitors on main keyword', "Total Competitors on main keyword's search bar",
  'Price Range ANALYSIS', 'Sold Unit ANALYSIS', 'Selected By', 'Approval Status', 'Comments', 'Comment', 'Account Selected'];

const LISTING_SELECTED_TABS = ['UMAR- Selected Listing', 'Selected Listing'];
// Col O of that tab is the sheet's own =IMAGE(N) formula — it stays out of the write whitelist
// so the portal can never overwrite a formula with text (the Sheet Contract).
const LISTING_SELECTED_FORMULA_COLS = ['IMAGE '];
const LISTING_SHEET_PENDING = 'Pending ';           // live dropdown values, trailing spaces included
const LISTING_SHEET_DONE = 'Listing Done ';

// ---------- §8.4 revision row ----------
const LISTING_REVISION_TABS = ['HAMZA UMAR -  Listing Revision', 'Listing Revision'];
const LISTING_REVISION_COLS = ['Date', 'Requested by', 'Comment', 'Item Link', 'Item ID', 'Issue/Changes in Listing',
  'Updated By', 'Sold before', 'Sold After/72 Hrs', 'Observation', 'Next Step to update', 'Sold'];
const LISTING_REVISION_REQUESTER_CANDIDATES = ['Requested by', 'Zain Bhai'];

const LISTING_WORKSPACE_ROLES = ['Item Lister', 'Listing Manager', 'Team Lead'];   // org §2: Yousaf works half-time in Listing
const LISTING_REVISIT_ROLES = ['Advertising Manager', 'Listing Manager'];
const LISTING_MAX_TEXT = 1000;

// ---------- §8.2 payload builder (EXPORTED — Hunting.gs calls this) ----------
/** The §8.2 subset, keyed by the live lister headers. Profit/ROI/analysis are absent by
 * construction: only LISTING_LIMITED_MAP targets are ever emitted, whatever the input row
 * carries. Accepts a HUNTING_DB record, a raw hunting-sheet row, or an already-limited row. */
function listingBuildLimitedPayload_(huntRow) {
  const index = listingIndexRow_(huntRow);
  const out = {};
  LISTING_LIMITED_MAP.forEach(function (col) {
    let value = '';
    for (let i = 0; i < col.from.length; i++) {
      const hit = index[listingNormHeader_(col.from[i])];
      if (hit !== undefined && hit !== null && String(hit) !== '') { value = hit; break; }
    }
    out[col.to] = value === '' ? col.def : value;
  });
  listingAssertNoProfit_(out);
  return out;
}

function listingAssertNoProfit_(payload) {
  const denied = {};
  LISTING_FORBIDDEN_COLS.forEach(function (h) { denied[listingNormHeader_(h)] = true; });
  if (typeof PROFIT_FIELDS !== 'undefined') PROFIT_FIELDS.forEach(function (h) { denied[listingNormHeader_(h)] = true; });
  if (typeof PII_FIELDS !== 'undefined') PII_FIELDS.forEach(function (h) { denied[listingNormHeader_(h)] = true; });
  Object.keys(payload || {}).forEach(function (k) {
    if (denied[listingNormHeader_(k)]) throw new Error('§8.2 violation: ' + k + ' can never reach a lister payload');
  });
  return payload;
}

function listingNormHeader_(s) {
  if (typeof bridgeNormalizeHeader_ === 'function') return bridgeNormalizeHeader_(s);
  if (s === null || s === undefined) return '';
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function listingIndexRow_(row) {
  const index = {};
  if (!row || typeof row !== 'object') return index;
  Object.keys(row).forEach(function (k) {
    const n = listingNormHeader_(k);
    if (!n || index[n] !== undefined) return;
    index[n] = row[k];
  });
  return index;
}

// ---------- §8.0 timing ----------
function listingPad2_(n) { return (n < 10 ? '0' : '') + n; }

function listingUkOffsetMs_(dateObj) {
  const z = Utilities.formatDate(dateObj, LISTING_TZ_UK, 'Z');       // '+0100' in BST, '+0000' in GMT
  const sign = z.charAt(0) === '-' ? -1 : 1;
  return sign * ((Number(z.substr(1, 2)) * 60 + Number(z.substr(3, 2))) * 60000);
}

/** The absolute instant of a UK wall-clock time. The offset is read from the zone at that
 * instant, so BST and GMT are both correct and no offset is ever hardcoded. */
function listingUkInstant_(ukYmd, hour, minute) {
  const asUtc = Date.parse(ukYmd + 'T' + listingPad2_(hour) + ':' + listingPad2_(minute) + ':00Z');
  if (isNaN(asUtc)) throw new Error('bad UK date');
  let d = new Date(asUtc);
  for (let i = 0; i < 3; i++) {
    const next = new Date(asUtc - listingUkOffsetMs_(d));
    if (next.getTime() === d.getTime()) break;
    d = next;
  }
  return d;
}

function listingUkYmd_(dateObj) { return Utilities.formatDate(dateObj, LISTING_TZ_UK, 'yyyy-MM-dd'); }

function listingShiftUkDays_(ukYmd, days) {
  const noon = Date.parse(ukYmd + 'T12:00:00Z') + days * 86400000;   // noon anchor — never crosses a DST edge
  return Utilities.formatDate(new Date(noon), 'UTC', 'yyyy-MM-dd');
}

function listingClock_(dateObj, tz) { return Utilities.formatDate(dateObj, tz, 'h:mm a'); }

/** A §8.0 window as absolute PKT ISO plus the two labels staff read: UK (the business clock)
 * and PKT (their own). */
function listingWindow_(ukYmd, win) {
  const start = listingUkInstant_(ukYmd, win.start, 0);
  const end = listingUkInstant_(ukYmd, win.end, 0);
  return {
    uk_date: ukYmd,
    start_pkt: taskPktIso_(start), end_pkt: taskPktIso_(end),
    uk: listingClock_(start, LISTING_TZ_UK) + ' – ' + listingClock_(end, LISTING_TZ_UK) + ' UK',
    pkt: listingClock_(start, LISTING_TZ_PKT) + ' – ' + listingClock_(end, LISTING_TZ_PKT) + ' PKT',
  };
}

function listingGoLiveDay_(at) {
  let ymd = listingUkYmd_(at);
  if (Number(Utilities.formatDate(at, LISTING_TZ_UK, 'H')) < LISTING_DAY0_ROLLOVER_UK_HOUR) ymd = listingShiftUkDays_(ymd, -1);
  return { ymd: ymd, goLive: listingUkInstant_(ymd, LISTING_GO_LIVE_UK_HOUR, 0) };
}

/** The whole §8.0 chain from one moment: day 0 go-live → +72h revision window → same-day
 * campaign testing window. */
function listingChain_(at) {
  const day0 = listingGoLiveDay_(at);
  const revYmd = listingShiftUkDays_(day0.ymd, LISTING_REVISION_DAY_OFFSET);
  return {
    day0_uk_date: day0.ymd,
    go_live_pkt: taskPktIso_(day0.goLive),
    go_live_uk: listingClock_(day0.goLive, LISTING_TZ_UK) + ' UK',
    plus_72h_pkt: taskPktIso_(new Date(day0.goLive.getTime() + LISTING_REVISION_AFTER_HOURS * 3600000)),
    supplier_due_pkt: taskPktIso_(new Date(day0.goLive.getTime() + LISTING_SUPPLIER_DUE_HOURS * 3600000)),
    revision: listingWindow_(revYmd, LISTING_REVISION_UK),
    campaign: listingWindow_(revYmd, LISTING_CAMPAIGN_UK),
  };
}

/** Ad-hoc revisions (§8.4) run in the same daily 1:00–5:00 PM UK window as the 72-hour one. */
function listingNextRevisionWindow_(at) {
  let ymd = listingUkYmd_(at);
  if (listingUkInstant_(ymd, LISTING_REVISION_UK.end, 0).getTime() <= at.getTime()) ymd = listingShiftUkDays_(ymd, 1);
  return listingWindow_(ymd, LISTING_REVISION_UK);
}

// ---------- the lister's workspace (§8.2) ----------
function actionMyListingWork_(payload, ctx) {
  const role = ctx.user.role;
  if (LISTING_WORKSPACE_ROLES.indexOf(role) < 0 && !isMgmt_(role, ctx.ident.email)) throw new Error('role has no listing workspace');
  const me = normalizeEmail(ctx.ident.email);
  const withCompleted = String(payload.include_completed || '') === 'true';
  /* 4 Oct (owner): a go-live publisher sees every waiting listing draft, whoever it is assigned to. */
  const pool = listingGoLivePublishers_();
  const shared = pool.indexOf(me) >= 0 ? pool : [];

  const listings = [], revisions = [];
  readTab_('TASKS').forEach(function (t) {
    const owner = normalizeEmail(t.assigned_to);
    const type = String(t.type || '');
    if (owner !== me && !(type === 'listing_new' && shared.indexOf(owner) >= 0)) return;
    if (type !== 'listing_new' && type !== 'listing_revision') return;
    const status = String(t.status || '');
    if (!withCompleted && status === TASK_STATUS_COMPLETED) return;

    const rec = {
      task_id: String(t.task_id || ''), type: type, account: String(t.account || ''), assigned_to: String(t.assigned_to || ''),
      item_id: String(t.item_id || ''), title: String(t.title || ''), status: status,
      priority: String(t.priority || ''), deadline_pkt: taskPktIso_(t.deadline_pkt),
      comments: String(t.comments || ''), submission_note: String(t.submission_note || ''),
      submitted_at: taskPktIso_(t.submitted_at), created_at: taskPktIso_(t.created_at),
      details_text: String(t.details || ''), sort: taskMs_(t.deadline_pkt),
    };
    if (type === 'listing_new') {
      const limited = listingBuildLimitedPayload_(listingParseDetails_(t.details));
      listingAssertNoProfit_(limited);
      rec.listing = stripForRole_(limited, role, ctx.ident.email);
      if (listingIsJson_(t.details)) rec.details_text = '';
      listings.push(rec);
    } else {
      rec.is_72h = listingIs72h_(t);
      revisions.push(rec);
    }
  });

  const bySoonest = function (a, b) { return (isNaN(a.sort) ? Infinity : a.sort) - (isNaN(b.sort) ? Infinity : b.sort); };
  listings.sort(bySoonest);
  revisions.sort(bySoonest);
  [listings, revisions].forEach(function (set) { set.forEach(function (r) { delete r.sort; }); });

  const chain = listingChain_(new Date());
  return {
    listings: stripForRole_(listings, role, ctx.ident.email),
    revisions: stripForRole_(revisions, role, ctx.ident.email),
    columns: LISTING_LIMITED_MAP.map(function (c) { return c.to; }),
    timing: { go_live_uk: chain.go_live_uk, revision_window_uk: chain.revision.uk, revision_window_pkt: chain.revision.pkt, campaign_window_uk: chain.campaign.uk },
  };
}

function listingIsJson_(details) {
  const s = String(details || '').trim();
  return s.charAt(0) === '{';
}

/** Hunting.gs stores listingBuildLimitedPayload_() as JSON in TASKS.details; anything else is
 * treated as free text and yields an empty (still valid) 21-column payload. */
function listingParseDetails_(details) {
  if (!listingIsJson_(details)) return {};
  let parsed = null;
  try { parsed = JSON.parse(String(details)); } catch (e) { return {}; }
  if (!parsed || typeof parsed !== 'object') return {};
  if (parsed.listing && typeof parsed.listing === 'object') return parsed.listing;
  return parsed;
}

// ---------- §8 the Item ID gate ----------
/** One atomic call: the listing task goes to `Submitted — awaiting approval` (§8.0b — it never
 * self-completes), and the three downstream jobs of §8 are created. Re-entering the same Item
 * ID re-submits nothing and duplicates nothing (RL-6): each downstream task's existence is
 * keyed on (type, item_id) in TASKS, so a retry after a timeout only fills in what a
 * half-finished first attempt left missing. */
function actionEnterItemId_(payload, ctx) {
  const itemId = taskItemId_(payload.item_id);
  if (!itemId) throw new Error('item_id required');
  /* 30 Aug (owner, go-live desk): the publisher types the FINAL eBay title beside the Item ID;
     it lands on the task and in the engine's permanent go-live record. Optional — an empty
     title keeps the hunt's own product name. */
  const finalTitle = String(payload.title || '').trim().slice(0, 160);
  const note = String(payload.note || '').trim().slice(0, LISTING_MAX_TEXT) || ('Item ID ' + itemId + ' entered — the listing is live.');
  /* 1 Oct (owner): Zaid picks the campaign type at go-live, on listing quality — it rides the
     campaign_set task to the Advertising Manager and the engine's permanent go-live record. */
  let campaignType = '';
  try { campaignType = huntAdvertisingType_(payload.campaign_type, false); }
  catch (e) { throw new Error(SAFE_ERROR_PREFIX + 'unknown campaign type — pick one from the list'); }

  const sh = tasksSheet_();
  const chain = listingChain_(new Date());
  const stamp = now_();
  let rec = null, approver = '', idempotent = false;
  const made = { campaign_set: null, revision: null };   // 14 Oct: supplier_add retired
  const postCalls = [];   // 1 Oct: every best-effort engine post rides ONE parallel fetchAll after the chain

  const pre = taskFind_(sh, payload.task_id);          // heavy read outside the lock (tranche 2)
  const publisher = listingIsGoLivePublisher_(ctx.ident.email);   // 4 Oct: the shared desk — read before the lock
  let mine = true;
  const lock = LockService.getScriptLock();
  try {
    try { lock.waitLock(15000); }
    catch (lockErr) { throw new Error(SAFE_ERROR_PREFIX + 'the tasks sheet is busy right now — give it a moment and press “Make live” again'); }
    const found = taskVerify_(sh, pre, payload.task_id);
    rec = found.rec;
    if (String(rec.type || '') !== 'listing_new') throw new Error(SAFE_ERROR_PREFIX + 'that draft is not a listing task any more — press Refresh');
    mine = normalizeEmail(rec.assigned_to) === normalizeEmail(ctx.ident.email);
    if (!mine && !publisher) throw new Error(SAFE_ERROR_PREFIX + 'this draft is not assigned to you');

    const status = String(rec.status || '');
    const carried = String(rec.item_id || '').trim();
    /* Already published — it carries an Item ID AND sits on a terminal status. Re-entering must not
       force a new Item ID over a listing that is already live, nor build the §8 chain twice; it only
       clears the leftover draft flag so the draft finally leaves the go-live desk. (The stale
       "Completed but still flagged as draft" case that was jamming the desk, 6 Sept.) */
    if (carried && (status === TASK_STATUS_SUBMITTED || status === TASK_STATUS_COMPLETED)) {
      try { taskWrite_(sh, found, { comments: listingMergeFlag_(rec.comments, null), updated_at: stamp }); } catch (e2) {}
      return { ok: true, item_id: carried, task_id: String(rec.task_id), already_live: true,
        note: 'Already live as Item ID ' + carried + ' — cleared the leftover draft flag.' };
    }
    if (carried && carried !== itemId) throw new Error(SAFE_ERROR_PREFIX + 'this draft already carries Item ID ' + carried + ' — press Refresh');
    if (status !== TASK_STATUS_WORKING && status !== TASK_STATUS_UPDATED) throw new Error(SAFE_ERROR_PREFIX + 'this listing task is not in progress (status: ' + (status || 'unknown') + ') — press Refresh');

    /* THE go-live write comes FIRST — mark the task Submitted, save the Item ID and final title, and
       CLEAR the draft flag — so the listing goes live and leaves the desk even if a downstream
       sub-task hiccups. The §8 chain (campaign · supplier · 72h revision) is created best-effort
       below; each is idempotent on (type, item_id), so a retry only fills what a half-finished
       attempt missed. Sub-task creation used to run BEFORE this, so any throw there (a busy sheet, a
       missing role, a bad detail) failed the whole publish with "request failed" and the draft came
       straight back. (owner, 6 Sept — "still not entered, request failed".) */
    const total = (Number(rec.time_taken_min) || 0) + taskElapsedMin_(rec.updated_at, taskMs_(stamp));
    /* Owner, 10 Sept ("why does Zaid have to approve his own tasking? he is the one who added the
       item id"): entering the Item ID IS the approval — the go-live actor is the approver, so the
       task completes right here instead of queueing on his own desk as paperwork. */
    const patch = {
      item_id: itemId, status: TASK_STATUS_COMPLETED, submitted_at: stamp, decided_at: stamp,
      submission_note: note, updated_at: stamp, time_taken_min: total,
      comments: listingMergeFlag_(rec.comments, null),   // R7-4: the flag is resolved at go-live; return-note history stays
    };
    if (finalTitle) { patch.title = finalTitle; }
    if (!mine) { patch.assigned_to = ctx.ident.email; }   // 4 Oct: the completed task names who made it live (lister-truth law: a go-live person, never the lister)
    taskWrite_(sh, found, patch);
    approver = String(rec.assigned_by || '').trim();
  } finally { lock.releaseLock(); }

  /* §8 chain — OUTSIDE the lock (8 Sept overload work): the go-live write above already landed
     inside the lock, so the listing is live and off the go-live desk. These three sub-tasks are
     best-effort and idempotent on (type,item_id) via listingFindTask_, and appendRow is atomic —
     holding the GLOBAL script lock across them (plus a full TASKS re-read) was the longest hot-path
     lock in the codebase and serialised every other portal write behind it. */
  if (rec) {
    const all = listingTasksSlim_();
    const account = String(rec.account || '');
    const limited = listingBuildLimitedPayload_(listingParseDetails_(rec.details));
    const product = String(limited['Title'] || rec.title || '');

    // ① campaign_set → Advertising Manager (best-effort — NEVER undoes the go-live above)
    try {
      const adv = listingPickForRole_('Advertising Manager', payload.campaign_assignee, all, 'campaign_set');
      const haveCampaign = listingFindTask_(all, 'campaign_set', itemId);
      if (haveCampaign) made.campaign_set = { task_id: String(haveCampaign.task_id), existing: true, assigned_to: String(haveCampaign.assigned_to) };
      else if (adv) {
        const cid = listingCreateTask_(sh, {
          type: 'campaign_set', account: account, item_id: itemId, title: 'campaign_set — Item ID ' + itemId,
          details: listingLines_([
            'Item ID: ' + itemId, 'Listing: ' + product,
            'CPC Selling Chance: ' + (campaignType || String(limited['CPC Selling Chance'] || '')) +
              (campaignType ? ' (chosen at go-live by ' + String(ctx.user.name || 'the go-live desk') +
                (String(limited['CPC Selling Chance'] || '') && campaignType !== String(limited['CPC Selling Chance']) ? ' — the hunt said ' + String(limited['CPC Selling Chance']) : '') + ')' : ''),
            'Testing window: ' + chain.campaign.uk + ' (' + chain.campaign.pkt + ') on ' + chain.campaign.uk_date,
            'Fires when the 7-day revision is approved (§8.0).',
          ]),
          assigned_by: String(rec.assigned_by || ''), assigned_to: adv.email,
          priority: String(rec.priority || ''), deadline_pkt: chain.campaign.end_pkt, stamp: stamp,
        });
        if (cid) made.campaign_set = { task_id: cid, existing: false, assigned_to: adv.email };
      }
    } catch (subErr) { /* best-effort — the listing is already live */ }

    /* ② supplier_add — RETIRED (owner, 14 Oct): "remove all the supplier add tasking from the
       portal — the central sheet system is working quite well." Every go-live used to hand an
       Order Processor a task to copy the hunt's supplier links onto the Central Main Sheet. The
       sheet is now kept properly by hand, so the task was asking for work already done. Nothing
       about SUPPLIER LINKS changes: the hunt's links still ride into the go-live record, the
       Sourcing page still saves and shows them, and the order screens still hand the processor
       the buying link on the order itself — only the chasing task is gone. */

    /* the lister's keyword/SEO research was saved under task:<id> at draft time — move it onto
       the real Item ID the moment one exists, so Zain's desk shows it against the listing. */
    postCalls.push({ action: 'ladderResearchRekey', payload: { task_id: String(rec.task_id || ''), item_id: itemId, account: account } });
    /* ③ +72h revision — RETIRED as a direct task (owner, 10 Sept): the LISTING LADDER owns the
       72-hour step now. The engine's ladderWatch queues the item on the Advertising Manager's
       72-hours Revision page at eBay's own +72h; his keyword decision raises the lister task
       (tiered) through ladderTask. Spawning one here too gave every go-live a redundant task. */
    made.revision = { ladder: true };
  }

  /* The permanent record (30 Aug): item → title + the hunt's AliExpress link, in the engine's
     own database, so the order screens can hand the processor a buying link the moment the
     first order lands — before anyone has filled the Central Main Sheet row. Best-effort. */
  try {
    const lim2 = listingBuildLimitedPayload_(listingParseDetails_(rec.details));
    postCalls.push({ action: 'goliveRecord', payload: {
      item_id: itemId, account: String(rec.account || ''),
      title: finalTitle || String(lim2['Title'] || rec.title || ''),
      ali_link: String(lim2['Product Link 1 Main supplier\n\n\nAdded in supplier sheet'] || ''),
      campaign_type: campaignType,
      lister: listingTrueLister_(rec), by: ctx.ident.email, at: now_(),
    } });
  } catch (e) { /* the sheet chain still stands; the record fills on the next go-live touch */ }

  // A repeat entry re-reports the same tasks, but a downstream task that was never created
  // (a half-finished first attempt) is still created, notified and logged here.
  if (!idempotent) logActivity_(ctx.ident.email, 'ENTER_ITEM_ID', String(rec.task_id), '', itemId, 'go-live ' + chain.go_live_uk + ' ' + chain.day0_uk_date + ' · revision ' + chain.revision.uk_date);
  ['campaign_set', 'revision'].forEach(function (k) {
    if (made[k] && !made[k].existing) logActivity_(ctx.ident.email, 'CREATE_TASK', made[k].task_id, '', TASK_STATUS_PENDING, k + ' → ' + made[k].assigned_to + ' (item ' + itemId + ')');
  });

  if (!idempotent) {
    const msg = ctx.user.name + ' submitted "' + String(rec.title || '') + '" for approval — ' + note.slice(0, 200);
    // 10 Sept: the task self-completed at go-live — the bell tells the lister it is done, not the approver to rubber-stamp it.
    if (approver) notify_(approver, 'Task completed', msg, 'task:' + String(rec.task_id));
    else notifyManagement_('Task submitted', msg, 'task:' + String(rec.task_id));
  }

  if (made.campaign_set && !made.campaign_set.existing) {
    notify_(made.campaign_set.assigned_to, 'Task assigned',
      '🔵 Campaign task queued · ' + String(rec.account || '') + ' · ' + itemId +
      (rec.title ? ' · ' + String(rec.title).slice(0, 55) : '') + ' — set the campaign in the UK testing window ' +
      chain.campaign.uk + ' (' + chain.campaign.pkt + ' Pakistan) on ' + chain.campaign.uk_date +
      ', once the 72-hour revision is approved. It will unlock by itself.',
      'task:' + made.campaign_set.task_id);
  } else if (!made.campaign_set) {
    notifyManagement_('Task assigned',
      '🔴 Nobody to set the campaign · ' + String(rec.account || '') + ' · ' + itemId +
      ' — there is no approved Advertising Manager to route the campaign_set task to. The item will list but never advertise → approve or assign an Advertising Manager.',
      'task:' + String(rec.task_id));
  }
  if (made.revision && !made.revision.existing) {
    notify_(made.revision.assigned_to, 'Task assigned',
      '🔵 72-hour revision due · ' + String(rec.account || '') + ' · ' + itemId +
      (rec.title ? ' · ' + String(rec.title).slice(0, 55) : '') + ' — selected for revision by the automated system. UK window ' +
      chain.revision.uk + ' (' + chain.revision.pkt + ' Pakistan) on ' + chain.revision.uk_date + ' → open My tasks.',
      'task:' + made.revision.task_id);
  }

  /* R8-2c: the moment an item goes live, its provenance is history — who hunted it, who listed
     it. Engine-side row, best-effort: a bridge hiccup must never fail the go-live itself. */
  if (!idempotent) {
    try {
      const hunter = listingHunterFor_(rec);
      const parsedD = listingParseDetails_(rec.details);
      postCalls.push({ action: 'provenanceSet', payload: {
        item_id: itemId, account: String(rec.account || ''),
        lister_email: listingTrueLister_(rec),
        hunter_email: hunter ? String(hunter.email) : '',
        hunt_id: hunter ? String(hunter.hunt_id) : String((parsedD && parsedD.hunt_id) || ''),
      } });
    } catch (e) { logActivity_('system', 'R8_PROV_FAIL', itemId, '', '', String(e && e.message || e).slice(0, 120)); }
  }

  try { enginePostAll_(postCalls); } catch (e) { /* best-effort — the listing is already live */ }
  const mirrorPayload = listingBuildLimitedPayload_(listingParseDetails_(rec.details));
  const mirror = listingQueueListingDone_(String(rec.account || ''), String(mirrorPayload['Title'] || ''), ctx.ident.email);
  return {
    task_id: String(rec.task_id), item_id: itemId,
    status: idempotent ? String(rec.status || '') : TASK_STATUS_SUBMITTED,
    submitted_at: idempotent ? taskPktIso_(rec.submitted_at) : stamp,
    idempotent: idempotent, timing: chain, tasks: made, mirror: mirror,
  };
}

// ---------- §8.4 the revision loop ----------
/** Creation form = {Employee name, Item ID, Changes required, Comments}. Creator rights are
 * §4.3's, shared with Tasks.gs so there is one gate: Management (Zaid included), Ops Head,
 * Team Lead and the Advertising Manager (Zain). */
function actionCreateRevision_(payload, ctx) {
  if (!taskCanCreate_(ctx.user.role, ctx.ident.email, 'listing_revision')) throw new Error('role may not create a revision');
  const itemId = taskItemId_(payload.item_id);
  if (!itemId) throw new Error('item_id required');
  const changes = String(payload.changes_required || '').trim().slice(0, LISTING_MAX_TEXT);
  if (!changes) throw new Error('changes required');
  const comments = String(payload.comments || '').trim().slice(0, LISTING_MAX_TEXT);
  const itemLink = listingUrl_(payload.item_link);

  const employee = listingResolveUser_(payload.employee_email, payload.employee_name);
  if (!employee) throw new Error('employee is not an approved portal user');
  const revManTo = listingRevisionOverride_() || employee.email;   // owner 9 Sept: two-week desk override

  const win = listingNextRevisionWindow_(new Date());
  const stamp = now_();
  let taskId = '', account = String(payload.account || '').trim();

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    if (!account) {
      readTab_('TASKS').forEach(function (t) {
        if (account) return;
        if (String(t.item_id || '').trim() === itemId && String(t.account || '').trim()) account = String(t.account).trim();
      });
    }
    taskId = listingCreateTask_(tasksSheet_(), {
      type: 'listing_revision', account: account, item_id: itemId,
      title: 'listing_revision — Item ID ' + itemId,
      details: listingLines_([
        'Item ID: ' + itemId,
        'Item Link: ' + itemLink,
        'Issue/Changes in Listing: ' + changes,
        'Comment: ' + comments,
        'Requested by: ' + ctx.user.name,
        'Window: ' + win.uk + ' (' + win.pkt + ') on ' + win.uk_date,
      ]),
      assigned_by: ctx.ident.email, assigned_to: revManTo,
      priority: String(payload.priority || '').slice(0, 40), deadline_pkt: win.end_pkt, stamp: stamp,
    });
  } finally { lock.releaseLock(); }
  try { if (taskId) engineTaskPush_(taskId); } catch (e) {}   // 3 Sept: revision on the lister's board at once

  logActivity_(ctx.ident.email, 'CREATE_REVISION', taskId, '', itemId, 'to ' + revManTo + ' · ' + changes.slice(0, 120));
  /* R8-0a (the Irfan bug): a Product Hunter has no My-listings screen — pointing a hunter at
     "My tasks" left the revision invisible in practice. The bell now names the screen that
     actually shows it richly for their role. */
  let empRole = '';
  readTab_('USERS').forEach(function (u) { if (normalizeEmail(u.email) === normalizeEmail(revManTo)) empRole = String(u.role || ''); });
  const whereTo = empRole === 'Product Hunter' ? 'open your Hunting dashboard — it is on your Revisions panel' : 'open My tasks';
  notify_(revManTo, 'Task assigned',
    '🔵 Revision requested by ' + ctx.user.name + ' · ' + itemId + ' — change this: ' + changes.slice(0, 200) +
    '. UK window ' + win.uk + ' (' + win.pkt + ' Pakistan) on ' + win.uk_date + ' → ' + whereTo + '.',
    'task:' + taskId);

  const mirror = listingMirrorRevision_(account, {
    'Date': new Date(), 'Comment': comments, 'Item Link': itemLink, 'Item ID': itemId,
    'Issue/Changes in Listing': changes, 'Updated By': employee.name, 'Requested by': ctx.user.name,
  }, itemId, ctx.ident.email);

  return { task_id: taskId, item_id: itemId, account: account, assigned_to: employee.email, deadline_pkt: win.end_pkt, window: win, mirror: mirror };
}

/** The 72-hour revisit capture (§8.4): Sold before · Sold After/72 Hrs · Observation · Next
 * Step to update. The row moves to `Updated` for its own lister — never to Completed (§8.0b). */
function actionRevisionRevisit_(payload, ctx) {
  const soldBefore = listingUnits_(payload.sold_before, 'Sold before');
  const soldAfter = listingUnits_(payload.sold_after_72hrs, 'Sold After/72 Hrs');
  const observation = String(payload.observation || '').trim().slice(0, LISTING_MAX_TEXT);
  const nextStep = String(payload.next_step || '').trim().slice(0, LISTING_MAX_TEXT);
  const sold = String(payload.sold || '').trim().slice(0, 200);
  if (soldBefore === '' && soldAfter === '' && !observation && !nextStep && !sold) throw new Error('nothing to record');

  const sh = tasksSheet_();
  const stamp = now_();
  let rec = null, itemId = '', account = '', newStatus = '';

  const pre = taskFind_(sh, payload.task_id);          // heavy read outside the lock (tranche 2)
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const found = taskVerify_(sh, pre, payload.task_id);
    rec = found.rec;
    if (String(rec.type || '') !== 'listing_revision') throw new Error('not a revision task');
    const me = normalizeEmail(ctx.ident.email);
    const mine = normalizeEmail(rec.assigned_to) === me;
    const requester = normalizeEmail(rec.assigned_by) === me;
    if (!mine && !requester && !isMgmt_(ctx.user.role, ctx.ident.email) && LISTING_REVISIT_ROLES.indexOf(ctx.user.role) < 0) throw new Error('not your revision');

    itemId = String(rec.item_id || '').trim();
    account = String(rec.account || '').trim();
    const status = String(rec.status || '');
    const line = '[' + stamp + '] ' + ctx.user.name + ' 72-hour revisit — ' + listingLines_([
      'Sold before: ' + soldBefore, 'Sold After/72 Hrs: ' + soldAfter,
      'Observation: ' + observation, 'Next Step to update: ' + nextStep, 'Sold: ' + sold,
    ]).replace(/\n/g, ' · ');
    const prior = String(rec.comments || '');
    const patch = { comments: (prior ? prior + '\n' : '') + line, updated_at: stamp };
    if (mine && (status === TASK_STATUS_WORKING || status === TASK_STATUS_UPDATED)) {
      patch.status = TASK_STATUS_UPDATED;
      newStatus = TASK_STATUS_UPDATED;
    } else {
      newStatus = status;
    }
    taskWrite_(sh, found, patch);
  } finally { lock.releaseLock(); }

  logActivity_(ctx.ident.email, 'REVISION_REVISIT', String(rec.task_id), '', newStatus, 'item ' + itemId);
  const mirror = listingMirrorRevisit_(account, itemId, {
    'Sold before': soldBefore, 'Sold After/72 Hrs': soldAfter, 'Observation': observation,
    'Next Step to update': nextStep, 'Sold': sold, 'Updated By': ctx.user.name,
  }, payload.sheet_row, ctx.ident.email);

  return { task_id: String(rec.task_id), item_id: itemId, status: newStatus, mirror: mirror };
}

/** §8.0.3 — the campaign fires the moment the 72-hour revision completes. Approval lands in
 * Tasks.gs, so this time trigger carries the release; the NOTIFICATIONS ref makes it once-only,
 * the same pattern escalateStaleSubmissions uses. */
function releaseCampaignAfterRevision() {
  const rows = readTab_('TASKS');
  const done = {};
  readTab_('NOTIFICATIONS').forEach(function (n) {
    const ref = String(n.ref || '');
    if (ref.indexOf(LISTING_CAMPAIGN_RELEASE_REF) === 0) done[ref.slice(LISTING_CAMPAIGN_RELEASE_REF.length)] = true;
  });

  const revised = {};
  rows.forEach(function (t) {
    if (String(t.type || '') !== 'listing_revision' || String(t.status || '') !== TASK_STATUS_COMPLETED) return;
    if (!listingIs72h_(t)) return;
    const id = String(t.item_id || '').trim();
    if (id) revised[id] = true;
  });

  const win = listingWindow_(listingUkYmd_(new Date()), LISTING_CAMPAIGN_UK);
  let count = 0;
  rows.forEach(function (t) {
    if (String(t.type || '') !== 'campaign_set' || String(t.status || '') === TASK_STATUS_COMPLETED) return;
    const id = String(t.item_id || '').trim();
    if (!id || !revised[id] || done[id]) return;
    notify_(String(t.assigned_to || ''), 'Task assigned',
      '🟠 Campaign window OPEN · ' + String(t.account || '') + ' · ' + id +
      ' — the 72-hour revision is approved. Set the campaign inside the UK testing window ' + win.uk +
      ' (' + win.pkt + ' Pakistan) or the slot is missed → open My tasks.',
      LISTING_CAMPAIGN_RELEASE_REF + id);
    logActivity_('system', 'CAMPAIGN_WINDOW_OPEN', String(t.task_id || ''), '', 'released', 'item ' + id + ' · ' + win.uk);
    count++;
  });
  return 'released ' + count + ' campaign_set task(s)';
}

/** 9 Oct (owner): the moment a listing_revision is APPROVED, the Advertising Manager gets the
 * campaign work for the revised listing. If the item still carries an OPEN campaign_set (the
 * go-live one, §8.0.3 — "fires when the revision is approved"), that task is rung rather than
 * duplicated; otherwise a fresh campaign_set is created and routed like every advertising task
 * (listingPickForRole_ → CONFIG adv_primary_*: Zain until the dated switch, then the primary).
 * Called from actionApproveTask_; returns what it did so the desk can say so. */
function listingCampaignAfterRevision_(rec, ctx) {
  const itemId = String(rec.item_id || '').trim();
  const account = String(rec.account || '');
  const who = ctx && ctx.user ? (ctx.user.name || ctx.ident.email) : 'management';
  if (!itemId) {
    notifyManagement_('Task assigned',
      '🟠 Revision "' + String(rec.title || '').slice(0, 50) + '" (' + account + ') was approved but carries NO item id — no campaign task could be raised. Create one by hand if the listing is live.',
      'task:' + String(rec.task_id));
    return { to: '', note: 'no item id — nothing raised' };
  }
  const changed = String(rec.submission_note || '').trim();
  const all = listingTasksSlim_();

  /* an OPEN campaign_set for this item = the go-live task still waiting on this very approval */
  let open = null;
  all.forEach(function (t) {
    if (open) return;
    if (String(t.type) === 'campaign_set' && String(t.item_id || '').trim() === itemId &&
        String(t.status || '') !== TASK_STATUS_COMPLETED) open = t;
  });
  if (open) {
    notify_(String(open.assigned_to || ''), 'Task assigned',
      '🟠 Campaign window OPEN · ' + account + ' · ' + itemId + ' — the revision was approved by ' + who +
      (changed ? '. What changed: ' + changed.slice(0, 250) : '') + ' → set the campaign now (My tasks).',
      'revcamp:' + String(rec.task_id));
    logActivity_(ctx && ctx.ident ? ctx.ident.email : 'system', 'REVISION_CAMPAIGN', String(rec.task_id), '', String(open.task_id), account + ' · ' + itemId + ' · open task rung');
    return { task_id: String(open.task_id), to: String(open.assigned_to || ''), existing: true };
  }

  const adv = listingPickForRole_('Advertising Manager', '', all, 'campaign_set');
  if (!adv) {
    notifyManagement_('Task assigned',
      '🔴 Revision approved on ' + itemId + ' (' + account + ') but there is NO approved Advertising Manager to take the campaign task → approve or assign one.',
      'task:' + String(rec.task_id));
    return { to: '', note: 'no Advertising Manager approved' };
  }
  const listing = String(rec.title || '').replace(/^.*?—\s*Item ID\s*\d+\s*/i, '').trim();
  const tid = listingCreateTask_(tasksSheet_(), {
    type: 'campaign_set', account: account, item_id: itemId,
    title: 'campaign_set — Item ID ' + itemId + ' (after revision)',
    details: listingLines_([
      'Item ID: ' + itemId,
      listing && listing !== rec.title ? 'Listing: ' + listing : '',
      'The listing was REVISED by ' + String(rec.assigned_to || 'its lister') + ' and the revision was approved by ' + who + '.',
      changed ? 'What changed: ' + changed.slice(0, 600) : '',
      'Set or re-check the campaign for the revised listing — the title, keywords, photos or price may have moved.',
      '[REVCAMP:' + String(rec.task_id) + ']',
    ].filter(String)),
    assigned_by: ctx && ctx.ident ? ctx.ident.email : 'system:revision', assigned_to: adv.email,
    priority: 'high', deadline_pkt: taskPktIso_(new Date(Date.now() + 24 * 3600000)), stamp: now_(),
  });
  if (!tid) return { to: '', note: 'account is paused — no automated task' };
  try { engineTaskPush_(tid); } catch (e) {}
  notify_(adv.email, 'Task assigned',
    '🔵 Campaign after revision · ' + account + ' · ' + itemId + ' — the listing was revised and management approved it' +
    (changed ? '. What changed: ' + changed.slice(0, 250) : '') + ' → set or adjust the campaign (My tasks, due in 24h).',
    'task:' + tid);
  logActivity_(ctx && ctx.ident ? ctx.ident.email : 'system', 'REVISION_CAMPAIGN', String(rec.task_id), '', tid, account + ' · ' + itemId + ' → ' + adv.email);
  return { task_id: tid, to: adv.email, existing: false };
}

// ---------- TASKS helpers ----------
/** Appends a TASKS row in DB_TABS order. The caller holds the script lock; the type is checked
 * against the §7 enum, and every auto-task starts Pending like any assigned task. */
/** Owner pause (4 Sept): a temporarily-closed account generates NO automated tasks. The list is
 * CONFIG.paused_accounts (comma-separated account names, matched case-insensitively). Cleared when
 * the account's next order arrives (engine orderSync calls accountResume). MANUAL management tasks
 * are unaffected — only the automated generators consult this. */
function accountPaused_(account) {
  const a = String(account || '').trim().toLowerCase();
  if (!a) return false;
  const raw = String(getConfig('paused_accounts') || '');
  if (!raw) return false;
  return raw.split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(String).indexOf(a) >= 0;
}

/** Resume a paused account (owner's "consider it once its next order arrives"): drops it from
 * CONFIG.paused_accounts. Callable from the engine's orderSync the moment a new order lands, or by
 * hand via engineRunJob {job:'accountResume', args:{account:'…'}}. Idempotent. */
function accountResume_(args) {
  const acc = String((args && (args.account != null ? args.account : args)) || '').trim();
  const before = String(getConfig('paused_accounts') || '');
  if (!acc) return { resumed: '', paused_accounts: before };
  const kept = before.split(',').map(function (s) { return s.trim(); })
    .filter(function (s) { return s && s.toLowerCase() !== acc.toLowerCase(); });
  r8SetConfig_('paused_accounts', kept.join(', '));
  try { logActivity_('system', 'ACCOUNT_RESUME', '', acc, 'removed from paused_accounts'); } catch (e) {}
  return { resumed: acc, paused_accounts: String(getConfig('paused_accounts') || '') };
}

/** The compact listing flag (draft / needinfo / needtime) rides one TASKS.comments line as
 * `@LFLAG@{json}` — the backend twin of the go-live desk's glFlag reader. */
function listingFlagOf_(comments) {
  const lines = String(comments || '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].indexOf('@LFLAG@') === 0) {
      try { const o = JSON.parse(lines[i].slice(7)); return (o && o.flag) ? o : null; } catch (e) { return null; }
    }
  }
  return null;
}

/* 11 Sept (owner: "why showing Zaid's name as product lister — Zaid is only making the listing
 * live"): by go-live time assigned_to is the go-live desk, not the lister. The draft flag the
 * lister left (@LFLAG@ line, still on the pre-resolve record in memory) carries the truth:
 * `from` = who the task was handed off from, `by` = who submitted the draft. */
function listingTrueLister_(rec) {
  const fl = listingFlagOf_(rec.comments);
  return normalizeEmail((fl && (fl.from || fl.by)) || rec.assigned_to || '');
}

function listingCreateTask_(sh, spec) {
  if (TASK_TYPES.indexOf(spec.type) < 0) throw new Error('unknown task type');
  if (!spec.assigned_to) throw new Error('assigned_to required');
  if (!spec.deadline_pkt) throw new Error('deadline_pkt required');
  // paused account → the automated chain creates nothing; caller treats '' as "not created".
  if (accountPaused_(spec.account)) {
    try { logActivity_('system', 'TASK_SKIP_PAUSED', String(spec.item_id || ''), String(spec.account || ''), String(spec.type || '')); } catch (e) {}
    return '';
  }
  const id = 'T' + Utilities.getUuid().slice(0, 8);
  const row = {
    task_id: id, type: spec.type, account: spec.account || '', item_id: spec.item_id || '',
    title: spec.title || '', details: spec.details || '', comments: '',
    assigned_by: spec.assigned_by || '', assigned_to: spec.assigned_to, priority: spec.priority || '',
    deadline_pkt: spec.deadline_pkt, status: TASK_STATUS_PENDING,
    created_at: spec.stamp, updated_at: spec.stamp, submitted_at: '', submission_note: '',
    approved_by: '', decided_at: '', time_taken_min: '',
  };
  sh.appendRow(DB_TABS.TASKS.map(function (col) { return row[col] === undefined ? '' : row[col]; }));
  return id;
}

function listingFindTask_(rows, type, itemId) {
  let hit = null;
  rows.forEach(function (t) {
    if (hit) return;
    if (String(t.type || '') === type && String(t.item_id || '').trim() === itemId) hit = t;
  });
  return hit;
}

function listingFind72h_(rows, itemId) {
  let hit = null;
  rows.forEach(function (t) {
    if (hit) return;
    if (String(t.type || '') !== 'listing_revision' || String(t.item_id || '').trim() !== itemId) return;
    if (listingIs72h_(t)) hit = t;
  });
  return hit;
}

function listingIs72h_(t) { return String(t.title || '').indexOf(LISTING_KIND_72H) === 0; }

/** Approved holders of a role; the named one wins, otherwise the lightest open queue does. */
/* 1 Oct (owner): two Advertising Managers. "until 15th October send all the tasks to Zain …
   after 15th make Malik Irfan Riaz Khan the primary tasks handler of advertising." A dated switch
   in CONFIG (adv_primary_email / adv_primary_from / adv_interim_email) — flip it there, no deploy.
   Returns the primary's email when that person is an approved Advertising Manager, else '' and
   the picker load-balances exactly as before. */
function listingAdvertisingPrimary_() {
  try {
    const from = String(getConfig('adv_primary_from') || CONFIG_DEFAULTS.adv_primary_from || '').slice(0, 10);
    const todayUk = Utilities.formatDate(new Date(), 'Europe/London', 'yyyy-MM-dd');
    const key = (from && todayUk >= from) ? 'adv_primary_email' : 'adv_interim_email';
    const email = normalizeEmail(getConfig(key) || CONFIG_DEFAULTS[key] || '');
    if (!email) return '';
    let ok = false;
    readTab_('USERS').forEach(function (u) {
      if (normalizeEmail(u.email) === email && String(u.status || '') === 'approved' && String(u.role || '') === 'Advertising Manager') ok = true;
    });
    return ok ? email : '';
  } catch (e) { return ''; }
}

/* 1 Oct (go-live desk "works very slow"): the §8 chain asks the TASKS tab two questions — does a
   (type, item_id) task exist, and who carries the least open load — yet readTab_ pulled EVERY
   column of every task (19 × ~1,200). Five columns, straight from the ranges. */
function listingTasksSlim_() {
  const sh = tasksSheet_();
  const lr = sh.getLastRow();
  if (lr < 2) return [];
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const want = ['task_id', 'type', 'item_id', 'assigned_to', 'status'];
  const cols = {};
  want.forEach(function (n) { const i = head.indexOf(n); if (i >= 0) cols[n] = sh.getRange(2, i + 1, lr - 1, 1).getValues(); });
  const out = [];
  for (let r = 0; r < lr - 1; r++) {
    const o = {};
    want.forEach(function (n) { o[n] = cols[n] ? cols[n][r][0] : ''; });
    if (String(o.task_id || '') === '') continue;
    out.push(o);
  }
  return out;
}

/* 1 Oct: the "Listing Done" mark on the account's central sheet is bookkeeping, not the go-live —
   it is queued (AGENT_QUEUE, kind listing_done) and landed by flushMirrorQueue within the hour,
   instead of opening an external workbook inside Zaid's publish click. */
function listingQueueListingDone_(account, title, actor) {
  if (!account || !String(title || '').trim()) return { ok: false, reason: 'nothing to mirror' };
  mirrorEnqueue_('listing_done', { account: account, title: String(title).trim(), actor: actor });
  return { ok: true, queued: true };
}

/* 18 Oct (owner): two Advertising Managers, split by DUTY — "campaign set task to m98msixteen,
   loss items task to m98mfour". The desk for a task TYPE: campaign_set → adv_campaign_email,
   loss_review → adv_loss_email, everything else → the dated primary above. Returns the email only
   when that person is an approved Advertising Manager right now; '' lets the picker load-balance,
   so a leaver or a typo in CONFIG never strands a task. */
function listingAdvertisingFor_(type) {
  const t = String(type || '');
  const key = t === 'campaign_set' ? 'adv_campaign_email' : (t === 'loss_review' ? 'adv_loss_email' : '');
  if (!key) return listingAdvertisingPrimary_();
  try {
    const email = normalizeEmail(getConfig(key) || CONFIG_DEFAULTS[key] || '');
    if (!email) return listingAdvertisingPrimary_();
    let ok = false;
    readTab_('USERS').forEach(function (u) {
      if (normalizeEmail(u.email) === email && String(u.status || '') === 'approved' && String(u.role || '') === 'Advertising Manager') ok = true;
    });
    return ok ? email : listingAdvertisingPrimary_();
  } catch (e) { return listingAdvertisingPrimary_(); }
}

/* Editor one-shots for the 18 Oct split. STATUS is read-only: the desk each task type resolves
   to, the raw CONFIG rows behind it, and every approved Advertising Manager. APPLY writes the two
   duty rows into CONFIG as the owner said them, and repairs adv_primary_email if the sheet still
   names an address that is no longer an approved Advertising Manager (the 6 Oct rename left a
   dead m98mtweleve in some copies) — then forgets the config cache so the change is live now. */
function advRoutingStatus() {
  const keys = ['adv_campaign_email', 'adv_loss_email', 'adv_primary_email', 'adv_primary_from', 'adv_interim_email'];
  const cfgRows = {};
  readTab_('CONFIG').forEach(function (r) { if (keys.indexOf(String(r.key)) >= 0) cfgRows[String(r.key)] = String(r.value); });
  const advs = [];
  readTab_('USERS').forEach(function (u) {
    if (String(u.role || '') === 'Advertising Manager') advs.push(String(u.email) + ' = ' + String(u.name || '') + ' [' + String(u.status || '') + ']');
  });
  const out = {
    campaign_set: listingAdvertisingFor_('campaign_set'),
    loss_review: listingAdvertisingFor_('loss_review'),
    other_adv_tasks: listingAdvertisingFor_('cpc_keywords'),
    config_sheet_rows: cfgRows,
    code_defaults: { adv_campaign_email: CONFIG_DEFAULTS.adv_campaign_email, adv_loss_email: CONFIG_DEFAULTS.adv_loss_email, adv_primary_email: CONFIG_DEFAULTS.adv_primary_email, adv_primary_from: CONFIG_DEFAULTS.adv_primary_from },
    advertising_managers: advs,
  };
  Logger.log(JSON.stringify(out));
  return JSON.stringify(out);
}
function advRoutingApply() {
  const cache = CacheService.getScriptCache();
  const put = function (k, v) { r8SetConfig_(k, v); try { cache.remove('cfg_' + k); } catch (e) {} delete EXEC_CFG[k]; };
  put('adv_campaign_email', 'm98msixteen@gmail.com');
  put('adv_loss_email', 'm98mfour@gmail.com');
  const approved = {};
  readTab_('USERS').forEach(function (u) {
    if (String(u.role || '') === 'Advertising Manager' && String(u.status || '') === 'approved') approved[normalizeEmail(u.email)] = 1;
  });
  const prim = normalizeEmail(getConfig('adv_primary_email') || '');
  let note = 'adv_primary_email kept (' + (prim || 'blank → code default') + ')';
  if (prim && !approved[prim]) { put('adv_primary_email', 'm98msixteen@gmail.com'); note = 'adv_primary_email repaired: ' + prim + ' → m98msixteen@gmail.com'; }
  try { logActivity_('system', 'ADV_ROUTING_APPLY', '', '', 'campaign→m98msixteen · loss→m98mfour', note); } catch (e) {}
  const r = 'applied · ' + note + ' · now: ' + advRoutingStatus();
  Logger.log(r);
  return r;
}

function listingPickForRole_(role, preferredEmail, tasks, type) {
  let wanted = normalizeEmail(preferredEmail || '');
  if (role === 'Advertising Manager' && !wanted) wanted = listingAdvertisingFor_(type);
  const users = [];
  readTab_('USERS').forEach(function (u) {
    if (String(u.role || '') !== role || String(u.status || '') !== 'approved') return;
    users.push({ email: String(u.email), name: String(u.name || u.email) });
  });
  if (!users.length) return null;
  if (wanted) {
    for (let i = 0; i < users.length; i++) if (normalizeEmail(users[i].email) === wanted) return users[i];
  }
  const load = {};
  users.forEach(function (u) { load[normalizeEmail(u.email)] = 0; });
  tasks.forEach(function (t) {
    if (String(t.type || '') !== type || String(t.status || '') === TASK_STATUS_COMPLETED) return;
    const k = normalizeEmail(t.assigned_to);
    if (load[k] !== undefined) load[k]++;
  });
  let best = users[0];
  users.forEach(function (u) { if (load[normalizeEmail(u.email)] < load[normalizeEmail(best.email)]) best = u; });
  return best;
}

/** Owner 9 Sept 2026 ("for next two weeks umer will do it — ahsan and sajwal are new colleagues"):
 * while the window is on, EVERY new listing_revision task lands on one desk; when it lapses this
 * returns '' and each creation site's own routing — the lister who listed the item — resumes on
 * its own, no second deploy. Set/cleared from the portal via the revisionRouting action; CONFIG
 * keys revision_route_to + revision_route_until (yyyy-mm-dd, UK, inclusive). Fails safe to '' —
 * a broken override must never stop a revision task from being created. */
function listingRevisionOverride_() {
  try {
    const to = normalizeEmail(getConfig('revision_route_to') || '');
    const until = listingRevisionDay_(getConfig('revision_route_until'));
    if (!to || !until) return '';
    if (Utilities.formatDate(new Date(), 'Europe/London', 'yyyy-MM-dd') > until) return '';
    let ok = false;
    readTab_('USERS').forEach(function (u) {
      if (normalizeEmail(u.email) === to && String(u.status) === 'approved') ok = true;
    });
    return ok ? to : '';
  } catch (e) { return ''; }
}

/** The CONFIG cell holds whatever Sheets made of the date that was typed — the yyyy-mm-dd string
 * if the cell stayed text, a Date if Sheets coerced it (it did, first try). Both normalise to the
 * calendar day AS ENTERED, so format in the script's own timezone, never UK — midnight PKT
 * formatted in London is the day before. */
function listingRevisionDay_(v) {
  if (v && v.getTime) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const s = String(v == null ? '' : v).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  return isNaN(d.getTime()) ? '' : Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

/** §8.4's form names an Employee, not an address: an email wins, otherwise a UNIQUE approved
 * name match — two people sharing a name resolve to nobody rather than to the wrong lister. */
function listingResolveUser_(email, name) {
  const wantEmail = normalizeEmail(email || '');
  const wantName = listingNormHeader_(name || '');
  const users = readTab_('USERS').filter(function (u) { return String(u.status || '') === 'approved'; });
  for (let i = 0; i < users.length; i++) {
    if (wantEmail && normalizeEmail(users[i].email) === wantEmail) return { email: String(users[i].email), name: String(users[i].name || users[i].email) };
  }
  if (!wantName) return null;
  const hits = users.filter(function (u) { return listingNormHeader_(u.name) === wantName; });
  return hits.length === 1 ? { email: String(hits[0].email), name: String(hits[0].name || hits[0].email) } : null;
}

function listingLines_(lines) {
  return lines.filter(function (l) {
    const parts = String(l).split(': ');
    return parts.length < 2 || String(parts.slice(1).join(': ')).trim() !== '';
  }).join('\n');
}

function listingUnits_(value, field) {
  const s = String(value === null || value === undefined ? '' : value).trim();
  if (!s) return '';
  if (!/^\d{1,6}$/.test(s)) throw new Error(field + ' must be a whole number of units');
  return Number(s);
}

function listingUrl_(value) {
  const s = String(value || '').trim();
  if (!s) return '';
  if (!/^https?:\/\/[^\s]+$/i.test(s) || s.length > 2000) throw new Error('item link must be an http(s) URL');
  return s;
}

// ---------- mirrors (Sheet Contract · RL-6 · §16.10 shadow mode) ----------
function listingBridgeReady_() {
  return typeof bridgeResolveSheetId_ === 'function' && typeof bridgeOpenTab_ === 'function' &&
    typeof bridgeAppendRow_ === 'function' && typeof bridgeUpdateRow_ === 'function' && typeof bridgeColumnFor_ === 'function';
}

function listingSelectedSpec_(account) {
  return { scope: 'account', account: account, kind: 'central', tab: LISTING_SELECTED_TABS, expect: LISTING_LIMITED_MAP.map(function (c) { return c.to; }) };
}

/** The §8.2 write whitelist: the 21 lister columns minus the sheet's own =IMAGE() column. */
function listingSelectedWhitelist_() {
  return LISTING_LIMITED_MAP.map(function (c) { return c.to; }).filter(function (h) { return LISTING_SELECTED_FORMULA_COLS.indexOf(h) < 0; });
}

/** EXPORTED for Hunting.gs — §8.2: on approval the limited subset is copied into the account's
 * Central 'UMAR- Selected Listing' tab. */
function listingMirrorSelectedListing_(account, limitedPayload, actor) {
  if (!account) return { ok: false, reason: 'account unknown' };
  if (!listingBridgeReady_()) return { ok: false, reason: 'not connected yet' };
  const limited = listingBuildLimitedPayload_(limitedPayload);
  listingAssertNoProfit_(limited);
  const values = {};
  listingSelectedWhitelist_().forEach(function (h) { values[h] = limited[h] === undefined ? '' : limited[h]; });
  return bridgeAppendRow_(listingSelectedSpec_(account), values, listingSelectedWhitelist_(), actor);
}

/** The tab carries no Item ID column (21 cols, A–U), so the row is matched on Title; an
 * ambiguous or missing title is reported back, never guessed at. */
function listingMirrorListingDone_(account, title, actor) {
  if (!account) return { ok: false, reason: 'account unknown' };
  if (!String(title || '').trim()) return { ok: false, reason: 'no listing title on the task' };
  if (!listingBridgeReady_()) return { ok: false, reason: 'not connected yet' };
  return bridgeUpdateRow_(listingSelectedSpec_(account), 'Title', String(title).trim(), { 'Listing Update': LISTING_SHEET_DONE }, ['Listing Update'], actor);
}

function listingRevisionSpec_(account) {
  return { scope: 'account', account: account, kind: 'central', tab: LISTING_REVISION_TABS, expect: LISTING_REVISION_COLS };
}

function listingRevisionOpen_(account) {
  if (!account) return null;
  if (!listingBridgeReady_()) return null;
  const id = bridgeResolveSheetId_('account', account, 'central');
  if (!id) return null;
  return bridgeOpenTab_(id, LISTING_REVISION_TABS, LISTING_REVISION_COLS);
}

/** The live revision tab heads its ID column '<ACCOUNT> item id' and its requester column with
 * a person's name ('Zain Bhai'), so both are resolved against the sheet's own headers; the
 * resolved header joins the whitelist only because the sheet itself supplied it. */
function listingRevisionItemHeader_(open) {
  if (!open) return '';
  let exact = '', suffix = '', many = false;
  open.headers.forEach(function (h) {
    const n = listingNormHeader_(h);
    if (!n) return;
    if (n === 'item id' && !exact) exact = String(h);
    if (n.length > 8 && n.slice(-8) === ' item id') {
      if (suffix) many = true; else suffix = String(h);
    }
  });
  if (suffix && !many) return suffix;
  return exact;
}

function listingRevisionRequesterHeader_(open) {
  if (!open) return '';
  for (let i = 0; i < LISTING_REVISION_REQUESTER_CANDIDATES.length; i++) {
    const col = bridgeColumnFor_(open, LISTING_REVISION_REQUESTER_CANDIDATES[i]);
    if (col > 0) return LISTING_REVISION_REQUESTER_CANDIDATES[i];
  }
  return '';
}

function listingMirrorRevision_(account, fields, itemId, actor) {
  if (!account) return { ok: false, reason: 'account unknown' };
  const open = listingRevisionOpen_(account);
  if (!open) return { ok: false, reason: 'not connected yet' };
  const itemHeader = listingRevisionItemHeader_(open);
  const requesterHeader = listingRevisionRequesterHeader_(open);

  const values = {}, whitelist = LISTING_REVISION_COLS.slice();
  Object.keys(fields).forEach(function (k) {
    if (k === 'Item ID' || k === 'Requested by') return;
    values[k] = fields[k];
  });
  if (itemHeader) {
    values[itemHeader] = itemId;
    if (whitelist.indexOf(itemHeader) < 0) whitelist.push(itemHeader);
  }
  if (requesterHeader && fields['Requested by'] !== undefined) {
    values[requesterHeader] = fields['Requested by'];
    if (whitelist.indexOf(requesterHeader) < 0) whitelist.push(requesterHeader);
  }
  return bridgeAppendRow_(listingRevisionSpec_(account), values, whitelist, actor);
}

function listingMirrorRevisit_(account, itemId, fields, sheetRow, actor) {
  if (!itemId) return { ok: false, reason: 'no item id on the task' };
  if (!account) return { ok: false, reason: 'account unknown' };
  const open = listingRevisionOpen_(account);
  if (!open) return { ok: false, reason: 'not connected yet' };
  const itemHeader = listingRevisionItemHeader_(open);
  if (!itemHeader) return { ok: false, reason: 'item id column not on this sheet' };

  const values = {};
  Object.keys(fields).forEach(function (k) { if (fields[k] !== '' && fields[k] !== undefined) values[k] = fields[k]; });
  if (!Object.keys(values).length) return { ok: false, reason: 'nothing to write' };

  const spec = listingRevisionSpec_(account);
  const row = Number(sheetRow) || 0;
  if (row) spec.row = row;                        // repeat revisions share an item id — the caller picks the row
  return bridgeUpdateRow_(spec, itemHeader, itemId, values, LISTING_REVISION_COLS, actor);
}

// ---------- R7-4: the lister's in-progress states + the draft hand-off ----------
/* Hasib (R7): the lister can flag a listing as "need more time" or "more information required
 * from the hunter (send an alert to the hunter)", and — separately — "if the lister leaves the
 * item in the draft, he can add the draft link and it alerts Husnain to make it live and add the
 * item id". None of these touch the Pending→Working→Submitted machine that the rest of §8 relies
 * on: a compact flag rides TASKS.comments as JSON, and the draft hand-off REASSIGNS the task to
 * the go-live approver, who then enters the Item ID as its owner (the normal §8 chain follows). */

/* The flag shares TASKS.comments with the return-note history (returnTask appends
 * "[stamp] X returned: …" lines there). To never clobber that, the flag rides ONE tagged line
 * and is merged in/out; every other line is preserved. */
/** Owner (4 Sept): a revision request to a hunter becomes a real task on the hunter's board — not
 * just a notification. Created for both triggers (a lister asking for a revision, and a hunt sent
 * back for revision). Deduped per item + hunter so repeated asks don't pile up; skips a paused
 * account (huntAppendTask_ gates that). Returns the new task_id, or '' when skipped/deduped. */
function listingHunterRevisionTask_(rec, hunter, note, byEmail) {
  if (!hunter || !hunter.email) return '';
  const itemId = String(rec.item_id || '');
  const huntId = String((hunter && hunter.hunt_id) || '');
  /* 5 Oct (owner: "he is not receiving revisions for hunting"). TWO faults lived here.
     (1) The de-dupe compared item_id ALONE — and a listing that is not live yet carries NO item
     id, so one open request with an empty id matched every later one and silently swallowed it:
     a hunter with one open revision never received another, for any hunt, ever again.
     (2) The task carried no hunt reference, so nothing could tie it back to the hunt and the
     hunter's Revisions page — which reads hunts, not tasks — stayed empty while a real request
     sat against them. De-dupe on the HUNT (the thing that is actually unique, and the same key
     decideHunt's revision road uses, so one hunt never carries two open revisions whichever desk
     raised it), and stamp that reference into the details. */
  const ref = huntId ? 'hunt:' + huntId : (itemId ? 'item:' + itemId : 'listing-task:' + String(rec.task_id || ''));
  const already = readTab_('TASKS').some(function (t) {
    return String(t.type || '') === 'hunt_revision' &&
      normalizeEmail(t.assigned_to) === normalizeEmail(hunter.email) &&
      String(t.status || '') !== TASK_STATUS_COMPLETED &&
      String(t.details || '').indexOf(ref) >= 0;
  });
  if (already) return '';
  const stamp = now_();
  const id = 'T' + Utilities.getUuid().slice(0, 8);
  const title = String(rec.title || rec.task_id || '').slice(0, 60);
  huntAppendTask_({
    task_id: id, type: 'hunt_revision', account: String(rec.account || ''), item_id: itemId,
    title: 'hunt_revision — ' + title,
    details: 'Revision requested by ' + (byEmail || 'management') + ':\n' + String(note || '').slice(0, 800) +
      (itemId ? '\nItem ID: ' + itemId : '') + '\nListing: ' + title + '\n[' + ref + ']',
    assigned_by: byEmail || '', assigned_to: hunter.email, priority: String(rec.priority || ''),
    deadline_pkt: taskPktIso_(new Date(Date.now() + 24 * 3600000)), status: TASK_STATUS_PENDING,
    created_at: stamp, updated_at: stamp,
  });
  return id;
}

const LISTING_FLAG_TAG = '@LFLAG@';

function listingFlagObj_(flag, by, extra) {
  const o = { flag: flag, at: now_(), by: by };
  Object.keys(extra || {}).forEach(function (k) { if (extra[k] !== '' && extra[k] != null) o[k] = extra[k]; });
  return JSON.stringify(o).slice(0, 900);
}

/** Replace (or remove, when json is null) the single tagged flag line, keeping all other lines. */
function listingMergeFlag_(prior, json) {
  const kept = String(prior || '').split('\n').filter(function (l) { return l.indexOf(LISTING_FLAG_TAG) !== 0; });
  if (json) kept.push(LISTING_FLAG_TAG + json);
  return kept.join('\n').slice(0, 1900);
}

/** Find the caller's own open listing_new task (Management may act on anyone's). */
function listingListerTask_(sh, payload, ctx, wantOpen) {
  const found = taskFind_(sh, payload.task_id);
  const rec = found.rec;
  if (String(rec.type || '') !== 'listing_new') throw new Error('not a listing task');
  if (normalizeEmail(rec.assigned_to) !== normalizeEmail(ctx.ident.email) && !isMgmt_(ctx.user.role, ctx.ident.email)) {
    throw new Error(SAFE_ERROR_PREFIX + 'not your task');
  }
  const status = String(rec.status || '');
  if (wantOpen && status !== TASK_STATUS_PENDING && status !== TASK_STATUS_WORKING && status !== TASK_STATUS_UPDATED) {
    throw new Error(SAFE_ERROR_PREFIX + 'this listing is not open — it is ' + (status || 'unknown'));
  }
  return found;
}

/** Overload tranche 2 (10 Sept, go-live day): the lister-flow finder runs BEFORE the lock now;
 * inside it one row is re-read (taskVerify_) and the same guards re-applied to the FRESH values,
 * so the decision is still made on locked truth — without the full-tab read serialising everyone. */
function listingListerVerify_(sh, pre, payload, ctx, wantOpen) {
  const found = taskVerify_(sh, pre, payload.task_id);
  const rec = found.rec;
  if (String(rec.type || '') !== 'listing_new') throw new Error('not a listing task');
  if (normalizeEmail(rec.assigned_to) !== normalizeEmail(ctx.ident.email) && !isMgmt_(ctx.user.role, ctx.ident.email)) {
    throw new Error(SAFE_ERROR_PREFIX + 'not your task');
  }
  const status = String(rec.status || '');
  if (wantOpen && status !== TASK_STATUS_PENDING && status !== TASK_STATUS_WORKING && status !== TASK_STATUS_UPDATED) {
    throw new Error(SAFE_ERROR_PREFIX + 'this listing is not open — it is ' + (status || 'unknown'));
  }
  return found;
}

/** The hunt_id rides the listing_new task's details JSON; HUNTING_DB carries the hunter's email. */
function listingHunterFor_(rec) {
  try {
    const parsed = JSON.parse(String(rec.details || '{}'));
    const huntId = String((parsed && parsed.hunt_id) || '').trim();
    if (!huntId) return null;
    /* 1 Oct (go-live "very slow"): this read EVERY column of every hunt to find one id. Scan
       column A, then read the two cells the caller uses. */
    const sh = huntSheet_();
    const lr = sh.getLastRow();
    if (lr < 2) return null;
    const head = huntHeaders_(sh);
    const iId = head.indexOf('hunt_id'), iEm = head.indexOf('hunter_email'), iTt = head.indexOf(HC_TITLE);
    if (iId < 0 || iEm < 0) return null;
    const ids = sh.getRange(2, iId + 1, lr - 1, 1).getValues();
    let row = 0;
    for (let i = 0; i < ids.length; i++) { if (String(ids[i][0] || '') === huntId) { row = i + 2; break; } }
    if (!row) return null;
    const email = String(sh.getRange(row, iEm + 1).getValue() || '').trim();
    const ttl = iTt >= 0 ? String(sh.getRange(row, iTt + 1).getValue() || '') : '';
    return email ? { email: email, hunt_id: huntId, title: ttl || String(rec.title || '') } : null;
  } catch (e) { return null; }
}

function actionListerNeedTime_(payload, ctx) {
  const reason = String(payload.reason || '').trim().slice(0, LISTING_MAX_TEXT);
  if (!reason) throw new Error('say why you need more time');
  const eta = String(payload.eta_pkt || '').trim();
  const sh = tasksSheet_();
  let rec = null, pushed = '';
  const pre = listingListerTask_(sh, payload, ctx, true);   // heavy read outside the lock (tranche 2)
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const found = listingListerVerify_(sh, pre, payload, ctx, true);
    rec = found.rec;
    const patch = { comments: listingMergeFlag_(rec.comments, listingFlagObj_('needtime', ctx.ident.email, { reason: reason, eta: eta })), updated_at: now_() };
    if (eta) {                                             // only ever push the deadline OUT, never in
      const newMs = taskMs_(eta), oldMs = taskMs_(rec.deadline_pkt);
      if (!isNaN(newMs) && (isNaN(oldMs) || newMs > oldMs)) { patch.deadline_pkt = taskPktIso_(eta); pushed = patch.deadline_pkt; }
    }
    taskWrite_(sh, found, patch);
  } finally { lock.releaseLock(); }
  logActivity_(ctx.ident.email, 'LISTER_NEEDTIME', String(rec.task_id), '', pushed || '', reason.slice(0, 200));
  const who = ctx.user.name || ctx.ident.email;
  const msg = '🟡 ' + who + ' needs more time on "' + String(rec.title || rec.task_id).slice(0, 60) + '" · ' +
    String(rec.account || '') + ' — ' + reason.slice(0, 300) + (pushed ? ' · new ETA ' + pushed : '');
  const approver = String(rec.assigned_by || '').trim();
  if (approver) notify_(approver, 'Listing needs more time', msg, 'task:' + String(rec.task_id));
  else notifyManagement_('Listing needs more time', msg, 'task:' + String(rec.task_id));
  return { task_id: String(rec.task_id), flag: 'needtime', deadline_pkt: pushed || taskPktIso_(rec.deadline_pkt) };
}

function actionListerNeedInfo_(payload, ctx) {
  const note = String(payload.note || '').trim().slice(0, LISTING_MAX_TEXT);
  if (!note) throw new Error('say what information you need from the hunter');
  const sh = tasksSheet_();
  let rec = null, hunter = null;
  const pre = listingListerTask_(sh, payload, ctx, true);   // heavy read outside the lock (tranche 2)
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const found = listingListerVerify_(sh, pre, payload, ctx, true);
    rec = found.rec;
    hunter = listingHunterFor_(rec);
    taskWrite_(sh, found, {
      comments: listingMergeFlag_(rec.comments, listingFlagObj_('needinfo', ctx.ident.email, { note: note, hunter: hunter ? hunter.email : '' })),
      updated_at: now_(),
    });
  } finally { lock.releaseLock(); }
  logActivity_(ctx.ident.email, 'LISTER_NEEDINFO', String(rec.task_id), '', hunter ? hunter.email : '(no hunter)', note.slice(0, 200));
  const who = ctx.user.name || ctx.ident.email;
  const title = String(rec.title || rec.task_id).slice(0, 60);
  if (hunter) {
    notify_(hunter.email, 'More info needed on your hunt',
      '🟠 ' + who + ' is listing "' + title + '" and needs more from you: ' + note.slice(0, 400) +
      ' — add what is missing (or revise the hunt) so the listing can go live.', 'hunt:' + hunter.hunt_id);
    // and a real task on the hunter's board to add the revision (owner, 4 Sept)
    try { listingHunterRevisionTask_(rec, hunter, note, ctx.ident.email); } catch (e) {}
  }
  notifyManagement_('Listing waiting on hunter',
    '🟠 "' + title + '" · ' + String(rec.account || '') + ' — ' + who + ' needs more info' +
    (hunter ? ' from ' + hunter.email : ' (hunter not found — please assign someone)') + ': ' + note.slice(0, 300),
    'task:' + String(rec.task_id));
  return { task_id: String(rec.task_id), flag: 'needinfo', hunter: hunter ? hunter.email : '' };
}

/** Hasib named Husnain for go-live; the portal routes by data, so a config key points at him and
 * can be moved without code. Falls back to Listing Manager, then Team Lead. */
function listingGoLivePerson_(all) {
  const configured = normalizeEmail(getConfig('go_live_approver') || 'm98mtwo@gmail.com');
  const approved = readTab_('USERS').filter(function (u) { return String(u.status || '') === 'approved'; });
  for (let i = 0; i < approved.length; i++) {
    if (normalizeEmail(approved[i].email) === configured) return { email: String(approved[i].email), name: String(approved[i].name || approved[i].email) };
  }
  /* 16 Sept: `all` may be a FUNCTION that loads the TASKS tab. The configured approver exists on
     every normal day, so the full-tab read behind it — which the hand-off used to pay INSIDE the
     script lock on every click — now only happens on the rare fallback. */
  const rows = (typeof all === 'function') ? all() : all;
  return listingPickForRole_('Listing Manager', '', rows, 'listing_new') ||
    listingPickForRole_('Team Lead', '', rows, 'listing_new') || null;
}

/** 4 Oct (owner): the go-live desk is SHARED — CONFIG 'go_live_publishers' (plus the approver the
 * drafts are assigned to) may each see every waiting draft and make it live. Normalised emails. */
function listingGoLivePublishers_() {
  const out = [];
  const add = function (e) { const n = normalizeEmail(e); if (n && out.indexOf(n) < 0) out.push(n); };
  String(getConfig('go_live_publishers') || '').split(',').forEach(add);
  add(getConfig('go_live_approver') || '');
  return out;
}
function listingIsGoLivePublisher_(email) { return listingGoLivePublishers_().indexOf(normalizeEmail(email)) >= 0; }

function actionListerDraft_(payload, ctx) {
  const link = listingUrl_(payload.draft_link);
  if (!link) throw new Error('add the eBay draft link (an http/https URL)');
  const note = String(payload.note || '').trim().slice(0, LISTING_MAX_TEXT);
  const sh = tasksSheet_();
  let rec = null, go = null, from = '', handed = false;
  const pre = listingListerTask_(sh, payload, ctx, true);   // heavy read outside the lock (tranche 2)

  /* 16 Sept (owner: "delete that concept, take just item draft link at the submission from the
     item lister"). The keyword/SEO research requirement is REMOVED — a draft link alone hands the
     item to go-live. Nothing downstream reads the research row. */

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const found = listingListerVerify_(sh, pre, payload, ctx, true);
    rec = found.rec;
    from = String(rec.assigned_to || '');
    /* 16 Sept (a lister's hand-off hit the browser's abort — "The server is slow — checking whether the
       hand-off went through…"). Inside the lock this used to pay a FULL read of the TASKS tab just to
       find the go-live person (who is a config value), then four single-cell writes. Now: the tab is only
       read on the fallback, and the patch lands in ONE range write. The locked section is a one-row read
       and one write. */
    go = listingGoLivePerson_(function () { return readTab_('TASKS'); });
    if (!go) throw new Error('no go-live approver is set up — tell Management');
    handed = normalizeEmail(go.email) !== normalizeEmail(rec.assigned_to);
    const patch = {
      comments: listingMergeFlag_(rec.comments, listingFlagObj_('draft', ctx.ident.email, { link: link, note: note, from: handed ? from : '' })),
      status: TASK_STATUS_WORKING, updated_at: now_(),
    };
    if (handed) patch.assigned_to = go.email;              // owner moves so the approver can enter the Item ID
    taskWriteSpan_(sh, found, patch);
  } finally { lock.releaseLock(); }
  logActivity_(ctx.ident.email, 'LISTER_DRAFT', String(rec.task_id), from, go.email, link.slice(0, 200));
  const who = ctx.user.name || ctx.ident.email;
  const title = String(rec.title || rec.task_id).slice(0, 60);
  const ref = 'task:' + String(rec.task_id);
  // Three separate NOTIFICATIONS writes (one a per-manager fan-out) became ONE — same bells, fewer trips.
  const bells = [
    { to: go.email, type: 'Draft listing to publish',
      message: '🟣 ' + who + ' left "' + title + '" in draft · ' + String(rec.account || '') + '. Publish it on eBay, then open the task and enter the Item ID — that starts the campaign, supplier and 72-hour tasks.' +
        (note ? ' Note: ' + note.slice(0, 300) : '') + ' Draft: ' + link, ref: ref },
    { to: '@management', type: 'Draft handed to go-live',
      message: '🟣 "' + title + '" · ' + String(rec.account || '') + ' — ' + who + ' left it in draft; ' + go.name + ' will publish and add the Item ID.', ref: ref },
  ];
  /* 4 Oct (owner): the desk is shared — every other publisher hears about the new draft too. */
  listingGoLivePublishers_().forEach(function (e) {
    if (e === normalizeEmail(go.email) || e === normalizeEmail(ctx.ident.email)) return;
    bells.push({ to: e, type: 'Draft listing to publish',
      message: '🟣 ' + who + ' left "' + title + '" in draft · ' + String(rec.account || '') + ' — it is on the Go-live desk (assigned to ' + go.name + '; any publisher may make it live). Draft: ' + link, ref: ref });
  });
  // The lister's part is finished the moment the draft link is in — credit them and clear it from
  // their board (the task now belongs to the go-live approver).
  if (handed) {
    bells.push({ to: ctx.ident.email, type: 'Listing done — handed for go-live',
      message: '✅ Your part of "' + title + '" is complete. The draft is with ' + go.name + ' to publish and make live — nothing else is needed from you.', ref: ref });
    logActivity_(ctx.ident.email, 'LISTER_DRAFT_DONE', String(rec.task_id), from, go.email, 'lister complete; go-live handoff');
  }
  notifyMany_(bells);
  return { task_id: String(rec.task_id), flag: 'draft', assigned_to: go.email, assigned_to_name: go.name, handed_off: handed, draft_link: link };
}

/** One-off owner batch (4 Sept), re-runnable & idempotent. Points go-live at Zaid Kaleem, pauses
 * the Azhar Bhai account from automated tasking, and hands every listing draft still stranded on a
 * lister (the pre-fix hand-off bug) or on the previous approver over to Zaid's go-live desk. Run
 * with engineRunJob {job:'applyOwnerBatch'}. */
function applyOwnerBatch_() {
  const out = { go_live_approver: '', paused_accounts: '', go_live_person: '', drafts_moved: 0, moved_from: [] };
  r8SetConfig_('go_live_approver', 'zaidkaleem987@gmail.com');
  r8SetConfig_('paused_accounts', 'Azhar Bhai');
  out.go_live_approver = String(getConfig('go_live_approver') || '');
  out.paused_accounts = String(getConfig('paused_accounts') || '');
  const go = listingGoLivePerson_(readTab_('TASKS'));
  if (go) {
    out.go_live_person = go.email;
    const sh = tasksSheet_();
    readTab_('TASKS').forEach(function (t) {
      if (String(t.type || '') !== 'listing_new') return;
      if (String(t.status || '') === TASK_STATUS_COMPLETED) return;
      const fl = listingFlagOf_(t.comments);
      if (!fl || fl.flag !== 'draft') return;
      if (normalizeEmail(t.assigned_to) === normalizeEmail(go.email)) return;   // already on the go-live desk
      const found = taskFind_(sh, t.task_id);
      taskWrite_(sh, found, { assigned_to: go.email, status: TASK_STATUS_WORKING, updated_at: now_() });
      out.drafts_moved++;
      out.moved_from.push(String(t.assigned_to || ''));
    });
  }
  logActivity_('system', 'APPLY_OWNER_BATCH', '', '', 'go-live=' + out.go_live_approver + ' paused=' + out.paused_accounts + ' moved=' + out.drafts_moved);
  return out;
}

/** Take a need-time / need-info / draft flag back off a task once it is resolved. */
function actionListerClearFlag_(payload, ctx) {
  const sh = tasksSheet_();
  let rec = null;
  const pre = listingListerTask_(sh, payload, ctx, false);   // heavy read outside the lock (tranche 2)
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const found = listingListerVerify_(sh, pre, payload, ctx, false);
    rec = found.rec;
    taskWrite_(sh, found, { comments: listingMergeFlag_(rec.comments, null), updated_at: now_() });
  } finally { lock.releaseLock(); }
  logActivity_(ctx.ident.email, 'LISTER_CLEARFLAG', String(rec.task_id), '', '', '');
  return { task_id: String(rec.task_id), flag: '' };
}

/* 11 Sept (owner: "listing dept still can't add all the data, backend overloaded"). The keyword
 * research save runs engine-direct from the lister's browser; on a bad night that direct call can
 * fail (session blip, network) and the research never lands — the go-live guard then blocks the
 * draft forever. This is the fallback the client calls when the direct save fails: Apps Script
 * writes the research to D1 through the sync bridge (ladderResearchSaveSync) so it ALWAYS lands
 * as long as either path is up. Role-gated to the listing workspace + management. No sheet write,
 * no lock — one engine round trip. */
function actionSaveListingResearch_(payload, ctx) {
  const role = String(ctx.user.role || '');
  if (LISTING_WORKSPACE_ROLES.indexOf(role) < 0 && !isMgmt_(role, ctx.ident.email)) {
    throw authErr_('not a listing role', ctx.ident.email);
  }
  const item = String(payload.item_id || '').trim();
  if (!item) throw new Error(SAFE_ERROR_PREFIX + 'which item?');
  const data = (payload.data && typeof payload.data === 'object') ? payload.data : {};
  if (!Object.keys(data).length) throw new Error(SAFE_ERROR_PREFIX + 'fill the research fields first');
  const out = enginePost_('ladderResearchSaveSync', {
    item_id: item, kind: String(payload.kind || 'LISTING'), data: data,
    changes_note: String(payload.changes_note || ''), submitted_by: ctx.ident.email,
  });
  logActivity_(ctx.ident.email, 'LISTING_RESEARCH_SAVE', item, '', 'v' + String((out && out.versions) || '?'), 'via AS relay');
  return out;
}

/* ---------- the lister's status on a revision (owner, 14 Oct) ----------
 * "The item lister will properly work there and he will have to add the status there, and
 * management can see the update and status of the revision."
 *
 * A progress note, not a decision: it appends one parseable line to the revision task's own
 * comments — the column that is already the task's audit trail — and nudges the task to Working
 * so the board and My tasks agree about who holds it. The task STAYS with the lister; only
 * submitTask hands it on. Shape is fixed so the board can read the trail back:
 *     [stamp] STATUS: <one of REVISION_STATUSES> · <the lister's own words>
 * Anyone may read a revision; only its assignee (or Management) may write on it. */
const REVISION_STATUSES = ['Started', 'Title & keywords rewritten', 'Photos updated',
  'Description & specifics updated', 'Price checked', 'Blocked — need help'];

function actionRevisionStatus_(payload, ctx) {
  const status = String(payload.status || '').trim();
  if (REVISION_STATUSES.indexOf(status) < 0) {
    throw new Error(SAFE_ERROR_PREFIX + 'pick a status from the list');
  }
  const note = String(payload.note || '').trim().slice(0, 500);
  const sh = tasksSheet_();
  const pre = taskFind_(sh, payload.task_id);            // heavy read outside the lock
  let rec = null, stamp = '';
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const found = taskVerify_(sh, pre, payload.task_id);
    rec = found.rec;
    if (String(rec.type || '') !== 'listing_revision') throw new Error(SAFE_ERROR_PREFIX + 'that is not a revision task');
    const mine = normalizeEmail(rec.assigned_to) === normalizeEmail(ctx.ident.email);
    if (!mine && !isMgmt_(ctx.user.role, ctx.ident.email)) throw new Error(SAFE_ERROR_PREFIX + 'this revision is not yours');
    const was = String(rec.status || '');
    if (was === TASK_STATUS_COMPLETED) throw new Error(SAFE_ERROR_PREFIX + 'this revision is already finished');
    stamp = now_();
    const line = '[' + stamp + '] STATUS: ' + status + (note ? ' · ' + note : '');
    const patch = {
      comments: (String(rec.comments || '') ? String(rec.comments) + '\n' : '') + line,
      updated_at: stamp,
    };
    /* A status while the task is still Pending starts the clock the same way the Start button
       does — the lister has demonstrably begun. One already submitted is left alone: the note
       rides along without quietly pulling it back off Management's desk. */
    if (was === TASK_STATUS_PENDING) patch.status = TASK_STATUS_WORKING;
    taskWrite_(sh, found, patch);
    logActivity_(ctx.ident.email, 'REVISION_STATUS', String(rec.task_id), was, status, note.slice(0, 160));
    var merged = Object.assign({}, rec, patch);
  } finally { lock.releaseLock(); }
  try { engineTaskPush_(rec.task_id, merged); } catch (e) {}

  /* Blocked is the one status that must reach a human rather than just the board. */
  if (/^Blocked/.test(status)) {
    notifyManagement_('Revision blocked',
      '🟠 ' + (ctx.user.name || ctx.ident.email) + ' is blocked on the 7-day revision of "' +
      String(rec.title || rec.item_id).slice(0, 60) + '"' + (rec.account ? ' · ' + rec.account : '') +
      (note ? ': ' + note : '') + ' — see the 7-day revision board.', 'task:' + String(rec.task_id));
  }
  return { task_id: String(rec.task_id), status: status, at: stamp };
}

const ACTIONS_LISTING = {
  revisionStatus:   [actionRevisionStatus_, 'any'],
  myListingWork:    [actionMyListingWork_, 'any'],
  /* 4 Oct (owner): the shared go-live desk. Same answer as myListingWork (a publisher gets every
     publisher's waiting drafts) under a name the shell routes to THIS backend, not the engine mirror —
     the desk merges it in until the engine pools drafts itself. */
  goLiveDrafts:     [actionMyListingWork_, 'any'],
  enterItemId:      [actionEnterItemId_, 'any'],
  createRevision:   [actionCreateRevision_, 'any'],
  revisionRevisit:  [actionRevisionRevisit_, 'any'],
  listerNeedTime:   [actionListerNeedTime_, 'any'],   // lister-own or management, gated inside
  listerNeedInfo:   [actionListerNeedInfo_, 'any'],   // alerts the hunter
  listerDraft:      [actionListerDraft_, 'any'],      // hands the draft to the go-live approver
  listerClearFlag:  [actionListerClearFlag_, 'any'],
  saveListingResearch: [actionSaveListingResearch_, 'any'],   // engine-save fallback (relays to D1 sync)
};

/** Phase 6 — §27 SIGNALS. Problems come to people, not people to problems: one daily engine
 * computes item-level signals per account and pins them to the top of the right people's home
 * screens, unmissable until acknowledged.
 *
 * REALITY WINS over §27 in four load-bearing places:
 *  · The Sales Analysis daily tabs carry NO item number. 'Item Title' (col A) is the only
 *    identifier on all 24 live tabs, so the eBay number and the image are resolved from the
 *    account's Central Main Sheet by title; when that lookup fails the title itself becomes the
 *    signal's identity, because a signal with no identity re-raises on every single run.
 *  · Ad waste is not itemised per day anywhere in the business. Each daily tab books it as a
 *    hardcoded constant inside its GRAND TOTAL formula ('=SUM(L2:L22)+33.22', documented by a
 *    cell comment) and only the month-end Overall Report lists the listings behind it. §27's
 *    "top Ad Waste contributor" is therefore served by the half of the rule that IS measurable
 *    per item per day: ad fees >= earning.
 *  · Item-level ad spend is the tab's own two 'incl VAT' fee columns added together, unmodified.
 *    The Dashboard tile computes All Ads as Priority + 1.2 x General while the per-row chain
 *    subtracts only 20% of the general fee; both cannot be right and the question is still open
 *    (IMPROVEMENTS §3), so neither correction is applied to a number Hasib's team reads daily.
 *  · Returns & INAD lives in the Order Processing workbook, is keyed by 'Item Title' as well, and
 *    carries the eBay reason vocabulary in 'Reason (eBay)'.
 *
 * §27 names Husnain; the portal knows him by his role (CS, §4.1) because staff are data rows and
 * are never hardcoded. 'Management' here means MGMT_ROLES, so the Ops Head's Alerts Center (§4.4)
 * sees the same cards. RL-4: the two money signals are served only to profit-cleared roles and
 * every record still leaves through stripForRole_ with PROFIT_FIELDS-shaped keys; the returns
 * signal carries no money at all, which is exactly what lets the owning lister receive it.
 *
 * Performance: this module reads more of the business than any other, so a run opens each
 * workbook ONCE per account (Sales Analysis, Central, Order Processing), never re-reads a tab and
 * never calls a sheet inside a row loop. Viewers never recompute — actionMySignals_ serves the
 * cards from DASH_CACHE, which is what the §27 engine fills while it runs with the dashboard
 * trigger. */

// ---------- the launch set (§27, verbatim) ----------
const SIG_TYPE_NEGATIVE = 'WENT NEGATIVE YESTERDAY';
const SIG_TYPE_WORST_CPC = 'WORST CPC PERFORMER YESTERDAY';
const SIG_TYPE_RETURNS = 'RETURNS ABOVE USUAL';
/* 18 Sept (owner: "advertising, customer service and signals — all signal pages should have
   different signals; they should receive signals related to their own departments"). The CS desk
   had one signal of its own (a per-item returns spike, rare) and was otherwise shown the
   Advertising desk's loss cards. Two CS-only signals now come from the engine's eBay truth — the
   feedback and cases tables it syncs — so the desk sees what actually landed on it yesterday. */
const SIG_TYPE_NEG_FB = 'NEGATIVE FEEDBACK YESTERDAY';
const SIG_TYPE_CASES = 'CASES OPENED YESTERDAY';
const SIG_LAUNCH_TYPES = [SIG_TYPE_NEGATIVE, SIG_TYPE_WORST_CPC, SIG_TYPE_RETURNS, SIG_TYPE_NEG_FB, SIG_TYPE_CASES];

/** The only §27 signal that carries no money, and therefore the only one a profit-restricted role
 * may ever receive. Anything else — including a type Management adds later — needs profit clearance. */
const SIG_COUNT_ONLY_TYPES = [SIG_TYPE_RETURNS, SIG_TYPE_NEG_FB, SIG_TYPE_CASES];

/** targeted_roles is a role list, except for this one token: §27 sends the returns signal to "the
 * owning lister", which is one named person per item, not a department. The owner is the lister
 * who entered the Item ID (their listing_new task), and every other lister sees nothing. */
const SIG_TARGET_OWNING_LISTER = 'owning lister';

/* 26 Aug (owner): "send price-related and negative sales-analysis figures to the advertising
   manager too — I am talking about signals." An item that went negative is a price/margin problem
   the Advertising Manager can act on (pause the ad, move the tier), so they now receive and can
   see this signal alongside Management. WORST_CPC already reached them. */
/* 18 Sept (owner): a loss item is an advertising/price matter — it no longer pages the CS desk. */
const SIG_ROLES_NEGATIVE = 'Management, Ops Head, Team Lead, Advertising Manager';
const SIG_ROLES_CS_DESK = 'Management, Ops Head, CS';
const SIG_ROLES_WORST_CPC = 'Management, Ops Head, Advertising Manager';
const SIG_ROLES_RETURNS = 'Management, Ops Head, CS, ' + SIG_TARGET_OWNING_LISTER;

/** The one-tap actions of §27, in the spec's own words. The screen wires them; the server only
 * says which ones belong on which card. */
const SIG_ACTIONS = {};
SIG_ACTIONS[SIG_TYPE_NEGATIVE] = ['open record', 'create revision task', 'flag to advertising'];
SIG_ACTIONS[SIG_TYPE_WORST_CPC] = ['pause', 'day-4 verdict', 'move tier'];
SIG_ACTIONS[SIG_TYPE_RETURNS] = ['open case history'];
SIG_ACTIONS[SIG_TYPE_NEG_FB] = ['open feedback desk'];
SIG_ACTIONS[SIG_TYPE_CASES] = ['open case history'];

const SIG_ROLES_FOR_TYPE = {};
SIG_ROLES_FOR_TYPE[SIG_TYPE_NEGATIVE] = SIG_ROLES_NEGATIVE;
SIG_ROLES_FOR_TYPE[SIG_TYPE_WORST_CPC] = SIG_ROLES_WORST_CPC;
SIG_ROLES_FOR_TYPE[SIG_TYPE_RETURNS] = SIG_ROLES_RETURNS;
SIG_ROLES_FOR_TYPE[SIG_TYPE_NEG_FB] = SIG_ROLES_CS_DESK;
SIG_ROLES_FOR_TYPE[SIG_TYPE_CASES] = SIG_ROLES_CS_DESK;

// ---------- CONFIG seeds (§27: "thresholds in CONFIG") ----------
/** Seeded into CONFIG so Hasib can retune without a deploy; every read falls back to the value
 * below, so a missing row never silences a signal. */
const SIGNALS_CONFIG_DEFAULTS = {
  signals_negative_below: '0',            // §27: Actual Profit below zero
  signals_returns_multiple: '2',          // §27 default: more than 2x its own 30-day rate
  signals_returns_day_count: '3',         // §27 default: 3 or more in a day
  signals_returns_baseline_days: '30',    // the trailing window §27 names
  // A first-ever return is a data point, not a spike: with a 30-day rate of nothing, twice
  // nothing is still nothing and every single return would page CS, Management and a lister.
  signals_returns_min_day: '2',
  // 18 Sept — the CS desk's own signals (engine feedback + cases tables), per account per day
  signals_feedback_day_count: '2',        // negative/neutral feedback in one day that pages the CS desk
  signals_cases_day_count: '3',           // returns + INR + cases opened in one day
  signals_cases_multiple: '2',            // …or more than 2x the account's own 30-day daily rate
  signals_cases_min_day: '2',
  signals_worst_cpc_per_account: '1',     // §27 says "the item(s)"; one per account by default
  signals_refresh_min_minutes: '15',      // the dashboard trigger's own cadence
  // How many days a signal stays PINNED. A loss/CPC/returns signal is about a specific day; once
  // it is older than this it stops nagging (it drops off the board even if never acknowledged),
  // so a week of un-acked signals can never pile up unbounded. (owner, 8 Sept — "signals not
  // working properly": 127 pinned, oldest a week old, still labelled 'yesterday'.)
  signals_pin_days: '4',
  // Rows older than this are deleted from the SIGNALS sheet by the daily prune — keeps the sheet
  // (and the D1 mirror) lean without losing anything still within the pin window.
  signals_retention_days: '21',
  // How many recent days each run scans, newest first. The engine only ever looked at YESTERDAY,
  // so a single missed run (AS overload) or a day tab the business builds late left that day's
  // signals lost forever — the freeze the owner reported on 8 Sept, where the newest signal was
  // 4 Sept even though 5th/6th day tabs existed. A signal's identity carries its date, so
  // re-scanning a day that is already covered raises nothing new; the only cost is a few extra
  // sheet reads inside the same time budget. (owner, 8 Sept — "still no new signals coming".)
  signals_backfill_days: '3',
};

// ---------- the business sheets, spelled as the workbooks spell them ----------
// Sales Analysis daily item tabs (headers row 1, cols A-V on all 24 live tabs).
const SIG_SA_TITLE = 'Item Title';
const SIG_SA_EARNING = 'eBay Order Earning';
const SIG_SA_PRIORITY = 'Total Priority incl VAT';
const SIG_SA_GENERAL = 'General Fees incl VAT';
const SIG_SA_RAW_PROFIT = 'Raw Profit';
const SIG_SA_RETURNS = 'Returns';
const SIG_SA_ACTUAL_PROFIT = 'Actual Profit';
const SIG_SA_COLS = [SIG_SA_TITLE, 'Total Sales/Sold For', SIG_SA_EARNING,
  'Total AliExpress Cost incl VAT', 'Qty Via Promoting', SIG_SA_PRIORITY, 'Qty Sold Via General',
  SIG_SA_GENERAL, 'True Order Earning', SIG_SA_RAW_PROFIT, SIG_SA_RETURNS, SIG_SA_ACTUAL_PROFIT];
// Every daily tab closes with this row; it is a total, never an item.
const SIG_SA_TOTAL_ROW = 'GRAND TOTAL';

// Central Main Sheet — the only place an eBay item number and a listing image exist together.
const SIG_MAIN_TAB = ['Main Sheet'];
const SIG_MAIN_IMAGE = 'Image Link';
const SIG_MAIN_TITLE = 'Listing Title';
const SIG_MAIN_ITEM = 'eBay Item No';
const SIG_MAIN_COLS = [SIG_MAIN_IMAGE, SIG_MAIN_TITLE, 'Sold For', 'Order Earning',
  'Aliexpress Cost', 'Profit ', 'Campaign Selection', 'Current Campaign Selection', SIG_MAIN_ITEM];

// Returns & INAD (§10.3) — read-only here; CS owns it.
const SIG_RET_TAB = 'Returns & INAD';
const SIG_RET_DATE = 'Date Added';
const SIG_RET_TITLE = 'Item Title';
const SIG_RET_TYPE = 'Type';
const SIG_RET_REASON = 'Reason (eBay)';
const SIG_RET_STATUS = 'Status';
const SIG_RET_COLS = [SIG_RET_DATE, 'Day Tab', 'Order No', SIG_RET_TITLE, 'Buyer', SIG_RET_TYPE,
  SIG_RET_REASON, 'Explanation', SIG_RET_STATUS, 'Refund Amount', 'Last Updated', 'Notes'];
// The live dropdown vocabulary of the Type column, verbatim.
const SIG_RET_TYPES = ['INAD', 'Return'];

// Month names are spelled, never formatted: a script locale must not be able to rename a tab.
const SIG_MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

// ---------- limits ----------
const SIG_TZ_PKT = 'Asia/Karachi';
const SIG_SA_LIMIT = 400;                  // biggest real daily tab is 94 item rows
const SIG_MAIN_SCAN = 2000;                // the Main Sheet grid is padded to row 1151
const SIG_RET_LIMIT = 500;
const SIG_TITLE_PREFIX = 40;               // product tables truncate titles at ~42 chars
const SIG_MAX_TEXT = 200;
const SIG_MAX_LINK = 500;
const SIG_CARDS_MAX = 60;
const SIG_NOTIFY_MAX = 25;                 // a first scan must not flood thirteen inboxes
const SIG_SWEEP_BUDGET_MS = 240000;        // stop before a time trigger is killed
const SIG_REF = 'signal:';
const SIG_LAST_RUN_KEY = 'signals_last_run';
/** DASH_CACHE holds the card a viewer sees, keyed (metric, account, period) like every other
 * cached tile: §27 cards must not be recomputed per viewer, and SIGNALS itself has exactly eight
 * columns (§7) — no title, no image, no reasons — which no module may extend. */
const SIG_DASH_METRIC = 'SIGNAL';
/** RL-6 column ownership on the portal's own SIGNALS tab: a raise writes the whole row once, and
 * the acknowledgement column is the only cell any action may touch afterwards. */
const SIG_WRITABLE_COLS = ['acknowledged_by'];

// ---------- dates (PKT — §27 is read by the Lahore team on their own day) ----------
function signalsToday_() { return Utilities.formatDate(new Date(), SIG_TZ_PKT, 'yyyy-MM-dd'); }

function signalsAddDays_(ymd, n) {
  const ms = Date.parse(String(ymd) + 'T12:00:00Z') + n * 86400000;   // noon anchor: no DST edge
  return Utilities.formatDate(new Date(ms), 'UTC', 'yyyy-MM-dd');
}

function signalsYesterday_() { return signalsAddDays_(signalsToday_(), -1); }

function signalsSplitYmd_(ymd) {
  const s = String(ymd || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  return { y: Number(s.slice(0, 4)), m: Number(s.slice(5, 7)), d: Number(s.slice(8, 10)) };
}

function signalsMonthDays_(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }

/** '1st August 2026', '22nd July 2026' — the Sales Analysis tab naming, ordinals and all. */
function signalsOrdinal_(d) {
  const n = Number(d) || 0;
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return n + 'th';
  const ones = n % 10;
  return n + (ones === 1 ? 'st' : ones === 2 ? 'nd' : ones === 3 ? 'rd' : 'th');
}

/** Tab-name candidates for one date. Combined tabs really exist ('5-6 July 2026', '12-13 July
 * 2026'), so both neighbours follow the single-day name — a combined tab holds two days of items
 * and is accepted as the best available truth for that day. */
function signalsDayTabCandidates_(ymd) {
  const p = signalsSplitYmd_(ymd);
  if (!p) return [];
  const month = SIG_MONTH_NAMES[p.m - 1];
  const out = [signalsOrdinal_(p.d) + ' ' + month + ' ' + p.y];
  if (p.d > 1) out.push((p.d - 1) + '-' + p.d + ' ' + month + ' ' + p.y);
  if (p.d < signalsMonthDays_(p.y, p.m)) out.push(p.d + '-' + (p.d + 1) + ' ' + month + ' ' + p.y);
  return out;
}

/** The bridge accepts a unique containment match when nothing matches exactly, which would let
 * '6th August 2026' land on '16th August 2026'. Every resolved tab is checked back before a
 * single row of it is believed. */
function signalsTabIsCandidate_(tabName, candidates) {
  const got = bridgeNormalizeHeader_(tabName);
  if (!got) return false;
  for (let i = 0; i < candidates.length; i++) {
    if (bridgeNormalizeHeader_(candidates[i]) === got) return true;
  }
  return false;
}

/** SIGNALS.date is written as text, but a hand-edited cell or an older row may come back as a
 * Date; both sides of every comparison pass through here. */
function signalsDateKey_(value) {
  if (value instanceof Date) return Utilities.formatDate(value, SIG_TZ_PKT, 'yyyy-MM-dd');
  const s = String(value === null || value === undefined ? '' : value).trim();
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(s);
  if (m) return m[1];
  if (!s) return '';
  const d = new Date(s);
  return isNaN(d.getTime()) ? s : Utilities.formatDate(d, SIG_TZ_PKT, 'yyyy-MM-dd');
}

// ---------- small helpers ----------
function signalsNorm_(v) { return bridgeNormalizeHeader_(v === null || v === undefined ? '' : String(v)); }

function signalsText_(v, max) {
  const s = String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ').trim();
  return s.slice(0, max || SIG_MAX_TEXT);
}

function signalsNum_(v) {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  const n = Number(String(v === null || v === undefined ? '' : v).replace(/[£,\s]/g, ''));
  return isFinite(n) ? n : 0;
}

/** Money is kept at full precision through every sum and rounded once, at the end (§4.2) — through
 * the fee engine's own routine, which is the one rounding in this project proven half-penny exact.
 * A fifth private copy of "round to 2dp" is how the portal ends up quoting two different figures
 * for the same loss. */
function signalsMoney_(n) {
  const v = brainRound2_(Number(n) || 0);
  return v === null ? 0 : v;
}
function signalsGbp_(n) {
  const v = signalsMoney_(n);
  return (v < 0 ? '-£' : '£') + Math.abs(v).toFixed(2);
}

function signalsDigits_(v) { return String(v === null || v === undefined ? '' : v).replace(/\D/g, ''); }

/** RL-3: a cell holds arbitrary text, so a link renders only when it is genuinely http/https. */
function signalsUrl_(v) {
  const s = String(v === null || v === undefined ? '' : v).trim().slice(0, SIG_MAX_LINK);
  return /^https?:\/\//i.test(s) ? s : '';
}

/** Records come back keyed by the RAW header, and the live workbooks spell headers with trailing
 * spaces and stray newlines. One canonical -> raw map per read, built once. Exact spelling wins,
 * then a UNIQUE normalized match; two different spellings that normalize alike resolve to nothing
 * rather than to the wrong column. A header repeated identically resolves to the first of them,
 * which is the column the bridge actually put under that key. */
function signalsKeys_(headers, wanted) {
  const map = {};
  const exact = {}, norm = {};
  (headers || []).forEach(function (h) {
    const raw = String(h === null || h === undefined ? '' : h);
    const n = bridgeNormalizeHeader_(raw);
    if (!n) return;
    if (exact[raw] === undefined) exact[raw] = raw;
    if (norm[n] === undefined) norm[n] = raw;
    else if (norm[n] !== raw) norm[n] = null;                 // ambiguous: refuse rather than guess
  });
  wanted.forEach(function (w) {
    if (exact[w] !== undefined) { map[w] = exact[w]; return; }
    const hit = norm[bridgeNormalizeHeader_(w)];
    map[w] = hit || '';
  });
  return map;
}

function signalsCell_(rec, keys, canonical) {
  const k = keys[canonical];
  return k && Object.prototype.hasOwnProperty.call(rec, k) ? rec[k] : '';
}

/** One identity per signal, shared by the raise, the card cache and the acknowledgement. */
function signalsKey_(account, type, date, itemKey) {
  return signalsNorm_(account) + '|' + signalsNorm_(type) + '|' + signalsDateKey_(date) + '|' + signalsNorm_(itemKey);
}
function signalsPeriod_(type, date, itemKey) {
  return signalsNorm_(type) + '|' + signalsDateKey_(date) + '|' + signalsNorm_(itemKey);
}

/** accounts_access is a comma list when Management has scoped the person; the seed placeholders
 * ('per-role', 'ALL', empty) mean "not scoped yet" and do not restrict. */
function signalsAccountsAllow_(accountsField, account) {
  const raw = String(accountsField || '').trim();
  if (!raw || raw === 'ALL' || raw === 'per-role') return true;
  const want = signalsNorm_(account);
  if (!want) return false;
  return raw.split(',').some(function (a) {
    const have = signalsNorm_(a);
    return have !== '' && (have === want || have.indexOf(want) >= 0 || want.indexOf(have) >= 0);
  });
}

function signalsThreshold_(key) {
  const raw = String(getConfig(key) || '').trim();
  const n = Number(raw === '' ? SIGNALS_CONFIG_DEFAULTS[key] : raw);
  return isFinite(n) ? n : Number(SIGNALS_CONFIG_DEFAULTS[key]);
}

function signalsThresholds_() {
  return {
    negativeBelow: signalsThreshold_('signals_negative_below'),
    returnsMultiple: signalsThreshold_('signals_returns_multiple'),
    returnsDayCount: signalsThreshold_('signals_returns_day_count'),
    baselineDays: Math.max(1, Math.round(signalsThreshold_('signals_returns_baseline_days'))),
    returnsMinDay: Math.max(1, Math.round(signalsThreshold_('signals_returns_min_day'))),
    feedbackDayCount: Math.max(1, Math.round(signalsThreshold_('signals_feedback_day_count'))),
    casesDayCount: Math.max(1, Math.round(signalsThreshold_('signals_cases_day_count'))),
    casesMultiple: signalsThreshold_('signals_cases_multiple'),
    casesMinDay: Math.max(1, Math.round(signalsThreshold_('signals_cases_min_day'))),
    worstPerAccount: Math.max(1, Math.round(signalsThreshold_('signals_worst_cpc_per_account'))),
  };
}

/** Appends only the threshold rows CONFIG does not already carry, so Hasib can see and edit them
 * on the tab. Reads never depend on it — signalsThreshold_ falls back to the same defaults. */
function signalsSeedConfig_() {
  const sh = getPortalDb_(false).getSheetByName('CONFIG');
  if (!sh) return [];
  const have = {};
  readTab_('CONFIG').forEach(function (r) { have[String(r.key)] = true; });
  const add = [];
  Object.keys(SIGNALS_CONFIG_DEFAULTS).forEach(function (k) {
    if (!have[k]) add.push([k, SIGNALS_CONFIG_DEFAULTS[k], 'signals', now_()]);
  });
  if (!add.length) return [];
  sh.getRange(sh.getLastRow() + 1, 1, add.length, 4).setValues(add);
  execForgetTab_('CONFIG');
  logActivity_('system', 'SIGNALS_CONFIG_SEED', 'CONFIG', '', add.map(function (r) { return r[0]; }).join(','), 'thresholds §27');
  return add;
}

// ---------- the engine (runs with the dashboard trigger, and on refresh) ----------
/** Plain function, no ctx: this is the trigger target. Idempotent — a signal's identity carries
 * its date, so re-running raises nothing twice.
 *
 * Scans a WINDOW of recent days, newest first (signals_backfill_days, default 3), not just
 * yesterday. The engine used to look at yesterday alone, so one missed run (AS overload killed the
 * hourly relay) or a day tab the business built late left that day's signals lost forever — the
 * freeze the owner hit on 8 Sept, newest signal stuck at 4 Sept while the 5th/6th day tabs already
 * existed and the 7th had not been built yet. Re-scanning a covered day is free of side effects
 * (idempotent raise); a day whose tab is not built yet simply comes back 'not connected' and is
 * picked up on a later run once it appears. */
/* 12 Sept (owner: "make detection also every 15 minutes"). computeSignals is a heavy scan (up to
 * SIG_SWEEP_BUDGET_MS of workbook reads); at a 15-minute cadence that would burn hours of Apps
 * Script execution a day and could exhaust the daily quota that EVERY portal action shares. The
 * safety valve: fingerprint the INPUTS first — Drive's lastUpdated of every linked workbook the
 * scan reads (central main sheet, order processing, sales analysis) plus the day list — and skip
 * the scan when nothing changed since the last completed run. Staff editing a day tab moves the
 * stamp, so a real change is picked up within 15 minutes; a quiet quarter-hour costs ~6 Drive
 * metadata calls. A full scan is still forced at least hourly, and always by the manual Refresh. */
/* 13 Sept: the fingerprint is kept per account (see computeSignals) — one map, one join. */
function signalsInputFingerprintMap_(accounts, days) {
  const map = { __days: days.join(',') };
  accounts.forEach(function (account) {
    const parts = [];
    ['central', 'order_processing', 'sales_analysis'].forEach(function (kind) {
      try {
        const id = (typeof bridgeResolveSheetId_ === 'function') ? bridgeResolveSheetId_('account', account, kind) : '';
        if (!id) { parts.push(account + '|' + kind + '|-'); return; }
        parts.push(account + '|' + kind + '|' + DriveApp.getFileById(id).getLastUpdated().getTime());
      } catch (e) { parts.push(account + '|' + kind + '|?'); }
    });
    map[account] = parts.join(';');
  });
  return map;
}
function signalsInputFingerprintJoin_(map) {
  return Object.keys(map).sort().map(function (k) { return map[k]; }).join(';');
}
function signalsInputFingerprint_(accounts, days) {
  return signalsInputFingerprintJoin_(signalsInputFingerprintMap_(accounts, days));
}

function computeSignals(args) {
  const started = Date.now();
  signalsSeedConfig_();
  const force = !!(args && (args.force === true || String(args.force) === 'true'));

  const th = signalsThresholds_();
  const owners = signalsListingOwners_();
  const accounts = signalsAccounts_();

  const backfill = Math.max(1, Math.round(signalsThreshold_('signals_backfill_days')));
  const days = [];
  for (let k = 1; k <= backfill; k++) days.push(signalsAddDays_(signalsToday_(), -k));  // yesterday, -2, …

  // change-detection short-circuit (see signalsInputFingerprint_ above)
  const props = PropertiesService.getScriptProperties();
  /* 13 Sept: phase timers ride in the summary ("t=fp 5s idx 12s …") so the log itself says where a
     slow quarter-hour went — the fingerprint calls, the Central index reads, the Returns reads,
     the day tabs, or the raise/prune/push tail. */
  const tm = { fp: 0, idx: 0, ret: 0, days: 0, cs: 0, tail: 0 };
  const tFp0 = Date.now();
  const fpMap = signalsInputFingerprintMap_(accounts, days);
  tm.fp = Date.now() - tFp0;
  const fp = signalsInputFingerprintJoin_(fpMap);
  const lastFp = String(props.getProperty('SIG_FP') || '');
  const lastAt = Number(props.getProperty('SIG_FP_AT') || 0);
  if (!force && fp === lastFp && (Date.now() - lastAt) < 3600000) {
    const skippedReport = 'unchanged — no linked workbook moved since ' + new Date(lastAt).toISOString().slice(11, 16) + 'Z; scan skipped';
    try { PropertiesService.getScriptProperties().setProperty('SIG_LAST_SKIP', new Date().toISOString() + ' ' + skippedReport); } catch (e) {}
    return skippedReport;
  }
  /* 13 Sept (owner: "make the speed fast"): the gate above is all-or-nothing — one processor
     typing on ONE account's day tab re-read every account's Central index + Returns log + day
     tabs (40–49 s every quarter-hour through the day shift, always "0 newly raised"). The
     fingerprint is now ALSO kept per account: an account whose three linked workbooks have not
     moved since its last complete scan is skipped. The hourly full pass stays as the safety net
     (thresholds, listing owners and config changes reach it) and `force` always scans all. */
  let lastMap = {};
  try { lastMap = JSON.parse(props.getProperty('SIG_FP_MAP') || '{}') || {}; } catch (e) { lastMap = {}; }
  const fullPass = force || (Date.now() - lastAt) >= 3600000 || String(lastMap.__days || '') !== days.join(',');
  const skipped = [];
  const scannedFp = {};
  /* The per-account skip key leaves the order-processing workbook OUT: processors write today's
     order rows to it every few minutes through the shift (13:35 PKT: 5 of 6 accounts re-scanned,
     34 s, nothing new), while the scan only reads its 'Returns & INAD' tab for the days BEFORE
     today — a return logged today is dated today and is never in the judged window. A past-dated
     backfill reaches the hourly full pass, which still fingerprints all three workbooks. */
  const skipKey = function (a) {
    return String(fpMap[a] || '').split(';').filter(function (p) { return p.indexOf('|order_processing|') < 0; }).join(';');
  };

  // Loop ACCOUNTS on the outside, DAYS on the inside. The heavy per-account reads — the Central Main
  // Sheet index and the Returns log — do not change from day to day, so they are read ONCE per
  // account; only the light Sales Analysis day tab is re-read per day. (The first backfill build read
  // both per account PER day, ~3x the heavy reads, which pinned Apps Script long enough for a
  // Cloudflare 524 and starved live users — owner, 8 Sept.)
  const found = [];
  const perDay = {};
  days.forEach(function (d) { perDay[d] = { day: d, scanned: 0, found: 0, notConnected: 0, diag: [] }; });
  let timedOut = false;

  for (let ai = 0; ai < accounts.length && !timedOut; ai++) {
    const account = accounts[ai];
    const sk = skipKey(account);
    if (!fullPass && sk && sk.indexOf('|?') < 0 && lastMap[account] === sk) { skipped.push(account); continue; }
    let index, returns;
    const tIdx0 = Date.now();
    try { index = signalsMainIndex_(account); } catch (e) { index = { byTitle: {}, byPrefix: {} }; }
    tm.idx += Date.now() - tIdx0;
    const tRet0 = Date.now();
    try { returns = signalsReadReturns_(account); } catch (e) { returns = { ok: false, reason: String(e && e.message || e).slice(0, 60) }; }
    tm.ret += Date.now() - tRet0;
    const tDays0 = Date.now();

    for (let di = 0; di < days.length; di++) {
      if (Date.now() - started > SIG_SWEEP_BUDGET_MS) { timedOut = true; break; }
      const day = days[di];
      const pd = perDay[day];
      const before = found.length;
      let touched = false;

      let sales;
      try { sales = signalsReadDayTab_(account, day); } catch (e) { sales = { ok: false, reason: String(e && e.message || e).slice(0, 60) }; }
      if (sales.ok) {
        touched = true;
        try { signalsSalesSignals_(account, day, th, sales, index, owners, found); } catch (e) { logActivity_('system', 'SIGNALS_SCAN_FAIL', account, '', '', day + ' sales ' + String(e && e.message || e)); }
        pd.diag.push({ account: account, tab: sales.tab, rows: (sales.rows || []).length, raised: found.length - before });
      } else {
        pd.notConnected++;
        pd.diag.push({ account: account, salesFail: sales.reason });
      }

      if (returns.ok) {
        touched = true;
        try { signalsReturnsSignals_(account, day, th, returns, index, owners, found); } catch (e) { logActivity_('system', 'SIGNALS_SCAN_FAIL', account, '', '', day + ' returns ' + String(e && e.message || e)); }
      } else if (di === 0) {
        pd.notConnected++;  // count the returns miss once per account, not once per day
      }

      if (touched) pd.scanned++;
      pd.found += found.length - before;
    }
    tm.days += Date.now() - tDays0;
    if (!timedOut) scannedFp[account] = sk;
  }

  /* 18 Sept: the CS desk's own signals — engine feedback + cases, once per hourly full pass (the
     engine syncs feedback hourly), never gated by a workbook fingerprint. */
  if (fullPass && !timedOut) {
    const tCs0 = Date.now();
    try {
      const facts = signalsEngineCsFacts_(days);
      if (facts.ok) { accounts.forEach(function (account) { days.forEach(function (day) { signalsCsSignals_(account, day, th, facts, found); }); }); }
      else logActivity_('system', 'SIGNALS_CS_FACTS_FAIL', '', '', '', facts.reason);
    } catch (e) { logActivity_('system', 'SIGNALS_SCAN_FAIL', '', '', '', 'cs ' + String(e && e.message || e).slice(0, 100)); }
    tm.cs = Date.now() - tCs0;
  }

  const tTail0 = Date.now();
  /* 18 Sept: every tail step is fenced and the engine mirror is pushed BEFORE the prune — from
     16 Sept 09:06 no run reached the push for 34 hours and the board froze on the 14th with
     nothing in any log to say why. A raise that fails is now logged and the mirror still moves. */
  let fresh = [];
  try { fresh = signalsRaise_(found, 'system'); } catch (e) { logActivity_('system', 'SIGNALS_RAISE_FAIL', '', '', '', String(e && e.message || e).slice(0, 120)); }
  const pushedRows = signalsPushEngine_(true);
  let pruned = 0;
  try { pruned = signalsPrune_(); } catch (e) { logActivity_('system', 'SIGNALS_PRUNE_FAIL', '', '', '', String(e && e.message || e).slice(0, 120)); }
  try { CacheService.getScriptCache().put(SIG_LAST_RUN_KEY, String(Date.now()), 21600); } catch (e) {}

  const order = days.map(function (d) { return perDay[d]; });
  const span = days.length > 1 ? days[days.length - 1] + '..' + days[0] : days[0];
  const summary = order.map(function (p) {
    return p.day + ':' + p.scanned + 'sc' + (p.notConnected ? '/' + p.notConnected + 'nc' : '');
  }).join(' ');
  const unhealthy = order.some(function (p) { return p.notConnected || !p.found; });
  if (!timedOut && fullPass) { try { props.setProperty('SIG_FP', fp); props.setProperty('SIG_FP_AT', String(Date.now())); } catch (e) {} }
  try {
    const nextMap = fullPass ? {} : lastMap;
    Object.keys(scannedFp).forEach(function (a) { nextMap[a] = scannedFp[a]; });
    nextMap.__days = days.join(',');
    props.setProperty('SIG_FP_MAP', JSON.stringify(nextMap));
  } catch (e) {}
  tm.tail = Date.now() - tTail0;
  const sec = function (ms) { return (ms / 1000).toFixed(1) + 's'; };
  const report = 'signals ' + span + ': ' + fresh.length + ' newly raised [' + summary + ']'
    + (pruned ? ', ' + pruned + ' old pruned' : '')
    + (skipped.length ? ', ' + skipped.length + ' unchanged account(s) skipped' : '')
    + ', mirror ' + (pushedRows < 0 ? 'PUSH FAILED' : pushedRows + ' rows')
    + ' t=fp ' + sec(tm.fp) + ' idx ' + sec(tm.idx) + ' ret ' + sec(tm.ret) + ' days ' + sec(tm.days) + ' cs ' + sec(tm.cs) + ' tail ' + sec(tm.tail)
    + (timedOut ? ', time budget hit — rest next run' : '')
    + (unhealthy ? ' | diag=' + JSON.stringify(order).slice(0, 1800) : '');
  signalsRememberRun_(props, report, fresh.length, pushedRows);
  return report;
}
/** 18 Sept: the engine calls this scan every quarter hour and throws its answer away, so a run
 * that died left no trace anywhere a person could read. The last report now lives in Script
 * Properties (signalsStatus shows it to Management) and every run writes one ACTIVITY_LOG line. */
function signalsRememberRun_(props, report, raised, pushed) {
  try { props.setProperty('SIG_LAST_SUMMARY', JSON.stringify({ at: new Date().toISOString(), text: String(report).slice(0, 900), raised: raised, pushed: pushed })); } catch (e) {}
  try { logActivity_('system', 'SIGNALS_RUN', '', '', String(raised), String(report).slice(0, 200)); } catch (e) {}
}

/** Accounts whose Sales Analysis or Order Processing workbook is linked (§6) — never a list in
 * code, so adding an account to the registry is enough for it to be watched. */
function signalsAccounts_() {
  const out = [];
  connectionHealth().perAccount.forEach(function (a) {
    const linked = (a.items || []).some(function (i) {
      return (i.kind === 'sales_analysis' || i.kind === 'order_processing') && i.status === 'linked';
    });
    if (linked) out.push(String(a.account));
  });
  return out;
}

/** item_id -> the lister who entered it. The portal's own record of who owns a listing is the
 * listing_new task that carried the Item ID (§8); the business sheets do not record it anywhere. */
function signalsListingOwners_() {
  const names = {};
  readTab_('USERS').forEach(function (u) { names[normalizeEmail(u.email)] = String(u.name || u.email); });
  const map = {};
  readTab_('TASKS').forEach(function (t) {
    if (String(t.type || '') !== 'listing_new') return;
    const id = signalsDigits_(t.item_id);
    const email = String(t.assigned_to || '').trim();
    if (!id || !email) return;
    map[id] = { email: email, name: names[normalizeEmail(email)] || email };
  });
  return map;
}

/** ONE pass per account: the Central Main Sheet once (for numbers and images), the Sales Analysis
 * day tab once (signals 1 and 2), Returns & INAD once (signal 3). */
function signalsScanAccount_(account, day, th, owners, found, scanned, notConnected, diag) {
  const index = signalsMainIndex_(account);
  let touched = false;
  const rec = { account: account };

  const sales = signalsReadDayTab_(account, day);
  if (sales.ok) {
    touched = true;
    rec.tab = sales.tab; rec.rows = (sales.rows || []).length;
    const before = found.length;
    signalsSalesSignals_(account, day, th, sales, index, owners, found);
    rec.salesRaised = found.length - before;
  } else {
    rec.salesFail = sales.reason;
    notConnected.push({ account: account, kind: 'sales_analysis', reason: sales.reason });
  }

  const returns = signalsReadReturns_(account);
  if (returns.ok) {
    touched = true;
    const before = found.length;
    signalsReturnsSignals_(account, day, th, returns, index, owners, found);
    rec.retRaised = found.length - before;
  } else {
    rec.retFail = returns.reason;
    notConnected.push({ account: account, kind: 'order_processing', reason: returns.reason });
  }

  if (touched) scanned.push(account);
  if (diag) diag.push(rec);
}

/** Title -> {item_id, image}, exact and by leading characters. A '↳' row is the highest-priced
 * variation of the row above and repeats its number, so the listing's own row is the main one. */
function signalsMainIndex_(account) {
  const idx = { byTitle: {}, byPrefix: {} };
  if (typeof bridgeReadRows_ !== 'function') return idx;
  const read = bridgeReadRows_({
    scope: 'account', account: account, kind: 'central', tab: SIG_MAIN_TAB,
    expect: SIG_MAIN_COLS, limit: SIG_MAIN_SCAN,
  });
  if (!read || !read.ok) return idx;

  const keys = signalsKeys_(read.headers, [SIG_MAIN_IMAGE, SIG_MAIN_TITLE, SIG_MAIN_ITEM]);
  read.rows.forEach(function (r) {
    const title = signalsText_(signalsCell_(r, keys, SIG_MAIN_TITLE), SIG_MAX_TEXT);
    if (!title || title.charAt(0) === '↳') return;
    const rec = {
      item_id: signalsDigits_(signalsCell_(r, keys, SIG_MAIN_ITEM)),
      title: title,
      image: signalsUrl_(signalsCell_(r, keys, SIG_MAIN_IMAGE)),
    };
    const n = signalsNorm_(title);
    if (n && idx.byTitle[n] === undefined) idx.byTitle[n] = rec;
    const p = n.slice(0, SIG_TITLE_PREFIX);
    if (p) idx.byPrefix[p] = idx.byPrefix[p] === undefined ? rec : null;   // null = ambiguous
  });
  return idx;
}

/** The Sales Analysis tabs know a product only by its title, so the number and the image are
 * matched on the title, exactly first and then on the leading 40 characters when that is unique.
 * No match is not a reason to stay silent: the signal fires with the title as its identity. */
function signalsIdentify_(index, title) {
  const n = signalsNorm_(title);
  let hit = n ? index.byTitle[n] : null;
  if (!hit && n) {
    const p = index.byPrefix[n.slice(0, SIG_TITLE_PREFIX)];
    if (p) hit = p;
  }
  return {
    item_id: hit ? hit.item_id : '',
    image: hit ? hit.image : '',
    key: hit && hit.item_id ? hit.item_id : signalsText_(title, SIG_MAX_TEXT),
  };
}

function signalsReadDayTab_(account, day) {
  if (typeof bridgeReadRows_ !== 'function') return { ok: false, reason: 'not connected yet' };
  const candidates = signalsDayTabCandidates_(day);
  if (!candidates.length) return { ok: false, reason: 'not connected yet' };
  const read = bridgeReadRows_({
    scope: 'account', account: account, kind: 'sales_analysis', tab: candidates,
    expect: SIG_SA_COLS, limit: SIG_SA_LIMIT,
  });
  if (!read || !read.ok) return { ok: false, reason: (read && read.reason) || 'not connected yet' };
  if (!signalsTabIsCandidate_(read.tab, candidates)) return { ok: false, reason: 'no tab for ' + day + ' yet' };
  return read;
}

/** Signals 1 and 2 out of one read of one tab. */
function signalsSalesSignals_(account, day, th, read, index, owners, found) {
  const keys = signalsKeys_(read.headers, [SIG_SA_TITLE, SIG_SA_EARNING, SIG_SA_PRIORITY,
    SIG_SA_GENERAL, SIG_SA_RAW_PROFIT, SIG_SA_ACTUAL_PROFIT]);
  const worst = [];

  read.rows.forEach(function (r) {
    const title = signalsText_(signalsCell_(r, keys, SIG_SA_TITLE), SIG_MAX_TEXT);
    if (!title || signalsNorm_(title) === signalsNorm_(SIG_SA_TOTAL_ROW)) return;

    const who = signalsIdentify_(index, title);
    const owner = owners[who.item_id] || null;
    const profit = signalsMoney_(signalsNum_(signalsCell_(r, keys, SIG_SA_ACTUAL_PROFIT)));
    const earning = signalsMoney_(signalsNum_(signalsCell_(r, keys, SIG_SA_EARNING)));
    // The tab's own two ad-fee columns, added and not adjusted (see the header note).
    const adFees = signalsMoney_(signalsNum_(signalsCell_(r, keys, SIG_SA_PRIORITY))
      + signalsNum_(signalsCell_(r, keys, SIG_SA_GENERAL)));

    if (profit < th.negativeBelow) {
      found.push(signalsCandidate_(account, SIG_TYPE_NEGATIVE, day, who, title, owner, profit, th.negativeBelow, {
        'Actual Profit': profit,
        'Raw Profit': signalsMoney_(signalsNum_(signalsCell_(r, keys, SIG_SA_RAW_PROFIT))),
        'Order Earning': earning,
        ad_fees: adFees,
        sheet_row: r._row,
        tab: read.tab,
      }));
    }

    if (adFees > 0 && adFees >= earning) {
      worst.push({
        who: who, title: title, owner: owner, adFees: adFees, earning: earning, profit: profit,
        excess: signalsMoney_(adFees - earning), row: r._row,
      });
    }
  });

  worst.sort(function (a, b) { return b.excess - a.excess || b.adFees - a.adFees; });
  worst.slice(0, th.worstPerAccount).forEach(function (w) {
    found.push(signalsCandidate_(account, SIG_TYPE_WORST_CPC, day, w.who, w.title, w.owner, w.adFees, w.earning, {
      ad_fees: w.adFees,
      'Order Earning': w.earning,
      'Actual Profit': w.profit,
      ad_spend_over_earning: w.excess,
      sheet_row: w.row,
      tab: read.tab,
    }));
  });
}

function signalsReadReturns_(account) {
  if (typeof bridgeReadRows_ !== 'function') return { ok: false, reason: 'not connected yet' };
  const read = bridgeReadRows_({
    scope: 'account', account: account, kind: 'order_processing', tab: [SIG_RET_TAB],
    expect: SIG_RET_COLS, limit: SIG_RET_LIMIT,
  });
  if (!read || !read.ok) return { ok: false, reason: (read && read.reason) || 'not connected yet' };
  if (signalsNorm_(read.tab) !== signalsNorm_(SIG_RET_TAB)) return { ok: false, reason: 'not connected yet' };
  return read;
}

/** Signal 3. The baseline is the item's OWN trailing rate over the window that ENDS the day before
 * the day being judged — a day inside its own baseline would raise the bar it has to clear. */
function signalsReturnsSignals_(account, day, th, read, index, owners, found) {
  const keys = signalsKeys_(read.headers, [SIG_RET_DATE, SIG_RET_TITLE, SIG_RET_TYPE, SIG_RET_REASON]);
  const windowStart = signalsAddDays_(day, -th.baselineDays);
  const items = {};

  read.rows.forEach(function (r) {
    const title = signalsText_(signalsCell_(r, keys, SIG_RET_TITLE), SIG_MAX_TEXT);
    if (!title) return;
    const when = signalsDateKey_(signalsCell_(r, keys, SIG_RET_DATE));
    if (!when) return;
    const inDay = when === day;
    const inBase = when >= windowStart && when < day;
    if (!inDay && !inBase) return;

    const n = signalsNorm_(title);
    if (!items[n]) items[n] = { title: title, day: 0, base: 0, reasons: {}, types: {} };
    const it = items[n];
    if (inBase) { it.base++; return; }
    it.day++;
    const reason = signalsText_(signalsCell_(r, keys, SIG_RET_REASON), 80);
    if (reason) it.reasons[reason] = (it.reasons[reason] || 0) + 1;
    let type = signalsText_(signalsCell_(r, keys, SIG_RET_TYPE), 40);
    if (SIG_RET_TYPES.indexOf(type) < 0) type = '';
    if (type) it.types[type] = (it.types[type] || 0) + 1;
  });

  Object.keys(items).forEach(function (n) {
    const it = items[n];
    if (!it.day) return;
    const rate = it.base / th.baselineDays;
    const spike = it.day >= th.returnsDayCount
      || (it.day >= th.returnsMinDay && it.day > th.returnsMultiple * rate);
    if (!spike) return;

    const who = signalsIdentify_(index, it.title);
    const owner = owners[who.item_id] || null;
    found.push(signalsCandidate_(account, SIG_TYPE_RETURNS, day, who, it.title, owner,
      it.day, Math.round(rate * 100) / 100, {
        // Counts and reasons only — §27 sends this card to the owning lister, who never sees money.
        returns_today: it.day,
        baseline_count: it.base,
        baseline_days: th.baselineDays,
        baseline_per_day: Math.round(rate * 100) / 100,
        reasons: signalsCounts_(it.reasons),
        types: signalsCounts_(it.types),
      }));
  });
}

/* ---------- 18 Sept: the CS desk's own signals, from the engine ---------- */
/** One pull per run of the engine's feedback (negative/neutral only) and cases rows back to the
 * oldest scanned day minus the baseline window. backupDump pages in insertion order, so the
 * whole table is walked once (feedback ~6k rows = two pages) and only the window is kept. */
function signalsEngineCsFacts_(days) {
  const out = { ok: false, feedback: [], cases: [], reason: '' };
  try {
    const oldest = days[days.length - 1];
    const since = signalsAddDays_(oldest, -Math.max(1, Math.round(signalsThreshold_('signals_returns_baseline_days'))));
    const pull = function (table, dateOf, keep) {
      const rows = [];
      let offset = 0;
      for (let page = 0; page < 8; page++) {
        const d = enginePost_('backupDump', { table: table, offset: offset, limit: 4000 }) || {};
        const header = d.header || [], got = d.rows || [];
        got.forEach(function (r) {
          const o = {};
          header.forEach(function (h, i) { o[h] = r[i]; });
          if (String(dateOf(o) || '').slice(0, 10) >= since && keep(o)) rows.push(o);
        });
        if (d.done || !got.length) break;
        offset += got.length;
      }
      return rows;
    };
    out.feedback = pull('feedback', function (o) { return o.at; }, function (o) { return String(o.type) === 'Negative' || String(o.type) === 'Neutral'; });
    out.cases = pull('cases', function (o) { return o.opened_at; }, function () { return true; });
    out.ok = true;
  } catch (e) { out.reason = String(e && e.message || e).slice(0, 100); }
  return out;
}
/** Two account-level, count-only cards for one day: negative/neutral feedback (at or above the
 * day count) and cases opened (returns + INR + cases, a spike against the account's own rate). */
function signalsCsSignals_(account, day, th, facts, found) {
  const baseStart = signalsAddDays_(day, -th.baselineDays);
  const split = function (rows, dateOf) {
    const inDay = [], base = [];
    rows.forEach(function (r) {
      if (String(r.account || '') !== account) return;
      const when = String(dateOf(r) || '').slice(0, 10);
      if (when === day) inDay.push(r);
      else if (when >= baseStart && when < day) base.push(r);
    });
    return { day: inDay, base: base };
  };
  const fb = split(facts.feedback, function (r) { return r.at; });
  if (fb.day.length >= th.feedbackDayCount) {
    const rate = Math.round((fb.base.length / th.baselineDays) * 100) / 100;
    found.push(signalsCandidate_(account, SIG_TYPE_NEG_FB, day, { key: 'feedback', item_id: '', image: '' },
      fb.day.length + ' negative or neutral feedback', null, fb.day.length, rate, {
        feedback: fb.day.slice(0, 8).map(function (r) { return { buyer: String(r.buyer || ''), type: String(r.type || ''), text: signalsText_(r.text, 140), item_id: String(r.item_id || '') }; }),
        baseline_days: th.baselineDays, baseline_count: fb.base.length, baseline_per_day: rate,
      }));
  }
  const cs = split(facts.cases, function (r) { return r.opened_at; });
  if (cs.day.length) {
    const rate = cs.base.length / th.baselineDays;
    const spike = cs.day.length >= th.casesDayCount || (cs.day.length >= th.casesMinDay && cs.day.length > th.casesMultiple * rate);
    if (spike) {
      const kinds = {};
      cs.day.forEach(function (r) { const k = String(r.kind || 'CASE'); kinds[k] = (kinds[k] || 0) + 1; });
      found.push(signalsCandidate_(account, SIG_TYPE_CASES, day, { key: 'cases', item_id: '', image: '' },
        cs.day.length + ' cases opened', null, cs.day.length, Math.round(rate * 100) / 100, {
          cases: cs.day.slice(0, 8).map(function (r) { return { kind: String(r.kind || ''), buyer: String(r.buyer || ''), order_id: String(r.order_id || ''), item_id: String(r.item_id || ''), reason: signalsText_(r.reason, 80), status: String(r.status || '') }; }),
          kinds: signalsCounts_(kinds), baseline_days: th.baselineDays, baseline_count: cs.base.length, baseline_per_day: Math.round(rate * 100) / 100,
        }));
    }
  }
}

function signalsCounts_(bag) {
  return Object.keys(bag).map(function (k) { return { label: k, count: bag[k] }; })
    .sort(function (a, b) { return b.count - a.count; });
}

/** One candidate signal: the eight SIGNALS columns plus the card the screen draws, which lives in
 * DASH_CACHE because §7 fixes SIGNALS at eight columns and no module may widen it. */
function signalsCandidate_(account, type, day, who, title, owner, value, baseline, extra) {
  const card = {
    date: day, account: account, type: type,
    item_id: who.item_id, title: title, image: who.image,
    value: value, baseline: baseline,
    targeted_roles: SIG_ROLES_FOR_TYPE[type] || '',
    actions: SIG_ACTIONS[type] || [],
    owner_email: owner ? owner.email : '',
    owner_name: owner ? owner.name : '',
  };
  Object.keys(extra || {}).forEach(function (k) { card[k] = extra[k]; });
  return {
    key: signalsKey_(account, type, day, who.key),
    period: signalsPeriod_(type, day, who.key),
    account: account, type: type, date: day, item_key: who.key,
    value: value, baseline: baseline, targeted_roles: card.targeted_roles,
    owner_email: card.owner_email, title: title, item_id: who.item_id, card: card,
  };
}

// ---------- raising (write once, notify once, log once) ----------
/** The SIGNALS index is rebuilt INSIDE the lock so two runs cannot both raise the same problem,
 * and every fresh row goes down in a single setValues — the missed-checkpoint sweep's habit of
 * writing row by row inside a portal-wide lock is exactly what not to copy here. */
function signalsRaise_(found, actor) {
  if (!found.length) return [];
  const db = getPortalDb_(false);
  const sh = db.getSheetByName('SIGNALS');
  if (!sh) throw new Error('SIGNALS tab missing — run setupDatabase()');
  const cols = DB_TABS.SIGNALS;
  const dateCol = cols.indexOf('date') + 1;
  const itemCol = cols.indexOf('item_id') + 1;
  const stamp = now_();
  const fresh = [];

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const vals = sh.getDataRange().getValues();
    const head = vals[0].map(function (h) { return String(h); });
    const seen = {};
    for (let i = 1; i < vals.length; i++) {
      const rec = {};
      head.forEach(function (h, c) { rec[h] = vals[i][c]; });
      seen[signalsKey_(rec.account, rec.type, rec.date, rec.item_id)] = true;
    }

    const rows = [];
    found.forEach(function (f) {
      if (seen[f.key]) return;
      seen[f.key] = true;
      // item_id carries the eBay number when the Main Sheet knows it and the item's own title
      // when it does not — the daily P&L tabs have no number to carry (see the header note).
      rows.push(cols.map(function (c) {
        if (c === 'date') return f.date;
        if (c === 'account') return f.account;
        if (c === 'item_id') return f.item_id || f.item_key;
        if (c === 'type') return f.type;
        if (c === 'value') return f.value;
        if (c === 'baseline') return f.baseline;
        if (c === 'targeted_roles') return f.targeted_roles;
        return '';
      }));
      fresh.push(f);
    });

    if (rows.length) {
      const first = Math.max(sh.getLastRow(), 1) + 1;
      // Format before value: a listing title beginning with '=' must land as text, not as a
      // formula in the portal's own database.
      sh.getRange(first, dateCol, rows.length, 1).setNumberFormat('@');
      sh.getRange(first, itemCol, rows.length, 1).setNumberFormat('@');
      sh.getRange(first, 1, rows.length, cols.length).setValues(rows);
    }
    signalsCacheCards_(db, found, stamp);
  } finally { lock.releaseLock(); }

  // logActivity_ and notify_ both write, so nothing below runs while the lock is held.
  signalsNotify_(fresh, actor);
  return fresh;
}

/** Delete SIGNAL rows older than the retention window so the SIGNALS sheet (and its D1 mirror)
 * stay lean. ONLY real signal types are pruned — the ledger rows other code appends here
 * (alertsRecordResolution_ 'Account Report Alert', etc.) are left untouched. Capped per run so a
 * large first-time backlog clears over a few runs rather than blowing the time budget. */
function signalsPrune_() {
  const retention = Math.max(7, signalsThreshold_('signals_retention_days'));
  const cutoff = signalsAddDays_(signalsToday_(), -retention);
  const db = getPortalDb_(false);
  const sh = db.getSheetByName('SIGNALS');
  if (!sh) return 0;
  let removed = 0;
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const vals = sh.getDataRange().getValues();
    if (vals.length < 2) return 0;
    const head = vals[0].map(function (h) { return String(h); });
    const typeCol = head.indexOf('type'), dateCol = head.indexOf('date');
    if (typeCol < 0 || dateCol < 0) return 0;
    const kill = [];
    for (let i = 1; i < vals.length && kill.length < 60; i++) {
      const type = String(vals[i][typeCol] || '');
      const date = signalsDateKey_(vals[i][dateCol]);
      const isSignal = SIG_LAUNCH_TYPES.indexOf(type) >= 0 || type === ADV_SIGNAL_TYPE;
      if (isSignal && date && date < cutoff) { kill.push(i + 1); }   // 1-based sheet row
    }
    for (let j = kill.length - 1; j >= 0; j--) { sh.deleteRow(kill[j]); removed++; }
  } finally { lock.releaseLock(); }
  return removed;
}

/** DASH_CACHE upserted on (metric, account, period) and only when the card actually changed — a
 * 15-minute trigger must not rewrite the same tile forever. Recomputed cache figures are not
 * audited changes, so these rows are deliberately not logged. */
function signalsCacheCards_(db, found, stamp) {
  const sh = db.getSheetByName('DASH_CACHE');
  if (!sh) return;
  const vals = sh.getDataRange().getValues();
  const at = {}, was = {};
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][0]) !== SIG_DASH_METRIC) continue;
    const k = vals[i][1] + '|' + vals[i][2];
    at[k] = i + 1;
    was[k] = String(vals[i][3]);
  }
  const add = [];
  found.forEach(function (f) {
    const json = JSON.stringify(f.card);
    const k = f.account + '|' + f.period;
    /* 18 Sept: a card queued for APPEND in this run was marked at[k] = -1, and when the same item
       sat on a day tab twice (two rows, one title) the second copy took that -1 for a sheet row —
       getRange(-1, …) → "The starting row of the range is too small". Inside the raise, unfenced,
       so every quarter-hour scan died there from 16 Sept 09:21 and no signal moved for 34 hours.
       The first copy of a card wins; a row number below 1 is never a row. */
    if (at[k] === -1) return;
    if (at[k] > 0) {
      if (was[k] === json) return;
      sh.getRange(at[k], 1, 1, 5).setValues([[SIG_DASH_METRIC, f.account, f.period, json, stamp]]);
      was[k] = json;
      return;
    }
    at[k] = -1;
    was[k] = json;
    add.push([SIG_DASH_METRIC, f.account, f.period, json, stamp]);
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, 5).setValues(add);
}

/** §14: a raised signal reaches its targeted roles, and stays pinned until acknowledged. Account
 * scoping applies — a lister scoped to one account is not paged about another. */
function signalsNotify_(fresh, actor) {
  if (!fresh.length) return;
  const users = readTab_('USERS').filter(function (u) { return String(u.status) === 'approved'; });

  fresh.slice(0, SIG_NOTIFY_MAX).forEach(function (f) {
    const msg = signalsMessage_(f);
    const ref = SIG_REF + f.key;
    const tokens = String(f.targeted_roles || '').split(',').map(function (t) { return t.trim(); });
    let toManagement = false;
    const sent = {};
    tokens.forEach(function (token) {
      if (!token) return;
      if (MGMT_ROLES.indexOf(token) >= 0) { toManagement = true; return; }
      if (token === SIG_TARGET_OWNING_LISTER) {
        if (!f.owner_email || sent[normalizeEmail(f.owner_email)]) return;
        sent[normalizeEmail(f.owner_email)] = true;
        notify_(f.owner_email, f.type, msg, ref);
        return;
      }
      users.forEach(function (u) {
        if (String(u.role) !== token) return;
        const scope = u.accounts_access !== undefined ? u.accounts_access : u.accounts;
        if (!signalsAccountsAllow_(scope, f.account)) return;
        const e = normalizeEmail(u.email);
        if (sent[e]) return;
        sent[e] = true;
        notify_(u.email, f.type, msg, ref);
      });
    });
    if (toManagement) notifyManagement_(f.type, msg, ref);
    logActivity_(actor || 'system', 'SIGNAL_RAISED', f.account + '!' + (f.item_id || f.item_key),
      '', f.type + ' ' + f.value, f.date);
  });

  if (fresh.length > SIG_NOTIFY_MAX) {
    const extra = fresh.length - SIG_NOTIFY_MAX;
    notifyManagement_('Signals', extra + ' further signals were raised — open your pinned signal cards to work through them.', SIG_REF + 'batch');
    logActivity_(actor || 'system', 'SIGNAL_RAISED_BATCH', 'SIGNALS', '', String(fresh.length),
      'notified ' + SIG_NOTIFY_MAX + ' individually');
  }
}

/* V2 §4 notification law: what happened · account · item (ID + short title) · figures ·
 * why it matters · what to do. The old "value 1.03 baseline 3.03" format is banned. */
function signalsMessage_(f) {
  const title = signalsText_(f.title, 55);
  const item = (f.item_id ? f.item_id : '') + (title ? (f.item_id ? ' · ' : '') + title : '');
  const head = f.account + (item ? ' · ' + item : '');
  if (f.type === SIG_TYPE_NEGATIVE) {
    return '🔴 Loss item on ' + head + ' — made ' + signalsGbp_(f.value) + ' on ' + f.date +
      '. Every sale at this price loses money. Change the price or the advertising, or Management decides to keep it.';
  }
  if (f.type === SIG_TYPE_WORST_CPC) {
    return '🟠 Ads ate the margin on ' + head + ' — ' + signalsGbp_(f.value) + ' ad fees against ' +
      signalsGbp_(f.baseline) + ' earned on ' + f.date + '. The campaign is costing more than the item brings in — review the bid or the campaign type.';
  }
  if (f.type === SIG_TYPE_RETURNS) {
    return '🟠 Returns spike on ' + head + ' — ' + f.value + ' return(s) on ' + f.date +
      ' against its own ' + f.card.baseline_days + '-day rate of ' + f.baseline + ' a day. Check the listing photos/description and the supplier batch before it costs more.';
  }
  if (f.type === SIG_TYPE_NEG_FB) {
    return '🟠 ' + f.value + ' negative or neutral feedback on ' + f.account + ' on ' + f.date + ' (its usual line is ' + f.baseline +
      ' a day). Read each one on the Feedback desk, reply, and ask for a revision where the buyer was helped.';
  }
  if (f.type === SIG_TYPE_CASES) {
    return '🟠 ' + f.value + ' cases opened on ' + f.account + ' on ' + f.date + ' (returns, item-not-received and disputes; its usual line is ' + f.baseline +
      ' a day). Work them the same day from the Returns and CS desks so none escalates.';
  }
  return '🔵 ' + f.type + ' · ' + head + ' on ' + f.date + '.';
}

// ---------- what one person sees ----------
/** The pinned cards for the caller, already stripped for their role. Two reads and no business
 * sheet: SIGNALS for the ledger and DASH_CACHE for the cards the engine already computed. */
function actionMySignals_(payload, ctx) {
  if (payload && payload.refresh) signalsRefresh_(ctx);

  const viewer = signalsViewer_(ctx);
  const role = viewer.role;
  const email = viewer.email;
  const cards = signalsCardIndex_();
  const out = [];
  let acknowledged = 0, expired = 0;
  /* A signal is about ONE day; once it is older than the pin window it stops nagging and drops off
     the board even if nobody acknowledged it — so un-acked signals can never pile up for a week
     (owner, 8 Sept: 127 pinned, oldest a week old). */
  const pinCutoff = signalsAddDays_(signalsToday_(), -Math.max(1, signalsThreshold_('signals_pin_days')));

  readTab_('SIGNALS').forEach(function (s) {
    const account = String(s.account || '');
    const type = String(s.type || '');
    const date = signalsDateKey_(s.date);
    const itemKey = String(s.item_id === null || s.item_id === undefined ? '' : s.item_id);
    if (!type) return;
    if (date && date < pinCutoff) { expired++; return; }   // beyond the pin window — no longer pinned
    /* SIGNALS doubles as a resolution LEDGER: alertsRecordResolution_ appends 'Account Report
       Alert' rows whose value is a category name and whose baseline is a message — bookkeeping,
       not a signal. Rendering those as cards put "Yesterday: Payment disputes / Its normal line:
       <a sentence>" on every manager's home screen. Only registered card types become cards. */
    if (SIG_LAUNCH_TYPES.indexOf(type) < 0 && type !== ADV_SIGNAL_TYPE) return;
    const card = cards[account + '|' + signalsPeriod_(type, date, itemKey)] || null;
    if (!signalsVisible_(type, account, String(s.targeted_roles || ''), card, viewer)) return;

    const acks = signalsParseAcks_(s.acknowledged_by);
    const ackedByMe = !!acks.mine[viewer.normalized];
    /* 12 Sept (owner: "show history there — who said what"): the department pages ask for
       include_acked and get every signal in the pin window WITH its full ledger, mine included;
       the pinned board keeps hiding what this person already cleared. */
    if (ackedByMe && !(payload && payload.include_acked)) { acknowledged++; return; }
    if (ackedByMe) acknowledged++;

    const rec = {
      date: date, account: account, type: type, item_id: itemKey,
      value: s.value, baseline: s.baseline, targeted_roles: String(s.targeted_roles || ''),
      actions: SIG_ACTIONS[type] || [], pinned: !ackedByMe, acked_by_me: ackedByMe,
      acknowledged_by_others: acks.list, ack_history: signalsAckHistory_(s.acknowledged_by),
      title: '', image: '',
    };
    if (card) {
      Object.keys(card).forEach(function (k) {
        if (k === 'targeted_roles' || k === 'actions') return;
        rec[k] = card[k];
      });
      rec.item_id = String(card.item_id || itemKey);
    }
    out.push(rec);
  });

  out.sort(function (a, b) {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    const ta = SIG_LAUNCH_TYPES.indexOf(a.type), tb = SIG_LAUNCH_TYPES.indexOf(b.type);
    if (ta !== tb) return (ta < 0 ? 99 : ta) - (tb < 0 ? 99 : tb);
    return Math.abs(Number(b.value) || 0) - Math.abs(Number(a.value) || 0);
  });

  const shown = out.slice(0, SIG_CARDS_MAX);
  return {
    signals: stripForRole_(shown, role, email),
    count: shown.length, total: out.length, acknowledged: acknowledged, expired: expired,
    date: signalsYesterday_(), types: SIG_LAUNCH_TYPES,
    truncated: out.length > shown.length,
  };
}

/** §27 "and on refresh". Best-effort and throttled to the dashboard cadence: one Management click
 * must not start a full multi-workbook scan that a second click then starts again, and a refresh
 * asked for by anyone else is ignored rather than refused — it is a compute trigger, not a gate,
 * and every other role still gets the cards the last run left behind. */
function signalsRefresh_(ctx) {
  if (!isMgmt_(ctx.user.role, ctx.ident.email)) return false;
  const gapMs = signalsThreshold_('signals_refresh_min_minutes') * 60000;
  const cache = CacheService.getScriptCache();
  const last = Number(cache.get(SIG_LAST_RUN_KEY) || 0);
  if (last && Date.now() - last < gapMs) return false;
  cache.put(SIG_LAST_RUN_KEY, String(Date.now()), 21600);
  try {
    computeSignals({ force: true });
  } catch (e) {
    // A refresh that fails must still show the cards the last run left behind.
    logActivity_(ctx.ident.email, 'SIGNALS_REFRESH_FAIL', 'SIGNALS', '', '', String(e && e.message || e));
    return false;
  }
  return true;
}

function signalsCardIndex_() {
  const map = {};
  readTab_('DASH_CACHE').forEach(function (r) {
    if (String(r.metric) !== SIG_DASH_METRIC) return;
    let card = null;
    try { card = JSON.parse(String(r.value || '')); } catch (e) { card = null; }
    if (card && typeof card === 'object') map[String(r.account) + '|' + String(r.period)] = card;
  });
  return map;
}

/** The caller as the gates need him. Identity, role and account scope all come from ctx — never
 * from the payload (RL-1). */
function signalsViewer_(ctx) {
  return {
    role: String(ctx.user.role),
    email: ctx.ident.email,
    normalized: normalizeEmail(ctx.ident.email),
    accounts: String(ctx.user.accounts === undefined ? '' : ctx.user.accounts),
    mgmt: isMgmt_(ctx.user.role, ctx.ident.email),
    profit: canSeeProfit_(ctx.user.role),
  };
}

/** Three gates, all server-side (RL-4): the account must be in the caller's access, the caller
 * must be one of the people the signal was raised for, and any signal carrying money needs profit
 * clearance — including a type Management registers later, which defaults to profit-restricted. */
function signalsVisible_(type, account, targetedRoles, card, viewer) {
  if (!viewer.mgmt && !signalsAccountsAllow_(viewer.accounts, account)) return false;
  if (SIG_COUNT_ONLY_TYPES.indexOf(type) < 0 && !viewer.profit) return false;

  const tokens = String(targetedRoles || '').split(',').map(function (t) { return t.trim(); });
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!token) continue;
    if (token === SIG_TARGET_OWNING_LISTER) {
      // No card means no owner on record, and an unowned signal is never shown to a lister.
      if (card && card.owner_email && normalizeEmail(card.owner_email) === viewer.normalized) return true;
      continue;
    }
    if (token === viewer.role) return true;
    if (MGMT_ROLES.indexOf(token) >= 0 && viewer.mgmt) return true;
  }
  return false;
}

/** acknowledged_by is append-only free text, written in the format the Wrong Advertising alarms
 * already use ('email @ timestamp — note', joined by ' | ') so one ledger reads the same however
 * a signal was cleared. */
function signalsParseAcks_(raw) {
  const list = [], mine = {};
  String(raw === null || raw === undefined ? '' : raw).split('|').forEach(function (part) {
    const s = part.trim();
    if (!s) return;
    const at = s.indexOf(' @ ');
    const who = at > 0 ? s.slice(0, at).trim() : s;
    list.push(s);
    if (who.indexOf('@') > 0) mine[normalizeEmail(who)] = true;
  });
  return { list: list, mine: mine };
}

/** The same ledger, structured for the screen: [{who, at, note}] oldest first. */
function signalsAckHistory_(raw) {
  const out = [];
  String(raw === null || raw === undefined ? '' : raw).split('|').forEach(function (part) {
    const s = part.trim();
    if (!s) return;
    const at = s.indexOf(' @ ');
    const who = at > 0 ? s.slice(0, at).trim() : s;
    const rest = at > 0 ? s.slice(at + 3) : '';
    const dash = rest.indexOf(' — ');
    out.push({ who: who, at: dash > 0 ? rest.slice(0, dash).trim() : rest.trim(), note: dash > 0 ? rest.slice(dash + 3).trim() : '' });
  });
  return out;
}

/* 12 Sept (owner: "make these things fast"): the signals feed was the heaviest recurring Apps
 * Script read (home screen + Signals + the two department pages every 5 min). The engine now
 * serves it (mySignalsEngine) from a D1 mirror this pushes: every registered signal in the pin
 * window with its card, owner and the full acknowledgement ledger. Called after computeSignals
 * and after every acknowledgement (one round trip, outside any lock). `full` lets the engine
 * drop rows that left the window. Best-effort: the AS feed remains the fallback. */
function signalsPushEngine_(full) {
  try {
    const cards = signalsCardIndex_();
    const pinCutoff = signalsAddDays_(signalsToday_(), -Math.max(1, signalsThreshold_('signals_pin_days')));
    const rows = [];
    readTab_('SIGNALS').forEach(function (r) {
      const type = String(r.type || '');
      if (SIG_LAUNCH_TYPES.indexOf(type) < 0 && type !== ADV_SIGNAL_TYPE) return;
      const date = signalsDateKey_(r.date);
      if (!date || date < pinCutoff) return;
      const account = String(r.account || '');
      const itemKey = String(r.item_id === null || r.item_id === undefined ? '' : r.item_id);
      const card = cards[account + '|' + signalsPeriod_(type, date, itemKey)] || null;
      rows.push({
        skey: signalsKey_(account, type, date, itemKey), account: account, type: type, date: date, item_id: itemKey,
        value: String(r.value === null || r.value === undefined ? '' : r.value),
        baseline: String(r.baseline === null || r.baseline === undefined ? '' : r.baseline),
        targeted_roles: String(r.targeted_roles || ''),
        owner_email: card && card.owner_email ? String(card.owner_email) : '',
        card_json: card ? JSON.stringify(card).slice(0, 6000) : '',
        acknowledged_by: String(r.acknowledged_by || ''),
        actions: SIG_ACTIONS[type] || [],
        count_only: SIG_COUNT_ONLY_TYPES.indexOf(type) >= 0,
      });
    });
    for (let i = 0; i < rows.length || (i === 0 && full); i += 150) {
      enginePost_('syncSignals', { rows: rows.slice(i, i + 150), full: (full && i + 150 >= rows.length) ? 'true' : '', keys: full ? rows.map(function (x) { return x.skey; }) : [], pin_days: String(signalsThreshold_('signals_pin_days')) });
      if (!rows.length) break;
    }
    return rows.length;
  } catch (e) { try { logActivity_('system', 'SIGNALS_PUSH_FAIL', '', '', '', String(e && e.message || e).slice(0, 120)); } catch (e2) {} return -1; }
}

/* 12 Sept (owner: "make these things fast"): the SLOW_ACTION ledger doPost writes, summarised —
 * which actions ran over 4 s, how often, worst and average, who last. Runnable: engineRunJob
 * job=slowActions args={hours:24}. Reads the append-only log from the newest row back. */
/* 13 Sept: the two log diagnostics read the WHOLE ACTIVITY_LOG (40–50 s per run at 25k+ rows) —
 * every watch tick cost the sheet more than the staff did. Read only the newest K rows. */
function activityTailRows_(k) {
  const sh = getPortalDb_(false).getSheetByName('ACTIVITY_LOG');
  const lr = sh.getLastRow();
  if (lr < 2) return [];
  const n = Math.min(Math.max(1, k), lr - 1);
  const head = sh.getRange(1, 1, 1, 7).getValues()[0].map(String);
  return sh.getRange(lr - n + 1, 1, n, 7).getValues().map(function (r) { const o = {}; head.forEach(function (h, i) { o[h] = r[i]; }); return o; });
}
function slowActions(args) {
  const hours = Math.max(1, Number(args && args.hours) || 24);
  const cutoff = Date.now() - hours * 3600000;
  const rows = activityTailRows_(Math.min(6000, 400 * hours));
  const by = {};
  let n = 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    const ts = new Date(String(r.ts));
    if (!isNaN(ts) && ts.getTime() < cutoff) break;
    if (String(r.action) !== 'SLOW_ACTION') continue;
    const ms = Number(String(r.new_value || '').replace(/[^0-9]/g, '')) || 0;
    const a = String(r.target || '?');
    const b = by[a] || (by[a] = { n: 0, max: 0, sum: 0, last: '' });
    b.n++; b.sum += ms; if (ms > b.max) b.max = ms;
    if (!b.last) b.last = String(r.ts).slice(5, 16) + ' ' + String(r.actor || '').split('@')[0];
    n++;
    /* a slow batch names its inner calls ("myTasks 3200ms, mySignals 1800ms"): count the inner
       actions that took over 1.5 s, so the ledger points at the real culprit, not at "batch" */
    if (a === 'batch') {
      String(r.detail || '').split(',').forEach(function (part) {
        const m = part.trim().match(/^(\S+)\s+(\d+)ms/);
        if (!m || Number(m[2]) < 1500) return;
        const k = 'batch>' + m[1];
        const c = by[k] || (by[k] = { n: 0, max: 0, sum: 0, last: b.last });
        c.n++; c.sum += Number(m[2]); if (Number(m[2]) > c.max) c.max = Number(m[2]);
      });
    }
  }
  const list = Object.keys(by).map(function (a) { const b = by[a]; return { a: a, n: b.n, s: a + ' ×' + b.n + ' max ' + (b.max / 1000).toFixed(1) + 's avg ' + (b.sum / b.n / 1000).toFixed(1) + 's (last ' + b.last + ')' }; })
    .sort(function (x, y) { return y.n - x.n; }).map(function (x) { return x.s; });
  return 'slow actions (>4 s) in last ' + hours + 'h: ' + n + (list.length ? ' — ' + list.slice(0, 20).join('; ') : '');
}

/* 12 Sept: read the ACTIVITY_LOG tail without opening the sheet — `match` is a case-insensitive
 * substring over actor|action|target|old|new|detail, `hours` the window, `limit` the row cap.
 * Runnable: engineRunJob job=activityTail args={hours:6, match:'azhar', limit:30}. */
function activityTail(args) {
  const hours = Math.max(1, Number(args && args.hours) || 24);
  const limit = Math.min(80, Math.max(1, Number(args && args.limit) || 30));
  const match = String((args && args.match) || '').toLowerCase();
  const cutoff = Date.now() - hours * 3600000;
  const rows = activityTailRows_(Math.min(6000, 400 * hours));
  const out = [];
  for (let i = rows.length - 1; i >= 0 && out.length < limit; i--) {
    const r = rows[i];
    const ts = new Date(String(r.ts));
    if (!isNaN(ts) && ts.getTime() < cutoff) break;
    const line = [String(r.ts).slice(5, 19), String(r.actor || '').split('@')[0], String(r.action || ''), String(r.target || '').slice(0, 70),
      String(r.old_value || '').slice(0, 40), String(r.new_value || '').slice(0, 60), String(r.detail || '').slice(0, 180)].join(' | ');
    if (match && line.toLowerCase().indexOf(match) < 0) continue;
    out.push(line);
  }
  return out.length ? out.join('\n') : 'no activity rows matched';
}

/* 12 Sept (owner: "Azhar Bhai's tracking upload is not working"): the registry held NO
 * order-processing workbook for that account, so the orders desk answered "not connected yet".
 * Two server-side levers, runnable through engineRunJob (key-checked): driveFind lists the
 * spreadsheets this portal can open whose title contains the given words; connectionLink writes
 * one registry row (scope account, the kind given) after proving the workbook opens. */
function driveFind(args) {
  const q = String((args && args.q) || '').trim();
  if (!q) return 'pass {q:"words in the title"}';
  const words = q.split(/\s+/).filter(String).slice(0, 4);
  const query = words.map(function (w) { return "title contains '" + w.replace(/'/g, "\\'") + "'"; }).join(' and ') +
    " and mimeType = 'application/vnd.google-apps.spreadsheet'";
  const it = DriveApp.searchFiles(query);
  const out = [];
  while (it.hasNext() && out.length < 25) {
    const f = it.next();
    let owner = '';
    try { owner = f.getOwner() ? f.getOwner().getEmail() : ''; } catch (e) { owner = '?'; }
    out.push(f.getName() + ' | ' + f.getId() + ' | updated ' + Utilities.formatDate(f.getLastUpdated(), 'Asia/Karachi', 'yyyy-MM-dd HH:mm') + ' | owner ' + owner);
  }
  return out.length ? out.join('\n') : 'no spreadsheet title contains: ' + words.join(' ');
}
function connectionLink(args) {
  const account = String((args && args.account) || '').trim();
  const kind = String((args && args.kind) || '').trim();
  const id = String((args && args.id) || '').trim();
  if (!account || !kind || !id) return 'pass {account, kind, id}';
  if (ACCOUNT_SHEET_KINDS.indexOf(kind) < 0) return 'unknown kind ' + kind + ' — one of ' + ACCOUNT_SHEET_KINDS.join(', ');
  if (!/^[A-Za-z0-9_-]{20,}$/.test(id)) return 'that is not a spreadsheet id';
  let title = '';
  try { title = SpreadsheetApp.openById(id).getName(); } catch (e) { return 'the portal cannot open ' + id + ': ' + String(e && e.message || e).slice(0, 120); }
  const conn = getPortalDb_(false).getSheetByName('CONNECTIONS');
  const vals = conn.getDataRange().getValues();
  const existing = {};
  let stored = '';
  const want = bridgeNormalizeHeader_(account);
  for (let i = 1; i < vals.length; i++) {
    existing[String(vals[i][1]) + '|' + String(vals[i][2]) + '|' + String(vals[i][3])] = i + 1;
    if (!stored && String(vals[i][1]) === 'account' && bridgeNormalizeHeader_(vals[i][2]) === want) stored = String(vals[i][2]);
  }
  if (!stored) return 'no account named ' + account + ' in the registry';
  const key = 'account|' + stored + '|' + kind;
  const before = existing[key] ? String(vals[existing[key] - 1][4] || '') : '(no row)';
  const notes = existing[key] ? String(vals[existing[key] - 1][6] || '') : '';
  upsert_(conn, existing, 'account', stored, kind, id, 'linked', notes || 'linked by the portal 12 Sept 2026 — owner: tracking upload');
  if (typeof sadmForgetConnections_ === 'function') sadmForgetConnections_();
  bridgeConnCache_ = null;
  logActivity_('system', 'CONNECTION_LINK', key, before, id, title);
  return 'linked ' + stored + ' / ' + kind + ' -> "' + title + '" (' + id + '); was ' + before;
}

/* 13 Sept: bell diagnostics. notifTail lists the newest NOTIFICATIONS rows (optionally matching a
 * substring) with the sweep cursor; notifCursorFix moves the cursor back `back` rows and ships —
 * re-sends are harmless (notif_live ignores a repeated as_id). */
function notifTail(args) {
  const n = Math.min(200, Math.max(1, Number(args && args.n) || 30));
  const match = String((args && args.match) || '').toLowerCase();
  const sh = getPortalDb_(false).getSheetByName('NOTIFICATIONS');
  const lr = sh.getLastRow();
  const cur = PropertiesService.getScriptProperties().getProperty('NOTIF_PUSH_ROW') || '';
  if (lr < 2) return 'empty · cursor ' + cur;
  const take = Math.min(n * 6, lr - 1);
  const vals = sh.getRange(lr - take + 1, 1, take, 8).getValues();
  const out = [];
  for (let i = vals.length - 1; i >= 0 && out.length < n; i--) {
    const r = vals[i];
    const line = [lr - take + 1 + i, String(r[0]), String(r[1]), String(r[3]), String(r[5]).slice(0, 30), String(r[6]).slice(0, 19), String(r[4]).slice(0, 60)].join(' | ');
    if (match && line.toLowerCase().indexOf(match) < 0) continue;
    out.push(line);
  }
  return 'lastRow ' + lr + ' · cursor ' + cur + '\n' + (out.length ? out.join('\n') : 'no rows matched');
}
function notifCursorFix(args) {
  const back = Math.min(3000, Math.max(1, Number(args && args.back) || 500));
  const sh = getPortalDb_(false).getSheetByName('NOTIFICATIONS');
  const lr = sh.getLastRow();
  const props = PropertiesService.getScriptProperties();
  const before = props.getProperty('NOTIF_PUSH_ROW') || '';
  props.setProperty('NOTIF_PUSH_ROW', String(Math.max(1, lr - back)));
  let shipped = '';
  try { shipped = String(notifSweep_()); } catch (e) { shipped = 'sweep failed: ' + String(e && e.message || e).slice(0, 120); }
  return 'cursor ' + before + ' → ' + Math.max(1, lr - back) + ' (lastRow ' + lr + ') · ' + shipped;
}

// ---------- acknowledging (logged, never a delete) ----------
/** §27: a signal stays pinned until acknowledged, and acknowledgements are logged. Per person, not
 * per signal — Management clearing a card must not blind Zain or the CS desk to the same problem.
 * Nothing is ever removed: the row stays and the trail grows. */
function actionAcknowledgeSignal_(payload, ctx) {
  const account = signalsText_(payload.account, SIG_MAX_TEXT);
  const type = signalsText_(payload.type, SIG_MAX_TEXT);
  const date = signalsDateKey_(payload.date);
  const itemKey = signalsText_(payload.item_id, SIG_MAX_TEXT);
  const note = signalsText_(payload.note, 500);
  if (!account || !type || !date) throw new Error(SAFE_ERROR_PREFIX + 'account, type and date are needed to clear a signal');
  /* 12 Sept (owner): nobody clears a signal silently — every acknowledgement carries the person's
     own words, and the ledger shows who said what. Enforced here, not only in the screen. */
  if (!note) throw new Error(SAFE_ERROR_PREFIX + 'write a comment before acknowledging — what did you find or do?');

  const key = signalsKey_(account, type, date, itemKey);
  const viewer = signalsViewer_(ctx);
  const cards = signalsCardIndex_();
  const sh = getPortalDb_(false).getSheetByName('SIGNALS');
  if (!sh) throw new Error('SIGNALS tab missing — run setupDatabase()');

  let row = 0, old = '', next = '', already = false;
  const stamp = now_();
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const vals = sh.getDataRange().getValues();
    const head = vals[0].map(function (h) { return String(h); });
    const col = signalsCol_(head, 'acknowledged_by');
    for (let i = 1; i < vals.length && !row; i++) {
      const rec = {};
      head.forEach(function (h, c) { rec[h] = vals[i][c]; });
      if (signalsKey_(rec.account, rec.type, rec.date, rec.item_id) !== key) continue;
      const period = signalsPeriod_(String(rec.type || ''), rec.date, String(rec.item_id || ''));
      const card = cards[String(rec.account || '') + '|' + period] || null;
      if (!signalsVisible_(String(rec.type || ''), String(rec.account || ''), String(rec.targeted_roles || ''), card, viewer)) {
        throw new Error('signal not addressed to this role');
      }
      row = i + 1;
      old = String(rec.acknowledged_by || '');
      const acks = signalsParseAcks_(old);
      if (acks.mine[viewer.normalized]) { already = true; next = old; break; }
      next = (old ? old + ' | ' : '') + ctx.ident.email + ' @ ' + stamp + (note ? ' — ' + note : '');
      sh.getRange(row, col).setValue(next);
    }
  } finally { lock.releaseLock(); }

  if (!row) throw new Error(SAFE_ERROR_PREFIX + 'that signal is no longer on the board');
  if (!already) {
    logActivity_(ctx.ident.email, 'ACK_SIGNAL', account + '!' + (itemKey || '-'), old, next, type + ' ' + date);
    try { signalsPushEngine_(false); } catch (e) {}   // the engine-served feed sees the comment at once
  }
  return {
    account: account, type: type, date: date, item_id: itemKey,
    acknowledged: true, acknowledged_at: stamp, alreadyAcknowledged: already, pinned: false,
  };
}

/** Owner (5 Sept): clear the whole board in one press. With 100+ pinned signals, one-at-a-time
 * acknowledging never seems to move — the 60-card window just refills. This acknowledges EVERY
 * signal currently visible to the viewer (never anyone else's) in a single column write. */
function actionAcknowledgeAllSignals_(payload, ctx) {
  const note = signalsText_(payload && payload.note, 500);
  if (!note) throw new Error(SAFE_ERROR_PREFIX + 'write a comment to apply to every signal you are acknowledging');
  const viewer = signalsViewer_(ctx);
  const cards = signalsCardIndex_();
  const sh = getPortalDb_(false).getSheetByName('SIGNALS');
  if (!sh) throw new Error('SIGNALS tab missing — run setupDatabase()');
  const stamp = now_();
  let acked = 0;
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const vals = sh.getDataRange().getValues();
    if (vals.length < 2) { return { acknowledged_all: true, count: 0 }; }
    const head = vals[0].map(function (h) { return String(h); });
    const col = signalsCol_(head, 'acknowledged_by');            // 1-based
    const colVals = sh.getRange(2, col, vals.length - 1, 1).getValues();
    for (let i = 1; i < vals.length; i++) {
      const rec = {};
      head.forEach(function (h, c) { rec[h] = vals[i][c]; });
      const type = String(rec.type || '');
      if (SIG_LAUNCH_TYPES.indexOf(type) < 0 && type !== ADV_SIGNAL_TYPE) continue;
      const date = signalsDateKey_(rec.date);
      const itemKey = String(rec.item_id === null || rec.item_id === undefined ? '' : rec.item_id);
      const period = signalsPeriod_(type, date, itemKey);
      const card = cards[String(rec.account || '') + '|' + period] || null;
      if (!signalsVisible_(type, String(rec.account || ''), String(rec.targeted_roles || ''), card, viewer)) continue;
      const old = String(rec.acknowledged_by || '');
      const acks = signalsParseAcks_(old);
      if (acks.mine[viewer.normalized]) continue;               // already acknowledged by me
      colVals[i - 1][0] = (old ? old + ' | ' : '') + ctx.ident.email + ' @ ' + stamp + ' — ' + note;
      acked++;
    }
    if (acked) { sh.getRange(2, col, vals.length - 1, 1).setValues(colVals); }
  } finally { lock.releaseLock(); }
  if (acked) { logActivity_(ctx.ident.email, 'ACK_ALL_SIGNALS', 'SIGNALS', '', String(acked), 'cleared the board'); try { signalsPushEngine_(false); } catch (e) {} }
  return { acknowledged_all: true, count: acked };
}

function signalsCol_(head, name) {
  if (SIG_WRITABLE_COLS.indexOf(name) < 0) throw new Error('write outside the SIGNALS whitelist: ' + name);
  const c = head.indexOf(name);
  if (c < 0) throw new Error('SIGNALS is missing column ' + name);
  return c + 1;
}

/** 18 Sept: what the scan last reported — the run text with its timings and diag, when, and how
 * many rows reached the engine mirror. Management only; the answer to "are signals working?". */
function actionSignalsStatus_(payload, ctx) {
  if (!isMgmt_(ctx.user.role, ctx.ident.email)) throw new Error('SAY: Management only');
  const props = PropertiesService.getScriptProperties();
  let last = null;
  try { last = JSON.parse(props.getProperty('SIG_LAST_SUMMARY') || 'null'); } catch (e) { last = null; }
  return {
    last_run: last, last_skip: String(props.getProperty('SIG_LAST_SKIP') || ''),
    fingerprint_at: Number(props.getProperty('SIG_FP_AT') || 0) ? new Date(Number(props.getProperty('SIG_FP_AT'))).toISOString() : '',
    now: new Date().toISOString(), types: SIG_LAUNCH_TYPES,
  };
}

const ACTIONS_SIGNALS = {
  mySignals:         [actionMySignals_, 'any'],
  signalsStatus:     [actionSignalsStatus_, 'any'],
  acknowledgeSignal: [actionAcknowledgeSignal_, 'any'],
  acknowledgeAllSignals: [actionAcknowledgeAllSignals_, 'any'],
};


/* ================= V2 §4 loss-item escalation (req 7) =================
 * Every 5 minutes inside shift hours: yesterday's loss items each hold ONE open loss_review
 * task on the advertising module holder, and the holder plus both team leads are re-pinged
 * until somebody closes it with one of exactly three decisions. The resolution feed is the
 * completed tasks themselves — visible to Management on the approvals/tasks screens. */
const LOSS_PING_START = 14;                       // 2 PM PKT (Q6 default until Hasib answers)
const LOSS_PING_END = 23;                         // 11 PM PKT

function runLossEscalationSweep() {
  const sweepT0 = Date.now();
  /* R5: one-time night-watch bootstrap rides the fastest trigger in the project (this one,
   * every 5 minutes) so the FIRST backup + Ali sweep never wait for the hourly clock. A pure
   * property-check no-op forever after; sits above the ping-hours gate on purpose. */
  if (typeof nightWatchBootstrapOnce_ === 'function') {
    try { nightWatchBootstrapOnce_(); }
    catch (e) { logActivity_('trigger', 'ERROR:nwBootstrap', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  }
  /* R8 speed: today's Ali numbers reach the portal in ~5 minutes, not up to an hour. Today's
   * tab only — the hourly full sweep still catches late edits on older tabs. */
  if (typeof aliSweepFast === 'function') {
    try { aliSweepFast(); }
    catch (e) { logActivity_('trigger', 'ERROR:aliSweepFast', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  }
  /* 26 Aug: the hunting backup workbook reconciles here rather than on the hourly clock, because
   * "as soon as Irfan enters the product" is the whole point of it. Cheap by design — it reads
   * HUNTING_DB, and unless the fingerprint moved it never opens the workbook at all. */
  if (typeof huntBackupSync === 'function') {
    try { huntBackupSync(); }
    catch (e) { logActivity_('trigger', 'ERROR:huntBackupSync', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  }
  /* And its dated Drive copy. Day-gated by property, so 287 of the day's 288 sweeps cost one
   * property read — and the copy no longer depends on any single trigger surviving. */
  if (typeof huntBackupDailyCopy_ === 'function') {
    try { huntBackupDailyCopy_(); }
    catch (e) { logActivity_('trigger', 'ERROR:huntBackupCopy', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  }
  /* 18 Oct one-shot, flag-guarded exactly like the night-watch bootstrap above: the owner's
     staff change ("hamza hassan is the free email now — shift all tasks to m98meleven") runs
     once on this 5-minute clock, so it lands whether or not anyone can reach the editor's Run
     button tonight. The flag is set BEFORE the call — a crash cannot make it loop — and the
     one-shot itself is idempotent. Delete this block at the next tidy-up; it costs one property
     read per sweep until then. */
  try {
    const props18 = PropertiesService.getScriptProperties();
    if (props18.getProperty('FREE_HAMZA_18OCT') !== 'done' && typeof freeHamzaEmailToM98meleven === 'function') {
      props18.setProperty('FREE_HAMZA_18OCT', 'done');
      logActivity_('system', 'FREE_HAMZA_18OCT', 'm98mone@gmail.com', '', 'run from the 5-minute sweep', freeHamzaEmailToM98meleven());
    }
  } catch (e) { logActivity_('trigger', 'ERROR:freeHamza18Oct', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  /* 7 Nov (owner): three mailboxes change hands — Bilal, Abdul Ahad, Muhammad Ahmad. The same
     flag-guarded one-shot pattern as 18 Oct, so it lands from this clock without the editor's Run
     button; the flag is set BEFORE the call so a crash cannot loop it. Delete at the next tidy-up. */
  try {
    const props7n = PropertiesService.getScriptProperties();
    if (props7n.getProperty('STAFF_REASSIGN_7NOV') !== 'done' && typeof staffReassign7Nov === 'function') {
      props7n.setProperty('STAFF_REASSIGN_7NOV', 'done');
      logActivity_('system', 'STAFF_REASSIGN_7NOV', '', '', 'run from the 5-minute sweep', staffReassign7Nov());
    }
  } catch (e) { logActivity_('trigger', 'ERROR:staffReassign7Nov', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  /* 10 Nov (owner): "make m98mfour@gmail.com as a proper product hunting page" — the modules column
     cleared on 7 Nov left Muhammad Ahmad without Home, My tasks, Inbox and My reports. Same
     flag-guarded one-shot shape; flag set BEFORE the call so a crash cannot loop it. */
  try {
    const p10n = PropertiesService.getScriptProperties();
    /* V2: the first run timed out inside the mirror push after writing the row, so it left no log.
       The one-shot is idempotent — this second pass answers "no change" if the row is already
       right, which is the confirmation the first run could not give. */
    if (p10n.getProperty('HUNTER_PORTAL_M98MFOUR_V2') !== 'done' && typeof huntingPortalForM98mfour === 'function') {
      p10n.setProperty('HUNTER_PORTAL_M98MFOUR_V2', 'done');
      logActivity_('system', 'HUNTER_PORTAL_M98MFOUR', 'm98mfour@gmail.com', '', 'run from the 5-minute sweep', huntingPortalForM98mfour());
    }
  } catch (e) { logActivity_('trigger', 'ERROR:hunterPortalM98mfour', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  /* 22 Nov (owner): Product history for Muhammad Ahmad — one modules grant, once, from this clock;
     flag set BEFORE the call so a crash cannot loop it; the one-shot logs ahead of its mirror push. */
  try {
    const p22n = PropertiesService.getScriptProperties();
    if (p22n.getProperty('PRODUCT_HISTORY_M98MFOUR') !== 'done' && typeof productHistoryForM98mfour === 'function') {
      p22n.setProperty('PRODUCT_HISTORY_M98MFOUR', 'done');
      logActivity_('system', 'PRODUCT_HISTORY_M98MFOUR', 'm98mfour@gmail.com', '', 'run from the 5-minute sweep', productHistoryForM98mfour());
    }
  } catch (e) { logActivity_('trigger', 'ERROR:productHistoryM98mfour', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  /* 17 Nov (owner): purge system-sent revisions on the hand-worked accounts, once, from this
     clock — the flag is set BEFORE the call so a crash cannot loop it. The result line is logged
     by the one-shot itself ahead of any slow mirror work (the 11 Nov lesson). */
  try {
    const p17n = PropertiesService.getScriptProperties();
    if (p17n.getProperty('PURGE_AUTOREV_YR_17NOV') !== 'done' && typeof purgeAutoRevisionsYaseenRabia === 'function') {
      p17n.setProperty('PURGE_AUTOREV_YR_17NOV', 'done');
      logActivity_('system', 'PURGE_AUTOREV_YR_17NOV', '', '', 'run from the 5-minute sweep', purgeAutoRevisionsYaseenRabia());
    }
  } catch (e) { logActivity_('trigger', 'ERROR:purgeAutoRevYR', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  /* 22 Oct: seed the "pending send" set from the activity log once, flag-guarded on this 5-minute
     clock so it lands without the editor Run button (the Approved archive needs it to show genuine
     new-flow approvals; without it the set is empty). Idempotent; delete at the next tidy-up. */
  try {
    const p22 = PropertiesService.getScriptProperties();
    if (p22.getProperty('REBUILD_PENDING_SEND_TAB_22OCT') !== 'done' && typeof rebuildPendingSendTab === 'function') {
      p22.setProperty('REBUILD_PENDING_SEND_TAB_22OCT', 'done');
      logActivity_('system', 'REBUILD_PENDING_SEND_TAB_22OCT', '', '', 'run from the 5-minute sweep', rebuildPendingSendTab());
    }
  } catch (e) { logActivity_('trigger', 'ERROR:rebuildPendingSendTab22Oct', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  /* 22 Oct (owner): add Sir Hasib's third management email — runs once on this 5-minute clock so it
     lands without the editor Run button. Idempotent; delete at the next tidy-up. */
  try {
    const p22b = PropertiesService.getScriptProperties();
    if (p22b.getProperty('ADD_MGMT_EMAIL_22OCT') !== 'done' && typeof addHasibThirdManagementEmail === 'function') {
      p22b.setProperty('ADD_MGMT_EMAIL_22OCT', 'done');
      logActivity_('system', 'ADD_MGMT_EMAIL_22OCT', 'mrhasibullah@googlemail.com', '', 'run from the 5-minute sweep', addHasibThirdManagementEmail());
    }
  } catch (e) { logActivity_('trigger', 'ERROR:addMgmtEmail22Oct', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  /* 29 Dec 2026: the nightly backup is longer than one run may last, so it is done in parts; an open one is carried
     on here. Any other time this costs one property read. The loss pings below wait for the next sweep. */
  if (typeof nightBackupResume === 'function') {
    try { const nb = nightBackupResume(sweepT0); if (nb && !nb.idle) return 'backup part: ' + JSON.stringify(nb).slice(0, 300); }
    catch (e) { logActivity_('trigger', 'ERROR:nightBackupResume', '', '', '', String(e && e.stack || e).slice(0, 300)); }
  }
  const hour = Number(Utilities.formatDate(new Date(), 'Asia/Karachi', 'H'));
  if (hour < LOSS_PING_START || hour >= LOSS_PING_END) return 'outside ping hours';

  const yesterday = Utilities.formatDate(new Date(Date.now() - 86400000), 'Asia/Karachi', 'yyyy-MM-dd');
  const losses = [];
  readTab_('SIGNALS').forEach(function (r) {
    if (String(r.type) !== SIG_TYPE_NEGATIVE) return;
    if (String(r.date) !== yesterday) return;
    const id = String(r.item_id || '').trim();
    if (id) losses.push({ item_id: id, account: String(r.account || ''), value: r.value });
  });
  if (!losses.length) return 'no loss items for ' + yesterday;

  /* Owner (11 Sept: "loss items to Zain, NOT Husnain"): the ADVERTISING MANAGER by ROLE owns
     the loss desk — a module grant (read access) must never steal the tasking. Module holders
     remain only the fallback if no role-holder exists.
     18 Oct (owner): two Advertising Managers now — "loss items task to m98mfour" (Tahir Amin;
     Zain has left). The loss desk is CONFIG adv_loss_email, resolved by listingAdvertisingFor_
     ('loss_review'); the first role-holder is only the fallback when that address is not an
     approved Advertising Manager. The sweep used to take whoever came first in USERS. */
  const roleAdv = [];
  readTab_('USERS').forEach(function (u) {
    if (String(u.role) === 'Advertising Manager' && String(u.status) === 'approved') roleAdv.push(String(u.email));
  });
  const lossDesk = (typeof listingAdvertisingFor_ === 'function') ? listingAdvertisingFor_('loss_review') : '';
  if (lossDesk) {
    const i = roleAdv.map(normalizeEmail).indexOf(lossDesk);
    if (i > 0) roleAdv.unshift(roleAdv.splice(i, 1)[0]);   // the loss desk goes first; advHolders[0] below is that person
  }
  const advHolders = roleAdv.length ? roleAdv : usersWithModule_('advertising', ['Advertising Manager']);
  const tlHolders = usersWithModule_('team-lead', ['Team Lead']);
  if (!advHolders.length) {
    notifyManagement_('Loss item', '🔴 Loss items are waiting but nobody holds the advertising module — grant it on the Access desk.', 'loss:noholder');
    return 'no advertising holder';
  }

  const open = {}, resolvedToday = {};
  readTab_('TASKS').forEach(function (t) {
    if (String(t.type) !== 'loss_review') return;
    const id = String(t.item_id || '').trim();
    if (!id) return;
    if (String(t.status) === TASK_STATUS_COMPLETED) {
      if (String(t.decided_at || '').slice(0, 10) >= yesterday) resolvedToday[id] = true;
    } else { open[id] = t; }
  });

  const bucket = Utilities.formatDate(new Date(), 'Asia/Karachi', 'HHmm');
  let made = 0, pinged = 0;
  losses.forEach(function (l) {
    if (resolvedToday[l.item_id]) return;
    const gbp = signalsGbp_(l.value);
    if (!open[l.item_id]) {
      const taskId = 'T' + Utilities.getUuid().slice(0, 8);
      const stamp = now_();
      const due = Utilities.formatDate(new Date(Date.now() + 6 * 3600000), 'Asia/Karachi', "yyyy-MM-dd'T'HH:mm:ssXXX");
      tasksSheet_().appendRow([
        taskId, 'loss_review', l.account, l.item_id,
        'LOSS ITEM — made ' + gbp + ' yesterday (' + l.item_id + ')',
        'This item lost money yesterday. Close this task by submitting with exactly one of: ' + LOSS_RESOLUTIONS.join(' · '),
        '', 'system:loss', advHolders[0], 'High', due, TASK_STATUS_PENDING, stamp, stamp, '', '', '', '', '',
      ]);
      open[l.item_id] = { task_id: taskId, assigned_to: advHolders[0] };
      made++;
    }
    const t = open[l.item_id];
    const msg = '🔴 Loss item · ' + l.account + ' · ' + l.item_id + ' — made ' + gbp + ' yesterday and is still unresolved. ' +
      'Close it with one of: ' + LOSS_RESOLUTIONS.join(' · ') + ' → open My tasks (' + String(t.task_id) + '). This alert repeats every 5 minutes until it is closed.';
    notify_(String(t.assigned_to || advHolders[0]), 'Loss item', msg, 'loss:' + l.item_id + ':' + bucket);
    tlHolders.forEach(function (e) { notify_(e, 'Loss item', msg, 'loss:' + l.item_id + ':' + bucket); });
    pinged++;
  });
  if (made) {
    // owner (11 Sept): loss items are management business too — one bell per sweep, never per item
    notifyManagement_('Loss items', '🔴 ' + made + ' loss item(s) from ' + yesterday + ' raised to the Advertising Manager — the tasks carry the exact figures.', 'loss:made:' + yesterday + ':' + bucket);
  }
  logActivity_('system', 'LOSS_SWEEP', yesterday, '', made + ' new / ' + pinged + ' pinged', '');
  return made + ' task(s) created, ' + pinged + ' item(s) pinged';
}
